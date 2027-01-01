/* ACHORADO — js/cine/despedida.js → ACH.despedida
   Cinemáticas cortas de despedida con el jefe vencido, al final de cada distrito (pedido del dueño, 2026-11-29):
     'wantan'  · Costa Verde (último nivel de Miraflores): el Maestro Wantán, sentado entre sus woks, le dice a Alexander que por tierra
                 no se baja: hay que tirarse en el parapente del borde.  → lo dispara js/costaverde/chef.js al morir el chef.
     'tinajon' / 'general' · Pueblo Libre (PUEBLOLIBRE.md §8), más abajo.
     'guardia' · San Felipe (último nivel de Jesús María): el Dr. Guardia, sentado en una camilla, le da a Alexander su tarjeta y le
                 señala el Morro Solar, donde parpadea la luz verde de la cura. → lo dispara js/jesusmaria/jefe.js (subnivel 2).
   (Barranco ya tiene la suya, más larga: js/barranco/final.js, «La última jarana».)
   Los demás jefes (El Chofer, La Presidenta, Doña Chancaca, Doña Caserita) tienen sus fichas en js/cine/despedida-jefes.js
   (con register / portrait / kit, más abajo).

     ACH.despedida.play(id, {onEnd, lines, skippable, t, freeze})   montaje (~13,6 s, 3 planos) → diálogo con retrato sobre el plano
                                                                     general → salida (4 s) → fundido → onEnd()
     ACH.despedida.stop() · isOn() · FICHAS · debug{render(t), state(), resetSeen(id)}

   Planos: (1) general: el jefe cae y se sienta; Alexander (con Titina) entra caminando · (2) contraplano: los dos retratos frente a frente ·
   (3) la vista hacia lo que sigue (el Morro Solar de noche / la costa al atardecer), con Alexander de espaldas · diálogo sobre el plano
   general · (4) salida: Alexander se va hacia lo que sigue.
   Mismo enfoque que js/barranco/final.js: lienzo de 960×540 encima de #stage, arte en una grilla de 480×270 que sube ×2 sin suavizado;
   el fondo se hornea UNA vez (búfer de píxeles, colores duros y tramado 4×4); los personajes son los sprites del juego a escala entera.
   Los jefes no tenían retrato: aquí se agregan 'drguardia' y 'wantan' a ACH.retratos.V013.PJ (el generador de retratos de v0.13).
   Primera vez sin saltar; ya vista, ENTER salta el montaje (el diálogo sigue). ESC / P: pausa. Guarda 'achorado.cine.<id>.v1'.
   Música: un tema corto propio con Web Audio (sin melodías existentes). */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};

  var W = 960, H = 540, GW = 480, GH = 270, BAR = 14;
  var T = { s2: 5.0, s3: 9.2, end: 13.6, out: 4.2, flash: .22 };

  /* ---------------------------------------------------------------- utilidades */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ramp(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
  function eio(u) { return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
  function eout(u) { return 1 - (1 - u) * (1 - u); }
  function warn(m, e) { try { console.warn('[despedida] ' + m, e || ''); } catch (x) { /* nada */ } }
  function RNG(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  var BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(function (v) { return (v + .5) / 16; });
  function bay(x, y) { return BAY[(y & 3) * 4 + (x & 3)]; }
  function mk(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
  function ctx2(c) { var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return g; }
  function hx(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function rgb(c) { function q(v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); } return '#' + q(c[0]) + q(c[1]) + q(c[2]); }
  function shade(h, f) { var c = hx(h); return rgb([c[0] * f, c[1] * f, c[2] * f]); }
  function mix(a, b, f) { var p = hx(a), q = hx(b); return rgb([lerp(p[0], q[0], f), lerp(p[1], q[1], f), lerp(p[2], q[2], f)]); }

  /* ---------------------------------------------------------------- búfer de píxeles (solo para hornear) */
  var U32 = {};
  function u32(h) { var v = U32[h]; if (v === undefined) { var c = hx(h); v = U32[h] = (0xff000000 | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0; } return v; }
  function Buf(w, h) { this.w = w; this.h = h; this.c = mk(w, h); this.g = ctx2(this.c); this.img = this.g.createImageData(w, h); this.d = new Uint32Array(this.img.data.buffer); }
  Buf.prototype.set = function (x, y, col) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = typeof col === 'number' ? col : u32(col); };
  Buf.prototype.rect = function (x, y, w, h, col) { var c = u32(col), x0 = Math.max(0, Math.round(x)), y0 = Math.max(0, Math.round(y)), x1 = Math.min(this.w, Math.round(x + w)), y1 = Math.min(this.h, Math.round(y + h)); for (var j = y0; j < y1; j++) for (var i = x0; i < x1; i++) this.d[j * this.w + i] = c; };
  Buf.prototype.ell = function (cx, cy, rx, ry, col, test) {
    var c = u32(col);
    for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (var x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      var u = (x + .5 - cx) / rx, v = (y + .5 - cy) / ry;
      if (u * u + v * v <= 1 && (!test || test(x, y))) this.set(x, y, c);
    }
  };
  Buf.prototype.poly = function (pts, col) {
    var c = u32(col), n = pts.length, minY = 1e9, maxY = -1e9, i;
    for (i = 0; i < n; i++) { minY = Math.min(minY, pts[i][1]); maxY = Math.max(maxY, pts[i][1]); }
    for (var y = Math.max(0, Math.floor(minY)); y <= Math.min(this.h - 1, Math.ceil(maxY)); y++) {
      var sy = y + .5, xs = [];
      for (i = 0; i < n; i++) { var a = pts[i], b = pts[(i + 1) % n]; if ((a[1] <= sy) !== (b[1] <= sy)) xs.push(a[0] + (sy - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
      xs.sort(function (p, q) { return p - q; });
      for (i = 0; i + 1 < xs.length; i += 2) for (var x = Math.max(0, Math.round(xs[i])); x < Math.min(this.w, Math.round(xs[i + 1])); x++) this.d[y * this.w + x] = c;
    }
  };
  Buf.prototype.line = function (x0, y0, x1, y1, col) { var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (var i = 0; i <= n; i++) this.set(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), col); };
  // degradado vertical con tramado 4×4 entre paradas vecinas
  Buf.prototype.grad = function (x, y, w, h, stops) {
    var cs = stops.map(u32), n = cs.length - 1;
    for (var j = 0; j < h; j++) {
      var f = (h <= 1 ? 0 : j / (h - 1)) * n, k = Math.min(n - 1, Math.floor(f)), fr = f - k;
      for (var i = 0; i < w; i++) { var xx = x + i, yy = y + j; this.set(xx, yy, n === 0 ? cs[0] : (fr > bay(xx, yy) ? cs[k + 1] : cs[k])); }
    }
  };
  // mezcla tramada sobre lo que ya hay (niebla, halos): a = opacidad 0..1 por píxel
  Buf.prototype.haze = function (x, y, w, h, col, alpha) {
    var c = u32(col);
    for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) { var xx = x + i, yy = y + j, a = alpha(xx, yy); if (a > bay(xx, yy)) this.set(xx, yy, c); }
  };
  Buf.prototype.done = function () { this.g.putImageData(this.img, 0, 0); return this.c; };

  /* ---------------------------------------------------------------- sprites del juego */
  function pick(o, i) { if (!o) return null; if (Array.isArray(o)) return o[(i || 0) % o.length] || o[0]; return o; }
  function okSpr(s) { return !!(s && s.width > 2 && s.height > 2); }
  function anch(s) { if (s && s.ax === undefined) { s.ax = Math.floor(s.width / 2); s.ay = s.height - 1; } return s; }
  function alex(anim, dir, f) {
    try { if (ACH.gfx && ACH.gfx.alex) return anch(ACH.gfx.alex('bird', anim, dir, f || 0)); } catch (e) { /* nada */ }
    return null;
  }
  var SIL = {};
  function silhouette(s, col) {   // la misma forma en un solo color (contraluz)
    if (!s) return null;
    var k = col + '|' + (s.__silId || (s.__silId = Math.random().toString(36).slice(2)));
    if (SIL[k]) return SIL[k];
    var c = mk(s.width, s.height), g = ctx2(c); g.drawImage(s, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
    c.ax = s.ax; c.ay = s.ay; SIL[k] = c; return c;
  }
  // dibuja un sprite con sus pies en (x, y) a escala entera; flip mira a la izquierda; crop = filas de arriba que se dibujan
  function spr(g, s, x, y, sc, flip, crop) {
    if (!s) return;
    var ax = s.ax == null ? s.width / 2 : s.ax, ay = s.ay == null ? s.height - 1 : s.ay, hh = crop ? Math.min(s.height, crop) : s.height;
    if (!flip) { g.drawImage(s, 0, 0, s.width, hh, Math.round(x - ax * sc), Math.round(y - ay * sc), s.width * sc, hh * sc); return; }
    g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(-1, 1);
    g.drawImage(s, 0, 0, s.width, hh, Math.round(-ax * sc), Math.round(-ay * sc), s.width * sc, hh * sc); g.restore();
  }
  function rc(g, col, x, y, w, h) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }

  /* ---------------------------------------------------------------- retratos de los jefes (generador de retratos-v013.js) */
  var PJ_NEW = {
    drguardia: { skin: '#8a9a7c', hair: '#6e6e74', hair2: '#a2a2a8', style: 'cap', cap: '#5a9ab8', shirt: '#e4e8ea', glasses: 1, stache: '#4e4e54', zombie: 1, name: 'EL DR. GUARDIA' },
    wantan: { skin: '#c8a080', hair: '#241c1a', hair2: '#3e3430', style: 'cap', cap: '#f4f2ea', shirt: '#f2f0e8', apron: '#e8e0cc', stache: '#241c1a', zombie: 1, name: 'EL MAESTRO WANTÁN' },
    tinajon: { skin: '#86a07a', hair: '#2a2420', hair2: '#4a3e36', style: 'sombrero', hat: '#e8d8a8', hatBand: '#2a2a30', shirt: '#c8402c', shirt2: '#e8c22a', stache: '#2a2420', blush: 1, zombie: 1, name: 'EL COMPADRE TINAJÓN' },   // PUEBLOLIBRE.md §8
    general: { skin: '#86a07a', hair: '#3a3a3e', hair2: '#5a5a5e', style: 'cap', cap: '#4e5e3c', capMark: '#e8c22a', shirt: '#4e5e3c', shirt2: '#e8c22a', stache: '#3a3a3e', zombie: 1, name: 'EL GENERAL REDUCTO' }
  };
  function installPortraits() {
    var R = ACH.retratos, V = R && R.V013;
    if (!V || !V.PJ) return false;
    for (var k in PJ_NEW) if (!V.PJ[k]) V.PJ[k] = PJ_NEW[k];
    R.NOMBRES = R.NOMBRES || {}; for (k in PJ_NEW) if (!R.NOMBRES[k]) R.NOMBRES[k] = PJ_NEW[k].name;
    R.CON = R.CON || {}; for (k in PJ_NEW) R.CON[k] = true;
    if (!R._dspToque && typeof R.draw === 'function') {   // al Maestro Wantán, su gorro alto de cocinero encima de la gorra
      var prev = R.draw;
      R.draw = function (ctx, quien) {
        var out = prev.apply(this, arguments);
        if (quien === 'wantan') { try { toque(ctx); } catch (e) { /* nada */ } }
        return out;
      };
      R._dspToque = true;
    }
    return true;
  }
  var TOQ = null;
  function toque(ctx) {   // gorro de cocinero 48×48 → 96×96 (mismo píxel doble que los retratos)
    if (!TOQ) {
      var B = new Buf(48, 48), W0 = '#f4f2ea', W1 = '#d8d4c8', OL = '#8a867c';
      B.ell(17, 7, 7, 6, OL); B.ell(24, 5, 8, 6, OL); B.ell(31, 7, 7, 6, OL); B.rect(12, 8, 24, 8, OL);
      B.ell(17, 7, 6, 5, W0); B.ell(24, 5, 7, 5, W0); B.ell(31, 7, 6, 5, W0); B.rect(13, 8, 22, 7, W0);
      B.ell(31, 8, 5, 4, W1, function (x, y) { return x > 30; }); B.rect(32, 9, 2, 6, W1);
      B.rect(12, 14, 24, 1, W1); B.line(19, 4, 22, 2, '#ffffff'); B.line(15, 9, 15, 13, W1); B.line(24, 9, 24, 13, W1);
      var c = B.done(); TOQ = mk(96, 96); var g = ctx2(TOQ); g.drawImage(c, 0, 0, 96, 96);
    }
    ctx.drawImage(TOQ, 0, 0);
  }
  var PCV = null, PG = null;
  function portrait(quien, cara, boca, ojos, t) {   // el retrato de 96×96 tal como lo pinta el diálogo
    if (!PCV) { PCV = mk(96, 96); PG = ctx2(PCV); }
    PG.clearRect(0, 0, 96, 96);
    var R = ACH.retratos;
    try { if (R && typeof R.draw === 'function') R.draw(PG, quien, cara, boca, ojos, t); } catch (e) { /* nada */ }
    return PCV;
  }

  /* ================================================================ FICHAS ================================================================ */
  var FICHAS = {};

  /* ---------- EL DR. GUARDIA · San Felipe, de noche ---------- */
  FICHAS.guardia = {
    key: 'achorado.cine.sanfelipe.v1', dlgId: 'sanfelipe.despedida', quien: 'drguardia', nombre: 'EL DR. GUARDIA',
    label: ['SAN FELIPE, DE NOCHE', 'Patio de emergencia de la clínica'],
    vistaLabel: ['EL MORRO SOLAR', 'Allá arriba parpadea una luz verde'],
    caras: { boss: 'triste', alex: 'triste' },
    panel: ['#12233a', '#1d4a5e', '#5ad2e8'],
    bossX: 334, bossY: 230, alexX: 214, alexY: 236, sitDrop: 22, frontOver: true, cropY: 224,
    boss: function (pose, t) {
      var A = ACH.jm && ACH.jm.art, S = null;
      try { S = A && A.jefe ? A.jefe('guardia') : null; } catch (e) { S = null; }
      if (!S) return null;
      if (pose === 'cae') return anch(S.hurt);
      if (pose === 'señala') return anch(S.wind || pick(S.idle, 0));
      return anch(pick(S.idle, Math.floor(t * 1.2) % 2));
    },
    lines: [
      { quien: 'guardia', cara: 'triste', texto: 'Gracias, joven… Estuve de guardia tanto tiempo que olvidé por qué.' },
      { quien: 'guardia', cara: 'habla', texto: 'Los voluntarios van al Morro Solar: allá arriba hay un laboratorio. Pero antes pasaron por Pueblo Libre.' },
      { quien: 'guardia', cara: 'habla', texto: 'Necesitaban alcohol puro para conservar las muestras… y en la vieja bodega de los Queirolo todavía destilaban.' },
      { quien: 'guardia', cara: 'habla', texto: 'Toma mi tarjeta. Diles que te mandó el jefe de guardia… y que cumplí con mi turno.' },
      { quien: 'alexander', cara: 'triste', texto: 'Cumplió, doctor. Descanse.' },
      { quien: 'alexander', cara: 'serio', texto: 'Pueblo Libre, entonces. El Morro puede esperar un ratito.' }],   // PUEBLOLIBRE.md §1
    music: { bpm: 66, root: 57, prog: [[0, 3, 7], [-4, 0, 3], [-7, -4, 0], [-5, -1, 2]], mel: [7, 3, 5, 2, 3, 0, 2, -2], tone: 'piano', amb: 'monitor' },
    exitDir: 1
  };

  /* ---------- EL MAESTRO WANTÁN · Costa Verde, al atardecer ---------- */
  FICHAS.wantan = {
    key: 'achorado.cine.costaverde.v1', dlgId: 'costaverde.despedida', quien: 'wantan', nombre: 'EL MAESTRO WANTÁN',
    label: ['COSTA VERDE, AL ATARDECER', 'Chifa Gran Dragón, al filo del acantilado'],
    vistaLabel: ['AL SUR, BARRANCO', 'Por tierra no se baja. Por el aire, sí.'],
    caras: { boss: 'triste', alex: 'sorpresa' },
    panel: ['#3a1620', '#8a3424', '#ffb040'],
    bossX: 318, bossY: 232, alexX: 196, alexY: 238, sitDrop: 0,
    boss: function (pose, t) {
      var pj = ACH.sprites && ACH.sprites.cv && ACH.sprites.cv.pj, ch = null;
      try { ch = pj && pj.chef; } catch (e) { ch = null; }
      if (!ch) return null;
      if (pose === 'cae') return anch(pick(ch.cae, 0) || ch.hurt);
      if (pose === 'señala') return anch(pick(ch.llama, 0) || pick(ch.sentado, 0));
      return anch(pick(ch.sentado, Math.floor(t * 1.3) % 2) || pick(ch.idle, 0));
    },
    lines: [
      { quien: 'wantan', cara: 'triste', texto: 'Ay, compadre… Cuarenta años en el wok y nunca se me quemó un arroz. Hasta hoy.' },
      { quien: 'alexander', cara: 'serio', texto: 'Maestro, dicen que por aquí pasaron unos de bata blanca, con neveras. ¿Usted los vio?' },
      { quien: 'wantan', cara: 'habla', texto: 'Seis chaufas pa\' llevar y una bolsa de hielo pa\' sus neveras. Se fueron pa\'l sur, por la playa, rumbo a Barranco.' },
      { quien: 'wantan', cara: 'serio', texto: 'Las bajadas están llenas de muertos, compadre. Por tierra no llegas… pero por el aire, sí.' },
      { quien: 'wantan', cara: 'feliz', texto: 'Ahí en el borde está el parapente de alquiler. Agárrate fuerte… y llévate un chaufita pa\'l camino.' },
      { quien: 'alexander', cara: 'risa', texto: '¿Volar? ¿Yo? …Ya, maestro. ¡Gracias por el chaufa!' },
      { quien: 'titina', cara: 'feliz', texto: '¡Grrú!' }],
    music: { bpm: 78, root: 62, prog: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], mel: [4, 7, 9, 7, 4, 2, 0, 2], tone: 'guitar', amb: 'sea' },
    exitDir: 1
  };

  /* ================================================================ ARTE HORNEADO ================================================================ */
  function bakeGuardia() {
    var r = RNG(31), B = new Buf(GW, GH), i, j, x, y;
    // cielo de noche limeño: panza de burro con el resplandor naranja de la ciudad abajo
    B.grad(0, 0, GW, 160, ['#0b0d18', '#11152a', '#1a1d34', '#2b2a40', '#463a48', '#5e4a4c']);
    B.haze(0, 0, GW, 120, '#1e2238', function (xx, yy) { return .25 + .2 * Math.sin(xx * .021 + yy * .09) * Math.sin(xx * .007); });
    // bloques del fondo (residencial a lo lejos)
    for (x = -10; x < 190; x += 26 + Math.floor(r() * 18)) {
      var bh = 40 + Math.floor(r() * 70), bw = 22 + Math.floor(r() * 20);
      B.rect(x, 160 - bh, bw, bh + 40, '#191b29');
      for (j = 160 - bh + 4; j < 190; j += 6) for (i = x + 3; i < x + bw - 3; i += 5) if (r() < .28) B.rect(i, j, 2, 2, r() < .5 ? '#c8a860' : '#8a9ab0');
    }
    // la clínica
    var cx0 = 176, cx1 = 474, cy0 = 34, cy1 = 196;
    B.rect(cx0 - 4, cy0 - 4, cx1 - cx0 + 8, 5, '#545e6a');
    B.grad(cx0, cy0, cx1 - cx0, cy1 - cy0, ['#7e8a96', '#88949f', '#76828e']);
    B.rect(cx1 - 34, cy0, 34, cy1 - cy0, '#66717c');
    for (var fl = 0; fl < 6; fl++) {
      y = cy0 + 6 + fl * 18;
      B.rect(cx0 + 4, y, cx1 - cx0 - 8, 10, '#252c38');
      for (i = cx0 + 6; i < cx1 - 8; i += 12) {
        var lit = r();
        if (lit < .5) B.rect(i, y + 1, 10, 8, lit < .25 ? '#e6dca2' : '#b8dce6');
        else if (lit < .6) B.rect(i, y + 1, 10, 8, '#3a4656');
        B.rect(i + 10, y, 2, 10, '#5a6672');
      }
      B.rect(cx0, y + 12, cx1 - cx0, 2, '#9aa6b0');
      B.rect(cx0, y + 14, cx1 - cx0, 1, '#5e6874');
    }
    // letrero luminoso con la cruz (sin letras)
    B.rect(302, 126, 58, 20, '#13202a'); B.rect(303, 127, 56, 18, '#182a36');
    B.rect(328, 129, 6, 14, '#3adc80'); B.rect(324, 133, 14, 6, '#3adc80');
    // alero de la entrada, columnas y puertas de vidrio iluminadas
    B.rect(226, 148, 214, 8, '#2e5a7a'); B.rect(226, 156, 214, 2, '#173448'); B.rect(226, 148, 214, 1, '#5a8eaa');
    B.rect(236, 158, 5, 38, '#cfd6da'); B.rect(424, 158, 5, 38, '#aab4ba');
    B.grad(262, 160, 140, 36, ['#dff4f6', '#a8d8e2', '#7cbccc']);
    for (i = 262; i <= 402; i += 35) B.rect(i, 160, 2, 36, '#3e5e6e');
    B.rect(262, 160, 142, 2, '#3e5e6e');
    // ambulancia estacionada a la derecha (genérica, sin letreros)
    B.rect(404, 168, 66, 26, '#e8ecee'); B.rect(404, 168, 66, 2, '#c8d0d4'); B.rect(404, 182, 66, 4, '#c8283a');
    B.rect(452, 172, 14, 8, '#6a8aa0'); B.ell(418, 196, 6, 6, '#16181e'); B.ell(456, 196, 6, 6, '#16181e'); B.ell(418, 196, 2.5, 2.5, '#8a8e96'); B.ell(456, 196, 2.5, 2.5, '#8a8e96');
    B.rect(426, 165, 10, 3, '#7a2030'); B.rect(436, 165, 10, 3, '#203a7a');
    // piso del patio: cemento mojado con juntas en perspectiva
    B.grad(0, 196, GW, GH - 196, ['#2a2e36', '#353a44', '#40454f', '#474c56']);
    for (y = 200; y < GH; y += Math.round(4 + (y - 196) * .22)) B.rect(0, y, GW, 1, '#262a31');
    for (i = -12; i <= 12; i++) B.line(240 + i * 22, 196, 240 + i * 70, GH, '#2b2f37');
    // líneas amarillas de la bahía de ambulancias
    B.poly([[372, 200], [376, 200], [420, 270], [414, 270]], '#9a8226');
    B.poly([[96, 200], [100, 200], [44, 270], [38, 270]], '#9a8226');
    // reflejos de las puertas y del letrero en el piso mojado
    B.haze(262, 198, 140, 40, '#6a96a4', function (xx, yy) { return .35 - (yy - 198) / 40 + .1 * Math.sin(xx * .7 + yy); });
    B.haze(322, 198, 18, 30, '#2e8a5a', function (xx, yy) { return .5 - (yy - 198) / 50; });
    // poste de luz y ficus a la izquierda
    B.ell(52, 96, 52, 40, '#121c18'); B.ell(30, 120, 40, 34, '#16231c'); B.ell(84, 112, 30, 26, '#1a2a20');
    B.haze(0, 60, 120, 90, '#22362a', function (xx, yy) { return .3 + .3 * Math.sin(xx * .5) * Math.sin(yy * .6); });
    B.rect(40, 130, 6, 70, '#1c1a18');
    B.rect(150, 62, 3, 138, '#22262e'); B.rect(142, 58, 18, 4, '#2c3038'); B.rect(146, 62, 10, 2, '#ffe6a0');
    B.haze(110, 64, 90, 136, '#4a4436', function (xx, yy) { var d = Math.abs(xx - 151) / (6 + (yy - 64) * .32); return yy > 64 && d < 1 ? .32 * (1 - d) : 0; });
    B.ell(151, 214, 40, 9, '#4c4a46', function (xx, yy) { return bay(xx, yy) < .5; });
    // silla de ruedas volteada
    B.ell(108, 228, 9, 9, '#1a1c22'); B.ell(108, 228, 7, 7, '#3a3e46'); B.ell(108, 228, 6, 6, '#2a2d34'); B.rect(98, 214, 22, 3, '#6a7480'); B.rect(116, 206, 3, 14, '#6a7480'); B.rect(94, 218, 14, 7, '#28323e');
    // jeringas y papeles regados
    [[190, 250], [262, 258], [402, 238], [150, 246]].forEach(function (p) { B.rect(p[0], p[1], 7, 2, '#d8e4ea'); B.rect(p[0] + 7, p[1], 3, 2, '#5ad2e8'); B.set(p[0] - 1, p[1], '#a0a8ae'); });
    [[230, 244], [380, 256], [60, 250]].forEach(function (p) { B.rect(p[0], p[1], 6, 4, '#c8ccc4'); B.rect(p[0] + 1, p[1] + 1, 4, 1, '#8a9096'); });
    return B.done();
  }
  function bakeGuardiaFront() {   // la camilla (va delante del doctor: se sienta en ella)
    var B = new Buf(GW, GH);
    B.rect(286, 214, 104, 8, '#dfe6ea'); B.rect(286, 214, 104, 2, '#f4f8fa'); B.rect(286, 220, 104, 2, '#b4bec4');
    B.rect(300, 214, 60, 8, '#4a8ab0'); B.rect(300, 214, 60, 2, '#6aaad0'); B.rect(300, 220, 60, 2, '#336a8a');
    B.rect(282, 222, 112, 4, '#8a949c'); B.rect(282, 222, 112, 1, '#b0bac0');
    B.rect(290, 226, 3, 18, '#6e7880'); B.rect(380, 226, 3, 18, '#6e7880'); B.line(292, 230, 381, 242, '#5e6870'); B.line(292, 242, 381, 230, '#5e6870');
    B.ell(291, 246, 3, 3, '#16181e'); B.ell(381, 246, 3, 3, '#16181e');
    B.rect(278, 208, 3, 18, '#8a949c'); B.rect(395, 208, 3, 18, '#8a949c');
    B.ell(338, 248, 56, 4, '#1c1e24', function (x, y) { return bay(x, y) < .55; });
    return B.done();
  }
  function bakeGuardiaVista() {   // 640×270: la ciudad de noche hacia el sur; a la derecha el Morro Solar con su cruz
    var r = RNG(77), VW = 640, B = new Buf(VW, GH), i, x, y;
    B.grad(0, 0, VW, 170, ['#090b16', '#0f1226', '#181a32', '#26243a', '#3e3242', '#57434a']);
    B.haze(0, 0, VW, 110, '#1b1f36', function (xx, yy) { return .3 + .25 * Math.sin(xx * .013 + yy * .11); });
    // el mar a la izquierda
    B.grad(0, 150, 300, 40, ['#141a2c', '#1a2238', '#202a40']);
    for (i = 0; i < 70; i++) { x = Math.floor(r() * 300); y = 152 + Math.floor(r() * 34); B.rect(x, y, 2 + Math.floor(r() * 5), 1, '#2e3c58'); }
    // el Morro Solar
    var morro = [[300, 190], [360, 150], [420, 128], [470, 112], [520, 104], [560, 110], [600, 128], [640, 140], [640, 190]];
    B.poly(morro, '#121420');
    B.haze(300, 100, 340, 90, '#1a1c2c', function (xx, yy) { return .4 * Math.sin(xx * .05) * Math.sin(yy * .2) + .2; });
    // la cruz encendida en la cumbre, con su halo
    var kx = 520, ky = 74;
    B.haze(kx - 40, ky - 26, 80, 64, '#3a3a52', function (xx, yy) { var d = Math.hypot(xx - kx, (yy - ky - 8) * 1.2); return d < 38 ? .7 * (1 - d / 38) : 0; });
    B.haze(kx - 22, ky - 14, 44, 40, '#6a6478', function (xx, yy) { var d = Math.hypot(xx - kx, (yy - ky - 8) * 1.2); return d < 20 ? .7 * (1 - d / 20) : 0; });
    B.rect(kx - 2, ky, 4, 30, '#f4f0e0'); B.rect(kx - 9, ky + 7, 18, 4, '#f4f0e0'); B.rect(kx + 1, ky, 1, 30, '#c8c2b0'); B.rect(kx - 3, ky + 29, 6, 2, '#8a8678');
    // la ciudad: luces en franjas hasta abajo
    B.grad(0, 186, VW, GH - 186, ['#14141c', '#1a1a24', '#22202a']);
    for (i = 0; i < 900; i++) {
      x = Math.floor(r() * VW); y = 188 + Math.floor(Math.pow(r(), .8) * 82);
      var c = r(); B.set(x, y, c < .55 ? '#e8c070' : c < .8 ? '#f0e6c0' : c < .92 ? '#7aa0d0' : '#e07a50'); if (r() < .3) B.set(x + 1, y, '#a88850');
    }
    for (i = 0; i < 8; i++) { y = 194 + i * 9; B.haze(0, y, VW, 1, '#5a4a3a', function () { return .35; }); }   // avenidas
    // primer plano: la baranda de la azotea de emergencia
    B.rect(0, 244, VW, 4, '#2c3038'); B.rect(0, 244, VW, 1, '#4a505a');
    for (x = 4; x < VW; x += 16) B.rect(x, 248, 3, 22, '#22262e');
    B.rect(0, 262, VW, 8, '#1a1c22');
    return B.done();
  }

  function bakeWantan() {
    var r = RNG(53), B = new Buf(GW, GH), i, j, x, y;
    // cielo de atardecer en la Costa Verde: panza de burro que se abre en naranja sobre el mar
    B.grad(0, 0, GW, 150, ['#3c3a52', '#5a4a62', '#8a5a64', '#c06a5c', '#e88a5e', '#f4b070', '#f8cc8a']);
    B.haze(0, 0, GW, 80, '#4a4660', function (xx, yy) { return .5 - yy / 120 + .2 * Math.sin(xx * .02 + yy * .2); });
    B.ell(412, 128, 16, 16, '#fbe2a0', function (xx, yy) { return yy < 136; }); B.ell(412, 128, 11, 11, '#fff2c8', function (xx, yy) { return yy < 136; });
    B.haze(300, 112, 180, 26, '#f8d898', function (xx, yy) { var d = Math.hypot((xx - 412) * .4, yy - 128); return d < 18 ? .6 * (1 - d / 18) : 0; });
    // el mar
    B.grad(0, 136, GW, 44, ['#a07a74', '#6a6a80', '#4a5a74', '#3e4e68']);
    for (i = 0; i < 160; i++) { x = Math.floor(r() * GW); y = 138 + Math.floor(r() * 40); var nearSun = Math.abs(x - 412) < 30 + (y - 136) * 1.2; B.rect(x, y, 2 + Math.floor(r() * 6), 1, nearSun ? '#f8d898' : '#7a8aa0'); }
    // la costa al fondo, a la izquierda (acantilado lejano)
    B.poly([[0, 120], [60, 116], [130, 126], [170, 138], [0, 140]], '#5a4a58');
    B.haze(0, 112, 180, 30, '#7a6070', function () { return .4; });
    // el chifa: fachada roja con aleros verdes de puntas levantadas
    B.rect(0, 70, 170, 110, '#7a2a24'); B.rect(0, 70, 170, 4, '#5a1c18');
    B.poly([[-6, 64], [176, 64], [192, 52], [184, 72], [-6, 72]], '#2a6a52'); B.rect(-6, 64, 182, 2, '#3e8a6a'); B.rect(-6, 71, 182, 3, '#1a4a38');
    for (x = 0; x < 176; x += 6) B.rect(x, 66, 2, 5, '#24604a');
    [12, 74, 136].forEach(function (px) { B.rect(px, 74, 10, 106, '#b0302a'); B.rect(px, 74, 3, 106, '#d04a3a'); B.rect(px + 8, 74, 2, 106, '#7a1c18'); B.rect(px - 2, 172, 14, 8, '#5a1a16'); });
    B.rect(24, 86, 48, 60, '#3a1612'); B.rect(86, 86, 48, 60, '#3a1612');   // vanos
    for (y = 88; y < 146; y += 8) { B.rect(26, y, 44, 1, '#5a2a1e'); B.rect(88, y, 44, 1, '#5a2a1e'); }
    B.rect(26, 120, 44, 26, '#e0a050'); B.rect(88, 120, 44, 26, '#e0a050');   // luz cálida de adentro
    B.haze(26, 88, 108, 32, '#8a4a2a', function () { return .4; });
    // baranda del mirador, abierta en el borde de la derecha
    B.rect(170, 160, 222, 4, '#c8b89a'); B.rect(170, 160, 222, 1, '#e8dcc0');
    for (x = 172; x < 392; x += 12) B.rect(x, 164, 3, 18, '#a89878');
    B.rect(170, 176, 222, 3, '#a89878');
    B.rect(392, 156, 4, 26, '#8a7a60'); B.rect(452, 150, 4, 32, '#8a7a60');   // los postes de la parte abierta
    B.poly([[396, 162], [420, 176], [424, 180], [398, 166]], '#c8b89a');   // la baranda abierta, colgando
    // el piso de la terraza: losetas rojizas en perspectiva
    B.grad(0, 180, GW, GH - 180, ['#6a3028', '#7a3a2e', '#8a4434', '#94503c']);
    for (y = 184; y < GH; y += Math.round(4 + (y - 180) * .2)) B.rect(0, y, GW, 1, '#5a2820');
    for (i = -14; i <= 14; i++) B.line(240 + i * 20, 180, 240 + i * 62, GH, '#622c24');
    for (j = 0; j < 40; j++) { x = Math.floor(r() * GW); y = 184 + Math.floor(r() * 84); B.rect(x, y, 3, 2, '#a05a44'); }
    // el borde del acantilado a la derecha (sin baranda) con el vacío
    B.poly([[456, 180], [480, 180], [480, 270], [470, 270]], '#3e4e68');
    // vapores: canastas de bambú rotas, palitos, el wok volteado
    function canasta(cx, cy) { B.ell(cx, cy, 12, 5, '#c8a868'); B.ell(cx, cy - 2, 12, 5, '#e0c080'); B.ell(cx, cy - 2, 9, 3, '#a88848'); B.rect(cx - 12, cy - 2, 24, 1, '#8a6a38'); }
    canasta(96, 232); canasta(118, 246); canasta(410, 250);
    [[150, 222], [180, 252], [250, 262], [370, 226], [430, 236], [70, 256]].forEach(function (p, k) { B.line(p[0], p[1], p[0] + 9, p[1] + (k % 2 ? 3 : -3), '#d8b070'); });
    B.ell(140, 262, 20, 7, '#1c1c22'); B.ell(140, 260, 18, 5, '#3a3a44'); B.rect(158, 258, 14, 3, '#6a4020');
    // farolitos colgando del alero (redondos, rojos)
    return B.done();
  }
  function bakeWantanFront() {   // el parapente de alquiler tendido junto al borde
    var B = new Buf(GW, GH), x, k;
    for (k = 0; k < 7; k++) {
      var col = k % 2 ? '#ffd740' : '#ff5aa8', x0 = 380 + k * 12;
      B.poly([[x0, 204 - Math.sin(k / 6 * Math.PI) * 12], [x0 + 12, 204 - Math.sin((k + 1) / 6 * Math.PI) * 12], [x0 + 12, 214], [x0, 214]], col);
    }
    B.rect(380, 214, 84, 2, '#b03a7a');
    for (x = 384; x < 462; x += 10) B.line(x, 216, 430, 236, '#e8e4dc');
    B.rect(424, 234, 12, 5, '#2a2a30'); B.rect(426, 235, 8, 3, '#ff5aa8');
    return B.done();
  }
  function bakeWantanVista() {   // 640×270: desde el filo, la costa que se curva al sur hasta Barranco y, lejos, el Morro
    var r = RNG(91), VW = 640, B = new Buf(VW, GH), i, x, y;
    B.grad(0, 0, VW, 150, ['#3a3852', '#5c4a64', '#905c66', '#c86e5e', '#ec905e', '#f6b672', '#f8d08c']);
    B.haze(0, 0, VW, 90, '#4a4660', function (xx, yy) { return .45 - yy / 150 + .2 * Math.sin(xx * .015 + yy * .25); });
    B.ell(180, 136, 22, 22, '#fbe2a0', function (xx, yy) { return yy < 146; }); B.ell(180, 136, 15, 15, '#fff2c8', function (xx, yy) { return yy < 146; });
    B.grad(0, 144, VW, 126, ['#b08070', '#7a7088', '#5a6680', '#465872', '#3a4a64']);
    for (i = 0; i < 380; i++) { x = Math.floor(r() * VW); y = 146 + Math.floor(Math.pow(r(), 1.3) * 120); var ns = Math.abs(x - 180) < 24 + (y - 144) * .9; B.rect(x, y, 2 + Math.floor(r() * 7), 1, ns ? '#f8d898' : (r() < .5 ? '#8a98ae' : '#5a6c88')); }
    // el Morro, lejos al sur, con la cruz
    B.poly([[470, 146], [520, 124], [560, 116], [600, 120], [640, 132], [640, 148]], '#6a5468');
    B.rect(558, 104, 2, 12, '#d8c8c0'); B.rect(554, 107, 10, 2, '#d8c8c0');
    // la costa: acantilados que bajan en diagonal hacia la derecha; Barranco con sus casitas en la curva
    B.poly([[640, 140], [640, 270], [380, 270], [430, 200], [500, 168], [560, 152]], '#7a6050');
    B.haze(380, 140, 260, 130, '#9a7a62', function (xx, yy) { return .3 + .25 * Math.sin(xx * .09 + yy * .07); });
    B.poly([[640, 150], [640, 160], [520, 168], [470, 186], [440, 206], [420, 222], [450, 196], [500, 170], [560, 156]], '#5a4a3e');
    for (i = 0; i < 46; i++) {
      x = 470 + Math.floor(r() * 160); y = 150 + Math.floor(r() * 20) - Math.floor((x - 470) * .06);
      var cs = ['#e8c8a0', '#c8a0b8', '#a8c8b0', '#e8a090', '#f0e0b0'];
      B.rect(x, y, 4, 3, cs[Math.floor(r() * cs.length)]); B.rect(x, y - 1, 4, 1, '#7a3a2a');
      if (r() < .4) B.set(x + 1, y + 1, '#ffe08a');
    }
    B.haze(380, 140, 260, 20, '#f0c890', function (xx, yy) { return .25; });
    // espuma al pie del acantilado
    for (i = 0; i < 80; i++) { var t = r(); x = Math.round(lerp(420, 640, t)) - Math.floor(r() * 10); y = Math.round(lerp(224, 162, t)) + Math.floor(r() * 4); B.rect(x, y, 3, 1, '#e8eef0'); }
    // primer plano: el filo de la terraza
    B.poly([[0, 236], [360, 236], [400, 270], [0, 270]], '#5a2a22'); B.rect(0, 236, 362, 2, '#8a4434');
    return B.done();
  }

  function bakePanel(F) {   // fondo del contraplano: diagonal partida con líneas de velocidad
    var B = new Buf(GW, GH), p = F.panel, r = RNG(5);
    B.grad(0, 0, GW, GH, [p[0], shade(p[0], 1.25), p[0]]);
    B.poly([[250, 0], [GW, 0], [GW, GH], [210, GH]], p[1]);
    B.haze(0, 0, GW, GH, shade(p[1], 1.3), function (xx, yy) { var a = Math.atan2(yy - 135, xx - 240); return (Math.sin(a * 22) > .92 && Math.hypot(xx - 240, yy - 135) > 70) ? .7 : 0; });
    for (var i = 0; i < 40; i++) B.rect(Math.floor(r() * GW), Math.floor(r() * GH), 1, 1, p[2]);
    return B.done();
  }

  /* ================================================================ PUEBLO LIBRE (PUEBLOLIBRE.md §8) ================================================================
     'tinajon' · la Queirolo, al anochecer: el patio de la parra; el Compadre Tinajón se sienta en una barrica y se queda dormido. Vista: la Plaza
                 Bolívar de noche (la pileta, el busto, la Magdalena) y, al fondo, las luces del cuartel. → js/pueblolibre/jefe.js (subnivel 1)
     'general' · el Mercado de Pueblo Libre, al mediodía: el patio de carga; el General Reducto se sienta entre la cachina. Vista: el Morro Solar
                 de día con su cruz y la luz verde, y el último camión por la carretera. → js/pueblolibre/jefe.js (subnivel 2)
     Las dos fichas traen su propio arte (bakeAll), sus animaciones (live, vistaAnim) y adónde se va Alexander (exitTo). El perro compañero
     (Machu / Chaski) sigue a Alexander al salir. */
  function perrito(x, y, f, calato) {   // perro de 16×10 a escala 2 (el mismo dibujo que js/engine/perros.js, más simple)
    var c = calato ? '#7a6a6a' : '#8a5a34', c2 = calato ? '#5a4a4a' : '#6a4024', b = f % 2;
    rc(G, '#000', x - 12, y - 1, 24, 2);
    rc(G, '#131015', x - 11, y - 14, 22, 9); rc(G, c, x - 10, y - 13, 20, 7);
    rc(G, c2, x - 9 + (b ? 2 : 0), y - 6, 3, 6); rc(G, c2, x + 5 - (b ? 2 : 0), y - 6, 3, 6);
    rc(G, '#131015', x + 7, y - 20, 9, 9); rc(G, c, x + 8, y - 19, 7, 7); rc(G, c2, x + 9, y - 23, 3, 5); rc(G, '#131015', x + 12, y - 17, 2, 2);
    rc(G, c2, x - 14, y - 15 - (b ? 2 : 0), 4, 2);
    if (calato) { rc(G, '#f3efe2', x + 9, y - 22, 2, 2); }
  }
  function bakeTinajon() {
    var r = RNG(57), B = new Buf(GW, GH), i, x, y;
    B.grad(0, 0, GW, 70, ['#0c0e1c', '#141832', '#1e2040', '#2c2848']);
    for (i = 0; i < 40; i++) B.set(Math.floor(r() * GW), Math.floor(r() * 40), r() < .5 ? '#c8c8e0' : '#8a8aa8');
    B.ell(410, 22, 9, 9, '#f2ecd0'); B.ell(413, 20, 8, 8, '#2c2848', function (xx) { return xx > 410; });
    // los muros del patio: crema con zócalo marrón y el techo de teja de la bodega
    B.rect(0, 52, GW, 8, '#6a3020'); for (x = 0; x < GW; x += 6) B.rect(x, 52, 5, 3, '#a8583a');
    B.grad(0, 60, GW, 130, ['#c8b898', '#bca88a', '#a8967a']);
    B.rect(0, 160, GW, 30, '#4a2e1e'); for (x = 3; x < GW; x += 9) B.rect(x, 162, 4, 1, '#5a3a28');
    // la puerta de la bodega (luz cálida adentro) con barricas al fondo
    B.rect(196, 90, 88, 100, '#2a1a10'); B.rect(200, 94, 80, 96, '#f0c880'); B.rect(204, 120, 72, 70, '#c89858');
    for (i = 0; i < 4; i++) { B.ell(214 + i * 18, 170, 8, 9, '#6a4024'); B.rect(206 + i * 18, 166, 16, 2, '#3a3a40'); }
    B.rect(192, 86, 96, 6, '#5a3620'); B.rect(190, 90, 6, 100, '#5a3620'); B.rect(284, 90, 6, 100, '#5a3620');
    // ventana enrejada con botellas a la izquierda
    B.rect(56, 96, 60, 44, '#2a1a10'); B.rect(60, 100, 52, 36, '#e8c070');
    for (y = 104; y < 134; y += 9) for (x = 62; x < 110; x += 4) B.rect(x, y, 3, 7, ['#3e7a3a', '#8a2a2a', '#e8c22a', '#5a2a4a'][(x + y) % 4]);
    for (x = 62; x < 114; x += 6) B.rect(x, 100, 1, 36, '#1c1a22');
    // barricas apiladas a la izquierda y botijas a la derecha
    function barr(cx, cy) { B.ell(cx, cy, 16, 15, '#131015'); B.ell(cx, cy, 15, 14, '#8a5a34'); B.rect(cx - 15, cy - 6, 30, 2, '#3a3a40'); B.rect(cx - 15, cy + 5, 30, 2, '#3a3a40'); B.ell(cx, cy, 5, 5, '#6a4024'); }
    barr(30, 182); barr(64, 182); barr(47, 158);
    function botija(cx, cy) { B.ell(cx, cy, 9, 12, '#131015'); B.ell(cx, cy, 8, 11, '#b0623a'); B.rect(cx - 3, cy - 15, 6, 5, '#9a5230'); B.rect(cx - 5, cy - 4, 3, 5, '#c8805a'); }
    botija(420, 182); botija(442, 186); botija(462, 180);
    // el piso de ladrillo pastelero en perspectiva
    B.grad(0, 190, GW, GH - 190, ['#7a4a32', '#8a5238', '#9a5c40', '#a46446']);
    for (y = 194; y < GH; y += Math.round(4 + (y - 190) * .2)) B.rect(0, y, GW, 1, '#6a3a26');
    for (i = -14; i <= 14; i++) B.line(240 + i * 20, 190, 240 + i * 64, GH, '#70402a');
    // botijas rotas y charcos de pisco
    [[150, 226], [330, 240], [96, 250]].forEach(function (p) { B.ell(p[0], p[1], 18, 5, '#c8a860', function (xx, yy) { return bay(xx, yy) < .6; }); B.rect(p[0] - 6, p[1] - 3, 5, 3, '#9a5230'); B.rect(p[0] + 4, p[1] - 2, 4, 2, '#b0623a'); });
    // el parral encima: vigas, hojas y racimos (arriba del todo)
    for (x = 0; x < GW; x += 60) B.rect(x + 4, 0, 4, 64, '#4a2e1a');
    B.rect(0, 44, GW, 3, '#5a3620');
    for (i = 0; i < 420; i++) { x = Math.floor(r() * GW); y = Math.floor(Math.pow(r(), 1.6) * 62); B.rect(x, y, 4 + Math.floor(r() * 3), 3, r() < .7 ? '#2e5a2a' : '#4a7a3a'); }
    for (i = 0; i < 18; i++) { x = 10 + Math.floor(r() * (GW - 20)); y = 30 + Math.floor(r() * 26); for (var k = 0; k < 5; k++) B.ell(x + (k % 2) * 3, y + k * 2, 1.6, 1.6, '#c8c080'); }
    return B.done();
  }
  function bakeTinajonFront() {   // la barrica donde se sienta (va delante de él)
    var B = new Buf(GW, GH);
    B.ell(330, 226, 40, 24, '#131015'); B.ell(330, 226, 38, 22, '#8a5a34'); for (var x = 296; x < 366; x += 8) B.rect(x, 206, 2, 42, '#6a4024');
    B.rect(292, 214, 76, 4, '#3a3a40'); B.rect(292, 234, 76, 4, '#3a3a40'); B.ell(330, 226, 10, 10, '#6a4024'); B.rect(328, 222, 4, 8, '#3a2414');
    B.ell(330, 250, 46, 4, '#3a1a10', function (x, y) { return bay(x, y) < .55; });
    return B.done();
  }
  function bakeTinajonVista() {   // 640×270: la Plaza Bolívar de noche; la Magdalena; al fondo a la derecha, las luces del cuartel
    var r = RNG(71), VW = 640, B = new Buf(VW, GH), i, x, y;
    B.grad(0, 0, VW, 170, ['#0a0c1a', '#10142c', '#1a1c36', '#28263c', '#3a3044']);
    for (i = 0; i < 70; i++) B.set(Math.floor(r() * VW), Math.floor(r() * 90), r() < .5 ? '#c8c8e0' : '#6a6a88');
    // la iglesia (silueta con sus dos torres) a la izquierda, con la portada iluminada
    B.rect(40, 96, 200, 84, '#2a2632'); B.poly([[110, 96], [140, 70], [170, 96]], '#2a2632');
    [[52, 40], [196, 40]].forEach(function (q) { B.rect(q[0], 54, 32, 126, '#2e2a36'); B.ell(q[0] + 16, 54, 14, 10, '#34303c', function (xx, yy) { return yy < 54; }); B.rect(q[0] + 15, 32, 2, 14, '#d8d0c0'); B.rect(q[0] + 11, 36, 10, 2, '#d8d0c0'); B.rect(q[0] + 8, 64, 6, 10, '#c8a040'); B.rect(q[0] + 18, 64, 6, 10, '#c8a040'); });
    B.rect(124, 130, 32, 50, '#e8c880'); B.ell(140, 130, 16, 12, '#e8c880', function (xx, yy) { return yy < 130; });
    // las casonas y el museo a la derecha
    for (x = 260; x < VW; x += 70) { B.rect(x, 110 + (x % 3) * 6, 62, 80, '#26222e'); for (i = x + 8; i < x + 56; i += 16) B.rect(i, 124 + (x % 3) * 6, 8, 12, r() < .4 ? '#e8c070' : '#3a3444'); }
    // el cuartel, lejos: muro largo con reflectores
    B.rect(470, 150, 170, 20, '#1e2028'); for (x = 480; x < 640; x += 40) { B.rect(x, 136, 3, 16, '#2a2c34'); B.rect(x - 2, 134, 7, 3, '#f0f0c0'); }
    B.haze(470, 60, 170, 92, '#3a3c48', function (xx, yy) { var d = Math.abs((xx - 560) - (yy - 134) * .6); return d < 10 ? .5 * (1 - d / 10) : 0; });
    // la plaza: losas, la pileta de bronce al centro, palmeras y faroles
    B.grad(0, 180, VW, GH - 180, ['#3a3846', '#44424e', '#4c4a56']);
    for (y = 184; y < GH; y += Math.round(4 + (y - 180) * .25)) B.rect(0, y, VW, 1, '#34323e');
    B.ell(320, 232, 70, 18, '#8a8270'); B.ell(320, 230, 62, 14, '#2a4a6a'); B.rect(316, 186, 8, 44, '#6a5a2a'); B.ell(320, 200, 22, 6, '#7a6a32'); B.ell(320, 186, 12, 4, '#8a7a3a');
    for (i = 0; i < 30; i++) B.set(258 + Math.floor(r() * 124), 222 + Math.floor(r() * 16), '#8ab0d0');
    [[200, 210], [440, 210], [90, 236], [560, 236]].forEach(function (q) { B.rect(q[0] - 2, q[1] - 70, 4, 70, '#3a3428'); for (var k = 0; k < 6; k++) B.line(q[0], q[1] - 70, q[0] + Math.cos(k) * 30, q[1] - 60 + Math.sin(k * 2) * 6, '#1e3a24'); });
    [[150, 230], [490, 230]].forEach(function (q) { B.rect(q[0], q[1] - 50, 3, 50, '#2a3a32'); B.ell(q[0] + 1, q[1] - 54, 5, 5, '#f8f0c0'); B.haze(q[0] - 30, q[1] - 60, 64, 64, '#5a5440', function (xx, yy) { var d = Math.hypot(xx - q[0], yy - q[1] + 54); return d < 30 ? .5 * (1 - d / 30) : 0; }); });
    return B.done();
  }
  function bakeGeneral() {
    var r = RNG(83), B = new Buf(GW, GH), i, x, y;
    // cielo de mediodía limeño (panza de burro)
    B.grad(0, 0, GW, 80, ['#a8b0b8', '#b8c0c6', '#c8ccd0', '#d4d6d6']);
    B.haze(0, 0, GW, 70, '#9aa2aa', function (xx, yy) { return .3 + .2 * Math.sin(xx * .02 + yy * .1); });
    // el mercado: muro, techo de calamina y las puertas de carga con sus persianas
    B.rect(0, 50, GW, 12, '#8a9096'); for (x = 0; x < GW; x += 4) B.rect(x, 50, 2, 12, '#a8aeb4');
    for (i = 0; i < 30; i++) B.rect(Math.floor(r() * GW), 52 + Math.floor(r() * 8), 6 + Math.floor(r() * 10), 3, '#9a6a48');
    B.grad(0, 62, GW, 124, ['#d8cca8', '#ccc09c', '#bcb08e']); B.rect(0, 166, GW, 20, '#6a6a5a');
    [[40, 'Nº 12'], [170, 'Nº 13'], [300, 'Nº 14']].forEach(function (q) { B.rect(q[0], 82, 100, 84, '#5a5a62'); for (y = 84; y < 166; y += 3) B.rect(q[0] + 1, y, 98, 1, '#4a4a52'); B.rect(q[0] - 3, 78, 106, 4, '#3a3a40'); });
    B.rect(300, 120, 100, 46, '#2a2620');   // una persiana a medio subir: adentro, la cachina
    for (i = 0; i < 26; i++) B.rect(304 + Math.floor(r() * 90), 128 + Math.floor(r() * 34), 6, 4, ['#c8a040', '#8a8a92', '#2a62d0', '#c8402c', '#f3efe2'][i % 5]);
    B.rect(438, 72, 34, 20, '#2f7a3f'); B.rect(440, 74, 30, 16, '#3e7a5a');   // letrero verde del mercado (sin letras)
    // el camión del ejército a la derecha
    B.rect(400, 120, 80, 50, '#4a5a3a'); for (x = 404; x < 476; x += 8) B.rect(x, 122, 1, 46, '#3a4a2e'); B.ell(420, 172, 9, 9, '#16181e'); B.ell(460, 172, 9, 9, '#16181e');
    // el piso de cemento del patio, en perspectiva, con jabas y cachina regada
    B.grad(0, 186, GW, GH - 186, ['#8a8a84', '#94948e', '#9e9e98', '#a6a6a0']);
    for (y = 190; y < GH; y += Math.round(4 + (y - 186) * .22)) B.rect(0, y, GW, 1, '#7a7a74');
    for (i = -12; i <= 12; i++) B.line(240 + i * 22, 186, 240 + i * 70, GH, '#80807a');
    function jaba(cx, cy) { B.rect(cx - 12, cy - 10, 24, 12, '#131015'); B.rect(cx - 11, cy - 9, 22, 10, '#c8a060'); for (var k = cx - 9; k < cx + 10; k += 4) B.rect(k, cy - 9, 1, 10, '#8a6a3a'); }
    jaba(40, 214); jaba(64, 220); jaba(52, 204); jaba(440, 230); jaba(462, 218);
    [[140, 232, '#c8402c'], [170, 252, '#2a62d0'], [384, 248, '#8a8a92'], [100, 258, '#e8c22a'], [420, 262, '#5a3620']].forEach(function (p) { B.rect(p[0], p[1], 8, 5, '#131015'); B.rect(p[0] + 1, p[1] + 1, 6, 3, p[2]); });
    // sacos de arena a la izquierda
    for (i = 0; i < 5; i++) { B.ell(14 + i * 16, 186, 9, 6, '#131015'); B.ell(14 + i * 16, 186, 8, 5, '#a89a6a'); }
    return B.done();
  }
  function bakeGeneralFront() {   // el montón de cachina donde se sienta: llantas, una radio, cajas, una silla rota
    var B = new Buf(GW, GH), r = RNG(9);
    B.poly([[270, 252], [292, 214], [330, 204], [372, 212], [392, 252]], '#131015');
    B.poly([[274, 250], [294, 216], [330, 206], [370, 214], [388, 250]], '#6a5a4a');
    for (var i = 0; i < 40; i++) { var x = 282 + Math.floor(r() * 100), y = 214 + Math.floor(r() * 34); B.rect(x, y, 6 + Math.floor(r() * 6), 4, ['#c8a040', '#8a8a92', '#2a62d0', '#c8402c', '#f3efe2', '#3a3a40', '#2f7a3f'][i % 7]); }
    B.ell(296, 240, 12, 8, '#16181e'); B.ell(296, 240, 6, 4, '#3a3a40'); B.ell(368, 238, 12, 8, '#16181e'); B.ell(368, 238, 6, 4, '#3a3a40');
    B.ell(332, 254, 64, 4, '#4a4a44', function (x, y) { return bay(x, y) < .55; });
    return B.done();
  }
  function bakeGeneralVista() {   // 640×270: de día hacia el sur; el Morro Solar con su cruz, la luz verde y la carretera
    var r = RNG(101), VW = 640, B = new Buf(VW, GH), i, x, y;
    B.grad(0, 0, VW, 160, ['#a8b0ba', '#b4bcc4', '#c4c8cc', '#d0d2d0', '#dcd8cc']);
    B.haze(0, 0, VW, 110, '#9aa2ac', function (xx, yy) { return .3 + .2 * Math.sin(xx * .013 + yy * .11); });
    B.grad(0, 150, 300, 40, ['#7a8a98', '#6a7a8a', '#5a6a7a']);
    for (i = 0; i < 70; i++) B.rect(Math.floor(r() * 300), 152 + Math.floor(r() * 34), 2 + Math.floor(r() * 5), 1, '#a8b8c4');
    B.poly([[300, 190], [360, 150], [420, 128], [470, 112], [520, 104], [560, 110], [600, 128], [640, 140], [640, 190]], '#8a7a62');
    B.haze(300, 100, 340, 90, '#9a8a70', function (xx, yy) { return .4 * Math.sin(xx * .05) * Math.sin(yy * .2) + .2; });
    var kx = 520, ky = 74; B.rect(kx - 2, ky, 4, 30, '#f4f0e0'); B.rect(kx - 9, ky + 7, 18, 4, '#f4f0e0'); B.rect(kx + 1, ky, 1, 30, '#c8c2b0');
    B.grad(0, 186, VW, GH - 186, ['#b8ac94', '#aea288', '#a4987e']);
    for (i = 0; i < 700; i++) { x = Math.floor(r() * VW); y = 188 + Math.floor(Math.pow(r(), .8) * 80); B.rect(x, y, 3, 2, ['#c8b898', '#d8c8a8', '#a89878', '#e8d8b8', '#8a7a6a'][i % 5]); }
    // la carretera que sube al Morro
    B.poly([[0, 236], [640, 196], [640, 204], [0, 248]], '#5a5a5e'); for (x = 0; x < 640; x += 24) B.rect(x, 241 - x * .065, 10, 1, '#e8e0c0');
    return B.done();
  }
  function liveTinajon(t, calm) {
    var i;
    for (i = 0; i < 9; i++) {   // la guirnalda de focos del parral
      var bx = 24 + i * 52, by = 62 + Math.round(Math.sin(i * 1.3) * 3), on = calm ? 1 : (Math.sin(t * 7 + i * 3.1) > -.7 ? 1 : .3);
      rc(G, '#2a1a10', bx, by - 4, 1, 4); G.globalAlpha = on; rc(G, '#ffe08a', bx - 2, by, 5, 5); G.globalAlpha = .25 * on; rc(G, '#ffe08a', bx - 6, by - 4, 13, 13); G.globalAlpha = 1;
    }
    G.fillStyle = '#d8f080';   // luciérnagas en el parral
    for (i = 0; i < 6; i++) if (Math.sin(t * 2 + i * 2.1) > .3) G.fillRect(Math.round(60 + (i * 77 + t * 6) % 360), Math.round(40 + Math.sin(t + i) * 12), 1, 1);
  }
  function liveGeneral(t, calm) {
    var i;
    G.fillStyle = 'rgba(80,80,90,.5)';   // polvo que vuela
    for (i = 0; i < 18; i++) G.fillRect(Math.round((i * 53.7 + t * 30) % GW), Math.round(190 + (i * 23) % 70 + Math.sin(t * 2 + i) * 3), 2, 1);
    if (!calm) { var on = Math.floor(t * 3) % 2; rc(G, on ? '#ff3a3a' : '#7a2a2a', 470, 150, 4, 3); }   // la luz del camión
    // una gorra que cae… solo al final (el General se la saca)
  }
  FICHAS.tinajon = {
    key: 'achorado.cine.tinajon.v1', dlgId: 'pueblolibre.despedida', quien: 'tinajon', nombre: 'EL COMPADRE TINAJÓN',
    label: ['LA QUEIROLO, AL ANOCHECER', 'El patio de la parra'],
    vistaLabel: ['LA PLAZA BOLÍVAR', 'Al fondo, las luces del cuartel'],
    caras: { boss: 'triste', alex: 'triste' },
    panel: ['#3a1a14', '#8a4a24', '#ffd070'],
    bossX: 330, bossY: 214, alexX: 214, alexY: 238, sitDrop: 18, frontOver: true, cropY: 216,
    bakeAll: function () { return { bg: bakeTinajon(), front: bakeTinajonFront(), vista: bakeTinajonVista() }; },
    live: liveTinajon, exitTo: [300, 120], dog: 'machu', sleeps: true,
    vistaAnim: function (camX, tAbs) { G.globalAlpha = .55 + .25 * Math.sin(tAbs * 3); rc(G, '#f8f0c0', 552 - camX, 132, 4, 4); G.globalAlpha = 1; },
    boss: function (pose, t) {
      var A = ACH.jm && ACH.jm.art, S = null;
      try { S = A && A.jefe ? A.jefe('tinajon') : null; } catch (e) { S = null; }
      if (!S) return null;
      if (pose === 'cae') return anch(S.hurt);
      if (pose === 'señala') return anch(S.wind || pick(S.idle, 0));
      return anch(pick(S.idle, Math.floor(t * 1.2) % 2));
    },
    lines: [{ quien: 'tinajon', cara: 'triste', texto: 'Ay, compadrito…' }],
    music: { bpm: 72, root: 55, prog: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], mel: [7, 9, 7, 4, 5, 4, 2, 0], tone: 'guitar', amb: 'none' },
    exitDir: 1
  };
  FICHAS.general = {
    key: 'achorado.cine.general.v1', dlgId: 'loreto.despedida', quien: 'general', nombre: 'EL GENERAL REDUCTO',
    label: ['PUEBLO LIBRE, AL MEDIODÍA', 'El patio de carga del mercado'],
    vistaLabel: ['EL MORRO SOLAR', 'El último camión ya va en camino'],
    caras: { boss: 'triste', alex: 'serio' },
    panel: ['#1e2a1a', '#4e5e3c', '#e8c22a'],
    bossX: 332, bossY: 216, alexX: 210, alexY: 240, sitDrop: 18, frontOver: true, cropY: 218,
    bakeAll: function () { return { bg: bakeGeneral(), front: bakeGeneralFront(), vista: bakeGeneralVista() }; },
    live: liveGeneral, exitTo: [520, 252], dog: 'chaski', salute: true,
    vistaAnim: function (camX, tAbs) {
      var lx = 532 - camX, on = (Math.sin(tAbs * 4) > 0) ? 1 : .35;   // la luz verde del laboratorio y el camión que sube
      G.globalAlpha = .35 * on; rc(G, '#3adc80', lx - 4, 94, 9, 9); G.globalAlpha = on; rc(G, '#8affb8', lx - 1, 97, 3, 3); G.globalAlpha = 1;
      var k = (tAbs * .06) % 1, tx = lerp(40, 600, k) - camX, ty = 236 - lerp(40, 600, k) * .065;
      rc(G, '#131015', tx - 9, ty - 9, 18, 9); rc(G, '#4a5a3a', tx - 8, ty - 8, 16, 7); rc(G, '#16181e', tx - 6, ty, 3, 3); rc(G, '#16181e', tx + 4, ty, 3, 3);
    },
    boss: function (pose, t) {
      var A = ACH.jm && ACH.jm.art, S = null;
      try { S = A && A.jefe ? A.jefe('general') : null; } catch (e) { S = null; }
      if (!S) return null;
      if (pose === 'cae') return anch(S.hurt);
      if (pose === 'señala') return anch(S.wind || pick(S.idle, 0));
      return anch(pick(S.idle, Math.floor(t * 1.2) % 2));
    },
    lines: [{ quien: 'general', cara: 'triste', texto: 'Nadie vino a relevarme.' }],
    music: { bpm: 64, root: 52, prog: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -1, 2]], mel: [7, 7, 5, 3, 5, 2, 3, 0], tone: 'piano', amb: 'none' },
    exitDir: 1
  };

  var ART = null;
  function bake(id) {
    var t0 = performance.now(), F = FICHAS[id], A = { id: id };
    if (F.bakeAll) { var BA = F.bakeAll(); A.bg = BA.bg; A.front = BA.front; A.vista = BA.vista; }
    else if (id === 'guardia') { A.bg = bakeGuardia(); A.front = bakeGuardiaFront(); A.vista = bakeGuardiaVista(); }
    else { A.bg = bakeWantan(); A.front = bakeWantanFront(); A.vista = bakeWantanVista(); }
    A.panel = bakePanel(F);
    A.ms = Math.round(performance.now() - t0);
    return A;
  }

  function ensureArt() { if (ART) return true; try { ART = bake(L.id); } catch (e) { ART = null; if (!L.bad) { L.bad = 1; warn('no pude hornear el arte', e); } } return !!ART; }   // con la película en 3D el arte 2D solo se hornea si hace falta

  /* ================================================================ RENDER (solo depende de t) ================================================================ */
  var G = null;
  function dr(img, x, y) { if (img) G.drawImage(img, Math.round(x), Math.round(y)); }

  // animaciones vivas de cada plano general (garúa, luces, viento)
  function liveGuardia(t, calm) {
    var i;
    // la cruz del letrero parpadea (y se calma al final)
    var on = calm ? 1 : (Math.sin(t * 9) > -.6 || Math.sin(t * 2.3) > .3) ? 1 : .35;
    G.globalAlpha = on; rc(G, '#5afca0', 329, 130, 4, 12); rc(G, '#5afca0', 325, 134, 12, 4); G.globalAlpha = 1;
    // las luces de la ambulancia
    if (Math.floor(t * 2) % 2) rc(G, '#ff4a5a', 426, 165, 10, 3); else rc(G, '#4a7aff', 436, 165, 10, 3);
    // garúa
    G.fillStyle = 'rgba(200,214,230,.55)';
    for (i = 0; i < 70; i++) { var sx = (i * 73.7 + t * 18) % GW, sy = (i * 41.3 + t * 140) % GH; G.fillRect(Math.round(sx), Math.round(sy), 1, 2); }
  }
  function liveWantan(t) {
    var i;
    // farolitos que se mecen con el viento
    for (i = 0; i < 4; i++) {
      var lx = 24 + i * 42, ly = 82 + Math.round(Math.sin(t * 1.6 + i) * 1.5), sw = Math.round(Math.sin(t * 1.6 + i) * 2);
      rc(G, '#3a1a14', lx + 5, 74, 1, ly - 74); rc(G, '#d83a2a', lx + sw, ly, 11, 10); rc(G, '#f05a3a', lx + sw + 1, ly + 1, 4, 8); rc(G, '#f0c040', lx + sw, ly + 4, 11, 2); rc(G, '#8a2016', lx + sw + 8, ly + 1, 2, 8);
    }
    // el brillo del mar
    G.fillStyle = '#fff2c8';
    for (i = 0; i < 14; i++) { var on = Math.sin(t * 3 + i * 7.3) > .55; if (on) G.fillRect(380 + ((i * 37) % 70), 140 + ((i * 13) % 34), 3, 1); }
    // gaviotas a lo lejos
    for (i = 0; i < 3; i++) { var gx = (i * 170 + t * (12 + i * 3)) % (GW + 40) - 20, gy = 40 + i * 16 + Math.sin(t * 2 + i) * 3, f = Math.floor(t * 4 + i) % 2; rc(G, '#2a2430', gx, gy, 2, 1); rc(G, '#2a2430', gx - 2, gy - f, 2, 1); rc(G, '#2a2430', gx + 2, gy - f, 2, 1); }
  }
  function frontAnim(F, t) {   // el parapente aletea con el viento
    if (F !== FICHAS.wantan) { dr(ART.front, 0, 0); return; }
    var dy = Math.round(Math.sin(t * 2.4) * 1.5 + Math.sin(t * 5.1) * .6);
    G.drawImage(ART.front, 0, 0, GW, 230, 0, dy, GW, 230); G.drawImage(ART.front, 0, 230, GW, 40, 0, 230, GW, 40);
  }

  // plano general: tb = tiempo del plano; phase: 'in' (montaje), 'hold' (diálogo), 'out' (salida, u de 0 a 1)
  function drawWide(F, tb, phase, u, tAbs) {
    dr(ART.bg, 0, 0);
    if (F.live) F.live(tAbs, phase === 'out' && u > .4, G); else if (F === FICHAS.guardia) liveGuardia(tAbs, phase === 'out' && u > .4); else liveWantan(tAbs);
    // el jefe: cae, se sienta, respira
    var bx = F.bossX, by = F.bossY, pose = 'sit', shake = 0, drop = F.sitDrop;
    if (phase === 'in' && tb < 1.1) { pose = (Math.floor(tb / .12) % 2) ? 'cae' : 'sit'; shake = Math.round(Math.sin(tb * 40) * (1 - tb / 1.1) * 2); drop = 0; }
    else if (phase === 'in' && tb < 1.6) { drop = F.sitDrop * eout(ramp(tb, 1.1, 1.6)); }
    var bs = F.boss(pose, tAbs) || null;
    if (phase === 'out' && (F === FICHAS.guardia || F.sleeps)) drop += Math.round(8 * eio(ramp(u, .2, .8)));   // se recuesta a descansar
    var breath = (phase === 'in' && tb < 1.1) ? 0 : Math.round(Math.sin(tAbs * 2) * .6);
    // sombra
    G.globalAlpha = .45; rc(G, '#000', bx - 34, by - 2, 68, 5); G.globalAlpha = 1;
    if (!F.frontOver) frontAnim(F, tAbs);   // lo que queda detrás del jefe (el parapente)
    var crop = 0;
    if (bs && F.frontOver) { var top = by + drop + breath - (bs.ay == null ? bs.height - 1 : bs.ay) * 2; crop = Math.max(4, Math.floor((F.cropY - top) / 2)); }   // lo que tapa la camilla no se dibuja
    if (bs) spr(G, bs, bx + shake, by + drop + breath, 2, true, crop);
    else { rc(G, '#c8c8c0', bx - 30, by - 110 + drop, 60, 110 - drop); }
    // polvo al sentarse
    if (phase === 'in' && tb > 1.1 && tb < 2.4) {
      var k = ramp(tb, 1.1, 2.4); G.globalAlpha = .55 * (1 - k);
      for (var i = 0; i < 8; i++) { var a = i / 8 * Math.PI * 2; rc(G, '#b8b0a4', bx + Math.cos(a) * (20 + k * 30), by - 2 + Math.sin(a) * (3 + k * 5) - k * 6, 3, 2); }
      G.globalAlpha = 1;
    }
    if (F.frontOver) frontAnim(F, tAbs);
    // Alexander (con Titina en el hombro): entra caminando y se planta frente al jefe
    var ax = F.alexX, ay = F.alexY, anim = 'idle', dir = 'right', fr = 0, flip = false;
    if (phase === 'in') {
      var w = ramp(tb, 1.4, 4.2); ax = lerp(-24, F.alexX, eout(w));
      if (w > 0 && w < 1) { anim = 'walk'; fr = Math.floor(tb * 8) % 4; }
    } else if (phase === 'out') {
      // se despide y se va hacia lo que sigue
      if (u < .18) { anim = 'idle'; dir = 'right'; }
      else {
        var k2 = ramp(u, .18, 1);
        if (F.exitTo) { ax = lerp(F.alexX, F.exitTo[0], k2); ay = lerp(F.alexY, F.exitTo[1], k2); }
        else if (F === FICHAS.wantan) { ax = lerp(F.alexX, 470, k2); ay = lerp(F.alexY, 220, k2); }
        else { ax = lerp(F.alexX, 520, k2); ay = lerp(F.alexY, 252, k2); }
        anim = 'walk'; fr = Math.floor(tAbs * 8) % 4; dir = 'right';
      }
    }
    var as = alex(anim, dir, fr);
    G.globalAlpha = .4; rc(G, '#000', ax - 10, ay - 1, 20, 3); G.globalAlpha = 1;
    if (as) spr(G, as, ax, ay, 2, flip); else rc(G, '#c0562f', ax - 14, ay - 48, 28, 48);
    // el perro compañero, al lado de Alexander (lo sigue al salir)
    if (F.dog && (phase !== 'in' || tb > 2.2)) { var dk = phase === 'in' ? ramp(tb, 2.2, 4.2) : 1, dxp = phase === 'in' ? lerp(-40, ax - 34, eout(dk)) : ax - 34; perrito(dxp, ay + 2, Math.floor(tAbs * 8), F.dog === 'machu'); }
    if (F.extra) F.extra(phase, u, tAbs, G, bx, by, ax, ay);   // despedida-jefes.js: efectos propios de la ficha (encima de todo)
    // el General hace el saludo; el Tinajón ronca
    if (phase === 'out' && F.sleeps) { G.fillStyle = '#f3efe2'; G.font = '10px monospace'; for (var zz = 0; zz < 3; zz++) { var zt = (tAbs * .8 + zz / 3) % 1; G.globalAlpha = 1 - zt; G.fillText('z', bx + 14 + zz * 6 + zt * 10, by - 90 - zt * 30); } G.globalAlpha = 1; }
    // el doctor descansa: lucecitas que suben (en paz)
    if (phase === 'out' && F === FICHAS.guardia) {
      G.globalAlpha = .8 * ramp(u, .3, .6) * (1 - ramp(u, .9, 1));
      for (var m = 0; m < 10; m++) { var my = by - 40 - ((tAbs * 14 + m * 19) % 90), mx = bx - 20 + ((m * 29) % 40) + Math.sin(tAbs * 2 + m) * 3; rc(G, m % 3 ? '#bfeedd' : '#fff6c8', mx, my, 2, 2); }
      G.globalAlpha = 1;
    }
    // el chef se despide moviendo la mano (alterna su pose de sentado más rápido)
  }

  function drawPanels(F, tb, tAbs) {   // contraplano: los dos retratos frente a frente
    dr(ART.panel, 0, 0);
    var kin = eout(ramp(tb, 0, .6)), push = ramp(tb, 0, 4.2);
    var lx = lerp(-210, 30, kin), rx = lerp(GW + 10, 250, kin), py = 37 - Math.round(push * 2);
    // marcos
    rc(G, '#131015', lx - 4, py - 4, 200, 200); rc(G, '#f2e8d0', lx - 2, py - 2, 196, 196);
    rc(G, '#131015', rx - 4, py - 4, 200, 200); rc(G, '#f2e8d0', rx - 2, py - 2, 196, 196);
    rc(G, shade(F.panel[0], 1.6), lx, py, 192, 192); rc(G, shade(F.panel[1], 1.2), rx, py, 192, 192);
    var blinkA = (tAbs % 3.1) < .12 ? 'cerrados' : 'abiertos', blinkB = (tAbs % 2.6) < .12 ? 'cerrados' : 'abiertos';
    // Alexander mira al jefe; el jefe, cansado, levanta la vista
    var caraA = tb < 2.2 ? F.caras.alex : 'serio', caraB = F.caras.boss;
    var bocaB = (tb > 1.4 && tb < 3.6) ? (Math.floor(tAbs * 7) % 3 === 0 ? 1 : 0) : 0;
    var pa = portrait('alexander', caraA, 0, blinkA, tAbs);
    G.drawImage(pa, 0, 0, 96, 96, Math.round(lx), py, 192, 192);
    var pb = portrait(F.quien, caraB, bocaB, blinkB, tAbs);
    G.save(); G.translate(Math.round(rx) + 192, py); G.scale(-1, 1); G.drawImage(pb, 0, 0, 96, 96, 0, 0, 192, 192); G.restore();
    // el «…» de los dos
    if (tb > 1.0 && tb < 3.0) { var dots = Math.min(3, Math.floor((tb - 1.0) * 3) + 1); for (var i = 0; i < dots; i++) rc(G, '#131015', 226 + i * 8, 120, 4, 4); }
  }

  function drawVista(F, tb, tAbs) {
    var pan = eio(ramp(tb, 0, 4.4)), camX = Math.round(lerp(0, 160, pan));
    dr(ART.vista, -camX, 0);
    if (F.vistaAnim) F.vistaAnim(camX, tAbs, G);
    else if (F === FICHAS.guardia) {
      // la luz verde del laboratorio, en la ladera del Morro (la misma de la cima del cerro)
      var lx = 532 - camX, ly = 98, on = (Math.sin(tAbs * 4) > 0) ? 1 : .35;
      G.globalAlpha = .35 * on; rc(G, '#3adc80', lx - 4, ly - 4, 9, 9); G.globalAlpha = on; rc(G, '#8affb8', lx - 1, ly - 1, 3, 3); G.globalAlpha = 1;
      // garúa
      G.fillStyle = 'rgba(200,214,230,.4)';
      for (var i = 0; i < 50; i++) G.fillRect(Math.round((i * 61.7 + tAbs * 12) % GW), Math.round((i * 37.1 + tAbs * 120) % GH), 1, 2);
    } else {
      // parapentes de colores sobre la costa
      [[300, 70, '#ffd740'], [420, 54, '#2fb8e8'], [520, 84, '#ff5aa8']].forEach(function (p, k) {
        var px = p[0] - camX + Math.sin(tAbs * .5 + k) * 10, py = p[1] + Math.sin(tAbs * .8 + k * 2) * 4;
        rc(G, p[2], px - 6, py, 12, 2); rc(G, p[2], px - 7, py + 1, 2, 2); rc(G, p[2], px + 5, py + 1, 2, 2); rc(G, '#2a2430', px, py + 6, 1, 2);
      });
      G.fillStyle = '#fff2c8';
      for (var j = 0; j < 12; j++) if (Math.sin(tAbs * 3 + j * 5.1) > .5) G.fillRect(Math.round(150 + (j * 23) % 70 - camX), 150 + (j * 17) % 60, 3, 1);
    }
    // Alexander de espaldas, en primer plano, mirando lo que sigue; el jefe a contraluz señala
    var bs = F.boss('señala', tAbs);
    if (bs) spr(G, silhouette(bs, '#0e0c14'), 420, 300, 2, true);
    var as = alex('idle', 'up', 0);
    if (as) spr(G, as, 112, 286 - Math.round(eout(ramp(tb, 0, 1.2)) * 8), 4, false);
  }

  function renderAll(t) {
    var F = L.F, g = L.g; G = g;
    g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false;
    var tAbs = t, F3 = ACH.film, D3 = false;   // en 3D (js/cine/pelicula.js, PELICULAS.md): el lienzo 2D solo pone cortes, bandas y fundidos
    if (F3 && F3.isOpen && F3.isOpen()) {
      var h3 = L.mode === 'out' ? (performance.now() - L.outT0) / 1000 : L.mode === 'dialogo' ? (performance.now() - L.holdT0) / 1000 : 0;
      D3 = F3.rueda('despedida', { id: L.id, mode: L.mode, t: L.mode === 'montage' ? t : 99, u: clamp(h3 / T.out, 0, 1), quieto: L.frozen }, L.mode === 'montage' ? t : L.holdT + h3);
    }
    if (D3) g.clearRect(0, 0, GW, GH);
    else if (!ensureArt()) { rc(g, '#000', 0, 0, GW, GH); }
    else if (L.mode === 'out') { var u = clamp((performance.now() - L.outT0) / 1000 / T.out, 0, 1); drawWide(F, 99, 'out', u, L.holdT + (performance.now() - L.outT0) / 1000); }
    else if (L.mode === 'dialogo') drawWide(F, 99, 'hold', 0, L.holdT + (performance.now() - L.holdT0) / 1000);
    else if (t < T.s2) drawWide(F, t, 'in', 0, tAbs);
    else if (t < T.s3) drawPanels(F, t - T.s2, tAbs);
    else if (t < T.end) drawVista(F, t - T.s3, tAbs);
    else drawWide(F, 99, 'hold', 0, tAbs);
    // corte con un parpadeo oscuro
    if (L.mode === 'montage') {
      var f = 0, cuts = [T.s2, T.s3, T.end];
      for (var i = 0; i < cuts.length; i++) { var d = t - cuts[i]; if (d >= 0 && d < T.flash) f = Math.max(f, 1 - d / T.flash); }
      if (f > 0) { g.globalAlpha = f * .92; rc(g, '#07050c', 0, 0, GW, GH); g.globalAlpha = 1; }
    }
    // bandas de cine
    var bar = L.mode === 'dialogo' ? 0 : L.mode === 'out' ? BAR * eout(clamp((performance.now() - L.outT0) / 600, 0, 1)) : BAR * eout(ramp(t, 0, .9)) * (1 - eio(ramp(t, T.end, T.end + .7)));
    if (bar > .4) { rc(g, '#000', 0, 0, GW, Math.round(bar)); rc(g, '#000', 0, GH - Math.round(bar), GW, Math.round(bar)); }
    if (L.mode === 'montage' && t < 1.0) { g.globalAlpha = 1 - t; rc(g, '#000', 0, 0, GW, GH); g.globalAlpha = 1; }
    if (L.fade > 0) { g.globalAlpha = L.fade; rc(g, '#000', 0, 0, GW, GH); g.globalAlpha = 1; }
    L.lab.classList.toggle('on', L.mode === 'montage' && t > 1.1 && t < 4.4);
    L.lab2.classList.toggle('on', L.mode === 'montage' && t > T.s3 + .7 && t < T.end - .4);
  }

  /* ================================================================ AUDIO: tema corto propio ================================================================
     Arpegio lento sobre cuatro acordes (piano eléctrico de noche para el doctor; guitarra de nylon y mar para el chef), un colchón suave y
     la melodía que entra en el plano de la vista. Sigue en bucle, más bajito, durante el diálogo; se apaga en la salida. */
  var AU = null;
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function auCtx() {
    var A = ACH.audio; if (A && A.ctx) return A.ctx;
    if (!AU_OWN) { var C = window.AudioContext || window.webkitAudioContext; if (C) { try { AU_OWN = new C(); } catch (e) { AU_OWN = null; } } }
    return AU_OWN;
  }
  var AU_OWN = null;
  function V(type, f, at, dur, peak, o) {
    var c = AU.c; o = o || {};
    var osc = c.createOscillator(), flt = c.createBiquadFilter(), gn = c.createGain();
    osc.type = type; osc.frequency.setValueAtTime(f, at); if (o.det) osc.detune.value = o.det;
    flt.type = 'lowpass'; flt.Q.value = o.q || .7; flt.frequency.setValueAtTime(o.lp || 2400, at); if (o.lp2) flt.frequency.exponentialRampToValueAtTime(o.lp2, at + dur * .9);
    var a = o.a == null ? .005 : o.a;
    gn.gain.setValueAtTime(.0001, at); gn.gain.linearRampToValueAtTime(peak, at + a);
    if (o.sus != null) gn.gain.exponentialRampToValueAtTime(Math.max(.0002, peak * o.sus), at + Math.max(a + .01, dur * .8)); else gn.gain.exponentialRampToValueAtTime(.0002, at + dur);
    gn.gain.linearRampToValueAtTime(0, at + dur + .08);
    osc.connect(flt); flt.connect(gn); gn.connect(AU.bus);
    osc.start(at); osc.stop(at + dur + .12);
  }
  function noiseBuf(c) { var n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), r = RNG(3); for (var i = 0; i < n; i++) d[i] = r() * 2 - 1; return b; }
  function note(tone, m, at, dur, pk) {
    var f = mtof(m);
    if (tone === 'piano') { V('sine', f, at, dur, pk, { a: .004 }); V('triangle', f * 2, at, dur * .5, pk * .22, { a: .003, lp: 3000 }); V('sine', f * 3, at, dur * .2, pk * .08, { a: .002 }); }
    else { V('sawtooth', f, at, dur, pk * .4, { lp: 2000, lp2: 380, a: .003, det: 3 }); V('sine', f, at, dur * 1.1, pk * .45, { lp: 1400 }); }
  }
  function schedBar(b) {
    var M = L && L.F.music; if (!M || !AU) return;
    var beat = 60 / M.bpm, bar = beat * 4, tb = AU.A0 + b * bar, ch = M.prog[b % M.prog.length], vol = (L && L.mode !== 'montage') ? .55 : 1, i;
    // bajo y arpegio
    note(M.tone, M.root - 12 + ch[0], tb, bar * .9, .32 * vol);
    for (i = 0; i < 8; i++) note(M.tone, M.root + ch[i % 3] + (i >= 3 && i < 6 ? 12 : 0), tb + i * beat / 2, beat * .9, .12 * vol);
    // colchón
    for (i = 0; i < 3; i++) V('triangle', mtof(M.root + ch[i]), tb, bar + .2, .028 * vol, { lp: 900, a: .5, sus: .8, det: i * 4 - 4 });
    // melodía desde el compás 2
    if (b >= 2) { var m1 = M.mel[(b * 2) % M.mel.length], m2 = M.mel[(b * 2 + 1) % M.mel.length]; note(M.tone, M.root + 12 + m1, tb, beat * 1.8, .2 * vol); note(M.tone, M.root + 12 + m2, tb + beat * 2, beat * 1.8, .17 * vol); }
    // ambiente: el monitor del hospital (bip suave que se va calmando) o el mar
    if (M.amb === 'monitor' && b < 6) for (i = 0; i < 4; i++) V('sine', 1046, tb + i * beat, .09, .035 * (1 - b / 6), { a: .002 });
    if (M.amb === 'sea') {
      var src = AU.c.createBufferSource(), flt = AU.c.createBiquadFilter(), gn = AU.c.createGain();
      src.buffer = AU.nb; flt.type = 'lowpass'; flt.frequency.value = 520; gn.gain.setValueAtTime(.0001, tb); gn.gain.linearRampToValueAtTime(.05 * vol, tb + bar * .45); gn.gain.linearRampToValueAtTime(.0001, tb + bar);
      src.connect(flt); flt.connect(gn); gn.connect(AU.bus); src.start(tb, Math.random()); src.stop(tb + bar + .1);
    }
  }
  var Aud = {
    start: function () {
      var c = auCtx(); if (!c) return;
      try { if (c.state === 'suspended') c.resume(); } catch (e) { /* nada */ }
      var A = ACH.audio, dest = (A && A.ctx === c && A.bus && A.bus.music) ? A.bus.music : c.destination;
      var bus = c.createGain(); bus.gain.value = .0001; bus.gain.linearRampToValueAtTime(.8, c.currentTime + .8);
      // v1.0 (js/audio/estudio.js): la despedida de cada jefe pasa por la misma mezcla final que la música del juego (MUSICA-ESTUDIO.md)
      var ES = ACH.audio && ACH.audio.estudio, esm = ES ? ES.chain(c, bus, dest, { low: -1, mud: -1.5, pres: 1.5, air: 3, excite: 0.1, width: 1.25 }) : null; if (!esm) bus.connect(dest);
      if (esm) { try { var rv = c.createConvolver(), rg = c.createGain(); rv.buffer = ES.room(c, { secs: 2.0, pre: 18, er: 0.5, hf: 0.4, lf: 1.2, width: 0.9, bright: 0.45, seed: 777 }); rg.gain.value = 0.18; bus.connect(rv); rv.connect(rg); rg.connect(esm.input); } catch (e) { /* sin sala: solo la mezcla */ } }   // antes sonaba seca
      AU = { c: c, bus: bus, A0: c.currentTime + .1, next: 0, timer: 0, nb: noiseBuf(c) };
      Aud.pump(); AU.timer = setInterval(Aud.pump, 250);
    },
    pump: function () {
      var a = AU; if (!a) return;
      var M = L && L.F.music; if (!M) return;
      var bar = 60 / M.bpm * 4;
      while (a.A0 + a.next * bar < a.c.currentTime + 1.2) { try { schedBar(a.next); } catch (e) { warn('schedBar', e); } a.next++; if (a.next > 300) break; }
    },
    stop: function (fade) {
      var a = AU; AU = null; if (!a) return;
      clearInterval(a.timer);
      try { var c = a.c, f = fade == null ? .4 : fade; a.bus.gain.cancelScheduledValues(c.currentTime); a.bus.gain.setValueAtTime(Math.max(.0001, a.bus.gain.value), c.currentTime); a.bus.gain.exponentialRampToValueAtTime(.0001, c.currentTime + Math.max(.03, f)); setTimeout(function () { try { a.bus.disconnect(); } catch (e) { /* nada */ } }, f * 1000 + 200); } catch (e) { /* nada */ }
    }
  };

  /* ================================================================ CORREDOR ================================================================ */
  var L = null;
  var seenMem = {};
  function seen(F) { if (seenMem[F.key]) return true; try { return window.localStorage.getItem(F.key) === '1'; } catch (e) { return false; } }
  function markSeen(F) { seenMem[F.key] = true; try { window.localStorage.setItem(F.key, '1'); } catch (e) { /* en memoria */ } }

  var CSS = '.dsp-root{position:absolute;inset:0;z-index:5;background:#000;overflow:hidden;touch-action:none;--cu:2px}' +
    '.dsp-root.full{position:fixed}' +
    '.dsp-cv{position:absolute;left:0;top:0;width:100%;height:100%;display:block;image-rendering:pixelated;image-rendering:crisp-edges}' +
    '.dsp-root.full .dsp-cv{left:50%;top:50%;transform:translate(-50%,-50%)}' +
    '.dsp-lab{position:absolute;left:calc(var(--cu)*16);top:calc(var(--cu)*196);opacity:0;transform:rotate(-3deg) scale(.3);transform-origin:0 100%;transition:transform .35s cubic-bezier(.2,1.9,.4,1),opacity .18s linear;pointer-events:none}' +
    '.dsp-lab.r{left:auto;right:calc(var(--cu)*16);top:calc(var(--cu)*26);transform-origin:100% 0}' +
    '.dsp-lab.on{opacity:1;transform:rotate(-3deg) scale(1)}' +
    '.dsp-lab b{display:block;font-family:"Bungee","Arial Black",Impact,sans-serif;font-weight:400;font-size:calc(var(--cu)*11);line-height:1;color:#ffe500;background:#131015;padding:calc(var(--cu)*3) calc(var(--cu)*6) calc(var(--cu)*2);border:calc(var(--cu)*1.2) solid #ff2e88;box-shadow:calc(var(--cu)*2) calc(var(--cu)*2) 0 #1fe07a;white-space:nowrap}' +
    '.dsp-lab i{display:block;margin-top:calc(var(--cu)*3);font-family:"Patrick Hand","Comic Sans MS",cursive;font-style:normal;font-size:calc(var(--cu)*9);color:#fff;text-shadow:calc(var(--cu)*1) calc(var(--cu)*1) 0 #131015,0 0 calc(var(--cu)*3) rgba(0,0,0,.6)}' +
    '.dsp-skip{position:absolute;right:calc(var(--cu)*8);bottom:calc(var(--cu)*3);font-family:"Silkscreen","Courier New",monospace;font-size:calc(var(--cu)*5);color:#131015;background:#1fe07a;padding:calc(var(--cu)*1.5) calc(var(--cu)*3.5);opacity:0;transition:opacity .3s;pointer-events:none}' +
    '.dsp-skip.on{opacity:.9}' +
    '.dsp-pausa{position:absolute;inset:0;display:none;align-items:center;justify-content:center;flex-direction:column;background:rgba(8,7,10,.62);pointer-events:none}' +
    '.dsp-pausa.on{display:flex}' +
    '.dsp-pausa b{font-family:"Bungee","Arial Black",Impact,sans-serif;font-weight:400;font-size:calc(var(--cu)*26);line-height:1;color:#ffe500;text-shadow:calc(var(--cu)*2) calc(var(--cu)*2) 0 #ff2e88,calc(var(--cu)*4) calc(var(--cu)*4) 0 #131015;transform:rotate(-2deg)}' +
    '.dsp-pausa i{display:block;margin-top:calc(var(--cu)*8);font-family:"Silkscreen","Courier New",monospace;font-style:normal;font-size:calc(var(--cu)*6);color:#f2f2ee;background:#131015;padding:calc(var(--cu)*2) calc(var(--cu)*5);border:calc(var(--cu)*1) solid #1fe07a}';
  function injectCss() { if (document.getElementById('dsp-css')) return; var s = document.createElement('style'); s.id = 'dsp-css'; s.textContent = CSS; (document.head || document.documentElement).appendChild(s); }
  function listen(target, type, fn, opt) { target.addEventListener(type, fn, opt); L.ls.push([target, type, fn, opt]); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function layout() {
    if (!L) return;
    var r = L.root.getBoundingClientRect(), w = r.width || window.innerWidth, h = r.height || window.innerHeight;
    if (L.full) { var s = Math.min(w / W, h / H); L.cv.style.width = Math.round(W * s) + 'px'; L.cv.style.height = Math.round(H * s) + 'px'; L.root.style.setProperty('--cu', (s * 2) + 'px'); }
    else L.root.style.setProperty('--cu', (h / GH) + 'px');
  }

  // congelar el mundo del nivel: ACH.jm / ACH.cv / ACH.br / ACH.mira .freeze; si no hay, G.state = 'cine'
  function freezeMod() { var c = [ACH.jm, ACH.cv, ACH.br, ACH.mira]; for (var i = 0; i < c.length; i++) if (c[i] && typeof c[i].freeze === 'function') return c[i]; return null; }
  var FZ_OWN = false;
  function wasFrozen() { try { var m = freezeMod(); if (m && typeof m.frozen === 'function') return !!m.frozen(); } catch (e) { /* nada */ } var g = ACH.G; return !!(g && g.state === 'cine'); }
  function freezeGame(on) {
    try {
      var m = freezeMod(); if (m) { m.freeze(!!on); return; }
      var g = ACH.G; if (!g) return;
      if (on) { if (g.state === 'playing') { g.state = 'cine'; FZ_OWN = true; } }
      else if (FZ_OWN) { FZ_OWN = false; if (g.state === 'cine') g.state = 'playing'; try { ACH.input.reset(); } catch (e3) { /* nada */ } }
    } catch (e) { warn('freeze', e); }
  }

  function curT() { if (L.frozen) return L.ft; return ((L.paused ? L.pAt : performance.now()) - L.t0) / 1000 + L.toff; }
  function setPause(on) {
    if (!L || L.mode !== 'montage' || L.frozen || !!L.paused === !!on) return;
    L.paused = !!on;
    if (on) L.pAt = performance.now(); else L.t0 += performance.now() - L.pAt;
    L.pz.classList.toggle('on', !!on);
    try { var c = AU && AU.c; if (c) { if (on && c.suspend) c.suspend(); else if (!on && c.resume) c.resume(); } } catch (e) { /* nada */ }
  }
  function onVis() { if (L && document.hidden) setPause(true); }

  function frame() {
    if (!L) return;
    L.raf = requestAnimationFrame(frame);
    var t = curT();
    if (L.mode === 'montage' && t >= T.end && !L.frozen) startDialog(t);
    try { renderAll(t); } catch (e) { if (!L.bad) { L.bad = 1; warn('render', e); } }
    L.skip.classList.toggle('on', L.skippable && L.mode === 'montage' && t > 1.2 && t < T.end - .6 && !L.paused);
    if (L.mode === 'out' && performance.now() - L.outT0 > T.out * 1000) { L.fade = Math.min(1, (performance.now() - L.outT0 - T.out * 1000) / 600); if (L.fade >= 1) finish(); }
  }

  function dlgLines(F) {
    var src = (L.opts.lines && L.opts.lines.length) ? L.opts.lines : F.lines, bossQ = { guardia: 'drguardia', chef: 'wantan', wantan: 'wantan', drguardia: 'drguardia', tinajon: 'tinajon', general: 'general' };
    if (F.alias) F.alias.forEach(function (a) { bossQ[a] = F.quien; });   // despedida-jefes.js: el id del diálogo del nivel → el retrato de la ficha
    var withP = installPortraits();
    if (ACH.historia) src = ACH.historia.despedir(L.id, src);   // HISTORIA.md: la lata y la decisión
    return src.map(function conRetrato(l) {
      if (!l || typeof l !== 'object') return l;
      var q = bossQ[l.quien];
      if (!q && !l.elige) return l;
      var o = {}; for (var k in l) o[k] = l[k];
      if (l.elige) o.elige = l.elige.map(function (e) { var x = {}; for (var j in e) x[j] = e[j]; x.lineas = (e.lineas || []).map(conRetrato); return x; });
      if (!q) return o;
      if (withP) o.quien = q; else { o.quien = null; o.texto = F.nombre + ': ' + l.texto; }
      o.nombre = F.nombre;
      return o;
    });
  }
  function startDialog(t) {
    if (!L || L.mode !== 'montage') return;
    L.mode = 'dialogo'; L.holdT = t; L.holdT0 = performance.now(); markSeen(L.F);
    L.skip.classList.remove('on');
    var D = ACH.dialogo;
    if (D && typeof D.play === 'function') {
      try { D.play(dlgLines(L.F), { id: L.F.dlgId, onElige: function (op) { if (ACH.historia && L) ACH.historia.decidido(L.id, op); }, onDone: function () { startOut(); } }); return; } catch (e) { warn('dialogo.play', e); }
    }
    setTimeout(startOut, 1500);
  }
  function startOut() { if (!L || L.mode === 'out') return; L.mode = 'out'; L.outT0 = performance.now(); L.holdT = L.holdT + (performance.now() - L.holdT0) / 1000; }

  function skipMontage() { if (!L || L.mode !== 'montage' || !L.skippable || L.paused) return; L.t0 = performance.now(); L.toff = T.end; }
  function onKey(e) {
    if (!L) return;
    var c = e.code || e.key;
    if (L.mode === 'montage' || L.mode === 'out') {
      if (c === 'Escape' || c === 'KeyP') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && L.mode === 'montage') setPause(!L.paused); }
      else if (c === 'Enter' || c === 'NumpadEnter') {
        e.preventDefault(); e.stopImmediatePropagation();
        if (e.repeat) return;
        if (L.mode === 'out') { if (L.skippable || seen(L.F)) L.outT0 = Math.min(L.outT0, performance.now() - T.out * 1000); return; }
        if (L.paused) setPause(false); else skipMontage();
      } else if (c === 'Space' || c === 'Tab' || c === 'KeyE' || c === 'KeyF') { e.preventDefault(); e.stopImmediatePropagation(); }
    }
  }

  function finish() {
    var cb = L && L.opts && L.opts.onEnd, go = L && !L.stopped;
    teardown(false);
    if (go && typeof cb === 'function') { try { cb(); } catch (e) { warn('onEnd', e); } }
  }
  function teardown(hard) {
    if (!L) return;
    var I = L; L = null;
    if (I.raf) cancelAnimationFrame(I.raf);
    I.ls.forEach(function (x) { x[0].removeEventListener(x[1], x[2], x[3]); });
    try { if (AU && AU.c && AU.c.state === 'suspended' && AU.c.resume) AU.c.resume(); } catch (e) { /* nada */ }
    try { Aud.stop(hard ? .05 : .6); } catch (e) { /* nada */ }
    try { if (hard && ACH.dialogo && ACH.dialogo.active && ACH.dialogo.active()) ACH.dialogo.close(); } catch (e) { /* nada */ }
    if (I.root && I.root.parentNode) I.root.parentNode.removeChild(I.root);
    if (!I.preFrozen) freezeGame(false);
    G = null; ART = null; SIL = {};
    try { if (ACH.film) ACH.film.close(); } catch (e) { /* nada */ }
  }

  function play(id, opts) {
    opts = opts || {};
    var F = FICHAS[id];
    if (!F) { warn('ficha desconocida: ' + id); return false; }
    if (L) teardown(true);
    injectCss(); installPortraits();
    var F3 = ACH.film, on3 = false; ART = null;
    if (!(F3 && F3.ok && F3.ok())) { try { ART = bake(id); } catch (e) { ART = null; warn('no pude hornear el arte', e); return false; } }
    var stage = document.getElementById('stage'), parent = stage || document.body;
    var root = document.createElement('div'); root.className = 'dsp-root' + (stage ? '' : ' full'); root.setAttribute('data-ui', '');
    root.innerHTML = '<canvas class="dsp-cv" width="960" height="540"></canvas>' +
      '<div class="dsp-lab"><b>' + esc(F.label[0]) + '</b><i>' + esc(F.label[1]) + '</i></div>' +
      '<div class="dsp-lab r"><b>' + esc(F.vistaLabel[0]) + '</b><i>' + esc(F.vistaLabel[1]) + '</i></div>' +
      '<div class="dsp-skip">ENTER: SALTAR · ESC / P: PAUSA</div><div class="dsp-pausa"><b>PAUSA</b><i>ESC / P PARA SEGUIR</i></div>';
    parent.appendChild(root);
    var cv = root.querySelector('canvas'), labs = root.querySelectorAll('.dsp-lab');
    if (F3 && F3.ok && F3.ok()) { on3 = F3.open(root, cv); if (on3) F3.prepara('despedida', id); }
    L = { F: F, id: id, opts: opts, root: root, cv: cv, g: ctx2(cv), lab: labs[0], lab2: labs[1], skip: root.querySelector('.dsp-skip'), pz: root.querySelector('.dsp-pausa'),
      paused: false, pAt: 0, ls: [], mode: 'montage', full: !stage, t0: performance.now(), toff: +opts.t || 0, frozen: !!opts.freeze, ft: +opts.t || 0,
      fade: 0, raf: 0, stopped: false, preFrozen: wasFrozen(), holdT: 0, holdT0: 0, outT0: 0 };
    L.skippable = opts.skippable != null ? !!opts.skippable : seen(F);
    listen(window, 'keydown', onKey, true);
    listen(window, 'resize', layout);
    listen(root, 'pointerdown', function (e) { if (L.mode !== 'montage') return; if (L.paused) { e.preventDefault(); setPause(false); } else if (L.skippable) { e.preventDefault(); skipMontage(); } });
    listen(document, 'visibilitychange', onVis);
    listen(root, 'contextmenu', function (e) { e.preventDefault(); });
    layout();
    freezeGame(true);
    try { if (ACH.input && ACH.input.reset) ACH.input.reset(); } catch (e) { /* nada */ }
    if (!L.frozen) { try { Aud.start(); } catch (e2) { warn('audio', e2); } }
    L.raf = requestAnimationFrame(frame);
    return true;
  }
  function stop() { if (L) { L.stopped = true; teardown(true); } }

  /* ---------------- traducciones de lo nuevo (IDIOMAS.md: la clave es el texto en español) ---------------- */
  (function i18n() {
    var I = ACH.i18n; if (!I || typeof I.add !== 'function') return;
    try {
      I.add('en', {
        'SAN FELIPE, DE NOCHE': 'SAN FELIPE, AT NIGHT', 'Patio de emergencia de la clínica': 'The clinic\'s emergency yard',
        'EL MORRO SOLAR': 'THE MORRO SOLAR', 'Allá arriba parpadea una luz verde': 'A green light blinks up there',
        'COSTA VERDE, AL ATARDECER': 'COSTA VERDE, AT SUNSET', 'Chifa Gran Dragón, al filo del acantilado': 'Chifa Gran Dragón, on the edge of the cliff',
        'AL SUR, BARRANCO': 'SOUTH, TO BARRANCO', 'Por tierra no se baja. Por el aire, sí.': 'You can\'t get down on foot. By air, you can.',
        'EL DR. GUARDIA': 'DR. GUARDIA', 'EL MAESTRO WANTÁN': 'MASTER WANTÁN',
        'Ay, compadre… Cuarenta años en el wok y nunca se me quemó un arroz. Hasta hoy.': 'Oh, buddy… Forty years at the wok and I never burned a single grain of rice. Until today.',
        'Maestro, dicen que por aquí pasaron unos de bata blanca, con neveras. ¿Usted los vio?': 'Chief, they say some people in white coats came by here, with coolers. Did you see them?',
        'Seis chaufas pa\' llevar y una bolsa de hielo pa\' sus neveras. Se fueron pa\'l sur, por la playa, rumbo a Barranco.': 'Six fried rices to go and a bag of ice for their coolers. They went south along the beach, toward Barranco.',
        'Las bajadas están llenas de muertos, compadre. Por tierra no llegas… pero por el aire, sí.': 'The roads down are full of the dead, buddy. You won\'t make it on foot… but by air, you will.',
        'Ahí en el borde está el parapente de alquiler. Agárrate fuerte… y llévate un chaufita pa\'l camino.': 'There\'s a rental paraglider right on the edge. Hold on tight… and take some fried rice for the road.',
        '¿Volar? ¿Yo? …Ya, maestro. ¡Gracias por el chaufa!': 'Fly? Me? …Fine, chief. Thanks for the fried rice!'
      });
      I.add('ja', {
        'SAN FELIPE, DE NOCHE': '夜のサン・フェリペ', 'Patio de emergencia de la clínica': 'クリニックの救急口',
        'EL MORRO SOLAR': 'モロ・ソラール', 'Allá arriba parpadea una luz verde': 'あの上で緑の光がまたたいている',
        'COSTA VERDE, AL ATARDECER': '夕暮れのコスタ・ベルデ', 'Chifa Gran Dragón, al filo del acantilado': '崖っぷちの中華料理店「大龍」',
        'AL SUR, BARRANCO': '南へ、バランコへ', 'Por tierra no se baja. Por el aire, sí.': '歩いては下りられない。空からなら行ける。',
        'EL DR. GUARDIA': 'ガルディア医師', 'EL MAESTRO WANTÁN': 'ワンタン師匠',
        'Ay, compadre… Cuarenta años en el wok y nunca se me quemó un arroz. Hasta hoy.': 'ああ、兄ちゃん…四十年鍋を振って、米ひと粒焦がしたことがなかった。今日まではな。',
        'Maestro, dicen que por aquí pasaron unos de bata blanca, con neveras. ¿Usted los vio?': '師匠、白衣の連中がクーラーボックスを持ってここを通ったって。見ましたか？',
        'Seis chaufas pa\' llevar y una bolsa de hielo pa\' sus neveras. Se fueron pa\'l sur, por la playa, rumbo a Barranco.': 'チャーハン六つ持ち帰りと、クーラー用の氷をひと袋。浜づたいに南へ、バランコのほうへ行ったよ。',
        'Las bajadas están llenas de muertos, compadre. Por tierra no llegas… pero por el aire, sí.': '下り道は死人だらけだ、兄ちゃん。歩きじゃ無理だ…でも空からなら行ける。',
        'Ahí en el borde está el parapente de alquiler. Agárrate fuerte… y llévate un chaufita pa\'l camino.': '崖のふちに貸しパラグライダーがある。しっかりつかまれ…道中用にチャーハンも持ってけ。',
        '¿Volar? ¿Yo? …Ya, maestro. ¡Gracias por el chaufa!': '飛ぶ？俺が？…わかったよ、師匠。チャーハンありがとう！'
      });
    } catch (e) { /* nada */ }
  })();

  ACH.despedida = {
    play: play, stop: stop, isOn: function () { return !!L; }, FICHAS: FICHAS, T: T,
    // 2026-11-30: js/cine/despedida-jefes.js agrega las fichas de los demás jefes con esto (mismas herramientas de dibujo)
    register: function (id, F) { FICHAS[id] = F; return F; },
    portrait: function (id, spec) { PJ_NEW[id] = spec; },
    kit: { Buf: Buf, RNG: RNG, bay: bay, mk: mk, ctx2: ctx2, rc: rc, spr: spr, anch: anch, pick: pick, okSpr: okSpr, shade: shade, mix: mix,
      clamp: clamp, lerp: lerp, ramp: ramp, eio: eio, eout: eout, perrito: function (g, x, y, f, calato) { var o = G; G = g; try { perrito(x, y, f, calato); } finally { G = o; } }, GW: GW, GH: GH },
    debug: {
      render: function (t) { if (L) { L.frozen = true; L.ft = t; } },
      state: function () { return L ? { id: (function () { for (var k in FICHAS) if (FICHAS[k] === L.F) return k; return '?'; })(), mode: L.mode, t: curT(), paused: L.paused, skippable: L.skippable, ms: ART && ART.ms } : null; },
      resetSeen: function (id) { var F = FICHAS[id]; if (!F) return; seenMem[F.key] = false; try { window.localStorage.removeItem(F.key); } catch (e) { /* nada */ } },
      bake: function (id) { return bake(id || 'guardia'); },
      cost: function (t, n) { if (!L) return -1; var a = performance.now(); for (var i = 0; i < (n || 10); i++) renderAll(t + i * .016); return (performance.now() - a) / (n || 10); }
    }
  };
})();
