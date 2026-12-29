import { stato, $, ganci } from './stato.js';
import { volumeGenerale, fermaVibrazione } from './audio.js';
import { layoutView } from './vista2d.js';
import { saveLast } from './salvataggi.js';
import { mapUI, hintUI, resetCar } from './interfaccia.js';
import { lap } from './cronometro.js';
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
  $('pausaB').classList.toggle('on',si); $('pausaV').hidden=!si; document.body.classList.toggle('ferma',si); aiutiUI(); $('pausaN').hidden=true; scegliVoce(0);
}
$('versioneP').textContent=$('versione').textContent;      // a schermo intero e sul telefono girato la testata non si vede: il numero si legge qui
$('pausaB').addEventListener('click',e=>{ pausa(); e.currentTarget.blur(); });      // blur: altrimenti la barra spaziatrice (freno a mano) lo ripreme
/* VOCI DEL MENU DI PAUSA: mouse, dito, o controller (croce su/giù sceglie, A preme). Si parte sempre da «Riprendi»: A due volte di fila non fa danni */
const VOCI=['riprendi','pz_tc','pz_esc','pz_rete','pz_ang','pausaRep','pausaVia']; let voce=0;
function scegliVoce(k){ voce=(k+VOCI.length)%VOCI.length; VOCI.forEach((id,i)=>$(id).classList.toggle('scelta',i===voce&&!!stato.padRef)); }
/* AIUTI IN PAUSA (Lorenzo, 27 dicembre 2026). Questa è la copia di chi sviluppa: TC, ESP e rete anti-testacoda si regolano tutti; nel gioco finale (js/cliente/corsa.js) si regola solo il TC.
   Non sono regolazioni in più: muovono i cursori veri del pannello e ne leggono il valore. m = quanto vale 1 del pannello qui (100 = percentuale). Il pulsante di ESP e rete spegne e riaccende:
   riaccendendo torna l'ultimo valore usato, altrimenti 100 % */
const RIGHE={pz_tc:{s:'tc',m:100},pz_esc:{s:'esc',m:100,si:'acceso',no:'spento'},pz_rete:{s:'spinGuard',m:100,si:'accesa',no:'spenta'},pz_ang:{s:'spinAngle',m:1}};
for(const [id,q] of Object.entries(RIGHE)){ q.riga=$(id); q.cur=q.riga.querySelector('input'); q.su=q.riga.querySelector('button'); q.out=q.riga.querySelector('output'); q.ultimo=100;
  q.cur.addEventListener('input',()=>mettiAiuto(id,+q.cur.value)); q.cur.addEventListener('change',()=>{ q.ultimo=+q.cur.value||q.ultimo; }); q.cur.addEventListener('pointerup',()=>q.cur.blur());      // blur: col cursore scelto i tasti di guida non rispondono
  if(q.su) q.su.addEventListener('click',e=>{ const v=vale(q); if(v) q.ultimo=v; mettiAiuto(id,v?0:q.ultimo); if(e.detail) q.su.blur(); }); }
function vale(q){ return Math.round($('s_'+q.s).value*q.m); }
function aiutiUI(){ for(const [id,q] of Object.entries(RIGHE)){ const v=vale(q), t=id==='pz_ang'?v+'° di traverso':!v?q.no||'spento':q.su&&v===100?q.si:q.su?q.si+' · '+v+' %':v+' %';
    if((q.su||q.out).textContent!==t) (q.su||q.out).textContent=t; if(q.su){ q.su.setAttribute('aria-pressed',!!v); q.su.setAttribute('aria-label',q.cur.ariaLabel+': '+t); } if(document.activeElement!==q.cur&&+q.cur.value!==v) q.cur.value=v; }
  const giu=!vale(RIGHE.pz_rete); RIGHE.pz_ang.cur.disabled=giu; RIGHE.pz_ang.riga.classList.toggle('ferma',giu); }      // con la rete spenta l'angolo non fa niente: si vede spento
function mettiAiuto(id,v){ const q=RIGHE[id]; if(q.cur.disabled) return; v=Math.max(+q.cur.min,Math.min(+q.cur.max,v)); if(v===vale(q)) return; const s=$('s_'+q.s); s.value=v/q.m; s.dispatchEvent(new Event('input',{bubbles:true})); aiutiUI(); q.cur.value=v;
  if(lap.active&&!stato.gara){ $('pausaN').textContent='Questo giro non conta: si riparte dal prossimo.'; $('pausaN').hidden=false; lap.valid=false; } }
$('riprendi').addEventListener('click',e=>{ pausa(false); e.currentTarget.blur(); });
$('pausaRep').addEventListener('click',e=>{ e.currentTarget.blur(); pausa(false); $('replayB').click(); if(!stato.replay) pausa(true); });      // passa dal pulsante Replay: replay.js sta più in alto e non si importa da qui. Niente da rivedere: si resta in pausa, il perché lo dice il messaggio
$('pausaVia').addEventListener('click',e=>{ e.currentTarget.blur(); pausa(false); resetCar(); });
/* non mentre si spostano i riquadri o si sceglie l'auto: lì la pausa la gestisce quella schermata */
ganci.riprendi=()=>{ if(!stato.pausa||stato.menu||document.body.classList.contains('sposta')) return false; const q=RIGHE[VOCI[voce]]; if(!q) $(VOCI[voce]).click(); else if(q.su) q.su.click(); return true; };
const attuatore=()=>stato.padRef&&stato.padRef.vibrationActuator||undefined;
let startPrima=false, crPrima=0, lrPrima=0, lrT=0, padPrima='';
export function leggiStart(){
  const id=stato.padRef?stato.padRef.id:''; if(id!==padPrima){ padPrima=id; if(id) fermaVibrazione(attuatore()); }   // appena collegato: spengo ciò che un'altra pagina può aver lasciato acceso
  const b=stato.padRef&&stato.padRef.buttons[9], ora=!!(b&&b.pressed); if(ora&&!startPrima) pausa(); startPrima=ora;
  const c=k=>!!(stato.padRef&&stato.padRef.buttons[k]&&stato.padRef.buttons[k].pressed), cr=c(12)?-1:c(13)?1:0; if(cr&&!crPrima&&stato.pausa&&!$('pausaV').hidden) scegliVoce(voce+cr); crPrima=cr;
  if(!stato.pausa||$('pausaV').hidden) return; aiutiUI();                              // il pannello resta usabile in pausa: i due posti dicono sempre lo stesso numero
  const lr=c(14)?-1:c(15)?1:0, ms=performance.now(); if(!lr) lrT=0; else if(RIGHE[VOCI[voce]]&&(lr!==lrPrima||ms>lrT)){ const q=RIGHE[VOCI[voce]]; lrT=ms+(lr!==lrPrima?400:90); mettiAiuto(VOCI[voce],vale(q)+5*lr); q.ultimo=vale(q)||q.ultimo; } lrPrima=lr; }   // tasto Menu del controller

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
