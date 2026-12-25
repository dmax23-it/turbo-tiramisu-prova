import { stato, $, ganci } from './stato.js';
import { volumeGenerale, fermaVibrazione } from './audio.js';
import { layoutView } from './vista2d.js';
import { saveLast } from './salvataggi.js';
import { mapUI, hintUI } from './interfaccia.js';
import { misure, mostraPrestazioni } from './prestazioni.js';

/* =====================================================================
   SCHERMO: pausa e riquadri chiudibili col mouse
   Ogni riquadro ha la sua ×. Si riapre dal menu accanto al pulsante di pausa, sempre allo stesso posto.
   ===================================================================== */

/* ---- PAUSA. Si ferma il TEMPO della simulazione (main.js non chiama più step), non il disegno: si può ancora guardare
   la scena, cambiare vista e muovere i cursori. Il cronometro conta il tempo simulato, quindi si ferma da solo. ---- */
export function pausa(si=!stato.pausa){
  stato.pausa=si; volumeGenerale(); if(si) fermaVibrazione(attuatore());
  $('pausaB').textContent=si?'▶':'❚❚'; $('pausaB').title=$('pausaB').ariaLabel=si?'Riprendi (Esc)':'Pausa (Esc)';
  $('pausaB').classList.toggle('on',si); $('pausaV').hidden=!si; document.body.classList.toggle('ferma',si);
}
$('versioneP').textContent=$('versione').textContent;      // a schermo intero e sul telefono girato la testata non si vede: il numero si legge qui
$('pausaB').addEventListener('click',e=>{ pausa(); e.currentTarget.blur(); });      // blur: altrimenti la barra spaziatrice (freno a mano) lo ripreme
$('riprendi').addEventListener('click',e=>{ pausa(false); e.currentTarget.blur(); });
/* non mentre si spostano i riquadri o si sceglie l'auto: lì la pausa la gestisce quella schermata */
ganci.riprendi=()=>{ if(!stato.pausa||stato.menu||document.body.classList.contains('sposta')) return false; pausa(false); return true; };
const attuatore=()=>stato.padRef&&stato.padRef.vibrationActuator||undefined;
let startPrima=false, padPrima='';
export function leggiStart(){
  const id=stato.padRef?stato.padRef.id:''; if(id!==padPrima){ padPrima=id; if(id) fermaVibrazione(attuatore()); }   // appena collegato: spengo ciò che un'altra pagina può aver lasciato acceso
  const b=stato.padRef&&stato.padRef.buttons[9], ora=!!(b&&b.pressed); if(ora&&!startPrima) pausa(); startPrima=ora; }   // tasto Menu del controller

/* ---- RIQUADRI: per ognuno come sapere se è aperto e come aprirlo o chiuderlo ---- */
let mappaPrima=2;                                   // misura della minimappa da ridare quando si riapre
const RIQ={
  tel:{nome:'Telemetria', aperto:()=>!$('tel').classList.contains('off'), metti:v=>$('tel').classList.toggle('off',!v)},
  mappa:{nome:'Minimappa', aperto:()=>stato.mapSize>0, metti:v=>{ if(stato.mapSize) mappaPrima=stato.mapSize; stato.mapSize=v?mappaPrima:0; mapUI(); }},
  giri:{nome:'Velocità, marcia e giri', aperto:()=>!$('giri').classList.contains('off'), metti:v=>$('giri').classList.toggle('off',!v)},
  comandi:{nome:'Comandi da tastiera', aperto:()=>$('showH').checked, metti:v=>{ $('showH').checked=v; hintUI(); }},
  prest:{nome:'Prestazioni', aperto:()=>misure.acceso, metti:v=>{ if(v!==misure.acceso) mostraPrestazioni(v); }},
  pannello:{nome:'Regolazioni e titolo', aperto:()=>!document.body.classList.contains('solo'), metti:v=>document.body.classList.toggle('solo',!v)},
};
function riquadro(id,v){ RIQ[id].metti(v); schermoUI(); layoutView(); saveLast(); }
for(const b of document.querySelectorAll('[data-chiudi]')) b.addEventListener('click',()=>{ b.blur(); riquadro(b.dataset.chiudi,false); });
$('panX').addEventListener('click',e=>{ e.currentTarget.blur(); riquadro('pannello',!RIQ.pannello.aperto()); });

$('riqM').innerHTML=Object.entries(RIQ).map(([id,r])=>`<label><input type="checkbox" data-r="${id}"> ${r.nome}</label>`).join('')+'<div><button type="button" data-tutti="1">Mostra tutti</button><button type="button" data-tutti="0">Nascondi tutti</button></div><div><button type="button" id="spostaB">Sposta e ingrandisci</button></div>';
$('riqM').addEventListener('change',e=>{ const c=e.target; if(c.dataset.r){ riquadro(c.dataset.r,c.checked); c.blur(); } });
$('riqM').addEventListener('click',e=>{ const b=e.target.closest('[data-tutti]'); if(!b) return; for(const id in RIQ) if(id!=='prest'||b.dataset.tutti==='0') RIQ[id].metti(b.dataset.tutti==='1'); schermoUI(); layoutView(); saveLast(); b.blur(); });   // "mostra tutti" non accende il contatore: è uno strumento, non un comando
function menu(v){ $('riqM').hidden=!v; $('riqB').classList.toggle('on',v); if(v) schermoUI(); }
$('riqB').addEventListener('click',e=>{ menu($('riqM').hidden); e.currentTarget.blur(); });
addEventListener('pointerdown',e=>{ if(!e.target.closest('#barra')) menu(false); });
export function schermoUI(){
  for(const c of document.querySelectorAll('#riqM [data-r]')) c.checked=RIQ[c.dataset.r].aperto();
  const p=RIQ.pannello.aperto(); $('panX').textContent=p?'›':'‹'; $('panX').title=$('panX').ariaLabel=p?'Chiudi le regolazioni':'Apri le regolazioni';
}
/* ---- SEZIONI DEL PANNELLO, apribili e richiudibili. In index.html e in interfaccia.js una sezione è solo un titolo seguito dalle sue cose:
   qui ogni titolo diventa un pulsante con la freccia e ciò che lo segue finisce in una scatola da mostrare o nascondere.
   Un titolo aggiunto domani si comporta allo stesso modo senza fare altro. ---- */
const SEZ={};
for(const h of $('panel').querySelectorAll('h2')){
  const id=h.textContent.trim().toLowerCase(), box=document.createElement('section'), corpo=document.createElement('div'), b=document.createElement('button');
  let n=h.nextSibling; while(n&&n.nodeName!=='H2'&&n.id!=='groups'&&n.id!=='groupsDev'){ const poi=n.nextSibling; corpo.append(n); n=poi; }
  box.className='sez'; corpo.id='sez_'+id.replace(/\W+/g,'-'); b.type='button'; b.textContent=h.textContent; b.setAttribute('aria-controls',corpo.id);
  h.replaceWith(box); h.replaceChildren(b); box.append(h,corpo); SEZ[id]={b,corpo,h};
  b.addEventListener('click',e=>{ const apro=!stato.sez.includes(id); stato.sez=apro?[...stato.sez,id]:stato.sez.filter(x=>x!==id);
    const mac=box.closest('.macro'); if(apro&&mac&&!stato.sez.includes('m:'+mac.dataset.m)) stato.sez.push('m:'+mac.dataset.m);   /* una sezione aperta da fuori (scorciatoia, test) apre anche la sua macro */
    sezUI();
    if(!apro) h.scrollIntoView({block:'nearest'});             // chiusa da metà scorrimento: il titolo resta sotto gli occhi
    if(e.detail) b.blur(); });                                // cliccata col mouse: la barra spaziatrice resta il freno a mano
}
/* ---- MACRO CATEGORIE: le sezioni raccolte in poche scatole più grandi, ognuna apribile e richiudibile.
   «Solo sviluppatore» prende tutto quello che sta in #groupsDev (vedi interfaccia.js) più la sezione «Di serie»:
   è ciò che Lorenzo regola in fase di test e il cliente finale non vedrà. Una sezione non elencata finisce lì, così non si perde. ---- */
const MACRO=[
  ['guida','Guida','pista, gara, tempi e fondo',['dove','riavvolgi','gara','tempi','condizioni']],
  ['auto','Auto','scegli l\'auto, guarda il motore',['auto','motore']],
  ['assetto','Assetto','tutto quello che si regola sull\'auto',['assetti pronti','i miei assetti','gomme','sospensioni','camber e convergenza','fine corsa e tamponi','freni','aerodinamica','cambio']],
  ['aiuti','Aiuti e stile di guida','ABS, ESP, trazione, sterzo e aiuti sullo schermo',['aiuti alla guida','stile di guida']],
  ['schermo','Schermo e suono','grafica, vista, minimappa e audio',['vista','audio']],
  ['sviluppo','Solo sviluppatore','in prova adesso, il cliente non li vedrà',['di serie']],
];
const MAC={}, dove={};
for(const [id,nome,sotto,sez] of MACRO){
  const box=document.createElement('section'), t=document.createElement('div'), b=document.createElement('button'), corpo=document.createElement('div');
  box.className='macro'+(id==='sviluppo'?' dev':''); box.dataset.m=id; t.className='macroT'; b.type='button'; corpo.id='mac_'+id; b.setAttribute('aria-controls',corpo.id);
  b.innerHTML=`<span>${nome}</span>`+(sotto?`<small>${sotto}</small>`:''); t.append(b); box.append(t,corpo); $('panel').append(box);
  MAC[id]={b,corpo}; for(const x of sez) dove[x]=id;
  b.addEventListener('click',e=>{ const k='m:'+id, apro=!stato.sez.includes(k); stato.sez=apro?[...stato.sez,k]:stato.sez.filter(x=>x!==k); sezUI();
    if(!apro) t.scrollIntoView({block:'nearest'}); if(e.detail) b.blur(); });
}
for(const id in SEZ){ const box=SEZ[id].h.parentElement, m=box.closest('#groupsDev')?'sviluppo':(dove[id]||'sviluppo'); MAC[m].corpo.append(box); }
for(const [id,,,sez] of MACRO) for(const x of [...sez].reverse()) if(SEZ[x]&&dove[x]===id) MAC[id].corpo.prepend(SEZ[x].h.parentElement);   // l'ordine è quello scritto sopra
$('groups').remove(); $('groupsDev').remove();
export function sezUI(){
  /* la prima volta (o con regolazioni salvate prima delle macro) si aprono le macro che contengono una sezione aperta; 'm:' ricorda che è già fatto */
  if(!stato.sez.includes('m:')) stato.sez=[...stato.sez,'m:',...MACRO.filter(([id,,,])=>Object.keys(SEZ).some(x=>stato.sez.includes(x)&&MAC[id].corpo.contains(SEZ[x].h))).map(([id])=>'m:'+id)];
  for(const id in SEZ){ const si=stato.sez.includes(id); SEZ[id].corpo.hidden=!si; SEZ[id].b.setAttribute('aria-expanded',si); }
  for(const id in MAC){ const si=stato.sez.includes('m:'+id); MAC[id].corpo.hidden=!si; MAC[id].b.setAttribute('aria-expanded',si); }
}
$('sezT').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; stato.sez=b.dataset.apri==='1'?['m:',...Object.keys(SEZ),...Object.keys(MAC).map(x=>'m:'+x)]:['m:']; sezUI(); $('panel').scrollTop=0; if(e.detail) b.blur(); });

/* ---- SCHERMO INTERO: spariscono anche le barre del browser. Entrando chiudo le regolazioni (la linguetta le riapre), uscendo tornano com'erano.
   Su iPhone Safari non lo permette alle pagine: lì il pulsante non compare. ---- */
const intero=()=>!!document.fullscreenElement;
let panPrimaIntero=true;
function schermoIntero(){ if(!document.fullscreenEnabled) return; (intero()?document.exitFullscreen():document.documentElement.requestFullscreen({navigationUI:'hide'})).catch(()=>{}); }
document.addEventListener('fullscreenchange',()=>{ const si=intero();
  if(si){ panPrimaIntero=RIQ.pannello.aperto(); RIQ.pannello.metti(false); } else if(panPrimaIntero&&!TEL_ORIZZ.matches) RIQ.pannello.metti(true);
  interoUI(); schermoUI(); layoutView(); saveLast(); });
function interoUI(){ const b=$('interoB'); b.hidden=!document.fullscreenEnabled; b.classList.toggle('on',intero()); b.title=b.ariaLabel=intero()?'Esci dallo schermo intero (F)':'Schermo intero (F)'; }
interoUI(); $('interoB').addEventListener('click',e=>{ e.currentTarget.blur(); schermoIntero(); });
addEventListener('keydown',e=>{ const t=e.target; if(e.code!=='KeyF'||e.repeat||e.metaKey||e.ctrlKey||e.altKey||t.tagName==='TEXTAREA'||(t.tagName==='INPUT'&&t.type==='text')) return; schermoIntero(); });

/* TELEFONO IN ORIZZONTALE: le regolazioni coprirebbero mezza pista, quindi girando il telefono si chiudono da sole.
   Tornando in verticale riprendono lo stato di prima. Stessa condizione di css/stile.css. */
const TEL_ORIZZ=matchMedia('(orientation:landscape) and (max-height:500px) and (pointer:coarse)');
let pannelloPrima=true;
export function giraTelefono(avvio){
  if(avvio===true&&!TEL_ORIZZ.matches) return;       // all'apertura, altrove, vale ciò che era salvato
  if(TEL_ORIZZ.matches){ pannelloPrima=RIQ.pannello.aperto(); RIQ.pannello.metti(false); scrollTo(0,0); } else RIQ.pannello.metti(pannelloPrima);
  schermoUI(); layoutView();
}
TEL_ORIZZ.addEventListener('change',giraTelefono);
addEventListener('keydown',e=>{
  if(e.code!=='Escape' || e.repeat || intero()) return;   // a schermo intero Esc serve al browser per uscire
  if(!$('riqM').hidden){ menu(false); return; }     // prima chiude il menu, se è aperto
  const t=e.target; if(t.tagName==='TEXTAREA' || (t.tagName==='INPUT' && t.type==='text')){ t.blur(); return; }
  pausa();
});

/* NIENTE ZOOM SUL TELEFONO (Lorenzo, 24 dicembre 2026: «una volta zoomato non torna più indietro e non riesco più a guidare»). Due pollici che premono e si spostano, per Safari, sono un pizzico:
   se anche uno solo è fuori da un tasto ingrandisce la pagina, e i tasti finiscono fuori dallo schermo. Safari ignora il divieto scritto nella pagina (maximum-scale) per il pizzico, quindi:
   1. si fermano i suoi gesti (gesture*) e ogni movimento con due dita; un dito solo resta libero, serve a scorrere il pannello
   2. se la vista si ingrandisce lo stesso, si riscrive la riga «viewport»: il browser rifà i conti e torna alla misura giusta */
if(document.documentElement.classList.contains('touch')){
  const ferma=e=>{ if(e.cancelable) e.preventDefault(); }, opz={passive:false,capture:true};
  for(const t of ['gesturestart','gesturechange','gestureend']) document.addEventListener(t,ferma,opz);
  document.addEventListener('touchmove',e=>{ if(e.touches.length>1) ferma(e); },opz);
  /* Safari decide se è un pizzico o un doppio tocco già quando il dito si appoggia: fermarlo al primo movimento era tardi (Lorenzo, stesso giorno: «mi fa lo zoom lo stesso su Safari»).
     Quindi si ferma l'appoggio sui tasti di guida e sulla scena, e quello di ogni secondo dito. I tasti di guida non se ne accorgono: ascoltano i pointer, che arrivano comunque.
     Pulsanti, cursori e menu col primo dito restano liberi, se no non si premerebbero più */
  const DAPREMERE='button,a,input,select,textarea,label,summary,[role=button],canvas:not(#cv):not(#gl)', tocchi=[];
  const guida=t=>!!t.closest&&(!!t.closest('#pad')||!!t.closest('#stage')&&!t.closest(DAPREMERE)&&!t.closest('#garage,#riqM,#guidaM,#garaF'));
  document.addEventListener('touchstart',e=>{ tocchi.push([...e.touches].map(t=>(t.target.closest&&t.target.closest('[id]')||{id:'?'}).id).join(' + ')); if(tocchi.length>3) tocchi.shift(); if(e.touches.length>1||guida(e.target)) ferma(e); },opz);
  let ultimo=0; document.addEventListener('touchend',e=>{ const ora=e.timeStamp, doppio=ora-ultimo<400; ultimo=ora; if(doppio&&!(e.target.closest&&e.target.closest(DAPREMERE))) ferma(e); },opz);
  const meta=document.querySelector('meta[name=viewport]'), giusta=meta.content, V=window.visualViewport; let attesa=0;
  const rimetti=()=>{ attesa=0; if(V.scale<=1.01) return; misure.zoom=V.scale.toFixed(1)+'× · '+tocchi.join(' | ');      // da leggere nel riquadro Prestazioni: su che cosa erano le dita
    meta.content='width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1.001'; setTimeout(()=>{ meta.content=giusta; scrollTo(0,0); },60); };
  if(V) V.addEventListener('resize',()=>{ if(V.scale>1.01&&!attesa) attesa=setTimeout(rimetti,150); });
}
