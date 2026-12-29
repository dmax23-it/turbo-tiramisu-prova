import { Hall } from './terreno.js';

/* =====================================================================
   OMBRE DI CONTATTO SOTTO LE RUOTE (Tre Dino, 19 dicembre 2026)
   Lorenzo: «le auto sembrano sempre galleggiare». Le gomme toccano davvero l'asfalto (misurato: tra −2,4 e +2,3 cm), ma il sole basso
   e di lato butta l'ombra dell'auto da una parte: sotto le gomme dell'altra parte il suolo resta in piena luce, e l'occhio legge «sospesa».
   Nella realtà sotto una gomma la luce non entra mai, da nessuna direzione: c'è sempre una striscia scura dove la gomma schiaccia l'asfalto.
   Qui è una macchia sfumata per ruota, allungata nel verso della gomma, larga poco più del battistrada, stesa sul suolo vero (cordoli e dossi
   compresi) e inclinata come lui. Non dipende dal sole. Sbiadisce quando la gomma si stacca: in volo, su due ruote.
   Tutte le ruote in scena (tua auto e avversari, anche nel replay) sono un'unica InstancedMesh: UN ordine di disegno in tutto.
   Intensità: il cursore «Ombre sotto gli oggetti» (LUCE.contatto), lo stesso delle altre macchie; a zero spariscono.
   Sta in un file a parte per non intrecciarsi col resto di vista3d.js.
   ===================================================================== */

const STACCO=0.22;      // m: oltre questa distanza tra gomma e suolo la macchia è sparita. Sotto i 3 cm è piena (la gomma «tocca» con qualche cm di tolleranza)
export function creaOmbreRuote(T,maxRuote){
  /* macchia: nucleo scuro deciso (dove la gomma schiaccia) e bordo che sfuma. Disegnata una volta, 64×64 punti */
  const c=document.createElement('canvas'); c.width=c.height=64;
  { const x=c.getContext('2d'), rg=x.createRadialGradient(32,32,2,32,32,32); rg.addColorStop(0,'rgba(0,0,0,1)'); rg.addColorStop(0.5,'rgba(0,0,0,.75)'); rg.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=rg; x.fillRect(0,0,64,64); }
  const piano=new T.PlaneGeometry(1,1); piano.rotateX(-Math.PI/2);
  const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8});
  /* ogni ruota ha la sua intensità (quanto è vicina al suolo): la passo nel colore della copia e lo shader la usa come trasparenza.
     Il colore vero resta nero: la macchia scurisce e basta */
  mat.onBeforeCompile=s=>{ s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','diffuseColor.a*=vColor.r;'); };
  const I=new T.InstancedMesh(piano,mat,maxRuote); I.count=0; I.renderOrder=4; I.frustumCulled=false;      // le copie si spostano ovunque: la sfera di ingombro unica non servirebbe
  I.setColorAt(0,new T.Color(0,0,0));
  const m=new T.Matrix4(), cen=new T.Vector3(), asse=new T.Vector3(), avanti=new T.Vector3(), n=new T.Vector3(), lato=new T.Vector3(), col=new T.Color();
  /* modelli: le auto da coprire (quelle visibili). ws: misura delle ruote. forza: LUCE.contatto */
  function aggiorna(modelli,ws,forza){
    let k=0; const wrV=0.32*ws, mezzaV=0.13*Math.min(ws,2.5);
    if(forza>0) for(const M of modelli){ if(!M.g.visible) continue; let somma=0;
      M.wheels.forEach((w,i)=>{ const wr=w.r??wrV, mezza=w.mezza??mezzaV;      /* ruote vere e auto importate: ogni ruota ha la sua misura */
        w.hold.updateWorldMatrix(i===0,false);      // la prima ruota aggiorna anche auto e inclinazione, le altre solo sé stesse
        const e=w.hold.matrixWorld.elements; cen.set(e[12],e[13],e[14]); asse.set(e[8],e[9],e[10]).normalize(); avanti.set(e[0],e[1],e[2]).normalize();
        /* punto più basso della gomma: dal centro scendo di un raggio nella direzione del "giù" che sta nel piano della ruota, più mezza larghezza
           se la ruota è coricata. Così la distanza dal suolo vale anche su due ruote o col camber */
        const ay=asse.y, giu=Math.sqrt(Math.max(0,1-ay*ay)), basso=cen.y-wr*giu-mezza*Math.abs(ay);
        const px=cen.x, py=-cen.z, h=Hall(px,py), d=basso-h, a=Math.max(0,Math.min(1,1-(d-0.03)/STACCO))*giu;
        somma+=a; if(a<=0.01||k>=maxRuote||!w.hold.visible) return;
        /* suolo inclinato: pendenza su ±25 cm (un cordolo è largo 1,6 m, più largo la smusserebbe) */
        const gx=(Hall(px+.25,py)-Hall(px-.25,py))/.5, gy=(Hall(px,py+.25)-Hall(px,py-.25))/.5; n.set(-gx,1,gy).normalize();
        avanti.addScaledVector(n,-avanti.dot(n)); if(avanti.lengthSq()<1e-6) avanti.set(1,0,0); avanti.normalize(); lato.crossVectors(avanti,n);
        /* misure (ritocco del giudice): dall'alto, la vista di gioco, una macchia larga quanto la gomma resta sotto la gomma e non si vede.
           Lunga 3,4 raggi e larga 4,5 mezze gomme: il nucleo scuro sporge un po' davanti, dietro e ai lati. In alto si allarga mentre sbiadisce */
        const su=1+Math.max(0,d)*1.5, L=3.4*wr*su, W=3.15*mezza*su;      /* larga 4,5 sporgeva troppo verso l'esterno sul bianco e sulla sabbia: goccia d'olio (giudice, quarto giro) */
        m.set(avanti.x*L,n.x,lato.x*W,px, avanti.y*L,n.y,lato.y*W,h+0.03, avanti.z*L,n.z,lato.z*W,-py, 0,0,0,1);
        I.setMatrixAt(k,m); I.setColorAt(k,col.setRGB(a,0,0)); k++; });
      /* la macchia d'insieme sotto la scocca (vista3d.js, «sotto») è attaccata all'auto: se l'auto si alza salirebbe con lei, staccata da terra.
         Sbiadisce come le ruote, con la media delle quattro: piena con tutte a terra, mezza su due ruote, niente in volo */
      if(M.sotto) M.sotto.material.opacity=forza*M.sotto.userData.forza*somma/4; }
    I.count=k; I.visible=k>0;
    if(k){ I.instanceMatrix.needsUpdate=true; I.instanceColor.needsUpdate=true; mat.opacity=Math.min(1,forza*1.55);      /* 0,78 col cursore a 0,5 (fino al 27 dicembre 2026 era 0,63: lasciava vedere la fessura di luce sotto la gomma). A 0,9 sui fondi chiari era nero pieno */ }
  }
  return {mesh:I,aggiorna};
}
