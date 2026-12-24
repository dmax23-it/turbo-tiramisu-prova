/* =====================================================================
   I CERCHI
   Il catalogo dei cerchi e l'abbinamento «auto → cerchio di serie». Solo numeri e colori, niente Three.js: i pezzi da riempire li passa carrozzeria.js.
   È SOLO ESTETICA: qui non c'è nessun numero che arrivi alla fisica. Massa, grip e raggio della ruota non sanno che cerchio c'è.

   Per cambiare un NOME basta la parola tra apici dopo "nome:". La chiave a sinistra (otto, rete, …) invece non si tocca: è quella scritta nei salvataggi.

   Misure a ruota 1×, le ingrandisce il cursore «Dimensione ruote». z = verso l'esterno dell'auto, r = raggio, l = di lato.
   La gomma parte da raggio 0,20 a z 0,10 e si gonfia fino a z 0,13: un cerchio che sporge oltre 0,13 toccherebbe il parafango.
   Ogni ruota ha due pezzi: "lucido" (metallo, riflette il cielo) e "opaco" (vernice e buio). Il colore sta nei vertici, quindi un colore in più non costa nulla.
   Il disegno è fatto solo sulla faccia che si vede, quella esterna; dalla parte dell'auto c'è un fondo semplice. La ruota sinistra è la destra allo specchio:
   così un cerchio direzionale (la girante) ha le pale dalla parte giusta su tutti e due i lati.
   ===================================================================== */
const ARGENTO=0xc9ccd2, VERN=0xc6cad0, VERNS=0x7e838b, LUCIDO=0xeceff3, SCURO=0x7d828a, FERRO=0x4a4e55, ORO=0xffc450, BRONZO=0xc4864a, BUIO=0x0b0c0e, NERO=0x1b1c20, BIANCO=0xf1f0ea, CREMA=0xcfc6b4, GRAFITE=0x565a62, FLUO=0xc6f135;
const GIRO=2*Math.PI, RB=.196;      // RB = raggio interno del bordo
const ripeti=(n,fn,da=0)=>{ for(let i=0;i<n;i++) fn(da+i*GIRO/n,i); };

/* gli attrezzi con cui si disegna un cerchio. lato = 1 ruota destra, −1 sinistra */
function attrezzi(lato,{lucido,opaco,tinta}){
  const T=(pz,a,b,c,dentro,col)=>{ const s=p=>[p[0],p[1],p[2]*lato]; pz.tri(s(a),s(b),s(c),s(dentro),col); };
  const tinte={}, tn=c=>tinte[c]||(tinte[c]=tinta(c));
  /* punto di una razza girata di t: r lungo la razza, l di lato */
  const P=(t,r,l,z)=>[Math.cos(t)*r-Math.sin(t)*l,Math.sin(t)*r+Math.cos(t)*l,z], R=(t,r,z)=>P(t,r,0,z);
  const media=q=>q.reduce((m,p)=>m.map((v,i)=>v+p[i]/q.length),[0,0,0]);
  /* faccia piatta girata verso "su" (di solito fuori) */
  const faccia=(pz,q,col,su=[0,0,1])=>{ const m=media(q), d=m.map((v,i)=>v-su[i]); for(let i=1;i+1<q.length;i++) T(pz,q[0],q[i],q[i+1],d,tn(col)); };
  /* anello tra due raggi: da [r, z] a [r, z]. su = [verso fuori dal centro, verso l'esterno dell'auto]. 20 lati come la gomma, così i bordi combaciano */
  const fascia=(pz,[r0,z0],[r1,z1],col,su=[0,1],n=20,col2=col)=>ripeti(n,(t,i)=>{ const u=t+GIRO/n, c=(t+u)/2; faccia(pz,[R(t,r0,z0),R(u,r0,z0),R(u,r1,z1),R(t,r1,z1)],i%2?col2:col,[Math.cos(c)*su[0],Math.sin(c)*su[0],su[1]]); });
  const tondo=(pz,r,z,col,n=20,su=1)=>{ const q=[]; ripeti(n,t=>q.push(R(t,r,z))); faccia(pz,q,col,[0,0,su]); };
  /* mozzo: tronco di cono chiuso davanti */
  const mozzo=(pz,r0,z0,r1,z1,col,n=10,colF=col)=>{ fascia(pz,[r0,z0],[r1,z1],col,[1,.2],n); tondo(pz,r1,z1,colF,n); };
  /* lastra: un poligono CONVESSO (punti [r, l, z] nel verso antiorario) con i fianchi che scendono fino a zb. salta = lati senza fianco (nascosti) */
  const lastra=(pz,t,q,zb,col,colF=col,salta=[])=>{ const g=q.map(p=>P(t,...p)), m=media(g); faccia(pz,g,col);
    if(zb!=null) g.forEach((a,i)=>{ if(salta.includes(i)) return; const b=g[(i+1)%g.length], d=[m[0],m[1],(a[2]+zb)/2], A=[a[0],a[1],zb], B=[b[0],b[1],zb]; T(pz,a,b,B,d,tn(colF)); T(pz,a,B,A,d,tn(colF)); }); };
  /* razza semplice: un trapezio dal raggio r0 (mezza larghezza w0, altezza z0) a r1 */
  const razza=(pz,t,r0,w0,z0,r1,w1,z1,zb,col,colF=col,l0=0,l1=0)=>lastra(pz,t,[[r0,l0-w0,z0],[r1,l1-w1,z1],[r1,l1+w1,z1],[r0,l0+w0,z0]],zb,col,colF,[1,3]);
  /* razza con la costola in mezzo, come un tetto: due falde che prendono luce diversa */
  const costola=(pz,t,r0,w0,z0,r1,w1,z1,alto,zb,col,colF=col)=>{ for(const s of [-1,1]){ const a=P(t,r0,s*w0,z0), b=P(t,r1,s*w1,z1), c=R(t,r1,z1+alto), d=R(t,r0,z0+alto), su=[-Math.sin(t)*s*.5,Math.cos(t)*s*.5,1]; faccia(pz,[a,b,c,d],col,su);
      const fi=[-Math.sin(t)*s,Math.cos(t)*s,0]; faccia(pz,[a,b,P(t,r1,s*w1,zb),P(t,r0,s*w0,zb)],colF,fi); } };
  const dadi=(n,r,z,g,col,pz=lucido,da=Math.PI/n)=>ripeti(n,t=>lastra(pz,t,[[r-g,0,z],[r,-g,z],[r+g,0,z],[r,g,z]],z-.012,col),da);
  /* il bordo e il canale. ri = dove finisce il bordo piatto, zf = quanto è profondo il fondo scuro: più è piccolo, più il cerchio è "a canale" */
  const canale=({zf=.05,ri=RB,col=LUCIDO,pz=lucido,dentro=SCURO,fondo=BUIO,z=.109,filo=col})=>{ fascia(pz,[.216,.101],[.209,z],filo,[1,1]); fascia(pz,[.209,z],[ri,z],col);
    fascia(pz,[ri,z],[ri-.004,zf],dentro,[-1,.05]); if(fondo!=null) tondo(opaco,ri-.003,zf+.0005,fondo); };
  return {lucido,opaco,P,R,faccia,fascia,tondo,mozzo,lastra,razza,costola,dadi,canale,T,tn};
}
/* la faccia verso l'auto: canale scuro e cinque barre, quanto basta per leggere la rotazione quando si vede la ruota opposta di un'auto scoperta */
function retro(k){ const {lucido,opaco,fascia,tondo,faccia,P}=k;
  fascia(lucido,[.216,-.101],[.194,-.104],SCURO,[0,-1]); fascia(opaco,[.194,-.104],[.190,-.04],BUIO,[-1,0]); tondo(opaco,.191,-.0405,BUIO,20,-1);
  ripeti(5,t=>faccia(opaco,[P(t,.03,-.016,-.05),P(t,.188,-.014,-.05),P(t,.188,.014,-.05),P(t,.03,.016,-.05)],FERRO,[0,0,-1])); }

/* ---------------------------------------------------------------------
   IL CATALOGO. chiave: {nome, detto (una riga per il pannello), fa (il disegno)}
   --------------------------------------------------------------------- */
export const CERCHI={
  /* ---- quello di sempre, uguale per tutte fino alla Versione 4 ---- */
  razze5:{nome:'Cinque razze',detto:'quello di sempre, semplice e robusto',fa(k){ k.canale({zf:.08,ri:.185,col:ARGENTO,z:.108});
    ripeti(5,t=>k.razza(k.lucido,t,.03,.035,.112,.187,.028,.105,.08,ARGENTO)); k.mozzo(k.lucido,.055,.08,.045,.122,ARGENTO); }},

  /* ---- nati per un'auto precisa ---- */
  /* utilitaria francese del '67: lamiera stampata chiara, coppa cromata col bottone in mezzo. Un disco liscio non farebbe vedere se gira: lo mostra la valvola, più grossa del vero */
  scodella:{nome:'Scodella',detto:'lamiera e coppa cromata, da utilitaria col cestino della spesa',fa(k){ const {opaco:o,lucido:m}=k;
    k.canale({zf:.078,ri:.190,col:CREMA,pz:o,dentro:0xa39b8b,fondo:null}); k.fascia(o,[.187,.078],[.152,.070],CREMA); k.fascia(o,[.152,.070],[.138,.094],CREMA,[1,.6]); k.fascia(o,[.138,.094],[.118,.096],CREMA);
    k.fascia(m,[.120,.096],[.112,.108],LUCIDO,[1,.6]); k.fascia(m,[.112,.108],[.060,.119],LUCIDO,[.3,1]); k.tondo(m,.060,.119,LUCIDO);
    k.mozzo(m,.026,.118,.020,.1275,LUCIDO,12); k.lastra(o,.5+Math.PI,[[.156,-.012,.089],[.185,-.012,.094],[.185,.012,.094],[.156,.012,.089]],.07,NERO); }},
  /* fuoristrada tedesco: cinque razze larghe, ognuna con la sua feritoia in mezzo */
  forchettoni:{nome:'Forchettoni',detto:'cinque razze doppie, per chi pesa due tonnellate e mezza',fa(k){ const m=k.opaco; k.canale({zf:.035,ri:.190,col:VERN,pz:m});
    ripeti(5,t=>{ for(const s of [-1,1]){ const q=(...p)=>{ const g=p.map(([r,l,z])=>[r,l*s,z]); return s>0?g:g.reverse(); };
      k.lastra(m,t,q([.055,0,.104],[.092,0,.104],[.092,.036,.104],[.055,.042,.104]),.04,VERN,VERNS,[0,1,3]); k.lastra(m,t,q([.092,.003,.104],[.130,.015,.104],[.130,.037,.104],[.092,.036,.104]),.04,VERN,VERNS,[1,3]);
      k.lastra(m,t,q([.130,.015,.104],[.172,.004,.106],[.172,.046,.106],[.130,.037,.104]),.04,VERN,VERNS,[1,3]); k.lastra(m,t,q([.172,0,.106],[.192,0,.108],[.192,.050,.108],[.172,.046,.106]),.04,VERN,VERNS,[0,1,3]); } });
    k.mozzo(m,.072,.095,.066,.109,VERN,10); k.mozzo(m,.026,.105,.020,.117,VERNS,8); k.dadi(5,.043,.113,.0085,NERO,k.opaco,0); }},
  /* biposto inglese da pista: otto razze sottili che si aprono a Y in fondo a un bordo lucido molto profondo */
  fionda:{nome:'Fionda',detto:'otto Y brunite in fondo a un bordo lucido profondo',fa(k){ const m=k.lucido; k.canale({zf:.025,ri:.188,col:LUCIDO,dentro:LUCIDO});
    ripeti(8,t=>{ k.razza(m,t,.035,.0135,.080,.118,.0115,.076,.03,GRAFITE,NERO); for(const s of [-1,1]) k.razza(m,t,.112,.0075,.076,.187,.0085,.070,.03,GRAFITE,NERO,s*.005,s*.040); });
    k.mozzo(m,.052,.03,.046,.084,GRAFITE,12); k.mozzo(m,.022,.08,.018,.102,LUCIDO,8); k.dadi(4,.042,.094,.009,LUCIDO); }},
  /* coupé tedesco turbo: cinque razze carnose che si allargano fino al bordo, finestre tonde e fori ovali attorno al centro */
  ciccione:{nome:'Ciccione',detto:'cinque razze in carne, finestre tonde',fa(k){ const m=k.opaco; k.canale({zf:.035,ri:.192,col:VERN,pz:m});
    ripeti(5,t=>{ k.lastra(m,t,[[.03,-.030,.107],[.095,-.033,.105],[.095,.033,.105],[.03,.030,.107]],.04,VERN,VERNS,[1,3]); k.lastra(m,t,[[.095,-.033,.105],[.148,-.036,.102],[.148,.036,.102],[.095,.033,.105]],.04,VERN,VERNS,[1,3]);
      k.lastra(m,t,[[.148,-.036,.102],[.172,-.048,.103],[.172,.048,.103],[.148,.036,.102]],.04,VERN,VERNS,[1,3]); k.lastra(m,t,[[.172,-.048,.103],[.190,-.074,.106],[.196,0,.107],[.190,.074,.106],[.172,.048,.103]],.04,VERN,VERNS,[1,2,4]);
      k.lastra(k.opaco,t,[[.040,0,.111],[.050,-.011,.111],[.068,-.009,.110],[.076,0,.110],[.068,.009,.110],[.050,.011,.111]],null,NERO); });
    k.fascia(m,[.052,.104],[.030,.1075],VERN,[0,1],10); k.mozzo(m,.030,.104,.025,.116,VERNS,10); }},
  /* lo stesso coupé turbo, anni '90, col cerchio scomposto: un disco pieno al centro da cui partono cinque razze larghe che si stringono verso il labbro (a punta tronca, in cima larghe il 40% che alla base: a punta sembrerebbe una stella),
     cinque vani scuri a goccia tra l'una e l'altra, e un labbro argento chiaro, più in alto delle razze, con la fila di bulloncini.
     Il labbro sta nel pezzo opaco: in quello lucido rifletterebbe il cielo e da lontano sembrerebbe azzurro. Bulloni più grossi del vero, se no spariscono */
  tazzina:{nome:'Tazzina',detto:'cinque razze a coppetta in fondo a un labbro d\'argento: ristretto, col turbo',fa(k){ const o=k.opaco, LABBRO=0xd8dce0;
    /* PROFONDITÀ: il labbro è il punto più in fuori (z 0,110), le razze stanno 9 cm più in dentro (z 0,026-0,016), circa il 35% della larghezza della gomma.
       In mezzo la parete del canale, argento più scuro del labbro (è in ombra), e il fondo grigio scuro: nero, a 1,5× di tre quarti il barile mangiava il cerchio.
       Le razze sono larghe (al mozzo quasi due terzi del giro, al labbro più di un terzo) e in fondo risalgono a saldarsi sulla parete: tra l'una e l'altra restano
       cinque gocce scure, e la faccia è per due terzi argento pieno, come quella vera */
    k.canale({zf:-.030,ri:.177,col:LABBRO,pz:o,dentro:0xa6abb2,fondo:0x34383e,filo:LABBRO,z:.110});
    k.fascia(o,[.100,-.030],[.100,.026],VERNS,[1,0]); k.fascia(o,[.100,.026],[.045,.032],VERN,[.15,1]);      // il disco al centro, con la sua parete: è lì che le gocce finiscono strette
    /* faccia della razza piana (un piano storto, a ventaglio, la faceva sembrare una girandola); in fondo uno scivolo a parte che risale sulla parete: la saldatura */
    ripeti(5,t=>{ k.lastra(o,t,[[.095,-.040,.026],[.163,-.046,.017],[.163,.046,.017],[.095,.040,.026]],-.030,VERN,VERNS,[3]); k.lastra(o,t,[[.163,-.046,.017],[.1772,-.047,.042],[.1772,.047,.042],[.163,.046,.017]],-.030,VERN,VERNS,[0,2]); });
    k.mozzo(o,.045,.030,.040,.040,VERN,10); k.mozzo(k.lucido,.024,.038,.020,.052,LUCIDO,10); k.dadi(5,.064,.034,.0075,GRAFITE,o); k.dadi(15,.1885,.1115,.0048,GRAFITE,o); }},
  /* coupé americano arancione: dieci pale dritte e sottili, filo lucido e fianchi neri */
  turbina:{nome:'Turbina',detto:'dieci pale dritte, da inseguimento sullo sterrato',fa(k){ const m=k.lucido; k.canale({zf:.030,ri:.184,col:LUCIDO,dentro:FERRO});
    ripeti(10,t=>k.razza(m,t,.080,.0075,.100,.186,.0095,.107,.03,LUCIDO,FERRO)); k.fascia(m,[.090,.030],[.088,.103],FERRO,[1,0],20); k.fascia(m,[.088,.103],[.072,.103],LUCIDO); k.fascia(m,[.072,.103],[.070,.085],FERRO,[-1,0],20);
    k.tondo(k.opaco,.0715,.086,NERO); k.mozzo(m,.026,.086,.019,.119,LUCIDO,8); k.dadi(5,.048,.100,.010,LUCIDO); }},
  /* regina dei rally anni '90: bianco, due corone di finestre e il centro incassato. È quello delle foto del 1992 sulla terra */
  colapasta:{nome:'Colapasta',detto:'bianco, due giri di finestrelle: rally, primi anni novanta',fa(k){ const o=k.opaco, N=18; k.canale({zf:.040,ri:.191,col:BIANCO,pz:o,dentro:0x6e6d68});
    /* misure prese raddrizzando la ruota nella foto del 1992: 18 razze dritte; finestre dentro lunghe e strette, fuori corte e larghe; in mezzo un anello sottile. I fianchi sono più scuri del vero: da lontano le finestre devono restare buchi, non grigio su bianco */
    ripeti(N,t=>{ k.razza(o,t,.090,.0088,.104,.142,.0108,.104,.04,BIANCO,0x55544f); k.razza(o,t,.152,.0084,.104,.193,.0088,.108,.04,BIANCO,0x55544f); });
    k.fascia(o,[.155,.1048],[.139,.1048],BIANCO,[0,1],18); k.fascia(o,[.155,.1048],[.155,.085],0x55544f,[1,0],18);
    k.fascia(o,[.093,.04],[.093,.1048],0x55544f,[1,0],18); k.fascia(o,[.093,.1048],[.082,.1048],BIANCO,[0,1],18); k.fascia(o,[.082,.1048],[.054,.078],0xd2d1cb,[-1,.7],18); k.tondo(o,.0545,.0782,0xb4b3ad,18); k.mozzo(o,.016,.078,.014,.090,NERO,6); k.dadi(5,.036,.088,.0095,NERO,o); }},
  /* prototipo di durata: quindici razze sottili color grafite e un dado solo al centro. Il tappo è acceso, come quello dei meccanici */
  ombrello:{nome:'Ombrello',detto:'quindici stecche di grafite e un dado solo, da ventiquattr\'ore',fa(k){ const m=k.lucido; k.canale({zf:.020,ri:.197,col:GRAFITE,dentro:FERRO,filo:LUCIDO});
    ripeti(15,t=>k.razza(m,t,.048,.0085,.084,.199,.0070,.107,.04,0x7b8089,NERO)); k.mozzo(m,.056,.02,.054,.088,GRAFITE,15); k.mozzo(m,.036,.085,.031,.112,LUCIDO,6); k.mozzo(k.opaco,.018,.11,.014,.122,FLUO,6); }},

  /* ---- i classici ---- */
  otto:{nome:'Margherita',detto:'otto petali corti: salite, prati e utilitarie cattive',fa(k){ const m=k.opaco; k.canale({zf:.045,ri:.166,col:VERN,pz:m,z:.107});
    ripeti(8,t=>{ k.costola(m,t,.050,.015,.100,.105,.0255,.103,.012,.05,VERN,VERNS); k.costola(m,t,.105,.0255,.103,.170,.0200,.100,.012,.05,VERN,VERNS); }); k.mozzo(m,.062,.05,.058,.107,VERN,8); k.mozzo(m,.022,.105,.018,.121,VERNS,8); k.dadi(4,.040,.117,.009,LUCIDO,k.lucido); }},
  stella:{nome:'Sceriffo',detto:'cinque razze che si allargano verso il bordo lucido: accelerazioni al semaforo',fa(k){ const m=k.lucido; k.canale({zf:.020,ri:.188,col:LUCIDO,dentro:LUCIDO});
    ripeti(5,t=>{ k.costola(m,t,.035,.022,.104,.110,.0340,.094,.013,.03,0xb4b9c1,SCURO); k.costola(m,t,.110,.0340,.094,.186,.0510,.066,.013,.03,0xb4b9c1,SCURO); }); k.mozzo(m,.050,.03,.046,.108,SCURO,10); k.mozzo(m,.024,.105,.020,.127,LUCIDO,8); k.dadi(5,.036,.119,.0085,LUCIDO); }},
  petali:{nome:'Cinque foglie',detto:'foglie lucide su fondo nero, da coupé col motore dietro',fa(k){ const m=k.lucido, o=k.opaco; k.canale({zf:.040,ri:.180,col:LUCIDO,dentro:SCURO});
    ripeti(5,t=>{ k.lastra(o,t,[[.03,-.022,.088],[.120,-.056,.088],[.164,-.068,.084],[.179,0,.084],[.164,.068,.084],[.120,.056,.088],[.03,.022,.088]],.045,NERO,BUIO,[6]);
      k.lastra(m,t,[[.030,-.0185,.106],[.150,-.056,.103],[.167,-.049,.102],[.174,0,.102],[.167,.049,.102],[.150,.056,.103],[.030,.0185,.106]],.085,LUCIDO,SCURO,[6]); });
    k.mozzo(o,.084,.045,.080,.0895,NERO,20); k.mozzo(m,.036,.09,.032,.114,ARGENTO,10); k.dadi(5,.064,.0945,.0095,VERNS); }},
  rete:{nome:'Rete da pesca',detto:'maglia dorata e bordo a specchio: berlina ribassata, anni ottanta',fa(k){ const m=k.lucido, N=16, s=GIRO/N; k.canale({zf:.030,ri:.178,col:LUCIDO,dentro:LUCIDO});
    const barra=(a,b,z0,z1)=>{ const w=.0046, u=k.R(a,.048,z0), v=k.R(b,.180,z1), dx=v[0]-u[0], dy=v[1]-u[1], n=Math.hypot(dx,dy), q=[-dy/n*w,dx/n*w], A=[u[0]-q[0],u[1]-q[1],z0], B=[v[0]-q[0],v[1]-q[1],z1], C=[v[0]+q[0],v[1]+q[1],z1], D=[u[0]+q[0],u[1]+q[1],z0], giu=p=>[p[0],p[1],.05];
      k.faccia(m,[A,B,C,D],ORO); k.faccia(m,[A,B,giu(B),giu(A)],0x7a5a1c,[-q[0],-q[1],0]); k.faccia(m,[D,C,giu(C),giu(D)],0x7a5a1c,[q[0],q[1],0]); };
    ripeti(N,t=>{ barra(t-s*1.25,t+s*1.25,.102,.086); barra(t+s*1.25,t-s*1.25,.1005,.0845); }); k.mozzo(m,.058,.05,.054,.106,ORO,16); k.mozzo(m,.036,.10,.030,.122,LUCIDO,6); k.dadi(10,.1935,.1135,.0052,ORO); }},
  gettoni:{nome:'Telefono a disco',detto:'cinque buchi tondi: componi il numero e parti',fa(k){ const m=k.opaco; k.canale({zf:.030,ri:.190,col:VERN,pz:m,dentro:VERNS});
    /* ogni buco sta nel suo spicchio di disco: dal centro del buco tiro dei raggi e unisco il cerchio al bordo dello spicchio. Gli spigoli dello spicchio sono raggi obbligati, se no resterebbero fessure */
    const r0=.040, r1=.193, rc=.122, rh=.045, z=r=>.112-.06*Math.max(0,r-.08), G=Math.PI/5;
    ripeti(5,t=>{ const sp=[[r0*Math.cos(G),-r0*Math.sin(G)],[r1*Math.cos(G),-r1*Math.sin(G)],[r1*Math.cos(G/2),-r1*Math.sin(G/2)],[r1,0],[r1*Math.cos(G/2),r1*Math.sin(G/2)],[r1*Math.cos(G),r1*Math.sin(G)],[r0*Math.cos(G),r0*Math.sin(G)]];
      const ang=(x,y)=>Math.atan2(y,x-rc), A=sp.map(p=>[ang(...p),p]); for(let i=0;i<10;i++){ const a=-Math.PI+(i+.5)*GIRO/10; if(A.some(q=>Math.abs(q[0]-a)<.2)) continue; const c=Math.cos(a), s=Math.sin(a); let d=9;
        for(let j=0;j<sp.length;j++){ const [ax,ay]=sp[j],[bx,by]=sp[(j+1)%sp.length], ex=bx-ax, ey=by-ay, den=c*ey-s*ex; if(Math.abs(den)<1e-9) continue; const u=((ax-rc)*ey-ay*ex)/den, v=((ax-rc)*s-ay*c)/den; if(u>0&&v>=-1e-6&&v<=1+1e-6) d=Math.min(d,u); } A.push([a,[rc+c*d,s*d]]); }
      A.sort((p,q)=>p[0]-q[0]); A.forEach(([a,p],i)=>{ const [b,q]=A[(i+1)%A.length], h=(x,c,s)=>[rc+c*x,s*x], C=[Math.cos(a),Math.sin(a)], D=[Math.cos(b),Math.sin(b)], u=h(rh,...C), v=h(rh,...D), U=h(rh+.009,...C), V=h(rh+.009,...D), su=(w,q=0)=>k.P(t,w[0],w[1],z(Math.hypot(...w))+q), giu=w=>k.P(t,w[0],w[1],.03), mm=k.P(t,rc,0,0), c=k.P(t,(u[0]+v[0])/2,(u[1]+v[1])/2,0);
        k.faccia(m,[su(U),su(p),su(q)],VERN); k.faccia(m,[su(U),su(q),su(V)],VERN); k.faccia(m,[su(u,.005),su(U),su(V),su(v,.005)],0xe9ecf0); k.faccia(m,[su(u,.005),su(v,.005),giu(v),giu(u)],VERNS,[mm[0]-c[0],mm[1]-c[1],0]); }); });
    k.mozzo(m,.046,.105,.040,.118,VERN,20); k.mozzo(m,.022,.117,.019,.124,VERNS,12); }},
  fili:{nome:'Bicicletta',detto:'raggi di filo e galletto da svitare a martellate',fa(k){ const m=k.lucido; k.canale({zf:.015,ri:.190,col:LUCIDO,dentro:ARGENTO});
    /* ogni raggio è un filo a due falde: quattro triangoli. Veri sarebbero 72 e sottili un dito: qui 36, più grossi, se no da lontano sparirebbero */
    const filo=(a,b,r0,z0,r1,z1,w)=>{ const u=k.R(a,r0,z0), v=k.R(b,r1,z1), dx=v[0]-u[0], dy=v[1]-u[1], n=Math.hypot(dx,dy), q=[-dy/n,dx/n]; for(const s of [-1,1]) k.faccia(m,[[u[0]+q[0]*w*s,u[1]+q[1]*w*s,z0-w],[v[0]+q[0]*w*s,v[1]+q[1]*w*s,z1-w],v,u],LUCIDO,[q[0]*s,q[1]*s,1]); };
    ripeti(12,t=>{ filo(t-.36,t+.36,.036,.104,.191,.072,.0042); filo(t+.36,t-.36,.036,.102,.191,.070,.0042); filo(t+.26,t+.26+GIRO/24,.050,.050,.191,.094,.0042); });
    /* mozzo in vista, e sopra il galletto a due alette corte */
    k.mozzo(m,.054,.02,.050,.06,ARGENTO,12); k.mozzo(m,.046,.05,.038,.106,ARGENTO,12); k.mozzo(m,.024,.10,.018,.126,LUCIDO,8); for(const a of [.4,.4+Math.PI]) k.lastra(m,a,[[.012,-.016,.119],[.046,-.010,.124],[.052,.006,.124],[.044,.013,.122],[.012,.016,.119]],.107,LUCIDO,SCURO); }},
  venti:{nome:'Venti stecche',detto:'raggiera fitta e sottile, da granturismo in autostrada',fa(k){ const m=k.lucido; k.canale({zf:.030,ri:.199,col:ARGENTO,z:.107});
    ripeti(20,t=>k.razza(m,t,.044,.0055,.110,.201,.0068,.106,.04,LUCIDO,SCURO)); k.mozzo(m,.052,.03,.048,.112,ARGENTO,20); k.mozzo(k.opaco,.020,.11,.017,.118,0x1f3f7a,8); }},
  sei:{nome:'Bronzi',detto:'sei razze forgiate color bronzo: giapponesi, di notte',fa(k){ const m=k.lucido; k.canale({zf:.025,ri:.192,col:BRONZO,dentro:0x6b4420});
    ripeti(6,t=>{ k.razza(m,t,.035,.0215,.094,.150,.0165,.090,.03,BRONZO,0x5d3b1b); k.lastra(m,t,[[.150,-.0165,.090],[.194,-.038,.104],[.194,.038,.104],[.150,.0165,.090]],.03,BRONZO,0x5d3b1b,[1,3]); }); k.mozzo(m,.058,.03,.054,.0955,BRONZO,12); k.tondo(k.opaco,.022,.099,BUIO,10); k.dadi(5,.040,.105,.0085,LUCIDO); }},
  ventola:{nome:'Ventilatore',detto:'coperchio con le pale che tira l\'aria sui freni: un verso per lato',fa(k){ const o=k.opaco, m=k.lucido, N=20; k.canale({zf:.060,ri:.194,col:BIANCO,pz:o,dentro:0xb9b8b2});
    k.fascia(o,[.140,.116],[.085,.121],BIANCO,[.2,1]); k.fascia(o,[.085,.121],[.046,.104],BIANCO,[-.5,1]); k.fascia(o,[.140,.116],[.138,.06],0x8f8e88,[1,0]);
    /* ogni pala è storta: un bordo in fuori e uno in dentro, e la punta resta indietro rispetto al verso di marcia (la ruota destra, vista da fuori, gira in senso orario) */
    ripeti(N,t=>{ const a=GIRO/N, u=t+a*.55, q=[k.R(t,.139,.115),k.R(u,.139,.098),k.R(u+a*.75,.196,.094),k.R(t+a*.75,.196,.108)]; k.faccia(o,q,BIANCO); }); 
    k.tondo(o,.054,.095,BUIO,20); k.mozzo(m,.030,.10,.025,.119,ORO,6); ripeti(5,t=>k.lastra(o,t,[[.098,-.007,.1235],[.126,-.007,.121],[.126,.007,.121],[.098,.007,.1235]],null,0xd8232a)); }},
  piatto:{nome:'Padella',detto:'disco d\'alluminio liscio, da record sul lago salato',fa(k){ const m=k.lucido; k.fascia(m,[.216,.101],[.206,.110],LUCIDO,[1,1]); k.fascia(m,[.206,.110],[.160,.121],LUCIDO,[.2,1]); k.fascia(m,[.160,.121],[.090,.127],LUCIDO,[.1,1]); k.fascia(m,[.090,.127],[.030,.129],LUCIDO,[.05,1]); k.tondo(m,.030,.129,LUCIDO);
    /* liscio com'è non farebbe vedere se gira: le tre viti che lo tengono sono più grosse del vero */
    ripeti(3,t=>k.lastra(k.opaco,t,[[.164,0,.1265],[.176,-.013,.1245],[.188,0,.1215],[.176,.013,.1245]],.11,NERO)); }},
  tre:{nome:'Treppiede',detto:'quasi un disco: tre pale larghissime e tre feritoie ad arco. Turbo svedesi, anni ottanta',fa(k){ const o=k.opaco, N=18, a=GIRO/N; k.canale({zf:.035,ri:.196,col:LUCIDO,dentro:SCURO}); k.fascia(k.lucido,[.196,.102],[.180,.102],LUCIDO); k.fascia(k.lucido,[.180,.102],[.178,.035],SCURO,[-1,0]);
    /* disco bombato fino a raggio 0,122; da lì al bordo tre pale piene e tre aperture, 60 gradi per una */
    k.fascia(o,[.122,.100],[.046,.107],VERN,[.1,1],N);
    ripeti(N,(t,i)=>{ const u=t+a, c=t+a/2, d=[Math.cos(c),Math.sin(c),0], R=k.R; if(i%6<3){ k.faccia(o,[R(t,.122,.100),R(t,.181,.097),R(u,.181,.097),R(u,.122,.100)],VERN); return; }
      k.faccia(o,[R(t,.122,.100),R(u,.122,.100),R(u,.122,.035),R(t,.122,.035)],VERNS,d); for(const [q,v,e] of [[i%6===3,t,1],[i%6===5,u,-1]]) if(q) k.faccia(o,[R(v,.122,.100),R(v,.181,.097),R(v,.181,.035),R(v,.122,.035)],VERNS,[-Math.sin(v)*e,Math.cos(v)*e,0]); });
    k.mozzo(k.lucido,.074,.102,.064,.116,ARGENTO,18); }},
  /* bianco da compatta giapponese degli anni novanta: sei razze dritte e larghe che arrivano fino al bordo, filo lucido */
  cannelloni:{nome:'Cannelloni',detto:'bianchi, sei razze piene: trazione davanti e tangenziale di notte',fa(k){ const o=k.opaco; k.canale({zf:.035,ri:.192,col:BIANCO,pz:o,dentro:0x8a8984,filo:BIANCO});
    ripeti(6,t=>{ k.costola(o,t,.040,.032,.108,.193,.024,.100,.012,.05,BIANCO,0xb9b7b0); }); k.mozzo(o,.056,.06,.048,.118,BIANCO,12); k.mozzo(k.lucido,.024,.112,.018,.124,FERRO,8); k.dadi(5,.037,.121,.006,FERRO); }},
  /* compatta da rally in borghese, 1992: lo stesso disegno a due corone del Colapasta, ma argento e più carnoso. Misure prese raddrizzando la ruota in due foto vere (raggio del cerchio = 1):
     18 razze; finestre fuori da 0,70 a 0,88, larghe e quasi quadrate; dentro da 0,43 a 0,68, a goccia, perché la razza verso il centro si allarga; in mezzo una scodella coi cinque fori incassati */
  passino:{nome:'Passino',detto:'il Colapasta in borghese: argento, diciotto razze e il centro a scodella',fa(k){ const o=k.opaco, N=18, CHIARO=0xd3d6da, FIANCO=0x5d6168; k.canale({zf:.040,ri:.187,col:CHIARO,pz:o,dentro:0x777b82,filo:LUCIDO});
    ripeti(N,t=>{ k.razza(o,t,.088,.0118,.103,.145,.0092,.105,.04,CHIARO,FIANCO); k.razza(o,t,.149,.0078,.105,.189,.0088,.108,.04,CHIARO,FIANCO); });
    k.fascia(o,[.1530,.1056],[.1425,.1056],CHIARO,[0,1],18); k.fascia(o,[.1530,.1056],[.1530,.085],FIANCO,[1,0],18);
    k.fascia(o,[.093,.04],[.093,.1038],FIANCO,[1,0],18); k.fascia(o,[.093,.1038],[.082,.1038],CHIARO,[0,1],18); k.fascia(o,[.082,.1038],[.056,.084],0xb9bdc3,[-1,.8],18); k.tondo(o,.0565,.0842,0xaeb2b9,18);
    ripeti(5,t=>k.lastra(o,t,[[.0355,0,.0858],[.047,-.0115,.0858],[.0565,-.0055,.0865],[.0565,.0055,.0865],[.047,.0115,.0858]],null,NERO)); k.mozzo(k.lucido,.032,.083,.028,.099,FERRO,10,NERO); }},
  /* coupé rotativa giapponese, 1992: cinque bracci coi fianchi curvi. Misure dalle foto (raggio = 1): il centro pieno arriva a 0,40, i bracci si stringono fino a 0,65 e tornano ad allargarsi verso il bordo,
     dove finiscono un gradino sotto il labbro; bulloni a 0,27, tappo largo 0,17 */
  stellamarina:{nome:'Stella marina',detto:'cinque bracci curvi d\'argento: sta sul fondo e gira forte',fa(k){ const o=k.opaco, CHIARO=0xd3d6da, F=0x666b73; k.canale({zf:.022,ri:.191,col:CHIARO,pz:o,dentro:0x9a9fa6,fondo:0x17181b,filo:LUCIDO});
    /* faccia in un pezzo solo, come quella vera: cinque spicchi che si toccano spigolo contro spigolo. Con un disco appoggiato sopra i bracci le facce si accavallavano in schegge.
       [r lungo il braccio, mezza larghezza, z, quanto è bombato]: il primo punto è l'angolo dove due bracci vicini si incontrano */
    const G=Math.PI/5, rw=.086, B=[[rw*Math.cos(G),rw*Math.sin(G),.105,0],[.090,.0385,.1045,.002],[.110,.0320,.103,.005],[.136,.0280,.100,.006],[.166,.0275,.096,.006],[.192,.0320,.090,.004]];
    ripeti(5,t=>{ for(const s of [-1,1]){ B.slice(1).forEach((q,i)=>{ const p=B[i], u=[-Math.sin(t)*s*.4,Math.cos(t)*s*.4,1], e=k.P(t,p[0],s*p[1],p[2]), g=k.P(t,q[0],s*q[1],q[2]);
          k.faccia(o,[e,g,k.R(t,q[0],q[2]+q[3]),k.R(t,p[0],p[2]+p[3])],CHIARO,u); k.faccia(o,[e,g,k.P(t,q[0],s*q[1],.022),k.P(t,p[0],s*p[1],.022)],F,[-Math.sin(t)*s,Math.cos(t)*s,0]); });
        /* dal bordo della conca dei bulloni all'attacco del braccio */
        const c=[0,.5,1].map(x=>k.R(t+s*G*x,.060,.105)); k.faccia(o,[c[0],c[1],c[2],k.P(t,B[0][0],s*B[0][1],.105),k.R(t,B[0][0],.105)],CHIARO); } });
    k.fascia(o,[.060,.105],[.058,.096],F,[-1,.3],20); k.tondo(o,.0585,.0962,0xb4b8be,20);
    k.mozzo(o,.034,.095,.030,.108,CHIARO,12); k.dadi(5,.0470,.106,.0105,FERRO,k.lucido,0); }},
  /* da deserto: anello esterno avvitato (tiene la gomma anche sgonfia) con sedici bulloni, otto razze corte e nere */
  pentola:{nome:'Pentola a pressione',detto:'anello avvitato con sedici bulloni e razze nere: la gomma non scappa nemmeno se piange',fa(k){ const o=k.opaco, m=k.lucido, N0=0x2a2c31, N1=0x17181b; k.canale({zf:.030,ri:.172,col:0xd2a659,pz:o,dentro:N1,z:.114,filo:0xd2a659});
    ripeti(16,t=>k.lastra(m,t,[[.184,-.008,.121],[.198,-.008,.121],[.198,.008,.121],[.184,.008,.121]],.112,LUCIDO,SCURO)); ripeti(8,t=>k.razza(o,t,.045,.017,.098,.174,.024,.088,.04,N0,N1)); k.mozzo(o,.066,.04,.056,.108,N0,12); k.mozzo(m,.030,.10,.024,.126,ARGENTO,8); k.dadi(6,.045,.112,.006,LUCIDO); }},
  /* magnesio fuso da corsa americana, anni sessanta: sei finestre a fagiolo tra sei razze che si allargano ai due capi, canale lucido profondo, galletto a tre alette */
  fagioli:{nome:'Pasta e fagioli',detto:'magnesio fuso, sei finestre a fagiolo e galletto a tre alette: V8 e niente tetto',fa(k){ const o=k.opaco, m=k.lucido, MG=0xa9adb3, MGS=0x5d6269; k.canale({zf:.020,ri:.178,col:LUCIDO,dentro:SCURO});
    ripeti(6,t=>{ k.lastra(o,t,[[.060,-.032,.086],[.105,-.019,.080],[.135,-.021,.074],[.178,-.052,.066],[.178,.052,.066],[.135,.021,.074],[.105,.019,.080],[.060,.032,.086]].map(([r,l,z])=>[r,l,z]),.02,MG,MGS,[3,7]); });
    k.fascia(m,[.184,.066],[.170,.068],MG); k.mozzo(o,.068,.03,.062,.090,MG,12); k.mozzo(m,.030,.088,.024,.112,LUCIDO,8); for(let i=0;i<3;i++) k.lastra(m,i*GIRO/3+.3,[[.012,-.012,.110],[.050,-.010,.119],[.056,.004,.119],[.046,.012,.117],[.012,.013,.110]],.098,LUCIDO,SCURO); }},
};

/* IL CERCHIO DI SERIE DI OGNI AUTO. Anche di auto che in questa copia del gioco possono non esserci ancora: qui un nome in più non fa danni.
   Classica, Corta e Lunga non imitano un'auto precisa: la Classica tiene quello di sempre, la Corta ha gli otto petali delle piccole da salita, la Lunga la stella delle granturismo col motore grosso */
export const DI_SERIE={classica:'razze5',corta:'otto',lunga:'stella',cavilli:'scodella',merenders:'forchettoni',catorcham:'fionda',porchetta:'tazzina',generale:'turbina',orecchia:'ombrello',capitone:'stella',anguilla:'stella',alice:'sei',polpetta:'cannelloni',cinghiale:'pentola',caffettiera:'tazzina',tramezzino:'turbina',nduja:'razze5',bisciola:'fagioli',mazzancolla_rotante:'stellamarina',delizia_integrale:'passino'};

export const cerchioValido=c=>typeof c==='string'&&Object.hasOwn(CERCHI,c);
export const cerchioSerie=auto=>Object.hasOwn(DI_SERIE,auto)?DI_SERIE[auto]:'razze5';
/* scelta = {auto, cerchio} o null (stato.cerchio). Vale solo per l'auto su cui è stata fatta: per questo un avversario con la TUA auto porta il tuo cerchio, e uno con un'altra il suo */
export const cerchioDi=(auto,scelta)=>scelta&&scelta.auto===auto&&cerchioValido(scelta.cerchio)?scelta.cerchio:cerchioSerie(auto);
/* una scelta letta da un salvataggio, o null se è vecchio, rovinato o di un'altra auto */
export const sceltaLetta=(auto,cerchio)=>cerchioValido(cerchio)?{auto,cerchio}:null;

/* riempie i due pezzi della ruota. chiave sconosciuta = cinque razze */
export function disegnaCerchio(chiave,lato,pezzi){ const k=attrezzi(lato,pezzi); CERCHI[cerchioValido(chiave)?chiave:'razze5'].fa(k); retro(k); }
