/* =====================================================================
   FORME V3 (23 dicembre 2026): Porchetta, Merenders e Due Cavilli RIDISEGNATE DA ZERO
   Lorenzo: «a forza di reiterazioni ci siamo allontanati molto dal modello iniziale». Qui si riparte dalle foto delle auto vere
   (Riferimenti auto/porchetta, merenders, cavilli-2cv) e non da v1 e v2: niente numeri, strisce, portapacchi. Solo la forma che le fa riconoscere.
   Gli attrezzi sono quelli di forme2.js (banco): quote DA TERRA, ruote a 1,5×. Solo disegno: la fisica non legge niente di qui.
   Assi: X = avanti, Z = destra. Sagoma = [x, fondo, soglia, fianco, spalla, cresta, valle, centro], ogni punto [mezza larghezza, quota]
   ===================================================================== */
/* gli attrezzi arrivano da fuori (k.banco, k.scurisci): forme2.js legge l'elenco di queste forme, e un import nei due versi farebbe un cerchio */
const NERO=0x16171a, VETRO=0x10161e, FARO=0xfff6d8, BIANCO=0xffffff, GRIGIO=0x8f949b, CROMO=0xc9ccd2, SCURO=0x24262b, ARANCIO=0xff9418, TARGA=0xd9dcd6;
const due=fn=>{ for(const z of [-1,1]) fn(z); };

/* infittisce le sagome con una curva morbida (Hermite con la pendenza limitata: niente gobbe tra due punti) */
const morbida=(B,passo=.14)=>{ const n=B.length, val=(j,i,w)=>B[j][i][w], pend=(j,i,w)=>{ if(!j||j===n-1) return 0; const a=(val(j,i,w)-val(j-1,i,w))/(B[j][0]-B[j-1][0]), b=(val(j+1,i,w)-val(j,i,w))/(B[j+1][0]-B[j][0]); return a*b<=0?0:2*a*b/(a+b); }, out=[];
  for(let j=0;j+1<n;j++){ const h=B[j+1][0]-B[j][0], m=Math.max(1,Math.round(Math.abs(h)/passo)), dritto=j===0||j===n-2; for(let q=0;q<m;q++){ const t=q/m,t2=t*t,t3=t2*t; out.push([B[j][0]+h*t,...[1,2,3,4,5,6,7].map(i=>[0,1].map(w=>{ const a=val(j,i,w),b=val(j+1,i,w); return dritto?a+(b-a)*t:a*(2*t3-3*t2+1)+pend(j,i,w)*h*(t3-2*t2+t)+b*(3*t2-2*t3)+pend(j+1,i,w)*h*(t3-t2); }))]); } }
  out.push(B[n-1]); return out; };

/* sagome in più per l'abitacolo: dove il tetto scende la fiancata è svirgolata, e a tratti lunghi la lamiera buca il vetro */
const fitta=(S,n=4)=>S.flatMap((a,i)=>i+1<S.length?Array.from({length:n},(_,q)=>a.map((v,w)=>v+(S[i+1][w]-v)*q/n)):[a]);

/* rialza tutta la carrozzeria, passaruota e fondo compresi, senza toccare ruote né altezza da terra della fisica: è solo disegno */
const rialza=(k,SU,fine)=>{ for(const pz of [k.ver,k.opa,k.vet,k.far,k.sto]) for(let i=1;i<pz.p.length;i+=3) pz.p[i]+=SU; const o=fine(); return {...o,yr:o.yr+SU,fondo:o.fondo.map(([x,w,y])=>[x,w,y+SU]),sotto:o.sotto&&o.sotto.già?{già:[o.sotto.già[0],o.sotto.già[1]+SU]}:o.sotto}; };

/* parafango gonfio a sé (2CV): guscio tondo appoggiato fuori dal corpo. xs = dove si taglia, alto(x) = cresta, sotto(x) = bordo basso, largo(x) = fianco, zi = dove si attacca al corpo.
   Fuori in tinta, dentro scuro: sono due pelli, così da sotto non si vede attraverso */
const guscio=(k,xs,alto,sotto,largo,zi,c,cd)=>{ const {ver,opa}=k, A=[0,.2,.4,.6,.8,1], riga=(x,d)=>{ const yt=alto(x), y0=Math.min(sotto(x),yt-.02), w=largo(x), h=yt-y0, L=A.map(a=>{ const t=a*Math.PI/2; return [x,y0+.3*h+.7*h*Math.cos(t)**.7-d,zi+(w-zi)*Math.sin(t)**.7-(a?d:0)]; }); L.push([x,y0,w-.004-d]); return L; };
  due(z=>{ for(const [pz,d,col] of [[ver,0,c],[opa,.022,cd]]) for(let i=0;i+1<xs.length;i++){ const P=riga(xs[i],d),Q=riga(xs[i+1],d); for(let j=0;j+1<P.length;j++){ const m=[0,1,2].map(v=>(P[j][v]+P[j+1][v]+Q[j][v]+Q[j+1][v])/4), yb=sotto(m[0])-.15, den=d?[m[0],2*m[1]-yb,z*(2*m[2]-zi+.05)]:[m[0],yb,z*(zi-.05)], F=q=>[q[0],q[1],z*q[2]]; pz.tri(F(P[j]),F(P[j+1]),F(Q[j+1]),den,k.tinta(col)); pz.tri(F(P[j]),F(Q[j+1]),F(Q[j]),den,k.tinta(col)); } } }); };

export const FORME3={
/* PORCHETTA V3 = 964 TURBO. I tratti: fianchi dietro larghissimi che coprono la gomma, coda di balena grande col bordo di gomma nera, tetto che scende in un arco solo fino alla coda,
   fari tondi inclinati in cima ai parafanghi, cofano basso in mezzo, paraurti lisci in tinta, banda rossa da un fianco all'altro */
porchetta(k){ const {ver,opa,vet,far,sto,x0,x1,COL,attr}=k, B=k.banco(k), {fA,rA}=B, cr=fA-.50, SC=k.scurisci(COL,.55);
  const p=B.pelle(morbida([
    [x1-.03,  [.60,.50],[.70,.52],[.76,.58],[.75,.635],[.66,.665],[.42,.69],[.20,.695]],
    /* creste DRITTE dal parabrezza ai fari (Lorenzo): stessa larghezza e una sola pendenza, fiancata stretta; la gomma la coprono i parafanghi del gioco */
    /* sotto il faro la lamiera resta DIETRO il suo piano e scende liscia alla riga nera: prima faceva un becco sopra il paraurti */
    [x1-.12,  [.70,.42],[.82,.46],[.90,.58],[.885,.665],[.755,.71],[.50,.748],[.20,.755]],
    [x1-.21,  [.72,.38],[.85,.43],[.915,.66],[.905,.78],[.757,.82],[.52,.795],[.20,.805]],
    [x1-.31,  [.74,.36],[.86,.42],[.918,.72],[.910,.86],[.757,.86],[.535,.83],[.20,.84]],
    [fA+.20,  [.74,.34],[.87,.40],[.920,.76],[.912,.88],[.757,.91],[.545,.89],[.20,.905]],
    [fA,      [.74,.34],[.87,.40],[.922,.78],[.914,.90],[.757,.95],[.545,.94],[.20,.955]],
    [fA-.32,  [.76,.33],[.87,.39],[.922,.79],[.916,.92],[.757,.99],[.545,1.01],[.20,1.025]],
    [cr+.06,  [.76,.33],[.87,.39],[.923,.80],[.917,.95],[.765,1.03],[.54,1.045],[.20,1.06]],
    [cr,      [.76,.33],[.87,.39],[.925,.80],[.92,1.02],[.80,1.10],[.54,1.06],[.20,1.075]],
    /* DIETRO, rifatto dalla 964 senza ruote (Lorenzo): vita stretta alla porta, poi il fianco si gonfia in una spalla TONDA che dal vetro scende fuori e poi giù verso la coda.
       Niente spigolo in alto: la cresta sta sotto la valle. Le gomme stanno fuori, sotto i parafanghi del gioco */
    [.15,     [.76,.33],[.85,.39],[.875,.76],[.865,.98],[.785,1.06],[.54,1.075],[.20,1.08]],
    [-.38,    [.76,.33],[.83,.39],[.85,.76],[.84,.98],[.77,1.065],[.54,1.09],[.20,1.09]],
    [rA+.62,  [.76,.33],[.84,.39],[.885,.78],[.87,.995],[.785,1.08],[.54,1.105],[.20,1.105]],
    [rA+.36,  [.76,.33],[.89,.39],[1.02,.82],[.99,1.025],[.84,1.115],[.54,1.12],[.20,1.12]],
    [rA+.08,  [.74,.34],[.90,.41],[1.095,.84],[1.055,1.045],[.875,1.135],[.54,1.12],[.20,1.12]],
    [rA-.20,  [.72,.35],[.90,.43],[1.10,.82],[1.055,1.015],[.87,1.105],[.54,1.095],[.20,1.095]],
    [rA-.50,  [.72,.38],[.90,.45],[1.035,.76],[.99,.92],[.82,1.015],[.54,1.035],[.20,1.04]],
    [x0+.16,  [.68,.46],[.86,.50],[.945,.70],[.905,.82],[.76,.90],[.52,.945],[.20,.955]],
    [x0+.05,  [.62,.54],[.78,.56],[.83,.68],[.80,.78],[.70,.845],[.50,.885],[.20,.895]],
    [x0,      [.56,.60],[.70,.61],[.74,.68],[.71,.76],[.63,.81],[.46,.845],[.20,.855]]]),{dentro:[.22,.10],aria:.055,gobba:[0,.35],liscia:1});
  /* NERVATURE = due CILINDRI dritti dal parabrezza ai fari, tagliati in fondo appena verso l'alto; il faro è il taglio, a filo (Lorenzo: «non devono avere sporgenze di nessun tipo»).
     La pelle sotto resta più bassa e fa solo da raccordo. Sopra la ruota il cilindro si svuota come il passaruota */
  { const N=20, Z=.757, RC=.170, xt=x1-.150, su=.19, av=.982, ya=.938, yt=.875, asse=x=>ya+(yt-ya)*(cr-x)/(cr-xt), m=B.mozzo(0), RV=k.raggi[0]+.055;
    const giro=(z,q,fn)=>Array.from({length:N},(_,i)=>{ const t=-(i+.5)/N*2*Math.PI; return fn(Math.sin(t)*q,Math.cos(t)*q); });
    const vuoto=x=>Math.abs(x-fA)<RV?m+Math.sqrt(RV*RV-(x-fA)**2):0;
    due(z=>{ const xs=Array.from({length:15},(_,i)=>cr+(xt-.06-cr)*i/14);
      ver.prisma([...xs.map(x=>giro(z,RC,(a,b)=>[x,Math.max(asse(x)+a,Math.min(asse(x)+RC-.004,vuoto(x))),z*Z+b])),giro(z,RC,(a,b)=>[xt-a*su/av,yt+a,z*Z+b])],COL);
      const tondo=(pz,q,h,c)=>pz.prisma([-.02,h].map(d=>giro(z,q,(a,b)=>[xt-a*su+d*av,yt+a*av+d*su,z*Z+b])),c);
      tondo(opa,.153,.003,CROMO); tondo(far,.142,.006,FARO); }); }
  /* PARAURTI DAVANTI: liscio e in tinta, gomma nera in alto, frecce lunghe, due feritoie, labbro */
  { const q=[[-.985,x1-.36],[-.97,x1-.22],[-.89,x1-.08],[-.66,x1+.02],[-.34,x1+.05],[.34,x1+.05],[.66,x1+.02],[.89,x1-.08],[.97,x1-.22],[.985,x1-.36]];
    B.lama(ver,q,[[-.16,.35],[-.03,.35],[.012,.44],[.012,.60],[-.02,.655],[-.16,.66]],COL); B.lama(opa,q.map(([z,x])=>[z*.99,x-.005]),[[-.13,.652],[-.006,.652],[-.02,.682],[-.13,.690]],NERO); B.lama(opa,q.slice(1,-1).map(([z,x])=>[z*.96,x]),[[-.14,.315],[.02,.315],[.012,.352],[-.14,.36]],NERO);
    const at=z=>{ const w=Math.abs(z); for(let i=5;i<9;i++) if(w>=q[i][0]&&w<=q[i+1][0]) return q[i][1]+(q[i+1][1]-q[i][1])*(w-q[i][0])/(q[i+1][0]-q[i][0]); return q[5][1]; };
    const luce=(pz,a,b,c)=>due(z=>pz.prisma([a,(a+b)/2,b].map(w=>{ const x=at(w); return [[x-.02,.495,z*w],[x+.022,.495,z*w],[x+.022,.585,z*w],[x-.02,.585,z*w]]; }),c)); luce(far,.44,.635,0xe9ecef); luce(far,.65,.95,ARANCIO);
    for(const y of [.392,.432]) B.piastra(opa,x1+.066,B.rett(0,y,.98,.022),.03,NERO); }
  /* COFANO: due pieghe, presa d'aria nera sotto il parabrezza */
  due(z=>p.nastro(opa,x1-.14,cr+.13,z*.475,.007,SC,.008)); p.nastro(opa,cr+.15,cr+.09,0,.30,NERO,.010);
  /* ABITACOLO: un arco solo dal parabrezza alla coda */
  /* visto da sopra l'abitacolo si stringe verso la coda, a goccia: è quello che fa uscire i fianchi */
  const v=attr.volta(ver,fitta([[cr+.04,1.02,1.075,.77,.665],[cr-.31,1.03,1.425,.785,.575],[cr-.44,1.03,1.485,.78,.56],[cr-.66,1.03,1.515,.77,.55],[cr-.94,1.03,1.50,.75,.54],[cr-1.26,1.03,1.425,.715,.525],[cr-1.62,1.04,1.295,.665,.50],[cr-1.96,1.02,1.135,.60,.47],[x0+.30,.93,.985,.54,.44]]),COL);
  v.sopra(vet,cr+.005,cr-.30,1.08,VETRO,.012); v.sopra(vet,cr-1.16,cr-1.90,1.07,VETRO,.012);
  /* la cornice nera dei vetri, poi i vetri: porta, e lunotto laterale a goccia */
  const giro=(g,s=.030)=>{ const m=g.reduce((q,a)=>[q[0]+a[0]/g.length,q[1]+a[1]/g.length],[0,0]); B.finestra(v,g.map(([x,y])=>{ const d=Math.hypot(x-m[0],y-m[1]); return [x+(x-m[0])/d*s,y+(y-m[1])/d*s*.6]; }),NERO,opa,.010); B.finestra(v,g); };
  giro([[cr-.13,1.10],[cr-.36,1.385],[cr-.48,1.425],[cr-.92,1.435],[cr-1.00,1.10]]); giro([[cr-1.075,1.125],[cr-1.00,1.425],[cr-1.26,1.355],[cr-1.50,1.250],[cr-1.60,1.205],[cr-1.52,1.185],[cr-1.30,1.150]]);
  due(z=>{ for(const x of [cr-.02,cr-1.06]) p.fascia(opa,x,x-.011,.42,1.02,SC,z,.007,3); p.fascia(opa,cr-.90,cr-1.02,.90,.93,NERO,z,.020,1); p.fascia(opa,fA-.56,rA+.55,.335,.40,NERO,z,.012,1); p.fascia(far,fA-.60,fA-.66,.80,.835,ARANCIO,z,.014,1);
    attr.disco(ver,cr-.16,1.17,z*.955,.088,.14,COL,12,.058); attr.disco(vet,cr-.236,1.17,z*.955,.074,.012,VETRO,12); opa.scatola(cr-.15,1.085,z*.88,.06,.05,.12,NERO); });
  /* CODA DI BALENA: collo in tinta che si allarga, piano con le lamelle, orlo di gomma nera che risale dietro e sui lati */
  { const xa=x0+.66, xb=x0+.01;
    ver.prisma([[xa,.98,1.165,.46],[xa-.26,.92,1.205,.53],[xb+.12,1.09,1.225,.58]].map(([x,a,b,l])=>[[x,a,-l*.88],[x,b,-l],[x,b,l],[x,a,l*.88]]),COL);
    ver.prisma([[xa+.02,1.175,.49],[xa-.22,1.215,.66],[xb+.06,1.235,.73]].map(([x,y,l])=>[[x,y-.045,-l+.05],[x,y,-l+.02],[x,y,l-.02],[x,y-.045,l-.05]]),COL);
    due(z=>opa.prisma([[xa+.04,1.17,.49,.0],[xa-.22,1.21,.68,.035],[xb+.10,1.235,.775,.075]].map(([x,y,l,h])=>[[x,y-.060,z*(l-.13)],[x,y-.045,z*l],[x,y+.012+h,z*(l+.01)],[x,y+.012+h,z*(l-.03)],[x,y+.008,z*(l-.11)]]),NERO));
    B.lama(opa,[[-.785,xb+.12],[-.745,xb+.03],[-.58,xb-.02],[0,xb-.04],[.58,xb-.02],[.745,xb+.03],[.785,xb+.12]],[[.13,1.170],[.0,1.185],[-.07,1.335],[-.03,1.342],[.13,1.245]],NERO);
    for(let i=0;i<6;i++) opa.scatola(xa-.07-i*.068,1.195+i*.0075,0,.030,.028,0.86+i*.035,NERO); }
  /* COPPA: banda rossa da fianco a fianco, paraurti in tinta, targa, uno scarico per lato */
  { const q=[[-.865,x0+.075],[-.835,x0+.045],[-.70,x0-.02],[-.42,x0-.045],[.42,x0-.045],[.70,x0-.02],[.835,x0+.045],[.865,x0+.075]];
    B.lama(opa,q,[[.12,.690],[-.004,.690],[.014,.846],[.12,.846]],NERO); B.lama(sto,q.map(([z,x])=>[z*1.002,x]),[[.12,.708],[-.016,.708],[.0,.828],[.12,.828]],BIANCO);
    /* paraurti alto e pieno, tondo negli angoli, che si fonde col fianco */
    const u=[[-1.005,x0+.36],[-.985,x0+.20],[-.90,x0+.05],[-.74,x0-.045],[-.42,x0-.085],[.42,x0-.085],[.74,x0-.045],[.90,x0+.05],[.985,x0+.20],[1.005,x0+.36]];
    B.lama(ver,u,[[.18,.36],[.03,.36],[-.015,.44],[-.015,.60],[.02,.675],[.18,.69]],COL); B.lama(opa,u.slice(1,-1).map(([z,x])=>[z*.96,x]),[[.16,.315],[.04,.315],[.03,.365],[.16,.37]],NERO);
    B.piastra(ver,x0-.105,B.rett(0,.535,.46,.12),.03,TARGA,-1); due(z=>{ opa.tubi(()=>attr.disco(opa,x0-.03,.375,z*.58,.062,.20,CROMO,12)); opa.foro([x0-.13,.375,z*.58],[-1,0,0],.048); }); }
  return B.posa(p.fondo,{archi:[{stretto:1,fuori:.0,alto:.035},{stretto:1,fuori:.06,alto:.05}],scarico:[.05,.38]}); },

/* MERENDERS V3 = classe G passo lungo. Tutto piatto e verticale: parabrezza quasi dritto, cofano rialzato tra due parafanghi bassi con le frecce sopra, fari tondi nella faccia,
   calandra larga a listelli, tre vetri squadrati, modanatura nera, passaruota squadrati in tinta, scorta col cerchio cromato */
merenders(k){ const {ver,opa,vet,far,sto,x0,x1,COL,attr}=k, B=k.banco(k), {fA,rA}=B, cr=fA-.50, coda=x0+.06, SC=k.scurisci(COL,.5), xb=Math.min(coda-.10,rA-k.raggi[1]-.05), AR=0xb8bdc4;
  const q=(b,w,y)=>[[w-.22,b],[w-.05,b+.02],[w,b+.10],[w,y-.03],[w-.022,y],[.60,y],[.30,y]];
  const p=B.pelle([[x1,...q(.66,.93,1.265)],[x1-.02,...q(.62,.945,1.285)],[fA+.60,...q(.56,.95,1.29)],[cr+.02,...q(.52,.95,1.30)],[cr-.02,...q(.50,.95,1.36)],[rA+.62,...q(.50,.95,1.36)],[coda+.03,...q(.58,.95,1.36)],[coda,...q(.62,.935,1.35)]],{dentro:[.16,.08]});
  /* COFANO rialzato, con la piega centrale; feritoie e frecce sui parafanghi */
  ver.prisma([[x1-.04,1.30,.60],[x1-.12,1.345,.60],[cr-.02,1.385,.63]].map(([x,y,l])=>[[x,1.24,-l-.02],[x,y-.015,-l],[x,y,-l+.04],[x,y,l-.04],[x,y-.015,l],[x,1.24,l+.02]]),COL);
  ver.prisma([[x1-.30,1.350,.18],[cr+.02,1.405,.36]].map(([x,y,l])=>[[x,y-.05,-l-.05],[x,y,-l],[x,y,l],[x,y-.05,l+.05]]),COL); opa.scatola(cr+.07,1.395,0,.05,.03,.90,NERO);
  due(z=>{ opa.scatola(x1-.28,1.300,z*.79,.27,.035,.17,NERO); far.scatola(x1-.28,1.350,z*.79,.24,.080,.145,ARANCIO,.72,.74); });
  /* FACCIA: calandra larga, fari tondi con l'anello */
  B.piastra(opa,x1+.016,B.rett(0,1.075,1.02,.31,.02),.05,NERO); for(let i=0;i<5;i++) ver.scatola(x1+.026,.957+i*.059,0,.022,.028,.98,AR); ver.scatola(x1+.034,1.075,0,.02,.27,.035,AR);
  due(z=>{ B.piastra(opa,x1+.014,B.rett(z*.725,1.075,.345,.31,.05),.04,SC); attr.disco(ver,x1+.024,1.075,z*.725,.148,.04,CROMO,16); attr.faro(far,x1+.046,1.075,z*.725,.130,-.01,.028,FARO,.10,.05,.999); });
  /* PARAURTI in tinta con le punte che girano, fendinebbia, presa bassa */
  B.lama(ver,[[-1.10,x1-.20],[-1.08,x1+.02],[-.92,x1+.12],[.92,x1+.12],[1.08,x1+.02],[1.10,x1-.20]],[[-.16,.60],[.0,.60],[.03,.64],[.03,.83],[.0,.865],[-.16,.865]],COL);
  opa.scatola(x1+.07,.565,0,.12,.09,1.70,NERO,.9,1); B.piastra(opa,x1+.158,B.rett(0,.70,.62,.085,.015),.03,NERO); due(z=>{ B.piastra(opa,x1+.156,B.rett(z*.68,.73,.27,.13,.02),.03,NERO); B.piastra(far,x1+.164,B.rett(z*.68,.73,.20,.075,.015),.03,0xf3ead0); }); B.piastra(ver,x1+.160,B.rett(0,.805,.46,.095),.02,TARGA);
  /* FIANCHI: modanatura nera con filo chiaro, porte, cerniere, maniglie, pedana */
  due(z=>{ p.fascia(opa,fA-.70,rA+.68,1.00,1.055,NERO,z,.026,1); p.fascia(ver,fA-.70,rA+.68,1.020,1.034,AR,z,.032,1); p.fascia(opa,x1-.02,coda+.02,1.262,1.272,SC,z,.006,1);
    for(const x of [cr-.12,cr-1.00,cr-1.72]) p.fascia(opa,x,x-.016,.56,1.35,SC,z,.008,2); for(const x of [cr-.12,cr-1.00]) for(const y of [.78,1.20]) opa.scatola(x-.05,y,z*.965,.09,.045,.035,SC); for(const x of [cr-.86,cr-1.58]) p.fascia(opa,x,x-.13,1.16,1.195,NERO,z,.028,1);
    opa.scatola((fA+rA)/2,.50,z*1.02,fA-rA-1.42,.045,.24,NERO); ver.scatola((fA+rA)/2,.526,z*1.02,fA-rA-1.50,.012,.17,AR); });
  /* ABITACOLO: la scatola */
  const v=attr.volta(ver,[[cr+.0,1.34,1.40,.93,.885],[cr-.23,1.34,2.055,.94,.835],[cr-.31,1.34,2.115,.94,.83],[cr-1.2,1.34,2.125,.94,.83],[coda+.10,1.34,2.105,.94,.83],[coda+.015,1.34,2.03,.935,.84]],COL);
  v.sopra(opa,cr-.02,cr-.225,1.10,NERO,.010); v.sopra(vet,cr-.045,cr-.205,1.02,VETRO,.018);
  const F=(g)=>{ const X=g.map(a=>a[0]),Y=g.map(a=>a[1]), mx=(Math.max(...X)+Math.min(...X))/2,my=(Math.max(...Y)+Math.min(...Y))/2; B.finestra(v,g.map(([x,y])=>[x+Math.sign(x-mx)*.03,y+Math.sign(y-my)*.03]),NERO,opa,.010); B.finestra(v,g); };
  F([[cr-.14,1.44],[cr-.315,1.94],[cr-.90,1.94],[cr-.90,1.44]]); F([[cr-1.05,1.44],[cr-1.05,1.94],[cr-1.62,1.94],[cr-1.62,1.44]]); F([[cr-1.78,1.44],[cr-1.78,1.94],[coda+.27,1.94],[coda+.27,1.44]]);
  due(z=>{ ver.scatola((cr+coda)/2-.12,2.030,z*.865,cr-coda-.30,.030,.045,COL); opa.scatola((cr+coda)/2-.12,2.008,z*.868,cr-coda-.32,.018,.04,NERO); for(const w of [.18,.50]) ver.scatola((cr+coda)/2-.16,2.128,z*w,cr-coda-.75,.022,.07,COL); });
  due(z=>{ opa.scatola(cr-.18,1.555,z*1.11,.11,.24,.20,NERO,.9,.9); opa.scatola(cr-.16,1.47,z*.98,.05,.05,.16,NERO); vet.scatola(cr-.238,1.555,z*1.11,.012,.19,.16,VETRO); });
  /* CODA: portellone col vetro, scorta con la custodia e l'anello, fanali bassi, paraurti in tinta */
  B.piastra(opa,coda-.004,[[-.70,1.46],[.70,1.46],[.64,1.93],[-.64,1.93]],.03,NERO,-1); B.piastra(vet,coda-.014,[[-.66,1.50],[.66,1.50],[.61,1.895],[-.61,1.895]],.02,VETRO,-1);
  { const zc=-.10, yc=1.235; attr.disco(opa,coda-.12,yc,zc,.455,.22,NERO,22); attr.disco(ver,coda-.215,yc,zc,.462,.050,CROMO,22); attr.disco(opa,coda-.240,yc,zc,.420,.020,NERO,22,.405); }
  for(const y of [1.02,1.62]) opa.scatola(coda-.02,y,.80,.05,.06,.11,NERO);
  due(z=>{ B.piastra(opa,coda-.030,B.rett(z*.80,.80,.27,.155,.01),.04,NERO,-1); B.piastra(sto,coda-.040,B.rett(z*.845,.80,.155,.125),.03,BIANCO,-1); B.piastra(far,coda-.040,B.rett(z*.712,.80,.075,.125),.03,ARANCIO,-1); });
  opa.scatola((xb+coda)/2,.62,0,coda-xb+.04,.10,1.40,NERO); B.lama(ver,[[-1.08,xb+.02],[-1.02,xb-.05],[1.02,xb-.05],[1.08,xb+.02]],[[.03,.55],[-.01,.55],[-.03,.58],[-.03,.68],[.0,.71],[.03,.71]],COL); B.piastra(ver,xb-.088,B.rett(.40,.63,.44,.10),.02,TARGA,-1);
  /* RIALZATA (Lorenzo: «decisamente troppo bassa sulle ruote»): sale tutta la carrozzeria, passaruota compresi, e sopra la gomma si vede aria come sulla vera.
     Solo disegno: l'altezza da terra della fisica non cambia */
  return rialza(k,.16,()=>B.posa(p.fondo,{archi:[{quadro:1.10,alto:.075,fuori:.15,basso:.34},{quadro:1.06,alto:.07,fuori:.085,basso:.60}]})); },      /* dietro l'arco finisce più in alto: sotto ci sono i fanali */

/* DUE CAVILLI V3 = 2CV. Tre pezzi che si leggono uno per uno: la cupola tonda dal parabrezza al paraurti dietro, il cofano stretto a nervature che scende a becco, i quattro parafanghi gonfi;
   quelli dietro coprono mezza ruota. I fari sono due palle su uno stelo, fuori da tutto */
cavilli(k){ const {ver,opa,vet,far,sto,x0,x1,COL,TETTO,attr}=k, B=k.banco(k), {fA,rA}=B, cr=fA-.70, SC=k.scurisci(COL,.55), SU=.14;      /* SU: quanto sta alta sulle ruote, «sui trampoli» (Lorenzo) */
  /* IL CORPO, da solo: stretto e dritto dal muso alla coda, come la vera senza parafanghi (Lorenzo: prima la carrozzeria nuda) */
  const p=B.pelle(morbida([
    [x1-.12,  [.40,.44],[.48,.45],[.56,.52],[.56,.62],[.50,.68],[.40,.70],[.20,.70]],
    [x1-.30,  [.50,.38],[.60,.41],[.66,.56],[.66,.72],[.60,.80],[.48,.82],[.20,.82]],
    [fA,      [.56,.35],[.66,.40],[.71,.62],[.70,.80],[.64,.88],[.50,.90],[.20,.90]],
    [fA-.40,  [.60,.34],[.68,.38],[.73,.60],[.72,.86],[.67,.96],[.48,.98],[.20,.98]],
    [cr-.04,  [.66,.33],[.72,.37],[.745,.60],[.74,.90],[.715,1.09],[.40,1.12],[.10,1.12]],
    [-.20,    [.66,.33],[.72,.37],[.745,.66],[.74,.92],[.715,1.11],[.40,1.12],[.10,1.12]],
    [rA+.62,  [.66,.33],[.72,.37],[.745,.64],[.74,.90],[.715,1.10],[.40,1.12],[.10,1.12]],
    [rA+.10,  [.62,.36],[.70,.41],[.735,.66],[.73,.90],[.705,1.075],[.40,1.08],[.10,1.08]],
    [x0+.18,  [.58,.42],[.67,.46],[.715,.62],[.71,.78],[.68,.90],[.40,.92],[.10,.92]],
    [x0+.03,  [.54,.50],[.63,.51],[.675,.58],[.67,.66],[.62,.70],[.40,.71],[.10,.71]]]),{dentro:[.20,.10],aria:.05,gobba:[0,0],liscia:1});
  /* I QUATTRO PARAFANGHI, gonfi e staccati dal corpo. Davanti l'arco è aperto e dietro scende lungo fino alla porta; dietro è un guscio chiuso, col bordo dritto al centro del mozzo (Lorenzo) */
  { const passi=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*(1-Math.cos(Math.PI*i/n))/2), H=i=>B.mozzo(i)-SU, cup=(t,e,q)=>Math.max(0,1-Math.abs(t)**e)**q;
    const tA=x=>(x-fA)/(x>fA?.62:.74), RA=k.raggi[0]+.075, f=x=>x>fA?.47:.38;
    guscio(k,passi(fA+.62,fA-.74,18),x=>(x>fA?.56:.44)+(x>fA?.52:.64)*cup(tA(x),2.3,.62),x=>{ const d=Math.abs(x-fA); return d<RA?Math.max(f(x),H(0)+Math.sqrt(RA*RA-d*d)):f(x); },x=>.74+.34*cup(tA(x),6,1),.50,COL,SC);
    const tP=x=>(x-rA)/(x>rA?.58:.60);
    guscio(k,passi(rA+.58,rA-.60,16),x=>H(1)+.05+(1.05-H(1)-.05)*cup(tP(x),2.5,.60),()=>H(1),x=>.72+.40*cup(tP(x),8,1),.64,COL,SC); }
  /* COFANO a becco con le nervature */
  const h=B.pelle(morbida([
    [x1-.06,  [.20,.52],[.25,.54],[.29,.64],[.27,.79],[.205,.845],[.12,.865],[.05,.87]],
    [x1-.20,  [.26,.46],[.31,.51],[.355,.70],[.33,.91],[.25,.98],[.15,1.005],[.05,1.01]],
    [fA+.22,  [.32,.44],[.38,.50],[.425,.76],[.39,1.02],[.30,1.10],[.18,1.13],[.06,1.135]],
    [fA-.20,  [.42,.44],[.47,.50],[.52,.80],[.48,1.075],[.38,1.16],[.23,1.195],[.08,1.20]],
    [cr-.02,  [.60,.44],[.64,.50],[.69,.85],[.665,1.10],[.53,1.185],[.32,1.225],[.10,1.23]]]),{vani:[0,0],liscia:1});
  for(const z of [-.21,-.105,0,.105,.21]) h.nastro(opa,x1-.20,cr+.09,z,.007,SC,.007);
  /* CALANDRA: cornice cromata a trapezio, listelli */
  B.piastra(ver,x1-.020,[[-.205,.555],[.205,.555],[.27,.66],[.225,.825],[-.225,.825],[-.27,.66]],.06,CROMO); B.piastra(opa,x1-.012,[[-.18,.580],[.18,.580],[.238,.665],[.200,.800],[-.200,.800],[-.238,.665]],.05,NERO); for(let i=0;i<4;i++) ver.scatola(x1-.006,.612+i*.050,0,.016,.018,[.38,.43,.42,.39][i],CROMO);
  /* FARI a palla sullo stelo, frecce tonde sui parafanghi */
  due(z=>{ const fx=x1-.30, fy=1.09, fz=z*.585; B.tubo(opa,[[fx-.05,.96,z*.33],[fx-.05,fy-.05,fz]],.022,GRIGIO); attr.faro(ver,fx,fy,fz,.095,-.23,-.08,COL,.158,.10,.995); attr.faro(ver,fx,fy,fz,.158,-.08,.015,CROMO,.168,.10,.995); attr.faro(far,fx,fy,fz,.150,.005,.045,FARO,.108,.10,.995);
    attr.disco(far,x1-.150,.70,z*.78,.050,.09,ARANCIO,12,.040); });
  /* CUPOLA: un arco solo fino al paraurti; tela chiara arrotolabile davanti, lamiera dietro */
  const v=attr.volta(ver,fitta([[cr+.01,1.10,1.215,.705,.64],[cr-.17,1.10,1.55,.715,.585],[cr-.30,1.10,1.69,.72,.565],[cr-.50,1.10,1.785,.72,.555],[cr-.78,1.10,1.825,.72,.55],[cr-1.06,1.10,1.79,.72,.55],[cr-1.34,1.09,1.675,.718,.555],[cr-1.62,1.05,1.48,.71,.56],[cr-1.87,.97,1.235,.695,.565],[cr-2.07,.83,.98,.67,.57],[x0+.02,.66,.75,.64,.57]],2),COL);
  v.sopra(vet,cr-.015,cr-.18,1.06,VETRO,.012); v.sopra(ver,cr-.24,cr-1.42,1.13,TETTO,.026); B.tubo(ver,[[cr-.235,1.665,-.57],[cr-.235,1.665,.57]],.035,TETTO,8);
  v.sopra(opa,cr-1.50,cr-1.76,.98,NERO,.010); v.sopra(vet,cr-1.525,cr-1.735,.92,VETRO,.018); v.sopra(opa,cr-1.83,cr-1.842,1.10,SC,.008);
  const W=g=>{ const m=g.reduce((q,a)=>[q[0]+a[0]/g.length,q[1]+a[1]/g.length],[0,0]); B.finestra(v,g.map(([x,y])=>{ const d=Math.hypot(x-m[0],y-m[1]); return [x+(x-m[0])/d*.028,y+(y-m[1])/d*.026]; }),CROMO,opa,.010); B.finestra(v,g); };
  W([[cr-.10,1.185],[cr-.21,1.45],[cr-.35,1.59],[cr-.52,1.665],[cr-.72,1.69],[cr-.72,1.185]]); W([[cr-.83,1.185],[cr-.83,1.695],[cr-1.08,1.665],[cr-1.24,1.59],[cr-1.32,1.45],[cr-1.33,1.185]]); W([[cr-1.45,1.195],[cr-1.43,1.50],[cr-1.56,1.43],[cr-1.72,1.29],[cr-1.77,1.195]]);
  /* PORTE: filo chiaro alla cintura, maniglie, soglia; specchietti */
  due(z=>{ for(const x of [cr-.05,cr-.775,cr-1.38]) p.fascia(opa,x,x-.012,.40,1.09,SC,z,.008,3); p.fascia(ver,cr-.05,cr-1.38,1.045,1.060,CROMO,z,.012,1); for(const x of [cr-.64,cr-1.24]) p.fascia(ver,x,x-.09,.985,1.010,CROMO,z,.022,1); p.fascia(opa,cr-.02,rA+.56,.345,.395,NERO,z,.012,1);
    B.tubo(opa,[[cr-.10,1.18,z*.70],[cr-.06,1.27,z*.84]],.012,GRIGIO); attr.disco(ver,cr-.06,1.30,z*.87,.072,.035,CROMO,12); attr.disco(vet,cr-.082,1.30,z*.87,.060,.012,VETRO,12); });
  /* PARAURTI a lama sottile coi rostri, fanali, targa */
  B.lama(ver,[[-.90,x1-.24],[-.82,x1-.06],[-.55,x1+.05],[0,x1+.085],[.55,x1+.05],[.82,x1-.06],[.90,x1-.24]],[[-.03,.43],[.0,.43],[.012,.475],[.0,.52],[-.03,.52]],CROMO); B.lama(opa,[[-.82,x1-.045],[-.55,x1+.065],[0,x1+.10],[.55,x1+.065],[.82,x1-.045]],[[-.01,.462],[.004,.462],[.004,.488],[-.01,.488]],NERO); due(z=>ver.scatola(x1+.095,.535,z*.33,.045,.23,.05,CROMO,.8,.8));
  B.lama(ver,[[-.80,x0+.10],[-.70,x0-.06],[.70,x0-.06],[.80,x0+.10]],[[.03,.45],[.0,.45],[-.012,.49],[.0,.53],[.03,.53]],CROMO); due(z=>ver.scatola(x0-.085,.53,z*.36,.04,.18,.05,CROMO,.8,.8));
  due(z=>{ B.piastra(sto,x0-.004,B.rett(z*.50,.635,.115,.115),.05,BIANCO,-1); B.piastra(far,x0-.004,B.rett(z*.395,.635,.075,.115),.05,ARANCIO,-1); }); B.piastra(ver,x0-.012,B.rett(0,.630,.44,.11),.05,TARGA,-1);
  return rialza(k,SU,()=>B.posa(p.fondo,{archi:[{nudo:1},{nudo:1}],scarico:[.03,.40]})); },
};
