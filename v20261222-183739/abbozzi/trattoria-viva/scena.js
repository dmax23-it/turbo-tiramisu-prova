/* La trattoria sulla statale in low poly, versione viva (viene da abbozzi/trattoria/scena.js, la proposta A).
   Qui ci sono solo i muri e gli oggetti: luci, cielo, sole, insegna e pioggia stanno in viva.js. Restituisce i pezzi che cambiano con l'ora. Unità: metri; y in alto; la strada corre lungo x, davanti alla trattoria (z positivo). */
export function montaTrattoria(T,S){ const R={suoli:[],vetri:[],aperto:null,lampione:null};
  const C={notte:0x1b2338,caffe:0x3b2418,cacao:0x6b432c,savo:0xd9a566,masc:0xf3e6cc,ambra:0xffb347,neon:0xff5a3c};
  let seme=7; const caso=()=>{ seme=(seme*16807)%2147483647; return seme/2147483647; };
  const M=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:0.95,flatShading:true,...o}), luce=c=>new T.MeshBasicMaterial({color:c,toneMapped:false});
  const met=(g,m,x=0,y=0,z=0,p=S)=>{ const o=new T.Mesh(g,m); o.position.set(x,y,z); o.castShadow=o.receiveShadow=true; p.add(o); return o; };
  const box=(w,h,d,m,x,y,z,p)=>met(new T.BoxGeometry(w,h,d),m,x,y,z,p);
  const tela=(w,h,f)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; f(c.getContext('2d'),w,h); const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.anisotropy=8; return t; };
  /* terra, piazzale, strada */
  const piano=(w,d,m,x,y,z)=>{ const o=met(new T.PlaneGeometry(w,d),m,x,y,z); o.rotation.x=-Math.PI/2; o.castShadow=false; R.suoli.push(o); return o; };
  piano(300,300,M(0x2f3a2c),0,-.05,0); piano(46,21,M(0x8d7a66),0,0,-.5);
  const strada=20; piano(300,8,M(0x5b5c6c),0,.012,14); for(let x=-90;x<90;x+=7) piano(3.2,.16,M(0xf3e6cc),x,.03,14); for(const z of [10.5,17.5]) piano(300,.16,M(0xf3e6cc),0,.03,z);
  const sassi=new T.InstancedMesh(new T.TetrahedronGeometry(.05),M(0xffffff),2600), q=new T.Object3D(), col=new T.Color();
  for(let i=0;i<2600;i++){ q.position.set(-23+caso()*46,.02,-10+caso()*19.8); q.rotation.set(caso()*3,caso()*3,0); const s=.5+caso()*1.1; q.scale.set(s,s,s); q.updateMatrix(); sassi.setMatrixAt(i,q.matrix); col.setHex([0xb39c82,0x7a6857,0xcdb89a,0x92806c][i&3]); sassi.setColorAt(i,col); } sassi.receiveShadow=true; S.add(sassi);
  /* colline e pioppi tutt'intorno */
  for(let i=0;i<26;i++){ const a=i/26*6.28+caso()*.1,r=96+caso()*24,h=5+caso()*6, o=met(new T.SphereGeometry(1,9,5),M([0x27304a,0x2c3350,0x232a40][i%3]),Math.cos(a)*r,-1,Math.sin(a)*r); o.scale.set(24+caso()*12,h,24+caso()*12); o.castShadow=false; }
  const pioppo=(x,z,h)=>{ met(new T.CylinderGeometry(.12,.17,1.4,5),M(C.caffe),x,.7,z); const f=met(new T.IcosahedronGeometry(1,1),M([0x2f4a3a,0x3a5842,0x34513a][(caso()*3)|0]),x,h/2+.9,z); f.scale.set(.85,h/2,.85); f.rotation.y=caso()*3; };
  for(let i=0;i<24;i++) pioppo(-62+i*5.4+caso(),-24-caso()*3,6.5+caso()*3); for(let i=0;i<18;i++) pioppo(-60+i*7+caso()*2,31+caso()*6,6+caso()*3);
  /* guardrail, paletti, cippo, pali della luce */
  for(let x=-90;x<90;x+=3){ box(.1,.75,.1,M(0x8d8f98),x,.37,18.8); } box(180,.3,.06,M(0xb9bcc6),0,.62,18.72);
  for(let x=-63;x<64;x+=12){ box(.13,.95,.1,M(C.masc),x,.47,9.9); box(.14,.2,.11,M(0x15151a),x,.75,9.9); box(.07,.12,.02,luce(0xffa03c),x,.75,9.97); }
  for(let x=-66;x<67;x+=22){ box(.22,8.6,.22,M(0x4a3b33),x,4.3,-13); box(2,.12,.12,M(0x4a3b33),x,8,-13); if(x<66) for(const d of [-.8,.8]){ const p=[...Array(9)].map((_,i)=>new T.Vector3(x+d+22*i/8,8.1-1.1*Math.sin(Math.PI*i/8),-13)); S.add(new T.Line(new T.BufferGeometry().setFromPoints(p),new T.LineBasicMaterial({color:0x14141a}))); } }
  /* la trattoria */
  const E=new T.Group(); E.position.set(0,0,-6.5); S.add(E); const muro=M(0xe0b98a), W=13;
  box(W,3.5,6,muro,0,1.75,0,E); box(W+.02,.75,6.02,M(C.cacao),0,.37,0,E); box(W+.7,.28,6.9,M(C.caffe),0,3.62,0,E);
  { const s=new T.Shape(); s.moveTo(-3.45,0); s.lineTo(3.45,0); s.lineTo(0,1.15); const g=new T.ExtrudeGeometry(s,{depth:W+.7,bevelEnabled:false}); const o=met(g,M(0x9a4f34),-(W+.7)/2,3.76,0,E); o.rotation.y=Math.PI/2; }
  box(.7,1.7,.7,M(0x9a6a4a),5,5,-1.4,E); box(.9,.14,.9,M(C.caffe),5,5.9,-1.4,E);
  const interno=(testo)=>tela(512,320,(x,w,h)=>{ const g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,'#ffdf9c'); g.addColorStop(1,'#f39a45'); x.fillStyle=g; x.fillRect(0,0,w,h);
    x.fillStyle='#8a4a28'; x.fillRect(0,120,w,8); for(let i=0;i<13;i++){ x.fillStyle=['#7a3d22','#a65a2e','#5d3320','#c98847'][i%4]; const a=60+((i*37)%30); x.fillRect(18+i*39,120-a,16,a); x.fillRect(23+i*39,108-a,6,14); }
    x.fillStyle='#5d3320'; for(const k of [120,300,430]){ x.beginPath(); x.arc(k,205,25,0,7); x.fill(); x.fillRect(k-42,226,84,100); } x.fillStyle='#fff3cf'; x.fillRect(200,0,5,58); x.beginPath(); x.moveTo(160,86); x.lineTo(202,52); x.lineTo(245,86); x.fill(); });
  const fin=(x,w)=>{ box(w+.3,1.75,.14,M(C.caffe),x,1.95,3.02,E); const v=met(new T.PlaneGeometry(w,1.45),new T.MeshBasicMaterial({map:interno(),toneMapped:false}),x,1.95,3.11,E); v.castShadow=false; R.vetri.push(v.material); box(.09,1.45,.06,M(C.caffe),x,1.95,3.13,E); box(w+.5,.12,.35,M(C.masc),x,1.05,3.15,E); };
  fin(-4.1,2.9); fin(3.9,3.1);
  /* tenda di strisce di plastica alla porta */
  box(1.9,2.75,.14,M(C.caffe),0,1.37,3.02,E); { const v=met(new T.PlaneGeometry(1.6,2.5),luce(0xf7b057),0,1.28,3.1,E); v.castShadow=false; }
  for(let i=0;i<13;i++){ const a=i>7&&i<11?.25:0; const o=box(.1,2.42-a*.5,.03,M([C.masc,0x8a3b24,C.savo][i%3],{emissive:[0x5a4a30,0x401208,0x4a3010][i%3]}),-.74+i*.123+a*.5,1.3+a*.2,3.17+a,E); o.rotation.z=(caso()-.5)*.05+a*.5; }
  /* tettoia ondulata sopra la porta, insegna dipinta sul muro, neon in vetrina */
  { const o=box(3,.09,1.3,M(0x9fa88a),0,3,3.6,E); o.rotation.x=.16; }
  const scritta=(w,h,W2,H2,f,x,y,z,p)=>{ const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tela(W2,H2,f),transparent:true,toneMapped:false})); o.position.set(x,y,z); (p||E).add(o); return o; };
  scritta(2.5,.52,1024,213,(x,w,h)=>{ x.font='150px Bacheca'; x.textAlign='center'; x.textBaseline='middle'; x.fillStyle='#5a2c18'; x.fillText('TRATTORIA',w/2,h/2+6,w-20); },-4.1,3.13,3.03);
  scritta(2.7,.4,1400,207,(x,w,h)=>{ x.font='92px Bacheca'; x.textAlign='center'; x.textBaseline='middle'; x.fillStyle='#5a2c18'; x.fillText('PRANZO • CENA • GOMME',w/2,h/2+4,w-20); },3.9,3.13,3.03);
  R.aperto=scritta(1.25,.42,600,200,(x,w,h)=>{ x.fillStyle='#24150f'; x.fillRect(8,14,w-16,h-28); x.font='112px Bacheca'; x.textAlign='center'; x.textBaseline='middle'; x.lineWidth=9; x.strokeStyle='#d8321c'; x.shadowColor='#ff5a3c'; x.shadowBlur=34; x.strokeText('APERTO',w/2,h/2,w-60); x.shadowBlur=0; x.lineWidth=3; x.strokeStyle='#fff0e4'; x.strokeText('APERTO',w/2,h/2,w-60); },4.55,2.32,3.18);
  /* l'insegna grande sul tetto: la seconda «i» di Tiramisù ha il neon stanco */
  const I=new T.Group(); I.position.set(0,0,1.2); E.add(I); for(const x of [-4,-1.4,1.4,4]) box(.13,2.6,.13,M(0x2a2024),x,4.9,-.25,I); box(10.7,3.35,.34,M(0x24150f),0,6.35,0,I); box(10.95,.12,.42,M(C.savo),0,8.05,0,I); box(10.95,.12,.42,M(C.savo),0,4.65,0,I);
  R.insegna=I;
  /* tavolino e sedie di plastica, bidone, condizionatore */
  const sedia=(x,z,r)=>{ const s=new T.Group(),m=M(0xf6f1e6); s.position.set(x,0,z); s.rotation.y=r; S.add(s); box(.5,.06,.5,m,0,.45,0,s); box(.5,.5,.06,m,0,.75,-.24,s); for(const a of [-.2,.2]) for(const b of [-.2,.2]) box(.06,.45,.06,m,a,.22,b,s); };
  sedia(-6.2,-1.9,.6); sedia(-4.5,-1.7,-.8); box(.9,.06,.9,M(0xf6f1e6),-5.35,.74,-1.9); box(.12,.74,.12,M(0xf6f1e6),-5.35,.37,-1.9); box(.1,.26,.1,M(0x8a3b24),-5.3,.9,-1.9);
  met(new T.CylinderGeometry(.32,.28,.85,8),M(0x5c6b57),1.7,.42,-2.9); box(.95,.7,.35,M(0xd6d3c8),6,2.9,3.2,E);
  /* il condizionatore: senza griglia sembrava un cartello bianco vuoto */
  { const d=(r,c,z)=>{ const o=met(new T.CylinderGeometry(r,r,.03,14),M(c),5.88,2.9,z,E); o.rotation.x=Math.PI/2; }; d(.29,0x3a3a40,3.38); d(.08,0xb4b1a6,3.41); for(let i=0;i<3;i++){ const o=box(.54,.05,.02,M(0x8d8b84),5.88,2.9,3.4,E); o.rotation.z=i*Math.PI/3; } for(let i=0;i<4;i++) box(.13,.03,.02,M(0x8d8b84),6.33,2.72+i*.12,3.385,E); }
  /* lampione al sodio */
  const L=new T.Group(); L.position.set(8.2,0,2.5); S.add(L); R.palo=L; box(.16,7,.16,M(0x55545e),0,3.5,0,L); box(1.7,.1,.12,M(0x55545e),-.8,7,0,L); R.lampione=box(.75,.16,.3,luce(0xffc873),-1.5,6.92,0,L).material;
  /* camion parcheggiato */
  const K=new T.Group(); K.position.set(-10.2,0,-3.4); K.rotation.y=.2; S.add(K); const blu=M(0x3d5a80);
  box(2.5,2.7,8,M(0xe9dcc2),0,2.45,-2.2,K); box(2.52,.5,8.02,M(0x9a4f34),0,2.1,-2.2,K); box(2.4,2.3,2.1,blu,0,1.95,3.1,K); box(2.1,.85,.06,M(0x1a2030),0,2.45,4.17,K); box(2.45,.4,.2,M(0xb9bcc6),0,.75,4.2,K); for(const a of [-.85,.85]) box(.42,.26,.06,luce(0xfff0c8),a,1.2,4.18,K); for(const a of [-.8,-.27,.27,.8]) box(.16,.1,.06,luce(0xffa03c),a,3.16,4.1,K);
  for(const z of [3.1,-1.4,-4.2,-5.3]) for(const a of [-1.1,1.1]){ const r=met(new T.CylinderGeometry(.52,.52,.4,10),M(0x17171b),a,.52,z,K); r.rotation.z=Math.PI/2; }
  return R;
}
