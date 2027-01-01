/* ACHORADO — js/engine/logros.js → ACH.logros: LOGROS (LOGROS.md)
   Se miran cada medio segundo contra el estado del juego (nada de ganchos repartidos): cada ficha tiene una prueba sobre los totales
   guardados (T) y la partida en curso. Al ganar uno: aviso arriba a la derecha y acorde. Galería en el título y en la pausa.
   Guardado en 'achorado.logros.v1' = {ok: {id: fecha}, T: {fans, paradas, …}}.
   API: open(onClose) · close() · isOpen() · count() · give(id) · onCritica() · add(total, n) · LIST */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {}, KEY = 'achorado.logros.v1', D = null, last = {}, queue = [], showing = null;
  var DIST = ['gambetta', 'cerro', 'miraflores', 'costaverde', 'barranco', 'jesusmaria', 'sanfelipe', 'pueblolibre', 'loreto', 'viaexpresa', 'lince', 'galeon', 'lancha', 'sanisidro'];
  function P() { try { return ACH.viaje && ACH.viaje.progress ? ACH.viaje.progress() : {}; } catch (e) { return {}; } }
  function ndist(x) { var n = 0; DIST.forEach(function (d) { if (x.P[d]) n++; }); return n; }
  function nS(x) { var a = ACH.critica ? ACH.critica.all() : {}, n = 0; for (var k in a) if (a[k].g === 'S') n++; return n; }
  function hist(f) { try { return ACH.historia ? f(ACH.historia) | 0 : 0; } catch (e) { return 0; } }   // HISTORIA.md
  // [id, nombre, qué hay que hacer, prueba(x), meta, lleva(x)] — x = {s: stats, T: totales, P: niveles ganados, G}
  var L = [
    ['fan1', 'PRIMER FAN', 'Tumba a tu primer zombie', function (x) { return x.T.fans >= 1; }],
    ['fans100', 'TELONERO', 'Tumba 100 zombies en total', null, 100, function (x) { return x.T.fans; }],
    ['fans500', 'LLENÓ EL ESTADIO', 'Tumba 500 zombies en total', null, 500, function (x) { return x.T.fans; }],
    ['fans1500', 'GIRA NACIONAL', 'Tumba 1500 zombies en total', null, 1500, function (x) { return x.T.fans; }],
    ['racha8', 'CON EL PIE MARCADO', 'Encadena 8 golpes a compás', null, 8, function (x) { return x.T.racha; }],
    ['racha20', 'METRÓNOMO HUMANO', 'Encadena 20 golpes a compás', null, 20, function (x) { return x.T.racha; }],
    ['jarana', 'JARANA COMPLETA', 'Llega a ¡ACHORADO! en el medidor', null, 4, function (x) { return x.T.jarana; }],
    ['tocada1', 'BUENAS NOCHES, CALLAO', 'Cierra una pelea en cámara lenta', function (x) { return x.T.tocadas >= 1; }],
    ['tocada25', 'CIERRE DE GALA', 'Cierra 25 peleas en cámara lenta', null, 25, function (x) { return x.T.tocadas; }],
    ['paradas', 'ESGRIMA DE BARRIO', 'Haz 20 paradas', null, 20, function (x) { return x.T.paradas; }],
    ['contras', 'CONTRAPUNTO', 'Haz 50 contragolpes', null, 50, function (x) { return x.T.contras; }],
    ['quites', 'NI ME TOCAS', 'Haz 25 quites a tiempo', null, 25, function (x) { return x.T.quitesATiempo; }],
    ['multi', 'DOS POR UNO', 'Dale a varios de un solo golpe 15 veces', null, 15, function (x) { return x.T.multi; }],
    ['gambetta', 'CHALACO', 'Gana la Gambetta', function (x) { return !!x.P.gambetta; }],
    ['cerro', 'LA CRUZ DEL CERRO', 'Llega a la cima', function (x) { return !!x.P.cerro; }],
    ['costa', 'HASTA EL MAR', 'Gana Miraflores y la Costa Verde', function (x) { return !!(x.P.miraflores && x.P.costaverde); }],
    ['sanisidro', 'QUIEBRA FRAUDULENTA', 'Gana San Isidro', function (x) { return !!x.P.sanisidro; }],
    ['lima', 'LIMA ENTERA', 'Gana todos los distritos', null, DIST.length, ndist],
    ['noches', 'BUENAS NOCHES', 'Haz dormir en paz a 9 jefes', null, 9, function () { return hist(function (h) { return h.perdonados(); }); }],
    ['voces', 'YA TE ESCUCHÉ', 'Escucha las 12 notas de voz de mamá', null, 12, function () { return hist(function (h) { return h.voces(); }); }],
    ['encargos', 'VECINO ILUSTRE', 'Cumple 8 encargos', null, 8, function () { return hist(function (h) { return h.encargos(); }); }],
    ['concierto', 'LA ÚLTIMA Y NOS VAMOS', 'Toca el gran concierto', function (x) { return !!x.P.concierto; }],
    ['duerme', 'TODO LIMA DUERME', 'Llega al final completo', function () { return hist(function (h) { return h.data().fin === 3 ? 1 : 0; }) === 1; }],
    ['invicto', 'INTOCABLE', 'Gana un distrito sin morir y con menos de 60 de daño', null],
    ['nota', 'APLAUSO DE PIE', 'Saca ACHORADO en la crítica', null, 1, nS],
    ['notas5', 'DISCO DE ORO', 'Saca ACHORADO en 5 distritos', null, 5, nS],
    ['sinfin5', 'UNA MÁS', 'Llega a la ola 5 de la tocada sin fin', null, 5, function (x) { return x.T.ola; }],
    ['sinfin10', 'OTRA, OTRA', 'Llega a la ola 10 de la tocada sin fin', null, 10, function (x) { return x.T.ola; }],
    ['sinfin20', 'NO SE VAYAN', 'Llega a la ola 20 de la tocada sin fin', null, 20, function (x) { return x.T.ola; }]
  ].map(function (a) { return { id: a[0], name: a[1], desc: a[2], test: a[3], max: a[4] || 0, val: a[5] || null }; });

  function load() { if (D) return D; try { D = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { D = null; } if (!D || !D.ok) D = { ok: {}, T: {} }; D.T = D.T || {}; return D; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { /* en memoria */ } }
  var SUM = ['paradas', 'contras', 'quitesATiempo', 'multi', 'tocadas'], MAX = ['racha', 'jarana'];
  function ctx() { var G = ACH.G || {}; return { G: G, s: G.stats || {}, T: load().T, P: P() }; }
  // totales = lo guardado + lo que subió desde la última mirada (los contadores de la partida vuelven a 0 en cada nivel)
  function collect() {
    var G = ACH.G, T = load().T, ch = false; if (!G || !G.stats) return false;
    function up(k, v) { var p = last[k] || 0; if (v > p) { T[k] = (T[k] || 0) + v - p; ch = true; } last[k] = v; }
    if (last.st !== G.stats) { last = { st: G.stats, fans: G.fans | 0 }; }   // nivel nuevo: los fans que se traen no cuentan otra vez
    up('fans', G.fans | 0); SUM.forEach(function (k) { up(k, G.stats[k] | 0); });
    MAX.forEach(function (k) { var v = G.stats[k] | 0; if (v > (T[k] || 0)) { T[k] = v; ch = true; } });
    return ch;
  }
  function tick() {
    var G = ACH.G; if (!G || (G.state !== 'playing' && G.state !== 'won' && G.state !== 'cine')) return;
    var ch = collect(), x = ctx(), i; for (i = 0; i < L.length; i++) { var a = L[i]; if (D.ok[a.id]) continue; var ok = false; try { ok = a.test ? a.test(x) : a.val ? (a.val(x) || 0) >= a.max : false; } catch (e) { ok = false; } if (ok) give(a.id); }
    if (ch) save();
  }
  function give(id) {
    load(); if (D.ok[id]) return false; var a = null; L.forEach(function (q) { if (q.id === id) a = q; }); if (!a) return false;
    D.ok[id] = Date.now(); save(); queue.push(a); pump(); return true;
  }
  function el(t, c, p, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; if (p) p.appendChild(e); return e; }
  function pump() {
    if (showing || !queue.length) return; var a = queue.shift(), st = document.getElementById('stage') || document.body, d = el('div', 'lg-toast', st); showing = d; d.setAttribute('role', 'status');
    el('i', 'lg-ico', d); var t = el('div', '', d); el('small', '', t, 'LOGRO'); el('b', '', t, a.name); el('span', '', t, a.desc);
    if (ACH.compas) try { ACH.compas.chord(true); } catch (e) { /* nada */ }
    setTimeout(function () { d.classList.add('on'); }, 30); setTimeout(function () { d.classList.remove('on'); }, 3900); setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); showing = null; pump(); }, 4350);
  }
  function onCritica(level, R, G) { if (!(G.deaths | 0) && ((G.stats && G.stats.dano) | 0) < 60 && R.fans >= 8) give('invicto'); }
  function add(k, v) { var T = load().T; if (v > (T[k] || 0)) { T[k] = v; save(); } }
  function count() { load(); var n = 0; L.forEach(function (a) { if (D.ok[a.id]) n++; }); return n; }

  /* ---------------- Galería ---------------- */
  var over = null, cb = null;
  function open(done) {
    cb = done || null; if (!over) { over = el('div', 'screen dim lg-over', document.getElementById('stage') || document.body); over.id = 'lgOver'; over.setAttribute('data-ui', ''); ['mousedown', 'pointerdown', 'touchstart', 'click', 'wheel'].forEach(function (t) { over.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); }); }
    over.innerHTML = ''; var p = el('div', 'poster small lg-poster', over), x = ctx(); el('h2', '', p, 'LOGROS'); el('p', 'pz-note', p, count() + ' / ' + L.length);
    var g = el('div', 'lg-grid', p); L.forEach(function (a) {
      var ok = !!D.ok[a.id], c = el('div', 'lg-card' + (ok ? ' ok' : ''), g); el('i', 'lg-ico', c); var t = el('div', '', c); el('b', '', t, a.name); el('span', '', t, a.desc);
      if (!ok && a.max > 1 && a.val) { var v = Math.min(a.max, a.val(x) || 0), tr = el('u', 'lg-bar', t); el('em', '', tr).style.width = Math.round(v / a.max * 100) + '%'; el('small', '', t, v + ' / ' + a.max); }
    });
    var b = el('button', 'pz-btn alt f', p, '◀ VOLVER'); b.type = 'button'; b.tabIndex = -1; b.setAttribute('data-ui', ''); b.addEventListener('click', function (e) { e.preventDefault(); close(); });
    over.classList.add('on'); g.scrollTop = 0; return true;
  }
  function close() { if (!isOpen()) return false; over.classList.remove('on'); try { ACH.audio.emit('ui.back'); } catch (e) { /* nada */ } try { ACH.input.reset(); } catch (e2) { /* nada */ } var f = cb; cb = null; if (f) f(); return true; }
  function isOpen() { return !!(over && over.classList.contains('on')); }
  window.addEventListener('keydown', function (e) {
    if (!isOpen()) return; var c = e.code || e.key, g = over.querySelector('.lg-grid');
    if (c === 'ArrowDown' || c === 'KeyS') g.scrollTop += 60; else if (c === 'ArrowUp' || c === 'KeyW') g.scrollTop -= 60; else if (!e.repeat && (c === 'Enter' || c === 'NumpadEnter' || c === 'Space' || c === 'Escape' || c === 'Backspace')) close();
    if (/^F\d+$/.test(c)) return; e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  function hook() { if (ACH.pausa && ACH.pausa.addItem) ACH.pausa.addItem({ id: 'logros', label: 'LOGROS', order: 58, onClick: function () { open(); } }); setInterval(tick, 500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook); else setTimeout(hook, 0);
  ACH.logros = { LIST: L, open: open, close: close, isOpen: isOpen, count: count, give: give, add: add, onCritica: onCritica, tick: tick, data: load };
})();
