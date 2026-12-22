import { stato, $ } from './stato.js';
import { P } from './parametri.js';
import { car, aidT } from './fisica.js';
import { AE } from './audio.js';
import { marciaPer } from './motore.js';
import { VPROF, linea } from './assistenza.js';

/* =====================================================================
   CONTAGIRI: marcia in cui sei (grande), giri (arco) e, accanto, la marcia consigliata per la prossima curva
   La marcia consigliata segue lo stesso calcolo della linea per terra (aggiornaLinea in assistenza.js):
   compare quando si avvicina una staccata, passa da verde a giallo a rosso e lampeggia sempre più in fretta
   man mano che arrivi al punto in cui devi frenare. Quando sei alla velocità giusta per la curva resta verde fissa.
   ===================================================================== */
const fermo=matchMedia('(prefers-reduced-motion:reduce)');   // chi ha chiesto al sistema meno animazioni vede solo il colore
let fase=0, scritto='';
/* spie degli aiuti: [elemento, quale intervento, quale livello nel pannello]. Lampeggiano mentre l'aiuto lavora, tutte allo stesso ritmo; barrate se l'aiuto è spento */
const SPIE=[['absL','abs','abs'],['espL','esc','esc'],['traL','tc','tc']], fasi=[0,0,0];
export function aggiornaContagiri(dt){
  const el=$('giri'); if(el.classList.contains('off')) return;
  const FONDO=P.rpmMax/0.9, r=Math.min(FONDO,stato.rpm), rosso=r>P.rpmMax*0.945;   // la scala segue il motore: il limitatore sta sempre al 90% dell'arco
  $('giriV').style.strokeDashoffset=(100-100*r/FONDO).toFixed(1);
  /* bianco o rosso e basta: il giallo qui accanto vuol già dire "preparati a frenare" */
  $('giriV').style.stroke=rosso?'#ff5a3c':'#eceae4';
  el.classList.toggle('lim',!!AE.lim);                // al limitatore si accende tutto il quadrante
  const m=stato.gear<0?'R':String(stato.gear), n=String(Math.round(stato.rpm/100)*100);
  if(m+n!==scritto){ $('giriM').textContent=m; $('giriN').textContent=n; scritto=m+n; }

  const k=String(Math.round(Math.hypot(car.vx,car.vy)*3.6)); if($('giriK').textContent!==k) $('giriK').textContent=k;
  SPIE.forEach(([id,quando,livello],i)=>{ const lavora=stato.simT-aidT[quando]<0.1; fasi[i]=lavora?(fasi[i]+dt*P.absHz)%1:0;      // la fase riparte da zero: la spia si accende subito
    $(id).classList.toggle('on',lavora&&(fermo.matches||fasi[i]<0.5)); $(id).classList.toggle('senza',!P[livello]); });

  const c=$('giriC'), attiva=linea.mira>=0&&$('showM').checked&&stato.mode==='pista';
  c.classList.toggle('attiva',attiva);
  if(!attiva){ fase=0; $('giriCm').textContent='–'; c.style.removeProperty('--c'); c.classList.remove('pieno'); return; }
  const u=linea.ok?0:linea.urg;                       // 0 = c'è tempo, 1 = frena adesso
  $('giriCm').textContent=marciaPer(VPROF[linea.mira]);
  c.style.setProperty('--c',`hsl(${Math.round(u<0.5?135-174*u:48-88*(u-0.5))} ${Math.round(68+27*u)}% ${Math.round(65-9*u)}%)`);   // verde → giallo → rosso
  /* lampeggio: 1,2 volte al secondo quando compare, 3 quando devi frenare, 6 a centro curva. Sommo la fase invece di usare l'orologio, così accelerando non fa salti */
  fase=(fase+dt*(1.2+1.8*u+3*linea.arrivo))%1;
  c.classList.toggle('pieno',linea.ok||fermo.matches||fase<0.55);
}
