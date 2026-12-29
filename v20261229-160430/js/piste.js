/* =====================================================================
   LE PISTE: solo dati, nessun calcolo. Per aggiungerne una basta un altro blocco qui sotto.
   Due modi: per punti (ctrl + colline) o per tratti (tratti: la strada scritta pezzo per pezzo, con salite e inclinazioni). larga = larghezza, 18 m se manca.
   - ctrl: punti da cui passa la linea centrale, in metri (x est, y nord). La curva tra i punti la fa pista.js
   - colline: rilievi larghi e dolci [x, y, altezza, ampiezza]
   - le posizioni "s" sono metri di linea centrale dal traguardo; "lat" = metri di lato (+ sinistra, − destra)
   ===================================================================== */
export const PISTE={
  originale:{
    nome:'Originale', nota:'800 m. Salto sul rettilineo di partenza, collina e tratto ondulato in fondo al rettilineo basso.',
    ctrl:[[0,7],[63,0],[104,9],[124,38],[115,67],[81,74],[58,90],[59,119],[90,133],[131,124],[158,95],[167,54],[162,14],[144,-22],[108,-40],[63,-40],[27,-49],[-13,-47],[-43,-31],[-52,-4],[-38,18]],
    colline:[
      [138,84, 6.0,30],   // collina sul curvone a destra: salita, cresta, discesa
      [72,103, 3.0,20],   // dosso nelle esse
      [56,-44,-3.0,34],   // avvallamento sul rettilineo basso
    ],
    /* SALTO sul rettilineo di partenza, subito dopo il traguardo (s = metri di linea centrale dall'arrivo):
       - da 10 a 24 m: rampa che si fa sempre più ripida, fino al labbro (0,8 m, pendenza 11 %)
       - dal labbro: discesa lunga 60 m fino a −2,8 m (zona di atterraggio), poi risalita in 40 m, già dentro la curva
       Nessuna forma va bene a tutte le velocità: più vai forte, più lontano atterri. Questa è disegnata per atterrare
       morbido fino a ~100 km/h (2–4 m/s di velocità verticale); a 120 è duro, a 140 durissimo (atterri sulla risalita). */
    rampa:{H:0.8,L0:10,Lr:14,dip:3.6,Ld:60,Lu:40,S1:130,WIN:14,WOUT:26},
    onde:{a:[98,-41], b:[30,-48], larghezza:12, h:0.07},   // tratto ondulato tra due punti
    paesaggio:'salumi', oraTipica:'pomeriggio', rifinita:true,      // cielo, colline, oggetti e cose che volano (paesaggio.js); rifinita: asfalto vissuto, ciuffi d'erba, detriti, bagliore. Solo disegno
    alberi:420, tela:2048, maglia:1.1,                      // 3D: numero di alberi, lato della texture in pixel, passo della griglia in metri
    /* TELECAMERE DEL REPLAY (replay.js), come in TV: ognuna riprende un tratto, dal metro «da» fino al «da» della successiva.
       - fissa:    piantata a bordo pista (s, lat come sopra; h = metri sopra il terreno), ruota e zooma per seguire l'auto
       - carrello: corre su un binario parallelo alla pista, a «lat» metri di lato, un po' dietro l'auto
       - alto:     da un elicottero che insegue, h metri sopra e «dist» metri dietro
       Più metri di lato e più in alto = più pista nell'inquadratura ma auto più piccola (lo zoom la riporta grande, fino a un tele da 6°) */
    telecamere:[
      {da:775, tipo:'fissa', s:30, lat:26, h:7},             // il salto del rettilineo, di fianco
      {da:70,  tipo:'fissa', s:120, lat:-22, h:9},           // fine rettilineo e prima curva
      {da:180, tipo:'alto', h:26, dist:26},                  // le esse col dosso, dall'elicottero
      {da:285, tipo:'fissa', s:300, lat:26, h:8},            // la curva in cima
      {da:365, tipo:'carrello', lat:-16, h:6},                 // il curvone in discesa, col binario di fianco, dal lato interno: i cartelli di frenata (15,8 m a sinistra) restano dietro l'auto. Dall'esterno a 24 m il 100 del 405 le passava davanti; a 12 m le stava addosso
      {da:440, tipo:'fissa', s:475, lat:-14, h:6},             // la frenata prima dell'uscita, da davanti e dall'interno: se l'auto va larga accanto al 50 (455), il cartello le resta alle spalle
      {da:480, tipo:'fissa', s:520, lat:26, h:8},            // l'uscita del curvone
      {da:560, tipo:'fissa', s:610, lat:12, h:3},            // il rettilineo basso ondulato, bassa e col tele. A 12 m, davanti ai cartelli: a 24 m il 100 del 600 copriva l'auto in arrivo
      {da:680, tipo:'fissa', s:725, lat:22, h:11},           // il tornante (più vicina e più alta: a 26 m un albero copriva il cartello)
    ],
  },
  dossi:{
    nome:'Dossi e terra', nota:'Rettilineo lungo con dosso, curvone con cunette e buche, tre avvallamenti profondi, tratto in terra battuta.',
    paesaggio:'campagna', oraTipica:'giorno',      // solo disegno (paesaggio.js)
    ctrl:[[0,0],[40,0],[80,0],[120,0],[160,0],[200,0],[240,0],[280,0],[316,8.3],[338.7,31],[347,62],[338.7,93],[316,115.7],[285,124],[245,124],[205,124],[172,127],[148,142],[138,168],[129,196],[106,217],[72,222],[42,206],[28,178],[10,152],[-22,134],[-60,122],[-93,98],[-104,60],[-86,20],[-45,1]],
    colline:[[70,185,2.5,34],[-70,70,3.0,36]],
    /* Rilievi larghi quanto la pista. I primi tre tipi muovono le RUOTE rispetto alla scocca (lavorano le sospensioni);
       il dosso muove tutta l'auto, e se lo prendi abbastanza forte le ruote si staccano. */
    rilievi:[
      {tipo:'dosso', s:112, su:9, giu:24, h:0.80},              // sul rettilineo: 80 km/h → 24 cm da terra, 120 → 1,2 m
      {tipo:'cunette', s:303, fine:352, passo:7, h:0.085},       // onde di traverso, ogni 7 m, all'ingresso del curvone
      {tipo:'buche', s:360, fine:462, lista:[                    // [s, lat, raggio, profondità] in metri
        [364,6.6,1.5,.13],[365,-1,1.6,.13],[371,3.4,1.5,.13],[372,-5.5,1.7,.14],[378,7,1.6,.14],[379,-2.6,1.5,.13],[385,1,1.7,.14],[386,5.6,1.4,.11],
        [392,-6.5,1.6,.14],[393,7,1.7,.15],[399,2.8,1.6,.14],[400,-3,1.5,.13],[406,6,1.7,.15],[407,-.8,1.6,.14],[413,-5.8,1.7,.15],[414,4,1.5,.14],
        [420,7,1.7,.17],[421,.6,1.6,.14],[427,-3.6,1.7,.15],[428,5,1.7,.15],[434,2,1.6,.14],[435,-7,1.6,.14],[441,6.4,1.8,.17],[442,-1.4,1.6,.14],
        [448,3,1.7,.15],[449,-5,1.7,.15],[455,5.8,1.7,.15],[456,-.5,1.6,.14]]},
      {tipo:'avvallamento', s:496, lungo:15, p:0.38},           // tre conche sempre più profonde prima della terra
      {tipo:'avvallamento', s:522, lungo:16, p:0.46},
      {tipo:'avvallamento', s:549, lungo:17, p:0.54},
    ],
    terra:[640,806],                                             // da dove a dove la pista è in terra battuta
    cartelli:[[70,'DOSSO'],[280,'CUNETTE'],[354,'BUCHE'],[478,'CONCHE'],[612,'TERRA']],
    /* TELECAMERE DEL REPLAY (come sull'Originale: tipi e campi spiegati là). La barriera è a 20,6 m dal centro: le fisse stanno a 24, fuori */
    telecamere:[
      {da:85,  tipo:'fissa', s:135, lat:-15, h:1.5},          // il dosso del rettilineo, di fianco, vicina e quasi a terra: si vede la luce sotto le ruote (a 24 m l'auto era piccola sull'orizzonte).
                                                               // Dall'85: prima il cartello DOSSO (70), dal suo lato e più vicino all'obiettivo, copriva l'auto; fin lì resta l'elicottero
      {da:165, tipo:'fissa', s:150, lat:22, h:10},            // dopo l'atterraggio, da dietro e in alto: l'auto si allontana verso il curvone. La fissa bassa del dosso, girandosi, aveva davanti i cartelli 100 e 50 e il CUNETTE
      {da:250, tipo:'carrello', lat:20, h:14},                 // il curvone a sinistra con cunette e buche, dall'interno e alto: le sospensioni che lavorano. Più basso i cartelli BUCHE (ce n'è uno per lato) coprivano il quadro
      {da:515, tipo:'fissa', s:530, lat:24, h:3},             // le tre conche, bassa: il muso che affonda e si rialza. Dal 515: prima i cartelli CONCHE (478) e 100 stavano tra noi e l'auto e la coprivano
      /* Ingresso nella terra. Il cartello TERRA (612) è un'immagine che si gira sempre verso la telecamera, a 15,8 m dal centro, larga 11,7 m e alta da 0,7 a 4,5:
         è dentro la via di fuga. Senza aiuti la Catorcham esce a sinistra fino a 20 m dal centro e rientra passandoci accanto (nastro delle clip, 23-29 s).
         Regola: l'auto deve essere più vicina alla telecamera del cartello. Mentre è prima del 612 lo è vista da sinistra e da dietro; dal 612 vista da destra. */
      {da:560, tipo:'carrello', lat:-14, h:8},                 // da destra e alto: in pista l'auto ha il cartello di là
      {da:597, tipo:'fissa', s:585, lat:34, h:14},             // da sinistra e da dietro, alta: se l'auto va nella sabbia, il TERRA le resta alle spalle
      {da:612, tipo:'carrello', lat:-14, h:8},                 // il rientro da destra: l'auto passa davanti al cartello, non dietro
      {da:640, tipo:'fissa', s:740, lat:-24, h:11},            // la terra battuta dall'esterno della sinistra, alta: i traversi si leggono da qui. Dal 640, dopo il cartello TERRA: dal 595 il cartello copriva l'auto per intero per oltre un secondo (clip della Catorcham)
      {da:800, tipo:'alto', h:26, dist:26},                    // destra-sinistra dopo la terra, dove la pista si attorciglia: elicottero
    ],
    alberi:700, tela:4096, maglia:0.8, bucheVere:true,
  },
  parabolica:{
    nome:'Parabolica', nota:'4 km, larga 24 m. Rettilineo da un chilometro, scollino, due S, compressione in discesa, parabolica inclinata di 30°. Crepe e buche sparse.',
    paesaggio:'parco', oraTipica:'giorno',      // solo disegno (paesaggio.js)
    larga:24, pesoMax:3,                                         // in parabolica la curva schiaccia l'auto a terra oltre il doppio del suo peso: qui il tetto di 2 sarebbe stretto
    /* PISTA A TRATTI: [metri, raggio, salita %, inclinazione °]. Raggio 0 = dritto, + = curva a sinistra, − = a destra.
       Inclinazione: + = più basso a sinistra, − = più basso a destra. Se ha lo stesso segno del raggio aiuta la curva, se è opposto la rende più difficile.
       Il numero nel commento è il metro a cui comincia. Per cambiare il disegno: strumenti/disegna_pista.py, che trova le lunghezze per chiudere il giro */
    tratti:[
      [775.0, 0, 0, 0],   // 0: rettilineo (traguardo a 100 m)
      [145.0, 0, 4.5, 0],   // 775: salita allo scollino
      [117.3, 480, -4, 2],   // 920: scollino e semicurva a sinistra
      [125.0, 0, -4, 0],   // 1037: staccata
      [103.9, -48, 6, -8],   // 1162: destra decisa in salita
      [75.0, 0, 6, 0],   // 1266: respiro
      [77.9, 72, 4, 7],   // 1341: prima S: sinistra
      [86.6, -62, 3, -9],   // 1419: prima S: destra
      [35.0, 0, 2, 3],   // 1506: tra le due S
      [79.0, 58, 1, -4],   // 1541: seconda S: sinistra
      [71.4, -66, 0, -10],   // 1620: seconda S: destra
      [75.0, 0, 0, 0],   // 1691: cresta
      [88.7, -62, -7, -4],   // 1766: destra in discesa
      [95.0, 0, -7.5, 0],   // 1855: dritta in discesa
      [50.4, 85, -6, 10],   // 1950: sinistra in compressione
      [44.5, 85, 5, 10],   // 2000: sinistra in compressione, uscita
      [121.5, -120, 5, -8],   // 2045: prima destra aperta
      [45.0, 0, 3, 0],   // 2166: tra le destre
      [126.5, -145, 2, -12],   // 2211: seconda destra aperta
      [149.5, 0, 0, 6],   // 2338: dritta di dietro
      [78.5, 75, -1, 9],   // 2487: sinistra
      [588.9, 0, -1.6, 0],   // 2566: dritta verso la parabolica
      [50.0, 0, -1, -6],   // 3155: la strada comincia a inclinarsi
      [79.6, -380, 0, -14],   // 3205: parabolica: ingresso largo
      [75.4, -240, 0, -23],   // 3284: parabolica: stringe
      [351.3, -165, 0, -30],   // 3360: parabolica
      [75.4, -240, 0, -23],   // 3711: parabolica: allarga
      [79.6, -380, 0, -14],   // 3786: parabolica: uscita larga
      [60.0, 0, 0, -6],   // 3866: la strada torna piana
      [70.0, 0, 0, 0],   // 3926: uscita e traguardo
    ],
    /* TELECAMERE DEL REPLAY: qui conta la velocità. Tele sui rettilinei (l'auto arriva da lontano e cresce), carrello sulla parabolica,
       elicottero sulle due S. La barriera è a 23,6 m dal centro: le fisse stanno a 28 */
    telecamere:[
      {da:0,    tipo:'fissa', s:40, lat:-14, h:5},            // il rettilineo da un chilometro, da dietro col tele: l'auto si allontana e la strada si stringe
      {da:775,  tipo:'fissa', s:990, lat:16, h:1.2},          // lo scollino, bassa all'interno della semicurva: l'auto spunta dalla cresta
      {da:1000, tipo:'fissa', s:1172, lat:28, h:8},           // staccata e destra in salita, dall'esterno: la frenata più forte del giro
      {da:1262, tipo:'alto', h:26, dist:26},                   // le due S: elicottero (nella S i cartelli PENDE FUORI entrano ogni tanto nel quadro: sono a bordo pista)
      {da:1770, tipo:'fissa', s:2010, lat:32, h:12},          // la compressione in discesa, dall'interno, in alto e lontana: la curva inclinata si vede in diagonale
      {da:2045, tipo:'carrello', lat:30, h:6},                 // le due destre aperte, dall'esterno
      {da:2340, tipo:'fissa', s:2505, lat:-28, h:6},          // la sinistra prima del rettilineo verso la parabolica
      {da:2580, tipo:'fissa', s:3080, lat:15, h:2},           // il rettilineo verso la parabolica, di fronte col tele: l'auto arriva di muso da 500 m. Al 3150 i cartelli PARABOLICA (uno per lato) coprivano il quadro
      {da:3160, tipo:'alto', h:14, dist:36},                  // la parabolica: elicottero basso e lontano, guarda lungo il muro di 30°. Le fisse all'interno avevano gli alberi davanti: l'auto arriva lungo il muro di 30°, visto di sbieco. Coi carrelli e dal centro lo zoom mostrava solo le lastre
    ],
    rilievi:[
      /* crepe: da/a = metri di lato tra cui passa, h = scalino, storta = metri di anticipo tra un capo e l'altro */
      {tipo:'crepa', s:330,  da:-12, a:4,   h:.022, storta:5},
      {tipo:'crepa', s:585,  da:-5,  a:12,  h:.026, storta:-7},
      {tipo:'crepa', s:1092, da:-12, a:12,  h:.028, storta:4},      // in piena staccata
      {tipo:'crepa', s:1284, da:-4,  a:12,  h:.032, storta:-3},
      {tipo:'crepa', s:1523, da:-12, a:12,  h:.030, storta:6},
      {tipo:'crepa', s:1712, da:-12, a:5,   h:.034, storta:3},
      {tipo:'crepa', s:1898, da:-12, a:12,  h:.034, storta:-5},
      {tipo:'crepa', s:2184, da:-12, a:3,   h:.032, storta:4},
      {tipo:'crepa', s:2382, da:-12, a:12,  h:.036, storta:0},      // dritta: tutto l'asse insieme
      {tipo:'crepa', s:2391, da:-12, a:12,  h:.036, storta:0},
      {tipo:'crepa', s:2760, da:-6,  a:12,  h:.028, storta:8},
      {tipo:'crepa', s:3045, da:-12, a:12,  h:.026, storta:-4},
      {tipo:'crepa', s:3475, da:-12, a:2,   h:.016, storta:3},      // nella parabolica, piccola
      /* conche: [s, lat, raggio, profondità]. Larghe e dolci: un lato dell'auto scende */
      {tipo:'conche', lista:[[455,-4,9,.10],[1225,-6,7,.11],[1590,5,7,.12],[1960,3,8,.12],[2275,-5,8,.13],[2470,4,9,.14],[2900,-3,10,.12],[3405,4,9,.08]]},
      /* buche: stretta e profonda */
      {tipo:'buche', lista:[[700,7,1.1,.06],[1145,-3,1.2,.07],[1336,-7,1.2,.08],[1492,4,1.2,.08],[1615,-5,1.3,.08],[1830,-7,1.3,.09],[1858,2,1.2,.08],[1938,-2,1.3,.09],
        [2155,-8,1.3,.09],[2198,3,1.2,.08],[2435,-2,1.4,.10],[2444,1.5,1.3,.09],[2500,6,1.2,.08],[2670,3,1.2,.07],[3120,-5,1.2,.07]]},
      /* avvallamenti larghi quanto la pista */
      {tipo:'avvallamento', s:1272, lungo:22, p:.16},
      {tipo:'avvallamento', s:2410, lungo:20, p:.20},
      {tipo:'avvallamento', s:2820, lungo:28, p:.14},
    ],
    cartelli:[[800,'SCOLLINO'],[1515,'PENDE FUORI'],[2345,'CREPE'],[3100,'PARABOLICA']],
    frenate:[200,150,100,50],
    alberi:1100, ppm:6, maglia:1.2,                              // 3D: ppm = pixel per metro delle piastrelle di terreno
  },
  bacino:{
    nome:'Bacino Arido', nota:'3,6 km, larga 18 m, 55 m di dislivello. Colle cieco, tornante doppio, salita lunga fino in cima e poi l\'Apribottiglie: sinistra-destra in picchiata. Asfalto liscio. Tracciato: © OpenStreetMap.',
    paesaggio:'arido', oraTipica:'giorno',      // solo disegno (paesaggio.js)
    /* PISTA A TRATTI come la Parabolica, ma non inventata: ricalca un circuito vero, Laguna Seca in California.
       Percorso da OpenStreetMap, salite e inclinazioni dal rilievo del terreno USGS; lunghezze e raggi trovati coi minimi quadrati, cioè
       cercando i valori che lasciano meno distanza possibile dalla strada vera (0,7 m in media, 5 m nella curva 11).
       Per questo i numeri non sono tondi: cambiarne uno a mano riapre il giro. La strada vera è larga da 9 a 15 m: 18 è la nostra misura per gareggiare in 8.
       Controllata poi sulla tavola tecnica del circuito (Speed Secrets, 2024): dislivello identico, inclinazioni entro circa 1,5 gradi */
    tratti:[
      [122.4, 0, 1.52, -0.2],   // 0: traguardo
      [54.7, 268.8, 8.59, 3.5],   // 122: piega a sinistra in salita
      [89.4, 0, 4.73, 2.3],   // 177: salita al colle
      [24.4, 0, -4.46, 2.6],   // 266: colle: qui l'auto perde un terzo del peso, e la strada sta già per piegare
      [85.8, 194.9, -3.77, 5.5],   // 291: curva 1: sinistra in piena discesa
      [151.6, 0, -3.81, 2.4],   // 377: staccata in discesa: la frenata più lunga del giro
      [66.8, 37.1, -4.68, 2],   // 528: curva 2, tornante doppio: prima corda
      [9.6, 61.9, -1.32, 0],   // 595: curva 2: in mezzo
      [54, 35.2, -1.32, 2.9],   // 605: curva 2: seconda corda
      [7.5, 0, 2.64, 1.9],   // 659: uscita dalla 2
      [137.6, -263.5, 0.07, -0.3],   // 666: piega a destra
      [46.4, 0, -0.1, -1.7],   // 804: staccata della 3
      [75.3, -45.5, 0.14, -1.2],   // 850: curva 3: destra
      [190.5, 0, 0.13, -1.4],   // 925: dritto tra 3 e 4
      [74.8, -59.6, -0.02, -1.5],   // 1116: curva 4: destra
      [110.7, 0, -0.08, -1.2],   // 1191: dritto dopo la 4
      [107.9, -303.8, 0.66, -1],   // 1302: piega a destra veloce
      [102.6, 0, 1.06, -1.2],   // 1409: dritto verso la 5
      [82.6, 0, 1.02, 0.2],   // 1512: staccata della 5
      [74.1, 51.2, 4.37, 3.3],   // 1595: curva 5: sinistra
      [55.4, 98, 2.21, 8.3],   // 1669: curva 5: uscita in salita
      [101.8, 0, 5.7, 1.9],   // 1724: salita
      [101.8, 0, 5.25, 0.3],   // 1826: salita, ancora
      [96.8, 0, 3.62, 2.6],   // 1928: staccata della 6
      [39.1, 40.9, 0.16, 5.7],   // 2024: curva 6: sinistra
      [49.2, 0, -2.87, 3.7],   // 2064: dopo la 6
      [120.2, 269.7, 11.5, 2.8],   // 2113: salita ripida, piega a sinistra
      [85.8, 0, 11.18, 1.7],   // 2233: salita ripida
      [145.8, 0, 7.06, 0.5],   // 2319: salita verso l'Apribottiglie
      [58.9, -116, 1.8, 1.1],   // 2465: curva 7: piega a destra
      [7.1, 0, -9.03, 1.5],   // 2524: ciglio: da qui non si vede la discesa
      [47.9, 22.1, -3.47, 8.5],   // 2531: APRIBOTTIGLIE: sinistra
      [49.1, -31.1, -21.63, -7.8],   // 2578: APRIBOTTIGLIE: destra, nel punto più ripido. 21 % scritto qui diventa circa 18 % dopo la lisciatura
      [65.7, -342.4, -10.22, -4],   // 2628: discesa, ancora a destra
      [56.5, 208, -10.53, 6.2],   // 2693: curva 9: ingresso, strada inclinata verso l'interno
      [64.4, 96, -11.37, 7.1],   // 2750: curva 9: in mezzo
      [63.9, 60.6, -5.5, 6.5],   // 2814: curva 9: uscita
      [75.2, 0, -7.32, 1.9],   // 2878: discesa
      [98.2, 0, -4, -1.9],   // 2953: staccata della 10
      [75.2, -52.8, -4.3, -6.4],   // 3051: curva 10: destra
      [108.8, 0, -0.98, -2.3],   // 3127: dritto corto
      [113.8, 0, 0.42, 1.4],   // 3235: staccata della 11
      [46.1, 22.2, -1.36, 0.7],   // 3349: curva 11: la più stretta. Nella realtà 13 m di raggio: qui 22, perché la lisciatura allarga le curve così corte
      [189.3, 0, -1.11, 1.6],   // 3395: rettilineo del traguardo
    ],
    rilievi:[],                                                  // niente buche: qui il carattere lo fanno le salite e le discese
    /* dall'alto salite e discese si vedono poco: avvisano i cartelli */
    cartelli:[[150,'COLLE CIECO'],[2395,'APRIBOTTIGLIE'],[2500,'DISCESA']],
    frenate:[150,100,50],
    prato:28,                                                    // tra le curve 1 e 3 due pezzi di pista sono a 59 m, con 8 m di dislivello: vedi "prato stretto" in terreno.js
    alberi:700, ppm:6, maglia:1.2,
  },
  onda:{
    nome:'Onda Costruita', nota:'2,1 km, larga 12 m, quasi piatta, in senso orario. Tre tornanti, una S, un rettilineo di 430 m e un curvone finale lunghissimo. Asfalto liscio. Tracciato: © OpenStreetMap.',
    paesaggio:'risaia', oraTipica:'tramonto',      // solo disegno (paesaggio.js)
    larga:12,
    /* PISTA A TRATTI che ricalca un circuito vero, Tsukuba in Giappone (variante per le auto). Da dove vengono i numeri:
       - percorso: OpenStreetMap, riportato al centro esatto della strada misurando i bordi sulla foto aerea dell'ente cartografico giapponese (GSI);
       - salite e discese: rilievo del terreno GSI;
       - raggi di partenza, inclinazioni, traguardo e larghezza: planimetria ufficiale del circuito, che dà larghezza e pendenza di lato in 29 sezioni.
       Poi minimi quadrati come per Bacino Arido (0,3 m di scarto medio dalla linea di progetto). La strada vera va da 10 a 20 m, in media 12: qui la larghezza è una sola.
       UNA DIFFERENZA VOLUTA: accanto al rettilineo opposto la strada vera corre a 23 m da lui, e il ritorno dal tornante 1 a 38 m dalla S. Qui ogni strada ha 10 m
       d'erba e la barriera per lato: i prati si toccherebbero e si potrebbe tagliare da una all'altra. I due tratti sono spostati verso l'esterno, al massimo di 20 e 7 m */
    tratti:[
      [84.6, 0, -0.06, -0.7],   // 0: traguardo
      [117.6, 0, 3.65, -0.8],   // 85: salita alla prima staccata, la più ripida della pista
      [30.6, -40, 1.04, -2.9],   // 202: curva 1: ingresso largo
      [83.4, -33.7, -1.52, -2],   // 233: curva 1: si chiude in discesa
      [121.9, 0, -2.41, 0.1],   // 316: discesa verso la S
      [44.6, 102.5, -2.01, 2.1],   // 438: S: sinistra
      [44.8, 0, -0.12, -0.3],   // 483: tra le due S
      [42.7, -72.8, -1.38, -4.3],   // 528: S: destra
      [39, 0, 4.75, 1.1],   // 570: staccata del tornante 1
      [89, 26, -0.42, 5.5],   // 609: tornante 1: sinistra, molto inclinato
      [141.4, 0, -0.97, 1],   // 698: dritto dopo il tornante 1
      [37.5, -27.3, 3.02, -4.2],   // 840: destra a gomito
      [54.7, 0, 0.75, -0.8],   // 877: dritto corto
      [61.2, 64.7, 0.48, 0.3],   // 932: sinistra veloce
      [124.5, 0, -0.63, 0.9],   // 993: dritto accanto al rettilineo opposto: spostato verso l'esterno, vedi sopra
      [59.3, 252.9, 1.55, 0.7],   // 1118: piega a sinistra
      [27.3, 0, 2.88, -4.8],   // 1177: staccata del tornante 2
      [74.7, -23.7, -0.84, -5.8],   // 1204: tornante 2: destra, il più inclinato
      [46.1, -199.6, -2, -3.3],   // 1279: tornante 2: si apre in uscita
      [213, 0, 0.06, -0.8],   // 1325: rettilineo opposto: 437 m
      [214, 0, -0.03, -1],   // 1538: rettilineo opposto: seconda parte
      [157.7, -99.7, 0.26, -1.9],   // 1752: curvone finale: ingresso, si entra forte e si deve aspettare
      [97.9, -84.9, -1.15, -2.4],   // 1910: curvone finale: uscita, si stringe
      [91.9, 0, 0.56, -1.3],   // 2008: rettilineo del traguardo
    ],
    rilievi:[],
    cartelli:[[1660,'CURVONE']],
    frenate:[100,50],
    prato:20.4,                                                  // i pezzi spostati restano vicini: il prato in mezzo si raccorda, vedi "prato stretto" in terreno.js
    alberi:350, ppm:8, maglia:1,
  },
  toscana:{
    nome:'Il Muggito', nota:'5,2 km, larga 12 m, 43 m di dislivello, in senso orario. Rettilineo di un chilometro con lo scollinamento, quindici curve a saliscendi quasi tutte a coppie destra-sinistra. Asfalto liscio. Tracciato: © OpenStreetMap.',
    larga:12,
    /* PISTA A TRATTI che ricalca un circuito vero, il Mugello. Da dove vengono i numeri:
       - percorso: OpenStreetMap, riportato al centro esatto della strada misurando le linee bianche sull'ortofoto della Regione Toscana;
       - quote e inclinazioni: modello delle superfici a 1 m della Regione Toscana (2021). Tra i metri 4010 e 4330 aveva disturbi: lì sono raccordate a mano;
       - traguardo: dalla griglia dipinta, che nell'ortofoto si vede.
       Poi minimi quadrati come per le altre due (scarto 0,2 m in media, 0,8 al massimo). Nessun pezzo è spostato.
       La strada vera misura circa 10 m nelle curve e 13-14 sul rettilineo: qui la larghezza è una sola, 12 */
    tratti:[
      [107.5, 0, 0.97, -0.3],   // 0: traguardo
      [131.9, -982.3, 3.16, -1.1],   // 108: rettilineo, in salita: piega appena a destra
      [47.7, 0, 6.97, -1.4],   // 239: rettilineo, ancora su
      [209.5, 1151, 0.84, 1.1],   // 287: rettilineo: piega appena a sinistra, sul ciglio
      [157.6, 0, 0.15, -1],   // 497: staccata della San Donato
      [30.3, -100, 2.76, -1],   // 654: SAN DONATO: ingresso largo
      [73, -47, 3.33, -3.6],   // 684: SAN DONATO: tornante in salita
      [59.1, -63.2, 6.57, -5],   // 758: SAN DONATO: uscita
      [40.7, -214.7, 7.48, -4],   // 817: dopo la San Donato, si apre
      [83.1, 0, 5.28, 0.1],   // 857: salita alla Luco
      [62.9, 48.3, 2.81, 0.2],   // 940: LUCO: sinistra
      [35.8, 0, 2.2, 2.6],   // 1003: tra Luco e Poggio Secco
      [25.1, -105.6, 1.03, 0.7],   // 1039: POGGIO SECCO: ingresso
      [91, -63.1, 2.9, -4],   // 1064: POGGIO SECCO: destra
      [120.9, 0, 0.1, -0.8],   // 1155: cresta: il punto più alto della pista
      [206, 0, -1.71, -0.3],   // 1276: discesa verso la Materassi
      [58.6, 52.6, -1.53, 2.1],   // 1482: MATERASSI: sinistra
      [38.7, 0, -1.63, -0.2],   // 1541: tra Materassi e Borgo
      [69, -56.9, -1.36, -3.6],   // 1579: BORGO SAN LORENZO: destra
      [131.2, 0, -3.09, -1.2],   // 1648: discesa, dolce
      [156.2, 0, -5.34, -0.1],   // 1780: discesa, si inclina
      [56.4, -60.4, -7.89, -2.3],   // 1936: CASANOVA: destra in discesa
      [52.4, 0, -7.75, -1.6],   // 1992: discesa ripida tra Casanova e Savelli
      [35.8, 204.1, -9.79, -2.9],   // 2045: SAVELLI: ingresso
      [87.3, 90.4, -6.63, 1.1],   // 2080: SAVELLI: sinistra in fondo alla discesa
      [43.3, 285.6, -5.58, -0.5],   // 2168: SAVELLI: uscita
      [114.4, 0, -3.57, -0.6],   // 2211: verso il punto più basso
      [41.2, -201.9, -0.06, -4.9],   // 2325: ARRABBIATA 1: ingresso
      [98.5, -99.6, 1.08, -5.7],   // 2367: ARRABBIATA 1: destra, il punto più basso e la curva più inclinata
      [78.3, -149.6, 4.55, -4.6],   // 2465: ARRABBIATA 1: uscita in salita
      [84.1, 0, 7.82, -2.7],   // 2543: salita ripida
      [97.7, -91.3, 9.49, -1.7],   // 2628: ARRABBIATA 2: destra cieca in salita
      [42, -196.1, 9.35, 0.1],   // 2725: ARRABBIATA 2: uscita
      [117.9, 0, 5.16, 0.4],   // 2767: salita che si spiana
      [133.9, 0, -0.26, 0.3],   // 2885: cresta e staccata della Scarperia
      [70.1, -50.1, -4.07, 0],   // 3019: SCARPERIA: destra
      [50, 0, -1.05, 1.3],   // 3089: tra Scarperia e Palagio, in discesa
      [77.4, 58.9, -3.06, 3.2],   // 3139: PALAGIO: sinistra
      [82, 0, -1.06, 2],   // 3217: avvallamento
      [126, 0, 4.12, 0.4],   // 3299: salita
      [99, 0, 0.48, -1.5],   // 3425: staccata del Correntaio
      [33.6, -135.1, -1.8, -0.4],   // 3524: CORRENTAIO: ingresso
      [87.4, -58.8, -4.4, -4],   // 3557: CORRENTAIO: destra lunga in discesa
      [89.7, -61.5, -5.24, -4.2],   // 3645: CORRENTAIO: si chiude la discesa
      [59.3, -173.2, -0.92, -6],   // 3734: CORRENTAIO: uscita
      [88, 0, -1.05, -2],   // 3794: verso le Biondetti
      [35.1, 50.3, -3.45, 4.5],   // 3882: BIONDETTI 1: sinistra
      [53.3, 0, 1, -3.7],   // 3917: tra le due Biondetti
      [42.4, -63.7, -2.48, -3.9],   // 3970: BIONDETTI 2: destra
      [186, 0, 0.25, 0],   // 4012: rettilineo verso la Bucine
      [177, 0, 0.77, 0.2],   // 4198: staccata della Bucine
      [44.2, 271.8, -1.23, -0.6],   // 4375: BUCINE: ingresso
      [90.4, 71.7, -3.03, 2.8],   // 4420: BUCINE: sinistra in discesa
      [101.1, 72.3, -7.23, 5.4],   // 4510: BUCINE: sempre sinistra
      [92.8, 172.1, -4.08, 4.2],   // 4611: BUCINE: si apre sul rettilineo
      [73.6, 0, 0.34, 2.3],   // 4704: fondo della discesa
      [55.5, 0, 4.83, -0.2],   // 4777: rettilineo del traguardo
      [407.6, 0, 1.18, 1.1],   // 4833: rettilineo del traguardo, sulla griglia
    ],
    rilievi:[],                                                  // niente buche: il carattere lo fanno colline e pendenze di lato
    /* dall'alto salite e discese si vedono poco: avvisano i cartelli */
    cartelli:[[225,'SCOLLINO'],[1875,'DISCESA'],[2560,'SALITA CIECA'],[4330,'DISCESA']],
    frenate:[150,100,50],
    prato:28,                                                    // l'Arrabbiata e la Bucine sono a 60 m una dall'altra, con 7 m di dislivello: vedi "prato stretto" in terreno.js
    alberi:800, ppm:5, maglia:1.4,
    paesaggio:'toscana', oraTipica:'giorno',                    // cielo, colline e oggetti a bordo pista: paesaggio.js. Solo disegno
  },
  alzate:{
    nome:'Tre Alzate', nota:'2,9 km, larga 18 m, 33 m di dislivello. Un settore per alzata: squat (giù in buca e risalita), panca (dritta, frenata, tornante), stacco (dal punto più basso si tira su fino al traguardo).',
    paesaggio:'colline', oraTipica:'giorno',      // solo disegno (paesaggio.js)
    larga:18,
    /* PISTA A TRATTI inventata, non ricalca nessun circuito. Tre settori con tre caratteri:
       - SQUAT: discesa, compressione in curva inclinata, risalita che finisce nella curva più lenta della salita
       - PANCA: 650 m piani e tornante stretto, poi tre curve legate. È il posto per sorpassare
       - STACCO: 300 m in picchiata, tornante nel punto più basso, 290 m di salita al 9-10% fino al traguardo
       I tempi parziali del gioco dividono il giro in tre parti uguali: il secondo finisce dove finisce la panca, il primo circa 110 m dopo l'inizio della dritta.
       Le lunghezze con i decimali sono quelle che chiudono il giro. Inclinazioni sempre verso l'interno */
    tratti:[
      [210.0, 0, 0, 0],   // 0: traguardo, dritta piana
      [89.0, 85, -1, 4],   // 210: SQUAT. Sotto la sbarra: sinistra veloce (si entra veloci, si frena appena)
      [130.0, 0, -9.5, 0],   // 299: eccentrica: giù dritti
      [48.9, 80, -7, 10],   // 429: buca: sinistra inclinata, ancora in discesa (la strada si inclina in discesa, prima del fondo: quando arriva la compressione l'auto è già appoggiata)
      [55.9, 80, 6, 11],   // 478: buca: il fondo, si risale (da -7% a +6%: l'auto si schiaccia e tiene di più)
      [105.0, 0, 10, 0],   // 534: risalita
      [65.3, -44, 7, -5],   // 639: punto critico: destra in salita, poi spiana (la più lenta della salita, dove lo squat si pianta)
      [70.0, 0, 3, 0],   // 704: quasi in piedi
      [95.3, 42, 0, 5],   // 774: bilanciere a posto: tornante largo a sinistra (chi esce bene di qui arriva primo in fondo alla panca)
      [653.0, 0, 0, 0],   // 869: PANCA. Dritta piana della spinta
      [77.8, 27, 0, 3],   // 1522: fermo al petto: tornante stretto (la frenata più forte: qui si sorpassa)
      [170.0, 0, 0, 0],   // 1600: spinta: fuori forte (gas pieno da quasi fermi)
      [113.6, -62, -1, -5],   // 1770: gomiti: destra larga (tre curve legate, l'ultima stringe)
      [61.1, 70, -3, 5],   // 1884: gomiti: sinistra
      [81.7, -52, -4, -6],   // 1945: gomiti: destra
      [294.3, 0, -9.05, 0],   // 2026: discesa alla pedana (veloce e in picchiata)
      [106.8, 34, 0, 5],   // 2321: STACCO. Da terra: tornante nel punto più basso (frenata in discesa; in curva la strada è piana)
      [120.0, 0, 9, 0],   // 2428: tirata: primo strappo in salita
      [64.9, -62, 10, -6],   // 2548: ginocchia: destra in salita (in salita al 10%: se si sbaglia qui si paga fino al traguardo)
      [60.0, 0, 10, 0],   // 2613: tirata: seconda spinta
      [48.9, 70, 8, 6],   // 2673: ginocchia: sinistra in salita
      [60.0, 0, 3, 0],   // 2721: blocco: scollino (spiana: l'auto si alleggerisce poco)
      [150.0, 0, 0, 0],   // 2781: dritta del traguardo
    ],
    rilievi:[],                                                  // niente buche: il carattere lo fanno salite e frenate
    cartelli:[[235,'SQUAT'],[900,'PANCA'],[2060,'STACCO']],       // dall'alto le discese si vedono poco: il nome dell'alzata avvisa
    frenate:[150,100,50],
    alberi:600, ppm:7, maglia:1.1,
  },
  torture:{
    nome:'Sala Torture', nota:'Pista di collaudo, 3,2 km, larga 20 m. Mega salto, conche, terra battuta con cunette, strada rotta, curva che pende fuori, compressione, slalom, curva cieca, curva che stringe, crepe e parabolica a 30°.',
    larga:20, pesoMax:3,                                         // come in Parabolica: nelle compressioni l'auto può pesare oltre il doppio
    /* PISTA A TRATTI inventata: un banco di prova. Ogni situazione difficile ha il suo posto e, dove si può, un pezzo pulito prima,
       così se l'auto si scompone si capisce quale ostacolo è stato. Inclinazione opposta alla curva solo dove c'è il cartello PENDE FUORI.
       La "rampa" a spigolo della pista Originale sulle piste a tratti non esiste: qui a far volare l'auto è il cambio di pendenza */
    tratti:[
      [260.0, 0, 0, 0],   // 0: traguardo
      [90.0, 0, 17, 0],   // 260: MEGA SALTO: rampa (qui il salto è la strada stessa: sale al 17% e subito scende al 25%. Più vai forte, più voli)
      [115.0, 0, -25, 0],   // 350: MEGA SALTO: picchiata (la discesa fa da pista di atterraggio)
      [70.0, 0, 2, 0],   // 465: atterraggio
      [190.0, 0, 0, 0],   // 535: staccata a fondo (dritta e liscia: si atterra, ci si raddrizza, si frena)
      [53.4, 34, 0, 3],   // 725: frenata: sinistra stretta
      [70.0, 0, 3, 0],   // 778: verso la terra
      [67.2, 55, 3, 3],   // 848: TERRA: sinistra
      [78.5, -45, 4, -3],   // 916: TERRA: destra
      [95.0, 0, 3, 0],   // 994: TERRA: cunette
      [83.8, 40, 2, 3],   // 1089: TERRA: tornante
      [40.0, 0, 0, 0],   // 1173: fine della terra
      [193.6, 0, 0, 0],   // 1213: STRADA ROTTA: dritta
      [99.5, 60, -4, -5],   // 1407: PENDE FUORI: sinistra (inclinata al contrario, apposta)
      [150.0, 0, -13, 0],   // 1506: discesa ripida
      [79.6, -48, 5, -8],   // 1656: compressione: destra (in fondo alla discesa l'auto si schiaccia)
      [25.0, 0, 0, 0],   // 1736: SLALOM: entra
      [36.5, -38, 0, 0],   // 1761: SLALOM 1 (cambi di direzione in fila: si vede quanto rolla)
      [73.0, 38, 0, 0],   // 1797: SLALOM 2
      [73.0, -38, 0, 0],   // 1870: SLALOM 3
      [36.5, 38, 0, 0],   // 1943: SLALOM 4
      [25.0, 0, 0, 0],   // 1979: gola
      [86.4, -55, 8, -4],   // 2004: destra cieca (in salita, l'uscita non si vede)
      [73.9, 0, 13, 0],   // 2091: salita ripida
      [57.6, 110, -2, 3],   // 2165: scollino in curva: sinistra larga (l'auto si alleggerisce mentre gira)
      [34.0, 65, -3, 3],   // 2222: stringe
      [19.9, 38, -3, 3],   // 2256: stringe ancora (la trappola: la curva si chiude due volte)
      [150.0, 0, 4.01, 0],   // 2276: dritta crepata
      [45.0, 0, 0, 7],   // 2426: la strada si inclina (prima si inclina, poi stringe)
      [104.7, 300, 0, 16],   // 2471: PARABOLICA: ingresso
      [403.2, 165, 0, 30],   // 2576: PARABOLICA: stringe
      [104.7, 300, 0, 16],   // 2979: PARABOLICA: uscita
      [60.0, 0, 0, 5],   // 3084: torna piana
      [110.0, 0, 0, 0],   // 3144: arrivo
    ],
    rilievi:[
      /* due conche larghe quanto la strada prima della terra: lavorano le sospensioni */
      {tipo:'avvallamento', s:786, lungo:17, p:.30},
      {tipo:'avvallamento', s:814, lungo:17, p:.40},
      {tipo:'cunette', s:1006, fine:1070, passo:8, h:.06},        // onde di traverso sulla terra, tra le due curve
      /* strada rotta: prima le onde, poi buche sparse [s, lat, raggio, profondità] */
      {tipo:'cunette', s:1217, fine:1266, passo:7, h:.085},
      {tipo:'buche', lista:[[1273,6,1.5,0.09],[1284,-2,1.6,0.1],[1290,2.5,1.5,0.09],[1301,-6.5,1.7,0.11],[1307,7.5,1.6,0.1],[1313,0.5,1.6,0.1],[1324,-4,1.7,0.11],[1330,4.5,1.7,0.11],[1341,-8,1.6,0.1],[1347,1.5,1.5,0.09],[1353,-2.5,1.7,0.11],[1364,6.5,1.6,0.1]]},
      /* crepe: dritta, storta a destra, storta a sinistra, poi due in fila. da/a = metri di lato, h = scalino, storta = metri di anticipo */
      {tipo:'crepa', s:2306, da:-10, a:10, h:.028, storta:0},
      {tipo:'crepa', s:2334, da:-10, a:10, h:.032, storta:6},
      {tipo:'crepa', s:2360, da:-10, a:10, h:.032, storta:-6},
      {tipo:'crepa', s:2388, da:-10, a:10, h:.036, storta:0},
      {tipo:'crepa', s:2397, da:-10, a:10, h:.036, storta:0},
      {tipo:'crepa', s:2746, da:-10, a:2, h:.016, storta:3},        // una piccola in piena parabolica, solo nelle corsie esterne
    ],
    terra:[838,1203],
    cartelli:[[190,'MEGA SALTO'],[295,'SALTO'],[753,'CONCHE'],[820,'TERRA'],[1201,'STRADA ROTTA'],[1377,'PENDE FUORI'],[1526,'DISCESA'],[1728,'SLALOM'],[1999,'CIECA'],[2140,'STRINGE'],[2284,'CREPE'],[2426,'PARABOLICA']],
    frenate:[150,100,50],
    alberi:600, ppm:7, maglia:1.1,
  },
  scala:{
    nome:'Scala di Pietra', nota:'2 km, larga 18 m, 65 m di dislivello. Tre tornanti in salita, ognuno più stretto del precedente, una vetta cieca e poi tutto giù in un fiato.',
    paesaggio:'montagna', oraTipica:'giorno',      // solo disegno (paesaggio.js)
    larga:18,
    /* PISTA A TRATTI inventata: una salita di montagna che si richiude. Metà giro si sale (contano motore e uscita dai tornanti), metà si scende (contano freni e nervi).
       Le lunghezze con i decimali e la pendenza della discesa sono quelle che chiudono il giro e riportano la quota a zero */
    tratti:[
      [230.0, 0, 1, 0],   // 0: traguardo
      [142.4, 48, 4, 4],   // 230: primo tornante, sinistra (il più largo dei tre)
      [235.0, 0, 7, 0],   // 372: prima rampa (7%: la potenza conta più della tenuta)
      [114.5, -41, 4, -4],   // 607: secondo tornante, destra (più stretto del primo)
      [215.0, 0, 8, 0],   // 722: seconda rampa
      [95.0, 33, 4, 4],   // 937: terzo tornante, sinistra (il più stretto: chi ha sbagliato i primi due qui è già lento)
      [210.0, 0, 7, 0],   // 1032: terza rampa
      [66.0, 90, 1, 3],   // 1242: vetta: sinistra cieca (la salita spiana dentro la curva: dopo c'è il vuoto)
      [59.0, 0, -10.71, 0],   // 1308: giù a vita persa (da qui si perdono 65 metri di quota in 600 di strada)
      [62.8, 75, -10.71, 5],   // 1367: esse: sinistra (in discesa il peso va davanti e il dietro diventa leggero)
      [67.2, -70, -10.71, -5],   // 1430: esse: destra
      [110.0, 0, -10.71, 0],   // 1497: picchiata (ultimo respiro prima della frenata)
      [178.0, 68, -10.71, 9],   // 1607: curvone in discesa (inclinato verso l'interno, se no in discesa non si terrebbe)
      [133.6, 0, -10.71, 0],   // 1785: rientro (si esce veloci)
      [95.0, 0, 0, 0],   // 1919: arrivo in piano (in piano, così la griglia di partenza non sta in pendenza)
    ],
    rilievi:[],                                                  // niente buche: il carattere lo fa la montagna
    /* i cartelli bianchi 100 e 50 il gioco li mette solo prima delle curve con raggio sotto i 45 m: al primo tornante e al curvone, più larghi ma
       con le frenate più forti, si aggiungono qui */
    cartelli:[[130,'100'],[180,'50'],[392,'SALITA'],[1207,'VETTA CIECA'],[1280,'DISCESA'],[1507,'100'],[1557,'50']],
    frenate:[100,50],                                            // le dritte sono corte: il cartello dei 150 finirebbe nella curva prima
    prato:28,                                                    // le rampe corrono vicine a quote diverse: il prato si raccorda piano, vedi "prato stretto" in terreno.js
    alberi:500, ppm:8, maglia:1,
  },
  vetro:{
    nome:'Vetro Nero', nota:'2,3 km, larga 16 m, neve ai lati e lastre di ghiaccio sulla strada. Il ghiaccio sta dove passerebbe la traiettoria: o giri largo, o ci passi piano e dritto.',
    paesaggio:'neve', oraTipica:'giorno',      // solo disegno (paesaggio.js)
    larga:16, ambiente:'neve',
    /* PISTA A TRATTI inventata. Il tracciato è semplice apposta: la difficoltà la fanno le lastre (fondi, sotto), che tengono il 12 % dell'asfalto (cursore ghMu) */
    tratti:[
      [200.0, 0, 0, 0],   // 0: traguardo
      [83.8, 60, 2, 3],   // 200: prima: sinistra
      [130.0, 0, 3, 0],   // 284: mezza strada di ghiaccio
      [85.1, -65, 5, -3],   // 414: salita: destra
      [120.0, 0, 6, 0],   // 499: rampa
      [87.3, 50, 2, 3],   // 619: cima: sinistra
      [150.0, 0, -1, 0],   // 706: cresta (in cima la strada è diritta, ma in mezzo c'è una lastra)
      [48.9, -70, -5, -3],   // 856: giù: destra
      [120.4, 60, -5, 3],   // 905: giù: sinistra
      [110.0, 0, -4, 0],   // 1025: abetaia
      [52.4, 60, -3, 3],   // 1135: rifugio: sinistra
      [82.9, -50, -2, -3],   // 1188: rifugio: destra
      [39.3, 50, -1, 3],   // 1271: rifugio: sinistra stretta
      [183.6, 0, -1, 0],   // 1310: verso il lago
      [172.8, 110, 0, 2],   // 1494: lago: sinistra lunga (la corda è gelata due volte)
      [195.9, 0, 0, 0],   // 1666: riva
      [57.6, -60, 1, -3],   // 1862: bosco: destra
      [78.5, 60, 1, 3],   // 1920: bosco: sinistra
      [120.0, 0, -0.17, 0],   // 1998: rettilineo gelato (ghiaccio da bordo a bordo, poi 50 m per frenare)
      [67.2, 55, -0.17, 4],   // 2118: ultima: sinistra
      [100.0, 0, 0, 0],   // 2186: arrivo
    ],
    /* ghiaccio: da metro a metro, e tra quali metri di lato (+ = sinistra). Senza lato prende tutta la strada */
    fondi:[
      {tipo:'ghiaccio', da:270,  a:345,  l0:-7.6, l1:0.8},       // metà destra della salita: si passa a sinistra. Finisce 56 m prima della curva: frenare a fondo con due ruote sul ghiaccio gira l'auto, quindi la staccata sta tutta dopo
      {tipo:'ghiaccio', da:745,  a:800,  l0:-2.6, l1:2.6},       // isola in mezzo alla cresta: da che parte?
      {tipo:'ghiaccio', da:1222, a:1262, l0:-7.6, l1:-2.2},      // sulla corda della destra del rifugio
      {tipo:'ghiaccio', da:1518, a:1572, l0:1.2,  l1:7.6},       // lago, corda: la curva si fa larga
      {tipo:'ghiaccio', da:1600, a:1650, l0:-0.6, l1:7.6},       // lago, uscita: ancora più larga
      {tipo:'ghiaccio', da:2022, a:2062},                        // tutta la strada: si frena prima o dopo, mai sopra
    ],
    cartelli:[[228,'GHIACCIO A DESTRA'],[700,'GHIACCIO AL CENTRO'],[1190,'GHIACCIO IN CORDA'],[1478,'LAGO: STAI LARGO'],[1975,'GHIACCIO OVUNQUE']],
    frenate:[100,50], alberi:560, ppm:8, maglia:1,
  },
  guadi:{
    nome:'I Tre Guadi', nota:'2,5 km, larga 14 m, d\'autunno. Tre torrenti da attraversare, un tratto di terra e un borgo con le strade in pavé: cinque fondi in un giro.',
    paesaggio:'autunno', oraTipica:'pomeriggio',      // solo disegno (paesaggio.js)
    larga:14, ambiente:'autunno',
    /* PISTA A TRATTI inventata. I guadi stanno in fondo alle conche, dove l'acqua si raccoglie davvero */
    tratti:[
      [180.0, 0, 0, 0],   // 0: traguardo
      [74.2, -50, -1, -3],   // 180: prima: destra
      [90.0, 0, -7, 0],   // 254: discesa al torrente (7% in giù)
      [40.0, 0, 0, 0],   // 344: PRIMO GUADO
      [80.0, 0, 7, 0],   // 384: risalita
      [73.3, 60, 2, 3],   // 464: sinistra del mulino
      [90.0, 0, 1, 0],   // 537: TERRA: dritto
      [92.2, -48, 2, -4],   // 627: TERRA: destra
      [62.8, 60, 2, 4],   // 720: TERRA: sinistra
      [70.0, 0, -2, 0],   // 782: uscita della terra: dal 792 è asfalto, col cordolo d'uscita (vedi «cordoli»)
      [70.0, 0, -8, 0],   // 852: tuffo (8% in giù)
      [44.0, 0, 0, 0],   // 922: SECONDO GUADO
      [70.0, 0, 7, 0],   // 966: uscita
      [91.2, -55, 2, -3],   // 1036: destra alta
      [200.6, 0, 1, 0],   // 1128: verso il borgo
      [62.8, -40, 0, 0],   // 1328: BORGO: destra (senza inclinazione, come una strada di paese)
      [130.0, 0, -1, 0],   // 1391: BORGO: via dritta
      [55.0, 42, -1, 0],   // 1521: BORGO: sinistra
      [70.0, 0, -3, 0],   // 1576: fuori porta
      [104.7, -75, -0.26, 0],   // 1646: TERZO GUADO, in curva (raggio largo, ma l'acqua toglie un terzo del grip)
      [150.0, 0, -0.26, 0],   // 1751: lungofiume
      [61.1, 70, -0.26, 3],   // 1901: bosco: sinistra
      [62.8, -60, -0.26, -3],   // 1962: bosco: destra
      [324.1, 0, -0.26, 0],   // 2025: radura
      [82.9, -50, 0, -4],   // 2349: ultima: destra
      [90.0, 0, 0, 0],   // 2432: arrivo
    ],
    /* La terra finisce al 792, 10 m dopo la sinistra: prima arrivava al 850. Uscendo dalla sinistra a 95-120 km/h il pilota simulato scivolava
       verso destra fino a 1,3 m oltre il bordo, dove dalla terra si passava dritti all'erba (sulla terra il gioco non mette cordoli): giro annullato
       per 7 auto su 10. Sono metri di dritto, la terra resta 250 m con tutte e tre le sue curve */
    terra:[540,792],
    /* CORDOLO D'USCITA a destra (sta sui due lati, come tutti), dal 804 al 836: è la fascia larga 1,6 m dove si finisce allargando dopo la sinistra.
       Legale e visibile, come sui circuiti veri; fuori c'è sempre l'erba, che frena. Comincia 12 m dopo la fine della terra, così non nasce sul bordo
       sfrangiato della terra, e finisce prima della tacca gialla del settore (metro 841), che altrimenti lo attraverserebbe */
    cordoli:[[804,836]],
    /* un fiume solo: due torrenti entrano da est, uno per guado, si uniscono in mezzo alla pista ed escono a sud-ovest dal terzo guado. [x, y, larghezza] in metri */
    fiumi:[
      [[560,-70,12],[430,-100,12],[330,-138,14],[285,-150,20],[240,-154,24],[195,-158,20],[140,-190,14],[118,-270,14],[150,-360,16],[168,-440,18],[145,-500,20]],
      [[560,-572,14],[515,-596,22],[471,-616,30],[427,-636,22],[370,-625,14],[300,-560,13],[235,-515,15],[180,-500,18],[145,-500,20],[105,-545,23],[75,-595,25],[50,-633,28],[31,-661,30],[12,-689,27],[-25,-740,22],[-55,-800,20],[-70,-900,20]],
    ],
    borgo:[1318,1600],
    fondi:[
      {tipo:'acqua', da:350,  a:374},                            // in fondo alla discesa: l'acqua frena da sola, e tiene il 70%
      {tipo:'acqua', da:930,  a:960},                            // dopo il tuffo dell'8%
      {tipo:'acqua', da:1682, a:1712},                           // in piena curva: si entra già alla velocità giusta
      {tipo:'pave',  da:1318, a:1600},                           // il borgo
    ],
    cartelli:[[268,'GUADO'],[500,'TERRA'],[868,'GUADO'],[1272,'PAVÉ'],[1624,'GUADO IN CURVA']],
    frenate:[100,50], alberi:620, ppm:8, maglia:1,
    /* TELECAMERE DEL REPLAY (tipi e campi spiegati sull'Originale). La barriera è a 18,6 m dal centro: le fisse stanno a 22, fuori.
       Qui contano l'acqua e la terra: ai guadi la telecamera sta di fianco, così gli schizzi si vedono contro il bosco; sulla terra sta alta, così il traverso si legge.
       Ogni tratto comincia DOPO il suo cartello: i cartelli sono due per metro, uno per lato, e una fissa che li ha tra sé e l'auto li mostra enormi in primo piano */
    telecamere:[
      {da:2470, tipo:'fissa', s:90, lat:-24, h:6},            // il traguardo a bordo rettilineo: l'auto arriva di muso e ci passa davanti (bassa a 3 m era mezzo cielo)
      {da:110,  tipo:'fissa', s:180, lat:-22, h:9},           // la prima destra, dall'interno: l'auto passa e la curva le gira intorno
      {da:255,  tipo:'fissa', s:366, lat:-22, h:7},           // PRIMO GUADO, di fianco: l'auto scende dal 7% ed entra nell'acqua. A 7 m e non a 3,5: più in basso il cartello GUADO (268) sul lato lontano stava proprio dietro l'auto e la sagoma ci si fondeva; da qui resta sopra
      {da:425,  tipo:'carrello', lat:-22, h:14},               // la sinistra del mulino, col carrello all'esterno e alto. Le fisse qui avevano davanti il cartello TERRA (metro 500) o un albero
      {da:525,  tipo:'fissa', s:575, lat:-22, h:6},           // l'ingresso nella terra, dall'esterno: dopo il cartello, che così resta alle spalle
      {da:615,  tipo:'fissa', s:715, lat:24, h:11},           // le due curve sulla terra, dall'esterno della destra e alta: i traversi si leggono da qui
      {da:830,  tipo:'fissa', s:950, lat:22, h:7},            // SECONDO GUADO dopo il tuffo dell'8%, di fianco. Dal 830: dalla fissa della terra un albero copriva l'auto. A 7 m per lo stesso motivo del primo guado (cartello GUADO dietro l'auto)
      {da:960,  tipo:'carrello', lat:22, h:6},                 // la destra alta e il rettilineo verso il borgo, dall'esterno
      {da:1250, tipo:'alto', h:24, dist:26},                   // il BORGO in pavé: elicottero (una fissa avrebbe le case davanti, sono subito oltre la barriera). Dal 1250: col carrello il cartello PAVÉ copriva mezzo quadro
      {da:1640, tipo:'fissa', s:1700, lat:22, h:6},           // TERZO GUADO, in curva: dall'esterno (a 3 m il cartello GUADO IN CURVA stava dietro l'auto), l'auto allarga verso di noi nell'acqua (dal 1640, dopo il cartello GUADO IN CURVA)
      {da:1840, tipo:'fissa', s:1960, lat:24, h:14},          // le due curve nel bosco: fissa alta tra la sinistra e la destra, sopra le chiome (prima del 1840 un albero la copre)
      {da:2060, tipo:'fissa', s:2045, lat:-22, h:9},          // la radura in pieno, da dietro e in alto: l'auto si allontana sul rettilineo
      {da:2240, tipo:'fissa', s:2385, lat:24, h:7},           // la frenata più forte del giro e l'ultima destra, dall'esterno
    ],
  },
  serpente:{
    nome:'Serpente a Sonagli', nota:'1,9 km, larga 18 m, nel deserto. Sei gobbe in fila da saltare a ritmo, poi una gola scavata a U dove si sale sulle pareti, e un catino inclinato 20 gradi.',
    paesaggio:'deserto', oraTipica:'pomeriggio',      // solo disegno (paesaggio.js)
    larga:18, ambiente:'deserto', pesoMax:3,
    /* PISTA A TRATTI inventata, intorno a due elementi nuovi: le gobbe e il canale */
    tratti:[
      [220.0, 0, 0, 0],   // 0: traguardo
      [99.5, 60, 2, 5],   // 220: prima: sinistra
      [110.0, 0, 0, 0],   // 319: rincorsa
      [260.0, 0, 0, 0],   // 429: GOBBE (diritto, per atterrare dritti)
      [100.0, 0, 0, 0],   // 689: frenata
      [89.0, 60, 3, 4],   // 789: imbuto: sinistra
      [197.8, 0, 7, 0],   // 878: salita
      [73.3, 42, 3, 4],   // 1076: tornante alto: sinistra
      [70.0, 0, -3, 0],   // 1150: bocca della gola
      [72.0, -55, -5, 0],   // 1220: GOLA: destra
      [77.1, 52, -5, 0],   // 1292: GOLA: sinistra
      [75.4, -48, -5, 0],   // 1369: GOLA: destra stretta (la più stretta: qui serve la parete)
      [78.5, 60, -4, 0],   // 1444: GOLA: sinistra lunga
      [162.2, 0, -2.61, 0],   // 1523: uscita della gola
      [92.0, 62, 0, 20],   // 1685: catino (20 gradi, si fa in pieno o quasi)
      [100.0, 0, 0, 0],   // 1777: arrivo
    ],
    /* 6 gobbe lunghe 40 m e alte 90 cm. L'auto stacca sopra v = passo/π·√(g/2h) = 107 km/h: chi arriva più piano le copia con le ruote, chi arriva più forte salta da una all'altra */
    gobbe:[{da:440, n:6, passo:40, h:0.9}],
    /* la gola: i bordi salgono di 2,2 m (26 gradi all'orlo). Più vai forte, più conviene stare alti sulla parete esterna, che ti rimanda dentro */
    canali:[{da:1195, a:1545, h:2.2}],
    cartelli:[[385,'SEI GOBBE'],[1165,'GOLA'],[1640,'CATINO']],
    frenate:[100,50], alberi:260, ppm:8, maglia:1,
  },
  dune:{
    nome:'Le Dune', nota:'4,3 km, larga 12 m, tra le dune sul mare, in senso orario. Saliscendi ciechi, una curva inclinata 10 gradi e l\'ultima inclinata 17, da fare in pieno fino al traguardo. Tracciato: © OpenStreetMap. Misure: PDOK e AHN, CC BY 4.0.',
    paesaggio:'dune', oraTipica:'giorno',      // solo disegno (paesaggio.js)
    larga:12, ambiente:'dune',
    /* PISTA A TRATTI che ricalca un circuito vero, Zandvoort dopo i lavori del 2020. Da dove vengono i numeri:
       - percorso: OpenStreetMap, riportato al centro della strada con le linee bianche dell'ortofoto olandese del 2023 (PDOK);
       - quote e inclinazioni: rilievo laser AHN4 a mezzo metro (2020-2022), che le curve sopraelevate le vede;
       - traguardo: dalla linea a scacchi dipinta.
       Poi minimi quadrati: scarto dalla strada vera 0,17 m in media, 0,9 al massimo; quota 5 cm in media. I decimali servono: con uno solo lo scarto triplica.
       Semplificato: la strada vera va da 9 a 15 m, qui è 12 ovunque. Nella sopraelevata stretta l'inclinazione vera cresce da 4° a 18° verso l'esterno: qui è la media, 10° */
    tratti:[
      [232.33, 0, 0.02, -0.6],   // 0: traguardo
      [84.33, 0, 0.77, -4],   // 232: staccata della Tarzan, in leggera salita
      [60.78, -38.69, 1.91, -7.3],   // 317: TARZANBOCHT: tornante, sale
      [65.59, -41.33, -1.94, -7.2],   // 377: TARZANBOCHT: tornante, scende
      [98.85, 0, -1.24, -4.2],   // 443: discesa dopo la Tarzan
      [105.51, 246.19, 0.26, 4.3],   // 542: piega a sinistra verso la Gerlach
      [31.91, 0, -1.57, -2.1],   // 647: staccata della Gerlach
      [21.73, -31.28, 6.37, -3.3],   // 679: GERLACHBOCHT: ingresso
      [36.42, -66.53, 3.15, -3.3],   // 701: GERLACHBOCHT: destra in salita
      [60.13, 0, -2.34, 1],   // 737: discesa verso la Hugenholtz
      [46.93, 32.51, -4.82, 9.7],   // 798: HUGENHOLTZBOCHT: ingresso, scende e si inclina
      [33.23, 35.19, 1.1, 9.9],   // 845: HUGENHOLTZBOCHT: sopraelevata, il punto basso
      [25, 34.47, 8.44, 11.1],   // 878: HUGENHOLTZBOCHT: uscita in salita
      [55.48, 0, 7.61, 3],   // 903: salita della Hunserug
      [51.34, -772.8, 2.41, -2.1],   // 958: HUNSERUG: verso il dosso
      [51.98, -237.25, -0.28, -5.9],   // 1010: HUNSERUG: destra sul dosso
      [78.31, -297.73, -5.09, -4.4],   // 1062: HUNSERUG: destra in discesa
      [55.58, 0, -5.33, -0.1],   // 1140: discesa verso la Slotemaker
      [39.29, 183.78, 0.53, 4.5],   // 1195: ROB SLOTEMAKER: ingresso
      [51.71, 143.36, -0.1, 6],   // 1235: ROB SLOTEMAKER: sinistra in fondo
      [48.36, 219.44, -0.5, 3.8],   // 1286: ROB SLOTEMAKER: uscita
      [34.8, 0, 3.1, -0.2],   // 1335: salita dopo la Slotemaker
      [33.8, -239.26, 6.99, -3.3],   // 1370: ROB SLOTEMAKER 2: destra in salita: ingresso
      [47.84, -140.83, 4.9, -5.7],   // 1403: ROB SLOTEMAKER 2: destra in salita
      [37.99, -253.7, 3.52, -2.9],   // 1451: ROB SLOTEMAKER 2: destra in salita: uscita
      [51.17, 0, 1, 0.4],   // 1489: cresta, il punto più alto
      [45.17, 0, -1.82, 0.1],   // 1540: staccata della Scheivlak
      [13.83, -223.38, -1.49, -2.5],   // 1586: SCHEIVLAK: ingresso
      [98.82, -100.77, -5.26, -5.8],   // 1599: SCHEIVLAK: destra in discesa ripida
      [50.85, -99.63, -2.62, -5.5],   // 1698: SCHEIVLAK: destra in fondo alla discesa
      [41.83, -98.87, 3.13, -5.5],   // 1749: SCHEIVLAK: destra, risale
      [18.48, -128.63, 3.7, -4.1],   // 1791: SCHEIVLAK: uscita in salita
      [76.63, 0, 1.69, -1.9],   // 1809: salita dopo la Scheivlak
      [56.15, 333.07, -2.69, 1.2],   // 1886: piega a sinistra in discesa
      [71.38, 0, -1.79, -0.8],   // 1942: staccata della Masters
      [31.03, -29.26, -0.89, -3.7],   // 2014: MASTERSBOCHT: destra
      [47.25, -254.64, -1.2, -1.9],   // 2045: destra larga, scende
      [147.26, -213.02, 0.12, -1.8],   // 2092: destra larga, in piano
      [40.67, -26.04, 0.16, -3.4],   // 2239: CURVA 9: destra
      [65.73, -104.6, -0.34, -1.9],   // 2280: CURVA 9: uscita
      [25.94, 0, 0.03, -1.5],   // 2345: tra la curva 9 e la curva 10
      [85.21, 299.43, 0.18, 1.6],   // 2371: piega a sinistra
      [124.01, 47.26, 0.67, 1.6],   // 2457: CURVA 10: sinistra
      [48.32, 0, -0.14, 1.9],   // 2581: uscita della curva 10
      [186.71, 683.92, 0.37, 1.7],   // 2629: rettilineo interno, piega appena a sinistra
      [101.49, 810.01, 1.95, 1.8],   // 2816: rettilineo interno: dosso, sale
      [90.45, 1006.1, -1.98, 1.8],   // 2917: rettilineo interno: dosso, scende
      [67.19, 432.12, -2.89, 0.4],   // 3008: staccata della chicane
      [14.09, 0, 0.99, -1.6],   // 3075: ingresso della chicane
      [24.31, -11.9, -0.96, -3.6],   // 3089: HANS ERNST: destra stretta
      [110.85, 34.33, -0.58, 4.9],   // 3113: HANS ERNST: sinistra
      [137.83, 0, -0.14, 2.1],   // 3224: dopo la chicane
      [106.83, 0, 0.39, -2],   // 3362: staccata della curva 13
      [91.45, -52.96, -0.2, -6.2],   // 3469: CURVA 13: destra
      [75.63, 0, 2.17, -6.5],   // 3560: salita verso la Luyendyk
      [71.75, -128.15, 4.2, -13.5],   // 3636: ARIE LUYENDYK: ingresso, sale e si inclina
      [89.83, -134.6, 0.27, -17.2],   // 3708: ARIE LUYENDYK: sopraelevata
      [97.7, -130.06, -0.17, -15.7],   // 3797: ARIE LUYENDYK: uscita
      [72.37, 0, -1.01, -11.3],   // 3895: sul rettilineo, ancora inclinato
      [80.37, 0, -1.84, -2.8],   // 3967: rettilineo: la strada si raddrizza
      [206.45, 0, -0.09, -0.4],   // 4048: rettilineo del traguardo, sulla griglia
    ],
    rilievi:[],
    /* CORDOLI MESSI A MANO (a 12 m di larghezza il gioco li mette da solo solo sotto i 60 m di raggio):
       - 3720-3870: corda della Arie Luyendyk (raggio 130, inclinata 17°). Tagliando si mettevano le ruote interne sull'erba, 0,5-0,8 m oltre il bordo.
         Sul circuito vero lì c'è un cordolo basso: tagliare diventa legale, ma più dentro c'è ancora l'erba
       All'uscita della Slotemaker 2 (1505-1600, si allarga a sinistra a 170 km/h sulla cresta) un cordolo NON va: provato, col motore 3D va bene,
       ma coi modelli piani si frena con due ruote sul cordolo, si arriva lunghi alla Scheivlak e Catorcham, Generale e Dieta escono di traverso. Lì resta da decidere */
    cordoli:[[3720,3870]],
    cartelli:[[765,'INCLINATA'],[1480,'CIECA IN DISCESA'],[3560,'INCLINATA 17°']],
    erba:8, prato:18.4,                                          // due tratti passano a 37 m l'uno dall'altro: prato di 8 m per lato invece di 10, e raccordo corto ("prato stretto" in terreno.js)
    frenate:[150,100,50], alberi:420, ppm:7, maglia:1.25,
    /* bordo: 111 m di paesaggio oltre la barriera invece di 15. L'ultima curva, la Tarzan e il rettilineo corrono lungo i bordi della mappa, e la vista 3D
       guarda avanti e verso nord: con 15 m si vedeva il cielo oltre la sabbia (41 punti su 171 allo zoom 100%). Gli alberi vicino alla pista restano quelli di prima;
       nella fascia nuova ne nascono altri (vista3d.js) */
    bordo:111,
    /* TELECAMERE DEL REPLAY (tipi e campi spiegati sull'Originale). La barriera è a 15,6 m dal centro (prato di 8 m): le fisse stanno a 19-24.
       Qui contano i saliscendi ciechi e le due curve inclinate: sulle creste la telecamera sta di fianco o subito dopo lo scollino, nei tornanti sta DENTRO la curva,
       che così le gira intorno. Le fisse di fianco tutte uguali (stessa altezza, stessa distanza) facevano un giro piatto: altezze e lati cambiano apposta */
    telecamere:[
      {da:4050, tipo:'fissa', s:4285, lat:-24, h:4.5},        // il rettilineo del traguardo, a bordo pista (a 2,5 m le gomme della barriera in primo piano): l'auto arriva dall'ultima inclinata e ci sfreccia davanti
      {da:240,  tipo:'fissa', s:345, lat:24, h:16},           // TARZAN, la staccata e il tornante, dall'esterno e dall'alto: si legge tutta la curva
      {da:450,  tipo:'fissa', s:712, lat:-19, h:6},           // la discesa e la GERLACH, dall'interno della destra (a 3 m le gomme coprivano il basso del quadro): l'auto arriva da lontano, frena e ci gira intorno
      {da:790,  tipo:'fissa', s:860, lat:20, h:8},            // HUGENHOLTZ, la sopraelevata di 10°: dall'interno, la curva gira intorno alla telecamera (dal 790, 25 m dopo il cartello INCLINATA: prima il cartello veniva enorme accanto all'auto)
      {da:960,  tipo:'fissa', s:1022, lat:26, h:8},           // la HUNSERUG: di fianco al dosso, 10 m dietro la barriera e alta 8 m, perché le gomme non riempiano il basso del quadro (a 1,2 m la barriera copriva tutto, a 3,5-4,5 metà quadro). Dall'altra parte della pista c'era un masso della duna davanti
      {da:1150, tipo:'alto', h:26, dist:26},                   // le due Slotemaker, sinistra e destra in salita: elicottero
      {da:1500, tipo:'fissa', s:1565, lat:-24, h:6},          // la cresta cieca prima della Scheivlak: l'auto sbuca dal punto più alto
      {da:1600, tipo:'fissa', s:1705, lat:-19, h:7},          // SCHEIVLAK, destra in discesa ripida, dall'interno (a 2,5 m solo gomme della barriera): la curva scende e gira intorno a noi
      {da:1830, tipo:'fissa', s:2028, lat:-18, h:5},          // la staccata della MASTERS e il tornante, dall'interno: l'auto frena verso di noi e ci gira intorno
      {da:2200, tipo:'fissa', s:2255, lat:-18, h:7},          // la CURVA 9, dall'interno: ci gira intorno. Dal 2200, dopo i cartelli 150 e 100; col carrello all'esterno il cartello 150 passava a un palmo dall'auto
      {da:2330, tipo:'fissa', s:2500, lat:-19, h:10},         // la curva 10 a sinistra, dall'esterno e alta
      {da:2620, tipo:'carrello', lat:-19, h:4},                // il rettilineo interno e il suo dosso, col carrello di fianco. Una fissa bassa a sinistra aveva davanti cespugli e il cartello 150 della chicane
      {da:3050, tipo:'fissa', s:3110, lat:-20, h:10},         // la chicane Hans Ernst, alta: il destra-sinistra (dal 3050, dopo i cartelli 100 e 50; fino al 3185: dopo, un albero copre l'auto)
      {da:3185, tipo:'fissa', s:3492, lat:-20, h:8},          // la staccata della curva 13 e la destra, dall'interno e alta sopra le gomme
      {da:3590, tipo:'fissa', s:3765, lat:22, h:9},           // la ARIE LUYENDYK inclinata 17°, dall'esterno in cima al muro: l'auto corre sulla sopraelevata sotto di noi
    ],
  },
  acquarossa:{
    nome:'Acqua Rossa', nota:'7 km, larga 12 m, più di 100 m di dislivello, nella foresta, in senso orario. Il tornante, la compressione e la rampa cieca al 15%, due chilometri in pieno e una discesa lunga come una montagna. Tracciato: © OpenStreetMap. Quote: SPW, CC BY 4.0.',
    paesaggio:'foresta', oraTipica:'giorno',      // solo disegno (paesaggio.js)
    larga:12,
    /* PISTA A TRATTI che ricalca un circuito vero, Spa-Francorchamps. Da dove vengono i numeri:
       - percorso: OpenStreetMap, riportato al centro della strada con le linee bianche dell'ortofoto della Vallonia;
       - quote e inclinazioni: modello del terreno a 1 m della Vallonia (rilievo laser);
       - traguardo: quello di oggi, prima del tornante.
       Poi minimi quadrati come per le altre piste vere. Semplificato: la strada vera cambia larghezza, qui è 12 m ovunque */
    tratti:[
      [123.4, 0, 1.93, 0.5],   // 0: traguardo: griglia, in leggera salita
      [123.46, 0, 1.69, -0.9],   // 123: rettilineo dei box
      [142.08, 0, 3.81, -3.1],   // 247: staccata della Source
      [18.56, -7.15, -0.31, -6.2],   // 389: LA SOURCE: tornante a destra
      [56.67, 662.97, -5.86, -2.5],   // 408: giù verso i vecchi box
      [133.94, -1112.1, -6.69, -2.6],   // 464: discesa, piega appena a destra
      [187.8, -574.38, -5.42, -2.5],   // 598: discesa dei vecchi box
      [120.68, 0, -5.01, -1.2],   // 786: discesa dei vecchi box, dritta
      [141.85, 0, -4.34, 1.3],   // 907: fondo della discesa
      [31.68, 92.21, 0.19, 4.2],   // 1048: EAU ROUGE: sinistra nel punto di compressione
      [42.48, -1000.22, 3.5, -0.7],   // 1080: tra Eau Rouge e Raidillon
      [49.27, -100.99, 16.68, -2.7],   // 1123: RAIDILLON: destra in salita ripida
      [75.93, -183.17, 14.03, -3.4],   // 1172: RAIDILLON: destra, si apre
      [20.46, 0, 8.98, 3.1],   // 1248: RAIDILLON: verso la cima
      [46.51, 99.66, 6.04, 2.8],   // 1268: RAIDILLON: sinistra cieca in cima
      [128.03, 0, 4.43, 1.3],   // 1315: dopo il Raidillon
      [122.75, 0, 4.61, -1.5],   // 1443: verso il Kemmel
      [92.71, -321.24, 4.61, -4.7],   // 1566: KEMMEL: piega a destra, in salita
      [218.52, 0, 4.5, -1.3],   // 1658: rettilineo del Kemmel
      [236.1, 0, 4.57, -0.7],   // 1877: rettilineo del Kemmel, ancora su
      [175.3, 0, 4.58, -1],   // 2113: rettilineo del Kemmel, parte alta
      [115.46, 0, 4.57, -2.5],   // 2288: staccata di Les Combes
      [67.03, -43.88, 3.58, -2.7],   // 2404: LES COMBES: destra
      [70.04, 46.82, 2.46, 2.9],   // 2471: LES COMBES: sinistra
      [93.3, 0, 0.92, -0.1],   // 2541: tra Les Combes e Malmedy
      [63.03, -52.01, -0.67, -3.5],   // 2634: MALMEDY: destra, il punto più alto
      [100.29, 0, -2.19, -2.6],   // 2697: discesa dopo Malmedy
      [99.19, 0, -4.1, -1.4],   // 2797: discesa, si inclina
      [96.68, 0, -6, -2.6],   // 2897: staccata di Bruxelles
      [78.25, -49.02, -7.32, -2.6],   // 2993: BRUXELLES: tornante a destra in discesa
      [79.32, -49.54, -6.92, -3.1],   // 3071: BRUXELLES: seconda parte
      [125.38, 0, -7.07, 0.3],   // 3151: discesa verso la sinistra
      [61.32, 45.42, -6.8, 4],   // 3276: SPEAKER'S CORNER: sinistra
      [108.01, 0, -7.06, 0.6],   // 3337: dopo Speaker's Corner
      [118.66, -774.93, -7, -1.9],   // 3445: discesa, piega appena a destra
      [119.83, 0, -6.98, 0.5],   // 3564: discesa verso Pouhon
      [97.84, 0, -6.99, 2.4],   // 3684: staccata di Pouhon
      [133.21, 98.53, -6.97, 2.4],   // 3782: POUHON: prima sinistra, in discesa
      [41.2, -742.62, -7.49, 2.4],   // 3915: POUHON: tra le due
      [86.44, 149.77, -6.49, 2.3],   // 3956: POUHON: seconda sinistra
      [105.81, 149.09, -4.71, 2.6],   // 4043: POUHON: seconda sinistra, si spiana
      [149.27, 0, -1.99, 1],   // 4148: dopo Pouhon
      [159.35, 0, 0.87, -1.9],   // 4298: verso Les Fagnes
      [144.25, -75.87, 0.86, -2.4],   // 4457: LES FAGNES: destra
      [128.95, 75.06, -0.63, 2.1],   // 4601: LES FAGNES: sinistra
      [121.47, 0, -1.82, 0.5],   // 4730: discesa verso Campus
      [69.87, 0, -2.81, -2.5],   // 4852: staccata di Campus
      [78.69, -47.76, -4.01, -3.1],   // 4922: CAMPUS: destra
      [113.18, 3612.11, -2.88, -1.6],   // 5000: tra Campus e Paul Frère
      [130.04, -98.93, 0.81, -2.2],   // 5114: PAUL FRÈRE: destra, il punto più basso
      [42.46, 0, 3.84, -2.3],   // 5244: PAUL FRÈRE: uscita
      [153.61, -382.67, 3.1, -1.7],   // 5286: salita dopo Paul Frère
      [106.31, -1656.42, 3.26, -1.4],   // 5440: salita, curva larga a destra
      [85.49, -319.54, 2.63, -1.7],   // 5546: salita, ancora a destra
      [102.43, 0, 2.01, -0.5],   // 5631: rettilineo verso Blanchimont
      [73.22, 0, 2.16, 2.4],   // 5734: rettilineo verso Blanchimont, fine
      [89.56, 293.3, 2.08, 2.2],   // 5807: BLANCHIMONT: prima sinistra
      [104.63, 288.89, 2.47, 1.9],   // 5897: BLANCHIMONT: prima sinistra, continua
      [144.22, 0, 2.8, 3.3],   // 6001: tra le due Blanchimont
      [102.88, 130.94, 2.58, 4.1],   // 6145: BLANCHIMONT: seconda sinistra
      [104.45, 0, 1.21, 2.4],   // 6248: dopo Blanchimont
      [89.83, 0, 1.59, -1.7],   // 6353: salita verso la chicane
      [122.31, -443.43, 3.2, -2.9],   // 6443: salita, piega a destra
      [173, 0, 3.62, -3.1],   // 6565: staccata della chicane
      [36.42, -14.65, 3.29, -1],   // 6738: CHICANE: destra
      [57.29, 17.79, 3.1, 3.1],   // 6774: CHICANE: sinistra
      [19.19, -63.81, 4.93, 2.5],   // 6832: ultima piega
      [146.79, 0, 2.14, 1.6],   // 6851: arrivo
    ],
    rilievi:[],
    /* CORDOLO D'USCITA della seconda Blanchimont (6290-6400): a 215 km/h l'Orecchietta allarga a destra fino a 0,8 m oltre il bordo. Le altre auto restano dentro */
    cordoli:[[6290,6400]],
    cartelli:[[985,'COMPRESSIONE'],[1085,'RAMPA 15%'],[1225,'CIECA'],[2940,'DISCESA'],[3660,'DOPPIA SINISTRA']],
    prato:28, raccordo:true,                                     // la strada scende di 100 m e torna vicino a sé stessa; nel tornante e nella chicane il prato interno si accavalla: vedi terreno.js
    frenate:[150,100,50], alberi:1700, ppm:6, maglia:1.5,
    /* TELECAMERE DEL REPLAY (tipi e campi spiegati sull'Originale). La barriera è a 17,6 m dal centro: le fisse stanno a 20-26.
       Nella foresta gli alberi cominciano oltre il prato: le fisse restano vicine alla barriera. I cartelli sono due per metro, uno per lato: ogni tratto comincia
       dopo il suo cartello, altrimenti il cartello sta tra l'obiettivo e l'auto. Altezze, lati e tipi cambiano apposta: le fisse di fianco tutte uguali facevano un giro piatto.
       Niente elicotteri: inquadrano sempre 26 m di altezza e qui l'auto veniva un puntino (60-70 punti su 1280). Al loro posto carrelli a 10-14 m di lato e 7-10 m di altezza, che ne inquadrano 14 */
    telecamere:[
      {da:6830, tipo:'fissa', s:6985, lat:22, h:5},           // l'uscita della chicane e il traguardo, a bordo pista: l'auto arriva di muso e ci sfreccia davanti
      {da:200,  tipo:'fissa', s:405, lat:26, h:24},           // LA SOURCE, il tornante da 7 m di raggio, dall'esterno e dall'alto: a 24 m i cartelli 150-100-50 restano sotto l'auto e non davanti
      {da:440,  tipo:'fissa', s:450, lat:21, h:8},            // la discesa dei vecchi box, da dietro e in alto: l'auto si tuffa giù (fino al 600: dopo è un puntino)
      {da:600,  tipo:'carrello', lat:12, h:8},                 // la discesa dei vecchi box, col carrello: la fissa di fronte qui vedeva un puntino dietro un albero
      {da:800,  tipo:'fissa', s:965, lat:-24, h:7},           // il fondo della discesa di fronte col tele: l'auto arriva lanciata verso la compressione (a 4 m le gomme in basso)
      {da:970,  tipo:'carrello', lat:-10, h:9},                // EAU ROUGE, col carrello alto e vicino: l'auto grande e la curva che piega. Alto 9 m per passare sopra i cartelli COMPRESSIONE e RAMPA 15%; al 985 la fissa aveva il cartello sull'auto
      {da:1105, tipo:'fissa', s:1150, lat:-14, h:1.5},        // RAIDILLON di fianco, quasi a terra e DENTRO la barriera, sul prato: la strada sale nel quadro e la pendenza si legge.
                                                               // Oltre la barriera le gomme riempivano il 15% del quadro. Dal 1105 al 1180: prima e dopo, i cartelli RAMPA 15% e CIECA vengono dietro l'auto
      {da:1180, tipo:'carrello', lat:10, h:7},                 // la cima cieca del Raidillon, col carrello: l'auto scollina. Le fisse davanti alla cresta avevano il cartello CIECA (1225) proprio dietro l'auto
      {da:1340, tipo:'fissa', s:1350, lat:-24, h:10},         // il Kemmel da dietro e dall'alto (basse, a 2 e 4 m, le gomme della barriera riempivano il quadro): l'auto si allontana in salita
      {da:1500, tipo:'carrello', lat:26, h:15},                // il Kemmel dopo la piega, col carrello alto e lontano: dalla fissa di dietro l'auto spariva dietro gli alberi della piega
      {da:2220, tipo:'fissa', s:2395, lat:22, h:8},           // la fine del Kemmel di fronte col tele e la staccata di Les Combes (dal 2220: prima l'auto era un puntino con un abete davanti)
      {da:2420, tipo:'carrello', lat:12, h:10},                // Les Combes e Malmedy, col carrello alto
      {da:2960, tipo:'fissa', s:3060, lat:-20, h:8},          // BRUXELLES, il tornante in discesa, dall'interno: ci gira intorno (dal 2960, dopo il cartello DISCESA)
      {da:3120, tipo:'fissa', s:3300, lat:22, h:8},           // Speaker's Corner, dall'interno della sinistra
      {da:3570, tipo:'fissa', s:3640, lat:-21, h:4},          // la discesa verso Pouhon di fronte: l'auto viene giù verso di noi (prima del 3570 un albero la copre). Fino al 3640: oltre, il cartello DOPPIA SINISTRA (3660) si mette tra noi e l'auto
      {da:3640, tipo:'carrello', lat:-14, h:9},                // POUHON, la doppia sinistra veloce in discesa, col carrello all'esterno
      {da:4440, tipo:'fissa', s:4600, lat:26, h:14},          // LES FAGNES, destra-sinistra, dall'alto tra le due curve (dal 4440: prima gli alberi coprono l'auto)
      {da:4820, tipo:'fissa', s:4950, lat:22, h:7},           // la staccata di Campus e la destra
      {da:5050, tipo:'fissa', s:5180, lat:-22, h:7},          // PAUL FRÈRE, il punto più basso, dall'interno: la destra gira intorno a noi
      {da:5320, tipo:'carrello', lat:26, h:16},                // la salita dopo Paul Frère, col carrello alto e lontano
      {da:5880, tipo:'fissa', s:6080, lat:-21, h:4.5},        // BLANCHIMONT, la prima sinistra in pieno, di fronte: l'auto arriva piegata verso di noi
      {da:6100, tipo:'fissa', s:6300, lat:-26, h:12},         // la seconda Blanchimont e il cordolo d'uscita, dall'esterno e alta
      {da:6440, tipo:'carrello', lat:-14, h:9},                // la staccata della chicane, col carrello alto sopra i cartelli 150, 100 e 50 (le fisse avevano davanti un albero e i cartelli)
      {da:6700, tipo:'fissa', s:6760, lat:-22, h:8},          // la CHICANE, dall'interno della destra: destra-sinistra intorno a noi
    ],
  },
  salti:{
    nome:'Salti e curvone', nota:'Pista di collaudo, 5,1 km, larga 36 m, in piano. Dirittona di 2 km con due denti a sinistra e panettone e collinetta a destra (in mezzo una corsia libera), curvone di 180° con il suo tempo, buche e avvallamenti, due S, frenata di un chilometro e tornante che si apre.',
    larga:36, pesoMax:3,                                         // negli avvallamenti presi a 170 km/h l'auto pesa più del doppio
    /* PISTA A TRATTI inventata, per provare l'auto un pezzo alla volta (Lorenzo, 18 dicembre 2026). In piano apposta: ogni prova si ripete uguale.
       Larga 36 m dappertutto: la dirittona deve tenere i salti di lato e una corsia libera in mezzo, e il gioco ha una larghezza sola per pista (TODO 57).
       Le lunghezze con i decimali sono quelle che chiudono il giro (proposte/salti-e-curvone/calcoli). Il traguardo è a metà della dirittona, dopo i salti */
    tratti:[
      [1000.0, 0, 0, 0],   // 0: dirittona, dal traguardo al curvone: un chilometro in pieno, qui si misura la velocità massima
      [81.2, 387.6, 0, 0],   // 1000: curvone: ingresso largo (la curva entra piano: chi arriva lungo da 2 km di dritto ha ancora strada)
      [527.7, 193.8, 0, 0],   // 1081: CURVONE: 180° a raggio costante, piatto. È la prova d'appoggio: stessa curva per 14 secondi
      [81.2, 387.6, 0, 0],   // 1609: curvone: uscita larga
      [520.0, 0, 0, 0],   // 1690: BUCHE E AVVALLAMENTI: dritto, così le sospensioni lavorano senza la curva di mezzo
      [125.7, 90, 0, 0],   // 2210: S1: sinistra (la S veloce)
      [40.0, 0, 0, 0],   // 2336: S1: cambio di direzione
      [125.7, -90, 0, 0],   // 2376: S1: destra
      [80.0, 0, 0, 0],   // 2501: tra le due S: il peso torna in mezzo
      [81.6, 55, 0, 0],   // 2581: S2: sinistra (la S lenta: il trasferimento di peso è più brusco)
      [25.0, 0, 0, 0],   // 2663: S2: cambio di direzione
      [81.6, -55, 0, 0],   // 2688: S2: destra
      [1163.2, 0, 0, 0],   // 2770: FRENATA: più di un chilometro, si arriva alla velocità massima
      [61.1, 28, 0, 0],   // 3933: TORNANTE: stretto (la frenata più forte del giro)
      [39.7, 65, 0, 0],   // 3994: tornante: si apre
      [55.9, 160, 0, 0],   // 4033: tornante: uscita larga (si dà gas mentre la curva si apre: qui si vede la trazione)
      [1000.0, 0, 0, 0],   // 4089: dirittona: i salti, poi il traguardo
    ],
    /* SALTI DI LATO: forma, s = metro da cui comincia, da/a = metri di lato dove è pieno (+ = sinistra), sfuma = metri in cui si raccorda ai lati.
       Alzano la strada (terreno.js), quindi l'auto vola davvero. In mezzo resta la corsia libera, |lato| < 4 m: lì passano traiettoria e avversari (pista.js, piloti.js).
       dente: rampa che si fa ripida fino al labbro (alto h, lunga rampa), poi fossa di atterraggio che scende di fossa metri sotto il labbro in giu metri e risale in su.
       gobba: sale in su metri e scende in giu metri, alta h */
    salti:[
      {forma:'dente', s:4239, da:8.5, a:17, h:0.7, rampa:12, fossa:2.0, giu:45, su:35},     // dente basso: labbro al 12%. Stima: a 100 km/h vola 25 m e atterra morbido
      {forma:'dente', s:4489, da:8.5, a:17, h:1.5, rampa:15, fossa:3.0, giu:50, su:35},     // dente alto: labbro al 20%. Stima: morbido fino a 70-80 km/h, a 100 è una botta
      {forma:'gobba', s:4239, da:-17, a:-8.5, h:1.2, su:15, giu:35},                          // panettone da cross: stacca da circa 75 km/h
      {forma:'gobba', s:4739, da:-17, a:-10, h:2.5, su:50, giu:50, sfuma:6},                 // collinetta: alleggerisce (a 120 km/h in cima pesa poco meno di metà), vola oltre i 160-180
    ],
    bordo:111,                                                   // 111 m di paesaggio oltre la barriera invece di 15 (multiplo di 12 in più, la fisica non cambia): curvone e tornante corrono lungo il bordo della mappa e la vista 3D, che guarda avanti, ci vedeva il cielo
    /* TELECAMERE DEL REPLAY. La barriera è a 29,6 m dal centro: le fisse stanno a 34. Ai salti la telecamera sta dalla parte opposta a quello alto,
       o abbastanza in alto da vederci sopra: un dente da 1,5 m tra l'obiettivo e l'auto la coprirebbe */
    telecamere:[
      {da:0,    tipo:'fissa', s:965, lat:34, h:7},            // la dirittona col tele, dalla fine e un po' alta: il cartello CURVONE resta dietro (più indietro copriva il quadro o il tempo del settore)
      {da:950,  tipo:'fissa', s:1600, lat:-34, h:5},          // il curvone di 180°, dall'esterno in fondo: l'auto arriva girando con la curva dietro. Dal centro lo zoom mostrava solo asfalto
      {da:1690, tipo:'fissa', s:1800, lat:34, h:2.5},         // avvallamenti, bassa e di fianco: si vede l'auto schiacciarsi
      {da:2200, tipo:'alto', h:26, dist:26},                   // le due S: elicottero
      {da:2770, tipo:'fissa', s:3860, lat:24, h:1.5},         // la frenata lunga, bassa a bordo pista in fondo, a sinistra: l'auto arriva di muso e frena. A destra ci sono i cartelli 100 e 50
      {da:3700, tipo:'fissa', s:3965, lat:-32, h:10},         // il tornante, dall'esterno e in alto: frenata e uscita col gas
      {da:4150, tipo:'fissa', s:4262, lat:34, h:4},           // dente basso (a sinistra) e panettone (a destra), di fianco
      {da:4420, tipo:'fissa', s:4530, lat:-30, h:0.8},        // dente alto, dalla parte opposta e quasi a terra, oltre il labbro: l'auto vola contro il cielo
      {da:4680, tipo:'fissa', s:4800, lat:30, h:0.8},         // la collinetta a destra, dalla parte opposta e quasi a terra, oltre la cima
    ],
    settori:[1000,1690], nomeSettore:'Curvone', unaVelocita:[[1717,1880]],                 // il secondo tempo parziale è il curvone, dall'ingresso all'uscita
    rilievi:[
      /* dal primo avvallamento all'ultima conca una velocità sola: chi ha tanti cavalli frena prima di entrare, non sopra una conca (vedi unaVelocita in js/assistenza.js) */
      /* tre avvallamenti larghi quanto la strada, sempre più profondi, presi forte appena usciti dal curvone: la sospensione si schiaccia e poi si riapre */
      {tipo:'avvallamento', s:1720, lungo:30, p:.25},
      {tipo:'avvallamento', s:1775, lungo:35, p:.35},
      {tipo:'avvallamento', s:1835, lungo:40, p:.45},
      {tipo:'cunette', s:1900, fine:1960, passo:7, h:.085},         // onde di traverso ogni 7 m: tutte e quattro le ruote insieme
      /* buche sparse [s, lato, raggio, profondità]: una ruota alla volta */
      {tipo:'buche', lista:[[1984,10,1.5,.09],[1986,-3,1.6,.09],[1993,5,1.5,.09],[1995,-12,1.7,.10],[2002,13,1.6,.10],[2004,-6,1.5,.09],[2011,1,1.7,.10],[2013,9,1.4,.08],
        [2020,-13,1.6,.10],[2022,12,1.7,.11],[2029,4,1.6,.10],[2031,-5,1.5,.09],[2038,11,1.7,.11],[2040,-1,1.6,.10],[2047,-10,1.7,.11],[2049,7,1.5,.10],
        [2056,13,1.7,.12],[2058,1,1.6,.10],[2065,-7,1.7,.11],[2067,9,1.7,.11],[2074,3,1.6,.10],[2076,-13,1.6,.10],[2083,12,1.8,.12],[2085,-2,1.6,.10]]},
      /* conche larghe su un lato solo: scende un fianco dell'auto, si vede il rollio */
      {tipo:'conche', lista:[[2105,-9,8,.12],[2130,9,8,.12],[2155,-9,8,.14],[2180,9,8,.14]]},
    ],
    cartelli:[[4130,'DENTI 0,7 E 1,5 M',1],[4130,'PANETTONE E COLLINETTA',-1],[4440,'DENTE ALTO 1,5 M',1],[4690,'COLLINETTA 2,5 M',-1],[930,'CURVONE'],[1700,'AVVALLAMENTI'],[1965,'BUCHE'],[2190,'DOPPIA S']],
    frenate:[200,150,100,50],
    prato:34, raccordo:true,                                     // la frenata corre a 81 m dalla dirittona: il prato si raccorda in mezzo. Nel tornante il prato interno si accavalla
    alberi:900, ppm:6, maglia:1.2,
  },
  banco:{
    nome:'Banco prove', nota:'Pista di misura, 3,9 km, larga 30 m, in piano, barriera a 4,7 m dall\'asfalto. Salto intero e mezzo salto, zona libera, rampe da un lato solo (15, 30, 50 cm), salsicciotti da 10 e 20 cm, skidpad di 200° a raggio 50, rettilineo di 1,5 km per gli urti.',
    larga:30, erba:3.1, pesoMax:3,                              // erba 3,1 e non 3: con 3 il bordo della barriera cadeva sul confine tra due pixel della mappa dei fondi (mezzo metro) e sul rettilineo B faceva uno scalino di 0,5 m al metro 510
    /* PISTA A TRATTI inventata: lo strumento per misurare ribaltamenti, urti e tenuta (voce 61 di TODO.md, motore fisico 3D). Non è una pista da gara.
       Graffetta in senso antiorario, tutta in piano: ogni prova si ripete uguale. Conti e pianta: strumenti/disegna_banco.py.
       - B (a sud, verso est, y = 0): traguardo, rettilineo delle barriere, griglia. A (a nord, verso ovest, y = 62): salti, zona libera, rampe, salsicciotti, frenata.
         Il tornante sta a est (x = 1530), lo skidpad a ovest (x = −360).
       - Rettilinei paralleli a 62 m da centro a centro: con 30 m d'asfalto e 4,7 m per lato fino alla barriera (1,6 di cordolo o prato più 3,1), tra le due barriere restano 22 m di prato.
       - erba (3,1 m) vale per TUTTA la pista: il gioco ha una distanza sola dall'asfalto alla barriera, e per avere la barriera vicina sul rettilineo degli urti
         l'ho dovuta avvicinare ovunque. Le vie di fuga sono i 30 m d'asfalto, non il prato. Questa non è una pista per chi stacca «per orgoglio».
       COME SI LEGGONO GLI INDICI (per i test): indice = metro della linea centrale dal traguardo (S.CL[i], S.TAN[i]); lato = metri di lato, + = sinistra
       nel verso di marcia, − = destra. Punto: x = CL[i][0] − TAN[i][1]·lato, y = CL[i][1] + TAN[i][0]·lato. Su A la sinistra è il sud (verso B), su B il nord (verso A).
       Sopra la zona libera e le rampe il gioco dipinge le due righe tratteggiate della «corsia libera» a ±4 m (segnaSalti in vista2d.js): lì sono solo un riferimento */
    tratti:[
      [1500.00, 0, 0, 0],   // 0: B: traguardo e RETTILINEO DELLE BARRIERE. Dritto da 30 a 1460: barriere dritte a 19,7-19,8 m dal centro (4,7 dall'asfalto) su tutti e due i lati
      [91.67, 29.18, 0, 0],   // 1500: TORNANTE a sinistra, R 29 (il raggio chiude il giro). Dopo 1,5 km di dritto: la frenata più forte del giro
      [1750.00, 0, 0, 0],   // 1592: A: salti, zona libera, rampe, salsicciotti e 300 m di frenata. Dritto da 1620 a 3330
      [36.65, -60, 0, 0],   // 3342: piega a destra, prima dello skidpad (serve a farlo più lungo di mezzo giro senza che la strada si incroci)
      [218.17, 50, 0, 0],   // 3378: SKIDPAD: sinistra a raggio 50, 250° scritti. Dopo la lisciatura del gioco: raggio 50 ± 1 m dal metro 3400 al 3574, 201°
      [36.65, -60, 0, 0],   // 3596: piega a destra, uscita dello skidpad
      [250.00, 0, 0, 0],   // 3633: B: griglia di partenza, poi il traguardo
    ],
    /* ELEMENTI SU A, coi campi dei salti di lato di «Salti e curvone» (terreno.js: alzano la strada, quindi l'auto vola o rolla davvero).
       s = metro da cui comincia, da/a = lati dove è pieno (+ = sinistra), sfuma = metri di raccordo ai fianchi.
       dente: sale in "rampa" metri fino ad h, poi scende di "fossa" in "giu" metri e risale in "su". Con fossa = h è una rampa che finisce a terra;
       con fossa 0 resta alta per "giu" metri: un cordolo lungo. Il pilota automatico e gli avversari restano nella corsia libera (CORSIA in pista.js) */
    salti:[
      /* 1. SALTO INTERO, 1692-1784: stesso profilo del dente basso di «Salti e curvone» (0,7 m, labbro al metro 1704 al 12%), già misurato là.
         Un campo per un salto da bordo a bordo non c'è, e uno solo da −17 a +17 manderebbe fuori strada la traiettoria del gioco: sono due denti
         affiancati che si incontrano al centro. I due raccordi da 1 m sono uno il contrario dell'altro: sommati fanno 1 esatto, la strada non ha scalini né creste in mezzo.
         Ai lati il dente arriva fino a 21 m dal centro, oltre la barriera (19,7): il raccordo esterno, con la fossa profonda 1,3 m, sarebbe un muro di terra nel prato */
      {forma:'dente', s:1692, da:0.5, a:21, h:0.7, rampa:12, fossa:2.0, giu:45, su:35, sfuma:1},
      {forma:'dente', s:1692, da:-21, a:-0.5, h:0.7, rampa:12, fossa:2.0, giu:45, su:35, sfuma:1},
      /* 2. MEZZO SALTO, 1852-1910: stessa rampa (0,7 m, labbro al metro 1864 al 12%) solo sulla metà destra, pieno da −21 a −0,5, raccordo di mezzo metro fino a 0
         (corto apposta: con 1 m le ruote di un'auto larga 1,5 m non stanno una sul pieno e una sul piano). Centro dell'auto a lato +0,2: ruote destre a −0,55 sul salto,
         ruote sinistre e baricentro sul piano. Dopo il labbro la strada torna a terra in 45 m, SENZA fossa: una fossa profonda 1,3 m su mezza strada
         sarebbe un gradino di 1,3 m in mezzo alla carreggiata (provata: l'auto ci cadeva dentro col lato destro) */
      {forma:'dente', s:1852, da:-21, a:-0.5, h:0.7, rampa:12, fossa:0.7, giu:45, su:1, sfuma:0.5},
      /* 3. ZONA LIBERA 1990-2240: asfalto liscio da bordo a bordo, per slalom e gancio. Niente qui */
      /* 4. RAMPE SU UN LATO SOLO: piene da 4 a 8 m di lato, raccordo di mezzo metro verso il centro (da 3,5 a 4), corte e ripide, finiscono a terra (fossa = h).
         Alzano solo le ruote di un lato: centro dell'auto a 3,3 m dal centro strada dalla parte della rampa (lato +3,3 per le sinistre, −3,3 per le destre).
         Con la carreggiata di 1,5 m le ruote di quel lato passano a 4,05 (sul pieno), il baricentro e le altre ruote sul piano.
         Non mettere il centro dell'auto sulla rampa: il gioco di oggi legge quota e decollo sotto il baricentro e farebbe volare tutta l'auto. Il resto della strada è la corsia libera.
         Pendenza in cima alla rampa = 2h/rampa: 20%, 30%, 40%. Ogni 80 m, così l'auto si ricompone prima della successiva */
      {forma:'dente', s:2290, da:4, a:8, h:0.15, rampa:1.5, fossa:0.15, giu:0.6, su:1, sfuma:0.5},   // sinistra 15 cm, cima al metro 2291,5
      {forma:'dente', s:2370, da:4, a:8, h:0.30, rampa:2.0, fossa:0.30, giu:0.8, su:1, sfuma:0.5},   // sinistra 30 cm, cima al 2372
      {forma:'dente', s:2450, da:4, a:8, h:0.50, rampa:2.5, fossa:0.50, giu:1.0, su:1, sfuma:0.5},   // sinistra 50 cm, cima al 2452,5
      {forma:'dente', s:2530, da:-8, a:-4, h:0.15, rampa:1.5, fossa:0.15, giu:0.6, su:1, sfuma:0.5}, // destra 15 cm
      {forma:'dente', s:2610, da:-8, a:-4, h:0.30, rampa:2.0, fossa:0.30, giu:0.8, su:1, sfuma:0.5}, // destra 30 cm
      {forma:'dente', s:2690, da:-8, a:-4, h:0.50, rampa:2.5, fossa:0.50, giu:1.0, su:1, sfuma:0.5}, // destra 50 cm
      /* 5. SALSICCIOTTI: un cordolo alto e tondo, continuo, a 13 m a sinistra del centro (2 m dentro il bordo dell'asfalto: ci si arriva di traverso
         con le gomme sull'asfalto, che è il caso in cui un'auto inciampa). Cresta a lato 13,0; largo 0,6 m il primo, 0,8 il secondo. Sale e scende in 1 m alle due punte */
      {forma:'dente', s:2770, da:13, a:13, h:0.10, rampa:1, fossa:0, giu:120, su:1, sfuma:0.3},       // 10 cm, pieno da 2771 a 2891
      {forma:'dente', s:2920, da:13, a:13, h:0.20, rampa:1, fossa:0, giu:120, su:1, sfuma:0.4},       // 20 cm, pieno da 2921 a 3041
    ],
    /* il secondo tempo parziale è lo skidpad, dall'inizio alla fine dell'anello (con i raccordi): si legge sotto il cronometro */
    settori:[3378,3596], nomeSettore:'Skidpad',
    cartelli:[[30,'URTI: BARRIERA DRITTA',-1],[1640,'SALTO 0,7 M'],[1800,'MEZZO SALTO',-1],[1975,'ZONA LIBERA'],[2245,'RAMPE A SINISTRA',1],[2485,'RAMPE A DESTRA',-1],
      [2720,'SALSICCIOTTI 10 E 20 CM',1],[3150,'SKIDPAD'],[3242,'100'],[3292,'50']],   // i cartelli 100 e 50 il gioco li mette da solo solo sotto i 45 m di raggio: lo skidpad ne ha 50
    frenate:[200,150,100,50],
    bordo:111,                                                   // 111 m di paesaggio oltre la barriera (multiplo di 12 in più: la fisica non cambia). A corre lungo il bordo nord e la vista 3D guarda a nord: con 15 si vedrebbe il cielo
    alberi:500, ppm:6, maglia:1.0,                               // maglia da 1 m: i salsicciotti sono larghi 0,6-0,8 m
  },
  monte:{
    nome:'Su per il monte', nota:'Pista di prova, 2,3 km, larga 20 m, 28 m di dislivello. Salto su tutta la strada in cima alla dritta, curvone, buche, conche solo fuori, terra battuta, doppia S in salita, frenata in discesa e tornante.',
    larga:20, erba:14, pesoMax:3,                                // erba 14 (di solito 10): vie di fuga più larghe, si atterra dal salto forte e Lorenzo stacca tardi
    /* PISTA A TRATTI inventata: tutte le prove dell'assetto in poco più di un minuto, per girare tante volte in poco tempo. In senso orario.
       Si salta dalla cima, si scende in fondo e si risale guidando. Tracciato B di proposte/pista-prova/, scelto da Lorenzo il 23 dicembre 2026 («B, più spettacolo»).
       Conti e misure di progetto: strumenti/disegna_monte.py. */
    tratti:[
      [375.00, 0, 2.2, 0],   // 0: traguardo e DRITTA in salita, SALTO
      [180.00, 0, -12, 0],   // 375: ATTERRAGGIO: picchiata
      [110.00, 0, -1, 0],   // 555: ci si ricompone
      [340.12, -125, -1, -5],   // 665: CURVONE a destra
      [45.68, 0, -1, 0],   // 1005: pulito
      [178.88, 0, -1, 0],   // 1051: BUCHE
      [76.24, -65, 0, 0],   // 1230: CONCHE solo fuori: destra
      [115.00, 0, 2, 0],   // 1306: TERRA: dritta
      [52.36, 50, 4, 0],   // 1421: TERRA: sinistra
      [63.22, -45, 5, 0],   // 1473: TERRA: destra, si torna su asfalto a metà
      [12.43, 0, 6, 0],   // 1537: respiro
      [55.35, 32, 7, 3],   // 1549: prima S: sinistra
      [62.62, -30, 7, -3],   // 1604: prima S: destra
      [64.93, 30, 7, 3],   // 1667: seconda S: sinistra
      [25.29, -30, 7, -3],   // 1732: seconda S: destra
      [40.09, 0, 3, 0],   // 1757: cima
      [215.49, 0, -5.04, 0],   // 1797: FRENATA in discesa
      [61.94, -26, -1, -3],   // 2013: TORNANTE a destra
      [82.04, 0, 4, 0],   // 2075: rilancio
      [36.76, -60, 4, -4],   // 2157: CURVA DI LANCIO
      [91.41, 0, 3, 0],   // 2193: rincorsa e griglia
    ],
    /* SALTO DA BORDO A BORDO, labbro al metro 315: 1,1 m in 20 m di rampa (11% in cima). È un dente solo, più largo della strada: continua per 4 m nel prato e poi si spegne in 8.
       saltoIntero = [da, a]: dice al gioco che di lato non c'è una corsia libera (niente corridoio per gli avversari in pista.js, niente righe tratteggiate finte in vista2d.js)
       e che tra quei metri la traiettoria corre dritta in mezzo: in volo non si sterza, bisogna arrivarci già dritti.
       L'atterraggio non è una fossa: è la strada che scende. La picchiata comincia 60 m DOPO il labbro (la quota è lisciata su 51 m, quindi piega già un po' prima): così chi va
       piano tocca terra quasi in piano, chi va forte la trova già ripida, e nessuno sbatte contro una risalita. Con la picchiata attaccata al labbro il volo era uguale e il colpo doppio per le auto potenti */
    salti:[{forma:'dente', s:295, da:-14, a:14, h:1.1, rampa:20, fossa:1.1, giu:120, su:1, sfuma:8}], saltoIntero:[200,560],
    rilievi:[
      /* BUCHE [metro, lato, raggio, profondità]: 60 m solo a sinistra (scende un lato dell'auto, l'altro fa da confronto), poi da tutte e due le parti */
      {tipo:'buche', lista:[[1059,8.2,1.5,0.09],[1066.5,3.1,1.6,0.1],[1074,6,1.7,0.11],[1081.5,8.4,1.5,0.09],[1089,4.2,1.7,0.11],[1096.5,7.2,1.6,0.1],[1104,2.6,1.5,0.09],[1111.5,5.6,1.7,0.11],[1125,-8,1.6,0.1],[1127.5,1.5,1.7,0.11],[1132,-5.5,1.6,0.1],[1134.5,5,1.7,0.11],[1139,-8.2,1.6,0.1],[1141.5,-0.5,1.7,0.11],[1146,-3.5,1.6,0.1],[1148.5,7.5,1.7,0.11],[1153,-7,1.6,0.1],[1155.5,2.5,1.7,0.11],[1160,-4.5,1.6,0.1],[1162.5,8,1.7,0.11],[1167,-8,1.6,0.1],[1169.5,0,1.7,0.11],[1174,-6,1.6,0.1],[1176.5,4.5,1.7,0.11]]},
      /* poi due avvallamenti larghi quanto la strada: tutte e quattro le ruote insieme, prima di frenare per la curva */
      {tipo:'avvallamento', s:1185, lungo:17, p:.26},
      {tipo:'avvallamento', s:1205, lungo:17, p:.32},
      /* CONCHE larghe quasi 10 m nella sola metà esterna (sinistra) della curva a destra: dal centro in dentro l'asfalto è liscio. Stessa curva, due linee da confrontare */
      {tipo:'conche', lista:[[1238.7,5.2,4.8,0.12],[1253.2,5.2,4.8,0.16],[1267.8,5.2,4.8,0.14],[1282.4,5.2,4.8,0.18],[1296.9,5.2,4.8,0.14]]},
    ],
    terra:[1314,1508],                                           // 194 m; finisce a metà della destra: si torna sull'asfalto con l'auto ancora in appoggio, il punto più delicato
    cordoli:[[690,985]],                                         // il curvone (raggio 125): il gioco i cordoli li mette da solo solo sotto i 90 m. Senza, chi stringe mette due ruote sull'erba e perde 45 km/h (Guido Stig, 23 dicembre)
    settori:[1025,1531], nomeSettore:'Buche e terra',            // 1: salto e curvone; 2: tutto lo sconnesso; 3: doppia S, frenata e tornante
    cartelli:[[160,'SALTO 1,1 M'],[610,'CURVONE'],[1007,'BUCHE'],[1150,'AVVALLAMENTI'],[1215,'CONCHE FUORI'],[1262,'TERRA'],[1519,'DOPPIA S'],[1783,'TORNANTE'],
      [1814,'200'],[1864,'150'],[1914,'100'],[1964,'50']],            // metri al tornante, sui due lati: solo a sinistra finivano sotto il contagiri
    /* niente cartelli automatici: il gioco li mette prima di OGNI curva sotto i 50 m di raggio, e qui 200, 150, 100 e 50 cadevano nella curva delle conche e in mezzo alla terra,
       dove non c'è una staccata. Contano solo al tornante, e lì sono scritti a mano */
    frenate:[],
    /* TELECAMERE DEL REPLAY. La barriera è a 25,6 m dal centro */
    telecamere:[
      {da:2225, tipo:'fissa', s:60, lat:-14, h:5},             // il traguardo e la dritta in salita, da dietro col tele
      {da:185,  tipo:'fissa', s:362, lat:-17, h:3.2},          // il salto di fianco, bassa ma non rasoterra (a 1,2 m il prato in salita copriva l'auto in arrivo): si vede la luce sotto le ruote. Dal 185, dopo il cartello SALTO
      {da:415,  tipo:'alto', h:22, dist:30},                   // la picchiata, dall'elicottero
      {da:659,  tipo:'carrello', lat:30, h:8},                 // il curvone dall'esterno
      {da:1023, tipo:'fissa', s:1119, lat:-15, h:2.5},         // le buche, bassa e dal lato liscio: lavorano le ruote di sinistra
      {da:1216, tipo:'fissa', s:1268, lat:28, h:8},            // la curva con le conche, dall'esterno
      {da:1296, tipo:'carrello', lat:-14, h:8},                // la terra
      {da:1501, tipo:'alto', h:26, dist:26},                   // la doppia S: elicottero
      {da:1791, tipo:'fissa', s:2044, lat:27, h:9},            // la frenata e il tornante: sul prolungamento della dritta, così i cartelli non coprono l'auto
      {da:2072, tipo:'carrello', lat:18, h:6},                 // il rilancio
    ],
    bordo:111,                                                   // la dritta corre lungo il bordo nord e la vista 3D guarda a nord: con i 15 m di sempre si vedrebbe il cielo
    prato:30, raccordo:true,
    alberi:700, ppm:7, maglia:1.1,
  },
  /* PISTA DI PROVA della larghezza variabile (voce 57) e degli ostacoli da un lato solo (voce 58), 24 dicembre 2026. Un ovale con una S, tutto in piano: serve a sentire le due cose, non è una pista disegnata.
     La strada passa da 34 a 10 m. Da un lato solo: gobba al via (a sinistra), conca dopo la S (a sinistra), cunette sull'ultima dritta (a destra), dosso in mezzo prima della prima curva */
  imbuto:{
    nome:'Largo e stretto', nota:'Pista di prova, 1,6 km, in piano. La strada si allarga fino a 34 m e si stringe fino a 10. Gobba, conca, cunette e dosso occupano solo una parte: scegli tu se passarci sopra o di fianco.',
    larga:34, larghezze:[[0,22],[130,24],[240,34],[420,30],[540,12],[690,12],[800,20],[900,22],[960,30],[1080,28],[1200,10],[1290,10],[1400,30],[1500,30],[1565,22]],
    tratti:[[300,0,0,0],[188.5,60,0,0],[220,0,0,0],[41.9,80,0,0],[83.8,-80,0,0],[41.9,80,0,0],[220,0,0,0],[188.5,60,0,0],[300,0,0,0]],
    salti:[{forma:'gobba', s:60, da:2.5, a:8.5, h:.8, su:14, giu:20, sfuma:2, scelta:.75}],
    rilievi:[
      {tipo:'dosso', s:165, su:9, giu:14, h:.35, da:-3, a:3, scelta:.7},
      {tipo:'avvallamento', s:1000, lungo:16, p:.30, da:1, a:12, scelta:.7},
      {tipo:'cunette', s:1420, fine:1476, passo:8, h:.06, da:-12, a:-1, scelta:.6},
    ],
    cartelli:[[20,'GOBBA'],[135,'DOSSO'],[470,'STRINGE'],[960,'CONCA'],[1130,'STRINGE'],[1385,'CUNETTE']],
    alberi:350, ppm:8, maglia:1.1,
  },
};
