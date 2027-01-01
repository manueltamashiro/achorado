/* ACHORADO — js/engine/estilo.js → ACH.estilo (MUNDO-ABIERTO.md, «Aire de mundo abierto»).
   1) NOMBRES abajo a la derecha: el distrito al llegar, el vehículo al subirse. Salen, se quedan un rato y se van.
   2) RUEDA DE ARMAS: mantener O. El mundo va en cámara lenta; se escoge con el mouse (o las flechas; en el celular, tocando) y al soltar queda en la mano.
      Un toque corto de O sigue cambiando a la siguiente, como siempre.
   API: ACH.estilo = { nombre(txt, clase), rueda: { on(), paso(G, I) } } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {}, TAU = Math.PI * 2;
  function call(o, f) { if (!o || typeof o[f] !== 'function') return null; try { return o[f].apply(o, Array.prototype.slice.call(arguments, 2)); } catch (e) { return null; } }
  function tr(s) { var r = call(ACH.i18n, 'tr', s); return r == null ? s : r; }
  function stage() { return document.getElementById('stage'); }

  /* ---------------- Nombres ---------------- */
  var el = null, tm = 0;
  function nombre(txt, clase) {
    var st = stage(); if (!st || !txt) return; if (!el) { el = document.createElement('div'); el.id = 'estiloNombre'; st.appendChild(el); }
    el.textContent = tr(txt); el.className = clase || ''; void el.offsetWidth; el.classList.add('on'); clearTimeout(tm); tm = setTimeout(function () { el.classList.remove('on'); }, 3600);
  }
  var wasL = null, wasV = null, sinceL = 0;
  function mira() {
    var G = ACH.G; if (!G || G.state !== 'playing' || call(ACH.tocada, 'active')) return;
    var h = call(ACH.mundo, 'here'); if (h && h !== wasL) { if (++sinceL > 3) { wasL = h; sinceL = 0; nombre((ACH.mundo.NAME || {})[h], 'lugar'); return; } }
    var v = call(ACH.coche, 'v') || null; if (v !== wasV) { wasV = v; if (v) nombre(ACH.coche.T[v.t].n, 'carro'); }
  }
  setInterval(mira, 250);

  /* ---------------- Rueda de armas ---------------- */
  var W = { on: false, t: 0, L: [], i: 0, x: 0, y: 0, ui: null };
  function pinta() {
    var R = W.ui; if (!R) { R = W.ui = document.createElement('div'); R.id = 'ruedaArmas'; stage().appendChild(R); }
    R.innerHTML = ''; var n = W.L.length; W.L.forEach(function (q, i) {
      var a = -Math.PI / 2 + i / n * TAU, d = document.createElement('div'); d.className = 'ra' + (q.mano ? ' mano' : ''); d.style.left = (50 + Math.cos(a) * 36) + '%'; d.style.top = (50 + Math.sin(a) * 36) + '%';
      if (q.icon) { var c = document.createElement('canvas'); c.width = q.icon.width; c.height = q.icon.height; c.getContext('2d').drawImage(q.icon, 0, 0); d.appendChild(c); } d.addEventListener('pointerdown', function (e) { if (!W.dedo) return; e.preventDefault(); e.stopPropagation(); W.i = i; cierra(true); }); R.appendChild(d); q.el = d;
    });
    var m = document.createElement('div'); m.className = 'ra-txt'; m.innerHTML = '<b></b><span></span>'; R.appendChild(m); W.txt = m; marca();
  }
  function marca() {
    W.L.forEach(function (q, i) { if (q.el) q.el.classList.toggle('sel', i === W.i); }); var q = W.L[W.i]; if (!q || !W.txt) return;
    W.txt.firstChild.textContent = tr(q.n); var d = q.dur, g = ACH.arsenal && ACH.arsenal.GUNS[q.id]; W.txt.lastChild.textContent = g ? Math.max(0, Math.round(d) - 1) + ' / ' + (ACH.inv ? ACH.inv.count(g.am) : 0) : q.max ? Math.round(d / q.max * 100) + '%' : '';
  }
  function abre() {
    W.L = call(ACH.equipo, 'opciones') || []; if (W.L.length < 2) return false; W.on = true; W.x = W.y = 0; W.i = Math.max(0, W.L.findIndex(function (q) { return q.mano; }));
    if (ACH.primera && ACH.primera.S) ACH.primera.S.rueda = true; pinta(); W.ui.classList.add('on'); call(ACH.audio, 'emit', 'ui.move'); return true;
  }
  function cierra(usa) {
    W.dedo = false; if (!W.on) return; W.on = false; if (ACH.primera && ACH.primera.S) ACH.primera.S.rueda = false; if (W.ui) W.ui.classList.remove('on'); var q = W.L[W.i]; if (usa && q && !q.mano) call(ACH.equipo, 'elige', q.pos);
  }
  function apunta(x, y) { if (Math.hypot(x, y) < 0.35) return; var n = W.L.length, a = Math.atan2(y, x) + Math.PI / 2, i = ((Math.round(a / TAU * n) % n) + n) % n; if (i !== W.i) { W.i = i; marca(); call(ACH.audio, 'emit', 'ui.move'); } }
  window.addEventListener('mousemove', function (e) {
    if (!W.on) return; if (document.pointerLockElement) { W.x += e.movementX / 70; W.y += e.movementY / 70; var l = Math.hypot(W.x, W.y); if (l > 1) { W.x /= l; W.y /= l; } apunta(W.x, W.y); }
    else { var r = stage().getBoundingClientRect(); apunta((e.clientX - r.left - r.width / 2) / (r.height * 0.3), (e.clientY - r.top - r.height / 2) / (r.height * 0.3)); }
  });
  // cada paso del juego, desde equipo.js. Devuelve 'toque' si fue un toque corto
  function paso(G, I, key, dt) {
    if (W.dedo) { if (W.on) call(ACH.compas, 'slowmo', 0.12, 0.22); return null; }
    if (I.pressed(key)) { W.t = 0.0001; return null; }
    if (W.t > 0 && !I.down(key)) { var corto = !W.on && W.t < 0.24; W.t = 0; if (W.on) cierra(true); return corto ? 'toque' : null; }
    if (W.t > 0) { W.t += W.on ? 0 : dt; if (!W.on && W.t >= 0.24 && !abre()) W.t = 0; }
    if (W.on) {
      call(ACH.compas, 'slowmo', 0.12, 0.22); var x = (I.down('ArrowRight') ? 1 : 0) - (I.down('ArrowLeft') ? 1 : 0), y = (I.down('ArrowDown') ? 1 : 0) - (I.down('ArrowUp') ? 1 : 0); if (x || y) apunta(x, y);
    }
    return null;
  }
  setInterval(function () { if (W.on && (!ACH.G || ACH.G.state !== 'playing')) { W.t = 0; cierra(false); } }, 200);
  window.addEventListener('blur', function () { W.t = 0; cierra(false); });

  // En el celular: el botón ARMA (equipo.js) abre la rueda; se toca un arma para tomarla (la que ya tienes, para cerrar)
  function dedo() { if (W.on) { cierra(false); return true; } W.dedo = true; if (!abre()) { W.dedo = false; return false; } return true; }

  ACH.estilo = { nombre: nombre, rueda: { on: function () { return W.on; }, paso: paso, dedo: dedo, W: W } };
})();
