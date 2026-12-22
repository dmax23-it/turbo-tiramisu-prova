import * as T from '../vendor/three.module.js';
import { N, RL, RCURV, minX, minY, maxX, maxY, inTerra, gripFondo } from './pista.js';

/* =====================================================================
   IL SUOLO DELLA VISTA 3D: grana, macchie e striscia gommata
   La pista è un'immagine con pochi pixel per metro: da vicino sembra plastica liscia. Ingrandirla costerebbe memoria, soprattutto sul telefono.
   Qui la scheda video moltiplica il colore per una piccola immagine di rumore (256×256) ripetuta all'infinito, a due misure diverse: il dettaglio non finisce mai.
   ===================================================================== */

/* valori dei tre cursori, letti direttamente dalla scheda video */
export const SUOLO={ grana:{value:0}, macchie:{value:0}, gommata:{value:0}, rumore:{value:null} };

/* rosso = granelli, verde = macchie larghe, blu = macchie medie. Si ripete senza giunture perché i punti oltre il bordo sono quelli dall'altra parte */
function immagineRumore(){
  const n=256, c=document.createElement('canvas'); c.width=c.height=n; const x=c.getContext('2d'), d=x.createImageData(n,n); let s=7;
  const r=()=>(s=(s*16807)%2147483647)/2147483647, A=[...Array(64)].map(r), B=[...Array(1024)].map(r), k=t=>t*t*(3-2*t);
  const liscio=(a,w,u,v)=>{ const i=Math.floor(u), j=Math.floor(v), f=k(u-i), h=k(v-j), q=(p,o)=>a[(o%w)*w+p%w]; return (q(i,j)*(1-f)+q(i+1,j)*f)*(1-h)+(q(i,j+1)*(1-f)+q(i+1,j+1)*f)*h; };
  for(let j=0;j<n;j++) for(let i=0;i<n;i++) d.data.set([255*r(),255*liscio(A,8,i/32,j/32),255*liscio(B,32,i/8,j/8),255],4*(j*n+i));
  x.putImageData(d,0,0); const t=new T.CanvasTexture(c); t.wrapS=t.wrapT=T.RepeatWrapping; t.anisotropy=1; return t;
}

/* STRISCIA GOMMATA: dove passano tutti l'asfalto si copre di gomma e diventa scuro. Più scuro in curva e nei 50 m prima, dove si frena.
   Ogni punto della griglia del terreno sa tre cose: quanta gomma c'è lì, quanto è di lato rispetto alla traiettoria e a che metro del giro è.
   Con le ultime due la scheda video stira il rumore LUNGO la marcia: striature, come le lasciano le gomme. Solo figura, il grip non cambia */
const LARGA=2.7;      // m dalla traiettoria a cui la gomma finisce
function gommaInPista(){
  const W=Math.ceil(maxX-minX)+2, H=Math.ceil(maxY-minY)+2, vicino=new Int32Array(W*H).fill(-1), dist=new Float32Array(W*H).fill(1e9), piega=RCURV.map(k=>Math.min(1,Math.abs(k)*45)), R=LARGA+2, forza=new Float32Array(N); let m=0;
  for(let i=2*N-1;i>=0;i--){ m=Math.max(piega[i%N],m-1/50); forza[i%N]=inTerra(i%N)||gripFondo(i%N,0)<1?0:0.45+0.55*m; }          // all'indietro: la curva "si vede" 50 m prima
  for(let i=0;i<N;i++){ const [x,y]=RL[i];      // per ogni metro quadro, il punto di traiettoria più vicino
    for(let b=Math.floor(y-minY-R);b<=y-minY+R;b++) for(let a=Math.floor(x-minX-R);a<=x-minX+R;a++){ if(a<0||b<0||a>=W||b>=H) continue; const d=Math.hypot(a+minX-x,b+minY-y); if(d<dist[b*W+a]){ dist[b*W+a]=d; vicino[b*W+a]=i; } } }
  return (x,y,g,k)=>{ const a=Math.round(x-minX), b=Math.round(y-minY), c=a<0||b<0||a>=W||b>=H?-1:vicino[b*W+a]; if(c<0) return;
    let i=c, d=1e9; for(let q=c-3;q<=c+3;q++){ const o=(q+N)%N, e=Math.hypot(x-RL[o][0],y-RL[o][1]); if(e<d){ d=e; i=o; } }
    const A=RL[(i-1+N)%N], B=RL[(i+1)%N], l=Math.hypot(B[0]-A[0],B[1]-A[1])||1, tx=(B[0]-A[0])/l, ty=(B[1]-A[1])/l, ux=x-RL[i][0], uy=y-RL[i][1];
    g[3*k]=forza[i]; g[3*k+1]=ty*ux-tx*uy; g[3*k+2]=i+tx*ux+ty*uy; };
}

/* aggiunge due righe al programma della scheda video che colora il terreno. "grigio" riconosce l'asfalto dal colore (poco saturo e scuro): l'erba ingiallisce a chiazze, l'asfalto no */
function colora(h){
  Object.assign(h.uniforms,{uGrana:SUOLO.grana,uMacchie:SUOLO.macchie,uGommata:SUOLO.gommata,uRumore:SUOLO.rumore});
  h.vertexShader=h.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 gomma; varying vec3 vGomma; varying vec2 vMondo;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGomma=gomma; vMondo=(modelMatrix*vec4(position,1.)).xz;');
  h.fragmentShader=h.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uRumore; uniform float uGrana,uMacchie,uGommata; varying vec3 vGomma; varying vec2 vMondo;').replace('#include <map_fragment>',`#include <map_fragment>
  { vec3 a=texture2D(uRumore,vMondo/8.).rgb-.5, b=texture2D(uRumore,mat2(.8,.6,-.6,.8)*vMondo/61.).rgb-.5; vec3 c=diffuseColor.rgb;
    float hi=max(c.r,max(c.g,c.b)), lo=min(c.r,min(c.g,c.b)), sat=smoothstep(.35,.6,(hi-lo)/max(hi,.001)), grigio=(1.-sat)*(1.-smoothstep(.12,.3,hi)), verde=step(c.r,c.g)*step(c.b,c.g)*sat;
    c*=1.+uGrana*(.8*a.r+.45*a.b);
    float m=b.g+.5*b.b; c*=1.+uMacchie*m*(.65-.35*grigio); c.r*=1.+uMacchie*verde*1.1*max(0.,m+.1);
    vec2 dx=dFdx(vGomma.yz), dy=dFdy(vGomma.yz);      // quanto cambia da un pixel al vicino: va calcolato fuori dall'if
    if(uGommata*grigio*vGomma.x>.004&&abs(vGomma.y)<LARGA){      // le striature si calcolano solo dove c'è gomma: è la parte che costa di più
      float q=vGomma.y/LARGA, ruote=exp(-pow((abs(vGomma.y)-.85)/.5,2.));      // le due ruote: più scuro a 85 cm dal centro
      vec2 A=vec2(1./7.,1./150.), B=vec2(1./2.3,1./60.); float righe=textureGrad(uRumore,vGomma.yz*A,dx*A,dy*A).b+.6*textureGrad(uRumore,vGomma.yz*B,dx*B,dy*B).b;      // rumore stirato: pochi centimetri di lato, metri in lungo
      c*=1.-min(.7,uGommata*vGomma.x*(1.-q*q)*(.35+.45*ruote)*(.35+1.05*righe))*grigio; } diffuseColor.rgb=max(c,0.); }`.replaceAll('LARGA',LARGA.toFixed(1)));
}
/* solo grana e macchie, per cordoli e righe: senza l'attributo "gomma" la scheda video legge zero, cioè niente striscia gommata */
export const soloGrana=materiale=>{ materiale.onBeforeCompile=colora; };
/* da chiamare una volta per pista, sul terreno già montato */
export function vestiSuolo(pezzi){
  SUOLO.rumore.value||=immagineRumore(); const gomma=gommaInPista(), p=new T.Vector3();
  for(const o of pezzi){ o.updateMatrixWorld(true); const P=o.geometry.attributes.position, g=new Float32Array(3*P.count); if(!o.userData.senzaGomma) for(let k=0;k<P.count;k++){ p.fromBufferAttribute(P,k).applyMatrix4(o.matrixWorld); gomma(p.x,-p.z,g,k); }
    o.geometry.setAttribute('gomma',new T.BufferAttribute(g,3)); o.material.onBeforeCompile=colora; }
}
