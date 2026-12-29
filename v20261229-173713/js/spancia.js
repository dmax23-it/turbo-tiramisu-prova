/* =====================================================================
   LA GOMMA CHE SI SPANCIA (29 dicembre 2026, Lorenzo: «perché le ruote affondano così?»)
   Prima la gomma restava tonda e il fondo finiva sotto la strada, che lo nascondeva: sembrava piantata nell'asfalto. Qui si deforma, solo nel disegno.
   piano = quattro numeri per ruota: pendenza della strada lungo x e z, quota della strada sotto il centro, schiacciamento in metri. Li calcola spanciate() in vista3d.js.
   Per ogni punto della gomma h = quanto è alto sulla strada:
   - sotto zero torna a filo d'asfalto, e l'appoggio diventa piatto;
   - fino al cerchio, che resta fermo, il fianco si gonfia in fuori, e un po' anche avanti e dietro: la gomma che non sta più sotto deve pur andare da qualche parte.
   mossa = altri due numeri: di quanto l'appoggio si sposta lungo l'asse della ruota (in curva) e quanta pancia fa (peso). In curva tutta la gomma tra cerchio e terra si piega di lato: niente al cerchio,
   tutto a terra. Il fianco esterno rientra sotto il cerchio, quello interno esce.
   Con schiacciamento zero non si muove niente. L'ombra resta quella della gomma tonda: la differenza sta sotto la ruota.
   Le gomme raggruppate (ruote3d.js) portano i quattro numeri in ogni copia; quelle singole (auto con livrea o importate, Garage) li prendono dalla loro ruota subito prima di disegnarsi
   ===================================================================== */
const GONFIA=1.5;      // quanto esce il fianco per ogni centimetro di schiacciamento
export function spancia(m){ const prima=m.onBeforeCompile, chiave=m.customProgramCacheKey(), u=m.userData.piano={value:[0,0,0,0]}, u2=m.userData.mossa={value:[0,0]};
  m.onBeforeCompile=(s,R)=>{ prima.call(m,s,R); s.uniforms.uPiano=u; s.uniforms.uMossa=u2; s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
#ifdef USE_INSTANCING
 attribute vec4 piano; attribute vec2 mossa;
#else
 uniform vec4 uPiano; uniform vec2 uMossa;
#endif`).replace('#include <project_vertex>',`
#ifdef USE_INSTANCING
  mat4 posaR=modelMatrix*instanceMatrix; vec4 pn=piano; vec2 ms=mossa;
#else
  mat4 posaR=modelMatrix; vec4 pn=uPiano; vec2 ms=uMossa;
#endif
  vec4 mvPosition=posaR*vec4(transformed,1.);
  if(pn.w>0.){ vec3 c=posaR[3].xyz, asse=normalize(posaR[2].xyz), av=normalize(cross(asse,vec3(0.,1.,0.))), q=mvPosition.xyz-c; float H=c.y-pn.z, h=mvPosition.y-pn.z-dot(pn.xy,q.xz), t=clamp(h/(.6*H),0.,1.), lato=dot(q,asse), lungo=dot(q,av);
    float colla=smoothstep(.55,.8,length(q-asse*lato)/H), b=(1.-t)*(.6+2.1*t)*colla*${GONFIA}*ms.y;      /* colla: vicino al cerchio la gomma e' fissata e non si muove */
    mvPosition.xyz+=asse*(clamp(lato/.08,-1.,1.)*b+ms.x*pow(1.-t,1.3)*colla)+av*clamp(lungo/(.35*H),-1.,1.)*b*.6;
    mvPosition.y+=max(0.,.004-(mvPosition.y-pn.z-dot(pn.xy,mvPosition.xz-c.xz))); }
  mvPosition=viewMatrix*mvPosition; gl_Position=projectionMatrix*mvPosition;`); };
  m.customProgramCacheKey=()=>chiave+' spancia'; return m; }
const FERMO=[0,0,0,0,0,0];
/* gomma singola: ogni ruota ha il suo materiale (carrozzeria.js), coi suoi numeri. Three.js li rilegge solo quando il materiale cambia: uno solo in quattro non basta */
export function seguiPiano(tyre,w){ tyre.onBeforeRender=(R,S,C,g,m)=>{ if(m.userData.piano){ const v=w.piano||FERMO; m.userData.piano.value=v.slice(0,4); m.userData.mossa.value=v.slice(4,6); } }; }
