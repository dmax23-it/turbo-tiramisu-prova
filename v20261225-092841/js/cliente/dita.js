/* I GESTI SULLE ANTEPRIME DEL PILOTA, uguali nell'editor e nella foto (Lorenzo, 25 dicembre 2026: «zoomando e muovendo», poi «da tutti i computer e browser, mouse e trackpad, controller compresi»).
   Dita: una trascina, due allargano e spostano insieme, due tocchi rimettono a posto.
   Mouse: trascina, rotella = zoom, tasto destro, centrale o Maiuscole = sposta, doppio clic = a posto.
   Trackpad: pizzico = zoom, due dita che scorrono = sposta.
   Tastiera: + e − zoom, Maiuscole con le frecce sposta, Q ed E girano, 0 a posto.
   Controller: levetta destra gira e alza, grilletti = zoom, LB tenuto con la levetta destra sposta, levetta destra premuta = a posto.
   Tutto in frazioni del riquadro, così vale per ogni schermo. x e y di «stringi» partono dal centro: si ingrandisce il punto sotto le dita, non il centro. */
const pad = () => { try { return [...(window.__ttPad ? window.__ttPad() : navigator.getGamepads?.() || [])].find(p => p && p.connected !== false) || null; } catch (e) { return null; } };
export function aiuto() { return pad() ? 'Levetta destra: gira. Grilletti: zoom. LB e levetta destra: sposta. Premi la levetta destra: a posto.' : matchMedia('(pointer:coarse)').matches ? 'Un dito gira, due dita zoomano e spostano, due tocchi rimettono a posto.' : 'Trascina per girare. Rotella o pizzico: zoom. Tasto destro o due dita: sposta. Da tastiera: + e −, Q ed E, Maiuscole con le frecce, 0 a posto.'; }
export function gesti(V, { trascina, stringi, sposta, azzera }) {
  const dita = new Map(), via = new AbortController(), su = (o, n, f, x = {}) => o.addEventListener(n, f, { signal: via.signal, ...x }); let mosso = 0, ultimo = 0, destro = false;
  const mezzo = () => { const L = [...dita.values()], [a, b] = L; return L.length < 2 ? null : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1]))]; };
  const da = (x, y) => { const q = V.getBoundingClientRect(); return [(x - q.left) / q.width - .5, (y - q.top) / q.height - .5, q.width, q.height]; };
  su(V, 'pointerdown', e => { if (e.target.closest('button') || dita.size > 1) return; if (!dita.size) mosso = 0; else mosso = 99; destro = e.button > 0 || e.shiftKey || e.ctrlKey; dita.set(e.pointerId, [e.clientX, e.clientY]); try { V.setPointerCapture(e.pointerId); } catch (x) { /* puntatore già andato via */ } });
  su(V, 'pointermove', e => { const p = dita.get(e.pointerId); if (!p) return; const m = mezzo(), dx = e.clientX - p[0], dy = e.clientY - p[1], [, , w, h] = da(0, 0); mosso += Math.abs(dx) + Math.abs(dy); dita.set(e.pointerId, [e.clientX, e.clientY]);
    if (m) { const n = mezzo(), [x, y] = da(n[0], n[1]); sposta((n[0] - m[0]) / w, (n[1] - m[1]) / h); stringi(n[2] / m[2], x, y); } else if (destro) sposta(dx / w, dy / h); else trascina(dx, dy, w, h); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) su(V, n, e => { if (!dita.delete(e.pointerId) || dita.size) return; const t = performance.now(); if (n === 'pointerup' && mosso < 8 && !destro) { if (t - ultimo < 350) { azzera(); ultimo = 0; } else ultimo = t; } else ultimo = 0; });
  su(V, 'contextmenu', e => e.preventDefault()); su(V, 'mousedown', e => { if (e.button === 1) e.preventDefault(); });      /* il tasto centrale su Windows farebbe partire lo scorrimento automatico */
  /* ROTELLA O TRACKPAD? Il browser manda lo stesso evento. La rotella va a scatti (righe intere su Firefox, multipli di 120 sugli altri), il trackpad a passi fini e anche di lato. Si decide al primo evento e vale finché il gesto dura.
     deltaMode si legge per primo: Firefox dice «righe» solo a chi lo chiede prima dei numeri */
  let quando = -1e9, ruota = false;
  su(V, 'wheel', e => { e.preventDefault(); const righe = e.deltaMode, dx = e.deltaX, dy = e.deltaY, t = performance.now(), wd = Math.abs(e.wheelDeltaY || 0), [x, y, w, h] = da(e.clientX, e.clientY), a = Math.abs(dy); if (!dx && !dy) return;      /* eventi vuoti: a inizio e fine gesto, non dicono chi li manda */
    if (t - quando > 250) ruota = righe !== 0 || !dx && (wd > 0 && wd % 120 === 0 && wd !== 3 * a || a >= 100 && Number.isInteger(dy)); quando = t; const u = righe === 1 ? 33 : righe === 2 ? 300 : 1;
    if (e.ctrlKey || e.metaKey) stringi(Math.exp(-Math.max(-60, Math.min(60, dy * u)) * (ruota ? .003 : .012)), x, y);      /* ctrlKey senza rotella = pizzico sul trackpad in Chrome, Edge e Firefox: passi piccolissimi */
    else if (ruota && !e.shiftKey) stringi(Math.exp(-Math.max(-60, Math.min(60, dy * u)) * .003), x, y); else sposta(-(dx || (e.shiftKey ? dy : 0)) * u / w, e.shiftKey ? 0 : -dy * u / h); }, { passive: false });
  /* Safari sul Mac manda il pizzico con eventi tutti suoi. Su iPhone arrivano insieme alle dita, già contate sopra: lì si ferma solo lo zoom della pagina */
  let scala = 1; su(V, 'gesturestart', e => { e.preventDefault(); scala = 1; }, { passive: false }); su(V, 'gesturechange', e => { e.preventDefault(); if (dita.size || !(e.scale > 0)) return; const [x, y] = da(e.clientX, e.clientY); stringi(e.scale / scala, x, y); scala = e.scale; }, { passive: false }); su(V, 'gestureend', e => e.preventDefault(), { passive: false });
  /* restituisce vero se il tasto era per l'anteprima. Ctrl e Cmd restano al browser (zoom della pagina) */
  function tasto(e) { if (e.ctrlKey || e.metaKey || e.altKey || e.target.type === 'text') return false; const k = e.key, f = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    if (k === '+' || k === '=') stringi(1.15, 0, 0); else if (k === '-' || k === '_' || k === '−') stringi(1 / 1.15, 0, 0); else if (k === '0') azzera(); else if (/^[qe]$/i.test(k)) { const [, , w, h] = da(0, 0); trascina(/q/i.test(k) ? -16 : 16, 0, w, h); } else if (f && e.shiftKey) sposta(-f[0] * .04, -f[1] * .04); else return false; e.preventDefault(); return true; }
  /* il controller si legge a ogni immagine: a scatti di 70 ms, come per i menu, la vista andrebbe a singhiozzo. Levette e grilletti solo con la disposizione standard: altrove i numeri cambiano posto e la vista scapperebbe da sola */
  let t0 = 0, r3 = true; function leva(t) { if (via.signal.aborted) return; requestAnimationFrame(leva); const dt = Math.min(.05, (t - t0) / 1000); t0 = t; const p = pad(); if (!p || p.mapping !== 'standard' || document.hidden) return;
    const l = v => Math.abs(v || 0) < .18 ? 0 : (v - Math.sign(v) * .18) / .82, g = i => { const v = p.buttons[i]?.value || 0; return v < .08 ? 0 : v; }, x = l(p.axes[2]), y = l(p.axes[3]), z = g(7) - g(6), giu = !!p.buttons[11]?.pressed, [, , w, h] = da(0, 0);
    if (x || y) { if (p.buttons[4]?.pressed) sposta(-x * dt * .7, -y * dt * .7); else trascina(x * dt * 260, -y * dt * 200, w, h); } if (z) stringi(Math.exp(z * dt * 1.4), 0, 0); if (giu && !r3) azzera(); r3 = giu; }
  requestAnimationFrame(leva);
  return { tasto, chiudi: () => via.abort() };
}
