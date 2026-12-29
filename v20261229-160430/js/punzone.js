/* =====================================================================
   PUNZONE: le lettere dell'etichettatrice a rilievo (27 dicembre 2026). Disegno nostro.
   Il punzone spinge la plastica da sotto e lei, dove si tira, sbianca: un filo bianco netto sulla cima della lettera e, ai fianchi, un'ombra
   grigia spezzata, più carica da un lato e un po' sbavata sotto. Ogni battuta viene diversa. Aspetto chiesto da Lorenzo con una foto di riferimento.
   Tratti su una griglia alta 28 (y in giù, da 0 a 28); L = larghezza della lettera.
   ===================================================================== */
const T={
  A:[20,'M0 28L10 0L20 28M4 19H16'], B:[18,'M0 0H12Q17 0 17 6.5Q17 13 12 13H0M12 13Q18 13 18 20.5Q18 28 12 28H0V0'], C:[18,'M18 6Q18 0 12 0H6Q0 0 0 6V22Q0 28 6 28H12Q18 28 18 22'], D:[18,'M0 0H10Q18 0 18 8V20Q18 28 10 28H0Z'],
  E:[16,'M16 0H0V28H16M0 13.5H13'], F:[16,'M16 0H0V28M0 13.5H13'], G:[18,'M18 6Q18 0 12 0H6Q0 0 0 6V22Q0 28 6 28H12Q18 28 18 22V15H10'], H:[18,'M0 0V28M18 0V28M0 14H18'], I:[0,'M0 0V28'], J:[15,'M15 0V21Q15 28 8 28H7Q0 28 0 21V19'],
  K:[17,'M0 0V28M17 0L0 17M6 11L17 28'], L:[15,'M0 0V28H15'], M:[22,'M0 28V0L11 18L22 0V28'], N:[18,'M0 28V0L18 28V0'], O:[18,'M6 0H12Q18 0 18 6V22Q18 28 12 28H6Q0 28 0 22V6Q0 0 6 0Z'], P:[17,'M0 28V0H11Q17 0 17 7.5Q17 15 11 15H0'],
  Q:[18,'M6 0H12Q18 0 18 6V22Q18 28 12 28H6Q0 28 0 22V6Q0 0 6 0ZM11 20L19 29'], R:[18,'M0 28V0H12Q17 0 17 7Q17 14 12 14H0M10 14L18 28'], S:[18,'M18 6Q18 0 12 0H6Q0 0 0 7Q0 13.5 6 13.5H12Q18 13.5 18 20.5Q18 28 12 28H6Q0 28 0 22'], T:[18,'M0 0H18M9 0V28'],
  U:[18,'M0 0V21Q0 28 7 28H11Q18 28 18 21V0'], V:[20,'M0 0L10 28L20 0'], W:[26,'M0 0L6.5 28L13 7L19.5 28L26 0'], X:[18,'M0 0L18 28M18 0L0 28'], Y:[18,'M0 0L9 14L18 0M9 14V28'], Z:[17,'M0 0H17L0 28H17'],
  0:[17,'M6 0H11Q17 0 17 6V22Q17 28 11 28H6Q0 28 0 22V6Q0 0 6 0Z'], 1:[6,'M0 6L6 0V28'], 2:[17,'M0 6Q0 0 6 0H11Q17 0 17 7Q17 12 12 16L0 28H17'], 3:[17,'M0 0H17L8 11Q17 11 17 19.5Q17 28 9 28H6Q0 28 0 22'], 4:[18,'M13 28V0L0 19H18'],
  5:[17,'M16 0H1V12H10Q17 12 17 20Q17 28 10 28H6Q0 28 0 22'], 6:[17,'M15 0Q0 3 0 18V21Q0 28 7 28H10Q17 28 17 20.5Q17 13 10 13H7Q0 13 0 20'], 7:[17,'M0 0H17L6 28'], 8:[17,'M6 13H11Q16 13 16 6.5Q16 0 11 0H6Q1 0 1 6.5Q1 13 6 13Q0 13 0 20.5Q0 28 6 28H11Q17 28 17 20.5Q17 13 11 13'], 9:[17,'M2 28Q17 25 17 10V7Q17 0 10 0H7Q0 0 0 7.5Q0 15 7 15H10Q17 15 17 8'],
  '-':[12,'M0 14H12'], '.':[0,'M0 27V28'], "'":[0,'M0 0V6'], '?':[16,'M0 6Q0 0 6 0H10Q16 0 16 7Q16 12 8 15V20M8 27V28'], '!':[0,'M0 0V19M0 27V28'],
  '(':[6,'M6 -2Q0 5 0 14Q0 23 6 30'], ')':[6,'M0 -2Q6 5 6 14Q6 23 0 30'], '%':[22,'M19 0L3 28M4 1H5Q9 1 9 5.5Q9 10 5 10H4Q0 10 0 5.5Q0 1 4 1ZM17 18H18Q22 18 22 22.5Q22 27 18 27H17Q13 27 13 22.5Q13 18 17 18Z'], '&':[19,'M19 28L4 9Q2 0 8 0Q14 0 13 7Q12 11 4 15Q0 18 0 22Q0 28 7 28Q15 28 18 17'],
  ',':[3,'M3 26L0 32'], ':':[0,'M0 9V10M0 23V24'], ';':[3,'M3 9V10M3 23L0 30'], '/':[13,'M13 0L0 28'], '+':[14,'M7 7V21M0 14H14'], '=':[13,'M0 10H13M0 18H13'], '"':[7,'M0 0V6M7 0V6'], '*':[12,'M6 2V14M0 5L12 11M12 5L0 11'], '#':[18,'M6 2L3 26M15 2L12 26M0 9H18M0 19H18'],
  '_':[16,'M0 29H16'], '€':[18,'M18 4Q15 0 11 0Q4 0 4 9V19Q4 28 11 28Q15 28 18 24M0 11H13M0 17H12'], '°':[7,'M3.5 0Q7 0 7 3.5Q7 7 3.5 7Q0 7 0 3.5Q0 0 3.5 0Z'], '@':[22,'M15 18Q8 22 8 14Q8 7 15 10V18Q22 20 22 12Q22 1 11 1Q0 1 0 14Q0 27 12 27H17'] };
/* accenti: battuti sopra la maiuscola. Coordinate dal centro della lettera */
const SEGNI={'\u0300':'M-4 -10L2 -5.5','\u0301':'M4 -10L-2 -5.5','\u0302':'M-5 -5.5L0 -10L5 -5.5','\u0303':'M-6 -6Q-3 -10 0 -7.5Q3 -5 6 -9','\u0308':'M-4 -8V-7.5M4 -8V-7.5'};
const SPAZIO=11, ARIA=15, STRETTA=.86;                                         // griglia: larghezza dello spazio, vuoto fra due battute
const pronti={}, tratto=(l,g)=>pronti[l]||(pronti[l]=new Path2D(g));
/* ogni voce: [segno, larghezza, accenti]. Ciò che il punzone non ha (le faccine) si stampa piatto col carattere del dispositivo */
const lettere=t=>{ const L=[]; for(const s of t.replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/\u2026/g,'...').replace(/[\u2013\u2014]/g,'-').toUpperCase().normalize('NFD')){ if(/[\u0300-\u036f\u200d\ufe0f]/.test(s)){ if(SEGNI[s]&&L.length) L[L.length-1][2].push(s); } else L.push([s,s===' '?SPAZIO-ARIA:T[s]?T[s][0]:26,[]]); } return L; };
export const lungo=t=>lettere(t).reduce((s,l)=>s+l[1]+ARIA,-ARIA)*STRETTA;
/* batte la scritta con l'angolo in alto a sinistra in (x,y); u = quanto vale un passo della griglia; caso(n) → 0..1, sempre uguale per lo stesso n */
export function batti(c,t,x,y,u,caso,k){ c.save(); c.translate(x,y); c.scale(u*STRETTA,u); c.lineCap=c.lineJoin='round';
  for(const [l,L,segni] of lettere(t)){ if(l===' '){ c.translate(L+ARIA,0); continue; } k+=7; if(!T[l]){ c.save(); c.fillStyle='#fffefa'; c.font='28px sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(l,L/2,15); c.restore(); c.translate(L+ARIA,0); continue; }
    let p=tratto(l,T[l][1]); if(segni.length){ const q=new Path2D(p); for(const s of segni) q.addPath(tratto(s,SEGNI[s]),new DOMMatrix([1,0,0,1,L/2,0])); p=q; } const r=n=>caso(k+n)-.5; c.save(); c.translate(0,r(1)*1.8);
    /* sbavatura sotto i tratti */ c.save(); c.translate(0,2.6); c.strokeStyle='rgba(255,255,255,.3)'; c.lineWidth=4.5; c.stroke(p); c.restore();
    /* i fianchi: grigi e spezzati, dove la plastica ha ceduto meno */ c.setLineDash([17+r(4)*12,2.5+r(5)*3,26+r(6)*14,1.5,9+r(8)*6,3]); c.lineDashOffset=r(9)*60; c.strokeStyle='#c4c4c2'; c.lineWidth=8.4; c.lineCap='butt'; c.stroke(p); c.setLineDash([]); c.lineCap='round';
    c.strokeStyle='#19191b'; c.lineWidth=5.9; c.stroke(p);
    /* la cima bianca, mai perfettamente in mezzo: da un lato tocca il fianco e lì la lettera è più piena */ c.translate(-.5+r(2)*1.3,-.4+r(3)*1.3); c.strokeStyle='#fffefa'; c.lineWidth=3.5; c.stroke(p);
    c.restore(); c.translate(L+ARIA,0); }
  c.restore(); }
/* la striscia di plastica, larga w e alta 44, centrata nell'origine. Tagliata a mano, quindi mai dritta del tutto; «linguetta» = colore del capo sinistro, col buco */
export function striscia(c,w,caso,k,linguetta){ const x=-w/2, NERA='#0b0b0c'; c.beginPath(); c.moveTo(x,-22); c.lineTo(-x+(caso(k+1)-.5)*5,-22); c.lineTo(-x+(caso(k+2)-.5)*5,22); c.lineTo(x,22); c.closePath(); c.fillStyle=NERA; c.fill(); c.save(); c.shadowColor='transparent'; c.clip();
  if(linguetta){ c.fillStyle=linguetta; c.fillRect(x,-22,32,44); c.fillStyle=NERA; c.beginPath(); c.arc(x+16,0,6,0,7); c.fill(); }
  /* il riflesso della plastica, in alto */ const g=c.createLinearGradient(0,-22,0,22); g.addColorStop(0,'rgba(255,255,255,.22)'); g.addColorStop(.16,'rgba(255,255,255,.05)'); g.addColorStop(.8,'rgba(255,255,255,0)'); g.addColorStop(1,'rgba(0,0,0,.45)'); c.fillStyle=g; c.fillRect(x-3,-22,w+6,44); c.restore(); }
/* una frase appiccicata su una foto: (cx,cy) = centro della striscia più bassa, alta = altezza della striscia, max = larghezza massima. Oltre 18 lettere si va su due strisce, divise dove vengono più pari, meglio se dopo un segno e mai dopo una parolina sola */
export function appiccica(c,testo,cx,cy,alta,max){ const P=testo.split(/\s+/), caso=n=>{ const v=Math.sin(n*127.1+31.7)*43758.5; return v-Math.floor(v); }; let R=[P.join(' ')], k=[...testo].reduce((s,l)=>s*3+l.codePointAt(0),7)%997;
  if(R[0].length>18&&P.length>1){ let m=1/0; for(let i=1;i<P.length;i++){ const q=[P.slice(0,i).join(' '),P.slice(i).join(' ')], l=Math.max(...q.map(lungo))*(/[?!.,;:]$/.test(P[i-1])?.75:P[i-1].length<3?1.3:1); if(l<m){ m=l; R=q; } } }
  const u=.86, W=R.map(r=>lungo(r)*u+44), s=Math.min(alta/44,max/Math.max(...W)), gioco=(max-Math.max(...W)*s)/2;
  R.forEach((r,i)=>{ k+=50; c.save(); c.translate(cx+(R.length>1?(i?1:-1)*Math.min(gioco,s*14):0),cy-(R.length-1-i)*46*s); c.rotate((caso(k)-.5)*.03); c.scale(s,s);
    /* l'ombra: è appiccicata sopra, non stampata */ c.save(); c.shadowColor='rgba(0,0,0,.5)'; c.shadowBlur=5*s; c.shadowOffsetY=2.5*s; striscia(c,W[i],caso,k); c.restore(); batti(c,r,-W[i]/2+22,-12.5*u,u,caso,k); c.restore(); }); }
