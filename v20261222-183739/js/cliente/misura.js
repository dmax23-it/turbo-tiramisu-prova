/* =====================================================================
   MISURATORE PER IL TELEFONO (solo con gioco.html?misura=1).
   Sul telefono non c'è il tasto P del banco: questo riquadro mostra in un angolo le immagini al secondo, il fotogramma
   peggiore dell'ultimo secondo, il livello di qualità scelto dal gioco e quanti punti disegna per ogni punto dello schermo.
   Serve a capire se lo «sfuocato» è la risoluzione abbassata dalla qualità automatica e se gli «scatti» sono pochi
   fotogrammi al secondo (per esempio il risparmio energetico, che su iPhone blocca a 30) o fotogrammi lenti isolati.
   Non tocca il gioco: legge soltanto.
   ===================================================================== */
import { qual } from '../prestazioni.js';
import { stato } from '../stato.js';

export function accendiMisuratore() {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;right:max(6px,env(safe-area-inset-right));top:max(6px,env(safe-area-inset-top));z-index:99999;' +
    'background:rgba(0,0,0,.72);color:#fff;font:600 12px/1.35 ui-monospace,Menlo,monospace;padding:6px 8px;border-radius:6px;pointer-events:none;white-space:pre';
  document.body.appendChild(box);
  let n = 0, t0 = performance.now(), prima = t0, peggiore = 0;
  function giro(now) {
    const dt = now - prima; prima = now; n++; if (dt > peggiore) peggiore = dt;
    if (now - t0 >= 1000) {
      const fps = 1000 * n / (now - t0);
      const cv = document.querySelector('canvas');
      box.textContent =
        `${fps.toFixed(0)} img/s · peggiore ${peggiore.toFixed(0)} ms\n` +
        `qualità ${qual.scelta}→${qual.ora}${qual.fermo ? ' (ferma)' : ''}\n` +
        `punti ${Math.min(stato.dprMax, devicePixelRatio || 1)} su ${devicePixelRatio}` +
        (cv ? `\ntela ${cv.width}×${cv.height}` : '');
      n = 0; t0 = now; peggiore = 0;
    }
    requestAnimationFrame(giro);
  }
  requestAnimationFrame(giro);
}
