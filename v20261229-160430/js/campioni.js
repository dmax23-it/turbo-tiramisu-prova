/* =====================================================================
   CAMPIONI: legge una SERIE creata nell'officina del suono (officina/, un WAV con dentro tutti i pezzi) e la prepara per la sintesi.
   Un pezzo = circa un secondo di motore a giri e gas fissi, che si può ripetere all'infinito. La serie ne ha due per ogni gradino di giri: gas aperto e chiuso.
   Chi li suona è sintesi.js (voceCampioni); qui si fanno una volta sola i conti che non cambiano.
   ===================================================================== */
export const SERIE=[['gioco','Quattro di serie'],['quattro','Quattro grintoso'],['sei','Sei in linea']];   // file snd/serie_<nome>.wav, creati da strumenti/crea_serie.py

/* dal file ai pezzi. Errore con una frase leggibile se il file non è una serie */
export function leggiSerie(buf){
  const v=new DataView(buf), et=p=>String.fromCharCode(v.getUint8(p),v.getUint8(p+1),v.getUint8(p+2),v.getUint8(p+3));
  if(buf.byteLength<52||et(0)!=='RIFF'||et(8)!=='WAVE') throw new Error('non è un file WAV');
  let info=null, dati=null, sr=0, bit=0, can=0;
  for(let p=12;p+8<=buf.byteLength;){ const t=et(p), n=v.getUint32(p+4,true), q=p+8; if(q+n>buf.byteLength) throw new Error('il file è incompleto');
    if(t==='fmt '){ can=v.getUint16(q+2,true); sr=v.getUint32(q+4,true); bit=v.getUint16(q+14,true); }
    if(t==='moto') info=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,q,n)));
    if(t==='data') dati=new Int16Array(buf.slice(q,q+(n&~1)));
    p=q+n+(n&1); }
  if(!info||!dati) throw new Error('manca l\'elenco dei pezzi. Serve il file di «Scarica la serie», non un campione singolo');
  if((sr!==48000&&sr!==24000)||bit!==16||can!==1||info.versione!==1||!Array.isArray(info.pezzi)) throw new Error('formato non riconosciuto');
  const metti=gas=>info.pezzi.filter(p=>p.gas===gas).sort((a,b)=>a.giri-b.giri), su=metti(1), giu=metti(0);
  if(su.length<2||su.length!==giu.length||info.pezzi.some(p=>!(p.giri>0&&p.cicli>0&&p.n>0&&p.da>=0&&p.da+p.n<=dati.length))) throw new Error('l\'elenco dei pezzi è sbagliato');
  const sc=(info.scoppi||[]).filter(p=>p.n>2&&p.da>=0&&p.da+p.n<=dati.length);          // le serie del 16 dicembre 2026 mattina non li hanno: il gioco usa quelli del modello fisico
  return prepara(String(info.nome||'Senza nome'),su,giu,dati,sc);
}
/* SOMIGLIANZA tra due pezzi letti a tempo: due suoni uguali mescolati a metà restano forti uguale, due suoni diversi perdono fino al 30%.
   Senza tenerne conto il volume farebbe su e giù a ogni gradino di giri. La calcolo qui una volta sola, la sintesi la usa per correggere */
function prepara(nome,su,giu,dati,scoppi){
  const forza=p=>{ let q=0; for(let i=p.da;i<p.da+p.n;i++) q+=(dati[i]/32768)**2; return Math.sqrt(q/p.n); };
  const simili=(a,b)=>{ const c=Math.min(a.cicli,b.cicli), N=c*256; let ab=0,aa=0,bb=0;
    for(let i=0;i<N;i++){ const x=dati[a.da+Math.floor(i/256/a.cicli*a.n)], y=dati[b.da+Math.floor(i/256/b.cicli*b.n)]; ab+=x*y; aa+=x*x; bb+=y*y; } return ab/Math.sqrt(aa*bb||1); };
  const strato=l=>l.map((p,i)=>({da:p.da,n:p.n,cicli:p.cicli,forza:forza(p),so:i<l.length-1?simili(p,l[i+1]):1}));
  const aperto=strato(su), chiuso=strato(giu), medi=aperto.filter((_,i)=>su[i].giri>2000&&su[i].giri<8000), tutti=medi.length?medi:aperto;
  return { nome, scoppi, giri:su.map(p=>p.giri), aperto, chiuso, tra:su.map((p,i)=>simili(p,giu[i])), dati,
    vol:1/Math.max(1e-4,tutti.reduce((s,p)=>s+p.forza,0)/tutti.length) };                  // porta ogni serie allo stesso volume medio: si confrontano i timbri, non chi urla di più
}
