/* =====================================================================
   URTI TRA LE AUTO
   Ogni auto vista dall'alto è un rettangolo con la sua massa e la sua inerzia (quanto resiste a ruotare). Due passaggi:
   1) SI TOCCANO? Due rettangoli sono separati se esiste una direzione in cui le loro "ombre" non si sovrappongono. Basta provare i lati dell'uno e dell'altro:
      4 direzioni. Se le ombre si sovrappongono in tutte si toccano, e la direzione con meno sovrapposizione è quella dell'urto
   2) QUANTO SI SPINGONO? Nel punto di contatto si scambiano un IMPULSO (forza × tempo, kg·m/s), uguale e contrario: quello che perde una lo guadagna l'altra.
      Se il punto non è in linea col baricentro l'impulso fa anche ruotare: per questo un tocco sul fianco posteriore manda in testacoda.
   Non c'è niente di deciso a mano: auto leggera contro pesante, tamponamento o fiancata escono tutti da questo conto.
   Fuori da qui: lamiere che si piegano, danni, ribaltamenti.
   ===================================================================== */
export const URTO={rimbalzo:0.2, attrito:0.3};      // cursori: quanto si respingono (0 = si fermano addosso, 1 = palla di gomma) e quanto le fiancate si trascinano

/* S = sagoma: av, die = metri dal baricentro a muso e coda; lar = mezza larghezza; m = massa; I = inerzia a ruotare */
const angoli=(c,S)=>{ const x=Math.cos(c.h), y=Math.sin(c.h); return [[S.av,S.lar],[S.av,-S.lar],[-S.die,-S.lar],[-S.die,S.lar]].map(([a,l])=>[c.x+a*x-l*y,c.y+a*y+l*x]); };
const dentro=(p,c,S)=>{ const x=Math.cos(c.h), y=Math.sin(c.h), dx=p[0]-c.x, dy=p[1]-c.y, a=dx*x+dy*y, l=-dx*y+dy*x; return a<=S.av+.01&&a>=-S.die-.01&&Math.abs(l)<=S.lar+.01; };

/* a, b = stato delle due auto (car). Restituisce null, oppure {v: velocità d'impatto in m/s, x, y} */
export function urta(a,SA,b,SB){
  const R=Math.hypot(Math.max(SA.av,SA.die),SA.lar)+Math.hypot(Math.max(SB.av,SB.die),SB.lar), dx=b.x-a.x, dy=b.y-a.y;
  if(dx*dx+dy*dy>R*R||Math.abs((a.z||0)-(b.z||0))>1.1) return null;                 // lontane, oppure una vola sopra l'altra
  const A=angoli(a,SA), B=angoli(b,SB); let giu=1e9, nx=0, ny=0;
  for(const h of [a.h,a.h+Math.PI/2,b.h,b.h+Math.PI/2]){ const x=Math.cos(h), y=Math.sin(h); let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;
    for(const p of A){ const q=p[0]*x+p[1]*y; a0=Math.min(a0,q); a1=Math.max(a1,q); } for(const p of B){ const q=p[0]*x+p[1]*y; b0=Math.min(b0,q); b1=Math.max(b1,q); }
    const avanti=a1-b0, dietro=b1-a0, s=Math.min(avanti,dietro); if(s<=0) return null; if(s<giu){ giu=s; const k=avanti<dietro?1:-1; nx=k*x; ny=k*y; } }      // n = da A verso B
  const P=[...B.filter(p=>dentro(p,a,SA)),...A.filter(p=>dentro(p,b,SB))], px=P.length?P.reduce((s,p)=>s+p[0],0)/P.length:(a.x+b.x)/2, py=P.length?P.reduce((s,p)=>s+p[1],0)/P.length:(a.y+b.y)/2;
  const ax=px-a.x, ay=py-a.y, bx=px-b.x, by=py-b.y, vx=b.vx-b.r*by-a.vx+a.r*ay, vy=b.vy+b.r*bx-a.vy-a.r*ax, vn=vx*nx+vy*ny;      // velocità di B vista da A, nel punto di contatto
  const iA=1/SA.m, iB=1/SB.m, leva=(X,Y)=>{ const u=ax*Y-ay*X, w=bx*Y-by*X; return iA+iB+u*u/SA.I+w*w/SB.I; };
  /* motore 3D: l'impulso si annota sull'auto (car.urtoJ), così fisica3d.js lo applica all'altezza dei paraurti. Nel motore piano non c'è b3 e non si scrive nulla */
  const segna=(o,jx,jy)=>{ if(o.b3){ const u=o.urtoJ||(o.urtoJ=[0,0]); u[0]+=jx; u[1]+=jy; } };
  const spingi=(jx,jy)=>{ segna(a,-jx,-jy); segna(b,jx,jy); a.vx-=jx*iA; a.vy-=jy*iA; a.r-=(ax*jy-ay*jx)/SA.I; b.vx+=jx*iB; b.vy+=jy*iB; b.r+=(bx*jy-by*jx)/SB.I; };
  if(vn<0){ const j=-(1+(vn<-0.8?URTO.rimbalzo:0))*vn/leva(nx,ny); spingi(j*nx,j*ny);      // sotto 0,8 m/s niente rimbalzo: due auto appoggiate non devono tremare
    /* le fiancate si trascinano. La velocità di strisciamento va misurata DOPO la spinta: con quella di prima l'urto creava energia dal nulla */
    const tx=-ny, ty=nx, vt=(b.vx-b.r*by-a.vx+a.r*ay)*tx+(b.vy+b.r*bx-a.vy-a.r*ax)*ty, lim=URTO.attrito*j, f=Math.max(-lim,Math.min(lim,-vt/leva(tx,ty))); spingi(f*tx,f*ty); }
  /* le auto compenetrate si staccano un po' alla volta, la più leggera di più. Tutto in un colpo si vedrebbe uno scatto */
  const c=Math.min(0.04,giu*0.4)/(iA+iB); a.x-=nx*c*iA; a.y-=ny*c*iA; b.x+=nx*c*iB; b.y+=ny*c*iB;
  return {v:Math.max(0,-vn),x:px,y:py};
}
