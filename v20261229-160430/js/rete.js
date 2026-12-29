import { stato } from './stato.js';
import { volumeGenerale, fermaVibrazione } from './audio.js';

/* =====================================================================
   RETE DI SICUREZZA (22 dicembre 2026)
   Il gioco è un cartone animato: ogni disegno, finito, chiede il successivo. Prima, se uno inciampava, nessuno chiedeva più niente e lo schermo restava
   congelato senza una parola. Ora main.js prende l'errore, lo consegna qui e il cartone continua. Tre regole:
   1. UN INCIAMPO NON SI NASCONDE: si scrive (elenco qui sotto, conservato nel browser), si mostra con un avviso e si rilancia come errore di pagina,
      così la console e i test lo vedono come prima.
   2. SE SI RIPETE CI SI FERMA: rialzarsi all'infinito vorrebbe dire uno schermo rotto che scalda il telefono. Allora il gioco si ferma, lo dice e offre «Riprova» e «Ricarica».
   3. LA SCHEDA VIDEO CHE SE NE VA (capita sui telefoni, cambiando app o con poca memoria) non è un errore: si ferma il tempo finché torna, poi vista3d.js rifà la scena.
   ===================================================================== */
export const RETE={diFila:10, tanti:30, finestra:10000, tenuti:20, attesaScheda:5000};      // quanti inciampi di fila, o quanti in 10 s (millisecondi), prima di fermarsi; quanti se ne conservano; dopo quanto si propone di ricaricare
const CASSETTO='banco_inciampi';
export const inciampi=(()=>{ try{ const l=JSON.parse(localStorage.getItem(CASSETTO)); return Array.isArray(l)?l:[]; }catch(e){ return []; } })();
let diFila=0, quando=[], orologio=0, riparti=()=>{};

/* il riquadro nasce al primo bisogno: se va tutto bene non esiste */
let el=null;
function avviso(titolo,testo,{bottoni=[],dettagli='',per=0}={}){
  if(!el){ el=document.createElement('div'); el.id='reteV'; el.setAttribute('role','alert'); (document.getElementById('stage')||document.body).appendChild(el); }
  clearTimeout(orologio); el.replaceChildren(); el.hidden=false;
  const b=document.createElement('b'), p=document.createElement('p'); b.textContent=titolo; p.textContent=testo; el.append(b,p);
  if(dettagli){ const s=document.createElement('small'); s.textContent=dettagli; el.append(s); }      // textContent: il testo di un errore non diventa mai pagina
  if(bottoni.length){ const f=document.createElement('div'); for(const [nome,fn] of bottoni){ const q=document.createElement('button'); q.type='button'; q.textContent=nome; q.onclick=fn; f.append(q); } el.append(f); }
  if(per) orologio=setTimeout(via,per);
}
const via=()=>{ clearTimeout(orologio); if(el) el.hidden=true; };
const ricarica=()=>location.reload();
function ferma(perche){ stato.intoppo=perche; volumeGenerale(); fermaVibrazione(stato.padRef&&stato.padRef.vibrationActuator||undefined); }      // senza, il motore resterebbe a ronzare sull'ultima nota
function riprendi(){ stato.intoppo=null; volumeGenerale(); via(); }

/* un fotogramma riuscito: gli inciampi di fila ripartono da zero */
export const liscio=()=>{ diFila=0; };
/* un inciampo. Risponde true se bisogna fermarsi; "daCapo" è ciò che fa il pulsante «Riprova» */
export function inciampo(e,daCapo){
  riparti=daCapo||riparti; const ora=Date.now(), testo=String(e&&e.message||e).slice(0,300); diFila++;
  quando=quando.filter(t=>ora-t<RETE.finestra); quando.push(ora);
  const gia=inciampi.find(x=>x.testo===testo&&ora-x.ultimo<RETE.finestra);
  if(gia){ gia.volte++; gia.ultimo=ora; }
  else{ inciampi.push({testo,volte:1,primo:ora,ultimo:ora,dove:String(e&&e.stack||'').slice(0,800),pista:stato.pista,vista:stato.view,gara:stato.gara,t:+stato.simT.toFixed(2)}); if(inciampi.length>RETE.tenuti) inciampi.shift();
    setTimeout(()=>{ throw e; },0); }      // lo stesso errore di fila si rilancia una volta sola: la console non diventa un muro
  const basta=diFila>=RETE.diFila||quando.length>=RETE.tanti;
  if(!gia||basta) try{ localStorage.setItem(CASSETTO,JSON.stringify(inciampi)); }catch(_){}
  if(basta){ ferma('errore'); avviso('Il gioco si è fermato','Lo stesso problema continua a tornare. Puoi riprovare o ricaricare la pagina.',{dettagli:testo,bottoni:[['Riprova',()=>{ diFila=0; quando=[]; riprendi(); riparti(); }],['Ricarica',ricarica]]}); }
  else if(!gia) avviso('C\'è stato un inciampo','Il gioco è ripartito da solo.',{dettagli:testo,per:6000});
  return basta;
}

/* la scheda video è andata via / è tornata. Nella vista 2D non serve: lì non si ferma niente */
export function schedaVia(){ if(stato.view==='2d'||stato.intoppo) return; ferma('scheda'); avviso('Un attimo…','La scheda grafica si è interrotta. Il gioco è fermo e riparte quando torna.');
  orologio=setTimeout(()=>avviso('La scheda grafica non torna','Aspetta ancora, oppure ricarica la pagina.',{bottoni:[['Ricarica',ricarica]]}),RETE.attesaScheda); }
export function schedaTornata(){ if(stato.intoppo==='scheda') riprendi(); }
