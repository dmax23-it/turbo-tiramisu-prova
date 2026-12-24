import { stato, $, G3 } from './stato.js';
import { PISTA, CL, TAN, N } from './pista.js';
import { Hm } from './terreno.js';
import { car, tel, input, EV } from './fisica.js';
import { tras, chiediMarcia } from './motore.js';
import { P as PM, g, livello, URTI } from './parametri.js';      // PM: P qui è già la posa
import { lap, flash } from './cronometro.js';
import { inGara, gara } from './gara.js';
import { volumeGenerale } from './audio.js';
import { cam, solcoDi, PUFF, ZOLLE, SPARKS, segno, SEGNO_ABS, fumoRuote, fumoNuovo, muoviFumo, sprizza, muoviScintille } from './vista2d.js';
import { LUCE } from './vista3d.js';
import { attesaUI } from './interfaccia.js';

/* =====================================================================
   REPLAY: rivedere il giro con le telecamere della TV, e la telemetria sopra
   Mentre guidi, 60 volte al secondo si annota la POSA della tua auto: dov'è, come è girata e inclinata, ruote, comandi,
   velocità, marcia. Non una fotografia di tutta la fisica come il riavvolgimento (quella serve a RIPARTIRE): qui basta
   sapere come DISEGNARLA. Per questo il replay non rifà i conti della fisica e resta giusto anche se domani la fisica cambia.
   Quanto pesa: 41 numeri da 4 byte a campione, 60 al secondo = 10 kB al secondo; si tengono gli ultimi 5 minuti (3 MB). Più gli effetti (sotto): 3,7 kB al secondo, 1,1 MB.
   Riavvolgendo, i secondi annullati si buttano anche qui: il replay mostra quello che è successo davvero.
   Guardandolo, la fisica è ferma come in pausa (main.js) e non sa niente: si disegna la posa al posto dell'auto (vista3d.js
   legge stato.replay). Uscendo, tutto aspetta A o X come dopo un riavvolgimento.
   Le telecamere sono nei dati della pista (piste.js, «telecamere»): il replay c'è solo sulle piste che le hanno (Originale, Dossi e terra, Parabolica, Salti e curvone).
   In gara non c'è ancora: servirebbero anche le pose degli avversari.
   ===================================================================== */
const OGNI=4, MAX=60*300, K=41, R2D=180/Math.PI;
const BUF=new Float32Array(MAX*K), TT=new Float64Array(MAX), T0=new Float64Array(MAX);   // TT: quando; T0: quando è cominciato il giro in corso (-1 = nessun giro)
/* GLI EFFETTI (fumo, segni neri, schizzi, scintille). Nel replay la fisica è ferma: se non si annota cosa facevano le gomme, non nasce niente.
   Per ogni campione, accanto alla posa, si annota quanto serve a rifarli con le stesse regole del gioco (vista2d.js), non gli effetti già fatti:
   - EP (numeri con la virgola, 11 a campione): dove tocca ogni ruota (x, y; col motore 3D il punto vero, sul piano quello sotto la ruota), dove nascono le scintille (x, y), quanto forte la botta (0 = nessuna)
   - EB (byte, 18 a campione): per ogni ruota quanto striscia (×100), quanto è carica (×255), quanto scalda (kW), il fondo (+1; 0 = ruota in aria); poi pianale che striscia e motore 3D
   Si annotano i numeri GREZZI, non i risultati: se cambi i cursori dei segni o del fumo, il replay li rifà coi cursori nuovi.
   Quanto pesa in più: 11×4 + 18 = 62 byte a campione, 3,7 kB al secondo, 1,1 MB su 5 minuti (la posa resta 10 kB al secondo, 3 MB) */
const KP=11, KB=18, EP=new Float32Array(MAX*KP), EB=new Uint8Array(MAX*KB);
let botta=0, bottaT=-9, bottaP=[0,0];      // la botta più forte tra un campione e l'altro (la fisica fa 4 passi per campione) e dove è successa
let testa=0, n=0, passi=0, pistaRec=null;
const slot=i=>(testa-n+i+MAX*2)%MAX;            // i = 0 il campione più vecchio, n-1 il più recente
function svuota(){ n=0; testa=0; }

/* ---- REGISTRAZIONE: main.js la chiama dopo ogni passo della fisica. Legge e basta ---- */
/* dove nascono le scintille, con le stesse regole di updateSparks (vista2d.js): col motore 3D dove tocca la lamiera, sul piano al centro dell'assale che tocca */
function puntoScintille(o){ const D=car.b3?EV.floorP:null; if(D){ o[0]=D[0]; o[1]=D[1]; return; } const ax=EV.floorSide>0?car.a0||0:-(car.b0||0); o[0]=car.x+ax*Math.cos(car.h); o[1]=car.y+ax*Math.sin(car.h); }
export function registraPosa(){
  if(stato.replay) return;
  /* a ogni passo, non solo ogni 4: una botta dura un passo solo e tra un campione e l'altro andrebbe persa. Solo lettura, la fisica non se ne accorge */
  if(EV.hitT!==bottaT){ bottaT=EV.hitT; if((EV.hit||0)>botta){ botta=EV.hit; puntoScintille(bottaP); } }
  if(passi++%OGNI) return;
  if(!PISTA.telecamere||stato.mode!=='pista'||inGara()||!tel.out){ botta=0; if(n) svuota(); return; }
  if(pistaRec!==PISTA){ svuota(); pistaRec=PISTA; }
  const t=stato.simT;
  while(n&&TT[slot(n-1)]>=t-1e-9){ testa=(testa-1+MAX)%MAX; n--; }        // riavvolto: via i campioni del futuro annullato
  if(n){ const j=slot(n-1)*K; if(Math.hypot(BUF[j]-car.x,BUF[j+1]-car.y)>25) svuota(); }   // l'auto è saltata altrove (riparti): il replay ricomincia da qui
  const j=testa*K, B=car.b3, o=tel.out, v=Math.hypot(car.vx,car.vy);
  BUF[j]=car.x; BUF[j+1]=car.y; BUF[j+2]=car.h; BUF[j+3]=car.phi||0; BUF[j+4]=car.th||0; BUF[j+5]=car.delta||0;
  BUF[j+6]=car.z||0; BUF[j+7]=car.air?1:0; BUF[j+8]=car.ap||0; BUF[j+9]=car.zb||0;
  for(let i=0;i<4;i++){ BUF[j+10+i]=car.rd?car.rd[i]:0; BUF[j+22+i]=o[i].camber||0; BUF[j+26+i]=o[i].gira||0; }
  BUF[j+14]=B?1:0;
  if(B){ BUF[j+15]=B.p[0]; BUF[j+16]=B.p[1]; BUF[j+17]=B.p[2]; BUF[j+18]=B.q[0]; BUF[j+19]=B.q[1]; BUF[j+20]=B.q[2]; BUF[j+21]=B.q[3]; }
  BUF[j+30]=input.gas; BUF[j+31]=input.brake; BUF[j+32]=input.right-input.left; BUF[j+33]=v*3.6; BUF[j+34]=(tel.vx||0)<-.5&&input.gas<.05?-1:tras.m; BUF[j+35]=tras.giri;      // marcia e giri veri del cambio (motore.js), come li mostra il contagiri
  BUF[j+36]=stato.trackIdx; BUF[j+37]=lap.active?t-lap.t0:-1; BUF[j+38]=(tel.ay||0)/9.81; BUF[j+40]=(tel.ax||0)/9.81;
  { const b=car.h-Math.atan2(car.vy,car.vx); BUF[j+39]=v<2?0:Math.atan2(Math.sin(b),Math.cos(b))*R2D; }      // di quanto va di traverso, in gradi
  TT[testa]=t; T0[testa]=lap.active?lap.t0:-1;
  { const e=testa*KP, f=testa*KB, c=Math.cos(car.h), sn=Math.sin(car.h), loc=[[tel.a,stato.T/2],[tel.a,-stato.T/2],[-tel.b,stato.T/2],[-tel.b,-stato.T/2]];
    for(let i=0;i<4;i++){ const q=o[i], cp=B?q.cp:null, x=loc[i][0], y=loc[i][1];
      EP[e+2*i]=cp?cp[0]:car.x+x*c-y*sn; EP[e+2*i+1]=cp?cp[1]:car.y+x*sn+y*c;
      EB[f+4*i]=Math.min(255,Math.round((q.slit||0)*100)); EB[f+4*i+1]=Math.round(255*Math.min(1,(q.Fz||0)/(PM.mass*g*0.12)));
      EB[f+4*i+2]=Math.min(255,Math.round(Math.max(0,q.kW||0))); EB[f+4*i+3]=B&&!cp?0:Math.min(126,(q.terr||0)+1)+(q.pulsa?128:0); }      // +128 = l'ABS sta pulsando su questa ruota
    const striscia=stato.simT-EV.floorT<0.03;
    if(botta>0){ EP[e+8]=bottaP[0]; EP[e+9]=bottaP[1]; } else if(striscia){ const q=[0,0]; puntoScintille(q); EP[e+8]=q[0]; EP[e+9]=q[1]; }
    EP[e+10]=botta; botta=0; EB[f+16]=striscia?1:0; EB[f+17]=B?1:0; }
  testa=(testa+1)%MAX; if(n<MAX) n++;
}

/* ---- LA POSA a un istante qualsiasi: tra due campioni si va a metà strada (i campioni sono a 1/60 s, come lo schermo) ---- */
const posa={rd:[0,0,0,0],cambers:[0,0,0,0],gira:[0,0,0,0],b3:null,B3:{p:[0,0,0],q:[1,0,0,0]}};
function cerca(t){ let a=0, b=n-1; if(t<=TT[slot(0)]) return 0; if(t>=TT[slot(b)]) return b; while(b-a>1){ const m=(a+b)>>1; if(TT[slot(m)]<=t) a=m; else b=m; } return a; }
const angolo=(a,b,f)=>{ let d=b-a; d=Math.atan2(Math.sin(d),Math.cos(d)); return a+d*f; };
function posaA(t){
  const i=cerca(t), i2=Math.min(n-1,i+1), A=slot(i)*K, B=slot(i2)*K, dt=TT[slot(i2)]-TT[slot(i)], f=dt>0?Math.max(0,Math.min(1,(t-TT[slot(i)])/dt)):0;
  const L=k=>BUF[A+k]+(BUF[B+k]-BUF[A+k])*f, V=k=>(f<.5?BUF[A+k]:BUF[B+k]);
  posa.x=L(0); posa.y=L(1); posa.h=angolo(BUF[A+2],BUF[B+2],f); posa.phi=L(3); posa.th=L(4); posa.delta=L(5);
  posa.z=L(6); posa.air=V(7)>.5; posa.ap=L(8); posa.zb=L(9);
  for(let k=0;k<4;k++){ posa.rd[k]=L(10+k); posa.cambers[k]=L(22+k); posa.gira[k]=L(26+k); }
  if(BUF[A+14]>.5&&BUF[B+14]>.5){ const P=posa.B3; P.p[0]=L(15); P.p[1]=L(16); P.p[2]=L(17);
    /* quaternioni: a metà strada e poi rimessi lunghi 1. Se i due hanno segno opposto (stessa rotazione scritta al contrario) se ne gira uno */
    const s=BUF[A+18]*BUF[B+18]+BUF[A+19]*BUF[B+19]+BUF[A+20]*BUF[B+20]+BUF[A+21]*BUF[B+21]<0?-1:1; let m=0;
    for(let k=0;k<4;k++){ P.q[k]=BUF[A+18+k]+(s*BUF[B+18+k]-BUF[A+18+k])*f; m+=P.q[k]*P.q[k]; } m=Math.sqrt(m)||1; for(let k=0;k<4;k++) P.q[k]/=m;
    posa.b3=P; posa.su=1-2*(P.q[1]*P.q[1]+P.q[2]*P.q[2]); }
  else { posa.b3=null; posa.su=1; }      // motore piano (o il cambio da un motore all'altro proprio qui): niente quaternione
  posa.gas=L(30); posa.brake=L(31); posa.sterzo=L(32); posa.kmh=L(33); posa.marcia=V(34); posa.giri=L(35); posa.metro=V(36);
  posa.giroT=BUF[A+37]<0?-1:BUF[A+37]+(t-TT[slot(i)]); posa.gLato=L(38); posa.trav=L(39); posa.gAv=L(40);
  return posa;
}

/* =====================================================================
   EFFETTI NEL REPLAY, rifatti dai numeri registrati (cursore «Effetti nel replay», LUCE.effettiReplay)
   La regola, semplice:
   - SEGNI NERI: si calcolano tutti una volta, quando apri il replay, con la stessa regola di addSkids (vista2d.js), ognuno con l'istante in cui è nato.
     La vista 3D mostra solo quelli nati fino all'istante che guardi: avanti, indietro, al rallentatore o saltando, sono sempre giusti e non costano niente.
     I segni veri della guida intanto restano nascosti; uscendo tornano com'erano.
   - FUMO, SCHIZZI E SCINTILLE: nascono e si muovono col tempo del replay (fermi in pausa, lenti al rallentatore). Se salti, o fai un passo indietro,
     si rifanno gli ultimi 1,5 secondi prima del punto d'arrivo: il fumo c'è già, come se fossi arrivato lì guardando. Tornando indietro col grilletto
     o col tasto non si rifanno a ogni immagine (il fumo all'indietro non esiste): spariscono, e ripartono appena vai avanti
   ===================================================================== */
const terrR=[0,0,0,0], kWR=[0,0,0,0], ariaR=[false,false,false,false];
/* quanto nero lascia la ruota i al campione k: segno() è quello del gioco, coi cursori di adesso */
const veroSegno=(f,i)=>{ const t=(EB[f+4*i+3]&127)-1; return t<0?0:Math.max(segno(EB[f+4*i]/100)*(EB[f+4*i+1]/255)*(t>1?0.6:1),solcoDi(t,EB[f+4*i+1]/255)); };
const MAXSEGNI=30000;      // tratti al massimo nel replay: 5 minuti di traversi continui ne fanno meno. Oltre, si tengono i più recenti
function segniReplay(){
  const L=[], tl=[], sf=[0,0,0,0], Tc=stato.T; let prima=null, hPrima=0;      // h e carreggiata: la vista 3D sposta il segno sotto la ruota disegnata (vista3d.js, inFuori)
  for(let i=0;i<n;i++){ const sl=slot(i), e=sl*KP, f=sl*KB, ora=[0,1,2,3].map(w=>[EP[e+2*w],EP[e+2*w+1]]);
    /* stesse soglie di addSkids: tratti di almeno 40 cm, nero che sale e scende in ~1 m, niente tratto se l'auto è saltata altrove (3 m) */
    if(prima&&BUF[sl*K+33]/3.6>2){
      const d=ora.map((w,k)=>Math.hypot(w[0]-prima[k][0],w[1]-prima[k][1])); if(Math.max(...d)<0.4) continue;
      for(let w=0;w<4;w++){ const era=sf[w]; if(d[w]>=3){ sf[w]=0; continue; }
        const v=sf[w]=era+(veroSegno(f,w)-era)*(1-Math.exp(-d[w]/(EB[f+4*w+3]&128?SEGNO_ABS:1.2)));
        if(Math.max(v,era)>0.03){ L.push([prima[w][0],prima[w][1],ora[w][0],ora[w][1],v,w,era,hPrima,BUF[sl*K+2],Tc]); tl.push(TT[sl]); } } }
    if(!prima) sf.fill(0);
    prima=ora; hPrima=BUF[sl*K+2]; }
  const via=Math.max(0,L.length-MAXSEGNI);
  return {lista:via?L.slice(via):L, t:Float64Array.from(via?tl.slice(via):tl)};
}
/* fumo e scintille di un campione: le stesse regole di nasceFumo e updateSparks, coi numeri del nastro */
let fumoR=fumoNuovo(), scinT=-9, scinL=0, scorta=null, msSegni=0;
function nasceDa(i,dt){
  const sl=slot(i), j=sl*K, e=sl*KP, f=sl*KB, p=slot(Math.max(0,i-1)), dtp=TT[sl]-TT[p]||1/60;
  const vx=(BUF[j]-BUF[p*K])/dtp, vy=(BUF[j+1]-BUF[p*K+1])/dtp, c=Math.cos(BUF[j+2]), s=Math.sin(BUF[j+2]), sp=BUF[j+33]/3.6, b3=EB[f+17]===1;
  const ruote=[0,1,2,3].map(w=>[EP[e+2*w],EP[e+2*w+1]]);      // nuovo a ogni campione: fumoRuote se lo tiene come «dove erano le ruote prima»
  for(let w=0;w<4;w++){ const t=EB[f+4*w+3]&127; terrR[w]=t?t-1:0; kWR[w]=EB[f+4*w+2]; ariaR[w]=b3&&!t; }
  fumoRuote(dt,fumoR,ruote,vx,vy,c,s,terrR,kWR,ariaR,!b3&&BUF[j+7]>.5);
  const getta=(q,largo,su,vita)=>sprizza(q,largo,su,vita,vx,vy,EP[e+8],EP[e+9],!b3,c,s);
  if(EP[e+10]>0){ const L=livello(EP[e+10],URTI.sottoscocca); if(sp>3&&(TT[sl]-scinT>0.2||L>scinL)){ scinT=TT[sl]; scinL=L; getta([0,14,35,80][L],3+3*L,1.5+1.5*L,0.4+0.2*L); } }
  if(EB[f+16]&&sp>3) getta(Math.min(4,1+(sp/12)|0),5,2.5,0.55);
}
function pulisciEffetti(){ PUFF.length=0; ZOLLE.length=0; SPARKS.length=0; fumoR=fumoNuovo(); scinT=-9; scinL=0; }
/* fa nascere e muove fumo e scintille da ta a tb (secondi del nastro): un campione alla volta, così chi nasce prima è anche più vecchio */
function avanzaEffetti(ta,tb){
  let i=cerca(ta); if(TT[slot(i)]<=ta) i++; let t=ta;
  for(;i<n&&TT[slot(i)]<=tb;i++){ const ts=TT[slot(i)]; if(ts>t){ muoviFumo(ts-t); muoviScintille(ts-t); } nasceDa(i,Math.max(1e-3,ts-t)); t=ts; }
  if(tb>t){ muoviFumo(tb-t); muoviScintille(tb-t); }
}
function effettiReplay(R){
  const on=LUCE.effettiReplay>0;
  if(on!==R.effetti){ R.effetti=on;
    if(on){ scorta={p:PUFF.slice(),s:SPARKS.slice()}; const t0=performance.now(); R.segni=segniReplay(); msSegni=performance.now()-t0; R.tEff=null; }      // fumo e scintille del gioco messi da parte, i segni del replay calcolati
    else { R.segni=null; if(scorta){ PUFF.length=0; PUFF.push(...scorta.p); SPARKS.length=0; SPARKS.push(...scorta.s); scorta=null; } } }
  if(!on) return;
  const t=R.t, ta=R.tEff;
  if(ta==null||t<ta-1e-9||t-ta>0.5){
    if(ta!=null&&t<ta&&R.vel<0&&!R.pausa){ pulisciEffetti(); R.tEff=t; return; }      // all'indietro col grilletto: niente fumo al contrario
    pulisciEffetti(); avanzaEffetti(Math.max(TT[slot(0)],t-1.5),t); }                  // salto: si rifanno gli ultimi 1,5 s
  else if(t>ta) avanzaEffetti(ta,t);
  R.tEff=t;
}
function chiudiEffetti(){ if(scorta){ PUFF.length=0; PUFF.push(...scorta.p); SPARKS.length=0; SPARKS.push(...scorta.s); scorta=null; } fumoR=fumoNuovo(); }

/* =====================================================================
   TELECAMERE
   Regia: quelle della pista, ognuna col suo tratto. Le altre seguono l'auto ovunque.
   Ogni modo restituisce dove sta la telecamera (p), dove guarda (l), l'angolo verticale (fov, gradi) e dov'è «su» (up). Coordinate della fisica: x est, y nord, z su
   ===================================================================== */
export const MODI=[['regia','Regia TV'],['insegui','Inseguimento'],['alto','Elicottero'],['cofano','Sul cofano'],['gioco','Vista di gioco']];
const sulTerreno=(s,lat,h)=>{ const i=((Math.round(s)%N)+N)%N, p=CL[i], t=TAN[i], x=p[0]-t[1]*lat, y=p[1]+t[0]*lat; return [x,y,Hm(x,y)+h]; };
function zona(metro){ const L=[...PISTA.telecamere].sort((a,b)=>a.da-b.da); let k=L.length-1; for(let i=0;i<L.length;i++) if(L[i].da<=metro) k=i; return L[k]; }
const smorza=(v,a,dt,tc)=>v+(a-v)*Math.min(1,dt/tc);
function bersaglio(P){ return [P.x,P.y,P.b3?P.b3.p[2]:P.air?P.z+.5:Hm(P.x,P.y)+.6]; }
function inquadra(RP,dtv){
  const P=RP.posa, T=bersaglio(P), modo=MODI[RP.modo][0], taglio=RP.taglio; RP.taglio=false;      // taglio: la telecamera è appena cambiata (o hai saltato): niente movimenti morbidi
  if(modo==='gioco'){ cam.x=P.x; cam.y=P.y; RP.nome='Vista di gioco'; return null; }
  RP.hs=taglio||RP.hs==null?P.h:angolo(RP.hs,P.h,Math.min(1,dtv/(modo==='alto'?.8:.25)));
  const fw=[Math.cos(RP.hs),Math.sin(RP.hs),0];
  if(modo==='insegui'){ RP.nome='Inseguimento'; return {p:[T[0]-fw[0]*7.5,T[1]-fw[1]*7.5,Math.max(T[2]+2.4,Hm(T[0]-fw[0]*7.5,T[1]-fw[1]*7.5)+1.2)],l:[T[0]+fw[0]*5,T[1]+fw[1]*5,T[2]-1.1],fov:55,up:[0,0,1]};      /* mira sotto l'auto: così sta a metà schermo, sopra il pannello */ }
  if(modo==='cofano'){ RP.nome='Sul cofano';
    let f=[Math.cos(P.h),Math.sin(P.h),0], u=[0,0,1];
    if(P.b3){ const [w,x,y,z]=P.b3.q; f=[1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y)]; u=[2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)]; }      // assi dell'auto dal suo quaternione: avanti e su
    /* sopra il cofano, poco dietro il muso: si vede la punta dell'auto e la strada. Sul tetto il tetto copriva metà schermo */
    const p=[T[0]+u[0]*1.05+f[0]*.5,T[1]+u[1]*1.05+f[1]*.5,T[2]+u[2]*1.05+f[2]*.5];
    return {p,l:[p[0]+f[0]*25-u[0]*3,p[1]+f[1]*25-u[1]*3,p[2]+f[2]*25-u[2]*3],fov:60,up:u}; }      /* guarda 7° in giù: in fondo allo schermo si vede il cofano */
  /* REGIA: la telecamera del tratto in cui si trova l'auto. Se è un elicottero o un carrello, si muove; se è fissa, ruota e zooma */
  let C=modo==='alto'?{tipo:'alto',h:22,dist:24}:zona(P.metro);
  if(modo==='regia'){ if(C!==RP.camC){ RP.camC=C; RP.fov=null; RP.pc=null; } RP.nome='Regia TV · '+({fissa:'telecamera '+(PISTA.telecamere.indexOf(C)+1),carrello:'carrello',alto:'elicottero'})[C.tipo]; }
  else RP.nome='Elicottero';
  if(C.tipo==='alto'){ const q=[T[0]-fw[0]*C.dist+fw[1]*8,T[1]-fw[1]*C.dist-fw[0]*8], z=Hm(T[0],T[1])+C.h, d=Math.hypot(q[0]-T[0],q[1]-T[1],z-T[2]);
    return {p:[q[0],q[1],z],l:T,fov:2*Math.atan(13/d)*R2D,up:[0,0,1]}; }      // inquadratura alta 26 m: si legge la traiettoria
  let p;
  if(C.tipo==='carrello'){ const s=P.metro-4, a=sulTerreno(s,C.lat,C.h); if(!RP.pc||taglio) RP.pc=a; else for(let k=0;k<3;k++) RP.pc[k]=smorza(RP.pc[k],a[k],dtv,.3); p=RP.pc; }
  else p=sulTerreno(C.s,C.lat,C.h);
  /* lo zoom: un'inquadratura alta circa 14 m là dove sta l'auto, come un operatore che stringe quando è lontana: si vede l'auto e un pezzo di curva. Mai più stretto di 6°, mai più largo di 50° */
  const d=Math.hypot(p[0]-T[0],p[1]-T[1],p[2]-T[2]), fov=Math.max(6,Math.min(50,2*Math.atan(7/d)*R2D));
  RP.fov=RP.fov==null||taglio?fov:smorza(RP.fov,fov,dtv,.35);
  return {p,l:T,fov:RP.fov,up:[0,0,1]};
}

/* =====================================================================
   COMANDI E RIPRODUZIONE
   ===================================================================== */
const VEL=[.125,.25,.5,1,2,4];
function inizio(){
  /* da dove: l'inizio dell'ultimo giro finito, se c'è nei 5 minuti; se no il campione più vecchio */
  const ora=T0[slot(n-1)]; let prima=-2, k=0;
  for(let i=n-1;i>=0;i--){ const g=T0[slot(i)]; if(prima===-2&&g!==ora&&g>=0) prima=g; if(prima!==-2&&g!==prima){ k=i+1; break; } }
  return prima===-2?0:k;
}
export function apriReplay(){
  if(stato.replay){ chiudiReplay(); return; }
  if(stato.pausa||stato.menu||stato.nastro) return;
  if(inGara()) return flash('Replay in gara: non ancora, per ora solo nelle prove','#ff8a70');
  if(!PISTA.telecamere||stato.mode!=='pista') return flash('Replay: questa pista non ha ancora le telecamere','#ff8a70');
  if(stato.view==='2d'||!G3.ok) return flash('Il replay si guarda in 3D','#ff8a70');
  if(n<60) return flash('Niente da rivedere: guida almeno qualche secondo','#ff8a70');
  const t0=TT[slot(inizio())], t1=TT[slot(n-1)];
  stato.replay={t0,t1,t:t0,vel:1,v:3,pausa:false,modo:0,posa:null,cam:null,taglio:true,dtSim:0,nome:'',hs:null,camC:null,fov:null,pc:null,effetti:false,segni:null,tEff:null};
  stato.replay.posa=posaA(t0);
  $('cv').getContext('2d').clearRect(0,0,1e5,1e5);      // i cartelli disegnati sopra la vista di gioco: con le telecamere sarebbero nel posto sbagliato
  document.body.classList.add('replay'); $('replayV').hidden=false; grafico(); volumeGenerale(); ui(true);
}
export function chiudiReplay(){
  if(!stato.replay) return;
  chiudiEffetti(); stato.replay=null; document.body.classList.remove('replay'); $('replayV').hidden=true;
  /* si riparte quando vuoi tu: come dopo un riavvolgimento, A sul controller, X o Invio sulla tastiera */
  stato.attesa=gara.id; stato.dopoReplay=true; volumeGenerale(); attesaUI(true);
}
const salta=dt=>{ const R=stato.replay; if(!R) return; R.t=Math.max(R.t0,Math.min(R.t1,R.t+dt)); R.taglio=true; };
const cambiaModo=d=>{ const R=stato.replay; if(!R) return; R.modo=(R.modo+d+MODI.length)%MODI.length; R.taglio=true; R.camC=null; ui(true); };
const velocita=d=>{ const R=stato.replay; if(!R) return; R.v=Math.max(0,Math.min(VEL.length-1,R.v+d)); ui(true); };
const playPausa=()=>{ const R=stato.replay; if(!R) return; if(R.t>=R.t1-1e-6){ R.t=R.t0; R.taglio=true; } R.pausa=!R.pausa; ui(true); };

/* main.js, a ogni fotogramma mentre guardi: avanza il tempo, legge il controller, prepara posa e telecamera. dtv = tempo vero passato */
let tasti={};
export function aggiornaReplay(dtv){
  const R=stato.replay; if(!R) return;
  if(PISTA!==pistaRec||stato.mode!=='pista'){ chiudiReplay(); return; }      // hai cambiato pista dal pannello: quelle pose non valgono più qui
  leggiPad(R); if(!stato.replay) return;
  const prima=R.t;
  if(!R.pausa&&!stato.pausa){ R.t+=dtv*R.vel; if(R.t>=R.t1){ R.t=R.t1; R.pausa=true; ui(true); } if(R.t<R.t0){ R.t=R.t0; R.pausa=true; ui(true); } }
  R.dtSim=R.taglio?0:R.t-prima;
  R.posa=posaA(R.t); R.cam=inquadra(R,dtv); effettiReplay(R);
  ui(); disegnaTelemetria(R);
}
/* controller: grilletto destro = avanti veloce (fino a 4 volte), sinistro = indietro. A pausa, B esce, LB e RB cambiano telecamera, croce su/giù = più lento o più veloce */
function leggiPad(R){
  const g=stato.padRef; let vel=R.pausa?0:VEL[R.v];
  if(g){ const b=k=>!!(g.buttons[k]&&g.buttons[k].pressed), giu=k=>{ const o=b(k), x=o&&!tasti[k]; tasti[k]=o; return x; };
    const rt=g.buttons[7]?g.buttons[7].value:0, lt=g.buttons[6]?g.buttons[6].value:0;
    if(rt>.05){ vel=1+3*rt; if(R.pausa){ R.pausa=false; ui(true); } } else if(lt>.05){ vel=-(.5+3.5*lt); if(R.pausa){ R.pausa=false; ui(true); } }
    if(giu(0)) playPausa(); if(giu(1)) { chiudiReplay(); return; } if(giu(4)) cambiaModo(-1); if(giu(5)) cambiaModo(1); if(giu(12)) velocita(1); if(giu(13)) velocita(-1); }
  R.vel=vel||VEL[R.v];
}
/* tastiera: si prende i tasti prima di tutti gli altri, così R non fa ripartire, Q non riavvolge, C non cambia modello di guida… */
const LASCIA=new Set(['KeyF','KeyM','KeyP','KeyT']);
addEventListener('keydown',e=>{
  const t=e.target, tt=t.tagName; if(tt==='TEXTAREA'||(tt==='INPUT'&&t.type==='text')||e.metaKey||e.ctrlKey||e.altKey) return;
  if(!stato.replay){ if(e.code==='KeyL'&&!e.repeat){ apriReplay(); e.preventDefault(); e.stopImmediatePropagation(); } return; }
  if(LASCIA.has(e.code)) return;
  e.preventDefault(); e.stopImmediatePropagation(); if(e.repeat&&!['ArrowLeft','ArrowRight','Comma','Period'].includes(e.code)) return;
  const c=e.code;
  if(c==='KeyL'||c==='Escape'||c==='Backspace') chiudiReplay();
  else if(c==='Space'||c==='KeyK') playPausa();
  else if(c==='ArrowLeft') salta(-5); else if(c==='ArrowRight') salta(5);
  else if(c==='ArrowUp') velocita(1); else if(c==='ArrowDown') velocita(-1);
  else if(c==='Comma'){ stato.replay.pausa=true; salta(-1/60); ui(true); } else if(c==='Period'){ stato.replay.pausa=true; salta(1/60); ui(true); }
  else if(c==='KeyC'||c==='Tab') cambiaModo(e.shiftKey?-1:1);
  else if(c==='Home'||c==='Digit0'){ stato.replay.t=stato.replay.t0; stato.replay.taglio=true; }
  else if(/^Digit[1-5]$/.test(c)){ stato.replay.modo=+c[5]-1; stato.replay.taglio=true; stato.replay.camC=null; ui(true); }
},{capture:true});
/* il controller fuori dal replay: LB lo apre (in replay ci pensa leggiPad) */
let lbPrima=false, giuPrima=false;
export function padReplay(){ const g=stato.padRef, b=k=>!!(g&&g.buttons[k]&&g.buttons[k].pressed), lb=b(4), gi=b(13);
  if(lb&&!lbPrima&&!stato.replay){ if(PM.camMan){ if(!stato.pausa&&stato.attesa===null) chiediMarcia(-1); } else apriReplay(); } lbPrima=lb;
  if(gi&&!giuPrima&&!stato.replay&&PM.camMan) apriReplay(); giuPrima=gi;      // cambio manuale: LB scala, il replay si apre dalla croce giù
  if(stato.replay){ tasti[4]=lb; tasti[13]=gi; } }

/* =====================================================================
   SCHERMO: riga in alto, pulsanti, telemetria in basso
   ===================================================================== */
let uiVista='';
function ui(forza){
  const R=stato.replay; if(!R) return;
  const vel=R.pausa?'❚❚ pausa':R.vel<0?'◀◀ ×'+(-R.vel).toFixed(1).replace('.',','):'▶ ×'+(R.vel<1?R.vel.toString().replace('.',','):R.vel.toFixed(R.vel%1?1:0).replace('.',','));
  const s=R.nome+'|'+vel; if(s===uiVista&&!forza) return; uiVista=s;
  $('rpCam').textContent='📷 '+R.nome; $('rpVel').textContent=vel; $('rpPlay').textContent=R.pausa?'▶':'❚❚';
  $('rpAiuto').textContent=stato.padRef?'A pausa · grilletti avanti/indietro · LB RB telecamera · croce ↑↓ velocità · B esci':'Spazio pausa · ← → 5 s · ↑ ↓ velocità · , . fotogramma · C telecamera · L esci';
}
for(const [id,f] of [['rpPlay',playPausa],['rpInd',()=>salta(-5)],['rpAv',()=>salta(5)],['rpCamB',()=>cambiaModo(1)],['rpEsci',chiudiReplay],['rpLento',()=>velocita(-1)],['rpVeloce',()=>velocita(1)]])
  $(id).addEventListener('click',e=>{ e.preventDefault(); f(); e.currentTarget.blur(); });
$('replayB').addEventListener('click',e=>{ e.currentTarget.blur(); apriReplay(); });

/* TELEMETRIA. A sinistra i numeri dell'istante; a destra il grafico di tutto il replay: velocità (linea bianca), gas (verde) e freno (rosso) sotto,
   linee gialle dove comincia un giro e il cursore dove sei. Toccando il grafico ci si sposta lì. Il grafico si disegna una volta, poi si ricopia */
const C=$('rpC'), X=C.getContext('2d'), SIN=230, DES=34;      /* SIN: larghezza dei numeri a sinistra; DES: spazio per la scala a destra */
let fondo=null, DPR=1, gw=0;
function misura(){ const r=C.getBoundingClientRect(); DPR=Math.min(2,devicePixelRatio||1); const w=Math.round(r.width*DPR), h=Math.round(r.height*DPR); if(C.width!==w||C.height!==h){ C.width=w; C.height=h; return true; } return false; }
/* dove sta il grafico: a destra dei numeri, o sotto se lo schermo è stretto (telefono in verticale) */
let GX=SIN, GY=10, GH=100;
function posto(W,H){ const stretto=W<560; GX=stretto?8:SIN; GY=stretto?124:10; gw=W-GX-DES; GH=H-GY-18; }
function grafico(){
  misura(); const R=stato.replay, W=C.width/DPR, H=C.height/DPR; posto(W,H); if(gw<60||GH<30){ fondo=null; return; }
  fondo=document.createElement('canvas'); fondo.width=C.width; fondo.height=C.height; const x=fondo.getContext('2d'); x.setTransform(DPR,0,0,DPR,0,0);
  const i0=cerca(R.t0), i1=n-1, X0=GX, Y0=GY; let vmax=60;
  for(let i=i0;i<=i1;i++) vmax=Math.max(vmax,BUF[slot(i)*K+33]);
  vmax=Math.ceil(vmax/50)*50; const px=t=>X0+(t-R.t0)/(R.t1-R.t0||1)*gw, py=v=>Y0+GH*(1-v/vmax);
  x.fillStyle='#22252b'; x.fillRect(X0,Y0,gw,GH);      // fondo pieno: sotto non deve trasparire la pista
  x.strokeStyle='rgba(255,255,255,.12)'; x.lineWidth=1; x.font='600 11px Inter,sans-serif'; x.fillStyle='rgba(255,255,255,.55)'; x.textBaseline='middle';
  for(let v=50;v<vmax;v+=50){ x.beginPath(); x.moveTo(X0,py(v)); x.lineTo(X0+gw,py(v)); x.stroke(); x.fillText(v,X0+gw+3,py(v)); } x.fillText(0,X0+gw+3,Y0+GH-4);
  /* gas e freno: due strisce in fondo al grafico, alte come quanto premevi */
  const passo=Math.max(1,Math.floor((i1-i0)/gw/1.5));
  for(const [k,col] of [[30,'rgba(107,227,139,.75)'],[31,'rgba(255,90,60,.85)']]){ x.fillStyle=col; x.beginPath(); x.moveTo(px(R.t0),Y0+GH);
    for(let i=i0;i<=i1;i+=passo){ const s=slot(i); x.lineTo(px(TT[s]),Y0+GH-BUF[s*K+k]*GH*.14); } x.lineTo(px(R.t1),Y0+GH); x.fill(); }
  x.strokeStyle='#fff'; x.lineWidth=1.6; x.beginPath();
  for(let i=i0;i<=i1;i+=passo){ const s=slot(i), X1=px(TT[s]), Y1=py(BUF[s*K+33]); i===i0?x.moveTo(X1,Y1):x.lineTo(X1,Y1); } x.stroke();
  /* dove comincia un giro nuovo: tratteggio grigio con la scritta, per non confonderlo col cursore giallo */
  x.strokeStyle='rgba(255,255,255,.45)'; x.fillStyle='rgba(255,255,255,.6)'; x.lineWidth=1; x.setLineDash([4,4]); x.textBaseline='top'; let g=T0[slot(i0)];
  for(let i=i0;i<=i1;i++){ const s=slot(i); if(T0[s]!==g){ g=T0[s]; if(g>=0){ const X1=px(TT[s]); x.beginPath(); x.moveTo(X1,Y0); x.lineTo(X1,Y0+GH); x.stroke(); x.fillText('giro nuovo',X1+3,Y0+2); } } }
  x.setLineDash([]);
  x.fillStyle='rgba(255,255,255,.55)'; x.textBaseline='top'; x.textAlign='right'; x.fillText('km/h (linea) · gas (verde) · freno (rosso) · '+(R.t1-R.t0).toFixed(1).replace('.',',')+' s',X0+gw,Y0+GH+5); x.textAlign='left';
}
const barra=(x,X1,Y1,w,v,col,c)=>{ x.fillStyle='rgba(255,255,255,.12)'; x.fillRect(X1,Y1,w,7); x.fillStyle=col; if(c) x.fillRect(X1+w/2,Y1,w/2*v,7); else x.fillRect(X1,Y1,w*v,7); };
function disegnaTelemetria(R){
  if(misura()) grafico();
  const x=X, P=R.posa, W=C.width/DPR, H=C.height/DPR; x.setTransform(1,0,0,1,0,0); x.clearRect(0,0,C.width,C.height);
  if(fondo) x.drawImage(fondo,0,0); x.setTransform(DPR,0,0,DPR,0,0);
  x.textBaseline='alphabetic'; x.textAlign='left'; x.fillStyle='#fff'; x.font='700 34px "Barlow Condensed",Inter,sans-serif'; x.fillText(Math.round(P.kmh),12,40);
  const lv=x.measureText(Math.round(P.kmh)).width; x.font='600 12px Inter,sans-serif'; x.fillStyle='rgba(255,255,255,.7)'; x.fillText('km/h',16+lv,40);
  x.font='700 34px "Barlow Condensed",Inter,sans-serif'; x.fillStyle='#ffd23f'; x.textAlign='right'; x.fillText(P.marcia>0?P.marcia+'ª':P.marcia<0?'R':'N',SIN-16,40); x.textAlign='left';
  const w=SIN-28; x.font='600 12px Inter,sans-serif'; x.fillStyle='rgba(255,255,255,.7)';
  const scritta=(t,y)=>{ x.fillStyle='rgba(255,255,255,.7)'; x.fillText(t,12,y); };
  scritta('giri '+Math.round(P.giri/100)*100,58); barra(x,70,51,w-58,Math.max(0,Math.min(1,P.giri/(PM.rpmMax||8000))),'#ffd23f');
  scritta('gas',74); barra(x,70,67,w-58,P.gas,'#6be38b');
  scritta('freno',90); barra(x,70,83,w-58,P.brake,'#ff5a3c');
  scritta('sterzo',106); barra(x,70,99,w-58,P.sterzo,'#3fd0ff',true); x.fillStyle='#fff'; x.fillRect(70+(w-58)/2,97,1,11);
  x.fillStyle='rgba(255,255,255,.85)'; x.fillText('traverso '+Math.round(Math.abs(P.trav))+'°   laterale '+Math.abs(P.gLato).toFixed(1).replace('.',',')+' g'+(P.giroT>=0?'   giro '+P.giroT.toFixed(2).replace('.',',')+' s':''),12,GX>8?H-8:118);
  if(fondo){ const X1=GX+(R.t-R.t0)/(R.t1-R.t0||1)*gw; x.fillStyle='#ffd23f'; x.fillRect(X1-1,GY-2,2,GH+4); }
}
/* toccare o trascinare sul grafico = spostarsi in quel punto del replay */
let trascina=false;
const vaiA=e=>{ const R=stato.replay; if(!R||!fondo) return; const r=C.getBoundingClientRect(), f=(e.clientX-r.left-GX)/gw; if(f<0||f>1) return; R.t=R.t0+f*(R.t1-R.t0); R.taglio=true; };
C.addEventListener('pointerdown',e=>{ trascina=true; C.setPointerCapture(e.pointerId); vaiA(e); });
C.addEventListener('pointermove',e=>{ if(trascina) vaiA(e); });
C.addEventListener('pointerup',()=>{ trascina=false; });

/* per i test */
export const replayTest={ tempoSegni:()=>msSegni, tempoEffetti:(t,passo)=>{ const R=stato.replay; if(!R) return null; const a=performance.now(); R.t=t; R.tEff=passo?t-passo:null; effettiReplay(R); return performance.now()-a; },      // ms del processore: un salto (passo assente) o un'immagine normale (passo = secondi avanzati)
   botte:()=>{ const o=[]; for(let i=0;i<n;i++){ const sl=slot(i); if(EP[sl*KP+10]>0||EB[sl*KB+16]) o.push([TT[sl],EP[sl*KP+10]]); } return o; }, effetti:()=>{ const R=stato.replay; return R&&R.segni?{segni:R.segni.lista.length,puff:PUFF.length,scintille:SPARKS.length}:null; }, quanti:()=>({n,secondi:n?TT[slot(n-1)]-TT[slot(0)]:0}), posaA:t=>({...posaA(t)}), ruote:t=>{ const sl=slot(cerca(t)), e=sl*KP, f=sl*KB; return {t:TT[sl], p:[0,1,2,3].map(w=>[EP[e+2*w],EP[e+2*w+1]]), fondo:[0,1,2,3].map(w=>EB[f+4*w+3]), slit:[0,1,2,3].map(w=>EB[f+4*w]/100)}; },      /* dove toccavano le ruote al campione di t (per tests/segni_ruote.py) */ inizio:()=>n?TT[slot(inizio())]:null, svuota };
