/* RUOTE VERE (regola di Lorenzo del 21 dicembre 2026). Ogni auto monta le gomme della sua misura di serie (C.gomme in parametri.js), ingrandite dal cursore
   «Dimensione ruote» (ws) in diametro E larghezza. La larghezza: a ws = 1,5 l'auto ruote comprese è larga 1,35 volte quella vera (C.largaVera).
   La faccia INTERNA della gomma sta ferma per ogni ws: zi = 1,35·larga/2 − 1,5·gomma. Così, ingrandendo, la gomma cresce verso fuori e non entra mai nella scocca,
   che non si stringe né si deforma per farle posto. dT = carreggiata del cursore meno quella del modello: sposta le ruote insieme ai fianchi della scocca.
   Per assale [davanti, dietro]: w larghezza, r raggio esterno, rc raggio del cerchio (metri veri); R, Wd, z = raggio, larghezza e centro della ruota disegnata.
   Sta in un file suo perché la leggono sia carrozzeria.js sia forme2.js, che sta sotto */
export const LARGA_K=1.35, RUOTE_RIF=1.5;
export function misureRuote(C,ws){
  return [0,1].map(i=>{ const [l,sp,poll]=C.gomme[i]||C.gomme[0], w=l/1000, rc=poll*0.0127, r=rc+w*sp/100, zi=LARGA_K*C.largaVera/2-RUOTE_RIF*w+(C.dT||0)/2;
    return {w,r,rc,zi,R:r*ws,Wd:w*ws,z:zi+w*ws/2}; }); }
