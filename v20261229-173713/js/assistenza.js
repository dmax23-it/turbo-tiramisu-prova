import { stato } from './stato.js';
import { P, g, tampone, smorza, inizioTampone, fondo, altBar } from './parametri.js';
import { N, RL_DS, RCURV, inTerra, QUOTA, INCL, CANALA, FONDI, gripFondo, HALF, CL, TAN, RL, PISTA, mezza } from './pista.js';
import { HmR, HbR, JMP } from './terreno.js';

/* =====================================================================
   ASSISTENZA VELOCITÀ
   Velocità limite in ogni metro di pista, dalla fisica di base:
   - in curva: v = √(a_lat · R), con a_lat ≈ 0,85 · μ · g  (R = raggio, 1/curvatura)
   - prima della curva: devi poterci arrivare frenando, quindi v² ≤ v_dopo² + 2 · a_frenata · distanza
     (calcolato all'indietro, dalla curva verso il rettilineo)
   Calcolata sulla traiettoria ideale (vedi pista.js): se la segui, sono velocità vere; se stai a centro pista sono un po' ottimiste.
   ===================================================================== */
export let VPROF; let A_BRK=8;                            // decelerazione possibile sull'asfalto (gomme) …
let ALI=0;                                               // carico delle ali per ogni (m/s)², in quote del peso: a velocità v l'auto pesa 1 + ALI·v²
/* quanto grip in più danno le ali a v m/s: più peso, ma la gomma caricata di più rende un po' meno per ogni chilo. Senza ali vale 1 */
const conAli=v=>{ const q=ALI*v*v; return (1+q)*Math.max(0.4,1-P.loadSens*q); };
const frenata=(gr,v=0)=>Math.min(A_BRK*gr*conAli(v),0.9*P.brkP*g);      // … e quella vera: decide il più debole tra gomme e freni
let FONDO=null;                                          // grip di ghiaccio, acqua e pavé lungo la linea che sto calcolando; null se la pista non ne ha
/* BUCHE. Con le ruote vere (P.ruoteV) una gomma che saltella tiene meno, e il consiglio deve saperlo. SCONNESSO = quanto grip resta in quel metro, da 0,5 a 1; null se la pista è liscia.
   Si fa passare un quarto d'auto (scocca, molla, ammortizzatore, ruota, gomma) sulla strada vera, alla velocità consigliata, sotto tutte e quattro le ruote, e si guarda quanto peso porta la gomma.
   Vale la media di una dozzina di metri attorno, e il peggiore dei due assali: basta che molli quello */
let SCONNESSO=null, quoteDi=null, quote={};
function altezze(corsia){ if(quoteDi!==RL){ quoteDi=RL; quote={}; } const k=(corsia??'linea')+'|'+P.tr+'|'+P.bucaS; if(quote[k]) return quote[k];
  const f=l=>Float32Array.from({length:2*N},(_,n)=>{ const i=n>>1, j=(i+1)%N, u=(n&1)/2, p=q=>{ const L=corsia==null?RL[q]:CL[q], d=(corsia??0)+l; return [L[0]-TAN[q][1]*d,L[1]+TAN[q][0]*d]; }, A=p(i), Z=p(j); return HbR(A[0]*(1-u)+Z[0]*u,A[1]*(1-u)+Z[1]*u); });
  const m=Float32Array.from({length:2*N},(_,n)=>{ if(!JMP) return 0; const i=n>>1, q=(i+1)%N, u=(n&1)/2, A=corsia==null?RL:CL, l=corsia??0, p=t=>HmR(A[t][0]-TAN[t][1]*l,A[t][1]+TAN[t][0]*l); return p(i)*(1-u)+p(q)*u; });      // la quota larga serve solo dove c'è una rampa
  const s=f(P.tr/2), d=f(-P.tr/2); let c=false; const mossa=new Uint8Array(N); for(let n=0;n<2*N;n++) if(Math.abs(s[n])+Math.abs(d[n])>.002){ c=true; mossa[n>>1]=1; } 
  /* zone da prendere tutte alla stessa velocità: un gruppo di buche vicine (meno di 12 m tra l'una e l'altra) si somma, la seconda prende l'auto già in movimento. La rampa del salto è una zona a sé */
  const zone=[]; for(let i=0;i<N;i++) if(mossa[i]){ const z=zone[zone.length-1]; if(z&&i-z.b<12) z.b=i; else zone.push({a:i,b:i}); }
  if(JMP&&P.ruoteV) zone.push({a:0,b:JMP.L0+JMP.Lr+2,fine:JMP.S1,salto:true});
  return quote[k]={s,d,m,mossa,c,zone}; }
/* VOLI. Su una fila di conche, o dopo un salto preso troppo forte, l'auto resta per aria e chi guida non può né sterzare né frenare. Per ogni zona si fa passare mezza auto, davanti e dietro, sulla strada vera
   e si abbassa la velocità del 4% alla volta finché non vola più di VOLO secondi. Il salto della rampa è voluto e non conta: conta il rimbalzo dopo l'atterraggio */
let LIM=null; const VOLO=.32;
function voli(corsia){ const H=altezze(corsia); if(!P.ruoteV||!H.zone.length) return null; let L=null;
  const b=Math.max(1,Math.round(P.wb)), h=1/480, ct=0.1*Math.sqrt(P.kPneu*P.mRuota), A=[[P.springF,P.dampF,P.wf,P.bsLF,P.bsKF,inizioTampone('F'),P.ammEF],[P.springR,P.dampR,1-P.wf,P.bsLR,P.bsKR,inizioTampone('R'),P.ammER]];
  const y=n=>{ const q=(n+4*N)%(2*N); return (H.s[q]+H.d[q])/2+H.m[q]; }, strada=x=>{ const k=Math.floor(2*x), u=2*x-k; return y(k)*(1-u)+y(k+1)*u; };
  for(const z of H.zone){ let cima=0; for(let i=z.a;i<=z.b;i++) cima=Math.max(cima,VPROF[i]); let tetto=cima;
    for(let giro=0;giro<45&&tetto>8;giro++){ /* quote assolute: la strada sale e scende, la gravità tira sempre uguale. Si parte venti metri prima, in equilibrio */
      let x=z.a-20, primo=z.salto, aria=0, male=false, v=Math.min(tetto,VPROF[(z.a+N)%N]); const fine=(z.fine||z.b)+30;
      const st=A.map(([k,,q],j)=>{ const F0=P.mass*9.81*q/2, e=strada(x-j*b); return {F0,M:P.mass*q/2,z:e,dz:0,w:e,dw:0,e}; });
      while(x<fine){ v=Math.min(tetto,Math.max(5,VPROF[(Math.floor(x)+N)%N])); x+=v*h; let tocca=false;
        for(let j=0;j<2;j++){ const [k,c,,bl,bk,ini,est]=A[j], o=st[j], s=strada(x-j*b), ds=(s-o.e)/h; o.e=s; const F=Math.max(0,o.F0+P.kPneu*(s-o.w)+ct*(ds-o.dw)); if(F>0) tocca=true;
          const Q=o.F0+k*(o.w-o.z)+tampone(Math.max(0,o.w-o.z-ini),bl,bk)+smorza(c,o.dw-o.dz,est); o.dw+=(F-Q)/P.mRuota*h; o.w+=o.dw*h; o.dz+=(Q-o.F0)/o.M*h; o.z+=o.dz*h; }
        if(tocca){ if(primo&&aria>.2) primo=false; aria=0; } else { aria+=h; if(aria>VOLO&&!primo){ male=true; break; } } }
      if(!male) break; tetto*=.96; }
    if(tetto<cima){ L=L||new Float32Array(N).fill(999); for(let i=z.a-3;i<=z.b;i++){ const q=(i+N)%N; L[q]=Math.min(L[q],tetto); } } }
  /* TRATTI A UNA VELOCITÀ SOLA (PISTA.unaVelocita = [[da, a]], solo le piste che lo chiedono): il limite più basso del tratto vale per tutto il tratto.
     Senza, tra due conche il consiglio dice di frenare sopra la conca di prima: con 800 cv l'auto ci arriva lanciata, frena mentre la sospensione rimbalza e si gira («Salti e curvone», avvallamenti).
     Così si frena prima di entrare e si tiene il gas costante fino in fondo. Il limite dipende dall'auto: una che non ci arriva veloce non se ne accorge */
  if(L&&PISTA.unaVelocita) for(const [da,a] of PISTA.unaVelocita){ let m=999; for(let i=da;i<=a;i++) m=Math.min(m,L[(i+N)%N]); for(let i=da;i<=a;i++) L[(i+N)%N]=m; }
  return L; }
function sconnesso(corsia){ const H=altezze(corsia); if(!P.ruoteV||!H.c) return null;
  const G=[new Float32Array(N).fill(1),new Float32Array(N).fill(1)], h=1/480;
  for(const [A,k,c,quota,bl,bk,ini,est] of [[0,P.springF,P.dampF,P.wf,P.bsLF,P.bsKF,inizioTampone('F'),P.ammEF],[1,P.springR,P.dampR,1-P.wf,P.bsLR,P.bsKR,inizioTampone('R'),P.ammER]]){ const F0=P.mass*g*quota/2, M=P.mass*quota/2; const som=new Float32Array(N), ct=0.1*Math.sqrt(P.kPneu*P.mRuota);
    for(const Q of [H.s,H.d]){ let z=0,dz=0,w=0,dw=0,e=0;                        // scocca e ruota, come scostamento da ferme
      for(let i=0;i<N;i++){ let vicino=false; for(let j=-3;j<=0;j++) if(H.mossa[(i+j+N)%N]) vicino=true; if(!vicino&&Math.abs(z)+Math.abs(w)+Math.abs(dz)*.1<.002){ z=dz=w=dw=0; som[i]+=.5; continue; }
        const v=Math.max(5,VPROF[i]), n=Math.max(1,Math.round(1/(v*h))); let t=0; for(let q=0;q<n;q++){ const x=2*(i+q/n), a=Math.floor(x), u=x-a, s=Q[a%(2*N)]*(1-u)+Q[(a+1)%(2*N)]*u, ds=Math.max(-4,Math.min(4,(s-e)/h)); e=s;
          const F=Math.max(0,F0+P.kPneu*(s-w)+ct*(ds-dw)), S=F0+k*(w-z)+tampone(Math.max(0,w-z-ini),bl,bk)+smorza(c,dw-dz,est); dw+=(F-S)/P.mRuota*h; w+=dw*h; dz+=(S-F0)/M*h; z+=dz*h; const L=Math.min(4,F/F0); t+=L*Math.max(.3,1-P.loadSens*(L-1)); }
        som[i]+=t/n/2; } }
    for(let i=0;i<N;i++){ let m=0; for(let j=-8;j<=5;j++) m+=som[(i+j+N)%N]; G[A][i]=Math.max(.5,Math.min(1,m/14)); } }
  return Float32Array.from({length:N},(_,i)=>Math.min(G[0][i],G[1][i])); }
const grip=i=>(inTerra(i)?P.teMu:1)*(FONDO?FONDO[i]:1)*(SCONNESSO?SCONNESSO[i]:1);                       // quanto grip c'è in quel metro, rispetto all'asfalto
const dellaLinea=i=>(RL[i][1]-CL[i][1])*TAN[i][0]-(RL[i][0]-CL[i][0])*TAN[i][1];      // a quanti metri dal centro passa la traiettoria
/* CURVE SOPRA UN DOSSO, sulle piste a punti (Originale, Dossi e terra). Dove la strada curva verso il basso l'auto si alleggerisce, e una gomma che porta meno peso tiene meno:
   al metro 390 dell'Originale, a 110 km/h, il peso scende al 70%. CALO = quanto la strada curva in giù attorno a quel metro (1/raggio del dosso, sempre ≤ 0), misurato lungo la traiettoria ideale.
   Tre scelte volute:
   - è una media su 50 m: conta un alleggerimento che dura. Un colpetto di dieci metri (dopo il salto, al metro 120) le sospensioni e le gomme lo passano senza scomporsi: misurato, deriva sotto i 6°
   - le conche non danno velocità in più: lì l'auto si schiaccia, ma subito dopo rimbalza. Restano un margine
   - in rettilineo (raggio oltre 300 m) non conta: su una rampa dritta si salta, non si frena. Entra piano piano e sotto i 150 m conta per intero
   Dipende solo dalla pista, non dall'auto: si calcola una volta e si tiene da parte */
let CALO=null, caloDi=null;
function calo(){ if(caloDi===RL) return CALO; caloDi=RL;
  const h=RL.map(p=>HmR(p[0],p[1])), z=h.map((q,i)=>(h[(i+5)%N]-2*q+h[(i-5+N)%N])/25);
  return CALO=Float32Array.from({length:N},(_,i)=>{ let m=0; for(let j=-25;j<=25;j++) m+=z[(i+j+N)%N]; return Math.min(0,m/51); }); }
const gradino=(a,b,x)=>{ const t=Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t); }, inCurva=k=>gradino(1/300,1/150,k);
/* CONTROPENDENZA, sulle stesse piste a punti. Se la strada pende verso l'esterno della curva, una parte del peso tira l'auto fuori: con il 9% di pendenza se ne vanno 0,09 g di tenuta prima ancora di cominciare,
   e la curva stessa stacca un po' l'auto da terra. Il tornante dell'Originale (metri 210-345) pende in fuori fino al 9%, il dosso (345-450) fino al 12%: senza contarlo il consiglio era sopra il limite vero
   della Porchetta e di altre auto (24 dicembre 2026, voce 87). Le piste con le quote lo contano già con INCL.
   PENDE = quanto sale la strada verso sinistra, misurata a 2 m di qua e di là dalla traiettoria. Come per le conche, la pendenza a favore non dà velocità in più: resta margine.
   Dipende solo dalla pista: si calcola una volta.
   Vale per il consiglio a schermo. Gli avversari (profiloPer) restano sul conto di prima: guidano già sotto la tenuta vera e non uscivano; contandola giravano 1,5 s più piano e si toccavano di più */
let PENDE=null, pendeDi=null, PENDENZA=true;
function pende(){ if(pendeDi===RL) return PENDE; pendeDi=RL;
  return PENDE=Float32Array.from({length:N},(_,i)=>{ const [x,y]=RL[i], [a,b]=TAN[i]; return (HmR(x-2*b,y+2*a)-HmR(x+2*b,y-2*a))/4; }); }
/* contropendenza al metro i, sempre ≤ 0: media sugli stessi 13 m della curvatura. K > 0 = curva a sinistra, e lì pende in fuori se è la sinistra a stare più in alto */
const contro=(pe,K,i,k)=>{ if(!pe) return 0; let s=0,c=0; for(let j=-6;j<=6;j++){ const q=(i+j+N)%N; s+=pe[q]; c+=K[q]; } return Math.min(0,-s/13*Math.sign(c))*inCurva(k); };
/* MARGINE SUL DOSSO. La formula dice quanto tiene l'auto mentre è leggera, ma non che sta cambiando peso: il muso si alza, il gas lo scarica ancora, e quando il peso torna l'auto è già larga.
   Misurato da Guido Stig: al consiglio pieno Merenders e Sergente uscivano lo stesso, con il 7% in meno passano. Conta quanto peso si perde alla velocità consigliata (v²·calo/g):
   sotto il 7% niente, dall'11% margine pieno. Così le curve lente su una gobba restano come sono, e il salto di partenza pure: serve una curva vera, raggio sotto i 130 m. Comincia 15 m prima del dosso, dura 50 m oltre, entra ed esce piano */
const MARG=.07;
function margineDosso(giu,ks){ const d=new Float32Array(N), f=new Float32Array(N); let c=0;
  for(let i=0;i<N;i++){ d[i]=gradino(.07,.11,-giu[i]*VPROF[i]*VPROF[i]/g)*gradino(1/130,1/100,ks[i]); if(d[i]>0) c=1; } if(!c) return;
  for(let i=0;i<N;i++) if(d[i]>0) for(let j=-15;j<=50;j++){ const q=(i+j+N)%N; if(d[i]>f[q]) f[q]=d[i]; }
  for(let i=0;i<N;i++){ let m=0; for(let j=-5;j<=5;j++) m+=f[(i+j+N)%N]; VPROF[i]*=1-MARG*m/11; } }
/* PRESA: per quanto si moltiplica il grip delle gomme nel conto. Per te è sempre 1: il consiglio a schermo è il conto di sempre.
   Gli avversari passano la loro (vedi "TENUTA VERA" in piloti.js): quanto la loro auto tiene davvero rispetto alla formula, per la quota scelta nel pannello Gara.
   Vale per la curva e per la frenata, perché tutte e due vengono dallo stesso grip: chi tiene margine in curva lo tiene anche sui freni.
   Il peso che passa fuori in curva, le buche e i salti restano come sono */
let PRESA=1;
/* il grip sulle buche dipende dalla velocità e la velocità dal grip: prima si calcola come se fosse liscio, poi si corregge due volte */
export function computeProfile(K=RCURV,DS=RL_DS,corsia=null,presa=1){      // corsia: metri di lato se non è la traiettoria
  PRESA=presa; SCONNESSO=LIM=null; profilo(K,DS,corsia); for(let n=0;n<2;n++){ const s=sconnesso(corsia); if(!s) break; SCONNESSO=SCONNESSO?s.map((x,i)=>(x+SCONNESSO[i])/2):s; profilo(K,DS,corsia); }
  LIM=voli(corsia); if(LIM) profilo(K,DS,corsia); }
/* RUOTA INTERNA PER ARIA. Il peso che passa di lato non si divide a metà: ne prende di più l'assale più rigido (molle e barra). Se su un assale ne passa più di quanto ce n'è, la ruota interna si alza:
   quell'assale lavora con una gomma sola, sovraccarica, ed è lui a decidere quanto si tiene in curva. Restituisce quanto siamo vicini: 0 = nessuna ruota si alza, 1 = una è per aria e il resto passa all'altro assale */
function alzata(mu){ const T2=P.tr*P.tr/2, F=P.springF*T2+P.arbF, R=P.springR*T2+P.arbR, q=2*P.wtScale*mu*altBar()/P.tr; return gradino(.85,1.15,q*Math.max(F/(F+R)/P.wf,R/(F+R)/(1-P.wf))); }
function profilo(K,DS,corsia){
  FONDO=FONDI.length?Float32Array.from({length:N},(_,i)=>gripFondo(i,corsia??dellaLinea(i))):null;
  const giu=QUOTA?null:calo(), pe=QUOTA||!PENDENZA?null:pende(), ks=giu&&new Float32Array(N); if(!VPROF||VPROF.length!==N) VPROF=new Float32Array(N);           // pista cambiata: un valore per ogni suo metro
  const mu=(P.muF+P.muR)/2*P.tGrip*fondo();
  /* QUANTO GRIP SI PERDE IN CURVA. Il peso passa sulle ruote esterne (t = quota spostata) e la gomma carica il doppio non tiene il doppio:
     tra interna che perde peso ed esterna che ne prende, l'assale cala di sensibilità·t². Se la strada schiaccia l'auto (peso = quante volte il suo) cala ancora */
  let t=Math.min(1,2*P.wtScale*0.85*mu*altBar()/P.tr); if(P.ruoteV) t=Math.max(t,alzata(mu)); const resta=peso=>Math.max(0.4,1-P.loadSens*(t*t+Math.max(0,peso-1))), aLat=0.85*mu*resta(1)*g*PRESA; A_BRK=0.75*mu*g*(P.abs?1:0.85)*PRESA; ALI=(P.alaF+P.alaR)/(P.mass*g);
  for(let i=0;i<N;i++){ let k=0; for(let j=-6;j<=6;j++) k+=Math.abs(K[(i+j+N)%N]); k/=13;
    /* serve v²·curvatura = e·g + μ·(g + v²·(calo + e·curvatura)), con e = contropendenza (≤ 0): da qui v. Con calo ed e = 0 è la formula di sempre */
    if(giu) ks[i]=k;
    if(!QUOTA){ const e=contro(pe,K,i,k); VPROF[i]=Math.min(75,Math.sqrt(Math.max(.1*g,aLat*grip(i)+e*g)/Math.max(k-aLat*grip(i)/g*(giu[i]*inCurva(k)+e*k),1e-4))); }
    else { /* STRADA INCLINATA E SCOLLINI. Inclinata verso l'interno (e>0): una parte del peso tira già l'auto dentro la curva, e la curva stessa la schiaccia a terra.
              Uno scollino (quota che curva in giù, z<0) toglie peso e quindi grip, una compressione ne aggiunge:
              v²·curvatura = e·g + μ·(g + v²·(e·curvatura + z)), e da qui si ricava v */
      const e=(INCL[i]-(CANALA?2*CANALA[i]*(corsia??dellaLinea(i))/(mezza(i)*mezza(i)):0))*Math.sign(K[i]), q=j=>QUOTA[(i+j+N)%N], z=(q(5)-2*q(0)+q(-5))/25+ALI*g;      // le ali schiacciano come una conca che non finisce mai
      /* il peso in curva dipende dalla velocità e la velocità dal grip: si parte dal peso normale e si corregge, bastano pochi giri */
      let peso=1; for(let n=0;n<6;n++){ const m=0.85*mu*grip(i)*resta(peso)*PRESA; VPROF[i]=Math.min(110,Math.sqrt(g*Math.max(0.1,m+e)/Math.max(k-m*(e*k+z),1e-4))); peso=(peso+Math.min(4,Math.max(0,1+VPROF[i]*VPROF[i]*(e*k+z)/g)))/2; } } }
  if(ALI&&!QUOTA) for(let i=0;i<N;i++){ /* CON LE ALI la velocità dipende dal grip e il grip dalla velocità: si parte da quella senza ali e si corregge, fermandosi a metà strada ogni volta */
    let k=0; for(let j=-6;j<=6;j++) k+=Math.abs(K[(i+j+N)%N]); k/=13; const dosso=giu?giu[i]*inCurva(k):0, e=contro(pe,K,i,k); let v=VPROF[i];
    for(let n=0;n<16;n++){ const m=aLat*grip(i)*Math.max(0.4,1-P.loadSens*ALI*v*v)/g; v=(v+Math.min(75,Math.sqrt(Math.max(.1,m+e)*g/Math.max(k-m*(dosso+ALI*g+e*k),1e-4))))/2; } VPROF[i]=v; }
  if(giu) margineDosso(giu,ks);
  if(LIM) for(let i=0;i<N;i++) VPROF[i]=Math.min(VPROF[i],LIM[i]);
  for(let k=2*N-1;k>=0;k--){ const i=k%N, j=(i+1)%N; VPROF[i]=Math.min(VPROF[i],Math.sqrt(VPROF[j]*VPROF[j]+2*frenata(grip(i),VPROF[j])*DS[i])); }
}
/* lo stesso conto per un'altra auto (quella montata adesso) o per un'altra corsia, senza toccare il tuo profilo */
export function profiloPer(K,DS,corsia,presa=1){ const era=VPROF, fr=A_BRK, fo=FONDO, al=ALI, sc=SCONNESSO, li=LIM, pr=PRESA; VPROF=null; PENDENZA=false; computeProfile(K,DS,corsia,presa); PENDENZA=true; const v=VPROF; VPROF=era; A_BRK=fr; FONDO=fo; ALI=al; SCONNESSO=sc; LIM=li; PRESA=pr; return v; }
/* la tenuta in curva che questo conto dà all'auto montata, in g, a v m/s, su asfalto piano, liscio e senza pendenze: è la stessa formula di profilo(), punto per punto.
   Serve a confrontarla con quella misurata sul piazzale (piloti.js) */
export function presaCalcolata(v){ const mu=(P.muF+P.muR)/2*P.tGrip*fondo(); let t=Math.min(1,2*P.wtScale*0.85*mu*altBar()/P.tr); if(P.ruoteV) t=Math.max(t,alzata(mu));
  const q=(P.alaF+P.alaR)/(P.mass*g)*v*v; return 0.85*mu*Math.max(0.4,1-P.loadSens*(t*t+q))*(1+q); }
/* stato di un punto davanti, a k metri: ci arrivi alla velocità giusta frenando da adesso?
   margine = metri che restano dopo la frenata necessaria. 0 verde, 1 giallo (frena adesso), 2 rosso (non ci arrivi) */
/* m = metri di rettilineo che ti restano prima di DOVER frenare.
   Rosso quando restano meno dei metri che percorri nel tempo di "anticipo" (reazione + pedale): frena adesso.
   Giallo un secondo prima del rosso (almeno 15 m): preparati. */

const media=(a,b)=>Math.sqrt((a*a+b*b)/2);
/* LINEA A SFUMATURA (voce 59, richiesta di Lorenzo: «è quasi sempre rossa, gialla per pochissimo»).
   Per ogni punto davanti, a k metri, la domanda è: «se tengo questa velocità fino a qui e poi freno, quanto devo frenare?»
   VPROF di quel punto è la velocità più alta da cui, frenando AL MASSIMO da lì, si fanno tutte le curve dopo.
   Quindi: se vai più forte di VPROF lì, da quel punto non ci arrivi più → rossa piena.
   Se vai più piano, contro ogni punto j più lento che viene dopo: r = (v² − Vj²)/(Vk² − Vj²) = frenata che ti serve / frenata massima.
   Esempio: curva a 80 km/h, nel punto VPROF dice 150 km/h. Arrivandoci a 120 km/h basta frenare al 54% (gialla), a 140 all'84% (arancio), oltre 150 rossa.
   Così guardando avanti si vede DOVE conviene frenare: il punto in cui diventa rossa è l'ultimo utile.
   Andando avanti verso la curva r non può scendere (più tardi freni, più forte devi frenare): si tiene il più alto incontrato,
   così le curvette non fanno sfarfallare i colori. Dopo il rosso, appena la velocità torna sotto il limite (centro curva passato) si riparte da zero.
   Esce in livello[k/2]: -1 verde (da lì non c'è niente per cui frenare), da 0 a 1 dal giallo all'arancio
   (0 fino a LINEA_COMODA, 1 vicino al limite), 2 rossa piena. In uscita di curva verde: lì si accelera.
   Conti: circa 130 × 150 confronti a fotogramma, qualche decimo di millisecondo nel caso peggiore. La fisica non la vede. */
const LIV=new Float32Array(131);
export function livelliLinea(sp,i0){
  const LUNGA=QUOTA?700:300, com=stato.LINEA_COMODA, s2=sp*sp; let prima=0, rosso=false;
  for(let a=0;a<131;a++){ const ik=(i0+2*a)%N, vk=VPROF[ik]; let r=0;
    if(sp>5&&sp>=vk) r=2;
    else if(sp>5) for(let d=2;d<=LUNGA;d+=2){ const v=VPROF[(ik+d)%N]; if(v>=sp) continue; const q=(s2-v*v)/Math.max(1e-6,vk*vk-v*v); if(q>r) r=q; }
    if(r>=1){ rosso=true; LIV[a]=2; continue; }
    if(rosso){ rosso=false; prima=0; }              // passato il punto più lento: si guarda la curva dopo da zero
    r=Math.max(r,prima); prima=r;
    LIV[a]=r<=0?-1:Math.max(0,(r-com)/Math.max(0.01,1-com)); }
  return LIV;
}               // velocità a metà della frenata: con le ali si frena forte all'inizio e meno alla fine
export function speedState(sp,i,k){
  const v=VPROF[i]; if(sp<=v) return 0;
  const m=k-(sp*sp-v*v)/(2*frenata(Math.min(grip(i),grip((i-k+2*N)%N)),media(sp,v)));   // se si frena sulla terra serve più strada
  const red=sp*stato.WARN_T, yel=red+Math.max(15,sp*1.0);
  return m>yel?0:m>red?1:2;
}

/* QUANDO mostrare la linea sulla pista (stile Gran Turismo): solo avvicinandosi a una staccata, poi fino a centro curva.
   Cerca nei prossimi 260 m il punto per cui resta meno margine prima di dover frenare; se ci arrivi entro i secondi
   scelti col cursore "Compare prima della staccata", la linea si accende e resta accesa finché non hai superato il punto
   più lento della curva. Se una curva si fa senza frenare, la linea non compare: non avrebbe niente da dirti.
   linea.a = opacità (0–1, sfuma in un terzo di secondo), linea.fine = fin dove disegnarla, in metri davanti all'auto. */
export const linea={a:0,fine:0,mira:-1,urg:0,arrivo:0,ok:false,dRosso:0};
/* mira, urg e ok servono anche alla marcia consigliata (contagiri.js):
   mira = punto più lento della curva che arriva (-1 = nessuna); urg = quanto è vicina la frenata, 0 quando la linea compare e 1 quando
   diventa rossa, e non torna indietro finché non cambia curva; arrivo = strada già fatta tra il
   punto di frenata (0) e il centro curva (1); ok = sei già alla velocità giusta per quella curva */
export function aggiornaLinea(sp,i0,dt,soloStaccata){
  const avanti=i=>(i-i0+N)%N;
  const LUNGA=QUOTA?700:300;                              // da 280 km/h si frena per più di 300 m
  if(linea.mira>=0){ const d=avanti(linea.mira); if(d>LUNGA||sp<2) linea.mira=-1; }
  const prima=linea.mira;        // curva superata (o auto ferma): fine
  let kMin=-1, resta=sp*(stato.WARN_T+stato.LINEA_T);                                    // metri percorsi da qui al momento di frenare, avviso compreso
  for(let k=0;k<260&&sp>5;k+=2){ const i=(i0+k)%N, v=VPROF[i]; if(sp<=v) continue;
    const m=k-(sp*sp-v*v)/(2*frenata(Math.min(grip(i),grip(i0)),media(sp,v))); if(m<resta){ resta=m; kMin=k; } }
  const vicina=sp>5&&kMin>=0?1-Math.max(0,Math.min(1,(resta/sp-stato.WARN_T)/stato.LINEA_T)):0;
  if(kMin>=0){ let k=kMin; while(k<LUNGA && VPROF[(i0+k+1)%N]<VPROF[(i0+k)%N]-1e-4) k++;   // dalla staccata scendo fino al punto più lento
    linea.mira=(i0+k)%N; }
  const salto=prima<0||linea.mira<0||Math.abs((linea.mira-prima+1.5*N)%N-N/2)>25;      // curva nuova (più di 25 m da quella di prima): si riparte da zero
  stato.staccata=linea.mira>=0;
  linea.urg=linea.mira<0?0:salto?vicina:Math.max(linea.urg,vicina);
  const manca=linea.mira<0?0:avanti(linea.mira);
  if(linea.urg<1) linea.dRosso=linea.arrivo=0; else { if(!linea.dRosso||salto) { linea.dRosso=Math.max(20,manca); linea.arrivo=0; } linea.arrivo=Math.max(linea.arrivo,Math.min(1,1-manca/linea.dRosso)); }
  linea.ok=linea.mira>=0&&sp<=VPROF[linea.mira]*(linea.ok&&!salto?1.04:1);             // due soglie: al limite non deve sfarfallare
  if(!soloStaccata){ linea.a=1; linea.fine=260; return; }
  const acceso=linea.mira>=0; if(acceso) linea.fine=Math.min(260,avanti(linea.mira)+15);   // 15 m oltre, per vedere come si esce
  linea.a=Math.max(0,Math.min(1,linea.a+(acceso?dt:-dt)/0.33));
}
