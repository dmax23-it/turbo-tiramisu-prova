import * as T from '../vendor/three.module.js';

/* =====================================================================
   BAGLIORE: l'alone attorno a ciò che è luce propria (sole, luci di stop, scintille, UFO)
   La prova grezza del 16 dicembre 2026 disegnava tutta la scena su una tela a parte e poi la rielaborava a piena grandezza: da 1,6 a 9 ms, con dentro anche l'occlusione ambientale.
   Qui:
   1. la scena si disegna come sempre, sullo schermo, e per ultimo, nello stesso passaggio, ci si somma l'alone calcolato sull'immagine PRIMA (un ritardo di 1/60 s su una macchia sfocata non si vede).
      Sommarlo dopo, sull'immagine già finita, costringe la scheda video a posare e riprendere tutto lo schermo: misurato, costava più del resto del gioco
   2. si copia l'immagine finita, le si toglie l'alone appena sommato (se no si alimenterebbe da solo) e si tengono solo i punti più chiari di quanto possa mai essere una cosa
      illuminata dal sole. La curva dei toni (vista3d.js) ferma i bianchi illuminati a circa 0,97: sopra ci arrivano solo le luci vere, quindi gomme bianche, cordoli e nuvole non si accendono
   3. quei punti si rimpiccioliscono più volte e si risale sommando: un alone largo e morbido che costa poco, perché lavora su un sedicesimo dei punti o meno
   Con la forza a 0 non succede niente di tutto questo: l'immagine è quella di sempre
   ===================================================================== */
const PASSI=5;
const VS='varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
/* l'alone già pronto da sommare: cinque letture sfumate. Serve uguale in due posti: per sommarlo e per toglierlo */
const ALONE=(t,u,p)=>`(.7*(1.-exp(-f*.2*(texture2D(${t},${u}).rgb+texture2D(${t},${u}+${p}).rgb+texture2D(${t},${u}-${p}).rgb+texture2D(${t},${u}+vec2(${p}.x,-${p}.y)).rgb+texture2D(${t},${u}+vec2(-${p}.x,${p}.y)).rgb))))`;
const quadro=(frag,uniforms,o={})=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 u; uniform sampler2D t; uniform vec2 p; uniform float f;\n'+frag,uniforms:{t:{value:null},p:{value:new T.Vector2()},f:{value:1},...uniforms},depthTest:false,depthWrite:false,toneMapped:false,...o});
let B=null;
function crea(){
  const S=new T.Scene(), C=new T.OrthographicCamera(-1,1,1,-1,0,1), Q=new T.Mesh(new T.PlaneGeometry(2,2)); Q.frustumCulled=false; S.add(Q);
  /* il primo passo riduce a un quarto: quattro letture a cavallo di 2×2 punti coprono tutti i 16, così una scintilla sottile non si accende e spegne */
  const chiari=quadro('uniform sampler2D vecchio; uniform vec2 pv; vec3 k(vec2 o){ vec3 h='+ALONE('vecchio','(u+o*p)','pv')+'; vec3 c=clamp((texture2D(t,u+o*p).rgb-h)/(1.-h),0.,1.); return c*smoothstep(.975,1.,max(c.r,max(c.g,c.b))); } void main(){ gl_FragColor=vec4((k(vec2(-1.,-1.))+k(vec2(1.,-1.))+k(vec2(-1.,1.))+k(vec2(1.,1.)))*.25,1.); }',{vecchio:{value:null},pv:{value:new T.Vector2()}});
  const giu=quadro('void main(){ vec3 c=texture2D(t,u).rgb*4.; c+=texture2D(t,u+p).rgb+texture2D(t,u-p).rgb+texture2D(t,u+vec2(p.x,-p.y)).rgb+texture2D(t,u+vec2(-p.x,p.y)).rgb; gl_FragColor=vec4(c/8.,1.); }');
  const TENDA='vec3 c=(texture2D(t,u+vec2(-p.x*2.,0.)).rgb+texture2D(t,u+vec2(p.x*2.,0.)).rgb+texture2D(t,u+vec2(0.,p.y*2.)).rgb+texture2D(t,u+vec2(0.,-p.y*2.)).rgb+2.*(texture2D(t,u+p).rgb+texture2D(t,u-p).rgb+texture2D(t,u+vec2(p.x,-p.y)).rgb+texture2D(t,u+vec2(-p.x,p.y)).rgb))/12.;';
  const su=quadro('void main(){ '+TENDA+' gl_FragColor=vec4(c*f,1.); }',{},{blending:T.AdditiveBlending,transparent:true});
  /* somma «a schermo»: più è chiaro sotto, meno aggiunge. Così l'alone non brucia il cielo.
     L'esponenziale alza le luci piccole (stop, scintille) e frena quelle grandi (il sole) */
  const somma=quadro('void main(){ gl_FragColor=vec4('+ALONE('t','u','p')+',1.); }',{},{transparent:true,blending:T.CustomBlending,blendSrc:T.OneMinusDstColorFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor});
  const velo=new T.Mesh(new T.PlaneGeometry(2,2),somma); velo.frustumCulled=false; velo.renderOrder=1e6;      // l'ultimo pezzo della scena, grande come lo schermo
  return {S,C,Q,chiari,giu,su,somma,velo,w:0,h:0,copia:null,tele:[],altra:null};
}
function misura(w,h){ if(B.w===w&&B.h===h) return; butta(); B.w=w; B.h=h; B.copia=new T.FramebufferTexture(w,h); B.copia.minFilter=B.copia.magFilter=T.LinearFilter;
  for(let k=0;k<PASSI;k++) B.tele.push(new T.WebGLRenderTarget(Math.max(1,w>>(k+2)),Math.max(1,h>>(k+2)),{type:T.HalfFloatType,depthBuffer:false}));
  B.altra=B.tele[0].clone(); }
function butta(){ if(B.copia) B.copia.dispose(); for(const t of B.tele) t.dispose(); if(B.altra) B.altra.dispose(); B.copia=null; B.tele=[]; }
/* scheda video persa e tornata: le tele vecchie non valgono più */
export function dimenticaBagliore(){ if(B){ butta(); B.w=B.h=0; } }

/* disegna la scena e, se forza > 0, il suo alone */
export function disegnaConAlone(R,scena,occhio,forza){
  if(!(forza>0)){ if(B) B.velo.visible=false; return R.render(scena,occhio); }
  const info=R.info, prima=info.autoReset; info.autoReset=false; info.reset();      // il contatore delle prestazioni deve vedere tutto il fotogramma, non solo l'ultimo passaggio
  try{
    B||=crea(); const e=R.domElement, f=forza*3.5; misura(e.width,e.height); if(B.velo.parent!==scena) scena.add(B.velo);
    const L=B.tele, U=B.somma.uniforms, w0=L[0].width, h0=L[0].height; B.velo.visible=true; U.t.value=L[0].texture; U.p.value.set(1/w0,1/h0); U.f.value=f;
    R.render(scena,occhio); R.copyFramebufferToTexture(B.copia);
    const auto=R.autoClear, ombre=R.shadowMap.autoUpdate; R.autoClear=false; R.shadowMap.autoUpdate=false;
    const passa=(mat,tex,w,h,a,forte=1)=>{ B.Q.material=mat; mat.uniforms.t.value=tex; mat.uniforms.p.value.set(1/w,1/h); mat.uniforms.f.value=forte; R.setRenderTarget(a); R.render(B.S,B.C); };
    try{
      /* due tele grandi che si danno il cambio: una ha l'alone sommato adesso, l'altra riceve quello nuovo */
      B.chiari.uniforms.vecchio.value=L[0].texture; B.chiari.uniforms.pv.value.set(1/w0,1/h0); [L[0],B.altra]=[B.altra,L[0]];
      passa(B.chiari,B.copia,B.w,B.h,L[0],f); for(let k=1;k<PASSI;k++) passa(B.giu,L[k-1].texture,L[k-1].width,L[k-1].height,L[k]);
      for(let k=PASSI-1;k>0;k--) passa(B.su,L[k].texture,L[k].width,L[k].height,L[k-1],.9);
    } finally{ R.setRenderTarget(null); R.autoClear=auto; R.shadowMap.autoUpdate=ombre; }
  } finally{ info.autoReset=prima; }
}
