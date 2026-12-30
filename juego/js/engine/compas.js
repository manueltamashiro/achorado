/* ACHORADO — js/engine/compas.js → ACH.compas: LA PELEA VA AL COMPÁS (COMPAS.md).
   La música que suena manda: el pulso sale del registro de compases del motor de música de cada nivel (engine.compas()), no de un reloj aparte.
     · golpe a tiempo (±tol del pulso): más daño, la mitad de aliento y ALEXANDER TOCA: cada golpe seguido es la nota que sigue de un punteo
       en el tono del tema, puesta en la rejilla de la música;
     · la JARANA (0–100, 4 escalones) sube con golpes a tiempo, paradas, contras y quites; baja si te pegan o te enfrías;
     · los zombies también oyen: el amago de la mordida termina en el pulso (snapTell);
     · tumbar al último de una mancha frena el tiempo un instante y cierra con un acorde.
   Sin audio (o en silencio) hay un reloj propio de 100 bpm sobre G.clock: el marcador se ve igual y se puede jugar sin oír.
   Opciones (ACH.opciones): compas 'normal' | 'facil' | 'off' · compasMs (ajuste fino de sincronía, ms).
   API: beat() · judge() · onSwing(G, w) · onHit(...) · snapTell(s) · add(n, motivo) · level() · value() · slowmo(s, k) · timeScale(dt) */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var P = {
    tol: { normal: 0.105, facil: 0.17 },           // s a cada lado del pulso
    dmg: 1.25, lvDmg: 0.06, refund: 0.5,           // golpe a tiempo · por escalón de jarana · aliento que devuelve
    gain: 13, kill: 5, off: -13, offMax: 12, tech: 11, hurt: -22,
    grace: 3.2, decay: 11, top: 6,                 // s sin enfriarse · puntos/s · s que aguanta llena
    splash: 30, splashDmg: 0.5, splashPush: 34,
    snapMin: 0.27, snapMax: 0.56, fallbackBpm: 100,
    mob: 4, mobT: 14, mobR: 300                    // tumbar 4 en 14 s y que no quede nadie persiguiendo = fin de la tocada
  };
  var NAMES = ['', '¡ESO!', '¡SABROSO!', '¡QUÉ JARANA!', '¡ACHORADO!'], COLS = ['#8f8a99', '#3ad6ff', '#3dff8a', '#ffe500', '#ff2e88'];
  var S = { g: 0, lv: 0, last: -9, top: 0, streak: 0, press: -9, swing: null, swingN: 0, kills: [], note: 0, noteAt: -9, slowT: 0, slowD: 0, slowK: 1, flash: 0, good: 0, shown: 0, seen: 0, ending: 0 };

  function G0() { return ACH.G; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function opt(k, d) { var o = ACH.opciones, v = o ? o.get(k) : undefined; return v === undefined ? d : v; }
  function mode() { var m = opt('compas', 'normal'); return m === 'off' || m === 'facil' ? m : 'normal'; }
  function calma() { return !!opt('calma', false); }
  function text(x, y, s, c) { if (ACH.fx && ACH.fx.text) ACH.fx.text(x, y, s, c); }
  function st(k, n) { var G = G0(); if (G && G.stats) G.stats[k] = (G.stats[k] || 0) + (n || 1); }

  /* =====================================================================================================
   *  EL RELOJ: lo que el jugador OYE ahora, sacado del programador de notas
   * ===================================================================================================== */
  function src() {
    var A = ACH.audio, e = A && A.musicEngine, r = null;
    if (!A || !A.ctx || A.ctx.state !== 'running' || !e || !e.compas) return null;
    try { r = e.compas(); } catch (x) { r = null; }
    return r && r.bars && r.bars.length ? r : null;
  }
  function latency(c) { var l = +c.outputLatency; if (!(l > 0)) l = +c.baseLatency || 0; return clamp(l, 0, 0.35) + (ACH.audio && ACH.audio.chainLatency ? ACH.audio.chainLatency() : 0.006); }   // compresores del motor (maestro + pegamento de la música)
  function pulseOf(b) {   // cada motor anota el compás a su modo
    var u = b.sd ? b.sd * 4 : b.bd ? b.bd / 4 : b.u, n = b.nb || 4;
    if (u < 0.36 && n % 2 === 0) { u *= 2; n /= 2; }   // 172 bpm: se marca a la mitad, que es como se zapatea
    return { u: u, n: n };
  }
  function beat() {
    var r = src(), G = G0();
    if (r) {
      var t = r.ctx.currentTime - latency(r.ctx) - (+opt('compasMs', 0) || 0) / 1000, B = r.bars, b = null, i;
      for (i = B.length - 1; i >= 0; i--) if (B[i].t <= t && (!b || B[i].t > b.t)) b = B[i];
      if (b) {
        var q = pulseOf(b), x = (t - b.t) / q.u, k = Math.floor(x);
        if (x < q.n + 1.5) return { t: t, t0: b.t, per: q.u, phase: x - k, k: k, first: k === 0, src: 'audio', key: r.key, ctx: r.ctx };
      }
    }
    var per = 60 / P.fallbackBpm, y = ((G && G.clock) || 0) / per, ky = Math.floor(y);
    return { t: (G && G.clock) || 0, t0: 0, per: per, phase: y - ky, k: ky, first: ky % 4 === 0, src: 'reloj', key: { r: 69, mn: true }, ctx: null };
  }
  // s al pulso más cercano: negativo = llegaste antes, positivo = después
  function offset(b, ago) { var x = b.phase * b.per - (ago || 0); while (x < -b.per / 2) x += b.per; return x > b.per / 2 ? x - b.per : x; }
  function judge(ago) {
    if (mode() === 'off') return { on: false, off: 0, per: 0.6 };
    var b = beat(), o = offset(b, ago);
    return { on: Math.abs(o) <= Math.min(P.tol[mode()], b.per * 0.3), off: o, per: b.per, b: b };
  }
  // entities.js: el amago de una mordida dura lo que falte para el pulso (o medio pulso) más cercano a lo de siempre
  function snapTell(s) {
    if (mode() === 'off') return s;
    var b = beat(), h = b.per / 2, d = (Math.ceil(b.phase * 2) - b.phase * 2) * h, best = s, e = 9;
    for (; d <= P.snapMax; d += h) if (d >= P.snapMin && Math.abs(d - s) < e) { e = Math.abs(d - s); best = d; }
    return best;
  }

  /* =====================================================================================================
   *  LA GUITARRA: el punteo que sale de los golpes (cuerda pulsada, Karplus-Strong)
   * ===================================================================================================== */
  var SC = { mn: [0, 3, 5, 7, 10], mj: [0, 2, 4, 7, 9] };
  // frases de 8 en grados de la pentatónica: suben con la racha y resuelven en la tónica
  var FR = [[0, 2, 3, 2, 4, 3, 2, 0], [5, 4, 3, 4, 2, 3, 1, 0], [0, 3, 5, 4, 7, 5, 4, 5], [7, 8, 7, 5, 4, 5, 3, 5]], bufs = {}, out = null;
  function pluckBuf(c, m, hard) {
    var key = m + (hard ? 'h' : ''); if (bufs[key] && bufs[key].sampleRate === c.sampleRate) return bufs[key];
    var sr = c.sampleRate, f = 440 * Math.pow(2, (m - 69) / 12), N = Math.max(8, Math.round(sr / f - 0.5)), n = Math.floor(sr * 0.9);
    var b = c.createBuffer(1, n, sr), y = b.getChannelData(0), ring = new Float32Array(N), lp = 0, i, sd = m * 7919 + 13, g = Math.pow(10, -3 / (0.95 * f));
    for (i = 0; i < N; i++) { sd = (sd * 16807) % 2147483647; lp += (hard ? 0.75 : 0.5) * ((sd / 1073741823.5 - 1) - lp); ring[i] = lp; }
    for (i = 0; i < n; i++) {
      var a = ring[i % N], d = ring[(i + 1) % N]; ring[i % N] = g * 0.5 * (a + d);
      y[i] = (hard ? Math.tanh(a * 3.2) * 0.5 : a) * Math.min(1, (n - i) / 2400);
    }
    bufs[key] = b; return b;
  }
  // unos motores dicen si el tono es menor (mn); otros dan las notas del acorde (pcs)
  function minor(key) { if (!key) return true; if (key.mn !== undefined || !key.pcs) return !!key.mn; var r = key.r % 12; function has(n) { return key.pcs.some(function (x) { return ((x % 12) + 12) % 12 === (r + n) % 12; }); } return has(3) && !has(4); }
  function noteAt(key, deg) { var s = minor(key) ? SC.mn : SC.mj, r = (key && key.r) || 69; while (r > 71) r -= 12; while (r < 60) r += 12; return r + 12 * Math.floor(deg / 5) + s[((deg % 5) + 5) % 5]; }
  function dest(c) {
    if (out && out.ctx === c) return out.n;
    var A = ACH.audio, n = c.createGain(), lp = c.createBiquadFilter(); n.gain.value = 0.55; lp.type = 'lowpass'; lp.frequency.value = 4600;
    n.connect(lp); lp.connect((A.bus && A.bus.sfx) || c.destination); if (A.reverbSend) { var w = c.createGain(); w.gain.value = 0.35; lp.connect(w); w.connect(A.reverbSend); }
    out = { ctx: c, n: n }; return n;
  }
  function pluck(c, m, t, vel, hard) {
    var s = c.createBufferSource(), g = c.createGain(); s.buffer = pluckBuf(c, m, hard); g.gain.value = vel; s.connect(g); g.connect(dest(c)); s.start(Math.max(t, c.currentTime + 0.002));
  }
  function grid(b) {   // la semicorchea que sigue, si está cerca; si no, ya
    var c = b.ctx, sub = b.per / 4, now = c.currentTime, k = Math.ceil((now + 0.004 - b.t0) / sub), t = b.t0 + k * sub;
    return t - now < 0.085 ? t : now + 0.003;
  }
  function lick() {
    var b = beat(), G = G0(); if (!b.ctx) return;
    var now = (G && G.clock) || 0; if (now - S.noteAt > 2.4) S.note = 0; S.noteAt = now;
    var f = FR[Math.min(3, Math.floor(S.note / 8) % 4)], d = f[S.note % 8] + (S.lv >= 3 ? 5 : 0), t = grid(b), v = 0.5 + 0.08 * S.lv, hard = S.lv >= 3; S.note++;
    try {
      pluck(b.ctx, noteAt(b.key, d), t, v, hard);
      if (S.lv >= 2) pluck(b.ctx, noteAt(b.key, d + 2), t + 0.012, v * 0.6, hard);
      if (S.lv >= 4) pluck(b.ctx, noteAt(b.key, d - 5), t + 0.004, v * 0.8, true);
    } catch (e) { /* el sonido nunca rompe el juego */ }
  }
  function chord(up) {
    var b = beat(); if (!b.ctx) return;
    try { var t = grid(b); (up ? [0, 2, 3, 5, 7] : [-5, -2, 0, 2, 5]).forEach(function (d, i) { pluck(b.ctx, noteAt(b.key, d), t + i * 0.022, 0.62, true); }); } catch (e) { /* nada */ }
  }

  /* =====================================================================================================
   *  LA JARANA
   * ===================================================================================================== */
  function level() { return S.lv; }
  function setG(v) {
    var G = G0(), p = G && G.player, l0 = S.lv; S.g = clamp(v, 0, 100);
    S.lv = S.g >= 100 ? 4 : S.g >= 75 ? 3 : S.g >= 50 ? 2 : S.g >= 25 ? 1 : 0;
    if (l0 === 4 && S.lv === 3 && S.g > 80) S.lv = 4;   // el último escalón no parpadea en el borde
    if (S.lv > l0 && p) {
      S.flash = 1; if (S.lv === 4) S.top = P.top;
      text(p.x, p.y - 44, NAMES[S.lv], COLS[S.lv]); chord(S.lv === 4);
      if (S.lv === 4) { if (ACH.fx && ACH.fx.shake) ACH.fx.shake(4, 0.25); slowmo(0.22, 0.4); }
      if (G.stats) G.stats.jarana = Math.max(G.stats.jarana || 0, S.lv);
    }
  }
  function add(n, why) { if (!playing()) return; if (n > 0) S.last = clock(); if (why) st(why); setG(S.g + n); }
  function clock() { var G = G0(); return (G && G.clock) || 0; }
  function playing() { var G = G0(); return !!(G && G.state === 'playing' && G.player && G.player.hp > 0); }

  // entities.js startSwing: el golpe ya tiene su estilo (esgrima.js); aquí se juzga la PULSACIÓN, no el contacto
  function onSwing(G, w) {
    var ago = clock() - S.press, held = !(S.press > -9) || ago > 0.35;   // tecla dejada apretada: golpe normal, ni premio ni castigo
    var J = held ? { on: false, off: 0 } : judge(clamp(ago, 0, 0.3)), v = {}, k; S.press = -9; for (k in w) v[k] = w[k];
    v.base = w.base || w; v.compas = J.on; v.compasOff = J.off; v.held = held;
    v.dmg = w.dmg * (J.on && S.streak > 0 ? P.dmg * (1 + P.lvDmg * S.lv) : 1);   // el daño extra pide dos seguidos a compás: aporrear acierta de casualidad, pero no encadena
    if (J.on) v.cost = Math.round(w.cost * P.refund);
    S.swing = v; S.swingN++; S.hitN = 0; return v;
  }
  // entities.js swingHit, al final: hits = zombies a los que les dio, kills = tumbados
  function onSwingEnd(G, w, hits, kills, hx, hy) {
    if (!w || !hits) return;
    var p = G.player; st('golpes');
    if (mode() === 'off') { add(P.gain * 0.6 + kills * P.kill); return; }
    if (w.held) { add(2); return; }
    if (!w.compas) { S.streak = 0; S.good = -1; S.goodT = 0.25; if (S.g > P.offMax) setG(S.g + P.off); return; }
    S.streak++; S.good = 1; S.goodT = 0.35; st('compas');
    if (G.stats) G.stats.racha = Math.max(G.stats.racha || 0, S.streak);
    lick(); add(P.gain + kills * P.kill);
    if (ACH.hab && ACH.hab.addSabor) ACH.hab.addSabor(S.lv >= 2 ? 3 : 1);
    if (S.lv >= 3 && kills) p.hp = Math.min(p.hpMax || ACH.ent.CFG.hpMax, p.hp + 2 * kills);
    if (S.streak <= 3 || S.streak % 8 === 0) text(p.x, p.y - 34, S.streak >= 8 ? '¡A COMPÁS! ×' + S.streak : '¡A COMPÁS!', COLS[Math.max(1, S.lv)]);
    if (S.streak === 3 && ACH.tuto && ACH.tuto.hecho) ACH.tuto.hecho('compas');
    if (S.lv === 4 && hx !== undefined) splash(G, hx, hy);
  }
  // ¡ACHORADO!: el golpe a tiempo suelta una onda que empuja a los de al lado
  function splash(G, x, y) {
    var Z = G.zombies.slice(), p = G.player;
    for (var i = 0; i < Z.length; i++) {
      var z = Z[i], dx = z.x - x, dy = z.y - y, d = Math.sqrt(dx * dx + dy * dy);
      if (z.state === 'muerto' || z.social || d < 1 || d > P.splash) continue;
      var ax = z.x - p.x, ay = z.y - p.y, l = Math.sqrt(ax * ax + ay * ay) || 1;
      try { ACH.ent.hitZombie(G, z, ax / l, ay / l, { dmg: P.splashDmg, knock: P.splashPush, src: 'compas', noCounter: true }); } catch (e) { /* nada */ }
    }
    S.wave = { x: x, y: y, t: 0 };
  }
  function onHurt(dmg) { S.streak = 0; st('dano', Math.round(dmg)); if (S.g > 0) setG(S.g + P.hurt); if (S.lv < 4) S.top = 0; }

  // tumbar al último de una mancha: el tiempo se frena y la guitarra cierra
  function onKill(G, z) {
    var now = clock(), i; S.kills.push(now); while (S.kills.length && now - S.kills[0] > P.mobT) S.kills.shift();
    if (S.kills.length < P.mob) return;
    for (i = 0; i < G.zombies.length; i++) {
      var o = G.zombies[i]; if (o === z || o.state === 'muerto' || o.social) continue;
      if (o.state !== 'perseguir' && o.state !== 'atacar' && o.state !== 'golpeado') continue;
      if ((o.x - G.player.x) * (o.x - G.player.x) + (o.y - G.player.y) * (o.y - G.player.y) < P.mobR * P.mobR) return;
    }
    S.kills = []; S.ending = 1; st('tocadas'); slowmo(0.75, 0.25); chord(true);
    text(G.player.x, G.player.y - 58, '¡SE ACABÓ LA TOCADA!', '#ffe500');
  }

  /* =====================================================================================================
   *  CÁMARA LENTA (game.js multiplica el tiempo del cuadro; la música sigue)
   * ===================================================================================================== */
  function slowmo(s, k) { if (calma()) return; if (S.slowT > 0 && S.slowK < k) return; S.slowT = S.slowD = s; S.slowK = k; }
  function timeScale(dt) {
    if (!(S.slowT > 0)) return 1;
    var G = G0(); if (!G || G.state !== 'playing') { S.slowT = 0; return 1; }
    S.slowT -= dt; var u = clamp(S.slowT / S.slowD, 0, 1); return S.slowK + (1 - S.slowK) * Math.pow(1 - u, 3);   // sale suave
  }

  /* =====================================================================================================
   *  PASO Y MARCADOR
   * ===================================================================================================== */
  function step(G, p, dt, I) {   // entities.js updatePlayer
    if (I.pressed('Space')) S.press = clock();
    var idle = clock() - S.last;
    if (S.lv === 4 && S.top > 0) S.top -= dt;
    else if (S.g > 0 && idle > P.grace) setG(S.g - P.decay * dt);
    if (S.wave) { S.wave.t += dt; if (S.wave.t > 0.35) S.wave = null; }
    var c = foes(G); S.fight = c ? 2.5 : Math.max(0, (S.fight || 0) - dt);
    if (c && G.fans > 0 && ACH.tuto && ACH.tuto.vez && !S.told && mode() !== 'off') { S.told = 1; ACH.tuto.vez('compas', 'Golpea cuando las marcas se juntan: pegas más fuerte', 'Space'); }
  }
  function foes(G) {
    var p = G.player, n = 0;
    for (var i = 0; i < G.zombies.length; i++) { var z = G.zombies[i]; if ((z.state === 'perseguir' || z.state === 'atacar' || z.state === 'golpeado') && Math.abs(z.x - p.x) < 130 && Math.abs(z.y - p.y) < 110) n++; }
    return n || (ACH.dif && ACH.dif.bossFight && ACH.dif.bossFight(G) === true ? 1 : 0);
  }
  var H = null;
  function hud() {
    if (H) return H;
    var stage = document.getElementById('stage'); if (!stage) return null;
    var d = document.createElement('div'), c = document.createElement('canvas'), n = document.createElement('b');
    d.id = 'compas'; d.setAttribute('aria-hidden', 'true'); c.width = 440; c.height = 72; d.appendChild(c); d.appendChild(n); stage.appendChild(d);
    H = { d: d, g: c.getContext('2d'), n: n, on: false, lv: -1 }; return H;
  }
  function pua(g, x, y, r, fill, line) {   // una púa de guitarra
    g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 0.5, y + r * 0.6, x - r * 1.05, y - r * 0.35, x - r * 0.72, y - r * 0.72);
    g.bezierCurveTo(x - r * 0.4, y - r * 1.02, x + r * 0.4, y - r * 1.02, x + r * 0.72, y - r * 0.72); g.bezierCurveTo(x + r * 1.05, y - r * 0.35, x + r * 0.5, y + r * 0.6, x, y + r); g.closePath();
    g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = 3; g.stroke(); }
  }
  function draw(dt) {
    var h = hud(), G = G0(); if (!h) return;
    var on = playing() && mode() !== 'off' && (S.fight > 0 || S.g > 0) && !(ACH.dialogo && ACH.dialogo.active && ACH.dialogo.active());
    if (on !== h.on) { h.on = on; h.d.classList.toggle('on', on); }
    if (h.lv !== S.lv) { h.lv = S.lv; h.n.textContent = NAMES[S.lv]; h.n.style.color = COLS[S.lv]; h.d.setAttribute('data-lv', S.lv); }
    S.goodT = Math.max(0, (S.goodT || 0) - dt); S.flash = Math.max(0, S.flash - dt * 2.5);
    if (!on) return;
    var g = h.g, W = 440, cx = W / 2, cy = 34, b = beat(), i, x, a, col = COLS[Math.max(1, S.lv)], pop = Math.max(0, 1 - Math.min(b.phase, 1) * 3.2);
    if (calma()) pop *= 0.4;
    g.clearRect(0, 0, W, 72);
    g.fillStyle = 'rgba(12,10,16,.42)'; g.fillRect(cx - 170, cy - 2, 340, 4);
    g.fillStyle = col; g.fillRect(cx - 170 * S.g / 100, cy - 2, 340 * S.g / 100, 4);
    for (i = 0; i < 3; i++) {   // las marcas que vienen: llegan a la púa justo en el pulso
      a = i + 1 - b.phase; if (a > 2.6) continue; x = a * 66 + 14; g.globalAlpha = clamp(1.25 - a * 0.42, 0, 1);
      g.fillStyle = 'rgba(12,10,16,.8)'; g.fillRect(cx - x - 5, cy - 15, 9, 30); g.fillRect(cx + x - 4, cy - 15, 9, 30);
      g.fillStyle = '#fff'; g.fillRect(cx - x - 3, cy - 13, 5, 26); g.fillRect(cx + x - 2, cy - 13, 5, 26);
    }
    g.globalAlpha = 1;
    var r = 15 + pop * 5 + S.flash * 6, f = S.goodT > 0 ? (S.good > 0 ? col : '#77717f') : pop > 0.25 ? '#fff' : '#1b1722';
    pua(g, cx, cy, r, f, S.goodT > 0 && S.good > 0 ? '#fff' : col);
    if (S.goodT > 0 && S.good > 0 && !calma()) { a = 1 - S.goodT / 0.35; g.globalAlpha = 1 - a; pua(g, cx, cy, 16 + a * 17, 'rgba(0,0,0,0)', col); g.globalAlpha = 1; }
  }
  // la onda de ¡ACHORADO! en el suelo (2D; las otras vistas ven el empujón)
  function wave(ctx, G, cx, cy) {
    var w = S.wave; if (!w) return; var u = w.t / 0.35; ctx.save(); ctx.globalAlpha = 1 - u; ctx.strokeStyle = COLS[4]; ctx.lineWidth = 2; ctx.beginPath();
    ctx.ellipse(w.x - cx, w.y - cy, P.splash * u + 4, (P.splash * u + 4) * 0.6, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  var DH = ACH.drawHooks = ACH.drawHooks || { ground: [], ysort: [], air: [], screen: [] }; if (Array.isArray(DH.ground)) DH.ground.push(wave);

  function reset() { S.g = S.lv = S.streak = S.top = S.fight = S.slowT = 0; S.kills = []; S.last = S.press = S.noteAt = -9; S.wave = null; S.told = 0; }
  ACH.compas = { P: P, beat: beat, judge: judge, snapTell: snapTell, onSwing: onSwing, onSwingEnd: onSwingEnd, onHurt: onHurt, onKill: onKill, add: add, level: level, value: function () { return S.g; },
    streak: function () { return S.streak; }, slowmo: slowmo, timeScale: timeScale, step: step, draw: draw, reset: reset, mode: mode, chord: chord, NAMES: NAMES, COLS: COLS };
  ACH.debug = ACH.debug || {};
  ACH.debug.compas = { state: function () { return { g: S.g, lv: S.lv, streak: S.streak, slow: S.slowT, fight: S.fight, beat: beat(), mode: mode() }; }, set: function (v) { S.last = clock(); setG(v); }, press: function () { S.press = clock(); } };
})();
