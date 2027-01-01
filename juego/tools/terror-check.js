// Horror check (TERROR.md): grab, corpses that get back up, La Tapada, La Negrura, hiding under cars, notes, scares, SUSTOS option,
// and every zombie type of every district (grabs, can be escaped, dies, gets up, dies again).
// Usage:  node juego/tools/terror-check.js [n/m] [--src] [--only=logic,miraflores]     (n/m: one share, to run several at once; --src: the sources, no build needed)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..', process.argv.includes('--src') ? '' : 'dist');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const server = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(path.resolve(root)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const page0 = 'index.html';
const LEVELS = { gambetta: page0, cerro: page0 + '?nivel=cerro', miraflores: 'miraflores.html', costaverde: 'costaverde.html', barranco: 'barranco.html', jesusmaria: 'jesusmaria.html', sanfelipe: 'sanfelipe.html',
  pueblolibre: 'pueblolibre.html', loreto: 'loreto.html', galeon: 'galeon.html', lince: 'lince.html', sanisidro: 'sanisidro.html' };

function setup() {   // the frame loop is parked; the simulation advances with ACH.game.step
  window.requestAnimationFrame = () => 0;
  const G = ACH.G, T = ACH.terror, I = ACH.input, p = G.player;
  try { ACH.dialogo.close(); } catch (e) { /* nada */ } ACH.dialogo.play = () => {}; G.time = Math.max(G.time, 90);
  const K = window.__K = { ok: [], G, T, I, p };
  K.check = (name, cond, info) => K.ok.push({ name, ok: !!cond, info });
  K.step = (n, hp) => { for (let i = 0; i < n; i++) { if (hp) p.hp = hp; ACH.game.step(1); } };
  K.tap = c => { I.press(c); K.step(2, 100); I.release(c); K.step(1, 100); };
  K.calm = () => { I.reset(); G.zombies.length = 0; G.safeT = 0; T.onRespawn(G); T.S.grabCD = 0; T.S.stress = 0; T.S.negT = 1e6; T.S.next = 1e6; T.S.tapCD = 1e6; T.P.cut = 0; p.hp = 100; p.stunT = 0; p.mercyT = 0; p.kbx = p.kby = 0; G.state = 'playing'; };
}
function logic() {
  const { G, T, p, check, step, tap, calm, I } = window.__K, E = ACH.ent, S = () => ACH.terror.S, W = ACH.world;
  for (let t = 0; t < 80 && W.collideCircle(p.x, p.y, 40); t++) p.x += 16; const X0 = p.x, Y0 = p.y;
  const mk = d => { const z = E.makeZombie('caminante', p.x + d, p.y, { loco: 'camina', noMacizo: true }); z.hp = z.hpMax = 4; z.difHp = 1; G.zombies.push(z); return z; };
  // 1 grab
  calm(); let z = mk(12); T.startGrab(G, z, { dmg: 10 }); let x = p.x; I.press('KeyD'); step(20); I.release('KeyD'); check('grabbed: cannot walk away', Math.abs(p.x - x) < 0.5 && S().grab);
  let n = 0; while (S().grab && n++ < 30) tap('KeyE'); check('grab: mashing E escapes', !S().grab && p.hp > 0 && z.state !== 'atacar', n);
  calm(); z = mk(12); T.startGrab(G, z, { dmg: 10 }); I.press('KeyE'); n = 0; while (S().grab && n++ < 400) step(1); I.release('KeyE'); check('grab: holding E also escapes (accessibility)', n > 60 && n < 200, n);
  calm(); z = mk(12); T.startGrab(G, z, { dmg: 10 }); step(240); check('grab: doing nothing costs health but does not kill from full', !S().grab && p.hp < 85 && p.hp > 40, p.hp);
  calm(); z = mk(12); p.guard = 1; const rnd = Math.random; Math.random = () => 0; check('grab: guarding prevents it', !T.tryGrab(G, z, { dmg: 10 })); p.guard = 0; Math.random = rnd;
  { calm(); z = mk(12); T.startGrab(G, z, { dmg: 10 }); const A = ACH.armas, u = A.update; let leak = 0; A.update = function () { if (I.pressed('KeyE')) leak++; return u.apply(this, arguments); }; let k = 0; while (S().grab && k++ < 30) tap('KeyE'); for (let i = 0; i < 4; i++) tap('KeyE'); A.update = u; check('the E of the struggle reaches nothing else (doors, shops)', leak === 0, leak); }
  // 2 corpses that get up
  calm(); z = mk(30); E.hitZombie(G, z, 1, 0, { dmg: 99, src: 'bat' }); z.vuelve = 0.4; step(60); check('corpse gets up', z.state !== 'muerto' && z.vuelto && z.hp > 0, z.state);
  E.hitZombie(G, z, 1, 0, { dmg: 99, src: 'bat' }); step(400); check('it does not get up twice', z.state === 'muerto');
  calm(); z = mk(16); E.hitZombie(G, z, 1, 0, { dmg: 99, src: 'bat', knock: 0 }); z.vuelve = 5; step(40, 100); T.onSwing(G, p.x, p.y, Math.atan2(z.y - p.y, z.x - p.x), 40, 1.5); step(400); check('finishing it on the ground keeps it down', z.state === 'muerto' && !z.vuelve);
  { calm(); const z = mk(60); z.state = 'muerto'; z.deadT = 1; T.rise(G, z, true); const x0 = z.x, sk = z.skin; let bit = false; const h0 = p.hp; for (let i = 0; i < 900 && !bit; i++) { step(1, 100); bit = p.hp < 100 && z.hp > 0; }
    check('some get up without legs and crawl', z.lisiado && z.loco === 'gusano' && z.skin === sk && Math.abs(z.x - x0) > 15, z.loco + ' ' + (z.x - x0)); check('the crawler reaches you and bites', bit); E.hitZombie(G, z, 1, 0, { dmg: 99, src: 'bat', knock: 0 }); step(30, 100); check('the crawler dies for good', z.state === 'muerto' && !z.vuelve); }
  // 3 La Tapada
  const night = on => { ACH.noche.force(on); ACH.noche.update(G); };
  night(true); calm(); check('La Tapada appears', T.tapSpawn(G, 120) && S().tap); let t = S().tap;
  if (t) {
    const look = a => { p.faceAng = a; p.dir = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)) ? (Math.cos(a) > 0 ? 'right' : 'left') : (Math.sin(a) > 0 ? 'down' : 'up'); };
    const d0 = Math.hypot(t.x - p.x, t.y - p.y); for (let i = 0; i < 150; i++) { look(Math.atan2(t.y - p.y, t.x - p.x)); step(1, 100); }
    check('she stands still while you look', S().tap === t && Math.abs(Math.hypot(t.x - p.x, t.y - p.y) - d0) < 2);
    n = 0; while (S().tap === t && !(S().jump > 0) && n++ < 1500) { look(Math.atan2(t.y - p.y, t.x - p.x) + Math.PI); step(1, 100); }
    check('she reaches you when you do not', S().jump > 0, n / 60); const h = p.hp; step(120); check('her hit hurts, then she leaves', p.hp < h && p.hp > 0 && !(S().tap && S().tap.st === 'on'), p.hp);
  }
  night(false); calm(); S().tapCD = 0; step(120, 100); check('no Tapada by day', !S().tap);
  // 4 La Negrura
  calm(); check('La Negrura starts by day', T.negStart(G)); let top = 0; for (let i = 0; i < 60; i++) { step(60, 100); ACH.noche.update(G); G.zombies.length = 0; top = Math.max(top, ACH.noche.t); }
  check('the sky goes dark and comes back', top > 0.9 && ACH.noche.t < 0.02 && !S().neg, top + ' → ' + ACH.noche.t);
  { const calls = [], o = ACH.audio.fearMusic; ACH.audio.fearMusic = k => { calls.push(k); return o(k); }; calm(); T.negStart(G); step(60, 100); const hi = Math.max(...calls); T.onRespawn(G); step(30, 100); const lo = calls[calls.length - 1]; ACH.audio.fearMusic = o; check('the music steps back during La Negrura and returns', hi > 0.95 && lo < 0.1, hi + ' ' + lo); }
  // 5 hiding
  calm(); const car = (ACH.inter.hideSpots() || []).find(h => h.kind === 'car' && h.pr); check('there is a car to hide under', !!car);
  { const pon = h => { G.zombies.length = 0; p.x = h.ax; p.y = h.pr.y + 8; step(1, 100); return S().near && S().near.k === 'carro'; }; calm(); const c2 = ACH.inter.hideSpots().filter(h => h.kind === 'car' && h.pr).find(pon); check('E offers to hide at some car', !!c2);
    if (c2) { z = mk(12); T.startGrab(G, z, { dmg: 10 }); let k = 0; while (S().grab && k++ < 30) tap('KeyE'); G.zombies.length = 0; for (let i = 0; i < 4; i++) tap('KeyE'); check('mashing E to break free does nothing else', !S().grab && !S().hide); step(60, 100); ACH.inter.hideSpots().filter(h => h.kind === 'car' && h.pr).find(pon); tap('KeyE'); check('and a moment later E works again', !!S().hide); calm(); p.x = X0; p.y = Y0; } }
  if (car) { p.x = car.ax; p.y = car.pr.y + 8; const x0 = p.x, y0 = p.y; T.enterHide(G, car); check('hidden: zombies cannot see you', T.hidden()); z = mk(60); z.state = 'deambular'; step(120, 100); check('hidden: nobody chases', z.state !== 'perseguir' && z.state !== 'atacar', z.state); tap('KeyE'); check('E leaves the car', !S().hide && Math.hypot(p.x - x0, p.y - y0) < 12); }
  // 6 notes
  calm(); const N = ACH.terrorNotas, L = N.list(); check('two notes in the level', L.length === 2, L.length);
  L.forEach(o => { p.x = o.x; p.y = o.y + 6; check('note can be reached', !W.collideCircle(p.x, p.y, 4) && N.near(G) === o); });
  if (L[0]) { p.x = L[0].x; p.y = L[0].y + 6; step(1); I.press('KeyE'); step(1); I.release('KeyE'); check('E opens the note', N.freeze()); const t0 = performance.now(); while (performance.now() - t0 < 400); N.close(); check('the note closes', !N.freeze() && L[0].read); }
  // 6b shrines: the lit candle keeps the dead out, heals, saves; fighting inside blows it out
  const A = ACH.animitas, V = A.list(); check('shrines in the level', V.length >= 2, V.length);
  if (V[0]) {
    calm(); const a = V[0]; p.x = a.x; p.y = a.y + 14; check('shrine can be reached', !W.collideCircle(p.x, p.y, 4)); p.hp = 20; step(1); I.press('KeyE'); step(1); I.release('KeyE'); check('E lights the candle', a.t > 0);
    z = mk(75); z.state = 'perseguir'; const h0 = p.hp; let near = 1e9; for (let i = 0; i < 480; i++) { step(1); near = Math.min(near, Math.hypot(z.x - a.x, z.y - a.y)); } check('the dead stop at the light', near > 45 && p.hp > h0 + 10, near + ' hp ' + p.hp);
    night(true); check('La Tapada does not come', !!T.calm()); night(false); E.hitZombie(G, z, 1, 0, { dmg: 1, src: 'guitar' }); check('fighting inside blows it out', !(a.t > 0) && a.rest > 0); step(5); check('and it needs a rest', A.near(G) === null);
  }
  // 6b2 the score (partitura.js): each situation has its theme; nothing plays when all is well
  { const E2 = ACH.audio.partitura, o = E2.paso, m = []; E2.paso = q => { m.push(q.modo); }; const now = () => m[m.length - 1]; p.x = X0; p.y = Y0; night(false); calm(); step(30, 100); check('score: silent when nothing happens', now() === '', now());
    z = mk(12); T.startGrab(G, z, { dmg: 10 }); step(20, 100); check('score: hunt while grabbed', now() === 'caza', now()); calm(); T.negStart(G); step(60, 100); check('score: music box in the blackout', now() === 'caja', now()); calm();
    const w = A.S.was; A.S.was = A.S.was || V[0]; T.S.hushT = 0; const u = A.update; A.update = () => {}; step(20, 100); check('score: safe waltz at the shrine', now() === 'calma', now()); A.update = u; A.S.was = w; ACH.opciones.set('sustos', 'off'); calm(); T.negStart(G); step(30, 100); check('score: off with SIN SUSTOS', now() === '', now()); ACH.opciones.set('sustos', 'normal'); calm(); E2.paso = o; }
  // 6c limbs: an armless one cannot grab, a headless one never comes back
  calm(); T.P.cut = 1e3; z = mk(20); E.hitZombie(G, z, 1, 0, { dmg: 1, src: 'comba' }); check('by default the arm only goes limp', z.manco && !(z.cortes && z.cortes.length) && z.brazoMal); ACH.opciones.set('sustos', 'crudo'); calm(); T.P.cut = 1e3; z = mk(20); E.hitZombie(G, z, 1, 0, { dmg: 1, src: 'comba' }); check('heavy blow takes an arm', z.manco && z.cortes.length === 1); { const r = Math.random; Math.random = () => 0; check('and it cannot grab', !T.tryGrab(G, z, { dmg: 10 })); Math.random = r; }
  E.hitZombie(G, z, 1, 0, { dmg: 99, src: 'comba' }); T.rise(G, z); check('headless never rises', z.state === 'muerto' && z.cortes.length === 2);
  // 7 every scare, every sound
  p.x = X0; p.y = Y0;
  { night(true); calm(); const tres = [60, 80, 100].map(d => { const q = mk(d); q.state = 'deambular'; return q; }); check('scare: quietud', T.scare(G, 'quietud')); step(60, 100); check('they all stand still and stare', G.zombies.filter(q => q.mira).length >= 3 && tres.every(q => q.mira && !q.moving) /* not the ones the street respawns meanwhile */, JSON.stringify([S().still, G.zombies.map(q => [q.type, q.state, !!q.mira, !!q.moving, Math.round(q.x - p.x), Math.round(q.y - p.y)])])); step(300, 100); check('the stillness ends', !S().still && G.zombies.every(q => !q.mira)); }
  ['celular', 'cruza', 'tarareo'].forEach(k => { calm(); let r = false; for (let i = 0; i < 25 && !r; i++) { p.faceAng = i; r = T.scare(G, k); } check('scare: ' + k, r); step(90, 100); });
  night(true); calm(); ['pasos', 'susurro', 'apagon', 'silueta', 'portazo', 'grito', 'aves'].forEach(k => { let r = false; for (let i = 0; i < 25 && !r; i++) r = T.scare(G, k); check('scare: ' + k, r); }); step(300, 100);
  { night(false); calm(); let r = false; const pv = []; const rn = Math.random; Math.random = () => 0.1; for (let i = 0; i < 40 && !r; i++) { const x = X0 + (i % 8) * 40, y = Y0 + (i >> 3) * 20 - 40; S().pa = null; S().paT = 0; S().hide = { h: { ax: x }, x0: x, y0: y, x, y, t: 1.8, saw: false, out: 0, side: 1 }; step(2, 100); r = !!S().pa; }
    Math.random = rn; check('hidden: someone walks past', r); if (r) { const a = S().pa; let n = 0, q = 0; while (S().pa === a && n++ < 900) { step(1, 100); q += a.q ? 1 : 0; } check('she stops in front of the car and then leaves, you unseen', n < 900 && q > 60 && !!S().hide && !S().tap, n + ' ' + q); night(true); S().pa = Object.assign(a, { a: 1, d: 70, para: 0, x: p.x + 30, y: p.y }); I.press('KeyE'); step(1, 100); I.release('KeyE'); check('leaving early: she saw you', !S().hide && !!S().tap && S().tap.st === 'on'); } calm(); p.x = X0; p.y = Y0; }
  const miss = []; for (const k of ['vela', 'apagaVela', 'cajita', 'quietud', 'celular', 'contesta', 'tarareo', 'corte', 'latido', 'aliento', 'sting', 'susto', 'tapaGrito', 'susurro', 'tacones', 'paso', 'apagon', 'vuelve', 'portazo', 'grito', 'graznido', 'cuerpo', 'levanta', 'agarre', 'forcejeo', 'zafar', 'arrastra', 'papel', 'zumbido', 'sirena', 'chispa', 'cuchilla', 'cuello']) if (typeof ACH.audio.recipes['terror.' + k] !== 'function') miss.push(k);
  check('every sound exists', !miss.length, miss.join());
  // 8 the option
  ACH.opciones.set('sustos', 'off'); calm(); const sc = S().scares; S().tapCD = 0; S().negT = 0.01; S().next = 0.01; night(false); step(200, 100); check('SIN SUSTOS: nothing appears', !S().tap && !S().neg && !S().sil && S().scares === sc, JSON.stringify(ACH.debug.terror())); ACH.opciones.set('sustos', 'normal');
}
async function score() {   // the three themes, rendered offline: audible, no clipping, and they stop
  for (const [m, s] of [['calma', 0], ['caja', 0.6], ['caza', 1]]) {
    const c = new OfflineAudioContext(2, 22050 * 14, 22050), E = ACH.audio.partitura.nueva(c, c.destination); for (let t = 0.2; t < 14; t += 0.2) c.suspend(t).then(() => { E.tocar({ modo: t < 8 ? m : '', s: s }, 0.9); c.resume(); });
    E.tocar({ modo: m, s: s }, 0.9); const d = (await c.startRendering()).getChannelData(0); let pk = 0, a = 0, z = 0; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (!(v < 10)) pk = 99; pk = Math.max(pk, v); if (i > 22050 && i < 22050 * 8) a += v * v; if (i > 22050 * 13) z += v * v; }
    a = 10 * Math.log10(a / (22050 * 7)); z = 10 * Math.log10(z / 22050 + 1e-12); window.__K.check('score ' + m + ': audible, no clipping, ends', pk < 0.89 && a > -45 && z < a - 15, 'peak ' + pk.toFixed(2) + ', ' + a.toFixed(0) + ' dB → ' + z.toFixed(0) + ' dB');
  }
}
function types() {
  const { G, T, p, check, step, tap, calm } = window.__K, E = ACH.ent, seen = {};
  const list = G.zombies.filter(z => !z.social && !z.soc && !z.boss && !z.jefe && !z.presi && !z.macizo && (!z.loco || z.loco === 'camina') && !seen[z.type] && (seen[z.type] = 1));
  for (const z of list) {
    calm(); G.zombies.push(z); z.difHp = 1; z.x = p.x + 12; z.y = p.y; z.state = 'perseguir'; T.startGrab(G, z, { dmg: 10 }); step(10, 100); let n = 0; while (T.S.grab && n++ < 40) tap('KeyE'); check(z.type + ': escaped', !T.S.grab);
    E.hitZombie(G, z, 1, 0, { dmg: 99, src: 'bat' }); check(z.type + ': dies', z.state === 'muerto'); if (z.state !== 'muerto') continue;
    z.x = p.x + 40; z.y = p.y; z.vuelto = false; T.rise(G, z); z.hp = 1e3; /* Barranco's dogs may bite it as it gets up */ step(100, 100); check(z.type + ': gets up', z.state !== 'muerto' && z.hp > 0 && isFinite(z.x), z.state);
  }
  calm(); const N = ACH.terrorNotas.list(); check('two notes placed', N.length === 2, N.length); const V = ACH.animitas.list(); check('shrines placed', V.length >= 2, V.length);
  // the locked trunk: reachable, its combination is on the papers, a wrong one does not open it, the right one does
  const I = ACH.input, B = ACH.baules; B.nuevaPartida(); const b = B.list()[0]; check('trunk placed', !!b);
  if (b) {
    const W = ACH.world; let o = null; for (let a = 0; a < 16 && !o; a++) { const x = b.x + Math.cos(a / 2.55) * 16, y = b.y + Math.sin(a / 2.55) * 16; if (!W.collideCircle(x, y, 5)) o = [x, y]; } check('trunk can be reached', !!o && !B.abierto());
    const c = B.code(), txt = N.map(n => { ACH.terrorNotas.open(n); const q = document.querySelector('#terNota .dorso'), s = q ? q.textContent : ''; const w = performance.now(); while (performance.now() - w < 360); ACH.terrorNotas.close(); return s; }).join(' ');
    check('the papers give the combination', (txt.match(/\d/g) || []).join('') === c.join('') && B.sabe().join('') === c.join(''), txt);
    const malos = [];   // pararse junto a un papel, una animita o el baúl no puede disparar una escena (un jefe, un ascensor…)
    for (const q of N.concat(ACH.animitas.list(), B.list(), ACH.tableros.list())) { const e = [...Array(16).keys()].map(a => [q.x + Math.cos(a / 2.55) * 16, q.y + Math.sin(a / 2.55) * 16]).find(e => !ACH.world.collideCircle(e[0], e[1], 5)); if (!e) continue; calm(); p.x = e[0]; p.y = e[1]; step(20); if (G.state !== 'playing') { malos.push((q.x | 0) + ',' + (q.y | 0) + ' ' + G.state); break; } }
    check('no paper, shrine, trunk or fuse box starts a scene', !malos.length, malos.join(' '));
    if (o) { calm(); p.x = o[0]; p.y = o[1]; ACH.terror.S.hide = null; const n0 = ACH.inv.count('curitas') + ACH.inv.count('piedras'), wait = () => { const w = performance.now(); while (performance.now() - w < 260); };
      step(1, 100); I.press('KeyE'); step(1, 100); I.release('KeyE'); check('E shows the lock', !!B.S.open); if (!B.S.open) B.open(b); const t0 = G.time; step(30); check('the game waits', G.time === t0); wait();
      [(c[0] + 1) % 10, c[1], c[2]].forEach(n => B.tecla('Digit' + n)); B.tecla('KeyE'); check('a wrong combination does not open it', B.S.open && !B.abierto()); B.S.sel = 0; c.forEach(n => B.tecla('Digit' + n)); B.tecla('KeyE');
      check('the right one opens it', !B.S.open && B.abierto()); check('and there are supplies inside', ACH.inv.count('curitas') + ACH.inv.count('piedras') > n0); step(2, 100); check('once only', !B.near(G)); }
  }
  // a quiet start: nobody touches a player who stands still for the first 8 seconds
  ACH.game.loadLevel(ACH.game.levelId()); G.state = 'playing'; I.reset(); let hit = null; for (let i = 0; i < 480; i++) { if (G.state === 'intro') G.state = 'playing'; const h0 = G.player.hp; ACH.game.step(1); if (G.player.hp < h0 && hit === null) hit = G.time; } check('quiet start', hit === null, hit); check('no story zombie lies down', !G.zombies.some(z => z.lucho && z.state === 'muerto'));
  calm(); T.negStart(G); step(60 * 12, 100); ACH.noche.update(G); check('dark during La Negrura', ACH.noche.isNight() || ACH.noche.t > 0.9, ACH.noche.t);
  // the fuse boxes: only during La Negrura, E opens one, the world goes on, a hit lets go, four levers up bring the light back
  const F = ACH.tableros, L = F.list(); check('fuse boxes placed', L.length >= 2, L.length); if (!L.length) return; const q = L[0], at = [...Array(16).keys()].map(a => [q.x + Math.cos(a / 2.55) * 16, q.y + Math.sin(a / 2.55) * 16]).find(e => !ACH.world.collideCircle(e[0], e[1], 5)); check('fuse box can be reached', !!at); if (!at) return;
  const pl = G.player, go = () => { G.state = 'playing'; pl.x = at[0]; pl.y = at[1]; pl.z = 0; ACH.terror.S.hide = null; G.zombies.length = 0; pl.hp = 100; step(1, 100); }, abre = () => { go(); I.press('KeyE'); step(1, 100); I.release('KeyE'); step(1, 100); };
  calm(); ACH.noche.isNight = () => false; /* Cerro's night falls with the height */ T.negStart(G); step(60 * 7, 100); abre(); check('E opens the fuse box', !!F.S.open, JSON.stringify(T.S.near && T.S.near.k)); const t1 = G.time; step(30, 100); check('the world does not wait', G.time > t1 && !!F.S.open); pl.hp -= 10; step(1); check('a hit lets go', !F.S.open);
  abre(); check('it can be opened again', !!F.S.open); let sol = null; for (let m = 0; m < 16 && !sol; m++) { const w = F.S.sw.slice(); for (let i = 0; i < 4; i++) if (m >> i & 1) for (let k = i - 1; k <= i + 1; k++) if (k >= 0 && k < 4) w[k] ^= 1; if (w.every(v => v)) sol = m; }
  check('it is scrambled and has a solution', sol > 0, F.S.sw.join('')); const n9 = G.stats.tableros || 0; for (let i = 0; i < 4; i++) if (sol >> i & 1) F.tecla('Digit' + (i + 1)); check('four up close it', !F.S.open && (G.stats.tableros || 0) === n9 + 1); step(60 * 7, 100); check('and the light comes back', !T.S.neg && T.S.negK < 0.05, T.S.negK); go(); check('no fuse box with the light on', !F.near(G));
  // bodies stay a while, and turn their heads
  calm(); const mz = []; for (let i = 0; i < 9; i++) { const z = E.makeZombie('caminante', pl.x + 30 + i * 6, pl.y, { loco: 'camina', noMacizo: true }); z.state = 'muerto'; z.deadT = 3; z.vuelto = true; G.zombies.push(z); mz.push(z); } step(60 * 20, 100); const left = mz.filter(z => G.zombies.includes(z)).length; check('the six nearest bodies stay', left === 6, left); step(60 * 80, 100); check('not for ever', mz.every(z => !G.zombies.includes(z)));
}
(async () => {
  await new Promise(r => server.listen(0, r)); const url = 'http://127.0.0.1:' + server.address().port + '/';
  const jobs = [['logic', 'gambetta', logic]].concat(Object.keys(LEVELS).map(l => ['types', l, types]));
  const only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7); if (only) for (let i = jobs.length - 1; i >= 0; i--) if (!only.split(',').includes(jobs[i][0] === 'logic' ? 'logic' : jobs[i][1])) jobs.splice(i, 1);
  const sh = (process.argv.find(a => /^\d+\/\d+$/.test(a)) || '1/1').split('/').map(Number), mine = jobs.filter((j, i) => i % sh[1] === sh[0] - 1);
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); let bad = 0, total = 0;
  for (const [kind, lv, fn] of mine) {
    const c = await b.newContext({ viewport: { width: 480, height: 270 } }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    try {
      await p.goto(url + LEVELS[lv] + (LEVELS[lv].includes('?') ? '&' : '?') + 'gfx=clasico&iso=1&realista=0&webgl=1'); await p.waitForFunction(() => window.ACH && ACH.G && ACH.G.player && ['title', 'intro', 'playing'].includes(ACH.G.state), null, { timeout: 40000 });
      await p.evaluate(l => { if (l === 'gambetta' || l === 'cerro') { try { ACH.debug.start(); if (l === 'cerro') ACH.debug.level('cerro'); } catch (e) { /* ya */ } } }, lv);
      await p.waitForFunction(() => { if (ACH.G.state === 'title' && ACH.debug.start) ACH.debug.start(); return ACH.G.state === 'playing'; }, null, { timeout: 40000 }); await p.waitForTimeout(400);
      await p.evaluate(() => Object.assign(ACH.iso3d.C, { yaw: 0, yawU: 0 })); await p.evaluate(setup); await p.evaluate(fn); if (kind === 'logic') await p.evaluate(score); const r = await p.evaluate(() => window.__K.ok); total += r.length;
      const f = r.filter(x => !x.ok); bad += f.length + errs.length; console.log((f.length || errs.length ? 'FAIL ' : 'ok   ') + kind + ' ' + lv + '  ' + (r.length - f.length) + '/' + r.length);
      f.forEach(x => console.log('     ✗ ' + x.name + '  (' + x.info + ')')); errs.slice(0, 4).forEach(e => console.log('     JS: ' + e));
    } catch (e) { bad++; console.log('FAIL ' + kind + ' ' + lv + '  ' + e.message.split('\n')[0]); }
    await c.close();
  }
  await b.close(); server.close(); console.log((bad ? 'FAILED: ' + bad : 'ALL OK') + ' of ' + total); process.exit(bad ? 1 : 0);
})();
