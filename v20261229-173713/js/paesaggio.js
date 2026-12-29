import * as T from '../vendor/three.module.js';
import { stato } from './stato.js';
import { PISTA, WALL, GRASS, HALF, KERBW, GRASSW, CL, CURV, N, TAN, minX, minY, maxX, maxY, MPX, MW, MH, TMAP, FONDI, CASE, mezza } from './pista.js';
import { HmR, HbR } from './terreno.js';
import { BOARDS } from './vista2d.js';
import { aZone } from './alberi.js';
import { Forma, PEZZI, SCENE, forma, caso, salameVolante, elica, ufo, nido, luciUfo } from './pezzi.js';

/* =====================================================================
   PAESAGGIO: cielo, terra oltre la mappa, oggetti a bordo pista e ora del giorno. Solo disegno: la fisica non lo conosce.
   Ce l'ha solo chi in piste.js ha la voce «paesaggio»: completo su Muggito e Originale, la sola base (cielo e orizzonte) su altre undici. Le piste di collaudo restano com'erano.
   Come fa a costare poco: tutti gli oggetti di un quadrato di 120 m sono fusi in un pezzo solo, quindi un ordine di disegno per quadrato
   qualunque sia il numero di oggetti, e i quadrati fuori inquadratura non partono.
   ===================================================================== */
const PI=Math.PI, ZONA=120;

/* ORE DEL GIORNO. cielo = colori in alto e all'orizzonte, dove sta il disco del sole. foschia = colore, da quanti metri comincia, a quanti coprirebbe tutto: oltre il mondo (circa 1,3 km), se no le cime lontane diventano più chiare del cielo che hanno dietro.
   luce = tinta e forza del sole e della luce del cielo, moltiplicate per quelle dei cursori; el = altezza del sole in gradi, cioè quanto sono lunghe le ombre.
   A mezzogiorno la luce è quella di sempre: auto e pista hanno gli stessi colori di prima */
export const ORE={
  giorno:{nome:'Mezzogiorno',cielo:{alto:0x3f93dc,basso:0xd4ebf6,sole:[-.8,.62,.6],luce:0xfff3cf,raggio:.9985,alone:.5},foschia:[0xbfe0f2,260,2700],nubi:[0xffffff,0xeaf2f8,.3],luce:null},
  pomeriggio:{nome:'Pomeriggio',cielo:{alto:0x3a86cf,basso:0xffe3b4,sole:[-.8,.5,.6],luce:0xffedb8,raggio:.9982,alone:.75},foschia:[0xecd9b4,170,1500],nubi:[0xfffaf0,0xf3dcc0,.36],luce:[0xffdca0,1.08,0xc3d2e6,1.12],el:34},
  tramonto:{nome:'Tramonto',cielo:{alto:0x4d68b0,basso:0xffbd7c,sole:[-.8,.16,.6],luce:0xffe59a,raggio:.9968,alone:.9},foschia:[0xe8b08c,200,2300],nubi:[0xffd9bd,0xf0a68c,.5],luce:[0xffb877,1.05,0xd2c0c6,1.8],el:21},
};
/* AMBIENTAZIONI. mazzo = quante carte di ogni scenetta; buffe = le stranezze piccole, una ogni sette scenette.
   grandi = [pezzo, metro del giro, lato (+ sinistra), metri dal centro strada, scala, giro]: a mano, su un dritto e lontane dai cartelli di staccata */
export const LUOGHI={
  /* l'Originale: campagna di pianura con le colline basse, girasoli, boschi veri. In cielo la pattuglia dei salami e l'UFO che si porta via le mucche.
     volanti.salami = [centro x, y, raggio, altezza, secondi a giro]; volanti.ufo = dove si ferma [x, y, altezza]: davanti a chi arriva in fondo ai tre dritti */
  salumi:{alte:58, campi:[0x6f9f45,0x8fb04a,0xd9b93a,0x5f8f3f,0xb7b556,0x7ba84b], boschi:170, misto:true, casali:12, vigne:12, fila:[0x4d7a32,0x6b9a44], passo:30, ogni:6, lontani:40,
    mazzo:[['girasoli',4],['pascolo',2],['gregge',1],['balle',2],['campo',1],['cascina',2],['trattoria',1],['salami',2],['formaggi',2]],
    buffe:['fresca','bagni','fenicotteri','tetto'], sparsi:['balla','covone','girasole','balla'],
    grandi:[['moka',266,1,27,1,PI/2]],
    volanti:{salami:[57,42,135,34,40], ufo:[[215,135,20],[62,190,20],[-95,22,19]]}},
  toscana:{alte:84, campi:[0x7f9d4a,0xb9b45a,0xd3bd62,0x8fa84f,0xa98f4c,0x6f8f45], boschi:120, passo:44, ogni:7, lontani:45,
    mazzo:[['filare',4],['cascina',2],['pascolo',1],['gregge',1],['balle',2],['campo',2],['trattoria',1],['salami',1],['formaggi',1]],
    buffe:['bagni','fenicotteri','tetto','bagni','fresca'], sparsi:['cipresso','cipresso','balla','covone'],
    grandi:[['forchetta',395,-1,30,.92,PI/2],['pisa',3340,1,34,1,PI/2]]},
  /* BASI (26 dicembre 2026): solo cielo, foschia e orizzonte, senza oggetti a bordo pista (niente «mazzo»). Il nome è lo stesso dell'ambiente quando gli alberi della pista sono già a tema (alberi.js).
     specie = alberi lontani; monti = [quanti, alti da, a, roccia, cima]; mese = tavolati a strati; ore = ritocchi al cielo di quell'ora */
  campagna:{alte:58, campi:[0xd9bd4e,0xc9ad45,0xe3cb66,0x8fae52,0xcfa83f], boschi:200, misto:true, casali:9, vigne:0},
  parco:{alte:26, campi:[0x5f8f46,0x6b9a4c,0x587f3f], boschi:430, misto:true, casali:3, vigne:0, monti:[13,120,220,0x7d8fa6,0xf4f7fa]},
  arido:{alte:120, campi:[0xb9a45c,0xa8934f,0xc7b26c,0x94864a], boschi:90, casali:4, vigne:0, monti:[16,90,170,0x9a8259,0xb7a078], macchie:true,
    ore:{giorno:{cielo:{basso:0xe6e4d8},foschia:[0xdfdccd,150,1700]}}},      // polvere nell'aria: foschia più vicina, dello stesso colore del cielo all'orizzonte
  risaia:{alte:14, campi:[0x7fae52,0x93bb5c,0x6da06a,0xb7c06a], boschi:120, misto:true, casali:12, vigne:0, monti:[18,110,190,0x6d7f94,0xe9eef2]},
  colline:{alte:95, campi:[0x6a9a4a,0x7fa850,0x5b8a45,0x92ab55], boschi:240, misto:true, casali:10, vigne:4, fila:[0x4d7a32,0x6b9a44]},
  montagna:{alte:105, campi:[0x6f8f52,0x7f9a5c,0x8a8f72], boschi:260, specie:'abeti', casali:4, vigne:0, monti:[24,170,330,0x7c828a,0xf2f5f8]},
  neve:{alte:70, campi:[0xc9d8e2,0xd9e4eb,0xb9cbd8], boschi:240, specie:'neve', casali:0, vigne:0, monti:[24,150,300,0x8496a6,0xffffff],
    ore:{giorno:{cielo:{alto:0x6fa9d6,basso:0xeaf2f7},foschia:[0xdfeaf1,170,1900]}}},
  autunno:{alte:60, campi:[0x9a8a3f,0xb08a3a,0x7f8640,0xa8743a], boschi:300, specie:'autunno', casali:7, vigne:3, fila:[0x9c4a2a,0xb8742e],
    ore:{pomeriggio:{foschia:[0xe6cfa6,120,1300]}}},
  /* SERPENTE A SONAGLI, vestito per intero: spaghetti western. zone = [da, a, scenette] in metri: lì il mazzo è un altro (paesino al via, rocce nella gola); calme = quello che può stare in staccata; vuoto = accanto ai cartelli.
     rotola = nidi di tagliatelle oltre le barriere: [da, a, lato, metri fuori dalla barriera, ogni quanti secondi, ritardo] */
  deserto:{alte:38, campi:[0xd9a868,0xcf9a5c,0xe2b679,0xc98f55], boschi:70, specie:'deserto', casali:0, vigne:0, mese:17, passo:25, ogni:6, lontani:40,
    mazzo:[['cactus',5],['sassi',3],['carro',1]], buffe:['cuoco','avvoltoi','panni'], sparsi:['cactus','roccia','cactus','masso','guglia'], calme:['sassi','cactus'], vuoto:'sassi',
    zone:[[0,215,['saloon','botteghe','acqua','botteghe']],[1800,1e4,['botteghe','acqua','saloon']],[1185,1550,['gola']],[1690,1799,['sassi']]],
    grandi:[['testa',424,-1,24,.95,0],...[455,490,525,560,595,630].map((s,i)=>['spira',s,-1,24+(i%2)*2.5,1-.04*i,0]),['macinapepe',660,-1,24,.9,0],['padella',1738,-1,27,1,0]],
    rotola:[[330,640,1,3.5,46,0],[900,1070,-1,3.5,38,17],[1560,1680,1,3.5,52,30]],
    ore:{giorno:{cielo:{alto:0x4d9ad8,basso:0xf6e2bd},foschia:[0xf0d9b0,240,2300]},pomeriggio:{cielo:{alto:0x4a8fc8,basso:0xffd9a3},foschia:[0xf0c892,190,1800]}}},
  dune:{alte:88, campi:[0xe0c07a,0xcfa962,0xe9cf92,0xbf9a58], boschi:90, specie:'dune', casali:2, vigne:0},
  foresta:{alte:135, campi:[0x4a7a40,0x3f6d3a,0x5a8646], boschi:620, specie:'abeti', casali:3, vigne:0,
    ore:{giorno:{cielo:{alto:0x5b98c9,basso:0xdce8ea},foschia:[0xcfdedd,130,1500]}}},
};
/* c'è un paesaggio da mostrare? «Com'era» lo spegne */
export const luogoOra=()=>stato.ora==='spento'?null:LUOGHI[PISTA.paesaggio]||null;
/* la pista ha anche asfalto vissuto, ciuffi e bagliore? (i detriti vanno su tutte quelle col paesaggio) Per ora solo l'Originale (voce «rifinita» in piste.js); «Com'era» spegne tutto insieme */
export const rifinita=()=>!!PISTA.rifinita&&stato.ora!=='spento';
/* quale ora si vede. «A caso» si tira quando si monta la pista o si preme il pulsante, non a ogni fotogramma */
export function tiraOra(){ const k=Object.keys(ORE); stato.oraVera=ORE[stato.ora]?stato.ora:stato.ora==='caso'?k[Math.random()*k.length|0]:PISTA.oraTipica||'giorno'; const O=ORE[stato.oraVera], q=luogoOra()?.ore?.[stato.oraVera]; return q?{...O,...q,cielo:{...O.cielo,...q.cielo},piatte:stato.oraVera==='tramonto'}:O; }

/* interruttore delle cose che volano (cursore in Vista) */
export const VOLANTI={si:true};

const terra=(x,y)=>{ const i=((x-minX)*MPX)|0, j=((maxY-y)*MPX)|0; return i<0||j<0||i>=MW||j>=MH?WALL:TMAP[j*MW+i]; };
const fuori=(x,y)=>Math.hypot(x-Math.max(minX,Math.min(maxX,x)),y-Math.max(minY,Math.min(maxY,y)));      // metri oltre il bordo della mappa
const onda=(x,y,p,s)=>Math.sin(x/p+s)*Math.cos(y/(p*.83)-s*1.7)+.5*Math.sin((x+y)/(p*.47)+s*2.3);

/* QUOTA OLTRE LA MAPPA. Prima il mondo finiva 15 m dietro le gomme. Al bordo parte dalla quota vera, poi sale in colline */
function quote(L){ let q=0, n=0; for(let i=0;i<N;i+=10,n++) q+=HmR(...CL[i]); q/=n;
  return (x,y)=>{ const d=fuori(x,y), H=HmR(Math.max(minX,Math.min(maxX,x)),Math.max(minY,Math.min(maxY,y))); if(d<.01) return H;
    const t=Math.min(1,d/220), k=t*t*(3-2*t), l=Math.min(1,Math.max(0,(d-35)/430)), su=1.25*L.alte*l*(.5+.5*onda(x,y,105,2)/1.5);
    return H*(1-k)+q*k+Math.min(1,d/60)*2*onda(x,y,60,1)+Math.max(-6,su); }; }
const PASSI=[2,14,34,60,90,125,165,210,260,320,390,470,570,700,860];      // maglia fitta vicino, larga lontano
/* i punti della maglia. Chi si appoggia là fuori usa quota(), cioè il terreno come è DISEGNATO: dove la maglia è larga la collina vera e quella disegnata distano metri, e gli alberi galleggiavano */
function magliaIntorno(h){
  const lato=(a,b)=>{ const n=Math.max(4,Math.round((b-a)/14)), r=PASSI.map(d=>a-d).reverse(); for(let i=0;i<=n;i++) r.push(a+(b-a)*i/n); return [...r,...PASSI.map(d=>b+d)]; };
  const X=lato(minX,maxX), Y=lato(minY,maxY), Z=Y.map(y=>X.map(x=>h(x,y)));
  const cella=(V,v)=>{ let a=0, b=V.length-2; while(a<b){ const m=(a+b+1)>>1; if(V[m]<=v) a=m; else b=m-1; } return a; };
  const quota=(x,y)=>{ if(fuori(x,y)<.01||x<X[0]||y<Y[0]||x>X.at(-1)||y>Y.at(-1)) return h(x,y); const i=cella(X,x), j=cella(Y,y), u=(x-X[i])/(X[i+1]-X[i]), v=(y-Y[j])/(Y[j+1]-Y[j]), a=Z[j][i], b=Z[j][i+1], e=Z[j+1][i+1], f=Z[j+1][i]; return u>v?a+(b-a)*u+(e-b)*v:a+(e-f)*u+(f-a)*v; };      // i due triangoli di ogni riquadro
  return {X,Y,Z,quota}; }
/* macchie = true: niente campi coltivati a riquadri (gli «scacchi» visti da Lorenzo a Bacino Arido, 27 dicembre 2026), ma tinte che sfumano una nell'altra come terra secca. Il colore si decide per ogni punto e non per riquadro: la scheda video sfuma da sola in mezzo */
function terraIntorno({X,Y,Z},campi,macchie){
  const p=[], c=[], k=new T.Color(), q=PASSI.length, r=caso(31), C=campi.map(v=>new T.Color(v)), P=(i,j)=>[X[i],Z[j][i],-Y[j]];
  const tinta=(x,y)=>{ const u=Math.max(0,Math.min(.999,.5+.33*onda(x,y,190,5)))*(C.length-1), i=u|0; return k.copy(C[i]).lerp(C[i+1],u-i); };
  for(let j=0;j<Y.length-1;j++) for(let i=0;i<X.length-1;i++){ if(i>=q&&i<X.length-1-q&&j>=q&&j<Y.length-1-q) continue;
    const mx=(X[i]+X[i+1])/2, my=(Y[j]+Y[j+1])/2, campo=fuori(mx,my)<45?0:Math.abs(Math.floor(mx/85)*7+Math.floor(my/70)*13)%C.length, a=P(i,j), b=P(i+1,j), e=P(i+1,j+1), f=P(i,j+1);
    for(const t of [[a,b,e],[a,e,f]]){ p.push(...t.flat()); if(macchie){ const l=.98+.04*r(); for(const q of t){ tinta(q[0],-q[2]); c.push(k.r*l,k.g*l,k.b*l); } continue; } k.copy(C[campo]).multiplyScalar(.95+.1*r()); for(let n=0;n<3;n++) c.push(k.r,k.g,k.b); } }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setAttribute('color',new T.Float32BufferAttribute(c,3)); g.computeVertexNormals(); return new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}));
}
/* macchie d'alberi lontane: cipressi, pini a ombrello e ulivi da pochi triangoli */
function boschi(f,h,quanti,misto,specie){ const r=caso(91);
  for(let n=0,k=0;n<quanti&&k<quanti*8;k++){ const x=minX-600+r()*(maxX-minX+1200), y=minY-600+r()*(maxY-minY+1200); if(fuori(x,y)<10||onda(x,y,70,4)<.1&&r()<.93) continue; n++;
    const s=1.2+r()*1.3, H=h(x,y), t=r();
    if(specie){ const abete=(a,b)=>f.tubo(x,H+.6*s,-y,.35*s,.35*s,2.4*s,4,0x6b4a30).tubo(x,H+3.2*s,-y,2.4*s,.7*s,3.2*s,6,a,0,r()*3).tubo(x,H+6*s,-y,1.6*s,0,3.4*s,6,b,0,r()*3), tonda=k=>f.tubo(x,H+.6*s,-y,.4*s,.3*s,2.6*s,4,0x6b4a30).palla(x,H+3.6*s,-y,2.3*s,2.2*s,2.3*s,k,1);
      if(specie==='abeti') t<.85?abete(0x2a5c36,0x356e3e):tonda(0x4a8038); else if(specie==='neve') abete(0x7f9aa3,0xf0f5f8); else if(specie==='autunno') t<.25?abete(0x2f5f35,0x3f7a3f):tonda(t<.5?0xd9862b:t<.75?0xb5481f:0xd9ac35);
      else if(specie==='deserto') t<.5?f.palla(x,H+.6*s,-y,2.6*s,1.7*s,2.1*s,0xa8623c,1):f.tubo(x,H+2.4*s,-y,.55*s,.5*s,5*s,6,0x5f8a4a).tubo(x+1.1*s,H+3*s,-y,.36*s,.36*s,1.9*s,5,0x6a9552); else f.palla(x,H+.5*s,-y,2.1*s,1.2*s,1.9*s,t<.5?0x6f8a4e:0x8d9a5c,1); continue; }
    if(misto&&t<.55) f.tubo(x,H+.6*s,-y,.35*s,.35*s,2.4*s,4,0x7a5536).tubo(x,H+3.2*s,-y,2.4*s,.7*s,3.2*s,6,0x2f6b33,0,r()*3).tubo(x,H+6*s,-y,1.6*s,0,3.4*s,6,0x43863c,0,r()*3);
    else if(misto) f.tubo(x,H+.6*s,-y,.4*s,.3*s,2.6*s,4,0x7a5536).palla(x,H+3.6*s,-y,2.3*s,2.2*s,2.3*s,t<.8?0x5a9438:0x74a544,1);
    else if(t<.45) f.tubo(x,H+4.2*s,-y,1.05*s,0,9*s,5,0x2a5730,0,r()*3);
    else if(t<.75) f.tubo(x,H+2*s,-y,.42*s,.34*s,5*s,4,0x7a5536).tubo(x,H+4.9*s,-y,2.5*s,1.9*s,1.5*s,7,0x3f7236,0,r()*3).tubo(x,H+6*s,-y,1.9*s,.4*s,.9*s,7,0x4f8440,0,r()*3);
    else f.tubo(x,H+.6*s,-y,.4*s,.3*s,2.6*s,4,0x7a5536).palla(x,H+2.7*s,-y,2*s,1.7*s,2*s,0x71824f); } }
/* poggi toscani: casale in cima col suo viale di cipressi, vigne a filari */
function poggi(f,h,{casali=26,vigne=16,fila=[0x4f7a34,0x5f8a3c],mazzo}){ const r=caso(29), cime=[];
  const punto=()=>{ const X=r()<.5?(r()<.5?minX-60-r()*330:maxX+60+r()*330):minX+r()*(maxX-minX), Y=X<minX||X>maxX?minY+r()*(maxY-minY):(r()<.5?minY-60-r()*330:maxY+60+r()*330); return [X,Y,h(X,Y)]; };
  const tetto=(x,y,z,R,a,n,k)=>f.geo(new T.CylinderGeometry(0,R,a,4),f.m(x,y,z,0,n+PI/4,0),k);
  for(let n=0;n<casali;n++){ let b=null; for(let k=0;k<14;k++){ const p=punto(); if((!b||p[2]>b[2])&&!cime.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<90)) b=p; } if(!b||!mazzo&&[0,1,2,3].some(k=>Math.abs(h(b[0]+14*Math.cos(k*PI/2),b[1]+14*Math.sin(k*PI/2))-b[2])>4.5)) continue; cime.push(b);      /* basi: niente case sui pendii ripidi, restava fuori solo il tetto */
    const [x,y,z]=b, u=x+10*Math.cos(n), w=-y-10*Math.sin(n); f.scatola(x,z+4,-y,19,11,13,0xe2c9a0,0,n); tetto(x,z+11.8,-y,13,4.8,n,0xb4512c); if(n%2){ f.scatola(u,z+7,w,7,18,7,0xd9bd92,0,n); tetto(u,z+17.7,w,5.6,3.4,n,0xa6492a); }
    const g=r()*6; for(let i=2;i<11;i++){ const s=1.25+.4*r(), X=x+Math.cos(g)*(6+i*8), Y=y+Math.sin(g)*(6+i*8); if(fuori(X,Y)>4) f.tubo(X,h(X,Y)+4.4*s,-Y,1.15*s,0,10*s,5,0x274f2c); } }
  for(let n=0;n<vigne;n++){ const [x,y]=punto(), g=r()*PI, c=Math.cos(g), s=Math.sin(g);
    for(let a=-4;a<=4;a++) for(let b=-3;b<3;b++){ const X=x+c*b*11-s*a*5.5, Y=y+s*b*11+c*a*5.5, U=X+c*10.6, W=Y+s*10.6; if(fuori(X,Y)<8||fuori(U,W)<8) continue; f.trave([X,h(X,Y)+1,-Y],[U,h(U,W)+1,-W],1.5,fila[Math.abs(a%2)]); } } }

/* L'ORIZZONTE LONTANO: monti a facce, tavolati del deserto (a strati, come una lasagna). Pochi triangoli, tutti nello stesso pezzo dei boschi */
function orizzonte(f,h,L){ const r=caso(43), cx=(minX+maxX)/2, cy=(minY+maxY)/2, rx=(maxX-minX)/2, ry=(maxY-minY)/2, posto=(a,d)=>[cx+Math.cos(a)*(rx+d),cy+Math.sin(a)*(ry+d)];
  /* ogni monte è una cresta di 3 cime di altezza diversa con le basi unite; poi i vertici si spostano un po' (gli stessi punti sempre allo stesso modo, così le facce restano attaccate): niente piramidi */
  if(L.monti){ const [n,da,al,roccia,cima]=L.monti, g=new Forma(), giu=110; for(let i=0;i<n;i++){ const A=(i+r()*.6)*2*PI/n, D=640+r()*240, a0=da+r()*(al-da); for(const [dx,k] of [[0,1],[.7+r()*.3,.5+r()*.3],[-.6-r()*.4,.4+r()*.35]]){ const a=a0*k, [x,y]=posto(A,D+r()*60), u=-Math.sin(A)*a0*dx, w=Math.cos(A)*a0*dx, H=h(x,y)-25, R=a*(.85+r()*.4), q=.6+r()*.14, v=r()*3, X=x+u, Z=-y-w, lati=6+(r()*3|0), P=a>da*.8;
        g.tubo(X,H+(a*q-giu)/2,Z,R*(1+giu/a*q),R*(1-q),a*q+giu,lati,roccia,0,v).tubo(X,H+a*(1+q)/2,Z,R*(1-q),0,a*(1-q),lati,P?cima:roccia,0,v); } }
    const s=(da+al)*.055, o=(a,b,d)=>Math.sin(a*.031+b*.017+1)*Math.cos(d*.027-a*.013); for(let i=0;i<g.p.length;i+=3){ const [a,b,d]=[g.p[i],g.p[i+1],g.p[i+2]]; g.p[i]+=s*o(a,b,d); g.p[i+1]+=s*.8*o(d,a,b); g.p[i+2]+=s*o(b,d,a); } for(const k of ['p','c']) for(const v of g[k]) f[k].push(v); }
  if(L.mese){ const S=[0xb5532f,0xe8c48a,0xc4683c,0xf0d9a6,0xa84a2a,0xe3b878]; for(let i=0;i<L.mese;i++){ const [x,y]=posto((i+r()*.7)*2*PI/L.mese,230+r()*430), n=4+(r()*3|0), a=9+r()*6, g=r()*3; let R=34+r()*62, z=h(x,y)-8; for(let k=0;k<n;k++){ const spessa=k%2?a*.55:a*1.25; f.tubo(x,z+spessa/2,-y,R*(k%2?1.05:1),R*(k%2?1.03:.95),spessa,9,S[k%6],0,g); z+=spessa; R*=k%2?.94:.97; } } } }

/* CIELO: una sfera attorno alla telecamera, colorata da pochi conti. Si disegna per ultima: colora solo i punti dove non c'è altro */
function cupola(o){ const v=h=>{ const c=new T.Color(h).convertLinearToSRGB(); return new T.Vector3(c.r,c.g,c.b); };
  const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,toneMapped:false,uniforms:{a:{value:v(o.alto)},b:{value:v(o.basso)},s:{value:new T.Vector3(...o.sole).normalize()},cs:{value:v(o.luce)},r:{value:o.raggio},al:{value:o.alone}},
    vertexShader:'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*10.,1.); gl_Position=vec4(p.xy,p.w*.99999,p.w); }',
    fragmentShader:'varying vec3 d; uniform vec3 a,b,s,cs; uniform float r,al; void main(){ vec3 n=normalize(d); float t=pow(clamp(n.y*1.9,0.,1.),.62), q=dot(n,s); vec3 c=mix(b,a,t); c=mix(c,cs,al*pow(max(q,0.),14.)); c=mix(c,cs,.45*al*pow(max(q,0.),220.)); c=mix(c,vec3(1.,.98,.9),smoothstep(r,r+.0006,q)); gl_FragColor=vec4(c,1.); }'});
  const g=new T.Mesh(new T.IcosahedronGeometry(1,3),m); g.frustumCulled=false; g.renderOrder=6; return g; }
function nuvole([col,col2,chiaro],piatte){ const f=new Forma(), r=caso(17), cx=(minX+maxX)/2, cy=(minY+maxY)/2, quante=14;
  for(let n=0;n<quante;n++){ const a=(n+r()*.7)*2*PI/quante, D=480+r()*420, y=110+r()*99+(D-480)*.1, x=cx+Math.cos(a)*D, z=-cy+Math.sin(a)*D, s=27*(.7+r()*.8), g=PI/2-a, palle=5;
    for(let k=0;k<palle;k++){ const e=k-(palle-1)/2, l=e*(piatte?1.05:.95)*s*(.8+r()*.4), R=s*(1.15-.256*Math.abs(e))*(.85+.3*r()); f.palla(x+Math.cos(g)*l,y+R*.35*(piatte?.3:1),z-Math.sin(g)*l,R*(piatte?1.5:1.1),R*(piatte?.55:.8),R,k%2?col:col2,1); } }
  const m=f.pezzo(false); m.material.fog=false; m.material.emissive=new T.Color(col).multiplyScalar(chiaro); return m; }

/* L'ARREDO. Prima le stranezze grandi, col loro corridoio di vista libero; poi le scenette ai due lati; infine qualche oggetto nei campi oltre il bordo.
   Restituisce i pezzi fusi per zona e l'elenco dei posti occupati, così vista3d.js non ci pianta un albero sopra */
function arreda(L,h){
  const r=caso(8), vicino=new Map(), lontano=new Map(), pieni=[], viste=[], conta={}, v=new T.Vector3(), M=new T.Matrix4(), Q=new T.Quaternion(), E=new T.Euler(), S=new T.Vector3();
  const giri=[0,1,2,3,4,5,6,7].map(a=>[Math.cos(a*PI/4),Math.sin(a*PI/4)]);
  const [x8,y8]=CL[8], [tx8,ty8]=TAN[8], tribuna=(x,y,R)=>Math.abs((x-x8)*tx8+(y-y8)*ty8)<24+R&&Math.abs((y-y8)*tx8-(x-x8)*ty8)<HALF+60;      // la tribuna accanto al traguardo: niente davanti, niente dietro
  const libero=(x,y,R)=>terra(x,y)===WALL&&giri.every(([c,s])=>terra(x+(R+1)*c,y+(R+1)*s)===WALL)&&!tribuna(x,y,R)&&!CASE.some(c=>Math.hypot(c[0]-x,c[1]-y)<R+7)&&!FONDI.some(f=>f.asse&&f.asse.some(p=>Math.hypot(p[0]-x,p[1]-y)<p[2]/2+R));
  let piano=0;      // quota dell'ultimo oggetto posato: chi sta sul tetto parte da lì
  const scrivi=(k,su,x,y,g,s,R)=>{ const f=forma(k), dove=fuori(x,y)>0?lontano:vicino, key=Math.floor(x/ZONA)+'|'+Math.floor(y/ZONA); if(!dove.has(key)) dove.set(key,new Forma()); const Z=dove.get(key);
    /* sui pendii si appoggia al punto più basso sotto di sé: meglio un angolo interrato che uno per aria */
    const z=h(x,y), b=Math.min(z,...giri.map(([c,w])=>h(x+R*.7*c,y+R*.7*w))); if(su<=0) piano=Math.max(b,z-1); M.compose(v.set(x,piano+su,-y),Q.setFromEuler(E.set(0,g,0)),S.set(s,s,s)); const q=.93+.14*r();
    for(let i=0;i<f.p.length;i+=3){ v.fromArray(f.p,i).applyMatrix4(M); Z.p.push(v.x,v.y,v.z); Z.c.push(f.c[i]*q,f.c[i+1]*q,f.c[i+2]*q); } conta[k]=(conta[k]||0)+1; };
  /* sta davanti a una stranezza grande, per chi arriva dalla pista? */
  const copre=(x,y,R)=>viste.some(([x0,y0,ux,uy,l,w])=>{ const a=x-x0, b=y-y0, u=a*ux+b*uy; return u>5&&u<l&&Math.abs(a*uy-b*ux)<R+w*Math.max(.55,u/l); });

  const grandi=[];
  for(const [k,s,lato,d0,sc,g] of L.grandi||[]){ const i=Math.round(s)%N, [x0,y0]=CL[i], [tx,ty]=TAN[i], R=PEZZI[k].r*sc; let x, y, d=d0; do{ x=x0-ty*lato*d; y=y0+tx*lato*d; d+=1; } while(!libero(x,y,R)&&d<d0+60);
    scrivi(k,-.2,x,y,Math.atan2(ty,tx)+g,sc,R); pieni.push([x,y,R]); if(PEZZI[k].lungo) for(const e of [-1,1]) pieni.push([x+tx*e*PEZZI[k].lungo*sc,y+ty*e*PEZZI[k].lungo*sc,R*.8]); grandi.push([k,x,y,s]);
    for(const m of [200,150,100,60]){ const [a,b]=CL[(i-m+N)%N], l=Math.hypot(x-a,y-b); viste.push([a,b,(x-a)/l,(y-b)/l,l,R*.8]); } }

  const mazzo=(L.mazzo||[]).flatMap(([k,q])=>Array(q).fill(k)); let buffa=0, daFare=0;
  /* STACCATE: da 130 m prima dell'ingresso di una curva (raggio sotto i 160 m) a 60 m dopo. Lì niente roba buffa né rossa, bianca o blu, che a colpo d'occhio somiglia a un cordolo o a un cartello: la stranezza slitta al primo posto tranquillo */
  const curva=i=>Math.abs(CURV[(i+N)%N])>1/160, ingressi=[]; for(let i=0;i<N;i++) if(curva(i)&&!curva(i-1)) ingressi.push(i);
  const staccata=i=>ingressi.some(e=>{ const m=(e-i+N)%N; return m<130||N-m<60; }), CALME=L.calme||['balle','campo','filare','pascolo','gregge']; let calma=0, fatteBuffe=0, nz=0;
  for(const lato of L.mazzo?[1,-1]:[]) for(let s=20+(lato<0?L.passo/2:0);s<N-15;s+=L.passo*(.75+.5*r())){ const i=Math.round(s)%N, [x0,y0]=CL[i], [tx,ty]=TAN[i], nx=-ty*lato, ny=tx*lato;
    let d=mezza(i); while(d<70&&terra(x0+nx*d,y0+ny*d)!==WALL) d+=.5; if(d>=70) continue; d+=1.8;
    let k=mazzo[r()*mazzo.length|0]; const zona=(L.zone||[]).find(z=>i>=z[0]&&i<=z[1]); if(++buffa%L.ogni===0) daFare++; const attento=staccata(i);
    if(daFare&&!attento&&!zona){ daFare--; k=L.buffe[fatteBuffe++%L.buffe.length]; } else if(zona) k=zona[2][nz++%zona[2].length]; else if(attento&&!CALME.includes(k)&&k!=='formaggi') k=CALME[calma++%CALME.length];
    /* a meno di 30 m da un cartello solo balle: deve vincere sempre lui */
    if(BOARDS.some(b=>Math.hypot(b.x-x0,b.y-y0)<30)) k=L.vuoto||'campo';
    const giro=Math.atan2(ty,tx)+(lato<0?PI:0), fatti=[]; let sotto=false;
    for(const [t,u,w,g,z] of SCENE[k]){ const [kk,su]=t.split('@'), R=PEZZI[kk].r*z, x=x0+tx*u*lato+nx*(d+w), y=y0+ty*u*lato+ny*(d+w);
      if(su){ if(sotto) scrivi(kk,+su,x,y,giro+g,z,0); continue; }
      /* a valle della pista una casa sparirebbe dietro le gomme e resterebbe solo il tetto */
      const ok=libero(x,y,R)&&!(PEZZI[kk].casa&&h(x,y)<h(x0+nx*d,y0+ny*d)-.4)&&!pieni.some(p=>Math.hypot(p[0]-x,p[1]-y)<(p[2]+R)*.8)&&!(PEZZI[kk].alto&&copre(x,y,R)); if(kk==='casetta') sotto=ok; if(!ok) continue; scrivi(kk,0,x,y,giro+g,z,R); fatti.push([x,y,R]); }
    pieni.push(...fatti); }
  /* di là dal bordo: campi veri, lì nessuno passa */
  for(let k=0,n=0;L.sparsi&&n<L.lontani&&k<L.lontani*6;k++){ const j=r()*N|0, d=30+r()*130, l=r()<.5?1:-1, x=CL[j][0]-TAN[j][1]*l*d, y=CL[j][1]+TAN[j][0]*l*d, t=L.sparsi[r()*L.sparsi.length|0], R=PEZZI[t].r*1.3, g=r()*6; if(fuori(x,y)<3||PEZZI[t].alto&&copre(x,y,R)||pieni.some(p=>Math.hypot(p[0]-x,p[1]-y)<p[2]+R)) continue; scrivi(t,0,x,y,g,1.3,R); pieni.push([x,y,R]); n++; }
  const gruppo=z=>{ const G=new T.Group(); for(const f of z.values()) G.add(f.pezzo(true)); return G; };
  return {vicino:gruppo(vicino),lontano:gruppo(lontano),conta,grandi,staccata,occupato:(x,y,R)=>pieni.some(p=>Math.hypot(p[0]-x,p[1]-y)<p[2]+R)||copre(x,y,R)}; }

/* CIUFFI D'ERBA lungo l'asfalto, sul prato e ai piedi delle gomme: rompono la riga dritta tra una cosa e l'altra. Tre foglie larghe a testa (cinque fili sottili sfarfallavano: tests/paesaggio.py), scure in basso, niente ombre (non si noterebbero e costano).
   Copie divise in zone come gli alberi; quanti(0-1) ne disegna solo una parte, senza rifarli */
export function ciuffi(){
  const r=caso(64), posti=[], g=new T.BufferGeometry(), p=[], c=[], n=[], giu=[.62,.72,.6], su=[1,1.06,.9];
  for(let k=0;k<3;k++){ const a=k*2.09+.3, x=.1*Math.cos(a), z=.1*Math.sin(a), l=.15, d=.17+.05*(k%2), h=.85+.15*(k%3), px=-Math.sin(a)*l, pz=Math.cos(a)*l; p.push(x+px,-.05,z+pz,x-px,-.05,z-pz,x+d*Math.cos(a),h,z+d*Math.sin(a)); c.push(...giu,...giu,...su); for(let q=0;q<3;q++) n.push(0,1,0); }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setAttribute('color',new T.Float32BufferAttribute(c,3)); g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  const metti=(x,y,s)=>{ if(terra(x,y)===GRASS&&terra(x+.35,y)===GRASS&&terra(x-.35,y)===GRASS&&terra(x,y+.35)===GRASS&&terra(x,y-.35)===GRASS) posti.push([x,y,s,r(),r(),r()]); };
  for(let i=0;i<N;i++){ const [x,y]=CL[i], [tx,ty]=TAN[i], m=mezza(i); for(const v of [1,-1]) for(let q=0;q<5;q++){ const t=r(), l=q<2?m+.45+1.3*t*t:q===2?m+KERBW+GRASSW-.1-.5*t:m+.8+(KERBW+GRASSW-1)*t, a=r()-.5, folto=.5+.5*Math.sin(i*.21+v)*Math.sin(i*.083); if(q!==2&&r()>.35+.65*folto) continue; metti(x+tx*a-ty*v*l,y+ty*a+tx*v*l,q===2?.55:.3+.22*r()); } }
  for(let k=posti.length-1;k>0;k--){ const j=r()*(k+1)|0; [posti[k],posti[j]]=[posti[j],posti[k]]; }      // mescolati: tenendone una parte si diradano dappertutto
  const G=aZone(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),posti,([x,y,s,a,b,d],M,C)=>{ M.compose(cp.set(x,HmR(x,y)+HbR(x,y),-y),cq.setFromEuler(ce.set((b-.5)*.3,a*6.28,0)),cs.set(s*(.8+.7*d),s,s*(.8+.7*d))); C.setRGB(.12+.08*b,.29+.09*d,.07); });
  for(const I of G.children){ I.castShadow=false; I.receiveShadow=true; I.userData.tutti=I.count; } G.quanti=q=>{ G.visible=q>0; for(const I of G.children) I.count=Math.ceil(I.userData.tutti*q); }; G.conta=posti.length; return G; }
const cp=new T.Vector3(), cq=new T.Quaternion(), ce=new T.Euler(), cs=new T.Vector3();

/* COSE CHE VOLANO: la pattuglia acrobatica dei salami, con le scie tricolori, e l'UFO che ruba le mucche. Si muovono col tempo del gioco: in pausa si fermano, nel replay tornano dov'erano.
   Le scie non si calcolano a ogni immagine: sono archi fermi attaccati al gruppo, che gira tutto insieme attorno alla pista */
function volanti({salami,ufo:posti},h){
  const G=new T.Group(), [cx,cy,R,alto,giro]=salami, gira=new T.Group(), base=h(cx,cy), corpi=[], eliche=[]; gira.position.set(cx,base+alto,-cy); G.add(gira);
  const g=salameVolante().pezzo(false);
  /* visti da terra si vede sempre la pancia, che è in ombra: con la luce normale diventavano macchie marroni. Colori pieni, con un chiaroscuro leggero già dentro */
  g.material=new T.MeshBasicMaterial({vertexColors:true}); { const C=g.geometry.attributes.color, V=g.geometry.attributes.normal; for(let i=0;i<C.count;i++){ const l=.74+.2*V.getY(i)+.08*V.getX(i); C.setXYZ(i,C.getX(i)*l,C.getY(i)*l,C.getZ(i)*l); } }
  const e=elica().pezzo(false), SCIE=[0x1f9d4d,0xf7f5ee,0xe0322b];
  const p=[], c=[], ix=[], k=new T.Color();
  [[0,0,0],[-.17,17,3],[-.17,-17,-2]].forEach(([dietro,lato,su],i)=>{ const r=R+lato, m=new T.Group(), a=dietro; m.position.set(r*Math.cos(a),su,-r*Math.sin(a)); m.rotation.order='YXZ'; m.rotation.y=a+PI/2; m.scale.setScalar(2.3);
    const E=e.clone(); m.add(g.clone(),E); eliche.push(E); corpi.push([m,su,i]); gira.add(m);
    /* scia: nastro in piedi e coricato (a croce), così si vede da ogni parte; si allarga e svanisce */
    k.set(SCIE[i]); for(const piano of [0,1]){ const s0=p.length/3, n=26; for(let q=0;q<=n;q++){ const t=q/n, b=a-.06-t*.62, w=.55+1.9*t, A=.75*(1-t)**1.3; for(const v of [-1,1]){ const rr=r+(piano?v*w:0); p.push(rr*Math.cos(b),su+(piano?0:v*w),-rr*Math.sin(b)); c.push(k.r,k.g,k.b,A); } if(q<n){ const o=s0+2*q; ix.push(o,o+1,o+2,o+1,o+3,o+2); } } } });
  const sg=new T.BufferGeometry(); sg.setAttribute('position',new T.Float32BufferAttribute(p,3)); sg.setAttribute('color',new T.Float32BufferAttribute(c,4)); sg.setIndex(ix);
  const scie=new T.Mesh(sg,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide})); scie.renderOrder=7; gira.add(scie);
  /* UFO */
  const U=new T.Group(), disco=ufo().pezzo(true), luci=new T.Mesh(luciUfo().pezzo(false).geometry,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false})), alt=Math.max(...posti.map(q=>q[2])); U.scale.setScalar(2);
  const cg=new T.CylinderGeometry(1.7,4.6,1,18,1,true), cc=new Float32Array(cg.attributes.position.count*4); for(let i=0;i<cc.length/4;i++) cc.set([.75,1,.55,cg.attributes.position.getY(i)>0?.42:.05],4*i); cg.setAttribute('color',new T.BufferAttribute(cc,4)); cg.translate(0,-.5,0);
  const raggio=new T.Mesh(cg,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,fog:false})); raggio.position.y=-1.2; raggio.renderOrder=8;
  const preda=forma('mucca').pezzo(true); U.add(disco,luci,raggio); G.add(U,preda); const Z=posti.map(([x,y,a])=>[x,h(x,y),-y,a]), liscia=t=>t*t*(3-2*t);
  const FERMO=15, VIA=3.5;      // secondi sopra il campo, e secondi per scappare al prossimo
  G.anima=t=>{ gira.rotation.y=2*PI*t/giro; for(const [m,su,i] of corpi){ m.position.y=su+.9*Math.sin(t*1.3+i*2); m.rotation.x=.32+.06*Math.sin(t*1.7+i); } for(const E of eliche) E.rotation.x=t*31;
    const tot=(FERMO+VIA), n=Math.floor(t/tot), q=t-n*tot, A=Z[n%Z.length], B=Z[(n+1)%Z.length], v=q>FERMO?liscia((q-FERMO)/VIA):0;
    U.position.set(A[0]+(B[0]-A[0])*v,A[1]+A[3]+(B[1]+B[3]-A[1]-A[3])*v+22*Math.sin(PI*v)+.5*Math.sin(t*1.9),A[2]+(B[2]-A[2])*v); disco.rotation.y=luci.rotation.y=t*1.1; const d=Math.hypot(B[0]-A[0],B[2]-A[2])||1, pende=.38*Math.sin(2*PI*v); U.rotation.set(pende*(B[2]-A[2])/d,0,-pende*(B[0]-A[0])/d);
    const apre=Math.max(0,Math.min(1,(q-1)/1,(FERMO-1-q)/1)), sale=Math.max(0,Math.min(1,(q-2.5)/(FERMO-5))); raggio.visible=apre>0; raggio.scale.set(apre,Math.max(.01,A[3]/2-1.1),apre);
    preda.visible=q<FERMO-2.5; preda.position.set(A[0],A[1]+sale*(A[3]-2.5),A[2]); preda.scale.setScalar(1.7*(1-.45*Math.max(0,sale-.75)/.25)); preda.rotation.set(sale*1.1*Math.sin(t*1.4),t*sale*1.6,sale*.8*Math.cos(t)); };
  G.posti=Z; G.anima(0); return G; }

/* NIDI DI TAGLIATELLE che rotolano oltre le barriere: rari, e mossi dal tempo del gioco come i volanti (in pausa fermi, nel replay al loro posto) */
function rotolanti(R,h){ const G=new T.Group(), g=nido().pezzo(true), tutti=R.map(([da,a,lato,fuori,ogni,rit])=>{ const m=g.clone(); m.scale.setScalar(1.25); G.add(m); const via=[];
    for(let i=da;i<=a;i+=2){ const [x,y]=CL[i%N], [tx,ty]=TAN[i%N]; let d=mezza(i%N); while(d<70&&terra(x-ty*lato*d,y+tx*lato*d)!==WALL) d+=.5; via.push([x-ty*lato*(d+fuori),y+tx*lato*(d+fuori)]); }
    return {m,via,ogni,rit,sec:(a-da)/9}; });
  G.anima=t=>{ for(const {m,via,ogni,rit,sec} of tutti){ const q=((t+rit)%ogni+ogni)%ogni; m.visible=q<sec; if(!m.visible) continue; const u=q/sec*(via.length-1), i=Math.min(via.length-2,u|0), k=u-i, x=via[i][0]+(via[i+1][0]-via[i][0])*k, y=via[i][1]+(via[i+1][1]-via[i][1])*k;
      m.position.set(x,h(x,y)+1+.9*Math.abs(Math.sin(q*3.1)),-y); m.rotation.set(0,Math.atan2(via[i+1][1]-via[i][1],via[i+1][0]-via[i][0]),-q*8,'YXZ'); } }; G.anima(0); return G; }

/* Monta tutto nella scena S. Chi disegna chiama vista() a ogni fotogramma e metti() quando cambia l'ora */
export function creaPaesaggio(S){
  const L=luogoOra(); if(!L) return null;
  const M=magliaIntorno(quote(L)), h=M.quota, A=arreda(L,h), G=new T.Group(), largo=new T.Group(), aria=new T.Group(), f=new Forma(); boschi(f,h,L.boschi,L.misto,L.specie); poggi(f,h,L); orizzonte(f,h,L); const V=L.volanti?volanti(L.volanti,h):null; if(V) G.add(V); const Q=L.rotola?rotolanti(L.rotola,h):null; if(Q) G.add(Q);
  largo.add(terraIntorno(M,L.campi,L.macchie),f.pezzo(false),A.lontano); G.add(A.vicino,largo,aria); S.add(G); S.fog=new T.Fog(0xffffff,1e5,1e6); let O=null;
  const o={G,aria,largo,volanti:V,conta:A.conta,grandi:A.grandi, staccata:A.staccata,occupato:A.occupato,
    metti(ora){ O=ora; for(const m of [...aria.children]){ aria.remove(m); m.geometry.dispose(); m.material.dispose(); } aria.add(cupola(O.cielo),nuvole(O.nubi,O.piatte||O===ORE.tramonto)); S.fog.color.set(O.foschia[0]); },
    /* da terra (basso): cielo, nuvole e foschia. Dall'alto no: le nuvole starebbero davanti alla telecamera. Nel plastico resta solo il modellino con i suoi oggetti */
    /* fin dove deve disegnare la telecamera per vedere sempre tutto: da un angolo della mappa ai monti dalla parte opposta */
    lontano:Math.hypot(maxX-minX,maxY-minY)+1300,
    vista(pista,plast,basso,t=0){ G.visible=pista; if(V){ V.visible=basso&&VOLANTI.si; if(V.visible&&pista) V.anima(t); } if(Q){ Q.visible=basso&&VOLANTI.si; if(Q.visible&&pista) Q.anima(t); } largo.visible=!plast; aria.visible=basso; const n=basso&&pista; S.fog.near=n?O.foschia[1]:1e5; S.fog.far=n?O.foschia[2]:1e6; }};
  return o; }
