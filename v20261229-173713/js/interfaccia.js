import { scegliCruscotto } from './cruscotto.js';
import { scegliTarghette } from './targhette.js';
import { stato, G3, $, ganci } from './stato.js';
import { P, DEF, SL, MOTORE_DOVE, SCOPPI_KEYS, carico, GROUPS, CAR_KEYS, RES_KEYS, resistenza, STYLES, stile, PRESETS, SURF, g, CARS, CAR, chiaveForma, carPreset, bloccaggio, D2R, tyre, GOMME, gommaSerie, mettiGomma, valoriGomma, conGomma, senzaGomma, GUIDE, guidaAttiva, guidaVal, FAB_KEYS, BASE_ASSETTO, SOLO_SVILUPPO, SPIEGA_SVILUPPO, fabbrica, metteSerie, CHIAVI_GUIDA, metteStile, GUIDA_ORIGINALE, NOME_STILE, larghe, conLarghe } from './parametri.js';
import { ASSETTI_SERIE, STILE_SERIE, VISTA_SERIE, CRONOLOGIA } from './assetti_serie.js';
import { CHIAVI_VISTA, VISTA_ORIGINALE, vistaOra, elementoVista, metteVista, caricaVista, nomeVista, valVista } from './regolazioni.js';
import { motore, NODI, chiediMarcia, tras, coppiaA, scaricaA, giriA, velA, spintaA, azzeraCambio } from './motore.js';
import { PISTE } from './piste.js';
import { TERR, CL, N, TAN, caricaPista, PISTA } from './pista.js';
import { caricaTerreno } from './terreno.js';
import { lap, laps, fmt, ricalcolaSettori, flash, tempoSettore } from './cronometro.js';
import { car, tel, kb, tch, pad, skids, aidT, EV, TUA } from './fisica.js';
import { gara, inGara, fermaGara, rimetti } from './gara.js';
import { VPROF, computeProfile, speedState, linea } from './assistenza.js';
import { AE, AU, buildModel, audioToggle, audioDalPad, volumeGenerale, SERIE, caricaSerie, apriSerie, recLabel, VIB, fermaVibrazione, provaVibrazione } from './audio.js';
import { TELE } from './telecamera.js';
import { TASTI, LEVETTA } from './tasti.js';
import { FUMO, SEGNI, size, cam, layoutView, camOff, hudOff, showA, nuovaPista2D } from './vista2d.js';
import { apriMenuAuto } from './menuauto.js';
import { RIAVV, avviaNastro, finisciNastro, dimentica, quantoIndietro } from './riavvolgi.js';
import { creditoHTML } from './importate.js';
import { CERCHI, cerchioDi, cerchioSerie, cerchioValido, sceltaLetta } from './cerchi.js';
import { iconaCerchio } from './carrozzeria.js';
import { init3D, ricostruisci3D, LUCE, luceUI3D, oraUI3D } from './vista3d.js';
import { ORE } from './paesaggio.js';
import { mostraTempi, archivio, migliori } from './tempi.js';
import { setupNames, esc, pickP, cambiaAuto, diFabbrica, readCars, writeCars, readMine, writeMine, readMotori, writeMotori, MOTORE_SOLO, saveLast } from './salvataggi.js';

function applyCar(){ stato.L=P.wb; stato.T=P.tr; const key=chiaveForma(); if(G3.ok && G3.carId!==key && G3.rebuildCars) G3.rebuildCars(key); }

/* =====================================================================
   TELEMETRIA
   ===================================================================== */

const deg=r=>(r*180/Math.PI);

/* camber vero di ogni ruota in questo istante, rispetto all'asfalto: da fermo è quello del cursore, in curva il rollio lo cambia */
/* i valori si leggono all'italiana: la virgola per i decimali. Il punto delle migliaia (4.500 giri, sempre seguito da 3 cifre) resta */
const virgola=t=>String(t).replace(/(\d)\.(\d{1,2}|\d{4,})(?!\d)/g,'$1,$2');
function camberOra(){ const el=$('camOra'); if(!el.clientWidth) return; const v=(x,n)=>(x>0?'+':x<0?'−':'')+Math.abs(x).toFixed(n).replace('.',','), uno=i=>{ const o=tel.out[i]; return v(Math.abs(o.camber)<0.05?0:o.camber,1)+'° ('+v(Math.round((o.presa-1)*100),0)+'%)'; };
  el.textContent='Adesso, rispetto all\'asfalto (tra parentesi il grip):\nDavanti: sx '+uno(0)+' · dx '+uno(1)+'\nDietro: sx '+uno(2)+' · dx '+uno(3); }
export function showTel(){
  layoutView();
  const t=tel; if(!t.out) return;
  const o=t.out, kg=n=>Math.round(n/g)+' kg';
  const aF=(Math.abs(o[0].alpha)+Math.abs(o[1].alpha))/2, aR=(Math.abs(o[2].alpha)+Math.abs(o[3].alpha))/2;
  const gF=Math.max(o[0].use,o[1].use), gR=Math.max(o[2].use,o[3].use);
  const sp=Math.hypot(t.vx,t.vy);
  $('spd').textContent=Math.round(sp*3.6)+' km/h';
  $('tLf').textContent=kg(Math.max(0,t.FzF)); $('tLr').textContent=kg(Math.max(0,t.FzR));   // un assale in aria pesa 0, non meno di 0
  $('tAf').textContent=deg(aF).toFixed(1)+'°'; $('tAr').textContent=deg(aR).toFixed(1)+'°';
  $('tGf').textContent=Math.round(gF*100)+'%'; $('tGr').textContent=Math.round(gR*100)+'%';
  const bar=(el,v,col)=>{el.style.width=Math.min(100,v*100)+'%'; el.style.background=v>0.97?'#ff5a3c':col;};
  bar($('bGf'),gF,'#3fd0ff'); bar($('bGr'),gR,'#ff4fa3');
  const bal=$('bal'), diff=deg(aF-aR);
  if(car.b3&&(tel.su??1)<0.5){bal.textContent=(tel.su??1)<-0.5?'Capovolta':'Sul fianco';bal.style.background='#b3261e';bal.style.color='#fff';}      // motore 3D: l'auto si è ribaltata
  /* motore 3D: in volo o di traverso oltre 45° le parole «sovrasterzo» e «sottosterzo» non hanno senso (il giudice delle foto le vedeva durante gli urti). Solo col 3D: il piano resta com'è */
  else if(car.b3&&(car.air||(sp>3&&Math.abs(Math.atan2(t.vy||0,Math.abs(t.vx||0)))>Math.PI/4))){bal.textContent=car.air?'In aria':'Testacoda';bal.style.background='#b3261e';bal.style.color='#fff';}
  else if(Math.max(gF,gR)<0.5||sp<3){bal.textContent=sp<0.5?'Ferma':'Tranquilla';bal.style.background='#333';bal.style.color='#eceae4';}
  else if(diff>1){bal.textContent='Sottosterzo';bal.style.background='#3fd0ff';bal.style.color='#111';}
  else if(diff<-1){bal.textContent='Sovrasterzo';bal.style.background='#ff4fa3';bal.style.color='#111';}
  else {bal.textContent='Neutra';bal.style.background='#6be38b';bal.style.color='#111';}
  const z=v=>(Math.abs(v)<0.005?0:v).toFixed(2);
  // assistenza velocità: rispetto al limite di questo punto (che tiene già conto della frenata per la curva dopo)
  if(stato.mode==='pista' && showA.checked){
    $('lim').style.display='';
    // il badge è il caso peggiore lungo i prossimi 260 m: stessa logica dei colori della linea
    const vl=VPROF[stato.trackIdx], el=$('limS'); let worst=0;
    for(let k=0;k<260;k+=2) worst=Math.max(worst,speedState(sp,(stato.trackIdx+k)%N,k));
    el.textContent=['Velocità ok','Preparati','Frena ora'][worst];
    el.style.background=['#6be38b','#ffd23f','#ff5a3c'][worst]; el.style.color='#111';
    // prossima curva = punto più lento davanti, solo se è un minimo vero (non il bordo della finestra)
    let mi=0, mv=1e9; for(let k=0;k<260;k++){const i=(stato.trackIdx+k)%N; if(VPROF[i]<mv){mv=VPROF[i];mi=k;}}
    const narrow=stato.W<600||stato.H<500;
    $('limC').textContent=(mi<255 && mv<vl-1)?(narrow?`${Math.round(mv*3.6)} · ${mi} m`:`curva ${Math.round(mv*3.6)} km/h · ${mi} m`):`limite qui ${Math.round(vl*3.6)}${narrow?'':' km/h'}`;
  } else $('lim').style.display='none';
  $('gear').textContent=(stato.gear<0?'R':stato.gear+'ª')+' · '+(Math.round(stato.rpm/100)*100)+' giri';
  $('escL').classList.toggle('on',stato.simT-aidT.esc<0.3); $('tcL').classList.toggle('on',stato.simT-aidT.tc<0.3);
  drawTyre(); graficoMotore(); graficoCambio(); camberOra();
  $('tM1').textContent=`Lat ${z(t.ay/g)} g · Long ${z(t.ax/g)} g`;
  $('tM2').textContent=`Rollio ${deg(car.phi).toFixed(1)}° · Beccheggio ${deg(car.th).toFixed(1)}°`;
  $('tM3').textContent=stato.mode==='pista'?'Sotto le ruote: '+[...new Set(o.map(w=>TERR[w.terr].name))].join(', '):'';
  if(stato.mode==='pista'){ const sl=t.slope, parts=[];
    if(Math.abs(sl)>=1) parts.push((sl>0?'Salita ':'Discesa ')+Math.abs(sl).toFixed(0)+' %');
    if(t.lf<0.92) parts.push('alleggerita '+Math.round(t.lf*100)+' %'); else if(t.lf>1.08) parts.push('schiacciata '+Math.round(t.lf*100)+' %');
    if(t.bump>0.03) parts.push('dossi ±'+Math.round(t.bump*100)+' cm');
    const hit=stato.simT-EV.floorT<0.6?'Pianale a terra':stato.simT-EV.bumpT<0.6?'Tamponi':'';
    if(car.air) parts.splice(0,parts.length,'In volo '+car.airT.toFixed(1)+' s · '+car.airH.toFixed(1)+' m da terra');
    else if(stato.lastLand && stato.lastLand.t>0.25 && stato.simT-stato.lastLand.at<3) parts.splice(0,parts.length,`Salto ${stato.lastLand.t.toFixed(1)} s · ${stato.lastLand.h.toFixed(1)} m · `+(stato.lastLand.v<-6?'durissimo':stato.lastLand.v<-3.5?'duro':'morbido')+` ${(-stato.lastLand.v).toFixed(1)} m/s`);
    if(hit && stato.lastLand && stato.lastLand.t>0.25 && stato.simT-stato.lastLand.at<3 && !car.air) parts.splice(0,parts.length,hit+' · atterraggio '+(stato.lastLand.v<-6?'durissimo':stato.lastLand.v<-3.5?'duro':'morbido'));
    else if(hit) parts.unshift(hit);
    $('tM4').textContent=parts.slice(0,2).join(' · ');   // due al massimo: la terza usciva dal riquadro
    } else $('tM4').textContent='';
  // cronometro
  if(stato.mode==='pista'){
    if(lap.active){
      const lt=stato.simT-lap.t0; $('lapT').textContent=virgola(fmt(lt)); $('lapT').style.color=lap.valid?'':'#ff5a3c';
      // distacco dal migliore: confronto alla stessa distanza percorsa (dalla registrazione del fantasma)
      if(stato.best && lap.valid && !stato.gara){
        let i=Math.min(stato.best.ghost.length-1,Math.floor(lt/0.05)); const target=lap.prog;
        // cerca nel fantasma il tempo in cui aveva percorso la stessa distanza
        const gp=stato.best.ghost; let lo=0,hi=gp.length-1; while(lo<hi){const mid=(lo+hi)>>1; if(gp[mid][3]<target) lo=mid+1; else hi=mid;}
        const dd=lt-lo*0.05; if(Math.abs(dd)<0.005){$('lapD').textContent='±0,00'; $('lapD').style.color='#a3a29c';} else {$('lapD').textContent=(dd<0?'−':'+')+virgola(Math.abs(dd).toFixed(2)); $('lapD').style.color=dd<0?'#6be38b':'#ff5a3c';}
      } else { $('lapD').textContent=lap.valid?'':'non valido'; $('lapD').style.color='#ff5a3c'; }
      const ts=PISTA.nomeSettore?tempoSettore():null; $('lapS').textContent=ts!=null?PISTA.nomeSettore+' '+ts.toFixed(1).replace('.',',')+' s':'Settore '+Math.min(3,lap.splits.length+1)+'/3';      // piste con un settore che ha un nome: finito quello, resta scritto il suo tempo
    } else { $('lapT').textContent='—'; $('lapD').textContent=''; $('lapS').textContent='Passa dal traguardo'; }
    const gg=inGara()?TUA.giriT:null; $('lapB').textContent=gg?'Miglior giro '+(gg.length?virgola(fmt(Math.min(...gg))):'—'):'Migliore '+(stato.best?virgola(fmt(stato.best.time)):'—');      // in gara i giri non entrano nei Tempi: qui si vede il migliore di questa gara
  }
}
export { archivio, migliori };
export function renderLaps(){
  mostraTempi();
  const ul=$('laps');
  if(!laps.length){ ul.innerHTML='<li class="empty">Ancora nessun giro completo.</li>'; return; }
  ul.innerHTML=laps.map(l=>`<li class="${!l.valid?'inv':stato.best&&l.time===stato.best.time?'best':''}"><span>Giro ${l.n}</span><b>${fmt(l.time)}</b><span>${setupNames[l.setup]?esc(setupNames[l.setup]):'assetto '+l.setup}${l.mixed?' (cambiato)':''}${l.riavv?' ↺'+l.riavv:''}</span></li>`).join('');
}
ganci.giroFinito=renderLaps;

/* Controller (Gamepad API, mappatura standard Xbox):
   MAPPA SCELTA DA LORENZO il 27 dicembre 2026, uguale col cambio automatico e manuale: levetta sinistra = sterzo, RT = gas, LT = freno/retro, A = marcia su (e «riprendi», «riparti dopo il riavvolgimento»),
   X = marcia giù (A e X scambiati da Lorenzo la sera stessa, dopo averli guidati), B = freno a mano, Y = riavvolgi, RB e croce su/giù = telecamera, LB = replay, croce sinistra = segna, Vista = registra, tre lineette = pausa. Replay e «torna alla partenza» stanno anche nel menu di pausa.
   I grilletti sono analogici: puoi parzializzare gas e freno, che con la tastiera è impossibile. */
const DZ=0.10;                                   // zona morta della levetta
let padName='', aWas=false, xWas=false, yWas=false, rbWas=false, crWas=false, bMuta=false, eraPausa=false;
export function readPad(){
  for(const k in pad) pad[k]=0;
  // nei test automatici (webdriver) il controller vero non esiste: non deve guidare né vibrare. window.__gp = controller finto
  const gp=[...(navigator.webdriver?window.__gp||[]:navigator.getGamepads?navigator.getGamepads():[])].find(p=>p&&p.connected);
  if(!gp){ stato.padRef=null; aWas=xWas=yWas=rbWas=crWas=bMuta=false; if(padName){padName=''; padLabel();} return; }
  stato.padRef=gp;
  if(gp.id!==padName){padName=gp.id; padLabel();}
  if(!AU.on&&gp.buttons.some(b=>b&&b.pressed)) audioDalPad();
  let x=gp.axes[0]||0;
  // zona morta + curva: piccoli movimenti = correzioni fini, a fondo corsa = sterzo pieno
  x=Math.abs(x)<DZ?0:Math.sign(x)*((Math.abs(x)-DZ)/(1-DZ))**1.6;
  pad.left=Math.max(0,-x); pad.right=Math.max(0,x);
  const trig=b=>{const v=b?b.value:0; return v<0.04?0:v;};
  pad.gas=trig(gp.buttons[7]); pad.brake=trig(gp.buttons[6]);
  const giu=k=>!!(gp.buttons[k]&&gp.buttons[k].pressed), a=giu(0), b=giu(1), x2=giu(2), y=giu(3), rb=giu(5), cr=giu(12)||giu(13), fermo=stato.pausa||eraPausa; eraPausa=stato.pausa;
  /* nel replay il controller lo legge replay.js: qui nessun comando all'auto, e si ricorda solo cosa è premuto (uscendo con B non deve tirare il freno a mano) */
  if(stato.replay){ pad.left=pad.right=pad.gas=pad.brake=pad.hand=0; aWas=a; bMuta=b; xWas=x2; yWas=y; rbWas=rb; crWas=cr; return; }
  /* A: prima di tutto riprende dalla pausa (o preme la voce scelta) e fa ripartire dopo un riavvolgimento; quella pressione non cambia anche marcia. Solo guidando sale di marcia.
     eraPausa: il menu del gioco cliente può togliere la pausa un attimo prima che si legga A qui */
  if(a&&!aWas){ if(stato.pausa) ganci.riprendi(); else if(stato.attesa!==null) ripartiOra(); else if(!fermo&&P.camMan) chiediMarcia(1); }
  if(x2&&!xWas&&!fermo&&stato.attesa===null&&P.camMan) chiediMarcia(-1);
  /* B: freno a mano, finché lo tieni */
  if(!b) bMuta=false; pad.hand=b&&!bMuta&&stato.attesa===null?1:0;
  /* RB e croce su/giù: telecamera. In pausa la croce sceglie la voce del menu (schermo.js) */
  if(rb&&!rbWas||cr&&!crWas&&!fermo) giraVista();
  if(y&&!yWas) riavvolgiOra();      // Y riavvolge, come nei giochi di corse moderni
  aWas=a; xWas=x2; yWas=y; rbWas=rb; crWas=cr;
}
function padLabel(){
  const el=document.getElementById('padInfo'); if(!el) return;
  /* \u00a0 = spazio che non va a capo: il tasto resta attaccato a quello che fa */
  el.textContent=padName?['Controller: levetta sterza','RT gas','LT freno','B freno a mano',...(P.camMan?['A marcia su','X marcia giù']:[]),'A riprende e fa ripartire','Y riavvolgi','RB o croce su/giù telecamera','LB replay','croce sinistra segna','Vista registra','tre lineette pausa'].map(t=>t.replace(/ /g,'\u00a0')).join(' · '):'Controller: premi un tasto per collegarlo';
  el.style.color=padName?'#6be38b':'';
}
addEventListener('gamepadconnected',padLabel); addEventListener('gamepaddisconnected',()=>{padName='';padLabel();});

/* =====================================================================
   COMANDI
   ===================================================================== */
const KEYS={ArrowUp:'gas',KeyW:'gas',ArrowDown:'brake',KeyS:'brake',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'hand'};
addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT' && e.target.type==='range') return;
  // mentre scrivi in un campo di testo (nome dell'assetto, import) i tasti sono lettere, non comandi di guida
  const tg=e.target, tt=tg.tagName;
  if(tt==='TEXTAREA' || tg.isContentEditable || (tt==='INPUT' && !['range','checkbox','radio','button'].includes(tg.type))) return;
  if(e.code==='KeyR'){resetCar();return;}
  if(e.code==='KeyQ'&&!e.repeat){riavvolgiOra();return;}
  if((e.code==='KeyX'||e.code==='Enter')&&!e.repeat&&stato.attesa!==null&&tt!=='BUTTON'){ripartiOra();e.preventDefault();return;}
  if(e.code==='KeyM'){audioToggle(!AU.on);return;}      /* !AU.on: se l'audio aspettava un gesto, M lo accende invece di spegnerlo */
  if(e.code==='KeyT'){toggleTel();return;}
  if(e.code==='KeyI'&&!e.repeat&&!e.metaKey&&!e.ctrlKey){giraVista();return;}
  if(e.code==='KeyB'&&!e.repeat&&!e.metaKey&&!e.ctrlKey){giraTurbo();return;}
  if(e.code==='KeyC'&&!e.repeat&&!e.metaKey&&!e.ctrlKey){giraGuida();return;}
  if((e.code==='KeyE'||e.code==='KeyZ')&&P.camMan&&!e.metaKey&&!e.ctrlKey){ if(!e.repeat&&!stato.pausa&&!stato.replay&&stato.attesa===null) chiediMarcia(e.code==='KeyE'?1:-1); e.preventDefault(); return; }
  const k=KEYS[e.code]; if(k){kb[k]=1; e.preventDefault();}
});
addEventListener('keyup',e=>{const k=KEYS[e.code]; if(k) kb[k]=0;});
addEventListener('blur',()=>{for(const k in kb){kb[k]=0;tch[k]=0;}});
/* TASTI TOUCH. Ogni dito preme il tasto PIÙ VICINO del suo gruppo, anche se è caduto un po' fuori o scivola: passando da ◀ a ▶, o da GAS a FRENO, il tasto cambia sotto il dito.
   Prima il tasto restava quello del primo tocco e un dito fuori di un millimetro non premeva niente */
const tocchi='ontouchstart' in window;
for(const gruppo of [$('padSx'),$('padDx')]){
  const dita=new Map(), tasti=[...gruppo.querySelectorAll('button')];
  const vicino=e=>{ let m=null,d=1e9; for(const b of tasti){ const r=b.getBoundingClientRect(), dx=Math.max(r.left-e.clientX,0,e.clientX-r.right), dy=Math.max(r.top-e.clientY,0,e.clientY-r.bottom), q=dx*dx+dy*dy; if(q<d){ d=q; m=b; } } return m; };
  const aggiorna=()=>{ for(const b of tasti){ const on=[...dita.values()].includes(b); tch[b.dataset.k]=on?1:0; b.classList.toggle('on',on); } };
  gruppo.addEventListener('pointerdown',e=>{ e.preventDefault(); if(e.pointerType==='touch'&&tocchi) return; dita.set(e.pointerId,e.target.closest('button')||vicino(e)); try{ gruppo.setPointerCapture(e.pointerId); }catch(_){} aggiorna(); });
  gruppo.addEventListener('pointermove',e=>{ if(!dita.has(e.pointerId)) return; const b=vicino(e); if(b!==dita.get(e.pointerId)){ dita.set(e.pointerId,b); aggiorna(); } });
  for(const f of ['pointerup','pointercancel','lostpointercapture']) gruppo.addEventListener(f,e=>{ if(dita.delete(e.pointerId)) aggiorna(); });
  /* DITA VERE. Se il telefono si perde anche un solo «dito alzato» (gesto di sistema, avviso, foglio che si apre sotto il pollice), contando giù e su il gas restava premuto per sempre, e nemmeno il freno lo sbloccava
     (Lorenzo, 28 dicembre 2026, iPhone). Quindi per il touch non si contano gli eventi: ogni volta si rilegge l'elenco delle dita che lo schermo sente DAVVERO. Un dito perso sparisce al primo tocco successivo, ovunque cada.
     Mouse e penna restano sui pointer, qui sopra */
  const conta=e=>{ const prima=new Map(dita); dita.clear();
    for(const t of e.touches) if(gruppo.contains(t.target)&&!t.target.closest('#palette')) dita.set('t'+t.identifier,prima.has('t'+t.identifier)||!t.target.closest('button')?vicino(t):t.target.closest('button')); if(prima.size||dita.size) aggiorna(); };
  if(tocchi) for(const f of ['touchstart','touchmove','touchend','touchcancel']) addEventListener(f,conta,{capture:true,passive:true});
  const molla=()=>{ dita.clear(); aggiorna(); }; addEventListener('blur',molla); addEventListener('pagehide',molla); document.addEventListener('visibilitychange',()=>{ if(document.hidden) molla(); });
}
// partenza: in pista 20 m prima del traguardo, sulla linea centrale; sul piazzale tra coni e skidpad
/* telecamera di colpo sull'auto, senza farla scivolare da dove guardava prima */
export function centra(){ cam.x=car.x; cam.y=car.y; camOff.x=camOff.y=hudOff.x=hudOff.y=0; }
/* RIAVVOLGI: Y sul controller, Q sulla tastiera, nelle prove e in gara. Il lavoro vero lo fa riavvolgi.js; qui solo telecamera e messaggio */
export function riavvolgiOra(){
  if(stato.pausa||stato.menu) return;
  if(!(RIAVV.secondi>0)){ flash('Riavvolgimento spento (pannello Guida)','#ff8a70'); return; }
  const s=avviaNastro(RIAVV.secondi); if(!s){ flash('Niente da riavvolgere','#ff8a70'); return; } stato.dopoReplay=false;
  ganci.riavvolto(s); volumeGenerale(); fermaVibrazione(stato.padRef&&stato.padRef.vibrationActuator||undefined); attesaUI(true);
}
/* RIPARTI DOPO IL RIAVVOLGIMENTO: X sul controller, X o Invio sulla tastiera, o un tocco sul riquadro (telefono) */
export function ripartiOra(){ if(stato.attesa===null||stato.nastro) return false; stato.attesa=null; volumeGenerale(); attesaUI(); return true; }      // mentre il nastro gira no: prima finisce
/* il riquadro «Riavvolto»: compare finché si aspetta. I tasti scritti sono quelli che hai in mano: controller o tastiera */
let attesaVista=false;
/* Due facce: mentre il nastro gira «◀◀» e i secondi che scorrono all'indietro, con l'effetto video sullo schermo (classe .nastro, stile.css);
   fermo, «↺ −3,0 s» e i tasti per ripartire */
let nastroVisto=false, secVisti='';
export function attesaUI(forza){
  const si=stato.attesa!==null, gira=!!stato.nastro;
  if(nastroVisto&&!gira) setTimeout(volumeGenerale,250);      // il nastro si è fermato: la corsa resta muta, ma prima si lascia sentire il «tunk» finale
  if(si!==attesaVista||gira!==nastroVisto||forza){ attesaVista=si; nastroVisto=gira; $('riavV').hidden=!si; $('stage').classList.toggle('nastro',gira);
    if(si) $('riavT').textContent=gira?'riavvolgimento':stato.padRef?'A riparti · Y ancora indietro':matchMedia('(pointer:coarse)').matches?'Tocca qui per ripartire':'X riparti · Q ancora indietro'; }      // sul telefono X e Q non ci sono: si tocca il riquadro
  if(!si){ stato.dopoReplay=false; return; }
  const sec=stato.dopoReplay&&!gira?'■ fine replay':(gira?'◀◀ −':'↺ −')+quantoIndietro().toFixed(1).replace('.',',')+' s';      // uscito dal replay: niente secondi, solo «riparti»
  if(sec!==secVisti){ secVisti=sec; $('riavQ').textContent=sec; }
}
$('riavV').addEventListener('click',e=>{ e.preventDefault(); ripartiOra(); });
export function resetCar(){
  finisciNastro(); stato.attesa=null; attesaUI();      // riparti: niente più moviola né attesa del riavvolgimento
  if(!inGara()) dimentica();      // l'auto va altrove: riavvolgendo non deve tornare dov'era prima. In gara no: «rimetti in pista» si può riavvolgere come il resto
  if(inGara()){ if(stato.mode==='pista'){ if(gara.fase!=='luci') rimetti(TUA); centra(); return; } fermaGara(); }      // in gara "riparti" ti rimette in pista dove sei
  Object.assign(car,{vx:0,vy:0,r:0,phi:0,dphi:0,th:0,dth:0,delta:0,zb:0,dzb:0,rd:[0,0,0,0],rdOK:false,air:false,z:0,vz:0,ap:0,apr:0,airT:0,airH:0}); stato.prevW=null; azzeraCambio(); linea.mira=-1; linea.a=0;
  if(stato.mode==='pista'){ const i=N-20; car.x=CL[i][0]; car.y=CL[i][1]; car.h=Math.atan2(TAN[i][1],TAN[i][0]); stato.trackIdx=i; }
  else { car.x=0; car.y=6; car.h=Math.PI/2; }
  centra();
  lap.active=false;
}
/* CAMBIO PISTA. Ogni modulo ricalcola la sua parte, dal basso verso l'alto: tracciato → altezze → settori → velocità → disegno.
   I tempi restano separati: un giro migliore fatto su una pista non vuol dire niente sull'altra. */
export function montaPista(id){
  stato.pista=id; caricaPista(id); caricaTerreno(); ricalcolaSettori(); computeProfile(); nuovaPista2D(); ricostruisci3D();
}
const tempi={};                                  // per ogni pista: i suoi giri e il suo migliore
export function cambiaPista(id){
  if(!PISTE[id]) return; fermaGara();
  if(id!==stato.pista){
    tempi[stato.pista]={laps:[...laps],best:stato.best};
    montaPista(id); const t=tempi[id]||{laps:[],best:null};
    laps.splice(0,laps.length,...t.laps); stato.best=t.best; renderLaps();
  }
  stato.mode='pista'; skids.length=0; resetCar(); syncUI(); saveLast();
}
$('pistaS').innerHTML=Object.entries(PISTE).map(([k,p])=>`<button data-k="${k}">${p.nome}</button>`).join('');
$('pistaS').addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return; b.blur(); cambiaPista(b.dataset.k);});
/* ORA DEL GIORNO, sotto la pista. C'è solo dove c'è un paesaggio. «Com'era» rimonta la scena: gli alberi cambiano specie e posto */
export function oraUI(){ const c=!!PISTA.paesaggio; $('oraR').hidden=!c; if(!c) return; document.querySelectorAll('#oraS button').forEach(b=>b.classList.toggle('on',b.dataset.o===stato.ora));
  $('oraN').textContent=stato.ora==='spento'?'La pista di prima: cielo piatto e niente oggetti'+(PISTA.rifinita?', asfalto liscio, niente detriti né bagliore':'')+'. Serve per confrontare.':'Adesso: '+ORE[stato.oraVera].nome.toLowerCase()+(stato.ora==='tipica'?', l’ora tipica di questa pista':stato.ora==='caso'?', uscita a caso. Premi ancora per ritirare':'')+'. Cambia solo il disegno, la guida è la stessa.'; }
$('oraS').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; b.blur(); const prima=stato.ora==='spento'; stato.ora=b.dataset.o; if(prima!==(stato.ora==='spento')) ricostruisci3D(); else oraUI3D(); oraUI(); saveLast(); });
$('reset').onclick=resetCar;
$('clearSk').onclick=()=>{skids.length=0;};
$('clrLaps').onclick=()=>{laps.length=0; stato.best=null; renderLaps();};

/* ---- pannello regolazioni ---- */
const groupsEl=$('groups');
groupsEl.innerHTML=[6,9,14,10,12,5,0,7,1,13,11,8,3,4].map(gi=>[GROUPS[gi],gi]).map(([gr,gi])=>`<h2 data-g="${gi}">${gr[0]}</h2><p class="why">${gr[1]}</p>`+
  (gi===6?`<button type="button" class="garageB" id="garageA">Apri il garage: guarda le auto e provale da ferme</button><div class="seg" id="carS">${Object.entries(CARS).map(([k,c])=>`<button data-c="${k}">${c.name}</button>`).join('')}</div><p class="why" id="carInfo"></p>`:'')+
  (gi===5?`<div class="seg" id="styleS">${Object.keys(STYLES).map(n=>`<button data-st="${n}">${n}</button>`).join('')}</div>`:'')+
  SL.filter(s=>s[6]===gi).map(s=>`<div class="row"><label for="s_${s[0]}">${s[1]}</label><output id="o_${s[0]}"></output><input type="range" id="s_${s[0]}" min="${s[2]}" max="${s[3]}" step="${s[4]}"></div>`).join('')+
  (gi===0?`<div class="seg tipiG" id="tyres">${Object.entries(GOMME).map(([k,q])=>`<button type="button" data-t="${k}" aria-pressed="false">${q.nome}</button>`).join('')}</div><p class="why gommaInfo"></p><canvas id="tyreCv" aria-label="Curva della gomma"></canvas><p class="why" id="tyreCap">Curva della gomma: in ciano dove sta lavorando l'anteriore, in magenta il posteriore. La linea tratteggiata è la gomma di serie di quest'auto, per confronto.</p>`:'')+
  (gi===9?`<p class="why" style="margin:10px 0 0">Scoppi in rilascio: muove i cursori degli scoppi qui sopra.</p><div class="seg" id="scS"><button type="button" data-s="auto">Di quest'auto</button><button type="button" data-s="prima">Uguali per tutte</button></div>`:'')+
  (gi===9?`<p class="why" id="motInfo" style="margin-top:10px"></p><canvas id="motCv" class="graf" role="img" aria-label="Coppia e potenza secondo i giri"></canvas><p class="why">In giallo la coppia (scala a sinistra), in ciano la potenza (scala a destra). Il pallino è dove sta girando adesso. Col turbo acceso, la riga tratteggiata è la coppia a turbo scarico.</p><div class="seg" id="disS"><button type="button" data-d="0">Curva dai cursori</button><button type="button" data-d="1">Disegnata a mano</button></div><p class="why" id="disN"></p><div class="mysave"><input type="text" id="motNome" maxlength="40" placeholder="Nome del motore" aria-label="Nome del motore"><button type="button" id="motSalva">Salva motore</button></div><ul id="motLista"></ul>`:'')+
  (gi===10?`<canvas id="camCv" class="graf" role="img" aria-label="Spinta di ogni marcia secondo la velocità"></canvas><p class="why avviso" id="camAvv" role="status" hidden></p><p class="why" id="camInfo"></p>`:'')+
  (gi===12?`<p class="why" id="aeroInfo" style="margin-top:10px"></p>`:'')+
  (gi===11?`<p class="why" id="camOra" style="margin-top:10px;white-space:pre-line;font-variant-numeric:tabular-nums"></p>`:'')+
  (gi===3?`<p class="why" style="margin:10px 0 0">ABS. Senza, le ruote si bloccano (e con troppa frenata dietro l'auto gira); il classico frena forte ma in curva lascia poco grip per sterzare; quello con priorità alla curva fa girare l'auto ma frena meno.</p><div class="seg" id="absS"><button data-a="0">Spento</button><button data-a="1">Classico</button><button data-a="2">Priorità curva</button></div><p class="why" id="brkInfo" style="margin-top:10px"></p>`:'')+
  (gi===6?`<p class="why" style="margin:10px 0 0">Trazione.</p><div class="seg" id="drv">${[['fwd','Anteriore'],['rwd','Posteriore'],['awd','Integrale']].map(d=>`<button data-d="${d[0]}">${d[1]}</button>`).join('')}</div><p class="why" style="margin:10px 0 0">Posizione del motore. Muove peso sull'anteriore, resistenza a ruotare e altezza del baricentro.</p><div class="seg" id="motPos">${Object.entries(MOTORE_DOVE).map(([k,q])=>`<button type="button" data-p="${k}">${q.nome}</button>`).join('')}</div>
  <p class="why" style="margin:14px 0 4px;color:var(--ink,#eee);font-weight:600">Le mie auto</p><p class="why" style="margin:0 0 6px">Salva solo l'auto (modello, cerchi, passo, carreggiata, massa, pesi, baricentro, motore, cambio, trazione). L'assetto resta quello che hai.</p>
  <form id="carF" class="mysave"><input id="carName" type="text" maxlength="40" placeholder="Nome dell'auto, es. Corta leggera" autocomplete="off"><button type="submit">Salva</button></form>
  <ul id="carList"></ul>`:'')
).join('');
/* nel cambio il grafico va sopra i cursori: è quello che guardi mentre li muovi */
$('s_nM').closest('.row').before($('camCv'),$('camAvv'),$('camInfo')); $('s_cMax').closest('.row').before($('motCv'),$('motCv').nextElementSibling,$('disS'),$('disN'),$('motInfo'),$('motNome').parentElement,$('motLista'));
$('drv').after($('s_awdF').closest('.row'));                     // il cursore dell'integrale sta sotto il pulsante che lo accende
/* ordine dei freni: prima i freni e cosa ne viene fuori, poi la scelta dell'ABS con i suoi cursori, in fondo il freno a mano */
{ const riga=k=>$('s_'+k).closest('.row'), testo=$('absS').previousElementSibling; riga('lockT').after($('brkInfo'),testo,$('absS'),riga('absL'),riga('handG')); }
/* ---- SOLO SVILUPPATORE. I cursori che il cliente non potrà toccare (SOLO_SVILUPPO in parametri.js) lasciano la loro sezione e vanno
   in una gemella «… · sviluppo» dentro #groupsDev; schermo.js poi la mette nella macro categoria «Solo sviluppatore».
   Li sposto qui, dopo i riordini qui sopra, così grafici e pulsanti restano dove il cliente li vede.
   Una sezione che resta senza niente da toccare (Terra battuta, Ruote e buche) ci va intera, col suo titolo e la sua spiegazione. ---- */
{ const dev=$('groupsDev'), tocca='.row,.seg,canvas,form,ul,label.chk';
  const blocco=h=>{ const out=[]; for(let n=h.nextElementSibling; n&&n.tagName!=='H2'; n=n.nextElementSibling) out.push(n); return out; };
  const sposta=(titolo,spiega,cose)=>{ if(!cose.length) return; const h=document.createElement('h2'); h.textContent=titolo;
    const p=document.createElement('p'); p.className='why'; p.textContent=spiega; dev.append(h,p,...cose); };
  for(const h of [...groupsEl.querySelectorAll('h2[data-g]')]){
    const gi=+h.dataset.g, righe=SL.filter(s=>s[6]===gi&&SOLO_SVILUPPO.has(s[0])).map(s=>$('s_'+s[0]).closest('.row'));
    if(!righe.length) continue;
    const resta=blocco(h).filter(n=>!righe.includes(n)&&(n.matches(tocca)||n.querySelector(tocca)));
    if(!resta.length){ dev.append(h,...blocco(h)); continue; }                       // tutta da sviluppatore: va intera
    sposta(h.textContent+' · sviluppo',SPIEGA_SVILUPPO[gi]||'Solo per i test: il cliente non li potrà cambiare.',righe);
  }
  /* audio e vista: i pezzi da laboratorio (scelta del motore sonoro, scoppi, vibrazioni fini, luce, suolo, alberi, fumo, segni, frecce delle forze) */
  const tratto=(da,a)=>{ const out=[]; for(let n=$(da).closest('.row,.seg,label.chk')||$(da); n; n=n.nextElementSibling){ out.push(n); if(n.contains($(a))||n.id===a) break; } return out; };
  const dopo=id=>{ const r=$(id).closest('.row'), w=r.nextElementSibling; return w&&w.matches('p.why')?[r,w]:[r]; };
  /* linea verde/gialla/rossa, marcia consigliata e linea in staccata sono aiuti alla guida, anche se si vedono sullo schermo */
  { const h=groupsEl.querySelector('h2[data-g="4"]'), coda=blocco(h).at(-1), p=document.createElement('p'); p.className='why titoletto'; p.textContent='Aiuti sullo schermo';
    coda.after(p,...tratto('showA','warnS'),...dopo('warnS').slice(1)); }
  sposta('Audio · sviluppo','Solo per i test: come nasce il suono del motore e i suoi dettagli.',
    [...tratto('engS','engNote'),...['sc_scoppiV','sc_scoppiQ','sc_limHz','sc_crepeV','sc_gommeV','sc_stridioDa','sc_stridioGrad','dopplerS'].map(k=>$(k).closest('.row')),...tratto('vib_limite','vib_fondo'),...dopo('vib_fondo').slice(1)]);
  sposta('Vista · sviluppo','Solo per i test: strumenti per vedere le forze e ritocchi di luce, suolo, alberi, fumo e segni.',
    [...tratto('showF','segni_soglia'),...dopo('segni_soglia').slice(1),$('suspX').closest('.row'),$('wheelS').closest('.row'),$('ruoteS'),$('ruoteNote')]);
}
/* abbassando (o alzando) l'auto, corsa e tamponi seguono in proporzione: si vedono muovere, e poi si possono correggere a mano */
const ribassa=(s,r)=>{ for(const k of ['trav','bsL']) P[k+s]*=r; };
/* spiega a parole cosa fanno potenza e ripartizione dei freni con l'auto di adesso */
function freniUI(){ const {ant,post}=bloccaggio(), n=x=>x.toFixed(2).replace('.',',')+' g', f=P.brkP, primo=ant<=post?'davanti':'dietro', t=Math.min(ant,post);
  $('brkInfo').textContent=(P.abs?'Con l\'ABS spento: ':'')+(t>f?`i freni arrivano a ${n(f)} e su questo fondo non bastano a bloccare le ruote (servirebbero ${n(t)}).`
    :`si bloccano prima le ruote ${primo}, a circa ${n(t)}${Math.max(ant,post)<=f?`, poi le altre a ${n(Math.max(ant,post))}`:''}. `+(primo==='davanti'?'L\'auto tira dritto ma resta stabile.':'Il retro perde tenuta: rischio testacoda.'))+' Stima in rettilineo.'; }
/* a parole: quanto premono le ali, dove, quanto costano */
function aeroUI(){ const T=P.alaF+P.alaR, kg=k=>{ const v=k/3.6; return Math.round((carico('F',v)+carico('R',v))/g); }, pc=x=>Math.round(x*100);
  $('aeroInfo').textContent=!T?'Nessuna ala: l\'aria frena e basta.':`Carico totale: ${kg(100)} kg a 100 km/h, ${kg(200)} a 200 (l'auto ne pesa ${P.mass}). ${pc(P.alaF/T)} % davanti, e il peso è ${pc(P.wf)} % davanti: in velocità ${P.alaF/T>P.wf+.005?'il retro si alleggerisce rispetto al muso, l\'auto diventa nervosa':P.alaF/T<P.wf-.08?'il muso allarga':'l\'equilibrio cambia poco'}. Alle ali si devono ${Math.round(T/P.aeroE*(200/3.6)**2/g)} kg dei ${Math.round((P.aria+T/P.aeroE)*(200/3.6)**2/g)} che l'aria trattiene a 200. Velocità massima circa ${Math.round(massima()*3.6)} km/h. Sotto quel carico le molle cedono ${Math.round(kg(200)*g/(2*(P.springF+P.springR))*1000)} mm a 200 km/h.`; }
/* ---- MODELLO DI GUIDA: il selettore sopra la pista (valori in parametri.js). Tasto C o croce del controller destra/sinistra: il modello dopo o prima, senza fermarsi ---- */
function guidaUI(){ const n=guidaAttiva(); $('guidaN').textContent=n||'a mano'; for(const b of $('guidaM').children) b.classList.toggle('on',b.dataset.g===n); }
function menuGuidaFai(){ $('guidaM').innerHTML=Object.entries(GUIDE).map(([n,g])=>`<button type="button" data-g="${n}"><b>${n}</b><span>${g.detto}</span></button>`).join(''); }
menuGuidaFai();      // si rifà quando si salva lo stile di guida di serie, che compare in cima
function menuGuida(v){ $('guidaM').hidden=!v; $('guidaB').classList.toggle('aperto',v); $('guidaB').setAttribute('aria-expanded',v); }
$('guidaB').addEventListener('click',e=>{ menuGuida($('guidaM').hidden); e.currentTarget.blur(); });
addEventListener('pointerdown',e=>{ if(!e.target.closest('#barra2')) menuGuida(false); });
export function scegliGuida(n){ Object.assign(P,guidaVal(n)); syncUI(); markPreset(null); setupChanged(); flash('Guida: '+n,'#ffd23f'); }
export function giraGuida(passo=1){ const L=Object.keys(GUIDE), i=L.indexOf(guidaAttiva()); scegliGuida(L[i<0?0:(i+passo+L.length)%L.length]); }
$('guidaM').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; scegliGuida(b.dataset.g); menuGuida(false); b.blur(); });
/* ---- TURBO: pulsante sopra la pista e tasto B. Compare solo sulle auto che ce l'hanno di serie o se l'hai acceso dal pannello ---- */
function turboUI(){ const C=CARS[P.car], ha=!!(P.turbo||C&&C.fabbrica&&(C.fabbrica.turbo||C.fabbricaCodice&&C.fabbricaCodice.turbo)); $('turboB').hidden=!ha; $('turboB').classList.toggle('spento',!P.turbo); $('turboN').textContent=P.turbo?'acceso':'spento'; $('giri').classList.toggle('turbo',!!P.turbo); return ha; }
function giraTurbo(){ if(!turboUI()) return; P.turbo=P.turbo?0:1; tras.u=tras.p=tras.l=0; syncUI(); markPreset(null); setupChanged(); flash(P.turbo?'Turbo acceso':'Turbo spento','#3fd0ff'); }
const scoppiDi=q=>{ const f=q==='auto'&&CARS[P.car]&&CARS[P.car].fabbrica||{}; return Object.fromEntries(SCOPPI_KEYS.map(k=>[k,q==='auto'?f[k]??DEF[k]:{scQ:1,scF:1,scSec:.5,scRit:0,scCor:0,scRaf:5,scOgni:1}[k]])); };
function scUI(){ const u=q=>{ const v=scoppiDi(q); return SCOPPI_KEYS.every(k=>Math.abs(P[k]-v[k])<1e-6); }; document.querySelectorAll('#scS button').forEach(b=>b.classList.toggle('on',u(b.dataset.s))); }
$('scS').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; Object.assign(P,scoppiDi(b.dataset.s)); syncUI(); markPreset(null); setupChanged(); b.blur(); });
$('turboB').addEventListener('click',e=>{ giraTurbo(); e.currentTarget.blur(); });
export function syncUI(){ segniUI(); scoppiUI(); guidaUI(); turboUI();
  computeProfile(); freniUI(); aeroUI(); $('s_awdF').closest('.row').hidden=P.drive!=='awd';
  $('s_absL').closest('.row').classList.toggle('spenta',P.abs!==1);   // attenuato quando non ha effetto
  document.querySelectorAll('#styleS button').forEach(b=>{const t=stile(b.dataset.st); b.classList.toggle('on',Object.keys(t).every(k=>Math.abs(P[k]-t[k])<1e-6));});
  gommeUI();
  drawTyre();
  for(const s of SL){ $('s_'+s[0]).value=P[s[0]]; $('o_'+s[0]).textContent=virgola(s[5](P[s[0]])); }
  document.querySelectorAll('#absS button').forEach(b=>b.classList.toggle('on',+b.dataset.a===P.abs));
  document.querySelectorAll('#drv button').forEach(b=>b.classList.toggle('on',b.dataset.d===P.drive));
  applyCar(); syncCarInfo(); cambioUI(); motPosUI(); scUI();
  document.querySelectorAll('#surf button').forEach(b=>b.classList.toggle('on',+b.dataset.v===P.surface));
  document.querySelectorAll('#mode button').forEach(b=>b.classList.toggle('on',b.dataset.m===stato.mode));
  document.querySelectorAll('#pistaS button').forEach(b=>b.classList.toggle('on',b.dataset.k===stato.pista)); $('pistaN').textContent=PISTE[stato.pista].nota; oraUI();
  $('lap').style.display=stato.mode==='pista'?'':'none'; $('tel').classList.toggle('plaza',stato.mode!=='pista'); $('msg').style.opacity=0;
}
// ogni modifica all'assetto crea un nuovo numero di assetto (una volta per gesto)
let dirty=false;
function setupChanged(){
  /* l'altezza vera dipende da massa, molle e peso davanti: la riscriviamo a ogni cambio */
  for(const q of SL) if(q[6]===1||q[0]==='cgH') $('o_'+q[0]).textContent=virgola(q[5](P[q[0]]));      /* altezza vera, Hz, ζ e rollio dipendono anche da massa, peso davanti e molle: si riscrivono a ogni cambio */ computeProfile(); freniUI(); aeroUI(); syncCarInfo(); markMine(null); saveLast(); if(dirty) return; dirty=true; stato.setupN++; $('setupN').textContent='assetto '+stato.setupN; if(lap.active) lap.mixed=true; setTimeout(()=>dirty=false,600); }
for(const s of SL){
  const el=$('s_'+s[0]);
  el.addEventListener('input',()=>{const era=P[s[0]]; P[s[0]]=+el.value;
    const alt=s[0]==='clrF'||s[0]==='clrR'; if(alt) ribassa(s[0][3],P[s[0]]/era);
    if(s[6]===8||alt) for(const q of SL) if(q[6]===8){ $('s_'+q[0]).value=P[q[0]]; $('o_'+q[0]).textContent=virgola(q[5](P[q[0]])); } if(s[6]===12) applyCar(); if(CAR_KEYS.includes(s[0])){ applyCar(); markCar(null); syncCarInfo(); motPosUI(); } if(s[6]===9||s[6]===14||s[6]===10||s[6]===12||RES_KEYS.includes(s[0])) cambioUI(); $('o_'+s[0]).textContent=virgola(s[5](P[s[0]])); if(s[0].startsWith('tc')) for(const k of ['tc','tcSlip','tcMin']){ const q=SL.find(q=>q[0]===k); $('o_'+k).textContent=virgola(q[5](P[k])); } if(s[0]==='tc'){ const q=SL.find(q=>q[0]==='tcCurva'); $('o_tcCurva').textContent=q[5](P.tcCurva); } if(s[0][0]==='t'&&s[0]!=='tc') syncUI(); else { markPreset(null); guidaUI(); document.querySelectorAll('#styleS button').forEach(b=>{const t=stile(b.dataset.st); b.classList.toggle('on',Object.keys(t).every(k=>Math.abs(P[k]-t[k])<1e-6));}); } setupChanged();});
  el.addEventListener('change',()=>el.blur());
}
$('carS').addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return; cambiaAuto(carPreset(b.dataset.c),true); syncUI(); markPreset(null); markCar(null); setupChanged(); b.blur();});
/* il garage (menuauto.js): «Guida questa» fa quello che fa il pulsante dell'auto qui sopra. Sull'auto che stai già guidando non cambia niente: tieni il tuo assetto */
/* «Guida questa» dal garage: l'auto scelta e le regolazioni dell'assetto cambiate nel garage (mod), che restano quando torni a guidare */
export const apriGarage=()=>apriMenuAuto((k,mod={})=>{ const cambia=k!==P.car, tocca=Object.keys(mod).length>0; if(!cambia&&!tocca) return;
  if(cambia) cambiaAuto(carPreset(k),true); Object.assign(P,mod); syncUI(); markPreset(null); if(cambia) markCar(null); setupChanged(); });
$('garageA').addEventListener('click',apriGarage); $('garageB').addEventListener('click',apriGarage);
/* l'altezza parte sempre da quella di serie dell'auto: premendo due volte non si abbassa due volte */
const altezzaSerie=()=>carPreset(P.car&&CARS[P.car]?P.car:'classica').cgH??DEF.cgH, dove=k=>{ const q=MOTORE_DOVE[k]; return {wf:q.wf,izz:q.izz,cgH:Math.round((altezzaSerie()-q.cgH)*100)/100}; };
function motPosUI(){ document.querySelectorAll('#motPos button').forEach(b=>{ const q=dove(b.dataset.p); b.classList.toggle('on',Object.keys(q).every(k=>Math.abs(P[k]-q[k])<1e-6)); }); }
$('motPos').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; Object.assign(P,dove(b.dataset.p)); markCar(null); syncUI(); markPreset(null); setupChanged(); b.blur(); });
$('drv').addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return; P.drive=b.dataset.d; markCar(null); syncUI(); markPreset(null); setupChanged();});
$('surf').innerHTML=SURF.map(s=>`<button data-v="${s[1]}">${s[0]}</button>`).join('');
$('surf').addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return; P.surface=+b.dataset.v; syncUI(); setupChanged();});
$('mode').addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return; stato.mode=b.dataset.m; skids.length=0; resetCar(); syncUI(); b.blur();});
$('presets').innerHTML=Object.keys(PRESETS).map(n=>`<button data-p="${n}">${n}</button>`).join('');
export function markPreset(n){document.querySelectorAll('#presets button').forEach(b=>b.classList.toggle('on',b.dataset.p===n));}
$('presets').addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b) return;
  const guida=guidaAttiva(); cambiaAuto({car:'classica'});      // da un'auto speciale si torna prima all'assetto e alle gomme che avevi sulle altre
  const keep={surface:P.surface,esc:P.esc,camMan:P.camMan,strap:P.strap,fuori:P.fuori,fuoriF:P.fuoriF,fuoriS:P.fuoriS,frizT:P.frizT,parte:P.parte,stacT:P.stacT,vuotoA:P.vuotoA,fMotT:P.fMotT,tc:P.tc,tcSlip:P.tcSlip,tcMin:P.tcMin,steerRate:P.steerRate,abs:P.abs,csAssist:P.csAssist,steerFade:P.steerFade,wtScale:P.wtScale,spinGuard:P.spinGuard,spinAngle:P.spinAngle,sterzoLim:P.sterzoLim,frenoSb:P.frenoSb,sbVel:P.sbVel,loadSens:P.loadSens,tGrip:P.tGrip,tPeak:P.tPeak,tSlide:P.tSlide,tDrop:P.tDrop,tWet:P.tWet,gomma:P.gomma,ghMu:P.ghMu,teMu:P.teMu,tePk:P.tePk,teSl:P.teSl}; Object.assign(P,DEF,PRESETS[b.dataset.p],keep); if(guida&&!('muR' in PRESETS[b.dataset.p])) Object.assign(P,guidaVal(guida));
  syncUI(); markPreset(b.dataset.p); setupChanged(); b.blur();
});
$('absS').addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return; P.abs=+b.dataset.a; syncUI(); markPreset(null); setupChanged(); b.blur();});
$('audBtn').addEventListener('click',()=>audioToggle(!AU.on));
export function engUI(){document.querySelectorAll('#engS button').forEach(b=>b.classList.toggle('on',b.dataset.e===AE.engine));
  document.querySelectorAll('#cylS button').forEach(b=>b.classList.toggle('on',+b.dataset.c===AE.cyl));
  $('physOpts').style.display=AE.engine==='phys'?'':'none'; $('campOpts').style.display=AE.engine==='camp'?'':'none';
  if(AE.engine==='camp'&&!AU.serie&&!AU.campNota) caricaSerie(AU.scelta);             // si scarica solo la serie che serve (circa 4 MB)
  document.querySelectorAll('#serieS [data-s]').forEach(b=>b.classList.toggle('on',b.dataset.s===AU.scelta)); recLabel();
  $('pipeO').textContent=(AE.pipe/44100*343).toFixed(2).replace('.',',')+' m';}   // lunghezza in campioni → metri (velocità del suono 343 m/s)
$('serieS').innerHTML=SERIE.map(([k,n])=>`<button type="button" data-s="${k}">${n}</button>`).join('')+'<button type="button" data-s="mio">Carica un file…</button>';
$('serieS').addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return; if(b.dataset.s==='mio') $('serieF').click(); else caricaSerie(b.dataset.s); engUI(); b.blur();});
$('serieF').addEventListener('change',async e=>{ const f=e.target.files[0]; if(f) await apriSerie(f); e.target.value=''; engUI(); });   // svuoto: così puoi riaprire lo stesso file dopo averlo rifatto
$('cylS').addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return; AE.cyl=+b.dataset.c; buildModel(); engUI(); b.blur();});
$('pipeS').addEventListener('input',e=>{AE.pipe=+e.target.value; engUI();});
$('pipeS').addEventListener('change',e=>{buildModel(); e.target.blur();});
$('engS').addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return; AE.engine=b.dataset.e; engUI(); b.blur();});      // la prima engUI la chiama main.js, DOPO aver letto le regolazioni salvate: prima scaricherebbe i campioni anche a chi ha scelto un altro motore
$('audVol').addEventListener('input',e=>{AU.vol=+e.target.value; $('audVolO').textContent=Math.round(AU.vol*100)+' %'; volumeGenerale();});
const rivUI=()=>{ $('rivaliS').value=AU.rivali; $('rivaliO').textContent=AU.rivali?Math.round(AU.rivali*100)+' %':'spenti'; $('dopplerS').value=AU.doppler; $('dopplerO').textContent=AU.doppler===1?'vero':AU.doppler?'× '+AU.doppler:'spento'; };
for(const k of ['rivali','doppler']){ $(k+'S').addEventListener('input',e=>{ AU[k]=+e.target.value; rivUI(); saveLast(); }); $(k+'S').addEventListener('change',e=>e.target.blur()); }
export const ventoUI=()=>{ rivUI(); $('ventoS').value=AU.vento; $('ventoO').textContent=AU.vento?Math.round(AU.vento*100)+' %':'spento'; };
$('ventoS').addEventListener('input',e=>{AU.vento=+e.target.value; ventoUI(); saveLast();});
$('ventoS').addEventListener('change',e=>e.target.blur());
/* strisciamento 0-1 e l'angolo della gomma che gli corrisponde in curva */
function gradiGomma(v){ return Math.round(v*100)+' % · in curva a '+(P.tPeak*(0.55+v/0.85*2.95)).toFixed(0)+'°'; }
export function scoppiUI(){ document.querySelectorAll('[data-sc]').forEach(e=>{ const k=e.dataset.sc, v=AE[k]; e.value=v; $('scO_'+k).textContent=k==='limHz'?String(v):k==='stridioDa'?gradiGomma(v):k==='stridioGrad'?(v?String(v).replace('.',','):'subito pieno'):v?Math.round(v*100)+' %':k!=='scoppiQ'?'muti':'nessuno'; }); }
document.querySelectorAll('[data-sc]').forEach(e=>{ e.addEventListener('input',()=>{ AE[e.dataset.sc]=+e.value; scoppiUI(); }); e.addEventListener('change',()=>e.blur()); });
/* segni neri: la soglia è in "strisciamento" (0-1, lo stesso numero dello stridio); accanto c'è a che angolo della gomma corrisponde in curva */
export function segniUI(){ for(const k in SEGNI){ $('segni_'+k).value=SEGNI[k]; const v=SEGNI[k]; $('segniO_'+k).textContent=k==='q'?(v?Math.round(v*100)+' %':'spenti'):gradiGomma(v); } }
document.querySelectorAll('[data-segni]').forEach(e=>{ e.addEventListener('input',()=>{ SEGNI[e.dataset.segni]=+e.value; segniUI(); }); e.addEventListener('change',()=>e.blur()); });
/* luce e ombre della vista 3D: i cursori scrivono in LUCE, luceUI3D la porta nella scena */
export function luceUI(){ for(const k in LUCE){ $('luce_'+k).value=LUCE[k]; $('luceO_'+k).textContent=k==='ghiaccio'?(LUCE[k]?Math.round(LUCE[k]*100)+' %':'opaco'):k==='cordoli'?(LUCE[k]?Math.round(LUCE[k]*100)+' cm':'piatti'):k==='solchi'?['com\'era','A · luce finta','B · profondità calcolata','C · terreno tagliato (di serie)'][LUCE[k]|0]:k==='livrea'?['spenta','un foglio per auto','foglio unico'][LUCE[k]|0]:!LUCE[k]&&k==='contatto'?'spente':!LUCE[k]&&k==='ombraTerra'?'staccata':!LUCE[k]&&k==='riflessiOra'?'sempre mezzogiorno':!LUCE[k]&&(k==='verdeOra'||k==='soleOra')?'come prima':!LUCE[k]&&k==='cerchiSatinati'?'come prima':!LUCE[k]&&k==='vetriCielo'?'come prima':!LUCE[k]&&k==='verniceLucida'?'opaca':!LUCE[k]&&k==='gommaCede'?'tonda':!LUCE[k]&&(k==='gommaPiega'||k==='gommaSalto')?'spenta':!LUCE[k]&&k==='riflessoAsfalto'?'opaco':!LUCE[k]&&k==='granaRiflesso'?'liscio':!LUCE[k]&&k==='segniMorbidi'?'netti':!LUCE[k]&&k==='segniTrama'?'uniforme':k==='ombraReplay'?(LUCE[k]?'doppie':'come in gioco'):k==='effettiReplay'?(LUCE[k]?'accesi':'spenti'):k==='volanti'?(LUCE[k]?'in volo':'a terra'):!LUCE[k]&&['vissuto','ciuffi','detriti','bagliore','ruoteVeloci'].includes(k)?'spento':Math.round(LUCE[k]*100)+' %'; } luceUI3D(); }
document.querySelectorAll('[data-luce]').forEach(e=>{ e.addEventListener('input',()=>{ LUCE[e.dataset.luce]=+e.value; luceUI(); }); e.addEventListener('change',()=>e.blur()); });
export function fumoUI(){ document.querySelectorAll('[data-fumo]').forEach(e=>{ const k=e.dataset.fumo, v=FUMO[k]; e.value=v; $('fumoO_'+k).textContent=k==='q'?(v?Math.round(v*100)+' %':'spento'):k==='vita'?v.toFixed(1).replace('.',',')+' s':v+' kW'; }); }
document.querySelectorAll('[data-fumo]').forEach(e=>{ e.addEventListener('input',()=>{ FUMO[e.dataset.fumo]=+e.value; fumoUI(); }); e.addEventListener('change',()=>e.blur()); });
$('audVol').addEventListener('change',e=>e.target.blur());
export function vibUI(){ $('vibF').value=VIB.forza; $('vibFO').textContent=Math.round(VIB.forza*100)+' %';
  document.querySelectorAll('[data-vib]').forEach(e=>{ const k=e.dataset.vib, v=VIB[k]; e.value=v; $('vibO_'+k).textContent=k==='soglia'?Math.round(v*100)+' % del grip':k==='oltre'?v.toFixed(1).replace('.',',')+' volte il limite':v?Math.round(v*100)+' %':'spenta'; }); }
document.querySelectorAll('[data-vib]').forEach(e=>{ e.addEventListener('input',()=>{ VIB[e.dataset.vib]=+e.value; vibUI(); }); e.addEventListener('change',()=>e.blur()); });
$('vibF').addEventListener('input',e=>{ VIB.forza=+e.target.value; vibUI(); });
$('vibProva').addEventListener('click',async e=>{ const b=e.currentTarget; b.disabled=true; b.blur(); try{ await provaVibrazione(t=>{ $('vibEsito').textContent=t; }); } finally{ b.disabled=false; } });
$('vib').addEventListener('change',()=>{ if(!$('vib').checked&&stato.padRef) fermaVibrazione(stato.padRef.vibrationActuator||undefined); });
$('vibF').addEventListener('change',e=>e.target.blur());
$('styleS').addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return; Object.assign(P,stile(b.dataset.st)); syncUI(); setupChanged(); b.blur();});

/* grafico della curva gomma: forza (in "g", cioè forza/carico) contro deriva, con i punti dove lavorano i due assali */
function drawTyre(){
  const c=document.getElementById('tyreCv'); if(!c||!c.clientWidth) return;      // sezione chiusa: niente da disegnare
  const w=c.clientWidth||300, h=160, dpr=Math.min(2,window.devicePixelRatio||1);
  if(c.width!==Math.round(w*dpr)){ c.width=Math.round(w*dpr); c.height=h*dpr; }
  const x=c.getContext('2d'); x.setTransform(dpr,0,0,dpr,0,0); x.clearRect(0,0,w,h);
  const muC=(P.muF+P.muR)/2*P.tGrip;
  const L0=38,R0=16,T0=10,B0=24, pw=w-L0-R0, ph=h-T0-B0, XM=30, YM=Math.max(1.8,Math.ceil(muC*1.12/0.6)*0.6);
  const px=d=>L0+d/XM*pw, py=v=>T0+ph-v/YM*ph;
  x.font='12px Inter,sans-serif'; x.fillStyle='#a3a29c'; x.strokeStyle='#33363c'; x.lineWidth=1;
  for(let v=0;v<=YM+1e-6;v+=0.6){x.beginPath();x.moveTo(L0,py(v));x.lineTo(w-R0,py(v));x.stroke(); x.textAlign='right'; x.fillText(v.toFixed(1),L0-5,py(v)+4);}
  x.textAlign='center'; for(let d=0;d<=30;d+=10) x.fillText(d+'°',px(d),h-6);
  const curve=(par,col,dash)=>{const save={...P}; Object.assign(P,par); const mu=(P.muF+P.muR)/2*P.tGrip;
    x.strokeStyle=col; x.lineWidth=2.5; x.setLineDash(dash); x.beginPath();
    for(let d=0;d<=XM;d+=0.25){const v=mu*tyre(d*D2R); d?x.lineTo(px(d),py(v)):x.moveTo(px(d),py(v));} x.stroke(); x.setLineDash([]);
    Object.assign(P,save);};
  curve(valoriGomma(gommaSerie(P.car)),'#6b6e75',[4,4]);
  curve({},'#ffd23f',[]);
  const mu=(P.muF+P.muR)/2*P.tGrip;
  { const ly=Math.max(T0+12,py(mu)-6), lx=px(P.tPeak)+6; x.fillStyle='rgba(24,25,28,.9)'; x.fillRect(lx-3,ly-12,40,16); x.fillStyle='#eceae4'; x.textAlign='left'; x.fillText('picco',lx,ly); }
  const o=tel.out; if(o && Math.hypot(tel.vx,tel.vy)>1){
    const dot=(al,m,col)=>{const d=Math.min(XM,Math.abs(al)/D2R); x.fillStyle=col; x.beginPath(); x.arc(px(d),py(m*P.tGrip*tyre(d*D2R)),5,0,7); x.fill();};
    const ma=(P.muF+P.muR)/2;   // stessa scala della curva disegnata
    dot((Math.abs(o[0].alpha)+Math.abs(o[1].alpha))/2,ma,'#3fd0ff');
    dot((Math.abs(o[2].alpha)+Math.abs(o[3].alpha))/2,ma,'#ff4fa3');
  }
}
new ResizeObserver(()=>drawTyre()).observe($('tyreCv'));

/* ---- MOTORE E CAMBIO: testi e grafici ---- */
const it=(v,n=0)=>v.toLocaleString('it-IT',{minimumFractionDigits:n,maximumFractionDigits:n,useGrouping:'always'});
/* velocità massima: l'ultima a cui almeno una marcia spinge ancora più di quanto aria e rotolamento frenano */
function massima(){ const t=motore(); let v=1; for(;v<140;v+=0.25){ let f=0; for(let m=1;m<=t.tot.length;m++) if(giriA(v,m)<=P.rpmMax) f=Math.max(f,spintaA(Math.max(giriA(v,m),P.frizG),m)); if(f<resistenza(v)) break; } return v; }
/* tasti del cambio sul telefono: ci sono solo col manuale */
for(const [id,v] of [['marSu',1],['marGiu',-1]]) $(id).addEventListener('pointerdown',e=>{ e.preventDefault(); e.stopPropagation(); chiediMarcia(v); });
let manVisto=null;
function cambioUI(){ if(manVisto!==P.camMan){ manVisto=P.camMan; document.body.classList.toggle('manuale',!!P.camMan); padLabel(); } const t=motore();
  disegnoUI();
  for(let m=1;m<=8;m++) $('s_r'+m).closest('.row').hidden=m>P.nM;
  for(const s of SL) if(s[6]===10) $('o_'+s[0]).textContent=virgola(s[5](P[s[0]]));              // le velocità accanto ai rapporti dipendono anche da regime massimo, finale e ruota
  $('motInfo').textContent=`Potenza massima ${it(t.kW)} kW · ${it(t.kW*1.3596)} CV a ${it(Math.round(t.kWgiri/100)*100)} giri. Esce da coppia e giri: per averne di più alza la coppia, o falla durare più in alto.`;
  const fuori=[]; for(let m=2;m<=P.nM;m++) if(P['r'+m]>=P['r'+(m-1)]) fuori.push(`la ${m}ª è più corta della ${m-1}ª`);
  $('camAvv').hidden=!fuori.length; $('camAvv').textContent=`Attenzione: ${fuori.join(', ')}. Ogni marcia dovrebbe avere un numero più piccolo di quella prima.`;
  const su=t.su.map(n=>it(Math.round(n/100)*100)), quando=new Set(su).size<2?`sempre a ${su[0]} giri`:su.map((n,i)=>`${i+1}ª–${i+2}ª a ${n}`).join(', ')+' giri';
  $('camInfo').textContent=`Quanto spinge ogni marcia alle ruote, in kN (1 kN = circa 100 kg di spinta). In giallo la marcia inserita. L'automatico cambia quando la marcia dopo spinge di più, o poco prima del limitatore: ${quando}. Tratteggiata: aria e rotolamento. Velocità massima circa ${it(massima()*3.6)} km/h.`;
  graficoMotore(); graficoCambio(); }
/* base comune: tela nitida, griglia, etichette. Restituisce le funzioni per passare dai valori ai pixel */
function grafico(id,XM,YM,px,py,fx,fy,dx=14,colY='#a3a29c',A=14){ const c=$(id), w=c.clientWidth, h=c.clientHeight; if(!w) return null;
  const d=Math.min(2,window.devicePixelRatio||1); if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){ c.width=Math.round(w*d); c.height=Math.round(h*d); }
  const x=c.getContext('2d'); x.setTransform(d,0,0,d,0,0); x.clearRect(0,0,w,h);
  const L=38, B=24, X=v=>L+v/XM*(w-L-dx), Y=v=>h-B-v/YM*(h-A-B);
  x.font='12px Inter,sans-serif'; x.fillStyle='#a3a29c'; x.strokeStyle='#33363c'; x.lineWidth=1;
  x.textAlign='right'; x.fillStyle=colY; for(let v=0;v<=YM+1e-6;v+=py){ x.beginPath(); x.moveTo(L,Y(v)); x.lineTo(w-dx,Y(v)); x.stroke(); x.fillText(fy(v),L-5,Y(v)+4); }
  x.textAlign='center'; x.fillStyle='#a3a29c'; for(let v=0;v<=XM+1e-6;v+=px) x.fillText(fx(v),X(v),h-7);
  return {x,X,Y,w,h,linea(pt,col,sp=2,tr=[]){ x.strokeStyle=col; x.lineWidth=sp; x.setLineDash(tr); x.beginPath(); pt.forEach((p,i)=>i?x.lineTo(X(p[0]),Y(p[1])):x.moveTo(X(p[0]),Y(p[1]))); x.stroke(); x.setLineDash([]); },
    punto(a,b,col){ x.fillStyle=col; x.beginPath(); x.arc(X(a),Y(b),4.5,0,7); x.fill(); }}; }
const tondo=v=>{ const e=10**Math.floor(Math.log10(v)); return [1,2,2.5,5,10].find(k=>k*e>=v)*e; };       // passo "tondo" per la griglia
/* ---- CURVA DISEGNATA A MANO (voce 19): nove pallini da trascinare in su e in giù. Coppia massima e regime massimo restano due cursori che allungano o alzano tutto il disegno;
   i tre cursori che descrivono la forma (dove sta il picco, bassi, alti) riportano alla curva calcolata */
let presa=-1, tenutaS=null;      // pallino in mano; scala del grafico ferma mentre si trascina, se no la griglia scappa sotto il dito
const nodo=n=>P.rpmMax*n/(NODI-1);
function disegnoUI(){ document.querySelectorAll('#disS button').forEach(b=>b.classList.toggle('on',+b.dataset.d===(P.cDis?1:0))); $('motCv').classList.toggle('disegna',!!P.cDis);
  $('disN').textContent=P.cDis?'Trascina i pallini gialli. «Coppia massima» alza tutto il disegno, «Regime massimo» lo allunga. Se tocchi giri del picco, coppia ai bassi o agli alti si torna alla curva dei cursori.':'Per farti la tua curva premi «Disegnata a mano»: parte da quella che vedi.'; }
/* il punto più alto torna a valere il 100 %: così «Coppia massima» dice sempre il vero, e il picco serve anche al turbo */
function pareggia(){ let a=0, dove=0; for(let n=0;n<NODI;n++) if(P['cd'+n]>a){ a=P['cd'+n]; dove=n; } const c=Math.max(10,Math.min(5000,Math.round(P.cMax*a))); for(let n=0;n<NODI;n++) P['cd'+n]=Math.round(P['cd'+n]/a*1000)/1000; P.cMax=c; P.cGiri=Math.max(1200,Math.round(nodo(dove)/100)*100); }
function motoreCambiato(){ markCar(null); markPreset(null); syncUI(); setupChanged(); }
$('disS').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const v=+b.dataset.d; if(v&&!P.cDis){ motore(); const q=[...Array(NODI).keys()].map(n=>coppiaA(nodo(n))/P.cMax); q.forEach((y,n)=>P['cd'+n]=y); pareggia(); } P.cDis=v; motoreCambiato(); b.blur(); });
for(const k of ['cGiri','cBassi','cAlti']) $('s_'+k).addEventListener('input',()=>{ if(!P.cDis) return; P.cDis=0; flash('Curva dai cursori','#ffd23f'); cambioUI(); });
{ const c=$('motCv'), qui=e=>{ const r=c.getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top]; };
  const muovi=e=>{ const v=tenutaS.valore(qui(e)[1]); P['cd'+presa]=Math.max(.02,Math.min(tenutaS.tetto,v)/P.cMax); cambioUI(); };
  c.addEventListener('pointerdown',e=>{ if(!P.cDis) return; const G=scalaMotore(), [mx,my]=qui(e); let d=26; presa=-1; for(let n=0;n<NODI;n++){ const q=Math.hypot(G.X(nodo(n))-mx,(G.Y(P.cMax*P['cd'+n])-my)*.6); if(q<d){ d=q; presa=n; } } if(presa<0) return;
    e.preventDefault(); tenutaS=G; try{ c.setPointerCapture(e.pointerId); }catch(_){} muovi(e); });
  c.addEventListener('pointermove',e=>{ if(presa>=0) muovi(e); });
  const lascia=()=>{ if(presa<0) return; presa=-1; tenutaS=null; pareggia(); motoreCambiato(); }; for(const f of ['pointerup','pointercancel']) c.addEventListener(f,lascia); }
/* I MIEI MOTORI */
function motoriUI(){ $('motLista').innerHTML=readMotori().map((q,n)=>`<li><button type="button" class="ld" data-n="${n}" title="Monta questo motore">${esc(q.name)}</button><button type="button" class="del" data-x="${n}" title="Elimina" aria-label="Elimina ${esc(q.name)}">×</button></li>`).join(''); }
$('motSalva').addEventListener('click',()=>{ const l=readMotori(), t=motore(), name=$('motNome').value.trim()||`${it(t.kW*1.3596)} CV a ${it(Math.round(t.kWgiri/100)*100)}`, M=Object.fromEntries(MOTORE_SOLO.map(k=>[k,P[k]])), g=l.findIndex(q=>q.name===name);
  if(g>=0) l[g]={name,M}; else l.push({name,M}); const ok=writeMotori(l); if(ok) $('motNome').value=''; motoriUI(); flash(ok?(g>=0?'Motore aggiornato':'Motore salvato'):'Il browser non lascia salvare',ok?'#ffd23f':'#ff8a70'); });
$('motLista').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const l=readMotori(); if(b.dataset.x!==undefined){ l.splice(+b.dataset.x,1); writeMotori(l); motoriUI(); return; }
  const q=l[+b.dataset.n]; if(!q) return; for(const k of MOTORE_SOLO) if(Number.isFinite(q.M[k])) P[k]=q.M[k]; tras.u=tras.p=tras.l=0; motoreCambiato(); flash('Montato: '+q.name,'#ffd23f'); });
motoriUI();
/* due scale: a sinistra la coppia (giallo), a destra la potenza (ciano). Le righe della griglia valgono per tutte e due */
/* quanto è alto il grafico: col disegno a mano c'è spazio sopra il picco, per poterlo alzare */
const altezza=()=>{ const py=tondo(P.cMax/3.5); return [py,Math.ceil(P.cMax*(P.cDis?1.25:1.04)/py)]; };
function scalaMotore(){ const c=$('motCv'), [py,righe]=altezza(), w=c.clientWidth, h=c.clientHeight, YM=py*righe; return {py,righe,tetto:YM,X:v=>38+v/P.rpmMax*(w-78),Y:v=>h-24-v/YM*(h-46),valore:y=>(h-24-y)/(h-46)*YM}; }
function graficoMotore(){ if(!$('motCv').clientWidth) return; const t=motore(), [py,righe]=tenutaS?[tenutaS.py,tenutaS.righe]:altezza(), kr=tondo(t.kW/righe/0.97), kS=py/kr;
  const G=grafico('motCv',P.rpmMax,righe*py,P.rpmMax>8000?2000:1000,py,v=>v/1000,v=>it(v),40,'#ffd23f',22), {x,X,Y}=G, c=[], k=[];
  for(let n=600;n<=P.rpmMax;n+=50){ c.push([n,coppiaA(n)]); k.push([n,coppiaA(n)*n/9549*kS]); }
  if(P.turbo) G.linea(c.map(([n])=>[n,scaricaA(n)]),'#ffd23f',1.5,[4,4]);      // tratteggiata: a turbo scarico
  G.linea(k,'#3fd0ff'); G.linea(c,'#ffd23f',2.5);
  x.textAlign='left'; x.fillStyle='#ffd23f'; x.fillText('N·m',6,12); x.fillStyle='#3fd0ff'; for(let r=0;r<=righe;r++) x.fillText(it(r*kr,kr%1?1:0),G.w-35,Y(r*py)+4); x.textAlign='right'; x.fillText('kW',G.w-8,12);
  x.fillStyle='#a3a29c'; x.fillText('migliaia di giri',G.w-40,G.h-30);
  if(P.cDis) for(let n=0;n<NODI;n++){ x.fillStyle=n===presa?'#eceae4':'#ffd23f'; x.strokeStyle='#18191c'; x.lineWidth=2; x.beginPath(); x.arc(X(nodo(n)),Y(P.cMax*P['cd'+n]),n===presa?8:6,0,7); x.fill(); x.stroke(); }
  const n=Math.min(P.rpmMax,Math.max(600,tras.giri)); { const s=P.turbo?scaricaA(n):0, c=coppiaA(n); G.punto(n,P.turbo?s+(c-s)*tras.p:c,'#eceae4'); } }
function graficoCambio(){ if(!$('camCv').clientWidth) return; const t=motore(), V=Math.min(massima(),velA(P.rpmMax,P.nM))*3.6*1.04, px=tondo(V/6), F=Math.max(...t.tot.map((_,i)=>spintaA(P.cGiri,i+1)))/1000, py=tondo(F/4);
  const G=grafico('camCv',V,F*1.06,px,py,v=>it(v),v=>it(v,v%1?1:0)), {x,X,Y}=G;
  x.save(); x.beginPath(); x.rect(X(0)-5,0,G.w-X(0)-9,G.h-24); x.clip();
  const r=[]; for(let v=0;v<=V;v+=2) r.push([v,resistenza(v/3.6)/1000]); G.linea(r,'#8b8e95',1.5,[4,4]);
  const eti=[]; for(let m=1;m<=t.tot.length;m++){ const pt=[], att=m===tras.m&&stato.gear>0; for(let n=Math.max(900,m===1?P.frizG:900);n<=P.rpmMax;n+=100) pt.push([velA(n,m)*3.6,spintaA(n,m)/1000]);
    if(m===1) pt.unshift([0,spintaA(P.frizG,1)/1000]); G.linea(pt,att?'#ffd23f':'#8b8e95',att?3:1.75);
    /* il numero sta a metà del tratto in cui quella marcia è la migliore: lì è la curva più alta e sopra non passa nessun'altra */
    const da=m>1?velA(t.su[m-2],m-1):0, a=m<t.tot.length?velA(t.su[m-1],m):V/3.6, v=a>da?(da+a)/2:velA(P.cGiri,m);
    eti.push([v*3.6,spintaA(Math.max(giriA(v,m),m===1?P.frizG:0),m)/1000,m+'ª',att]); }
  for(const [a,b,s,att] of eti){ x.textAlign='center'; x.fillStyle=att?'#ffd23f':'#eceae4'; x.fillText(s,X(a),Math.max(11,Y(b)-6)); }
  if(stato.gear>0){ const v=Math.abs(tel.vx||0)*3.6; G.punto(v,spintaA(Math.min(P.rpmMax,Math.max(giriA(v/3.6,tras.m),v<velA(P.frizG,1)*3.6?P.frizG:0)),tras.m)/1000,'#ffd23f'); }
  x.restore(); x.fillStyle='#a3a29c'; x.textAlign='right'; x.fillText('km/h',G.w-14,G.h-30); x.textAlign='left'; x.fillText('kN',6,11); }
for(const id of ['motCv','camCv']) new ResizeObserver(()=>{ graficoMotore(); graficoCambio(); }).observe($(id));

/* ruote vecchie o vere (regola del 21 dicembre): la vista 3D e il garage vedono il cambio da soli e ricostruiscono l'auto */
export function formeUI(){ document.querySelectorAll('#formeS button').forEach(b=>b.classList.toggle('on',+b.dataset.f===stato.forme)); }
$('formeS').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; stato.forme=+b.dataset.f; formeUI(); saveLast(); b.blur(); });
export function ruoteUI(){ formeUI(); document.querySelectorAll('#ruoteS button').forEach(b=>b.classList.toggle('on',b.dataset.r===stato.ruote)); }
$('ruoteS').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; stato.ruote=b.dataset.r; ruoteUI(); saveLast(); b.blur(); });
/* cursori delle telecamere di guida (telecamera.js) */
const LEVE={tasti:TASTI,levetta:LEVETTA};      // sterzo coi tasti e sterzo del controller: stessi tre cursori
export function tastiUI(){ for(const [n,o] of Object.entries(LEVE)) for(const k in o){ $(n+'_'+k).value=o[k]; $(n+'O_'+k).textContent=k==='fondo'?Math.round(o[k]*100)+' %':o[k].toFixed(2).replace('.',',')+' s'; } }
for(const [n,o] of Object.entries(LEVE)) document.querySelectorAll('[data-'+n+']').forEach(e=>{ e.addEventListener('input',()=>{ o[e.dataset[n]]=+e.value; tastiUI(); }); e.addEventListener('change',()=>e.blur()); });
export function teleUI(){ for(const k in TELE){ $('tele_'+k).value=TELE[k]; const v=TELE[k], n=String(v).replace('.',','); $('teleO_'+k).textContent=k==='dist'||k==='alt'?n+' m':k==='molla'?n+' s':k==='fov'||k==='corsa'?n+'°':Math.round(v*100)+' %'; } }
document.querySelectorAll('[data-tele]').forEach(e=>{ e.addEventListener('input',()=>{ TELE[e.dataset.tele]=+e.value; teleUI(); }); e.addEventListener('change',()=>e.blur()); });
/* tasto I e RB: gira tra le tre viste con cui si guida */
export function giraVista(){ const V=['ibrida','dietro','cofano'], n=V[(V.indexOf(stato.view)+1)%V.length]; $('viewS').querySelector(`[data-v="${n}"]`).click(); flash({ibrida:'Vista ibrida',dietro:'Da dietro',cofano:'Dal cofano'}[n],'#ffd23f'); saveLast(); }
$('teleB').addEventListener('click',e=>{ e.currentTarget.blur(); giraVista(); });
export function viewUI(){ document.querySelectorAll('#viewS button').forEach(b=>b.classList.toggle('on',b.dataset.v===stato.view)); }
$('viewS').addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return; stato.view=b.dataset.v; if(stato.view!=='2d'&&!init3D()){ stato.view='2d'; $('viewNote').textContent='La grafica 3D non è disponibile su questo dispositivo: uso la vista semplificata dall\'alto.'; } size(); viewUI(); b.blur();});
$('wheelS').addEventListener('input',e=>{$('wheelO').textContent='× '+virgola(e.target.value);}); $('wheelS').addEventListener('change',e=>e.target.blur());
$('suspX').addEventListener('input',e=>{$('suspO').textContent='× '+e.target.value.replace('.',',');}); $('suspX').addEventListener('change',e=>e.target.blur());
/* cursori del riavvolgimento (sezione Riavvolgi, macro Guida) */
export const riavUI=()=>{ $('riavS').value=RIAVV.secondi; $('riavO').textContent=RIAVV.secondi?RIAVV.secondi.toFixed(1).replace('.',',')+' s':'spento';
  $('riavA').value=RIAVV.suono; $('riavAO').textContent=RIAVV.suono?Math.round(RIAVV.suono*100)+' %':'muto'; };
for(const [id,k] of [['riavS','secondi'],['riavA','suono']]){ $(id).addEventListener('input',e=>{ RIAVV[k]=+e.target.value; riavUI(); saveLast(); }); $(id).addEventListener('change',e=>e.target.blur()); }
export const lineaUI=()=>{ stato.LINEA_T=+$('lineaS').value; $('lineaO').textContent=stato.LINEA_T.toFixed(1).replace('.',',')+' s'; stato.LINEA_COMODA=+$('comodaS').value; $('comodaO').textContent=Math.round(stato.LINEA_COMODA*100)+' %'; };
for(const id of ['lineaS','comodaS']){ $(id).addEventListener('input',()=>{ lineaUI(); saveLast(); }); $(id).addEventListener('change',e=>e.target.blur()); }
$('warnS').addEventListener('input',e=>{stato.WARN_T=+e.target.value; $('warnO').textContent=stato.WARN_T.toFixed(1).replace('.',',')+' s'; saveLast();});
$('zoomS').addEventListener('input',e=>{$('zoomO').textContent=Math.round(e.target.value*100)+' %';});
$('zoomS').addEventListener('change',e=>e.target.blur());

if('ontouchstart' in window||navigator.maxTouchPoints>0) document.documentElement.classList.add('touch');

/* ---- CERCHI (catalogo e disegni in cerchi.js): la scelta sta in stato.cerchio, fuori da P, quindi non tocca né la fisica né l'assetto ---- */
function pannelloCerchi(){ const b=(k,n)=>`<button type="button" data-k="${k}" aria-pressed="false"><canvas width="96" height="96" aria-hidden="true"></canvas><span>${n}</span></button>`;
  return `<p class="why titoletto">Cerchi</p><p class="why" id="cerInfo" role="status"></p><div class="seg cerchi" id="cerS">${b('serie','Di serie')+Object.entries(CERCHI).map(([k,c])=>b(k,c.nome)).join('')}</div>
  <p class="why">Solo estetica: non cambiano peso, tenuta né raggio della ruota. Quanto sono grandi le ruote lo decide il cursore «Dimensione ruote (3D)», nella sezione Vista. Cambiando modello di auto torna il cerchio di serie.</p>`; }
let icone=false;
/* ---- GOMME: i quattro tipi, qui sotto i cerchi e nella sezione «Gomme». Montarne una muove i cursori della gomma e cambia il disegno del battistrada (gomme.js) ---- */
function pannelloGomme(){ return `<p class="why titoletto">Gomme</p><div class="seg tipiG" id="battS">${Object.entries(GOMME).map(([k,q])=>`<button type="button" data-t="${k}" aria-pressed="false">${q.nome}</button>`).join('')}</div><p class="why gommaInfo" role="status"></p>`; }
export function gommeUI(){ for(const b of document.querySelectorAll('.tipiG button')){ const on=b.dataset.t===P.gomma; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); }
  const q=GOMME[P.gomma], s=gommaSerie(P.car), v=valoriGomma(P.gomma), mano=Object.keys(v).some(k=>Math.abs(P[k]-v[k])>1e-6);
  const t=`${q.nome}: ${q.detto}.`+(P.gomma===s?' È quella di serie.':` Di serie: ${GOMME[s].nome.toLowerCase()}.`)+(mano?' Hai cambiato i cursori a mano: premi di nuovo il tipo per rimetterli.':'');
  for(const e of document.querySelectorAll('.gommaInfo')) e.textContent=t; }
function cerchiUI(){ const c=cerchioDi(P.car,stato.cerchio), s=cerchioSerie(P.car), scelto=c!==s||!!(stato.cerchio&&stato.cerchio.auto===P.car);
  for(const b of $('cerS').children){ const on=b.dataset.k===(scelto?c:'serie'); b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); }
  $('cerInfo').textContent=`${CERCHI[c].nome}: ${CERCHI[c].detto}.`+(scelto?` Di serie questa auto ha «${CERCHI[s].nome}».`:'');
  if(icone) iconaCerchio($('cerS').firstElementChild.firstElementChild,s); }
/* le figurine si disegnano la prima volta che l'elenco si vede davvero: all'avvio non costano niente */
$('carInfo').insertAdjacentHTML('afterend',pannelloCerchi()+pannelloGomme());
for(const el of document.querySelectorAll('.tipiG')) el.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; mettiGomma(b.dataset.t); syncUI(); markPreset(null); setupChanged(); flash('Gomme: '+GOMME[P.gomma].nome,'#ffd23f'); b.blur(); });
gommeUI();
/* CREDITI DEI MODELLI 3D: le auto importate dal banco delle proporzioni vengono da modelli liberi (CC BY), che chiedono di citare l'autore. Elenco completo anche in CREDITI.md */
{ const q=Object.values(CARS).filter(c=>c.credito); if(q.length) $('carInfo').insertAdjacentHTML('afterend',`<details class="why" id="crediti"><summary>Crediti dei modelli 3D</summary>${q.map(c=>`<p><b>${c.nome||c.name}</b>: ${creditoHTML(c.credito)}</p>`).join('')}</details>`); }
{ const el=$('cerS'); el.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; b.blur(); stato.cerchio=b.dataset.k==='serie'?null:sceltaLetta(P.car,b.dataset.k); markCar(null); cerchiUI(); saveLast(); });
  new IntersectionObserver((v,o)=>{ if(!v.some(x=>x.isIntersecting)) return; o.disconnect(); icone=true; for(const b of el.children) if(b.dataset.k!=='serie') iconaCerchio(b.firstElementChild,b.dataset.k); cerchiUI(); }).observe(el); }

function markCar(n){ stato.carOn=n; renderCars(); }
export function renderCars(){ const list=readCars(), ul=$('carList'); if(!ul) return;
  if(!list.length){ ul.innerHTML='<li class="empty">Nessuna auto salvata.</li>'; return; }
  ul.innerHTML=list.map((x,i)=>`<li><button class="ld${x.name===stato.carOn?' on':''}" data-i="${i}" type="button">${esc(x.name)}</button><button class="del" data-d="${i}" type="button" aria-label="Elimina ${esc(x.name)}">×</button></li>`).join(''); }
/* DI SERIE: quello con cui le auto usciranno nel gioco per i giocatori. Lorenzo, 18 dicembre 2026: «un pulsante nell'assetto che sia "salva come assetto
   di serie di questa auto"», poi «una cronologia delle versioni degli assetti di serie» e lo stesso per lo stile di guida, «uguale per tutte le auto».
   Due cose di serie, stesso meccanismo:
   - assetto di un'auto speciale: le chiavi FAB_KEYS (molle, barre, ammortizzatori, altezze, tamponi, gomma, freni, camber, convergenza, Ackermann, terra, ali);
   - stile di guida: i 15 cursori di un modello di guida (CHIAVI_GUIDA, motore fisico compreso). Il grip dietro si salva al netto delle gomme larghe (Catorcham, Porchetta...),
     così vale uguale per tutte le auto e ognuna ci rimette le sue gomme.
   Tutto finisce in js/assetti_serie.js attraverso avvia.py: col gioco acceso sul Mac. Ogni salvataggio va nella CRONOLOGIA con un numero di versione */
const sulMac=['localhost','127.0.0.1'].includes(location.hostname);
let stileSerie=STILE_SERIE, vistaSerie=VISTA_SERIE;                                     // l'import non si può riassegnare: la copia che cambia sta qui
const nomeDi=k=>{ const q=SL.find(q=>q[0]===k); return q?q[1].replace(/\.$/,''):k; };
const valDi=(k,v)=>{ const q=SL.find(q=>q[0]===k); return q?q[5](v):String(v); };
const quandoIt=q=>new Date(q).toLocaleString('it-IT',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'});
const r4=v=>Math.round(v*1e4)/1e4;
const speciale=()=>!!(CARS[P.car]&&CARS[P.car].fabbrica);
const TIPI={
  asset:{ chi:()=>speciale()?P.car:'base', ok:()=>!!CARS[P.car], chiavi:FAB_KEYS, nome:()=>speciale()?`l'assetto di serie della ${CARS[P.car].name}`:"l'assetto di serie di Classica, Corta e Lunga",
    adesso:()=>senzaGomma(Object.fromEntries(FAB_KEYS.map(q=>[q,P[q]])),diSerie('asset')),      /* al netto delle gomme montate: di serie restano quelle dell'auto */
    originale:()=>{ const C=CARS[P.car]; return speciale()?{...BASE_ASSETTO,...(C.fabbricaCodice||C.fabbrica)}:{...BASE_ASSETTO}; },
    ora:()=>ASSETTI_SERIE[TIPI.asset.chi()]||null,
    metti:v=>{ const k=TIPI.asset.chi(); if(v) ASSETTI_SERIE[k]=v; else delete ASSETTI_SERIE[k]; metteSerie(k,v&&v.valori); },
    sullAuto:v=>conGomma(v) },
  stile:{ chi:()=>'stile', ok:()=>true, chiavi:CHIAVI_GUIDA, nome:()=>'lo stile di guida di serie',
    adesso:()=>senzaGomma(Object.fromEntries(CHIAVI_GUIDA.map(k=>[k,k==='muR'?r4(P.muR/larghe(P.car)):P[k]])),diSerie('stile')),
    originale:()=>({...GUIDA_ORIGINALE}),
    ora:()=>stileSerie,
    metti:v=>{ stileSerie=v; metteStile(v&&v.valori); menuGuidaFai(); guidaUI(); },
    sullAuto:v=>({...conGomma(v),muR:conLarghe(v.muR,P.car)}) },
  /* tutto il resto del pannello (22 dicembre 2026): regolazioni.js */
  vista:{ chi:()=>'vista', ok:()=>true, chiavi:CHIAVI_VISTA, nome:()=>'le regolazioni di serie', adesso:vistaOra, originale:()=>({...VISTA_ORIGINALE}),
    ora:()=>vistaSerie, metti:v=>{ vistaSerie=v; metteVista(v&&v.valori); saveLast(); }, carica:caricaVista, nomeDi:nomeVista, valDi:valVista },
};
const TRE=['asset','stile','vista'];
const tutti=()=>({assetti:{...ASSETTI_SERIE},stile:stileSerie,vista:vistaSerie,cronologia:[...CRONOLOGIA]});
const diSerie=t=>{ const o=TIPI[t].ora(); return o?{...TIPI[t].originale(),...o.valori}:TIPI[t].originale(); };
const diversi=(t,a,b)=>TIPI[t].chiavi.filter(k=>Math.abs((a[k]??0)-(b[k]??0))>1e-9);
/* risponde 'ok', 'rifiutato' (il server c'è ma non accetta: di solito una pagina aperta prima di un aggiornamento) o 'muto' (nessun server: sito online o gioco spento) */
async function mandaSerie(d){ try{ const r=await fetch('serie',{method:'POST',headers:{'X-Banco-Prova':'1','Content-Type':'application/json'},body:JSON.stringify(d)}); return r.ok?'ok':'rifiutato'; }catch(_){ return 'muto'; } }
/* scrive una voce nuova: cosa = salvato (i valori di adesso), ripreso (una versione vecchia), originale (quello scritto nel codice) */
async function scriviSerie(t,cosa,valori,da,nota){ const T=TIPI[t], chi=T.chi(), quando=new Date().toISOString();
  const voce={chi,versione:CRONOLOGIA.filter(r=>r.chi===chi).length+1,quando,cosa,...(da?{da}:{}),valori:valori||null,...(nota?{nota}:{})};
  const d=tutti(); d.cronologia.push(voce); const nuovo=valori?{quando,valori}:null;
  if(t==='asset'){ if(nuovo) d.assetti[chi]=nuovo; else delete d.assetti[chi]; } else d[t]=nuovo;
  const esito=await mandaSerie(d);
  if(esito!=='ok'){ $(t+'Msg').textContent=esito==='rifiutato'?'NON SALVATO: il server ha rifiutato. Probabilmente la pagina è di prima di un aggiornamento: ricaricala (Cmd+R) e salva di nuovo; le regolazioni restano.':'NON SALVATO: il server del gioco non ha risposto. Va acceso con avvia.py.'; flash('Non salvato','#d8322b'); return false; }
  CRONOLOGIA.push(voce); T.metti(nuovo); return voce; }
/* ---- SALVA UNA SEZIONE (Lorenzo, 22 dicembre 2026: «a ogni sezione si deve poter salvare come di serie»). Subito sotto l'ultima voce cambiata (prima stava in fondo
   alla sezione, dove Lorenzo non la vedeva: 23 dicembre) compare una riga solo quando
   lì dentro c'è qualcosa di diverso dai valori di serie: cosa, un pulsante per salvarlo e uno per rimettere com'era. Si salvano SOLO le voci di quella sezione:
   un cursore toccato per sbaglio altrove non ci finisce dentro. La cronologia è la stessa della sezione «Di serie», con il nome della sezione nella nota.
   Non ci passano i dati dell'auto (massa, motore, cambio, trazione): quelli stanno nella scheda di ogni auto e si salvano in «Le mie auto». */
const elDi=(t,k)=>t==='vista'?elementoVista(k):$('s_'+k);
function sezioniUI(){ const sez=new Map();
  for(const t of TRE){ const T=TIPI[t]; if(!T.ok()) continue;
    for(const k of diversi(t,T.adesso(),diSerie(t))){ const e=elDi(t,k)||(t==='stile'?$('styleS'):null), box=e&&e.closest('.sez'); if(!box) continue;
      if(!sez.has(box)) sez.set(box,{}); (sez.get(box)[t]=sez.get(box)[t]||[]).push(k); } }
  for(const r of document.querySelectorAll('.sezSerie')) if(!sez.has(r.closest('.sez'))) r.remove();
  for(const [box,cosa] of sez){ let r=box.querySelector('.sezSerie');
    if(!r){ r=document.createElement('div'); r.className='sezSerie'; r.innerHTML='<p class="why"></p><div class="seg"><button type="button" data-fa="salva">Salva questa sezione di serie</button><button type="button" data-fa="rimetti">Rimetti com\'era</button></div>'; }
    /* l'ultima voce cambiata, nell'ordine in cui si vede; se sotto ha la sua spiegazione, la riga va dopo quella. Si sposta solo se serve: rimetterla dov'è già toglierebbe il fuoco ai pulsanti */
    const corpo=box.lastElementChild, ultima=Object.entries(cosa).flatMap(([t,kk])=>kk.map(k=>elDi(t,k)||$('styleS'))).filter(e=>corpo.contains(e)&&e!==corpo).reduce((a,e)=>!a||a.compareDocumentPosition(e)&4?e:a,null);
    let dopo=ultima; while(dopo&&dopo.parentElement!==corpo) dopo=dopo.parentElement;
    const spiega=dopo&&[dopo.nextElementSibling,r.parentElement===corpo&&dopo.nextElementSibling===r?r.nextElementSibling:null].find(n=>n&&n!==r&&n.matches('p.why:not(.titoletto)')); if(spiega) dopo=spiega;
    if(!dopo) corpo.append(r); else if(dopo.nextElementSibling!==r) dopo.after(r);
    r.cosa=cosa; r.firstElementChild.textContent='Diverso da come è di serie: '+elenco(cosa)+(cosa.asset?` (assetto: vale per ${speciale()?'la '+CARS[P.car].name:'Classica, Corta e Lunga'})`:'')+'.'; r.querySelector('[data-fa="salva"]').hidden=!sulMac; } }
const elenco=cosa=>Object.entries(cosa).flatMap(([t,kk])=>{ const T=TIPI[t], S=diSerie(t), A=T.adesso(), n=T.nomeDi||nomeDi, v=T.valDi||valDi; return kk.map(k=>`${n(k)} ${v(k,S[k])} → ${v(k,A[k])}`); }).join('; ');
$('panel').addEventListener('click',async e=>{ const b=e.target.closest('[data-fa]'); if(!b) return; b.blur(); const r=b.closest('.sezSerie'), cosa=r.cosa, nome=b.closest('.sez').querySelector('h2').textContent.trim();
  if(b.dataset.fa==='rimetti'){ for(const [t,kk] of Object.entries(cosa)){ const T=TIPI[t], v={...T.adesso(),...Object.fromEntries(kk.map(k=>[k,diSerie(t)[k]]))}; if(T.carica) T.carica(v); else Object.assign(P,T.sullAuto(v)); }
    syncUI(); setupChanged(); serieUI(); saveLast(); return; }
  if(!confirm(`Salvare di serie la sezione «${nome}»?\n\n${elenco(cosa)}\n\nLa versione di prima resta nella cronologia, in «Di serie».`)) return;
  for(const [t,kk] of Object.entries(cosa)){ const T=TIPI[t], A=T.adesso(); if(!await scriviSerie(t,'salvato',{...diSerie(t),...Object.fromEntries(kk.map(k=>[k,A[k]]))},0,`Sezione ${nome}`)) { r.firstElementChild.textContent=$(t+'Msg').textContent; return; } }
  flash('Salvato di serie','#6be38b'); syncCarInfo(); });
export function serieUI(){ sezioniUI(); for(const t of TRE){ const T=TIPI[t], nomeK=T.nomeDi||nomeDi, valK=T.valDi||valDi, info=$(t+'Info'); if(!info) continue;
  if(!T.ok()){ info.textContent='Questa auto non ha un assetto di serie.';
    $(t+'Salva').disabled=$(t+'Torna').disabled=true; $(t+'Storia').innerHTML=''; continue; }
  const chi=T.chi(), ora=T.ora(), vers=CRONOLOGIA.filter(r=>r.chi===chi), cambiati=diversi(t,T.adesso(),diSerie(t));
  const corrente=ora?[...vers].reverse().find(r=>r.valori&&r.quando===ora.quando):null;
  const quale=ora?(corrente?`la versione ${corrente.versione}, del ${quandoIt(ora.quando)}`:`quella del ${quandoIt(ora.quando)}`):(t==='stile'?'quello originale, cioè la «Gomma combinata 3D»':'quello originale');
  if(t==='vista') info.textContent=`Le regolazioni di serie sono ${ora?quale:'quelle originali'}. `+(cambiati.length?`Hai cambiato ${cambiati.length} valor${cambiati.length>1?'i':'e'}: ${cambiati.map(k=>`${nomeK(k)} (${valK(k,T.adesso()[k])})`).join(', ')}.`:'I valori di adesso sono già quelli di serie.')+' Salva vista, ruote, fumo, segni, luci, aiuti sullo schermo, suoni, vibrazione, riavvolgi, gara e urti, più gli aiuti che non stanno nello stile (TC, ABS, sterzo); non l\'auto, l\'assetto, il carattere dei piloti, la pista né i riquadri aperti.'+(sulMac?'':' Online non si può salvare: serve il gioco acceso sul Mac.');
  else info.textContent=`${T.nome()[0].toUpperCase()+T.nome().slice(1)} è ${quale}. `+(cambiati.length?`Adesso sull'auto hai cambiato ${cambiati.length} valor${cambiati.length>1?'i':'e'}: ${cambiati.map(nomeDi).join(', ')}.`:'I valori di adesso sono già quelli di serie.')+
    (t==='stile'?' Salva grip, gomma che molla, sterzo, trasferimenti, retro progressivo, ESP, controsterzo e rete anti-testacoda; non TC, ABS né rapidità dello sterzo.':' Salva molle, barre, ammortizzatori, altezze e tamponi, gomma, freni, camber, convergenza, Ackermann, terra, ali e turbo; non il modello di guida, il resto del motore né la massa.')+
    (sulMac?'':' Online non si può salvare: serve il gioco acceso sul Mac.');
  $(t+'Salva').disabled=!sulMac||!cambiati.length; $(t+'Torna').disabled=!sulMac||!ora;
  /* cronologia, dalla più recente: cosa è cambiato rispetto alla versione prima */
  let prima=T.originale(); const righe=vers.map(r=>{ const v=r.valori?{...T.originale(),...r.valori}:T.originale(), d=diversi(t,prima,v);
      const riga={r,testo:d.length?d.map(k=>`${nomeK(k)} ${valK(k,prima[k])} → ${valK(k,v[k])}`).join('; '):'nessun valore diverso dalla versione prima'}; prima=v; return riga; });
  $(t+'Storia').innerHTML=righe.length?righe.reverse().map(({r,testo})=>`<li class="${r===corrente||(!ora&&r===vers[vers.length-1]&&r.cosa==='originale')?'ora':''}"><b>Versione ${r.versione}</b> · ${quandoIt(r.quando)} · <span class="cosa">${r.cosa==='salvato'?'salvata':r.cosa==='ripreso'?`ripresa la versione ${r.da}`:'tornato all\'originale'}${r===corrente?', di serie adesso':''}</span>${r.nota?`<br>«${esc(r.nota)}»`:''}<br>${esc(testo)}`+
      (r.valori?`<div class="bt"><button type="button" data-carica="${r.versione}">${t==='vista'?'Carica nel pannello':'Carica sull\'auto'}</button>${r!==corrente&&sulMac?`<button type="button" data-riprendi="${r.versione}">Rimetti di serie</button>`:''}</div>`:'')+'</li>').join('')
    :'<li class="vuota">Nessun salvataggio: vale quello originale.</li>'; } }
/* un cursore di vista o audio non passa da syncUI: l'elenco «hai cambiato» si rifà quando lo lasci */
$('panel').addEventListener('change',()=>serieUI()); $('ruoteS').addEventListener('click',()=>serieUI());
for(const t of TRE){
  $(t+'F').addEventListener('submit',async e=>{ e.preventDefault(); $(t+'Salva').blur(); const T=TIPI[t]; if(!T.ok()) return;
    if(!confirm(`Salvare i valori di adesso come ${T.nome()}? Resta nella cronologia; quello originale si può sempre rimettere.`)) return;
    const v=await scriviSerie(t,'salvato',T.adesso(),0,$(t+'Nota').value.trim()); if(!v) return;
    $(t+'Nota').value=''; $(t+'Msg').textContent=`Salvata la versione ${v.versione}: ${t==='vista'?'ora sono':'ora è'} ${T.nome()}. Online varrà dopo la prossima pubblicazione.`; syncCarInfo(); });
  $(t+'Torna').addEventListener('click',async e=>{ e.currentTarget.blur(); const T=TIPI[t];
    if(!confirm(`Rimettere quello originale come ${T.nome()}? I valori che hai adesso sull'auto non cambiano.`)) return;
    const v=await scriviSerie(t,'originale',null,0,''); if(!v) return; $(t+'Msg').textContent=`Versione ${v.versione}: rimesso quello originale.`; syncCarInfo(); });
  $(t+'Storia').addEventListener('click',async e=>{ const b=e.target.closest('button'); if(!b) return; b.blur(); const T=TIPI[t], chi=T.chi();
    const r=CRONOLOGIA.find(r=>r.chi===chi&&r.versione===+(b.dataset.carica||b.dataset.riprendi)); if(!r||!r.valori) return;
    if(b.dataset.carica){ if(T.carica) T.carica(r.valori); else Object.assign(P,T.sullAuto({...T.originale(),...r.valori})); syncUI(); markPreset(null); setupChanged(); $(t+'Msg').textContent=`Caricata la versione ${r.versione}: la puoi guidare. Di serie non è cambiato niente.`; return; }
    if(!confirm(`Rimettere di serie la versione ${r.versione}?`)) return;
    const v=await scriviSerie(t,'ripreso',r.valori,r.versione,''); if(!v) return; $(t+'Msg').textContent=`Versione ${v.versione}: rimessa di serie la versione ${r.versione}.`; syncCarInfo(); });
}
function syncCarInfo(){ cerchiUI(); serieUI(); const C=CAR(), el=$('carInfo'); if(el) el.textContent=(C.detto?`${C.nome||C.name}. ${C.detto} Assetto ${diFabbrica()?'di fabbrica':'cambiato da te: premi di nuovo il modello per rimettere quello di fabbrica'}. `:`Carrozzeria ${C.name.toLowerCase()} · `)+`${C.detto?'Lunga':'lunga'} ${(C.L+C.ovF+C.ovR).toFixed(1)} m, larga ${C.wid.toFixed(2)} m · ${(P.mass/(motore().kW*1.3596)).toFixed(1)} kg/CV`+(C.importata?' · forma importata dal banco delle proporzioni: ruote del suo modello (anche con «Ruote vecchie»). Passo e carreggiata dei cursori cambiano solo la guida: il disegno resta quello approvato nel banco':'');
  document.querySelectorAll('#carS button').forEach(b=>{const t=carPreset(b.dataset.c); b.classList.toggle('on',Object.keys(t).every(k=>typeof t[k]==='string'?P[k]===t[k]:Math.abs(P[k]-t[k])<1e-6));}); }

function markMine(n){ stato.mineOn=n; renderMine(); }
export function renderMine(){
  const list=readMine(), ul=$('myList');
  if(!list.length){ ul.innerHTML='<li class="empty">Nessun assetto salvato.</li>'; return; }
  ul.innerHTML=list.map((x,i)=>`<li><button class="ld${x.name===stato.mineOn?' on':''}" data-i="${i}" type="button">${esc(x.name)}</button><button class="del" data-d="${i}" type="button" aria-label="Elimina ${esc(x.name)}">×</button></li>`).join('');
}
function applyP(obj,name){
  // assetti nuovi (v2): solo l'assetto, l'auto resta la tua. Quelli salvati prima contengono tutto: li applico interi.
  const p=pickP(obj); if(obj && obj.__v===2) for(const k of CAR_KEYS) delete p[k];
  if(p.car) cambiaAuto({car:p.car}); Object.assign(P,p); syncUI(); markPreset(null); setupChanged();
  if(name){ setupNames[stato.setupN]=name; markMine(name); $('setupN').textContent=name; }
}
$('myF').addEventListener('submit',e=>{ e.preventDefault();
  const name=$('myName').value.trim(); if(!name) { $('myName').focus(); return; }
  const sp={...P,__v:2}; for(const k of CAR_KEYS) delete sp[k];          // l'assetto senza l'auto
  const list=readMine().filter(x=>x.name!==name); list.unshift({name,P:sp,t:Date.now()});
  if(!writeMine(list)){ $('myMsg').textContent='Questo browser non permette di salvare.'; return; }
  setupNames[stato.setupN]=name; $('setupN').textContent=name; $('myName').value=''; $('myName').blur(); markMine(name); });
$('carF').addEventListener('submit',e=>{ e.preventDefault();
  const name=$('carName').value.trim(); if(!name){ $('carName').focus(); return; }
  const C={}; for(const k of CAR_KEYS) C[k]=P[k]; if(stato.cerchio&&stato.cerchio.auto===P.car) C.cerchio=stato.cerchio.cerchio;      // solo se scelto a mano: senza, vale quello di serie
  const list=readCars().filter(x=>x.name!==name); list.unshift({name,C,t:Date.now()});
  if(!writeCars(list)){ $('myMsg').textContent='Questo browser non permette di salvare.'; return; }
  $('carName').value=''; $('carName').blur(); markCar(name); saveLast(); });
$('carList').addEventListener('click',e=>{
  const ld=e.target.closest('.ld'), del=e.target.closest('.del'), list=readCars();
  if(ld){ const x=list[+ld.dataset.i]; if(x){ const p=pickP(x.C); for(const k in p) if(!CAR_KEYS.includes(k)) delete p[k]; cambiaAuto(p); stato.cerchio=sceltaLetta(P.car,x.C.cerchio); syncUI(); markPreset(null); setupChanged(); markCar(x.name); } ld.blur(); }
  if(del){ list.splice(+del.dataset.d,1); writeCars(list); renderCars(); }
});
$('myList').addEventListener('click',e=>{
  const ld=e.target.closest('.ld'), del=e.target.closest('.del'), list=readMine();
  if(ld){ const x=list[+ld.dataset.i]; if(x) applyP(x.P,x.name); ld.blur(); }
  if(del){ list.splice(+del.dataset.d,1); writeMine(list); renderMine(); }
});
$('myCopy').addEventListener('click',async()=>{ const t=JSON.stringify({assetti:readMine(),auto:readCars()}); $('myTxt').value=t;
  try{ await navigator.clipboard.writeText(t); $('myMsg').textContent='Copiato.'; }catch(_){ $('myTxt').select(); $('myMsg').textContent='Testo pronto nel riquadro: copialo a mano.'; } });
$('myImp').addEventListener('click',()=>{ let v; try{ v=JSON.parse($('myTxt').value); }catch(_){ $('myMsg').textContent='Il testo non è valido.'; return; }
  let cars=[]; if(v && !Array.isArray(v) && typeof v==='object'){ cars=Array.isArray(v.auto)?v.auto:[]; v=Array.isArray(v.assetti)?v.assetti:null; }
  if(!Array.isArray(v)){ $('myMsg').textContent='Il testo non è valido.'; return; }
  const addC=cars.filter(x=>x&&typeof x.name==='string'&&x.C).map(x=>({name:x.name.slice(0,40),C:{...pickP(x.C),...(cerchioValido(x.C.cerchio)?{cerchio:x.C.cerchio}:{})},t:x.t||Date.now()}));
  { const nm=new Set(addC.map(x=>x.name)); writeCars(addC.concat(readCars().filter(x=>!nm.has(x.name)))); renderCars(); }
  const add=v.filter(x=>x&&typeof x.name==='string'&&x.P).map(x=>({name:x.name.slice(0,40),P:pickP(x.P),t:x.t||Date.now()}));
  const names=new Set(add.map(x=>x.name)), list=add.concat(readMine().filter(x=>!names.has(x.name)));
  writeMine(list); renderMine(); $('myMsg').textContent=`Importati ${add.length} assetti`+(addC.length?` e ${addC.length} auto.`:'.'); });
function toggleTel(){ const t=$('tel'), on=!t.classList.contains('mini'); t.classList.toggle('mini',on);
  $('telT').textContent=on?'+':'–'; $('telT').setAttribute('aria-label',on?'Espandi la telemetria':'Riduci la telemetria ai soli tempi'); layoutView(); saveLast(); }
$('telT').addEventListener('click',e=>{ toggleTel(); e.currentTarget.blur(); });
export function mapUI(){ document.querySelectorAll('#mapS button').forEach(b=>b.classList.toggle('on',+b.dataset.m===stato.mapSize)); }
$('nomiS').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; scegliTarghette(b.dataset.n); layoutView(); b.blur(); });      // i nomi sopra le auto (targhette.js)
$('hudS').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; scegliCruscotto(b.dataset.h); layoutView(); b.blur(); });      // l'aspetto delle scritte in pista (cruscotto.js)
$('mapS').addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return; stato.mapSize=+b.dataset.m; mapUI(); layoutView(); b.blur();});
export function hintUI(){ $('hint').classList.toggle('off',!$('showH').checked); }
$('showH').addEventListener('change',hintUI);
