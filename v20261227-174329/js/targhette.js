import { stato, ganci } from './stato.js';
import { caratteri } from './cruscotto.js';
import { vernice } from './vernice.js';
import { tratti, curva } from './stampatello.js';
import { batti, lungo, striscia } from './punzone.js';

/* =====================================================================
   TARGHETTE COI NOMI sopra le auto degli avversari (Lorenzo, 27 dicembre 2026: «Lasciamo la possibilità di scelta tra A, B e C»).
   Nastro: carta gommata e pennarello, ognuna storta a modo suo. Smalto: Vernice sul colore dell'auto. Etichetta: plastica a rilievo, da etichettatrice. Di serie il Nastro, scelta di Lorenzo.
   Solo aspetto, e non dipendono dal cruscotto scelto. Le usano il 3D (vista3d.js) e il 2D (vista2d.js).
   ===================================================================== */
export const TARGHETTE={nastro:'Nastro',smalto:'Smalto',etichetta:'Etichetta'};
const caso=n=>{ const v=Math.sin(n*127.1+31.7)*43758.5; return v-Math.floor(v); }, seme=t=>[...t].reduce((s,c)=>s*3+c.charCodeAt(0),7)%997;
/* sul colore dell'auto la scritta è scura o chiara, secondo quale si stacca di più */
const prova=document.createElement('canvas').getContext('2d');
function inchiostro(col){ prova.fillStyle='#888'; prova.fillStyle=col; const h=prova.fillStyle, [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255); return .3*r+.59*g+.11*b>.55?'#1d1712':'#fffaf0'; }
const DISEGNA={
  nastro(c,A){ const k=seme(A.nome), {out,w:l}=tratti(A.nome,k), u=.39, w=l*u+56, x=-w/2; c.rotate((caso(k)-.5)*.07);
    /* i due capi strappati a zigzag */ c.beginPath(); c.moveTo(x,-22); c.lineTo(-x,-22); for(let i=0;i<=8;i++) c.lineTo(-x-(i%2?5:0)-caso(k+i)*2,-22+i*5.5); for(let i=0;i<=8;i++) c.lineTo(x+(i%2?5:0)+caso(k+i+9)*2,22-i*5.5); c.closePath();
    c.fillStyle='#f1e3b6'; c.fill(); c.save(); c.clip(); c.fillStyle=A.col; c.fillRect(x,-23,25,46); c.fillStyle='rgba(40,24,8,.6)'; c.fillRect(x+25,-23,1.6,46); c.restore(); c.strokeStyle='rgba(40,24,8,.9)'; c.lineWidth=2.4; c.lineJoin='round'; c.stroke();
    c.lineCap='round'; c.strokeStyle='#17120d'; c.lineWidth=5; for(const t of out){ c.beginPath(); curva(t).forEach((p,i)=>c[i?'lineTo':'moveTo'](x+35+p.x*u,17-p.y*u)); c.stroke(); } return w; },
  smalto(c,A){ const t=A.nome.toUpperCase(), i=inchiostro(A.col); c.font=vernice(40); const w=c.measureText(t).width+36; c.beginPath(); c.roundRect(-w/2+1,-23,w-2,46,8); c.fillStyle=A.col; c.fill(); c.lineWidth=2; c.strokeStyle='rgba(20,12,8,.85)'; c.stroke();
    /* il filetto, come sulle carrozzerie */ c.beginPath(); c.roundRect(-w/2+5,-19,w-10,38,5); c.strokeStyle=i; c.lineWidth=1.8; c.stroke(); c.fillStyle=i; c.fillText(t,-w/2+18,2); return w; },
  /* nastro di plastica nera e lettere a sbalzo (punzone.js), con la linguetta del colore dell'auto */
  etichetta(c,A){ const k=seme(A.nome), u=.86, w=lungo(A.nome)*u+62; c.rotate((caso(k)-.5)*.035); striscia(c,w,caso,k,A.col); batti(c,A.nome,-w/2+46,-14*u,u,caso,k); return w; } };
/* ogni targhetta si dipinge una volta sola, al doppio della misura, e poi si copia: il 2D la mette giù a ogni fotogramma. Tela 256×64, scritta da 40 */
const fatte=new Map();
export function targhetta(A){ const k=stato.targhette+'|'+A.nome+'|'+A.col; let q=fatte.get(k); if(q) return q;
  const c=document.createElement('canvas'); c.width=512; c.height=128; const x=c.getContext('2d'); let w=0;
  for(let s=1;;s*=Math.min(.95,248/w)){ x.setTransform(1,0,0,1,0,0); x.clearRect(0,0,512,128); x.setTransform(2*s,0,0,2*s,256,64); x.textAlign='left'; x.textBaseline='middle'; x.save(); w=DISEGNA[stato.targhette](x,A)*s; x.restore(); if(w<=250) break; }      // un nome troppo lungo si rimpicciolisce
  q={tela:c,w}; if(caratteri.si) fatte.set(k,q); return q; }
export function scegliTarghette(k){ if(!Object.hasOwn(TARGHETTE,k)) k='nastro'; stato.targhette=k; document.querySelectorAll('#nomiS button').forEach(b=>b.classList.toggle('on',b.dataset.n===k)); ganci.targhette(); }
