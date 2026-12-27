/* =====================================================================
   LE FORME DELLE QUINDICI AUTO SPECIALI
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
export const livrea=C=>{ const D=CARS[C.style], n=s=>parseInt(s.slice(1),16), a=n(C.col), b=n(D.col), sua=C.col===D.col&&C.acc===D.acc; return {sua,simile:!sua&&Math.hypot((a>>16)-(b>>16),(a>>8&255)-(b>>8&255),(a&255)-(b&255))<110}; };
/* seconda tinta: crema o nero, quella che stacca di più sia dalla vernice sia dall'accento */
export const stacca=(col,acc)=>{ const q=t=>Math.min(Math.abs(luce(t)-luce(col)),Math.abs(luce(t)-luce(acc))); return q(0xf6f4ee)>=q(NERO)?0xf6f4ee:NERO; };
const due=fn=>{ for(const z of [-1,1]) fn(z); };

/* ala: una tavola tesa da un fianco all'altro, l = mezza larghezza. Ruota attorno al bordo davanti: ang = quanto si alza quello dietro (radianti), così l'aria la schiaccia in giù */
export const asse=(pz,x,y,l,corda,sp,ang,c)=>{ const k=Math.cos(ang), q=Math.sin(ang), P=(a,h,z)=>[x-a*k-h*q,y+a*q-h*k,z]; pz.prisma([-l,l].map(z=>[P(0,0,z),P(corda*.5,-sp*.5,z),P(corda,0,z),P(corda*.5,sp,z)]),c); };

/* labbro sotto il bordo d'uscita dell'ala: alto h, cresce col carico. Da dietro un'ala più inclinata si vede di taglio e sembrerebbe più sottile: così invece si legge che spinge di più */
export const labbro=(pz,x,y,l,ang,h,c)=>{ const k=Math.cos(ang), q=Math.sin(ang), P=(a,v,z)=>[x-a*k-v*q,y+a*q-v*k,z]; pz.prisma([-l,l].map(z=>[P(-.02,0,z),P(.022,-.012,z),P(.022,h,z),P(-.004,h,z)]),c); };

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
    return {sopra,fianco,in_,xs}; };
  /* disco con l'asse lungo X (fari tondi, ruota di scorta) */
  const disco=(pz,x,y,z,r,l,c,n=10,r2=r)=>pz.prisma([[x-l/2,r],[x+l/2,r2]].map(([X,q])=>Array.from({length:n},(_,i)=>{ const t=(i+.5)/n*2*Math.PI; return [X,y+Math.sin(t)*q,z+Math.cos(t)*q]; })),c);
  /* faro tondo rivolto in avanti e un po' in su: dalla telecamera alta un faro verticale si vede di taglio e sembra una scheggia. da, a = spessore lungo il suo asse */
  const faro=(pz,x,y,z,r,da,a,c,r2=r,su=.68,av=.73)=>pz.prisma([[da,r],[a,r2]].map(([h,q])=>Array.from({length:12},(_,i)=>{ const t=-(i+.5)/12*2*Math.PI, s=Math.sin(t)*q; return [x-s*su+h*av,y+s*av+h*su,z+Math.cos(t)*q]; })),c);
  return {guscio,volta,disco,faro}; }

/* =====================================================================
   PELLE (23 dicembre 2026): la scocca come una lamiera sola, l'attrezzo di Alice, Polpetta e Cinghiale. Lo stesso metodo di Capitone, Anguilla e Bisciola, scritto una volta.
   BASE = sagome dal muso alla coda: [x, poi 8 punti per lato [z, y]]: fondo, soglia, fianco basso, fianco alto, spalla, cresta, valle, bordo del pannello centrale.
   opz.aria   quanto sta larga la lamiera attorno alla gomma · opz.retta = sagome unite da rette (spigoli) invece che da curve
   opz.sotto  dentro il vano ruota la lamiera bassa rientra fino a questa mezza larghezza · opz.buco = [da, a, pianale, spessore della sponda]: scava il centro (cassone)
   Restituisce gli attrezzi per appoggiarci sopra le cose: alt (quota del pannello), lato (mezza larghezza a una quota), toppa (poligono visto dall'alto), toppa2 (rettangolo centrato), nastro */
const vett=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]], versore=v=>{ const n=Math.hypot(...v)||1; return v.map(q=>q/n); };
function pelle(k,BASE,{aria=.05,retta=false,sotto=.60,buco=null}={}){ const {ver,opa,C,x0,x1,raggi,COL}=k, fA=C.L/2-.05, rA=-C.L/2-.05, ax=[fA,rA], N=BASE.length, giuMax=Math.min(...BASE.map(b=>b[1][1]));
  /* tra una sagoma e l'altra: curva di Hermite con la pendenza limitata, perché non faccia gobbe tra due punti */
  const val=(j,i,w)=>BASE[j][i+1][w], pend=(j,i,w)=>{ if(!j||j===N-1) return 0; const a=(val(j,i,w)-val(j-1,i,w))/(BASE[j][0]-BASE[j-1][0]), b=(val(j+1,i,w)-val(j,i,w))/(BASE[j+1][0]-BASE[j][0]); return a*b<=0?0:2*a*b/(a+b); };
  const in_=x=>{ x=Math.max(x0,Math.min(x1,x)); let j=0; while(j<N-2&&x<BASE[j+1][0]) j++; const h=BASE[j+1][0]-BASE[j][0], t=(x-BASE[j][0])/h, t2=t*t, t3=t2*t, dritto=retta||j===0||j===N-2;
    return Array.from({length:8},(_,i)=>[0,1].map(w=>{ const a=val(j,i,w), b=val(j+1,i,w); return dritto?a+(b-a)*t:a*(2*t3-3*t2+1)+pend(j,i,w)*h*(t3-2*t2+t)+b*(3*t2-2*t3)+pend(j+1,i,w)*h*(t3-t2); })); };
  /* VANO RUOTA: il mozzo sta 11 cm più l'altezza da terra sotto l'origine (poseCar), più la differenza tra il raggio di quell'assale e la media. La spalla segue la gomma, a qualunque misura del cursore */
  const rm=(raggi[0]+raggi[1])/2, mozzo=raggi.map(R=>R-rm-(.11+(C.fabbrica&&C.fabbrica.clr||.18))), LIM=raggi.map((R,i)=>Math.min(Math.max(.50,R+.09),i?rA-x0-.14:x1-fA-.12)), vano=x=>ax.findIndex((a,i)=>Math.abs(x-a)<LIM[i]);
  const xs=BASE.map(b=>b[0]).filter(x=>vano(x)<0), S=[], cavo=[]; for(let x=x1-.24;x>x0+.1;x-=retta?.45:.13) if(vano(x)<0) xs.push(x);
  ax.forEach((a,i)=>{ for(const s of [1,-1]) xs.push(a+s*(LIM[i]+.004),a+s*(LIM[i]-.004)); for(const q of [-.92,-.75,-.5,-.25,0,.25,.5,.75,.92]) if(Math.abs(q)*(raggi[i]+aria)<LIM[i]) xs.push(a+q*(raggi[i]+aria)); });
  if(buco) xs.push(buco[0]+.004,buco[0],buco[1],buco[1]-.004);
  for(const x of [...new Set(xs)].sort((a,b)=>b-a).filter((x,i,v)=>!i||v[i-1]-x>.0035)){ const P=in_(x), i=vano(x), d=buco&&x<=buco[0]+1e-6&&x>=buco[1]-1e-6;
    if(i>=0){ const R=raggi[i]+aria, e=x-ax[i], ya=mozzo[i]+Math.sqrt(Math.max(0,R*R-e*e)); P[0]=[sotto-.03,P[0][1]]; P[1]=[sotto,Math.max(P[1][1],Math.min(ya,P[4][1]-.08))]; for(const [q,su] of [[2,0],[3,.03],[4,.065],[5,.085]]) P[q]=[P[q][0],Math.max(P[q][1],ya+su)]; }
    if(d){ P[6]=[P[5][0]-buco[3],buco[2]]; P[7]=[.28,buco[2]]; } S.push([x,...P]); cavo.push(!!d); }
  { const G=S.map(([x,...p])=>[...p.map(([z,y])=>[x,y,-z]),...p.slice().reverse().map(([z,y])=>[x,y,z])]), n=16, c=k.tinta(COL), cs=k.tinta(0x1d1e21);
    for(let j=0;j+1<G.length;j++) for(let i=0;i<n;i++){ const q=(i+1)%n, A=G[j][i],B=G[j][q],D=G[j+1][q],E=G[j+1][i], dy=(B[1]-A[1]+D[1]-E[1])/2, dz=(B[2]-A[2]+D[2]-E[2])/2, m=[0,1,2].map(v=>(A[v]+B[v]+D[v]+E[v])/4), dentro=[m[0],m[1]-dz*5,m[2]+dy*5];
      /* le pareti di testa del cassone (tra una sagoma piena e una scavata, a 4 mm) sono quasi verticali: guardano verso il buco, non verso l'alto */
      const int=(cavo[j]||cavo[j+1])&&i>=5&&i<=9; if(int&&cavo[j]!==cavo[j+1]){ dentro[0]=m[0]+(cavo[j]?-1:1); dentro[1]=m[1]; dentro[2]=m[2]; }
      /* ogni faccia a quattro punti è un po' storta: tra le due diagonali tengo quella che piega meno, se no la lamiera si riempie di chiazze */
      const pz=int?opa:ver, col=int?cs:c, no=(a,b,d)=>versore(vett(b.map((v,w)=>v-a[w]),d.map((v,w)=>v-a[w]))), dot=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2];
      if(dot(no(A,B,D),no(A,D,E))>=dot(no(A,B,E),no(B,D,E))){ pz.tri(A,B,D,dentro,col); pz.tri(A,D,E,dentro,col); } else { pz.tri(A,B,E,dentro,col); pz.tri(B,D,E,dentro,col); } }
    for(const [g,d] of [[G[0],-1],[G[G.length-1],1]]){ const m=[0,1,2].map(v=>g.reduce((a,p)=>a+p[v]/n,0)); g.forEach((p,i)=>ver.tri(m,p,g[(i+1)%n],[m[0]+d,m[1],m[2]],c)); } }
  /* la sagoma VERA a quella x (vani ruota compresi), interpolata tra quelle disegnate */
  const sag=x=>{ if(x>=S[0][0]) return S[0].slice(1); for(let j=0;j+1<S.length;j++){ const a=S[j],b=S[j+1]; if(x<=a[0]&&x>=b[0]){ const u=(a[0]-x)/(a[0]-b[0]); return a.slice(1).map((q,i)=>[q[0]+(b[i+1][0]-q[0])*u,q[1]+(b[i+1][1]-q[1])*u]); } } return S[S.length-1].slice(1); };
  const quota=(x,z)=>{ const P=sag(x); z=Math.abs(z); for(let i=3;i<7;i++) if(z<=P[i][0]&&z>=P[i+1][0]) return P[i][1]+(P[i+1][1]-P[i][1])*(P[i][0]-z)/Math.max(1e-6,P[i][0]-P[i+1][0]); return z>P[3][0]?P[3][1]:P[7][1]; };
  const alt=(x,z=0)=>quota(x,z), lato=(x,y)=>{ const P=sag(x); for(let i=1;i<5;i++) if(y>=P[i][1]&&y<=P[i+1][1]) return P[i][0]+(P[i+1][0]-P[i][0])*(y-P[i][1])/Math.max(1e-6,P[i+1][1]-P[i][1]); return y<P[1][1]?P[1][0]:P[4][0]; };
  /* toppa: poligono [x, z] visto dall'alto, appoggiato sulla lamiera (su = quanto è staccato, cupola = quanto si alza al centro). Tre anelli, così segue le curve senza affondarci */
  const toppa=(pz,g,z,su,c,cupola=0)=>{ const m=g.reduce((q,p)=>[q[0]+p[0]/g.length,q[1]+p[1]/g.length],[0,0]), t=k.tinta(c), P=(q,f)=>{ const x=m[0]+(q[0]-m[0])*f, w=m[1]+(q[1]-m[1])*f; return [x,quota(x,w)+su+cupola*(1-f*f),z*w]; }, T=(a,b,d)=>pz.tri(a,b,d,[(a[0]+b[0]+d[0])/3,(a[1]+b[1]+d[1])/3-.4,(a[2]+b[2]+d[2])/3],t), F=[0,.35,.7,1];
    g.forEach((p,i)=>{ const q=g[(i+1)%g.length]; for(let j=0;j<3;j++){ const A=P(p,F[j]),B=P(q,F[j]),D=P(q,F[j+1]),E=P(p,F[j+1]); if(j) T(A,B,D); T(A,D,E); }
      /* bordino: chiude lo spessore tra toppa e lamiera, se no di taglio si vede il vuoto */ const a=P(p,1),b=P(q,1),a1=[a[0],a[1]-su-.02,a[2]],b1=[b[0],b[1]-su-.02,b[2]],d=[m[0],a[1],z*m[1]]; pz.tri(a,b,b1,d,t); pz.tri(a,b1,a1,d,t); }); };
  const passi=(da,a)=>[da,...S.map(s=>s[0]).filter(x=>x<da-.01&&x>a+.01),a];
  const nastro=(pz,da,a,z,l,c,su=.013)=>pz.prisma(passi(da,a).map(x=>{ const y0=alt(x,z-l), y1=alt(x,z+l); return [[x,y0-.03,z-l],[x,y0+su,z-l],[x,y1+su,z+l],[x,y1-.03,z+l]]; }),c);
  const toppa2=(pz,da,a,l,su,c)=>nastro(pz,da,a,0,l,c,su);
  return {S,alt,lato,toppa,toppa2,nastro,fondo:S.map(([x,p])=>[x,p[0],p[1]]),giuMax}; }
/* tubo lungo una spezzata [x, y, z] · tondo (o ovale: a di lato, b in alto) con l'asse lungo X; pd = quanto la faccia guarda in su */
const tuboV=(pz,P,r,col,n=6)=>{ let s0=null; pz.prisma(P.map((p,i)=>{ const a=P[Math.max(0,i-1)], b=P[Math.min(P.length-1,i+1)], D=versore(b.map((v,q)=>v-a[q]));
  /* il "di lato" si porta avanti da un punto all'altro: ricalcolato ogni volta, nelle pieghe verso l'alto si girava di colpo e il tubo si strozzava */
  const d=s0?s0[0]*D[0]+s0[1]*D[1]+s0[2]*D[2]:0, s=versore(s0?s0.map((v,q)=>v-D[q]*d):vett(D,Math.abs(D[1])<.9?[0,1,0]:[1,0,0])), u=vett(s,D); s0=s;
  return Array.from({length:n},(_,j)=>{ const t=(j+.5)/n*2*Math.PI, c=Math.cos(t)*r, q=Math.sin(t)*r; return p.map((v,w)=>v+c*s[w]+q*u[w]); }); }),col); };
const tondoX=(pz,xa,xb,y,z,a,b,c,pd=0,n=14)=>pz.prisma([xa,xb].map(X=>Array.from({length:n},(_,i)=>{ const t=(i+.5)/n*2*Math.PI, h=Math.sin(t)*b; return [X-h*pd,y+h,z+Math.cos(t)*a]; })),c);
const COL_BRACCI=0xb01818;      // bracci del Cinghiale: rossi, da sotto e di fianco si devono leggere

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
  due(z=>{ opa.tubi(()=>disco(opa,x0-.02,-.225,z*.085,.055,.20,GRIGIO,10)); opa.foro([x0-.12,-.225,z*.085],[-1,0,0],.042); }); 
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
  { const da=fA-LIM[0]-.10, a=rA+LIM[1]+.07, m=(da+a)/2; due(z=>{ opa.tubi(()=>disco(opa,m,-.19,z*.965,.062,da-a,GRIGIO,10)); for(const t of [.22,.45,.68]) disco(opa,da+(a-da)*t,-.19,z*.965,.070,.10,SCURO,10);
      opa.prisma([[da-.02,.34],[da-.16,.62],[da-.24,.95]].map(([x,q])=>[[x-.045,-.325,z*q],[x+.045,-.325,z*q],[x+.045,-.27,z*q],[x-.045,-.27,z*q]]),GRIGIO);      // collettore: dal motore alla soglia, si vede da sotto
      opa.tubi(()=>disco(opa,a+.02,-.19,z*.965,.078,.10,0xc9ccd2,10)); disco(opa,a-.034,-.19,z*.965,.056,.012,NERO,10); }); }
  /* le ruote del gioco sono una volta e mezza il vero: per non sembrare sui trampoli la scocca scende di 7 cm e la fascia sotto le soglie si allunga di un terzo. Una regola sola per tutti i pezzi */
  const giu=y=>(y<-.12?-.12+(y+.12)*1.35:y)-.07; for(const pz of [ver,opa,vet,far,sto]) for(let i=1;i<pz.p.length;i+=3) pz.p[i]=giu(pz.p[i]);
  return {fondo:S.map(([x,p])=>[x,p[0],giu(p[1])])}; },

/* ALICE (Opus 5.6, 23 dicembre 2026). Sportiva inglese leggera a motore centrale, fine anni novanta. Si riconosce da: muso basso e corto con la bocca sottile, due occhi ovali sdraiati sui parafanghi,
   fianco scavato che finisce nella presa d'aria davanti alla ruota dietro, tettuccio di tela nera, pinne ai lati del lunotto, quattro fanali tondi in un pannello scuro */
alice(k){ const {ver,opa,vet,far,sto,x0,x1,C,COL,ACC,attr}=k, {volta,disco}=attr, fA=C.L/2-.05, rA=-C.L/2-.05, SCURO=0x24262b;
  const p=pelle(k,[
    [x1,      [.34,-.40],[.46,-.36],[.55,-.27],[.55,-.19],[.49,-.135],[.41,-.105],[.34,-.10],[.26,-.095]],
    [x1-.06,  [.50,-.44],[.65,-.38],[.74,-.24],[.73,-.12],[.65,-.045],[.52,-.025],[.40,-.035],[.26,-.035]],
    [x1-.18,  [.60,-.46],[.78,-.38],[.89,-.14],[.88,.00],[.79,.085],[.63,.09],[.44,.025],[.26,.02]],
    [fA+.30,  [.64,-.46],[.84,-.36],[.96,.02],[.94,.12],[.84,.20],[.66,.20],[.46,.075],[.26,.07]],
    [fA,      [.64,-.46],[.84,-.34],[.99,.10],[.96,.20],[.85,.275],[.67,.275],[.47,.14],[.26,.14]],
    [fA-.35,  [.66,-.46],[.82,-.37],[.93,.00],[.91,.14],[.82,.25],[.66,.275],[.48,.21],[.26,.215]],
    [.44,     [.68,-.46],[.80,-.39],[.83,-.15],[.83,.08],[.77,.22],[.66,.26],[.48,.265],[.26,.28]],
    [-.10,    [.70,-.46],[.83,-.39],[.75,-.16],[.80,.07],[.78,.20],[.66,.25],[.48,.26],[.26,.26]],
    [-.50,    [.70,-.46],[.85,-.38],[.78,-.13],[.89,.11],[.85,.26],[.68,.31],[.48,.30],[.26,.30]],
    [rA+.10,  [.68,-.46],[.84,-.34],[1.02,.20],[1.00,.32],[.89,.40],[.70,.42],[.48,.37],[.26,.37]],
    [rA-.25,  [.66,-.44],[.84,-.32],[1.02,.17],[1.00,.31],[.90,.395],[.70,.42],[.48,.38],[.26,.38]],
    [x0+.16,  [.62,-.38],[.78,-.26],[.92,.00],[.92,.24],[.85,.355],[.68,.405],[.48,.40],[.26,.405]],
    [x0+.03,  [.60,-.32],[.72,-.22],[.85,.00],[.86,.24],[.81,.35],[.67,.42],[.48,.445],[.26,.45]],
    [x0,      [.58,-.30],[.70,-.20],[.82,.00],[.83,.22],[.79,.325],[.65,.40],[.48,.425],[.26,.43]]],{aria:.045});
  /* MUSO: bocca sottile e larga, labbro nero, due sfoghi del radiatore sul cofano */
  tondoX(opa,x1-.05,x1+.012,-.265,0,.40,.062,NERO,.25,18); for(const z of [-.2,0,.2]) opa.scatola(x1+.010,-.265,z,.012,.085,.012,0x5a5f66);
  due(z=>tondoX(opa,x1-.16,x1-.040,-.285,z*.60,.085,.050,NERO,.35,10));
  { const L=[[-.80,x1-.22],[-.60,x1-.03],[-.34,x1+.05],[.34,x1+.05],[.60,x1-.03],[.80,x1-.22]]; opa.prisma(L.map(([z,x])=>[[x-.18,-.455,z],[x,-.455,z],[x,-.425,z],[x-.18,-.42,z]]),NERO); }
  due(z=>{ p.toppa(opa,[[1.02,.14],[1.00,.40],[.80,.42],[.86,.14]],z,.012,NERO); for(let i=0;i<3;i++) p.toppa(ver,[[.985-i*.05,.15],[.975-i*.05,.40],[.955-i*.05,.40],[.965-i*.05,.15]],z,.022,COL); });
  /* OCCHI: ovali, lunghi, che guardano avanti e in su. Conca scura, vetro chiaro, due lampade */
  due(z=>{ const ov=(a,b,n=14)=>Array.from({length:n},(_,i)=>{ const t=i/n*2*Math.PI, u=Math.cos(t)*a, v=Math.sin(t)*b; return [x1-.27+u*.94-v*.34,.695-u*.30-v*.94]; });
    p.toppa(opa,ov(.190,.112),z,.012,SCURO,.012); p.toppa(far,ov(.165,.090),z,.026,FARO,.030); p.toppa(opa,ov(.030,.088,8),z,.052,0x8f949b,.004); tondoX(far,x1-.16,x1-.052,-.165,z*.625,.045,.032,0xff9418,.4,10); });
  /* banda scura dal muso al parabrezza, con un filo di lime in mezzo: è il dorso dell'acciuga */
  due(z=>p.nastro(ver,x1-.05,.50,z*.070,.050,ACC));
  /* FIANCO: presa d'aria che chiude lo scavo della porta, soglia nera */
  due(z=>{ const q=(x,y,su)=>[x,y,z*(p.lato(x,y)+su)], F=(pz,P,su,c)=>{ const Q=P.map(([x,y])=>q(x,y,su)), m=[P[0][0],P[0][1],0]; for(let i=1;i+1<Q.length;i++) pz.tri(Q[0],Q[i],Q[i+1],m,k.tinta(c)); };
    F(opa,[[-.20,-.20],[-.50,-.24],[-.545,-.05],[-.53,.11],[-.40,.09]],.012,NERO); for(let i=0;i<2;i++) F(ver,[[-.33+i*.02,-.13+i*.11],[-.53,-.15+i*.12],[-.53,-.125+i*.12],[-.335+i*.02,-.115+i*.11]],.026,COL);
    opa.scatola(-.05,-.445,z*.80,1.0,.05,.10,NERO); });
  /* ABITACOLO: parabrezza basso e curvo, tettuccio di tela, lunotto quasi in piedi tra due pinne che scendono sul cofano motore */
  const v=volta(ver,[[.52,.20,.27,.68,.60],[-.02,.20,.565,.71,.50],[-.16,.20,.605,.71,.49],[-.50,.20,.59,.71,.49],[-.62,.22,.55,.70,.49]],COL);
  v.sopra(vet,.49,-.01,1.12,VETRO,.016); v.sopra(opa,-.07,-.55,1.16,NERO,.026); v.fianco(.22,-.50,.18,.88);
  vet.prisma([[-.632,.34,.56],[-.632,.535,.44]].map(([x,y,l])=>[[x-.010,y,-l],[x+.02,y,-l],[x+.02,y,l],[x-.010,y,l]]),VETRO);
  due(z=>ver.prisma([[-.60,.545,.50,.70],[-.86,.50,.54,.70],[-1.16,.435,.60,.70],[-1.42,.39,.66,.70]].map(([x,y,a,b])=>[[x,.28,z*b],[x,y,z*(a+.035)],[x,y,z*(a-.02)],[x,.28,z*(a-.06)]]),COL));
  due(z=>{ ver.scatola(.20,.335,z*.90,.15,.095,.15,COL,.75,.8); ver.scatola(.23,.275,z*.80,.05,.05,.16,COL); vet.scatola(.121,.335,z*.90,.012,.070,.115,VETRO); });
  /* COFANO MOTORE: griglia nera a lamelle, sotto c'è il quattro cilindri col compressore */
  p.toppa2(opa,-.84,-1.42,.36,.016,NERO); for(let i=0;i<5;i++){ const x=-.90-i*.11; p.toppa2(ver,x,x-.030,.345,.032,COL); }
  /* CODA: labbro che si alza, pannello nero, quattro fanali tondi, doppio scarico al centro, estrattore */
  opa.scatola(x0-.004,.135,0,.03,.235,1.50,NERO,1,.94); due(z=>{ for(const zz of [.615,.405]){ tondoX(opa,x0+.02,x0-.034,.145,z*zz,.098,.098,0x8f949b,0,14); tondoX(sto,x0+.01,x0-.044,.145,z*zz,.080,.080,BIANCO,0,14); } far.scatola(x0-.022,-.005,z*.70,.02,.030,.12,0xff9418); });
  ver.prisma([-.74,-.40,0,.40,.74].map((z,i)=>{ const h=[.375,.455,.475,.455,.375][i]; return [[x0+.20,h-.13,z],[x0-.035,h-.055,z],[x0-.038,h+.012,z],[x0+.20,h-.062,z]]; }),COL);
  opa.prisma([[x0+.25,-.45],[x0-.005,-.30]].map(([x,y])=>[[x,y-.02,-.56],[x,y+.10,-.60],[x,y+.10,.60],[x,y-.02,.56]]),NERO); for(const z of [-.40,-.20,.20,.40]) opa.scatola(x0+.07,-.36,z,.28,.13,.018,SCURO);
  disco(opa,x0+.42,-.40,0,.085,.30,0x686d73,10); due(z=>{ opa.tubi(()=>disco(opa,x0+.05,-.255,z*.075,.060,.22,0xc9ccd2,12)); disco(opa,x0-.063,-.255,z*.075,.046,.012,NERO,12); });
  return {fondo:p.fondo}; },

/* POLPETTA (Opus 5.6, 23 dicembre 2026). Compatta giapponese a tre porte dei primi anni novanta, trazione davanti. Si riconosce da: cofano bassissimo e senza mascherina, fari sottili che girano l'angolo,
   abitacolo a bolla enorme tutto vetro, coda tonda tagliata di netto, spoilerino sul portellone, scarico grosso da un lato solo */
polpetta(k){ const {ver,opa,vet,far,sto,x0,x1,C,COL,ACC,attr}=k, {volta,disco}=attr, fA=C.L/2-.05, rA=-C.L/2-.05, SCURO=0x24262b;
  const p=pelle(k,[
    [x1,      [.40,-.38],[.52,-.34],[.62,-.24],[.62,-.11],[.57,-.035],[.46,-.01],[.36,-.003],[.26,.0]],
    [x1-.06,  [.52,-.42],[.66,-.37],[.76,-.24],[.76,-.07],[.71,.015],[.56,.045],[.42,.055],[.26,.06]],
    [x1-.22,  [.62,-.44],[.78,-.38],[.88,-.20],[.88,.02],[.81,.105],[.64,.130],[.46,.135],[.26,.14]],
    [fA+.15,  [.64,-.44],[.82,-.37],[.93,.02],[.92,.15],[.84,.215],[.66,.215],[.46,.21],[.26,.215]],
    [fA-.25,  [.66,-.44],[.82,-.37],[.93,.02],[.92,.18],[.84,.255],[.67,.260],[.46,.255],[.26,.265]],
    [.55,     [.68,-.44],[.82,-.39],[.86,-.18],[.875,.10],[.83,.26],[.68,.30],[.46,.305],[.26,.31]],
    [.0,      [.70,-.44],[.83,-.39],[.865,-.18],[.885,.11],[.84,.28],[.68,.33],[.46,.33],[.26,.33]],
    [-.70,    [.70,-.44],[.83,-.39],[.87,-.16],[.89,.12],[.845,.30],[.68,.34],[.46,.34],[.26,.34]],
    [rA+.10,  [.68,-.44],[.83,-.37],[.93,.02],[.93,.20],[.86,.32],[.68,.36],[.46,.36],[.26,.36]],
    [rA-.30,  [.66,-.42],[.82,-.34],[.90,.00],[.91,.20],[.85,.33],[.68,.37],[.46,.37],[.26,.37]],
    [x0+.10,  [.60,-.39],[.76,-.31],[.85,-.10],[.86,.20],[.81,.33],[.66,.37],[.46,.37],[.26,.37]],
    [x0,      [.54,-.35],[.69,-.29],[.78,-.12],[.79,.18],[.75,.30],[.63,.345],[.46,.355],[.26,.355]]],{aria:.045});
  /* MUSO: solo una fessura tra i fari e una bocca bassa larga; labbro nero e gancio da traino */
  opa.prisma([-.36,-.18,0,.18,.36].map(z=>[[x1-.03,-.075,z],[x1+.010,-.075,z],[x1+.004,-.045,z],[x1-.03,-.045,z]]),NERO);
  opa.prisma([-.50,-.40,.40,.50].map((z,i)=>{ const h=i%3?.075:.045; return [[x1-.10,-.265-h,z],[x1+.012-(i%3?0:.03),-.265-h,z],[x1+.012-(i%3?0:.03),-.265+h,z],[x1-.10,-.265+h,z]]; }),NERO); opa.scatola(x1+.012,-.265,0,.012,.014,.86,0x5a5f66);
  { const L=[[-.84,x1-.26],[-.68,x1-.06],[-.42,x1+.05],[.42,x1+.05],[.68,x1-.06],[.84,x1-.26]]; opa.prisma(L.map(([z,x])=>[[x-.16,-.445,z],[x+.02,-.445,z],[x+.015,-.415,z],[x-.16,-.40,z]]),NERO); }
  ver.scatola(x1+.045,-.33,-.30,.07,.055,.022,0xe5231b);
  due(z=>{ tondoX(opa,x1-.14,x1-.030,-.265,z*.615,.062,.062,NERO,.1,12); tondoX(far,x1-.12,x1-.020,-.265,z*.615,.046,.046,FARO,.1,12); });
  /* FARI: due lame che partono strette vicino alla fessura e girano l'angolo allargandosi; la freccia arancione sta sul fianco */
  due(z=>{ p.toppa(opa,[[x1-.012,.33],[x1-.030,.56],[x1-.100,.735],[x1-.300,.845],[x1-.285,.735],[x1-.185,.60],[x1-.115,.33]],z,.010,SCURO); p.toppa(far,[[x1-.030,.36],[x1-.048,.56],[x1-.115,.715],[x1-.225,.785],[x1-.215,.705],[x1-.160,.58],[x1-.098,.36]],z,.024,FARO);
    p.toppa(far,[[x1-.235,.795],[x1-.300,.835],[x1-.285,.755],[x1-.228,.725]],z,.024,0xff9418); });
  /* COFANO: due nervature e lo sfogo d'aria nero */
  due(z=>{ p.nastro(ver,x1-.30,.80,z*.43,.018,COL,.022); p.toppa(opa,[[1.16,.10],[1.14,.32],[.98,.35],[1.02,.10]],z,.012,NERO); });
  /* STRISCIA laterale bassa di seconda tinta e modanatura: spezza la fiancata, che è alta e liscia */
  due(z=>{ const xs=[.52,.2,-.2,-.62]; ver.prisma(xs.map(x=>[[x,-.30,z*(p.lato(x,-.30)-.03)],[x,-.30,z*(p.lato(x,-.30)+.010)],[x,-.215,z*(p.lato(x,-.215)+.010)],[x,-.215,z*(p.lato(x,-.215)-.03)]]),ACC);
    opa.scatola(-.05,-.42,z*.80,1.15,.055,.10,NERO); opa.scatola(-.40,.16,z*(p.lato(-.40,.16)+.008),.16,.030,.030,SCURO); });
  /* ABITACOLO: la bolla. Parabrezza lungo, tetto che non è mai piatto, vetri alti, lunotto diviso dallo spoilerino */
  const v=volta(ver,[[.84,.24,.30,.71,.65],[.50,.25,.52,.74,.60],[.24,.26,.665,.76,.58],[.04,.27,.735,.77,.57],[-.30,.28,.775,.775,.565],[-.66,.28,.775,.775,.565],[-1.02,.28,.735,.77,.575],[-1.30,.28,.665,.765,.59],[-1.70,.30,.43,.74,.65]],COL);
  v.sopra(vet,.81,.27,1.14,VETRO,.016); v.sopra(opa,-.02,-1.06,1.12,NERO,.016); v.fianco(.50,-.32,.17,.90); v.fianco(-.40,-1.18,.17,.88); v.sopra(vet,-1.34,-1.68,1.06,VETRO,.016);
  ver.prisma([-.60,-.30,0,.30,.60].map(z=>{ const h=.715-Math.abs(z)*.06; return [[-1.10,h-.035,z],[-1.50,h-.055,z],[-1.50,h-.020,z],[-1.10,h+.030,z]]; }),COL); sto.scatola(-1.503,.675,0,.014,.022,.36,BIANCO);
  due(z=>{ ver.scatola(.46,.385,z*.925,.15,.10,.16,COL,.75,.8); ver.scatola(.48,.32,z*.84,.05,.05,.12,COL); vet.scatola(.381,.385,z*.925,.012,.075,.125,VETRO); });
  opa.prisma([[.10,.012],[-.02,.010]].map(([x,r])=>[[x,.72,-.02-r],[x,.76,-.02-r],[x,.76,-.02+r],[x,.72,-.02+r]]),NERO);
  /* CODA: fanali larghi che girano l'angolo, uniti da una fascia nera; targa vuota, paraurti nero in basso, una cannonata di scarico a destra */
  { const L=[[-.80,x0+.12],[-.74,x0+.01],[-.60,x0-.014],[.60,x0-.014],[.74,x0+.01],[.80,x0+.12]], fascia=(pz,l,y,h,su,c)=>pz.prisma(l.map(([z,x])=>[[x+.05,y-h,z],[x-su,y-h,z],[x-su,y+h,z],[x+.05,y+h,z]]),c); fascia(opa,L,.165,.088,0,NERO);
    due(z=>{ const l=[[.40,x0-.014],[.60,x0-.014],[.74,x0+.01],[.80,x0+.12]].map(([q,x])=>[q*z,x]); fascia(sto,l,.190,.052,.016,BIANCO); fascia(far,l,.105,.022,.016,0xff9418); }); fascia(opa,L.map(([z,x])=>[z*.90,x+.02]),-.285,.075,.012,NERO); }
  opa.scatola(x0-.020,-.075,0,.022,.11,.34,SCURO); ver.scatola(x0-.020,.265,0,.018,.018,.60,ACC);
  opa.tubi(()=>disco(opa,x0+.07,-.335,.46,.078,.30,0xc9ccd2,14)); disco(opa,x0-.083,-.335,.46,.062,.012,NERO,14); ver.scatola(x0-.045,-.30,-.42,.07,.055,.022,0xe5231b);
  return {fondo:p.fondo}; },

/* CAFFETTIERA (Opus 5.6, 23 dicembre 2026). Una moka a vapore montata su un fornello con le ruote. Si riconosce da: caldaia a otto facce, vita stretta con la ghiera, bricco che si riapre in alto (è l'abitacolo),
   beccuccio davanti, manico nero dietro, pomello sul coperchio. Fiammelle azzurre sotto la caldaia, manopole del gas al posto della mascherina, due tazzine per specchietti */
caffettiera(k){ const {ver,opa,vet,far,sto,x0,x1,C,COL,ACC,attr}=k, {guscio,disco}=attr, fA=C.L/2-.05, rA=-C.L/2-.05, xc=(fA+rA)/2+.02, ACCIAIO=0x8f949b, OTTONE=0xd9a441, GHISA=0x1d1e21;
  const g=guscio(opa,[[x1,.54,-.40,-.12],[x1-.07,.60,-.45,-.03],[fA-.50,.60,-.45,-.03],[fA-.58,.80,-.43,-.03],[rA+.60,.80,-.43,-.03],[rA+.52,.62,-.45,-.03],[x0+.07,.62,-.45,-.03],[x0,.56,-.40,-.12]],ACC,.06);
  /* otto facce allungate: anello(quota, mezza lunghezza, mezza larghezza) */
  const an=(y,a,b)=>{ const q=b*.44, d=a-(b-q); return [[a,-q],[a,q],[d,b],[-d,b],[-a,q],[-a,-q],[-d,-b],[d,-b]].map(([x,z])=>[xc+x,y,z]); };
  const A=an(-.02,.98,.66), A1=an(.05,.99,.665), B=an(.47,.72,.49), D=an(.57,.62,.44), E=an(1.07,.90,.64), G=an(1.115,.92,.655), H=an(1.225,.26,.20);
  ver.prisma([A,A1,B],COL); opa.prisma([an(.45,.745,.515),an(.565,.745,.515)],ACCIAIO); opa.prisma([an(.485,.757,.527),an(.505,.757,.527)],GHISA); ver.prisma([D,E],COL); ver.prisma([G,H],COL); opa.prisma([an(1.065,.905,.645),an(1.118,.925,.66)],ACCIAIO);
  opa.prisma([[1.21,.075],[1.27,.055],[1.31,.105],[1.38,.110],[1.42,.060]].map(([y,r])=>an(y,r,r)),NERO);
  /* pannello su una faccia: u lungo il bordo, v dal basso in alto */
  const pan=(pz,P,Q,i,u0,u1,v0,v1,su,c)=>{ const j=(i+1)%8, m=(a,b,t)=>a.map((v,w)=>v+(b[w]-v)*t), pt=(u,v)=>m(m(P[i],P[j],u),m(Q[i],Q[j],u),v), n=versore(vett(P[j].map((v,w)=>v-P[i][w]),Q[i].map((v,w)=>v-P[i][w]))), c0=pt(.5,.5), s=n[0]*(c0[0]-xc)+n[2]*c0[2]>0?1:-1;
    const f=(d)=>[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>pt(u,v).map((q,w)=>q+n[w]*s*d)); pz.prisma([f(-.02),f(su)],c); };
  pan(vet,D,E,0,.08,.92,.22,.74,.012,VETRO); for(const i of [1,7]) pan(vet,D,E,i,.10,.90,.22,.84,.012,VETRO); for(const i of [2,6]){ pan(vet,D,E,i,.05,.47,.24,.84,.012,VETRO); pan(vet,D,E,i,.53,.95,.24,.84,.012,VETRO); } for(const i of [3,5]) pan(vet,D,E,i,.14,.86,.30,.80,.012,VETRO);
  for(const i of [2,6]) pan(opa,A1,B,i,.10,.90,.12,.17,.012,ACCIAIO);
  /* BECCUCCIO: tre spicchi che si chiudono in punta */
  ver.prisma([[-.21,.01],[-.10,.22],[0,.34],[.10,.22],[.21,.01]].map(([z,a])=>[[xc+.70,.70+Math.abs(z)*.6,z],[xc+.90+a,1.10,z*(1-a)],[xc+.86,1.115,z]]),COL);
  /* MANICO */
  tuboV(opa,[[xc-.80,1.04,0],[xc-1.10,1.09,0],[xc-1.27,.98,0],[xc-1.25,.66,0],[xc-1.16,.32,0]],.075,NERO,8); opa.scatola(xc-.90,1.05,0,.16,.10,.12,ACCIAIO);
  /* VALVOLA di sicurezza d'ottone: è il naso */
  tondoX(opa,xc+.80,xc+.985,.20,0,.070,.070,OTTONE,0,6); tondoX(opa,xc+.97,xc+1.03,.20,0,.036,.036,OTTONE,0,8);
  /* FORNELLO: griglie di ghisa, corona di fiammelle, manopole */
  for(const [a,b] of [[x1-.12,fA-.10],[rA+.10,x0+.12]]){ for(const z of [-.40,-.14,.14,.40]) opa.scatola((a+b)/2,.0,z,a-b,.05,.035,GHISA); for(const x of [a,b]) opa.scatola(x,-.01,0,.035,.05,.86,GHISA); }
  { const F=an(0,1.03,.705); F.forEach((p,i)=>{ const q=F[(i+1)%8], n=i%4===2?7:3; for(let j=0;j<n;j++){ const t=(j+.5)/n, X=p[0]+(q[0]-p[0])*t, Z=p[2]+(q[2]-p[2])*t; far.prisma([[-.03,.030],[.045,.026],[.13,.004]].map(([y,r])=>[[X-r,y,Z-r],[X+r,y,Z-r],[X+r,y,Z+r],[X-r,y,Z+r]]),j%2?0x3d9bff:0x66c2ff); } }); }
  opa.scatola(x1+.004,-.245,0,.02,.16,.62,0xe9ecef); for(const z of [-.225,-.075,.075,.225]){ disco(opa,x1+.035,-.245,z,.052,.06,NERO,10); far.scatola(x1+.068,-.225,z,.010,.050,.014,0xff9418); }
  due(z=>{ disco(opa,x1+.0,-.235,z*.44,.125,.10,ACCIAIO,14); disco(far,x1+.052,-.235,z*.44,.103,.03,FARO,14); });
  /* TAZZINE al posto degli specchietti */
  due(z=>{ const X=xc+.60, Z=z*.83; tuboV(opa,[[X-.04,.74,z*.44],[X,.72,Z]],.020,ACCIAIO,6); const an2=(y,r)=>Array.from({length:10},(_,i)=>{ const t=i/5*Math.PI; return [X+Math.cos(t)*r,y,Z+Math.sin(t)*r]; }); opa.prisma([an2(.725,.105),an2(.740,.115)],0xf6f4ee); opa.prisma([an2(.74,.045),an2(.80,.075),an2(.86,.082)],0xf6f4ee); opa.prisma([an2(.858,.066),an2(.864,.066)],0x3a2114); vet.scatola(X-.084,.81,Z,.012,.07,.10,VETRO); });
  /* CODA: maniglia del forno, due fanali tondi, due sfiati di rame che salgono ai lati del manico */
  vet.scatola(x0-.004,-.27,0,.02,.13,.56,VETRO); tuboV(opa,[[x0-.05,-.165,-.32],[x0-.05,-.165,.32]],.020,ACCIAIO,6);
  due(z=>{ disco(opa,x0+.0,-.235,z*.45,.105,.09,ACCIAIO,12); disco(sto,x0-.046,-.235,z*.45,.085,.03,BIANCO,12); far.scatola(x0-.008,-.375,z*.43,.02,.030,.14,0xff9418);
    tuboV(opa,[[xc-.80,.10,z*.30],[x0+.30,.12,z*.34],[x0+.16,.30,z*.36],[x0+.12,.72,z*.36]],.050,0xb5653a,8); tuboV(opa,[[x0+.12,.72,z*.36],[x0+.115,.735,z*.36]],.040,NERO,8); });
  return {fondo:g.fondo}; },

/* TRAMEZZINO (Opus 5.6, 23 dicembre 2026). Prototipo a cuneo da salone anni settanta. Si riconosce da: una linea sola dalla punta del muso al tetto, coda alta tagliata di netto, veneziana sul motore.
   Pancarrè fuori, e lungo tutta la fiancata si vede il ripieno: insalata, prosciutto, formaggio. I fanali sono pomodorini, l'antenna è lo stuzzicadenti con l'oliva */
tramezzino(k){ const {ver,opa,vet,far,sto,x0,x1,C,COL,ACC,attr}=k, {volta,disco}=attr, fA=C.L/2-.05, rA=-C.L/2-.05, SCURO=0x24262b, VERDE=0x6cbf2e, ROSA=0xf08a94, GIALLO=0xffcf3a;
  const p=pelle(k,[
    [x1,      [.50,-.38],[.66,-.35],[.74,-.30],[.74,-.25],[.70,-.225],[.55,-.22],[.40,-.22],[.26,-.22]],
    [x1-.10,  [.56,-.44],[.76,-.38],[.86,-.28],[.86,-.20],[.81,-.17],[.62,-.165],[.42,-.175],[.26,-.175]],
    [fA+.46,  [.62,-.46],[.82,-.38],[.94,-.16],[.94,-.02],[.87,.03],[.66,.035],[.46,-.01],[.26,-.01]],
    [fA,      [.64,-.46],[.84,-.36],[.98,.02],[.97,.16],[.89,.215],[.68,.215],[.48,.14],[.26,.14]],
    [fA-.50,  [.66,-.46],[.84,-.38],[.95,-.06],[.95,.14],[.88,.25],[.70,.265],[.48,.27],[.26,.28]],
    [.0,      [.70,-.46],[.86,-.39],[.92,-.14],[.95,.12],[.90,.28],[.76,.31],[.48,.32],[.26,.32]],
    [rA+.60,  [.70,-.46],[.86,-.38],[.95,-.06],[.99,.16],[.93,.32],[.78,.345],[.48,.35],[.26,.35]],
    [rA,      [.66,-.44],[.84,-.34],[1.04,.06],[1.03,.24],[.95,.34],[.80,.36],[.48,.37],[.26,.37]],
    [x0+.04,  [.62,-.32],[.78,-.26],[.95,-.02],[.97,.26],[.92,.36],[.80,.385],[.48,.39],[.26,.39]],
    [x0,      [.60,-.30],[.76,-.24],[.92,-.01],[.94,.25],[.90,.345],[.79,.37],[.48,.375],[.26,.375]]],{aria:.045,retta:true});
  /* MUSO: lama nera, fila di luci sottili a tutta larghezza, due fari larghi sotto vetro */
  { const L=[[-.80,x1-.20],[-.66,x1+.01],[.66,x1+.01],[.80,x1-.20]]; opa.prisma(L.map(([z,x])=>[[x-.18,-.455,z],[x+.03,-.435,z],[x+.03,-.405,z],[x-.18,-.40,z]]),NERO); }
  opa.scatola(x1+.002,-.285,0,.02,.085,1.30,NERO); due(z=>{ far.scatola(x1+.012,-.278,z*.42,.02,.040,.38,FARO); far.scatola(x1+.012,-.278,z*.635,.02,.040,.030,0xff9418);
/* fari larghi e bassi sul muso: vetro scuro, bordo di sopra che scende verso il centro (sguardo cattivo), due lampade dentro */
    p.toppa(opa,[[fA+.71,.24],[fA+.69,.79],[fA+.47,.80],[fA+.57,.24]],z,.012,NERO);
    p.toppa(far,[[fA+.675,.57],[fA+.662,.745],[fA+.565,.75],[fA+.585,.57]],z,.022,FARO); p.toppa(far,[[fA+.685,.34],[fA+.680,.50],[fA+.598,.50],[fA+.615,.34]],z,.022,FARO); });
  p.toppa2(opa,fA-.16,fA-.34,.40,.012,NERO);
  /* RIPIENO: tre strati che escono dal pane lungo il fianco, in salita col cuneo. L'insalata è ondulata */
  const yR=x=>-.265+(x1-x)*.095, strato=(a,b,dy,h,su,c,onda=0)=>due(z=>{ const n=Math.max(2,Math.round((a-b)/.075)); opa.prisma(Array.from({length:n+1},(_,i)=>{ const x=a+(b-a)*i/n, y=yR(x)+dy+(i%2?onda:-onda), s=su+(i%2?onda*.8:0), l0=p.lato(x,y-h), l1=p.lato(x,y+h); return [[x,y-h,z*(l0-.04)],[x,y-h,z*(l0+s)],[x,y+h,z*(l1+s)],[x,y+h,z*(l1-.04)]]; }),c); });
  for(const [a,b] of [[x1-.12,fA+.54],[fA-.53,rA+.57],[rA-.53,x0+.015]]) if(a-b>.05){ strato(a,b,.052,.020,.022,VERDE,.010); strato(a,b,.012,.022,.012,ROSA); strato(a,b,-.030,.018,.018,GIALLO); }
  due(z=>{ opa.scatola((fA+rA)/2,-.445,z*.80,1.10,.05,.14,NERO); const X=rA+.74; opa.prisma([[X+.16,-.20],[X-.10,-.24]].map(([x,y],i)=>[[x,y,z*(p.lato(x,y)-.05)],[x,y,z*(p.lato(x,y)+.012)],[x,y+(i?.20:.10),z*(p.lato(x,y+.12)+.012)],[x,y+(i?.20:.10),z*(p.lato(x,y+.12)-.05)]]),NERO); });
  /* ABITACOLO: il parabrezza continua la linea del cofano; dietro, la veneziana scende fino alla coda */
  const v=volta(ver,[[.96,.12,.205,.74,.66],[-.10,.22,.655,.80,.53],[-.46,.24,.665,.80,.51],[-1.30,.28,.525,.80,.56],[x0+.10,.28,.415,.80,.62]],COL);
  v.sopra(vet,.90,-.05,1.16,VETRO,.016); v.fianco(.52,-.44,.17,.88); v.sopra(opa,-.55,x0+.22,1.00,NERO,.014); for(let i=0;i<6;i++){ const x=-.60-i*.185; if(x-.10>x0+.24) v.sopra(ver,x,x-.095,.98,COL,.040); }
  due(z=>{ ver.scatola(.42,.40,z*.93,.16,.085,.17,COL,.7,.8); opa.scatola(.44,.33,z*.84,.05,.06,.14,NERO); vet.scatola(.336,.40,z*.93,.012,.06,.13,VETRO); });
  /* STUZZICADENTI con l'oliva */
  { const X=-.30, T=[X-.10,.98]; tuboV(opa,[[X,.64,.30],[T[0],T[1]+.09,.30]],.010,0xe2c48d,5); const r=(y,q)=>Array.from({length:10},(_,i)=>{ const t=i/5*Math.PI; return [T[0]+.01+Math.cos(t)*q,T[1]+y,.30+Math.sin(t)*q]; }); opa.prisma([r(-.085,.022),r(-.05,.058),r(0,.070),r(.05,.058),r(.075,.026)],0x7d8f2a); opa.prisma([r(.070,.024),r(.088,.018)],0xe5231b); }
  /* CODA: il taglio. Pannello scuro, il ripieno a tutta larghezza, sei pomodorini, quattro scarichi, spoiler */
  opa.scatola(x0-.004,.11,0,.03,.37,1.60,NERO,1,1.08); opa.prisma(Array.from({length:25},(_,i)=>{ const z=-.84+i*.07, o=i%2?.014:-.008; return [[x0+.0,.275,z],[x0-.034-o,.270+o,z],[x0-.034-o,.315+o,z],[x0+.0,.318,z]]; }),VERDE); opa.scatola(x0-.014,.245,0,.045,.040,1.66,ROSA); opa.scatola(x0-.018,.205,0,.050,.034,1.66,GIALLO);
  due(z=>{ for(const q of [.70,.50,.30]){ disco(opa,x0-.022,.085,z*q,.092,.03,0x8f949b,14); disco(q===.30?far:sto,x0-.040,.085,z*q,.076,.03,q===.30?0xff9418:BIANCO,14); } });
  ver.prisma([-.92,.92].map(z=>[[x0+.20,.375,z*.98],[x0-.06,.425,z],[x0-.06,.455,z],[x0+.20,.415,z*.98]]),COL);
  opa.prisma([[x0+.34,-.45],[x0-.01,-.27]].map(([x,y])=>[[x,y-.02,-.60],[x,y+.17,-.62],[x,y+.17,.62],[x,y-.02,.60]]),SCURO); for(const z of [-.24,-.08,.08,.24]){ opa.tubi(()=>disco(opa,x0+.03,-.165,z,.062,.22,0xc9ccd2,12)); disco(opa,x0-.083,-.165,z,.048,.012,NERO,12); }
  return {fondo:p.fondo}; },

/* NDUJA (Opus 5.6, 23 dicembre 2026). Hot rod: cabina di una berlina anni trenta col tetto ribassato, telaio a vista, V8 di fuori con otto tromboncini, ruote davanti nude e strette, gommoni dietro.
   Fiamme sulle porte, un peperoncino come tappo del radiatore, e il serbatoio è lei: l'insaccato legato con lo spago */
nduja(k){ const {ver,opa,vet,far,sto,x0,x1,C,COL,ACC,raggi,attr}=k, {guscio,volta,disco}=attr, fA=C.L/2-.05, rA=-C.L/2-.05, SCURO=0x24262b, CROMO=0xd5d9de, FERRO=0x6b7077, ARANCIO=0xff7a1a, clr=C.fabbrica&&C.fabbrica.clr||.2, rm=(raggi[0]+raggi[1])/2, mF=raggi[0]-rm-.11-clr, mR=raggi[1]-rm-.11-clr, tb=(P,r,c,n=6)=>tuboV(opa,P,r,c,n);
  /* TELAIO, assale davanti a trave, puntoni, ponte dietro */
  due(z=>{ opa.prisma([[fA+.22,-.30,.25],[.40,-.34,.36],[rA+.45,-.34,.44],[rA-.05,-.18,.40],[x0+.22,-.24,.36]].map(([x,y,q])=>[[x,y-.05,z*q-.035],[x,y-.05,z*q+.035],[x,y+.05,z*q+.035],[x,y+.05,z*q-.035]]),SCURO);
    tb([[fA,mF+.02,z*.92],[.30,-.34,z*.42]],.028,CROMO); tb([[rA,mR-.05,z*.66],[-.35,-.34,z*.50]],.034,CROMO); tb([[rA+.10,mR+.02,z*.52],[rA+.22,.22,z*.50]],.050,ACC,8); disco(opa,fA+.23,-.30,z*.25,.045,.03,CROMO,10); });
  tb([[fA,mF,-.95],[fA+.02,mF-.02,-.70],[fA+.02,mF-.05,-.45],[fA+.02,mF-.05,.45],[fA+.02,mF-.02,.70],[fA,mF,.95]],.040,CROMO,8); opa.prisma([[-.62,mF+.03],[-.30,-.25],[.30,-.25],[.62,mF+.03]].map(([z,y])=>[[fA-.01,y-.02,z],[fA+.05,y-.02,z],[fA+.05,y+.03,z],[fA-.01,y+.03,z]]),FERRO);
  tb([[rA,mR,-.76],[rA,mR,.76]],.070,FERRO,8); disco(opa,rA,mR,0,.17,.26,CROMO,10); disco(opa,rA-.15,mR,0,.12,.06,FERRO,10);
  /* RADIATORE: guscio alto e stretto, listelli verticali, il peperoncino in cima */
  const sc=(x,f,s=1)=>[[-.16,-.30],[-.245,-.12],[-.27,.24],[-.20,.40],[0,.46],[.20,.40],[.27,.24],[.245,-.12],[.16,-.30]].map(([z,y])=>[x+f*(y+.3)*-.10,.08+(y-.08)*s,z*s]);
  ver.prisma([sc(fA-.16,1),sc(fA-.02,1),sc(fA+.02,1,.95)],COL); opa.prisma([sc(fA-.0,1,.86),sc(fA+.032,1,.86)],NERO); for(let i=-4;i<=4;i++){ const z=i*.046, t=.345-Math.abs(i)*.022; opa.prisma([[-.215,z],[t,z]].map(([y,q])=>{ const X=fA+.034-(y+.3)*.10; return [[X-.01,y,q-.009],[X+.012,y,q-.009],[X+.012,y,q+.009],[X-.01,y,q+.009]]; }),CROMO); }
  opa.prisma([[fA-.02,.455,.030],[fA+.05,.500,.040],[fA+.13,.505,.034],[fA+.20,.470,.020],[fA+.235,.425,.004]].map(([x,y,r])=>Array.from({length:7},(_,i)=>{ const t=i/7*2*Math.PI; return [x,y+Math.sin(t)*r,Math.cos(t)*r]; })),0xe5231b); tb([[fA-.02,.455,0],[fA-.07,.49,0],[fA-.09,.54,0]],.012,0x4c8f2a,5);
  /* FARI su una barra */
  tb([[fA-.10,-.02,-.46],[fA-.10,-.02,.46]],.020,CROMO); due(z=>{ disco(opa,fA-.06,.08,z*.46,.125,.13,CROMO,14,.06); disco(opa,fA+.012,.08,z*.46,.132,.03,CROMO,14); disco(far,fA+.030,.08,z*.46,.112,.02,FARO,14); });
  /* MOTORE: basamento, due teste inclinate coi coperchi, otto tromboncini, otto scarichi che escono di lato e guardano in su */
  { const a=fA-.24, b=.50, m=(a+b)/2, l=a-b; opa.scatola(m,-.17,0,l,.34,.36,FERRO); opa.scatola(m,.04,0,l*.94,.12,.30,SCURO); opa.scatola(m,.13,0,l*.82,.09,.24,CROMO); disco(opa,a+.05,-.08,0,.11,.05,CROMO,14); disco(opa,a+.05,.13,0,.07,.05,CROMO,12); disco(opa,a+.075,.02,0,.17,.012,FERRO,4);
    due(z=>{ const T=(x,c,d,h0,h1)=>[[x,h0,z*c],[x,h0+.07,z*(c+d)],[x,h1+.07,z*(c+d-.09)],[x,h1,z*(c-.09)]]; opa.prisma([a-.02,b+.02].map(x=>T(x,.22,.14,-.06,.10)),FERRO); ver.prisma([a-.04,b+.04].map(x=>T(x,.165,.10,.085,.15)),COL); for(let i=0;i<4;i++) { const x=a-.10-i*(l-.20)/3;
      const q=(y,r)=>Array.from({length:8},(_,j)=>{ const t=j/4*Math.PI; return [x+Math.cos(t)*r,y,z*(.075+(y-.17)*.12)+Math.sin(t)*r]; }); opa.prisma([q(.17,.040),q(.38,.040),q(.43,.055),q(.47,.074)],CROMO); opa.prisma([q(.468,.058),q(.474,.058)],NERO);
      opa.tubi(()=>tb([[x,-.02,z*.30],[x-.02,-.10,z*.46],[x-.10,-.08,z*.58],[x-.24,.10,z*.66]],.036,CROMO,8)); tb([[x-.24,.10,z*.66],[x-.246,.108,z*.664]],.027,NERO,8); } }); }
  /* CABINA: scatola dritta, tetto basso, vetri a feritoia */
  const Z=[[.46,.40],[.18,.55],[-.10,.60],[rA+.44,.62],[rA+.34,.60]], c=guscio(ver,[[.46,.40,-.32,.32],[.18,.55,-.34,.37],[-.10,.60,-.34,.39],[rA+.44,.62,-.34,.40],[rA+.34,.60,-.33,.40]],COL,.10);
  const v=volta(ver,[[.17,.33,.38,.53,.49],[.02,.34,.665,.55,.475],[-.08,.35,.735,.56,.465],[-.42,.35,.755,.57,.465],[rA+.56,.35,.735,.57,.47],[rA+.42,.35,.655,.57,.48],[rA+.33,.33,.41,.56,.50]],COL);
  v.sopra(vet,.14,.035,.88,VETRO,.014); v.fianco(-.10,-.46,.20,.84); v.fianco(-.52,rA+.60,.22,.82); v.sopra(vet,rA+.405,rA+.35,.52,VETRO,.014); v.sopra(opa,-.10,rA+.62,.80,NERO,.014);
  /* CODA: cofanetto che scende tra le ruote, due fanali tondi, targa niente */
  const cd=guscio(ver,[[rA+.36,.60,-.33,.38],[rA+.02,.56,-.24,.35],[rA-.32,.47,-.14,.20],[rA-.44,.38,-.06,.08]],COL,.14); due(z=>{ disco(opa,rA-.42,.15,z*.29,.080,.16,CROMO,12); disco(sto,rA-.508,.15,z*.29,.064,.02,BIANCO,12); });
  cd.nastro(ver,rA+.30,rA-.40,0,.05,ACC,.014);
  /* FIAMME: lingue che partono dal parafiamma e muoiono sulla porta; sotto arancioni, sopra gialle */
  const zc=x=>{ for(let i=0;i+1<Z.length;i++) if(x<=Z[i][0]&&x>=Z[i+1][0]){ const t=(Z[i][0]-x)/(Z[i][0]-Z[i+1][0]); return Z[i][1]+(Z[i+1][1]-Z[i][1])*t; } return .60; };
  const lingua=(y0,h,fine,sale,su,col)=>due(z=>{ const xs=[]; for(let i=0;i<=16;i++) xs.push(.45+(fine-.45)*i/16); for(const q of [.18,-.10]) if(q>fine) xs.push(q); xs.sort((a,b)=>b-a); opa.prisma(xs.map(x=>{ const t=(.45-x)/(.45-fine), y=y0+sale*t+Math.sin(t*5)*.022, w=Math.max(.002,h*(1-t)*(1+.35*Math.sin(t*4))), l=zc(x); return [[x,y-w,z*(l-.02)],[x,y-w,z*(l+su)],[x,y+w,z*(l+su)],[x,y+w,z*(l-.02)]]; }),col); });
  for(const [y,h,f,s] of [[.110,.062,-.62,.02],[.0,.060,-.88,.03],[-.105,.058,-.50,-.01]]){ lingua(y,h,f,s,.010,ARANCIO); lingua(y,h*.55,f*.72,s*.8,.017,0xffd23f); }
  /* 'NDUJA: il serbatoio, di traverso dietro, legato con lo spago */
  { const X=x0+.20, Y=-.19, giro=(q,r)=>Array.from({length:12},(_,i)=>{ const t=i/6*Math.PI; return [X+Math.cos(t)*r,Y+Math.sin(t)*r,q]; }); opa.prisma([[-.50,.030],[-.45,.085],[-.34,.135],[-.17,.150],[0,.142],[.17,.150],[.34,.135],[.45,.085],[.50,.030]].map(([q,r])=>giro(q,r)),0xa8291c);
    for(const [q,r] of [[-.36,.140],[-.18,.158],[0,.151],[.18,.158],[.36,.140]]) opa.prisma([giro(q-.012,r),giro(q+.012,r)],0xf0e2c0); due(z=>tb([[X,Y,z*.49],[X,Y+.02,z*.57]],.022,0xf0e2c0)); tb([[X,Y+.152,-.44],[X,Y+.162,0],[X,Y+.152,.44]],.010,0xf0e2c0,5); due(z=>tb([[rA-.12,-.20,z*.38],[X,Y-.13,z*.26]],.024,CROMO)); }
  return {fondo:[...c.fondo,...cd.fondo]}; },

/* CINGHIALE (Opus 5.6, 23 dicembre 2026). Pickup americano da deserto portato all'assurdo. Si riconosce da: mascherina nera gigante con tre lucine arancioni, due zanne al posto dei ganci da traino,
   parafanghi neri squadrati, compressore che buca il cofano, scarichi in piedi dietro la cabina, cassone vero con le ruote di scorta e il roll-bar.
   Il cassone è scavato come l'abitacolo della Bisciola: tra b0 e b1 il centro della pelle scende fino al pianale. Le ruote stanno molto sotto la scocca: i bracci lunghi e gli ammortizzatori si vedono apposta */
cinghiale(k){ const {ver,opa,vet,far,sto,x0,x1,C,COL,ACC,attr}=k, {volta,disco}=attr, fA=C.L/2-.05, rA=-C.L/2-.05, SCURO=0x24262b, FERRO=0x5a5f66, AVORIO=0xf0e6c8, CROMO=0xb4bac2, b0=-.70, b1=x0+.13, PIANO=.26;
  const p=pelle(k,[
    [x1,      [.62,-.12],[.74,-.08],[.86,.00],[.87,.22],[.84,.50],[.72,.575],[.48,.585],[.28,.59]],
    [x1-.09,  [.64,-.20],[.82,-.16],[.95,-.04],[.96,.24],[.92,.56],[.77,.645],[.48,.66],[.28,.665]],
    [fA+.45,  [.66,-.26],[.86,-.22],[1.02,.06],[1.02,.32],[.95,.60],[.78,.695],[.48,.69],[.28,.695]],
    [fA,      [.66,-.28],[.86,-.24],[1.06,.12],[1.06,.36],[.97,.615],[.78,.71],[.48,.705],[.28,.71]],
    [fA-.62,  [.68,-.30],[.88,-.26],[1.00,.02],[1.00,.32],[.95,.615],[.79,.715],[.48,.72],[.28,.725]],
    [.80,     [.70,-.30],[.90,-.26],[.94,-.12],[.96,.28],[.935,.60],[.80,.715],[.48,.73],[.28,.735]],
    [-.66,    [.70,-.30],[.90,-.26],[.94,-.12],[.96,.28],[.935,.62],[.86,.715],[.48,.73],[.28,.735]],
    [rA+.62,  [.70,-.30],[.90,-.26],[1.00,.02],[1.00,.32],[.95,.64],[.87,.735],[.48,.74],[.28,.74]],
    [rA,      [.68,-.28],[.88,-.24],[1.07,.12],[1.07,.38],[.97,.65],[.87,.745],[.48,.75],[.28,.75]],
    [rA-.62,  [.68,-.24],[.86,-.20],[1.00,.02],[1.00,.32],[.95,.65],[.87,.745],[.48,.75],[.28,.75]],
    [x0+.05,  [.68,-.14],[.84,-.10],[.95,.00],[.96,.30],[.93,.64],[.86,.735],[.48,.74],[.28,.74]],
    [x0,      [.66,-.12],[.82,-.08],[.92,.00],[.93,.30],[.90,.62],[.84,.71],[.48,.715],[.28,.715]]],{aria:.05,retta:true,buco:[b0,b1,PIANO,.05],sotto:.55});
  const tb=(P,r,c,n=6)=>tuboV(opa,P,r,c,n);
  /* MASCHERINA: un muro nero, tre barre, una fascia a tutta larghezza e tre lucine arancioni in fila; fari a C */
  opa.scatola(x1+.02,.30,0,.09,.46,1.62,NERO,.9,.95); for(const y of [.17,.43]) opa.scatola(x1+.070,y,0,.03,.030,1.10,FERRO); ver.scatola(x1+.075,.30,0,.04,.085,1.12,COL);
  for(let i=-3;i<=3;i++) opa.scatola(x1+.068,.30,i*.155,.018,.36,.022,FERRO); for(const z of [-.13,0,.13]) far.scatola(x1+.080,.475,z,.03,.030,.085,0xff9418);
  due(z=>{ far.scatola(x1+.062,.465,z*.70,.05,.050,.25,FARO); far.scatola(x1+.062,.145,z*.70,.05,.050,.25,FARO); far.scatola(x1+.040,.305,z*.835,.08,.37,.050,FARO); disco(far,x1+.060,.305,z*.665,.085,.05,FARO,12); });
  /* PARAURTI d'acciaio alto e corto, slitta sotto, verricello e LE ZANNE */
  { const L=[[-.98,x1-.22],[-.78,x1+.10],[-.46,x1+.19],[.46,x1+.19],[.78,x1+.10],[.98,x1-.22]]; opa.prisma(L.map(([z,x])=>[[x-.18,-.17,z*.92],[x-.05,-.20,z*.92],[x,-.10,z],[x,.045,z],[x-.18,.065,z]]),SCURO); }
  opa.prisma([[x1+.12,-.17],[x1-.10,-.34],[x1-.42,-.36]].map(([x,y])=>[[x,y,-.44],[x,y+.03,-.46],[x,y+.03,.46],[x,y,.44]]),CROMO);
  tuboV(opa,[[x1+.215,-.03,-.20],[x1+.215,-.03,.20]],.055,FERRO,8); due(z=>opa.scatola(x1+.20,-.03,z*.23,.12,.14,.04,NERO));
  due(z=>{ const Z=[[x1+.14,-.06,.40,.075],[x1+.31,-.05,.47,.066],[x1+.41,.05,.53,.050],[x1+.43,.18,.55,.030],[x1+.405,.275,.545,.006]]; ver.prisma(Z.map(([x,y,q,r],i)=>Array.from({length:8},(_,j)=>{ const t=(j+.5)/8*2*Math.PI, a=[.1,.45,1.0,1.4,1.7][i], u=Math.cos(t)*r, w=Math.sin(t)*r; return [x-Math.sin(a)*u,y+Math.cos(a)*u,z*q+w]; })),AVORIO); disco(opa,x1+.185,-.055,z*.415,.088,.05,CROMO,10);
    disco(far,x1+.140,-.03,z*.68,.070,.07,0xffd23f,10); });
  /* COFANO: gobba nera, prese, e il COMPRESSORE che esce: cassa a nervature, cinghia davanti, imbuto con tre farfalle rosse */
  p.nastro(ver,x1-.12,.92,0,.40,ACC,.022); due(z=>{ p.toppa(opa,[[1.98,.46],[1.96,.66],[1.60,.70],[1.66,.46]],z,.030,NERO); for(let i=0;i<3;i++) p.toppa(ver,[[1.93-i*.10,.47],[1.92-i*.10,.665],[1.885-i*.10,.67],[1.895-i*.10,.47]],z,.045,COL); });
  opa.scatola(1.50,.775,0,.66,.13,.46,SCURO); opa.scatola(1.50,.895,0,.60,.14,.38,CROMO,1,.86); for(let i=0;i<6;i++) opa.scatola(1.27+i*.092,.905,0,.022,.15,.41,FERRO,1,.86);
  opa.prisma([[1.20,.40,.955,1.06],[1.60,.44,.955,1.16],[1.80,.50,.955,1.20]].map(([x,w,a,b])=>[[x,a,-w/2],[x,b,-w/2+.03],[x,b,w/2-.03],[x,a,w/2]]),SCURO); opa.scatola(1.803,1.078,0,.012,.205,.43,NERO); for(const z of [-.14,0,.14]) disco(ver,1.812,1.075,z,.062,.014,0xe5231b,12);
  disco(opa,1.865,.87,0,.115,.05,CROMO,14); disco(opa,1.865,.70,0,.075,.05,CROMO,12); opa.scatola(1.865,.785,.092,.045,.20,.018,NERO); opa.scatola(1.865,.785,-.092,.045,.20,.018,NERO);
  /* CABINA: parabrezza dritto, tetto piatto con la barra di fari da rally */
  const v=volta(ver,[[.86,.66,.735,.85,.79],[.36,.68,1.20,.87,.70],[.22,.68,1.265,.87,.685],[-.44,.68,1.265,.87,.685],[-.58,.68,1.19,.87,.70],[-.66,.68,.80,.87,.79]],COL);
  v.sopra(vet,.83,.38,1.10,VETRO,.018); v.fianco(.52,.02,.15,.88); v.fianco(-.05,-.46,.15,.88); v.sopra(vet,-.592,-.655,.85,VETRO,.016); v.sopra(opa,.20,-.42,1.02,NERO,.018);
  opa.scatola(.20,1.325,0,.10,.05,1.24,SCURO); for(const [i,z] of [-.50,-.30,-.10,.10,.30,.50].entries()){ disco(opa,.225,1.395,z,.092,.10,NERO,12); disco(far,.285,1.395,z,.078,.02,i===0||i===5?0xffb02a:FARO,12); }
  due(z=>{ ver.scatola(.62,.86,z*1.06,.15,.22,.22,ACC,.85,.9); opa.scatola(.64,.80,z*.94,.05,.05,.16,NERO); vet.scatola(.540,.86,z*1.06,.012,.18,.18,VETRO); });
  /* FIANCO: tre graffi neri, pedana a tubo */
  due(z=>{ for(let i=0;i<3;i++){ const X=.62-i*.17; opa.prisma([[X,.56,.004],[X-.13,.30,.030],[X-.30,.00,.004]].map(([x,y,l])=>{ const w=p.lato(x,y); return [[x-l,y,z*(w-.02)],[x-l,y,z*(w+.012)],[x+l,y,z*(w+.012)],[x+l,y,z*(w-.02)]]; }),NERO); }
    tb([[.78,-.34,z*.98],[.60,-.40,z*1.07],[-.60,-.40,z*1.07],[-.78,-.34,z*.98]],.055,SCURO,8); for(const x of [.45,-.45]) tb([[x,-.28,z*.66],[x,-.40,z*1.05]],.030,FERRO); opa.scatola(-.45,.42,z*(p.lato(-.45,.42)+.012),.18,.040,.030,NERO); });
  /* CASSONE: roll-bar, due ruote di scorta in piedi, scarichi verticali tagliati di sbieco */
  opa.scatola((b0+b1)/2,PIANO+.012,0,b0-b1-.10,.02,1.30,0x33363b); for(let i=-3;i<=3;i++) opa.scatola((b0+b1)/2,PIANO+.028,i*.17,b0-b1-.12,.016,.035,SCURO);
  tb([[-.86,.30,-.70],[-.86,1.12,-.64],[-.86,1.30,-.50],[-.86,1.30,.50],[-.86,1.12,.64],[-.86,.30,.70]],.050,NERO,8); due(z=>tb([[-.86,1.16,z*.62],[-1.50,.98,z*.66],[-2.30,.72,z*.72]],.042,NERO,8)); tb([[-1.50,.98,-.66],[-1.50,.98,.66]],.036,NERO,8);
  for(const [x,s] of [[-1.17,1],[-1.62,.94]]){ const y=PIANO+.03+.52*s; disco(opa,x,y,0,.52*s,.26,NERO,18,.52*s); disco(opa,x,y,0,.46*s,.32,0x1d1e21,18,.46*s); for(const d of [-1,1]){ disco(opa,x+d*.150,y,0,.25*s,.05,0x3a3d42,12); disco(ver,x+d*.170,y,0,.095*s,.05,COL,8); } }
  due(z=>{ const zt=z*.74, x=-.775; opa.tubi(()=>tb([[x,.20,zt],[x,1.42,zt]],.070,CROMO,10)); tb([[x,.55,zt],[x,1.12,zt]],.090,SCURO,10); opa.tubi(()=>opa.prisma([[0,.070],[1,.074]].map(([h,r])=>Array.from({length:10},(_,i)=>{ const t=(i+.5)/10*2*Math.PI; return [x+Math.cos(t)*r-h*.03,1.41+h*(.13-Math.cos(t)*.10),zt+Math.sin(t)*r]; })),CROMO)); opa.prisma([[0,.056],[1,.056]].map(([h,r])=>Array.from({length:10},(_,i)=>{ const t=(i+.5)/10*2*Math.PI; return [x+Math.cos(t)*r-.03,1.538+h*.008-Math.cos(t)*.085,zt+Math.sin(t)*r]; })),NERO); });
  /* CODA: sponda con la fascia nera, fanali alti, paraurti d'acciaio e gancio */
  opa.scatola(x0-.012,.36,0,.03,.26,1.24,NERO); ver.scatola(x0-.024,.36,0,.03,.065,1.10,COL); sto.scatola(x0+.03,.735,0,.05,.028,.62,BIANCO);
  due(z=>{ opa.scatola(x0+.005,.36,z*.795,.05,.52,.235,NERO); sto.scatola(x0-.014,.46,z*.795,.05,.26,.185,BIANCO); far.scatola(x0-.014,.27,z*.795,.05,.07,.185,0xff9418); far.scatola(x0-.014,.17,z*.795,.05,.07,.185,0xe9ecef); });
  { const L=[[-.98,x0+.20],[-.84,x0-.07],[-.40,x0-.12],[.40,x0-.12],[.84,x0-.07],[.98,x0+.20]]; opa.prisma(L.map(([z,x])=>[[x+.14,-.18,z*.94],[x+.03,-.18,z*.94],[x,-.10,z],[x,.03,z],[x+.14,.05,z]]),SCURO); } opa.scatola(x0-.17,-.10,0,.16,.05,.09,FERRO); tuboV(opa,[[x0-.22,-.08,0],[x0-.22,.01,0]],.040,CROMO,8);
  due(z=>ver.scatola(x0-.10,-.06,z*.62,.10,.075,.03,0xe5231b));
  /* SOSPENSIONI a vista: bracci lunghi che scendono al mozzo e due ammortizzatori per ruota col serbatoio. Sono attaccati alla scocca, la punta sparisce dietro la gomma */
  { const m=-(.11+(C.fabbrica&&C.fabbrica.clr||.40)); due(z=>{ for(const d of [.24,-.24]) tb([[fA+d,-.27,z*.34],[fA,m-.04,z*.93]],.036,COL_BRACCI,6); tb([[fA+.03,-.22,z*.46],[fA,m+.08,z*.93]],.030,FERRO,6); tb([[rA+.95,-.30,z*.50],[rA,m-.05,z*.80]],.045,COL_BRACCI,6);
      for(const [a,q] of [[fA,.86],[rA,.72]]) for(const d of [.13,-.13]){ tb([[a+d*.6,m+.02,z*q],[a+d,.02,z*(q-.18)]],.036,CROMO,8); tb([[a+d*.85,m+.24,z*(q-.08)],[a+d,.10,z*(q-.20)]],.058,0x2f7de0,8); } });
    tb([[rA,m,-.93],[rA,m,.93]],.075,FERRO,8); disco(opa,rA,m,.06,.17,.26,SCURO,10); disco(opa,rA-.15,m,.06,.12,.06,FERRO,10); tb([[rA+.16,m+.02,.06],[.10,-.30,.06]],.040,CROMO,8); }
  return {fondo:p.fondo}; },
/* BISCIOLA (Opus 5.6, 23 dicembre 2026). Roadster americana col motore enorme, metà anni sessanta. Si riconosce da: niente tetto, bocca ovale, fianchi che si gonfiano sulle ruote
   e si stringono sulla porta, scarichi cromati sotto le porte, coda tonda, due strisce larghe quasi attaccate.
   La scocca è una PELLE sola di sagome [z, y], otto punti per lato: fondo, soglia, fianco basso, fianco alto, spalla, cresta, valle, bordo del pannello centrale (piatto, ci si posano le strisce).
   Tra una sagoma e l'altra si passa con una curva, non con una retta: su quest'auto non c'è uno spigolo.
   L'ABITACOLO È SCAVATO: tra c0 e c1 gli ultimi due punti scendono fino al pavimento, e quelle facce vanno nel pezzo opaco. Dentro ci sono sedili, volante e pilota: è la prima auto scoperta del gioco */
bisciola(k){ const {ver,opa,vet,far,sto,x0,x1,C,COL,ACC,raggi}=k, fA=C.L/2-.05, rA=-C.L/2-.05, CROMO=0xaab0b8, PELLE=0x221c19, c0=-.07, c1=-.88, FONDO=-.17;
  const BASE=[
    [x1,      [.36,-.36],[.44,-.32],[.50,-.22],[.50,-.10],[.46,-.02],[.40,.02],[.34,.035],[.28,.04]],
    [x1-.05,  [.46,-.40],[.57,-.35],[.65,-.20],[.65,-.05],[.59,.045],[.50,.07],[.40,.075],[.28,.08]],
    [x1-.16,  [.56,-.42],[.71,-.36],[.81,-.16],[.81,.02],[.74,.125],[.62,.15],[.44,.13],[.28,.14]],
    [x1-.32,  [.62,-.42],[.79,-.34],[.92,-.02],[.92,.13],[.83,.235],[.68,.255],[.47,.195],[.28,.205]],
    [fA+.15,  [.64,-.42],[.84,-.33],[1.00,.18],[.97,.28],[.87,.35],[.70,.365],[.48,.275],[.28,.285]],
    [fA-.15,  [.64,-.42],[.84,-.33],[1.00,.18],[.97,.28],[.87,.355],[.70,.375],[.48,.315],[.28,.33]],
    [fA-.62,  [.66,-.42],[.80,-.36],[.84,-.12],[.85,.10],[.80,.245],[.68,.31],[.48,.345],[.28,.37]],
    [.05,     [.66,-.42],[.76,-.36],[.78,-.15],[.79,.05],[.75,.17],[.65,.235],[.48,.33],[.28,.365]],
    [-.40,    [.66,-.42],[.76,-.36],[.77,-.15],[.79,.03],[.74,.125],[.62,.155],[.48,.25],[.28,.30]],
    [-.80,    [.66,-.42],[.82,-.35],[.90,-.05],[.91,.16],[.82,.28],[.63,.31],[.46,.33],[.28,.34]],
    [rA+.05,  [.66,-.42],[.86,-.32],[1.03,.18],[1.01,.29],[.90,.375],[.70,.405],[.48,.385],[.28,.385]],
    [rA-.22,  [.64,-.41],[.86,-.30],[1.02,.16],[1.00,.28],[.89,.37],[.69,.40],[.48,.38],[.28,.38]],
    [rA-.50,  [.62,-.39],[.82,-.29],[.95,-.01],[.94,.19],[.83,.31],[.65,.345],[.46,.335],[.28,.34]],
    [x0+.20,  [.57,-.36],[.73,-.27],[.84,-.07],[.83,.13],[.74,.235],[.59,.27],[.44,.27],[.28,.275]],
    [x0+.06,  [.49,-.31],[.61,-.24],[.70,-.09],[.69,.06],[.61,.15],[.50,.18],[.40,.19],[.28,.195]],
    [x0,      [.40,-.26],[.49,-.20],[.56,-.09],[.55,.01],[.49,.075],[.42,.10],[.35,.105],[.28,.11]]];
  /* curva tra le sagome (Hermite, con la pendenza limitata perché non faccia gobbe tra due punti) */
  const N=BASE.length, val=(j,i,w)=>BASE[j][i+1][w], pend=(j,i,w)=>{ if(!j||j===N-1) return 0; const a=(val(j,i,w)-val(j-1,i,w))/(BASE[j][0]-BASE[j-1][0]), b=(val(j+1,i,w)-val(j,i,w))/(BASE[j+1][0]-BASE[j][0]); return a*b<=0?0:2*a*b/(a+b); };
  const in_=x=>{ x=Math.max(x0,Math.min(x1,x)); let j=0; while(j<N-2&&x<BASE[j+1][0]) j++; const h=BASE[j+1][0]-BASE[j][0], t=(x-BASE[j][0])/h, t2=t*t, t3=t2*t;
    return Array.from({length:8},(_,i)=>[0,1].map(w=>{ const estr=j===0||j===N-2; const a=val(j,i,w), b=val(j+1,i,w); return estr?a+(b-a)*t:a*(2*t3-3*t2+1)+pend(j,i,w)*h*(t3-2*t2+t)+b*(3*t2-2*t3)+pend(j+1,i,w)*h*(t3-t2); })); };
  /* VANO RUOTA, come la Capitone: dentro il cerchio della ruota la lamiera bassa rientra e quella della spalla segue la gomma, qualunque sia la misura scelta col cursore */
  const mozzo=-(.11+(C.fabbrica&&C.fabbrica.clr||.18)), LIM=raggi.map((R,i)=>Math.min(Math.max(.60,R+.09),i?rA-x0-.16:x1-fA-.12)), vano=x=>[fA,rA].findIndex((a,i)=>Math.abs(x-a)<LIM[i]), S=[], buco=[];
  { const xs=BASE.map(b=>b[0]).filter(x=>vano(x)<0); for(let x=x1-.24;x>x0+.1;x-=.13) if(vano(x)<0) xs.push(x);
    [fA,rA].forEach((a,i)=>{ for(const s of [1,-1]) xs.push(a+s*(LIM[i]+.004),a+s*(LIM[i]-.004)); for(const q of [-.92,-.75,-.5,-.25,0,.25,.5,.75,.92]) xs.push(a+q*(raggi[i]+.05)); });
    xs.push(c0+.004,c0,c1,c1-.004); const L=[...new Set(xs)].sort((a,b)=>b-a).filter((x,i,v)=>!i||v[i-1]-x>.0035);
    for(const x of L){ const P=in_(x), i=vano(x), dentro=x<=c0+1e-6&&x>=c1-1e-6;
      if(i>=0){ const R=raggi[i]+.05, d=x-(i?rA:fA), ya=mozzo+Math.sqrt(Math.max(0,R*R-d*d)); P[0]=[.58,-.42]; P[1]=[.62,Math.max(ya,-.32)]; for(const [q,su] of [[2,0],[3,.03],[4,.065],[5,.085]]) P[q]=[P[q][0],Math.max(P[q][1],ya+su)]; }
      if(dentro){ P[6]=[P[5][0]-.07,FONDO]; P[7]=[.28,FONDO]; } S.push([x,...P]); buco.push(dentro); } }
  const cr=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]], un=v=>{ const n=Math.hypot(...v)||1; return v.map(q=>q/n); };
  { const G=S.map(([x,...p])=>[...p.map(([z,y])=>[x,y,-z]),...p.slice().reverse().map(([z,y])=>[x,y,z])]), n=16, c=k.tinta(COL), cp=k.tinta(PELLE);
    for(let j=0;j+1<G.length;j++) for(let i=0;i<n;i++){ const q=(i+1)%n, A=G[j][i],B=G[j][q],D=G[j+1][q],E=G[j+1][i], dy=(B[1]-A[1]+D[1]-E[1])/2, dz=(B[2]-A[2]+D[2]-E[2])/2, m=[0,1,2].map(v=>(A[v]+B[v]+D[v]+E[v])/4), sotto=[m[0],m[1]-dz*5,m[2]+dy*5];
      const int=(buco[j]||buco[j+1])&&i>=5&&i<=9, pz=int?opa:ver, col=int?cp:c;
      /* ogni faccia a quattro punti è un po' storta: tra le due diagonali tengo quella che piega meno, se no i parafanghi si riempiono di chiazze chiare */
      const no=(a,b,d)=>un(cr(b.map((v,w)=>v-a[w]),d.map((v,w)=>v-a[w]))), dot=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2];
      if(dot(no(A,B,D),no(A,D,E))>=dot(no(A,B,E),no(B,D,E))){ pz.tri(A,B,D,sotto,col); pz.tri(A,D,E,sotto,col); } else { pz.tri(A,B,E,sotto,col); pz.tri(B,D,E,sotto,col); } }
    for(const [g,d] of [[G[0],-1],[G[G.length-1],1]]){ const m=[0,1,2].map(v=>g.reduce((a,p)=>a+p[v]/n,0)); g.forEach((p,i)=>ver.tri(m,p,g[(i+1)%n],[m[0]+d,m[1],m[2]],c)); } }
  const alt=(x,i=7)=>{ for(let j=0;j+1<S.length;j++){ const a=S[j],b=S[j+1]; if(x<=a[0]&&x>=b[0]) return a[i+1][1]+(b[i+1][1]-a[i+1][1])*(a[0]-x)/(a[0]-b[0]); } return (x>x1?S[0]:S[S.length-1])[i+1][1]; };
  /* larghezza della pelle sul fianco, a quella x e quella quota */
  const lato=(x,y)=>{ const P=in_(x); for(let i=1;i<5;i++) if(y>=P[i][1]&&y<=P[i+1][1]) return P[i][0]+(P[i+1][0]-P[i][0])*(y-P[i][1])/(P[i+1][1]-P[i][1]); return P[3][0]; };
  const nastro=(da,a,z,l,c,su=.012,alza=()=>0)=>ver.prisma([da,...S.map(s=>s[0]).filter(x=>x<da-.01&&x>a+.01),a].map(x=>{ const y=alt(x)+alza(x); return [[x,y-.03,z-l],[x,y+su,z-l],[x,y+su,z+l],[x,y-.03,z+l]]; }),c);
  const tubo=(pz,P,r,col,n=6)=>pz.prisma(P.map((p,i)=>{ const a=P[Math.max(0,i-1)], b=P[Math.min(P.length-1,i+1)], D=un(b.map((v,q)=>v-a[q])), s=un(cr(D,Math.abs(D[1])<.9?[0,1,0]:[1,0,0])), u=cr(s,D); return Array.from({length:n},(_,j)=>{ const t=(j+.5)/n*2*Math.PI, c=Math.cos(t)*r, q=Math.sin(t)*r; return p.map((v,w)=>v+c*s[w]+q*u[w]); }); }),col);
  /* tondo rivolto avanti o indietro, inclinato: pend = quanto la faccia guarda in su */
  const tondo=(pz,xa,xb,y,z,a,b,c,pd=0,n=14)=>pz.prisma([xa,xb].map(X=>Array.from({length:n},(_,i)=>{ const t=(i+.5)/n*2*Math.PI, h=Math.sin(t)*b; return [X-h*pd,y+h,z+Math.cos(t)*a]; })),c);

  /* MUSO: la bocca ovale col bordo cromato, la griglia in fondo e i due paletti; sotto, la presa dell'olio */
  tondo(ver,x1-.05,x1+.030,-.165,0,.435,.150,COL,.10,20); tondo(opa,x1-.02,x1+.036,-.165,0,.395,.118,NERO,.10,20);
  for(const y of [-.215,-.165,-.115]) opa.scatola(x1+.036-(y+.165)*.10,y,0,.012,.010,.66,0x5a5f66);
  opa.scatola(x1-.02,-.352,0,.10,.05,.46,NERO);
  due(z=>{ tubo(opa,[[x1+.045,-.34,z*.30],[x1+.085,-.25,z*.30],[x1+.055,-.07,z*.30]],.020,CROMO); });
  /* fari tondi in cima ai parafanghi, frecce arancio sotto */
  due(z=>{ tondo(ver,x1-.28,x1-.075,.070,z*.665,.142,.142,COL,.22); tondo(opa,x1-.10,x1-.055,.070,z*.665,.134,.134,CROMO,.22); tondo(far,x1-.07,x1-.040,.070,z*.665,.110,.110,FARO,.22); tondo(far,x1-.20,x1-.055,-.155,z*.60,.045,.045,0xff9418,.1,10); });
  /* STRISCE: due, larghe, con un dito di blu in mezzo */
  const ZS=.148, LS=.118, B0=.86, B1=.36, bugna=x=>x<B0&&x>B1?Math.min(1,(B0-x)/.05)*Math.min(1,(x-B1)/.42)*.075:0;
  /* presa d'aria del cofano: aperta davanti, si spegne verso il parabrezza */
  ver.prisma([B0,B0-.05,.62,B1].map(x=>[[x,alt(x)-.02,-.29],[x,alt(x)+bugna(x)+.002,-.26],[x,alt(x)+bugna(x)+.002,.26],[x,alt(x)-.02,.29]]),COL); opa.scatola(B0-.048,alt(B0)+.042,0,.05,.046,.44,NERO);
  due(z=>{ nastro(x1-.004,B0-.055,z*ZS,LS,ACC); ver.prisma([B0-.055,.62,B1].map(x=>{ const y=alt(x)+bugna(x); return [[x,y-.02,z*ZS-(z<0?.112:LS)],[x,y+.014,z*ZS-(z<0?.112:LS)],[x,y+.014,z*ZS+(z>0?.112:LS)],[x,y-.02,z*ZS+(z>0?.112:LS)]]; }),ACC); nastro(B1,c0+.10,z*ZS,LS,ACC);
    nastro(c1-.03,x0+.004,z*ZS,LS,ACC); ver.scatola(x0-.004,-.075,z*ZS,.016,.37,LS*2,ACC); ver.scatola(x1+.012,-.330,z*ZS,.05,.022,LS*2,ACC); ver.scatola(x1+.006,.012,z*ZS,.02,.05,LS*2,ACC); });

  /* FIANCHI: griglia dietro la ruota davanti e scarichi: quattro tubi che escono, si uniscono e corrono sotto la porta */
  due(z=>{ const xa=fA-LIM[0]-.035; { const q=(x,y,su)=>[x,y,z*(lato(x,y)+su)], F=(pz,a,b,y0_,y1_,su,c)=>{ const Q=[q(a,y0_,su),q(b-.03,y0_,su),q(b,y1_,su),q(a+.03,y1_,su)], d=[(a+b)/2,(y0_+y1_)/2,0]; pz.tri(Q[0],Q[1],Q[2],d,k.tinta(c)); pz.tri(Q[0],Q[2],Q[3],d,k.tinta(c)); };
      F(opa,xa,xa-.25,-.03,.115,.010,NERO); for(let i=1;i<4;i++) F(ver,xa-i*.063+.012,xa-i*.063-.012,-.03,.115,.020,COL); }
    const zt=.875, yt=-.375, xf=Math.max(-.60,rA+raggi[1]+.07), /* il terminale si ferma prima della gomma dietro, a ogni misura */ tb=[[xa-.10,yt,z*zt],[-.10,yt,z*zt],[xf+.12,yt-.004,z*zt],[xf,yt-.015,z*(zt+.07)]];
    opa.tubi(()=>{ tubo(opa,tb.slice(0,2),.050,CROMO,8); tubo(opa,[[.18,yt,z*zt],[xf+.18,yt,z*zt]],.068,CROMO,8); tubo(opa,tb.slice(1),.046,CROMO,8); }); opa.foro(tb[3],tb[3].map((v,i)=>v-tb[2][i]),.034);
    for(let i=0;i<4;i++) opa.tubi(()=>tubo(opa,[[xa-.01-i*.055,-.17,z*.76],[xa-.03-i*.06,-.20,z*(.86+.004*i)],[xa-.10-i*.075,yt+.03,z*zt]],.026,CROMO,6)); });

  /* PARABREZZA: solo la cornice cromata, il vetro vero non si vede. La base segue la lamiera */
  { const g=[[-.115,alt(-.05,5)+.02,.63],[-.02,alt(-.02,6)+.015,.44],[.03,alt(.03)+.02,0]], base=[...g.map(([x,y,z])=>[x,y,-z]),...g.slice(0,2).reverse()], cima=[[-.385,.725,-.545],[-.33,.755,-.30],[-.315,.76,0],[-.33,.755,.30],[-.385,.725,.545]];
    tubo(opa,base,.017,CROMO); tubo(opa,cima,.019,CROMO); due(z=>tubo(opa,[[g[0][0],g[0][1],z*.63],[-.385,.725,z*.545]],.021,CROMO));
    due(z=>tubo(opa,[[-.16,alt(-.10,5)+.02,z*.70],[-.13,alt(-.10,5)+.09,z*.76]],.012,CROMO)); due(z=>{ opa.scatola(-.13,alt(-.10,5)+.12,z*.77,.05,.09,.13,CROMO); vet.scatola(-.157,alt(-.10,5)+.12,z*.77,.012,.07,.11,VETRO); }); }

  /* ABITACOLO: cruscotto, due sedili, volante di legno a sinistra, pilota col casco dei colori dell'auto, arco di sicurezza dietro di lui */
  opa.prisma([[c0+.0,.30],[-.17,.215],[-.18,.08]].map(([x,y])=>[[x,y-.10,-.54],[x,y,-.54],[x,y,.54],[x,y-.10,.54]]),0x2b2725);
  due(z=>{ opa.scatola(-.56,FONDO+.06,z*.285,.46,.14,.40,0x3a2a22,.95,.95); opa.prisma([[-.70,FONDO+.05],[-.82,.27]].map(([x,y])=>[[x,y,z*.285-.19],[x+.10,y,z*.285-.17],[x+.10,y,z*.285+.17],[x,y,z*.285+.19]]),0x3a2a22); });
  { const zp=-.285, V=[-.335,.205,zp], u=[.42,.907,0], giro=r=>Array.from({length:13},(_,i)=>{ const t=i/12*2*Math.PI; return [V[0]+u[0]*Math.sin(t)*r,V[1]+u[1]*Math.sin(t)*r,V[2]+Math.cos(t)*r]; });
    tubo(opa,giro(.150),.014,0x8a5426,5); for(const t of [0,2.09,4.19]) tubo(opa,[V,[V[0]+u[0]*Math.sin(t)*.15,V[1]+u[1]*Math.sin(t)*.15,V[2]+Math.cos(t)*.15]],.010,CROMO,4);
    opa.prisma([[FONDO+.10,.13,.17],[.10,.12,.185],[.21,.085,.15],[.27,.05,.06]].map(([y,p,l])=>{ const X=-.66; return [[X-p,y,zp-l*.8],[X-p*.6,y,zp-l],[X+p*.6,y,zp-l],[X+p,y,zp-l*.8],[X+p,y,zp+l*.8],[X+p*.6,y,zp+l],[X-p*.6,y,zp+l],[X-p,y,zp+l*.8]]; }),0xe9e4d6);
    for(const q of [-1,1]) tubo(opa,[[-.66,.17,zp+q*.18],[-.52,.075,zp+q*.215],[-.345,.215,zp+q*.140]],.040,0xe9e4d6,6);
    const H=[-.645,.395,zp], R=.150, an=[-1.2,-.7,-.2,.3,.8,1.3]; ver.prisma(an.map(a=>Array.from({length:10},(_,i)=>{ const t=(i+.5)/10*2*Math.PI, r=Math.cos(a)*R; return [H[0]+Math.cos(t)*r*1.10,H[1]+Math.sin(a)*R,H[2]+Math.sin(t)*r]; })),ACC);
    ver.prisma([-.8,-.4,0,.4,.8,1.2,1.57,1.95,2.35,2.75].map(a=>{ const c=Math.cos(a), s=Math.sin(a), p=q=>[H[0]+c*q*1.10,H[1]+s*q]; const [xi,yi]=p(R-.03),[xo,yo]=p(R+.007); return [[xi,yi,zp-.032],[xo,yo,zp-.032],[xo,yo,zp+.032],[xi,yi,zp+.032]]; }).slice(3),COL);
    vet.prisma([-.95,-.5,0,.5,.95].map(t=>{ const c=Math.cos(t), s=Math.sin(t), p=(r,y)=>[H[0]+c*r*1.10,H[1]+y,H[2]+s*r]; return [p(R-.03,-.045),p(R+.006,-.045),p(R+.006,.040),p(R-.03,.040)]; }),VETRO);
    const xr=c1-.10, yr=alt(xr,6)-.02; tubo(opa,[[xr,yr,zp-.20],[xr-.01,.56,zp-.19],[xr-.015,.67,zp-.11],[xr-.015,.69,zp],[xr-.015,.67,zp+.11],[xr-.01,.56,zp+.19],[xr,yr,zp+.20]],.026,CROMO,7); tubo(opa,[[xr-.015,.655,zp+.10],[xr-.36,alt(xr-.36,6),zp+.13]],.021,CROMO); }

  /* CODA: fanali tondi uno sopra l'altro, targa vuota, paletti, tappo della benzina sulla spalla destra */
  due(z=>{ for(const y of [.055,-.075]){ const xl=x0+.012; tondo(opa,xl+.18,xl-.022,y,z*.590,.068,.068,CROMO,-.12,12); tondo(sto,xl+.10,xl-.036,y,z*.590,.054,.054,BIANCO,-.12,12); }
    tubo(opa,[[x0-.02,-.27,z*.42],[x0-.065,-.17,z*.42],[x0-.03,.03,z*.42]],.020,CROMO); });
  opa.scatola(x0-.016,-.085,0,.022,.12,.30,NERO); opa.scatola(x0+.055,.215,0,.05,.03,.16,CROMO);
  { const xt=rA-.20, y=alt(xt,5)-.005; opa.prisma([[y-.02,.075],[y+.022,.070],[y+.034,.045]].map(([h,r])=>Array.from({length:10},(_,i)=>{ const t=i/10*2*Math.PI; return [xt+Math.cos(t)*r,h,.62+Math.sin(t)*r]; })),CROMO); }
  return {fondo:S.map(([x,p])=>[x,p[0],p[1]])}; },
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
  capitone:{m:['A',-.30,1.05,.60],tipo:'v',sc:[-.085,.085],già:[-.04,-.33],via:'fianchi',sil:['tondo',BLOCCO],serb:['P',-.52,0,.36,.80,'scatola',SERB]},      // V10 lungo un metro tutto dietro l'asse davanti; scarichi nelle soglie che tornano al centro della coda
  anguilla:{m:['A',-.30,1.05,.60],tipo:'v',sc:[],sil:['tondo',BLOCCO],serb:['P',-.52,0,.36,.80,'scatola',SERB]},      // V10 lungo un metro tutto dietro l'asse davanti; scarichi laterali, disegnati nella forma
  alice:{m:['P',.44,.50,.72],tipo:'trasv',sc:[],serb:['P',.92,0,.24,.84,'scatola',SERB]},      // quattro cilindri di traverso dietro i sedili, serbatoio davanti al motore; silenziatore e terminali li disegna la forma
  polpetta:{m:['A',.04,.46,.76],tipo:'trasv',sc:[.46],già:[.05,-.335],via:'lato',sil:['tondo',ALU],serb:['P',.58,-.10,.44,.70,'piatto',BLOCCO]},      // quattro cilindri di traverso davanti, tira davanti, uno scarico solo
  caffettiera:{m:['P',.62,.40,.40],tipo:'linea',sc:[],serb:['A',-.40,0,.34,.70,'scatola',SERB]},      // cilindri a vapore davanti all'asse dietro, serbatoio dell'acqua; gli sfiati di rame li disegna la forma
  tramezzino:{m:['P',.62,.80,.56],tipo:'v',sc:[],serb:['A',-.62,0,.24,.84,'scatola',SERB]},      // V12 centrale; quattro terminali già nella forma
  nduja:{m:['A',-.42,.60,.40],tipo:'v',sc:[],serb:['P',.30,0,.20,.30,'piatto',BLOCCO],bracci:[],ponti:[]},      // V8 di fuori, assali e serbatoio li disegna la forma
  cinghiale:{m:['A',-.22,.92,.62],tipo:'v',sc:[],serb:['P',.95,-.30,.90,.36,'scatola',SERB],bracci:[],ponti:['P'],forte:true,extra:'scala'},      // V8 e telaio a scala, asse rigido dietro; bracci, asse e ammortizzatori li disegna la forma, più in basso
  bisciola:{m:['A',-.36,.90,.56],tipo:'v',sc:[],serb:['P',-.42,0,.40,.74,'scatola',SERB]},      // V8 grosso tutto dietro l'asse davanti; scarichi di fianco, disegnati nella forma
  orecchia:{y:-.50,m:['P',.85,.90,.60],tipo:'v',sc:[],extra:'pattino'},                                                                   // fondo piatto da corsa col pattino, motore centrale coperto
};
export function sottoscocca(k,fondo){
  const {opa,C,x0,x1,zr,lr}=k, S={...(SOTTO[C.style]||SOTTO.stripe),...(k.cambia||{})}, dr=(C.set&&C.set.drive)||'rwd', xA=C.L/2-.05, xP=-C.L/2-.05, ax=a=>a==='A'?xA:xP;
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
  /* ultimo tratto dello scarico: metallo, con la bocca buia in punta */
  const fine=(P,r)=>{ const p=P[P.length-1], b=P[P.length-2]; opa.tubi(()=>tubo(P,r,ALU,8)); opa.foro(p,p.map((v,i)=>v-b[i]),r*.74); };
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
    due(z=>{ const [fa,fb]=S.filo||[x1-.06,x0+.10]; k.ver.scatola((fa+fb)/2,F-.003,z*.97,fa-fb,.006,.05,k.COL); });      // il filo colorato lungo i bordi del fondo nero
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
    if(mv==='dietro'){ const xs=x0+.25; tubo([[xm-ml*.2,y,lato*mw*.42],[xs,y,lato*mw*.42]],.03,ALU); if(zs===S.sc[0]) giu(xs,0,.16,.72,.04,RUGGINE,.85);      /* di traverso dietro al motore, coperto da dietro dal labbro del paraurti */ fine([[xs,y,zs],[xe,ye,zs]],.035); continue; }
    const ls=.36, xs=xP+.14+ls/2;
    if(S.via==='centro'){ const xt=xP+.40; tubo([[xm-.1,y,.05],[xt+.10,y,.05]],.03,ALU); fusto(xt,y-.01,0,.075,.56,'z',sc); fine([[xt-.02,y,.24],[xe,ye,zs]],.035); continue; }      // dritto nel mezzo, silenziatore tondo di traverso
    if(S.via==='fianchi'){ const zl=lato*Math.min(.62,za(0)-.12); tubo([[xm+ml*.2,y,lato*mw*.45],[xm-ml/2+.1,y,zl],[.6,y,zl]],.03,ALU); fusto(0,y-.01,zl,.075,1.2,'x',sc); fine([[-.6,y,zl],[xP+.5,y,zl],[xP+.2,y,zs],[xe,ye,zs]],.035); continue; }      // lungo le soglie, silenziatori lunghi in mezzo
    if(S.via==='fianco'){ const zl=lato*Math.min(.70,za(xP+.55)-.06); tubo([[xm+ml*.3,y,lato*mw*.35],[xm-ml/2-.05,y,lato*mw*.45],[xs+ls/2+.30,y,zs]],.03,ALU); sil(xs+.25,zs,ls); fine([[xs+.25-ls/2,y,zs],[xP+.45,y,zs],[xP+.45,y,zl]],.035); continue; }      // esce di lato, davanti alla ruota dietro
    const z1=nS>1?zs:lato*mw*.35;
    tubo([[xm+ml*.3,y,z1*.8],[xm-ml/2-.05,y,z1],[xs+ls/2+.30,y,zs],[xs+ls/2,y,zs]],.03,ALU); sil(xs,zs,ls); fine([[xs-ls/2,y,zs],[xe,ye,zs]],.035); }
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
}
