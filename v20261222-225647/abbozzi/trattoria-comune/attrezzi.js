/* Attrezzi per le scene 3D delle proposte B e C (solo per scattare le foto, tests/foto_trattoria_bc.py; non è codice del gioco).
   Idea: la telecamera guarda sempre dritta davanti a sé e si inquadra spostando l'obiettivo, così un rettangolo della pagina HTML
   corrisponde a un rettangolo nella scena: i pulsanti veri stanno esattamente sopra i tasti 3D. cam: {f: focale in px, hy: altezza dell'orizzonte in px, cy: altezza dell'occhio}. */
window.attrezzi=function(T,R,AUTO,w,h,rett,{f,hy,cy}){
  const S=new T.Scene(), root=new T.Group(); S.add(root);
  const cam=new T.PerspectiveCamera(2*Math.atan(h/2/f)*180/Math.PI,w/h,.05,400); cam.position.set(0,cy,0); cam.setViewOffset(w,h,0,h/2-hy,w,h);
  let seme=11; const caso=(a=0,b=1)=>{ seme=(seme*16807)%2147483647; return a+(b-a)*seme/2147483647; };
  const s=Z=>f/-Z, X=(px,Z)=>(px-w/2)/s(Z), Y=(py,Z)=>cy-(py-hy)/s(Z), Zsuolo=(py,gy)=>-f*(cy-gy)/(py-hy);
  const V={s,X,Y,Zsuolo,r:(n,Z)=>{ const [x,y,a,b]=rett[n]; return {x:X(x+a/2,Z),y:Y(y+b/2,Z),w:a/s(Z),h:b/s(Z),l:X(x,Z),d:X(x+a,Z),t:Y(y,Z),b:Y(y+b,Z)}; }};
  const M=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.85,flatShading:true,...o}), luce=(c,o={})=>new T.MeshBasicMaterial({color:c,toneMapped:false,...o});
  const met=(g,m,x=0,y=0,z=0,p=root)=>{ const o=new T.Mesh(g,m); o.position.set(x,y,z); o.castShadow=o.receiveShadow=true; p.add(o); return o; };
  const box=(a,b,c,m,x,y,z,p)=>met(new T.BoxGeometry(a,b,c),m,x,y,z,p);
  const cil=(r1,r2,a,m,x,y,z,n=24,p)=>met(new T.CylinderGeometry(r1,r2,a,n),m,x,y,z,p);
  const sfe=(r,m,x,y,z,d=1,p)=>met(new T.IcosahedronGeometry(r,d),m,x,y,z,p);
  /* scatola con gli spigoli smussati: la faccia davanti sta in z */
  const tondo=(a,b,c,r,m,x,y,z,p)=>{ const k=Math.min(.06,r*.6,c*.3), q=new T.Shape(), W=a/2-k,H=b/2-k,e=Math.max(.001,Math.min(r-k,W,H)); q.moveTo(-W+e,-H); q.lineTo(W-e,-H); q.quadraticCurveTo(W,-H,W,-H+e); q.lineTo(W,H-e); q.quadraticCurveTo(W,H,W-e,H); q.lineTo(-W+e,H); q.quadraticCurveTo(-W,H,-W,H-e); q.lineTo(-W,-H+e); q.quadraticCurveTo(-W,-H,-W+e,-H);
    const g=new T.ExtrudeGeometry(q,{depth:c-2*k,bevelEnabled:true,bevelSize:k,bevelThickness:k,bevelSegments:3,curveSegments:6}); g.translate(0,0,-c+k); return met(g,m,x,y,z,p); };
  const tela=(a,b,fn)=>{ const c=document.createElement('canvas'); c.width=a; c.height=b; fn(c.getContext('2d'),a,b); const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.anisotropy=8; return t; };
  const quadro=(a,b,ppu,fn,x,y,z,o={},p=root)=>{ const q=new T.Mesh(new T.PlaneGeometry(a,b),new (o.lit?T.MeshStandardMaterial:T.MeshBasicMaterial)({map:tela(Math.round(a*ppu),Math.round(b*ppu),fn),transparent:!o.lit,toneMapped:!!o.lit,...(o.m||{})})); q.position.set(x,y,z); q.receiveShadow=!!o.lit; p.add(q); return q; };
  const piano=(a,c,m,x,y,z)=>{ const o=met(new T.PlaneGeometry(a,c),m,x,y,z); o.rotation.x=-Math.PI/2; o.castShadow=false; return o; };
  const alone=tela(256,256,x=>{ const g=x.createRadialGradient(128,128,0,128,128,128); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.18,'rgba(255,255,255,.5)'); g.addColorStop(.5,'rgba(255,255,255,.12)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,256,256); });
  const glow=(c,a,b,o,x,y,z,p=root)=>{ const q=new T.Mesh(new T.PlaneGeometry(a,b),new T.MeshBasicMaterial({map:alone,color:c,opacity:o,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,side:T.DoubleSide})); q.position.set(x,y,z); q.renderOrder=5; p.add(q); return q; };
  const sole=(c,i,x,y,z,tx,ty,tz,b=12)=>{ const l=new T.DirectionalLight(c,i); l.position.set(tx+x,ty+y,tz+z); l.target.position.set(tx,ty,tz); l.castShadow=true; l.shadow.mapSize.set(4096,4096); Object.assign(l.shadow.camera,{left:-b,right:b,top:b,bottom:-b,near:.5,far:60}); l.shadow.bias=-.0004; l.shadow.normalBias=.02; root.add(l,l.target); return l; };
  const faro=(c,i,x,y,z,tx,ty,tz,ang=.7,d=30,dec=1.6)=>{ const l=new T.SpotLight(c,i,d,ang,.7,dec); l.position.set(x,y,z); l.target.position.set(tx,ty,tz); l.castShadow=true; l.shadow.mapSize.set(2048,2048); l.shadow.bias=-.0005; l.shadow.normalBias=.02; root.add(l,l.target); return l; };
  const punto=(c,i,x,y,z,d=12,dec=1.6)=>{ const l=new T.PointLight(c,i,d,dec); l.position.set(x,y,z); root.add(l); return l; };
  const emi=(a,b,i)=>{ const l=new T.HemisphereLight(a,b,i); root.add(l); return l; };
  /* un'auto vera del gioco: larga W unità vista di tre quarti, appoggiata in (x,y,z); verso +1 = muso a destra, -1 = muso a sinistra */
  const auto=(k,W,x,y,z,verso=1,ang=.62,p=root)=>{ const a=AUTO[k], L=a.x1-a.x0, B=a.z1-a.z0, e=W/(L*Math.cos(ang)+B*Math.sin(ang)), g=new T.Group(), i=a.g.clone(); i.position.set(-(a.x0+a.x1)/2,-a.y0,-(a.z0+a.z1)/2); g.add(i); g.scale.setScalar(e); g.position.set(x,y,z); g.rotation.y=verso>0?-ang:Math.PI+ang; p.add(g); g.userData={L,B,e,H:a.y1-a.y0}; return g; };
  const latoAuto=(k,ang=.62)=>{ const a=AUTO[k]; return (a.x1-a.x0)*Math.cos(ang)+(a.z1-a.z0)*Math.sin(ang); };
  const pioppo=(x,y,z,al,c=[0x4f7a45,0x5f8a4c])=>{ cil(.12,.17,1.4,M(0x5a3b28),x,y+.7,z,5); const o=sfe(1,M(c[(caso()*c.length)|0]),x,y+al/2+.9,z); o.scale.set(.85,al/2,.85); o.rotation.y=caso(0,3); };
  const scatta=()=>{ R.setPixelRatio(1); R.setSize(w*2,h*2,false); R.setClearColor(0x101018,1); R.shadowMap.needsUpdate=true; R.render(S,cam); return R.domElement.toDataURL('image/jpeg',.9); };
  return {T,R,S,root,cam,V,w,h,caso,M,luce,met,box,cil,sfe,tondo,tela,quadro,piano,glow,sole,faro,punto,emi,auto,latoAuto,pioppo,scatta,rett,has:n=>!!rett[n]};
};
