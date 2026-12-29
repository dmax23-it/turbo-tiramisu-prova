import * as T from '../vendor/three.module.js';      // Three.js r187, copia locale: il 3D funziona anche senza internet
import { pronti } from './cruscotto.js';
import { targhetta } from './targhette.js';
import { vernice } from './vernice.js';
import { stato, G3, $, ganci } from './stato.js';
import { P, CAR, chiaveForma, D2R, cedimento, altBar } from './parametri.js';
import { PISTA, WALL, HALF, KERBW, GRASSW, CL, N, TAN, RL, minX, minY, maxX, maxY, MPX, MW, MH, TMAP, FONDI, CASE, mezza, GRASS, GRAVEL, terrainAt } from './pista.js';
import { HmR, HbDis, Hm, Hall } from './terreno.js';
import { lap } from './cronometro.js';
import { car, tel, skids, input, angoloRuota, TUA, conAuto } from './fisica.js';
import { gara, GARA, inGara } from './gara.js';
import { linea, livelliLinea } from './assistenza.js';
import {bordi,scarichi, lucida, finestrini, satinati, fotoCielo, buttaFoto } from './lucido.js';
import { costruisciAuto, dimenticaCielo, tingiCielo } from './carrozzeria.js';
import { usaV2 } from './forme2.js';
import { inciampo, schedaVia, schedaTornata } from './rete.js';
import { cerchioDi } from './cerchi.js';
import { MOSSA } from './gomme.js';
import { quantoVelo } from './velo.js';
import { SUOLO, vestiSuolo } from './suolo.js';
import { stendiBordi, stendiGhiaccio, GELO, rialzo, postiGomme } from './bordi.js';
import { aZone, piantaBosco, casa } from './alberi.js';
import { creaPaesaggio, tiraOra, luogoOra, rifinita, VOLANTI, ciuffi } from './paesaggio.js';
import { disegnaConAlone, dimenticaBagliore } from './bagliore.js';
import { vestiLivrea, NUMERI, OPACO, STILI_LIVREA } from './livrea.js';
import { creaOmbreRuote } from './ombreruote.js';
import { creaRuote } from './ruote3d.js';
import { creaBuche, affondo, FONDE } from './buche3d.js';
import { solchi, SOLCHI, molle, affondaMolle } from './solchi3d.js';
import { VISTE_BASSE, bassa, telecameraGuida } from './telecamera.js';
import { cones, cam, tile, speck, makePAT, AMB, BOARDS, CARTELLO, drawTrack, SPARKS, PUFF, MAXPUFF, aspetto, batuffolo, ZOLLE, MAXZOLLE, DETRITI, tintaSolco, zoomV, showG, showA, neroSegno, PIAZZ, dipingiPiazzola, scalaNomi, punteSolchi } from './vista2d.js';

/* =====================================================================
   VISTA 3D (Three.js)
   La fisica non cambia: qui si DISEGNA soltanto quello che la fisica ha calcolato.
   Coordinate: fisica (x verso est, y verso nord) → Three.js (X = x, Z = −y, Y = in alto)
   ===================================================================== */

const tmapAt=(x,y)=>{const ix=((x-minX)*MPX)|0, iy=((maxY-y)*MPX)|0; return (ix<0||iy<0||ix>=MW||iy>=MH)?WALL:TMAP[iy*MW+ix];};
const MEZZODI=new T.Vector3(-80,160,60), SOLE=MEZZODI.clone(), SX=new T.Vector3(), SU=new T.Vector3();      // da dove arriva il sole, e i due assi della mappa delle ombre
const PASSO_GOMME=1.25;      // m tra una gomma e l'altra della barriera (larghe 1 m). Erano ogni 2 m, ma sotto c'era una striscia dipinta: da sole devono leggersi come un muro
const CODA=4;      // punti per ogni scintilla 3D
function rnd(seed){ return ()=>{ seed=(seed*16807)%2147483647; return (seed-1)/2147483646; }; }   // casuale ma ripetibile

/* LUCE E OMBRE, regolabili dal pannello (sezione Vista).
   - luminosita: quanto è aperto il "diaframma". La curva finale (tone mapping) comprime i toni chiari come una pellicola: si può dare più sole senza bruciare i bianchi
   - contrasto: quanta luce arriva dal sole e quanta dal cielo. Il totale resta uguale: più sole = ombre più scure e volumi più leggibili
   - calore: sole giallo e ombre azzurre. All'ombra arriva solo la luce del cielo, per questo nella realtà le ombre sono fredde
   - contatto: macchie scure sfumate sotto auto, alberi e gomme. Dove due cose si toccano la luce non entra: senza, gli oggetti sembrano galleggiare
   - gommaCede: quanto si vede la gomma che si schiaccia sotto il carico. 1 = i millimetri veri della fisica, sopra li ingrandisce. A 0 com'era prima (26 dicembre 2026): tonda da ferma, e sollevata da terra quando si scarica
   - gommaPiega: in curva l'appoggio scappa di lato, sotto il cerchio (spanciate, più sotto). gommaSalto: atterrando la gomma si apre dai due lati. 1 = la misura delle foto viste da Lorenzo (29 dicembre 2026), fino a 3.
     Se almeno uno è acceso la ruota non affonda più oltre il 6-10 % del raggio. Tutti e due a 0 = com'era prima: tonda e tagliata dall'asfalto
   - ombraTerra: quanto l'ombra del sole parte attaccata all'oggetto. A 0 com'era prima (26 dicembre 2026): cominciava circa mezzo metro più in là, e sotto l'auto passava luce
   - riflessi: quanto vernice, vetri e cerchi dell'auto rispecchiano il cielo (carrozzeria.js). A 0 l'auto è opaca
   - verniceLucida: il trasparente sopra il colore (lucido.js), con l'orizzonte che scorre sulle fiancate. A 0 la vernice opaca di prima
   - vetriCielo: i finestrini riflettono il cielo vero della pista (una foto rifatta quando cambiano pista o ora, lucido.js). A 0 il vetro di prima
   - cerchiSatinati: la ruvidezza dei cerchi (lucido.js): bassa = cromo, alta = satinato. A 0 i cerchi di prima
   - verdeOra: di pomeriggio e al tramonto erba e alberi scaldano verso l'oliva. A 0 il verde di sempre
   - soleOra: di pomeriggio e al tramonto il sole è più arancio, su tutto: strada, auto e cordoli. A 0 il sole di prima
   - riflessiOra: quanto quel cielo riflesso prende i colori dell'ora scelta. A 0 è sempre mezzogiorno, com'era prima: al tramonto vetri e cerchi restavano azzurri
   - grana, macchie, gommata: il suolo (suolo.js). Granelli fini, chiazze larghe, e la striscia scura di gomma sulla traiettoria
   - riflessoAsfalto, granaRiflesso: quanto l'asfalto visto di striscio riflette orizzonte e sole (suolo.js), e quanta grana resta in quel riflesso. A 0 il primo, asfalto opaco com'era prima (26 dicembre 2026)
   - latifoglie, varieta: gli alberi (alberi.js). Quanti non sono pini, e quanto sono diversi uno dall'altro
   - adesivi: quanto sono opachi strisce, numeri e particolari dipinti delle livree rispetto alla vernice (0 = lucidi uguali). Vale anche per le immagini delle auto importate
   - livrea: Merenders e Porchetta (livrea.js). 0 = come prima, 1 = un'immagine dipinta per auto (scelta di Lorenzo, 19 dicembre 2026), 2 = un foglio unico per tutte le auto della scena.
     Le auto importate con la loro immagine la tengono sempre: lì l'immagine fa vetri e fari
   - segniMorbidi: quanto sfumano ai lati i segni neri delle gomme. A 0 bordo netto, com'era prima
   - segniTrama: righine lungo il segno e chiazze più chiare e più scure, come la gomma depositata a strappi. A 0 nero uniforme, com'era prima (20 dicembre 2026)
   - detriti: su tutte le piste col paesaggio. vissuto, ciuffi, bagliore: solo sulle «rifinite» (per ora l'Originale). Rappezzi, giunti, crepe e bordi sporchi (suolo.js); ciuffi d'erba lungo l'asfalto e volanti: UFO e salami (paesaggio.js);
     polvere, zolle e sassi alzati dalle ruote (vista2d.js); alone attorno a sole, stop, scintille e UFO (bagliore.js, solo a qualità alta e con la telecamera bassa). A 0 com'era prima
   - ruoteVeloci: quanto le razze si sfumano in un disco quando la ruota va forte (velo.js). A 0 razze sempre nette, com'era prima: a certe velocità sembrano ferme
   - effettiReplay: nel replay fumo, schizzi, scintille e segni neri rinascono dai numeri registrati (replay.js). A 0 come prima: niente fumo né scintille, segni della guida tutti già a terra */
export const LUCE={luminosita:1.06, contrasto:0.72, calore:0.3, contatto:0.5, riflessi:0.5, grana:0.5, macchie:0.5, gommata:0.5, latifoglie:0.25, varieta:0.5, livrea:1, adesivi:0.6, segniMorbidi:0.5, segniTrama:0.6, ombraReplay:1, effettiReplay:1, cordoli:0.08, ghiaccio:0.7, vissuto:0.7, ciuffi:0.7, detriti:0.7, bagliore:0.5, volanti:1, ruoteVeloci:1, ombraTerra:1, riflessiOra:1, riflessoAsfalto:0.35, granaRiflesso:1, gommaCede:1.5, gommaPiega:1, gommaSalto:1, verniceLucida:1, vetriCielo:1, cerchiSatinati:.30, verdeOra:.6, soleOra:.4, buche:0.5, solchi:3, solchiFondi:.6};
/* CURVA DEI TONI. Lo schermo arriva a 1, la luce al sole anche a 1,5: senza curva i chiari si tagliano e diventano macchie piatte. Fino a 0,7 non tocco nulla,
   sopra comprimo in modo morbido, in parte un colore primario alla volta (da solo fa virare la sabbia al verde) e in parte tutti insieme (da solo fa virare il giallo all'arancio). Le curve già pronte di Three.js qui andavano male: Neutral chiudeva gli scuri
   (asfalto quasi nero), ACES sbiadiva il giallo dell'auto */
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',
  'vec3 CustomToneMapping( vec3 color ) { color*=toneMappingExposure; float m=max(color.r,max(color.g,color.b)); vec3 c=mix(color,1.-.09/max(color-.4,.001),step(.7,color)); return m>.7?mix(color*(1.-.09/(m-.4))/m,c,.6):c; }');
/* VERDE DELL'ORA. La luce moltiplica il colore che trova: toglie, non aggiunge. I nostri verdi hanno pochissimo rosso e sotto il sole arancio restano verdi, mentre una foglia vera va verso l'oliva.
   Qui il calore che manca si aggiunge alla luce ricevuta, in proporzione a quanto il colore è verde: strada, legno e scritte restano come sono. Vale per tutti i materiali opachi del paesaggio (Lambert);
   le auto (Standard) non passano di qui. I tre numeri stanno in un Float32Array apposta: Three.js copia i vettori per ogni materiale, un array così invece resta uno solo per tutti */
const VERDE=new Float32Array([1,1,1]); T.ShaderLib.lambert.uniforms.uTinta={value:VERDE};
T.ShaderLib.lambert.fragmentShader=T.ShaderLib.lambert.fragmentShader.replace('uniform vec3 diffuse;','uniform vec3 diffuse;\nuniform vec3 uTinta;').replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
{ vec3 q=mix(vec3(1.),uTinta,clamp(1.8*(diffuseColor.g-max(diffuseColor.r,diffuseColor.b))/max(diffuseColor.g,.001),0.,1.)); reflectedLight.directDiffuse*=q; reflectedLight.indirectDiffuse*=q; }`);
const TINTE={Pomeriggio:{verde:[1.16,.95,.86],sole:0xffc873},Tramonto:{verde:[1.45,.84,.66],sole:0xff9445}};      // a cursore 1: quanto cambia il verde, e il colore verso cui va il sole
/* gradi = altezza del sole sull'orizzonte (niente = quella di sempre, 58°). Cambia l'ombra, non da che parte viene */
function puntaSole(gradi){ SOLE.copy(MEZZODI); if(gradi){ const e=gradi*Math.PI/180, l=MEZZODI.length(), k=l*Math.cos(e)/Math.hypot(MEZZODI.x,MEZZODI.z); SOLE.set(MEZZODI.x*k,l*Math.sin(e),MEZZODI.z*k); }
  SX.set(0,1,0).cross(SOLE).normalize(); SU.copy(SOLE).cross(SX).normalize(); }
puntaSole();
/* ORA DEL GIORNO (paesaggio.js): sceglie l'ora, veste cielo e foschia, poi la luce. Senza paesaggio resta la luce di sempre */
export function oraUI3D(){ if(!G3.ok) return; const O=G3.paesaggio?tiraOra():null; G3.ora=O; if(O) G3.paesaggio.metti(O); puntaSole(O&&O.el); G3.sunO=0; luceUI3D(); }
export function luceUI3D(){
  if(!G3.ok) return; const tot=1.87*Math.PI, k=LUCE.calore;
  G3.R.toneMappingExposure=LUCE.luminosita;
  G3.sun.intensity=tot*LUCE.contrasto; G3.sun.color.set(0xffffff).lerp(new T.Color(0xffd9a0),k);
  G3.cielo.intensity=tot*(1-LUCE.contrasto); G3.cielo.color.set(0xeaf3ff).lerp(new T.Color(0xa8ccff),k);
  if(G3.ora&&G3.ora.luce){ const [s,fs,c,fc]=G3.ora.luce; G3.sun.color.set(s); G3.sun.intensity*=fs; G3.cielo.color.set(c); G3.cielo.intensity*=fc; }
  { const t=G3.ora&&TINTE[G3.ora.nome], q=t?LUCE.verdeOra:0; for(let i=0;i<3;i++){ const d=t?t.verde[i]-1:0; VERDE[i]=1+q*d; SUOLO.tinta[i]=1+q*d*(i?1.15:1.5); }      /* l'erba è più satura degli alberi: si scalda di più */
    if(t) G3.sun.color.lerp(new T.Color(t.sole),LUCE.soleOra); const k=t?q+'/'+LUCE.soleOra:''; if(G3.tinte!==k){ G3.tinte=k; buttaFoto(); } }      // la foto nei finestrini va rifatta coi colori nuovi
       // i cursori contano lo stesso: l'ora moltiplica
  for(const m of G3.contatti){ m.material.opacity=LUCE.contatto*m.userData.forza; m.visible=LUCE.contatto>0; }
  for(const k of ['grana','macchie','gommata']) SUOLO[k].value=LUCE[k]; FONDE.quanto=LUCE.buche; SOLCHI.modo=LUCE.solchi|0; SOLCHI.fondi=LUCE.solchiFondi; DETRITI.solchi=SOLCHI.modo;
  /* il colore riflesso è l'orizzonte dell'ora, un po' ingrigito: l'asfalto non è uno specchio. Senza paesaggio il cielo è una tinta piatta e satura, e va ingrigito molto di più: se no la strada diventa azzurra */
  { const O=G3.ora, c=SUOLO.orizzonte.value; SUOLO.riflesso.value=LUCE.riflessoAsfalto; SUOLO.granaRif.value=LUCE.granaRiflesso; SUOLO.buche.value=O?0:1;
    c.set(O?O.cielo.basso:0x58abe2).lerp(new T.Color(O?O.cielo.alto:0x58abe2),.25); const g=.3*c.r+.6*c.g+.1*c.b; c.lerp(new T.Color(g,g,g),O?.35:.8); }
  { const si=rifinita(); SUOLO.vissuto.value=si?LUCE.vissuto:0; DETRITI.q=luogoOra()?LUCE.detriti:0; VOLANTI.si=LUCE.volanti>0; if(G3.ciuffi) G3.ciuffi.quanti(LUCE.ciuffi); if(G3.fumo){ const u=G3.fumo.material.uniforms; u.volume.value=si?1:0; u.luce.value.set(0xffffff); if(si&&G3.ora&&G3.ora.luce) u.luce.value.lerp(new T.Color(G3.ora.luce[0]),.55); } }
  GELO.forza.value=LUCE.ghiaccio; GELO.sole.value.copy(SOLE); GELO.tinta.value.copy(G3.sun.color); GELO.cielo.value.set(0x58abe2);
  bordoSegni();      // i bordi dei segni cambiano subito anche su quelli già a terra; la larghezza solo sui nuovi
  G3.bosco.vesti(LUCE.latifoglie,LUCE.varieta);
  { const mats=[G3.carM,...G3.rivali.map(r=>r.M)].flatMap(M=>M.riflettono).concat(G3.ruote.mats), O=G3.ora, q=O?LUCE.riflessiOra:0, chiave=q?O.nome+q:'';
    /* il cielo riflesso si rifà solo quando cambiano ora, pista o cursore: qualche centesimo di secondo una volta, niente a ogni fotogramma */
    if((G3.cieloAuto||'')!==chiave){ G3.cieloAuto=chiave; tingiCielo(G3.R,q?O:null,q,mats); }
    for(const m of mats) m.envMapIntensity=2*LUCE.riflessi*m.userData.riflesso;
    if(LUCE.vetriCielo){ const d=G3.decor?G3.decor.children.map(o=>[o,o.visible]):[]; for(const [o] of d) o.visible=o===G3.bosco; try{ fotoCielo(G3.R,G3.S,G3.paesaggio,O,new T.Vector3(G3.cx,12,-G3.cy),[G3.decor]); } finally{ for(const [o,v] of d) o.visible=v; } }      // dell'arredo si tengono solo gli alberi
    for(const M of [G3.carM,...G3.rivali.map(r=>r.M)]){ lucida(M,G3.R,O,LUCE.verniceLucida); finestrini(M,G3.R,O,LUCE.vetriCielo,true); satinati(M.riflettono[3],null,G3.R,O,LUCE.cerchiSatinati,mats[0].envMap); bordi(M.riflettono[1],LUCE.cerchiSatinati); for(const m of M.gommeM||[]) bordi(m,LUCE.cerchiSatinati); scarichi(M,G3.R,O,LUCE.cerchiSatinati); }      // alcune auto disegnano le ruote coi materiali propri
    satinati(G3.ruote.mats[1],G3.ruote.mats[2],G3.R,O,LUCE.cerchiSatinati,mats[0].envMap); bordi(G3.ruote.mats[0],LUCE.cerchiSatinati); bordi(G3.ruote.mats[3],LUCE.cerchiSatinati); G3.ruote.lisce(LUCE.cerchiSatinati>0); }
  /* livrea cambiata: si rifanno le auto (la tua subito, gli avversari al prossimo disegno). Prima segno il nuovo valore: rebuildCars richiama questa funzione */
  OPACO.value=LUCE.adesivi;
  if(G3.livrea!==LUCE.livrea){ G3.livrea=LUCE.livrea; G3.rebuildCars(G3.carId); G3.garaN=-1; }
}
export function init3D(){                  // una volta sola: accende la scheda video, poi monta la scena
  if(G3.tried) return G3.ok; G3.tried=true;
  let R; try{ R=new T.WebGLRenderer({canvas:document.getElementById('gl'),antialias:true,stencil:true}); }catch(e){ return false; }
  R.setPixelRatio(Math.min(stato.dprMax,window.devicePixelRatio||1)); R.toneMapping=T.CustomToneMapping; R.shadowMap.enabled=true; R.shadowMap.type=T.PCFShadowMap;   // bordi d'ombra sfumati
  /* LA SCHEDA VIDEO CHE SE NE VA. Three.js ricarica da solo ciò di cui ha ancora l'originale. Del suolo no: le tele si svuotano appena copiate, per non tenerle doppie
     in memoria, quindi tornerebbe nero (voce 52). Si ridipinge tutto, come a un cambio pista. Il nostro ascoltatore viene dopo quello di Three.js, che è già di nuovo in piedi */
  R.domElement.addEventListener('webglcontextlost',schedaVia);
  R.domElement.addEventListener('webglcontextrestored',()=>{ try{ dimenticaCielo(R); G3.cieloAuto=''; buttaFoto(); dimenticaBagliore(); ricostruisci3D(); } catch(e){ inciampo(e); } schedaTornata(); });
  montaScena(R); return true;
}
/* Cambio pista: butto la scena vecchia e ne monto una nuova. La memoria della scheda video non si libera da sola:
   forme, materiali e texture vanno restituiti uno per uno con dispose(). */
export function ricostruisci3D(){
  if(!G3.ok) return;
  G3.S.traverse(o=>{ if(o.geometry) o.geometry.dispose(); for(const m of [].concat(o.material||[])){ if(m.map) m.map.dispose(); if(m.uniforms&&m.uniforms.map) m.uniforms.map.value.dispose(); /* il fumo tiene la sua immagine nello shader */ m.dispose(); } if(o.isInstancedMesh||o.isLight) o.dispose(); });
  montaScena(G3.R); size3D();
}
/* IMMAGINE DEL SUOLO CON LE SUE COPIE RIMPICCIOLITE (metà, un quarto, un ottavo...). Da lontano la scheda video legge quelle, così più punti finiscono già mescolati in uno solo.
   L'immagine piena, che si vede da vicino, è senza cordoli e righe: ci sono le forme di bordi.js. La copia a metà la dipingo io, coi bordi, e da quella la scheda video ricava le più piccole.
   Le fa lei e non una tela perché mescola in proporzione alla luce: su una tela il bianco di una riga sottile diventerebbe grigio scuro. dipingi(tela, scala x, scala y, bordi) */
function immagineSuolo(R,c,dipingi){
  const m=document.createElement('canvas'); m.width=c.width>>1; m.height=c.height>>1;
  dipingi(c.getContext('2d'),1,1,false); dipingi(m.getContext('2d'),m.width/c.width,m.height/c.height,true);
  const tex=new T.CanvasTexture(c); tex.colorSpace=T.SRGBColorSpace; tex.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
  tex.onUpdate=()=>{ const g=R.getContext(), t=g.TEXTURE_2D; tex.onUpdate=null;      // qui l'immagine piena è appena stata copiata ed è ancora quella "in mano" alla scheda video
    g.texSubImage2D(t,1,0,0,g.RGBA,g.UNSIGNED_BYTE,m); g.texParameteri(t,g.TEXTURE_BASE_LEVEL,1); g.generateMipmap(t); g.texParameteri(t,g.TEXTURE_BASE_LEVEL,0);
    c.width=c.height=m.width=m.height=1; };      // le tele non servono più
  return tex;
}
/* TERRENO A PIASTRELLE, per le piste lunghe (PISTA.ppm = pixel per metro). Una pista di un chilometro e mezzo su una sola immagine sarebbe o sfocata o
   troppo grande per la scheda video di un telefono. Divisa in quadrati: ognuno ha la sua immagine, e quelli fuori inquadratura non si disegnano nemmeno.
   MEMORIA (24 dicembre 2026). Un'immagine occupa larghezza × altezza × 4 byte: Acqua Rossa ne aveva per quasi 600 MB, tutte in mano al browser finché non le inquadravi. Due rimedi:
   - ogni immagine va alla scheda video appena dipinta (initTexture), così la tela del browser si svuota subito;
   - i quadrati lontani dalla pista hanno meno punti per metro: metà oltre LONTANO[0] metri, un quarto oltre LONTANO[1]. La telecamera sta sulla pista, quindi quel prato si vede solo da lontano,
     dove la scheda video userebbe comunque la copia rimpicciolita. Metà dei punti per lato = un quarto della memoria */
const LONTANO=[45,90];
function terrenoAPiastrelle(S,R,bw,bh){
  const G=new T.Group(), M=PISTA.maglia, LATO=160, BORDO=4, px=Math.ceil(bw/M), py=Math.ceil(bh/M), dx=bw/px, dy=bh/py, W=px+1, H=py+1, z=new Float32Array(W*H); let minH=1e9;
  for(let j=0;j<H;j++) for(let i=0;i<W;i++){ const x=minX+i*dx, y=minY+j*dy, h=HmR(x,y)+HbDis(x,y); z[j*W+i]=h; minH=Math.min(minH,h); }
  const Z=(i,j)=>z[Math.max(0,Math.min(H-1,j))*W+Math.max(0,Math.min(W-1,i))], passo=Math.round(LATO/M), LUCE=2.2; let P3=null;   // LUCE: la luce vede le pendenze 2,2 volte più ripide. Dall'alto 5 gradi veri non si distinguerebbero. La forma resta quella vera
  for(let j0=0;j0<py;j0+=passo) for(let i0=0;i0<px;i0+=passo){
    const i1=Math.min(px,i0+passo), j1=Math.min(py,j0+passo), n=i1-i0+1, m=j1-j0+1, x0=minX+i0*dx, y0=minY+j0*dy, lx=(i1-i0)*dx, ly=(j1-j0)*dy;
    let dist=1e9; for(let k=0;k<N;k+=4){ const [a,b]=CL[k]; dist=Math.min(dist,Math.hypot(Math.max(x0-a,0,a-x0-lx),Math.max(y0-b,0,b-y0-ly))); }      // quanto è lontano dalla pista il bordo più vicino
    const ppm=PISTA.ppm*(dist>LONTANO[1]?.25:dist>LONTANO[0]?.5:1);
    const c=document.createElement('canvas'); c.width=Math.ceil(lx*ppm)+2*BORDO; c.height=Math.ceil(ly*ppm)+2*BORDO; const cw=c.width, ch=c.height;   // 4 pixel di bordo in più: da lontano le giunture non si vedono
    const tex=immagineSuolo(R,c,(t,fx,fy,bordi)=>{ const metri=k=>k.setTransform(ppm*fx,0,0,-ppm*fy,(BORDO-x0*ppm)*fx,(BORDO+(y0+ly)*ppm)*fy);
    if(!P3){ P3=makePAT(t); P3.gravel=tile(128,6,(x,n)=>{x.fillStyle=AMB().ghiaia3[0];x.fillRect(0,0,n,n); speck(x,1400,n,AMB().ghiaia3.slice(1),1);},t); P3.out=tile(256,16,(x,n)=>{x.fillStyle=AMB().fuori3[0];x.fillRect(0,0,n,n); speck(x,6000,n,AMB().fuori3.slice(1),1);},t); }
    metri(t); t.fillStyle=P3.out; t.fillRect(x0-2,y0-2,lx+4,ly+4); drawTrack(t,P3,metri,false,[x0+lx/2,y0+ly/2,Math.max(lx,ly)/2+40],bordi); });
    const pos=new Float32Array(n*m*3), nor=new Float32Array(n*m*3), uv=new Float32Array(n*m*2), ix=new Uint32Array((n-1)*(m-1)*6); let q=0;
    for(let b=0;b<m;b++) for(let a=0;a<n;a++){ const o=b*n+a, i=i0+a, j=j0+b, gx=LUCE*(Z(i+1,j)-Z(i-1,j))/(2*dx), gy=LUCE*(Z(i,j+1)-Z(i,j-1))/(2*dy), l=Math.hypot(gx,gy,1);
      pos.set([x0+a*dx,Z(i,j),-(y0+b*dy)],3*o); nor.set([-gx/l,1/l,gy/l],3*o); uv.set([(BORDO+a*dx*ppm)/cw,1-(BORDO+(ly-b*dy)*ppm)/ch],2*o);
      if(a<n-1&&b<m-1){ ix.set([o,o+1,o+n, o+1,o+n+1,o+n],q); q+=6; } }
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(pos,3)); g.setAttribute('normal',new T.BufferAttribute(nor,3)); g.setAttribute('uv',new T.BufferAttribute(uv,2)); g.setIndex(new T.BufferAttribute(ix,1));
    const me=new T.Mesh(g,new T.MeshLambertMaterial({map:tex})); me.receiveShadow=true; G.add(me); R.initTexture(tex); }
  /* la maglia, per chi ci deve stendere sopra qualcosa (bordi.js) */
  const maglia={x0:minX,y0:minY,dx,dy,W,H,z,verso:-1,normale:(i,j)=>[-LUCE*(Z(i+1,j)-Z(i-1,j))/(2*dx),1,LUCE*(Z(i,j+1)-Z(i,j-1))/(2*dy)]};
  S.add(G); return [G,minH,maglia];
}
function montaScena(R){
  /* COLORI. I codici come 0x2f6fd0 sono "sRGB": numeri pensati per l'occhio, non proporzionali alla luce. I conti della luce
     vogliono numeri "lineari" (doppio = doppia luce). Three.js converte da solo i codici esadecimali; resta da dirgli:
     - quali texture contengono colori da convertire (SRGBColorSpace). */
  const LC=h=>new T.Color(h);
  const S=new T.Scene(); S.background=LC(0x58abe2);
  const C=new T.PerspectiveCamera(32,1,1,4000);
  /* LUCI, in unità fisiche: una superficie opaca sparge la luce in tutte le direzioni e verso l'occhio ne torna 1/π.
     Per avere luminosità 0,75 serve quindi intensità 0,75·π. Intensità e tinte le mette luceUI3D() dai cursori */
  const cielo=new T.HemisphereLight(0xffffff,LC(AMB().riflesso),1); S.add(cielo);          // cielo e riflesso dell'erba
  const sun=new T.DirectionalLight(0xffffff,1); sun.castShadow=true; sun.shadow.mapSize.set(stato.ombre,stato.ombre);
  S.add(sun); S.add(sun.target);

  // ---- il plastico: la pista viene dipinta (stesso disegno della vista 2D) su una texture
  // tela quadrata, 2048×2048 o più (PISTA.tela: potenza di 2: la scheda video può farne le versioni ridotte e da lontano non "sfarfalla")
  const bw=maxX-minX, bh=maxY-minY, cx=(minX+maxX)/2, cy=(minY+maxY)/2, TS=PISTA.tela, PX=TS/Math.max(bw,bh);
  let minH=0, ground, maglia;
  if(PISTA.ppm){ [ground,minH,maglia]=terrenoAPiastrelle(S,R,bw,bh); } else {
  const tc=document.createElement('canvas'); tc.width=TS; tc.height=TS;
  const t2=tc.getContext('2d'), P3=makePAT(t2);
  P3.gravel=tile(128,6,(x,n)=>{x.fillStyle=AMB().ghiaia3[0];x.fillRect(0,0,n,n); speck(x,1400,n,AMB().ghiaia3.slice(1),1);},t2);
  P3.out=tile(256,16,(x,n)=>{x.fillStyle=AMB().fuori3[0];x.fillRect(0,0,n,n); speck(x,6000,n,AMB().fuori3.slice(1),1);},t2);
  const tex=immagineSuolo(R,tc,(t,fx,fy,bordi)=>{ const metri=k=>k.setTransform(PX*fx,0,0,-PX*fy,-minX*PX*fx,maxY*PX*fy); metri(t); t.fillStyle=P3.out; t.fillRect(minX,minY,bw,bh); drawTrack(t,P3,metri,false,null,bordi); });
  tex.repeat.set(bw*PX/TS,bh*PX/TS); tex.offset.set(0,1-bh*PX/TS);   // uso solo la parte di tela con la pista
  // terreno: una griglia di punti ogni ~1 m (PISTA.maglia), sollevata all'altezza del suolo (colline + asperità)
  const gg=new T.PlaneGeometry(bw,bh,Math.round(bw/PISTA.maglia),Math.round(bh/PISTA.maglia)), gpa=gg.attributes.position;
  for(let k=0;k<gpa.count;k++){ const h=HmR(cx+gpa.getX(k),cy+gpa.getY(k))+HbDis(cx+gpa.getX(k),cy+gpa.getY(k)); gpa.setZ(k,h); minH=Math.min(minH,h); }
  gg.computeVertexNormals();
  { const W=gg.parameters.widthSegments+1, H=gg.parameters.heightSegments+1, z=new Float32Array(W*H), gn=gg.attributes.normal, k=(i,j)=>(H-1-j)*W+i;      // la griglia di Three.js comincia da nord, la maglia da sud
    for(let j=0;j<H;j++) for(let i=0;i<W;i++) z[j*W+i]=gpa.getZ(k(i,j)); maglia={x0:minX,y0:minY,dx:bw/(W-1),dy:bh/(H-1),W,H,z,verso:1,normale:(i,j)=>[gn.getX(k(i,j)),gn.getZ(k(i,j)),-gn.getY(k(i,j))]}; }
  ground=new T.Mesh(gg,new T.MeshLambertMaterial({map:tex}));
  ground.rotation.x=-Math.PI/2; ground.position.set(cx,0,-cy); ground.receiveShadow=true; S.add(ground); }
  creaBuche(S,maglia,SOLE);
  // base del plastico (i bordi chiari che si vedono in GeneRally)
  const baseTop=minH-0.6, baseMat=new T.MeshLambertMaterial({color:LC(0xe9e1cf),side:T.DoubleSide});
  const base=new T.Mesh(new T.BoxGeometry(bw,3.4,bh),baseMat);
  base.position.set(cx,baseTop-1.7,-cy); S.add(base);
  // "gonna" del plastico: pareti dal bordo del terreno fino alla base, così non si vede il vuoto sotto le colline
  { const v=[], ix=[]; const edge=(x0,y0,x1,y1)=>{ const n=60, st=v.length/3;
      for(let k=0;k<=n;k++){ const x=x0+(x1-x0)*k/n, y=y0+(y1-y0)*k/n; v.push(x,HmR(x,y)+HbDis(x,y),-y, x,baseTop,-y); }
      for(let k=0;k<n;k++){ const a=st+2*k; ix.push(a,a+1,a+2, a+1,a+3,a+2); } };
    edge(minX,minY,maxX,minY); edge(maxX,minY,maxX,maxY); edge(maxX,maxY,minX,maxY); edge(minX,maxY,minX,minY);
    const sg=new T.BufferGeometry(); sg.setAttribute('position',new T.Float32BufferAttribute(v,3)); sg.setIndex(ix); sg.computeVertexNormals();
    S.add(new T.Mesh(sg,baseMat)); G3.skirt=sg; }   // bordo chiaro del plastico, 0,6 m sotto il terreno: niente sfarfallio   // la base sta 0,6 m sotto il terreno: niente sfarfallio tra le due superfici

  /* ---- segni a terra: ogni tratto è un nastrino di 4 vertici appoggiato al terreno, con il suo nero (trasparenza per vertice).
     Prima erano dipinti su una texture da 3 pixel per metro: una gomma era mezzo pixel, quindi grigia e sfocata.
     Il posto è fisso per SEGN tratti: finiti quelli si riscrivono i più vecchi. Alla scheda video va solo il pezzo nuovo.
     u (0 da un lato, 1 dall'altro) dice alla scheda video dove sei di traverso sul nastro: lì legge quanto nero c'è (bordi morbidi, BORDO_SEGNI).
     v dice dove sei lungo la gomma, in metri diviso PERIODO_TRAMA: lì la trama fa le righine e le chiazze della gomma depositata */
  const SEGN=12000, sgG=new T.BufferGeometry(), sgP=new T.BufferAttribute(new Float32Array(SEGN*12),3), sgC=new T.BufferAttribute(new Float32Array(SEGN*16),4), sgI=new Uint32Array(SEGN*6), sgU=new Float32Array(SEGN*8);
  for(let k=0;k<SEGN;k++){ sgI.set([4*k,4*k+1,4*k+2, 4*k+1,4*k+3,4*k+2],6*k); sgU.set([0,0, 1,0, 0,1, 1,1],8*k); }
  sgG.setAttribute('position',sgP); sgG.setAttribute('color',sgC); sgG.setAttribute('uv',new T.BufferAttribute(sgU,2));      /* v: metri lungo la striscia (trama dei segni), riscritto per ogni tratto */ sgG.setIndex(new T.BufferAttribute(sgI,1)); sgG.setDrawRange(0,0);
  const segni=new T.Mesh(sgG,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,alphaMap:BORDO_SEGNI}));
  segni.frustumCulled=false; S.add(segni);

  // ---- linea della velocità: un nastro sopra la linea centrale, colorato vertice per vertice
  const NR=131, rib=new T.BufferGeometry(), rp=new Float32Array(NR*2*3), rc=new Float32Array(NR*2*3), ri=[];
  for(let k=0;k<NR-1;k++){const a=2*k; ri.push(a,a+1,a+2, a+1,a+3,a+2);}
  rib.setAttribute('position',new T.BufferAttribute(rp,3)); rib.setAttribute('color',new T.BufferAttribute(rc,3)); rib.setIndex(ri);
  const ribbon=new T.Mesh(rib,new T.MeshBasicMaterial({toneMapped:false,vertexColors:true,transparent:true,opacity:0.5,depthWrite:false,side:T.DoubleSide}));
  ribbon.frustumCulled=false; S.add(ribbon);

  // ---- barriera di gomme: pile di gomme dove l'erba finisce
  const tyres=postiGomme(HALF+KERBW+GRASSW+0.7,PASSO_GOMME,(x,y)=>tmapAt(x,y)===WALL);
  const m4=new T.Matrix4(), col=new T.Color();
  const ty=aZone(new T.CylinderGeometry(0.5,0.5,0.9,10),new T.MeshLambertMaterial({color:0xffffff}),tyres,(t,m,c)=>{ m.makeTranslation(t[0],HmR(t[0],t[1])+0.45,-t[1]); c.set(t[2]?0xe8e4dc:0x1b1b1e); });

  // ---- alberi fuori pista (posizioni casuali ma sempre uguali)
  /* BORDO LARGO (PISTA.bordo): gli alberi della mappa normale restano dove erano, stessi dadi e stesso riquadro; la fascia in più ne riceve altri, coi suoi dadi,
     una volta e mezzo più fitti, perché lontano dalla pista e allo zoom minimo la sabbia vuota sembra un buco */
  const e=(PISTA.bordo||15)-15, trees=[];
  const pianta=(seme,quanti,x0,y0,x1,y1,fuori)=>{ const r2=rnd(seme), w=x1-x0, h=y1-y0;
  for(let k=0,n=0;k<9000*Math.max(1,quanti/PISTA.alberi) && n<quanti;k++){
    const x=x0+r2()*w, y=y0+r2()*h; if(tmapAt(x,y)!==WALL) continue;
    if(fuori&&x>minX+e&&x<maxX-e&&y>minY+e&&y<maxY-e) continue;      // nella fascia nuova soltanto
    let ok=true; for(const [dx,dy] of [[4,0],[-4,0],[0,4],[0,-4]]) if(tmapAt(x+dx,y+dy)!==WALL) ok=false;
    if(!ok) continue; const s=1.0+r2()*1.1, c=r2(), q=8, dx=x-CL[q][0], dy=y-CL[q][1], lungo=dx*TAN[q][0]+dy*TAN[q][1], lato=Math.abs(dy*TAN[q][0]-dx*TAN[q][1])-HALF-KERBW-GRASSW;
    /* niente alberi dentro la tribuna (accanto al traguardo), con la chioma nel vuoto oltre il bordo, o uno dentro l'altro */
    if(Math.abs(lungo)<17&&lato>0&&lato<19||Math.min(x-x0,x1-x,y-y0,y1-y)<2.3*s||trees.some(t=>Math.hypot(t[0]-x,t[1]-y)<1.5*(t[2]+s))) continue;
    if(FONDI.some(f=>f.asse&&f.asse.some(p=>Math.hypot(p[0]-x,p[1]-y)<p[2]/2+2.3*s))||CASE.some(p=>Math.hypot(p[0]-x,p[1]-y)<p[3]/2+2.6*s)) continue;      // niente alberi nel fiume o dentro le case
    trees.push([x,y,s,c]); n++;
  } };
  pianta(42,PISTA.alberi,minX+e,minY+e,maxX-e,maxY-e,false);
  if(e>0){ const den=PISTA.alberi/((bw-2*e)*(bh-2*e)), fascia=bw*bh-(bw-2*e)*(bh-2*e); pianta(43,Math.round(1.5*den*fascia),minX,minY,maxX,maxY,true); }
  const paesaggio=creaPaesaggio(S);      // prima del bosco: dove c'è un oggetto non si pianta un albero
  const piantati=paesaggio?trees.filter(t=>!paesaggio.occupato(t[0],t[1],2.8*t[2])):trees, bosco=piantaBosco(piantati,paesaggio?PISTA.paesaggio:PISTA.ambiente), q=new T.Quaternion(), sv=new T.Vector3(), pv=new T.Vector3();

  // ---- tutto l'arredo della pista sta in un gruppo, così sul piazzale si nasconde con un interruttore
  const decor=new T.Group(), bordi=stendiBordi(maglia,LUCE.cordoli), gelo=stendiGhiaccio(maglia,SUOLO.rumore); if(gelo) decor.add(gelo); decor.add(ty,bosco,bordi); S.add(decor);
  const erba=rifinita()?ciuffi():null; if(erba) decor.add(erba); G3.ciuffi=erba;
  if(CASE.length){ const giro=new T.Euler(), borgo=aZone(casa(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),CASE,([x,y,g,w,d,h,t],m,c)=>{ m.compose(pv.set(x,HmR(x,y),-y),q.setFromEuler(giro.set(0,g,0)),sv.set(w,h,d)); c.setRGB(.88+.16*t,.86+.12*((t*7)%1),.80+.16*((t*13)%1)); }); decor.add(borgo); }      // sempre a zone, anche nel plastico: sono poche
  /* ombre di contatto: un disco sfumato per oggetto, steso sul terreno (inclinato come lui). Tutti insieme sono un solo ordine di disegno per tipo */
  const mc=document.createElement('canvas'); mc.width=mc.height=64; { const x=mc.getContext('2d'), rg=x.createRadialGradient(32,32,3,32,32,32); rg.addColorStop(0,'rgba(0,0,0,1)'); rg.addColorStop(0.5,'rgba(0,0,0,.55)'); rg.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=rg; x.fillRect(0,0,64,64); }
  const contatti=[], piano=new T.PlaneGeometry(1,1); piano.rotateX(-Math.PI/2);
  const sfumata=new T.CanvasTexture(mc), macchia=()=>new T.MeshBasicMaterial({map:sfumata,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6});
  const stendi=(lista,raggio,forza)=>{ const I=new T.InstancedMesh(piano,macchia(),lista.length), su=new T.Vector3(0,1,0), no=new T.Vector3(), qc=new T.Quaternion();
    lista.forEach(([x,y,s],k)=>{ s=Math.min(s,(Math.min(x-minX,maxX-x,y-minY,maxY-y)+0.3)/raggio);      // sul bordo della mappa la macchia si stringe, se no finisce nel vuoto
      const gx=(HmR(x+1,y)-HmR(x-1,y))/2, gy=(HmR(x,y+1)-HmR(x,y-1))/2; qc.setFromUnitVectors(su,no.set(-gx,1,gy).normalize()); I.setMatrixAt(k,m4.compose(pv.set(x,HmR(x,y)+0.06,-y),qc,sv.set(2*raggio*s,1,2*raggio*s))); });
    I.renderOrder=1; I.userData.forza=forza; contatti.push(I); decor.add(I); };
  stendi(tyres.map(t=>[t[0],t[1],1]),1.05,1); stendi(piantati,2.4,0.7);      /* solo dove l'albero c'è davvero: il paesaggio ne toglie, e sull'Originale restavano 74 macchie senza albero */
  // ---- tribuna accanto al traguardo, sul lato esterno: gradoni con pubblico, tettoia corta sui posti in alto
  { const i=8, side=tmapAt(CL[i][0]-TAN[i][1]*30,CL[i][1]+TAN[i][0]*30)===WALL?1:-1;
    const nx=-TAN[i][1]*side, ny=TAN[i][0]*side, o=mezza(i)+KERBW+GRASSW+4;
    const g=new T.Group(); g.position.set(CL[i][0]+nx*o,HmR(CL[i][0]+nx*o,CL[i][1]+ny*o),-(CL[i][1]+ny*o)); g.rotation.y=Math.atan2(TAN[i][1],TAN[i][0]);
    const away=-side;                                   // +Z locale è la destra della pista: i gradoni salgono verso l'esterno
    const blue=new T.MeshLambertMaterial({color:LC(0x2f6fd0)}), step=new T.MeshLambertMaterial({color:LC(0xd9d3c6)});
    const LEN=26, ROWS=6;
    for(let r=0;r<ROWS;r++){ const st=new T.Mesh(new T.BoxGeometry(LEN,0.8*(r+1),1.6),r%2?step:blue); st.position.set(0,0.4*(r+1),away*(0.8+r*1.6)); st.castShadow=st.receiveShadow=true; g.add(st); }
    const back=new T.Mesh(new T.BoxGeometry(LEN,6.5,0.4),blue); back.position.set(0,3.25,away*(ROWS*1.6+0.2)); g.add(back);
    const roof=new T.Mesh(new T.BoxGeometry(LEN+1,0.3,4.2),blue); roof.position.set(0,7.2,away*(ROWS*1.6-1.6)); roof.castShadow=true; g.add(roof);
    for(const px of [-LEN/2+0.5,0,LEN/2-0.5]){ const post=new T.Mesh(new T.BoxGeometry(0.3,7.2,0.3),blue); post.position.set(px,3.6,away*(ROWS*1.6-3.5)); g.add(post); }
    // pubblico: piccoli cubetti colorati sui gradoni
    const r3=rnd(11), NP=ROWS*40, crowd=new T.InstancedMesh(new T.BoxGeometry(0.45,0.7,0.45),new T.MeshLambertMaterial({color:0xffffff}),NP);
    const PAL=[0xd8322b,0xffd23f,0x3fd0ff,0xffffff,0x2f6fd0,0xff4fa3,0x6be38b,0x222222];
    for(let k=0;k<NP;k++){ const r=k%ROWS; m4.makeTranslation(-LEN/2+0.6+r3()*(LEN-1.2),0.8*(r+1)+0.35,away*(0.8+r*1.6)+(r3()-0.5)*0.6); crowd.setMatrixAt(k,m4); crowd.setColorAt(k,col.set(PAL[(r3()*PAL.length)|0])); }
    g.add(crowd); decor.add(g); }

  /* ---- CARTELLI. Prima erano immagini girate verso la telecamera, poi cartelloni da 7 metri col bordo rosso: «non sono realistici un cazzo» (Lorenzo, 24 dicembre 2026).
     Ora quelli che si vedono in pista, a misura d'auto: la DISTANZA è una tavola bianca con una cifra nera enorme e basta; l'AVVISO è un segnale giallo da cantiere col filetto nero.
     Lamiera sottile, due montanti d'acciaio quadri con le traverse dietro e un piede di cemento ciascuno. Diritti, girati di 8° verso la strada.
     DUE MISURE, se ne vede una sola. Viste basse e replay: 1,6 volte il vero, gli avvisi gialli 2 (a misura vera, dallo schermo, il 50 si leggeva tardi; e anche le ruote qui sono a 1,5), rivolti a chi arriva. Viste dall'alto: ingranditi (CARTELLO: a 160 km/h la telecamera è a 112 m, a misura vera sarebbero puntini),
     rivolti verso la telecamera e sdraiati, se no si vedrebbero di taglio. Sono sempre fermi.
     Montanti, traverse, piedi e tavole sono tutti scatole: un solo ordine di disegno. Un quarto della luce la faccia se la tiene (emissive): è la pellicola rifrangente */
  let cartelli=null; if(BOARDS.length){
    const GR=Math.PI/180, VERSO=8*GR, immagini=new Map(), rot=new T.Quaternion(), eul=new T.Euler(0,0,0,'YXZ'), COL={lamiera:0x9ba0a5,acciaio:0x7d8287,cemento:0xa9a59c};
    /* la faccia disegnata: 200 punti al metro. AL e LG in metri */
    const facciaDi=b=>{ let righe=[b.t]; if(b.giallo&&b.t.length>9&&b.t.includes(' ')){ const p=b.t.split(' '); let q=1,m=1e9; for(let k=1;k<p.length;k++){ const l=Math.max(p.slice(0,k).join(' ').length,p.slice(k).join(' ').length); if(l<m){ m=l; q=k; } } righe=[p.slice(0,q).join(' '),p.slice(q).join(' ')]; }
      return b.giallo?{righe,LG:Math.max(1.5,Math.max(...righe.map(r=>r.length))*0.225+0.45),AL:righe.length>1?1.3:0.8}:{righe,LG:b.t.length>2?1.75:1.35,AL:1.15}; };
    const dipingi=(x,b,{righe,LG,AL})=>{ const U=200, w=LG*U, h=AL*U; x.fillStyle=b.giallo?'#f5bd1c':'#eeeeea'; x.fillRect(0,0,w,h);
      x.fillStyle='#131313'; x.textAlign='center'; x.textBaseline='middle'; const alto=b.giallo?100:232; x.font=vernice(alto);
      righe.forEach((r,k)=>x.fillText(r,w/2,h/2+alto*0.06+(k-(righe.length-1)/2)*alto*1.06,w-(b.giallo?50:24)));
      if(b.giallo){ x.strokeStyle='#131313'; x.lineWidth=9; x.strokeRect(13,13,w-26,h-26); }
      /* sporco di strada: più scuro in basso, e quattro bulloni */
      const sp=x.createLinearGradient(0,h*0.55,0,h); sp.addColorStop(0,'rgba(70,58,44,0)'); sp.addColorStop(1,'rgba(70,58,44,.30)'); x.fillStyle=sp; x.fillRect(0,0,w,h);
      x.fillStyle='rgba(90,92,95,.9)'; for(const u of [0.2,0.8]) for(const v of [0.11,0.89]){ x.beginPath(); x.arc(w*u,h*v,5,0,7); x.fill(); } };
    cartelli=[false,true].map(alto=>{ const gruppo=new T.Group(), pezzi=[], facce=new Map(); decor.add(gruppo);
    for(const b of BOARDS){
      const F=facciaDi(b), K=alto?CARTELLO*(b.giallo?1.45:1.6):b.giallo?2:1.6, larga=F.LG*K, h=F.AL*K, sotto=(b.giallo?0.95:0.6)*(alto?1.4:1);
      const via=(alto?larga/2*Math.abs(b.ox)+h*0.35*Math.abs(b.oy):larga/2)-1.5, px=b.x+b.ox*via, py=b.y+b.oy*via;                      // il bordo interno resta a un metro e mezzo dal cordolo
      /* normale della faccia: contro il senso di marcia, girata un po' verso la strada */
      const nx=alto?0:-b.tx*Math.cos(VERSO)-b.ox*Math.sin(VERSO), ny=alto?-1:-b.ty*Math.cos(VERSO)-b.oy*Math.sin(VERSO), g=Math.atan2(nx,-ny), lx=Math.cos(g), ly=Math.sin(g);      // (lx, ly) = verso il lato destro della tavola, in pianta
      const m=larga*0.3, lato=alto?0.16:0.11, SP=alto?0.08:0.035, terra=[-1,1].map(v=>HmR(px+lx*v*m,py+ly*v*m)), cy=Math.max(...terra)+sotto+h/2;
      eul.set(-(alto?42:3)*GR,g,0); rot.setFromEuler(eul); const cen=new T.Vector3(px,cy,-py), dove=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(rot).add(cen);
      const scatola=(c,q,a,bb,d,col)=>pezzi.push([new T.Matrix4().compose(c,q.clone(),new T.Vector3(a,bb,d)),col]);
      scatola(cen,rot,larga,h,SP,COL.lamiera);
      for(const v of [-0.3,0.3]) scatola(dove(0,h*v,-SP/2-lato*0.3),rot,larga*0.94,lato,lato*0.6,COL.acciaio);          // traverse dietro la lamiera
      const chiave=(b.giallo?'g':'b')+b.t; if(!facce.has(chiave)) facce.set(chiave,{b,F,posti:[]});
      facce.get(chiave).posti.push(new T.Matrix4().compose(dove(0,0,SP/2+(alto?0.02:0.006)),rot.clone(),new T.Vector3(larga,h,1)));
      const dritto=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),g), dietro=SP/2+lato*1.1;
      [-1,1].forEach((v,k)=>{ const x=px+lx*v*m-nx*dietro, y=py+ly*v*m-ny*dietro, z0=terra[k]-0.4, z1=alto?cy:cy+h*0.42;          // sdraiati: il montante si ferma al centro, se no buca la tavola
        scatola(new T.Vector3(x,(z0+z1)/2,-y),dritto,lato,z1-z0,lato,COL.acciaio); scatola(new T.Vector3(x,terra[k]-0.02,-y),dritto,lato*5,0.2,lato*5,COL.cemento); });
    }
    const I=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial({color:0xffffff}),pezzi.length), tinta=new T.Color(); pezzi.forEach(([m,c],k)=>{ I.setMatrixAt(k,m); I.setColorAt(k,tinta.setHex(c)); });
    I.castShadow=I.receiveShadow=true; I.computeBoundingSphere(); gruppo.add(I);
    for(const [chiave,{b,F,posti}] of facce){ let mat=immagini.get(chiave); if(!mat){
      const c=document.createElement('canvas'); c.width=Math.round(F.LG*200); c.height=Math.round(F.AL*200); const x=c.getContext('2d'); dipingi(x,b,F);
      const tx=new T.CanvasTexture(c); tx.colorSpace=T.SRGBColorSpace; tx.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
      mat=new T.MeshLambertMaterial({map:tx,emissive:0xffffff,emissiveMap:tx,emissiveIntensity:0.25}); immagini.set(chiave,mat); }
      const f=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,posti.length); posti.forEach((m,k)=>f.setMatrixAt(k,m)); f.receiveShadow=true; f.computeBoundingSphere(); gruppo.add(f); }
    return gruppo; });
  }

  // ---- piazzale: fondo d'asfalto scuro con griglia ogni 5 m, skidpad e coni (come la vista 2D)
  const plaza=new T.Group(); S.add(plaza);
  { const c=document.createElement('canvas'); c.width=c.height=128; const x=c.getContext('2d');
    x.fillStyle='#2b2d31'; x.fillRect(0,0,128,128); speck(x,1500,128,['#26282c','#313338','#2e3035'],1);
    x.strokeStyle='rgba(255,255,255,.10)'; x.lineWidth=2; x.strokeRect(0,0,128,128);
    const gt=new T.CanvasTexture(c); gt.colorSpace=T.SRGBColorSpace; gt.wrapS=gt.wrapT=T.RepeatWrapping; gt.repeat.set(120,120); gt.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());
    const pg=new T.Mesh(new T.PlaneGeometry(600,600),new T.MeshLambertMaterial({map:gt})); pg.rotation.x=-Math.PI/2; pg.position.y=-0.01; pg.receiveShadow=true; plaza.add(pg); pg.userData.senzaGomma=true;
    const suoli=[pg]; ground.traverse(o=>{ if(o.isMesh) suoli.push(o); }); vestiSuolo(suoli,rifinita());
    const ring=new T.Mesh(new T.RingGeometry(19.8,20.2,96),new T.MeshBasicMaterial({color:LC(0xdddddd)})); ring.rotation.x=-Math.PI/2; ring.position.set(0,0.01,-40); plaza.add(ring);
    const coneG=new T.ConeGeometry(0.35,0.75,12), coneM=new T.MeshLambertMaterial({color:LC(0xff7a1a)});
    for(const [x0,y0] of cones){ const cn=new T.Mesh(coneG,coneM); cn.position.set(x0,0.375,-y0); cn.castShadow=true; plaza.add(cn); } }

  // ---- segnaposto sopra l'auto, solo nel plastico intero (lì l'auto è di pochi pixel)
  const mk=document.createElement('canvas'); mk.width=mk.height=64; { const x=mk.getContext('2d'); x.fillStyle='#ffd23f'; x.strokeStyle='#111'; x.lineWidth=5; x.beginPath(); x.moveTo(32,60); x.lineTo(8,16); x.lineTo(56,16); x.closePath(); x.fill(); x.stroke(); }
  const mkt=new T.CanvasTexture(mk); mkt.colorSpace=T.SRGBColorSpace;
  const marker=new T.Sprite(new T.SpriteMaterial({toneMapped:false,map:mkt,depthTest:false})); marker.renderOrder=11; S.add(marker);
  // in volo la macchia di contatto resta a terra, dritta sotto l'auto: si allarga e sbiadisce con l'altezza. Insieme all'ombra vera del sole, che si stacca, fa capire quanto è in alto
  const blob=new T.Mesh(piano,macchia()); blob.renderOrder=2; blob.visible=false; S.add(blob); G3.blob=blob;
  /* ombre di contatto sotto ogni ruota (ombreruote.js): 16 auto × 4 ruote, un solo ordine di disegno */
  { const o=creaOmbreRuote(T,64); S.add(o.mesh); G3.ombreR=o; }
  /* le ruote di tutte le auto raggruppate per forma (ruote3d.js): poche copie invece di 16 ordini di disegno per auto */
  { const o=creaRuote(T,R,64); S.add(o.gruppo,o.veli); G3.ruote=o; }
  /* fumo delle gomme: un punto per nuvoletta, con dimensione, opacità e tono propri. Serve un piccolo programma per la scheda video (shader)
     perché i punti normali di Three.js hanno tutti la stessa misura. Non scrive la profondità: le nuvolette si sovrappongono senza tagliarsi */
  { const fg=new T.BufferGeometry(); fg.setAttribute('position',new T.BufferAttribute(new Float32Array(MAXPUFF*3),3)); fg.setAttribute('dati',new T.BufferAttribute(new Float32Array(MAXPUFF*3),3)); fg.setAttribute('tinta',new T.BufferAttribute(new Float32Array(MAXPUFF*3).fill(1),3)); fg.setDrawRange(0,0);
    const fm=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{map:{value:new T.CanvasTexture(batuffolo)},scala:{value:1},volume:{value:0},luce:{value:new T.Color(0xffffff)}},      /* volume: nuvoletta più chiara sopra e più scura sotto, così sembra una palla e non un bollo */
      vertexShader:'attribute vec3 dati,tinta; uniform float scala; varying vec2 v; varying vec3 k; void main(){ v=dati.yz; k=tinta; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=dati.x*scala/-p.z; }',
      fragmentShader:'uniform sampler2D map; uniform float volume; uniform vec3 luce; varying vec2 v; varying vec3 k; void main(){ float a=texture2D(map,gl_PointCoord).a*v.x; if(a<.004) discard; gl_FragColor=vec4(vec3(v.y,v.y,v.y*1.01)*k*luce*(1.+volume*(.12-.38*gl_PointCoord.y)),a); }'});
    const fp=new T.Points(fg,fm); fp.frustumCulled=false; fp.renderOrder=7; S.add(fp); G3.fumo=fp; }
  /* zolle e sassi: sassolini a facce piatte, illuminati come tutto il resto. Un solo ordine di disegno */
  { const z=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial({flatShading:true}),MAXZOLLE); z.setColorAt(0,new T.Color(1,1,1)); z.count=0; z.visible=false; z.frustumCulled=false; S.add(z); G3.zolle=z; }
  // scintille: punti arancio luminosi (non prendono luce né ombra). Ognuna è una fila di 4 punti: testa chiara e coda che sfuma
  { const pg=new T.BufferGeometry(); pg.setAttribute('position',new T.BufferAttribute(new Float32Array(160*CODA*3),3)); pg.setDrawRange(0,0);
    pg.setAttribute('color',new T.BufferAttribute(new Float32Array(160*CODA*3),3));          // colore per scintilla: si spegne con la vita
    const sc=document.createElement('canvas'); sc.width=sc.height=32; const sx=sc.getContext('2d'), rg=sx.createRadialGradient(16,16,0,16,16,16);
    rg.addColorStop(0,'#fff'); rg.addColorStop(0.35,'rgba(255,255,255,.7)'); rg.addColorStop(1,'rgba(255,255,255,0)'); sx.fillStyle=rg; sx.fillRect(0,0,32,32);   // puntino tondo sfumato
    const pm=new T.PointsMaterial({toneMapped:false,map:new T.CanvasTexture(sc),vertexColors:true,size:1.0,sizeAttenuation:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
    const pts=new T.Points(pg,pm); pts.frustumCulled=false; pts.renderOrder=8; S.add(pts); G3.sparks=pts; }

  // ---- l'auto: la forma sta in carrozzeria.js. Qui si monta nella scena: ruote (non sospese) e scocca (sospesa) separate, così si vede l'escursione
  function buildCar(C,ghost,posto=0){      // posto: 0 = la tua auto, poi gli avversari in ordine (numero di gara e riquadro della livrea)
    const ws=+$('wheelS').value||2, A=costruisciAuto({...C,cerchio:cerchioDi(P.car,stato.cerchio)},ghost,ws,zRuota(ws),R,stato.ruote==='vere',!(LUCE.livrea&&STILI_LIVREA.includes(C.style))), g=new T.Group(), tilt=new T.Group(); g.add(tilt);
    if(!ghost) A.msLivrea=vestiLivrea(A,C,{modo:usaV2(C)?0:LUCE.livrea|0,num:NUMERI[posto%NUMERI.length],posto,R}); tilt.add(A.body,...A.wheels.map(w=>w.hold));   // tilt: l'auto si inclina con la pendenza del terreno
    let sotto=null; if(!ghost){ sotto=new T.Mesh(piano,macchia()); sotto.scale.set(A.len+1.6,1,C.wid+1.6); sotto.position.set(A.ox,0.1,0); sotto.renderOrder=3; sotto.userData.forza=1.0;      /* sporge 0,8 m per parte: dall'alto, la vista di gioco, la scocca copre il centro e deve restare visibile l'alone attorno (giudice, 19 dicembre 2026). Erano +0,55/+0,75 con forza 1,5; a +1,1/+1,3 da vicino sembrava una macchia d'olio */ A.mats.push(sotto.material); tilt.add(sotto); }
    return {...A,g,tilt,sotto,roll:0};
  }
  G3.buildCar=buildCar; G3.rivali=[]; G3.griglia=null; G3.garaN=-1;      // avversari: li monta rivali3D() quando serve
  const carM=buildCar(CAR(),false), ghostM=buildCar(CAR(),true);
  S.add(carM.g,ghostM.g); G3.carId=chiaveForma(); G3.livrea=LUCE.livrea;
  G3.rebuildCars=key=>{ for(const k of ['carM','ghostM']){ const o=G3[k]; S.remove(o.g); o.g.traverse(x=>{ if(x.geometry) x.geometry.dispose(); }); o.mats.forEach(m=>m.dispose()); }
    G3.carM=buildCar(CAR(),false); G3.ghostM=buildCar(CAR(),true); S.add(G3.carM.g,G3.ghostM.g); G3.carId=key; G3.contatti[0]=G3.carM.sotto; G3.calda=false; luceUI3D(); };
  Object.assign(G3,{cartelli,ok:true,calda:false,T,R,S,C,sun,carM,ghostM,ribbon,decor,plaza,marker,rp,rc,segni,SEGN,sgN:0,skDrawn:0,skVia:stato.skVia,cx,cy,bw,bh,ground,base,cielo,bosco,bordi,maglia,altoCordoli:LUCE.cordoli,paesaggio,ppmSuolo:PISTA.ppm||PX,barriere:ty,contatti:[carM.sotto,...contatti],fini:new Map()}); oraUI3D();
}

export const zRuota=(ws,T=stato.T)=>Math.max(T/2,0.81+0.13*Math.min(ws,2.5));      /* T: carreggiata (i segni passano quella dell'auto che li ha fatti) */      // ruote ingrandite: le sposto in fuori, se no entrerebbero nella scocca
/* la posa serve anche al garage (menuauto.js): stessa auto, stessa fisica, stessa esagerazione delle sospensioni */
/* GOMMA CHE SI SPANCIA (Lorenzo, 29 dicembre 2026: «perché le ruote affondano così?»). Solo disegno, la fisica non la legge.
   DUE DEFORMAZIONI DIVERSE (Lorenzo, stesso giorno: «in curva c'è la deriva del pneumatico... entra praticamente sotto al cerchio»):
   - il PESO schiaccia dritto, tutti e due i fianchi escono: è l'atterraggio da un salto;
   - la CURVA tira l'appoggio di lato, verso il centro della curva, mentre il cerchio resta dov'è: il fianco esterno sparisce sotto il cerchio, quello interno esce. La forza è quella vera della ruota (carichi: cx, cy o lat),
     divisa per la rigidezza laterale: metà di quella verticale (stima), meno se la spalla è alta. SPOSTA la ingrandisce come le ruote disegnate. In curva la pancia dritta si riduce, se no coprirebbe lo spostamento
   Per ogni ruota si guarda di quanti metri il fondo finirebbe sotto la strada disegnata (d). Il centro risale finché ne resta al massimo il 6 % del raggio, con una curva morbida (tanh):
   poco carico = quasi i centimetri di prima, tanto carico = si ferma al limite. Quello che resta non si nasconde sotto l'asfalto: va in w.piano (pendenza, quota della strada, schiacciamento) e la
   scheda video ci deforma la gomma (ruote3d.js). Restituisce di quanto alzare ogni ruota */
/* IL SUOLO SOTTO LA GOMMA (29 dicembre 2026, provando cordoli e buche). Prima era la sola strada liscia: sul cordolo la gomma sbagliava di 8 cm e a tratti si credeva in volo, in buca si schiacciava per aria.
   Ora è quello disegnato: strada, buche e cordolo in rilievo, letto in quattro punti sotto l'impronta (dentro, fuori, avanti, dietro). Quota = la media; pendenza = le differenze, al massimo 0,35: così l'appoggio segue lo spigolo */
const PUNTO=new T.Vector3(), ASSE=new T.Vector3(), ALZATE=[0,0,0,0], SCOCCA=[0,0,0,0], SPOSTA=2, SUOLO4=[0,0,0];
const suoloVisto=(x,y)=>Hall(x,y)+(stato.mode==='pista'?rialzo(x,y,LUCE.cordoli):0), stringi=v=>Math.max(-.35,Math.min(.35,v));
function impronta(x,y,ax,ay,l,a){ const d=suoloVisto(x+ax*l,y+ay*l), s=suoloVisto(x-ax*l,y-ay*l), v=suoloVisto(x-ay*a,y+ax*a), i=suoloVisto(x+ay*a,y-ax*a), p=stringi((d-s)/2/l), q=stringi((v-i)/2/a);
  SUOLO4[0]=(d+s+v+i)/4; SUOLO4[1]=ax*p-ay*q; SUOLO4[2]=ay*p+ax*q; return SUOLO4; }
function spanciate(M,g,yp0,wp,zp,giu,gx,gy,wr,b3,carichi,delta){
  const vale=b3&&P.ruoteV, s=vale?LUCE.gommaSalto:0, pg=vale?LUCE.gommaPiega:0, acceso=Math.min(1,Math.max(s,pg));      // i due cursori sono indipendenti: ognuno moltiplica la sua deformazione, 1 = la misura delle foto
  for(let i=0;i<4;i++){ const w=M.wheels[i], o=carichi&&carichi[i]; ALZATE[i]=SCOCCA[i]=0; w.piano=null; if(!acceso){ w.lat=0; continue; }
    PUNTO.set(wp[i][0],yp0(i),zp(i)).applyQuaternion(g.quaternion).add(g.position); const r=w.r??wr;
    ASSE.set(0,0,1).applyQuaternion(g.quaternion); const n=Math.hypot(ASSE.x,ASSE.z)||1, [q0,px,py]=impronta(PUNTO.x,-PUNTO.z,ASSE.x/n,-ASSE.z/n,.1,.35*r), sotto=giu(i), terra=q0-sotto, d=r-(PUNTO.y-terra);
    if(d<=0||d>.3){ w.lat=(w.lat||0)*.6; continue; }      // sollevata, oppure l'auto è su un fianco
    /* di lato: forza lungo l'asse della ruota, positiva verso la destra dell'auto. Un filo di ritardo toglie il tremolio di ABS e cordoli */
    const sp=w.sp||.4*r, an=i<2?angoloRuota(delta,-wp[i][1]):0, F=!o?0:o.lat??((o.cx||0)*Math.sin(an)-(o.cy||0)*Math.cos(an)); w.lat=(w.lat||0)+(F-(w.lat||0))*.22;
    const Ls=.55*sp, lat=Ls*Math.tanh(w.lat/(.5*P.kPneu)*(sp/r/.45)*SPOSTA/Ls), L2=Math.min(.12*r,.25*sp), pancia0=L2*Math.tanh(d/L2), u=Math.abs(lat)/(Math.abs(lat)+pancia0+.001);
    const L=r*(.10-.04*Math.min(1,1.5*u)), d1=L*Math.tanh(d/L); ALZATE[i]=(d-d1)*acceso;
    /* la scocca segue solo il cedimento sulla strada: il cordolo disegnato (8 cm) è più alto di quello che la ruota sente (1,5 cm), e la differenza la prende la sospensione, se no tutta l'auto sobbalzerebbe */
    const dS=Math.max(0,r-(PUNTO.y-Hall(PUNTO.x,-PUNTO.z)+sotto)); SCOCCA[i]=Math.min(ALZATE[i],(dS-L*Math.tanh(dS/L))*acceso); (w.pianoV||=[]).splice(0,6,px,-py,terra,d1,lat*pg*Math.min(1,d/.012),pancia0*(1-.9*u)*s); w.piano=w.pianoV; }
  return ALZATE; }
export function poseCar(M,x,y,h,phi,th,delta,a,b,ex,showWheels,rd=[0,0,0,0],zb=0,air=null,cambers=null,b3=null,carichi=null){
  const g=M.g; g.position.set(x,air?air.z:Hm(x,y),-y); g.rotation.set(0,h,0);
  /* MOTORE FISICO 3D (Versione 18): l'auto ha un orientamento vero, anche su un fianco o capovolta. Si mette tutta l'auto con il quaternione del corpo rigido
     (fisica: x avanti, y sinistra, z su; qui: X avanti, Y su, Z destra, quindi (w,x,y,z) diventa (x,z,−y,w)). L'origine del modello è il suolo sotto il
     baricentro con l'auto ferma: per questo si scende di cgH meno il cedimento medio lungo l'asse "su" della scocca */
  if(b3){ const [qw,qx,qy,qz]=b3.q, [cF0,cR0]=cedimento(), d=altBar()-(cF0+cR0)/2, su=[2*(qx*qz+qw*qy),2*(qy*qz-qw*qx),1-2*(qx*qx+qy*qy)];
    g.position.set(b3.p[0]-d*su[0],b3.p[2]-d*su[2],-(b3.p[1]-d*su[1])); g.quaternion.set(qx,qz,-qy,qw); }
  // inclinazione col terreno: beccheggio lungo il muso, rollio lungo il fianco destro
  const gx=(Hm(x+1,y)-Hm(x-1,y))/2, gy=(Hm(x,y+1)-Hm(x,y-1))/2, ch=Math.cos(h), sh=Math.sin(h);
  if(b3) M.tilt.rotation.set(0,0,0);                          // col 3D l'inclinazione vera è già nel quaternione
  else if(air) M.tilt.rotation.set(0,0,air.ap);                     // in volo: l'assetto che ha preso sul labbro
  else M.tilt.rotation.set(-Math.atan(gx*sh-gy*ch),0,Math.atan(gx*ch+gy*sh));
  // carrozzeria: rollio attorno all'asse lungo, beccheggio attorno a quello trasversale (esagerati di "ex")
  /* con le ruote vere (regola del 21 dicembre) ogni ruota porta raggio e distanza dalla mezzeria suoi (w.r, w.z); la scocca si posa sulla media dei raggi (M.rMed) */
  const ws=+($('wheelS')?$('wheelS').value:2), wr=M.regola==='vere'||M.propria?M.rMed:0.32*ws, wz=zRuota(ws);      /* propria: auto importata, ha sempre le ruote del suo modello */
  /* carrozzeria: la parte che SEGUE il suolo resta vera, si esagera solo il movimento della scocca RISPETTO alle ruote
     (così le ruote non affondano nell'asfalto e non restano sospese) */
  const rF=(rd[0]+rd[1])/2, rR=(rd[2]+rd[3])/2, rAvg=(rF+rR)/2;
  const rr=((rd[1]-rd[0])+(rd[3]-rd[2]))/(2*stato.T), pr=(rF-rR)/stato.L;          // rollio e beccheggio imposti dal suolo
  /* il cedimento sotto carico è vero, non si esagera: la scocca scende della media dei due assali e si inclina verso quello più schiacciato */
  const [cF,cR]=cedimento(), cMed=(cF+cR)/2, cPend=(cF-cR)/stato.L-(P.clrF-P.clrR)/stato.L, clr=P.clrR+(P.clrF-P.clrR)*((a-b)/2+0.05+b)/(a+b);      /* muso e coda ad altezze diverse: la scocca si inclina, vista e fisica insieme */
  M.body.position.set((a-b)/2+0.05,0.68+wr-0.32+(clr-0.25)-cMed+rAvg+Math.max(-0.35,Math.min(0.5,(zb-rAvg)*ex)),0);   // esagerato, ma senza far entrare la scocca nell'asfalto
  M.body.rotation.set(-rr+(phi+rr)*ex,0,-(-pr+(th+pr)*ex)-cPend,'XYZ');
  /* col 3D la scocca è il corpo rigido: rollio e beccheggio veri sono già nel quaternione. Il cursore «esagera sospensioni» aggiunge solo la parte in più ((ex−1) volte quella vera),
     e solo con l'auto dritta: oltre ~35° di inclinazione si vede la posa vera, senza esagerare un ribaltamento */
  if(b3){ const su=1-2*(b3.q[1]*b3.q[1]+b3.q[2]*b3.q[2]), k=Math.max(0,Math.min(1,(su-0.82)/0.1))*(ex-1);
    M.body.position.y=0.68+wr-0.32+(clr-0.25)-cMed; M.body.rotation.set(Math.max(-0.3,Math.min(0.3,phi*k)),0,-Math.max(-0.2,Math.min(0.2,th*k))+(P.clrF-P.clrR)/stato.L,'XYZ'); }
  const wp=[[a,-stato.T/2],[a,stato.T/2],[-b,-stato.T/2],[-b,stato.T/2]];   // nel modello 3D +Z locale = destra dell'auto
  /* auto importata: le ruote si disegnano dove le ha il modello (passo disegnato M.passoDis), attorno al centro tra gli assi della fisica; la fisica usa il passo vero */
  if(M.passoDis){ const c=(a-b)/2; wp[0][0]=wp[1][0]=c+M.passoDis/2; wp[2][0]=wp[3][0]=c-M.passoDis/2; }
  /* GOMMA CHE CEDE COL CARICO. La fisica la tratta da molla: si schiaccia di carico / rigidezza (cursore «Rigidezza verticale della gomma»). In rd c'è già la parte che CAMBIA col carico, ma non quella da ferma:
     la gomma statica era disegnata tonda, a filo d'asfalto, e una scarica (l'interna in curva, le dietro in staccata) restava sollevata fino a 12 mm pur toccando. Qui il centro scende anche di quella.
     Non si deforma niente: il fondo finisce sotto la strada, che lo nasconde, e resta un piatto alla quota giusta. Sopra 1 il cursore ingrandisce tutto il cedimento, statico e no: a carico zero torna sempre tonda.
     Nel replay il carico registrato è tagliato a metà del peso: lì si ingrandisce solo la parte statica */
  const q=b3&&P.ruoteV?LUCE.gommaCede:0, cede=i=>{ const st=P.mass*9.81*(i<2?P.wf:1-P.wf)/2, Fz=carichi?carichi[i].Fz||0:st; return (q*st+Math.max(0,q-1)*(Fz-st))/P.kPneu; };
  /* LEVA. Le ruote ingrandite sono disegnate più in fuori di quelle della fisica (zRuota: anche 30 cm per parte). Quando l'auto rolla rispetto alla strada, quella leva alzava la gomma interna e affondava l'esterna
     di 1-2 cm. Qui ogni ruota torna alla distanza da terra che ha nella fisica. "storta" = di quanto sale l'auto verso sinistra per ogni metro, meno la pendenza della strada; mai più di 5 cm (in volo o ribaltata non serve) */
  const storta=q?2*(b3.q[2]*b3.q[3]+b3.q[0]*b3.q[1])-(gy*ch-gx*sh):0, leva=(w,i)=>Math.min(1,q)*Math.max(-.05,Math.min(.05,(i%2?-1:1)*Math.max(0,(w.z??wz)-stato.T/2)*storta));
  /* nelle buche la ruota disegnata scende quanto la buca sembra profonda (buche3d.js), non con l'auto per aria */
  const giu=g.position.y-Hm(x,y)<.35?i=>{ const X=x+ch*wp[i][0]+sh*wp[i][1], Y=y+sh*wp[i][0]-ch*wp[i][1]; return affondo(X,Y)+affondaMolle(X,Y); }:()=>0;
  const zp=i=>{ const w=M.wheels[i]; return Math.sign(wp[i][1])*(w.z??wz); }, yp0=i=>(M.wheels[i].r??wr)+rd[i]-(q?cede(i)+leva(M.wheels[i],i):0)-giu(i), spancia=spanciate(M,g,i=>yp0(i),wp,zp,giu,gx,gy,wr,b3,carichi,delta), yp=i=>yp0(i)+spancia[i];
  /* se le gomme cedono meno, tutta l'auto sta più alta: la scocca sale e si inclina come le quattro ruote alzate, così la distanza gomma-parafango resta quella di prima (alla Due Cavilli la gomma bucava la coda) */
  if(b3&&(LUCE.gommaPiega||LUCE.gommaSalto)){ const [A,B2,C2,D]=SCOCCA; M.body.position.y+=(A+B2+C2+D)/4; M.body.rotation.x-=(B2+D-A-C2)/2/(zp(1)-zp(0)); M.body.rotation.z+=(A+B2-C2-D)/2/(wp[0][0]-wp[2][0]); }
  M.wheels.forEach((w,i)=>{
    w.hold.position.set(wp[i][0],yp(i),Math.sign(wp[i][1])*(w.z??wz));   // la ruota segue il suolo vero: sale sui dossi, scende nelle buche
    /* convergenza (attorno alla verticale) e camber (attorno all'asse lungo), esagerati come il rollio: quelli veri sono pochi gradi. tetto a 25 gradi */
    const sx=i%2?-1:1, conv=-sx*(i<2?P.convF:P.convR)*D2R, cam=sx*-(cambers?cambers[i]:(i<2?P.camF:P.camR))*D2R, esag=v=>Math.max(-0.44,Math.min(0.44,v*(b3?1:ex)));      /* col 3D camber e convergenza veri: dopo un urto il camber esagerato faceva ruote storte */
    w.hold.rotation.set(esag(cam),(i<2?angoloRuota(delta,-wp[i][1]):0)+esag(conv),0,'YXZ'); w.hold.visible=showWheels;
    if(w.sc) w.spin.scale.setScalar(w.sc); else w.spin.scale.set(ws,ws,Math.min(ws,2.5)); });      /* ruote vere: larghezza e diametro crescono insieme, senza tetto */   // il cilindro della ruota ha l'asse lungo Z: X e Y = raggio, Z = larghezza
  /* i parafanghi sono attaccati alla scocca. Se la scocca scende (o rolla) tanto da toccare la gomma, il parafango si ferma lì: coi movimenti esagerati la ruota lo bucherebbe */
  const B=M.body, cr=Math.cos(B.rotation.x), sr=Math.sin(B.rotation.x), cb=Math.cos(B.rotation.z), sb=Math.sin(B.rotation.z);
  M.parafanghi.forEach((p,i)=>{ const w=M.wheels[i], yr=p.userData.yr??M.yr, z=Math.sign(wp[i][1])*(w.z??wz), ySc=B.position.y+p.position.x*sb*cr+yr*cb*cr-z*sr; p.position.y=yr+Math.max(0,(w.r??wr)+rd[i]+spancia[i]-ySc-(p.userData.gioco??M.gioco)); if(M.uParaf) M.uParaf.value.setComponent(i,p.position.y-M.yr); });      // parafanghi uniti alla vernice (carrozzeria.js): lo spostamento va alla scheda video
}

const wheelRot=[0,0,0,0];
/* battistrada: sopra MOSSA rad/s si mostra il disegno «in corsa» (gomme.js spiega perché). Per tornare a quello da fermo si aspetta di scendere un quarto più giù, se no a velocità costante lampeggerebbe */
/* velo = quanto si vede il disco sfumato al posto delle razze. Ci arriva in qualche fotogramma, se no una ruota che si blocca farebbe un lampo */
function giraRuota(w,vel){ const om=Math.abs(vel); w.velo=(w.velo||0)+(LUCE.ruoteVeloci*quantoVelo(om)-(w.velo||0))*.3; w.scia=(w.scia||0)+(om/60-(w.scia||0))*.3;      /* scia = quanto gira la ruota in un sessantesimo di secondo */
  const c=om>(w.corsa?MOSSA*.75:MOSSA); if(c===!!w.corsa) return; w.corsa=c; if(w.due&&w.tyre) w.tyre.geometry=w.due[c?1:0]; }

/* BORDI E TRAMA DEI SEGNI: un'immagine di 64×256 punti fatta nel browser, letta sul nastrino: u di traverso (da 0 a 1), v lungo la gomma (PERIODO_TRAMA metri, poi si ripete).
   - Di traverso: al centro nero pieno, ai lati sfuma a zero come la gomma vera, che morde forte al centro dell'impronta e appena sui fianchi.
     LUCE.segniMorbidi = quanta parte di ogni lato sfuma, da 0 (bordo netto, com'era) a SFUMA.
   - La trama (LUCE.segniTrama, 0 = nero uniforme e bordo dritto, com'era): un segno vero non è nastro adesivo. Il giudice delle foto (20 dicembre, secondo giro):
     da lontano le righine fini spariscono, servono chiazze grandi; il contorno deve essere irregolare, non dritto. Quindi tre cose:
       1. CHIAZZE: tratti di 0,5-1,5 m dove la gomma ha lasciato meno nero, spesso solo da un lato (la gomma si appoggia di più su un fianco). Si vedono anche da 85 m.
       2. CONTORNO: i due bordi si spostano dentro e fuori lungo la corsa (ogni 20-80 cm), indipendenti tra loro: il nastro non ha più due righe dritte.
       3. RIGHINE: i tasselli del battistrada, fitte lungo la corsa, più forti sui fianchi.
     Le parti scure restano nero PIENO: la trama toglie nero solo nelle chiazze e sui fianchi, e la trama stessa si alza (compensa) finché il nero
     comune del centro torna quello di prima. Mai grigio sporco. (Nel secondo giro compensa alzava il nero dei tratti, ma lì un traverso pieno arriva già
     quasi a 1 e il di più si perdeva: da lontano il segno risultava più chiaro di prima.)
   Una sola immagine per tutto il gioco, mai buttata: 64 kB. Per la scheda video costa come prima: una lettura per punto colorato (alphaMap, canale verde) */
const LT=256, BORDO_SEGNI=new T.DataTexture(new Uint8Array(64*LT*4),64,LT); BORDO_SEGNI.magFilter=T.LinearFilter;
BORDO_SEGNI.minFilter=T.LinearMipmapLinearFilter; BORDO_SEGNI.generateMipmaps=false;      /* le copie rimpicciolite (mipmap) le fa bordoSegni, a mano: vedi DA LONTANO */
BORDO_SEGNI.wrapT=T.RepeatWrapping;      // lungo la gomma la trama si ripete senza giunte
const PERIODO_TRAMA=12;      // metri lungo la gomma prima che la trama si ripeta: le chiazze grandi, ripetute ogni 3 m, si sarebbero lette come un motivo
let bordoFatto='';
const SFUMA=0.25;      // parte della larghezza che sfuma per lato col cursore al massimo: il centro resta almeno metà nastro, pieno
const FRANGIA=0.12;    // col cursore della trama al massimo, quanta larghezza in più per lato serve al contorno per entrare e uscire
/* numeri pseudocasuali sempre uguali (la trama non deve cambiare da una partita all'altra né tra prima e dopo una foto) */
const caso=k=>{ const x=Math.sin(k*127.1+311.7)*43758.5453; return x-Math.floor(x); };
/* rumore morbido lungo v, che si richiude su sé stesso: un valore a caso ogni «passo» righe, raccordato con una curva a S. seme: rumori diversi */
const morbido=(j,passo,seme)=>{ const n=LT/passo, a=Math.floor(j/passo), f=j/passo-a, t=f*f*(3-2*f); return caso(seme+a%n)*(1-t)+caso(seme+(a+1)%n)*t; };
const sS=(a,b,x)=>{ const t=Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t); };
let compensa=1;      // di quanto alzare la trama perché il nero del centro resti quello di prima
const MIP_TRAMA=[0,1];      // per ogni copia rimpicciolita (0 = la più grande, quella di vicino): quanto è già il segno uniforme di prima. Misurato col nero dei segni in regia: con [0,0,0.5,1] restava più tenue di prima
const margine=()=>SFUMA*LUCE.segniMorbidi+FRANGIA*LUCE.segniTrama;      // parte della larghezza (per lato) fuori dal segno di prima: sfumatura + spazio del contorno
function bordoSegni(){
  const m=LUCE.segniMorbidi, tr=LUCE.segniTrama, chiave=m+'|'+tr; if(chiave===bordoFatto) return; bordoFatto=chiave; const f=SFUMA*m, fr=FRANGIA*tr, mg=f+fr;
  /* righine: un valore per colonna, smussato con le vicine (larghe 2-3 punti), che lungo v ondeggia con una fase sua. Frequenze intere: la trama si richiude su sé stessa */
  const col=[], fase=[]; for(let i=0;i<64;i++){ col.push(caso(i)); fase.push(caso(i+100)*6.283); }
  const riga=i=>(col[(i+63)%64]+2*col[i]+col[(i+1)%64])/4, centro=[], vicino=new Float32Array(64*LT), lontano=new Float32Array(64*LT);
  for(let j=0;j<LT;j++){
    /* contorno: dove comincia il nero, per lato. 0 = bordo di sempre (mg dal lato), 1 = tutto in fuori. Due rumori: onde lunghe ~80 cm e corte ~20 cm */
    const bS=0.65*morbido(j,16,500)+0.35*morbido(j,4,600), bD=0.65*morbido(j,16,700)+0.35*morbido(j,4,800);
    /* chiazze: rumore lungo ~1 m, acceso solo sopra una soglia (così sono chiazze separate, non un grigio dappertutto); una per lato e una piena */
    const cS=sS(0.55,0.85,morbido(j,24,900)), cD=sS(0.55,0.85,morbido(j,24,1000)), cT=sS(0.62,0.9,morbido(j,40,1100));
    for(let i=0;i<64;i++){ const u=(i+0.5)/64;
      /* bordo: il nero comincia a e = (mg − fr·b) dal lato e sale in f (la sfumatura del cursore), almeno 1,5 punti per non tornare a spigolo */
      const lato=(e,b)=>{ const x0=mg-fr*b-f, w=f>0?Math.max(f,1.5/64):1e-4; return sS(x0,x0+w,e); };      // cursore dei bordi a 0: taglio netto come prima
      const a=Math.min(lato(u,bS),lato(1-u,bD)), fianco=1-sS(mg,mg+0.25,Math.min(u,1-u));      // fianco: 1 vicino al bordo, 0 al centro
      /* righine: cambiano ogni ~20 cm lungo la corsa (32 onde in 12 m), così sono grana spezzata e non righe tirate. Deboli al centro: sul cordolo bianco,
         righe lunghe e forti facevano una fascia grigia rigata, come sporco (giudice, terzo giro) */
      const strappo=riga(i)*(0.5+0.5*Math.sin(6.283*32*j/LT+fase[i]));
      const chiazza=Math.max(cT,cS*(1-u)*(1-u)*1.6,cD*u*u*1.6);      // la chiazza di un lato sfuma verso l'altro
      const M=Math.max(0,1-tr*(0.5*Math.min(1,chiazza)+(0.04+0.4*fianco)*strappo));      /* chiazze 0,62 nel secondo giro: sul cordolo bianco diventavano fasce grigie */      // quanto nero resta: pieno fuori dalle chiazze, giù fino a ~0,3 dentro col cursore al massimo
      const v=a*M; vicino[64*j+i]=v; if(Math.min(u,1-u)>0.35) centro.push(v); } }
  /* compensa: il nero tipico del centro (il 75° percentile: le parti fuori dalle chiazze) torna pieno com'era. Col cursore a 0 vale 1: identico a prima */
  centro.sort((x,y)=>x-y); compensa=1/Math.max(0.3,centro[Math.floor(centro.length*0.75)]);
  /* DA LONTANO (giudice, terzo giro: dalla regia e dall'alto i segni erano più tenui di prima, confusi con la grana dell'asfalto).
     La scheda video, quando un segno è piccolo sullo schermo, legge le copie rimpicciolite della trama: fatte in automatico sono la media di chiazze chiare,
     contorno largo e nero, cioè grigio. Qui le copie si fanno a mano: le prime due (da vicino) sono la trama, dalla terza in poi diventano il segno di PRIMA,
     uniforme, largo e nero come prima del 20 dicembre. Così la trama conta solo da vicino e da lontano
     il nero medio torna quello di sempre. Il costo per la scheda video non cambia: è lei che sceglie la copia, come faceva già */
  const fo=f*(1-2*mg)/(1-2*f);      // la sfumatura di prima, misurata nella larghezza di adesso (il nastro ora è più largo di FRANGIA)
  for(let j=0;j<LT;j++) for(let i=0;i<64;i++){ const e=Math.min((i+0.5)/64,1-(i+0.5)/64); lontano[64*j+i]=fo>0?sS(mg-fo,mg,e):e>=mg?1:0; }
  for(let k=0;k<vicino.length;k++) vicino[k]=Math.min(1,vicino[k]*compensa);      // la trama da vicino: il nero comune del centro torna pieno (1), le chiazze restano più chiare
  const livelli=[]; let w=64, h=LT, A=vicino, B=lontano;
  for(let L=0;;L++){ const quanto=MIP_TRAMA[Math.min(L,MIP_TRAMA.length-1)], img=new Uint8Array(w*h*4);      // quanto: 0 = trama, 1 = segno di prima
    for(let k=0;k<w*h;k++) img.fill(Math.round(255*(A[k]*(1-quanto)+B[k]*quanto)),4*k,4*k+4);
    livelli.push({data:img,width:w,height:h}); if(w===1&&h===1) break;
    const w2=Math.max(1,w>>1), h2=Math.max(1,h>>1), dimezza=X=>{ const Y=new Float32Array(w2*h2);      // media dei 2×2 punti (o 2, quando un lato è già 1)
      for(let y=0;y<h2;y++) for(let x=0;x<w2;x++){ let t=0, c=0; for(let yy=2*y;yy<Math.min(h,2*y+2);yy++) for(let xx=2*x;xx<Math.min(w,2*x+2);xx++){ t+=X[yy*w+xx]; c++; } Y[y*w2+x]=t/c; } return Y; };
    A=dimezza(A); B=dimezza(B); w=w2; h=h2; }
  BORDO_SEGNI.image.data.set(livelli[0].data); BORDO_SEGNI.mipmaps=livelli; BORDO_SEGNI.needsUpdate=true;
}
/* Ogni tratto comincia dove finiva il precedente della stessa gomma (fisica: da prevW a now). Prima ognuno aveva gli angoli suoi,
   perpendicolari a sé: in curva tra due tratti restava un cuneo vuoto da una parte e due neri sovrapposti dall'altra, a scalini, più una riga chiara sulla giunta.
   Ora la giunta è in comune: i due nastrini si incontrano sulla bisettrice (come le cornici tagliate a 45°), senza buchi né doppioni.
   G.fini ricorda dove finisce l'ultimo tratto di ogni gomma (anche degli avversari): la chiave sono le coordinate esatte, uguali al bit perché è lo stesso punto */
/* terreno più cordolo in rilievo: i segni neri ci salgono sopra */
const sopraTutto=(x,y)=>Hall(x,y)+rialzo(x,y,LUCE.cordoli);
function giunta(G,P3,x,y,mx,my,w,kp,j){       // sposta i due vertici della giunta (j=0 inizio, 2 fine del tratto) sulla bisettrice
  let X=x+mx*w, Y=y+my*w; P3.setXYZ(4*kp+j,X,sopraTutto(X,Y)+0.04,-Y);      // lato sinistro del nastro
  X=x-mx*w; Y=y-my*w; P3.setXYZ(4*kp+j+1,X,sopraTutto(X,Y)+0.04,-Y);           // lato destro
}
/* SOTTO LA RUOTA DISEGNATA. La fisica fa toccare le gomme a mezza carreggiata dal centro (T/2, per la Catorcham 68 cm). Le ruote del 3D, quando sono
   ingrandite (cursore «Dimensione ruote», di serie 1,5×), sono spostate in fuori per non entrare nella scocca (zRuota): a 1,5× stanno a 1,00 m, 33 cm più in fuori.
   I segni nascevano dove tocca la fisica, quindi tutti e quattro 33 cm verso il centro: la riga sembrava passare sotto la pancia dell'auto (misura: tests/segni_ruote.py).
   Ogni punto si sposta in fuori di quanto è spostata la ruota disegnata, lungo il fianco dell'auto in quell'istante (h: dove punta il muso).
   Le ruote 0 e 2 sono a sinistra (+y della fisica), 1 e 3 a destra. Tratti senza h (vecchi): nessuno spostamento */
function inFuori(x,y,h,i,o,out){ if(h===undefined||!o){ out[0]=x; out[1]=y; return out; } const k=i%2?-o:o; out[0]=x-Math.sin(h)*k; out[1]=y+Math.cos(h)*k; return out; }
const pA=[0,0], pB=[0,0];
/* Z: dove si disegnano. Per i segni del gioco è G3 stesso (segni, SEGN, sgN, skDrawn, fini); per quelli del replay un pacchetto uguale con la sua mesh (segniReplay). lista: i tratti da aggiungere.
   Ogni tratto: [x0,y0, x1,y1, quanto striscia alla fine, ruota, quanto strisciava all'inizio, h all'inizio, h alla fine, carreggiata] (gli ultimi tre da vista2d.js e replay.js) */
const NERO_GOMMA=[.004,.004,.005], SOLCO_ERBA=[.075,.048,.022], SOLCO_GHIAIA=[.23,.16,.085];
const zM=new T.Matrix4(), zP=new T.Vector3(), zQ=new T.Quaternion(), zE=new T.Euler(), zS=new T.Vector3(), zC=new T.Color();
function aggiungiSegni(G,lista=skids,Z=G){
  const P3=Z.segni.geometry.attributes.position, C4=Z.segni.geometry.attributes.color, U2=Z.segni.geometry.attributes.uv; P3.clearUpdateRanges(); C4.clearUpdateRanges(); U2.clearUpdateRanges(); bordoSegni();
  /* la sfumatura sta FUORI dalla larghezza di prima: il nastro si allarga di quanto serve perché il centro, largo come il segno di prima, resti nero pieno.
     Prima (ritoccato su parere del giudice delle foto) sfumava dentro, fino al 20 % per lato: da vicino restava un alone sporco e i segni deboli schiarivano */
  const larga=1/(1-2*margine()), ws=+($('wheelS')?$('wheelS').value:1.5)||1.5;
  for(;Z.skDrawn<lista.length;Z.skDrawn++){
    const q=lista[Z.skDrawn], [rx0,ry0,rx1,ry1,s,i,era,h0,h1,Tc]=q, o=Tc?zRuota(ws,Tc)-Tc/2:0;
    const [x0,y0]=inFuori(rx0,ry0,h0===undefined?h1:h0,i,o,pA), [x1,y1]=inFuori(rx1,ry1,h1,i,o,pB);
    const n=Z.sgN++, k=n%Z.SEGN, L=Math.hypot(x1-x0,y1-y0)||1, nx=-(y1-y0)/L, ny=(x1-x0)/L,
      w0=(0.10+0.05*era)*larga, w1=(0.10+0.05*s)*larga, a0=neroSegno(era), a1=neroSegno(s);   // larghezza e nero sfumano dall'inizio alla fine del tratto
    const chiave=rx0+','+ry0, pr=Z.fini.get(chiave); let mx=nx, my=ny, c2=1, v0=caso(rx0*0.37+ry0*0.61);      // v0: una striscia nuova parte da un punto a caso della trama
    const vivo=pr&&n-pr.n<Z.SEGN;      // il tratto prima di questa gomma è ancora disegnato (non riscritto da uno più nuovo)
    if(pr){ Z.fini.delete(chiave); v0=pr.v; }
    if(vivo){ const bx=pr.nx+nx, by=pr.ny+ny, bl=Math.hypot(bx,by), c=bl/2;      // c = coseno di metà angolo tra i due tratti
      if(c>0.5){ mx=bx/bl; my=by/bl; c2=1/c;      // fino a 120° tra i due: oltre, la punta della cornice andrebbe lontanissima e resta il taglio dritto
        giunta(Z,P3,x0,y0,mx,my,w0*c2,pr.k,2); } else giunta(Z,P3,x0,y0,pr.nx,pr.ny,pr.w,pr.k,2);
      P3.addUpdateRange(12*pr.k+6,6);
      /* quello prima non è più la testa: torna largo e nero come doveva (vedi TESTE qui sotto) */
      C4.setW(4*pr.k+2,pr.a*pr.via); C4.setW(4*pr.k+3,pr.a*pr.via); C4.addUpdateRange(16*pr.k+8,8); if(Z.cont) Z.cont[pr.k]=k; }
    giunta(Z,P3,x0,y0,mx,my,w0*c2,k,0);
    /* TESTE E CODE (giudice delle foto, 20 dicembre: «le testate tagliate di netto sono la cosa più adesiva»). Un segno vero comincia e finisce sfumando,
       stretto e storto: qui l'ultimo tratto di ogni gomma (la testa, sotto la ruota) e il primo di una striscia nuova (la coda) vanno a zero di nero,
       si stringono e hanno la punta storta (un lato più lungo dell'altro, a caso). Quando arriva il tratto dopo, la testa torna normale (sopra).
       Col cursore della trama a 0 niente di tutto questo: tagli dritti come prima */
    const tq=Math.min(1,2*LUCE.segniTrama), stretta=1-0.45*tq, storta=(caso(n*0.73)-0.5)*0.5*L*tq;
    if(tq>0){ let X=x1+(x1-x0)/L*storta+nx*w1*stretta, Y=y1+(y1-y0)/L*storta+ny*w1*stretta; P3.setXYZ(4*k+2,X,sopraTutto(X,Y)+0.04,-Y);
      X=x1-(x1-x0)/L*storta-nx*w1*stretta; Y=y1-(y1-y0)/L*storta-ny*w1*stretta; P3.setXYZ(4*k+3,X,sopraTutto(X,Y)+0.04,-Y); }
    else giunta(Z,P3,x1,y1,nx,ny,w1,k,2);
    if(!vivo&&tq>0) giunta(Z,P3,x0,y0,mx,my,w0*stretta,k,0);      // coda: anche l'inizio di una striscia nuova è stretto
    const aT=a1*(1-tq), aC=vivo?a0:a0*(1-tq);      // nero della testa e della coda
    const suo=DETRITI.q>0?terrainAt(x1,y1):0, T3=suo===GRASS?tintaSolco(suo,SOLCO_ERBA):suo===GRAVEL?tintaSolco(suo,SOLCO_GHIAIA):NERO_GOMMA;      // sull'erba il solco scopre la terra, nella ghiaia quella umida sotto
    /* coi solchi nuovi i fondi molli li disegna solchi3d.js: qui il tratto resta (l'ordine conta) ma trasparente. Nel replay, per ora, si vede ancora il nastro vecchio */
    const via=Z===G&&SOLCHI.modo&&suo&&molle(suo)?0:1;
    for(let j=0;j<4;j++) C4.setXYZW(4*k+j,T3[0],T3[1],T3[2],via*(j<2?aC:aT));
    if(Z.cont) Z.cont[k]=-1;
    const v1=v0+L/PERIODO_TRAMA; U2.setXY(4*k,0,v0); U2.setXY(4*k+1,1,v0); U2.setXY(4*k+2,0,v1); U2.setXY(4*k+3,1,v1);      // lungo la gomma: metri percorsi, la trama continua da un tratto all'altro
    Z.fini.set(rx1+','+ry1,{via,k,n,nx,ny,v:v1-Math.floor(v1),a:a1,w:w1});      // a, w: nero e larghezza veri della fine, per quando smette di essere la testa      // chiave: il punto della fisica, uguale al bit all'inizio del tratto dopo
    P3.addUpdateRange(12*k,12); C4.addUpdateRange(16*k,16); U2.addUpdateRange(8*k,8); }
  if(Z.fini.size>256) for(const key of Z.fini.keys()){ Z.fini.delete(key); if(Z.fini.size<=128) break; }      // gomme che non segnano più: i ricordi vecchi si buttano
  P3.needsUpdate=C4.needsUpdate=U2.needsUpdate=true; Z.segni.geometry.setDrawRange(0,6*Math.min(Z.sgN,Z.SEGN));
}
/* TESTE NEL REPLAY. La mesh del replay è fatta tutta in una volta: ogni tratto ha già il suo seguito, quindi nessuno sarebbe una testa sfumata.
   A ogni istante le teste sono gli ultimi tratti mostrati il cui seguito non è ancora nato (cont ≥ a): si sfuma la loro fine, e si rimette com'era quella
   delle teste di prima. Si guardano solo gli ultimi 200 tratti (bastano: ne nascono al più 4 ogni 0,4 m) e solo quando a cambia: lavoro trascurabile */
function testeReplay(Z,a){
  if(a===Z.visti) return; Z.visti=a; const C4=Z.segni.geometry.attributes.color, tq=Math.min(1,2*LUCE.segniTrama); C4.clearUpdateRanges();
  for(const k of Z.teste){ C4.setW(4*k+2,Z.aVero[k]); C4.setW(4*k+3,Z.aVero[k]); C4.addUpdateRange(16*k+8,8); } Z.teste.length=0;
  if(tq>0) for(let k=a-1;k>=Math.max(0,a-200);k--) if(Z.cont[k]>=a){ const w=Z.aVero[k]*(1-tq); C4.setW(4*k+2,w); C4.setW(4*k+3,w); C4.addUpdateRange(16*k+8,8); Z.teste.push(k); }
  C4.needsUpdate=true;
}
/* SEGNI DEL REPLAY. I tratti li calcola replay.js dai numeri registrati, tutti in una volta all'apertura, in ordine di tempo; qui stanno in una mesh loro,
   grande quanto serve, con lo stesso materiale dei segni veri. A ogni immagine si mostrano solo i primi, quelli nati fino all'istante guardato (setDrawRange):
   avanti, indietro e salti non costano niente. Intanto i segni veri sono nascosti; uscendo dal replay la mesh si butta (dispose) e i segni veri tornano */
function segniReplay(G,RP){
  const SR=RP&&RP.segni;
  const chiave=(+($('wheelS')?$('wheelS').value:1.5)||1.5)+'|'+LUCE.segniMorbidi+'|'+LUCE.segniTrama;      // ruote più grandi o cursori dei segni cambiati: si rifà la mesh (qualche ms, solo quando li tocchi)
  if(G.segniR&&(G.segniR.per!==SR||G.segniR.chiave!==chiave)){ G.S.remove(G.segniR.segni); G.segniR.segni.geometry.dispose(); G.segniR=null; }
  if(SR&&!G.segniR){ const n=Math.max(1,SR.lista.length), g=new T.BufferGeometry(), I=new Uint32Array(n*6), U=new Float32Array(n*8);
    for(let k=0;k<n;k++){ I.set([4*k,4*k+1,4*k+2, 4*k+1,4*k+3,4*k+2],6*k); U.set([0,0, 1,0, 0,1, 1,1],8*k); }
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*12),3)); g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*16),4)); g.setAttribute('uv',new T.BufferAttribute(U,2)); g.setIndex(new T.BufferAttribute(I,1));
    const m=new T.Mesh(g,G.segni.material); m.frustumCulled=false; G.S.add(m);
    G.segniR={per:SR,chiave,segni:m,SEGN:n,sgN:0,skDrawn:0,fini:new Map(),cont:new Int32Array(n).fill(-1),aVero:null,teste:[],visti:-1};
    aggiungiSegni(G,SR.lista,G.segniR); const C4=g.attributes.color; G.segniR.aVero=Float32Array.from({length:n},(_,k)=>C4.getW(4*k+2)); }      // aVero: il nero della fine di ogni tratto, con la mesh completa
  if(G.segniR){ const t=SR.t; let a=0, b=t.length; while(a<b){ const m=(a+b)>>1; if(t[m]<=RP.t) a=m+1; else b=m; }      // quanti sono nati fino a RP.t
    G.segniR.segni.geometry.setDrawRange(0,6*a); testeReplay(G.segniR,a); }
  const nascondi=!!G.segniR; if(nascondi!==!!G.segniVia){ G.segniVia=nascondi; G.segni.visible=!nascondi; }      // i segni veri: nascosti solo mentre ci sono quelli del replay
}
/* AVVERSARI. Stessa carrozzeria e stessa posa della tua auto, con il loro colore. Per ognuno si "monta" la sua auto (conAuto), così ruote, rollio e altezza vengono dai SUOI numeri.
   Chi è fuori inquadratura non si disegna */
function nomeSopra(A){ const c=document.createElement('canvas'); c.width=256; c.height=64; const x=c.getContext('2d'), scrivi=()=>{ x.clearRect(0,0,256,64); x.drawImage(targhetta(A).tela,0,0,256,64); };
  const tx=new T.CanvasTexture(c); tx.colorSpace=T.SRGBColorSpace; const riscrivi=()=>pronti.then(()=>{ scrivi(); tx.needsUpdate=true; }); riscrivi();      // finché il carattere non c'è la targhetta resta vuota: meglio un attimo senza nome che un carattere a caso
  /* bianco un filo più basso: sopra 0,975 il bagliore (bagliore.js) lo scambierebbe per una luce e il nome si sfocherebbe */
  const s=new T.Sprite(new T.SpriteMaterial({map:tx,color:new T.Color().setScalar(.88),toneMapped:false,depthTest:false})); s.renderOrder=10; s.userData.riscrivi=riscrivi; return s; }
/* nel plastico le auto sono vicinissime e i nomi si coprirebbero: lì basta un bollino del loro colore */
function bollino(col){ const c=document.createElement('canvas'); c.width=c.height=64; const x=c.getContext('2d'); x.fillStyle=col; x.strokeStyle='#111'; x.lineWidth=9; x.beginPath(); x.arc(32,32,25,0,7); x.fill(); x.stroke(); const tx=new T.CanvasTexture(c); tx.colorSpace=T.SRGBColorSpace; const s=new T.Sprite(new T.SpriteMaterial({map:tx,toneMapped:false,depthTest:false})); s.renderOrder=9; return s; }
/* PIAZZOLE: un pezzetto di griglia per ognuna, coi punti appoggiati al terreno ogni mezzo metro (segue le pendenze), e una sola immagine con tutti i numeri: un ordine di disegno in tutto.
   Come i segni delle gomme: 4 cm sopra l'asfalto, davanti a lui nella profondità (polygonOffset) e senza scriverla. renderOrder -1: segni e ombre di contatto ci passano sopra */
function dipingiGriglia(G){
  const L=PIAZZ.dietro+PIAZZ.avanti, W=2*PIAZZ.lato, q=gara.piazzole, a=12, b=8, px=48, cw=Math.ceil(L*px), ch=Math.ceil(W*px), pos=[], uv=[], ix=[], c=document.createElement('canvas'); c.width=cw; c.height=ch*q.length; const x=c.getContext('2d');
  q.forEach((p,k)=>{ const co=Math.cos(p.h), se=Math.sin(p.h), o=pos.length/3;
    for(let j=0;j<=b;j++) for(let i=0;i<=a;i++){ const u=p.av+PIAZZ.stacco-PIAZZ.dietro+L*i/a, v=W*j/b-PIAZZ.lato, X=p.x+co*u-se*v, Y=p.y+se*u+co*v; pos.push(X,Hall(X,Y)+.04,-Y); uv.push(i/a,1-(k+1-j/b)/q.length);
      if(i<a&&j<b){ const n=o+j*(a+1)+i; ix.push(n,n+1,n+a+1, n+1,n+a+2,n+a+1); } } });
  /* il fondo è bianco quasi trasparente e non vuoto: il vuoto vale nero, e da lontano la scheda video mescolerebbe quel nero nei bordi della vernice */
  const scrivi=()=>{ x.setTransform(1,0,0,1,0,0); x.clearRect(0,0,c.width,c.height); x.fillStyle='rgba(255,255,255,.01)'; x.fillRect(0,0,c.width,c.height); q.forEach((p,k)=>{ x.setTransform(px,0,0,-px,PIAZZ.dietro*px,(k+.5)*ch); dipingiPiazzola(x,k+1,p.h); }); }; scrivi();
  const tx=new T.CanvasTexture(c); tx.colorSpace=T.SRGBColorSpace; tx.anisotropy=Math.min(8,G.R.capabilities.getMaxAnisotropy());
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); g.setIndex(ix); g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshLambertMaterial({map:tx,transparent:true,opacity:.9,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4})); m.receiveShadow=true; m.renderOrder=-1; G.S.add(m); G.griglia=m; }
function togliGriglia(G){ const m=G.griglia; if(!m) return; G.S.remove(m); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); G.griglia=null; }
function togliRivali(G){ for(const r of G.rivali){ G.S.remove(r.M.g,r.nome,r.punto); r.M.g.traverse(x=>{ if(x.geometry&&x!==r.M.sotto) x.geometry.dispose(); }); r.M.mats.forEach(m=>m.dispose()); for(const s of [r.nome,r.punto]){ s.material.map.dispose(); s.material.dispose(); } G.contatti=G.contatti.filter(m=>m!==r.M.sotto); } G.rivali=[]; }
ganci.targhette=()=>{ for(const r of G3.rivali||[]) r.nome.userData.riscrivi(); };      // cambiate le targhette: i nomi si ridipingono subito, anche in pausa
function rivali3D(G,dt,ex,raggio,plast){
  const ws=+$('wheelS').value||2;
  if(G.garaN!==gara.id||G.rivali.some(r=>r.M.ws!==ws||r.M.regola!==stato.ruote||r.M.forme!==stato.forme||r.M.battistrada!==r.A.P.gomma||r.M.cerchio!==cerchioDi(r.A.P.car,stato.cerchio))){ togliRivali(G); if(G.garaN!==gara.id){ togliGriglia(G); if(inGara()) dipingiGriglia(G); } G.garaN=gara.id; if(inGara()) for(const A of gara.auto) if(A!==TUA) conAuto(A,()=>{ const M=G.buildCar({...CAR(),col:A.col,acc:A.acc,num:A.num},false,1+G.rivali.length), nome=nomeSopra(A), punto=bollino(A.col); G.S.add(M.g,nome,punto); G.contatti.push(M.sotto); G.rivali.push({A,M,nome,punto,rot:[0,0,0,0]}); }); luceUI3D(); }
  const RP=stato.replay; for(const [k0,{A,M,nome,punto,rot}] of G.rivali.entries()){ const q0=RP?RP.rivali&&RP.rivali[k0]:null, c=RP?q0||A.car:A.car, t=A.tel, si=RP?!!q0&&!!t.out&&Math.hypot(c.x-RP.posa.x,c.y-RP.posa.y)<300:!!t.out&&(plast||Math.hypot(c.x-cam.x,c.y-cam.y)<raggio);      /* nel replay (replay.js) la posa registrata al posto di quella vera */ M.g.visible=si; nome.visible=si&&GARA.nomi&&!plast; punto.visible=si&&plast; if(!si) continue;
    conAuto(A,()=>poseCar(M,c.x,c.y,c.h,c.phi,c.th,c.delta,t.a,t.b,ex,true,c.b3?c.rd:c.air?[-.1,-.1,-.1,-.1]:c.rd,c.zb,c.b3?null:c.air?c:null,q0?q0.camber:t.out.map(o=>o.camber),c.b3||null,RP?((LUCE.gommaPiega||LUCE.gommaSalto)&&q0?q0.carichi:null):t.out));
    const R=.32*ws; M.wheels.forEach((w,i)=>{ const gi=q0?q0.gira[i]:t.out[i].gira; rot[i]-=gi*(RP?RP.dtSim:dt)/(w.r||R); w.spin.rotation.z=rot[i]; giraRuota(w,gi/(w.r||R)); }); M.sotto.visible=LUCE.contatto>0&&!c.air; M.stop.color.set((q0?q0.brake:A.input.brake)>.05?0xff2a1c:0x8f120d);
    const KC=RP&&RP.cam, vicino=KC?Math.hypot(c.x-KC.p[0],c.y-KC.p[1],c.z-KC.p[2])*Math.tan(KC.fov*Math.PI/360)*2*.17:1e9, k=G.basso||KC?Math.min(stato.W<600||stato.H<500?3.9:2.6,vicino):256*scalaNomi()/(G.ppm3||10); nome.scale.set(k,k/4,1); nome.position.set(c.x,(c.air?c.z:Hm(c.x,c.y))+2.5+k*.24,-c.y-1.7*Math.abs(Math.sin(c.h)));      // se l'auto punta in su o in giù sullo schermo è più alta: la targhetta sale di mezza auto, se no copre il muso
    if(plast){ const q=15/(G.ppm3||10); punto.scale.set(q,q,1); punto.position.set(c.x,Hm(c.x,c.y)+2,-c.y); } }
}
/* colore del nastro (voce 59), già in spazio lineare come vuole la scheda video: verde (-1), dal giallo all'arancio (0→1), rosso pieno (2).
   Giallo sRGB #ffe14a ≈ (1, 0.75, 0.07); arancio #ff8a1f ≈ (1, 0.25, 0.01); rosso #ff2a2a ≈ (1, 0.02, 0.02) */
const NAS=[0,0,0];
function coloreLinea(l){ if(l<0){ NAS[0]=0.02; NAS[1]=1; NAS[2]=0.14; } else if(l>1){ NAS[0]=1; NAS[1]=0.023; NAS[2]=0.023; } else { NAS[0]=1; NAS[1]=0.75+(0.25-0.75)*l; NAS[2]=0.07-0.06*l; } return NAS; }

/* DOVE METTERE LA TELECAMERA DEL COFANO. Ogni auto è diversa (la Merenders è un furgone, la Porchetta ha il parabrezza avanzato): si misura il profilo della carrozzeria
   con dei raggi dall'alto, dal muso all'indietro ogni 5 cm. Dove sale di 22 cm sopra il cofano comincia il parabrezza: la telecamera sta appena davanti, 35 cm sopra la lamiera.
   Una volta per auto */
function puntoCofano(M){ if(M.cofano) return M.cofano; M.g.updateMatrixWorld(true); const ray=new T.Raycaster(), mw=M.g.matrixWorld, giu=new T.Vector3(0,-1,0).transformDirection(mw), alt=x=>{ let y=0;
    for(const z of [0,.25,-.25]){ ray.set(new T.Vector3(x,5,z).applyMatrix4(mw),giu); const h=ray.intersectObject(M.body,true).find(h=>h.object.visible); if(h) y=Math.max(y,5-h.distance); } return y; };
  const pr=[]; for(let x=3.5;x>-1.5;x-=.05){ const y=alt(x); if(y>.3||pr.length) pr.push([x,y]); }
  const base=pr.length>8?Math.max(...pr.slice(2,9).map(p=>p[1])):.9; let k=pr.findIndex((p,i)=>i>8&&p[1]>base+.22); if(k<0) k=Math.min(pr.length-1,24);
  const q=pr[Math.max(3,k-3)]||[.5,1]; return M.cofano={a:q[0],su:q[1]+.35}; }
export function draw3D(dt){
  const G=G3, t=tel; if(!t.out) return;
  const a=t.a, b=t.b, ex=+($('suspX')?$('suspX').value:3);
  if(G.carM.ws!==(+$('wheelS').value||2)||G.carM.regola!==stato.ruote||G.carM.forme!==stato.forme||G.carM.battistrada!==P.gomma||G.carM.cerchio!==cerchioDi(P.car,stato.cerchio)) G.rebuildCars(G.carId);      // i parafanghi sono fatti sulla misura della ruota. Prima della posa, se no per un fotogramma l'auto nuova sta al centro del mondo
  /* REPLAY (replay.js): si disegna la posa registrata al posto dell'auto vera, che resta ferma dov'era. C ha gli stessi nomi di car */
  const RP=stato.replay, C=RP?RP.posa:car;
  /* dal cofano niente rollio esagerato: la telecamera è attaccata all'auto vera e il cofano le salirebbe davanti */
  poseCar(G.carM,C.x,C.y,C.h,C.phi,C.th,C.delta,a,b,bassa()&&stato.view==='cofano'?1:ex,true,C.b3?C.rd:C.air?[-0.1,-0.1,-0.1,-0.1]:C.rd,C.zb,C.b3?null:C.air?C:null,RP?C.cambers:t.out.map(o=>o.camber),C.b3||null,RP?(LUCE.gommaPiega||LUCE.gommaSalto?C.carichi:null):t.out);
  const VG=bassa()?telecameraGuida(dt,stato.view==='cofano'?puntoCofano(G.carM):null):null;      // telecamera di guida bassa (telecamera.js): dopo la posa, perché il cofano si misura sull'auto già montata
  { const R=0.32*(+$('wheelS').value||1), dr=RP?RP.dtSim:dt; G.carM.wheels.forEach((w,i)=>{ const gi=RP?C.gira[i]:t.out[i].gira; wheelRot[i]-=gi*dr/(w.r||R); w.spin.rotation.z=wheelRot[i]; giraRuota(w,gi/(w.r||R)*(RP&&dr>0&&dt>0?Math.min(1,dr/dt):1)); }); }      /* al rallentatore la ruota sullo schermo va piano: le razze tornano a vedersi */   // ogni ruota gira alla sua velocità: ferma se bloccata, più svelta se pattina
  G.carM.sotto.visible=LUCE.contatto>0&&!C.air&&!(C.b3&&(RP?C.su:tel.su??1)<0.9);      // in volo ci pensa l'ombra a macchia staccata dall'auto; col 3D inclinata oltre ~25° la macchia (attaccata alla scocca) andrebbe sotto l'asfalto e diventerebbe un pannello scuro
  { const f=(RP?C.brake:input.brake)>0; const m=G.carM.stop, puro=rifinita(); m.color.set(f?0xff2a1c:0x8f120d);
    /* sulle piste rifinite lo stop salta la curva dei toni, che lo terrebbe sotto la soglia del bagliore. Si decide quando si monta la scena, non a ogni frenata: cambiare programma in corsa farebbe uno scatto */
    if(m.toneMapped===puro){ m.toneMapped=!puro; m.needsUpdate=true; } }      // luci di stop
  // fantasma
  const gv=stato.mode==='pista' && showG.checked && stato.best && lap.active && !stato.gara && !RP;
  G.ghostM.g.visible=!!gv;
  if(gv){ const gt=(stato.simT-lap.t0)/0.05, i=Math.floor(gt), gh=stato.best.ghost;
    if(i+1<gh.length){ const f=gt-i,p0=gh[i],p1=gh[i+1]; poseCar(G.ghostM,p0[0]+(p1[0]-p0[0])*f,p0[1]+(p1[1]-p0[1])*f,p0[2]+(p1[2]-p0[2])*f,0,0,0,a,b,1,true); } else G.ghostM.g.visible=false; }
  // il plastico c'è solo in pista
  G.ground.visible=G.base.visible=G.decor.visible=stato.mode==='pista'; G.plaza.visible=stato.mode!=='pista';
  G.S.background.set(stato.mode==='pista'?0x58abe2:0x030303);
  // nastro della velocità
  const on=stato.mode==='pista' && showA.checked && linea.a>0 && !RP; G.ribbon.visible=on;
  if(on){ const sp=Math.hypot(car.vx,car.vy), LV=livelliLinea(sp,stato.trackIdx);
    G.ribbon.material.opacity=0.65*linea.a; G.ribbon.geometry.setDrawRange(0,6*Math.min(130,Math.ceil(linea.fine/2)));   // 6 vertici per ogni tratto di 2 m
    for(let k=0;k<131;k++){ const i=(stato.trackIdx+k*2)%N, n=TAN[i], w=0.55, c=coloreLinea(LV[k]);
      const L=RL[i], x1=L[0]-n[1]*w, y1=L[1]+n[0]*w, x2=L[0]+n[1]*w, y2=L[1]-n[0]*w;
      G.rp.set([x1,Hall(x1,y1)+0.1,-y1, x2,Hall(x2,y2)+0.1,-y2],k*6);
      G.rc.set([c[0],c[1],c[2],c[0],c[1],c[2]],k*6); }
    G.ribbon.geometry.attributes.position.needsUpdate=true; G.ribbon.geometry.attributes.color.needsUpdate=true; }
  /* cursore dei cordoli in rilievo: si rifanno quando è fermo da un quarto di secondo, non a ogni scatto */
  if(G.altoCordoli!==LUCE.cordoli){ const ora=performance.now(); if(G.altoV!==LUCE.cordoli){ G.altoV=LUCE.cordoli; G.altoT=ora; } else if(ora-G.altoT>250){ G.altoCordoli=LUCE.cordoli; G.decor.remove(G.bordi); let mt=null; G.bordi.traverse(o=>{ if(o.geometry){ o.geometry.dispose(); mt=o.material; } }); if(mt) mt.dispose(); G.bordi=stendiBordi(G.maglia,LUCE.cordoli); G.decor.add(G.bordi); } }
  if(G.cartelli){ const alti=!!stato.replay||VISTE_BASSE.includes(stato.view); G.cartelli[0].visible=alti; G.cartelli[1].visible=!alti; }
  // segni a terra: aggiungo solo i tratti nuovi
  const sparite=Math.max(0,stato.skVia-G.skVia); if(sparite) G.skDrawn=Math.max(0,G.skDrawn-sparite); G.skVia=stato.skVia;   // i più vecchi escono dall'elenco, qui restano finché c'è posto
  if(skids.length<G.skDrawn){ G.skDrawn=0; G.sgN=0; G.fini.clear(); }                                                    // elenco svuotato (riparti, cambio pista): via tutto
  if(G.conSolchi!==SOLCHI.modo>0){ G.conSolchi=SOLCHI.modo>0; G.skDrawn=0; G.sgN=0; G.fini.clear(); }      // acceso o spento: i nastri vecchi si rifanno
  if(skids.length>G.skDrawn) aggiungiSegni(G); else if(!G.sgN) G.segni.geometry.setDrawRange(0,0);
  { const ws=+($('wheelS')?$('wheelS').value:1.5)||1.5; if(SOLCHI.modo||G.solchi) solchi(G,skids,sparite,(x,y,h,i,Tc)=>inFuori(x,y,h,i,Tc?zRuota(ws,Tc)-Tc/2:0,[0,0]),SOLE,punteSolchi()); if(G.solchi) G.solchi.o.visible=!RP; }
  segniReplay(G,RP);
  // telecamera: stessa inclinazione di GeneRally (~55°), orientata sempre a nord
  const EL=55*Math.PI/180, vf=Math.tan(G.C.fov*Math.PI/360); let tx,ty,D,sx0,sy0;
  const plast=!RP && stato.view==='plastico' && stato.mode==='pista'; G.bosco.intero(plast); G.barriere.intero(plast);
  if(plast){
    // zona libera: a destra della telemetria se lo schermo è orizzontale, tra telemetria e tasti se è verticale
    const tl=stato.HUD[0]||{l:0,t:0,r:0,b:0}, land=stato.W>stato.H*1.05;
    const L0=land?tl.r+16:12, R0=stato.W-12, T0=land?12:stato.freeT+8, B0=(stato.freeB||stato.H)-12, aw=R0-L0, ah=B0-T0;
    sx0=(L0+R0)/2; sy0=(T0+B0)/2;
    D=Math.max(G.bh*0.6/vf*(stato.H/ah), G.bw*(G.bw>G.bh*1.5?0.63:0.55)/(vf*G.C.aspect)*(stato.W/aw));
    tx=G.cx; ty=G.cy-G.bh*0.04;
  } else { tx=cam.x; ty=cam.y; D=(stato.H>stato.W*1.2?100:85)/zoomV(); sx0=stato.VCX; sy0=stato.VCY; }
  // sposto il punto guardato perché il bersaglio finisca al centro della zona libera, non al centro dello schermo
  const ppm3=stato.H/(2*D*vf); G.ppm3=ppm3;
  /* pista intera e così piccola che la scheda video legge già le copie rimpicciolite del suolo, coi bordi dipinti: le forme di bordi.js si spezzerebbero, via. 1,3 = il lato vicino del plastico è più grande del centro */
  G.bordi.visible=!(plast&&ppm3*G.R.getPixelRatio()*1.3<G.ppmSuolo/2);  G.ppm3y=ppm3*Math.sin(EL);
  let lx=tx-(sx0-stato.W/2)/ppm3, ly=ty+(sy0-stato.H/2)/G.ppm3y;
  let hy=plast?0:Hm(lx,ly);
  if(G.paesaggio) G.paesaggio.vista(stato.mode==='pista',plast,!!(VG||RP&&RP.cam),RP?RP.t:stato.simT);
  G.basso=!!VG; rivali3D(G,dt,ex,VG?300:Math.hypot(D*vf*G.C.aspect,D*vf/Math.sin(EL))+Math.hypot(lx-tx,ly-ty)+8,plast);
  G.fov0??=G.C.fov;
  const VC=RP?RP.cam:VG;
  if(VC){ const k=VC;      /* telecamere del replay: dove sta, dove guarda, quanto zooma, dov'è «su» (sul tetto si inclina con l'auto). Fisica (x,y,z) = qui (x,z,−y) */
    G.C.position.set(k.p[0],k.p[2],-k.p[1]); G.C.up.set(k.up[0],k.up[2],-k.up[1]); G.C.lookAt(k.l[0],k.l[2],-k.l[1]);
    /* con 1500 m fissi, sulle piste grandi i monti dalla parte opposta comparivano di colpo avvicinandosi. Allungare non toglie precisione: quella la decide il piano vicino */
    const lon=Math.max(1500,G.paesaggio?G.paesaggio.lontano:0);
    if(G.C.fov!==k.fov||G.C.near!==0.25||G.C.far!==lon){ G.C.fov=k.fov; G.C.near=0.25; G.C.far=lon; G.C.updateProjectionMatrix(); }
    if(VG){ const c=Math.hypot(k.l[0]-k.p[0],k.l[1]-k.p[1])||1; lx=k.p[0]+(k.l[0]-k.p[0])/c*50; ly=k.p[1]+(k.l[1]-k.p[1])/c*50; }      /* da dietro si guarda avanti: le ombre servono lì, non alle spalle */
    else { lx=k.l[0]; ly=k.l[1]; } hy=Hm(lx,ly); }      // le ombre si fanno attorno all'auto
  else {
    if(G.C.fov!==G.fov0||G.C.up.y!==1){ G.C.fov=G.fov0; G.C.up.set(0,1,0); G.C.updateProjectionMatrix(); }      // finito il replay: torna l'obiettivo di sempre
    G.C.position.set(lx,hy+D*Math.sin(EL),-ly+D*Math.cos(EL)); G.C.lookAt(lx,hy,-ly);
    const nr=Math.max(1,D*0.25); if(Math.abs(G.C.near-nr)>0.5){ G.C.near=nr; G.C.far=D*4+600; G.C.updateProjectionMatrix(); } }   // precisione di profondità adatta alla distanza
  // segnaposto sopra l'auto nel plastico
  if(G.fumo){ const A=G.fumo.geometry.attributes, n=PUFF.length;
    for(let i=0;i<n;i++){ const p=PUFF[i], [r,a]=aspetto(p); A.position.setXYZ(i,p[0],p[2]+r*0.4,-p[1]); A.dati.setXYZ(i,2*r,a,p[10]); const k=p[11]; k?A.tinta.setXYZ(i,k[0],k[1],k[2]):A.tinta.setXYZ(i,1,1,1); }
    G.fumo.material.uniforms.scala.value=G.R.domElement.height/(2*vf);                  // da metri a pixel, alla distanza di ogni nuvoletta
    G.fumo.geometry.setDrawRange(0,n); if(n) A.position.needsUpdate=A.dati.needsUpdate=A.tinta.needsUpdate=true; }
  { const z=G.zolle, n=Math.min(MAXZOLLE,ZOLLE.length); z.visible=n>0; z.count=n;
    for(let i=0;i<n;i++){ const p=ZOLLE[i], s=p[8]*Math.min(1,p[6]*4); z.setMatrixAt(i,zM.compose(zP.set(p[0],p[2]+s*.5,-p[1]),zQ.setFromEuler(zE.set(p[9],p[9]*.7,0)),zS.set(s*1.3,s*.8,s))); z.setColorAt(i,zC.set(p[7])); }
    if(n) z.instanceMatrix.needsUpdate=z.instanceColor.needsUpdate=true; }
  /* grandezza delle scintille: 1 m va bene dalla telecamera di gioco, a 85 m (pochi punti sullo schermo). Le telecamere del replay stanno a 5-10 m
     e lì 80 scintille da 1 m, sommate, diventano un'unica palla gialla che copre l'auto: nel replay sono puntini da 25 cm (con la coda restano scie) */
  if(G.sparks) G.sparks.material.size=VC?0.25:1.0;
  if(G.sparks){ const arr=G.sparks.geometry.attributes.position.array, n=Math.min(160,SPARKS.length);
    const col=G.sparks.geometry.attributes.color.array;
    for(let i=0;i<n;i++){ const p=SPARKS[i], vita=Math.min(1,p[6]/0.25);
      for(let q=0;q<CODA;q++){ const h=(i*CODA+q)*3, t=q*0.022, k=vita*(1-q/CODA);       // q-esimo punto: dov'era la scintilla t secondi fa
        arr[h]=p[0]-p[3]*t; arr[h+1]=p[2]+0.05-p[5]*t*0.5; arr[h+2]=-(p[1]-p[4]*t);
        col[h]=1*k; col[h+1]=(0.42+0.35*k)*k; col[h+2]=0.1*k*k; } }                      // giovane: giallo chiaro; vecchia e coda: arancio che si spegne
    G.sparks.geometry.setDrawRange(0,n*CODA); G.sparks.geometry.attributes.position.needsUpdate=true; G.sparks.geometry.attributes.color.needsUpdate=true; }
  { const hA=C.air?C.z-Hm(C.x,C.y):0, B=G.blob, C1=G.carM.sotto.scale; B.visible=!!C.air&&LUCE.contatto>0&&hA>0.3;
    /* nei saltelli (sotto 30 cm) bastano le macchie delle ruote che sbiadiscono: una macchia piena sotto un'auto staccata la faceva sembrare ancora a terra (giudice, 19 dicembre 2026).
       Da 30 cm a 1 m la macchia d'insieme entra piano; più su si allarga e sbiadisce come prima. Misura fissa come la vecchia «sotto» (auto + 1,1 m, + 1,5 m) */
    if(B.visible){ const k=1+hA*0.3, entra=Math.min(1,(hA-0.3)/0.7); B.position.set(C.x,Hm(C.x,C.y)+0.1,-C.y); B.rotation.y=C.h; B.scale.set((C1.x-0.5)*k,1,(C1.z-0.1)*k); B.material.opacity=1.5*LUCE.contatto*entra/(1+hA*0.7); } }
  G.ombreR.aggiorna([G.carM,...G.rivali.map(r=>r.M)],+$('wheelS').value||2,LUCE.contatto);      // dopo la posa di tutte le auto
  G.ruote.aggiorna([G.carM,...G.rivali.map(r=>r.M)]);
  G.marker.visible=plast; if(plast){ G.marker.position.set(car.x,Hm(car.x,car.y)+7,-car.y); const ms=D*0.03; G.marker.scale.set(ms,ms,1); }
  /* il sole segue la zona inquadrata. La mappa delle ombre ha un numero fisso di punti: più stretta è la zona, più l'ombra è nitida.
     Prima copriva sempre 180 m e si confrontava con un margine (normalBias) di 75 cm: si mangiava l'ombra dell'auto, alta poco più di un metro */
  const lato=RP&&RP.cam?latoReplay():stato.ombre; if(G.sun.shadow.mapSize.x!==lato) mappaOmbre(lato);
  const hw=D*vf*G.C.aspect, hh=D*vf/Math.sin(EL), sr=VC?80:plast?Math.max(G.bw,G.bh)*0.65:Math.min(260,10*Math.ceil((Math.hypot(hw,hh)+8)/10)), sc=G.sun.shadow.camera, punto=2*sr/lato;
  /* col sole basso la lampada va allontanata: se no la zona inquadrata finirebbe anche dietro di lei, senza ombre */
  const solL=G.ora&&G.ora.el?sr*1.45+100:0;
  if(sc.right!==sr||G.sunO!==lato){ G.sunO=lato; sc.left=-sr; sc.right=sr; sc.top=sr; sc.bottom=-sr; sc.far=solL?2*solL+200:plast?1200:600; sc.updateProjectionMatrix();
    G.sun.shadow.normalBias=plast?sr/120:0.7*punto; G.sun.shadow.bias=-0.0008; }   // margine di poco più di un punto: evita le righe d'ombra sul terreno ("shadow acne")
  /* la zona si sposta a scatti di un punto della mappa, se no i bordi delle ombre friggono mentre la telecamera scorre.
     SX e SU sono i due assi della mappa, perpendicolari ai raggi del sole */
  const cs=G.sunT||(G.sunT=new T.Vector3()); cs.set(lx,hy,-ly); const u=cs.dot(SX), v=cs.dot(SU); cs.addScaledVector(SX,Math.round(u/punto)*punto-u).addScaledVector(SU,Math.round(v/punto)*punto-v);
  G.sun.target.position.copy(cs); G.sun.position.copy(cs).addScaledVector(SOLE,solL?solL/SOLE.length():1);
  /* STACCO DELL'OMBRA. La mappa delle ombre confronta due distanze dal sole e serve un margine, se no il suolo fa ombra a sé stesso (righe scure).
     Il margine è una parte della profondità della lampada: 0,0008 su 600 m erano quasi 50 cm, più della luce sotto la scocca. Col cursore a 1 sono 6 cm. Il plastico resta com'era */
  { const prof=sc.far-sc.near, q=plast?0:LUCE.ombraTerra; G.sun.shadow.bias=q?-(.0008*prof*(1-q)+.06*q)/prof:-0.0008;
    /* FACCE CHE FANNO OMBRA: di norma nella mappa si disegna solo la faccia lontana dal sole, cioè il sotto della gomma e della scocca. Ma il sotto è vicino a terra: sta dentro il margine, e lì l'ombra mancava
       (la striscetta chiara sotto le gomme e il vuoto accanto alla ruota visti da Lorenzo, 27 dicembre 2026). Con tutte e due le facce la distanza è un'auto intera e il margine non se la mangia più; e i dischi
       dei cerchi, che hanno una faccia sola, fermano il sole da qualunque parte arrivi. Righe scure sull'auto non ne nascono: le auto non ricevono ombre. Cursore a 0 = com'era */
    const facce=q?T.DoubleSide:null; G.ruote.mats[0].shadowSide=G.ruote.mats[3].shadowSide=facce; for(const m of G.carM.mats) m.shadowSide=facce; for(const r of G.rivali) for(const m of r.M.mats) m.shadowSide=facce; }
  if(!G.calda) scalda(G);
  G.disegna();
}
/* quanto bagliore adesso: solo sulle piste rifinite, a qualità alta e con la telecamera bassa. Dall'alto non c'è niente che splenda */
const alone=()=>LUCE.bagliore>0&&rifinita()&&stato.dprMax>=2&&stato.mode==='pista'&&(bassa()||stato.replay&&stato.replay.cam)?LUCE.bagliore:0;
G3.disegna=()=>disegnaConAlone(G3.R,G3.S,G3.C,alone());
/* RISCALDAMENTO. La scheda video prepara i colori di un oggetto solo quando lo disegna la prima volta, e intanto il gioco sta fermo. Nella guida di Lorenzo
   del 23 dicembre 2026: 550 ms alla prima linea ideale, 401 ms al primo fantasma. Qui, alla prima immagine di ogni scena, si disegna una volta tutto quello che
   di solito è nascosto; subito dopo si disegna l'immagine vera sopra, quindi non si vede. Il tempo si paga da fermi, mentre la pista compare */
function scalda(G){
  G.calda=true; const prima=[], pezzi=[G.ghostM.g,G.ribbon,G.fumo,G.zolle,G.sparks,G.segni,G.blob,G.marker];
  for(const p of pezzi) p.traverse(o=>{ const g=o.geometry; prima.push([o,o.visible,o.frustumCulled,g&&g.drawRange.start,g&&g.drawRange.count]); o.visible=true; o.frustumCulled=false; if(g&&!(g.drawRange.count>0)) g.setDrawRange(0,6); });
  const auto=[G.carM,...G.rivali.map(r=>r.M)]; G.ruote.preparaVeli(auto,true);
  try{ G.disegna(); }
  finally{ G.ruote.preparaVeli(auto); for(const [o,v,f,a,n] of prima){ o.visible=v; o.frustumCulled=f; if(o.geometry) o.geometry.setDrawRange(a,n); } }
}
/* cambia la nitidezza delle ombre: la mappa vecchia va restituita, Three.js ne crea una della misura nuova */
function mappaOmbre(l){ const o=G3.sun.shadow; o.mapSize.set(l,l); if(o.map){ o.map.dispose(); o.map=null; } }
export function ombreQualita(){ if(!G3.ok||stato.replay) return; if(G3.sun.shadow.mapSize.x!==stato.ombre) mappaOmbre(stato.ombre); }
/* OMBRA DEL REPLAY. In gioco la zona d'ombra del replay (160 m di lato) sta su 2048 punti: 8 cm a punto, e nelle inquadrature vicine
   il bordo dell'ombra di una ruota sul cordolo diventa una scaletta. Nel replay la fisica è ferma: col cursore a 1 il lato della mappa raddoppia (4 cm a punto).
   Misurato sul Mac (1440×900, densità 2): +0,6 ms; memoria stimata +96 MB (colore e profondità, 8 byte a punto). Provati e scartati:
   ×4 (2 cm, +3,4 ms, +480 MB stimati: troppo per 8 GB) e la zona stretta a 80 m (stesso 2 cm a ×2, ma spegneva le ombre degli alberi in fondo).
   Sul telefono non si va oltre TETTO_TEL: memoria poca e nessuna prova vera. All'uscita dal replay draw3D rimette la mappa di sempre */
const TETTO_TEL=2048;
function latoReplay(){ const tetto=document.documentElement.classList.contains('touch')?TETTO_TEL:G3.R.capabilities.maxTextureSize;
  return Math.max(stato.ombre,Math.min(tetto,stato.ombre*(LUCE.ombraReplay>=0.5?2:1))); }
function size3D(){ if(!G3.ok) return; G3.R.setPixelRatio(Math.min(stato.dprMax,window.devicePixelRatio||1)); G3.R.setSize(stato.W,stato.H,false); G3.C.aspect=stato.W/stato.H; G3.C.updateProjectionMatrix(); }
ganci.ridimensiona=size3D;
