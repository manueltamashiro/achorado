// Plays whole levels from start to finish with real key presses: walking, fighting, doors, cannons, ropes, chases. No teleports.
// Catches what the boss-only tests cannot: a gate that never opens, a key that does nothing (both happened on the galleon).
// Health is topped up and ordinary zombies are weakened: it checks that a level CAN be finished, not how hard it is.
// Usage:  node juego/tools/recorrido-check.js [n/m] [--src] [--only=galeon,lancha] [--seconds=200]     levels: every street level, plus viaexpresa lancha (Costa Verde's paragliding duel is flown by its own autopilot)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..', process.argv.includes('--src') ? '' : 'dist');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const server = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(path.resolve(root)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const WALK = { gambetta: 'index.html', miraflores: 'miraflores.html', lince: 'lince.html', galeon: 'galeon.html', cerro: 'index.html?nivel=cerro', jesusmaria: 'jesusmaria.html', sanfelipe: 'sanfelipe.html', pueblolibre: 'pueblolibre.html', loreto: 'loreto.html', sanisidro: 'sanisidro.html', barranco: 'barranco.html', costaverde: 'costaverde.html' }, CHASE = { viaexpresa: ['viaexpresa.html', 'vx'], lancha: ['lancha.html', 'lx'] };
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').slice(k.length + 3);
const LIMIT = 1000 * (+arg('seconds') || 200);

/* ---------------- street levels: path-finding + fists ---------------- */
function run([lv, LIMIT]){return new Promise(async res=>{const G=ACH.G,W=ACH.world,I=ACH.input,p=G.player,M=ACH.ln||ACH.gn||ACH.jm||ACH.br||ACH.cv||{},T=W.T||16,C=8,cw=Math.ceil(W.W/C),ch=Math.ceil(W.H/C);ACH.lienzo.paused=()=>true;const log=[],bugs={};const t0=performance.now();let st=0,free,deaths=0;
 const warn0=console.warn;console.warn=function(){const s=[].map.call(arguments,String).join(' ');if(/ACHORADO/.test(s))bugs[s.slice(0,160)]=1;};
 const grid=()=>{free=new Uint8Array(cw*ch);for(let y=0;y<ch;y++)for(let x=0;x<cw;x++)free[y*cw+x]=W.collideCircle(x*C+4,y*C+4,5)?0:1;};
 const near=(x,y)=>{const cx=Math.floor(x/C),cy=Math.floor(y/C);for(let r=0;r<16;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const X=cx+dx,Y=cy+dy;if(X>=0&&Y>=0&&X<cw&&Y<ch&&free[Y*cw+X])return Y*cw+X;}return -1;};
 const flow=(tx,ty)=>{const g=near(tx,ty),d=new Int32Array(cw*ch).fill(-1);if(g<0)return d;const q=[g];d[g]=0;for(let i=0;i<q.length;i++){const c=q[i],x=c%cw,y=(c/cw)|0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=cw||Y>=ch)continue;const n=Y*cw+X;if(free[n]&&d[n]<0){d[n]=d[c]+1;q.push(n);}}}return d;};
 const keys=['KeyW','KeyA','KeyS','KeyD'],rel=()=>keys.concat(['Space','KeyE','ShiftLeft']).forEach(k=>I.release(k));const mv=(x,y)=>{if(x<0)I.press('KeyA');if(x>0)I.press('KeyD');if(y<0)I.press('KeyW');if(y>0)I.press('KeyS');};
 const zone=()=>W.tramoAt?W.tramoAt(p.x,p.y):'';const fl=k=>!!(M.flag&&M.flag(k));
 let jx=p.x,jy=p.y,lastE='';{const o=I.press;I.press=function(c){if(c==='KeyE')lastE=st+' '+(ACH.terror&&ACH.terror.S.grab?'grab':'free');return o.apply(this,arguments);};}const frame=async()=>{st++;if(Math.hypot(p.x-jx,p.y-jy)>80)log.push('[st '+st+' '+[jx|0,jy|0]+' → '+[p.x|0,p.y|0]+' '+G.state+' hp '+(p.hp|0)+' '+JSON.stringify(ACH.terror?{g:!!ACH.terror.S.grab,cd:ACH.terror.S.grabCD,so:ACH.terror.S.eSorda,h:!!ACH.terror.S.hide,E:lastE}:0)+']');jx=p.x;jy=p.y;for(const z of G.zombies)if(!z.boss&&!z.jefe&&z.type!=='gb_chofer'&&z.hp>1)z.hp=1;if(p.hp<60&&p.hp>0)p.hp=100;if(ACH.dialogo.active())try{ACH.dialogo.close();}catch(e){}if(G.state==='cine'&&st%6===0){for(const t of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(t,{code:'Enter',key:'Enter',bubbles:true}));I.press('Enter');}if(ACH.terrorNotas)ACH.terrorNotas.close();if(st%40===0&&M.vecinos&&M.vecinos.state&&(M.vecinos.state().menu||document.body.classList.contains('inv-on')))for(const t of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(t,{code:'Escape',key:'Escape',bubbles:true}));if(ACH.terror&&ACH.terror.S.grab&&st%7===0)I.press('KeyE');ACH.game.step(1);if(st%30===0||G.state!=='playing')await new Promise(r=>setTimeout(r,G.state==='playing'?0:16));};
 const boss=()=>[M.jefe&&M.jefe.b,M.jefe&&M.jefe.state==='pelea'?M.jefe:null,M.jaranon&&M.jaranon.state==='pelea'?M.jaranon:null,M.chef&&M.chef.state==='pelea'?M.chef:null,ACH.mira&&ACH.mira.jefa&&ACH.mira.jefa.state==='pelea'?ACH.mira.jefa:null].concat((M.jefe&&M.jefe.state!=='espera'&&M.jefe.bosses)||[]).filter(b=>b&&isFinite(b.x)&&!b.down&&!b.dead&&b.hp>0);
 async function go(name,xy,done,o){o=o||{};let f=null,fa=0,n=0,best=1e9,ba=0;const lim=(o.max||240)*60;const s0=st;let gt=-1,fr=st,shop=0;for(;n<lim;n++){if(done()||G.state==='won'){log.push(name+' ok '+Math.round((st-s0)/60)+'s');return true;}if(performance.now()-t0>LIMIT)break;rel();if(G.state!=='playing'){await frame();continue;}
   /* Larcomar: pushing up against a shop door walks in (on purpose); walk back out through its door */ if(lv==='costaverde'){const R=(W.rooms||[]).find(r=>p.x>=r.x0&&p.x<r.x1&&p.y>=r.y0&&p.y<r.y1);if(R){const mx=(R.x0+R.x1)/2;mv(Math.abs(mx-p.x)>4?Math.sign(mx-p.x):0,1);f=null;ba=n;best=1e9;if(!shop){shop=1;log.push('(into a shop and out)');}await frame();continue;}}
   const q=typeof xy==='function'?xy():xy,D=Math.hypot(q.x-p.x,q.y-p.y);let z=null,bd=o.rush?0:34;for(const e of G.zombies)if(e.state!=='muerto'&&!e.social&&(!o.only||e.type===o.only)){const d=Math.hypot(e.x-p.x,e.y-p.y);if(d<bd){bd=d;z=e;}}for(const e of boss()){const d=Math.hypot(e.x-p.x,e.y-p.y);if(d<bd+6){bd=d;z=e;}}
   if(z){const dx=z.x-p.x,dy=z.y-p.y;const hx=Math.abs(dx)>=Math.abs(dy);mv(Math.abs(dx)>4||hx?Math.sign(dx):0,Math.abs(dy)>4||!hx?Math.sign(dy):0);if(n%14===0&&(p.stamina>14||bd<14))I.press('Space');}
   else if(M.barco&&M.barco.state().swim&&D>4){mv(Math.abs(q.x-p.x)>3?Math.sign(q.x-p.x):0,Math.abs(q.y-p.y)>3?Math.sign(q.y-p.y):0);}
   else if(D>(o.r||10)){if(!f||n-fa>(o.moving?60:600)){if(!f||n%1200<60)grid();f=flow(q.x,q.y);fa=n;}const c=near(p.x,p.y);let b=c>=0?f[c]:-1;if(b>1){if(b<best){best=b;ba=n;}const x=c%cw,y=(c/cw)|0;let bx=0,by=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=cw||Y>=ch)continue;const v=f[Y*cw+X];if(v>=0&&v<b&&(!(dx&&dy)||(free[y*cw+X]&&free[Y*cw+x]))){b=v;bx=dx;by=dy;}}const gx=(x+bx)*C+4-p.x,gy=(y+by)*C+4-p.y;mv(Math.abs(gx)>1?Math.sign(gx):0,Math.abs(gy)>1?Math.sign(gy):0);if(n-ba>1500){f=null;grid();best=1e9;ba=n;}}else mv(Math.abs(q.x-p.x)>3?Math.sign(q.x-p.x):0,Math.abs(q.y-p.y)>3?Math.sign(q.y-p.y):0);if(p.stamina>50)I.press('ShiftLeft');}
   if(o.e&&D<(o.er||18)&&n%20===0)I.press('KeyE');if(o.tick)o.tick(n,D);await frame();if(G.time!==gt){gt=G.time;fr=st;}else if(st-fr>60*40&&G.state==='playing')break;}
  log.push(name+' FAIL at '+[p.x|0,p.y|0,zone(),G.state].join(',')+' obj='+ACH.objetivo.get()+' | '+JSON.stringify({froz:M.frozen&&M.frozen(),v:M.vecinos&&M.vecinos.state&&M.vecinos.state(),dlg:ACH.dialogo.active(),door:ACH.puertas&&ACH.puertas.active(),lvl:!!(ACH.hab&&ACH.hab.isOpen&&ACH.hab.isOpen()),nota:ACH.terrorNotas&&ACH.terrorNotas.freeze&&ACH.terrorNotas.freeze(),cls:document.body.className,fz:st-fr,z:G.zombies.filter(e=>Math.hypot(e.x-p.x,e.y-p.y)<60).map(e=>[e.type,e.state,e.x|0,e.y|0,e.hp,!!e.social]),pl:[p.dir,p.z|0,p.stunT,p.atkT,p.kbx|0]}).slice(0,900));return false;}
 async function fight(name,done){return go(name,()=>{const b=boss()[0];return b||p;},done,{moving:1,r:18,max:300});}
 const P=k=>W.places[k];let ok=true;const seq=[];
 if(lv==='lince'){const DR={};M.puertasLn.list().forEach(d=>DR[d.id]=d);const D=(id,z)=>()=>go('door '+id,DR[id],()=>zone()===z&&!ACH.puertas.active(),{e:1});
  seq.push(D('mercadoE','mercado'),D('mercadoO.sale','risso'),()=>go('to plaza',P('jefe1At'),()=>boss().length>0||fl('caserita')),()=>fight('Caserita Mayor',()=>fl('caserita')),D('cc','cc1'),D('sube','cc2'),()=>go('to tournament',P('jefe2At'),()=>boss().length>0||fl('invicto')),()=>fight('El Invicto',()=>fl('invicto')),
   ()=>go('pick tower',()=>{const t=M.torre.state();return t&&isFinite(t.x)?t:p;},()=>/carr|held|mano|lleva/.test(JSON.stringify(M.torre.state())),{e:1,er:24,max:60}),D('parque','parque'),()=>go('park to combi',P('combi'),()=>G.state==='won',{r:3,tick:(n)=>{const t=M.torre.state();if(t&&/drop/.test(JSON.stringify(t))&&n%20===10)I.press('KeyE');}}));}
if(lv==='galeon'){const S=(n,xy,d,o)=>()=>go(n,xy,d,Object.assign({e:1},o));const B=()=>M.barco.state();const sw=()=>/"swing":(\{|true|")/.test(JSON.stringify(B()));
  seq.push(()=>go('to pier end',P('punta'),()=>fl('abordo')||zone()==='cubierta',{e:1,er:40}),()=>go('swing',P('bocanaO'),()=>fl('bocana')||zone()==='popa'&&!(p.z>0)&&!(p.stunT>0),{e:1,er:14}),S('hatch',P('escotilla'),()=>zone()==='bodega'),S('cage',{x:131*T,y:82.4*T},()=>fl('llave'),{er:28}),S('to battery',P('escalaBat'),()=>zone()==='bateria'),
   ()=>go('sink the boats',{x:128.5*T,y:104.6*T},()=>fl('bateria'),{e:1,er:22,max:300}),S('up to stern',P('escalaCub'),()=>zone()!=='bateria'&&!ACH.puertas.active()),()=>go('to captain',P('jefe'),()=>boss().length>0||fl('jefe')),()=>fight('Panzaeburro and Garua',()=>fl('jefe')),S('rigging',P('mayor'),()=>zone()==='jarcia'||zone()==='cofa'),()=>go('climb',P('cofaBorde'),()=>zone()==='cofa'||sw(),{rush:1}),()=>go('rope to the boat',()=>p.y<1010?{x:173.6*T,y:56*T}:P('cofaBorde'),()=>G.state==='won',{rush:1,e:1,er:14,r:4,max:200,tick:n=>{const q=M.barco.state();if(q.swing&&q.swing.t>0.4&&q.caeOk)I.press('KeyE');}}));}
 if(lv==='miraflores'){const J=ACH.mira.jefa;seq.push(()=>go('to the street',{x:1600,y:44.5*16},()=>J.state==='pelea'||Math.hypot(p.x-1600,p.y-712)<20),()=>go('to boss',()=>J,()=>J.state==='pelea',{moving:1,r:20}),()=>fight('jefa',()=>J.dead),()=>go('exit',{x:101*16,y:76.5*16},()=>G.state==='won'));}
 if(lv==='gambetta'){const g=ACH.debug.gb,gb=W.GB;const FD=()=>{const i=g.info();return !!(i.fosforito===true||i.fos===true||(i.fosforito&&i.fosforito.done)||(i.fos&&i.fos.done));};const I2=()=>JSON.stringify(g.info());seq.push(()=>go('to Fosforito',{x:gb.fosforito.x,y:gb.fosforito.y+20},()=>Math.hypot(p.x-gb.fosforito.x,p.y-gb.fosforito.y)<50,{max:120,rush:1}),async()=>{for(let i=0;i<12;i++){g.killMancha();G.zombies.forEach(z=>{if(z.state!=='muerto'&&Math.hypot(z.x-p.x,z.y-p.y)<200)ACH.ent.hitZombie(G,z,1,0,{dmg:9});});for(let k=0;k<30;k++)await frame();}return true;},()=>go('Fosforito talks',{x:gb.fosforito.x,y:gb.fosforito.y+20},()=>FD(),{max:110}),()=>go('to the driver',{x:110*16,y:22*16},()=>G.zombies.some(z=>z.type==='gb_chofer'),{rush:1}),
  ()=>go('El Chofer',()=>G.zombies.find(z=>z.type==='gb_chofer')||p,()=>g.info().choferDone,{only:'gb_chofer',moving:1,r:18,max:300}),()=>go('up the stairs',{x:(gb.escalera.x0+gb.escalera.x1)/2,y:gb.escalera.y-24},()=>ACH.world!==W||/cerro|cruz/i.test(ACH.objetivo.get())&&!/escalera/i.test(ACH.objetivo.get())||(ACH.world.id&&ACH.world.id!=='gambetta'),{r:2,max:90}));}
 /* Jesús María, San Felipe, Pueblo Libre, Loreto, San Isidro: along the level's own route, the elevator, the boss, the farewell */
 if(/^(jesusmaria|sanfelipe|pueblolibre|loreto|sanisidro)$/.test(lv)){const B=()=>boss().length>0||fl('jefe')||M.jefe&&M.jefe.state!=='espera';for(const k of W.routeCheck().tramos.map(t=>t.a))if(P(k)&&!/^(jefe|arenaPuerta|azotea)$/.test(k))seq.push(()=>go('to '+k,P(k),()=>B()||Math.hypot(p.x-P(k).x,p.y-P(k).y)<20,{r:3,e:k==='ascensor'}));
  if(P('ascensor'))seq.push(()=>go('elevator',{x:P('ascensor').x,y:53.2*T},()=>zone()==='helipuerto'&&!ACH.puertas.active(),{e:1,r:3}));seq.push(()=>go('to boss',P('jefe'),B,{r:3}),()=>fight('boss',()=>fl('jefe')),()=>go('farewell',()=>p,()=>G.state==='won'));}
 if(lv==='cerro')seq.push(()=>go('to the cross',()=>{const e=W.exit||W.exitZone;return e&&isFinite(e.x)?e:{x:32*T,y:8*T};},()=>G.state==='won'||W.inExit(p.x,p.y),{r:3,max:400}),()=>go('win',()=>p,()=>G.state==='won',{max:30}));
 if(lv==='barranco')seq.push(()=>go('to the bridge',P('puenteB'),()=>Math.hypot(p.x-P('puenteB').x,p.y-P('puenteB').y)<20,{r:3}),()=>go('to Don Celedonio',P('celedonio'),()=>fl('celedonio'),{e:1,er:30,r:14}),()=>go('to the peña',P('penaPuerta'),()=>Math.hypot(p.x-P('penaPuerta').x,p.y-P('penaPuerta').y)<20,{r:3}),()=>go('to Don Jaranón',P('penaCentro'),()=>M.jaranon.state!=='espera',{r:3}),()=>fight('Don Jaranón',()=>M.jaranon.dead||fl('jefe')),()=>go('farewell',()=>p,()=>G.state==='won'));
 if(lv==='costaverde'){const CF=M.chef,near=(k,r)=>Math.hypot(p.x-P(k).x,p.y-P(k).y)<(r||20);['amor','puente','letonia','salazar','ingreso','larcoA','larcoB','larcoC','rejaChifa'].forEach(k=>seq.push(()=>go('to '+k,P(k),()=>near(k,k==='rejaChifa'?28:20),{r:3})));
  seq.push(()=>go('to the chifa',P('arena'),()=>CF.state==='pelea'||CF.dead,{r:3}),()=>fight('Maestro Wantán',()=>CF.dead),()=>go('jump off the edge',P('borde'),()=>M.caida.isOn(),{e:1,er:30,r:3}),async()=>{const D=M.caida.debug;D.god(true);D.bot(true);for(let i=0;i<900&&M.caida.isOn();i++){D.sim(.5);if(ACH.dialogo.active())ACH.dialogo.close();if(i%4===0)await new Promise(r=>setTimeout(r,0));}log.push('duel '+(M.caida.isOn()?'FAIL '+JSON.stringify(D.state()):'ok'));return !M.caida.isOn();},()=>go('landing',()=>p,()=>G.state==='won'));}
 for(const q of seq){if(!(ok=await q()))break;if(G.state==='won')break;}
 console.warn=warn0;res({won:G.state==='won',sim:Math.round(st/60),t:Math.round(G.time),deaths:G.deaths,kills:G.fans,log,bugs:Object.keys(bugs)});});}

/* ---------------- the two chases: a clock that runs as fast as the machine can, and a driver ---------------- */
const fastClock = ()=>{const q=[];let t=0,id=0;const ch=new MessageChannel();window.requestAnimationFrame=f=>{q.push(f);ch.port2.postMessage(0);return ++id;};ch.port1.onmessage=()=>{const f=q.shift();if(f){t+=16.67;f(t);}};};
const drive = ([w, LIMIT])=>new Promise(res=>{const D=ACH.debug[w],G=D.G,out={states:[],deaths:0,trail:[]};D.rapido(4);D.god(true);const down={};const K=(c,on)=>{if(!!down[c]===!!on)return;down[c]=on;window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:c,key:c,bubbles:true}));};
 const tap=c=>{K(c,true);K(c,false);};let st='',t0=performance.now(),n=0,cp=-1,k0=0;
 const iv=setInterval(()=>{n++;if(G.state!==st){st=G.state;out.states.push(st+'@'+Math.round(G.timePlayed||0));}
  if(G.state==='title'||G.state==='intro'||G.state==='paused'){if(n%3===0)tap('Enter');}
  if(G.cp!==cp){cp=G.cp;out.trail.push('cp'+cp+'@'+Math.round(G.timePlayed||0)+'s hp'+Math.round(G.p?G.p.hp:0));}
  /* VIAEXPRESA.md «A pie y al volante»: on foot walk to the combi (or, at the end, to the stairs); at the exit stop and get out */
  if(w==='vx'&&G.state==='playing'&&G.p&&(G.foot||(G.meta&&G.p.x>G.meta-60))){const f=G.foot;['KeyA','KeyD','KeyW','KeyS','ShiftLeft','KeyJ'].forEach(c=>K(c,false));if(!f){if(n%8===0)tap('KeyE');}else{const X=G.meta||G.p.x,Y=G.meta?24:G.p.y,dx=X-f.x,dy=Y-f.y;K('KeyD',dx>6);K('KeyA',dx<-6);if(G.meta?Math.abs(dx)<22:1){K('KeyS',dy>4);K('KeyW',dy<-4);}if(!G.meta&&n%8===0)tap('KeyE');}out.pie=(out.pie||0)+1;return;}
  /* CHORRILLOS.md «Nadar y subirse»: swim to the boat; at the floating fridges stop, dive, touch both and swim back */
  if(w==='lx'&&G.state==='playing'&&G.p){const N=ACH.lx.nado,n=G.nado,nv=N.nevera();if(n||(G.fase==='neveras'&&nv&&nv.s-G.p.s<40)){['KeyA','KeyD','KeyW','KeyS','ShiftLeft','KeyJ'].forEach(c=>K(c,false));if(!n){if(k0++%8===0)tap('KeyE');return;}
    let X=G.p.x,Y=G.p.y;if(nv&&G.fase==='neveras'){X=nv.wx;Y=nv.wy;}const da=Math.atan2(Math.sin(n.a-Math.atan2(Y-n.y,X-n.x)),Math.cos(n.a-Math.atan2(Y-n.y,X-n.x)));K('KeyD',da>.12);K('KeyA',da<-.12);K('KeyW',Math.abs(da)<1);if(!(nv&&G.fase==='neveras')&&k0++%8===0)tap('KeyE');return;}}
  if(G.state==='playing'&&G.p){const p=G.p;K('KeyJ',true);if(n%5===0)tap('KeyK');
   if(w==='lx'){const X=ACH.lx,ld=X.laneDist(p.s,p.d);let want=ld.c;const hw=20;let e=null,bd=260;for(const q of G.ents){const ds=q.s-p.s;if(ds>0&&ds<bd&&Math.abs(q.d-p.d)<22){bd=ds;e=q;}}if(e)want=p.d+(e.d>p.d?-34:34);
     const ha=D.headingAt(p.s+40),da=Math.atan2(Math.sin(p.a-ha),Math.cos(p.a-ha));/* d grows to the coast */const u=(want-p.d)/50+da*2.2;K('KeyD',u>.18);K('KeyA',u<-.18);K('KeyW',true);K('ShiftLeft',p.turbo>60);if(e&&bd<70)tap('Space');}
   else{let best=p.y,bs=-1e9;for(let y=60;y<=215;y+=8){let v=-Math.abs(y-p.y)*.25;for(const q of G.ents){const dx=q.x-p.x;if(dx<-40||dx>330||q.k==='zombi')continue;const h=(q.h||18)/2+16;if(Math.abs(q.y-y)<h)v-=(340-dx)*.5;}if(y<78||y>200)v-=30;if(y>112&&y<158)v-=25;if(v>bs){bs=v;best=y;}}K('KeyS',best-p.y>5);K('KeyW',p.y-best>5);K('KeyD',true);K('ShiftLeft',!!G.boss&&p.turbo>60);if(n%9===0&&p.bot>0)tap('Digit2');else if(n%9===4)tap('Digit1');}
   if(![p.x,p.y,p.hp].every(isFinite)){out.nan=1;}
  }
  if(G.state==='won'||performance.now()-t0>LIMIT){clearInterval(iv);out.end=JSON.stringify(D.state()).slice(0,500);out.deaths=G.deaths;out.ms=Math.round(performance.now()-t0);res(out);}
 },4);});

(async () => {
  await new Promise(r => server.listen(0, r)); const url = 'http://127.0.0.1:' + server.address().port + '/', only = arg('only').split(',').filter(Boolean);
  const sh = (process.argv.find(a => /^\d+\/\d+$/.test(a)) || '1/1').split('/').map(Number), all = Object.keys(WALK).concat(Object.keys(CHASE)).filter(l => !only.length || only.includes(l)), mine = all.filter((l, i) => i % sh[1] === sh[0] - 1);
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); let bad = 0;
  for (const lv of mine) {
    const c = await b.newContext({ viewport: { width: 480, height: 270 } }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); let r = {};
    try {
      if (CHASE[lv]) {
        const [page, w] = CHASE[lv]; await p.addInitScript(fastClock); await p.goto(url + page); await p.waitForFunction(k => window.ACH && ACH.debug && ACH.debug[k] && ACH.debug[k].G.state === 'title', w, { timeout: 40000 });
        r = await p.evaluate(drive, [w, LIMIT]); r.won = /"state":"won"/.test(r.end); r.log = r.trail;
      } else {
        await p.goto(url + WALK[lv] + (WALK[lv].includes('?') ? '&' : '?') + 'gfx=clasico&iso=1&realista=0'); await p.waitForFunction(() => window.ACH && ACH.G && ACH.G.player && ['title', 'intro', 'playing'].includes(ACH.G.state), null, { timeout: 40000 });
        await p.waitForFunction(() => { if (ACH.G.state === 'title' && ACH.debug.start) ACH.debug.start(); if (ACH.dialogo && ACH.dialogo.active()) ACH.dialogo.close(); return ACH.G.state === 'playing'; }, null, { timeout: 40000 }); if (lv === 'cerro') await p.evaluate(() => { if (ACH.game.levelId() !== 'cerro') ACH.debug.level('cerro'); });
        await p.evaluate(() => Object.assign(ACH.iso3d.C, { yaw: 0, yawU: 0 }));   // the 3D camera looks north: WASD = the four directions
        r = await p.evaluate(run, [lv, LIMIT]);
      }
    } catch (e) { errs.push(e.message.split('\n')[0]); }
    const ok = r.won && !errs.length && !(r.bugs || []).length; if (!ok) bad++;
    console.log((ok ? 'ok   ' : 'FAIL ') + lv + '  ' + (r.log || []).join(' · ')); errs.concat(r.bugs || []).slice(0, 5).forEach(e => console.log('     ' + e)); await c.close();
  }
  await b.close(); server.close(); console.log(bad ? 'FAILED: ' + bad : 'ALL OK'); process.exit(bad ? 1 : 0);
})();
