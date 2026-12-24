/* =====================================================================
   L'ASSETTO DEL GIOCATORE: un foglio solo, usato nel Garage dei menu e in pausa nella prova a tempo.
   Decisioni di Lorenzo (22 dicembre 2026): le voci principali in vista con una frase semplice, le altre divise per gruppi, di serie, salvataggio col nome
   e un codice da copiare. In gara non si tocca; nella prova a tempo sì, ma il giro in cui lo cambi non vale.
   COSA SI SALVA: solo le differenze dal valore di serie dell'auto, {chiave: valore}. Così, se un domani l'assetto di serie migliora, chi non ha toccato una voce prende quella nuova.
   tt.assetti = {auto: differenze in uso} · tt.salvati = [{nome, auto, v}] · tt.gomme = {auto: tipo di gomma}
   Qui non si tocca la fisica: in pista i valori passano dai cursori veri del banco (ponte.js, metteAssetto).
   ===================================================================== */
import { leggi, scrivi } from './ordine.js';
import { DEF, CARS, carPreset, fabbrica } from '../parametri.js';
import { BATTISTRADA } from '../gomme.js';

const v1 = (n, d = 1) => n.toFixed(d).replace('.', ','), kN = v => Math.round(v / 1000) + ' kN/m', gr = v => v1(v) + '°', pc = v => Math.round(v * 100) + ' %';
/* [chiave, nome, minimo, massimo, passo, scritta, frase, 'x' = minimo e massimo sono moltiplicatori del valore di serie] */
const VOCI = [
  ['springF', 'Molle davanti', .3, 3, 1000, kN, 'Più dure: muso più fermo, meno presa davanti.', 'x'],
  ['springR', 'Molle dietro', .3, 3, 1000, kN, 'Più dure: coda più pronta, meno presa dietro.', 'x'],
  ['dampF', 'Ammortizzatori davanti', .2, 3, 100, v => Math.round(v) + ' N·s/m', 'Frenano il movimento delle molle davanti.', 'x'],
  ['dampR', 'Ammortizzatori dietro', .2, 3, 100, v => Math.round(v) + ' N·s/m', 'Frenano il movimento delle molle dietro.', 'x'],
  ['ammEst', 'Ammortizzatori in estensione', .3, 3, .05, v => '× ' + v1(v, 2), 'Quanto frenano la ruota che torna giù. Vale davanti e dietro.', 'x'],
  ['bsLF', 'Tamponi davanti: lunghezza', .4, 2.5, .005, v => Math.round(v * 1000) + ' mm', 'La gomma a fine corsa. Lunghi: toccano prima, ma dolci.', 'x'],
  ['bsLR', 'Tamponi dietro: lunghezza', .4, 2.5, .005, v => Math.round(v * 1000) + ' mm', 'Come davanti, per la coda.', 'x'],
  ['bsKF', 'Tamponi davanti: durezza', .3, 3, 5000, v => Math.round(v / 1000) + ' N/mm', 'Duri: la botta arriva secca.', 'x'],
  ['bsKR', 'Tamponi dietro: durezza', .3, 3, 5000, v => Math.round(v / 1000) + ' N/mm', 'Come davanti, per la coda.', 'x'],
  ['clr', 'Altezza da terra', .06, .6, .01, v => Math.round(v * 100) + ' cm', 'Bassa: si corica meno, ma tocca sulle buche.'],
  ['arbF', 'Barra antirollio davanti', 0, 120000, 1000, v => v1(v / 1000, 0) + ' kNm', 'Più dura: tende ad andare larga.'],
  ['arbR', 'Barra antirollio dietro', 0, 120000, 1000, v => v1(v / 1000, 0) + ' kNm', 'Più dura: la coda gira prima.'],
  ['bias', 'Freni: quanto davanti', .3, .85, .01, v => pc(v) + ' davanti', 'Più davanti: stabile ma dritta. Più dietro: gira, e ti gira.'],
  ['brkP', 'Potenza dei freni', .4, 3, .05, v => v1(v, 2) + ' g', 'Quanto mordono a pedale a fondo.'],
  ['rFin', 'Rapporti del cambio', .6, 1.7, .05, v => v1(v, 2), 'Più corti: scatta. Più lunghi: velocità massima.', 'x'],
  ['camF', 'Campanatura davanti', -8, 3, .1, gr, 'Negativa: ruote inclinate in dentro, più presa in curva.'],
  ['camR', 'Campanatura dietro', -8, 3, .1, gr, 'Come davanti, per la coda.'],
  ['convF', 'Convergenza davanti', -2, 2, .05, v => v1(v, 2) + '°', 'Punte delle ruote in dentro o in fuori.'],
  ['convR', 'Convergenza dietro', -2, 2, .05, v => v1(v, 2) + '°', 'In dentro: coda più calma.'],
  ['ack', 'Ackermann', -.5, 1.5, .05, pc, 'Quanto la ruota interna sterza più dell\'esterna.'],
  ['steerRate', 'Rapidità dello sterzo', .4, 2, .1, v => v1(v) + ' rad/s', 'Quanto in fretta girano le ruote quando sterzi.', 'x'],
  ['diffL', 'Differenziale: bloccaggio', 0, 1, .05, pc, 'Più bloccato: più spinta in uscita, più traverso.'],
  ['diffRil', 'Differenziale in rilascio', 0, 1, .05, pc, 'Quanto lavora quando togli il gas.'],
  ['alaF', 'Ala davanti', 0, 4, .02, v => v1(v, 2), 'Carico che cresce con la velocità.'],
  ['alaR', 'Ala dietro', 0, 4, .02, v => v1(v, 2), 'Come davanti: tiene ferma la coda sul veloce.'],
];
const V = Object.fromEntries(VOCI.map(v => [v[0], v]));
export const CHIAVI = VOCI.map(v => v[0]);
/* LE LINGUETTE. «Base» = le voci scelte da Lorenzo il 22 dicembre; dal 24 molle e barre sono separate davanti e dietro. Le altre raccolgono tutto ciò che il 18 dicembre
   ha approvato come regolabile dal giocatore (SOLO_SVILUPPO in parametri.js è l'elenco opposto). Gli aiuti stanno in Impostazioni */
const GRUPPI = {
  base: ['Base', ['gomma', 'springF', 'springR', 'clr', 'arbF', 'arbR', 'bias', 'rFin']], gomme: ['Gomme'],
  ruote: ['Ruote', ['camF', 'camR', 'convF', 'convR', 'ack', 'steerRate']], molle: ['Molle', ['springF', 'springR', 'arbF', 'arbR', 'dampF', 'dampR', 'ammEst', 'clr', 'bsLF', 'bsLR', 'bsKF', 'bsKR']],
  freni: ['Freni', ['bias', 'brkP']], cambio: ['Cambio', ['rFin', 'diffL', 'diffRil']], ali: ['Ali', ['alaF', 'alaR']], salvati: ['Salvati'],
};

/* IL TIPO DI GOMMA (Lorenzo, 24 dicembre 2026: «l'aderenza delle gomme uno mica la può cambiare; il tipo di gomma si porta dietro l'aderenza specifica»).
   Ogni auto tiene la sua gomma di serie e il tipo la MOLTIPLICA: la slick migliora la Due Cavilli, non la trasforma in un prototipo. Numeri dal dossier gomme (ricerche/2026-12-24_dossier_gomme.md):
   l'ordine del grip viene da una prova vera sulla stessa pista, il resto è stimato.
   La slick è più dolce della proposta (picco 0,70, distacco 10°): con quella Bisciola e Capitone perdevano il retro di 31-41 gradi e non chiudevano un giro
   col pilota di prova. Così la Capitone gira; la Bisciola con le slick ancora no.
   grip = tenuta sull'asfalto · picco = quanto deve andare di traverso per dare il massimo · striscio e distacco = quanto resta e quanto in fretta molla oltre il limite · terra = tenuta fuori dall'asfalto */
export const TIPI = {
  stradale: { grip: 1, picco: 1, striscio: .93, distacco: 25, terra: 1, dice: 'Quella normale: perdona e avvisa.' },
  semi: { grip: 1.10, picco: .85, striscio: .90, distacco: 16, terra: .85, dice: 'Tiene di più, avvisa un po\' meno.' },
  slick: { grip: 1.20, picco: .80, striscio: .88, distacco: 13, terra: .70, dice: 'Tiene moltissimo, poi molla di colpo. Sulla terra non andarci.' },
  terra: { grip: .88, picco: 1.30, striscio: .95, distacco: 30, terra: 1.30, dice: 'Molle sull\'asfalto, a casa sulla terra.' },
};
/* chi esce di fabbrica con gomme diverse dalle stradali: i loro valori di serie sono già di quel tipo, si dice solo il nome */
const DI_FABBRICA = { catorcham: 'semi', orecchia: 'slick', cinghiale: 'terra' };
export const gommaDiSerie = auto => DI_FABBRICA[auto] || 'stradale';
export const gommaValida = (t, auto) => Object.hasOwn(TIPI, t) ? t : gommaDiSerie(auto);
export const gommaDi = auto => gommaValida(leggi('gomme', {})[auto], auto);
/* i cinque numeri della gomma, da mettere nei cursori del banco. La gomma di serie non cambia niente */
export function valoriGomma(auto, tipo) {
  const da = TIPI[gommaDiSerie(auto)], a = TIPI[gommaValida(tipo, auto)]; if (da === a) return {};
  const S = tuttoDiSerie(auto), t = (n, p) => +(Math.round(n / p) * p).toFixed(4);
  return { tGrip: t(S.tGrip * a.grip / da.grip, .01), tPeak: t(S.tPeak * a.picco / da.picco, .5), tSlide: t(S.tSlide * a.striscio / da.striscio, .01), tDrop: t(S.tDrop * a.distacco / da.distacco, .5), teMu: t(Math.min(1.1, S.teMu * a.terra / da.terra), .01) };
}
/* i valori di serie di un'auto: quelli di partenza (DEF), poi l'auto, poi il suo assetto di fabbrica. Non da P, che in pista ha già dentro le tue modifiche */
export const tuttoDiSerie = auto => ({ ...DEF, ...carPreset(auto), ...(fabbrica(auto) || {}) });
export function serie(auto) { const q = tuttoDiSerie(auto); return Object.fromEntries(CHIAVI.map(k => [k, q[k]])); }
const lim = (k, S) => { const [, , a, b, p, , , x] = V[k], c = v => +(Math.round(v / p) * p).toFixed(6); return x ? [c(a * S[k]), c(b * S[k]), p] : [Math.min(a, S[k]), Math.max(b, S[k]), p]; };
/* un assetto che arriva da fuori (salvataggio, codice) si controlla: solo chiavi note, numeri veri, dentro i limiti */
export function pulisci(v, S) { const o = {}; for (const k of CHIAVI) { const n = v && v[k]; if (typeof n !== 'number' || !Number.isFinite(n)) continue; const [a, b] = lim(k, S), q = Math.min(b, Math.max(a, n)); if (Math.abs(q - S[k]) > 1e-6) o[k] = q; } return o; }
export function assettoDi(auto) { return pulisci(leggi('assetti', {})[auto], serie(auto)); }
export function tieni(auto, v) { const t = leggi('assetti', {}); if (Object.keys(v).length) t[auto] = v; else delete t[auto]; scrivi('assetti', t); }
export function tieniGomma(auto, g) { const t = leggi('gomme', {}); if (g !== gommaDiSerie(auto)) t[auto] = g; else delete t[auto]; scrivi('gomme', t); }

/* CODICE da mandare a un amico: TT1.auto.valori, leggibile e corto. Niente eval: si legge e si controlla */
export const codice = (auto, v, g) => 'TT1.' + auto + '.' + ['gomma:' + g, ...Object.entries(v).map(([k, n]) => k + ':' + +n.toFixed(4))].join(',');
export function daCodice(t) { const m = /^\s*TT1\.(\w+)\.([\w:.,-]*)\s*$/.exec(t || ''); if (!m || !Object.hasOwn(CARS, m[1])) return null; return { auto: m[1], g: (/(?:^|,)gomma:(\w+)/.exec(m[2]) || [])[1], v: Object.fromEntries(m[2].split(',').filter(Boolean).map(x => { const [k, n] = x.split(':'); return [k, parseFloat(n)]; })) }; }

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
let aperto = null;
export const assettoAperto = () => !!aperto;
/* apre il foglio. opz: auto, nota (la riga in alto), tasti: [[scritta, chiave]], fatto(chiave, valori, cambiato, gommeCambiate); cambiato vale anche per le gomme. «annulla» non salva niente */
export function apriAssetto({ auto, nota, tasti, fatto }) {
  if (aperto) return;
  const S = serie(auto), prima = assettoDi(auto), gPrima = gommaDi(auto), T = { ...prima }; let g = gPrima, pag = 'base', messaggio = '';
  const val = k => k in T ? T[k] : S[k], metti = (k, n) => { if (Math.abs(n - S[k]) < 1e-6) delete T[k]; else T[k] = n; };
  const F = el('div'); F.id = 'assF'; const C = el('section'); C.setAttribute('role', 'dialog'); C.setAttribute('aria-modal', 'true'); C.setAttribute('aria-label', 'Assetto'); F.append(C);
  C.append(el('h1', '', 'Assetto')); const sotto = el('p', 'aN', (CARS[auto].nome || CARS[auto].name) + '. ' + nota), L = el('div', 'aL'), R = el('div', 'aR'), B = el('div', 'aB'); C.append(sotto, L, R, B);
  const tasto = (t, f, c) => { const b = el('button', c, t); b.type = 'button'; b.onclick = f; return b; };
  function riga(nome, frase, min, max, passo, leggiV, scriviV, testo) {
    const r = el('label', 'aV'), o = el('output'), i = el('input'); i.type = 'range'; i.min = min; i.max = max; i.step = passo; i.value = leggiV(); i.setAttribute('aria-label', nome);
    const agg = () => { o.textContent = testo(); r.classList.toggle('mia', testo.mia()); i.setAttribute('aria-valuetext', o.textContent); };
    i.oninput = () => { scriviV(+i.value); agg(); }; r.append(el('b', '', nome), o, i, el('small', '', frase)); agg(); return r;
  }
  const voce = k => { const [a, b, p] = lim(k, S), t = () => V[k][5](val(k)); t.mia = () => k in T; return riga(V[k][1], V[k][6], a, b, p, () => val(k), n => metti(k, Math.abs(n - S[k]) < p / 2 ? S[k] : n), t); };
  const piu = n => (n >= 1 ? '+' : '−') + Math.abs(Math.round((n - 1) * 100)) + ' %', conto = k => { const da = TIPI[gommaDiSerie(auto)], a = TIPI[k]; return da === a ? 'di serie' : 'asfalto ' + piu(a.grip / da.grip) + ', terra ' + piu(a.terra / da.terra); };
  function rigaGomma() { const r = el('div', 'aV'), b = tasto('Cambia gomme', () => { pag = 'gomme'; disegna(); R.querySelector('[aria-pressed=true]').focus({ preventScroll: true }); }, 'aC'), o = el('output', '', BATTISTRADA[g].nome); r.classList.toggle('mia', g !== gommaDiSerie(auto)); r.append(el('b', '', 'Gomme'), o, b, el('small', '', TIPI[g].dice)); return r; }
  function disegna() {
    L.replaceChildren(...Object.entries(GRUPPI).map(([k, [n]]) => { const b = tasto(n, () => { pag = k; messaggio = ''; disegna(); L.querySelector('[aria-pressed=true]').focus({ preventScroll: true }); }); b.setAttribute('aria-pressed', k === pag); return b; }));
    R.replaceChildren(); R.scrollTop = 0;
    if (GRUPPI[pag][1]) R.append(...GRUPPI[pag][1].map(k => k === 'gomma' ? rigaGomma() : voce(k)));
    else if (pag === 'gomme') {
      R.append(el('p', '', 'La tenuta la decide il tipo di gomma. Gli avversari corrono con le loro di serie.'));
      for (const [k, x] of Object.entries(BATTISTRADA)) { const b = tasto('', () => { g = k; disegna(); R.querySelector('[aria-pressed=true]').focus({ preventScroll: true }); }, 'aG'); b.append(el('b', '', x.nome), el('small', '', TIPI[k].dice), el('small', 'aT', conto(k))); b.setAttribute('aria-pressed', k === g); R.append(b); }
    } else {
      const N = el('input'), K = el('input'), tutti = leggi('salvati', []), lista = Array.isArray(tutti) ? tutti : []; N.type = K.type = 'text'; N.maxLength = 24; N.placeholder = 'Dagli un nome'; K.placeholder = 'Incolla qui un codice'; N.setAttribute('aria-label', 'Nome dell\'assetto'); K.setAttribute('aria-label', 'Codice dell\'assetto'); for (const i of [N, K]) { i.autocomplete = 'off'; i.spellcheck = false; }
      const dico = t => { messaggio = t; disegna(); };
      const r1 = el('div', 'aS'), r2 = el('div', 'aS'), r3 = el('div', 'aS');
      r1.append(N, tasto('Salva', () => { const nome = N.value.trim(); if (!nome) return dico('Prima serve un nome.'); const L2 = lista.filter(x => !(x.auto === auto && x.nome === nome)); L2.unshift({ nome, auto, g, v: { ...T } }); dico(scrivi('salvati', L2.slice(0, 60)) ? `«${nome}» è salvato in questo browser.` : 'Il browser non lascia salvare. Copia il codice.'); }));
      r2.append(tasto('Copia il codice', async () => { const c = codice(auto, T, g); try { await navigator.clipboard.writeText(c); dico('Codice copiato: mandalo a chi vuoi.'); } catch (_) { K.value = c; K.focus(); K.select(); } }));
      r3.append(K, tasto('Usa', () => { const c = daCodice(K.value); if (!c) return dico('Questo codice non si legge.'); if (c.auto !== auto) return dico('Questo codice è per ' + (CARS[c.auto].nome || CARS[c.auto].name) + '.'); for (const k in T) delete T[k]; Object.assign(T, pulisci(c.v, S)); g = gommaValida(c.g, auto); dico('Montato. Guarda le voci.'); }));
      R.append(r1, r2, r3); if (messaggio) { const m = el('p', 'aM', messaggio); m.setAttribute('role', 'status'); R.append(m); }
      const miei = lista.filter(x => x && x.auto === auto && typeof x.nome === 'string'); if (!miei.length) R.append(el('p', '', 'Per quest\'auto non hai ancora salvato niente.'));
      for (const x of miei) { const r = el('div', 'aS'); r.append(el('b', '', x.nome), tasto('Monta', () => { for (const k in T) delete T[k]; Object.assign(T, pulisci(x.v, S)); g = gommaValida(x.g, auto); dico(`Montato «${x.nome}».`); }), tasto('Togli', () => { scrivi('salvati', lista.filter(y => y !== x)); dico(`Tolto «${x.nome}».`); })); R.append(r); }
    }
  }
  const uguali = (a, b) => { const k = new Set([...Object.keys(a), ...Object.keys(b)]); return [...k].every(q => Math.abs((a[q] ?? S[q]) - (b[q] ?? S[q])) < 1e-6); };
  function chiudi(come) { clearInterval(timer); removeEventListener('keydown', tasti1, true); F.remove(); aperto = null; const via = come === 'annulla'; if (!via) { tieni(auto, T); tieniGomma(auto, g); } fatto(come, via ? prima : { ...T }, !via && (!uguali(T, prima) || g !== gPrima), !via && g !== gPrima); }
  B.append(tasto('Torna di serie', () => { for (const k in T) delete T[k]; g = gommaDiSerie(auto); disegna(); }), ...tasti.map(([t, k], i) => tasto(t, () => chiudi(k), i ? '' : 'p')));
  if (B.children.length === 3) B.classList.add('tre');
  /* tastiera: con il foglio aperto i tasti sono suoi (le frecce non devono guidare né cambiare stanza dietro) */
  const fermate = () => [...F.querySelectorAll('button,input')], sposta = d => { const Q = fermate(), i = Q.indexOf(document.activeElement); const e = Q[(i + d + Q.length) % Q.length]; e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest' }); };
  function tasti1(e) { e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); chiudi('annulla'); } else if (e.code === 'ArrowDown') { e.preventDefault(); sposta(1); } else if (e.code === 'ArrowUp') { e.preventDefault(); sposta(-1); } }
  addEventListener('keydown', tasti1, true);
  /* controller: croce o levetta su e giù scelgono, destra e sinistra muovono il cursore, A preme */
  let era = 255, conta = 0; const timer = setInterval(() => { const p = (window.__ttPad ? window.__ttPad() : navigator.getGamepads ? [...navigator.getGamepads()] : []).find(Boolean); if (!p) return; const b = i => p.buttons[i]?.pressed, [x = 0, y = 0] = p.axes, ora = (b(0) ? 1 : 0) | (b(12) || y < -.6 ? 2 : 0) | (b(13) || y > .6 ? 4 : 0) | (b(14) || x < -.6 ? 8 : 0) | (b(15) || x > .6 ? 16 : 0), nuovi = ora & ~era; conta = ora === era ? conta + 1 : 0; era = ora; const ripeti = conta > 6 ? ora : nuovi, i = document.activeElement;
    if (ripeti & 2) sposta(-1); if (ripeti & 4) sposta(1); if (ripeti & 24 && i?.type === 'range') { ripeti & 16 ? i.stepUp() : i.stepDown(); i.oninput(); } if (nuovi & 1 && i?.tagName === 'BUTTON') i.click(); }, 70);
  aperto = F; disegna(); document.body.append(F); L.firstChild.focus({ preventScroll: true });
}
