import { stato, ganci } from './stato.js';
import { P, g, CAR, D2R, cedimento, tyre, gripCamber, SPINTA_CAMBER, tampone, smorza, altBar, inizioTampone, traversoESC, ESC_PIENO, resistenza, carico, fondo } from './parametri.js';
import { trasmissione, tras } from './motore.js';
import { PISTA, KERB, WALL, TERRA, GHIACCIO, gripGelo, fuori, TERR, HALF, KERBW, GRASSW, CL, N, TAN, terrainAt, nearestIdx, mezza } from './pista.js';
import { Hm, Hb, inBuca } from './terreno.js';
import { lap, lapProgress } from './cronometro.js';
import { car, tel, input, aidT, EV, TUA, GOMME, angoloRuota, sterzoPieno, ruote, pattinata, tetto, slittamento, SMORZA, OLTRE, suTerra, bloccata, trascinata } from './fisica.js';

/* =====================================================================
   MOTORE FISICO 3D (Versione 18, voce 61: ribaltamento)
   La fisica di prima (il motore «piano», tolto il 24 dicembre 2026) teneva l'auto su un piano (posizione e direzione del muso), rollio e beccheggio sono piccole
   oscillazioni sulle molle. Non può ribaltarsi perché nessun conto conosce la gravità che, oltre un certo angolo, la fa cadere.
   Qui la scocca è un CORPO RIGIDO in 3D: posizione e velocità in tre direzioni, orientamento qualsiasi (un quaternione: quattro numeri che
   descrivono una rotazione senza impazzire quando l'auto si capovolge), rotazione attorno ai tre assi.
   Tutto il resto era uguale e lo è rimasto: gomme, sterzo, aiuti, motore, cambio, pattinamento (le parti comuni stanno in fisica.js). Cambia solo da dove arrivano i carichi sulle gomme
   e come si muove la scocca:
   - ogni sospensione è un raggio che scende lungo l'asse verticale della scocca e cerca il suolo; molla, ammortizzatore, barra e tampone spingono
     la scocca nel punto di attacco. Se il suolo è più lontano della molla tutta estesa, la ruota è per aria e non spinge
   - le gomme spingono nel punto in cui toccano terra: il rollio nasce dalla forza laterale per l'altezza del baricentro, come nella realtà
   - la gravità tira il baricentro: oltre l'angolo in cui il baricentro passa sopra le ruote esterne l'auto si ribalta da sola
   - la carrozzeria è una scatola con 14 punti che possono toccare il suolo (pianale, fianchi, tetto) e le barriere: urti con una durata e
     una rotazione vere
   Per il resto del gioco (viste, avversari, suono, test) l'auto resta quella di sempre: alla fine di ogni passo si riscrivono x, y, h, vx, vy, r,
   phi, th, zb come se fosse la fisica piana. Il corpo rigido vive in car.b3.
   Portabile: nessun disegno, nessuna pagina web. Si può riscrivere in Godot (GDScript o C#) riga per riga.
   Assi: mondo x, y in pianta e z in alto. Scocca: x avanti, y a sinistra, z in alto.
   ===================================================================== */

/* ---- vettori e quaternioni: tre numeri [x,y,z]; quaternione [w,x,y,z] che porta dalla scocca al mondo */
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(a[0],a[1],a[2]), norm=a=>{ const l=len(a)||1; return [a[0]/l,a[1]/l,a[2]/l]; };
/* ruota il vettore v con il quaternione q (dalla scocca al mondo) */
export function ruota(q,v){ const [w,x,y,z]=q, tx=2*(y*v[2]-z*v[1]), ty=2*(z*v[0]-x*v[2]), tz=2*(x*v[1]-y*v[0]);
  return [v[0]+w*tx+y*tz-z*ty, v[1]+w*ty+z*tx-x*tz, v[2]+w*tz+x*ty-y*tx]; }
const indietro=(q,v)=>ruota([q[0],-q[1],-q[2],-q[3]],v);            // dal mondo alla scocca
const qMul=(a,b)=>[a[0]*b[0]-a[1]*b[1]-a[2]*b[2]-a[3]*b[3], a[0]*b[1]+a[1]*b[0]+a[2]*b[3]-a[3]*b[2], a[0]*b[2]-a[1]*b[3]+a[2]*b[0]+a[3]*b[1], a[0]*b[3]+a[1]*b[2]-a[2]*b[1]+a[3]*b[0]];
const qNorm=q=>{ const l=Math.hypot(q[0],q[1],q[2],q[3])||1; return [q[0]/l,q[1]/l,q[2]/l,q[3]/l]; };
/* quaternione da tre assi (colonne di una matrice di rotazione): avanti, sinistra, alto della scocca nel mondo */
function daAssi(X,Y,Z){ const t=X[0]+Y[1]+Z[2]; let q;
  if(t>0){ const s=Math.sqrt(t+1)*2; q=[0.25*s,(Y[2]-Z[1])/s,(Z[0]-X[2])/s,(X[1]-Y[0])/s]; }
  else if(X[0]>Y[1]&&X[0]>Z[2]){ const s=Math.sqrt(1+X[0]-Y[1]-Z[2])*2; q=[(Y[2]-Z[1])/s,0.25*s,(Y[0]+X[1])/s,(Z[0]+X[2])/s]; }
  else if(Y[1]>Z[2]){ const s=Math.sqrt(1+Y[1]-X[0]-Z[2])*2; q=[(Z[0]-X[2])/s,(Y[0]+X[1])/s,0.25*s,(Z[1]+Y[2])/s]; }
  else { const s=Math.sqrt(1+Z[2]-X[0]-Y[1])*2; q=[(X[1]-Y[0])/s,(Z[0]+X[2])/s,(Z[1]+Y[2])/s,0.25*s]; }
  return qNorm(q); }

/* suolo: quota (con le buche) e direzione "in su" della strada, dalla pendenza della quota liscia */
const quota=(x,y)=>Hm(x,y)+Hb(x,y);
/* CORDOLI CON L'ALTEZZA (cursore hKerb). Nel motore piano il cordolo è piatto e scuote l'auto con colpi casuali, che in media spingono da una parte
   (misurato il 18 dicembre: tests/ribaltamento_urti.py). Qui è un gradino di hKerb con le onde di un cordolo vero, alte un terzo, ogni 80 cm in diagonale:
   la ruota ci sale, la sospensione lavora, e il rollio nasce dal gradino e non da un dado. Solo per le ruote: la scocca non lo sente */
const ONDA=2*Math.PI/0.8;
/* l'onda del cordolo (rosso e bianco ogni 40 cm) corre lungo la pista: la direzione è quella della pista nel punto dove si trova l'auto.
   Prima era lungo la diagonale del mondo e due cordoli uguali davano colpi diversi a seconda di come era girata la pista */
const suolo=(x,y)=>{ if(!(stato.mode==='pista'&&P.hKerb>0&&terrainAt(x,y)===KERB)) return quota(x,y); const t=TAN[stato.trackIdx]||[1,0];
  return quota(x,y)+P.hKerb*(0.67+0.33*Math.cos((x*t[0]+y*t[1])*ONDA)); };
function normale(x,y){ const gx=(Hm(x+1,y)-Hm(x-1,y))/2, gy=(Hm(x,y+1)-Hm(x,y-1))/2; return norm([-gx,-gy,1]); }

/* ---- forma dell'auto per i contatti della carrozzeria: scatola dal pianale al tetto, misure dalla carrozzeria (CAR) */
/* il pianale segue le due altezze da terra: con il muso basso e la coda alta è in discesa verso il muso */
function scatola(a,b){ const C=CAR(), cg=altBar(), su=Math.max(0.9,(C.sh||0.6)+(C.cabH||0.45)+0.2), fondo=x=>-cg+(P.clrR+(P.clrF-P.clrR)*(x+b)/(a+b)), xa=a+(C.ovF||0.8), xb=-b-(C.ovR||0.7), w=(C.wid||1.7)/2;
  const pt=[]; for(const x of [xa,xb]) for(const y of [w,-w]) for(const z of [fondo(x),fondo(x)+su]) pt.push([x,y,z]);      // 8 spigoli
  pt.push([a,0,fondo(a)],[-b,0,fondo(-b)]); const xm=(xa+xb)/2, z0=fondo(xm), z1=z0+su;                                                          // pianale sotto gli assali
  for(const y of [w,-w]) pt.push([(xa+xb)/2,y,(z0+z1)/2]);                               // mezzo fianco
  pt.push([(xa+xb)/2,w*0.6,z1],[(xa+xb)/2,-w*0.6,z1]);                                   // tetto
  return pt; }

const KS=300000, CS=9000;                              // pianale e lamiera contro l'asfalto (l'attrito è il cursore lamMu)
const misure=()=>[P.cgH,P.mass,P.wb,P.tr,P.wf,P.clrF,P.clrR].join(',');      /* le misure che fissano dove sta il corpo rigido */
export const F3={get ribaltaT(){ return P.ribaltaT; }};                           // secondi su un fianco o sul tetto prima di essere rimessa in pista (vedi rimessa più sotto)

/* CORPO RIGIDO DAI NUMERI DI SEMPRE. Si usa all'inizio e ogni volta che qualcuno sposta l'auto da fuori (ripartenza, riavvolgimento, rimessa in pista):
   assetto parallelo alla strada, baricentro alla sua altezza, velocità e rotazione quelle che ha l'auto piana */
function nasce(B){ B.om=null; const h=car.h, cg=altBar(), z=car.air?car.z+cg:quota(car.x,car.y)+cg+(car.zb||0), n=car.air?[0,0,1]:normale(car.x,car.y);
  const X=norm(sub([Math.cos(h),Math.sin(h),0],mul(n,n[0]*Math.cos(h)+n[1]*Math.sin(h)))), Y=cross(n,X);
  B.p=[car.x,car.y,z]; B.q=daAssi(X,Y,n);
  const vz=car.air?car.vz:-(n[0]*car.vx+n[1]*car.vy)/n[2];
  B.v=[car.vx,car.vy,vz]; B.w=indietro(B.q,[0,0,car.r||0]); B.s=[null,null,null,null]; B.u=null; B.du=null; B.muro=null; B.F=null; B.bs=null; B.misure=misure(); B.giu=0; B.fermo=0; B.capo=false; B.rif={x:car.x,y:car.y,h:car.h,vx:car.vx,vy:car.vy,r:car.r};
  car.b3=B; car.rdOK=true; }

/* ---- il passo */
/* quanto striscia una gomma con l'ABS realistico: solo nell'istante in cui la pressione è al massimo e la ruota sta per bloccarsi. Le tracce vere dell'ABS sono leggere e a tratti,
   a volte non ci sono proprio (SAE 900106, «Skidmark Signatures of ABS-Equipped Passenger Cars»). Con absR a metà, metà di questo e metà del segno fisso di sempre */
function striscia(i,alpha,fx,Fmax,wx,inT,sc,pulsa){ const s=slittamento(i,alpha,fx,Fmax,wx,inT,sc); if(!pulsa) return s;
  const f=car.b3.absF[i], colpo=f<0.18||f>0.94?0.68:0; return s*(1-P.absR)+P.absR*Math.max(slittamento(i,alpha,0,Fmax,wx,inT,0),colpo); }
export function step3d(dt){
  const m=P.mass, a=stato.L*(1-P.wf), b=stato.L*P.wf, T=stato.T;
  /* inerzie: rollio, beccheggio, imbardata. Il beccheggio era 1,45 × massa per tutte: giusto per la Classica, ma un'auto lunga
     resiste di più a girare in avanti, come resiste di più a girare di traverso (l'imbardata cresce già con a·b). Ai Dossi la Generale, con il 35-40 %
     di inerzia in meno, si tuffava di muso fino a 48°. Ora cresce con a·b come l'imbardata, tarata perché la Classica resti a 1,45 × massa
     (0,937·a·b, cioè circa l'85 % dell'imbardata). Mai sotto 1,45 × massa: per le auto corte a·b sottostima, perché non conta gli sbalzi
     (il motore della Porchetta sta dietro l'assale posteriore e pesa sul beccheggio più di quanto dica il passo) */
  /* P.izz: masse raccolte al centro (sotto 1) o alle estremità (sopra 1). Vale per girare e per beccheggiare: il motore lontano dal centro pesa su tutte e due, sul rollio no */
  const I=[0.41*m,Math.max(1.45,0.937*a*b)*m*P.izz,m*a*b*1.1*P.izz];
  let B=car.b3;
  const urto=car.urtoJ; car.urtoJ=null;
  /* qualcuno ha spostato l'auto (ripartenza, urto tra auto, riavvolgimento)? Se è poco (un urto) si applica la differenza e il corpo tiene il suo
     rollio; se è tanto si rinasce da capo */
  if(!B||!car.rdOK||B.misure!==misure()) { B={}; nasce(B); }      // auto nuova, spostata, o con misure cambiate (garage, cursori): si riparte da capo
  else { const R=B.rif, dx=car.x-R.x, dy=car.y-R.y, dh=car.h-R.h;
    if(Math.hypot(dx,dy)>0.5||Math.abs(dh)>0.3) nasce(B);
    else { B.p[0]+=dx; B.p[1]+=dy; B.v[0]+=car.vx-R.vx; B.v[1]+=car.vy-R.vy;
      /* urto tra auto (urti.js lavora in pianta e lascia l'impulso in car.urtoJ): la spinta arriva all'altezza dei paraurti, circa 45 cm da terra, non nel baricentro.
         Se il baricentro sta più in alto, una botta di fianco fa anche rollare (e una Merenders presa di traverso può ribaltarsi); una da dietro fa beccheggiare.
         Si legge solo l'impulso dichiarato dall'urto: un cambio di velocità scritto da altri (un test, una funzione futura) non deve girare la scocca.
         Scelta di modello: con il baricentro sotto i paraurti (Catorcham, Porchetta) la coppia vale zero invece di girare al contrario */
      if(urto){ const Jb=indietro(B.q,[urto[0],urto[1],0]), d=Math.max(0,altBar()-0.45);
        B.w=add(B.w,[d*Jb[1]/I[0],-d*Jb[0]/I[1],0]); }
      if(dh) B.q=qNorm(qMul([Math.cos(dh/2),0,0,Math.sin(dh/2)],B.q));
      if(car.r!==R.r) B.w=add(B.w,indietro(B.q,[0,0,car.r-R.r])); } }
  const X=ruota(B.q,[1,0,0]), Y=ruota(B.q,[0,1,0]), Z=ruota(B.q,[0,0,1]);
  const W=m*g, cg=altBar();
  /* PIANO DI GUIDA: la strada sotto l'auto e la direzione del muso appoggiata su di lei. Gomme, sterzo e aiuti lavorano qui, come nella fisica piana */
  const n=normale(B.p[0],B.p[1]), f=norm(sub(X,mul(n,dot(X,n)))), l=cross(n,f);
  const vx=dot(B.v,f), vy=dot(B.v,l), wW=ruota(B.q,B.w), r=dot(wW,n), sp0=Math.hypot(vx,vy);

  // --- Sterzo: meno angolo massimo ad alta velocità (steerFade = m/s a cui ne resta metà), e lo sterzo non è istantaneo
  const steer=input.left-input.right;
  let target=P.sterzoLim>0&&steer?steer*sterzoPieno(steer,vx,vy):steer*0.55/(1+Math.abs(vx)/P.steerFade);
  /* Controsterzo assistito: quando l'auto scivola, le ruote davanti si girano da sole verso
     dove sta andando l'asse anteriore. Tu devi solo dosare; il gioco fa il grosso della correzione. */
  if(P.csAssist>0&&vx>3){
    const bf=Math.atan2(vy+a*r,vx), beta=Math.atan2(vy,vx), on=Math.min(1,Math.max(0,(Math.abs(beta)-0.03)/0.09));
    const aiuto=P.csAssist*on*bf, contro=steer*bf>0;
    target=Math.max(-0.6,Math.min(0.6,target+aiuto*(steer&&!contro&&P.sterzoLim>0?1-P.sterzoLim*Math.min(1,(vx-3)/5):1)));
    if(P.sterzoLim>0&&contro){ const t2=Math.abs(bf)+P.tPeak*D2R*(suTerra(0)?P.tePk:1)*OLTRE; if(Math.abs(target)>t2) target+=(Math.sign(target)*t2-target)*P.sterzoLim; }
  }
  car.delta+=Math.max(-P.steerRate*dt,Math.min(P.steerRate*dt,target-car.delta));
  const d=car.delta;

  // --- Sospensioni: un raggio per ruota lungo l'asse verticale della scocca
  const alaF=carico('F',vx,stato.aria), alaR=carico('R',vx,stato.aria), alaT=alaF+alaR, aer=alaT/W;
  const pos=[[a,T/2],[a,-T/2],[-b,T/2],[-b,-T/2]];
  const [cedF,cedR]=cedimento();
  const Fz=[0,0,0,0], cmp=[0,0,0,0], cmpS=[0,0,0,0], CP=[], tocca=[false,false,false,false], rd=[0,0,0,0];
  let Fw=[0,0,0], Tb=[0,0,0];                                  // forza totale nel mondo, coppia totale nella scocca
  const spingi=(F,pW)=>{ Fw=add(Fw,F); Tb=add(Tb,indietro(B.q,cross(sub(pW,B.p),F))); };   // una forza F (mondo) applicata nel punto pW (mondo)
  const st=[W*b/stato.L/2,W*b/stato.L/2,W*a/stato.L/2,W*a/stato.L/2];
  let bumpIn=0, bsF=0, bsR=0;
  const pre=i=>st[i]-(i<2?P.springF:P.springR)*(i<2?cedF:cedR);
  /* fine corsa in estensione: cursori estF / estR (le auto speciali hanno il loro), o se è 0 il punto dove la molla si scarica del tutto
     (una molla appoggiata non tira: oltre, la ruota pende e basta) */
  const giu=i=>{ const e=i<2?P.estF:P.estR; return e>0?e:Math.max(0.03,pre(i)/(i<2?P.springF:P.springR)); };
  const vera=P.ruoteV>0, dc=[0,0,0,0], attiva=[false,false,false,false];
  /* GARAGE: un blocco sotto una ruota (car.rialzo, in metri: lo mette solo menuauto.js). Lo sente solo la ruota, come un cordolo */
  /* AUTO CHE ROTOLA (B.capo): passata oltre il fianco, le ruote smettono di essere sospensioni finché l'auto non è di nuovo in piedi e quasi ferma di rollio.
     Prima si riattaccavano a ogni giro appena sotto i 60°, con la molla GIÀ schiacciata da nessuno: energia dal nulla, 77-223 kJ a cappottamento sul Cinghiale
     (Lorenzo, 23 dicembre 2026: «sembrava che acquisisse energia durante la rotazione»). Intanto le ruote sono quattro punti duri come la lamiera (più sotto):
     l'auto ci rotola sopra, e quando la sospensione torna la molla riparte dalla posizione da ferma, senza regali.
     Chi si inclina fino al fianco e ricade indietro non è toccato: lì la molla era schiacciata davvero */
  { const su=dot(Z,n), w=Math.hypot(B.w[0],B.w[1]);
    if(car.presa) B.capo=false; else if(su<0) B.capo=true;
    else if(B.capo&&((su>0.9&&w<1.5)||(su>0.5&&w<0.5&&len(B.v)<1))) B.capo=false; }
  const AT=[], sotto=i=>(x,y)=>suolo(x,y)+(car.rialzo?car.rialzo[i]:0);
  for(let i=0;i<4;i++){ const front=i<2, ced=front?cedF:cedR, suolo=sotto(i);
    const A=add(B.p,ruota(B.q,[pos[i][0],pos[i][1],0])); AT[i]=A;               // attacco della sospensione, all'altezza del baricentro
    if(Z[2]<0.5||B.capo){ B.s[i]=null; if(B.u) { B.u[i]=-giu(i); B.du[i]=0; } continue; }   // inclinata oltre 60°, su un fianco o capovolta: le ruote non guardano più il suolo
                                                                                 // (a 70° la gomma spingeva ancora in avanti e l'auto "camminava" di lato per secondi)
    let s=(A[2]-suolo(A[0],A[1]))/Z[2]; for(let it=0;it<2;it++){ const C=sub(A,mul(Z,s)); s=s+(C[2]-suolo(C[0],C[1]))/Z[2]; }
    const C=sub(A,mul(Z,s)); CP[i]=C;
    /* compressione del SUOLO rispetto alla posizione da ferma con il carico di serie: cg − s (positiva = il suolo è salito verso la scocca) */
    const c=cg-s; dc[i]=B.s[i]===null?0:Math.max(-4,Math.min(4,(B.s[i]-s)/dt)); B.s[i]=s; cmp[i]=c; attiva[i]=true;
  }
  /* SOSPENSIONE E GOMMA. Senza ruota vera (ruoteV spento): la molla sente il suolo direttamente, come prima.
     Con la RUOTA VERA (ruoteV, di serie): tra strada e sospensione c'è una ruota che pesa (mRuota) su una gomma che si schiaccia (kPneu).
     u = dove sta la ruota (stessa misura di c: positiva = salita verso la scocca), du = la sua velocità. La strada spinge la ruota attraverso la gomma,
     la sospensione la spinge giù e spinge su la scocca. Perché serve: sulle ondulazioni l'ammortizzatore attaccato al suolo dava colpi da 12 kN e staccava le ruote
     (gobbe dell'Originale: due ruote o meno a terra il 69 % del tempo contro il 48 % del vecchio motore piano). La ruota fa da filtro, come in un'auto vera.
     La ruota si muove in fretta (10-20 volte al secondo): dentro ogni passo si calcola quattro volte, alla scocca e alla gomma va la media */
  /* LA RUOTA CADE NELLA BUCA A SCALINO: mentre scende nel vuoto l'ammortizzatore cede dell'80 %, come la valvola che in quelli veri si apre sui colpi secchi. Senza, a 80 all'ora la ruota restava
     a mezz'aria (3 cm su 10) e usciva dalla buca prima di averne toccato il fondo: niente botta. Fuori dalle buche non cambia niente */
  const cade=[0,1,2,3].map(i=>P.bucaS>0&&attiva[i]&&inBuca(CP[i][0],CP[i][1])?1-.8*P.bucaS:1);
  const sosp=(i,u,du)=>{ const front=i<2, k=front?P.springF:P.springR, ced=front?cedF:cedR;
    /* la molla spinge e basta: scaricato il precarico resta lasca, non tira su la ruota (Lorenzo, 19 dicembre 2026: «oltre al precarico c'è il peso della ruota che tira giù») */
    let F=Math.max(0,pre(i)+k*u)+smorza(front?P.dampF:P.dampR,du,(front?P.ammEF:P.ammER)*cade[i]);
    const bs=Math.max(0,u-(inizioTampone(front?'F':'R')-ced)); if(bs>0) F+=tampone(bs,front?P.bsLF:P.bsLR,front?P.bsKF:P.bsKR)*(vera?1-P.bsIst*Math.max(0,Math.min(1,.5-du/.1)):1);
    return F; };
  const Fs=[0,0,0,0]; let botta=0, dove=0;
  if(vera){
    if(!B.u){ B.u=cmp.slice(); B.du=[0,0,0,0]; }
    const kt=P.kPneu, ct=0.1*Math.sqrt(kt*P.mRuota), h=dt/4, u=B.u, du=B.du;
    for(let i=0;i<4;i++) if(attiva[i]&&B.nuovaU&&B.nuovaU[i]){ u[i]=cmp[i]; du[i]=0; }
    B.nuovaU=null;
    for(let it=0;it<4;it++){
      const f=[0,1,2,3].map(i=>attiva[i]?sosp(i,u[i],du[i]):0);
      /* barre antirollio: tra le due RUOTE dello stesso assale, non tra i due punti di suolo */
      for(const [i,j,arb] of [[0,1,P.arbF],[2,3,P.arbR]]) if(attiva[i]&&attiva[j]){ const dF=arb*(u[i]-u[j])/(T*T); f[i]+=dF; f[j]-=dF; }
      for(let i=0;i<4;i++){ if(!attiva[i]) continue;
        const Ft=Math.max(0,st[i]+kt*(cmp[i]-u[i])+ct*(dc[i]-du[i]));
        /* gomma staccata da terra: il peso della ruota la tira giù fino al fine corsa. A terra no: quel peso è già nel carico di serie st della gomma */
        du[i]+=(Ft-f[i]-(Ft>0?0:P.mRuota*g))/P.mRuota*h; u[i]+=du[i]*h;
        /* corsa in estensione finita: la ruota resta appesa sotto la scocca (se la scocca sale ancora, la gomma si scarica e si stacca da terra) */
        const appesa=u[i]<-giu(i); if(appesa){ u[i]=-giu(i); if(du[i]<0) du[i]=0; }
        /* RUOTA APPESA AL FINE CORSA: la molla spinge ancora in giù la ruota, ma il fermo la trattiene tirando giù la scocca della stessa misura: le due forze si annullano
           e alla scocca arriva solo quello che la gomma riceve dalla strada (in aria: niente). Prima la molla spingeva su la scocca anche in volo, di più dietro:
           sul Mega Salto la Porchetta riceveva 618 Nm dal nulla e si impuntava in avanti (Lorenzo, 24 dicembre 2026) */
        if(Ft>botta){ botta=Ft; dove=i; }
        Fz[i]+=Ft/4; Fs[i]+=Math.max(0,appesa?Math.min(f[i],Ft):f[i])/4; }
    }
    for(let i=0;i<4;i++){ cmpS[i]=u[i]; tocca[i]=attiva[i]&&Fz[i]>0; }
  } else {
    for(let i=0;i<4;i++){ if(!attiva[i]) continue; const k=i<2?P.springF:P.springR;
      let F=sosp(i,cmp[i],dc[i]); const oltre=-cmp[i]-giu(i); if(oltre>0) F=Math.min(F,Math.max(0,pre(i)-k*giu(i)-P.kPneu*oltre)); Fz[i]=F; cmpS[i]=cmp[i]; }
    for(const [i,j,arb] of [[0,1,P.arbF],[2,3,P.arbR]]) if(attiva[i]&&attiva[j]){ const dF=arb*(Math.max(cmp[i],-giu(i))-Math.max(cmp[j],-giu(j)))/(T*T); Fz[i]+=dF; Fz[j]-=dF; }      /* la ruota appesa non scende oltre il fine corsa: senza, la barra spingeva su l'auto dal nulla */
    for(let i=0;i<4;i++){ tocca[i]=attiva[i]&&Fz[i]>0; Fs[i]=Math.max(0,Fz[i]); }
  }
  for(let i=0;i<4;i++){ const front=i<2, ced=front?cedF:cedR, bs=cmpS[i]-(inizioTampone(front?'F':'R')-ced);
    if(bs>0){ if(front) bsF=Math.max(bsF,bs); else bsR=Math.max(bsR,bs); if(B.bs&&!B.bs[i]) bumpIn=Math.max(bumpIn,vera?B.du[i]:dc[i]); }
    rd[i]=cmpS[i]-ced; }
  /* QUANTO SONO SU LE RUOTE: la distanza dal suolo del fondo della gomma più bassa (negativa = gomma schiacciata). La gomma sta (cg − u) sotto l'attacco, lungo l'asse
     della scocca. La usa il garage per sollevare l'auto «fino a 40 cm»: finché le ruote si allungano sotto la scocca, la scocca sale e le ruote restano giù */
  { let mn=Infinity; for(let i=0;i<4;i++){ if(!attiva[i]) continue; const uu=vera?B.u[i]:Math.max(cmp[i],-giu(i)), F=sub(AT[i],mul(Z,cg-uu)); mn=Math.min(mn,F[2]-sotto(i)(F[0],F[1])); }
    car.daTerra=Number.isFinite(mn)?mn:B.p[2]-quota(B.p[0],B.p[1]); }
  B.bs=[0,1,2,3].map(i=>cmpS[i]-((i<2?inizioTampone('F'):inizioTampone('R'))-(i<2?cedF:cedR))>0);
  for(let i=0;i<4;i++){ if(!attiva[i]||Fz[i]<=0){ Fz[i]=0; tocca[i]=false; }
    /* la sospensione spinge la scocca perpendicolare alla strada, non lungo l'asse della scocca: con l'auto inclinata in curva la parte di lato la reggono i bracci
       della sospensione, e la gomma la conta già nella sua forza laterale. Spingere lungo la scocca regalava ~5 % di forza verso l'esterno.
       Con la ruota vera la scocca sente la molla (Fs), la gomma il suo carico (Fz): in media sono uguali */
    Fz[i]=Math.min(Fz[i],4*W); if(attiva[i]&&Fs[i]>0){ const A=add(B.p,ruota(B.q,[pos[i][0],pos[i][1],0])); spingi(mul(n,Math.min(Fs[i],4*W)),A); } }
  /* COLPO SULLO SCALINO DI UNA BUCA: la gomma porta di colpo più del doppio del suo peso. Suono «toc» e scossa del controller (audio.js) */
  if(botta>2.2*st[dove]&&CP[dove]&&P.bucaS>0&&inBuca(CP[dove][0],CP[dove][1])){ EV.crepa=Math.max(EV.crepa,botta/st[dove]-1.5); EV.buca=Math.max(EV.buca,botta/st[dove]-1.5); }
  B.F=Fz.slice();
  const nessuna=!tocca.some(x=>x);
  /* ali: spingono la scocca sugli assali, verso il basso della scocca */
  if(alaF) spingi(mul(Z,-alaF),add(B.p,ruota(B.q,[a,0,0]))); if(alaR) spingi(mul(Z,-alaR),add(B.p,ruota(B.q,[-b,0,0])));

  // --- Forze longitudinali richieste. drive = spinta del motore (motore.js), negativa = freno motore; a freno premuto da fermi si va in retromarcia, al massimo ~18 km/h
  const split=P.drive==='fwd'?[1,0]:P.drive==='rwd'?[0,1]:[P.awdF,1-P.awdF], sc=tras.sc;
  const scappa=split[0]*(sc[0]+sc[1])/2+split[1]*(sc[2]+sc[3])/2;
  /* PARTENZA COI GIRI SCELTI DA TE (motore.js): da fermo, freno e gas insieme = frizione premuta. Finché tieni il freno puoi anche mollare il gas e ridarlo: resta premuta.
     Si preme oltre il 30 % di freno e si rilascia sotto il 10: con una soglia sola bastava il grilletto che trema per ripremerla a metà partenza.
     Solo per chi guida: gli avversari e i loro piloti partono con la frizione automatica di sempre */
  const mio=input===TUA.input&&!TUA.testa, tiene=mio&&P.parte>0&&input.brake>(tras.sta===1?.1:.3)&&!nessuna&&Math.hypot(vx,vy)<.5&&(tras.sta===1||input.gas>.05);
  if(tiene) B.retro=2;                                                                  // e il freno tiene ferma l'auto: niente retromarcia mentre sgasi
  let drive=trasmissione(vx,input.gas,input.brake,dt,nessuna,stato.staccata,scappa,P.camMan>0&&mio,stato.simT,tiene);
  let brake=input.brake;
  /* IL PEDALE DEL FRENO FA DUE MESTIERI: frena, e da fermi mette la retromarcia. Fino al 24 dicembre 2026 bastava che l'auto non avanzasse (vx < 1) per togliere i freni:
     dopo un testacoda, all'indietro a 60 km/h, il pedale a fondo non faceva niente (Guido, voce 86), e anche di traverso a 80 all'ora l'auto passava per «quasi ferma».
     Ora conta la velocità vera, in qualunque direzione. B.retro ricorda cosa sta facendo il pedale finché non lo lasci (o dai gas):
     1 = retromarcia: si entra fino a 20 km/h, spinge fino a 18 come prima; in discesa oltre i 20 i freni la trattengono, invece di lasciarla scappare
     2 = si scivolava all'indietro più forte di così: frena fino a fermarsi e poi tiene ferma l'auto. Per la retromarcia si lascia il pedale e si ripreme */
  if(!(input.brake>0)||input.gas>0){ if(B.retro) B.retro=0; }
  else if(B.retro!==2&&vx<-1&&sp0>(B.retro?8:5.5)) B.retro=2;      // in retromarcia ci vuole una botta (8 m/s) per cambiare mestiere
  else if(!B.retro&&vx<1&&sp0<=5.5) B.retro=1;
  if(B.retro===1&&vx<1){ drive=vx>-5?-input.brake*W*0.35:0; brake=input.brake*Math.max(0,Math.min(1,-vx-5.5)); }
  /* --- Controllo stabilità (ESC)
     Rotazione "giusta" = quella che chiede lo sterzo (modello a bicicletta), limitata da quanto grip c'è.
     Se l'auto gira più del dovuto (sovrasterzo) frena la ruota anteriore esterna;
     se gira meno (sottosterzo) frena la posteriore interna. E intanto toglie gas. */
  let escW=-1, escF=0;
  if(P.esc>0&&vx>4){
    const muAvg=(P.muF+P.muR)/2*fondo()*P.tGrip, rMax=0.9*muAvg*g*(1+aer)/vx;
    const rRef=Math.max(-rMax,Math.min(rMax,vx*d/(stato.L*(1+0.0012*vx*vx)))), beta=Math.atan2(vy,vx);
    const err=r-rRef-1.5*beta, thr=0.04+0.3*(1-P.esc);
    if(Math.abs(err)>thr){
      const over=(Math.abs(r)>Math.abs(rRef)&&Math.sign(r)===Math.sign(err))||(Math.abs(beta)>0.05&&beta*r<0);
      escW=over?(err>0?1:0):(err>0?3:2);
      /* ai livelli bassi il retro può uscire fino a un certo angolo (parametri.js): fino lì l'ESP guarda e basta, poi entra in pochi gradi. Senza, già al 10% tagliava il
         gas appena l'auto si metteva di traverso e il drift moriva. Se invece è il muso a scappare interviene come sempre */
      const concesso=traversoESC(P.esc)*D2R, entra=over&&concesso>0?Math.max(0,Math.min(1,(Math.abs(beta)-concesso)/(0.12*(1-P.esc/ESC_PIENO)))):1;
      escF=Math.min(W*0.45,(Math.abs(err)-thr)*W*2*P.esc)*entra;
      if(drive*vx>0) drive*=1-Math.min(1,(Math.abs(err)-thr)*10*P.esc)*entra;
      if(!entra) escW=-1; } }
  const brk=brake*W*P.brkP, bdir=-Math.max(-1,Math.min(1,vx*2));
  const FxReq=[(drive*split[0]+brk*P.bias*bdir)/2,(drive*split[0]+brk*P.bias*bdir)/2,(drive*split[1]+brk*(1-P.bias)*bdir)/2,(drive*split[1]+brk*(1-P.bias)*bdir)/2];
  const mot=drive*vx<0?drive:0, pedale=FxReq.map((f,i)=>f-mot*split[i>1?1:0]/2);
  if(escW>=0) FxReq[escW]-=escF;
  let tcOn=false, absOn=false;

  // --- Gomme: grip massimo che cresce col carico ma MENO che in proporzione (loadSens). La velocità di ogni ruota viene dal corpo rigido nel punto in cui tocca
  const Fz0=W/4, out=[];
  const phiL=Math.asin(Math.max(-1,Math.min(1,dot(Y,n)))), thL=-Math.asin(Math.max(-1,Math.min(1,dot(X,n))));   // rollio e beccheggio rispetto alla strada
  const pende=[0,1,2,3].map(i=>{ const front=i<2, sx=i%2?-1:1, compr=cmp[i]-(front?cedF:cedR);
    const dentro=-(front?P.camF:P.camR)*D2R+(front?P.recF:P.recR)*Math.max(-0.15,Math.min(0.25,compr))/(T/2);
    return Math.max(-0.2,Math.min(0.2,phiL+sx*dentro)); });
  const vP=[];
  for(let i=0;i<4;i++){ const front=i<2;
    const C=CP[i]||add(B.p,ruota(B.q,[pos[i][0],pos[i][1],-cg]));
    const terr=terrainAt(C[0],C[1]), TR=TERR[terr], inT=terr===TERRA;
    const mu=(front?P.muF:P.muR)*P.tGrip*fondo()*(inT?P.teMu:terr===GHIACCIO?gripGelo():TR.mu);
    const Fdritta=Math.max(0,mu*Fz[i]*Math.max(0.3,1-P.loadSens*(Fz[i]/Fz0-1)));
    const dw=(front?angoloRuota(d,pos[i][1]):0)+(i%2?1:-1)*(front?P.convF:P.convR)*D2R, cw=Math.cos(dw), sw=Math.sin(dw);
    const vC=add(B.v,cross(wW,sub(C,B.p))); vP[i]=vC;
    const px=dot(vC,f), py=dot(vC,l);
    const wx=px*cw+py*sw, wy=-px*sw+py*cw;
    const alpha=Math.atan2(wy,Math.max(Math.abs(wx),1.5))+P.camS*SPINTA_CAMBER*pende[i]*Math.min(1,Math.abs(wx)/3);
    /* la curva grip-camber (parametri.js) è una parabola tarata sui camber normali, fino a circa 6°. Con la scocca che rolla di 15-20° (succede solo qui, mentre l'auto si ribalta)
       la parabola toglierebbe il 60 % di grip: la gomma la vede al massimo a 6°. Nella guida normale il camber resta sotto i 3° e non cambia niente */
    const presa=gripCamber(Math.max(-6,Math.min(6,pende[i]/D2R)),tyre(alpha,inT)), Fmax=Fdritta*presa;
    const R=ruote[i]; R.terr=terr; R.TR=TR; R.inT=inT; R.Fmax=Fmax; R.cw=cw; R.sw=sw; R.px=px; R.py=py; R.wx=wx; R.wy=wy; R.alpha=alpha; R.presa=presa; R.C=C;
  }
  const libere=pattinata(drive,split,FxReq,dt);
  if(libere.tc) tcOn=true;
  /* REAZIONE DELLE RUOTE IN VOLO. Una ruota che gira è un volano (jRuo): per farla accelerare o frenare serve una coppia, e la stessa coppia, rovesciata, la prende la scocca.
     In aria è l'unica cosa che cambia l'assetto: gas → le ruote motrici accelerano → il muso sale; freno → le ruote si fermano → il muso scende. I piloti di rally la usano sui salti.
     Rotolando in avanti la ruota gira attorno all'asse y della scocca (sinistra), verso +y: la scocca riceve −jRuo·(variazione di velocità di rotazione). A terra non si aggiunge:
     lì le forze delle gomme sono cento volte più grandi e la guida resta quella misurata contro la Gomma combinata */
  { const Rr=P.rRuota, sc=tras.sc, mot=i=>split[i>1?1:0]>0, strada=vx/Rr;
    /* velocità di rotazione di ogni ruota (rad/s). A terra la decidono gomma e motore. In volo la tiene il motore 3D, senza toccare la trasmissione:
       freno a pedale (con l'ABS non scende sotto il 70 % della velocità di strada, come la centralina che rilascia) e freno a mano (ferma le posteriori)
       la rallentano; col gas le motrici seguono il motore; le altre girano libere. All'atterraggio la gomma riparte da com'era: niente ruote bloccate dal volo */
    const om=[0,1,2,3].map(i=>{
      if(!nessuna||!B.om) return mot(i)?(vx+sc[i])/Rr:strada;
      const mano=i>1&&input.hand, Tf=mano?1e9:brake*W*P.brkP*(i<2?P.bias:1-P.bias)/2*Rr;
      let o=B.om[i];
      if(Tf>0){ o-=Math.sign(o)*Math.min(Math.abs(o),Tf/P.jRuo*dt); if(P.abs&&!mano&&strada>0) o=Math.max(o,Math.min(B.om[i],0.7*strada)); }
      else if(mot(i)&&drive) o=(vx+sc[i])/Rr;
      return o; });
    if(nessuna&&B.om){ let dw=0; for(let i=0;i<4;i++) dw+=om[i]-B.om[i]; Tb=add(Tb,[0,-P.jRuo*dw/dt,0]); }
    B.om=om; }
  let Fx=0, Fy=0, Mz=0; const pulsa=[0,0,0,0];
  for(let i=0;i<4;i++){
    const front=i<2, {terr,TR,inT,Fmax,cw,sw,px,py,wx,wy,alpha,C}=ruote[i], pat=libere.on[i];
    let fx=FxReq[i];
    if(!front&&input.hand) fx=-Math.sign(wx)*Fmax*P.handG;
    if(P.tc>0&&fx*wx>0&&!(!front&&input.hand)){ /* il controllo trazione non toglie spinta per principio: al limite ci pensa il pattinamento concesso (concessoTC) */
      const curva=P.tcCurva*P.tc; let lim=Fmax;
      /* PRIORITÀ ALLA CURVA: la gomma ha un grip solo, da dividere tra spinta e tenuta di lato (cerchio d'attrito: spinta² + laterale² ≤ grip²).
         Senza, a gas aperto la spinta se ne prende fino all'82% e di lato ne resta poco più di metà: il retro parte. Con, prima la curva e al motore quello che avanza */
      if(curva>0){ const lat=Math.min(0.97,Math.abs(tyre(alpha,inT))); lim=Math.min(lim,Fmax*(1-curva+curva*Math.sqrt(1-lat*lat))); }
      if(Math.abs(fx)>lim){ if(!pat||P.tc>=1) tcOn=true; fx=Math.sign(fx)*lim; } }
    /* ABS: in frenata la ruota non si blocca e resta margine per curvare. 1 = classico (frena fino a absL del grip); 2 = con priorità alla curva: prima la forza laterale che serve,
       poi frena con il grip che avanza (cerchio d'attrito: laterale² + frenata² ≤ grip²) */
    if(P.abs&&!(!front&&input.hand)&&fx*wx<0){
      let lim=P.absL*Fmax;
      if(P.abs===2){ const lat=Math.min(0.9,Math.abs(tyre(alpha,inT))); lim=Fmax*Math.min(0.92,Math.sqrt(Math.max(0,1-lat*lat))); }
      const lavora=input.brake>0&&Math.abs(pedale[i])>lim&&Fmax>1&&sp0>1.5; if(lavora) absOn=true;
      /* ABS REALISTICO (absR): invece di tenere la frenata ferma al limite, la centralina lascia salire la pressione finché la ruota sta per bloccarsi, molla di colpo e riprende,
         absPul volte al secondo. Media di un giro 0,82 contro lo 0,85 fisso. Ogni ruota ha il suo ritmo, un filo diverso: quattro canali indipendenti */
      if(lavora&&P.absR>0){ const F=B.absF||(B.absF=[0,0,0,0]); F[i]=(F[i]+P.absPul*[1,1.05,0.96,1.02][i]*dt)%1; pulsa[i]=1;
        const onda=F[i]<0.25?1-0.36*F[i]/0.25:0.64+0.36*(F[i]-0.25)/0.75; lim=Math.min(Fmax,lim*(1+P.absR*(onda/0.85-1))); }
      else if(B.absF) B.absF[i]=0;
      fx=Math.max(-lim,Math.min(lim,fx)); }
    const tiene=Fmax*(inT?P.teSl:P.lockG), frena=input.brake>0&&pedale[i]*wx<0&&!P.abs&&!(!front&&input.hand)&&sp0>0.5;
    const ferma=frena&&Math.abs(pedale[i])>(bloccata[i]>0.5?tiene:Fmax);
    bloccata[i]=Math.max(0,Math.min(1,bloccata[i]+(ferma?dt:-dt)/P.lockT));
    if(P.combX>0&&!pat&&!(!front&&input.hand)){ const cap=tetto(i,fx); if(Math.abs(fx)>cap) fx=Math.sign(fx)*cap; }
    const spin=pat||Math.abs(fx)>Fmax;
    fx=Math.max(-Fmax,Math.min(Fmax,fx));
    const room=Fmax>0?Math.sqrt(Math.max(0,1-(fx/Fmax)**2)):0;
    let fy=-Fmax*tyre(alpha,inT)*room;
    if(pat){ fx=libere.fx[i]; fy=libere.fy[i]; }
    /* ruota ferma che striscia: la forza è sempre contro il verso in cui la gomma si sposta, comunque sia girato lo sterzo.
       Davanti bloccate = l'auto tira dritto; dietro bloccate = il retro non ha più tenuta di lato e parte in testacoda */
    if(bloccata[i]>0){ const bb=bloccata[i], v=Math.max(0.5,Math.hypot(wx,wy)); fx+=bb*(-tiene*wx/v-fx); fy+=bb*(-tiene*wy/v-fy); }
    const gr=tocca[i]?1:0, cx=fx*cw-fy*sw-gr*TR.roll*px, cy=fx*sw+fy*cw-gr*TR.roll*0.5*py;
    if(tocca[i]) spingi(add(mul(f,cx),mul(l,cy)),C);                 // la gomma spinge dove tocca terra: da qui nascono rollio e beccheggio
    Fx+=cx; Fy+=cy; Mz+=pos[i][0]*cy-pos[i][1]*cx;
    /* cordolo: niente colpi casuali (li dava il vecchio motore piano), qui il cordolo ha la sua altezza (suolo, più sopra) */
    const x=Math.hypot(Math.abs(alpha)/(Math.max(1,P.tPeak)*D2R*(inT?P.tePk:1)),Fmax>1?pat?1+Math.abs(sc[i])/5:FxReq[i]*fx>0?Math.min(Math.abs(FxReq[i]),Math.abs(fx))/Fmax:0:0);
    const uso=Fmax>1?Math.hypot(fx,fy)/Fmax:0;
    /* CALORE: kilowatt bruciati dalla gomma che striscia = forza × velocità con cui scivola sull'asfalto. Decide quanto fumo esce.
       bloccata: scivola alla velocità dell'auto · di traverso: la parte di velocità laterale OLTRE l'angolo di picco · pattina: quanto il battistrada corre più
       dell'asfalto. Fino al picco la gomma in curva si torce ma l'impronta resta appoggiata: lavora, si scalda, non fuma. Contarla intera faceva
       fumare la parabolica a 250 km/h con l'auto che teneva (105 kW). Con l'ABS o il controllo trazione la ruota quasi non scivola: niente fumo, come nella realtà */
    const bl=!front&&input.hand?1:bloccata[i], tutta=Math.max(bl,pat?Math.min(1,Math.abs(sc[i])/2):0), picco=Math.max(1,P.tPeak)*D2R*(inT?P.tePk:1),
      oltre=Math.max(0,Math.abs(wy)-Math.abs(wx)*Math.tan(picco)), scivola=Math.hypot(bl?wx*bl:sc[i],oltre+(Math.abs(wy)-oltre)*tutta);
    out.push({camber:(i%2?1:-1)*pende[i]/D2R,presa:ruote[i].presa,kW:Math.hypot(fx,fy)*scivola/1000,blocco:Fmax>1?(!front&&input.hand?1:Math.max(bloccata[i],trascinata(i,sc[i],wx))):0,limite:Fmax>1?(x<=1?uso:x):0,sc:sc[i],gira:(wx+sc[i])*(1-bl),slit:striscia(i,alpha,FxReq[i],Fmax,wx,inT,sc[i],pulsa[i])*Math.min(1,(sp0+Math.abs(sc[i]))/3),pulsa:pulsa[i],Fz:Fz[i],alpha,use:uso,cx,cy,spin,terr});
    GOMME[i].fx=fx; GOMME[i].fy=fy; GOMME[i].Fmax=Fmax;
  }
  /* resistenze: rotolamento e aria, applicate a terra sotto il baricentro. Il motore piano sposta il peso avanti-indietro solo quando l'auto accelera davvero:
     a velocità costante la spinta delle ruote (a terra) e la resistenza si annullano senza beccheggio. Applicandole nel baricentro, la spinta a terra
     alzava il muso e spostava ~2 % di peso dietro: l'auto sottosterzava e perdeva il 3 % di tenuta (misurato, 19 dicembre). L'aria che spinge in alto
     sulla carrozzeria esiste, ma è un'altra cosa: se servirà sarà un cursore. In volo invece nel baricentro: lì nessuna ruota spinge, e l'aria applicata
     40 cm sotto faceva girare l'auto in avanti (ai Dossi la Catorcham atterrava di muso) */
  { const rx=resistenza(vx,sp0,stato.aria,!nessuna), ry=resistenza(vy,sp0,stato.aria,false); spingi(add(mul(f,-rx),mul(l,-ry)),tocca.some(x=>x)?add(B.p,mul(n,-cg)):B.p); Fx-=rx; Fy-=ry; }

  /* AIUTI CHE AGISCONO SULLA ROTAZIONE, come coppia attorno alla verticale della strada. Rete anti-testacoda: oltre spinAngle gradi di traverso frena la rotazione che lo aumenta */
  let Mz2=0; const Izz=I[2], vxF=vx, vyF=vy;
  const FxT=Fx, FyT=Fy;      // forze delle gomme nel piano di guida (servono al retro progressivo)
  if(P.spinGuard>0&&sp0>3&&!nessuna){ const beta=Math.atan2(vyF,Math.abs(vxF)), ex=Math.abs(beta)-P.spinAngle*D2R; if(ex>0&&beta*r<0) Mz2+=-P.spinGuard*Math.min(1,ex*3)*Izz*5*r; }
  /* FRENO ALLA SBANDATA. Oltre il picco la gomma dietro non tira di più se l'auto si mette ancora più di traverso: niente la riporta indietro, e il retro scappa finché non interviene la rete, a 32°.
     Qui una coppia si oppone alla rotazione che AUMENTA il traverso, e solo a quella: parte dal picco della gomma ed è piena 5° dopo. Non raddrizza l'auto da sola e non toglie gas.
     Per fare drift va a zero. Sulla terra il picco è più lontano, e parte più tardi */
  if(P.frenoSb>0&&sp0>5&&!nessuna){ const beta=Math.atan2(vyF,Math.abs(vxF)), ex=Math.abs(beta)-P.tPeak*D2R*(suTerra(2)?P.tePk:1); if(ex>0&&beta*r<0) Mz2+=-P.frenoSb*Math.min(1,ex*12)*Izz*5*r; }
  /* RETRO PROGRESSIVO. Quello che non si riesce a riprendere non è il traverso grande: è il traverso che arriva, o che torna indietro, di scatto.
     P.sbVel è quanti gradi al secondo può cambiare il traverso senza che nessuno intervenga; il di più viene smorzato da una coppia, in andata e al rientro (il colpo di frusta).
     Non c'è un limite di angolo: gas, freno e peso fanno girare l'auto quanto vuoi, solo con più gradualità. Lo sterzo non viene toccato. 100 = libera, come prima.
     Il traverso cambia perché la direzione di marcia curva (forza di lato / velocità) e perché il muso ruota (r): la differenza è la sua velocità.
     Entra graduale tra 30 e 50 km/h: più piano, girando stretto, il traverso cambia in fretta anche senza sbandare, e smorzarlo spingerebbe il muso dentro la curva */
  if(P.sbVel<100&&sp0>8.3&&!nessuna){ const bd=(vxF*FyT-vyF*FxT)/(m*sp0*sp0)-r, ex=Math.abs(bd)-P.sbVel*D2R; if(ex>0) Mz2+=Math.sign(bd)*Math.min(1.5,ex)*SMORZA*Izz*Math.min(1,(sp0-8.3)/5.6); }
  if(Mz2) Tb=add(Tb,indietro(B.q,mul(n,Mz2)));

  /* CARROZZERIA: 14 punti della scatola. Se uno entra nel suolo, il suolo lo respinge (molla e smorzatore molto duri) e lo frena (lamiera che striscia).
     Se entra in una barriera, la barriera lo respinge verso la pista. È qui che nascono il pianale che gratta, l'auto che si appoggia sul fianco o sul tetto,
     e gli urti contro le barriere con la loro rotazione vera */
  let flMax=0; EV.floorP=null; EV.muroP=null;
  let fl=0, flF=0, flR=0, hitWall=false, colpo=0, tettoGiu=0;
  const pts=scatola(a,b), dentro=[], nS=pts.length;
  const assorbe=B.capo||dot(Z,n)<0.7?P.lamAs:1;                      // la lamiera che si piega mangia il colpo (al massimo 12 volte il peso per punto, sennò era un muro: 58 g in un passo); a ruote in terra il pianale resta quello di sempre
  const tocchi=B.capo?[...pts,...pos.map(q=>[q[0],q[1],-cg])]:pts;   // rotolando toccano anche le ruote, ferme al loro posto
  /* LA LAMIERA PIEGATA NON TORNA INDIETRO. Dopo una botta forte la scocca restituisce solo una parte della spinta, perché l'energia è andata a piegare il metallo. Prima, con l'auto quasi
     dritta, la rendeva quasi tutta. Insieme alla «sicurezza» più sotto era il motivo per cui la Porchetta atterrata di muso sul Mega Salto a oltre 220 km/h rimbalzava sulla coda a 25 km/h in su e si rovesciava all'indietro (Guido, 24 dicembre 2026).
     Conta la botta più forte da quando quel punto tocca: sotto i 3 m/s (strisciate, dossi) non cambia niente, dai 7 in su è tutta. A lamAs 1 rimbalza come prima.
     Di serie (4) si tiene il 60 %: col 90 % non aveva più la forza di tirarsi fuori e il muso arava nell'asfalto per un secondo (Guido) */
  const mangia=Math.min(0.95,(P.lamAs-1)*0.2), bot=B.bot||(B.bot=[]);
  for(let k=0;k<tocchi.length;k++){ const q=tocchi[k], pW=add(B.p,ruota(B.q,q)), vW=add(B.v,cross(wW,sub(pW,B.p)));
    const h=quota(pW[0],pW[1]), pen=h-pW[2];
    if(pen>0){ const nn=normale(pW[0],pW[1]), vn=dot(vW,nn), pk=bot[k]=Math.max(bot[k]||0,-vn), resa=1-mangia*Math.max(0,Math.min(1,(pk-3)/4))*Math.max(0,Math.min(1,0.5+vn/0.4)), Fn=Math.max(0,KS*Math.min(pen,0.3)*resa+CS*(-vn)+Math.min(12*W,CS*(assorbe-1)*Math.max(0,-vn)));
      if(Fn>0){ const vt=sub(vW,mul(nn,vn)), vtl=len(vt), Ft=vtl>0.05?mul(vt,-P.lamMu*Fn/Math.max(vtl,0.5)):[0,0,0];
        spingi(add(mul(nn,Fn),Ft),pW); if(Fn>flMax){ flMax=Fn; EV.floorP=[pW[0],pW[1]]; } if(k<nS) fl+=Fn; if(k===8) flF=Fn; if(k===9) flR=Fn; if(q[2]>0) tettoGiu+=Fn; if(-vn>colpo) colpo=-vn; } }
    else bot[k]=0;
  }
  /* BARRIERA: la carrozzeria la tocca con 6 colonne verticali (4 spigoli e metà fiancata), dal pianale al tetto. La barriera di gomme è alta P.muroH (cursore):
     la forza si applica a metà della parte di colonna che le sta di fronte, cioè a circa 50 cm da terra. Con le forze applicate solo agli spigoli bassi
     l'auto presa di fianco "inciampava" e si capovolgeva anche a 45 km/h; così si ribalta solo chi ha il baricentro ben più alto del centro della barriera */
  if(stato.mode==='pista'){ if(!B.muro) B.muro=[null,null,null,null,null,null];
    const col=[[pts[0][0],pts[0][1]],[pts[2][0],pts[2][1]],[pts[4][0],pts[4][1]],[pts[6][0],pts[6][1]],[pts[10][0],pts[10][1]],[pts[11][0],pts[11][1]]];
    for(let k=0;k<6;k++){ const zB=k<4?pts[2*k][2]:(pts[0][2]+pts[4][2])/2, zT=k<4?pts[2*k+1][2]:(pts[1][2]+pts[5][2])/2, pB=add(B.p,ruota(B.q,[col[k][0],col[k][1],zB])), pT=add(B.p,ruota(B.q,[col[k][0],col[k][1],zT]));
      const hB=quota(pB[0],pB[1]), basso=Math.min(pB[2],pT[2])-hB, alto=Math.min(Math.max(pB[2],pT[2])-hB,P.muroH);
      if(alto<=Math.max(0,basso)){ B.muro[k]=null; continue; }
      const zc=(Math.max(0,basso)+alto)/2, t=Math.max(0,Math.min(1,(zc-(pB[2]-hB))/((pT[2]-pB[2])||1e-6))), pW=add(pB,mul(sub(pT,pB),t));
      if(terrainAt(pW[0],pW[1])!==WALL){ B.muro[k]=null; continue; }
      /* direzione verso la pista: dalla linea centrale più vicina. Profondità: quanto il punto è andato oltre il bordo della barriera, misurato di lato rispetto
         alla linea centrale. Il bordo si fissa nel passo in cui il punto entra (la mappa della pista ha quadretti di decine di centimetri: misurarla a ogni passo
         dava una forza a scalini, e un urto da 170 g in un passo) */
      const [ix]=nearestIdx(pW[0],pW[1],stato.trackIdx,60); let nx=CL[ix][0]-pW[0], ny=CL[ix][1]-pW[1]; const tx=TAN[ix][0], ty=TAN[ix][1], along=nx*tx+ny*ty; nx-=along*tx; ny-=along*ty;
      const lat=Math.hypot(nx,ny)||1; nx/=lat; ny/=lat;
      if(B.muro[k]===null) B.muro[k]=lat;
      EV.muroP=[pW[0],pW[1]]; dentro.push([k,pW,add(B.v,cross(wW,sub(pW,B.p))),nx,ny,Math.max(0,lat-B.muro[k])]); } }
  /* BARRIERA DI GOMME come una molla con smorzatore per tutta l'auto: la durezza è scelta perché l'urto duri P.muroT secondi (cursore), qualunque sia la massa.
     Più punti dentro si dividono la stessa molla. Smorzamento al 30 % del critico: l'auto rimbalza indietro a circa un terzo della velocità con cui entra,
     come una barriera vera. Esempio: Classica a 50 km/h di fronte, urto di 0,18 s → picco ~25 g */
  let colpoG=0;      // la botta contro le GOMME della barriera: un evento suo (EV.muro). Prima passava per EV.hit, la lamiera sull'asfalto: suonava di ferro e faceva scintille (Lorenzo, 24 dicembre 2026)
  if(dentro.length){ const om=Math.PI/Math.max(0.03,P.muroT), Km=m*om*om/2, Cm=2*0.3*m*om/2;      /* metà per punto, sempre: dividendo per i punti dentro, quando ne entrava un secondo il primo mollava di colpo */
    for(const [k,pW,vW,nx,ny,dep] of dentro){ const vn=vW[0]*nx+vW[1]*ny, Fn=Math.max(0,Km*dep-Cm*vn);
      if(Fn>0){ const vt=[vW[0]-vn*nx,vW[1]-vn*ny,vW[2]], vtl=len(vt), Ft=vtl>0.05?mul(vt,-P.muroMu*Fn/Math.max(vtl,0.5)):[0,0,0];
        spingi(add([nx*Fn,ny*Fn,0],Ft),pW); hitWall=true; if(-vn>colpoG) colpoG=-vn; } } }

  /* GARAGE: L'AUTO TENUTA (car.presa, la mette solo menuauto.js; in pista non c'è mai).
     · «gancio»: un punto della scocca (pr.b, misurato dal baricentro) è appeso a un punto fermo (pr.W) con un cavo molto duro: si allunga 1 cm sotto il peso dell'auto.
       Il resto lo fa la gravità: l'auto ruota finché il baricentro sta sotto il gancio, ed è un pendolo vero (inerzia, oscillazione, tutte e tre le rotazioni).
       Un freno sulla rotazione (30 % del critico, come un cavo che assorbe) la calma in un paio di oscillazioni.
       Il gancio sale (o scende) a pr.v m/s finché la ruota più bassa è a pr.h da terra.
     · «dritta»: quattro bracci tengono la scocca ferma nell'assetto che aveva quando l'hanno presa; sale o scende a pr.v m/s finché la ruota più bassa è a pr.h.
       Le ruote intanto pendono sotto da sole: le spinge giù la molla (e il suo precarico) fino al fine corsa in estensione */
  const pr=car.presa, zPrima=B.p[2];
  if(pr&&pr.tipo==='gancio'){ const pW=add(B.p,ruota(B.q,pr.b)); if(!pr.W) pr.W=pW.slice();
    pr.W[2]+=Math.max(-pr.v*dt,Math.min(pr.v*dt,pr.h-car.daTerra));
    const K=W/0.01, C=1.4*Math.sqrt(K*m), vP=add(B.v,cross(wW,sub(pW,B.p)));
    spingi(add(mul(sub(pW,pr.W),-K),mul(vP,-C)),pW);
    const r=len(pr.b)||0.3, Ie=I[1]+m*r*r, cR=2*0.3*Ie*Math.sqrt(W*r/Ie); Tb=add(Tb,mul(B.w,-cR)); }

  // --- Gravità e integrazione (Eulero semi-implicito)
  Fw=add(Fw,[0,0,-W]);
  const acc=mul(Fw,1/m), aG=add(acc,[0,0,g]);                  // aG = quello che sente un accelerometro (senza la gravità)
  const ax=dot(aG,f), ay=dot(aG,l);
  B.v=add(B.v,mul(acc,dt));
  const Iw=[I[0]*B.w[0],I[1]*B.w[1],I[2]*B.w[2]], gir=cross(B.w,Iw);
  B.w=[B.w[0]+(Tb[0]-gir[0])/I[0]*dt, B.w[1]+(Tb[1]-gir[1])/I[1]*dt, B.w[2]+(Tb[2]-gir[2])/I[2]*dt];
  B.p=add(B.p,mul(B.v,dt));
  B.q=qNorm(qMul(B.q,[1,B.w[0]*dt/2,B.w[1]*dt/2,B.w[2]*dt/2]));
  if(pr&&pr.tipo==='dritta'){ if(!pr.q){ pr.q=B.q.slice(); pr.x=B.p[0]; pr.y=B.p[1]; }
    const dz=Math.max(-pr.v*dt,Math.min(pr.v*dt,pr.h-car.daTerra)); B.p=[pr.x,pr.y,zPrima+dz]; B.v=[0,0,dz/dt]; B.w=[0,0,0]; B.q=pr.q.slice(); }
  /* da ferma e senza comandi: ferma davvero, solo se poggia sulle ruote */
  const spN=Math.hypot(dot(B.v,f),dot(B.v,l));
  if(spN<0.08&&!input.gas&&!input.brake&&tocca.filter(x=>x).length>=3){ const vn=dot(B.v,n); B.v=mul(n,vn); const wn=dot(ruota(B.q,B.w),n); B.w=add(B.w,indietro(B.q,mul(n,-wn*0.1))); }
  /* sicurezza: se il baricentro finisce sotto il suolo (passo enorme, urto violentissimo) lo si riporta su. Solo se ci finisce DAVVERO (15 cm sotto): prima scattava già a 15 cm sopra, cioè in ogni
     atterraggio di pancia molto forte. Fermava la caduta di colpo ma non la rotazione, e la coda che girava ancora a 600 °/s picchiava e lanciava l'auto in su (24 dicembre 2026) */
  { const h=quota(B.p[0],B.p[1]); if(B.p[2]<h-0.15){ B.p[2]=h-0.15; if(B.v[2]<0) B.v[2]=0; } }

  // --- RIBALTATA: su un fianco o sul tetto. Dopo F3.ribaltaT secondi quasi ferma, il gioco la rimette sulle ruote dov'è
  const Zn=ruota(B.q,[0,0,1]);
  B.giu=Zn[2]<0.35?(B.giu||0)+dt:0;
  if(B.giu>0){ const lenta=len(B.v)<2.5; B.fermo=lenta?(B.fermo||0)+dt:0; if(B.fermo>F3.ribaltaT){ rimettiInPiedi(B); } }
  if(Zn[2]<0.35&&!B.segnata){ B.segnata=true; B.ribaltamenti=(B.ribaltamenti||0)+1; if(!stato.altra) stato.ribaltata=stato.simT; }
  if(Zn[2]>0.8) B.segnata=false;

  // --- Riscrivo l'auto "piana" per il resto del gioco
  const X2=ruota(B.q,[1,0,0]), Y2=ruota(B.q,[0,1,0]), n2=normale(B.p[0],B.p[1]), h2raw=Math.atan2(X2[1],X2[0]);
  /* auto in piedi sul muso o sulla coda: l'asse avanti è quasi verticale e la sua direzione in pianta non vuol dire più niente (cambia di 180° per un millimetro).
     Lì il muso si sfuma verso quello di prima, così la telecamera che segue l'auto non gira su sé stessa */
  const orizz=Math.hypot(X2[0],X2[1]), quanto=Math.max(0,Math.min(1,(orizz-0.15)/0.25));
  const h2=car.h+quanto*Math.atan2(Math.sin(h2raw-car.h),Math.cos(h2raw-car.h));
  const prevH=car.h; car.x=B.p[0]; car.y=B.p[1]; car.h=prevH+Math.atan2(Math.sin(h2-prevH),Math.cos(h2-prevH));      // h continua senza salti di 2π
  car.vx=B.v[0]; car.vy=B.v[1]; car.r=dot(ruota(B.q,B.w),n2);
  /* rollio con atan2: oltre 90° (auto che passa il fianco) l'arcoseno tornava indietro e l'HUD scriveva 83° per un'auto a 96° */
  car.phi=Math.atan2(dot(Y2,n2),dot(ruota(B.q,[0,0,1]),n2)); car.th=-Math.asin(Math.max(-1,Math.min(1,dot(X2,n2))));
  car.dphi=B.w[0]; car.dth=B.w[1];
  const hG=quota(B.p[0],B.p[1]);
  const eraInAria=!!car.air, vzPrima=car.vz||0;
  car.air=nessuna&&fl===0&&B.p[2]-hG>cg+0.25; car.z=B.p[2]-cg; car.vz=B.v[2];
  /* durata e altezza del volo si azzerano allo stacco e restano leggibili dopo l'atterraggio (le usano i test e l'interfaccia) */
  let atterra=0;
  if(car.air){ if(!eraInAria){ car.airT=0; car.airH=0; } car.airT=(car.airT||0)+dt; car.airH=Math.max(car.airH||0,car.z-Hm(car.x,car.y)); car.ap=Math.atan2(X2[2],Math.hypot(X2[0],X2[1])); }
  else if(eraInAria){ atterra=Math.min(0,vzPrima); if(!stato.altra){ stato.lastLand={v:atterra,t:car.airT,h:car.airH,at:stato.simT}; if(-atterra>1.5) ganci.atterraggio(atterra); } }
  car.a0=a+0.2; car.b0=b+0.2;      /* dove sta il pianale davanti e dietro: lo usano le scintille della strisciata (senza, nascevano in un punto non numerico) */
  car.zb=(B.p[2]-hG-cg); car.dzb=dot(B.v,n2); car.rd=rd.map((v,i)=>B.s[i]===null?-0.1:Math.max(-0.30,Math.min(0.3,v)));      /* fino a 30 cm sotto: quanto il cursore della corsa in estensione (a 15 la Due Cavilli, 17 cm, si disegnava più corta) */ car.rdOK=true;
  car.q3=B.q;                                                          // l'orientamento vero, per chi lo sa disegnare (vista 3D)
  B.rif={x:car.x,y:car.y,h:car.h,vx:car.vx,vy:car.vy,r:car.r};
  if(!car.air) car.ap=0;

  // --- eventi per suono, vibrazione e scintille
  tel.land=atterra;
  if(bumpIn>0.25){ EV.bump=Math.max(EV.bump,bumpIn); EV.bumpT=stato.simT; }
  if(fl>0){ EV.floor=Math.max(EV.floor,fl); EV.floorT=stato.simT; EV.floorSide=flF>=flR?1:-1; if(colpo>0.5&&!B.tocca){ EV.hit=colpo; EV.hitT=stato.simT; } }
  B.tocca=fl>0;
  if(hitWall&&colpoG>0.7){ EV.muro=Math.max(EV.muro||0,colpoG); }

  // --- Pista: dove sono, limiti (la barriera è già nei contatti della carrozzeria)
  if(stato.mode==='pista'){
    let [ix,dist]=nearestIdx(car.x,car.y,stato.trackIdx,40);
    if(dist>HALF+KERBW+GRASSW+12) [ix,dist]=nearestIdx(car.x,car.y,ix,N);
    const prevIdx=stato.trackIdx; stato.trackIdx=ix; if(!stato.altra) lapProgress(prevIdx,ix);
    if(!stato.altra&&lap.active&&out.every(o=>fuori(o.terr))){ lap.valid=false; lap.fuori|=1<<lap.splits.length; }
  }
  if(!stato.altra) stato.simT+=dt;
  tel.floor=fl; tel.floorF=flF; tel.floorR=flR; tel.bumpIn=bumpIn; tel.bumpOn=bsF>0||bsR>0; tel.schF=bsF/P.bsLF; tel.schR=bsR/P.bsLR; tel.tetto=tettoGiu; tel.su=Zn[2];
  /* per fumo e segni: il punto vero dove la gomma tocca (con l'auto inclinata non è più sotto la ruota "piatta") e se tocca davvero */
  for(let i=0;i<4;i++){ out[i].cp=Fz[i]>0&&CP[i]?CP[i]:null; }
  Object.assign(tel,{out,vx,vy,ax,ay,FzF:Fz[0]+Fz[1],FzR:Fz[2]+Fz[3],a,b,hitWall,escW,tcOn,lf:(Fz[0]+Fz[1]+Fz[2]+Fz[3])/W,slope:(-n[0]*Math.cos(h2)-n[1]*Math.sin(h2))/n[2]*100,bump:Math.max(...rd.map(Math.abs))});
  if(escW>=0) aidT.esc=stato.simT; if(tcOn) aidT.tc=stato.simT; if(absOn){ aidT.abs=stato.simT; if(P.absR>0) aidT.absF=(B.absF||[0])[pulsa[0]?0:Math.max(0,pulsa.indexOf(1))]; } if(hitWall) aidT.wall=stato.simT;
}

/* RIMESSA IN PIEDI: l'auto ribaltata torna sulle ruote nello stesso punto, ferma, col muso nella direzione che aveva. È una regola del gioco, non fisica:
   la dichiara il cursore F3.ribaltaT e la segnala il gancio */
function rimettiInPiedi(B){ const X=ruota(B.q,[1,0,0]); if(Math.hypot(X[0],X[1])>0.4) car.h=Math.atan2(X[1],X[0]);      /* sul muso o sulla coda la direzione in pianta non vuol dire niente: si tiene quella di prima */ car.x=B.p[0]; car.y=B.p[1]; car.vx=car.vy=car.r=0; car.air=false; car.zb=0;
  /* in pista: se si è fermata contro la barriera o fuori dall'asfalto la si rimette sul bordo della strada, col muso nel verso di marcia.
     Rimessa dentro le gomme della barriera, la molla la ricacciava fuori con un colpo (o la ribaltava di nuovo) */
  if(stato.mode==='pista'){ let [i,dd]=nearestIdx(car.x,car.y,stato.trackIdx,40); if(dd>30) [i]=nearestIdx(car.x,car.y,0,N); const t=TAN[i], c=CL[i], lat=(car.x-c[0])*-t[1]+(car.y-c[1])*t[0], max=mezza(i)-1.5;
    if(Math.abs(lat)>max){ const l=Math.sign(lat)*max; car.x=c[0]-t[1]*l; car.y=c[1]+t[0]*l; car.h=Math.atan2(t[1],t[0]); } }
  nasce(B); B.p[2]+=0.05; B.giu=0; B.fermo=0; }      /* appena sopra il suolo: da 30 cm ricadeva con il doppio del peso sulle gomme e un tonfo */

stato.passo3d=step3d;
