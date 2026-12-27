/* =====================================================================
   LE FORME V2 (Opus 5.6, notte del 23 dicembre 2026)
   Seconda versione della carrozzeria delle auto fatte prima della Capitone. La v1 resta in forme.js e carrozzeria.js, intatta: si passa dall'una all'altra
   coi pulsanti «Forme» (sezione Vista e Garage, stato.forme). Solo disegno: la fisica non legge niente di qui.

   Due idee, prese dalla Capitone:
   1. PELLE: una scocca sola che avvolge le ruote, invece di una scatola con quattro archi appoggiati. Ogni sagoma ha 7 punti per lato [z, y], dal fondo alla mezzeria:
      0 fondo, 1 soglia, 2 fianco (il punto più largo), 3 spalla, 4 cresta del parafango, 5 valle, 6 bordo del pannello centrale.
      Attorno alle ruote la parte bassa rientra da sola e la spalla segue la gomma, qualunque sia il cursore «Dimensione ruote».
   2. POSATA A TERRA: qui le quote si scrivono DA TERRA (y = 0 è l'asfalto, ruote a 1,5×). Le ruote del gioco sono una volta e mezza il vero: la scocca scende
      attorno a loro invece di starci sopra. Alla fine posa() riporta tutto nel sistema della scocca.
   Assi: X = avanti, Z = destra. fA e rA = i due assi, x1 = muso, x0 = coda: seguono passo e sbalzi
   ===================================================================== */
import { misureRuote } from './misure.js';
import { stato } from './stato.js';
import { FORME3 } from './forme3.js';
import { asse, labbro, livrea, stacca } from './forme.js';
const NERO=0x16171a, VETRO=0x10161e, FARO=0xfff6d8, BIANCO=0xffffff, GRIGIO=0x8f949b, CROMO=0xc9ccd2, SCURO=0x24262b, ARANCIO=0xff9418;
const due=fn=>{ for(const z of [-1,1]) fn(z); };
const luce=c=>((c>>16)*.3+(c>>8&255)*.59+(c&255)*.11)/255, segno=(col,acc)=>luce(col)>.72?(luce(acc)<.6?acc:NERO):0xf6f4ee;
export const scurisci=(c,q)=>((c>>16)*q|0)<<16|((c>>8&255)*q|0)<<8|((c&255)*q|0);

/* NUMERO DI GARA nel tondo, sul fianco. Il 7 è il nostro; gli avversari hanno il loro (C.num) fatto a segmenti */
const cifre=C=>{ const N=C.num??7, SEG={a:[[-.09,.11],[.09,.11],[.09,.16],[-.09,.16]],b:[[.045,.005],[.095,.005],[.095,.16],[.045,.16]],c:[[.045,-.155],[.095,-.155],[.095,.005],[.045,.005]],d:[[-.09,-.155],[.09,-.155],[.09,-.105],[-.09,-.105]],e:[[-.095,-.155],[-.045,-.155],[-.045,.005],[-.095,.005]],f:[[-.095,.005],[-.045,.005],[-.045,.16],[-.095,.16]],g:[[-.09,-.02],[.09,-.02],[.09,.03],[-.09,.03]]},
    PEZZI=N===7?[[[-.10,.105],[.10,.105],[.10,.16],[-.10,.16]],[[.10,.105],[.045,.105],[-.06,-.155],[-.005,-.155]]]:[...['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'][N%10]].map(c=>SEG[c]); return PEZZI; };
const numero=({C,ver,far},X,Y,r,z,disco,cifra)=>due(s=>{ const an=q=>Array.from({length:14},(_,i)=>{ const t=i*Math.PI/7; return [X+Math.cos(t)*r,Y+Math.sin(t)*r,s*q]; }); far.prisma([an(z-.02),an(z+.016)],disco); for(const q of cifre(C)) ver.prisma([.016,.028].map(l=>q.map(([u,v])=>[X+s*u*r/.25,Y+v*r/.25,s*(z+l)])),cifra); });

/* tutto quello che serve a disegnare una v2: assi, mozzi, pelle, vetri, tondi */
export function banco(k){
  const {C,x0,x1,raggi,ver,opa,vet,far,sto}=k, clr=(C.fabbrica&&C.fabbrica.clr)??.25, m15=misureRuote(C,1.5), r15=(m15[0].R+m15[1].R)/2, rm=(raggi[0]+raggi[1])/2;
  const OFF=r15+.11+clr, fA=C.L/2-.05, rA=-C.L/2-.05, mozzo=i=>r15+raggi[i]-rm;
  const tt=(pz,a,b,d,den,c)=>pz.tri(a,b,d,den,k.tinta(c));

  /* o.vani = [davanti, dietro] dove scavare il vano ruota · o.dentro = quanto si entra oltre la faccia interna della gomma (davanti serve per lo sterzo) */
  function pelle(BASE,o={}){
    const vani=o.vani||[1,1], zin=m15.map((m,i)=>m.zi-(o.dentro||[.24,.14])[i]), LIM=raggi.map((R,i)=>Math.min(R+(o.aria||.085),i?rA-x0-.10:x1-fA-.10)), S=[], col=o.col??k.COL;
    const a_=(T,x)=>{ if(x>=T[0][0]) return T[0].slice(1); for(let j=0;j+1<T.length;j++){ const a=T[j],b=T[j+1]; if(x<=a[0]&&x>=b[0]){ const u=(a[0]-x)/Math.max(1e-6,a[0]-b[0]); return a.slice(1).map((q,i)=>q.map((v,w)=>v+(b[i+1][w]-v)*u)); } } return T[T.length-1].slice(1); };
    const vano=x=>[fA,rA].findIndex((a,i)=>vani[i]&&Math.abs(x-a)<LIM[i]), xs=BASE.map(b=>b[0]).filter(x=>vano(x)<0);
    [fA,rA].forEach((a,i)=>{ if(!vani[i]) return; for(const s of [1,-1]) xs.push(a+s*(LIM[i]+.004),a+s*(LIM[i]-.004)); for(const q of [-.92,-.75,-.5,-.25,0,.25,.5,.75,.92]) xs.push(a+q*(raggi[i]+.06)); });
    for(const x of [...new Set(xs)].filter(x=>x<=x1+.5&&x>=x0-.5).sort((a,b)=>b-a)){ const P=a_(BASE,x), i=vano(x);
      if(i>=0){ const R=raggi[i]+.06, d=x-(i?rA:fA), ya=mozzo(i)+Math.sqrt(Math.max(0,R*R-d*d)), su=(q,v)=>[P[q][0],Math.max(P[q][1],v)];
        P[0]=[Math.min(P[0][0],zin[i]-.04),P[0][1]]; P[1]=[Math.min(P[1][0],zin[i]),Math.max(ya,P[0][1]+.09)]; P[2]=su(2,ya); const g=o.gobba?o.gobba[i]:1; P[3]=su(3,ya+.055*g); P[4]=su(4,ya+.085*g); }      /* o.gobba: quanto la lamiera si arrotonda sopra la ruota (0 = piatta, se sopra ci passa altro) */
      S.push([x,...P]); }
    /* il verso delle facce si ricava dal giro del contorno: con le valli del cofano il conto «dal centro» di prisma() sbaglia (vedi Capitone, forme.js) */
    const G=S.map(([x,...p])=>[...p.map(([z,y])=>[x,y,-z]),...p.slice().reverse().map(([z,y])=>[x,y,z])]), n=G[0].length;
    for(let j=0;j+1<G.length;j++) for(let i=0;i<n;i++){ const q=(i+1)%n, A=G[j][i],B=G[j][q],D=G[j+1][q],E=G[j+1][i], dy=(B[1]-A[1]+D[1]-E[1])/2, dz=(B[2]-A[2]+D[2]-E[2])/2, m=[0,1,2].map(v=>(A[v]+B[v]+D[v]+E[v])/4), den=[m[0],m[1]-dz*5,m[2]+dy*5];
      /* o.liscia: tra le due diagonali tiene quella che piega meno, se no le facce storte fanno chiazze (V3) */
      if(o.liscia){ const N=(a,b,d)=>{ const u=[0,1,2].map(v=>b[v]-a[v]), w=[0,1,2].map(v=>d[v]-a[v]), c=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]], l=Math.hypot(...c)||1; return c.map(v=>v/l); }, dot=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2]; if(dot(N(A,B,E),N(B,D,E))>dot(N(A,B,D),N(A,D,E))){ tt(ver,A,B,E,den,col); tt(ver,B,D,E,den,col); continue; } }
      tt(ver,A,B,D,den,col); tt(ver,A,D,E,den,col); }
    for(const [g,d] of [[G[0],-1],[G[G.length-1],1]]){ const m=[0,1,2].map(v=>g.reduce((a,p)=>a+p[v]/n,0)); g.forEach((p,i)=>tt(ver,m,p,g[(i+1)%n],[m[0]+d,m[1],m[2]],col)); }
    const at=x=>a_(S,x);
    /* quota della pelle vista da sopra, a quella x e a quella distanza dalla mezzeria */
    const Y=(x,z)=>{ const P=at(x), w=Math.abs(z); if(w<=P[6][0]) return P[6][1]; for(let i=3;i<6;i++) if(w<=P[i][0]&&w>=P[i+1][0]) return P[i][1]+(P[i+1][1]-P[i][1])*(P[i][0]-w)/Math.max(1e-6,P[i][0]-P[i+1][0]); return P[3][1]; };
    /* larghezza della pelle vista di fianco, a quella x e a quella quota */
    const Z=(x,y)=>{ const P=at(x); for(let i=1;i<4;i++) if(y>=P[i][1]&&y<=P[i+1][1]) return P[i][0]+(P[i+1][0]-P[i][0])*(y-P[i][1])/Math.max(1e-6,P[i+1][1]-P[i][1]); return y<P[1][1]?P[1][0]:P[4][0]; };
    const xsTra=(da,a)=>[da,...S.map(s=>s[0]).filter(x=>x<da-.015&&x>a+.015),a], f=v=>typeof v==='function'?v:()=>v;
    /* nastro steso sopra (strisce, sfoghi): da, a, centro z, mezza larghezza */
    const nastro=(pz,da,a,z,l,c,su=.012)=>{ const L=xsTra(da,a), col=x=>[-1,0,1].map(q=>[x,Y(x,z+q*l)+su,z+q*l]); for(let i=0;i+1<L.length;i++){ const A=col(L[i]),B=col(L[i+1]); for(let q=0;q<2;q++){ const d=[A[q][0],A[q][1]-1,A[q][2]]; tt(pz,A[q],A[q+1],B[q+1],d,c); tt(pz,A[q],B[q+1],B[q],d,c); } } };
    /* toppa sopra (fari sdraiati): punti [x, z] di un lato, z sempre positivo */
    const toppa=(pz,g,su,c,s)=>{ const m=g.reduce((q,p)=>[q[0]+p[0]/g.length,q[1]+p[1]/g.length],[0,0]), P=([x,z],d)=>[x,Y(x,z)+d,s*z], ce=P(m,su+.012); g.forEach((p,i)=>tt(pz,ce,P(p,su),P(g[(i+1)%g.length],su),[ce[0],ce[1]-.4,ce[2]],c)); };
    /* fascia sul fianco: da, a, quota bassa e alta (numeri o funzioni di x), lato s */
    /* la fascia si ferma 3 cm prima della gomma: il vano ruota si allarga col cursore, la fascia no */
    const fuori=(x,y)=>{ for(const i of [0,1]){ if(!vani[i]) continue; const m=i?rA:fA, R=raggi[i]+.03, d=Math.sqrt(Math.max(0,R*R-(y-mozzo(i))**2)); if(Math.abs(x-m)<d) return x>m?m+d:m-d; } return x; };
    const fascia=(pz,da0,a0,lo,hi,c,s,su=.012,righe=2)=>{ const da=fuori(da0,(f(lo)(da0)+f(hi)(da0))/2), a=fuori(a0,(f(lo)(a0)+f(hi)(a0))/2); if(da-a<.004) return; const L=xsTra(da,a), col=x=>Array.from({length:righe+1},(_,q)=>{ const y=f(lo)(x)+(f(hi)(x)-f(lo)(x))*q/righe; return [x,y,s*(Z(x,y)+su)]; }); for(let i=0;i+1<L.length;i++){ const A=col(L[i]),B=col(L[i+1]); for(let q=0;q<righe;q++){ const d=[A[q][0],A[q][1],0]; tt(pz,A[q],A[q+1],B[q+1],d,c); tt(pz,A[q],B[q+1],B[q],d,c); } } };
    return {S,at,Y,Z,nastro,toppa,fascia,fondo:S.map(([x,p])=>[x,p[0],p[1]])}; }

  /* vetro sul fianco dell'abitacolo: v = quello che dà volta(), g = contorno [x, y]. z preso dalla lamiera, il vetro sta 12 mm fuori */
  const finestra=(v,g,c=VETRO,pz=vet,su=.018)=>{ const zz=(x,y)=>{ const [,b,t,wb,wt]=v.in_(x), T=t-Math.min(.06,(t-b)*.4); return wb+(wt-wb)*Math.max(0,Math.min(1,(y-b)/Math.max(.01,T-b)))+su; };
    /* a strisce verticali, tagliate dove cambia la sagoma dell'abitacolo: un vetro teso in un pezzo solo veniva bucato dalla lamiera, che è svirgolata */
    const X=g.map(p=>p[0]), hi=Math.max(...X), lo=Math.min(...X), xs=[...new Set([...X,...v.xs(hi,lo)])].sort((a,b)=>b-a).filter((x,i,a)=>!i||a[i-1]-x>.004);
    const lim=x=>{ let a=9,b=-9; g.forEach((p,i)=>{ const q=g[(i+1)%g.length], d=q[0]-p[0]; if(Math.abs(d)<1e-6){ if(Math.abs(x-p[0])<.005){ a=Math.min(a,p[1],q[1]); b=Math.max(b,p[1],q[1]); } return; } const u=(x-p[0])/d; if(u<-.001||u>1.001) return; const y=p[1]+(q[1]-p[1])*u; a=Math.min(a,y); b=Math.max(b,y); }); return [a,b]; };
    const col=x=>{ const [a,b]=lim(x); return [0,.5,1].map(q=>{ const y=a+(b-a)*q; return [x,y,zz(x,y)]; }); };
    due(s=>{ const Q=p=>[p[0],p[1],s*p[2]]; for(let i=0;i+1<xs.length;i++){ const A=col(xs[i]),B=col(xs[i+1]); for(let q=0;q<2;q++){ const d=[A[q][0],A[q][1],0]; tt(pz,Q(A[q]),Q(A[q+1]),Q(B[q+1]),d,c); tt(pz,Q(A[q]),Q(B[q+1]),Q(B[q]),d,c); } } }); };
  /* piastra piana verticale di traverso (mascherine, targhe, fanali): contorno [z, y] sulla faccia x, spessore sp verso l'interno. verso = 1 muso, -1 coda */
  const piastra=(pz,x,g,sp,c,verso=1)=>pz.prisma([x-verso*sp,x].map(X=>g.map(([z,y])=>[X,y,z])),c);
  const rett=(z,y,l,h,s=.0)=>s?[[z-l/2+s,y-h/2],[z+l/2-s,y-h/2],[z+l/2,y-h/2+s],[z+l/2,y+h/2-s],[z+l/2-s,y+h/2],[z-l/2+s,y+h/2],[z-l/2,y+h/2-s],[z-l/2,y-h/2+s]]:[[z-l/2,y-h/2],[z+l/2,y-h/2],[z+l/2,y+h/2],[z-l/2,y+h/2]];
  /* lama curva lungo tutta la larghezza (paraurti, labbri, spoiler): punti [z, x davanti], sagoma [dx, y] */
  const lama=(pz,pt,sag,c)=>{ const D=sag.map(q=>q[0]), lo=Math.min(...D), hi=Math.max(...D), ym=sag.reduce((q,p)=>q+p[1]/sag.length,0);
    /* le punte che girano sul fianco si fermano 2 cm prima della gomma */
    const ferma=(x,z)=>{ const i=x>0?0:1; if(Math.abs(z)<m15[i].zi-.03) return x; const R=raggi[i]+.02, d=Math.sqrt(Math.max(0,R*R-(ym-mozzo(i))**2)); return i?Math.min(x,rA-d-hi):Math.max(x,fA+d-lo); };
    pz.prisma(pt.map(([z,x,dy=0])=>sag.map(([d,y])=>[ferma(x,z)+d,y+dy,z])),c); };
  const PEZZI=cifre(C), tondo=(X,Y,r,z,d,c)=>numero(k,X,Y,r,z,d,c);
  const tondoSopra=(X,Y,r,disco,cifra)=>{ const an=y=>Array.from({length:14},(_,i)=>{ const t=i*Math.PI/7; return [X+Math.cos(t)*r,y,Math.sin(t)*r]; }); ver.prisma([an(Y-.03),an(Y+.012)],disco); for(const q of PEZZI) ver.prisma([.012,.024].map(l=>q.map(([u,v])=>[X+u*r/.25,Y+l,-v*r/.25])),cifra); };
  const specchio=(x,y,z,c=k.COL)=>due(s=>{ ver.scatola(x,y,s*(z+.12),.13,.10,.18,c,.8,.85); opa.scatola(x+.02,y-.05,s*(z+.02),.05,.05,.12,NERO); vet.scatola(x-.068,y,s*(z+.12),.012,.075,.14,VETRO); });
  /* palla (caschi, fari a siluro): anelli in altezza */
  const palla=(pz,x,y,z,r,c,sx=1)=>pz.prisma([-.98,-.7,-.2,.35,.78,.99].map(h=>{ const q=Math.sqrt(1-h*h)*r; return Array.from({length:10},(_,i)=>{ const t=i/10*2*Math.PI; return [x+Math.cos(t)*q*sx,y+h*r,z+Math.sin(t)*q]; }); }),c);
  /* tubo lungo una spezzata di punti [x, y, z] */
  const tubo=(pz,P,r,c,n=6)=>pz.prisma(P.map((p,i)=>{ const a=P[Math.max(0,i-1)], b=P[Math.min(P.length-1,i+1)], d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], nd=Math.hypot(...d), D=d.map(v=>v/nd), U=Math.abs(D[1])<.9?[0,1,0]:[1,0,0], cr=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]], s0=cr(D,U), ns=Math.hypot(...s0), s=s0.map(v=>v/ns), u=cr(s,D);
    return Array.from({length:n},(_,j)=>{ const t=(j+.5)/n*2*Math.PI, e=Math.cos(t)*r, q=Math.sin(t)*r; return [0,1,2].map(m=>p[m]+e*s[m]+q*u[m]); }); }),c);
  /* manto: parafango a foglio attorno a una ruota, da zi a zo, tra due angoli (0 = davanti, π = dietro); dz(t) sposta il bordo interno, per raccordarlo al cofano */
  const manto=(i,zi,zo,t0,t1,c,o={})=>{ const X=i?rA:fA, N=o.n||10, sp=o.sp||.045, R=t=>raggi[i]+(o.aria||.085)+(o.coda?o.coda(t):0); due(s=>ver.prisma(Array.from({length:N+1},(_,j)=>{ const t=t0+(t1-t0)*j/N, r=R(t), c0=Math.cos(t), s0=Math.sin(t), P=(q,z)=>[X+c0*q,mozzo(i)+s0*q,s*z], zz=typeof zi==='function'?zi(t):zi; return [P(r,zz),P(r+sp,zz),P(r+sp+.02,(zz+zo)/2),P(r+sp,zo-.05),P(r,zo)]; }),c)); };
  /* dal sistema «da terra» a quello della scocca. sotto = correzioni alla meccanica disegnata sotto (terminali di scarico: dove finiscono davvero in questa forma) */
  const posa=(fondo,o={})=>{ for(const pz of [ver,opa,vet,far,sto]) for(let i=1;i<pz.p.length;i+=3) pz.p[i]-=OFF; return {fondo:fondo.map(([x,w,y])=>[x,w,y-OFF]),archi:o.archi,yr:-(.11+clr),sotto:o.scarico?{già:[o.scarico[0],o.scarico[1]-OFF]}:{}}; };
  return {fA,rA,clr,OFF,mozzo,m15,pelle,finestra,piastra,rett,lama,tondo,tondoSopra,specchio,posa,palla,tubo,manto}; }

/* LE V2 APPROVATE DA LORENZO (23 dicembre 2026), auto per auto, col nome dello stile (o la chiave, per le importate). Le altre restano v1 finché non le giudica:
   Due Cavilli, Merenders, Porchetta. Approvarne una = aggiungerla qui. La Delizia non ha v2: la sua forma scelta è quella del modello, col tetto piatto e senza minigonne */
export const V2_SCELTE=['stripe','bonnet','twin','generale','orecchia','catorcham','mazzancolla_rotante'];
/* LE V3 APPROVATE da Lorenzo il 23 dicembre 2026. Una v3 nuova si vede solo con «Prova v3» finché non entra qui */
export const V3_SCELTE=['porchetta','merenders','cavilli'];
export const usaV3=C=>!C.importata&&C.style in FORME3&&(stato.forme===3||stato.forme===0&&V3_SCELTE.includes(C.style));
/* quest'auto si disegna v2 (o v3)? 0 = le scelte, 1 = nessuna, 2 = tutte quelle che ce l'hanno */
export const usaV2=C=>{ const k=C.importata||C.style; return k!=='delizia_integrale'&&(C.importata||k in FORME2)&&(stato.forme===2||(stato.forme===0||stato.forme===3)&&V2_SCELTE.includes(k)||usaV3(C)); };

export const FORME2={
/* SERGENTE QUI V2. Fianchi a bottiglia, muso a fessura nera senza occhi, due pinne che dal tetto scendono sulla coda col lunotto incassato, due fanali lunghi in un pannello nero */
generale(k){ const {ver,opa,vet,far,sto,x0,x1,COL,ACC,attr}=k, B=banco(k), {fA,rA}=B, SEGNO=segno(COL,ACC), cr=fA-.92;
  const p=B.pelle([
    [x1,      [.84,.56],[.92,.58],[.965,.72],[.955,.96],[.86,1.0],[.50,1.0],[.30,1.0]],
    [x1-.10,  [.86,.37],[.95,.43],[1.00,.72],[.99,1.0],[.88,1.05],[.50,1.03],[.30,1.035]],
    [fA+.60,  [.88,.34],[.96,.40],[1.02,.78],[1.01,1.06],[.88,1.11],[.50,1.06],[.30,1.07]],
    [fA,      [.88,.34],[.96,.40],[1.08,.95],[1.04,1.13],[.88,1.18],[.52,1.09],[.30,1.10]],
    [fA-.62,  [.88,.33],[.95,.39],[.96,.74],[.97,1.07],[.86,1.14],[.55,1.10],[.30,1.12]],
    [-.10,    [.86,.33],[.93,.39],[.885,.76],[.90,1.02],[.86,1.08],[.60,1.10],[.30,1.12]],
    [rA+.75,  [.86,.33],[.94,.39],[.93,.78],[.97,1.07],[.90,1.13],[.60,1.13],[.30,1.13]],
    [rA+.05,  [.86,.34],[.96,.42],[1.14,.98],[1.12,1.17],[.96,1.235],[.60,1.17],[.30,1.17]],
    [rA-.50,  [.86,.35],[.96,.42],[1.10,.90],[1.07,1.16],[.94,1.215],[.60,1.17],[.30,1.17]],
    [x0+.22,  [.84,.38],[.94,.46],[1.01,.84],[1.0,1.13],[.90,1.18],[.60,1.17],[.30,1.17]],
    [x0,      [.80,.56],[.88,.58],[.955,.78],[.95,1.10],[.86,1.155],[.60,1.16],[.30,1.16]]]);
  /* MUSO: cornice cromata, dentro tutto nero, lo spartiacque in mezzo. Gli occhi non ci sono: due lame di luce sottili nel buio */
  B.piastra(ver,x1+.030,B.rett(0,.80,1.86,.33,.05),.06,CROMO); B.piastra(opa,x1+.040,B.rett(0,.80,1.78,.265,.04),.05,NERO);
  ver.prisma([[x1+.02,.655,.10],[x1+.085,.70,.05],[x1+.085,.90,.05],[x1+.02,.945,.10]].map(([x,y,l])=>[[x-.05,y,-l],[x,y,-l*.6],[x,y,l*.6],[x-.05,y,l]]),CROMO);
  due(z=>{ for(const y of [.73,.80,.87]) opa.scatola(x1+.045,y,z*.47,.012,.014,.70,SCURO); far.scatola(x1+.048,.80,z*.68,.014,.045,.30,FARO); far.scatola(x1-.17,.60,z*.997,.13,.05,.03,ARANCIO); });
  B.lama(ver,[[-1.02,x1-.20],[-.96,x1+.02],[-.70,x1+.085],[.70,x1+.085],[.96,x1+.02],[1.02,x1-.20]],[[-.10,.49],[0,.49],[.02,.54],[.02,.60],[0,.64],[-.10,.64]],CROMO);
  B.lama(opa,[[-.88,x1-.12],[-.6,x1-.01],[.6,x1-.01],[.88,x1-.12]],[[-.14,.40],[0,.40],[.02,.48],[-.14,.48]],NERO);
  due(z=>ver.scatola(x1+.09,.50,z*.26,.06,.20,.05,CROMO));
  /* COFANO: due incavi lunghi con la presa nera, filetti sabbia */
  due(z=>{ p.nastro(opa,fA+.30,fA-.45,z*.33,.075,scurisci(COL,.62),.010); p.nastro(opa,fA-.36,fA-.45,z*.33,.075,NERO,.016); p.nastro(ver,x1-.12,cr+.05,z*.74,.022,ACC); p.nastro(ver,rA-.05,x0+.03,z*.74,.022,ACC); });
  /* PORTE: le due pieghe scavate dietro la ruota, tondo col numero */
  due(z=>{ for(const i of [0,1]) p.fascia(opa,fA-.72-i*.17,fA-.80-i*.17,x=>.70+(fA-.72-i*.17-x)*.9,x=>.93+(fA-.72-i*.17-x)*.9,scurisci(COL,.55),z,.010); p.fascia(ver,fA-.70,rA+.72,.405,.445,CROMO,z,.012,1); p.fascia(opa,-.93,-1.07,.93,.965,CROMO,z,.02,1); });
  B.tondo(-.33,.735,.215,p.Z(-.33,.74)+.012,SEGNO===0xf6f4ee?0xe4dfcf:SEGNO,SEGNO===0xf6f4ee?NERO:0xf6f4ee);
  /* ABITACOLO e PINNE */
  const v=attr.volta(ver,[[cr+.04,1.06,1.13,.82,.72],[cr-.60,1.05,1.52,.86,.615],[cr-.76,1.05,1.575,.86,.60],[cr-1.44,1.08,1.565,.88,.60],[cr-1.56,1.08,1.50,.88,.61],[cr-1.86,1.10,1.17,.88,.66]],COL);
  v.sopra(vet,cr,cr-.58,1.06,VETRO); v.sopra(vet,cr-1.57,cr-1.84,.86,VETRO);
  B.finestra(v,[[cr-.13,1.125],[cr-.60,1.47],[cr-.74,1.505],[cr-.94,1.505],[cr-.94,1.125]]); B.finestra(v,[[cr-.98,1.125],[cr-.98,1.505],[cr-1.30,1.495],[cr-1.52,1.30],[cr-1.44,1.125]]);
  due(z=>ver.prisma([[cr-1.42,1.07,1.50,1.565,.90,.615,.52,.62],[cr-1.80,1.10,1.36,1.405,.905,.715,.63,.68],[cr-2.40,1.14,1.18,1.195,.915,.88,.80,.76]].map(([x,b,s,t,wb,ws,wt,wi])=>[[x,b,z*wb],[x,s,z*ws],[x,t,z*wt],[x,b,z*wi]]),COL));
  B.tondoSopra(cr-1.04,1.578,.26,SEGNO,SEGNO===0xf6f4ee?NERO:0xf6f4ee); B.specchio(cr-.22,1.19,.83,CROMO);
  /* CODA: labbro, pannello nero incassato, due fanali lunghi, paraurti cromato, due scarichi */
  B.piastra(opa,x0-.012,B.rett(0,.90,1.80,.36,.06),.05,NERO,-1); due(z=>B.piastra(sto,x0-.030,B.rett(z*.47,.90,.70,.150,.045),.03,BIANCO,-1));
  B.lama(ver,[[-.95,x0+.10],[-.80,x0-.03],[.80,x0-.03],[.95,x0+.10]],[[.30,1.12],[0,1.09],[0,1.17],[.30,1.185]],COL); p.nastro(opa,x0+.36,x0+.22,0,.84,NERO,.014);
  B.lama(ver,[[-1.01,x0+.22],[-.95,x0-.03],[-.70,x0-.085],[.70,x0-.085],[.95,x0-.03],[1.01,x0+.22]],[[.10,.52],[0,.52],[-.02,.57],[-.02,.63],[0,.68],[.10,.68]],CROMO);
  B.lama(opa,[[-.86,x0+.14],[-.6,x0+.02],[.6,x0+.02],[.86,x0+.14]],[[.14,.38],[0,.38],[-.02,.50],[.14,.50]],NERO);
  due(z=>{ opa.tubi(()=>attr.disco(opa,x0-.02,.40,z*.40,.05,.22,GRIGIO,10)); opa.foro([x0-.13,.40,z*.40],[-1,0,0],.038); });
  return B.posa(p.fondo,{archi:[{fuori:.0,alto:.05},{fuori:.0,alto:.055}],scarico:[.05,.40]}); },

/* CLASSICA V2 (stile stripe). Berlinetta a tre volumi: maschera nera con quattro fari tondi, bottone giallo in mezzo, montanti sottili, codino che si alza, quattro stop tondi */
stripe(k){ const {ver,opa,vet,far,sto,x0,x1,COL,ACC,TETTO,attr}=k, B=banco(k), {fA,rA}=B, cr=fA-.64;
  const p=B.pelle([
    [x1,      [.70,.50],[.78,.52],[.82,.66],[.80,.86],[.70,.90],[.42,.915],[.25,.92]],
    [x1-.09,  [.74,.36],[.82,.41],[.865,.66],[.845,.90],[.74,.95],[.42,.965],[.25,.97]],
    [fA+.50,  [.76,.33],[.83,.39],[.91,.76],[.88,.97],[.76,1.03],[.45,1.00],[.25,1.02]],
    [fA,      [.76,.33],[.83,.39],[.97,.88],[.93,1.04],[.78,1.095],[.48,1.03],[.25,1.05]],
    [fA-.58,  [.76,.33],[.83,.39],[.86,.70],[.865,1.00],[.78,1.06],[.50,1.05],[.25,1.07]],
    [-.10,    [.76,.33],[.83,.39],[.84,.72],[.855,.99],[.80,1.05],[.50,1.06],[.25,1.06]],
    [rA+.58,  [.76,.33],[.83,.39],[.87,.74],[.875,1.01],[.80,1.07],[.50,1.07],[.25,1.07]],
    [rA,      [.76,.34],[.83,.40],[1.00,.88],[.96,1.06],[.82,1.115],[.50,1.08],[.25,1.08]],
    [x0+.20,  [.74,.38],[.82,.46],[.90,.76],[.88,1.02],[.78,1.07],[.50,1.075],[.25,1.075]],
    [x0,      [.70,.55],[.78,.58],[.84,.74],[.82,.99],[.74,1.035],[.50,1.05],[.25,1.05]]]);
  /* MUSO: maschera nera, quattro fari tondi, due righe cromate, paraurti a lama */
  B.piastra(opa,x1+.022,B.rett(0,.74,1.52,.235,.05),.05,NERO); for(const y of [.70,.78]) ver.scatola(x1+.026,y,0,.014,.016,.44,CROMO); attr.disco(ver,x1+.03,.74,0,.062,.03,ACC,12); B.piastra(ver,x1+.024,B.rett(0,.86,1.50,.016),.03,CROMO);
  due(z=>{ for(const [q,r] of [[.60,.100],[.375,.085]]){ attr.disco(opa,x1+.03,.74,z*q,r+.016,.05,GRIGIO,12); attr.faro(far,x1+.045,.74,z*q,r,-.01,.028,FARO,r*.75,.12,.993); } far.scatola(x1-.15,.60,z*.855,.12,.05,.03,ARANCIO); });
  B.lama(opa,[[-.90,x1-.20],[-.84,x1+.02],[-.60,x1+.075],[.60,x1+.075],[.84,x1+.02],[.90,x1-.20]],[[-.10,.47],[0,.47],[.015,.52],[0,.575],[-.10,.575]],NERO);
  B.lama(ver,[[-.80,x1-.10],[-.55,x1+.02],[.55,x1+.02],[.80,x1-.10]],[[-.14,.33],[.02,.33],[0,.46],[-.14,.46]],COL); B.piastra(opa,x1+.018,B.rett(0,.40,.80,.07),.03,NERO);
  /* striscia al centro e due righe sottili ai lati; nervature sul cofano */
  p.nastro(ver,x1-.01,cr+.02,0,.13,ACC); p.nastro(ver,rA-.18,x0+.03,0,.13,ACC); due(z=>p.nastro(opa,fA-.12,fA-.36,z*.42,.10,NERO,.012));
  /* PORTE: soglia nera, modanatura, maniglia */
  due(z=>{ p.fascia(opa,fA-.56,rA+.56,.385,.47,NERO,z,.012,1); p.fascia(opa,fA-.60,rA+.62,.70,.725,NERO,z,.014,1); p.fascia(ver,-.42,-.56,.90,.93,CROMO,z,.02,1); for(const x of [.44,-.62]) p.fascia(opa,x,x-.014,.48,1.0,scurisci(COL,.45),z,.006,2); });
  const v=attr.volta(ver,[[cr+.03,1.03,1.08,.78,.69],[cr-.46,1.02,1.50,.80,.585],[cr-.58,1.02,1.555,.80,.575],[cr-1.32,1.02,1.545,.80,.565],[cr-1.44,1.02,1.49,.80,.575],[cr-1.92,1.05,1.10,.78,.66]],COL);
  v.sopra(vet,cr,cr-.44,1.07,VETRO); v.sopra(vet,cr-1.46,cr-1.88,1.02,VETRO); v.sopra(ver,cr-.50,cr-1.40,1.16,TETTO,.016);
  B.finestra(v,[[cr-.10,1.085],[cr-.46,1.44],[cr-.60,1.48],[cr-.84,1.48],[cr-.84,1.085]]); B.finestra(v,[[cr-.885,1.085],[cr-.885,1.48],[cr-1.30,1.47],[cr-1.62,1.17],[cr-1.58,1.085]]);
  B.specchio(cr-.16,1.13,.80);
  /* CODA: codino, fascia nera, quattro stop tondi, targa, paraurti */
  B.lama(ver,[[-.80,x0+.16,-.03],[-.66,x0-.02,.02],[.66,x0-.02,.02],[.80,x0+.16,-.03]],[[.26,1.045],[0,1.09],[-.01,1.125],[.26,1.09]],COL);
  B.piastra(opa,x0-.012,B.rett(0,.80,1.48,.24,.06),.05,NERO,-1); due(z=>{ for(const q of [.58,.36]){ attr.disco(opa,x0-.02,.80,z*q,.105,.05,GRIGIO,12); attr.disco(sto,x0-.035,.80,z*q,.088,.05,BIANCO,12); } }); B.piastra(ver,x0-.02,B.rett(0,.80,.34,.12),.02,0xd9dcd6,-1);
  B.lama(opa,[[-.88,x0+.20],[-.82,x0-.03],[-.60,x0-.075],[.60,x0-.075],[.82,x0-.03],[.88,x0+.20]],[[.10,.50],[0,.50],[-.015,.56],[0,.62],[.10,.62]],NERO);
  B.lama(ver,[[-.78,x0+.12],[-.55,x0+.02],[.55,x0+.02],[.78,x0+.12]],[[.14,.38],[0,.38],[-.01,.49],[.14,.49]],COL); attr.disco(opa,x0-.03,.40,.40,.05,.18,GRIGIO,10);
  return B.posa(p.fondo,{archi:[{fuori:.0,alto:.05},{fuori:.0,alto:.05}],scarico:[.05,.40]}); },

/* CORTA V2 (stile bonnet). Pulce da città: occhioni tondi in cornici cromate, bocca che ride, tetto bianco a cappello, passaruota neri larghi, spoilerino in cima al lunotto */
bonnet(k){ const {ver,opa,vet,far,sto,x0,x1,COL,ACC,TETTO,attr}=k, B=banco(k), {fA,rA}=B, cr=fA-.46;
  const p=B.pelle([
    [x1,      [.62,.54],[.70,.56],[.76,.68],[.72,.88],[.60,.94],[.38,.96],[.22,.965]],
    [x1-.05,  [.68,.38],[.78,.43],[.83,.68],[.80,.93],[.67,.995],[.40,1.01],[.22,1.015]],
    [x1-.22,  [.72,.33],[.82,.39],[.89,.74],[.86,.98],[.73,1.04],[.42,1.05],[.22,1.055]],
    [fA,      [.74,.33],[.82,.39],[.97,.86],[.94,1.05],[.78,1.105],[.45,1.09],[.22,1.10]],
    [fA-.54,  [.74,.33],[.82,.39],[.86,.72],[.875,1.03],[.80,1.09],[.50,1.14],[.22,1.15]],
    [-.10,    [.74,.33],[.82,.39],[.845,.74],[.87,1.03],[.80,1.09],[.50,1.12],[.22,1.12]],
    [rA+.54,  [.74,.33],[.82,.39],[.87,.76],[.885,1.04],[.80,1.10],[.50,1.12],[.22,1.12]],
    [rA,      [.74,.33],[.82,.39],[1.00,.86],[.965,1.07],[.82,1.13],[.50,1.13],[.22,1.13]],
    [x0+.10,  [.72,.37],[.82,.45],[.90,.76],[.88,1.04],[.80,1.10],[.50,1.11],[.22,1.11]],
    [x0,      [.68,.54],[.76,.56],[.84,.74],[.82,1.00],[.75,1.06],[.50,1.08],[.22,1.08]]]);
  /* MUSO: occhioni, bocca a sorriso, baffo cromato */
  due(z=>{ attr.disco(ver,x1+.0,.80,z*.56,.165,.10,CROMO,14); attr.faro(far,x1+.052,.80,z*.56,.140,-.02,.035,FARO,.10,.10,.995); far.scatola(x1-.01,.585,z*.62,.05,.05,.14,ARANCIO); });
  B.piastra(ver,x1+.018,[[-.34,.865],[.34,.865],[.36,.80],[.24,.645],[-.24,.645],[-.36,.80]],.05,CROMO); B.piastra(opa,x1+.026,[[-.31,.84],[.31,.84],[.325,.80],[.215,.67],[-.215,.67],[-.325,.80]],.05,NERO); for(const y of [.72,.78]) ver.scatola(x1+.03,y,0,.012,.014,.50,CROMO);
  B.lama(opa,[[-.88,x1-.22],[-.80,x1-.02],[-.55,x1+.06],[.55,x1+.06],[.80,x1-.02],[.88,x1-.22]],[[-.12,.35],[0,.35],[.03,.42],[.02,.53],[-.12,.53]],NERO); B.piastra(opa,x1+.095,B.rett(0,.44,.62,.07),.02,SCURO); due(z=>attr.disco(far,x1+.07,.44,z*.45,.05,.04,0xffe9a8,10));
  due(z=>p.nastro(ver,x1-.05,cr+.03,z*.19,.075,ACC)); p.nastro(opa,fA-.18,fA-.30,0,.10,NERO,.014);
  due(z=>{ p.fascia(opa,fA-.53,rA+.53,.385,.50,NERO,z,.014,1); p.fascia(ver,-.36,-.50,.95,.98,CROMO,z,.02,1); for(const x of [.36,-.62]) p.fascia(opa,x,x-.014,.50,1.03,scurisci(COL,.45),z,.006,2); });
  /* ABITACOLO alto, tetto bianco che sborda come un cappello */
  const v=attr.volta(ver,[[cr+.03,1.08,1.14,.77,.70],[cr-.40,1.07,1.64,.80,.63],[cr-.52,1.07,1.70,.80,.62],[x0+.44,1.07,1.69,.80,.61],[x0+.32,1.07,1.63,.80,.62],[x0+.03,1.07,1.12,.79,.70]],COL);
  v.sopra(vet,cr,cr-.38,1.06,VETRO); v.sopra(vet,x0+.31,x0+.07,1.04,VETRO); v.sopra(ver,cr-.40,x0+.34,1.16,TETTO,.03);
  B.finestra(v,[[cr-.09,1.12],[cr-.40,1.57],[cr-.52,1.615],[cr-.92,1.615],[cr-.92,1.12]]); B.finestra(v,[[cr-.965,1.12],[cr-.965,1.615],[x0+.55,1.60],[x0+.36,1.12]]);
  asse(ver,x0+.44,1.725,.60,.26,.03,.06,TETTO); B.specchio(cr-.12,1.19,.80,TETTO); B.tondo(-.08,.755,.19,p.Z(-.08,.755)+.012,ACC,luce(ACC)>.5?NERO:0xf6f4ee);
  /* CODA: stop verticali, targa, paraurti nero con la marmitta tonda in mezzo */
  due(z=>{ B.piastra(opa,x0-.006,B.rett(z*.66,.84,.19,.35,.04),.05,NERO,-1); B.piastra(sto,x0-.022,B.rett(z*.66,.87,.145,.24,.03),.04,BIANCO,-1); far.scatola(x0-.02,.71,z*.66,.03,.05,.145,ARANCIO); });
  B.piastra(ver,x0-.015,B.rett(0,.78,.36,.12),.03,0xd9dcd6,-1); ver.scatola(x0-.02,.90,0,.03,.03,.30,CROMO);
  B.lama(opa,[[-.88,x0+.20],[-.80,x0-.01],[-.55,x0-.06],[.55,x0-.06],[.80,x0-.01],[.88,x0+.20]],[[.14,.36],[0,.36],[-.03,.43],[-.02,.55],[.14,.55]],NERO); due(z=>{ opa.tubi(()=>attr.disco(opa,x0-.08,.40,z*.085,.052,.18,GRIGIO,10)); opa.foro([x0-.17,.40,z*.085],[-1,0,0],.040); });
  return B.posa(p.fondo,{archi:[{fuori:.02,alto:.055,col:'#1b1d21'},{fuori:.0,alto:.055,col:'#1b1d21'}],scarico:[.03,.40]}); },

/* LUNGA V2 (stile twin). Gran turismo a coda tronca: muso affusolato coi fari sotto vetro, bocca ovale, tre branchie sul fianco, tetto che scende in un arco solo, becco al posto dell'alettone */
twin(k){ const {ver,opa,vet,far,sto,x0,x1,COL,ACC,attr}=k, B=banco(k), {fA,rA}=B, cr=fA-1.00;
  const p=B.pelle([
    [x1,      [.42,.52],[.50,.54],[.55,.63],[.52,.76],[.44,.795],[.34,.81],[.26,.815]],
    [x1-.09,  [.64,.40],[.74,.45],[.80,.64],[.76,.82],[.62,.87],[.42,.88],[.26,.885]],
    [x1-.38,  [.80,.35],[.90,.41],[.96,.76],[.92,.96],[.76,1.03],[.46,.965],[.26,.98]],
    [fA+.15,  [.82,.34],[.90,.40],[1.03,.94],[.99,1.12],[.79,1.19],[.50,1.05],[.26,1.07]],
    [fA-.62,  [.82,.33],[.90,.39],[.89,.74],[.91,1.05],[.80,1.13],[.52,1.09],[.26,1.12]],
    [-.20,    [.82,.33],[.89,.39],[.845,.76],[.865,1.02],[.80,1.08],[.52,1.12],[.26,1.13]],
    [rA+.62,  [.82,.33],[.90,.39],[.90,.78],[.93,1.06],[.84,1.13],[.52,1.13],[.26,1.13]],
    [rA,      [.80,.34],[.90,.41],[1.09,.98],[1.06,1.17],[.88,1.25],[.52,1.19],[.26,1.19]],
    [rA-.42,  [.78,.38],[.88,.46],[1.03,.88],[1.00,1.14],[.85,1.22],[.52,1.20],[.26,1.20]],
    [x0,      [.72,.56],[.80,.58],[.90,.80],[.885,1.11],[.80,1.19],[.52,1.21],[.26,1.21]]]);
  /* MUSO: bocca ovale con la cornice, labbro, fendinebbia dentro la bocca */
  { const ov=(a,b)=>Array.from({length:14},(_,i)=>{ const t=i/14*2*Math.PI; return [Math.sign(Math.cos(t))*Math.abs(Math.cos(t))**.8*a,.655+Math.sin(t)*b]; }); B.piastra(ver,x1+.030,ov(.50,.125),.08,CROMO); B.piastra(opa,x1+.040,ov(.47,.098),.06,NERO); }
  due(z=>{ attr.disco(far,x1+.040,.655,z*.29,.062,.03,0xffe9a8,10); for(const y of [.62,.69]) opa.scatola(x1+.046,y,0,.01,.012,.40,SCURO); });
  B.lama(opa,[[-.88,x1-.36],[-.72,x1-.10],[-.45,x1+.02],[.45,x1+.02],[.72,x1-.10],[.88,x1-.36]],[[-.12,.34],[.03,.34],[.03,.37],[-.02,.44],[-.12,.44]],NERO);
  /* FARI carenati: goccia lunga sul parafango, vetro chiaro, lampada tonda dentro */
  due(z=>{ p.toppa(opa,[[x1-.10,.50],[x1-.10,.66],[x1-.24,.84],[x1-.48,.90],[x1-.60,.82],[x1-.46,.66],[x1-.24,.52]],.010,SCURO,z); p.toppa(far,[[x1-.125,.53],[x1-.125,.655],[x1-.25,.81],[x1-.46,.865],[x1-.55,.81],[x1-.44,.685],[x1-.25,.555]],.018,0xdfe6ea,z); p.toppa(far,[[x1-.20,.61],[x1-.20,.73],[x1-.29,.78],[x1-.37,.74],[x1-.36,.65],[x1-.28,.60]],.034,FARO,z); });
  due(z=>{ p.nastro(ver,x1-.06,cr+.02,z*.165,.085,ACC); }); ver.prisma([[fA+.10,.004,.12],[fA-.02,.055,.20],[fA-.55,.03,.24],[fA-.80,.004,.20]].map(([x,h,l])=>[[x,p.Y(x,0)-.03,-l*.0-.075],[x,p.Y(x,0)+h,-.065],[x,p.Y(x,0)+h,.065],[x,p.Y(x,0)-.03,.075]]),COL); opa.scatola(fA-.012,p.Y(fA,0)+.030,0,.03,.034,.11,NERO);
  /* FIANCO: tre branchie inclinate, tondo, soglia */
  due(z=>{ for(let i=0;i<3;i++){ const a=fA-.68-i*.13; p.fascia(opa,a,a-.065,x=>.66+(a-x)*.0+.0,.94-i*.03,NERO,z,.012,2); } p.fascia(opa,fA-.62,rA+.62,.385,.44,NERO,z,.012,1); p.fascia(ver,-.62,-.76,.93,.955,CROMO,z,.02,1); });
  B.tondo(-.42,.70,.20,p.Z(-.42,.70)+.012,ACC,luce(ACC)>.5?NERO:0xf6f4ee);
  /* ABITACOLO: goccia arretrata */
  const v=attr.volta(ver,[[cr+.02,1.09,1.14,.76,.67],[cr-.56,1.07,1.49,.80,.57],[cr-.74,1.07,1.555,.80,.55],[cr-1.08,1.07,1.555,.80,.545],[cr-1.52,1.08,1.465,.80,.545],[cr-1.95,1.13,1.33,.78,.56],[x0+.22,1.16,1.23,.72,.56]],COL);
  v.sopra(vet,cr-.01,cr-.54,1.07,VETRO); v.sopra(vet,cr-1.36,cr-2.05,1.0,VETRO); due(z=>v.sopra(ver,cr-.60,cr-1.30,.17,ACC,.018,z*.165));
  B.finestra(v,[[cr-.13,1.125],[cr-.56,1.425],[cr-.74,1.48],[cr-1.02,1.48],[cr-1.02,1.125]]); B.finestra(v,[[cr-1.065,1.125],[cr-1.065,1.48],[cr-1.46,1.40],[cr-1.78,1.22],[cr-1.70,1.125]]);
  B.specchio(cr-.18,1.17,.78);
  /* CODA tronca: becco, pannello incavato scuro, quattro stop tondi, due scarichi per lato */
  B.lama(ver,[[-.86,x0+.18,-.04],[-.70,x0-.03,.02],[.70,x0-.03,.02],[.86,x0+.18,-.04]],[[.34,1.17],[.02,1.23],[-.02,1.30],[.34,1.215]],COL);
  B.piastra(opa,x0-.010,B.rett(0,.92,1.60,.32,.08),.05,SCURO,-1); due(z=>{ for(const q of [.60,.36]){ attr.disco(ver,x0-.02,.93,z*q,.115,.05,CROMO,12); attr.disco(sto,x0-.036,.93,z*q,.095,.05,BIANCO,12); } });
  due(z=>ver.scatola(x0-.02,.665,z*.60,.08,.07,.44,CROMO,.8,.95)); B.lama(opa,[[-.80,x0+.16],[-.55,x0+.02],[.55,x0+.02],[.80,x0+.16]],[[.16,.37],[-.01,.37],[-.01,.52],[.16,.52]],NERO); due(z=>{ for(const q of [.34,.46]){ opa.tubi(()=>attr.disco(opa,x0-.04,.42,z*q,.048,.20,GRIGIO,10)); opa.foro([x0-.14,.42,z*q],[-1,0,0],.036); } });
  return B.posa(p.fondo,{archi:[{fuori:.0,alto:.05},{fuori:.0,alto:.055}],scarico:[.06,.42]}); },

/* PORCHETTA TURBO V2. Occhioni tondi in cima a due parafanghi in cresta, cofano infossato in mezzo, parabrezza dritto (59°, come lo vuole Lorenzo), tetto che scende in un arco solo,
   anche larghissime, vassoio dietro, banda rossa da fanale a fanale */
porchetta(k){ const {ver,opa,vet,far,sto,x0,x1,COL,ACC,attr}=k, B=banco(k), {fA,rA}=B, cr=fA-.50;
  const p=B.pelle([
    [x1,      [.58,.47],[.68,.49],[.74,.57],[.72,.68],[.62,.715],[.42,.72],[.24,.72]],
    [x1-.07,  [.68,.36],[.79,.41],[.85,.60],[.835,.75],[.72,.79],[.44,.775],[.24,.775]],
    [x1-.16,  [.72,.34],[.84,.39],[.90,.68],[.89,.86],[.72,.90],[.47,.80],[.24,.81]],
    [x1-.30,  [.74,.33],[.86,.39],[.94,.78],[.925,1.00],[.72,1.095],[.48,.85],[.24,.86]],
    [fA+.22,  [.74,.33],[.86,.39],[1.00,.90],[.97,1.07],[.73,1.16],[.49,.90],[.24,.92]],
    [fA-.10,  [.74,.33],[.86,.39],[1.02,.92],[.98,1.09],[.74,1.175],[.50,.97],[.24,.99]],
    [cr+.02,  [.76,.33],[.86,.39],[.89,.74],[.91,1.03],[.78,1.13],[.52,1.07],[.24,1.08]],
    [-.10,    [.76,.33],[.86,.39],[.86,.74],[.88,1.00],[.80,1.06],[.52,1.08],[.24,1.08]],
    [rA+.60,  [.76,.33],[.87,.39],[.92,.78],[.945,1.02],[.84,1.09],[.52,1.09],[.24,1.09]],
    [rA+.05,  [.70,.34],[.86,.41],[1.13,.95],[1.10,1.10],[.90,1.175],[.52,1.13],[.24,1.13]],
    [rA-.38,  [.70,.36],[.86,.44],[1.08,.84],[1.045,1.02],[.86,1.09],[.52,1.07],[.24,1.07]],
    [x0+.13,  [.70,.42],[.82,.48],[.95,.70],[.92,.86],[.80,.925],[.52,.94],[.24,.94]],
    [x0,      [.62,.54],[.70,.555],[.84,.66],[.82,.77],[.72,.82],[.52,.835],[.24,.835]]],{dentro:[.22,.10]});
  /* FARI: tubo tondo che chiude la cresta del parafango, cornice nera e vetro a cupola */
  due(z=>{ const fx=x1-.17, fy=.925, zf=z*.715, su=.225, av=.974; attr.faro(ver,fx,fy,zf,.180,-.26,.0,COL,.172,su,av); attr.faro(opa,fx,fy,zf,.162,-.02,.018,NERO,.158,su,av); attr.faro(far,fx,fy,zf,.142,.0,.044,FARO,.10,su,av); });
  /* PARAURTI: fascia di gomma nera, frecce, prese d'aria, labbro */
  const pu=[[-.93,x1-.26],[-.86,x1-.10],[-.68,x1+.015],[-.40,x1+.05],[.40,x1+.05],[.68,x1+.015],[.86,x1-.10],[.93,x1-.26]];
  B.lama(ver,pu,[[-.14,.36],[-.02,.36],[.01,.45],[.01,.60],[-.03,.645],[-.14,.645]],COL); B.lama(opa,pu.map(([z,x])=>[z*1.006,x+.014]),[[-.04,.585],[.004,.585],[.004,.620],[-.04,.620]],NERO); B.lama(opa,pu.map(([z,x])=>[z*.96,x]),[[-.14,.325],[.02,.325],[.02,.355],[-.14,.365]],NERO);
  due(z=>{ far.prisma([[.40,x1+.062],[.56,x1+.042]].map(([q,x])=>[[x-.03,.515,z*q],[x+.006,.515,z*q],[x+.006,.572,z*q],[x-.03,.572,z*q]]),0xe9ecef); far.prisma([[.57,x1+.040],[.68,x1+.026],[.76,x1-.020]].map(([q,x])=>[[x-.03,.515,z*q],[x+.008,.515,z*q],[x+.008,.572,z*q],[x-.03,.572,z*q]]),ARANCIO); }); for(const y of [.415,.455]) B.piastra(opa,x1+.064,B.rett(0,y,.74,.018),.03,NERO);
  /* striscia al centro, linea della porta, righe nere sul fianco, tondo */
  p.nastro(opa,x1-.06,cr+.03,0,.085,0x3a3d43,.012);
  due(z=>{ p.fascia(opa,cr+.03,rA+.60,.56,.60,NERO,z,.012,1); p.fascia(opa,fA-.55,rA+.58,.385,.45,NERO,z,.012,1); for(const x of [cr-.10,cr-.98]) p.fascia(opa,x,x-.013,.46,1.02,scurisci(COL,.55),z,.008,2); p.fascia(opa,cr-.78,cr-.92,.90,.93,scurisci(COL,.4),z,.018,1); });
  B.tondo(cr-.54,.74,.175,p.Z(cr-.54,.74)+.016,0xf6f4ee,NERO);
  const v=attr.volta(ver,[[cr+.03,1.05,1.10,.74,.655],[cr-.24,1.04,1.50,.785,.565],[cr-.38,1.04,1.565,.785,.545],[cr-.80,1.04,1.57,.785,.535],[cr-1.20,1.04,1.475,.785,.54],[cr-1.62,1.05,1.31,.775,.565],[x0+.46,1.02,1.10,.70,.54]],COL);
  v.sopra(vet,cr,cr-.22,1.07,VETRO); v.sopra(vet,cr-1.12,cr-1.68,.98,VETRO);
  B.finestra(v,[[cr-.07,1.10],[cr-.24,1.42],[cr-.36,1.485],[cr-.84,1.49],[cr-.84,1.10]]); B.finestra(v,[[cr-.885,1.10],[cr-.885,1.485],[cr-1.14,1.42],[cr-1.42,1.25],[cr-1.44,1.17],[cr-1.36,1.10]]);
  B.tondoSopra(cr-.64,1.578,.22,0xf6f4ee,NERO); due(z=>{ attr.disco(ver,cr-.13,1.17,z*.88,.080,.12,COL,10,.055); opa.scatola(cr-.13,1.10,z*.82,.05,.06,.08,NERO); attr.disco(vet,cr-.196,1.17,z*.88,.060,.012,VETRO,10); });
  /* CODA: vassoio con l'orlo di gomma che risale, griglia, banda rossa, paraurti con la targa, due scarichi */
  { const V=[[x0+.70,1.10,.50],[x0+.42,1.17,.70],[x0+.08,1.22,.76],[x0-.02,1.27,.74]]; ver.prisma(V.slice(0,3).map(([x,y,l])=>[[x,y-.16,-l*.82],[x,y-.01,-l*.97],[x,y-.01,l*.97],[x,y-.16,l*.82]]),COL);
    opa.prisma(V.slice(1).map(([x,y,l])=>[[x,y-.055,-l],[x,y+.012,-l],[x,y+.012,l],[x,y-.055,l]]),NERO); ver.prisma([[x0+.48,1.175,.55],[x0+.14,1.225,.62]].map(([x,y,l])=>[[x,y-.03,-l],[x,y+.012,-l],[x,y+.012,l],[x,y-.03,l]]),COL); for(let i=0;i<4;i++) opa.scatola(x0+.43-i*.075,1.198+i*.011,0,.03,.03,.82,NERO); }
  { const q=[[-.88,x0+.17],[-.74,x0+.03],[-.50,x0-.03],[.50,x0-.03],[.74,x0+.03],[.88,x0+.17]]; B.lama(opa,q,[[.10,.665],[-.012,.665],[-.012,.825],[.10,.825]],NERO); B.lama(sto,q.map(([z,x])=>[z*1.003,x]),[[.10,.685],[-.022,.685],[-.022,.80],[.10,.80]],BIANCO);
    B.lama(ver,q.map(([z,x])=>[z*1.03,x-.03]),[[.14,.40],[.01,.40],[-.02,.48],[-.02,.62],[.02,.655],[.14,.655]],COL); B.lama(opa,q.map(([z,x])=>[z*1.036,x-.036]),[[.06,.60],[-.022,.60],[-.022,.632],[.06,.632]],NERO); }
  B.piastra(ver,x0-.092,B.rett(0,.52,.44,.11),.03,0xd9dcd6,-1); opa.scatola(x0+.02,.40,0,.14,.05,1.10,NERO); due(z=>{ for(const q of [.40,.50]){ opa.tubi(()=>attr.disco(opa,x0-.06,.405,z*q,.045,.20,GRIGIO,10)); opa.foro([x0-.16,.405,z*q],[-1,0,0],.034); } });
  return B.posa(p.fondo,{archi:[{fuori:.0,alto:.05},{fuori:.0,alto:.055}],scarico:[.05,.41]}); },

/* DUE CAVILLI V2. La lumaca: cofano a ogiva stretto con le nervature, faroni su una sbarra, parafanghi a onda staccati dal cofano, tetto di tela in un arco unico */
cavilli(k){ const {ver,opa,vet,far,sto,x0,x1,COL,TETTO,attr}=k, B=banco(k), {fA,rA}=B, cr=fA-.48, SC=scurisci(COL,.55);
  const p=B.pelle([
    [x1-.02,  [.22,.50],[.27,.52],[.30,.66],[.27,.84],[.21,.90],[.14,.925],[.06,.93]],
    [x1-.12,  [.27,.42],[.33,.47],[.36,.70],[.33,.92],[.26,1.00],[.17,1.035],[.06,1.04]],
    [fA+.25,  [.33,.38],[.39,.43],[.42,.74],[.385,1.02],[.30,1.11],[.19,1.15],[.07,1.16]],
    [fA-.15,  [.42,.35],[.48,.41],[.51,.78],[.47,1.08],[.37,1.17],[.23,1.21],[.08,1.22]],
    [cr+.04,  [.56,.33],[.62,.39],[.64,.80],[.60,1.11],[.48,1.20],[.29,1.25],[.10,1.26]],
    [cr-.12,  [.64,.33],[.69,.39],[.715,.80],[.70,1.12],[.62,1.19],[.35,1.22],[.10,1.22]],
    [-.10,    [.65,.33],[.70,.39],[.73,.80],[.71,1.12],[.62,1.19],[.35,1.20],[.10,1.20]],
    [rA+.20,  [.65,.33],[.70,.39],[.73,.80],[.71,1.12],[.62,1.19],[.35,1.20],[.10,1.20]],
    [x0+.16,  [.62,.38],[.67,.44],[.70,.76],[.68,1.08],[.60,1.15],[.35,1.17],[.10,1.17]],
    [x0,      [.55,.54],[.60,.56],[.63,.74],[.61,1.00],[.54,1.06],[.35,1.08],[.10,1.08]]],{vani:[0,0]});
  /* COFANO: nervature e feritoie; calandra bassa a listelli, senza stemmi */
  for(const z of [-.20,-.10,0,.10,.20]) p.nastro(opa,x1-.16,cr+.10,z*1.0,.012,SC,.014);
  B.piastra(opa,x1+.012,[[-.20,.55],[.20,.55],[.23,.70],[.18,.85],[-.18,.85],[-.23,.70]],.05,NERO); for(let i=0;i<4;i++) ver.scatola(x1+.018,.60+i*.065,0,.016,.018,.36-i*.012,CROMO);
  due(z=>{ for(let i=0;i<4;i++) p.fascia(opa,fA-.02-i*.07,fA-.05-i*.07,.80,.98,SC,z,.010,1); });
  /* FARONI sulla sbarra, frecce sotto */
  B.tubo(opa,[[x1-.34,1.20,-.60],[x1-.34,1.20,.60]],.022,GRIGIO); due(z=>{ attr.faro(ver,x1-.27,1.225,z*.56,.10,-.20,-.07,COL,.150,.16,.987); attr.faro(ver,x1-.27,1.225,z*.56,.150,-.07,.02,CROMO,.158,.16,.987); attr.faro(far,x1-.27,1.225,z*.56,.140,.01,.050,FARO,.10,.16,.987); });
  /* PARAFANGHI A ONDA: larghi in cima, davanti scendono fin quasi al paraurti, dietro si allungano verso la porta e muoiono nella fiancata */
  B.manto(0,t=>.44+.22*Math.max(0,(t-1.9)/1.1),.99,.30,2.95,COL,{n:12,sp:.05,coda:t=>.03+.10*Math.max(0,(t-2.2)/.75)});
  due(z=>{ far.scatola(fA+B.m15[0].R*.86+.11,.93,z*.80,.06,.06,.11,ARANCIO); });
  B.manto(1,.66,.985,.12,3.02,COL,{n:12,sp:.05,coda:t=>.03+.05*Math.max(0,(.7-t)/.6)});
  /* TETTO: arco unico; tela chiara con tre centine sottili, bordo */
  const v=attr.volta(ver,[[cr+.05,1.18,1.24,.665,.605],[cr-.17,1.17,1.62,.69,.565],[cr-.38,1.17,1.755,.70,.55],[cr-.75,1.17,1.825,.70,.545],[cr-1.12,1.17,1.80,.70,.545],[cr-1.50,1.17,1.68,.70,.55],[cr-1.85,1.17,1.49,.70,.56],[x0+.05,1.14,1.20,.665,.565]],COL);
  v.sopra(vet,cr+.02,cr-.16,1.04,VETRO); v.sopra(ver,cr-.22,cr-1.62,1.10,TETTO,.022); for(const d of [.24,.62,1.0,1.36]) v.sopra(opa,cr-d,cr-d-.035,1.13,0xb9ab88,.034); v.sopra(opa,cr-1.60,cr-1.66,1.13,0xb9ab88,.034);
  v.sopra(vet,cr-1.72,cr-1.98,.86,VETRO);
  B.finestra(v,[[cr-.06,1.225],[cr-.17,1.50],[cr-.36,1.635],[cr-.70,1.69],[cr-.70,1.225]]); B.finestra(v,[[cr-.745,1.225],[cr-.745,1.69],[cr-1.12,1.67],[cr-1.24,1.64],[cr-1.24,1.225]]); B.finestra(v,[[cr-1.285,1.235],[cr-1.285,1.62],[cr-1.50,1.55],[cr-1.74,1.38],[cr-1.80,1.235]]);
  /* PORTE: linee, maniglie, soglia; specchietti tondi */
  due(z=>{ for(const x of [cr-.10,cr-.72]) p.fascia(opa,x,x-.013,.42,1.12,SC,z,.008,2); p.fascia(opa,cr-1.26,cr-1.273,.86,1.12,SC,z,.008,2); for(const x of [cr-.60,cr-1.12]) p.fascia(opa,x,x-.10,1.05,1.08,NERO,z,.016,1); p.fascia(opa,cr-.02,rA+.48,.385,.44,NERO,z,.010,1);
    B.tubo(opa,[[cr-.04,1.22,z*.66],[cr+.02,1.30,z*.84]],.012,GRIGIO); attr.disco(ver,cr+.02,1.32,z*.86,.075,.035,CROMO,12); attr.disco(vet,cr-.002,1.32,z*.86,.062,.012,VETRO,12); });
  /* PARAURTI a tubo coi rostri, stop tondi piccoli, targa, cofano dietro */
  for(const [x,l,s] of [[x1+.09,.78,1],[x0-.08,.76,-1]]){ B.tubo(opa,[[x-s*.16,.56,-l],[x,.56,-l+.14],[x,.56,l-.14],[x-s*.16,.56,l]],.032,CROMO); due(z=>opa.scatola(x+s*.01,.58,z*.34,.05,.19,.05,CROMO)); }
  due(z=>{ B.piastra(opa,x0-.006,B.rett(z*.47,.76,.15,.27,.04),.04,GRIGIO,-1); attr.disco(sto,x0-.025,.80,z*.47,.056,.05,BIANCO,12); attr.disco(far,x0-.025,.69,z*.47,.036,.05,ARANCIO,10); }); B.piastra(ver,x0-.012,B.rett(0,.76,.44,.12),.03,0xd9dcd6,-1); ver.scatola(x0-.01,.97,0,.03,.03,.16,CROMO);
  return B.posa(p.fondo,{archi:[{stretto:1,alto:.03,basso:.9},{stretto:1,alto:.03,basso:.9}],scarico:[.03,.40]}); },

/* MERENDERS V2. L'armadio, ma con le ruote dentro: scocca che scende tra le gomme, passaruota neri squadrati, frecce a mattoncino, cerniere a vista, pedane, scorta sul portellone, paraurti col verricello */
merenders(k){ const {ver,opa,vet,far,sto,x0,x1,COL,ACC,attr}=k, B=banco(k), {fA,rA}=B, cr=fA-.46, coda=x0+.10, xb=Math.min(coda-.08,rA-k.raggi[1]-.05), /* il paraurti dietro sta oltre la gomma */ SC=scurisci(COL,.5), CH=0xb8bdc4;
  const q=(b,s,w,y)=>[[w-.05,b],[w-.02,b+.02],[w,s],[w,y-.045],[w-.025,y-.008],[.55,y],[.44,y]];
  const p=B.pelle([[x1,...q(.68,.95,.815,1.255)],[x1-.05,...q(.55,.95,.835,1.29)],[fA+.60,...q(.50,.95,.845,1.30)],[fA,...q(.50,.95,.85,1.315)],[cr,...q(.50,.95,.85,1.33)],[-.2,...q(.50,.95,.85,1.33)],[rA+.60,...q(.50,.95,.85,1.33)],[rA,...q(.50,.95,.85,1.33)],[coda+.04,...q(.54,.95,.85,1.33)],[coda,...q(.60,.95,.835,1.32)]],{dentro:[.16,.08]});
  /* COFANO: gobba piatta, due prese, frecce a mattoncino in cima ai parafanghi */
  ver.prisma([[x1-.10,1.285,.44],[x1-.16,1.345,.42],[cr+.03,1.375,.42]].map(([x,y,l])=>[[x,1.25,-l-.04],[x,y,-l],[x,y,l],[x,1.25,l+.04]]),COL); due(z=>{ opa.scatola(cr+.20,1.372,z*.24,.16,.016,.24,NERO); opa.scatola((x1+cr)/2-.04,1.322,z*.56,.82,.016,.020,SC); });
  due(z=>{ ver.scatola(x1-.24,1.325,z*.735,.30,.06,.17,NERO,.92,.92); far.scatola(x1-.24,1.385,z*.735,.26,.075,.14,0xff9418,.78,.78); });
  /* MUSO: mascherina nera a listelli, fari tondi in cornice quadra, protezione a tubo, paraurti con fendinebbia e verricello */
  B.piastra(opa,x1+.018,B.rett(0,1.03,1.52,.36,.03),.05,NERO); for(let i=0;i<4;i++) ver.scatola(x1+.026,.905+i*.082,0,.02,.036,.76,CH); due(z=>{ B.piastra(ver,x1+.028,B.rett(z*.585,1.03,.33,.33,.03),.03,COL); attr.disco(opa,x1+.03,1.03,z*.585,.142,.03,CH,14); attr.faro(far,x1+.044,1.03,z*.585,.124,-.01,.030,FARO,.095,.08,.997); });
  B.lama(opa,[[-.98,x1-.06],[-.92,x1+.10],[.92,x1+.10],[.98,x1-.06]],[[-.12,.62],[.02,.62],[.05,.67],[.05,.82],[.02,.85],[-.12,.85]],0x24262b); opa.scatola(x1+.10,.53,0,.14,.16,1.30,NERO,.8,1); due(z=>{ B.piastra(far,x1+.158,B.rett(z*.66,.735,.17,.075,.015),.03,0xffe9a8); opa.scatola(x1+.17,.70,z*.30,.05,.10,.05,ACC===NERO?CH:GRIGIO); });
  B.tubo(opa,[[x1+.12,.84,-.42],[x1+.15,1.16,-.42],[x1+.12,1.24,-.38],[x1+.12,1.24,.38],[x1+.15,1.16,.42],[x1+.12,.84,.42]],.026,0x2a2c31); opa.scatola(x1+.16,.735,0,.06,.09,.34,GRIGIO);
  /* FIANCHI: fascia di gomma, cerniere, maniglie, porte, pedana, due righe chiare e il tondo */
  due(z=>{ p.fascia(opa,x1-.10,coda+.06,1.13,1.175,NERO,z,.020,1); p.fascia(ver,cr+.02,coda+.06,1.215,1.235,CH,z,.010,1); for(const x of [cr-.10,cr-.94,cr-1.62]) p.fascia(opa,x,x-.016,.54,1.30,SC,z,.008,2);
    for(const x of [cr-.115,cr-.955]) for(const y of [.86,1.25]) ver.scatola(x+.02,y,z*.862,.08,.035,.02,SC); for(const x of [cr-.80,cr-1.50]) p.fascia(opa,x,x-.12,1.07,1.10,NERO,z,.022,1);
    opa.scatola((fA+rA)/2,.50,z*.93,fA-rA-1.36,.045,.24,NERO); for(const x of [.35,-.45]) opa.scatola(x,.55,z*.86,.05,.10,.08,NERO); });
  B.tondo((fA+rA)/2+.02,.80,.20,.858,0xf6f4ee,NERO);
  /* ABITACOLO: parabrezza quasi dritto, gocciolatoio nero, tre vetri per lato */
  const v=attr.volta(ver,[[cr+.04,1.31,1.37,.80,.775],[cr-.17,1.31,1.985,.815,.735],[cr-.25,1.31,2.045,.815,.73],[coda+.10,1.31,2.045,.815,.73],[coda+.01,1.31,1.985,.81,.735]],COL);
  v.sopra(vet,cr+.01,cr-.16,1.06,VETRO,.016); const F=(a,b,y0=1.385,y1=1.90)=>{ B.finestra(v,[[a+.02,y0-.03],[a+.02,y1+.03],[b-.02,y1+.03],[b-.02,y0-.03]],NERO,opa,.010); B.finestra(v,[[a,y0],[a,y1],[b,y1],[b,y0]]); };
  B.finestra(v,[[cr-.05,1.355],[cr-.20,1.93],[cr-.86,1.93],[cr-.86,1.355]],NERO,opa,.010); B.finestra(v,[[cr-.08,1.385],[cr-.21,1.90],[cr-.84,1.90],[cr-.84,1.385]]); F(cr-.97,cr-1.56); F(cr-1.68,coda+.14);
  due(z=>opa.scatola((cr+coda)/2-.08,1.985,z*.752,cr-coda-.14,.03,.03,NERO));
  /* tetto: portapacchi basso con le traverse e la barra di fari */
  due(z=>B.tubo(opa,[[cr-.36,2.10,z*.60],[coda+.22,2.10,z*.60]],.022,NERO)); for(let i=0;i<5;i++){ const x=cr-.42-i*(cr-coda-.70)/4; opa.scatola(x,2.09,0,.045,.03,1.22,NERO); due(z=>opa.scatola(x,2.065,z*.60,.045,.06,.03,NERO)); }
  for(const z of [-.42,-.14,.14,.42]){ attr.disco(opa,cr-.33,2.135,z,.088,.09,NERO,12,.088); attr.disco(far,cr-.278,2.135,z,.070,.02,0xffe9a8,12); }
  due(z=>{ opa.scatola(cr-.12,1.50,z*.99,.09,.24,.17,NERO,.9,.9); opa.scatola(cr-.10,1.42,z*.88,.04,.04,.14,NERO); vet.scatola(cr-.168,1.50,z*.99,.012,.19,.13,VETRO); });
  /* CODA: portellone, scorta con la custodia, cerniere, stop bassi, paraurti */
  { const xc=coda-.13, yc=1.32, zc=.08; attr.disco(opa,coda-.10,yc,zc,.445,.17,NERO,18); attr.disco(ver,xc-.075,yc,zc,.40,.05,CH,18,.42); attr.disco(ver,xc-.10,yc,zc,.36,.04,COL,18,.375); }
  due(z=>{ vet.scatola(coda-.004,1.66,z*.50,.02,.42,.30,VETRO); B.piastra(sto,xb-.050,B.rett(z*.735,.655,.17,.10,.01),.03,BIANCO,-1); far.scatola(xb-.050,.655,z*.88,.03,.10,.07,ARANCIO); });
  opa.scatola((xb+coda)/2,.65,0,coda-xb+.04,.16,1.60,0x24262b); for(const y of [1.08,1.60]) opa.scatola(coda-.01,y,.80,.05,.05,.09,NERO); B.lama(opa,[[-.97,xb],[-.92,xb],[.92,xb],[.97,xb]],[[.02,.56],[-.02,.56],[-.04,.60],[-.04,.74],[.02,.74]],0x24262b); B.piastra(ver,xb-.050,B.rett(-.42,.655,.40,.11),.02,0xd9dcd6,-1);
  return B.posa(p.fondo,{archi:[{quadro:1.12,alto:.055,fuori:.03,col:'#1b1d21'},{quadro:1.12,alto:.055,fuori:.0,col:'#1b1d21'}]}); },

/* CATORCHAM V2. Il siluro: naso basso e tondo con la bocca, ruote davanti all'aria con bracci e molle a vista, parafanghetti da bici, parafanghi dietro a guscio, abitacolo scavato, roll-bar a tubi */
catorcham(k){ const {ver,opa,vet,far,sto,x0,x1,COL,ACC,attr}=k, B=banco(k), {fA,rA}=B, pa=-.04, se=-.86, SC=scurisci(COL,.55), PELLE=0x2a2c31;
  const p=B.pelle([
    [x1,      [.31,.235],[.365,.265],[.395,.43],[.375,.61],[.30,.67],[.18,.69],[.06,.695]],
    [x1-.10,  [.34,.23],[.395,.265],[.425,.46],[.40,.68],[.31,.745],[.185,.77],[.06,.775]],
    [fA+.25,  [.35,.235],[.405,.275],[.44,.52],[.415,.755],[.32,.825],[.195,.85],[.07,.855]],
    [fA-.25,  [.38,.24],[.435,.28],[.465,.56],[.445,.82],[.355,.89],[.215,.92],[.08,.925]],
    [pa+.45,  [.42,.24],[.475,.28],[.50,.58],[.485,.86],[.40,.935],[.24,.965],[.09,.97]],
    [pa+.02,  [.48,.24],[.53,.28],[.55,.60],[.54,.90],[.46,.97],[.28,1.00],[.10,1.005]],
    [pa-.08,  [.48,.24],[.53,.28],[.55,.60],[.54,.90],[.46,.96],[.28,.985],[.10,.99]]],{vani:[0,0]});
  /* abitacolo: vasca scura, fiancate che si abbassano al gomito, coda squadrata */
  opa.scatola((pa+se)/2-.04,.36,0,pa-se+.10,.18,1.02,PELLE); opa.scatola((pa+se)/2,.62,0,pa-se,.36,.14,NERO,1,.8);
  due(z=>ver.prisma([[pa-.02,.90,.545],[pa-.16,.84,.555],[pa-.42,.775,.565],[pa-.66,.80,.575],[se-.02,.93,.585]].map(([x,y,w])=>[[x,.24,z*(w-.06)],[x,.29,z*(w-.01)],[x,.58,z*(w+.01)],[x,y,z*w],[x,y,z*(w-.09)],[x,.24,z*(w-.10)]]),COL));
  const c=B.pelle([[se+.04,[.52,.24],[.565,.28],[.595,.60],[.585,.90],[.52,.96],[.35,.975],[.10,.975]],[x0+.14,[.52,.27],[.565,.31],[.595,.60],[.585,.90],[.52,.955],[.35,.97],[.10,.97]],[x0,[.48,.36],[.53,.39],[.56,.60],[.55,.86],[.48,.91],[.35,.925],[.10,.925]]],{vani:[0,0]});
  /* NASO (23 dicembre 2026, Lorenzo: «sembra una signora troppo educata con la bocca stretta»): come nelle foto vere il muso finisce largo e tronco, la bocca è un rettangolo
     smussato che lo riempie quasi tutto, con la rete, e sotto una fessura sottile divisa da una barra in tinta */
  B.piastra(opa,x1+.012,B.rett(0,.515,.68,.245,.085),.05,NERO); B.piastra(opa,x1+.012,B.rett(0,.315,.60,.085,.035),.05,NERO);
  for(let i=-3;i<=3;i++) opa.scatola(x1+.016,.515,i*.088,.008,.20,.009,GRIGIO); for(const y of [.455,.515,.575]) opa.scatola(x1+.016,y,0,.008,.009,.60,GRIGIO);
  due(z=>p.nastro(ver,x1-.03,pa+.06,z*.075,.050,ACC,.012)); c.nastro(ver,se+.02,x0+.01,.075,.050,ACC,.012); c.nastro(ver,se+.02,x0+.01,-.075,.050,ACC,.012);
  due(z=>{ for(let i=0;i<5;i++) p.nastro(opa,fA-.36-i*.075,fA-.40-i*.075,z*.27,.085,NERO,.012); p.fascia(opa,fA+.02,fA-.02,.36,.80,SC,z,.008,2); });
  /* fari a siluro, frecce, sospensioni a vista con le molle */
  due(z=>{ const fx=fA+.30, fy=.98, fz=z*.47; B.tubo(opa,[[fx-.06,.72,z*.36],[fx-.04,.94,fz]],.022,NERO); attr.faro(ver,fx,fy,fz,.055,-.24,-.05,COL,.128,.10,.995); attr.faro(ver,fx,fy,fz,.128,-.05,.015,CROMO,.134,.10,.995); attr.faro(far,fx,fy,fz,.118,.005,.040,FARO,.085,.10,.995); far.scatola(fx-.02,.78,z*.47,.07,.05,.05,ARANCIO); B.tubo(opa,[[fx-.05,.78,z*.38],[fx-.02,.78,z*.47]],.012,NERO);
    const zi=B.m15[0].zi+.03, my=B.mozzo(0); for(const [y,h] of [[.36,-.10],[.62,.12]]) for(const d of [.20,-.20]) B.tubo(opa,[[fA+d,y,z*.36],[fA,my+h,z*zi]],.018,GRIGIO); B.tubo(ver,[[fA-.02,.68,z*.39],[fA-.02,my-.05,z*(zi-.08)]],.045,ACC,8); B.tubo(opa,[[fA+.12,.44,z*.36],[fA+.12,my,z*zi]],.013,CROMO); });
  /* scarico sul fianco destro col coprifiamma */
  for(let i=0;i<4;i++) B.tubo(opa,[[fA-.42-i*.10,.60,.46],[fA-.46-i*.10,.55,.60],[fA-.62-i*.08,.45,.655]],.024,GRIGIO); opa.tubi(()=>B.tubo(opa,[[fA-.55,.44,.66],[rA+.62,.42,.70]],.055,CROMO,8)); B.tubo(opa,[[rA+.64,.42,.70],[rA+.54,.42,.73]],.040,NERO,8);
  /* parabrezza con cornice, cruscotto, volante */
  { const a=[pa-.02,.985,.47], b=[pa-.17,1.27,.43]; vet.prisma([a,b].map(([x,y,l])=>[[x,y,-l],[x+.015,y,-l],[x+.015,y,l],[x,y,l]]),VETRO); B.tubo(ver,[[a[0],a[1],-a[2]],[b[0],b[1],-b[2]],[b[0],b[1],b[2]],[a[0],a[1],a[2]]],.018,CROMO); }
  opa.scatola(pa-.10,.88,0,.06,.16,.98,PELLE); opa.prisma([[pa-.24,.90],[pa-.27,.895]].map(([x,y])=>Array.from({length:12},(_,i)=>{ const t=i/12*2*Math.PI; return [x+Math.sin(t)*.05,y+Math.sin(t)*.12,-.25+Math.cos(t)*.12]; })),NERO);
  /* sedili, pilota col casco tondo, roll-bar con le diagonali */
  due(z=>{ opa.prisma([[.50,se+.36],[.62,se+.20],[1.02,se+.04],[1.08,se+.04]].map(([y,x],i)=>{ const l=i>2?.12:.18; return [[x-.10,y,z*.25-l],[x+.03,y,z*.25-l],[x+.03,y,z*.25+l],[x-.10,y,z*.25+l]]; }),PELLE); });
  opa.prisma([[.52,.15,.16],[.82,.14,.19],[.99,.11,.17],[1.05,.07,.08]].map(([y,a,b])=>Array.from({length:8},(_,i)=>{ const t=(i+.5)/8*2*Math.PI; return [se+.24+Math.cos(t)*a,y,-.25+Math.sin(t)*b]; })),0x2b3d66); due(z=>B.tubo(opa,[[se+.26,.96,-.25+z*.16],[se+.42,.84,-.25+z*.17],[pa-.26,.92,-.25+z*.11]],.042,0x2b3d66));
  B.palla(ver,se+.25,1.175,-.25,.145,ACC,1.1); vet.prisma([1.135,1.215].map(y=>[-.9,-.45,0,.45,.9].map(t=>[se+.25+Math.cos(t)*.166,y,-.25+Math.sin(t)*.150]).concat([[se+.28,y,-.25]])),VETRO);
  { const xb=se-.06, P=z=>[[xb,.90,z*.47],[xb,1.30,z*.43],[xb,1.40,z*.34]]; B.tubo(opa,[...P(-1),...P(1).reverse()],.028,0x2f3238,8); due(z=>B.tubo(opa,[[xb,1.32,z*.38],[x0+.12,.95,z*.40]],.022,0x2f3238)); B.tubo(opa,[[xb,1.38,.36],[xb,.96,-.42]],.018,0x2f3238); opa.scatola(xb-.02,1.42,0,.05,.05,.12,SCURO); sto.scatola(xb-.05,1.42,0,.02,.035,.10,BIANCO); }
  /* CODA: pannello, fanali piccoli sui parafanghi, targa, ruota di scorta? no: serbatoio e tubo */
  B.piastra(opa,x0-.004,B.rett(0,.50,.84,.16,.03),.03,NERO,-1); B.piastra(ver,x0-.014,B.rett(0,.70,.42,.115),.03,0xd9dcd6,-1); { const xs=x0+.02; due(z=>{ B.piastra(opa,xs-.03,B.rett(z*.44,.74,.13,.22,.03),.05,NERO,-1); attr.disco(sto,xs-.05,.79,z*.44,.050,.04,BIANCO,10); attr.disco(far,xs-.05,.69,z*.44,.036,.04,ARANCIO,10); }); }
  return B.posa([...p.fondo,...c.fondo],{archi:[{stretto:1,alto:.03,basso:.45,col:k.C.acc},{alto:.05,gonna:.22}]}); },

/* ORECCHIETTA V2. Prototipo da 24 ore: pelle unica bassissima, parafanghi in cresta con la valle fino all'abitacolo, cupola a goccia, pinna bassa in tinta, feritoie sui parafanghi,
   ala piantata su due piloni. Ala e lama seguono i cursori del carico */
orecchia(k){ const {ver,opa,vet,far,sto,x0,x1,C,attr}=k, rov=livrea(C).simile, COL=rov?k.ACC:k.COL, ACC=rov?k.COL:k.ACC, B=banco(k), {fA,rA}=B, F=.20;
  const p=B.pelle([
    [x1,      [.96,.25],[1.00,.26],[1.03,.30],[1.00,.345],[.90,.36],[.46,.34],[.20,.38]],
    [x1-.16,  [1.00,.24],[1.05,.27],[1.09,.42],[1.06,.54],[.93,.585],[.50,.42],[.20,.50]],
    [x1-.42,  [1.02,.24],[1.08,.28],[1.13,.62],[1.10,.82],[.94,.89],[.54,.50],[.22,.62]],
    [fA+.10,  [1.02,.24],[1.08,.28],[1.17,.92],[1.13,1.07],[.94,1.13],[.57,.58],[.25,.74]],
    [fA-.35,  [1.02,.24],[1.08,.28],[1.15,.80],[1.12,1.00],[.94,1.07],[.59,.62],[.28,.82]],
    [fA-.78,  [1.00,.24],[1.06,.28],[1.03,.46],[1.02,.74],[.90,.82],[.62,.68],[.32,.88]],
    [-.25,    [1.02,.24],[1.09,.28],[1.09,.50],[1.07,.80],[.93,.86],[.62,.74],[.36,.90]],
    [rA+.75,  [1.02,.24],[1.09,.28],[1.12,.60],[1.10,.94],[.95,1.01],[.60,.80],[.36,.93]],
    [rA+.05,  [1.02,.24],[1.09,.28],[1.17,1.00],[1.14,1.15],[.97,1.22],[.58,.84],[.33,.95]],
    [rA-.40,  [1.02,.26],[1.08,.30],[1.15,.90],[1.12,1.08],[.95,1.15],[.56,.80],[.28,.88]],
    [x0,      [.98,.36],[1.03,.38],[1.10,.62],[1.08,.93],[.93,1.00],[.54,.68],[.22,.72]]],{dentro:[.20,.10],col:COL});
  /* fondo piatto: largo tra le ruote, stretto dove girano (prima ci passava dentro) */
  { const g=.10, q=[[x1-.04,1.05,.03]], w=i=>B.m15[i].zi-(i?.06:.20); for(const [i,m] of [[0,fA],[1,rA]]){ const R=k.raggi[i]+g; if(!i) q.push([m+R+.01,1.08,0]); else q.push([m+R+.01,1.09,0]); q.push([m+R,w(i),0],[m-R,w(i),0],[m-R-.01,i?.98:1.09,i?.04:0]); }
    opa.prisma(q.filter(([x])=>x>x0+.05).concat([[x0+.05,.96,.05]]).map(([x,l,d])=>[[x,F+d,-l],[x,F+.055+d,-l],[x,F+.055+d,l],[x,F+d,l]]),NERO); }
  { const l=.10+C.alaF*.13, q=[[-1.12,x1-.12],[-.90,x1+l-.04],[.90,x1+l-.04],[1.12,x1-.12]]; B.lama(opa,q,[[-.20,F+.005],[.02,F+.005],[.02,F+.045],[-.20,F+.05]],NERO); B.lama(opa,q,[[0,F+.05],[.022,F+.05],[.022,F+.064],[0,F+.064]],ACC);
    due(z=>{ const a=.08+C.alaF*.22; opa.prisma([1.05,1.20].map(w=>[[x1-.10,.36,z*w],[x1-.10,.385,z*w],[x1-.10-.26*Math.cos(a),.385+.26*Math.sin(a),z*w],[x1-.10-.26*Math.cos(a),.36+.26*Math.sin(a),z*w]]),NERO); }); }
  /* FARI: palpebra lunga verticale nella punta del parafango, tre lampade dentro */
  due(z=>{ p.toppa(opa,[[x1-.06,.72],[x1-.06,.99],[x1-.30,1.075],[x1-.44,1.06],[x1-.44,.93],[x1-.24,.76]],.012,0x111317,z); for(const [d,w] of [[.14,.86],[.25,.93],[.35,.995]]) p.toppa(far,[[x1-d+.035,w-.06],[x1-d+.035,w+.055],[x1-d-.04,w+.055],[x1-d-.04,w-.06]],.024,FARO,z); });
  /* strisce e feritoie sulle creste, prese nei fianchi, soglia in tinta */
  p.nastro(ver,x1-.03,fA-.55,0,.10,ACC); due(z=>{ p.nastro(ver,x1-.03,fA-.52,z*.165,.022,ACC); for(const [x,n] of [[fA+.17,4],[rA+.20,4]]) for(let i=0;i<n;i++) p.nastro(opa,x-i*.10,x-.055-i*.10,z*.945,.10,NERO,.014);
    p.fascia(opa,fA-.72,fA-.90,.40,.70,NERO,z,.014,2); p.fascia(ver,fA-.70,rA+.66,.285,.335,ACC,z,.012,1); });
  B.tondo(-.12,.60,.185,p.Z(-.12,.60)+.016,0xf6f4ee,NERO);
  /* CUPOLA: goccia, parabrezza avvolgente, presa d'aria, specchi (le orecchie) */
  const v=attr.volta(ver,[[fA-.42,.80,.85,.42,.36],[fA-.98,.84,1.25,.47,.325],[fA-1.22,.86,1.355,.475,.30],[fA-1.62,.88,1.375,.47,.285],[fA-2.05,.88,1.28,.44,.24],[rA+.05,.90,1.10,.36,.17],[x0+.34,.74,.86,.24,.10]],COL);
  v.sopra(vet,fA-.46,fA-1.20,1.16,VETRO,.018); B.finestra(v,[[fA-.62,.925],[fA-.98,1.17],[fA-1.22,1.275],[fA-1.50,1.285],[fA-1.50,.945]]); B.finestra(v,[[fA-1.55,.95],[fA-1.55,1.28],[fA-1.84,1.23],[fA-1.98,.98]]);
  v.sopra(ver,fA-1.26,fA-1.60,.34,ACC,.016); opa.scatola(fA-1.66,1.41,0,.30,.10,.24,NERO,.8,.75); ver.scatola(fA-1.70,1.465,0,.30,.03,.22,COL,.8,.8);
  due(z=>{ B.tubo(opa,[[fA-.86,1.02,z*.42],[fA-.80,1.20,z*.66]],.016,NERO); attr.disco(ver,fA-.79,1.22,z*.70,.105,.09,ACC,12,.075); });
  /* PINNA: sottile, in tinta con la scocca, bordo d'accento. Arriva sotto l'ala, non sopra il tetto */
  { const P=[[fA-1.84,1.30,1.40],[fA-2.20,1.20,1.455],[rA-.10,1.02,1.47],[x0+.46,.86,1.44],[x0+.30,.80,1.18]]; ver.prisma(P.map(([x,a,b])=>[[x,a-.10,-.018],[x,b,-.014],[x,b,.014],[x,a-.10,.018]]),COL); ver.prisma(P.slice(0,4).map(([x,,b])=>[[x,b-.045,-.022],[x,b+.006,-.018],[x,b+.006,.018],[x,b-.045,.022]]),ACC); }
  due(z=>{ for(let i=0;i<4;i++) p.nastro(opa,rA+.62-i*.15,rA+.54-i*.15,z*.47,.085,NERO,.014); });
  /* ALA: piano grande e flap; paratie basse; due piloni a collo di cigno */
  { const l=1.10, a=.05+C.alaR*.13, b=a+.38, xa=x0+.42, ya=1.50, f=xa-.40*Math.cos(a), h=ya+.40*Math.sin(a); asse(opa,xa,ya,l,.40,.045,a,0x24262c); asse(ver,f+.03,h+.045,l,.17,.025,b,ACC); labbro(ver,f+.03-.17*Math.cos(b),h+.045+.17*Math.sin(b),l-.004,b,.03+C.alaR*.03,ACC);
    due(z=>{ ver.prisma([l,l+.03].map(w=>[[xa+.06,1.36,z*w],[xa+.06,1.56,z*w],[xa-.22,1.70,z*w],[xa-.36,1.80,z*w],[xa-.62,1.80,z*w],[xa-.62,1.36,z*w]]),COL); sto.scatola(xa-.635,1.58,z*(l+.015),.03,.26,.05,BIANCO); opa.prisma([[rA-.10,.84],[xa+.06,1.30],[xa-.02,1.56],[xa-.16,1.55]].map(([x,y])=>[[x-.09,y,z*.30-.016],[x+.09,y,z*.30-.016],[x+.09,y,z*.30+.016],[x-.09,y,z*.30+.016]]),NERO); }); }
  /* CODA: pannello aperto nero, stop a lama, estrattore, luce della pioggia, scarico */
  B.piastra(opa,x0-.006,[[-.98,.44],[.98,.44],[1.02,.62],[.99,.84],[.60,.66],[-.60,.66],[-.99,.84],[-1.02,.62]],.03,NERO,-1); due(z=>B.piastra(sto,x0-.022,[[z*.68,.71],[z*.97,.83],[z*.99,.755],[z*.70,.635]],.03,BIANCO,-1)); sto.scatola(x0-.02,.50,0,.03,.12,.06,BIANCO); opa.tubi(()=>attr.disco(opa,x0-.03,.575,.0,.06,.10,GRIGIO,10)); opa.foro([x0-.08,.575,0],[-1,0,0],.046);
  for(const z of [-.60,-.20,.20,.60]) opa.prisma([[x0+.40,F+.02,F+.06],[x0-.04,F+.03,.43]].map(([x,a,b])=>[[x,a,z-.012],[x,b,z-.012],[x,b,z+.012],[x,a,z+.012]]),0x2a2c31); opa.prisma([[x0+.45,F+.05],[x0-.02,.43]].map(([x,y])=>[[x,y-.012,-.96],[x,y+.012,-.96],[x,y+.012,.96],[x,y-.012,.96]]),SCURO);
  return {...B.posa([],{archi:[{fuori:.03,alto:.045},{fuori:.0,alto:.05}]}), sotto:{filo:[fA-k.raggi[0]-.12,rA+k.raggi[1]+.12]}}; },
};

/* LE IMPORTATE (oggi solo la Mazzancolla; sulla Delizia Lorenzo le ha tolte il 23 dicembre 2026: «non c'entrano niente con la delta»): il modello e la livrea approvati non si toccano. La v2 abbassa la scocca (carrozzeria.js) e aggiunge i pezzi che chiudono
   il vuoto tra le ruote: minigonne che raccordano i due passaruota alla fiancata e labbro sotto il muso. Quote da terra, come le altre v2 */
export function ritoccoImportata(k){ 
  const {C,IMP:I,ver,opa,far,COL}=k, q=y=>y-I.dy, R=I.ruote[0].R, zr=I.ruote[0].z, a=I.xF-R-.10, b=I.xR+R+.10;
  /* quanto è larga la fiancata a quella x e a quella quota: il triangolo più in fuori attraversato da una riga di traverso */
  const P=ver.p.slice(), lato=(X,Y)=>{ let m=0; for(let i=0;i<P.length;i+=9){ const [ax,ay,az,bx,by,bz,cx,cy,cz]=P.slice(i,i+9), d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy); if(Math.abs(d)<1e-9) continue; const u=((by-cy)*(X-cx)+(cx-bx)*(Y-cy))/d, v=((cy-ay)*(X-cx)+(ax-cx)*(Y-cy))/d; if(u<0||v<0||u+v>1) continue; m=Math.max(m,u*az+v*bz+(1-u-v)*cz); } return m||.85; };
  const xs=[0,.12,.5,.88,1].map(t=>a+(b-a)*t);
  due(z=>{ ver.prisma(xs.map((x,i)=>{ const w=lato(x,q(.52)), o=zr-(i===0||i===4?.05:.10); return [[x,q(.33),z*(w-.10)],[x,q(.33),z*(o-.03)],[x,q(.37),z*o],[x,q(.44),z*(o-.01)],[x,q(.53),z*(w-.01)]]; }),COL);
    opa.prisma(xs.map((x,i)=>{ const o=zr-(i===0||i===4?.05:.10); return [[x,q(.300),z*(o-.16)],[x,q(.300),z*(o+.015)],[x,q(.328),z*(o+.015)],[x,q(.328),z*(o-.16)]]; }),NERO); });
  opa.prisma([[I.xb1+.05,.52],[I.xb1-.10,.72],[I.xF+R+.06,.80]].map(([x,l])=>[[x,q(.325),-l],[x,q(.355),-l],[x,q(.355),l],[x,q(.325),l]]),NERO);
  if(C.importata==='mazzancolla_rotante'){ const X=(a+b)/2+.02, Y=q(.68), w=Math.max(lato(X,Y),lato(X-.12,Y),lato(X+.12,Y),lato(X,Y+.12),lato(X,Y-.12)); numero({C,ver,far},X,Y,.165,w+.014,0xf6f4ee,NERO); }
}
