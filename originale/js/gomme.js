/* =====================================================================
   IL DISEGNO DELLE GOMME (voce 74, 24 dicembre 2026)
   Quattro battistrada da scegliere nel pannello, sotto i cerchi. Il disegno segue il tipo montato (P.gomma): quanto tiene lo decide GOMME in parametri.js.
   Slick = la gomma di sempre, fatta in carrozzeria.js, identica a prima. Qui ci sono le altre tre.

   Il problema da risolvere non è disegnarle ferme, è farle girare. Una gomma a 100 km/h fa circa 14 giri al secondo e lo schermo mostra 60 immagini al secondo:
   tra un'immagine e l'altra la ruota gira di 80 gradi, quindi i tasselli sembrerebbero fermi, o girare all'indietro, o sfarfallare (come le ruote delle diligenze nei western).
   Allora ogni gomma ha due disegni: da FERMA, con tutti gli intagli, e in CORSA, dove restano solo le scanalature lungo il giro (girando non cambiano) e il resto
   diventa la tinta media, che è quello che vede l'occhio. Il cambio avviene sopra i MOSSA radianti al secondo, circa 20 km/h.

   Misure in metri: r = raggio, rc = raggio del cerchio, w = larghezza. L'asse della ruota è z. Venti spicchi come la gomma liscia, così i bordi combaciano col cerchio.
   ===================================================================== */
export const BATTISTRADA={
  slick:{nome:'Slick',detto:'liscia, da pista asciutta: tutta gomma a terra'},
  semi:{nome:'Semi-slick',detto:'quasi liscia, con un solco sottile al centro e tagli lunghi a fiamma'},
  stradale:{nome:'Stradale',detto:'tre solchi per l\'acqua e taglietti fitti, da tutti i giorni'},
  terra:{nome:'Tassellata',detto:'tasselli grossi in rilievo, per terra e neve'},
};
export const battistradaValido=k=>Object.hasOwn(BATTISTRADA,k)?k:'slick';
export const MOSSA=12;
const N=20, GIRO=2*Math.PI, FIANCO=0x1b1c20, GOMMA=0x33353b, TASSELLO=0x3e4148, TAGLIO=0x0b0c0e, SU=.0025;      // SU = quanto stanno sopra i disegni piatti, m: abbastanza perché la scheda video non li confonda con la gomma

/* Disegna solo quello che sta SOPRA la gomma liscia e restituisce il raggio che la gomma liscia deve avere sotto (quella la fa carrozzeria.js: così fianchi e spalla
   sono identici alla slick). pezzo = {tri(a,b,c,dentro,colore)} di carrozzeria.js; tinta converte i colori */
export function disegnaGomma({w,r,rc},tipo,corsa,{pezzo,tinta}){
  const l=w/2, h=r-rc, T=.73*l, tinte={}, tn=c=>tinte[c]||(tinte[c]=tinta(c));
  /* punto sullo spicchio i, alla frazione u: sta sulla faccia piana dello spicchio, non sul cerchio perfetto, se no i disegni affonderebbero nella gomma */
  const P=(i,u,R,z)=>{ const a=i*GIRO/N, b=(i+1)*GIRO/N; return [R*(Math.cos(a)*(1-u)+Math.cos(b)*u),R*(Math.sin(a)*(1-u)+Math.sin(b)*u),z]; };
  const quad=(q,dentro,col)=>{ pezzo.tri(q[0],q[1],q[2],dentro,tn(col)); pezzo.tri(q[0],q[2],q[3],dentro,tn(col)); };
  const media=(a,b,k)=>[16,8,0].reduce((s,x)=>s|Math.round((a>>x&255)*(1-k)+(b>>x&255)*k)<<x,0);
  /* rettangolo piatto sul battistrada, da u0 a u1 lungo il giro, da z0 a z1 di traverso; sb = quanto è inclinato; su = quanti strati sopra la gomma */
  const piatto=(i,u0,u1,z0,z1,col,sb=0,su=2)=>quad([P(i,u0,r+su*SU,z0),P(i,u1,r+su*SU,z0),P(i,u1+sb,r+su*SU,z1),P(i,u0+sb,r+su*SU,z1)],[0,0,(z0+z1)/2],col);

  /* attrezzi per disegnare direttamente sulla gomma liscia (semi-slick e stradale): filo = solco lungo il giro, taglio = intaglio di traverso */
  const NERISSIMO=0x030304, Q=(i,u,z)=>P(i,u-i,r+SU,z*T);
  const filo=(z,largo)=>{ for(let i=0;i<N;i++) piatto(i,0,1,(z-largo/2)*T,(z+largo/2)*T,NERISSIMO,0,1); };
  /* un taglio è una linea spezzata di punti [posizione lungo il giro in spicchi, z, mezza larghezza]. Si divide da sola ai confini degli spicchi, se no taglierebbe dritto dentro la gomma */
  const taglio=(pts,s)=>{ for(let k=0;k+1<pts.length;k++){ const A=pts[k], B=pts[k+1], at=t=>A.map((v,j)=>v+(B[j]-v)*t), dove=[0];
    for(let n=Math.ceil(A[0]+1e-6);n<B[0]-1e-6;n++) dove.push((n-A[0])/(B[0]-A[0]));
    dove.push(1);
    for(let q=0;q+1<dove.length;q++){ const a=at(dove[q]), b=at(dove[q+1]), i=Math.floor((a[0]+b[0])/2); quad([Q(i,a[0]-a[2],s*a[1]),Q(i,a[0]+a[2],s*a[1]),Q(i,b[0]+b[2],s*b[1]),Q(i,b[0]-b[2],s*b[1])],[0,0,s*.5*T],NERISSIMO); } } };

  if(tipo==='semi'){      /* SCELTA DA LORENZO tra tre versioni (24 dicembre): fiamme lunghe. Il battistrada resta quello tondo e liscio della slick, senza faccette: sopra ci sono solo
                             un solco sottile al centro e i tagli curvi che dal centro arrivano alla spalla, sfalsati tra i due lati. In corsa resta il solco: i tagli, sottili, girando spariscono */
    filo(0,.05);
    if(!corsa) for(const s of [-1,1]) for(let i=s>0?.62:0,n=0;n<16;n++,i+=N/16) taglio([[i,.16,.01],[i+.55,.42,.07],[i+.8,.72,.08],[i+.95,1,.06]],s);
    return r; }
  if(tipo==='stradale'){  /* SCELTA DA LORENZO (24 dicembre, «deve essere ancora più stradale»): tre solchi e taglietti fitti, 40 per spalla, uno lungo e uno corto, sulla gomma tonda e liscia.
                             Al centro lamelle di sbieco che partono una dal solco di mezzo e una da quello di fuori. In corsa restano i tre solchi */
    for(const z of [-.5,0,.5]) filo(z,.11);
    if(!corsa) for(const s of [-1,1]) for(let n=0;n<2*N;n++){ const i=n/2+(s>0?.25:0);
      if(n%2){ taglio([[i,.6,.024],[i+.14,.8,.04],[i+.2,1,.04]],s); taglio([[i,.06,.028],[i+.26,.3,.016]],s); }
      else { taglio([[i+.12,.76,.024],[i+.2,1,.036]],s); taglio([[i,.24,.016],[i+.24,.45,.028]],s); } }
    return r; }
  /* TUTTI I TERRENI (rifatta il 24 dicembre: i primi tasselli sembravano mattoni appoggiati). La gomma liscia sotto è più bassa e i tasselli arrivano al raggio vero,
     così tocca terra dove deve. Ogni tassello è PIANTATO: la sua base sta qualche millimetro dentro la gomma, quindi non resta mai aria sotto. Altezza legata al raggio:
     circa 4 cm su un fuoristrada, meno di 3 su un'utilitaria */
  const alto=Math.min(.3*h,.010+.058*r), R=r-alto, F=.004, rs=rc+.67*(R-rc);
  /* punto sulla spalla della gomma liscia: f=0 è lo spigolo del battistrada, f=1 il punto più largo del fianco; su = quanto sporge */
  const ds=Math.hypot(R-rs,l-T), sp=(f,su)=>[R+(rs-R)*f+su*(l-T)/ds,T+(l-T)*f+su*(R-rs)/ds];
  /* un pezzo col suo profilo (raggio, z) tirato da u0 a u1 dentro lo spicchio; sb = di quanto si inclina andando verso l'esterno. tinteP = un colore per lato del profilo */
  const tassello=(i,u0,u1,prof,s,tinteP,sb=0,teste=true)=>{ const zi=prof[0][1], zf=prof[prof.length-1][1], lato=u=>prof.map(([q,z])=>P(i,u+sb*(z-zi)/(zf-zi),q,s*z)), A=lato(u0), B=lato(u1), n=A.length;
    const d=[0,1,2].map(k=>[...A,...B].reduce((t,p)=>t+p[k],0)/(2*n));
    for(let k=0;k+1<n;k++) quad([A[k],B[k],B[k+1],A[k+1]],d,tinteP[k]);
    if(teste) for(const q of [A,B]) for(let k=1;k+1<n;k++) pezzo.tri(q[0],q[k],q[k+1],d,tn(FIANCO)); };
  /* spalla: sale dal canale, fa il battistrada, gira l'angolo e scende sul fianco fin dove dice f */
  const spalla=f=>[[R-F,.55*T],[r,.59*T],[r-.06*alto,.97*T],sp(f,.42*alto),sp(f+.1,-F)], centro=[[R-F,.05*T],[r,.08*T],[r,.45*T],[R-F,.48*T]];
  if(corsa){      /* in corsa i tasselli diventano quattro corone rialzate coi canali scuri in mezzo, e la spalla resta a scalino: si capisce ancora che è lei */
    const giu=p=>p.map(([q,z])=>[q>R?q-.1*alto:q,z]), m=k=>media(GOMMA,TAGLIO,k);
    for(let i=0;i<N;i++){ for(const s of [-1,1]){ tassello(i,0,1,giu(spalla(.55)),s,[TAGLIO,m(.2),m(.4),m(.5)],0,false); tassello(i,0,1,giu(centro),s,[TAGLIO,m(.25),TAGLIO],0,false); } }
    return R; }
  /* da ferma, QUATTRO FILE (idea di Lorenzo, e il disegno classico delle gomme da sterrato vere): su ogni spalla un tassello per spicchio, uno lungo e uno corto;
     al centro due file di sbieco, sfalsate tra loro e rispetto alle spalle, così i canali non fanno mai una riga dritta di traverso */
  for(let i=0;i<N;i++) for(const s of [-1,1]){ tassello(i,.13,.87,spalla((i+(s>0))%2?.8:.4),s,[FIANCO,TASSELLO,GOMMA,FIANCO]);
    const v=s>0; tassello(i,v?.03:.25,v?.75:.97,centro,s,[FIANCO,TASSELLO,FIANCO],v?.2:-.2); }
  return R;
}
