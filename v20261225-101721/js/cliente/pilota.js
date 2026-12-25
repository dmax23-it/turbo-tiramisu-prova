/* =====================================================================
   IL PILOTA DEL GIOCATORE (scelta di Lorenzo, 25 dicembre 2026): solo estetica. Non tocca fisica, tempi né avversari, e in gara non si vede:
   sta nella polaroid appesa nei menu, sullo scontrino e nella classifica del campionato.
   COSA SI SALVA: tt.pilota = {chi: 'guido' | … | 'mio', mio: la riga di scelte del pilota fatto da te, foto: le sue tre facce e la figura intera}
   Le foto si scattano una volta sola, quando salvi: così lo scontrino e la classifica mostrano un'immagine e non serve altro 3D.
   Il generatore e lo studio fotografico si caricano solo aprendo «Fattelo da solo»: chi non lo usa non aspetta niente.
   ===================================================================== */
import { leggi, scrivi } from './ordine.js';

const DOVE = new URL('../../abbozzi/trattoria-viva/piloti/', import.meta.url).href;
/* battute: g = vince, p = secondo o terzo, m = a metà, u = ultimo, t = prova a tempo */
export const SQUADRA = {
  guido: { nome: 'Guido Stig', corto: 'Guido', fa: 'Collaudatore', detto: 'Mah.', b: { g: 'Mah. Si poteva fare meglio.', p: 'Mah. Colpa del vento.', m: 'Mah. Stavo studiando gli altri.', u: 'Gomme fredde.', t: 'Mah. Era un giro di prova.' } },
  edi: { nome: 'Edi Lizio', corto: 'Edi', fa: 'Costruisce le piste', detto: 'Raggio in metri, prego.', b: { g: 'La pista era fatta bene.', p: 'Mancavano due metri di raggio.', m: 'Metà classifica: misurata.', u: 'La curva era fuori progetto.', t: 'Prendo nota. In metri.' } },
  pinin: { nome: 'Pininfecoladipatate', corto: 'Pinin', fa: 'Disegna le auto', detto: 'Non smusa. Si inchina.', b: { g: 'Bella davanti, bella dietro.', p: 'Secondi si è più fotografati.', m: 'Nel traffico, ma con stile.', u: 'Da dietro si ammira la linea.', t: 'Il ciuffo ha tenuto.' } },
  dino: { nome: 'Tre Dino', corto: 'Dino', fa: 'Fa girare il 3D', detto: 'Quanto costa? In millisecondi.', b: { g: 'Vinto. E senza sprechi.', p: 'Ho risparmiato sull\'ultimo giro.', m: 'Il gas costa.', u: 'Braccia corte, sterzo lontano.', t: 'Ogni millesimo l\'ho pagato io.' } },
  menu: { nome: 'Menù Fisso', corto: 'Menù', fa: 'Serve le schermate', detto: 'Quanti tocchi per essere in pista?', b: { g: 'Il signore è servito.', p: 'Gradisce un bis?', m: 'Il tavolo era affollato.', u: 'La cucina è in ritardo.', t: 'Tempo di cottura: perfetto.' } },
  giro: { nome: 'Giro di Do', corto: 'Giro', fa: 'Suona e strombazza', detto: 'Il solista è il motore.', b: { g: 'Bis! Bis!', p: 'Seconda voce, ma intonata.', m: 'Facevo il coro.', u: 'Ero fuori tempo.', t: 'Un quarto di battuta in meno.' } },
  tito: { nome: 'Tito Lone', corto: 'Tito Lone', fa: 'Lo dice a tutti', detto: 'CLAMOROSO!', b: { g: 'CLAMOROSO: HA VINTO!', p: 'CLAMOROSO: QUASI!', m: 'CLAMOROSO: C\'ERA ANCHE LUI!', u: 'ULTIMO! CLAMOROSO LO STESSO!', t: 'GIRO SHOCK! LEGGI TUTTO!' } },
  al: { nome: 'Al Muretto', corto: 'Al', fa: 'Capo ingegnere', detto: 'Io sto al muretto. Tu guida.', no: true },
};
const DISERIE = 'guido', mio = () => { const d = leggi('pilota', {}); return d && d.mio && d.foto && typeof d.foto.serio === 'string' && d.foto.serio.startsWith('data:image/') ? d : null; };
export function chi() { const d = leggi('pilota', {}) || {}; if (d.chi === 'mio' && mio()) return 'mio'; return Object.hasOwn(SQUADRA, d.chi) && !SQUADRA[d.chi].no ? d.chi : DISERIE; }
export const nomePilota = (k = chi()) => k === 'mio' ? 'Il tuo pilota' : SQUADRA[k].nome;
export const cortoPilota = (k = chi()) => k === 'mio' ? 'Il tuo' : SQUADRA[k].corto;
/* umore: 'serio' è la faccia di tutti i giorni (polaroid, classifica); all'arrivo ce n'è una per posizione. VECCHIE: i salvataggi con tre facce sole */
const VECCHIE = { trionfo: 'riso', felicissimo: 'riso', felice: 'riso', normale: 'serio', deluso: 'broncio', disperato: 'broncio' };
export function faccia(umore = 'serio', k = chi()) { if (k !== 'mio') return DOVE + k + (umore === 'serio' ? '_testa.png' : `_${umore}.webp`); const f = mio().foto; for (const u of [umore, VECCHIE[umore]]) if (typeof f[u] === 'string' && f[u].startsWith('data:image/')) return f[u]; return f.serio; }
const figura = k => k === 'mio' ? (mio()?.foto.intero || '') : DOVE + k + '.png';
export const facciaRivale = nome => DOVE + 'rivale_' + nome.toLowerCase() + '.png';
/* primo, secondo e terzo festeggiano sempre meno, il quarto è normale, dal quinto si scende; l'ultimo piange, a meno che fossero in due o tre. A tempo: record = secondo gradino, nessun giro buono = deluso */
export const umoreDi = (gara, pos, n, record = false, buono = true) => !gara ? (record ? 'felicissimo' : buono ? 'normale' : 'deluso') : pos === n && n > 3 ? 'disperato' : ['trionfo', 'felicissimo', 'felice', 'normale'][pos - 1] || 'deluso';
/* la frase sullo scontrino: chi si è fatto il pilota da solo tiene quelle della trattoria */
export function battuta(gara, pos, n) { const k = chi(); if (k === 'mio') return ''; const b = SQUADRA[k].b; return '«' + (gara ? pos === 1 ? b.g : pos === n ? b.u : pos <= 3 ? b.p : b.m : b.t) + '»'; }

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const tasto = (t, f, c) => { const b = el('button', c, t); b.type = 'button'; b.onclick = f; return b; };
/* LA POLAROID: cartoncino con spessore, mai dritta e mai uguale alla vicina. v sceglie inclinazione e usura (css: .u0 quasi nuova, .u1 piega in diagonale, .u2 angolo ripiegato, .u3 spiegazzata) */
const STORTE = [3.2, -4.1, 2.2, -2.6, 4.6, -1.7, -3.4, 1.4, 2.8];
export function polaroid(src, nome = '', v = 0, alt = '') { const p = el('i', 'pol u' + [1, 3, 0, 2, 0, 1, 3, 0, 2][v % 9]), c = el('i', 'car'), i = el('img'); p.style.setProperty('--g', STORTE[v % 9] + 'deg'); if (src) i.src = src; i.alt = alt; c.append(i, el('span', '', nome)); p.append(c); return p; }
let aperto = false;
/* apre il foglio «Chi guida?». fatto(cambiato) */
export function apriPilota({ fatto, foto }) {      /* foto(foglio, scelte, {indietro}): lo studio fotografico, lo passa chi ha la scena 3D */
  if (aperto) return; aperto = true;
  const prima = chi(); let ora = prima, editor = null, chiuso = false;
  const F = el('div'); F.id = 'pilF'; const C = el('section'); C.setAttribute('role', 'dialog'); C.setAttribute('aria-modal', 'true'); C.setAttribute('aria-label', 'Chi guida?'); F.append(C);
  function scelta(messaggio) {
    editor?.chiudi(); editor = null; C.className = ''; const H = el('h1', '', 'Chi guida?'), R = el('div', 'pR'), S = el('p', 'pS'), B = el('div', 'pB'); S.setAttribute('role', 'status');
    const dico = k => { S.replaceChildren(); const s = SQUADRA[k]; if (k === 'mio') { S.append(el('b', '', 'Il tuo pilota. '), 'Fatto in casa. '); if (foto) S.append(tasto('Fai la foto', () => scatto(mio().mio, () => scelta()), 'scat')); S.append(tasto('Fanne uno nuovo', () => fai(null, true), 'scat')); } else S.append(el('b', '', s.nome + '. '), s.fa + '. ', el('q', '', s.detto)); };
    const carte = {}, ok = tasto('', () => chiudi(true), 'p'), rit = tasto('', () => fai()), agg = () => { for (const k in carte) carte[k].setAttribute('aria-pressed', k === ora); ok.textContent = ora === 'mio' ? 'Guida il tuo' : 'Guida ' + SQUADRA[ora].corto; rit.textContent = mio() ? 'Ritocca il tuo' : 'Fattelo da solo'; };
    for (const k of [...Object.keys(SQUADRA), 'mio']) {
      const c = tasto('', () => { if (k === 'mio' && !mio()) { fai(); return; } if (k !== 'mio' && SQUADRA[k].no) { dico(k); return; } ora = k; dico(k); agg(); }, 'pC'), f = figura(k), n = Object.keys(carte).length, nome = k === 'mio' ? (mio() ? 'Il tuo' : 'Fattelo da solo') : k === 'pinin' ? 'Pininfecola\u00addipatate' : SQUADRA[k].nome, foto = polaroid(f, nome, n);
      if (!f) foto.querySelector('img').replaceWith(el('em', '', '?')); c.append(foto); if (SQUADRA[k]?.no) c.classList.add('no'); carte[k] = c; R.append(c);
    }
    B.append(tasto('Annulla', () => chiudi(false)), rit, ok); agg(); messaggio ? S.textContent = messaggio : dico(ora);
    C.replaceChildren(H, R, S, B); carte[ora].focus({ preventScroll: true });
  }
  async function scatto(p, torna) {
    editor?.chiudi(); editor = null; C.className = 'fare'; C.replaceChildren(el('h1', '', 'Sorridi!'), el('p', 'pS', 'Si monta il set…'));
    try { const { controlla } = await import('./pilota_editor.js'), e = await foto(C, controlla(p), { indietro: torna }); if (chiuso) e.chiudi(); else editor = e; } catch (e) { console.error(e); if (!chiuso) scelta('La macchina fotografica non parte su questo dispositivo.'); }
  }
  async function fai(bozza, nuovo) {      /* nuovo = si riparte da un pilota a caso; quello salvato resta finché non premi Salva */
    C.className = 'fare'; C.replaceChildren(el('h1', '', 'Fattelo da solo'), el('p', 'pS', 'Arriva la creta…'));
    try { const { apriEditor } = await import('./pilota_editor.js'); if (chiuso) return;
      editor?.chiudi(); editor = apriEditor(C, bozza || (nuovo ? null : mio()?.mio), { foto: foto && (p => scatto(p, () => fai(p))), annulla: () => scelta(), salva: (p, foto) => { const d = { chi: ora, mio: p, foto }; if (scrivi('pilota', d)) { ora = 'mio'; salvato = true; scelta(); } else scelta('Il browser non lascia salvare: il tuo pilota non si può tenere.'); } });
    } catch (e) { console.error(e); if (!chiuso) scelta('Il 3D non parte su questo dispositivo. La squadra però c\'è.'); }
  }
  let salvato = false;
  function chiudi(si) { if (chiuso) return; chiuso = true; editor?.chiudi(); clearInterval(timer); removeEventListener('keydown', tasti, true); F.remove(); aperto = false; if (si) scrivi('pilota', { ...(leggi('pilota', {}) || {}), chi: ora }); fatto(si && (ora !== prima || salvato) || salvato); }
  const indietro = () => editor?.torna ? editor.torna() : editor ? scelta() : chiudi(false);
  /* con il foglio aperto i tasti sono suoi: le frecce non devono cambiare auto o pista dietro */
  const vivi = () => [...F.querySelectorAll('button,input')].filter(b => b.offsetWidth);
  function vai(dx, dy) { const Q = vivi(), io = document.activeElement; if (!Q.includes(io)) { Q[0]?.focus(); return; } const m = b => { const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, [x, y] = m(io); let meglio = null, d = 1e9; for (const b of Q) { if (b === io) continue; const [u, v] = m(b), a = (u - x) * dx + (v - y) * dy, l = Math.abs((u - x) * dy) + Math.abs((v - y) * dx); if (a > 4 && a + l * 2.2 < d) { d = a + l * 2.2; meglio = b; } } if (meglio) { meglio.focus({ preventScroll: true }); meglio.scrollIntoView({ block: 'nearest' }); } }
  function tasti(e) { e.stopImmediatePropagation(); if (e.key === 'Escape') { e.preventDefault(); indietro(); return; } if (editor?.tasto?.(e)) return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || e.target.type === 'range' && d[0] || e.target.type === 'text' && d[0]) return; e.preventDefault(); vai(...d); }
  addEventListener('keydown', tasti, true);
  /* controller: croce o levetta scelgono, destra e sinistra muovono il cursore, A preme, B torna */
  let era = 255, conta = 0; const timer = setInterval(() => { const p = (window.__ttPad ? window.__ttPad() : navigator.getGamepads ? [...navigator.getGamepads()] : []).find(p => p && p.connected !== false); if (!p) return; const b = i => p.buttons[i]?.pressed, [x = 0, y = 0] = p.axes, q = (b(0) ? 1 : 0) | (b(12) || y < -.6 ? 2 : 0) | (b(13) || y > .6 ? 4 : 0) | (b(14) || x < -.6 ? 8 : 0) | (b(15) || x > .6 ? 16 : 0) | (b(1) ? 32 : 0), nuovi = q & ~era; conta = q === era ? conta + 1 : 0; era = q; const r = conta > 6 ? q : nuovi, i = document.activeElement;
    if (r & 2) vai(0, -1); if (r & 4) vai(0, 1); if (r & 24) { const s = r & 16 ? 1 : -1; if (i?.type === 'range') { i.value = +i.value + s * .05; i.dispatchEvent(new Event('input', { bubbles: true })); } else vai(s, 0); } if (nuovi & 32) indietro(); else if (nuovi & 1 && i?.tagName === 'BUTTON' && F.contains(i)) i.click(); }, 70);
  document.body.append(F); scelta();
}
