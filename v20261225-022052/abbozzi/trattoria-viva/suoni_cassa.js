/* I SUONI DELLA CASSA (Lorenzo, 25 dicembre 2026: «dei bei click analogici e cicciosi»). Nessun file: ogni colpo è fatto di quattro strati, come in una tastiera a molle vera:
   il fondo corsa (un colpo basso che scende di tono), la plastica (rumore filtrato, brevissimo), la molla (due note metalliche appena accennate) e, dopo un attimo, il tasto che torna su.
   Ogni colpo esce un filo diverso, sennò sembra una mitragliatrice. Attacchi e code sono curve: niente clic digitali. Si prova con tests/cassa.py */
let rum=null; const rumore=ac=>{ if(rum?.sampleRate===ac.sampleRate) return rum; rum=ac.createBuffer(1,ac.sampleRate,ac.sampleRate); const d=rum.getChannelData(0); let s=7; for(let i=0;i<d.length;i++) d[i]=(s=s*16807%2147483647)/1073741823.5-1; return rum; };
export function suono(ac,uscita,che,v=1,t=ac.currentTime+.005){ const q=()=>1+(Math.random()-.5)*.12;
  const busta=(a,at,d,t0)=>{ const g=ac.createGain(); g.gain.setValueAtTime(0,t0); g.gain.linearRampToValueAtTime(a*v,t0+at); g.gain.setTargetAtTime(0,t0+at,d); g.connect(uscita); return g; };
  const nota=(f,a,d,{f2=f,tipo='sine',at=.002,dopo=0}={})=>{ const t0=t+dopo, o=ac.createOscillator(), g=busta(a,at,d,t0); o.type=tipo; o.frequency.setValueAtTime(f,t0); if(f2!==f) o.frequency.exponentialRampToValueAtTime(f2,t0+d*2.2); o.connect(g); o.start(t0); o.stop(t0+at+d*9); };
  const fruscio=(f,larg,a,d,{at=.0012,dopo=0,tipo='bandpass'}={})=>{ const t0=t+dopo, n=ac.createBufferSource(), b=ac.createBiquadFilter(); n.buffer=rumore(ac); n.loop=true; b.type=tipo; b.frequency.value=f; b.Q.value=larg; n.connect(b).connect(busta(a,at,d,t0)); n.start(t0,Math.random()*.8); n.stop(t0+at+d*9); };
  const colpo=(peso,dopo=0,forza=1)=>{ const k=q(); nota(210/peso*k,.50*forza,.020*peso,{f2:78/peso,dopo}); nota(118/peso*k,.26*forza,.032*peso,{f2:62/peso,dopo:dopo+.003}); fruscio(1500/peso*k,1.1,.50*forza,.0065*peso,{dopo}); fruscio(3900*k,1.6,.20*forza,.0035,{dopo}); nota(2350*k,.022*forza,.022,{dopo:dopo+.004}); nota(3710*k,.012*forza,.015,{dopo:dopo+.004}); };
  const torna=(dopo,forza=1)=>{ const k=q(); nota(330*k,.13*forza,.011,{f2:210,dopo}); fruscio(2500*k,1.3,.20*forza,.0045,{dopo}); }, scivola=(dopo,d)=>{ fruscio(420,.8,.20,d*.35,{at:d*.4,dopo}); fruscio(1700,.9,.045,d*.3,{at:d*.4,dopo}); }, campana=dopo=>{ for(const [f,a,d] of [[2093,.15,.30],[2107,.07,.26],[4180,.06,.16],[5640,.035,.09],[8320,.014,.04]]) nota(f,a,d,{dopo,at:.0015}); };
  if(che==='tic'){ colpo(1); torna(.085+Math.random()*.02); }
  else if(che==='grosso'){ colpo(1.45,0,1.05); torna(.12,1.2); }
  else if(che==='cassa'){ colpo(1.3); colpo(1.7,.075,.9); campana(.11); scivola(.13,.20); colpo(2,.36,.7); for(let i=0;i<5;i++) nota((3300+i*430)*q(),.022,.03,{dopo:.37+i*.028*q()}); }
  else if(che==='cassetto'){ colpo(1.2); scivola(.06,.20); colpo(2,.29,.75); for(let i=0;i<4;i++) nota((3500+i*510)*q(),.018,.028,{dopo:.30+i*.03*q()}); }
  else if(che==='no'){ colpo(1); nota(155,.16,.045,{tipo:'triangle',dopo:.05,at:.006}); nota(116,.16,.06,{tipo:'triangle',dopo:.17,at:.006}); }
  else if(che==='schiaffo'){ nota(130,.62,.05,{f2:48}); fruscio(900,.7,.55,.016); fruscio(260,.8,.30,.05); for(let i=0;i<7;i++) nota((2600+i*390)*q(),.024,.035,{dopo:.03+i*.035*q()}); }
  else if(che==='carta') for(let i=0;i<8;i++) fruscio(2100+(i%2)*500,2.2,.20,.010,{dopo:i*.052,at:.003});
  else if(che==='mosca') for(let i=0;i<3;i++){ nota((196+i*14)*q(),.030,.10,{tipo:'sawtooth',f2:172+i*20,dopo:i*.26,at:.07}); nota((392+i*20)*q(),.014,.09,{tipo:'sawtooth',f2:350,dopo:i*.26,at:.07}); } }
