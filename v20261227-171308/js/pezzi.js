import * as T from '../vendor/three.module.js';
import { casa } from './alberi.js';

/* =====================================================================
   PEZZI: le forme degli oggetti a bordo pista (balle, mucche, bagni chimici, torre di Pisa di parmigiano...).
   Tutte disegnate da noi con solidi semplici, a facce piatte, col colore scritto nei vertici: così oggetti diversi si possono fondere in un pezzo solo
   (li fonde paesaggio.js) e costano un ordine di disegno per zona, non uno per tipo.
   Misure in metri, Y in alto, muso verso +X, lo zero è a terra.
   ===================================================================== */
const PI=Math.PI, V=(...a)=>new T.Vector3(...a);
export const caso=s=>()=>(s=(s*16807)%2147483647)/2147483647;      // casuale ma ripetibile: la pista è uguale a ogni avvio

export class Forma{
  constructor(){ this.p=[]; this.c=[]; }
  tri(a,b,d,k){ this.p.push(...a,...b,...d); for(let i=0;i<3;i++) this.c.push(k.r,k.g,k.b); return this; }
  quad(a,b,c,d,k){ return this.tri(a,b,c,k).tri(a,c,d,k); }
  geo(g,m,col){ const q=g.index?g.toNonIndexed():g, P=q.attributes.position, v=V(), k=new T.Color(col), t=[];
    for(let i=0;i<P.count;i++){ v.fromBufferAttribute(P,i).applyMatrix4(m); t.push(v.toArray()); }
    for(let i=0;i<t.length;i+=3) this.tri(t[i],t[i+1],t[i+2],k); return this; }
  m(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){ return new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(sx,sy,sz)); }
  scatola(x,y,z,w,h,d,col,rx,ry,rz){ return this.geo(new T.BoxGeometry(w,h,d),this.m(x,y,z,rx,ry,rz),col); }
  tubo(x,y,z,r0,r1,h,n,col,rx,ry,rz){ return this.geo(new T.CylinderGeometry(r1,r0,h,n),this.m(x,y,z,rx,ry,rz),col); }      // r0 sotto, r1 sopra
  palla(x,y,z,rx,ry,rz,col,det=0){ return this.geo(new T.IcosahedronGeometry(1,det),this.m(x,y,z,0,0,0,rx,ry,rz),col); }
  /* trave dritta tra due punti */
  trave(a,b,r,col){ const A=V(...a), B=V(...b), d=B.clone().sub(A); return this.geo(new T.BoxGeometry(r,d.length(),r),new T.Matrix4().compose(A.add(B).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1)),col); }
  /* inclina tutto quello disegnato finora */
  gira(x,y,z){ const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(x,y,z)), v=V(); for(let i=0;i<this.p.length;i+=3) v.fromArray(this.p,i).applyMatrix4(m).toArray(this.p,i); return this; }
  pezzo(ombra){ const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(this.p,3)); g.setAttribute('color',new T.Float32BufferAttribute(this.c,3)); g.computeVertexNormals();
    const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})); m.castShadow=m.receiveShadow=!!ombra; return m; }
}
const zampe=(f,l,w,h,r,col)=>{ for(const x of [-l,l]) for(const z of [-w,w]) f.scatola(x,h/2,z,r,h,r,col); return f; };

function mucca(occhiali){
  const B=0xf4efe6, M=occhiali?0x7a4a2a:0x262528, f=zampe(new Forma(),.78,.32,.95,.22,B);
  f.scatola(0,1.4,0,2.2,.95,.92,B).scatola(-.55,1.5,0,.7,.8,.95,M).scatola(.45,1.68,.05,.55,.42,.9,M)
   .scatola(1.35,1.85,0,.62,.55,.5,M).scatola(1.72,1.72,0,.28,.34,.44,0xe8a5a0).scatola(1.25,2.05,.42,.12,.14,.34,M).scatola(1.25,2.05,-.42,.12,.14,.34,M)
   .tubo(1.2,2.25,.2,.05,.02,.28,4,0xe6dcc0).tubo(1.2,2.25,-.2,.05,.02,.28,4,0xe6dcc0).scatola(-1.15,1.3,0,.06,.95,.08,M).scatola(-.35,.86,0,.4,.2,.36,0xe8a5a0);
  if(occhiali) f.scatola(1.68,1.95,0,.1,.2,.62,0x111114).scatola(1.5,1.98,.3,.4,.06,.05,0x111114).scatola(1.5,1.98,-.3,.4,.06,.05,0x111114);
  else f.scatola(1.67,1.97,.14,.04,.1,.09,0xffffff).scatola(1.67,1.97,-.14,.04,.1,.09,0xffffff);
  return f;
}
function casetta(){ const g=casa(), f=new Forma(); f.p=[...g.attributes.position.array].map((v,i)=>v*[8,4.2,6][i%3]); f.c=[...g.attributes.color.array]; g.dispose(); return f; }
/* fienile di pietra e cotto: quello rosso all'americana in Toscana sembrava in gita */
function fienile(){
  const f=new Forma(), Q=new T.Color(0xb98f63), G=new T.Color(0xb4512c), H=new T.Color(0x9c4526), e=5, d=3.6, E=e+.4;
  f.scatola(0,1.5,0,2*e,4.2,2*d,0xcda578);
  for(const x of [e,-e]) f.quad([x,3.6,d],[x,3.6,-d],[x,5.2,-2.3],[x,5.2,2.3],Q).tri([x,5.2,2.3],[x,5.2,-2.3],[x,6.3,0],Q);
  for(const v of [1,-1]) f.quad([-E,3.4,v*(d+.35)],[E,3.4,v*(d+.35)],[E,6.45,0],[-E,6.45,0],v>0?G:H);
  return f.scatola(e+.05,1.3,0,.1,2.7,2.8,0x7a5a3a).scatola(e+.05,4.5,0,.1,1,1.1,0x5a3f28);
}
/* forma di formaggio con uno spicchio tagliato via: crosta fuori, pasta chiara dentro. verso = da che parte si apre il taglio, apre = quanti lati mancano su 14 */
function ruota(f,y,R,h,verso,apre){
  const n=14, CROSTA=new T.Color(0xc07a1c), FASCIA=new T.Color(0xd9962c), PASTA=new T.Color(0xfbe9ae), SOPRA=new T.Color(0xe8b452), q=(i,b,r=R)=>{ const a=verso+(i-apre/2)*2*PI/n; return [r*Math.cos(a),b,r*Math.sin(a)]; }, b=y+h;
  for(let i=apre;i<n;i++){ f.quad(q(i,y,R*.96),q(i,y+h*.5,R*1.04),q(i+1,y+h*.5,R*1.04),q(i+1,y,R*.96),CROSTA).quad(q(i,y+h*.5,R*1.04),q(i,b,R*.96),q(i+1,b,R*.96),q(i+1,y+h*.5,R*1.04),FASCIA).tri([0,b,0],q(i+1,b,R*.96),q(i,b,R*.96),SOPRA); }
  if(apre) for(const i of [apre,n]) f.quad([0,y,0],q(i,y),q(i,b),[0,b,0],PASTA); return f;
}
/* PISA DI PARMIGIANO: base e cima sono forme tagliate, in mezzo i piani di loggette; pende. Lo spicchio mancante è appoggiato ai piedi. Il taglio guarda chi arriva dalla pista */
function pisa(){
  const f=new Forma(), n=14, PASTA=0xf9e4a4, BORDO=0xc07a1c, V0=-PI*.75;
  ruota(f,-2,5.2,6,V0,4);  f.tubo(0,1,0,3,3,6,10,PASTA);
  for(let k=0;k<6;k++){ const y=4+k*3; f.tubo(0,y+1.4,0,3.2,3.2,2.8,n,PASTA).tubo(0,y+2.85,0,3.95,3.95,.35,n,BORDO);
    for(let i=0;i<n;i++){ const a=i*2*PI/n; f.scatola(3.65*Math.cos(a),y+1.35,3.65*Math.sin(a),.28,2.7,.28,0xe3a63c,0,-a); } }
  ruota(f,22,3.9,3.6,V0,4).gira(0,0,-.13);
  /* lo spicchio: due facce di pasta e il dorso di crosta */
  const P=new T.Color(0xfbe9ae), C=new T.Color(0xc07a1c), S=new T.Color(0xe8b452), a=[-3.2,-1,-7.6], b=[-7.4,-1,-5.6], c=[-7.6,-1,-9.2], su=p=>[p[0],2.6,p[2]];
  return f.quad(a,b,su(b),su(a),P).quad(a,c,su(c),su(a),P).quad(b,c,su(c),su(b),C).tri(su(a),su(b),su(c),S);
}
/* FORCHETTATA GIGANTE: piatto bianco, montagna di spaghetti, forchetta piantata. Il piatto serve: senza, da lontano gli spaghetti sembravano un cesto di paglia */
function forchetta(){
  const f=new Forma(), G=0xe6ebf0, S=0xb4bec7, r=caso(7);
  const lama=(y0,w0,y1,w1,k=G)=>{ const x=.32, a=[[-x,y0,-w0],[x,y0,-w0],[x,y0,w0],[-x,y0,w0]], b=[[-x,y1,-w1],[x,y1,-w1],[x,y1,w1],[-x,y1,w1]], c=new T.Color(k); for(let i=0;i<4;i++) f.quad(a[i],b[i],b[(i+1)%4],a[(i+1)%4],c); f.quad(b[3],b[2],b[1],b[0],c); };      // fetta di metallo, larga w0 sotto e w1 sopra
  for(const z of [-2.55,-.85,.85,2.55]){ const n=z<0?-1:1, k=Math.abs(z)>1?G:S; f.trave([0,2.4,z*.96],[0,11,z],.74,k); }
  lama(10.8,2.95,12.2,2.85); lama(12.2,2.85,13.4,2); lama(13.4,2,14.4,.75); lama(14.4,.75,17.5,.5); lama(17.5,.5,22.5,1.05); lama(22.5,1.05,23.6,.95); lama(23.6,.95,24.2,.45);
  f.gira(0,0,.14);
  f.tubo(0,-.9,0,4.4,4.4,2.6,16,0xe9e6df).tubo(0,.65,0,4.4,6.4,.7,16,0xffffff).tubo(0,1.02,0,6.4,6.4,.06,16,0xf4f1ea).tubo(0,1.08,0,5.5,5.5,.08,16,0x2f6fd0).tubo(0,1.12,0,5.2,5.2,.08,16,0xffffff);
  f.palla(0,1.4,0,4,2.2,4,0xe9b93f,1);
  for(let i=0;i<22;i++){ const a=i*2.4, R=3.9*(.45+.55*r()), y=1.5+(1-R/4)*2.4+r()*.5; f.geo(new T.TorusGeometry(R,.26,4,12),f.m((r()-.5)*.8,y,(r()-.5)*.8,PI/2+(r()-.5)*.5,(r()-.5)*.5,a),i%2?0xffdf7a:0xf0c247); }
  return f.palla(1.6,3.6,0,2.2,.8,2.5,0xd0301c,1).palla(2.4,4.1,1.2,1.1,1,1.1,0x7a3b22,1).palla(2.3,4.1,-1.4,1.05,.95,1.05,0x7a3b22,1);
}

/* MOKA GIGANTE: otto facce, vita stretta, manico e pomello neri */
function moka(){
  const f=new Forma(), A=0xc9d0d6, B=0xe4e8ec, S=0x9aa3ab, N=0x1d1e22;
  f.tubo(0,1.6,0,3.3,2.5,5.2,8,A).tubo(0,-1.2,0,3.3,3.3,.8,8,S).tubo(0,4.5,0,2.62,2.62,.55,8,S).tubo(0,7.1,0,2.1,3,4.8,8,B).tubo(0,9.85,0,3.1,.5,.9,8,A).tubo(0,10.7,0,.45,.6,.9,6,N);
  f.trave([-2.6,8.9,0],[-5,8.7,0],.75,N).trave([-4.9,9,0],[-4.5,4.6,0],.75,N);
  return f.quad([2.5,9.4,-.9],[2.5,9.4,.9],[4.1,9.4,0],[4.1,9.4,0],new T.Color(B)).tri([2.4,7,0],[2.5,9.4,-.9],[4.1,9.4,0],new T.Color(A)).tri([2.4,7,0],[4.1,9.4,0],[2.5,9.4,.9],new T.Color(S));
}
/* SALAME VOLANTE: un salame vero, tozzo, legato con lo spago bianco e affettato davanti, dove si vedono carne e lardo; per ali due fette di mortadella. L'elica è a parte perché gira.
   (La prima forma, sottile e con le ali grandi, al giudice delle foto sembrava un biplano di biscotti) */
export function salameVolante(){
  const f=new Forma(), r=caso(5), PELLE=0xb8402f, SPAGO=0xfff6e2, ROSA=0xffb3ad, BORDO=0xf08a82, CARNE=0xd8362c, LARDO=0xfff0e6, giro=x=>1.55*Math.sqrt(Math.max(.05,1-(x-.4)**2/11.5));
  const T=[-2.9,-2.5,-1.7,-.6,.6,1.7,2.6]; for(let i=0;i<T.length-1;i++) f.tubo((T[i]+T[i+1])/2,0,0,giro(T[i]),giro(T[i+1]),T[i+1]-T[i],12,PELLE,0,0,-PI/2);
  for(const x of [-2.1,-1.15,0,1.15,2.1]) f.tubo(x,0,0,giro(x)+.09,giro(x)+.09,.2,12,SPAGO,0,0,PI/2);
  for(let k=0;k<4;k++){ const c=k*PI/2+PI/4; for(let i=0;i<T.length-1;i++){ const p=x=>[x,(giro(x)+.05)*Math.sin(c),(giro(x)+.05)*Math.cos(c)]; f.trave(p(T[i]),p(T[i+1]),.16,SPAGO); } }
  const R=giro(2.6); f.tubo(2.66,0,0,R,R,.12,14,0x8f2a20,0,0,PI/2).tubo(2.72,0,0,R-.12,R-.12,.12,14,CARNE,0,0,PI/2);
  for(let i=0;i<11;i++){ const a=i*2.4, q=(R-.35)*Math.sqrt((i+.5)/11); f.tubo(2.8,q*Math.sin(a),q*Math.cos(a),.17,.17,.12,6,LARDO,0,0,PI/2); }
  f.trave([-2.9,0,0],[-3.6,.1,0],.3,SPAGO).trave([-3.6,.1,0],[-4.1,.6,0],.16,SPAGO).trave([-3.6,.1,0],[-4.1,-.4,0],.16,SPAGO);
  for(const v of [-1,1]){ f.tubo(.3,.2,v*2.95,1.75,1.75,.2,16,BORDO).tubo(.3,.2,v*2.95,1.55,1.55,.34,16,ROSA); for(const [x,z] of [[.7,.5],[-.6,.6],[.1,-.5],[-.8,-.5],[.9,-.6]]) f.tubo(.3+x,.2,v*2.95+z,.24,.24,.48,6,LARDO); }
  f.tubo(-2.5,1.3,0,.95,.95,.2,12,BORDO,PI/2).tubo(-2.5,1.3,0,.78,.78,.32,12,ROSA,PI/2);
  f.palla(1.1,1.75,0,.55,.6,.5,0x5a3b28,1).scatola(1.5,1.85,0,.22,.26,.8,0xffd84d);      // il pilota: casco e occhialoni
  return f;
}
export const elica=()=>new Forma().scatola(3.05,0,0,.1,3.4,.2,0x7a4f2c).scatola(3.05,0,0,.5,.3,.3,0xffd84d);
/* UFO: disco, cupola, pancia. Le luci stanno in un pezzo a parte: non prendono ombra e fanno il bagliore */
export function ufo(){ return new Forma().tubo(0,0,0,4.6,3,.9,18,0xaeb8c4).tubo(0,-.75,0,2.3,4.6,.75,18,0x7f8a98).tubo(0,.62,0,3,2.1,.4,18,0xd5dce4).palla(0,.8,0,1.9,1.7,1.9,0x7fe0d0,2).palla(.3,1.35,0,.55,.75,.5,0x6fcf4a,1); }
export function luciUfo(){ const f=new Forma(); for(let i=0;i<10;i++){ const a=i*PI/5; f.palla(4.35*Math.cos(a),-.2,4.35*Math.sin(a),.3,.3,.3,i%2?0xfff27a:0xff7ad0); } return f.tubo(0,-1.18,0,1.7,2.1,.14,14,0xd8ffb0); }

/* r = raggio d'ingombro in metri; alto = può nascondere una stranezza grande che le sta dietro */
export const PEZZI={
  balla:{r:1,f:()=>new Forma().tubo(0,.75,0,.75,.75,1.3,10,0xd9b24c,PI/2).tubo(0,.75,0,.4,.4,1.34,8,0xb98f35,PI/2)},
  pila:{r:1.7,f:()=>{ const f=new Forma(); [[-1.1,.4],[0,.4],[1.1,.4],[-.55,1.2],[.55,1.2],[0,2]].forEach(([x,y],i)=>f.scatola(x,y,(i%2)*.1,1.04,.76,1.5,i%2?0xd4ab48:0xe2bf62)); return f; }},
  covone:{r:1.8,alto:1,f:()=>new Forma().tubo(0,1.1,0,1.7,1.25,2.2,9,0xcfa445).tubo(0,2.9,0,1.45,.12,1.5,9,0xe0bd62).tubo(0,3.7,0,.06,.06,.9,4,0x6b4a2c)},
  staccionata:{r:.6,f:()=>{ const f=new Forma(); for(const x of [-2,0]) f.scatola(x,.45,0,.18,1.7,.18,0x8a6442); for(const y of [.55,1.05]) f.scatola(0,y,.12,4,.17,.07,0xa67c55,0,0,y>1?.012:-.01); return f; }},
  cipresso:{r:1,alto:1,f:()=>new Forma().tubo(0,.2,0,.2,.2,1.2,5,0x6b4a2c).tubo(0,1.05,0,.45,.8,1.1,7,0x204a29).tubo(0,2.5,0,.8,.92,1.8,7,0x265630,0,.2).tubo(0,4.5,0,.92,.62,2.2,7,0x2d6235,0,.4).tubo(0,6.85,0,.62,0,2.5,7,0x35703c,0,.6)},
  casetta:{r:4.6,alto:1,casa:1,f:casetta},
  fienile:{r:5.5,alto:1,casa:1,f:fienile},
  trattore:{r:1.6,alto:1,f:()=>{ const f=new Forma().scatola(.75,1.15,0,2,.8,.9,0xd8402c).scatola(-.75,1.1,0,1.2,.6,1.1,0xd8402c).scatola(-.75,2.65,0,1.4,.12,1.3,0xf2e9d8);
    for(const z of [-.55,.55]) for(const x of [-1.3,-.2]) f.scatola(x,2,z,.08,1.3,.08,0x33363c);
    for(const z of [-.8,.8]) f.tubo(-.85,.95,z,.95,.95,.45,10,0x222327,PI/2).tubo(-.85,.95,z*1.03,.42,.42,.46,8,0xf0c23a,PI/2).tubo(1.3,.5,z*.85,.5,.5,.3,9,0x222327,PI/2).tubo(1.3,.5,z*.88,.24,.24,.3,7,0xf0c23a,PI/2);
    return f.tubo(1.2,1.95,.25,.07,.07,1,5,0x33363c); }},
  ombrellone:{r:1.7,f:()=>{ const f=new Forma().tubo(0,1.3,0,.06,.06,2.8,5,0xe8e4dc).tubo(0,.72,0,.85,.85,.08,8,0xf4f1ea).tubo(0,.35,0,.12,.12,.7,5,0x8a6442), n=8, A=new T.Color(0xd8322b), B=new T.Color(0xf4f1ea);
    for(let i=0;i<n;i++){ const q=j=>[1.8*Math.cos(j*2*PI/n),2.25,-1.8*Math.sin(j*2*PI/n)]; f.tri(q(i),q(i+1),[0,2.95,0],i%2?A:B); }
    for(const a of [0,2.1,4.2]){ const x=1.25*Math.cos(a), z=1.25*Math.sin(a); f.scatola(x,.42,z,.45,.08,.45,0x3f7a4a,0,-a).scatola(x*1.17,.75,z*1.17,.07,.7,.45,0x3f7a4a,0,-a).scatola(x,.2,z,.3,.42,.3,0x356a3f,0,-a); } return f; }},
  mucca:{r:1.2,f:()=>mucca()},
  fresca:{r:1.3,f:()=>mucca(true)},
  pecora:{r:.8,f:()=>zampe(new Forma(),.36,.2,.6,.12,0x2b2b2e).palla(0,.92,0,.78,.55,.52,0xf3efe6,1).palla(.82,1.08,0,.27,.27,.2,0x2b2b2e).palla(.68,1.32,0,.24,.18,.24,0xf3efe6)},
  fenicottero:{r:.6,f:()=>new Forma().palla(0,1.35,0,.62,.4,.34,0xff6fa8,1).tubo(.55,1.85,0,.1,.09,1,5,0xff6fa8,0,0,-.35).tubo(.85,2.4,0,.09,.1,.5,5,0xff6fa8,0,0,-1.2).palla(1.15,2.35,0,.2,.17,.15,0xff8dbb).tubo(1.36,2.2,0,.09,.01,.34,4,0x26262a,0,0,-2.4).tubo(.05,.6,.1,.03,.03,1.3,4,0xd9d9d9).tubo(-.1,.6,-.1,.03,.03,1.3,4,0xd9d9d9)},
  bagno:{r:.8,f:()=>new Forma().scatola(0,1,0,1.15,2.7,1.15,0x2f7fd0).scatola(0,2.42,0,1.25,.16,1.25,0xf1efe9).scatola(.59,1.15,0,.05,2,.85,0x4a9be6).scatola(.63,1.2,-.3,.05,.18,.08,0xf1efe9).scatola(.63,1.85,.05,.05,.12,.4,0xf1efe9).tubo(-.35,2.75,.35,.07,.07,.6,5,0x33363c)},
  formaggio:{r:1.2,f:()=>{ const f=new Forma(), A=new T.Color(0xe0a93c), B=new T.Color(0xf6dd8e), n=12, q=(j,y)=>[1.25*Math.cos(j*2*PI/n),y,1.25*Math.sin(j*2*PI/n)];
    for(let i=0;i<10;i++) f.quad(q(i,-.3),q(i,1.1),q(i+1,1.1),q(i+1,-.3),A).tri([0,1.1,0],q(i+1,1.1),q(i,1.1),A);
    for(const j of [0,10]) f.quad([0,-.3,0],q(j,-.3),q(j,1.1),[0,1.1,0],B); return f; }},
  salame:{r:.6,alto:1,f:()=>{ const f=new Forma().tubo(0,3.8,0,.18,.12,8.4,5,0x6f5238).scatola(0,7.3,0,.14,.14,2.4,0x6f5238); for(const z of [-.95,0,.95]) { const y=5.6+z*.35, k=z?.9:1.1; f.palla(0,y,z,.3*k,1.2*k,.3*k,z>0?0x7d3a2c:z?0x8c4433:0x96402f,1).tubo(0,y+.4,z,.3*k,.27*k,.06,7,0xe9dcc0).tubo(0,y-.4,z,.27*k,.3*k,.06,7,0xe9dcc0).tubo(0,(y+1.1+7.3)/2,z,.04,.04,6.2-y,3,0xe9dcc0); } return f; }},
  girasole:{r:.45,f:()=>{ const f=new Forma().tubo(0,.6,0,.05,.05,2,4,0x4f7a34).scatola(.05,.75,.18,.3,.05,.4,0x5f8f3a,.4).scatola(-.05,1.05,-.18,.3,.05,.4,0x5f8f3a,-.4); return f.tubo(.1,1.7,0,.46,.46,.07,9,0xffc928,0,0,-1.15).tubo(.16,1.72,0,.21,.21,.1,7,0x5a3718,0,0,-1.15); }},
  /* le stranezze grandi */
  moka:{r:5,alto:1,f:moka},
  pisa:{r:7,alto:1,f:pisa},
  forchetta:{r:6.4,alto:1,f:forchetta},
};
const fatte={};
export const forma=k=>fatte[k]||(fatte[k]=PEZZI[k].f());

/* SCENETTE. Oggetti sparsi a caso sembrano caduti dal camion: si mettono gruppetti che raccontano qualcosa.
   [tipo, metri lungo la pista, metri verso fuori, giro, scala]; tipo@6.6 = sul tetto della casetta appena posata, a 6,6 m dal suo pavimento */
export const SCENE={
  pascolo:[...[-10,-6,-2,2,6,10].map(u=>['staccionata',u,0,0,1]),['mucca',-7,5,.6,1.25],['mucca',-1,8,2.6,1.25],['mucca',5,4.5,-.4,1.25],['balla',9,8,.5,1.2]],
  gregge:[...[-6,-2,2,6].map(u=>['staccionata',u,0,0,1]),...[[-5,4],[-3,6],[0,4.5],[2,7],[4,5],[6,7.5]].map(([u,v],i)=>['pecora',u,v,i*1.1,1.25])],
  campo:[['balla',-9,2,.3,1.3],['balla',-3,6,1.2,1.3],['balla',4,3,2,1.3]],
  balle:[['pila',-3,1.5,.1,1.2],['pila',1.5,1.8,-.1,1.2],['balla',6,2.5,1,1.2]],
  cascina:[['casetta',-6,9,0,1],['fienile',9,10,-PI/2,1],['trattore',1,4,.5,1.1],['covone',-14,6,0,1]],
  filare:[[-13,3,1.2],[-7.6,3.4,1],[-3,2.8,1.28],[2.4,3.2,1.08],[6.6,3,1.22],[12.4,3.5,.92]].map(([u,v,s],i)=>['cipresso',u,v,i*1.3,s]),      // altezze e distanze diverse: tutti uguali sembravano una fila di matite
  trattoria:[['casetta',0,11,0,1.15],['ombrellone',-5,3.5,0,1.15],['ombrellone',0,3.2,.4,1.15],['ombrellone',5,3.6,.9,1.15]],
  formaggi:[['formaggio',-3,1.8,.4,1.4],['formaggio',.6,2.4,2,1.4],['formaggio',4,1.8,3.6,1.4]],
  girasoli:Array.from({length:16},(_,i)=>['girasole',-6+(i%8)*1.6+(i>7?.7:0),1.2+(i>7?1.7:0),-PI/2+.3*Math.sin(i*2.3),1.05+.3*Math.abs(Math.sin(i*1.7))]),
  salami:[['salame',-14,2.5,0,1],['salame',10,2.5,0,1]],
  bagni:[['bagno',-2.6,2.2,-PI/2,1.25],['bagno',-.9,2.2,-PI/2,1.25],['bagno',.8,2.2,-PI/2,1.25],['bagno',2.6,2.3,-PI/2+.25,1.25],['mucca',-5.5,2.6,0,1.25]],
  fenicotteri:[-4,-2.5,-.5,1.5,3.5].map((u,i)=>['fenicottero',u,2+(i%2)*1.6,i*.9,1.25]),
  fresca:[['fresca',0,3,-1,1.5],['ombrellone',-3.2,4.5,0,1.15]],
  tetto:[['casetta',0,8,0,1],['mucca@6.6',0,8,.2,1.15],['staccionata',-6,1,0,1]],
};
