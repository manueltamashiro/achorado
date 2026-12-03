/* ACHORADO — engine/titina.js → ACH.titina (v0.19, contrato TITINA.md): Titina deja de «marcar zombies» y pasa a pelear.
   Pedido del dueño: la vista de paloma (Q marcaba a los zombies con flechas) no servía. Ahora Titina DISTRAE y CONFUNDE,
   y tiene su propia rama en el árbol (K ▸ TITINA) con apoyo en combate.

   Q (base, gratis)            ¡ALBOROTO!: vuela al montón de zombies de adelante y revolotea encima. Los que están cerca dejan a Alexander,
                               miran arriba y la persiguen manoteando al aire; cuando se va, quedan MAREADOS (no lo ven, se tambalean
                               y le pegan a lo que tengan al lado, incluso a otro zombie). Pegarle a un zombie distraído: ¡DESPREVENIDO! (daño ×2).
   ALBOROTO DE PLAZA (1–3)     más radio, más tiempo, más mareo y menos espera.
   PICOTAZO AL OJO (1–3)       Q otra vez con Titina en pleno alboroto: baja en picada y les pica el ojo a 1/2/3 zombies (ciegos y mareados 4–6 s).
   ALA CON ALA (1–3, pasiva)   en el hombro, a veces se suma al guitarrazo con un picotazo (¡PIC!).
   OJO EN LA NUCA (1–3, pas.)  le cuida la espalda: si un zombie amaga una mordida por detrás, chilla y le aletea en la cara (corta el amago y lo aturde).
   DESQUITE (1–2, pasiva)      si un golpe la saca del hombro, en vez de huir pica al que pegó y vuelve más rápido.
   BOMBARDEO CHALACO (1–3)     mantener Q: pasa en vuelo rasante por delante soltando «regalitos»: los que reciben uno quedan ciegos y mareados
                               y los charcos hacen resbalar a los zombies. Rango 3: si cae en 3 o más, «¡trae suerte!» (+20 sabor).

   Ganchos (todos protegidos; sin este archivo Q no hace nada y el resto del juego sigue igual):
     entities.js  updatePlayer → input(G, p, I, dt) · updateTitina → updateBird(G, dt) (true = ya la movió) · launchTitina → onLaunch(G, info)
                  updateZombie → zUpdate(G, z, dt) (true = ya lo manejó: distraído o mareado) · swingHit → onHit(G, z, killed, kind)
   G.qT / G.qCD siguen existiendo: G.qT = segundos que le quedan al alboroto (Miraflores: las abejas la siguen; el gato posa para el retrato).
   Los rangos viven en ACH.hab (árbol, persistencia, devolver puntos): ACH.hab.rank('alboroto'), etc. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};

  /* ---------------- Afinación ---------------- */
  // índice 0 = sin rango (la base, gratis); 1–3 = rangos del nodo
  var K = {
    alb: { r: [56, 68, 80, 92], t: [4, 5, 6, 7], cd: [15, 14, 12, 10], conf: [1.5, 2.5, 3.5, 4.5], reach: 150, ahead: 64, speed: 170, noise: 1.2 },
    pic: { n: [1, 2, 3], conf: [4, 5, 6], dmg: 0.5, find: 90, speed: 260, maxT: 3.5 },
    ala: { chance: [0.2, 0.3, 0.4], mul: [0.5, 0.75, 1], icd: 1.2 },
    nuca: { stun: [0.6, 0.9, 1.2], cd: [12, 9, 6], r: 34, push: 14 },
    desq: { away: [4, 2.5], conf: [0, 3], dmg: 0.5, speed: 240, maxT: 1.6 },
    bomb: { len: [90, 120, 150], blind: [2, 3, 4], cd: [30, 26, 22], hold: 0.4, every: 14, speed: 150, splat: 12, slipT: 6, slipR: 9, slipStun: 1, suerte: 20 },
    fight: { dmg: 0.5, cd: 1.0, reach: 16 },   // mareados: manotazos entre ellos
    distRefresh: 0.3, qBuffer: 0.25
  };
  var TXT = {
    alb: '¡ALBOROTO!', desp: '¡DESPREVENIDO!', pic: '¡AL OJO!', ala: '¡PIC!', nuca: '¡GRRÚ!', desq: '¡TOMA, PE!', regalo: '¡REGALITO!',
    resb: '¡RESBALÓN!', suerte: '¡TRAE SUERTE!', plaf: '¡PLAF!',
    t1: 'Titina los distrae: pégales mientras miran arriba',
    t1p: 'Titina los distrae · Q otra vez: picotazo al ojo',
    ocupada: 'Titina está ocupada'
  };

  /* ---------------- Estado ---------------- */
  var R = { holdT: -1, bombCD: 0, nucaCD: 0, alaCD: 0, pRef: null, deaths: -1, toldAlb: false,
    feathers: [], drops: [], splats: [], streaks: [],
    stats: { alb: 0, distracted: 0, confused: 0, infight: 0, pecks: 0, ala: 0, nuca: 0, desquite: 0, bomb: 0, bombHits: 0, slips: 0, desp: 0 } };
  function warn(k, e) { if (!warn[k]) { warn[k] = 1; console.warn('[ACHORADO] titina.' + k, e); } }
  function rk(id) { try { var H = ACH.hab; return H && typeof H.rank === 'function' ? (H.rank(id) | 0) : 0; } catch (e) { return 0; } }
  function sfx(n, d) { try { var a = ACH.audio; if (a && a.emit) a.emit(n, d); } catch (e) { /* el sonido nunca rompe */ } }
  function toast(s) { try { if (ACH.hud && ACH.hud.toast) ACH.hud.toast(s); } catch (e) { /* nada */ } }
  function wtext(x, y, s, c) { try { if (ACH.fx && ACH.fx.text) ACH.fx.text(x, y, s, c); } catch (e) { /* nada */ } }
  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function CFG() { return (ACH.ent && ACH.ent.CFG) || {}; }
  function isBoss(z) { return !!(z && (z.boss || z.jefe || z.dronBoss || z.presi)); }
  function zOk(z) { return z && z.state !== 'muerto' && !z.social && !isBoss(z); }
  function dirv(p) {
    if (typeof p.fpYaw === 'number') return [Math.cos(p.fpYaw), Math.sin(p.fpYaw)];   // primera persona: hacia la mira
    var D = ACH.ent && ACH.ent.DIRV; return (D && D[p.dir]) || [1, 0];
  }
  function speedOf(z) { var Z = ACH.ent && ACH.ent.ZT, d = Z && Z[z.type]; return (d && d.speed) || 32; }
  function hitZ(G, z, nx, ny, o) { try { return ACH.ent.hitZombie(G, z, nx, ny, o); } catch (e) { warn('hitZombie', e); return false; } }
  function moveZ(G, z, vx, vy, dt) {
    var hit = false;
    try {
      var W = ACH.world, want = { vx: vx, vy: vy };
      if (ACH.zvar && ACH.zvar.move && ACH.zvar.move(G, z, dt, want)) hit = !!want.hit;
      else { hit = W.moveCircle(z, vx * dt, vy * dt, CFG().zRadius || 5); z.moving = vx !== 0 || vy !== 0; }
    } catch (e) { warn('move', e); }
    if (vx < -0.5) z.flip = true; else if (vx > 0.5) z.flip = false;
    return hit;
  }
  function faceDir(t, dx) { if (Math.abs(dx) > 0.05) t.ang = dx < 0 ? Math.PI / 2 : -Math.PI / 2; }   // render.js: volando → flip si sin(ang) > 0 (mira a la izquierda)
  function feathers(x, y, n, col) {
    for (var i = 0; i < n; i++) { R.feathers.push({ x: x + rand(-3, 3), y: y + rand(-3, 3), vx: rand(-22, 22), vy: rand(-26, -4), t: 0, life: rand(0.6, 1.1), col: col || (Math.random() < 0.6 ? '#e8e4ec' : '#9aa0b4') }); }
    if (R.feathers.length > 80) R.feathers.splice(0, R.feathers.length - 80);
  }

  /* ---------------- Q: ¡alboroto!, picotazo y bombardeo ---------------- */
  function busyOut(t) { return t && t.state !== 'hombro'; }
  function pickTarget(G) {
    var p = G.player, v = dirv(p), r = K.alb.r[rk('alboroto')], best = null, bs = -1, i, j;
    for (i = 0; i < G.zombies.length; i++) {
      var z = G.zombies[i]; if (!zOk(z)) continue;
      var d = dist(p.x, p.y, z.x, z.y); if (d > K.alb.reach) continue;
      var n = 0, sx = 0, sy = 0;
      for (j = 0; j < G.zombies.length; j++) { var w = G.zombies[j]; if (!zOk(w) || dist(z.x, z.y, w.x, w.y) > r) continue; n++; sx += w.x; sy += w.y; }
      var front = ((z.x - p.x) * v[0] + (z.y - p.y) * v[1]) / (d || 1);
      var score = n + (front > 0.2 ? 0.6 : 0) - d / 400;
      if (score > bs) { bs = score; best = { x: sx / n, y: sy / n, z: z }; }
    }
    if (best) return best;
    return { x: p.x + v[0] * K.alb.ahead, y: p.y + v[1] * K.alb.ahead, z: null };
  }
  function launch(G, mode) {
    var p = G.player, t = G.titina;
    p.bird = false;
    t.state = 'volando'; t.mode = mode; t.t = 0; t.anim = t.anim || 0;
    t.x = p.x + 3; t.y = p.y - 1; t.z = 16; t.tz = null; t.queue = null; t.phase = null;
  }
  function startAlboroto(G) {
    var p = G.player, t = G.titina, r = rk('alboroto'), tg = pickTarget(G);
    launch(G, 'alboroto');
    R.albId = (R.albId || 0) + 1; t.albId = R.albId;
    t.phase = 'ida'; t.tx = tg.x; t.ty = tg.y; t.tz = tg.z; t.albT = K.alb.t[r]; t.albMax = t.albT; t.cooT = 0.5; t.noiseT = 0; t.orb = Math.random() * 6.28;
    G.qCD = K.alb.cd[r];
    R.stats.alb++;
    sfx('titina.launch', { x: p.x, y: p.y });
    wtext(p.x, p.y - 30, TXT.alb, '#ff2e88');
    if (!R.toldAlb) { R.toldAlb = true; toast(rk('picotazo') > 0 ? TXT.t1p : TXT.t1); }
    return true;
  }
  function endAlboroto(G) {
    var t = G.titina; if (!t || t.mode !== 'alboroto') return;
    t.state = 'volviendo'; t.mode = null; t.albT = 0;
    sfx('titina.return', { x: t.x, y: t.y });
  }
  function startPicada(G) {
    var t = G.titina, r = rk('picotazo'), n = K.pic.n[r - 1], list = [], i;
    for (i = 0; i < G.zombies.length; i++) { var z = G.zombies[i]; if (!zOk(z)) continue; var d = dist(t.x, t.y, z.x, z.y); if (d <= K.pic.find) list.push({ z: z, d: d }); }
    list.sort(function (a, b) { return a.d - b.d; });
    if (!list.length) { endAlboroto(G); return false; }
    t.mode = 'picada'; t.t = 0; t.albT = 0; t.queue = list.slice(0, n).map(function (o) { return o.z; }); t.tz = t.queue.shift();
    sfx('titina.squawk', { x: t.x, y: t.y });
    return true;
  }
  function startBomb(G) {
    var p = G.player, t = G.titina, r = rk('bombardeo'); if (!(r > 0)) return false;
    var v = dirv(p), len = K.bomb.len[r - 1];
    launch(G, 'bomb');
    t.bx0 = p.x + v[0] * 8; t.by0 = p.y + v[1] * 8; t.bx1 = t.bx0 + v[0] * len; t.by1 = t.by0 + v[1] * len; t.bvx = v[0]; t.bvy = v[1];
    t.bLen = len; t.bDone = 0; t.bNext = 6; t.bHits = 0; t.bRank = r; t.bSeen = [];
    R.bombCD = K.bomb.cd[r - 1]; G.qCD = Math.max(G.qCD || 0, 2);
    R.stats.bomb++;
    sfx('titina.launch', { x: p.x, y: p.y }); sfx('titina.squawk', { x: p.x, y: p.y });
    return true;
  }

  // Desde entities.updatePlayer (reemplaza la vista de paloma). Toca Q: alboroto; con Titina en alboroto, Q otra vez: picotazo (o la llama);
  // con el bombardeo aprendido y listo, mantener Q 0,4 s: bombardeo (soltar antes = alboroto).
  function input(G, p, I, dt) {
    var t = G.titina; if (!t || !p) return true;
    if (G.qCD > 0) G.qCD = Math.max(0, G.qCD - dt);
    if (R.bombCD > 0) R.bombCD = Math.max(0, R.bombCD - dt);
    var pr = !!(I && I.pressed('KeyQ')), dn = !!(I && I.down('KeyQ'));
    if (pr && t.state === 'volando' && t.mode === 'alboroto') {
      if (t.t > 0.2) { if (rk('picotazo') > 0) startPicada(G); else endAlboroto(G); }
      pr = false; p.qBuf = 0;
    }
    if (pr && p.bird) {
      if (rk('bombardeo') > 0 && R.bombCD <= 0) { R.holdT = 0; p.qBuf = 0; }
      else p.qBuf = K.qBuffer;
    } else if (pr && busyOut(t) && t.mode !== 'alboroto') say(TXT.ocupada);
    if (R.holdT >= 0) {
      if (!p.bird || p.hp <= 0) R.holdT = -1;
      else if (dn) { R.holdT += dt; if (R.holdT >= K.bomb.hold) { R.holdT = -1; startBomb(G); } }
      else { R.holdT = -1; if (G.qCD <= 0) startAlboroto(G); else p.qBuf = K.qBuffer; }
    }
    if (p.qBuf > 0 && R.holdT < 0) {
      if (p.bird && G.qCD <= 0 && p.hp > 0) { p.qBuf = 0; startAlboroto(G); }
      else p.qBuf -= dt;
    }
    G.qT = t.state === 'volando' && t.mode === 'alboroto' ? Math.max(0.01, t.albT || 0) : 0;
    return true;
  }
  var saidAt = {};
  function say(s) { var G = ACH.G, now = (G && G.clock) || 0; if (saidAt[s] !== undefined && now - saidAt[s] < 1.5 && now >= saidAt[s]) return; saidAt[s] = now; toast(s); }

  /* ---------------- Vuelo (desde entities.updateTitina) ---------------- */
  function flyTo(t, x, y, z, spd, dt) {
    var dx = x - t.x, dy = y - t.y, d = Math.sqrt(dx * dx + dy * dy), step = spd * dt;
    faceDir(t, dx);
    t.z += (z - t.z) * (1 - Math.exp(-6 * dt));
    if (d <= step + 1) { t.x = x; t.y = y; return true; }
    t.x += dx / d * step; t.y += dy / d * step; return false;
  }
  function distractAround(G, t, r, dt) {
    var conf = K.alb.conf[rk('alboroto')], n = 0;
    for (var i = 0; i < G.zombies.length; i++) {
      var z = G.zombies[i]; if (!zOk(z)) continue;
      if (dist(t.x, t.y, z.x, z.y) > r || z.titWoke === t.albId) continue;   // al que ya le pegaste en este alboroto no se vuelve a distraer
      if (!(z.titDistT > 0)) { R.stats.distracted++; z.titHopPh = Math.random() * 6.28; if (z.state === 'perseguir' || z.state === 'atacar') sfx('zombie.alert', { x: z.x, y: z.y, type: z.type }); }
      z.titDistT = K.distRefresh; z.titConfNext = Math.max(z.titConfNext || 0, conf);
      n++;
    }
    return n;
  }
  function stepAlb(G, t, dt) {
    var r = K.alb.r[rk('alboroto')];
    if (t.phase === 'ida') {
      if (t.tz && zOk(t.tz)) { t.tx += (t.tz.x - t.tx) * Math.min(1, dt * 2); t.ty += (t.tz.y - t.ty) * Math.min(1, dt * 2); }
      if (flyTo(t, t.tx, t.ty, 24, K.alb.speed, dt) || t.t > 1.6) { t.phase = 'aqui'; t.cx = t.tx; t.cy = t.ty; feathers(t.x, t.y - t.z, 4); }
      return;
    }
    // revolotea en círculos chiquitos encima del montón, sube y baja (los zombies saltan para agarrarla)
    t.orb += dt * 4.2;
    var px = t.cx + Math.cos(t.orb) * 11, py = t.cy + Math.sin(t.orb) * 6;
    faceDir(t, px - t.x); t.x = px; t.y = py; t.z = 22 + Math.sin(t.t * 5) * 4;
    t.albT -= dt;
    distractAround(G, t, r, dt);
    t.cooT -= dt; if (t.cooT <= 0) { t.cooT = rand(0.9, 1.4); sfx('titina.coo', { x: t.x, y: t.y }); if (Math.random() < 0.5) wtext(t.x, t.y - t.z - 10, TXT.nuca, '#e8e4ec'); }
    t.noiseT -= dt; if (t.noiseT <= 0) { t.noiseT = K.alb.noise; try { ACH.ent.emitNoise(G, t.cx, t.cy, r * 1.7); } catch (e) { warn('noise', e); } }   // el alboroto se oye: jala a los de más allá
    if (Math.random() < dt * 3) feathers(t.x, t.y - t.z, 1);
    if (t.albT <= 0) endAlboroto(G);
  }
  function peck(G, t, z, dmg, conf, txt) {
    var dx = z.x - t.x, dy = z.y - t.y, dl = Math.sqrt(dx * dx + dy * dy) || 1;
    var killed = hitZ(G, z, dx / dl, dy / dl, { dmg: dmg, knock: 10, src: 'titina', noCounter: true, from: { x: t.x, y: t.y } });
    if (killed === false && z.state !== 'muerto' && conf > 0) { z.titDistT = 0; z.titConfNext = 0; z.titConfT = Math.max(z.titConfT || 0, conf); R.stats.confused++; }
    feathers(z.x, z.y - 18, 5); wtext(z.x, z.y - 32, txt, '#ffe500');
    sfx('titina.peck', { x: z.x, y: z.y });
    R.stats.pecks++;
    return killed;
  }
  function stepPicada(G, t, dt) {
    var z = t.tz;
    if (!z || !zOk(z) || t.t > K.pic.maxT) {
      z = null; while (t.queue && t.queue.length && !z) { var q = t.queue.shift(); if (zOk(q)) z = q; }
      t.tz = z;
      if (!z) { t.state = 'volviendo'; t.mode = null; sfx('titina.return', { x: t.x, y: t.y }); return; }
    }
    if (flyTo(t, z.x, z.y - 2, 8, K.pic.speed, dt) || dist(t.x, t.y, z.x, z.y) < 6) {
      R.streaks.push({ x0: t.x, y0: t.y - 14, x1: z.x, y1: z.y - 20, t: 0 });
      peck(G, t, z, K.pic.dmg, K.pic.conf[rk('picotazo') - 1], TXT.pic);
      t.z = 18; t.tz = null; t.t = 0;
    }
  }
  function stepDesq(G, t, dt) {
    var z = t.tz;
    if (!z || !zOk(z) || t.t > K.desq.maxT) { toSusto(t); return; }
    if (flyTo(t, z.x, z.y - 2, 8, K.desq.speed, dt) || dist(t.x, t.y, z.x, z.y) < 6) {
      var r = rk('desquite');
      peck(G, t, z, K.desq.dmg, K.desq.conf[r - 1], TXT.desq);
      R.stats.desquite++;
      toSusto(t);
    }
  }
  function toSusto(t) {   // vuelve a dar vueltas sobre Alexander y regresa en «away» s (entities.js la trae de vuelta con su lógica de siempre)
    var away = t.away || (CFG().titinaAway || 6), full = CFG().titinaAway || 6;
    t.mode = 'susto'; t.t = Math.max(0, full - away); t.z = Math.max(t.z, 16); t.away = 0;
  }
  function stepBomb(G, t, dt) {
    var r = t.bRank || 1, step = K.bomb.speed * dt;
    if (t.phase !== 'pasada') {   // sube hasta el inicio de la pasada
      if (flyTo(t, t.bx0, t.by0, 34, K.bomb.speed * 1.3, dt) || t.t > 1) { t.phase = 'pasada'; }
      return;
    }
    t.bDone += step; t.x += t.bvx * step; t.y += t.bvy * step; t.z += (34 - t.z) * (1 - Math.exp(-6 * dt)); faceDir(t, t.bvx);
    t.bNext -= step;
    if (t.bNext <= 0) { t.bNext = K.bomb.every; R.drops.push({ x: t.x + rand(-2, 2), y: t.y + rand(-2, 2), z: t.z - 4, vz: 0, r: r, owner: t }); if (Math.random() < 0.5) feathers(t.x, t.y - t.z, 1); }
    if (t.bDone >= t.bLen) {
      if (r >= 3 && t.bHits >= 3) { try { if (ACH.hab && ACH.hab.addSabor) ACH.hab.addSabor(K.bomb.suerte); } catch (e) { /* nada */ } var p = G.player; wtext(p.x, p.y - 32, TXT.suerte, '#1fe07a'); }
      t.state = 'volviendo'; t.mode = null; t.phase = null; sfx('titina.return', { x: t.x, y: t.y });
    }
  }
  function landDrop(G, d) {
    var bl = K.bomb.blind[clampI(d.r, 1, 3) - 1], hits = 0, t = d.owner;
    for (var i = 0; i < G.zombies.length; i++) {
      var z = G.zombies[i]; if (!zOk(z)) continue;
      if (dist(d.x, d.y, z.x, z.y) > K.bomb.splat) continue;
      if (t && t.bSeen && t.bSeen.indexOf(z) >= 0) continue;
      if (t && t.bSeen) t.bSeen.push(z);
      z.titDistT = 0; z.titConfNext = 0; z.titConfT = Math.max(z.titConfT || 0, bl); z.titBlind = 1;
      wtext(z.x, z.y - 32, TXT.regalo, '#f2f2f2'); hits++; R.stats.bombHits++; R.stats.confused++;
    }
    if (t && hits) t.bHits = (t.bHits || 0) + hits;
    R.splats.push({ x: d.x, y: d.y, t: 0, life: K.bomb.slipT, seed: Math.random() * 1000 });
    if (R.splats.length > 30) R.splats.shift();
    sfx('titina.plop', { x: d.x, y: d.y });
  }
  function clampI(v, a, b) { return v < a ? a : v > b ? b : v; }

  // true = este módulo movió a Titina este paso (alboroto, picada, bombardeo, desquite); 'susto' y 'volviendo' siguen en entities.js
  function updateBird(G, dt) {
    tick(G, dt);
    var t = G.titina;
    if (!t || t.state !== 'volando' || !t.mode || t.mode === 'susto') return false;
    t.t += dt; t.anim += dt;
    if (t.mode === 'alboroto') stepAlb(G, t, dt);
    else if (t.mode === 'picada') stepPicada(G, t, dt);
    else if (t.mode === 'bomb') stepBomb(G, t, dt);
    else if (t.mode === 'desquite') stepDesq(G, t, dt);
    else return false;
    return true;
  }
  // un golpe la sacó del hombro (entities.launchTitina). info = {z: el zombie que pegaba, from: {x, y}}
  function onLaunch(G, info) {
    var t = G.titina; if (!t) return;
    t.mode = 'susto'; t.away = 0;
    var r = rk('desquite'); if (!(r > 0)) return;
    var z = info && info.z && zOk(info.z) ? info.z : null;
    if (!z && info && info.from) { var bd = 22; for (var i = 0; i < G.zombies.length; i++) { var q = G.zombies[i]; if (!zOk(q)) continue; var d = dist(q.x, q.y, info.from.x, info.from.y); if (d < bd) { bd = d; z = q; } } }
    if (!z) return;
    t.mode = 'desquite'; t.tz = z; t.t = 0; t.away = K.desq.away[r - 1];
  }

  /* ---------------- Cada paso: pasivas, regalitos, charcos y partículas ---------------- */
  function tick(G, dt) {
    var p = G.player, i; if (!p) return;
    if (R.pRef !== p || R.deaths !== G.deaths) {   // partida nueva o murió: sin regalitos ni esperas
      R.pRef = p; R.deaths = G.deaths; R.holdT = -1; R.drops.length = 0; R.splats.length = 0; R.streaks.length = 0;
      if (G.titina && G.titina.state === 'hombro') G.titina.mode = null;
    }
    if (R.nucaCD > 0) R.nucaCD -= dt;
    if (R.alaCD > 0) R.alaCD -= dt;
    // OJO EN LA NUCA: amago por la espalda → chilla y le aletea en la cara
    var rn = rk('nuca');
    if (rn > 0 && p.bird && p.hp > 0 && R.nucaCD <= 0) {
      var v = dirv(p);
      for (i = 0; i < G.zombies.length; i++) {
        var z = G.zombies[i]; if (!zOk(z) || !(z.tell > 0 || z.lungeTell > 0)) continue;
        var dx = z.x - p.x, dy = z.y - p.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d > K.nuca.r || d < 0.5) continue;
        if ((dx * v[0] + dy * v[1]) / d > 0) continue;   // por delante: eso lo ve Alexander
        z.tell = 0; z.lungeTell = 0; z.lungeT = 0; z.atkCD = Math.max(z.atkCD || 0, 1);
        var v0 = K.nuca.push * (1 - Math.exp(-((CFG().knockDecay) || 18) / 60)) * 60;
        z.kbx = dx / d * v0; z.kby = dy / d * v0; z.state = 'golpeado'; z.stunT = Math.max(z.stunT || 0, K.nuca.stun[rn - 1]);
        R.nucaCD = K.nuca.cd[rn - 1]; R.stats.nuca++;
        wtext(p.x - v[0] * 8, p.y - 30, TXT.nuca, '#ffe500'); feathers(p.x - v[0] * 6, p.y - 16, 6);
        R.streaks.push({ x0: p.x, y0: p.y - 16, x1: z.x, y1: z.y - 18, t: 0 });
        sfx('titina.squawk', { x: p.x, y: p.y });
        break;
      }
    }
    // regalitos que caen
    for (i = R.drops.length - 1; i >= 0; i--) {
      var dp = R.drops[i]; dp.vz += 260 * dt; dp.z -= dp.vz * dt;
      if (dp.z <= 0) { R.drops.splice(i, 1); landDrop(G, dp); }
    }
    // charcos: los zombies que pasan caminando se resbalan
    for (i = R.splats.length - 1; i >= 0; i--) {
      var s = R.splats[i]; s.t += dt; if (s.t >= s.life) { R.splats.splice(i, 1); continue; }
      for (var j = 0; j < G.zombies.length; j++) {
        var w = G.zombies[j]; if (!zOk(w) || !w.moving || w.titSlipT > 0 || w.state === 'golpeado') continue;
        if (dist(s.x, s.y, w.x, w.y) > K.bomb.slipR) continue;
        w.titSlipT = 2.5; w.state = 'golpeado'; w.stunT = Math.max(w.stunT || 0, K.bomb.slipStun); w.tell = 0; w.lungeTell = 0;
        wtext(w.x, w.y - 30, TXT.resb, '#3ad6ff'); R.stats.slips++;
        sfx('titina.plop', { x: w.x, y: w.y });
      }
    }
    for (i = 0; i < G.zombies.length; i++) { var q = G.zombies[i]; if (q.titSlipT > 0) q.titSlipT -= dt; }
    for (i = R.feathers.length - 1; i >= 0; i--) { var f = R.feathers[i]; f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= Math.exp(-2 * dt); f.vy += 30 * dt; if (f.t >= f.life) R.feathers.splice(i, 1); }
    for (i = R.streaks.length - 1; i >= 0; i--) { R.streaks[i].t += dt; if (R.streaks[i].t > 0.18) R.streaks.splice(i, 1); }
  }

  /* ---------------- Zombies distraídos y mareados (desde entities.updateZombie) ---------------- */
  function zUpdate(G, z, dt) {
    if (!(z.titDistT > 0) && !(z.titConfT > 0)) return false;
    if (!zOk(z)) { z.titDistT = 0; z.titConfT = 0; return false; }
    var t = G.titina, spd = speedOf(z);
    try { var nm = ACH.ent.nightMul(z); if (nm > 0) spd *= nm; } catch (e) { /* nada */ }
    if (z.titDistT > 0) {
      z.titDistT -= dt;
      var still = t && t.state === 'volando' && t.mode === 'alboroto';
      if (z.titDistT <= 0 || !still) {
        z.titDistT = 0;
        var c = z.titConfNext || 0; z.titConfNext = 0;
        if (c > 0) { z.titConfT = Math.max(z.titConfT || 0, c); R.stats.confused++; }
        else { z.state = 'investigar'; z.tx = t ? t.x : z.x; z.ty = t ? t.y : z.y; return true; }
      } else {
        // la persigue por debajo, mirando arriba y manoteando al aire: a Alexander ni lo ve
        z.state = 'investigar'; z.tell = 0; z.lungeTell = 0; z.lungeT = 0; z.tx = t.x; z.ty = t.y + 4;
        var dx = t.x - z.x, dy = t.y + 4 - z.y, dl = Math.sqrt(dx * dx + dy * dy);
        if (dl > 7) moveZ(G, z, dx / dl * spd * 0.85, dy / dl * spd * 0.85, dt);
        else { z.moving = false; if (dx < -0.5) z.flip = true; else if (dx > 0.5) z.flip = false; }
        return true;
      }
    }
    // mareado: tambalea al azar, no ve a nadie y le pega al que tenga al lado
    z.titConfT -= dt;
    if (z.titConfT <= 0) { z.titConfT = 0; z.titBlind = 0; z.state = 'deambular'; z.wT = 0.6; z.lostT = 0; return false; }
    z.state = 'investigar'; z.tell = 0; z.lungeTell = 0; z.lungeT = 0; z.tx = z.x; z.ty = z.y;
    if (z.titCD > 0) z.titCD -= dt;
    var near = null, nd = K.fight.reach;
    for (var i = 0; i < G.zombies.length; i++) { var w = G.zombies[i]; if (w === z || !zOk(w)) continue; var d = dist(z.x, z.y, w.x, w.y); if (d < nd) { nd = d; near = w; } }
    if (near) {
      var ex = near.x - z.x, ey = near.y - z.y, el = Math.sqrt(ex * ex + ey * ey) || 1;
      z.moving = false; if (ex < -0.5) z.flip = true; else if (ex > 0.5) z.flip = false;
      if (!(z.titCD > 0)) {
        z.titCD = K.fight.cd * rand(0.85, 1.2);
        hitZ(G, near, ex / el, ey / el, { dmg: K.fight.dmg, knock: 10, src: 'titina', noCounter: true, from: { x: z.x, y: z.y } });
        wtext(near.x, near.y - 30, TXT.plaf, '#ff8a2e'); sfx('hit', { x: near.x, y: near.y, type: near.type });
        R.stats.infight++;
        if (near.state !== 'muerto' && !(near.titConfT > 0) && !(near.titDistT > 0)) { near.titConfT = 1.2; }   // el que recibe se queda viendo estrellas un ratito
      }
      return true;
    }
    z.titWT = (z.titWT || 0) - dt;
    if (!(z.titWT > 0)) { z.titWT = rand(0.3, 0.7); var a = Math.random() * Math.PI * 2; z.titWX = Math.cos(a); z.titWY = Math.sin(a); }
    if (moveZ(G, z, z.titWX * spd * 0.55, z.titWY * spd * 0.55, dt)) z.titWT = 0;
    return true;
  }

  /* ---------------- Guitarrazo que conecta (desde entities.swingHit) ---------------- */
  function onHit(G, z, killed, kind) {
    var p = G.player; if (!p || !z) return;
    var dx = z.x - p.x, dy = z.y - p.y, dl = Math.sqrt(dx * dx + dy * dy) || 1, base = CFG().atkDmg || 1;
    // ¡DESPREVENIDO!: estaba mirando a Titina → el doble
    if (z.titDistT > 0) {
      z.titDistT = 0; z.titConfNext = 0; z.titWoke = G.titina ? G.titina.albId : 0;
      if (!killed && z.state !== 'muerto') { hitZ(G, z, dx / dl, dy / dl, { dmg: base, knock: 8, src: kind === 'guitar' ? 'guitar' : 'titina', noCounter: true }); }
      wtext(z.x, z.y - 40, TXT.desp, '#3ad6ff'); R.stats.desp++;
    }
    // ALA CON ALA: a veces se suma con un picotazo
    var ra = rk('alacon');
    if (ra > 0 && p.bird && R.alaCD <= 0 && z.state !== 'muerto' && Math.random() < K.ala.chance[ra - 1]) {
      R.alaCD = K.ala.icd; R.stats.ala++;
      hitZ(G, z, dx / dl, dy / dl, { dmg: base * K.ala.mul[ra - 1], knock: 6, src: 'titina', noCounter: true });
      R.streaks.push({ x0: p.x + 3, y0: p.y - 16, x1: z.x, y1: z.y - 18, t: 0 });
      feathers(z.x, z.y - 18, 4); wtext(z.x + 6, z.y - 26, TXT.ala, '#ffe500');
      sfx('titina.peck', { x: z.x, y: z.y });
    }
  }

  /* ---------------- Dibujo ---------------- */
  var Q_MARK = ['.###.', '#...#', '...#.', '..#..', '.....', '..#..'];
  var UP_MARK = ['..#..', '.#.#.', '#...#'];   // «^»: mira arriba, a Titina (el «!» amarillo es el amago de mordida de entities.js)
  function pix(ctx, rows, x, y, col) {
    ctx.fillStyle = '#131015';
    for (var r = 0; r < rows.length; r++) for (var c = 0; c < rows[r].length; c++) if (rows[r][c] === '#') ctx.fillRect(x + c + 1, y + r + 1, 1, 1);
    ctx.fillStyle = col;
    for (r = 0; r < rows.length; r++) for (c = 0; c < rows[r].length; c++) if (rows[r][c] === '#') ctx.fillRect(x + c, y + r, 1, 1);
  }
  function drawGround(ctx, G, cx, cy) {
    if (!R.splats.length) return;
    for (var i = 0; i < R.splats.length; i++) {
      var s = R.splats[i], a = s.t > s.life - 1 ? Math.max(0, s.life - s.t) : 1, x = Math.round(s.x - cx), y = Math.round(s.y - cy);
      ctx.globalAlpha = 0.85 * a;
      ctx.fillStyle = '#d8d8cc'; ctx.beginPath(); ctx.ellipse(x, y, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f4f4ec'; ctx.fillRect(x - 2, y - 1, 3, 1);
      ctx.fillStyle = '#6a6a5a'; ctx.fillRect(x + 1, y, 2, 1);
      var sd = s.seed; for (var k = 0; k < 4; k++) { var an = sd + k * 1.7, rr = 6 + (k % 2) * 2; ctx.fillStyle = '#e8e8dc'; ctx.fillRect(x + Math.round(Math.cos(an) * rr), y + Math.round(Math.sin(an) * rr * 0.6), 1, 1); }
    }
    ctx.globalAlpha = 1;
  }
  function drawScreen(ctx, G, cx, cy) {
    if (!G || !G.player) return;
    var i, t = G.clock || 0, V = (ACH.render && ACH.render.VIEW) || { w: 480, h: 270 };
    // radio del alboroto (anillo punteado tenue bajo Titina)
    var ti = G.titina;
    if (ti && ti.state === 'volando' && ti.mode === 'alboroto' && ti.phase === 'aqui') {
      var rr = K.alb.r[rk('alboroto')], ccx = Math.round(ti.cx - cx), ccy = Math.round(ti.cy - cy);
      ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 6); ctx.strokeStyle = '#ff2e88'; ctx.lineWidth = 1; ctx.setLineDash([2, 3]);
      ctx.beginPath(); ctx.ellipse(ccx, ccy, rr, rr * 0.62, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
      var fr = Math.max(0, ti.albT / (ti.albMax || 1));   // reloj del alboroto sobre Titina
      ctx.fillStyle = '#131015'; ctx.fillRect(Math.round(ti.x - cx) - 7, Math.round(ti.y - ti.z - cy) - 14, 14, 3);
      ctx.fillStyle = '#ff2e88'; ctx.fillRect(Math.round(ti.x - cx) - 6, Math.round(ti.y - ti.z - cy) - 13, Math.round(12 * fr), 1);
    }
    // marcas sobre los zombies: «^» distraído (mira arriba), «?» y estrellas mareado
    for (i = 0; i < G.zombies.length; i++) {
      var z = G.zombies[i]; if (z.state === 'muerto' || (!(z.titDistT > 0) && !(z.titConfT > 0))) continue;
      var zx = Math.round(z.x - cx), zy = Math.round(z.y - cy) - 30;
      if (zx < -10 || zy < -20 || zx > V.w + 10 || zy > V.h + 20) continue;
      if (z.titDistT > 0) {
        var hop = Math.round(Math.abs(Math.sin(t * 7 + (z.titHopPh || 0))) * 3);
        pix(ctx, UP_MARK, zx - 2, zy - hop, '#ff2e88');
      } else {
        pix(ctx, Q_MARK, zx - 2, zy - 2, z.titBlind ? '#f2f2f2' : '#ff2e88');
        for (var k = 0; k < 3; k++) {   // estrellitas que giran
          var a = t * 5 + k * 2.09 + (z.animT || 0), sx = zx + Math.round(Math.cos(a) * 7), sy = zy + 8 + Math.round(Math.sin(a) * 2.5);
          ctx.fillStyle = '#131015'; ctx.fillRect(sx, sy + 1, 2, 1);
          ctx.fillStyle = k === 1 ? '#ffffff' : '#ffe500'; ctx.fillRect(sx, sy, 2, 1); ctx.fillRect(sx, sy - 1, 1, 3);
        }
      }
    }
    // regalitos en el aire
    for (i = 0; i < R.drops.length; i++) {
      var d = R.drops[i], dx = Math.round(d.x - cx), dy = Math.round(d.y - d.z - cy);
      ctx.fillStyle = '#131015'; ctx.fillRect(dx, dy + 1, 2, 3); ctx.fillStyle = '#f2f2ea'; ctx.fillRect(dx, dy, 2, 3);
    }
    // trazos de picada
    for (i = 0; i < R.streaks.length; i++) {
      var s = R.streaks[i]; ctx.globalAlpha = 1 - s.t / 0.18; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(Math.round(s.x0 - cx) + 0.5, Math.round(s.y0 - cy) + 0.5); ctx.lineTo(Math.round(s.x1 - cx) + 0.5, Math.round(s.y1 - cy) + 0.5); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // plumas
    for (i = 0; i < R.feathers.length; i++) {
      var f = R.feathers[i], fa = f.t / f.life; ctx.globalAlpha = fa > 0.6 ? Math.max(0, 1 - (fa - 0.6) / 0.4) : 1;
      var fx = Math.round(f.x - cx), fy = Math.round(f.y - cy), wob = Math.round(Math.sin(f.t * 10));
      ctx.fillStyle = f.col; ctx.fillRect(fx + wob, fy, 2, 1); ctx.fillRect(fx + wob + 1, fy + 1, 1, 1);
    }
    ctx.globalAlpha = 1;
  }
  try {
    var DH = ACH.drawHooks = ACH.drawHooks || { ground: [], ysort: [], air: [], screen: [] };
    ['ground', 'ysort', 'air', 'screen'].forEach(function (k) { if (!Array.isArray(DH[k])) DH[k] = []; });
    DH.ground.push(drawGround); DH.screen.push(drawScreen);
  } catch (e) { warn('drawHooks', e); }

  /* ---------------- API ---------------- */
  function info() {
    var G = ACH.G, t = G && G.titina;
    return { state: t ? t.state : null, mode: t ? t.mode || null : null, qT: G ? +(G.qT || 0).toFixed(2) : 0, qCD: G ? +(G.qCD || 0).toFixed(2) : 0,
      bombCD: +R.bombCD.toFixed(2), nucaCD: +Math.max(0, R.nucaCD).toFixed(2), holdT: R.holdT,
      ranks: { alboroto: rk('alboroto'), picotazo: rk('picotazo'), alacon: rk('alacon'), nuca: rk('nuca'), desquite: rk('desquite'), bombardeo: rk('bombardeo') },
      distracted: G ? G.zombies.filter(function (z) { return z.titDistT > 0; }).length : 0, confused: G ? G.zombies.filter(function (z) { return z.titConfT > 0; }).length : 0,
      splats: R.splats.length, drops: R.drops.length, stats: JSON.parse(JSON.stringify(R.stats)) };
  }
  ACH.titina = {
    K: K, input: input, updateBird: updateBird, onLaunch: onLaunch, zUpdate: zUpdate, onHit: onHit, info: info,
    bombCD: function () { return R.bombCD; }
  };
  ACH.debug = ACH.debug || {};
  // ACH.debug.titina() → estado · .alboroto() · .picada() · .bomb() · .cd0() (sin esperas). Los rangos: ACH.debug.hab({rangos:{picotazo:3, …}})
  var DBG = ACH.debug.titina = function () { return info(); };
  function g0() { var G = ACH.G; if (!G || !G.player || !G.titina) return null; return G; }
  DBG.alboroto = function () { var G = g0(); if (!G) return 'sin juego'; if (G.titina.state !== 'hombro') { G.titina.state = 'hombro'; G.player.bird = true; } startAlboroto(G); return info(); };
  DBG.picada = function () { var G = g0(); if (!G) return 'sin juego'; if (G.titina.mode !== 'alboroto') return 'no-alboroto'; if (!(rk('picotazo') > 0)) return 'no-picotazo'; startPicada(G); return info(); };
  DBG.bomb = function () { var G = g0(); if (!G) return 'sin juego'; if (G.titina.state !== 'hombro') { G.titina.state = 'hombro'; G.player.bird = true; } return startBomb(G) ? info() : 'no-bombardeo'; };
  DBG.cd0 = function () { var G = g0(); if (G) G.qCD = 0; R.bombCD = 0; R.nucaCD = 0; R.alaCD = 0; return info(); };
})();
