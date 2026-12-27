import { stato } from './stato.js';
import { altBar } from './parametri.js';
import { Hm } from './terreno.js';
import { car } from './fisica.js';

/* =====================================================================
   TELECAMERE DI GUIDA: da dietro e dal cofano (prova grezza, voce 66, 22 dicembre 2026)
   Danno a vista3d.js dove sta la telecamera (p), dove guarda (l), l'angolo verticale (fov, gradi) e dov'è «su» (up), come quelle del replay.
   Coordinate della fisica: x est, y nord, z su. Solo da vedere: la fisica non sa che esistono.
   TELE sono i cursori del pannello:
     dist, alt   metri dietro e sopra l'auto
     molla       secondi che la telecamera ci mette a girarsi dietro all'auto. 0 = incollata: preciso ma nervoso. Alto = si vede l'auto di fianco in curva, ma arriva in ritardo
     traverso    dove guarda quando l'auto scivola. 0 = dove punta il muso; 1 = dove sta andando davvero (l'auto si vede di traverso, la strada resta davanti)
     fov         quanto largo è l'obiettivo. Più largo = più senso di velocità, ma le curve in fondo sono più piccole
     corsa       gradi in più a 200 km/h: l'obiettivo si apre andando forte
     scossa      cofano: quanto la vista segue rollio e beccheggio veri dell'auto (0 = orizzonte fermo)
   ===================================================================== */
export const TELE={dist:6.5, alt:2.3, molla:0.18, traverso:0.5, fov:58, corsa:10, scossa:0.6};
export const VISTE_BASSE=['dietro','cofano'];
export const bassa=()=>VISTE_BASSE.includes(stato.view)&&!stato.replay;
const giro=a=>Math.atan2(Math.sin(a),Math.cos(a));
let m=null;                                      // memoria dei movimenti morbidi: direzione, quota, inclinazioni, ultimo posto
export const taglia=()=>{ m=null; };
/* cofano: {a, su} = quanto sta davanti al baricentro e quanto sopra il suolo, misurati sulla carrozzeria (puntoCofano in vista3d.js) */
export function telecameraGuida(dt,cofano){
  const b=car.b3, x=car.x, y=car.y, z=b?b.p[2]:(car.air?car.z:Hm(x,y))+altBar(), v=Math.hypot(car.vx,car.vy), h=car.h;
  let f=[Math.cos(h),Math.sin(h),0], u=[0,0,1];
  if(b){ const [w,i,j,k]=b.q; f=[1-2*(j*j+k*k),2*(i*j+w*k),2*(i*k-w*j)]; u=[2*(i*k+w*j),2*(j*k-w*i),1-2*(i*i+j*j)]; }
  /* ripartenza, riavvolgimento, cambio pista o di vista: si taglia, non si vola fin là */
  if(!m||m.vista!==stato.view||Math.hypot(x-m.x,y-m.y)>12) m={vista:stato.view,d:h,z,f:[...f],u:[...u]};
  m.x=x; m.y=y; const verso=tc=>tc>0?1-Math.exp(-dt/tc):1;
  /* fov è l'apertura in verticale. Col telefono in piedi di lato si vedrebbe una fessura: lì si apre finché di lato ci sono almeno 44 gradi (tetto 88) */
  const base=TELE.fov+TELE.corsa*Math.min(1,v/55), lati=2*Math.atan(Math.tan(22/57.3)/Math.max(.2,stato.W/stato.H))*57.3, largo=Math.max(base,Math.min(88,lati));
  if(stato.view==='cofano'){
    /* gli assi dell'auto passano da un filtro di 4 centesimi (via il ronzio delle sospensioni) e si mescolano con l'orizzonte fermo secondo «scossa». Capovolta: si segue l'auto davvero */
    const s=u[2]<0.5?1:TELE.scossa, q=verso(0.04), piana=Math.hypot(f[0],f[1])||1, F=[f[0],f[1],f[2]*s], U=[u[0]*s,u[1]*s,1+(u[2]-1)*s]; if(piana<0.2) F[2]=f[2];
    for(let i=0;i<3;i++){ m.f[i]+=((i<2?f[i]:F[i])-m.f[i])*q; m.u[i]+=(U[i]-m.u[i])*q; }
    const a=cofano.a, su=cofano.su-altBar(), p=[x+f[0]*a+u[0]*su,y+f[1]*a+u[1]*su,z+f[2]*a+u[2]*su];
    /* la direzione orizzontale non si filtra: un ritardo nello sterzo dal cofano dà la nausea */
    return {p,l:[p[0]+f[0]*25,p[1]+f[1]*25,p[2]+m.f[2]*25-2.6],fov:largo,up:m.u}; }
  /* DA DIETRO */
  const avanti=car.vx*Math.cos(h)+car.vy*Math.sin(h), beta=v>1?giro(Math.atan2(car.vy,car.vx)-h):0;
  const peso=Math.max(0,Math.min(1,(v-4)/8))*(avanti>0?1:0), mira=h+TELE.traverso*peso*Math.max(-0.7,Math.min(0.7,beta));
  m.d+=giro(mira-m.d)*verso(TELE.molla); m.z+=(z-m.z)*verso(0.08);
  const c=Math.cos(m.d), s=Math.sin(m.d), px=x-c*TELE.dist, py=y-s*TELE.dist;
  return {p:[px,py,Math.max(m.z+TELE.alt-altBar(),Hm(px,py)+0.7)],l:[x+c*7,y+s*7,m.z+0.35],fov:largo,up:[0,0,1]};
}
