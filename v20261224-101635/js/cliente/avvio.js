/* =====================================================================
   AVVIO DEL GIOCO CLIENTE (gara.html). Tre cose, in quest'ordine, prima che parta il gioco:
   1. SALVATAGGI SEPARATI. gara.html e il banco (index.html) stanno sullo stesso indirizzo, quindi vedono lo stesso salvataggio del browser.
      Qui il gioco cliente lascia arrivare al salvataggio vero SOLO le sue chiavi («tt.»). Tutte le altre (quelle del banco: «banco.ultimo.v1»,
      assetti, auto salvate…) restano in una memoria che sparisce chiudendo la pagina: il banco non legge le regolazioni del cliente e viceversa.
      Così il gioco cliente parte sempre dallo stile e dall'assetto di serie, e non sporca mai quello che Lorenzo regola nel banco.
   2. CONTROLLER. Nel banco la croce cambia modello di guida, Vista registra e X segna: nel gioco cliente no. Il gioco riceve il controller
      con quei tasti spenti; i menu del cliente leggono quello vero (window.__ttPad).
   3. IL GIOCO. Prende l'HTML del banco (index.html) e lo mette nella pagina, nascosto dove serve (css/gara.css): i moduli del gioco
      trovano tutti i loro elementi, cursori compresi, e girano identici. Poi accende il gioco (main.js) e sopra la corsa (corsa.js).
   ===================================================================== */
{
  const S = Storage.prototype, get = S.getItem, set = S.setItem, rem = S.removeItem, MEM = new Map();
  const mia = k => typeof k === 'string' && k.startsWith('tt.');
  S.getItem = function (k) { return mia(k) ? get.call(this, k) : (MEM.has(k) ? MEM.get(k) : null); };
  S.setItem = function (k, v) { if (mia(k)) set.call(this, k, v); else MEM.set(k, String(v)); };
  S.removeItem = function (k) { if (mia(k)) rem.call(this, k); else MEM.delete(k); };
}
{
  const vero = navigator.getGamepads ? navigator.getGamepads.bind(navigator) : () => [];
  const SPENTI = [2, 8, 13, 14, 15];      // X segna, Vista registra, croce sinistra/destra = modello di guida, croce giù = replay col cambio manuale: roba da banco
  const muto = { pressed: false, touched: false, value: 0 };
  const maschera = g => g && ({ id: g.id, index: g.index, connected: g.connected, mapping: g.mapping, timestamp: g.timestamp, axes: g.axes,
    buttons: [...g.buttons].map((b, i) => SPENTI.includes(i) ? muto : b), vibrationActuator: g.vibrationActuator });
  window.__ttPad = () => { try { return [...vero()]; } catch (e) { return []; } };
  try { navigator.getGamepads = () => window.__ttPad().map(maschera); } catch (e) { /* browser che non lo permette: pazienza, il menu del cliente legge comunque il vero */ }
}
/* TASTI: nel banco ci sono decine di scorciatoie da sviluppatore (modello di guida, prestazioni, replay, telemetria). Al giocatore arrivano solo quelle scritte in Impostazioni, Comandi */
const BUONI = /^(Arrow|Key[WASDQRXMIEZ]$|Space$|Escape$|Enter$|Tab$|Shift)/;
addEventListener('keydown', e => { if (!BUONI.test(e.code) && !e.metaKey && !e.ctrlKey) e.stopImmediatePropagation(); }, { capture: true });
const html = await (await fetch('index.html')).text();
const doc = new DOMParser().parseFromString(html, 'text/html');
const banco = document.getElementById('banco');
for (const el of doc.body.children) if (el.tagName !== 'SCRIPT') banco.append(document.importNode(el, true));
document.body.classList.add('solo');          // il banco «a pannello chiuso»: la pista prende tutta la finestra
await import('../main.js');
await import('./corsa.js');
