import { stato, $ } from './stato.js';
import { P, DEF, DISEGNO, MOT_KEYS, RES_KEYS, CARS, FAB_KEYS, TURBO_KEYS, VOCE_KEYS, SCOPPI_KEYS, fabbrica, separa, larghe, conLarghe, CHIAVI_GUIDA, guidaAttiva, guidaVal, GOMME, gommaSerie, SUONO_GOMME, SUONO_KEYS } from './parametri.js';
import { PISTE } from './piste.js';
import { GARA } from './gara.js';
import { RIAVV } from './riavvolgi.js';
import { URTO } from './urti.js';
import { PILOTI, TRATTI } from './piloti.js';
import { SERIE } from './campioni.js';
import { AE, AU, VIB } from './audio.js';
import { TELE } from './telecamera.js';
import { TASTI, LEVETTA } from './tasti.js';
import { POSTI, leggiPosti } from './riquadri.js';
import { LUCE } from './vista3d.js';
import { sceltaLetta } from './cerchi.js';
import { vistaDiSerie, seguiSerie } from './regolazioni.js';
import { FUMO, SEGNI, showF, showV, showG, showA, showL } from './vista2d.js';

/* =====================================================================
   ASSETTI SALVATI (nel browser, con localStorage) e ultime regolazioni
   Un assetto = tutti i valori di P (fisica, gomme, aiuti, stile). Le ultime regolazioni includono anche vista e audio.
   ===================================================================== */
const KS='banco.assetti.v1', KL='banco.ultimo.v1';
export const setupNames={};                                     // numero assetto → nome, per la lista dei tempi
export const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const pickP=o=>{const r={}; o=o&&separa({...o}); for(const k in DEF) if(o&&k in o&&typeof o[k]===typeof DEF[k]) r[k]=o[k];
  /* assetti salvati prima dei tamponi regolabili: il tampone cominciava al 72% dell'altezza da terra. Ricostruisco quei valori, così l'auto si comporta quasi come allora */
  if(typeof r.clrF==='number'&&!('travF' in r)){ r.travF=r.clrF; r.travR=r.clrR; r.bsLF=0.28*r.clrF; r.bsLR=0.28*r.clrR; r.bsKF=3*(r.springF||DEF.springF); r.bsKR=3*(r.springR||DEF.springR); }
  /* salvati prima di freni e integrale regolabili: i valori che allora erano fissi */
  if('bias' in r&&!('brkP' in r)){ r.brkP=1.2; for(const k of ['lockG','lockT','absL','absHz','handG','spinG']) r[k]=DEF[k]; } if('drive' in r&&!('awdF' in r)) r.awdF=0.4;
  /* salvati quando c'era solo la potenza: metto il motore di serie con la coppia che dà quei kW (110 kW = 181 N·m) e il cambio di serie */
  if(o&&typeof o.power==='number'&&!('cMax' in r)){ for(const k of MOT_KEYS) r[k]=DEF[k]; r.cMax=Math.round(DEF.cMax*o.power/110); }
  if('mass' in r&&!('izz' in r)) r.izz=1;       // salvati prima della resistenza a ruotare
  if('cMax' in r&&!('cDis' in r)) r.cDis=0;       // salvati prima della curva disegnata: valgono i cursori, come allora
  if('cMax' in r) for(const k of ['jMot','jRuo','diffL','diffRil']) if(!(k in r)) r[k]=DEF[k];       // salvati prima che le ruote avessero una velocità propria
  if('cMax' in r) for(const k of ['cil','corsa']) if(!(k in r)) r[k]=(CARS[r.car]&&CARS[r.car].set||{})[k]??DEF[k];       // salvati prima delle formule del freno motore
  if('mass' in r) for(const k of RES_KEYS) if(!(k in r)) r[k]=DEF[k];       // salvati quando aria e rotolamento erano uguali per tutte le auto
  if(o&&'tcTipo' in o) for(const k of ['tcSlip','tcMin','tcCurva']) if(k in r) r[k]=DEF[k];       // salvati quando i controlli trazione erano due (fino al 27 dicembre 2026): il cursore contava in un altro modo. Il livello scelto resta
  if('tc' in r&&!('tcCurva' in r)) r.tcCurva=DEF.tcCurva;       // salvati prima della priorità alla curva: la prendono accesa, il cursore si vede negli aiuti alla guida
  if('springF' in r){ const f=CARS[r.car]&&CARS[r.car].fabbrica||{}; for(const k of [...TURBO_KEYS,...SCOPPI_KEYS]) if(!(k in r)) r[k]=f[k]??DEF[k]; }       // salvati prima del turbo: ogni auto prende il suo
  if('springF' in r) for(const k of ['convF','convR','ack','camF','camR','recF','recR','camS','alaF','alaR']) if(!(k in r)) r[k]=DEF[k];       // assetti salvati prima di camber, convergenza, Ackermann e ali
  if('springF' in r){ if(!GOMME[r.gomma]) r.gomma=gommaSerie(r.car); if(!('tWet' in r)) r.tWet=GOMME[r.gomma].tWet; if(!('tRot' in r)) r.tRot=GOMME[r.gomma].tRot; for(const k of SUONO_KEYS) if(!(k in r)) r[k]=SUONO_GOMME[r.gomma][k]; }       // salvati prima dei tipi di gomma: quella di serie dell'auto, coi loro numeri
  if(r.car==='dieta') Object.assign(r,{car:'delizia_integrale',wb:2.48,tr:1.50});       // la Dieta Integrale non c'è più (23 dicembre 2026): si riparte sulla Delizia, che ha la sua meccanica
  /* salvati col motore piano (tolto il 24 dicembre 2026): lo stile di guida era tarato per quello, quindi si prende quello di serie. Auto e assetto restano i tuoi.
     fis3d (0 = piano, 1 = 3D) non esiste più: si legge solo nei salvataggi vecchi. Da solo non basta, perché fino al 26 dicembre 2026 lo zero finiva anche in quelli nuovi e lo stile si perdeva a ogni ricarica.
     Il segno che li distingue è il tipo di gomma: è nato poche ore dopo l'addio al motore piano, quindi chi ce l'ha è stato salvato col 3D */
  if(o&&o.fis3d===0&&!('gomma' in o)) for(const k of CHIAVI_GUIDA) if(k in r) r[k]=k==='muR'?conLarghe(DEF.muR,r.car):DEF[k];
  return r;};   // solo chiavi note, tipi giusti
/* ---- LE MIE AUTO: come gli assetti, ma solo le chiavi dell'auto, in un elenco a parte ---- */
const KC='banco.auto.v1';
export function readCars(){ try{ const v=JSON.parse(localStorage.getItem(KC)||'[]'); return Array.isArray(v)?v.filter(x=>x&&typeof x.name==='string'&&x.C):[]; }catch(_){ return []; } }
export function writeCars(list){ try{ localStorage.setItem(KC,JSON.stringify(list)); return true; }catch(_){ return false; } }
/* I MIEI MOTORI: solo il motore (curva, regime, inerzia, freno motore, turbo), senza cambio né massa, così si monta su qualsiasi auto */
const KM='banco.motori.v1';
export const MOTORE_SOLO=[...DISEGNO,'cMax','cGiri','cBassi','cAlti','rpmMax','fMot','cil','corsa','jMot',...TURBO_KEYS,...SCOPPI_KEYS];
export function readMotori(){ try{ const v=JSON.parse(localStorage.getItem(KM)||'[]'); return Array.isArray(v)?v.filter(x=>x&&typeof x.name==='string'&&x.M):[]; }catch(_){ return []; } }
export function writeMotori(list){ try{ localStorage.setItem(KM,JSON.stringify(list)); return true; }catch(_){ return false; } }
export function readMine(){ try{ const v=JSON.parse(localStorage.getItem(KS)||'[]'); return Array.isArray(v)?v.filter(x=>x&&typeof x.name==='string'&&x.P):[]; }catch(_){ return []; } }
export function writeMine(list){ try{ localStorage.setItem(KS,JSON.stringify(list)); return true; }catch(_){ return false; } }

/* CAMBIARE AUTO. q = valori nuovi dell'auto (carPreset, o un'auto salvata). Classica, Corta e Lunga non hanno un assetto loro: passando dall'una all'altra
   l'assetto resta quello che hai, come sempre. Le auto speciali invece hanno il loro. Quindi quando si passa da una parte all'altra l'assetto che lasci va in un
   cassetto (stato.assetti) e si tira fuori quello di chi arriva: o come l'avevi lasciato, o di fabbrica. Così le molle della Due Cavilli non finiscono sulla Lunga,
   e un assetto fatto a mano non si perde. rimetti = hai premuto il modello che stai già guidando: torna l'assetto di fabbrica */
const GOMMA=['muR','tSlide','tDrop'], TUTTE=['muF',...FAB_KEYS,...GOMMA];
const cassetto=k=>CARS[k]&&CARS[k].fabbrica?k:'tuo';
export function cambiaAuto(q,rimetti=false){ if(rimetti||q.car&&q.car!==P.car) stato.cerchio=null;      // auto nuova, cerchio suo
  const guida=guidaAttiva(), da=cassetto(P.car), a=cassetto(q.car||P.car);
  if(da!==a){ const A=stato.assetti, s=A[a]||fabbrica(a,P.muF)||DEF, nudo=P.muR/larghe(P.car); A[da]={...Object.fromEntries(TUTTE.map(k=>[k,P[k]])),gomma:P.gomma}; P.gomma=GOMME[s.gomma]?s.gomma:gommaSerie(a);
    for(const k of FAB_KEYS) P[k]=s[k]??DEF[k];      /* un cassetto salvato prima che esistesse una chiave (la corsa in estensione): vale quella di partenza */
    /* come molla la gomma e il grip dietro dipendono anche dallo stile di guida, che vale per tutte le auto: se intanto l'hai cambiato (muF diverso) comanda quello nuovo */
    if('muF' in s&&Math.abs(s.muF-P.muF)<1e-6) for(const k of GOMMA) P[k]=s[k]; else P.muR=Math.round(nudo*larghe(a)*1e4)/1e4; }
  else if(rimetti) Object.assign(P,fabbrica(a,P.muF)||{});
  Object.assign(P,q); if(guida) Object.assign(P,guidaVal(guida)); }      // il modello di guida scelto in alto vale per tutte le auto
export const diFabbrica=()=>{ const f=fabbrica(P.car,P.muF); return f&&FAB_KEYS.every(k=>Math.abs(P[k]-f[k])<1e-6); };

// ultime regolazioni: salvate a ogni modifica (al massimo una volta al secondo) e ricaricate all'apertura
let lastT=0, lastTimer=0;
const SOFFIO=4, SOFFIO_AUTO=['delizia_integrale','mazzancolla_rotante'];
function snapshot(){ return {P:{...P},assettiAuto:stato.assetti,cerchio:stato.cerchio,vistaSerie:vistaDiSerie(),bagnato:2,botti:3,soffio:SOFFIO,ui:{pista:stato.pista,ora:stato.ora,view:stato.view,zoom:$('zoomS').value,warn:$('warnS').value,susp:$('suspX').value,wheels:$('wheelS').value,ruote:stato.ruote,forme:stato.forme,
  hint2:$('showH').checked,showF:showF.checked,showV:showV.checked,showG:showG.checked,showA:showA.checked,showL:showL.checked,showM:$('showM').checked,giriOff:$('giri').classList.contains('off'),lineaT:$('lineaS').value,comoda:$('comodaS').value,vol:AU.vol,vento:AU.vento,rivali:AU.rivali,doppler:AU.doppler,vib:$('vib').checked,vibF:VIB.forza,vibra:{...VIB},gara:{...GARA},urto:{...URTO},piloti:Object.fromEntries(PILOTI.map(p=>[p.nome,Object.fromEntries(Object.keys(TRATTI).map(k=>[k,p[k]]))])),fumo:{...FUMO},tele:{...TELE},tasti:{...TASTI},levetta:{...LEVETTA},posti:POSTI,riavv:{...RIAVV},segni:{...SEGNI},luce:{...LUCE},qual:stato.qualita,cruscotto:stato.cruscotto,targhette:stato.targhette,sez:stato.sez,engine:AE.engine,motSerie:3,serie:AU.scelta,scoppi:{scoppiV:AE.scoppiV,scoppiQ:AE.scoppiQ,limHz:AE.limHz,crepeV:AE.crepeV,stridioDa:AE.stridioDa,stridioGrad:AE.stridioGrad},cyl:AE.cyl,pipe:AE.pipe,mine:stato.mineOn,carOn:stato.carOn,telMini:$('tel').classList.contains('mini'),map:stato.mapSize,hint:$('showH').checked,telOff:$('tel').classList.contains('off'),solo:document.body.classList.contains('solo')}}; }
export function saveLast(){ clearTimeout(lastTimer); lastTimer=setTimeout(()=>{ try{ localStorage.setItem(KL,JSON.stringify(snapshot())); }catch(_){} },700); }
export function loadLast(){
  let v; try{ v=JSON.parse(localStorage.getItem(KL)||'null'); }catch(_){ v=null; } if(!v) return false;
  /* salvate la mattina del 24 dicembre 2026, quando il bagnato delle gomme era sbagliato (le slick di serie non temevano la pioggia): il valore si butta e torna quello del tipo montato. Una volta sola: da qui in poi c'è il segno «bagnato: 2» e un cursore mosso a mano resta */
  if(v.bagnato!==2) for(const o of [v.P,...Object.values(v.assettiAuto||{})]) if(o) delete o.tWet;
  /* lo stesso per la voce del turbo e gli scoppi: salvate prima dei valori scelti da Lorenzo il 24 dicembre 2026, ogni auto riprende quelli nuovi. La parte fisica del turbo (pressione, ritardo) non si tocca */
  if(v.botti!==3) for(const [k,o] of [[v.P&&v.P.car,v.P],...Object.entries(v.assettiAuto||{})]) if(o){ const f=CARS[k]&&CARS[k].fabbrica||{}; for(const q of [...VOCE_KEYS,...(v.botti&&!f.turbo?[]:SCOPPI_KEYS)]) o[q]=f[q]??DEF[q]; }      // botti 1 e 2 = le prime due scelte dello stesso giorno: cambiano solo le turbo
  /* TURBO CAMBIATO DI SERIE: il cassetto di ogni auto si porta dietro anche il turbo, quindi chi le aveva già guidate restava su quello vecchio pur ripremendo il modello (successo a Lorenzo il 27 dicembre 2026).
     A ogni cambio dei valori di serie si alza SOFFIO: le auto elencate riprendono una volta il turbo di fabbrica, il resto dell'assetto non si tocca */
  if(v.soffio!==SOFFIO) for(const [k,o] of [[v.P&&v.P.car,v.P],...Object.entries(v.assettiAuto||{})]) if(o&&SOFFIO_AUTO.includes(k)) { for(const q of TURBO_KEYS) o[q]=CARS[k].fabbrica[q]??DEF[q]; if(o===v.P) o.cMax=CARS[k].set.cMax; }      // la coppia massima va con lui: sta nel motore, non nel cassetto
  Object.assign(P,pickP(v.P)); const u=v.ui||{};
  for(const [k,s0] of Object.entries(v.assettiAuto||{})){ const f=CARS[k]&&CARS[k].fabbrica||{}, s=s0&&{alaF:0,alaR:0,tWet:GOMME[GOMME[s0.gomma]?s0.gomma:gommaSerie(k)].tWet,tRot:GOMME[GOMME[s0.gomma]?s0.gomma:gommaSerie(k)].tRot,...SUONO_GOMME[GOMME[s0.gomma]?s0.gomma:gommaSerie(k)],...Object.fromEntries([...TURBO_KEYS,...SCOPPI_KEYS].map(q=>[q,f[q]??DEF[q]])),...separa({...s0})};      // lasciati prima delle ali: senza questi due zeri verrebbero buttati
    if(s&&(k==='tuo'||CARS[k]&&CARS[k].fabbrica)&&TUTTE.every(q=>typeof s[q]==='number')) stato.assetti[k]={...Object.fromEntries(TUTTE.map(q=>[q,s[q]])),gomma:GOMME[s.gomma]?s.gomma:gommaSerie(k)}; }
  if(['tipica','giorno','tramonto','caso','spento'].includes(u.ora)) stato.ora=u.ora;
  if(PISTE[u.pista]) stato.pista=u.pista;                      // la monta main.js all'avvio
  if(['ibrida','dietro','cofano','plastico'].includes(u.view)) stato.view=u.view;      // la vista 2D non si sceglie più (Lorenzo, 23 dicembre 2026): resta solo di riserva se la scheda video non parte
  if(['vecchia','vere'].includes(u.ruote)) stato.ruote=u.ruote;
  if([0,1,2,3].includes(u.forme)) stato.forme=u.forme;
  for(const [id,k] of [['warnS','warn'],['lineaS','lineaT'],['comodaS','comoda'],['zoomS','zoom'],['suspX','susp'],['wheelS','wheels']]) if(u[k]!=null) $(id).value=u[k];
  for(const [el,k] of [[showF,'showF'],[showV,'showV'],[showG,'showG'],[showA,'showA'],[showL,'showL'],[$('showM'),'showM']]) if(typeof u[k]==='boolean') el.checked=u[k];
  if(typeof u.vol==='number'){ AU.vol=u.vol; $('audVol').value=u.vol; }
  if(typeof u.vento==='number') AU.vento=u.vento;
  for(const k of ['rivali','doppler']) if(typeof u[k]==='number') AU[k]=u[k];
  if(typeof u.vib==='boolean') $('vib').checked=u.vib; if(typeof u.vibF==='number') VIB.forza=u.vibF;
  if(Array.isArray(u.sez)) stato.sez=u.sez.filter(x=>typeof x==='string');
  if(typeof u.qual==='string') stato.qualita=u.qual;
  if(['nastro','smalto','etichetta'].includes(u.targhette)) stato.targhette=u.targhette;
  if(['lancetta','segmenti','bacheca'].includes(u.cruscotto)) stato.cruscotto=u.cruscotto;      // salvataggi di prima del 27 dicembre 2026: non c'è, e resta Segmenti
  if(u.riavv) for(const k in RIAVV) if(typeof u.riavv[k]==='number') RIAVV[k]=u.riavv[k];
  if(u.fumo) for(const k in FUMO) if(k!=='max'&&typeof u.fumo[k]==='number') FUMO[k]=u.fumo[k];
  leggiPosti(u.posti);
  if(u.levetta) for(const k in LEVETTA) if(typeof u.levetta[k]==='number') LEVETTA[k]=u.levetta[k];
  if(u.tasti) for(const k in TASTI) if(typeof u.tasti[k]==='number') TASTI[k]=u.tasti[k];
  if(u.tele) for(const k in TELE) if(typeof u.tele[k]==='number') TELE[k]=u.tele[k];
  if(u.segni) for(const k in SEGNI) if(typeof u.segni[k]==='number') SEGNI[k]=u.segni[k];
  if(u.luce) for(const k in LUCE) if(typeof u.luce[k]==='number') LUCE[k]=u.luce[k];
  if(u.gara) for(const k in GARA) if(typeof u.gara[k]===typeof GARA[k]) GARA[k]=u.gara[k];
  if(u.urto) for(const k in URTO) if(typeof u.urto[k]==='number') URTO[k]=u.urto[k];
  if(u.piloti) for(const p of PILOTI) for(const k in TRATTI) if(u.piloti[p.nome]&&typeof u.piloti[p.nome][k]==='number') p[k]=u.piloti[p.nome][k];
  if(u.vibra) for(const k in VIB) if(typeof u.vibra[k]==='number') VIB[k]=u.vibra[k];
  if(u.scoppi) for(const k of ['scoppiV','scoppiQ','limHz','crepeV','stridioDa','stridioGrad']) if(typeof u.scoppi[k]==='number') AE[k]=u.scoppi[k];
  if(SERIE.some(s=>s[0]===u.serie)) AU.scelta=u.serie;      // un file aperto a mano non si può ricaricare da soli: si torna alla serie di base
  /* il 24 dicembre 2026 i campioni sono stati di serie per una prova (motSerie 2), poi Lorenzo è tornato al motore fisico: un «camp» salvato in quella prova non è una scelta, si ignora una volta sola */
  if(['phys','rec','syn','camp'].includes(u.engine)&&!(u.engine==='camp'&&u.motSerie===2)) AE.engine=u.engine; if([3,4,6,8].includes(u.cyl)) AE.cyl=u.cyl; if(typeof u.pipe==='number'){ AE.pipe=u.pipe; $('pipeS').value=u.pipe; }
  if(typeof u.mine==='string'){ stato.mineOn=u.mine; setupNames[1]=u.mine; } if(typeof u.carOn==='string') stato.carOn=u.carOn;
  if(u.telMini===true) $('tel').classList.add('mini'); if([0,1,2,3].includes(u.map)) stato.mapSize=u.map; /* il riquadro dei comandi è spento di serie (Lorenzo, 19 dicembre 2026): si riaccende solo se l'hai acceso tu dopo quel giorno (hint2) */ if(u.hint2===true) $('showH').checked=true;
  if(u.giriOff===true) $('giri').classList.add('off');
  if(u.telOff===true) $('tel').classList.add('off'); if(u.solo===true) document.body.classList.add('solo');
  seguiSerie(v.vistaSerie);
  stato.cerchio=v.cerchio&&v.cerchio.auto===P.car?sceltaLetta(P.car,v.cerchio.cerchio):null;      // vecchio, rovinato o di un'altra auto: di serie
  return true;
}
// anche le regolazioni di vista e audio fanno scattare il salvataggio
document.getElementById('panel').addEventListener('change',saveLast);
document.getElementById('panel').addEventListener('click',e=>{ if(e.target.closest('button')) saveLast(); });
