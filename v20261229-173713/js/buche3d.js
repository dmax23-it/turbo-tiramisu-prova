import * as T from '../vendor/three.module.js';
import { stato } from './stato.js';
import { PISTA, CL, TAN, N } from './pista.js';
import { HmR, HbDis, dentroBuca, tipoBuca } from './terreno.js';
import { SUOLO } from './suolo.js';

/* =====================================================================
   BUCHE CON LA PROFONDITÀ (voce 93)
   La fisica abbassa la ruota di 11-17 cm, con lo stesso contorno che si vede (dentroBuca in terreno.js). Il terreno disegnato ha un punto ogni 80 cm: spigolo e parete non ci stanno, e una macchia dipinta resta piatta da ogni angolo.
   Qui sopra ogni buca c'è un quadrato steso sul terreno. Per ogni punto la scheda video segue lo sguardo in giù a piccoli passi finché tocca il fondo (si chiama "parallasse"):
   così la parete vicina copre il fondo, quella lontana si vede, e tutto cambia mentre ti avvicini, senza aggiungere triangoli.
   La figura aggiunge solo profondità: la guida la fa terreno.js. Vale per le piste con bucheVere; nella riserva 2D resta la vernice.
   ===================================================================== */
const LATO=2.1;      // lato del quadrato di ogni buca, in raggi
export const FONDE={ quanto:.5 };      // cursore «Buche: profondità visibile», 0-1
const uFonda={value:0}, uPassi={value:20}, uSole={value:new T.Vector3(0,1,0)}, uForma={value:null};
const centro=(s,l)=>{ const i=Math.floor(s)%N; return [CL[i][0]-TAN[i][1]*l, CL[i][1]+TAN[i][0]*l]; };
const lista=()=>PISTA.bucheVere?(PISTA.rilievi||[]).filter(r=>r.tipo==='buche').flatMap(r=>r.lista):[];

/* SEI SAGOME già scavate, una accanto all'altra (192×192 punti l'una). Calcolarle qui una volta e poi solo leggerle costa alla scheda video molto meno che rifare i conti a ogni passo */
function sagome(){
  const K=192, W=K*6, d=new Uint16Array(W*K*4), H=T.DataUtils.toHalfFloat, dado=(x,y)=>{ const f=Math.sin(x*127.1+y*311.7)*43758.5453; return f-Math.floor(f); }, li=(a,b,x)=>{ x=Math.max(0,Math.min(1,(x-a)/(b-a))); return x*x*(3-2*x); };
  const ru=(x,y)=>{ const i=Math.floor(x), j=Math.floor(y), f=li(0,1,x-i), g=li(0,1,y-j); return (dado(i,j)*(1-f)+dado(i+1,j)*f)*(1-g)+(dado(i,j+1)*(1-f)+dado(i+1,j+1)*f)*g; };
  /* sassi: ogni punto guarda il centro più vicino (una cella ogni 16 cm); torna quanto sporge, da 0 a 1 */
  const sasso=(x,y,s)=>{ const u=x/.16+50, v=y/.16+50; let m=9, h=0; for(let a=-1;a<2;a++) for(let b=-1;b<2;b++){ const i=Math.floor(u)+a, j=Math.floor(v)+b, q=Math.hypot(i+dado(i+s,j)-u,j+dado(i,j+s*3)-v); if(q<m){ m=q; h=dado(i+7,j+s); } } return h>.45?(h-.45)*1.8*(1-li(.25,.55,m)):0; };
  for(let s=0;s<6;s++){
    for(let j=0;j<K;j++) for(let i=0;i<K;i++){ const x=((i+.5)/K-.5)*LATO*1.6, y=((j+.5)/K-.5)*LATO*1.6, r=Math.hypot(x,y), a=Math.atan2(y,x);
      /* il contorno della fisica, sbriciolato: morsi larghi e briciole piccole, se no gli spigoli sembrano ritagliati */
      const dentro=dentroBuca(s,1.6,x,y)+.16*(ru(x*4+20,y*4+s*7+20)-.5)+.07*(ru(x*11+50,y*11+s*9+50)-.5);
      const giu=dentro<=0?0:Math.max(.1,.22*li(0,.10,dentro)+.62*li(.05,.17,dentro)+.16*li(.1,.4,dentro)-.2*sasso(x,y,s)*li(.05,.12,dentro));
      let crepa=0; for(let z=0;z<6;z++){ const e=a-(z+.8*dado(z,s+40))/6*2*Math.PI, w=Math.atan2(Math.sin(e),Math.cos(e)), lunga=.2+.4*dado(z,s+30); if(dentro<.03&&dentro>-lunga&&Math.abs(w)<.6) crepa=Math.max(crepa,(1-li(.008,.026,Math.abs(w*r+.1*(ru(r*7+z*9,s+3)-.5))))*(1+dentro/lunga)); }
      const k=4*(j*W+s*K+i); d[k]=H(giu); d[k+1]=H(dentro); d[k+2]=H(crepa); d[k+3]=H(1); } }
  const t=new T.DataTexture(d,W,K,T.RGBAFormat,T.HalfFloatType); t.minFilter=t.magFilter=T.LinearFilter; t.needsUpdate=true; return t;
}
/* maglia = la griglia del terreno disegnato (vista3d.js); sole = da dove arriva la luce */
export function creaBuche(S,maglia,sole){
  const L=lista(); if(!L.length) return null;
  uForma.value||=sagome();
  const M=maglia, pos=[], nor=[], loc=[], dat=[], ix=[], n=14;
  /* quota: la più alta tra terreno disegnato e quota vera, se no il quadrato sparirebbe sotto i triangoli larghi */
  const quota=(x,y)=>{ const u=Math.max(0,Math.min(M.W-1.001,(x-M.x0)/M.dx)), v=Math.max(0,Math.min(M.H-1.001,(y-M.y0)/M.dy)), i=Math.floor(u), j=Math.floor(v), f=u-i, g=v-j, Z=(a,b)=>M.z[b*M.W+a];
    return Math.max(Z(i,j)*(1-f)*(1-g)+Z(i+1,j)*f*(1-g)+Z(i,j+1)*(1-f)*g+Z(i+1,j+1)*f*g, HmR(x,y)+HbDis(x,y))+.012; };
  for(const [s,l,ra,p] of L){ const [x,y]=centro(s,l), R0=ra*LATO/2, o=pos.length/3;
    for(let b=0;b<=n;b++) for(let a=0;a<=n;a++){ const u=(a/n*2-1)*R0, v=(b/n*2-1)*R0; pos.push(x+u,quota(x+u,y+v),-(y+v)); nor.push(0,1,0); loc.push(u,v); dat.push(ra,p,tipoBuca(s,l)); }      // l'ultimo numero = quale delle sei sagome, sempre la stessa per ogni buca
    for(let b=0;b<n;b++) for(let a=0;a<n;a++){ const k=o+b*(n+1)+a; ix.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1); } }
  const g=new T.BufferGeometry(); for(const [nome,v,q] of [['position',pos,3],['normal',nor,3],['loc',loc,2],['dat',dat,3]]) g.setAttribute(nome,new T.Float32BufferAttribute(v,q)); g.setIndex(ix);
  const m=new T.MeshLambertMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6}); m.onBeforeCompile=scava;
  const o=new T.Mesh(g,m); o.receiveShadow=true; o.renderOrder=-5;      // prima dei segni neri e delle ombre di contatto, che ci passano sopra
  /* passi secondo la qualità grafica (20, 14, 9): sulla leggera niente ombra dell'orlo */
  o.onBeforeRender=()=>{ uSole.value.copy(sole).normalize(); uFonda.value=.12*FONDE.quanto; uPassi.value=stato.dprMax>=2?20:stato.dprMax>=1.5?14:9; };
  S.add(o); return o;
}
/* quanto affonda in più la ruota DISEGNATA in quel punto, in metri: segue la profondità visibile, con la stessa rampa della fisica */
let per=null, punti=[];
export function affondo(x,y){
  if(per!==PISTA){ per=PISTA; punti=lista().map(([s,l,ra])=>[...centro(s,l),ra,tipoBuca(s,l)]); }
  let g=0; if(FONDE.quanto) for(const [a,b,ra,k] of punti) if(Math.hypot(x-a,y-b)<ra) g=Math.max(g,Math.min(1,dentroBuca(k,ra,x-a,y-b)/.22));
  return .10*FONDE.quanto*g;
}
/* il programma della scheda video. vLoc = metri dal centro della buca; vDat = raggio, profondità vera, quale sagoma */
function scava(h){
  Object.assign(h.uniforms,{uSole,uFonda,uPassi,uForma,uRumore:SUOLO.rumore});
  h.vertexShader=h.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 loc; attribute vec3 dat; varying vec2 vLoc; varying vec3 vDat,vMo;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLoc=loc; vDat=dat; vMo=(modelMatrix*vec4(position,1.)).xyz;');
  h.fragmentShader=h.fragmentShader.replace('#include <common>',`#include <common>
uniform vec3 uSole; uniform float uFonda; uniform sampler2D uRumore; uniform int uPassi; varying vec2 vLoc; varying vec3 vDat,vMo;
uniform sampler2D uForma;
/* forma = immagine preparata una volta sola (qui sotto): x = quanto è scavato lì (0 niente, 1 il fondo), y = metri dentro l'orlo, z = crepe attorno */
vec3 forma(vec2 p){ vec2 q=clamp(p/(vDat.x*${LATO.toFixed(2)})+.5,.004,.996); return textureLod(uForma,vec2((floor(vDat.z)+q.x)/6.,q.y),0.).rgb; }
float fondo(vec2 p){ return -(uFonda+vDat.y)*forma(p).r; }
`).replace('#include <color_fragment>',`#include <color_fragment>
{ vec3 V=normalize(vMo-cameraPosition); V.y=min(V.y,-.03); vec2 dir=vec2(V.x,-V.z)/-V.y, p=vLoc; float P=uFonda+vDat.y, d0=forma(p).g;
  vec3 L=normalize(vec3(uSole.x,-uSole.z,uSole.y)); vec3 gr=texture2D(uRumore,vMo.xz*.45).rgb;
  if(d0>0.){ float z=0., q=P*1.1/float(uPassi);
    for(int k=0;k<uPassi;k++){ if(z<=fondo(p)) break; z-=q; p+=dir*q; }
    for(int k=0;k<4;k++){ q*=.5; float s=z<=fondo(p)?1.:-1.; z+=s*q; p-=s*dir*q; }      // si dimezza il passo per trovare il punto giusto
    float e=.02, f=fondo(p); vec3 n=normalize(vec3(fondo(p-vec2(e,0))-fondo(p+vec2(e,0)),fondo(p-vec2(0,e))-fondo(p+vec2(0,e)),2.*e));
    /* ombra dell'orlo: dal punto si risale verso il sole, tenuto più basso del vero perché dall'alto l'ombra resti leggibile */
    float ombra=1.; if(uPassi>12) for(int k=1;k<=7;k++){ float t=float(k)*.06; ombra=min(ombra,1.-smoothstep(0.,.015,fondo(p+L.xy*t)-(f+L.z*.38*t))); }
    float giu=clamp(-f/P,0.,1.), chiuso=mix(1.,.30+.6*smoothstep(0.,.4,forma(p).g),giu), luce=.24+.76*max(0.,dot(n,L))*ombra/max(.25,L.z);
    vec3 parete=mix(vec3(.17,.167,.16),vec3(.035,.034,.033),smoothstep(.05,.6,giu)), sassi=mix(vec3(.026,.024,.021),vec3(.088,.079,.067),.35*gr.r+.65*gr.b);
    diffuseColor.rgb=mix(parete,sassi,smoothstep(.62,.8,giu))*luce*chiuso; diffuseColor.a=smoothstep(0.,.05,d0);
  } else {      // attorno: un filo chiaro dove l'asfalto si è scheggiato, e le crepe che partono dagli spigoli
    float br=(1.-smoothstep(.01,.12,-d0))*smoothstep(.25,.5,gr.b+.35*gr.r)*.4, cr=forma(p).b*.85; diffuseColor.rgb=mix(vec3(.25,.243,.23),vec3(.02),step(br,cr)); diffuseColor.a=max(br,cr); if(diffuseColor.a<.01) discard; } }`);
}
