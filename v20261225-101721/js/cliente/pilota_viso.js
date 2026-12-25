/* OCCHI, NASI E OCCHIALI. Ogni pezzo è disegnato una volta sola in piccolo (raggio 1, davanti = +z); il generatore poi lo appoggia, lo gira e lo ingrandisce. */
import * as T from '../../vendor/three.module.js'; import { C, due } from './pilota_figure.js';
const PI=Math.PI, scura=(c,m)=>new T.Color(c).multiplyScalar(m).getHex();
const giro=(n,f)=>Array.from({length:n},(_,i)=>f(i/n*2*PI)), cerchio=(n=14,a=1,b=a)=>giro(n,t=>[Math.cos(t)*a,Math.sin(t)*b]), stella=(r=.45)=>giro(10,t=>{ const k=Math.round(t/PI*5)%2?r:1; return [Math.sin(t)*k,Math.cos(t)*k]; }), cuore=[[0,-1],[.62,-.38],[.98,.12],[.92,.58],[.58,.80],[.22,.72],[0,.42],[-.22,.72],[-.58,.80],[-.92,.58],[-.98,.12],[-.62,-.38]];
/* OCCHI: per ognuno mezza larghezza e mezza altezza, che servono a ciglia, sopracciglia e occhiali */
export const OCCHI={ spalancati:[1.15,1.15], normali:[1,.95], assonnati:[1,1], furbi:[1.05,.6], 'a mandorla':[1.25,.68], puntini:[.42,.52], felici:[.85,.6], chiusi:[.85,.4], strabici:[1.1,1.1], spiritati:[1.3,1.3], 'da gatto':[1.1,.95], 'uno sì e uno no':[1.3,1.3], 'a cuore':[1.1,1], 'a stella':[1.2,1.15], 'a croce':[.85,.85], ipnotizzati:[1.1,1.1], bottoni:[.95,.95], ciclope:[1.55,1.5], 'tre occhi':[1,1], 'uova fritte':[1.35,1.15], olive:[.95,.95] };
/* q = -1 occhio a sinistra di chi guarda, +1 a destra, 0 quello in mezzo */
export function occhioTipo(F,tipo,q,iride,palp){
  const bulbo=(a=1,b=1,c=C.bianco,z=-.15)=>F.palla(c,[0,0,z],[a,b,.65],12,8);
  /* pupilla: iride colorata, buco nero e puntino di luce. Con l'iride nera resta il disegno di prima */
  const pup=(x=0,y=0,r=.40,z=.43)=>{ const nera=iride===C.nero; F.palla(iride,[x,y,z],[r,r*1.08,.25],10,6); if(!nera) F.palla(C.nero,[x,y,z+.10],[r*.55,r*.6,.19],7,5); F.palla(C.bianco,[x-r*.32,y+r*.38,z+.21],[r*.20,r*.20,.07],5,4); };
  const lid=(a,b,su,giu)=>{ F.toppa(palp,[0,0,-.15],[a*1.08,b*1.08,.78],[-95,95],[su,90],9,4); if(giu!==undefined) F.toppa(palp,[0,0,-.15],[a*1.08,b*1.08,.78],[-95,95],[-90,giu],9,3); };
  if(tipo==='spalancati'){ bulbo(1.15,1.15); pup(0,0,.44); }
  else if(tipo==='normali'){ bulbo(1,.95); pup(0,-.04,.48); lid(1,.95,34); }
  else if(tipo==='assonnati'){ bulbo(); pup(0,-.25,.40); lid(1,1,2); }
  else if(tipo==='furbi'){ bulbo(1.05,1.05); pup(-q*.18,0,.42); lid(1.05,1.05,16,-24); }
  else if(tipo==='a mandorla'){ bulbo(1.25,.68); pup(0,0,.50); lid(1.25,.68,42); }
  else if(tipo==='puntini'){ F.palla(iride,[0,0,.05],[.42,.52,.30],9,6); F.palla(C.bianco,[-.13,.18,.31],[.11,.11,.05],5,4); }
  else if(tipo==='felici'||tipo==='chiusi'){ const s=tipo==='felici'?1:-1; F.serpe(C.nero,Array.from({length:9},(_,i)=>{ const t=-1+i/4; return [t*.85,s*(.42-.80*t*t),.16-.16*t*t,.15-.06*t*t]; }),6,[0,0,1]); }
  else if(tipo==='strabici'){ bulbo(1.1,1.1); pup(-q*.46,-.10,.36,.38); }
  else if(tipo==='spiritati'){ bulbo(1.3,1.3); pup(0,0,.20,.44); for(const a of [.5,1.5,2.7,3.6,4.6,5.7]) F.serpe(C.rosso,[[Math.cos(a)*1.12,Math.sin(a)*1.12,.20,.045],[Math.cos(a+.16)*.86,Math.sin(a+.16)*.86,.36,.035],[Math.cos(a)*.58,Math.sin(a)*.58,.45,.012]],4,[0,0,1]); }
  else if(tipo==='da gatto'){ bulbo(1.1,.95,iride===C.nero?0xd6c22e:iride); F.palla(C.nero,[0,0,.42],[.17,.70,.16],7,7); F.palla(C.bianco,[-.32,.32,.40],[.12,.12,.07],5,4); }
  else if(tipo==='uno sì e uno no'){ const k=q<0?1.35:.68; F.palla(C.bianco,[0,0,-.15],[k,k,.65],12,8); pup(0,0,k*.36,.43); }
  else if(tipo==='a cuore') F.sagoma(C.rosso,cuore.map(([x,y])=>[x,y+.08]),.26,{p:[0,0,0]},.08);
  else if(tipo==='a stella') F.sagoma(0xffc21f,stella(.48).map(([x,y])=>[x*1.15,y*1.15]),.24,{p:[0,0,0]},.05);
  else if(tipo==='a croce') due(s=>F.scatola(C.nero,[0,0,.16],[2,.34,.26],[0,0,s*PI/4]));
  else if(tipo==='ipnotizzati'){ bulbo(1.1,1.1); F.serpe(iride,Array.from({length:22},(_,i)=>{ const t=i/21, a=t*PI*4.6*(q||1), r=.06+.86*t; return [Math.cos(a)*r,Math.sin(a)*r,-.15+.65*Math.sqrt(1-(r/1.1)**2)+.03,.075]; }),4,[0,0,1]); }
  else if(tipo==='bottoni'){ F.cil(iride,[0,0,.10],.95,.95,.22,14,[PI/2,0,0]); F.metti(new T.TorusGeometry(.82,.11,5,14),scura(iride===C.nero?0x55504e:iride,.72),{p:[0,0,.22]}); for(const x of [-.24,.24]) for(const y of [-.24,.24]) F.cil(C.masc,[x,y,.215],.12,.12,.03,6,[PI/2,0,0]); }
  else if(tipo==='ciclope'){ bulbo(1.55,1.5); pup(0,-.05,.66,.36); lid(1.55,1.5,38); }
  else if(tipo==='tre occhi'){ bulbo(); pup(0,0,.42); }
  else if(tipo==='uova fritte'){ F.metti(new T.CylinderGeometry(1.05,1.15,.20,11),C.bianco,{p:[0,0,.06],r:[PI/2,0,0]}); for(const [x,y,r] of [[-q*.75-.1,-.42,.48],[.70,.38,.45],[-.25,.72,.42]]) F.palla(C.bianco,[x,y,.05],[r,r,.12],8,5); F.palla(0xffb81f,[0,0,.16],[.58,.58,.42],10,7); F.palla(C.nero,[0,-.03,.50],[.20,.22,.12],6,5); }
  else if(tipo==='olive'){ F.palla(0x8ea23a,[0,0,0],[.95,.95,.62],11,8); F.palla(C.nero,[0,0,.46],[.44,.44,.20],8,5); F.palla(C.rosso,[0,0,.54],[.33,.33,.20],8,5); }
}
/* NASI: n = grandezza, sta all'altezza y con la pelle a z */
export const NASI=['normale','palla','bottone','patata','punta',"all'insù",'aquilino','largo','lungo','carota','peperoncino','melanzana','pomodoro','grugno','becco','proboscide','bugiardo','niente'];
export function nasoTipo(F,N,y,z,n,k,pelle){ const scuro=scura(pelle,.80), G=(pos,s=n)=>pos.map((v,i)=>v*s+(i===1?y:i===2?z:0)), palla=(c,p,s,a=8,b=6)=>F.palla(c,G(p),s.map(v=>v*n),a,b), serpe=(c,P,m=7,l=1)=>F.serpe(c,P.map(([a,b,d,r])=>[...G([a,b,d]),r*n]),m,[1,0,0],l), narici=(x,py,pz,r=.022)=>due(q=>palla(scura(pelle,.42),[q*x,py,pz],[r,r*.8,r*.8],5,4));
  if(N==='normale'){ const c=scura(pelle,.88); serpe(c,[[0,.17,-.03,.030],[0,.08,.035,.042],[0,-.01,.080,.060],[0,-.055,.070,.045]],7); due(q=>palla(c,[q*.062,-.045,.025],[.042,.036,.050],7,5)); narici(.036,-.082,.055,.017); }
  else if(N==='palla') palla(scuro,[0,0,.05],[.115,.11,.13],9,7);
  else if(N==='bottone') palla(scuro,[0,0,.015],[.062,.055,.055]);
  else if(N==='patata'){ palla(scuro,[0,-.01,.07],[.125,.115,.125],8,6); due(q=>palla(scuro,[q*.105,-.045,.03],[.075,.065,.075],7,5)); palla(scura(pelle,.62),[.05,.055,.165],[.022,.022,.016],5,4); narici(.055,-.11,.085); }
  else if(N==='punta') F.metti(new T.ConeGeometry(.10*Math.sqrt(n),.34*n,6),scuro,{p:[0,y,z+.12*n],r:[1.5,0,0]});
  else if(N==="all'insù"){ serpe(scuro,[[0,.10,-.03,.035],[0,.01,.05,.055],[0,.03,.13,.062],[0,.075,.175,.040]],7); narici(.030,-.015,.165,.020); }
  else if(N==='aquilino'){ serpe(scuro,[[0,.20,-.04,.036],[0,.13,.10,.052],[0,.04,.165,.055],[0,-.07,.170,.050],[0,-.13,.125,.026]],7); due(q=>palla(scuro,[q*.055,-.055,.05],[.038,.036,.06],6,5)); }
  else if(N==='largo'){ palla(scuro,[0,0,.03],[.19,.065,.075],10,6); narici(.09,-.03,.085,.028); }
  else if(N==='lungo') F.anelli(scuro,[[0,.075*k,.07*k],[.20*n,.09*n,.085*n],[.36*n,.11*n,.105*n],[.44*n,.05*n,.05*n]],8,1,{p:[0,y+.05,z-.05],r:[1.9,0,0]});
  else if(N==='carota'){ F.metti(new T.ConeGeometry(.085*n,.55*n,7),0xff7a1f,{p:[0,y,z+.24*n],r:[1.55,0,0]}); for(const t of [.12,.26]) F.cil(0xc9560f,[0,y,z+t*n],.085*n*(1-t/.55)+.006,.085*n*(1-t/.55)+.008,.012*n,7,[1.55,0,0]); }
  else if(N==='peperoncino'){ serpe(0x4f8a35,[[0,.03,-.03,.05],[0,.02,.04,.075],[0,.01,.07,.06]],7); serpe(C.rosso,[[0,.01,.05,.070],[0,-.02,.18,.072],[0,-.10,.29,.055],[0,-.21,.34,.030],[0,-.28,.33,.006]],7); }
  else if(N==='melanzana'){ serpe(0x4f8a35,[[0,.05,-.03,.06],[0,.03,.05,.085],[0,.0,.08,.07]],7); serpe(0x5a2f7e,[[0,.02,.05,.070],[0,-.05,.13,.085],[0,-.17,.17,.115],[0,-.28,.17,.105],[0,-.35,.16,.040]],8); }
  else if(N==='pomodoro'){ palla(C.rosso,[0,0,.10],[.15,.135,.145],10,7); for(let i=0;i<5;i++){ const a=i/5*2*PI; palla(0x3f8a45,[Math.sin(a)*.045,.128,.10+Math.cos(a)*.045],[.030+.03*Math.abs(Math.sin(a)),.010,.030+.03*Math.abs(Math.cos(a))],5,3); } F.cil(0x3f8a45,G([0,.15,.10]),.010*n,.014*n,.05*n,5); }
  else if(N==='grugno'){ F.cil(scuro,[0,y,z+.05*n],.15*n,.17*n,.16*n,10,[PI/2,0,0]); due(q=>F.palla(C.nero,[q*.055*n,y,z+.13*n],[.026*n,.042*n,.012*n],6,4)); }
  else if(N==='becco'){ F.metti(new T.ConeGeometry(.12*n,.32*n,6),0xffa31f,{p:G([0,.015,.12]),r:[PI/2+.14,0,0],s:[1,1,.62]}); F.metti(new T.ConeGeometry(.095*n,.22*n,6),0xd97a10,{p:G([0,-.055,.08]),r:[PI/2+.05,0,0],s:[1,1,.45]}); }
  else if(N==='proboscide'){ const P=[[0,.06,-.04,.085],[0,.0,.12,.088],[0,-.13,.22,.078],[0,-.28,.24,.068],[0,-.40,.30,.060],[0,-.42,.42,.058],[0,-.36,.50,.062]]; serpe(scuro,P,8); due(q=>palla(scura(pelle,.42),[q*.024,-.335,.535],[.015,.018,.012],5,4)); }
  else if(N==='bugiardo'){ F.cil(0xc98d52,G([0,.02,.33]),.032*n,.045*n,.72*n,7,[PI/2-.10,0,0]); serpe(0x3f8a45,[[0,.05,.50,.010],[0,.13,.53,.010]],4); palla(0x5aa84a,[.035,.165,.53],[.055,.028,.012],6,4); }
}
/* OCCHIALI: misure prese sugli occhi scelti, così calzano a tutti. X = centro lente, R = raggio lente, z = piano della montatura */
export const OCCHIALI=['niente','tondi','da vista','fondi di bottiglia','da lettura','da gatta','da sole','a goccia','a cuore','a stella','3D','monocolo','benda','da pilota','da sub','ciambelle','cetrioli','salame','anguria','arance'];
export function occhialiTipo(F,W,{lati,X,R,y,z,rx,ry,rz,A,guscio}){
  const el=(n,t)=>giro(18,a=>{ const f=v=>Math.sign(v)*Math.abs(v)**t; return [f(Math.cos(a))*n,f(Math.sin(a))]; }), FORME={tondo:cerchio(16),quadro:el(1.1,.55).map(([x,v])=>[x,v*.80]),goccia:giro(16,a=>[Math.cos(a)*(1.08-.16*Math.max(0,-Math.sin(a)))+.10*Math.max(0,-Math.sin(a)),Math.sin(a)*(Math.sin(a)>0?.72:1.05)]),gatta:giro(16,a=>{ const c=Math.cos(a),s=Math.sin(a); return [c*1.05+(c>0&&s>0?.40*c*s*2:0),s*.70+(c>0&&s>0?.42*c*s*2:0)]; }),cuore,stella:stella(.56).map(([x,v])=>[x*1.25,v*1.25]),mezza:[...Array.from({length:10},(_,i)=>{ const a=PI+i/9*PI; return [Math.cos(a)*1.05,Math.sin(a)*.85]; })]};
  const metti=(s,g,c)=>{ F.metti(g,c,{p:[(lati.length>1||s)?s*X:0,y,z],s:[R,R,R]}); };
  /* montatura bucata: si vede l'occhio dentro; con la lente piena no */
  const anello=(s,f,c,b=.80,sp=.20,dy=0)=>{ const P=FORME[f].map(([x,v])=>[x*(s||1),v+dy]), m=P.reduce((a,v)=>[a[0]+v[0]/P.length,a[1]+v[1]/P.length],[0,0]), S=new T.Shape(P.map(v=>new T.Vector2(...v))); S.holes.push(new T.Path(P.map(v=>new T.Vector2(m[0]+(v[0]-m[0])*b,m[1]+(v[1]-m[1])*b)))); metti(s,new T.ExtrudeGeometry(S,{depth:sp,bevelEnabled:false}),c); };
  const lente=(s,f,c,k=.86,sp=.12)=>metti(s,new T.ExtrudeGeometry(new T.Shape(FORME[f].map(([x,v])=>new T.Vector2(x*(s||1)*k,v*k))),{depth:sp,bevelEnabled:false}),c), riflesso=(s,h=.30)=>F.scatola(0x9a94a4,[s*X-R*.12,y+R*h,z+R*.135],[R*.62,R*.11,R*.02],[0,0,.55]);
  const ponte=(c,h=.12,d=.09)=>{ if(lati.length>1){ const l=Math.max(.03,(X-R*.96)*2); F.scatola(c,[0,y+R*h,z+R*.10],[l,R*d*2,R*.18]); } }, stanghe=(c,h=.10,d=.055)=>due(s=>{ const x=(lati.length>1?X:0)+R*1.0, e=rx*1.05; F.serpe(c,[[s*x,y+R*h,z+R*.08,R*d],[s*Math.max(x,e),y+R*h,Math.min(z,rz*.45),R*d],[s*e,y+R*h*.5,-rz*.05,R*d]],4,[0,1,0],1.5); });
  const su=(f)=>{ for(const s of lati) f(s); };
  if(W==='tondi'){ su(s=>anello(s,'tondo',C.oro,.84)); ponte(C.oro); stanghe(C.oro,.1,.045); }
  else if(W==='da vista'){ su(s=>anello(s,'quadro',C.nero,.78)); ponte(C.nero); stanghe(C.nero); }
  else if(W==='fondi di bottiglia'){ su(s=>{ anello(s,'tondo',C.nero,.76,.34); for(const [r,g] of [[.70,.10],[.56,.05]]) metti(s,new T.TorusGeometry(r,.028,4,14).translate(0,0,g+.12),0xbfe3ea); }); ponte(C.nero,.1,.13); stanghe(C.nero,.1,.08); }
  else if(W==='da lettura'){ su(s=>anello(s,'mezza',A,.76,.16,-.05)); ponte(A,-.12); stanghe(A,-.1,.045); }
  else if(W==='da gatta'){ su(s=>{ anello(s,'gatta',A,.74); if(s) for(const [a,b] of [[1.22,.88],[1.08,.70]]) F.palla(C.bianco,[s*(X+R*a*.98),y+R*b,z+R*.22],R*.07,5,4); }); ponte(A); stanghe(A,.35); }
  else if(W==='da sole'){ su(s=>{ anello(s,'quadro',C.nero,.86,.20); lente(s,'quadro',0x2a2436,.88); riflesso(s); }); ponte(C.nero,.3,.12); stanghe(C.nero,.2,.08); }
  else if(W==='a goccia'){ su(s=>{ anello(s,'goccia',C.oro,.90,.16); lente(s,'goccia',0x3a4a34,.91); riflesso(s,.2); }); ponte(C.oro,.45,.05); ponte(C.oro,.12,.05); stanghe(C.oro,.3,.04); }
  else if(W==='a cuore'){ su(s=>{ anello(s,'cuore',C.rosso,.82); lente(s,'cuore',0xff8fb0,.84); riflesso(s,.25); }); ponte(C.rosso); stanghe(C.rosso); }
  else if(W==='a stella'){ su(s=>{ anello(s,'stella',0xffc21f,.78); lente(s,'stella',0x4a2f7e,.80); riflesso(s,.15); }); ponte(0xffc21f); stanghe(0xffc21f); }
  else if(W==='3D'){ su(s=>{ anello(s,'quadro',C.bianco,.80); lente(s,'quadro',s>0?C.ciano:C.rosso,.82); riflesso(s,.2); }); ponte(C.bianco,.2,.14); stanghe(C.bianco,.2,.08); }
  else if(W==='monocolo'){ const s=lati.at(-1); anello(s,'tondo',C.oro,.82,.24); F.serpe(C.oro,[[s*X+R*.75,y-R*.7,z+R*.1,R*.045],[s*X+R*1.25,y-R*1.8,z*.8,R*.045],[Math.min(rx*1.05,s*X+R*1.1),y-R*2.9,z*.35,R*.045]],4,[0,0,1]); }
  else if(W==='benda'){ const s=lati.at(-1); lente(s,'tondo',C.nero,1.12,.22); guscio(-180,180,13,5,1.075,C.nero); const x=s*X; F.serpe(C.nero,[[x-R*.7,y+R*.6,z+R*.04,R*.07],[0,y+R*.75,Math.max(z,rz*1.0),R*.07],[-rx*.75,ry*.12+y-ry*.1,rz*.72,R*.07]],4,[0,1,0],1.4); }
  else if(W==='da pilota'){ su(s=>{ anello(s,'tondo',C.legno,.74,.46); metti(s,new T.TorusGeometry(.80,.10,5,16).translate(0,0,.46),C.acciaio); }); ponte(C.legno,0,.16); guscio(-180,180,20,3,1.10,C.legno); }
  else if(W==='da sub'){ const w=(lati.length>1?X:0)+R*1.15, h=R*1.12, P=el(1,.6), S=new T.Shape(P.map(([a,b])=>new T.Vector2(a*w,b*h))); S.holes.push(new T.Path(P.map(([a,b])=>new T.Vector2(a*(w-R*.24),b*(h-R*.24))))); F.metti(new T.ExtrudeGeometry(S,{depth:R*.42,bevelEnabled:false}),0x2f7fd0,{p:[0,y,z+R*.22]}); guscio(-180,180,18,5,1.09,0x1f4f8a); const u=Math.max(w,rx)*1.10; F.tubo(C.neon,[[rx*.35,y-ry*.72,rz*1.02],[u*.95,y-ry*.55,rz*.45],[u*1.05,y+ry*.2,.02],[u*1.02,y+ry*1.35,-.04]],R*.17,7,12); F.cil(C.bianco,[u*1.02,y+ry*1.30,-.04],R*.20,R*.20,R*.30,7); }
  else if(W==='ciambelle'){ su(s=>{ metti(s,new T.TorusGeometry(.86,.36,7,14).scale(1,1,.75).translate(0,0,.10),0xd99a55); metti(s,new T.TorusGeometry(.86,.33,6,14).scale(1,1,.72).translate(0,0,.19),0xf28db8); const K=[0xffd23f,C.ciano,C.bianco,C.rosso]; for(let i=0;i<10;i++){ const a=i*2.4, r=i%2?.74:.98; F.scatola(K[i%4],[s*X+Math.cos(a)*r*R,y+Math.sin(a)*r*R,z+R*.43],[R*.20,R*.07,R*.06],[0,0,a*1.7]); } }); ponte(0xd99a55,0,.10); stanghe(0xd99a55,.05,.08); }
  else if(W==='cetrioli') su(s=>{ const q=(r,h,c)=>metti(s,new T.CylinderGeometry(r,r,h,14).rotateX(PI/2).translate(0,0,h/2),c); q(1.12,.20,0x3f7a35); q(1.0,.23,0xc9e29a); q(.62,.25,0xdff0bd); for(let i=0;i<7;i++){ const a=i/7*2*PI; F.palla(0xf6f3cf,[s*X+Math.cos(a)*R*.40,y+Math.sin(a)*R*.40,z+R*.25],[R*.11,R*.07,R*.04],5,4,[0,0,a]); } });
  else if(W==='salame') su(s=>{ metti(s,new T.CylinderGeometry(1.15,1.15,.18,14).rotateX(PI/2).translate(0,0,.09),0xe8d3bd); metti(s,new T.CylinderGeometry(1.05,1.05,.22,14).rotateX(PI/2).translate(0,0,.11),0xa8323a); for(const [a,r,g] of [[.3,.7,.13],[1.4,.5,.10],[2.3,.78,.12],[3.3,.45,.14],[4.2,.75,.11],[5.2,.6,.13],[0,.05,.10]]) F.palla(0xf4dfd0,[s*X+Math.cos(a)*r*R,y+Math.sin(a)*r*R,z+R*.22],[g*R,g*R*.8,R*.03],6,4); });
  else if(W==='anguria'){ su(s=>{ const f=(k,c,sp)=>metti(s,new T.ExtrudeGeometry(new T.Shape([...Array.from({length:12},(_,i)=>{ const a=PI+i/11*PI; return new T.Vector2(Math.cos(a)*k*1.2,.62+Math.sin(a)*k*1.38); })]),{depth:sp,bevelEnabled:false}),c); f(1.05,0x2f7a3a,.18); f(.93,0xe9f2c9,.20); f(.84,0xe8413c,.23); for(const [a,b] of [[-.55,.30],[0,.28],[.55,.30],[-.28,-.12],[.28,-.12]]) F.palla(C.nero,[s*X+a*R,y+b*R,z+R*.23],[R*.06,R*.10,R*.04],5,4); }); ponte(0x2f7a3a,.38,.05); stanghe(0x2f7a3a,.38); }
  else if(W==='arance') su(s=>{ const q=(r,h,c)=>metti(s,new T.CylinderGeometry(r,r,h,14).rotateX(PI/2).translate(0,0,h/2),c); q(1.12,.20,0xff8a1f); q(1.0,.22,0xfff0d0); for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI, u=.31, c=.16, S=new T.Shape([[Math.cos(a)*c,Math.sin(a)*c],[Math.cos(a-u)*.90,Math.sin(a-u)*.90],[Math.cos(a+u)*.90,Math.sin(a+u)*.90]].map(v=>new T.Vector2(...v))); metti(s,new T.ExtrudeGeometry(S,{depth:.25,bevelEnabled:false}),0xffa63d); } });
}
/* quelli che coprono l'occhio: le ciglia allora escono da sopra la lente */
export const COPRENTI=['da sole','a goccia','a cuore','a stella','3D','cetrioli','salame','anguria','arance'];
/* CIGLIA. Un ciglio vero nasce sull'orlo della palpebra, va in fuori e poi curva in su, assottigliandosi. L'orlo cambia da occhio a occhio: con la palpebra è una riga sulla palla dell'occhio, senza è il contorno.
   PALPEBRE: mezza larghezza, mezza altezza e gradi a cui si ferma la palpebra, gli stessi numeri usati da occhioTipo */
const PALPEBRE={ normali:[1,.95,34], assonnati:[1,1,2], furbi:[1.05,1.05,16], 'a mandorla':[1.25,.68,42], ciclope:[1.55,1.5,38] };
/* n = quante, w = spessore, l = lunghezza da dentro (0) a fuori (1), piega = quanto pendono in fuori, riga = spessore della riga scura, sotto = quante sotto l'occhio, ciocche = punte che si toccano a tre a tre */
const TIPI_CIGLIA={ naturali:{n:7,w:.050,l:t=>.62+.38*t,piega:.55,riga:.055}, folte:{n:12,w:.062,l:t=>.75+.35*t,piega:.55,riga:.085}, 'da gatta':{n:7,w:.066,l:t=>.30+1.35*t*t,piega:1.05,riga:.085,coda:1}, 'da bambola':{n:8,w:.052,l:t=>.80+.35*Math.sin(t*PI),piega:.40,riga:.06,sotto:6},
  'a ciocche':{n:15,w:.066,l:t=>.80+.35*t,piega:.55,riga:.06,ciocche:1}, 'da diva':{n:13,w:.070,l:t=>1.05+.75*t,piega:.80,riga:.12,coda:1,punte:C.oro}, spaghetti:{n:8,w:.075,l:t=>1.25+.45*t,piega:.75,riga:.05,onda:1,colore:0xf3d489} };
export const CIGLIA=['niente',...Object.keys(TIPI_CIGLIA)];
/* si disegna nel gruppo dell'occhio (raggio 1). q = lato, lung = cursore della lunghezza, lente = [mezza larghezza, mezza altezza] se un occhiale pieno copre l'occhio: allora crescono dal bordo della lente */
export function cigliaTipo(F,tipo,occhi,q,lung,lx,ly,lente){
  const D=TIPI_CIGLIA[tipo]; if(!D) return; const v=q||1, pal=!lente&&PALPEBRE[occhi], col=D.colore||C.nero, arco=!lente&&(occhi==='felici'||occhi==='chiusi')?(occhi==='felici'?1:-1):0, [ow,oh]=lente||(occhi==='uno sì e uno no'?(q<0?[1.35,1.35]:[.68,.68]):OCCHI[occhi]);
  /* orlo(t, su): punto da cui nasce il ciglio (t da 0, vicino al naso, a 1, fuori) e direzione «fuori dall'occhio» */
  const orlo=(t,su=1)=>{ const g=(156-140*t)*PI/180, cx=Math.cos(g), sy=Math.sin(g);
    if(arco){ const x=cx*.85; return [[x,arco*(.42-.80*cx*cx),.20-.16*cx*cx],[cx*.6,arco]]; }
    if(pal&&su>0){ const [a,b,gr]=pal, h=gr*PI/180, c=Math.cos(h)*1.10; return [[a*c*cx,b*1.10*Math.sin(h),-.13+.80*Math.cos(h)*sy],[cx*.55,1]]; }
    return [[ow*lx*1.02*cx,su*oh*ly*1.02*sy,lente?.12:.02],[cx,su*sy]]; };
  const punto=(o,d,s,L)=>[o[0]+d[0]*L*s,o[1]+d[1]*L*s,o[2]+L*.55*Math.sin(s*PI*.62)];
  const pelo=(t,su,l,w,mira)=>{ const [o,n]=orlo(t,su), L=l*lung*.72, V=su*(arco||1), cx=(n[0]+(q?D.piega*(.15+t):n[0]*D.piega))*1, dy=n[1]*.8+V*.35, m=Math.hypot(cx,dy)||1, d=[cx/m,dy/m], P=[];
    for(let i=0;i<=(D.onda?8:4);i++){ const s=i/(D.onda?8:4), r=w*(D.onda?1-.25*s:Math.max(.10,1-.92*s**1.4)), p=punto(o,d,s,L); p[1]+=V*L*.30*s*s;      /* la curva in su */
      if(D.onda){ p[0]+=Math.sin(s*9+t*5)*.10*Math.min(1.6,L)*s; p[1]-=L*.55*s**3; } if(mira){ p[0]+=(mira-t)*3.1*ow*s; } p[0]*=v; P.push([...p,r]); }
    F.serpe(col,P,D.onda?5:4,[1,0,0]); if(D.punte&&su>0){ const f=P.at(-1); F.palla(D.punte,f.slice(0,3),.085,5,4); } };
  for(let i=0;i<D.n;i++){ const t=D.n>1?i/(D.n-1):.5, c=D.ciocche?(Math.floor(i/3)*3+1)/(D.n-1):0; pelo(t,1,q?D.l(t):D.l(Math.abs(t-.5)*2),D.w,D.ciocche?c:0); }
  if(D.sotto&&!arco) for(let i=0;i<D.sotto;i++) pelo(.12+.80*i/(D.sotto-1),-1,.42,D.w*.75);
  /* la riga scura sull'orlo: senza, le ciglia sembrano piantate a caso */
  if(!arco){ const R=Array.from({length:11},(_,i)=>{ const o=orlo(i/10)[0]; return [o[0]*v,o[1],o[2]+.02,D.riga*(q?.45+.55*i/10:1)]; }); if(D.coda&&q){ const f=R.at(-1); R.push([f[0]+v*.22,f[1]+.16,f[2]-.02,D.riga*.25]); } F.serpe(D.colore?0xd9b25c:C.nero,R,5,[0,0,1]); } }
