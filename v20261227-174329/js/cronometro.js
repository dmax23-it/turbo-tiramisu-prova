import { conVirgola } from './cruscotto.js';
import { stato, ganci } from './stato.js';
import { N, PISTA } from './pista.js';

/* =====================================================================
   CRONOMETRO
   Il "progresso" è quanti metri di linea centrale hai percorso in avanti.
   Il giro vale solo se ne hai fatti quasi tutti: niente scorciatoie avanti-indietro sul traguardo.
   ===================================================================== */
export const lap={active:false,t0:0,prog:0,valid:true,splits:[],setup:1,mixed:false,rec:[]};      // in più, solo se serve, riavv = quante volte hai riavvolto in questo giro (riavvolgi.js)

/* fuori, rivisti: un bit per settore (1, 2, 4), acceso se lì sei uscito con quattro ruote o hai riavvolto. Servono all'archivio dei tempi (tempi.js) */
export const laps=[];

export let SECT;
/* di solito i tempi parziali dividono il giro in tre parti uguali; una pista può dire dove cadono (PISTA.settori = [metro, metro]).
   Se ha anche nomeSettore, il secondo settore ha un nome e il suo tempo si legge da solo: in «Salti e curvone» è il curvone, dall'ingresso all'uscita */
export function ricalcolaSettori(){ SECT=PISTA.settori?[...PISTA.settori]:[Math.round(N/3),Math.round(2*N/3)]; }
/* sotto il secondo non è un passaggio vero (auto spostata a mano, riavvolgimento): niente tempo, così non compare mai «0,0 s» */
export const tempoSettore=()=>{ const t=lap.splits.length>=2?lap.splits[1]-lap.splits[0]:null; return t>1?t:null; };
ricalcolaSettori();
export function lapProgress(prev,now){
  let dlt=now-prev;
  const wrappedFwd=dlt<-N/2, wrappedBack=dlt>N/2;
  if(wrappedFwd) dlt+=N; if(wrappedBack) dlt-=N;
  lap.prog+=dlt;
  if(wrappedFwd){ // passaggio sul traguardo in avanti
    if(lap.active && lap.prog>=N*0.92) finishLap();
    startLap(now);
    return;
  }
  if(lap.active) for(let k=0;k<2;k++){
    if(lap.splits.length===k && lap.prog>=SECT[k]){ lap.splits.push(stato.simT-lap.t0); showSplit(k); }
  }
}
function startLap(now){ Object.assign(lap,{active:true,t0:stato.simT,prog:now,valid:true,splits:[],setup:stato.setupN,mixed:false,rec:[],fuori:0,rivisti:0}); delete lap.riavv; }
function finishLap(){
  const time=stato.simT-lap.t0;
  if(stato.gara) return flash(fmt(time),'#eceae4');
  const rec={n:laps.length+1,time,valid:lap.valid,setup:lap.setup,mixed:lap.mixed,riavv:lap.riavv||0};
  const isBest=lap.valid && (!stato.best || time<stato.best.time);
  if(isBest) stato.best={time,splits:[...lap.splits],ghost:lap.rec};
  laps.unshift(rec); if(laps.length>40) laps.pop();
  ganci.giroChiuso(rec,lap); ganci.giroFinito();
  flash(!lap.valid?'Giro non valido':isBest?'Giro migliore '+fmt(time):fmt(time), !lap.valid?'#ff5a3c':isBest?'#6be38b':'#eceae4');
}
function showSplit(k){
  const ts=k===1&&PISTA.nomeSettore&&!stato.gara?tempoSettore():null; if(ts!=null) return flash(PISTA.nomeSettore+' '+ts.toFixed(1).replace('.',',')+' s','#ffd400');
  if(!stato.best||!lap.valid||stato.gara) return;
  const dd=lap.splits[k]-stato.best.splits[k];
  flash(`S${k+1} ${dd<0?'−':'+'}${Math.abs(dd).toFixed(2)}`, dd<0?'#6be38b':'#ff5a3c');
}
export const fmt=t=>{const m=Math.floor(t/60), s=t-m*60; return m+':'+(s<10?'0':'')+s.toFixed(2);};
let msgTimer=0;
export function flash(text,col){const el=document.getElementById('msg'); el.textContent=conVirgola(text); el.style.color=col; el.style.opacity=1; clearTimeout(msgTimer); msgTimer=setTimeout(()=>el.style.opacity=0,1600);}
