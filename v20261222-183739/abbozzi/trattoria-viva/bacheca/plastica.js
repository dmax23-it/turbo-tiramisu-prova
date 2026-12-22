/* LE LETTERE DI PLASTICA. Ogni lettera è un pezzetto dipinto una volta sola in un'immagine (ombra, fianco, luce in alto a sinistra) e riusato:
   niente filtri SVG, che costano a ogni fotogramma, e niente ctx.filter, che Safari non ha. Il disordine è fisso: stessa scritta, stesse storture. */
import { GLIFI } from './glifi.js';
const CAP=700, COL={b:['#f6f0de','#ddd3ba','#857d6a'],r:['#ec5a3a','#c93a22','#6a1a0c'],a:['#ffc04a','#e08f17','#7a4a08'],v:['#2f9a5b','#176638','#082414']}, pezzi=new Map(), forme={};
const caso=n=>{ const x=Math.sin(n*127.1+311.7)*43758.5453; return (x-Math.floor(x))*2-1; };
const tela=(w,h)=>{ const c=document.createElement('canvas'); c.width=Math.max(1,Math.ceil(w)); c.height=Math.max(1,Math.ceil(h)); return c; };
function pezzo(ch,col,cap,chiara){ const id=ch+col+cap.toFixed(1)+(chiara?'c':''); if(pezzi.has(id)) return pezzi.get(id); if(pezzi.size>900) pezzi.clear();
  const k=cap/CAP, m=cap*.2, w=GLIFI[ch].a*k+m*2, h=cap*1.75, base=cap*1.45, P=forme[ch]??=new Path2D(GLIFI[ch].d);
  const piena=(x,c,dx=0,dy=0)=>{ x.save(); x.translate(m+dx,base+dy); x.scale(k,-k); x.fillStyle=c; x.fill(P); x.restore(); };
  /* bordo: la forma meno sé stessa spostata, a tre larghezze: più è vicino allo spigolo più è forte */
  const bordo=(c,v)=>{ const o=tela(w,h), x=o.getContext('2d'); for(const e of [.022,.042,.065]){ const t=tela(w,h), y=t.getContext('2d'); piena(y,c); y.globalCompositeOperation='destination-out'; piena(y,'#000',v*e*cap,v*e*cap*1.2); x.globalAlpha=.36; x.drawImage(t,0,0); } return o; };
  const f=tela(w,h), x=f.getContext('2d'), g=x.createLinearGradient(0,0,0,CAP), [chiaro,scuro,fianco]=COL[col]; g.addColorStop(0,scuro); g.addColorStop(1,chiaro);
  x.shadowColor=chiara?'rgba(90,40,0,.4)':'rgba(0,0,0,.9)'; x.shadowBlur=cap*.09; x.shadowOffsetX=cap*.04; x.shadowOffsetY=cap*.07; piena(x,fianco,cap*.02,cap*.035); x.shadowColor='transparent'; piena(x,g); x.drawImage(bordo('#fff',1),0,0); x.globalAlpha=chiara?.45:1; x.drawImage(bordo(fianco,-1),0,0);
  const r={f,m,base}; pezzi.set(id,r); return r; }
/* «col» colora lettera per lettera: . = colore di base; storta = indice della lettera infilata male */
export function scrivi(el,testo,o={}){ testo=String(testo??(el.querySelector('canvas')?el.dataset.testo:el.textContent)).trim(); el.dataset.testo=testo; const st=getComputedStyle(el), dpr=Math.min(3,(devicePixelRatio||1)*(o.scala||1)); let cap=parseFloat(st.getPropertyValue('--cap'))||20;
  const T=[...testo.toUpperCase()].map(c=>GLIFI[c]?c:' '), seme=T.reduce((s,c,i)=>s+c.codePointAt(0)*(i+3),0)%997, base=o.base||el.dataset.base||'b', col=o.col||el.dataset.col||'', storta=+(o.storta??el.dataset.storta??-1), tr=(.05+.03*caso(seme))*CAP;
  let x=0; const L=T.map((c,i)=>{ const q={c,x}; x+=(c===' '?300:GLIFI[c].a)+tr+caso(seme+i*3.3+.25)*.035*CAP; return q; }); const max=parseFloat(st.getPropertyValue('--max'))||o.max||0; if(max&&x*cap/CAP>max) cap=max*CAP/x;
  const k=cap/CAP, w=x*k+cap*.3, h=cap*1.75, c=tela(w*dpr,h*dpr), g=c.getContext('2d'), pend=caso(seme+8)*.007; c.style.cssText=`display:block;width:${w}px;height:${h}px;margin:${-cap*.42}px ${-cap*.15}px ${-cap*.27}px`; c.setAttribute('aria-hidden','true');
  L.forEach((q,i)=>{ if(q.c===' ') return; const p=pezzo(q.c,(col[i]&&col[i]!=='.')?col[i]:base,cap*dpr*(caso(seme+i+.7)>.6?1.09:1),o.chiara), wl=GLIFI[q.c].a*k*dpr, y0=cap*1.38*dpr+q.x*k*dpr*pend+caso(seme+i+.5)*cap*dpr*.075; g.save(); g.translate(cap*.12*dpr+q.x*k*dpr+wl/2,y0-cap*dpr/2); g.rotate((caso(seme+i*1.7)*5.4+(i===storta?8:0))*Math.PI/180); g.drawImage(p.f,-wl/2-p.m,cap*dpr/2-p.base); g.restore(); });
  const s=document.createElement('span'); s.className='muto'; s.textContent=testo; el.replaceChildren(s,c); }
export const scriviTutto=(dove,o)=>{ for(const e of dove.querySelectorAll('[data-p]')) scrivi(e,undefined,o); };
