import { materialiRuote } from './carrozzeria.js';

/* =====================================================================
   LE RUOTE DI TUTTE LE AUTO, INSIEME (Tre Dino, voce 30, 19 dicembre 2026)
   Prima ogni ruota erano tre pezzi (gomma, cerchio opaco, cerchio lucido) più l'ombra della gomma: 16 ordini di disegno per auto, 128 in gara con 8 auto.
   Ma la gomma è la stessa per tutte, e un cerchio dello stesso modello è uguale su ogni auto (cambia solo se sta a destra o a sinistra, allo specchio).
   Allora ogni forma si consegna UNA volta, con l'elenco delle posizioni (InstancedMesh, «copie»): la scheda video la ripete dove serve.
   - gomma: una copia per ruota, di tutte le auto, e fa ombra come prima;
   - cerchi: per ogni modello di cerchio e per ogni lato, un pezzo opaco e uno lucido.
   Con 8 auto e lo stesso cerchio: 1 + 1 (ombra) + 4 = 6 ordini al posto di 128.
   La posa di ogni ruota (sterzo, camber, rotazione, misura) resta nei gruppi di carrozzeria.js e la calcola poseCar() come sempre:
   qui si copia soltanto la sua posizione finale nel mondo. Il fantasma e il garage hanno ancora le ruote loro.
   ===================================================================== */

export function creaRuote(T,R,max){
  const gruppo=new T.Group(), mat=materialiRuote(R), cerchi=new Map(); let gomme=null;
  const copie=(geo,m,ombra)=>{ const I=new T.InstancedMesh(geo,m,max); I.count=0; I.visible=false; I.castShadow=ombra; I.frustumCulled=false;      // le copie stanno ovunque: le auto lontane le ha già tolte vista3d.js
    gruppo.add(I); return I; };
  /* modelli: le auto raggruppate (M.ruote), solo quelle visibili. Va chiamata dopo la posa di tutte le auto */
  function aggiorna(modelli){
    const usati=new Set();
    if(gomme) gomme.count=0; for(const c of cerchi.values()) for(const l of c) l.opaco.count=l.lucido.count=0;
    for(const M of modelli){ if(!M.ruote||!M.g.visible) continue;
      if(!gomme) gomme=copie(M.ruote.gom,mat.opaco,true);
      let c=cerchi.get(M.cerchio); if(!c){ c=M.ruote.cer.map(q=>({opaco:copie(q.opaco,mat.opaco,false),lucido:copie(q.lucido,mat.metallo,false)})); cerchi.set(M.cerchio,c); }      // forme prese dalla prima auto con quel cerchio: sono uguali su tutte
      usati.add(c);
      M.wheels.forEach((w,i)=>{ if(!w.hold.visible||gomme.count>=max) return;
        if(i===0) w.spin.updateWorldMatrix(true,false); else w.hold.updateWorldMatrix(false,true);      // la prima ruota aggiorna anche auto e inclinazione, le altre solo sé stesse
        const W=w.spin.matrixWorld, l=c[i%2]; gomme.setMatrixAt(gomme.count++,W); l.opaco.setMatrixAt(l.opaco.count++,W); l.lucido.setMatrixAt(l.lucido.count++,W); }); }
    for(const I of gruppo.children){ I.visible=I.count>0; if(I.visible) I.instanceMatrix.needsUpdate=true; }
  }
  return {gruppo,aggiorna,mats:[mat.opaco,mat.metallo]};
}
