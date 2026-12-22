import { stato, $ } from './stato.js';

/* =====================================================================
   DOVE STANNO I RIQUADRI sulla pista. Di serie decide stile.css; quelli spostati a mano (sposta.js) hanno qui la loro posizione e grandezza.
   x e y vanno da 0 a 1: 0 = attaccato a sinistra (o in alto), 1 = a destra (o in basso). Così un riquadro messo nell'angolo ci resta anche se lo schermo cambia misura.
   Tre memorie separate: telefono in piedi, telefono steso, computer. s = ingrandimento.
   ===================================================================== */
export const RIQUADRI={giri:'Velocità e marcia',tel:'Tempi e gomme',mapBox:'Minimappa',garaH:'Classifica',barra:'Pulsanti',barra2:'Guida, garage, replay',padSx:'Sterzo',padDx:'Gas e freno'};
export const POSTI={piedi:{},steso:{},computer:{}};
const dito=matchMedia('(pointer:coarse)');
export const forma=()=>!dito.matches?'computer':stato.H>stato.W?'piedi':'steso';
export const posto=id=>POSTI[forma()][id];
/* la minimappa è disegnata sulla tela, il suo riquadro è vuoto: la misura la dà vista2d.js. Sul telefono di serie è più piccola */
export function mappa(base){ const p=posto('mapBox'), bw=base*(dito.matches?.8:1)*(p?p.s:1), bh=bw*.8, m=dito.matches?6:10;
  return {bw,bh,x0:p?p.x*(stato.W-bw):stato.W-bw-m,y0:p?p.y*(stato.H-bh):m}; }
const CAMPI=['left','top','right','bottom','transform','scale','transformOrigin','position','margin'];
export function mettiRiquadri(){
  for(const id in RIQUADRI){ if(id==='mapBox') continue; const e=$(id), p=posto(id);
    if(!p){ if(e.dataset.mosso){ delete e.dataset.mosso; for(const c of CAMPI) e.style[c]=''; } continue; }
    e.dataset.mosso='1'; Object.assign(e.style,{position:'absolute',right:'auto',bottom:'auto',margin:'0',transform:'none',transformOrigin:'0 0',scale:p.s});
    e.style.left=p.x*(stato.W-e.offsetWidth*p.s)+'px'; e.style.top=p.y*(stato.H-e.offsetHeight*p.s)+'px'; } }
/* dal file dei salvataggi: solo numeri sensati */
export function leggiPosti(u){ for(const f in POSTI) for(const id in RIQUADRI){ const p=u&&u[f]&&u[f][id]; if(p&&['x','y','s'].every(k=>Number.isFinite(p[k]))) POSTI[f][id]={x:Math.min(1,Math.max(0,p.x)),y:Math.min(1,Math.max(0,p.y)),s:Math.min(2,Math.max(.5,p.s))}; } }
