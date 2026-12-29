import { stato, $, ganci } from './stato.js';
import { P, g, D2R, URTI, livello } from './parametri.js';
import { KERB, GRASS, GRAVEL, TERRA, GHIACCIO, ACQUA, PAVE, terrainAt, ASPH } from './pista.js';
import { tel, input, EV, aidT, car, TUA } from './fisica.js';
import { gara, inGara } from './gara.js';
import { tras, giriA } from './motore.js';
import { MIX, creaSintesi, creaRivali } from './sintesi.js';
import { SERIE, leggiSerie } from './campioni.js';

/* =====================================================================
   GIRI E MARCIA DA MOSTRARE E DA SUONARE. Li decide il cambio vero (motore.js, dentro la fisica); qui si aggiunge quello che la fisica
   non ha ancora: il motore che sale da solo quando le ruote sono in aria o pattinano
   ===================================================================== */
/* GIRI E MARCIA da mostrare e suonare: sono quelli veri della fisica (motore.js), anche quando le ruote pattinano o sono in aria.
   Il LIMITATORE è la centralina che toglie la scintilla oltre i giri massimi: il motore cala un attimo, la scintilla torna, risale, la ritoglie...
   13 volte al secondo (cursore "Limitatore: tagli al secondo"). La benzina non bruciata scoppia nello scarico: pa pa pa pa. */
let tuAperto=false, tuPrima=0;
export function updateGear(dt){
  AE.lim=input.gas>0.05&&tras.giri>P.rpmMax-60?1:0;
  const m=(tel.vx||0)<-0.5&&input.gas<0.05?-1:tras.m;   // a gas aperto è in prima anche se sta ancora scivolando all'indietro
  if(m!==stato.gear){ if(m>0&&stato.gear>0) AE.shift=Math.max(0.05,P.cambT); stato.gear=m; }     // cambiata: gas tagliato per un attimo
  const target=m<0?Math.max(900,giriA(tel.vx,1)):tras.sta?tras.giri:Math.max(900+input.gas*600,tras.giri);      // in partenza i giri sono quelli veri del motore a vuoto
  /* SOFFIO: chiudi il gas (o cambi marcia) a turbo carico, l'aria in pressione trova la farfalla chiusa e scappa dalla valvola. Forte quanta pressione c'era */
  const aperto=input.gas>0.2&&tras.cambia<=0; if(tuAperto&&!aperto&&P.turbo&&tuPrima>0.12) AE.sfiato=Math.max(AE.sfiato,tuPrima); tuAperto=aperto; tuPrima=P.turbo?tras.p:0;
  AE.tuP=tuPrima; AE.tuBar=P.tuQ/(1-P.tuQ); AE.tuFis=P.tuFis; AE.tuHz=P.tuHz; AE.tuSpo=P.tuSpo; AE.tuAr=P.tuAr; AE.tuPa=P.tuPa; AE.tuMe=P.tuMe; AE.tuNo=P.tuNo; AE.tuInt=P.tuInt; AE.tuTon=P.tuTon; AE.tuPie=P.tuPie; AE.tuSof=P.tuSof; AE.tuNota=P.tuNota; AE.tuDur=P.tuDur; AE.tuSfa=P.tuSfa; AE.tuSfaHz=P.tuSfaHz; AE.scQ=P.scQ; AE.scCor=P.scCor; AE.scRaf=P.scRaf; AE.scOgni=P.scOgni; AE.scF=P.scF; AE.scSec=P.scSec; AE.scRit=P.scRit;
  stato.rpm+=(target-stato.rpm)*Math.min(1,dt*20);                      // l'ago ha un filo di inerzia
}

/* =====================================================================
   AUDIO. Tutto sintetizzato nella pagina, tranne due motori a scelta: «Registrato» (snd/engine_*.wav) e «A campioni» (serie create nell'officina)
   Il motore non è un oscillatore: è una sequenza di SCOPPI, uno per ogni cilindro che si accende.
   - 4 cilindri, 4 tempi: 2 scoppi per giro → a 6000 giri sono 200 scoppi al secondo
   - ogni scoppio è un colpo di pressione che fa "suonare" lo scarico alle sue frequenze di risonanza
     (fisse, non dipendono dai giri): è quello che dà il timbro
   - piccole irregolarità da scoppio a scoppio e da cilindro a cilindro: senza, suona come un citofono
   - col gas aperto scoppi forti e aspirazione che soffia; in rilascio scoppi deboli e qualche scoppiettio
   Il suono è calcolato campione per campione in sintesi.js, su un filo a parte, con i valori di AE aggiornati dal gioco.
   ===================================================================== */
export const AE={gomme:0,gommeV:1,tuP:0,tuBar:0.82,tuFis:1,tuHz:1300,tuSpo:0.5,tuAr:1,tuPa:0.6,tuMe:0.6,tuNo:0.25,tuInt:0,tuTon:1,tuPie:1,tuSof:1,tuNota:1,tuDur:0.11,tuSfa:0,tuSfaHz:24,sfiato:0,crepa:0,crepeV:1,stridioDa:0.2,stridioGrad:1.5,scoppiV:1,scoppiQ:1,scQ:1,scF:1,scSec:0.5,scRit:0,scCor:0,scRaf:5,scOgni:1,alQ:0,alF:1,alSec:0.7,limHz:13,engine:'phys',cyl:4,pipe:128,rpm:900,gas:0,shift:0,fuori:0,sl:0,slCupo:0,slForte:1,slNota:1,ron:0,ronG:0,lim:0,wind:0,roll:0,rollTone:0.02,kerbRate:0,wall:0,loose:0,bump:0,hit:0,scrape:0,mCyl:4,mPipe:128,recFail:false};   // bump e hit = LIVELLO del colpo (1–5 e 1–3), 0 = niente
export const AU={ctx:null,on:false,want:true,vol:0.9,vento:0,rivali:0.8,doppler:1,rec:null,model:null,serie:null,scelta:'quattro',campNota:''};   // serie = quella caricata, scelta = quale voglio (o 'mio': file aperto a mano)
export function buildModel(){ AE.mCyl=AE.cyl; AE.mPipe=AE.pipe; }                // la sintesi se ne accorge e ricostruisce i tubi

/* ---- motore REGISTRATO: 6 loop veri (OpenGameArt, CC0), sfumati tra loro e accelerati o rallentati coi giri ----
   Ogni loop ha una sua frequenza di base (misurata: 43, 60, 65, 70, 73, 77 Hz).
   Dai giri ricavo la frequenza che voglio sentire, scelgo i due loop più vicini, li porto entrambi
   a quella frequenza (playbackRate) e li mescolo: così il passaggio da un loop all'altro non si sente. */
const REC_F0=[43.2,59.8,65.1,69.8,72.7,76.7];
const REC_RPM=[900,2100,3200,4300,5400,6500];   // giri a cui assegno ciascun loop
async function loadRec(c){
  try{
    const bufs=await Promise.all(REC_F0.map((_,i)=>fetch('snd/engine_'+i+'.wav').then(r=>{if(!r.ok) throw 0; return r.arrayBuffer();}).then(b=>c.decodeAudioData(b))));
    const lp=c.createBiquadFilter(); lp.type='lowpass'; lp.Q.value=0.8; lp.frequency.value=2000;
    const eg=c.createGain(); eg.gain.value=0; lp.connect(eg).connect(AU.bus);
    AU.rec=bufs.map(buf=>{const s=c.createBufferSource(); s.buffer=buf; s.loop=true; const g=c.createGain(); g.gain.value=0; s.connect(g).connect(lp); s.start(); return {s,g};});
    AU.recLP=lp; AU.recG=eg; recLabel();
  }catch(_){ AU.rec=null; AU.recFail=AE.recFail=true; recLabel(); }
}
function recUpdate(){
  const c=AU.ctx; if(!c||!AU.rec) return;
  const now=c.currentTime, use=AE.engine==='rec';
  // ogni loop "copre" una fascia di giri: a quei giri suona alla sua velocità naturale (playbackRate 1)
  const r=Math.max(700,stato.rpm);
  let i=0; while(i<REC_RPM.length-2 && r>REC_RPM[i+1]) i++;
  const x=Math.max(0,Math.min(1.6,(r-REC_RPM[i])/(REC_RPM[i+1]-REC_RPM[i])));
  // frequenza voluta: interpolata tra le frequenze dei due loop vicini (oltre l'ultimo continua a salire)
  const f=REC_F0[i]+(REC_F0[i+1]-REC_F0[i])*x;
  AU.rec.forEach((r,k)=>{
    const xx=Math.min(1,x), w = k===i?Math.cos(xx*Math.PI/2) : k===i+1?Math.sin(xx*Math.PI/2) : 0;   // dissolvenza a potenza costante
    r.g.gain.setTargetAtTime(use?w:0,now,0.04);
    r.s.playbackRate.setTargetAtTime(f/REC_F0[k],now,0.03);
  });
  // carico: col gas il suono è pieno e brillante, in rilascio più cupo e basso
  const load=AE.shift>0||(AE.lim&&now*13%1<0.5)?0:input.gas;
  AU.recLP.frequency.setTargetAtTime(700+5200*load+stato.rpm*0.25,now,0.05);
  AU.recG.gain.setTargetAtTime(use?(0.46+0.54*load)*MIX.rec:0,now,0.05);
}
export function recLabel(){
  const el=document.getElementById('engNote'); if(!el) return;
  if(AE.engine!=='rec'){ el.textContent=AE.engine==='camp'?AU.campNota:''; return; }
  el.textContent=AU.recFail?'Non riesco a caricare i suoni registrati: uso il motore sintetico.':AU.rec?'':'Carico i suoni…';
}

/* ---- motore A CAMPIONI: le serie pesano ~4 MB l'una, quindi si scaricano solo quando le scegli. Finché non arrivano suona il motore fisico ---- */
let richiesta=0;
export function usaSerie(S){ AU.serie=S; AU.campNota=`Suona «${S.nome}».`; if(AU.filo) AU.node.port.postMessage({serie:S}); recLabel(); }
export async function caricaSerie(quale){
  if(quale==='mio') return; const io=++richiesta; AU.scelta=quale; AU.campNota='Carico i campioni… intanto suona il motore fisico.'; recLabel();
  try{ const r=await fetch('snd/serie_'+quale+'.wav'); if(!r.ok) throw new Error('file non trovato'); const S=leggiSerie(await r.arrayBuffer()); S.nome=SERIE.find(s=>s[0]===quale)[1]; if(io===richiesta) usaSerie(S); }
  catch(e){ if(io!==richiesta) return; AU.campNota='Non riesco a caricare i campioni ('+e.message+').'+(AU.serie?' Resta «'+AU.serie.nome+'».':' Suona il motore fisico.'); recLabel(); }
}
export async function apriSerie(file){ const io=++richiesta;
  try{ const S=leggiSerie(await file.arrayBuffer()); if(io===richiesta){ AU.scelta='mio'; usaSerie(S); } }
  catch(e){ AU.campNota='Non posso usare «'+file.name+'»: '+e.message+'.'; recLabel(); } }
export { SERIE };

/* ---- MOTORI DEGLI AVVERSARI: si caricano alla prima gara (1,8 MB in tutto), poi per le tre auto più vicine calcolo tre cose che dipendono da dove è rispetto a te:
   FORZA: cala con la distanza, a 8 m è circa metà, a 90 m zero.   LATO: quello dello schermo, a sinistra se la vedi a sinistra (la telecamera non gira).
   DOPPLER: chi si avvicina comprime le onde e suona più acuto, chi si allontana più grave. A 100 km/h di differenza il tono cambia dell'8%: il "niiiaaao" di chi ti passa. Cursore a 1 = vero ---- */
let rivCarica=false;
async function caricaRivali(){ if(rivCarica) return; rivCarica=true;
  try{ const S=await Promise.all(['quattro','sei'].map(n=>fetch('snd/rivali_'+n+'.wav').then(r=>{ if(!r.ok) throw 0; return r.arrayBuffer(); }).then(leggiSerie)));
    AU.rivSerie=S; if(AU.riv&&AU.filo) AU.riv.port.postMessage({serie:S}); }catch(_){ rivCarica=false; AU.rivKO=(AU.rivKO||0)+1; } }
export function rivaliVicini(){ if(!inGara()||!AU.rivali) return [];
  const L=[]; gara.auto.forEach((A,id)=>{ if(A===TUA) return; const c=A.car, dx=c.x-car.x, dy=c.y-car.y, d=Math.hypot(dx,dy); if(d<90) L.push({A,id,dx,dy,d}); });
  return L.sort((p,q)=>p.d-q.d).slice(0,3).map(({A,id,dx,dy,d},k)=>{ const c=A.car, vic=d>1?((car.vx-c.vx)*dx+(car.vy-c.vy)*dy)/d:0;      // m/s con cui la distanza si accorcia
    const forza=AU.rivali*(1-d/90)/(1+(d/8)**1.4)*(k===2?.6:1), lato=Math.max(-.8,Math.min(.8,dx/18)), ang=(lato+1)*Math.PI/4;      // mai tutto in un orecchio solo
    const M=A.mot.tras, tono=1+Math.max(-.35,Math.min(.35,vic/343*AU.doppler)), gas=M.cambia>0||A.P.rpmMax-60<M.giri&&gara.t*13%1<.5?0:A.input.gas;
    return {id,tipo:id,giri:Math.max(900,M.giri)*tono*(1+((id*37)%7-3)*.012),gas,sx:forza*Math.cos(ang),dx:forza*Math.sin(ang),aria:1/(1+d/14)}; }); }
function audioInit(){
  if(AU.ctx) return true;
  const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return false;
  /* sempre 48000 campioni al secondo: i filtri qui sotto sono tarati su quel passo. Le cuffie Bluetooth col microfono aperto ne usano 24000,
     e senza questa riga lo stesso gioco suonava diverso (stridio 4 volte più basso). Alla conversione pensa il browser */
  let c; try{ c=new AC({sampleRate:48000}); }catch(_){ c=new AC(); } AU.ctx=c; const sr=c.sampleRate;
  buildModel();
  const bus=c.createGain();   // punto d'incontro di sintesi e motore registrato. Niente compressore: abbasserebbe tutto a ogni colpo
  /* gioco: i suoni della corsa, che tacciono mentre sei fermo dopo un riavvolgimento. Il suono della moviola entra dopo, nel master, e si sente lo stesso */
  const gioco=c.createGain();
  const master=c.createGain(); master.gain.value=0;
  const an=c.createAnalyser(); an.fftSize=2048;
  bus.connect(gioco).connect(master).connect(c.destination); master.connect(an);
  Object.assign(AU,{master,an,bus,gioco});
  /* sintesi sulla pagina: la usano i test (calcolano il suono a comando) e i browser troppo vecchi per il filo a parte */
  let qui=null, quiS=null; const blocco=ev=>{ const t0=performance.now(); qui=qui||creaSintesi(sr); if(AU.serie!==quiS) qui.serie(quiS=AU.serie); qui(ev.outputBuffer.getChannelData(0),AE); AU.ms=(AU.ms||0)+performance.now()-t0; };
  const ripiego=()=>{ AU.node=c.createScriptProcessor(2048,0,1); AU.node.onaudioprocess=blocco; AU.node.connect(bus); AU.riv=c.createScriptProcessor(2048,0,2); AU.riv.onaudioprocess=bloccoRiv; AU.riv.connect(bus); };
  const rivQui=creaRivali(sr); let rivS=null; const bloccoRiv=ev=>{ if(AU.rivSerie&&AU.rivSerie!==rivS) rivQui.serie(rivS=AU.rivSerie); rivQui(ev.outputBuffer.getChannelData(0),ev.outputBuffer.getChannelData(1),AU.rivAuto||[]); };
  AU.pronto=c.audioWorklet?c.audioWorklet.addModule(new URL('./sintesi.js',import.meta.url)).then(()=>{
    AU.node=new AudioWorkletNode(c,'motore',{numberOfInputs:0,outputChannelCount:[1]}); AU.filo=true; coda.n=coda.attesa=0; AU.node.port.onmessage=e=>{ if(e.data===coda.attesa){ coda.attesa=0; misuraRitardo(performance.now()-coda.da); } }; AU.node.onaudioprocess=blocco; AU.node.connect(bus);
    AU.riv=new AudioWorkletNode(c,'rivali',{numberOfInputs:0,outputChannelCount:[2]}); AU.riv.onaudioprocess=bloccoRiv; AU.riv.connect(bus); if(AU.rivSerie) AU.riv.port.postMessage({serie:AU.rivSerie}); if(AU.serie) AU.node.port.postMessage({serie:AU.serie}); }).catch(ripiego):Promise.resolve(ripiego());
  loadRec(c);
  return true;
}
/* a ogni fotogramma spedisco i valori al filo dell'audio. Gli eventi partono una volta sola. Ad audio fermo non spedisco: si accumulerebbero */
let rivMuti=true;
/* LA CODA NON DEVE CRESCERE. Prima si spediva a ogni fotogramma, senza guardare: se il telefono non tiene il passo i messaggi si accumulano e senti il motore di qualche
   istante fa, sempre più indietro (iPhone, Lorenzo, 22 dicembre 2026). Ora in viaggio ce n'è uno solo: finché non torna la ricevuta si salta, e il prossimo porta i valori freschi.
   I colpi (muro, buche) aspettano nella pagina e partono con quello. Dopo 0,3 s senza ricevuta si rispedisce, per non restare muti */
const coda={n:0,attesa:0,da:0};
/* per il riquadro Prestazioni: viaggio = dal gioco al suono (ms, il peggiore degli ultimi istanti); casse = dal suono all'orecchio, adesso e all'inizio */
export const RITARDO={viaggio:0,saltati:0,casse:0,casse0:0,coda:0,rifatti:0};
function misuraRitardo(ms){ RITARDO.viaggio=Math.max(ms,RITARDO.viaggio*0.98); if(coda.n%30) return;
  const c=AU.ctx; let l=c.outputLatency||0; if(!l&&c.getOutputTimestamp){ const t=c.getOutputTimestamp(); if(t.performanceTime>0) l=c.currentTime-t.contextTime-(performance.now()-t.performanceTime)/1000; }
  if(l>0&&l<5){ RITARDO.casse=l*1000; if(!RITARDO.casse0&&coda.n>120) RITARDO.casse0=l*1000; } }
/* L'OROLOGIO DEL SUONO NON DEVE SCAPPARE AVANTI. currentTime conta il suono già calcolato: se corre più dell'orologio vero, la differenza è suono in coda, cioè ritardo. Può capitare ancora tornando da una telefonata
   o da un'altra app. Oltre 0,15 s per mezzo secondo si butta il motore audio e se ne fa uno nuovo (al massimo uno ogni 10 s). «base» è lo scarto più basso visto; sale di mezzo millesimo al secondo perché i due orologi non vanno mai identici */
const orologio={ctx:null,base:0,prima:0,male:0,rifatto:-1e5};
function guardaOrologio(){ const c=AU.ctx, o=performance.now(), k=orologio; if(!AU.on||c.state!=='running') return; const s=c.currentTime-o/1000;
  if(k.ctx!==c){ k.ctx=c; k.base=s; k.prima=o; k.male=0; } k.base=Math.min(s,k.base+(o-k.prima)*5e-7); k.prima=o; RITARDO.coda=(s-k.base)*1000;
  if(s-k.base<0.15){ k.male=0; return; } k.male=k.male||o; if(o-k.male>500&&o-k.rifatto>10000){ k.rifatto=o; RITARDO.rifatti++; rifaiAudio(); } }
function rifaiAudio(){ AU.want=false; audioToggle(true); }      /* da spento a acceso: audioToggle butta il vecchio e ne fa uno nuovo. Se l'iPhone vuole un tocco, ci pensa il primo che arriva */
export function inviaAudio(){ if(AU.ctx) guardaOrologio(); if(AU.ctx&&inGara()&&!(AU.rivKO>2)) caricaRivali(); AU.rivAuto=rivaliVicini();
  const ora=performance.now(); if(AU.filo&&coda.attesa&&ora-coda.da<300){ RITARDO.saltati++; return; }
  if(AU.filo&&AU.ctx.state==='running'&&!(rivMuti&&!AU.rivAuto.length)){ AU.riv.port.postMessage(AU.rivAuto); rivMuti=!AU.rivAuto.length; }
  if(!AU.filo||AU.ctx.state!=='running') return; coda.attesa=AE.n=++coda.n; coda.da=ora; AU.node.port.postMessage(AE); AE.wall=AE.gomme=AE.bump=AE.hit=AE.crepa=AE.sfiato=0; }
/* volume finale: zero se l'audio è spento o il gioco è in pausa. Scende in ~0,1 s, non di colpo: un taglio netto farebbe clic */
let dormi=0;
/* IPHONE IN SILENZIOSO (27 dicembre 2026, deciso da Lorenzo): il gioco resta muto, chi mette il silenzioso vuole silenzio. Ma chi l'ha dimenticato penserebbe che l'audio è rotto.
   Una pagina non può sapere se il silenzioso è inserito (Apple non lo dice): perciò l'avviso esce su ogni iPhone e iPad, le prime tre volte che il motore dovrebbe sentirsi, poi mai più. Non ferma niente e non si tocca */
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1, AVVISO_K='tt.silenzioso', AVVISO_MAX=3, AVVISO_MS=6000;      // gli iPad si presentano come Mac, ma con lo schermo a tocco
let avvisato=!IOS, traPoco=0;
function avvisoSilenzioso(){ if(avvisato||!(AU.vol>0)) return; avvisato=true; let n=0; try{ n=+localStorage.getItem(AVVISO_K)||0; if(n>=AVVISO_MAX) return; localStorage.setItem(AVVISO_K,n+1); }catch(_){}
  const d=document.createElement('div'); d.id='silV'; d.setAttribute('role','status'); d.textContent='Non senti il motore? Togli il silenzioso'; document.body.append(d); setTimeout(()=>d.remove(),AVVISO_MS); }
/* USCITI DAL BROWSER E RIENTRATI (iPhone, Lorenzo, 29 dicembre 2026): il vecchio motore audio dice «running», il suo orologio cammina, ma non esce suono. Non c'è modo di accorgersene dai numeri:
   dopo ogni uscita se ne fa uno nuovo, quando la corsa riparte (il tocco su «Riprendi» dà anche il permesso) */
let uscito=false;
export function volumeGenerale(){ if(!AU.ctx) return;
  if(document.hidden) uscito=IOS;
  const acceso=AU.on&&!stato.pausa&&!document.hidden;
  const corsa=acceso&&stato.attesa===null&&!stato.replay&&!stato.intoppo;      /* fermo dopo un riavvolgimento o nel replay: la corsa tace come in pausa */
  if(uscito&&corsa){ uscito=false; rifaiAudio(); return; }
  clearTimeout(traPoco); if(corsa&&!avvisato) traPoco=setTimeout(avvisoSilenzioso,500);      /* mezzo secondo di motore vero: all'apertura il gioco finale parte e si ferma subito dietro al foglio «pronti» */
  const suona=corsa||(acceso&&!!stato.nastro);         /* …ma mentre il nastro gira si sente il suo fruscio */ clearTimeout(dormi);
  /* IN PAUSA IL MOTORE AUDIO RESTA SVEGLIO, MUTO (29 dicembre 2026). Prima lo si addormentava, e l'iPhone al risveglio calcolava di colpo il tempo perso: 884 ms di suono in coda, mai più smaltiti
     (misurato sul telefono di Lorenzo). Si addormenta solo ad audio spento o a pagina nascosta */
  if(AU.on&&!document.hidden) AU.ctx.resume().catch(()=>{}); else dormi=setTimeout(()=>AU.ctx.suspend().catch(()=>{}),500);
  AU.gioco.gain.setTargetAtTime(corsa?1:0,AU.ctx.currentTime,0.05);
  /* il cursore va al quadrato: l'orecchio sente il volume in decibel, non in ampiezza. Lineare, a metà corsa toglieva solo 6 dB e «metà volume»
     per l'orecchio arrivava al 32%; al quadrato metà corsa toglie 12 dB e la discesa si sente regolare (voce 53) */
  AU.master.gain.setTargetAtTime(suona?AU.vol*AU.vol:0,AU.ctx.currentTime,0.05); }

/* =====================================================================
   IL SUONO DELLA MOVIOLA: un nastro che si riavvolge
   Tre pezzi, tutti fatti qui col browser (niente file):
   - FRUSCIO: rumore bianco passato in un filtro a banda (lascia passare solo un intervallo di frequenze), come il nastro che striscia sulle testine
   - FISCHIO: un'onda a dente di sega filtrata, che sale di tono quando il nastro accelera e scende quando rallenta (da 160 a 1000 Hz),
     con un tremolio di 7 volte al secondo: il nastro non gira mai perfettamente tondo
   - TUNK finale: una nota bassa che scende da 120 a 55 Hz in un decimo di secondo, il meccanismo che si ferma
   v = velocità del nastro da 0 a 1 (riavvolgi.js), -1 = fermo. vol = cursore «Volume del nastro».
   Niente clic: ogni volume e ogni tono si muovono con setTargetAtTime (una curva morbida di qualche centesimo di secondo), mai di colpo
   ===================================================================== */
let NS=null;
export function suonoNastro(v,vol=1){
  const c=AU.ctx; if(!c||c.state!=='running') return;
  const t=c.currentTime;
  if(v<0){ if(NS&&NS.vivo){ NS.vivo=false; NS.g.gain.setTargetAtTime(0,t,0.03); tunk(vol); const n=NS; setTimeout(()=>{ try{ n.rum.stop(); n.osc.stop(); n.lfo.stop(); }catch(_){} if(NS===n) NS=null; },600); } return; }
  if(!NS||!NS.vivo){
    if(NS){ try{ NS.rum.stop(); NS.osc.stop(); NS.lfo.stop(); }catch(_){} }
    const sr=c.sampleRate, buf=c.createBuffer(1,sr,sr), d=buf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;   // un secondo di rumore, ripetuto
    const rum=c.createBufferSource(); rum.buffer=buf; rum.loop=true;
    const bp=c.createBiquadFilter(); bp.type='bandpass'; bp.Q.value=1.4; bp.frequency.value=900;
    const osc=c.createOscillator(); osc.type='sawtooth'; osc.frequency.value=160;
    const bo=c.createBiquadFilter(); bo.type='bandpass'; bo.Q.value=5; bo.frequency.value=400;
    const lfo=c.createOscillator(); lfo.frequency.value=7; const prof=c.createGain(); prof.gain.value=10; lfo.connect(prof).connect(osc.frequency);
    const gr=c.createGain(); gr.gain.value=0.55; const go=c.createGain(); go.gain.value=0.35;
    const g=c.createGain(); g.gain.value=0;
    rum.connect(bp).connect(gr).connect(g); osc.connect(bo).connect(go).connect(g); g.connect(AU.master);
    rum.start(); osc.start(); lfo.start();
    NS={rum,osc,lfo,bp,bo,g,vivo:true};
  }
  const f=160+840*v;
  NS.osc.frequency.setTargetAtTime(f,t,0.03); NS.bo.frequency.setTargetAtTime(f*2.5,t,0.03); NS.bp.frequency.setTargetAtTime(700+2600*v,t,0.03);
  NS.g.gain.setTargetAtTime(vol*(0.10+0.22*v),t,0.03);
}
function tunk(vol){ const c=AU.ctx, t=c.currentTime, o=c.createOscillator(), g=c.createGain();
  o.type='sine'; o.frequency.setValueAtTime(120,t); o.frequency.exponentialRampToValueAtTime(55,t+0.12);
  g.gain.setValueAtTime(0,t); g.gain.setTargetAtTime(0.22*vol,t,0.006); g.gain.setTargetAtTime(0,t+0.03,0.04);
  o.connect(g).connect(AU.master); o.start(t); o.stop(t+0.4); }
export async function audioToggle(force){
  const want=force??!AU.want, rifai=want&&!AU.want&&AU.ctx; AU.want=want;
  /* spento e riacceso a mano: si butta il motore audio e se ne fa uno nuovo, così un eventuale ritardo accumulato dal browser sparisce */
  if(rifai){ clearTimeout(dormi); const c=AU.ctx; AU.ctx=null; AU.filo=false; NS=null; rivMuti=true; RITARDO.casse=RITARDO.casse0=RITARDO.viaggio=0; try{ await c.close(); }catch(_){} }
  if(want){ if(!audioInit()){ $('audBtn').textContent='Audio non disponibile'; return; } try{ await AU.ctx.resume(); await AU.pronto; }catch(_){}
    AU.on=AU.want&&!!AU.ctx&&AU.ctx.state==='running'; }      /* AU.want di nuovo: il permesso può arrivare dopo, e intanto l'audio può essere stato spento */
  else AU.on=false;
  volumeGenerale();
  audLabel();
}
export function audLabel(){
  const b=$('audBtn'); if(!b) return;
  b.textContent=AU.on?'Audio acceso':AU.want?'Audio: parte al primo tocco o tasto':'Audio spento';
  b.classList.toggle('on',AU.on);
}
/* AUDIO ACCESO SUBITO (27 dicembre 2026, chiesto da Lorenzo). I browser non suonano finché la persona non fa qualcosa. Allora: main.js ci prova all'apertura (dove il browser lo permette suona da solo),
   poi si riprova al primo tocco, clic, tasto o pulsante del controller. Safari sull'iPhone conta il tocco solo quando il dito si ALZA (pointerup, touchend): col solo pointerdown il primo andava perso */
export function audioDalPad(){ const o=performance.now(); if(AU.want&&!AU.on&&o-padDa>500){ padDa=o; audioToggle(true); } }      // al massimo due tentativi al secondo
let padDa=-1e4;
for(const evn of ['pointerdown','pointerup','touchend','keydown']) addEventListener(evn,e=>{ if(e.target&&e.target.id==='audBtn'||e.code==='KeyM') return; if(AU.want&&!AU.on) audioToggle(true); },{capture:true});
let gommeT=-9, gommeV=0, botta=0; ganci.urto=v=>{ AE.wall=Math.max(AE.wall||0,Math.min(1,v/7)); botta=Math.max(botta,Math.min(1,v/6)); };      // lamiera contro lamiera: lo stesso tonfo della barriera, forte quanto l'urto
ganci.atterraggio=vrel=>{ AE.wall=Math.max(AE.wall||0,Math.min(0.5,-vrel/16)); };   // atterraggio: tonfo di gomme e molle. Il fondocorsa e il sottoscocca hanno il loro suono
let lastWall=-9, bumpT=-9, bumpL=0, hitT=-9, hitL=0, hitVisto=-9, crepaT=-9;
export function audioUpdate(dt){
  const t=tel; if(!t.out) return;
  const sp=Math.hypot(t.vx,t.vy);
  /* STRIDIO progressivo: lo decide "slit", quanto striscia ogni gomma (vedi slittamento() in fisica.js), lo stesso numero dei segni a terra.
     Metà del volume viene dalla gomma che striscia di più, metà dalla media pesata sul carico: una ruota scarica fa poco rumore.
     PIENO è lo stridio di una gomma che scivola davvero (0,85 = traverso pieno). Prima ci si arriva per gradi (Lorenzo, 23 dicembre 2026: «scricchiolano
     troppo presto e in maniera troppo uniforme»): una gomma sportiva che lavora fa un fruscio sordo, urla solo quando la maltratti.
     - "comincia a" (stridioDa): sotto questo strisciamento silenzio
     - "gradualità" (stridioGrad): 0 = subito pieno, 1 = cresce dritto, più alto = piano all'inizio e forte solo verso il traverso
     Con tutti e due a zero torna il suono di prima. slForte (0-1) dice alla sintesi quanto siamo vicini al suono pieno: da lì il timbro, da sordo ad acuto. */
  let peggio=0, wsum=0, num=0;
  /* sul ghiaccio la gomma non stride: niente gomma che si strappa. Le ruote sul ghiaccio contano come mute nella media, così con una sola ruota sull'asfalto non urla tutta l'auto. Vale anche col fondo «Ghiaccio» scelto dal menu */
  const gelo=o=>o.terr===GHIACCIO||P.surface<0.3; let suGelo=0;
  for(const o of t.out){ if(gelo(o)){ wsum+=o.Fz; suGelo+=0.25; continue; } if(o.terr>KERB&&o.terr!==PAVE) continue;
    const peso=Math.min(1,o.Fz/(P.mass*g*0.12));   // sotto metà del carico da ferma conta meno
    peggio=Math.max(peggio,o.slit*peso); num+=o.slit*o.Fz; wsum+=o.Fz; }
  const corre=Math.max(sp,...t.out.map(o=>o.Fz>1?Math.abs(o.sc):0));     // da ferma può stridere lo stesso: conta quanto corre il battistrada
  const striscia=wsum>0?0.5*peggio+0.5*num/wsum:0, da=Math.max(0,Math.min(0.8,AE.stridioDa+P.gDa))/* la gomma montata parte prima o dopo */, sale=Math.max(0,Math.min(1,(striscia-da)/(0.85-da)));
  const forte=striscia>da?sale**AE.stridioGrad:0;
  const sl=striscia**0.75*forte*Math.min(1,corre/8);
  const loose=t.out.filter(o=>o.terr===GRASS||o.terr===GRAVEL).length/4;
  const terra=t.out.filter(o=>o.terr===TERRA).length/4, raspa=Math.min(1,Math.hypot(t.vy,0)/6);   // sulla terra la gomma non stride: gratta, e di più se vai di traverso
  const acqua=t.out.filter(o=>o.terr===ACQUA).length/4, pave=t.out.filter(o=>o.terr===PAVE).length/4;
  const gravel=t.out.some(o=>o.terr===GRAVEL);
  const kerb=t.out.some(o=>o.terr===KERB);
  const urtoAuto=botta; botta=0; const wallHit=t.hitWall && stato.simT-lastWall>0.25; if(wallHit) lastWall=stato.simT;
  recUpdate();
  /* FUORI GIRI in scalata: il limitatore toglie la benzina, ma sono le ruote a trascinare il motore, e lui urla lo stesso. Il tono sale già coi giri; qui sale anche la voce, piena a +10 % */
  AE.fuori=P.camMan&&tras.cambia<=0?P.fuoriS*Math.max(0,Math.min(1,(stato.rpm/P.rpmMax-1)/.1)):0;
  AE.rpm=stato.rpm; AE.gas=input.gas; AE.shift=Math.max(0,AE.shift-dt);
  AE.sl=sl*P.gVol; AE.slNota=P.gNota;
  /* RONZIO DEI TASSELLI: ogni tassello che batte sull'asfalto è un colpetto; 20 per giro di ruota. Sulla terra e sull'erba affondano e non suonano. ronG = giri della ruota al secondo */
  { const duroA=t.out.filter(o=>o.Fz>1&&(o.terr===ASPH||o.terr===KERB)).length/4; AE.ronG=sp/(2*Math.PI*P.rRuota); AE.ron=P.surface<0.3?0:P.gRon*duroA*Math.min(1.2,sp/28)**1.3*(1+0.4*striscia); }
  AE.slForte=Math.sqrt(forte); AE.slCupo=Math.max(0,Math.min(1,(peggio-0.1)/0.75));   // più striscia, più il suono scende e si sporca
  AE.wind=Math.min(1,(sp/45)**2)*0.35*AU.vento;   // cursore "Vento": di serie a zero
  AE.roll=Math.min(1,sp/30)*(0.05*(1-0.8*suGelo)+loose*0.35+terra*(0.14+0.2*raspa)+acqua*0.45+pave*0.16); AE.rollTone=gravel?0.25:loose?0.05:terra?0.1:acqua?0.03:pave?0.12:0.02;
  AE.kerbRate=kerb&&sp>2?sp/2:0;                   // una striscia ogni 2 m
  if(EV.bump>0){ const n=livello(EV.bump,URTI.fondocorsa); if(stato.simT-bumpT>0.12||n>bumpL){ AE.bump=n; bumpT=stato.simT; bumpL=n; } EV.bump=0; }
  /* il pianale può rimbalzare più volte in un decimo di secondo: è una botta sola, si ripete solo se la seconda è più forte */
  const sotto=EV.floorP||[car.x,car.y], fondoS=stato.mode==='pista'?terrainAt(sotto[0],sotto[1]):ASPH, duro=fondoS===ASPH||fondoS===KERB||fondoS===PAVE;
  let urto=0; if(EV.hitT!==hitVisto){ hitVisto=EV.hitT; const n=livello(EV.hit,URTI.sottoscocca); if(stato.simT-hitT>0.2||n>hitL){ AE.hit=n; hitT=stato.simT; hitL=n; urto=n/3; if(!duro){ AE.wall=Math.max(AE.wall||0,0.25*n); AE.hit=0; } } }      // sull'erba e sulla terra il pianale fa un tonfo, non suona di ferro
  /* crepe e buche: un colpo per assale (a 160 km/h davanti e dietro distano 55 millesimi: "ta-tac") */
  let colpo=0; if(EV.crepa>0){ if(stato.simT-crepaT>0.03){ AE.crepa=colpo=Math.min(1,0.25+EV.crepa/5)*Math.min(1,sp/12); crepaT=stato.simT; } EV.crepa=0; }
  AE.scrape=EV.floor>0?Math.min(1,EV.floor/(P.mass*g*0.6))*Math.min(1,sp/12)*(duro?1:0):0; EV.floor=0;   // strisciata: forza sul pianale × velocità
  /* BARRIERA DI GOMME col motore 3D: conta quanto forte ci entri (velocità verso le gomme), non quanto vai forte: strisciarla a 150 non è uno schianto. Un colpo quando arrivi, un altro solo se
     ti stacchi e ritorni o se il secondo spigolo picchia più forte. Mentre strisci: sfregamento sordo */
  if(car.b3){ const v=EV.muro||0; EV.muro=0; if(v>0.7&&(stato.simT-gommeT>0.15||v>gommeV*1.4)){ AE.gomme=Math.min(1,v/14); gommeV=v; } if(t.hitWall){ gommeT=stato.simT; const f=Math.min(1,sp/20)*0.5; if(f>AE.roll){ AE.roll=f; AE.rollTone=0.035; } } }
  else if(wallHit) AE.wall=Math.min(1,sp/15);
  vibrazioni(t,sp,Math.min(1,sp/15)*(loose*0.6+(kerb?0.6:0))+(wallHit?1:0)+urtoAuto+urto+colpo*0.6);
}
/* VIBRAZIONE del controller (Chrome ed Edge; Safari la ignora). Due motorini: uno leggero (ronzio) e uno pesante (scossa).
   Quattro segnali che devi poter riconoscere senza guardare, ognuno col suo cursore:
   - vicino al limite: ronzio leggero che cresce fino al massimo grip e cala man mano che lo superi (cursori "a partire da" e "finisce a"). Il punto in cui ronza di più è il più veloce
   - ABS: ronzio acuto, forte e continuo. Il browser regola solo la FORZA dei motorini, non il ritmo: l'acuto si ottiene usando solo quello leggero,
     che di suo gira in fretta
   - ruote bloccate: brontolio cupo e continuo, solo motorino pesante. Così con le mani distingui "l'ABS sta salvando la frenata" da "stai strisciando"
   - fondo e botte: scossa del motorino pesante su cordoli, erba, ghiaia, barriere e sottoscocca
   ABS e blocco coprono il ronzio del limite: due messaggi insieme non si distinguono.
   Ogni comando dura 110 ms e va rinnovato. Quando non serve più, lo fermo esplicitamente invece di aspettare che scada. */
export const VIB={forza:0.6, soglia:0.85, oltre:2, limite:0.5, abs:0.9, blocco:0.8, fondo:1, grill:0.8, buche:1};
export const vibStato={tipo:'',weak:0,strong:0};    // cosa sta dicendo adesso (per i test)
/* BUCA A SCALINO: il colpo dura un fotogramma solo, e i motorini prendono un ordine ogni 90 ms: in curva, dove ronzano già per il limite, quasi sempre andava perso (Lorenzo, 27 dicembre 2026:
   «la botta sul controller non si sente»). Qui passa davanti a tutto, coi due motorini insieme, e per 150 ms nessun altro segnale la copre. Una seconda buca subito dopo picchia di nuovo */
let bucaFino=0, bucaDa=0;
function scossaBuca(sp){ const b=EV.buca; EV.buca=0; const ora=performance.now(); if(b>0&&VIB.buche&&ora-bucaDa>50){ const f=VIB.buche*Math.min(1,.45+b/8)*Math.min(1,sp/8), va=stato.padRef&&stato.padRef.vibrationActuator; bucaDa=ora;
    if(f>.04){ Object.assign(vibStato,{tipo:'buca',weak:f,strong:f}); if(va&&$('vib').checked&&VIB.forza){ bucaFino=ora+150; rumbleT=ora+60; vibra=va; const m=Math.min(1,f*VIB.forza*1.6); try{ va.playEffect('dual-rumble',{duration:150,weakMagnitude:m,strongMagnitude:m}).catch(()=>{}); }catch(_){} return true; } } }
  return ora<bucaFino; }
function vibrazioni(t,sp,scossa){
  if(scossaBuca(sp)) return;
  const W=P.mass*g, assale=(a,b)=>a.Fz+b.Fz>W*0.1?(a.limite*a.Fz+b.limite*b.Fz)/(a.Fz+b.Fz):0, o=t.out;     // un assale quasi scarico non conta
  const blocco=Math.max(...o.map(w=>w.blocco*Math.min(1,w.Fz/(W*0.12))))*Math.min(1,sp/5);
  const lim=Math.max(assale(o[0],o[1]),assale(o[2],o[3])), s=VIB.soglia;
  const vicino=sp<3||s>=1?0:lim<=1?(lim-s)/(1-s):1-(lim-1)/(VIB.oltre-1);                                                   // 1 = esattamente al massimo
  const ogni=90, dura=110;                            // ogni comando copre il successivo: nessun buco
  let weak=0, strong=scossa*VIB.fondo, tipo=strong>0.04?'fondo':'';
  if(blocco>0.3&&VIB.blocco){ tipo='blocco'; strong=Math.max(strong,blocco*VIB.blocco); }
  else if(stato.simT-aidT.abs<0.05&&(VIB.abs||VIB.grill)){ tipo='abs'; weak=VIB.abs;
    if(P.absR>0&&aidT.absF!==undefined){ impulsoAbs(weak); return; } absPrima=9; }
  else if(vicino>0&&VIB.limite){ weak=(0.25+0.75*vicino)*VIB.limite; if(!tipo) tipo='limite'; }
  Object.assign(vibStato,{tipo,weak,strong}); rumble(weak,strong,ogni,dura);
}
/* ABS REALISTICO: un colpetto per ogni impulso della pinza, non un ronzio continuo. Parte quando la fase della ruota davanti (aidT.absF, da 0 a 1) ricomincia e dura il 60 % del giro
   (almeno 45 ms: un motorino ci mette qualche centesimo a prendere giri; a 37 ms e col solo motorino leggero Lorenzo non sentiva niente, 24 dicembre 2026), poi silenzio.
   Il motorino pesante dà una spintarella (metà del leggero): da solo quello leggero gira troppo piano per battere un colpo.
   Se controller e browser sanno comandare i grilletti ("trigger-rumble") il colpo va in TUTTI E DUE: Chrome su Mac con gli Xbox li scambia (segnalato a maggio 2025), e in frenata il dito sul gas non c'è */
let absPrima=9;
export const sannoGrilletti=()=>{ const v=stato.padRef&&stato.padRef.vibrationActuator; return !!(v&&v.effects&&[...v.effects].includes('trigger-rumble')); };
function impulsoAbs(weak){
  Object.assign(vibStato,{tipo:'abs',weak,strong:weak*0.5}); const nuovo=aidT.absF<absPrima; absPrima=aidT.absF;
  const va=stato.padRef&&stato.padRef.vibrationActuator; if(!nuovo||!va||!$('vib').checked||!VIB.forza) return;
  const q={duration:Math.max(45,Math.round(600/P.absPul)),weakMagnitude:Math.min(1,weak)*VIB.forza,strongMagnitude:Math.min(1,weak)*VIB.forza*0.5}, g=VIB.grill&&sannoGrilletti(); if(!g&&!weak) return;
  vibra=va; rumbleT=performance.now();
  try{ va.playEffect(g?'trigger-rumble':'dual-rumble',g?{...q,leftTrigger:VIB.grill*VIB.forza,rightTrigger:VIB.grill*VIB.forza}:q).catch(()=>{}); }catch(_){}
}
/* PROVA DA FERMO (pulsante nel pannello): a tutta forza, un pezzo alla volta, e scrive cosa ha risposto il browser. Serve a capire se manca il controller, il browser o i nostri valori */
export async function provaVibrazione(dico){
  const va=stato.padRef&&stato.padRef.vibrationActuator, attesa=ms=>new Promise(r=>setTimeout(r,ms));
  if(!stato.padRef) return dico('Nessun controller: premi un suo tasto e riprova.'); if(!va||!va.playEffect) return dico('Il browser vede il controller ma non sa farlo vibrare.');
  const zitto={weakMagnitude:0,strongMagnitude:0,leftTrigger:0,rightTrigger:0}, note=[];
  const passo=async(nome,tipo,q,volte=1)=>{ dico('Adesso: '+nome); let r='?'; for(let i=0;i<volte;i++){ try{ r=await Promise.race([va.playEffect(tipo,{duration:volte>1?50:700,...zitto,...q}),attesa(1500).then(()=>'nessuna risposta')]); }catch(e){ r='rifiutato ('+(e.name||e)+')'; } if(volte>1) await attesa(35); } note.push(nome+': '+(r==='complete'?'ok':r)); await attesa(500); };
  await passo('impugnatura, motorino leggero','dual-rumble',{weakMagnitude:1}); await passo('impugnatura, motorino pesante','dual-rumble',{strongMagnitude:1});
  if(sannoGrilletti()){ await passo('grilletto sinistro','trigger-rumble',{leftTrigger:1}); await passo('grilletto destro','trigger-rumble',{rightTrigger:1}); await passo('ABS che pulsa','trigger-rumble',{weakMagnitude:1,strongMagnitude:.5,leftTrigger:1,rightTrigger:1},16); }
  else { note.push('grilletti: questo browser non li comanda'); await passo('ABS che pulsa','dual-rumble',{weakMagnitude:1,strongMagnitude:.5},16); }
  fermaVibrazione(va); dico('Finito. '+note.join(' · ')); }
let rumbleT=0, vibra=null;                          // vibra = il motorino in funzione, o null
/* STOP sicuro. Via Bluetooth un ordine ogni tanto si perde: se è proprio quello di fermarsi, i motorini restano accesi.
   Quindi mando "forza zero" tre volte in mezzo secondo; se nel frattempo riparte una vibrazione vera, gli altri stop saltano. */
function zero(va){ try{ va.playEffect('dual-rumble',{duration:50,weakMagnitude:0,strongMagnitude:0}).catch(()=>{}); }catch(_){} }
export function fermaVibrazione(va=vibra){ vibra=null; if(!va) return;
  zero(va); for(const ms of [150,500]) setTimeout(()=>{ if(!vibra) zero(va); },ms); }
function rumble(weak,strong,ogni,dura){
  const va=stato.padRef&&stato.padRef.vibrationActuator, ferma=weak<0.04&&strong<0.04;
  if(!va||!$('vib').checked||!VIB.forza||ferma){ if(performance.now()-rumbleT>90) fermaVibrazione(); return; }   // l'ultima scossa dura almeno 90 ms
  const now=performance.now(); if(now-rumbleT<ogni-4) return; rumbleT=now;   // 4 ms di tolleranza: i fotogrammi non cadono esatti
  vibra=va;
  try{ va.playEffect('dual-rumble',{duration:dura,weakMagnitude:Math.min(1,weak)*VIB.forza,strongMagnitude:Math.min(1,strong)*VIB.forza}).catch(()=>{}); }catch(_){}
}
/* pagina in secondo piano: il disegno si ferma da solo, l'audio no e resterebbe fisso sull'ultimo suono. Lo spengo qui */
document.addEventListener('visibilitychange',()=>{ volumeGenerale(); if(document.hidden) fermaVibrazione(); });
addEventListener('pagehide',()=>fermaVibrazione());
