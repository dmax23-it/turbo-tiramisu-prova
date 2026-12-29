/* L'ORDINE E IL CONTO: quello che menu e gara si passano, nel salvataggio del browser. Chiavi «tt.», le uniche che la gara lascia passare (avvio.js).
   ordine: modo, auto, pista, giri, avv, camp (tappa del campionato o null) · conto: com'è finita · imp: impostazioni · camp: campionato · record: miglior giro per pista e auto */
export function leggi(k,se=null){ try{ const v=JSON.parse(localStorage.getItem('tt.'+k)||'null'); return v&&typeof v==='object'?v:se; }catch(_){ return se; } }
export function scrivi(k,v){ try{ v===null?localStorage.removeItem('tt.'+k):localStorage.setItem('tt.'+k,JSON.stringify(v)); return true; }catch(_){ return false; } }
export const CRUSCOTTI=['lancetta','segmenti','bacheca'];      // nelle impostazioni è salvato il posto in questa fila: 1 = Segmenti, anche per chi non ha mai scelto
/* le impostazioni di partenza sono i valori DI SERIE del gioco: aprire i menu non cambia la guida */
export const TARGHETTE=['nastro','smalto','etichetta','spenti'];      // come sopra: 0 = Nastro, di serie; spenti = nessun nome sopra le auto (Lorenzo, 29 dicembre 2026)
export const IMP_SERIE={tc:60,esc:0,contro:60,rete:100,riav:3,abs:1,cambio:0,volume:90,rivali:100,vento:0,muto:0,linea:1,marcia:1,fantasma:1,limite:1,qualita:0,cruscotto:1,nomi:0};
export const TAPPE=[['originale',3],['toscana',2],['scala',2],['serpente',2],['acquarossa',1]], PUNTI=[25,18,15,12,10,8], IO='Tu';
export const campNuovo=()=>({tappa:0,punti:{},esiti:[]});
/* somma i punti di una tappa finita. La tappa si controlla: ricaricando la pagina del conto non si contano due volte */
export function segnaTappa(conto){ const c=leggi('camp',campNuovo()); if(conto.camp!==c.tappa||conto.modo!=='gara') return c; conto.righe.forEach((r,i)=>{ const n=r.io?IO:r.nome; c.punti[n]=(c.punti[n]||0)+(PUNTI[i]||0); }); c.esiti.push(conto.pos); c.tappa++; scrivi('camp',c); return c; }
