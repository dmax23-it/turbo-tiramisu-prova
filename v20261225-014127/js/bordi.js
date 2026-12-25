import * as T from '../vendor/three.module.js';
import { stato } from './stato.js';
import { PISTA, HALF, KERBW, KERB, CL, N, TAN, CURV, CORDOLI, QUOTA, FONDI, inTerra, terrainAt, nearestIdx, mezza, allarga } from './pista.js';
import { SECT } from './cronometro.js';
import { linguaTerra } from './vista2d.js';
import { soloGrana } from './suolo.js';

/* =====================================================================
   BORDI DELLA PISTA NELLA VISTA 3D: cordoli, righe bianche, traguardo a scacchi e tacche dei settori
   Dipinti nell'immagine del suolo avevano 5-8 punti per metro, mentre da vicino lo schermo ne mostra circa 39: bordi sgranati. Qui sono forme vere, nitide a ogni zoom.

   COME NON SFARFALLANO. Due superfici quasi alla stessa altezza si contendono ogni punto dello schermo. Sollevarle non basta: su un dosso il terreno, che è fatto di triangoli,
   bucherebbe il cordolo. Perciò ogni pezzo viene ritagliato lungo i triangoli del terreno e steso ESATTAMENTE sopra, come un adesivo, e la scheda video
   ha l'ordine di considerarlo un soffio più vicino (polygonOffset -1). Segni di gomma, piazzole e ombre di contatto hanno -2 o -3 e gli passano sopra.

   I cordoli seguono le regole di pathKerb (pista.js): dove li vedi la gomma li sente, e viceversa. Lo controlla tests/bordi_3d.py
   ===================================================================== */
const SOTTO=.15;      // m: di quanto la coda del cordolo entra nella terra battuta. Il bordo della terra è dipinto, quindi sfocato: combaciando al millimetro spuntava un filo d'asfalto
const RIGA=.25, BLOCCO=2, ZONA=240;      // m: larghezza della riga bianca, lunghezza di un blocco di cordolo, lato dei quadrati (quelli fuori schermo non si disegnano)
const ROSSO=new T.Color(0xd8322b), BIANCO=new T.Color(0xf2efe8), RIGHE=new T.Color(0xe9e6df), GIALLO=new T.Color(0xffd23f), NERO=new T.Color(0x111111), PANNA=new T.Color(0xffffff), FANGO=new T.Color(0x543e28).convertLinearToSRGB();

/* punto della strada al metro s (con la virgola) e a l metri di lato (+ = sinistra), sulla curva liscia che passa per i punti della linea centrale.
   La direzione è quella di TAN, mediata su 4 m: con quella esatta, all'interno di un tornante di 12 m di raggio il bordo si ripiegherebbe su se stesso */
function punto(s,l){ l=allarga(s,l);
  const i=Math.floor(s), t=s-i, A=CL[(i-1+2*N)%N], B=CL[(i+2*N)%N], C=CL[(i+1+2*N)%N], D=CL[(i+2+2*N)%N];
  const X=j=>B[j]+t*.5*(C[j]-A[j]+t*(2*A[j]-5*B[j]+4*C[j]-D[j]+t*(3*(B[j]-C[j])+D[j]-A[j]))), E=TAN[(i+2*N)%N], F=TAN[(i+1+2*N)%N], tx=E[0]+t*(F[0]-E[0]), ty=E[1]+t*(F[1]-E[1]), q=Math.hypot(tx,ty);
  return [X(0)-ty/q*l,X(1)+tx/q*l];
}

/* ADESIVO: taglia un poligono convesso (visto dall'alto) lungo i triangoli del terreno e raccoglie i pezzi, divisi in zone.
   M = la maglia del terreno: {x0,y0,dx,dy,W,H,z,normale(i,j),verso}. verso dice da che parte è tagliato in due ogni quadretto */
function adesivo(M){
  const zone=new Map();
  /* tiene la parte di poligono dove a·x+b·y+c >= 0. Ogni punto è [x, y, rosso, verde, blu] */
  const taglia=(p,a,b,c)=>{ const r=[]; for(let k=0;k<p.length;k++){ const P=p[k], Q=p[(k+1)%p.length], u=a*P[0]+b*P[1]+c, v=a*Q[0]+b*Q[1]+c; if(u>=0) r.push(P); if(u>=0!==v>=0){ const t=u/(u-v); r.push(P.map((e,n)=>e+(Q[n]-e)*t)); } } return r; };
  const area=p=>{ let s=0; for(let k=0;k<p.length;k++){ const a=p[k], b=p[(k+1)%p.length]; s+=a[0]*b[1]-a[1]*b[0]; } return s/2; };
  let pende=[0,0];      // pendenza in più del pezzo che si sta stendendo (metri di salita per metro, verso x e y): serve solo alla luce
  function stendi(p,g=[0,0]){ pende=g;      // p in metri sulla mappa
    if(area(p)<0) p=p.slice().reverse();
    p=p.map(q=>[(q[0]-M.x0)/M.dx,(q[1]-M.y0)/M.dy,q[2],q[3],q[4],q[5]||0]);      // da qui in quadretti: i tagli cadono sui numeri interi
    const X=p.map(q=>q[0]), Y=p.map(q=>q[1]);
    for(let j=Math.max(0,Math.floor(Math.min(...Y)));j<Math.min(M.H-1,Math.max(...Y));j++){ const riga=taglia(taglia(p,0,1,-j),0,-1,j+1); if(riga.length<3) continue;
      for(let i=Math.max(0,Math.floor(Math.min(...X)));i<Math.min(M.W-1,Math.max(...X));i++){ const q=taglia(taglia(riga,1,0,-i),-1,0,i+1); if(q.length<3) continue;
        for(const m of [1,-1]) pezzo(M.verso>0?taglia(q,m,-m,m*(j-i)):taglia(q,m,m,-m*(i+j+1)),i,j); } }
  }
  function pezzo(p,i,j){
    if(p.length<3||area(p)*M.dx*M.dy<1e-5) return;      // schegge sotto il decimo di cm²
    const o=j*M.W+i, z=M.z, A=[[z[o],...M.normale(i,j)],[z[o+1],...M.normale(i+1,j)],[z[o+M.W],...M.normale(i,j+1)],[z[o+M.W+1],...M.normale(i+1,j+1)]];
    let cx=0, cy=0; for(const q of p){ cx+=q[0]-i; cy+=q[1]-j; } const sopra=M.verso>0?cy>cx:cx+cy>p.length;
    const k=Math.floor((i*M.dx)/ZONA)+'|'+Math.floor((j*M.dy)/ZONA); if(!zone.has(k)) zone.set(k,{p:[],n:[],c:[],ix:[]}); const Z=zone.get(k), b=Z.p.length/3;
    for(const q of p){ const u=q[0]-i, v=q[1]-j, [a,e,d,f]=A;      // altezza e luce: le stesse del triangolo di terreno che sta sotto
      const g=n=>M.verso>0?(sopra?a[n]+v*(d[n]-a[n])+u*(f[n]-d[n]):a[n]+u*(e[n]-a[n])+v*(f[n]-e[n])):(sopra?f[n]+(1-u)*(d[n]-f[n])+(1-v)*(e[n]-f[n]):a[n]+u*(e[n]-a[n])+v*(d[n]-a[n]));
      const nx=g(1)-pende[0], ny=g(2), nz=g(3)+pende[1], l=127/Math.hypot(nx,ny,nz); Z.p.push(M.x0+q[0]*M.dx,g(0)+q[5],-(M.y0+q[1]*M.dy)); Z.n.push(Math.round(nx*l),Math.round(ny*l),Math.round(nz*l),0); Z.c.push(Math.round(255*q[2]),Math.round(255*q[3]),Math.round(255*q[4]),255); }
    for(let t=1;t<p.length-1;t++) Z.ix.push(b,b+t,b+t+1);
  }
  function gruppo(mat){
    const G=new T.Group(); if(!mat){ mat=new T.MeshLambertMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}); soloGrana(mat); }      // stessa grana del suolo: senza, sembrerebbero di plastica
    for(const Z of zone.values()){ const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(Z.p,3)); g.setAttribute('normal',new T.Int8BufferAttribute(Z.n,4,true)); g.setAttribute('color',new T.Uint8BufferAttribute(Z.c,4,true)); g.setIndex(Z.ix);      // luce e colore in un byte per numero: un terzo della memoria
      const m=new T.Mesh(g,mat); m.receiveShadow=true; G.add(m); }
    return G;
  }
  return {stendi,gruppo};
}

/* dove comincia e finisce ogni cordolo, in metri di pista contati da i0. Stessa regola di pathKerb */
function tratti(i0){
  const si=i=>{ const j=i%N; return CORDOLI[j]&&!inTerra(j-3)&&!inTerra(j+3); }, r=[]; let a=-1;
  for(let i=i0;i<=i0+N;i++){ if(si(i)){ if(a<0) a=i; if(i<i0+N) continue; } if(a>=0){ const b=si(i)?i:i-1; if(b>a) r.push([a,b]); a=-1; } } return r;
}
/* i tratti di bordo coperti da altro, per lato: [{u(l), w(l)}], dal metro u al metro w. Dipendono da l perché la riva di un fiume taglia la strada di sbieco */
function coperture(v,x){
  const riga=[], tutto=[], nude=[], fisso=(a,b)=>({u:()=>a,w:()=>b});
  if(PISTA.terra) nude.push([PISTA.terra[0]-linguaTerra(v>0?23:0,12.9),PISTA.terra[1]+linguaTerra(v>0?23:0,78.2)]);      // la terra copre la riga fino in punta alle lingue trascinate sull'asfalto
  for(const i of SECT) if(!inTerra(i)) riga.push(fisso(i-.25,i+.25));      // qui c'è la tacca gialla
  const acqua=FONDI.find(f=>f.tipo==='acqua');
  for(const f of FONDI){
    if(f.tipo==='acqua'){ const m=(f.da+f.a)/2, riva=(l,d)=>{ const dentro=s=>FONDI.some(g=>g.tipo==='acqua'&&x.isPointInPath(g.path,...punto(s,v*l))); let s=m; while(Math.abs(s-m)<60&&dentro(s)) s+=d*.5; let a=s-d*.5, b=s; for(let k=0;k<8;k++){ const c=(a+b)/2; dentro(c)?a=c:b=c; } return b; };
      const U=new Map(), W=new Map(), ricorda=(M,l,d)=>{ if(!M.has(l)) M.set(l,riva(l,d)); return M.get(l); }; tutto.push({u:l=>ricorda(U,l,-1),w:l=>ricorda(W,l,1),fango:!!(acqua&&acqua.asse)}); }
    else if(f.tutta) nude.push([f.da,f.a]); }      // pavé e ghiaccio su tutta la strada coprono la riga, non i cordoli
  for(const z of nude) riga.push(fisso(...z));      // nude = dove il cordolo tocca la strada senza riga in mezzo
  return {riga:[...riga,...tutto],tutto,nude};
}

/* PROFILO DEL CORDOLO IN RILIEVO, da 0 (lato strada) a 1 (lato erba): uno scalino basso, una rampa che sale verso fuori, poi giù. Come i cordoli veri, e si vede perché ogni faccia prende
   una luce diversa. L'altezza è solo disegno (cursore «Cordoli in rilievo», LUCE.cordoli): quella che la ruota sente è hKerb, molto più bassa */
const PROFILO=[[0,0],[.12,.45],[.78,1],[1,0]];
const RILUCE=4;      // per la luce la pendenza conta quattro volte: con quella vera (una decina di centimetri su un metro e mezzo) le tre facce avrebbero lo stesso colore e il rilievo non si leggerebbe
const quotaP=w=>{ for(let k=1;k<PROFILO.length;k++) if(w<=PROFILO[k][0]){ const [a,p]=PROFILO[k-1], [b,q]=PROFILO[k]; return p+(q-p)*(w-a)/(b-a); } return 0; };
/* quanto è alto il cordolo nel punto x, y: serve ai segni neri, che se no finirebbero sotto */
export function rialzo(x,y,alto){ if(!alto||terrainAt(x,y)!==KERB) return 0; let [i,d]=nearestIdx(x,y,stato.trackIdx,40); if(d>HALF+KERBW+1) [i,d]=nearestIdx(x,y,0,N); return alto*quotaP(Math.max(0,Math.min(1,(d-mezza(i))/KERBW))); }

export function stendiBordi(M,alto=0){
  const A=adesivo(M), x=document.createElement('canvas').getContext('2d'), R=HALF+KERBW;
  const si=i=>CORDOLI[i%N]; let i0=0; while(i0<N-1&&[-8,-4,0,4,8].some(k=>si(i0+k+N))) i0++;      // parto da un punto senza cordoli, così nessuno resta spezzato dal traguardo
  for(const v of [1,-1]){
    const K=tratti(i0), metri=new Set(), blocchi=[];
    for(let i=0;i<=N;i++){ metri.add(i0+i); if(i<N&&Math.abs(CURV[(i0+i)%N])>1/45) metri.add(i0+i+.5); }      // nelle curve strette un punto ogni mezzo metro: il bordo resta tondo
    /* CODA: sulle piste a punti la fisica chiude ogni cordolo con un arco di cerchio centrato sull'ultimo punto i, che si assottiglia per circa 5,6 m. coda = quanto è lunga su questo lato, bordoCoda = fin dove arriva al metro s */
    const meta=(a,b,f)=>{ for(let k=0;k<14;k++){ const c=(a+b)/2; f(c)?a=c:b=c; } return a; }, nelCerchio=(s,l,i)=>{ const p=punto(s,v*l), c=CL[i%N]; return Math.hypot(p[0]-c[0],p[1]-c[1])<=R; };
    const coda=(i,d)=>QUOTA?0:meta(0,R,m=>nelCerchio(i+d*m,HALF,i)), bordoCoda=(s,i)=>nelCerchio(s,HALF,i)?meta(HALF,R,l=>nelCerchio(s,l,i)):HALF;
    /* BLOCCHI: lunghi 2 m sul bordo dove stanno, non sulla linea centrale: così sono uguali dentro e fuori dalla curva. In numero dispari: si comincia e si finisce col rosso */
    const terra=PISTA.terra?[0,N].map(g=>[PISTA.terra[0]+g,PISTA.terra[1]+g]):[], file=[];      // davanti alla terra battuta la coda si ferma con un taglio dritto: più in là resterebbero schegge strette come aghi lungo il suo bordo
    for(const [a,b] of K){ let s0=a-coda(a,-1), s1=b+coda(b,1); for(const [p,q] of terra){ if(b<p) s1=Math.min(s1,p+SOTTO); if(a>q) s0=Math.max(s0,q-SOTTO); } const F=file.at(-1); for(let d=0;d<a-s0;d+=.5) metri.add(a-d); for(let d=0;d<s1-b;d+=.5) metri.add(b+d);
      if(F&&F.s1>=s0){ F.s1=s1; F.pezzi.push([a,b]); } else file.push({s0,s1,pezzi:[[a,b]]}); }      // due cordoli vicini con le code accavallate: per la fisica è uno solo, con una strettoia in mezzo
    for(const {s0,s1,pezzi} of file){ const n=Math.ceil((s1-s0)*4), lun=[0]; let P=punto(s0,v*(HALF+KERBW/2)); for(let k=1;k<=n;k++){ const Q=punto(s0+(s1-s0)*k/n,v*(HALF+KERBW/2)); lun.push(lun[k-1]+Math.hypot(Q[0]-P[0],Q[1]-P[1])); P=Q; }
      const quanti=Math.max(1,2*Math.round((lun[n]/BLOCCO-1)/2)+1), tagli=[s0]; for(let q=1,k=0;q<quanti;q++){ const m=lun[n]*q/quanti; while(lun[k+1]<m) k++; tagli.push(s0+(s1-s0)*(k+(m-lun[k])/(lun[k+1]-lun[k]))/n); } tagli.push(s1);
      tagli.forEach(s=>metri.add(s)); blocchi.push({pezzi,tagli}); }
    const C=coperture(v,x), giro=z=>[z,{...z,u:l=>z.u(l)+N,w:l=>z.w(l)+N}], cop={riga:C.riga.flatMap(giro),tutto:C.tutto.flatMap(giro)}, nude=C.nude.flatMap(([p,q])=>[[p,q],[p+N,q+N]]); for(const z of nude) for(const s of z) if(s>i0&&s<i0+N) metri.add(s);
    let S=[...metri].sort((p,q)=>p-q); S=S.filter((s,k)=>!k||s-S[k-1]>1e-6);
    /* fango trascinato sulle rive: sporca riga e cordoli come l'asfalto che hanno accanto */
    const tinta=(c,s,l)=>{ let m=0; for(const z of cop.tutto) if(z.fango){ const d=Math.min(Math.abs(s-z.u(l)),Math.abs(s-z.w(l))); m=Math.max(m,.65*(1-d/2.8)); } return m>0?c.clone().convertLinearToSRGB().lerp(FANGO,m).convertSRGBToLinear():c; };      // mescolati come fa la tela 2D, sui numeri "per l'occhio": in quelli della luce il fango quasi sparirebbe
    /* un pezzo di bordo tra due metri: q = quattro angoli [metro, lato], in giro. Ogni copertura lo accorcia prima e dopo di sé */
    const posa=(q,c,zone,z=null,g)=>{ let pezzi=[q]; for(const z of zone){ const U=q.map(e=>z.u(e[1])), W=q.map(e=>z.w(e[1])); if(q.every((e,k)=>e[0]<=U[k])||q.every((e,k)=>e[0]>=W[k])) continue;
        pezzi=pezzi.flatMap(p=>[p.map(([s,l])=>[Math.min(s,z.u(l)),l]),p.map(([s,l])=>[Math.max(s,z.w(l)),l])]).filter(p=>p[2][0]-p[0][0]>1e-4||p[3][0]-p[1][0]>1e-4); }
      for(const p of pezzi) A.stendi([p[0],p[2],p[3],p[1]].map(([s,l])=>{ const k=tinta(c,s,l); return [...punto(s,v*l),k.r,k.g,k.b,z?z(s,l):0]; }),g); };
    let k=0, b=0;
    for(let n=0;n<S.length-1;n++){ const s0=S[n], s1=S[n+1], m=(s0+s1)/2;
      posa([[s0,HALF-RIGA],[s0,HALF],[s1,HALF-RIGA],[s1,HALF]],RIGHE,cop.riga);      // resta intera anche accanto a una lastra di ghiaccio che la morde: seguirne il bordo la faceva strozzare a spigoli
      while(k<blocchi.length&&m>blocchi[k].tagli.at(-1)){ k++; b=0; } if(k===blocchi.length||m<blocchi[k].tagli[0]) continue;
      const Q=blocchi[k]; while(m>Q.tagli[b+1]) b++; const fuori=s=>Math.max(...Q.pezzi.map(([a,b])=>s>=a&&s<=b?R:s>a-8&&s<b+8?bordoCoda(s,s<a?a:b):HALF));
      /* dove manca la riga (terra, pavé e ghiaccio su tutta la strada) il cordolo scende sulla strada quanto lei: con 15 cm, dove la riga finiva, il bordo interno faceva un gradino di 10 cm */
      const e=nude.some(([p,q])=>m>p&&m<q)?HALF-RIGA:HALF, orlo=s=>Math.max(e,fuori(s));
      const colore=b%2?BIANCO:ROSSO; if(!alto){ posa([[s0,e],[s0,orlo(s0)],[s1,e],[s1,orlo(s1)]],colore,cop.tutto); continue; }
      /* in rilievo: tre strisce invece di una. Alle estremità scende a zero in un metro e mezzo, niente gradini in mezzo alla strada */
      const cima=s=>alto*Math.max(0,Math.min(1,(s-Q.tagli[0])/1.5,(Q.tagli.at(-1)-s)/1.5)), z=(s,l)=>{ const w=orlo(s)-e; return w<.05?0:cima(s)*Math.min(1,w/KERBW)*quotaP((l-e)/w); };
      const I=punto(m,v*HALF), E=punto(m,v*R), d=Math.hypot(E[0]-I[0],E[1]-I[1])||1, largo=Math.max(.2,orlo(m)-e);
      for(let q=1;q<PROFILO.length;q++){ const [w0,h0]=PROFILO[q-1], [w1,h1]=PROFILO[q], l=(s,w)=>e+(orlo(s)-e)*w, sale=RILUCE*cima(m)*Math.min(1,largo/KERBW)*(h1-h0)/((w1-w0)*largo);
        posa([[s0,l(s0,w0)],[s0,l(s0,w1)],[s1,l(s1,w0)],[s1,l(s1,w1)]],colore,cop.tutto,z,[sale*(E[0]-I[0])/d,sale*(E[1]-I[1])/d]); } }
    for(const i of SECT) if(!inTerra(i)) A.stendi([[i-.25,HALF-1.2],[i+.25,HALF-1.2],[i+.25,HALF],[i-.25,HALF]].map(([s,l])=>[...punto(s,v*l),GIALLO.r,GIALLO.g,GIALLO.b]));      // tacca del settore
  }
  /* traguardo a scacchi: stesse misure del disegno 2D (drawTrack in vista2d.js), due file di quadri di circa un metro, da riga bianca a riga bianca. Numero pari: gli scacchi restano centrati */
  const [sx,sy]=CL[0], [tx,ty]=TAN[0], meta=mezza(0)-RIGA, L=Math.round(meta), q=meta/L;
  for(let k=-L;k<L;k++) for(let j=0;j<2;j++){ const c=(k+j)%2?NERO:PANNA; A.stendi([[j-1,k*q],[j,k*q],[j,(k+1)*q],[j-1,(k+1)*q]].map(([a,l])=>[sx+tx*a-ty*l,sy+ty*a+tx*l,c.r,c.g,c.b])); }
  return A.gruppo();
}

/* BARRIERA DI GOMME: [x, y, colore] ogni "passo" metri lungo il bordo vero, dove l'erba finisce. Contati sul bordo e non sulla linea centrale: fuori da un tornante resterebbero radi e dentro
   si accavallerebbero. muro(x,y) = per la fisica lì c'è la barriera?
   PASSO COSTANTE. Prima si metteva una gomma appena la distanza dall'ultima superava il passo, provando ogni 12,5 cm di linea centrale: sulle piste coi punti radi le gomme finivano
   a 1,37 m invece di 1,25, e dove il giro si chiude l'ultima restava a 1,1-2,3 m dalla prima. Ora misuro tutto il giro del bordo e lo divido in un numero intero di passi uguali.
   DUE FILE CHE SI INCONTRANO (dentro un tornante il bordo si ripiega su quello del rettilineo accanto): una gomma di un'altra fila deve stare ad almeno 1,2 m, cioè 20 cm d'aria.
   A 1,05 sembravano toccarsi; sovrapposte sfarfallerebbero, perché le facce di sopra sono alla stessa altezza */
export function postiGomme(lato,passo,muro){
  const r=[], vicine=new Map(), chiave=(x,y)=>Math.floor(x/2)+'|'+Math.floor(y/2), FINE=.125;
  const entro=(x,y,d,tranne)=>{ let n=0; for(const a of [-2,0,2]) for(const b of [-2,0,2]) for(const q of vicine.get(chiave(x+a,y+b))||[]) if(q!==tranne&&Math.hypot(q[0]-x,q[1]-y)<d) n++; return n; };      // quante gomme ci sono a meno di d metri (d fino a 2)
  for(const v of [1,-1]){
    const M=Math.round(N/FINE), lun=new Float64Array(M+1); let P=punto(0,v*lato);
    for(let k=1;k<=M;k++){ const Q=punto(k*FINE,v*lato); lun[k]=lun[k-1]+Math.hypot(Q[0]-P[0],Q[1]-P[1]); P=Q; }      // metri di bordo percorsi fino al punto k
    const quante=Math.max(2,2*Math.round(lun[M]/passo/2)), d=lun[M]/quante; let k=0, ultima=null;      // in numero pari: sul giro chiuso bianche e nere si alternano anche tra l'ultima e la prima
    for(let q=0;q<quante;q++){ const m=q*d; while(lun[k+1]<m) k++; const s=(k+(m-lun[k])/(lun[k+1]-lun[k]||1))*FINE, Q=punto(s,v*lato);
      if(!muro(...Q)||muro(...punto(s,v*(lato-1.7)))){ ultima=null; continue; }
      if(entro(...Q,1.2,ultima)||ultima&&Math.hypot(ultima[0]-Q[0],ultima[1]-Q[1])<.9*d) continue;      // la precedente della stessa fila sta a un passo: lei non conta, se il bordo non si ripiega
      const g=[...Q,q%2]; r.push(g);      /* colore dal posto sul giro e non dal conteggio: una gomma saltata altrove non scambia più bianche e nere dove il giro si chiude */
      ultima=g; const c=chiave(...Q); if(!vicine.has(c)) vicine.set(c,[]); vicine.get(c).push(g); }
  }
  /* dove due file si incontrano a punta può restarne una da sola, fuori allineamento: via */
  return r.filter(([x,y])=>entro(x,y,1.2*passo)>1);      // una è lei stessa
}

/* GHIACCIO LUCIDO: una pelle trasparente stesa sulle lastre dipinte, che fa solo i riflessi. Uno specchio vero costringerebbe a disegnare la scena due volte; qui la scheda video calcola per ogni punto
   da che parte rimbalza lo sguardo e ci mette quello che troverebbe lì: il cielo, più chiaro verso l'orizzonte, una fila d'alberi sfumata e il sole.
   Più lo sguardo è radente, più riflette (legge di Fresnel): da dietro la lastra è quasi uno specchio, dall'alto si vede il ghiaccio sotto. Alberi e auto riflessi sono finti o mancano: è luce, non uno specchio */
export const GELO={ forza:{value:0.7}, sole:{value:new T.Vector3(0,1,0)}, tinta:{value:new T.Color(0xffffff)}, cielo:{value:new T.Color(0x58abe2)} };
export function stendiGhiaccio(M,rumore){
  const A=adesivo(M); let c=false; for(const f of FONDI) if(f.tipo==='ghiaccio'){ c=true; const [a,b]=f.rive; for(let i=1;i<a.length;i++) A.stendi([a[i-1],b[i-1],b[i],a[i]].map(p=>[...p,1,1,1])); }
  if(!c) return null;
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,uniforms:{uForza:GELO.forza,uSole:GELO.sole,uTinta:GELO.tinta,uCielo:GELO.cielo,uRumore:rumore},
    vertexShader:`varying vec3 vP, vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader:`varying vec3 vP, vN; uniform float uForza; uniform vec3 uSole, uTinta, uCielo; uniform sampler2D uRumore;
      void main(){
        vec3 a=texture2D(uRumore,vP.xz/23.).rgb-.5, b=texture2D(uRumore,mat2(.8,.6,-.6,.8)*vP.xz/7.).rgb-.5;      // il ghiaccio non è un vetro: onde larghe, così i riflessi tremano
        float calma=1./(1.+distance(cameraPosition,vP)/25.);      // lontano le onde sono più piccole di un pixel: si spianano, se no sfarfallano
        vec3 V=normalize(cameraPosition-vP), N=normalize(normalize(vN)+vec3(a.g+.35*b.g*calma,0.,(a.b+.35*b.b)*calma)*.12*calma), R=reflect(-V,N); R.y=abs(R.y);
        float F=.10+.90*pow(1.-clamp(dot(N,V),0.,1.),3.);      // quanto riflette: poco a picco, quasi tutto di striscio
        vec3 cielo=mix(vec3(.90,.95,.98),mix(uCielo,vec3(.80,.88,.93),.5),smoothstep(.02,.55,R.y));
        float giro=atan(R.z,R.x), cime=.05+.07*texture2D(uRumore,vec2(giro*1.9,.3)).r+.05*texture2D(uRumore,vec2(giro*.6,.7)).g; cielo=mix(vec3(.30,.38,.40),cielo,smoothstep(cime-.09,cime+.09,R.y));      // gli alberi all'orizzonte
        float s=max(dot(R,normalize(uSole)),0.), luce=2.*pow(s,160.)+.5*pow(s,10.);      // il sole: un lampo stretto e un alone largo
        gl_FragColor=vec4(cielo+uTinta*luce,clamp(uForza*(F*1.25+.12)+luce*uForza,0.,.92));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const G=A.gruppo(mat); G.traverse(o=>{ if(o.isMesh){ o.receiveShadow=false; o.renderOrder=-2; } }); return G;      // sotto segni, ombre di contatto e piazzole
}
