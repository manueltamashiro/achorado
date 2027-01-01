/* ACHORADO — mando.js: control de Xbox, PlayStation, Switch Pro, 8BitDo… (Gamepad API, mapeo «standard» del W3C).
   No toca la lógica del juego: lo que hace el control es lo mismo que hace el teclado.
   · Jugando: el stick izquierdo es analógico (ACH.input.setVAxis, misma curva que el joystick táctil: poco = despacio);
     correr con LT (mantener) o L3 (clic: corre hasta soltar el stick); la resortera se carga con RT, se apunta con el stick
     derecho y sale al soltar RT (mouse simulado, como tactil.js); el resto son teclas virtuales.
   · Menús (pausa, mochila, tiendas, diálogos, título, cuarto, mapa): cruceta o stick = flechas con repetición, A = Enter, B = Escape.
   · Las teclas se mandan como KeyboardEvent sintéticos a window, con la tecla FÍSICA que hoy tiene cada acción (ACH.opciones.physFor),
     así los menús que escuchan el teclado directo y el remapeo siguen funcionando.
   · Vibración del control con los golpes (si el control y el navegador la soportan).
   API: ACH.mando = { active(), pads(), legend(), cfg }   Debug: ACH.debug.mando() */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  if (!navigator.getGamepads) { ACH.mando = { active: function () { return false; }, pads: function () { return []; }, legend: function () { return []; } }; return; }

  // índices del mapeo standard
  var B = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, VIEW: 8, MENU: 9, L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
  var CFG = { dead: 0.18, full: 0.92, min: 0.32, exp: 1.35, snapDeg: 7, trig: 0.35, navOn: 0.55, navOff: 0.35, rep0: 340, rep: 110, aimDead: 0.25, slMin: 60, slMax: 280 };
  var KEYV = { Space: ' ', Enter: 'Enter', Escape: 'Escape', Tab: 'Tab', ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight' };
  var VIB = { hit: [70, 0.25, 0.45], 'punch.hit': [60, 0.2, 0.4], 'skate.hit': [70, 0.25, 0.45], 'moto.crash': [220, 0.9, 0.6], kill: [110, 0.45, 0.6], 'stone.hit.zombie': [50, 0.1, 0.35], 'shield.clang': [60, 0.2, 0.5], 'player.hurt': [200, 0.8, 0.5] };

  var active = false, lastPad = null, prev = {}, held = {}, nav = {}, sling = null, runLatch = false, moving = false, hooked = false, swapped = false;
  var aimX = 0, aimY = 0;

  function I() { return ACH.input; }
  function G() { return ACH.G; }
  function state() { var g = G(); return g ? g.state : 'title'; }
  function invOpen() { try { return !!(ACH.inv && ACH.inv.isOpen && ACH.inv.isOpen()); } catch (e) { return false; } }
  function dlgOn() { try { return !!(ACH.dialogo && ACH.dialogo.active && ACH.dialogo.active()); } catch (e) { return false; } }
  function treeOn() { try { return !!(ACH.hab && ACH.hab.treeOpen && ACH.hab.treeOpen()); } catch (e) { return false; } }
  function otherUI() {
    try { if (ACH.saltos && ACH.saltos.isOpen && ACH.saltos.isOpen()) return true; } catch (e) { /* nada */ }
    try { if (ACH.base && ACH.base.isOpen && ACH.base.isOpen()) return true; } catch (e) { /* nada */ }
    return false;
  }
  function proOn() { try { return !!(ACH.prologo && ACH.prologo.active && ACH.prologo.active()) && /^(golpe|pelea|puerta)$/.test(ACH.prologo.phase ? ACH.prologo.phase() : 'golpe'); } catch (e) { return false; } }
  // ¿se está jugando (stick = caminar, botones = acciones) o hay un menú (stick = flechas, A = Enter)?
  function playing() {
    if (dlgOn() || treeOn() || otherUI()) return false;
    var s = state();
    return (s === 'playing' && !invOpen()) || (s === 'cine' && proOn());
  }
  function phys(code) { try { return ACH.opciones && ACH.opciones.physFor ? ACH.opciones.physFor(code) : code; } catch (e) { return code; } }
  function keyOf(code) { if (KEYV[code]) return KEYV[code]; var m = /^Key([A-Z])$/.exec(code); if (m) return m[1].toLowerCase(); m = /^Digit(\d)$/.exec(code); return m ? m[1] : code; }
  function send(type, code, repeat) {
    try { window.dispatchEvent(new KeyboardEvent(type, { code: code, key: keyOf(code), bubbles: true, cancelable: true, repeat: !!repeat })); } catch (e) { /* nada */ }
  }
  // botón → tecla: se recuerda qué tecla bajó para soltar la misma aunque cambie el contexto
  function keyDown(btn, code) { if (held[btn]) keyUp(btn); held[btn] = code; send('keydown', code); }
  function keyUp(btn) { var c = held[btn]; if (!c) return; delete held[btn]; send('keyup', c); }
  function releaseAll() {
    for (var b in held) keyUp(b);
    if (sling) { I().mouseCancel(); sling = null; }
    if (moving) { I().setVAxis(0, 0); moving = false; }
    if (runOn) I().release('Shift');
    runOn = false; runLatch = false; navStop();
  }
  var runOn = false, lbUsed = false, lbT = 0;
  function releasePrefix(pre) { for (var b in held) if (b.charAt(0) === pre) keyUp(b); }

  /* ---------------- Sticks ---------------- */
  function stick(x, y, dead) {   // zona muerta radial reescalada → {x, y, m (0..1), a}
    var d = Math.sqrt(x * x + y * y);
    if (d <= dead) return { x: 0, y: 0, m: 0, a: 0 };
    var m = Math.min(1, (d - dead) / (CFG.full - dead));
    return { x: x / d, y: y / d, m: m, a: Math.atan2(y, x) };
  }
  function curve(m) { return m <= 0 ? 0 : CFG.min + (1 - CFG.min) * Math.pow(m, CFG.exp); }
  function snap(a) { var st = Math.PI / 4, n = Math.round(a / st) * st; return Math.abs(a - n) < CFG.snapDeg * Math.PI / 180 ? n : a; }

  /* ---------------- Resortera con RT + stick derecho ---------------- */
  function hasSling() {
    try {
      var ri = ACH.inter && ACH.inter.rangedInfo ? ACH.inter.rangedInfo(G()) : null;
      if (ri) return !!(ri.sling || ri.molotov);
      return !!(ACH.inv && ACH.inv.has && ACH.inv.has('resortera'));
    } catch (e) { return false; }
  }
  function aim(rs) {
    var g = G(), p = g && g.player; if (!p) return;
    var R;
    if (rs.m > 0) { aimX = rs.x; aimY = rs.y; R = CFG.slMin + (CFG.slMax - CFG.slMin) * rs.m; }
    else {
      if (!aimX && !aimY) { var dv = (ACH.ent && ACH.ent.DIRV && ACH.ent.DIRV[p.dir]) || [1, 0], dl = Math.sqrt(dv[0] * dv[0] + dv[1] * dv[1]) || 1; aimX = dv[0] / dl; aimY = dv[1] / dl; }
      R = CFG.slMax * 0.6;
    }
    I().mouseTo(p.x + aimX * R, p.y - 1 + aimY * R);
  }

  /* ---------------- Melodías: LB toca la elegida; LB + cruceta ←/→ cambia de melodía ---------------- */
  function habOk() { try { return !!(ACH.hab && ACH.hab.despierta && ACH.hab.learned().length); } catch (e) { return false; } }
  function melCycle(dir) {
    try {
      var H = ACH.hab, l = H.learned(), i = l.indexOf(H.selected()); i = ((i < 0 ? 0 : i) + dir + l.length) % l.length; H.select(l[i]);
      var d = H.DEF && H.DEF[l[i]]; if (d && ACH.hud && ACH.hud.toast) ACH.hud.toast('♪ ' + d.name);
    } catch (e) { /* nada */ }
  }

  /* ---------------- Vibración del control ---------------- */
  function rumble(v) {
    var gp = lastPad, va = gp && gp.vibrationActuator; if (!va || !va.playEffect) return;
    try { var pr = va.playEffect(va.type || 'dual-rumble', { duration: v[0], strongMagnitude: v[1], weakMagnitude: v[2] }); if (pr && pr.catch) pr.catch(function () {}); } catch (e) { /* nada */ }
  }
  function hook() {
    var A = ACH.audio; if (hooked || !A || typeof A.emit !== 'function') return;
    hooked = true;
    var emit = A.emit;
    A.emit = function (name) { if (active && VIB[name]) rumble(VIB[name]); return emit.apply(this, arguments); };
  }

  /* ---------------- Textos de ayuda con el control ---------------- */
  var TEXTS = [
    ['#hint', 'Ⓛ moverse · LT correr · Ⓐ guitarrazo · Ⓑ saltar · Ⓧ agarrar · Ⓨ Titina · RB lanzar · RT resortera · ⧉ mochila · ☰ pausa'],
    ['#title .row', '<span>Ⓛ moverse</span><span>LT / L3 correr</span><span>Ⓐ guitarrazo</span><span>Ⓑ saltar</span><span>Ⓧ agarrar · hablar</span><span>Ⓨ Titina</span><span>RB lanzar</span><span>RT + Ⓡ resortera</span><span>LB guardia · melodía</span><span>✚ objetos 1-4</span><span>⧉ mochila</span><span>☰ pausa</span>']
  ];
  var orig = {};
  function swapTexts(on) {
    if (swapped === on) return; swapped = on;
    document.body.classList.toggle('pad', on);
    for (var i = 0; i < TEXTS.length; i++) {
      var n = document.querySelector(TEXTS[i][0]); if (!n) continue;
      if (on) { orig[i] = n.innerHTML; n.innerHTML = TEXTS[i][1]; } else if (orig[i] !== undefined) n.innerHTML = orig[i];
    }
  }
  function activate() {
    if (active) return;
    active = true; hook();
    try { if (ACH.touch && ACH.touch.on && ACH.debug && ACH.debug.touch) ACH.debug.touch(false); } catch (e) { /* nada */ }   // con control, fuera los botones táctiles
    if (document.body) swapTexts(true);
  }
  function deactivate() { if (!active) return; releaseAll(); active = false; if (document.body) swapTexts(false); }
  // vuelve al teclado, al mouse o al dedo: se apagan los textos del control
  window.addEventListener('keydown', function (e) { if (e.isTrusted && active) deactivate(); }, true);
  window.addEventListener('pointerdown', function (e) { if (e.isTrusted && active) deactivate(); }, true);
  window.addEventListener('blur', function () { if (active) releaseAll(); });
  window.addEventListener('gamepadconnected', function (e) {
    var n = (e.gamepad && e.gamepad.id || '').replace(/\(.*?\)/g, '').trim().slice(0, 40);
    try { if (ACH.hud && ACH.hud.toast) ACH.hud.toast('🎮 Control conectado' + (n ? ': ' + n : '') + ' · ☰ pausa ▸ CONTROLES'); } catch (x) { /* nada */ }
  });
  window.addEventListener('gamepaddisconnected', function () { if (!pick()) { deactivate(); try { if (ACH.hud && ACH.hud.toast) ACH.hud.toast('🎮 Control desconectado'); } catch (x) { /* nada */ } } });

  /* ---------------- Lectura ---------------- */
  function pick() {   // el último control que se movió (o el primero conectado)
    var l = null; try { l = navigator.getGamepads(); } catch (e) { return null; }
    var best = null;
    for (var i = 0; l && i < l.length; i++) { var g = l[i]; if (!g || !g.connected) continue; if (!best || g.timestamp > best.timestamp) best = g; }
    return best;
  }
  function btn(gp, i) { var b = gp.buttons[i]; if (!b) return 0; return typeof b === 'object' ? (b.pressed ? Math.max(b.value || 0, 0.99) : b.value || 0) : b; }
  function readPad(gp) {
    var s = {}, k;
    for (k in B) s[k] = btn(gp, B[k]) > (k === 'LT' || k === 'RT' ? CFG.trig : 0.5);
    var ax = gp.axes || [];
    s.lx = ax[0] || 0; s.ly = ax[1] || 0; s.rx = ax[2] || 0; s.ry = ax[3] || 0;
    if (gp.mapping !== 'standard' && ax.length >= 8 && !s.UP && !s.DOWN && !s.LEFT && !s.RIGHT) {   // algunos controles sin mapeo: cruceta en ejes 6/7
      s.LEFT = ax[6] < -0.5; s.RIGHT = ax[6] > 0.5; s.UP = ax[7] < -0.5; s.DOWN = ax[7] > 0.5;
    }
    return s;
  }
  function anyInput(s) { for (var k in B) if (s[k]) return true; return Math.abs(s.lx) > 0.4 || Math.abs(s.ly) > 0.4 || Math.abs(s.rx) > 0.4 || Math.abs(s.ry) > 0.4; }
  function edge(s, k) { return s[k] && !prev[k]; }
  function up(s, k) { return !s[k] && prev[k]; }

  // flechas con repetición (cruceta o stick como digital, con histéresis)
  function navDir(name, on, now) {
    var n = nav[name] || (nav[name] = { on: false, next: 0 });
    if (on && !n.on) { n.on = true; n.next = now + CFG.rep0; send('keydown', name); }
    else if (on && now >= n.next) { n.next = now + CFG.rep; send('keydown', name, true); }
    else if (!on && n.on) { n.on = false; send('keyup', name); }
  }
  function navStop() { for (var k in nav) if (nav[k].on) { nav[k].on = false; send('keyup', k); } }

  /* ---------------- Cada cuadro ---------------- */
  function poll(now) {
    requestAnimationFrame(poll);
    var gp = pick(); if (!gp) { if (active) deactivate(); prev = {}; return; }
    var s = readPad(gp);
    if (!active) { if (!anyInput(s)) { prev = s; return; } activate(); prev = {}; }   // el primer toque al control solo lo despierta si no hay nada apretado antes
    lastPad = gp;
    if (!document.body) { prev = s; return; }
    var inp = I(); if (!inp) return;
    var play = playing();

    if (play) {
      navStop();
      // ---- movimiento analógico ----
      var ls = stick(s.lx, s.ly, CFG.dead);
      if (ls.m > 0) { var f = curve(ls.m), a = snap(ls.a); var vx = Math.cos(a) * f, vy = Math.sin(a) * f; inp.setVAxis(Math.abs(vx) < 1e-6 ? 0 : vx, Math.abs(vy) < 1e-6 ? 0 : vy); moving = true; }
      else if (moving) { inp.setVAxis(0, 0); moving = false; }
      // ---- correr: LT mantener, L3 enclavado hasta soltar el stick ----
      if (edge(s, 'L3')) runLatch = !runLatch;
      if (ls.m === 0) runLatch = false;
      var run = s.LT || runLatch;
      if (run !== runOn) { runOn = run; if (run) inp.press('Shift'); else inp.release('Shift'); }
      // ---- acciones ----
      releasePrefix('m');   // lo que quedó apretado de un menú
      var MAP = { A: 'Space', B: 'KeyC', X: 'KeyE', Y: 'KeyQ', RB: 'KeyF', R3: 'KeyR' };
      for (var k in MAP) { if (edge(s, k)) keyDown('g' + k, phys(MAP[k])); else if (up(s, k)) keyUp('g' + k); }
      if (edge(s, 'MENU')) keyDown('MENU', 'Escape'); else if (up(s, 'MENU')) keyUp('MENU');
      if (edge(s, 'VIEW')) keyDown('VIEW', 'KeyI'); else if (up(s, 'VIEW')) keyUp('VIEW');
      // LB: tocar la melodía al soltar, si no se usó como modificador con la cruceta
      // LB apretado también es la guardia (Ⓐ = estocada, Ⓑ = quite); un toque corto sigue tocando la melodía
      if (edge(s, 'LB')) { lbUsed = false; lbT = now; keyDown('gLB', phys('KeyN')); } else if (up(s, 'LB')) keyUp('gLB');
      if (s.LB && (now - lbT > 240 || edge(s, 'A') || edge(s, 'B') || edge(s, 'X'))) lbUsed = true;
      if (s.LB && habOk() && (edge(s, 'LEFT') || edge(s, 'RIGHT'))) { melCycle(edge(s, 'LEFT') ? -1 : 1); lbUsed = true; }
      else {
        var DP = { UP: 'Digit1', RIGHT: 'Digit2', DOWN: 'Digit3', LEFT: 'Digit4' };   // cruceta: barra rápida 1-4
        for (var d in DP) { if (edge(s, d) && !s.LB) keyDown('g' + d, DP[d]); else if (up(s, d)) keyUp('g' + d); }
      }
      if (up(s, 'LB') && !lbUsed && habOk()) { try { ACH.hab.castSelected(); } catch (e) { /* nada */ } }
      // ---- resortera / molotov: RT carga, stick derecho apunta, soltar dispara (B mientras carga: cancelar) ----
      var rs = stick(s.rx, s.ry, CFG.aimDead);
      var fpv = !!(ACH.primera && ACH.primera.active() && ACH.agreste && ACH.agreste.on());
      if (fpv && rs.m > 0 && !sling) { var PS = ACH.primera.S, cu = rs.m * rs.m; PS.mdx += Math.cos(rs.a) * cu * 17; PS.mdy += Math.sin(rs.a) * cu * 7; }   // primera y tercera persona: el stick derecho mira
      if (s.LB && edge(s, 'UP') && ACH.primera) { ACH.primera.toggle(); lbUsed = true; }   // LB + ✚ ↑: primera / tercera persona
      var gun = !!(ACH.arsenal && ACH.arsenal.armed());   // con un arma de fuego, RT dispara
      if (gun && edge(s, 'RT')) keyDown('gRT', phys('Space')); else if (up(s, 'RT')) keyUp('gRT');
      if (!gun && edge(s, 'RT') && !sling && state() === 'playing' && hasSling()) { sling = { t0: now }; aimX = 0; aimY = 0; aim(rs); inp.mousePress(); }
      if (sling) {
        if (s.RT) aim(rs);
        else { aim(rs); inp.mouseRelease(); sling = null; }
      }
    } else {
      // ---- menús ----
      if (moving) { inp.setVAxis(0, 0); moving = false; }
      if (runOn) { runOn = false; inp.release('Shift'); }
      if (sling) { inp.mouseCancel(); sling = null; }
      releasePrefix('g');   // acciones de juego que quedaron apretadas
      var lx = s.lx, ly = s.ly;
      var nOn = function (v, was) { return Math.abs(v) > (was ? CFG.navOff : CFG.navOn); };
      navDir('ArrowUp', s.UP || (ly < 0 && nOn(ly, nav.ArrowUp && nav.ArrowUp.on)), now);
      navDir('ArrowDown', s.DOWN || (ly > 0 && nOn(ly, nav.ArrowDown && nav.ArrowDown.on)), now);
      navDir('ArrowLeft', s.LEFT || (lx < 0 && nOn(lx, nav.ArrowLeft && nav.ArrowLeft.on)), now);
      navDir('ArrowRight', s.RIGHT || (lx > 0 && nOn(lx, nav.ArrowRight && nav.ArrowRight.on)), now);
      var MM = { A: ['mA', 'Enter'], B: ['mB', dlgOn() ? 'Enter' : 'Escape'],   // en un diálogo B también avanza (ESC saltaría la escena entera)
        X: ['mX', phys('KeyE')], Y: ['mY', phys('KeyF')], RB: ['mRB', 'Tab'], MENU: ['MENU', 'Escape'], VIEW: ['VIEW', 'KeyI'] };
      for (var mk in MM) { if (edge(s, mk)) keyDown(MM[mk][0], MM[mk][1]); else if (up(s, mk)) keyUp(MM[mk][0]); }
      if (treeOn() && edge(s, 'R3')) send('keydown', 'KeyK');
    }
    prev = s;
  }
  requestAnimationFrame(poll);

  /* ---------------- Leyenda (pausa ▸ CONTROLES) ---------------- */
  function legend() {
    return [['Ⓛ stick', 'moverse (poco = despacio)'], ['LT · L3', 'correr'], ['Ⓐ', 'guitarrazo · aceptar'], ['Ⓑ', 'saltar · volver'],
      ['Ⓧ', 'agarrar · usar · hablar'], ['Ⓨ', 'mandar a Titina'], ['RB', 'lanzar · patear'], ['RT + Ⓡ', 'resortera: mantener, apuntar, soltar'],
      ['R3', 'cambiar resortera ↔ molotov'], ['LB + ✚ ↑', 'primera / tercera persona'], ['LB (mantener)', 'guardia · Ⓐ estocada · Ⓑ quite'], ['LB (toque)', 'tocar melodía (LB + ✚ ←/→ elige)'], ['✚ cruceta', 'objetos 1-4 · moverse en los menús'], ['⧉ VIEW', 'mochila'], ['☰ MENU', 'pausa']];
  }
  ACH.mando = { active: function () { return active; }, pads: function () { try { return Array.prototype.filter.call(navigator.getGamepads(), Boolean).map(function (g) { return g.id; }); } catch (e) { return []; } },
    legend: legend, cfg: CFG, curve: curve };
  ACH.debug = ACH.debug || {};
  ACH.debug.mando = function () { return { active: active, pad: lastPad && lastPad.id, mapping: lastPad && lastPad.mapping, playing: playing(), sling: !!sling, run: runOn, held: JSON.parse(JSON.stringify(held)) }; };
})();
