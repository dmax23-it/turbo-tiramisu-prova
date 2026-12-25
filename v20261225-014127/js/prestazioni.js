import { stato, G3, $ } from './stato.js';
import { AU, RITARDO } from './audio.js';
import { FUMO, size } from './vista2d.js';
import { ombreQualita } from './vista3d.js';

/* =====================================================================
   CONTATORE PRESTAZIONI (nascosto: tasto P)
   Uno schermo a 60 Hz chiede un'immagine ogni 1000/60 = 16,7 ms. In quel tempo devono starci fisica, audio e disegno:
   se sforano, un'immagine salta e il gioco scatta. Qui si vede chi consuma quel tempo.
   - processore: il nostro codice JavaScript, cronometrato pezzo per pezzo
   - scheda video: lavora per conto suo, DOPO aver ricevuto gli ordini. Il suo tempo non si vede col cronometro:
     lo dice lei stessa, qualche fotogramma più tardi, se il browser lo permette (EXT_disjoint_timer_query_webgl2)
   Conta la media ma anche il fotogramma peggiore: 60 fps di media con uno scatto al secondo si guidano male.
   ===================================================================== */
export const misure={ acceso:false, ultimo:null };
/* QUALITÀ GRAFICA. Tre livelli: quanti punti disegnare per ogni punto dello schermo, quanto sono nitide le ombre, quante nuvolette di fumo.
   Automatica: parte alta sul computer e media sul telefono. Se per 4 secondi restano meno di 50 immagini al secondo scende di un livello; se scendere non
   ha migliorato almeno del 10%, la grafica non c'entrava (per esempio il risparmio energetico dell'iPhone, che blocca tutto a 30): torna su e smette */
export const LIVELLI={alta:{dpr:2,ombre:2048,fumo:600}, media:{dpr:1.5,ombre:1024,fumo:250}, leggera:{dpr:1,ombre:1024,fumo:120}};
export const qual={scelta:'auto', ora:'alta', fermo:false, diario:[]}; const ORDINE=['alta','media','leggera'];
let qT=0, qN=0, qMale=0, qPrima=0;
function applica(l){ qual.ora=l; const q=LIVELLI[l]; stato.dprMax=q.dpr; stato.ombre=q.ombre; FUMO.max=q.fumo; qT=0; ombreQualita(); size(); qualUI(); }
export function scegliQualita(s){ if(s!=='auto'&&!LIVELLI[s]) s='auto'; qual.scelta=stato.qualita=s; qual.fermo=false; qMale=qPrima=0; applica(s!=='auto'?s:document.documentElement.classList.contains('touch')?'media':'alta'); }
export function qualUI(){ document.querySelectorAll('#qualS button').forEach(b=>b.classList.toggle('on',b.dataset.q===qual.scelta)); $('qualN').textContent=qual.scelta==='auto'?`Adesso: ${qual.ora}.`+(qual.fermo?' Abbassarla non aiuta: il limite non è la grafica. Su iPhone controlla il risparmio energetico, che blocca il gioco a 30 immagini al secondo.':''):''; }
$('qualS').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; scegliQualita(b.dataset.q); b.blur(); });
export function controllaQualita(now){
  if(qual.scelta!=='auto'||qual.fermo||stato.pausa||document.hidden||window.__freeze){ qT=0; return; }
  if(!qT||now-qT>3000){ qT=now; qN=0; return; } qN++; if(now-qT<2000) return;
  const fps=1000*qN/(now-qT); qT=now; qN=0; qual.fps=fps;
  /* diario della fluidità dall'apertura: [secondi, immagini al secondo, livello]. Finisce nella scheda della registrazione: i giri a scatti di solito vengono PRIMA di premere Registra */
  qual.diario.push([Math.round(now/1000),Math.round(fps),qual.ora]); if(qual.diario.length>300) qual.diario.shift();
  if(qPrima){ if(qPrima>0&&fps<qPrima*1.1){ qual.fermo=true; qPrima=0; applica(ORDINE[Math.max(0,ORDINE.indexOf(qual.ora)-1)]); return; } qPrima=0; }
  qMale=fps<50?qMale+1:0;
  if(qMale>=2&&qual.ora!=='leggera'){ qMale=0; applica(ORDINE[ORDINE.indexOf(qual.ora)+1]); qPrima=fps; }
}   // ultimo = i numeri dell'ultima finestra di misura, anche per i test
const FINESTRA=500;                                 // ms tra un aggiornamento e l'altro: più breve e i numeri ballano
let da=0, prima=0, audioPrima=0, n=0, tempi=[], som={fisica:0,disegno:0,resto:0}, peggio=0, gpuS=0, gpuN=0;

function azzera(now){ da=now; n=0; tempi=[]; som={fisica:0,disegno:0,resto:0}; peggio=0; gpuS=gpuN=0; audioPrima=AU.ms||0; }

/* ---- tempo della scheda video: si apre una "domanda" prima di disegnare, si chiude dopo, la risposta arriva più tardi ---- */
let ext=null, gl=null, attesa=[], aperta=null;
export function gpuInizio(){
  if(!misure.acceso || stato.view==='2d' || !G3.ok) return;
  if(!gl){ gl=G3.R.getContext(); ext=gl.createQuery?gl.getExtension('EXT_disjoint_timer_query_webgl2'):null; }
  if(!ext || attesa.length>8) return;
  aperta=gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT,aperta);
}
export function gpuFine(){
  if(aperta){ gl.endQuery(ext.TIME_ELAPSED_EXT); attesa.push(aperta); aperta=null; }
  while(attesa.length && gl.getQueryParameter(attesa[0],gl.QUERY_RESULT_AVAILABLE)){
    const q=attesa.shift();
    if(!gl.getParameter(ext.GPU_DISJOINT_EXT)){ gpuS+=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6; gpuN++; }   // "disjoint" = misura interrotta, da buttare
    gl.deleteQuery(q); }
}

/* chiamata una volta a fotogramma: t0 inizio, t1 fine della fisica, t2 inizio e t3 fine del disegno, t4 fine di tutto */
export function misura(now,t0,t1,t2,t3,t4){
  if(!misure.acceso) return;
  const passo=now-prima; prima=now;
  if(passo>500 || !da){ azzera(now); return; }       // pagina rimasta nascosta o appena acceso: si riparte
  n++; tempi.push(passo); som.fisica+=t1-t0; som.disegno+=t3-t2; som.resto+=(t2-t1)+(t4-t3); peggio=Math.max(peggio,t4-t0);
  if(now-da<FINESTRA) return;
  const tot=tempi.reduce((a,b)=>a+b,0), audio=((AU.ms||0)-audioPrima)/n, info=G3.ok&&stato.view!=='2d'?G3.R.info.render:null;
  const u=misure.ultimo={ fps:1000*n/tot, lento:Math.max(...tempi), fisica:som.fisica/n, audio, disegno:som.disegno/n, resto:som.resto/n,
    peggio, gpu:gpuN?gpuS/gpuN:null, ordini:info?info.calls:null, triangoli:info?info.triangles:null };
  u.totale=u.fisica+u.audio+u.disegno+u.resto; azzera(now); mostra(u);
}
const ms=v=>v.toFixed(v<10?2:1).replace('.',',')+' ms';
function mostra(u){
  const righe=[['Immagini al secondo',u.fps.toFixed(0)],['Fotogramma più lento',ms(u.lento)],null,
    ['Fisica',ms(u.fisica)],['Audio',AU.filo?'su un filo a parte':ms(u.audio)],['Suono: ritardo nel gioco',AU.filo?ms(RITARDO.viaggio):'sulla pagina'],['Suono: casse o cuffie',RITARDO.casse?Math.round(RITARDO.casse)+' ms'+(RITARDO.casse0?' (inizio '+Math.round(RITARDO.casse0)+')':''):'non detto'],['Disegno (ordini)',ms(u.disegno)],['Resto',ms(u.resto)],
    ['Processore, totale',ms(u.totale)],['Processore, picco',ms(u.peggio)],null,
    ['Scheda video',u.gpu!=null?ms(u.gpu):stato.view==='2d'?'solo in 3D':'non leggibile']];
  if(u.ordini!=null) righe.push(['Ordini di disegno',u.ordini],['Triangoli',Math.round(u.triangoli/1000)+' mila']);
  if(misure.zoom) righe.push(['Ultimo zoom',misure.zoom]);
  $('prestT').innerHTML='<b>Prestazioni</b> <small>medie a fotogramma · tasto P</small><table>'+righe.map(r=>r?`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`:'<tr class="sep"></tr>').join('')+'</table>';
}
export function mostraPrestazioni(si=!misure.acceso){
  misure.acceso=si; misure.ultimo=null; da=0; prima=performance.now();
  $('prest').hidden=!si; $('prestT').textContent='Misuro…';
}
addEventListener('keydown',e=>{
  if(e.code!=='KeyP' || e.repeat || e.metaKey || e.ctrlKey) return;
  const t=e.target; if(t.tagName==='TEXTAREA' || t.isContentEditable || (t.tagName==='INPUT' && !['range','checkbox','radio','button'].includes(t.type))) return;   // sta scrivendo
  mostraPrestazioni();
});
