import * as T from '../vendor/three.module.js';
import { FORME, attrezzi, sottoscocca } from './forme.js';
import { disegnaCerchio } from './cerchi.js';
import { disegnaGomma, battistradaValido } from './gomme.js';
import { IMPORTATE } from './importate.js';
import { stato } from './stato.js';
import { P } from './parametri.js';
import { trasparente, cristallo, dimenticaCupola } from './lucido.js';
import { misureRuote } from './misure.js';
import { FORME3 } from './forme3.js';
import { FORME2, ritoccoImportata, usaV2, usaV3, banco, scurisci } from './forme2.js';
import { spancia, seguiPiano } from './spancia.js';

/* =====================================================================
   LA CARROZZERIA (modello 3D delle auto)
   Classica, Corta e Lunga si costruiscono qui, dai numeri di CARS. Le auto speciali hanno il loro disegno in forme.js e usano gli stessi pezzi, vernici, ruote e parafanghi.
   Nessun file da scaricare: l'auto si costruisce con i numeri di CARS e con passo e carreggiata dei cursori.
   Tutto è fatto di "prismi": una fila di sagome uguali per numero di punti, unite una all'altra come le ordinate di una nave.
   Le facce dello stesso materiale finiscono in un pezzo solo: alla scheda video costa il NUMERO di pezzi, molto più del numero di triangoli.
   Assi del modello: X = avanti, Y = in alto, Z = destra dell'auto
   ===================================================================== */

const LC=h=>new T.Color(h), NERO=0x16171a;

/* IL CIELO FINTO. Vernice e vetri sembrano lucidi solo se hanno qualcosa da riflettere. Riflettere la pista vera vorrebbe dire ridisegnarla a ogni fotogramma:
   qui fotografo UNA volta una cupola azzurra, la sfoco in più livelli (PMREM) e tutte le auto riflettono quella. Niente sole nella cupola: le facce sono piatte,
   quindi un punto molto chiaro riempie di colpo tutta la faccia e sembra un adesivo bianco. Il lampo del sole lo fa già la luce della scena, più morbido */
/* una cupola per ogni disegnatore (WebGLRenderer): un'immagine preparata da uno non si può usare nell'altro. Il garage (menuauto.js) ha il suo */
const cieli=new WeakMap();
function cieloFinto(R,ora=null,quanto=1){
  if(cieli.has(R)) return cieli.get(R).texture;
  const s=new T.Scene(), g=new T.SphereGeometry(50,24,16), p=g.attributes.position, c=[], alto=LC(0x3f8fe0), orizzonte=LC(0xa9bdd2), erba=LC(0x4d5a30), k=new T.Color();
  /* i colori dell'ora (paesaggio.js), mescolati quanto dice il cursore. Dalla parte del sole un chiarore largo e morbido, senza disco (vedi sopra); la terra prende la tinta della foschia */
  let sole=null, luce=null; if(ora){ alto.lerp(LC(ora.cielo.alto),quanto); orizzonte.lerp(LC(ora.cielo.basso).multiplyScalar(.75),quanto); sole=new T.Vector3(...ora.cielo.sole).normalize(); luce=LC(ora.cielo.luce); if(ora.luce) erba.lerp(LC(ora.foschia[0]),.25*quanto); }
  for(let i=0;i<p.count;i++){ const y=p.getY(i)/50; if(y>0) k.copy(orizzonte).lerp(alto,Math.sqrt(y)); else k.copy(erba).multiplyScalar(1+0.5*y);
    if(sole&&y>-.05){ const q=(p.getX(i)*sole.x+p.getY(i)*sole.y+p.getZ(i)*sole.z)/50; k.lerp(luce,.55*quanto*ora.cielo.alone*Math.pow(Math.max(0,q),4)); } c.push(k.r,k.g,k.b); }
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  const cup=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,toneMapped:false})); s.add(cup);
  const pm=new T.PMREMGenerator(R), cielo=pm.fromScene(s,0.02); pm.dispose(); g.dispose(); cup.material.dispose();
  cieli.set(R,cielo); return cielo.texture;
}
/* rifà la cupola coi colori dell'ora (null = quelli di sempre) e la dà ai materiali che la usano. Quella vecchia si restituisce alla scheda video, se no la memoria cresce a ogni cambio */
export function tingiCielo(R,ora,quanto,materiali){ const v=cieli.get(R); cieli.delete(R); const t=cieloFinto(R,ora,quanto); for(const m of materiali) if(m.envMap) m.envMap=t; if(v) v.dispose(); }

/* la scheda video è tornata dopo essersene andata: la cupola stava solo nella sua memoria, va rifatta (altrimenti vernice e vetri riflettono il nero) */
export const dimenticaCielo=R=>{ cieli.delete(R); dimenticaCupola(R); };

/* raccoglie triangoli e colori; ogni faccia ha la sua luce (facce piatte: lo stile low poly del gioco) */
export class Pezzo{
  /* u = dove cade ogni vertice sull'immagine della livrea (UV, due numeri per vertice). Solo i pezzi con l'immagine la riempiono; se resta indietro, forma() completa con 0,0 */
  constructor(){ this.p=[]; this.c=[]; this.u=[]; }
  /* "dentro" è un punto interno al solido: serve a girare la faccia verso l'esterno, perché il retro non viene disegnato */
  tri(a,b,d,dentro,col){
    const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]], n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    if(Math.hypot(...n)<1e-7) return; if(n[0]*(a[0]-dentro[0])+n[1]*(a[1]-dentro[1])+n[2]*(a[2]-dentro[2])<0) [b,d]=[d,b];
    this.p.push(...a,...b,...d); for(let i=0;i<3;i++) this.c.push(col.r,col.g,col.b); }
  prisma(sez,colore){
    const col=LC(colore), med=l=>l.reduce((m,q)=>[m[0]+q[0]/l.length,m[1]+q[1]/l.length,m[2]+q[2]/l.length],[0,0,0]), n=sez[0].length;
    for(let k=0;k+1<sez.length;k++){ const A=sez[k], B=sez[k+1], m=med([...A,...B]); for(let i=0;i<n;i++){ const j=(i+1)%n; this.tri(A[i],A[j],B[j],m,col); this.tri(A[i],B[j],B[i],m,col); } }
    const tutti=med(sez.flat()); for(const s of [sez[0],sez[sez.length-1]]){ const m=med(s); for(let i=0;i<n;i++) this.tri(m,s[i],s[(i+1)%n],tutti,col); }
    return this; }
  /* SCARICHI (27 dicembre 2026). Si disegnano dentro il pezzo opaco come tutto il resto, ma si segna quali triangoli sono: stacca() li porta in un pezzo a sé, col metallo vero.
     Si segnano i posti e non le coordinate, così le forme possono ancora alzare o abbassare tutto dopo. foro = il buio della bocca: un disco nero 4 mm oltre la punta p, che guarda verso D */
  tubi(fn,foro=0){ const a=this.p.length; fn(); (this.segni||=[]).push([a,this.p.length,foro]); return this; }
  foro(p,D,r,n=12){ const q=Math.hypot(...D), d=D.map(v=>v/q), u0=Math.abs(d[1])<.9?[0,1,0]:[1,0,0], cr=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]], s0=cr(d,u0), k=Math.hypot(...s0), s=s0.map(v=>v/k), u=cr(s,d), m=p.map((v,i)=>v+d[i]*.004), P=t=>m.map((v,i)=>v+(Math.cos(t)*s[i]+Math.sin(t)*u[i])*r);
    return this.tubi(()=>{ for(let i=0;i<n;i++) this.tri(m,P(i/n*2*Math.PI),P((i+1)/n*2*Math.PI),p.map((v,j)=>v-d[j]),LC(0x060607)); },1); }
  stacca(){ if(!this.segni||this.u.length) return null; const m=new Pezzo(), via=new Uint8Array(this.p.length); for(const foro of [0,1]){ if(foro) m.bocche=m.p.length/3; for(const [a,b,f] of this.segni) if(f===foro) for(let i=a;i<b;i++) if(!via[i]){ m.p.push(this.p[i]); m.c.push(this.c[i]); via[i]=1; } }
    this.p=this.p.filter((_,i)=>!via[i]); this.c=this.c.filter((_,i)=>!via[i]); this.segni=null; return m; }
  /* scatola: centro, misure, e quanto si stringe in alto (1 = dritta) */
  scatola(x,y,z,l,h,w,colore,sl=1,sw=1){ const r=(Y,a,b)=>[[x-l/2*a,Y,z-w/2*b],[x+l/2*a,Y,z-w/2*b],[x+l/2*a,Y,z+w/2*b],[x-l/2*a,Y,z+w/2*b]]; return this.prisma([r(y-h/2,1,1),r(y+h/2,sl,sw)],colore); }
  forma(){ const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(this.p,3)); g.setAttribute('color',new T.Float32BufferAttribute(this.c,3)); g.computeVertexNormals();
    if(this.u.length){ const u=new Float32Array(this.p.length/3*2); u.set(this.u.slice(0,u.length)); g.setAttribute('uv',new T.BufferAttribute(u,2)); }      /* i triangoli senza UV puntano all'angolo 0,0, trasparente apposta: lì resta il colore dei vertici */
    return g; }
}

/* ruote vere: le misure stanno in misure.js */
export { LARGA_K, RUOTE_RIF, misureRuote } from './misure.js';
/* la gomma col profilo di quella del gioco (spalla smussata), ma sulle misure vere: parte dal cerchio (rc) e arriva al battistrada (r). Più la spalla è bassa, più è sottile il nero */
function gommaVera({w,r,rc}){ const h=r-rc, l=w/2, rb=rc*.20/.196; return new T.LatheGeometry([[rb,-.77*l],[rc+.67*h,-l],[r,-.73*l],[r,.73*l],[rc+.67*h,l],[rb,.77*l]].map(p=>new T.Vector2(...p)),20); }

/* =====================================================================
   LIVREA: UN'IMMAGINE STESA SULLA VERNICE (22 dicembre 2026; prova del 19 dicembre in livrea.js)
   L'immagine (1024×1024) è trasparente dove c'è la vernice: lì si vede il colore dei vertici, cioè il colore dell'auto, che quindi si cambia come sempre
   (gli avversari hanno il loro). Dove è piena si vede il disegno: righe, numeri, strisce oppure, sulle auto importate, vetri, fari e griglie dipinti dall'autore del modello.
   Un semplice «moltiplica» (quello di serie di Three.js) può solo scurire: un faro bianco su un'auto rossa verrebbe rosso. Qui invece l'immagine si STENDE sopra il colore,
   quanto dice la sua trasparenza. Immagine caricata già moltiplicata per la trasparenza (premoltiplicata): le copie rimpicciolite non fanno aloni scuri ai bordi.
   ADESIVI.value: quanto le parti dipinte sono più ruvide della vernice (gli adesivi veri non brillano: visti di sbieco, senza, il lampo del sole li sbiadisce).
   Non aggiunge ordini di disegno: la vernice ha già il suo materiale, l'immagine ci si appoggia sopra. Lo usano anche il banco delle proporzioni e il visore dell'Adattatore */
export const ADESIVI={value:.6};
export function sovrapponi(mat){ mat.onBeforeCompile=s=>{ s.uniforms.livOpaco=ADESIVI; s.fragmentShader='uniform float livOpaco;\n'+s.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>',
  '#include <color_fragment>\n#ifdef USE_MAP\n vec4 liv=texture2D(map,vMapUv);\n vec3 lc=liv.a>.004?sRGBTransferEOTF(vec4(liv.rgb/liv.a,1.)).rgb:vec3(0.);\n diffuseColor.rgb=mix(diffuseColor.rgb,lc,liv.a);\n#endif')
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n#ifdef USE_MAP\n roughnessFactor=mix(roughnessFactor,1.,liv.a*livOpaco);\n#endif'); trasparente(mat,s); };
  mat.customProgramCacheKey=()=>'livrea'; }
/* l'immagine come tela 1024×1024: domani un editor di livree ci disegnerà sopra (strisce, numeri, adesivi). flipY spento: le UV dei file glTF contano dall'alto.
   L'angolo in alto a sinistra (UV 0,0) si svuota sempre: lì puntano i triangoli senza UV (parafanghi, sotto) */
export function telaLivrea(img,R){ const c=document.createElement('canvas'); c.width=c.height=1024; const x=c.getContext('2d'); x.drawImage(img,0,0,1024,1024); x.clearRect(0,0,16,16);
  const t=new T.CanvasTexture(c); t.flipY=false; t.premultiplyAlpha=true; t.anisotropy=R&&R.capabilities?Math.min(8,R.capabilities.getMaxAnisotropy()):1; return t; }
/* una tela per auto importata e per disegnatore (gioco, Garage): le auto uguali la condividono, il colore sta nei vertici. Non si butta mai: è una per modello */
const tele=new WeakMap();
function telaImportata(IM,R){ if(!tele.has(R)) tele.set(R,new Map()); const m=tele.get(R); if(!m.has(IM)) m.set(IM,telaLivrea(IM.img,R)); return m.get(IM); }

/* C = auto (CAR()), ghost = fantasma bianco, ws = cursore "Dimensione ruote", zr = distanza della ruota dalla mezzeria.
   Restituisce la scocca (body), i quattro parafanghi e le quattro ruote, staccati perché si muovono in modo diverso */
/* i materiali dell'auto: uno per tipo di superficie. Stanno qui fuori perché le ruote di tutte le auto in gara (vista3d.js, ruote3d.js) usano gli stessi due */
const stdAuto=(env,ruv,met,forza,o={})=>{ const m=new T.MeshStandardMaterial({vertexColors:true,roughness:ruv,metalness:met,envMap:env,...o}); m.userData.riflesso=forza; return m; };
export const RUOTA={opaco:[0.85,0,0.5],metallo:[0.3,0.75,1.3]};      // ruvidezza, metallo, forza del riflesso: gomma e parte opaca del cerchio, parte lucida del cerchio
export function materialiRuote(R){ const env=cieloFinto(R); return {opaco:stdAuto(env,...RUOTA.opaco),metallo:stdAuto(env,...RUOTA.metallo)}; }

/* PEZZI RAGGRUPPATI (unisci, voce 30, 19 dicembre 2026). Per la scheda video ogni pezzo con un suo materiale è un «ordine di disegno», più uno per l'ombra:
   con le auto in gara il processore passava più tempo a dare ordini che a disegnare (ogni avversario ne costava circa 36).
   - I quattro parafanghi entrano nel pezzo della vernice. Ognuno però sale per conto suo quando la scocca scende sulla gomma (poseCar in vista3d.js):
     ogni punto sa a quale parafango appartiene (attributo «parafango», 0 = scocca) e lo spostamento arriva alla scheda video in quattro numeri (uParaf).
     Lo stesso spostamento lo fa anche il materiale dell'ombra, se no l'ombra resterebbe ferma.
   - Le ruote non si mettono nell'auto: le loro forme tornano in «ruote» e le disegna ruote3d.js, tutte le ruote di tutte le auto insieme.
   La forma è la stessa di prima, triangolo per triangolo: cambia solo come si consegna. Il fantasma e il garage non raggruppano (serve solo in gara) */
const PARAF_VS=s=>{ s.uniforms.uParaf=s.uParaf; s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float parafango; uniform vec4 uParaf;')
  .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y+=dot(uParaf,vec4(equal(vec4(parafango),vec4(1.,2.,3.,4.))));'); };
function conParafanghi(m,u){ m.onBeforeCompile=s=>{ s.uParaf=u; PARAF_VS(s); trasparente(m,s); }; m.customProgramCacheKey=()=>'parafanghi'; return m; }

/* vere = true: ruote della misura vera (misureRuote), zr non serve. false: la regola vecchia, identica a prima */
/* unisci: disegno raggruppato (voce 30). Dal 24 dicembre 2026 vale anche con le ruote vere: prima no, e da quando sono di serie la gara era tornata da 134 a 321 ordini di disegno.
   Restano a pezzi le importate (ruote e passaruota del loro modello) e chi porta una livrea stesa sulla vernice, che vuole la scocca separata dai parafanghi */
export function costruisciAuto(C,ghost,ws,zr0,R,vere=false,unisci=false){
  const body=new T.Group(), mats=[], riflettono=[], hx=s=>parseInt(s.slice(1),16), env=ghost?null:cieloFinto(R), IM=C.importata&&IMPORTATE[C.importata];
  /* le auto importate vengono da un modello fatto da altri: il verso delle facce non è garantito, quindi si disegnano tutte e due le facce. Stessi materiali, stessi pezzi */
  const lati=IM?{side:T.DoubleSide}:{};
  unisci=unisci&&!ghost&&!IM;
  const std=(ruv,met,forza,o={})=>{ const m=stdAuto(env,ruv,met,forza,{...lati,...o}); mats.push(m); riflettono.push(m); return m; };
  const bianco=ghost?new T.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:0.5,...lati}):null, velo=ghost?new T.MeshBasicMaterial({colorWrite:false}):null; if(ghost) mats.push(bianco,velo);
  const VERNICE=bianco||std(0.52,0,0.42), OPACO=bianco||std(...RUOTA.opaco), VETRO=bianco||std(0.5,0.2,2.2), METALLO=bianco||std(...RUOTA.metallo), TUBI=bianco||std(...RUOTA.metallo), GOMME_M=[0,1,2,3].map(()=>bianco||spancia(std(...RUOTA.opaco)));      /* una per ruota: con un materiale solo la scheda video teneva i numeri della prima gomma disegnata, e in salita le altre uscivano tagliate (29 dicembre 2026) */
  if(VERNICE!==bianco) { VERNICE.onBeforeCompile=s=>trasparente(VERNICE,s); VETRO.onBeforeCompile=s=>cristallo(VETRO,s); }
  const FARI=bianco||new T.MeshBasicMaterial({vertexColors:true,...lati}), STOP=bianco||new T.MeshBasicMaterial({vertexColors:true,...lati}); if(!ghost) mats.push(FARI,STOP);
  /* il fantasma si disegna in due passate: prima solo la profondità, poi il colore. Così si vede il guscio esterno e non tutti i pezzi interni sovrapposti */
  const posa=(dove,pz,mat,ombra)=>{ const g=pz.isBufferGeometry?pz:pz.forma(), m=new T.Mesh(g,mat); m.castShadow=ombra&&!ghost; if(ghost){ const v=new T.Mesh(g,velo); v.renderOrder=4; m.renderOrder=5; dove.add(v); } dove.add(m); return m; };

  const len=C.L+C.ovF+C.ovR, ox=(C.ovF-C.ovR)/2, x0=ox-len/2, x1=ox+len/2, y0=-0.3, H=C.sh, yt=y0+H, W=C.wid/2, COL=hx(C.col), ACC=hx(C.acc), TETTO=hx(C.roof);
  const ver=new Pezzo(), opa=new Pezzo(), vet=new Pezzo(), far=new Pezzo(), sto=new Pezzo();

  const v2=!!usaV2(C), F2=v2&&!IM?(usaV3(C)&&FORME3[C.style]||FORME2[C.style]):null, forma=F2||FORME[C.style]; let fondo=null, extra2=null;      /* v2: la seconda versione della forma (forme2.js), scelta coi pulsanti «Forme» */
        // fondo = il bordo di sotto della scocca, dal muso alla coda: ci si stende il pianale (sottoscocca, in forme.js)
  const IMP=IM?disegnaImportata(C,IM,{ver,opa,vet,far,sto,COL,v2}):null;
  if(IMP){ if(v2) ritoccoImportata({C,IMP,ver,opa,vet,far,sto,COL,ACC,tinta:LC}); sottoImportato(C,IMP,{ver,opa,COL}); }
  else if(forma) ({fondo=null}=extra2=forma({banco,scurisci,C,x0,x1,ox,y0,yt,W,H,COL,ACC,TETTO,ver,opa,vet,far,sto,raggi:vere&&C.gomme?misureRuote(C,ws).map(m=>m.R):[.32*ws,.32*ws],tinta:LC,attr:attrezzi({vet,tinta:LC})})||{});
  else {
  // ---- scocca: otto ordinate dal muso alla coda. [x, larghezza, fondo, sommità], le ultime tre in frazione
  const cod=C.style==='bonnet', vF=C.cabX+C.cabL/2+(C.style==='twin'?0.15:0.05), vR=cod?x0+0.16:C.cabX-C.cabL/2-(C.style==='twin'?0.5:0.12);        // dove il parabrezza e il lunotto toccano la scocca
  const ORD=[[x1,.80,.24,.66],[x1-.10,.91,.10,.80],[x1-.5,1,0,.92],[vF,1,0,1],[(vF+vR)/2,1,0,1],[x0+.42,1,0,1],[x0+.10,.93,.10,.97],[x0,.84,.26,.84]];
  const sezione=([x,w,b,t])=>{ const l=W*w, B=y0+b*H, A=y0+t*H, h=A-B, s=.13; return [[x,B,-l*.9],[x,B+h*.25,-l],[x,A-h*.3,-l],[x,A,-l+s],[x,A,l-s],[x,A-h*.3,l],[x,B+h*.25,l],[x,B,l*.9]]; };
  ver.prisma(ORD.map(sezione),COL); fondo=ORD.map(([x,w,b])=>[x,W*w*.9,y0+b*H]);
  const alt=x=>{ x=Math.max(x0,Math.min(x1,x)); for(let k=0;k+1<ORD.length;k++){ const [a,,,s]=ORD[k],[b,,,t]=ORD[k+1]; if(x<=a&&x>=b) return y0+H*(s+(t-s)*(a-x)/(a-b)); } return yt; };
  /* strisce: nastri sottili appoggiati sulla scocca, seguono le stesse ordinate */
  const striscia=(da,a,z,l,pz=ver,col=ACC,su=.012)=>{ const xs=[da,...ORD.map(o=>o[0]).filter(x=>x<da-.01&&x>a+.01),a]; pz.prisma(xs.map(x=>[[x,alt(x)-.02,z-l],[x,alt(x)+su,z-l],[x,alt(x)+su,z+l],[x,alt(x)-.02,z+l]]),col); };

  // ---- abitacolo: montanti e tetto di lamiera, vetri appoggiati sopra, rientrati dai bordi
  const tF=vF-(C.style==='twin'?.62:cod?.36:.55), tR=cod?vR+.2:vR+(C.style==='twin'?.85:.5), yc=yt-.02, ya=yt+C.cabH, wb=C.cabW/2+.07, wa=C.cabW/2*.80;
  const base=[[vR,yc,-wb],[vF,yc,-wb],[vF,yc,wb],[vR,yc,wb]], cima=[[tR,ya,-wa],[tF,ya,-wa],[tF,ya,wa],[tR,ya,wa]];
  ver.prisma([base,cima],COL);
  ver.prisma([cima.map(([x,y,z])=>[x,y-.01,z]),cima.map(([x,y,z])=>[x+(x>(tF+tR)/2?-.07:.07),y+.055,z*.88])],TETTO);
  const mez=[(vF+vR)/2,(yc+ya)/2,0];
  for(let i=0;i<4;i++){ const j=(i+1)%4, A=base[i],B=base[j],D=cima[j],E=cima[i], at=(u,v)=>[0,1,2].map(k=>(A[k]*(1-u)+B[k]*u)*(1-v)+(E[k]*(1-u)+D[k]*u)*v);
    const fian=i%2===0, pez=fian?[[.07,.5],[.55,.94]]:[[.07,.93]];                     // fiancate: due finestrini col montante in mezzo
    for(const [a,b] of pez){ const q=[at(a,.16),at(b,.16),at(b,.93),at(a,.93)], c=at((a+b)/2,.5), f=.012/Math.hypot(...c.map((v,k)=>v-mez[k])), su=q.map(p=>p.map((v,k)=>v+(c[k]-mez[k])*f*(k===1?.3:1))); const dentro=c.map((v,k)=>v-(c[k]-mez[k])*.2); vet.tri(su[0],su[1],su[2],dentro,LC(0x10161e)); vet.tri(su[0],su[2],su[3],dentro,LC(0x10161e)); } }

  // ---- particolari
  if(C.style==='stripe'){ striscia(x1-.02,vF+.02,0,.13); striscia(vR-.02,x0+.02,0,.13); }
  if(C.style==='twin') for(const z of [-.19,.19]){ striscia(x1-.02,vF+.02,z,.07); striscia(vR-.02,x0+.02,z,.07); ver.prisma([tF-.07,tR+.07].map(x=>[[x,ya+.04,z-.07],[x,ya+.067,z-.07],[x,ya+.067,z+.07],[x,ya+.04,z+.07]]),ACC); }
  if(cod) for(const z of [-.2,.2]) striscia(x1-.02,vF+.02,z,.07);
  for(const z of [-1,1]){
    far.scatola(x1-.035,y0+H*.50,z*(W*.80-.17),.09,H*.2,.26,0xfff6d8); sto.scatola(x0+.035,y0+H*.62,z*(W*.84-.22),.09,H*.17,.34,0xffffff);
    striscia(x1+.005,x1-.24,z*(W*.80-.17),.13,far,0xfff6d8,.016); striscia(x0+.13,x0-.005,z*(W*.84-.24),.17,sto,0xffffff,.022);      // fari e stop risalgono sul piano: la telecamera guarda dall'alto
    ver.scatola(vF-.18,yt+.1,z*(wb+.13),.12,.1,.2,COL,.8,.8); opa.scatola(ox,y0+.06,z*(W-.03),C.L*.5,.12,.1,NERO); }
  striscia(x0+.2,x0-.003,0,W*.84-.04,opa,NERO,.016);      // fascia nera sulla coda: muso e coda si distinguono anche da lontano, e gli stop si staccano dal rosso
  opa.scatola(x1-.02,y0+H*.30,0,.1,H*.16,W*.95,NERO); opa.scatola(x0+.02,y0+H*.32,0,.1,H*.16,W*1.1,NERO);      // presa d'aria e fascia dietro
  if(C.style==='twin'){ const xa=x0+.2; ver.scatola(xa,yt+.36,0,.42,.05,W*1.9,COL,.85,1); for(const z of [-.5,.5]) opa.scatola(xa,yt+.16,z,.16,.38,.05,NERO,.7,1); for(const z of [-1,1]) opa.scatola(xa,yt+.36,z*W*.95,.46,.18,.04,NERO); }
  }
  if(F2&&extra2.archi) C={...C,archi:extra2.archi};      /* fuori dalla catena degli if: in mezzo rubava l'«else» e disegnava la scocca generica sopra le v1 */
  /* IL SOTTO: pianale e meccanica visti da sotto, per quando l'auto si ribalta. Va nel pezzo opaco: nessun pezzo in più, solo triangoli.
     Le importate hanno già il loro (sottoImportato). Con le ruote vere i bracci arrivano alla gomma vera più interna */
  if(!IM){ const q=vere&&C.gomme?misureRuote(C,ws).reduce((p,m)=>m.z-m.Wd/2<p.z-p.Wd/2?m:p):null; sottoscocca({C,x0,x1,opa,ver,COL,cambia:F2&&extra2.sotto,zr:q?q.z:zr0,lr:q?q.Wd/2:.13*Math.min(ws,2.5)},fondo); }
  if(IM&&IM.img&&!ghost){ VERNICE.map=telaImportata(IM,R); sovrapponi(VERNICE); }      /* importata con la sua immagine: vetri, fari e griglie dipinti sopra la vernice */
  const verF=unisci?ver.forma():null;      // unisci: la vernice si posa dopo i parafanghi, insieme a loro
  const tubi=ghost?null:opa.stacca(), scarico=tubi&&{m:posa(body,tubi,OPACO,true),bocche:tubi.bocche,opaco:OPACO,metallo:TUBI};      // lucido.js, scarichi(): metallo o com'erano
  if(!unisci) posa(body,ver,VERNICE,true); posa(body,opa,OPACO,true); posa(body,vet,VETRO,false); posa(body,far,FARI,false); posa(body,sto,STOP,false);

  /* ---- parafanghi: un arco attorno a ogni ruota. Le ruote del gioco sono più grandi del vero (cursore "Dimensione ruote"), quindi l'arco segue la LORO misura.
     Coprono la parte interna della ruota: quella esterna resta visibile, perché da lì si leggono sterzo, sospensioni e bloccaggi */
  const MR=IMP?IMP.ruote:vere&&C.gomme?misureRuote(C,ws):null, rMed=MR?(MR[0].R+MR[1].R)/2:.32*ws, SC=IMP?IMP.molt:ws;      /* importata: le ruote del suo modello, qualunque sia il cursore */
  /* con le ruote vere ogni assale ha raggio, larghezza e posizione suoi; la scocca si posa sulla media dei due raggi (poseCar), quindi l'arco dell'assale con la ruota più grande sale della differenza */
  const yr=F2?extra2.yr:-.36, mezzo=C.L/2-.07;
  /* C.archi = [davanti, dietro], per le auto speciali: fuori = quanto sporge in più, alto = spessore, stretto = copre solo la gomma (da bicicletta),
     quadro = spigoloso, gonna = quanta ruota copre di fianco (parte del raggio), col = colore suo, basso = quanto l'arco scende (radianti dall'orizzontale) */
  const parafanghi=[], pezziParaf=[];
  /* RUOTE VERE, secondo giro (giudice: archi troppo grandi e vuoti attorno alle gomme strette). Stessa formula per tutte, ma che segue la gomma vera:
     - aria sopra la gomma più stretta (rr + 4 cm + 1 cm per ogni × del cursore, era 4,5 + 3): il parafango si alza da solo se la ruota sale di più (poseCar);
     - davanti lo spazio verso l'interno per lo sterzo cresce meno col raggio (6 cm + 22 % del raggio, era 10 + 28 %): una gomma alta e stretta non si porta dietro un arco largo il doppio;
     - dietro non sterza: verso l'interno basta 4 cm + 40 % di mezza gomma (era 14 cm per tutte);
     - l'arco non viene più tirato fino a 12 cm dentro il fianco della scocca, ma a 4: abbastanza per attaccarsi alla scocca senza fessura vista dall'alto */
  /* importata: i passaruota sono già nel file, uno per ruota; si montano come gli altri, così seguono la ruota se la scocca scende troppo */
  if(IMP) IMP.archi.forEach((pz,k)=>{ const g=new T.Group(); if(pz.p.length) posa(g,pz,VERNICE,true); g.position.set((k<2?1:-1)*IMP.passo/2-.05,IMP.yr,0); g.userData={yr:IMP.yr,gioco:IMP.gioco[k]}; body.add(g); parafanghi.push(g); });
  else for(let k=0;k<4;k++){ const M=MR&&MR[k<2?0:1], rr=M?M.R:.32*ws, lr=M?M.Wd/2:.13*Math.min(ws,2.5), zr=M?M.z:zr0, RI=M?rr+.04+.01*ws:rr+.045+.03*ws;
    const dentro=M?(k<2?.06+.22*Math.min(rr,.7):.04+.4*lr):(k<2?.10+.28*Math.min(rr,.7):.14), fianco=M?W-.04:W-.12;
    const ar=C.archi&&C.archi[k<2?0:1]||{}, lato=k%2?1:-1, RE=RI+(ar.alto||.06), ze=zr+lr*(k<2?-.1:.3)+(ar.fuori||0), /* davanti più stretti, per leggere lo sterzo */ zi=ar.stretto?zr-lr*.95:Math.min(zr-lr-dentro,fianco), /* davanti l'arco è più profondo: sterzando la gomma entra verso la scocca */ pz=new Pezzo(), lim=Math.acos(Math.min(.97,mezzo/RE)), a0=Math.max(lim,ar.basso||.22), NA=9, TINTA=ar.col?hx(ar.col):COL, qu=ar.quadro?(c,s)=>Math.min(ar.quadro,1/Math.max(Math.abs(c),Math.abs(s))):()=>1;
    const sez=[]; for(let i=0;i<=NA;i++){ const t=a0+(Math.PI-2*a0)*i/NA, c=Math.cos(t), s=Math.sin(t), e=qu(c,s), P=(r,z)=>ar.nudo?[c*r*.02,s*r*.02,lato*zr]:[c*r*e,s*r*e,lato*z]; /* nudo: ruota senza parafango (hot rod); il pezzo c'è lo stesso, ridotto a un puntino dentro il mozzo */ sez.push([P(RI,zi),P(RE,zi),P(RE,ze-.09),P(RE-.045,ze),P(RI,ze)]); }
    pz.prisma(sez,TINTA);
    if(ar.gonna){ const g=[]; for(let i=0;i<=NA;i++){ const t=a0+(Math.PI-2*a0)*i/NA, c=Math.cos(t), s=Math.sin(t), gi=RI*(1-ar.gonna*s*s); g.push([[c*gi,s*gi,lato*(ze-.05)],[c*RI,s*RI,lato*(ze-.05)],[c*RI,s*RI,lato*ze],[c*gi,s*gi,lato*ze]]); } pz.prisma(g,TINTA); }
    /* parete interna: chiude l'arco verso la scocca, se no da sopra si vede attraverso */
    const par=q=>{ const l=[]; for(let i=0;i<=NA;i++){ const t=a0+(Math.PI-2*a0)*i/NA; l.push([Math.cos(t)*(RI+.02),Math.sin(t)*(RI+.02),lato*q]); } return l; }; if(!ar.stretto&&!ar.nudo) pz.prisma([par(zi),par(zi+.04)],TINTA);
    const g=new T.Group(); g.position.set((k<2?1:-1)*C.L/2-.05,yr+(M?rr-rMed:0),0); if(M) g.userData={yr:yr+rr-rMed,gioco:RI-rr-.02}; body.add(g); parafanghi.push(g);
    if(unisci){ for(let i=0;i<pz.p.length;i+=3){ pz.p[i]+=g.position.x; pz.p[i+1]+=yr; } pezziParaf.push(pz); } else posa(g,pz,VERNICE,true); }      /* unito: il parafango si sposta già dove sta il suo gruppo, che resta vuoto e porta solo la posizione */
  let uParaf=null;
  if(unisci){ /* una forma sola: scocca + 4 parafanghi, con l'indice del parafango su ogni punto */
    const fp=pezziParaf.map(z=>z.forma()), tutte=[verF,...fp], n=tutte.reduce((a,g)=>a+g.attributes.position.count,0), pos=new Float32Array(3*n), col=new Float32Array(3*n), nor=new Float32Array(3*n), idx=new Float32Array(n); let o=0;
    tutte.forEach((g,k)=>{ const c=g.attributes.position.count; pos.set(g.attributes.position.array,3*o); col.set(g.attributes.color.array,3*o); nor.set(g.attributes.normal.array,3*o); idx.fill(k,o,o+c); o+=c; g.dispose(); });
    const gu=new T.BufferGeometry(); gu.setAttribute('position',new T.BufferAttribute(pos,3)); gu.setAttribute('color',new T.BufferAttribute(col,3)); gu.setAttribute('normal',new T.BufferAttribute(nor,3)); gu.setAttribute('parafango',new T.BufferAttribute(idx,1));
    uParaf={value:new T.Vector4()}; conParafanghi(VERNICE,uParaf); const m=posa(body,gu,VERNICE,true), dm=conParafanghi(new T.MeshDepthMaterial(),uParaf); m.customDepthMaterial=dm; mats.push(dm); }

  // ---- ruote: gomma con la spalla smussata, cerchio da catalogo (C.cerchio). Misure a ruota 1×: le ingrandisce poi il cursore
  const gom=new T.LatheGeometry([[.20,-.10],[.28,-.13],[.32,-.095],[.32,.095],[.28,.13],[.20,.10]].map(p=>new T.Vector2(...p)),20); gom.rotateX(Math.PI/2); { const n=gom.attributes.position.count, c=new Float32Array(3*n), k=LC(NERO); for(let i=0;i<n;i++) c.set([k.r,k.g,k.b],3*i); gom.setAttribute('color',new T.BufferAttribute(c,3)); }
  /* il cerchio: due pezzi (lucido e opaco) per lato, il sinistro è il destro allo specchio. Il disegno sta in cerchi.js */
  const cer=[-1,1].map(lato=>{ const opaco=new Pezzo(), lucido=new Pezzo(); disegnaCerchio(C.cerchio,lato,{opaco,lucido,tinta:LC}); return {opaco:opaco.forma(),lucido:lucido.forma()}; }), wheels=[];
  /* ruote vere: una gomma e un cerchio per assale, disegnati alle misure vere (il cursore li ingrandisce poi tutti uguali, in poseCar). Il cerchio del catalogo
     è disegnato per un bordo di raggio 0,196 su una gomma larga 0,26: si scala sul cerchio vero e sulla larghezza vera, il disegno resta quello */
  const tinge=g=>{ g.rotateX(Math.PI/2); const n=g.attributes.position.count, c=new Float32Array(3*n), k=LC(NERO); for(let i=0;i<n;i++) c.set([k.r,k.g,k.b],3*i); g.setAttribute('color',new T.BufferAttribute(c,3)); return g; };
  /* battistrada scolpito (gomme.js): due forme per gomma, da ferma e in corsa. La slick resta la gomma liscia di sempre, una forma sola */
  const tipoG=battistradaValido(P.gomma)/* monti la slick, vedi la slick */, scolpita=(m,corsa)=>{ const z=new Pezzo(), R=disegnaGomma(m,tipoG,corsa,{pezzo:z,tinta:LC}), sopra=z.forma(), sotto=tinge(gommaVera({...m,r:R})).toNonIndexed(), g=new T.BufferGeometry();
    for(const k of ['position','color','normal']){ const a=sotto.attributes[k].array, b=sopra.attributes[k].array, q=new Float32Array(a.length+b.length); q.set(a); q.set(b,a.length); g.setAttribute(k,new T.BufferAttribute(q,3)); }
    return g; };
  const coppia=(m,liscia)=>{ if(tipoG==='slick') return {gom:liscia()}; const a=scolpita(m,false), b=scolpita(m,true); let via=false;
    for(const [x,y] of [[a,b],[b,a]]) x.addEventListener('dispose',()=>{ if(via) return; via=true; y.dispose(); via=false; });      /* se ne butta una, si butta anche l'altra: una sola delle due è attaccata alla ruota */
    return {gom:a,gomC:b}; };
  const VECCHIA=MR?null:coppia({w:.26,r:.32,rc:.196},()=>gom);
  const ASSE=MR&&MR.map(m=>({...coppia(m,()=>tinge(gommaVera(m))),cer:cer.map(q=>{ const kr=m.rc/.196, kz=m.w/.26; return {opaco:q.opaco.clone().scale(kr,kr,kz),lucido:q.lucido.clone().scale(kr,kr,kz)}; })}));
  const spalla=m=>m.rc&&m.r?m.R*(1-m.rc/m.r):0;      // altezza della spalla disegnata: più è alta, più la gomma si piega in curva (spanciate, vista3d.js)
  for(let k=0;k<4;k++){ const A=ASSE&&ASSE[k<2?0:1], hold=new T.Group(), spin=new T.Group(); hold.add(spin); if(unisci){ const M=MR&&MR[k<2?0:1]; wheels.push(M?{hold,spin,sp:spalla(M),r:M.R,z:M.z,mezza:M.Wd/2,sc:SC}:{hold,spin}); continue; }      /* unisci: gruppi vuoti, portano solo la posa della ruota; le forme vanno a ruote3d.js */
    const FG=A||VECCHIA, tyre=posa(spin,FG.gom,GOMME_M[k],true), q=A?A.cer[k%2]:cer[k%2]; posa(spin,q.opaco,OPACO,false); posa(spin,q.lucido,METALLO,false);
    const M=MR&&MR[k<2?0:1]; const due=FG.gomC?[FG.gom,FG.gomC]:null; wheels.push(M?{hold,spin,tyre,due,sp:spalla(M),r:M.R,z:M.z,mezza:M.Wd/2,sc:SC}:{hold,spin,tyre,due}); if(!bianco) seguiPiano(tyre,wheels[k]); }
  const rr=.32*ws, RI=rr+.045+.03*ws;      /* la regola vecchia: una sola misura per tutte e quattro */
  /* cosa serve a velo.js per il disco delle ruote in corsa: quale cerchio e quanto è ingrandito, un assale per volta. Il fantasma non ce l'ha */
  const veli=ghost?null:[0,1].map(k=>{ const m=MR&&MR[k], kr=m?m.rc/.196:1, kz=m?m.w/.26:1; return {chiave:C.cerchio,kr,kz,k:[C.cerchio,kr.toFixed(4),kz.toFixed(4)].join(' ')}; });
  /* regola: quella chiesta, anche per le importate (che hanno sempre le loro ruote: propria), se no la vista 3D le ricostruirebbe a ogni fotogramma */
  if(IMP) return {body,veli,wheels,parafanghi,yr:IMP.yr,gioco:.07,mats,riflettono,stop:ghost?null:STOP,len:IMP.len,ox:IMP.ox,ws,cerchio:C.cerchio,regola:vere?'vere':'vecchia',rMed,propria:true,passoDis:IMP.passo,forme:stato.forme,battistrada:tipoG};
  return {gommeM:bianco?[]:GOMME_M,body,scarico,veli,wheels,parafanghi,yr,gioco:RI-rr-.02,mats,riflettono,stop:ghost?null:STOP,len,ox,ws,cerchio:C.cerchio,regola:vere?'vere':'vecchia',rMed:MR?rMed:.32*ws,forme:stato.forme,battistrada:tipoG,uParaf,ruote:unisci?[0,1].map(k=>{ const m=MR&&MR[k];      /* un disegno per assale: la chiave dice a ruote3d.js quali sono uguali anche su auto diverse */
    return m?{gom:ASSE[k].gom,gomC:ASSE[k].gomC,cer:ASSE[k].cer,kg:tipoG+' '+[m.r,m.rc,m.w].map(v=>v.toFixed(4)).join(' '),kc:C.cerchio+' '+[m.rc,m.w].map(v=>v.toFixed(4)).join(' ')}:{...VECCHIA,cer,kg:tipoG+' vecchia',kc:C.cerchio}; }):null};
}

/* AUTO IMPORTATA DAL BANCO DELLE PROPORZIONI (importate.js). Il file ha la scocca negli assi del gioco ma col suolo a y = 0 e gli assi dove li ha messi il banco:
   qui si porta nel sistema della scocca delle altre auto. In altezza: il mozzo sta 0,36 m sotto l'origine della scocca con l'altezza da terra 0,25 (poseCar),
   quindi con quella del banco (clr) il punto a quota y del file finisce a y − raggio − 0,11 − clr. In lunghezza: assi a ±passo/2, la scocca 5 cm avanti come le altre.
   PASSO E CARREGGIATA DEI CURSORI: la zona attorno a ogni ruota resta rigida (passaruota tondi), si allunga o si accorcia solo il tratto in mezzo;
   di lato, tutto ciò che sta oltre 50 cm dalla mezzeria si sposta in fuori di mezza differenza di carreggiata, il centro resta.
   Colori: il bianco e i grigi chiari del modello sono la vernice e prendono il colore dell'auto (così gli avversari hanno il loro); i fanali rossi vanno nel pezzo degli stop,
   che si accende in frenata; quelli chiari davanti nel pezzo dei fari. Il resto tiene il suo colore */
function disegnaImportata(C,IM,{ver,opa,vet,far,sto,COL,v2}){
  const info=IM.info, [xF,xR]=info.assi_x, xm=(xF+xR)/2, Lm=xF-xR, rr=info.ruote.diametro/2, clr=info.valori&&Number.isFinite(info.valori.clr)?info.valori.clr:.25, dy=rr+.11+clr,
    /* passo e carreggiata dei cursori muovono solo la fisica: la forma è quella approvata nel banco e resta ferma (dL e dT a zero; il codice che allunga resta per chi lo vorrà) */
    giu=v2?.07:0, /* v2: la scocca scende di 7 cm, passaruota e ruote restano dove sono */ scuro=LC(0x10161e), dL=0, h=Math.max(.1,Lm/2-rr-.15), dT=0, col=LC(COL);
  const X=x=>{ let u=x-xm; u=u>h?u+dL/2:u<-h?u-dL/2:u*(h+dL/2)/h; return u-.05; }, Z=z=>z+Math.sign(z)*dT/2*Math.min(1,Math.abs(z)/.5);
  const tinta=(c,i)=>{ const mx=Math.max(c[i],c[i+1],c[i+2]); return mx-Math.min(c[i],c[i+1],c[i+2])<.04&&mx>.5?[col.r*mx,col.g*mx,col.b*mx]:[c[i],c[i+1],c[i+2]]; };
  let x0=Infinity,x1=-Infinity;
  /* con l'immagine (IM.img), i triangoli della vernice portano le loro UV; quelli senza puntano all'angolo vuoto (0,0) */
  for(const [nome,pz] of [['vernice',ver],['opaco',opa],['vetro',vet]]){ const q=IM.parti[nome]; if(!q) continue; const {p,c}=q, u=IM.img&&q.u;
    for(let i=0;i<p.length;i+=9){ const r=c[i],g=c[i+1],b=c[i+2], stop=nome==='vernice'&&r>.6&&g<.4&&b<.4, faro=nome==='vernice'&&r>.95&&g>.85&&b>.7&&b<.95, dove=stop?sto:faro?far:pz;
      if(dove===ver&&IM.img){ const k=i/3*2; while(ver.u.length<ver.p.length/3*2) ver.u.push(0); for(let j=0;j<6;j++) ver.u.push(u?u[k+j]:0); }
      for(let j=0;j<9;j+=3){ const x=X(p[i+j]); x0=Math.min(x0,x); x1=Math.max(x1,x); dove.p.push(x,p[i+j+1]-dy-giu,Z(p[i+j+2])); dove.c.push(...(stop?[1,1,1]:v2&&nome==='vetro'?[scuro.r,scuro.g,scuro.b]:nome==='vernice'?tinta(c,i+j):[c[i+j],c[i+j+1],c[i+j+2]])); } } }
  /* passaruota: quattro pezzi, coordinate dal mozzo della loro ruota. Vernice piena come i parafanghi delle altre auto */
  const archi=[0,1,2,3].map(()=>new Pezzo()), vicino=[9,9,9,9], q=IM.parti.passaruota;
  if(q) for(let i=0;i<q.p.length;i+=9){ const p=q.p, cx=(p[i]+p[i+3]+p[i+6])/3, cz=(p[i+2]+p[i+5]+p[i+8])/3, k=(cx>xm?0:2)+(cz>0?1:0), xa=cx>xm?xF:xR;
    for(let j=0;j<9;j+=3){ archi[k].p.push(p[i+j]-xa,p[i+j+1]-rr,p[i+j+2]+Math.sign(cz)*dT/2); archi[k].c.push(col.r,col.g,col.b); vicino[k]=Math.min(vicino[k],Math.hypot(p[i+j]-xa,p[i+j+1]-rr)); } }
  /* ruote: la misura del modello salvato (già × il moltiplicatore), disegnate alla misura vera e ingrandite di quel moltiplicatore come le «ruote vere» */
  const R=info.ruote, m=R.moltiplicatore||1.5, cerchio=R.cerchio_vero||(+(/R\s*(\d+)/.exec(R.sigla_vera||'')||[0,0])[1]*.0254)||R.diametro/m*.64, gd=info.valori&&info.valori.gd||1,
    ruote=[0,1].map(i=>{ const Rd=R.diametro/2, w=R.larga/m, r=Rd/m, z=(R.carreggiata?R.carreggiata[i]:2)/2+dT/2; return {w,r,rc:Math.min(r-.03,cerchio/2*gd),R:Rd,Wd:R.larga,z}; });
  /* le misure della scocca per il sotto: fondo della fiancata (dal banco) e, per ogni tratto, quanto è larga la parte bassa */
  const fondo=(info.misure&&info.misure['Fondo fiancata']||rr)-dy-giu, basso=[];
  for(const nome of ['vernice','opaco']){ const p=IM.parti[nome]&&IM.parti[nome].p; if(p) for(let i=0;i<p.length;i+=3) if(p[i+1]-dy-giu<fondo+.12) basso.push([X(p[i]),Math.abs(Z(p[i+2]))]); }
  /* dove finisce la parte bassa davanti e dietro: il pianale e lo scarico si fermano lì, non sotto il bordo dell'alettone */
  let xb0=Infinity,xb1=-Infinity; for(const [x] of basso){ xb0=Math.min(xb0,x); xb1=Math.max(xb1,x); } if(!basso.length){ xb0=x0; xb1=x1; }
  return {archi,dy,yr:rr-dy,xb0,xb1,gioco:vicino.map(v=>v<9?Math.max(.02,v-rr-.02):.07),ruote,molt:m,len:x1-x0,ox:(x0+x1)/2,x0,x1,fondo,basso,passo:Lm,xF:Lm/2-.05,xR:-Lm/2-.05,ruotaZ:ruote.map(q=>q.z-q.Wd/2)};
}

/* IL SOTTO di un'auto importata (regola del 19 dicembre: le auto si ribaltano, ognuna ha il sotto disegnato). Racconta la meccanica della scheda (C.motore, C.set.drive):
   pianale chiuso, blocco motore e coppa dove sta il motore, cambio, tunnel e differenziale se spinge dietro, scarico fino alla coda, serbatoio, bracci verso le ruote.
   Colori scuri e opachi, un filo del colore della carrozzeria sul bordo del pianale: capovolta si riconosce. Tutto nei pezzi che ci sono già (opa e ver), solo forma:
   non sporge più di 6 cm sotto il pianale, che sta al fondo della fiancata */
function sottoImportato(C,I,{ver,opa,COL}){
  /* secondo giro (giudice, 21 dicembre): pianale grigio medio e pezzi scuri sopra, così si leggono; alluminio spento per cambio e semiassi */
  const y=I.fondo+.005, PIANALE=0x5b5f66, FERRO=0x2b2d31, NERO=0x1c1d20, ALLU=0x6c7076, RUGGINE=0x4d4a47, CAMBIO=0x8a8e94, s=C.set||{}, dietro=(s.drive||'rwd')!=='fwd', davanti=s.drive==='fwd'||s.drive==='awd';
  /* larghezza del pianale lungo l'auto: un po' dentro la parte bassa della scocca */
  const larga=x=>{ let w=0; for(const [px,pz] of I.basso) if(Math.abs(px-x)<.12) w=Math.max(w,pz); return Math.max(.2,w-.06); };
  const xs=[0,1,2,3,4,5,6].map(i=>I.xb0+.15+(I.xb1-I.xb0-.30)*i/6);
  opa.prisma(xs.map(x=>{ const l=larga(x); return [[x,y-.03,-l],[x,y,-l],[x,y,l],[x,y-.03,l]]; }),PIANALE);
  ver.prisma(xs.map(x=>{ const l=larga(x)+.015; return [[x,y-.012,-l],[x,y+.004,-l],[x,y+.004,l],[x,y-.012,l]]; }),COL);       // il filo di vernice sul bordo
  const box=(x,z,l,w,h,c)=>opa.scatola(x,y-.03-h/2,z,l,h,w,c);
  /* motore: davanti = sopra l'asse anteriore, centrale = subito dietro l'asse anteriore, dietro = oltre l'asse posteriore */
  const dove=C.motore||'davanti', xm=dove==='dietro'?I.xR-.35:dove==='centrale'?I.xF-.38:I.xF+.05;
  box(xm,0,.55,.56,.045,FERRO); box(xm,0,.34,.36,.06,NERO);                                             // blocco e coppa dell'olio
  const xc=dove==='dietro'?xm+.5:xm-.5; box(xc,0,.46,.30,.05,CAMBIO);                                     // cambio, attaccato al motore
  if(dietro&&dove!=='dietro'){ box((xc-.23+I.xR+.2)/2,0,Math.max(.1,xc-.23-I.xR-.2),.16,.035,NERO); box(I.xR,0,.30,.24,.07,RUGGINE); }      // tunnel dell'albero e differenziale dietro
  if(davanti&&dove!=='davanti') box(I.xF,0,.26,.22,.06,RUGGINE);
  /* semiassi verso le ruote che spingono, bracci verso tutte */
  for(const z of [-1,1]){ for(const [xa,i,sp] of [[I.xF,0,davanti||dove==='davanti'&&!dietro],[I.xR,1,dietro]]){ const zi=I.ruotaZ[i]-.03, l=Math.max(.1,zi-.14);
      box(xa+.13,z*(.14+l/2),.05,l,.03,FERRO); box(xa-.13,z*(.14+l/2),.05,l,.03,FERRO); if(sp) box(xa,z*(.14+l/2),.06,l,.035,CAMBIO); } }
  box(I.xR+.48,0,.44,.72,.04,0x40444a);                                                                        // serbatoio, davanti all'asse dietro
  /* scarico: dal motore alla coda sul lato destro, due terminali che escono di poco */
  /* scarico: tubo dal motore lungo il tunnel, silenziatore largo dietro l'asse posteriore, due terminali che spuntano appena sotto il paraurti. Tutto attaccato al pianale (y), niente pezzi sospesi */
  const xs0=dove==='dietro'?xm-.3:xm-.2, xsil=I.xb0+.34, xs1=xsil+.2; box((xs0+xs1)/2,.24,Math.max(.1,xs0-xs1),.07,.04,ALLU);
  box(xsil,.28,.36,.34,.07,0x55585e);
  for(const z of [.2,.36]) box(I.xb0+.1,z,.18,.06,.05,0x9a9ea4);
}

/* FIGURINA del cerchio per il pannello: gli stessi triangoli della ruota vera, disegnati in 2D su un riquadro. Così figurina e auto non possono essere diverse.
   Si disegnano dal più lontano al più vicino (metodo del pittore); la luce è un conto a spanne: una faccia è chiara se guarda in alto a sinistra */
export function iconaCerchio(cv,chiave){ const x=cv.getContext('2d'), W=cv.width, S=W/2/.232, opaco=new Pezzo(), lucido=new Pezzo(), L=[]; disegnaCerchio(chiave,1,{opaco,lucido,tinta:LC});
  x.clearRect(0,0,W,W); x.fillStyle='#101114'; x.beginPath(); x.arc(W/2,W/2,W/2-1,0,7); x.fill(); const c=new T.Color();
  for(const {p,c:k} of [opaco,lucido]) for(let i=0;i<p.length;i+=9){ const u=[p[i+3]-p[i],p[i+4]-p[i+1],p[i+5]-p[i+2]], v=[p[i+6]-p[i],p[i+7]-p[i+1],p[i+8]-p[i+2]], n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]], m=Math.hypot(...n); if(n[2]/m<.05) continue;
    c.setRGB(k[i],k[i+1],k[i+2]).multiplyScalar(Math.max(.15,(.62*n[2]-.45*n[0]+.6*n[1])/m*1.5)); L.push([p[i+2]+p[i+5]+p[i+8],'#'+c.getHexString(),p,i]); }
  L.sort((a,b)=>a[0]-b[0]); x.lineWidth=.7; for(const [,col,p,i] of L){ x.fillStyle=x.strokeStyle=col; x.beginPath(); for(let j=0;j<9;j+=3) x[j?'lineTo':'moveTo'](W/2+p[i+j]*S,W/2-p[i+j+1]*S); x.closePath(); x.fill(); x.stroke(); } }
