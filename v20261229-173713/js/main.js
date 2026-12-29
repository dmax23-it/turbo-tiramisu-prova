import { stato, G3, $, ganci } from './stato.js';
import { P, DEF, DT, GOMME, mettiGomma } from './parametri.js';
import { HALF, CL, N, TAN, RL_W, RL, terrainAt } from './pista.js';
import { JMP, Hm, Hall } from './terreno.js';
import { lap, laps } from './cronometro.js';
import { motore, tras, coppiaA, giriA, velA, spintaA, marciaPer, mettiPotenza } from './motore.js';
import { sterzoTasti, sterzoLevetta, TASTI, LEVETTA } from './tasti.js';
import './sposta.js';
import { sterzoPieno, car, tel, input, kb, tch, pad, aidT, step, EV, skids } from './fisica.js';
import './fisica3d.js';      // il motore fisico 3D si registra in stato.passo3d (cursore «Motore fisico»)
import { VPROF, speedState, linea, aggiornaLinea, livelliLinea } from './assistenza.js';
import { gara, GARA, inGara, passoGara, avviaGara, fermaGara, rimetti, distacco, luciAccese } from './gara.js';
import { PILOTI } from './piloti.js';
import { URTO } from './urti.js';
import { updateGear, AE, AU, suonoNastro, audioToggle, audLabel, audioUpdate, inviaAudio, vibStato, VIB } from './audio.js';
import { size, cam, updateCam, toS, BOARDS, SPARKS, PUFF, FUMO, SEGNI, updateFumo, drawOverlay, zoomV, draw, addSkids, tracceRivali, scintilleUrto, updateSparks, showL } from './vista2d.js';
import { init3D, draw3D, LUCE } from './vista3d.js';
import { loadLast } from './salvataggi.js';
import { serieUI, teleUI, tastiUI, showTel, renderLaps, readPad, resetCar, montaPista, cambiaPista, syncUI, markPreset, engUI, scoppiUI, viewUI, ruoteUI, renderCars, renderMine, mapUI, hintUI, vibUI, fumoUI, luceUI, ventoUI, lineaUI, riavUI, attesaUI } from './interfaccia.js';
import { garageTest } from './menuauto.js';
import { fotografa, riavvolgi, quanteFoto, RIAVV, avviaNastro, passoNastro } from './riavvolgi.js';
import { garaUI, garaHUD } from './garaui.js';
import { leggiStart, schermoUI, sezUI, giraTelefono } from './schermo.js';
import { aggiornaContagiri } from './contagiri.js';
import { campiona, riprendi, registra, avvia as avviaRec, ferma as fermaRec, segna } from './registratore.js';
import { inciampo, liscio, inciampi, RETE } from './rete.js';
import { scegliCruscotto } from './cruscotto.js';
import { scegliTarghette } from './targhette.js';
import { misure, qual, controllaQualita, scegliQualita, misura, gpuInizio, gpuFine } from './prestazioni.js';
import { registraPosa, aggiornaReplay, padReplay, apriReplay, chiudiReplay, replayTest } from './replay.js';

/* =====================================================================
   CICLO DI GIOCO: fisica a passo fisso, disegno a ogni fotogramma
   Questo file sta in cima: importa tutti gli altri, nessuno lo importa. Ciclo, avvio e porta dei test (window.__sim).
   ===================================================================== */
let telT=0;
let last=performance.now(), acc=0, recT=0;
const ramp={gas:0,brake:0}; let last0=performance.now();
/* Il fotogramma vero è giro(). Qui sopra c'è solo la rete (rete.js): se giro() inciampa, l'errore si segna e si chiede lo stesso il fotogramma dopo,
   ripartendo da adesso senza recuperare il tempo perso. Se inciampa di continuo ci si ferma, e «Riprova» riparte da qui */
function frame(now){
  try{ giro(now); liscio(); }
  catch(e){ last=last0=frame.prev=now; acc=0; if(inciampo(e,()=>{ last=last0=frame.prev=performance.now(); requestAnimationFrame(frame); })) return; }
  requestAnimationFrame(frame);
}
function giro(now){
  if(stato.menu){ last=last0=frame.prev=now; return; }      // garage aperto: il banco resta fermo dov'era, senza recuperare il tempo passato
  const t0=performance.now();                            // i tempi t0…t4 servono al contatore prestazioni (tasto P)
  acc+=Math.min(0.1,(now-last)/1000); last=now; if(window.__freeze) acc=0;   // __freeze: solo per i test (fotografa un istante)
  if(stato.attesa!==null&&stato.attesa!==gara.id) stato.attesa=null;      // la gara è cominciata o finita mentre aspettavi: l'attesa del riavvolgimento non vale più
  const fermo=stato.pausa||!!stato.intoppo||stato.attesa!==null||!!stato.replay;           // in pausa, senza scheda video, fermo dopo un riavvolgimento in attesa di X, o mentre guardi il replay
  if(fermo) acc=0;
  /* la moviola del riavvolgimento: a ogni fotogramma rimette una foto un po' più vecchia. Va col tempo vero, non con la fisica (che è ferma) */
  const vero=Math.min(0.1,(now-(frame.prev||now))/1000);
  if(stato.nastro) passoNastro(vero);
  suonoNastro(stato.nastro?stato.nastro.v||0:-1,RIAVV.suono);      // fruscio e fischio del nastro (audio.js); -1 = fermo
  attesaUI();
  readPad(); leggiStart(); padReplay();
  // tastiera e tasti touch sono tutto-o-niente: gas e freno salgono in ~0,3 s (al rilascio tornano a zero subito)
  const fdt0=Math.min(0.1,(now-last0)/1000); last0=now;
  for(const k of ['gas','brake']){ const on=Math.max(kb[k],tch[k]); ramp[k]=on?Math.min(1,ramp[k]+fdt0/0.3):0; }
  for(const k in input) input[k]=Math.max(kb[k],tch[k],pad[k]);
  const leva=sterzoTasti(Math.max(kb.left,tch.left)-Math.max(kb.right,tch.right),fdt0,car), lp=sterzoLevetta(pad.left-pad.right,fdt0,car); input.left=Math.max(leva,0,lp); input.right=Math.max(-leva,0,-lp);      // coi tasti lo sterzo sale nel tempo, con la levetta ha un limite di fretta e di corsa (tasti.js)
  input.gas=Math.max(ramp.gas,pad.gas); input.brake=Math.max(ramp.brake,pad.brake);
  while(acc>=DT){
    if(inGara()) passoGara(DT); else step(DT); acc-=DT; campiona(); fotografa(); registraPosa();
    // registrazione del giro per il fantasma: posizione, direzione e distanza percorsa ogni 0,05 s
    if(stato.mode==='pista' && lap.active && stato.simT-lap.t0>=lap.rec.length*0.05) lap.rec.push([car.x,car.y,car.h,lap.prog]);
  }
  const t1=performance.now();
  const fdt=fermo?0:Math.min(0.1,(now-(frame.prev||now))/1000); frame.prev=now;
  /* TRA UN PASSO E L'ALTRO. La fisica va a passi di 1/240 s, lo schermo no: in un fotogramma capitano 3, 4 o 5 passi e l'auto sembrerebbe avanzare
     a strappi. Avanza quindi del tempo che manca (acc, meno di un passo) solo per disegnare; subito dopo il disegno torna dov'era: la fisica non se ne accorge */
  let t2=t1; const tutte=inGara()?gara.auto.map(A=>A.car):[car], ferme=gara.fase==='luci', vere=tutte.map(c=>[c.x,c.y,c.h,c.z,c.b3&&c.b3.p]);
  /* col motore 3D l'auto si disegna dal corpo rigido (b3.p), non da x e y: fino al 22 dicembre 2026 lui restava fermo all'ultimo passo e nei fotogrammi irregolari tremava (tests/tremolio.py) */
  if(!ferme) for(const c of tutte){ if(c.b3) c.b3.p=c.b3.p.map((q,i)=>q+c.b3.v[i]*acc); c.x+=c.vx*acc; c.y+=c.vy*acc; c.h+=c.r*acc; if(c.air) c.z+=c.vz*acc; }
  try{      // qualunque cosa succeda disegnando, le auto tornano dov'erano (finally): un errore di grafica non deve spostare la fisica
  stato.ppm+=(stato.ppmBase*zoomV()-stato.ppm)*0.08;     // zoom fisso (scelto dal cursore), cambia solo in modo morbido
  updateCam(stato.nastro?vero:fdt);                     // durante la moviola la telecamera insegue l'auto che torna indietro
  if(stato.replay) aggiornaReplay(vero);                 // replay: posa e telecamera dell'istante che stai guardando (va col tempo vero)
  if(!fermo){ updateGear(fdt); audioUpdate(fdt); updateSparks(fdt); updateFumo(fdt); inviaAudio(); }
  if(stato.mode==='pista') aggiornaLinea(Math.hypot(car.vx,car.vy),stato.trackIdx,fdt,showL.checked);
  aggiornaContagiri(fdt);
  t2=performance.now();
  if(!fermo){ addSkids(); tracceRivali(fdt); }
  if(stato.view!=='2d' && G3.ok){ gpuInizio(); try{ draw3D(fdt); } finally{ gpuFine(); } if(!stato.replay) drawOverlay(); } else draw();
  riprendi(now);                                         // registratore: copia l'immagine appena disegnata
  } finally{ tutte.forEach((c,i)=>{ [c.x,c.y,c.h,c.z]=vere[i]; if(c.b3) c.b3.p=vere[i][4]; }); }
  const t3=performance.now();
  controllaQualita(now);
  if(now-telT>80){showTel(); garaHUD(); telT=now;}
  misura(now,t0,t1,t2,t3,performance.now());
}

{ const suono=ganci.urto; ganci.urto=(v,x,y)=>{ suono(v); scintilleUrto(v,x,y); }; }      // urto tra auto: lo sentono sia l'audio sia la vista
/* ---- avvio ---- */
const restored=loadLast();
if(stato.pista!=='originale') montaPista(stato.pista);   // l'ultima usata, prima di accendere il 3D
scegliCruscotto(stato.cruscotto); scegliTarghette(stato.targhette);
scegliQualita(stato.qualita);                            // prima del 3D: così nasce già della misura giusta
if(!init3D()){ stato.view='2d'; }
size(); resetCar(); syncUI(); audLabel(); viewUI(); ruoteUI(); garaUI(); engUI(); scoppiUI(); mapUI(); hintUI(); vibUI(); fumoUI(); teleUI(); tastiUI(); luceUI(); ventoUI(); schermoUI(); sezUI(); giraTelefono(true);
if($('tel').classList.contains('mini')) $('telT').textContent='+';
lineaUI(); riavUI(); stato.WARN_T=+$('warnS').value; $('warnO').textContent=stato.WARN_T.toFixed(1).replace('.',',')+' s'; $('zoomO').textContent=Math.round($('zoomS').value*100)+' %'; $('suspO').textContent='× '+String($('suspX').value).replace('.',','); $('wheelO').textContent='× '+$('wheelS').value.replace('.',','); $('audVolO').textContent=Math.round(AU.vol*100)+' %';
if(!restored) markPreset('Di serie'); else if(stato.mineOn) $('setupN').textContent=stato.mineOn;
renderMine(); renderCars(); renderLaps(); serieUI(); if(AU.want) audioToggle(true); requestAnimationFrame(frame);
window.__sim={TASTI,LEVETTA,registra,avviaRec,fermaRec,segna,inviaAudio,sterzoPieno,get HALF(){return HALF},gara,GARA,PILOTI,URTO,inGara,passoGara,avviaGara,fermaGara,rimetti,distacco,luciAccese,motore,tras,coppiaA,giriA,velA,spintaA,marciaPer,mettiPotenza,misure,qual,scegliQualita,controllaQualita,DEF,PUFF,FUMO,SEGNI,LUCE,updateFumo:dt=>updateFumo(dt),aggiornaContagiri,linea,livelliLinea,aggiornaLinea,G3,stato,skids,addSkids,setView:v=>{stato.view=v;viewUI();},get VPROF(){return VPROF},get RL(){return RL},RL_W,get JMP(){return JMP},Hm,Hall,cambiaPista,get pista(){return stato.pista},SPARKS,EV,vibStato,VIB,updateSparks:dt=>updateSparks(dt),audioFrame:dt=>{updateGear(dt);audioUpdate(dt);},updateCam:dt=>updateCam(dt),speedStateTest:(a,b,c)=>speedState(a,b,c),get trackIdx(){return stato.trackIdx},AE,GOMME,mettiGomma,AU,BOARDS,cam,toS:(x,y)=>toS(x,y),get HUD(){return stato.HUD},audioToggle,get gear(){return stato.gear},get rpm(){return stato.rpm},aidT,car,P,input,kb,tel,step,lap,laps,get best(){return stato.best},get CL(){return CL},get TAN(){return TAN},get N(){return N},terrainAt,setMode:m=>{stato.mode=m;resetCar();syncUI();},get simT(){return stato.simT}}; // per i test

window.__sim.replay={apri:apriReplay,chiudi:chiudiReplay,registra:registraPosa,...replayTest};      // il replay (replay.js): per i test
window.__sim.inciampi=inciampi; window.__sim.RETE=RETE;      // la rete di sicurezza (rete.js): per i test
window.__sim.garage=garageTest;      // il garage (menuauto.js): per i test
window.__sim.riavvolgi=riavvolgi; window.__sim.fotografa=fotografa; window.__sim.quanteFoto=quanteFoto; window.__sim.RIAVV=RIAVV; window.__sim.avviaNastro=avviaNastro; window.__sim.passoNastro=passoNastro; window.__sim.pad=pad;      // il riavvolgimento: per i test
