import { conVirgola } from './cruscotto.js';
import { stato, $, ganci } from './stato.js';
import { fmt } from './cronometro.js';
import { TUA } from './fisica.js';
import { URTO } from './urti.js';
import { PILOTI, DI_SERIE, TRATTI, MOSSE } from './piloti.js';
import { gara, GARA, inGara, avviaGara, fermaGara, distacco, luciAccese } from './gara.js';
import { layoutView } from './vista2d.js';
import { saveLast } from './salvataggi.js';
import { resetCar, centra, syncUI } from './interfaccia.js';

/* =====================================================================
   GARA: pannello delle scelte, semaforo, classifica e risultato
   ===================================================================== */
const pc=v=>Math.round(v*100)+' %';
const CURSORI=[ // [oggetto, chiave, etichetta, min, max, passo, formato]
  [GARA,'avversari','Avversari',1,PILOTI.length,1,v=>v],
  [GARA,'giri','Giri',1,20,1,v=>v],
  [GARA,'bravura','Bravura di tutti i piloti',.7,1.1,.01,pc],
  [GARA,'presa','Grip che usano gli avversari',.6,1,.01,pc],
  [GARA,'parto','Parti in posizione',1,PILOTI.length+1,1,v=>v>GARA.avversari?'ultimo':v+'°'],
  [GARA,'scia','Scia: quanta aria in meno',0,.6,.05,v=>v?pc(v):'spenta'],
  [GARA,'sorpTempo','Sorpasso in classifica dopo',0,5,.5,v=>v?v.toFixed(1).replace('.',',')+' s':'subito'],
  [GARA,'sorpMetri','…o con un vantaggio di',0,20,1,v=>v?v+' m':'subito'],
  [URTO,'rimbalzo','Urti: rimbalzo',0,1,.05,pc],
  [URTO,'attrito','Urti: attrito tra le fiancate',0,1,.05,pc],
];
/* i sei tratti, detti semplici */
const SPIEGA={velocita:'Quanto va vicino al limite della sua auto. Basso: gira più piano ma con margine.',
  aggressivita:'Quanto volentieri attacca. Alto: si infila anche in poco spazio e frena tardi.',
  difesa:'Quanto si sposta per chiudere la porta a chi prova a passarlo.',
  precisione:'Quanto è pulito alla guida. Alto: sbaglia di rado la linea e il punto di frenata.',
  riflessi:'Quanto presto si accorge di quello che fanno gli altri: da 0,35 secondi (0 %) a 0,08 (100 %).',
  freddezza:'Quanto resta preciso con qualcuno attaccato dietro. Basso: sotto pressione sbaglia di più.'};
let scelto=0;
$('garaP').innerHTML=`<p class="why">Gli avversari hanno la tua stessa fisica: gomme, sospensioni, pattinamenti, urti. Nessun aiuto nascosto e nessuno ti aspetta.</p>
  <div class="seg"><button id="garaVia" type="button"></button><button id="garaStop" type="button">Termina</button></div>
  <div class="seg" id="garaAuto"><button type="button" data-g="uguali">Auto come la tua</button><button type="button" data-g="miste">Auto miste</button></div>
  <p class="why">Come la tua: stesso modello, massa, motore e cambio; aiuti di serie e assetto di serie (di fabbrica, se guidi un\'auto speciale). Miste: solo Classica, Corta e Lunga a turno, perché le auto speciali vanno troppo diverse tra loro. Queste scelte valgono dalla prossima partenza.</p>`
  +CURSORI.map(([,k,n,a,b,s])=>`<div class="row"><label for="g_${k}">${n}</label><output id="gO_${k}"></output><input type="range" id="g_${k}" min="${a}" max="${b}" step="${s}"></div>`).join('')
  +`<p class="why">Grip che usano gli avversari: prima della partenza ogni modello d'auto fa una prova sul piazzale, a 100 e 160 km/h col volante che si chiude piano, e si misura quanto tiene davvero in curva. Gli avversari calcolano curve e frenate con questa quota della tenuta vera, e in curva dosano il gas per non mangiarsi il grip che serve di lato. All'80&nbsp;% la Classica gira quasi come prima (circa il 2&nbsp;% più piano); Sergente, Porchetta, Merenders e le altre, che tengono meno di quanto dice la formula del consiglio, rallentano quanto basta per restare in pista. Al 100&nbsp;% vanno al limite vero ed escono spesso. Il tuo consiglio a schermo non cambia.</p>`
  +`<p class="why">Sorpasso in classifica: chi ti affianca sale di posto solo quando il sorpasso regge per quel tempo, o subito se è davanti di quei metri. Così la posizione a schermo non balla tra due auto affiancate in frenata. Con uno dei due su «subito» si conta come prima, a ogni centimetro. Solo classifica: la gara e i piloti non cambiano.</p>`
  +`<label class="chk"><input type="checkbox" id="g_nomi"> Nomi sopra le auto</label><label class="chk"><input type="checkbox" id="g_classifica"> Classifica sullo schermo</label>
  <h3>I piloti</h3><p class="why">Il carattere cambia subito, anche in gara.</p><div class="seg" id="pilS">${PILOTI.map((p,i)=>`<button type="button" data-i="${i}"><i style="background:${p.col}"></i>${p.nome}</button>`).join('')}</div><p class="why" id="pilD"></p>`
  +Object.entries(TRATTI).map(([k,n])=>`<div class="row"><label for="t_${k}">${n}</label><output id="tO_${k}"></output><input type="range" id="t_${k}" data-t="${k}" min="0" max="1" step="0.05" aria-describedby="tD_${k}"><p class="why" id="tD_${k}">${SPIEGA[k]}</p></div>`).join('')
  +`<div class="seg"><button type="button" id="pilR">Carattere di serie</button></div><h3>Cosa sta pensando <span id="pensaN"></span></h3><div id="testa" aria-live="off"></div>`;

export function garaUI(){
  for(const [o,k,,,,,f] of CURSORI){ $('g_'+k).value=o[k]; $('gO_'+k).textContent=f(+$('g_'+k).value); }
  for(const k of ['nomi','classifica']) $('g_'+k).checked=GARA[k];
  for(const b of $('garaAuto').children) b.classList.toggle('on',b.dataset.g===GARA.auto);
  $('garaVia').textContent=inGara()?'Ricomincia (G)':'Parti con la gara (G)'; $('garaStop').disabled=!inGara();
  const p=PILOTI[scelto]; $('pensaN').textContent=p.nome; for(const b of $('pilS').children) b.classList.toggle('on',+b.dataset.i===scelto); $('pilD').textContent=`${p.nome}, ${p.detto}.${scelto>=GARA.avversari?' Non corre: servono almeno '+(scelto+1)+' avversari.':''}`;
  for(const k in TRATTI){ $('t_'+k).value=p[k]; $('tO_'+k).textContent=pc(p[k]); }
}
for(const [o,k] of CURSORI){ const e=$('g_'+k); e.addEventListener('input',()=>{ o[k]=+e.value; garaUI(); }); e.addEventListener('change',()=>e.blur()); }
for(const k of ['nomi','classifica']) $('g_'+k).addEventListener('change',e=>{ GARA[k]=e.target.checked; garaHUD(); e.target.blur(); });
for(const k in TRATTI){ const e=$('t_'+k); e.addEventListener('input',()=>{ PILOTI[scelto][k]=+e.value; garaUI(); }); e.addEventListener('change',()=>e.blur()); }
const tocca=(id,fn)=>$(id).addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; b.blur(); fn(b); saveLast(); });      // blur: se no la barra spaziatrice (freno a mano) lo ripreme
tocca('garaAuto',b=>{ GARA.auto=b.dataset.g; garaUI(); });
tocca('pilS',b=>{ scelto=+b.dataset.i; garaUI(); pensa(); });
tocca('pilR',()=>{ for(const k in TRATTI) PILOTI[scelto][k]=DI_SERIE[scelto][k]; garaUI(); });
tocca('garaVia',parti); tocca('garaStop',smetti);
function parti(){ if(stato.mode!=='pista'){ stato.mode='pista'; syncUI(); } avviaGara(); centra(); }
function smetti(){ if(!inGara()) return; fermaGara(); resetCar(); }
addEventListener('keydown',e=>{ const t=e.target; if(e.code!=='KeyG'||e.repeat||e.metaKey||e.ctrlKey||e.altKey||t.tagName==='TEXTAREA'||(t.tagName==='INPUT'&&t.type==='text')||stato.pausa) return; parti(); });

/* ---- semaforo e risultato: cambiano con la fase della gara ---- */
let viaA=-9;
ganci.gara=()=>{ if(gara.fase==='corsa'&&gara.t<1) viaA=performance.now();      /* solo al via vero: riavvolgendo da «arrivato» si torna in corsa, ma il semaforo verde non va riacceso */
  $('garaF').hidden=gara.fase!=='fine'; document.body.classList.toggle('garaFine',gara.fase==='fine'); document.body.classList.toggle('garaLuci',gara.fase==='luci'); if(gara.fase==='fine') risultato(); garaUI(); garaHUD(); layoutView(); };
const riga=(A,k,destra,vic)=>`<li class="${A===TUA?'io':vic?'vic':''}"><b>${k+1}</b><i style="background:${A===TUA?'#ffd23f':A.col}"></i><span>${A.nome}</span><em>${destra}</em></li>`;
function risultato(){ const o=gara.ordine, primo=o[0], mio=o.indexOf(TUA)+1, meglio=TUA.giriT.length?Math.min(...TUA.giriT):0;
  $('garaF').innerHTML=`<b>${mio===1?'Hai vinto':mio+'° al traguardo'}</b><p>Partivi ${TUA.parte}°. Giro migliore ${fmt(meglio)}.${TUA.riavv?` Riavvolto ${TUA.riavv} ${TUA.riavv>1?'volte':'volta'}.`:''}</p><ul>${o.map((A,k)=>riga(A,k,A.fine?k?'+'+(A.fine-primo.fine).toFixed(1)+' s':fmt(A.fine):'in pista')).join('')}</ul><div class="seg"><button type="button" class="on" data-r="1">Rifai la gara</button><button type="button" data-r="0">Torna alle prove</button></div>`; }
$('garaF').addEventListener('click',e=>{ const b=e.target.closest('[data-r]'); if(!b) return; b.blur(); b.dataset.r==='1'?parti():smetti(); });

/* ---- classifica: 12 volte al secondo basta. Distacchi da chi ti sta davanti e dietro, in secondi ---- */
let finiti=0, classifica=''; const secondi=s=>s.toFixed(s<9.95?1:0);      // da 10 secondi in su il decimo non serve, e sul telefono non ci sta
const conSegno=(segno,s)=>s<.05?'0,0':segno+conVirgola(secondi(s));      // appaiate: "−0.0" non vuol dire niente
export function garaHUD(){
  const s=$('semaforo'), luci=gara.fase==='luci', via=gara.fase==='corsa'&&performance.now()-viaA<900; s.hidden=!(luci||via); if(!s.hidden){ const n=luciAccese(); s.classList.toggle('via',via); [...s.children].forEach((l,i)=>l.classList.toggle('on',via||i<n)); }
  const h=$('garaH'), si=inGara()&&GARA.classifica&&!(gara.fase==='fine'); if(h.hidden===si){ h.hidden=!si; layoutView(); }
  if(gara.fase==='fine'&&gara.finiti!==finiti) risultato(); finiti=gara.finiti;
  /* sul telefono restano solo le righe "vic": chi ti precede e chi ti segue. Se sei primo o ultimo, i due più vicini: così il riquadro è sempre alto uguale */
  if(si){ const o=gara.ordine, mio=o.indexOf(TUA), da=Math.max(0,Math.min(o.length-3,mio-1)); const t=`<div><b>${mio+1}°</b><small>/${o.length}</small><span>Giro ${Math.max(1,Math.min(gara.giri,TUA.giro+1))}/${gara.giri}</span></div><ul>${o.map((A,k)=>riga(A,k,gara.fase==='luci'||k===mio?'':conSegno(k<mio?'−':'+',k<mio?distacco(A,TUA):distacco(TUA,A)),k>=da&&k<da+3)).join('')}</ul>`; if(t!==classifica){ classifica=t; h.innerHTML=t; } }
  pensa();
}
/* ---- la testa del pilota scelto, dal vivo: i punteggi delle mosse e cosa vede ---- */
function pensa(){ const el=$('testa'); if(!el.clientWidth) return; const p=PILOTI[scelto], A=gara.auto.find(a=>a.testa&&a.testa.ca===p);
  if(!A||!A.ora||!A.testa.cu&&!A.testa.punti.linea||gara.fase==='luci'){ el.innerHTML=`<p class="why">${A?'Aspetta il semaforo.':'Si vede durante la gara: a ogni mossa possibile il pilota dà un punteggio e fa quella più alta.'}</p>`; return; }
  const T=A.testa, cu=T.cu, d=T.dav&&T.dav.ds<60?T.dav:null, km=v=>Math.round(Math.abs(v)*3.6), dv=d?A.ora.v-d.v:0;
  el.innerHTML=Object.entries(MOSSE).map(([k,n])=>{ const v=T.punti[k]; return `<div class="${k===T.mossa?'on':''}${v==null?' no':''}"><span>${n}</span><u><i style="width:${v==null?0:Math.max(0,Math.min(100,v))}%"></i></u><em>${v==null?'–':Math.round(v)}</em></div>`; }).join('')
    +`<p class="why">${A.pos}° a ${km(A.ora.v)} km/h. ${d?`Davanti, a ${Math.round(Math.max(0,d.ds-d.lun))} m, ${d.B.nome==='Tu'?'ci sei tu':'c\'è '+d.B.nome}: ${km(dv)<2?'stessa velocità':p.nome+(dv>0?' guadagna ':' perde ')+km(dv)+' km/h'}. `:'Davanti ha strada libera. '}${cu?`Curva a ${cu.verso>0?'sinistra':'destra'} fra ${Math.round(cu.d)} m.`:'Nessuna frenata in vista.'}${T.errore>1?' Sta sbagliando la staccata.':''}${A.inScia>.2?' È in scia.':''}</p><p class="why">La sua auto sul piazzale tiene ${T.prof.tenuta.g.map(x=>x.toFixed(2).replace('.',',')).join(' e ')} g (a 100 e 160 km/h). Grip con cui conta curve e frenate: ${Math.round(T.prof.k*100)}&nbsp;% di quello della formula del consiglio.</p>`; }
