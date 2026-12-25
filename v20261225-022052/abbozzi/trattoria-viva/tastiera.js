/* I TASTI DELLA CASSA (Lorenzo, 25 dicembre 2026: «realistici, con numeri e scritte», più qualche tasto bislacco; almeno tre su quattro devono essere veri).
   Le famiglie sono quelle dei registratori italiani di una volta: numeri scuri, reparti bordeaux, funzioni color crema, C rosso, TOTALE verde.
   I tasti bislacchi hanno l'etichetta di carta infilata a mano, come si faceva coi reparti fuori catalogo.
   Una riga = una fila. Tasto: [scritta, famiglia, colonne]. A capo con | */
const n=c=>[c,'n'], r=(c,l)=>[c,'r',l], f=(c,l)=>[c,'f',l], b=c=>[c,'b'];
export const TASTIERE={
 mac:[[['C','c'],f('STORNO'),f('RESO'),f('SCONTO|%'),f('ANNULLA|RIGA'),['CARTA|↑','a'],['APRE|CASSETTO','a']],
  [n('7'),n('8'),n('9'),f('×'),r('REP 1|PRIMI'),r('REP 2|SECONDI'),b('MOSCA|NEL|PIATTO')],
  [n('4'),n('5'),n('6'),f('PREZZO'),r('REP 3|CONTORNI'),r('REP 4|DOLCI'),b('CLIENTE|SIMPATICO')],
  [n('1'),n('2'),n('3'),f('PLU'),r('REP 5|VINO'),r('REP 6|CAFFÈ'),b('CONTO|SALATO')],
  [n('0'),n('00'),n(','),f('COPERTO'),f('FATTURA'),b('SCONTO|SUOCERA'),b('PAGA|LUI')],
  [f('TAVOLO'),b('OFFRE|LA CASA'),b('HA FATTO|SCARPETTA'),f('SUB|TOTALE'),f('CARTE'),['TOTALE|CONTANTI','t',2]]],
 stretta:[[n('7'),n('8'),n('9'),f('STORNO'),r('PRIMI'),f('SCONTO|%'),b('MOSCA NEL|PIATTO')],
  [n('4'),n('5'),n('6'),f('RESO'),r('SECONDI'),f('COPERTO'),b('CLIENTE|SIMPATICO')],
  [n('1'),n('2'),n('3'),f('×'),r('DOLCI'),f('CARTE'),b('CONTO|SALATO')],
  [n('0'),n('00'),['C','c'],['CASSETTO','a'],r('CAFFÈ'),b('PAGA|LUI'),['TOTALE','t']]]};
const FAM={n:[0x4b5160,'#fffdf6'],r:[0x93344c,'#fff3ec'],f:[0xeee6d2,'#2a2320'],a:[0xe59a4a,'#2a1a10'],c:[0xc9352b,'#fff6ee'],t:[0x3f8f6b,'#fffdf6'],b:[0xe6dcc6,'#2b221c']};
const CAR='"Avenir Next Condensed","Arial Narrow","Roboto Condensed",sans-serif';
/* q = riquadro in cui stanno i tasti, z = piano della plastica dietro. Tre ordini di disegno: due misure di tasto e un foglio trasparente con tutte le scritte */
export const tinta=f=>FAM[f];
export function tastiera(K,q,z,quale,ppu){ const {T,M,root}=K, R=TASTIERE[quale], nx=7, ny=R.length, dx=q.w/nx, dy=q.h/ny, g=Math.min(dx,dy)*.13, zt=z+.2, L=[]; let s=5; const caso=()=>(s=s*16807%2147483647)/2147483647-.5;
  R.forEach((fila,j)=>{ let i=0; for(const [t,fam,l=1] of fila){ L.push({t,fam,l,x:q.l+dx*(i+l/2),y:q.t-dy*(j+.5),w:dx*l-g,h:dy-g}); i+=l; } });
  const mat=M(0xffffff,{flatShading:false,roughness:.5}), o=new T.Object3D();
  for(const l of new Set(L.map(e=>e.l))){ const S=L.filter(e=>e.l===l), m=K.tondo(S[0].w,S[0].h,.22,Math.min(.07,S[0].h*.16),mat,0,0,0), im=new T.InstancedMesh(m.geometry,mat,S.length); root.remove(m); S.forEach((e,i)=>{ o.position.set(e.x,e.y,zt); o.updateMatrix(); im.setMatrixAt(i,o.matrix); e.im=im; e.i=i; im.setColorAt(i,new T.Color(FAM[e.fam][0]).offsetHSL(0,0,caso()*.035)); }); im.castShadow=im.receiveShadow=true; root.add(im); }
  const p=K.quadro(q.w,q.h,Math.min(ppu,2048/q.w),(c,W)=>{ const u=W/q.w; c.textAlign='center'; c.textBaseline='middle';
    /* i reparti sono stampati tutti con lo stesso carattere: comanda la scritta più lunga */ const REP=L.filter(e=>e.fam==='r').map(e=>{ const T2=e.t.split('|'), px=e.h*u*.84*(T2.length>1?.35:.38); c.font=`700 ${px}px ${CAR}`; return px*Math.min(1,e.w*u*.82/Math.max(...T2.map(t=>c.measureText(t).width))); }), rep=Math.min(...REP);
    for(const e of L){ const x=(e.x-q.l)*u, y=(q.t-e.y)*u, w=e.w*u*.86, h=e.h*u*.84, righe=e.t.split('|'), solo=e.t.length<3; c.save(); c.translate(x,y);
      if(e.fam==='b'){ c.rotate(caso()*.07); c.fillStyle='#fff1b0'; c.fillRect(-w/2,-h/2,w,h); c.fillStyle='rgba(120,80,20,.16)'; c.fillRect(-w/2,h/2-h*.08,w,h*.08); c.fillRect(w/2-w*.03,-h/2,w*.03,h); }
      let px=solo?h*.74:h*(righe.length>2?.29:righe.length>1?.35:.38); const imp=()=>c.font=`${solo?600:700} ${px}px ${CAR}`; imp(); const largo=Math.max(...righe.map(r=>c.measureText(r).width)), mx=w*.95; if(e.fam==='r'||largo>mx){ px=e.fam==='r'?rep:px*mx/largo; imp(); }
      c.fillStyle=FAM[e.fam][1]; righe.forEach((r,i)=>c.fillText(r,0,(i-(righe.length-1)/2)*px*1.03+px*.05)); c.restore();
      /* ditate: i tasti più premuti sono più sporchi */ if(caso()>.12){ const a=c.createRadialGradient(x+caso()*w*.5,y+h*.3,0,x,y+h*.3,h*.5); a.addColorStop(0,'rgba(70,45,25,.20)'); a.addColorStop(1,'rgba(70,45,25,0)'); c.fillStyle=a; c.fillRect(x-w/2,y-h/2,w,h); } } },q.x,q.y,zt+.006,{lit:true,m:{transparent:true,depthWrite:false,roughness:.6}}); p.castShadow=false;
  /* per premerli: quale tasto c'è in un punto del riquadro (u, v da 0 a 1), e quanto farlo scendere. La scritta sta su un foglio solo per tutti: scende il tasto e una velina scura lo segue */
  const vel=K.box(1,1,.01,new T.MeshBasicMaterial({color:0x1a0f08,transparent:true,opacity:0,depthWrite:false}),0,0,zt+.012); vel.castShadow=vel.receiveShadow=false; vel.visible=false;
  return { L, trova:(u,v)=>{ const x=q.l+u*q.w, y=q.t-v*q.h; return L.find(e=>Math.abs(x-e.x)<=(e.w+g)/2&&Math.abs(y-e.y)<=(e.h+g)/2); }, giu(e,t){ o.position.set(e.x,e.y,zt-.09*t); o.updateMatrix(); e.im.setMatrixAt(e.i,o.matrix); e.im.instanceMatrix.needsUpdate=true; vel.visible=t>0; vel.position.set(e.x,e.y,zt+.012); vel.scale.set(e.w,e.h,1); vel.material.opacity=.30*t; } }; }
