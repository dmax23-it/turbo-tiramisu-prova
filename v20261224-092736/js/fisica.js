import { stato, ganci } from './stato.js';
import { P, g, CAR, D2R, cedimento, tyre, gripCamber, SPINTA_CAMBER, tampone, smorza, inizioTampone, montaP, scivoloTC, quotaTC, quotaCurva, traversoESC, ESC_PIENO, resistenza, carico } from './parametri.js';
import { trasmissione, tras, motoreNuovo, salvaMotore, montaMotore } from './motore.js';
import { PISTA, KERB, WALL, TERRA, fuori, TERR, HALF, KERBW, GRASSW, CL, N, terrainAt, nearestIdx } from './pista.js';
import { Hm, Hb } from './terreno.js';
import { lap, lapProgress } from './cronometro.js';

/* =====================================================================
   FISICA: stato dell'auto e step(dt), il passo di simulazione
   Mondo: x a destra, y in alto. heading h in senso antiorario.
   Telaio auto: x avanti, y a sinistra.
   ===================================================================== */
export let car = {x:0,y:0,h:0,vx:0,vy:0,r:0,phi:0,dphi:0,th:0,dth:0,delta:0,zb:0,dzb:0,rd:[0,0,0,0]};   // zb = scuotimento (alza-abbassa) della scocca
export let tel = {};
export let input = {gas:0,brake:0,left:0,right:0,hand:0};
// tre sorgenti di comandi, unite a ogni fotogramma: tastiera, tasti touch, controller
export const kb={...input}, tch={...input}, pad={...input};
export const skids = [];

/* BANCO GOMMA: le forze dell'ultimo passo, ruota per ruota (fx avanti, fy di lato, Fmax il grip). Solo per i test: la fisica non le rilegge.
   Fuori da tel apposta, così confronto_esatto.py confronta gli stessi numeri di prima. In gara le sovrascrivono anche gli avversari */
export const GOMME=[0,1,2,3].map(()=>({fx:0,fy:0,Fmax:0}));
export let aidT={esc:-9,tc:-9,wall:-9,abs:-9};   // ultimo istante in cui ESC, TC, ABS o barriera sono intervenuti

let drdP=[0,0,0,0];
export let EV={crepa:0,bump:0,bumpT:-9,floor:0,floorT:-9,floorSide:1,hit:0,hitT:-9};   // eventi brevi della fisica, raccolti tra un fotogramma e l'altro
let toccaF=false, toccaR=false;      // il pianale sta già toccando (davanti, dietro): serve a riconoscere l'istante del colpo

/* QUANTO STRISCIA una gomma, da 0 (aderisce) a 1 (bloccata). Un numero solo, usato sia dallo stridio sia dai segni a terra:
   così quello che senti e quello che vedi dicono la stessa cosa. Non entra nei calcoli della guida: è solo una lettura.
   - di lato: comincia al 55% dell'angolo di picco (la gomma lavora e canta piano), vale ~0,13 al picco e cresce
     con l'angolo fino a 0,85 a circa 3,5 volte il picco (traverso pieno)
   - in frenata: senza ABS la ruota che supera il grip si blocca = 1. Con l'ABS non si blocca ma lavora al limite = fino a 0,75
   - freno a mano: dietro bloccate = 1.   - in accelerazione: la ruota che pattina parte da 0,45 e sale fino a 1 quando il battistrada corre 8 m/s più dell'asfalto */
/* RUOTA BLOCCATA (solo senza ABS), da 0 = gira a 1 = ferma, per ogni ruota.
   Si blocca quando il freno chiede più del grip massimo. Una volta ferma l'aderenza scende (cursore "Aderenza a ruota bloccata"):
   per farla ripartire non basta tornare al limite, bisogna mollare il pedale fin sotto quel valore più basso.
   Il passaggio da 0 a 1 dura "Tempo per bloccarsi": la ruota ha una sua inerzia. */
let bloccata=[0,0,0,0];
const tra01=x=>Math.max(0,Math.min(1,x));
function slittamento(i,alpha,fxReq,Fmax,wx,terra,sc){
  if(Fmax<1) return 0;                                  // ruota per aria o scarica: non tocca, non striscia
  if(i>1 && input.hand) return 1;
  const x=Math.abs(alpha)/(Math.max(1,P.tPeak)*D2R*(terra?P.tePk:1)), lato=0.85*tra01((x-0.55)/2.95);
  const chiesta=Math.abs(fxReq)/Fmax;                   // forza richiesta da freno o motore, rispetto al grip che c'è
  const lungo=fxReq*wx<0 ? (P.abs?0.75*tra01((chiesta-0.80)/0.2):Math.max(bloccata[i],0.6*tra01((chiesta-0.9)/0.1)))
    : 0.45*tra01(Math.abs(sc)/0.6)+0.55*tra01(Math.abs(sc)/8);
  return Math.max(lato,lungo);
}

/* RUOTE MOTRICI CON VELOCITÀ PROPRIA
   Finché la gomma tiene, la ruota gira esattamente quanto l'auto avanza e la spinta del motore arriva tutta a terra.
   Se la spinta supera il grip la ruota "si stacca": da lì gira per conto suo, la gomma tira solo quello che l'attrito le concede, e ciò che avanza
   fa accelerare ruota e motore. Torna a fare presa quando la sua velocità ricade su quella dell'asfalto: chiudi il gas, o l'auto la raggiunge.
   - quota[i]: quanta coppia va a ogni ruota; peso motore: vedi tras.peso in motore.js
   - DIFFERENZIALE: dà la stessa coppia a destra e a sinistra. Se una ruota pattina non resiste, quindi anche l'altra riceve poco. Il bloccaggio
     sposta coppia da quella che scappa a quella che tiene (0 = aperto, 1 = bloccato). Con la trazione integrale vale anche fra davanti e dietro.
     IN RILASCIO (verso < 0: il motore frena) le frizioni dell'autobloccante fanno sempre la stessa cosa: frenano la ruota che gira più veloce e
     aiutano quella più lenta. Quindi la ruota che sta per bloccarsi deve ricevere MENO freno motore. Fino al 18 dicembre 2026 succedeva il contrario
     (ricerca in ricerche/2026-12-18_fonti-e-confronto/): resta come «com'era» del cursore «Differenziale in rilascio» (diffRil < 0), identico al bit.
     diffRil da 0 a 1 = quota del bloccaggio che resta in rilascio: 0 = «1 via» (in rilascio è aperto), 0,5 = «1,5 vie», 1 = «2 vie» (come in tiro).
     Il segno meno su S gira il trasferimento: la coppia (negativa) va di più alla ruota veloce */
function quoteCoppia(split,sc,verso=1){
  const S=verso<0&&P.diffRil>=0?-P.diffL*P.diffRil:P.diffL, sat=x=>Math.max(-1,Math.min(1,x)); let [f,r]=split;
  if(f>0&&r>0&&S!==0){ const d=S*sat((sc[0]+sc[1]-sc[2]-sc[3])/2), k=d>0?d*f:d*r; f-=k; r+=k; }
  const kf=S*sat(sc[0]-sc[1]), kr=S*sat(sc[2]-sc[3]);
  return [f/2*(1-kf),f/2*(1+kf),r/2*(1-kr),r/2*(1+kr)];
}

/* Un passo delle ruote che pattinano. Restituisce quali sono staccate e le forze della gomma su di esse; le altre seguono la strada di sempre.
   Incognita: T, la spinta che passa DAVVERO dal cambio alle ruote. Il motore (peso M) tiene per sé quella che gli serve per salire di giri:
     ruota che pattina:  peso ruota × accelerazione = quota × T + freno − attrito
     motore:             M × accelerazione media delle ruote = spinta del motore − T        → si ricava T */
const ruote=[0,1,2,3].map(()=>({terr:0,TR:null,inT:false,Fmax:0,cw:1,sw:0,px:0,py:0,wx:0,wy:0,alpha:0}));      // riusati a ogni passo: crearne di nuovi 240 volte al secondo costa
const lib={on:[false,false,false,false],fx:[0,0,0,0],fy:[0,0,0,0],tc:false};
/* VOCE 51, LA DERIVA TOGLIE SPINTA (cursore «Spinta persa con la deriva», P.combX). Una gomma che striscia di lato ha tutta l'impronta che scivola:
   la forza che ne esce punta contro lo scivolamento, quindi soprattutto di lato, e in avanti può spingere poco. Fino al 18 dicembre 2026 il gioco lo ignorava:
   la ruota si staccava solo se la spinta DA SOLA superava il grip, e una gomma di traverso 5 volte oltre il picco spingeva a piena forza.
   Qui il tetto della spinta cala con la deriva, con la forma di Pacejka e VDrift: tetto = grip × cos(atan(combX × deriva in radianti)).
   Con combX 10: a 2° resta il 94 %, al picco di 7° il 63 %, a 14° il 38 %, a 35° il 16 %. Oltre il tetto la ruota pattina davvero e la forza la decide l'attrito.
   Solo in spinta (forza nel verso in cui va la ruota): la frenata è un pezzo a parte. combX 0 = com'era, identico al bit */
function tetto(i,f){ const w=ruote[i]; return P.combX>0&&f*w.wx>0?w.Fmax*Math.cos(Math.atan(P.combX*Math.abs(w.alpha))):w.Fmax; }
function pattinata(drive,split,FxReq,dt){
  const sc=tras.sc, on=lib.on; let dF=drive*split[0]/2, dR=drive*split[1]/2; lib.tc=false; on.fill(false);
  /* quanto lascia pattinare il controllo trazione a questo livello (m/s); lascia = la ruota è libera di staccarsi, come da spento */
  const concesso=P.tc>0?scivoloTC(P.tc):0, lascia=P.tc<=0||concesso>0;
  const motrice=i=>split[i>1?1:0]>0&&!(i>1&&input.hand);
  /* strada veloce, quasi sempre: tutte le ruote fanno presa e nessuna riceve più del suo grip. Non c'è niente da calcolare */
  let calma=true, tutteInAria=true;
  for(let i=0;i<4;i++){ if(!motrice(i)){ sc[i]=0; continue; }
    const F=ruote[i].Fmax; if(F>=1) tutteInAria=false;
    if(sc[i]!==0||F<1||lascia&&Math.abs(FxReq[i])>tetto(i,FxReq[i])) calma=false; }
  if(calma) return lib;
  if(P.tc>0&&!tutteInAria){
    for(let i=0;i<4;i++) if(ruote[i].Fmax<1) sc[i]=0;                            // ruota sollevata da sola: la tiene ferma col freno, così l'altra continua a tirare
    /* il controllo trazione chiude il gas se trova una ruota già lanciata (per esempio dopo un salto). In aria non può farci niente */
    if(lascia){ /* livelli bassi: guarda la ruota che corre di più e chiude il gas in proporzione, dal 60% dello scivolamento concesso; un po' oltre il limite è tutto chiuso.
         Farlo gradualmente conta: gas tutto aperto o tutto chiuso farebbe saltellare la ruota */
      const corre=Math.max(0,...sc.map(v=>v*Math.sign(drive))); let taglio=Math.min(1,Math.max(0,(corre-0.6*concesso)/(0.5*concesso+0.3)));
      /* e anticipa: la spinta oltre il grip non deve poter lanciare la ruota al limite in meno di 4 passi. Serve in partenza, quando la frizione slitta e la ruota,
         senza il peso del motore, schizzerebbe oltre prima ancora che il gas si chiuda */
      const peso=P.jRuo/(P.rRuota*P.rRuota)+tras.peso/2, spunto=peso*Math.max(0,concesso-corre)/(4*dt);
      for(let i=0;i<4;i++) if(motrice(i)&&ruote[i].Fmax>=1) taglio=Math.max(taglio,1-(ruote[i].Fmax+spunto)/Math.max(1,Math.abs(i<2?dF:dR)));
      if(drive&&taglio>0){ for(let i=0;i<4;i++) FxReq[i]-=taglio*(i<2?dF:dR); drive*=1-taglio; dF*=1-taglio; dR*=1-taglio; lib.tc=true; } }
    else if(drive&&sc.some(v=>v*drive>0)){ for(let i=0;i<4;i++) FxReq[i]-=i<2?dF:dR; drive=0; lib.tc=true; } }
  const q=quoteCoppia(split,sc,Math.sign(drive)), fr=FxReq.map((f,i)=>drive?f-(i<2?dF:dR):f);      // quello che chiedono freni ed ESC a ogni ruota
  let qualcuna=false;
  for(let i=0;i<4;i++){ const F=ruote[i].Fmax; on[i]=motrice(i)&&(sc[i]!==0||(F<1?(P.tc<=0||tutteInAria)&&drive!==0:lascia&&Math.abs(q[i]*drive+fr[i])>tetto(i,q[i]*drive+fr[i])&&Math.abs(q[i]*drive)>Math.abs(fr[i]))); qualcuna=qualcuna||on[i]; }
  if(!qualcuna) return lib;
  const Mr=P.jRuo/(P.rRuota*P.rRuota), k=tras.peso/Mr, att=[0,0,0,0]; let T=drive;
  for(let giro=0;giro<3;giro++){
    let su=drive, giu=1;
    for(let i=0;i<4;i++){ if(!on[i]) continue; const w=ruote[i], v=Math.abs(sc[i]), verso=Math.sign(sc[i]||q[i]*drive);
      if(fr[i]*sc[i]>0) fr[i]=0;                                              // il freno rallenta la ruota, non la lancia
      /* attrito: cala quanto più la gomma scivola (cursore "Aderenza quando pattina") ed è diretto contro lo scivolamento. Se la ruota scappa anche
         di lato se ne va da quella parte: per questo una trazione posteriore che pattina in curva perde il retro */
      const Fk=w.Fmax*(1-(1-P.spinG)*tra01(v/(3+0.15*Math.abs(w.wx)))), lato=Math.min(Fk*Math.abs(w.wy)/Math.hypot(v+0.5,w.wy),w.Fmax*Math.abs(tyre(w.alpha,w.inT)));
      lib.fy[i]=-Math.sign(w.wy)*lato; lib.fx[i]=verso*Math.sqrt(Math.max(0,Fk*Fk-lato*lato)); att[i]=lib.fx[i];
      const p=split[i>1?1:0]/2; su-=k*p*(fr[i]-att[i]); giu+=k*p*q[i]; }
    T=su/giu;
    /* la coppia si è spostata: un'altra ruota supera il suo grip? (col controllo trazione pieno no, ci pensa lui) */
    let altra=false; if(lascia) for(let i=0;i<4;i++) if(!on[i]&&motrice(i)&&ruote[i].Fmax>=1&&Math.abs(q[i]*T+fr[i])>tetto(i,q[i]*T+fr[i])&&Math.abs(q[i]*T)>Math.abs(fr[i])){ on[i]=true; altra=true; }
    if(!altra) break; }
  const auto_=tel.ax||0;                               // sc è la DIFFERENZA con l'auto: se intanto l'auto accelera, la differenza cala
  for(let i=0;i<4;i++){ if(!motrice(i)) continue;
    if(!on[i]){ FxReq[i]=q[i]*T+fr[i]; continue; }
    const prima=sc[i], v=prima+((q[i]*T+fr[i]-att[i])/Mr-auto_)*dt;
    if(ruote[i].Fmax<1){ if(prima===0||fr[i]===0||prima*v>0) sc[i]=Math.max(-40,Math.min(120,v)); else sc[i]=0; }
    else sc[i]=prima!==0&&prima*v<=0||prima===0&&v*drive<=0?0:v; }                                        // ha ripreso la velocità dell'asfalto: fa presa
  return lib;
}

/* ACKERMANN: di quanto sterza davvero la ruota anteriore che sta a y metri dal centro (+ = sinistra) quando il volante chiede l'angolo d.
   Tutta l'auto gira attorno a un punto sulla linea dell'asse posteriore, a distanza passo/tan(d). La ruota interna gli è più vicina: il suo cerchio è più stretto
   e l'angolo che lo segue è più grande. P.ack dice quanta di questa differenza c'è nei braccetti dello sterzo */
export function angoloRuota(d,y){ const t=Math.tan(d); return d+P.ack*(Math.atan(t/(1-y*t/stato.L))-d); }

/* TANTE AUTO, UNA FISICA SOLA
   step() lavora sempre sull'auto "montata": car, tel, input, P, motore… Per far correre un'altra auto con la STESSA fisica non si riscrive niente:
   si smonta la tua, si monta la sua, si fa il passo e si rimette la tua. Come un banco prova solo, dove le auto salgono a turno.
   Non si copiano i numeri, si cambia solo a quale scatola puntano i nomi: costa quasi niente. Fuori da conAuto() è sempre montata la tua. */
const ZERO={...car};
export const TUA={nome:'Tu',car,tel,input,aidT,EV,P,mot:motoreNuovo()};
export const nuovaAuto=p=>({car:{...ZERO,rd:[0,0,0,0]},tel:{},input:{gas:0,brake:0,left:0,right:0,hand:0},aidT:{esc:-9,tc:-9,wall:-9,abs:-9},EV:{...EV,crepa:0,bump:0,floor:0,hit:0},
  drdP:[0,0,0,0],toccaF:false,toccaR:false,bloccata:[0,0,0,0],P:p,mot:motoreNuovo(),L:p.wb,T:p.tr,idx:0,staccata:false,aria:1,prevW:null});
let sopra=TUA;
function smonta(A){ A.drdP=drdP; A.toccaF=toccaF; A.toccaR=toccaR; A.bloccata=bloccata; A.P=P; salvaMotore(A.mot); A.L=stato.L; A.T=stato.T; A.idx=stato.trackIdx; A.staccata=stato.staccata; A.aria=stato.aria; A.prevW=stato.prevW; }
function monta(A){ car=A.car; tel=A.tel; input=A.input; aidT=A.aidT; EV=A.EV; drdP=A.drdP; toccaF=A.toccaF; toccaR=A.toccaR; bloccata=A.bloccata; montaP(A.P); montaMotore(A.mot);
  stato.L=A.L; stato.T=A.T; stato.trackIdx=A.idx; stato.staccata=A.staccata; stato.aria=A.aria; stato.prevW=A.prevW; sopra=A; stato.altra=A!==TUA; }
export function conAuto(A,fn){ if(A===sopra) return fn(); const B=sopra; smonta(B); monta(A); try{ return fn(); } finally{ smonta(A); monta(B); } }
export const idxDi=A=>A===sopra?stato.trackIdx:A.idx;      // a che metro della pista è un'auto
/* MEMORIA DEL PASSO, per il riavvolgimento (riavvolgi.js). Oltre a car e tel, la fisica ricorda poche cose da un passo all'altro:
   velocità delle sospensioni, pianale che già tocca, ruote bloccate. Senza rimetterle, l'auto riavvolta partirebbe con le ruote
   "bloccate" di 3 secondi dopo. Vale solo per la tua auto e fuori dalla gara, dove nessuno smonta e rimonta le auto. */
export const memoriaPasso=()=>({drdP:[...drdP],toccaF,toccaR,bloccata:[...bloccata]});
export function rimettiPasso(m){ drdP=[...m.drdP]; bloccata=[...m.bloccata]; toccaF=m.toccaF; toccaR=m.toccaR; }

/* STERZO ENTRO IL LIMITE DELLE GOMME. Quanto girano le ruote davanti (radianti) con il comando a fondo da quella parte (verso: + = sinistra).
   Una gomma tiene di lato in base alla DERIVA: l'angolo tra dove punta e dove sta andando davvero. Cresce fino al picco (circa 7°), poi scivola e non dà niente in più.
   A 100 km/h il fondo corsa girava le ruote di 16°: metà della levetta, e qualunque tocco di tasto, finivano oltre il picco.
   Qui il fondo corsa vale "direzione in cui va l'asse davanti + angolo di picco" (e un decimo): è il massimo che la gomma può dare, a qualunque velocità, e tutta la corsa diventa utile.
   Se il retro parte, l'asse davanti va verso l'esterno e il limite lo segue: chi tiene il tasto premuto non spinge più dentro un'auto che si sta già girando.
   Da fermi non serve: entra tra 3 e 8 m/s. P.sterzoLim: 0 = corsa di sempre, 1 = tutta entro il limite */
const SMORZA=12;      // retro progressivo: quanto in fretta viene smorzato lo scatto (1/s): il di più si dimezza in circa 6 centesimi di secondo
const OLTRE=1.1, suTerra=i=>!!tel.out&&tel.out[i].terr===TERRA&&tel.out[i+1].terr===TERRA;      // le due ruote di un assale (0 davanti, 2 dietro) erano sulla terra un passo fa
export function sterzoPieno(verso,vx=car.vx*Math.cos(car.h)+car.vy*Math.sin(car.h),vy=car.vy*Math.cos(car.h)-car.vx*Math.sin(car.h)){
  const tutto=0.55/(1+Math.abs(vx)/P.steerFade); if(!(P.sterzoLim>0)||vx<=3||!verso) return tutto;
  const asse=Math.atan2(vy+stato.L*(1-P.wf)*car.r,vx), picco=P.tPeak*D2R*(suTerra(0)?P.tePk:1)*OLTRE;
  return tutto+(Math.max(0,Math.min(tutto,Math.sign(verso)*asse+picco))-tutto)*P.sterzoLim*Math.min(1,(vx-3)/5);
}

/* MOTORE FISICO 3D (Versione 18, js/fisica3d.js). Se il cursore «Motore fisico» è sul 3D il passo lo fa lui, con le stesse gomme, aiuti e motore di qui.
   Si registra da solo in stato.passo3d quando main.js lo importa: così questo file non lo importa e le dipendenze restano in un verso solo */
export { ruote, pattinata, tetto, slittamento, SMORZA, OLTRE, suTerra, bloccata };
export function step(dt){
  if(P.fis3d>0&&stato.passo3d) return stato.passo3d(dt);
  /* si torna al piano: la prossima volta il 3D riparte da dove è l'auto. Rollio e beccheggio a zero: dal 3D possono arrivare 180° (auto capovolta) e il piano li sa trattare solo piccoli */
  if(car.b3){ car.b3=null; car.rdOK=false; car.phi=car.dphi=car.th=car.dth=0; }
  const m=P.mass, a=stato.L*(1-P.wf), b=stato.L*P.wf;   // a: baricentro→asse ant., b: baricentro→asse post.
  const Izz=m*a*b*1.1, Ixx=0.41*m, Iyy=1.45*m;
  const c=Math.cos(car.h), s=Math.sin(car.h);
  // velocità nel telaio dell'auto
  const sp0=Math.hypot(car.vx,car.vy), vx = car.vx*c + car.vy*s, vy = -car.vx*s + car.vy*c, r = car.r;

  // --- Sterzo: meno angolo massimo ad alta velocità, e lo sterzo non è istantaneo
  const steer = input.left - input.right;
  // lo sterzo massimo cala con la velocità: "steerFade" è la velocità (m/s) a cui ne resta metà
  let target = P.sterzoLim>0&&steer ? steer*sterzoPieno(steer,vx,vy) : steer*0.55/(1+Math.abs(vx)/P.steerFade);
  /* Controsterzo assistito: quando l'auto scivola, le ruote davanti si girano da sole verso
     dove sta andando l'asse anteriore. Tu devi solo dosare; il gioco fa il grosso della correzione. */
  if(P.csAssist>0 && vx>3){
    const bf=Math.atan2(vy+a*r,vx), beta=Math.atan2(vy,vx), on=Math.min(1,Math.max(0,(Math.abs(beta)-0.03)/0.09));
    /* chi sterza verso l'interno ha già il limite che segue l'auto: aggiungere anche questo vorrebbe dire correggere due volte. Chi controsterza non va oltre il limite */
    const aiuto=P.csAssist*on*bf, contro=steer*bf>0;
    target=Math.max(-0.6,Math.min(0.6,target+aiuto*(steer&&!contro&&P.sterzoLim>0?1-P.sterzoLim*Math.min(1,(vx-3)/5):1)));
    if(P.sterzoLim>0&&contro){ const tetto=Math.abs(bf)+P.tPeak*D2R*(suTerra(0)?P.tePk:1)*OLTRE; if(Math.abs(target)>tetto) target+=(Math.sign(target)*tetto-target)*P.sterzoLim; }
  }
  car.delta += Math.max(-P.steerRate*dt, Math.min(P.steerRate*dt, target-car.delta));
  const d = car.delta;

  /* --- Terreno sotto l'auto
     gx, gy = pendenza (metri di salita per metro); lf = quanto pesa l'auto rispetto al piano:
     su un dosso in velocità lf < 1 (si alleggerisce, meno grip), in una compressione lf > 1.
     rd[i] = di quanto il suolo sotto la ruota i sta sopra o sotto il "piano" dell'auto: è quello che spinge le sospensioni. */
  /* CARICO DELLE ALI sui due assali, in newton; aer = lo stesso, in quote del peso dell'auto. Senza ali sono tutti zero e i conti restano quelli di prima */
  const alaF=carico('F',vx,stato.aria), alaR=carico('R',vx,stato.aria), alaT=alaF+alaR, aer=alaT/(m*g);
  const WP=[[a,stato.T/2],[a,-stato.T/2],[-b,stato.T/2],[-b,-stato.T/2]];          // ruote: 0 ant.sx, 1 ant.dx, 2 post.sx, 3 post.dx
  let gx=0, gy=0, lf=1; const rd=[0,0,0,0];
  if(stato.mode==='pista' && !car.air){
    const h0=Hm(car.x,car.y);
    gx=(Hm(car.x+1,car.y)-Hm(car.x-1,car.y))/2; gy=(Hm(car.x,car.y+1)-Hm(car.x,car.y-1))/2;
    const v2=car.vx*car.vx+car.vy*car.vy;
    let lfRaw=1, hss=0;
    if(v2>1){ const sv=Math.sqrt(v2), ux=car.vx/sv, uy=car.vy/sv, q=1.5;
      hss=(Hm(car.x+ux*q,car.y+uy*q)-2*h0+Hm(car.x-ux*q,car.y-uy*q))/(q*q);   // curvatura verticale lungo la marcia
      lfRaw=1+v2*hss/g; lf=Math.max(0-aer,Math.min(PISTA.pesoMax||2,lfRaw)); }      // su un dosso le ali tengono giù l'auto anche quando il peso non basterebbe più
    /* STACCO: se per restare attaccata al suolo l'auto dovrebbe scendere con un'accelerazione maggiore di g
       (lf < 0: il suolo "scappa" sotto più in fretta di quanto lei cada), la gravità non basta più e decolla. */
    // velocità verticale vera: pendenza del tratto APPENA percorso (sul labbro, quella davanti è già in discesa)
    let vzNow=gx*car.vx+gy*car.vy;
    if(v2>1){ const sv=Math.sqrt(v2), d=0.6; vzNow=(h0-Hm(car.x-car.vx/sv*d,car.y-car.vy/sv*d))/d*sv; }
    if(lfRaw+aer<0 && v2>36){
      const sv=Math.sqrt(v2);
      car.air=true; car.z=h0; car.vz=vzNow;                         // parte con la velocità verticale che aveva sulla rampa
      car.ap=Math.atan(car.vz/sv);                                    // assetto in volo: quello della rampa (muso su)
      car.apr=0;
      car.airT=0; car.airH=0; car.zb=Math.max(car.zb,-0.05);
      gx=gy=0; lf=0;
    } else { car.z=h0; car.vz=vzNow; }
    if(!car.air) for(let i=0;i<4;i++){ const wx=car.x+WP[i][0]*c-WP[i][1]*s, wy=car.y+WP[i][0]*s+WP[i][1]*c;
      rd[i]=Hb(wx,wy)+(Hm(wx,wy)-h0-gx*(wx-car.x)-gy*(wy-car.y)); }
  }
  if(car.air){ lf=0; rd.fill(-0.10); }                                // in volo le ruote pendono: sospensioni tutte estese
  /* RIALZO: una ruota appoggiata su un blocco alto car.rialzo[i] metri (lo usa il garage, menuauto.js). Per la sospensione è come un dosso fermo sotto quella ruota:
     la molla si comprime, l'auto rolla e beccheggia, e il peso passa sulla ruota opposta in diagonale. In pista nessuna auto ha un rialzo: i conti restano quelli di prima */
  if(car.rialzo&&!car.air) for(let i=0;i<4;i++) rd[i]+=car.rialzo[i];
  if(P.ruoteV>0&&(!car.rdOK||!car.w)){ car.w=rd.slice(); car.dw=[0,0,0,0]; } if(!car.rdOK){ car.rd=rd.slice(); car.rdOK=true; }      // dopo un riposizionamento non c'è un "salto" del suolo da far sentire
  const drd=rd.map((v,i)=>Math.max(-4,Math.min(4,(v-car.rd[i])/dt))); car.rd=rd;
  /* SPIGOLO: una ruota che da un passo all'altro cambia di colpo velocità verticale ha preso uno scalino (crepa, bordo di una buca). Serve solo al suono e alla vibrazione */
  if(!car.air&&sp0>3){ let c=0; for(let i=0;i<4;i++) c=Math.max(c,Math.abs(drd[i]-drdP[i])); if(c>0.7) EV.crepa=Math.max(EV.crepa,c); } drdP=drd;
  /* ingressi della strada: rollio e beccheggio "imposti" dal suolo, e alza-abbassa medio per assale.
     Con la ruota vera (più sotto) le sospensioni non sentono il suolo ma la ruota, che lo segue come può: gli stessi conti si rifanno con la quota delle ruote */
  let rrF,rrR,drrF,drrR,rF,rR,drF,drR,pR,dpR;
  const appoggia=(q,dq)=>{ rrF=(q[1]-q[0])/stato.T; rrR=(q[3]-q[2])/stato.T; drrF=(dq[1]-dq[0])/stato.T; drrR=(dq[3]-dq[2])/stato.T;
    rF=(q[0]+q[1])/2; rR=(q[2]+q[3])/2; drF=(dq[0]+dq[1])/2; drR=(dq[2]+dq[3])/2; pR=(rF-rR)/stato.L; dpR=(drF-drR)/stato.L; };
  appoggia(rd,drd); const suF=rF, suR=rR, dsuF=drF, dsuR=drR;          // su* = il suolo vero sotto gli assali: serve al pianale, che tocca la strada e non le ruote

  // --- Carichi verticali
  const W=m*g, We=W*lf, FzF0=We*b/stato.L, FzR0=We*a/stato.L;
  /* molle già schiacciate dal carico in più rispetto all'auto di serie (cedimento() in parametri.js): il fondo è più vicino all'asfalto e il tampone arriva prima */
  const [cedF,cedR]=cedimento();
  // rigidezza a rollio per assale: molle (k·T²/2) + barra
  const KrF=P.springF*stato.T*stato.T/2+P.arbF, KrR=P.springR*stato.T*stato.T/2+P.arbR;
  /* nel rollio una ruota dell'assale si schiaccia e l'altra si riapre: dell'ammortizzatore a due vie conta la media. Nel beccheggio (th>0 = muso giù) quando il muso scende
     si schiacciano le anteriori e si riaprono le posteriori, e viceversa */
  const rol=(1+P.ammEst)/2, CrF=P.dampF*stato.T*stato.T/2*rol, CrR=P.dampR*stato.T*stato.T/2*rol;
  const Kp=2*(P.springF*a*a+P.springR*b*b), Cp=2*(P.dampF*a*a*(car.dth<0?P.ammEst:1)+P.dampR*b*b*(car.dth>0?P.ammEst:1));
  /* RUOTA VERA (cursore «Ruote con peso proprio»). Tra strada e sospensione c'è una ruota che pesa (mRuota) appoggiata su una gomma che si schiaccia come una molla (kPneu).
     - la strada può solo SPINGERE la ruota, mai tirarla giù: se il suolo scende troppo in fretta la ruota resta per aria e quella gomma non tiene niente finché non ricade
     - la scocca sente solo molle e ammortizzatori: quello che la strada dà alle quattro gomme, in media, è esattamente il peso dell'auto. Prima una ruota staccata tirava giù la scocca,
       e alla compressione dopo quel peso inventato diventava grip
     La ruota si muove in fretta (10-20 volte al secondo), quindi dentro ogni passo si calcola quattro volte; alla scocca va la media */
  /* Il tampone, e la pancia quando tocca l'asfalto, non sono molle perfette: si scaldano e restituiscono meno di quanto è costato schiacciarli (bsIst = quota persa). Senza, dopo una botta forte l'auto verrebbe rilanciata in aria.
     ritorno(v): v = velocità con cui si sta schiacciando; 1 in compressione, 1 − bsIst quando si riapre, con un passaggio graduale */
  const vera=P.ruoteV>0&&!car.air, ritorno=v=>1-P.bsIst*Math.max(0,Math.min(1,.5-v/.1)); let FzG=null;
  if(vera){
    const w=car.w, dw=car.dw, h=dt/4, kt=P.kPneu, ct=0.1*Math.sqrt(kt*P.mRuota), st=[W*b/stato.L/2,W*b/stato.L/2,W*a/stato.L/2,W*a/stato.L/2], mw=[0,0,0,0], md=[0,0,0,0]; FzG=[0,0,0,0];
    const ala=alaF-alaT*P.springF/(P.springF+P.springR), lungo=P.wtScale*(Kp*car.th+Cp*car.dth)/stato.L+(1-P.wtScale)*ala, iF=inizioTampone('F')-cedF, iR=inizioTampone('R')-cedR;
    for(let k=0;k<4;k++){
      const mF=(w[0]+w[1])/2, mR=(w[2]+w[3])/2, vF=(dw[0]+dw[1])/2, vR=(dw[2]+dw[3])/2;
      const AF=FzF0/2+lungo/2+P.springF*(mF-car.zb)+tampone(Math.max(0,mF-car.zb-iF),P.bsLF,P.bsKF)*ritorno(vF-car.dzb)+smorza(P.dampF,vF-car.dzb), AR=FzR0/2-lungo/2+P.springR*(mR-car.zb)+tampone(Math.max(0,mR-car.zb-iR),P.bsLR,P.bsKR)*ritorno(vR-car.dzb)+smorza(P.dampR,vR-car.dzb);
      const LF=P.wtScale*(KrF*(car.phi+(w[1]-w[0])/stato.T)+CrF*(car.dphi+(dw[1]-dw[0])/stato.T))/stato.T, LR=P.wtScale*(KrR*(car.phi+(w[3]-w[2])/stato.T)+CrR*(car.dphi+(dw[3]-dw[2])/stato.T))/stato.T;
      const su=[AF-LF,AF+LF,AR-LR,AR+LR];                                     // quanto la sospensione preme ogni ruota verso il basso, peso della ruota compreso
      for(let i=0;i<4;i++){ const F=Math.max(0,st[i]+kt*(rd[i]-w[i])+ct*(drd[i]-dw[i])); dw[i]+=(F-su[i])/P.mRuota*h; w[i]+=dw[i]*h; FzG[i]+=F/4; mw[i]+=w[i]/4; md[i]+=dw[i]/4; }
    }
    appoggia(mw,md);
  } else if(car.air&&car.w){ car.w=rd.slice(); car.dw=[0,0,0,0]; }
  // trasferimento longitudinale: dal beccheggio (th>0 = muso giù)
  const wt=P.wtScale;                      // peso dei trasferimenti di carico (1 = fisica vera)
  const dLong=wt*(Kp*(car.th+pR)+Cp*(car.dth+dpR))/stato.L;
  // trasferimento laterale per assale: ciascun assale "prende" la sua parte del momento di rollio
  const dLatF=wt*(KrF*(car.phi+rrF)+CrF*(car.dphi+drrF))/stato.T, dLatR=wt*(KrR*(car.phi+rrR)+CrR*(car.dphi+drrR))/stato.T;
  // alza-abbassa: le molle di ciascun assale si comprimono se il suolo sale più della scocca
  /* FINE CORSA E PIANALE
     - tampone: negli ultimi millimetri di corsa la sospensione schiaccia la gomma-tampone, poi metallo contro metallo (tampone() in parametri.js)
     - pianale: a compressione = altezza da terra la scocca tocca l'asfalto. Contatto molto duro, assale per assale
       (conta il beccheggio: in frenata tocca prima davanti). Il pianale regge parte del peso → le gomme ne
       portano meno → meno grip; e striscia → frena. */
  const clr=P.clr;
  const bsF=Math.max(0,rF-car.zb-(inizioTampone('F')-cedF)), bsR=Math.max(0,rR-car.zb-(inizioTampone('R')-cedR));
  const penF=car.air?0:Math.max(0,suF-(car.zb-a*car.th)-(clr-cedF)), penR=car.air?0:Math.max(0,suR-(car.zb+b*car.th)-(clr-cedR));
  const vpF=dsuF-(car.dzb-a*car.dth), vpR=dsuR-(car.dzb+b*car.dth);
  const flF=penF>0?Math.max(0,300000*penF*(vera?ritorno(vpF):1)+9000*vpF):0, flR=penR>0?Math.max(0,300000*penR*(vera?ritorno(vpR):1)+9000*vpR):0;
  // botta sul tampone: velocità con cui ci arriva (per il suono)
  const bumpIn=Math.max(bsF>0&&!car.bsF?drF-car.dzb:0, bsR>0&&!car.bsR?drR-car.dzb:0); car.bsF=bsF>0; car.bsR=bsR>0;
  // botta del pianale: velocità verticale della scocca nell'istante in cui tocca l'asfalto (per suono e scintille)
  const hitIn=Math.max(flF>0&&!toccaF?vpF:0, flR>0&&!toccaR?vpR:0); toccaF=flF>0; toccaR=flR>0;
  if(hitIn>0){ EV.hit=hitIn; EV.hitT=stato.simT; }
  const btF=tampone(bsF,P.bsLF,P.bsKF)*(vera?ritorno(drF-car.dzb):1), btR=tampone(bsR,P.bsLR,P.bsKR)*(vera?ritorno(drR-car.dzb):1);      // newton per ruota
  const hvF=2*(P.springF*(rF-car.zb)+btF)+2*smorza(P.dampF,drF-car.dzb), hvR=2*(P.springR*(rR-car.zb)+btR)+2*smorza(P.dampR,drR-car.dzb);
  /* Le ali spingono sulla SCOCCA, non sulle ruote: il carico arriva alle gomme passando dalle molle, che si schiacciano (più sotto, in dth e dzb). Lo scuotimento lo divide
     tra gli assali secondo la rigidezza delle molle; piegaAla è la coppia di beccheggio che porta il resto dove l'ala spinge davvero. Se wtScale non è 1 il beccheggio
     ne passa solo una parte: quello che manca si aggiunge qui */
  const piegaAla=alaF-alaT*P.springF/(P.springF+P.springR), resto=(1-wt)*piegaAla;
  const FzF=FzF0+dLong+hvF-flF+resto, FzR=FzR0-dLong+hvR-flR-resto;   // quello che regge il pianale non lo reggono le gomme
  // ordine ruote: 0 ant.sx, 1 ant.dx, 2 post.sx, 3 post.dx (phi>0 = carico verso destra)
  // la gomma non regge più di ~4 volte il carico da ferma: oltre si schiaccia sul cerchio (e non dà grip in più)
  const Fz=(FzG||[FzF/2-dLatF, FzF/2+dLatF, FzR/2-dLatR, FzR/2+dLatR]).map(z=>car.air?0:Math.max(0,Math.min(W,z)));   // in volo nessuna gomma tocca

  /* tutte e quattro le ruote staccate su una conca o dopo una botta: è un volo anche se l'auto non è partita da un dosso. Gli aiuti che raddrizzano l'auto agiscono attraverso le gomme: in aria non possono niente */
  const inAria=car.air||(vera&&Fz.every(z=>z<=0));
  if(vera){ if(inAria){ car.staccata=(car.staccata||0)+dt; car.cade=Math.min(0,car.dzb); } else { if(car.staccata>.15&&car.cade<-1.5&&!stato.altra) ganci.atterraggio(car.cade); car.staccata=0; } }

  // --- Forze longitudinali richieste
  const split = P.drive==='fwd'?[1,0]:P.drive==='rwd'?[0,1]:[P.awdF,1-P.awdF], sc=tras.sc;
  const scappa=split[0]*(sc[0]+sc[1])/2+split[1]*(sc[2]+sc[3])/2;      // quanto le ruote motrici corrono più dell'auto: decide i giri del motore
  // spinta: coppia del motore a questi giri × rapporto della marcia inserita (motore.js). Negativa = freno motore
  let drive = trasmissione(vx,input.gas,input.brake,dt,car.air,stato.staccata,scappa);
  let brake = input.brake;
  if(input.brake>0 && input.gas===0 && vx<1){ drive=vx>-5?-input.brake*W*0.35:0; brake=0; } // retromarcia, max ~18 km/h
  /* --- Controllo stabilità (ESC)
     Rotazione "giusta" = quella che chiede lo sterzo (modello a bicicletta), limitata da quanto grip c'è.
     Se l'auto gira più del dovuto (sovrasterzo) frena la ruota anteriore esterna;
     se gira meno (sottosterzo) frena la posteriore interna. E intanto toglie gas. */
  let escW=-1, escF=0;
  if(P.esc>0 && vx>4){
    const muAvg=(P.muF+P.muR)/2*P.surface*P.tGrip;
    const rMax=0.9*muAvg*g*(1+aer)/vx;
    const rRef=Math.max(-rMax,Math.min(rMax, vx*d/(stato.L*(1+0.0012*vx*vx))));
    // all'errore di rotazione si somma la deriva dell'auto: se il retro sta scappando, l'ESC lo vede prima
    const beta=Math.atan2(vy,vx);
    const err=r-rRef-1.5*beta, thr=0.04+0.3*(1-P.esc);     // più è alto il livello, prima interviene
    if(Math.abs(err)>thr){
      const over=(Math.abs(r)>Math.abs(rRef) && Math.sign(r)===Math.sign(err)) || (Math.abs(beta)>0.05 && beta*r<0);   // retro che scappa: velocità all'esterno della direzione del muso
      // frenare una ruota a destra fa girare l'auto a destra, e viceversa
      escW = over ? (err>0?1:0) : (err>0?3:2);
      /* ai livelli bassi il retro può uscire fino a un certo angolo (parametri.js): fino lì l'ESP guarda e basta, poi entra in pochi gradi. Senza, già al 10% tagliava il
         gas appena l'auto si metteva di traverso e il drift moriva. Se invece è il muso a scappare interviene come sempre */
      const concesso=traversoESC(P.esc)*D2R, entra=over&&concesso>0?Math.max(0,Math.min(1,(Math.abs(beta)-concesso)/(0.12*(1-P.esc/ESC_PIENO)))):1;
      escF = Math.min(W*0.45,(Math.abs(err)-thr)*W*2*P.esc)*entra;
      if(drive*vx>0) drive *= 1-Math.min(1,(Math.abs(err)-thr)*10*P.esc)*entra;   // e toglie gas, deciso
      if(!entra) escW=-1;                                              // non sta lavorando: spia spenta
    }
  }
  const brk = brake*W*P.brkP, bdir=-Math.max(-1,Math.min(1,vx*2));
  const FxReq=[
    (drive*split[0]+brk*P.bias*bdir)/2, (drive*split[0]+brk*P.bias*bdir)/2,
    (drive*split[1]+brk*(1-P.bias)*bdir)/2, (drive*split[1]+brk*(1-P.bias)*bdir)/2
  ];
  // il freno motore non conta: la ruota bloccata dal pedale trascina giù anche il motore, non il contrario
  const mot=drive*vx<0?drive:0, pedale=FxReq.map((f,i)=>f-mot*split[i>1?1:0]/2);   // quello che chiede il pilota: solo questo può bloccare una ruota, l'ESC si ferma prima
  if(escW>=0) FxReq[escW]-=escF;
  let tcOn=false, absOn=false;

  // --- Gomme
  const Fz0=W/4, pos=[[a,stato.T/2],[a,-stato.T/2],[-b,stato.T/2],[-b,-stato.T/2]];
  let Fx=0, Fy=0, Mz=0; const out=[];
  /* INCLINAZIONE DELLE RUOTE rispetto all'asfalto (radianti, + = la ruota pende verso la destra dell'auto).
     Tre pezzi: il camber da ferma; il rollio, che trascina con sé tutte le ruote; il recupero: la sospensione che si comprime
     inclina la sua ruota in dentro. Con recupero 1 il rollio si annulla e la ruota resta dritta. Ogni ruota usa la SUA compressione, quindi anche un dosso la inclina */
  const pende=rd.map((su,i)=>{ const front=i<2, sx=i%2?-1:1;                             // sx: +1 ruota sinistra, −1 destra
    const compr=su-(car.zb-(front?a:-b)*car.th)-sx*car.phi*stato.T/2;
    const dentro=-(front?P.camF:P.camR)*D2R+(front?P.recF:P.recR)*Math.max(-0.15,Math.min(0.25,compr))/(stato.T/2);
    return Math.max(-0.2,Math.min(0.2,car.phi+sx*dentro)); });
  const sp=Math.hypot(vx,vy);
  for(let i=0;i<4;i++){
    const front=i<2;
    // su cosa poggia questa ruota? (posizione nel mondo → mappa del terreno)
    const terr=terrainAt(car.x+pos[i][0]*c-pos[i][1]*s, car.y+pos[i][0]*s+pos[i][1]*c), TR=TERR[terr], inT=terr===TERRA;
    const mu=(front?P.muF:P.muR)*P.tGrip*P.surface*(inT?P.teMu:TR.mu);
    // grip massimo: cresce col carico ma MENO che in proporzione (sensibilità al carico)
    const Fdritta=Math.max(0, mu*Fz[i]*Math.max(0.3,1-P.loadSens*(Fz[i]/Fz0-1)));
    /* convergenza: ogni ruota è girata di suo, la sinistra verso destra e la destra verso sinistra (se chiusa). Il resto viene da sé: ognuna ha la sua deriva,
       quindi sul dritto le due si tirano contro e frenano un poco, in curva lavora di più quella esterna, che porta più peso */
    const dw=(front?angoloRuota(d,pos[i][1]):0)+(i%2?1:-1)*(front?P.convF:P.convR)*D2R, cw=Math.cos(dw), sw=Math.sin(dw);
    // velocità del punto ruota (telaio auto), poi nel riferimento della ruota sterzata
    const px=vx - r*pos[i][1], py=vy + r*pos[i][0];
    const wx=px*cw+py*sw, wy=-px*sw+py*cw;
    // angolo di deriva; sotto 1,5 m/s il denominatore è bloccato per evitare che "esploda"
    // più la spinta del camber: vale come qualche decimo di grado di deriva in più (a ruota ferma non c'è)
    const alpha=Math.atan2(wy, Math.max(Math.abs(wx),1.5))+P.camS*SPINTA_CAMBER*pende[i]*Math.min(1,Math.abs(wx)/3);
    const presa=gripCamber(pende[i]/D2R,tyre(alpha,inT)), Fmax=Fdritta*presa;
    const R=ruote[i]; R.terr=terr; R.TR=TR; R.inT=inT; R.Fmax=Fmax; R.cw=cw; R.sw=sw; R.px=px; R.py=py; R.wx=wx; R.wy=wy; R.alpha=alpha; R.presa=presa;
  }
  const libere=pattinata(drive,split,FxReq,dt);
  if(libere.tc) tcOn=true;
  for(let i=0;i<4;i++){
    const front=i<2, {terr,TR,inT,Fmax,cw,sw,px,py,wx,wy,alpha}=ruote[i], pat=libere.on[i];
    let fx=FxReq[i];
    if(!front && input.hand) fx=-Math.sign(wx)*Fmax*P.handG;       // ruote posteriori bloccate
    // Controllo trazione: la spinta non supera una quota del grip, così resta margine per curvare
    if(P.tc>0 && fx*wx>0 && !(!front&&input.hand)){ const quota=quotaTC(P.tc), curva=P.tcCurva*quotaCurva(P.tc); let lim=Fmax*(1-0.3*P.tc);
      if(quota<1) lim=Fmax-(Fmax-lim)*quota;                         // sotto il 60% previene solo in parte: il resto lo lascia al tuo piede
      /* PRIORITÀ ALLA CURVA: la gomma ha un grip solo, da dividere tra spinta e tenuta di lato (cerchio d'attrito: spinta² + laterale² ≤ grip²).
         Senza, a gas aperto la spinta se ne prende fino all'82% e di lato ne resta poco più di metà: il retro parte. Con, prima la curva e al motore quello che avanza */
      if(curva>0){ const lat=Math.min(0.97,Math.abs(tyre(alpha,inT))); lim=Math.min(lim,Fmax*(1-curva+curva*Math.sqrt(1-lat*lat))); }
      if(Math.abs(fx)>lim){ if(!pat||quota>=1) tcOn=true; fx=Math.sign(fx)*lim; } }       // ruota che pattina entro il concesso: la spia resta spenta
    // ABS: in frenata non lascia superare l'85% del grip, così la ruota non si blocca e resta margine per curvare
    // ABS con priorità alla curva: prima tiene la forza laterale che serve, poi frena con il grip che avanza
    // (cerchio d'attrito: laterale² + frenata² ≤ grip²). Senza curva frena fino al 92% del grip, senza bloccare.
    // ABS: 1 = classico (frena fino all'85% del grip, senza bloccare)
    //      2 = con priorità alla curva (prima la forza laterale che serve, poi frena con quello che avanza)
    if(P.abs && !(!front&&input.hand) && fx*wx<0){
      let lim=P.absL*Fmax;
      if(P.abs===2){ const lat=Math.min(0.9,Math.abs(tyre(alpha,inT))); lim=Fmax*Math.min(0.92,Math.sqrt(Math.max(0,1-lat*lat))); }
      if(input.brake>0 && Math.abs(pedale[i])>lim && Fmax>1 && sp>1.5) absOn=true;
      fx=Math.max(-lim,Math.min(lim,fx));
    }
    // ruota bloccata: la soglia per ripartire è più bassa di quella per bloccarsi
    const tiene=Fmax*(inT?P.teSl:P.lockG), frena=input.brake>0 && pedale[i]*wx<0 && !P.abs && !(!front&&input.hand) && sp>0.5;
    const ferma=frena && Math.abs(pedale[i])>(bloccata[i]>0.5?tiene:Fmax);
    bloccata[i]=Math.max(0,Math.min(1,bloccata[i]+(ferma?dt:-dt)/P.lockT));
    /* voce 51: se la ruota non può pattinare (controllo trazione pieno) la spinta resta comunque sotto il tetto della deriva */
    if(P.combX>0&&!pat&&!(!front&&input.hand)){ const cap=tetto(i,fx); if(Math.abs(fx)>cap) fx=Math.sign(fx)*cap; }
    const spin=pat||Math.abs(fx)>Fmax;
    fx=Math.max(-Fmax,Math.min(Fmax,fx));
    // cerchio d'attrito: il grip speso in spinta o frenata non è disponibile per curvare
    const room=Fmax>0?Math.sqrt(Math.max(0,1-(fx/Fmax)**2)):0;
    let fy=-Fmax*tyre(alpha,inT)*room;
    /* ruota ferma che striscia: la forza è sempre contro il verso in cui la gomma si sposta, comunque sia girato lo sterzo.
       Davanti bloccate = l'auto tira dritto; dietro bloccate = il retro non ha più tenuta di lato e parte in testacoda */
    if(pat){ fx=libere.fx[i]; fy=libere.fy[i]; }                     // ruota che pattina: le forze le ha già decise l'attrito, non il motore
    if(bloccata[i]>0){ const b=bloccata[i], v=Math.max(0.5,Math.hypot(wx,wy)); fx+=b*(-tiene*wx/v-fx); fy+=b*(-tiene*wy/v-fy); }
    // dalla ruota al telaio dell'auto, più la resistenza del fondo (erba, ghiaia)
    const gr=car.air?0:1, cx=fx*cw-fy*sw - gr*TR.roll*px, cy=fx*sw+fy*cw - gr*TR.roll*0.5*py;
    Fx+=cx; Fy+=cy; Mz+=pos[i][0]*cy-pos[i][1]*cx;
    // cordolo: colpi casuali alla scocca, proporzionali alla velocità
    if(terr===KERB && sp>3){ const kick=(Math.random()-0.3)*sp*0.9*dt; car.dphi+=(pos[i][1]>0?-1:1)*kick; car.dth+=(front?-1:1)*kick*0.4; }
    /* quanto sei vicino al massimo: fino a 1 è la parte di grip usata, oltre 1 di quanto hai superato il limite (angolo o spinta) */
    const x=Math.hypot(Math.abs(alpha)/(Math.max(1,P.tPeak)*D2R*(inT?P.tePk:1)),Fmax>1?pat?1+Math.abs(sc[i])/5:FxReq[i]*fx>0?Math.min(Math.abs(FxReq[i]),Math.abs(fx))/Fmax:0:0);
    const uso=Fmax>1?Math.hypot(fx,fy)/Fmax:0;
    /* CALORE: kilowatt bruciati dalla gomma che striscia = forza × velocità con cui scivola sull'asfalto. Decide quanto fumo esce.
       bloccata: scivola alla velocità dell'auto · di traverso: la parte di velocità laterale OLTRE l'angolo di picco · pattina: quanto il battistrada corre più
       dell'asfalto. Fino al picco la gomma in curva si torce ma l'impronta resta appoggiata: lavora, si scalda, non fuma. Contarla intera faceva
       fumare la parabolica a 250 km/h con l'auto che teneva (105 kW). Con l'ABS o il controllo trazione la ruota quasi non scivola: niente fumo, come nella realtà */
    const bl=!front&&input.hand?1:bloccata[i], tutta=Math.max(bl,pat?Math.min(1,Math.abs(sc[i])/2):0), picco=Math.max(1,P.tPeak)*D2R*(inT?P.tePk:1),
      oltre=Math.max(0,Math.abs(wy)-Math.abs(wx)*Math.tan(picco)), scivola=Math.hypot(bl?wx*bl:sc[i],oltre+(Math.abs(wy)-oltre)*tutta);
    out.push({camber:(i%2?1:-1)*pende[i]/D2R,presa:ruote[i].presa,kW:Math.hypot(fx,fy)*scivola/1000,blocco:Fmax>1?(!front&&input.hand?1:bloccata[i]):0,limite:Fmax>1?(x<=1?uso:x):0,sc:sc[i],gira:(wx+sc[i])*(1-bl),slit:slittamento(i,alpha,FxReq[i],Fmax,wx,inT,sc[i])*Math.min(1,(sp+Math.abs(sc[i]))/3),Fz:Fz[i],alpha,use:uso,cx,cy,spin,terr});
    GOMME[i].fx=fx; GOMME[i].fy=fy; GOMME[i].Fmax=Fmax;
  }
  // resistenze: rotolamento e aria
  Fx -= resistenza(vx,sp,stato.aria,!car.air); Fy -= resistenza(vy,sp,stato.aria,false);
  // pianale che striscia: attrito acciaio su asfalto (≈0,45) contro il moto
  const fl=flF+flR; if(fl>0 && sp>0.3){ Fx-=0.45*fl*vx/sp; Fy-=0.45*fl*vy/sp; }
  // gravità lungo la pendenza: in salita frena, in discesa spinge
  { const fgx=-m*g*gx, fgy=-m*g*gy; Fx+=fgx*c+fgy*s; Fy+=-fgx*s+fgy*c; }
  // rete anti-testacoda: oltre "spinAngle" gradi di traverso, una coppia frena la rotazione che lo aumenta
  if(P.spinGuard>0 && sp>3 && !inAria){ const beta=Math.atan2(vy,Math.abs(vx)), ex=Math.abs(beta)-P.spinAngle*D2R;
    if(ex>0 && beta*r<0) Mz+=-P.spinGuard*Math.min(1,ex*3)*Izz*5*r; }

  /* FRENO ALLA SBANDATA. Oltre il picco la gomma dietro non tira di più se l'auto si mette ancora più di traverso: niente la riporta indietro, e il retro scappa finché non interviene la rete, a 32°.
     Qui una coppia si oppone alla rotazione che AUMENTA il traverso, e solo a quella: parte dal picco della gomma ed è piena 5° dopo. Non raddrizza l'auto da sola e non toglie gas.
     Per fare drift va a zero. Sulla terra il picco è più lontano, e parte più tardi */
  if(P.frenoSb>0 && sp>5 && !inAria){ const beta=Math.atan2(vy,Math.abs(vx)), ex=Math.abs(beta)-P.tPeak*D2R*(suTerra(2)?P.tePk:1);
    if(ex>0 && beta*r<0) Mz+=-P.frenoSb*Math.min(1,ex*12)*Izz*5*r; }

  /* RETRO PROGRESSIVO. Quello che non si riesce a riprendere non è il traverso grande: è il traverso che arriva, o che torna indietro, di scatto.
     P.sbVel è quanti gradi al secondo può cambiare il traverso senza che nessuno intervenga; il di più viene smorzato da una coppia, in andata e al rientro (il colpo di frusta).
     Non c'è un limite di angolo: gas, freno e peso fanno girare l'auto quanto vuoi, solo con più gradualità. Lo sterzo non viene toccato. 100 = libera, come prima.
     Il traverso cambia perché la direzione di marcia curva (forza di lato / velocità) e perché il muso ruota (r): la differenza è la sua velocità.
     Entra graduale tra 30 e 50 km/h: più piano, girando stretto, il traverso cambia in fretta anche senza sbandare, e smorzarlo spingerebbe il muso dentro la curva */
  if(P.sbVel<100 && sp>8.3 && !inAria){ const bd=(vx*Fy-vy*Fx)/(m*sp*sp)-r, ex=Math.abs(bd)-P.sbVel*D2R; if(ex>0) Mz+=Math.sign(bd)*Math.min(1.5,ex)*SMORZA*Izz*Math.min(1,(sp-8.3)/5.6); }

  // accelerazioni nel telaio auto (quello che misurerebbe un accelerometro)
  const ax=Fx/m, ay=Fy/m;

  // --- Integrazione (Eulero semi-implicito)
  const ox=car.x, oy=car.y;
  car.vx += (c*Fx - s*Fy)/m*dt;
  car.vy += (s*Fx + c*Fy)/m*dt;
  car.r  += Mz/Izz*dt;
  car.h  += car.r*dt;
  car.x  += car.vx*dt; car.y += car.vy*dt;
  // rollio e beccheggio: massa-molla-smorzatore spinti dalle accelerazioni
  /* ruota vera: a far beccheggiare è la differenza di quota tra le ruote davanti e quelle dietro, non quanto sono schiacciate tutte insieme. Le due molle lavorano una contro l'altra: la coppia è quella di due molle in serie */
  const serie=(x,y)=>x*y/Math.max(1,x+y);
  car.dphi += (m*ay*P.cgH - KrF*(car.phi+rrF) - KrR*(car.phi+rrR) - CrF*(car.dphi+drrF) - CrR*(car.dphi+drrR))/Ixx*dt; car.phi += car.dphi*dt;
  car.dth  += ((vera?-m*ax*P.cgH - Kp*car.th - Cp*car.dth - 2*stato.L*(serie(P.springF,P.springR)*(rF-rR)+serie(P.dampF,P.dampR)*(drF-drR)):-m*ax*P.cgH - Kp*(car.th+pR) - Cp*(car.dth+dpR)) - flF*a + flR*b + piegaAla*stato.L)/Iyy*dt;   car.th  += car.dth*dt;   // pianale davanti → muso su
  car.dzb  += (hvF+hvR+flF+flR-alaT)/m*dt;                                                car.zb  += car.dzb*dt;
  // limite di sicurezza: oltre 10 cm "dentro" l'asfalto la scocca si ferma comunque
  const zFloor=Math.min(suF-(clr-cedF),suR-(clr-cedR))-0.10; if(car.zb<zFloor){ car.zb=zFloor; if(car.dzb<0) car.dzb*=-0.2; }
  car.a0=a+0.2; car.b0=b+0.2;
  tel.floor=fl; tel.floorF=flF; tel.floorR=flR; tel.bumpIn=bumpIn; tel.bumpOn=(bsF>0)||(bsR>0); tel.tampF=btF; tel.tampR=btR; tel.schF=bsF/P.bsLF; tel.schR=bsR/P.bsLR;   // forza (N) e schiacciamento (1 = tutto, oltre = metallo)
  if(bumpIn>0.25){ EV.bump=Math.max(EV.bump,bumpIn); EV.bumpT=stato.simT; }
  if(fl>0){ EV.floor=Math.max(EV.floor,fl); EV.floorT=stato.simT; EV.floorSide=flF>=flR?1:-1; }
  // da ferma e senza comandi: ferma davvero
  if(sp<0.08 && !input.gas && !input.brake && !car.air){car.vx=0;car.vy=0;car.r*=0.9;}
  /* VOLO: solo gravità in verticale; l'auto ruota piano col muso in giù.
     ATTERRAGGIO: la velocità verticale rispetto al suolo finisce tutta nelle sospensioni (e nei tamponi, se è tanta). */
  tel.land=0;
  if(car.air){
    car.vz-=(g+alaT/m)*dt; car.z+=car.vz*dt; car.airT+=dt;
    // assetto in volo: segue in parte la traiettoria (muso su in salita, muso giù in caduta), senza scatti
    /* sotto 1 m/s (un'auto lasciata cadere da ferma, nel garage) non c'è una traiettoria da seguire: l'auto resta piatta. In pista si decolla solo sopra i 6 m/s */
    { const sv=Math.hypot(car.vx,car.vy), aim=sv>1?0.6*Math.atan(car.vz/sv):0; car.ap+=(aim-car.ap)*Math.min(1,dt*4); }
    const hN=Hm(car.x,car.y); car.airH=Math.max(car.airH,car.z-hN);
    if(car.z<=hN){
      const ngx=(Hm(car.x+1,car.y)-Hm(car.x-1,car.y))/2, ngy=(Hm(car.x,car.y+1)-Hm(car.x,car.y-1))/2;
      const vzG=ngx*car.vx+ngy*car.vy, vrel=Math.max(-14,car.vz-vzG);
      const pg=Math.atan(ngx*Math.cos(car.h)+ngy*Math.sin(car.h));  // pendenza del suolo lungo il muso
      car.air=false; car.z=hN; car.vz=vzG; car.rdOK=false;
      car.dzb+=vrel;                                                 // la scocca continua a scendere: le molle la fermano
      // quello che resta tra assetto di volo e pendenza del suolo lo prende il beccheggio (muso più alto → tocca prima il retro)
      car.dth+=Math.max(-1.2,Math.min(1.2,(pg-car.ap)*-4));
      tel.land=vrel; if(!stato.altra) stato.lastLand={v:vrel,t:car.airT,h:car.airH,at:stato.simT};
      if(-vrel>1.5&&!stato.altra) ganci.atterraggio(vrel);
    }
  }

  // --- Pista: dove sono, barriere, limiti
  let hitWall=false;
  if(stato.mode==='pista'){
    let [ix,dist]=nearestIdx(car.x,car.y,stato.trackIdx,40);
    if(dist>HALF+KERBW+GRASSW+12) [ix,dist]=nearestIdx(car.x,car.y,ix,N);
    const prevIdx=stato.trackIdx; stato.trackIdx=ix; if(!stato.altra) lapProgress(prevIdx,ix);      // il cronometro è solo il tuo
    // barriera: se un angolo dell'auto è sulla barriera, torna indietro e rimbalza verso la pista
    const cs=Math.cos(car.h), sn=Math.sin(car.h);
    const CC=CAR(), qw=CC.wid/2-0.06;
    for(const [qx,qy] of [[a+CC.ovF,qw],[a+CC.ovF,-qw],[-b-CC.ovR,qw],[-b-CC.ovR,-qw]]){
      if(terrainAt(car.x+qx*cs-qy*sn, car.y+qx*sn+qy*cs)===WALL){hitWall=true;break;}
    }
    if(hitWall){
      car.x=ox; car.y=oy;
      let nx=CL[ix][0]-car.x, ny=CL[ix][1]-car.y; const nl=Math.hypot(nx,ny)||1; nx/=nl; ny/=nl;  // normale verso la pista
      const vn=car.vx*nx+car.vy*ny;
      if(vn<0){ car.vx-=1.35*vn*nx; car.vy-=1.35*vn*ny; }
      car.vx*=0.8; car.vy*=0.8; car.r*=0.4; car.x+=nx*0.05; car.y+=ny*0.05;
    }
    // limiti della pista: tutte e quattro le ruote fuori da asfalto e cordoli = giro non valido
    if(!stato.altra && lap.active && out.every(o=>fuori(o.terr))) lap.valid=false;
  }
  if(!stato.altra) stato.simT+=dt;

  Object.assign(tel,{out,vx,vy,ax,ay,FzF:Fz[0]+Fz[1],FzR:Fz[2]+Fz[3],a,b,hitWall,escW,tcOn,lf,slope:(gx*c+gy*s)*100,bump:Math.max(...rd.map(Math.abs))});
  if(escW>=0) aidT.esc=stato.simT; if(tcOn) aidT.tc=stato.simT; if(absOn) aidT.abs=stato.simT; if(hitWall) aidT.wall=stato.simT;
}
