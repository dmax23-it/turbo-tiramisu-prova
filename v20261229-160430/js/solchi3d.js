import * as T from '../vendor/three.module.js';
import { stato } from './stato.js';
import { PISTA, GRASS, GRAVEL, TERRA, terrainAt } from './pista.js';
import { HmR, HbDis } from './terreno.js';
import { AMB, tintaSolco } from './vista2d.js';
import { SUOLO, soloGrana } from './suolo.js';

/* =====================================================================
   SOLCHI SU SABBIA, ERBA E TERRA BATTUTA (voce 105): tre modi di disegnare la stessa traccia, da confrontare
   1 = LUCE FINTA: un nastro steso sul terreno. Il fondo è piatto, ma i fianchi rispondono al sole come se fossero inclinati; i bordi di terra smossa sono in rilievo vero.
   2 = PROFONDITÀ CALCOLATA: due soli triangoli per tratto; per ogni punto la scheda video segue lo sguardo finché tocca il fondo, come nelle buche (buche3d.js).
       Il solco è uguale per tutta la sua lunghezza, quindi il conto si fa solo di traverso: pochi passi.
   3 = TERRENO TAGLIATO: il suolo sopra il solco si buca davvero (stencil: una maschera che dice alla scheda video "qui il terreno non c'è") e sotto c'è un canale con fondo e pareti veri.
   Solo figura: la fisica e il grip non leggono niente di qui.
   ===================================================================== */
export const SOLCHI={modo:0, fondi:.6};      // di serie il 3 (LUCE.solchi in vista3d.js), scelto da Lorenzo il 28 dicembre 2026: «C ovunque». 0 = i segni di prima
// cursori «Solchi fuori pista: metodo» e «Solchi: profondità»
const MAX=3000;      // tratti di ruota tenuti a terra (circa 600 m di strada con due file); poi si riscrivono i più vecchi
const uCamera={value:new T.Vector2(1,4000)}, uSole={value:new T.Vector3(0,1,0)}, uPassi={value:12};
const caso=(x,y)=>{ const f=Math.sin(x*12.9898+y*78.233)*43758.5453; return f-Math.floor(f); }, mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k), lin=h=>{ const c=new T.Color(h); return [c.r,c.g,c.b]; };
/* rumore morbido lungo il solco (v in metri): bozzi lunghi circa un metro più un po' di grana, non denti di sega */
const bozzo=(v,n)=>{ const u=v/.9+n*17.3, i=Math.floor(u), f=u-i, e=f*f*(3-2*f); return .75*(caso(i,n)*(1-e)+caso(i+1,n)*e)+.25*caso(v*3.1,n+.5); };
/* il peso sulla ruota fa la profondità: 1 = un quarto dell'auto, cioè la ruota da ferma. Non scende sotto 0,3 (il solco interno resta leggibile) né sale sopra 1,5 */
export const pressa=p=>p===undefined?1:Math.max(.3,Math.min(1.5,Math.pow(Math.max(0,p)/.25,.8)));
export const molle=t=>t===GRASS||t===GRAVEL||t===TERRA;

/* che cosa fa ogni fondo. b = altezza dei bordi, d = profondità, a = mezza larghezza (metri); k = quanto la gomma scava: 0 rotola, 1 striscia o pattina forte */
let per=null, F={};
function fondi(){ if(per===PISTA) return F; per=PISTA; const A=AMB(), g=lin(A.ghiaia3[0]), e=lin(A.erba[1]), sabbioso=PISTA.ambiente==='neve'||PISTA.ambiente==='deserto';
  const sabbia=(chiaro,sotto)=>k=>({suolo:chiaro,b:.06+.05*k,d:.08+.06*k,a:.15+.05*k,al:1,bordo:mix(chiaro,[1,1,1],.10),fondo:mix(chiaro,sotto,.42+.15*k)});
  F={ [GRAVEL]:sabbia(g,tintaSolco(GRAVEL,[.23,.16,.085])),
    [GRASS]:sabbioso?sabbia(e,tintaSolco(GRASS,[.075,.048,.022])):k=>({suolo:e,b:.006+.03*k,d:.012+.058*k,a:.13+.05*k,al:.42+.5*k,bordo:mix(e,tintaSolco(GRASS,[.075,.048,.022]).map(v=>v*1.7),.35+.5*k),fondo:mix(mix(e,[.42,.46,.20],.45),tintaSolco(GRASS,[.075,.048,.022]),Math.min(1,k*1.6))}),      // rotolando l'erba si piega e riflette di più: striscia chiara. Strisciando si strappa: terra
    [TERRA]:k=>({suolo:lin(0xa2673c),b:.011+.021*k,d:.017+.037*k,a:.13+.07*k,al:.5+.4*k,bordo:lin(0xb98050),fondo:mix(lin(0x74452a),lin(0xb07a4e),k)}) };      // rotolando la compatta (più scura); strisciando gratta via la crosta e scopre quella chiara
  return F; }

/* righe di traverso: [distanza dal centro in mezze larghezze, + metri in fuori, quota (in bordi), pendenza finta, trasparenza, 0 colore del bordo / 1 del fondo] */
const RIGA=[[-1,-.17,0,-.45,0,0],[-1,-.07,1,-.1,1,0],[-1,.015,.1,1.1,1,1],[-1,.07,.05,0,1,1],[1,-.07,.05,0,1,1],[1,-.015,.1,-1.1,1,1],[1,.07,1,.1,1,0],[1,.17,0,.45,0,0]];
const CANALE=[[-1,0,0,1.2],[-1,.05,-1,.25],[1,-.05,-1,-.25],[1,0,0,-1.2]];

function buffer(nv){ const g=new T.BufferGeometry(); for(const [n,q] of [['position',3],['normal',3],['color',4]]) g.setAttribute(n,new T.BufferAttribute(new Float32Array(MAX*2*nv*q),q)); return g; }
function strisce(g,nv,coppie){ const I=new Uint32Array(MAX*coppie.length*6); let q=0; for(let k=0;k<MAX;k++) for(const [a,b] of coppie){ const o=2*nv*k; I.set([o+a,o+nv+a,o+b, o+b,o+nv+a,o+nv+b],q); q+=6; } g.setIndex(new T.BufferAttribute(I,1)); g.userData={nv,per:coppie.length*6}; }
const steso={transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,vertexColors:true,side:T.DoubleSide};
function monta(G,modo){
  const o=new T.Group(), M={modo,o,k:0,letti:0,fini:new Map(),pezzi:[]}, metti=(g,m,ord)=>{ const e=new T.Mesh(g,m); e.frustumCulled=false; e.receiveShadow=true; e.renderOrder=ord; g.setDrawRange(0,0); o.add(e); M.pezzi.push(e); return e; };
  if(modo===2){ const g=buffer(2); g.setAttribute('sol',new T.BufferAttribute(new Float32Array(MAX*4*4),4)); g.setAttribute('lato',new T.BufferAttribute(new Float32Array(MAX*4*4),4)); g.setAttribute('orlo',new T.BufferAttribute(new Float32Array(MAX*4*3),3)); strisce(g,2,[[0,1]]);
    const m=new T.MeshLambertMaterial(steso); m.onBeforeCompile=scava; metti(g,m,-4); M.nastro=g; }
  else { const g=buffer(8); strisce(g,8,[[0,1],[1,2],[5,6],[6,7]]); const m=new T.MeshLambertMaterial({...steso,side:T.FrontSide}); soloGrana(m);      // solo le facce rivolte a chi guarda: il fianco interno del bordo vicino è nascosto dal bordo stesso, e disegnandolo si vedeva un tratteggio
    metti(g,m,-4); M.nastro=g;
    /* metodo 1: prima tutti i fondi, poi tutti i bordi. Mescolati tratto per tratto, il fondo finiva sopra il bordo vicino e si vedeva un tratteggio */
    if(modo===1){ const f=new T.BufferGeometry(); for(const n in g.attributes) f.setAttribute(n,g.attributes[n]); strisce(f,8,[[2,3],[3,4],[4,5]]); f.setDrawRange(0,0); metti(f,m,-4.5); } }
  G.base.renderOrder=-41; G.ground.renderOrder=-40;      // il terreno per primo: la maschera del metodo 3 si confronta con lui
  if(modo===3){ const c=buffer(4); strisce(c,4,[[0,1],[1,2],[2,3]]); M.canale=c; const mk=buffer(2); strisce(mk,2,[[0,1]]); M.maschera=mk;
    /* tre passaggi, dopo il terreno e prima di tutto il resto: 1) segna dove il solco si vede; 2) lì cancella la distanza del terreno; 3) disegna il canale solo lì */
    const st={stencilWrite:true,stencilRef:1}, off={polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,side:T.DoubleSide};
    metti(mk,new T.MeshBasicMaterial({...st,...off,stencilFunc:T.AlwaysStencilFunc,stencilZPass:T.ReplaceStencilOp,colorWrite:false,depthWrite:false}),-30);
    const via=new T.MeshBasicMaterial({...st,stencilFunc:T.EqualStencilFunc,depthFunc:T.AlwaysDepth,vertexColors:true,side:T.DoubleSide}); /* non "infinito": 3 metri più in là lungo lo sguardo. Basta a far passare il canale, e dove il canale finisce (sotto la gomma) resta la terra scura invece del cielo */
    via.onBeforeCompile=h=>{ h.uniforms.uCamera=uCamera; h.fragmentShader='uniform vec2 uCamera;\n'+h.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\nfloat zv=1./gl_FragCoord.w+3.; gl_FragDepth=min(1.,uCamera.y/(uCamera.y-uCamera.x)*(1.-uCamera.x/zv));'); };
    metti(mk,via,-29).onBeforeRender=(R,S,C)=>uCamera.value.set(C.near,C.far);
    const fm=new T.MeshLambertMaterial({...st,stencilFunc:T.EqualStencilFunc,vertexColors:true,side:T.DoubleSide}); soloGrana(fm); metti(c,fm,-28); }      // soloGrana: la stessa grana del terreno intorno, se no sembra plastica
  G.S.add(o); return M; }
function smonta(G){ const M=G.solchi; if(!M) return; M.S.remove(M.o); for(const e of M.pezzi){ e.geometry.dispose(); e.material.dispose(); } G.solchi=null; }

/* la più alta tra il terreno disegnato (una maglia larga) e la quota vera: più bassi, i nastri sparirebbero sotto i triangoli */
function quota(M,x,y){ const u=Math.max(0,Math.min(M.W-1.001,(x-M.x0)/M.dx)), v=Math.max(0,Math.min(M.H-1.001,(y-M.y0)/M.dy)), i=Math.floor(u), j=Math.floor(v), f=u-i, g=v-j, Z=(a,b)=>M.z[b*M.W+a];
  return Math.max(Z(i,j)*(1-f)*(1-g)+Z(i+1,j)*f*(1-g)+Z(i,j+1)*(1-f)*g+Z(i+1,j+1)*f*g,HmR(x,y)+HbDis(x,y))+.012; }
const segna=(g,k,r)=>{ const nv=g.userData.nv; for(const n in g.attributes){ const a=g.attributes[n]; a.addUpdateRange((2*k+r)*nv*a.itemSize,nv*a.itemSize); a.needsUpdate=true; } };
/* una riga di traverso (r=0 inizio, 1 fine) del tratto k. q = {x,y,nx,ny, s: quanto è marcata qui (0 = la traccia comincia), c: scavo, terr} */
function riga(G,M,k,r,q){
  const f=fondi()[q.terr](q.c), forte=SOLCHI.fondi/.6, b=f.b*q.s*forte*q.p, d=f.d*q.s*forte*q.p, dado=n=>bozzo(q.v||0,n), ombra=Math.min(1.5,Math.sqrt(d/.07));      // ombra: quanto i fianchi sembrano ripidi; cresce ancora oltre i 10 cm, così il peso si legge
  if(f.al<1) f.al=Math.min(1,f.al*(.6+.4*q.p)); f.a*=.9+.1*q.p;      // erba e terra: la ruota scarica sfiora, quella carica segna anche di colore
  const scrivi=(g,i,fuori,z,pend,col,al)=>{ const n=(2*k+r)*g.userData.nv+i, X=q.x+q.nx*fuori, Y=q.y+q.ny*fuori, l=Math.hypot(1,pend), A=g.attributes; A.position.setXYZ(n,X,quota(G.maglia,X,Y)+z,-Y); A.normal.setXYZ(n,q.nx*pend/l,1/l,-q.ny*pend/l); A.color.setXYZW(n,col[0],col[1],col[2],al); return n; };
  if(M.modo===2){ const g=M.nastro, L=f.a+.28; for(let i=0;i<2;i++){ const n=scrivi(g,i,i?L:-L,0,0,f.fondo,f.al*q.s); g.attributes.sol.setXYZW(n,i?L:-L,f.a,b,d); g.attributes.lato.setXYZW(n,q.nx,-q.ny,q.v||0,0); g.attributes.orlo.setXYZ(n,...f.bordo); } segna(g,k,r); return; }
  const orlo=m=>f.a+.05*Math.min(1.2,q.p)*(q.terr===TERRA?.5:1)*(dado(m>0?41:40)-.5)*2*Math.min(1,d/.04);      // il taglio stesso va un po' in dentro e in fuori, ogni lato per conto suo: nastro, canale e maschera usano lo stesso conto
  RIGA.forEach(([m,o,z,p,al,sotto],i)=>{ const sm=al?1:.65+.8*dado(i), t=.45+1.1*dado(i+9), c=sotto?f.fondo:f.bordo; scrivi(M.nastro,i,m*(orlo(m)+(sotto?0:.045*(dado(i+30)-.35)))+o*sm,z*b*t,p*ombra,sotto&&M.modo===1&&Math.abs(p)>1?c.map(v=>v*(1-.33*ombra)):sotto?c:c.map(v=>v*(.92+.16*dado(i+20))),al*f.al*q.s*(sotto||b>.004?1:0)); }); segna(M.nastro,k,r);
  if(M.modo===3){ CANALE.forEach(([m,o,z,p],i)=>scrivi(M.canale,i,m*orlo(m)+o,z*d,p*ombra,mix(f.suolo,f.fondo,f.al).map(v=>v*(i===0||i===3?1-.4*ombra:1)),1)); segna(M.canale,k,r); for(let i=0;i<2;i++) scrivi(M.maschera,i,i?orlo(1):-orlo(-1),0,0,f.fondo.map(v=>v*.6),1); segna(M.maschera,k,r); }
}
/* aggiunge i tratti nuovi. lista = skids di vista2d.js; dove(x,y,h,ruota,Tc) = il punto sotto la ruota disegnata */
export function solchi(G,lista,sparite,dove,sole,punte=[]){
  if(G.solchi&&G.solchi.S!==G.S||G.solchi&&G.solchi.modo!==SOLCHI.modo||G.solchi&&G.solchi.fondi!==SOLCHI.fondi) smonta(G);
  if(!SOLCHI.modo) return; const M=G.solchi||=Object.assign(monta(G,SOLCHI.modo),{fondi:SOLCHI.fondi,S:G.S});      // S: cambiando pista la scena è nuova, e i solchi vanno rimontati lì
  uSole.value.copy(sole).normalize(); uPassi.value=stato.dprMax>=2?14:stato.dprMax>=1.5?10:7; M.letti=Math.max(0,M.letti-sparite);
  if(lista.length<M.letti){ M.letti=0; M.k=0; M.fini.clear(); }
  if(M.letti<lista.length||punte.length) for(const g of new Set(M.pezzi.map(e=>e.geometry))) for(const n in g.attributes) g.attributes[n].clearUpdateRanges();
  for(;M.letti<lista.length;M.letti++){ const [x0,y0,x1,y1,s,i,era,h0,h1,Tc,peso,eraP]=lista[M.letti], terr=terrainAt(x1,y1);
    if(!molle(terr)){ const pr=M.fini.get(x0+','+y0); if(pr&&M.k-pr.n<MAX){ pr.q.s=0; riga(G,M,pr.k,1,pr.q); } M.fini.delete(x0+','+y0); continue; }      // rientrata sul duro: l'ultimo tratto sale a zero invece di finire con un gradino
    /* dritti, le ruote dietro ripassano esattamente su quelle davanti: due solchi uno sull'altro sporcherebbero i bordi. Se la scia è la stessa entro 15 cm (passo × angolo tra marcia e muso) disegna solo quella dietro */
    const L=Math.hypot(x1-x0,y1-y0)||1; if(i<2&&Math.abs(Math.sin(Math.atan2(y1-y0,x1-x0)-h1))*stato.L<.15) continue;
    const A=dove(x0,y0,h0===undefined?h1:h0,i,Tc), B=dove(x1,y1,h1,i,Tc), l=Math.hypot(B[0]-A[0],B[1]-A[1])||1, nx=-(B[1]-A[1])/l, ny=(B[0]-A[0])/l, k=M.k%MAX, chiave=x0+','+y0, pr=M.fini.get(chiave), scavo=v=>Math.max(0,Math.min(1,(v-.34)/.18)), forza=v=>Math.min(1,v/.34);
    let mx=nx, my=ny; const vivo=pr&&M.k-pr.n<MAX; M.fini.delete(chiave);
    if(vivo){ const bx=pr.q.nx+nx, by=pr.q.ny+ny, bl=Math.hypot(bx,by); if(bl>1){ mx=bx/bl; my=by/bl; pr.q.nx=mx; pr.q.ny=my; riga(G,M,pr.k,1,pr.q); } }
    const v0=vivo?pr.q.v:caso(x0,y0)*50; riga(G,M,k,0,{x:A[0],y:A[1],nx:mx,ny:my,s:vivo?forza(era):0,c:scavo(era),terr,v:v0,p:pressa(eraP)});
    const q={x:B[0],y:B[1],nx,ny,s:forza(s),c:scavo(s),terr,v:v0+l,p:pressa(peso)}; riga(G,M,k,1,q); M.fini.set(x1+','+y1,{k,n:M.k,q}); M.k++; }
  if(M.fini.size>256) for(const c of M.fini.keys()){ M.fini.delete(c); if(M.fini.size<=128) break; }
  /* le punte: dalla fine dell'ultimo tratto fino sotto la gomma, nei posti che i prossimi tratti riscriveranno */
  let p=0; for(const [x0,y0,x1,y1,s,i,,,h1,Tc,peso] of punte){ const terr=terrainAt(x1,y1), pr=M.fini.get(x0+','+y0), B=dove(x1,y1,h1,i,Tc); if(!pr||M.k-pr.n>=MAX||!molle(terr)) continue;
    const l=Math.hypot(B[0]-pr.q.x,B[1]-pr.q.y); if(l<.02) continue; const k=(M.k+p++)%MAX; riga(G,M,k,0,pr.q); riga(G,M,k,1,{...pr.q,x:B[0],y:B[1],nx:-(B[1]-pr.q.y)/l,ny:(B[0]-pr.q.x)/l,s:Math.min(1,s/.34),terr,v:pr.q.v+l,p:pressa(peso)}); }
  const n=Math.min(M.k+p,MAX); for(const e of M.pezzi) e.geometry.setDrawRange(0,n*e.geometry.userData.per);
}
/* quanto scende la ruota DISEGNATA nel fondo molle, in metri: poco meno del solco, così il battistrada ci sta dentro */
export function affondaMolle(x,y){ if(!SOLCHI.modo) return 0; const t=terrainAt(x,y); return t===GRAVEL?.04*SOLCHI.fondi/.6:t===TERRA?.008*SOLCHI.fondi/.6:0; }

/* il programma del metodo 2. vSol = metri di traverso, mezza larghezza, altezza dei bordi, profondità; vLato = direzione di traverso nel mondo e metri lungo il solco */
function scava(h){
  Object.assign(h.uniforms,{uSole,uPassi,uRumore:SUOLO.rumore});
  h.vertexShader=h.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 sol,lato; attribute vec3 orlo; varying vec4 vSol,vLato; varying vec3 vOrlo,vMo;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSol=sol; vLato=lato; vOrlo=orlo; vMo=position;');
  h.fragmentShader=h.fragmentShader.replace('#include <common>',`#include <common>
uniform vec3 uSole; uniform sampler2D uRumore; uniform int uPassi; varying vec4 vSol,vLato; varying vec3 vOrlo,vMo;
/* il taglio del solco: quota a x metri dal centro. g = quanto è irregolare qui */
float taglio(float x,float g){ float a=vSol.y+.018*g, q=abs(x); return -vSol.w*(1.-smoothstep(a-.07,a+.01,q))+vSol.z*(1.+.7*g)*smoothstep(a-.01,a+.06,q)*(1.-smoothstep(a+.07,a+.2+.05*g,q)); }
`).replace('#include <color_fragment>',`#include <color_fragment>
{ vec3 V=normalize(vMo-cameraPosition); float giu=max(.06,-V.y), corre=clamp(dot(V.xz,normalize(vLato.xy))/giu,-3.2,3.2), x=vSol.x, g=texture2D(uRumore,vec2(vLato.z*.045,.3+.1*sign(x))).b*2.-1.;
  float alto=vSol.z*1.7, z=alto, passo=(alto+vSol.w+.002)/float(uPassi); x-=corre*alto;      // si parte dalla cima dei bordi e si scende lungo lo sguardo. corre ha un tetto: rasoterra i passi diventavano più larghi del mucchio e lo saltavano (bordo seghettato)
  for(int k=0;k<uPassi;k++){ if(z<=taglio(x,g)) break; z-=passo; x+=corre*passo; }
  for(int k=0;k<4;k++){ passo*=.5; float s=z<=taglio(x,g)?1.:-1.; z+=s*passo; x-=s*corre*passo; }
  float t=taglio(x,g), p=(taglio(x+.012,g)-taglio(x-.012,g))/.024; vec3 n=normalize(vec3(-p*normalize(vLato.xy).x,1.,-p*normalize(vLato.xy).y));
  float lx=dot(uSole.xz,normalize(vLato.xy))/max(.25,uSole.y), om=1.; for(int k=1;k<=4;k++){ float e=float(k)*.05*sign(lx+.0001); om=min(om,1.-smoothstep(0.,.02,taglio(x+e,g)-t-.05*float(k)/max(.2,abs(lx)))); }      // ombra: si risale verso il sole, solo di traverso
  float dentro=1.-smoothstep(vSol.y-.03,vSol.y+.02,abs(x)), luce=mix(.45,1.,om)*clamp(max(0.,dot(n,uSole))/max(.25,uSole.y),.35,1.35);
  luce=mix(max(luce,.74),luce,dentro);      // fuori dal taglio il mucchio è basso: ombre piene lì sembravano fasce grigie accanto al solco
  vec3 gr=texture2D(uRumore,vMo.xz*.6).rgb; diffuseColor.rgb=mix(vOrlo,diffuseColor.rgb,dentro)*luce*(.86+.28*gr.r);
  float bordo=smoothstep(.004,.02,abs(t)+.0); diffuseColor.a*=max(dentro,bordo*step(.003,vSol.z)); if(diffuseColor.a<.01) discard; }`);
}
