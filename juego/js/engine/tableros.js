/* ACHORADO — js/engine/tableros.js: los TABLEROS de luz (TERROR.md). Cuando cae la Negrura, las cajas de luz del barrio chisporrotean: si llegas
   a una y dejas las cuatro cuchillas ARRIBA, vuelve la luz al toque. Cada cuchilla mueve también a sus vecinas. El mundo NO espera: un golpe te saca.
   API: ACH.tableros = { S, list(), near(G), open(b), close(), toca(i), tecla(c), step(G, dt) → true si Alexander está arreglando, drawables(G), lamps() } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {}, N = 4, SEP = 380;
  var S = { id: null, list: [], open: null, sw: [1, 1, 1, 1], sel: 0, t: 0, n: 0, hp: 0, box: null, chT: 0, dicho: false };
  function tr(s) { try { return ACH.i18n && ACH.i18n.tr ? ACH.i18n.tr(s) || s : s; } catch (e) { return s; } }
  function sfx(n, d) { var a = ACH.audio; if (a && a.emit) { try { a.emit(n, d || {}); } catch (e) { /* sin sonido */ } } }
  function levelId() { try { return ACH.game && ACH.game.hereId ? ACH.game.hereId() : (ACH.world.id || 'gambetta'); } catch (e) { return ACH.world.id || 'gambetta'; } }
  function neg() { var T = ACH.terror; return T && T.P.on && T.S.neg && T.S.neg.st === 'negra' ? T.S.neg : null; }
  /* ---- dónde están: junto a una pared, repartidos, siempre en el mismo sitio ---- */
  function place() {
    S.id = levelId(); S.list = []; S.R = null; if (!(ACH.terror && ACH.terror.P.on && ACH.terrorNotas) || (ACH.tocada && ACH.tocada.on && ACH.tocada.on())) return;
    // se riega el mapa desde la partida: solo cuenta lo que se puede caminar. Van pegados a una pared que quede al norte, con vereda libre delante
    var W = ACH.world, TN = ACH.terrorNotas, B2 = ACH.baules, otros = TN.list().concat(ACH.animitas ? ACH.animitas.list() : [], B2 ? B2.list() : []), seen = {}, K = 16, Q = [W.start].concat(TN.base()).map(function (b) { return [Math.round(b.x / K), Math.round(b.y / K)]; });
    Q.forEach(function (q) { seen[q[0] + ',' + q[1]] = 1; }); S.R = { Q: Q, seen: seen, n: 0, otros: otros };
  }
  function riega(m) {   // de a pocos por paso: entero costaría un tirón de 0,1 s al empezar (más en un celular)
    var R = S.R; if (!R) return; var W = ACH.world, TN = ACH.terrorNotas, A = W.arena, Q = R.Q, seen = R.seen, otros = R.otros, K = 16, n = R.n, c, fin = n + m;
    for (; n < Q.length && n < 40000 && n < fin; n++) {
      var cx = Q[n][0], cy = Q[n][1], x = cx * K, y = cy * K; if (n > 4 && W.collideCircle(x, y, 5)) continue;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var k = (cx + d[0]) + ',' + (cy + d[1]); if (!seen[k]) { seen[k] = 1; Q.push([cx + d[0], cy + d[1]]); } });
      if (W.collideCircle(x, y, 6) || !W.collideCircle(x, y - 13, 3) || W.collideCircle(x, y + 18, 7) || W.collideCircle(x, y + 36, 7) || Math.hypot(x - W.start.x, y - W.start.y) < 110 || S.list.some(function (o) { return Math.hypot(o.x - x, o.y - y) < SEP; })) continue;
      c = { x: x, y: y, sp: 0 }; if (A && A.x0 !== undefined && x > A.x0 - 80 && x < A.x1 + 80 && y > A.y0 - 80 && y < A.y1 + 80 || otros.some(function (o) { return Math.hypot(o.x - x, o.y - y) < 46; }) || TN.jefeCerca(c) || !llega(c)) continue;
      S.list.push(c);
    }
    R.n = n; if (n >= Q.length || n >= 40000) S.R = null;
  }
  function llega(c) {
    var W = ACH.world, a, ok = false, n = (ACH.G && ACH.G.npcs) || {}; for (a = 0; a < 16 && !ok; a++) ok = !W.collideCircle(c.x + Math.cos(a / 2.55) * 16, c.y + Math.sin(a / 2.55) * 16, 5);
    return ok && !Object.keys(n).some(function (k) { var o = n[k]; return o && Math.hypot(o.x - c.x, o.y - c.y) < 50; });
  }
  function list() { if (S.id === null) place(); if (S.R) riega(1e9); return S.list; }   // entera, ya
  function vistas() { if (S.id === null) place(); return S.list; }   // las que ya se encontraron
  function cerca(p) { var L = list(), b = null, bd = 1e9; L.forEach(function (o) { var d = Math.hypot(o.x - p.x, o.y - p.y); if (d < bd) { bd = d; b = o; } }); return b && { b: b, d: bd }; }
  function near(G) { if (!neg()) return null; var c = cerca(G.player); return c && c.d < 23 ? c.b : null; }
  /* ---- el panel ---- */
  function mueve(i) { for (var k = i - 1; k <= i + 1; k++) if (k >= 0 && k < N) S.sw[k] ^= 1; }
  function listo() { return S.sw.every(function (v) { return v; }); }
  function baraja() {   // se desordena con jugadas: siempre tiene salida, en 2 o 3
    S.sw = [1, 1, 1, 1]; var q = [0, 1, 2, 3], n = ACH.terror && ACH.terror.mode() === 'suave' ? 2 : 2 + (Math.random() < 0.5 ? 1 : 0); while (n--) mueve(q.splice(Math.floor(Math.random() * q.length), 1)[0]);
  }
  function el(t, c, x) { var d = document.createElement(t); if (c) d.className = c; if (x !== undefined) d.textContent = x; return d; }
  function open(b) {
    if (S.open) return; S.open = b; S.t = 0; S.sel = 0; S.n = 0; S.hp = ACH.G.player.hp; baraja(); var touch = document.body.classList.contains('touch');
    var d = el('div'); d.id = 'terTablero'; d.setAttribute('role', 'dialog'); var h = el('div', 'caja'); d.appendChild(h); h.appendChild(el('h3', '', tr('Tablero de luz'))); h.appendChild(el('p', '', tr('Las cuatro arriba. Cada una mueve a sus vecinas.')));
    var r = el('div', 'fila'); h.appendChild(r); S.sw.forEach(function (v, i) { var w = el('button', 'cuch'); w.type = 'button'; w.tabIndex = -1; w.appendChild(el('i')); w.appendChild(el('b', '', String(i + 1))); w.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); S.sel = i; toca(i); }); r.appendChild(w); });
    var no = el('button', 'no', touch ? tr('DEJARLO') : tr('ESC DEJARLO')); no.type = 'button'; no.tabIndex = -1; no.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); close(); }); h.appendChild(no); if (!touch) h.appendChild(el('small', '', tr('1 a 4, o flechas y E')));
    (document.getElementById('stage') || document.body).appendChild(d); S.box = d; try { if (document.exitPointerLock && document.pointerLockElement) document.exitPointerLock(); } catch (e2) { /* nada */ } pinta(); sfx('terror.candado', { no: 1 });
  }
  function pinta() { if (!S.box) return; var w = S.box.querySelectorAll('.cuch'); for (var i = 0; i < w.length; i++) { w[i].classList.toggle('on', !!S.sw[i]); w[i].classList.toggle('sel', i === S.sel); } }
  function close() { if (!S.open) return; S.open = null; if (S.box && S.box.parentNode) S.box.parentNode.removeChild(S.box); S.box = null; if (ACH.input && ACH.input.releaseAll) ACH.input.releaseAll(); }
  function toca(i) {
    if (!S.open) return false; mueve(i); S.n++; sfx('terror.cuchilla', { x: S.open.x, y: S.open.y }); pinta(); if (!listo()) return false;
    var G = ACH.G, q = neg(), b = S.open; b.sp = 0.6; sfx('terror.chispa', { x: b.x, y: b.y, k: 1 }); close(); if (G.stats) G.stats.tableros = (G.stats.tableros || 0) + 1;
    if (q) { q.t = ACH.terror.P.neg.warn + q.dur; try { if (ACH.hab && ACH.hab.addXP) ACH.hab.addXP(25, false); } catch (e) { /* sin XP */ } } try { if (ACH.tuto && ACH.tuto.hecho) ACH.tuto.hecho('ter.tablero'); } catch (e2) { /* sin pistas */ }
    return true;
  }
  function tecla(c) {
    if (/^(Digit|Numpad)[1-4]$/.test(c)) { S.sel = +c.slice(-1) - 1; toca(S.sel); } else if (c === 'ArrowLeft' || c === 'KeyA') { S.sel = (S.sel + N - 1) % N; pinta(); } else if (c === 'ArrowRight' || c === 'KeyD') { S.sel = (S.sel + 1) % N; pinta(); }
    else if (/^(KeyE|Enter|Space|ArrowUp|ArrowDown|KeyW|KeyS)$/.test(c)) { if (S.t > 0.2) toca(S.sel); } else if (c === 'Escape' || c === 'Backspace') close();
  }
  window.addEventListener('keydown', function (e) { if (!S.open) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) tecla(e.code); }, true);
  /* ---- cada paso ---- */
  function step(G, dt) {   // terror.js playerStep: true = Alexander está con las manos en el tablero
    if (!S.open) return false; var p = G.player, I = ACH.input; S.t += dt;
    if (!neg() || p.hp <= 0 || p.hp < S.hp - 0.5 || ACH.terror.S.grab) { close(); return false; } S.hp = p.hp;   // un golpe, un agarre o la luz que vuelve: suelta
    if (I && I.pressed) ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyE', 'Escape'].forEach(function (c) { if (S.open && I.pressed(c)) { if (I.consume) I.consume(c); tecla(c); } });   // control
    return !!S.open;
  }
  function update(G, dt) {   // chispas y zumbido: se oye por dónde está el más cercano
    if (S.id === null) place(); if (S.R) riega(260); var L = S.list, i; for (i = 0; i < L.length; i++) if (L[i].sp > 0) L[i].sp -= dt; if (!neg()) { S.dicho = false; return; } var c = cerca(G.player); if (!c || c.d > 620) return; S.chT -= dt;
    if (S.chT <= 0) { S.chT = (0.5 + Math.random() * 0.9) * (c.d > 260 ? 1.5 : 1); c.b.sp = 0.10 + Math.random() * 0.16; sfx('terror.chispa', { x: c.b.x, y: c.b.y }); try { ACH.fx.sparks(c.b.x, c.b.y - 14, 5); } catch (e) { /* nada */ } }
    if (!S.dicho) { S.dicho = true; try { if (ACH.tuto && ACH.tuto.vez) ACH.tuto.vez('ter.tablero', 'Una caja de luz chisporrotea cerca: arréglala y vuelve la luz', 'KeyE'); } catch (e2) { /* sin pistas */ } }
  }
  function lamps() { return S.list.filter(function (b) { return b.sp > 0; }).map(function (b) { return { x: b.x, y: b.y + 6, s: 1.7 * (0.5 + 0.5 * Math.random()) }; }); }
  function draw(g, x, y, b) {   // sin modelo 3D (gráficos CLÁSICO, lo lejano)
    var R = function (c, a, q, w, h) { g.fillStyle = c; g.fillRect(x + a, y + q, w, h); }; R('#15161a', -6, -23, 12, 23); R('#6d7470', -5, -22, 10, 19); R('#565c58', -5, -4, 10, 4); R('#454a48', 0, -21, 1, 17); R('#d8b02a', -4, -18, 3, 3); R('#2a2410', -3, -17, 1, 1); R('#2c302e', 2, -13, 1, 3);
    if (b.sp > 0) { R('#fff2b0', -1, -12, 2, 2); R('#ffc440', -4, -9, 1, 1); R('#ffc440', 4, -15, 1, 1); R('#8fd4ff', 2, -8, 1, 2); }
  }
  function drawables(G) { var p = G.player; return vistas().filter(function (b) { return Math.abs(b.x - p.x) < 560 && Math.abs(b.y - p.y) < 460; }).map(function (b) { return { x: b.x, y: b.y, mob3d: b.sp > 0 ? 'tablero_chispa' : 'tablero', draw: function (g, cx, cy) { draw(g, Math.round(b.x - cx), Math.round(b.y - cy), b); } }; }); }
  (ACH.levelHooks = ACH.levelHooks || []).push(function () { S.id = null; S.list = []; S.chT = 0; S.dicho = false; if (S.open) close(); });
  ACH.tableros = { S: S, list: list, near: near, open: open, close: close, toca: toca, tecla: tecla, step: step, update: update, drawables: drawables, lamps: lamps };
})();
