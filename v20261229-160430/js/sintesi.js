/* =====================================================================
   SINTESI DEL SUONO: calcola l'onda campione per campione. Non sa nulla del gioco: riceve i valori di AE e riempie un blocco di numeri.
   Gira su un FILO A PARTE, quello dell'audio (AudioWorklet): così il disegno non deve mai aspettare il suono. Prima stavano sullo stesso filo:
   ogni 43 ms arrivava un blocco da calcolare, e su un telefono un blocco poteva rubare mezzo fotogramma (scatti).
   Per questo il file non importa niente: lo caricano sia la pagina (audio.js) sia il filo dell'audio, che non vede gli altri moduli.
   ===================================================================== */
/* Modello fisico del motore: porting di Antonio-R1/engine-sound-generator (MIT, © 2021-2022 Antonio-R1),
   basato su Baldan et al., "Physically informed car engine sound synthesis for virtual and augmented environments".
   Ogni tubo è una "guida d'onda": due linee di ritardo (onda che va e onda che torna) con riflessioni alle estremità.
   Adattato: lunghezze scalate sulla frequenza di campionamento,
   e il carico (gas) aumenta la forza dello scoppio e il soffio dell'aspirazione. */
function makeEngineModel(sr, opt){
  const K=sr/44100, L=n=>Math.max(1,Math.round(n*K));
  class DL{ constructor(n){this.d=new Float32Array(n);this.i=0;}
    upL(v){this.d[this.i]=v; if(++this.i>=this.d.length)this.i=0;}
    upR(v){this.d[this.i]=v; if(--this.i<0)this.i=this.d.length-1;}
    get(){return this.d[this.i];} }
  class WG{ constructor(n,rl,rr){this.u=new DL(n);this.l=new DL(n);this.rl=rl;this.rr=rr;this.oL=0;this.oR=0;}
    add(vl,vr){ const lo=this.l.get(), up=this.u.get();
      const refL=lo*this.rl; this.oL=lo*(1-this.rl); const refR=up*this.rr; this.oR=up*(1-this.rr);
      this.u.upR(vl+refL); this.l.upL(vr+refR); } }
  const lp=f=>{const a=2*Math.PI*f/sr/(2*Math.PI*f/sr+1); let s=0; return v=>(s+=a*(v-s));};
  const o=Object.assign({cylinders:4,intake:100,exhaust:100,extractor:100,intakeOpen:0.01,intakeClosed:0.95,
    exhaustOpen:0.01,exhaustClosed:0.95,ignitionTime:0.016,pipe:128,pipeRefl:0.01,muffler:[10,15,20,25],action:0.1,outlet:5,outletRefl:0.01},opt);
  const cyl=[];
  for(let i=0;i<o.cylinders;i++) cyl.push({c:new WG(L(10),0.75,0.75),in:new WG(L(o.intake),0.01,o.intakeOpen),
    ex:new WG(L(o.exhaust),o.exhaustClosed,0.01),xt:new WG(L(o.extractor),0.01,0.01)});
  const pipe=new WG(L(o.pipe),o.pipeRefl,o.pipeRefl), muf=o.muffler.map(n=>new WG(L(n),0,o.action)), out=new WG(L(o.outlet),o.outletRefl,o.outletRefl);
  let mL=0,mR=0;
  const lpIn=lp(11000), lpCrank=lp(75), lpBlock=lp(125);
  const lpOut1=lp(7000), lpOut2=lp(7000), lpOut3=lp(7000), lpOut4=lp(7000);   // sopra 7 kHz il motore non dice nulla: lì stavano i clic
  const inv=1/o.cylinders; let rev=0;
  // valvole e pistone in funzione della posizione nel ciclo (0..1 = 2 giri)
  const exV=x=>(x>0.75&&x<1)?-Math.sin(4*Math.PI*x):0, inV=x=>(x>0&&x<0.25)?Math.sin(4*Math.PI*x):0,
        pis=x=>Math.cos(4*Math.PI*x),
        // scoppio: impulso a campana (sin²) lungo il doppio, stessa energia: niente spigolo iniziale = niente clic
        ign=(x,t)=>(x>0&&x<t)?0.71*Math.sin(Math.PI*x/t)**2:0;
  /* sparo = pressione di uno scoppio dentro lo scarico; muto = cilindri fermi: serve ai motori non fisici, che dello scarico usano solo gli scoppi */
  return function step(rpm,load,sparo=0,muto=false){
    let noise=muto?0:lpIn(2*Math.random()-1); if(rpm<25) noise=0;
    noise*=0.06+0.94*load;                            // farfalla chiusa = passa pochissima aria = quasi niente soffio
    const crank=lpCrank(0.25*Math.random());
    let block=0, intake=0, pipeIn=sparo;
    for(let i=0;i<o.cylinders;i++){ const C=cyl[i], x=(rev+i*(inv+crank))%1;
      const ev=exV(x), iv=inV(x);
      C.in.rr=o.intakeOpen*iv+o.intakeClosed*(1-iv); C.c.rl=C.in.rr;
      C.ex.rl=o.exhaustOpen*ev+o.exhaustClosed*(1-ev); C.c.rr=C.ex.rl;
      const amp=muto?0:pis(x)*1.5+ign(x,o.ignitionTime)*5*(0.4+0.6*load);
      const xtL=C.xt.oL, cL=C.c.oL, cR=C.c.oR, inR=C.in.oR;
      C.xt.add(C.ex.oR, pipe.oL);
      C.ex.add(cR, xtL);
      C.c.add(amp+inR*(1-C.in.rr), xtL*(1-C.ex.rl));
      C.in.add(noise*iv, cL*(1-C.in.rr));
      block+=C.c.oL; intake+=C.in.oL; pipeIn+=C.xt.oR;
    }
    rev+=rpm/120/sr; if(rev>1) rev-=1;
    pipe.add(pipeIn, mL); out.add(mR,0);
    const outlet=out.oR;
    // marmitta: più camere in parallelo
    const mi=pipe.oR/muf.length, oi=out.oL/muf.length; mL=0; mR=0;
    for(const m of muf){ mL+=m.oL; mR+=m.oR; m.add(mi,oi); }
    return [lpOut1(lpOut2(intake)), lpBlock(block), lpOut3(lpOut4(outlet))];
  };
}

/* MIX: quanto spazio occupa ogni suono. 1 = il massimo che la scheda audio può riprodurre.
   I suoni continui (motore, gomme, vento, cordoli) insieme restano sotto ~0,45: il resto è spazio LIBERO per i colpi.
   Così un botto si sente perché è davvero più forte del motore, senza abbassare il motore quando arriva
   e senza tagliare le creste (un suono tagliato perde proprio l'attacco, cioè la parte che fa "botta"). */
export const MIX={ fis:0.16, syn:0.21, rec:0.26, camp:0.13, stridio:0.07, ronzio:0.03, vento:1.1, rotola:0.34, cordoli:0.34, muro:0.75, striscia:0.085, scoppi:0.30, botti:0.22, crepe:0.68, fischio:0.034, sfiato:0.30,
  rivali:0.15, gomme:0.42, fondocorsa:[0,0.17,0.24,0.31,0.37,0.43], sottoscocca:[0,0.47,0.52,0.57] };   // in fila: livello 0 (niente), 1, 2, 3…
/* FONDOCORSA: la gomma del tampone. Corpo basso e breve + "toc" medio, che cresce col livello: un colpo forte non è solo
   più alto di volume, è anche più secco e brillante. Il toc serve anche alle casse piccole, che sotto i 150 Hz sono mute. */
function voceTampone(t,L,nz){ const k=(L-1)/4;
  return Math.min(1,t*900)*( Math.exp(-t*(34-10*k))*(0.62*Math.sin(691*t)+0.30*Math.sin(1194*t))
    + (0.50+0.35*k)*Math.exp(-t*65)*(0.55*Math.sin(2073*t)+0.35*Math.sin(3267*t+0.7)+0.5*nz) ); }
/* SOTTOSCOCCA: la lamiera sull'asfalto. Tonfo profondo + modi della lamiera (non in armonia tra loro: per questo suona
   "ferro" e non "nota") + schianto di rumore. Col livello la lamiera risuona più a lungo. */
const LAMIERA=[[151,0.42],[237,0.38],[389,0.34],[617,0.26],[953,0.18]].map(([f,a])=>[2*Math.PI*f,a]);
function voceLamiera(t,L,nz){ const d=26-5*L; let s=0.45*Math.exp(-t*16)*Math.sin(365*t)+0.75*Math.exp(-t*48)*nz;
  for(let k=0;k<5;k++) s+=LAMIERA[k][1]*Math.exp(-t*(d+5*k))*Math.sin(LAMIERA[k][0]*t+k);
  return Math.min(1,t*1200)*s; }
/* BARRIERA DI GOMME: pile di pneumatici legate insieme. La gomma si schiaccia per quasi due decimi di secondo e si mangia tutto lo squillante: niente ferro, niente «toc» secco.
   Quattro cose, ragionate sulla fisica e non copiate da una registrazione: il TONFO grave che scende di nota mentre la pila si schiaccia (90 → 48 Hz); lo SCHIAFFO del battistrada (130-190 Hz,
   serve anche alle casse piccole); lo SCRICCHIOLIO sordo di gomma e paraurti di plastica, più forte nelle botte grosse; e le gomme dietro che SBATTONO tra loro, tre colpetti in ritardo e a caso.
   Ogni botta ha i suoi numeri: due uguali non esistono. f = forza da 0 a 1 */
function voceGomme(f){ let lp=0, lp2=0, md=0; const a=0.92+Math.random()*0.16, eco=[0,1,2].map(k=>({da:0.10+k*0.075+Math.random()*0.05, fr:TAU2*(105+Math.random()*60), q:(0.42-0.1*k)*(0.6+Math.random()*0.5)}));
  return (t,_,nz)=>{ lp+=(nz-lp)*0.07; lp2+=(lp-lp2)*0.07; md+=(nz-md)*0.2; const at=1-Math.exp(-t*420);
    let s=0.75*Math.exp(-t*(15-5*f))*Math.sin(TAU2*a*(48*t+3*(1-Math.exp(-t*14))))+0.85*Math.exp(-t*26)*(Math.sin(TAU2*a*131*t)+0.6*Math.sin(TAU2*a*188*t+0.5))
      +(0.9+0.9*f)*Math.exp(-t*(20-7*f))*3.2*lp2+0.8*f*Math.exp(-t*34)*(md-lp);
    for(const e of eco){ const u=t-e.da; if(u>0) s+=f*e.q*(1-Math.exp(-u*500))*Math.exp(-u*30)*(Math.sin(e.fr*u)+2.2*lp2); }
    return at*s; }; }
/* SPIGOLO di una crepa o di una buca: "toc" secco della ruota e un corpo corto della sospensione. Più breve e più chiaro del fondocorsa: lì cede la molla, qui urta il cerchio */
function voceCrepa(t,f,nz){ return Math.min(1,t*1600)*(Math.exp(-t*55)*0.6*Math.sin(TAU2*92*t)+Math.exp(-t*110)*(0.5*Math.sin(TAU2*245*t)+0.3*f*Math.sin(TAU2*510*t+0.5))+Math.exp(-t*190)*0.45*f*nz); }
const TAU2=Math.PI*2;
/* limite di sicurezza: fino a 0,8 non tocca nulla, oltre arrotonda. Serve solo se capitano insieme urto, lamiera e stridio */
const sicuro=x=>{ const a=Math.abs(x); return a<=0.8?x:Math.sign(x)*(0.8+0.2*Math.tanh((a-0.8)/0.2)); };

/* MOTORE A CAMPIONI: riceve una serie preparata da campioni.js. Un solo contatore di cicli del motore (ciclo) decide dove leggere in TUTTI i pezzi:
   scoppiano insieme, quindi due pezzi vicini si sfumano senza battimenti, e l'intonazione segue i giri da sola (contatore più veloce = lettura più veloce).
   Ogni istante si leggono 4 pezzi: i giri sotto e sopra, ognuno a gas aperto e chiuso */
function voceCampioni(S,sr){
  const D=S.dati, G=S.giri, ult=G.length-2; let ciclo=0, k=0;
  /* tra un numero e l'altro del campione passo con una curva, non con una retta: la retta smussa gli acuti e aggiunge un filo di fruscio */
  const leggi=p=>{ const t=ciclo/p.cicli, q=(t-Math.floor(t))*p.n, i=Math.min(Math.floor(q),p.n-1), f=q-i, n=p.n, a=D[p.da+(i?i-1:n-1)], b=D[p.da+i], c=D[p.da+(i+1)%n], d=D[p.da+(i+2)%n];
    return (b+0.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a))))/32768; };
  /* mescola x e y (forza fx e fy, somiglianza so) e corregge il volume: quello giusto sta a metà strada tra i due */
  let F=0; const mesci=(x,y,w,fx,fy,so)=>{ const a=(1-w)*fx, b=w*fy; F=a+b; const vera=a*a+b*b+2*a*b*so; return ((1-w)*x+w*y)*(vera>0?Math.min(1.6,F/Math.sqrt(vera)):1); };
  return (giri,gas)=>{
    ciclo+=giri/120/sr;
    while(k<ult&&giri>G[k+1]) k++; while(k>0&&giri<G[k]) k--;
    const w=Math.max(0,Math.min(1,(giri-G[k])/(G[k+1]-G[k])));   // sotto il primo e sopra l'ultimo: un pezzo solo, rallentato o accelerato
    /* a tutto gas o a gas chiuso ne bastano due: gli altri due peserebbero zero */
    const A=S.aperto, C=S.chiuso; if(gas>0.9995) return mesci(leggi(A[k]),leggi(A[k+1]),w,A[k].forza,A[k+1].forza,A[k].so)*S.vol;
    if(gas<0.0005) return mesci(leggi(C[k]),leggi(C[k+1]),w,C[k].forza,C[k+1].forza,C[k].so)*S.vol;
    const x=mesci(leggi(A[k]),leggi(A[k+1]),w,A[k].forza,A[k+1].forza,A[k].so), fx=F,
          y=mesci(leggi(C[k]),leggi(C[k+1]),w,C[k].forza,C[k+1].forza,C[k].so), fy=F;
    return mesci(y,x,gas,fy,fx,S.tra[k]+(S.tra[k+1]-S.tra[k])*w)*S.vol;
  };
}

/* SCOPPI NELLO SCARICO: benzina non bruciata che prende fuoco nei tubi caldi, al limitatore e in rilascio. Ogni motore ha i suoi:
   - a campioni: registrati nell'officina dentro lo scarico di QUEL motore (S.scoppi, dal più forte al più debole)
   - tutti gli altri: calcolati adesso, mandando un colpo di pressione nello scarico del modello fisico
   Un colpo = BOTTA (pressione che sale in un attimo e crolla) + STRAPPO (rumore smussato). Solo rumore, com'era prima, suona come un sassolino sulla carrozzeria */
function creaScoppi(sr){
  let voci=[], colpi=[], r1=0, r2=0, coda=0, sec=0.5; const D=0.014, filtro=hz=>2*Math.PI*hz/sr/(2*Math.PI*hz/sr+1); let K=filtro(3200), T=1, R=1;
  return {
    /* secco: 0 = botto morbido (coda lunga, poco strappo), 1 = schiocco (coda corta, tanto strappo). A 0,5 è lo scoppio di sempre */
    spara(forza,S,secco=0.5){ if(secco!==sec){ sec=secco; const x=Math.max(-1.7,2*sec-1); K=filtro(3200*2**x); T=2.2**-x; R=2.6**x; }
      if(S&&S.scoppi.length){ const n=S.scoppi.length, k=Math.max(0,Math.min(n-1,Math.round((1-forza)*n+(Math.random()-0.5)*2)));
        voci.push({D:S.dati,da:S.scoppi[k].da,n:S.scoppi[k].n-1,q:0,passo:(0.93+Math.random()*0.14)*Math.max(0.5,0.7+0.6*secco),v:0.25+0.75*forza}); if(voci.length>14) voci.shift(); }
      else { let t=0, f=forza; for(let k=0;k<3;k++){ colpi.push([-t,f]); t+=0.012+Math.random()*0.035; f*=0.45+Math.random()*0.4; } coda=0.35; } },
    campioni(){ if(!voci.length) return 0; let e=0;                    // scoppi registrati
      for(const o of voci){ const i=Math.floor(o.q), f=o.q-i; e+=(o.D[o.da+i]*(1-f)+o.D[o.da+i+1]*f)/32768*o.v; o.q+=o.passo; }
      if(voci[0].q>=voci[0].n||voci.some(o=>o.q>=o.n)) voci=voci.filter(o=>o.q<o.n); return e; },
    get attivo(){ return coda>0; },
    pressione(dt){ if(coda<=0) return 0; coda-=dt; let e=0, z=0;         // da mandare nello scarico del modello
      for(const c of colpi){ const s=c[0]; c[0]+=dt; if(s>0&&s<D*6){ const su=c[1]*(1-Math.exp(-s/0.0003)); e+=su*Math.exp(-s/(D*0.07*T)); z+=su*Math.exp(-s/(D*0.35*Math.sqrt(T))); } }
      if(colpi.length&&colpi[0][0]>D*6) colpi.shift();
      r1+=K*(2*Math.random()-1-r1); r2+=K*(r1-r2); return 10*e+23*R*z*r2; } };   // tarato perché uno scoppio forte arrivi allo stesso picco di quelli a campioni (MIX.scoppi)
}

/* BOTTI IN RILASCIO (24 dicembre 2026). Quelli di creaScoppi escono come colpetti isolati: «un gracchio brutto», Lorenzo. Un botto si riconosce da due cose: il CORPO (un tonfo grave che scende
   di tono e dura qualche decina di millesimi, non un tic) e la RAFFICA (pa-pa-papà appena chiuso il gas, poi basta). Qui un botto = tonfo + schianto d'aria + coda sorda.
   scCor sfuma dai vecchi (0) a questi (1), scRaf = colpi per raffica, scSec sposta lo schianto da cupo a secco. Tempi e forme sono a orecchio: misure pubblicate non ne ho trovate */
export function creaBotti(sr){ let coda=[], voci=[], a=0, b=0, al=0;
  return {
    raffica(n,rit,benzina,vol){ let t=rit+0.04, f=0.75+0.25*Math.random(); coda=[];
      const m=Math.max(1,Math.round(n*(0.75+0.5*Math.random())*(0.4+0.6*benzina))); for(let k=0;k<m;k++){ coda.push([t,f*vol]); t+=(Math.random()<0.25?0.17:0.065)+0.045*Math.random(); f=Math.max(0.25,f*(0.78+0.3*Math.random())); } },
    basta(){ coda=[]; },
    /* ANTI-LAG da rally: a gas chiuso la benzina brucia nello scarico e tiene in giri la turbina. Botti continui e disordinati finché non si riapre o i giri cadono. Cadenza a orecchio */
    antilag(alSec,vol){ if((al-=1/sr)<0){ al=(Math.random()<0.2?2.2:0.45+0.9*Math.random())/alSec; if(voci.length<12) voci.push([0,vol*(0.35+0.65*Math.random()),0,140*(0.8+0.4*Math.random())]); } },
    campione(secco){ if(!coda.length&&!voci.length) return 0; const dt=1/sr;
      for(const c of coda) c[0]-=dt; while(coda.length&&coda[0][0]<=0){ voci.push([0,coda[0][1],0,125*(0.85+0.3*Math.random())]); coda.shift(); }
      const r=Math.random()*2-1; let e=0;
      /* TIMBRO: a 0 il botto cupo scelto da Lorenzo (24 dicembre 2026), a 1 uno schiocco. Prima muoveva solo lo schianto: ora anche il tonfo sale di nota (nt) e si accorcia (dc), e la coda grave sparisce */
      const giu=Math.max(0,-secco), su1=Math.max(0,secco), nt=su1?3**su1:2.4**-giu, dc=0.05*(1-0.6*su1+1.2*giu), pari=1+0.75*su1, cd=0.1*(1+0.8*giu);      /* sotto zero (richiesta di Lorenzo: «vorrei scendere ancora di più») il tonfo scende fino a 2,4 volte più in basso e dura il doppio, la coda si allunga, lo schianto si fa sordo */
           /* pari: lo schiocco dura meno, si alza per non sembrare più debole */
      a+=Math.min(0.6,TAU2*700*(su1?9**su1:2.5**-giu)/sr)*(r-a); b+=TAU2*380*2**-giu/sr*(r-b);
      for(const v of voci){ const t=v[0], su=1-Math.exp(-t/0.0008); v[2]+=TAU2*v[3]*nt*(0.6+1.1*Math.exp(-t/0.02))*dt; v[0]+=dt;
        e+=v[1]*pari*Math.tanh(su*((1.5-0.675*su1+0.9*giu)*Math.sin(v[2])*Math.exp(-t/dc)+(5-2.6*su1-1.5*giu)*a*Math.exp(-t/0.022)+5*(1-0.85*su1+0.5*giu)*b*Math.exp(-t/cd))); }
      if(voci.length&&voci[0][0]>0.6*(1+giu)) voci.shift(); return e; } }; }
/* creaSintesi(campioni al secondo) → funzione(blocco da riempire, valori di AE). wall, bump e hit sono eventi: letti una volta, tornano a zero */
export function creaSintesi(sr){
  let model=null, mCyl=0, mPipe=0;
  const CYL=[1,0.92,1.06,0.96];                  // ogni cilindro è un po' diverso
  let rpmS=900, fp=0, cyl=0, pulses=[];
  const scoppi=creaScoppi(sr), botti=creaBotti(sr), mezzo=2/sr; let benzina=0, gruppo=false, gruppoT=0, chiuso=false, ritmo=1, daChiuso=0, fa=true;   // benzina = quanta ne resta nello scarico dopo aver chiuso il gas, da 0 a 1
  let sqPh=0, sqF=800, rough=1, roughS=1, roughN=0, r1=0, r2=0, slS=0, cuS=0, foS=0, roA=0, roV=0, roG=0, liPh=0.999, taglio=false;
  let pP=0, pN=0, hpX=0, hpY=0;
  let colpi=[], cN=0, scS=0, rs=[[0,0],[0,0],[0,0]], crk=0;
  const RS=[[1900,0.986],[3300,0.982],[5200,0.978]].map(([f,r])=>[2*r*Math.cos(2*Math.PI*f/sr),r*r]);   // tre risonanze metalliche
  let lpA=0, lpB=0, lpW1=0, lpW2=0, lpR=0, kPh=0, kEnv=0, wEnv=0, wPh=0, shiftS=0, gasS=0;
  let tuS=0, tuL=0, tuPh=0, tuA=0, tuB=0, tuV=0, tuQ=0, tuD=0.5, tuN=1300, tuR=0, sfE=0, sfV=0, sfF=0, sfB=0, sfL=0, flP=0, flG=1, flF=1;      // turbo: pressione ammorbidita e la stessa più lenta, fischio (tono e aria), soffio
  const tuG=[1,0.6,0.6,0.25], paK=Math.exp(-1/(0.0022*sr)); let paE=0, paS=0, paB=0, paV=0, meP=0, meJ=1, meG=0.7, meE=0, meB=0, meV=0, tuW=0, tuK=1.5, tuT=1, tuZ=1;      // strati del turbo: dosi, graffi delle pale, frrr meccanico
  const TAU=Math.PI*2;
  let serie=null, S1=null, attesa=null, campS=0;            // serie = voce che suona, attesa = la nuova che aspetta che la vecchia sfumi
  const calcola=(out,AE)=>{ const n=out.length, camp=AE.engine==='camp'&&!!(serie||attesa), fisico=AE.engine==='phys'||AE.engine==='camp'&&!camp;   // finché la serie non è arrivata suona il motore fisico
    if(AE.mCyl!==mCyl||AE.mPipe!==mPipe){ mCyl=AE.mCyl; mPipe=AE.mPipe; model=makeEngineModel(sr/2,{cylinders:mCyl,pipe:mPipe}); }   // il modello gira a metà frequenza (metà calcoli) e viene interpolato: per un motore basta
    const wall=AE.wall; if(wall>0){ wEnv=Math.min(1.2,wEnv+wall); AE.wall=0; }
    /* ogni colpo è una voce nuova che si somma a quelle ancora in aria: nessuna viene troncata, quindi niente clic */
    if(AE.bump>0){ colpi.push([voceTampone,AE.bump,MIX.fondocorsa[AE.bump],0]); AE.bump=0; }
    if(AE.hit>0){ colpi.push([voceLamiera,AE.hit,MIX.sottoscocca[AE.hit],0]); AE.hit=0; }
    if(AE.gomme>0){ if(AE.gommeV>0) colpi.push([voceGomme(AE.gomme),0,MIX.gomme*(0.3+0.7*AE.gomme)*AE.gommeV,0]); AE.gomme=0; }
    if(AE.crepa>0){ if(AE.crepeV>0) colpi.push([voceCrepa,AE.crepa,MIX.crepe*AE.crepa*AE.crepeV,0]); AE.crepa=0; }
    if(AE.sfiato>0){ sfE=Math.min(1.1,sfE+AE.sfiato); sfF=1; flP=0; flG=1; flF=1; AE.sfiato=0; }
    if(colpi.length>6) colpi=colpi.filter(v=>v[3]>sr*0.15);
    for(let i=0;i<n;i++){
      // ---- limitatore: per metà del tempo niente scintilla, il motore si ammutolisce, e la benzina saltata scoppia nello scarico
      /* il ritmo balla del ±15% e ogni scoppio ha la sua forza: una centralina vera non è un metronomo. I giri calano appena (2,5%): un motore ha inerzia */
      if(AE.lim){ liPh+=AE.limHz*ritmo/sr; if(liPh>=1){ liPh-=1; ritmo=0.85+0.3*Math.random(); scoppi.spara(0.6+0.4*Math.random(),camp?S1:null,AE.scSec); } taglio=liPh<0.5; } else { liPh=0.999; taglio=false; }
      rpmS+=(AE.rpm*(taglio?0.975:1)-rpmS)*0.0015;
      gasS+=(Math.max(AE.gas*(AE.shift>0||taglio?0:1),AE.fuori||0)-gasS)*0.003;
      shiftS+=((AE.shift>0?1:0)-shiftS)*0.004;
      const load=gasS;
      // ---- rilascio: a gas appena chiuso resta benzina, che scoppia a GRUPPI (borbottio) con pause in mezzo. Poi finisce e restano colpetti rari
      const giu=AE.gas<0.05&&!AE.lim&&AE.shift<=0;
      if(!giu){ if(chiuso) botti.basta(); benzina=Math.min(1,benzina+AE.gas*3/sr); chiuso=false; } else benzina+=(0.25-benzina)*0.6/sr;
      if(giu&&!chiuso){ chiuso=true; gruppo=true; gruppoT=0.15+0.25*benzina+AE.scRit; daChiuso=0; fa=AE.scOgni>=1||Math.random()<AE.scOgni; if(fa&&AE.scCor>0&&AE.scQ>0&&AE.scoppiQ>0&&!(AE.alQ>0)&&rpmS>2600&&benzina>0.35) botti.raffica(AE.scRaf*Math.min(1.6,AE.scQ*AE.scoppiQ),AE.scRit,benzina,AE.scCor*AE.scF); }
      const al=AE.alQ>0&&giu&&rpmS>2200; if(al) botti.antilag(AE.alQ,AE.alF);      /* oggi lo accende solo il banco del turbo (officina/turbo.html): nel gioco alQ è 0 */
      daChiuso+=1/sr;                                      // attesa: prima il soffio del turbo, poi i colpi
      if((gruppoT-=1/sr)<0){ gruppo=!gruppo; gruppoT=gruppo?0.08+Math.random()*0.3:0.12+Math.random()*0.6; }
      // ---- scoppi
      fp+=rpmS/30/sr;
      if(fp>=1){ fp-=1; cyl=(cyl+1)&3;
        const a=(AE.engine==='syn'||(AE.engine==='rec'&&AE.recFail)?1:0)*(0.3+0.7*load)*CYL[cyl]*(1+0.16*(Math.random()-0.5))*(1-0.6*shiftS);
        pulses.push([0,a]); if(pulses.length>10) pulses.shift();
        /* uno scoppio cade sempre a tempo con un cilindro. Quanti al secondo: 24 dentro un gruppo, 2,5 fuori, per la benzina rimasta e per i giri (sotto 2200 niente) */
        const caldo=Math.max(0,Math.min(1,(rpmS-2200)/2800));
        if(giu&&fa&&daChiuso>=AE.scRit&&Math.random()<(gruppo?24:2.5)*benzina*caldo*AE.scoppiQ*AE.scQ*(1-AE.scCor)/(rpmS/30)) scoppi.spara((0.35+0.65*Math.random()**1.5)*(0.6+0.4*benzina),camp?S1:null,AE.scSec);
      }
      let e=0;
      for(const p of pulses){ const t=p[0]/sr;
        e+=p[1]*Math.exp(-t*170)*(Math.sin(TAU*165*t)+0.5*Math.sin(TAU*540*t+1.1)+0.22*Math.sin(TAU*1250*t+2.3)) + p[1]*load*0.5*(Math.random()-0.5)*Math.exp(-t*900);
        p[0]++; }
      if(pulses.length && pulses[0][0]>sr*0.035) pulses.shift();
      // aspirazione: soffio che pulsa con gli scoppi
      const wn=Math.random()*2-1; lpA+=(wn-lpA)*0.08;
      if(AE.engine==='syn'||(AE.engine==='rec'&&AE.recFail)) e+=lpA*(0.05+0.35*load)*(rpmS/7000)*(0.6+0.4*Math.sin(TAU*fp));
      // motore FISICO: aspirazione, vibrazioni del blocco e uscita dello scarico, mescolati
      let scarico=0; const sparo=(i&1)===0?scoppi.pressione(mezzo)*AE.scoppiV*AE.scF*0.55/(0.55+0.45*load):0;   // a gas aperto tutto lo scarico suona più forte: lo scoppio no
      if(model && (fisico||scoppi.attivo)){
        if((i&1)===0){ pP=pN; const r=model(rpmS,load,sparo,!fisico); pN=r[0]*0.18+r[1]*0.22+r[2]*(0.30+0.25*load); }
        const raw=(i&1)?(pP+pN)/2:pP;
        hpY=raw-hpX+0.995*hpY; hpX=raw;           // toglie la componente continua (il modello ne ha molta)
        scarico=hpY*(0.55+0.45*load)*1.6;
      }
      e*=fisico||camp?MIX.fis:MIX.syn;         // solo volume, nessun taglio: le creste degli scoppi restano intere
      e+=scarico*MIX.fis+scoppi.campioni()*MIX.scoppi*AE.scoppiV*AE.scF; if(AE.scCor>0||AE.alQ>0) e+=botti.campione(al?AE.alSec:AE.scSec)*MIX.botti*AE.scoppiV;
      /* campioni: entra ed esce sfumando (~20 ms), anche quando si cambia serie. Limitatore e cambiata arrivano da rpmS e load, come per il motore fisico */
      if(campS<0.002&&attesa){ serie=attesa; attesa=null; S1=serie.S; }
      campS+=((camp&&!attesa?1:0)-campS)*0.002;
      if(serie&&campS>0.0005) e+=serie(rpmS,load)*MIX.camp*campS;
      /* ---- TURBO. Soffio al rilascio (approvato da Lorenzo, 23 dicembre 2026): aria che scappa, rumore in una banda stretta
         che scende di tono mentre la pressione finisce. sfV insegue sfE in ~6 ms: l'attacco è netto ma senza gradino, quindi niente clic */
      tuS+=(AE.tuP-tuS)*0.0008;
      /* VOCE DEL TURBO MENTRE SOFFIA, quarta versione (24 dicembre 2026). Le prime erano «un trapano da dentista»: a turbo carico restava accesa solo la nota, ferma. Ricetta di Lorenzo: «banda larga,
         tanta roba dentro». Quattro strati, un cursore ciascuno, più il volume di tutti (tuFis):
         1) ARIA (tuAr), la parte grossa: rumore largo che si apre verso l'acuto quando la ventola accelera. Cresce con pressione, giri (più giri = più aria) e gas; un colpo in più quando si riapre
            (carica = pressione meno la stessa in ritardo). tuA la fa ondeggiare come un respiro: ferma sembrerebbe una radio fuori stazione;
         2) PALE CHE GRATTANO (tuPa): tanti graffi acuti e irregolari, ognuno di forza diversa, più fitti quando gira forte;
         3) FRRR MECCANICO (tuMe): alberino e cuscinetti, un rullare grave da 45 a 115 colpi al secondo che trema: due colpi non sono mai uguali;
         4) NOTA (tuNo): una per giro della ventola, sotto a tutto il resto. A turbo carico è tuHz, sfrangiata da tuSpo; prima segue i giri veri: comprimere costa lavoro, e il lavoro va col quadrato
            dei giri, quindi giri = √(rapporto di pressione^0,286 − 1).
         L'aria larga viene dagli studi sul «whoosh» (STORIA.md); volumi, graffi e frrr non hanno una fonte: sono a orecchio */
      tuL+=(tuS-tuL)*1.4/sr; tuD+=(AE.tuSpo-tuD)*0.0008; tuN+=(AE.tuHz-tuN)*0.0008; tuG[0]+=(AE.tuAr-tuG[0])*0.0008; tuG[1]+=(AE.tuPa-tuG[1])*0.0008; tuG[2]+=(AE.tuMe-tuG[2])*0.0008; tuG[3]+=(AE.tuNo-tuG[3])*0.0008;
      /* tre manopole dell'aria: tuInt la INTONA (il filtro si stringe attorno a una frequenza che sale coi giri della ventola: 0 = doccia, 1 = quasi un fischio, ma fatto d'aria),
         tuTon la sposta verso il grave o l'acuto, tuPie dice quanta ne RESTA a pressione piena: a 0 si sente solo mentre il turbo carica. tuK = larghezza del filtro */
      tuK+=(1.5*0.03**AE.tuInt-tuK)*0.0008; tuT+=(AE.tuTon-tuT)*0.0008; tuZ+=(AE.tuPie-tuZ)*0.0008;
      if(tuS>0.002&&AE.tuFis>0){ if(!(i&31)) tuQ=Math.sqrt(((1+tuS*AE.tuBar)**0.286-1)/((1+AE.tuBar)**0.286-1));
        const r=Math.random()*2-1, carica=Math.min(1,Math.max(0,tuS-tuL)*2.2), gas=0.35+0.65*load;
        tuR+=(r-tuR)*0.02; tuA+=(r-tuA)*0.0005; tuPh+=TAU*tuN*tuQ*(1+0.5*tuD*tuD*tuR)/sr; if(tuPh>TAU) tuPh-=TAU;
        const c1=2*Math.sin(Math.PI*Math.min(0.14,(500+0.9*tuN*tuQ)*tuT/sr)); tuV+=c1*tuB; tuB+=c1*(r-tuV-tuK*tuB); tuW+=(tuB-tuW)*Math.min(0.6,TAU*(900+1.1*tuN*tuQ)*tuT/sr);      /* tuW smussa il sibilo in cima: soffio, non spray */
        const aria=3.4*tuW*Math.sqrt(tuK/1.5)*(tuZ+(1-tuZ)*carica)*tuS*Math.sqrt(tuS)*Math.min(1.2,rpmS/6000)*(1+0.9*carica)*Math.max(0.4,1+8*tuA);
        if(Math.random()<(60+240*tuQ)/sr) paE=0.3+0.7*Math.random(); paE*=paK; paS+=(paE-paS)*0.06;      /* paS insegue il graffio in mezzo millesimo: attacco secco, niente clic */
        const c2=2*Math.sin(Math.PI*Math.min(0.14,(2600+1.1*tuN*tuQ)/sr)); paV+=c2*paB; paB+=c2*(r*paS-paV-0.6*paB);
        meP+=(45+70*tuQ)*meJ/sr; if(meP>=1){ meP-=1; meJ=0.75+0.5*Math.random(); meG=0.45+0.55*Math.random(); } meE+=(meG*(1-meP)**2-meE)*0.02;
        const c3=2*Math.sin(Math.PI*(420+350*tuQ)/sr); meV+=c3*meB; meB+=c3*(r*meE-meV-0.7*meB);
        const nota=tuS**1.3*(1+6*tuD*tuR)*(Math.sin(tuPh)+0.2*Math.sin(2*tuPh+0.6));
        e+=(aria*gas*tuG[0]+3.2*paB*tuS*gas*tuG[1]+11*meB*tuS*(0.5+0.5*load)*tuG[2]+0.55*nota*tuG[3])*AE.tuFis*MIX.fischio; }
      if(sfE>0.0005||sfV>0.0005){ sfE*=1-1/(AE.tuDur*sr); sfF*=1-1/((AE.tuDur+0.24)*sr);
        /* SFARFALLIO: l'aria respinta dalla farfalla chiusa torna indietro nella ventola, che la rispinge avanti, e via così: tanti sbuffi sempre più lenti, ognuno diverso.
           Il numero di colpi dipende da quanto è grande il condotto: da pochi a qualche decina al secondo */
        let sbuffo=1; if(AE.tuSfa>0){ flP+=AE.tuSfaHz*(0.5+0.5*sfF)*flF/sr; if(flP>=1){ flP-=1; flG=0.65+0.35*Math.random(); flF=0.85+0.3*Math.random(); }
          const on=flP<0.15?flP/0.15:(1-(flP-0.15)/0.85)**2; sbuffo=1-AE.tuSfa+AE.tuSfa*1.9*on*flG; }
        sfV+=(sfE*sbuffo-sfV)*0.0035;
        const cf=2*Math.sin(Math.PI*Math.min(0.16,(900+2600*sfF)*AE.tuNota/sr)); sfL+=cf*sfB; sfB+=cf*(Math.random()*2-1-sfL-0.75*sfB);      // filtro a banda
        e+=sfB*sfV*AE.tuSof*MIX.sfiato;      // il volume si applica qui: messo sull'inviluppo si fermava al 110 %
        }
      // ---- stridio gomme: tono che "trema" (strisciamento a scatti) + rumore risonante
      /* gomma che lavora: fischio sottile e alto, quasi fermo. Gomma che striscia forte o bloccata: più grave (la gomma si scalda,
         si ammorbidisce e vibra a scatti più grossi), più ruvido e con rumore basso dentro.
         Prima di arrivarci (foS da 0 a 1, vedi slForte in audio.js) è un fruscio SORDO: nota bassa, 330 Hz, quasi solo rumore grave. Salendo foS la nota
         si alza e il fischio prende il posto del fruscio. A foS=1 è lo stridio pieno. */
      cuS+=(AE.slCupo-cuS)*0.0012;
      foS+=(AE.slForte-foS)*0.0012;
      const pieno=980-470*cuS, target=(330+(pieno-330)*foS)*AE.slNota;      // slNota: la nota della gomma montata
      sqF+=(target-sqF)*0.0006+(Math.random()-0.5)*5;
      if(--roughN<=0){ rough=1+(0.3+0.7*cuS)*(Math.random()*0.9-0.65); roughN=(sr*0.012*(0.5+Math.random()))|0; }
      roughS+=(rough-roughS)*0.02;
      sqPh+=sqF/sr; if(sqPh>1) sqPh-=1;
      const w=TAU*sqF*1.3/sr, rr=0.996, y=2*rr*Math.cos(w)*r1-rr*rr*r2+(Math.random()-0.5)*0.06; r2=r1; r1=y;
      slS+=(AE.sl-slS)*0.0012;                     // il volume dello stridio scivola (≈20 ms), niente scalini tra un blocco audio e l'altro
      const acuto=Math.sin(TAU*sqPh)*0.55+Math.sin(TAU*2*sqPh)*(0.08+0.2*cuS)+Math.sin(TAU*3*sqPh)*0.14*cuS+y*(0.6+0.8*cuS)+lpB*1.6*cuS;
      const sordo=Math.sin(TAU*sqPh)*0.2+y*0.25+lpB*4;
      const sq=slS*roughS*(sordo+(acuto-sordo)*foS);
      // ---- vento (cresce col quadrato della velocità) e rotolamento
      /* solo la parte grave, sotto ~300 Hz: quella acuta era un fruscio che copriva motore e gomme */
      const n2=Math.random()*2-1; lpW1+=(n2-lpW1)*0.04; lpW2+=(n2-lpW2)*0.006;
      const wind=(lpW1-lpW2)*AE.wind;
      lpR+=(Math.random()*2-1-lpR)*AE.rollTone;
      const roll=lpR*AE.roll*3;
      /* ronzio dei tasselli (20 per giro). Le gomme vere hanno tasselli di lunghezze un po' diverse apposta, per non fischiare su una nota sola: qui la distanza cambia lungo il giro,
         quindi la nota ondeggia una e due volte a giro: è il «wom-wom» del fuoristrada in autostrada. Volume e giri scivolano, niente scalini */
      roV+=(AE.ron-roV)*0.0006; roG+=(AE.ronG-roG)*0.0006; let ronzio=0;
      if(roV>0.0005){ roA+=roG/sr; if(roA>=1) roA-=1; const f=TAU*(20*roA+0.45*Math.sin(TAU*roA)+0.3*Math.sin(TAU*2*roA+1)); ronzio=roV*(Math.sin(f)+0.45*Math.sin(2*f+0.5)+0.2*Math.sin(3*f+1.1)+lpB*2.5*(0.6+0.4*Math.cos(f)))*(0.85+0.15*Math.sin(TAU*roA+2)); }
      // ---- cordoli: un colpo per ogni striscia
      kPh+=AE.kerbRate/sr; if(kPh>=1){ kPh-=1; kEnv=1; } kEnv*=0.9975;
      lpB+=(Math.random()*2-1-lpB)*0.05;
      const kerb=kEnv*(lpB*2.2+0.5*Math.sin(TAU*70*kPh/Math.max(AE.kerbRate,1)*sr/sr));
      // ---- urto contro la barriera
      wEnv*=0.9992; wPh+=55/sr;
      const thud=wEnv*(Math.sin(TAU*wPh)*0.8+lpB*1.5);
      // ---- colpi sotto l'auto: fondocorsa e sottoscocca
      let urti=0; cN+=(Math.random()*2-1-cN)*0.35;       // rumore un po' smussato: gomma e lamiera, non fruscio
      for(const v of colpi){ urti+=v[0](v[3]/sr,v[1],cN)*v[2]; v[3]++; }
      if(colpi.length && colpi[0][3]>sr*0.5) colpi.shift();
      // ---- pianale che striscia: rumore che fa suonare tre risonanze metalliche + crepitio di scintille
      scS+=(AE.scrape-scS)*0.002;
      let met=0; if(scS>0.002){ const nz=Math.random()*2-1;
        for(let k=0;k<3;k++){ const y=RS[k][0]*rs[k][0]-RS[k][1]*rs[k][1]+nz*0.05; rs[k][1]=rs[k][0]; rs[k][0]=y; met+=y; }
        if(Math.random()<scS*0.004) crk=0.8+Math.random()*0.6; crk*=0.985; met=met*1.4+crk*(Math.random()*2-1); }
      const scrape=scS*met;
      out[i]=sicuro(e+sq*MIX.stridio+wind*MIX.vento+roll*MIX.rotola+ronzio*MIX.ronzio+kerb*MIX.cordoli+thud*MIX.muro+urti+scrape*MIX.striscia);
    }
  };
  calcola.serie=S=>{ attesa=voceCampioni(S,sr); attesa.S=S; };
  return calcola;
}

/* MOTORI DEGLI AVVERSARI. Non il modello fisico (uno per auto costerebbe troppo) ma la voce a campioni, che legge numeri già pronti.
   Esce in stereo: ogni auto ha forza a sinistra e a destra, e un filtro che toglie gli acuti a chi è lontano (l'aria li mangia per primi).
   auto = [{id, tipo, giri, gas, sx, dx, aria}]; giri comprende già l'effetto Doppler. Chi sparisce dall'elenco sfuma, non si interrompe */
export function creaRivali(sr){
  const serie=[], voci=new Map(); let N=0;
  const f=(sx,dx,auto)=>{ const n=sx.length; sx.fill(0); dx.fill(0); if(!serie.length) return; N++;
    for(const a of auto){ let v=voci.get(a.id); const S=serie[a.tipo%serie.length];
      if(!v){ if(a.sx+a.dx<0.0005) continue; voci.set(a.id,v={suona:voceCampioni(S,sr),giri:a.giri,gas:a.gas,sx:0,dx:0,aria:a.aria,l1:0,l2:0}); for(let q=((a.id*7919)%97)*40;q>0;q--) v.suona(3000,1); }      // ognuno parte da un punto diverso del ciclo: se no due motori uguali suonano come uno solo
      v.a=a; v.N=N; }
    for(const [id,v] of voci){ const a=v.a, viva=v.N===N, vs=viva?a.sx:0, vd=viva?a.dx:0; if(vs+vd+v.sx+v.dx<0.0004){ if(!viva) voci.delete(id); continue; }
      for(let i=0;i<n;i++){ v.giri+=(a.giri-v.giri)*0.0015; v.gas+=(a.gas-v.gas)*0.003; v.sx+=(vs-v.sx)*0.0006; v.dx+=(vd-v.dx)*0.0006; v.aria+=(a.aria-v.aria)*0.0006;      // tutto scivola in 10-40 millesimi: niente scalini
        const x=v.suona(v.giri,v.gas); v.l1+=v.aria*(x-v.l1); v.l2+=v.aria*(v.l1-v.l2); sx[i]+=v.l2*v.sx*MIX.rivali; dx[i]+=v.l2*v.dx*MIX.rivali; } }
    for(let i=0;i<n;i++){ sx[i]=morbido(sx[i]); dx[i]=morbido(dx[i]); } };
  f.serie=S=>{ serie.length=0; serie.push(...S); }; f.voci=voci;
  return f;
}
/* sei auto appiccicate in griglia sommerebbero sei motori: oltre 0,2 il totale si arrotonda e non passa mai 0,35, così resta spazio per il tuo motore e per i colpi */
const morbido=x=>{ const a=Math.abs(x); return a<=0.2?x:Math.sign(x)*(0.2+0.15*Math.tanh((a-0.2)/0.15)); };

/* ---- lato filo dell'audio: registerProcessor esiste solo lì. La pagina manda i valori a ogni fotogramma, gli eventi si sommano finché non suonano */
if(typeof registerProcessor==='function') registerProcessor('motore',class extends AudioWorkletProcessor{
  constructor(){ super(); this.calcola=creaSintesi(sampleRate); this.v=null;
    this.port.onmessage=e=>{ if(e.data.serie){ this.calcola.serie(e.data.serie); return; }   // la serie di campioni arriva una volta sola, non a ogni fotogramma
      const n=e.data, v=this.v; if(v){ n.wall=Math.max(n.wall,v.wall); n.gomme=Math.max(n.gomme,v.gomme); n.bump=Math.max(n.bump,v.bump); n.hit=Math.max(n.hit,v.hit); n.crepa=Math.max(n.crepa,v.crepa); n.sfiato=Math.max(n.sfiato,v.sfiato); } this.v=n; this.letto=n.n; }; }
  /* la ricevuta: «ho suonato il messaggio numero n». La pagina ne spedisce un altro solo quando la riceve */
  process(_,uscite){ if(this.v) this.calcola(uscite[0][0],this.v); if(this.letto){ this.port.postMessage(this.letto); this.letto=0; } return true; }
});
if(typeof registerProcessor==='function') registerProcessor('rivali',class extends AudioWorkletProcessor{
  constructor(){ super(); this.calcola=creaRivali(sampleRate); this.auto=[]; this.port.onmessage=e=>{ if(e.data.serie) this.calcola.serie(e.data.serie); else this.auto=e.data; }; }
  process(_,uscite){ const [s,d]=uscite[0]; this.calcola(s,d||s,this.auto); return true; }
});
