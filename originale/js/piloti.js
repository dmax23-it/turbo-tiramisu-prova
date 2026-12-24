import { stato } from './stato.js';
import { P, resistenza, fondo } from './parametri.js';
import { N, CL, TAN, CURV, RCURV, RL, HALF, scivola, CORSIA, OSTACOLI, LARGHE } from './pista.js';
import { car, input, idxDi, sterzoPieno, nuovaAuto, conAuto, step } from './fisica.js';
import { profiloPer, presaCalcolata } from './assistenza.js';
import { marciaPer, giriA, spintaA } from './motore.js';

/* =====================================================================
   PILOTI: chi guida le altre auto
   Non è una rete neurale: ogni decisione si può leggere (il pannello Gara mostra i punteggi dal vivo). Tre passaggi, come una persona:
   1) GUARDA  chi c'è intorno, con un ritardo (riflessi)
   2) DECIDE  10 volte al secondo dà un punteggio a ogni mossa possibile e sceglie la più alta. Il carattere cambia i punteggi
   3) GUIDA   trasforma la mossa in sterzo, gas e freno. Usa gli stessi comandi che hai tu e la stessa fisica: se esagera si gira davvero
   Nessun trucco: un pilota non riceve grip, potenza o spinte in più, e non ti aspetta se resti indietro.
   ===================================================================== */

/* CARATTERI, da 0 a 1, tutti sui cursori:
   velocita   quanto va vicino al limite della sua auto
   aggressivita  quanto poco spazio gli basta per attaccare, e quanto stacca tardi quando lo fa
   difesa     quanto chiude la porta a chi arriva da dietro
   precisione quanto poco sbaglia linea e punto di frenata
   riflessi   quanto presto si accorge di quello che fanno gli altri (da 0,35 a 0,08 secondi)
   freddezza  quanto poco sbaglia con qualcuno attaccato dietro */
export const TRATTI={velocita:'Velocità',aggressivita:'Aggressività',difesa:'Difesa',precisione:'Precisione',riflessi:'Riflessi',freddezza:'Sangue freddo'};
const ch=(nome,detto,col,acc,v,a,d,p,r,f)=>({nome,detto,col,acc,velocita:v,aggressivita:a,difesa:d,precisione:p,riflessi:r,freddezza:f});
export const PILOTI=[
  ch('Nina','la più veloce',            '#f26b21','#16171a',.95,.60,.50,.90,.90,.90),
  ch('Bruno','il bulldozer',            '#1f8f4d','#f4f2ec',.82,.98,.80,.50,.60,.60),
  ch('Olga','il muro',                  '#8a3fd1','#f4f2ec',.76,.30,1.0,.85,.80,.90),
  ch('Dario','testa calda',             '#e2412f','#16171a',.92,.85,.40,.45,.80,.20),
  ch('Iris','la ragioniera',            '#e9e6de','#2f6fe0',.84,.20,.30,1.0,.70,.95),
  ch('Tito','alla prima gara',          '#33b8c9','#16171a',.45,.35,.20,.35,.35,.30),
  ch('Vera','la completa',              '#ff6fae','#16171a',.88,.70,.70,.80,.85,.80),
];
export const DI_SERIE=PILOTI.map(p=>({...p}));
export const MOSSE={linea:'Traiettoria',scia:'Stare in scia',interno:'Attacco interno',esterno:'Attacco esterno',incrocio:'Incrocio',difesa:'Chiudere la porta',cedere:'Lasciare spazio'};

const serra=(x,a,b)=>Math.max(a,Math.min(b,x)), giro=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const distanza=(da,a)=>((a-da)%N+1.5*N)%N-N/2;      // metri di pista da "da" ad "a": positivo = davanti

/* DOVE È UN'AUTO sulla pista: s = metri lungo la linea centrale, lat = metri di lato (+ = sinistra) */
export function dove(A){ const i=idxDi(A), c=A.car, dx=c.x-CL[i][0], dy=c.y-CL[i][1], t=TAN[i]; return {i,s:i+dx*t[0]+dy*t[1],lat:dy*t[0]-dx*t[1]}; }

/* CORSIE. La velocità giusta dipende da dove passi: all'interno la curva è più stretta. Per ogni auto calcolo il limite metro per metro sulla traiettoria ideale
   e su cinque corsie parallele; quando il pilota è fuori dalla traiettoria usa quello della corsia in cui sta */
const CORSIE=5; let LATO=null, perPista=null, fatti=[];
export const margine=()=>HALF-1.25;
/* e metro per metro, dove la strada cambia larghezza: conta il punto più stretto dei prossimi 60 m, così ci si infila per tempo */
export const margineA=i=>{ if(!LARGHE) return margine(); let m=1e9; for(let k=0;k<=60;k+=4) m=Math.min(m,LARGHE[(i+k)%N]); return m-1.25; };                            // fin dove può stare il baricentro senza mettere le ruote fuori
function preparaPista(){ if(perPista===CL) return; perPista=CL; fatti=[]; LATO=RL.map((p,i)=>(p[1]-CL[i][1])*TAN[i][0]-(p[0]-CL[i][0])*TAN[i][1]); }
/* TENUTA VERA. Il conto delle velocità (assistenza.js) stima la tenuta in curva con una formula: 0,85 · grip · quello che si perde col peso che passa fuori.
   La Classica tiene davvero il 17% più della formula, e quel margine la teneva in pista. Per altre auto il margine è molto più piccolo:
   misurato sul piazzale, il Sergente Qui tiene solo il 5% più della formula, la Porchetta il 7% a 100 km/h, l'Orecchietta il 2% (peso dietro, gomme dietro più larghe di quelle davanti,
   barre e molle che caricano di più un assale: la formula non li vede). Gli avversari seguivano il conto alla lettera ed erano al limite vero: sul Muggito e ad Acqua Rossa uscivano 40-70 volte in due giri.
   Qui, a inizio gara, ogni auto fa la prova che fa Guido Stig sul piazzale: velocità costante, volante che si chiude piano in RAMPA secondi,
   e si tiene la forza laterale più alta che regge (media mobile, finché non va di traverso oltre 15°). Due velocità, conta la peggiore.
   Si fa con un'auto di prova uguale (stesso P) e con il piazzale acceso solo per lei: la pista, le altre auto e te non se ne accorgono.
   Costa circa un decimo di secondo per modello, una volta sola: il risultato resta da parte finché l'auto non cambia */
const PROVA=[100,160], RAMPA=10, HZ=240;
let tenute=[];
export function tenutaVera(){      // con l'auto montata: usa il suo P. Restituisce le g misurate e il rapporto vero/formula, il più basso tra le velocità
  const chiave=JSON.stringify(P); let t=tenute.find(q=>q.chiave===chiave); if(t) return t;
  const g=[], rapporti=[];
  for(const kmh of PROVA){ const B=nuovaAuto({...P}); let best=0;
    conAuto(B,()=>{ const era=stato.mode; stato.mode='piazzale';
      try{ Object.assign(car,{x:0,y:0,h:0,z:0,vz:0,vx:kmh/3.6,vy:0,air:false,rdOK:false,ap:0,apr:0,airT:0,airH:0}); let m=0, gas=0, fr=0;
        for(let n=0;n<(RAMPA+.5)*HZ;n++){ const sp=Math.hypot(car.vx,car.vy), d=kmh-sp*3.6, rampa=Math.max(0,n/HZ-.5)/RAMPA;
          /* gas e freno per tenere la velocità, mossi gradualmente come fa un piede (da 0 a fondo in 0,12 s) */
          gas+=serra((d>0?Math.min(1,d*.15+.1):0)-gas,-1/(.12*HZ),1/(.12*HZ)); fr+=serra((d<-3?Math.min(.5,-d*.05):0)-fr,-1/(.12*HZ),1/(.12*HZ));
          input.gas=gas; input.brake=fr; input.left=rampa; input.right=0; input.hand=0; step(1/HZ);
          const beta=sp>2?Math.abs(giro(Math.atan2(car.vy,car.vx)-car.h)):0; m=m*.98+Math.abs(B.tel.ay||0)/9.81*.02;
          if(rampa>0&&m>best&&beta<15/57.3) best=m; } }
      finally{ stato.mode=era; } });
    g.push(+best.toFixed(3)); rapporti.push(best/presaCalcolata(kmh/3.6)); }
  t={chiave,g,rapporto:Math.min(...rapporti)}; tenute.push(t); if(tenute.length>16) tenute.shift(); return t; }

export function profiliAuto(presa=1){      // da chiamare con l'auto montata (conAuto): usa il suo P. presa = quota della tenuta vera da usare in curva e in frenata (pannello Gara)
  /* il conto delle velocità si fa con la tenuta vera dell'auto per la quota scelta: per la formula vuol dire moltiplicarla per rapporto × presa */
  preparaPista(); const ten=tenutaVera(), k=ten.rapporto*presa, chiave=JSON.stringify(P)+'|'+k; let f=fatti.find(q=>q.chiave===chiave); if(f) return f;
  f={chiave,tenuta:ten,k,veraG:Math.min(...ten.g)*9.81,linea:profiloPer(undefined,undefined,undefined,k),corsie:[]}; const W=margine();
  for(let c=0;c<CORSIE;c++){ const L=-W+2*W*c/(CORSIE-1), K=new Float64Array(N), D=new Float64Array(N); for(let i=0;i<N;i++){ const q=Math.max(.25,1-CURV[i]*L); K[i]=CURV[i]/q; D[i]=q; } f.corsie.push(profiloPer(K,D,L,k)); }
  /* quanto accelera quest'auto a 0, 2, 4… m/s: spinta del motore nella marcia giusta (al massimo quello che tengono due ruote) meno rotolamento e aria */
  f.ali=(P.alaF+P.alaR)/(P.mass*9.81); f.lat=.85*(P.muF+P.muR)/2*P.tGrip*fondo()*9.81;
  f.acc=Array.from({length:56},(_,k)=>{ const v=2*k, m=marciaPer(v); return (Math.min(spintaA(giriA(v,m),m),P.mass*4.5)-resistenza(v))/P.mass; });
  fatti.push(f); if(fatti.length>16) fatti.shift(); return f; }
function limite(prof,i,lat){ i=(i%N+N)%N; const v=prof.linea[i], d=Math.abs(lat-LATO[i]), w=Math.min(1,d/2.5); if(w<.05) return v;
  const W=margine(), x=serra((lat+W)/(2*W),0,1)*(CORSIE-1), a=Math.min(CORSIE-2,x|0), c=prof.corsie[a][i]+(prof.corsie[a+1][i]-prof.corsie[a][i])*(x-a); return v*(1-w)+Math.min(c,v*1.02)*w; }

/* quanta spinta resta in curva: la gomma che già tiene l'auto di lato ne ha meno per spingerla avanti */
function resta(prof,i,lat,v){ const w=Math.min(1,Math.abs(lat-LATO[i])/2.5), k=RCURV[i]*(1-w)+CURV[i]/Math.max(.25,1-CURV[i]*lat)*w, u=v*v*k/(prof.lat*(1+prof.ali*v*v)); return Math.sqrt(Math.max(.04,1-u*u)); }

let seme=12345; const caso=()=>{ seme=seme*16807%2147483647; return seme/2147483647; };      // casuale ma ripetibile: la stessa gara si può rifare uguale
export const semina=s=>{ seme=1+Math.abs(Math.round(s))%2147483646; };
export const semeOra=()=>seme, rimettiSeme=s=>{ seme=s; };      // per il riavvolgimento: il caso dei piloti torna dov'era, così rifanno le stesse scelte

/* la testa di un pilota: cosa ha in mente adesso */
export const nuovaTesta=ca=>({ca,mossa:'linea',da:-9,punti:{},m:0,L:0,lato:0,mira:0,T:caso()*.1,errore:1,curva:-1,onda:caso()*6,vic:[],chiusa:-1,stima:{},croce:null,rit:0,ferme:-99,libera:0,frenato:false,coda:0,prof:null});

/* 1) GUARDA. Ogni auto tiene una memoria di dov'era negli ultimi istanti: il pilota vede gli altri com'erano "ritardo" secondi fa e li porta avanti a occhio
   con la velocità che avevano. Se qualcuno frena di colpo, se ne accorge solo dopo i suoi riflessi */
const MEM=32;
export function ricorda(A,t){ const q=dove(A), c=A.car, tg=TAN[q.i], o={t,s:q.s,lat:q.lat,v:c.vx*tg[0]+c.vy*tg[1],vl:-c.vx*tg[1]+c.vy*tg[0]}; const M=A.mem||(A.mem=[]); M.push(o); if(M.length>MEM) M.shift(); A.ora=o; A.ora.i=q.i; }
function guarda(A,auto,t){ const T=A.testa, rit=.35-.27*T.ca.riflessi, io=A.ora; T.vic.length=0;
  for(const B of auto){ if(B===A||!B.mem||!B.mem.length) continue; let o=B.mem[0]; for(const q of B.mem) if(q.t<=t-rit) o=q; else break;
    const e=Math.min(.5,t-o.t), ds=distanza(io.s,o.s+o.v*e); if(Math.abs(ds)<90) T.vic.push({B,ds,vl:o.vl,fila:Math.abs(o.lat-io.lat-LATO[((io.i+Math.round(distanza(io.s,o.s)))%N+N)%N]+LATO[io.i]),lat:o.lat+o.vl*e*.5,v:o.v,lun:(A.S.av+A.S.die+B.S.av+B.S.die)/2,lar:A.S.lar+B.S.lar}); } }

/* la prossima curva in cui si dovrà frenare: fra quanti metri è il punto più lento, da che parte gira, a che velocità si fa */
function prossimaCurva(prof,i,sp){ let k=0; while(k<320&&prof.linea[(i+k)%N]>=sp*.93) k+=4; if(k>=320) return null; while(k<420&&prof.linea[(i+k+4)%N]<prof.linea[(i+k)%N]) k+=4;
  const j=(i+k)%N; let g=0; for(let q=-12;q<=12;q+=3) g+=CURV[(j+q+N)%N]; return {d:k,j,verso:Math.sign(g)||1,v:prof.linea[j]}; }

/* IMMAGINA. Prima di buttarsi, un pilota si fa il film dei prossimi secondi: se mi sposto da quella parte, dove siamo tutti e due fra quattro secondi?
   Io e lui seguiamo il limite della corsia in cui siamo e acceleriamo quanto l'auto permette; se gli sono dietro e non di fianco, devo alzare il piede.
   lato: +1 o -1 = passo a sinistra o a destra, 0 = resto in coda. Restituisce i metri di vantaggio alla fine (negativo = ancora dietro) */
const FILM=28, FOTO=.15;
function immagina(T,io,o,lato,sep,k){
  const W=margineA(io.i), pr=T.prof, acc=v=>pr.acc[Math.min(55,Math.max(0,v)>>1)], su=T.stima[o.B.nome]||.97; let urto=0, s=0, v=io.v, l=io.lat, S=o.ds, V=o.v, L=o.lat, scarto=o.lat-LATO[((io.i+Math.round(o.ds))%N+N)%N]; const fermo=o.v<T.ferme;      // chi è quasi fermo resta lì: non devo immaginare che riparta
  for(let n=0;n<FILM;n++){ const i=(io.i+Math.round(s))%N, j=((io.i+Math.round(S))%N+N)%N, gap=S-s-o.lun; scarto*=.93;
    let lui=fermo?o.lat:serra(LATO[j]+scarto,-W,W), io1=lato?lui+lato*sep:LATO[i];
    if(lato&&gap<-o.lun*.3){ if(Math.abs(io1)>W){ io1=lato*W; lui=io1-lato*sep; } } else io1=serra(io1,-W,W);      // se gli sono già di fianco deve lasciarmi il posto, se no il posto finisce
    const q=serra(.14*v,.8,4)*FOTO, Q=serra(.14*V,.8,4)*FOTO; l+=serra(io1-l,-q,q); L+=serra(lui-L,-Q,Q);
    v=Math.min(v+acc(v)*resta(pr,i,l,v)*FOTO,Math.max(v-9*FOTO,limite(pr,i,l)*k)); if(!fermo) V=Math.min(V+acc(V)*resta(pr,j,L,V)*FOTO,Math.max(V-9*FOTO,limite(pr,j,L)*su)); if(gap>-o.lun*.3&&Math.abs(l-L)<o.lar+.05) v=Math.min(v,V+Math.max(-1,gap-1)*1.2);
    if(lato&&gap<.5&&gap>-o.lun&&Math.abs(l-L)<o.lar) urto=1;      // in quel punto mi chiuderebbe addosso
    s+=v*FOTO/Math.max(.4,1-CURV[i]*l); S+=V*FOTO/Math.max(.4,1-CURV[j]*L); }
  return s-S-urto*o.lun*.4; }

/* INCROCIO: la stessa traiettoria fatta TARDI metri dopo. Si entra più larghi, si tocca la corda più avanti e si esce più dritti, all'interno di chi sta ancora allargando */
const TARDI=11;

/* 2) DECIDE. Punti da 0 a 100 circa. Ogni riga dice perché una mossa piace di più o di meno */
function decidi(A,t,gara){
  const T=A.testa, ca=T.ca, io=A.ora, W=margineA(io.i), sp=Math.hypot(car.vx,car.vy), p={linea:50};
  let dav=null, die=null; for(const o of T.vic){ if(o.ds>0&&(!dav||o.ds<dav.ds)) dav=o; if(o.ds<=0&&(!die||o.ds>die.ds)) die=o; }
  const cu=prossimaCurva(T.prof,io.i,sp); T.cu=cu; T.dav=dav; T.die=die;
  /* sono più veloce di lui? In coda si va per forza alla sua velocità: conta quanto andrei a strada libera (T.libera, calcolata mentre guido).
     E la pazienza finisce: dopo qualche secondo bloccato dietro, un attacco vale di più */
  const chiude=dav?Math.max(io.v-dav.v,T.frenato?Math.min(5,T.libera-dav.v):-9):0; T.coda=T.frenato?Math.min(6,T.coda+.1):Math.max(0,T.coda-.04); const fame=T.coda/6*(10+22*ca.aggressivita);
  const vicino=dav&&dav.ds<9+sp*.55+Math.max(0,chiude-6)*1.6;      // in mezzo secondo gli sarei addosso
  T.corsia={};
  /* quanto va forte lui in curva? Me ne faccio un'idea guardandolo, quando è vicino al limite della sua corsia */
  if(dav&&dav.ds<60){ const q=dav.v/limite(T.prof,io.i+Math.round(dav.ds),dav.lat), e=T.stima[dav.B.nome]||.97; if(q>.88) T.stima[dav.B.nome]=e+.06*(serra(q,.8,1.05)-e); }
  if(vicino){
    const sullaMia=Math.abs(dav.lat-LATO[io.i])<dav.lar+.6; if(sullaMia) p.linea-=30+3*serra(chiude,0,6);
    p.scia=42+14*(1-ca.aggressivita)-2.5*serra(chiude,0,8);
    /* ATTACCO: serve posto di fianco, e deve riuscire: decide il film dei prossimi quattro secondi. Così si attacca dove c'è la staccata o l'uscita buona, non ovunque: un tentativo fallito costa 1-2 secondi */
    const posto=dav.lar+.75, sep=posto+.35*(1-ca.aggressivita)+serra(.09*(chiude-5),0,1.1), int=cu?cu.verso:(dav.lat>0?-1:1);
    /* dove sarà fra poco, non dov'è: chi sta davanti seguirà più o meno la traiettoria, e quella attraversa tutta la pista */
    const qui=Math.round(io.i+dav.ds), futuro=serra(dav.lat+(LATO[((qui+Math.round(dav.v*.6))%N+N)%N]-LATO[(qui%N+N)%N])*.7,-W,W), attacco=T.mossa==='interno'||T.mossa==='esterno';
    for(const [nome,lato] of [['interno',int],['esterno',-int]]){ const L=futuro+lato*sep, fuori=Math.abs(L)-W; if(fuori>0.5) continue;      // non c'è posto
      const esito=serra(immagina(T,io,dav,lato,sep,Math.min(1.03,(.86+.17*ca.velocita)*gara.bravura*(1+.05*ca.aggressivita)))/dav.lun,-2,1);      // in lunghezze d'auto: 1 = passato, 0 = affiancati, -1 = in coda
      let q=12+32*ca.aggressivita+fame*.6+22*esito+(dav.v<T.ferme?30:0)-14*Math.max(0,fuori);      // quasi fermo: non è un avversario da battere, è un ostacolo da aggirare, e lo aggirano tutti
      if(scivola(io.i)) q-=8; if(gara.t<6) q+=34;                                    // terra: prudenza. Al via il film non vale (sono tutti fermi): ci si infila dove c'è un buco
      for(const o of T.vic) if(o!==dav&&Math.abs(o.lat-L)<o.lar+.3&&o.ds>-o.lun-2&&o.ds<dav.ds+12) q-=40;      // lì c'è già un altro
      if(attacco) q+=lato===T.lato?(t-T.da<1.5?22:12):-12;      // cominciato da una parte, si finisce da quella parte: "interno" ed "esterno" si scambiano a ogni curva, il lato no
      p[nome]=q; T.corsia[nome]=serra(L,-W,W); } }
  /* INCROCIO: lui si è buttato all'interno, o ci arriva troppo forte: girerà stretto, uscirà piano e largo. Io resto largo, freno un filo prima, taglio dietro di lui
     e accelero mentre lui sta ancora girando. Una volta scelto si porta in fondo, fin oltre la curva. Serve mano ferma: conta la precisione */
  const cr=T.mossa==='incrocio'&&T.croce||(cu&&{j:cu.j,verso:cu.verso});
  if(cr&&dav&&dav.v>T.ferme&&dav.ds<dav.lun+12){ const manca=distanza(io.i,cr.j), dentro=(dav.lat-LATO[((io.i+Math.round(dav.ds))%N+N)%N])*cr.verso, lungo=dav.v/limite(T.prof,io.i+Math.round(dav.ds),dav.lat)-1, va=T.mossa==='incrocio';
    if(va?manca>-40:manca>15&&manca<80&&(dentro>1.2||lungo>.05)){ p.incrocio=(va?62:34)+14*ca.aggressivita+14*ca.precisione+fame*.5+5*serra(dentro,0,3); if(!va) T.croce=cr; } }
  /* DIFESA: qualcuno arriva da dietro e fra poco si frena. Mi sposto verso l'interno prima di lui, una volta sola per curva: zigzagare non è difendersi */
  if(die&&cu&&-die.ds<die.lun+14&&-die.ds>die.lun&&die.v>io.v-1.5&&cu.d<190&&cu.d>25&&(T.chiusa!==cu.j||T.mossa==='difesa')){ p.difesa=22+50*ca.difesa+3*serra(die.v-io.v,-2,5); T.corsia.difesa=cu.verso*W*(.35+.4*ca.difesa); }
  /* LASCIARE SPAZIO: ho uno di fianco. Non gli chiudo addosso, resto nella mia metà */
  /* di fianco vuol dire sovrapposti. Chi ce l'ho davanti a un palmo non è di fianco: prima anche lì ci si scansava, a metà tornante, e si perdeva mezzo secondo a giro */
  const fianco=T.vic.find(o=>o.ds>0?o.ds<o.lun:-o.ds<o.lun+.8&&(-o.ds<o.lun||Math.abs(o.lat-io.lat)>o.lar*.8)); T.fianco=fianco;
  if(fianco&&T.mossa!=='interno'&&T.mossa!=='esterno'&&T.mossa!=='incrocio'){ p.cedere=72; const lato=Math.sign(io.lat-fianco.lat)||1; T.corsia.cedere=serra(fianco.lat+lato*Math.max(fianco.lar+.9,Math.abs(io.lat-fianco.lat)),-W,W); }
  /* chi ha cominciato una mossa la porta avanti: senza questo premio cambierebbe idea dieci volte al secondo */
  const dura=t-T.da; if(p[T.mossa]!=null&&T.mossa!=='interno'&&T.mossa!=='esterno') p[T.mossa]+=dura<1.5?22:8;
  for(const k in p) p[k]+=(caso()-.5)*6*(1-ca.precisione);
  let m='linea'; for(const k in p) if(p[k]>p[m]) m=k;
  if(m!==T.mossa){ if(m==='difesa'&&cu) T.chiusa=cu.j; const c=m==='interno'||m==='esterno', era=T.mossa==='interno'||T.mossa==='esterno', l=T.corsia[m]>(dav?dav.lat:0)?1:-1; if(!(c&&era&&l===T.lato)) T.da=t; if(c) T.lato=l; T.mossa=m; }
  T.punti=p;
  /* ERRORI. A ogni curva nuova tira un dado: chi è poco preciso, o ha qualcuno attaccato e poco sangue freddo, ogni tanto stacca tardi. Poi ci pensa la fisica */
  if(cu&&Math.abs(distanza(T.curva<0?cu.j+99:T.curva,cu.j))>30&&cu.d<140){ T.curva=cu.j; const pressione=die&&-die.ds<14?1:0, prob=.22*(1-ca.precisione)+.30*pressione*(1-ca.freddezza); T.errore=caso()<prob?1.13+.17*caso():1; if(T.errore>1) A.errori=(A.errori||0)+1; }
  if(T.errore>1&&distanza(T.curva,io.i)>6) T.errore=1;      // passata la curva, l'errore è finito
}

/* quanto saremo scostati di lato fra un attimo: se lui mi sta tagliando la strada conta come se mi fosse già davanti */
const incrocia=(d,va)=>d*(d+va)<0?0:Math.min(Math.abs(d),Math.abs(d+va));

/* 3) GUIDA. Va chiamata con l'auto montata: scrive in input, come farebbe la tua tastiera */
export function guida(A,auto,t,dt,gara){
  const T=A.testa, ca=T.ca, io=A.ora, W=margineA(io.i), sp=Math.hypot(car.vx,car.vy), c=car;
  T.ferme=gara.t>6?5:-99;      // sotto questa velocità un'auto è un ostacolo. Al via no: lì sono tutti fermi e stanno per partire
  guarda(A,auto,t); if((T.T-=dt)<=0){ T.T+=.1; decidi(A,t,gara); }
  /* dalla mossa alla corsia. m = quanto seguo la mia corsia (1) invece della traiettoria (0). Ci si sposta di lato con calma: più in fretta le gomme non tengono */
  const L=T.corsia&&T.corsia[T.mossa], fuori=L!=null?1:0, passo=serra(.14*sp,.8,4)*dt;
  if(fuori){ if(T.m===0) T.L=io.lat; T.L+=serra(L-T.L,-passo,passo); T.m=Math.min(1,T.m+dt*2); } else T.m=Math.max(0,T.m-dt*(T.mossa==='scia'?1.2:.7));
  const avanti=6+sp*.6, j=(io.i+Math.round(avanti))%N;
  T.onda+=dt*.55; T.rit=serra((T.mossa==='incrocio'?TARDI:0)-T.rit,-8*dt,14*dt)+T.rit; let mira=LATO[(j-Math.round(T.rit)+N)%N]*(1-T.m)+T.L*T.m+Math.sin(T.onda)*.7*(1-ca.precisione);
  /* in curva si finisce sempre un po' più larghi della corsia scelta: chi guida se ne accorge e corregge */
  mira+=T.m*serra((LATO[io.i]*(1-T.m)+T.L*T.m-io.lat)*.7,-2.5,2.5);
  /* chi ho di fianco è un muro: qualunque cosa abbia deciso, non gli vado addosso */
  /* se ci stiamo avvicinando di lato mi scosto prima: la mano ci mette mezzo secondo a spostare l'auto */
  let stringe=0; for(const o of T.vic){ if(o.ds>o.lun+.1+Math.max(0,io.v-o.v)*.8||o.ds<-o.lun-1) continue; const lato=io.lat>=o.lat?1:-1, posto=o.lar+.5+.35*(1-ca.aggressivita)+serra((o.vl-io.vl)*lato*.7,0,2.2), lim=o.lat+lato*posto;
    if(Math.abs(io.lat-o.lat)<o.lar*.55&&o.ds>0) continue;      // ce l'ho davanti, non di fianco: lì si frena
    if((mira-lim)*lato<0){ mira=lim; } stringe=Math.max(stringe,(Math.abs(mira)-W-.5)); }
  mira=serra(mira,-W-.6,W+.6);
  /* OSTACOLI DA UN LATO SOLO: 90 m prima il pilota decide se passarci sopra. Conta il coraggio (aggressività e velocità), e un'auto lenta davanti nella corsia libera fa venire voglia di provarci.
     La scelta si fa una volta sola per passaggio e non si cambia a metà rampa */
  const ost=OSTACOLI.find(o=>o.scelta!==undefined&&io.i>=o.s-90&&io.i<o.fine+8);
  if(!ost) T.ost=null; else if(!T.ost||T.ost.o!==ost){ const davanti=T.vic.some(o=>o.ds>0&&o.ds<30&&o.v<io.v+1); T.ost={o:ost,sopra:.6*ca.aggressivita+.4*ca.velocita+(davanti?.15:0)+.12*Math.sin(T.onda*7)>ost.scelta}; }
  if(T.ost&&T.ost.sopra) mira=serra(mira,ost.da+1.1,ost.a-1.1);
  else if(CORSIA) mira=serra(mira,Math.max(CORSIA.lo[j],CORSIA.lo[io.i]),Math.min(CORSIA.hi[j],CORSIA.hi[io.i]));      // salti di lato (pista.js): attacchi e sorpassi restano nella corsia libera
  T.mira=mira;
  const tx=CL[j][0]-TAN[j][1]*mira-c.x, ty=CL[j][1]+TAN[j][0]*mira-c.y, vh=sp>2?Math.atan2(c.vy,c.vx):c.h, err=giro(Math.atan2(ty,tx)-vh), beta=giro(vh-c.h);
  const st=serra((err+beta)/Math.max(.02,sterzoPieno(err+beta)),-1,1);
  /* velocità giusta qui, per questa corsia. Il limite è calcolato con la quota «grip usato» della tenuta vera della sua auto (vedi TENUTA VERA, di serie l'80%).
     Il carattere "velocità" lo porta dall'86% al 103%; la bravura generale lo sposta per tutti */
  const attacca=T.mossa==='interno'||T.mossa==='esterno';
  let vt=limite(T.prof,io.i+3,io.lat)*(.86+.17*ca.velocita)*gara.bravura*T.errore*(attacca?1+.05*ca.aggressivita:T.mossa==='incrocio'&&T.croce&&distanza(io.i,T.croce.j)>0?.96:1);
  if(T.ost&&T.ost.sopra&&ost.kmh) vt=Math.min(vt,ost.kmh/3.6);
  if(stringe>0) vt*=1-Math.min(.3,stringe*.25);
  /* non tamponare: se ho qualcuno davanti nella mia corsia arrivo al massimo alla sua velocità, più quanto posso recuperare nei metri che restano: chi è aggressivo arriva più sotto, e da lì parte l'attacco.
     Se invece siamo già sovrapposti e scostati non freno: alzare il piede lì vuol dire regalare il sorpasso */
  T.libera=vt; T.frenato=false; for(const o of T.vic){ const libero=o.ds-o.lun; if(o.ds<=0||libero<-.8&&Math.abs(o.lat-io.lat)>o.lar*.8||libero>60||Math.min(incrocia(o.lat-io.lat,libero>0?(o.vl-io.vl)*.5:0),attacca||libero<0||o.v<T.ferme?99:o.fila)>o.lar+(attacca?.05:.25)) continue;
    const tiene=.9+1.6*(1-ca.aggressivita), v=libero<tiene?o.v-1.5*(tiene-libero):o.v<T.ferme?Math.sqrt(o.v*Math.abs(o.v)+2*(scivola(io.i)?3.2:5.5)*(libero-tiene)):o.v+Math.sqrt(2*(scivola(io.i)?.6:1)*(.4+ca.aggressivita)*(libero-tiene)); if(v<vt){ vt=Math.max(o.v<3&&L!=null&&Math.abs(L-o.lat)>o.lar?2.5:0,v); T.frenato=true; } }      // davanti a un'auto ferma non ci si ferma in coda: la si aggira a passo d'uomo
  const dv=vt-sp; input.left=Math.max(0,st); input.right=Math.max(0,-st); input.hand=0;
  input.gas=dv>0?Math.min(Math.abs(beta)>.12?.25:1,dv*.5):0; input.brake=dv<-.5&&sp>1.5?Math.min(1,-dv*.4):0;
  /* GAS IN CURVA. La gomma ha un grip solo, da dividere tra tenere l'auto di lato e spingerla avanti (cerchio d'attrito). Con tanta coppia (Sergente, Porchetta, Delizia)
     il gas pieno in curva fa mangiare la tenuta alle ruote motrici e l'auto allarga anche sotto la velocità giusta: misurato sulla rampa di Acqua Rossa, a 100 km/h con 125 consigliati.
     u = quanta tenuta vera sta già usando di lato (accelerazione laterale / tenuta misurata sul piazzale); r = quanta ne resta per spingere, sempre sul cerchio d'attrito.
     Il gas non supera r, a meno che le ruote motrici (la quota di peso che portano × tenuta × r) reggano anche di più: allora fino a lì. In rettilineo u = 0 e non cambia niente */
  { const G=T.prof.veraG, u=Math.min(1,Math.abs(A.tel.ay||0)/G), r=Math.sqrt(1-u*u), motrici=P.drive==='awd'?1:P.drive==='fwd'?P.wf:1-P.wf, pieno=Math.max(.5,T.prof.acc[Math.min(55,sp>>1)]);
    input.gas=Math.min(input.gas,Math.max(.1,Math.min(1,Math.max(r,r*G*motrici/pieno)))); }
  if(Math.abs(err)>1.3&&sp>4){ input.gas=0; input.brake=.6; }      // girato: prima si ferma, poi riparte
  stato.staccata=!!(T.cu&&T.cu.d<sp*2.5);
}
