// Combat lab: scripted fights in headless Chromium against the built game (juego/dist/index.html).
// Measures how fair and readable melee is: damage bursts when surrounded, how often swings miss,
// how long a mob takes to clear, and whether a bot that watches the zombies' wind-up can dodge bites.
// Usage (after building dist/):  node juego/tools/combat-lab.js [--json] [--only=texto] [--seeds=N]
// Since it. 8 the simulation runs at a fixed 1/60 s step without the frame loop, so the same seed gives the same fight.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..', 'dist');
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0]));
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  fs.createReadStream(f).pipe(res);
});

// Runs inside the page. Every scenario: same seeded RNG, default difficulty ACHORADO (damage ×1.3), no respawns, no night.
function scenario(opts) {
  return new Promise(function (resolve) {
    // v0.19 it. 8 (REVISION-JUEGO.md): paso fijo. Se para el bucle de cuadros y la simulación avanza con ACH.game.step (1/60 s):
    // con la misma semilla, la misma pelea en cada corrida (antes los cuadros reales gastaban azar distinto y la noche variaba mucho).
    var fixed = !opts.realtime && ACH.game && typeof ACH.game.step === 'function';
    var rafO = window.requestAnimationFrame, held = null;
    if (fixed) window.requestAnimationFrame = function (cb) { held = cb; return 0; };
    setTimeout(function () {   // deja terminar el cuadro que ya estaba en cola
    var G = ACH.G, E = ACH.ent, I = ACH.input, W = ACH.world;
    var seed = opts.seed || 1;
    Math.random = function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    try { ACH.dif.set(opts.dif || 'achorado'); } catch (e) { /* sin dificultad */ }
    // v0.19 it. 5: opts.night = noche cerrada (zombis al doble persiguiendo, amagos más cortos, +1 mordedor a la vez)
    try { if (ACH.noche) ACH.noche.force(!!opts.night); } catch (e) { /* sin noche */ }
    // it. 5: el calor del nivel queda fijo (opts.calor, 0 por defecto) para que el orden de los escenarios no cambie nada
    var origCalor = ACH.dif && ACH.dif.calor; if (origCalor) ACH.dif.calor = function () { return opts.calor || 0; };
    try { ACH.debug.hab({ pista: true, jefaPremio: true }); } catch (e) { /* sin habilidades */ }
    var closer = setInterval(function () { try { if (ACH.dialogo && ACH.dialogo.active && ACH.dialogo.active()) ACH.dialogo.close(); } catch (e) { /* nada */ } }, 50);
    G.safeT = 0; G.hitstop = 0;
    I.reset();
    var p = G.player, sx = W.start.x + 200, sy = W.start.y;
    // a clear spot near the start of the Gambetta
    for (var tries = 0; tries < 60 && W.collideCircle && W.collideCircle(sx, sy, 70); tries++) sx += 16;
    p.x = sx; p.y = sy; p.hp = 100; p.stamina = 100; p.exhausted = false; p.atkT = -1; p.atkCD = 0; p.dir = 'right';
    p.guitar.dur = p.guitar.max; p.held = null; p.invisT = 0; p.mercyT = 0;
    if (opts.weapon && ACH.armas && ACH.armas.equip) ACH.armas.equip(opts.weapon, 999);   // it. 9: pelear con un arma de la correa
    G.zombies.length = 0;
    G.qCD = 99;
    var zs = [];
    function spawn(type, ang, r, loco, macizo) {
      var x = sx + Math.cos(ang) * r, y = sy + Math.sin(ang) * r;
      // v0.19: macizo:true fuerza el caminante macizo; opts.mix deja el sorteo de la dificultad; si no, ninguno (escenarios de siempre)
      var z = E.makeZombie(type, x, y, { loco: loco || 'camina', macizo: !!macizo, noMacizo: !macizo && !opts.mix });
      if (ACH.zvar && ACH.zvar.assign) ACH.zvar.assign(z, Math.random, loco || 'camina');
      z.state = opts.aware ? 'perseguir' : z.state; z.lastX = sx; z.lastY = sy;
      G.zombies.push(z); zs.push(z); return z;
    }
    opts.spawn.forEach(function (s) { spawn(s.type || 'caminante', s.ang, s.r, s.loco, s.macizo); });
    G.stats = G.stats || {}; var c0 = G.stats.contras || 0, q0 = G.stats.quitesATiempo || 0;
    var t = 0, lastHp = p.hp, dmgEv = [], swings = 0, whiffs = 0, dashes = 0, kills0 = G.fans, warned = 0, warnedHits = 0;
    var maxTells = 0, cov = 0, covN = 0, trace = [], finished = false, deaths0 = G.deaths, deathPoll = setInterval(function () { if (G.state === 'dead' || G.deaths > deaths0) { if (lastHp > 0) dmgEv.push({ t: t, d: lastHp }); lastHp = 0; finish(); } }, 10);
    function finish() {
      if (finished) return; finished = true;
      clearInterval(closer); clearInterval(deathPoll); E.updatePlayer = origUpd; STUB.forEach(function (q) { q[0].update = q[1]; }); if (ACH.armas) ACH.armas.afterSwing = origAfter;
      I.reset();
      var live = G.zombies.filter(function (z) { return z.state !== 'muerto'; });
      var burst = 0;
      dmgEv.forEach(function (a) { var s = 0; dmgEv.forEach(function (b) { if (b.t >= a.t && b.t < a.t + 0.3) s += b.d; }); if (s > burst) burst = s; });
      var tot = dmgEv.reduce(function (s, a) { return s + a.d; }, 0);
      var dead = G.deaths > deaths0;
      if (opts.weapon && p.held && ACH.armas.stow) { try { ACH.armas.stow(); } catch (e) { /* nada */ } } if (opts.weapon) p.held = null;
      if (G.state === 'dead') ACH.debug.start(); p.hp = 100; G.deaths = deaths0;
      try { if (opts.night && ACH.noche) ACH.noche.force(false); ACH.dif.set('achorado'); if (origCalor) ACH.dif.calor = origCalor; } catch (e) { /* nada */ }
      resolve({ name: opts.name, time: +t.toFixed(2), died: dead, dmg: Math.round(tot), hitsTaken: dmgEv.length, burst03: Math.round(burst),
        kills: G.fans - kills0, left: live.length, swings: swings, whiffs: whiffs,
        whiffPct: swings ? Math.round(100 * whiffs / swings) : 0, dashes: dashes, telegraphs: warned, maxTells: maxTells, counters: (G.stats.contras || 0) - c0, goodDodges: (G.stats.quitesATiempo || 0) - q0, surround: covN ? +(cov / covN).toFixed(2) : undefined, trace: opts.debug ? JSON.stringify(trace) : undefined, zs: opts.debug ? G.zombies.map(function (z) { return z.state + ':' + z.atkCD.toFixed(2) + ':' + Math.round(Math.hypot(z.x - p.x, z.y - p.y)) + ':' + z.loco; }).join(' ') : undefined });
    }
    // it. 8: sin el guion del nivel (la mancha nocturna de la Gambetta cada 45 s, gallinazos, carretillas): solo la pelea del escenario
    var STUB = [ACH.gambetta, ACH.aves, ACH.cerro].filter(function (m) { return m && typeof m.update === 'function'; }).map(function (m) { var u = m.update; m.update = function () {}; return [m, u]; });
    var origUpd = E.updatePlayer, origAfter = ACH.armas && ACH.armas.afterSwing;
    if (ACH.armas) ACH.armas.afterSwing = function (G2, r) { if (r && r.kind) { swings++; if (!(r.hits > 0)) whiffs++; } return origAfter.apply(this, arguments); };
    E.updatePlayer = function (G2, dt) {
      t += dt;
      G2.respawnT = -1e9;
      if (ACH.noche && !opts.night) { try { ACH.noche.t = 0; } catch (e) { /* nada */ } }
      if (G.deaths > deaths0) { if (lastHp > 0) dmgEv.push({ t: t, d: lastHp }); lastHp = 0; finish(); return origUpd.apply(this, arguments); }
      if (p.hp < lastHp) dmgEv.push({ t: t, d: lastHp - p.hp });
      if (finished) return origUpd.apply(this, arguments);
      if (opts.debug && Math.floor(t * 20) !== Math.floor((t - dt) * 20)) trace.push([+t.toFixed(2), Math.round(p.x), Math.round(p.hp), +(p.dashT || 0).toFixed(2), p.dashEnd, +(G2.clock).toFixed(2)].concat(G2.zombies.map(function (z) { return z.state[0] + (z.tell || 0).toFixed(2) + '/' + Math.round(z.x); })));
      ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyY'].forEach(function (k) { I.release(k); });
      I.release('Space');
      var live = G2.zombies.filter(function (z) { return z.state !== 'muerto'; });
      if (opts.bot === 'dodgeonly' && p.hp > 0) {   // stands still; dashes away only when a visible wind-up is about to close
        var thr = null; live.forEach(function (z) { if (z.tell > 0 && z.tell < 0.2) thr = z; });
        if (thr && !(p.dashCD > 0) && !(p.dashT > 0)) { I.press(thr.x > p.x ? 'KeyA' : 'KeyD'); I.press('KeyY'); dashes++; }
      } else if (opts.bot !== 'afk' && live.length && p.hp > 0) {
        var best = null, bd = 1e9;
        live.forEach(function (z) { var d = Math.hypot(z.x - p.x, z.y - p.y); if (d < bd) { bd = d; best = z; } });
        var dx = best.x - p.x, dy = best.y - p.y;
        // dodge bot: only reacts to what the game shows (z.tell = visible wind-up)
        var threat = opts.bot === 'dodge' && live.some(function (z) { return z.tell > 0 && z.tell < 0.22 && Math.hypot(z.x - p.x, z.y - p.y) < 22; });
        if (threat && !(p.dashCD > 0) && p.stamina > 20) {
          var ax = -dx, ay = -dy;
          if (ax < -2) I.press('KeyA'); else if (ax > 2) I.press('KeyD');
          if (ay < -2) I.press('KeyW'); else if (ay > 2) I.press('KeyS');
          I.press('KeyY'); dashes++;
        } else if (bd > 18) {
          if (dx < -3) I.press('KeyA'); else if (dx > 3) I.press('KeyD');
          if (dy < -3) I.press('KeyW'); else if (dy > 3) I.press('KeyS');
        } else if (p.atkT < 0) {
          // a human on a keyboard: tap the dominant direction to turn toward the closest zombie
          p.dir = E.dirFromVec(dx, dy);
        }
        if (opts.bot === 'reader' || opts.bot === 'breaker') {   // v0.19: steps out of a sturdy zombie's wind-up and punishes the whiff (or hits non-sturdy ones normally)
          var danger = null, tgt = null;
          live.forEach(function (z) { var d2 = Math.hypot(z.x - p.x, z.y - p.y); if (z.macizo && z.tell > 0 && d2 < 30) danger = z; if (d2 <= 26 && (z.whiffT > 0 || (!z.macizo && !(z.tell > 0.25)) || (z.macizo && !(z.tell > 0) && z.state === 'golpeado'))) tgt = z; });
          // it. 9: breaker = con la comba, en vez de apartarse, la suelta apenas sale el «!» (rompe la guardia si el golpe llega antes de la mordida)
          if (opts.bot === 'breaker' && danger && danger.tell > 0.2 && Math.hypot(danger.x - p.x, danger.y - p.y) <= 24 && p.atkT < 0 && !(p.atkCD > 0) && p.stamina > 16) { tgt = danger; danger = null; }
          if (danger) {
            var ex = p.x - danger.x, ey = p.y - danger.y;
            if (ex < -1) I.press('KeyA'); else if (ex > 1) I.press('KeyD');
            if (ey < -1) I.press('KeyW'); else if (ey > 1) I.press('KeyS');
            if (danger.tell < 0.18 && !(p.dashCD > 0) && p.stamina > 20 && Math.hypot(ex, ey) < 22) { I.press('KeyY'); dashes++; }
          } else if (tgt) {
            p.dir = E.dirFromVec(tgt.x - p.x, tgt.y - p.y);
            if (p.stamina > 10 && p.atkT < 0 && !(p.atkCD > 0)) I.press('Space');
          }
        } else if (bd <= 24 && p.stamina > 10 && p.atkT < 0 && !(p.atkCD > 0)) I.press('Space');   // one tap per swing, only when it can come out
      }
      var nt = 0, near = [];
      live.forEach(function (z) { if (z.tell > 0) nt++; var dd = Math.hypot(z.x - p.x, z.y - p.y); if (dd < 40) near.push(Math.atan2(z.y - p.y, z.x - p.x)); });
      if (nt > maxTells) maxTells = nt;
      if (near.length >= 3) {   // cobertura: 1 − (mayor hueco angular / 2π) — 0 = todos del mismo lado, ~0,8 = rodeado parejo
        near.sort(function (a, b) { return a - b; });
        var gap = near[0] + 2 * Math.PI - near[near.length - 1];
        for (var gi = 1; gi < near.length; gi++) gap = Math.max(gap, near[gi] - near[gi - 1]);
        cov += 1 - gap / (2 * Math.PI); covN++;
      }
      live.forEach(function (z) { if (z.tell > 0 && !z._labTold) { z._labTold = 1; warned++; } if (!(z.tell > 0)) z._labTold = 0; });
      var r = origUpd.apply(this, arguments);
      lastHp = p.hp;
      if (t >= opts.maxT || (opts.bot !== 'afk' && !live.length)) finish();
      return r;
    };
    if (!fixed) return;
    var steps = 0, cap = Math.ceil((opts.maxT + 5) * 60);
    (function drive() {
      for (var k = 0; k < 120 && !finished; k++) {
        try { if (ACH.dialogo && ACH.dialogo.active && ACH.dialogo.active()) ACH.dialogo.close(); } catch (e) { /* nada */ }
        if (G.state === 'dead' || G.deaths > deaths0) { if (lastHp > 0) dmgEv.push({ t: t, d: lastHp }); lastHp = 0; finish(); break; }
        ACH.game.step(1);
        if (++steps > cap) finish();
      }
      if (!finished) { setTimeout(drive, 0); return; }
      window.requestAnimationFrame = rafO; if (held) { var h = held; held = null; rafO(h); }
    })();
    }, fixed ? 80 : 0);
  });
}

const SCEN = [
  // surrounded and doing nothing: how much can land at once?
  { name: 'afk-surrounded-5', bot: 'afk', aware: true, maxT: 4, seed: 7, spawn: [0, 1.26, 2.51, 3.77, 5.03].map(a => ({ ang: a, r: 24 })) },
  // a mob of 5 walkers; a simple "walk up and swing" player
  { name: 'fight-mob-5', bot: 'fight', aware: true, maxT: 25, seed: 11, spawn: [0, 1.26, 2.51, 3.77, 5.03].map(a => ({ ang: a, r: 70 })) },
  // zombies coming in on the diagonals: does the 4-way swing catch them?
  { name: 'fight-diagonals-4', bot: 'fight', aware: true, maxT: 25, seed: 5, spawn: [0.79, 2.36, 3.93, 5.5].map(a => ({ ang: a, r: 60 })) },
  // fast schoolkids (1 hp, 68 px/s, lunge)
  { name: 'fight-escolares-6', bot: 'fight', aware: true, maxT: 25, seed: 3, spawn: [0, 1.05, 2.1, 3.14, 4.19, 5.24].map(a => ({ type: 'escolar', ang: a, r: 80 })) },
  // a big mob of 8 for a longer fight: do they take turns and surround, or pile on?
  { name: 'fight-mob-8', bot: 'fight', aware: true, maxT: 30, seed: 21, spawn: [0, 0.4, 0.8, 1.2, 1.6, 2.0, 2.4, 2.8].map(a => ({ ang: a, r: 90 })) },
  // one walker, a player who only dodges what the game telegraphs: every bite should miss
  { name: 'dodge-only-1', bot: 'dodgeonly', aware: true, maxT: 6, seed: 17, spawn: [{ ang: 0, r: 30 }] },
  // a player who watches for the wind-up and dodges (only possible if the game shows one)
  { name: 'dodge-bot-mob-4', bot: 'dodge', aware: true, maxT: 25, seed: 13, spawn: [0, 1.57, 3.14, 4.71].map(a => ({ ang: a, r: 60 })) },
  // v0.19 (REVISION-JUEGO.md, it. 3): the sturdy «macizo» walker punishes blind mashing and pays the player who reads the «!»
  { name: 'mash-macizos-4', bot: 'fight', aware: true, maxT: 30, seed: 31, spawn: [0, 1.57, 3.14, 4.71].map(a => ({ ang: a, r: 60, macizo: true })) },
  { name: 'comba-macizos-4', bot: 'fight', weapon: 'comba', aware: true, maxT: 30, seed: 31, spawn: [0, 1.57, 3.14, 4.71].map(a => ({ ang: a, r: 60, macizo: true })) },
  { name: 'machete-macizos-4', bot: 'fight', weapon: 'machete', aware: true, maxT: 30, seed: 31, spawn: [0, 1.57, 3.14, 4.71].map(a => ({ ang: a, r: 60, macizo: true })) },
  { name: 'breaker-comba-macizos-4', bot: 'breaker', weapon: 'comba', aware: true, maxT: 30, seed: 31, spawn: [0, 1.57, 3.14, 4.71].map(a => ({ ang: a, r: 60, macizo: true })) },
  { name: 'reader-macizos-4', bot: 'reader', aware: true, maxT: 30, seed: 31, spawn: [0, 1.57, 3.14, 4.71].map(a => ({ ang: a, r: 60, macizo: true })) },
  { name: 'fight-mob-8-mix', bot: 'fight', aware: true, mix: true, calor: 0.5, maxT: 30, seed: 21, spawn: [0, 0.4, 0.8, 1.2, 1.6, 2.0, 2.4, 2.8].map(a => ({ ang: a, r: 90 })) },
  // v0.19 it. 5: lo más duro del juego (BRAVAZO de noche): ¿leer el «!» todavía alcanza?
  { name: 'bravazo-night-fight-6', bot: 'fight', aware: true, mix: true, calor: 1, dif: 'bravazo', night: true, maxT: 30, seed: 41, spawn: [0, 1.05, 2.1, 3.14, 4.19, 5.24].map(a => ({ ang: a, r: 80 })) },
  { name: 'bravazo-night-reader-6', bot: 'reader', aware: true, mix: true, calor: 1, dif: 'bravazo', night: true, maxT: 40, seed: 41, spawn: [0, 1.05, 2.1, 3.14, 4.19, 5.24].map(a => ({ ang: a, r: 80 })) },
  { name: 'bravazo-night-reader-3m', bot: 'reader', aware: true, dif: 'bravazo', night: true, maxT: 40, seed: 43, spawn: [0, 2.1, 4.19].map(a => ({ ang: a, r: 80, macizo: true })) }
];

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://localhost:${port}/index.html`);
  await page.waitForTimeout(1500);
  await page.evaluate(() => { ACH.debug.start(); });
  await page.waitForTimeout(800);
  const out = [];
  const only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7);   // --only=bravazo → solo esos escenarios
  // it. 8: --seeds=N corre cada escenario con N semillas y resume (una pelea es una muestra: el azar de los amagos cambia todo)
  const nSeeds = Math.max(1, parseInt((process.argv.find(a => a.startsWith('--seeds=')) || '').slice(8), 10) || 1);
  const sum = [];
  for (const s of SCEN.filter(x => !only || x.name.includes(only))) {
    const runs = [];
    for (let k = 0; k < nSeeds; k++) runs.push(await page.evaluate(scenario, Object.assign({}, s, { seed: (s.seed || 1) + k * 101 })));
    out.push(...runs);
    const avg = f => +(runs.reduce((a, r) => a + (+r[f] || 0), 0) / runs.length).toFixed(1);
    const dm = runs.map(r => r.dmg);
    sum.push({ name: s.name, runs: runs.length, deaths: runs.filter(r => r.died).length, dmgAvg: avg('dmg'), dmgMin: Math.min(...dm), dmgMax: Math.max(...dm),
      noDmg: runs.filter(r => !r.dmg).length, kills: avg('kills'), time: avg('time'), counters: avg('counters'), goodDodges: avg('goodDodges') });
  }
  await browser.close(); server.close();
  if (process.argv.includes('--json')) console.log(JSON.stringify(nSeeds > 1 ? sum : out, null, 1));
  else if (nSeeds > 1) console.table(sum);
  else console.table(out.map(r => { const o = {}; for (const k in r) if (r[k] !== undefined) o[k] = r[k]; return o; }));
  if (errors.length) { console.error('JS errors:\n' + errors.join('\n')); process.exit(1); }
});
