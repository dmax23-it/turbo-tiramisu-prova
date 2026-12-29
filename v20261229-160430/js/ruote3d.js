import { materialiRuote } from './carrozzeria.js';
import { creaVeli } from './velo.js';
import { liscia, bordi } from './lucido.js';
import { spancia } from './spancia.js';

/* =====================================================================
   LE RUOTE DI TUTTE LE AUTO, INSIEME (Tre Dino, voce 30, 19 dicembre 2026)
   Prima ogni ruota erano tre pezzi (gomma, cerchio opaco, cerchio lucido) più l'ombra della gomma: 16 ordini di disegno per auto, 128 in gara con 8 auto.
   Ma la gomma è la stessa per tutte, e un cerchio dello stesso modello è uguale su ogni auto (cambia solo se sta a destra o a sinistra, allo specchio).
   Allora ogni forma si consegna UNA volta, con l'elenco delle posizioni (InstancedMesh, «copie»): la scheda video la ripete dove serve.
   - gomma: una copia per ruota, di tutte le auto, e fa ombra come prima;
   - cerchi: per ogni modello di cerchio e per ogni lato, un pezzo opaco e uno lucido. L'opaco fa ombra (27 dicembre 2026): con la sola gomma il sole passava nel buco
     e sotto l'auto si vedeva un anello scuro, l'ombra di una ciambella;
   Con 8 auto e lo stesso cerchio: 1 + 1 (ombra) + 4 + 2 (ombra dei cerchi) = 8 ordini al posto di 128.
   Con le ruote vere (24 dicembre 2026) ogni modello d'auto ha le sue misure, diverse davanti e dietro: una forma per misura (chiavi kg e kc di carrozzeria.js).
   Tre modelli in gara = al massimo 6 misure × 8 ordini.
   La posa di ogni ruota (sterzo, camber, rotazione, misura) resta nei gruppi di carrozzeria.js e la calcola poseCar() come sempre:
   qui si copia soltanto la sua posizione finale nel mondo. Il fantasma e il garage hanno ancora le ruote loro.
   ===================================================================== */

export function creaRuote(T,R,max){
  const gruppo=new T.Group(), mat=materialiRuote(R), gomma=materialiRuote(R).opaco, gomme=new Map(), cerchi=new Map(), veli=creaVeli(mat.opaco,max);
  const copie=(geo,m,ombra)=>{ const I=new T.InstancedMesh(geo,m,max); I.count=0; I.visible=false; I.castShadow=ombra; I.frustumCulled=false;      // le copie stanno ovunque: le auto lontane le ha già tolte vista3d.js
    if(m===gomma){ I.geometry=geo.clone(); I.geometry.setAttribute('piano',new T.InstancedBufferAttribute(new Float32Array(max*4),4)); I.geometry.setAttribute('mossa',new T.InstancedBufferAttribute(new Float32Array(max*2),2)); }      // la forma è condivisa col Garage e col fantasma: i sei numeri vanno su una copia
    gruppo.add(I); return I; };
  const via=I=>{ gruppo.remove(I); I.geometry.dispose(); I.dispose(); };
  /* le misure che non servono più (auto cambiate, cursore «Dimensione ruote» mosso) si buttano, se no la memoria della scheda video cresce a ogni prova */
  function sfoltisci(){ for(const [k,I] of gomme) if(!I.count){ via(I); gomme.delete(k); }
    for(const [k,c] of cerchi) if(!c[0].opaco.count&&!c[1].opaco.count){ for(const l of c){ via(l.opaco); via(l.lucido); } cerchi.delete(k); } }
  const metti=(I,W)=>{ if(I.count<max) I.setMatrixAt(I.count++,W); };
  bordi(gomma,0); spancia(gomma);
  let liscio=false; const lisce=si=>{ liscio=si; for(const c of cerchi.values()) for(const l of c) liscia(l.lucido.geometry,si); };      // canale dei cerchi satinati (lucido.js); vale anche per i cerchi che arrivano dopo
  /* modelli: le auto raggruppate (M.ruote), solo quelle visibili. Va chiamata dopo la posa di tutte le auto */
  function aggiorna(modelli){
    veli.aggiorna(modelli);      // il disco sfumato davanti alle razze quando la ruota va forte (velo.js)
    for(const I of gruppo.children) I.count=0;
    for(const M of modelli){ if(!M.ruote||!M.g.visible) continue;
      M.wheels.forEach((w,i)=>{ if(!w.hold.visible) return;
        if(i===0) w.spin.updateWorldMatrix(true,false); else w.hold.updateWorldMatrix(false,true);      // la prima ruota aggiorna anche auto e inclinazione, le altre solo sé stesse
        const A=M.ruote[i<2?0:1], W=w.spin.matrixWorld;
        const cor=w.corsa&&A.gomC, kg=cor?A.kg+' corsa':A.kg; let g=gomme.get(kg); if(!g){ g=copie(cor?A.gomC:A.gom,gomma,true); gomme.set(kg,g); }      // forme prese dalla prima auto con quella misura: sono uguali su tutte
        let c=cerchi.get(A.kc); if(!c){ c=A.cer.map(q=>({opaco:copie(q.opaco,mat.opaco,true),lucido:copie(q.lucido,mat.metallo,false)})); cerchi.set(A.kc,c); lisce(liscio); }
        const l=c[i%2], {piano:pn,mossa:ms}=g.geometry.attributes, k=g.count, v=w.piano; if(k<max){ for(let q=0;q<4;q++) pn.array[k*4+q]=v?v[q]:0; ms.array[k*2]=v?v[4]:0; ms.array[k*2+1]=v?v[5]:0; pn.needsUpdate=ms.needsUpdate=true; } metti(g,W); metti(l.opaco,W); metti(l.lucido,W); }); }
    for(const I of gruppo.children){ I.visible=I.count>0; if(I.visible) I.instanceMatrix.needsUpdate=true; }
    if(gomme.size>16||cerchi.size>16) sfoltisci();
  }
  return {gruppo,lisce,veli:veli.gruppo,aggiorna,preparaVeli:veli.aggiorna,mats:[mat.opaco,mat.metallo,veli.mat,gomma]};
}
