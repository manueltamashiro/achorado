/* ACHORADO — js/engine/personaje.js → ACH.personaje: la pantalla «ARMA A TU ALEXANDER» del título (contrato: PERSONAJE.md).
 * La dibuja partida.js dentro del afiche del título (vistas 'look' y 'lookNew'), con sus mismos botones (tBtn) y su teclado:
 *   - 'look'    : desde el menú (PERSONAJE). LISTO vuelve al menú.
 *   - 'lookNew' : al empezar una PARTIDA NUEVA, después de la dificultad. ¡A LA CALLE! empieza la partida.
 * Filas: PIEL · PELO · POLO · SHORT · SANDALIAS · GUITARRA · TITINA (←/→ o ◀ ▶ cambian; ENTER pasa al siguiente) y abajo
 * AL AZAR · DE SIEMPRE · LISTO. A la izquierda, Alexander caminando y dando la vuelta (arte HD si está) y su retrato.
 * Cada cambio se aplica al toque (ACH.aspecto.set): recolorea los sprites ya horneados y se guarda para todas las páginas. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};

  var NOM = {
    piel: 'PIEL', pelo: 'PELO', polo: 'POLO', short: 'SHORT', sandalia: 'SANDALIAS', guitarra: 'GUITARRA', titina: 'TITINA'
  };
  var VAL = {
    piel: { canela: 'CANELA', miel: 'MIEL', arena: 'ARENA', cafe: 'CAFÉ', cobre: 'COBRE', chocolate: 'CHOCOLATE' },
    pelo: { negro: 'NEGRO', castano: 'CASTAÑO', cobrizo: 'COBRIZO', rubio: 'PINTADO DE RUBIO', canoso: 'CANOSO', azul: 'AZULINO' },
    polo: { rayas: 'RAYAS AZULES', blanquirroja: 'BLANQUIRROJA', rojinegra: 'ROJINEGRA', celeste: 'RAYAS CELESTES', verdeamarilla: 'VERDE Y AMARILLO',
      morada: 'MORADA', negro: 'NEGRO ENTERO', blanco: 'BLANCO ENTERO' },
    short: { olivo: 'VERDE OLIVO', jean: 'JEAN', negro: 'NEGRO', caqui: 'CAQUI', buzo: 'BUZO AZUL', rojo: 'ROJO' },
    sandalia: { cuero: 'DE CUERO', negra: 'NEGRAS', azul: 'AZULES', roja: 'ROJAS', verde: 'VERDES' },
    guitarra: { madera: 'MADERA', oscura: 'NOGAL', roja: 'ROJA', negra: 'NEGRA', celeste: 'CELESTE', amarilla: 'AMARILLA' },
    titina: { gris: 'GRIS', blanca: 'BLANCA', cafe: 'CAFÉ', negra: 'NEGRA' }
  };
  var DIRS = ['down', 'right', 'up', 'left'];

  function AS() { return ACH.aspecto || null; }
  function el(tag, cls, parent, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (parent) parent.appendChild(e); return e; }
  function label(zona, id) { return (VAL[zona] && VAL[zona][id]) || String(id).toUpperCase(); }
  function sfx(n) { try { if (ACH.audio && ACH.audio.emit) ACH.audio.emit(n); } catch (e) { /* nada */ } }

  /* ---------------- Vista previa: Alexander caminando y dando la vuelta, y su retrato ---------------- */
  var PV = { cv: null, ret: null, raf: 0, t0: 0, dirT: 0 };
  function frameFor(t) {
    var G = ACH.gfx; if (!G || typeof G.alex !== 'function') return null;
    var dir = DIRS[Math.floor(t / 1.7) % 4], n = G.alexFrames ? G.alexFrames('bird', 'walk', dir) : 4;
    return G.alex('bird', 'walk', dir, Math.floor(t * 7) % (n || 4));
  }
  function drawPreview(ts) {
    var cv = PV.cv;
    if (!cv || !cv.isConnected) { PV.raf = 0; PV.cv = null; PV.ret = null; return; }
    PV.raf = requestAnimationFrame(drawPreview);
    var t = Math.max(0, ((ts || 0) - PV.t0) / 1000);   // el primer cuadro de rAF puede llegar con una marca anterior a t0
    var g = cv.getContext('2d'), W = cv.width, H = cv.height, K = 2;
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, W, H);
    // piso: vereda con su sardinel y una sombra
    g.fillStyle = '#4a4650'; g.fillRect(0, H - 22, W, 22);
    g.fillStyle = '#5a5662'; for (var x = 0; x < W; x += 16) g.fillRect(x, H - 22, 15, 1);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(W / 2, H - 13, 15, 4, 0, 0, Math.PI * 2); g.fill();
    var c = frameFor(t); if (!c) return;
    var hd = null;
    try { if (ACH.hd && ACH.hd.on() && ACH.hd.src) hd = ACH.hd.src(c, 0); } catch (e) { hd = null; }
    var ax = c.ax === undefined ? c.width >> 1 : c.ax, ay = c.ay === undefined ? c.height - 1 : c.ay;
    var px = Math.round(W / 2 - ax * K), py = Math.round(H - 13 - ay * K);
    if (hd && hd.img) g.drawImage(hd.img, hd.sx, hd.sy, hd.w || c.width * K, hd.h || c.height * K, px, py, c.width * K, c.height * K);
    else g.drawImage(c, px, py, c.width * K, c.height * K);
    if (PV.ret && ACH.retratos && ACH.retratos.draw) {
      var rg = PV.ret.getContext('2d'); rg.clearRect(0, 0, PV.ret.width, PV.ret.height);
      ACH.retratos.draw(rg, 'alexander', 'feliz', (t % 3 < 0.9) ? Math.floor(t * 8) % 3 : 0, (t % 4.2) > 4.05 ? 'cerrados' : 'abiertos', t);
    }
  }
  function startPreview(cv, ret) {
    PV.cv = cv; PV.ret = ret; PV.t0 = (window.performance && performance.now) ? performance.now() : Date.now();
    if (!PV.raf) PV.raf = requestAnimationFrame(drawPreview);
  }

  /* ---------------- Filas de opciones ---------------- */
  var VW = { rows: [] };   // filas de opción de la vista actual: { zona, b, val, sw }
  function paintRow(r) {
    var A = AS(); if (!A) return;
    var id = A.get()[r.zona];
    r.val.textContent = label(r.zona, id);
    var s = A.swatch(r.zona, id);
    if (Array.isArray(s)) r.sw.style.background = 'linear-gradient(90deg, ' + s[0] + ' 0 50%, ' + s[1] + ' 50% 100%)';
    else r.sw.style.background = s || 'transparent';
  }
  function paintAll() { VW.rows.forEach(paintRow); }
  function step(zona, d, quiet) {
    var A = AS(); if (!A) return;
    var L = A.OPC[zona], id = A.get()[zona], i = 0;
    for (var k = 0; k < L.length; k++) if (L[k][0] === id) { i = k; break; }
    var o = {}; o[zona] = L[(i + d + L.length) % L.length][0];
    A.set(o);
    if (!quiet) sfx('ui.move');
  }

  /* render(host, ctx): ctx = { btn(label, sub, fn, cls, parent) → button (registra la fila en partida.js), rowOf(button) → fila,
                               nuevo: bool, done(), back() } */
  function render(host, ctx) {
    var A = AS();
    VW.rows = [];
    var wrap = el('div', 'pj', host);
    el('p', 'ttl-kick pj-kick', wrap, ctx.nuevo ? 'ARMA A TU ALEXANDER' : 'TU ALEXANDER');
    var body = el('div', 'pj-body', wrap);
    var prev = el('div', 'pj-prev', body);
    var ret = el('canvas', 'pj-ret', prev); ret.width = 96; ret.height = 96;
    var cv = el('canvas', 'pj-cv', prev); cv.width = 72; cv.height = 72;
    var opts = el('div', 'pj-opts', body);
    if (A) A.ORDEN.forEach(function (z) {
      var b = ctx.btn(NOM[z], null, function () { step(z, 1, true); }, 'pj-row', opts);
      var v = el('span', 'pj-v', b);
      var lt = el('i', 'pj-ar', v, '◀'), sw = el('i', 'pj-sw', v), val = el('b', 'pj-val', v), rt = el('i', 'pj-ar', v, '▶');
      lt.setAttribute('aria-hidden', 'true'); rt.setAttribute('aria-hidden', 'true');
      [[lt, -1], [rt, 1]].forEach(function (p) {
        p[0].addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); ctx.focus(b); step(z, p[1]); });
        p[0].addEventListener('mousedown', function (e) { e.stopPropagation(); });
      });
      var row = ctx.rowOf(b); if (row) row.opt = z;
      var r = { zona: z, b: b, val: val, sw: sw }; VW.rows.push(r); paintRow(r);
    });
    var bot = el('div', 'ttl-row pj-bot', wrap);
    ctx.btn('AL AZAR', null, function () { if (A) A.set(A.random()); }, 'alt', bot);
    ctx.btn('DE SIEMPRE', null, function () { if (A) A.set(A.DEF); }, 'alt', bot);
    ctx.btn(ctx.nuevo ? '¡A LA CALLE!' : 'LISTO', null, function () { ctx.done(); }, 'ttl-main pj-go', bot);
    ctx.btn('◀ VOLVER', null, function () { ctx.back(); }, 'alt ttl-back', bot);
    el('p', 'pj-hint', wrap, '← → cambiar · ↑ ↓ escoger · ENTER aceptar');
    if (A && !VW.sub) { VW.sub = true; A.on(paintAll); }   // cualquier cambio (AL AZAR, DE SIEMPRE, consola) repinta las filas
    startPreview(cv, ret);
  }
  // ←/→ sobre una fila de opción: true si la usó
  function key(code, row) {
    if (!row || !row.opt) return false;
    if (code === 'ArrowLeft' || code === 'KeyA') { step(row.opt, -1); return true; }
    if (code === 'ArrowRight' || code === 'KeyD') { step(row.opt, 1); return true; }
    return false;
  }

  ACH.personaje = { render: render, key: key, step: step, NOM: NOM, VAL: VAL };
})();
