import { stato, $, ganci } from './stato.js';
import { P, CARS, SURF, guidaAttiva } from './parametri.js';
import { PISTE } from './piste.js';
import { fmt } from './cronometro.js';

/* =====================================================================
   ARCHIVIO DEI TEMPI (Lorenzo, 23 dicembre 2026: «inizia a tenere un database di tutti i giri veloci, settori veloci per auto e piste»)
   Ogni giro finito in prova diventa una scheda, buono o annullato: pista, auto, tempo, tre settori, aiuti e regolazioni che contano. In gara no: la scia falsa i tempi.
   Dove finisce: subito nella memoria del browser; col gioco acceso sul Mac anche in registrazioni/giri.jsonl della cartella principale (una riga per giro, lo scrive avvia.py),
   uguale per tutte le porte. Se il server non risponde la scheda resta in coda e parte alla prossima apertura.

   Cosa conta come migliore:
   - il giro: valido, mai riavvolto, senza regolazioni cambiate a metà
   - il settore: gli bastano le sue regole. Se esci di pista nel terzo, i primi due restano buoni
   ===================================================================== */
const CHIAVE='banco_tempi', TETTO=2000, H={'X-Banco-Prova':'1'};
let sulMac=['localhost','127.0.0.1'].includes(location.hostname);
let giri=[]; try{ const v=JSON.parse(localStorage.getItem(CHIAVE)); if(Array.isArray(v)) giri=v; }catch(_){}
const salva=()=>{ if(giri.length>TETTO) giri.splice(0,giri.length-TETTO); try{ localStorage.setItem(CHIAVE,JSON.stringify(giri)); }catch(_){} };

const c2=v=>Math.round(v*1000)/1000;
ganci.giroChiuso=(rec,lap)=>{
  const [a,b]=lap.splits; if(!(rec.time>1)) return;
  const q={id:Date.now().toString(36)+crypto.getRandomValues(new Uint32Array(1))[0].toString(36)/* non Math.random: qui siamo dentro la fisica, che deve restare ripetibile */,quando:new Date().toISOString(),pista:stato.pista,auto:P.car,tempo:c2(rec.time),settori:b?[c2(a),c2(b-a),c2(rec.time-b)]:null,
    valido:rec.valid,fuori:lap.fuori|0,rivisti:lap.rivisti|0,riavvolto:rec.riavv,misto:rec.mixed,guida:guidaAttiva()||'a mano',gomma:P.gomma,controller:!!stato.padRef,vista:stato.view,versione:($('versione')||{}).textContent||'',fonte:'gioco',
    valori:Object.fromEntries(['surface','tc','abs','absR','esc','csAssist','spinGuard','frenoSb','sterzoLim','tGrip','mass','cMax','rpmMax'].map(k=>[k,P[k]]).filter(([,v])=>typeof v==='number').concat([['fis3d',1]]))};
  rec.id=q.id; giri.push(q); salva(); spedisci(); mostraTempi();
};
/* riavvolto oltre il traguardo: quel giro non è mai finito */
ganci.giroAnnullato=rec=>{ const q=giri.find(x=>x.id===rec.id); if(!q) return; q.annullato=true; delete q.spedito; salva(); spedisci(); mostraTempi(); };

let inVolo=false;
async function spedisci(){
  if(!sulMac||inVolo) return; const coda=giri.filter(q=>!q.spedito&&q.fonte==='gioco').slice(0,200); if(!coda.length) return; inVolo=true; let ok=false;
  try{ const r=await fetch('tempi',{method:'POST',headers:H,body:JSON.stringify(coda)}); ok=r.ok; if(ok){ for(const q of coda) q.spedito=true; salva(); } }catch(_){}
  inVolo=false; if(ok) spedisci();
}
/* all'apertura: prendo i giri fatti dalle altre porte e quelli recuperati dalle registrazioni, poi mando la coda */
async function allinea(){
  if(sulMac) try{ const r=await fetch('tempi',{headers:H}); if(r.status===204) sulMac=false; else if(r.ok){ const mappa=new Map(giri.map(q=>[q.id,q])); for(const riga of (await r.text()).split('\n')) if(riga){ let q; try{ q=JSON.parse(riga); }catch(_){ continue; } const mio=mappa.get(q.id); if(mio&&!mio.spedito) continue; mappa.set(q.id,{...q,spedito:true}); }
    giri=[...mappa.values()].sort((a,b)=>a.quando<b.quando?-1:1); salva(); } }catch(_){}
  spedisci(); mostraTempi();
}

/* i migliori di una pista: per ogni auto il giro, i tre settori e la somma dei settori (il giro che avresti fatto mettendoli insieme) */
const fondoDi=q=>(q.valori||{}).surface??1;
/* solo giri fatti col motore di adesso: col vecchio motore piano i tempi non sono confrontabili */
export function migliori(pista,fondo=1){ const M={};
  for(const q of giri){ if(q.annullato||q.misto||q.pista!==pista||fondoDi(q)!==fondo||!(q.valori||{}).fis3d) continue; const m=M[q.auto]||={giri:0,giro:null,settori:[null,null,null]}; m.giri++;
    if(q.valido&&!q.riavvolto&&(!m.giro||q.tempo<m.giro.tempo)) m.giro=q;
    if(q.settori) q.settori.forEach((t,k)=>{ if(!((q.fuori|q.rivisti)>>k&1)&&t>1&&(m.settori[k]===null||t<m.settori[k])) m.settori[k]=t; }); }
  for(const m of Object.values(M)) m.teorico=m.settori.every(t=>t!==null)?m.settori.reduce((a,b)=>a+b):null;
  return M; }
export function mostraTempi(){
  const el=$('tempiT'); if(!el||!PISTE[stato.pista]) return; const M=migliori(stato.pista,P.surface), righe=Object.entries(M).sort(([,a],[,b])=>(a.giro?a.giro.tempo:1e6+(a.teorico||1e6))-(b.giro?b.giro.tempo:1e6+(b.teorico||1e6)));
  const f=(SURF.find(s=>s[1]===P.surface)||['fondo a mano'])[0].toLowerCase(), t=v=>v==null?'–':fmt(v), primo=[0,1,2].map(k=>Math.min(...righe.map(([,m])=>m.settori[k]??1e9)));
  $('tempiN').textContent=PISTE[stato.pista].nome+', '+f+(righe.length?'':': ancora nessun giro in archivio.');
  el.innerHTML=!righe.length?'':'<tr><th>Auto</th><th>Giro</th><th>S1</th><th>S2</th><th>S3</th><th>Ideale</th></tr>'+righe.map(([a,m])=>`<tr class="${a===P.car?'mia':''}"><td>${CARS[a]?CARS[a].name:'(tolta)'}</td><td><b>${t(m.giro&&m.giro.tempo)}</b></td>${m.settori.map((v,k)=>`<td class="${v!==null&&v===primo[k]?'top':''}">${t(v)}</td>`).join('')}<td>${t(m.teorico)}</td></tr>`).join('');
}
export const archivio=()=>giri;
allinea();
