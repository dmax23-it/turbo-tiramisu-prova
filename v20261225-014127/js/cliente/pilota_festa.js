/* LA FESTA DEL PRIMO POSTO (Lorenzo, 25 dicembre 2026): bottiglia che spruzza, stelle filanti, coriandoli. Più le lacrime di chi arriva ultimo.
   Sono pezzi della stessa geometria del pilota: finiscono nella foto e basta, in gara non esistono. */
import * as T from '../../vendor/three.module.js'; import { C } from './pilota_figure.js';
/* in piedi con la mano a y=0; lato = da che parte va lo spruzzo */
export function champagne(F,lato=1){ F.anelli(0x1f5c3c,[[-.30,.10,.10],[-.26,.125,.125],[.10,.125,.125],[.24,.055,.055],[.44,.048,.048]],9); F.cil(C.masc,[0,-.09,0],.130,.130,.20,9); F.cil(C.neon,[0,-.09,0],.133,.133,.05,9); F.cil(C.oro,[0,.35,0],.060,.072,.20,9);
  [[0,.50,.06],[.02,.61,.085],[.07,.74,.10],[.16,.87,.115],[.28,.97,.12],[.42,1.02,.115],[.56,1.01,.10],[.68,.95,.08],[.78,.86,.06],[.12,1.02,.06],[.34,1.14,.05],[.55,1.16,.04],[.72,1.08,.04],[.88,.76,.04],[.02,.88,.045]].forEach(([x,y,r],i)=>F.palla(i%3?C.bianco:0xffeebc,[x*lato,y,(i%3-1)*.03],r,7,5)); }
/* cx, cy = centro della faccia, m = mezza inquadratura. Davanti alla faccia non passa niente */
export function festoni(F,cx,cy,m,seme=5){ let s=seme*7919+13; const r=()=>(s=s*16807%2147483647)/2147483647, L=[C.neon,C.oro,0x35c4dc,0xf06fa8,0x7cc47f,C.bianco]; for(let i=0;i<4;i++) r();
  [[-.92,.95,1.5,1],[-.55,1.02,1.1,-1],[.10,1.05,.8,-1],[.52,1.02,1.2,-1],[.90,.95,1.6,1],[-.80,.30,1.2,-1],[.74,.35,1.3,-1]].forEach(([x,y,giri,z],n)=>{ const P=[], N=Math.round(giri*34), a0=r()*6; for(let i=0;i<=N;i++){ const a=i/8*Math.PI, u=i/N; P.push([cx+m*(x+Math.sin(u*3+n)*.09)+Math.cos(a0+a)*m*.075,cy+m*(y-u*giri*.95),z*(.75+.25*m)+Math.sin(a0+a)*m*.075]); } F.nastro(L[n%5],P,m*.05); });
  for(let i=0;i<70;i++){ const x=r()*2-1, y=r()*2.1-1, via=Math.hypot(x,y)<.52; F.scatola(L[i%6],[cx+x*m,cy+y*m,via?-1.1*m:(r()<.5?.9:-.8)*m*.8],[m*.05,m*.032,.008],[r()*3,r()*3,r()*3]); } }
export function lacrime(F,punti,k=1){ for(const [x,y,z] of punti) [[0,0,1],[.012,-.17,1.25],[-.01,-.38,.85]].forEach(([a,b,g])=>F.palla(0x5fc3ee,[x+a*k,y+b*k,z],[.042*g*k,.062*g*k,.030*g*k],7,5)); }
