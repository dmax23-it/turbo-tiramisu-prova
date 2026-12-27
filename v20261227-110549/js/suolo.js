import * as T from '../vendor/three.module.js';
import { N, CL, TAN, RL, RCURV, HALF, KERBW, GRASSW, minX, minY, maxX, maxY, inTerra, gripFondo, mezza } from './pista.js';

/* =====================================================================
   IL SUOLO DELLA VISTA 3D: grana, macchie e striscia gommata
   La pista è un'immagine con pochi pixel per metro: da vicino sembra plastica liscia. Ingrandirla costerebbe memoria, soprattutto sul telefono.
   Qui la scheda video moltiplica il colore per una piccola immagine di rumore (256×256) ripetuta all'infinito, a due misure diverse: il dettaglio non finisce mai.
   ===================================================================== */

/* valori dei tre cursori, letti direttamente dalla scheda video */
export const SUOLO={ tinta:new Float32Array([1,1,1]), grana:{value:0}, macchie:{value:0}, gommata:{value:0}, rumore:{value:null}, vissuto:{value:0},
  /* RIFLESSO RADENTE. L'asfalto è ruvido, ma visto di striscio riflette quasi tutto: lontano prende il colore dell'orizzonte, verso il sole basso fa la scia, e ogni avvallamento cambia l'angolo e si vede.
     riflesso = forza, granaRif = quanta grana ci resta dentro, orizzonte = colore riflesso, buche = 1 sulle piste senza paesaggio (vista3d.js li riempie in luceUI3D) */
  riflesso:{value:0}, granaRif:{value:0}, orizzonte:{value:new T.Color()}, buche:{value:0} };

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

/* ASFALTO VISSUTO: ogni punto del terreno vicino alla strada sa quanti metri è di lato dal centro, a che metro del giro è e quanto è larga la mezza strada lì (0 = lontano, niente).
   Con questi la scheda video disegna i giunti tra una stesa e l'altra, i rappezzi, le crepe, lo sporco ai bordi e l'erba consumata accanto all'asfalto. Solo figura, il grip non cambia */
function postoInStrada(){
  const W=Math.ceil(maxX-minX)+2, H=Math.ceil(maxY-minY)+2, vicino=new Int32Array(W*H).fill(-1), dist=new Float32Array(W*H).fill(1e9), R=HALF+KERBW+Math.min(GRASSW,8);
  for(let i=0;i<N;i++){ const [x,y]=CL[i]; for(let b=Math.max(0,Math.floor(y-minY-R));b<=Math.min(H-1,y-minY+R);b++) for(let a=Math.max(0,Math.floor(x-minX-R));a<=Math.min(W-1,x-minX+R);a++){ const d=Math.hypot(a+minX-x,b+minY-y); if(d<dist[b*W+a]){ dist[b*W+a]=d; vicino[b*W+a]=i; } } }
  return (x,y,g,k)=>{ const a=Math.round(x-minX), b=Math.round(y-minY), c=a<0||b<0||a>=W||b>=H?-1:vicino[b*W+a]; if(c<0) return;
    let i=c, d=1e9; for(let q=c-3;q<=c+3;q++){ const o=(q+N)%N, e=Math.hypot(x-CL[o][0],y-CL[o][1]); if(e<d){ d=e; i=o; } }
    const [tx,ty]=TAN[i], ux=x-CL[i][0], uy=y-CL[i][1]; if(d>R||inTerra(i)) return; g[3*k]=tx*uy-ty*ux; g[3*k+1]=i+tx*ux+ty*uy; g[3*k+2]=mezza(i); };
}

/* aggiunge due righe al programma della scheda video che colora il terreno. "grigio" riconosce l'asfalto dal colore (poco saturo e scuro): l'erba ingiallisce a chiazze, l'asfalto no */
function colora(h){ h.uniforms.uTinta={value:SUOLO.tinta};      // il verde dell'ora, più caldo sull'erba che sugli alberi (vista3d.js)
 
  Object.assign(h.uniforms,{uGrana:SUOLO.grana,uMacchie:SUOLO.macchie,uGommata:SUOLO.gommata,uRumore:SUOLO.rumore,uVissuto:SUOLO.vissuto,uRiflesso:SUOLO.riflesso,uGranaRif:SUOLO.granaRif,uOrizzonte:SUOLO.orizzonte,uBuche:SUOLO.buche});
  h.vertexShader=h.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 gomma,strada; varying vec3 vGomma,vStrada; varying vec2 vMondo;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGomma=gomma; vStrada=strada; vMondo=(modelMatrix*vec4(position,1.)).xz;');
  h.fragmentShader=h.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uRumore; uniform float uGrana,uMacchie,uGommata,uVissuto,uRiflesso,uGranaRif,uBuche; uniform vec3 uOrizzonte; float lucido=0.; varying vec3 vGomma,vStrada;\nvec3 dado(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }\n/* riga larga 2w a distanza d, con f = metri per pixel: da lontano sbiadisce invece di lampeggiare */ float riga(float d,float w,float f){ return clamp((w-d)/f+.5,0.,1.)*min(1.,2.*w/f); } varying vec2 vMondo;').replace('#include <map_fragment>',`#include <map_fragment>
  { vec3 a=texture2D(uRumore,vMondo/8.).rgb-.5, b=texture2D(uRumore,mat2(.8,.6,-.6,.8)*vMondo/61.).rgb-.5; vec3 c=diffuseColor.rgb;
    float hi=max(c.r,max(c.g,c.b)), lo=min(c.r,min(c.g,c.b)), sat=smoothstep(.35,.6,(hi-lo)/max(hi,.001)), grigio=(1.-sat)*(1.-smoothstep(.12,.3,hi)), verde=step(c.r,c.g)*step(c.b,c.g)*sat;
    c*=1.+uGrana*(.8*a.r+.45*a.b);
    float m=b.g+.5*b.b; c*=1.+uMacchie*m*(.65-.35*grigio); c.r*=1.+uMacchie*verde*1.1*max(0.,m+.1);
    vec2 dx=dFdx(vGomma.yz), dy=dFdy(vGomma.yz);      // quanto cambia da un pixel al vicino: va calcolato fuori dall'if
    if(uGommata*grigio*vGomma.x>.004&&abs(vGomma.y)<LARGA){      // le striature si calcolano solo dove c'è gomma: è la parte che costa di più
      float q=vGomma.y/LARGA, ruote=exp(-pow((abs(vGomma.y)-.85)/.5,2.));      // le due ruote: più scuro a 85 cm dal centro
      vec2 A=vec2(1./7.,1./150.), B=vec2(1./2.3,1./60.); float righe=textureGrad(uRumore,vGomma.yz*A,dx*A,dy*A).b+.6*textureGrad(uRumore,vGomma.yz*B,dx*B,dy*B).b;      // rumore stirato: pochi centimetri di lato, metri in lungo
      c*=1.-min(.7,uGommata*vGomma.x*(1.-q*q)*(.35+.45*ruote)*(.35+1.05*righe))*grigio; }
    float fl=max(fwidth(vStrada.x),.0001), fs=max(fwidth(vStrada.y),.0001);      // fuori dall'if anche questi
    if(uVissuto>0.&&vStrada.z>2.){ float lat=vStrada.x, s=vStrada.y, al=abs(lat), mz=vStrada.z, V=uVissuto;
      if(grigio>.02){ vec3 p=c; float corsia=mz*2./3.;
        p*=1.+.10*V*(dado(vec2(floor((lat+mz)/corsia),7.)).x-.3);      // ogni stesa ha il suo grigio
        p*=1.-.32*V*riga(abs(al-mz/3.),.035,fl)*(.55+.9*a.g+.5);      // giunti tra le stese
        vec2 q=vec2(s/19.,(lat+mz)/corsia), id=floor(q); vec3 h=dado(id+3.);
        if(h.x<.34){ vec2 m=vec2(19.,corsia), lung=vec2(.13+.27*h.y,.26+.2*h.z), centro=vec2(.5+(.36-lung.x)*(h.z*2.-1.),.5); vec2 e=(abs(q-id-centro)-lung)*m; float d=max(e.x,e.y), f=max(fl,fs), dentro=clamp(-d/f+.5,0.,1.);
          p*=mix(1.,fract(h.y*7.)<.7?.60+.14*h.z:1.38,dentro*V); p*=1.-.5*V*riga(abs(d),.045,f); }      // rappezzi: di solito più scuri, col bordo sigillato a catrame
        /* crepe: una per il lungo e una di traverso in certe caselle di 23 m; serpeggiano col rumore e sfumano alle estremità */
        vec2 z=vec2(s/23.,(lat+mz)/corsia), iz=floor(z), r=z-iz; vec3 w=dado(iz+41.); float storta=.55*b.g+.22*a.b+.07*a.g, fuma=smoothstep(.02,.2,r.x)*smoothstep(.98,.8,r.x);
        if(w.x<.5) p*=1.-.42*V*fuma*riga(abs((r.y-.25-.5*w.y)*corsia+storta),.022,fl);
        if(w.z<.4) p*=1.-.42*V*smoothstep(0.,.25,min(r.y,1.-r.y)+.12*w.y)*riga(abs((r.x-.2-.6*w.y)*23.+storta),.022,fs);
        float orlo=smoothstep(mz-2.1,mz-.15,al+1.6*a.g+.8*b.b); p=mix(p,vec3(.155,.125,.085)*(.8+.6*a.r),orlo*.5*V);      // terra portata dal vento sui bordi
        c=mix(c,p,grigio); }
      if(verde>.01){ float u=1.-smoothstep(.1,2.4,al-mz+1.5*a.g+1.2*b.b), z=smoothstep(.12,.32,b.g+.5*a.b); c=mix(c,vec3(.17,.125,.055)*(.8+.7*a.r),verde*V*min(.85,.75*u*u+.28*z)); c*=1.+.16*V*verde*a.b; } }      // erba consumata accanto all'asfalto e a chiazze
    /* quanto è lucido questo punto. "netto" = quanto è chiaro senza la grana: gommata, crepe e rappezzi scuri riflettono meno, se no il riflesso li cancellerebbe */
    if(uRiflesso>0.){ float netto=clamp(c.g/max(.2,1.+uGrana*(.8*a.r+.45*a.b))/max(diffuse.g*.065,.001),.3,1.3);
      /* LA GRANA NEL RIFLESSO. Un granello più piccolo di un punto dello schermo si accende e si spegne a ogni fotogramma. Qui non è mai più piccolo di un punto e mezzo: di vicino è quello vero (3 cm), più lontano si passa
         via via a granelli grandi il doppio, dissolvendo gli uni negli altri. Si contano i metri di asfalto che stanno in un punto, nella direzione schiacciata dalla vista di taglio. Il rumore ha media zero: niente fasce */
      vec2 px=dFdx(vMondo), py=dFdy(vMondo); float L=log2(max(1.,max(length(px),length(py))*1.5/.031)), i=floor(L), t=L-i, m=8.*exp2(i);
      float g=mix(textureGrad(uRumore,vMondo/m,px/m,py/m).r,textureGrad(uRumore,vMondo/m*.5+.37,px/m*.5,py/m*.5).r,t)-.5; g/=sqrt(t*t+(1.-t)*(1.-t));
      lucido=grigio*max(0.,1.+uGranaRif*1.05*g*(1.-.85*smoothstep(.6,3.6,L))+.9*b.g)*netto;
      if(uBuche>0.) lucido*=mix(1.,smoothstep(.35,.95,netto),uBuche); }      // il fondo di una buca non vede l'orizzonte: dove il disegno è scuro il riflesso si spegne, se no la buca si leggerebbe meno
    diffuseColor.rgb=max(c,0.); }`.replaceAll('LARGA',LARGA.toFixed(1))).replace('#include <opaque_fragment>',`
  if(lucido>.01){ vec3 V=normalize(vViewPosition); float F=pow(1.-clamp(dot(normal,V),0.,1.),6.);      // legge di Fresnel: quasi niente a picco, tutto di striscio
    if(uBuche>0.){ vec3 su=(viewMatrix*vec4(0.,1.,0.,0.)).xyz; lucido*=mix(1.,clamp(dot(normal,directLight.direction)/max(dot(su,directLight.direction),.05),0.,1.4),uBuche); }      // i fianchi in ombra di una conca restano in ombra
    vec3 M=normalize(V+directLight.direction); float s=.5*pow(max(dot(normal,M),0.),28.);      // la scia. directLight è il sole già moltiplicato per l'ombra: all'ombra sparisce
    float luce=clamp(directLight.color.g/max(directionalLights[0].color.g,.001),0.,1.);      // sotto un'auto o un albero manca anche buona parte di quel cielo
    outgoingLight=mix(outgoingLight,uOrizzonte,min(.9,uRiflesso*lucido*F*(.3+.7*luce)))+uRiflesso*lucido*F*s*directLight.color*.32; }
  #include <opaque_fragment>`);
}
/* solo grana e macchie, per cordoli e righe: senza l'attributo "gomma" la scheda video legge zero, cioè niente striscia gommata */
export const soloGrana=materiale=>{ materiale.onBeforeCompile=colora; };
/* da chiamare una volta per pista, sul terreno già montato */
export function vestiSuolo(pezzi,vissuto=false){
  SUOLO.rumore.value||=immagineRumore(); const gomma=gommaInPista(), posto=vissuto?postoInStrada():null, p=new T.Vector3();
  for(const o of pezzi){ o.updateMatrixWorld(true); const P=o.geometry.attributes.position, g=new Float32Array(3*P.count), v=posto&&!o.userData.senzaGomma?new Float32Array(3*P.count):null; if(!o.userData.senzaGomma) for(let k=0;k<P.count;k++){ p.fromBufferAttribute(P,k).applyMatrix4(o.matrixWorld); gomma(p.x,-p.z,g,k); if(v) posto(p.x,-p.z,v,k); }
    o.geometry.setAttribute('gomma',new T.BufferAttribute(g,3)); if(v) o.geometry.setAttribute('strada',new T.BufferAttribute(v,3)); o.material.onBeforeCompile=colora; }
}
