/* IL REGISTRATORE DI CASSA FUNZIONA (Lorenzo, 25 dicembre 2026: «potremmo fare anche i tasti cliccabili che fanno succedere qualcosa, e qualche easter egg»).
   È un gioco: non tocca gare, tempi né impostazioni, e nessun tasto porta fuori dalla pagina. I numeri battono i prezzi, i reparti li mettono sul conto, TOTALE somma e apre il cassetto.
   Qui c'è solo la testa: dice cosa scrivere sul display e quale effetto far partire; schermi.js lo mostra. L'elenco delle sorprese sta in Personaggi/LEGGIMI.md, non sullo schermo. */
const PIATTI={'PRIMI':[900,'Rigatoni al battistrada','Gnocchi sgommati','Penne in sottosterzo'],'SECONDI':[1400,'Brasato in staccata','Pollo ai cavalli','Filetto di guard-rail'],'CONTORNI':[450,'Patate in testacoda','Insalata di curve'],'DOLCI':[500,'Tiramisù turbo','Torta ultimo giro'],'VINO':[600,'Rosso di serbatoio','Bianco da box'],'CAFFÈ':[130,'Caffè a 8000 giri','Corretto in pista']};
const PLU={'72':['BRUNO','deve ancora 14 caffè'],'99':['TITO','CLAMOROSO: paga lui!'],'7':['NINA','prende il solito: tutto'],'110':['CON LODE','la commissione ha fame'],'1234':['FANTASIA: 0','un altro codice, su'],'0':['ZERO','come i giri di Al Muretto'],'2512':['BUON NATALE','panettone incluso','neve'],'33':['TRENTATRÉ','respiri. Tossisca.'],'404':['PIATTO ASSENTE','lo chef è ai box']};
export const euro=c=>(c<0?'-':'')+(Math.abs(c)/100).toFixed(2).replace('.',',');
export function registro(){ let cifre='', conto=[], per=1, usi=0, bloccata=false, offerto=false, sberle=0, mosche=0; const giro={}, tot=()=>conto.reduce((a,x)=>a+x,0), prossimo=(k,L)=>L[(giro[k]=(giro[k]??-1)+1)%L.length];
  const prezzo=()=>{ if(!cifre) return null; const [a,b]=cifre.split(','); return b===undefined?+a:(+a||0)*100+ +(b+'00').slice(0,2); }, pulito=()=>{ cifre=''; per=1; }, d=(su,giu='',fx='')=>({su,giu,fx}), metti=x=>{ conto.push(x); pulito(); };
  function premi(t){ if(bloccata){ if(t!=='C') return d('BLOCCATA','schiaffo a destra','no'); bloccata=false; }
    if(t!=='C'&&++usi%34===0){ bloccata=true; return d('BLOCCATA','schiaffo a destra','no'); }
    if(/^\d+$|^,$/.test(t)){ if(t===','&&cifre.includes(',')||cifre.length>6) return d(cifre,'troppi zeri, magari','no'); cifre=t===','?(cifre||'0')+',':(cifre==='0'?'':cifre)+t; if(cifre==='00') cifre='0'; return d(cifre,per>1?per+' ×':conto.length?'conto '+euro(tot()):''); }
    const p=prezzo(), rep=Object.keys(PIATTI).find(k=>t.includes(k)); if(rep){ const [base,...nomi]=PIATTI[rep], x=(p??base)*per, n=per; metti(x); return d(euro(x),(n>1?n+' × ':'')+prossimo(rep,nomi)); }
    switch(t.replace(/ CONTANTI$/,'')){
      case 'C': pulito(); conto=[]; return d(null);
      case '×': per=Math.max(1,Math.min(99,Math.round(cifre.includes(',')?p/100:p||2))); cifre=''; return d(per+' ×','quanto fa, dillo tu');
      case 'PREZZO': if(!p) return d('PREZZO','prima il numero','no'); { const x=p*per; metti(x); return d(euro(x),'piatto misterioso'); }
      case 'STORNO': case 'ANNULLA RIGA': pulito(); if(!conto.length) return d('STORNO','non c’è niente da stornare','no'); conto.pop(); return d(euro(tot()),t==='STORNO'?'chi sbaglia, storna':'riga mai esistita');
      case 'RESO': metti(-(p||500)); return d(euro(conto.at(-1)),'reso: era già morsicato');
      case 'SCONTO %': { const q=Math.min(100,p&&!cifre.includes(',')?p:10), x=-Math.round(tot()*q/100); metti(x); return d('-'+q+' %','resta '+euro(tot())); }
      case 'COPERTO': metti(250); return d('2,50','coperto, anche col sole');
      case 'SUB TOTALE': pulito(); return d(euro(tot()),conto.length+(conto.length===1?' riga':' righe')+' finora');
      case 'TOTALE': { if(p!==null) conto.push(p*per); const x=tot(); if(cifre==='54321'){ pulito(); conto=[]; return d('VIA!','semaforo spento','festa'); } pulito(); const era=conto.length; conto=[]; return era?d(euro(x),x>10000?'accettiamo anche l’auto':x<0?'le dobbiamo dei soldi':'grazie e a mai più','cassa'):d('0,00','più mancia','cassa'); }
      case 'CARTE': return d('CARTE','il POS è fermo ai box','no');
      case 'PLU': { const s=PLU[cifre], n=cifre; pulito(); return s?d(...s):d('PLU '+(n||'?'),n?'esiste, ma è finito':'prima un codice'); }
      case 'FATTURA': return d('FATTURA','torni con la partita IVA');
      case 'TAVOLO': { const n=cifre||'4'; pulito(); return d('TAVOLO '+n,prossimo('tav',['vista paddock','quello che balla','vicino al bagno'])); }
      case 'CARTA ↑': return d('CARTA','avanza, come le scuse','carta');
      case 'CASSETTO': case 'APRE CASSETTO': return d('CASSETTO','si guarda e non si tocca','cassetto');
      case 'MOSCA NEL PIATTO': return ++mosche>1&&mosche%4===0?d('ALTRA MOSCA?','è la specialità','mosca'):d('+ MOSCA','proteine, senza extra','mosca');
      case 'CLIENTE SIMPATICO': metti(-1); return d('-0,01','sconto simpatia');
      case 'CONTO SALATO': { const x=tot()||890; conto=[x*10]; pulito(); return d(euro(x*10),'un pizzico di zeri','sale'); }
      case 'SCONTO SUOCERA': { const x=Math.round((tot()||1000)*.2); metti(x); return d('+20 %','sconto suocera'); }
      case 'PAGA LUI': pulito(); conto=[]; return d('PAGA LUI',prossimo('lui',['Bruno, che non lo sa','quello che è uscito','Al Muretto: rifiuta']));
      case 'OFFRE LA CASA': pulito(); conto=[]; if(offerto) return d('LA CASA','ha finito i soldi','no'); offerto=true; return d('0,00','offre la casa. Una volta');
      case 'HA FATTO SCARPETTA': return d('SCARPETTA','piatto già lavato','scarpetta'); }
    return d(t,''); }
  function schiaffo(){ sberle++; if(bloccata){ bloccata=false; return d('GRAZIE','ora va','schiaffo'); } return d(...[['AHIA','non ero bloccata'],['ANCORA?','chiamo la suocera'],['ECCO I SOLDI','ma basta','cassa']][(sberle-1)%3].concat('').slice(0,2),sberle%3?'schiaffo':'schiaffo cassa'); }
  return { premi, schiaffo, get bloccata(){ return bloccata; } }; }
