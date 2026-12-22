import { stato, $ } from './stato.js';
import { RIQUADRI, POSTI, forma, posto } from './riquadri.js';
import { layoutView } from './vista2d.js';
import { saveLast } from './salvataggi.js';
import { pausa } from './schermo.js';

/* =====================================================================
   SPOSTA I RIQUADRI: dal menu ☰. Il gioco va in pausa, sopra ogni riquadro compare una maniglia da trascinare; − e + lo rimpiccioliscono o ingrandiscono.
   Fuori da qui i riquadri non si muovono mai: guidando, un dito finito male non deve portarsi via il tachimetro.
   ===================================================================== */
const stage=$('stage'), box=document.createElement('div'); box.id='spostaV'; box.hidden=true; stage.append(box);
box.innerHTML=`<div id="spB"><b>Trascina i riquadri</b><span id="spN"></span><button type="button" data-z="-0.1" aria-label="Più piccolo">−</button><button type="button" data-z="0.1" aria-label="Più grande">+</button><button type="button" id="spS">Di serie</button><button type="button" id="spF">Fatto</button></div>`;
let scelto='giri', eraPausa=false; const mani={};
const riquadro=id=>{ const s=stage.getBoundingClientRect(), r=$(id).getBoundingClientRect(); return {l:r.left-s.left,t:r.top-s.top,w:r.width,h:r.height}; };
/* la prima volta che lo tocchi, il riquadro prende la posizione che ha già */
function prendi(id){ if(!posto(id)){ const r=riquadro(id); POSTI[forma()][id]={x:Math.min(1,Math.max(0,r.l/Math.max(1,stato.W-r.w))),y:Math.min(1,Math.max(0,r.t/Math.max(1,stato.H-r.h))),s:1}; } return posto(id); }
function disegna(){ layoutView(); $('spN').textContent=RIQUADRI[scelto]+' · '+Math.round((posto(scelto)?posto(scelto).s:1)*100)+' %';
  for(const id in RIQUADRI){ const r=riquadro(id), m=mani[id], c=r.w>4&&r.h>4; m.hidden=!c; m.classList.toggle('on',id===scelto); if(c) Object.assign(m.style,{left:r.l+'px',top:r.t+'px',width:r.w+'px',height:r.h+'px'}); } }
for(const id in RIQUADRI){ const m=mani[id]=document.createElement('div'); m.className='mano'; m.dataset.id=id; m.title=RIQUADRI[id]; box.prepend(m); let da=null;
  m.addEventListener('pointerdown',e=>{ e.preventDefault(); scelto=id; const r=riquadro(id); da={x:e.clientX-r.l,y:e.clientY-r.t}; try{ m.setPointerCapture(e.pointerId); }catch(_){} disegna(); });
  m.addEventListener('pointermove',e=>{ if(!da) return; const p=prendi(id), r=riquadro(id), q=(v,max)=>max<=0?0:Math.min(1,Math.max(0,v/max));
    p.x=q(e.clientX-da.x,stato.W-r.w); p.y=q(e.clientY-da.y,stato.H-r.h); disegna(); });
  for(const f of ['pointerup','pointercancel','lostpointercapture']) m.addEventListener(f,()=>{ if(da){ da=null; saveLast(); } }); }
$('spB').addEventListener('click',e=>{ const z=e.target.dataset.z; if(!z) return; const p=prendi(scelto); p.s=Math.min(2,Math.max(.5,Math.round((p.s+ +z)*10)/10)); disegna(); saveLast(); });
$('spS').addEventListener('click',()=>{ POSTI[forma()]={}; disegna(); saveLast(); });
$('spF').addEventListener('click',()=>sposta(false));
export function sposta(si){ if(si===!box.hidden) return; if(si){ eraPausa=stato.pausa; pausa(true); } box.hidden=!si; document.body.classList.toggle('sposta',si); if(si) disegna(); else { saveLast(); if(!eraPausa) pausa(false); } }
$('spostaB').addEventListener('click',e=>{ e.currentTarget.blur(); $('riqM').hidden=true; $('riqB').classList.remove('on'); sposta(true); });
addEventListener('keydown',e=>{ if(e.code==='Escape'&&!box.hidden){ e.stopImmediatePropagation(); e.preventDefault(); sposta(false); } },true);
addEventListener('resize',()=>{ if(!box.hidden) requestAnimationFrame(disegna); });
