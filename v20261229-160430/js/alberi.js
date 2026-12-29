import * as T from '../vendor/three.module.js';
import { HmR } from './terreno.js';

/* =====================================================================
   ALBERI DELLA VISTA 3D, E OGGETTI RIPETUTI DIVISI IN ZONE
   Tre forme sole (pino, latifoglia tonda, latifoglia a mazzi), ognuna ripetuta centinaia di volte con misura, giro, pendenza e tinta diverse:
   la scheda video riceve la forma una volta e un elenco di posti dove copiarla ("istanze").
   ===================================================================== */

/* LATO DELLE ZONE, in metri. La scheda video scarta da sola ciò che è fuori schermo, ma solo dopo averne calcolato ogni punto. Se invece gli oggetti sono divisi
   in quadrati, ogni quadrato ha una sfera che lo racchiude: se la sfera è fuori inquadratura non parte nemmeno l'ordine di disegno. Zone piccole scartano meglio
   ma moltiplicano gli ordini, che costano al processore. Misurato da 40 a 160 m: sul Mac il
   tempo totale cambia poco, ma a 40 il processore lavora il doppio e a 160 si ricomincia a ridisegnare roba fuori schermo. 120 è la via di mezzo */
const ZONA=120;

function rnd(seme){ return ()=>{ seme=(seme*16807)%2147483647; return (seme-1)/2147483646; }; }      // casuale ma ripetibile: lo stesso albero è uguale a ogni avvio

/* lista = oggetti con x e y (metri di pista) ai posti 0 e 1; posa(oggetto, matrice, colore) scrive dove e come va disegnato. Restituisce un gruppo con un pezzo per zona,
   più uno con tutto: nel plastico si vede l'intera pista, non c'è niente da scartare e decine di zone sarebbero solo ordini in più. intero(true/false) sceglie quale si disegna.
   Le ombre usano le stesse zone ma guardate dal sole (lo fa Three.js): un albero appena fuori schermo con l'ombra dentro resta nella mappa delle ombre */
export function aZone(forma,materiale,lista,posa){
  const zone=new Map(), m=new T.Matrix4(), c=new T.Color(), G=new T.Group();
  for(const o of lista){ const k=Math.floor(o[0]/ZONA)+'|'+Math.floor(o[1]/ZONA); if(!zone.has(k)) zone.set(k,[]); zone.get(k).push(o); }
  for(const z of [...zone.values(),lista]){ const I=new T.InstancedMesh(forma,materiale,z.length); z.forEach((o,i)=>{ posa(o,m,c); I.setMatrixAt(i,m); I.setColorAt(i,c); });
    I.castShadow=true; I.computeBoundingSphere(); G.add(I); }      // la sfera tiene conto di tutte le copie, cime comprese
  G.intero=si=>G.children.forEach((I,k)=>{ I.visible=si===(k===zone.size); }); G.intero(false);
  return G;
}

/* ---- le forme. Misure in metri per un albero di grandezza 1 (in pista vanno da 1 a 2,1). Il colore sta nei vertici, così tronco e chioma sono un pezzo solo.
   Mancano le facce di sotto. Da dietro, dal cofano e con gli alberi in salita la telecamera però guarda in su: per questo il tronco entra ben dentro la chioma
   (prima finiva a filo e si vedeva il cielo in mezzo) e il materiale disegna anche il rovescio delle facce, così dal buco si vede l'interno e non il cielo */
class Forma{
  constructor(){ this.p=[]; this.c=[]; }
  tri(a,b,d,ca,cb=ca,cd=ca){ this.p.push(...a,...b,...d); for(const k of [ca,cb,cd]) this.c.push(k.r,k.g,k.b); }
  tronco(alto,largo){ const n=5, q=(i,y,r)=>[r*Math.cos(i*2*Math.PI/n),y,r*Math.sin(i*2*Math.PI/n)], col=new T.Color(0x7a5536);      // parte sotto terra: sui pendii non resta sospeso
    for(let i=0;i<n;i++){ const a=q(i,-.6,largo*1.25), b=q(i+1,-.6,largo*1.25), d=q(i+1,alto,largo), e=q(i,alto,largo); this.tri(a,d,b,col); this.tri(a,e,d,col); } return this; }
  fine(){ const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(this.p,3)); g.setAttribute('color',new T.Float32BufferAttribute(this.c,3)); g.computeVertexNormals(); return g; }      // punti non condivisi: facce piatte
}
/* pino: tre gonne sovrapposte con l'orlo a punte. Ogni gonna è scura in alto, dove sta sotto a quella di sopra, e chiara sull'orlo: è l'ombra tra i rami, senza calcolarla */
function pino(neve){
  const f=new Forma().tronco(3.4,.34), r=rnd(5);
  (neve?[[1.45,4.9,2.45,7,0x0d2417,0x6f9384],[3.4,6.3,1.9,6,0x14301f,0x9fb9b4],[5.2,7.7,1.25,5,0x7d9c95,0xeef4f6]]      // carichi di neve: bianchi sull'orlo, verdi sotto
    :[[1.45,4.9,2.45,7,0x0c2a14,0x387a35],[3.4,6.3,1.9,6,0x103218,0x41873b],[5.2,7.7,1.25,5,0x2f6e30,0x58a044]]).forEach(([y0,y1,R,punte,su,giu],k)=>{
    const n=2*punte, orlo=[...Array(n)].map((_,i)=>{ const a=(i+k*.7)*2*Math.PI/n, q=R*(i%2?.74:1)*(.92+.14*r()); return [q*Math.cos(a),y0+(i%2?.38:0)+.25*r(),q*Math.sin(a)]; }), A=new T.Color(su), B=new T.Color(giu), C=B.clone().multiplyScalar(.7);
    for(let i=0;i<n;i++){ const j=(i+1)%n; f.tri([0,y1,0],orlo[j],orlo[i],A,j%2?C:B,i%2?C:B); } });
  return f.fine();
}
/* latifoglia: una o più palle di 80 facce ammaccate. palle = [x, y, z, raggio, schiacciamento] */
function latifoglia(palle,seme,cg=0x2f5f22,cs=0x6da53c){
  const f=new Forma().tronco(3.7,.3), r=rnd(seme), giu=new T.Color(cg), su=new T.Color(cs);
  for(const [x,y,z,R,k] of palle){ const g=new T.IcosahedronGeometry(1,R>1.6?1:0), P=g.attributes.position, gira=r()*6, v=new T.Vector3(), bozzi=new Map();
    const punto=i=>{ v.fromBufferAttribute(P,i); const q=v.toArray().map(t=>Math.round(t*100)).join(); if(!bozzi.has(q)) bozzi.set(q,.86+.26*r()); const b=R*bozzi.get(q); v.applyAxisAngle(new T.Vector3(.3,1,.2).normalize(),gira); return [x+v.x*b,y+v.y*b*k,z+v.z*b]; };
    for(let i=0;i<P.count;i+=3){ const t=[punto(i),punto(i+1),punto(i+2)]; if((t[0][1]+t[1][1]+t[2][1])/3<y-.62*R*k) continue;
      const tono=.9+.2*r(), col=t.map(p=>giu.clone().lerp(su,Math.max(0,Math.min(1,(p[1]-2)/4.6))).multiplyScalar(tono)); f.tri(...t,...col); }
    g.dispose(); }
  return f.fine();
}
/* cactus: un fusto e due braccia piegate a gomito. Prismi a sei facce, più chiari in cima */
function cactus(){
  const f=new Forma(), su=new T.Color(0x7fa65a), giu=new T.Color(0x3c6b3a);
  const tubo=(x,z,y0,y1,r)=>{ const n=6, q=(i,y,k)=>[x+k*Math.cos(i*Math.PI/3),y,z+k*Math.sin(i*Math.PI/3)]; for(let i=0;i<n;i++){ const a=q(i,y0,r),b=q(i+1,y0,r),d=q(i+1,y1,r*.92),e=q(i,y1,r*.92); f.tri(a,d,b,giu,su,giu); f.tri(a,e,d,giu,su,su); f.tri(e,[x,y1+r*.7,z],d,su); } };
  const gomito=(x,y,v)=>{ const w=.2; for(const z of [-w,w]){ const A=[0,y-w,z],B=[x,y-w,z],C=[x,y+w,z],D=[0,y+w,z]; if(z*v>0){ f.tri(A,B,C,giu); f.tri(A,C,D,giu); } else { f.tri(A,C,B,giu); f.tri(A,D,C,giu); } } const a=[0,y+w,-w],b=[x,y+w,-w],c=[x,y+w,w],d=[0,y+w,w]; if(v>0){ f.tri(a,c,b,su); f.tri(a,d,c,su); } else { f.tri(a,b,c,su); f.tri(a,c,d,su); } };
  tubo(0,0,-.6,4.4,.42); gomito(1.2,1.9,1); tubo(1.2,0,1.7,3.4,.28); gomito(-1.1,2.5,-1); tubo(-1.1,0,2.3,3.7,.26); return f.fine();
}
/* cespuglio delle dune: come il masso, basso e mezzo sepolto, ma verde */
const cespuglio=(palle,seme)=>masso(palle,seme,0x55703a,0x9aa860);
/* masso: una palla ammaccata e schiacciata, mezza sepolta. "latifoglia" senza tronco */
function masso(palle,seme,scuro=0x8d5433,chiaro=0xd39a68){ const g=latifoglia(palle.map(([x,y,z,R,k])=>[x,y+20,z,R,k]),seme,0xc07a4c,0xc07a4c), P=g.attributes.position, C=g.attributes.color, p=[], c=[], a=new T.Color(scuro), b=new T.Color(chiaro), q=new T.Color();
  for(let i=0;i<P.count;i+=3){ if(Math.min(P.getY(i),P.getY(i+1),P.getY(i+2))<10) continue; for(let k=i;k<i+3;k++){ const y=P.getY(k)-20; p.push(P.getX(k),y,P.getZ(k)); q.copy(a).lerp(b,Math.max(0,Math.min(1,y/2))); c.push(q.r,q.g,q.b); } }
  g.dispose(); const f=new Forma(); f.p=p; f.c=c; return f.fine(); }
/* casa del borgo, larga 1, fonda 1 e alta 1 ai muri: chi la posa la stira alla misura giusta. Muro bianco (la tinta arriva dalla copia), tetto a due falde, finestre scure. Scende sotto terra per i pendii */
export function casa(){
  const f=new Forma(), M=new T.Color(0xf0e6d2), O=new T.Color(0xcdbfa6), R=new T.Color(0xb4512c), S=new T.Color(0x8c3b20), F=new T.Color(0x2c2f38), P=new T.Color(0x6b4426), q=(a,b,c,d,k)=>{ f.tri(a,b,c,k); f.tri(a,c,d,k); }, e=.5, b=-.6;
  for(const v of [1,-1]){ q([-e,b,v*e],[e,b,v*e],[e,1,v*e],[-e,1,v*e],M); q([v*e,b,-e],[v*e,b,e],[v*e,1,e],[v*e,1,-e],O); f.tri([v*e,1,-e],[v*e,1,e],[v*e,1.62,0],O);      // quattro muri e i due timpani
    q([-.56,.93,v*.6],[.56,.93,v*.6],[.56,1.66,0],[-.56,1.66,0],v>0?R:S);
    for(const x of [-.3,.3]) q([x-.07,.5,v*.506],[x+.07,.5,v*.506],[x+.07,.8,v*.506],[x-.07,.8,v*.506],F); q([-.07,0,v*.506],[.07,0,v*.506],[.07,.55,v*.506],[-.07,.55,v*.506],P);
    q([v*.506,.45,-.12],[v*.506,.45,.12],[v*.506,.8,.12],[v*.506,.8,-.12],F); }
  return f.fine();
}
/* pino a ombrello (Toscana): tronco lungo e nudo che si apre in tre rami, chioma larga e piatta. Qui la faccia di sotto c'è: dalla telecamera bassa si vede. Largo e alto quanto il pino, non copre più pista di lui */
function ombrello(){
  const f=new Forma().tronco(4,.28), r=rnd(13), n=9, giu=new T.Color(0x1f4a22), mezzo=new T.Color(0x3f7a35), su=new T.Color(0x6a9f45), legno=new T.Color(0x7a5536);
  for(let k=0;k<3;k++){ const a=k*2.1+.4, x=1.35*Math.cos(a), z=1.35*Math.sin(a), px=-.16*Math.sin(a), pz=.16*Math.cos(a), A=[px,3.6,pz], B=[-px,3.6,-pz], C=[x,5.3,z], D=[0,4.2,0]; f.tri(A,C,B,legno); f.tri(B,C,D,legno); f.tri(D,C,A,legno); }
  const giro=(R,y,b)=>[...Array(n)].map((_,i)=>{ const a=(i+b)*2*Math.PI/n, q=R*(.9+.1*r()); return [q*Math.cos(a),y+.22*r(),q*Math.sin(a)]; }), orlo=giro(2.45,5.05,0), alto=giro(1.85,6.5,.5);
  for(let i=0;i<n;i++){ const j=(i+1)%n, t=.92+.16*r(), m=mezzo.clone().multiplyScalar(t), s=su.clone().multiplyScalar(t);
    f.tri([0,4.75,0],orlo[i],orlo[j],giu); f.tri(orlo[i],alto[i],orlo[j],m,s,m); f.tri(orlo[j],alto[i],alto[j],m,s,s); f.tri(alto[i],[0,7.6,0],alto[j],s); }
  return f.fine();
}
/* cipresso: una fiamma stretta, scura in basso */
function cipresso(){
  const f=new Forma().tronco(1,.2), n=8, r=rnd(21), giu=new T.Color(0x1c4425), su=new T.Color(0x3f7740), giri=[[.45,.4],[1.6,.85],[3.6,.92],[5.7,.6]].map(([y,R],k)=>[...Array(n)].map((_,i)=>{ const a=(i+k*.5)*2*Math.PI/n, q=R*(.9+.2*r()); return [q*Math.cos(a),y,q*Math.sin(a)]; })), c=k=>giu.clone().lerp(su,k);
  for(let i=0;i<n;i++){ const j=(i+1)%n; for(let k=0;k<3;k++){ const A=giri[k], B=giri[k+1], a=c(k*.27), b=c(k*.27+.27); f.tri(A[i],B[i],A[j],a,b,a); f.tri(A[j],B[i],B[j],a,b,b); } f.tri(giri[3][i],[0,7.7,0],giri[3][j],c(.81),c(1),c(.81)); }
  return f.fine();
}
const TONDA=[[0,4.3,0,2.35,.98]], MAZZI=[[-.35,4,.2,1.95,.9],[1.15,3.6,-.7,1.35,.9],[.25,5.5,-.25,1.45,.9],[-.7,3.5,-1.2,1.2,.9]];
const FORME=[pino, ()=>latifoglia(TONDA,3), ()=>latifoglia(MAZZI,9)];
const BOSCHI={ toscana:[ombrello, ()=>latifoglia(TONDA,3,0x4f5f3a,0xa3b07c), ()=>latifoglia(MAZZI,9), cipresso],      // la tonda in grigio-verde è un ulivo; la quarta forma prende il posto di una parte della prima
  neve:[()=>pino(true), ()=>latifoglia(TONDA,3,0x8fa5ab,0xeef4f6), ()=>latifoglia(MAZZI,9,0x8fa5ab,0xeef4f6)],
  deserto:[cactus, ()=>masso([[0,.5,0,1.9,.7]],3), ()=>masso([[-.6,.5,.2,1.5,.8],[1.1,.2,-.5,1.0,.8]],9)],
  dune:[()=>cespuglio([[0,.4,0,1.5,.75]],5), ()=>cespuglio([[-.6,.4,.2,1.3,.8],[.9,.3,-.5,1.1,.8],[.2,.3,1,.9,.8]],9), pino],
  autunno:[pino, ()=>latifoglia(TONDA,3,0x7a3d14,0xe0872a), ()=>latifoglia(MAZZI,9,0x7c2f16,0xd9a02c)] };

/* IL BOSCO: alberi = [x, y, grandezza]. I dadi di ogni albero si tirano una volta: coi cursori un albero cambia aspetto, mai posto.
   vesti(latifoglie, varieta) rifà i pezzi e restituisce alla scheda video quelli vecchi. La varietà toglie altezza e non ne aggiunge: nessun albero copre più pista di prima */
export function piantaBosco(alberi,ambiente){
  const forme=BOSCHI[ambiente]||FORME;
  const r=rnd(77), dadi=alberi.map(([x,y,s])=>[x,y,s,r(),r(),r(),r(),r(),r()]), G=new T.Group(); let ora='', tutto=false;
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,shadowSide:T.FrontSide}), p=new T.Vector3(), q=new T.Quaternion(), e=new T.Euler(), k=new T.Vector3();      // ombra fatta con le facce verso il sole: le forme sotto sono aperte
  G.vesti=(latifoglie,varieta)=>{ if(ora===(ora=latifoglie+'|'+varieta)) return;
    for(const z of [...G.children]){ G.remove(z); for(const I of z.children){ I.geometry.dispose(); I.dispose(); } }
    const specie=forme.map(()=>[]); for(const d of dadi) specie[d[3]>=latifoglie?(forme[3]&&d[3]*613%1<.4?3:0):d[3]*997%1<.45?1:2].push(d);
    specie.forEach((lista,n)=>{ if(lista.length) G.add(aZone(forme[n](),mat,lista,([x,y,s,,a,b,c,d,h],m,col)=>{
      const V=varieta, largo=s*(1-.3*V*c), alto=s*(1-.45*V*b); e.set((d-.5)*.16*V,a*2*Math.PI,(h-.5)*.16*V);
      m.compose(p.set(x,HmR(x,y),-y),q.setFromEuler(e),k.set(largo,alto,largo));
      const luce=1+V*.5*(h-.5); col.setRGB(luce*(1+V*(n?1.1:.7)*(d-.4)),luce,luce*(1-V*.5*(d-.5))); })); }); G.intero(tutto); };      // da verde freddo a verde giallo, da scuro a chiaro
  G.intero=si=>{ tutto=si; for(const z of G.children) z.intero(si); };
  return G;
}
