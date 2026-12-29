import * as T from '../vendor/three.module.js';
import { stato, $ } from './stato.js';
import { P, CARS, carPreset, DT, g, cedimento, SL, fabbrica, altBar } from './parametri.js';      // g: gravità, serve alle bilance e al pendolo del gancio
import { nuovaAuto, conAuto, step } from './fisica.js';
import { costruisciAuto, dimenticaCielo } from './carrozzeria.js';
import {bordi,scarichi, lucida, finestrini, satinati } from './lucido.js';
import { inciampo } from './rete.js';
import { CERCHI, cerchioDi } from './cerchi.js';
import { poseCar, zRuota, LUCE } from './vista3d.js';
import { cambiaAuto } from './salvataggi.js';
import { creditoHTML } from './importate.js';

/* =====================================================================
   IL GARAGE: la schermata per scegliere l'auto (abbozzo A, con le bilance dell'abbozzo C)
   Si apre dal pannello Auto e copre tutto. Il banco intanto resta fermo dov'era (stato.menu, vedi main.js).
   NIENTE FISICA FINTA: l'auto del garage è un'auto in più, con i parametri che avresti scegliendola, e si muove con step() di fisica.js,
   come gli avversari (conAuto). Quindi rimbalzi, chili sulle ruote e inclinazioni sono quelli del gioco.
   Sempre col motore 3D (Lorenzo, 19 dicembre 2026: «Garage sul 3D»): lo dice la scritta sotto le prove.
   Prove da ferma: alzarla e lasciarla cadere (con la gru o a mano, trascinandola) e mettere una ruota su un rialzo.
   I sacchi da 100 kg c'erano fino al 18 dicembre 2026: tolti su richiesta di Lorenzo, erano solo una prova. Nella guida non sono mai arrivati.
   ===================================================================== */

const RIALZO=0.10;          // altezza del blocco sotto una ruota (m)
const ALTO=3;               // quanto in alto si può portare l'auto, con la gru o a mano (m da terra alle ruote)
const NOTA='Solleva l\'auto con le ruote libere, poi la lascia cadere sulle sue molle. Oppure prendila col mouse o col dito e tirala su: quando la lasci, cade.';
const NOTA_GRU={dritta:'Gru dritta: quattro bracci, l\'auto sale e scende in piano qualunque sia il peso.',
  gancio:'Appesa a un gancio: con la gru il gancio è al centro del tetto, a mano dove la prendi. L\'auto ruota finché il baricentro sta sotto il gancio, oscilla e si calma: un pendolo vero, e cade storta come pende.'};
/* ASSETTO NEL GARAGE: i cursori che decidono come l'auto sale, scende e rimbalza. Sono gli stessi del pannello (stesse etichette e misure, da SL) e quello che cambi
   resta quando premi «Guida questa» (Lorenzo, 18 dicembre). «Di fabbrica» li riporta ai valori dell'auto */
const ASSETTO=['springF','springR','dampF','dampR','ammEF','ammER','arbF','arbR','clrF','clrR','travF','travR','estF','estR'];
const AUTO=Object.keys(CARS), TRAZ={fwd:'anteriore',rwd:'posteriore',awd:'integrale'}, RUOTE=['ant. sx','ant. dx','post. sx','post. dx'];
const it=(v,n=0)=>v.toLocaleString('it-IT',{minimumFractionDigits:n,maximumFractionDigits:n});
let G=null;                                       // tutto il garage: lo monta la prima apertura

/* I PARAMETRI CHE AVRESTI scegliendo l'auto k dal pannello. Invece di ricopiare le regole di cambiaAuto (assetto di fabbrica, cassetti, modello di guida),
   la si chiama davvero e poi si rimette tutto com'era: così garage e pannello non possono dare risultati diversi.
   L'auto che stai già guidando resta com'è, col tuo assetto */
function anteprima(k){
  if(k===P.car) return {...P};
  const vecchi={...P}, assetti=JSON.parse(JSON.stringify(stato.assetti)), cerchio=stato.cerchio;
  try{ cambiaAuto(carPreset(k),true); return {...P}; }
  finally{ for(const q of Object.keys(P)) if(!(q in vecchi)) delete P[q]; Object.assign(P,vecchi); stato.assetti=assetti; stato.cerchio=cerchio; }
}

function monta(){
  const el=document.createElement('div'); el.id='garage'; el.hidden=true; el.setAttribute('role','dialog'); el.setAttribute('aria-label','Garage: scegli l\'auto');
  el.innerHTML=`<canvas id="gGl"></canvas>
  <div class="gBarra"><h2>Garage</h2><span>scegli l'auto, provala da ferma</span>
    <div class="gRialzi" id="gRuote" title="Solo grafica: la guida non cambia. Le auto importate tengono sempre le ruote del loro modello"><button type="button" data-r="vecchia">Ruote vecchie</button><button type="button" data-r="vere">Ruote vere</button></div>
    <div class="gRialzi" id="gForme" title="Solo grafica: la guida non cambia"><button type="button" data-f="0">Forme scelte</button><button type="button" data-f="1">Tutte v1</button><button type="button" data-f="2">Tutte v2</button><button type="button" data-f="3">Prova v3</button></div>
    <div class="gDx"><button type="button" id="gTorna">← Torna al banco</button><button type="button" id="gGuida" class="gPrimo">Guida questa</button></div></div>
  <section class="gPan gProve" aria-label="Prove sull'auto">
    <h3>Prove sull'auto</h3>
    <button type="button" id="gAlza">⇡ Alza e lascia</button>
    <label class="gRiga" for="gAlt"><span>da</span><input type="range" id="gAlt" min="0.05" max="3" step="0.05" value="0.4"><b id="gAltO">40 cm</b></label>
    <div class="gRialzi" id="gGru"><button type="button" data-gru="dritta" aria-pressed="true">Gru dritta</button><button type="button" data-gru="gancio" aria-pressed="false">A un gancio</button></div>
    <p class="gNota" id="gGruN">${NOTA_GRU.dritta}</p>
    <p class="gNota" id="gCaduta">${NOTA}</p>
    <p class="gNota">Nel garage l'auto si muove sempre col motore fisico 3D, qualunque modello di guida tu usi in pista.</p>
    <canvas id="gGraf" width="420" height="120" hidden aria-label="Quanto sale e scende la scocca nei secondi dopo l'atterraggio"></canvas>
    <h3>Ruota su un rialzo di ${RIALZO*100} cm</h3>
    <div class="gRialzi" id="gRialzo">${RUOTE.map((n,i)=>`<button type="button" data-r="${i}" aria-pressed="false">${n}</button>`).join('')}</div>
    <h3>Assetto</h3>
    <p class="gNota">Cambialo e rifai la prova: quando torni a guidare, l'auto ha questo assetto.</p>
    <div id="gAssetto">${ASSETTO.map(k=>{ const d=SL.find(x=>x[0]===k); return `<label class="gReg"><span>${d[1]}</span><b id="gAo_${k}"></b><input type="range" id="gA_${k}" data-k="${k}" min="${d[2]}" max="${d[3]}" step="${d[4]}"></label>`; }).join('')}</div>
    <button type="button" id="gFabbrica">Di fabbrica</button>
  </section>
  <section class="gPan gScheda" aria-label="Scheda dell'auto">
    <h2 id="gNome"></h2><p id="gDetto"></p><p class="gNota" id="gCrediti"></p>
    <div id="gDati"></div>
    <h3>Bilance sotto le ruote</h3>
    <canvas id="gBil" width="560" height="300" aria-label="Chili su ogni ruota, visti dall'alto"></canvas>
    <div id="gTot"></div>
  </section>
  <button type="button" class="gFr" id="gPrima" aria-label="Auto precedente">‹</button><button type="button" class="gFr" id="gDopo" aria-label="Auto successiva">›</button>
  <div class="gFila" id="gFila">${AUTO.map(k=>`<button type="button" data-k="${k}"><i style="background:${CARS[k].col}"></i>${CARS[k].name}</button>`).join('')}</div>
  <p class="gScorri">Scorri in giù: prove, assetto e bilance</p>
  <p class="gAiuto">Trascina l'auto in su per alzarla, lasciala per farla cadere · trascina intorno per girare · rotella o due dita per avvicinarti · ← → cambi auto · Esc torna al banco</p>`;
  document.body.appendChild(el);

  let R; try{ R=new T.WebGLRenderer({canvas:$('gGl'),antialias:true}); }catch(e){ R=null; }
  G={el,R,k:null,A:null,M:null,rialzo:[0,0,0,0],alza:null,mano:null,gru:'dritta',caduta:null,acc:0,prev:0,giro:{yaw:-0.62,pitch:0.32,dist:7.2,fermo:0},punti:new Map(),ripresa:null,scegli:null};
  if(R){
    R.setPixelRatio(Math.min(stato.dprMax,window.devicePixelRatio||1)); R.toneMapping=T.CustomToneMapping; R.shadowMap.enabled=true; R.shadowMap.type=T.PCFShadowMap;
    R.domElement.addEventListener('webglcontextrestored',()=>{ try{ dimenticaCielo(R); if(G.k) rifai(); } catch(e){ inciampo(e); } });      // la scheda video è tornata: riflessi da rifare (vedi vista3d.js)
    const S=new T.Scene(); S.background=new T.Color(0x141518);
    const C=new T.PerspectiveCamera(34,1,0.1,200);
    const tot=1.87*Math.PI, sole=new T.DirectionalLight(0xffffff,tot*0.7), cielo=new T.HemisphereLight(0xeaf3ff,0x2c2925,tot*0.3);
    sole.position.set(-5,9,4); sole.castShadow=true; Object.assign(sole.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:1,far:30}); sole.shadow.mapSize.set(2048,2048); sole.shadow.bias=-0.0004;
    S.add(sole,cielo);
    // pavimento scuro e pedana: dove l'auto appoggia è quota 0, come il piazzale della fisica
    const pav=new T.Mesh(new T.CircleGeometry(40,64),new T.MeshStandardMaterial({color:0x1d1f23,roughness:0.95})); pav.rotation.x=-Math.PI/2; pav.position.y=-0.07; pav.receiveShadow=true;
    const ped=new T.Mesh(new T.CylinderGeometry(4.2,4.3,0.07,72),new T.MeshStandardMaterial({color:0x2b2e34,roughness:0.8})); ped.position.y=-0.035; ped.receiveShadow=true;
    const anello=new T.Mesh(new T.RingGeometry(4.0,4.07,72),new T.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:0.35})); anello.rotation.x=-Math.PI/2; anello.position.y=0.002;
    S.add(pav,ped,anello);
    Object.assign(G,{S,C,sole,cielo});
  }
  $('gTorna').onclick=()=>chiudiMenuAuto();
  $('gGuida').onclick=()=>{ const k=G.k, mod={...G.mod}; chiudiMenuAuto(); if(G.scegli) G.scegli(k,mod); };      // con le regolazioni cambiate qui
  $('gPrima').onclick=()=>giraAuto(-1); $('gDopo').onclick=()=>giraAuto(1);
  $('gFila').onclick=e=>{ const b=e.target.closest('button'); if(b) mostra(b.dataset.k); };
  $('gAlza').onclick=()=>alza(+$('gAlt').value);
  $('gAssetto').oninput=e=>{ const k=e.target.dataset.k; if(!k) return; const v=+e.target.value; G.A.P[k]=v; G.mod[k]=v; assettoUI(); scheda(); };
  $('gFabbrica').onclick=()=>{ const f=fabbrica(G.k,G.A.P.muF)||{}, c=carPreset(G.k); for(const k of ASSETTO){ const v=k in f?f[k]:k in c?c[k]:P0[k]; if(Number.isFinite(v)){ G.A.P[k]=v; G.mod[k]=v; } } assettoUI(); scheda(); };
  $('gGru').onclick=e=>{ const b=e.target.closest('button'); if(b) scegliGru(b.dataset.gru); };
  /* ruote vecchie o vere (21 dicembre): stesso interruttore del pannello («Vista · sviluppo»), così la scelta si salva e vale anche in pista.
     Si ricostruisce solo l'auto del garage, tenendo l'assetto cambiato qui */
  $('gForme').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; document.querySelector(`#formeS button[data-f="${b.dataset.f}"]`).click(); ruoteGarage(); rifai(); b.blur(); };
  $('gRuote').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; document.querySelector(`#ruoteS button[data-r="${b.dataset.r}"]`).click(); ruoteGarage(); rifai(); b.blur(); };
  $('gAlt').oninput=()=>{ $('gAltO').textContent=Math.round($('gAlt').value*100)+' cm'; };
  $('gRialzo').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; const i=+b.dataset.r; G.rialzo[i]=G.rialzo[i]?0:RIALZO; b.setAttribute('aria-pressed',G.rialzo[i]>0); };
  const cv=$('gGl'); cv.addEventListener('pointerdown',giuSuTela); cv.addEventListener('pointermove',muoviSuTela); cv.addEventListener('pointerup',suSuTela); cv.addEventListener('pointercancel',suSuTela);
  cv.addEventListener('wheel',e=>{ e.preventDefault(); avvicina(Math.exp(e.deltaY*0.0012)); },{passive:false});
  addEventListener('keydown',tasti,{capture:true});
  new ResizeObserver(misura).observe(el);
}

/* ---- apertura e chiusura ---- */
export function apriMenuAuto(scegli){
  if(!G) monta(); G.scegli=scegli; G.el.hidden=false; stato.menu=true; document.body.classList.add('garageAperto');
  if(!G.R){ $('gNome').textContent='Il garage ha bisogno della grafica 3D, che su questo dispositivo non parte'; return; }
  G.k=null; ruoteGarage(); mostra(P.car); misura(); G.prev=performance.now(); G.R.setAnimationLoop(fotogramma); $('gGuida').focus();
}
function ruoteGarage(){ G.el.querySelectorAll('#gRuote button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.r===stato.ruote)); G.el.querySelectorAll('#gForme button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.f===stato.forme)); }
export function chiudiMenuAuto(){ if(!G||G.el.hidden) return; G.el.hidden=true; stato.menu=false; document.body.classList.remove('garageAperto'); if(G.R) G.R.setAnimationLoop(null); }

/* rifà l'auto del garage tenendo l'assetto cambiato qui */
function rifai(){ const k=G.k, mod={...G.mod}; G.k=null; mostra(k); for(const [q,v] of Object.entries(mod)){ G.A.P[q]=v; G.mod[q]=v; } assettoUI(); }

function tasti(e){
  if(!G||G.el.hidden) return;
  if(e.code==='Escape') chiudiMenuAuto(); else if(e.code==='ArrowLeft') giraAuto(-1); else if(e.code==='ArrowRight') giraAuto(1); else if(e.code==='Enter'&&e.target.tagName!=='BUTTON') $('gGuida').click();
  else if(e.code==='Tab'||e.code==='Space'||e.code==='Enter') return;      // la tastiera serve ancora a spostarsi tra i pulsanti del garage
  e.stopImmediatePropagation(); e.preventDefault();                       // gli altri tasti non arrivano al banco, che è fermo dietro
}
function giraAuto(d){ const i=AUTO.indexOf(G.k); mostra(AUTO[(i+d+AUTO.length)%AUTO.length]); }

/* ---- l'auto: parametri, fisica, carrozzeria ---- */
/* i cursori dell'assetto mostrano i valori dell'auto del garage; il testo lo scrive il formato del pannello, calcolato con i parametri di questa auto (conAuto) */
function assettoUI(){ conAuto(G.A,()=>{ for(const k of ASSETTO){ const d=SL.find(x=>x[0]===k), v=G.A.P[k]; $('gA_'+k).value=v; $('gAo_'+k).textContent=d[5](v); } }); }
const P0={...P};      // i valori con cui parte il gioco: per un cursore che l'auto non ha di suo (la corsa in estensione del 3D)
function mostra(k){
  if(k===G.k) return; G.k=k;
  G.rialzo=[0,0,0,0]; G.el.querySelectorAll('#gRialzo button').forEach(b=>b.setAttribute('aria-pressed','false')); G.alza=null; G.mano=null; G.caduta=null; $('gCaduta').textContent=NOTA; $('gGraf').hidden=true;
  const p=anteprima(k);
  G.A=nuovaAuto({...p}); Object.assign(G.A.car,{rialzo:[0,0,0,0],z:0,vz:0,ap:0,air:false,presa:null}); G.mod={}; assettoUI();
  // la carrozzeria, come la monta la vista 3D (vista3d.js, buildCar): stesso disegno, stesse ruote, stesso cerchio
  if(G.M){ G.S.remove(G.M.g); G.M.g.traverse(x=>{ if(x.geometry) x.geometry.dispose(); }); G.M.mats.forEach(m=>m.dispose());
    /* anche i blocchi di legno: stanno nella stanza e non attaccati all'auto, quindi andavano tolti a parte. Prima restavano lì sotto l'auto dopo */
    G.M.blocchi.forEach(b=>{ G.S.remove(b); b.geometry.dispose(); b.material.dispose(); }); }
  const ws=+$('wheelS').value||2, Cd=CARS[k], cer=cerchioDi(k,stato.cerchio);
  const A=conAuto(G.A,()=>costruisciAuto({...Cd,L:p.wb,T:p.tr,wid:Cd.wid+(p.tr-Cd.T),dT:p.tr-Cd.T,cerchio:cer},false,ws,zRuota(ws),G.R,stato.ruote==='vere'));
  const gr=new T.Group(), tilt=new T.Group(); gr.add(tilt); tilt.add(A.body,...A.wheels.map(w=>w.hold));
  for(const m of A.riflettono) m.envMapIntensity=2*LUCE.riflessi*m.userData.riflesso;
  satinati(A.riflettono[3],null,G.R,null,LUCE.cerchiSatinati,A.riflettono[0].envMap); bordi(A.riflettono[1],LUCE.cerchiSatinati); scarichi(A,G.R,null,LUCE.cerchiSatinati); finestrini(A,G.R,null,LUCE.vetriCielo,false); lucida(A,G.R,null,LUCE.verniceLucida);      // la stessa vernice della pista, con la luce di mezzogiorno del garage
  gr.traverse(o=>{ if(o.isMesh) o.castShadow=true; });
  const blocchi=[0,1,2,3].map(()=>{ const b=new T.Mesh(new T.BoxGeometry(1.1,1,0.75),new T.MeshStandardMaterial({color:0x9a7448,roughness:0.9})); b.castShadow=b.receiveShadow=true; b.visible=false; G.S.add(b); return b; });
  G.M={...A,g:gr,tilt,blocchi}; G.S.add(gr);
  G.R.toneMappingExposure=LUCE.luminosita;
  $('gCrediti').innerHTML=creditoHTML(Cd.credito); $('gCrediti').hidden=!Cd.credito;      /* auto importate: i crediti del modello 3D (licenza CC BY) */
  $('gNome').textContent=Cd.nome||Cd.name; $('gDetto').textContent=Cd.detto||'Una delle tre auto di base: passo, carreggiata e meccanica si cambiano dai cursori.';
  G.dati={cer:CERCHI[cer]?CERCHI[cer].nome:cer, p};
  G.el.querySelectorAll('#gFila button').forEach(b=>b.classList.toggle('on',b.dataset.k===k));
  $('gGuida').textContent=k===P.car?'Torna a guidarla':'Guida questa';
  scheda(); inquadra();
  G.acc=DT; disegna(0); bilance();
  /* quota del tetto da terra, dove si aggancia la gru: altezza da terra della fisica più l'altezza della scocca disegnata. Non la quota del tetto a video:
     con le ruote ingrandite la scocca disegnata sale, il baricentro della fisica no (il gancio veniva 115 cm sopra il baricentro invece di 80) */
  const bb=new T.Box3().setFromObject(A.body); G.tetto=(p.clrF+p.clrR)/2+(bb.max.y-bb.min.y);      // un passo di fisica subito: senza, al primo disegno le ruote non hanno ancora una posizione
}

/* ---- prove: alza e lascia, con la gru o a mano ----
   Il garage gira sempre col MOTORE 3D (fisica3d.js), qualunque modello di guida tu stia usando in pista: lì l'auto è un corpo rigido vero, e la gru la tiene
   con forze vere (car.presa). Niente più numeri spostati a mano: l'auto sale, pende, oscilla e cade come la muove la fisica.
   Le altezze del garage (cursore, mano, risultato) sono quelle della gomma più bassa da terra (car.daTerra, la misura il motore 3D). */
function scegliGru(q){ G.gru=q; G.el.querySelectorAll('#gGru button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.gru===q)); $('gGruN').textContent=NOTA_GRU[q]; }
/* la presa: col gancio, un punto della scocca (dal baricentro: x avanti, y a sinistra, z in su); dritta, i quattro bracci */
const prendi=(h,v,b)=>{ G.A.car.presa=G.gru==='gancio'?{tipo:'gancio',b:b||gancioTetto(),h,v}:{tipo:'dritta',h,v}; };
/* gancio della gru: al centro del tetto, sopra il centro della scocca (5 cm davanti al centro del passo, vista3d.js). Altezza: tetto da terra meno l'altezza del baricentro */
const gancioTetto=()=>{ const p=G.A.P; return [(p.wb*(1-p.wf)-p.wb*p.wf)/2+0.05,0,Math.max(0.3,G.tetto-conAuto(G.A,altBar))]; };
const daTerra=()=>Math.max(0,G.A.car.daTerra||0);
const pende=()=>{ const t=G.A.car.th||0; return Math.abs(t)<0.002?'':`, pende di ${it(Math.abs(t)*57.3)}° ${t<0?'col muso su':'col muso giù'}`; };
function alza(h){ G.alza={h,t:0,ferma:0}; G.mano=null; G.caduta=null; prendi(h,0.9); $('gCaduta').textContent='Su…'; $('gGraf').hidden=true; }
/* lasciata dalla gru o dalla mano: da qui si misura la caduta */
function lascia(){ const c=G.A.car; G.alza=null; G.mano=null; c.presa=null;
  G.caduta={v:0,basso:9,t:0,tt:0,tF:null,tR:null,quieto:0,fondo:false,traccia:[],da:daTerra(),ap:c.th||0,tocca:false}; $('gCaduta').textContent='Giù!'; }
const pesa=o=>o?o.map(x=>x.Fz):[0,0,0,0];
function passoGarage(){
  const c=G.A.car;
  for(let i=0;i<4;i++){ const d=G.rialzo[i]-c.rialzo[i]; c.rialzo[i]+=Math.sign(d)*Math.min(Math.abs(d),0.25*DT); }      // il blocco entra in 0,4 s: niente colpo finto
  /* la gru: sale a 0,9 m/s, poi tiene ferma l'auto almeno mezzo secondo e la molla. Col gancio aspetta che abbia smesso di dondolare (meno di mezzo grado al secondo), al massimo 10 s */
  if(G.alza){ const a=G.alza, w=c.b3&&c.b3.w?Math.hypot(...c.b3.w):0; a.t+=DT;
    /* calma = rotazione sotto mezzo grado al secondo per 0,5 s di fila: in cima a un dondolio l'auto è ferma un attimo, ma non è calma (la mollava a 14° invece di 19°) */
    a.calma=w<0.009?(a.calma||0)+DT:0;
    if(daTerra()>=a.h-0.01){ a.ferma+=DT; if(a.ferma>0.5&&(G.gru!=='gancio'||a.calma>0.5||a.ferma>10)) lascia(); }
    if(G.alza&&G.gru==='gancio') $('gCaduta').textContent=`Su… a ${it(daTerra()*100)} cm${pende()}`; }
  /* la mano: l'auto va verso l'altezza voluta a 3 m/s al massimo, così uno strappo del mouse non la teletrasporta */
  if(G.mano){ if(!c.presa) prendi(G.mano.h,3,G.mano.b); c.presa.h=G.mano.h;
    if(!G.mano.prog) $('gCaduta').textContent=`In mano a ${it(daTerra()*100)} cm${pende()}: lasciala per farla cadere.`; }
  const vzPrima=c.b3?c.b3.v[2]:0;
  step(DT);
  const k=G.caduta; if(k){ const F=pesa(G.A.tel.out), tocca=F.some(x=>x>1);
    k.tt+=DT;
    if(tocca&&!k.tocca){ k.tocca=true; k.v=Math.max(0,-vzPrima); }      // velocità del baricentro nell'istante in cui la prima gomma porta peso
    /* quale assale tocca per primo: il primo passo in cui le sue gomme portano peso */
    if(k.tF==null&&F[0]+F[1]>1) k.tF=k.tt; if(k.tR==null&&F[2]+F[3]>1) k.tR=k.tt;
    /* ferma = scocca quasi immobile per 0,3 s. La discesa si misura dal livello dove si ferma: con una ruota sul rialzo non è lo zero */
    if(k.tocca){ k.t+=DT; k.basso=Math.min(k.basso,c.zb); k.fondo=k.fondo||G.A.tel.floorF>0||G.A.tel.floorR>0; if(Math.round(k.t/DT)%4===0) k.traccia.push(c.zb);
      k.quieto=Math.abs(c.dzb)<0.01&&Math.abs(c.dth)<0.02&&Math.abs(c.dphi)<0.02?k.quieto+DT:0;
      if(k.quieto>0.3||k.t>6){ const prima=k.tF==null||k.tR==null||Math.abs(k.tF-k.tR)<0.02?'con le quattro ruote insieme':k.tR<k.tF?`prima dietro, davanti ${it(k.tF-k.tR,2)} s dopo`:`prima davanti, dietro ${it(k.tR-k.tF,2)} s dopo`;
        $('gCaduta').textContent=`Da ${it(k.da*100)} cm${Math.abs(k.ap)>0.01?`, inclinata di ${it(Math.abs(k.ap)*57.3)}°`:''}: tocca ${prima}. Atterra a ${it(k.v,1)} m/s, la scocca scende ${it((c.zb-k.basso)*100)} cm sotto il punto dove si ferma${k.fondo?' e tocca terra col fondo':''}, e si ferma in ${it(k.t-0.3,1)} s.`; grafico(k.traccia,c.zb); G.caduta=null; } } }
}
/* IL RIMBALZO DISEGNATO: scocca rispetto al punto dove si ferma, in cm, dal contatto all'arresto. Sotto la riga = più bassa (molle compresse) */
function grafico(L,fine){ const cv=$('gGraf'), x=cv.getContext('2d'), W=cv.width, H=cv.height, m=Math.max(0.01,...L.map(v=>Math.abs(v-fine))), sx=(W-50)/Math.max(1,L.length-1), sy=(H/2-12)/m;
  cv.hidden=false; x.clearRect(0,0,W,H); x.strokeStyle='#3a3e46'; x.lineWidth=1; x.beginPath(); x.moveTo(44,H/2); x.lineTo(W,H/2); x.stroke();
  x.fillStyle='#a3a29c'; x.font='18px Inter,sans-serif'; x.textAlign='right'; x.textBaseline='middle'; x.fillText('+'+it(m*100),40,12); x.fillText('0',40,H/2); x.fillText('−'+it(m*100),40,H-12);
  x.strokeStyle='#ffd23f'; x.lineWidth=3; x.beginPath(); L.forEach((v,i)=>x[i?'lineTo':'moveTo'](46+i*sx,H/2-(v-fine)*sy)); x.stroke();
}

/* ---- ogni fotogramma: fisica a passo fisso, poi disegno ---- */
function fotogramma(now){ const dt=Math.min(0.1,(now-G.prev)/1000); G.prev=now; G.acc+=window.__freeze?0:dt; disegna(dt); }      // __freeze ferma anche il garage (foto di un istante, come in main.js)
function disegna(dt){
  const modo=stato.mode; stato.mode='piazzale';      // l'auto del garage sta in piano a quota zero, lontana dalla pista e dalle sue barriere
  try{ conAuto(G.A,()=>{ while(G.acc>=DT){ passoGarage(); G.acc-=DT; }
    const c=G.A.car, t=G.A.tel; if(!t.out) return;
    /* col 3D l'auto si mette tutta col quaternione del corpo rigido (car.b3) e le ruote dove sono davvero (car.rd), come in pista (vista3d.js) */
    poseCar(G.M,c.x,c.y,c.h,c.phi,c.th,c.delta,t.a,t.b,+($('suspX')?$('suspX').value:3),true,c.rd,c.zb,null,t.out.map(o=>o.camber),c.b3||null);
    /* i blocchi stanno sul pavimento sotto le ruote, non attaccati all'auto: quando la gru la alza restano giù */
    const pos=[[t.a,G.A.P.tr/2],[t.a,-G.A.P.tr/2],[-t.b,G.A.P.tr/2],[-t.b,-G.A.P.tr/2]], ch=Math.cos(c.h), sh=Math.sin(c.h);
    G.M.blocchi.forEach((b,i)=>{ const h=c.rialzo[i]; b.visible=h>0.002; b.scale.y=h; const X=c.x+pos[i][0]*ch-pos[i][1]*sh, Y=c.y+pos[i][0]*sh+pos[i][1]*ch; b.position.set(X,h/2,-Y); b.rotation.set(0,c.h,0); }); });
  } finally { stato.mode=modo; }
  // telecamera: gira piano da sola finché non la tocchi
  const o=G.giro; if(!G.punti.size&&(o.fermo-=dt)<0) o.yaw+=dt*0.12;
  const T0=new T.Vector3(0,0.75+daTerra()*0.7,0);      /* la telecamera segue l'auto in su: a 3 m resterebbe fuori dall'inquadratura */
  G.C.position.set(T0.x+o.dist*Math.cos(o.pitch)*Math.cos(o.yaw),T0.y+o.dist*Math.sin(o.pitch),T0.z+o.dist*Math.cos(o.pitch)*Math.sin(o.yaw)); G.C.lookAt(T0);
  G.R.render(G.S,G.C);
  if((G.tBil=(G.tBil||0)+dt)>0.08){ G.tBil=0; bilance(); }
}
function misura(){ if(!G||!G.R||G.el.hidden) return; const cv=$('gGl'), w=cv.clientWidth, h=cv.clientHeight; if(!w||!h) return; G.R.setSize(w,h,false); G.C.aspect=w/h; G.C.updateProjectionMatrix(); inquadra(); }
/* distanza a cui l'auto intera (ruote ingrandite comprese) sta nella larghezza dello schermo, con un po' d'aria: su un telefono in verticale serve stare più lontani */
function inquadra(){ if(!G.M||G.giro.mano) return; const cv=$('gGl'), w=cv.clientWidth||1, h=cv.clientHeight||1, libero=w>900?w-2*300:w;      /* sul Mac i due pannelli coprono i lati: conta solo lo spazio tra loro */
  const lungo=G.M.len+1.2, mezzo=Math.atan(Math.tan(G.C.fov*Math.PI/360)*libero/h); G.giro.dist=Math.max(6.5,Math.min(18,lungo*0.62/Math.tan(mezzo))); }

/* ---- scheda e bilance ---- */
function scheda(){
  const p=G.A.P, riga=(a,b)=>`<div class="gR"><span>${a}</span><b>${b}</b></div>`, pc=v=>it(v*100)+' %';
  $('gDati').innerHTML=riga('Massa',it(p.mass)+' kg')+riga('Peso davanti',pc(p.wf))+riga('Altezza del baricentro',it(conAuto(G.A,altBar)*100)+' cm')
    +riga('Trazione',TRAZ[p.drive]||p.drive)+riga('Coppia massima',it(p.cMax)+' N·m')+riga('Altezza da terra',conAuto(G.A,()=>{ const [f,r]=cedimento(); return Math.abs(f)+Math.abs(r)<0.001&&p.clrF===p.clrR?it(p.clrF*100)+' cm':`davanti ${it((p.clrF-f)*100)}, dietro ${it((p.clrR-r)*100)} cm`; }))+riga('Cerchio',G.dati.cer);
}
function bilance(){
  const cv=$('gBil'), x=cv.getContext('2d'), W=cv.width, H=cv.height, t=G.A.tel, p=G.A.P; if(!t.out) return;
  const c=G.A.car, kg=t.out.map(o=>o.Fz/g), L=p.wb, Tr=p.tr, s=Math.min((W-250)/(2*(L/2+Math.max(CARS[G.k].ovF,CARS[G.k].ovR))),(H-70)/(Tr+0.24)), cx=W/2, cy=H/2;
  const X=v=>cx+v*s, Y=v=>cy-v*s, colF=getComputedStyle(document.body).getPropertyValue('--front').trim()||'#3fd0ff', colR=getComputedStyle(document.body).getPropertyValue('--rear').trim()||'#ff4fa3';
  x.clearRect(0,0,W,H);
  // l'auto vista dall'alto, muso a destra: la sua sinistra è in alto
  const Cd=CARS[G.k], av=L/2+Cd.ovF+0.05, die=L/2+Cd.ovR-0.05, lx=Math.max(av,die), ly=Tr/2+0.12;      /* muso e coda veri del modello 3D (+0,05: il centro della scocca sta 5 cm davanti al centro del passo) */
  x.fillStyle=Cd.col; x.globalAlpha=0.85; x.beginPath(); x.roundRect(X(-die),Y(ly),(av+die)*s,2*ly*s,14); x.fill(); x.globalAlpha=1;
  x.fillStyle='#20242b'; x.beginPath(); x.roundRect(X(-0.55),Y(ly-0.16),1.25*s,(2*ly-0.32)*s,8); x.fill();
  const WP=[[L/2,Tr/2],[L/2,-Tr/2],[-L/2,Tr/2],[-L/2,-Tr/2]];
  x.font='700 26px Inter,sans-serif'; x.textBaseline='middle';
  WP.forEach(([a,b],i)=>{ x.fillStyle='#111'; x.fillRect(X(a)-22,Y(b)-9,44,18); x.fillStyle=i<2?colF:colR; x.textAlign=a>0?'left':'right';
    const vuota=kg[i]<0.5; const tx=a>0?X(lx)+10:X(-lx)-10; x.font='600 18px Inter,sans-serif'; x.fillText(RUOTE[i],tx,Y(b)-15); x.font='700 26px Inter,sans-serif'; x.fillText(vuota?'staccata':it(kg[i])+' kg',tx,Y(b)+12); });
  // baricentro: sta a (1−peso davanti)·passo dall'asse davanti, sempre sulla linea di mezzo
  const gx=X(L/2-(1-p.wf)*L), r=11; x.strokeStyle='#ffd23f'; x.lineWidth=3; x.beginPath(); x.arc(gx,cy,r,0,7); x.moveTo(gx-r-5,cy); x.lineTo(gx+r+5,cy); x.moveTo(gx,cy-r-5); x.lineTo(gx,cy+r+5); x.stroke();
  const tot=kg.reduce((a,b)=>a+b,0), dav=kg[0]+kg[1];
  $('gTot').innerHTML=`<div class="gR"><span>Sulle bilance</span><b>${it(tot)} kg · davanti ${it(tot>1?dav/tot*100:0)} %</b></div>`
    +`<div class="gR"><span>Diagonali</span><b>${it(kg[0]+kg[3])} · ${it(kg[1]+kg[2])} kg</b></div>`
    +`<div class="gR"><span>Baricentro</span><b>${it((1-p.wf)*L*100)} cm dietro l'asse davanti, in mezzo</b></div>`
    +(c.air      /* per aria le bilance non sanno niente: si legge l'assetto vero dell'auto (ap > 0 = muso su), quello che si vede appesa al gancio */
      ?`<div class="gR"><span>Beccheggio, per aria</span><b>${it(Math.abs(c.ap||0)*57.3,1)}°${Math.abs(c.ap||0)>0.0005?((c.ap||0)>0?' muso su':' muso giù'):''}</b></div>`
      :`<div class="gR"><span>Rollio · beccheggio</span><b>${it(Math.abs(c.phi)*57.3,1)}° · ${it(Math.abs(c.th)*57.3,1)}°${Math.abs(c.th)>0.0005?(c.th>0?' muso giù':' coda giù'):''}</b></div>`);
}

/* ---- mano: girare, avvicinarsi, alzare l'auto ---- */
function avvicina(f){ const o=G.giro; o.mano=true; o.dist=Math.max(3.2,Math.min(16,o.dist*f)); o.fermo=4; }
function raggio(e){ const r=$('gGl').getBoundingClientRect(), v=new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1), ray=new T.Raycaster(); ray.setFromCamera(v,G.C); return ray; }
const sullAuto=e=>raggio(e).intersectObject(G.M.g,true).length>0;
function giuSuTela(e){
  if(G.mano) return;                                                  // un secondo dito mentre tieni l'auto: niente
  /* presa sull'auto (un dito solo): si alza tirando in su. Metri per pixel alla distanza della telecamera, così l'auto segue il dito */
  if(G.punti.size===0&&sullAuto(e)){ $('gGl').setPointerCapture(e.pointerId);
    const pt=raggio(e).intersectObject(G.M.g,true)[0].point, loc=G.M.g.worldToLocal(pt.clone());      // il punto preso, nel sistema dell'auto: x avanti dal baricentro, y in su da terra
    G.mano={id:e.pointerId,b:[loc.x,-loc.z,Math.max(0.3,loc.y-conAuto(G.A,altBar))],y0:e.clientY,h0:daTerra(),h:daTerra(),mpp:2*G.giro.dist*Math.tan(G.C.fov*Math.PI/360)/($('gGl').clientHeight||1)}; G.alza=null; G.caduta=null; $('gGraf').hidden=true; G.giro.fermo=4; return; }
  $('gGl').setPointerCapture(e.pointerId); G.punti.set(e.pointerId,{x:e.clientX,y:e.clientY}); G.giro.fermo=4;
}
function muoviSuTela(e){
  const m=G.mano; if(m&&m.id===e.pointerId){ m.h=Math.max(0,Math.min(ALTO,m.h0+(m.y0-e.clientY)*m.mpp)); G.giro.fermo=4; return; }
  if(!e.buttons&&e.pointerType==='mouse'){ $('gGl').style.cursor=sullAuto(e)?'grab':''; return; }      // col mouse: la manina sopra l'auto dice che si può prendere
  const q=G.punti.get(e.pointerId); if(!q) return;
  if(G.punti.size===2){ const [a,b]=[...G.punti.values()], prima=Math.hypot(a.x-b.x,a.y-b.y); q.x=e.clientX; q.y=e.clientY; const [c,d]=[...G.punti.values()]; avvicina(prima/Math.max(1,Math.hypot(c.x-d.x,c.y-d.y))); return; }
  const o=G.giro; o.yaw+=(e.clientX-q.x)*0.008; o.pitch=Math.max(0.06,Math.min(1.35,o.pitch+(e.clientY-q.y)*0.006)); o.fermo=4; q.x=e.clientX; q.y=e.clientY;
}
function suSuTela(e){ if(G.mano&&G.mano.id===e.pointerId){ lascia(); return; } G.punti.delete(e.pointerId); }

/* per i test (window.__sim.garage): stato dell'auto del garage e comandi senza mouse */
export const garageTest={
  get aperto(){ return !!G&&!G.el.hidden; }, get auto(){ return G&&G.k; }, get P(){ return G&&G.A&&{...G.A.P}; }, get car(){ return G&&G.A&&{...G.A.car}; },
  kg(){ return G.A.tel.out.map(o=>o.Fz/g); }, mostra:k=>mostra(k), alza:h=>alza(h), rialzo:(i,h=RIALZO)=>{ G.rialzo[i]=h; }, mano:(h,b)=>{ G.mano={h,prog:true,b}; G.alza=null; G.caduta=null; }, lascia:()=>lascia(), gru:q=>scegliGru(q), get presa(){ const p=G.A.car.presa; return p&&{...p}; }, get daTerra(){ return G.A.car.daTerra; }, vista:y=>{ G.giro.yaw=y; G.giro.fermo=99; }, get ruoteDisegnate(){ const c=G.A.car; return c.air?null:ruoteVere(c); }, lascia:()=>lascia(),
  get blocchi(){ let n=0; G.S.traverse(o=>{ if(o.isMesh&&o.geometry.parameters&&o.geometry.parameters.width===1.1&&o.geometry.parameters.depth===0.75) n++; }); return n; },      // blocchi di legno nella stanza: sempre 4
  get caduta(){ return $('gCaduta').textContent; }, get giro(){ return G.giro; },
};
