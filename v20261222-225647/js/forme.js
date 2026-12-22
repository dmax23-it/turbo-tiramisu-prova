/* =====================================================================
   LE FORME DELLE NOVE AUTO SPECIALI
   Qui c'è solo il disegno: quali sagome, dove, di che colore. Gli attrezzi (pezzi, vernici, ruote, parafanghi) stanno in carrozzeria.js, che li passa a ogni forma.
   Due attrezzi fanno quasi tutto:
   - guscio: una fila di sagome dal muso alla coda, come le ordinate di una nave. [x, mezza larghezza, fondo, sommità]
   - volta: l'abitacolo, stessa idea ma più stretto in alto. [x, base, tetto, mezza larghezza in basso, mezza larghezza in alto]
     I vetri sono toppe appoggiate sulla volta: "sopra" = parabrezza, tetto, lunotto; "fianco" = finestrini
   Assi: X = avanti (0 = centro tra gli assi), Y = in alto, Z = destra dell'auto. Misure in metri. Le ruote disegnate sono grandi il doppio del vero,
   quindi le proporzioni sono "da giocattolo": i tratti che fanno riconoscere l'auto sono esagerati apposta.
   x1 = punta del muso, x0 = fine della coda: seguono passo e sbalzi, così la forma regge anche muovendo il cursore del passo
   ===================================================================== */
import { CARS } from './parametri.js';
const NERO=0x16171a, VETRO=0x10161e, FARO=0xfff6d8, BIANCO=0xffffff, GRIGIO=0x8f949b;
/* numeri e stelle sono bianchi; se l'auto è già chiara (Iris, in gara) prendono il colore d'accento del pilota, come le strisce delle altre */
const luce=c=>((c>>16)*.3+(c>>8&255)*.59+(c&255)*.11)/255, segno=(col,acc)=>luce(col)>.72?(luce(acc)<.6?acc:NERO):0xf6f4ee;
/* LIVREA. sua = i colori di serie: è la tua auto. Gli avversari hanno i loro; chi ha una tinta vicina a quella di serie (simile) si veste a rovescio, con le superfici grandi nel colore d'accento: in gara non deve sembrare la tua */
const livrea=C=>{ const D=CARS[C.style], n=s=>parseInt(s.slice(1),16), a=n(C.col), b=n(D.col), sua=C.col===D.col&&C.acc===D.acc; return {sua,simile:!sua&&Math.hypot((a>>16)-(b>>16),(a>>8&255)-(b>>8&255),(a&255)-(b&255))<110}; };
/* seconda tinta: crema o nero, quella che stacca di più sia dalla vernice sia dall'accento */
const stacca=(col,acc)=>{ const q=t=>Math.min(Math.abs(luce(t)-luce(col)),Math.abs(luce(t)-luce(acc))); return q(0xf6f4ee)>=q(NERO)?0xf6f4ee:NERO; };
const due=fn=>{ for(const z of [-1,1]) fn(z); };

/* ala: una tavola tesa da un fianco all'altro, l = mezza larghezza. Ruota attorno al bordo davanti: ang = quanto si alza quello dietro (radianti), così l'aria la schiaccia in giù */
const asse=(pz,x,y,l,corda,sp,ang,c)=>{ const k=Math.cos(ang), q=Math.sin(ang), P=(a,h,z)=>[x-a*k-h*q,y+a*q-h*k,z]; pz.prisma([-l,l].map(z=>[P(0,0,z),P(corda*.5,-sp*.5,z),P(corda,0,z),P(corda*.5,sp,z)]),c); };

/* labbro sotto il bordo d'uscita dell'ala: alto h, cresce col carico. Da dietro un'ala più inclinata si vede di taglio e sembrerebbe più sottile: così invece si legge che spinge di più */
const labbro=(pz,x,y,l,ang,h,c)=>{ const k=Math.cos(ang), q=Math.sin(ang), P=(a,v,z)=>[x-a*k-v*q,y+a*q-v*k,z]; pz.prisma([-l,l].map(z=>[P(-.02,0,z),P(.022,-.012,z),P(.022,h,z),P(-.004,h,z)]),c); };

/* attrezzi legati ai pezzi di QUESTA auto */
export function attrezzi(k){ const {vet}=k;
  const guscio=(pz,ord,col,s=.13)=>{ pz.prisma(ord.map(([x,l,B,A])=>{ const h=A-B, q=Math.min(s,l*.4); return [[x,B,-l*.9],[x,B+h*.25,-l],[x,A-h*.3,-l],[x,A,-l+q],[x,A,l-q],[x,A-h*.3,l],[x,B+h*.25,l],[x,B,l*.9]]; }),col);
    const alt=x=>{ for(let i=0;i+1<ord.length;i++){ const a=ord[i],b=ord[i+1]; if(x<=a[0]&&x>=b[0]) return a[3]+(b[3]-a[3])*(a[0]-x)/(a[0]-b[0]); } return x>ord[0][0]?ord[0][3]:ord[ord.length-1][3]; };
    /* nastro sul cofano o sulla coda: da, a (da davanti a dietro), centro z, mezza larghezza */
    const nastro=(p,da,a,z,l,c,su=.014)=>p.prisma([da,...ord.map(o=>o[0]).filter(x=>x<da-.01&&x>a+.01),a].map(x=>[[x,alt(x)-.03,z-l],[x,alt(x)+su,z-l],[x,alt(x)+su,z+l],[x,alt(x)-.03,z+l]]),c);
    /* fondo = il bordo di sotto di ogni sagoma [x, mezza larghezza, quota]: lo usa il sotto (sottoscocca) per stendere il pianale */
    return {alt,nastro,fondo:ord.map(([x,l,B])=>[x,l*.9,B])}; };
  const volta=(pz,sez,col)=>{ const smu=([,b,t])=>Math.min(.06,(t-b)*.4);
    pz.prisma(sez.map(s=>{ const [x,b,t,wb,wt]=s, c=smu(s); return [[x,b,-wb],[x,t-c,-wt],[x,t,-wt+c*1.5],[x,t,wt-c*1.5],[x,t-c,wt],[x,b,wb]]; }),col);
    const in_=x=>{ for(let i=0;i+1<sez.length;i++){ const a=sez[i],b=sez[i+1]; if(x<=a[0]+1e-9&&x>=b[0]-1e-9){ const u=(a[0]-x)/(a[0]-b[0]); return a.map((v,j)=>v+(b[j]-v)*u); } } return sez[0]; };
    const xs=(da,a)=>[da,...sez.map(s=>s[0]).filter(x=>x<da-.01&&x>a+.01),a];
    /* toppa sul tetto: un nastro solo, staccato dalla lamiera di su lungo la perpendicolare. Dove la pendenza cambia uso la perpendicolare di mezzo (come l'angolo di una cornice):
       a tratti separati le punte si accavallerebbero a un millimetro l'una dall'altra, e in movimento sfarfallano */
    const sopra=(p,da,a,f,c,su=.014,z0=0)=>{ const S=xs(da,a).map(in_), N=S.slice(1).map((B,i)=>{ const A=S[i], dx=A[0]-B[0], dy=A[2]-B[2], n=Math.hypot(dx,dy); return [-dy/n,dx/n]; });
      p.prisma(S.map((s,i)=>{ const u=N[Math.max(0,i-1)], v=N[Math.min(N.length-1,i)], k=su/(1+u[0]*v[0]+u[1]*v[1]), nx=(u[0]+v[0])*k, ny=(u[1]+v[1])*k, q=(s[4]-smu(s)*1.5)*f;
        return [[s[0]-nx,s[2]-ny,z0-q],[s[0]+nx,s[2]+ny,z0-q],[s[0]+nx,s[2]+ny,z0+q],[s[0]-nx,s[2]-ny,z0+q]]; }),c); };
    /* intero = un vetro solo, teso tra i due capi e un po' più in fuori: dove il tetto scende la fiancata è svirgolata e spunterebbe a schegge */
    const fianco=(da,a,v0,v1,intero=false)=>{ const c=VETRO, p=vet, su=intero?.035:.013, L=intero?[da,a]:xs(da,a), at=(s,v)=>{ const t=s[2]-smu(s); return [s[1]+(t-s[1])*v,s[3]+(s[4]-s[3])*v]; };
      due(z=>{ for(let i=0;i+1<L.length;i++){ const P=(x,v)=>{ const [y,w]=at(in_(x),v); return [x,y+.004,z*(w+su)]; }, q=[P(L[i],v0),P(L[i+1],v0),P(L[i+1],v1),P(L[i],v1)], d=[q[0][0],q[0][1],0]; p.tri(q[0],q[1],q[2],d,k.tinta(c)); p.tri(q[0],q[2],q[3],d,k.tinta(c)); } }); };
    return {sopra,fianco,in_}; };
  /* disco con l'asse lungo X (fari tondi, ruota di scorta) */
  const disco=(pz,x,y,z,r,l,c,n=10,r2=r)=>pz.prisma([[x-l/2,r],[x+l/2,r2]].map(([X,q])=>Array.from({length:n},(_,i)=>{ const t=(i+.5)/n*2*Math.PI; return [X,y+Math.sin(t)*q,z+Math.cos(t)*q]; })),c);
  /* faro tondo rivolto in avanti e un po' in su: dalla telecamera alta un faro verticale si vede di taglio e sembra una scheggia. da, a = spessore lungo il suo asse */
  const faro=(pz,x,y,z,r,da,a,c,r2=r,su=.68,av=.73)=>pz.prisma([[da,r],[a,r2]].map(([h,q])=>Array.from({length:12},(_,i)=>{ const t=-(i+.5)/12*2*Math.PI, s=Math.sin(t)*q; return [x-s*su+h*av,y+s*av+h*su,z+Math.cos(t)*q]; })),c);
  return {guscio,volta,disco,faro}; }

export const FORME={

/* DUE CAVILLI. Si riconosce da: cofano stretto a ogiva, parafanghi gonfi staccati, faroni tondi appesi fuori, tettuccio di tela ad arco unico fino alla coda */
cavilli(k){ const {ver,opa,vet,far,sto,x0,x1,COL,TETTO,attr}=k, {guscio,volta,faro}=attr, cr=x1-1.18;      // cr = dove finisce il cofano
  const sc=guscio(ver,[[cr+.12,.62,-.30,.40],[cr-.2,.72,-.30,.42],[x0+.30,.72,-.30,.42],[x0+.06,.66,-.26,.38],[x0,.60,-.20,.28]],COL);      // scatola sotto i finestrini
  const c=guscio(ver,[[x1,.22,-.16,.10],[x1-.10,.31,-.22,.24],[x1-.45,.40,-.26,.36],[cr+.02,.56,-.28,.47]],COL,.16);                 // cofano
  for(const z of [-.2,-.07,.07,.2]) c.nastro(opa,x1-.42,cr+.16,z,.016,0x5d7f86,.02);                                     // nervature
  opa.scatola(x1+.005,-.02,0,.05,.22,.40,NERO,1,.8); for(const y of [-.06,.02]) far.scatola(x1+.035,y,0,.02,.025,.34,0xc9ccd2);
  opa.scatola(x1+.03,-.22,0,.10,.10,1.25,GRIGIO);                                                                        // paraurti a tubo
  due(z=>{ faro(ver,x1-.33,.45,z*.50,.13,-.20,.02,COL,.20); faro(far,x1-.33,.45,z*.50,.17,.0,.05,FARO,.15); opa.scatola(x1-.45,.30,z*.30,.06,.06,.5,NERO); });
  const v=volta(ver,[[cr+.10,.40,.44,.68,.62],[cr-.16,.40,1.00,.69,.55],[cr-.50,.40,1.14,.69,.54],[cr-.85,.40,1.19,.69,.54],[cr-1.15,.40,1.16,.69,.54],[cr-1.65,.40,1.00,.69,.54],[x0+.30,.40,.76,.69,.54],[x0+.04,.36,.42,.66,.56]],COL);
  v.sopra(vet,cr+.06,cr-.13,.92,VETRO); v.fianco(cr-.10,cr-.72,.18,.86); v.fianco(cr-.80,cr-1.36,.18,.86); v.fianco(cr-1.44,cr-1.98,.22,.82,true);
  v.sopra(ver,cr-.20,x0+.62,1.12,TETTO,.035); for(let i=0;i<6;i++){ const x=cr-.26-i*.28; if(x>x0+.70) v.sopra(opa,x,x-.05,1.20,0xa89a76,.07); }      // tela e centine
  v.sopra(vet,x0+.54,x0+.30,.8,VETRO); v.sopra(opa,x0+.22,x0+.08,.9,NERO,.016);
  due(z=>{ sto.scatola(x0-.01,.24,z*.50,.12,.30,.18,BIANCO); ver.scatola(cr-.02,.60,z*.74,.07,.10,.26,COL); });
  opa.scatola(x0-.02,-.18,0,.10,.10,1.2,GRIGIO); opa.scatola(k.ox,-.28,0,1.5,.08,1.36,NERO);
  return {fondo:[...c.fondo,...sc.fondo.slice(1)]}; },      // il pianale: cofano, poi la scatola sotto i finestrini

/* MERENDERS. Una scatola: spigoli vivi, parabrezza dritto, frecce appoggiate sui parafanghi, ruota di scorta sul portellone */
merenders(k){ const {ver,opa,vet,far,sto,x0,x1,yt,W,COL,attr}=k, {guscio,volta,disco}=attr, cr=x1-1.12, coda=x0+.12;
  const sc=guscio(ver,[[x1,W*.98,-.14,yt-.008],[x1-.04,W,-.26,yt],[cr,W,-.28,yt+.02],[coda,W,-.28,yt+.02]],COL,.05);
  ver.prisma([x1-.08,cr+.04].map(x=>[[x,yt-.01,-.46],[x,yt+.055,-.42],[x,yt+.055,.42],[x,yt-.01,.46]]),COL);              // gobba piatta sul cofano
  due(z=>opa.scatola((x1+cr)/2,yt+.012,z*.50,.86,.014,.02,NERO));
  opa.scatola(x1+.005,yt-.30,0,.05,.34,W*1.86,NERO); for(const y of [-.40,-.30,-.20]) ver.scatola(x1+.035,yt+y,0,.02,.035,.62,0xb8bdc4);
  due(z=>{ disco(far,x1+.022,yt-.30,z*.56,.135,.036,FARO,12);      /* dentro la mascherina: se sporgono sopra, di profilo resta una scheggia bianca */ ver.scatola(x1-.22,yt+.04,z*(W-.12),.36,.09,.19,COL,.85,.85); far.scatola(x1-.20,yt+.115,z*(W-.12),.24,.08,.14,0xff9418,.75,.75); });      // fari tondi e frecce: il suo tratto più famoso
  opa.scatola(x1+.06,-.20,0,.18,.20,W*2.06,NERO); opa.scatola(coda-.06,-.20,0,.16,.18,W*2.04,NERO);
  due(z=>{ opa.scatola(-.05,yt-.30,z*(W+.005),k.C.L-1.37,.07,.03,NERO);      /* finisce sotto il bordo dei parafanghi, se no rispunta nel vano ruota */ opa.scatola(k.ox,-.30,z*(W+.04),k.C.L*.52,.06,.22,NERO); });
  const v=volta(ver,[[cr+.06,yt,yt+.05,W-.05,W-.07],[cr-.10,yt,yt+.72,W-.04,W-.11],[cr-.16,yt,yt+.76,W-.04,W-.11],[coda+.10,yt,yt+.76,W-.04,W-.11],[coda,yt,yt+.72,W-.04,W-.12]],COL);      // tetto dello stesso colore: di due colori sembra un'altra fuoristrada, inglese
  v.sopra(vet,cr+.04,cr-.08,.95,VETRO,.018); v.fianco(cr-.22,cr-.86,.16,.88); v.fianco(cr-.96,cr-1.62,.16,.88); v.fianco(cr-1.72,coda+.14,.16,.88);
  due(z=>{ opa.scatola((cr+coda)/2-.05,yt+.80,z*(W-.20),(cr-coda)*.80,.04,.04,NERO); vet.scatola(coda-.006,yt+.46,z*.44,.02,.40,.30,VETRO); });      // portapacchi; lunotti ai lati della scorta
  disco(opa,coda-.14,yt+.10,.06,.44,.22,NERO,14); disco(ver,coda-.27,yt+.10,.06,.34,.06,0xb8bdc4,14,.36); disco(ver,coda-.31,yt+.10,.06,.16,.04,COL,10,.2);
  due(z=>{ sto.scatola(coda-.05,yt+.07,z*(W-.13),.12,.28,.17,BIANCO);      /* sopra i parafanghi, se no le ruote giganti li coprono */ ver.scatola(cr-.06,yt+.22,z*(W+.14),.08,.22,.18,NERO); });
  return {fondo:sc.fondo}; },

/* CATORCHAM. Un siluro con le ruote fuori: niente tetto, fari su stecche, parafanghi da bicicletta davanti, roll-bar, chi guida è all'aria */
catorcham(k){ const {ver,opa,vet,far,sto,x0,x1,COL,ACC,attr}=k, {guscio,disco,faro}=attr, pa=-.02, se=-.78;      // pa = parabrezza, se = schienali
  const c=guscio(ver,[[x1,.20,-.20,-.02],[x1-.06,.27,-.25,.06],[x1-.30,.33,-.28,.14],[x1-.95,.42,-.30,.25],[pa+.12,.52,-.30,.33],[pa-.05,.55,-.30,.33]],COL,.15);
  const ab=guscio(ver,[[pa-.03,.55,-.30,.12],[se+.02,.58,-.30,.12]],NERO,.05); due(z=>ver.scatola((pa+se)/2,.02,z*.565,pa-se+.06,.62,.10,COL));      // abitacolo scavato e fiancate
  const co=guscio(ver,[[se+.04,.58,-.30,.34],[x0+.10,.56,-.26,.34],[x0,.52,-.18,.28]],COL,.10);
  c.nastro(ver,x1-.02,pa+.14,0,.11,ACC,.016); ver.prisma([se+.02,x0+.04].map(x=>[[x,.30,-.11],[x,.355,-.11],[x,.355,.11],[x,.30,.11]]),ACC);
  guscio(opa,[[x1+.015,.14,-.15,-.05],[x1-.03,.17,-.17,-.02]],NERO,.05);                                                      // bocca
  for(let i=0;i<4;i++) c.nastro(opa,x1-1.0-i*.09,x1-1.045-i*.09,.28,.07,NERO,.018);                                        // feritoie
  due(z=>{ opa.scatola(x1-.62,.14,z*.44,.05,.05,.36,NERO); faro(ver,x1-.58,.30,z*.50,.10,-.18,.02,COL,.165); faro(far,x1-.58,.30,z*.50,.14,.0,.05,FARO,.125);
    for(const dx of [.16,-.16]) opa.prisma([[[k.C.L/2+dx,-.16,z*.30],[k.C.L/2+dx,-.11,z*.30],[k.C.L/2+dx+.06,-.11,z*.30],[k.C.L/2+dx+.06,-.16,z*.30]],[[k.C.L/2-.08,-.30,z*.85],[k.C.L/2-.08,-.25,z*.85],[k.C.L/2-.02,-.25,z*.85],[k.C.L/2-.02,-.30,z*.85]]],NERO); });      // triangoli delle sospensioni
  opa.scatola(x1-1.25,-.06,.56,1.05,.09,.10,GRIGIO); opa.scatola(-.28,-.16,.62,.95,.11,.12,GRIGIO);                        // scarico lungo il fianco
  vet.prisma([[[pa+.03,.33,-.48],[pa+.05,.33,-.48],[pa+.05,.33,.48],[pa+.03,.33,.48]],[[pa-.12,.62,-.43],[pa-.10,.62,-.43],[pa-.10,.62,.43],[pa-.12,.62,.43]]],0x5f7f95); opa.scatola(pa-.11,.64,0,.05,.05,.94,0xd5d9de);
  due(z=>opa.prisma([[pa+.04,.32,.48],[pa-.11,.64,.44]].map(([x,y,l])=>[[x-.03,y,z*l-.025],[x+.03,y,z*l-.025],[x+.03,y,z*l+.025],[x-.03,y,z*l+.025]]),0xd5d9de));      // cornice chiara: è lei che fa vedere il parabrezza
  due(z=>{ opa.scatola(se+.13,.26,z*.26,.14,.44,.38,0x2a2c31,.8,.9); opa.scatola(se-.06,.50,z*.46,.06,.42,.06,GRIGIO); }); opa.scatola(se-.06,.72,0,.06,.06,.98,GRIGIO);      // sedili e roll-bar
  opa.scatola(se+.30,.30,-.26,.26,.26,.34,0x2b3d66,.8,.8); disco(ver,se+.26,.56,-.26,.13,.10,ACC,10,.155); disco(ver,se+.35,.56,-.26,.155,.08,ACC,10,.13); vet.scatola(se+.395,.57,-.26,.02,.07,.19,VETRO);      // pilota: tuta e casco
  opa.scatola(pa-.20,.32,-.26,.03,.18,.20,NERO);                                                                           // volante
  opa.scatola(x0-.01,.02,0,.06,.24,.80,NERO); due(z=>{ sto.scatola(x0-.02,.19,z*.44,.12,.28,.18,BIANCO); });
  return {fondo:[...c.fondo,...ab.fondo,...co.fondo]}; },

/* PORCHETTA TURBO. Fari tondi in cima ai parafanghi, cofano basso, tetto che scende in un arco solo fino al paraurti, fianchi larghi dietro, alettone a vassoio */
porchetta(k){ const {ver,opa,vet,far,sto,x0,x1,W,COL,ACC,attr}=k, {guscio,volta,faro}=attr, cr=x1-1.28;
  /* muso: il cofano parte da dietro il paraurti e sale basso fino al parabrezza, più basso dei parafanghi. Quasi dritto: con una piega a metà, di fianco faceva il gomito */
  const c=guscio(ver,[[x1-.08,W*.93,-.28,-.02],[x1-.45,W*.96,-.30,.10],[cr,W*.97,-.30,.28],[cr-1.0,W*.98,-.30,.32],[x0+.75,W*1.04,-.30,.32],[x0+.30,W*.98,-.28,.22],[x0+.05,W*.88,-.24,.08],[x0,W*.80,-.16,.0]],COL,.16);
  /* faro tondo QUASI DRITTO: 13° all'indietro. inc = quanto arretra la faccia per ogni metro che sale */
  const inc=Math.tan(13*Math.PI/180), fy=.175, fx=y=>x1-.20-(y-fy)*inc;
  due(z=>{ const zf=z*W*.75;
    /* dorsi dei parafanghi, dal faro al parabrezza. In sezione sono una gobba tonda a sette punti: dentro nascono dal cofano (che resta incavato in mezzo),
       in cima due smussi per lato, fuori scendono sulla spalla della fiancata alla stessa quota della scocca dietro, così la linea di cintura prosegue senza gradino.
       Davanti la sezione è grande quanto la cornice del faro; dietro si abbassa e si stringe fino a morire alla base del montante del parabrezza.
       [x, quota della cresta, centro della cresta, mezza larghezza della cresta, piede dentro, lato fuori]; davanti x segue la faccia inclinata del faro */
    const dorso=([x,yc,zc,w,zi,zo,ys])=>{ const X=y=>x==null?fx(y):x, yh=y=>c.alt(X(y))-.03, q=[[zi,yh(.1)],[zi+.035,yc-.075],[zc-w*.5,yc],[zc+w*.5,yc],[zo-.025,Math.max(yc-.075,ys+.01)],[zo,ys],[zo,-.1]];
      return q.map(([Z,y])=>[X(y),y,z*Z]); };
    /* ys = quota della spalla di fuori: sopra il muso sta alta, se no il passaruota (che cresce con le ruote) buca il dorso e di tre quarti lascia una fessura;
       verso il parabrezza scende alla spalla della scocca. L'ultima sezione sta tutta sotto la scocca.
       Il piede di dentro resta largo fino al parabrezza: più stretto, la parete del passaruota lontano spuntava sopra il cofano e da fianco si vedeva un triangolino.
       Cresta, centro e larghezza cambiano senza strappi da una sezione all'altra: una cresta più alta in mezzo piegava le facce e da fianco restava un triangolino in ombra */
    ver.prisma([[null,.33,.625,.15,.47,.785,.21],[x1-.32,.345,.635,.15,.46,.80,.23],[x1-.72,.352,.66,.135,.49,.81,.23],[cr+.10,.335,.69,.10,.52,.81,.17],[cr-.04,.29,.72,.08,.58,.81,.14],[cr-.20,.18,.75,.03,.70,.80,.10]].map(dorso),COL);
    /* il faro appoggiato su quella faccia, senza sporgere: cornice nera e vetro a cupola bassa (di fianco si vede la gobbetta, non una lineetta) */
    const su=Math.sin(13*Math.PI/180), av=Math.cos(13*Math.PI/180); faro(opa,fx(fy),fy,zf,.152,-.012,.016,NERO,.152,su,av); faro(far,fx(fy),fy,zf,.140,-.006,.030,FARO,.10,su,av);      // occhioni: la cornice copre quasi tutta la punta, la cupola sporge 3 cm
    /* paraurti: i fanali stanno nella fascia nera, arancione fuori e chiaro dentro; sotto, le prese d'aria */
    far.scatola(x1-.008,-.105,z*.58,.05,.07,.15,0xffa02a); far.scatola(x1-.008,-.105,z*.43,.05,.07,.14,0xe9ecef);
    for(const y of [-.20,-.235]) opa.scatola(x1-.02,y,z*.45,.04,.016,.34,NERO);
    opa.scatola(x1-.22,-.105,z*.797,.16,.04,.02,NERO); });      // la fascia nera sul fianco del paraurti, a filo: più in fuori, da dietro si vedrebbe come un trattino
  /* paraurti pieno, largo quanto i parafanghi: fronte dritta, angoli smussati in tre facce. La parte alta pende all'indietro e prende luce come il cofano */
  const pu=[[-.80,x1-.14],[-.76,x1-.04],[-.66,x1],[.66,x1],[.76,x1-.04],[.80,x1-.14]];
  ver.prisma(pu.map(([z,f])=>[[x1-.30,-.28,z],[f-.02,-.28,z],[f,-.20,z],[f,-.09,z],[f-.05,.02,z],[x1-.30,.05,z]]),COL);      // arriva fin sotto la punta del parafango: di fianco niente gradino
  /* fascia di gomma nera a tutta larghezza, alla quota dei fanali: segue gli stessi smussi */
  opa.prisma(pu.map(([z,f])=>[z*1.015,f+.012]).map(([z,x])=>[[x-.03,-.125,z],[x,-.125,z],[x,-.085,z],[x-.03,-.085,z]]),NERO);
  opa.scatola(x1-.09,-.285,0,.16,.04,W*1.90,NERO);                                                                         // labbro sotto il paraurti
  /* parabrezza DRITTO: sale di .49 m in .29 m, circa 59° sull'orizzontale (prima 43°). Il tetto parte piatto e poi scende nell'arco unico fino alla coda */
  const v=volta(ver,[[cr+.10,.24,.28,.66,.58],[cr-.19,.30,.77,.68,.492],[cr-.80,.30,.82,.68,.47],[cr-1.20,.30,.74,.68,.506],[cr-1.75,.30,.49,.68,.62],[x0+.40,.20,.22,.62,.46]],COL);
  v.sopra(vet,cr+.06,cr-.16,.94,VETRO); v.fianco(cr-.24,cr-1.02,.18,.90); v.fianco(cr-1.10,cr-1.50,.30,.86);      /* dal parabrezza alla coda la fiancata è un piano solo (stessa pendenza in ogni sagoma), così i vetri ci stanno sopra puliti */ v.sopra(vet,cr-1.16,cr-1.70,.86,VETRO);
  const xa=x0+.44;                                                                                                        // alettone: vassoio largo col bordo di gomma nera
  ver.prisma([[xa+.36,.36,.56,.30],[xa+.06,.44,.66,.30],[xa-.28,.48,.70,.40]].map(([x,y,l,g])=>[[x,y-.14,-l*.8],[x,y,-l],[x,y,l],[x,y-.14,l*.8]]),COL);
  opa.prisma([[xa+.10,.44,.75],[xa-.30,.50,.80],[xa-.38,.55,.78]].map(([x,y,l])=>[[x,y-.05,-l],[x,y+.012,-l],[x,y+.012,l],[x,y-.05,l]]),NERO); ver.prisma([[xa+.02,.465,.62],[xa-.22,.50,.66]].map(([x,y,l])=>[[x,y-.03,-l],[x,y+.018,-l],[x,y+.018,l],[x,y-.03,l]]),COL);
  for(let i=0;i<3;i++) opa.scatola(xa-.03-i*.075,.505+i*.011,0,.03,.07,.9,NERO);                                             // griglia del motore
  sto.scatola(x0+.03,.04,0,.12,.15,W*1.62,BIANCO); opa.scatola(x0+.0,-.17,0,.10,.13,W*1.6,NERO); due(z=>opa.scatola(x0-.04,-.24,z*.42,.12,.08,.14,GRIGIO));
  due(z=>ver.scatola(cr-.12,.40,z*.78,.11,.10,.18,COL,.8,.8));
  return {fondo:c.fondo}; },      // specchietti, sulla porta subito dietro il montante

/* SERGENTE QUI (chiave generale, fino al 19 dicembre 2026 «Generale Lì»). Cofano e coda lunghissimi e piatti, muso tutto nero coi fari nascosti, montanti che scendono sulla coda,
   tondi da gara col numero su porte e tetto, 7 per il Sergente (prima una stella sul tetto e il 10 nel riquadro bianco: richiamavano i mezzi militari veri e il telefilm), filetti sabbia su cofano e baule */
generale(k){ const {ver,opa,vet,far,sto,x0,x1,W,COL,attr}=k, {guscio,volta}=attr, cr=x1-1.78;
  const SEGNO=segno(COL,k.ACC), c=guscio(ver,[[x1,W*.95,-.12,.20],[x1-.06,W*.98,-.24,.23],[x1-.9,W,-.28,.27],[cr,W*.97,-.28,.28],[cr-1.0,W*.95,-.28,.26],[x0+1.25,W*1.02,-.28,.33],[x0+.45,W*1.0,-.28,.32],[x0+.05,W*.96,-.20,.29],[x0,W*.94,-.12,.27]],COL,.09);
  opa.scatola(x1+.01,.05,0,.06,.22,W*1.78,NERO); ver.scatola(x1+.03,.05,0,.05,.20,.05,GRIGIO); due(z=>{ far.scatola(x1+.05,.06,z*W*.62,.10,.15,.34,FARO); });
  opa.scatola(x1+.07,-.17,0,.12,.11,W*1.96,0xc9ccd2); due(z=>opa.scatola(x1+.13,-.02,z*.34,.07,.42,.07,NERO)); opa.scatola(x1+.14,.10,0,.06,.06,.74,NERO); opa.scatola(x1+.14,-.10,0,.06,.06,.74,NERO);      // paraurti e barra spingi-pecore
  due(z=>{ c.nastro(opa,x1-.75,cr+.42,z*.14,.065,NERO,.025); });                                                             // prese d'aria, vicine al centro: più in fuori finiscono sotto i parafanghi
  const v=volta(ver,[[cr+.05,.26,.30,W-.16,W-.24],[cr-.50,.26,.76,W-.15,W-.31],[cr-.62,.26,.79,W-.15,W-.31],[cr-1.28,.27,.79,W-.15,W-.31],[cr-1.42,.28,.75,W-.15,W-.30],[cr-2.15,.30,.34,W-.12,W-.22]],COL);
  v.sopra(vet,cr-.01,cr-.47,.95,VETRO); v.fianco(cr-.40,cr-1.22,.20,.90); v.sopra(vet,cr-1.44,cr-1.98,.66,VETRO,.02);      // lunotto stretto tra i due montanti inclinati
  /* NUMERO DI GARA, in coordinate del disegno: u = verso destra di chi legge, v = in su. Il Sergente ha il 7 (barra e gamba obliqua: era il 10 nel riquadro bianco,
     proprio il dettaglio del telefilm); gli avversari portano il loro (C.num, da gara.js), fatto a segmenti come i display, così ognuno è diverso */
  const CIFRA=SEGNO===0xf6f4ee?NERO:0xf6f4ee, N=k.C.num??7,
    SEG={a:[[-.09,.11],[.09,.11],[.09,.16],[-.09,.16]],b:[[.045,.005],[.095,.005],[.095,.16],[.045,.16]],c:[[.045,-.155],[.095,-.155],[.095,.005],[.045,.005]],d:[[-.09,-.155],[.09,-.155],[.09,-.105],[-.09,-.105]],
      e:[[-.095,-.155],[-.045,-.155],[-.045,.005],[-.095,.005]],f:[[-.095,.005],[-.045,.005],[-.045,.16],[-.095,.16]],g:[[-.09,-.02],[.09,-.02],[.09,.03],[-.09,.03]]},
    DISP=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'],
    PEZZI=N===7?[[[-.10,.105],[.10,.105],[.10,.16],[-.10,.16]],[[.10,.105],[.045,.105],[-.06,-.155],[-.005,-.155]]]:[...DISP[N%10]].map(c=>SEG[c]),
    numero=P=>{ for(const q of PEZZI) ver.prisma([0,1].map(l=>q.map(([u,v])=>P(u,v,l))),CIFRA); };
  /* tondo da gara sul tetto, di traverso come sulle auto da corsa: si legge stando sul fianco destro (in su = verso il lato sinistro), così da dietro e in 2D non si capovolge */
  { const xs=cr-.95, an=y=>Array.from({length:14},(_,i)=>{ const t=i*Math.PI/7; return [xs+Math.cos(t)*.30,y,Math.sin(t)*.30]; }); ver.prisma([an(.77),an(.812)],SEGNO);
    numero((u,v,l)=>[xs+u*1.25,.814+l*.014,-v*1.25]); }
  /* sulle porte lo stesso tondo, in piedi. z = lato; destra di chi guarda = verso il muso sul fianco destro, verso la coda sul sinistro.
     Il tondo è nel pezzo dei fari, che non si spegne in ombra: sulla vernice il fianco all'ombra lo faceva grigio-azzurro. Tinta un po' più scura del crema per non abbagliare al sole */
  due(z=>{ const X=cr-.74, Y=.06, an=q=>Array.from({length:14},(_,i)=>{ const t=i*Math.PI/7; return [X+Math.cos(t)*.25,Y+Math.sin(t)*.25,z*q]; }); far.prisma([an(W-.005),an(W+.02)],SEGNO===0xf6f4ee?0xe4dfcf:SEGNO);
    numero((u,v,l)=>[X+z*u,Y+v,z*(W+.02+l*.014)]); });
  /* due filetti sabbia (l'accento) sui bordi di cofano e baule: si vedono dall'alto e di tre quarti */
  due(z=>{ c.nastro(ver,x1-.10,cr+.10,z*(W-.20),.035,k.ACC,.014); c.nastro(ver,cr-2.20,x0+.10,z*(W-.20),.035,k.ACC,.014); });
  opa.scatola(x0-.005,.09,0,.06,.24,W*1.84,NERO); due(z=>{ for(const a of [.34,.66]) sto.scatola(x0-.05,.12,z*W*a,.10,.17,.24,BIANCO); }); c.nastro(opa,x0+.22,x0+.01,0,W*.86,NERO,.012);
  opa.scatola(x0-.05,-.15,0,.12,.11,W*1.92,0xc9ccd2); due(z=>{ opa.scatola(k.ox,-.29,z*(W-.08),1.5,.07,.10,NERO); ver.scatola(cr+.02,.40,z*(W-.05),.10,.09,.18,0xc9ccd2); ver.scatola(cr+.02,.31,z*(W-.12),.05,.16,.05,0xc9ccd2);      /* specchietto e braccetto */ opa.scatola(x0-.02,-.28,z*.40,.20,.07,.09,GRIGIO); });
  return {fondo:c.fondo}; },

/* DIETA INTEGRALE. Scatola spigolosa a due volumi, quattro fari tondi, gobba e griglie sul cofano, parafanghi gonfi, aletta in cima al lunotto.
   Le fasce corrono su cofano, tetto e fiancata: sono loro a farla riconoscere dall'alto. L'aletta segue il cursore «Carico ala posteriore», la lama sotto il muso quello anteriore */
dieta(k){ const {ver,opa,vet,far,sto,x0,x1,yt,W,COL,ACC,C,attr}=k, {guscio,volta,faro}=attr, cr=x1-1.06, tet=yt+C.cabH, {sua,simile}=livrea(C), DUE=stacca(COL,ACC),
    ROSSO=sua?0xd8232a:simile?DUE:ACC, BLU=sua?0x14296b:simile?ACC:DUE, AZZ=sua?0x58b4e6:ACC, FONDO=simile?ACC:COL, PARA=sua?0xd8232a:ACC;      // FONDO = cofano, tetto e ala
  const FASCE=!sua?[[-.295,.093,BLU],[0,.202,ROSSO],[.295,.093,BLU]]:[[-.295,.085,BLU],[-.168,.034,AZZ],[0,.122,ROSSO],[.168,.034,AZZ],[.295,.085,BLU]];      // dal centro: [z, mezza larghezza, colore]
  const c=guscio(ver,[[x1,W*.93,-.14,yt-.17],[x1-.06,W*.98,-.26,yt-.10],[cr,W,-.28,yt],[x0+.12,W,-.28,yt+.02],[x0,W*.95,-.20,yt-.03]],COL,.05);
  const g0=x1-.20, g1=cr+.16, gob=x=>c.alt(x)+.065;      // la gobba del cofano
  ver.prisma([g0,g0-.16,g1].map((x,i)=>[[x,c.alt(x)-.03,-.50],[x,c.alt(x)+(i?.065:.01),-.46],[x,c.alt(x)+(i?.065:.01),.46],[x,c.alt(x)-.03,.50]]),FONDO);
  /* le fasce si fermano 2 cm prima dei capi della gobba: con le facce di testa sullo stesso piano sfarfallano */
  for(const [z,l,t] of FASCE) ver.prisma([g0-.02,g0-.16,g1+.02].map((x,i)=>{ const y=c.alt(x)+(i?.065:.01+.055*.02/.16); return [[x,y-.02,z-l],[x,y+.014,z-l],[x,y+.014,z+l],[x,y-.02,z+l]]; }),t);
  due(z=>{ for(let i=0;i<3;i++){ const a=x1-.44-i*.12, b=a-.065; opa.prisma([a,b].map(x=>[[x,gob(x)-.02,z*.44-.052],[x,gob(x)+.012,z*.44-.052],[x,gob(x)+.012,z*.44+.052],[x,gob(x)-.02,z*.44+.052]]),NERO); } });      // sfoghi ai lati delle fasce, dove i parafanghi non li coprono
  opa.scatola(x1+.005,yt-.27,0,.06,.24,W*1.84,NERO);                                                                      // mascherina
  due(z=>{ faro(far,x1+.058,yt-.275,z*.635,.135,-.02,.035,FARO,.125,.42,.908); faro(far,x1+.052,yt-.275,z*.355,.115,-.02,.035,FARO,.105,.42,.908); });      // i quattro fari, dentro la mascherina e appena rivolti in su
  ver.scatola(x1+.02,-.17,0,.16,.20,W*2.0,COL,.8,1); opa.scatola(x1+.095,-.16,0,.03,.12,W*1.05,NERO); opa.scatola(x1+.05+C.alaF*.033,-.28,0,.14+C.alaF*.067,.04,W*1.96,NERO);
  const v=volta(ver,[[cr+.05,yt,yt+.04,W-.05,W-.12],[cr-.46,yt,tet-.05,W-.05,W-.19],[cr-.58,yt,tet,W-.05,W-.20],[x0+.50,yt,tet,W-.05,W-.20],[x0+.38,yt,tet-.05,W-.05,W-.19],[x0+.04,yt,yt+.08,W-.07,W-.12]],COL);
  v.sopra(vet,cr+.02,cr-.43,.96,VETRO,.018); v.fianco(cr-.50,cr-1.20,.14,.88); v.fianco(cr-1.30,x0+.68,.14,.88); v.sopra(vet,x0+.36,x0+.10,.90,VETRO,.018);
  if(simile) v.sopra(ver,cr-.59,x0+.51,1.1,FONDO,.008);
  const lt=W-.20-.09; for(const [z,l,t] of FASCE) v.sopra(ver,cr-.60,x0+.52,l/lt,t,.016,z);                                  // le stesse fasce sul tetto
  ver.scatola(cr-.80,tet+.05,0,.24,.07,.30,COL,.7,.9); opa.scatola(cr-.685,tet+.045,0,.02,.05,.24,NERO);                  // presa d'aria sul tetto
  { const a=.10+C.alaR*.17, l=W-.14, xa=x0+.50, ya=tet+.10; asse(ver,xa,ya,l,.40,.035,a,FONDO); labbro(ver,xa-.40*Math.cos(a),ya+.40*Math.sin(a),l-.004,a,.035+C.alaR*.035,sua?ROSSO:simile?COL:ACC); due(z=>opa.scatola(xa-.10,tet+.035,z*(W-.30),.14,.12,.04,NERO)); }      // aletta: usa tutta la corsa del cursore
  due(z=>{ const zf=z*(W+.008); for(const [y,h,t] of [[.01,.20,BLU],[.15,.08,AZZ],[.225,.07,ROSSO]]) ver.scatola(-.085,y,zf,C.L-1.37,h,.03,t);      // fasce sulla fiancata
    opa.scatola(k.ox,-.27,z*(W+.01),C.L-1.35,.08,.06,NERO); opa.scatola(cr-.10,yt+.10,z*(W+.06),.12,.11,.20,NERO,.8,.8);
    sto.scatola(x0-.005,yt-.10,z*(W-.20),.12,.17,.30,BIANCO); ver.scatola(-C.L/2-.80,-.40,z*(W+.16),.035,.30,.34,PARA); ver.scatola(C.L/2-.80,-.44,z*(W+.16),.035,.22,.30,PARA); });      // paraspruzzi
  c.nastro(opa,x0+.09,x0+.005,0,W*.84,NERO,.014); opa.scatola(x0-.005,yt-.12,0,.06,.20,W*1.0,NERO); opa.scatola(x0-.03,-.19,0,.14,.18,W*1.96,NERO); opa.scatola(x0-.10,-.27,.42,.14,.09,.11,GRIGIO);
  return {fondo:c.fondo}; },

/* ORECCHIETTA. Bassa e piatta: abitacolo a goccia stretto in mezzo, quattro parafanghi staccati, pinna dorsale e un'ala larga quanto l'auto.
   L'inclinazione dell'ala e la lama davanti seguono i due cursori del carico: la regolazione si vede */
orecchia(k){ const {ver,opa,vet,far,sto,x0,x1,C,attr}=k, rov=livrea(C).simile, COL=rov?k.ACC:k.COL, ACC=rov?k.COL:k.ACC, {guscio,volta,disco}=attr, F=-.50, B=1.12, ra=C.L/2, sb=ra-.74;      // F = fondo, B = mezza larghezza, sb = dove finisce il vano delle ruote
  guscio(opa,[[x1-.02,B,F,F+.05],[x1-.3,B,F,F+.07],[-ra-.5,B,F,F+.07],[x0+.06,B*.9,F+.04,F+.10]],NERO,.02);                // pianale
  { const l=.10+C.alaF*.13; opa.scatola(x1+l/2-.04,F+.03,0,l+.06,.045,B*2.02,NERO); opa.scatola(x1+l-.02,F+.058,0,.035,.016,B*1.96,ACC); }      // lama davanti: più carico, più sporge
  const c=guscio(ver,[[x1,.26,F+.06,-.26],[x1-.12,.36,F+.05,-.16],[x1-.60,.50,F+.05,-.02],[sb+.05,.66,F+.05,.10],[sb-.35,.68,F+.05,.15],[-sb,.68,F+.05,.18],[-ra-.35,.60,F+.10,.12],[x0+.10,.52,F+.16,.0]],COL,.14);      // corpo centrale
  c.nastro(ver,x1-.03,sb+.12,0,.10,ACC,.016);
  due(z=>{ /* muso dei parafanghi: scende davanti alla ruota fino alla lama */
    ver.prisma([[x1-.02,-.36,.40,1.08],[x1-.14,-.20,.46,1.14],[x1-.42,.06,.62,1.20]].map(([x,y,a,b])=>[[x,F+.06,z*a],[x,y,z*(a+.04)],[x,y,z*(b-.05)],[x,F+.06,z*b]]),COL);
    far.prisma([[x1-.05,-.295,.74,1.05],[x1-.36,.035,.90,1.12]].map(([x,y,a,b])=>[[x,y-.04,z*a],[x+.015,y+.014,z*a],[x+.015,y+.014,z*b],[x,y-.04,z*b]]),FARO);
    { const a=.08+C.alaF*.22, q=.26; opa.prisma([1.08,1.26].map(l=>[[x1-.08,-.31,z*l],[x1-.08,-.29,z*l],[x1-.08-q*Math.cos(a),-.29+q*Math.sin(a),z*l],[x1-.08-q*Math.cos(a),-.31+q*Math.sin(a),z*l]]),NERO); }      // baffo
   
    /* fiancate: presa d'aria davanti, poi una spalla piatta fino alla ruota dietro */
    ver.prisma([[sb-.02,-.02,.62,1.0],[sb-.30,.12,.60,1.13],[0,.17,.60,1.16],[-sb+.02,.20,.60,1.15]].map(([x,y,a,b])=>[[x,F+.05,z*a],[x,y,z*a],[x,y,z*(b-.08)],[x,y-.10,z*b],[x,F+.05,z*b]]),COL);
    opa.scatola(sb,-.20,z*.78,.05,.28,.28,NERO); ver.scatola(-.05,-.40,z*1.165,C.L-1.75,.05,.03,ACC);
    for(let i=0;i<3;i++) opa.scatola(-.18-i*.14,.185+i*.006,z*.80,.07,.02,.26,NERO);
    /* specchi tondi: le orecchie */ opa.scatola(sb-.22,.30,z*.56,.04,.04,.26,NERO); disco(ver,sb-.20,.36,z*.70,.115,.10,ACC,10,.08); });
  const v=volta(ver,[[sb+.30,.02,.08,.44,.36],[sb-.35,.10,.56,.50,.31],[sb-.62,.12,.64,.50,.29],[-.20,.12,.64,.48,.27],[-.85,.12,.50,.44,.20],[-ra-.05,.10,.28,.36,.14],[x0+.30,.02,.08,.28,.10]],COL);
  v.sopra(vet,sb+.24,sb-.56,1.12,VETRO,.018); v.fianco(sb-.36,-.12,.30,.92); v.sopra(ver,sb-.66,-.30,.30,ACC,.018);
  opa.scatola(-.28,.70,0,.30,.12,.26,NERO,.8,.8); ver.prisma([[-.34,.60,.80],[-.62,.52,.92],[x0+.60,.10,.90],[x0+.28,.05,.48]].map(([x,a,b])=>[[x,a-.1,-.022],[x,b,-.018],[x,b,.018],[x,a-.1,.022]]),ACC);      // presa d'aria e pinna
  for(let i=0;i<4;i++) due(z=>opa.scatola(-.95-i*.16,.185-i*.012,z*.50,.09,.02,.24,NERO));                                  // sfoghi del motore
  { const a=.05+C.alaR*.13, b=a+.38, xa=x0+.50, ya=.80, f=xa-.42*Math.cos(a), h=ya+.42*Math.sin(a), q=.17;             // ala: piano grande e flap, che insieme girano col cursore
    asse(opa,xa,ya,B+.03,.42,.045,a,0x24262c); asse(ver,f+.03,h+.045,B+.03,q,.025,b,ACC); labbro(ver,f+.03-q*Math.cos(b),h+.045+q*Math.sin(b),B+.026,b,.03+C.alaR*.03,ACC);
    due(z=>{ /* paratie: dietro salgono fin sopra il flap, anche al massimo del cursore */ ver.prisma([B+.03,B+.06].map(l=>[[xa+.07,.66,z*l],[xa+.07,.90,z*l],[xa-.24,1.10,z*l],[xa-.36,1.20,z*l],[xa-.66,1.20,z*l],[xa-.66,.66,z*l]]),COL);
      sto.scatola(xa-.68,ya+.10,z*(B+.045),.05,.32,.06,BIANCO); opa.prisma([[-ra-.10,.10],[xa-.10,ya+.02]].map(([x,y])=>[[x-.10,y,z*.26-.02],[x+.10,y,z*.26-.02],[x+.10,y,z*.26+.02],[x-.10,y,z*.26+.02]]),NERO); }); }
  due(z=>{ ver.prisma([[-ra-.40,.20,.66,1.20],[x0+.12,.06,.62,1.18],[x0+.02,-.06,.62,1.14]].map(([x,y,a,b])=>[[x,F+.14,z*a],[x,y,z*a],[x,y,z*(b-.05)],[x,F+.14,z*b]]),COL); sto.scatola(x0+.01,-.02,z*.90,.10,.14,.40,BIANCO); });      // coda dei parafanghi e stop
  opa.scatola(x0+.05,-.24,0,.10,.30,1.16,NERO); for(const z of [-.54,-.18,.18,.54]) opa.scatola(x0+.10,F+.08,z,.34,.13,.08,0x2a2c31); },      // pinne del diffusore: quattro, basse e piene (Lorenzo, 19 dicembre 2026: le cinque sottili da sotto sembravano un pettine)

/* CAPITONE (Opus 5.6, 22 dicembre 2026). Si riconosce da: cofano lunghissimo coi parafanghi in cresta, sfogo a falce dietro la ruota davanti, abitacolo piccolo e arretrato
   col tetto a doppia bolla, anche larghe, coda che finisce a becco, due strisce da capo a piedi.
   La scocca è una PELLE sola: ogni sagoma ha 7 punti per lato [z, y], dal fondo alla mezzeria: fondo, soglia, spalla sotto, spalla sopra, cresta, valle, bordo del pannello centrale.
   Il pannello centrale è piatto (z da -.30 a .30): le strisce ci si appoggiano senza pieghe.
   Attorno alle ruote la parte bassa rientra (gomme dietro larghe mezzo metro) e resta solo la spalla sopra: i passaruota di carrozzeria.js riempiono il vano */
capitone(k){ const {ver,opa,vet,far,sto,x0,x1,C,COL,ACC,raggi,attr}=k, {volta,disco,faro}=attr, fA=C.L/2-.05, rA=-C.L/2-.05, SCURO=0x24262b;
  const BASE=[
    [x1,      [.44,-.15],[.52,-.10],[.57,-.03],[.55,.02],[.46,.045],[.38,.055],[.30,.06]],
    [x1-.05,  [.66,-.25],[.74,-.19],[.79,-.02],[.77,.06],[.62,.095],[.46,.105],[.30,.11]],
    [x1-.17,  [.78,-.28],[.89,-.22],[.93,.01],[.90,.10],[.72,.155],[.48,.155],[.30,.165]],
    [fA+.62,  [.84,-.28],[.95,-.22],[1.00,.05],[.96,.155],[.78,.215],[.50,.195],[.30,.21]],
    [fA+.25,  [.88,-.29],[.95,-.22],[1.03,.19],[.98,.29],[.79,.355],[.52,.27],[.30,.29]],
    [fA-.10,  [.88,-.29],[.95,-.22],[1.03,.20],[.98,.32],[.78,.39],[.54,.30],[.30,.335]],
    [fA-.60,  [.88,-.30],[.95,-.23],[.90,-.08],[.90,.27],[.77,.365],[.56,.32],[.30,.365]],
    [0,       [.88,-.30],[.95,-.23],[.85,-.10],[.86,.20],[.79,.345],[.60,.36],[.30,.375]],
    [rA+.62,  [.88,-.30],[.96,-.23],[.90,-.06],[.95,.24],[.82,.37],[.60,.38],[.30,.385]],
    [rA+.10,  [.84,-.29],[.95,-.20],[1.11,.20],[1.07,.33],[.88,.425],[.60,.42],[.30,.42]],
    [rA-.35,  [.84,-.29],[.95,-.20],[1.08,.17],[1.04,.34],[.87,.445],[.60,.44],[.30,.44]],
    [rA-.62,  [.80,-.28],[.94,-.18],[1.01,.04],[.98,.34],[.85,.455],[.60,.455],[.30,.455]],
    [x0+.14,  [.76,-.25],[.90,-.17],[.95,.02],[.92,.37],[.83,.485],[.60,.49],[.30,.49]],
    [x0+.05,  [.74,-.22],[.86,-.15],[.88,.0],[.88,.42],[.82,.515],[.60,.525],[.30,.525]]];
  /* VANO RUOTA: dentro il cerchio della ruota la lamiera bassa sparisce verso l'interno e quella della spalla segue un arco 6 cm più largo della gomma, qualunque sia la misura scelta
     col cursore: parafanghi e anche si gonfiano con la ruota. Il mozzo sta 11 cm più l'altezza da terra sotto l'origine della scocca (poseCar); +7 cm perché la scocca scende alla fine */
  const mozzo=-(.11+(C.fabbrica&&C.fabbrica.clr||.18))+.07;
  const LIM=raggi.map((R,i)=>Math.min(Math.max(.60,R+.09),i?rA-x0-.16:x1-fA-.10)), S=[];
  { const in_=x=>{ if(x>=x1) return BASE[0].slice(1); for(let j=0;j+1<BASE.length;j++){ const a=BASE[j],b=BASE[j+1]; if(x<=a[0]&&x>=b[0]){ const u=(a[0]-x)/(a[0]-b[0]); return a.slice(1).map((q,i)=>q.map((v,w)=>v+(b[i+1][w]-v)*u)); } } return BASE[BASE.length-1].slice(1); };
    const vano=x=>[fA,rA].findIndex((a,i)=>Math.abs(x-a)<LIM[i]), xs=BASE.map(b=>b[0]).filter(x=>vano(x)<0);
    [fA,rA].forEach((a,i)=>{ for(const s of [1,-1]) xs.push(a+s*(LIM[i]+.004),a+s*(LIM[i]-.004)); for(const q of [-.92,-.75,-.5,-.25,0,.25,.5,.75,.92]) xs.push(a+q*(raggi[i]+.06)); });
    for(const x of [...new Set(xs)].sort((a,b)=>b-a)){ const P=in_(x), i=vano(x);
      if(i>=0){ const R=raggi[i]+.065, d=x-(i?rA:fA), ya=mozzo+Math.sqrt(Math.max(0,R*R-d*d)); P[0]=[.60,-.29]; P[1]=[.64,Math.max(ya,-.20)]; P[2]=[P[2][0],Math.max(P[2][1],ya)]; P[3]=[P[3][0],Math.max(P[3][1],ya+.06)]; P[4]=[P[4][0],Math.max(P[4][1],ya+.10)]; }
      S.push([x,...P]); } }
  /* prisma() gira ogni faccia guardando dal centro della sagoma: con le valli del cofano sbaglia e lascia dei buchi. Qui il verso si ricava dal giro del contorno (sinistra → destra passando da sopra) */
  { const G=S.map(([x,...p])=>[...p.map(([z,y])=>[x,y,-z]),...p.slice().reverse().map(([z,y])=>[x,y,z])]), n=G[0].length, c=k.tinta(COL);
    for(let j=0;j+1<G.length;j++) for(let i=0;i<n;i++){ const q=(i+1)%n, A=G[j][i],B=G[j][q],D=G[j+1][q],E=G[j+1][i], dy=(B[1]-A[1]+D[1]-E[1])/2, dz=(B[2]-A[2]+D[2]-E[2])/2, m=[0,1,2].map(v=>(A[v]+B[v]+D[v]+E[v])/4), dentro=[m[0],m[1]-dz*5,m[2]+dy*5];
      ver.tri(A,B,D,dentro,c); ver.tri(A,D,E,dentro,c); }
    for(const [g,d] of [[G[0],-1],[G[G.length-1],1]]){ const m=[0,1,2].map(v=>g.reduce((a,p)=>a+p[v]/n,0)); g.forEach((p,i)=>ver.tri(m,p,g[(i+1)%n],[m[0]+d,m[1],m[2]],c)); } }
  /* quota della pelle a quella x, sul punto i della sagoma (6 = pannello centrale, 5 = valle) */
  const alt=(x,i=6)=>{ for(let j=0;j+1<S.length;j++){ const a=S[j],b=S[j+1]; if(x<=a[0]&&x>=b[0]) return a[i+1][1]+(b[i+1][1]-a[i+1][1])*(a[0]-x)/(a[0]-b[0]); } return x>x1?S[0][i+1][1]:S[S.length-1][i+1][1]; };
  const nastro=(pz,da,a,z,l,c,su=.012,i=6)=>pz.prisma([da,...S.map(s=>s[0]).filter(x=>x<da-.01&&x>a+.01),a].map(x=>{ const y=alt(x,i); return [[x,y-.03,z-l],[x,y+su,z-l],[x,y+su,z+l],[x,y-.03,z+l]]; }),c);

  /* SFOGO A FALCE: il parafango davanti finisce in una lama curva staccata dalla porta, che in alto corre indietro e in basso si ferma prima. Dietro la lama, il buio */
  const LAMA=[[fA-Math.max(.56,LIM[0]-.04),-.235,1.00],[fA-Math.max(.82,LIM[0]+.08),-.235,.985],[fA-Math.max(.84,LIM[0]+.10),-.06,.98],[fA-.90,.08,.97],[fA-1.0,.18,.955],[fA-1.16,.255,.92],[fA-1.30,.285,.885]];
  due(z=>{ ver.prisma(LAMA.map(([x,y,w])=>[[x,y,z*.78],[x,y,z*w],[x,Math.max(y+.012,.225),z*(w-.004)],[x,.30,z*(w-.055)],[x,.31,z*.78]]),COL);
    opa.prisma(LAMA.map(([x,y,w])=>[[x-.17,y,z*.78],[x-.17,y,z*.905],[x-.17,Math.max(y+.01,.235),z*.89],[x-.17,Math.max(y+.012,.24),z*.78]]),NERO); });

  /* MUSO: bocca larga e bassa divisa da una croce color auto, labbro sotto, fendinebbia tondi in un incavo */
  opa.scatola(x1-.03,-.08,0,.10,.135,1.02,NERO); ver.scatola(x1+.005,-.08,0,.06,.030,1.00,COL); ver.scatola(x1+.005,-.08,0,.062,.135,.07,COL);
  { const L=[[-.93,x1-.26],[-.80,x1-.06],[-.52,x1+.045],[.52,x1+.045],[.80,x1-.06],[.93,x1-.26]]; const xl=x=>Math.max(x-.22,fA+LIM[0]+.01);      // il labbro si ferma prima del vano ruota
    ver.prisma(L.map(([z,x])=>[[xl(x),-.275,z],[x,-.275,z],[x-.012,-.185,z],[Math.max(x-.10,xl(x)+.005),-.135,z],[xl(x),-.135,z]]),COL);
    opa.prisma(L.map(([z,x])=>[[xl(x),-.295,z*.99],[x+.012,-.295,z*.99],[x+.012,-.272,z*.99],[xl(x),-.272,z*.99]]),NERO); }
  due(z=>{ faro(opa,x1-.050,-.055,z*.70,.080,-.05,.012,NERO,.080,.15,.989); faro(far,x1-.050,-.055,z*.70,.062,-.03,.022,FARO,.05,.15,.989);
    far.scatola(x1-.20,-.03,z*.925,.11,.05,.03,0xff9418); });      // freccia arancione sul fianco
  /* FARI: goccia larga sdraiata sul parafango, punta verso il centro. Quattro punti d'appoggio presi dalla pelle, vetro grigio chiaro e lampada dentro */
  due(z=>{ const Y=(x,zz)=>{ for(let j=0;j+1<S.length;j++){ const a=S[j],b=S[j+1]; if(x<=a[0]&&x>=b[0]){ const u=(a[0]-x)/(a[0]-b[0]), P=a.slice(1).map((q,i)=>[q[0]+(b[i+1][0]-q[0])*u,q[1]+(b[i+1][1]-q[1])*u]); for(let i=3;i<6;i++) if(zz<=P[i][0]&&zz>=P[i+1][0]) return P[i][1]+(P[i+1][1]-P[i][1])*(P[i][0]-zz)/(P[i][0]-P[i+1][0]); return zz>P[3][0]?P[3][1]:P[6][1]; } } return 0; };
    const goccia=(pz,g,su,c)=>{ const m=g.reduce((q,p)=>[q[0]+p[0]/g.length,q[1]+p[1]/g.length],[0,0]), P=([x,q],d)=>[x,Y(x,q)+d,z*q]; const ce=P(m,su+.02), giu=[ce[0],ce[1]-.4,ce[2]];
      g.forEach((p,i)=>{ const q=g[(i+1)%g.length]; pz.tri(ce,P(p,su),P(q,su),giu,k.tinta(c)); }); };
    goccia(opa,[[x1-.13,.44],[x1-.115,.62],[x1-.17,.83],[x1-.30,.90],[x1-.43,.88],[x1-.43,.74],[x1-.32,.55],[x1-.20,.43]],.012,SCURO);
    goccia(far,[[x1-.15,.48],[x1-.135,.63],[x1-.185,.81],[x1-.30,.875],[x1-.405,.855],[x1-.405,.745],[x1-.31,.58],[x1-.20,.47]],.020,0xdfe6ea); });
  /* cofano: presa d'aria in mezzo e feritoie nelle valli */
  ver.prisma([[x1-.60,.004,.10],[x1-.66,.050,.17],[x1-.92,.004,.20]].map(([x,h,l])=>[[x,alt(x)-.02,-l],[x,alt(x)+h+.012,-l*.85],[x,alt(x)+h+.012,l*.85],[x,alt(x)-.02,l]]),COL);
  opa.scatola(x1-.632,alt(x1-.632)+.034,0,.05,.036,.23,NERO);
  due(z=>{ for(let i=0;i<5;i++){ const x=fA-.22-i*.075; nastro(opa,x,x-.042,z*(.55+i*.006),.085,NERO,.016,5); } });
  /* STRISCE: due, larghe, dal labbro davanti al paraurti dietro */
  const ZS=.165, LS=.098;
  due(z=>{ nastro(ver,x1-.004,x1-.60,z*ZS,LS,ACC); nastro(ver,x1-.60,cr0(),z*ZS,LS,ACC,.013); ver.scatola(x1+.030,-.225,z*ZS,.045,.092,LS*2,ACC,.6,1); ver.scatola(x1+.013,-.0805,z*ZS,.058,.034,LS*2,ACC); });
  function cr0(){ return fA-1.02; }

  /* ABITACOLO: piccolo, arretrato, parabrezza molto sdraiato. Dietro il tetto il lunotto scende fin quasi al becco */
  const cr=fA-.88, v=volta(ver,[[cr,.33,.37,.69,.60],[cr-.52,.34,.745,.75,.545],[cr-.70,.34,.815,.76,.53],[cr-1.02,.35,.815,.76,.53],[cr-1.36,.36,.735,.76,.55],[cr-1.86,.38,.59,.75,.57],[x0+.20,.42,.50,.70,.57]],COL);
  v.sopra(vet,cr-.03,cr-.50,1.10,VETRO,.016); v.sopra(vet,cr-1.38,x0+.30,1.06,VETRO,.016);
  v.fianco(cr-.30,cr-1.10,.16,.88); v.fianco(cr-1.17,cr-1.36,.34,.80);
  due(z=>{ v.sopra(ver,cr-.62,cr-1.28,.40,COL,.022,z*.235); v.sopra(ver,cr-.53,cr-1.36,LS/.44,ACC,.031,z*ZS); });      // le due bolle per i caschi, e le strisce che ci passano sopra
  disco2(opa,cr-1.50,.52,.70,.085,.05,0xc9ccd2); function disco2(pz,x,y,z,r,l,c){ pz.prisma([z-l/2,z+l/2].map((Z,h)=>Array.from({length:10},(_,i)=>{ const t=i/10*2*Math.PI, q=h?r*.8:r; return [x+Math.cos(t)*q,y+Math.sin(t)*q,Z-Math.sin(t)*q*.45]; })),c); }      // tappo della benzina tondo, solo a destra come la vera
  due(z=>{ ver.scatola(cr-.34,.455,z*.93,.15,.10,.17,COL,.75,.8); ver.scatola(cr-.31,.385,z*.83,.06,.07,.14,COL); vet.scatola(cr-.420,.455,z*.93,.012,.075,.135,VETRO); });

  /* CODA: becco che risale e sporge, pannello che rientra, paraurti che torna fuori */
  { const B=[[-.93,x0+.13,.47],[-.72,x0-.02,.585],[-.32,x0-.10,.635],[.32,x0-.10,.635],[.72,x0-.02,.585],[.93,x0+.13,.47]]; ver.prisma(B.map(([z,x,y])=>[[x+.30,y-.17,z],[x+.10,y-.14,z],[x,y-.016,z],[x+.005,y+.014,z],[x+.30,y-.095,z]]),COL);
    const P=[[-.95,x0+.22],[-.84,x0+.05],[-.55,x0-.045],[.55,x0-.045],[.84,x0+.05],[.95,x0+.22]]; ver.prisma(P.map(([z,x])=>[[x+.20,-.225,z*.97],[x+.04,-.225,z*.97],[x,-.12,z],[x,-.045,z],[x+.05,-.005,z],[x+.20,.0,z]]),COL);
    opa.prisma(P.map(([z,x])=>[[x+.22,-.265,z*.88],[x+.07,-.265,z*.88],[x+.05,-.215,z*.88],[x+.22,-.215,z*.88]]),NERO); }
  due(z=>{ /* fanali: ovale rosso largo, sotto la riga arancione e bianca; incavo scuro attorno */
    const ov=(pz,y,zc,a,b,x,sp,c)=>pz.prisma([x+sp,x].map((X,h)=>Array.from({length:10},(_,i)=>{ const t=(i+.5)/10*2*Math.PI, q=h?.93:1; return [X+(Math.abs(zc+Math.cos(t)*a)-.6)*.10,y+Math.sin(t)*b*q,z*(zc+Math.cos(t)*a*q)]; })),c);
    ov(opa,.175,.615,.240,.125,x0+.040,.06,NERO); ov(sto,.200,.615,.222,.090,x0+.012,.06,BIANCO); far.scatola(x0+.030,.090,z*.665,.03,.036,.15,0xff9418); far.scatola(x0+.027,.090,z*.53,.03,.036,.10,0xe9ecef);
    /* strisce sulla coda: sul becco, sul pannello e sul paraurti */
    ver.prisma([[x0+.20,.543],[x0-.095,.652]].map(([x,y])=>[[x,y-.02,z*ZS-LS],[x,y+.010,z*ZS-LS],[x,y+.010,z*ZS+LS],[x,y-.02,z*ZS+LS]]),ACC);
    ver.scatola(x0+.045,.22,z*ZS,.03,.44,LS*2,ACC); ver.scatola(x0-.047,-.082,z*ZS,.012,.078,LS*2,ACC); ver.prisma([[x0-.046,-.043],[x0+.06,.004]].map(([x,y])=>[[x,y-.02,z*ZS-LS],[x,y+.010,z*ZS-LS],[x,y+.010,z*ZS+LS],[x,y-.02,z*ZS+LS]]),ACC); });
  opa.scatola(x0+.022,.13,0,.03,.12,.30,NERO);                                                                            // portatarga, vuoto
  due(z=>disco(opa,x0-.02,-.225,z*.085,.055,.20,GRIGIO,10)); 
  /* le ruote del gioco sono una volta e mezza il vero: per non sembrare sui trampoli la scocca scende di 7 cm e la fascia sotto le soglie si allunga di un terzo. Una regola sola per tutti i pezzi */
  const giu=y=>(y<-.12?-.12+(y+.12)*1.35:y)-.07; for(const pz of [ver,opa,vet,far,sto]) for(let i=1;i<pz.p.length;i+=3) pz.p[i]=giu(pz.p[i]);
  return {fondo:S.map(([x,p])=>[x,p[0],giu(p[1])])}; },

/* ANGUILLA (Opus 5.6, 22 dicembre 2026). GT originale disegnata sull'animale di cui porta il nome: motore enorme davanti, abitacolo arretrato.
   Si riconosce da: dorso scuro e ventre chiaro, pinna unica dal muso alla coda che spacca in due il lunotto, tre branchie dietro la ruota davanti,
   occhi a fessura e bocca larga, coda affusolata con una sola luce da fianco a fianco.
   La scocca è una PELLE sola: ogni sagoma ha 7 punti per lato [z, y], dal fondo alla mezzeria. I primi tre fanno il ventre, gli altri il dorso.
   Attorno alle ruote la parte bassa rientra (gomme dietro larghe mezzo metro) e resta solo la spalla sopra: i passaruota di carrozzeria.js riempiono il vano */
anguilla(k){ const {ver,opa,vet,far,sto,x0,x1,C,COL,ACC,raggi,attr}=k, {volta,disco}=attr, fA=C.L/2-.05, rA=-C.L/2-.05, SCURO=0x24262b;
  const BASE=[
    [x1,      [.34,-.16],[.44,-.10],[.50,-.02],[.48,.03],[.42,.06],[.36,.08],[.30,.09]],
    [x1-.08,  [.60,-.25],[.70,-.18],[.74,-.01],[.72,.07],[.60,.12],[.46,.145],[.30,.155]],
    [x1-.20,  [.76,-.28],[.88,-.22],[.92,.02],[.89,.12],[.74,.18],[.52,.205],[.30,.22]],
    [fA+.25,  [.88,-.29],[.95,-.22],[1.02,.17],[.97,.26],[.80,.30],[.54,.31],[.30,.325]],
    [fA-.10,  [.88,-.29],[.95,-.22],[1.02,.20],[.97,.30],[.80,.335],[.54,.345],[.30,.36]],
    [fA-.60,  [.88,-.30],[.95,-.23],[.93,-.06],[.91,.25],[.78,.345],[.56,.365],[.30,.385]],
    [0,       [.86,-.30],[.93,-.23],[.83,-.08],[.82,.22],[.75,.345],[.60,.375],[.30,.39]],
    [rA+.62,  [.86,-.30],[.94,-.23],[.90,-.05],[.95,.25],[.84,.38],[.60,.385],[.30,.39]],
    [rA+.10,  [.84,-.29],[.95,-.20],[1.20,.21],[1.16,.37],[.95,.475],[.62,.435],[.30,.42]],
    [rA-.35,  [.84,-.29],[.95,-.20],[1.15,.17],[1.10,.355],[.90,.45],[.60,.42],[.30,.415]],
    [rA-.62,  [.78,-.27],[.90,-.17],[.99,.05],[.95,.30],[.80,.385],[.56,.38],[.30,.38]],
    [x0+.14,  [.66,-.22],[.78,-.13],[.82,.04],[.78,.24],[.67,.305],[.50,.32],[.30,.325]],
    [x0,      [.56,-.16],[.66,-.08],[.70,.05],[.66,.19],[.57,.235],[.45,.25],[.30,.255]]];
  /* VANO RUOTA: dentro il cerchio della ruota la lamiera bassa sparisce verso l'interno e quella della spalla segue un arco 6 cm più largo della gomma, qualunque sia la misura scelta
     col cursore: parafanghi e anche si gonfiano con la ruota. Il mozzo sta 11 cm più l'altezza da terra sotto l'origine della scocca (poseCar); +7 cm perché la scocca scende alla fine */
  const mozzo=-(.11+(C.fabbrica&&C.fabbrica.clr||.18))+.07;
  const LIM=raggi.map((R,i)=>Math.min(Math.max(.60,R+.09),i?rA-x0-.16:x1-fA-.10)), S=[];
  { const in_=x=>{ if(x>=x1) return BASE[0].slice(1); for(let j=0;j+1<BASE.length;j++){ const a=BASE[j],b=BASE[j+1]; if(x<=a[0]&&x>=b[0]){ const u=(a[0]-x)/(a[0]-b[0]); return a.slice(1).map((q,i)=>q.map((v,w)=>v+(b[i+1][w]-v)*u)); } } return BASE[BASE.length-1].slice(1); };
    const vano=x=>[fA,rA].findIndex((a,i)=>Math.abs(x-a)<LIM[i]), xs=BASE.map(b=>b[0]).filter(x=>vano(x)<0);
    [fA,rA].forEach((a,i)=>{ for(const s of [1,-1]) xs.push(a+s*(LIM[i]+.004),a+s*(LIM[i]-.004)); for(const q of [-.92,-.75,-.5,-.25,0,.25,.5,.75,.92]) xs.push(a+q*(raggi[i]+.06)); });
    for(const x of [...new Set(xs)].sort((a,b)=>b-a)){ const P=in_(x), i=vano(x);
      if(i>=0){ const R=raggi[i]+.065, d=x-(i?rA:fA), ya=mozzo+Math.sqrt(Math.max(0,R*R-d*d)); P[0]=[.60,-.29]; P[1]=[.64,Math.max(ya,-.20)]; P[2]=[P[2][0],Math.max(P[2][1],ya)]; P[3]=[P[3][0],Math.max(P[3][1],ya+.06)]; P[4]=[P[4][0],Math.max(P[4][1],ya+.10)]; }
      S.push([x,...P]); } }
  /* prisma() gira ogni faccia guardando dal centro della sagoma: con le rientranze sbaglia e lascia dei buchi. Qui il verso si ricava dal giro del contorno (sinistra → destra passando da sopra).
     Le due facce basse di ogni lato (0, 1 e 11, 12) prendono il colore del ventre */
  { const G=S.map(([x,...p])=>[...p.map(([z,y])=>[x,y,-z]),...p.slice().reverse().map(([z,y])=>[x,y,z])]), n=G[0].length, dorso=k.tinta(COL), ventre=k.tinta(ACC);
    for(let j=0;j+1<G.length;j++) for(let i=0;i<n;i++){ const q=(i+1)%n, c=[0,1,11,12].includes(i)?ventre:dorso, A=G[j][i],B=G[j][q],D=G[j+1][q],E=G[j+1][i], dy=(B[1]-A[1]+D[1]-E[1])/2, dz=(B[2]-A[2]+D[2]-E[2])/2, m=[0,1,2].map(v=>(A[v]+B[v]+D[v]+E[v])/4), dentro=[m[0],m[1]-dz*5,m[2]+dy*5];
      ver.tri(A,B,D,dentro,c); ver.tri(A,D,E,dentro,c); }
    for(const [g,d] of [[G[0],-1],[G[G.length-1],1]]){ const m=[0,1,2].map(v=>g.reduce((a,p)=>a+p[v]/n,0)); g.forEach((p,i)=>ver.tri(m,p,g[(i+1)%n],[m[0]+d,m[1],m[2]],dorso)); } }
  /* quota della pelle a quella x, sul punto i della sagoma (6 = pannello centrale, 5 = valle) */
  const alt=(x,i=6)=>{ for(let j=0;j+1<S.length;j++){ const a=S[j],b=S[j+1]; if(x<=a[0]&&x>=b[0]) return a[i+1][1]+(b[i+1][1]-a[i+1][1])*(a[0]-x)/(a[0]-b[0]); } return x>x1?S[0][i+1][1]:S[S.length-1][i+1][1]; };
  const ovale=(pz,x,sp,y,a,b,c)=>pz.prisma([x-sp,x].map(X=>Array.from({length:12},(_,i)=>{ const t=(i+.5)/12*2*Math.PI; return [X-Math.abs(Math.cos(t))*.05,y+Math.sin(t)*b,Math.cos(t)*a]; })),c);

  /* BRANCHIE: tre tagli inclinati nella fiancata, sempre più corti andando indietro */
  due(z=>{ for(let i=0;i<3;i++){ const x=fA-Math.max(.74,LIM[0]+.14)-i*.135, h=.23-i*.045; opa.prisma([.80,.945-i*.028].map(w=>[[x,-.04,z*w],[x-.060,-.04,z*w],[x-.060-h*.45,-.04+h,z*w],[x-h*.45,-.04+h,z*w]]),NERO); } });

  /* MUSO: bocca larga e sottile, un mento del colore del ventre, due narici sul cofano */
  ovale(opa,x1+.035,.14,-.055,.43,.070,NERO); ovale(far,x1+.040,.05,-.055,.30,.012,0xc9ccd2);
  { const L=[[-.74,x1-.24],[-.56,x1-.05],[-.30,x1+.05],[.30,x1+.05],[.56,x1-.05],[.74,x1-.24]], xl=x=>Math.max(x-.22,fA+LIM[0]+.01);      // il mento si ferma prima del vano ruota
    ver.prisma(L.map(([z,x])=>[[xl(x),-.27,z],[x,-.27,z],[x-.03,-.165,z],[xl(x),-.15,z]]),ACC); opa.prisma(L.map(([z,x])=>[[xl(x),-.29,z],[x+.015,-.29,z],[x+.015,-.268,z],[xl(x),-.268,z]]),NERO); }
  due(z=>opa.prisma([[x1-.52,.030],[x1-.60,.055],[x1-.78,.020]].map(([x,l])=>[[x,alt(x)-.03,z*.24-l],[x,alt(x)+.014,z*.24-l],[x,alt(x)+.014,z*.24+l],[x,alt(x)-.03,z*.24+l]]),NERO));
  /* OCCHI: fessure che salgono dal muso verso il parafango, appoggiate sulla pelle */
  due(z=>{ const Y=(x,zz)=>{ for(let j=0;j+1<S.length;j++){ const a=S[j],b=S[j+1]; if(x<=a[0]&&x>=b[0]){ const u=(a[0]-x)/(a[0]-b[0]), P=a.slice(1).map((q,i)=>[q[0]+(b[i+1][0]-q[0])*u,q[1]+(b[i+1][1]-q[1])*u]); for(let i=3;i<6;i++) if(zz<=P[i][0]&&zz>=P[i+1][0]) return P[i][1]+(P[i+1][1]-P[i][1])*(P[i][0]-zz)/(P[i][0]-P[i+1][0]); return zz>P[3][0]?P[3][1]:P[6][1]; } } return 0; };
    const goccia=(pz,g,su,c)=>{ const m=g.reduce((q,p)=>[q[0]+p[0]/g.length,q[1]+p[1]/g.length],[0,0]), P=([x,q],d)=>[x,Y(x,q)+d,z*q]; const ce=P(m,su+.02), giu=[ce[0],ce[1]-.4,ce[2]];
      g.forEach((p,i)=>{ const q=g[(i+1)%g.length]; pz.tri(ce,P(p,su),P(q,su),giu,k.tinta(c)); }); };
    goccia(opa,[[x1-.10,.44],[x1-.13,.64],[x1-.29,.86],[x1-.47,.93],[x1-.42,.78],[x1-.27,.58]],.012,SCURO);
    goccia(far,[[x1-.125,.49],[x1-.150,.63],[x1-.295,.825],[x1-.42,.88],[x1-.385,.78],[x1-.265,.62]],.022,FARO); });

  /* ABITACOLO a goccia: parabrezza sdraiato, tetto che scende in un arco solo fino alla coda, un finestrino lungo per lato */
  const cr=fA-.88, v=volta(ver,[[cr,.33,.37,.69,.60],[cr-.55,.34,.74,.76,.55],[cr-.80,.34,.80,.77,.53],[cr-1.15,.35,.79,.77,.52],[cr-1.55,.36,.68,.74,.48],[cr-1.95,.36,.51,.66,.42],[x0+.20,.28,.35,.52,.34]],COL);
  v.sopra(vet,cr-.03,cr-.53,1.10,VETRO,.016); v.sopra(vet,cr-1.24,cr-1.93,1.04,VETRO,.016); v.fianco(cr-.30,cr-1.12,.16,.88); v.fianco(cr-1.19,cr-1.50,.36,.84,true);
  due(z=>{ ver.scatola(cr-.34,.455,z*.93,.15,.10,.17,COL,.75,.8); ver.scatola(cr-.31,.385,z*.83,.06,.07,.14,COL); vet.scatola(cr-.420,.455,z*.93,.012,.075,.135,VETRO); });

  /* PINNA: una costola bassa sul cofano, un filo sul tetto, poi si alza e diventa una lama vera che taglia in due il lunotto */
  { const costa=(da,a,h)=>{ const xs=[da,...S.map(q=>q[0]).filter(x=>x<da-.01&&x>a+.01),a]; ver.prisma(xs.map((x,i)=>{ const y=alt(x), g=i?h:.012; return [[x,y-.03,-.085],[x,y+.006,-.085],[x,y+g,0],[x,y+.006,.085],[x,y-.03,.085]]; }),ACC); };
    costa(x1-.02,cr-.01,.050); v.sopra(ver,cr-.56,cr-1.20,.16,ACC,.026);
    const PX=[[cr-.80,.022,.030],[cr-1.15,.060,.034],[cr-1.55,.120,.034],[cr-1.95,.200,.032],[x0+.20,.290,.028],[x0-.06,.360,.022]];
    ver.prisma(PX.map(([x,h,l])=>{ const y=x>x0+.21?v.in_(x)[2]:x>x0+.10?.35:.25; return [[x,y-.04,-l],[x,y+h,-l*.5],[x,y+h,l*.5],[x,y-.04,l]]; }),ACC); }

  /* CODA: una luce sola da fianco a fianco, estrattore scuro */
  { const L=[[-.72,x0+.13],[-.60,x0+.01],[-.30,x0-.03],[.30,x0-.03],[.60,x0+.01],[.72,x0+.13]], fascia=(pz,y,h,su,c,m=1)=>pz.prisma(L.map(([z,x])=>[[x+.10,y-h,z*m],[x-su,y-h,z*m],[x-su,y+h,z*m],[x+.10,y+h,z*m]]),c);
    fascia(opa,.115,.062,.0,NERO); fascia(sto,.115,.036,.018,BIANCO,.96); fascia(opa,-.17,.055,-.015,NERO,.84); }
  /* SCARICHI LATERALI: un tubo grosso per lato lungo la soglia, con tre fasce scure; soffia appena prima della ruota dietro, senza toccarla */
  { const da=fA-LIM[0]-.10, a=rA+LIM[1]+.07, m=(da+a)/2; due(z=>{ disco(opa,m,-.19,z*.965,.062,da-a,GRIGIO,10); for(const t of [.22,.45,.68]) disco(opa,da+(a-da)*t,-.19,z*.965,.070,.10,SCURO,10);
      opa.prisma([[da-.02,.34],[da-.16,.62],[da-.24,.95]].map(([x,q])=>[[x-.045,-.325,z*q],[x+.045,-.325,z*q],[x+.045,-.27,z*q],[x-.045,-.27,z*q]]),GRIGIO);      // collettore: dal motore alla soglia, si vede da sotto
      disco(opa,a+.02,-.19,z*.965,.078,.10,0xc9ccd2,10); disco(opa,a-.034,-.19,z*.965,.056,.012,NERO,10); }); }
  /* le ruote del gioco sono una volta e mezza il vero: per non sembrare sui trampoli la scocca scende di 7 cm e la fascia sotto le soglie si allunga di un terzo. Una regola sola per tutti i pezzi */
  const giu=y=>(y<-.12?-.12+(y+.12)*1.35:y)-.07; for(const pz of [ver,opa,vet,far,sto]) for(let i=1;i<pz.p.length;i+=3) pz.p[i]=giu(pz.p[i]);
  return {fondo:S.map(([x,p])=>[x,p[0],giu(p[1])])}; },
};

/* =====================================================================
   IL SOTTO (19 dicembre 2026). Col motore fisico 3D le auto si ribaltano, e da sotto si vede il pianale.
   È solo forma: i contatti della carrozzeria con la pista (fisica3d.js) sono una scatola di punti presa dalle misure di CARS, questo disegno non li tocca.
   - un pianale scuro steso sotto la scocca, rientrato di pochi centimetri: sui bordi resta un filo del colore della carrozzeria, così l'auto capovolta si riconosce
   - sopra, i pezzi che raccontano la meccanica della scheda: blocco e coppa dove sta il motore vero, cambio, albero nel tunnel (se spinge dietro),
     differenziale e semiassi sull'asse che spinge, scarico col silenziatore fino al terminale, serbatoio, bracci delle sospensioni
   La trazione si legge dalla scheda (set.drive); dove sta il motore, che motore è e che telaio ha sta in SOTTO, un rigo per auto, più i ritocchi suoi (extra).
   Tutto nel pezzo opaco (opa): nessun pezzo in più per la scheda video, solo qualche centinaio di triangoli.
   Esagerato come il resto (si vede di sfuggita, mentre l'auto rotola), ma sporge al massimo 8 cm sotto il pianale: l'asfalto è più lontano anche a ruote piccole e sospensioni a pacco
   ===================================================================== */
const GUN=0x3b3f45, BLOCCO=0x26282c, ALU=0x8e9399, ALUS=0x686d73, RUGGINE=0x7c4d31, SCURO=0x1a1b1e, SERB=0x2d3035, LEGNO=0x1e1915;
/* m = motore [asse ('A' davanti, 'P' dietro), spostamento dall'asse (+ = verso il muso), lungo, largo] · tipo = linea, v, trasv (di traverso), boxer (cilindri sdraiati di fianco)
   sc = dove escono i terminali di scarico (z, metri; + = destra), già = i terminali li ha già la carrozzeria: [x dalla coda, quota]
   via = che strada fa lo scarico: lato (in diagonale verso un fianco), centro (dritto nel mezzo, silenziatore tondo di traverso), fianchi (due tubi lungo le soglie),
         fianco (esce di lato davanti alla ruota dietro) · sil = silenziatore: [forma (scatola, tondo), colore]
   serb = serbatoio [asse, spostamento, z, lungo, largo, forma (scatola, sella = a cavallo del tunnel, tondo = un fusto di traverso, piatto), colore]
   ponti = assi rigidi ('A', 'P'): un tubo da ruota a ruota invece dei bracci · bracci = su quali assi disegnarli (la Catorcham ha già i suoi davanti, fuori dalla scocca)
   pianale = colore del pianale, se non è il solito grigio canna di fucile · forte = trasmissione integrale marcata (semiassi e differenziali grossi) */
export const SOTTO={
  stripe:{m:['A',-.05,.72,.40],tipo:'linea',sc:[.30],via:'lato',sil:['scatola',RUGGINE],serb:['P',.55,0,.50,.80,'sella',SERB]},          // Classica: motore davanti in linea, spinge dietro
  bonnet:{m:['A',.06,.42,.74],tipo:'trasv',sc:[.28],via:'centro',sil:['tondo',ALUS],serb:['P',.62,-.30,.40,.42,'piatto',BLOCCO],torsione:true}, // Corta: di traverso, tira davanti, ponte torcente
  twin:{m:['A',-.08,.84,.44],tipo:'linea',sc:[-.34,.34],via:'fianchi',sil:['tondo',ALU],serb:['P',.80,0,.30,.84,'tondo',SERB]},            // Lunga: due scarichi lungo le soglie
  cavilli:{m:['A',.30,.30,.30],tipo:'boxer',sc:[.26],via:'lato',sil:['tondo',RUGGINE],serb:['P',.40,-.24,.34,.40,'scatola',SERB],extra:'cavilli'},   // bicilindrico davanti all'asse, barilotti delle molle
  merenders:{m:['A',-.02,.86,.60],tipo:'v',sc:[.38],via:'fianco',sil:['scatola',BLOCCO],serb:['P',.62,-.22,.6,.44,'scatola',SERB],ponti:['A','P'],extra:'scala'}, // V8, telaio a scala, assi rigidi
  catorcham:{m:['A',-.40,.62,.40],tipo:'linea',sc:[],bracci:['P'],serb:['P',.32,0,.26,.56,'piatto',BLOCCO],pianale:0x4a4f55},             // fondo d'alluminio scurito, scarico già sul fianco
  porchetta:{m:['P',-.40,.62,.82],tipo:'boxer',sc:[-.42,.42],già:[0,-.24],serb:['A',.38,0,.42,.80,'scatola',SERB],extra:'turbo'},           // boxer a sbalzo dietro, serbatoio sotto il cofano
  generale:{m:['A',-.06,.92,.66],tipo:'v',sc:[-.40,.40],già:[0,-.28],via:'lato',sil:['scatola',RUGGINE],serb:['P',-.62,0,.44,.90,'scatola',SCURO],ponti:['P'],extra:'balestre'}, // V8 lungo, balestre
  dieta:{m:['A',.02,.46,.78],tipo:'trasv',sc:[.42],già:[-.06,-.27],via:'lato',sil:['tondo',ALU],serb:['P',.62,0,.42,.80,'sella',BLOCCO],forte:true,extra:'paracoppa'}, // integrale, paracoppa da rally
  capitone:{m:['A',-.30,1.05,.60],tipo:'v',sc:[-.085,.085],già:[-.04,-.33],via:'fianchi',sil:['tondo',BLOCCO],serb:['P',-.52,0,.36,.80,'scatola',SERB]},      // V10 lungo un metro tutto dietro l'asse davanti; scarichi nelle soglie che tornano al centro della coda
  anguilla:{m:['A',-.30,1.05,.60],tipo:'v',sc:[],sil:['tondo',BLOCCO],serb:['P',-.52,0,.36,.80,'scatola',SERB]},      // V10 lungo un metro tutto dietro l'asse davanti; scarichi laterali, disegnati nella forma
  orecchia:{y:-.50,m:['P',.85,.90,.60],tipo:'v',sc:[],extra:'pattino'},                                                                   // fondo piatto da corsa col pattino, motore centrale coperto
};
export function sottoscocca(k,fondo){
  const {opa,C,x0,x1,zr,lr}=k, S=SOTTO[C.style]||SOTTO.stripe, dr=(C.set&&C.set.drive)||'rwd', xA=C.L/2-.05, xP=-C.L/2-.05, ax=a=>a==='A'?xA:xP;
  const yF=fondo?Math.min(...fondo.map(s=>s[2])):S.y, yP=yF-.012, zi=Math.max(.5,zr-lr-.03);      // zi = fin dove arrivano bracci e semiassi: poco prima della faccia interna della ruota
  /* il fondo a quella x, interpolato: [mezza larghezza, quota] */
  const fx=x=>{ const f=fondo; if(x>=f[0][0]) return [f[0][1],f[0][2]]; for(let i=0;i+1<f.length;i++){ const a=f[i],b=f[i+1]; if(x<=a[0]&&x>=b[0]){ const u=(a[0]-x)/Math.max(1e-6,a[0]-b[0]); return [a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u]; } } const l=f[f.length-1]; return [l[1],l[2]]; };
  /* za(x) = fin dove può arrivare un pezzo verso la ruota: non oltre il bordo del pianale (più 3 cm). Più in fuori, dove il muso è stretto (Due Cavilli, Catorcham),
     braccio e semiasse si vedrebbero da sopra tra cofano e ruota, e da sopra l'auto deve restare quella di prima.
     yl(x) = sotto il pianale a quella x: dove il fondo risale (muso, coda) i pezzi risalgono con lui, se no spuntano sotto il paraurti (la Due Cavilli lo faceva davanti) */
  const za=x=>fondo?Math.min(zi,fx(x)[0]+.03):zi, yl=x=>fondo?Math.max(yP,fx(x)[1]-.012):yP;
  /* il mozzo nel disegno sta circa (0,11 m + altezza da terra) sotto l'origine della scocca (vedi poseCar in vista3d.js): i bracci ci scendono, senza passare 10 cm sotto il pianale */
  const clr=(C.fabbrica&&C.fabbrica.clr)??.25, mozzo=Math.max(yP-.10,Math.min(yP-.02,-(.11+clr))), mz=x=>Math.max(mozzo,yl(x)-.07);
  /* scatola appesa sotto la quota y (di serie il pianale lì): alta h, il fondo un po' più stretto della cima (st) */
  const giu=(x,z,l,w,h,col,st=.85,y=yl(x))=>opa.scatola(x,y+.006-(h+.006)/2,z,l*st,h+.006,w*st,col,1/st,1/st);
  /* tubo a sei facce lungo una spezzata di punti [x,y,z] */
  const tubo=(P,r,col,n=6)=>opa.prisma(P.map((p,i)=>{ const a=P[Math.max(0,i-1)], b=P[Math.min(P.length-1,i+1)], d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], nd=Math.hypot(...d), D=d.map(v=>v/nd), U0=Math.abs(D[1])<.9?[0,1,0]:[1,0,0];
    const cr=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]], s0=cr(D,U0), ns=Math.hypot(...s0), s=s0.map(v=>v/ns), u=cr(s,D);
    return Array.from({length:n},(_,j)=>{ const t=(j+.5)/n*2*Math.PI, c=Math.cos(t)*r, q=Math.sin(t)*r; return [p[0]+c*s[0]+q*u[0],p[1]+c*s[1]+q*u[1],p[2]+c*s[2]+q*u[2]]; }); }),col);
  /* fusto: cilindro a otto facce. asse = 'x' (lungo l'auto) o 'z' (di traverso) */
  const fusto=(x,y,z,r,l,asse,col)=>opa.prisma([-l/2,l/2].map(a=>Array.from({length:8},(_,i)=>{ const t=(i+.5)/8*2*Math.PI, c=Math.cos(t)*r, s=Math.sin(t)*r; return asse==='x'?[x+a,y+s,z+c]:[x+c,y+s,z+a]; })),col);
  /* braccio ad A aperta: due aste dagli attacchi sulla scocca al mozzo e una traversina a metà. Il triangolo pieno, da sopra, sembrava una freccia a due punte.
     lungo = braccio longitudinale (spinto o tirato) invece che trasversale */
  const braccio=(x,lato,lungo=0,yb=yl(x)-.012,yp=mz(x),zb=.36,ze=za(x))=>{ const a=lungo?[[x+lungo,yb,lato*(ze-.30)],[x+lungo,yb,lato*(ze-.08)]]:[[x+.20,yb,lato*zb],[x-.20,yb,lato*zb]], p=[x,yp,lato*ze], m=q=>q.map((v,i)=>(v+p[i])/2);
    for(const q of a) tubo([q,p],.022,SCURO); tubo([m(a[0]),m(a[1])],.018,SCURO); };
  const due=fn=>{ for(const z of [-1,1]) fn(z); };
  /* ORECCHIETTA: fondo piatto da corsa, già nero e già chiuso (forme.js, il «pianale»). Sta a 1 cm dall'asfalto con le ruote piccole: qui niente può scendere sotto,
     solo lamine a filo, spesse mezzo centimetro */
  if(S.extra==='pattino'){ const F=S.y, [,,ml,mw]=S.m, xm=xP+S.m[1], lam=(x,z,l,w,c,h=.006)=>opa.scatola(x,F-.001-h/2+.002,z,l,h,w,c);
    /* lamina lungo un segmento qualsiasi del fondo (bracci, scarico): due punti [x,z] e la larghezza */
    const nastro=(a,b,w,c)=>{ const dx=b[0]-a[0], dz=b[1]-a[1], n=Math.hypot(dx,dz), px=-dz/n*w/2, pz=dx/n*w/2, q=y=>[[a[0]+px,y,a[1]+pz],[a[0]-px,y,a[1]-pz],[b[0]-px,y,b[1]-pz],[b[0]+px,y,b[1]+pz]];
      opa.prisma([q(F-.005),q(F+.001)].map(s=>s),c); };
    lam((x1-.35+xP+.2)/2,0,x1-.35-xP-.2,.30,LEGNO); for(const x of [xA-.1,0,xP+.6]) lam(x,0,.12,.12,ALUS,.009);      // pattino di legno scuro e le piastrine d'usura
    lam(xm,0,ml,mw,ALU); lam(xm,0,ml*.7,mw*.25,ALUS,.008);                                                        // scudo termico sotto il motore centrale
    lam(xm-ml/2-.26,0,.44,.34,ALUS); lam(xm-ml/2-.26,0,.30,.10,BLOCCO,.008);                                       // il cambio dietro il motore
    /* bracci: dal pianale verso le quattro ruote, piatti sul fondo */
    for(const x of [xA,xP]) due(z=>{ nastro([x+.22,z*.42],[x,z*.98],.05,ALUS); nastro([x-.22,z*.42],[x,z*.98],.05,ALUS); });
    /* scarico: dal motore, nel tunnel del diffusore, al terminale in mezzo alla coda */
    nastro([xm-.2,.16],[x0+.40,.08],.07,ALU); nastro([x0+.40,.08],[x0+.10,.08],.09,ALU); lam(x0+.13,.08,.06,.13,BLOCCO,.008);
    /* diffusore: la rampa d'alluminio spento davanti alle pinne di coda */
    /* finisce 30 cm prima della coda: più indietro, da dietro si vedeva una riga grigia sotto le pinne */
    lam((xP-.25+x0+.30)/2,0,xP-.25-x0-.30,1.40,ALUS,.004);
    due(z=>k.ver.scatola((x1+x0)/2+.02,F-.003,z*.97,x1-x0-.16,.006,.05,k.COL));      // il filo colorato lungo i bordi del fondo nero
    return; }
  /* pianale: rientra di 4 cm dai fianchi e di 10 cm dai capi (dove la scocca risale e da dietro se ne vedrebbe lo spessore), così resta il filo colorato */
  if(fondo){ const n=fondo.length; opa.prisma(fondo.map(([x,w,y],i)=>{ const X=x+(i===0?-.10:i===n-1?.10:0), l=Math.max(.06,w-.04), Y=i===0||i===n-1?fx(X)[1]:y; return [[X,Y-.012,-l],[X,Y-.012,l],[X,Y+.004,l],[X,Y+.004,-l]]; }),S.pianale||GUN); }
  const ponte=a=>(S.ponti||[]).includes(a), davanti=dr!=='rwd', dietro=dr!=='fwd', F=S.forte?1.5:1;
  /* motore: blocco, coppa dell'olio più chiara sotto. Il boxer ha le teste dei cilindri che spuntano ai lati */
  const [ma,mdx,ml,mw]=S.m, xm=ax(ma)+mdx, mv=ma==='A'?(S.m[1]>.2?'sbalzo':'davanti'):mdx<0?'dietro':'centro';
  { giu(xm,0,ml,mw,.035,BLOCCO,.92); giu(xm-(ma==='A'?ml*.08:0),0,ml*.55,mw*.55,.035,ALU,.8,yl(xm)-.035);
    if(S.tipo==='boxer') for(const z of [-1,1]) giu(xm,z*(mw/2+.07),ml*.62,.16,.05,ALUS,.8);
    if(S.tipo==='v') for(const z of [-1,1]) tubo([[xm+ml*.35,yl(xm)-.03,z*mw*.42],[xm-ml*.15,yl(xm)-.045,z*mw*.40],[xm-ml*.5,yl(xm)-.04,z*mw*.22]],.028,ALUS); }      // collettori del V lungo i due lati
  /* cambio e trasmissione */
  let xc=null;
  if(mv==='davanti'||mv==='sbalzo'){ if(S.tipo==='trasv'){ giu(xm-.04,-(mw/2+.12),.32,.26,.045,ALUS,.8); if(dietro) giu(xm-ml/2-.16,0,.30,.26*F,.04*F,ALUS,.8); xc=xm-ml/2-.30; }
    else { xc=xm-ml/2-.22; giu(xc,0,.44,.28,.04,ALUS,.75); xc-=.22; } }
  else if(mv==='dietro') giu(xm+ml/2+.22,0,.44,.30,.04,ALUS,.75);      // transaxle davanti al motore, a cavallo dell'asse dietro
  else giu(xm-ml/2-.24,0,.48,.32,.04,ALUS,.75);                       // motore centrale: cambio dietro
  /* albero di trasmissione nel tunnel: solo col motore davanti e le ruote dietro che spingono. L'integrale forte ha anche il giunto a metà */
  if(dietro&&xc!==null){ const a=xc, b=xP+.16; opa.scatola((a+b)/2,yP-.002,0,a-b,.008,.24,SCURO); tubo([[a,yP-.03,0],[b,yP-.03,0]],.032*F,ALUS); if(S.forte) giu((a+b)/2,0,.12,.14,.06,ALU,.8); }
  /* assi che spingono: differenziale e semiassi, oppure asse rigido. Le ruote che non spingono hanno solo i bracci */
  for(const [asse,tira] of [['A',davanti],['P',dietro]]){ const x=ax(asse);
    if(ponte(asse)){ tubo([[x,mozzo,-za(x)],[x,mozzo,za(x)]],.05,ALUS); if(tira) giu(x,0,.30,.34,.08,ALUS,.7,mozzo+.05); for(const z of [-1,1]) tubo([[x,mozzo,z*.42],[x+(asse==='A'?-.62:.62),yP-.02,z*.40]],.026,SCURO); continue; }
    if(tira){ if(!(asse==='A'&&(dr==='fwd'||S.tipo==='trasv'))&&!(asse==='P'&&mv!=='davanti'&&mv!=='sbalzo')) giu(x,0,.26*F,.30*F,.06*(S.forte?1.3:1),S.forte?ALU:ALUS,.7);
      for(const z of [-1,1]) tubo([[x,yl(x)-.035,z*.12],[x,mz(x),z*za(x)]],.026*F,ALUS); }
    if(asse==='P'&&S.torsione){ tubo([[x+.16,yP-.035,-za(x)*.86],[x+.16,yP-.035,za(x)*.86]],.04,SCURO); for(const z of [-1,1]) braccio(x,z,.5); continue; }
    if(!S.bracci||S.bracci.includes(asse)) for(const z of [-1,1]) braccio(x,z,S.extra==='cavilli'?(asse==='A'?-.42:.42):0); }
  /* scarico: dal motore al silenziatore e al terminale. Il silenziatore sta davanti all'asse dietro: più indietro, dove la coda risale, si vedrebbe da dietro */
  const nS=S.sc.length, [sf,sc]=S.sil||['scatola',RUGGINE], y=yP-.03;
  const sil=(x,z,l,asse='x')=>sf==='tondo'?fusto(x,y-.01,z,.07,l,asse,sc):giu(x,z,l,asse==='x'?.26:l,.07,sc,.85);
  for(const zs of S.sc){ const lato=Math.sign(zs)||1, xe=S.già?x0+S.già[0]:x0+.03, ye=S.già?S.già[1]:Math.max(y,fondo[fondo.length-1][2]-.06);      // il terminale si infila sotto il paraurti
    if(mv==='dietro'){ const xs=x0+.25; tubo([[xm-ml*.2,y,lato*mw*.42],[xs,y,lato*mw*.42]],.03,ALU); if(zs===S.sc[0]) giu(xs,0,.16,.72,.04,RUGGINE,.85);      /* di traverso dietro al motore, coperto da dietro dal labbro del paraurti */ tubo([[xs,y,zs],[xe,ye,zs]],.035,ALU); continue; }
    const ls=.36, xs=xP+.14+ls/2;
    if(S.via==='centro'){ const xt=xP+.40; tubo([[xm-.1,y,.05],[xt+.10,y,.05]],.03,ALU); fusto(xt,y-.01,0,.075,.56,'z',sc); tubo([[xt-.02,y,.24],[xe,ye,zs]],.035,ALU); continue; }      // dritto nel mezzo, silenziatore tondo di traverso
    if(S.via==='fianchi'){ const zl=lato*Math.min(.62,za(0)-.12); tubo([[xm+ml*.2,y,lato*mw*.45],[xm-ml/2+.1,y,zl],[.6,y,zl]],.03,ALU); fusto(0,y-.01,zl,.075,1.2,'x',sc); tubo([[-.6,y,zl],[xP+.5,y,zl],[xP+.2,y,zs],[xe,ye,zs]],.035,ALU); continue; }      // lungo le soglie, silenziatori lunghi in mezzo
    if(S.via==='fianco'){ const zl=lato*Math.min(.70,za(xP+.55)-.06); tubo([[xm+ml*.3,y,lato*mw*.35],[xm-ml/2-.05,y,lato*mw*.45],[xs+ls/2+.30,y,zs]],.03,ALU); sil(xs+.25,zs,ls); tubo([[xs+.25-ls/2,y,zs],[xP+.45,y,zs],[xP+.45,y,zl]],.035,ALU); continue; }      // esce di lato, davanti alla ruota dietro
    const z1=nS>1?zs:lato*mw*.35;
    tubo([[xm+ml*.3,y,z1*.8],[xm-ml/2-.05,y,z1],[xs+ls/2+.30,y,zs],[xs+ls/2,y,zs]],.03,ALU); sil(xs,zs,ls); tubo([[xs-ls/2,y,zs],[xe,ye,zs]],.035,ALU); }
  /* serbatoio: forma e posto dell'auto vera, con le fasce che lo tengono */
  if(S.serb){ const [a,d,z,l,w,fo,col]=S.serb, x=ax(a)+d;
    if(fo==='sella'){ for(const s of [-1,1]) giu(x,z+s*(w/4+.07),l,w/2-.08,.05,col,.85); giu(x,z,l*.8,w,.018,col,.95); }      // a sella: due sacche ai lati del tunnel
    else if(fo==='tondo') fusto(x,yl(x)-.075,z,.075,w,'z',col);                                                            // un fusto di traverso
    else if(fo==='piatto') giu(x,z,l,w,.025,col,.95);
    else giu(x,z,l,w,.045,col,.9);
    if(fo!=='tondo') for(const s of [-1,1]) giu(x+s*l*.28,z,.035,w+.05,fo==='piatto'?.03:.05,ALUS,1); else for(const s of [-1,1]) fusto(x,yl(x)-.075,z+s*w*.28,.08,.035,'z',ALUS); }
  /* ritocchi per auto */
  if(S.extra==='cavilli'){ due(z=>{ opa.scatola((x1+x0)/2-.1,yP-.01,z*Math.min(.58,zi-.06),(x1-x0)*.70,.03,.06,SCURO); tubo([[.45,yP-.055,z*Math.min(.45,zi-.20)],[-.45,yP-.055,z*Math.min(.45,zi-.20)]],.065,ALUS,8); }); }      // longheroni del pianale e i barilotti delle molle, uno per lato tra le due ruote
  if(S.extra==='scala'){ due(z=>opa.scatola((x1+x0)/2-.05,yP-.03,z*.44,x1-x0-.55,.06,.10,SCURO)); for(const x of [xA+.42,xA-.55,0,xP+.48,xP-.40]) opa.scatola(x,yP-.025,0,.08,.05,.84,SCURO); }      // telaio a scala: due longheroni e le traverse
  if(S.extra==='balestre') due(z=>{ opa.scatola(xP,mozzo+.01,z*.52,1.15,.035,.10,SCURO,.85,1); });      // balestre: lame lunghe sotto l'asse rigido
  if(S.extra==='turbo'){ opa.prisma([[xm-.05,yP-.02],[xm-.05,yP-.09]].map(([x,y])=>Array.from({length:8},(_,i)=>{ const t=i/8*2*Math.PI; return [x+Math.cos(t)*.13,y,.50+Math.sin(t)*.13]; })),ALU); }      // la chiocciola del turbo, a destra del motore
  if(S.extra==='paracoppa'){ giu(xm-.08,0,.95,1.0,.025,ALU,.96,yl(xm)-.004); for(const x of [-.25,0,.25]) giu(xm-.08+x,0,.05,.82,.035,ALUS,1,yl(xm)-.004); }      // paracoppa da rally: lamiera che copre motore e cambio, con le nervature
}
