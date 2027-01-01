/* ACHORADO — js/jesusmaria/nivel.js: el nivel JESÚS MARÍA, en dos subniveles (JESUSMARIA.md §1, §2).
   Se carga PRIMERO en jesusmaria.html (subnivel 1) y en sanfelipe.html (subnivel 2). La página dice cuál es con
   window.ACH_JM_SUB = 1 | 2 (un <script> en línea antes de este archivo).
     1 · 'jesusmaria'  Colegio San Antonio de Padua → la feria de Jesús María (jefa: Doña Caserita, la Reina de la Feria)
     2 · 'sanfelipe'   Residencial San Felipe (las torres) → Clínica San Felipe (jefe: el Dr. Guardia, jefe de guardia)
   Define:
     ACH.nivel  la MISMA forma que el de Barranco (id 'jesusmaria' | 'sanfelipe'). Los despachadores recorren ACH.jm.systems.
     ACH.jm     { SUB, ID, systems, register(sys), sfx, toast, say, brandName, BRANDS, prov, label, mk, dist, safe, freeze/frozen, talk,
                  finish(stats), setCheckpoint(id), checkpoint(), flag(k[, v]), on/emit, beat()/onTime()/setTempo() (reloj interno), stats{} }
     ACH.br = ACH.cv = ACH.mira = ACH.jm (el MISMO objeto: objetos.js de Barranco —cajón, botellas—, juguetes.js e inflables.js corren igual)
     ACH.debug.jm  tp, skip('jefe'|'final'), god, give, routeCheck, spawnCheck, state  (+ ?jm=jefe | final | <lugar> en la URL)
   Congelar: G.state = 'cine' (como Barranco). */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var SUB = (+window.ACH_JM_SUB === 2) ? 2 : 1;
  var ID = SUB === 2 ? 'sanfelipe' : 'jesusmaria';
  var M = ACH.jm = ACH.br = ACH.cv = ACH.mira = (ACH.jm || ACH.br || ACH.cv || ACH.mira || {});
  M.SUB = SUB; M.ID = ID;
  M.systems = M.systems || [];
  M.register = function (sys) { if (sys && M.systems.indexOf(sys) < 0) M.systems.push(sys); return sys; };
  M.U = 10;
  M.stats = M.stats || {};

  /* ---------------- Marcas reales (con parodia si ACH.cfg.marcasReales === false) ---------------- */
  var BRANDS = {
    sanAntonio: { real: 'COLEGIO SAN ANTONIO DE PADUA', parodia: 'COLEGIO SAN ANTONIO DEL PATIO', bg: '#6b4a2f', fg: '#f3e6c0' },
    feria: { real: 'FERIA DE JESÚS MARÍA', parodia: 'FERIA DE JESÚS MARÍA', bg: '#2f7a3f', fg: '#ffe9a0' },
    mercado: { real: 'MERCADO SAN JOSÉ', parodia: 'MERCADO SAN JOSÉ', bg: '#3e7a5a', fg: '#f4ecd4' },
    sanFelipe: { real: 'RESIDENCIAL SAN FELIPE', parodia: 'RESIDENCIAL SAN FELIPAZO', bg: '#3e5a72', fg: '#f3efe2' },
    clinica: { real: 'CLÍNICA SAN FELIPE', parodia: 'CLÍNICA SAN FELIPAZO', bg: '#1f5f8a', fg: '#ffffff' }
  };
  M.BRANDS = BRANDS;
  function realMode() { return !(ACH.cfg && ACH.cfg.marcasReales === false); }
  M.brandName = function (id) { var b = BRANDS[id]; return b ? (realMode() ? b.real : b.parodia) : String(id || '').toUpperCase(); };
  M.brandColors = function (id) { var b = BRANDS[id] || {}; return { bg: b.bg || '#555', fg: b.fg || '#fff', accent: b.fg || '#fff' }; };

  /* ---------------- Utilidades (las mismas de Barranco) ---------------- */
  M.sfx = function (name, data) { var a = ACH.audio; if (a && a.emit) { try { a.emit(name, data); } catch (e) { /* el sonido nunca rompe el juego */ } } };
  M.toast = function (t) { if (ACH.hud && ACH.hud.toast) { try { ACH.hud.toast(t); } catch (e) { /* nada */ } } };
  M.say = function (idOrText, o, fallbackText) {
    var a = ACH.audio; if (!a || !a.say) return false;
    try {
      if (a.phrases && a.phrases[idOrText]) return !!a.say(idOrText, o || {}) || true;
      var d = {}; for (var k in (o || {})) d[k] = o[k]; d.force = true;
      return !!a.say(fallbackText || idOrText, d) || true;
    } catch (e) { return false; }
  };
  M.dist = function (ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); };
  function mkc(w, h) { var c = null; try { if (ACH.px && ACH.px.canvas) c = ACH.px.canvas(w, h); } catch (e) { c = null; } if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; } return c; }
  M.mk = mkc;
  M.label = function (g, label, w, h, ink, y) {
    var px = ACH.px, s = String(label).toUpperCase();
    try {
      if (px && px.G && px.text && px.measure) {
        while (s.length > 1 && px.measure(s, 'a5') > w - 2) s = s.slice(0, -1);
        if (px.measure(s, 'a5') > w - 2) return;
        var mk = /[ÁÉÍÓÚÜÑ]/.test(s), bh = mk ? 9 : 7, tg = new px.G(w, bh);
        px.text(tg, s, Math.floor(w / 2), mk ? 3 : 1, { font: 'a5', ink: ink || '#f3efe2', align: 'c' });
        var tc = tg.toCanvas(), yy = y !== undefined ? y : Math.max(0, Math.floor(h / 2) - 4);
        if (mk) yy = Math.max(0, Math.min(yy - 1, h - bh));
        g.fillStyle = 'rgba(19,16,21,.55)'; g.fillRect(0, yy, w, bh);
        g.drawImage(tc, 0, yy);
        return;
      }
    } catch (e) { /* letra de sistema */ }
    g.font = '5px monospace'; g.fillStyle = ink || '#f3efe2'; g.textAlign = 'center'; g.fillText(s, w / 2, (y !== undefined ? y : h / 2) + 5); g.textAlign = 'start';
  };
  // letrero sin banda de fondo (para los lotes horneados): texto ACH5 centrado en (cx, y)
  M.sign = function (g, label, cx, y, ink, font) {
    var px = ACH.px, s = String(label).toUpperCase(), f = font || 'a5';
    try {
      if (px && px.G && px.text && px.measure) {
        var w = px.measure(s, f) + 4, tg = new px.G(w, 12);
        px.text(tg, s, Math.floor(w / 2), 3, { font: f, ink: ink || '#f3efe2', align: 'c' });
        g.drawImage(tg.toCanvas(), Math.round(cx - w / 2), Math.round(y - 3));
        return w;
      }
    } catch (e) { /* letra de sistema */ }
    g.font = '6px monospace'; g.fillStyle = ink || '#f3efe2'; g.textAlign = 'center'; g.fillText(s, cx, y + 6); g.textAlign = 'start';
    return s.length * 5;
  };
  M.measure = function (s, f) { try { return ACH.px.measure(String(s).toUpperCase(), f || 'a5'); } catch (e) { return String(s).length * 4; } };
  var provCache = {};
  M.prov = function (key, w, h, col, label, opt) {
    opt = opt || {};
    var ck = key + '|' + w + '|' + h + '|' + col;
    if (provCache[ck]) return provCache[ck];
    var c = mkc(w, h), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.fillStyle = '#1c1a22'; g.fillRect(0, 0, w, h);
    g.fillStyle = col; g.fillRect(1, 1, w - 2, h - 2);
    if (label) M.label(g, label, w, h, opt.ink);
    c.ax = Math.floor(w / 2); c.ay = h - 1; c.fw = opt.fw || 0; c.fh = opt.fh || 0; c.prov = true;
    provCache[ck] = c;
    return c;
  };
  function safe(o, fn, a, b, c) { if (o && typeof o[fn] === 'function') { try { return o[fn](a, b, c); } catch (e) { console.warn('[ACHORADO jm] ' + fn, e); } } return undefined; }
  M.safe = safe;
  function CFG() { return (ACH.ent && ACH.ent.CFG) || {}; }

  /* ---------------- Eventos entre sistemas ---------------- */
  var EV = {};
  M.on = function (ev, fn) { (EV[ev] = EV[ev] || []).push(fn); return function () { var L = EV[ev], i = L ? L.indexOf(fn) : -1; if (i >= 0) L.splice(i, 1); }; };
  M.emit = function (ev, data) { var L = EV[ev] || [], n = 0; for (var i = 0; i < L.length; i++) { try { if (L[i](data) !== false) n++; } catch (e) { console.warn('[ACHORADO jm] evento ' + ev, e); } } return n; };

  /* ---------------- Despachadores ---------------- */
  var warned = {};
  function call(s, fn, a, b, c, d) {
    try { return s[fn](a, b, c, d); }
    catch (e) { var k = (s.name || s.id || '?') + '.' + fn; if (!warned[k]) { warned[k] = 1; console.warn('[ACHORADO jm] ' + k, e); } return undefined; }
  }
  function each(fn, a, b, c, d) { var L = M.systems; for (var i = 0; i < L.length; i++) if (typeof L[i][fn] === 'function') call(L[i], fn, a, b, c, d); }

  /* ---------------- Reloj de compás interno (lo usan el cajón de Barranco y la melodía 6 si Alexander los trae) ---------------- */
  var TEMPO = { bpm: 96, meter: 4, t0: 0 };
  function nowS() { return ((window.performance || Date).now()) / 1000; }
  M.setTempo = function (bpm, meter) { var b = +bpm, m = +meter; if (b > 20 && b < 400) TEMPO.bpm = b; if (m >= 1 && m <= 12) TEMPO.meter = m; return { bpm: TEMPO.bpm, meter: TEMPO.meter }; };
  M.beat = function () {
    var per = 60 / TEMPO.bpm, el = nowS() - TEMPO.t0, f = el / per, beat = Math.floor(f), phase = f - beat;
    return { bpm: TEMPO.bpm, meter: TEMPO.meter, beat: beat, phase: phase, bar: Math.floor(beat / TEMPO.meter), beatInBar: ((beat % TEMPO.meter) + TEMPO.meter) % TEMPO.meter, toNext: (1 - phase) * per, src: 'interno', pulse: per };
  };
  M.onTime = function (tol) { var t = tol === undefined ? 0.12 : +tol, b = M.beat(), since = b.phase * b.pulse; return Math.min(since, b.toNext) <= t; };
  TEMPO.t0 = nowS();

  /* ---------------- Objetivo que sigue el recorrido ---------------- */
  var OBJ = { stage: -1, t: 0 };
  var OBJ_TXT = SUB === 1 ? [
    'Entra al Colegio San Antonio de Padua por el portón de Jr. Estados Unidos',
    'Cruza el patio del colegio y sal por la puerta del fondo',
    'Atraviesa el Mercado San José por sus pasadizos',
    'Al fondo, en el patio de carga, se escucha un «¡casero, casero!»… gigante'
  ] : [
    'Cruza la Residencial San Felipe entre las torres',
    'Sigue por los jardines hacia la Av. Gregorio Escobedo',
    'Entra a la Clínica San Felipe: alguien tiene que saber de las neveras',
    'Busca al jefe de guardia en el hall de emergencia'
  ];
  var OBJ_STAGE = SUB === 1 ? { calle: 0, colegio: 1, patio: 1, feria: 2, mercado: 3 } : { torres: 0, jardines: 1, avenida: 1, clinica: 2, emergencia: 3 };
  function updateObjetivo(G, dt) {
    OBJ.t -= dt; if (OBJ.t > 0) return; OBJ.t = 0.4;
    var O = ACH.objetivo, W = ACH.world, p = G && G.player;
    if (!O || typeof O.set !== 'function' || !p || G.state !== 'playing') return;
    if (M.flag('jefe')) return;
    var J = M.jefe; if (J && J.state && J.state !== 'espera') return;
    var z = W && W.tramoAt ? W.tramoAt(p.x, p.y) : null, s = OBJ_STAGE[z];
    if (s === undefined || s <= OBJ.stage) return;
    OBJ.stage = s;
    try { O.set(OBJ_TXT[s]); } catch (e) { /* nada */ }
  }

  /* ---------------- La hora: subnivel 1 de mañana; subnivel 2 de tarde, se hace de noche en la clínica ---------------- */
  var HORA = { h: SUB === 1 ? 0.1 : 0.45, forced: null };
  var NIGHT_AT = 0.8;
  function updateHora(G, dt) {
    if (SUB === 1) return;
    var W = ACH.world, p = G.player; if (!W || !p) return;
    var tg = HORA.forced !== null ? HORA.forced : Math.max(HORA.h, 0.45 + 0.5 * Math.max(0, Math.min(1, W.progress ? W.progress(p) : 0)));
    if (tg > HORA.h) HORA.h = Math.min(tg, HORA.h + 0.25 * dt);
    var N = ACH.noche;
    if (N && HORA.h >= NIGHT_AT && !(N.isNight && N.isNight()) && G.state === 'playing') safe(N, 'start', G);
  }
  M.hora = function () { return HORA.h; };
  M.setHora = function (t, keep) { HORA.h = Math.max(0, Math.min(1, +t || 0)); HORA.forced = keep ? HORA.h : null; return HORA.h; };
  // tinte de luz: mañana fresca (sub 1) o tarde dorada → atardecer (sub 2), antes de la noche del motor
  function drawTint(ctx) {
    var N = ACH.noche, nt = N ? (+N.t || 0) : 0, k = 1 - nt; if (k <= 0.01) return;
    var V = (ACH.render && ACH.render.VIEW) || { w: 480, h: 270 }, c, a;
    if (SUB === 1) { c = 'rgb(214,226,240)'; a = 0.12; }
    else { var h = Math.max(0, Math.min(1, (HORA.h - 0.45) / 0.35)); c = 'rgb(' + Math.round(250 - 40 * h) + ',' + Math.round(214 - 60 * h) + ',' + Math.round(168 + 30 * h) + ')'; a = 0.14 + 0.16 * h; }
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = a * k; ctx.fillStyle = c; ctx.fillRect(0, 0, V.w, V.h); ctx.restore();
  }

  /* ---------------- El cartel de victoria ---------------- */
  var WIN = SUB === 1
    ? { title: '¡LA FERIA SE QUEDÓ EN PAZ!', next: 'sanfelipe', goTxt: 'ENTER — SIGUE A SAN FELIPE' }
    : { title: '¡JESÚS MARÍA SE QUEDÓ EN PAZ!', next: 'pueblolibre', goTxt: 'ENTER — SIGUE A PUEBLO LIBRE' };   // PUEBLOLIBRE.md: después del Dr. Guardia viene Pueblo Libre
  function wrapWin() {
    var H = ACH.hud; if (!H || !H.showWin || H.showWin._jm) return;
    var orig = H.showWin;
    H.showWin = function (G, info) {
      var o = {}; for (var k in (info || {})) o[k] = info[k];
      o.title = WIN.title; o.go = canTravel() ? WIN.goTxt : 'ENTER para jugar de nuevo'; o.rows = null;
      var r = orig.call(this, G, o);
      try { fillWinRows(); } catch (e) { /* nada */ }
      return r;
    };
    H.showWin._jm = true;
  }
  function canTravel() { var V = ACH.viaje; return !!(V && typeof V.go === 'function' && V.PAGES && V.PAGES[WIN.next]); }
  var traveling = false;
  function winTravel() {
    var G = ACH.G; if (traveling || !G || G.state !== 'won') return false;
    if (!canTravel()) { replay(); return true; }
    traveling = true;
    var carry = null; try { carry = ACH.game && ACH.game.carryState ? ACH.game.carryState() : null; } catch (e) { carry = null; }
    if (!carry && G.player) carry = { hp: G.player.hp, fans: G.fans, deaths: G.deaths };
    try { if (ACH.viaje.setDone) ACH.viaje.setDone(ID); } catch (e2) { /* nada */ }
    var toMap = WIN.next === 'main';
    try { if (ACH.partida && ACH.partida.save) ACH.partida.save(G, toMap ? { force: true, level: 'mapa', page: 'main', fresh: true, carry: carry } : { force: true, level: WIN.next, page: WIN.next, fresh: true, carry: carry }); } catch (e5) { /* nada */ }
    M.sfx('ui.ok');
    var ok = false;
    try { M.freeze(true); safe(ACH.input, 'reset'); ok = ACH.viaje.go(WIN.next, carry, toMap ? { mapa: true, from: ID } : { from: ID }) !== false; } catch (e3) { ok = false; }
    if (!ok) { traveling = false; try { M.freeze(false); G.state = 'won'; ACH.hud.setState('won'); } catch (e4) { /* nada */ } return false; }
    return true;
  }
  function replay() { try { if (ACH.game && ACH.game.startIntro) ACH.game.startIntro(ID); } catch (e) { console.warn('[ACHORADO jm] replay', e); } }
  M.winTravel = winTravel;
  function datosN() {
    var V = M.vecinos, d = null;
    if (V && typeof V.datos === 'function') { try { d = V.datos(); } catch (e) { d = null; } }
    return d && typeof d === 'object' ? { n: d.n | 0, total: d.total | 0 } : { n: 0, total: 0 };
  }
  function fillWinRows() {
    var d = datosN(), row = document.getElementById('winDatosRow'), b = document.getElementById('winDatos');
    if (b) b.textContent = d.n + ' / ' + d.total;
    if (row) row.classList.remove('hide');
  }

  /* ---------------- Teclas: filtro en captura (este archivo se carga primero) ---------------- */
  M.keyGate = M.keyGate || [];
  function startHere() {
    try { if (ACH.audio && ACH.audio.unlock) ACH.audio.unlock(); } catch (er) { /* nada */ }
    M.sfx('ui.ok');
    try { ACH.game.startIntro(ID); } catch (er2) { console.warn('[ACHORADO jm] startIntro', er2); return false; }
    return true;
  }
  M.keyGate.push(function (e) {
    var G = ACH.G; if (!G || G.state !== 'title') return false;
    var c = e.code;
    if (c === 'Digit2' || c === 'Numpad2' || c === 'Digit3' || c === 'Numpad3') return true;
    if ((c === 'Enter' || c === 'NumpadEnter' || c === 'Space') && !e.repeat && ACH.game && ACH.game.startIntro) return startHere();
    return false;
  });
  M.keyGate.push(function (e) {
    var G = ACH.G; if (!G || G.state !== 'won') return false;
    if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') { if (!e.repeat && (G.wonT || 0) >= 0.6) winTravel(); return true; }
    return false;
  });
  window.addEventListener('keydown', function (e) {
    for (var i = 0; i < M.keyGate.length; i++) {
      var r = false; try { r = M.keyGate[i](e); } catch (err) { /* un filtro roto nunca rompe el teclado */ }
      if (r === true) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    }
  }, true);
  function ptr(e) {
    var G = ACH.G; if (!G) return;
    var t = e.target, inUi = t && t.closest && t.closest('button, a, input, select, .pz, #pausa, #muteBtn, #fsBtn');
    if (G.state === 'title' && !inUi && ACH.game && ACH.game.startIntro) { e.preventDefault(); e.stopImmediatePropagation(); startHere(); return; }
    if (G.state === 'won' && (G.wonT || 0) >= 0.6) { e.preventDefault(); e.stopImmediatePropagation(); winTravel(); }
  }
  window.addEventListener('mousedown', ptr, true);
  window.addEventListener('touchstart', function (e) { var G = ACH.G; if (G && (G.state === 'title' || G.state === 'won')) ptr(e); }, { capture: true, passive: false });
  document.addEventListener('click', function (e) {
    var G = ACH.G; if (!G || (G.state !== 'won' && G.state !== 'title')) return;
    var t = e.target; if (t && t.closest && t.closest('#winGo')) { e.preventDefault(); e.stopImmediatePropagation(); if (G.state === 'won') winTravel(); }
  }, true);

  // game.js loadLevel(ID) (reinicio, CONTINUAR) → el mismo mundo
  ACH.levels = ACH.levels || {};
  if (!ACH.levels[ID]) ACH.levels[ID] = { id: ID, name: SUB === 1 ? 'Jesús María' : 'San Felipe', build: function () { return ACH.world; } };
  var pendingCp = null;
  ACH.levelHooks = ACH.levelHooks || [];
  ACH.levelHooks.push(function (id) {
    if (id !== ID || !pendingCp) return;
    var name = pendingCp; pendingCp = null;
    try { var c = M.setCheckpoint(name), G = ACH.G; if (c && G && G.player) { G.player.x = c.x; G.player.y = c.y; if (G.cam) { G.cam.x = c.x; G.cam.y = c.y; } } }
    catch (e) { console.warn('[ACHORADO jm] checkpoint al continuar', e); }
  });

  /* ---------------- Congelar el mundo ---------------- */
  var FZ = { on: false, prev: null };
  M.freeze = function (on) {
    var G = ACH.G; if (!G) return false;
    if (on) {
      if (FZ.on && G.state === 'cine') return true;
      FZ.prev = (G.state === 'playing' || G.state === 'intro') ? G.state : 'playing';
      G.state = 'cine'; FZ.on = true;
      safe(ACH.hud, 'setState', 'cine'); safe(ACH.input, 'reset');
      return true;
    }
    if (!FZ.on) return false;
    FZ.on = false;
    if (G.state === 'cine') { G.state = FZ.prev || 'playing'; G.hitstop = 0; safe(ACH.hud, 'setState', G.state); }
    safe(ACH.input, 'reset'); FZ.prev = null;
    return true;
  };
  M.frozen = function () { return FZ.on && ACH.G && ACH.G.state === 'cine'; };
  function unfreezeQuiet() {   // como Barranco: sin el iris de transición de ui-v014.js al cerrar una charla
    var U = ACH.ui, P = U && U.P, old = P ? P.iris : undefined;
    if (P) P.iris = 0;
    try { M.freeze(false); if (U && typeof U.transCheck === 'function') U.transCheck(); } catch (e) { console.warn('[ACHORADO jm] unfreezeQuiet', e); }
    if (P) P.iris = old;
  }
  M.talk = function (lines, onDone, opt) {
    var D = ACH.dialogo;
    function done() { unfreezeQuiet(); if (typeof onDone === 'function') { try { onDone(); } catch (e) { console.warn('[ACHORADO jm] talk.onDone', e); } } }
    if (!D || typeof D.play !== 'function') { done(); return false; }
    M.freeze(true);
    var ok = false, o = { onDone: done }; if (opt && opt.id) o.id = opt.id; if (opt && opt.onElige) o.onElige = opt.onElige;
    try { ok = D.play(lines, o); } catch (e) { ok = false; }
    if (!ok) done();
    return ok;
  };

  /* ---------------- Final del subnivel ---------------- */
  var finished = false;
  M.finish = function (stats) {
    var G = ACH.G; if (!G) return false;
    if (stats) for (var k in stats) M.stats[k] = stats[k];
    M.freeze(false);
    if (G.state === 'won') return true;
    if (G.state !== 'playing' && G.state !== 'paused' && G.state !== 'dead') G.state = 'playing';
    if (G.player && G.player.hp <= 0) G.player.hp = 1;
    finished = true;
    M.flag('ganado', true);
    if (ACH.debug && typeof ACH.debug.win === 'function') { try { ACH.debug.win(); } catch (e) { console.warn('[ACHORADO jm] finish', e); } }
    if (G.state !== 'won' && ACH.world) ACH.world._forceExit = true;
    return true;
  };
  M.finished = function () { return finished; };

  /* ---------------- Puntos de control y banderas ---------------- */
  M.setCheckpoint = function (name) {
    var W = ACH.world, G = ACH.G; if (!W || !W.checkpoints) return null;
    var cps = W.checkpoints, i;
    for (i = 0; i < cps.length; i++) if (cps[i].id === name) break;
    if (i >= cps.length) return null;
    if (G) G.jmCp = i;
    W.start.x = cps[i].x; W.start.y = cps[i].y;
    return cps[i];
  };
  var LOCALF = {};
  M.flag = function (k, v) {
    var P = ACH.partida, key = ID + '.' + k;
    if (!P || typeof P.flag !== 'function') { if (v === undefined) return LOCALF[key] || false; LOCALF[key] = v; return v; }
    try { if (v === undefined) return P.flag(key) || false; return P.flag(key, v); } catch (e) { return false; }
  };
  M.checkpoint = function () { var W = ACH.world, G = ACH.G; return W && W.checkpoints && G ? W.checkpoints[G.jmCp | 0] : null; };

  /* ---------------- ACH.nivel ---------------- */
  var NOCHE = { atTime: 1e9, atX: null };
  function applyNoche() {
    var cfg = ACH.noche && ACH.noche.cfg; if (!cfg) return;
    cfg.atTime = NOCHE.atTime; cfg.triggerX = null; if ('triggerY' in cfg) cfg.triggerY = null;
    cfg.kicker = SUB === 1 ? 'JESÚS MARÍA · 9:00 A.M.' : 'SAN FELIPE · 7:00 P.M.';
  }
  var INTRO = SUB === 1 ? [
    { quien: 'alexander', cara: 'serio', texto: 'Jesús María. Jr. Estados Unidos. La combi me dejó a una cuadra del colegio San Antonio de Padua.' },
    { quien: 'alexander', cara: 'habla', texto: 'Las neveras de los de bata blanca que vio Don Jaranón tenían una etiqueta: «JESÚS MARÍA». Antes del Morro, hay que saber qué llevaban.' },
    { quien: 'titina', cara: 'feliz', texto: '¡Gurú-gurú!' },
    { quien: 'alexander', cara: 'picaro', texto: 'Cruzo el colegio, paso por el Mercado San José y pregunto. En un mercado siempre alguien sabe algo, causa.' }
  ] : [
    { quien: 'alexander', cara: 'sorpresa', texto: '¡Las torres de San Felipe! Desde abajo parecen más altas que el Morro.' },
    { quien: 'alexander', cara: 'serio', texto: 'La casera dijo que las neveras salieron de la Clínica San Felipe, en la Gregorio Escobedo. Hay que cruzar la residencial.' },
    { quien: 'titina', cara: 'feliz', texto: '¡Gurú!' },
    { quien: 'alexander', cara: 'picaro', texto: 'Ya se está haciendo de tarde. Que la noche no me agarre entre las torres…' }
  ];
  ACH.nivel = {
    id: ID,
    intro: INTRO,
    camPeek: false,
    noche: NOCHE,
    win: { title: WIN.title, go: 'ENTER para jugar de nuevo' },
    update: function (G, dt) { updateHora(G, dt); try { updateObjetivo(G, dt); } catch (eo) { /* nada */ } each('update', G, dt); },
    reset: function (G) {
      try { if (ACH.audio && typeof ACH.audio.setLevel === 'function') ACH.audio.setLevel(ID); } catch (ea) { /* v0.18: la música elige su estilo por distrito; el sonido nunca rompe el juego */ }
      applyNoche(); wrapWin(); finished = false; traveling = false; if (FZ.on) { FZ.on = false; FZ.prev = null; }
      var P = ACH.partida, cont = false;
      try { cont = !!(P && P.continuando && P.continuando()); } catch (e) { cont = false; }
      if (!cont) { try { if (P && P.freshLevel) P.freshLevel(ID); } catch (e2) { /* nada */ } LOCALF = {}; }
      M.continuando = cont;
      HORA.h = SUB === 1 ? 0.1 : 0.45; HORA.forced = null;
      M.stats = {};
      if (ACH.world) ACH.world.vendors = [];   // nada de vendedores de Miraflores/Costa Verde aquí
      each('reset', G);
      OBJ.stage = 0; OBJ.t = 0;
      try { if (ACH.objetivo && ACH.objetivo.set) ACH.objetivo.set(OBJ_TXT[0]); } catch (e3) { /* nada */ }
      try {
        if (ACH.objetivo && ACH.objetivo.diario && !cont) {
          if (SUB === 1) ACH.objetivo.diario('jm-llegada', 'JESÚS MARÍA', 'Las neveras de los de bata blanca decían «JESÚS MARÍA». Antes de subir al Morro Solar voy a averiguar de dónde salieron: por el colegio San Antonio de Padua y la feria.');
          else ACH.objetivo.diario('jm-sanfelipe', 'SAN FELIPE', 'La casera de la feria vio salir las neveras de la Clínica San Felipe. Cruzo la Residencial San Felipe, entre las torres, hasta la Av. Gregorio Escobedo.');
        }
      } catch (e4) { /* nada */ }
    },
    onRespawn: function (G) { each('onRespawn', G); },
    onWin: function (G) { try { if (ACH.viaje && ACH.viaje.setDone) ACH.viaje.setDone(ID); } catch (e) { /* nada */ } each('onWin', G); },
    mood: function (G) {
      var L = M.systems;
      for (var i = 0; i < L.length; i++) if (typeof L[i].mood === 'function') { var r = call(L[i], 'mood', G); if (r && r.m) return r; }
      return null;
    },
    drawables: function (G, out) { each('drawables', G, out); },
    drawTop: function (ctx, G, cx, cy) {
      try { drawTint(ctx); } catch (e) { if (!warned.tint) { warned.tint = 1; console.warn('[ACHORADO jm] tinte', e); } }
      each('drawTop', ctx, G, cx, cy);
    },
    onSwing: function (G, sw) {
      var L = M.systems, tot = 0, blocked = false;
      if (sw && sw.bees === undefined) sw.bees = sw.dmg;
      for (var i = 0; i < L.length; i++) if (typeof L[i].onSwing === 'function') {
        var r = +call(L[i], 'onSwing', G, sw) || 0;
        if (r > 0) tot += r; else if (r < 0) blocked = true;
      }
      return tot > 0 ? tot : (blocked ? -1 : 0);
    },
    onProjectile: function (G, pr) {
      var L = M.systems;
      if (pr && pr.bees === undefined) pr.bees = pr.dmg;
      for (var i = 0; i < L.length; i++) if (typeof L[i].onProjectile === 'function' && call(L[i], 'onProjectile', G, pr) === true) return true;
      return false;
    },
    speedMul: function (G) {
      var L = M.systems, k = 1;
      for (var i = 0; i < L.length; i++) if (typeof L[i].speedMul === 'function') { var r = +call(L[i], 'speedMul', G); if (r > 0 && isFinite(r)) k *= r; }
      return k;
    }
  };

  /* ---------------- Llegada desde otra página ---------------- */
  var arrival = null;
  function takeArrival() {
    var V = ACH.viaje;
    try { if (V && typeof V.here === 'function' && V.here() === ID && typeof V.take === 'function') return V.take(); } catch (e) { /* nada */ }
    return null;
  }
  // inflables.js y vecinos.js envuelven ACH.inv.isOpen con su marca: la marca pasa a la función nueva (el mismo arreglo de Barranco)
  function guardIsOpen() {
    var I = ACH.inv; if (!I || I._brGuard) return;
    var d = Object.getOwnPropertyDescriptor(I, 'isOpen'); if (d && !d.configurable) return;
    var cur = I.isOpen;
    try {
      Object.defineProperty(I, 'isOpen', { configurable: true, enumerable: true, get: function () { return cur; },
        set: function (f) { if (cur && f && f !== cur) { ['_mira', '_brMenu'].forEach(function (k) { if (cur[k]) { try { f[k] = true; } catch (e) { /* nada */ } } }); } cur = f; } });
      I._brGuard = true;
    } catch (e) { /* nada */ }
  }
  function onReady() {
    guardIsOpen();
    try { arrival = takeArrival(); } catch (e) { arrival = null; }
    setTimeout(afterInit, 0);   // game.js init() corre en el mismo DOMContentLoaded, después de este
  }
  function afterInit() {
    wrapGame();
    var G = ACH.G, q = (location.search || '');
    if (arrival && ACH.game && ACH.game.arrive) {
      var k = arrival.carry || null;
      if (k && k.hab) safe(ACH.hab, 'restore', k.hab);
      if (arrival.extra && arrival.extra.continuar && arrival.extra.cp) pendingCp = arrival.extra.cp;
      try { ACH.game.arrive(k); } catch (e) { console.warn('[ACHORADO jm] arrive', e); }
      return;
    }
    var m = /[?&]jm=([a-zA-Z0-9]+)/.exec(q);
    if (m && G) {
      try { if (ACH.audio && ACH.audio.unlock) ACH.audio.unlock(); } catch (e2) { /* nada */ }
      setTimeout(function () { var D = ACH.debug && ACH.debug.jm; if (!D) return; if (m[1] === 'jefe' || m[1] === 'final') D.skip(m[1]); else D.tp(m[1]); }, 80);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onReady); else setTimeout(onReady, 0);

  /* ---------------- Ajustes a game.js en tiempo de ejecución (esta página no es la principal) ---------------- */
  var wrapped = false;
  function wrapGame() {
    if (wrapped) return; wrapped = true;
    var GM = ACH.game;
    if (GM && typeof GM.toTitle === 'function') {
      var origTT = GM.toTitle;
      GM.toTitle = function () {
        var G = ACH.G, Vv = ACH.viaje;
        if (Vv && Vv.go && Vv.PAGES && Vv.PAGES.main) {
          try { if (GM.autoSave) GM.autoSave(); } catch (e) { /* nada */ }
          M.freeze(true); M.sfx('ui.back');
          if (Vv.go('main', null, { titulo: true }) !== false) return true;
          M.freeze(false); if (G) { G.state = 'paused'; safe(ACH.hud, 'setState', 'paused'); }
        }
        return origTT.apply(this, arguments);
      };
    }
    var CI = ACH.cima;
    if (CI && typeof CI.showMap === 'function' && !CI.showMap._jm) {
      var origSM = CI.showMap;
      CI.showMap = function (opts) {
        if (opts && opts.desdePausa && !opts.here) opts.here = ID;
        if (opts && typeof opts.onChoose === 'function') {
          var oc = opts.onChoose;
          opts.onChoose = function (id) {
            var Vv = ACH.viaje;
            if ((id === 'gambetta' || id === 'cerro') && Vv && Vv.go && Vv.PAGES && Vv.PAGES.main) {
              var k = null; try { k = ACH.game.carryState(); } catch (e) { k = null; }
              return Vv.go('main', k, { nivel: id, from: ID }) !== false;
            }
            if (id === ID) { M.toast('Ya estás aquí, causa.'); return false; }
            return oc.apply(this, arguments);
          };
        }
        return origSM.apply(this, arguments);
      };
      CI.showMap._jm = true;
    }
    noPortraits();
  }
  // Diálogos: los vecinos no tienen retrato propio (solo su nombre), como en Barranco
  var SIN_RETRATO = ['fray', 'etelvina', 'pancho', 'aurelio', 'marisol', 'caserita', 'guardia', 'vecino', 'vendedor'];
  function noPortraits() {
    var R = ACH.retratos, con = (R && R.CON) || {};
    var list = SIN_RETRATO.filter(function (q) { return !con[q]; });
    if (!list.length) return;
    try {
      var st = document.createElement('style');
      st.textContent = list.map(function (q) { return '.dlgx[data-quien="' + q + '"] .dlgx-frame'; }).join(',') + '{display:none !important}';
      document.head.appendChild(st);
    } catch (e) { /* nada */ }
    if (R && typeof R.draw === 'function' && !R.draw._jm) {
      var od = R.draw;
      R.draw = function (g, quien) { if (list.indexOf(quien) >= 0 && !((R.CON || {})[quien])) return; return od.apply(this, arguments); };
      R.draw._jm = true;
    }
  }

  /* ---------------- Debug ---------------- */
  var dbg = { god: false };
  M.register({ name: 'debug', update: function (G) { if (dbg.god && G.player) { G.player.hp = CFG().hpMax || 100; G.player.stamina = CFG().staminaMax || 100; } } });
  function ensurePlaying() {
    var G = ACH.G; if (!G) return false;
    if (ACH.dialogo && ACH.dialogo.active && ACH.dialogo.active() && (G.state === 'intro' || G.state === 'cine')) { try { ACH.dialogo.close(); } catch (e) { /* nada */ } }
    if (M.frozen()) M.freeze(false);
    if (G.state === 'title' || G.state === 'won' || G.state === 'intro') { if (ACH.debug && ACH.debug.start) ACH.debug.start(); }
    if (G.state === 'paused' || G.state === 'dead' || G.state === 'cine') { var pv = G.state; G.state = 'playing'; safe(ACH.hud, 'setState', 'playing'); safe(ACH.pausa, 'onState', 'playing', pv); }
    return G.state === 'playing';
  }
  ACH.debug = ACH.debug || {};
  var DB = ACH.debug.jm = ACH.debug.jm || {};
  DB.tp = function (place) {
    var W = ACH.world, P = W && W.places, q = P && P[place];
    if (!q) return { error: 'lugar desconocido', places: P ? Object.keys(P) : [] };
    ensurePlaying();
    if (ACH.debug.teleport) ACH.debug.teleport(q.x, q.y);
    return { place: place, x: q.x, y: q.y, tramo: W.tramoAt ? W.tramoAt(q.x, q.y) : null };
  };
  DB.skip = function (what) {
    var J = M.jefe;
    if (what === 'jefe') { DB.tp('jefe'); M.setCheckpoint('jefe'); if (J && J.start) { try { return J.start(); } catch (e) { console.warn(e); } } return 'sin jefe'; }
    if (what === 'final') { ensurePlaying(); DB.tp('jefe'); if (J && J.win) { try { return J.win(); } catch (e2) { console.warn(e2); } } M.finish(); return 'final'; }
    return null;
  };
  DB.god = function (on) { dbg.god = on === undefined ? !dbg.god : !!on; return dbg.god; };
  DB.give = function (id, n) { return safe(ACH.inv, 'add', id, n || 1); };
  DB.hora = function (t) { return M.setHora(t, true); };
  DB.routeCheck = function (r) { var W = ACH.world; return W && W.routeCheck ? W.routeCheck(r) : null; };
  DB.spawnCheck = function () { var W = ACH.world; return W && W.spawnCheck ? W.spawnCheck() : null; };
  DB.finish = function (st) { return M.finish(st); };
  DB.state = function () {
    var G = ACH.G, W = ACH.world, p = G && G.player, types = {};
    (G ? G.zombies : []).forEach(function (z) { if (z.state !== 'muerto') types[z.type] = (types[z.type] || 0) + 1; });
    var cp = M.checkpoint();
    return {
      sub: SUB, id: ID, state: G && G.state, frozen: M.frozen(), x: p && Math.round(p.x), y: p && Math.round(p.y), hp: p && p.hp,
      tile: p && W ? [Math.floor(p.x / W.T), Math.floor(p.y / W.T)] : null, tramo: p && W && W.tramoAt ? W.tramoAt(p.x, p.y) : null,
      hora: +HORA.h.toFixed(2), checkpoint: cp ? cp.id : null, zombies: types, god: dbg.god,
      systems: M.systems.map(function (s) { return s.name || s.id || '?'; }), jefe: M.jefe && M.jefe.state || null, datos: datosN()
    };
  };
})();
