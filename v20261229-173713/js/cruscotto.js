import { stato } from './stato.js';

/* =====================================================================
   CRUSCOTTO: come sono scritte e disegnate le informazioni in pista (Lorenzo, 27 dicembre 2026: «A, B e C selezionabili, con B di default»).
   Cambia solo l'aspetto: gli stessi numeri, negli stessi riquadri. Qui stanno l'elenco e la scelta; colori e misure sono in css/hud.css, i caratteri in css/hud/ (li disegna genera_font.py).
   La scelta è scritta sulla pagina (data-hud): i CSS si regolano da soli. Ciò che è dipinto su una tela (grafico del replay) usa «carattere». I nomi sopra le auto hanno la loro scelta: targhette.js.
   ===================================================================== */
export const CRUSCOTTI={lancetta:'Lancetta',segmenti:'Segmenti',bacheca:'Bacheca'};
/* peso e famiglia per la tela */
const TELA={lancetta:'700 1px Lancetta',segmenti:'400 1px Targhetta',bacheca:'400 1px BachecaCifre'};
export const carattere=px=>TELA[stato.cruscotto].replace('1px',px+'px');      // da dare a x.font
/* sulla tela un carattere non ancora arrivato viene sostituito in silenzio con uno qualsiasi: chi dipinge aspetta «pronti». Se un file manca si va avanti lo stesso */
const FAMIGLIE=['700 20px Lancetta','400 20px Lancetta','20px Segmenti','20px Targhetta','20px BachecaCifre'];
export const caratteri={si:false}; export const pronti=Promise.race([Promise.all(FAMIGLIE.map(f=>document.fonts.load(f,'0aA').catch(()=>{}))),new Promise(ok=>setTimeout(ok,4000))]).then(()=>{ caratteri.si=true; });
export const conVirgola=s=>s.replace(/(\d)\.(\d)/g,'$1,$2');            // in pista i decimali si scrivono all'italiana, come nei menu e sullo scontrino
export function scegliCruscotto(k){ if(!Object.hasOwn(CRUSCOTTI,k)) k='segmenti'; stato.cruscotto=k; document.documentElement.dataset.hud=k;
  document.querySelectorAll('#hudS button').forEach(b=>b.classList.toggle('on',b.dataset.h===k)); }
