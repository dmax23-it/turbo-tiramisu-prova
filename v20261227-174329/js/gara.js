import { stato, ganci } from './stato.js';
import { P, DEF, CARS, CAR_KEYS, carPreset, fabbrica, tintaRivale } from './parametri.js';
import { N, CL, TAN, HALF, KERBW, mezza } from './pista.js';
import { Hm } from './terreno.js';
import { lap } from './cronometro.js';
import { TUA, nuovaAuto, conAuto, idxDi, step, car } from './fisica.js';
import { sgasa } from './motore.js';
import { urta, URTO } from './urti.js';
import { PILOTI, nuovaTesta, profiliAuto, ricorda, guida, distanza, semina, margine } from './piloti.js';

/* =====================================================================
   GARA: griglia, semaforo, giri, classifica
   Un passo di gara = ogni auto fa il SUO passo di fisica (la stessa step() che usi tu), poi si guarda chi si tocca, poi si aggiorna la classifica.
   ===================================================================== */
/* scelte del pannello */
export const GARA={avversari:5, giri:3, bravura:1, presa:.8, parto:6, scia:0.3, sorpTempo:2, sorpMetri:5, auto:'uguali', nomi:true, classifica:true};
/* fase: no → luci → corsa → fine (tu hai finito, gli altri continuano) */
export const gara={fase:'no', t:0, luci:0, auto:[], ordine:[], bravura:1, presa:1, giri:3, urti:0, tocchi:[], finiti:0, n:0, id:0, piazzole:[]};
/* id: cambia a ogni gara che comincia o finisce; la vista 3D lo guarda per sapere quando montare e smontare le auto */
export const inGara=()=>gara.fase!=='no';

/* la sagoma per gli urti: dipende da passo, carreggiata, modello e massa */
function sagoma(A){ const p=A===TUA?P:A.P, C=CARS[p.car]||CARS.classica, a=p.wb*(1-p.wf), b=p.wb*p.wf; return {av:a+C.ovF,die:b+C.ovR,lar:(C.wid+(p.tr-C.T))/2,m:p.mass,I:p.mass*a*b*1.1*(p.izz??1)}; }

const NUDA={vx:0,vy:0,r:0,phi:0,dphi:0,th:0,dth:0,delta:0,zb:0,dzb:0,rdOK:false,air:false,vz:0,ap:0,apr:0,airT:0,airH:0};
/* punto e direzione della pista a "metro" metri dal traguardo e lat metri di lato */
function luogo(metro,lat){ const i=((Math.round(metro)%N)+N)%N, t=TAN[i]; return {i,x:CL[i][0]-t[1]*lat,y:CL[i][1]+t[0]*lat,h:Math.atan2(t[1],t[0])}; }
/* PIAZZOLE: due file sfalsate, 7,5 metri tra una posizione e l'altra, la prima a 7 metri dalla linea. Il conto si fa sul muso: av = quanto sporge davanti al baricentro.
   È l'unico posto in cui si decide dove si parte: la griglia ci mette le auto, le viste ci dipingono la staffa (gara.piazzole) */
function piazzola(k,av){ const metro=-7-7.5*k-av, lat=(k%2?-1:1)*Math.min(4.2,mezza(metro)*.45); return {metro,lat,av,...luogo(metro,lat)}; }
/* mette un'auto ferma sulla pista */
function posa(A,metro,lat){ const {i,x,y,h}=luogo(metro,lat);
  conAuto(A,()=>{ Object.assign(A.car,NUDA,{x,y,h,z:Hm(x,y),rd:[0,0,0,0]}); stato.trackIdx=i; stato.prevW=null; }); A.mem=[]; A.fermo=0; }

export function avviaGara(opz={}){
  const G={...GARA,...opz}, n=Math.min(G.avversari,PILOTI.length); semina(opz.seme||Date.now()%100000);
  Object.assign(gara,{t:0,luci:0,urti:0,tocchi:[],finiti:0,n:0,giri:G.giri,bravura:G.bravura,presa:G.presa,auto:[TUA]});
  const modelli=Object.keys(CARS).filter(k=>CARS[k].miste);      // le auto speciali no: una Due Cavilli contro una Catorcham non è una gara
  for(let k=0;k<n;k++){ const ca=PILOTI[k];
    /* auto uguali: il tuo modello con massa, motore e cambio tuoi, ma assetto e aiuti di serie, o di fabbrica se è un'auto speciale (il tuo potrebbe essere da drift). Miste: Classica, Corta e Lunga a turno */
    const p={...DEF,surface:P.surface}; if(G.auto==='uguali'){ for(const q of CAR_KEYS) p[q]=P[q]; if(stato.rivaliDiSerie) Object.assign(p,stato.rivaliDiSerie);      /* nel gioco del cliente i rapporti e il differenziale che hai cambiato restano tuoi (ponte.js) */ Object.assign(p,fabbrica(P.car)); } else Object.assign(p,carPreset(modelli[k%modelli.length]));
    for(const q of ['hKerb','muroT','ribaltaT','lamAs','ghMu','lamMu','muroH','muroMu']) p[q]=P[q];      /* sono della pista, non dell'auto: valgono per tutti */
    const A=nuovaAuto(p); A.nome=ca.nome; A.col=tintaRivale(p.car,ca.col); A.acc=ca.acc; A.num=[3,5,8,2,4,6,9][k%7];      /* numero di gara sulle carrozzerie che lo portano: il 7 resta tuo. Certe carrozzerie non vogliono certi colori (evita in parametri.js) */ A.testa=nuovaTesta(ca); gara.auto.push(A); }
  if(opz.anchIo){ TUA.testa=nuovaTesta(opz.anchIo); } else TUA.testa=null;      // solo per le prove: guida un pilota anche al posto tuo
  /* griglia: tu parti dove dice il cursore, gli altri si mescolano */
  const altre=gara.auto.slice(1); for(let i=altre.length-1;i>0;i--){ const j=opz.seme?(opz.seme*7+i*3)%(i+1):Math.random()*(i+1)|0; [altre[i],altre[j]]=[altre[j],altre[i]]; }
  const griglia=[...altre]; griglia.splice(Math.min(G.parto-1,altre.length),0,TUA); gara.piazzole=[];
  griglia.forEach((A,k)=>{ A.S=sagoma(A); const q=gara.piazzole[k]=piazzola(k,A.S.av); posa(A,q.metro,q.lat); A.giro=0; A.partita=false; A.prog=q.metro; A.idxP=idxDi(A); A.fine=0; A.parte=k+1; A.pos=k+1; A.errori=0; A.rimessa=0; A.giriT=[]; A.tGiro=0; A.aria=1; A.contatti=0;
    conAuto(A,()=>{ if(A.testa) A.testa.prof=profiliAuto(G.presa); const era=stato.simT; for(let q=0;q<40;q++) step(1/240); if(A===TUA) stato.simT=era; }); });      // qualche passo da ferme: le sospensioni si assestano
  gara.ordine=griglia; gara.id++; stato.gara=true; lap.active=false; gara.fase='luci'; ganci.gara();
}
export function fermaGara(){ if(!inGara()) return; gara.fase='no'; gara.id++; stato.gara=false; gara.auto=[]; gara.ordine=[]; gara.piazzole=[]; stato.aria=1; ganci.gara(); }

/* fuori strada o incastrata: rimessa in mezzo alla pista, ferma, nel punto in cui è. Il tempo perso è la penalità */
export function rimetti(A){ const i=idxDi(A); let m=i; for(let k=0;k<12;k++){ if(!gara.auto.some(B=>B!==A&&Math.abs(distanza(m,idxDi(B)))<9)) break; m-=9; } const s=distanza(i,m); posa(A,m,0); A.prog+=s; A.idxP=idxDi(A); A.rimessa++; }

const LUCI=[1,1.7,2.4,3.1,3.8], VIA=4.8;      // secondi a cui si accendono le cinque luci, e a cui si spengono tutte
export const luciAccese=()=>gara.fase==='luci'?LUCI.filter(t=>gara.t>=t).length:0;

/* SCIA: dietro un'auto l'aria è già in movimento e frena meno. Vale per tutti, te compreso. Cala con la distanza (sparisce a 28 m) e se non sei allineato */
function scia(A){ let k=0; if(GARA.scia) for(const B of gara.auto){ if(B===A) continue; const ds=distanza(A.ora.s,B.ora.s), d=ds-A.S.av-B.S.die; if(ds<3||d>28) continue; k=Math.max(k,(1-Math.max(0,d)/28)*Math.max(0,1-Math.abs(B.ora.lat-A.ora.lat)/2.2)); }
  const v=1-GARA.scia*k; if(A===TUA) stato.aria=v; else A.aria=v; A.inScia=k; }

/* un passo di gara, al posto di step() */
export function passoGara(dt){
  gara.t+=dt;
  if(gara.fase==='luci'){ if(gara.t>=VIA){ gara.fase='corsa'; gara.t=0; for(const A of gara.auto) A.tGiro=0; ganci.gara(); }
    /* semaforo: la fisica è ferma, ma il tuo motore gira a vuoto e segue il gas. Al via la frizione attacca da quei giri (motore.js, PARTENZA) */
    else if(P.parte>0&&!TUA.testa) sgasa(TUA.input.gas,dt);
    return; }
  const q=gara.n++, auto=gara.auto;
  if(q%4===0){ for(const A of auto) ricorda(A,gara.t); for(const A of auto) scia(A); }      // 60 volte al secondo
  for(const A of auto) conAuto(A,()=>{ if(A.testa&&q%4===0) guida(A,auto,gara.t,dt*4,gara); step(dt); });
  for(let i=0;i<auto.length;i++) for(let j=i+1;j<auto.length;j++){ const A=auto[i], B=auto[j], u=urta(A.car,A.S,B.car,B.S); if(!u) continue;
    if(u.v>.5){ gara.tocchi.push({t:gara.t,a:A.nome,b:B.nome,v:u.v}); gara.urti++; A.contatti++; B.contatti++; if(gara.tocchi.length>200) gara.tocchi.shift(); } if(A===TUA&&u.v>.3) ganci.urto(u.v,u.x,u.y); }
  for(const A of auto) traguardo(A);
  if(q%24===0) classifica();
  if(q%60===0) for(const A of auto){ if(A===TUA&&!A.testa) { A.S=sagoma(A); continue; } soccorri(A); }
}
function traguardo(A){ const i=idxDi(A); if(i===A.idxP) return; const d=distanza(A.idxP,i); A.idxP=i; A.prog+=d; const g=Math.floor(A.prog/N);
  if(g<=A.giro-(A.partita?0:1)||A.prog<0) return; if(!A.partita){ A.partita=true; A.giro=0; return; }
  A.giro=g; if(A.fine) return; A.giriT.push(gara.t-A.tGiro); A.tGiro=gara.t;
  if(g>=gara.giri){ A.fine=gara.t; A.arrivo=++gara.finiti; if(A===TUA){ gara.fase='fine'; classifica(); ganci.gara(); } } }
/* CLASSIFICA CON TENUTA (voce 60). Prima si riordinava a ogni controllo (10 volte al secondo) per metri percorsi: due auto affiancate
   in frenata si scambiavano il posto decine di volte (101 «sorpassi» in una gara, 92-99% con meno di 3 m tra le due) e a schermo
   la posizione ballava 3°-4°-3°. Ora chi sta dietro in classifica sale di un posto solo se è davanti da sorpTempo secondi
   OPPURE di almeno sorpMetri metri: come un sorpasso vero, che vale quando è completato. Con uno dei due a 0 torna come prima.
   La usa solo l'interfaccia (HUD e risultato): i piloti guardano le auto vicine in metri, non la classifica, quindi la gara non cambia.
   suChi/suDa stanno sull'auto, così il riavvolgimento li rimette a posto da solo */
function classifica(){
  const o=gara.ordine.length===gara.auto.length?[...gara.ordine]:[...gara.auto], T=GARA.sorpTempo, M=GARA.sorpMetri;
  const davanti=(a,b)=>a.fine&&b.fine?a.arrivo<b.arrivo:a.fine?true:b.fine?false:a.prog>b.prog;
  for(let passata=0, cambi=true; cambi&&passata<o.length; passata++){ cambi=false;
    for(let k=o.length-1;k>0;k--){ const B=o[k], F=o[k-1];
      if(!davanti(B,F)){ if(B.suChi===F.nome) B.suChi=null; continue; }
      if(B.suChi!==F.nome){ B.suChi=F.nome; B.suDa=gara.t; }
      /* chi ha finito passa subito: l'arrivo decide, non la tenuta */
      if(B.fine||F.fine||B.prog-F.prog>=M||gara.t-B.suDa>=T){ o[k-1]=B; o[k]=F; B.suChi=null; cambi=true; }
    }
  }
  gara.ordine=o; o.forEach((A,k)=>{ A.pos=k+1; });
}
/* distacco in secondi tra due auto: metri che le separano, alla velocità di chi sta dietro */
export const distacco=(d,e)=>d.fine&&e.fine?e.fine-d.fine:Math.max(0,d.prog-e.prog)/Math.max(12,Math.hypot(e.car.vx,e.car.vy));
/* un avversario fermo da 3 secondi, o fuori pista e lento, viene rimesso in pista: altrimenti resterebbe contro la barriera per sempre */
function soccorri(A){ const v=Math.hypot(A.car.vx,A.car.vy), io=A.ora; if(!io) return; const fuori=Math.abs(io.lat)>mezza(io.i)+KERBW+1, storta=Math.cos(A.car.h-Math.atan2(TAN[io.i][1],TAN[io.i][0]))<-.2;
  A.fermo=v<2||fuori&&v<5||storta&&v<8?(A.fermo||0)+.25:0; if(A.fermo>=3) rimetti(A); }
