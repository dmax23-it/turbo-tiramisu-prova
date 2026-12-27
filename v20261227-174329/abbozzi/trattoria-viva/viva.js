/* IL TITOLO VIVO: la trattoria in 3D vero, con l'ora del giorno, la pioggia, la «i» stanca e l'auto del giocatore parcheggiata davanti.
   Pagina di prova: usa le auto del gioco (carrozzeria.js) ma non ne modifica niente.
   PERCHÉ COSTA POCO: se non si muove nulla non si ridisegna. Lavora solo quando cambia l'ora, sfarfalla la «i» o piove. */
import * as T from '../../vendor/three.module.js';
import { P, CARS, carPreset, fabbrica, cedimento } from '../../js/parametri.js';
import { creditoHTML } from '../../js/importate.js';
import { costruisciAuto } from '../../js/carrozzeria.js';
import { stato } from '../../js/stato.js';
import { gommaDi } from '../../js/cliente/assetto.js';
import { cerchioSerie } from '../../js/cerchi.js';
import { montaTrattoria } from './scena.js';
import { creaSchermi } from './schermi.js';
import { scrivi, scriviTutto } from './bacheca/plastica.js';
import { pennaTutto, tieniPenna } from './biro/penna.js';
import { METEO, NOMI, faseLuna, quantaLuna, nomeLuna, oreSole, momento, aCaso, meteoA, doveSono } from './tempo.js';

const $=id=>document.getElementById(id), Q=new URLSearchParams(location.search), C=h=>new T.Color(h), caso=(a=0,b=1)=>a+Math.random()*(b-a);
const fermo=matchMedia('(prefers-reduced-motion: reduce)').matches;      // chi ha chiesto meno movimento al dispositivo: niente sfarfallio né gocce

/* la stessa curva dei toni del gioco (vista3d.js): così vernice e luci sono quelle che si vedono in pista */
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',
  'vec3 CustomToneMapping( vec3 color ) { color*=toneMappingExposure; float m=max(color.r,max(color.g,color.b)); vec3 c=mix(color,1.-.09/max(color-.4,.001),step(.7,color)); return m>.7?mix(color*(1.-.09/(m-.4))/m,c,.6):c; }');

const R=new T.WebGLRenderer({canvas:$('gl'),antialias:true,preserveDrawingBuffer:Q.has('foto')});
R.toneMapping=T.CustomToneMapping; R.toneMappingExposure=1.06; R.shadowMap.enabled=true; R.shadowMap.type=T.PCFShadowMap; R.shadowMap.autoUpdate=false;
const S=new T.Scene(), cam=new T.PerspectiveCamera(34,1.6,.1,400), specchio=new T.PerspectiveCamera(); S.fog=new T.Fog(0x3a3350,45,150);
await Promise.all([document.fonts.load('40px Bacheca'),document.fonts.load('40px "Bacheca Stretta"'),document.fonts.load('40px Macchina'),document.fonts.load('700 40px Macchina')]);      // le scritte della facciata si dipingono una volta sola: il font deve esserci già
const pezzi=montaTrattoria(T,S), casa=S.children.slice();

/* ---- I QUATTRO MOMENTI. cielo: colori dall'orizzonte in su. chiave: sole o luna, quella che fa le ombre. verde: quanto prati e colline prendono il colore del giorno ---- */
const ORE={
 alba:{cielo:['#ffe0a6','#fbbd93','#dca3b4','#97a6d2','#5478b8'],emi:['#cfcbea','#a58c78',1.3],chiave:['#ffc18c',2.5,-28,10,13],nebbia:'#dcb6ac',verde:.75,neon:1,lampione:['#ffb866',0],dentro:.5,vetri:.9,stelle:0,fari:0,astro:['#fff0c4','#ffb870',.9],fondo:'#8f7a6c',vela:.35},
 giorno:{cielo:['#dcecf2','#c4e0ee','#9ccbe8','#6fb0e0','#3f86c9'],emi:['#d8ebff','#b8a684',1.9],chiave:['#fff1d6',3.4,16,24,20],nebbia:'#cfe2ea',verde:1,neon:0,lampione:['#ffb866',0],dentro:0,vetri:.52,stelle:0,fari:0,astro:['#ffffff','#ffffff',0],fondo:'#cdb992',vela:0},
 tramonto:{cielo:['#ffe08a','#ffbe62','#ff9a5e','#ee8478','#9a6fa8'],emi:['#ecc0b4','#94664a',1.6],chiave:['#ffb066',3.4,28,9.5,12],nebbia:'#d8946c',verde:.6,neon:1,lampione:['#ffb866',150],dentro:.8,vetri:1,stelle:.12,fari:0,astro:['#fff6c8','#ff9a3a',1],fondo:'#7a4a42',vela:.35},
 notte:{cielo:['#2d4470','#1d2f57','#132143','#0b152e','#050a19'],emi:['#6f92e0','#222c48',1.15],chiave:['#a4c0ff',1.7,-16,22,16],nebbia:'#16223c',verde:0,neon:1,lampione:['#b8d0ff',360],dentro:.62,vetri:1,stelle:1,fari:1,astro:['#eef3ff','#8fb0ff',.5],fondo:'#141829',vela:1}};
let vero=null;      // il meteo vero, quando c'è
const adesso=()=>{ const d=new Date(); return momento(d.getHours()+d.getMinutes()/60,vero?oreSole(d,...vero.dove):oreSole(d)); };      // alba e tramonto seguono la stagione: a dicembre il sole va giù prima delle cinque
/* dove sta il sole o la luna SULLO SCHERMO, per formato (−1…1): si vede solo dove c'è cielo libero. Di giorno è alto, fuori dal quadro */
const ASTRO={mac:{alba:[-.82,.23],tramonto:[.2,.3],notte:[-.8,.74]},v:{alba:[-.72,.86],tramonto:[.72,.86],notte:[.72,.86]},o:{alba:[-.88,.72],tramonto:[-.22,.84],notte:[-.86,.72]}};

/* ---- cielo, astro, stelle ---- */
const uC={c:{value:ORE.notte.cielo.map(C)}};
const cielo=new T.Mesh(new T.SphereGeometry(150,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:uC,vertexShader:'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader:'uniform vec3 c[5]; varying vec3 v; void main(){ float e=degrees(asin(clamp(normalize(v).y,0.,1.))); vec3 k=mix(c[0],c[1],smoothstep(0.,5.,e)); k=mix(k,c[2],smoothstep(5.,13.,e)); k=mix(k,c[3],smoothstep(13.,26.,e)); k=mix(k,c[4],smoothstep(26.,60.,e)); gl_FragColor=vec4(k,1.);\n#include <colorspace_fragment>\n}'})); S.add(cielo);
const alone=(()=>{ const c=document.createElement('canvas'); c.width=c.height=128; const x=c.getContext('2d'), g=x.createRadialGradient(64,64,0,64,64,64); [[0,'rgba(255,255,255,1)'],[.18,'rgba(255,255,255,.55)'],[.45,'rgba(255,255,255,.16)'],[1,'rgba(255,255,255,0)']].forEach(([a,k])=>g.addColorStop(a,k)); x.fillStyle=g; x.fillRect(0,0,128,128); return new T.CanvasTexture(c); })();
const bagliore=(k)=>{ const s=new T.Sprite(new T.SpriteMaterial({map:alone,color:k,blending:T.AdditiveBlending,transparent:true,depthWrite:false,fog:false,toneMapped:false})); return s; };
const astro=new T.Mesh(new T.CircleGeometry(1,40),new T.MeshBasicMaterial({fog:false,toneMapped:false,transparent:true})), corona=bagliore(0xffffff); S.add(astro,corona);
/* LA LUNA CON LA SUA FASE: un disco che si comporta da palla illuminata di lato. uF = fase (0 nuova, 0,5 piena) */
const luna=new T.Mesh(new T.CircleGeometry(1,48),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uF:{value:faseLuna()},uA:{value:1},uSud:{value:1}},vertexShader:'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader:`uniform float uF,uA,uSud; varying vec2 p; float m(vec2 c,float r){ return smoothstep(r,r*.55,length(p-c)); }
void main(){ float r=length(p); vec3 n=vec3(p,sqrt(max(0.,1.-r*r))); float a=6.28318*uF; vec2 lato=vec2(cos(.32),sin(.32))*sin(a)*uSud; float l=smoothstep(-.02,.1,dot(n,vec3(lato,-cos(a))));
  float mari=.13*(m(vec2(-.32,.3),.42)+m(vec2(.2,.38),.3)+m(vec2(-.42,-.15),.34)+m(vec2(.42,.05),.24)); vec3 k=mix(vec3(.2,.27,.42),vec3(.95,.97,1.)-mari,l); gl_FragColor=vec4(k,uA*mix(.32,1.,l)*smoothstep(1.,.96,r)); }`})); S.add(luna);
/* NUVOLE low poly: palle schiacciate a gruppi. Non sfumano, crescono: trasparenti si vedrebbero le palle una dentro l'altra */
const nuvole=(()=>{ const L=[], P=[[-72,44,1],[-34,55,.8],[6,50,1.1],[44,58,.9],[82,45,1.2],[-100,30,1.1],[-52,29,.7],[24,36,.75],[62,32,.9],[110,32,1.2],[-12,38,.6],[-84,60,1.2],[-14,68,1.2],[30,70,1.3],[70,72,1.3],[-50,73,1.2],[-20,46,1.3],[-62,34,1.3],[32,47,1.2],[70,40,1.3],[-92,46,1.4],[12,60,1.4],[96,58,1.4],[-42,62,1.3],[52,72,1.4],[-6,30,1.1]];
  P.forEach(([x,y,k],n)=>{ for(let i=0;i<7;i++){ const u=(i-3)/3; L.push([x+u*13*k+caso(-1,1),y*.84-3+(1-u*u)*3*k+caso(-.6,.6),-88+caso(-4,4),(6.5-3.2*Math.abs(u))*k*caso(.85,1.1),n]); } });
  const o=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({color:0xffffff,flatShading:true,roughness:1,fog:false}),L.length), q=new T.Object3D(); o.frustumCulled=false; S.add(o);
  o.userData.quante=n=>{ o.visible=n>.01; if(o.visible) L.forEach(([x,y,z,r,g],i)=>{ const k=T.MathUtils.clamp(n*26-g,0,1); q.position.set(x,y,z); q.scale.set(r*1.25*k+.0001,r*.62*k+.0001,r*k+.0001); q.updateMatrix(); o.setMatrixAt(i,q.matrix); }); o.instanceMatrix.needsUpdate=true; }; return o; })();
const stelle=(()=>{ const p=[]; for(let i=0;i<260;i++){ const a=caso(0,6.28), e=caso(.08,1.3); p.push(Math.cos(a)*Math.cos(e)*142,Math.sin(e)*142,Math.sin(a)*Math.cos(e)*142); } const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); return new T.Points(g,new T.PointsMaterial({color:0xdfe6ff,size:2.2,sizeAttenuation:false,transparent:true,fog:false,toneMapped:false,depthWrite:false})); })(); S.add(stelle);

/* ---- luci. Sempre le stesse, spente = intensità 0: accenderle e spegnerle davvero costringerebbe a ricompilare i materiali, cioè uno scatto ---- */
const emi=new T.HemisphereLight(0xffffff,0xffffff,1), chiave=new T.DirectionalLight(0xffffff,1); chiave.castShadow=true; chiave.shadow.mapSize.set(2048,2048); Object.assign(chiave.shadow.camera,{left:-20,right:20,top:18,bottom:-14,far:90}); chiave.shadow.bias=-.0006; S.add(emi,chiave);
const lampione=new T.SpotLight(0xffb866,0,34,.95,.7,1.7); lampione.position.set(6.7,8.5,5.5); lampione.target.position.set(2.6,0,2.4); lampione.castShadow=true; lampione.shadow.mapSize.set(1024,1024); lampione.shadow.bias=-.0006; S.add(lampione,lampione.target);
const punto=(c,i,d,x,y,z)=>{ const p=new T.PointLight(c,0,d,1.6); p.position.set(x,y,z); p.userData.i=i; S.add(p); return p; };
const interni=[punto(0xffa552,26,11,-4.1,2,-1.6),punto(0xffa552,26,11,3.9,2,-1.6),punto(0xffb060,20,9,0,1.6,-1.8)], luceNeon=punto(0xff6a45,55,17,0,6.3,-1.8);
const fari=[-1,1].map(()=>{ const f=new T.SpotLight(0xfff1d2,0,26,.42,.6,1.5), b=bagliore(0xfff0cc); b.scale.setScalar(.8); b.material.depthTest=false; b.renderOrder=9; return {f,b}; });

/* ---- l'insegna in tre strati: scritta dipinta (sempre), neon senza la seconda «i», e la seconda «I» da sola, che si accende per conto suo ---- */
/* le tre immagini le dipinge insegna/dipingi.py, con lettere nostre; lì è scritto anche dove va la «I» */
const W=1680, dipinta=async n=>{ const t=await new T.TextureLoader().loadAsync(`insegna/${n}.png`); t.colorSpace=T.SRGBColorSpace; t.anisotropy=8; return t; }, TELE=await Promise.all(['spenta','accesa','i'].map(dipinta));
const strati=(()=>{ const strato=(tex,w,cx,z,opaco)=>{ const o=new T.Mesh(new T.PlaneGeometry(10.5*w/W,3.25),new T.MeshBasicMaterial({map:tex,transparent:true,toneMapped:false,depthWrite:false,fog:!!opaco})); o.position.set((cx/W-.5)*10.5,6.35,z); pezzi.insegna.add(o); return o; };
  return {spenta:strato(TELE[0],W,W/2,.18,true),accesa:strato(TELE[1],W,W/2,.19),i:strato(TELE[2],179,1050+179/2,.2)}; })();
const lampadine=new T.InstancedMesh(new T.IcosahedronGeometry(.065),new T.MeshBasicMaterial({toneMapped:false}),54); { const q=new T.Object3D(); let n=0; for(let i=0;i<27;i++) for(const y of [7.93,4.77]){ q.position.set(-5.2+i*.4,y,.24); q.updateMatrix(); lampadine.setMatrixAt(n,q.matrix); lampadine.setColorAt(n,C(n%17===5?0x5a3a20:0xffffff)); n++; } pezzi.insegna.add(lampadine); }

/* ---- prati e colline: di giorno verdi, di notte blu. Ogni materiale si ricorda i due colori ---- */
const CHIARO={0x27304a:0x7f9a68,0x2c3350:0x8aa56e,0x232a40:0x769063,0x2f3a2c:0x93a35c,0x2f4a3a:0x4d7a45,0x3a5842:0x5a8750,0x34513a:0x527f49,0x8d7a66:0xcdb992,0x5b5c6c:0x85868c}, paesaggio=[];
S.traverse(o=>{ const m=o.material, h=m&&m.isMeshStandardMaterial&&CHIARO[m.color.getHex()]; if(h) paesaggio.push([m,m.color.clone(),C(h)]); });

/* ---- PIOGGIA: gocce mosse dalla scheda video, e suolo bagnato che specchia davvero la scena (disegnata una seconda volta, capovolta, a metà misura) ---- */
const riflesso=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType}), uB={uBagnato:{value:0},uRifl:{value:riflesso.texture},uMisura:{value:new T.Vector2()},uT:{value:0},uBianco:{value:0},uVento:{value:.15}};
const NEVICATA='if(uBianco>.001){ vec3 su=inverseTransformDirection(normal,viewMatrix); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.97),uBianco*smoothstep(.12,.6,su.y)*COPRE); }';
new Set(pezzi.suoli.map(o=>o.material)).forEach(m=>{ m.onBeforeCompile=s=>{ Object.assign(s.uniforms,uB);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vSuolo;').replace('#include <project_vertex>','#include <project_vertex>\nvSuolo=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vSuolo; uniform float uBagnato,uT,uBianco; uniform sampler2D uRifl; uniform vec2 uMisura;
float a2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
float r2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(a2(i),a2(i+vec2(1,0)),f.x),mix(a2(i+vec2(0,1)),a2(i+1.),f.x),f.y); }`)
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+NEVICATA.replace('COPRE','(.62+.38*smoothstep(.3,.6,r2(vSuolo.xz*.55)))'))      /* per terra a chiazze */
  .replace('#include <opaque_fragment>',`if(uBagnato>.001){ float n=r2(vSuolo.xz*.42)*.65+r2(vSuolo.xz*1.1)*.35, poz=smoothstep(.40,.56,n); vec2 uv=gl_FragCoord.xy/uMisura; uv.y=1.-uv.y;
  uv+=(vec2(r2(vSuolo.xz*7.+uT*2.),r2(vSuolo.xz*7.-uT*2.))-.5)*mix(.03,.008,poz); vec3 V=normalize(cameraPosition-vSuolo); float f=.2+.8*pow(1.-clamp(V.y,0.,1.),4.);
  outgoingLight=mix(outgoingLight*mix(1.,.5,uBagnato),texture2D(uRifl,uv).rgb,uBagnato*f*mix(.3,.95,poz)); }
#include <opaque_fragment>`); }; });
{ const nudi=new Set(pezzi.suoli.map(o=>o.material)), fatti=new Set(); S.traverse(o=>{ const m=o.material; if(!m||!m.isMeshStandardMaterial||nudi.has(m)||fatti.has(m)||o===nuvole) return; fatti.add(m);
  m.onBeforeCompile=s=>{ s.uniforms.uBianco=uB.uBianco; s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uBianco; /* tetti e oggetti */').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+NEVICATA.replace('COPRE','.95')); }; }); }
/* FIOCCHI E CHICCHI: punti mossi dalla scheda video. I fiocchi ondeggiano, i chicchi cadono dritti e rimbalzano */
const punti=(tipo,N)=>{ const p=[],a=[]; for(let i=0;i<N;i++){ p.push(caso(-16,18),caso(0,13),caso(-5,18)); a.push(Math.random(),Math.random()); } const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setAttribute('a',new T.Float32BufferAttribute(a,2));
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:uB.uT,uVento:uB.uVento,uH:{value:900}},vertexShader:'attribute vec2 a; uniform float uT,uVento,uH; void main(){ vec3 q=position; '+(tipo==='neve'?
    'float c=q.y-uT*(1.1+a.x*.9); q.y=mod(c,13.); q.x=mod(q.x+16.+sin(uT*(.6+a.y)+a.x*30.)*.5+(13.-q.y)*uVento*.7,34.)-16.; float r=.045+.05*a.y;':
    'float f=fract(uT*(.85+a.x*.25)+a.y); if(f<.8){ q.y=13.*(1.-f/.8); q.x+=(f/.8-1.)*uVento*3.; } else { float b=(f-.8)/.2; q.y=.55*4.*b*(1.-b)*(.4+a.x); q.x+=(a.y-.5)*b*1.6; } float r=.05+.035*a.x;')+
    ' vec4 v=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*v; gl_PointSize=max(1.5,r*uH*projectionMatrix[1][1]/-v.z); }',fragmentShader:'void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; gl_FragColor=vec4(.95,.97,1.,smoothstep(.5,.34,d)*.92); }'});
  const o=new T.Points(g,m); o.userData.N=N; o.frustumCulled=false; o.visible=false; S.add(o); return o; };
const fiocchi=punti('neve',1500), chicchi=punti('grandine',900);
/* chicchi rimasti per terra */
const aTerra=(()=>{ const o=new T.InstancedMesh(new T.IcosahedronGeometry(.055),new T.MeshStandardMaterial({color:0xf2f6ff,flatShading:true,roughness:.4}),900), q=new T.Object3D(); for(let i=0;i<900;i++){ q.position.set(caso(-14,16),.05,caso(-3,15)); q.scale.setScalar(caso(.6,1.3)); q.updateMatrix(); o.setMatrixAt(i,q.matrix); } o.visible=false; S.add(o); return o; })();
const gocce=(()=>{ const N=1600,p=[],v=[]; for(let i=0;i<N;i++){ const x=caso(-15,17),y=caso(0,13),z=caso(-5,17),s=caso(.8,1.25); p.push(x,y,z,x,y,z); v.push(0,s,1,s); } const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setAttribute('a',new T.Float32BufferAttribute(v,2));
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:uB.uT,uVento:uB.uVento,uF:{value:0}},vertexShader:'attribute vec2 a; uniform float uT,uVento; void main(){ vec3 q=position; q.y=mod(q.y-uT*11.*a.y,13.); q.x+=(6.-q.y)*uVento*.45-a.x*.42*uVento*.45; q.y+=a.x*.42; gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.); }',fragmentShader:'uniform float uF; void main(){ gl_FragColor=vec4(.78,.86,.95,uF); }'});
  const o=new T.LineSegments(g,m); o.frustumCulled=false; o.visible=false; S.add(o); return o; })();

/* BANCHI DI NEBBIA: grandi veli morbidi tra la strada e l'auto, che scivolano piano; e gli aloni larghi attorno a tutto quello che è acceso (nella nebbia la luce si sparge) */
const veli=[...Array(9)].map((_,i)=>{ const m=new T.MeshBasicMaterial({map:alone,transparent:true,depthWrite:false,fog:false,opacity:0}), o=new T.Mesh(new T.PlaneGeometry(1,1),m); o.scale.set(22+i%3*6,5+i%4*1.6,1); o.userData={x:-18+i*4.6,v:.22+.13*(i%3),z:-1+i*1.55}; o.position.set(o.userData.x,.6+i%3*.7,o.userData.z); o.renderOrder=3+i; o.visible=false; S.add(o); return o; });
const aloni=[[0,5.4,.6,17,8,0xff7a4d],[-4.1,2,.5,8,5,0xffb060],[3.9,2,.5,8,5,0xffb060],[6.7,8.3,5.6,7,7,0xffd9a0]].map(([x,y,z,a,b,k])=>{ const o=bagliore(k); o.position.set(x,y,z); o.scale.set(a,b,1); o.visible=false; S.add(o); return o; });
function nebbia(base,gr,p,scuro){ const f=w.foschia>.15?w.foschia:0; veli.forEach(o=>{ o.visible=f>0; o.material.opacity=.42*f; o.material.color.copy(S.fog.color).lerp(BIANCO,.1*(1-scuro)); }); aloni.forEach((o,i)=>{ const forza=i===0?tinge.neon||0:i===3?Math.min(1,lampione.intensity/200):Math.max(.3,scuro); o.visible=f*forza>.02; o.material.opacity=f*forza*(.28+.3*scuro); }); }
function scorre(dt){ veli.forEach(o=>{ const u=o.userData; u.x+=u.v*dt; if(u.x>26) u.x=-26; o.position.x=u.x; }); }

/* ---- LE AUTO: la carrozzeria vera del gioco, ferma sulle sue molle, ruote 1,5x come di serie ---- */
const WS=1.5;
function auto(k){ Object.assign(P,carPreset(k),fabbrica(k)||{},{car:k,gomma:gommaDi(k)}); /* ogni auto con le gomme che le hai messo tu */ const D=CARS[k], zr=Math.max(P.tr/2,.81+.13*WS), A=costruisciAuto({...D,L:P.wb,T:P.tr,wid:D.wid+(P.tr-D.T),dT:P.tr-D.T,alaF:P.alaF,alaR:P.alaR,cerchio:cerchioSerie(k)},false,WS,zr,R,false), g=new T.Group(); g.add(A.body,...A.wheels.map(w=>w.hold));
  const wr=A.propria?A.rMed:.32*WS, a=P.wb*(1-P.wf), b=P.wb-a, cm=(a-b)/2, sg=A.passoDis||P.wb, [cF,cR]=cedimento(); A.body.position.set(cm+.05,.68+wr-.32+((P.clrF+P.clrR)/2-.25)-(cF+cR)/2,0);
  A.wheels.forEach((w,i)=>{ const lato=i%2?1:-1; w.hold.position.set(cm+(i<2?1:-1)*sg/2,w.r??wr,lato*(w.z??zr)); if(w.sc) w.spin.scale.setScalar(w.sc); else w.spin.scale.set(WS,WS,WS);
    const p=A.parafanghi[i]; if(p){ const yr=p.userData.yr??A.yr; p.position.y=yr+Math.max(0,(w.r??wr)-A.body.position.y-yr-(p.userData.gioco??A.gioco)); } });
  for(const m of A.riflettono) m.envMapIntensity=m.userData.riflesso; g.traverse(o=>{ if(o.isMesh) o.castShadow=o.receiveShadow=true; });
  /* dove sono i fari: la media dei triangoli luminosi sul muso, da un lato. Le auto con l'immagine dipinta non li hanno come pezzi: valore a mano */
  const muso=A.body.position.x+A.ox+A.len/2; let n=0, y=0, z=0; A.body.updateMatrix(); A.body.traverse(o=>{ if(!o.isMesh||!o.material.isMeshBasicMaterial) return; const q=o.geometry.attributes.position; if(!q) return; for(let i=0;i<q.count;i++) if(q.getX(i)>A.ox+A.len*.3&&q.getZ(i)>.2){ n++; y+=q.getY(i); z+=q.getZ(i); } });
  /* a che punto della carrozzeria, a quell'altezza, comincia davvero il muso: un raggio sparato da davanti */
  const faro=n?[y/n+A.body.position.y,z/n]:[.93,.6]; g.updateMatrixWorld(true); const hit=new T.Raycaster(new T.Vector3(muso+3,faro[0],faro[1]),new T.Vector3(-1,0,0)).intersectObject(A.body,true)[0];
  return {g,A,k,muso:hit?hit.point.x:muso,faro}; }
function butta(M){ S.remove(M.g); M.g.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); M.A.mats.forEach(m=>{ m.map?.dispose(); m.dispose(); }); }
let mia=null, amica=null;
function metti(M,x,z,r){ M.g.position.set(x,0,z); M.g.rotation.y=r; S.add(M.g); }
function mettiAuto(k){ if(!CARS[k]) k='delizia_integrale'; if(mia) butta(mia); mia=auto(k); fari.forEach(({f,b},i)=>{ const [y,z]=mia.faro, s=i?1:-1; f.position.set(mia.muso+.05,y,z*s); f.target.position.set(mia.muso+7,.1,z*s*1.3); b.position.set(mia.muso+.03,y,z*s); mia.g.add(f,f.target,b); });
  const q=k==='catorcham'?'cavilli':'catorcham'; if(!amica||amica.k!==q){ if(amica) butta(amica); amica=auto(q); }
  posti(); $('nomeAuto').textContent=CARS[k].nome||CARS[k].name; $('scegli').value=k; $('crediti').innerHTML=[...new Set(Object.values(CARS).filter(c=>c.credito).map(c=>`<b>${c.nome||c.name}</b>: ${creditoHTML(c.credito)}`))].join('<br>'); try{ localStorage.setItem('tt.auto',k); }catch(_){}
  tinge(1); sporco(true); }
/* l'ultima auto guidata nel gioco (salvata nel browser dal gioco stesso, js/salvataggi.js); se non c'è, l'ultima scelta qui */
function ultima(){ try{ return Q.get('auto')||localStorage.getItem('tt.auto')||'delizia_integrale'; }catch(_){ return 'delizia_integrale'; } }

/* ---- inquadrature della proposta A, una per formato ---- */
let fmt='mac', vista={k:1,y:1};
function posti(){ if(!mia) return; metti(mia,...(fmt==='v'?[.6,.2]:[1.9,3.6]),-.62); metti(amica,-3.5,.9,-1.0); amica.g.visible=fmt==='mac'; pezzi.palo.visible=fmt!=='o'; }
function guidaSubito(){ const g=document.documentElement.dataset.guida; document.querySelectorAll('[data-g]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.g===g)); if(g==='c') $('gs').textContent='Guida subito'; else scrivi($('gs'),'Guida subito',{base:g==='a'?'a':'r',chiara:g==='b'}); }
function misura(){ const e=$('gl'), w=e.clientWidth, h=e.clientHeight; fmt=innerWidth<=600?'v':innerHeight<=500?'o':'mac'; const [fov,p,m,rif]={mac:[34,[3.6,2.7,21.5],[3.6,2.9,-4],1.6],v:[26,[.2,2.6,21],[0,3.75,-4],.977],o:[34,[6.4,2.5,15.8],[6.4,3.75,-4],2.167]}[fmt];
  if(schermi?.attivo) return; scriviTutto(document.querySelector('main')); guidaSubito(); pennaTutto(document.querySelector('main')); R.setPixelRatio(Math.min(2,devicePixelRatio||1)); R.setSize(w,h,false); for(const o of [fiocchi,chicchi]) o.material.uniforms.uH.value=h*R.getPixelRatio()/2;
  /* la scena si compone nello spazio lasciato libero dal menu: V è la larghezza che dovrebbe avere la finestra perché il menu cominci dove comincia nell'inquadratura disegnata a mano (quota = frazione). Il resto a destra è scena in più */
  const quota={mac:.6365,o:.4815}[fmt], V=quota?document.querySelector('main').getBoundingClientRect().left/quota:w; vista={k:V/w,y:Math.min(1,V/h/rif)}; if(quota) cam.setViewOffset(V,h,0,0,w,h); else cam.clearViewOffset();
  cam.aspect=V/h; cam.fov=cam.aspect<rif?2*Math.atan(Math.tan(fov*Math.PI/360)*rif/cam.aspect)*180/Math.PI:fov;      // finestra stretta: si allarga la vista, così l'insegna ci sta sempre
  cam.position.set(...p); cam.lookAt(...m); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); specchio.position.set(p[0],-p[1],p[2]); specchio.lookAt(m[0],-m[1],m[2]); specchio.projectionMatrix.copy(cam.projectionMatrix); specchio.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
  R.getDrawingBufferSize(uB.uMisura.value); riflesso.setSize(uB.uMisura.value.x>>1,uB.uMisura.value.y>>1); posti(); tinge(1); sporco(true); }

/* ---- passare da un momento all'altro ---- */
let ora='tramonto', da=null, a=ORE.tramonto, corso=1, w={...METEO.sereno}, wDa=null, wA=w, corsoW=1, lampo=0, prossimoLampo=0, fase=faseLuna(), daRifare=true, ombre=true, iAcc=1;
const sporco=o=>{ daRifare=true; if(o) ombre=true; }, L=(x,y,t)=>x+(y-x)*t, GRIGIO=C('#68747f'), tmp=C(0), tmp2=C(0);
const inizio=()=>corso<1?corso*corso*(3-2*corso):1, muovono=()=>!fermo&&(w.gocce>.02||w.neve>.02||w.grandine>.02), BIANCO=C('#dfe8ff');
function tinge(t){ const d=da||a, p=w.grigio, mc=(x,y,o)=>o.copy(tmp.set(x)).lerp(tmp2.set(y),t), scuro=L(d.stelle,a.stelle,t), notte=L(d.fari,a.fari,t);
  const base=mc(d.nebbia,a.nebbia,C(0)), gr=GRIGIO.clone().multiplyScalar(L(L(.45,1.55,w.luce),L(.1,.2,w.luce),scuro)).lerp(base,.4*w.luce);      // il grigio delle nuvole prende un po' del colore dell'ora
  a.cielo.forEach((k,i)=>mc(d.cielo[i],k,uC.c.value[i]).lerp(gr,Math.min(1,p*1.12+w.foschia*.4)).lerp(BIANCO,lampo*.45)); S.fog.color.copy(base).lerp(gr,Math.min(1,p*1.12+w.foschia*.4)).lerp(BIANCO,lampo*.45); S.fog.near=L(45,2,w.foschia); S.fog.far=L(150,32,w.foschia); nebbia(base,gr,p,scuro);
  mc(d.emi[0],a.emi[0],emi.color).lerp(gr.clone().multiplyScalar(1.5),p*.45); mc(d.emi[1],a.emi[1],emi.groundColor); emi.intensity=L(d.emi[2],a.emi[2],t)*(1+.25*p*w.luce)+lampo*2.6;
  const q0=(m,v)=>m===ORE.notte?v*(.45+.55*quantaLuna(fase)):v; mc(d.chiave[0],a.chiave[0],chiave.color); chiave.intensity=L(q0(d,d.chiave[1]),q0(a,a.chiave[1]),t)*(1-.88*p); chiave.position.set(...[2,3,4].map(i=>L(d.chiave[i],a.chiave[i],t)));      /* con la luna piena la notte è più chiara */
  mc(d.lampione[0],a.lampione[0],lampione.color); lampione.intensity=L(d.lampione[1],a.lampione[1],t); const acc=lampione.intensity>20; pezzi.lampione.color.set(acc?lampione.color:0xb8b4a6);
  const de=Math.max(L(d.dentro,a.dentro,t),w.accesi*L(.2,.6,scuro)), ne=Math.max(L(d.neon,a.neon,t),w.accesi); interni.forEach(l=>l.intensity=l.userData.i*de); luceNeon.intensity=luceNeon.userData.i*ne*.38*(1-.6*w.accesi*(1-scuro)); pezzi.vetri.forEach(m=>m.color.setScalar(Math.max(L(d.vetri,a.vetri,t),w.accesi*.9)));
  tinge.neon=ne; strati.accesa.material.opacity=ne; strati.i.material.opacity=ne*iAcc; lampadine.material.color.set(0x8f8472).lerp(tmp.set(0xffd48a),ne);
  const v=L(d.verde,a.verde,t); paesaggio.forEach(([m,b,c])=>m.color.copy(b).lerp(c,v)); stelle.material.opacity=scuro*(1-Math.min(1,p*1.2+w.nubi*.3+w.foschia)); stelle.visible=stelle.material.opacity>.01;
  nuvole.material.color.copy(tmp.set('#ffffff')).lerp(gr,p*.8); nuvole.material.emissive.copy(base).lerp(tmp.set('#e8eef6'),(1-scuro)*(d===ORE.giorno||a===ORE.giorno?.8:.25)).lerp(gr,p*.7); nuvole.material.emissiveIntensity=L(.5,.22,scuro)*L(1,.35+.65*w.luce,p);      /* un po' di luce propria: sotto, le nuvole prendevano il marrone della ghiaia */ if(tinge.nubi!==w.nubi){ tinge.nubi=w.nubi; nuvole.userData.quante(w.nubi); }
  const f=Math.max(notte,w.accesi); fari.forEach(({f:l,b})=>{ l.intensity=150*f; b.material.opacity=.9*f*(1-.45*w.foschia*(1-scuro)); b.scale.setScalar(.8+1.5*w.foschia); b.visible=f>.01; });
  /* sole e luna: ognuno sorge al suo posto. A metà passaggio quello vecchio è già sparito */
  const chi=t<.5?d:a, nome=Object.keys(ORE).find(k=>ORE[k]===chi), q=ASTRO[fmt][nome], di=nome==='notte', vis=(da?Math.abs(t*2-1):1)*Math.max(0,1-1.25*p-.6*w.foschia), qui=!!q&&vis>.02; astro.visible=qui&&!di; luna.visible=qui&&di; corona.visible=qui;
  if(q){ const giu=(1-(da?Math.abs(t*2-1):1))*.12, pos=new T.Vector3((q[0]+1)*vista.k-1,(q[1]-giu)*vista.y,.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(135).add(cam.position), z=(di?2.5:3.1)*(fmt==='v'?.72:1), o=di?luna:astro;
    o.position.copy(pos); o.quaternion.copy(cam.quaternion); o.scale.setScalar(z); corona.position.copy(pos); corona.scale.setScalar(z*(di?6.5:11)); astro.material.color.set(chi.astro[0]); astro.material.opacity=vis; luna.material.uniforms.uA.value=vis; luna.material.uniforms.uF.value=fase; corona.material.color.set(chi.astro[1]); corona.material.opacity=chi.astro[2]*vis*.8*(di?quantaLuna(fase):1); }
  uB.uBagnato.value=w.acqua; uB.uBianco.value=w.bianco; uB.uVento.value=w.vento; const cade=(o,n,N)=>{ o.visible=n>.02&&!fermo; if(o.visible) o.geometry.setDrawRange(0,Math.round(N*Math.min(1,n))); };
  cade(gocce,w.gocce/1.4,3200); gocce.material.uniforms.uF.value=.38; cade(fiocchi,w.neve,1500); cade(chicchi,w.grandine,900); aTerra.visible=w.grandine>.02; aTerra.count=Math.round(900*Math.min(1,w.grandine)); schermi?.luci(); }
/* che tempo fa: si passa dall'uno all'altro in due secondi */
function tempo(k,forza=1,vento=null){ const m={...METEO[k]}; for(const c of ['gocce','neve']) m[c]*=forza; if(vento!=null) m.vento=vento; if(k==='neve') m.bianco=Math.min(1,.55+.45*forza); wDa=k===tempo.ora?wDa:{...w}; tempo.ora=k; wA=m; corsoW=fermo||Q.has('foto')?1:0; wDa={...w}; if(corsoW===1) Object.assign(w,m); prossimoLampo=performance.now()+2500; tinge(inizio()); sporco(true); }
async function scegliMeteo(s){ document.querySelectorAll('#meteo [data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===s)); scegliMeteo.scelta=s; const dillo=x=>$('notaMeteo').textContent=x; if(s!=='vero'){ vero=null; if(s==='caso'){ const k=aCaso(); tempo(k); dillo('Oggi è uscito: '+NOMI[k].toLowerCase()+'.'); } else { tempo(s); dillo(''); } if(vai.scelta==='auto') vai('auto'); return; }
  dillo('Chiedo che tempo fa da te…'); try{ const v=await meteoA(...await doveSono()); if(scegliMeteo.scelta!=='vero') return; vero=v; luna.material.uniforms.uSud.value=v.sud?-1:1; tempo(v.tempo,v.forza,v.vento); if(vai.scelta==='auto') vai('auto'); const o=h=>{ const m=Math.round((h%24+24)%24*60)%1440; return Math.floor(m/60)+':'+String(m%60).padStart(2,'0'); }, g=v.sole.tramonto-v.sole.alba; dillo(`Da te adesso: ${NOMI[v.tempo].toLowerCase()}. ${g<.02?'Oggi il sole non sorge':g>23.98?'Oggi il sole non tramonta':`Alba ${o(v.sole.alba)}, tramonto ${o(v.sole.tramonto)}`}.`); }
  catch(e){ if(scegliMeteo.scelta!=='vero') return; vero=null; const k=aCaso(); tempo(k); dillo(`Meteo vero non disponibile (${e.message}): faccio a caso, ${NOMI[k].toLowerCase()}.`); } }
function vai(o,subito){ const nome=o==='auto'?adesso():o; document.querySelectorAll('#ore [data-o]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.o===o)); vai.scelta=o; const st=document.documentElement.style; st.setProperty('--fondo',ORE[nome].fondo); st.setProperty('--vela',ORE[nome].vela);
  if(nome===ora&&!subito) return; da=subito?null:a; a=ORE[nome]; ora=nome; corso=subito||fermo?1:0; if(corso===1) da=null; tinge(1*corso); sporco(true); }

/* ---- LA «i» STANCA: accesa quasi sempre, ogni tanto tre singhiozzi e a volte resta spenta un po'. Mai più di tre lampi al secondo: lampi più fitti possono dar fastidio a chi soffre di epilessia fotosensibile ---- */
let copione=[], prossima=performance.now()+2200;
function stanca(t){ if(fermo||Q.has('foto')||tinge.neon<.5) return; if(!copione.length&&t>prossima){ let s=t; const v=(k,d)=>{ copione.push([s,k]); s+=d; }; v(.12,130); v(.85,260); v(.2,110); v(1,330); v(.08,Math.random()<.4?caso(900,2200):180); v(.6,240); v(1,0); prossima=s+caso(3500,9000); }
  while(copione.length&&copione[0][0]<=t){ iAcc=copione.shift()[1]; strati.i.material.opacity=tinge.neon*iAcc; daRifare=true; } }

/* ---- il disegno, solo quando serve ---- */
/* IL PIAZZALE VISTO DA DENTRO: la stessa scena di fuori, con la stessa ora e lo stesso tempo, disegnata in un'immagine che le schermate interne mettono dietro i vetri */
let schermi=null; const camF=new T.PerspectiveCamera(), specF=new T.PerspectiveCamera(), riflF=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType});
function disegnaFuori(tex,{da,verso,fov,senza}){ const W=tex.width,H=tex.height; for(const [c,k] of [[camF,1],[specF,-1]]){ c.fov=fov; c.aspect=W/H; c.near=.1; c.far=400; c.position.set(da[0],k*da[1],da[2]); c.lookAt(verso[0],k*verso[1],verso[2]); c.updateProjectionMatrix(); c.updateMatrixWorld(); }
  const via=[astro,luna,corona,...(senza==='mia'?[mia.g]:senza?[amica.g]:[])].map(o=>[o,o.visible]); via.forEach(([o])=>o.visible=false); if(ombre){ R.shadowMap.needsUpdate=true; ombre=false; } const mis=uB.uMisura.value.clone(), h=fiocchi.material.uniforms.uH.value;
  uB.uMisura.value.set(W,H); for(const o of [fiocchi,chicchi]) o.material.uniforms.uH.value=H/2;
  if(w.acqua>.02){ riflF.setSize(W>>1,H>>1); uB.uRifl.value=riflF.texture; const nas=[...pezzi.suoli,gocce,chicchi,aTerra].filter(o=>o.visible); nas.forEach(o=>o.visible=false); R.setRenderTarget(riflF); R.render(S,specF); nas.forEach(o=>o.visible=true); }
  const lontano=S.fog.far, vicino=S.fog.near; if(w.foschia>.15){ S.fog.far=L(lontano,19,w.foschia); S.fog.near=0; }      /* da dentro si guarda da vicino: la stessa nebbia sembrerebbe più rada */
  R.setRenderTarget(tex); R.render(S,camF); R.setRenderTarget(null); S.fog.far=lontano; S.fog.near=vicino; via.forEach(([o,v])=>o.visible=v); uB.uMisura.value.copy(mis); uB.uRifl.value=riflesso.texture; for(const o of [fiocchi,chicchi]) o.material.uniforms.uH.value=h; }
/* che luce c'è fuori, per colorare quella dentro */
const luceFuori=()=>({emi:emi.color,chiave:chiave.color,forza:chiave.intensity/3.4,giorno:Math.min(1,emi.intensity/1.9)*(a.stelle>.5?.25:1),lampo,accesi:Math.max(.25,1-(a.stelle>.5||w.accesi>.5||a.neon>.5?0:.8))});
/* LA FOTO DEL PILOTA (foto.js) prende in prestito scena e scheda video: il titolo si ferma, e alla fine torna com'era */
let inFoto=false;
function fotoInizio(){ inFoto=true; const m={...w}, com=[a,ora,corso,da], vis=new Map(S.children.map(o=>[o,o.visible])), tn=pezzi.palo.visible, bucoCam=R.getPixelRatio(); Object.assign(w,METEO.sereno); corsoW=1; const lontane=casa.filter(o=>{ const g=o.geometry; return o===pezzi.suoli[0]||g?.type==='SphereGeometry'||Math.abs(o.position.z)>23; });
  const via=()=>{ for(const o of [astro,luna,corona,gocce,fiocchi,chicchi,aTerra,...veli,...aloni]) o.visible=false; };
  return { ora(n){ a=ORE[n]; ora=n; da=null; corso=1; tinge(1); via(); }, metti(g,conCasa){ for(const o of casa) o.visible=conCasa||lontane.includes(o); pezzi.palo.visible=!!conCasa; amica.g.visible=false; g.traverse(o=>{ if(o.isMesh) o.castShadow&&=!o.material.isMeshBasicMaterial; }); S.add(g); },
    togli(g){ S.remove(g); const M=new Set(); g.traverse(o=>{ o.geometry?.dispose(); if(o.isInstancedMesh) o.dispose(); if(o.material) M.add(o.material); }); M.forEach(x=>{ x.map?.dispose(); x.dispose(); }); },
    auto(q,y){ mia.g.visible=!!q; if(q){ metti(mia,...q); mia.g.position.y=y; } }, misura(l,h){ if(R.domElement.width!==l||R.domElement.height!==h){ R.setPixelRatio(1); R.setSize(l,h,false); } }, disegna(c){ R.setRenderTarget(null); R.render(S,c); tieni(); },
    fine(){ inFoto=false; Object.assign(w,m); [a,ora,corso,da]=com; corso=1; da=null; mia.g.position.y=0; vis.forEach((v,o)=>o.visible=v); pezzi.palo.visible=tn; R.setPixelRatio(bucoCam); posti(); misura(); schermi.misura(); tinge(1); if(vai.scelta) vai(vai.scelta); sporco(true); } }; }
let prima=0, ultimoDisegno=0; const conta={n:0,ms:0,da:performance.now()};
/* I programmi della scheda video si compilano una volta sola: three li butta quando nessuno li usa più, e tornando in una stanza li rifaceva da capo. Qui si tengono tutti */
function tieni(){ for(const p of R.info.programs) if(!p.tenuto){ p.tenuto=true; p.usedTimes++; } }
function prepara(scena,camera){ R.compile(scena,camera); tieni(); const t0=performance.now(); return new Promise(si=>{ const guarda=()=>R.info.programs.every(p=>p.isReady())||performance.now()-t0>9000?si():setTimeout(guarda,16); guarda(); }); }
/* il piazzale visto dalla finestra si dipinge su una tela a parte, con colori non ancora convertiti per lo schermo: per la scheda video sono altri programmi, da preparare anche quelli */
function preparaFuori(tex){ const prima=R.getRenderTarget(); R.setRenderTarget(tex); try{ prepara(S,camF); } finally { R.setRenderTarget(prima); } }
let aperto=false;
function disegna(){ if(!aperto) return; if(schermi?.attivo){ const t0=performance.now(); schermi.disegna(); daRifare=false; conta.n++; conta.ms+=performance.now()-t0; return; }
  const t0=performance.now(); if(ombre){ R.shadowMap.needsUpdate=true; ombre=false; }
  let ordini=0; if(w.acqua>.02){ const nas=[...pezzi.suoli,gocce,chicchi,aTerra].filter(o=>o.visible); nas.forEach(o=>o.visible=false); R.setRenderTarget(riflesso); R.render(S,specchio); ordini=R.info.render.calls; R.setRenderTarget(null); nas.forEach(o=>o.visible=true); }
  R.render(S,cam); daRifare=false; conta.n++; conta.ms+=performance.now()-t0; conta.ordini=ordini+R.info.render.calls; conta.tri=R.info.render.triangles; }
function giro(t){ requestAnimationFrame(giro); const dt=Math.min(.05,(t-prima)/1000); prima=t; if(document.hidden||inFoto) return; const dentro=schermi.attivo, vede=!dentro||schermi.finestra; if(schermi.muovi(t)) daRifare=true;
  if(corso<1){ corso=Math.min(1,corso+dt/1.8); const k=corso*corso*(3-2*corso); tinge(k); if(corso===1) da=null; sporco(true); }
  if(corsoW<1){ corsoW=Math.min(1,corsoW+dt/2); const k=corsoW*corsoW*(3-2*corsoW); for(const c in wA) w[c]=L(wDa[c],wA[c],k); tinge(inizio()); sporco(true); }
  /* LAMPI: uno solo e morbido, poi almeno cinque secondi di pausa. Le raffiche di flash possono far male a chi soffre di epilessia fotosensibile */
  if(w.lampi>.5&&!fermo&&!Q.has('foto')&&t>prossimoLampo){ lampo=1; prossimoLampo=t+caso(5000,13000); } if(lampo>0){ lampo=Math.max(0,lampo-dt/.55); tinge(inizio()); sporco(); }
  if(!dentro) stanca(t); if(vede&&w.foschia>.15&&!fermo&&t-ultimoDisegno>66){ scorre((t-ultimoDisegno)/1000>1?.066:(t-ultimoDisegno)/1000); daRifare=true; }      /* i banchi scivolano a 15 immagini al secondo: lenti come sono, bastano */
  if(muovono()&&vede){ uB.uT.value+=dt; if(vede&&t-ultimoDisegno>(dentro?60:30)) daRifare=true; }      // la pioggia va a 30 immagini al secondo: basta, e scalda meno il telefono
  if(daRifare&&aperto){ disegna(); tieni(); ultimoDisegno=t; }
  if(t-conta.da>1000){ if($('banco').open) $('misura').textContent=`Disegni nell'ultimo secondo: ${conta.n}${conta.n?` · ${(conta.ms/conta.n).toFixed(1)} ms di processore l'uno`:' (tutto fermo, costo zero)'} · ${conta.ordini} ordini · ${conta.tri} triangoli`; conta.n=conta.ms=0; conta.da=t; if(vai.scelta==='auto'&&adesso()!==ora) vai('auto'); } }

$('scegli').innerHTML=Object.keys(CARS).map(k=>`<option value="${k}">${CARS[k].nome||CARS[k].name}</option>`).join('');
$('scegli').onchange=e=>mettiAuto(e.target.value); document.querySelectorAll('#ore [data-o]').forEach(b=>b.onclick=()=>vai(b.dataset.o));
$('meteo').innerHTML='<button data-m="vero">Quello vero, da me</button><button data-m="caso">A caso</button>'+Object.keys(NOMI).map(k=>`<button data-m="${k}">${NOMI[k]}</button>`).join(''); document.querySelectorAll('#meteo [data-m]').forEach(b=>b.onclick=()=>scegliMeteo(b.dataset.m));
const diLuna=()=>$('nomeLuna').textContent=`${nomeLuna(fase)}, ${Math.round(quantaLuna(fase)*100)}% illuminata`; $('luna').oninput=e=>{ fase=+e.target.value; diLuna(); tinge(inizio()); sporco(); }; $('lunaVera').onclick=()=>{ $('luna').value=fase=faseLuna(); diLuna(); tinge(inizio()); sporco(); };
setInterval(()=>{ if(scegliMeteo.scelta==='vero'&&!document.hidden) scegliMeteo('vero'); },18e5+caso(0,6e5));      // ogni 30-40 minuti, non tutti i giocatori nello stesso momento
/* le frecce scorrono il menu */
const voci=[...document.querySelectorAll('main button')]; addEventListener('keydown',e=>{ const d={ArrowDown:1,ArrowUp:-1}[e.key]; if(!d||schermi.attivo||e.target.closest('.banco')) return; e.preventDefault(); const i=voci.indexOf(document.activeElement); voci[(i<0?(d>0?1:0):i+d+voci.length)%voci.length].focus(); });
addEventListener('focusin',e=>{ if(e.target.closest('main')) document.querySelector('.fuoco')?.classList.remove('fuoco'); });
if(Q.has('pulito')) document.documentElement.classList.add('pulito');
if(Q.has('luna')) fase=+Q.get('luna'); $('luna').value=fase; diLuna();
if(!Q.has('banco')&&!Q.has('foto')) document.documentElement.classList.add('pulito');      /* il pannello di prova serve a noi: si apre con ?banco */
schermi=creaSchermi({prepara,preparaFuori,T,R,S,fotoInizio,auto,butta,CARS,P,disegnaFuori,luceFuori,sporco,vai,scegliMeteo,NOMI,mettiAuto,qualeAuto:()=>mia.k,luna:{leggi:()=>fase,metti:v=>{ $('luna').value=v; $('luna').oninput({target:{value:v}}); },vera:()=>$('lunaVera').click(),nome:()=>$('nomeLuna').textContent},scelte:()=>({ora:vai.scelta,meteo:scegliMeteo.scelta}),fermo,Q});
tieniPenna(document.body); { let g=Q.get('guida'); if('abc'.includes(g||'-')) document.documentElement.dataset.guida=g; } misura(); mettiAuto(ultima()); vai(Q.get('ora')in ORE?Q.get('ora'):'auto',true); scegliMeteo(Q.get('meteo') in METEO?Q.get('meteo'):'sereno'); addEventListener('resize',()=>{ if(inFoto) return; misura(); schermi.misura(); }); requestAnimationFrame(giro);
schermi.parti(); await prepara(S,cam); aperto=true; sporco(true); disegna(); tieni();
{ const s=$('serranda'), via=()=>s.remove(); if(Q.has('foto')||fermo) via(); else requestAnimationFrame(()=>requestAnimationFrame(()=>{ s.classList.add('su'); setTimeout(via,900); })); }
/* poi, con calma, le altre stanze: una ogni mezzo secondo, solo mentre si sta sul titolo e il dito è fermo */
{ let tocco=0; for(const e of ['pointerdown','keydown']) addEventListener(e,()=>tocco=performance.now()); const L=schermi.stanze.slice(), avanti=()=>{ if(!L.length) return; if(!document.hidden&&performance.now()-tocco>700&&schermi.scalda(L[0])) L.shift(); setTimeout(avanti,500); }; if(!Q.has('foto')) setTimeout(avanti,1300); }
window.__viva={schermi,vai,mettiAuto,disegna,R,S,get ora(){ return ora; },set i(v){ iAcc=v; strati.i.material.opacity=tinge.neon*v; daRifare=true; },tempo,scegliMeteo,w,sporco,conta,auto:Object.keys(CARS)};
/* l'inglese non c'è ancora: meglio dirlo che lasciare un tasto muto */
document.querySelector('.lingua [aria-label=English]').onclick=e=>{ const b=e.currentTarget; b.textContent='SOON'; setTimeout(()=>b.textContent='EN',1400); };
