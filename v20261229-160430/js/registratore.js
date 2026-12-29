import { stato, $, ganci } from './stato.js';
import { P, SL, CAR_KEYS, guidaAttiva } from './parametri.js';
import { car, tel, input, kb, tch, aidT, sterzoPieno } from './fisica.js';
import { tras, LEVA } from './motore.js';
import { CL, TAN } from './pista.js';
import { VPROF } from './assistenza.js';
import { lap, laps, flash } from './cronometro.js';
import { qual } from './prestazioni.js';
import { vistaOra } from './regolazioni.js';

/* =====================================================================
   REGISTRATORE: video leggero e telemetria di come guidi TU
   Serve a ragionare su dati certi: tu dici cosa hai sentito, i numeri dicono cosa è successo in quell'istante.
   Quattro file in registrazioni/<data e ora>/ :
   - guida.csv      una riga ogni 1/60 di secondo: levetta e grilletti grezzi, comandi che arrivano all'auto, e cosa fanno auto, gomme e aiuti
   - eventi.jsonl   i momenti segnati col tasto N, i giri, le regolazioni cambiate, le pause
   - scheda.json    pista, auto e tutte le regolazioni alla partenza
   - video.webm     640 punti di larghezza, 15 immagini al secondo, con tempo e comandi scritti sopra
   I pezzi partono ogni 2 secondi verso il piccolo server del gioco (avvia.py): se il browser si chiude si perdono al massimo gli ultimi.
   Dalla versione pubblicata su internet quel server non c'è: alla fine i file si scaricano. Niente esce da questo computer.
   Non tocca la fisica: legge e basta.
   ===================================================================== */
const OGNI=4, VID={largo:640,fps:15,bit:900000}, R=57.29578;      // un campione ogni 4 passi da 1/240 s
let rec=null;
export const registra=()=>rec;                                       // per i test

/* COLONNE: nome e come si legge. Angoli in gradi, velocità in km/h, forze in kg o in g. Ruote: as ad ps pd = anteriore/posteriore, sinistra/destra */
const r1=v=>Math.round(v*10)/10, r2=v=>Math.round(v*100)/100, r3=v=>Math.round(v*1000)/1000, q=(b,v)=>b&&b.buttons[v]?b.buttons[v].value:0;
/* di quanto l'auto va di traverso: + = il muso punta a sinistra di dove va l'auto */
const traverso=()=>{ const b=car.h-Math.atan2(car.vy,car.vx); return Math.hypot(car.vx,car.vy)<2?0:Math.atan2(Math.sin(b),Math.cos(b))*R; };
const RUO=['as','ad','ps','pd'], fa=k=>stato.simT-aidT[k]<.03?1:0;
const COL=[
  ['t',()=>r3(stato.simT-rec.t0)], ['ms',()=>Math.round(rec.adesso-rec.ms0)], ['fot',()=>rec.fot],
  ['levetta',()=>stato.padRef?r3(stato.padRef.axes[0]||0):0], ['grilletto_gas',()=>r3(q(stato.padRef,7))], ['grilletto_freno',()=>r3(q(stato.padRef,6))],
  ['tasti',()=>['left','right','gas','brake','hand'].map((k,i)=>kb[k]||tch[k]?'SDGFM'[i]:'').join('')||'-'],
  ['sterzo',()=>r3(input.left-input.right)], ['gas',()=>r2(input.gas)], ['freno',()=>r2(input.brake)], ['mano',()=>input.hand?1:0],
  ['ruote',()=>r2(car.delta*R)], ['ruote_a_fondo',()=>r2(sterzoPieno(input.left-input.right||1)*R)],
  ['kmh',()=>r1(Math.hypot(car.vx,car.vy)*3.6)], ['traverso',()=>r2(traverso())], ['rotazione',()=>r1(car.r*R)], ['g_lato',()=>r2(tel.ay/9.81)], ['g_avanti',()=>r2(tel.ax/9.81)],
  ...RUO.map((n,i)=>['deriva_'+n,()=>r1(tel.out[i].alpha*R)]), ...RUO.map((n,i)=>['uso_'+n,()=>r2(tel.out[i].limite)]), ...RUO.map((n,i)=>['carico_'+n,()=>Math.round(tel.out[i].Fz/9.81)]),
  ...RUO.map((n,i)=>['fondo_'+n,()=>tel.out[i].terr]), ['pattina',()=>r1(Math.max(...tras.sc.map(Math.abs))*3.6)], ['bloccate',()=>r2(Math.max(...tel.out.map(o=>o.blocco)))],
  ['marcia',()=>stato.gear], ['giri',()=>Math.round(stato.rpm)], ['abs',()=>fa('abs')], ['tc',()=>fa('tc')], ['esp',()=>fa('esc')], ['muro',()=>fa('wall')],
  ['metro',()=>stato.trackIdx], ['lato',()=>{ const i=stato.trackIdx; return stato.mode==='pista'?r2((car.y-CL[i][1])*TAN[i][0]-(car.x-CL[i][0])*TAN[i][1]):0; }], ['kmh_consigliati',()=>stato.mode==='pista'?r1(VPROF[stato.trackIdx]*3.6):0],
  ['x',()=>r2(car.x)], ['y',()=>r2(car.y)], ['muso',()=>r1(car.h*R%360)], ['volo',()=>car.air?1:0], ['giro_t',()=>lap.active?r2(stato.simT-lap.t0):-1],
  /* movimenti della scocca, per misurare i rimbalzi: alza = cm sopra la posizione di riposo, alza_v = m/s (+ sale),
     beccheggio e rollio in gradi, col segno che usa la fisica. In fondo alla riga, così i lettori vecchi non si confondono */
  ['alza',()=>r1(car.zb*100)], ['alza_v',()=>r2(car.dzb)], ['beccheggio',()=>r2(car.th*R)], ['rollio',()=>r2(car.phi*R)],
  ['turbo',()=>P.turbo?r2(tras.p):-1], ['bar',()=>P.turbo?r2(tras.p*P.tuQ/(1-P.tuQ)):-1],      // pressione del turbo, da 0 a 1; -1 = turbo spento
];

/* ---- INVIO. Una fila sola: ogni pezzo aspetta quello prima, così i file restano in ordine anche se il disco rallenta ---- */
function manda(file,pezzo){ const A=rec; A.fila=A.fila.then(async()=>{ const b=pezzo instanceof Blob?pezzo:new Blob([pezzo]);
  if(!A.scarica) for(let giro=0;giro<3;giro++){ try{ const r=await fetch('registra/'+A.nome+'/'+file,{method:'POST',headers:{'X-Banco-Prova':'1'},body:b}); if(r.ok){ A.mandati=true; return; } if([404,405,501].includes(r.status)) break; }catch(_){ } await new Promise(f=>setTimeout(f,400)); }
  if(A.mandati) A.persi=true; A.scarica=true; if(!A.cose.has(file)) A.cose.set(file,[]); A.cose.get(file).push(b); }); }
const evento=(tipo,x={})=>manda('eventi.jsonl',JSON.stringify({t:r3(stato.simT-rec.t0),ms:Math.round(performance.now()-rec.ms0),tipo,metro:stato.trackIdx,kmh:r1(Math.hypot(car.vx,car.vy)*3.6),...x})+'\n');
function spedisciRighe(){ if(rec.righe.length){ manda('guida.csv',rec.righe.join('\n')+'\n'); rec.righe=[]; } }

/* ---- TELEMETRIA: chiamata da main.js dopo ogni passo della fisica ---- */
export function campiona(){ if(!rec||rec.n++%OGNI||!tel.out) return; rec.righe.push(COL.map(c=>c[1]()).join(',')); }

/* ---- VIDEO. Il gioco disegna su due tele (la scena 3D e i segni sopra): le ricopio in piccolo su una terza e registro quella. Va fatto subito dopo il disegno, finché l'immagine 3D è ancora lì ---- */
function tela(){ const c=document.createElement('canvas'), k=VID.largo/stato.W; c.width=VID.largo; c.height=Math.round(stato.H*k/2)*2; return c; }
function dipingi(){ const c=rec.tela, x=rec.x, w=c.width, h=c.height;
  x.fillStyle='#202124'; x.fillRect(0,0,w,h); if(stato.view!=='2d') x.drawImage($('gl'),0,0,w,h); x.drawImage($('cv'),0,0,w,h);
  /* comandi, in basso a sinistra: sterzo, gas (verde), freno (rosso) */
  const s=input.right-input.left, barra=(y,v,col)=>{ x.fillStyle='#0008'; x.fillRect(8,y,120,8); x.fillStyle=col; x.fillRect(8,y,120*v,8); };
  x.fillStyle='#000a'; x.fillRect(0,h-64,290,64); x.fillStyle='#fff'; x.fillRect(67,h-58,2,10); x.fillStyle='#3fd0ff'; x.fillRect(68,h-57,60*s,8); barra(h-44,input.gas,'#6be38b'); barra(h-32,input.brake,'#ff5a3c');
  x.font='600 13px Inter,sans-serif'; x.fillStyle='#fff'; x.textBaseline='top';
  x.fillText('t '+(stato.simT-rec.t0).toFixed(2)+'   '+Math.round(Math.hypot(car.vx,car.vy)*3.6)+' km/h',8,h-18); x.fillText('m '+stato.trackIdx,150,h-18);
  x.fillText('traverso '+traverso().toFixed(0)+'°',140,h-58); x.fillText('deriva '+(tel.out?[0,2].map(i=>(Math.abs(tel.out[i].alpha+tel.out[i+1].alpha)/2*R).toFixed(0)).join(' / '):'')+'°',140,h-40);
  if(rec.segnoFino>performance.now()){ x.fillStyle='#ffd23f'; x.fillRect(0,0,w,22); x.fillStyle='#111'; x.fillText('SEGNATO '+rec.segni,8,4); } }
/* main.js, a ogni fotogramma, dopo il disegno */
export function riprendi(now){ leggiTasti(); if(!rec) return; rec.adesso=now; rec.fot++;
  const s=Math.floor((now-rec.ms0)/1000); if(s!==rec.s){ rec.s=s; $('recT').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); }
  if(now-rec.vT>=1000/VID.fps-4){ rec.vT=now; if(rec.mr) dipingi(); }
  if(now-rec.dT>2000){ rec.dT=now; spedisciRighe(); cambiati(); }
  if(LEVA.rifiuto!==rec.rifiuto){ if(rec.rifiuto!==undefined) evento('scalata_rifiutata',{marcia:tras.m}); rec.rifiuto=LEVA.rifiuto; }
  if(stato.pausa!==rec.pausa){ rec.pausa=stato.pausa; evento(stato.pausa?'pausa':'ripresa'); }
  if(laps.length&&laps[0]!==rec.giro){ rec.giro=laps[0]; const l=laps[0];
    /* dopo un riavvolgimento oltre il traguardo in cima all'elenco torna un giro già annotato: non si annota di nuovo */
    if(!rec.visti.has(l)){ rec.visti.add(l); evento('giro',{n:l.n,tempo:r2(l.time),valido:l.valid}); } }
  if(now-rec.ms0>20*60000) ferma(); }
/* regolazioni toccate mentre registri: solo quelle diverse da due secondi fa; il modello di guida subito */
const foto=()=>({...P,...vistaOra(),pista:stato.pista,dove:stato.mode,guida:guidaAttiva()||'a mano'});
function cambiati(){ const ora=foto(), d={}; for(const k in ora) if(ora[k]!==rec.foto[k]) d[k]=[rec.foto[k],ora[k]]; if(Object.keys(d).length) evento('regolazioni',{cambiate:d}); rec.foto=ora; }

export function avvia(){ if(rec) return; const d=new Date(), z=v=>String(v).padStart(2,'0'), now=performance.now();
  rec={nome:`${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}`,t0:stato.simT,ms0:now,adesso:now,n:0,fot:0,s:-1,vT:0,dT:now,righe:[],segni:0,segnoFino:0,pausa:stato.pausa,visti:new WeakSet(laps.slice(0,1)),giro:laps[0],foto:foto(),fila:Promise.resolve(),cose:new Map(),scarica:false,mandati:false};
  const nomi=Object.fromEntries(SL.map(s=>[s[0],s[1]]));
  manda('scheda.json',JSON.stringify({quando:d.toISOString(),versione:$('versione').textContent,pista:stato.pista,dove:stato.mode,auto:P.car,guida:guidaAttiva()||'a mano',controller:stato.padRef?stato.padRef.id:null,vista:stato.view,gara:stato.gara,campioni_al_secondo:240/OGNI,regolazioni:{...P},vista_e_suoni:vistaOra(),fluidita:qual.diario,nomi,chiavi_auto:CAR_KEYS},null,1));
  manda('guida.csv',COL.map(c=>c[0]).join(',')+'\n'); evento('inizio');
  try{ rec.tela=tela(); rec.x=rec.tela.getContext('2d'); const tipo=['video/webm;codecs=vp8','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t)), A=rec;
    rec.mr=new MediaRecorder(rec.tela.captureStream(VID.fps),{mimeType:tipo,videoBitsPerSecond:VID.bit}); rec.ext=tipo.includes('mp4')?'mp4':'webm';
    rec.mr.ondataavailable=e=>{ if(e.data.size&&(rec===A)) manda('video.'+A.ext,e.data); }; rec.mr.start(2000); }
  catch(_){ rec.mr=null; evento('senza_video'); }            // browser che non sa registrare: la telemetria va avanti lo stesso
  $('recB').classList.add('on'); $('segnaB').hidden=false; $('recT').textContent='0:00'; flash('Registro. N = segna un momento','#ff8a70'); }

export async function ferma(){ const A=rec; if(!A||A.chiude) return; A.chiude=true;
  spedisciRighe(); cambiati(); evento('fine',{segni:A.segni});
  if(A.mr&&A.mr.state!=='inactive') await new Promise(f=>{ A.mr.onstop=f; A.mr.stop(); });      // l'ultimo pezzo di video arriva prima di onstop
  rec=null; $('recB').classList.remove('on'); $('segnaB').hidden=true; $('recT').textContent='Salvo…'; await A.fila; $('recT').textContent='Registra';
  if(A.scarica){ for(const [f,p] of A.cose){ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob(p)); a.download=A.nome+'_'+f; a.click(); await new Promise(f=>setTimeout(f,300)); } }
  flash(A.persi?'Il server si è fermato: scarico il resto':A.scarica?'Registrazione scaricata':'Registrazione salvata',A.persi?'#ff5a3c':'#6be38b'); return A.nome; }
export function segna(){ if(!rec) return; rec.segni++; rec.segnoFino=performance.now()+700; evento('segno',{n:rec.segni}); flash('Segnato '+rec.segni,'#ffd23f'); }

/* ---- TASTI: V registra/ferma, N segna. Controller: pulsante Vista (a sinistra) registra/ferma, croce sinistra segna. Il modello di guida si cambia solo col tasto C: sulla croce lo si toccava per sbaglio ---- */
$('recB').addEventListener('click',e=>{ e.currentTarget.blur(); rec?ferma():avvia(); });
$('segnaB').addEventListener('click',e=>{ e.currentTarget.blur(); segna(); });
addEventListener('keydown',e=>{ const t=e.target; if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||t.tagName==='TEXTAREA'||(t.tagName==='INPUT'&&t.type==='text')) return; if(e.code==='KeyV') rec?ferma():avvia(); else if(e.code==='KeyN') segna(); });
const FAI={14:segna,
  8:()=>rec?ferma():avvia()}, giu={};
function leggiTasti(){ const g=stato.padRef; for(const b in FAI){ const ora=!!(g&&g.buttons[b]&&g.buttons[b].pressed); if(ora&&!giu[b]&&!stato.replay&&!(b==='14'&&stato.pausa)) FAI[b](); giu[b]=ora; } }
addEventListener('pagehide',()=>{ if(rec) spedisciRighe(); });
/* riavvolgimento (tasto Y o Q): il tempo della simulazione torna indietro di s secondi. Nella telemetria la colonna del tempo salta all'indietro proprio qui */
{ const prima=ganci.riavvolto; ganci.riavvolto=s=>{ prima(s); if(rec) evento('riavvolto',{secondi:r2(s)}); }; }
