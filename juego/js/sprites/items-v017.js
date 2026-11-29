/* ACHORADO v0.17 — js/sprites/items-v017.js  (arte: pilas, linterna, armaduras de chatarra, armas cuerpo a cuerpo y dos muebles del cuarto)
 * Script clasico (window.ACH), sin imagenes ni librerias; funciona desde file://. Todo se hornea UNA vez al cargar. Cada bloque va en try/catch (safe).
 * No depende de nada: trae su propia rejilla de pixeles (copia de la de arte-base.js). Si existen, usa ACH.px.canvas para crear lienzos.
 * Se puede cargar en cualquier orden, pero para los muebles conviene DESPUES de js/base/arte-base.js (si no, crea ACH.sprites.base.muebles y
 * arte-base.js lo pisaria al cargar). Nunca pisa una clave que ya tenga arte (solo escribe si la clave no existe o es un .placeholder).
 * Estilo: contorno #141216 de 1 px, luz del noroeste, vista 3/4, gris Callao sucio; todo hechizo con chatarra, sin marcas.
 *
 * ICONOS DE MOCHILA — ACH.sprites.items[id]  12x12, ancla (6,11)  + .big 24x24, ancla (12,22)   (identico a items-v011.js: mkIcon pone 11*s)
 *   pilas linterna cascoObra cascoMoto chalecoCarton chalecoLlanta petoLata rodilleras canilleras paloClavos fierro machete comba
 *
 * ARMAS EN EL PISO / EN LA MANO — ACH.sprites.props[key]  (lienzo, .ax/.ay = punto de agarre (la mano), .fw = 0, .fh = 0)
 *   Echadas en diagonal: cabeza arriba-derecha, mango abajo-izquierda (para la otra mano: espejar y usar ax' = w-1-ax).
 *   eq_paloClavos 20x20 @(4,15) · eq_fierro 24x24 @(4,19) · eq_machete 18x18 @(4,13) · eq_comba 22x22 @(5,16)
 *   (largo a lo largo de la diagonal: ~20, ~26, ~18, ~20 px). Cada uno trae .len (px a lo largo) y .ang (radianes, -PI/4: hacia arriba-derecha).
 *
 * MUEBLES — ACH.sprites.base.muebles[id] (formato de arte-base.js: .id .fw .fh .up .ax = w*8 .ay = up + h*16; dibujar en (tx*16, ty*16 - up))
 *   mesaTrabajo   32x28 up12 (huella 2x1) · mesaTrabajo_r 16x44 up12 (huella 1x2)   .luz {x,y} = la llamita del lamparin de lata
 *   baulFierro    32x16 up0  (huella 2x1) · baulFierro_r  16x32 up0  (huella 1x2)
 *
 * ACH.sprites.v017 = { ms, keys: {items, props, muebles} }  (lo que se horneo de verdad).
 */
(function () {
'use strict';
var ACH = window.ACH = window.ACH || {};
var S = ACH.sprites = ACH.sprites || {};
var T0 = (window.performance && performance.now) ? performance.now() : Date.now();
var V = S.v017 = S.v017 || {};
V.keys = { items: [], props: [], muebles: [] };
function safe(name, fn) { try { fn(); } catch (e) { if (window.console) console.warn('[items-v017] ' + name + ':', e); } }
function free(tab, k) { var o = tab[k]; return !o || o.placeholder; }

/* ============================ REJILLA PROPIA ============================ */
function mkCanvas(w, h) {
  var c = null;
  try { if (ACH.px && typeof ACH.px.canvas === 'function') c = ACH.px.canvas(w, h); } catch (e) { c = null; }
  if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; }
  return c;
}
function Gx(w, h) { this.w = w; this.h = h; this.d = new Array(w * h); }
Gx.prototype = {
  set: function (x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; },
  get: function (x, y) { return (x >= 0 && y >= 0 && x < this.w && y < this.h) ? this.d[y * this.w + x] : undefined; },
  rect: function (x, y, w, h, c) { for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) this.set(x + i, y + j, c); },
  line: function (x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    var dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1, e = dx + dy;
    for (var n = 0; n < 500; n++) {
      this.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  },
  ell: function (cx, cy, rx, ry, c, onlyEmpty) {
    for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (var x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      var dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1 && (!onlyEmpty || !this.get(x, y))) this.set(x, y, c);
    }
  },
  outline: function (c) {
    var add = [], x, y;
    for (y = 0; y < this.h; y++) for (x = 0; x < this.w; x++) {
      if (this.get(x, y)) continue;
      if (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1)) add.push([x, y]);
    }
    for (var i = 0; i < add.length; i++) this.set(add[i][0], add[i][1], c || K);
    return this;
  },
  toCanvas: function () {
    var c = mkCanvas(this.w, this.h), ctx = c.getContext('2d');
    for (var y = 0; y < this.h; y++) {
      var x = 0;
      while (x < this.w) {
        var col = this.d[y * this.w + x];
        if (!col) { x++; continue; }
        var x1 = x + 1;
        while (x1 < this.w && this.d[y * this.w + x1] === col) x1++;
        ctx.fillStyle = col; ctx.fillRect(x, y, x1 - x, 1);
        x = x1;
      }
    }
    return c;
  }
};
function mkC(g, ax, ay) { var c = g.toCanvas(); c.ax = ax; c.ay = ay; return c; }

/* ============================ PALETAS ============================ */
var K = '#141216', OUT = '#16141a', SH = '#2a244073';
var WOO = ['#3a2620', '#5a3a24', '#86592f', '#a87a48', '#c99a64'];        // madera gastada (osc -> luz)
var WOG = ['#3a3430', '#5a5048', '#7a6e60', '#9a8c78', '#b8aa92'];        // madera gris, de obra, lavada por la garua
var MET = ['#2e333c', '#4a525c', '#6e767c', '#9aa0a2', '#c8ccc6'];        // fierro / lata
var GAL = ['#3c4248', '#5c646a', '#808a8c', '#a6aeac', '#d0d6d0'];        // calamina galvanizada
var RUS = ['#4a2a24', '#6f3b2e', '#8a4b38', '#a8623e', '#c07e52'];        // oxido
var RUB = ['#121216', '#1e1e24', '#2c2c34', '#3e3e48', '#5a5a66'];        // jebe de llanta
var CAR = ['#5a4430', '#7a5c3c', '#9a7850', '#b89668', '#d0b088'];        // carton
var TAP = ['#a89868', '#c8b886', '#e0d2a4', '#f2e8c4'];                   // cinta de embalaje
var YEL = ['#6e5410', '#9a7a1c', '#c09a2a', '#dcbc48', '#f0dc84'];        // amarillo de obra, sucio
var RED = ['#4a1c1a', '#702a24', '#94382e', '#b8503e', '#d47a5e'];        // rojo plastico desteñido
var TEAL = ['#2c3a3c', '#3e5254', '#54706e', '#6e8c86', '#90aaa0'];       // pintura de capot vieja
var DRUM = ['#22303a', '#2e4250', '#405a68', '#587482', '#7a929a'];       // cilindro azul despintado
var GRN = ['#26302a', '#38463c', '#4e604e', '#6a7c64', '#8a9a80'];        // verde de prensa vieja

function mix(a, b, t) {
  function h2(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  var A = h2(a), B = h2(b);
  return '#' + A.map(function (v, i) { return ('0' + Math.max(0, Math.min(255, Math.round(v + (B[i] - v) * t))).toString(16)).slice(-2); }).join('');
}

/* ============================ AYUDAS DE DIBUJO ============================ */
/* stick: rellena por pixel una pieza recta de (x0,y0) a (x1,y1) (en px de la rejilla). fn(t, v, L) -> color | null
   t = distancia a lo largo desde (x0,y0); v = distancia perpendicular (negativa hacia arriba-izquierda = lado con luz); L = largo. */
function stick(g, x0, y0, x1, y1, maxW, fn) {
  var dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  if (nx + ny < 0) { nx = -nx; ny = -ny; }                  // n hacia abajo-derecha: v = (P - A) . n es negativa del lado con luz
  var bx0 = Math.floor(Math.min(x0, x1) - maxW - 1), bx1 = Math.ceil(Math.max(x0, x1) + maxW + 1);
  var by0 = Math.floor(Math.min(y0, y1) - maxW - 1), by1 = Math.ceil(Math.max(y0, y1) + maxW + 1);
  for (var y = by0; y <= by1; y++) for (var x = bx0; x <= bx1; x++) {
    var px = x + 0.5 - x0, py = y + 0.5 - y0, t = px * ux + py * uy, v = px * nx + py * ny;
    if (t < 0 || t > L) continue;
    var c = fn(t, v, L); if (c) g.set(x, y, c);
  }
}
/* fill: por pixel en un recuadro, fn(x, y) en coordenadas de pixel con centro (x+0.5) */
function fill(g, x0, y0, x1, y1, fn) {
  for (var y = Math.floor(y0); y <= Math.ceil(y1); y++) for (var x = Math.floor(x0); x <= Math.ceil(x1); x++) { var c = fn(x + 0.5, y + 0.5); if (c) g.set(x, y, c); }
}
/* elipse con luz arriba-izquierda; r = rampa (osc -> luz) */
function blob(g, cx, cy, rx, ry, r) {
  var n = r.length;
  fill(g, cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1, function (x, y) {
    var dx = (x - cx) / rx, dy = (y - cy) / ry; if (dx * dx + dy * dy > 1) return null;
    var lit = -(dx * 0.6 + dy * 0.8);
    return r[Math.max(0, Math.min(n - 1, Math.floor((lit + 1) / 2 * n * 1.05)))];
  });
}
function sombra(g, cx, cy, rx, ry) { g.ell(cx, cy, rx, ry, SH, true); }

/* Iconos: se dibuja en coordenadas de "celda" (rejilla 10x10 con 1 celda de margen); s = 1 (12 px) o 2 (24 px). */
function D(g, s) {
  var o = s;
  function P(v) { return o + v * s; }
  return {
    g: g, s: s,
    R: function (x, y, w, h, c) { g.rect(Math.round(P(x)), Math.round(P(y)), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)), c); },
    px: function (x, y, c) { g.set(Math.round(P(x)), Math.round(P(y)), c); },
    L: function (x0, y0, x1, y1, c) { g.line(P(x0), P(y0), P(x1), P(y1), c); },
    E: function (cx, cy, rx, ry, c) { g.ell(P(cx), P(cy), rx * s, ry * s, c); },
    blob: function (cx, cy, rx, ry, r) { blob(g, P(cx), P(cy), rx * s, ry * s, r); },
    /* F: por pixel, fn(X, Y) con X, Y en celdas */
    F: function (fn) { fill(g, 0, 0, g.w - 1, g.h - 1, function (x, y) { return fn((x - o) / s, (y - o) / s); }); },
    /* stick en celdas: fn(t, v, L) con t, v, L en celdas */
    st: function (x0, y0, x1, y1, w, fn) { stick(g, P(x0), P(y0), P(x1), P(y1), w * s, function (t, v, L) { return fn(t / s, v / s, L / s); }); }
  };
}
function mkIcon(fn) {
  var cs = [1, 2].map(function (s) { var g = new Gx(12 * s, 12 * s); fn(D(g, s), s, g); g.outline(OUT); return mkC(g, 6 * s, 11 * s); });
  cs[0].big = cs[1];
  return cs[0];
}
/* rampa de 3 tonos segun v (perpendicular): luz / base / sombra */
function tone(r, v, w, hi) { return v < -w * 0.35 ? r[hi || 3] : (v > w * 0.4 ? r[1] : r[2]); }

/* ============================ PIEZAS COMPARTIDAS (icono y prop) ============================ */
/* Cada arma se describe una vez como perfil a lo largo de su eje: fn(t, v, L, s) con t, v en "px de 1x"; s = escala de detalle. */
var WEAP = {
  paloClavos: {                          // tabla de 2x3 con clavos doblados en la punta y trapo amarrado en el mango
    w: 2.0,
    body: function (t, v, L, s) {
      var hw = 1.45; if (Math.abs(v) > hw) return null;
      if (t < 5.5) {                                           // trapo / cinta del mango
        var band = Math.floor(t * 1.4) % 3 === 0;
        return v < -0.5 ? (band ? '#8a8270' : '#a8a08a') : (v > 0.6 ? '#4a463c' : (band ? '#6a6456' : '#8a8270'));
      }
      if (t > L - 0.8) return '#c8a878';                        // testa
      var c = v < -0.55 ? WOG[4] : (v > 0.6 ? WOG[1] : WOG[3]);
      if (((t * 1.3 + v * 2.5) | 0) % 7 === 0 && Math.abs(v) < 0.9) c = WOG[2];      // veta
      if (t > L * 0.55 && ((t * 2) | 0) % 5 === 0 && v > 0) c = mix(c, RUS[2], 0.5); // oxido de los clavos chorreado
      return c;
    },
    /* clavos: [t/L, lado(+1 arriba-izq, -1 abajo-der), largo, doblez(+1 hacia la punta)] */
    nails: [[0.62, -1, 3, 1], [0.70, 1, 3, -1], [0.80, -1, 2.6, -1], [0.88, 1, 3, 1], [0.95, -1, 2.2, 1]]
  },
  fierro: {                              // fierro corrugado oxidado con cinta aislante en el mango
    w: 1.0,
    body: function (t, v, L, s) {
      var hw = 0.95; if (Math.abs(v) > hw + (((t * 1.0) | 0) % 2 === 0 ? 0.25 : 0)) return null;
      if (t < 7) {                                             // cinta negra con vuelta de cinta azul gastada
        var b = t > 5.6;
        return v < -0.3 ? (b ? '#5a6e8a' : '#3a3a44') : (b ? '#3c4a60' : '#1e1e24');
      }
      if (t > L - 0.6) return MET[3];
      var rib = ((t * 1.0) | 0) % 2 === 0;
      var base = (((t * 0.37) | 0) % 3 === 1) ? RUS : (((t * 0.37) | 0) % 3 === 2 ? [RUS[0], RUS[1], MET[2], RUS[3], MET[3]] : RUS);
      return v < -0.3 ? (rib ? base[4] : base[3]) : (rib ? base[2] : base[1]);
    }
  },
  machete: {                             // machete de chacra: mango de madera con dos remaches, hoja ancha que se curva en la punta
    w: 2.4,
    body: function (t, v, L, s) {
      var hL = 6;
      if (t < hL) {                                            // mango
        if (Math.abs(v) > 1.1) return null;
        if (Math.abs(t - 1.8) < 0.5 || Math.abs(t - 4.3) < 0.5) return Math.abs(v) < 0.5 ? MET[4] : WOO[1];   // remaches
        return v < -0.3 ? WOO[3] : (v > 0.5 ? WOO[1] : WOO[2]);
      }
      if (t < hL + 0.9) return Math.abs(v) < 1.4 ? MET[1] : null;   // virola
      var k = (t - hL) / (L - hL);                             // 0 en la virola, 1 en la punta
      var top = -0.9 - k * 0.6;                                // lomo (recto, apenas sube)
      var bot = 0.9 + Math.sin(Math.min(1, k * 1.25) * Math.PI * 0.62) * 1.5;   // filo: panza que crece hacia la punta
      if (k > 0.82) { var q = (k - 0.82) / 0.18; bot -= q * q * 3.2; top -= q * 0.4; }   // punta curva hacia el lomo
      if (v < top || v > bot) return null;
      if (v < top + 0.75) return MET[1];                       // lomo oscuro
      if (v > bot - 0.75) return MET[4];                       // filo afilado (brilla)
      if ((((t * 3.1) | 0) % 7 === 0) && v > 0) return RUS[2]; // pecas de oxido
      return v < (top + bot) / 2 ? MET[3] : MET[2];
    }
  },
  comba: {                               // comba: mango largo de madera y cabeza de fierro gorda y despostillada
    w: 1.2,
    body: function (t, v, L, s) {
      if (Math.abs(v) > 1.05) return null;
      if (t > L - 1) return null;                              // la cabeza tapa la punta
      if (t < 4.5) return v < -0.2 ? '#6a5a48' : '#3a3028';   // agarre sucio, gastado por la mano
      return v < -0.2 ? WOO[4] : (v > 0.45 ? WOO[1] : WOO[3]);
    },
    head: { len: 9, wid: 5.2 }
  }
};

/* dibuja el arma en g a lo largo de (x0,y0)->(x1,y1); s = escala (1 prop / icono chico, 2 icono grande) */
function drawWeapon(g, id, x0, y0, x1, y1, s) {
  var W = WEAP[id], dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy), ux = dx / L, uy = dy / L;
  stick(g, x0, y0, x1, y1, (W.w + 3) * s, function (t, v, LL) { return W.body(t / s, v / s, LL / s, s); });
  var nx = uy, ny = -ux;                                     // normal hacia arriba-izquierda (para ir arriba-derecha)
  if (id === 'paloClavos') {
    W.nails.forEach(function (n) {
      var t = n[0] * L, bx = x0 + ux * t, by = y0 + uy * t, side = n[1], len = n[2] * s, i;
      var sx = bx + nx * side * 1.2 * s, sy = by + ny * side * 1.2 * s;                 // sale del canto
      var ex = sx + nx * side * len * 0.7 + ux * n[3] * len * 0.25, ey = sy + ny * side * len * 0.7 + uy * n[3] * len * 0.25;
      var fx = ex + ux * n[3] * len * 0.55, fy = ey + uy * n[3] * len * 0.55;           // doblado
      for (i = 0; i <= 8; i++) { var q = i / 8; g.set(sx + (ex - sx) * q, sy + (ey - sy) * q, side > 0 ? MET[4] : MET[2]); }
      for (i = 0; i <= 6; i++) { var r = i / 6; g.set(ex + (fx - ex) * r, ey + (fy - ey) * r, i === 6 ? RUS[3] : MET[3]); }
      g.set(bx - nx * side * 0.1 * s, by - ny * side * 0.1 * s, MET[0]);                // cabeza del clavo en la tabla
    });
  }
  if (id === 'comba') {
    var H = W.head, cx = x1 - ux * 2.2 * s, cy = y1 - uy * 2.2 * s;                    // centro de la cabeza
    var hl = H.len * s / 2, hw = H.wid * s / 2;
    // la cabeza es perpendicular al mango: su eje largo va por la normal
    fill(g, cx - hl - hw - 2, cy - hl - hw - 2, cx + hl + hw + 2, cy + hl + hw + 2, function (x, y) {
      var px = x - cx, py = y - cy, a = px * nx + py * ny, b = px * ux + py * uy;     // a: a lo largo de la cabeza (+ arriba-izq), b: a lo largo del mango
      if (Math.abs(a) > hl || Math.abs(b) > hw) return null;
      var ea = hl - Math.abs(a), eb = hw - Math.abs(b);
      if (ea < 0.6 * s && eb < 0.9 * s) return null;                                   // esquinas romas
      if (ea < 1.0 * s) return a > 0 ? MET[4] : MET[1];                                // caras de golpe (la de arriba con luz)
      if (b > hw - 1.1 * s) return MET[3];                                             // canto de arriba (mira a la luz)
      if (b < -hw + 1.0 * s) return MET[0];                                            // canto de abajo
      if (s > 1 && ((Math.round(a * 2.3 + b) % 9) === 0)) return MET[1];               // golpes
      return (((a + 20) / (2 * s)) | 0) % 4 === 1 && b < 0 ? RUS[2] : MET[2];
    });
  }
}

/* ============================ ICONOS DE MOCHILA ============================ */
var ICONS = {
  pilas: function (d, s) {                                      // dos pilas AA genericas, una franja amarilla y negra
    function pila(x0, y0, h, sh) {
      var w = 3.2;
      d.F(function (X, Y) {
        var tx = (X - x0) / w, ty = (Y - y0) / h;
        if (tx < 0 || tx > 1 || ty < 0 || ty > 1) return null;
        if (ty < 0.08) return (tx > 0.3 && tx < 0.7) ? (tx < 0.5 ? MET[4] : MET[3]) : null;   // borne +
        var r;
        if (ty > 0.94) r = MET;                                                              // fondo plateado
        else if (ty > 0.18 && ty < 0.46) r = YEL;                                            // la franja amarilla
        else r = RUB;
        var col = tx < 0.3 ? r[4] : (tx > 0.72 ? r[1] : r[3]);
        if (r === RUB) col = tx < 0.3 ? RUB[4] : (tx > 0.72 ? RUB[1] : RUB[2]);
        if (ty < 0.18 && ty > 0.08) col = tx < 0.3 ? MET[4] : (tx > 0.72 ? MET[1] : MET[3]);   // tapa de arriba
        return col;
      });
      if (s === 2) { d.px(x0 + 1.2, y0 + h * 0.62, '#8a8a96'); d.px(x0 + 1.2, y0 + h * 0.72, '#8a8a96'); d.R(x0 + 0.8, y0 + h * 0.67, 1.0, 0.3, '#8a8a96'); }   // signo +
      if (sh) d.px(x0 + 2.2, y0 + h * 0.8, '#4a4038');           // suciedad
    }
    pila(0.8, 1.6, 8.4, true);
    pila(5.4, 0.6, 8.4, false);
    d.px(6.0, 4.6, '#8a6a20');                                   // raspon en la franja
  },
  linterna: function (d, s) {                                   // linterna vieja: cuerpo de plastico rojo desteñido, cabeza de lata abollada, vidrio con brillo
    d.st(1.2, 8.8, 6.3, 3.7, 2.2, function (t, v, L) {          // cuerpo
      if (Math.abs(v) > 1.3) return null;
      if (t < 0.7) return RED[1];                                // tapa de atras
      if (Math.abs(t - L * 0.55) < 0.55 && Math.abs(v) < 0.8) return v < 0 ? '#2a2a30' : '#141216';   // boton
      if (Math.abs(t - L * 0.25) < 0.3) return RED[1];           // estria
      return v < -0.4 ? RED[4] : (v > 0.6 ? RED[1] : RED[3]);
    });
    d.st(5.6, 4.4, 8.4, 1.6, 3.2, function (t, v, L) {          // cabeza de lata, se ensancha
      var hw = 1.4 + t / L * 1.0; if (Math.abs(v) > hw) return null;
      if (t > L - 0.6) return null;
      var c = v < -hw * 0.3 ? MET[4] : (v > hw * 0.45 ? MET[1] : MET[3]);
      if (Math.abs(t - L * 0.5) < 0.35 && v < 0) c = MET[1];     // abolladura
      return c;
    });
    d.st(8.0, 2.0, 8.9, 1.1, 3.0, function (t, v) {             // vidrio (cara de la linterna)
      if (Math.abs(v) > 2.2) return null;
      return v < -0.7 ? '#fff6c8' : (v < 0.6 ? '#e8d890' : '#a89a60');
    });
    d.px(8.0, 1.6, '#ffffff');                                   // brillo del lente
    if (s === 2) { d.px(8.3, 1.3, '#ffffff'); d.px(6.4, 3.2, MET[0]); d.px(2.6, 7.0, RED[4]); d.px(4.8, 6.4, '#5a3a34'); }
  },
  cascoObra: function (d, s) {                                  // casco de obra amarillo, rayado y con pintura saltada
    d.F(function (X, Y) {                                        // ala (se ve por delante, abajo)
      var dx = (X - 5) / 4.9, dy = (Y - 8.0) / 1.5; if (dx * dx + dy * dy > 1) return null;
      return dy > 0.3 ? YEL[1] : (dx < -0.2 ? YEL[3] : YEL[2]);
    });
    d.F(function (X, Y) {                                        // copa
      var dx = (X - 5) / 3.9, dy = (Y - 6.6) / 5.0; if (Y > 7.8 || dx * dx + dy * dy > 1) return null;
      var lit = -(dx * 0.7 + dy * 0.7);
      var c = lit > 0.45 ? YEL[4] : (lit > -0.05 ? YEL[3] : (lit > -0.55 ? YEL[2] : YEL[1]));
      if (Math.abs(X - 5.2) < 0.45 && Y < 7.4) c = lit > 0.2 ? YEL[4] : YEL[3];            // nervio del medio
      if (Y > 7.1) c = YEL[1];                                                             // banda de abajo
      return c;
    });
    d.px(3.2, 4.4, '#8a8478'); d.px(6.8, 5.6, '#8a8478'); d.px(7.4, 6.4, YEL[0]);           // rayones
    if (s === 2) { d.L(2.6, 5.6, 3.6, 5.0, '#a89a7a'); d.px(6.2, 3.4, '#a89a7a'); d.px(4.0, 6.8, YEL[0]); d.px(8.4, 8.0, '#6a5a3a'); d.px(1.4, 8.0, YEL[4]); }
  },
  cascoMoto: function (d, s) {                                  // casco de moto integral, mica rajada y parchada con cinta gris
    d.blob(5.0, 5.0, 4.2, 4.2, ['#1e2430', '#2e3848', '#40506a', '#5a6c86', '#7a8ca0']);
    d.F(function (X, Y) {                                        // mica ahumada (mira a la izquierda)
      var dx = (X - 3.6) / 3.2, dy = (Y - 5.0) / 1.9; if (dx * dx + dy * dy > 1 || X > 6.6) return null;
      return (dy < -0.3 && dx < 0) ? '#4a5866' : '#1a1e26';
    });
    d.R(0.8, 7.0, 3.6, 1.4, '#2a3040'); d.R(0.8, 7.0, 3.6, 0.5, '#4a5870');                  // mentonera
    d.L(1.4, 3.8, 3.4, 6.0, '#a8b4b8'); d.px(2.6, 4.6, '#d8e0e0');                           // rajadura
    d.st(1.0, 6.2, 4.4, 3.2, 1.2, function (t, v) { return Math.abs(v) < 0.65 ? (v < 0 ? '#c4c0b0' : '#9a968a') : null; });   // cinta gris en cruz
    d.px(6.6, 2.2, '#9aacbe'); d.px(5.6, 1.6, '#9aacbe');                                    // brillo
    if (s === 2) { d.px(7.6, 6.0, '#141a24'); d.px(8.0, 4.4, '#5a6c86'); d.px(6.8, 8.0, '#141a24'); d.L(7.0, 3.0, 8.2, 4.4, '#1e2430'); }
  },
  chalecoCarton: function (d, s) {                              // chaleco de carton corrugado sujeto con cinta de embalaje
    vestShape(d, function (X, Y, lit) {
      var c = lit > 0.3 ? CAR[4] : (lit > -0.3 ? CAR[3] : CAR[2]);
      if (s === 2 && ((X * 2 | 0) % 3 === 0) && Y > 8.6) c = CAR[1];                       // canto corrugado
      if (Math.abs(Y - 3.6) < 0.55 || Math.abs(Y - 6.9) < 0.55) c = (lit > 0 ? TAP[3] : TAP[2]);   // cinta de embalaje
      if (Math.abs(Y - 3.6) < 0.55 && (X | 0) === 6) c = TAP[1];
      return c;
    });
    d.px(2.6, 5.4, CAR[1]); d.px(7.6, 8.2, CAR[1]);
    if (s === 2) { d.px(3.2, 8.4, CAR[0]); d.px(8.0, 5.2, '#6a5a4a'); d.L(2.4, 5.0, 3.4, 5.8, CAR[1]); }
  },
  chalecoLlanta: function (d, s) {                              // chaleco de tiras de llanta negras con correas
    vestShape(d, function (X, Y, lit) {
      var row = Math.floor((Y - 1.0) / 1.7), inRow = ((Y - 1.0) / 1.7) % 1;
      if (inRow > 0.82 && Y > 2.5) return RUB[0];                                          // junta entre tiras
      var c = lit > 0.3 ? RUB[4] : (lit > -0.3 ? RUB[3] : RUB[2]);
      if (inRow < 0.4 && (Math.floor(X * 1.5 + row) % 2 === 0)) c = RUB[1];                // cocada de la llanta
      return c;
    });
    d.R(1.4, 5.2, 7.2, 0.6, '#5a5a40'); d.R(1.4, 5.2, 7.2, 0.3, '#7a7a58');                  // correa
    d.R(4.4, 4.8, 1.2, 1.4, MET[3]); d.px(4.6, 5.0, MET[4]);                                 // hebilla
    if (s === 2) { d.px(2.6, 7.6, RUB[4]); d.px(7.0, 3.0, RUB[4]); d.px(5.8, 8.6, '#7a7a58'); }
  },
  petoLata: function (d, s) {                                   // peto de latas de pintura aplanadas, remachadas
    d.R(2.2, 0.6, 1.2, 1.6, '#3a3028'); d.R(6.6, 0.6, 1.2, 1.6, '#3a3028');                  // correas de los hombros
    d.F(function (X, Y) {
      if (Y < 1.6 || Y > 9.8 || X < 1.2 || X > 8.8) return null;
      if (Y < 3.0 && Math.abs(X - 5) < 1.6 - (Y - 1.6) * 0.3) return null;                 // escote
      if (Y > 8.4 && Math.abs(X - 5) > 3.8 - (Y - 8.4) * 1.6) return null;                 // esquinas de abajo
      var right = X > 5.0, low = Y > 5.6, c;
      var lit = -((X - 5) / 4 * 0.6 + (Y - 5.5) / 4.5 * 0.8);
      var P = GAL;
      if (!right && low) P = ['#5a3a34', '#7a4a40', '#9a6050', '#b0786a', '#c89484'];       // lata con pintura roja desteñida
      if (right && !low) P = ['#7a7468', '#9a948a', '#b8b2a2', '#d0cab8', '#e4ddcb'];        // lata con resto de pintura crema
      c = lit > 0.35 ? P[4] : (lit > -0.2 ? P[3] : P[2]);
      if (Math.abs(X - 5.0) < 0.3 || Math.abs(Y - 5.6) < 0.25) c = GAL[1];                 // costuras
      return c;
    });
    [[1.8, 2.4], [8.0, 2.4], [4.4, 5.0], [5.6, 6.2], [1.8, 8.4], [8.0, 8.4], [4.4, 8.8]].forEach(function (p) { d.px(p[0], p[1], GAL[4]); });   // remaches
    d.px(2.6, 6.4, RUS[2]); d.px(7.6, 4.4, RUS[2]); d.px(6.6, 9.0, RUS[1]);
    if (s === 2) { d.px(3.2, 7.4, '#d8d0c0'); d.L(6.2, 3.4, 7.8, 3.4, '#8a8478'); d.px(2.8, 3.6, GAL[1]); d.px(7.0, 7.6, RUS[3]); d.px(7.1, 8.0, RUS[2]); }
  },
  rodilleras: function (d, s) {                                 // dos rodilleras cortadas de llanta, con tiras de jebe para amarrar
    function pad(cx, cy) {
      d.R(cx - 2.8, cy - 0.6, 5.6, 1.0, '#7a6a52'); d.R(cx - 2.8, cy - 0.6, 5.6, 0.45, '#a08c6c');   // tira de jebe de camara para amarrar
      d.F(function (X, Y) {
        var dx = (X - cx) / 2.1, dy = (Y - cy) / 3.4; if (Math.pow(Math.abs(dx), 2.6) + Math.pow(Math.abs(dy), 2.6) > 1) return null;
        var lit = -(dx * 0.6 + dy * 0.8), c = lit > 0.4 ? RUB[4] : (lit > -0.2 ? RUB[3] : RUB[2]);
        if (dx * dx + (dy + 0.15) * (dy + 0.15) < 0.22) c = lit > 0.1 ? RUB[4] : RUB[3];          // la cazoleta de la rodilla
        else if (dx * dx + dy * dy > 0.62) c = lit > 0.2 ? RUB[3] : RUB[1];                        // canto
        else if (Math.abs(((Y - cy + 10) * 0.8) % 1 - 0.5) < 0.12) c = RUB[1];                      // ranuras de la cocada
        return c;
      });
    }
    pad(2.8, 5.6);
    pad(7.2, 4.8);
    if (s === 2) { d.px(2.0, 3.6, '#7a7a88'); d.px(6.4, 2.8, '#7a7a88'); }
  },
  canilleras: function (d, s) {                                 // canilleras de lata doblada con ligas de jebe
    function guard(x0, y0) {
      d.F(function (X, Y) {
        var ty = (Y - y0) / 8.0, hw = 1.5 - Math.max(0, ty - 0.6) * 1.2, cx = x0 + 1.5;
        if (ty < 0 || ty > 1 || Math.abs(X - cx) > hw) return null;
        if (ty < 0.06 && Math.abs(X - cx) > hw - 0.5) return null;
        var u = (X - cx) / hw;
        var c = u < -0.35 ? GAL[4] : (u < 0.1 ? GAL[3] : (u < 0.6 ? GAL[2] : GAL[1]));
        if (Math.abs(ty - 0.5) < 0.04 && u > -0.2) c = GAL[1];                              // abolladura
        return c;
      });
      d.R(x0 - 0.4, y0 + 1.4, 3.8, 0.8, RUB[1]); d.R(x0 - 0.4, y0 + 1.4, 3.8, 0.3, RUB[3]);   // liga de arriba
      d.R(x0 - 0.2, y0 + 5.8, 3.4, 0.8, RUB[1]); d.R(x0 - 0.2, y0 + 5.8, 3.4, 0.3, RUB[3]);   // liga de abajo
      d.px(x0 + 1.4, y0 + 3.8, RUS[2]);
    }
    guard(1.2, 1.8);
    guard(5.6, 0.8);
    if (s === 2) { d.px(2.0, 8.2, RUS[1]); d.px(6.6, 3.6, GAL[4]); d.px(7.4, 7.2, RUS[3]); }
  },
  paloClavos: function (d, s, g) { drawWeapon(g, 'paloClavos', s * (1 + 0.6), s * (1 + 9.4), s * (1 + 9.4), s * (1 + 0.6), s * 0.55); },
  fierro:     function (d, s, g) { drawWeapon(g, 'fierro', s * (1 + 0.4), s * (1 + 9.6), s * (1 + 9.6), s * (1 + 0.4), s * 0.5); },
  machete:    function (d, s, g) { drawWeapon(g, 'machete', s * (1 + 0.4), s * (1 + 9.6), s * (1 + 9.6), s * (1 + 0.4), s * 0.55); },
  comba:      function (d, s, g) { drawWeapon(g, 'comba', s * (1 + 0.4), s * (1 + 9.6), s * (1 + 8.4), s * (1 + 1.6), s * 0.62); }
};
/* silueta de chaleco (de frente): tirantes, sisas, escote en V y abertura al medio; fn(X, Y, lit) -> color */
function vestShape(d, fn) {
  d.F(function (X, Y) {
    if (Y < 0.6 || Y > 9.6) return null;
    var out = Y < 4.6 ? 1.9 - Math.max(0, Y - 2.4) * 0.32 : 1.2;                           // borde de afuera: tirante y sisa
    if (X < out || X > 10 - out) return null;
    if (Y > 9.0 && (X < 1.6 || X > 8.4)) return null;
    var neck = Y < 5.0 ? 0.3 + (5.0 - Y) * 0.38 : 0;                                       // escote en V: se ve la espalda por dentro
    if (Math.abs(X - 5) < neck) return Y > 1.4 ? (fn(X, Y, -0.9) && '#2a2420') : null;
    var lit = -((X - 5) / 4 * 0.5 + (Y - 5) / 4.5 * 0.8);
    if (Y >= 5.0 && Math.abs(X - 5) < 0.3) return '#2a221c';                              // abertura del medio
    return fn(X, Y, lit);
  });
}
/* Los iconos grandes de armas usan la misma pieza con mas detalle: el stick va en px reales (s ya incluido), y la escala de detalle es s*k. */
safe('items', function () {
  S.items = S.items || {};
  Object.keys(ICONS).forEach(function (id) {
    safe('item ' + id, function () { if (free(S.items, id)) { S.items[id] = mkIcon(ICONS[id]); V.keys.items.push(id); } });
  });
});

/* ============================ ARMAS: PROPS (piso y mano) ============================ */
/* lienzo cuadrado; mango abajo-izquierda en (m, n-1-m) y punta en (n-1-m, m). ancla = agarre: a 'grip' px del pomo, sobre el eje. */
function weaponProp(id, n, m, grip) {
  var g = new Gx(n, n), x0 = m, y0 = n - m, x1 = n - m, y1 = m;
  drawWeapon(g, id, x0, y0, x1, y1, 1);
  g.outline(K);
  var L = Math.sqrt(2) * (x1 - x0), gx = Math.floor(x0 + grip / Math.SQRT2), gy = Math.floor(y0 - grip / Math.SQRT2);
  var c = mkC(g, gx, gy); c.fw = 0; c.fh = 0; c.len = Math.round(L); c.ang = -Math.PI / 4;
  return c;
}
safe('props', function () {
  var P = S.props = S.props || {};
  var defs = { eq_paloClavos: ['paloClavos', 20, 2.6, 3], eq_fierro: ['fierro', 24, 2.2, 3.5], eq_machete: ['machete', 18, 2.6, 3], eq_comba: ['comba', 22, 3.0, 3] };
  Object.keys(defs).forEach(function (k) {
    safe('prop ' + k, function () { if (free(P, k)) { var a = defs[k]; P[k] = weaponProp(a[0], a[1], a[2], a[3]); V.keys.props.push(k); } });
  });
});

/* ============================ MUEBLES DEL CUARTO ============================ */
function finish(g, ax, ay, fw, fh, up, extra) {
  var c = g.toCanvas();
  c.fw = fw; c.fh = fh; c.up = up || 0; c.ax = ax; c.ay = ay;
  if (extra) for (var k in extra) c[k] = extra[k];
  return c;
}
function mueble(w, h, up, fn, extra) {
  var g = new Gx(w * 16, h * 16 + up);
  fn(g, 0, up, w * 16, h * 16);
  return finish(g, w * 8, up + h * 16, w, h, up, extra);
}

/* cilindro parado (de frente): x0, y0 = esquina sup-izq, w x h; tapa elipse arriba */
function drum(g, x0, y0, w, h, P) {
  for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
    var u = x / (w - 1), c = u < 0.22 ? P[4] : (u < 0.5 ? P[3] : (u < 0.8 ? P[2] : P[1]));
    if (y === 2 || y === h - 3) c = u < 0.22 ? P[3] : P[1];                                   // aros
    if (y === 3 || y === h - 2) c = u < 0.5 ? P[4] : P[2];
    g.set(x0 + x, y0 + y, c);
  }
}
/* tablero de planchas gruesas (horizontal): top y0..y0+d-1, canto de 'th' px */
function planks(g, x0, y0, w, d, th, vert) {
  var x, y;
  for (y = 0; y < d; y++) for (x = 0; x < w; x++) {
    var a = vert ? x : y, n = vert ? w : d, pl = Math.floor(a / (n / 3)), c = [WOG[3], WOG[2], WOG[3]][pl % 3];
    if (Math.floor((a + 1) / (n / 3)) !== pl) c = WOG[1];                                     // junta entre tablones
    if (y === 0 || x === 0) c = WOG[4];
    var b = vert ? y : x; if ((b * 5 + pl * 11) % 29 === 0 && a % 2 === 1) c = WOG[2];                // vetas sueltas
    g.set(x0 + x, y0 + y, c);
  }
  for (y = 0; y < th; y++) for (x = 0; x < w; x++) {
    var e = y === 0 ? WOO[3] : (y === th - 1 ? WOO[1] : WOO[2]);
    if (x === w - 1) e = WOO[0];
    if (vert && (x === Math.floor(w / 3) || x === Math.floor(2 * w / 3))) e = WOO[1];
    g.set(x0 + x, y0 + d + y, e);
  }
}

/* ---- MESA DE TRABAJO (2x1, 32x28 up 12 / girada 16x44 up 12) ---- */
function mesaTrabajoH(g) {
  var x, y;
  sombra(g, 16.5, 26, 15.5, 2.0);
  // dos cilindros de patas (despintados, con oxido)
  drum(g, 2, 17, 8, 9, DRUM); drum(g, 22, 17, 8, 9, DRUM);
  g.set(3, 22, RUS[2]); g.set(4, 23, RUS[1]); g.set(8, 20, RUS[3]); g.set(27, 24, RUS[2]); g.set(23, 21, RUS[3]); g.set(28, 19, RUS[1]);
  // abajo, entre los cilindros: un cajon de fruta con chatarra (en la sombra)
  g.rect(11, 20, 10, 6, '#4a3a2c'); g.rect(11, 20, 10, 1, '#6a523a'); g.rect(11, 23, 10, 1, '#3a2c22');
  g.set(13, 19, MET[2]); g.set(14, 19, MET[3]); g.set(18, 19, RUS[2]); g.set(16, 19, MET[1]);
  // tablero: tres tablones gruesos con canto de 3 px
  planks(g, 0, 8, 32, 8, 3, false);
  for (x = 4; x < 30; x += 8) g.set(x, 17, MET[3]);                                            // cabezas de clavos en el canto
  // prensa de banco (izquierda): cuerpo verde viejo, quijadas y la palanca
  g.rect(3, 9, 6, 3, GRN[2]); g.rect(3, 9, 6, 1, GRN[3]); g.rect(8, 9, 1, 3, GRN[1]);           // base
  g.rect(4, 4, 2, 6, GRN[3]); g.set(4, 4, GRN[4]); g.rect(5, 5, 1, 5, GRN[2]);                  // quijada fija
  g.rect(7, 5, 2, 5, GRN[2]); g.set(7, 5, GRN[3]); g.rect(8, 6, 1, 4, GRN[1]);                  // quijada movil
  g.rect(4, 3, 5, 1, MET[3]); g.rect(6, 4, 1, 5, '#1e1e24');                                    // mordazas y la ranura
  g.rect(9, 7, 3, 1, MET[2]); g.set(11, 6, MET[4]); g.set(11, 8, MET[1]); g.rect(12, 5, 1, 5, MET[3]); g.set(12, 5, MET[4]);   // husillo y palanca en T
  // martillo echado
  g.line(10, 14, 16, 11, WOO[3]); g.line(11, 14, 16, 12, WOO[1]);
  g.rect(16, 9, 2, 4, MET[3]); g.set(16, 9, MET[4]); g.set(17, 12, MET[1]); g.rect(18, 10, 1, 2, MET[2]); g.set(15, 9, MET[2]); g.set(15, 8, MET[1]);
  // rollo de alambre
  g.ell(22.5, 11.5, 3.4, 2.2, GAL[1]); g.ell(22.3, 11.3, 3.0, 1.8, GAL[3]); g.ell(22.5, 11.5, 1.6, 0.8, '#3a3430');
  g.set(20, 10, GAL[4]); g.set(21, 10, GAL[4]); g.set(24, 13, GAL[1]); g.line(26, 13, 28, 15, GAL[2]);       // la punta suelta del alambre
  // clavos regados
  [[13, 9], [20, 14], [9, 13], [27, 9], [14, 14]].forEach(function (p) { g.set(p[0], p[1], MET[4]); g.set(p[0] + 1, p[1], MET[1]); });
  // lamparin de lata (mechero de kerosene hecho con una lata de leche)
  g.rect(27, 6, 3, 4, GAL[3]); g.set(27, 6, GAL[4]); g.rect(29, 6, 1, 4, GAL[1]); g.rect(27, 9, 3, 1, GAL[1]);
  g.set(28, 7, '#a8503e'); g.set(28, 8, '#a8503e');                                            // resto de etiqueta
  g.rect(28, 4, 1, 2, '#6a6a6a');                                                              // mecha
  g.set(28, 3, '#ffb14a'); g.set(28, 2, '#ffe7a8'); g.set(27, 3, '#e8602a');                   // llama
  g.outline(K);
  g.set(28, 1, '#ffb14a55');
  sombra(g, 16.5, 26.6, 15, 1.2);
}
function mesaTrabajoV(g) {
  var x, y;                                                                                     // 16 x 44: tablero de lado (largo hacia el fondo)
  sombra(g, 8.5, 42, 7.8, 2.0);
  drum(g, 3, 33, 10, 9, DRUM);                                                                  // el cilindro de adelante (el de atras queda tapado)
  g.set(4, 38, RUS[2]); g.set(11, 36, RUS[3]); g.set(10, 39, RUS[1]);
  planks(g, 1, 9, 14, 22, 3, true);
  g.set(4, 32, MET[3]); g.set(11, 32, MET[3]);
  // prensa al fondo
  g.rect(4, 10, 6, 3, GRN[2]); g.rect(4, 10, 6, 1, GRN[3]); g.rect(9, 10, 1, 3, GRN[1]);
  g.rect(5, 5, 2, 6, GRN[3]); g.set(5, 5, GRN[4]); g.rect(6, 6, 1, 5, GRN[2]);
  g.rect(8, 6, 2, 5, GRN[2]); g.set(8, 6, GRN[3]); g.rect(9, 7, 1, 4, GRN[1]);
  g.rect(5, 4, 5, 1, MET[3]); g.rect(7, 5, 1, 5, '#1e1e24');
  g.rect(10, 8, 3, 1, MET[2]); g.rect(13, 6, 1, 5, MET[3]); g.set(13, 6, MET[4]);
  // martillo
  g.line(4, 23, 9, 17, WOO[3]); g.line(5, 23, 9, 18, WOO[1]);
  g.rect(8, 15, 3, 2, MET[3]); g.set(8, 15, MET[4]); g.set(10, 16, MET[1]); g.set(11, 15, MET[2]);
  // rollo de alambre
  g.ell(9.5, 26.5, 3.2, 2.2, GAL[1]); g.ell(9.3, 26.3, 2.8, 1.8, GAL[3]); g.ell(9.5, 26.5, 1.4, 0.8, '#3a3430'); g.set(8, 25, GAL[4]);
  // clavos
  [[3, 14], [11, 20], [3, 28], [12, 29], [6, 19]].forEach(function (p) { g.set(p[0], p[1], MET[4]); g.set(p[0] + 1, p[1], MET[1]); });
  // lamparin adelante a la izquierda
  g.rect(2, 25, 3, 4, GAL[3]); g.set(2, 25, GAL[4]); g.rect(4, 25, 1, 4, GAL[1]); g.rect(2, 28, 3, 1, GAL[1]); g.set(3, 26, '#a8503e'); g.set(3, 27, '#a8503e');
  g.rect(3, 23, 1, 2, '#6a6a6a'); g.set(3, 22, '#ffb14a'); g.set(3, 21, '#ffe7a8'); g.set(2, 22, '#e8602a');
  g.outline(K);
  g.set(3, 20, '#ffb14a55');
  sombra(g, 8.5, 42.6, 7.5, 1.2);
}

/* ---- BAUL DE FIERRO (2x1, 32x16 / girado 16x32): lamina remachada, la tapa es un capot viejo, candado y oxido ---- */
function baulFierroDraw(vert) {
  return function (g, X, Y, W, H) {
    var x, y, hf = 8, x0 = 1, wd = W - 2, d = vert ? H - hf - 3 : 5, top = vert ? 1 : 2;
    sombra(g, W / 2 + 1, H - 2, W / 2, 2.2);
    // tapa (capot): pintura vieja con un nervio levantado a lo largo y descascarada en partes
    for (y = 0; y < d; y++) for (x = 0; x < wd; x++) {
      var a = vert ? x : y, n = vert ? wd : d, b = vert ? y : x, nb = vert ? d : wd;
      var c = TEAL[3];
      if (vert) c = x < 2 ? TEAL[4] : (x > wd - 3 ? TEAL[1] : TEAL[3]);
      else c = y === 0 ? TEAL[4] : (y >= d - 1 ? TEAL[2] : TEAL[3]);
      var mid = Math.floor(n / 2);
      if (a === mid - 1) c = TEAL[4]; if (a === mid) c = TEAL[1];                                // nervio del capot
      var p1 = (b - nb * 0.7) / (nb * 0.09), q1 = (a - n * 0.3) / (n * 0.28), p2 = (b - nb * 0.2) / (nb * 0.06), q2 = (a - n * 0.75) / (n * 0.22);
      if (p1 * p1 + q1 * q1 < 1) c = (p1 * p1 + q1 * q1 > 0.45) ? MET[2] : RUS[2];             // pintura saltada: lamina y oxido
      else if (p2 * p2 + q2 * q2 < 1) c = MET[3];
      if (x === 0 || y === 0) c = vert ? (y === 0 ? TEAL[4] : c) : (y === 0 ? TEAL[4] : c);
      g.set(x0 + x, top + y, c);
    }
    var fy = top + d;
    g.rect(x0, fy, wd, 1, TEAL[0]);                                                             // canto de la tapa
    // frente: lamina gris, con corrugado vertical y remaches en el borde
    for (y = 1; y < hf; y++) for (x = 0; x < wd; x++) {
      var e = (x % 4 === 0) ? GAL[3] : ((x % 4 === 3) ? GAL[1] : GAL[2]);
      if (x === 0) e = GAL[4]; if (x >= wd - 1) e = GAL[0];
      if (y === hf - 1) e = GAL[1];
      g.set(x0 + x, fy + y, e);
    }
    for (x = 2; x < wd - 1; x += 3) g.set(x0 + x, fy + 1, GAL[4]);                             // remaches de arriba
    for (y = 2; y < hf - 1; y += 2) { g.set(x0 + 1, fy + y, GAL[4]); g.set(x0 + wd - 2, fy + y, MET[1]); }   // remaches de los costados
    // chorreado de oxido bajo los remaches
    [[4, 2, 4], [9, 2, 3], [wd - 5, 2, 5], [Math.floor(wd / 2) + 5, 2, 2]].forEach(function (p) { if (p[0] > 1 && p[0] < wd - 2) for (var k = 0; k < p[2]; k++) g.set(x0 + p[0], fy + p[1] + k, k ? RUS[2] : RUS[3]); });
    // asas laterales (solo en el horizontal) y esquineras
    if (!vert) { g.rect(0, fy + 3, 1, 3, MET[1]); g.rect(W - 1, fy + 3, 1, 3, MET[0]); }
    g.rect(x0, fy + hf - 2, 2, 2, MET[1]); g.rect(x0 + wd - 2, fy + hf - 2, 2, 2, MET[0]);
    // portacandado y candado
    var cx = x0 + Math.floor(wd / 2) - 1;
    g.rect(cx, fy - 1, 3, 3, MET[1]); g.set(cx + 1, fy, MET[0]);                                // aldaba
    g.rect(cx, fy + 2, 3, 1, MET[3]); g.set(cx, fy + 2, MET[4]); g.set(cx + 2, fy + 2, MET[1]); // arco
    g.rect(cx - 1, fy + 3, 5, 4, '#8a7a4a'); g.rect(cx - 1, fy + 3, 5, 1, '#b8a468'); g.set(cx - 1, fy + 4, '#a8945a'); g.rect(cx + 3, fy + 4, 1, 3, '#5a4c2c');   // candado de bronce sucio
    g.set(cx + 1, fy + 5, '#2a2218');                                                           // cerradura
    g.outline(K);
    sombra(g, W / 2 + 1, H - 1, W / 2, 1.3);
  };
}

safe('muebles', function () {
  var B = S.base = S.base || {};
  var M = B.muebles = B.muebles || {};
  function reg(id, c) { if (!free(M, id)) return; c.id = id; M[id] = c; V.keys.muebles.push(id); if (Array.isArray(B.ids) && B.ids.indexOf(id) < 0) B.ids.push(id); }
  safe('mesaTrabajo', function () {
    var g = new Gx(32, 28); mesaTrabajoH(g); reg('mesaTrabajo', finish(g, 16, 28, 2, 1, 12, { luz: { x: 28, y: 2 } }));
    var r = new Gx(16, 44); mesaTrabajoV(r); reg('mesaTrabajo_r', finish(r, 8, 44, 1, 2, 12, { luz: { x: 3, y: 21 } }));
  });
  safe('baulFierro', function () {
    reg('baulFierro', mueble(2, 1, 0, baulFierroDraw(false)));
    reg('baulFierro_r', mueble(1, 2, 0, baulFierroDraw(true)));
  });
});

V.ms = Math.round(((window.performance && performance.now) ? performance.now() : Date.now()) - T0);
})();
