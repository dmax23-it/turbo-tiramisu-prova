import { ASSETTI_SERIE, STILE_SERIE } from './assetti_serie.js';
/* =====================================================================
   PARAMETRI REGOLABILI
   Unità SI: metri, chili, newton, secondi, radianti.
   ===================================================================== */
export let P = {
  muF:1.21, muR:1.21, loadSens:0.15,   // Sensibilità al carico 0,15: è lei che dà un effetto alle barre antirollio (a 0,06 quasi nessuno)
  tGrip:1.25, tPeak:7, tSlide:0.93, tDrop:25, combX:10,   // gomma: grip mescola, picco (°), aderenza in strisciamento, distacco (°)
  springF:30000, springR:30000,     // rigidezza molla alla ruota, N/m
  arbF:35000, arbR:10000,           // barra antirollio, N·m/rad. Più rigida davanti: in curva il peso si sposta soprattutto sulla gomma anteriore esterna, il muso cede un po' prima del retro e l'auto si riprende anche senza aiuti
  dampF:3000, dampR:3000,           // ammortizzatore alla ruota, N·s/m
  ammEF:2, ammER:2,                 // davanti e dietro: quante volte l'ammortizzatore frena di più quando la ruota torna giù (estensione) rispetto a quando sale
  convF:0, convR:0,                 // convergenza, gradi per ruota: + = punte verso l'interno (chiusa), − = aperte
  ack:0.6,                          // Ackermann: 0 = le ruote davanti sterzano uguale, 1 = ognuna segue esattamente il suo cerchio
  camF:-1.5, camR:-1.5,             // camber da ferma, gradi: − = la ruota pende in dentro in alto
  recF:0.7, recR:0.7, camS:1,       // quanto camber recupera la sospensione comprimendosi (1 = la ruota resta dritta quando l'auto rolla); quanto lo sente la gomma
  mass:1100, wf:0.55, cgH:0.50,     // massa, quota di peso davanti, altezza baricentro
  alaF:0, alaR:0, aeroE:4,           // ali: quanto l'aria schiaccia a terra ogni assale (N per ogni (m/s)²; 0 = niente ali) e quanti chili di carico danno per ogni chilo di freno
  hKerb:0.015,                      // altezza dei cordoli, m. 15 mm: la ruota sul cordolo resta scarica quanto nel motore piano (12 % del tempo, misurato); con 30 mm il 19 %
  muroT:0.18,                       // durata dell'urto con la barriera, s
  ribaltaT:3,                       // secondi su un fianco o sul tetto, quasi ferma, prima che il gioco la rimetta sulle ruote
  /* corsa in estensione, m: quanto la ruota può scendere dalla posizione da ferma prima di restare appesa, davanti e dietro.
     0 = automatica, il punto dove la molla si scarica del tutto. Le auto speciali hanno la loro (Pininfecoladipatate, 18 dicembre 2026, approvata da Lorenzo il 19):
     tanta su Due Cavilli e Merenders, poca su Catorcham e Orecchietta */
  estF:0, estR:0,
                                    // 0 = automatica: finché la molla si scarica del tutto (carico da fermo ÷ rigidezza), cioè ~10 cm sulla Classica e ~25 cm sulla Due Cavilli dalle molle morbide
  ghMu:0.12,                       // ghiaccio: presa rispetto all'asfalto con una gomma stradale. La mescola non conta: una slick da corsa sul ghiaccio non tiene più di una gomma normale
  lamAs:4,                         // quanto la carrozzeria assorbe i colpi quando l'auto è inclinata oltre 45° o sta rotolando, e quanto poco restituisce dopo una botta oltre i 3 m/s anche da dritta: 1 = rimbalza come prima del 23 dicembre 2026
  lamMu:0.45,                       // attrito della lamiera che striscia sull'asfalto: acciaio su asfalto 0,4-0,5; frena l'auto sul fianco o sul tetto
  muroH:0.9,                        // altezza della barriera di gomme, m: sopra non spinge. 4 gomme impilate ≈ 90 cm
  muroMu:0.35,                      // attrito della carrozzeria che striscia sulla barriera
  bucaS:1,                         // buche a scalino (solo piste con bucheVere): 1 = la ruota cade dal bordo e picchia sullo scalino d'uscita, 0 = la conca morbida di prima
  ruoteV:1, mRuota:35, kPneu:220000, bsIst:0.5,   // ruota vera: acceso o spento, massa di una ruota completa (cerchio, gomma, freno, mezza sospensione) in kg, rigidezza verticale della gomma in N/m
  aria:0.42, rotP:1,                // cosa frena l'auto anche a gas aperto: aria (N per ogni (m/s)², cioè mezza densità dell'aria × Cx × superficie frontale) e rotolamento (% del peso a 100 km/h, gomma stradale da 60 cm)
  /* motore: coppia massima (N·m), a quanti giri, quota che resta ai bassi e al regime massimo, freno motore (quota della coppia massima) */
  /* curva disegnata a mano (voce 19): cDis 1 = vale il disegno, cd0…cd8 = altezza dei nove punti rispetto a cMax, a distanza uguale da fermo al regime massimo. Il loro «cursore» è il grafico */
  izz:1,      /* quanto l'auto resiste a ruotare rispetto a una con le masse sparse in modo normale (voce 25) */
  cDis:0, cd0:0.6, cd1:0.7, cd2:0.8, cd3:0.9, cd4:0.97, cd5:1, cd6:0.97, cd7:0.9, cd8:0.8,
  cMax:181, cGiri:4500, cBassi:0.70, cAlti:0.80, rpmMax:7200, fMot:0.15,   /* freno motore 15%: a 0,25 bastava togliere il gas in curva per far partire il retro, perché frena solo le ruote dietro */
  /* cambio: numero di marce, rapporti, rapporto finale, raggio della ruota (m), rendimento, tempo di cambiata (s), giri in partenza */
  nM:6, r1:4.47, r2:2.68, r3:1.92, r4:1.45, r5:1.14, r6:0.87, r7:0.72, r8:0.62, rFin:4.10, rRuota:0.30, rend:0.90, cambT:0.35, frizG:3000,
  /* TURBO (23 dicembre 2026, voce 75; i conti sono in motore.js). turbo 0 = spento, il motore di sempre. tuQ = quanta della coppia massima viene dal turbo; tuGiri e tuPien = da che giri
     i gas di scarico cominciano a spingere la girante e da che giri la spingono in pieno; tuT = secondi per caricarsi da vuoto; tuB = quanto arriva di colpo (0 = progressivo);
     tuGiu = secondi per scaricarsi a gas chiuso; tuFis = volume del fischio, tuHz = la sua nota a turbo carico (Hz), tuSpo = quanto è sporco (0 = nota pulita, 1 = quasi solo aria);
     tuAr, tuPa, tuMe, tuNo = quanto c'è di aria, pale che grattano, frrr meccanico e nota nella voce del turbo;
     tuSof, tuNota = volume e tono del soffio al rilascio; tuDur = quanto dura (s), tuSfa = quanto sfarfalla (l'aria che va e viene nella ventola), tuSfaHz = quante volte al secondo;
     tuPic = LA BOTTA: spinta del turbo oltre quella piena, per un attimo, quando la pressione arriva di colpo (la valvola che la limita si apre in ritardo) */
  turbo:0, tuQ:0.40, tuGiri:1800, tuPien:3000, tuT:0.8, tuB:0.5, tuGiu:1.5, tuFis:0.65, tuHz:2200, tuSpo:0.95, tuAr:0.35, tuPa:0.1, tuMe:0.55, tuNo:0.15, tuInt:0.15, tuTon:1.3, tuPie:0.65, tuSof:1.4, tuNota:1.15, tuDur:0.2, tuSfa:1, tuSfaHz:28, tuPic:0, tu2:0, tu2C:0.2,
  gVol:1, gNota:1, gDa:0, gRon:0,        /* voce della gomma montata (SUONO_GOMME): forza e nota dello stridio, quanto parte dopo, ronzio dei tasselli. 1, 1, 0 e 0 = lo stridio di sempre */
  scQ:0.7, scF:0.5, scSec:0, scRit:0, scCor:0.55, scRaf:2, scOgni:0.35,      /* scoppi in rilascio, carattere dell'auto (voce 76): i botti scelti da Lorenzo, qui ogni tanto (Classica, Corta e Lunga). Quelli di una volta: 1, 1, 0,5, 0, 0, 5, 1 */
 
  fMotT:2, cil:2, corsa:82, strap:0, fuori:0.6, fuoriF:4, fuoriS:0.7, frizT:1.2, parte:1, stacT:0.1, vuotoA:3,   // prove del 25 dicembre 2026: curva del freno motore (0 = quella di sempre; 2 = formula B, di serie dal 27 dicembre 2026, scelta da Lorenzo sulla Bisciola: «va tenuto assolutamente»), cilindrata in litri e corsa in mm (servono solo alle formule), strappo in scalata (0 = spento) e tenuta della frizione. 27 dicembre 2026: fuori = quanto oltre il regime massimo può finire una scalata (prima 0,03 fisso), fuoriF = quanto frena il motore lassù
  jMot:0.12, jRuo:0.9, diffL:0.30, diffRil:-0.05,   /* quanto motore e ruote resistono a cambiare giri (kg·m²), bloccaggio del differenziale */
  bias:0.74, brkP:1.5, lockG:0.75, lockT:0.07, absL:0.85, absR:0, absPul:12, absHz:8, handG:0.85, spinG:0.85, drive:'rwd', awdF:0.40,   /* freni: quota davanti, potenza in g, grip a ruota bloccata; trazione: quota di coppia davanti se integrale */
   abs:1, surface:1.0, car:'classica', wb:2.5, tr:1.5, clrF:0.25, clrR:0.25,
  travF:0.25, travR:0.25,            // corsa in compressione, m: da auto ferma fino al contatto metallo contro metallo
  bsLF:0.07, bsLR:0.07,              // lunghezza del tampone, m: occupa l'ultima parte della corsa
  bsKF:90000, bsKR:90000,            // rigidezza del tampone al primo contatto, N/m (poi indurisce: vedi tampone())
  esc:0, tc:0.6, tcCurva:1, camMan:0, tcSlip:0.30, tcMin:20, steerRate:2.2,      // aiuti alla guida: livello ESC e TC (0 = spenti), rapidità sterzo in rad/s
  csAssist:0.6,                      // controsterzo assistito
  steerFade:30, wtScale:1, spinGuard:1, spinAngle:32,   // stile di guida: sterzo in velocità, peso dei trasferimenti, rete anti-testacoda
  sterzoLim:0, frenoSb:0, sbVel:100,   // spenti di serie, si provano dal selettore dei modelli di guida: sterzo a fondo = il massimo che le gomme davanti reggono; freno alla sbandata, graduale dal picco della gomma in su; sbVel = quanti gradi al secondo può cambiare il traverso (100 = libero)
  gomma:'stradale', tWet:1, tRot:1,  // tipo di gomma montato (GOMME, più sotto), quanto tiene sul bagnato e quanto rotola peggio rispetto a una stradale
  teMu:0.72, tePk:2, teSl:0.98         // terra battuta: grip rispetto all'asfalto, quanto si sposta il picco, aderenza in strisciamento
};
/* STILE DI GUIDA DI SERIE: i 14 cursori che scrive un modello di guida (gli stessi di BASE_GUIDA, più sotto), uguali per tutte le auto.
   Se Lorenzo ne ha salvato uno col pulsante «Salva come stile di guida di serie» (assetti_serie.js), il gioco parte da quello invece che da BASE_GUIDA */
export const CHIAVI_GUIDA=['muF','muR','tSlide','tDrop','combX','steerFade','wtScale','sterzoLim','frenoSb','sbVel','esc','csAssist','spinGuard','spinAngle'];
if(STILE_SERIE&&STILE_SERIE.valori) for(const k of CHIAVI_GUIDA) if(Number.isFinite(STILE_SERIE.valori[k])) P[k]=STILE_SERIE.valori[k];
export const DEF = {...P};
/* RESISTENZE, in newton: quanto rotolamento e aria spingono indietro. Il rotolamento cambia poco con la velocità, l'aria cresce col suo quadrato: a 200 all'ora frena quattro volte che a 100.
   È quella che decide la velocità massima: si smette di accelerare quando il motore spinge quanto l'aria trattiene. La usano la fisica (step) e il grafico del cambio.
   v = velocità lungo l'asse che interessa, sp = velocità totale, scia = quota d'aria che resta stando in scia, terra = le ruote toccano.
   Le ali si pagano: il carico che danno, diviso per la loro efficienza, si aggiunge a quello che frena */
/* ROTOLAMENTO, in newton. La gomma si schiaccia dove tocca e si riapre, e la gomma non restituisce tutta l'energia: il resto diventa calore. Per questo conta il PESO, e quasi niente la velocità,
   finché verso i 120 all'ora la gomma non fa più in tempo a tornare tonda. Quattro pezzi, moltiplicati:
   - rotP: % del peso a 100 km/h. Le gomme vere stanno tra 0,7 e 1,4, in media 1;
   - velocità: 0,87 + 0,13·(v/100 km/h)², adattata alla curva di Chalmers 2014 (0,93 a 60, 1,05 a 120, 1,32 a 180). Oltre i 180 è un prolungamento, non un dato;
   - diametro: ruota grande = si piega meno. Da 60 a 65 cm −5 % (misura Michelin, citata lì), cioè esponente 0,64;
   - tRot: il tipo di gomma. La larghezza non c'è: a parità di peso e pressione conta quasi niente. Sotto 0,2 m/s la forza sfuma a zero, se no da ferma spingerebbe avanti e indietro (con 1 m/s l'auto lasciata andare in piano non si fermava mai del tutto: Guido, 25 dicembre 2026) */
export const rotolamento=v=>{ const k=v*3.6/100; return P.rotP/100*P.tRot*P.mass*g*(0.87+0.13*k*k)*(0.30/P.rRuota)**0.64*Math.max(-1,Math.min(1,v*5)); };
export const resistenza=(v,sp=v,scia=1,terra=true)=>(terra?rotolamento(v):0)+(P.aria+(P.alaF+P.alaR)/P.aeroE)*scia*v*sp;
/* CARICO AERODINAMICO, in newton, su un assale (s = F o R). Un'ala è l'ala di un aereo messa a testa in giù: invece di sollevare, schiaccia. Cresce col quadrato della velocità:
   a 50 all'ora quasi non si sente, a 200 è sedici volte tanto. Serve perché dà grip SENZA dare massa da frenare e da far girare.
   v = velocità nel verso del muso: di traverso o in retromarcia l'ala non lavora. scia = quota d'aria che resta dietro a un'altra auto: chi è in scia frena meno ma ha anche meno carico */
export const carico=(s,v,scia=1)=>v>0?P['ala'+s]*scia*v*v:0;
export const montaP=p=>{ P=p; };      // in gara ogni auto ha i suoi parametri: la fisica legge quelli dell'auto montata (vedi conAuto in fisica.js)

/* TAMPONE di fine corsa: un cilindretto di gomma espansa infilato sullo stelo dell'ammortizzatore. x = quanto è schiacciato (m).
   Restituisce la forza in newton di UNA ruota. Tre fasi:
   1. appena toccato lavora con la sua rigidezza K
   2. più si schiaccia più indurisce: a schiacciamento completo (x = lunghezza) la forza è 2,4 volte K·x
   3. finita la gomma resta il metallo: 1500 N/mm, praticamente un muro */
export const METALLO=1.5e6;
/* AMMORTIZZATORE A DUE VIE. v = velocità con cui la sospensione si schiaccia (+) o si riapre (−). Quelli veri frenano di più quando si riaprono (estensione),
   di solito da 1,5 a 3 volte: la buca entra morbida, ma la scocca non viene rilanciata e non rimbalza. est = P.ammEF o P.ammER; 1 è il vecchio ammortizzatore uguale nei due versi.
   Separati perché fanno cose diverse: dietro decide quanto in fretta si alza la coda in frenata, davanti quanto in fretta si alza il muso quando dai gas */
export const smorza=(c,v,est)=>c*v*(v<0?est:1);
export function tampone(x,L,K){ if(x<=0) return 0;
  return K*x*(1+1.4*Math.min(x,L)/L)+(x>L?METALLO*(x-L):0); }
export const inizioTampone=s=>Math.max(0,P['trav'+s]-P['bsL'+s]);          // compressione a cui la ruota incontra il tampone (s = F o R)
/* cosa succede prima comprimendo la sospensione: il tampone o la pancia dell'auto sull'asfalto? */
const primo=s=>{ const t=inizioTampone(s); return t<P['clr'+s]?'tampone dopo '+Math.round(t*1000)+' mm':'prima tocca la pancia'; };

const virg=(v,n)=>v.toFixed(n).replace('.',','), mila=v=>String(v).replace(/(\d)(\d{3})$/,'$1.$2');
/* Il cursore dice l'altezza dell'auto di serie. Se massa, peso davanti o molle sono cambiati, le molle cedono
   (vedi cedimento) e l'auto sta più bassa: lo scriviamo accanto, così niente cambia di nascosto. */
const altezzaVera=i=>v=>{ const c=cedimento()[i], h=altBar();
  return Math.round(v*100)+' cm'+(Math.abs(c)<0.001?'':' · carica '+virg((v-c)*100,1))+(Math.abs(h-P.cgH)<0.0005?'':' · baricentro a '+virg(h*100,1)); };
/* NUMERI DA INGEGNERE accanto ai cursori delle sospensioni (ricerca del 18 dicembre 2026, OptimumG «Springs & Dampers»). Solo testo: la fisica non li legge.
   Hz: quante volte al secondo la scocca oscillerebbe su quella molla senza ammortizzatori (stradale 1-1,5 Hz, berlina da corsa 1,5-2, prototipo 3 e oltre).
   ζ (zeta): quanto l'ammortizzatore frena quell'oscillazione: 0 = rimbalza all'infinito, 1 = torna ferma senza rimbalzare, da corsa 0,5-0,7 in compressione.
   °/g: gradi di rollio per ogni g di curva. % della barra anteriore: quota della rigidezza a rollio sull'asse anteriore (il «Magic Number»): più è sopra il peso
   davanti, più l'auto sottosterza. Conti come in fisica.js: rollio = molle·carreggiata²/2 + barra, massa sospesa = massa dell'angolo meno la ruota */
const sospeso=ant=>Math.max(50,P.mass*(ant?P.wf:1-P.wf)/2-(P.ruoteV?P.mRuota:0)), hz=(k,ant)=>virg(Math.sqrt(k/sospeso(ant))/2/Math.PI,1)+' Hz';
const zeta=(c,ant)=>virg(c/(2*Math.sqrt((ant?P.springF:P.springR)*sospeso(ant))),2), rigRollio=()=>[P.springF*P.tr*P.tr/2+P.arbF,P.springR*P.tr*P.tr/2+P.arbR];
const rollioG=()=>{ const [f,r]=rigRollio(); return virg(P.mass*9.81*altBar()/(f+r)*180/Math.PI,1)+'°/g di rollio'; };
const quotaDavanti=()=>{ const [f,r]=rigRollio(); return Math.round(f/(f+r)*100)+' % (peso '+Math.round(P.wf*100)+' %)'; };
const gradi=(v,n)=>(v>0?'+':v<0?'−':'')+virg(Math.abs(v),n)+'°', verso=v=>gradi(v,2)+(v>0.001?' · chiusa':v<-0.001?' · aperta':' · dritte');
const ala=v=>v?virg(v,2)+' · a 100 km/h '+Math.round(v*(100/3.6)**2/9.81)+' kg, a 200 '+Math.round(v*(200/3.6)**2/9.81)+' kg':'nessuno';
/* LIMITI LARGHI APPOSTA (Lorenzo, 23 dicembre 2026: «limiti un po' più ampi, anche se assurdi… almeno abbiamo la libertà»). Ai bordi le auto non hanno senso, ma il gioco deve reggere:
   lo controlla tests/cursori_estremi.py, che porta ogni cursore al minimo e al massimo. Restano stretti solo quelli che sono percentuali vere (0-100 %) o interruttori */
const estensione=v=>v===1?'come in compressione':'×'+v.toFixed(2).replace('.',',')+' quando la ruota torna giù';
export const SL = [ // definizione dei cursori: [chiave, etichetta, min, max, passo, formato, gruppo]
  ['muF','Grip anteriore',0.1,3,0.01,v=>v.toFixed(2),0],
  ['muR','Grip posteriore',0.1,3,0.01,v=>v.toFixed(2),0],
  ['loadSens','Sensibilità al carico',0,0.6,0.01,v=>v.toFixed(2),0],
  ['tGrip','Grip della mescola',0.2,3,0.01,v=>'× '+v.toFixed(2),0],
  ['tPeak','Picco a',1.5,25,0.5,v=>v.toFixed(1)+'° di deriva',0],
  ['tSlide','Aderenza in strisciamento',0.1,1,0.01,v=>Math.round(v*100)+' % del picco',0],
  ['tDrop','Distacco dopo il picco',0.5,60,0.5,v=>(v<5?'di colpo · ':v>15?'progressivo · ':'')+v.toFixed(1)+'°',0],
  ['combX','Spinta persa con la deriva',0,40,0.5,v=>v<=0?'spenta (com\'era)':v.toFixed(1)+' · al picco spinge il '+Math.round(100*Math.cos(Math.atan(v*P.tPeak*D2R)))+' %',0],
  ['spinG','Aderenza quando pattina in accelerazione',0.1,1,0.01,v=>Math.round(v*100)+' % del massimo',0],
  ['ghMu','Ghiaccio: grip rispetto all\'asfalto',0.03,0.5,0.01,v=>Math.round(v*100)+' %'+(v<0.08?': ghiaccio bagnato':v<=0.2?': ghiaccio vero':': finto, tiene'),7],
  ['gVol','Stridio di questa gomma: volume',0,2,0.05,v=>v?Math.round(v*100)+' %':'muta',0],
  ['gNota','Stridio di questa gomma: nota',0.5,1.5,0.01,v=>'× '+v.toFixed(2)+(v<0.95?' · più grave':v>1.05?' · più acuta':''),0],
  ['gDa','Stridio di questa gomma: parte dopo',-0.2,0.4,0.01,v=>v>0?'+'+Math.round(v*100)+' % di strisciamento':v<0?Math.round(v*100)+' % (prima)':'come la stradale',0],
  ['gRon','Ronzio dei tasselli',0,2,0.05,v=>v?Math.round(v*100)+' %':'nessuno',0],
  ['tRot','Rotolamento di questa gomma',0.5,3,0.05,v=>'× '+virg(v,2)+(v>1.05?': i tasselli si piegano e mangiano cavalli':''),7],
  ['tWet','Bagnato: grip di questa gomma',0.3,1.3,0.01,v=>'× '+v.toFixed(2)+(v<0.9?': galleggia':''),7],
  ['teMu','Terra: grip rispetto all\'asfalto',0.05,1.5,0.01,v=>Math.round(v*100)+' %',7],
  ['tePk','Terra: picco spostato',0.5,5,0.1,v=>'× '+v.toFixed(1)+' di deriva',7],
  ['teSl','Terra: aderenza in strisciamento',0.1,1,0.01,v=>Math.round(v*100)+' % del picco',7],
  ['springF','Molle anteriori',1000,300000,1000,v=>(v/1000)+' kN/m · '+hz(v,true),1],
  ['springR','Molle posteriori',1000,300000,1000,v=>(v/1000)+' kN/m · '+hz(v,false),1],
  ['arbF','Barra antirollio ant.',0,250000,1000,v=>(v/1000)+' kN·m/rad · '+quotaDavanti(),1],
  ['arbR','Barra antirollio post.',0,250000,1000,v=>(v/1000)+' kN·m/rad · '+rollioG(),1],
  ['dampF','Ammortizzatori ant.',0,25000,100,v=>v+' N·s/m · ζ '+zeta(v,true),1],
  ['dampR','Ammortizzatori post.',0,25000,100,v=>v+' N·s/m · ζ '+zeta(v,false),1],
  ['ammEF','Ammortizzatori in estensione ant.',0.3,6,0.05,estensione,1],
  ['ammER','Ammortizzatori in estensione post.',0.3,6,0.05,estensione,1],
  ['convF','Convergenza ant.',-10,10,0.05,verso,11],
  ['convR','Convergenza post.',-10,10,0.05,verso,11],
  ['ack','Ackermann (sterzo interna-esterna)',-2,3,0.05,v=>v===0?'ruote parallele':(v<0?'contrario · ':'')+Math.round(v*100).toString().replace('-','−')+' %',11],
  ['camF','Camber ant.',-15,10,0.1,v=>gradi(v,1),11],
  ['camR','Camber post.',-15,10,0.1,v=>gradi(v,1),11],
  ['recF','Recupero di camber ant.',0,1.5,0.05,v=>Math.round(v*100)+' % del rollio',11],
  ['recR','Recupero di camber post.',0,1.5,0.05,v=>Math.round(v*100)+' % del rollio',11],
  ['camS','Quanto la gomma sente il camber',0,5,0.05,v=>v?Math.round(v*100)+' %':'per niente',11],
  ['ruoteV','Ruote con peso proprio',0,1,1,v=>v?'sì: le buche tolgono presa':'no: com\'era prima',13],
  ['mRuota','Massa di ogni ruota',5,250,1,v=>v+' kg',13],
  ['kPneu','Rigidezza verticale della gomma',30000,1000000,5000,v=>Math.round(v/1000)+' N/mm',13],
  ['bucaS','Buche: scalino del bordo',0,1,0.05,v=>v?Math.round(v*100)+' %: la ruota cade e picchia in uscita':'0: conca morbida, come prima',13],
  ['bsIst','Botta persa a fine corsa',0,0.9,0.05,v=>Math.round(v*100)+' %',13],
  ['clrF','Altezza da terra ant.',0.02,1,0.01,altezzaVera(0),1],
  ['clrR','Altezza da terra post.',0.02,1,0.01,altezzaVera(1),1],
  ['hKerb','Altezza dei cordoli',0,0.3,0.005,v=>Math.round(v*1000)+' mm: 0 = piatti, senza colpi',8],
  ['muroT','Urto con la barriera',0.02,1,0.01,v=>Math.round(v*1000)+' ms: più lungo = barriera più morbida',8],
  ['ribaltaT','Rimessa in piedi dopo',0.5,60,0.5,v=>v.toFixed(1).replace('.',',')+' s su un fianco o sul tetto, quasi ferma',8],
  ['lamAs','Lamiera che assorbe i colpi',1,6,0.5,v=>v===1?'1: rimbalza, come prima':v.toFixed(1).replace('.',',')+' volte: ribaltandosi o picchiando di muso l\'auto si smorza'+(v>=5?' molto':''),8],
  ['lamMu','Attrito della lamiera',0,2,0.05,v=>v.toFixed(2).replace('.',',')+': auto sul fianco o sul tetto, quanto frena strisciando',8],
  ['muroH','Altezza della barriera',0.1,5,0.05,v=>Math.round(v*100)+' cm: sopra, la carrozzeria non la tocca (più bassa = ribalta di più)',8],
  ['muroMu','Attrito sulla barriera',0,2,0.05,v=>v.toFixed(2).replace('.',',')+': quanto frena e fa girare l\'auto che striscia sulla barriera',8],
  ['estF','Corsa in estensione ant.',0,1,0.005,v=>v>0?Math.round(v*1000)+' mm: oltre, la ruota resta appesa e si stacca':'automatica: finché la molla si scarica (~'+Math.round(P.mass*9.81*P.wf/2/P.springF*1000)+' mm)',8],
  ['estR','Corsa in estensione post.',0,1,0.005,v=>v>0?Math.round(v*1000)+' mm: oltre, la ruota resta appesa e si stacca':'automatica: finché la molla si scarica (~'+Math.round(P.mass*9.81*(1-P.wf)/2/P.springR*1000)+' mm)',8],
  ['travF','Corsa ant.',0.01,1,0.005,v=>Math.round(v*1000)+' mm · '+primo('F'),8],
  ['travR','Corsa post.',0.01,1,0.005,v=>Math.round(v*1000)+' mm · '+primo('R'),8],
  ['bsLF','Lunghezza tampone ant.',0.005,0.3,0.005,v=>Math.round(v*1000)+' mm',8],
  ['bsLR','Lunghezza tampone post.',0.005,0.3,0.005,v=>Math.round(v*1000)+' mm',8],
  ['bsKF','Rigidezza tampone ant.',5000,1500000,5000,v=>Math.round(v/1000)+' N/mm',8],
  ['bsKR','Rigidezza tampone post.',5000,1500000,5000,v=>Math.round(v/1000)+' N/mm',8],
  ['wb','Passo (tra gli assi)',1.2,6,0.05,v=>v.toFixed(2)+' m',6],
  ['tr','Carreggiata (tra le ruote)',0.8,3,0.01,v=>v.toFixed(2)+' m',6],
  ['mass','Massa',200,4500,10,v=>v+' kg',6],
  ['wf','Peso sull\'anteriore',0.15,0.85,0.01,v=>Math.round(v*100)+' %',6],
  ['izz','Resistenza a ruotare',0.5,1.6,0.01,v=>Math.round(v*100)+' %'+(v<0.88?': masse raccolte al centro':v>1.08?': masse alle estremità':''),6],
  ['cgH','Altezza baricentro',0.05,2.5,0.01,v=>{ const d=altBar()-P.cgH; return v.toFixed(2)+' m'+(Math.abs(d)<0.0005?'':' · con quest\'altezza da terra '+virg(v+d,2)); },6],
  ['aria','Resistenza dell\'aria',0,4,0.01,v=>virg(v,2)+' · a 100 km/h frena con '+Math.round(v*(100/3.6)**2/9.81)+' kg',6],
  ['rotP','Rotolamento',0,10,0.05,v=>virg(v,2)+' % del peso · '+virg(rotolamento(100/3.6)*(100/3.6)/735.5,1)+' CV a 100 km/h',6],
  ['alaF','Carico ala anteriore',0,8,0.02,v=>ala(v),12],
  ['alaR','Carico ala posteriore',0,8,0.02,v=>ala(v),12],
  ['aeroE','Efficienza delle ali',0.5,20,0.1,v=>virg(v,1)+' kg di carico per ogni kg di freno',12],
  ['awdF','Ripartizione coppia',0,1,0.05,v=>Math.round(v*100)+' % davanti · '+Math.round((1-v)*100)+' % dietro',6],
  ['cMax','Coppia massima',10,5000,1,v=>Math.round(v)+' N·m',9],
  ['cGiri','Coppia massima: a quanti giri',1200,15000,100,v=>mila(v)+' giri',9],
  ['cBassi','Coppia a 1.000 giri',0.05,1,0.01,v=>Math.round(v*100)+' % del massimo',9],
  ['cAlti','Coppia al regime massimo',0.05,1,0.01,v=>Math.round(v*100)+' % del massimo',9],
  ['rpmMax','Regime massimo',2000,20000,100,v=>mila(v)+' giri',9],
  ['fMot','Freno motore',0,1.5,0.01,v=>v?Math.round(v*100)+' % della coppia':'spento',9],
  ['fMotT','Curva del freno motore',0,2,1,v=>v===1?'formula A':v===2?'formula B':'normale',9],
  ['cil','Cilindrata',0.2,10,0.1,v=>virg(v,1)+' litri'+(P.fMotT?'':' · solo formule A e B'),9],
  ['corsa','Corsa dei pistoni',40,130,0.5,v=>virg(v,1)+' mm'+(P.fMotT===1?'':' · solo formula A'),9],
  ['jMot','Inerzia del motore (volano)',0.01,2,0.01,v=>v.toFixed(2).replace('.',',')+' kg·m²',9],
  ['scQ','Scoppi in rilascio: quanti',0,3,0.05,v=>v?Math.round(v*100)+' %':'nessuno',9],
  ['scF','Scoppi: forza',0,2.5,0.05,v=>v?Math.round(v*100)+' %':'muti',9],
  ['scOgni','Scoppi: ogni quanto capitano',0,1,0.05,v=>v>=1?'a ogni rilascio':v?Math.round(v*100)+' rilasci su 100':'mai',9],
  ['scSec','Scoppi: timbro',-1,1,0.05,v=>v<-0.6?'tuono lontano':v<-0.2?'cannonata':v<0.3?'brontolio morbido':v>0.7?'schiocco secco':'via di mezzo',9],
  ['scCor','Scoppi: corpo',0,1,0.05,v=>v?Math.round(v*100)+' %'+(v>0.8?' · botti pieni':''):'colpetti di prima',9],
  ['scRaf','Scoppi: colpi per raffica',1,12,1,v=>v+' circa · conta solo col corpo',9],
  ['scRit','Scoppi: attesa dopo aver chiuso il gas',0,0.6,0.01,v=>v?virg(v,2)+' s':'subito',9],
  ['turbo','Turbo',0,1,1,v=>v?'acceso':'spento: la coppia segue il gas all\'istante',14],
  ['tuQ','Coppia che viene dal turbo',0,0.8,0.01,v=>Math.round(v*100)+' % · da scarico restano '+Math.round(P.cMax*(1-v))+' N·m',14],
  ['tuT','Tempo di carica (ritardo)',0.05,4,0.05,v=>virg(v,2)+' s da vuoto a pieno',14],
  ['tuB','Quanto arriva di colpo',0,1,0.05,v=>(v<0.25?'progressivo · ':v>0.65?'calcio nella schiena · ':'')+Math.round(v*100)+' %',14],
  ['tuPic','Botta: spinta in più quando arriva',0,1,0.05,v=>v?'+'+Math.round(v*100)+' % della parte turbo, per circa un secondo':'niente',14],
  ['tuGiri','Comincia a soffiare a',800,8000,100,v=>mila(v)+' giri',14],
  ['tuPien','Soffia in pieno da',1000,10000,100,v=>mila(v)+' giri'+(v<=P.tuGiri?' · sotto l\'inizio: si accende di netto':''),14],
  ['tu2','Secondo turbo: entra a',0,9000,100,v=>v?mila(v)+' giri':'non c\'è: turbo unico',14],
  ['tu2C','Secondo turbo: calo mentre entra',0,0.6,0.01,v=>'−'+Math.round(v*100)+' % di pressione al passaggio',14],
  ['tuGiu','Tempo per scaricarsi senza gas',0.1,6,0.1,v=>virg(v,1)+' s',14],
  ['tuFis','Voce del turbo: volume',0,3,0.05,v=>v?Math.round(v*100)+' %':'muto',14],
  ['tuSof','Soffio al rilascio: volume',0,3,0.05,v=>v?Math.round(v*100)+' %':'muto',14],
  ['tuAr','Voce del turbo: aria che soffia',0,2,0.05,v=>v?Math.round(v*100)+' %':'niente',14],
  ['tuInt','Aria del turbo: quanto è intonata',0,1,0.05,v=>v<0.15?'doccia':v>0.8?'quasi un fischio · '+Math.round(v*100)+' %':Math.round(v*100)+' %',14],
  ['tuTon','Aria del turbo: grave o acuta',0.3,2,0.05,v=>'× '+virg(v,2)+(v<0.7?' · cupa':v>1.4?' · sibilante':''),14],
  ['tuPie','Aria del turbo: quanta ne resta a pressione piena',0,1,0.05,v=>v?Math.round(v*100)+' %':'solo mentre carica',14],
  ['tuPa','Voce del turbo: pale che grattano',0,2,0.05,v=>v?Math.round(v*100)+' %':'niente',14],
  ['tuMe','Voce del turbo: frrr meccanico',0,2,0.05,v=>v?Math.round(v*100)+' %':'niente',14],
  ['tuNo','Voce del turbo: nota',0,2,0.05,v=>v?Math.round(v*100)+' %'+(v>0.7?' · verso il trapano':''):'niente',14],
  ['tuHz','Nota del turbo: frequenza a turbo carico',400,6000,50,v=>mila(v)+' Hz'+(v<900?' · cupo':v>=4500?' · trapano da dentista':v>2200?' · acuto':''),14],
  ['tuSpo','Nota del turbo: sporcatura',0,1,0.05,v=>Math.round(v*100)+' %'+(v<0.15?' · nota pulita':v>0.85?' · tutta sfrangiata':''),14],
  ['tuNota','Soffio al rilascio: tono',0.5,1.6,0.05,v=>'× '+virg(v,2)+(v<0.85?' · turbo grosso':v>1.15?' · turbo piccolo':''),14],
  ['tuDur','Soffio al rilascio: durata',0.05,0.8,0.01,v=>virg(v,2)+' s',14],
  ['tuSfa','Soffio: sfarfallio (frfrfr)',0,1,0.05,v=>v?Math.round(v*100)+' %':'liscio',14],
  ['tuSfaHz','Soffio: velocità dello sfarfallio',8,50,1,v=>v+' colpi al secondo, poi rallenta',14],
  ['nM','Numero di marce',3,8,1,v=>v+' marce',10],
  ...[1,2,3,4,5,6,7,8].map(m=>['r'+m,m+'ª marcia',0.2,12,0.01,v=>virg(v,2)+' · '+Math.round(P.rpmMax*2*Math.PI/60*P.rRuota/(v*P.rFin)*3.6)+' km/h',10]),
  ['rFin','Rapporto finale',0.5,15,0.05,v=>virg(v,2)+(v>4.1?' · più corto':v<4.1?' · più lungo':''),10],
  ['rRuota','Raggio della ruota',0.15,0.9,0.005,v=>virg(v*100,1)+' cm',10],
  ['rend','Rendimento della trasmissione',0.3,1,0.01,v=>Math.round(v*100)+' %',10],
  ['camMan','Cambio',0,1,1,v=>v?'manuale: E su, Z giù · controller A su, X giù':'automatico',10],
  ['cambT','Tempo di cambiata',0,2,0.01,v=>v?Math.round(v*1000)+' millesimi':'istantaneo',10],
  ['strap','Rilascio della frizione in scalata',0,1,0.01,v=>v?Math.round(v*1000)+' millesimi · '+(v<=0.2?'secco, botta forte':v<0.5?'medio':'morbido, botta leggera')+(P.camMan?'':' · solo manuale'):'spento, nessuna botta',10],
  ['fuori','Scalata fuori giri: fin dove',0,1,0.01,v=>(v?'fino al '+Math.round(100+v*100)+' % dei giri massimi':'mai fuori giri')+(P.camMan?'':' · solo manuale'),10],
  ['fuoriF','Freno motore fuori giri',0,10,0.25,v=>(v?Math.round(v*100)+' % della coppia a +20 % di giri, il TC non lo ferma':'nessuno in più')+(P.camMan?'':' · solo manuale'),10],
  ['fuoriS','Urlo del motore fuori giri',0,1,0.05,v=>(v?Math.round(v*100)+' %':'solo più acuto')+(P.camMan?'':' · solo manuale'),10],
  ['frizT','Tenuta della frizione',0.5,2.5,0.05,v=>'× '+virg(v,2)+' la coppia'+(P.strap||P.parte?'':' · solo con strappo o partenza'),10],
  ['parte','Partenza: chi decide i giri',0,1,1,v=>v?'tu, col gas':'automatica',10],
  ['vuotoA','Motore a vuoto: quanto scende in fretta',1,10,0.5,v=>'× '+virg(v,1)+(P.parte?'':' · solo se decidi tu'),10],
  ['stacT','Partenza: la frizione attacca in',0.05,1.5,0.05,v=>virg(v,2)+' s'+(P.parte?'':' · solo se decidi tu'),10],
  ['frizG','Partenza: giri tenuti dalla frizione',500,12000,100,v=>mila(v)+' giri',10],
  ['diffL','Bloccaggio del differenziale',0,1,0.05,v=>v<=0?'aperto':v>=1?'bloccato':Math.round(v*100)+' %',10],
  ['diffRil','Differenziale in rilascio',-0.05,1,0.05,v=>v<0?'com\'era: al contrario':v<=0?'1 via: libero':v>=1?'2 vie: come in tiro':Math.round(v*100)+' % del tiro'+(Math.abs(v-0.5)<0.01?' (1,5 vie)':''),10],
  ['jRuo','Inerzia di ogni ruota',0.1,30,0.1,v=>v.toFixed(1).replace('.',',')+' kg·m²',10],
  ['brkP','Potenza frenante',0.1,8,0.05,v=>v.toFixed(2)+' g a pedale a fondo',3],
  ['bias','Frenata sull\'anteriore',0,1,0.01,v=>Math.round(v*100)+' %',3],
  ['lockG','Aderenza a ruota bloccata',0.1,1,0.01,v=>Math.round(v*100)+' % del massimo',3],
  ['lockT','Tempo per bloccarsi',0.01,1,0.01,v=>Math.round(v*1000)+' millesimi',3],
  ['absL','ABS classico: grip che usa in frenata',0.3,1,0.01,v=>Math.round(v*100)+' %',3],
  ['absR','ABS: da fisso a realistico',0,1,0.05,v=>v?(v>=1?'realistico: ':Math.round(v*100)+' % · ')+'molla e riprende':'fisso al limite',3],
  ['absPul','ABS realistico: impulsi al secondo',4,18,0.5,v=>virg(v,1)+(v<=10?' · vecchio, meccanico':v>=14?' · moderno':''),3],
  ['handG','Freno a mano: forza',0.1,2,0.01,v=>Math.round(v*100)+' % del grip dietro',3],
  ['esc','Stabilità (ESP)',0,1,0.05,v=>!v?'spento':Math.round(v*100)+' % · '+(v<ESC_PIENO?'interviene da '+Math.round(traversoESC(v))+'°':'interviene subito'),4],
  ['tc','Trazione (TC)',0,1,0.05,v=>!v?'spento':Math.round(v*100)+' % · '+(v>=TC_TUTTO?'non pattina mai':'a 80 km/h le ruote fino a '+Math.round(80+3.6*concessoTC(80/3.6,0))),4],
  ['tcCurva','TC: più prudente in curva',0,1,0.05,v=>!P.tc?'TC spento':v?Math.round(v*100)+' %'+(P.tc<1?' · ora vale '+Math.round(v*P.tc*100)+' %':''):'spenta',4],
  ['tcSlip','TC: quanto lascia pattinare',0.05,0.8,0.01,v=>!P.tc?'TC spento':P.tc>=TC_TUTTO?'niente, col TC al 100 %':'ora '+Math.round(v*scalaTC(P.tc)*100)+' % della velocità ('+Math.round(v*100)+' % col TC al 10 %)',4],
  ['tcMin','TC: minimo nelle partenze',2,60,1,v=>!P.tc?'TC spento':P.tc>=TC_TUTTO?'niente, col TC al 100 %':'ora '+Math.round(v*scalaTC(P.tc))+' km/h ('+v+' col TC al 10 %)',4],
  ['steerRate','Rapidità sterzo',0.2,12,0.1,v=>v.toFixed(1)+' rad/s',4],
  ['steerFade','Sterzo ad alta velocità',3,150,1,v=>Math.round(100/(1+27.8/v))+' % a 100 km/h',5],
  ['sterzoLim','Sterzo entro il limite delle gomme',0,1,0.05,v=>!v?'spento':v>=0.999?'100 % della corsa':Math.round(v*100)+' %',5],
  ['frenoSb','Freno alla sbandata',0,1,0.05,v=>!v?'spento (per il drift)':Math.round(v*100)+' % · da '+Math.round(P.tPeak)+'° di traverso',5],
  ['sbVel','Retro progressivo: velocità della sbandata',10,100,5,v=>v>=100?'libera':'frenata oltre '+v+'° al secondo',5],
  ['wtScale','Peso dei trasferimenti di carico',0,2,0.05,v=>Math.round(v*100)+' %'+(v>=0.999?' (fisica vera)':''),5],
  ['spinGuard','Rete anti-testacoda: forza',0,1,0.05,v=>v?Math.round(v*100)+' %':'spenta',5],
  ['spinAngle','Rete anti-testacoda: interviene da',5,120,1,v=>v+'° di traverso',5],
  ['csAssist','Controsterzo assistito',0,1,0.05,v=>v?Math.round(v*100)+' %':'spento',4],
  ['absHz','Spie ABS, ESP e TC: lampeggio',4,12,0.5,v=>v.toFixed(1).replace('.',',')+' al secondo',4],
];
/* CONTROLLO TRAZIONE: quanto possono pattinare le ruote motrici prima che la centralina tolga gas o freni la ruota (Lorenzo, 27 dicembre 2026). Uno solo: quello di prima, a km/h fissi, è stato tolto lo stesso giorno.
   Ragiona in percentuale della velocità, come le centraline vere, perché è così che lavora la gomma. Il riferimento è il 10 %: lì vale tcSlip (30 % = a 80 all'ora le ruote possono arrivare verso 100).
   Salendo cala con continuità fino a niente al 100 %. Scendendo sotto il 10 % si apre in fretta, così tra 5 % e spento non c'è un gradino.
   Da fermi la percentuale di zero è zero e l'auto non partirebbe: sotto vale il minimo in km/h (tcMin), che cala allo stesso modo.
   In curva ne concede meno, tanto più quanto più il livello è alto: al 10 % quasi niente (col gas si chiude la curva), al 100 % prima la tenuta di lato.
   lato = quanta della sua presa la gomma sta già spendendo di lato (0-1), pesata dal cursore «più prudente in curva» */
export const TC_TUTTO=0.98;
export const scalaTC=tc=>tc<=0||tc>=TC_TUTTO?0:((1-tc)/0.9)**1.5*Math.max(1,0.1/tc);
export const concessoTC=(v,lato)=>Math.max(P.tcMin/3.6,P.tcSlip*Math.abs(v))*scalaTC(P.tc)*(1-0.8*P.tcCurva*P.tc*lato);
/* CONTROLLO STABILITÀ, stessa logica: gradi di traverso concessi prima che intervenga. ~31° al 5%, ~27° al 10%, ~23° al 15%, niente dal 60% in su */
export const ESC_PIENO=0.6;
export const traversoESC=e=>e>=ESC_PIENO?0:35*(1-e/ESC_PIENO)**1.5;
export const GROUPS = [
  ['Gomme','Il grip massimo di ogni assale. La sensibilità al carico dice quanto il grip cresce meno del carico.'],
  ['Sospensioni','Molle e barre decidono come si divide il trasferimento di carico tra gli assali; gli ammortizzatori contano solo nei transitori, per esempio sui cordoli. Accanto ai valori, i numeri che usano gli ingegneri: Hz = quante volte al secondo la scocca oscilla sulla molla (stradale 1-1,5, da corsa 1,5-2, prototipo 3 e oltre); ζ = quanto l\'ammortizzatore frena il rimbalzo (da corsa 0,5-0,7); la % accanto alla barra anteriore è la quota della rigidezza a rollio sull\'asse anteriore, tra parentesi il peso davanti: più la prima supera il secondo, più l\'auto sottosterza.'],
  ['Masse','Più peso davanti carica l\'anteriore; baricentro alto vuol dire più trasferimento di carico.'],
  ['Freni','La potenza frenante dice quanto stringono i freni a pedale a fondo, in g; la ripartizione quanta parte va davanti. Se una ruota riceve più frenata di quanta ne regge il suo grip, si blocca: striscia, frena meno e non sterza più. Frenando il carico va davanti, quindi dietro il grip cala proprio mentre freni.'],
  ['Aiuti alla guida','Il controsterzo assistito gira le ruote davanti verso dove sta scivolando l\'auto. Il controllo stabilità confronta quanto gira l\'auto con quanto chiede lo sterzo e frena una sola ruota per raddrizzarla: sotto il 60 % prima di intervenire ti lascia derapare fino ai gradi scritti accanto al cursore; il controllo trazione decide quanto le ruote motrici possono correre più della strada prima di togliere gas: al 10 % quasi come spento, poi sempre meno, al 100 % non pattinano mai (accanto al cursore l\'esempio a 80 km/h); «più prudente in curva» in curva stringe di più, in proporzione al livello del controllo trazione: a zero conta solo la pattinata e il retro si muove di più (serve per il drift). Uno sterzo più lento aiuta molto con la tastiera.'],
  ['Stile di guida','Arcade e Simulazione sono solo preimpostazioni: impostano i cursori qui sotto e, nel gruppo Gomme, grip anteriore e posteriore, sensibilità al carico, aderenza in strisciamento e distacco. Niente cambia di nascosto: tutto quello che fanno lo vedi muoversi.'],
];
GROUPS[6]=['Auto','I modelli sono preimpostazioni: cambiano la carrozzeria e la meccanica. Classica, Corta e Lunga tengono l\'assetto che hai adesso; le sette auto speciali portano il loro assetto di fabbrica (molle, barre, ammortizzatori, altezza, gomme, freni), che vedi muoversi nei suoi gruppi. Gli aiuti alla guida non li tocca nessuna. Quando torni a un\'auto, ritrovi l\'assetto che le avevi lasciato; premendo di nuovo il modello rimetti quello di fabbrica.'];
/* spiegazioni delle sezioni «… · sviluppo» che hanno bisogno di più della frase standard */
export const SPIEGA_SVILUPPO={6:'Forma e meccanica dell\'auto, separate dall\'assetto: le salvi a parte in "Le mie auto" (sezione Auto). Passo corto = l\'auto gira prima ed è più nervosa; carreggiata larga = meno carico si sposta sulle ruote esterne. Aria e rotolamento sono ciò che frena anche a gas aperto: il primo cresce col quadrato della velocità (a 200 trattiene quattro volte che a 100) e decide la velocità massima, il secondo conta di più andando piano.'};
GROUPS[7]=['Terra battuta','Come cambia la gomma sul fondo smosso. Il grip massimo è più basso, ma arriva a un angolo più grande e dopo non crolla: la gomma scava e si appoggia alla terra che sposta. Per questo di traverso l\'auto si tiene più facilmente che sull\'asfalto.'];
GROUPS[8]=['Fine corsa e tamponi','La corsa è quanto può comprimersi la sospensione prima di metallo contro metallo; il tampone di gomma ne occupa l\'ultimo tratto e attutisce l\'arrivo. Lungo e morbido = arrivo dolce ma la ruota lo tocca prima. Il tampone lavora sulla media delle due ruote dell\'assale: sente buche, salti e auto carica, non ancora il rollio in curva né il muso che affonda in frenata. Corto e duro = corsa libera più lunga, poi una botta secca. Abbassando l\'auto la corsa e i tamponi si accorciano in proporzione, come in un kit ribassato: vedi muoversi i cursori.'];
GROUPS[9]=['Motore','La coppia è quanto forte il motore torce l\'albero; la potenza è coppia per giri. Coppia che arriva presto = riprende bene anche ai bassi; coppia che tiene in alto e regime massimo alto = più potenza, ma devi tenerlo su di giri.'];
GROUPS[14]=['Turbo','Il turbo è una ventola spinta dai gas di scarico, che pressa più aria nel motore. Ha un peso, quindi ci mette del tempo a prendere giri: apri il gas e per un attimo hai solo il motore «scarico», poi arriva il resto. Tempo di carica lungo e arrivo di colpo = turbo vecchio stile; carica corta e arrivo progressivo = turbo moderno. A turbo carico la coppia è quella del grafico del motore; la riga tratteggiata è quella a turbo scarico. Spento, l\'auto torna com\'era prima, con la coppia che segue il gas all\'istante. Tasto B, o il pulsante sopra la pista, per confrontare mentre guidi.'];
GROUPS[10]=['Cambio','Numero grande = marcia corta: spinge di più e finisce prima. Accanto a ogni rapporto c\'è la velocità al regime massimo. Il rapporto finale e il raggio della ruota accorciano o allungano tutte le marce insieme. Il differenziale in rilascio dice quanto blocca quando togli il gas e il motore frena: «1 via» libero (il retro gira più docile), «2 vie» come in tiro (più stabile in staccata, entra meno in curva). «Com\'era» è il vecchio comportamento, che dava più freno motore alla ruota che stava già bloccando.'];
GROUPS[11]=['Camber e convergenza','CONVERGENZA, vista dall\'alto: chiusa = punte delle ruote verso l\'interno. Dietro chiusa rende stabile, aperta fa partire il retro. Davanti chiusa risponde di più ai piccoli colpi di sterzo, aperta la rende più calma. Oltre un grado le gomme si tirano contro: l\'auto rallenta e tiene meno.<br><br>ACKERMANN: in curva la ruota interna fa un cerchio più stretto, quindi deve sterzare più dell\'esterna. A 100 % ognuna segue il suo cerchio e non striscia: ideale piano e nello stretto. Forte in curva le gomme lavorano di traverso e conta l\'esterna: per questo le auto da corsa ne usano poco, a volte al contrario.<br><br>CAMBER, visto da davanti: negativo = ruote inclinate in dentro in alto. In curva l\'auto rolla e raddrizza la ruota esterna, che così appoggia bene. Se esageri, sul dritto la gomma lavora su un bordo solo e frena meno.<br><br>Su strada si usano decimi di grado di convergenza e 1 o 2 gradi di camber.'];
GROUPS[13]=['Ruote e buche','Ogni ruota pesa e sta appoggiata su una gomma che si schiaccia. Sulle buche rimbalza: quando è per aria quella gomma non tiene. Ruote leggere e gomme morbide seguono meglio la strada; molle dure e ruote pesanti la fanno saltellare. «Ruote con peso proprio» spento = la fisica di prima, per confrontare.'];
GROUPS[12]=['Aerodinamica','Le ali schiacciano l\'auto a terra: più peso sulle gomme, quindi più grip, senza massa in più da frenare. Il carico cresce col quadrato della velocità: nelle curve lente non c\'è, in quelle veloci cambia tutto. Si paga in rettilineo, perché le ali frenano: l\'efficienza dice quanto.<br><br>Conta dove lo metti. Più carico dietro = stabile in velocità ma il muso allarga; più davanti = il muso entra e il retro si alleggerisce. Regola pratica: la quota davanti vicina a quella del peso, un po\' meno se vuoi un\'auto tranquilla.<br><br>Il carico preme anche sulle molle: più vai forte, più l\'auto si abbassa. Se tocca con la pancia, molle più dure o auto più alta. Di traverso le ali smettono di lavorare.'];
export const DISEGNO=['cDis','cd0','cd1','cd2','cd3','cd4','cd5','cd6','cd7','cd8'];
/* cil e corsa: cilindrata (litri) e corsa (mm) servono solo alle formule A e B del freno motore. Dove c'è un'auto vera sono valori a memoria, non riverificati; per Classica, Corta, Lunga,
   Caffettiera, Tramezzino e Nduja sono supposti. Mazzancolla: rotativo da 1,3 litri che scoppia il doppio, quindi 2,6 equivalenti. fMotT, strap, fuori, fuoriF, fuoriS, frizT, parte, stacT e vuotoA valgono per tutte le auto: stanno col cambio manuale tra le regolazioni */
export const MOT_KEYS=[...DISEGNO,'cMax','cGiri','cBassi','cAlti','rpmMax','fMot','cil','corsa','nM','r1','r2','r3','r4','r5','r6','r7','r8','rFin','rRuota','rend','cambT','frizG','jMot','jRuo','diffL','diffRil'];
export const RES_KEYS=['aria','rotP','aeroE','mRuota','kPneu'];
/* POSIZIONE DEL MOTORE (voce 25): tre punti di partenza che muovono tre cursori visibili, nient'altro. cgH = metri in meno rispetto all'altezza di serie dell'auto.
   Il motore è il pezzo più pesante: davanti o dietro sta lontano dal centro e l'auto gira (e smette di girare) più lentamente; in mezzo l'auto è una trottola: pronta, ma si riprende meno.
   I numeri sono stime sensate, non misure di auto vere */
/* CARATTERE DEGLI SCOPPI, auto per auto (i valori scQ, scF, scSec, scRit dentro «fabbrica»). Nessuna fonte misura durata, volume o cadenza (ricerche/2026-12-24_scoppi_e_turbo_fonti.md):
   vale solo l'indicazione qualitativa che la miscela magra schiocca e quella grassa fa un botto morbido. I numeri sono STIME da tarare a orecchio.
   Carburatori = tanti e morbidi; aspirate moderne = secchi; turbo e rotativo = forti e secchi, ma dopo il soffio (scRit), che non va coperto.
   TURBO di Delizia e Mazzancolla: soffio copiato dalla Porchetta (approvato da Lorenzo), appena più acuto e corto perché le ventole sono più piccole. Dalle fonti: Delizia 1,0 bar con punta di 1,2 (la botta del 20 %) verso 3.000 giri;
   Mazzancolla due turbo in sequenza, passaggio verso 4.500 giri con la pressione che fa 10-8-10 psi (calo del 20 %). Tempi di carica: stime */
export const MOTORE_DOVE={davanti:{nome:'Davanti',wf:.56,izz:1,cgH:0},centro:{nome:'Al centro',wf:.43,izz:.80,cgH:.03},dietro:{nome:'Dietro',wf:.39,izz:.95,cgH:.02}};
export const CAR_KEYS=['car','wb','tr','mass','wf','izz','cgH',...RES_KEYS,...MOT_KEYS,'drive','awdF'];   // cosa appartiene all'AUTO; tutto il resto è ASSETTO
/* Cursori SOLO SVILUPPATORE: li muove Lorenzo in fase di test, il cliente finale non potrà toccarli (modello delle gomme e della terra,
   masse e misure dell'auto, curva del motore, parametri dei modelli di guida, dettagli di freni, ruote e trasmissione).
   Restano visibili, nella macro categoria «Solo sviluppatore» del pannello: niente parametri nascosti.
   Tutto il resto (molle, barre, ammortizzatori, altezza, tamponi, camber, convergenza, ali, freni, rapporto finale, differenziale, aiuti)
   è assetto che il cliente potrà regolare. */
export const SOLO_SVILUPPO=new Set(['muF','muR','loadSens','tGrip','tPeak','tSlide','tDrop','combX','spinG','ghMu','tWet','tRot','gVol','gNota','gDa','gRon','teMu','tePk','teSl',
  'recF','recR','camS','ruoteV','mRuota','kPneu','bsIst','travF','travR','estF','estR','wb','tr','mass','wf','cgH','aria','rotP','awdF','aeroE',
  'turbo','tuQ','tuGiri','tuPien','tuT','tuB','tuGiu','tuFis','tuHz','tuSpo','tuAr','tuPa','tuMe','tuNo','tuInt','tuTon','tuPie','tuSof','tuNota','tuDur','tuSfa','tuSfaHz','tuPic','tu2','tu2C','scQ','scF','scSec','scRit','scCor','scRaf','scOgni','cMax','cGiri','cBassi','cAlti','rpmMax','fMot','fMotT','cil','corsa','jMot','nM','rRuota','rend','cambT','strap','fuori','fuoriF','fuoriS','frizT','stacT','vuotoA','frizG','jRuo','lockG','lockT','absL','handG',
  'steerFade','sterzoLim','frenoSb','sbVel','wtScale','spinGuard','spinAngle','absHz']);
/* MODELLI DI GUIDA: il selettore in alto a sinistra sopra la pista. Servono a confrontare lo stesso giro con regole diverse.
   Sono solo preimpostazioni, come gli stili: muovono questi cursori, che restano visibili e regolabili. Ognuno li scrive tutti, così passando dall'uno all'altro non resta niente di quello prima.
   muR è quello di un'auto con gomme uguali: chi ha le gomme dietro più larghe (Catorcham, Porchetta) lo moltiplica come sempre */
const BASE_GUIDA={muF:1.21,muR:1.21,tSlide:0.93,tDrop:25,combX:10,steerFade:30,wtScale:1,sterzoLim:0,frenoSb:0,sbVel:100,esc:0,csAssist:0.6,spinGuard:1,spinAngle:32};
/* Il 24 dicembre 2026 sono usciti i modelli di prima (Versione 3, Retro progressivo, Solo sterzo, Pulita…): giravano sul motore piano, tolto quel giorno.
   I loro cursori (sterzoLim, frenoSb, sbVel, esc) ci sono ancora tutti */
export const GUIDE={
  'Gomma combinata 3D':{...BASE_GUIDA, detto:'La scocca è un corpo rigido e può ribaltarsi; la gomma di traverso spinge meno. Promossa da Lorenzo il 19 dicembre 2026'},
};
/* lo stile di guida di serie: cambia i valori di partenza (DEF, quelli di «Di serie» e degli avversari) e compare in cima ai modelli di guida.
   I modelli già esistenti non si toccano (regola 16): «Stile di serie» è un modello in più. v = null: torna la «Gomma combinata 3D» */
export const NOME_STILE='Stile di serie', GUIDA_ORIGINALE={...BASE_GUIDA};      // la «Gomma combinata 3D»: lo stile di serie finché Lorenzo non ne salva uno
/* REGOLAZIONI DI SERIE, la parte che sta in P (regolazioni.js): quello che non è auto, assetto né stile di guida. TC, ABS, rapidità dello sterzo, muri, fondo corsa… Il fondo bagnato no: è una scelta del momento */
export const metteGioco=v=>{ for(const k of CHIAVI_GIOCO) DEF[k]=v&&Number.isFinite(v[k])?v[k]:BASE_GIOCO[k]; };
export function metteStile(v){ for(const k of CHIAVI_GUIDA) DEF[k]=v&&Number.isFinite(v[k])?v[k]:BASE_GUIDA[k];
  const resto=Object.fromEntries(Object.entries(GUIDE).filter(([n])=>n!==NOME_STILE)); for(const n in GUIDE) delete GUIDE[n];
  if(v) GUIDE[NOME_STILE]={...Object.fromEntries(CHIAVI_GUIDA.map(k=>[k,DEF[k]])),detto:'Quello salvato come stile di guida di serie'}; Object.assign(GUIDE,resto); }
if(STILE_SERIE) metteStile(STILE_SERIE.valori);
export const STYLES={ // preimpostazioni dello stile di guida: valori espliciti, niente di nascosto
  'Arcade':     {muF:1.21,muR:1.21,loadSens:0.15,tSlide:0.93,tDrop:25,steerFade:30,wtScale:1,spinGuard:1,spinAngle:32,sterzoLim:0,frenoSb:0,sbVel:100},
  'Simulazione':{muF:0.88,muR:0.88,loadSens:0.15,tSlide:0.70,tDrop:12,steerFade:12,wtScale:1,spinGuard:0,spinAngle:32,sterzoLim:0,frenoSb:0,sbVel:100},
};
/* CHI BLOCCA PRIMA. Decelerazione (in g) a cui ogni assale esaurisce il suo grip, contando il carico che passa davanti:
   davanti  quota·a = μ·(peso davanti + a·h/passo)     dietro  (1−quota)·a = μ·(peso dietro − a·h/passo)
   È una stima sul dritto (non conta la sensibilità al carico). lim = Infinity: quell'assale non si blocca mai */
export function bloccaggio(){
  const k=P.wtScale*altBar()/P.wb, mF=P.muF*P.tGrip*fondo(), mR=P.muR*P.tGrip*fondo(), dF=P.bias-mF*k, dR=1-P.bias+mR*k;
  return {ant:dF>0?mF*P.wf/dF:Infinity, post:dR>0?mR*(1-P.wf)/dR:Infinity};
}
export const PRESETS = {
  'Di serie':{},
  'Sottosterzante':{wf:0.62,arbF:45000,arbR:4000,drive:'fwd',muR:1.20},
  'Sovrasterzante':{wf:0.47,arbF:6000,arbR:28000,muR:1.06,drive:'rwd',cMax:247,tcCurva:0},
  'Da drift':{wf:0.50,arbR:30000,muR:0.92,drive:'rwd',cMax:395,springR:50000,tcCurva:0},
};
export const SURF = [['Asciutto',1.0],['Bagnato',0.7],['Ghiaccio',0.22]];

/* =====================================================================
   COSTANTI DEL MODELLO
   ===================================================================== */
export const g = 9.81;

/* AUTO: cambia SOLO la geometria (passo, carreggiata, sbalzi, larghezza) e l'aspetto.
   Massa, gomme, molle e tutto il resto restano i tuoi cursori: così vedi l'effetto della forma e basta.
   - passo corto: meno inerzia a girare (Izz ∝ a·b), l'auto ruota prima e più nervosa
   - carreggiata larga: meno trasferimento di carico laterale (ΔFz = m·ay·h/T), più grip totale in curva
   miste = corre nelle gare ad «auto miste»: solo auto che vanno più o meno uguale */
/* tondo da gara sul tetto del Sergente nella vista 2D: un 14-agono crema col 7 nero, di traverso come nel 3D (si legge dal fianco destro). Prima era una stella (richiamava i mezzi militari veri), tolta il 19 dicembre 2026 */
const TONDO=[...Array.from({length:14},(_,i)=>{ const t=i*Math.PI/7; return [-.45+Math.cos(t)*.30,Math.sin(t)*.30]; }),'#f6f4ee'];
const SETTE=[[[-.10,.105],[.10,.105],[.10,.16],[-.10,.16]],[[.10,.105],[.045,.105],[-.06,-.155],[-.005,-.155]]].map(q=>[...q.map(([u,v])=>[-.45+u*1.25,-v*1.25]),'#16171a']);
const FILETTI=[[2.45,1.05,-.74,-.67],[2.45,1.05,.67,.74],[-1.55,-2.45,-.74,-.67],[-1.55,-2.45,.67,.74]].map(q=>[...q,'#c9b77c']);
/* CEDIMENTO DELLE MOLLE SOTTO CARICO, in metri per assale [davanti, dietro]: quanto l'auto sta più bassa (o più alta, se negativo) di come esce di serie.
   L'altezza da terra del cursore è quella con massa e peso davanti di serie del modello. Ogni chilo in più su un assale schiaccia le sue due molle
   di peso/(2·rigidezza): con 200 kg in mezzo alla Classica (molle da 30.000 N/m) sono circa 1,6 cm per assale. Con la massa di serie è zero
   e i conti di prima restano identici. Vale anche per il cursore Massa del banco: un'auto appesantita sta più bassa e tocca prima col fondo. */
export function cedimento(){ const c=CARS[P.car], s=c&&c.set; if(!s||s.mass==null) return [0,0]; const w0=s.wf??P.wf;
  return [(P.mass*P.wf-s.mass*w0)*g/(2*P.springF), (P.mass*(1-P.wf)-s.mass*(1-w0))*g/(2*P.springR)]; }
/* TINTE VIETATE AGLI AVVERSARI su una carrozzeria: evita = [[tinta da, tinta a (gradi sul cerchio dei colori), colore al suo posto], …].
   Solo vernice, nessun effetto sulla guida. Serve al Sergente Qui: arancione su quella forma tornerebbe l'auto del telefilm, e un verde acceso si confonderebbe con lui.
   Vale solo per colori vivi (saturazione oltre 0,35): bianco, nero e grigi passano sempre */
export function tintaRivale(k,col){ const e=CARS[k]&&CARS[k].evita; if(!e) return col; const n=parseInt(col.slice(1),16), r=(n>>16)/255, g=(n>>8&255)/255, b=(n&255)/255, M=Math.max(r,g,b), m=Math.min(r,g,b), d=M-m;
  if(!M||d/M<.35) return col; const t=(M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4)*60; for(const [da,a,c] of e) if(t>=da&&t<=a) return c; return col; }
/* RUOTE VERE (regola del 21 dicembre 2026, solo grafica: la fisica non le legge). gomme = [davanti, dietro], ognuna [larghezza mm, spalla %, cerchio pollici],
   la misura di serie dell'auto vera (fonti in «Riferimenti auto/<chiave>/FONTI.md»). largaVera = larghezza ufficiale dell'auto vera senza specchietti, in metri.
   Classica, Corta e Lunga sono inventate: misure SIMULATE da un'auto simile (BMW 325i E30, Golf GTI prima serie, Shelby GT500 1967).
   Orecchietta: gomme da corsa date come larghezza e diametro (30/65-18 e 31/71-18), la spalla in % è ricavata. Le usa carrozzeria.js (misureRuote) */
/* VOCE DI TUTTI I TURBO e BOTTI IN RILASCIO, scelti da Lorenzo sul banco (officina/turbo.html) il 24 dicembre 2026. Per tutte le auto lo stesso botto: cambia quanto spesso capita (scOgni) e un po' la forza.
   Turbo a ogni rilascio, raffiche da 4 e più gravi (valori suoi, terza scelta), sportive 65 su 100, normali 35, pesanti e tranquille 10-15, Due Cavilli mai. Le frequenze sono una proposta di Claude, da aggiustare a orecchio */
const VOCE_TURBO={tuFis:0.65,tuAr:0.35,tuInt:0.15,tuTon:1.3,tuPie:0.65,tuPa:0.1,tuMe:0.55,tuNo:0.15,tuHz:2200,tuSpo:0.95,tuSof:1.4,tuNota:1.15,tuDur:0.2,tuSfa:1,tuSfaHz:28};
const BOTTI=(ogni,forza=0.6,attesa=0,raffica=2)=>({scQ:ogni?0.7:0,scF:forza,scSec:0,scRit:attesa,scCor:0.55,scRaf:raffica,scOgni:ogni});
const BOTTI_TURBO={...BOTTI(1,0.6,0.2,4),scSec:-0.8,scCor:0.5};      // più gravi e a raffica: valori di Lorenzo
/* TEMPI DI CAMBIATA (cambT), auto per auto: approvati da Lorenzo il 27 dicembre 2026 dopo averli provati (voce 89, collaudi/2026-12-25_cambiata-proposta.md). Le stradali d'epoca lente, il sequenziale secco:
   è carattere, e nello 0-100 costa. I tempi dei manuali sono stime: misure serie di un manuale stradale non ne esistono */
export const CARS={
  classica:{name:'Classica',gomme:[[195,65,14],[195,65,14]],largaVera:1.645,miste:true,L:2.5,T:1.5,set:{mRuota:35,kPneu:220000,mass:1100,wf:0.55,cgH:0.50,cil:2.0,corsa:82,cMax:181,cambT:0.35,drive:'rwd'},ovF:0.85,ovR:0.75,wid:1.62,col:'#ffd23f',acc:'#e4b500',roof:'#16171a',sh:0.6,cabL:1.9,cabH:0.5,cabX:-0.25,cabW:1.36,style:'stripe'},
  corta:{name:'Corta',gomme:[[175,70,13],[175,70,13]],largaVera:1.63,miste:true,L:2.1,T:1.5,set:{mRuota:30,kPneu:200000,mass:900,aria:0.47,wf:0.60,cgH:0.52,cil:1.8,corsa:86.5,cMax:156,cambT:0.40,drive:'fwd'},ovF:0.62,ovR:0.55,wid:1.62,col:'#e2412f',acc:'#f4f2ec',roof:'#f4f2ec',sh:0.72,cabL:1.5,cabH:0.6,cabX:-0.2,cabW:1.3,style:'bonnet'},
  lunga:{name:'Lunga',gomme:[[215,70,15],[215,70,15]],largaVera:1.801,miste:true,L:2.9,T:1.65,set:{mRuota:40,kPneu:250000,mass:1350,aria:0.58,wf:0.52,cgH:0.45,cil:4.7,corsa:73,cMax:362,rFin:3.40,cambT:0.45,drive:'rwd'},ovF:1.05,ovR:0.85,wid:1.80,col:'#2f6fe0',acc:'#f4f2ec',roof:'#16171a',sh:0.5,cabL:1.6,cabH:0.42,cabX:-0.6,cabW:1.4,style:'twin'},
/* LE QUINDICI AUTO SPECIALI (Capitone, Anguilla, Alice, Polpetta, Cinghiale e Bisciola sono di Opus 5.6), le altre di Pininfecoladipatate. Ispirate ad auto vere: i dati veri e le fonti sono in collaudi/ (…cinque-auto.md e …due-auto-rally-e-pista.md). La massa comprende 75 kg di pilota.
   set = meccanica (cursori Auto, Motore, Cambio) · fabbrica = assetto (cursori Sospensioni, Gomme, Freni…): quello che non è scritto vale come di serie
   tGrip: il gioco tiene circa una volta e mezza più del vero, quindi contano le proporzioni tra un'auto e l'altra, non il numero
   larghe = gomme dietro più larghe di quelle davanti: il cursore Grip posteriore vale tanto così in più di quello dello stile di guida
   ali = la forma segue i cursori del carico: il modello 3D si ricostruisce quando si muovono
   detto = una riga per il pannello · sopra = decorazioni della vista 2D: [da, a, sinistra, destra, colore], metri; da e a si contano dal centro tra gli assi, + = verso il muso */
  /* Dyane 6: 602 cc, due cilindri, 32 CV. Molle da materasso: si corica e non molla */
  cavilli:{name:'Due Cavilli',gomme:[[125,80,15],[125,80,15]],largaVera:1.5,detto:'Due cilindri, 32 cavalli e molle da materasso: si corica tutta, ma non molla.',L:2.4,T:1.26,
    set:{mRuota:26,kPneu:150000,mass:690,aria:0.44,rotP:1,wf:0.58,cgH:0.54,cil:0.6,corsa:70,cMax:41,cGiri:4000,cBassi:0.75,cAlti:0.96,rpmMax:6000,fMot:0.15,nM:4,r1:5.75,r2:2.93,r3:1.92,r4:1.35,rFin:3.90,rRuota:0.305,rend:0.86,cambT:0.60,frizG:2200,jMot:0.06,jRuo:0.6,diffL:0,drive:'fwd'},
    fabbrica:{...BOTTI(0,0.5),springF:8000,springR:7000,arbF:7500,arbR:0,dampF:1000,dampR:900,clr:0.28,travF:0.30,travR:0.30,estF:0,estR:0,bsLF:0.08,bsLR:0.08,bsKF:30000,bsKR:30000,tGrip:0.95,tPeak:9,brkP:0.9,bias:0.82,camF:0,camR:0,recF:0.85,recR:0.85,teMu:0.80},
    ovF:0.72,ovR:0.62,wid:1.50,col:'#86b9c4',acc:'#f1ead6',roof:'#eadfc2',sh:0.62,cabL:2.0,cabH:0.66,cabX:-0.25,cabW:1.24,style:'cavilli',archi:[{basso:.1,alto:.08,fuori:.05},{basso:.15,gonna:.30,fuori:.02}],
    sopra:[[1.85,1.65,-.62,-.38,'#fff6d8'],[1.85,1.65,.38,.62,'#fff6d8'],[1.70,.80,-.10,-.04,'#5d7f86'],[1.70,.80,.04,.10,'#5d7f86'],[.45,.40,-.47,.47,'#b9ab88'],[.05,0,-.47,.47,'#b9ab88'],[-.35,-.40,-.47,.47,'#b9ab88'],[-.75,-.80,-.47,.47,'#b9ab88']]},
  /* G 500 lunga (W463, dal 2000): V8 da 296 CV, quasi due tonnellate e mezza, sempre integrale */
  merenders:{name:'Merenders',gomme:[[265,70,16],[265,70,16]],largaVera:1.69,nome:'Merenders Classe Gigante',detto:'Due tonnellate e mezza di armadio a trazione integrale: in curva con calma, su terra e dossi senza pietà.',L:2.85,T:1.48,
    set:{mRuota:62,kPneu:340000,mass:2500,aria:0.98,rotP:1,wf:0.52,cgH:0.70,cil:5.0,corsa:84,cMax:456,cGiri:3200,cBassi:0.60,cAlti:0.75,rpmMax:6000,fMot:0.15,nM:5,r1:3.59,r2:2.19,r3:1.41,r4:1.00,r5:0.83,rFin:4.40,rRuota:0.385,rend:0.74,cambT:0.55,frizG:1500,jMot:0.40,jRuo:2.8,diffL:0.50,drive:'awd',awdF:0.50},
    fabbrica:{...BOTTI(0.15,0.45),springF:54000,springR:42000,arbF:50000,arbR:5000,dampF:5200,dampR:5000,clr:0.32,travF:0.31,travR:0.31,estF:0.14,estR:0.14,bsLF:0.09,bsLR:0.09,bsKF:200000,bsKR:200000,tGrip:0.90,tPeak:8.5,brkP:1.2,bias:0.78,camF:-0.5,camR:0,teMu:0.95},
    ovF:0.78,ovR:0.72,wid:1.66,col:'#8f2f40',acc:'#16171a',roof:'#8f2f40',sh:0.86,cabL:3.0,cabH:0.74,cabX:-0.55,cabW:1.50,style:'merenders',archi:[{quadro:1.16,alto:.07},{quadro:1.16,alto:.07}],
    sopra:[[2.12,1.86,-.68,-.48,'#ffa02a'],[2.12,1.86,.48,.68,'#ffa02a'],[.70,-1.80,-.42,-.37,'#16171a'],[.70,-1.80,.37,.42,'#16171a'],[-2.05,-2.40,-.40,.40,'#16171a'],[-2.12,-2.42,-.24,.24,'#b8bdc4']]},
  /* Seven 620R: 2 litri col compressore, 310 CV per 600 kg. Cambio sequenziale a sei marce.
     Gomme dietro +18% e ruote posteriori chiuse di 0,20°: a Lorenzo era «molto molto nervosa». Con il +12% il retro partiva nella metà delle prove, ora in una su cinque */
  catorcham:{gomma:'semi',name:'Catorcham',gomme:[[185,55,13],[215,55,13]],largaVera:1.47,detto:'Seicento chili con trecentodieci cavalli: più che guidarla, la si convince.',L:2.25,T:1.35,larghe:1.18,
    set:{mRuota:20,kPneu:190000,mass:680,aria:0.58,rotP:1,wf:0.49,cgH:0.40,cil:2,corsa:83,cMax:297,cGiri:7300,cBassi:0.55,cAlti:0.92,rpmMax:8000,fMot:0.18,nM:6,r1:2.18,r2:1.68,r3:1.37,r4:1.15,r5:1.00,r6:0.87,rFin:3.60,rRuota:0.28,rend:0.90,cambT:0.08,frizG:4500,jMot:0.06,jRuo:0.6,diffL:0.50,drive:'rwd'},
    fabbrica:{...BOTTI(0.65),springF:46000,springR:42000,arbF:40000,arbR:0,dampF:3400,dampR:3200,clr:0.20,travF:0.20,travR:0.20,estF:0.035,estR:0.041,bsLF:0.05,bsLR:0.05,bsKF:70000,bsKR:70000,tGrip:1.42,tPeak:8,brkP:1.8,bias:0.66,camF:-2,camR:-1.5,convR:0.20,teMu:0.62},
    ovF:0.82,ovR:0.50,wid:1.36,col:'#1f7a3a',acc:'#ffd23f',roof:'#16171a',sh:0.46,cabL:0.95,cabH:0.2,cabX:-0.62,cabW:1.0,style:'catorcham',archi:[{stretto:1,alto:.035,basso:.5,col:'#ffd23f'},{alto:.05}],
    pianta:[[1.94,-.20],[1.94,.20],[1.0,.42],[.1,.56],[-1.60,.56],[-1.60,-.56],[.1,-.56],[1.0,-.42]],
    sopra:[[1.40,1.32,-.56,-.28,'#16171a'],[1.40,1.32,.28,.56,'#16171a'],[1.36,1.16,-.57,-.41,'#14592a'],[1.36,1.16,.41,.57,'#14592a'],[1.46,1.36,-.59,-.39,'#fff6d8'],[1.46,1.36,.39,.59,'#fff6d8'],[1.46,.79,-.76,-.62,'#ffd23f'],[1.46,.79,.62,.76,'#ffd23f'],[-.74,-1.50,-.80,-.54,'#1f7a3a'],[-.74,-1.50,.54,.80,'#1f7a3a'],[1.94,-.05,-.11,.11,'#ffd23f'],[-1.10,-1.60,-.11,.11,'#ffd23f'],[-.78,-.86,-.50,.50,'#b8bdc4'],[-.40,-.66,-.32,-.06,'#ffd23f']]},
  /* 964 Turbo 3.3: 320 CV, il motore dietro l'asse posteriore. Coppia scarsa ai bassi = il turbo che deve svegliarsi */
  /* Differenziale 0,37 (era 0,40): via di mezzo scelta da Lorenzo il 18 dicembre dopo il collaudo di Guido. Senza TC il gas a fondo in curva lenta la mette di traverso di 20° invece di 35°, ma resta un po' di curva chiusa col gas */
  porchetta:{name:'Porchetta Turbo',gomme:[[205,50,17],[255,40,17]],largaVera:1.775,detto:'Il motore è dove le altre hanno il bagagliaio. Sotto i 3.000 giri dorme; se chiudi il gas in curva, il retro ti saluta.',L:2.25,T:1.46,larghe:1.2,
    set:{mRuota:42,kPneu:270000,mass:1550,aria:0.41,rotP:1,wf:0.39,cgH:0.46,cil:3.3,corsa:74.5,cMax:450,cGiri:4500,cBassi:0.30,cAlti:0.55,rpmMax:6800,fMot:0.22,nM:5,r1:3.15,r2:1.79,r3:1.27,r4:0.97,r5:0.76,rFin:3.45,rRuota:0.315,cambT:0.40,frizG:2200,jMot:0.15,jRuo:1.2,diffL:0.37,drive:'rwd'},
    fabbrica:{...BOTTI_TURBO,springF:44000,springR:54000,arbF:40000,arbR:0,dampF:4000,dampR:4700,clr:0.20,travF:0.20,travR:0.20,estF:0.07,estR:0.08,bsLF:0.06,bsLR:0.06,bsKF:110000,bsKR:140000,tGrip:1.18,tPeak:7,brkP:1.7,bias:0.62,camF:-1.5,camR:-2.2,convR:0.15,teMu:0.68,
      /* turbo grosso e pigro, anni ottanta: valori stimati da Claude, da aggiustare guidando */
      turbo:1,tuQ:0.45,tuGiri:1800,tuPien:2900,tuT:1.1,tuB:0.6,tuGiu:1.6,...VOCE_TURBO,tuPic:0.5},
    ovF:0.80,ovR:0.92,wid:1.66,col:'#f08ba0',acc:'#8a2f47',roof:'#f08ba0',sh:0.56,cabL:1.9,cabH:0.50,cabX:-0.30,cabW:1.30,style:'porchetta',archi:[{},{fuori:.08,alto:.075}],
    sopra:[[-1.35,-1.75,-.72,.72,'#16171a'],[-1.42,-1.62,-.62,.62,'#f08ba0'],[1.80,1.62,-.78,-.47,'#fff6d8'],[1.80,1.62,.47,.78,'#fff6d8'],[1.94,1.89,-.62,.62,'#16171a']]},
  /* Charger R/T 440 del 1969. Nel gioco «Sergente Qui», verde oliva (fino al 19 dicembre 2026 «Generale Lì», arancione: richiamava troppo un telefilm). La chiave resta generale, per assetti e registrazioni salvati.
      V8 da 7,2 litri. Coppia NETTA stimata: i 651 N·m dichiarati allora erano misurati col motore nudo sul banco */
  generale:{name:'Sergente Qui',gomme:[[225,70,14],[225,70,14]],largaVera:1.946,detto:'Sette litri, cinque metri e molle da salto. Le curve si fanno di traverso, i fossi in volo.',L:2.95,T:1.51,
    set:{mRuota:48,kPneu:230000,mass:1790,aria:0.58,rotP:1,wf:0.56,cgH:0.54,cil:7.2,corsa:95,cMax:570,cGiri:3200,cBassi:0.80,cAlti:0.62,rpmMax:5300,fMot:0.15,nM:4,r1:2.65,r2:1.93,r3:1.39,r4:1.00,rFin:3.25,rRuota:0.335,rend:0.86,cambT:0.50,frizG:2600,jMot:0.40,jRuo:1.8,diffL:0.60,drive:'rwd'},
    fabbrica:{...BOTTI(0.15,0.45),springF:36000,springR:30000,arbF:32000,arbR:6000,dampF:4400,dampR:3900,clr:0.30,travF:0.30,travR:0.30,estF:0,estR:0,bsLF:0.11,bsLR:0.11,bsKF:130000,bsKR:130000,tGrip:1.06,tPeak:8.5,brkP:1.1,bias:0.80,camF:-0.5,camR:0,teMu:0.80},
    ovF:1.12,ovR:1.20,wid:1.80,col:'#5b6a2e',acc:'#c9b77c',roof:'#5b6a2e',sh:0.54,cabL:1.95,cabH:0.46,cabX:-0.45,cabW:1.40,style:'generale',evita:[[8,42,'#2f6fe0'],[60,175,'#ffd23f']],
    sopra:[[1.84,1.24,-.21,-.08,'#16171a'],[1.84,1.24,.08,.21,'#16171a'],[2.58,2.46,-.72,.72,'#16171a'],[-2.50,-2.62,-.72,.72,'#16171a'],...FILETTI,TONDO,...SETTE]},
  /* Sport-prototipo chiuso LMP2 (Oreca 07, 2017-2020): V8 aspirato da 603 CV per 930 kg. Carico e posizione dalla scheda di un LMP2 chiuso del 2011 in configurazione da carico alto */
  orecchia:{gomma:'slick',name:'Orecchietta',gomme:[[300,32.1,18],[310,40.8,18]],largaVera:1.895,detto:'Seicento cavalli sotto un coperchio. Già piano sta incollata, forte l\'aria la schiaccia a terra: più vai veloce, più tiene.',L:3.0,T:1.56,larghe:1.12,ali:true,
    set:{mRuota:30,kPneu:300000,mass:1010,aria:0.24,rotP:1,aeroE:6,wf:0.47,cgH:0.30,cil:4.2,corsa:74,cMax:556,cGiri:7000,cBassi:0.55,cAlti:0.86,rpmMax:9000,fMot:0.15,nM:6,r1:4.10,r2:2.89,r3:2.23,r4:1.81,r5:1.50,r6:1.25,rFin:3.00,rRuota:0.345,rend:0.90,cambT:0.05,frizG:5000,jMot:0.06,jRuo:1.0,diffL:0.50,drive:'rwd'},
    fabbrica:{...BOTTI(0.65),springF:85000,springR:90000,arbF:50000,arbR:10000,dampF:5800,dampR:6000,clr:0.08,travF:0.08,travR:0.08,estF:0.025,estR:0.025,bsLF:0.03,bsLR:0.03,bsKF:200000,bsKR:200000,tGrip:1.55,tPeak:7.5,brkP:3.0,bias:0.66,camF:-2.5,camR:-1.5,convR:0.10,teMu:0.50,alaF:0.84,alaR:1.12},
    ovF:0.95,ovR:0.80,wid:1.86,col:'#5b2fb0',acc:'#c6f135',roof:'#16171a',sh:0.40,cabL:1.6,cabH:0.4,cabX:0.1,cabW:1.0,style:'orecchia',archi:[{fuori:.22,alto:.05,basso:.10},{fuori:.19,alto:.05,basso:.05,gonna:.40}],
    pianta:[[2.40,.90],[1.96,.90],[1.90,.60],[1.10,.60],[1.02,.90],[-1.02,.92],[-1.10,.62],[-1.90,.62],[-1.96,.90],[-2.22,.90],[-2.22,-.90],[-1.96,-.90],[-1.90,-.62],[-1.10,-.62],[-1.02,-.92],[1.02,-.90],[1.10,-.60],[1.90,-.60],[1.96,-.90],[2.40,-.90]],
    sopra:[[2.54,2.40,-.92,.92,'#16171a'],[2.32,2.06,-.84,-.58,'#fff6d8'],[2.32,2.06,.58,.84,'#fff6d8'],[2.40,.86,-.10,.10,'#c6f135'],[-.72,-1.80,-.04,.04,'#c6f135'],[-1.84,-2.16,-.95,.95,'#24262c'],[-2.16,-2.30,-.95,.95,'#c6f135']]},
  /* Viper GTS coupé 1996-1998: V10 da 8 litri, 450 CV a 5.200 giri e 664 N·m a 3.700, limitatore a 6.000, cambio a sei marce con la sesta da autostrada (0,50). Fonti in «Riferimenti auto/viper/FONTI.md».
     Massa 1.545 kg (le fonti dicono da 1.524 a 1.569) più 75 di pilota. La curva di coppia è alta ovunque: cAlti dai 617 N·m che servono per fare 450 CV a 5.200 giri.
     Stimati: baricentro, molle, barre, ammortizzatori, gomma. Aria tarata sulla velocità massima vera (298 km/h). Niente ABS sulla vera: gli aiuti restano quelli scelti da chi guida */
  capitone:{name:'Capitone',gomme:[[275,40,17],[335,35,17]],largaVera:1.923,detto:'Otto litri, dieci cilindri, zero scuse. Il cofano arriva in curva un quarto d\'ora prima di te: il gas dosalo, che questo morde.',L:2.443,T:1.53,larghe:1.08,
    set:{mRuota:50,kPneu:290000,mass:1620,aria:0.45,rotP:1,wf:0.48,cgH:0.45,cil:8.0,corsa:98.5,cMax:664,cGiri:3700,cBassi:0.80,cAlti:0.78,rpmMax:6000,fMot:0.18,nM:6,r1:2.66,r2:1.78,r3:1.30,r4:1.00,r5:0.74,r6:0.50,rFin:3.05,rRuota:0.325,rend:0.86,cambT:0.40,frizG:2300,jMot:0.32,jRuo:1.9,diffL:0.40,drive:'rwd'},
    fabbrica:{...BOTTI(0.65),springF:46000,springR:46000,arbF:40000,arbR:6000,dampF:4200,dampR:4200,clr:0.18,travF:0.19,travR:0.19,bsLF:0.06,bsLR:0.06,bsKF:120000,bsKR:130000,tGrip:1.20,tPeak:7.2,brkP:1.35,bias:0.66,camF:-1.2,camR:-1.6,convR:0.20,teMu:0.66},
    ovF:0.86,ovR:1.00,wid:1.84,col:'#c4161c',acc:'#f4f2ec',roof:'#c4161c',sh:0.62,cabL:1.5,cabH:0.46,cabX:-0.52,cabW:1.36,style:'capitone',archi:[{fuori:.03,alto:.05},{fuori:.02,alto:.055}],
    pianta:[[2.08,.42],[1.98,.66],[1.78,.77],[1.0,.79],[.45,.74],[0,.69],[-.55,.73],[-1.2,.80],[-1.85,.77],[-2.15,.68],[-2.22,.50],[-2.22,-.50],[-2.15,-.68],[-1.85,-.77],[-1.2,-.80],[-.55,-.73],[0,-.69],[.45,-.74],[1.0,-.79],[1.78,-.77],[1.98,-.66],[2.08,-.42]],
    sopra:[[2.07,.25,-.25,-.07,'#f4f2ec'],[2.07,.25,.07,.25,'#f4f2ec'],[-2.0,-2.24,-.25,-.07,'#f4f2ec'],[-2.0,-2.24,.07,.25,'#f4f2ec'],[[.24,-.52],[-.24,-.40],[-.24,.40],[.24,.52],'#1d2737'],[[-1.10,-.40],[-1.86,-.44],[-1.86,.44],[-1.10,.40],'#1d2737'],[-.26,-1.08,-.25,-.07,'#f4f2ec'],[-.26,-1.08,.07,.25,'#f4f2ec'],[1.94,1.70,-.74,-.46,'#dfe6ea'],[1.94,1.70,.46,.74,'#dfe6ea'],[1.0,.62,-.58,-.42,'#16171a'],[1.0,.62,.42,.58,'#16171a'],[-2.12,-2.20,-.68,-.36,'#d8322b'],[-2.12,-2.20,.36,.68,'#d8322b']]},
  anguilla:{name:'Anguilla',gomme:[[275,40,17],[335,35,17]],largaVera:1.923,detto:'Otto litri, dieci cilindri, zero scuse. Il cofano arriva in curva un quarto d\'ora prima di te: il gas dosalo, che questo morde.',L:2.443,T:1.53,larghe:1.08,
    set:{mRuota:50,kPneu:290000,mass:1620,aria:0.45,rotP:1,wf:0.48,cgH:0.45,cil:8.0,corsa:98.5,cMax:664,cGiri:3700,cBassi:0.80,cAlti:0.78,rpmMax:6000,fMot:0.18,nM:6,r1:2.66,r2:1.78,r3:1.30,r4:1.00,r5:0.74,r6:0.50,rFin:3.05,rRuota:0.325,rend:0.86,cambT:0.40,frizG:2300,jMot:0.32,jRuo:1.9,diffL:0.40,drive:'rwd'},
    fabbrica:{...BOTTI(0.65),springF:46000,springR:46000,arbF:40000,arbR:6000,dampF:4200,dampR:4200,clr:0.18,travF:0.19,travR:0.19,bsLF:0.06,bsLR:0.06,bsKF:120000,bsKR:130000,tGrip:1.20,tPeak:7.2,brkP:1.35,bias:0.66,camF:-1.2,camR:-1.6,convR:0.20,teMu:0.66},
    ovF:0.86,ovR:1.00,wid:1.84,col:'#0f6f74',acc:'#f0b949',roof:'#0f6f74',sh:0.62,cabL:1.5,cabH:0.46,cabX:-0.52,cabW:1.36,style:'anguilla',archi:[{fuori:.03,alto:.05},{fuori:.02,alto:.055}],
    pianta:[[2.08,.34],[2.0,.58],[1.84,.75],[1.4,.80],[.45,.73],[0,.68],[-.55,.74],[-1.2,.90],[-1.75,.82],[-2.08,.63],[-2.22,.46],[-2.22,-.46],[-2.08,-.63],[-1.75,-.82],[-1.2,-.90],[-.55,-.74],[0,-.68],[.45,-.73],[1.4,-.80],[1.84,-.75],[2.0,-.58],[2.08,-.34]],
    sopra:[[[.24,-.52],[-.24,-.40],[-.24,.40],[.24,.52],'#1d2737'],[[-.95,-.36],[-1.62,-.30],[-1.62,.30],[-.95,.36],'#1d2737'],[2.05,.25,-.06,.06,'#f0b949'],[-.26,-2.26,-.035,.035,'#f0b949'],[[1.96,-.42],[1.62,-.76],[1.70,-.56],'#fff6d8'],[[1.96,.42],[1.62,.76],[1.70,.56],'#fff6d8'],[-2.14,-2.22,-.50,.50,'#d8322b'],[.42,-.50,-.80,-.70,'#8f949b'],[.42,-.50,.70,.80,'#8f949b']]},
  /* TRE AUTO DI OPUS 5.6 (23 dicembre 2026), su specifiche di Lorenzo: potenza, massa e gomme sono sue. Fonti e stime in «Riferimenti auto/<chiave>/FONTI.md». La massa comprende 75 kg di pilota come le altre.
     Alice: Lotus Elise S1 con 300 CV invece di 120. Passo 2,30, carreggiate 1,44/1,45, larga 1,70, peso davanti 39%. Rapporti e curva di coppia stimati su un 1.8 col compressore */
  alice:{name:'Alice',gomme:[[185,40,15],[225,45,16]],largaVera:1.701,detto:'Un\'acciuga: piccola, salata e sempre in branco coi cordoli. Motore dietro la schiena, 300 cavalli e niente da portare in giro: frena tardi, ma col gas ci parli piano.',L:2.30,T:1.45,larghe:1.10,
    set:{mRuota:24,kPneu:210000,mass:825,aria:0.45,rotP:1,wf:0.39,cgH:0.40,cil:1.8,corsa:79,cMax:285,cGiri:5800,cBassi:0.55,cAlti:0.88,rpmMax:8500,fMot:0.14,nM:6,r1:3.12,r2:2.05,r3:1.48,r4:1.17,r5:0.92,r6:0.82,rFin:4.55,rRuota:0.305,rend:0.90,cambT:0.20,frizG:4200,jMot:0.08,jRuo:0.7,diffL:0.35,drive:'rwd'},
    fabbrica:{...BOTTI(0.35,0.5),springF:24000,springR:35000,arbF:22000,arbR:2000,dampF:1900,dampR:2700,clr:0.13,travF:0.13,travR:0.14,bsLF:0.04,bsLR:0.04,bsKF:70000,bsKR:90000,tGrip:1.26,tPeak:7,brkP:1.6,bias:0.64,camF:-1.5,camR:-2,convR:0.20,teMu:0.62},
    ovF:0.70,ovR:0.68,wid:1.72,col:'#9bd21c',acc:'#16171a',roof:'#16171a',sh:0.56,cabL:1.1,cabH:0.32,cabX:-0.1,cabW:1.3,style:'alice',archi:[{fuori:.01,alto:.045},{fuori:.02,alto:.05}],
    pianta:[[1.84,.38],[1.78,.62],[1.62,.80],[1.35,.86],[1.05,.86],[.55,.80],[.10,.74],[-.35,.78],[-.80,.88],[-1.25,.90],[-1.60,.84],[-1.80,.72],[-1.83,.50],[-1.83,-.50],[-1.80,-.72],[-1.60,-.84],[-1.25,-.90],[-.80,-.88],[-.35,-.78],[.10,-.74],[.55,-.80],[1.05,-.86],[1.35,-.86],[1.62,-.80],[1.78,-.62],[1.84,-.38]],
    sopra:[[1.80,.50,-.12,-.02,'#16171a'],[1.80,.50,.02,.12,'#16171a'],[[.49,-.62],[-.01,-.48],[-.01,.48],[.49,.62],'#1d2737'],[-.07,-.55,-.47,.47,'#16171a'],[-.84,-1.42,-.36,.36,'#16171a'],[[1.72,-.58],[1.50,-.78],[1.42,-.70],[1.62,-.52],'#fff6d8'],[[1.72,.58],[1.50,.78],[1.42,.70],[1.62,.52],'#fff6d8'],[-1.74,-1.82,-.70,-.32,'#d8322b'],[-1.74,-1.82,.32,.70,'#d8322b']]},
  /* Polpetta: Honda Civic EG4 a tre porte (4,07 × 1,695 m, passo 2,57) con 240 CV invece di 125. Accorciata del 4% (ricetta Micro Machines). Stimati: rapporti, coppia, peso davanti 63%, baricentro. È la prima trazione davanti cattiva del gioco:
     barra dietro dura e poca davanti, così al rilascio il retro leggero gira. Il differenziale serve a mettere a terra la potenza con le ruote che sterzano */
  polpetta:{name:'Polpetta',gomme:[[205,45,15],[205,45,15]],largaVera:1.695,detto:'Tonda, bollente e tira tutta davanti. Entra piano, molla il gas e il culo leggero gira da solo; poi giù tutto e tieni forte il volante.',L:2.50,T:1.47,larghe:1.10,
    set:{mRuota:27,kPneu:210000,mass:1025,aria:0.40,rotP:1,wf:0.66,cgH:0.47,cil:1.8,corsa:87,cMax:222,cGiri:6400,cBassi:0.60,cAlti:0.89,rpmMax:8600,fMot:0.18,nM:5,r1:3.23,r2:2.11,r3:1.46,r4:1.11,r5:0.85,rFin:4.40,rRuota:0.285,rend:0.90,cambT:0.30,frizG:4300,jMot:0.08,jRuo:0.6,diffL:0.15,drive:'fwd'},
    fabbrica:{...BOTTI(0.35,0.5),springF:36000,springR:32000,arbF:18000,arbR:34000,dampF:2900,dampR:2200,clr:0.15,travF:0.16,travR:0.16,bsLF:0.05,bsLR:0.05,bsKF:90000,bsKR:80000,tGrip:1.06,tPeak:7.5,brkP:1.4,bias:0.78,camF:-2.2,camR:-1.2,convR:0,teMu:0.68},
    ovF:0.78,ovR:0.62,wid:1.74,col:'#ef6a1a',acc:'#f4f2ec',roof:'#16171a',sh:0.62,cabL:1.9,cabH:0.48,cabX:-0.35,cabW:1.36,style:'polpetta',archi:[{fuori:.01,alto:.045},{fuori:.01,alto:.045}],
    pianta:[[2.02,.44],[1.96,.68],[1.78,.80],[1.35,.83],[.6,.80],[-.6,.81],[-1.3,.83],[-1.65,.80],[-1.83,.70],[-1.87,.52],[-1.87,-.52],[-1.83,-.70],[-1.65,-.80],[-1.3,-.83],[-.6,-.81],[.6,-.80],[1.35,-.83],[1.78,-.80],[1.96,-.68],[2.02,-.44]],
    sopra:[[[.81,-.70],[.27,-.56],[.27,.56],[.81,.70],'#1d2737'],[-.02,-1.06,-.56,.56,'#16171a'],[[-1.34,-.56],[-1.68,-.62],[-1.68,.62],[-1.34,.56],'#1d2737'],[1.15,1.00,-.33,-.10,'#16171a'],[1.15,1.00,.10,.33,'#16171a'],[[1.98,-.36],[1.92,-.70],[1.78,-.78],[1.90,-.36],'#fff6d8'],[[1.98,.36],[1.92,.70],[1.78,.78],[1.90,.36],'#fff6d8'],[-1.78,-1.86,-.72,-.38,'#d8322b'],[-1.78,-1.86,.38,.72,'#d8322b']]},
  /* Cinghiale: Ford F-150 Raptor R portato all'assurdo. V8 5.2 col compressore: la vera ha 720 CV e 868 N·m (640 lb-ft), qui 800 CV come da ordine; 4,10 al ponte è il dato vero.
     Accorciato rispetto al vero (passo 3,69 → 3,45). Ruote da 40 pollici su cerchi da 18: 343/81,5 R18. Rapporti: otto marce su dieci del cambio vero, a memoria. Stimati: baricentro, sospensioni, aria.
     Aria 1,50 = Cx 0,61 × 4,0 m² (Lorenzo, 25 dicembre 2026: «ha gomme enormi e un sacco di ammennicoli»; prima 1,20): il vero è 2,20 × 2,05 m, una barra fari pesa il 10-15 %, il resto è una scelta */
  cinghiale:{gomma:'terra',name:'Cinghiale',gomme:[[343,81.5,18],[343,81.5,18]],largaVera:2.20,detto:'Tre tonnellate, ottocento cavalli, zero predatori naturali. I cordoli li mangia, le buche non le ha mai viste. In curva ricordati che sei alto due metri e mezzo.',L:3.45,T:1.90,larghe:1.14,
    set:{mRuota:75,kPneu:330000,mass:3075,aria:1.50,rotP:1,wf:0.55,cgH:1.20,cil:5.2,corsa:93,cMax:967,cGiri:4200,cBassi:0.62,cAlti:0.83,rpmMax:7000,fMot:0.07,nM:8,r1:4.70,r2:2.99,r3:2.15,r4:1.77,r5:1.52,r6:1.28,r7:1.00,r8:0.85,rFin:4.10,rRuota:0.49,rend:0.80,cambT:0.15,frizG:2600,jMot:0.30,jRuo:6.0,diffL:0.55,drive:'awd',awdF:0.40},
    fabbrica:{...BOTTI(0.35,0.6),springF:32000,springR:27000,arbF:42000,arbR:6000,dampF:3000,dampR:2600,clr:0.42,travF:0.50,travR:0.50,estF:0.30,estR:0.32,bsLF:0.12,bsLR:0.12,bsKF:160000,bsKR:160000,tGrip:0.75,tPeak:12,brkP:1.1,bias:0.80,camF:-0.5,camR:0,convR:0.50,teMu:0.98,tePk:1.6},
    ovF:0.88,ovR:1.05,wid:1.96,col:'#d2a659',acc:'#16171a',roof:'#16171a',sh:1.00,cabL:1.5,cabH:0.55,cabX:0.1,cabW:1.7,style:'cinghiale',archi:[{fuori:.03,alto:.11,col:'#1b1c20',quadro:1.10,basso:.12},{fuori:.03,alto:.11,col:'#1b1c20',quadro:1.10,basso:.12}],
    pianta:[[2.78,.48],[2.66,.84],[2.30,.98],[1.05,.98],[.80,.93],[-.66,.93],[-1.10,.98],[-2.50,.98],[-2.70,.88],[-2.88,.60],[-2.88,-.60],[-2.70,-.88],[-2.50,-.98],[-1.10,-.98],[-.66,-.93],[.80,-.93],[1.05,-.98],[2.30,-.98],[2.66,-.84],[2.78,-.48]],
    sopra:[[2.60,.92,-.40,.40,'#16171a'],[1.80,1.20,-.22,.22,'#b4bac2'],[1.82,1.72,-.20,.20,'#e5231b'],[[.83,-.82],[.38,-.70],[.38,.70],[.83,.82],'#1d2737'],[.20,-.42,-.62,.62,'#16171a'],[.28,.20,-.60,.60,'#fff6d8'],[-.72,-2.62,-.80,.80,'#1d1e21'],[-1.02,-1.32,-.50,.50,'#3a3d42'],[-1.48,-1.76,-.48,.48,'#3a3d42'],[-.82,-.90,-.80,.80,'#5a5f66'],[2.66,2.56,-.86,-.58,'#fff6d8'],[2.66,2.56,.58,.86,'#fff6d8'],[-2.68,-2.77,-.88,-.70,'#d8322b'],[-2.68,-2.77,.70,.88,'#d8322b']]},
  /* RITOCCHI DOPO LA PRIMA GUIDA DI LORENZO (23 dicembre 2026), una ragione per auto:
     Cinghiale: baricentro al massimo del cursore, molle e ammortizzatori più molli, corsa mezzo metro. Meno grip, soprattutto davanti (larghe 1,14 = dietro ne tiene di più): il muso entra pigro. Retro chiuso e poco freno motore: al rilascio non scoda più.
     Caffettiera: baricentro a 0,80 m, sul filo del ribaltamento, e 54 % del peso davanti perché col baricentro alto scodava in ogni curva (Guido). Si rovescia nelle sterzate opposte, non in ogni curva (a 0,85 cadeva già a 50 all'ora).
     Tramezzino: solo un filo di mescola in più.
     Nduja: ruotine davanti = poco grip e barra rigida davanti, quindi allarga. Il rapporto finale lungo porta alle ruote meno spinta a parità di gas: il retro parte solo a gas quasi pieno.
     Polpetta: il muso largo sta nel telaio, non nell'assetto: più peso davanti (66 %) e meno grip davanti (gomme uguali, ma larghe 1,10 = dietro ne tiene di più). In più, nell'assetto, differenziale quasi aperto. La ruota interna, scarica, pattina e butta via la spinta: chi spalanca va dritto, chi dosa gira.
     REGOLA (Lorenzo, 23 dicembre 2026): il CARATTERE sta in ciò che il giocatore non può toccare (SOLO_SVILUPPO: grip per assale, pesi, baricentro, motore); l'ASSETTO di fabbrica dev'essere meccanicamente sensato e può solo mitigarlo.
     Prova: con l'assetto messo apposta al contrario, il carattere si deve sentire ancora */
  /* TRE DI FANTASIA (23 dicembre 2026). Nessuna auto vera dietro: le schede sono inventate, coerenti tra loro ma non misurate su niente.
     Caffettiera: vapore, quindi coppia massima quasi da ferma e poi solo in calo, tre marce, giri bassi */
  caffettiera:{name:'Caffettiera',gomme:[[195,60,14],[195,60,14]],largaVera:1.62,detto:'Va a vapore: tutta la coppia da ferma, poi borbotta. Alta, stretta e bollente: in curva portala piano, che se si rovescia macchia.',L:2.10,T:1.45,
    set:{mRuota:24,kPneu:200000,mass:1175,aria:0.95,rotP:1,wf:0.54,cgH:0.80,cil:4.0,corsa:100,cMax:700,cGiri:1500,cBassi:1,cAlti:0.35,rpmMax:4000,fMot:0.10,nM:3,r1:2.20,r2:1.35,r3:0.90,rFin:3.00,rRuota:0.295,rend:0.90,cambT:0.40,frizG:1200,jMot:0.30,jRuo:0.7,diffL:0.10,drive:'rwd'},
    fabbrica:{...BOTTI(0.1,0.45),springF:27000,springR:27000,arbF:26000,arbR:0,dampF:2200,dampR:2200,clr:0.16,travF:0.24,travR:0.24,bsLF:0.05,bsLR:0.05,bsKF:90000,bsKR:90000,tGrip:1.02,tPeak:8.5,brkP:1.3,bias:0.76,camF:-1,camR:-0.8,convR:0.15,teMu:0.68},
    ovF:0.65,ovR:0.62,wid:1.34,col:'#c3c8ce',acc:'#c8372d',roof:'#c3c8ce',sh:0.62,cabL:1.3,cabH:0.6,cabX:0,cabW:1.1,style:'caffettiera',archi:[{fuori:.01,alto:.045},{fuori:.01,alto:.045}],
    pianta:[[1.60,.54],[1.53,.60],[.50,.60],[.42,.80],[-.50,.80],[-.58,.62],[-1.60,.62],[-1.67,.56],[-1.67,-.56],[-1.60,-.62],[-.58,-.62],[-.50,-.80],[.42,-.80],[.50,-.60],[1.53,-.60],[1.60,-.54]],
    sopra:[[1.60,-1.67,-.58,.58,'#c8372d'],[[.95,-.29],[.95,.29],[.58,.66],[-.64,.66],[-1.01,.29],[-1.01,-.29],[-.64,-.66],[.58,-.66],'#c3c8ce'],[[.84,-.24],[.84,.24],[.52,.56],[-.58,.56],[-.90,.24],[-.90,-.24],[-.58,-.56],[.52,-.56],'#aab0b7'],[[1.14,0],[.80,.20],[.80,-.20],'#c3c8ce'],[-.88,-1.30,-.07,.07,'#16171a'],[.08,-.14,-.11,.11,'#16171a'],[1.58,1.50,-.54,-.34,'#fff6d8'],[1.58,1.50,.34,.54,'#fff6d8'],[-1.60,-1.67,-.54,-.36,'#d8322b'],[-1.60,-1.67,.36,.54,'#d8322b']]},
  /* Tramezzino: cuneo da salone anni settanta, V12 centrale 4 litri. Scheda inventata sul modello delle sportive a motore centrale di allora, con gomme migliori */
  tramezzino:{name:'Tramezzino',gomme:[[205,50,15],[285,40,15]],largaVera:1.80,detto:'Alto un metro e tagliato in diagonale. Dodici cilindri dietro la nuca, si vede poco e niente e va fortissimo: tieni il gas anche quando ti pare una cattiva idea.',L:2.45,T:1.52,larghe:1.10,
    set:{mRuota:30,kPneu:240000,mass:1135,aria:0.36,rotP:1,wf:0.42,cgH:0.38,cil:4.0,corsa:62,cMax:430,cGiri:5500,cBassi:0.55,cAlti:0.84,rpmMax:8200,fMot:0.18,nM:5,r1:2.70,r2:1.80,r3:1.32,r4:1.02,r5:0.81,rFin:3.70,rRuota:0.305,rend:0.90,cambT:0.40,frizG:3800,jMot:0.10,jRuo:0.9,diffL:0.45,drive:'rwd'},
    fabbrica:{...BOTTI(0.65),springF:42000,springR:50000,arbF:34000,arbR:8000,dampF:3400,dampR:3800,clr:0.11,travF:0.12,travR:0.12,bsLF:0.04,bsLR:0.04,bsKF:110000,bsKR:120000,tGrip:1.29,tPeak:7.5,brkP:1.6,bias:0.62,camF:-1.8,camR:-1.6,convR:0.20,teMu:0.60},
    ovF:0.85,ovR:0.76,wid:1.84,col:'#f3e7c9',acc:'#6cbf2e',roof:'#f3e7c9',sh:0.50,cabL:1.4,cabH:0.34,cabX:0,cabW:1.3,style:'tramezzino',archi:[{fuori:.01,alto:.045},{fuori:.02,alto:.05}],
    pianta:[[2.02,.70],[1.92,.82],[1.2,.88],[.3,.88],[-.6,.92],[-1.3,.96],[-2.03,.92],[-2.03,-.92],[-1.3,-.96],[-.6,-.92],[.3,-.88],[1.2,-.88],[1.92,-.82],[2.02,-.70]],
    sopra:[[[.90,-.62],[-.05,-.50],[-.05,.50],[.90,.62],'#1d2737'],[-.55,-1.65,-.50,.50,'#16171a'],[-.62,-.70,-.48,.48,'#f3e7c9'],[-.88,-.96,-.48,.48,'#f3e7c9'],[-1.14,-1.22,-.48,.48,'#f3e7c9'],[-1.40,-1.48,-.48,.48,'#f3e7c9'],[.60,-.66,-.90,-.86,'#6cbf2e'],[.60,-.66,.86,.90,'#6cbf2e'],[.60,-.66,-.86,-.82,'#f08a94'],[.60,-.66,.82,.86,'#f08a94'],[[1.885,-.24],[1.865,-.79],[1.645,-.80],[1.745,-.24],'#16171a'],[[1.885,.24],[1.865,.79],[1.645,.80],[1.745,.24],'#16171a'],[2.0,1.95,-.62,-.24,'#fff6d8'],[2.0,1.95,.24,.62,'#fff6d8'],[-1.98,-2.03,-.78,-.24,'#d8322b'],[-1.98,-2.03,.24,.78,'#d8322b']]},
  /* Nduja: hot rod inventata. V8 aspirato grosso davanti, mille chili, gomme strette davanti e da dragster dietro: accelera, il resto si negozia */
  /* Rapporti della Nduja scelti da Lorenzo guidandola, 27 dicembre 2026: con quelli di prima (2,60 1,75 1,28 1,00, finale 3,10) la prima arrivava a 130 km/h e sull'Originale non se ne usava altra */
  nduja:{name:'Nduja',gomme:[[165,80,15],[315,70,15]],largaVera:1.80,detto:'Va spalmata sul gas con parsimonia. Davanti due biciclette, dietro due rulli, in mezzo un V8 che non ha trovato posto sotto il cofano. Dritta è un fulmine, curva per gentile concessione.',L:2.70,T:1.52,larghe:1.35,
    set:{mRuota:32,kPneu:210000,mass:1075,aria:0.72,rotP:1,wf:0.46,cgH:0.48,cil:7.4,corsa:101.5,cMax:754,cGiri:4500,cBassi:0.72,cAlti:0.80,rpmMax:6800,fMot:0.15,nM:4,r1:2.78,r2:2.11,r3:1.54,r4:1.00,rFin:4.30,rRuota:0.410,rend:0.88,cambT:0.40,frizG:2600,jMot:0.16,jRuo:1.8,diffL:0.60,drive:'rwd'},
    fabbrica:{...BOTTI(0.65),springF:48000,springR:34000,arbF:70000,arbR:3000,dampF:2900,dampR:3100,clr:0.20,travF:0.18,travR:0.18,bsLF:0.05,bsLR:0.05,bsKF:90000,bsKR:90000,tGrip:0.87,tPeak:9,brkP:1.4,bias:0.66,camF:-0.8,camR:-0.4,convR:0.20,teMu:0.66},
    ovF:0.52,ovR:0.68,wid:1.24,col:'#b3150f',acc:'#ffb02a',roof:'#16171a',sh:0.60,cabL:1.1,cabH:0.4,cabX:-0.5,cabW:1.1,style:'nduja',archi:[{nudo:1},{nudo:1}],
    pianta:[[1.52,.22],[1.32,.27],[1.14,.27],[.46,.40],[.18,.55],[-.10,.60],[-1.04,.60],[-1.42,.56],[-1.72,.47],[-1.84,.38],[-1.84,-.38],[-1.72,-.47],[-1.42,-.56],[-1.04,-.60],[-.10,-.60],[.18,-.55],[.46,-.40],[1.14,-.27],[1.32,-.27],[1.52,-.22]],
    sopra:[[1.10,.48,-.34,.34,'#6b7077'],[1.04,.54,-.12,-.04,'#d5d9de'],[1.04,.54,.04,.12,'#d5d9de'],[[.13,-.46],[.02,-.42],[.02,.42],[.13,.46],'#1d2737'],[-.10,-.80,-.40,.40,'#16171a'],[1.28,1.18,-.58,-.34,'#fff6d8'],[1.28,1.18,.34,.58,'#fff6d8'],[-1.98,-2.06,-.45,.45,'#a8291c'],[-1.78,-1.84,-.32,-.22,'#d8322b'],[-1.78,-1.84,.22,.32,'#d8322b']]},
  /* AC/Shelby 427 S/C, 1965-66: V8 da 7 litri, 425 CV a 6.000 giri e 651 N·m a 3.700 (dati lordi dell'epoca), quattro marce. Fonti in «Riferimenti auto/bisciola/FONTI.md».
     Massa 1.147 kg più 75 di pilota. Finale 3,05: con il 3,54 di altre fonti i 265 km/h dichiarati vorrebbero più di 7.000 giri.
     Stimati: baricentro, molle, barre, ammortizzatori, gomma, regime massimo. Aria tarata sulla velocità massima. Gomme: misura radiale che si monta oggi (le originali erano a tele incrociate, sigle diverse) */
  bisciola:{name:'Bisciola',gomme:[[255,60,15],[295,50,15]],largaVera:1.727,detto:'Sette litri in una vasca da bagno a strisce. Niente tetto, niente elettronica e passo corto: la coda ha sempre qualcosa da ridire.',L:2.286,T:1.42,larghe:1.10,
    set:{mRuota:44,kPneu:260000,mass:1222,aria:0.56,rotP:1,wf:0.48,cgH:0.46,cil:7.0,corsa:96,cMax:651,cGiri:3700,cBassi:0.80,cAlti:0.70,rpmMax:6500,fMot:0.18,nM:4,r1:2.20,r2:1.64,r3:1.28,r4:1.00,rFin:3.05,rRuota:0.335,rend:0.86,cambT:0.45,frizG:2300,jMot:0.30,jRuo:1.6,diffL:0.35,drive:'rwd'},
    fabbrica:{...BOTTI(0.65),springF:34000,springR:34000,arbF:30000,arbR:4000,dampF:3200,dampR:3200,clr:0.18,travF:0.19,travR:0.19,bsLF:0.06,bsLR:0.06,bsKF:100000,bsKR:100000,tGrip:1.08,tPeak:8.5,brkP:1.15,bias:0.66,camF:-0.8,camR:-1.0,convR:0.15,teMu:0.70},
    ovF:0.72,ovR:0.95,wid:1.72,col:'#13297c',acc:'#f4f2ec',roof:'#16171a',sh:0.60,cabL:0.90,cabH:0.32,cabX:-0.475,cabW:1.36,style:'bisciola',archi:[{fuori:.02,alto:.05},{fuori:.02,alto:.055}],
    pianta:[[1.86,.40],[1.80,.62],[1.62,.80],[1.35,.86],[.95,.86],[.45,.76],[0,.70],[-.45,.70],[-.80,.82],[-1.15,.90],[-1.50,.86],[-1.85,.73],[-2.03,.58],[-2.09,.40],[-2.09,-.40],[-2.03,-.58],[-1.85,-.73],[-1.50,-.86],[-1.15,-.90],[-.80,-.82],[-.45,-.70],[0,-.70],[.45,-.76],[.95,-.86],[1.35,-.86],[1.62,-.80],[1.80,-.62],[1.86,-.40]],
    sopra:[[1.85,0,-.266,-.03,'#f4f2ec'],[1.85,0,.03,.266,'#f4f2ec'],[-.90,-2.08,-.266,-.03,'#f4f2ec'],[-.90,-2.08,.03,.266,'#f4f2ec'],[-.06,-.11,-.56,.56,'#d3d7dc'],[-.52,-.80,-.42,-.14,'#f4f2ec'],[-.98,-1.03,-.48,-.08,'#d3d7dc'],[1.76,1.58,-.76,-.56,'#fff6d8'],[1.76,1.58,.56,.76,'#fff6d8'],[.30,-.55,-.80,-.71,'#d3d7dc'],[.30,-.55,.71,.80,'#d3d7dc'],[-1.98,-2.06,-.64,-.46,'#d8322b'],[-1.98,-2.06,.46,.64,'#d8322b']]},
};
/* AUTO IMPORTATE DAL BANCO DELLE PROPORZIONI (21 dicembre 2026). La forma arriva da un file (auto-importate/<chiave>/, la legge importate.js), la meccanica sta qui,
   scritta come quella delle auto speciali: set = cursori Auto, Motore, Cambio; fabbrica = assetto. Passo (L), sbalzi, larghezza e contorno 2D li ricava importate.js dal file;
   T = carreggiata VERA per la fisica (quella disegnata è più larga: ruote × 1,5). sh e cabH servono solo alla scatola della carrozzeria nel motore 3D (urti e ribaltamenti).
   motore = dove sta il motore, per il disegno del sotto: 'davanti', 'centrale' (dietro l'asse davanti o davanti a quello dietro), 'dietro'.
   Chiave = l'auto vera da cui viene il modello (campo «scheda» di modello.json, cioè di auto.json nel banco), così la meccanica resta anche cambiando il nome.
   Il NOME mostrato in pista e nel Garage è quello scelto nel banco (modello.json); name e nome qui sotto valgono solo se il file non ne ha uno.
   Fonti dei numeri veri: «Riferimenti auto/<chiave>/FONTI.md». */
export const SCHEDE_IMPORTATE={
  /* RX-7 FD (1992-2002): rotativo biturbo 13B-REW da 1,3 litri, 255 CV a 6.500 giri e 294 N·m a 5.000, limitatore a 8.000. 1.271 kg (USA), 50/50, Torsen.
     Fonti in «Riferimenti auto/rx7/FONTI.md». La massa comprende 75 kg di pilota. Il motore sta DIETRO l'asse anteriore (motore anteriore-centrale): da lì il 50/50.
     Stimati: baricentro, molle, barre, ammortizzatori, gomma (tGrip), freni.
     Aria TARATA sulla velocità massima vera (~250 km/h): dal Cx 0,31 × 1,77 m² stimati verrebbe 0,33 e nel gioco 274 km/h; con 0,44 fa 249 (misurato, tests/auto_nuove.py).
     È come se l'auto avesse Cx × superficie 0,73 m² invece di 0,55: ci stanno dentro radiatori, intercooler e resistenze che il solo Cx non conta */
  rx7:{name:'Mazzancolla',nome:'Mazzancolla Rotante',detto:'Un motore che gira invece di andare su e giù, due turbo e metà del peso per asse: leggera e affilata, ma se molli il gas in curva la coda ti sorpassa.',
    gomme:[[225,50,16],[225,50,16]],largaVera:1.76,L:2.425,T:1.46,motore:'centrale',      /* passo e carreggiata VERI per la fisica; il disegno tiene quelli del modello caricaturato */
    set:{mRuota:38,kPneu:240000,mass:1350,aria:0.44,rotP:1,wf:0.50,cgH:0.45,cil:2.6,corsa:80,cMax:294,cGiri:5000,cBassi:0.40,cAlti:0.72,rpmMax:8000,fMot:0.15,nM:5,r1:3.483,r2:2.015,r3:1.391,r4:1.000,r5:0.719,rFin:4.10,rRuota:0.31,rend:0.88,cambT:0.35,frizG:3000,jMot:0.08,jRuo:1.0,diffL:0.35,drive:'rwd'},
    fabbrica:{turbo:1,tuQ:0.41,tuGiri:1800,tuPien:3000,tuT:1.0,tuB:0.3,tuGiu:0.7,...VOCE_TURBO,tuPic:0.1,tu2:4500,tu2C:0.2,...BOTTI_TURBO,springF:40000,springR:38000,arbF:38000,arbR:4000,dampF:3800,dampR:3600,clr:0.18,travF:0.18,travR:0.18,estF:0.07,estR:0.07,bsLF:0.06,bsLR:0.06,bsKF:110000,bsKR:110000,tGrip:1.15,tPeak:7.5,brkP:1.5,bias:0.64,camF:-1,camR:-1.5,convR:0.25,teMu:0.72},
    /* 21 dicembre 2026, collaudo di Guido Stig approvato da Lorenzo: differenziale 50 → 35 % e convergenza dietro 0,10 → 0,25°: la coda non parte più a gas costante sopra i 120 km/h (50° → 3,7° a 140 km/h), resta viva al rilascio come la vera */
    col:'#b3122a',acc:'#16171a',sh:0.52,cabH:0.42},
  /* DELTA HF INTEGRALE EVOLUZIONE (1991), dal modello di madizon con la sua immagine (22 dicembre 2026, prima importata con la livrea dipinta).
     Meccanica: ancora quella della versione da rally Gruppo A 1992 (rapporti dalla scheda di omologazione FIA, massa con DUE persone a bordo), ereditata dalla Dieta Integrale,
     l'auto tolta dal gioco da Lorenzo il 23 dicembre 2026. Non ancora riscritta per la stradale: è da fare con Pininfecoladipatate (regola 14).
     Suoi sono passo e carreggiata, quelli veri della stradale (FONTI.md: 2,48 e 1,50); niente alettone (alaF, alaR a zero: il modello non ce l'ha) */
  /* TURBO DELLE DUE, 27 dicembre 2026: Lorenzo, dopo averle guidate, «il ritardo di risposta non si sente praticamente» e 0,8 bar «sono un po' pochi». Pressioni vere: Delta Gruppo A fino a 1,8 bar,
     RX-7 0,69. Tempi di carica e scarico stimati, scelti a orecchio di guida: la ventola ora si svuota tra una curva e l'altra.
     Delizia: Lorenzo vuole «quella legnata che quasi ti fa perdere il controllo alle marce basse». Il ritardo lungo la uccide: provati 3 s, la pressione saliva piano e la botta si spegneva mentre arrivava.
     Quindi vuoto corto e arrivo violento; lo scarico a 1,2 s perché a ogni cambiata la ventola perdeva un terzo dei giri e tra prima e seconda non si caricava mai.
     Poi (stessa sera) coppia massima 535 → 480 e quota del turbo 0,64 → 0,66: a turbo scarico restano 163 N·m invece di 193, così il vuoto si sente e lo 0-100 non è più da 3,65 s */
  delta:{name:'Delizia',nome:'Delizia Integrale',detto:'Trazione integrale e turbo: asfalto, terra, dossi, digerisce tutto. Il colore si cambia, vetri e fari restano dipinti.',
    gomme:[[205,50,15],[205,50,15]],largaVera:1.77,L:2.48,T:1.50,motore:'davanti',
    set:{mRuota:36,kPneu:230000,mass:1250,aria:0.52,rotP:1,aeroE:3,wf:0.56,cgH:0.48,cil:2.0,corsa:90,cMax:480,cGiri:4000,cBassi:0.40,cAlti:0.50,rpmMax:7500,fMot:0.18,nM:6,r1:3.18,r2:2.46,r3:1.88,r4:1.47,r5:1.24,r6:1.04,rFin:4.10,rRuota:0.315,rend:0.82,cambT:0.25,frizG:4500,jMot:0.12,jRuo:1.1,diffL:0.50,drive:'awd',awdF:0.47},
    fabbrica:{turbo:1,tuQ:0.66,tuGiri:3000,tuPien:4500,tuT:1.2,tuB:1,tuGiu:1.2,...VOCE_TURBO,tuPic:1,...BOTTI_TURBO,springF:34000,springR:30000,arbF:36000,arbR:3000,dampF:4000,dampR:3700,clr:0.18,travF:0.30,travR:0.30,bsLF:0.10,bsLR:0.10,bsKF:120000,bsKR:120000,tGrip:1.25,tPeak:8,brkP:1.6,bias:0.82,camF:-1.5,camR:-1,teMu:0.92,tePk:1.6,alaF:0,alaR:0},      /* altezza da terra 0,18 come la ricetta Micro Machines del banco: con quella da rally, 0,28, sembrava sui trampoli */
    col:'#efe4cc',acc:'#16171a',sh:0.72,cabH:0.54},      /* crema mascarpone: il fondo della livrea «Tiramisù Racing» (22 dicembre 2026) */
};
/* la carrozzeria segue passo e carreggiata dei cursori: sbalzi e stile restano quelli del modello */
/* dT = quanto la carreggiata del cursore si scosta da quella del modello: con le ruote vere sposta in fuori la faccia interna della gomma, come allarga la scocca */
export const CAR=()=>{ const C=CARS[P.car]||CARS.classica; return {...C, L:P.wb, T:P.tr, wid:C.wid+(P.tr-C.T), dT:P.tr-C.T, alaF:P.alaF, alaR:P.alaR}; };
/* quando il modello 3D va ricostruito: cambia il modello, il passo, la carreggiata o, sulle auto che hanno le ali disegnate (ali:true), la loro inclinazione */
export const chiaveForma=()=>P.car+'|'+P.wb+'|'+P.tr+(CARS[P.car]&&CARS[P.car].ali?'|'+P.alaF+'|'+P.alaR:'');
export const carPreset=k=>{ const C=CARS[k]; return {car:k, wb:C.L, tr:C.T, izz:DEF.izz, ...Object.fromEntries([...RES_KEYS,...MOT_KEYS].map(q=>[q,DEF[q]])), ...C.set}; };
/* ASSETTO DI FABBRICA delle auto speciali. Chiavi dell'assetto che un'auto può decidere: niente aiuti alla guida, quelli li sceglie chi guida.
   tSlide e tDrop (come la gomma molla) e il grip dietro vengono invece dallo stile di guida che hai scelto, riconosciuto dal grip davanti muF */
export const larghe=k=>CARS[k]&&CARS[k].larghe||1, conLarghe=(muR,k)=>larghe(k)===1?muR:Math.round(muR*larghe(k)*1e4)/1e4;
/* lo stile di guida per l'auto che stai guidando: uguale per tutte, tranne chi ha le gomme dietro più larghe */
export const stile=n=>({...STYLES[n],muR:conLarghe(STYLES[n].muR,P.car),...conGomma({tSlide:STYLES[n].tSlide,tDrop:STYLES[n].tDrop})});
/* i valori di un modello di guida per l'auto che stai guidando, e quale modello corrisponde ai cursori di adesso (null = regolati a mano) */
export const guidaVal=n=>{ const {detto,...v}=GUIDE[n]; return {...v,muR:conLarghe(v.muR,P.car),...conGomma({tSlide:v.tSlide,tDrop:v.tDrop})}; };
export const guidaAttiva=()=>Object.keys(GUIDE).find(n=>{ const v=guidaVal(n); return Object.keys(v).every(k=>Math.abs(P[k]-v[k])<1e-6); })||null;
/* il turbo è motore, ma sta tra le chiavi dell'assetto perché così si salva di serie auto per auto, come le molle */
export const TURBO_KEYS=['turbo','tuQ','tuGiri','tuPien','tuT','tuB','tuGiu','tuFis','tuHz','tuSpo','tuAr','tuPa','tuMe','tuNo','tuInt','tuTon','tuPie','tuSof','tuNota','tuDur','tuSfa','tuSfaHz','tuPic','tu2','tu2C'];
export const SUONO_KEYS=['gVol','gNota','gDa','gRon'];
export const VOCE_KEYS=Object.keys(VOCE_TURBO);
export const SCOPPI_KEYS=['scQ','scF','scSec','scRit','scCor','scRaf','scOgni'];
export const FAB_KEYS=['springF','springR','arbF','arbR','dampF','dampR','clrF','clrR','travF','travR','estF','estR','bsLF','bsLR','bsKF','bsKR','tGrip','tPeak','brkP','bias','camF','camR','recF','recR','convF','convR','ack','tWet','tRot','teMu','tePk','alaF','alaR',...TURBO_KEYS,...SCOPPI_KEYS,...SUONO_KEYS];
export const CHIAVI_GIOCO=Object.keys(DEF).filter(k=>typeof DEF[k]==='number'&&k!=='surface'&&!CAR_KEYS.includes(k)&&!FAB_KEYS.includes(k)&&!CHIAVI_GUIDA.includes(k));
export const BASE_GIOCO=Object.fromEntries(CHIAVI_GIOCO.map(k=>[k,DEF[k]]));
/* l'assetto di serie che Lorenzo ha salvato dal gioco (assetti_serie.js) prende il posto di quello scritto qui sopra; quello scritto resta in fabbricaCodice */
/* 'base' = Classica, Corta e Lunga, che non hanno un assetto loro: il loro di serie è quello di partenza del gioco, cioè DEF (dal 22 dicembre 2026 si salva anche questo).
   Le auto speciali che non scrivono una chiave usano BASE_ASSETTO, non DEF: cambiare la base non le tocca di nascosto. */
export const BASE_ASSETTO=Object.fromEntries(FAB_KEYS.map(k=>[k,DEF[k]]));
/* DAVANTI E DIETRO SEPARATI (24 dicembre 2026). Fino ad allora altezza da terra (clr) ed estensione degli ammortizzatori (ammEst) erano un valore solo: chi ha
   salvato prima ha quelli, e valgono per tutti e due gli assali. Le chiavi vecchie non si tolgono: clr nelle schede delle auto serve ancora a disegnare la carrozzeria */
export const separa=o=>{ if(o) for(const [k,a,b] of [['clr','clrF','clrR'],['ammEst','ammEF','ammER']]) if(typeof o[k]==='number') for(const q of [a,b]) if(!(q in o)) o[q]=o[k]; return o; };
for(const C of [...Object.values(CARS),...Object.values(SCHEDE_IMPORTATE)]) separa(C.fabbrica);
/* QUANTO È ALTO DAVVERO IL BARICENTRO. cgH è l'altezza con l'auto alta da terra come l'ha fatta la fabbrica. Se la abbassi scende anche lui, della stessa misura: è il motivo
   principale per cui si abbassa un'auto, perché con il baricentro basso passa meno peso da una ruota all'altra. Davanti e dietro contano per quanto peso portano
   (il baricentro sta più vicino all'assale più carico). Il riferimento è la scheda scritta nel codice, non l'assetto salvato di serie: se no salvando un'auto
   abbassata il baricentro tornerebbe su. Con le altezze di scheda la differenza è zero esatto. Mai sotto i 5 cm, il minimo del cursore */
export function altBar(){ const C=CARS[P.car], s=C&&(C.fabbricaCodice||C.fabbrica)||BASE_ASSETTO, f=s.clrF??BASE_ASSETTO.clrF, r=s.clrR??BASE_ASSETTO.clrR;
  return Math.max(0.05,P.cgH+P.wf*(P.clrF-f)+(1-P.wf)*(P.clrR-r)); }
export function metteSerie(k,valori){ valori=valori&&separa({...valori}); if(k==='base'){ for(const q of FAB_KEYS) DEF[q]=valori&&Number.isFinite(valori[q])?valori[q]:BASE_ASSETTO[q]; return; } const C=CARS[k]; if(!C||!C.fabbrica) return; C.fabbricaCodice=C.fabbricaCodice||{...C.fabbrica};
  C.fabbrica=valori?{...C.fabbricaCodice,...Object.fromEntries(FAB_KEYS.filter(q=>Number.isFinite(valori[q])).map(q=>[q,valori[q]]))}:{...C.fabbricaCodice};
  if(valori) C.fabbrica.clr=(C.fabbrica.clrF+C.fabbrica.clrR)/2; }      /* la carrozzeria si disegna attorno all'altezza di serie */
for(const [k,v] of Object.entries(ASSETTI_SERIE)) metteSerie(k,v&&v.valori);
if(ASSETTI_SERIE.base) for(const q of FAB_KEYS) P[q]=DEF[q];
export function fabbrica(k,muF=DEF.muF){ const C=CARS[k]; if(!C||!C.fabbrica) return null; const s=Object.values(STYLES).find(s=>Math.abs(s.muF-muF)<1e-6);
  const {clr,ammEst,...F}=C.fabbrica;      /* le due chiavi vecchie servono solo al disegno: nei parametri dell'auto ci vanno quelle separate davanti e dietro */
  return {...BASE_ASSETTO, gomma:gommaSerie(k), tWet:GOMME[gommaSerie(k)].tWet, tRot:GOMME[gommaSerie(k)].tRot, ...SUONO_GOMME[gommaSerie(k)], ...F, ...(s?{muF:s.muF,muR:conLarghe(s.muR,k),tSlide:s.tSlide,tDrop:s.tDrop}:{})}; }

export const DT = 1/240;                          // passo fisso della simulazione

export const D2R=Math.PI/180;
/* Curva della gomma, a tre parametri leggibili (forza laterale / forza massima, in funzione della deriva):
   - fino al picco sale come un quarto di sinusoide: più il picco è vicino, più la gomma è "pronta"
   - dopo il picco scende verso l'aderenza in strisciamento, con una curva esponenziale:
     "distacco" piccolo = crolla di colpo (slick), grande = cala piano (gomma stradale) */
/* terra=true: stessa curva, con il picco più lontano e lo strisciamento della terra battuta */
export function tyre(alpha,terra){
  const x=Math.abs(alpha), ap=P.tPeak*D2R*(terra?P.tePk:1), tSlide=terra?P.teSl:P.tSlide;
  const f = x<=ap ? Math.sin(Math.PI/2*x/ap) : tSlide+(1-tSlide)*Math.exp(-(x-ap)/(P.tDrop*D2R));
  return alpha<0?-f:f;
}
/* CAMBER: cosa cambia per la gomma quando la ruota pende. gr = gradi di inclinazione, lato = quanto sta tirando di lato (−1…1, stesso verso di gr).
   - se pende VERSO il centro della curva l'impronta si appoggia meglio: il grip di lato sale, fino a +3% a 2,5 gradi, poi cala
   - se pende in fuori, o se l'auto va dritta, l'impronta si restringe e il grip cala col quadrato dell'angolo (−4% a 3 gradi in frenata dritta)
   Sono stime ragionevoli per una gomma stradale sportiva, non misure: per questo c'è il cursore "Quanto la gomma sente il camber" */
export const gripCamber=(gr,lato)=>Math.max(0.4,1+P.camS*(0.024*gr*lato-0.0048*gr*gr));
export const SPINTA_CAMBER=0.1;      // una ruota che pende tira da quella parte, come una moto in piega: 1 grado di camber vale 0,1 gradi di deriva
/* TIPI DI GOMMA (24 dicembre 2026, scelti con Lorenzo). Sono MOLTIPLICATORI sulla gomma di serie dell'auto, non valori fissi: così una Due Cavilli con le slick
   resta una Due Cavilli. Montandone una si muovono i cursori che si vedono: grip, picco, strisciamento, distacco, terra, bagnato.
   L'ordine di grip viene da misure pubblicate (ricerche/2026-12-24_gomme_fonti.md); i valori precisi sono stime. Slick e semi-slick sono più dolci della prima proposta (Lorenzo:
   «va bene che sgancino di colpo e dopo siano più scivolose, ma non troppissimo»). La tassellata molla piano ed è l'unica che guadagna sulla terra.
   Bagnato: conta tGrip × tWet, non tWet da solo (Guido, 24 dicembre: con 0,93 e 0,75 la semi-slick batteva la stradale). Così: stradale 1, semi 0,94, tassellata 0,92, slick 0,78.
   Ogni auto ha il suo tipo di serie (gomma: in CARS, se manca è stradale) e con quello i suoi numeri NON cambiano: contano i rapporti tra un tipo e l'altro */
/* tRot: la tassellata a 1,3 è una scelta provvisoria (miste misurate +13-15 %, da fango nessuna prova seria: si legge da +25 a +100 %). Semi-slick e slick a 1 perché non ho trovato dati */
export const GOMME={
  stradale:{nome:'Stradale',  tGrip:1,   tPeak:1,   tSlide:1,   tDrop:1,   teMu:1,   tWet:1,   tRot:1,   detto:'avvisa prima di mollare e va bene ovunque'},
  semi:    {nome:'Semi-slick',tGrip:1.10,tPeak:.90, tSlide:.975,tDrop:.72, teMu:.85, tWet:.85, tRot:1,   detto:'tiene di più e risponde prima, avvisa un po\' meno'},
  slick:   {nome:'Slick',     tGrip:1.20,tPeak:.80, tSlide:.945,tDrop:.52, teMu:.70, tWet:.65, tRot:1,   detto:'tiene moltissimo sull\'asciutto, poi molla in fretta; sul bagnato e sulla terra è un guaio'},
  terra:   {nome:'Tassellata',tGrip:.88, tPeak:1.30,tSlide:1.02,tDrop:1.2, teMu:1.30,tWet:1.05,tRot:1.3, detto:'morbida e tollerante sull\'asfalto, morde sulla terra'},
};
/* LA VOCE DI OGNI GOMMA. Dalle fonti (ricerche/2026-12-24_gomme_fonti.md, F10 ed E5): al limite fanno rumore tutte, perché il gommino aggancia e molla; la scolpita ne fa di più, i tasselli
   scattano quando mollano; la slick fa lo stesso ma si sente meno; tasselli grandi = rotolamento più grave. Frequenze misurate slick contro scolpita non ne ho trovate: i numeri sono stime, a orecchio decide Lorenzo.
   La stradale è lo stridio di prima, tale e quale. Il ronzio invece è un conto: giri della ruota al secondo × 20 tasselli, quelli disegnati in gomme.js */
export const SUONO_GOMME={
  stradale:{gVol:1,   gNota:1,   gDa:0,    gRon:0},
  semi:    {gVol:.80, gNota:.90, gDa:.07,  gRon:0},
  slick:   {gVol:.55, gNota:.78, gDa:.14,  gRon:0},
  terra:   {gVol:.90, gNota:.70, gDa:-.04, gRon:1},
};
export const KG=['tGrip','tPeak','tSlide','tDrop','teMu','tWet','tRot'], TETTO={tSlide:.97,tDrop:35,teMu:1.1,tWet:1.25};
export const gommaSerie=k=>CARS[k]&&CARS[k].gomma||'stradale';
const rapporto=(k,car,tipo)=>GOMME[tipo][k]/GOMME[gommaSerie(car)][k];
/* la voce non si moltiplica, si cambia: dove c'è quella del tipo «da» si mette quella del tipo «a»; un cursore spostato a mano resta com'è */
const suona=(o,da,a)=>{ for(const k of SUONO_KEYS) if(k in o&&Math.abs(o[k]-SUONO_GOMME[da][k])<1e-9) o[k]=SUONO_GOMME[a][k]; };
/* da valori di serie a valori con la gomma montata. Con quella di serie non tocca niente, nemmeno l'ultima cifra */
export function conGomma(v,car=P.car,tipo=P.gomma){ if(tipo===gommaSerie(car)||!GOMME[tipo]) return v; const o={...v};
  for(const k of KG) if(k in v){ const x=v[k]*rapporto(k,car,tipo); o[k]=Math.round(Math.min(x,Math.max(TETTO[k]??Infinity,v[k]))*1e3)/1e3; }
  suona(o,gommaSerie(car),tipo); return o; }
/* il contrario: quanto varrebbero con la gomma di serie. Serve a «Salva di serie», se no salvando con le slick montate l'auto le avrebbe contate due volte. serie = i valori di partenza */
export function senzaGomma(v,serie,car=P.car,tipo=P.gomma){ if(tipo===gommaSerie(car)||!GOMME[tipo]) return v; const o={...v}, m=conGomma(serie,car,tipo);
  for(const k of KG) if(k in v) o[k]=Math.abs(v[k]-m[k])<1e-9?serie[k]:Math.round(v[k]/rapporto(k,car,tipo)*1e3)/1e3;
  suona(o,tipo,gommaSerie(car)); return o; }
/* i sei valori che un tipo di gomma dà all'auto di adesso, e il montaggio vero e proprio */
export function valoriGomma(tipo){ const s=fabbrica(P.car,P.muF)||DEF, g=guidaAttiva(), st=g?GUIDE[g]:Object.values(STYLES).find(q=>Math.abs(q.muF-P.muF)<1e-6)||DEF;
  return conGomma({...Object.fromEntries([...KG,...SUONO_KEYS].map(k=>[k,s[k]??DEF[k]])),tSlide:st.tSlide,tDrop:st.tDrop},P.car,tipo); }
export function mettiGomma(tipo){ if(!GOMME[tipo]) return; const v=valoriGomma(tipo); P.gomma=tipo; Object.assign(P,v); }
/* il fondo per la gomma: asciutto 1; bagnato e ghiaccio il loro grip, per quanto se la cava lì questa gomma */
export const fondo=()=>P.surface<1?P.surface*P.tWet:P.surface;

/* =====================================================================
   COLPI SOTTO L'AUTO: da quale velocità verticale (m/s) scatta ogni livello
   Conta la velocità con cui si arriva al contatto, perché l'energia da smaltire è ½·m·v²: velocità doppia = botta quadrupla.
   Misurate sul salto: a 25 cm da terra 85 km/h → 0,8 m/s di fondocorsa; 100 → 2,3; 120 → 4,4 (e 2,7 di sottoscocca); 140 → 6,6.
   - fondocorsa (tampone di gomma): 5 livelli
   - sottoscocca (lamiera sull'asfalto): 3 livelli, sempre più forte di qualsiasi fondocorsa. Lo stesso livello decide le scintille.
   ===================================================================== */
export const URTI={ fondocorsa:[0,1,2,3.5,6], sottoscocca:[0,1.5,4] };
export const livello=(v,soglie)=>{ let n=0; for(const s of soglie) if(v>s) n++; return n; };   // 0 = nessun colpo
