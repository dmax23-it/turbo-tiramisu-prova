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
   peso = chili che il motore "pesa" sul bordo delle ruote: vedi sotto */
export let tras={m:1,cambia:0,giri:MINIMO,coppia:0,sc:[0,0,0,0],peso:0,u:0,p:0,l:0};
/* in gara ogni auto ha il suo motore: tabella e stato del cambio si mettono da parte e si rimontano (conAuto in fisica.js) */
export const motoreNuovo=()=>({V:{},T:null,tras:{m:1,cambia:0,giri:MINIMO,coppia:0,sc:[0,0,0,0],peso:0,u:0,p:0,l:0}});
export function salvaMotore(M){ M.V=V; M.T=T; M.tras=tras; }
export function montaMotore(M){ V=M.V; T=M.T; tras=M.tras; }
export function azzeraCambio(){ LEVA.chieste=0; Object.assign(tras,{m:1,cambia:0,giri:MINIMO,coppia:0,sc:[0,0,0,0],peso:0,u:0,p:0,l:0}); }

/* Un passo del cambio. Restituisce la spinta totale in newton (negativa = freno motore). inAria: le ruote girano libere, non si cambia marcia.
   scappa = m/s in più (o in meno) delle ruote motrici rispetto all'auto. Il motore è attaccato alle RUOTE, non all'auto: se pattinano, sale di giri */
/* CAMBIO MANUALE (P.camMan, voce 8). leva = cambiate chieste e non ancora fatte: positive in su, negative in giù. leva null = automatico (gli avversari, e i piloti delle prove).
   Il motore è protetto come sulle auto di oggi: una scalata che lo manderebbe fuori giri viene rifiutata. In su invece niente aiuti: se non cambi, al regime massimo il limitatore taglia
   e lì resti. Vale anche in volo. FUORI = quanto oltre il regime massimo una scalata è ancora accettata */
const FUORI=1.03;
export const LEVA={chieste:0, rifiuto:-9};                 // rifiuto = quando (secondi di simulazione) l'ultima scalata è stata rifiutata
export const chiediMarcia=v=>{ LEVA.chieste=Math.max(-2,Math.min(2,LEVA.chieste*v<0?v:LEVA.chieste+v)); };
function aMano(vx,N,ora){
  if(!LEVA.chieste) return; const su=LEVA.chieste>0; LEVA.chieste-=su?1:-1;
  if(su){ if(tras.m<N){ tras.m++; tras.cambia=P.cambT; } }
  else if(tras.m>1){ if(giri(vx,tras.m-1)<P.rpmMax*FUORI){ tras.m--; tras.cambia=P.cambT; } else { LEVA.chieste=0; LEVA.rifiuto=ora; } }
}
export function trasmissione(vx,gas,freno,dt,inAria,staccata,scappa=0,manuale=false,ora=0){
  const t=motore(), N=t.tot.length; if(tras.m>N) tras.m=N;
  /* cambio automatico: guarda la velocità dell'auto, non delle ruote. Se seguisse la pattinata metterebbe la quarta da fermo */
  if(tras.cambia>0) tras.cambia-=dt;
  else if(manuale){ if(giri(vx,tras.m)>P.rpmMax*1.25) while(tras.m<N && giri(vx,tras.m)>t.su[tras.m-1]) tras.m++;      /* auto messa in pista già lanciata */ else aMano(vx,N,ora); }
  else if(!inAria){ const n=giri(vx,tras.m);
    if(n>P.rpmMax*1.1){ while(tras.m<N && giri(vx,tras.m)>t.su[tras.m-1]) tras.m++; }              // auto messa in pista già lanciata: subito la marcia giusta
    else if(tras.m<N && n>t.su[tras.m-1]){ tras.m++; tras.cambia=P.cambT; }
    /* scala presto in frenata, a gas chiuso prima di una curva e a gas spalancato (per riprendere); in souplesse aspetta giri più bassi */
    else if(tras.m>1 && giri(vx+scappa,tras.m-1)<P.rpmMax*0.95 /* ruote che pattinano: scalando il motore andrebbe fuori giri */ && giri(vx,tras.m-1)<t.su[tras.m-2]*(freno>0.1||gas>0.9||staccata&&gas<0.2?SCALA:SCALA_PIANO)){ tras.m--; tras.cambia=P.cambT; } }
  const ruota=giri(vx+scappa,tras.m);
  /* FRIZIONE: da fermo le ruote girano più piano del motore. Finché non lo raggiungono la frizione slitta e tiene il motore ai giri di partenza */
  tras.giri=Math.max(ruota,MINIMO+Math.max(0,P.frizG-MINIMO)*gas);
  /* PESO DEL MOTORE VISTO DALLE RUOTE: per far pattinare le ruote bisogna far salire di giri anche albero e volano. Il rapporto conta al quadrato:
     in prima il motore "pesa" centinaia di chili e la pattinata monta in mezzo secondo, in quarta poche decine. Con la frizione che slitta o aperta, zero */
  tras.peso=tras.cambia>0||tras.giri>ruota+1?0:P.jMot*(t.tot[tras.m-1]/P.rRuota)**2;
  if(P.turbo) soffia(tras.giri,tras.cambia>0?0:gas,dt); else tras.u=tras.p=tras.l=0;      // durante la cambiata il gas è chiuso: la ventola rallenta un po'
  if(tras.cambia>0){ tras.coppia=0; return 0; }
  let piena=coppiaA(tras.giri); if(P.turbo){ const s=scaricaA(tras.giri); piena=s+(piena-s)*tras.p*botta()*passaggio(tras.giri); }
  const spinge=piena*Math.max(0,Math.min(1,(P.rpmMax-tras.giri)/60));                    // limitatore: oltre il regime massimo niente scoppi
  /* FRENO MOTORE: a gas chiuso il motore trascinato dalle ruote resiste, tanto più quanto gira forte. Sotto i 1500 giri la frizione si apre */
  const resiste=P.fMot*P.cMax*Math.min(1.2,ruota/P.rpmMax)*Math.max(0,Math.min(1,(ruota-MINIMO)/600));
  tras.coppia=spinge*gas-resiste*(1-gas)*Math.sign(vx);
  return tras.coppia*t.tot[tras.m-1]*(tras.coppia*vx<0?1/P.rend:P.rend)/P.rRuota;
}

/* Vecchi salvataggi e test ragionano in kW: coppia massima che, con la curva di adesso, dà quella potenza */
export function mettiPotenza(kW){ P.cMax=P.cMax*kW/motore().kW; }
