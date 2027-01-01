/* ACHORADO — js/engine/baules.js: los BAÚLES (TERROR.md): el acertijo del género. En cada distrito hay un baúl con candado de tres ruedas.
   La combinación está a lápiz al dorso de los dos papeles del distrito (terror-notas.js): uno dice los dos primeros números, el otro el
   último. Cambia en cada partida nueva. Adentro: pilas, curitas, piedras… justo lo que falta. Mientras giras las ruedas el juego espera.
   API: ACH.baules = { list(), near(G), open(b), close(), freeze(G), pista(i), sabe(), drawables(G), nuevaPartida(), code(), abierto() } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {}, KEY = 'achorado.baules', mem = null;
  var S = { id: null, list: [], open: null, box: null, d: [0, 0, 0], sel: 0, t: 0 };
  var PREMIO = [['curitas', 2], ['pilas', 2], ['piedras', 12], ['sencillo', 15], ['uhu', 1]];
  var EXTRA = { cerro: 'emoliente', miraflores: 'molotov', costaverde: 'agua', barranco: 'molotov', jesusmaria: 'cuerdas', sanfelipe: 'molotov', pueblolibre: 'estampita', loreto: 'molotov', galeon: 'molotov', lince: 'cuerdas', sanisidro: 'molotov' };
  function sfx(n, d) { var a = ACH.audio; if (a && a.emit) { try { a.emit(n, d || {}); } catch (e) { /* nada */ } } }
  function tr(s) { try { return ACH.i18n && ACH.i18n.tr ? ACH.i18n.tr(s) || s : s; } catch (e) { return s; } }
  function levelId() { try { return ACH.game && ACH.game.hereId ? ACH.game.hereId() : (ACH.world.id || 'gambetta'); } catch (e) { return ACH.world.id || 'gambetta'; } }
  function on() { return !!(ACH.terror && ACH.terror.P.on && ACH.terrorNotas) && !(ACH.tocada && ACH.tocada.on && ACH.tocada.on()); }
  /* ---- memoria: la semilla de la partida, lo leído y lo abierto ---- */
  function nueva() { return { v: 1, s: 1 + Math.floor(Math.random() * 1e6), k: {}, o: {} }; }
  function read() {
    if (mem) return mem; var o = null; try { o = JSON.parse(window.localStorage.getItem(KEY) || 'null'); } catch (e) { o = null; }
    if (!o || typeof o !== 'object' || !isFinite(o.s) || !o.k || !o.o) { o = nueva(); mem = o; write(); } mem = o; return mem;
  }
  function write() { try { window.localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* queda en memoria */ } }
  function nuevaPartida() { mem = nueva(); write(); S.id = null; S.list = []; }
  function code() {   // tres números del 1 al 9, siempre los mismos en esta partida y este distrito
    var h = read().s, id = levelId(), i, c = []; for (i = 0; i < id.length; i++) h = (h * 33 + id.charCodeAt(i)) % 1000003;
    for (i = 0; i < 3; i++) { h = (h * 7919 + 104729) % 1000003; c.push(1 + h % 9); } return c;
  }
  function abierto() { return !!read().o[levelId()]; }
  function pista(i) { var c = code(); return i === 0 ? tr('Al dorso, a lápiz: «El baúl. Primero el {a}, después el {b}.»').replace('{a}', c[0]).replace('{b}', c[1]) : tr('Al dorso, a lápiz: «…y el último es el {a}. No se lo digas a nadie.»').replace('{a}', c[2]); }
  function leido(i) { var m = read(), id = levelId(); m.k[id] = (m.k[id] || 0) | (1 << i); write(); }
  function sabe() { var k = read().k[levelId()] || 0, c = code(); return [k & 1 ? c[0] : null, k & 1 ? c[1] : null, k & 2 ? c[2] : null]; }
  /* ---- dónde está ---- */
  function place() {
    S.id = levelId(); S.list = []; if (!on()) return; var W = ACH.world, N = ACH.terrorNotas, B = N.base(), A = W.arena, otros = N.list().concat(ACH.animitas ? ACH.animitas.list() : []), q, k, c;
    if (B.length < 9) B = B.concat((W.spawns || []).filter(function (s, i) { return i % 3 === 0; }));
    [60, 40].some(function (sep) {
      for (q = 0; q < B.length; q++) for (k = 0; k < 9; k++) {
        var b = B[(Math.floor(0.45 * B.length) + q) % B.length]; if (!b || Math.hypot(b.x - W.start.x, b.y - W.start.y) < 160) break;
        c = N.sitio(b, 1.3 + k * 0.67, 9); if (!c || ocupado(c)) continue;
        if (A && A.x0 !== undefined && c.x > A.x0 - 80 && c.x < A.x1 + 80 && c.y > A.y0 - 80 && c.y < A.y1 + 80) continue;
        if (otros.some(function (o) { return Math.hypot(o.x - c.x, o.y - c.y) < sep; })) continue;
        S.list.push({ x: c.x, y: c.y }); return true;
      }
      return false;
    });
  }
  function ocupado(c) {   // ¿se puede llegar, y la E no es de otra cosa (un carro, una puerta, un vendedor)?
    if (ACH.terrorNotas.jefeCerca(c)) return true;
    var W = ACH.world, H = ACH.inter && ACH.inter.hideSpots ? ACH.inter.hideSpots() || [] : [], i, a, x, y, ok = false;
    for (a = 0; a < 16 && !ok; a++) { x = c.x + Math.cos(a / 2.55) * 16; y = c.y + Math.sin(a / 2.55) * 16; ok = !W.collideCircle(x, y, 5); } if (!ok) return true;
    for (i = 0; i < H.length; i++) if (Math.hypot(H[i].x - c.x, H[i].y - c.y) < 40) return true;
    var N = (ACH.G && ACH.G.npcs) || {}; return Object.keys(N).some(function (k) { var n = N[k]; return n && Math.hypot(n.x - c.x, n.y - c.y) < 50; });
  }
  function list() { if (S.id === null) place(); return S.list; }
  function near(G) { var b = list()[0], p = G.player; return b && !abierto() && Math.hypot(b.x - p.x, b.y - p.y) < 22 ? b : null; }
  /* ---- el candado ---- */
  function el(t, c, x) { var d = document.createElement(t); if (c) d.className = c; if (x !== undefined) d.textContent = x; return d; }
  function open(b) {
    if (S.open) return; S.open = b; S.t = performance.now(); S.sel = 0; var k = sabe(), touch = document.body.classList.contains('touch');
    var d = el('div'); d.id = 'terBaul'; d.setAttribute('role', 'dialog'); var h = el('div', 'caja'); d.appendChild(h); h.appendChild(el('h3', '', tr('Baúl con candado')));
    h.appendChild(el('p', 'sabe', k.some(function (v) { return v; }) ? tr('En los papeles:') + ' ' + k.map(function (v) { return v || '?'; }).join(' · ') : tr('La combinación tiene que estar escrita en algún papel de este barrio.')));
    var r = el('div', 'ruedas'); h.appendChild(r);
    S.d.forEach(function (v, i) {
      var w = el('div', 'rueda'), up = el('button', '', '▲'), n = el('b', '', String(v)), dn = el('button', '', '▼'); up.type = dn.type = 'button'; up.tabIndex = dn.tabIndex = -1;
      [[up, 1], [dn, -1]].forEach(function (q) { q[0].addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); S.sel = i; gira(q[1]); }); }); w.appendChild(up); w.appendChild(n); w.appendChild(dn); r.appendChild(w);
    });
    var f = el('div', 'pie'), ok = el('button', 'ok', touch ? tr('ABRIR') : tr('E ABRIR')), no = el('button', 'no', touch ? tr('DEJARLO') : tr('ESC DEJARLO')); ok.type = no.type = 'button'; ok.tabIndex = no.tabIndex = -1;
    ok.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); prueba(); }); no.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); close(); }); f.appendChild(ok); f.appendChild(no); h.appendChild(f);
    if (!touch) h.appendChild(el('small', '', tr('Flechas: elegir la rueda y girarla')));
    (document.getElementById('stage') || document.body).appendChild(d); S.box = d; try { if (document.exitPointerLock && document.pointerLockElement) document.exitPointerLock(); } catch (e2) { /* nada */ } pinta(); sfx('terror.rueda');
  }
  function pinta() { if (!S.box) return; var w = S.box.querySelectorAll('.rueda'); for (var i = 0; i < w.length; i++) { w[i].classList.toggle('sel', i === S.sel); w[i].querySelector('b').textContent = S.d[i]; } }
  function gira(n) { S.d[S.sel] = (S.d[S.sel] + n + 10) % 10; sfx('terror.rueda'); pinta(); }
  function elige(n) { S.sel = (S.sel + n + 3) % 3; pinta(); }
  function close() { if (!S.open) return; S.open = null; if (S.box && S.box.parentNode) S.box.parentNode.removeChild(S.box); S.box = null; if (ACH.input && ACH.input.releaseAll) ACH.input.releaseAll(); }
  function prueba() {
    if (!S.open || performance.now() - S.t < 250) return false; var c = code(), G = ACH.G, b = S.open;
    if (c.some(function (v, i) { return v !== S.d[i]; })) { sfx('terror.candado', { no: 1 }); var h = S.box.querySelector('.caja'); h.classList.remove('mal'); void h.offsetWidth; h.classList.add('mal'); return false; }
    var m = read(), id = levelId(); m.o[id] = 1; write(); sfx('terror.candado'); close();
    PREMIO.concat(EXTRA[id] ? [[EXTRA[id], 1]] : []).forEach(function (q) { var I = ACH.inv; if (!I || !I.defs[q[0]]) return; var left = I.add(q[0], q[1]); if (left > 0 && I.drop) { try { I.drop(b.x, b.y + 12, [{ id: q[0], n: left }]); } catch (e) { /* mochila llena: queda en el piso */ } } });
    if (ACH.hud && ACH.hud.toast) ACH.hud.toast('¡EL BAÚL SE ABRIÓ!'); if (G.stats) G.stats.baules = (G.stats.baules || 0) + 1;
    try { if (ACH.partida && ACH.partida.save) ACH.partida.save(G); } catch (e2) { /* sin guardar */ }
    return true;
  }
  function tecla(c) {
    if (c === 'ArrowLeft' || c === 'KeyA') elige(-1); else if (c === 'ArrowRight' || c === 'KeyD') elige(1); else if (c === 'ArrowUp' || c === 'KeyW') gira(1); else if (c === 'ArrowDown' || c === 'KeyS') gira(-1);
    else if (/^(Digit|Numpad)\d$/.test(c)) { S.d[S.sel] = +c.slice(-1); sfx('terror.rueda'); S.sel = Math.min(2, S.sel + 1); pinta(); }
    else if (c === 'KeyE' || c === 'Enter' || c === 'Space') prueba(); else if (c === 'Escape' || c === 'Backspace') close();
  }
  window.addEventListener('keydown', function (e) { if (!S.open) return; e.preventDefault(); e.stopImmediatePropagation(); tecla(e.code); }, true);
  function freeze() {   // control: lo que no llega por el teclado
    if (!S.open) return false; var I = ACH.input; if (I && I.pressed) ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyE', 'Escape'].forEach(function (c) { if (S.open && I.pressed(c)) { if (I.consume) I.consume(c); tecla(c); } }); return !!S.open;
  }
  function draw(g, x, y, ab) {   // sin modelo 3D (gráficos CLÁSICO, lo lejano)
    var R = function (c, a, b, w, h) { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
    R('#120d0b', -10, -11, 20, 11); R('#5a3a22', -9, -7, 18, 6); R('#6d4829', -9, ab ? -14 : -10, 18, ab ? 3 : 4); if (ab) R('#0a0706', -8, -10, 16, 3); R('#8d8a80', -7, -10, 2, 9); R('#8d8a80', 5, -10, 2, 9); if (!ab) { R('#c9a24a', -2, -7, 4, 4); R('#3a2c12', 0, -6, 1, 2); }
  }
  function drawables(G) { var p = G.player, ab = abierto(); return list().filter(function (b) { return Math.abs(b.x - p.x) < 560 && Math.abs(b.y - p.y) < 460; }).map(function (b) { return { x: b.x, y: b.y, mob3d: ab ? 'baul_abierto' : 'baul', draw: function (g, cx, cy) { draw(g, Math.round(b.x - cx), Math.round(b.y - cy), ab); } }; }); }
  (ACH.levelHooks = ACH.levelHooks || []).push(function () { S.id = null; S.list = []; S.d = [0, 0, 0]; if (S.open) close(); });
  ACH.baules = { S: S, list: list, near: near, open: open, close: close, freeze: freeze, tecla: tecla, pista: pista, leido: leido, sabe: sabe, drawables: drawables, nuevaPartida: nuevaPartida, code: code, abierto: abierto, on: on };
})();
