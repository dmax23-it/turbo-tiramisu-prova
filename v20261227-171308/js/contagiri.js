import { stato, $ } from './stato.js';
import { P } from './parametri.js';
import { car, aidT, input } from './fisica.js';
import { AE } from './audio.js';
import { marciaPer, tras } from './motore.js';
import { VPROF, linea } from './assistenza.js';

/* =====================================================================
   CONTAGIRI: marcia in cui sei (grande), giri (arco) e, accanto, la marcia consigliata per la prossima curva
   La marcia consigliata segue lo stesso calcolo della linea per terra (aggiornaLinea in assistenza.js):
   compare quando si avvicina una staccata, passa da verde a giallo a rosso e lampeggia sempre più in fretta
   man mano che arrivi al punto in cui devi frenare. Quando sei alla velocità giusta per la curva resta verde fissa.
   ===================================================================== */
const fermo=matchMedia('(prefers-reduced-motion:reduce)');   // chi ha chiesto al sistema meno animazioni vede solo il colore
let fase=0;
/* spie degli aiuti: [elemento, quale intervento, quale livello nel pannello]. Lampeggiano mentre l'aiuto lavora, tutte allo stesso ritmo; barrate se l'aiuto è spento */
const SPIE=[['absL','abs','abs'],['espL','esc','esc'],['traL','tc','tc']], fasi=[0,0,0];
/* MANOMETRO DEL TURBO: pressione nel collettore, in bar sopra (o sotto) quella dell'aria fuori. Il massimo non è un numero a parte: la coppia cresce con l'aria che entra, quindi se il
   turbo mette la quota tuQ della coppia, l'aria in più è tuQ/(1-tuQ): col 45 % fa 0,82 bar. A gas chiuso il motore aspira contro la farfalla e la pressione va sotto zero: per
   questo la lancetta crolla insieme al soffio, anche se la ventola gira ancora. Solo disegno: la fisica usa tras.p.
   La scala: da -1 a 0 un quarto di giro, da 0 al fondo mezzo giro */
const VUOTO=-0.7; let lancia=VUOTO, fondoM=0;
const giroM=b=>b<0?-135+90*(b+1):-45+180*b/fondoM;                   // bar → gradi, 0 = in alto
function disegnaMano(){ const t=(b,r)=>{ const a=giroM(b)*Math.PI/180; return [60+r*Math.sin(a),60-r*Math.cos(a)].map(v=>v.toFixed(1)); }, passo=fondoM/2; let s='<circle cx="60" cy="60" r="56" class="cassa"/>';
  const arco=(da,a,cl)=>{ const p=t(da,49),q=t(a,49); return `<path class="${cl}" d="M${p}A49 49 0 ${giroM(a)-giroM(da)>180?1:0} 1 ${q}"/>`; };
  s+=arco(-1,0,'vuoto')+arco(0,fondoM,'spinta');
  for(let k=-2;k<=8;k++){ const b=k<0?k/2:k*fondoM/8, grande=k<0?k===-2:k%4===0, p=t(b,49), q=t(b,grande?40:44); s+=`<path class="tacca${grande?' grande':''}" d="M${p}L${q}"/>`; }
  for(const b of [-1,0,passo,fondoM]){ const p=t(b,30); s+=`<text x="${p[0]}" y="${+p[1]+4}">${String(b).replace('.',',').replace('-','−')}</text>`; }
  scritti.mano=null; $('mano').innerHTML=s+'<text x="60" y="98" class="sotto">TURBO</text><text x="60" y="108" class="sotto">bar</text><path id="manoL" d="M57 72L59 15L61 15L63 72Z"/><circle cx="60" cy="60" r="6" class="perno"/>'; }
function mano(dt){ const max=P.tuQ/(1-P.tuQ), f=[1,2,4].find(v=>max<=v)||4.5; if(f!==fondoM){ fondoM=f; disegnaMano(); }
  const apre=tras.cambia>0?0:Math.min(1,input.gas/0.7), b=VUOTO+(tras.p*max-VUOTO)*apre;
  lancia+=(b-lancia)*(1-Math.exp(-dt/0.06));
  if(stato.cruscotto==='segmenti'){ testo('turN',lancia.toFixed(1).replace('.',',').replace('-','−').replace('−0,0','0,0')); cambia('turB',Math.round(Math.max(0,Math.min(1,lancia/fondoM))*12),v=>{ $('turB').style.setProperty('--p',v/12); }); }
  else if(!PICCOLO.matches) cambia('mano',giroM(lancia).toFixed(1),v=>$('manoL').setAttribute('transform',`rotate(${v} 60 60)`)); }      // 60 millesimi: una lancetta ha un peso
/* I TRE CRUSCOTTI mostrano gli stessi giri in tre modi: arco (Bacheca, e Lancetta sul telefono, dove una lancetta sarebbe troppo piccola), lancetta vera, barra a blocchi.
   Si aggiorna solo quello che si vede, e solo quando cambia: questa funzione gira a ogni fotogramma */
const PICCOLO=matchMedia('(pointer:coarse),(max-width:600px)'), BLOCCHI=36, ROSSO=.9*.945;      // zona rossa: il 94,5 % del limitatore, che sta al 90 % della scala
let scritti={}, vestito='', fondoQ=0; const cambia=(k,v,f)=>{ if(scritti[k]!==v){ scritti[k]=v; f(v); } };
const punto=(g,r)=>{ const a=g*Math.PI/180; return (60+r*Math.sin(a)).toFixed(1)+' '+(60-r*Math.cos(a)).toFixed(1); };
function disegnaQuadrante(F){ const gr=g=>-135+270*g/F, passo=F>11000?2000:1000; let s=`<circle cx="60" cy="60" r="58" class="fondoQ"/><path class="rossoQ" d="M${punto(-135+270*ROSSO,52)}A52 52 0 0 1 ${punto(135,52)}"/>`;
  for(let g=0;g<=F;g+=passo/2) s+=`<path class="taccaQ${g%passo?'':' grande'}" d="M${punto(gr(g),55)}L${punto(gr(g),g%passo?51:48)}"/>`;
  for(let g=0;g<=F;g+=passo){ const [x,y]=punto(gr(g),40).split(' '); s+=`<text x="${x}" y="${(+y+4.4).toFixed(1)}">${g/1000}</text>`; }
  $('quadA').innerHTML=s+'<text class="sottoQ" x="60" y="104">giri x1000</text><path id="lanA" d="M56.5 34L59 7L61 7L63.5 34Z"/>'; }
/* due file uguali di blocchi: sotto quella spenta, sopra quella accesa, scoperta da sinistra. Spostare un solo bordo costa meno che accendere 36 pezzi */
{ const fila=(da,a)=>{ let d=''; for(let i=da;i<a;i++){ const x=i*10, h=30*(.45+.55*Math.min(1,(i+1)/BLOCCHI/.7)), q=h*.12; d+=`M${x} 30L${(x+q).toFixed(1)} ${(30-h).toFixed(1)}h7L${x+7} 30Z`; } return d; }, r=Math.ceil(ROSSO*BLOCCHI-.5), due=`<path d="${fila(0,r)}"/><path class="r" d="${fila(r,BLOCCHI)}"/>`;
  $('barB').innerHTML=`<defs><clipPath id="barC"><rect id="barR" x="-2" y="0" width="0" height="30"/></clipPath></defs><g class="no">${due}</g><g clip-path="url(#barC)">${due}</g>`; }
const testo=(id,v)=>cambia(id,v,()=>{ $(id).textContent=v; });
export function aggiornaContagiri(dt){
  const el=$('giri'); if(el.classList.contains('off')) return;
  const FONDO=P.rpmMax/0.9, r=Math.min(FONDO,stato.rpm), rosso=r>P.rpmMax*0.945;   // la scala segue il motore: il limitatore sta sempre al 90% dell'arco
  if(vestito!==stato.cruscotto){ vestito=stato.cruscotto; scritti={}; }      // appena cambiato: si riscrive tutto
  const quota=r/FONDO, modo=stato.cruscotto==='segmenti'?'barra':stato.cruscotto==='lancetta'&&!PICCOLO.matches?'lancetta':'arco';
  if(modo==='barra') cambia('barra',Math.round(quota*BLOCCHI),v=>$('barR').setAttribute('width',v*10));
  else if(modo==='lancetta'){ if(fondoQ!==FONDO){ fondoQ=FONDO; disegnaQuadrante(FONDO); scritti.lan=null; } cambia('lan',(-135+270*quota).toFixed(1),v=>$('lanA').setAttribute('transform',`rotate(${v} 60 60)`)); }
  else cambia('arco',(100-100*quota).toFixed(1),v=>{ $('giriV').style.strokeDashoffset=v; });
  /* bianco o rosso e basta: il giallo qui accanto vuol già dire "preparati a frenare" */
  if(modo==='arco') cambia('rosso',rosso,()=>{ $('giriV').style.stroke=rosso?'#ff5a3c':'#eceae4'; });
  if(P.turbo) mano(dt);
  if(P.turbo&&modo==='arco') cambia('turbo',(100-100*tras.p).toFixed(1),v=>{ $('giriT').style.strokeDashoffset=v; });      // pressione del turbo
  cambia('lim',!!AE.lim,v=>el.classList.toggle('lim',v));                // al limitatore si accende tutto il quadrante
  const m=stato.gear<0?'R':String(stato.gear), n=String(Math.round(stato.rpm/100)*100);
  testo('giriM',m); if(modo==='arco') testo('giriN',n);

  testo('giriK',String(Math.round(Math.hypot(car.vx,car.vy)*3.6)));
  SPIE.forEach(([id,quando,livello],i)=>{ const lavora=stato.simT-aidT[quando]<0.1; fasi[i]=lavora?(fasi[i]+dt*P.absHz)%1:0;      // la fase riparte da zero: la spia si accende subito
    cambia(id+'on',lavora&&(fermo.matches||fasi[i]<0.5),v=>$(id).classList.toggle('on',v)); cambia(id+'no',!P[livello],v=>$(id).classList.toggle('senza',v)); });

  const c=$('giriC'), attiva=linea.mira>=0&&$('showM').checked&&stato.mode==='pista';
  const colora=v=>v?c.style.setProperty('--c',v):c.style.removeProperty('--c'), riempi=v=>c.classList.toggle('pieno',v);
  cambia('attiva',attiva,v=>c.classList.toggle('attiva',v));
  if(!attiva){ fase=0; testo('giriCm','–'); cambia('col','',colora); cambia('pieno',false,riempi); return; }
  const u=linea.ok?0:linea.urg;                       // 0 = c'è tempo, 1 = frena adesso
  testo('giriCm',String(marciaPer(VPROF[linea.mira])));
  cambia('col',`hsl(${Math.round(u<0.5?135-174*u:48-88*(u-0.5))} ${Math.round(68+27*u)}% ${Math.round(65-9*u)}%)`,colora);   // verde → giallo → rosso
  /* lampeggio: 1,2 volte al secondo quando compare, 3 quando devi frenare, 6 a centro curva. Sommo la fase invece di usare l'orologio, così accelerando non fa salti */
  fase=(fase+dt*(1.2+1.8*u+3*linea.arrivo))%1;
  cambia('pieno',linea.ok||fermo.matches||fase<0.55,riempi);
}
