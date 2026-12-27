/* I PEZZI PER FARE UN PILOTA (scelta del pilota, 25 dicembre 2026). Una geometria sola coi colori sui vertici: un ordine di disegno a testa, come le parti delle auto.
   y in alto, z verso chi guarda. Unità = circa un metro di pupazzo. */
import * as T from '../../vendor/three.module.js';
export const C={pelle:0xe8a878,pelleR:0xd98560,masc:0xf6ecd8,caffe:0x3a2219,cacao:0x6b4029,neon:0xff6a45,ambra:0xffb347,notte:0x1c2340,petrolio:0x12666b,petrolioS:0x0c4a50,senape:0xf2b52c,grigio:0xdad4c8,grigioS:0x8b867e,nero:0x1a1718,bianco:0xfffaf0,vetro:0x2b4a6e,acciaio:0xaab2ba,cemento:0xb8ada0,cementoS:0x978b7e,arancio:0xff7a1f,patata:0xe2b25c,patataS:0xb98a3e,bordo:0x9c2342,salvia:0x6fae7a,salviaC:0xc9dea6,viola:0x6d3fa0,violaS:0x4c2b75,oro:0xe5b23a,rosso:0xd8322b,rosa:0xf0b9a4,ciano:0x35c4dc,legno:0x7a4626};
export function figura(){
  const pos=[],col=[]; let tri=0;
  const F={
    metti(g,c,o={}){ g=g.index?g.toNonIndexed():g; const m=new T.Matrix4().compose(new T.Vector3(...(o.p||[0,0,0])),new T.Quaternion().setFromEuler(new T.Euler(...(o.r||[0,0,0]))),new T.Vector3(...(o.s||[1,1,1]))); g.applyMatrix4(m); if(F.base) g.applyMatrix4(F.base);      /* base: sposta tutto un gruppo, per esempio l'oggetto in mano */
      const a=g.attributes.position.array; if(m.determinant()<0) for(let i=0;i<a.length;i+=9) for(let j=0;j<3;j++){ const t=a[i+j]; a[i+j]=a[i+3+j]; a[i+3+j]=t; }      /* specchiato: le facce vanno rigirate */
      const k=new T.Color(c); const v=[0,3,6].map(()=>new T.Vector3());
      for(let i=0;i<a.length;i+=9){ v[0].fromArray(a,i);v[1].fromArray(a,i+3);v[2].fromArray(a,i+6); if(v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).length()<1e-7) continue; for(let j=0;j<9;j++) pos.push(a[i+j]); for(let j=0;j<3;j++) col.push(k.r,k.g,k.b); tri++; } return F; },
    palla(c,p,s,n=10,m=7,r){ return F.metti(new T.SphereGeometry(1,n,m),c,{p,s:Array.isArray(s)?s:[s,s,s],r}); },
    scatola(c,p,s,r){ return F.metti(new T.BoxGeometry(...s),c,{p,r}); },
    cil(c,p,r1,r2,h,n=10,r){ return F.metti(new T.CylinderGeometry(r1,r2,h,n),c,{p,r}); },
    /* pelle tesa su anelli [y, mezza larghezza, mezza profondità, avanti]; quadro: 1 tondo, 0.5 quasi scatola */
    anelli(c,A,n=12,quadro=1,o={}){ const g=new T.BufferGeometry(), q=[], pt=(a,i)=>{ const t=(i+.5)/n*2*Math.PI, f=x=>Math.sign(x)*Math.abs(x)**quadro; return [f(Math.sin(t))*a[1],a[0],f(Math.cos(t))*a[2]+(a[3]||0)]; };
      for(let k=0;k<A.length-1;k++) for(let i=0;i<n;i++){ const a=pt(A[k],i),b=pt(A[k],i+1),d=pt(A[k+1],i),e=pt(A[k+1],i+1); q.push(...a,...b,...e,...a,...e,...d); }
      for(const [k,su] of [[0,0],[A.length-1,1]]) for(let i=0;i<n;i++){ const m=[0,A[k][0],A[k][3]||0],a=pt(A[k],i),b=pt(A[k],i+1); q.push(...m,...(su?a:b),...(su?b:a)); }
      g.setAttribute('position',new T.Float32BufferAttribute(q,3)); return F.metti(g,c,o); },
    tubo(c,P,r,n=7,seg=8){ const cu=new T.CatmullRomCurve3(P.map(p=>new T.Vector3(...p))); F.metti(new T.TubeGeometry(cu,seg,r,n,false),c); for(const p of [P[0],P[P.length-1]]) F.palla(c,p,r*1.02,n,4); return F; },
    /* salame a raggio variabile lungo i punti [x,y,z,raggio]; rif = asse di lato, k = quanto è largo rispetto allo spessore */
    serpe(c,P,n=8,rif=[1,0,0],k=1){ const V=P.map(p=>new T.Vector3(p[0],p[1],p[2])), R=new T.Vector3(...rif), an=V.map((v,i)=>{ const t=V[Math.min(i+1,V.length-1)].clone().sub(V[Math.max(i-1,0)]).normalize(), u=R.clone().addScaledVector(t,-R.dot(t)).normalize(), w=t.clone().cross(u); return Array.from({length:n},(_,j)=>{ const a=(j+.5)/n*2*Math.PI; return v.clone().addScaledVector(u,Math.cos(a)*P[i][3]*k).addScaledVector(w,Math.sin(a)*P[i][3]); }); });
      const q=[], t3=(a,b,d)=>{ for(const v of [a,b,d]) q.push(v.x,v.y,v.z); }; for(let i=0;i<an.length-1;i++) for(let j=0;j<n;j++){ const l=(j+1)%n; t3(an[i][j],an[i][l],an[i+1][l]); t3(an[i][j],an[i+1][l],an[i+1][j]); }
      const L=an.length-1; for(let j=0;j<n;j++){ const l=(j+1)%n; t3(V[0],an[0][l],an[0][j]); t3(V[L],an[L][j],an[L][l]); } const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(q,3)); return F.metti(g,c); },
    /* nastro in piedi, visibile dai due lati */
    nastro(c,P,h){ const q=[]; for(let i=0;i<P.length-1;i++){ const [a,b]=[P[i],P[i+1]], A=[a[0],a[1]+h,a[2]], B=[b[0],b[1]+h,b[2]]; q.push(...a,...b,...B,...a,...B,...A, ...b,...a,...B,...B,...a,...A); } const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(q,3)); return F.metti(g,c); },
    /* sagoma piatta con spessore: baffi, sopracciglia */
    sagoma(c,pts,sp,o={},b=.03){ const s=new T.Shape(pts.map(p=>new T.Vector2(...p))); return F.metti(new T.ExtrudeGeometry(s,{depth:sp,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelSegments:1}),c,o); },
    /* toppa sulla palla: gradi in orizzontale e in verticale (0 = dritto davanti, + = destra / alto) */
    toppa(c,p,s,[x0,x1],[y0,y1],n=10,m=5){ const g=Math.PI/180; return F.metti(new T.SphereGeometry(1,n,m,(90+x0)*g,(x1-x0)*g,(90-y1)*g,(y1-y0)*g),c,{p,s}); },
    quanti:()=>pos.length,
    /* [più basso, più alto, più largo] di quello che si è disegnato da «da» in poi */
    limiti(da){ let a=1e9,b=-1e9,l=0; for(let i=da;i<pos.length;i+=3){ a=Math.min(a,pos[i+1]); b=Math.max(b,pos[i+1]); l=Math.max(l,Math.hypot(pos[i],pos[i+2])); } return [a,b,l]; },
    fine(mat){ const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('color',new T.Float32BufferAttribute(col,3)); g.computeVertexNormals(); const m=new T.Mesh(g,mat); m.castShadow=m.receiveShadow=true; m.userData.tri=tri; return m; } };
  return F; }
export const due=f=>{f(-1);f(1);};
