/* CHE TEMPO FA: otto tempi descritti con gli stessi numeri (così si passa dall'uno all'altro sfumando), fase della luna, ore del sole, meteo vero.
   Niente disegno qui: solo conti. Il disegno sta in viva.js. */

/* nubi: quante nuvole · grigio: quanto il cielo perde colore e il sole si copre · luce: grigio chiaro (1) o scuro (0) · foschia: nebbia fitta · acqua: suolo bagnato
   gocce, neve, grandine: quanta ne cade · bianco: neve per terra · lampi · accesi: insegna e fari accesi anche di giorno */
const N={nubi:0,grigio:0,luce:.6,foschia:0,acqua:0,gocce:0,neve:0,grandine:0,bianco:0,lampi:0,accesi:0,vento:.15};
export const METEO={
 sereno:{...N}, nuvoloso:{...N,nubi:.5,grigio:.12,luce:.9}, coperto:{...N,nubi:1,grigio:.86,luce:.55},
 nebbia:{...N,grigio:.7,luce:.95,foschia:1,accesi:1,vento:0}, pioggia:{...N,nubi:1,grigio:.8,luce:.5,acqua:1,gocce:.75,accesi:1,vento:.25},
 temporale:{...N,nubi:1,grigio:.95,luce:.15,acqua:1,gocce:1.4,lampi:1,accesi:1,vento:.8}, neve:{...N,nubi:1,grigio:.72,luce:1,neve:1,bianco:1,foschia:.1,accesi:1,vento:.3},
 grandine:{...N,nubi:1,grigio:.88,luce:.35,acqua:.55,gocce:.3,grandine:1,accesi:1,vento:.4}};
export const NOMI={sereno:'Sereno',nuvoloso:'Nuvoloso',coperto:'Coperto',nebbia:'Nebbia',pioggia:'Pioggia',temporale:'Temporale',neve:'Neve',grandine:'Grandine'};

/* FASE DELLA LUNA. Da una luna nuova all'altra passano in media 29,53 giorni: si parte da una nuova nota (6 gennaio 2000, 18:14 UTC) e si contano i giri.
   È una media: rispetto al vero può sbagliare di circa mezza giornata, a occhio non si vede. Restituisce 0 = nuova, 0,25 = primo quarto, 0,5 = piena, 0,75 = ultimo quarto */
export const faseLuna=(d=new Date())=>{ const g=(d-Date.UTC(2000,0,6,18,14))/864e5/29.530588853; return g-Math.floor(g); };
export const quantaLuna=f=>(1-Math.cos(2*Math.PI*f))/2;      // parte illuminata, da 0 a 1
export const nomeLuna=f=>['nuova','crescente','al primo quarto','gibbosa crescente','piena','gibbosa calante',"all'ultimo quarto",'calante'][Math.round(f*8)%8];

/* ORE DEL SOLE, calcolate qui senza chiedere a nessuno. La data dà l'inclinazione della Terra, la latitudine la durata del giorno, longitudine e fuso a che ora è mezzogiorno.
   Senza posizione si usa il centro Italia (43 nord, 12 est), col fuso di chi gioca. Oltre il circolo polare può restare notte o giorno tutto il giorno: i conti reggono lo stesso */
export function oreSole(d=new Date(),lat=43,lon=null){ const n=Math.floor((d-new Date(d.getFullYear(),0,0))/864e5), R=Math.PI/180, b=2*Math.PI*(n-81)/364, decl=-23.44*Math.cos(2*Math.PI*(n+10)/365)*R, minuti=9.87*Math.sin(2*b)-7.53*Math.cos(b)-1.5*Math.sin(b);      /* minuti: il sole non è puntuale, in un anno anticipa o ritarda fino a un quarto d'ora */
  const c=(Math.sin(-.833*R)-Math.sin(lat*R)*Math.sin(decl))/(Math.cos(lat*R)*Math.cos(decl)), mezza=Math.acos(Math.max(-1,Math.min(1,c)))*12/Math.PI, inverno=Math.max(new Date(d.getFullYear(),0,1).getTimezoneOffset(),new Date(d.getFullYear(),6,1).getTimezoneOffset());
  const mezzodi=12-minuti/60+(lon==null?.2+(d.getTimezoneOffset()<inverno?1:0):-d.getTimezoneOffset()/60-lon/15); return {alba:mezzodi-mezza,tramonto:mezzodi+mezza}; }
export function momento(h,{alba,tramonto}){ return h<alba-.7||h>=tramonto+.9?'notte':h<alba+1.5?'alba':h<tramonto-1.7?'giorno':'tramonto'; }

/* A CASO: per chi non dà la posizione. La neve solo nei mesi freddi, il bel tempo più spesso di tutto */
export function aCaso(d=new Date()){ const m=d.getMonth(), freddo=m<2||m===11, caldo=m>4&&m<9, L=[['sereno',40],['nuvoloso',20],['coperto',10],['pioggia',12],['nebbia',caldo?0:8],['temporale',caldo?9:3],['neve',freddo?8:0],['grandine',caldo?2:1]];
  let r=Math.random()*L.reduce((s,x)=>s+x[1],0); for(const [k,p] of L){ r-=p; if(r<0) return k; } return 'sereno'; }

/* METEO VERO: MET Norway, l'istituto meteorologico norvegese. Gratis anche per un gioco in vendita, dati CC BY 4.0 (da citare). Regole loro: https://docs.api.met.no/doc/TermsOfService
   Parte solo quando il giocatore lo sceglie e il browser gli chiede il permesso. Al servizio arriva la posizione arrotondata a un decimo di grado (circa 10 km):
   per sapere se piove basta, e non dice dove abiti. Noi non la salviamo; loro registrano indirizzo di rete e coordinate arrotondate.
   Non si richiede prima della scadenza che scrivono nella risposta: ci pensa la memoria del browser. */
export function daSimbolo(s){      /* i loro nomi (clearsky_day, lightrainshowers_night, heavysnowandthunder…) → uno dei nostri otto, con quanta forza. La grandine non la segnalano: resta da scegliere a mano o a caso */
  const forza=s.startsWith('light')?.5:s.startsWith('heavy')?1.35:.95; if(s.includes('thunder')) return ['temporale',forza]; if(s.includes('snow')||s.includes('sleet')) return ['neve',forza]; if(s.includes('rain')) return ['pioggia',forza];
  if(s.startsWith('fog')) return ['nebbia',1]; if(s.startsWith('partlycloudy')) return ['nuvoloso',1]; if(s.startsWith('cloudy')) return ['coperto',1]; return ['sereno',1]; }
export async function meteoA(lat,lon){ const la=+lat.toFixed(1), lo=+lon.toFixed(1), r=await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${la}&lon=${lo}`,{signal:AbortSignal.timeout(8000)});
  if(!r.ok) throw new Error('il servizio meteo ha risposto '+r.status); const L=(await r.json()).properties.timeseries, ora=Date.now(), t=L.filter(x=>new Date(x.time)<=ora).pop()||L[0], q=t.data.next_1_hours||t.data.next_6_hours, [tempo,forza]=daSimbolo(q.summary.symbol_code);
  return {tempo,forza,vento:Math.min(1,t.data.instant.details.wind_speed/14),dove:[la,lo],sole:oreSole(new Date(),la,lo),sud:la<0}; }
export const doveSono=()=>new Promise((si,no)=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>si([p.coords.latitude,p.coords.longitude]),e=>no(new Error(!isSecureContext?'il browser dà la posizione solo alle pagine https':e.code===1?'permesso non dato':'posizione non trovata')),{timeout:10000,maximumAge:36e5}):no(new Error('questo browser non dà la posizione')));
