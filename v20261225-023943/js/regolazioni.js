import { stato, $ } from './stato.js';
import { VISTA_SERIE } from './assetti_serie.js';
import { P, SL, separa, CHIAVI_GIOCO, BASE_GIOCO, metteGioco } from './parametri.js';
import { GARA } from './gara.js';
import { RIAVV } from './riavvolgi.js';
import { URTO } from './urti.js';
import { AE, AU, VIB } from './audio.js';
import { TELE } from './telecamera.js';
import { TASTI, LEVETTA } from './tasti.js';
import { LUCE } from './vista3d.js';
import { FUMO, SEGNI } from './vista2d.js';

/* =====================================================================
   REGOLAZIONI DI SERIE: tutto il pannello che non è né assetto dell'auto, né stile di guida, né l'auto stessa.
   Chiesto da Lorenzo il 22 dicembre 2026: «bisogna poter salvare come di serie le regolazioni che metto io dappertutto».
   Ogni voce ha un nome corto (k), il suo elemento nel pannello (id), come si legge (get) e come si scrive prima che il pannello sia acceso (set).
   Sono tutti numeri: le caselle valgono 0 o 1, «ruote vere» 1 e «regola vecchia» 0. Così avvia.py accetta solo numeri e nel file non entra mai codice.
   Restano fuori: pista, tipo di vista, riquadri aperti e carattere dei piloti (non sono regolazioni) e FUMO.max, che lo decide la qualità grafica.
   ===================================================================== */
const VOCI=[], maiu=k=>k[0].toUpperCase()+k.slice(1);
const oggetto=(o,chiavi,nome,id)=>{ for(const k of chiavi) VOCI.push({k:nome(k),id:id(k),orig:+o[k],get:()=>+o[k],set:typeof o[k]==='boolean'?v=>{o[k]=!!v;}:v=>{o[k]=v;}}); };
/* defaultValue: il valore scritto in index.html. Quello di adesso potrebbe averlo già cambiato il browser, che ricorda i moduli quando ricarichi */
const casella=id=>VOCI.push({k:id,id,spunta:true,orig:+$(id).defaultChecked,get:()=>+$(id).checked,set:v=>{$(id).checked=!!v;}});
const cursore=(id,dopo)=>VOCI.push({k:id,id,orig:+$(id).defaultValue,get:()=>+$(id).value,set:v=>{$(id).value=v; if(dopo) dopo(v);}});
VOCI.push({k:'ruoteVere',id:'ruoteS',nome:'Ruote',scritto:v=>v?'vere':'regola vecchia',orig:+(stato.ruote==='vere'),get:()=>+(stato.ruote==='vere'),set:v=>{stato.ruote=v?'vere':'vecchia';}});
for(const id of ['suspX','wheelS','zoomS','warnS','lineaS','comodaS']) cursore(id);
for(const id of ['showF','showV','showG','showA','showL','showM','vib']) casella(id);
oggetto(FUMO,['q','vita','soglia'],k=>'fumo'+maiu(k),k=>'fumo_'+k);
oggetto(SEGNI,Object.keys(SEGNI),k=>'segni'+maiu(k),k=>'segni_'+k);
oggetto(LUCE,Object.keys(LUCE),k=>'luce'+maiu(k),k=>'luce_'+k);
oggetto(TASTI,Object.keys(TASTI),k=>'tasti'+maiu(k),k=>'tasti_'+k);
oggetto(LEVETTA,Object.keys(LEVETTA),k=>'levetta'+maiu(k),k=>'levetta_'+k);
oggetto(TELE,Object.keys(TELE),k=>'tele'+maiu(k),k=>'tele_'+k);
oggetto(AU,['vol','vento','rivali','doppler'],k=>'audio'+maiu(k),k=>k==='vol'?'audVol':k+'S');
{ const v=VOCI.find(v=>v.k==='audioVol'), s=v.set; v.set=x=>{ s(x); $('audVol').value=x; }; }
oggetto(AE,['scoppiV','scoppiQ','limHz','crepeV','gommeV','stridioDa','stridioGrad'],k=>'suono'+maiu(k),k=>'sc_'+k);
oggetto(VIB,Object.keys(VIB),k=>'vibra'+maiu(k),k=>k==='forza'?'vibF':'vib_'+k);
oggetto(RIAVV,['secondi','suono'],k=>'riavv'+maiu(k),k=>k==='secondi'?'riavS':'riavA');
oggetto(URTO,['rimbalzo','attrito'],k=>'urto'+maiu(k),k=>'g_'+k);
oggetto(GARA,Object.keys(GARA).filter(k=>typeof GARA[k]!=='string'),k=>'gara'+maiu(k),k=>'g_'+k);
for(const k of CHIAVI_GIOCO) VOCI.push({k,id:'s_'+k,diP:true,orig:BASE_GIOCO[k],get:()=>P[k],set:v=>{P[k]=v;}});

export const CHIAVI_VISTA=VOCI.map(v=>v.k), VISTA_ORIGINALE=Object.fromEntries(VOCI.map(v=>[v.k,v.orig]));
const voce=Object.fromEntries(VOCI.map(v=>[v.k,v]));
export const vistaOra=()=>Object.fromEntries(VOCI.map(v=>[v.k,Math.round(v.get()*1e4)/1e4]));
let serie={...VISTA_ORIGINALE};
const pulita=v0=>{ const valori=v0&&separa({...v0}); return {...VISTA_ORIGINALE,...Object.fromEntries(CHIAVI_VISTA.filter(k=>valori&&Number.isFinite(valori[k])).map(k=>[k,valori[k]]))}; };
/* quali sono i valori di serie; i cursori non si muovono */
export function metteVista(valori){ serie=pulita(valori); metteGioco(serie); }
export const vistaDiSerie=()=>({...serie});

/* All'avvio, prima di rileggere le ultime regolazioni del browser */
metteVista(VISTA_SERIE&&VISTA_SERIE.valori); for(const v of VOCI) if(serie[v.k]!==v.orig) v.set(serie[v.k]);
/* Poi il browser rimette le tue. Quelle che non avevi toccato (uguali ai valori di serie di allora) seguono i valori di serie nuovi: se no chi ha già
   aperto il gioco una volta resterebbe per sempre con quelli vecchi. «Allora» = la copia salvata insieme; se manca, i valori scritti nel codice. */
export function seguiSerie(allora){ allora=allora&&separa({...allora}); for(const v of VOCI){ const a=allora&&Number.isFinite(allora[v.k])?allora[v.k]:v.orig; if(a!==serie[v.k]&&Math.abs(v.get()-a)<1e-6) v.set(serie[v.k]); } }

/* A gioco acceso si passa dal pannello, come se muovessi tu il cursore: ogni comando fa già da sé quello che serve (ridisegnare, volume, scritte) */
export function caricaVista(valori){ const tutti=pulita(valori);
  for(const v of VOCI){ const x=tutti[v.k], e=$(v.id); if(Math.abs(v.get()-x)<1e-6) continue;
    if(v.diP) P[v.k]=x; else if(v.k==='ruoteVere') e.querySelector(`[data-r="${x?'vere':'vecchia'}"]`).click();
    else if(e.type==='checkbox') e.click(); else { e.value=x; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true})); } } }

/* in quale sezione del pannello sta (l'ABS si sceglie con pulsanti, non con un cursore) */
export const elementoVista=k=>k==='abs'?$('absS'):$(voce[k].id);
/* nome e valore a parole, presi dal pannello stesso: se cambia l'etichetta del cursore cambia anche qui */
export const nomeVista=k=>{ const v=voce[k]; if(k==='abs') return 'ABS'; if(v.nome) return v.nome; const q=v.diP&&SL.find(q=>q[0]===k); if(q) return q[1].replace(/\.$/,'');
  const e=$(v.id), l=e&&(e.closest('.row,label')||e), t=l&&(l.matches('label')?l:l.querySelector('label')); return t?t.textContent.trim():k; };
export const valVista=(k,x)=>{ const v=voce[k]; if(k==='abs') return ['spento','classico','priorità alla curva'][x]??String(x); if(v.scritto) return v.scritto(x); const q=v.diP&&SL.find(q=>q[0]===k); if(q) return q[5](x);
  const e=$(v.id); if(e&&e.type==='checkbox') return x?'sì':'no';
  const o=e&&e.closest('.row')&&e.closest('.row').querySelector('output'), t=o?o.textContent:''; return t.includes('%')?Math.round(x*100)+' %':String(x).replace('.',',')+(/(kW| s)$/.exec(t)||[''])[0].replace(/^ ?/,' ').trimEnd(); };
