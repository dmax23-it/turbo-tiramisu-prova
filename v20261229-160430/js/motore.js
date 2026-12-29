import { P, DISEGNO } from './parametri.js';

/* =====================================================================
   MOTORE E CAMBIO
   Il motore dà una COPPIA (quanto forte torce l'albero, in N·m) che dipende dai giri. Il cambio la moltiplica:
     spinta alle ruote (N) = coppia × rapporto della marcia × rapporto finale × rendimento / raggio della ruota
   Marcia corta = moltiplica tanto ma finisce presto; marcia lunga = spinge meno ma arriva lontano. La POTENZA non è un dato in più:
   è coppia × giri, e dice quanta spinta resta quando sei già veloce.
   ===================================================================== */
export const MAXM=8;                                             // marce al massimo
const GIRI_V=60/(2*Math.PI);                                     // da radianti al secondo a giri al minuto
const MINIMO=900, PUNTI=25;                                      // giri al minimo; punti con cui è descritta la curva
/* Se uno di questi valori cambia, la tabella qui sotto va rifatta. Confronto scritto per esteso: si fa 240 volte al secondo, e un giro su un elenco di nomi costava un sesto di tutta la fisica */
let V={}, T=null;
const stessoDisegno=()=>{ if(V.cDis!==P.cDis) return false; if(P.cDis) for(const k of DISEGNO) if(V[k]!==P[k]) return false; return true; };
const uguali=()=>V.cMax===P.cMax&&V.cGiri===P.cGiri&&V.cBassi===P.cBassi&&V.cAlti===P.cAlti&&V.rpmMax===P.rpmMax&&V.rFin===P.rFin
  &&V.rRuota===P.rRuota&&V.rend===P.rend&&V.nM===P.nM&&V.r1===P.r1&&V.r2===P.r2&&V.r3===P.r3&&V.r4===P.r4
  &&V.r5===P.r5&&V.r6===P.r6&&V.r7===P.r7&&V.r8===P.r8&&stessoDisegno();

/* LA CURVA È UN ELENCO DI PUNTI [giri, N·m]. Oggi li calcolano i cursori: sale dai bassi fino al picco, poi cala verso il regime massimo.
   La fisica legge solo i punti, quindi una curva disegnata a mano (P.cDis) cambia questa funzione e nient'altro. */
/* Disegno: nove punti trascinati col mouse, uniti da una linea morbida (Catmull-Rom) che non esce mai dall'altezza dei due punti vicini: niente gobbe che nessuno ha disegnato */
export const NODI=9;
function disegnata(i){ const x=i/(PUNTI-1)*(NODI-1), k=Math.min(NODI-2,x|0), t=x-k, q=j=>P['cd'+Math.max(0,Math.min(NODI-1,j))], a=q(k-1), b=q(k), c=q(k+1), d=q(k+2);
  const y=b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a))); return Math.max(.02,Math.min(b,c),Math.min(Math.max(b,c),y)); }
export function curva(){
  if(P.cDis) return Array.from({length:PUNTI},(_,i)=>[P.rpmMax*i/(PUNTI-1),P.cMax*disegnata(i)]);
  const picco=Math.min(P.cGiri,P.rpmMax-200), c=[];
  for(let i=0;i<PUNTI;i++){ const n=P.rpmMax*i/(PUNTI-1), x=n<picco?(picco-n)/(picco-1000):(n-picco)/(P.rpmMax-picco), lato=n<picco?P.cBassi:P.cAlti;
    c.push([n,P.cMax*Math.max(0.1,1-(1-lato)*x*x)]); }
  return c;
}
/* La tabella pronta per la fisica: curva, rapporti totali, punti di cambiata, potenza massima */
export function motore(){
  if(T&&uguali()) return T;
  V={...P};
  const punti=curva(), tot=[], su=[];
  for(let m=1;m<=P.nM;m++) tot.push(P['r'+m]*P.rFin);
  T={punti,tot,su,maxN:P.rpmMax};
  /* QUANDO CAMBIARE: appena la marcia dopo spinge più di questa; se non succede mai, poco prima del limitatore */
  for(let m=0;m<tot.length-1;m++){ let n=P.rpmMax*0.5; const r=tot[m+1]/tot[m];
    while(n<P.rpmMax*0.97 && coppiaA(n)>=coppiaA(n*r)*r) n+=20;
    su.push(Math.min(n,P.rpmMax*0.97)); }
  T.kW=0; for(let n=1000;n<=P.rpmMax;n+=20){ const k=coppiaA(n)*n/GIRI_V/1000; if(k>T.kW){ T.kW=k; T.kWgiri=n; } }
  return T;
}
/* coppia a gas spalancato: tra un punto e l'altro si va in linea retta */
export function coppiaA(n){ const p=T.punti, x=Math.max(0,Math.min(p.length-1.0001,n/T.maxN*(p.length-1))), i=x|0; return p[i][1]+(p[i+1][1]-p[i][1])*(x-i); }
/* TURBO. La curva coppiaA è quella che si misura al banco, a turbo carico. Una parte (P.tuQ) la mette il turbo, il resto è il motore «scarico»: ai bassi, dove la curva sta già
   sotto quello che il motore farebbe da solo, il turbo non aggiunge niente. Così il ritardo non si conta due volte con cBassi.
   tras.u = quanto gira la ventola, da 0 a 1: sale in tuT secondi e scende in tuGiu. tras.p = pressione che ne esce: u elevato alla k. Con k=1 cresce dritta (progressivo),
   con k=4 per metà del tempo non succede quasi niente e poi arriva tutta insieme (la botta), ma il tempo totale è lo stesso */
export function scaricaA(n){ const c=coppiaA(n), q=1-P.tuQ; return n<P.cGiri?Math.min(c,P.cMax*q):c*q; }
function soffia(n,gas,dt){ const k=1+3*P.tuB, flusso=P.tuPien>P.tuGiri?Math.max(0,Math.min(1,(n-P.tuGiri)/(P.tuPien-P.tuGiri))):n>=P.tuGiri?1:0;
  const fin=(flusso*Math.min(1,gas/0.7))**(1/k);                       // dal 70% di gas in su la ventola riceve tutto quello che serve
  tras.u=tras.u<fin?Math.min(fin,tras.u+dt/P.tuT):Math.max(fin,tras.u-dt/P.tuGiu); tras.p=tras.u**k;
  tras.l+=(tras.p-tras.l)*Math.min(1,dt/0.9); }                         // la stessa pressione, ma pigra: vedi LA BOTTA
/* LA BOTTA. Senza, il turbo può solo togliere: arriva e riporta alla coppia del banco, mai sopra, e la schiena non sente niente (Lorenzo, 23 dicembre 2026).
   Se la pressione sale più in fretta di quanto la valvola che la limita riesca ad aprirsi, per circa un secondo la supera. Qui: quanto p è davanti alla sua copia pigra, tras.l.
   Turbo già carico = le due sono uguali = nessuna botta: bisogna averlo lasciato scaricare */
const botta=()=>1+P.tuPic*Math.max(0,Math.min(1,(tras.p-tras.l)/0.7));
/* DUE TURBO IN SEQUENZA: il piccolo lavora da solo ai bassi; quando entra il secondo, un po' d'aria serve a riempire lui e la pressione cala per un attimo di giri (±350) */
const passaggio=n=>P.tu2>0?1-P.tu2C*Math.exp(-(((n-P.tu2)/350)**2)):1;
const giri=(v,m)=>Math.abs(v)/P.rRuota*T.tot[m-1]*GIRI_V;                                 // uso interno: tabella già controllata
export const giriA=(v,m)=>{ motore(); return giri(v,m); };                      // giri del motore a v m/s in marcia m
export const velA=(n,m)=>n/GIRI_V*P.rRuota/motore().tot[m-1];                              // e il contrario
export const spintaA=(n,m)=>{ const t=motore(); return coppiaA(n)*t.tot[m-1]*P.rend/P.rRuota; };   // newton alle ruote, gas spalancato

/* MARCIA GIUSTA per una curva a v m/s: la più bassa che resta sotto l'86% dei giri di cambiata. Così a centro curva il motore è già
   su di giri e hai ancora margine per riaprire il gas prima di cambiare. Una marcia più alta = uscita fiacca */
const SCALA=0.86, SCALA_PIANO=0.72;
export function marciaPer(v){ const t=motore(); let m=t.tot.length; while(m>1 && giriA(v,m-1)<t.su[m-2]*SCALA) m--; return m; }

/* STATO DELLA TRASMISSIONE: m marcia inserita, cambia = secondi che mancano alla fine della cambiata (frizione aperta: niente spinta),
   giri = giri del motore secondo la fisica, coppia = N·m in questo istante
   sc = di quanti m/s il battistrada di ogni ruota corre più dell'asfalto (0 = fa presa, positivo = pattina, negativo = gira troppo piano)
   peso = chili che il motore "pesa" sul bordo delle ruote: vedi sotto
   w = giri del motore mentre è staccato dalle ruote (0 = attaccato), fr = N·m che passano dalla frizione mentre slitta, giu = l'ultima marcia chiesta a mano era una scalata: vedi STRAPPO
   sta, wl, att = partenza coi giri scelti da te: a che punto è, giri del motore, quanto ha già attaccato la frizione (0-1): vedi PARTENZA */
export let tras={m:1,cambia:0,giri:MINIMO,coppia:0,sc:[0,0,0,0],peso:0,u:0,p:0,l:0,w:0,fr:0,giu:0,sta:0,wl:0,att:0,fg:0};
/* in gara ogni auto ha il suo motore: tabella e stato del cambio si mettono da parte e si rimontano (conAuto in fisica.js) */
export const motoreNuovo=()=>({V:{},T:null,tras:{m:1,cambia:0,giri:MINIMO,coppia:0,sc:[0,0,0,0],peso:0,u:0,p:0,l:0,w:0,fr:0,giu:0,sta:0,wl:0,att:0,fg:0}});
export function salvaMotore(M){ M.V=V; M.T=T; M.tras=tras; }
export function montaMotore(M){ V=M.V; T=M.T; tras=M.tras; }
export function azzeraCambio(){ LEVA.chieste=0; Object.assign(tras,{m:1,cambia:0,giri:MINIMO,coppia:0,sc:[0,0,0,0],peso:0,u:0,p:0,l:0,w:0,fr:0,giu:0,sta:0,wl:0,att:0,fg:0}); }

/* FRENO MOTORE, in N·m, a n giri e gas chiuso. Sotto i 1500 giri la frizione si apre e il freno sfuma.
   fMotT 0 = quello di sempre: una retta, fMot × coppia massima al regime massimo.
   Le formule partono dalla «pressione media di attrito» (bar): quanta pressione sui pistoni si perde per farlo girare. Per la cilindrata diventa coppia.
   fMotT 1 = formula A (Chen-Flynn, coefficienti di un 2 litri a benzina, x-engineer.org): una parte fissa, una che cresce coi giri, poco quadrato
   fMotT 2 = formula B (quattro cilindri trascinato, letta solo in un riassunto: dergipark 1989326): il quadrato pesa di più, in alto si impenna */
export function frenoMotore(n){ const chiusa=Math.max(0,Math.min(1,(n-MINIMO)/600)); if(!P.fMotT) return P.fMot*P.cMax*Math.min(1.2,n/P.rpmMax)*chiusa;
  const s=n/GIRI_V*P.corsa/2000, k=n/1000, bar=P.fMotT===1?0.372+0.05*s+0.00085*s*s:0.97+0.15*k+0.05*k*k;
  return bar*1e5*P.cil/1000/(4*Math.PI)*chiusa; }

/* Un passo del cambio. Restituisce la spinta totale in newton (negativa = freno motore). inAria: le ruote girano libere, non si cambia marcia.
   scappa = m/s in più (o in meno) delle ruote motrici rispetto all'auto. Il motore è attaccato alle RUOTE, non all'auto: se pattinano, sale di giri */
/* CAMBIO MANUALE (P.camMan, voce 8). leva = cambiate chieste e non ancora fatte: positive in su, negative in giù. leva null = automatico (gli avversari, e i piloti delle prove).
   La scalata può mandare il motore FUORI GIRI fino a P.fuori oltre il regime massimo (0,40 = 140 %: da ogni marcia al regime massimo si può scalare di una, tranne la prima); più in là viene rifiutata. Lo ha chiesto Lorenzo il 27 dicembre 2026: prima il limite
   era fisso al 103 %, come la protezione delle auto di oggi, e una scalata cattiva non si poteva sbagliare. In su invece niente aiuti: se non cambi, al regime massimo il limitatore taglia
   e lì resti. Vale anche in volo */
/* FRENO DEL FUORI GIRI, in N·m: oltre il regime massimo gli attriti si impennano e le valvole non chiudono più in tempo: il motore diventa un freno. Cresce in modo ESPONENZIALE da zero
   (al regime massimo) a fuoriF × coppia massima a +20 % (Lorenzo, 27 dicembre 2026; prima era una retta). È una scelta di gioco: negli attriti veri la crescita è circa quadratica, il resto lo fanno le valvole. Vale anche col gas: lì la centralina ha già tagliato la benzina.
   Può fermare le ruote, non farle andare all'indietro: ci pensa pattinata, in fisica.js.
   Frena SOLO le ruote motrici: su una trazione posteriore, in curva, è un mezzo freno a mano. È il prezzo di chi esagera.
   Solo col cambio manuale: l'automatico e gli avversari non ci arrivano e la loro fisica resta identica */
const RIPIDA=8, TETTO_FUORI=6;                             // quanto si impenna la curva; tetto in coppie massime: oltre, la ruota si fermerebbe in un passo solo e il conto balla
export const frenoFuori=n=>n>P.rpmMax?P.cMax*Math.min(TETTO_FUORI,P.fuoriF*(Math.exp(RIPIDA*(n/P.rpmMax-1))-1)/(Math.exp(RIPIDA*.2)-1)):0;
export const LEVA={chieste:0, rifiuto:-9};                 // rifiuto = quando (secondi di simulazione) l'ultima scalata è stata rifiutata
export const chiediMarcia=v=>{ LEVA.chieste=Math.max(-2,Math.min(2,LEVA.chieste*v<0?v:LEVA.chieste+v)); };
function aMano(vx,N,ora){
  if(!LEVA.chieste) return; const su=LEVA.chieste>0; LEVA.chieste-=su?1:-1;
  if(su){ if(tras.m<N){ tras.m++; tras.cambia=P.cambT; tras.giu=0; } }
  else if(tras.m>1){ if(giri(vx,tras.m-1)<P.rpmMax*(1+P.fuori)){ tras.m--; tras.cambia=P.cambT; tras.giu=1; } else { LEVA.chieste=0; LEVA.rifiuto=ora; } }
}
/* PARTENZA COI GIRI SCELTI DA TE (P.parte 1). Tre momenti, in tras.sta:
     1 = frizione premuta: il motore gira da solo e segue il gas, le ruote non ricevono niente (al semaforo, o da fermo con freno e gas insieme)
     2 = la frizione attacca: in P.stacT secondi arriva a tutta la sua tenuta (frizT × coppia massima). Finché slitta, alle ruote va quello che passa dalla FRIZIONE, non quello che
         fa il motore: se passa di più, la differenza la mette il volano e i giri calano. Tanti giri = tanta energia da scaricare = botta, e se la gomma non tiene, pattina
     3 = giri pari, frizione chiusa, ma sotto i giri di partenza automatici: chi è partito con pochi giri si tiene il motore fiacco dei bassi finché non risale
   0 = tutto come prima: la frizione la gestisce il gioco (frizG).
   IL MOTORE A VUOTO: col gas a metà passa metà aria, e i giri salgono solo finché quell'aria basta a vincere gli attriti. Quindi ogni posizione del grilletto ha i suoi giri:
   a metà corsa metà strada tra minimo e regime massimo. Quanto in fretta ci arriva lo decidono coppia e volano; quanto in fretta scende, freno motore e volano.
   Col solo freno motore di serie (basso apposta, per non far partire il retro in curva) da 7.200 a 2.000 ci vogliono più di 4 secondi: vuotoA lo moltiplica, solo a frizione premuta */
const CORSA=800;                                                                     // negli ultimi 800 giri prima del bersaglio la salita si smorza
function aVuoto(n,gas,dt){ const fin=MINIMO+(P.rpmMax-MINIMO)*gas;
  return n<fin?Math.min(fin,n+coppiaA(n)*Math.min(1,(fin-n)/CORSA+.05)/P.jMot*dt*GIRI_V):Math.max(fin,n-P.vuotoA*frenoMotore(Math.max(n,1600))/P.jMot*dt*GIRI_V); }
/* un passo a frizione premuta. Al semaforo la fisica è ferma e la chiama gara.js. Senza carico lo scarico soffia poco: la ventola del turbo non si carica */
export function sgasa(gas,dt){ motore(); if(tras.sta!==1){ tras.sta=1; tras.wl=Math.max(MINIMO,Math.min(P.rpmMax,tras.giri)); /* riparte dai giri che ha: un tocco di freno non lo spegne */ tras.m=1; tras.cambia=0; }
  LEVA.chieste=0;                                                                     // a frizione premuta sei in prima: una marcia chiesta adesso entrerebbe di nascosto al via
  tras.wl=aVuoto(tras.wl,gas,dt); tras.giri=tras.wl; tras.att=tras.peso=tras.coppia=tras.w=0; if(P.turbo) soffia(tras.wl,0,dt); else tras.u=tras.p=tras.l=0; }
/* coppia del motore a gas spalancato, turbo e limitatore compresi */
function piena(n){ let c=coppiaA(n); if(P.turbo){ const s=scaricaA(n); c=s+(c-s)*tras.p*botta()*passaggio(n); } return c*Math.max(0,Math.min(1,(P.rpmMax-n)/60)); }
const SPEGNE=1300;                                                                   // sotto questi giri il piede alza la frizione quel tanto che basta a non spegnere il motore

/* tiene = il pilota sta fermo con freno e gas insieme (lo decide fisica3d.js) */
/* true mentre chi guida a mano corre più di quanto la marcia inserita permetta: lo legge pattinata (fisica.js) subito dopo, per la stessa auto */
export let oltreGiri=false;
export function trasmissione(vx,gas,freno,dt,inAria,staccata,scappa=0,manuale=false,ora=0,tiene=false){
  const t=motore(), N=t.tot.length; if(tras.m>N) tras.m=N; oltreGiri=false;
  /* cambio automatico: guarda la velocità dell'auto, non delle ruote. Se seguisse la pattinata metterebbe la quarta da fermo */
  if(tiene){ sgasa(gas,dt); return 0; }
  /* via il freno, o semaforo spento. Col gas la frizione attacca dai giri che hai; senza gas si torna al solito. Anche se il motore sta ancora salendo e non è arrivato ai giri di partenza
     automatici si torna al solito: hai premuto adesso, non hai scelto pochi giri. Senza questo, il gas dato 3 centesimi prima del verde affogava la partenza (Guido, 27 dicembre 2026) */
  if(tras.sta===1){ const sale=MINIMO+(P.rpmMax-MINIMO)*gas-tras.wl>400&&tras.wl<P.frizG; if(gas>.05&&!sale){ tras.sta=2; tras.att=0; } else tras.sta=0; }
  if(tras.sta&&(tras.cambia>0||tras.m>1||tras.sta===3&&gas<.02||vx<-1||!(P.parte>0))) tras.sta=0;     // cambi marcia, o molli il gas a frizione chiusa: partenza finita
  if(tras.cambia>0) tras.cambia-=dt;
  else if(manuale){ if(giri(vx,tras.m)>P.rpmMax*Math.max(1.25,1.1+P.fuori)) while(tras.m<N && giri(vx,tras.m)>t.su[tras.m-1]) tras.m++;      /* auto messa in pista già lanciata */ else aMano(vx,N,ora); }
  else if(!inAria){ const n=giri(vx,tras.m);
    if(n>P.rpmMax*1.1){ while(tras.m<N && giri(vx,tras.m)>t.su[tras.m-1]) tras.m++; }              // auto messa in pista già lanciata: subito la marcia giusta
    else if(tras.m<N && n>t.su[tras.m-1]){ tras.m++; tras.cambia=P.cambT; }
    /* scala presto in frenata, a gas chiuso prima di una curva e a gas spalancato (per riprendere); in souplesse aspetta giri più bassi */
    else if(tras.m>1 && giri(vx+scappa,tras.m-1)<P.rpmMax*0.95 /* ruote che pattinano: scalando il motore andrebbe fuori giri */ && giri(vx,tras.m-1)<t.su[tras.m-2]*(freno>0.1||gas>0.9||staccata&&gas<0.2?SCALA:SCALA_PIANO)){ tras.m--; tras.cambia=P.cambT; } }
  const ruota=giri(vx+scappa,tras.m), strada=giri(vx,tras.m);
  /* FUORI GIRI: conta la velocità della STRADA, non quella delle ruote. Contando le ruote il freno si spegneva da solo: appena rallentavano, i giri rientravano. Lorenzo chiedeva il 137 %, il motore
     arrivava al 105 %, niente urlo e niente ruote bloccate (registrazione del 27 dicembre 2026, 18:30). È una licenza: nella realtà o il motore urla o le ruote si fermano, qui tutte e due.
     Dura finché l'auto non rientra nei giri di quella marcia e le ruote non hanno ripreso velocità (tras.fg) */
  oltreGiri=manuale&&tras.cambia<=0&&!inAria&&P.fuoriF>0&&(strada>P.rpmMax||tras.fg>0&&scappa<-.5); tras.fg=oltreGiri?1:0;
  const trascina=oltreGiri?frenoFuori(strada):0;
  /* STRAPPO IN SCALATA (P.strap, solo col cambio manuale; 0 = com'era: il motore si allinea ai giri da solo, senza che le ruote se ne accorgano).
     Mentre la frizione è aperta il motore va per conto suo: a gas chiuso cala, col gas sale (è il punta-tacco). Quando la rilasci, le ruote devono portarlo ai giri della marcia
     nuova, e la forza che serve frena le ruote motrici: inerzia del motore × salto di giri ÷ tempo di rilascio. Oltre la tenuta della frizione (frizT) il disco slitta e ci mette di più.
     Il gas spinge il motore anche mentre la frizione attacca: i giri si pareggiano prima e la botta finisce prima. Salendo di marcia niente strappo (tras.giu 0) */
  if(!(P.strap>0&&manuale&&tras.giu&&!inAria&&vx>0)) tras.w=0;
  else if(tras.cambia>0){ if(!(tras.w>0)) tras.w=tras.giri; tras.fr=0;
    tras.w=Math.max(MINIMO,Math.min(P.rpmMax,tras.w+(coppiaA(tras.w)*gas-frenoMotore(tras.w)*(1-gas))/P.jMot*dt*GIRI_V)); tras.giri=tras.w; tras.peso=0; tras.coppia=0; if(P.turbo) soffia(tras.w,0,dt); else tras.u=tras.p=tras.l=0; return 0; }
  else if(tras.w>0){ if(!tras.fr) tras.fr=Math.min(P.frizT*P.cMax,P.jMot*(ruota-tras.w)/GIRI_V/P.strap);
    if(tras.fr<=0||tras.w>=ruota) tras.w=0;                                                  // giri pari (o motore più svelto: salita di marcia, punta-tacco riuscito)
    else { tras.w+=(tras.fr+coppiaA(tras.w)*gas)/P.jMot*dt*GIRI_V; tras.giri=tras.w; tras.peso=0; tras.coppia=-(tras.fr+frenoMotore(tras.w)*(1-gas)+trascina); if(P.turbo) soffia(tras.w,gas,dt); else tras.u=tras.p=tras.l=0;
      return tras.coppia*t.tot[tras.m-1]/P.rend/P.rRuota; } }
  /* PARTENZA, momento 2 e 3 (vedi sopra) */
  if(tras.sta&&(tras.cambia>0||tras.m>1)) tras.sta=0;
  /* molli il gas mentre slitta: il piede ripreme la frizione e i giri scendono da soli; se ridai gas riattacca da lì */
  if(tras.sta===2&&gas<.02){ tras.wl=aVuoto(tras.wl,0,dt); tras.att=0; if(tras.wl<=Math.max(ruota,MINIMO+50)) tras.sta=0;
    else { tras.giri=tras.wl; tras.peso=tras.coppia=0; if(P.turbo) soffia(tras.wl,0,dt); else tras.u=tras.p=tras.l=0; return 0; } }
  if(tras.sta===2){ tras.att=Math.min(1,tras.att+dt/Math.max(dt,P.stacT)); if(P.turbo) soffia(tras.wl,gas,dt); else tras.u=tras.p=tras.l=0;
    const mia=piena(tras.wl)*gas, passa=Math.min(P.frizT*P.cMax*tras.att,mia+P.cMax*P.frizT*Math.max(0,Math.min(1,(tras.wl-SPEGNE)/400)));
    tras.wl=Math.max(MINIMO,tras.wl+(mia-passa)/P.jMot*dt*GIRI_V);
    if(tras.wl<=ruota) tras.sta=3; else { tras.giri=tras.wl; tras.peso=0; tras.coppia=passa; return passa*t.tot[0]*P.rend/P.rRuota; } }
  if(tras.sta===3&&ruota>=MINIMO+Math.max(0,P.frizG-MINIMO)*gas) tras.sta=0;
  /* FRIZIONE: da fermo le ruote girano più piano del motore. Finché non lo raggiungono la frizione slitta e tiene il motore ai giri di partenza */
  tras.giri=Math.max(ruota,oltreGiri?strada:0,tras.sta===3?SPEGNE:MINIMO+Math.max(0,P.frizG-MINIMO)*gas);
  /* PESO DEL MOTORE VISTO DALLE RUOTE: per far pattinare le ruote bisogna far salire di giri anche albero e volano. Il rapporto conta al quadrato:
     in prima il motore "pesa" centinaia di chili e la pattinata monta in mezzo secondo, in quarta poche decine. Con la frizione che slitta o aperta, zero */
  tras.peso=tras.cambia>0||tras.giri>ruota+1?0:P.jMot*(t.tot[tras.m-1]/P.rRuota)**2;
  if(P.turbo) soffia(tras.giri,tras.cambia>0?0:gas,dt); else tras.u=tras.p=tras.l=0;      // durante la cambiata il gas è chiuso: la ventola rallenta un po'
  if(tras.cambia>0){ tras.coppia=0; return 0; }
  const spinge=piena(tras.giri);                                                       // coppia a gas spalancato, col limitatore: oltre il regime massimo niente scoppi
  /* FRENO MOTORE: a gas chiuso il motore trascinato dalle ruote resiste, tanto più quanto gira forte */
  const resiste=frenoMotore(ruota);
  tras.coppia=spinge*gas-resiste*(1-gas)*Math.sign(vx); if(trascina) tras.coppia-=trascina*Math.sign(vx);
  return tras.coppia*t.tot[tras.m-1]*(tras.coppia*vx<0?1/P.rend:P.rend)/P.rRuota;
}

/* Vecchi salvataggi e test ragionano in kW: coppia massima che, con la curva di adesso, dà quella potenza */
export function mettiPotenza(kW){ P.cMax=P.cMax*kW/motore().kW; }
