import { stato } from './stato.js';
import { P, D2R, tyre, montaP, concessoTC } from './parametri.js';
import { tras, oltreGiri, motoreNuovo, salvaMotore, montaMotore } from './motore.js';
import { TERRA } from './pista.js';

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

export let EV={crepa:0,buca:0,muro:0,bump:0,bumpT:-9,floor:0,floorT:-9,floorSide:1,hit:0,hitT:-9};   // eventi brevi della fisica, raccolti tra un fotogramma e l'altro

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
/* ruota motrice fermata dal motore in una scalata fuori giri: 0 = gira con la strada, 1 = ferma. Stride, segna l'asfalto e fa vibrare il controller come una ruota bloccata */
const trascinata=(i,sc,wx)=>oltreGiri&&sc<0&&wx>1?tra01(-sc/wx):0;
function slittamento(i,alpha,fxReq,Fmax,wx,terra,sc){
  if(Fmax<1) return 0;                                  // ruota per aria o scarica: non tocca, non striscia
  if(i>1 && input.hand) return 1;
  const x=Math.abs(alpha)/(Math.max(1,P.tPeak)*D2R*(terra?P.tePk:1)), lato=0.85*tra01((x-0.55)/2.95);
  const chiesta=Math.abs(fxReq)/Fmax;                   // forza richiesta da freno o motore, rispetto al grip che c'è
  const lungo=fxReq*wx<0 ? (P.abs?0.75*tra01((chiesta-0.80)/0.2):Math.max(bloccata[i],0.6*tra01((chiesta-0.9)/0.1)))
    : 0.45*tra01(Math.abs(sc)/0.6)+0.55*tra01(Math.abs(sc)/8);
  return Math.max(lato,lungo,trascinata(i,sc,wx));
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
  /* FUORI GIRI: scalata sbagliata col cambio manuale. Qui il controllo trazione non salva nessuno, a qualunque livello (Lorenzo, 27 dicembre 2026): le ruote motrici possono bloccarsi
     e l'auto si scompone. Torna al lavoro appena la velocità dell'auto rientra nei giri. Il limite resta quello delle gomme */
  const tc=oltreGiri?0:P.tc;
  const sc=tras.sc, on=lib.on; let dF=drive*split[0]/2, dR=drive*split[1]/2; lib.tc=false; on.fill(false);
  /* quanto lascia pattinare il controllo trazione a questo livello (m/s); lascia = la ruota è libera di staccarsi, come da spento */
  const motrice=i=>split[i>1?1:0]>0&&!(i>1&&input.hand);
  let vAuto=0, lato=0; if(tc>0) for(let i=0;i<4;i++) if(motrice(i)&&ruote[i].Fmax>=1){ vAuto=Math.max(vAuto,Math.abs(ruote[i].wx)); lato=Math.max(lato,Math.min(1,Math.abs(tyre(ruote[i].alpha,ruote[i].inT)))); }
  const concesso=tc>0?concessoTC(vAuto,lato):0, lascia=tc<=0||concesso>0;
  /* strada veloce, quasi sempre: tutte le ruote fanno presa e nessuna riceve più del suo grip. Non c'è niente da calcolare */
  let calma=true, tutteInAria=true;
  for(let i=0;i<4;i++){ if(!motrice(i)){ sc[i]=0; continue; }
    const F=ruote[i].Fmax; if(F>=1) tutteInAria=false;
    if(sc[i]!==0||F<1||lascia&&Math.abs(FxReq[i])>tetto(i,FxReq[i])) calma=false; }
  if(calma) return lib;
  if(tc>0&&!tutteInAria){
    for(let i=0;i<4;i++) if(ruote[i].Fmax<1) sc[i]=0;                            // ruota sollevata da sola: la tiene ferma col freno, così l'altra continua a tirare
    /* il controllo trazione chiude il gas se trova una ruota già lanciata (per esempio dopo un salto). In aria non può farci niente */
    if(lascia){ /* chiude il gas in proporzione, dal 60% dello scivolamento concesso; un po' oltre il limite è tutto chiuso.
         Farlo gradualmente conta: gas tutto aperto o tutto chiuso farebbe saltellare la ruota */
      /* guarda la media delle motrici, pesata con la presa di ognuna: la ruota interna scarica che corre da sola la tiene il suo freno (più sotto),
         come il «differenziale elettronico» delle auto vere, e il gas resta aperto per quella esterna */
      let corre=0; { let s=0, m=0; for(let i=0;i<4;i++) if(motrice(i)&&ruote[i].Fmax>=1){ const pe=ruote[i].Fmax*split[i>1?1:0]; s+=pe*Math.max(0,sc[i]*Math.sign(drive)); m+=pe; } corre=m>0?s/m:0; }
      let taglio=Math.min(1,Math.max(0,(corre-0.6*concesso)/(0.5*concesso+0.3)));
      /* e anticipa: la spinta oltre il grip non deve poter lanciare la ruota al limite in meno di 4 passi. Serve in partenza, quando la frizione slitta e la ruota,
         senza il peso del motore, schizzerebbe oltre prima ancora che il gas si chiuda */
      const peso=P.jRuo/(P.rRuota*P.rRuota)+tras.peso/2, spunto=peso*Math.max(0,concesso-corre)/(4*dt);
      for(let i=0;i<4;i++) if(motrice(i)&&ruote[i].Fmax>=1) taglio=Math.max(taglio,1-(ruote[i].Fmax+spunto)/Math.max(1,Math.abs(i<2?dF:dR)));
      if(drive&&taglio>0){ for(let i=0;i<4;i++) FxReq[i]-=taglio*(i<2?dF:dR); drive*=1-taglio; dF*=1-taglio; dR*=1-taglio; lib.tc=true; } }
    else if(drive&&sc.some(v=>v*drive>0)){ for(let i=0;i<4;i++) FxReq[i]-=i<2?dF:dR; drive=0; lib.tc=true; } }
  const q=quoteCoppia(split,sc,Math.sign(drive)), fr=FxReq.map((f,i)=>drive?f-(i<2?dF:dR):f);      // quello che chiedono freni ed ESC a ogni ruota
  if(tc>0&&concesso>0&&drive) for(let i=0;i<4;i++){ if(!motrice(i)||ruote[i].Fmax<1) continue;      // freno sulla singola ruota che corre più del concesso: al massimo quanto la spinta che riceve
    /* più debole ai livelli bassi (pieno dal 60 % in su): frenando la ruota interna la spinta passa a quella esterna, che perde la presa di lato, e al 10 % il retro partiva più che a TC spento */
    const troppo=Math.min(1,tc/0.6)**2*Math.min(1,Math.max(0,(sc[i]*Math.sign(drive)-concesso)/(0.5*concesso+0.3))); if(troppo>0){ fr[i]-=troppo*q[i]*drive; lib.tc=true; } }
  let qualcuna=false;
  for(let i=0;i<4;i++){ const F=ruote[i].Fmax; on[i]=motrice(i)&&(sc[i]!==0||(F<1?(tc<=0||tutteInAria)&&drive!==0:lascia&&Math.abs(q[i]*drive+fr[i])>tetto(i,q[i]*drive+fr[i])&&Math.abs(q[i]*drive)>Math.abs(fr[i]))); qualcuna=qualcuna||on[i]; }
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
  /* fuori giri: il motore può fermare una ruota, non farla girare all'indietro. Senza, il differenziale scaricava tutto sulla ruota interna: sulla Delizia finiva a 20 m/s in retromarcia */
  if(oltreGiri) for(let i=0;i<4;i++) if(motrice(i)&&ruote[i].wx>0) sc[i]=Math.max(sc[i],-ruote[i].wx);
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
export const nuovaAuto=p=>({car:{...ZERO,rd:[0,0,0,0]},tel:{},input:{gas:0,brake:0,left:0,right:0,hand:0},aidT:{esc:-9,tc:-9,wall:-9,abs:-9},EV:{...EV,crepa:0,buca:0,muro:0,bump:0,floor:0,hit:0},
  bloccata:[0,0,0,0],P:p,mot:motoreNuovo(),L:p.wb,T:p.tr,idx:0,staccata:false,aria:1,prevW:null});
let sopra=TUA;
function smonta(A){ A.bloccata=bloccata; A.P=P; salvaMotore(A.mot); A.L=stato.L; A.T=stato.T; A.idx=stato.trackIdx; A.staccata=stato.staccata; A.aria=stato.aria; A.prevW=stato.prevW; }
function monta(A){ car=A.car; tel=A.tel; input=A.input; aidT=A.aidT; EV=A.EV; bloccata=A.bloccata; montaP(A.P); montaMotore(A.mot);
  stato.L=A.L; stato.T=A.T; stato.trackIdx=A.idx; stato.staccata=A.staccata; stato.aria=A.aria; stato.prevW=A.prevW; sopra=A; stato.altra=A!==TUA; }
export function conAuto(A,fn){ if(A===sopra) return fn(); const B=sopra; smonta(B); monta(A); try{ return fn(); } finally{ smonta(A); monta(B); } }
export const idxDi=A=>A===sopra?stato.trackIdx:A.idx;      // a che metro della pista è un'auto
/* MEMORIA DEL PASSO, per il riavvolgimento (riavvolgi.js). Oltre a car e tel, la fisica ricorda poche cose da un passo all'altro:
   quali ruote sono bloccate. Senza rimetterle, l'auto riavvolta partirebbe con le ruote
   "bloccate" di 3 secondi dopo. Vale solo per la tua auto e fuori dalla gara, dove nessuno smonta e rimonta le auto. */
export const memoriaPasso=()=>({bloccata:[...bloccata]});
export function rimettiPasso(m){ bloccata=[...m.bloccata]; }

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

/* IL PASSO DI SIMULAZIONE lo fa il motore 3D (js/fisica3d.js), con le gomme, gli aiuti e il motore di qui.
   Si registra da solo in stato.passo3d quando main.js lo importa: così questo file non lo importa e le dipendenze restano in un verso solo.
   Fino al 24 dicembre 2026 qui c'era anche il motore «piano» (auto su un piano, niente ribaltamento): tolto per scelta di Lorenzo, resta nella storia di git (voce 81) */
export { ruote, pattinata, tetto, slittamento, SMORZA, OLTRE, suTerra, bloccata, trascinata };
export const step=dt=>stato.passo3d(dt);
