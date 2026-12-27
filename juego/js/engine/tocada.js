/* ACHORADO — js/engine/tocada.js → ACH.tocada: LA TOCADA SIN FIN (TOCADA.md)
   Modo aparte: olas sin fin en la Gambetta, frente a la tarima de la orquesta. Entre ola y ola escoges uno de tres arreglos (mejoras).
   Se entra desde el título. La página se recarga con una marca en sessionStorage, y mientras dura:
     · nada de lo que guarda el juego llega al disco (sandbox de localStorage): tu partida queda como estaba;
     · solo salen de ahí la marca del modo, los logros y las opciones;
     · la historia de la Gambetta, los viajes y la salida del nivel están apagados.
   Al morir: resultado, OTRA TOCADA o SALIR (otra recarga limpia).
   API: on() · enter() · exit() · best() · state() · pick(i) */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {}, FLAG = 'achorado.tocada.on', KEY = 'achorado.tocada.v1', KEEP = /^(achorado\.(tocada|logros|opciones|audio|vista|touch|joystick|vibra)|ach\.)/;
  var ON = false; try { ON = sessionStorage.getItem(FLAG) === '1'; } catch (e) { ON = false; }
  function best() { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || { ola: 0, pts: 0 }; } catch (e) { return { ola: 0, pts: 0 }; } }
  function go(on) { try { if (on) sessionStorage.setItem(FLAG, '1'); else sessionStorage.removeItem(FLAG); } catch (e) { return false; } try { location.hash = ''; } catch (e2) { /* nada */ } location.reload(); return true; }
  function enter() { return go(true); }
  function exit() { return go(false); }
  ACH.tocada = { on: function () { return ON; }, enter: enter, exit: exit, best: best };
  if (!ON) return;

  /* ---------------- Nada de esto se guarda ---------------- */
  (function () {
    var LS; try { LS = window.localStorage; } catch (e) { return; } var SP = window.Storage && Storage.prototype; if (!SP || !LS) return;
    var get = SP.getItem, set = SP.setItem, rem = SP.removeItem, shadow = {};
    SP.setItem = function (k, v) { if (this === LS && !KEEP.test(k)) shadow[k] = String(v); else set.call(this, k, v); };
    SP.getItem = function (k) { return this === LS && Object.prototype.hasOwnProperty.call(shadow, k) ? shadow[k] : get.call(this, k); };
    // quien nunca jugó la historia entra con la guitarra ya despierta (solo en la copia): si no, el diálogo de la primera vez paraba una ola
    try { var hk = 'achorado.habilidades.v1', h = JSON.parse(get.call(LS, hk) || 'null'); if (!h || !h.despierta) shadow[hk] = JSON.stringify({ v: 1, despierta: true, xp: 0, nivel: 1, puntos: 1, rangos: {}, sabor: 60, pista: true, jefaPremio: false }); } catch (e2) { /* nada */ }
    SP.removeItem = function (k) { if (this === LS && !KEEP.test(k)) shadow[k] = null; else rem.call(this, k); };
  })();

  var T = 16, A = { x0: 74 * T, x1: 95 * T, y0: 11 * T + 14, y1: 38 * T, cx: 86 * T, cy: 29 * T };   // la cuadra: tarima, dos pistas, 2º jirón
  var R = { ola: 0, pts: 0, left: 0, alive: [], cd: 0, phase: 'cartel', t: 0, perks: {}, offer: null, seen: 0, kills: 0 }, H = null, over = null, rows = [], sel = 0;
  function el(t, c, p, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; if (p) p.appendChild(e); return e; }
  function sfx(n) { try { ACH.audio.emit(n); } catch (e) { /* nada */ } }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function C() { return ACH.ent.CFG; }
  function K() { return ACH.compas.P; }

  /* ---------------- Los arreglos: mejoras que se suman (n = cuántas veces) ---------------- */
  var PERKS = [
    { id: 'cuerdas', name: 'CUERDAS NUEVAS', desc: 'Los golpes a compás pegan 25 % más.', max: 5, fn: function () { K().dmg += 0.25; } },
    { id: 'oido', name: 'OÍDO ABSOLUTO', desc: 'El pulso perdona 20 % más.', max: 3, fn: function () { K().tol.normal *= 1.2; K().tol.facil *= 1.2; } },
    { id: 'pulmon', name: 'PULMÓN DE ALTURA', desc: 'Más aliento, y vuelve más rápido.', max: 4, fn: function () { R.airB = (R.airB || 0) + 20; bonus(); C().staminaRegen += 5; ACH.G.player.stamina = C().staminaMax; } },
    { id: 'anticucho', name: 'ANTICUCHO DOBLE', desc: 'Recuperas 50 de vida y tu máximo sube 10.', max: 99, fn: function () { var p = ACH.G.player; R.hpB = (R.hpB || 0) + 10; bonus(); p.hp = Math.min(p.hpMax || C().hpMax, p.hp + 50); } },
    { id: 'zapatillas', name: 'ZAPATILLAS DE MARCA', desc: 'Caminas y corres 8 % más rápido.', max: 4, fn: function () { C().walk *= 1.08; C().run *= 1.08; } },
    { id: 'parlante', name: 'PARLANTE PRESTADO', desc: 'La onda de ¡ACHORADO! llega más lejos y pega más.', max: 4, fn: function () { K().splash += 14; K().splashDmg += 0.5; } },
    { id: 'coro', name: 'EL CORO DEL BARRIO', desc: 'La jarana dura más antes de enfriarse.', max: 3, fn: function () { K().grace += 1.6; K().top += 3; K().decay *= 0.8; } },
    { id: 'piel', name: 'CASACA DE CUERO', desc: 'Recibes 15 % menos de daño.', max: 4, fn: function () { R.armor = (R.armor || 1) * 0.85; } },
    { id: 'aplauso', name: 'SED DE APLAUSO', desc: 'Tumbar a compás te cura 3.', max: 3, fn: function () { R.leech = (R.leech || 0) + 3; } },
    { id: 'titina', name: 'TITINA CON CALLE', desc: 'Titina vuelve al ataque 30 % antes.', max: 3, fn: function () { C().qCD *= 0.7; } },
    { id: 'pegada', name: 'MANO PESADA', desc: 'Todos tus golpes empujan más lejos.', max: 3, fn: function () { C().atkKnock *= 1.35; } },
    { id: 'economia', name: 'MUÑECA SUELTA', desc: 'El guitarrazo cansa 20 % menos.', max: 3, fn: function () { C().atkCost *= 0.8; } }
  ];
  // el árbol de habilidades vuelve a escribir los topes cuando subes de nivel: aquí se les suma otra vez lo ganado en la tocada
  function bonus() {
    var c = C(); if (R.hpNow !== c.hpMax) R.hpBase = c.hpMax; if (R.airNow !== c.staminaMax) R.airBase = c.staminaMax;
    R.hpNow = c.hpMax = R.hpBase + (R.hpB || 0); R.airNow = c.staminaMax = R.airBase + (R.airB || 0);
  }
  function offer() {
    var pool = PERKS.filter(function (p) { return (R.perks[p.id] || 0) < p.max; }), o = [], p = ACH.G.player, hurt = p.hp < C().hpMax * 0.45;
    if (hurt) { o.push(PERKS[3]); pool = pool.filter(function (q) { return q.id !== 'anticucho'; }); }   // herido: la comida siempre sale
    while (o.length < 3 && pool.length) o.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    return o;
  }

  /* ---------------- Las olas ---------------- */
  function plan(n) {   // qué entra en la ola n
    var N = Math.min(34, Math.round(4 + n * 1.7)), L = [], i, r; if (n % 5 === 0) N += 3;
    for (i = 0; i < N; i++) {
      r = Math.random();
      if (n >= 3 && r < 0.14) L.push(['cobrador']); else if (n >= 2 && r < 0.3) L.push(['escolar']); else if (n >= 4 && r < 0.4) L.push(['ciego']); else if (n >= 5 && r < 0.5) L.push(['senoraOlla']); else if (n >= 7 && r < 0.58) L.push(['senoraBalde']);
      else if (n >= 4 && r < 0.68) L.push(['caminante', { loco: ['skate', 'bici', 'carretilla', 'muletas'][Math.floor(Math.random() * 4)] }]);
      else L.push(['caminante', { macizo: n >= 3 && Math.random() < Math.min(0.5, n * 0.03) }]);
    }
    if (n % 5 === 0) for (i = 0; i < 2 + n / 5; i++) L.splice(Math.floor(Math.random() * L.length), 0, ['caminante', { macizo: true, jefe: 1 }]);
    return L;
  }
  function cap() { return Math.min(16, 5 + Math.floor(R.ola * 0.8)); }
  function spawn(G, it) {
    var p = G.player, W = ACH.world, x, y, i; for (i = 0; i < 40; i++) {
      var side = Math.random(); if (side < 0.36) { x = A.x0 - rnd(10, 60); y = rnd(A.y0 + 40, A.y1 - 30); } else if (side < 0.72) { x = A.x1 + rnd(10, 60); y = rnd(A.y0 + 40, A.y1 - 30); } else { x = rnd(84.4, 87.4) * T; y = side < 0.86 ? rnd(5, 9) * T : rnd(40, 43) * T; }
      if (Math.abs(x - p.x) + Math.abs(y - p.y) > 150 && !W.collideCircle(x, y, 6)) break;
    }
    if (i >= 40) return false;
    var z = ACH.ent.makeZombie(it[0], x, y, it[1]); z._toc = 1; z.state = 'perseguir'; z.lostT = 0; z.lastX = p.x; z.lastY = p.y; if (it[1] && it[1].jefe) { z.hp += 4 + R.ola * 0.4; z._jefe = 1; } if (R.ola > 6) z.hp += Math.floor((R.ola - 4) / 3);
    G.zombies.push(z); R.alive.push(z); return true;
  }
  function next() { R.ola++; R.queue = plan(R.ola); R.phase = 'ola'; R.cd = 0.4; R.bonus = 0; banner('OLA ' + R.ola, R.ola % 5 === 0 ? '¡Vienen los pesados!' : R.ola === 1 ? 'Golpea a compás: vale más' : ''); sfx('horde'); if (R.ola === 5) try { ACH.noche.start(ACH.G); } catch (e) { /* nada */ } }
  function step(G) {
    if (G.state !== 'playing' || R.phase === 'cartel') return; var p = G.player, dt = 1 / 60, i;
    p.x = Math.max(A.x0, Math.min(A.x1, p.x)); p.y = Math.max(A.y0, Math.min(A.y1, p.y)); if (p.guitar) p.guitar.dur = p.guitar.max;   // aquí la guitarra no se rompe
    if (C().hpMax !== R.hpNow || C().staminaMax !== R.airNow) bonus();
    G.baseCD = G.clock + 9; G.respawnT = 0;
    for (i = G.zombies.length - 1; i >= 0; i--) if (!G.zombies[i]._toc && !G.zombies[i].social && G.zombies[i].state !== 'muerto') G.zombies.splice(i, 1);
    for (i = R.alive.length - 1; i >= 0; i--) {
      var z = R.alive[i]; if (z.state === 'muerto' || G.zombies.indexOf(z) < 0) {
        R.alive.splice(i, 1); R.kills++; var lv = ACH.compas.level(), g = Math.round((z._jefe ? 50 : 10) * (1 + lv * 0.5)); R.pts += g; var w = p.atkW; if (R.leech && w && w.compas) p.hp = Math.min(p.hpMax || C().hpMax, p.hp + R.leech); continue;
      }
      var far = Math.abs(z.x - p.x) + Math.abs(z.y - p.y); z._tl = far > 110 ? (z._tl || 0) + dt : 0;   // atascado lejos (una reja, un camión): vuelve a entrar por otro lado, para que la ola siempre se pueda acabar
      if (z._tl > 13) { z._tl = 0; for (var q = 0; q < 30; q++) { var nx = Math.random() < 0.5 ? A.x0 - rnd(4, 30) : A.x1 + rnd(4, 30), ny = rnd(A.y0 + 50, A.y1 - 40); if (Math.abs(nx - p.x) > 120 && !ACH.world.collideCircle(nx, ny, 6)) { z.x = nx; z.y = ny; z.path = null; break; } } }
      if (z.state === 'deambular' || z.state === 'investigar') { z.state = 'perseguir'; z.lostT = 0; z.lastX = p.x; z.lastY = p.y; }   // nadie se queda paseando
    }
    if (R.phase === 'ola') {
      R.cd -= dt; if (R.queue.length && R.alive.length < cap() && R.cd <= 0) { if (spawn(G, R.queue[0])) R.queue.shift(); R.cd = Math.max(0.12, 0.7 - R.ola * 0.03); }
      if (!R.queue.length && !R.alive.length) { R.phase = 'fin'; R.t = 1.5; R.pts += R.ola * 50; banner('OLA ' + R.ola + ' ✓', '+' + R.ola * 50); if (ACH.logros) ACH.logros.add('ola', R.ola); }
    } else if (R.phase === 'fin') { R.t -= dt; if (R.t <= 0) choose(); }
    hud();
  }

  /* ---------------- Pantalla ---------------- */
  function hud() {
    if (!H) { var st = document.getElementById('stage'); H = el('div', '', st); H.id = 'tocHud'; H.o = el('b', '', H); H.q = el('span', '', H); H.p = el('em', '', H); }
    var n = R.phase === 'ola' ? R.queue.length + R.alive.length : 0, k = R.ola + '|' + n + '|' + R.pts; if (H.k === k) return; H.k = k;
    H.o.textContent = 'OLA ' + R.ola; H.q.textContent = n ? 'QUEDAN ' + n : 'OLA LIMPIA'; H.p.textContent = R.pts + ' PTS';
  }
  function banner(a, b) { var st = document.getElementById('stage'), d = el('div', 'toc-ban', st); el('b', '', d, a); if (b) el('span', '', d, b); setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 2100); }
  function panel(cls) {
    if (over) over.parentNode.removeChild(over); over = el('div', 'screen dim toc-over on', document.getElementById('stage')); over.classList.add(cls); over.setAttribute('data-ui', ''); rows = []; sel = 0;
    ['mousedown', 'pointerdown', 'touchstart', 'click', 'contextmenu'].forEach(function (t) { over.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
    return el('div', 'poster small toc-poster', over);
  }
  function button(p, cls, fn) { var b = el('button', cls, p); b.type = 'button'; b.tabIndex = -1; b.setAttribute('data-ui', ''); var i = rows.length; rows.push({ b: b, fn: fn }); b.addEventListener('click', function (e) { e.preventDefault(); act(i); }); b.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') focus(i); }); return b; }
  function focus(i) { if (!rows.length) return; sel = (i + rows.length) % rows.length; rows.forEach(function (r, k) { r.b.classList.toggle('f', k === sel); }); }
  function act(i) { var r = rows[i]; if (!r || (over && over.born && performance.now() - over.born < 350)) return; sfx('ui.ok'); r.fn(); }
  function shut() { if (over && over.parentNode) over.parentNode.removeChild(over); over = null; rows = []; ACH.input.reset(); }
  function hold(on) { var G = ACH.G; if (on) { if (G.state === 'playing') setSt('cine'); } else setSt('playing'); }
  function setSt(s) { var G = ACH.G; G.state = s; ACH.hud.setState(s); ACH.input.reset(); }
  function choose() {
    R.phase = 'arreglo'; R.offer = offer(); hold(true); var p = panel('toc-arr'); el('p', 'cr-kick', p, 'OLA ' + R.ola + ' SUPERADA'); el('h2', '', p, 'ESCOGE UN ARREGLO'); var g = el('div', 'toc-cards', p);
    R.offer.forEach(function (o, i) { var b = button(g, 'toc-card', function () { pick(i); }); el('kbd', '', b, String(i + 1)); el('b', '', b, o.name); el('span', '', b, o.desc); var n = R.perks[o.id] || 0; el('small', '', b, n ? 'NIVEL ' + (n + 1) : 'NUEVO'); });
    over.born = performance.now(); focus(0); ACH.compas.chord(true);
  }
  function pick(i) { var o = R.offer && R.offer[i]; if (!o) return false; R.offer = null; R.perks[o.id] = (R.perks[o.id] || 0) + 1; o.fn(); shut(); hold(false); ACH.hud.toast(o.name); next(); return true; }
  function cartel() {
    var b = best(), p = panel('toc-ini'); el('p', 'cr-kick', p, 'AV. GAMBETTA · 2º JIRÓN'); el('h2', '', p, 'LA TOCADA SIN FIN'); el('p', 'toc-txt', p, 'Olas de zombies hasta que caigas. Golpear a compás sube la jarana, y con más jarana cada fan vale más puntos. Entre ola y ola escoges una mejora.');
    if (b.ola) el('p', 'cr-best', p, 'TU MARCA: OLA ' + b.ola + ' · ' + b.pts + ' PTS');
    var r = el('div', 'toc-row', p); button(r, 'pz-btn', start).textContent = 'EMPEZAR'; button(r, 'pz-btn alt', exit).textContent = 'SALIR'; el('p', 'pz-note', p, 'Tu partida guardada no se toca.'); over.born = performance.now(); focus(0);
  }
  function start() { try { ACH.audio.unlock(); } catch (e) { /* nada */ } shut(); setSt('playing'); R.phase = 'fin0'; try { ACH.audio.musicEngine.setMood('explore'); } catch (e2) { /* nada */ } R.t = 0; next(); }
  function dead() {
    var G = ACH.G, b = best(), neu = R.ola > b.ola || (R.ola === b.ola && R.pts > b.pts), s = G.stats || {}; if (neu) try { localStorage.setItem(KEY, JSON.stringify({ ola: R.ola, pts: R.pts, t: Date.now() })); } catch (e) { /* nada */ }
    if (ACH.logros) { ACH.logros.add('ola', R.ola - 1); ACH.logros.tick(); }
    R.phase = 'final'; setSt('cine'); var p = panel('toc-fin'); el('p', 'cr-kick', p, 'SE ACABÓ LA TOCADA'); el('h2', '', p, 'OLA ' + R.ola); var d = el('div', 'stats', p);
    [['Puntos', R.pts], ['Fans tumbados', R.kills], ['Golpes a compás', (s.compas | 0) + ' / ' + (s.golpes | 0)], ['Mejor racha', s.racha | 0]].forEach(function (q) { var w = el('div', '', d); el('span', '', w, q[0]); el('b', '', w, String(q[1])); });
    el('p', 'cr-best' + (neu ? ' neu' : ''), p, neu ? '¡NUEVA MARCA!' : 'TU MARCA: OLA ' + b.ola + ' · ' + b.pts + ' PTS');
    var r = el('div', 'toc-row', p); button(r, 'pz-btn', enter).textContent = 'OTRA TOCADA'; button(r, 'pz-btn alt', exit).textContent = 'SALIR'; over.born = performance.now(); focus(0);
  }
  window.addEventListener('keydown', function (e) {
    if (!over) return; var c = e.code || e.key; if (/^F\d+$/.test(c)) return;
    if (c === 'ArrowLeft' || c === 'ArrowUp' || c === 'KeyA' || c === 'KeyW') focus(sel - 1); else if (c === 'ArrowRight' || c === 'ArrowDown' || c === 'KeyD' || c === 'KeyS' || c === 'Tab') focus(sel + 1);
    else if (/^(Digit|Numpad)[1-3]$/.test(c) && over.classList.contains('toc-arr')) { if (!e.repeat) act(+c.slice(-1) - 1); } else if ((c === 'Enter' || c === 'NumpadEnter' || c === 'Space') && !e.repeat) act(sel);
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);

  /* ---------------- Arranque: se engancha antes que game.js (su init corre en el mismo DOMContentLoaded, después) ---------------- */
  function rig() {
    document.documentElement.classList.add('tocada'); var W = ACH.world, bp0 = W.buildProps, no = function () { return false; };
    W.inExit = no; W.spawns.length = 0; W.cfgNoche = { triggerX: null, triggerY: null, atTime: 1e9, kicker: 'AV. GAMBETTA' }; W.start.x = A.cx; W.start.y = A.cy; if (W.restPoints) { W.restPoints.length = 1; W.restPoints[0].x = A.cx; W.restPoints[0].y = A.cy; }
    if (ACH.noche) ACH.noche.applyLevel(W);
    W.buildProps = function () {   // vallas en las dos bocas de la cuadra: pasan los zombies, Alexander no
      bp0.apply(W, arguments); [A.x0 - 14, A.x1 + 14].forEach(function (x) { for (var y = 16; y <= 34; y += 3) { if (y > 22 && y < 27) continue; var X = x, Y = y * T; if (W.collideCircle(X, Y - 3, 12)) continue; W.props.push({ k: 'barrera', v: 0, dir: 'E', x: X, y: Y, fw: 26, fh: 5, tall: false, tree: false, x0: X - 13, x1: X + 13, y0: Y - 5, y1: Y, cob: false, fade: 1, lift: 0, sortDy: 0 }); } });
    };
    ['gambetta', 'concierto'].forEach(function (k) { var o = ACH[k]; if (o) { o.reset = function () {}; o.update = function () {}; } });
    if (ACH.partida) { ACH.partida.save = no; ACH.partida.menuOn = no; } if (ACH.base) ACH.base.enter = undefined; if (ACH.ent) ACH.ent.updateRespawn = function () {};
    if (ACH.dif && ACH.dif.dmgMul) { var dm = ACH.dif.dmgMul; ACH.dif.dmgMul = function () { return dm.apply(ACH.dif, arguments) * (R.armor || 1); }; }
    ['mapa', 'saltos', 'cuarto', 'fama', 'diario', 'logros'].forEach(function (id) { try { ACH.pausa.removeItem(id); } catch (e) { /* nada */ } });
  }
  function begin() {
    var G = ACH.G, GM = ACH.game; if (!G || !G.player || G.state !== 'title') { setTimeout(begin, 60); return; }
    ['mapa', 'saltos', 'cuarto', 'fama', 'diario', 'logros'].forEach(function (id) { try { ACH.pausa.removeItem(id); } catch (e) { /* nada */ } });
    GM.toTitle = function () { exit(); return true; }; GM.goBase = no2; GM.travel = no2; ACH.debug.start(); G.player.x = A.cx; G.player.y = A.cy; setSt('cine'); GM.onPreStep(step); cartel();
    setInterval(function () { try { if (ACH.dialogo && ACH.dialogo.active()) ACH.dialogo.close(); } catch (e) { /* nada */ } }, 100);   // aquí nadie viene a conversar
    setInterval(function () { if (G.state === 'dead' && R.phase !== 'final' && G.deadT > 1.3) dead(); }, 100);
  }
  function no2() { return false; }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { rig(); setTimeout(begin, 0); }); else setTimeout(function () { rig(); begin(); }, 0);
  ACH.tocada.state = function () { return { ola: R.ola, pts: R.pts, phase: R.phase, queue: R.queue ? R.queue.length : 0, alive: R.alive.length, perks: R.perks, offer: R.offer && R.offer.map(function (o) { return o.id; }) }; };
  ACH.tocada.pick = pick; ACH.tocada.step = step; ACH.tocada.R = R; ACH.tocada.A = A; ACH.tocada.PERKS = PERKS; ACH.tocada.next = next;
})();
