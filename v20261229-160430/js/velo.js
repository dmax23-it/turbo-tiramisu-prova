import * as T from '../vendor/three.module.js';
import { disegnaCerchio } from './cerchi.js';
import { Pezzo } from './carrozzeria.js';

/* =====================================================================
   IL VELO DELLE RUOTE IN CORSA (24 dicembre 2026)
   Lorenzo: «le ruote sembra quasi che si fermino in certi momenti […] e poi ripartano, e questo aumenta il senso di lentezza».
   È l'effetto della ruota di carro nei film. Lo schermo mostra 60 fotografie al secondo: con cinque razze, se tra una foto e l'altra la ruota fa esattamente un quinto di giro,
   ogni razza prende il posto di quella accanto e la ruota sembra ferma; se fa di più di mezzo passo, sembra girare all'indietro. Sulla Classica succede a 62 e 124 km/h,
   e sterzando, che toglie due o tre km/h, si attraversa proprio quella soglia.
   L'occhio, dal vero, non vede le razze: vede un disco sfumato. Quindi: per ogni cerchio si calcola di che colore è in media ogni anello, buchi compresi, e se ne fa un disco
   che copre le razze man mano che la ruota accelera. Il disco ha qualche riflesso irregolare: un disegno che non si ripete nel giro non può sembrare fermo.
   Solo grafica: la fisica non lo sa.
   ===================================================================== */
const ANELLI=[.004,.03,.055,.085,.115,.145,.17,.188], LATI=36, dischi=new Map();
/* RIFLESSI: quattro lampi [dove, larghezza, forza], a distanze tutte diverse, se no torneremmo da capo. I posti vengono da un conto: da 45 a 220 km/h il disegno non è mai simile
   a quello del fotogramma prima (somiglianza sotto −0,25; con cinque razze arriva a 1, identico, a 124 km/h). Li disegna la scheda video, perché cambiano con la velocità:
   una macchina fotografica con l'otturatore aperto per un terzo dell'immagine (POSA) vede ogni lampo allungarsi di quanto la ruota gira in quel tempo («scia», in radianti).
   La luce è sempre quella: scia lunga il doppio = lampo largo e pallido. A 40 km/h si contano, a 200 il disco è quasi uniforme.
   La base è scura: tra una razza e l'altra si vede il buio, e un disco chiaro sembra un coperchio */
const LAMPI=[[.53,.24,.65],[1.79,.14,1.15],[4.09,.20,.50],[4.97,.12,.80]], BASE=.26, POSA=.35;
const RIFLESSO=`float riflesso(float a,float scia){ float s=${BASE};
${LAMPI.map(([c,l,f])=>`  { float d=abs(a-${c.toFixed(2)}); d=min(d,6.28319-d); float w=sqrt(${(l*l).toFixed(4)}+scia*scia); s+=${(l*f).toFixed(4)}/w*exp(-d*d/(w*w)); }`).join('\n')}
  return s; }`;

/* il disco del cerchio "chiave" per un lato (−1 sinistra, 1 destra), alle misure del catalogo. Si calcola una volta sola e si tiene */
export function discoVelo(chiave,lato){ const k=chiave+lato; if(dischi.has(k)) return dischi.get(k);
  const op=new Pezzo(), lu=new Pezzo(); disegnaCerchio(chiave,lato,{opaco:op,lucido:lu,tinta:h=>new T.Color(h)});
  /* solo le facce rivolte fuori dall'auto. Si guarda la ruota da fuori e si chiede, punto per punto, quale faccia sta davanti */
  const F=[]; for(const {p,c} of [op,lu]) for(let i=0;i<p.length;i+=9){ const d=(p[i+3]-p[i])*(p[i+7]-p[i+1])-(p[i+6]-p[i])*(p[i+4]-p[i+1]); if(d*lato>1e-9) F.push([p[i],p[i+1],p[i+2]*lato,p[i+3],p[i+4],p[i+5]*lato,p[i+6],p[i+7],p[i+8]*lato,d,c[i],c[i+1],c[i+2]]); }
  const guarda=(x,y)=>{ let z=-9, q=null; for(const f of F){ const u=((x-f[0])*(f[7]-f[1])-(f[6]-f[0])*(y-f[1]))/f[9], v=((f[3]-f[0])*(y-f[1])-(x-f[0])*(f[4]-f[1]))/f[9]; if(u<0||v<0||u+v>1) continue; const zz=f[2]+u*(f[5]-f[2])+v*(f[8]-f[2]); if(zz>z){ z=zz; q=f; } } return q&&[z,q]; };
  const n=ANELLI.length-1, col=[], alto=[]; for(let i=0;i<n;i++){ const m=[0,0,0]; let tot=0, z=.02; for(let j=0;j<4;j++){ const r=ANELLI[i]+(ANELLI[i+1]-ANELLI[i])*(j+.5)/4; for(let a=0;a<60;a++){ const t=(a+.37)/60*2*Math.PI, g=guarda(r*Math.cos(t),r*Math.sin(t)); if(!g) continue; tot++; z=Math.max(z,g[0]); for(let h=0;h<3;h++) m[h]+=g[1][10+h]; } } col.push(m.map(v=>v/(tot||1))); alto.push(z); }
  const zb=ANELLI.map((_,i)=>Math.max(alto[Math.max(0,i-1)],alto[Math.min(n-1,i)])+.002), pos=[], tin=[], nor=[];
  /* ogni bordo prende il colore a metà tra i due anelli che divide: a gradini netti sembrava un copricerchio */
  const tinta=ANELLI.map((_,i)=>col[Math.max(0,i-1)].map((v,h)=>(v+col[Math.min(n-1,i)][h])/2));
  const punto=(i,a)=>{ const r=ANELLI[i], t=a/LATI*2*Math.PI; pos.push(r*Math.cos(t),r*Math.sin(t),zb[i]*lato); tin.push(...tinta[i]); nor.push(Math.cos(t)*.35,Math.sin(t)*.35,lato*.94); };
  for(let i=0;i<n;i++) for(let a=0;a<LATI;a++) for(const [h,b] of lato>0?[[i,a],[i+1,a],[i+1,a+1],[i,a],[i+1,a+1],[i,a+1]]:[[i,a],[i+1,a+1],[i+1,a],[i,a],[i,a+1],[i+1,a+1]]) punto(h,b);
  const g=new T.BufferGeometry(); for(const [nome,v] of [['position',pos],['color',tin],['normal',nor]]) g.setAttribute(nome,new T.Float32BufferAttribute(v,3)); dischi.set(k,g); return g; }

/* quanto si vede il disco, da 0 a 1, secondo i radianti al secondo: comincia a 13 km/h e a 52 le razze sono sparite (ruota da 46 cm): prima dei 62, dove sembrerebbero ferme.
   Da lì in su cambia la scia dei riflessi, che continua ad allungarsi con la velocità */
export const quantoVelo=om=>{ const t=Math.max(0,Math.min(1,(Math.abs(om)-8)/24)); return t*t*(3-2*t); };

/* tutti i dischi di tutte le auto insieme, come in ruote3d.js: una InstancedMesh per misura e per lato. "velo" = trasparenza e scia di ogni copia */
export function creaVeli(ruota,max){ const gruppo=new T.Group(), veli=new Map(), mat=ruota.clone(); mat.transparent=true; mat.depthWrite=false; mat.userData={...ruota.userData};
  mat.onBeforeCompile=s=>{ s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 velo; varying vec2 vVelo; varying vec2 vRuota;').replace('#include <begin_vertex>','#include <begin_vertex>\nvVelo=velo; vRuota=position.xy;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vVelo; varying vec2 vRuota;\n'+RIFLESSO).replace('#include <color_fragment>','#include <color_fragment>\nfloat giro=atan(vRuota.y,vRuota.x); diffuseColor.rgb*=riflesso(giro<0.?giro+6.28319:giro,vVelo.y); diffuseColor.a*=vVelo.x;'); }; mat.customProgramCacheKey=()=>'velo';
  const via=v=>{ gruppo.remove(v.I); v.I.geometry.dispose(); v.I.dispose(); };
  /* prepara = tutti i dischi, trasparenti del tutto: la scheda video li conosce prima che servano (scalda() in vista3d.js). Senza, il gioco inciampava di 35-40 ms al semaforo verde */
  function aggiorna(modelli,prepara){ for(const v of veli.values()) v.I.count=0;
    for(const M of modelli){ if(!M.veli||!M.g.visible) continue; M.wheels.forEach((w,i)=>{ if(!prepara&&!(w.velo>.02)||!w.hold.visible) return;
      const m=M.veli[i<2?0:1], lato=i%2?1:-1, k=m.k+lato; let v=veli.get(k);
      if(!v){ const g=discoVelo(m.chiave,lato).clone().scale(m.kr,m.kr,m.kz), a=new T.InstancedBufferAttribute(new Float32Array(2*max),2); a.setUsage(T.DynamicDrawUsage); g.setAttribute('velo',a); const I=new T.InstancedMesh(g,mat,max); I.count=0; I.frustumCulled=false; I.receiveShadow=true; I.renderOrder=1; gruppo.add(I); veli.set(k,v={I,a}); }
      if(v.I.count>=max) return; w.spin.updateWorldMatrix(true,false); v.a.array[2*v.I.count]=prepara?0:w.velo; v.a.array[2*v.I.count+1]=(w.scia||0)*POSA; v.I.setMatrixAt(v.I.count++,w.spin.matrixWorld); }); }
    for(const {I,a} of veli.values()){ I.visible=I.count>0; if(I.visible){ I.instanceMatrix.needsUpdate=true; a.needsUpdate=true; } }
    if(veli.size>16) for(const [k,v] of veli) if(!v.I.count){ via(v); veli.delete(k); } }
  return {gruppo,aggiorna,mat}; }
