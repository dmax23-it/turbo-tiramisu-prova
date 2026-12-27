/* =====================================================================
   VERNICE: il carattere delle scritte dipinte nel mondo (27 dicembre 2026): numeri di gara e nomi sulle auto, piazzole, cartelli di staccata, scritte dei salti sull'asfalto.
   Lo disegna css/hud/genera_font.py. Prima si chiedeva Barlow Condensed, che nella gara non veniva mai caricato: usciva un carattere diverso su ogni computer.
   Si dichiara qui e non in un CSS, perché queste scritte servono anche ai menu, che caricano altri fogli di stile.
   Una tela non aspetta i caratteri: se non c'è ancora, disegna con uno qualsiasi. Quindi chi importa questo modulo parte quando il file è arrivato (al massimo 3 secondi, poi si va avanti lo stesso).
   ===================================================================== */
const f=new FontFace('Vernice',`url(${new URL('../css/hud/vernice.ttf',import.meta.url)})`);
await Promise.race([f.load().then(()=>document.fonts.add(f)).catch(()=>{}),new Promise(ok=>setTimeout(ok,3000))]);
export const vernice=px=>`${px}px Vernice,sans-serif`;      // da dare a x.font
