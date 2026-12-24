import { stato, ganci } from './stato.js';
import { P } from './parametri.js';
import { car, tel, aidT, EV, TUA, memoriaPasso, rimettiPasso } from './fisica.js';
import { tras } from './motore.js';
import { lap, laps } from './cronometro.js';
import { linea } from './assistenza.js';
import { semeOra, rimettiSeme } from './piloti.js';
import { gara, inGara } from './gara.js';

/* =====================================================================
   RIAVVOLGIMENTO: il tasto che torna indietro di qualche secondo, nelle prove e in gara
   Come una telecamera di sorveglianza: ogni 1/60 di secondo si fa una FOTOGRAFIA di tutto quello che la fisica e la gara
   si portano da un passo all'altro, e si tengono le ultime. Premendo il tasto si rimette la fotografia di qualche secondo fa
   e si buttano quelle venute dopo: per il gioco è come se quei secondi non fossero mai esistiti.
   Poi tutto resta FERMO finché non premi A (riparti; X sulla tastiera) o riavvolgi ancora: scegli tu da dove ripartire, con calma.
   Nella foto:
   - la tua auto: posizione, velocità, sospensioni, cambio, ruote bloccate, cronometro e fantasma
   - in gara, anche ogni avversario (la sua auto e la sua TESTA: cosa ricorda di chi ha intorno, che mossa sta facendo, quanto sbaglia),
     la classifica, i giri, gli arrivi, il semaforo e il caso dei piloti. Così, se rifai la stessa cosa, gli avversari rifanno le stesse scelte.
   Perché una foto ogni 4 passi (60 al secondo) e non a ogni passo: 240 al secondo sarebbero il quadruplo del lavoro per una differenza
   di 12 millesimi su dove si riparte, che nessuno può sentire. In gara ogni 8 passi (30 al secondo): le auto sono otto e la foto costa
   quanto la fisica di tutte (misurato: da 22 a 46 ms per secondo di gara con 7 avversari); a 30 si dimezza, e si riparte al massimo 33 millesimi più in là.
   Non cambia la guida: finché non premi il tasto, legge e basta (prova: tests/riavvolgi.py, identico al bit).
   ===================================================================== */
export const RIAVV={secondi:3,suono:1};         // cursori: di quanti secondi torna indietro a ogni pressione (0 = spento); volume del suono del nastro (0-1)
const OGNI=4, OGNI_GARA=8, TIENI=10;            // una foto ogni 4 passi da 1/240 s (in gara ogni 8); si tengono gli ultimi 10 secondi
let foto=[], n=0, garaFoto=-1;

/* COPIA PROFONDA che non attraversa le cose da non copiare (tieni): le auto stesse (un pilota ricorda «chi ho davanti» come riferimento all'auto),
   i parametri, il carattere del pilota, i suoi profili di velocità (grandi e fissi per tutta la gara).
   memo: se due nomi puntano allo stesso oggetto (l'ultimo ricordo di un pilota è anche «dove sono adesso»), la copia resta una sola */
function copia(x,tieni,memo=new Map()){
  if(x===null||typeof x!=='object'||tieni.has(x)) return x;
  if(memo.has(x)) return memo.get(x);
  if(Array.isArray(x)){ const a=[]; memo.set(x,a); for(const v of x) a.push(copia(v,tieni,memo)); return a; }
  if(Object.getPrototypeOf(x)!==Object.prototype) return x;           // oggetti speciali (mappe, numeri compatti): non sono stato della corsa
  const o={}; memo.set(x,o); for(const k in x) o[k]=copia(x[k],tieni,memo); return o;
}
/* rimette i valori dentro l'oggetto che c'è già: gli altri moduli lo conoscono per indirizzo, non per nome.
   Toglie anche i campi nati dopo la foto (per esempio i dati di un salto cominciato più tardi) */
function dentro(dove,da){ for(const k in dove) if(!(k in da)) delete dove[k]; Object.assign(dove,da); }

/* AUTO IN GARA. Non si copiano: i parametri e la sagoma (fissi), il motore (solo la parte che cambia, il cambio),
   e i segni a terra che lascia (sono disegno, non corsa) */
const FUORI=new Set(['P','S','mot','tracce','tr']), PROPRI=['car','tel','input','aidT','EV'];      // PROPRI: oggetti che la fisica usa per indirizzo
const intoccabili=()=>{ const t=new Set([P,...gara.auto,...gara.piazzole]); for(const A of gara.auto){ t.add(A.P); t.add(A.S); if(A.testa){ t.add(A.testa.ca); t.add(A.testa.prof); } } return t; };
function fotoAuto(A,tieni,memo){ const o={}; for(const k in A) if(!FUORI.has(k)) o[k]=copia(A[k],tieni,memo); o.tras=copia(A===TUA?tras:A.mot.tras,tieni,memo); return o; }
function rimettiAuto(A,F,tieni,memo){
  for(const k in A) if(!FUORI.has(k)&&!(k in F)) delete A[k];
  for(const k in F){ if(k==='tras') continue; const v=copia(F[k],tieni,memo);
    if(PROPRI.includes(k)&&A[k]&&v) dentro(A[k],v); else A[k]=v; }
  dentro(A===TUA?tras:A.mot.tras,copia(F.tras,tieni,memo));
}

/* main.js, dopo ogni passo della fisica (o della gara) */
export function fotografa(){
  if(garaFoto!==gara.id){ foto=[]; garaFoto=gara.id; TUA.riavv=0; }      // una gara comincia o finisce: le foto di prima non valgono più, il conto dei riavvolgimenti riparte
  if(n++%(inGara()?OGNI_GARA:OGNI)) return;
  const F={t:stato.simT,car:copia(car,new Set()),tel:copia(tel,new Set()),aidT:{...aidT},EV:{...EV},tras:copia(tras,new Set()),passo:memoriaPasso(),
    lap:{...lap,splits:[...lap.splits],rec:lap.rec.length},giro:laps[0],best:stato.best,lapRec:lap.rec,trackIdx:stato.trackIdx,lastLand:stato.lastLand,staccata:stato.staccata,aria:stato.aria};
  if(inGara()){ const tieni=intoccabili(), memo=new Map(), G={};
    for(const k in gara) if(!['auto','piazzole','id'].includes(k)) G[k]=copia(gara[k],tieni,memo);
    F.gara=G; F.auto=gara.auto.map(A=>fotoAuto(A,tieni,memo)); F.seme=semeOra(); }
  foto.push(F);
  while(foto.length&&foto[0].t<stato.simT-TIENI) foto.shift();
}
/* Da chiamare quando l'auto viene messa altrove (riparti, cambio pista o auto): le foto di prima la riporterebbero dov'era */
export function dimentica(){ foto=[]; }

/* rimette la foto F così com'è, senza buttare niente: la usa anche la moviola, che passa per tante foto prima di quella giusta */
function rimetti(F){
  if(F.gara&&inGara()){ const tieni=intoccabili(), memo=new Map(), fase=gara.fase;
    /* prima gli avversari (e i campi della tua auto che sa solo la gara: giro, posizione, distacchi), poi la tua auto come fuori gara */
    gara.auto.forEach((A,k)=>{ if(A!==TUA) rimettiAuto(A,F.auto[k],tieni,memo); });
    const io=F.auto[gara.auto.indexOf(TUA)]; for(const k in io) if(!PROPRI.includes(k)&&!['tras','bloccata'].includes(k)) TUA[k]=copia(io[k],tieni,memo);
    dentro(TUA.input,copia(io.input,tieni,memo));      // nel gioco i comandi li riscrive subito il giocatore; serve quando guida un pilota al posto tuo (prove)
    for(const k in F.gara) gara[k]=copia(F.gara[k],tieni,memo);
    rimettiSeme(F.seme);
    if(gara.fase!==fase) ganci.gara();               // per esempio da «arrivato» di nuovo in corsa: interfaccia e 3D si rimettono in pari
  }
  dentro(car,copia(F.car,new Set())); dentro(tel,copia(F.tel,new Set())); Object.assign(aidT,F.aidT); Object.assign(EV,F.EV); dentro(tras,copia(F.tras,new Set())); rimettiPasso(F.passo);
  /* cronometro delle prove: il giro riprende da lì. Il fantasma si accorcia allo stesso punto. Il segno «riavvolto» lo mette chiudi() */
  const L=F.lap, giroDopo=laps[0]!==F.giro, segnato=Math.max(L.riavv||0,lap.riavv||0);
  /* se nei secondi annullati hai passato il traguardo, quel giro non è mai finito: si toglie dall'elenco e il record torna quello di prima.
     Senza, ripassando il traguardo lo stesso giro veniva contato due volte (registrazione 2026-12-18_135924: 48,41 e 48,42).
     Con la moviola succede al primo fotogramma che torna di là dal traguardo, e il tempo sparisce dall'elenco mentre lo guardi */
  if(giroDopo){ while(laps.length&&laps[0]!==F.giro) ganci.giroAnnullato(laps.shift()); stato.best=F.best; }
  /* il fantasma: se sei tornato nel giro di prima, quello che c'era allora è ancora nella foto */
  const fantasma=giroDopo?F.lapRec:lap.rec;
  Object.assign(lap,{...L,splits:[...L.splits],rec:fantasma.slice(0,L.rec)}); if(segnato) lap.riavv=segnato; else delete lap.riavv;
  if(giroDopo) ganci.giroFinito();                  // l'elenco dei tempi si rimette in pari
  stato.simT=F.t; stato.trackIdx=F.trackIdx; stato.lastLand=F.lastLand; stato.staccata=F.staccata; stato.aria=F.aria;
}
/* quale foto rimettere per tornare s secondi prima del momento t: l'ultima che non è più giovane di t−s (o la più vecchia che c'è) */
function scegli(t,s){ const meta=t-s; let i=foto.length-1; while(i>0&&foto[i].t>meta) i--; return i; }
/* la foto i diventa «adesso»: si buttano quelle dopo, il giro resta segnato come riavvolto (il tempo che hai rifatto non c'è) e tutto si ferma */
function chiudi(i,volte){
  const F=foto[i]; foto.length=i+1;                 // le foto dopo quel momento non sono più successe
  rimetti(F); lap.riavv=(lap.riavv||0)+1; lap.rivisti|=1<<lap.splits.length;
  stato.prevW=null;                                 // i segni a terra non devono unire il punto di adesso a quello di prima con una riga lunga
  linea.mira=-1; linea.a=0;                         // l'avviso di frenata si ricalcola da dove sei
  stato.attesa=gara.id;                             // fermo: riparte con A, o X sulla tastiera (interfaccia.js)
  if(inGara()) TUA.riavv=volte;                     // quante volte hai riavvolto in questa gara: la foto non lo deve rimettere indietro
}
/* Torna indietro di s secondi DI COLPO (o fino alla foto più vecchia che c'è). Restituisce di quanto è tornato davvero, 0 se non poteva.
   La usano i test; il tasto usa la moviola qui sotto, che arriva nello stesso identico punto */
export function riavvolgi(s=RIAVV.secondi){
  if(stato.nastro) finisciNastro();
  if(!(s>0)||foto.length<2) return 0;
  if(stato.attesa===null) serieDa=stato.simT;
  const i=scegli(stato.simT,s), fatto=stato.simT-foto[i].t; if(fatto<0.05) return 0;
  chiudi(i,(TUA.riavv||0)+1); return fatto;
}

/* =====================================================================
   LA MOVIOLA: si vede il nastro che torna indietro
   Invece di saltare, il gioco rimette le foto una dopo l'altra all'indietro, veloce: 3 secondi in 0,75 (4 volte più veloce del vero).
   La fisica intanto è ferma: si guarda e basta, come un videoregistratore. Parte piano, accelera e rallenta alla fine (come un nastro vero),
   così l'occhio capisce dove ti sta riportando. Alla fine rimette la foto giusta con chiudi(): lo stato è lo stesso del salto di colpo, al bit.
   Se premi ancora mentre gira, la meta si sposta più indietro e il nastro continua da dov'è.
   Nella foto non ci sono i segni a terra né il fumo: quelli restano come sono (sono disegno, non corsa)
   ===================================================================== */
export const VELOCITA_NASTRO=4;                   // quante volte più veloce del vero
const durata=s=>Math.min(1.4,Math.max(0.45,s/VELOCITA_NASTRO));     // mai troppo breve da non vedersi, mai così lunga da annoiare
/* comincia (o allunga) la moviola. Restituisce di quanti secondi in più torna indietro, 0 se non può */
export function avviaNastro(s=RIAVV.secondi){
  if(!(s>0)||foto.length<2) return 0;
  const N=stato.nastro, da=N?N.ora:stato.simT, i=scegli(N?foto[N.i].t:stato.simT,s);
  if(!N&&stato.attesa===null) serieDa=stato.simT;      // primo riavvolgimento di una fila: da qui si contano i secondi
  const fatto=(N?foto[N.i].t:stato.simT)-foto[i].t; if(fatto<0.05) return 0;
  stato.nastro={da,ora:da,i,el:0,dur:durata(da-foto[i].t),volte:N?N.volte:(TUA.riavv||0)+1,gid:gara.id};
  stato.attesa=gara.id;                             // tutto fermo da subito: la fisica non deve fare passi mentre il nastro gira
  return fatto;
}
/* di quanti secondi sei tornato indietro in questa fila di riavvolgimenti (per la scritta): si somma se premi più volte prima di ripartire */
let serieDa=0;
export const quantoIndietro=()=>Math.max(0,serieDa-stato.simT);
/* main.js, a ogni fotogramma mentre gira: dt = tempo vero passato. Restituisce true quando ha finito */
export function passoNastro(dt){
  const N=stato.nastro; if(!N) return true;
  if(N.gid!==gara.id){ stato.nastro=null; return true; }      // la gara è cambiata sotto: si lascia perdere
  N.el+=dt; const x=Math.min(1,N.el/N.dur), p=0.5-0.5*Math.cos(Math.PI*x);    // piano, veloce, piano
  N.v=Math.sin(Math.PI*x);                         // velocità del nastro da 0 a 1 (la derivata di p): la usa il suono
  const meta=foto[N.i].t; N.ora=N.da-(N.da-meta)*p;
  if(x>=1){ finisciNastro(); return true; }
  let j=foto.length-1; while(j>N.i&&foto[j].t>N.ora) j--;      // la foto più vicina a «ora», andando indietro
  rimetti(foto[j]); return false;
}
export function finisciNastro(){ const N=stato.nastro; if(!N) return; stato.nastro=null; if(N.gid===gara.id&&N.i<foto.length) chiudi(N.i,N.volte); }
export const quanteFoto=()=>({n:foto.length,secondi:foto.length?stato.simT-foto[0].t:0});      // per i test e per il pannello
