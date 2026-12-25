/* LE POSE DEL PILOTA (Lorenzo, 25 dicembre 2026: «più pose, che cambino proprio posizione e gambe anche»).
   Uno scheletro piccolo: il busto (con testa e cappello) è un blocco che si sposta e si piega attorno all'anca, le gambe vanno da anca a ginocchio a piede, le braccia da spalla a gomito a mano.
   Misure delle gambe in lunghezze di gamba (1 = gamba tesa), delle braccia in lunghezze di braccio: così la posa regge anche coi trampoli o con le braccia da scimmia.
   busto, capo = giri in radianti [avanti, attorno, di lato]; g(q) = [ginocchio, piede, giro del piede] rispetto all'anca; b(q) = [gomito, mano] rispetto alla spalla; q = -1 a sinistra di chi guarda, +1 a destra.
   Una braccia null = come nella posa normale (sul fianco, o con l'oggetto in mano). su = quanto sta sollevato da terra; gira = la figura si volta di fianco (la testa torna a guardarti): di fronte una gamba avanti e una indietro non si vedono. */
const DR = q => [[0, -.5, .02], [0, -1, 0], [0, q * .12, 0]];
export const POSE = {
  'sui fianchi': null,
  saluta: { g: null, b: q => q > 0 ? [[.24, .02, .08], [.32, .48, .14]] : null },
  esulta: { g: null, b: q => [[.24, .02, .08], [.32, .48, .14]] },
  conserte: { g: q => q > 0 ? [[.10, -.5, .10], [.16, -.98, .16], [0, .5, 0]] : DR(q), b: null, conserte: true, capo: [-.06, 0, .08] },
  passeggia: { gira: .85, busto: [.04, 0, 0], capo: [0, -.55, 0], g: q => q > 0 ? [[0, -.46, .24], [0, -.90, .42], [-.35, 0, 0]] : [[0, -.50, .02], [0, -.88, -.42], [.55, 0, 0]], b: q => q > 0 ? [[.12, -.28, -.16], [.12, -.50, -.10]] : [[.10, -.26, .12], [.06, -.30, .44]] },
  corre: { gira: 1.0, busto: [.30, 0, 0], capo: [-.22, -.65, 0], g: q => q > 0 ? [[0, -.12, .48], [0, -.56, .44], [.10, 0, 0]] : [[0, -.46, -.18], [0, -.62, -.66], [1.25, 0, 0]], b: q => q > 0 ? [[.16, -.24, -.26], [.14, -.38, .06]] : [[.14, -.22, .18], [.04, .06, .42]], su: .10 },
  salta: { busto: [-.10, 0, 0], g: q => [[q * .34, -.26, .30], [q * .22, -.62, -.12], [.75, q * .3, 0]], b: q => [[.30, .10, .04], [.46, .52, .06]], su: .55 },
  balla: { busto: [0, .25, -.14], capo: [0, -.1, .16], g: q => q > 0 ? [[.24, -.46, .10], [.56, -.88, .10], [0, .7, 0]] : [[-.06, -.48, .14], [.02, -.96, 0], [0, -.2, 0]], b: q => q > 0 ? [[.26, .22, .06], [.48, .62, .10]] : null },
  squat: { busto: [.30, 0, 0], capo: [-.20, 0, 0], g: q => [[q * .36, .02, .42], [q * .30, -.50, .10], [0, q * .5, 0]], b: q => [[.26, -.22, -.04], [.30, .04, -.02]], occupate: true, bilanciere: 'spalle' },
  calcio: { busto: [-.12, 0, .34], capo: [0, 0, -.24], g: q => q > 0 ? [[.44, -.02, .16], [.92, .22, .24], [-.4, .3, 1.25]] : [[-.03, -.5, .08], [.02, -.98, 0], [0, -.4, 0]], b: q => q > 0 ? [[.16, -.12, .22], [.06, .10, .42]] : [[.20, -.18, .16], [.06, .02, .40]] },
  albero: { g: q => q > 0 ? [[.46, -.36, .14], [-.02, -.52, .12], [.2, .2, -1.1]] : DR(q), b: null, giunte: true },
  inginocchiato: { gira: .85, busto: [.06, 0, 0], capo: [0, -.55, 0], g: q => q > 0 ? [[.04, .02, .46], [.04, -.50, .44], [0, 0, 0]] : [[-.02, -.46, .02], [-.02, -.46, -.48], [1.45, 0, 0]], b: q => q < 0 ? [[.12, -.04, .22], [.04, .12, .52]] : null },
  'piede sulla gomma': { gira: .7, busto: [.10, 0, 0], capo: [0, -.45, 0], g: q => q > 0 ? [[.10, -.12, .44], [.10, -.60, .46], [0, .1, 0]] : DR(q), b: q => q > 0 ? [[.16, -.24, .14], [.02, -.42, .42]] : null, gomma: 'piede' },
  seduto: { busto: [-.06, 0, 0], g: q => [[q * .12, -.02, .50], [q * .14, -.46, .62], [-.15, q * .25, 0]], b: q => [[.10, -.26, .08], [.02, -.44, .34]], gomma: 'sedile' },
  'al volante': { busto: [-.16, 0, 0], capo: [.10, 0, 0], g: q => [[q * .12, .08, .48], [q * .12, -.26, .84], [-.85, 0, 0]], b: null, volante: true, occupate: true, gomma: 'sedile' },
  sdraiato: { busto: [0, 0, .98], capo: [0, 0, -.40], g: q => q > 0 ? [[.40, .16, .26], [.66, -.18, .20], [0, .5, .9]] : [[.50, -.02, .04], [.98, -.04, 0], [0, .5, 1.3]], b: q => q < 0 ? [[.40, -.20, .12], [.42, .22, .20]] : [[.06, -.26, .10], [.02, -.50, .12]] },
  verticale: { busto: [0, 0, Math.PI], g: q => q < 0 ? [[.05, .48, .06], [.05, .98, 0], [Math.PI, 0, 0]] : [[.22, .42, .20], [-.06, .60, .10], [2.6, 0, .8]], b: q => [[.34, .10, .10], [.40, .52, .22]], occupate: true },
  bicipiti: { g: q => [[q * .10, -.5, .04], [q * .20, -.97, 0], [0, q * .45, 0]], b: q => [[.42, .02, 0], [.36, .36, .04]], muscoli: true },
  stacco: { busto: [.50, 0, 0], capo: [-.42, 0, 0], g: q => [[q * .22, -.42, .26], [q * .16, -.90, .02], [0, q * .4, 0]], b: q => [[.06, -.28, .10], [.05, -.56, .16]], occupate: true, bilanciere: 'mani' },
  pizzaiolo: { capo: [-.10, 0, .10], g: q => q > 0 ? [[.12, -.48, .12], [.20, -.95, .14], [0, .5, 0]] : DR(q), b: q => q > 0 ? [[.28, .12, .06], [.34, .60, .12]] : null, pizza: true }
};
