/* IL CODICE DEL PILOTA e IL PILOTA «MEDIO».
   Codice: una riga da copiare e incollare per portare un pilota da un telefono all'altro, o dalla pagina dell'editor al gioco. Dentro non c'è il modello: ci sono le scelte.
   Ogni pezzo è scritto con un'impronta del suo NOME (tre lettere), non col suo posto nell'elenco: aggiungere o riordinare i pezzi non rovina i codici già in giro. */
import { SCELTE, MANOPOLE, aCaso } from './pilota_generatore.js';
const INIZIO = 'TT1-', impronta = t => { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return (h % 46656).toString(36).padStart(3, '0'); };
export function inCodice(p) { let t = INIZIO; for (const k in SCELTE) t += impronta(k) + impronta(p[k]); for (const k in MANOPOLE) { const v = Math.round((p[k] || 0) * 100); if (v) t += impronta(k) + (v + 100).toString(36).padStart(3, '0'); } return t + impronta('numero') + (p.numero | 0).toString(36).padStart(3, '0'); }
/* restituisce le scelte lette, o null se non è un codice. Un pezzo che questa versione non conosce si salta; controlla() mette quello di partenza */
export function daCodice(t) { const m = /TT1-([0-9a-z]+)/i.exec(String(t).replace(/\s+/g, '')); if (!m || m[1].length % 6 || m[1].length < 60) return null; const T = m[1].toLowerCase(), S = {}, M = {}, p = {}; for (const k in SCELTE) S[impronta(k)] = k; for (const k in MANOPOLE) { M[impronta(k)] = k; p[k] = 0; }      /* i cursori al centro nel codice non ci sono */
  let presi = 0; for (let i = 0; i < T.length; i += 6) { const a = T.slice(i, i + 3), b = T.slice(i + 3, i + 6); if (S[a]) { const v = SCELTE[S[a]].find(x => impronta(x) === b); if (v !== undefined) { p[S[a]] = v; presi++; } } else if (M[a]) p[M[a]] = Math.max(-1, Math.min(1, (parseInt(b, 36) - 100) / 100)); else if (a === impronta('numero')) p.numero = parseInt(b, 36); }
  return presi > 9 ? p : null; }
/* MEDIO: a caso, ma uno che incontri al bar. Cursori vicini al centro, pezzi normali, al massimo una cosa da mangiare in mano. Le esagerazioni le mette chi gioca (o il dado) */
const NORMALI = { capelli: ['corti', 'riga di lato', 'ciuffo', 'spettinati', 'frangetta', 'carré', 'lunghi', 'mossi', 'coda', 'ricci', 'pelato', 'chignon', 'a spazzola'], occhi: ['normali', 'normali', 'spalancati', 'a mandorla', 'assonnati'], naso: ['normale', 'bottone', 'patata', "all'insù", 'aquilino', 'largo'], sopracciglia: ['dritte', 'ad arco', 'folte'], bocca: ['chiusa', 'denti', 'denti', 'ghigno'],
  disegno: ['tinta unita', 'fasce', 'righe', 'strisce', 'freccia', 'salopette'], bottone: ['tondo', 'quadrato'], corpo: ['stecco', 'barile', 'triangolo'], posa: ['sui fianchi', 'saluta'] };
export function medio(seme = 1 + Math.random() * 1e5 | 0) {
  const p = aCaso(seme); let s = seme * 16807 % 2147483647; const r = () => { s = s * 48271 % 2147483647; return s / 2147483647; }, uno = L => L[r() * L.length | 0], donna = r() < .5; for (let i = 0; i < 4; i++) r();
  for (const k in NORMALI) p[k] = uno(NORMALI[k]); for (const k in MANOPOLE) p[k] = +((r() * 2 - 1) * .16).toFixed(2);
  if (donna && p.capelli === 'pelato') p.capelli = 'coda';
  p.genere = +((donna ? 1 : -1) * (.2 + r() * .4)).toFixed(2); p.sorriso = +(.2 + r() * .3).toFixed(2); p.collone = 0; p.boccaGrande = +(r() * .2).toFixed(2);
  p.pelle = uno(SCELTE.pelle.slice(0, 7)); p.tinta = uno(SCELTE.tinta.slice(0, 9).filter((_, i) => i !== 4 && i !== 6 && i !== 7)); p.iride = uno(SCELTE.iride.slice(0, 6));
  p.baffi = !donna && r() < .2 ? 'baffetti' : 'niente'; p.barba = !donna && r() < .4 ? uno(['un giorno', 'una settimana', 'pizzetto', 'piena']) : 'niente'; p.ciglia = donna && r() < .7 ? 'naturali' : 'niente';
  p.occhiali = r() < .2 ? uno(['tondi', 'da vista']) : 'niente'; p.sopra = r() < .15 ? 'cappellino' : 'niente'; p.collo = 'niente'; p.piedi = 'scarpe'; p.destra = 'niente'; p.sinistra = p.posa === 'sui fianchi' && r() < .3 ? uno(['banana', 'salame', 'chiave inglese', 'cono gelato', 'baguette']) : 'niente'; return p; }
