import { stato } from './stato.js';
import { P } from './parametri.js';
import { PISTA, CL, N, TAN, HALF, QUOTA, INCL, CANALA, FONDI, CORRIDOIO, sullaStrada, traMetri, minX, minY, maxX, maxY, LARGHE, mezza } from './pista.js';

/* =====================================================================
   TERRENO: altezza del suolo in metri
   - colline e avvallamenti lisci (Hm): somme di "campane" (gaussiane)
   - asperità (Hb): onde di 4,4–6,8 m, fino a circa ±10 cm, solo nel tratto ondulato in fondo al rettilineo basso
   Sul piazzale è tutto piatto.
   ===================================================================== */
export let JMP=null; let JBOX=null, DOSSI=[], BUCHE=[];                        // JMP = la rampa di questa pista, se c'è
export function caricaTerreno(){ JMP=PISTA.rampa||null; JBOX=null; R_IN=HALF+0.5; R_OUT=HALF+9; PAES=null; preparaSalti(); if(QUOTA){ DOSSI=BUCHE=[]; paesaggio(); return; }
  DOSSI=(PISTA.rilievi||[]).filter(r=>r.tipo==='dosso').map(riquadro); BUCHE=(PISTA.rilievi||[]).filter(r=>r.tipo!=='dosso').map(riquadro); }
/* RILIEVI IN COORDINATE DI PISTA: s = metri lungo la linea centrale, lat = metri di lato. Così un dosso resta
   perpendicolare alla strada anche in curva. Prima guardo se il punto cade nel riquadro del rilievo (costa niente),
   e solo allora cerco il metro di pista più vicino. */
let R_IN=9.5, R_OUT=18;                                     // pieni su tutto l'asfalto, sfumano a zero sull'erba
function riquadro(r){
  const s0=r.s, s1=Math.ceil(r.fine||r.s+(r.lungo||r.su+r.giu)), q=CL.slice(s0,s1+1), X=q.map(p=>p[0]), Y=q.map(p=>p[1]);
  return {...r,s0,s1,x0:Math.min(...X)-R_OUT,x1:Math.max(...X)+R_OUT,y0:Math.min(...Y)-R_OUT,y1:Math.max(...Y)+R_OUT};
}
function rilievo(r,x,y){
  if(x<r.x0||x>r.x1||y<r.y0||y>r.y1) return 0;
  let j=r.s0, bd=1e18; for(let i=r.s0;i<=r.s1;i++){ const dx=x-CL[i][0],dy=y-CL[i][1],d=dx*dx+dy*dy; if(d<bd){bd=d;j=i;} }
  const dx=x-CL[j][0], dy=y-CL[j][1], s=j+dx*TAN[j][0]+dy*TAN[j][1], lat=-dx*TAN[j][1]+dy*TAN[j][0];
  return forma(r,s,lat);
}
/* BUCHE A SCALINO (voce 93, 26 dicembre 2026; Lorenzo: «la ruota scende giù velocemente e poi sboom, trova lo scalino per risalire»). Una forma sola per la fisica e per il disegno (buche3d.js):
   contorno irregolare, uno dei sei tipi, fondo piatto. dentroBuca = metri dentro il bordo (negativo = fuori). Il bordo sale in 22 cm e non di colpo: una gomma con 32 cm di raggio lo scavalca così,
   comincia a salire prima di arrivarci, e a 150 all'ora un passo di fisica copre 17 cm */
const SCALINO=.22, tipiBuca=[...Array(6)].map((_,s)=>{ const dado=(x,y)=>{ const f=Math.sin(x*127.1+y*311.7)*43758.5453; return f-Math.floor(f); }, n=11+s%3;
  return {dove:[...Array(n)].map((_,q)=>(q+.7*(dado(q+20,s)-.5))/n*2*Math.PI), raggio:[...Array(n)].map((_,q)=>.64*(.84+.32*dado(q*3+1,s*5+2)))}; });
export const tipoBuca=(s,l)=>Math.abs(Math.round(s*7+l*13))%6;
export function dentroBuca(k,ra,x,y){ const {dove,raggio}=tipiBuca[k], n=dove.length; let a=Math.atan2(y,x); if(a<dove[0]) a+=2*Math.PI;
  let q=n-1; while(q>0&&dove[q]>a) q--; const j=(q+1)%n, a0=dove[q], a1=dove[j]+(j?0:2*Math.PI), x0=ra*raggio[q]*Math.cos(a0), y0=ra*raggio[q]*Math.sin(a0), x1=ra*raggio[j]*Math.cos(a1), y1=ra*raggio[j]*Math.sin(a1);
  return ((x1-x0)*(y-y0)-(y1-y0)*(x-x0))/Math.hypot(x1-x0,y1-y0); }
/* il punto è dentro una buca a scalino, o a mezzo metro? (per il suono del colpo) */
export const inBuca=(x,y)=>!!PISTA.bucheVere&&PISTA.rilievi.some(r=>r.tipo==='buche'&&r.lista.some(([s,l,ra])=>{ const i=Math.floor(s)%N; return Math.hypot(x-CL[i][0]+TAN[i][1]*l,y-CL[i][1]-TAN[i][0]*l)<ra+.5; }));
/* la forma di un rilievo, già in coordinate di pista */
function forma(r,s,lat){
  let m=LARGHE?1-smooth(mezza(s)+.5,mezza(s)+9,Math.abs(lat)):1-smooth(R_IN,R_OUT,Math.abs(lat)); const u=s-r.s0, T=s=>(1-Math.cos(2*Math.PI*s))/2;       // T: campana liscia, 0 → 1 → 0
  if(m<=0||u<=0||s>=r.s1) return 0;
  if(r.da!==undefined&&r.tipo!=='crepa'&&!r.lista){ const w=r.sfuma||1; m*=smooth(r.da-w,r.da,lat)*(1-smooth(r.a,r.a+w,lat)); if(m<=0) return 0; }      // solo su una parte della strada (voce 58)
  if(r.tipo==='dosso') return m*r.h*(u<r.su?(1-Math.cos(Math.PI*u/r.su))/2:(1+Math.cos(Math.PI*Math.min(1,(u-r.su)/r.giu)))/2);
  if(r.tipo==='cunette') return m*r.h*(2*T(u/r.passo)-1)*smooth(0,4,u)*(1-smooth(r.s1-r.s0-4,r.s1-r.s0,u));
  /* PAVÉ: pietre messe male. Tre onde corte che non vanno mai a tempo, circa un centimetro e mezzo in tutto: le ruote di destra e di sinistra ballano ognuna per conto suo */
  if(r.tipo==='pave') return m*smooth(0,3,u)*(1-smooth(r.s1-r.s0-3,r.s1-r.s0,u))*(0.004*Math.sin(s*2.9+lat*1.7)+0.003*Math.sin(s*4.3-lat*2.9)+0.003*Math.sin(s*1.7+lat*4.1));
  if(r.tipo==='avvallamento') return -m*r.p*T(Math.min(1,u/r.lungo));
  /* CREPA: una lastra d'asfalto rialzata. Spigolo che sale in 25 cm e si riabbassa piano in un metro e mezzo: la ruota prende il colpo secco
     in salita e quasi niente in discesa. Se fosse solo una fessura stretta, a 200 km/h la fisica (un passo ogni 23 cm) potrebbe scavalcarla */
  if(r.tipo==='crepa'){ const d=s-crepaS(r,lat); if(d<=0||d>=1.75||lat<r.da-0.3||lat>r.a+0.3) return 0;
    return r.h*smooth(r.da-0.3,r.da+0.3,lat)*(1-smooth(r.a-0.3,r.a+0.3,lat))*(d<0.25?smooth(0,0.25,d):1-smooth(0.25,1.75,d)); }
  if(PISTA.bucheVere&&r.tipo==='buche'&&P.bucaS>0){ let h=0; for(const [bs,bl,ra,p] of r.lista){ const a=s-bs, b=lat-bl, q=(a*a+b*b)/(ra*ra); if(q>=1) continue; const t=TAN[Math.floor(bs)%N];      // il contorno è disegnato in metri del mondo
      h-=p*((1-P.bucaS)*(1-q)*(1-q)+P.bucaS*smooth(0,SCALINO,dentroBuca(tipoBuca(bs,bl),ra,a*t[0]-b*t[1],a*t[1]+b*t[0]))); } return m*h; }
  let h=0; for(const [bs,bl,ra,p] of r.lista)   // buche strette e conche larghe: stessa forma, misure diverse
  { const q=((s-bs)**2+(lat-bl)**2)/(ra*ra); if(q<1) h-=p*(1-q)*(1-q); } return m*h;   // buche: conche tonde
}
function smooth(e0,e1,v){ const t=Math.max(0,Math.min(1,(v-e0)/(e1-e0))); return t*t*(3-2*t); }
/* a che metro passa una crepa, a seconda di dove sei di lato: "storta" = quanti metri avanza da un bordo all'altro (così le ruote la prendono una alla volta) */
export const crepaS=(r,lat)=>r.s+1+(r.storta||0)*(lat-r.da)/(r.a-r.da)+0.22*Math.sin(lat*1.9+r.s)+0.12*Math.sin(lat*4.7+2*r.s);
const ingombro=r=>r.tipo==='crepa'?[r.s-Math.abs(r.storta||0)-1,r.s+Math.abs(r.storta||0)+4]:r.lista?[Math.min(...r.lista.map(b=>b[0]-b[2]))-1,Math.max(...r.lista.map(b=>b[0]+b[2]))+1]:[r.s,Math.ceil(r.fine||r.s+(r.lungo||r.su+r.giu))];

/* TERRENO DELLE PISTE A TRATTI
   Dentro il "corridoio" (asfalto, cordoli, erba, barriera) la quota è quella della strada più l'inclinazione di lato. L'inclinazione finisce con il cordolo:
   oltre, l'erba si spiana in 8 m, come il terrapieno di una parabolica vera.
   Fuori dal corridoio non ci va nessuno, ma si vede: una griglia larga si appoggia alle quote della strada come un telo teso (ogni punto = media dei vicini) */
let PAES=null, PW=0, PH=0, VICINI=[]; const PCEL=6;
const mezzaQ=s=>LARGHE?traMetri(LARGHE,s):HALF;
const spianato=(lat,m)=>{ const b=m+1.6, a=Math.abs(lat), u=Math.min(1,Math.max(0,(a-b)/8)); return Math.sign(lat)*(Math.min(a,b)+8*(u-u*u*u+u*u*u*u/2)); };
const quotaStrada=q=>{ const m=mezzaQ(q.s), l=spianato(q.lat,m); return traMetri(QUOTA,q.s)-traMetri(INCL,q.s)*l+(CANALA?traMetri(CANALA,q.s)*(l/m)**2:0)+(SALTI?alzaSalti(q.s,q.lat):0); };
/* SALTI DI LATO (PISTA.salti, solo piste a tratti). A differenza di dossi e buche, che muovono solo le ruote, alzano la strada stessa: l'auto vola davvero (fisica.js stacca quando
   la strada scende sotto di lei più in fretta di quanto lei cada). Ognuno occupa solo una parte della carreggiata, tra i lati da e a, e si raccorda ai fianchi in "sfuma" metri:
   così si sceglie da che parte passare. Non entrano nella QUOTA, che viene lisciata su 51 m e arrotonderebbe il labbro di un dente.
   - dente: rampa che si fa sempre più ripida fino al labbro (come la rampa dell'Originale), poi la fossa di atterraggio: la discesa che segue la traiettoria fa toccare terra piano
   - gobba: sale e riscende con due mezze onde, anche di lunghezza diversa (panettone corto e ripido, collinetta lunga e morbida) */
let SALTI=null;
function preparaSalti(){ SALTI=PISTA.salti&&QUOTA?PISTA.salti.map(o=>({...o,lungo:o.forma==='dente'?o.rampa+o.giu+o.su:o.su+o.giu,w:o.sfuma||4.5})):null; }
function profiloSalto(o,u){
  if(o.forma==='dente'){ if(u<o.rampa) return o.h*(u/o.rampa)**2; let t=u-o.rampa; if(t<o.giu) return o.h-o.fossa*(1-Math.cos(Math.PI*t/o.giu))/2;
    t-=o.giu; const b=o.h-o.fossa; return b*(1+Math.cos(Math.PI*Math.min(1,t/o.su)))/2; }
  return u<o.su?o.h*(1-Math.cos(Math.PI*u/o.su))/2:o.h*(1+Math.cos(Math.PI*Math.min(1,(u-o.su)/o.giu)))/2; }
export function alzaSalti(s,lat){ let h=0; for(const o of SALTI){ const u=s-o.s; if(u<=0||u>=o.lungo) continue; const m=smooth(o.da-o.w,o.da,lat)*(1-smooth(o.a,o.a+o.w,lat)); if(m>0) h+=m*profiloSalto(o,u); } return h; }
/* la campagna ai lati sta alla quota della strada e segue solo un poco l'inclinazione: dietro la barriera di una parabolica scende (o sale) una scarpata di una decina di metri */
const campagna=q=>traMetri(QUOTA,q.s)+Math.max(-1.2,Math.min(1.2,quotaStrada(q)-traMetri(QUOTA,q.s)));
/* PRATO STRETTO (PISTA.prato, metri dal centro della strada). Di norma il prato segue la quota della strada fino in fondo al corridoio. Se però due pezzi di pista
   corrono vicini a quote diverse i corridoi si accavallano, e dove finisce uno e comincia l'altro il terreno farebbe un gradino. Con "prato" la fascia che segue la strada
   finisce prima, subito dopo la barriera, e in mezzo resta posto per il telo teso, che scende piano da una quota all'altra. Deve essere meno della metà della distanza tra le due strade */
/* RACCORDO (PISTA.raccordo: true, insieme a "prato"). Dentro un tornante stretto il prato dei due bracci si accavalla: oltre il centro della curva il pezzo di strada più vicino
   cambia di colpo, e con lui la quota. Qui misuro quanto posto c'è davvero: per ogni metro e ogni lato, il raggio del cerchio più grande che tocca la strada lì e non tocca nessun altro pezzo.
   Al 72% di quel raggio il prato smette di seguire la strada e comincia il telo teso */
let LIBERO=null; const VERSO=[1,-1];
function postoLibero(){ LIBERO=VERSO.map(v=>{ const a=new Float64Array(N).fill(60);
    for(let i=0;i<N;i++){ const [x,y]=CL[i], nx=-TAN[i][1]*v, ny=TAN[i][0]*v; for(let j=0;j<N;j++){ const dx=CL[j][0]-x, dy=CL[j][1]-y; if(dx>90||dx<-90||dy>90||dy<-90||Math.abs(i-j)<4||Math.abs(i-j)>N-4) continue; const d=dx*nx+dy*ny; if(d>.05) a[i]=Math.min(a[i],(dx*dx+dy*dy)/(2*d)); } }
    const m=a.map((_,i)=>{ let q=1e9; for(let k=-5;k<=5;k++) q=Math.min(q,a[(i+k+N)%N]); return q; }); return m.map((_,i)=>{ let s=0; for(let k=-5;k<=5;k++) s+=m[(i+k+N)%N]; return s/11; }); }); }
const fin=q=>{ const b=CORRIDOIO-10.5; return LIBERO?Math.min(b,Math.max(mezzaQ(q.s)+1.7,.72*traMetri(LIBERO[q.lat>0?0:1],q.s))):b; };
const telo=(q,b)=>LIBERO?Math.min(PISTA.prato,Math.max(b+.8,.97*traMetri(LIBERO[q.lat>0?0:1],q.s))):PISTA.prato;
function paesaggio(){
  LIBERO=null; if(PISTA.raccordo) postoLibero();
  VICINI=Array.from({length:Math.ceil(N/10)+1},()=>[]);                        // per ogni 10 m di pista, i rilievi che la toccano
  for(const r of [...(PISTA.rilievi||[]),...FONDI.filter(f=>f.tipo==='pave').map(f=>({tipo:'pave',s:f.da,fine:f.a}))]){ const [a,b]=ingombro(r), o={...r,s0:a,s1:b}; if(r.tipo!=='crepa'&&!r.lista) o.s0=r.s; for(let k=Math.max(0,Math.floor(a/10));k<=Math.min(VICINI.length-1,Math.floor(b/10));k++) VICINI[k].push(o); }
  PW=Math.ceil((maxX-minX)/PCEL)+2; PH=Math.ceil((maxY-minY)/PCEL)+2; const h=new Float32Array(PW*PH), fisso=new Uint8Array(PW*PH); let m=0; for(const q of QUOTA) m+=q/N;
  for(let j=0;j<PH;j++) for(let i=0;i<PW;i++){ const q=sullaStrada(minX+i*PCEL,minY+j*PCEL), o=j*PW+i; if(q.ok&&(!PISTA.prato||Math.abs(q.lat)<=(LIBERO?fin(q):CORRIDOIO-9.5))){ h[o]=campagna(q); fisso[o]=1; } else h[o]=m; }
  for(let giro=0;giro<260;giro++) for(let j=0;j<PH;j++) for(let i=0;i<PW;i++){ const o=j*PW+i; if(fisso[o]) continue;
    const v=(h[i?o-1:o+1]+h[i<PW-1?o+1:o-1]+h[j?o-PW:o+PW]+h[j<PH-1?o+PW:o-PW])/4; h[o]+=1.85*(v-h[o]); }
  PAES=h;
}
function quotaTratti(x,y){
  const q=sullaStrada(x,y), bordo=q.ok?fin(q):0; if(q.ok&&Math.abs(q.lat)<bordo) return quotaStrada(q);
  const a=Math.max(0,Math.min(PW-1.001,(x-minX)/PCEL)), b=Math.max(0,Math.min(PH-1.001,(y-minY)/PCEL)), i=Math.floor(a), j=Math.floor(b), u=a-i, v=b-j, o=j*PW+i;
  const p=(PAES[o]*(1-u)+PAES[o+1]*u)*(1-v)+(PAES[o+PW]*(1-u)+PAES[o+PW+1]*u)*v;
  if(!q.ok) return p;
  if(PISTA.prato){ const w=smooth(bordo,telo(q,bordo),Math.abs(q.lat)); return quotaStrada(q)*(1-w)+p*w; }
  const a1=Math.abs(q.lat), w=smooth(bordo,CORRIDOIO-1,a1), lontano=smooth(CORRIDOIO-1,CORRIDOIO,a1); return quotaStrada(q)*(1-w)+w*(campagna(q)*(1-lontano)+p*lontano);
}
function bucheTratti(x,y){ const q=sullaStrada(x,y); if(!q.ok) return 0; let h=0; for(const r of VICINI[Math.floor(q.s/10)]) if(q.s>r.s0&&q.s<r.s1) h+=forma(r,q.s,q.lat); return h; }
caricaTerreno();
function jumpProf(s){
  const {H,L0,Lr,dip,Ld,Lu}=JMP, lip=L0+Lr;
  if(s<L0) return 0;
  if(s<lip) return H*((s-L0)/Lr)**2;
  let t=s-lip; const top=H;                 // labbro netto: la discesa parte piatta e poi si fa ripida, senza un secondo spigolo
  if(t<Ld) return top-dip*(1-Math.cos(Math.PI*t/Ld))/2;
  t-=Ld; const bot=top-dip;
  if(t<Lu) return bot-bot*(1-Math.cos(Math.PI*t/Lu))/2;
  return 0;
}
function HjR(x,y){
  if(!JMP) return 0;
  if(!JBOX){ let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9; for(let i=0;i<=JMP.S1;i++){x0=Math.min(x0,CL[i][0]);x1=Math.max(x1,CL[i][0]);y0=Math.min(y0,CL[i][1]);y1=Math.max(y1,CL[i][1]);}
    JBOX=[x0-JMP.WOUT,x1+JMP.WOUT,y0-JMP.WOUT,y1+JMP.WOUT]; }
  if(x<JBOX[0]||x>JBOX[1]||y<JBOX[2]||y>JBOX[3]) return 0;
  let bj=0,bd=1e18; for(let i=0;i<=JMP.S1;i++){const dx=x-CL[i][0],dy=y-CL[i][1],d=dx*dx+dy*dy; if(d<bd){bd=d;bj=i;}}
  const t=(x-CL[bj][0])*TAN[bj][0]+(y-CL[bj][1])*TAN[bj][1], lat=Math.abs(-(x-CL[bj][0])*TAN[bj][1]+(y-CL[bj][1])*TAN[bj][0]);
  const m=1-smooth(JMP.WIN,JMP.WOUT,lat); if(m<=0) return 0;
  return m*jumpProf(Math.max(0,bj+t));
}
export function HmR(x,y){ if(PAES) return quotaTratti(x,y); let h=HjR(x,y); for(const r of DOSSI) h+=rilievo(r,x,y); for(const [cx,cy,a,s] of PISTA.colline){ const d2=(x-cx)**2+(y-cy)**2; h+=a*Math.exp(-d2/(2*s*s)); } return h; }
/* il fondo DISEGNATO: dove le buche hanno la loro profondità (buche3d.js) il terreno lì resta piano, se no si scaverebbe due volte */
export const HbDis=(x,y)=>{ if(!PISTA.bucheVere) return HbR(x,y); let h=0; for(const r of BUCHE) if(r.tipo!=='buche') h+=rilievo(r,x,y); return h; };
export function HbR(x,y){
  if(PAES) return bucheTratti(x,y);
  let h=0; for(const r of BUCHE) h+=rilievo(r,x,y);
  const O=PISTA.onde; if(!O) return h;
  const BUMP_A=O.a, BUMP_B=O.b, BUMP_W=O.larghezza, BUMP_H=O.h;
  const ax=BUMP_B[0]-BUMP_A[0], ay=BUMP_B[1]-BUMP_A[1], l2=ax*ax+ay*ay;
  const t=Math.max(0,Math.min(1,((x-BUMP_A[0])*ax+(y-BUMP_A[1])*ay)/l2));
  const d=Math.hypot(x-(BUMP_A[0]+ax*t),y-(BUMP_A[1]+ay*t));
  const m=(1-smooth(BUMP_W-3,BUMP_W,d))*smooth(0,0.1,t)*(1-smooth(0.9,1,t)); if(m<=0) return 0;
  const P2=2*Math.PI;
  // onda principale di traverso al rettilineo (tôle ondulée), più un'onda obliqua che rende diversi i due lati (rollio)
  const L2=Math.sqrt(l2), ux=ax/L2, uy=ay/L2, sAl=(x-BUMP_A[0])*ux+(y-BUMP_A[1])*uy, sAc=-(x-BUMP_A[0])*uy+(y-BUMP_A[1])*ux;
  return m*BUMP_H*(0.75*Math.sin(P2*sAl/5.5)+0.4*Math.sin(P2*(sAl*0.6+sAc*0.8)/6.3+1.1));
}
export const Hm=(x,y)=>stato.mode==='pista'?HmR(x,y):0, Hb=(x,y)=>stato.mode==='pista'?HbR(x,y):0, Hall=(x,y)=>Hm(x,y)+Hb(x,y);
