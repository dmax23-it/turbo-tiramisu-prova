import * as T from '../vendor/three.module.js';
import { sovrapponi } from './carrozzeria.js';

/* =====================================================================
   LIVREA DIPINTA (prova del 19 dicembre 2026 su Merenders e Porchetta, portata in main il 22 dicembre)
   Finora ogni faccia dell'auto ha UN colore (il colore dei vertici): una riga sottile, un numero, una scritta vorrebbero centinaia di triangoli in più.
   Qui invece si stende sulla vernice un'immagine (texture), come un adesivo: righe delle portiere, numero di gara, striscia, una grana leggerissima.
   Niente file da scaricare: l'immagine la disegna il programma su una tela (canvas) quando l'auto si costruisce.
   La forma dell'auto non cambia di un triangolo: si aggiunge solo, a ogni punto, "dove cade sull'immagine" (le coordinate UV).

   COME SI CALCOLANO LE UV (proiezione per lato). Le facce dell'auto sono piatte: per ognuna guardo verso dove punta (la normale) e la proietto,
   come un proiettore di diapositive, sul riquadro di quel lato: fianco sinistro, fianco destro, sopra, muso, coda. La Merenders è una scatola:
   le facce stanno quasi tutte dritte su un lato e l'immagine non si deforma.
   Le facce che non sono di vernice (mascherina, specchietti, parti nere nel pezzo della vernice), quelle rivolte in giù e i parafanghi
   puntano a un angolo vuoto dell'immagine: lì l'auto resta com'era.

   COME SI MESCOLA. L'immagine è trasparente quasi ovunque: dove è vuota si vede il colore dei vertici (quindi anche gli avversari tengono il loro),
   dove è piena si vede il disegno. Un semplice "moltiplica" non basta: può solo scurire, e un tondo bianco su un'auto bordeaux verrebbe bordeaux.
   L'immagine è caricata già "moltiplicata per la trasparenza" (premoltiplicata): così le sue copie rimpicciolite (mipmap) non fanno aloni scuri ai bordi.

   DUE MODI, per misurare il costo (cursore «Livrea dipinta», sezione Vista):
   1 = un foglio per auto: ogni auto la sua immagine 1024×1024 (circa 5,6 MB di memoria video con le copie rimpicciolite)
   2 = foglio unico: tutte le auto della scena su un'immagine sola 2048×1024, un riquadro 512×512 a testa (11,2 MB in tutto, fino a 8 auto)
   In nessuno dei due si aggiungono ordini di disegno: ogni auto ha già il suo materiale della vernice, l'immagine ci si appoggia sopra.
   Assi del modello: X = avanti, Y = in alto, Z = destra dell'auto (come in carrozzeria.js)
   ===================================================================== */

/* auto che hanno la livrea, e quanto sopra il filo della scocca (yt) arriva il riquadro dei fianchi: deve contenere il tetto.
   Merenders: fiancate grandi e piatte, la prima prova. Porchetta: la prova delle forme tonde (muso a ogiva, coda tonda, parafanghi bombati) */
const ALTO={merenders:.86,porchetta:.64};
export const STILI_LIVREA=Object.keys(ALTO);
/* numeri di gara: il primo è il tuo, gli altri vanno agli avversari nell'ordine della griglia */
export const NUMERI=[7,3,11,22,5,18,9,44,27,61,14,8,31,77,2,56];
const N=1024, PAD=.10;      // N = lato dell'immagine "logica" (tutti i conti sono su 1024, il foglio unico la rimpicciolisce); PAD = margine attorno all'auto
const luce=c=>((c>>16)*.3+(c>>8&255)*.59+(c&255)*.11)/255, hx=s=>parseInt(s.slice(1),16), css=c=>'#'+c.toString(16).padStart(6,'0');

/* le misure della scocca, prese dagli stessi numeri con cui la costruisce carrozzeria.js (x1 = muso, x0 = coda, yt = filo della scocca) */
function misure(C){ const len=C.L+C.ovF+C.ovR, ox=(C.ovF-C.ovR)/2, x0=ox-len/2, x1=ox+len/2, yt=-.3+C.sh, W=C.wid/2, XA=x1+PAD, XB=x0-PAD;
  /* scala: pixel per metro sui fianchi e sopra. 4,55 m di Merenders in 815 pixel = circa 180 px/m, cioè un pixel ogni 5,5 mm. Cambiando il passo si adatta */
  const S=Math.min(180,815/(XA-XB)), YT=yt+ALTO[C.style], YB=-.36, ZL=W+.12, S2=100;      // YT, YB = alto e basso dei fianchi; ZL = mezza larghezza coperta; S2 = scala di muso e coda
  return {x0,x1,yt,W,XA,XB,S,YT,YB,ZL,S2}; }

/* I CINQUE RIQUADRI dell'immagine: per ognuno, dove cade un punto dell'auto (in pixel su 1024). Orientati come li vede chi guarda quel lato,
   così le scritte non escono allo specchio: fianco sinistro col muso a sinistra, destro col muso a destra, sopra col muso in su */
function riquadri(m){ const {XA,XB,S,YT,YB,ZL,S2}=m, hS=(YT-YB)*S, wS=(XA-XB)*S, top=2*hS+12;
  return {
    sx:{px:(x,y)=>[(XA-x)*S,(YT-y)*S], box:[0,0,wS,hS]},
    dx:{px:(x,y)=>[(x-XB)*S,hS+6+(YT-y)*S], box:[0,hS+6,wS,hS]},
    su:{px:(x,z)=>[(XA-x)*S,top+(ZL-z)*S], box:[0,top,wS,2*ZL*S]},
    mu:{px:(z,y)=>[wS+12+(ZL-z)*S2,(YT-y)*S2], box:[wS+12,0,2*ZL*S2,(YT-YB)*S2]},
    co:{px:(z,y)=>[wS+12+(z+ZL)*S2,(YT-YB)*S2+12+(YT-y)*S2], box:[wS+12,(YT-YB)*S2+12,2*ZL*S2,(YT-YB)*S2]},
    vuoto:[N-60,N-60] }; }      // l'angolo vuoto: lì puntano le facce che non si dipingono

/* LE UV: un punto dell'immagine per ogni vertice. La geometria non è indicizzata (ogni triangolo ha i suoi tre vertici): ogni faccia sceglie il suo riquadro da sola */
function stendiUV(g,m,Q,cel,colore){
  const p=g.attributes.position, n=g.attributes.normal, c=g.attributes.color, uv=new Float32Array(p.count*2), k=new T.Color(colore);
  const metti=(i,[x,y])=>{ uv[2*i]=(cel.x+x*cel.k)/cel.W; uv[2*i+1]=1-(cel.y+y*cel.k)/cel.H; };      // da pixel della tela a coordinate 0..1 (la tela si carica capovolta: 1 = in alto)
  for(let t=0;t<p.count;t+=3){
    const nx=n.getX(t), ny=n.getY(t), nz=n.getZ(t), vernice=Math.abs(c.getX(t)-k.r)+Math.abs(c.getY(t)-k.g)+Math.abs(c.getZ(t)-k.b)<1e-3;
    const R=!vernice||ny<-.5?null:ny>.6?Q.su:Math.abs(nz)>=Math.abs(nx)?(nz<0?Q.sx:Q.dx):(nx>0?Q.mu:Q.co);
    for(let j=t;j<t+3;j++){ const x=p.getX(j), y=p.getY(j), z=p.getZ(j);
      metti(j,!R?Q.vuoto:R===Q.su?R.px(x,z):R===Q.mu||R===Q.co?R.px(z,y):R.px(x,y)); } }
  g.setAttribute('uv',new T.BufferAttribute(uv,2)); }

/* IL DISEGNO. x = la tela, cel = dove sta il riquadro di questa auto (foglio unico) e quanto è rimpicciolito.
   Tutte le misure sono in metri sull'auto: si leggono come quelle di forme.js */
function dipingi(x,cel,m,Q,C,num){
  const col=hx(C.col), acc=hx(C.acc||'#16171a');
  /* la striscia: crema o scura (l'accento, se è scuro), quella che si stacca di più dalla vernice. Sulle tinte di mezzo (rosa, azzurro) nessuna delle due
     si stacca abbastanza: la striscia prende anche un bordino del colore opposto, come i numeri da gara sulle auto chiare */
  const SCURA=luce(acc)<.3?acc:0x16171a, dC=.957-luce(col), dS=luce(col)-luce(SCURA), crema=dC>=dS, STR=crema?'#f6f4ee':css(SCURA), BORDO=Math.max(dC,dS)<.5?(crema?css(SCURA):'#f6f4ee'):null, RIGA='rgba(8,9,11,.58)', LUME='rgba(255,255,255,.13)';
  const base=()=>x.setTransform(cel.k,0,0,cel.k,cel.x,cel.y);
  /* 1. grana della vernice: puntini chiari e scuri, ±1,5 %. Da vicino fa "vernice vera", da lontano le copie rimpicciolite la mescolano e sparisce */
  { const w=Math.round(N*cel.k), d=x.createImageData(w,w), a=d.data; let s=12345+num*7;
    for(let i=0;i<a.length;i+=4){ s=(s*16807)%2147483647; const r=s/2147483647, v=r<.5?255:0; a[i]=a[i+1]=a[i+2]=v; a[i+3]=Math.floor((r<.5?r:r-.5)*8); }
    x.putImageData(d,cel.x,cel.y);
    /* l'angolo vuoto deve restare vuoto davvero, anche nelle copie rimpicciolite */
    x.clearRect(cel.x+(N-200)*cel.k,cel.y+(N-200)*cel.k,200*cel.k,200*cel.k); }
  /* attrezzi: in ogni riquadro si disegna in metri, ritagliando al riquadro (se no una striscia del fianco sinistro sbaverebbe nel destro) */
  const dentro=(R,fn)=>{ x.save(); base(); x.beginPath(); x.rect(...R.box); x.clip(); fn(R); x.restore(); };
  const linea=(R,pts,stile,w=2.2,dx=0,dy=0)=>{ x.strokeStyle=stile; x.lineWidth=w; x.lineCap='round'; x.lineJoin='round'; x.beginPath(); pts.forEach((q,i)=>{ const [a,b]=R.px(...q); x[i?'lineTo':'moveTo'](a+dx,b+dy); }); x.stroke(); };
  /* riga di lamiera: un taglio scuro con un filo di luce sotto, come una fessura vera (la luce viene dall'alto) */
  const fessura=(R,pts)=>{ linea(R,pts,LUME,1.4,0,1.6); linea(R,pts,RIGA); };
  const fascia=(R,a,b,y0,y1,stile)=>{ const [p,q]=R.px(a,y1), [r,s]=R.px(b,y0); x.fillStyle=stile; x.fillRect(Math.min(p,r),Math.min(q,s),Math.abs(r-p),Math.abs(s-q)); };
  /* striscia col bordino (se serve): 1,2 cm per lato, poi la striscia sopra */
  const striscia=(R,a,b,y0,y1)=>{ if(BORDO) fascia(R,a,b,y0-.012,y1+.012,BORDO); fascia(R,a,b,y0,y1,STR); };
  /* tondo del numero di gara: disco bianco, anello nero, numero nero. rot = di quanto girare la scritta (sopra va letta col muso in su) */
  /* grosso: numero più alto e ripassato col pennarello (contorno dello stesso nero), per il tetto, che sul telefono è grande pochi pixel */
  const tondo=(R,a,b,r,scala,rot=0,grosso=false)=>{ const [px,py]=R.px(a,b), rp=r*scala, g=grosso===true?1:grosso||0;      // grosso: true = 1, oppure quanto (1,5 = più alto e più ripassato)
    x.save(); x.translate(px,py); x.rotate(rot);
    x.fillStyle='#f6f4ee'; x.beginPath(); x.arc(0,0,rp,0,7); x.fill(); x.strokeStyle='#121316'; x.lineWidth=rp*.11; x.beginPath(); x.arc(0,0,rp*.94,0,7); x.stroke();
    x.fillStyle='#121316'; x.textAlign='center'; x.textBaseline='middle'; const h=rp*(num>9?1.05:1.2)*(1+.12*g); x.font=`700 ${h}px "Barlow Condensed",Inter,sans-serif`;
    if(g){ x.strokeStyle='#121316'; x.lineWidth=h*.08*g; x.lineJoin='round'; x.strokeText(String(num),0,h*.04,rp*1.5); }
    x.fillText(String(num),0,h*.04,rp*1.5); x.restore(); };
  /* maniglia: un trattino scuro arrotondato */
  const maniglia=(R,a,b)=>{ const S=m.S, [p,q]=R.px(a,b); x.fillStyle=RIGA; x.beginPath(); x.roundRect(p-.065*S,q-.018*S,.13*S,.036*S,.018*S); x.fill(); };
  /* il disegno vero e proprio sta in DISEGNI, uno per auto: qui sopra solo gli attrezzi. Così cambiare stile non tocca la mappatura */
  DISEGNI[C.style]({x,m,Q,num,dentro,linea,fessura,fascia,striscia,tondo,maniglia,STR,RIGA});
}

/* I DISEGNI DELLE LIVREE. Misure in metri sull'auto, prese dai numeri di forme.js (che non si toccano): se Pininfecola cambia la forma, vanno riallineate qui */
const DISEGNI={
merenders({x,m,Q,dentro,fessura,striscia,tondo,STR,RIGA}){ const {x0,x1,yt,W}=m, cr=x1-1.12, coda=x0+.12;
  const S=m.S, fP=cr-.16, fM=cr-.91, fD=cr-1.67;      // tagli delle portiere: davanti, in mezzo, dietro (stanno sui montanti, tra i finestrini di forme.js)
  for(const lato of ['sx','dx']) dentro(Q[lato],R=>{
    /* striscia sulla linea di cintura, dal muso alla coda, e filetto sottile sopra: passa sopra i passaruota (le ruote giganti li coprono)
       e sopra il listello nero di forme.js (a 22-30 cm), che taglierebbe in due qualunque cosa ci passi sotto */
    striscia(R,x1-.02,x0+.02,.35,.43); striscia(R,x1-.02,x0+.02,.46,.482);      // filetto di 2,2 cm: più sottile, da lontano sul telefono sparirebbe a tratti
    /* portiere: taglio davanti, in mezzo e dietro fin sotto il tetto, e il fondo */
    for(const xx of [fP,fM,fD]) fessura(R,[[xx,-.20],[xx,yt+.70]]); fessura(R,[[fP,-.20],[fD,-.20]]);
    /* maniglie: due trattini scuri sotto i finestrini */
    for(const xx of [cr-.80,cr-1.56]){ const [a,b]=R.px(xx,.51); x.fillStyle=RIGA; x.beginPath(); x.roundRect(a-.065*S,b-.018*S,.13*S,.036*S,.018*S); x.fill(); }
    /* tappo del serbatoio, solo a destra (come il serbatoio di SOTTO, spostato a destra) */
    if(lato==='dx'){ const [a,b]=R.px(coda+.30,.52); x.strokeStyle=RIGA; x.lineWidth=2.2; x.beginPath(); x.arc(a,b,.055*S,0,7); x.stroke(); }
    tondo(R,-.07,0,.20,S); });      // a metà tra i due parafanghi (sulla portiera dietro) e sotto il listello nero: lì la lamiera è libera da ogni lato
  dentro(Q.su,R=>{
    /* cofano: solo la scritta sul bordo davanti. Il contorno lo fanno già le due righe nere di forme.js: un secondo contorno accanto faceva confusione */
    { const [a,b]=R.px(x1-.24,0); x.save(); x.translate(a,b); x.rotate(-Math.PI/2); x.fillStyle=STR; x.textAlign='center'; x.textBaseline='middle'; x.font=`700 ${.12*S}px "Barlow Condensed",Inter,sans-serif`; x.fillText('MERENDERS',0,0,.80*S); x.restore(); }
    /* tetto: il numero grande, da leggere con la telecamera alle spalle. La striscia continua sul tetto ai due lati del tondo */
    striscia(R,cr-.20,coda+.12,-.06,.06); tondo(R,(cr-.16+coda+.1)/2,0,.56,S,-Math.PI/2,true); });      // il tondo occupa tutto il tetto tra le barre del portapacchi: sul telefono deve restare leggibile
  /* coda: il contorno del portellone. La ruota di scorta (forme.js) è appesa lì sopra, centro a yt−0,16: a ruote 1,5× arriva in basso a −0,08,
     quindi il fondo del portellone scende a −0,09, appena sopra il paraurti (−0,11), e la ruota resta tutta dentro il portellone */
  dentro(Q.co,R=>{ const z=W-.14; fessura(R,[[-z,-.09],[-z,yt+.70],[z,yt+.70],[z,-.09],[-z,-.09]]); });
},

/* PORCHETTA. Le forme tonde: la livrea sta lontana dagli spigoli che girano (punta del muso, gobbe dei parafanghi, coda che cade), così ogni pezzo
   del disegno cade su facce che guardano tutte dallo stesso lato e non si spezza. Riferimenti da forme.js: cr = base del parabrezza,
   porta tra il montante davanti (cr−0,20) e quello in mezzo (cr−1,06), passaruota davanti fino a ~0,43 m dal centro, dietro da ~−0,53 */
porchetta({x,m,Q,dentro,fessura,striscia,tondo,maniglia}){ const {x0,x1}=m, cr=x1-1.28, S=m.S, fP=cr-.20, fM=cr-1.06;
  /* LA PORTA È SOLO IL PANNELLO BASSO. In forme.js il fianco è il guscio: un pannello dritto da B+25 % a A−30 % dell'altezza della sagoma, poi la spalla
     (uno smusso largo 16 cm che rientra verso l'abitacolo). Alla porta: fondo −0,15, bordo della spalla da +0,11 (davanti, sagoma di cr) a +0,13 (cr−1,0 e dietro).
     Prima i tagli salivano fin sotto il tetto attraversando la spalla, e striscia e tondo stavano proprio sotto il bordo, nella sua ombra: la porta sembrava spezzata.
     Ora tagli, striscia, maniglia e tondo stanno tutti sul pannello, e la spalla fa da cornice sopra */
  const bordo=xx=>.106+Math.min(1,Math.max(0,(cr-xx)/1.0))*.028;      // quota del bordo della spalla a quella x (interpolata tra le sagome di forme.js)
  for(const lato of ['sx','dx']) dentro(Q[lato],R=>{
    /* striscia nella parte bassa del pannello, filetto a metà: dal bordo della spalla restano 9 cm di lamiera libera. Dalla porta alla coda
       (più avanti ci sono le gobbe dei parafanghi davanti, dove la stessa quota cadrebbe di sbieco) */
    striscia(R,fP-.03,x0+.15,-.06,-.005); striscia(R,fP-.03,x0+.15,.01,.022);
    /* la porta: tagli davanti e dietro dal fondo al bordo della spalla, e il fondo */
    for(const xx of [fP,fM]) fessura(R,[[xx,-.13],[xx,bordo(xx)-.012]]); fessura(R,[[fP,-.13],[fM,-.13]]);
    maniglia(R,fM+.14,.07);      // nella fascia libera tra filetto e spalla
    tondo(R,(fP+fM)/2,-.015,.115,S); });      // tutto sul pannello (da −0,13 a +0,10), tra i due passaruota
  dentro(Q.su,R=>{
    /* striscia centrale dal cofano alla coda: si ferma prima della punta del muso e prima che la coda cada (lì le facce passano al riquadro di muso e coda) */
    /* dietro si ferma prima della cornice nera della griglia del motore (forme.js: comincia a x0+0,44+0,10), se no passa sotto le lamelle */
    striscia(R,x1-.14,x0+.58,-.07,.07);
    /* tetto: tondo largo quanto il tetto, smussi compresi (le facce che guardano ancora in su), tra parabrezza (cr−0,16) e lunotto (cr−1,16).
       Più grande e col numero più ripassato di quello della Merenders: il tetto è più piccolo, e in gara sul Mac deve leggersi */
    tondo(R,cr-.66,0,.45,S,-Math.PI/2,1.6); });
},
};

/* fogli già pronti per il modo 2: uno per tela 3D (la memoria video sta nel disegnatore) */
const fogli=new WeakMap();
function foglio(R){ if(!fogli.has(R)){ const c=document.createElement('canvas'); c.width=2048; c.height=1024; const t=new T.CanvasTexture(c); prepara(t,R); fogli.set(R,{c,t}); } return fogli.get(R); }
function prepara(t,R){ t.premultiplyAlpha=true; t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy()); }      // anisotropia: i fianchi si vedono di sbieco, senza diventerebbero sfocati

/* ADESIVI OPACHI e la mescolanza immagine/vernice: stanno in carrozzeria.js (ADESIVI, sovrapponi), che li usa anche per le auto importate con la loro immagine.
   OPACO resta il nome usato qui e da vista3d.js (cursore «Livrea: adesivi opachi», sezione Vista) */
export { ADESIVI as OPACO } from './carrozzeria.js';

/* VESTE UN'AUTO GIÀ COSTRUITA (A = quello che restituisce costruisciAuto). modo 1 o 2, num = numero di gara, posto = riquadro nel foglio unico (0..7), R = il disegnatore.
   Restituisce i millisecondi spesi a disegnare la tela (il caricamento sulla scheda video avviene al primo disegno) */
export function vestiLivrea(A,C,{modo,num,posto=0,R}){
  if(!modo||!STILI_LIVREA.includes(C.style)) return 0; const t0=performance.now();
  const scocca=A.body.children[0], mat=scocca.material; if(!mat||!mat.vertexColors) return 0;      // il primo pezzo della scocca è la vernice (carrozzeria.js, posa(body,ver,VERNICE))
  const m=misure(C), Q=riquadri(m); let tela, tex, cel;
  if(modo===2){ const f=foglio(R); tela=f.c; tex=f.t; cel={x:(posto%4)*512,y:Math.floor(posto/4)%2*512,k:.5,W:2048,H:1024}; }
  else { tela=document.createElement('canvas'); tela.width=tela.height=N; tex=new T.CanvasTexture(tela); prepara(tex,R); cel={x:0,y:0,k:1,W:N,H:N}; A.mats.push(tex); }      // mats: chi butta l'auto chiama dispose() su tutto, anche sull'immagine
  const x=tela.getContext('2d'); x.clearRect(cel.x,cel.y,N*cel.k,N*cel.k); dipingi(x,cel,m,Q,C,num);
  /* il carattere del numero arriva dopo il primo disegno: quando c'è, si ridipinge (come le targhette dei nomi in vista3d.js) */
  const F='700 40px "Barlow Condensed"'; if(!document.fonts.check(F)) document.fonts.load(F).then(()=>{ x.clearRect(cel.x,cel.y,N*cel.k,N*cel.k); dipingi(x,cel,m,Q,C,num); tex.needsUpdate=true; }).catch(()=>{});
  stendiUV(scocca.geometry,m,Q,cel,hx(C.col));
  /* parafanghi e ogni altro pezzo con la stessa vernice: all'angolo vuoto (senza UV la scheda video leggerebbe un punto qualsiasi) */
  A.body.traverse(o=>{ if(o.isMesh&&o!==scocca&&o.material===mat){ const n=o.geometry.attributes.position.count, uv=new Float32Array(2*n); for(let i=0;i<n;i++){ uv[2*i]=(cel.x+Q.vuoto[0]*cel.k)/cel.W; uv[2*i+1]=1-(cel.y+Q.vuoto[1]*cel.k)/cel.H; } o.geometry.setAttribute('uv',new T.BufferAttribute(uv,2)); } });
  /* dove sta ogni riquadro sulla tela (pixel): lo legge la foto della tela (tests/screenshot_livrea_porta.py), e domani un editor di livree */
  tex.userData.riquadri=Object.fromEntries(['sx','dx','su','mu','co'].map(k=>[k,Q[k].box.map(v=>v*cel.k)]));
  mat.map=tex; sovrapponi(mat); tex.needsUpdate=true;
  return performance.now()-t0; }
