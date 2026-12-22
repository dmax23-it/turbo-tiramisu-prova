/* =====================================================================
   STERZO COI TASTI (tastiera e telefono). La levetta del controller dosa da sola; un tasto sa dire solo «tutto» o «niente», e «tutto» di colpo
   a 100 km/h fa scodare l'auto a destra e a sinistra. Qui il tasto diventa una levetta finta che si muove nel tempo: un colpetto dà una correzione
   piccola, tenendo premuto si arriva a fondo. La fisica non c'entra: riceve un comando tra 0 e 1, come dal controller, che qui non passa.
   ===================================================================== */
export const TASTI={sale:0.35, torna:0.12, fondo:0.6};      // secondi per arrivare a fondo; secondi per tornare dritto; quanto sterza al massimo a 100 km/h (da fermo sempre tutto)
let leva=0;                                                 // la levetta finta: −1 destra … +1 sinistra
export function sterzoTasti(verso,dt,car){
  const vel=Math.hypot(car.vx,car.vy);
  if(!verso) leva=TASTI.torna>0?Math.sign(leva)*Math.max(0,Math.abs(leva)-dt/TASTI.torna):0;
  else{ if(leva*verso<0) leva=0;                            // cambi lato: si riparte dal centro, senza aspettare il ritorno
    leva=TASTI.sale>0?verso*Math.min(1,Math.abs(leva)+dt/TASTI.sale):verso; }
  if(!leva) return 0;
  /* CONTROSTERZO: se l'auto è di traverso (oltre 5°, pieno a 12°) e sterzi dalla parte giusta per raddrizzarla, serve tutto lo sterzo e subito: niente tetto né attesa */
  const trav=vel>3?Math.atan2(car.vy*Math.cos(car.h)-car.vx*Math.sin(car.h),car.vx*Math.cos(car.h)+car.vy*Math.sin(car.h)):0;
  const salva=trav*verso>0&&Math.abs(trav)<1.8?Math.min(1,Math.max(0,(Math.abs(trav)-0.087)/0.122)):0;
  const tetto=1-(1-TASTI.fondo)*Math.min(1,vel/27.8), dolce=TASTI.sale>0?Math.abs(leva)**1.5:Math.abs(leva);      // 1.5: i primi istanti contano poco, così il colpetto è fine
  return Math.sign(leva)*(dolce*tetto+(1-dolce*tetto)*salva);
}
