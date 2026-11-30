/* ACHORADO — js/engine/aspecto.js → ACH.aspecto: cómo se ve Alexander (y Titina). Contrato: PERSONAJE.md.
 *
 * El arte de Alexander se hornea UNA vez con su paleta de siempre (js/sprites.js, P) y de ahí salen cientos de lienzos: poses,
 * guitarra rajada (g1..g3), objetos en la mano (cajón, inflables, barra…), Titina en el hombro, el arte HD (hd.js + hd-callao.js)
 * y los retratos de diálogo. En vez de redibujar todo eso, este archivo RECOLOREA por zonas de color los lienzos ya horneados:
 *   - cada zona (piel, pelo, franjas del polo, short, sandalias, guitarra, plumas de Titina) tiene un color base y sus tonos;
 *   - el color nuevo reemplaza al base y cada tono se corre igual (misma diferencia de luz, escalada) → la rampa se mantiene;
 *   - cada lienzo guarda su copia original (__aspecto0), así se puede cambiar de aspecto las veces que sea sin ensuciar nada;
 *   - el arte HD lee la copia original (hd.js read()) para que sus pintores encuentren las zonas, y al final hdPaint() corre
 *     los tonos HD con la misma regla (la zona de cada píxel HD = la del píxel 1× debajo, la silueta HD es la 1× al doble).
 * Qué lienzos: los que hd.js marca como 'alex.*' / 'titina.*' (onTag) y, al cargar la página, los árboles ACH.sprites.alex y
 * ACH.sprites.titina (páginas sin HD). Los retratos de Alexander y Titina llegan por retrato() desde retratos.js.
 * Un lienzo armado DESPUÉS a partir de uno ya recoloreado se normaliza primero (color nuevo → original) antes de guardar su copia.
 *
 * Guardado: localStorage['achorado.personaje.v1'] = {v:1, piel, pelo, polo, short, sandalia, guitarra, titina} (ids de OPC).
 * API: OPC, ORDEN, DEF, get(), set(look, {save}), random(), isDefault(look?), colors(look?) → {zona: '#rrggbb'},
 *      swatch(zona, id) → '#rrggbb' | ['#a', '#b'], on(fn), track(c), trackTree(root), retrato(c, quien),
 *      pristine(c), hdPaint(tk), onTag(c, key), stats().  Debug: ACH.debug.aspecto.
 * Sin almacenamiento, el aspecto vive en memoria (dura lo que dure la pestaña). ?look=0 lo apaga (QA: todo como siempre). */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  if (ACH.aspecto) return;

  var KEY = 'achorado.personaje.v1';
  var OFF = /[?&]look=0\b/.test(location.search || '');

  /* ---------------- Opciones (ids y colores; los nombres que se ven están en personaje.js) ---------------- */
  var OPC = {
    piel: [['canela', '#a8714c'], ['miel', '#bf8a5e'], ['arena', '#cda07a'], ['cafe', '#8a5a3c'], ['cobre', '#74482e'], ['chocolate', '#5a3826']],
    pelo: [['negro', '#34261f'], ['castano', '#5a3a24'], ['cobrizo', '#7c3c20'], ['rubio', '#c29a4a'], ['canoso', '#9a968e'], ['azul', '#2a3c7c']],
    polo: [['rayas', ['#1f2f66', '#e6e6e0']], ['blanquirroja', ['#b3222c', '#e6e6e0']], ['rojinegra', ['#a21e26', '#24222a']], ['celeste', ['#3a7eb4', '#e6e6e0']],
      ['verdeamarilla', ['#2a6a3e', '#d6c85a']], ['morada', ['#5c2a70', '#e2d6e8']], ['negro', ['#26242c', '#3a3842']], ['blanco', ['#cfcfc8', '#e6e6e0']]],
    short: [['olivo', '#5d6150'], ['jean', '#3a4a6c'], ['negro', '#2e2c32'], ['caqui', '#9a8a62'], ['buzo', '#24346a'], ['rojo', '#7a2a28']],
    sandalia: [['cuero', '#5e3f27'], ['negra', '#28262c'], ['azul', '#2a3c6e'], ['roja', '#8c2a26'], ['verde', '#2e6a3a']],
    guitarra: [['madera', '#a86e38'], ['oscura', '#5e3a20'], ['roja', '#a02a24'], ['negra', '#2e2a2e'], ['celeste', '#5a9ac2'], ['amarilla', '#c9a032']],
    titina: [['gris', '#8e939b'], ['blanca', '#d6d4ce'], ['cafe', '#8c6c52'], ['negra', '#4e4c54']]
  };
  var ORDEN = ['piel', 'pelo', 'polo', 'short', 'sandalia', 'guitarra', 'titina'];
  var DEF = { piel: 'canela', pelo: 'negro', polo: 'rayas', short: 'olivo', sandalia: 'cuero', guitarra: 'madera', titina: 'gris' };

  /* ---------------- Zonas de color: base + tonos, en el arte de los sprites (P de js/sprites.js) y en los retratos (C de retratos.js) ---------------- */
  var ZON_SPR = {
    piel: { base: '#a8714c', m: ['#a8714c', '#80523a', '#c48f63', '#dcae80', '#b5675a'] },
    pelo: { base: '#34261f', m: ['#34261f'] },
    poloA: { base: '#1f2f66', m: ['#1f2f66'] },
    poloB: { base: '#e6e6e0', m: ['#e6e6e0'] },
    short: { base: '#5d6150', m: ['#5d6150', '#464a3c'] },
    sandalia: { base: '#5e3f27', m: ['#5e3f27'] },
    guitarra: { base: '#a86e38', m: ['#a86e38', '#6b4223'] },
    titina: { base: '#8e939b', m: ['#8e939b', '#5d6168', '#b6bac0'] }
  };
  var ZON_RET = {
    piel: { base: '#a8714c', m: ['#80523a', '#a8714c', '#c48f63', '#dcae80', '#ecc49a', '#d4937a', '#6e4430'] },
    pelo: { base: '#2e221c', m: ['#2e221c', '#4a382d', '#5e4a3c', '#1a120e'] },
    poloA: { base: '#1f3566', m: ['#3d62ad', '#2b4a8c', '#1f3566', '#172748'] },
    poloB: { base: '#e6e6e0', m: ['#e8e8ec', '#b9bdcc', '#8e93a8', '#6e7388'] },
    guitarra: { base: '#a86e38', m: ['#6b4223', '#8f5d33'] },
    titina: { base: '#8e939b', m: ['#4a4e55', '#5d6168', '#787d86', '#8e939b', '#a7abb2', '#c3c6cb', '#33363c'] }
  };

  /* ---------------- Color (uint32 ABGR, como Uint32Array sobre ImageData en máquinas little-endian; igual que hd.js) ---------------- */
  function col(h) { var r = parseInt(h.substr(1, 2), 16), g = parseInt(h.substr(3, 2), 16), b = parseInt(h.substr(5, 2), 16); return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; }
  function R(c) { return c & 255; } function Gc(c) { return (c >>> 8) & 255; } function B(c) { return (c >>> 16) & 255; } function A(c) { return c >>> 24; }
  function pack(r, g, b, a) {
    r = r < 0 ? 0 : r > 255 ? 255 : Math.round(r); g = g < 0 ? 0 : g > 255 ? 255 : Math.round(g); b = b < 0 ? 0 : b > 255 ? 255 : Math.round(b);
    return (((a === undefined ? 255 : a) << 24) | (b << 16) | (g << 8) | r) >>> 0;
  }
  function lum(c) { return (R(c) * 299 + Gc(c) * 587 + B(c) * 114) / 1000; }
  function dist2(a, b) { var dr = R(a) - R(b), dg = Gc(a) - Gc(b), db = B(a) - B(b); return dr * dr + dg * dg + db * db; }
  // escala del corrimiento de luz: un color nuevo claro estira los tonos, uno oscuro los junta
  function scaleOf(from, to) { var s = (lum(to) + 30) / (lum(from) + 30); return s < 0.45 ? 0.45 : s > 2.2 ? 2.2 : s; }
  // un tono (c) de una zona que pasa de «from» a «to»: misma diferencia de luz (escalada), con el matiz del color nuevo
  function shift(c, from, to, s) { var d = (lum(c) - lum(from)) * s; return pack(R(to) + d, Gc(to) + d, B(to) + d, A(c)); }

  /* ---------------- Aspecto actual ---------------- */
  function opt(zona, id) { var L = OPC[zona]; for (var i = 0; i < L.length; i++) if (L[i][0] === id) return L[i]; return null; }
  function clean(o) {
    var r = {};
    ORDEN.forEach(function (z) { r[z] = (o && opt(z, o[z])) ? o[z] : DEF[z]; });
    return r;
  }
  function lsGet() { try { return window.localStorage.getItem(KEY); } catch (e) { return null; } }
  function lsSet(v) { try { window.localStorage.setItem(KEY, v); return true; } catch (e) { return false; } }
  var cur = (function () { var o = null; try { o = JSON.parse(lsGet() || 'null'); } catch (e) { o = null; } return clean(o); })();
  function isDefault(o) { o = o || cur; for (var i = 0; i < ORDEN.length; i++) if (o[ORDEN[i]] !== DEF[ORDEN[i]]) return false; return true; }

  // colores destino por zona (las dos franjas del polo por separado)
  function colors(o) {
    o = clean(o || cur);
    var c = {};
    c.piel = opt('piel', o.piel)[1];
    var pl = opt('polo', o.polo)[1]; c.poloA = pl[0]; c.poloB = pl[1];
    c.short = opt('short', o.short)[1]; c.sandalia = opt('sandalia', o.sandalia)[1];
    c.guitarra = opt('guitarra', o.guitarra)[1]; c.titina = opt('titina', o.titina)[1];
    c.pelo = opt('pelo', o.pelo)[1];
    return c;
  }
  function swatch(zona, id) { var o = opt(zona, id); return o ? o[1] : null; }

  /* ---------------- Mapas: color original → color nuevo (exacto, 1×) y zona de cada color original (para el HD) ---------------- */
  var MAP = null;   // { ident, spr: {fwd: Map, inv: Map, zone: Map(orig → {to, s})}, ret: {...} }
  function buildSet(Z, tg) {
    var fwd = new Map(), zone = new Map(), inv = new Map(), all = new Map();
    Object.keys(ZON_SPR).forEach(function (k) { ZON_SPR[k].m.forEach(function (h) { all.set(col(h), 1); }); });
    Object.keys(Z).forEach(function (k) {
      if (!tg[k]) return;
      var z = Z[k], from = col(z.base), to = col(tg[k]);
      if (from === to) return;
      var s = scaleOf(from, to);
      z.m.forEach(function (h) {
        var m = col(h), n = (m === from) ? to : shift(m, from, to, s);
        fwd.set(m, n); zone.set(m, { to: n, s: s });
      });
    });
    // inverso (para normalizar lienzos armados con colores ya cambiados): solo si el color nuevo no es a la vez un color original
    fwd.forEach(function (n, m) { if (n !== m && !all.has(n) && !inv.has(n)) inv.set(n, m); });
    return { fwd: fwd, inv: inv, zone: zone };
  }
  function rebuild() {
    if (OFF || isDefault(cur)) { MAP = { ident: true }; return; }
    var tg = colors(cur);
    MAP = { ident: false, spr: buildSet(ZON_SPR, tg), ret: buildSet(ZON_RET, tg) };
  }
  rebuild();

  /* ---------------- Lienzos ---------------- */
  var LIST = [];   // { c, k: 'spr' | 'ret' }
  var nPx = 0, msLast = 0;
  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
  function isCv(c) { return !!c && typeof c === 'object' && typeof c.getContext === 'function' && c.width > 0 && c.height > 0; }
  function ctxOf(c) { try { return c.getContext('2d'); } catch (e) { return null; } }
  function pristine(c) { return (c && c.__aspecto0) || null; }
  function setProp(c, k, v) { try { Object.defineProperty(c, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { c[k] = v; } }
  // guarda la copia original (normalizando si el lienzo ya traía colores nuevos) y devuelve el ImageData de trabajo
  function snapshot(c, set) {
    var g = ctxOf(c); if (!g) return null;
    var id; try { id = g.getImageData(0, 0, c.width, c.height); } catch (e) { return null; }
    if (!c.__aspecto0) {
      var px = new Uint32Array(id.data.buffer.slice(0));
      if (set && set.inv && set.inv.size) for (var i = 0; i < px.length; i++) { var o = set.inv.get(px[i]); if (o !== undefined) px[i] = o; }
      setProp(c, '__aspecto0', px);
    }
    return { g: g, id: id };
  }
  function paintCanvas(c, k) {
    var set = MAP.ident ? null : MAP[k];
    if (!set && !c.__aspecto0) return;            // nunca tocado y sin cambios: nada que hacer
    var w = snapshot(c, set); if (!w) return;
    var src = c.__aspecto0, dst = new Uint32Array(w.id.data.buffer), n = src.length;
    if (src.length !== dst.length) return;        // el lienzo cambió de tamaño: se deja
    if (!set) dst.set(src);
    else { var f = set.fwd; for (var i = 0; i < n; i++) { var p = src[i], q = f.get(p); dst[i] = q === undefined ? p : q; } }
    w.g.putImageData(w.id, 0, 0);
    nPx += n;
    if (c.__lzSnap) { try { c.__lzSnap = w.g.getImageData(0, 0, c.width, c.height); } catch (e) { /* nada */ } }   // lienzo.js: su copia de respaldo, al día
  }
  function track(c, k) {
    if (!isCv(c)) return c;
    k = k === 'ret' ? 'ret' : 'spr';
    if (c.__aspK) return c;
    setProp(c, '__aspK', k);
    LIST.push({ c: c, k: k });
    if (!MAP.ident) { try { paintCanvas(c, k); } catch (e) { /* nunca romper el horneado */ } }
    return c;
  }
  // recorre objetos y arrays (sin disparar propiedades perezosas: hd.js las marca cuando se hornean)
  function trackTree(root, depth, seen) {
    depth = depth || 0; seen = seen || new Set();
    if (!root || typeof root !== 'object' || depth > 9 || seen.has(root)) return;
    seen.add(root);
    if (isCv(root)) { track(root); return; }
    var keys; try { keys = Object.keys(root); } catch (e) { return; }
    for (var i = 0; i < keys.length; i++) {
      var d; try { d = Object.getOwnPropertyDescriptor(root, keys[i]); } catch (e) { d = null; }
      if (d && !d.get && d.value && typeof d.value === 'object') trackTree(d.value, depth + 1, seen);
    }
  }
  function onTag(c, key) { if (key && /^(alex|titina)(\.|$)/.test(key)) track(c, 'spr'); }
  function retrato(c, quien) { return track(c, 'ret'); }

  /* ---------------- Arte HD (hd.js render(), antes del retro): tonos HD por zona ---------------- */
  var FAR = 95 * 95;   // un píxel HD muy distinto del color de su zona es detalle propio (blanco del ojo, boca, luz de borde): se deja
  function hdPaint(tk) {
    if (MAP.ident || !tk || !tk.key || !/^(alex|titina)(\.|$)/.test(tk.key)) return;
    var Z = MAP.spr.zone; if (!Z.size) return;
    var w = tk.w, h = tk.h, W = tk.W, d = tk.d, f = tk.f, m = tk.m, x, y, i;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      i = y * w + x; if (!m[i]) continue;
      var from = f[i], z = Z.get(from); if (!z) continue;
      for (var q = 0; q < 4; q++) {
        var j = (2 * y + (q >> 1)) * W + 2 * x + (q & 1), c = d[j];
        if (A(c) < 128) continue;
        if (c === from) { d[j] = z.to; continue; }
        if (dist2(c, from) > FAR) continue;
        d[j] = shift(c, from, z.to, z.s);
      }
    }
    for (i = 0; i < f.length; i++) { var zz = m[i] && Z.get(f[i]); if (zz) f[i] = zz.to; }   // el contorno grueso del retro sale del relleno: también cambia
  }

  /* ---------------- Cambiar de aspecto ---------------- */
  var subs = [];
  function on(fn) { if (typeof fn === 'function') subs.push(fn); }
  function applyAll() {
    var t0 = now(); nPx = 0;
    for (var i = 0; i < LIST.length; i++) { try { paintCanvas(LIST[i].c, LIST[i].k); } catch (e) { /* nada */ } }
    try { if (ACH.hd && typeof ACH.hd.clear === 'function') ACH.hd.clear(); } catch (e) { /* nada */ }
    msLast = Math.round((now() - t0) * 10) / 10;
    for (var k = 0; k < subs.length; k++) { try { subs[k](get()); } catch (e) { /* nada */ } }
  }
  function get() { var o = {}; for (var k in cur) o[k] = cur[k]; return o; }
  function same(a, b) { for (var i = 0; i < ORDEN.length; i++) if (a[ORDEN[i]] !== b[ORDEN[i]]) return false; return true; }
  function set(o, opts) {
    var n = clean(Object.assign(get(), o || {}));
    var changed = !same(n, cur);
    cur = n;
    if (!opts || opts.save !== false) lsSet(JSON.stringify(Object.assign({ v: 1 }, cur)));
    if (changed) { rebuild(); applyAll(); }
    return get();
  }
  function random() {
    var o = {};
    ORDEN.forEach(function (z) { var L = OPC[z]; o[z] = L[Math.floor(Math.random() * L.length)][0]; });
    return o;
  }

  // Páginas sin HD (o árboles que hd.js no marca): se recorren al cargar. Los niveles agregan poses después: otra pasada.
  function sweep() { var S = ACH.sprites; if (!S) return; trackTree(S.alex); trackTree(S.titina); }
  window.addEventListener('load', function () { sweep(); setTimeout(sweep, 1600); });

  function stats() { return { look: get(), ident: !!MAP.ident, canvases: LIST.length, px: nPx, msLast: msLast, off: OFF }; }

  ACH.aspecto = { KEY: KEY, OPC: OPC, ORDEN: ORDEN, DEF: DEF, get: get, set: set, random: random, isDefault: isDefault, colors: colors, swatch: swatch,
    on: on, track: track, trackTree: trackTree, retrato: retrato, pristine: pristine, hdPaint: hdPaint, onTag: onTag, sweep: sweep, stats: stats };
  ACH.debug = ACH.debug || {};
  ACH.debug.aspecto = { get: get, set: set, random: function () { return set(random()); }, reset: function () { return set(DEF); }, stats: stats };
})();
