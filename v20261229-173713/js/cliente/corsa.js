/* =====================================================================
   LA CORSA, tra l'ordine preso al banco della trattoria e il conto alla cassa.
   Legge l'ordine, prepara il gioco vero con ponte.js (che muove i cursori veri del banco), poi: pronti, pausa, arrivo, conto.
   Il gioco non sa che questa pagina esiste (regola 9). La fisica non si tocca.
   ===================================================================== */
import { leggi, scrivi, segnaTappa, IMP_SERIE, CRUSCOTTI, TARGHETTE } from './ordine.js';
import { stato, $, ganci } from '../stato.js';
import { CARS } from '../parametri.js';
import { PISTE } from '../piste.js';
import { gara, inGara, passoGara } from '../gara.js';
import { audioToggle, AU } from '../audio.js';
import { pausa } from '../schermo.js';
import { resetCar, riavvolgiOra } from '../interfaccia.js';
import { apriReplay } from '../replay.js';
import { apriAssetto, assettoAperto, assettoDi, gommaDi } from './assetto.js';
import { lap } from '../cronometro.js';
import { caratteri } from '../cruscotto.js';
import { metteAssetto, prepara, ricomincia, sessione, avvisi, risultatiGara, risultatiTempo, scriviCursore, scegliQualita, scegliHud, scegliNomi, scegliVista, vista, VISTE, fmt } from './ponte.js';

const O = { modo: 'gara', auto: 'delizia_integrale', pista: 'toscana', giri: 3, avv: 5, camp: null, ...leggi('ordine', {}) };
if (!CARS[O.auto]) O.auto = 'classica'; if (!PISTE[O.pista]) O.pista = 'originale';
const IMP = { ...IMP_SERIE, ...leggi('imp', {}) };
const aiuti = { tc: IMP.tc / 100, esc: IMP.esc / 100, csAssist: IMP.contro / 100, spinGuard: IMP.rete / 100, riav: IMP.riav, abs: IMP.abs, camMan: IMP.cambio ? 1 : 0, showA: !!IMP.limite, showL: !!IMP.linea, showM: !!IMP.marcia, showG: !!IMP.fantasma };
const virg = s => String(s).replace('.', ','), tempo = t => virg(fmt(t));
/* in gara parti ultimo: rimontare è metà del divertimento */
const ordina = () => prepara({ modo: O.modo, auto: O.auto, pista: O.pista, giri: O.giri, avversari: O.avv, parto: O.avv + 1, assetto: assettoDi(O.auto), gomma: gommaDi(O.auto) }, aiuti);

/* ---- il foglio al centro: pronti, pausa, arrivo ---- */
let quale = null;
function foglio(nome, titolo, testo, tasti) {
  quale = nome; $('foglio').dataset.quale = nome; $('fT').textContent = titolo; $('fP').textContent = testo; $('fP').classList.remove('allarme'); $('fB').replaceChildren(...tasti.map((q, i) => { if (q instanceof Node) return q; const [t, f] = q; const b = document.createElement('button'); b.type = 'button'; b.textContent = t; if (!i) b.className = 'p'; b.onclick = f; return b; }));
  $('foglio').hidden = false; $('fB').firstChild.focus({ preventScroll: true });
}
function via() { quale = null; $('foglio').hidden = true; document.activeElement?.blur?.(); }
function vai(dove, testo) { quale = 'via'; pausa(true); $('foglio').hidden = true; $('veloT').textContent = testo; $('velo').hidden = false; $('velo').className = ''; setTimeout(() => location.replace('abbozzi/trattoria-viva/' + dove), 80); }

const nomeA = CARS[O.auto].nome || CARS[O.auto].name, nomeP = PISTE[O.pista].nome, tocco = matchMedia('(pointer:coarse)').matches;
const cosa = `${nomeA}, ${O.giri} ${O.giri > 1 ? 'giri' : 'giro'}${O.modo === 'gara' ? `, ${O.avv} ${O.avv > 1 ? 'avversari' : 'avversario'}` : ' contro il cronometro'}. `;
/* il primo tocco serve anche all'audio: i telefoni lo accendono solo dopo un gesto (audio.js lo fa da sé al primo tocco) */
const pronti = () => foglio('pronti', nomeP, cosa + (tocco ? 'Sterzo a sinistra, gas e freno a destra. ↺ torna indietro nel tempo.' : 'Frecce o WASD per guidare, spazio per il freno a mano, Q per tornare indietro nel tempo.') + (IMP.cambio ? (tocco ? ' Cambio manuale: + e −.' : ' Cambio manuale: E su, Z giù.') : ''), [['Accendi il motore', parti], ...(O.modo === 'tempo' ? [['Assetto', assettoPrima]] : []), ['Torna al menu', () => vai('', 'Si torna a tavola…')]]);
function parti() { via(); pausa(false); if (IMP.muto && AU.want) { AU.want = false; if (AU.on) audioToggle(false); } }
/* ---- L'ASSETTO IN PISTA: solo nella prova a tempo. Il giro in cui lo cambi non vale (sarebbe mezzo giro con un'auto e mezzo con un'altra), e si dice subito ----
   cambioT = quando l'hai cambiato. Vale per ogni giro cominciato prima: anche riavvolgendo oltre il traguardo il giro resta «di prova» */
let cambioT = null, daDire = false, dettoFino = 0;
const AVVISO_S = 4;      // l'avviso giallo dura 4 secondi di guida, poi libera la pista: «NON VALIDO» resta comunque sul cronometro (Lorenzo, 28 dicembre 2026)
const giroInBallo = () => O.modo === 'tempo' && lap.active && lap.valid;      // c'è ancora un giro buono da perdere: si avvisa PRIMA che cambi qualcosa
function assettoPrima() { via(); quale = 'assetto'; apriAssetto({ auto: O.auto, nota: 'Lo scegli adesso, prima di partire: tutti i giri valgono.', tasti: [['Fatto', 'ok'], ['Annulla', 'annulla']], fatto(come, v, cambiato) { sessione.gomma = gommaDi(O.auto); if (cambiato) { sessione.assetto = v; metteAssetto(O.auto, v, sessione.gomma); resetCar(); } pronti(); } }); }
function assettoInPausa() { via(); quale = 'assetto'; const inCorso = lap.active; apriAssetto({ auto: O.auto, allarme: giroInBallo(), nota: inCorso ? 'Se cambi qualcosa, il giro che stai facendo non vale: dal prossimo passaggio sul traguardo si torna a contare.' : 'Il giro non è ancora cominciato: vale dal primo passaggio sul traguardo.',
  tasti: [['Monta e riprendi', 'ok'], ['Riparti dal via', 'via'], ['Annulla', 'annulla']], fatto(come, v, cambiato) {
    sessione.gomma = gommaDi(O.auto); if (cambiato) { sessione.assetto = v; metteAssetto(O.auto, v, sessione.gomma); if (lap.active) { cambioT = stato.simT; daDire = true; } segnaProva(); }
    if (come === 'annulla') return fermo(); via(); if (come === 'via') resetCar(); segnaProva(); pausa(false); } }); }
/* prima di «finito il giro» il cronometro guarda lap.valid: qui lo si tiene spento finché dura il giro di prova */
function segnaProva() { if (cambioT !== null && stato.simT < cambioT) cambioT = stato.simT; const si = cambioT !== null && lap.active && lap.t0 < cambioT; if (si) { lap.valid = false; lap.mixed = true; } const si2 = si && !quale, ora = performance.now(); if (si2 && daDire) { daDire = false; dettoFino = ora + AVVISO_S * 1000; } $('provaG').hidden = !si2 || ora > dettoFino; }
{ const p = document.createElement('p'); p.id = 'provaG'; p.hidden = true; p.setAttribute('role', 'status'); p.textContent = 'Giro di prova: hai cambiato l\'auto, questo non vale'; document.body.append(p); }
const rifai = () => { via(); pausa(false); ricomincia(aiuti); };
/* la vista si sceglie in pausa, col pulsante della telecamera o col tasto I (RB sul controller); resta quella anche alla gara dopo */
let vistaScritta = vista();
function ricordaVista() { if (vista() !== vistaScritta && VISTE.includes(vista())) scrivi('vista', { ...leggi('vista', {}), v: vistaScritta = vista() }); }
/* QUANTO STA LONTANA LA TELECAMERA (Lorenzo, 24 dicembre 2026: dietro la Merenders, che è un furgone, non si vede la strada). Quattro scatti, ricordati per ogni vista.
   Da dietro si allontana e si alza insieme: solo indietro, il furgone coprirebbe lo stesso la strada. Ibrida: lo zoom. Dal cofano non c'è niente da allontanare */
const DISTANZE = ['vicina', 'normale', 'lontana', 'lontanissima'], LONTANA = { dietro: [[5.2, 2], [6.5, 2.3], [8.8, 3.3], [11.5, 4.6]], ibrida: [1.25, 1, .8, .65] };
let lontano = { dietro: 1, ibrida: 1, ...leggi('vista', {}).d };
function mettiDistanza() { for (const k in lontano) if (!DISTANZE[lontano[k]]) lontano[k] = 1; const [d, a] = LONTANA.dietro[lontano.dietro]; scriviCursore('tele_dist', d); scriviCursore('tele_alt', a); scriviCursore('zoomS', LONTANA.ibrida[lontano.ibrida]); }
const nomeDistanza = () => vista() in LONTANA ? 'Distanza: ' + DISTANZE[lontano[vista()]] : 'Distanza: fissa';
function giraDistanza(e) { const k = vista(); if (!(k in LONTANA)) return; lontano[k] = (lontano[k] + 1) % 4; mettiDistanza(); scrivi('vista', { ...leggi('vista', {}), d: lontano }); e.currentTarget.textContent = nomeDistanza(); }
const NOMIV = { ibrida: 'Vista: ibrida', dietro: 'Vista: da dietro', cofano: 'Vista: dal cofano' };
function giraVistaPausa(e) { scegliVista(VISTE[(VISTE.indexOf(vista()) + 1) % VISTE.length]); e.currentTarget.textContent = NOMIV[vista()]; e.currentTarget.nextElementSibling.textContent = nomeDistanza(); ricordaVista(); }
/* IL CRUSCOTTO si cambia anche in pausa (Lorenzo, 27 dicembre 2026). È la stessa scelta delle Impostazioni: si riscrive solo quella voce, il resto delle impostazioni salvate non si tocca */
const hud = () => CRUSCOTTI[IMP.cruscotto] || 'segmenti', GIROHUD = ['segmenti', 'lancetta', 'bacheca'], nomeHud = () => 'Cruscotto: ' + hud();
function giraHud(e) { IMP.cruscotto = CRUSCOTTI.indexOf(GIROHUD[(GIROHUD.indexOf(hud()) + 1) % 3]); scrivi('imp', { ...leggi('imp', {}), cruscotto: IMP.cruscotto }); scegliHud(hud()); e.currentTarget.textContent = nomeHud(); }
/* I NOMI sopra le auto: come il cruscotto, stessa scelta delle Impostazioni. Nella prova a tempo non ci sono avversari, quindi il tasto non c'è */
const nomi = () => TARGHETTE[IMP.nomi] || 'nastro', nomeNomi = () => 'Nomi: ' + nomi();
function giraNomi(e) { IMP.nomi = (TARGHETTE.indexOf(nomi()) + 1) % TARGHETTE.length; scrivi('imp', { ...leggi('imp', {}), nomi: IMP.nomi }); scegliNomi(nomi()); e.currentTarget.textContent = nomeNomi(); }
/* TC ED ESP IN PAUSA (Lorenzo, 27 dicembre 2026), come il cruscotto: stessa scelta delle Impostazioni, vale anche dopo. Il TC si regola, l'ESP è acceso o spento (riacceso torna all'ultimo valore, altrimenti 100 %).
   Anche «aiuti» si aggiorna, se no «Ricomincia» rimetterebbe i valori vecchi. Nella prova a tempo il giro in corso smette subito di valere, come con l'assetto, e il foglio lo dice */
let escU = IMP.esc || 100;
const DENTRO = { rete: 'spinGuard' };      // nelle Impostazioni si chiama rete, nella fisica spinGuard
function mettiAiuto(k, v) { const d = DENTRO[k] || k; IMP[k] = v; aiuti[d] = v / 100; scriviCursore('s_' + d, aiuti[d]); scrivi('imp', { ...leggi('imp', {}), [k]: v }); if (O.modo === 'tempo') { if (lap.active) { cambioT = stato.simT; daDire = true; segnaProva(); } $('fP').textContent = lap.active ? 'Hai cambiato un aiuto: questo giro non conta. Si torna a contare dal prossimo.' : 'Il giro non è ancora cominciato: vale dal primo passaggio sul traguardo.'; } }
function cursoreTC() {
  const nome = 'Trazione (TC)', r = document.createElement('label'), b = document.createElement('b'), o = document.createElement('output'), i = document.createElement('input'), dico = () => { o.textContent = +i.value ? i.value + ' %' : 'spento'; };
  r.className = 'fC'; b.textContent = nome; i.type = 'range'; i.min = 0; i.max = 100; i.step = 5; i.value = Math.round($('s_tc').value * 100); i.setAttribute('aria-label', nome);
  i.oninput = () => { if (+i.value !== IMP.tc) mettiAiuto('tc', +i.value); dico(); }; dico(); r.append(b, o, i); return r;
}
const nomeEsp = () => 'ESP: ' + (!IMP.esc ? 'spento' : IMP.esc < 100 ? 'acceso, ' + IMP.esc + ' %' : 'acceso');
function giraEsp(e) { if (IMP.esc) escU = IMP.esc; mettiAiuto('esc', IMP.esc ? 0 : escU); e.currentTarget.textContent = nomeEsp(); }
/* LA RETE ANTI-TESTACODA: accesa o spenta, come l'ESP (Lorenzo, 27 dicembre 2026) */
let reteU = IMP.rete || 100; const nomeRete = () => 'Anti-testacoda: ' + (IMP.rete ? 'accesa' : 'spenta');
function giraRete(e) { if (IMP.rete) reteU = IMP.rete; mettiAiuto('rete', IMP.rete ? 0 : reteU); e.currentTarget.textContent = nomeRete(); }
const voci = () => [...$('fB').querySelectorAll('button,input')];      // quello che frecce e controller possono scegliere
const fermo = () => { const rischio = giroInBallo(); foglio('pausa', 'In pausa', rischio ? 'Attento: se cambi TC, ESP, anti-testacoda o assetto, questo giro non vale più.' : O.modo === 'tempo' ? 'Il sugo può aspettare.' : 'Il sugo può aspettare. L\'assetto in gara è chiuso: si cambia nel Garage o nella prova a tempo.', [['Riprendi', () => { via(); pausa(false); }], cursoreTC(), [nomeEsp(), giraEsp], [nomeRete(), giraRete], ...(O.modo === 'tempo' ? [['Assetto', assettoInPausa]] : []), [NOMIV[vista()] || 'Vista', giraVistaPausa], [nomeDistanza(), giraDistanza], [nomeHud(), giraHud], ...(O.modo === 'tempo' ? [] : [[nomeNomi(), giraNomi]]), ['Rimettimi in pista', () => { via(); pausa(false); resetCar(); }], [O.camp === null ? 'Ricomincia' : 'Rifai la tappa', rifai], ['Torna al menu', () => vai('', 'Si torna a tavola…')]]); $('fP').classList.toggle('allarme', rischio); };

/* ---- arrivo e conto ---- */
let segnato = false;
function conto() {
  const c = { modo: O.modo, auto: O.auto, pista: O.pista, giri: O.giri, camp: O.camp };
  if (O.modo === 'gara') { const r = risultatiGara(); Object.assign(c, { pos: r.pos, n: r.n, parte: r.parte, totale: r.totale && tempo(r.totale), tempi: r.tempi.map(t => ({ t, valido: true })), righe: r.righe.map(x => ({ io: x.io, nome: x.nome, fine: x.fine && virg(x.fine) })) }); }
  else { const r = risultatiTempo(); c.tempi = r.giri.map(g => ({ t: g.s, valido: g.valido && !g.riavv, prova: g.prova })); }
  const buoni = c.tempi.filter(g => g.valido).map(g => g.t), m = buoni.length ? Math.min(...buoni) : null, R = leggi('record', {}), k = O.pista + '|' + O.auto;
  c.migliore = m; if (O.modo === 'tempo' && m && !(R[k] <= m)) { c.record = R[k] ? m - R[k] : 0; R[k] = m; scrivi('record', R); }      // solo dalla prova a tempo: in gara la scia aiuta
  c.tempi = c.tempi.map(g => ({ testo: tempo(g.t), t: g.t, valido: g.valido, prova: !!g.prova }));
  return c;
}
/* chi è ancora in pista finisce la sua gara per davvero, solo più in fretta: stessi passi di fisica, senza disegnarli. Al massimo un secondo e mezzo di attesa, poi resta «in pista» */
function finiteTutti() { const t0 = performance.now(); while (O.modo === 'gara' && gara.auto.some(A => !A.fine) && performance.now() - t0 < 1500) for (let k = 0; k < 60; k++) passoGara(1 / 240); }
function alConto() { if (segnato) return; segnato = true; pausa(true); $('foglio').hidden = true; $('veloT').textContent = 'Il conto, prego…'; $('velo').className = ''; $('velo').hidden = false; quale = 'via'; setTimeout(chiudiConto, 60); }
function chiudiConto() { finiteTutti(); const c = conto(); scrivi('conto', c); if (O.camp !== null) segnaTappa(c); vai('#cassa', 'Il conto, prego…'); }
function arrivo() {
  if (stato.replay) { quale = 'replay'; return; }      // il replay è già aperto: il foglio torna quando lo chiudi
  const r = O.modo === 'gara' ? risultatiGara() : risultatiTempo();
  foglio('arrivo', O.modo === 'gara' ? (r.pos === 1 ? 'Hai vinto' : r.pos + '° su ' + r.n) : r.migliore ? tempo(r.migliore) : 'Nessun giro valido', O.modo === 'gara' ? 'Alla cassa c\'è lo scontrino coi tempi.' : r.migliore ? 'Il tuo giro migliore di oggi.' : 'Con le ruote fuori dalla pista il giro non conta.',
    [['Il conto', alConto], ...(stato.view !== '2d' ? [['Guarda il replay', () => { via(); quale = 'replay'; apriReplay(); if (!stato.replay) arrivo(); }]] : []), ...(O.camp === null ? [[O.modo === 'gara' ? 'Rifai la gara' : 'Riprova', rifai]] : [])]);
}
avvisi.fine = () => setTimeout(arrivo, 900);      // un attimo per godersi il traguardo

/* ---- chi comanda resta il gioco: qui si guarda cinque volte al secondo se è in pausa, in replay o in riavvolgimento ---- */
$('pausaB').after($('tRiav'));      // nella fila dei pulsanti: pausa, riavvolgi, telecamera
setInterval(() => {
  ricordaVista(); segnaProva(); if (quale === 'assetto' && !stato.pausa) pausa(true);
  if (stato.pausa && !quale) fermo(); else if (!stato.pausa && quale === 'pausa') via();
  if (quale === 'replay' && !stato.replay) { stato.dopoReplay = false; stato.attesa = null; arrivo(); }
  const si = !quale && IMP.riav > 0 && stato.attesa === null && gara.fase !== 'luci'; if ($('tRiav').hidden === si) $('tRiav').hidden = !si;
}, 200);
$('tRiav').addEventListener('pointerdown', e => { e.preventDefault(); riavvolgiOra(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && !quale) pausa(true); });      // arriva una telefonata: il gioco aspetta
/* Esc: in pausa ci pensa il gioco; davanti a «pronti» e «arrivo» non deve far ripartire il tempo da sotto */
addEventListener('keydown', e => { if (quale && quale !== 'pausa' && quale !== 'replay' && quale !== 'assetto' && e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); } if (!$('foglio').hidden && /^Arrow(Up|Down)$/.test(e.code)) { const L = voci(), i = L.indexOf(document.activeElement); L[(i + (e.code === 'ArrowDown' ? 1 : L.length - 1)) % L.length].focus(); e.preventDefault(); e.stopImmediatePropagation(); } }, { capture: true });
/* il controller: A preme, croce e levetta scelgono.
   Il gioco da solo farebbe «A riprende dalla pausa»: col foglio aperto A sceglie una voce, quindi qui il gioco non riparte. Rispondere sì gli fa solo ignorare A finché non la lasci (niente freno a mano alla ripartenza) */
ganci.riprendi = () => !$('foglio').hidden || assettoAperto();
let prima = 0, tenuto = 0; setInterval(() => { if ($('foglio').hidden) return; const g = window.__ttPad().find(Boolean); if (!g) return; const b = i => g.buttons[i]?.pressed, x = g.axes[0] || 0, y = g.axes[1] || 0, ora = (b(0) ? 1 : 0) | (b(12) || y < -.6 ? 2 : 0) | (b(13) || y > .6 ? 4 : 0) | (b(14) || x < -.6 ? 8 : 0) | (b(15) || x > .6 ? 16 : 0), nuovi = ora & ~prima; tenuto = ora === prima ? tenuto + 1 : 0; prima = ora; const L = voci(), i = Math.max(0, L.indexOf(document.activeElement)); if (nuovi & 2) L[(i + L.length - 1) % L.length].focus(); if (nuovi & 4) L[(i + 1) % L.length].focus(); if (nuovi & 1 && L[i].tagName === 'BUTTON') L[i].click(); const lr = (tenuto > 6 ? ora : nuovi) & 24; if (lr && L[i].type === 'range') { lr & 16 ? L[i].stepUp() : L[i].stepDown(); L[i].oninput(); } }, 60);

/* ---- si apre ---- */
document.title = 'Turbo Tiramisù: ' + nomeP;
scegliHud(hud()); scegliNomi(nomi()); scegliQualita(['auto', 'leggera', 'media', 'alta'][IMP.qualita] || 'auto');
scriviCursore('audVol', IMP.volume / 100); scriviCursore('rivaliS', IMP.rivali / 100); scriviCursore('ventoS', IMP.vento / 100);
$('tel').classList.add('mini'); if (IMP.muto) audioToggle(false);
{ const v = leggi('vista', {}).v; if (VISTE.includes(v)) scegliVista(v); }
mettiDistanza();
ordina(); pausa(true);
let n = 0; const attendi = () => { if (++n < 8 || !caratteri.si) { requestAnimationFrame(attendi); return; } $('velo').classList.add('su'); setTimeout(() => { $('velo').hidden = true; }, 800); pronti(); };      // qualche quadro disegnato dietro la serranda: i programmi della scheda video si preparano lì
requestAnimationFrame(attendi);
window.__tt = { segnaProva, O, IMP, conto, alConto, arrivo, parti, sessione, get quale() { return quale; }, inGara };
