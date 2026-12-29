import { caratteri } from './cruscotto.js';
import { targhetta } from './targhette.js';
import { vernice } from './vernice.js';
import { stato, G3, $, ganci } from './stato.js';
import { P, g, CAR, URTI, livello, D2R, altBar } from './parametri.js';
import { OSTACOLI, PISTA, inTerra, pathTerra, QUOTA, INCL, HALF, KERBW, GRASSW, CL, N, TAN, CURV, RL, minX, minY, maxX, maxY, pathAll, pathKerb, CORDOLI, pathGravel, FONDI, CASE, CANALA, ACQUA, GHIACCIO, terrainAt, ASPH, KERB, PAVE, LARGHE, mezza, allarga, nastro, GRASS, GRAVEL, TERRA } from './pista.js';
import { JMP, HmR, HbR, Hm, crepaS } from './terreno.js';
import { lap, SECT } from './cronometro.js';
import { mappa, mettiRiquadri, posto } from './riquadri.js';
import { car, tel, skids, EV, angoloRuota, TUA, conAuto } from './fisica.js';
import { gara, GARA, inGara } from './gara.js';
import { linea, livelliLinea } from './assistenza.js';

/* =====================================================================
   DISEGNO
   ===================================================================== */
const cv=document.getElementById('cv'), ctx=cv.getContext('2d');
let DPR=1;
export function size(){
  const r=cv.getBoundingClientRect(); DPR=Math.min(stato.dprMax,window.devicePixelRatio||1);
  stato.W=r.width; stato.H=r.height; cv.width=stato.W*DPR; cv.height=stato.H*DPR;
  stato.ppmBase=stato.H>stato.W*1.2?stato.W/78:Math.max(stato.W,stato.H)/98; stato.ppm=stato.ppmBase*zoomV(); layoutView(); ganci.ridimensiona();
}
const ro=new ResizeObserver(size); ro.observe(cv);

export const cones=[]; for(let i=-5;i<=5;i++) cones.push([i*12,-6]);
/* Telecamera: non sta sull'auto ma DAVANTI, dove l'auto sarà tra ~1,2 s.
   Così la curva entra nello schermo prima di essere dentro lo spazio di frenata. */
export const cam={x:0,y:0};
// zona libera dello schermo: sul telefono in verticale escludo la fascia in alto (telemetria, minimappa) e i tasti in basso
export function layoutView(){
  mettiRiquadri();      // quelli spostati a mano, prima di misurare
  const st=document.getElementById('stage').getBoundingClientRect();
  const rel=el=>{const r=el.getBoundingClientRect(); return {l:r.left-st.left,t:r.top-st.top,r:r.right-st.left,b:r.bottom-st.top};};
  const telEl=document.getElementById('tel'), tel=telEl.classList.contains('off')?{l:0,t:0,r:0,b:0}:rel(telEl);   // chiusa: non occupa spazio
  const {bw,bh,x0,y0}=mappa(mapW()), mm=bw?{l:x0,t:y0,r:x0+bw,b:y0+bh}:null;
  const mb=document.getElementById('mapBox'); mb.hidden=!bw||(stato.view==='plastico'&&stato.mode==='pista'); mb.style.width=bw+'px'; mb.style.height=bh+'px'; mb.style.left=x0+'px'; mb.style.top=y0+'px'; mb.style.right='auto';   // la mappa è disegnata: questo riquadro vuoto le sta sopra e regge la ×
  const padEl=document.getElementById('pad'), pad=getComputedStyle(padEl).display!=='none'?rel(padEl):null;
  const portrait=stato.H>stato.W*1.2, padT=pad?Math.min(...[...padEl.children].filter(c=>!c.dataset.mosso).map(c=>rel(c).t),stato.H):0;
  /* tasti touch: in verticale occupano tutta la fascia in basso; in orizzontale solo i due angoli, e in mezzo la pista si vede */
  const tasti=!pad?[]:portrait?[{l:0,t:padT,r:stato.W,b:stato.H}]:[...padEl.children].map(rel);
  const gh=document.getElementById('garaH'); if(!posto('garaH')) gh.style.top=(bw&&!posto('mapBox')?mm.b+(stato.W<=600?4:10):10)+'px';      // la classifica sta sotto la minimappa
  stato.HUD=[tel].concat(mm?[mm]:[]).concat(tasti); if(!gh.hidden) stato.HUD.push(rel(gh));
  const gEl=document.getElementById('giri'), gr=gEl.classList.contains('off')?null:rel(gEl); if(gr) stato.HUD.push(gr);
  /* in verticale la zona libera è tra ciò che sta nella metà alta e ciò che sta nella metà bassa */
  const alti=[tel,mm,gr].filter(r=>r&&(r.t+r.b)/2<stato.H/2&&r.b>r.t), bassi=[gr,tel,mm].filter(r=>r&&(r.t+r.b)/2>=stato.H/2);
  stato.freeT=portrait?Math.max(0,...alti.map(r=>r.b))+6:0; stato.freeB=portrait?Math.min(pad?padT:stato.H,...bassi.map(r=>r.t-4),stato.H):stato.H;
  stato.VCX=stato.W/2; stato.VCY=(stato.freeT+stato.freeB)/2;
}
/* Telecamera senza scatti:
   - segue l'auto ESATTAMENTE (niente ritardo che poi va recuperato di colpo)
   - solo l'ANTICIPO (dove sarai tra ~1,8 s) si sposta in modo morbido
   - lo spostamento per non finire sotto telemetria e minimappa è calcolato in pixel e ammorbidito anche lui */
export const camOff={x:0,y:0}, hudOff={x:0,y:0};
export function updateCam(dt){
  const in3D=stato.view!=='2d' && G3.ok && G3.ppm3;
  const kx=in3D?G3.ppm3:stato.ppm, ky=in3D?G3.ppm3y:stato.ppm;          // pixel per metro, orizzontale e verticale
  const look=1.4, mx=0.24*stato.W/kx, my=0.24*(stato.freeB-stato.freeT)/ky;   // l'auto resta almeno a un quarto dal bordo
  const ox=Math.max(-mx,Math.min(mx,car.vx*look)), oy=Math.max(-my,Math.min(my,car.vy*look));
  const k=Math.min(1,dt*2.2); camOff.x+=(ox-camOff.x)*k; camOff.y+=(oy-camOff.y)*k;
  // dove finirebbe l'auto sullo schermo con il solo anticipo
  const sx=stato.VCX-camOff.x*kx, sy=stato.VCY+camOff.y*ky, m=Math.max(55,kx*3.5);   // margine: almeno mezza auto abbondante oltre il bordo del riquadro
  let tx=0, ty=0;
  for(const R of stato.HUD){
    if(sx>R.l-m&&sx<R.r+m&&sy>R.t-m&&sy<R.b+m){
      const opts=[[R.r+m-sx,0],[R.l-m-sx,0],[0,R.b+m-sy],[0,R.t-m-sy]].filter(([dx,dy])=>{const nx=sx+dx,ny=sy+dy;return nx>m&&nx<stato.W-m&&ny>m&&ny<stato.H-m;});
      if(opts.length){ opts.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b)); tx+=opts[0][0]; ty+=opts[0][1]; }
    }
  }
  const kh=Math.min(1,dt*5); hudOff.x+=(tx-hudOff.x)*kh; hudOff.y+=(ty-hudOff.y)*kh;
  cam.x=car.x+camOff.x-hudOff.x/kx; cam.y=car.y+camOff.y+hudOff.y/ky;
}
export const toS=(x,y)=>[stato.VCX+(x-cam.x)*stato.ppm, stato.VCY-(y-cam.y)*stato.ppm];
const worldT=(c=ctx)=>c.setTransform(DPR*stato.ppm,0,0,-DPR*stato.ppm,DPR*(stato.VCX-cam.x*stato.ppm),DPR*(stato.VCY+cam.y*stato.ppm));

/* Texture: piccole piastrelle disegnate una volta e ripetute in coordinate del MONDO,
   così scorrono sotto l'auto e danno la sensazione di velocità. */
export function tile(px,meters,paint,dst=ctx){
  const c=document.createElement('canvas'); c.width=c.height=px; const x=c.getContext('2d'); paint(x,px);
  const p=dst.createPattern(c,'repeat'); const s=meters/px; p.setTransform(new DOMMatrix([s,0,0,s,0,0])); return p;
}
export const speck=(x,n,px,cols,sz)=>{for(let i=0;i<n;i++){x.fillStyle=cols[i%cols.length]; x.fillRect(Math.random()*px|0,Math.random()*px|0,sz,sz);}};
/* COLORI DELL'AMBIENTE (PISTA.ambiente). Il primo è il fondo, gli altri i granelli. erba ha due fondi: le strisce del taglio. Le voci col 3 sono della vista 3D, più chiare perché lì ci sono le ombre vere */
const AMBIENTI={
  '':{erba:['#3d7b38','#478540'],erbaG:['#36712f','#4f8c47','#3a7634'],ghiaia:['#cbb58a','#b59f74','#dcc79c','#a8916a','#e6d6b2'],fuori:['#1f2a22','#243026','#1a241c','#2a352b'],fuori3:['#6f9a4c','#678f46','#79a555','#6a9449'],ghiaia3:['#d2bd92','#c4ae83','#ddc9a1','#bfa77c'],riflesso:0x6b7a45,scarpa:'#9b8552'},
  neve:{erba:['#bccbd6','#c5d3dc'],erbaG:['#b0c1ce','#cfdae2','#b8c8d3'],ghiaia:['#eef3f6','#dfe8ee','#f8fbfc','#d4e0e8','#ffffff'],fuori:['#8fa1ad','#97a9b5','#8698a4','#a0b1bc'],fuori3:['#b4c5d1','#a9bbc8','#c1cfd9','#adbfcc'],ghiaia3:['#dde6ec','#cfdae2','#e8eef2','#c5d2dc'],riflesso:0xa9b8c4,scarpa:'#8e969c'},
  deserto:{erba:['#b98752','#c18f59'],erbaG:['#ad7b48','#cb9a64','#b5834e'],ghiaia:['#e3c48c','#d4b47b','#eed29e','#caa96f','#f3dcae'],fuori:['#6b4a30','#735135','#63442b','#7b583a'],fuori3:['#d19b61','#c68f56','#dba86f','#cb955b'],ghiaia3:['#ecd19c','#dfc28b','#f4dcac','#d6b87f'],riflesso:0x9a6f45,scarpa:'#a0623a'},
  dune:{erba:['#5f8046','#69894d'],erbaG:['#56763f','#7b9455','#8d9a5f'],ghiaia:['#dccb9c','#cdbb8a','#e9dab0','#c2ae7c','#f0e4c0'],fuori:['#3a3c2b','#424431','#333526','#4a4a36'],fuori3:['#a9ad74','#9ca36a','#c4bb86','#8f9b60'],ghiaia3:['#e6d7a9','#d9c896','#efe2ba','#cfbd8a'],riflesso:0x8c8a5c,scarpa:'#b3a06c'},
  autunno:{erba:['#6b7a35','#75843d'],erbaG:['#5f6d2d','#8a8a40','#9a7434'],ghiaia:['#b79f78','#a38b64','#c9b28b','#95805b','#d3bf9a'],fuori:['#2c2a1c','#343020','#262417','#3d3624'],fuori3:['#8f8a45','#857f3d','#a1893f','#97703a'],ghiaia3:['#c2a981','#b39a72','#d0b992','#a98f69'],riflesso:0x7d6f3c,scarpa:'#86693f'} };
export const AMB=()=>AMBIENTI[PISTA.ambiente||''];
export function makePAT(d){ const A=AMB(); return {
  asph: tile(64,6,(x,n)=>{x.fillStyle='#46484d';x.fillRect(0,0,n,n); speck(x,900,n,['#3d3f44','#505258','#4a4c51','#414348'],1);
},d),
  grass: tile(256,16,(x,n)=>{x.fillStyle=A.erba[0];x.fillRect(0,0,n,n/2); x.fillStyle=A.erba[1];x.fillRect(0,n/2,n,n/2); speck(x,9000,n,A.erbaG,1);},d),
  gravel: tile(64,4,(x,n)=>{x.fillStyle=A.ghiaia[0];x.fillRect(0,0,n,n); speck(x,1100,n,A.ghiaia.slice(1),2);},d),
  terra: tile(256,12,(x,n)=>{x.fillStyle='#a2673c';x.fillRect(0,0,n,n); speck(x,5000,n,['#93592f','#b0744a','#9a6036','#8a5430'],2);},d),
  out: tile(128,10,(x,n)=>{x.fillStyle=A.fuori[0];x.fillRect(0,0,n,n); speck(x,2400,n,A.fuori.slice(1),2);},d),
}; }
let PAT=makePAT(ctx), patDi=PISTA.ambiente;

/* Cartelli di frenata: 100, 50 e 25 m prima di ogni curva stretta, sul lato esterno */
export const BOARDS=[];
/* Grandezza dei cartelli rispetto a quella di prima (1 = 3,4 × 1,9 m). Lorenzo, 18 dicembre 2026: in corsa non si leggevano. A 160 km/h la telecamera
   sale a 112 m e un cartello di 1,9 m diventava di 21 punti sullo schermo, con lettere di 13 punti che scorrono di 8 punti a ogni immagine:
   l'occhio le impasta. Raddoppiando, le lettere arrivano a circa 26 punti, quanto un titolo. Vale per il 3D e per il 2D */
export const CARTELLO=2;
export function nuovaPista2D(){                               // quando si cambia pista: cartelli nuovi, ombreggiatura da rifare
  BOARDS.length=0; SHADE=null; if(patDi!==PISTA.ambiente){ patDi=PISTA.ambiente; PAT=makePAT(ctx); }
  const hot=CURV.map((k,i)=>Math.abs(k)>1/(5*mezza(i)));
  for(let e=0;e<N;e++){
    if(!hot[e]||hot[(e-1+N)%N]) continue;                    // inizio di una curva
    let k=0; for(let j=0;j<20;j++) k+=CURV[(e+j)%N];
    const side=k>0?1:-1;                                      // curva a sinistra → cartelli a destra (esterno)
    for(const dist of PISTA.frenate||[100,50,25]){
      const i=(e-dist+N)%N; let clear=true;
      for(let j=1;j<dist;j++) if(hot[(e-j+N)%N]){clear=false;break;}
      if(!clear) continue;
      const nx=TAN[i][1]*side, ny=-TAN[i][0]*side, off=mezza(i)+KERBW+3;
      BOARDS.push({x:CL[i][0]+nx*off,y:CL[i][1]+ny*off,t:String(dist),ox:nx,oy:ny,tx:TAN[i][0],ty:TAN[i][1]});      // ox, oy: verso l'esterno della pista, per allontanarli se sono grandi; tx, ty: il senso di marcia, per girarli verso chi arriva
    }
  }
  for(const [i,t,lato] of PISTA.cartelli||[]){ const off=mezza(i)+KERBW+3; for(const l of lato?[lato*off]:[off,-off]) BOARDS.push({x:CL[i][0]-TAN[i][1]*l,y:CL[i][1]+TAN[i][0]*l,t,giallo:true,ox:-TAN[i][1]*Math.sign(l),oy:TAN[i][0]*Math.sign(l),tx:TAN[i][0],ty:TAN[i][1]}); }   // avvisi: gialli, su tutti e due i lati (o su uno solo, se il terzo valore è 1 = sinistra o −1 = destra)
}
let SHADE=null;                                               // ombreggiatura 2D, disegnata una volta per pista (drawShade)
nuovaPista2D();

function arrow(x1,y1,x2,y2,col){
  const ang=Math.atan2(y2-y1,x2-x1), len=Math.hypot(x2-x1,y2-y1); if(len<3) return;
  ctx.strokeStyle=col; ctx.fillStyle=col; ctx.lineWidth=3;
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x2,y2);
  ctx.lineTo(x2-9*Math.cos(ang-0.45),y2-9*Math.sin(ang-0.45));
  ctx.lineTo(x2-9*Math.cos(ang+0.45),y2-9*Math.sin(ang+0.45)); ctx.fill();
}
/* verde, giallo → arancio in sei passi, rosso pieno */
const COL_LINEA=['#2bff6a','#ffe14a','#ffcb3f','#ffb534','#ffa02a','#ff951f','#ff8a1f','#ff2a2a'];      /* giallo chiaro: al 65% sull'asfalto grigio un giallo carico diventava senape (giudice delle foto) */
function drawSpeedLine(){
  if(!showA.checked||linea.a<=0) return;
  /* sfumatura in 8 gradini (verde, sei dal giallo all'arancio, rosso): un percorso per colore, così i tratti si disegnano in 8 colpi e non in 130 */
  const sp=Math.hypot(car.vx,car.vy), L=livelliLinea(sp,stato.trackIdx), paths=COL_LINEA.map(()=>new Path2D());
  for(let k=0;k<linea.fine&&k<262;k+=2){
    const i=(stato.trackIdx+k)%N, j=(i+2)%N, l=L[k/2], c=l<0?0:l>1?7:1+Math.round(l*5);
    paths[c].moveTo(RL[i][0],RL[i][1]); paths[c].lineTo(RL[j][0],RL[j][1]);
  }
  ctx.lineWidth=1.1; ctx.lineCap='butt'; ctx.globalAlpha=0.65*linea.a;
  COL_LINEA.forEach((col,c)=>{ctx.strokeStyle=col; ctx.stroke(paths[c]);});   // colori saturi: al 50% restano distinguibili
  ctx.globalAlpha=1; ctx.lineCap='round';
}

/* ombreggiatura del terreno per la vista 2D: chiaro dove il pendio guarda la luce (da nord-ovest), scuro dall'altra parte */
function drawShade(c){
  if(stato.mode!=='pista') return;
  if(!SHADE){ const PXs=QUOTA?1:2, w=Math.ceil((maxX-minX)*PXs), h=Math.ceil((maxY-minY)*PXs);
    SHADE=document.createElement('canvas'); SHADE.width=w; SHADE.height=h; const x=SHADE.getContext('2d'), im=x.createImageData(w,h);
    const H=(px,py)=>HmR(px,py)+HbR(px,py), Lx=-0.45, Ly=0.55, Lz=0.70;
    for(let j=0;j<h;j++) for(let i=0;i<w;i++){
      const px=minX+i/PXs, py=minY+j/PXs, hx=(H(px+0.5,py)-H(px-0.5,py)), hy=(H(px,py+0.5)-H(px,py-0.5));
      const n=Math.hypot(hx,hy,1), sh=(-hx*Lx-hy*Ly+Lz)/n-Lz, o=(j*w+i)*4;   // riga 0 = sud: con l'asse y in su l'immagine esce dritta
      if(sh<0){ im.data[o+3]=Math.min(QUOTA?100:170,-sh*900); } else { im.data[o]=im.data[o+1]=im.data[o+2]=255; im.data[o+3]=Math.min(QUOTA?70:120,sh*700); }   /* sulla pista a tratti l'inclinazione è già ombreggiata nel disegno */
    }
    x.putImageData(im,0,0); }
  c.drawImage(SHADE,minX,minY,maxX-minX,maxY-minY);
}
/* strada che cambia larghezza: striscia e fascia ricevono lati pensati per la larghezza massima e li adattano (allarga). Gli ostacoli di lato stanno invece in metri veri: METRI = true mentre li si dipinge */
let METRI=false; const lato=(s,l)=>METRI?l:allarga(s,l);
function inMetri(f){ METRI=true; try{ f(); }finally{ METRI=false; } }
/* una riga a spessore fisso, o il nastro dove la larghezza cambia. o = metri oltre il bordo */
const stendi=(c,path,quali,o,sp)=>{ if(LARGHE){ c.fillStyle=c.strokeStyle; c.fill(nastro(quali,o)); } else { c.lineWidth=sp; c.stroke(path); } };
/* striscia di pista tra due metri s0–s1 e due lati l0–l1 (in metri) */
function striscia(c,s0,s1,l0,l1){
  const q=(s,l)=>{ const i=Math.max(0,Math.min(N-1,Math.floor(s))), u=s-i; l=lato(s,l); return [CL[i][0]+TAN[i][0]*u-TAN[i][1]*l, CL[i][1]+TAN[i][1]*u+TAN[i][0]*l]; };
  c.beginPath(); c.moveTo(...q(s0,l0)); c.lineTo(...q(s0,l1)); c.lineTo(...q(s1,l1)); c.lineTo(...q(s1,l0)); c.fill();
}
/* PENDENZE DELLE PISTE A TRATTI, dipinte sul fondo. Dall'alto pochi gradi non si vedono, quindi:
   - di lato: lato basso in ombra, lato alto in luce, e dietro le barriere una scarpata di terra larga quanto il dislivello
   - lungo la strada: salita un po' più chiara, discesa più scura (così si legge lo scollino)
   - oltre i 9°: lastre con i giunti, come le vecchie sopraelevate. È solo disegno: il grip è quello dell'asfalto */
function fascia(c,s0,s1,l0,l1){ const q=(s,l)=>{ const i=(s+N)%N; l=lato(i,l); return [CL[i][0]-TAN[i][1]*l,CL[i][1]+TAN[i][0]*l]; };     // come striscia(), ma segue la curva metro per metro
  c.beginPath(); for(let s=s0;s<=s1;s++) c.lineTo(...q(s,l0)); for(let s=s1;s>=s0;s--) c.lineTo(...q(s,l1)); c.fill(); }
/* sfumatura lungo la strada tra due metri: senza, l'ombra cambierebbe a scalini */
function sfumaLungo(c,i,e,r,a0,a1){ const g=c.createLinearGradient(CL[i][0],CL[i][1],CL[e%N][0],CL[e%N][1]); g.addColorStop(0,`rgba(${r},${a0.toFixed(3)})`); g.addColorStop(1,`rgba(${r},${a1.toFixed(3)})`); return g; }
const vicino=(p,z)=>Math.abs(p[0]-z[0])<=z[2]&&Math.abs(p[1]-z[1])<=z[2];
/* scarpate di terra dietro le barriere: larghe in proporzione all'inclinazione. Si disegnano prima di erba e ghiaia, che restano sopra */
/* SOLO NEL 3D (dyn = false): dove la barriera di questa curva incontra quella di un altro tratto (dentro la Source di Acqua Rossa) tra le due file di gomme resta un cuneo di scarpata
   largo pochi decimetri, color terra, che le gomme del 2D coprono e quelle del 3D no. Lì la scarpata non si dipinge. Per la fisica è barriera comunque: cambia solo il colore */
let VICINI=null;
function altroTratto(x,y,i,d){
  if(!VICINI||VICINI.CL!==CL){ VICINI={CL,m:new Map()}; CL.forEach((p,j)=>{ const k=Math.floor(p[0]/20)+'|'+Math.floor(p[1]/20); if(!VICINI.m.has(k)) VICINI.m.set(k,[]); VICINI.m.get(k).push(j); }); }      // punti della linea centrale in quadrati di 20 m
  const r=Math.ceil(d/20); for(let a=-r;a<=r;a++) for(let b=-r;b<=r;b++) for(const j of VICINI.m.get((Math.floor(x/20)+a)+'|'+(Math.floor(y/20)+b))||[]){ const s=Math.abs(j-i)%N; if(Math.min(s,N-s)>60&&Math.hypot(CL[j][0]-x,CL[j][1]-y)<d) return true; }
  return false; }
function scarpate(c,zona,dyn){ const FR=HALF+KERBW+GRASSW, largo=i=>Math.min(10,Math.max(0,(Math.abs(INCL[i%N])-0.06)*45));
  for(let i=0;i<N;i+=3){ if(!vicino(CL[i],zona)) continue; const e=Math.min(N,i+3), w0=largo(i), w1=largo(e); if(w0+w1<=0) continue;
    const q=(s,l)=>{ l=lato(s%N,l); return [CL[s%N][0]-TAN[s%N][1]*l,CL[s%N][1]+TAN[s%N][0]*l]; }, f=Math.min(1,w0/8);
    for(const l of [1,-1]){ if(!dyn&&[i,i+1.5,e].some(s=>altroTratto(...q(Math.floor(s),l*FR),i,FR+3))) continue;
      c.fillStyle=AMB().scarpa; c.beginPath(); c.moveTo(...q(i,l*FR)); c.lineTo(...q(e,l*FR)); c.lineTo(...q(e,l*(FR+1+w1))); c.lineTo(...q(i,l*(FR+1+w0))); c.fill();
      c.fillStyle=`rgba(70,54,34,${(0.45*f).toFixed(3)})`; striscia(c,i,i+0.5,l*(FR+1),l*(FR+1+w0)); } }
}
/* cordoli delle piste a tratti: blocchi da 2 m disegnati uno per uno. Il tratteggio di una linea larga 30 m in curva si spezza */
/* niente cordoli accanto alla terra battuta: stessa regola di pathKerb in pista.js, se no si vedono dove per la fisica c'è erba */
function cordoli(c,zona){ for(let i=0;i<N;i+=2){ if(!CORDOLI[i]||inTerra(i-3)||inTerra(i+3)||!vicino(CL[i],zona)) continue; c.fillStyle=i%4?'#f2efe8':'#d8322b'; for(const l of [1,-1]) fascia(c,i,Math.min(N,i+2),l*(HALF-0.4),l*(HALF+KERBW)); } }
function lastre(c,zona){
  const [zx,zy,zr]=zona, B=HALF-0.3, sf=(r,a)=>`rgba(${r},${a.toFixed(3)})`;   // solo i metri inquadrati: su 4 km il resto sarebbe lavoro buttato a ogni fotogramma
  for(let i=0;i<N;i+=3){ const p=CL[i]; if(Math.abs(p[0]-zx)>zr||Math.abs(p[1]-zy)>zr) continue; const e=Math.min(N,i+3), j=Math.min(N-1,i+1);
    const al=m=>{ const a=Math.max(0,m-4), b=Math.min(N-1,m+4), q=(QUOTA[b]-QUOTA[a])/(b-a), d=Math.max(0,Math.abs(q)-0.004); return {v:Math.min(1,Math.max(0,Math.abs(INCL[m%N])-0.02)/0.12), su:q>0?Math.min(.13,d*2):0, gi:q<0?Math.min(.26,d*4.5):0}; }, A=al(i), E=al(e), giu=INCL[j]>0?1:-1;
    if(A.su+E.su>0){ c.fillStyle=sfumaLungo(c,i,e,'255,255,255',A.su,E.su); fascia(c,i,e,-B,B); } if(A.gi+E.gi>0){ c.fillStyle=sfumaLungo(c,i,e,'0,0,0',A.gi,E.gi); fascia(c,i,e,-B,B); }
    if(A.v+E.v>0) for(let k=0;k<12;k++){ const l=giu*B*(1-k/6), a=0.36-0.047*k; c.fillStyle=sfumaLungo(c,i,e,a>0?'0,0,0':'255,255,255',Math.abs(a)*A.v,Math.abs(a)*E.v); fascia(c,i,e,l,l-giu*B/6); }
  }
  for(let i=0;i<N;i+=9){ const p=CL[i], j=Math.min(N-1,i+4), f=Math.min(1,(Math.abs(INCL[j])-0.16)/0.18); if(f<=0||Math.abs(p[0]-zx)>zr||Math.abs(p[1]-zy)>zr) continue; const e=Math.min(N,i+9);
    c.fillStyle=sf('205,199,184',0.42*f); fascia(c,i,e,-HALF+0.4,HALF-0.4); c.fillStyle=sf('30,30,32',0.55*f); striscia(c,i,i+0.22,-HALF+0.4,HALF-0.4); for(const l of [-HALF/2,0,HALF/2]) fascia(c,i,e,l-0.08,l+0.08); }
}
/* quanto sporge sull'asfalto la lingua di terra numero k (0 = bordo destro, 23 = sinistro). q cambia tra entrata e uscita. Serve anche a bordi.js, che lì interrompe la riga bianca */
export const linguaTerra=(k,q)=>{ const v=Math.sin(k*q)*43758.5; return 0.5+3*(v-Math.floor(v)); };
function disegnaTerra(c,P){
  c.lineCap='butt'; c.strokeStyle=P.terra; stendi(c,pathTerra,'terra',.6,2*HALF+1.2);      // copre asfalto e righe bianche
  c.strokeStyle='rgba(84,48,24,.30)'; for(const w of [11,4.5]){ c.lineWidth=w; c.stroke(pathTerra); }   // solchi scuri dove passano tutti
  /* giunzione con l'asfalto: lingue di terra trascinate fuori dalle ruote, non un taglio netto */
  c.fillStyle=P.terra; const [a,b]=PISTA.terra; for(let k=0;k<24;k++){ const l0=-HALF+k*HALF/12, f=q=>linguaTerra(k,q); striscia(c,a-f(12.9),a+0.5,l0,l0+HALF/12+0.05); striscia(c,b-0.5,b+f(78.2),l0,l0+HALF/12+0.05); }
  c.lineCap='round';
}
/* FONDI SPECIALI: la sagoma è la stessa che sente la fisica (pista.js). Le righe hanno posti "a caso" ma sempre uguali */
/* tetti del borgo, per la vista dall'alto: una falda al sole, una in ombra, il colmo in mezzo */
function tetti(c,zona){ for(const [x,y,g,w,d,h,t] of CASE){ if(!vicino([x,y],zona)) continue; c.save(); c.translate(x,y); c.fillStyle='rgba(0,0,0,.30)'; c.save(); c.translate(h*.4,-h*.4); c.rotate(g); c.fillRect(-w/2,-d/2,w,d); c.restore(); c.rotate(g);
    const sole=Math.cos(g)*.7-Math.sin(-g)*.7>0?1:-1, T=[['#a5502f','#7f3a22'],['#b06a42','#874c2e'],['#8d4a38','#6a3427']][Math.floor(t*3)]; c.fillStyle=T[sole>0?0:1]; c.fillRect(-w/2,0,w,d/2); c.fillStyle=T[sole>0?1:0]; c.fillRect(-w/2,-d/2,w,d/2); c.fillStyle='rgba(255,235,210,.35)'; c.fillRect(-w/2,-.12,w,.24); c.restore(); } }
/* la striscia di gomma sull'asfalto, per le piste col ghiaccio: dall'alto è l'indizio che dice da che parte si gira attorno alla lastra (nel 3D la disegna già suolo.js) */
function gommata(c){ c.strokeStyle='rgba(10,10,12,.11)'; c.lineCap='round'; for(const w of [3.2,1.9]){ c.lineWidth=w; c.beginPath(); RL.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])); c.closePath(); c.stroke(); } }
const dado=q=>{ const v=Math.sin(q)*43758.5; return v-Math.floor(v); };
function disegnaFondi(c,zona,dyn){
  for(const f of FONDI){ const m=(f.da+f.a)>>1; if(!(f.asse||CL.slice(f.da,f.a+1)).some(p=>vicino(p,zona))) continue; c.save();
    /* GHIACCIO NERO: la lastra è grigio acciaio con un filo di blu, come il ghiaccio vero sull'asfalto, con la brina bianca sul bordo. Prima era azzurro chiaro e la Due Cavilli, azzurra anche lei, ci spariva sopra;
       un blu più acceso sembrava acqua. Dal 23 dicembre 2026 è più chiara e quasi senza blu: coi riflessi del 3D (stendiGhiaccio in bordi.js) il blu di prima diventava una piscina. Più scura delle auto chiare, più fredda dell'asfalto grigio: il bordo bianco e le crepe dicono da lontano dove comincia */
    if(f.tipo==='ghiaccio'){ c.lineJoin='round'; c.strokeStyle='rgba(236,246,252,.85)'; c.lineWidth=1.3; c.stroke(f.path); c.fillStyle='#7f929c'; c.fill(f.path); c.clip(f.path);      // brina sul bordo, poi la lastra
      /* nell'immagine del suolo 3D (7-8 punti per metro) le venature a spigolo vivo diventavano blocchetti: lì si sfumano di 20 cm. Si dipinge una volta sola, quando nasce la piastrella;
         nel 2D, ridisegnato a ogni immagine e già nitido allo schermo, niente sfumatura */
      if(!dyn) c.filter=`blur(${(0.2*Math.hypot(c.getTransform().a,c.getTransform().b)).toFixed(2)}px)`;
      for(let k=0;k<(f.a-f.da)*1.1;k++){ const s=f.da+dado(k*3.1+m)*(f.a-f.da), l=f.l0+dado(k*7.7+m)*(f.l1-f.l0), d=1.5+3*dado(k*5.3); c.fillStyle=k%3?'rgba(232,240,245,.30)':'rgba(40,52,60,.26)'; striscia(c,s,s+d,l,l+0.25+0.9*dado(k*9.1)); }      // riflessi del cielo e zone più scure dove è sottile
      c.filter='none';
      c.strokeStyle='rgba(246,252,255,.85)'; c.lineWidth=0.13; c.lineCap='butt'; for(let k=0;k<(f.a-f.da)/5;k++){ let s=f.da+dado(k*4.7+m)*(f.a-f.da), l=f.l0+dado(k*8.3+m)*(f.l1-f.l0); c.beginPath(); for(let n=0;n<5;n++){ const i=Math.max(0,Math.min(N-1,Math.floor(s))); c.lineTo(CL[i][0]-TAN[i][1]*l,CL[i][1]+TAN[i][0]*l); s+=(dado(k*11+n)-.35)*4; l+=(dado(k*13+n)-.5)*3.4; } c.stroke(); } }      // incrinature
    if(f.tipo==='acqua'&&f.asse.length){ const vic=f.asse.filter(p=>vicino(p,zona)); c.lineJoin='round'; c.lineCap='round'; c.strokeStyle='rgba(84,62,40,.30)'; c.lineWidth=5; c.stroke(f.path); c.strokeStyle='rgba(84,62,40,.55)'; c.lineWidth=2.2; c.stroke(f.path); c.fillStyle='#4f8ba0'; c.fill(f.path); c.clip(f.path);      // fango sulle rive, poi l'acqua
      c.fillStyle='rgba(22,62,84,.030)'; for(const u of [.36,.27,.18]) for(const [x,y,w] of vic){ c.beginPath(); c.arc(x,y,w*u,0,7); c.fill(); }      // più scura in mezzo, dove è fonda
      for(const g of FONDI) if(g.tipo==='acqua'){ c.fillStyle='rgba(52,54,62,.30)'; fascia(c,g.da-4,g.a+4,-HALF,HALF); c.fillStyle='rgba(233,230,223,.34)'; for(const v of [1,-1]) fascia(c,g.da-4,g.a+4,v*HALF,v*(HALF-(dyn?.4:.25))); }      // la strada si intravede sotto: è un guado, non un fosso
      f.asse.forEach(([x,y,w,nx,ny],k)=>{ if(!vicino([x,y],zona)) return; for(let q=0;q<3;q++){ const u=k*3.3+q*17.1, l=(dado(u)-.5)*w*.94, d=1+2.6*dado(u+2.9); c.strokeStyle=`rgba(214,238,244,${(.18+.4*dado(u+8.8)).toFixed(2)})`; c.lineWidth=.16; c.beginPath(); c.moveTo(x+nx*l+ny*d,y+ny*l-nx*d); c.lineTo(x+nx*l-ny*d,y+ny*l+nx*d); c.stroke(); } });      // la corrente segue il fiume
      if(dyn) for(const g of FONDI) if(g.tipo==='acqua') for(const v of [1,-1]) for(let s=g.da-4;s<g.a+4;s+=1.1){ c.fillStyle=Math.round(s/1.1)%2?'#0e0e10':'#d9d6cf'; const l=v*(HALF+KERBW+GRASSW); striscia(c,s,s+1.1,l,l+v*.7); } }      // la barriera ci passa sopra: di là non si va (nel 3D ci sono le gomme)
    if(f.tipo==='pave'){ c.fillStyle='#5d5852'; c.fill(f.path); c.clip(f.path); const T=['#8b8378','#7c756c','#978e82','#857a6c','#6f6a64'];      // pietre a file sfalsate, con la fuga scura in mezzo
      for(let s=f.da;s<f.a;s+=0.8){ if(!vicino(CL[Math.floor(s)%N],zona)) continue; const r=Math.round(s/0.8); for(let l=-HALF-(r%2)*0.55;l<HALF;l+=1.1){ c.fillStyle=T[Math.floor(dado(r*3.7+l*9.1)*5)]; striscia(c,s+0.07,s+0.73,l+0.07,l+1.03); } } }
    c.restore(); }
}
/* CANALE: lastre di cemento, con i giunti di traverso e le righe in lungo che mostrano quanto sale il bordo */
function disegnaCanali(c,zona){
  for(let i=0;i<N;i+=6){ const f=Math.min(1,CANALA[i]/1.2); if(f<.05||!vicino(CL[i],zona)) continue; const e=Math.min(N,i+6);
    c.fillStyle=`rgba(206,198,182,${(.40*f).toFixed(3)})`; fascia(c,i,e,-HALF+.4,HALF-.4); for(let k=0;k<5;k++) for(const v of [1,-1]){ const l=HALF*(.5+.1*k); c.fillStyle=v*(TAN[i][0]*.55+TAN[i][1]*.45)>0?`rgba(0,0,0,${(.05*f).toFixed(3)})`:`rgba(255,250,235,${(.06*f).toFixed(3)})`; fascia(c,i,e,v*l,v*(HALF-.4)); }
    c.fillStyle=`rgba(30,28,26,${(.5*f).toFixed(3)})`; striscia(c,i,i+.2,-HALF+.4,HALF-.4); for(const k of [.35,.62,.85]) for(const v of [1,-1]) fascia(c,i,e,v*k*HALF-.07,v*k*HALF+.07); }
}
/* GOBBE: dall'alto un'onda alta 90 cm su 40 m non si vede. Salita in luce, discesa in ombra, e sulla cresta la riga a scacchi gialla e nera dei dossi */
function disegnaGobbe(c,zona){
  for(const o of PISTA.gobbe) for(let k=0;k<o.n;k++){ const a=o.da+k*o.passo, L=HALF-.4; if(!vicino(CL[(a+(o.passo>>1))%N],zona)) continue;
    for(let u=0;u<o.passo;u++){ const p=Math.sin(2*Math.PI*(u+.5)/o.passo); c.fillStyle=p>0?`rgba(255,255,255,${(.24*p).toFixed(3)})`:`rgba(0,0,0,${(-.27*p).toFixed(3)})`; fascia(c,a+u,a+u+1,-L,L); }
    const m=a+o.passo/2; for(let j=0;j<12;j++){ c.fillStyle=j%2?'#1a1a1a':'#ffd23f'; striscia(c,m-.5,m+.5,-L+j*L/6,-L+(j+1)*L/6); } }
}
/* vernice e asfalto rovinato sopra i rilievi: si devono VEDERE da lontano, l'ombra da sola non basta con la luce dall'alto */
function segnaRilievi(c,dyn){
  for(const r of PISTA.rilievi){ if(!dyn&&PISTA.bucheVere&&r.tipo==='buche') continue;      // nel 3D queste hanno la profondità (buche3d.js)
    const parte=r.da!==undefined&&r.tipo!=='crepa'&&!r.lista; if(parte) inMetri(()=>segnaRilievo(c,r,r.da,r.a)); else segnaRilievo(c,r,.4-HALF,HALF-.4); }
}
/* D, L = da dove a dove di lato: tutta la strada, o la parte che l'ostacolo occupa */
function segnaRilievo(c,r,D,L){ const Q=(L-D)/12;
    if(r.tipo==='dosso'){ for(let k=0;k<12;k++) for(let f=0;f<3;f++){ c.fillStyle=(k+f)%2?'#1a1a1a':'#ffd23f'; striscia(c,r.s+3+f*2.4,r.s+3+(f+1)*2.4,D+k*Q,D+(k+1)*Q); }
      for(let u=0;u<r.giu;u+=0.5){ c.fillStyle=`rgba(8,8,12,${(0.5*Math.sin(Math.PI*Math.min(1,(u+0.25)/r.giu))).toFixed(3)})`; striscia(c,r.s+r.su+u,r.s+r.su+u+0.5,D,L); }   // versante in discesa: in ombra
      for(let u=0;u<3;u+=0.5){ c.fillStyle=`rgba(255,255,255,${(0.06+u*0.06).toFixed(3)})`; striscia(c,r.s+u,r.s+u+0.5,D,L); }                                            // attacco della salita: prende luce
      c.fillStyle='rgba(255,255,255,.75)'; striscia(c,r.s+r.su-0.3,r.s+r.su+0.3,D,L); }                  // riga bianca: il punto più alto
    if(r.tipo==='cunette') for(let s=r.s;s<r.fine;s+=r.passo){ c.fillStyle='rgba(12,12,14,.34)'; striscia(c,s-1.2,s+1.2,D,L); c.fillStyle='rgba(255,255,255,.16)'; striscia(c,s+r.passo/2-1,s+r.passo/2+1,D,L); }
    /* conca: si legge dal contrasto, non dal buio. Una parete in ombra, quella di fronte in luce, e due righe chiare sui cigli */
    if(r.tipo==='avvallamento'){ for(let u=0;u<r.lungo;u+=0.5){ const T=TAN[Math.floor(r.s+u)], verso=T[0]*0.45-T[1]*0.55>0?1:-1, pend=verso*Math.sin(2*Math.PI*(u+0.25)/r.lungo);   // il sole è a nord-ovest (come in drawShade): >0 parete in ombra, <0 in luce
        c.fillStyle=pend>0?`rgba(6,6,10,${(0.62*pend).toFixed(3)})`:`rgba(235,235,225,${(-0.40*pend).toFixed(3)})`; striscia(c,r.s+u,r.s+u+0.5,D,L); }
      c.fillStyle='rgba(255,210,63,.85)'; for(let l=D;l<L-0.5;l+=2.4) for(const s of [r.s-0.5,r.s+r.lungo+0.2]) striscia(c,s,s+0.35,l,Math.min(L,l+1.4)); }
    /* crepa: riga scura e spezzata, con la striscia di catrame della riparazione e qualche ramo */
    if(r.tipo==='crepa'){ const q=(s,l)=>{ const i=Math.floor(s)%N, u=s-Math.floor(s); return [CL[i][0]+TAN[i][0]*u-TAN[i][1]*l, CL[i][1]+TAN[i][1]*u+TAN[i][0]*l]; };
      const riga=(sp,col,f)=>{ c.strokeStyle=col; c.lineWidth=sp; const l1=Math.min(r.a,mezza(r.s)-0.5); c.beginPath(); for(let l=Math.max(r.da,0.5-mezza(r.s));l<=l1;l+=0.3) c.lineTo(...q(f(l),l)); c.stroke(); };
      c.lineCap='butt'; riga(1.3,'rgba(205,200,186,.20)',l=>crepaS(r,l)+0.8); riga(0.75,'rgba(20,20,23,.55)',l=>crepaS(r,l)); riga(0.28,'#08080a',l=>crepaS(r,l)+0.1*Math.sin(l*9));
      c.lineWidth=0.2; c.strokeStyle='#101013'; for(let l=r.da+0.8;l<r.a-0.5;l+=1.7){ const v=Math.sin(l*12.9+r.s)*43758.5, f=v-Math.floor(v), s=crepaS(r,l), d=f>0.6?1:-1; if(f<0.3) continue; c.beginPath(); c.moveTo(...q(s,l)); c.lineTo(...q(s+d*(0.6+f),l+0.4)); c.lineTo(...q(s+d*(1+2*f),l+0.2+f)); c.stroke(); }
      c.lineCap='round'; }
    /* conca larga e dolce: macchia d'asfalto rappezzato, più scura */
    if(r.tipo==='conche') for(const [s,l,ra] of r.lista){ const i=Math.floor(s); c.save(); if(QUOTA){ c.fillStyle='rgba(0,0,0,0)'; fascia(c,i-Math.ceil(ra)-2,i+Math.ceil(ra)+2,-HALF+0.3,HALF-0.3); c.clip(); }   /* l'ombra si ferma alla riga bianca */ const x=CL[i][0]-TAN[i][1]*l, y=CL[i][1]+TAN[i][0]*l, g=c.createRadialGradient(x,y,0,x,y,ra); g.addColorStop(0,'rgba(10,10,14,.55)'); g.addColorStop(0.6,'rgba(10,10,14,.28)'); g.addColorStop(1,'rgba(10,10,14,0)'); c.fillStyle=g; c.beginPath(); c.arc(x,y,ra,0,7); c.fill();
      c.lineCap='butt'; for(const [m,col] of [[0,'rgba(225,220,205,.05)'],[Math.PI,'rgba(0,0,0,.07)']]) for(let q=1;q<=5;q++){ c.strokeStyle=col; c.lineWidth=0.35*q; c.beginPath(); c.arc(x,y,ra*.93,m-1.5+q*.2,m+1.5-q*.2); c.stroke(); } c.restore(); }   // ciglio: in luce da una parte, in ombra dall'altra. Senza sembrerebbe una macchia d'olio
    if(r.tipo==='buche') for(const [s,l,ra] of r.lista){ const i=Math.floor(s), x=CL[i][0]-TAN[i][1]*l, y=CL[i][1]+TAN[i][0]*l;
      /* contorno irregolare ma sempre uguale: il "caso" viene dalla posizione della buca, non da Math.random */
      const macchia=(k,dx,dy,col)=>{ c.fillStyle=col; c.beginPath(); for(let a=0;a<14;a++){ const f=Math.sin(s*12.9+l*78.2+a*37.7)*43758.5, q=ra*k*(0.80+0.28*(f-Math.floor(f))), t=a/14*Math.PI*2; c.lineTo(x+dx+q*Math.cos(t),y+dy+q*Math.sin(t)); } c.closePath(); c.fill(); };
      macchia(1.12,0,0,'rgba(170,160,140,.38)'); macchia(0.98,0,0,'#34353a');                              // ghiaino attorno, poi l'asfalto rotto
      macchia(0.70,-0.12,0.14,'#191a1d'); macchia(0.34,0.30,-0.34,'rgba(150,140,122,.45)'); }              // fondo in ombra verso la luce, riflesso dal lato opposto
}
/* PIAZZOLE DI PARTENZA. Lo stesso disegno serve al 2D e all'immagine che il 3D stende sul terreno. Metri, visti dall'auto: x avanti, y a sinistra, zero sulla riga davanti.
   Il numero è girato di quarti di giro finché sullo schermo, che ha sempre il nord in alto, si legge dritto */
export const PIAZZ={dietro:2.6,avanti:2.9,lato:2.1,stacco:.35};      // ingombro del disegno, e quanto la riga sta davanti al muso
export function dipingiPiazzola(c,n,h){
  c.fillStyle='#f4f1ea'; c.fillRect(-.2,-1.95,.2,3.9); for(const y of [-1.95,1.75]) c.fillRect(-2.4,y,2.4,.2);
  c.save(); c.translate(1.5,0); c.rotate(-Math.round(h/(Math.PI/2))*Math.PI/2); c.scale(.02,-.02); c.font=vernice(132); c.textAlign='center'; c.textBaseline='middle'; c.fillText(n,0,6); c.restore(); }
const piazzole2D=(c,zona)=>gara.piazzole.forEach((q,k)=>{ if(!vicino([q.x,q.y],zona)) return; const d=q.av+PIAZZ.stacco; c.save(); c.translate(q.x+Math.cos(q.h)*d,q.y+Math.sin(q.h)*d); c.rotate(q.h); dipingiPiazzola(c,k+1,q.h); c.restore(); });
/* SABBIA FINO AL CORDOLO, solo nell'immagine del suolo del 3D. La ghiaia della fisica è una fila di cerchi (pathGravel in pista.js): fuori dalla curva i centri si allargano
   e tra un cerchio e l'altro restavano triangolini d'erba accanto al cordolo, larghi fino a 40 cm. Il cordolo nitido di bordi.js li faceva notare.
   Qui riempio di ghiaia la fascia tra il cordolo e i centri dei cerchi, solo tra due cerchi vicini dalla stessa parte e solo dove c'è cordolo: cambia soltanto quei triangolini,
   più piccoli di un punto della mappa del terreno (50 cm). La fisica e il disegno 2D non cambiano. Stessa regola di pathGravel: se cambia là, va cambiata qui */
function sabbiaAlCordolo(c){
  const passo=PISTA.erba?2:4, off=HALF+KERBW+(PISTA.erba?GRASSW-4:6.5), soglia=i=>1/(55/9*mezza(i)), cordolo=i=>{ const j=(i+N)%N; return CORDOLI[j]&&!inTerra(j-3)&&!inTerra(j+3); };
  for(let i=0;i+passo<N;i+=passo){ const a=CURV[i], b=CURV[i+passo]; if(Math.abs(a)<soglia(i)||Math.abs(b)<soglia(i+passo)||a*b<0||!cordolo(i)||!cordolo(i+passo)) continue;
    const v=a>0?-1:1; fascia(c,i,i+passo,v*(HALF+KERBW-0.3),v*off); }      // lato: + = sinistra. Stesso verso dei centri di pathGravel: con CURV > 0 stanno a destra
}
/* dyn = false: è l'immagine del suolo per la vista 3D. Lì barriera, cordoli, righe bianche, traguardo e tacche dei settori NON si dipingono: sono forme vere (bordi.js), nitide a ogni zoom.
   bordi = true con dyn = false: le copie rimpicciolite di quell'immagine, usate solo da lontano. Lì una forma larga 25 cm è più stretta di un pixel e si spezzerebbe: meglio dipinta, così sfuma */
/* SEGNALETICA DEI SALTI DI LATO («Salti e curvone»). Dall'alto un rilievo di un metro non si vede, e un dente da 0,7 m sembra uguale a uno da 1,5: lo dice la vernice.
   - denti: fascia gialla e nera sul labbro (2 m sul basso, 3 m sull'alto), altezza dipinta prima della rampa, frecce gialle nella fossa dove si atterra (dove la strada è sotto il livello)
   - gobbe: fascia bianca e rossa al piede (diversa dai denti: qui non c'è uno spigolo da cui staccare), linee di livello a un quarto, metà e tre quarti dell'altezza
     (fitte = ripido, rade = morbido, come sulle carte dei sentieri), cima tratteggiata, altezza dipinta
   - corsia libera: due righe tratteggiate a 4 m dal centro, da 60 m prima del primo salto a 10 m dopo l'ultimo. Dentro è piatto
   Solo vernice: la forma della strada la decidono i salti in js/terreno.js */
/* BORDO GIALLO degli ostacoli da un lato solo (voce 58): lo stesso per gobba, dosso, conca e cunette, così si impara una volta sola: dentro il giallo si salta o si balla, fuori si passa.
   Solo per gli ostacoli nuovi (quelli su cui gli avversari scelgono): i salti di prima restano disegnati come Lorenzo li conosce */
const nuovoLato=o=>o.scelta!==undefined&&o.da!==undefined;
function bordoGiallo(c,o){ c.fillStyle='rgba(255,210,63,.95)'; for(const l of [o.da,o.a]) for(let s=o.s;s<o.fine;s+=2.4) striscia(c,s,Math.min(o.fine,s+1.5),l-.16,l+.16);
  for(const s of [o.s,o.fine]) for(let l=o.da;l<o.a-.3;l+=2.4) striscia(c,s-.16,s+.16,l,Math.min(o.a,l+1.5)); }
/* rilievo dipinto: la salita prende luce, la discesa va in ombra. Dall'alto un panettone di 80 cm non si vede, il chiaroscuro sì */
function rilievoLato(c,o){ const P=.5; for(let s=o.s;s<o.s+o.su+o.giu;s+=P){ const u=s-o.s, su=u<o.su, k=Math.sin(Math.PI*(su?u/o.su:(u-o.su)/o.giu)); if(k<=0) continue; c.fillStyle=su?`rgba(255,250,235,${(.38*k).toFixed(3)})`:`rgba(6,6,10,${(.55*k).toFixed(3)})`; striscia(c,s,s+P+.03,o.da,o.a); } }
function segnaSalti(c,labbro){
  const traverso=(s,da,a,w=.3)=>striscia(c,s-w/2,s+w/2,da,a), tratteggio=(s,da,a,w=.3)=>{ for(let l=da;l<a;l+=2.4) striscia(c,s-w/2,s+w/2,l,Math.min(a,l+1.2)); };      /* striscia e non fascia: qui i metri non sono interi, e la dirittona è dritta */
  const scritta=(s,l,t)=>{ const i=Math.round(s), [x,y]=CL[i], [tx,ty]=TAN[i]; c.save(); c.translate(x-ty*l,y+tx*l); c.rotate(Math.atan2(ty,tx)); c.scale(.05,-.05);      // lettere alte 5 m, che si leggono nel verso di marcia
    c.font=vernice(100); c.textAlign='center'; c.textBaseline='middle'; c.fillStyle='rgba(240,237,230,.9)'; c.fillText(t,0,0); c.restore(); };
  const punto=(s,l)=>{ const i=Math.floor(s), u=s-i; return [CL[i][0]+TAN[i][0]*u-TAN[i][1]*l, CL[i][1]+TAN[i][1]*u+TAN[i][0]*l]; };      // come in striscia(): la dirittona è dritta
  let s0=1e9, s1=-1e9;
  /* saltoIntero: il salto continua nel prato, la vernice si ferma al bordo dell'asfalto; e la corsia libera non si dipinge, perché non c'è */
  for(const o of PISTA.saltoIntero?PISTA.salti.map(o=>({...o,da:Math.max(o.da,.4-HALF),a:Math.min(o.a,HALF-.4)})):PISTA.salti){ const h=o.h.toFixed(1).replace('.',',')+' m', mezzo=(o.da+o.a)/2;
    if(o.forma==='dente'){ const L=Math.round(o.s+o.rampa), w=o.h>1?3:2; labbro(L-w,L,o.da,o.a);
      /* la fossa: nel tratto che scende la strada passa sotto lo zero a t0, poi risale a zero alla fine */
      const t0=o.giu*Math.acos(Math.max(-1,1-2*o.h/o.fossa))/Math.PI; c.strokeStyle='#ffd23f'; c.lineWidth=.45; c.lineJoin='miter';      /* frecce gialle (la famiglia del labbro), non righe bianche: le righe bianche sono le linee di livello delle gobbe, e una buca non deve sembrare una gobba */
      for(let s=L+t0;s+2.5<=o.s+o.rampa+o.giu+o.su;s+=4){ c.beginPath(); c.moveTo(...punto(s,o.da+.6)); c.lineTo(...punto(s+2.5,mezzo)); c.lineTo(...punto(s,o.a-.6)); c.stroke(); }
      scritta(o.s-9,mezzo,h); s1=Math.max(s1,o.s+o.rampa+o.giu+o.su); }
    else { if(nuovoLato(o)) rilievoLato(c,o); for(let k=0;k*1.5<o.a-o.da;k++){ c.fillStyle=k%2?'#d8322b':'#f0ede6'; fascia(c,o.s,o.s+2,o.da+k*1.5,Math.min(o.a,o.da+(k+1)*1.5)); }
      c.fillStyle='rgba(240,237,230,.8)';
      for(const f of [.25,.5,.75]){ traverso(o.s+o.su*Math.acos(1-2*f)/Math.PI,o.da,o.a,.25); traverso(o.s+o.su+o.giu*Math.acos(2*f-1)/Math.PI,o.da,o.a,.25); }
      tratteggio(o.s+o.su,o.da,o.a,.4); scritta(o.s-9,mezzo,h); s1=Math.max(s1,o.s+o.su+o.giu); }
    s0=Math.min(s0,o.s); }
  if(PISTA.saltoIntero||PISTA.salti.every(nuovoLato)) return;      // il bordo giallo dice già dove si passa
  c.fillStyle='#e9e6df'; for(let s=s0-60;s<s1+10;s+=6) for(const l of [4,-4]) fascia(c,Math.round(s),Math.round(s)+3,l-.12,l+.12); }
export function drawTrack(c=ctx,P=PAT,setT=worldT,dyn=true,zona=null,bordi=dyn){   // zona = [x, y, raggio] da dipingere, se non è quello che vede la telecamera
  setT(c); c.lineJoin='round'; c.lineCap='round';
  const zn=zona||[cam.x,cam.y,Math.hypot(stato.W,stato.H)/stato.ppm+HALF+30]; if(INCL) scarpate(c,zn,dyn);
  // barriera di gomme al bordo dell'erba
  if(dyn){ c.strokeStyle='#0e0e10'; stendi(c,pathAll,'tutta',KERBW+GRASSW+.7,2*(HALF+KERBW+GRASSW)+1.4);
  if(LARGHE){ for(let s=0;s<N;s+=2) if(vicino(CL[s],zn)) for(const v of [1,-1]){ c.fillStyle='#d9d6cf'; striscia(c,s,s+1.1,v*(HALF+KERBW+GRASSW),v*(HALF+KERBW+GRASSW+.7)); } } else {
  c.setLineDash([1.1,1.1]); c.strokeStyle='#d9d6cf'; c.lineCap='butt'; c.stroke(pathAll); c.setLineDash([]); c.lineCap='round'; } }
  c.strokeStyle=P.grass; stendi(c,pathAll,'tutta',KERBW+GRASSW,2*(HALF+KERBW+GRASSW));
  c.fillStyle=P.gravel; c.fill(pathGravel); if(!dyn) sabbiaAlCordolo(c);
  if(bordi){ if(QUOTA) cordoli(c,zn); else {
  c.strokeStyle='#d8322b'; c.lineWidth=2*(HALF+KERBW); c.stroke(pathKerb);
  c.setLineDash([2,2]); c.strokeStyle='#f2efe8'; c.lineCap='butt'; c.stroke(pathKerb); c.setLineDash([]); c.lineCap='round'; } }
  // asfalto con linea bianca di bordo pista
  if(bordi){ c.strokeStyle='#e9e6df'; stendi(c,pathAll,'tutta',0,2*HALF); }
  c.strokeStyle=P.asph; { const m=dyn?0.5:bordi?0.7:0.25; stendi(c,pathAll,'tutta',-m/2,2*HALF-m); }      // nel 3D l'asfalto finisce a metà della riga: il suo bordo sfocato ci resta nascosto sotto. Nelle copie da lontano la riga è 35 cm invece di 25, se no rimpicciolendo sbiadisce
  if(INCL) lastre(c,zn);
  if(CANALA) disegnaCanali(c,zn);
  if(PISTA.gobbe) disegnaGobbe(c,zn);
  if(PISTA.terra) disegnaTerra(c,P);
  if(dyn&&FONDI.some(f=>f.tipo==='ghiaccio')) gommata(c);
  if(FONDI.length) disegnaFondi(c,zn,dyn);
  if(dyn&&CASE.length) tetti(c,zn);
  if(PISTA.rilievi) segnaRilievi(c,dyn);
  // labbro del salto: fascia gialla e nera di traverso, come sulle rampe vere (ultimi 2 m prima dello stacco)
  const labbro=(i0,i1,ya,yb,w=1.5)=>{ for(let k=0, y0=ya; y0<yb-1e-6; k++, y0+=w){ const y1=Math.min(yb,y0+w);
      const q=(i,y)=>[CL[i][0]-TAN[i][1]*y, CL[i][1]+TAN[i][0]*y];
      const A=q(i0,y0),B=q(i0,y1),C=q(i1,y1+0.6),D=q(i1,y0+0.6);
      c.fillStyle=k%2?'#1a1a1a':'#ffd23f'; c.beginPath(); c.moveTo(...A); c.lineTo(...B); c.lineTo(...C); c.lineTo(...D); c.fill(); } };
  if(JMP){ const L=JMP.L0+JMP.Lr; labbro(L-2,L,-HALF+0.4,HALF-0.4); }
  if(PISTA.salti) inMetri(()=>segnaSalti(c,labbro));
  for(const o of OSTACOLI) if(nuovoLato(o)) inMetri(()=>bordoGiallo(c,o));
  if(dyn) piazzole2D(c,zn);
  if(dyn) drawShade(c);
  if(dyn) drawSpeedLine(); if(!bordi) return;      // traguardo e tacche: nel 3D, da vicino, sono forme
  // traguardo a scacchi
  const [sx,sy]=CL[0], [tx,ty]=TAN[0], nx=-ty, ny=tx;
  const meta=mezza(0)-.25, L=Math.round(meta), q=meta/L;      // da riga bianca a riga bianca
  for(let k=-L;k<L;k++) for(let j=0;j<2;j++){
    c.fillStyle=(k+j)%2?'#111':'#fff';
    const ox=sx+nx*(k+0.5)*q+tx*(j-1), oy=sy+ny*(k+0.5)*q+ty*(j-1), w=q/2;
    c.beginPath(); c.moveTo(ox-nx*w,oy-ny*w); c.lineTo(ox+nx*w,oy+ny*w); c.lineTo(ox+nx*w+tx,oy+ny*w+ty); c.lineTo(ox-nx*w+tx,oy-ny*w+ty); c.fill();
  }
  // tacche dei settori
  c.strokeStyle='#ffd23f'; c.lineWidth=0.5;
  for(const i of SECT){ if(inTerra(i)) continue; const [px,py]=CL[i],[qx,qy]=TAN[i],h=mezza(i); c.beginPath(); c.moveTo(px-qy*(h-1.2),py+qx*(h-1.2)); c.lineTo(px-qy*h,py+qx*h); c.moveTo(px+qy*(h-1.2),py-qx*(h-1.2)); c.lineTo(px+qy*h,py-qx*h); c.stroke();}
}
function drawPlaza(light){
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.strokeStyle=light?'rgba(0,0,0,.08)':'rgba(255,255,255,.06)'; ctx.lineWidth=1;
  const step5=5*stato.ppm, ox=((stato.VCX-cam.x*stato.ppm)%step5+step5)%step5, oy=((stato.VCY+cam.y*stato.ppm)%step5+step5)%step5;
  ctx.beginPath();
  for(let x=ox;x<stato.W;x+=step5){ctx.moveTo(x,0);ctx.lineTo(x,stato.H);}
  for(let y=oy;y<stato.H;y+=step5){ctx.moveTo(0,y);ctx.lineTo(stato.W,y);}
  ctx.stroke();
  let [cx,cy]=toS(0,40);
  ctx.strokeStyle=light?'rgba(0,0,0,.35)':'rgba(255,255,255,.55)'; ctx.lineWidth=3; ctx.setLineDash([14,10]);
  ctx.beginPath(); ctx.arc(cx,cy,20*stato.ppm,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle=light?'rgba(0,0,0,.45)':'rgba(255,255,255,.5)'; ctx.font='600 13px Inter,sans-serif'; ctx.textAlign='center';
  ctx.fillText('skidpad 20 m',cx,cy);
  for(const [x,y] of cones){const [sx,sy]=toS(x,y); ctx.fillStyle='#ff7a1a'; ctx.beginPath(); ctx.arc(sx,sy,0.5*stato.ppm,0,7); ctx.fill(); ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(sx,sy,0.2*stato.ppm,0,7); ctx.fill();}
}

// sagoma dell'auto, usata anche per il fantasma
function carShape(x,y,h,a,b,body,alpha){
  const C=CAR(), [sx,sy]=toS(x,y), u=stato.ppm, lenF=a+C.ovF, lenR=b+C.ovR, half=C.wid*0.43;
  ctx.save(); ctx.globalAlpha=alpha; ctx.translate(sx,sy); ctx.rotate(-h);
  ctx.fillStyle=body; roundRect(-lenR*u,-half*u,(lenF+lenR)*u,2*half*u,0.3*u); ctx.fill();
  ctx.restore();
}
export const SPARKS=[];                                              // scintille: [x,y,z,vx,vy,vz,vita]

/* sopra il 3D c'è solo la minimappa: 20 volte al secondo bastano, e gli altri fotogrammi non devono rimandare tutta la tela alla scheda video */
let ovT=0;
export function drawOverlay(){ const n=performance.now(); if(n-ovT<48&&!window.__freeze) return; ovT=n; ctx.setTransform(DPR,0,0,DPR,0,0); ctx.clearRect(0,0,stato.W,stato.H); if(stato.mode==='pista' && stato.view!=='plastico') drawMinimap(); }
export function zoomV(){const z=document.getElementById('zoomS'); return z?+z.value:1;}
function drawBoards(){
  ctx.setTransform(DPR,0,0,DPR,0,0);
  const bw0=CARTELLO*Math.max(26,2.6*stato.ppm), bh=CARTELLO*Math.max(16,1.5*stato.ppm), fuori=(CARTELLO-1)*bh*0.6;      // più grandi: un po' più lontani dalla pista
  ctx.font=vernice(Math.round(bh*0.72)); ctx.textAlign='center'; ctx.textBaseline='middle';
  for(const b of BOARDS){
    const [px,py]=toS(b.x,b.y), [qx,qy]=toS(b.x+(b.ox||0),b.y+(b.oy||0)), lo=Math.hypot(qx-px,qy-py)||1, sx=px+(qx-px)/lo*fuori, sy=py+(qy-py)/lo*fuori;
    if(sx<-40-bw0||sy<-40-bh||sx>stato.W+40+bw0||sy>stato.H+40+bh) continue;
    const bw=b.giallo?Math.max(bw0*1.7,ctx.measureText(b.t).width+bh*.7):bw0;
    ctx.fillStyle='rgba(0,0,0,.35)'; ctx.fillRect(sx-bw/2+3,sy-bh/2+3,bw,bh);
    ctx.fillStyle=b.giallo?'#ffd23f':'#f4f1ea'; ctx.fillRect(sx-bw/2,sy-bh/2,bw,bh);
    ctx.strokeStyle=b.giallo?'#111':'#d8322b'; ctx.lineWidth=2; ctx.strokeRect(sx-bw/2+1,sy-bh/2+1,bw-2,bh-2);
    ctx.fillStyle='#111'; ctx.fillText(b.t,sx,sy+1);
  }
  ctx.textBaseline='alphabetic';
}
export function draw(){
  ctx.setTransform(DPR,0,0,DPR,0,0);
  const light=P.surface<0.3;
  if(stato.mode==='pista'){ worldT(); ctx.fillStyle=PAT.out; ctx.fillRect(cam.x-2*stato.W/stato.ppm,cam.y-2*stato.H/stato.ppm,4*stato.W/stato.ppm,4*stato.H/stato.ppm); drawTrack(); drawBoards(); }
  else { ctx.fillStyle=light?'#cfdbe4':P.surface<0.9?'#23262c':'#2b2d31'; ctx.fillRect(0,0,stato.W,stato.H); drawPlaza(light); }
  if(stato.mode==='pista' && light){ ctx.setTransform(DPR,0,0,DPR,0,0); ctx.fillStyle='rgba(225,238,248,.35)'; ctx.fillRect(0,0,stato.W,stato.H); }
  // segni a terra
  worldT(); tracciaSegni(ctx,0,light?'60,70,80':'8,8,10');
  ctx.setTransform(DPR,0,0,DPR,0,0);

  const t=tel; if(!t.out) return;
  const a=t.a,b=t.b,u=stato.ppm;
  // fantasma del giro migliore, alla stessa posizione temporale del giro in corso
  if(stato.mode==='pista' && showG.checked && stato.best && lap.active && !stato.gara){
    const gt=(stato.simT-lap.t0)/0.05, i=Math.floor(gt), gh=stato.best.ghost;
    if(i+1<gh.length){ const f=gt-i, p0=gh[i], p1=gh[i+1]; carShape(p0[0]+(p1[0]-p0[0])*f, p0[1]+(p1[1]-p0[1])*f, p0[2]+(p1[2]-p0[2])*f, a,b,'#ffffff',0.35); }
  }
  const CC=CAR(), lenF=a+CC.ovF, lenR=b+CC.ovR, half=CC.wid*0.43;
  if(inGara()) for(const A of gara.auto) if(A!==TUA&&A.tel.out) conAuto(A,()=>{ const c=A.car, q=A.tel; carShape(c.x+.25,c.y-.3,c.h,q.a,q.b,'#000',.3); carShape(c.x,c.y,c.h,q.a,q.b,A.col,1); const [x,y]=toS(c.x,c.y); ctx.save(); ctx.translate(x,y); ctx.rotate(-c.h); ctx.fillStyle='#16171a'; roundRect(-1.1*u,-.55*u,1.7*u,1.1*u,.2*u); ctx.fill(); ctx.restore(); });
  // fumo: sotto l'auto, così nella vista dall'alto non la nasconde
  if(PUFF.length){ ctx.save(); for(const p of PUFF){ const [r,a]=aspetto(p), [x,y]=toS(p[0],p[1]), d=r*stato.ppm; ctx.globalAlpha=a; ctx.drawImage(batuffolo,x-d,y-d,2*d,2*d); } ctx.restore(); }
  // ombra: spostata in coordinate SCHERMO (la luce non gira con l'auto)
  const [csx,csy]=toS(car.x,car.y);
  // in volo: l'ombra resta a terra e si allontana, l'auto "si avvicina" alla telecamera (più grande)
  const hAir=car.air?Math.max(0,car.z-Hm(car.x,car.y)):0, sc=1+hAir*0.08;
  ctx.save(); ctx.translate(csx+4+hAir*u*2.2,csy+5+hAir*u*2.7); ctx.rotate(-car.h); if(hAir>0) ctx.scale(1/(1+hAir*0.25),1/(1+hAir*0.25));
  ctx.fillStyle=light?'rgba(0,0,0,.13)':'rgba(0,0,0,.3)'; roundRect(-lenR*u,-(half+0.15)*u,(lenF+lenR)*u,2*(half+0.15)*u,0.3*u); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.translate(csx,csy); ctx.rotate(-car.h); if(sc>1) ctx.scale(sc,sc);
  // nel sistema ruotato: x avanti, y SCHERMO verso il basso = destra dell'auto
  // ruote: non sospese, non si muovono con la carrozzeria. Colore = carico
  const wpos=[[a,-stato.T/2],[a,stato.T/2],[-b,-stato.T/2],[-b,stato.T/2]];
  if(CC.Ldis){ const c=(a-b)/2; wpos[0][0]=wpos[1][0]=c+CC.Ldis/2; wpos[2][0]=wpos[3][0]=c-CC.Ldis/2; }      /* auto importata: ruote dove le ha il disegno, la fisica usa il passo vero */
  t.out.forEach((o,i)=>{
    ctx.save(); ctx.translate(wpos[i][0]*u,wpos[i][1]*u); ctx.rotate(-(i<2?angoloRuota(car.delta,-wpos[i][1]):0)-(i%2?1:-1)*(i<2?P.convF:P.convR)*D2R*4);      // convergenza esagerata 4 volte, come rollio e beccheggio: quella vera non si vedrebbe
    const k=Math.min(1,o.Fz/(P.mass*g/4)/2);
    ctx.fillStyle=i===t.escW?'#ffffff':o.use>0.97?'#ff5a3c':`rgb(${90+k*140|0},${90+k*140|0},${96+k*140|0})`;
    ctx.fillRect(-0.33*u,-0.13*u,0.66*u,0.26*u);
    ctx.strokeStyle=i===t.escW?'#ffb020':'#0c0c0e'; ctx.lineWidth=i===t.escW?3:1.5; ctx.strokeRect(-0.33*u,-0.13*u,0.66*u,0.26*u); ctx.restore();
  });
  // carrozzeria: si sposta con rollio e beccheggio (esagerato x4 per vederlo)
  const offX=car.th*altBar()*4*u, offY=(car.b3?Math.max(-0.3,Math.min(0.3,car.phi)):car.phi)*altBar()*4*u;      /* col 3D il rollio può arrivare a 180°: qui conta solo lo spostamento visibile */
  ctx.save(); ctx.translate(offX,offY);
  const bx=(a-b)/2;                                    // centro tra gli assi: la cabina sta lì intorno
  const sagoma2=(pt,col)=>{ ctx.fillStyle=col; ctx.beginPath(); for(const [x,y] of pt) ctx.lineTo((bx+x)*u,y*u); ctx.closePath(); ctx.fill(); };      // contorno a punti, in metri dal centro tra gli assi
  if(CC.pianta) sagoma2(CC.pianta,CC.col); else { ctx.fillStyle=CC.col; roundRect(-lenR*u,-half*u,(lenF+lenR)*u,2*half*u,0.3*u); ctx.fill(); }
  const cw=CC.cabW*0.38, cl=CC.cabL*0.9, cx0=bx+CC.cabX-cl/2;
  if(CC.style==='stripe'){ ctx.fillStyle=CC.acc; ctx.fillRect(-lenR*u,-0.12*u,(lenF+lenR)*u,0.24*u); }
  if(CC.style==='twin'){ ctx.fillStyle=CC.acc; ctx.fillRect(-lenR*u,-0.24*u,(lenF+lenR)*u,0.12*u); ctx.fillRect(-lenR*u,0.12*u,(lenF+lenR)*u,0.12*u);
    ctx.fillStyle='#16171a'; ctx.fillRect(-lenR*u,-half*0.9*u,0.32*u,1.8*half*u); }   // alettone
  if(CC.style==='bonnet'){ ctx.fillStyle=CC.acc; const s0=cx0+cl; ctx.fillRect(s0*u,-0.3*u,(lenF-s0)*u,0.13*u); ctx.fillRect(s0*u,0.17*u,(lenF-s0)*u,0.13*u); }
  ctx.fillStyle=CC.roof; roundRect(cx0*u,-cw*u,cl*u,2*cw*u,0.22*u); ctx.fill();
  if(CC.roof!=='#16171a'){ ctx.strokeStyle='#16171a'; ctx.lineWidth=Math.max(1,0.12*u); ctx.strokeRect(cx0*u,-cw*u,cl*u,2*cw*u); }   // tetto chiaro: bordo dei vetri
  if(CC.sopra) for(const q of CC.sopra){ if(q[0].length){ sagoma2(q.slice(0,-1),q[q.length-1]); continue; } const [da,a,s,d,c]=q; ctx.fillStyle=c; ctx.fillRect((bx+a)*u,s*u,(da-a)*u,(d-s)*u); }      // i particolari delle auto speciali (parametri.js)
  if(!CC.pianta){ ctx.fillStyle='#fff'; ctx.fillRect((lenF-0.12)*u,-(half-0.08)*u,0.1*u,0.26*u); ctx.fillRect((lenF-0.12)*u,(half-0.34)*u,0.1*u,0.26*u); }      // chi ha un contorno suo ha anche i fari suoi, in sopra
  ctx.restore();
  // frecce delle forze per assale (scala: 1 m ogni 2500 N)
  if(showF.checked){
    const sF=u/(2500*Math.max(0.4,P.surface)); // su fondi scivolosi le frecce si allungano per restare leggibili
    const fx=t.out[0].cx+t.out[1].cx, fy=t.out[0].cy+t.out[1].cy, rx=t.out[2].cx+t.out[3].cx, ry=t.out[2].cy+t.out[3].cy;
    arrow(a*u,0,a*u+fx*sF,-fy*sF,'#3fd0ff');
    arrow(-b*u,0,-b*u+rx*sF,-ry*sF,'#ff4fa3');
  }
  ctx.restore();
  if(SPARKS.length){ ctx.save(); ctx.lineCap='round'; ctx.globalCompositeOperation='lighter';   // la luce si somma: le scintille "accendono" l'asfalto
    for(const p of SPARKS){ const [x0,y0]=toS(p[0],p[1]), [x1,y1]=toS(p[0]-p[3]*0.07,p[1]-p[4]*0.07), k=Math.min(1,p[6]/0.25);
      const gr=ctx.createLinearGradient(x0,y0,x1,y1); gr.addColorStop(0,`rgba(255,230,150,${k})`); gr.addColorStop(1,'rgba(255,106,0,0)');   // punta chiara, coda arancio che sfuma
      ctx.strokeStyle=gr; ctx.lineWidth=Math.max(1.2,0.07*u); ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1); ctx.stroke(); }
    ctx.restore(); }
  if(showV.checked){
    const sx=csx, sy=csy; arrow(sx,sy,sx+car.vx*u*0.25,sy-car.vy*u*0.25,'rgba(255,255,255,.8)');
  }
  if(inGara()&&GARA.nomi&&caratteri.si) nomi2D();
  if(stato.mode==='pista') drawMinimap();
}
export const scalaNomi=()=>(stato.W<600?84:104)/256;      // sul telefono un po' più piccola
/* NOMI NEL 2D. Di norma la targhetta sta sopra l'auto. Se lì c'è un'altra auto o un altro nome prova sotto, a destra, a sinistra; poi resta dov'è finché il posto è libero, se no salterebbe di continuo */
function nomi2D(){
  const s=scalaNomi(), u=stato.ppm, alto=24*s, pieni=gara.auto.filter(A=>A.S).map(A=>{ const [x,y]=toS(A.car.x,A.car.y), c=Math.abs(Math.cos(A.car.h)), q=Math.abs(Math.sin(A.car.h)), m=(A.S.av+A.S.die)/2; return {A,x,y,w:(m*c+A.S.lar*q)*u+2,h:(m*q+A.S.lar*c)*u+2}; });
  if(gara.fase==='luci') for(const q of gara.piazzole){ const d=q.av+PIAZZ.stacco+1.5, [x,y]=toS(q.x+Math.cos(q.h)*d,q.y+Math.sin(q.h)*d); pieni.push({x,y,w:u,h:u}); }      // in griglia si deve leggere anche il numero dipinto
  for(const B of pieni.slice()){ if(!B.A||B.A===TUA||B.x<-60||B.y<-60||B.x>stato.W+60||B.y>stato.H+60) continue; const N=targhetta(B.A), w=N.w*s/2;
    const posti=[[0,-B.h-alto-3],[0,B.h+alto+3],[B.w+w+3,0],[-B.w-w-3,0]], libero=k=>{ const x=B.x+posti[k][0], y=B.y+posti[k][1]; return !pieni.some(O=>O!==B&&Math.abs(O.x-x)<O.w+w&&Math.abs(O.y-y)<O.h+alto); };
    let k=B.A.lato2D||0; if(!libero(k)){ k=[0,1,2,3].find(libero)??k; B.A.lato2D=k; }
    const x=B.x+posti[k][0], y=B.y+posti[k][1]; ctx.drawImage(N.tela,x-128*s,y-32*s,256*s,64*s); pieni.push({x,y,w,h:alto}); }
}

const mapW=()=>[0,0.68,1,1.55][stato.mapSize]*Math.min(170,stato.W*(stato.W<600?0.27:0.34));   // nascosta, piccola, media, grande
function drawMinimap(){
  const {bw,bh,x0,y0}=mappa(mapW()); if(!bw) return;
  /* la mappa piccola inquadra la pista col bordo normale: il paesaggio in più di PISTA.bordo serve alla vista 3D, qui la farebbe solo più piccola */
  const e=(PISTA.bordo||15)-15, mx0=minX+e, mx1=maxX-e, my0=minY+e, my1=maxY-e;
  const sc=Math.min(bw/(mx1-mx0),bh/(my1-my0));
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.fillStyle='rgba(14,15,17,.94)'; roundRect(x0,y0,bw,bh,10); ctx.fill();
  const ox=x0+(bw-(mx1-mx0)*sc)/2, oy=y0+(bh-(my1-my0)*sc)/2;
  ctx.setTransform(DPR*sc,0,0,-DPR*sc,DPR*(ox-mx0*sc),DPR*(oy+my1*sc));
  ctx.strokeStyle='#6b6e75'; ctx.lineJoin='round'; stendi(ctx,pathAll,'tutta',1,2*HALF+2); if(PISTA.terra){ ctx.strokeStyle='#b0744a'; ctx.lineCap='butt'; if(LARGHE) stendi(ctx,pathTerra,'terra',1); else ctx.stroke(pathTerra); }
  for(const f of FONDI){ ctx.fillStyle=f.tipo==='ghiaccio'?'#a9dcf5':f.tipo==='acqua'?'#3f9fc4':'#a89c8a'; ctx.fill(f.path); }
  ctx.setTransform(DPR,0,0,DPR,0,0);
  const mp=(x,y)=>[ox+(x-mx0)*sc, oy+(my1-y)*sc];
  const [fx,fy]=mp(CL[0][0],CL[0][1]); ctx.fillStyle='#fff'; ctx.fillRect(fx-1,fy-5,2,10);
  if(stato.best&&lap.active&&showG.checked&&!stato.gara){const gi=Math.floor((stato.simT-lap.t0)/0.05); const gp=stato.best.ghost[gi]; if(gp){const [gx,gy]=mp(gp[0],gp[1]); ctx.fillStyle='rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(gx,gy,3.5,0,7); ctx.fill();}}
  if(inGara()) for(const A of gara.auto) if(A!==TUA){ const [x,y]=mp(A.car.x,A.car.y); ctx.fillStyle=A.col; ctx.beginPath(); ctx.arc(x,y,3.5,0,7); ctx.fill(); }
  const [cx,cy]=mp(car.x,car.y); ctx.fillStyle='#ffd23f'; ctx.beginPath(); ctx.arc(cx,cy,4.5,0,7); ctx.fill();
}
function roundRect(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}

/* SEGNI A TERRA: ogni tratto si ricorda quanto strisciava la gomma (0–1) e da lì prende il suo nero.
   Curva al limite = velo leggero; traverso = grigio deciso; inchiodata e freno a mano = quasi nero e un po' più largo.
   Venti gradini di nero: un tratto di penna per gradino invece di uno per segno, altrimenti il 2D rallenta. Ruote davanti e dietro
   separate: in frenata passano sullo stesso punto e i due neri devono sommarsi sempre, non solo quando capitano in gradini diversi.
   Ogni segno: [x0,y0, x1,y1, quanto striscia alla fine del tratto, ruota, quanto strisciava all'inizio, dove puntava l'auto all'inizio e alla fine, carreggiata].
   Gli ultimi tre servono solo al 3D, che sposta il segno sotto la ruota disegnata (ingrandita e spostata in fuori: vista3d.js, inFuori); il 2D non li legge. Poi il peso sulla ruota (fine e inizio), per i solchi 3D */
export const neroSegno=s=>0.07+0.80*s**1.3;            // esponente >1: più distanza tra un traverso e una ruota bloccata
export function tracciaSegni(c,da,rgb){
  const fasce=Array.from({length:40},()=>null);
  for(let i=da;i<skids.length;i++){ const k=skids[i], f=Math.min(19,k[4]*20|0)+(k[5]>1?20:0); (fasce[f]=fasce[f]||new Path2D()).moveTo(k[0],k[1]); fasce[f].lineTo(k[2],k[3]); }
  c.lineCap='butt';                                  // "round" farebbe un puntino scuro a ogni giunzione tra tratti semitrasparenti
  fasce.forEach((p,f)=>{ if(!p) return; const s=(f%20+0.5)/20; c.strokeStyle=`rgba(${rgb},${neroSegno(s).toFixed(3)})`; c.lineWidth=0.17+0.09*s; c.stroke(p); });
  c.lineCap='round';
}
/* da quanto strisciamento la gomma lascia il nero, e quanto. Sotto la soglia stride ma non segna: al limite di aderenza una gomma canta, la riga nera la fa quando scivola davvero */
export const SEGNI={q:1, soglia:0.25};
export const segno=s=>Math.min(1,SEGNI.q*Math.max(0,s-SEGNI.soglia)/(1-SEGNI.soglia));      // esportato: il replay (replay.js) rifà i segni con la stessa regola
export const SEGNO_ABS=0.2;                              // con l'ABS che pulsa il nero deve andare e venire a ogni colpo (a 100 km/h uno ogni 2 metri): lisciato su 1,2 m tornerebbe una riga continua
const mieGomme=[0,0,0,0];                                // quanto sta segnando ogni ruota, smussato lungo la strada
const cede=t=>t===GRASS||t===GRAVEL||t===TERRA, ruoteATerra=(c,s)=>[[tel.a,stato.T/2],[tel.a,-stato.T/2],[-tel.b,stato.T/2],[-tel.b,-stato.T/2]].map(([x,y])=>[car.x+x*c-y*s, car.y+x*s+y*c]);
/* LA PUNTA DEL SOLCO. I tratti nascono ogni 40 cm: tra l'ultimo e la gomma restava un buco col fondo tagliato di netto. Qui il pezzetto che manca, per ogni ruota sul molle, stesso formato dei segni:
   non entra nell'elenco, solchi3d.js lo ridisegna a ogni immagine. Tua auto e avversari entro 30 metri */
export function punteSolchi(){ const L=[], una=sf=>{ if(!stato.prevW||!tel.out) return; const now=ruoteATerra(Math.cos(car.h),Math.sin(car.h));
    tel.out.forEach((o,i)=>{ const a=stato.prevW[i],b=now[i]; if(!(o.Fz>0)||!cede(o.terr)||!(sf[i]>.03)||Math.hypot(b[0]-a[0],b[1]-a[1])>=3) return; L.push([a[0],a[1],b[0],b[1],sf[i],i,sf[i],stato.prevW.h,car.h,stato.T,sf[i+4],sf[i+4]]); }); };
  una(mieGomme); if(inGara()) for(const A of gara.auto) if(A!==TUA&&A.tracce&&Math.hypot(A.car.x-car.x,A.car.y-car.y)<30) conAuto(A,()=>una(A.tracce.s));
  return L; }
export function addSkids(sfuma=mieGomme){      // in gara ogni auto ha la sua memoria
  const t=tel; if(!t.out) return;
  const c=Math.cos(car.h), s=Math.sin(car.h);
  const now=ruoteATerra(c,s);
  /* sotto i 7 km/h la gomma non lascia nero, ma sul molle affonda lo stesso: il solco continua anche a passo d'uomo (Lorenzo, 28 dicembre, dal telefono: strisce a pezzi) */
  const svelta=Math.hypot(car.vx,car.vy)>2;
  if(stato.prevW && (svelta||DETRITI.solchi&&t.out.some(o=>cede(o.terr)))){
    const d=now.map((w,i)=>Math.hypot(w[0]-stato.prevW[i][0],w[1]-stato.prevW[i][1]));
    if(Math.max(...d)<0.4) return;                     // tratti di almeno 40 cm: meno roba da ridisegnare, stesso risultato
    t.out.forEach((o,i)=>{ const era=sfuma[i], nero=(svelta?1:0)*segno(o.slit)*Math.min(1,o.Fz/(P.mass*g*0.12))*(o.terr===GHIACCIO||P.surface<0.3?0:o.terr>1?0.6:1), solco=solcoDi(o.terr,Math.min(1,o.Fz/(P.mass*g*0.12))), vero=Math.max(nero,solco);      // sul ghiaccio niente segni: la gomma scivola senza consumarsi; ruota scarica o fuori dall'asfalto: segno più leggero
      if(d[i]>=3){ sfuma[i]=0; return; }               // auto riposizionata: nessun tratto
      const s=sfuma[i]=era+(vero-era)*(1-Math.exp(-d[i]/(o.pulsa?SEGNO_ABS:1.2)));   // il nero sale e scende in ~1 m: niente trattini isolati né attacchi a gradino
      /* quanto peso porta la ruota (1 = tutta l'auto), sfumato sullo stesso metro: decide quanto è profondo il solco (solchi3d.js) */
      const pesa=o.Fz/(P.mass*g), eraP=sfuma[i+4]||pesa, peso=sfuma[i+4]=eraP+(pesa-eraP)*(1-Math.exp(-d[i]/1.2));
      if(Math.max(s,era)>0.03) skids.push([stato.prevW[i][0],stato.prevW[i][1],now[i][0],now[i][1],s,i,era,stato.prevW.h,car.h,stato.T,peso,eraP]); });
    if(skids.length>8000){ skids.splice(0,1000); stato.skVia+=1000; }
  }
  if(!stato.prevW) sfuma.fill(0);                    // auto appena riposizionata: gomme pulite
  now.h=car.h; stato.prevW=now;      // h: dove puntava l'auto, attaccato alle posizioni delle ruote (ogni avversario ha le sue, vedi conAuto)
}
let hitVisto=-9, hitT=-9, hitL=0;
export function updateSparks(dt){
  const sp=Math.hypot(car.vx,car.vy);
  /* SCINTILLE: due origini, entrambe dalla fisica.
     - la BOTTA: uno spruzzo unico, grande quanto il livello del colpo (lo stesso che decide il suono: vedi URTI)
     - la STRISCIATA: un filo continuo finché il pianale tocca, più fitto se va più veloce
     Da quasi ferma niente scintille: è lo strofinio veloce che strappa e incendia il metallo, non l'urto in sé. */
  const c=Math.cos(car.h), s=Math.sin(car.h), ax=EV.floorSide>0?car.a0:-car.b0;   // davanti o dietro, dove tocca
  /* velocità: solo una parte di quella dell'auto (l'asfalto le frena subito), così restano in SCIA dietro e si vedono */
  /* motore 3D: le scintille nascono dove la lamiera tocca davvero (fianco, tetto, pianale), non davanti o dietro l'auto "piatta". La barriera è di gomme: niente scintille */
  const dove=car.b3?EV.floorP:null, px=dove?dove[0]:car.x+ax*c, py=dove?dove[1]:car.y+ax*s;
  const getta=(n,largo,su,vita)=>sprizza(n,largo,su,vita,car.vx,car.vy,px,py,!dove,c,s);
  if(EV.hitT!==hitVisto){ hitVisto=EV.hitT; const L=livello(EV.hit,URTI.sottoscocca);
    if(sp>3 && (stato.simT-hitT>0.2||L>hitL)){ hitT=stato.simT; hitL=L; getta([0,14,35,80][L], 3+3*L, 1.5+1.5*L, 0.4+0.2*L); } }
  if(stato.simT-EV.floorT<0.03 && sp>3) getta(Math.min(4,1+(sp/12)|0),5,2.5,0.55);
  muoviScintille(dt);
}
/* n scintille nate attorno a (px,py). largo: quanto si aprono a ventaglio; su: quanto saltano; vita in secondi.
   lungo = true (motore piano): il punto è il centro dell'assale che tocca, e si spargono di traverso per tutta la larghezza dell'auto (c, s = direzione dell'auto);
   lungo = false (motore 3D): il punto è quello vero dove tocca la lamiera, appena sparse attorno. Le usa anche il replay (replay.js), con velocità e punto registrati */
export function sprizza(n,largo,su,vita,vx,vy,px0,py0,lungo,c,s){
  { const f=stato.mode==='pista'?terrainAt(px0,py0):ASPH; if(f!==ASPH&&f!==KERB&&f!==PAVE) return; }      // il metallo fa scintille strofinando sul duro: su erba, terra, ghiaia e ghiaccio no. Vale anche nel replay
  for(let k=0;k<n;k++){ const lat=(Math.random()-0.5)*1.2, px=lungo?px0-lat*s:px0+(Math.random()-0.5)*0.4, py=lungo?py0+lat*c:py0+(Math.random()-0.5)*0.4;
    SPARKS.push([px,py,Hm(px,py)+0.05, vx*(0.1+Math.random()*0.45)+(Math.random()-0.5)*largo, vy*(0.1+Math.random()*0.45)+(Math.random()-0.5)*largo, 1+Math.random()*su, vita*(0.4+Math.random()*0.6)]); }
}
/* le scintille già nate: volano, cadono, rimbalzano sull'asfalto e si spengono. Separato dalla nascita: il replay le muove col SUO tempo */
export function muoviScintille(dt){
  for(const p of SPARKS){ p[0]+=p[3]*dt; p[1]+=p[4]*dt; p[2]+=p[5]*dt; p[5]-=9.81*dt; p[3]*=0.96; p[4]*=0.96; p[6]-=dt;
    const gz=Hm(p[0],p[1]); if(p[2]<gz){ p[2]=gz; p[5]=-p[5]*0.35; } }
  for(let i=SPARKS.length-1;i>=0;i--) if(SPARKS[i][6]<=0) SPARKS.splice(i,1);
  if(SPARKS.length>160) SPARKS.splice(0,SPARKS.length-160);
}
/* FUMO DELLE GOMME: nuvolette [x,y,z, vx,vy,vz, età, vita, densità, raggio finale, tono].
   Quante e quanto dense lo decide il calore della gomma (kW, vedi fisica.js): sotto la soglia niente, poi cresce fino al pieno 45 kW più su.
   Nascono a terra dove tocca la ruota, seguono l'auto per un attimo, frenano nell'aria, salgono piano e si allargano sbiadendo. */
export const FUMO={q:1, vita:2.2, soglia:10, max:600}, PUFF=[], MAXPUFF=600;      // cursori: quantità, durata in secondi, da quanti kW comincia
/* DETRITI (voce 65): fuori dall'asfalto ogni ruota alza quello che trova. Polvere = nuvolette come il fumo, ma colorate; zolle e sassi = pezzetti [x,y,z, vx,vy,vz, vita, colore, misura, giro] che volano e ricadono.
   Tutto a metri percorsi: più vai forte, più ne alzi; se la gomma striscia (calore in kW) ne strappa molti di più. DETRITI.q lo mette il cursore in Vista, 0 con «Com'era» e sulle piste senza paesaggio */
export const DETRITI={q:0, solchi:0}, ZOLLE=[], MAXZOLLE=200;
const MATERIA={ [GRASS]:{polvere:.7,pezzi:.55,strappa:1.5,tinta:[.52,.43,.28],colori:[0x4a3620,0x5b4326,0x3f7d2c,0x57963a],misura:.05,largo:1},
  [GRAVEL]:{polvere:4.5,pezzi:1.1,strappa:1.6,tinta:[.88,.82,.70],colori:[0xcbb183,0xb39a6c,0xe0cda4,0x9c8459],misura:.065,largo:1.5},
  [TERRA]:{polvere:3.6,pezzi:.35,strappa:1.2,tinta:[.70,.47,.30],colori:[0x8a5430,0xa2673c,0x6f4326],misura:.075,largo:1.4} };
/* tinte diverse dove l'ambiente cambia (PISTA.ambiente): neve sollevata, sabbia, foglie. Quantità e misure restano quelle del fondo */
const TINTE={ neve:{[GRASS]:{tinta:[.90,.94,.98],colori:[0xf4f8fb,0xdbe6ee,0xc4d4e0],solco:[.30,.38,.46],polvere:2.4},[GRAVEL]:{tinta:[.95,.97,1],colori:[0xffffff,0xe3ecf2,0xcbd9e3],solco:[.40,.48,.56]}},
  deserto:{[GRASS]:{tinta:[.82,.62,.40],colori:[0xb98752,0x9c6c3e,0xd2a068],solco:[.20,.105,.045],polvere:2.6}},
  dune:{[GRASS]:{tinta:[.80,.74,.55],colori:[0xc2ae7c,0x8d9a5f,0x69894d],solco:[.19,.145,.07],polvere:1.6}},
  autunno:{[GRASS]:{tinta:[.50,.40,.24],colori:[0xb5622a,0xc98a2e,0x8a4a22,0x5b4326]}} };
const MATERIE={}; for(const a in TINTE){ MATERIE[a]={...MATERIA}; for(const t in TINTE[a]) MATERIE[a][t]={...MATERIA[t],...TINTE[a][t]}; }
const materia=terr=>(MATERIE[PISTA.ambiente]||MATERIA)[terr];
export const tintaSolco=(terr,base)=>TINTE[PISTA.ambiente]?.[terr]?.solco||base;
/* solco di una ruota che rotola su erba o ghiaia, anche se non striscia (usato pure dal replay) */
/* con i solchi nuovi (DETRITI.solchi, solchi3d.js) anche la terra battuta tiene l'impronta di chi rotola */
export const solcoDi=(terr,carico)=>DETRITI.q>0&&(terr===GRASS||terr===GRAVEL||terr===TERRA&&DETRITI.solchi)?.34*carico:0;
function alzaDetriti(M,p0,p1,vx,vy,sp,kW){ const m=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]), str=Math.min(1,kW/25), v=Math.min(1,sp/28), r=()=>Math.random()-.5, q=DETRITI.q;
  for(let n=Math.floor(m*M.polvere*(.35+.65*v+M.strappa*str)*q+Math.random());n>0;n--){ const k=Math.random(), x=p0[0]+(p1[0]-p0[0])*k+r()*.4, y=p0[1]+(p1[1]-p0[1])*k+r()*.4; PUFF.push([x,y,Hm(x,y)+.15,vx*.12+r()*2.2,vy*.12+r()*2.2,.5+1.1*v*Math.random(),0,(.7+.9*v)*(.7+.6*Math.random()),.7+.3*v,M.largo*(.6+.7*v)*(.7+.6*Math.random()),1,M.tinta]); }
  for(let n=Math.floor(m*M.pezzi*(.25+.5*v+M.strappa*str)*q+Math.random());n>0;n--){ const k=Math.random(), x=p0[0]+(p1[0]-p0[0])*k+r()*.3, y=p0[1]+(p1[1]-p0[1])*k+r()*.3, a=.15+.5*Math.random(); ZOLLE.push([x,y,Hm(x,y)+.08,vx*a+r()*3.2,vy*a+r()*3.2,1.2+(1.5+2.6*v)*Math.random(),.6+.7*Math.random(),M.colori[Math.random()*M.colori.length|0],M.misura*(.6+1.1*Math.random()),Math.random()*6]); }
  if(ZOLLE.length>MAXZOLLE) ZOLLE.splice(0,ZOLLE.length-MAXZOLLE); }
function muoviZolle(dt){ let n=0; for(const p of ZOLLE){ p[6]-=dt; if(p[6]<=0) continue; p[0]+=p[3]*dt; p[1]+=p[4]*dt; p[2]+=p[5]*dt; p[5]-=9.81*dt; p[9]+=dt*9; const z=Hm(p[0],p[1])+.02; if(p[2]<z){ p[2]=z; p[5]=-p[5]*.25; p[3]*=.45; p[4]*=.45; } ZOLLE[n++]=p; } ZOLLE.length=n; }
export const fumoNuovo=()=>({calda:[0,0,0,0],daFare:[0,0,0,0],prima:null}); const mioFumo=fumoNuovo();
/* segni e fumo degli avversari vicini: le stesse regole della tua auto, con la loro montata */
export function tracceRivali(dt){ if(!inGara()) return; for(const A of gara.auto){ if(A===TUA||Math.hypot(A.car.x-car.x,A.car.y-car.y)>130) continue; const M=A.tracce||(A.tracce={s:[0,0,0,0],f:fumoNuovo()}); conAuto(A,()=>{ addSkids(M.s); nasceFumo(dt,M.f); }); } }
/* urto tra auto: qualche scintilla nel punto di contatto, tante quanto è forte */
export function scintilleUrto(v,x,y){ if(v<1.5) return; for(let k=0;k<Math.min(30,v*5);k++) SPARKS.push([x,y,Hm(x,y)+.5,car.vx*.5+(Math.random()-.5)*8,car.vy*.5+(Math.random()-.5)*8,1+Math.random()*2.5,.25+Math.random()*.35]); }
function nasceFumo(dt,F){
  const t=tel; if(!t.out||!dt) return;
  const c=Math.cos(car.h), s=Math.sin(car.h), ora=[[t.a,stato.T/2],[t.a,-stato.T/2],[-t.b,stato.T/2],[-t.b,-stato.T/2]].map(([x,y])=>[car.x+x*c-y*s,car.y+x*s+y*c]);
  /* motore 3D: il punto vero dove tocca la gomma; una gomma in aria non fuma (si raffredda subito invece di fumare ancora mezzo secondo) */
  const suAria=[false,false,false,false]; if(car.b3) t.out.forEach((o,i)=>{ if(o.cp) ora[i]=[o.cp[0],o.cp[1]]; else suAria[i]=true; });
  fumoRuote(dt,F,ora,car.vx,car.vy,c,s,t.out.map(o=>o.terr),t.out.map(o=>o.kW),suAria,!!car.air);
}
/* La nascita del fumo e degli schizzi per un'auto, staccata da car e tel: la usa anche il replay (replay.js) coi numeri registrati.
   ora: dove tocca ogni ruota; vx, vy: velocità dell'auto; c, s: dove punta; terr, kW: fondo e calore di ogni gomma; suAria: ruota staccata (motore 3D); aria: auto in volo (motore piano) */
export function fumoRuote(dt,F,ora,vx,vy,c,s,terr,kW,suAria,aria){
  const calda=F.calda, daFare=F.daFare; let primaF=F.prima;
  for(let i=0;i<4;i++) if(suAria[i]) calda[i]=0;
  if(!primaF||Math.hypot(ora[0][0]-primaF[0][0],ora[0][1]-primaF[0][1])>4) { primaF=ora; calda.fill(0); }      // auto riposizionata: niente scia tra i due punti
  /* nasce mezzo metro DIETRO il punto di contatto, rispetto a dove va l'auto: dentro la ruota verrebbe tagliato in due, e davanti al muso sembrerebbe spinto */
  const sp=Math.hypot(vx,vy), dx=sp>1?vx/sp:c, dy=sp>1?vy/sp:s;
  for(let i=0;i<4;i++){
    /* SCHIZZI: nel guado ogni ruota alza acqua, tanta di più quanto più va forte. Stesse nuvolette del fumo, ma bianche, alte e brevi */
    if(terr[i]===ACQUA&&sp>4&&!aria){ const n=Math.hypot(ora[i][0]-primaF[i][0],ora[i][1]-primaF[i][1])*2.2*Math.min(1,FUMO.q), r=()=>Math.random()-0.5, k=Math.min(1,sp/25), lato=i%2?-1:1;
      for(let q=Math.floor(n+Math.random());q>0;q--) PUFF.push([ora[i][0]+r()*.5,ora[i][1]+r()*.5,Hm(ora[i][0],ora[i][1])+.2, vx*.35-lato*s*3*k+r()*3,vy*.35+lato*c*3*k+r()*3,1.5+3*k*Math.random(), 0,.35+.35*Math.random(),.5+.5*k,.8+1.1*k,.97]); }
    if(DETRITI.q>0&&materia(terr[i])&&sp>3&&!aria&&!suAria[i]) alzaDetriti(materia(terr[i]),primaF[i],ora[i],vx,vy,sp,kW[i]);
    /* la gomma si scalda in un decimo di secondo e fuma ancora per quasi mezzo: sui dossi, dove il carico va e viene, la scia resta continua */
    const vero=Math.max(0,Math.min(1,(kW[i]-FUMO.soglia)/45)); calda[i]+=(vero-calda[i])*(1-Math.exp(-dt/(vero>calda[i]?0.10:0.45)));
    const f=terr[i]<=1&&!aria&&calda[i]>0.04?calda[i]:0; if(!f||!FUMO.q){ daFare[i]=0; continue; }   // solo su asfalto e cordoli: la gomma non brucia sull'erba
    const passo=Math.hypot(ora[i][0]-primaF[i][0],ora[i][1]-primaF[i][1]);
    daFare[i]+=Math.max(dt*40,passo*4)*(0.35+0.65*f)*Math.min(1,FUMO.q);                  // a tempo se sta ferma sul posto, a metri se corre: così la scia non ha buchi
    while(daFare[i]>=1){ daFare[i]--; const k=Math.random(), r=()=>Math.random()-0.5, x=primaF[i][0]+(ora[i][0]-primaF[i][0])*k+r()*0.35-dx*0.55, y=primaF[i][1]+(ora[i][1]-primaF[i][1])*k+r()*0.35-dy*0.55, tr=0.03+Math.random()*0.1;
      PUFF.push([x,y,Hm(x,y)+0.15, vx*tr+r()*1.6,vy*tr+r()*1.6,0.5+Math.random()*0.7, 0,FUMO.vita*(0.5+0.5*f)*(0.7+Math.random()*0.6),
        Math.min(1,(0.25+0.75*f)*FUMO.q), (1.0+1.3*f)*(0.75+Math.random()*0.5), 0.78+Math.random()*0.14]); } }
  F.prima=ora;
}
export function updateFumo(dt){
  if(!tel.out||!dt) return; nasceFumo(dt,mioFumo); muoviFumo(dt);
}
/* le nuvolette già nate: salgono, frenano nell'aria, invecchiano. Separato dalla nascita: il replay le muove col SUO tempo */
export function muoviFumo(dt){ if(ZOLLE.length) muoviZolle(dt);
  const fr=Math.exp(-dt*1.8); let n=0;
  for(const p of PUFF){ p[6]+=dt; if(p[6]>=p[7]) continue; p[0]+=p[3]*dt; p[1]+=p[4]*dt; p[2]+=p[5]*dt; p[3]*=fr; p[4]*=fr; p[5]*=1-dt*0.5; PUFF[n++]=p; }
  PUFF.length=n; if(n>FUMO.max) PUFF.splice(0,n-FUMO.max);
}
/* aspetto di una nuvoletta adesso: raggio in metri (cresce in fretta, poi piano) e opacità (compare in un lampo, svanisce lentamente) */
export const aspetto=p=>{ const u=p[6]/p[7]; return [0.22+p[9]*Math.sqrt(u), 0.40*p[8]*Math.min(1,p[6]/0.1)*(1-u)**1.4]; };
/* disegno della nuvoletta, uguale in 2D e in 3D: qualche batuffolo sovrapposto, così il bordo non è un cerchio perfetto */
export const batuffolo=(()=>{ const k=document.createElement('canvas'); k.width=k.height=128; const x=k.getContext('2d');
  for(const [a,b,r] of [[64,64,46],[44,54,32],[84,56,32],[56,84,31],[78,80,30],[66,42,30]]){ const g=x.createRadialGradient(a,b,0,a,b,r); g.addColorStop(0,'rgba(222,223,226,.55)'); g.addColorStop(0.55,'rgba(222,223,226,.28)'); g.addColorStop(1,'rgba(222,223,226,0)'); x.fillStyle=g; x.fillRect(0,0,128,128); }
  return k; })();
export const showF=$('showF'), showV=$('showV'), showG=$('showG'), showA=$('showA'), showL=$('showL');
