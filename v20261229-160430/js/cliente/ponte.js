/* =====================================================================
   PONTE tra i menu del gioco cliente e il gioco vero.
   Il gioco cliente sta SOPRA il banco (regola 9): importa dai moduli del gioco, il gioco non sa che esiste.
   REGOLA D'ORO DI QUESTO FILE: le scelte del giocatore passano dai CURSORI VERI del banco, che in gara.html ci sono ma sono nascosti
   (stesso HTML di index.html, caricato da avvio.js). Spostare un aiuto qui = spostare il suo cursore nel pannello e mandargli l'evento «input»:
   gira lo stesso codice di quando Lorenzo lo muove col mouse. Niente valori scritti di nascosto (regola 1), niente doppioni della logica del banco.
   Fisica: mai toccata. Si usano lo stile di guida di serie (DEF) e l'assetto di serie di ogni auto; cambiano solo auto, pista, avversari, giri e aiuti.
   ===================================================================== */
import { stato, $, ganci } from '../stato.js';
import { P, DEF, CARS, carPreset, FAB_KEYS, gommaSerie } from '../parametri.js';
import { CHIAVI, tuttoDiSerie } from './assetto.js';
import { lap, laps, fmt } from '../cronometro.js';
import { kb, tch, TUA, skids } from '../fisica.js';
import { gara, GARA, inGara, fermaGara } from '../gara.js';
import { RIAVV } from '../riavvolgi.js';
import { AU, fermaVibrazione } from '../audio.js';
import { cambiaAuto } from '../salvataggi.js';
import { resetCar, cambiaPista, syncUI, renderLaps, centra, riavvolgiOra } from '../interfaccia.js';
import { pausa } from '../schermo.js';
import { qual } from '../prestazioni.js';

/* ---------- FERMARE E RIPARTIRE IL GIOCO ----------
   Nei menu il gioco si ferma del tutto: stato.menu (main.js non fa più passi né disegni, come col Garage del banco) e pausa (audio del motore a zero, vedi audio.js).
   Ripartendo, main.js riparte dall'istante in cui si era fermato: nessun salto. Tasti e dita tenuti premuti si dimenticano, sennò l'auto ripartirebbe col gas giù */
let fermo = false;
export const congelato = () => fermo;
export function congela() { fermo = true; stato.menu = true; pausa(true); for (const k in kb) { kb[k] = 0; tch[k] = 0; } if (stato.padRef) fermaVibrazione(stato.padRef.vibrationActuator || undefined); }
export function scongela() { for (const k in kb) { kb[k] = 0; tch[k] = 0; } fermo = false; stato.menu = false; pausa(false); }

/* ---------- I CURSORI VERI ---------- */
/* muove un cursore del banco come lo muoverebbe una persona: valore e poi l'evento «input» (che fa girare lo stesso codice del pannello) */
function muovi(id, v) { const el = $(id); if (!el) return; el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }
function premi(sel) { const b = document.querySelector(sel); if (b) b.click(); }
function spunta(id, si) { const el = $(id); if (el && el.checked !== !!si) { el.checked = !!si; el.dispatchEvent(new Event('change', { bubbles: true })); } }

/* AIUTI: tutti quelli che il banco dà al cliente (gruppo «Aiuti alla guida» e «Aiuti sullo schermo», fuori da «Solo sviluppatore»), con la stessa scala.
   tipo: 'cursore' = <input type=range> del banco (min, max e passo si leggono da lì: stessi livelli); 'scelta' = pulsanti; 'spunta' = casella */
export const AIUTI = [
  { k: 'tc', tipo: 'cursore', id: 's_tc', leggi: () => P.tc },
  { k: 'tcCurva', tipo: 'cursore', id: 's_tcCurva', leggi: () => P.tcCurva },
  { k: 'esc', tipo: 'cursore', id: 's_esc', leggi: () => P.esc },
  { k: 'abs', tipo: 'scelta', valori: [0, 1, 2], sel: v => `#absS button[data-a="${v}"]`, leggi: () => P.abs },
  { k: 'csAssist', tipo: 'cursore', id: 's_csAssist', leggi: () => P.csAssist },
  { k: 'spinGuard', tipo: 'cursore', id: 's_spinGuard', leggi: () => P.spinGuard },
  { k: 'steerRate', tipo: 'cursore', id: 's_steerRate', leggi: () => P.steerRate },
  { k: 'riav', tipo: 'cursore', id: 'riavS', leggi: () => RIAVV.secondi },
  { k: 'camMan', tipo: 'cursore', id: 's_camMan', leggi: () => P.camMan },
];
export const AIUTI_SCHERMO = [
  { k: 'showA', tipo: 'spunta', id: 'showA' }, { k: 'showL', tipo: 'spunta', id: 'showL' }, { k: 'showM', tipo: 'spunta', id: 'showM' }, { k: 'showG', tipo: 'spunta', id: 'showG' },
  { k: 'warn', tipo: 'cursore', id: 'warnS', leggi: () => stato.WARN_T }, { k: 'linea', tipo: 'cursore', id: 'lineaS', leggi: () => stato.LINEA_T },
];
export const limiti = id => { const e = $(id); return { min: +e.min, max: +e.max, passo: +e.step }; };
export function leggiAiuto(a) { return a.tipo === 'spunta' ? $(a.id).checked : a.leggi(); }
export function scriviAiuto(a, v) {
  if (a.tipo === 'cursore') muovi(a.id, v); else if (a.tipo === 'scelta') premi(a.sel(v)); else spunta(a.id, v);
  syncUI();          // il pannello nascosto si rimette d'accordo con P (le scritte accanto ai cursori comprese)
}
/* AUDIO, VISTA, COMANDI: anche questi sono i cursori e i pulsanti veri del banco */
export const AUDIO = [
  { k: 'vol', id: 'audVol', leggi: () => AU.vol },
  { k: 'rivali', id: 'rivaliS', leggi: () => AU.rivali },
  { k: 'vento', id: 'ventoS', leggi: () => AU.vento },
];
export const VIBRA = { id: 'vibF', leggi: () => +$('vibF').value };
export const ZOOM = { id: 'zoomS', leggi: () => +$('zoomS').value };
export const scriviCursore = (id, v) => muovi(id, v);
export const vibraSi = () => $('vib').checked, vibra = si => spunta('vib', si);
export const VISTE = ['ibrida', 'dietro', 'cofano'], QUALITA = ['auto', 'alta', 'media', 'leggera'], MAPPE = [0, 1, 2, 3];
export const vista = () => stato.view, qualita = () => qual.scelta, mappa = () => stato.mapSize;
export const scegliVista = v => premi(`#viewS button[data-v="${v}"]`);
export const scegliQualita = q => premi(`#qualS button[data-q="${q}"]`);
/* «spenti» non è un quarto stile: toglie la spunta «Nomi sopra le auto» del banco, e lo stile scelto prima resta com'era */
export const scegliNomi = k => { spunta('g_nomi', k !== 'spenti'); if (k !== 'spenti') premi(`#nomiS button[data-n="${k}"]`); };
export const scegliHud = k => premi(`#hudS button[data-h="${k}"]`);
export const scegliMappa = m => premi(`#mapS button[data-m="${m}"]`);

/* ---------- LA SESSIONE: libera (Guida subito), gara (Gara rapida) o tempo (Prova a tempo) ---------- */
export const sessione = { modo: null, auto: null, pista: null, giri: 3, avversari: 5, parto: 6, iniziali: 0, finita: false };
export const GARA_LIMITI = () => ({ avversari: limiti('g_avversari'), giri: limiti('g_giri'), parto: limiti('g_parto') });
export const garaVal = k => GARA[k];
export const garaTesto = k => $('gO_' + k).textContent;      // la scritta del banco accanto al cursore (bravura, scia…)

/* L'ASSETTO DEL GIOCATORE (assetto.js): si riparte sempre da quello di serie e si muovono solo i cursori cambiati, l'altezza per prima perché accorcia anche corse e tamponi.
   Così montare A, poi B, poi di nuovo A dà sempre la stessa auto. Senza modifiche non si tocca niente: identica a prima */
let montato = false;
export function metteAssetto(auto, v = {}, gomma) {
  const S = tuttoDiSerie(auto), ch = CHIAVI.filter(k => k in v).sort((a, b) => b.startsWith('clr') - a.startsWith('clr'));
  if (montato) { for (const k of new Set([...FAB_KEYS, ...CHIAVI, 'tSlide', 'tDrop'])) if (S[k] !== undefined) P[k] = S[k]; P.gomma = gommaSerie(auto); syncUI(); muovi('s_bias', P.bias); }
  for (const k of ch) muovi('s_' + k, v[k]);
  const altra = !!gomma && gomma !== P.gomma; if (altra) premi(`#tyres button[data-t="${gomma}"]`);      // la gomma: tenuta, picco, distacco, terra e bagnato insieme, dal pulsante del banco
  montato = ch.length > 0 || altra; stato.rivaliDiSerie = { rFin: S.rFin, diffL: S.diffL, diffRil: S.diffRil };
}

/* prepara tutto da capo, a gioco fermo: auto e assetto di serie, pista, giri e avversari, aiuti scelti. Poi parte.
   Ordine: prima lo stile e l'assetto di serie (P = DEF, cassetti vuoti, poi l'auto come la sceglierebbe il pannello), poi la pista, poi gli aiuti */
export function prepara(s, aiuti) {
  Object.assign(sessione, s, { finita: false });
  if (inGara()) fermaGara();
  Object.assign(P, DEF); stato.assetti = {}; stato.cerchio = null;
  cambiaAuto(carPreset(s.auto), true);
  cambiaPista(s.pista);                                       // ferma la gara, monta la pista (se è un'altra), rimette l'auto al via, risincronizza il pannello
  syncUI();
  montato = false; metteAssetto(s.auto, s.assetto, s.gomma);
  for (const a of [...AIUTI, ...AIUTI_SCHERMO]) if (aiuti && aiuti[a.k] !== undefined) scriviAiuto(a, aiuti[a.k]);
  laps.length = 0; stato.best = null; renderLaps(); skids.length = 0;   // tempi di questa sessione e basta: giro migliore e fantasma ripartono da zero
  if (s.modo === 'gara') {
    muovi('g_avversari', s.avversari); muovi('g_giri', s.giri); muovi('g_parto', s.parto);
    premi('#garaVia');                                        // «Parti con la gara» del pannello Gara: avviaGara() e telecamera sull'auto
  } else resetCar();
  sessione.iniziali = laps.length;
  centra();
}
export function ricomincia(aiuti) { prepara({ ...sessione }, aiuti); }      // stessa gara da capo: auto, pista, giri, avversari e aiuti di adesso
export function chiudiSessione() { if (inGara()) fermaGara(); sessione.modo = null; resetCar(); }

/* ---------- FINE: avvisi a chi sta sopra (i menu) ----------
   Gara: il gancio della gara dice «fine» quando tagli il traguardo dell'ultimo giro (gara.js).
   Prova a tempo: il gancio del cronometro dice che hai finito un giro; dopo quelli scelti, si va ai risultati */
export const avvisi = { fine() {} };
{ const prima = ganci.gara; ganci.gara = () => { prima(); if (sessione.modo === 'gara' && gara.fase === 'fine' && !sessione.finita) { sessione.finita = true; avvisi.fine(); } }; }
{ const prima = ganci.giroFinito; ganci.giroFinito = () => { prima(); if (sessione.modo === 'tempo' && !sessione.finita && laps.slice(0, laps.length - sessione.iniziali).filter(l => !l.mixed).length >= sessione.giri)      /* il giro di prova, quello in cui hai cambiato assetto, non si conta */ { sessione.finita = true; avvisi.fine(); } }; }

export function risultatiGara() {
  const o = gara.ordine, primo = o[0];
  return {
    pos: o.indexOf(TUA) + 1, n: o.length, parte: TUA.parte, totale: TUA.fine || null, riavv: TUA.riavv || 0,
    tempi: [...TUA.giriT],
    migliore: TUA.giriT.length ? Math.min(...TUA.giriT) : null,
    righe: o.map((A, k) => ({ io: A === TUA, nome: A === TUA ? null : A.nome, col: A === TUA ? '#ffd23f' : A.col, fine: A.fine ? (k && primo.fine ? '+' + (A.fine - primo.fine).toFixed(1) + ' s' : fmt(A.fine)) : null })),
  };
}
export function risultatiTempo() {
  const miei = laps.slice(0, laps.length - sessione.iniziali).reverse(), validi = miei.filter(l => l.valid);
  return { giri: miei.map(l => ({ n: l.n, t: fmt(l.time), s: l.time, valido: l.valid, prova: !!l.mixed, riavv: l.riavv || 0 })), migliore: validi.length ? Math.min(...validi.map(l => l.time)) : null };
}
export { fmt };
export const inGaraOra = () => inGara();
export const giroAttivo = () => lap.active;

/* il tasto «Riavvolgi» sullo schermo: fa esattamente quello che fanno Q e Y (interfaccia.js), niente di più */
export function riavvolgi() { riavvolgiOra(); }
