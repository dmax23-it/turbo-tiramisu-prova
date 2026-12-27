import { CARS, SCHEDE_IMPORTATE, metteSerie } from './parametri.js';
import { ASSETTI_SERIE } from './assetti_serie.js';

/* =====================================================================
   AUTO IMPORTATE DAL BANCO DELLE PROPORZIONI (21 dicembre 2026)
   Il banco (tests/proporzioni/) col pulsante «Salva e importa nel gioco» scrive in auto-importate/<chiave>/ due file:
   - carrozzeria.glb: la scocca già caricaturata, con i passaruota, negli assi del gioco (X avanti, Y su, Z destra, metri, gomme a terra in y = 0);
   - modello.json: misure, assi, ruote (diametro, larghezza, carreggiate già × il moltiplicatore), crediti della licenza.
   e aggiunge la chiave a auto-importate/elenco.json.
   Qui, all'avvio, si leggono e ogni auto diventa una voce di CARS come le altre: la MECCANICA viene da SCHEDE_IMPORTATE (parametri.js, cursori visibili),
   la FORMA dal file. Se l'elenco non c'è o un file è rotto, non cambia niente: il gioco parte con le auto di sempre.
   Il «lettore GLB» è piccolo e senza librerie: legge solo quello che scrive il banco (triangoli sciolti, posizione, colore e UV, un materiale per pezzo).
   Dal 22 dicembre 2026 può esserci anche livrea.png (campo «livrea» di modello.json): l'immagine del modello, stesa sulla vernice (carrozzeria.js).
   Si usa un await in cima al modulo: chi importa questo file (carrozzeria.js, interfaccia.js) parte solo quando le auto ci sono già,
   così i pulsanti delle auto e il Garage le trovano. Sono pochi millisecondi: i file stanno accanto al gioco.
   ===================================================================== */

/* chiave → {parti, info}: parti = {vernice, opaco, vetro, passaruota}, ognuna {p: posizioni, c: colori}, Float32Array da 9 numeri per triangolo */
export const IMPORTATE={};
const CARTELLA=new URL('../auto-importate/',import.meta.url);

async function leggiGLB(url){
  const r=await fetch(url,{cache:'no-cache'}); if(!r.ok) throw new Error(url+' '+r.status);
  const buf=await r.arrayBuffer(), dv=new DataView(buf);
  if(dv.getUint32(0,true)!==0x46546C67) throw new Error('non è un GLB');
  const lj=dv.getUint32(12,true), J=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,lj))), b0=20+lj+8, parti={};
  /* un accessorio = un elenco di numeri a gruppi di tre dentro il blocco binario. Il banco scrive solo float a 32 bit, senza indici */
  const leggi=i=>{ const a=J.accessors[i], v=J.bufferViews[a.bufferView], k={VEC3:3,VEC2:2}[a.type]; if(a.componentType!==5126||!k) throw new Error('formato non previsto');
    return new Float32Array(buf.slice(b0+(v.byteOffset||0)+(a.byteOffset||0),b0+(v.byteOffset||0)+(a.byteOffset||0)+a.count*4*k)); };
  for(const m of J.meshes) for(const q of m.primitives){ if(q.indices!=null) throw new Error('triangoli con indici: non li scrive il banco');
    const mat=J.materials[q.material]||{}, pb=mat.pbrMetallicRoughness||{},
      /* in quale pezzo del gioco: i passaruota a parte (si muovono con la ruota), poi per nome del materiale; se manca il nome, per ruvidità e metallo */
      dove=m.name==='passaruota'?'passaruota':['vernice','opaco','vetro'].includes(mat.name)?mat.name:(pb.metallicFactor||0)>0.1?'vetro':(pb.roughnessFactor??.6)>0.7?'opaco':'vernice';
    /* u: dove cade ogni vertice sull'immagine della livrea (TEXCOORD_0, solo se il modello ha l'immagine); chi non le ha prende 0,0, l'angolo trasparente */
    const p=leggi(q.attributes.POSITION), c=q.attributes.COLOR_0!=null?leggi(q.attributes.COLOR_0):new Float32Array(p.length).fill(1), u=q.attributes.TEXCOORD_0!=null?leggi(q.attributes.TEXCOORD_0):new Float32Array(p.length/3*2), d=parti[dove];
    parti[dove]=d?{p:Float32Array.from([...d.p,...p]),c:Float32Array.from([...d.c,...c]),u:Float32Array.from([...d.u,...u])}:{p,c,u}; }
  return parti;
}

/* le misure che il resto del gioco legge da CARS (fisica degli urti, vista 2D, Garage), ricavate dalla forma importata.
   x dal centro tra gli assi: + = verso il muso */
function misure(parti,info){
  const [xF,xR]=info.assi_x, xm=(xF+xR)/2, tutti=[parti.vernice,parti.opaco,parti.vetro].filter(Boolean);
  let x0=Infinity,x1=-Infinity,zl=0; for(const {p} of tutti) for(let i=0;i<p.length;i+=3){ x0=Math.min(x0,p[i]); x1=Math.max(x1,p[i]); zl=Math.max(zl,Math.abs(p[i+2])); }
  /* larga: quella della scocca misurata dal banco (senza passaruota né specchietti); se manca, quella dei vertici */
  const wid=info.misure&&info.misure['Scocca larga']||2*zl;
  /* tetto per la vista 2D: il rettangolo dei punti più alti (l'ultimo quinto dell'altezza), cioè il tetto senza i finestrini di lato */
  let ya=-Infinity,yb=Infinity; for(const {p} of tutti) for(let i=1;i<p.length;i+=3){ ya=Math.max(ya,p[i]); yb=Math.min(yb,p[i]); }
  let gx0=Infinity,gx1=-Infinity,gz=0; for(const {p} of tutti) for(let i=0;i<p.length;i+=3) if(p[i+1]>ya-(ya-yb)*.08){ gx0=Math.min(gx0,p[i]); gx1=Math.max(gx1,p[i]); gz=Math.max(gz,Math.abs(p[i+2])); }
  /* vetri visti dall'alto: parabrezza davanti al tetto e lunotto dietro, dal punto più avanti e più indietro dei vetri. Trapezi scuri, come il tetto delle altre auto */
  let vx0=Infinity,vx1=-Infinity; if(parti.vetro){ const p=parti.vetro.p; for(let i=0;i<p.length;i+=3){ vx0=Math.min(vx0,p[i]); vx1=Math.max(vx1,p[i]); } }
  /* contorno visto dall'alto per la vista 2D: l'involucro convesso dei punti della scocca, largo 0,43 della scocca come il rettangolo delle altre auto (vista2d.js), così le ruote spuntano ai lati */
  const pt=[], mz=wid*.43; for(const {p} of tutti) for(let i=0;i<p.length;i+=9) pt.push([p[i]-xm,Math.max(-mz,Math.min(mz,p[i+2]))]);
  pt.sort((a,b)=>a[0]-b[0]||a[1]-b[1]); const giro=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]), sotto=[], sopra=[];
  for(const q of pt){ while(sotto.length>1&&giro(sotto[sotto.length-2],sotto[sotto.length-1],q)<=0) sotto.pop(); sotto.push(q); }
  for(const q of pt.slice().reverse()){ while(sopra.length>1&&giro(sopra[sopra.length-2],sopra[sopra.length-1],q)<=0) sopra.pop(); sopra.push(q); }
  let pianta=[...sotto.slice(0,-1),...sopra.slice(0,-1)]; while(pianta.length>20){ let k=0,m=Infinity; pianta.forEach((q,i)=>{ const a=pianta[(i+pianta.length-1)%pianta.length], b=pianta[(i+1)%pianta.length], s=Math.abs(giro(a,q,b)); if(s<m){ m=s; k=i; } }); pianta.splice(k,1); }
  pianta=pianta.map(([x,z])=>[+x.toFixed(3),+z.toFixed(3)]);
  const lF=x1-xm, lR=xm-x0, L=xF-xR;
  /* particolari 2D: fari chiari davanti, fascia nera con gli stop dietro. [da, a, sinistra, destra, colore], x dal centro tra gli assi */
  const VET='#1d2737', tz=Math.min(gz,wid*.36), vetri=vx1>gx1&&vx0<gx0?[[[gx1-xm,-tz],[vx1-xm,-tz*.82],[vx1-xm,tz*.82],[gx1-xm,tz],VET],[[gx0-xm,-tz],[vx0-xm,-tz*.8],[vx0-xm,tz*.8],[gx0-xm,tz],VET]]:[];
  const sopra2=[...vetri,[lF-.03,lF-.16,-wid*.42,-wid*.22,'#fff6d8'],[lF-.03,lF-.16,wid*.22,wid*.42,'#fff6d8'],[-lR+.16,-lR+.03,-wid*.42,wid*.42,'#16171a'],[-lR+.13,-lR+.05,-wid*.40,-wid*.22,'#d8322b'],[-lR+.13,-lR+.05,wid*.22,wid*.40,'#d8322b']];
  return {L,ovF:+(lF-L/2).toFixed(3),ovR:+(lR-L/2).toFixed(3),wid:+wid.toFixed(3),pianta,sopra:sopra2,
    cabL:gx1>gx0?(gx1-gx0)/0.9:1.6,cabX:gx1>gx0?(gx0+gx1)/2-xm:0,cabW:gz?Math.min(gz,wid*.36)/0.38:1.2};
}

async function carica(){
  let elenco; try{ const r=await fetch(new URL('elenco.json',CARTELLA),{cache:'no-cache'}); if(!r.ok) return; elenco=await r.json(); }catch{ return; }
  for(const k of (elenco&&elenco.auto)||[]){
    if(!/^[a-z][a-z0-9_]{1,29}$/.test(k)||CARS[k]&&!CARS[k].importata) continue;      // una chiave che è già di un'auto del gioco non la sostituisce
    try{
      const info=await (await fetch(new URL(k+'/modello.json',CARTELLA),{cache:'no-cache'})).json(), parti=await leggiGLB(new URL(k+'/carrozzeria.glb',CARTELLA));
      /* LIVREA (22 dicembre 2026): l'immagine del modello, trasparente dove c'è la vernice (la stende carrozzeria.js). Se manca o non si legge, l'auto resta a colori pieni */
      let img=null; if(info.livrea) try{ const r=await fetch(new URL(k+'/'+info.livrea,CARTELLA),{cache:'no-cache'}); if(r.ok) img=await createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'}); }catch(e){ console.warn('livrea di «'+k+'» non letta:',e.message); }
      if(!parti.vernice||!info.assi_x||!info.ruote) throw new Error('file incompleti');
      /* la meccanica: quella scritta per lei in parametri.js; senza scheda, quella della Classica (si vede nei cursori, e il pannello lo dice) */
      const S=SCHEDE_IMPORTATE[info.scheda]||{name:info.nome||k,detto:'Auto importata senza scheda: la meccanica è quella della Classica, finché non le si scrive la sua (SCHEDE_IMPORTATE in parametri.js).',T:1.5,set:{...CARS.classica.set},col:'#c9ccd1',acc:'#16171a',sh:0.55,cabH:0.45};
      const F=misure(parti,info);
      IMPORTATE[k]={parti,info,img};
      /* L = passo del modello salvato: la fisica gira col passo che si vede. T = carreggiata vera della scheda (quella disegnata è più larga: ruote × il moltiplicatore) */
      /* il nome scelto nel banco vale in pista e nel Garage; se è più lungo di 16 lettere, il pulsante mostra solo la prima parola */
      const nome=info.nome||S.nome||S.name, corto=nome.length>16?nome.split(' ')[0]:nome;
      /* FISICA VERA, ASPETTO CARICATURALE (Lorenzo, 21 dicembre 2026): passo L e carreggiata T della fisica sono quelli veri della scheda; Ldis è il passo DISEGNATO,
         quello del modello salvato nel banco, dove stanno ruote e passaruota a video. Sbalzi (ovF, ovR) misurati dal centro tra gli assi, così muso e coda della fisica
         (urti, ribaltamenti) stanno dove li vedi. Senza L nella scheda la fisica usa il passo disegnato */
      const L=S.L||+F.L.toFixed(3), lF=F.ovF+F.L/2, lR=F.ovR+F.L/2;
      CARS[k]={...S,...F,name:corto,nome,L,Ldis:+F.L.toFixed(3),ovF:+(lF-L/2).toFixed(3),ovR:+(lR-L/2).toFixed(3),T:S.T||1.5,importata:k,credito:info.credito||(info.crediti?{testo:info.crediti}:null),roof:S.roof||S.col};
      if(ASSETTI_SERIE[k]) metteSerie(k,ASSETTI_SERIE[k].valori);      /* l'assetto di serie salvato da Lorenzo, come per le auto speciali */
    }catch(e){ console.warn('auto importata «'+k+'» non caricata:',e.message); delete IMPORTATE[k]; }
  }
}
await carica();

/* CREDITI (licenza CC BY): chi ha fatto il modello, dove sta, la licenza, che è stato modificato. Il titolo originale e il testo completo stanno in CREDITI.md e in modello.json:
   in pista e nel Garage niente nomi di marche (regola del gioco), il link al modello originale c'è. Lo usano il Garage (menuauto.js) e il pannello Auto (interfaccia.js) */
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export function creditoHTML(c){ if(!c) return ''; if(!c.autore) return 'Carrozzeria da un modello 3D libero: '+esc(c.testo||'');
  const a=(u,t)=>u?`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`:esc(t);
  return `Carrozzeria da un modello 3D di ${a(c.profilo,c.autore)} (${a(c.modello,'modello originale')}), licenza ${a(c.licenza_url,c.licenza||'CC BY')}. Modificata: ${esc(c.modifiche||'proporzioni e passaruota')}.`; }

