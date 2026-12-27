import * as T from '../vendor/three.module.js';

/* =====================================================================
   VERNICE LUCIDA: il trasparente sopra il colore (26 dicembre 2026, gradino «5 + forte» scelto da Lorenzo)
   La vernice vera sono due strati: sotto il colore, opaco; sopra una pellicola liscia, che riflette poco se la guardi di fronte e molto se la guardi di taglio.
   «Lucido» per l'occhio vuol dire vedere un orizzonte che scorre sulla lamiera. Servono due cose:
   1) UN ORIZZONTE DA RIFLETTERE: la cupola qui sotto ha cielo chiaro, una fascia scura di alberi e terra. Quella di carrozzeria.js è una sfumatura, e una sfumatura sembra plastica
   2) UNA DIREZIONE CHE CAMBIA lungo il pannello. Le facce piatte ne hanno una sola e si riempiono tutte di un tono, come cartoncino. Il colore resta a facce piatte (low poly),
      ma la pellicola usa direzioni raccordate tra i pannelli che piegano poco: nessun triangolo in più, solo quattro numeri per punto
   Non aggiunge ordini di disegno: è un conto in più nel materiale della vernice. Col cursore a 0 il conto si salta e il colore è quello di prima.
   ===================================================================== */

/* LA CUPOLA. Una per disegnatore (il garage ha il suo) e per ora del giorno: si rifà solo quando cambia l'ora. Verso il sole la fascia bassa è più chiara, larga e senza disco:
   sulle facce piatte un disco sarebbe un adesivo bianco. I colori sono un po' ingrigiti: pieni, al tramonto facevano di tutto un bronzo */
const cupole=new WeakMap();
export function cupola(R,ora){
  const nome=ora?ora.nome:'-', c=cupole.get(R); if(c&&c.nome===nome) return c.t.texture;
  const col=h=>new T.Color(h), O=ora?ora.cielo:{alto:0x3f8fe0,basso:0xcfe2f2,sole:[-.8,.62,.6],luce:0xfff3cf,alone:.5};
  const m=new T.ShaderMaterial({side:T.BackSide,toneMapped:false,uniforms:{alto:{value:col(O.alto)},basso:{value:col(O.basso)},luce:{value:col(O.luce)},sole:{value:new T.Vector3(O.sole[0],0,O.sole[2]).normalize()},alone:{value:O.alone},
      terra:{value:col(0x35332f).lerp(col(ora?ora.foschia[0]:0xbfe0f2),.10)}},
    vertexShader:'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec3 v; uniform vec3 alto,basso,luce,sole,terra; uniform float alone;
      void main(){ vec3 d=normalize(v); float a=atan(d.z,d.x), cime=.10+.035*sin(a*5.+1.)+.025*sin(a*11.)+.015*sin(a*23.+2.);
      float verso=max(0.,dot(normalize(vec3(d.x,0.,d.z)+1e-4),sole)); vec3 k=mix(basso*1.15,alto*.8,smoothstep(0.,.85,d.y)); k+=luce*alone*.9*pow(verso,3.)*exp(-max(0.,d.y)*4.);
      vec3 bosco=mix(vec3(.020,.030,.016),luce*.05,.3*verso), suolo=terra*(.9+1.3*smoothstep(0.,-1.,d.y));
      k=mix(k,bosco,1.-smoothstep(cime-.012,cime+.012,d.y)); k=mix(k,suolo,1.-smoothstep(-.02,-.005,d.y)); k=mix(k,vec3(dot(k,vec3(.25,.6,.15))),.6); gl_FragColor=vec4(k,1.); }`});
  const s=new T.Scene(), g=new T.SphereGeometry(50,48,24), pm=new T.PMREMGenerator(R); s.add(new T.Mesh(g,m)); const t=pm.fromScene(s,0); pm.dispose(); g.dispose(); m.dispose();
  if(c) c.t.dispose(); cupole.set(R,{t,nome}); return t.texture;
}
export const dimenticaCupola=R=>cupole.delete(R);      // la scheda video è andata via: non c'è niente da liberare, solo da rifare

/* le direzioni raccordate, una volta per modello. Sotto ~23 gradi di piega due pannelli si raccordano del tutto, sopra ~45 lo spigolo resta vivo; in mezzo sfuma: con un taglio secco due triangoli vicini
   sceglievano compagni diversi. Il quarto numero è l'altezza sulla fiancata, da −1 (sotto) a 1 (sopra): serve a bombarla */
function raccorda(g){
  if(g.attributes.scorre||!g.attributes.normal) return; const P=g.attributes.position, n=g.attributes.normal.array, S=new Float32Array(4*P.count), m=new Map(); let y0=1e9, y1=-1e9;
  for(let i=0;i<P.count;i++){ const k=Math.round(P.getX(i)*500)+','+Math.round(P.getY(i)*500)+','+Math.round(P.getZ(i)*500); let l=m.get(k); if(!l) m.set(k,l=[]); l.push(i); if(Math.abs(n[3*i+2])>.75){ y0=Math.min(y0,P.getY(i)); y1=Math.max(y1,P.getY(i)); } }
  const co=(i,j)=>n[3*i]*n[3*j]+n[3*i+1]*n[3*j+1]+n[3*i+2]*n[3*j+2];
  for(const l of m.values()) for(const i of l){ let x=0,y=0,z=0; const u=[]; for(const j of l){ let k=Math.max(0,Math.min(1,(co(i,j)-.70)/.22)); if(!k||u.some(q=>co(q,j)>.9995)) continue; k=k*k*(3-2*k); u.push(j); x+=k*n[3*j]; y+=k*n[3*j+1]; z+=k*n[3*j+2]; }      // ogni piano conta una volta sola
    const q=Math.hypot(x,y,z)||1; S.set([x/q,y/q,z/q,2*(P.getY(i)-y0)/(y1-y0||1)-1],4*i); }
  g.setAttribute('scorre',new T.BufferAttribute(S,4));
}

/* il conto della scheda video. n0 = direzione raccordata della lamiera, n = la stessa bombata sui fianchi (solo per il riflesso nitido) */
const VERNICE=`if(uLucido.z>0.){ vec3 prima=outgoingLight, V=normalize(vViewPosition), n=normal, n0=normal;
  if(dot(vScorre.xyz,vScorre.xyz)>.1){ vec3 b=normalize(vScorre.xyz); n0=normalize(normalMatrix*b);
    /* una fiancata vera è bombata, e la bombatura porta l'orizzonte a metà portiera. La pendenza la decide l'altezza e non il singolo pannello: così la linea passa da un pannello all'altro senza salti */
    float lato=smoothstep(.45,.9,abs(b.z)); b.y=mix(b.y,.08,.85*lato)+(.14+.42*vScorre.w)*lato; n=normalize(normalMatrix*b); }
  float tinta=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)), pelle=smoothstep(.02,.16,tinta);      // il nero opaco (tetto, spoiler, parafanghi grezzi) non ha trasparente
  #ifdef USE_MAP
  pelle*=1.-liv.a*livOpaco;      // gli adesivi neanche
  #endif
  vec3 suo=diffuseColor.rgb/max(tinta,.001), H=normalize(V+directLight.direction); float nh=max(dot(n,H),0.), pieno=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
  /* 1. IL RIFLESSO NITIDO. La terra riflessa scurisce, il cielo schiarisce. Dove il pannello è già pieno di sole non c'è posto per altra luce: aggiungerla lo sbianca e basta */
  float F=min(.35+.2*uLucido.x,uLucido.x*(.24+.5*pow(1.-clamp(dot(n,V),0.,1.),4.)))*pelle;
  vec3 r=textureLod(tCupola,transformDirectionByInverseViewMatrix(reflect(-V,n),viewMatrix),roughnessToMip(uLucido.y)).rgb; float su=smoothstep(.10,.6,dot(r,vec3(.3,.6,.1)));
  float posto=clamp(1.15-pieno,.12,1.)*(1.-.92*pow(nh,10.)), inSole=smoothstep(.55,.95,pieno);
  outgoingLight=outgoingLight*mix(1.-F*mix(.62,.22,inSole),1.-.12*F,su)+r*mix(vec3(1.),suo,.4)*F*.8*su*posto;
  outgoingLight+=directLight.color*mix(vec3(1.),suo,.55)*min(.07,F*1.2*pow(nh,900.));      // il lampo del sole, stretto
  /* 2. IL VELO LARGO del gradino 5: accende bordi e parafanghi visti di taglio. Si ritira dove è già chiaro e attorno al sole, se no sul cofano torna la macchia bianca */
  float posto2=clamp(1.45-max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b)),.05,1.)*(1.-.85*pow(max(dot(n0,H),0.),14.)), F5=.16+.84*pow(1.-clamp(dot(n0,V),0.,1.),2.6);
  vec3 r5=textureLod(tCupola,transformDirectionByInverseViewMatrix(reflect(-V,n0),viewMatrix),roughnessToMip(.30)).rgb;
  outgoingLight+=r5*mix(vec3(1.),suo,.2)*min(F5,.6)*1.15*smoothstep(.12,.75,dot(r5,vec3(.3,.6,.1)))*pelle*posto2;
  outgoingLight+=directLight.color*mix(vec3(1.),suo,.5)*min(.04,min(F5,.32)*.14*pow(max(dot(n0,H),0.),60.))*pelle;
  outgoingLight=mix(prima,outgoingLight,uLucido.z); }
`;
/* mette il trasparente nel programma di un materiale. Si chiama da dentro onBeforeCompile, anche insieme a livrea e parafanghi. Nasce spento */
export function trasparente(m,s){
  if(!s.fragmentShader.includes('#include <opaque_fragment>')) return;      // il materiale delle ombre passa di qui per i parafanghi, ma non ha colore
  const L=m.userData.lucido||={tCupola:{value:null},uLucido:{value:new T.Vector3(1.4,.13,0)}};      // forza, ruvidezza della pellicola, cursore
  Object.assign(s.uniforms,L);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 scorre; varying vec4 vScorre;').replace('#include <begin_vertex>','#include <begin_vertex>\nvScorre=scorre;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vScorre; uniform vec3 uLucido; uniform samplerCube tCupola; uniform mat3 normalMatrix;').replace('#include <opaque_fragment>',VERNICE+'#include <opaque_fragment>');
}
/* il cursore «Vernice lucida»: M = un'auto di costruisciAuto(). La vernice è sempre il primo dei materiali che riflettono */
export function lucida(M,R,ora,quanto){
  const v=M.riflettono[0]; if(!v) return; const L=v.userData.lucido||={tCupola:{value:null},uLucido:{value:new T.Vector3(1.4,.13,0)}}; L.uLucido.value.z=quanto; if(!quanto) return;
  L.tCupola.value=cupola(R,ora); M.body.traverse(o=>{ if(o.isMesh&&o.material===v) raccorda(o.geometry); });
}

/* =====================================================================
   FINESTRINI COL CIELO VERO (26 dicembre 2026)
   Un vetro visto da fuori è scuro (dentro c'è buio) con sopra l'immagine nitida di ciò che ha davanti. L'immagine è una FOTO della pista: sei scatti (un cubo) di cielo, nuvole, colline e boschi,
   presa dal centro, senza auto né strada. Le nuvole sono ferme, quindi si rifà solo quando cambiano pista o ora: durante la guida non costa disegni. Salami e UFO si muovono e restano fuori.
   Dove il paesaggio non c'è (piste non vestite, garage) il vetro riflette la cupola disegnata qui sopra.
   ===================================================================== */
let foto=null, fotoDi=[];
export function buttaFoto(){ if(foto) foto.dispose(); foto=null; fotoDi=[]; }
/* P = paesaggio, O = ora, extra = altri oggetti da tenere in foto (il gruppo dei boschi) */
export function fotoCielo(R,S,P,O,centro,extra){
  if(!P||!O){ buttaFoto(); return; } if(foto&&fotoDi[0]===P&&fotoDi[1]===O) return; buttaFoto();
  const t=new T.WebGLCubeRenderTarget(512,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}), c=new T.CubeCamera(45,6000,t); c.position.copy(centro); c.updateMatrixWorld(true);
  /* si spegne tutto il resto, si scatta, e si rimette tutto com'era anche se qualcosa va storto */
  const tieni=[P.G,...extra], vis=[...S.children,...P.G.children].map(o=>[o,o.visible]), sfondo=S.background, nebbia=[S.fog.near,S.fog.far], om=R.shadowMap.autoUpdate, bers=R.getRenderTarget(), ca=R.getClearAlpha(), cc=R.getClearColor(new T.Color()).clone();
  /* il cielo del gioco scrive colori già pronti per lo schermo; nella foto servono quelli della luce, se no torna indietro sbiadito */
  const U=P.aria.children[0].material.uniforms, lin=q=>q<=.04045?q/12.92:((q+.055)/1.055)**2.4, com=['a','b','cs'].map(k=>[U[k].value,U[k].value.clone()]);
  try{
    for(const [v] of com) v.set(lin(v.x),lin(v.y),lin(v.z));
    for(const o of S.children) if(!o.isLight) o.visible=tieni.includes(o); for(const o of P.G.children) o.visible=o!==P.volanti;
    S.background=null; S.fog.near=O.foschia[1]; S.fog.far=O.foschia[2]; R.shadowMap.autoUpdate=false; R.setClearColor(0,0); c.update(R,S); foto=t; fotoDi=[P,O];
  } finally{ for(const [o,v] of vis) o.visible=v; for(const [v,o] of com) v.copy(o); S.background=sfondo; [S.fog.near,S.fog.far]=nebbia; R.shadowMap.autoUpdate=om; R.setClearColor(cc,ca); R.setRenderTarget(bers); if(!foto) t.dispose(); }
}
/* ogni vetro è leggermente bombato, così l'orizzonte ci cade dentro invece che sopra o sotto. I triangoli che guardano quasi dalla stessa parte (26 gradi) sono una lastra sola, con una direzione sola:
   senza, il riflesso si spezzava in schegge. Il quarto numero è l'altezza sulla lastra, da 0 a 1 */
function bomba(g){
  if(g.attributes.scorre||!g.attributes.normal) return; const P=g.attributes.position, N=g.attributes.normal, S=new Float32Array(4*P.count), L=[], di=[];
  for(let i=0;i<P.count;i++){ const x=N.getX(i), y=N.getY(i), z=N.getZ(i), h=P.getY(i); let l=L.find(l=>l.a[0]*x+l.a[1]*y+l.a[2]*z>.90); if(!l) L.push(l={a:[x,y,z],s:[0,0,0],b:1e9,t:-1e9});
    l.s[0]+=x; l.s[1]+=y; l.s[2]+=z; l.b=Math.min(l.b,h); l.t=Math.max(l.t,h); di.push(l); }
  di.forEach((l,i)=>{ const q=Math.hypot(...l.s)||1; S.set([l.s[0]/q,l.s[1]/q,l.s[2]/q,(P.getY(i)-l.b)/(l.t-l.b||1)],4*i); }); g.setAttribute('scorre',new T.BufferAttribute(S,4));
}
/* uVetro: x = cursore, y = 1 se c'è la foto, 0 se si usa la cupola */
const VETRO=`if(uVetro.x>0.){ vec3 V=normalize(vViewPosition), b=vScorre.xyz, n=normal, k; float sdraiato=smoothstep(.55,.8,b.y)*smoothstep(.1,.3,-b.x);
  /* un lunotto quasi sdraiato, visto da dietro, specchia il cielo dritto sopra l'auto: azzurro e basta. Qui riflette come se fosse più in piedi, così ci cadono dentro nuvole e colline (Lorenzo: «perché nel lunotto non ci sono riflessi?») */
  if(dot(b,b)>.1) n=normalize(normalMatrix*vec3(b.x,mix(b.y*.55-.10+.40*(vScorre.w-.35),-b.x*mix(.28,.62,vScorre.w),sdraiato),b.z));
  float F=.34+.18*sdraiato+.66*pow(1.-clamp(dot(n,V),0.,1.),3.); vec3 w=transformDirectionByInverseViewMatrix(reflect(-V,n),viewMatrix), f=textureLod(tFoto,w,mix(3.,1.5,sdraiato)).rgb, r=textureLod(tCupola,w,roughnessToMip(.04)).rgb;
  if(uVetro.y>.5){ f*=clamp(.55+1.1*dot(f,vec3(.3,.6,.1)),.5,1.25); 
    /* il lunotto steso prendeva un azzurro pieno che sembrava vernice: meno colore, e più buio salendo verso il tetto, dove dal vero si vede l'interno */
    float gr=dot(f,vec3(.3,.6,.1)), piano=smoothstep(.8,.92,b.y); f=mix(f,mix(vec3(gr),f,.6)*mix(.95,.42,max(piano,smoothstep(0.,.9,vScorre.w))),max(sdraiato,piano));      /* piano = la striscia di vetro quasi orizzontale che raccorda il lunotto al tetto */
    k=outgoingLight*.34+f*min(.8,F*1.15)*smoothstep(-.04,mix(.22,.04,sdraiato),w.y); }      /* più stacco: un vetro scurisce l'azzurro e lascia le nuvole. Sotto l'orizzonte resta scuro; nei finestrini le colline, schiacciate in una riga ocra che sembrava un graffio, si sciolgono piano nel buio */
  else k=outgoingLight*.38+r*mix(vec3(1.),vec3(.55,.8,1.),smoothstep(.1,.6,w.y))*F*smoothstep(.10,.45,dot(r,vec3(.3,.6,.1)))*mix(1.,.5,smoothstep(.15,.8,w.y));
  k+=directLight.color*.35*pow(max(dot(n,normalize(V+directLight.direction)),0.),1500.); outgoingLight=mix(outgoingLight,k,uVetro.x); }
`;
const datiVetro=m=>m.userData.cristallo||={tCupola:{value:null},tFoto:{value:null},uVetro:{value:new T.Vector2()}};
export function cristallo(m,s){
  Object.assign(s.uniforms,datiVetro(m));
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 scorre; varying vec4 vScorre;').replace('#include <begin_vertex>','#include <begin_vertex>\nvScorre=scorre;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vScorre; uniform vec2 uVetro; uniform samplerCube tFoto; uniform samplerCube tCupola; uniform mat3 normalMatrix;').replace('#include <opaque_fragment>',VETRO+'#include <opaque_fragment>');
}
/* il cursore «Finestrini»: il vetro è sempre il terzo dei materiali che riflettono */
export function finestrini(M,R,ora,quanto,conFoto){
  const v=M.riflettono[2]; if(!v) return; const D=datiVetro(v); D.uVetro.value.set(quanto,conFoto&&foto?1:0); if(!quanto) return;
  D.tCupola.value=cupola(R,ora); D.tFoto.value=conFoto&&foto?foto.texture:null; M.body.traverse(o=>{ if(o.isMesh&&o.material===v) bomba(o.geometry); });
}

/* =====================================================================
   CERCHI DI ALLUMINIO SATINATO (26 dicembre 2026, ruvidezza 0,30 scelta da Lorenzo: «non vorrei che diventassero proprio cromati»)
   Un metallo non ha un colore suo, mostra quello che ha intorno: riflettendo la sfumatura azzurra di carrozzeria.js i cerchi sembravano plastica celeste. Qui riflettono la cupola con l'orizzonte.
   Il cursore È la ruvidezza: bassa = immagine nitida, cromo; alta = immagine sfocata, satinato. A 0 tornano i cerchi di prima.
   ===================================================================== */
/* il bordo del cerchio guarda dritto l'orizzonte e al tramonto diventava crema, come plastica: sopra una soglia la luce si comprime, sotto non cambia niente. In molti cerchi quel bordo sta nel pezzo OPACO (cerchi.js), insieme a gomme e razze scure, che sotto la soglia restano com'erano. La ruvidezza scelta da Lorenzo non si tocca */
const smorza=m=>{ if(m.userData.smorza) return m.userData.smorza; const u=m.userData.smorza={value:0}, prima=m.onBeforeCompile, chiave=m.customProgramCacheKey(); m.customProgramCacheKey=()=>'smorza'+chiave; m.onBeforeCompile=(s,R)=>{ prima.call(m,s,R); s.uniforms.uSmorza=u;      // si aggiunge a quello che il materiale faceva già (il disco di velo.js ha il suo)
  s.fragmentShader='uniform float uSmorza;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
  'if(uSmorza>0.){ float l=dot(outgoingLight,vec3(.3,.6,.1)), q=max(0.,l-uSmorza); outgoingLight*=(l-q+q/(1.+3.5*q))/max(l,1e-4); }\n#include <opaque_fragment>'); }; m.needsUpdate=true; return u; };
/* lucido = materiale del cerchio, velo = disco sfumato della ruota veloce (velo.js, facoltativo), cielo = la sfumatura di prima */
export function satinati(lucido,velo,R,ora,ruvido,cielo){
  const t=ruvido?cupola(R,ora):cielo, dai=(m,r,k,c)=>{ if(!m||!m.userData.riflesso) return; const p=m.userData.prima||={r:m.roughness,k:m.metalness,c:m.color.clone()}; m.envMap=t; m.roughness=ruvido?r:p.r; m.metalness=ruvido?k:p.k; if(ruvido) m.color.setScalar(c); else m.color.copy(p.c); };
  if(lucido&&lucido.userData.riflesso) smorza(lucido).value=ruvido?.42:0;
  if(velo&&velo.userData.riflesso) smorza(velo).value=ruvido?.24:0;
  dai(lucido,ruvido,.85,1.05); dai(velo,Math.min(1,ruvido+.2),.25,2.1);      // il disco sfumato è la media di razze e buchi: più ruvido, e schiarito perché non sembri ghisa
}
export function bordi(opaco,ruvido){ smorza(opaco).value=ruvido?.24:0; }
/* SCARICHI: erano grigio chiaro opaco, e col sole sembravano gessetti bianchi (Lorenzo). Stesso metallo e stesso cursore dei cerchi, un filo più lisci perché sono pezzi piccoli; la luce gira attorno al tubo e in punta c'è il buio.
   A zero: materiale di prima, facce di prima, niente bocca */
export function scarichi(M,R,ora,ruvido){ const s=M.scarico; if(!s) return; const m=s.metallo, g=s.m.geometry; g.setDrawRange(0,ruvido?Infinity:s.bocche); liscia(g,ruvido>0,.45); s.m.material=ruvido?m:s.opaco; if(!ruvido) return;
  smorza(m).value=.42; m.envMap=cupola(R,ora); m.roughness=Math.max(.12,ruvido-.06); m.metalness=.9; m.color.setScalar(1.5); }
/* il canale del cerchio è un tubo a facce: qui la luce ci scorre sopra liscia. Gli spigoli oltre 40 gradi restano vivi. Stessi triangoli; le direzioni di prima si tengono da parte per tornare indietro */
export function liscia(g,si,soglia=.766){
  const N=g.attributes.normal, D=g.userData; if(!N||!!D.lisce===!!si) return; const b=D.piatte||=N.array.slice(); D.lisce=si; N.needsUpdate=true; if(!si){ N.array.set(b); return; }
  const P=g.attributes.position, m=new Map(); for(let i=0;i<P.count;i++){ const k=[P.getX(i),P.getY(i),P.getZ(i)].map(q=>Math.round(q*2000)).join(); let l=m.get(k); if(!l) m.set(k,l=[]); l.push(i); }
  for(const l of m.values()) for(const i of l){ let x=0,y=0,z=0; for(const j of l) if(b[3*i]*b[3*j]+b[3*i+1]*b[3*j+1]+b[3*i+2]*b[3*j+2]>soglia){ x+=b[3*j]; y+=b[3*j+1]; z+=b[3*j+2]; } const q=Math.hypot(x,y,z)||1; N.setXYZ(i,x/q,y/q,z/q); }
}
