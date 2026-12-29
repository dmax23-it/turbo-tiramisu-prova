/* =====================================================================
   STATO: l'unico posto per ciò che CAMBIA ed è condiviso tra più moduli.
   Un modulo può leggere una variabile importata da un altro, ma non può darle un valore nuovo: JavaScript lo vieta.
   Le proprietà di un oggetto invece sì. Quindi: si importa "stato" e si scrive stato.mode='pista'.
   Regola: se una cosa cambia e la usa un solo modulo, resta lì dentro. Se la usano in due, sta qui.
   Questo file non importa nulla: è la base di tutti gli altri.
   ===================================================================== */
export const stato={
  // pista e tempo
  mode:'pista',          // 'pista' | 'piazzale'
  pista:'originale',     // quale pista è montata (vedi piste.js)
  trackIdx:0,            // punto della linea centrale più vicino all'auto
  gara:false,            // true mentre c'è una gara: i giri non contano come record delle prove (la scia aiuta) e il fantasma non si vede
  altra:false,           // in gara: true mentre la fisica lavora per l'auto di un avversario
  aria:1,                // quanta resistenza dell'aria prende l'auto: 1 = tutta, meno se è nella scia di un'altra (gara.js)
  simT:0,                // tempo della simulazione, in secondi
  pausa:false,           // in pausa il tempo della simulazione non avanza
  attesa:null,           // dopo un riavvolgimento (riavvolgi.js) tutto resta fermo finché non premi X o riavvolgi ancora. Vale il numero della gara
                         // in cui è successo: se intanto la gara comincia o finisce, l'attesa decade da sola (main.js)
  nastro:null,           // la moviola del riavvolgimento mentre gira (riavvolgi.js): da dove, fin dove, a che punto
  replay:null,           // il replay mentre lo guardi (replay.js): la posa da disegnare (posa) e la telecamera (cam). La fisica è ferma e non la vede
  dopoReplay:false,      // usciti dal replay si aspetta A o X come dopo un riavvolgimento: la scritta lo dice
  intoppo:null,          // 'scheda' = la scheda video se n'è andata e si aspetta che torni; 'errore' = troppi errori di fila, gioco fermo (rete.js). Il tempo non avanza e la corsa tace
  menu:false,            // true mentre è aperto il garage (menuauto.js): il banco si ferma e non disegna, la scheda video lavora per il menu
  // auto
  L:2.5, T:1.5,          // passo e carreggiata: cambiano con l'auto scelta (li imposta applyCar)
  prevW:null,            // posizione delle ruote al fotogramma prima, per i segni a terra
  skVia:0,               // segni a terra più vecchi già tolti dall'elenco (la vista 3D deve saperlo)
  lastLand:null,         // ultimo atterraggio: {v, t, h, at}
  // cronometro
  best:null,             // giro migliore: {time, splits, ghost}
  assetti:{},            // l'assetto lasciato su ogni auto speciale, più 'tuo' per Classica, Corta e Lunga (cambiaAuto in salvataggi.js)
  cerchio:null,          // cerchio scelto a mano: {auto, cerchio}; null = di serie. Sta fuori da P perché è solo estetica (cerchi.js)
  rivaliDiSerie:null,    // {rapporto finale, differenziale} di serie per gli avversari con la tua stessa auto: li mette il gioco del cliente (ponte.js); null = copiano i tuoi
  forme:0,               // forma delle auto nel 3D: 0 = per ogni auto quella scelta da Lorenzo (V2_SCELTE e V3_SCELTE in forme2.js), 1 = tutte v1, 2 = tutte v2, 3 = le v3 in prova. Solo grafica
  ruote:'vecchia',       // come si disegnano le ruote nel 3D: 'vecchia' (tutte uguali, 0,32 m × il cursore) o 'vere' (misura di serie di ogni auto, regola del 21 dicembre 2026). Solo grafica
  setupN:1,              // numero dell'assetto in uso
  // schermo e telecamera
  view:'ibrida',         // 'ibrida' | 'plastico' | '2d'
  sez:['dove'],          // sezioni del pannello lasciate aperte
  ora:'tipica',          // ora del giorno nel 3D, per le piste con un paesaggio (paesaggio.js): 'tipica' della pista | 'giorno' | 'tramonto' | 'caso' | 'spento' = com'era prima. Solo grafica
  oraVera:'giorno',      // quella che si vede adesso ('tipica' e 'caso' ne scelgono una)
  qualita:'auto',        // qualità grafica scelta: auto, alta, media, leggera (livelli in prestazioni.js)
  cruscotto:'segmenti',  // aspetto delle scritte in pista: 'lancetta' | 'segmenti' | 'bacheca' (cruscotto.js)
  targhette:'nastro',    // nomi sopra le auto: 'nastro' | 'smalto' | 'etichetta' (targhette.js)
  dprMax:2, ombre:2048,  // punti disegnati per punto di schermo (massimo) e lato della mappa delle ombre: li imposta la qualità
  W:0, H:0,              // dimensioni della vista, in pixel
  ppm:12, ppmBase:12,    // pixel per metro: attuale e di partenza
  VCX:0, VCY:0, freeT:0, freeB:0, HUD:[],   // zona libera dello schermo: centro, bordo alto e basso, riquadri da evitare
  mapSize:2,             // minimappa: 0 nascosta, 1 piccola, 2 media, 3 grande
  // aiuti
  WARN_T:1,              // anticipo dell'avviso di frenata, in secondi
  LINEA_T:2,             // quanti secondi prima dell'avviso compare la linea sulla pista
  LINEA_COMODA:0.6,      // linea a sfumatura: gialla finché frenare in quel punto chiede al massimo questa quota della frenata possibile
  // motore (solo suono e telemetria) e controller
  gear:1, rpm:900,
  staccata:false,        // sta arrivando una curva per cui si frena (da assistenza.js): l'automatico scala prima
  padRef:null,           // il controller collegato, per la vibrazione
  // nomi evidenziati negli elenchi salvati
  carOn:null, mineOn:null,
};

/* GANCI: le dipendenze vanno in un verso solo (la fisica non conosce l'audio né il pannello).
   Quando un modulo di base deve AVVISARE chi sta sopra, chiama un gancio; chi sta sopra ci appende la sua funzione.
   Come un campanello: chi suona non sa chi c'è in casa. Se non c'è nessuno (default), non succede nulla. */
export const ganci={
  riprendi:()=>false,       // A sul controller mentre il gioco è in pausa: true se ha ripreso (schermo.js)
  atterraggio(vrel){},   // dalla fisica, con la velocità verticale in m/s → audio: botto
  urto(v,x,y){},         // dalla gara: la tua auto ha toccato un'altra a v m/s nel punto x, y → botto e scintille
  gara(){},              // dalla gara: è cambiata la fase (griglia, via, arrivo, fine) → interfaccia e vista 3D
  giroChiuso(){},       // dal cronometro → archivio dei tempi: un giro finito, con i settori
  giroAnnullato(){},    // dal riavvolgimento → archivio dei tempi: quel giro non è mai finito
  giroFinito(){},        // dal cronometro → interfaccia: aggiorna l'elenco dei giri
  targhette(){},         // da targhette.js: è cambiato l'aspetto dei nomi → vista 3D: li ridipinge
  ridimensiona(){},      // dalla vista 2D, quando cambia la finestra → vista 3D
  riavvolto(s){},        // dall'interfaccia: sei tornato indietro di s secondi → registratore (lo annota)
};

export const G3={ok:false,tried:false};              // la scena 3D: la riempie vista3d.js, gli altri guardano se c'è
export const $=id=>document.getElementById(id);
