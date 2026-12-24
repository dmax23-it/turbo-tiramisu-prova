import { stato } from './stato.js';
import { PISTE } from './piste.js';
import { P } from './parametri.js';

/* =====================================================================
   PISTA
   1) una linea centrale chiusa, da pochi punti di controllo smussati (Catmull-Rom)
   2) ricampionata a 1 punto ogni metro
   3) disegnata UNA volta in una mappa del terreno a 2 pixel per metro:
      ogni pixel dice su cosa poggia la ruota (asfalto, cordolo, erba, ghiaia, barriera)
   ===================================================================== */
export const ASPH=0, KERB=1, GRASS=2, GRAVEL=3, WALL=4, TERRA=5, GHIACCIO=6, ACQUA=7, PAVE=8;
export const fuori=t=>t>=GRASS&&t<TERRA;              // superfici che non sono pista: con quattro ruote qui il giro non vale
// grip relativo, resistenza al rotolamento per ruota (N per m/s), nome
export const TERR = [
  {mu:1.00, roll:0,   name:'asfalto'},
  {mu:0.85, roll:25,  name:'cordolo'},
  {mu:0.55, roll:70,  name:'erba'},
  {mu:0.50, roll:220, name:'ghiaia'},
  {mu:0.50, roll:0,   name:'barriera'},
  {mu:1.00, roll:6,   name:'terra battuta'},            // il suo grip è un cursore (P.teMu), come la forma della curva della gomma
  {mu:0.35, roll:0,   name:'ghiaccio'},                 // più del ghiaccio vero (0,1-0,2 dell'asfalto): qui si deve poter guidare
  {mu:0.70, roll:20,  name:'acqua'},                    // un guado basso: la gomma tiene meno e l'acqua spostata frena. Con 45 in curva il motore doveva spingere così tanto che le ruote dietro finivano il grip e l'auto si girava
  {mu:0.90, roll:8,   name:'pavé'},                     // il resto lo fanno le pietre, che scuotono le ruote (tipo 'pave' in terreno.js)
];
export let HALF=9; export const KERBW=1.6; export let GRASSW=10;   // mezza larghezza asfalto (18 m, stile GeneRally, se la pista non dice altro con "larga"), cordolo, erba (m)

/* LARGHEZZA VARIABILE (voce 57): PISTA.larghezze = [[metro, larghezza], ...], solo piste a tratti. Tra un punto e l'altro la strada si allarga o si stringe con una curva dolce, e il giro si chiude da solo.
   LARGHE = mezza larghezza metro per metro, null dove la pista ha una larghezza sola (tutte quelle fatte fino al 24 dicembre 2026: lì ogni conto resta quello di prima, al bit).
   HALF resta la mezza larghezza PIÙ GRANDE della pista: la usano la mappa e i margini. Cordolo, erba e barriera seguono il bordo vero. */
export let LARGHE=null;
export const mezza=i=>LARGHE?LARGHE[(Math.floor(i)%N+N)%N]:HALF;
const mezzaA=s=>{ const i=Math.floor(s), a=mezza(i); return a+(mezza(i+1)-a)*(s-i); };
/* da un lato pensato su una strada larga HALF a quello vero nel metro s: dentro la strada in proporzione, fuori alla stessa distanza dal bordo. Serve a chi disegna */
export const allarga=(s,l)=>{ if(!LARGHE) return l; const m=mezzaA(s); return Math.abs(l)<=HALF?l*m/HALF:l+Math.sign(l)*(m-HALF); };
function preparaLarghezze(){ LARGHE=null; const Q=PISTA.larghezze; if(!Q||!QUOTA) return; const a=new Float64Array(N);
  for(let k=0;k<Q.length;k++){ const [s0,w0]=Q[k], [q,w1]=Q[(k+1)%Q.length], s1=k+1<Q.length?q:q+N; for(let s=Math.ceil(s0);s<=s1;s++){ const u=(s-s0)/(s1-s0||1); a[(s%N+N)%N]=(w0+(w1-w0)*u*u*(3-2*u))/2; } }
  LARGHE=a; HALF=Math.max(...a); }
/* il nastro di strada largo mezza+o metri per parte, da riempire: su una strada che cambia larghezza la «riga a spessore fisso» non basta. quali = i metri da coprire */
const inCordolo=i=>{ const j=(i%N+N)%N; return CORDOLI[j]&&!inTerra(j-3)&&!inTerra(j+3); }, QUALI={tutta:()=>true,cordoli:inCordolo,terra:i=>inTerra((i%N+N)%N)};
let NASTRI=new Map();
export function nastro(quali,o){ const k=quali+o; if(NASTRI.has(k)) return NASTRI.get(k); const p=new Path2D(), si=QUALI[quali], q=(i,v)=>{ const j=i%N, l=v*(mezza(j)+o); return [CL[j][0]-TAN[j][1]*l,CL[j][1]+TAN[j][0]*l]; };
  for(let i=0;i<N;i++) if(si(i)&&si(i+1)){ p.moveTo(...q(i,1)); p.lineTo(...q(i,-1)); p.lineTo(...q(i+1,-1)); p.lineTo(...q(i+1,1)); p.closePath(); }
  NASTRI.set(k,p); return p; }

/* AMBIENTE: cambia i colori (vista2d.js, alberi.js) e il nome di quello che c'è fuori dall'asfalto. Grip e resistenza restano quelli di erba e ghiaia */
const FUORI={neve:['neve','neve alta'],deserto:['terra secca','sabbia']};
/* Qui sotto tutto è "let" e non "const": caricaPista() lo ricalcola quando si cambia pista.
   Chi ha importato questi nomi vede da solo il valore nuovo: negli import dei moduli il nome resta collegato all'originale. */
export let PISTA, CL, N, TAN, CURV, RL, RL_DS, RCURV, minX, minY, maxX, maxY, pathAll, pathKerb, CORDOLI, pathGravel, pathTerra, MW, MH, TMAP, FONDI=[], CASE=[];
export const inTerra=i=>!!PISTA.terra&&i>=PISTA.terra[0]&&i<=PISTA.terra[1];   // il metro i della linea centrale è in terra?

/* FONDI SPECIALI: PISTA.fondi = [{tipo:'ghiaccio'|'acqua'|'pave', da, a, l0, l1}], da/a in metri di pista, l0/l1 in metri di lato (+ = sinistra; senza, tutta la strada).
   La forma si calcola una volta sola e serve sia alla fisica sia al disegno: quello che si vede è quello che la gomma sente */
const TIPI={ghiaccio:GHIACCIO,acqua:ACQUA,pave:PAVE};
function preparaFondi(){ FONDI=(PISTA.fondi||[]).map(f=>{ const tutta=f.l0===undefined, r=tutta?(f.tipo==='acqua'?HALF+KERBW+GRASSW+13:HALF):0, l0=tutta?-r:f.l0, l1=tutta?r:f.l1, vero=(j,l)=>tutta?allarga(j,l):l, path=new Path2D(), A=[], B=[];
    for(let i=f.da;i<=f.a;i++){ const j=(i+N)%N, o=tutta?0:0.35*Math.sin(i*0.9+l0)+0.2*Math.sin(i*2.3), u=tutta?1:Math.max(0,Math.min(1,(i-f.da)/9,(f.a-i)/9)), w=Math.sqrt(u*(2-u)), c=(l0+l1)/2, h=(l1-l0)/2*w;   // l'acqua si disegna anche oltre la barriera, dove non arriva nessuno. Una lastra su mezza strada ha le punte tonde e il bordo irregolare
      for(const [L,q] of [[A,c-h+o*w],[B,c+h+o*w]]){ const l=vero(j,q); L.push([CL[j][0]-TAN[j][1]*l,CL[j][1]+TAN[j][0]*l]); } }
    [...A,...B.reverse()].forEach((p,k)=>k?path.lineTo(...p):path.moveTo(...p)); path.closePath(); B.reverse(); return {...f,l0,l1,tutta,id:TIPI[f.tipo],path,rive:[A,B]}; }); }      // rive: i due bordi metro per metro, per la lastra lucida del 3D (bordi.js)
/* FIUMI: PISTA.fiumi = [[[x, y, larghezza], ...], ...], metri sulla mappa. L'acqua dei guadi diventa un fiume vero, che arriva da fuori e se ne va. La gomma la sente solo dentro le barriere.
   Tutti i rami stanno nella sagoma del primo guado: gli altri tengono solo i metri (da, a), che servono a piloti e traiettoria */
function scavaFiumi(){ const acque=FONDI.filter(f=>f.id===ACQUA), path=new Path2D(), asse=[];
  for(const P of PISTA.fiumi){ const ramo=[]; for(let k=0;k<P.length-1;k++){ const a=P[Math.max(0,k-1)], b=P[k], c=P[k+1], d=P[Math.min(P.length-1,k+2)], n=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/2);
      for(let i=0;i<n;i++){ const t=i/n; ramo.push([0,1,2].map(q=>b[q]+t*.5*(c[q]-a[q]+t*(2*a[q]-5*b[q]+4*c[q]-d[q]+t*(3*(b[q]-c[q])+d[q]-a[q]))))); } }
    const A=[], B=[]; ramo.forEach(([x,y,w],i)=>{ const p=ramo[Math.max(0,i-1)], q=ramo[Math.min(ramo.length-1,i+1)], l=Math.hypot(q[0]-p[0],q[1]-p[1]), nx=-(q[1]-p[1])/l, ny=(q[0]-p[0])/l, s=w/2+.5*Math.sin(i*.31)+.3*Math.sin(i*.83), d=w/2+.5*Math.sin(i*.27+2)+.3*Math.sin(i*.71); A.push([x+nx*s,y+ny*s]); B.push([x-nx*d,y-ny*d]); asse.push([x,y,w,nx,ny]); });
    [...A,...B.reverse()].forEach((p,k)=>k?path.lineTo(...p):path.moveTo(...p)); path.closePath(); }
  acque.forEach((f,k)=>{ f.path=k?new Path2D():path; f.asse=k?[]:asse; }); }
/* CASE DEL BORGO: PISTA.borgo = [da, a] in metri. Due file per lato, di là dalla barriera: nessuno ci può sbattere, quindi per la fisica non esistono. Ognuna è [x, y, giro, lunga, fonda, alta, tinta] */
function costruisciBorgo(){ CASE=[]; if(!PISTA.borgo) return; const r=q=>{ const v=Math.sin(q*12.9898)*43758.5453; return v-Math.floor(v); }, muro=(x,y)=>{ const ix=Math.floor((x-minX)*MPX), iy=Math.floor((maxY-y)*MPX); return ix>=0&&iy>=0&&ix<MW&&iy<MH&&TMAP[iy*MW+ix]===WALL; };
  for(const fila of [0,1]) for(const v of [1,-1]) for(let s=PISTA.borgo[0]+6+fila*7;s<PISTA.borgo[1]-4;s+=13){ const k=s*3.1+v*7.7+fila*91, i=Math.floor(s+3*r(k)), w=8+4*r(k+1), d=6.5+2*r(k+2), l=v*(mezza(i)+KERBW+GRASSW+3+d/2+fila*(12+3*r(k+3))), [tx,ty]=TAN[i], x=CL[i][0]-ty*l, y=CL[i][1]+tx*l;
    let ok=true; for(const a of [-1,0,1]) for(const b of [-1,0,1]) if(!muro(x+tx*a*(w/2+1)-ty*b*(d/2+1.5),y+ty*a*(w/2+1)+tx*b*(d/2+1.5))) ok=false;
    if(ok&&!CASE.some(c=>Math.hypot(c[0]-x,c[1]-y)<(c[3]+w)/2+.8)) CASE.push([x,y,Math.atan2(ty,tx),w,d,3.6+1.8*r(k+4),r(k+5)]); } }
/* grip del fondo al metro i per un'auto a "lat" metri dal centro: il peggiore che tocca con le ruote */
/* presa del ghiaccio rispetto all'asfalto. Motore 3D: il cursore P.ghMu, diviso per la mescola perché sul ghiaccio quella non conta. Motore piano (messo da parte): il valore fisso di sempre */
export const gripGelo=()=>P.ghMu/P.tGrip;
export function gripFondo(i,lat){ let m=1; for(const f of FONDI) if(i>=f.da-1&&i<=f.a+1&&lat>f.l0-1&&lat<f.l1+1) m=Math.min(m,(f.id===GHIACCIO?gripGelo():TERR[f.id].mu)*(f.id===PAVE?.92:1)); return m; }      // sul pavé il consiglio tiene un margine: le pietre scaricano le ruote a tratti, e al 90% pieno il retro partiva
export const scivola=i=>inTerra(i)||FONDI.length>0&&gripFondo(i,0)<0.8;      // metro in cui un pilota tiene più distanza

export const MPX=2;                                     // pixel per metro della mappa del terreno

function buildCenterline(ctrl){
  const n=ctrl.length, dense=[];
  for(let i=0;i<n;i++){
    const p0=ctrl[(i-1+n)%n],p1=ctrl[i],p2=ctrl[(i+1)%n],p3=ctrl[(i+2)%n];
    for(let k=0;k<30;k++){
      const t=k/30,t2=t*t,t3=t2*t;
      const f=(a,b,c,d)=>0.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);
      dense.push([f(p0[0],p1[0],p2[0],p3[0]),f(p0[1],p1[1],p2[1],p3[1])]);
    }
  }
  // ricampionamento a passo costante di 1 m
  const out=[[...dense[0]]]; let carry=0;
  for(let i=0;i<dense.length;i++){
    const a=dense[i], b=dense[(i+1)%dense.length];
    const seg=Math.hypot(b[0]-a[0],b[1]-a[1]); let d=1-carry;
    while(d<=seg){ out.push([a[0]+(b[0]-a[0])*d/seg, a[1]+(b[1]-a[1])*d/seg]); d+=1; }
    carry=seg-(d-1);
  }
  out.pop();
  return out;
}

/* =====================================================================
   TRAIETTORIA IDEALE (approssimata)
   Algoritmo K1999 di Rémi Coulom: ogni punto si sposta di lato finché la sua curvatura è la media di quella dei vicini.
   Risultato: curvatura che cambia in modo graduale = raggi più grandi possibile = esterno, corda, esterno.
   Il centro dell'auto resta entro ±RL_W dalla mezzeria: auto (~0,9 m per lato) più 0,9 m di margine per lato,
   cioè il 10% della larghezza lasciato libero. Chi è bravo può allargare ancora.
   ===================================================================== */
const PARETE=2.5;
/* CORSIA LIBERA (piste con PISTA.salti): per ogni metro, fin dove può stare il centro di un'auto guidata dal gioco (traiettoria ideale e avversari, piloti.js).
   Dagli 80 m prima di un salto ai 20 m dopo, il centro resta 0,9 m (mezza auto) più 0,3 m di margine prima del punto in cui il salto comincia a salire di lato.
   Chi guida è libero: la corsia vale solo per chi guida il gioco. null sulle piste senza salti.
   PISTA.saltoIntero = [da, a]: il salto prende tutta la larghezza («Su per il monte»), di lato non c'è posto per evitarlo: niente corsia */
export let CORSIA=null;
/* OSTACOLI DA UN LATO SOLO (voce 58). Oltre ai salti, anche dossi, cunette e avvallamenti possono occupare solo una parte della strada: campi da, a (metri di lato, + = sinistra) e sfuma (raccordo, di serie 1 m).
   scelta = quanto coraggio serve a un avversario per passarci sopra invece che di fianco, da 0 (tutti) a 1 (nessuno); senza, restano sempre nella corsia libera. kmh = a quanto ci passano al massimo.
   Un ostacolo in mezzo alla strada si evita dalla parte dove c'è più posto; se nemmeno lì ci passa un'auto, ci si passa sopra */
export let OSTACOLI=[];
const diLato=r=>r.tipo!=='crepa'&&r.da!==undefined&&!r.lista;
function preparaOstacoli(){ OSTACOLI=[...(PISTA.saltoIntero?[]:PISTA.salti||[]).map(o=>({...o,fine:o.s+(o.forma==='dente'?o.rampa+o.giu+o.su:o.su+o.giu),w:o.sfuma||4.5})),
    ...(PISTA.rilievi||[]).filter(diLato).map(o=>({...o,fine:o.fine||o.s+(o.lungo||o.su+o.giu),w:o.sfuma||1,basso:true}))]; }
function corsiaLibera(){ CORSIA=null; preparaOstacoli(); if(!OSTACOLI.length) return; const lo=new Float64Array(N).fill(-1e9), hi=new Float64Array(N).fill(1e9);
  for(const o of OSTACOLI){ const w=o.w, m=mezza(o.s), aSin=m-o.a-w, aDes=o.da-w+m, nuovo=o.basso||o.scelta!==undefined; if(nuovo&&Math.max(aSin,aDes)<2.4) continue;
    const destra=nuovo?aDes>=aSin:o.da>0;
    for(let i=Math.floor(o.s-80);i<=Math.ceil(o.fine+20);i++){ const j=(i+N)%N; if(destra) hi[j]=Math.min(hi[j],o.da-w-1.2); else lo[j]=Math.max(lo[j],o.a+w+1.2); } }
  CORSIA={lo,hi}; }                                      // provati 0, 2,5 e 4,5 m: 57,1, 57,0 e 57,2 s al giro. Con la corda normale erano 59,2
export let RL_W=HALF-0.9-0.9;
function racingLine(W){
  /* dove una lastra di ghiaccio lascia libera una parte della strada, la traiettoria passa di lì: lo, hi = i limiti di lato metro per metro */
  const lo=new Float64Array(N).fill(-W), hi=new Float64Array(N).fill(W); if(LARGHE) for(let i=0;i<N;i++){ hi[i]=LARGHE[i]-1.8; lo[i]=-hi[i]; }
  for(const f of FONDI) if(f.tipo==='ghiaccio'&&!f.tutta){ const sotto=f.l0-1.4+W, sopra=W-f.l1-1.4; if(Math.max(sotto,sopra)<0.5) continue; for(let i=f.da-4;i<=f.a+4;i++){ const j=(i+N)%N; if(sotto>=sopra) hi[j]=Math.min(hi[j],f.l0-1.4); else lo[j]=Math.max(lo[j],f.l1+1.4); } }
  /* sulla dirittona coi salti di lato la traiettoria resta nella corsia libera di mezzo (CORSIA, vedi sotto) */
  if(CORSIA) for(let i=0;i<N;i++){ lo[i]=Math.max(lo[i],CORSIA.lo[i]); hi[i]=Math.min(hi[i],CORSIA.hi[i]); }
  /* salto a tutta larghezza (PISTA.saltoIntero = [da, a] in metri): chi vola non può più sterzare, quindi la traiettoria ci arriva dritta in mezzo alla strada e resta dritta fin dopo l'atterraggio.
     Senza, tagliava la dritta in diagonale e a 220 km/h l'auto toccava terra 3 m di lato, già da correggere. È solo la linea consigliata: di lato gli avversari sono liberi (CORSIA resta null) */
  if(PISTA.saltoIntero) for(let i=PISTA.saltoIntero[0];i<=PISTA.saltoIntero[1];i++){ lo[i]=-.3; hi[i]=.3; }
  /* in un canale a U la corda è il posto peggiore: lì la strada pende verso l'esterno della curva. La traiettoria resta sulla parete esterna, almeno PARETE metri oltre il centro */
  if(CANALA) for(let i=0;i<N;i++) if(CANALA[i]>1&&Math.abs(CURV[i])>1/90){ const v=Math.min(PARETE,W-.5)*Math.min(1,(Math.abs(CURV[i])*90-1)/.4); if(CURV[i]<0) lo[i]=Math.max(lo[i],v); else hi[i]=Math.min(hi[i],-v); }
  const off=new Float64Array(N), nx=TAN.map(t=>-t[1]), ny=TAN.map(t=>t[0]);
  const P=i=>{i=(i%N+N)%N;return [CL[i][0]+nx[i]*off[i],CL[i][1]+ny[i]*off[i]]};
  const men=(a,b,c)=>{const abx=b[0]-a[0],aby=b[1]-a[1],bcx=c[0]-b[0],bcy=c[1]-b[1],acx=c[0]-a[0],acy=c[1]-a[1];
    return 2*(abx*bcy-aby*bcx)/(Math.hypot(abx,aby)*Math.hypot(bcx,bcy)*Math.hypot(acx,acy))};
  // K1999 (R. Coulom): sposta ogni punto finché la sua curvatura è la media di quelle dei vicini, a passi via via più fini
  for(const s of [32,16,8,4,2,1]){
    for(let it=0;it<(s>2?60:30);it++){
      for(let i=0;i<N;i+=s){
        const pp=P(i-2*s),p=P(i-s),n=P(i+s),nn=P(i+2*s);
        const target=(men(P(i-2*s),P(i-s),P(i))+men(P(i),P(i+s),P(i+2*s)))/2;
        const o0=off[i]; const k0=men(p,P(i),n); off[i]=o0+1e-3; const k1=men(p,P(i),n); off[i]=o0;
        const dk=(k1-k0)/1e-3; if(Math.abs(dk)<1e-9) continue;
        let o=o0+0.8*(target-k0)/dk; off[i]=Math.max(lo[i],Math.min(hi[i],o));
      }
      // interpola gli scostamenti dei punti intermedi
      if(s>1) for(let i=0;i<N;i+=s){const j=(i+s)%N; for(let k=1;k<s;k++){const q=(i+k)%N; if(q===j) break; off[q]=off[i]+(off[j]-off[i])*k/s;}}   // i passi larghi saltano qualche limite: lo rimettono a posto quelli da un metro
    }
  }
  const px=[],py=[]; for(let i=0;i<N;i++){const q=P(i);px.push(q[0]);py.push(q[1]);} return {off,px,py};
}

/* =====================================================================
   PISTE A TRATTI: [metri, raggio, salita %, inclinazione °], uno dopo l'altro come li percorri.
   Le altre piste passano per dei punti e hanno colline; qui si scrive la strada, e quota e inclinazione sono sue. Tre passaggi:
   1) ogni valore viene "lisciato" su qualche decina di metri: una strada vera non passa di colpo da dritta a curva, né da salita a discesa.
      Per la quota è quello che decide quanto è secco uno scollino: raggio = metri di lisciatura / cambio di pendenza
   2) curvatura → direzione → posizione, sommando metro per metro; salita → quota allo stesso modo
   3) i pochi centimetri che mancano perché il giro si chiuda si spalmano su tutta la lunghezza
   ===================================================================== */
export let CANALA=null;                                 // quanto salgono i bordi della strada (m), per ogni metro; null se la pista non ha canali
export let QUOTA=null, INCL=null;                       // quota (m) e inclinazione (tangente, + = più basso a sinistra) per ogni metro; null sulle piste a punti
const LISCIO={curva:25, quota:51, incl:45};             // metri (dispari)
function liscia(a,w){ const n=a.length, h=w>>1; for(let giro=0;giro<2;giro++){ const b=new Float64Array(n); let s=0; for(let j=-h;j<=h;j++) s+=a[(j+n)%n];
    for(let i=0;i<n;i++){ b[i]=s/w; s+=a[(i+h+1)%n]-a[(i-h+n)%n]; } a=b; } return a; }
function daTratti(tr){
  const L=tr.reduce((s,t)=>s+t[0],0), n=Math.round(L), ds=L/n;
  /* media del valore dentro ogni metro: i confini dei tratti non cadono su metri interi */
  const perMetro=f=>{ const a=new Float64Array(n); let s=0; for(const t of tr){ const e=s+t[0], v=f(t); for(let i=Math.floor(s/ds);i<n&&i*ds<e;i++) a[i]+=v*(Math.min(e,(i+1)*ds)-Math.max(s,i*ds))/ds; s=e; } return a; };
  const somma=a=>a.reduce((s,v)=>s+v,0);
  const k=liscia(perMetro(t=>t[1]?1/t[1]:0),LISCIO.curva), avanzo=(Math.sign(somma(k))*2*Math.PI/ds-somma(k))/n;
  const p=perMetro(t=>t[2]/100), q=liscia(p,LISCIO.quota), dq=somma(q)/n;
  const cl=[]; let x=0,y=0,h=0,z=0; QUOTA=new Float64Array(n);
  for(let i=0;i<n;i++){ cl.push([x,y]); QUOTA[i]=z; const kk=(k[i]+avanzo)*ds; x+=Math.cos(h+kk/2)*ds; y+=Math.sin(h+kk/2)*ds; h+=kk; z+=(q[i]-dq)*ds; }
  for(let i=0;i<n;i++){ cl[i][0]-=x*i/n; cl[i][1]-=y*i/n; }
  INCL=liscia(perMetro(t=>Math.tan(t[3]*Math.PI/180)),LISCIO.incl);
  /* GOBBE: PISTA.gobbe = [{da, n, passo, h}]: n onde in fila, lunghe "passo" e alte h. Entrano nella quota della strada, quindi spostano tutta l'auto e la fanno staccare:
     succede sopra v = passo/π·√(g/2h). Le 'cunette' dei rilievi invece muovono solo le ruote */
  for(const o of PISTA.gobbe||[]) for(let i=0;i<=o.n*o.passo;i++) QUOTA[(o.da+i)%n]+=o.h*(1-Math.cos(2*Math.PI*i/o.passo))/2;
  /* CANALI: PISTA.canali = [{da, a, h}]: la strada diventa una U, coi bordi h metri più alti del centro, come una pista da bob */
  if(PISTA.canali){ const c=new Float64Array(n); for(const o of PISTA.canali) for(let i=o.da;i<=o.a;i++) c[i%n]=o.h; CANALA=liscia(c,LISCIO.incl); }
  return cl;
}
/* DOVE SONO SULLA STRADA: da un punto (x, y) ai metri percorsi s (con la virgola) e ai metri di lato.
   Una griglia larga dice subito qual è il metro più vicino; poi poche correzioni di Newton trovano il piede della perpendicolare sulla curva
   liscia che passa per i punti. Serve preciso: un millimetro di scalino nella quota, a 250 km/h, si sentirebbe come un sasso */
const CELLA=4; let CEL=null, CW=0, CH=0; export let CORRIDOIO=0;   // fin dove (metri di lato) vale: oltre è paesaggio
function grigliaVicini(){
  CW=Math.ceil((maxX-minX)/CELLA)+1; CH=Math.ceil((maxY-minY)/CELLA)+1; CEL=new Int32Array(CW*CH).fill(-1); const bd=new Float32Array(CW*CH).fill(1e9), R=Math.ceil((CORRIDOIO+CELLA)/CELLA);
  for(let i=0;i<N;i++){ const cx=Math.round((CL[i][0]-minX)/CELLA), cy=Math.round((CL[i][1]-minY)/CELLA);
    for(let b=Math.max(0,cy-R);b<=Math.min(CH-1,cy+R);b++) for(let a=Math.max(0,cx-R);a<=Math.min(CW-1,cx+R);a++){ const d=(minX+a*CELLA-CL[i][0])**2+(minY+b*CELLA-CL[i][1])**2, o=b*CW+a; if(d<bd[o]){ bd[o]=d; CEL[o]=i; } } }
}
const QUI={x:NaN,y:NaN,ok:false,s:0,lat:0};
export function sullaStrada(x,y){
  if(x===QUI.x&&y===QUI.y) return QUI; QUI.x=x; QUI.y=y; QUI.ok=false;     // quota e buche chiedono lo stesso punto una dopo l'altra
  const a=Math.round((x-minX)/CELLA), b=Math.round((y-minY)/CELLA); if(!(a>=0&&b>=0&&a<CW&&b<CH)) return QUI;
  const i0=CEL[b*CW+a]; if(i0<0) return QUI;
  let s=i0, dx=0, dy=0, tx=1, ty=0;
  for(let n=0;n<8;n++){ const i=Math.floor(s), t=s-i, A=CL[(i-1+N)%N], B=CL[(i+N)%N], C=CL[(i+1+N)%N], D=CL[(i+2+N)%N];
    const X=j=>B[j]+t*0.5*(C[j]-A[j]+t*(2*A[j]-5*B[j]+4*C[j]-D[j]+t*(3*(B[j]-C[j])+D[j]-A[j]))), V=j=>0.5*(C[j]-A[j])+t*(2*A[j]-5*B[j]+4*C[j]-D[j]+t*1.5*(3*(B[j]-C[j])+D[j]-A[j]));
    dx=x-X(0); dy=y-X(1); tx=V(0); ty=V(1); const l2=tx*tx+ty*ty, lat=(dy*tx-dx*ty)/Math.sqrt(l2), c=(dx*tx+dy*ty)/l2/Math.max(0.2,1-CURV[(i+N)%N]*lat);
    s+=Math.max(-6,Math.min(6,c)); if(Math.abs(c)<1e-7) break; }
  QUI.s=((s%N)+N)%N; QUI.lat=(dy*tx-dx*ty)/Math.hypot(tx,ty); QUI.ok=Math.abs(QUI.lat)<=CORRIDOIO; return QUI;
}
/* valore di una tabella "uno per metro" a metà tra un metro e l'altro, senza spigoli */
export function traMetri(a,s){ const i=Math.floor(s), t=s-i, A=a[(i-1+N)%N], B=a[i%N], C=a[(i+1)%N], D=a[(i+2)%N]; return B+t*0.5*(C-A+t*(2*A-5*B+4*C-D+t*(3*(B-C)+D-A))); }

export function caricaPista(id){
PISTA=PISTE[id]; LARGHE=null; NASTRI=new Map(); HALF=(PISTA.larga||18)/2; GRASSW=PISTA.erba||10; QUOTA=INCL=CANALA=null; FONDI=[]; [TERR[GRASS].name,TERR[GRAVEL].name]=FUORI[PISTA.ambiente]||['erba','ghiaia']; CL=PISTA.tratti?daTratti(PISTA.tratti):buildCenterline(PISTA.ctrl); N=CL.length; preparaLarghezze(); RL_W=HALF-0.9-0.9;
/* BORDO ATTORNO ALLA PISTA: 15 m di paesaggio oltre la barriera, o quanto dice PISTA.bordo. La vista 3D guarda avanti e inclinata verso nord: dove la pista corre vicino
   al bordo della mappa, oltre il paesaggio si vedrebbe il cielo. Il di più va in multipli di 12 m, così le griglie del terreno (4 e 6 m) e la mappa dei fondi (mezzo metro)
   restano allineate a quelle di prima e la fisica non cambia di un bit */
const MARGIN=HALF+KERBW+GRASSW+(PISTA.bordo||15);
TAN=CL.map((p,i)=>{const a=CL[(i-2+N)%N],b=CL[(i+2)%N],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/l,(b[1]-a[1])/l];});
// curvatura con segno (positiva = curva a sinistra)
CURV=TAN.map((t,i)=>{const a=TAN[(i-3+N)%N],b=TAN[(i+3)%N];return (a[0]*b[1]-a[1]*b[0])/6;});

preparaFondi(); if(PISTA.fiumi) scavaFiumi(); corsiaLibera();
RL=(()=>{const r=racingLine(RL_W); return r.px.map((x,i)=>[x,r.py[i]]);})();
RL_DS=RL.map((p,i)=>{const q=RL[(i+1)%N]; return Math.hypot(q[0]-p[0],q[1]-p[1]);});   // metri tra un punto e il successivo
RCURV=RL.map((p,i)=>{const a=RL[(i-3+N)%N], b=RL[(i+3)%N]; const ax=p[0]-a[0],ay=p[1]-a[1],bx=b[0]-p[0],by=b[1]-p[1];
  const la=Math.hypot(ax,ay), lb=Math.hypot(bx,by); return (ax*by-ay*bx)/(la*lb)/((la+lb)/2);});

minX=1e9; minY=1e9; maxX=-1e9; maxY=-1e9;
for(const [x,y] of CL){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
minX-=MARGIN;minY-=MARGIN;maxX+=MARGIN;maxY+=MARGIN;
CORRIDOIO=HALF+KERBW+GRASSW+12; QUI.x=NaN; if(QUOTA) grigliaVicini();

// percorsi riusati sia per la mappa del terreno sia per il disegno a schermo
pathAll=new Path2D(); CL.forEach((p,i)=>i?pathAll.lineTo(p[0],p[1]):pathAll.moveTo(p[0],p[1])); pathAll.closePath();
pathKerb=new Path2D(); pathGravel=new Path2D();
pathTerra=new Path2D(); if(PISTA.terra) for(let i=PISTA.terra[0];i<=PISTA.terra[1];i++) i>PISTA.terra[0]?pathTerra.lineTo(CL[i][0],CL[i][1]):pathTerra.moveTo(CL[i][0],CL[i][1]);
{ // cordoli dove il raggio di curva è sotto i 90 m, ghiaia all'esterno sotto i 55 m (su una pista più larga, in proporzione)
  const hot=CURV.map((k,i)=>Math.abs(k)>1/(10*mezza(i))); const ext=hot.map((_,i)=>{for(let k=-6;k<=6;k++) if(hot[(i+k+N)%N]) return true; return false;});
  if(QUOTA) for(let i=0;i<N;i++) if(!ext[i]&&ext[(i+N-1)%N]){ let k=0; while(k<30&&!ext[(i+k)%N]) k++; if(k<30) for(let j=0;j<k;j++) ext[(i+j)%N]=true; }   // tra due curve attaccate il cordolo non si interrompe per pochi metri
  /* CORDOLI MESSI A MANO: PISTA.cordoli = [[da, a], ...] in metri di pista. Servono dove la regola del raggio non ne mette ma il pilota esce lo stesso:
     l'uscita larga dopo una curva veloce, la corda di una curva ampia. Come gli altri stanno sui due lati e non sulla terra battuta.
     Fisica, vista 2D e cordoli 3D (bordi.js) li leggono tutti da CORDOLI: dove li vedi la gomma li sente. Senza il campo non cambia nulla */
  for(const [a,b] of PISTA.cordoli||[]) for(let i=a;i<=b;i++) ext[(i%N+N)%N]=true;
  CORDOLI=ext;
  let on=false;
  for(let i=0;i<=N;i++){const j=i%N; if(ext[j]&&!inTerra(j-3)&&!inTerra(j+3)){ if(!on){pathKerb.moveTo(CL[j][0],CL[j][1]); on=true;} else pathKerb.lineTo(CL[j][0],CL[j][1]); } else on=false;}
  for(let i=0;i<N;i+=PISTA.erba?2:4){ const k=CURV[i]; if(Math.abs(k)<1/(55/9*mezza(i))) continue;
    const s=k>0?1:-1, nx=TAN[i][1]*s, ny=-TAN[i][0]*s, off=mezza(i)+KERBW+(PISTA.erba?GRASSW-4:6.5), rg=PISTA.erba?4:7;   // resta dentro la barriera   // normale verso l'esterno
    const cx=CL[i][0]+nx*off, cy=CL[i][1]+ny*off; pathGravel.moveTo(cx+rg,cy); pathGravel.arc(cx,cy,rg,0,Math.PI*2); }
}
// mappa del terreno: colori "codice" disegnati su una tela nascosta, poi convertiti in un array di id
MW=Math.ceil((maxX-minX)*MPX); MH=Math.ceil((maxY-minY)*MPX);
TMAP=new Uint8Array(MW*MH).fill(WALL);
{
  const oc=document.createElement('canvas'); oc.width=MW; oc.height=MH; const o=oc.getContext('2d');
  o.setTransform(MPX,0,0,-MPX,-minX*MPX,maxY*MPX); o.lineJoin='round'; o.lineCap='round';
  o.strokeStyle='#00ff00'; if(LARGHE){ o.fillStyle='#00ff00'; o.fill(nastro('tutta',KERBW+GRASSW)); } else { o.lineWidth=2*(HALF+KERBW+GRASSW); o.stroke(pathAll); }
  o.fillStyle='#ffff00'; o.fill(pathGravel);
  o.lineCap=QUOTA?'butt':'round'; o.strokeStyle='#ff0000'; if(LARGHE){ o.fillStyle='#ff0000'; o.fill(nastro('cordoli',KERBW)); } else { o.lineWidth=2*(HALF+KERBW); o.stroke(pathKerb); } o.lineCap='round';   // su una pista larga la punta tonda allungherebbe il cordolo di 14 m
  o.strokeStyle='#0000ff'; if(LARGHE){ o.fillStyle='#0000ff'; o.fill(nastro('tutta',0)); } else { o.lineWidth=2*HALF; o.stroke(pathAll); }
  const d=o.getImageData(0,0,MW,MH).data;
  for(let i=0;i<MW*MH;i++){
    const r=d[i*4],gg=d[i*4+1],b=d[i*4+2],a=d[i*4+3];
    if(a<100) continue;                      // vuoto = barriera
    if(b>r&&b>gg) TMAP[i]=ASPH; else if(r>110&&gg>110) TMAP[i]=GRAVEL; else if(r>gg) TMAP[i]=KERB; else TMAP[i]=GRASS;
  }
  if(PISTA.terra){                           // la terra si stende DOPO e solo dove c'era asfalto, su una tela pulita: nessun colore da distinguere
    o.globalCompositeOperation='copy'; o.lineCap='butt'; o.strokeStyle='#fff'; if(LARGHE){ o.fillStyle='#fff'; o.fill(nastro('terra',.5)); } else { o.lineWidth=2*HALF+1; o.stroke(pathTerra); }
    const q=o.getImageData(0,0,MW,MH).data; for(let i=0;i<MW*MH;i++) if(q[i*4+3]>127&&TMAP[i]===ASPH) TMAP[i]=TERRA;
  }
  for(const f of FONDI){                     // ghiaccio e pavé solo sulla strada; l'acqua allaga anche cordoli ed erba, fino alla barriera
    o.globalCompositeOperation='copy'; o.fillStyle='#fff'; o.fill(f.path);
    const q=o.getImageData(0,0,MW,MH).data; for(let i=0;i<MW*MH;i++) if(q[i*4+3]>127&&(f.id===ACQUA?TMAP[i]!==WALL:TMAP[i]===ASPH||TMAP[i]===TERRA)) TMAP[i]=f.id;
  }
}
costruisciBorgo();
}
caricaPista(stato.pista);

export function terrainAt(x,y){
  if(stato.mode!=='pista') return ASPH;
  const ix=((x-minX)*MPX)|0, iy=((maxY-y)*MPX)|0;
  if(ix<0||iy<0||ix>=MW||iy>=MH) return WALL;
  return TMAP[iy*MW+ix];
}
// punto della linea centrale più vicino: ricerca locale (veloce), globale se ci si perde

export function nearestIdx(x,y,from,win){
  let best=from, bd=1e18;
  if(win>=N/2){ for(let i=0;i<N;i++){const dx=CL[i][0]-x,dy=CL[i][1]-y,d=dx*dx+dy*dy; if(d<bd){bd=d;best=i;}} }
  else for(let k=-win;k<=win;k++){const i=(from+k+N)%N,dx=CL[i][0]-x,dy=CL[i][1]-y,d=dx*dx+dy*dy; if(d<bd){bd=d;best=i;}}
  return [best,Math.sqrt(bd)];
}
