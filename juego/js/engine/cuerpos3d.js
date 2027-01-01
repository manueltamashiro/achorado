/* ACHORADO — js/engine/cuerpos3d.js → ACH.cuerpos3d: CUERPOS EN 3D PARA LA VISTA EN PRIMERA PERSONA. Contrato: PRIMERA-PERSONA.md («Cuerpos 3D»)
 *
 * Pedido 2026-12-04: en primera persona los personajes se veían planos (tarjetas de cara a la cámara). Aquí cada personaje es un
 * MODELO 3D ARTICULADO de cajas con textura de pixel art (el mismo estilo del juego, en volumen): cadera, torso, cabeza, brazo y
 * antebrazo, muslo y canilla, zapatos, pelo, gorros, mochilas, y los vehículos de cada zombi (bici, moto, skate, silla de ruedas,
 * carretilla, muletas). Se ANIMA con el estado de la simulación (no cambia ninguna regla): camina, cojea, se arrastra, galopa en cuatro
 * patas, pedalea, empuja la carretilla; levanta los brazos hacia ti, gira la cabeza para mirarte, se encoge con el golpe, cae de espaldas
 * al morir. Los colores salen de las mismas tablas del arte (ACH.sprites.zlook: atuendos, tonos de piel, pelo) y, donde no hay tabla
 * (los zombis de cada nivel, los vecinos, los jefes), del sprite mismo (se mide el sprite: alto, pelo, piel, ropa, zapatos).
 *
 * Dibujo: rasterizador por software dentro del raycaster de primera.js: mismo búfer de color y la MISMA profundidad por píxel
 * (zb = distancia a lo largo de la mirada), así los modelos se tapan bien con paredes, vehículos, postes y entre ellos. Recorte con el
 * plano cercano, texturas con perspectiva correcta, luz por cara (cielo + sol del noroeste, como el arte), el mapa de luz del mundo y la
 * niebla de primera.js, y un contorno oscuro de pixel art donde cambia la profundidad (silueta y brazos delante del cuerpo).
 *
 * API: ACH.cuerpos3d = { P, begin(cam), forZombie(z, spr), forDog(d, spr), forCat(c), forBird(o), forTitina(t), forTag(o),
 *        draw(inst, light), viewmodel(...), stats() }
 */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};

  var P = {
    on: true,          // false = los personajes vuelven a ser tarjetas planas (también ?cuerpos=0)
    far: 420,          // más lejos que esto (px de mundo): la tarjeta de siempre (ya mide pocos píxeles)
    near: 1.2,         // plano cercano (px de mundo)
    td: 2,             // texels por px de mundo en las texturas de los modelos
    outline: true,     // contorno de pixel art
    maxModels: 48,     // tope de modelos por cuadro (los más cercanos)
    corpses: true      // los zombis muertos caen y quedan tendidos en 3D (en vez de la mancha del piso)
  };
  (function () { var m = /[?&]cuerpos=([01])\b/.exec(location.search || ''); if (m) P.on = m[1] === '1'; })();

  var TAU = Math.PI * 2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function wrapA(a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; }
  function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = (n + (n << 3)) | 0; n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0) / 4294967296; }
  function rng(seed) { var s = (seed | 0) || 1; return function () { s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function strHash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function warnOnce(k, e) { if (!warnOnce[k]) { warnOnce[k] = 1; try { console.warn('[ACHORADO] cuerpos3d: ' + k, e); } catch (x) { /* nada */ } } }

  /* =====================================================================================================
   *  Colores (uint32 ABGR, como el arte) y rampas de 4 pasos [sombra profunda, sombra, base, luz]
   * ===================================================================================================== */
  function C(h) {
    if (typeof h === 'number') return h >>> 0;
    h = String(h || '#808080').replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var v = parseInt(h, 16); return (0xff000000 | ((v & 255) << 16) | (v & 0xff00) | ((v >>> 16) & 255)) >>> 0;
  }
  function rgbC(r, g, b) { return (0xff000000 | (clamp(b | 0, 0, 255) << 16) | (clamp(g | 0, 0, 255) << 8) | clamp(r | 0, 0, 255)) >>> 0; }
  function sh(c, k) {   // k < 1 oscurece, k > 1 aclara hacia el blanco
    var r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255;
    if (k <= 1) return rgbC(r * k, g * k, b * k);
    var t = k - 1; return rgbC(r + (255 - r) * t, g + (255 - g) * t, b + (255 - b) * t);
  }
  function mixC(a, b, t) { return rgbC((a & 255) + ((b & 255) - (a & 255)) * t, ((a >>> 8) & 255) + (((b >>> 8) & 255) - ((a >>> 8) & 255)) * t, ((a >>> 16) & 255) + (((b >>> 16) & 255) - ((a >>> 16) & 255)) * t); }
  function rampOf(c) { c = C(c); return [sh(c, 0.5), sh(c, 0.74), c, sh(c, 1.2)]; }
  function R4(r) {   // rampa de 4 (uint32 o '#hex'), un solo color → rampa
    if (r === undefined || r === null) return null;
    if (Array.isArray(r)) { if (r.length >= 4) return r.slice(0, 4).map(C); if (r.length) return rampOf(r[r.length - 1]); return null; }
    return rampOf(r);
  }
  function lum(c) { return (c & 255) * 0.3 + ((c >>> 8) & 255) * 0.59 + ((c >>> 16) & 255) * 0.11; }
  function cdist(a, b) { var dr = (a & 255) - (b & 255), dg = ((a >>> 8) & 255) - ((b >>> 8) & 255), db = ((a >>> 16) & 255) - ((b >>> 16) & 255); return Math.sqrt(dr * dr + dg * dg + db * db); }
  var K = {   // colores fijos
    eye: C('#eef0d2'), eye2: C('#a8ad8c'), pupil: C('#1a1416'), mouth: C('#241214'), tongue: C('#6a2a2c'), tooth: C('#d8d2b4'),
    blood: [C('#3a1518'), C('#5b1d1d'), C('#7a2a26'), C('#9a3a30')], white: C('#f4f2ea'), black: C('#131015'),
    tire: rampOf('#2a2a32'), metal: R4(['#2e343e', '#555e6a', '#8c949a', '#c8ccc6']), wood: R4(['#4a301c', '#7a5230', '#b88b5e', '#dcb582']),
    skinH: R4(['#5a3420', '#8a5434', '#b87a52', '#d8a07a'])
  };

  /* =====================================================================================================
   *  Texturas de las caras: {w, h, d: Uint32Array}. Pinceles mínimos.
   * ===================================================================================================== */
  function Tx(w, h, c) { w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); var d = new Uint32Array(w * h); d.fill(c >>> 0); return { w: w, h: h, d: d }; }
  function px(t, x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < t.w && y < t.h) t.d[y * t.w + x] = c >>> 0; }
  function rect(t, x, y, w, h, c) {
    var x0 = Math.max(0, Math.round(x)), y0 = Math.max(0, Math.round(y)), x1 = Math.min(t.w, Math.round(x + w)), y1 = Math.min(t.h, Math.round(y + h));
    for (var yy = y0; yy < y1; yy++) for (var xx = x0; xx < x1; xx++) t.d[yy * t.w + xx] = c >>> 0;
  }
  function hline(t, y, c, x0, x1) { rect(t, x0 === undefined ? 0 : x0, y, (x1 === undefined ? t.w : x1) - (x0 === undefined ? 0 : x0), 1, c); }
  function vline(t, x, c, y0, y1) { rect(t, x, y0 === undefined ? 0 : y0, 1, (y1 === undefined ? t.h : y1) - (y0 === undefined ? 0 : y0), c); }
  // grano: texels sueltos a la sombra o a la luz (la textura de tela / piel del pixel art)
  function grain(t, r, seed, amt) {
    var R = rng(seed), n = t.w * t.h;
    for (var i = 0; i < n; i++) { var q = R(); if (q < amt * 0.6) t.d[i] = r[1]; else if (q > 1 - amt * 0.4) t.d[i] = r[3]; }
  }
  // luz arriba, sombra abajo (oclusión horneada)
  function shadeV(t, r, top, bot) {
    if (top) hline(t, 0, r[3]);
    if (bot) { hline(t, t.h - 1, r[1]); if (bot > 1 && t.h > 4) hline(t, t.h - 2, mixC(r[1], r[2], 0.5)); }
  }
  // una caja pintada de un color: 6 caras (orden: +x, −x, +y frente, −y espalda, +z arriba, −z abajo)
  var FW = [1, 1, 0, 0, 0, 0], FH = [2, 2, 2, 2, 1, 1];   // ancho y alto de cada cara: índices de [sx, sy, sz]
  function faceSize(sz, f) { return [sz[FW[f]] * P.td, sz[FH[f]] * P.td]; }
  function solidFaces(sz, r, seed, amt, fn) {
    var out = [];
    for (var f = 0; f < 6; f++) {
      var s = faceSize(sz, f), t = Tx(s[0], s[1], f === 4 ? r[3] : f === 5 ? r[1] : r[2]);
      if (amt) grain(t, r, seed + f * 101, amt);
      if (f < 4) shadeV(t, r, 0, 1);
      if (fn) fn(t, f);
      out.push(t);
    }
    return out;
  }

  /* =====================================================================================================
   *  Esqueleto: matrices 3×4 por columnas [ex(3), ey(3), ez(3), t(3)]
   * ===================================================================================================== */
  function mmul(A, B, o) {
    var a0 = A[0], a1 = A[1], a2 = A[2], a3 = A[3], a4 = A[4], a5 = A[5], a6 = A[6], a7 = A[7], a8 = A[8];
    for (var j = 0; j < 4; j++) {
      var b0 = B[j * 3], b1 = B[j * 3 + 1], b2 = B[j * 3 + 2];
      o[j * 3] = a0 * b0 + a3 * b1 + a6 * b2; o[j * 3 + 1] = a1 * b0 + a4 * b1 + a7 * b2; o[j * 3 + 2] = a2 * b0 + a5 * b1 + a8 * b2;
    }
    o[9] += A[9]; o[10] += A[10]; o[11] += A[11];
    return o;
  }
  // local = T(p) · Rz(yaw) · Rx(pitch) · Ry(roll)
  function local(o, px_, py_, pz_, yaw, pit, rol) {
    var cz = Math.cos(yaw), sz = Math.sin(yaw), cx = Math.cos(pit), sx = Math.sin(pit), cy = Math.cos(rol), sy = Math.sin(rol);
    // Rz·Rx
    var m00 = cz, m01 = -sz * cx, m02 = sz * sx;
    var m10 = sz, m11 = cz * cx, m12 = -cz * sx;
    var m20 = 0, m21 = sx, m22 = cx;
    // ·Ry  (Ry = [[cy,0,sy],[0,1,0],[-sy,0,cy]])
    o[0] = m00 * cy - m02 * sy; o[1] = m10 * cy - m12 * sy; o[2] = m20 * cy - m22 * sy;   // columna x
    o[3] = m01; o[4] = m11; o[5] = m21;                                                     // columna y
    o[6] = m00 * sy + m02 * cy; o[7] = m10 * sy + m12 * cy; o[8] = m20 * sy + m22 * cy;     // columna z
    o[9] = px_; o[10] = py_; o[11] = pz_;
    return o;
  }

  /* Un modelo: bones [{p: padre, x, y, z (pivote en el espacio del padre)}], parts [{b, a:[x0,y0,z0], s:[sx,sy,sz], tx:[6], hide?}] */
  function Model() { this.bones = []; this.parts = []; }
  Model.prototype.bone = function (parent, x, y, z) { this.bones.push({ p: parent, x: x, y: y, z: z }); return this.bones.length - 1; };
  Model.prototype.box = function (b, x0, y0, z0, sx, sy, sz, tx, tag) { var p = { b: b, a: [x0, y0, z0], s: [sx, sy, sz], tx: tx, tag: tag || '' }; this.parts.push(p); return p; };
  // caja de un color con grano
  Model.prototype.cbox = function (b, x0, y0, z0, sx, sy, sz, r, seed, amt, fn, tag) { return this.box(b, x0, y0, z0, sx, sy, sz, solidFaces([sx, sy, sz], r, seed || 1, amt === undefined ? 0.12 : amt, fn), tag); };
  // rueda: dos cajas a 45° alrededor del eje x (un octágono de perfil); el hueso de la rueda gira (pitch)
  Model.prototype.wheel = function (b, x0, w, rad, r) {
    var t = r || K.tire, s = rad * 2, q = rad * 0.83 * 2;
    var hub = function (tt, f) { if (f < 2) { var c = Math.floor(tt.w / 2), m = Math.max(1, Math.round(tt.w * 0.18)); rect(tt, c - m, c - m, m * 2, m * 2, K.metal[2]); px(tt, c - 1, c - 1, K.metal[3]); } };
    this.cbox(b, x0, -q / 2, -rad, w, q, s, t, 7, 0.05, hub);
    this.cbox(b, x0, -rad, -q / 2, w, s, q, t, 8, 0.05, hub);
  };

  /* =====================================================================================================
   *  Rasterizador: cámara de primera.js (lat, dep, h) → pantalla
   * ===================================================================================================== */
  var CAM = null, STAMP = null, stampId = 0, ST = { models: 0, tris: 0, ms: 0 };
  var SUNX = -0.62, SUNY = -0.48, SUNZ = 0.62;   // sol del noroeste, desde arriba (la luz del arte)
  (function () { var l = Math.sqrt(SUNX * SUNX + SUNY * SUNY + SUNZ * SUNZ); SUNX /= l; SUNY /= l; SUNZ /= l; })();
  function begin(cam) {
    CAM = cam;
    var n = cam.RW * cam.RH;
    if (!STAMP || STAMP.length !== n) { STAMP = new Int32Array(n); stampId = 0; }
    ST.models = 0; ST.tris = 0; ST.ms = 0;
  }
  // polígono de trabajo (hasta 8 vértices × [lat, dep, h, u, v])
  var PA = new Float64Array(64), PB = new Float64Array(64), SV = new Float64Array(64);
  var BX0 = 0, BX1 = 0, BY0 = 0, BY1 = 0, RX0 = new Int32Array(0), RX1 = new Int32Array(0);   // y por fila (el contorno recorre solo lo pintado)      // caja de lo pintado por el modelo en curso (para el contorno)
  var CUR = { al: 1, id: 0, kr: 1, kg: 1, kb: 1, fr: 0, fg: 0, fb: 0, fl: 0, zoff: 0, noTest: false };
  function face(V, i0, i1, i2, i3, tex) {
    // V: Float64Array de 8 esquinas × 3 (lat, dep, h); esquinas en orden TL, TR, BR, BL con uv (0,0) (w,0) (w,h) (0,h)
    var n = 4, near = P.near, k, j, tw = tex.w, th = tex.h;
    var idx = [i0, i1, i2, i3], uu = [0, tw, tw, 0], vv = [0, 0, th, th], allIn = true;
    for (k = 0; k < 4; k++) { var b = idx[k] * 3; PA[k * 5] = V[b]; PA[k * 5 + 1] = V[b + 1]; PA[k * 5 + 2] = V[b + 2]; PA[k * 5 + 3] = uu[k]; PA[k * 5 + 4] = vv[k]; if (V[b + 1] < near) allIn = false; }
    var src = PA;
    if (!allIn) {   // recorte contra el plano cercano (Sutherland–Hodgman)
      var m = 0;
      for (k = 0; k < n; k++) {
        var a = k * 5, c = ((k + 1) % n) * 5, da = PA[a + 1] - near, dc = PA[c + 1] - near;
        if (da >= 0) { for (j = 0; j < 5; j++) PB[m * 5 + j] = PA[a + j]; m++; }
        if ((da >= 0) !== (dc >= 0)) { var t = da / (da - dc); for (j = 0; j < 5; j++) PB[m * 5 + j] = PA[a + j] + (PA[c + j] - PA[a + j]) * t; m++; }
      }
      if (m < 3) return;
      n = m; src = PB;
    }
    var RW2 = CAM.RW / 2, f = CAM.focal, hy = CAM.hy, eye = CAM.eye;
    for (k = 0; k < n; k++) {
      var o = k * 5, iz = 1 / src[o + 1];
      SV[k * 5] = RW2 + src[o] * f * iz; SV[k * 5 + 1] = hy + (eye - src[o + 2]) * f * iz;
      SV[k * 5 + 2] = iz; SV[k * 5 + 3] = src[o + 3] * iz; SV[k * 5 + 4] = src[o + 4] * iz;
    }
    for (k = 1; k + 1 < n; k++) tri(0, k * 5, (k + 1) * 5, tex);
  }
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(function (v) { return (v + 0.5) / 16; });
  var EDG = [new Float64Array(4), new Float64Array(4), new Float64Array(4)];
  function tri(a, b, c, tex) {
    var ax = SV[a], ay = SV[a + 1], bx = SV[b], by = SV[b + 1], cx = SV[c], cy = SV[c + 1];
    var area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (area > -1e-6 && area < 1e-6) return;
    if (area < 0) { var tt = b; b = c; c = tt; bx = SV[b]; by = SV[b + 1]; cx = SV[c]; cy = SV[c + 1]; area = -area; }
    var RW = CAM.RW, RH = CAM.RH;
    var minY = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), maxY = Math.min(RH - 1, Math.ceil(Math.max(ay, by, cy) - 0.5) - 1);
    var minX = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), maxX = Math.min(RW - 1, Math.ceil(Math.max(ax, bx, cx) - 0.5) - 1);
    if (maxY < minY || maxX < minX) return;
    ST.tris++;
    // gradientes de 1/z, u/z, v/z
    var ia = 1 / area, e1x = bx - ax, e1y = by - ay, e2x = cx - ax, e2y = cy - ay;
    var za = SV[a + 2], ua = SV[a + 3], va = SV[a + 4];
    var dz1 = SV[b + 2] - za, dz2 = SV[c + 2] - za, du1 = SV[b + 3] - ua, du2 = SV[c + 3] - ua, dv1 = SV[b + 4] - va, dv2 = SV[c + 4] - va;
    var zdx = (dz1 * e2y - dz2 * e1y) * ia, zdy = (dz2 * e1x - dz1 * e2x) * ia;
    var udx = (du1 * e2y - du2 * e1y) * ia, udy = (du2 * e1x - du1 * e2x) * ia;
    var vdx = (dv1 * e2y - dv2 * e1y) * ia, vdy = (dv2 * e1x - dv1 * e2x) * ia;
    // aristas (área > 0: dentro cuando las tres son ≥ 0). E(p) = (q.x-p0.x)(p.y-p0.y) - (q.y-p0.y)(p.x-p0.x)
    var E = EDG; E[0][0] = ax; E[0][1] = ay; E[0][2] = bx; E[0][3] = by; E[1][0] = bx; E[1][1] = by; E[1][2] = cx; E[1][3] = cy; E[2][0] = cx; E[2][1] = cy; E[2][2] = ax; E[2][3] = ay;
    var buf = CAM.buf, zb = CAM.zb, td = tex.d, tw = tex.w, th = tex.h, twm = tw - 0.001, thm = th - 0.001;
    var kr = CUR.kr, kg = CUR.kg, kb = CUR.kb, fr = CUR.fr, fg = CUR.fg, fb = CUR.fb, fl = CUR.fl, ifl = 1 - fl, flw = 255 * fl, id = CUR.id, zoff = CUR.zoff, noTest = CUR.noTest, al = CUR.al;
    for (var y = minY; y <= maxY; y++) {
      var py = y + 0.5, xl = minX, xr = maxX + 1, ok = true;
      for (var e = 0; e < 3; e++) {
        var q = E[e], dX = -(q[3] - q[1]), e0 = (q[2] - q[0]) * (py - q[1]) - (q[3] - q[1]) * (minX + 0.5 - q[0]);
        // E(x) = e0 + dX·(x − minX)
        if (dX > 1e-9) { var xs = minX + Math.ceil(-e0 / dX - 1e-9); if (xs > xl) xl = xs; }
        else if (dX < -1e-9) { var xe = minX + Math.floor(-e0 / dX + 1e-9) + 1; if (xe < xr) xr = xe; }
        else if (e0 < 0) { ok = false; break; }
      }
      if (!ok || xr <= xl) continue;
      if (y < BY0) BY0 = y; if (y > BY1) BY1 = y; if (xl < BX0) BX0 = xl; if (xr - 1 > BX1) BX1 = xr - 1;
      if (xl < RX0[y]) RX0[y] = xl; if (xr - 1 > RX1[y]) RX1[y] = xr - 1;
      var fx = xl + 0.5 - ax, fy = py - ay;
      var iz = za + zdx * fx + zdy * fy, uz = ua + udx * fx + udy * fy, vz = va + vdx * fx + vdy * fy;
      var row = y * RW;
      for (var x = xl; x < xr; x++, iz += zdx, uz += udx, vz += vdx) {
        var i = row + x, dep = 1 / iz, zd = dep * zoff + (zoff ? 0 : dep);
        if (!noTest && zb[i] <= zd) continue;
        if (al < 1 && BAYER[((y & 3) << 2) | (x & 3)] >= al) continue;   // se desvanece: tramado ordenado
        var u = uz * dep, v = vz * dep;
        if (u < 0) u = 0; else if (u > twm) u = twm;
        if (v < 0) v = 0; else if (v > thm) v = thm;
        var col = td[(v | 0) * tw + (u | 0)];
        if ((col >>> 24) < 128) continue;
        var r = (col & 255) * kr + fr, g = ((col >>> 8) & 255) * kg + fg, bb = ((col >>> 16) & 255) * kb + fb;
        if (fl > 0) { r = r * ifl + flw; g = g * ifl + flw; bb = bb * ifl + flw; }
        buf[i] = 0xff000000 | ((bb > 255 ? 255 : bb) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r);
        zb[i] = zd; STAMP[i] = id;
      }
    }
  }
  // contorno de pixel art: donde el vecino (a o px) está bastante más lejos o no es del modelo
  function outline(id, o, darkK) {
    if (BX1 < BX0) return;
    var RW = CAM.RW, RH = CAM.RH, buf = CAM.buf, zb = CAM.zb;
    for (var y = BY0; y <= BY1; y++) {
      var row = y * RW, xa = RX0[y], xb = RX1[y];
      for (var x = xa; x <= xb; x++) {
        var i = row + x; if (STAMP[i] !== id) continue;
        var d = zb[i], thr = d * 0.05 + 1.6, edge = false, n;
        if (x - o < 0 || x + o >= RW || y - o < 0 || y + o >= RH) edge = true;
        else {
          n = i - o; if (STAMP[n] !== id ? zb[n] > d + 2 : zb[n] > d + thr) edge = true;
          else { n = i + o; if (STAMP[n] !== id ? zb[n] > d + 2 : zb[n] > d + thr) edge = true;
          else { n = i - o * RW; if (STAMP[n] !== id ? zb[n] > d + 2 : zb[n] > d + thr) edge = true;
          else { n = i + o * RW; if (STAMP[n] !== id ? zb[n] > d + 2 : zb[n] > d + thr) edge = true; } } }
        }
        if (edge) { var c = buf[i]; buf[i] = 0xff000000 | ((((c >>> 16) & 255) * darkK + 6) << 16) | ((((c >>> 8) & 255) * darkK + 4) << 8) | (((c & 255) * darkK + 7) | 0); }
      }
    }
  }

  /* Dibuja una instancia: {model, pose: Float32Array(bones × 6: yaw, pitch, roll, dx, dy, dz), x, y, z, yaw, scale, flash, alpha?}
     light = [r, g, b] del mapa de luz de primera.js en ese punto. opts.view: espacio de cámara (la mano de Alexander) */
  var BM = [], TMP = new Float64Array(12), VV = new Float64Array(24), ROOT = new Float64Array(12);
  var FACES = [[5, 7, 3, 1], [6, 4, 0, 2], [7, 6, 2, 3], [4, 5, 1, 0], [6, 7, 5, 4], [0, 1, 3, 2]];
  var FN = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  function draw(inst, light, opts) {
    var M = inst.model, cam = CAM; if (!M || !cam) return false;
    var t0 = performance.now();
    var nb = M.bones.length, pose = inst.pose, s = inst.scale || 1, i, k;
    while (BM.length < nb) BM.push(new Float64Array(12));
    // raíz: modelo → cámara
    if (opts && opts.view) {   // ya en espacio de cámara: x = lat, y = dep, z = h
      var vr = opts.view; for (i = 0; i < 12; i++) ROOT[i] = vr[i];
    } else {
      var ca = Math.cos(inst.yaw), sa = Math.sin(inst.yaw), cY = cam.cosY, sY = cam.sinY;
      var rx = -sa, ry = ca, fx = ca, fy = sa, ox = inst.x - cam.px, oy = inst.y - cam.py;
      ROOT[0] = (-rx * sY + ry * cY) * s; ROOT[1] = (rx * cY + ry * sY) * s; ROOT[2] = 0;
      ROOT[3] = (-fx * sY + fy * cY) * s; ROOT[4] = (fx * cY + fy * sY) * s; ROOT[5] = 0;
      ROOT[6] = 0; ROOT[7] = 0; ROOT[8] = s;
      ROOT[9] = -ox * sY + oy * cY; ROOT[10] = ox * cY + oy * sY; ROOT[11] = inst.z || 0;
    }
    for (i = 0; i < nb; i++) {
      var bn = M.bones[i], o = i * 6;
      local(TMP, bn.x + pose[o + 3], bn.y + pose[o + 4], bn.z + pose[o + 5], pose[o], pose[o + 1], pose[o + 2]);
      mmul(bn.p < 0 ? ROOT : BM[bn.p], TMP, BM[i]);
    }
    // luz y niebla de la instancia (profundidad del centro)
    var dep0 = ROOT[10], fogK = opts && opts.view ? 0 : clamp((dep0 - cam.fogN) / cam.fogSpan, 0, cam.fogMax);
    var Lr = light ? light[0] : 0.9, Lg = light ? light[1] : 0.9, Lb = light ? light[2] : 0.9;
    stampId++; if (stampId > 2e9) { stampId = 1; STAMP.fill(0); }
    CUR.id = stampId; CUR.fl = inst.flash || 0; CUR.al = inst.alpha === undefined ? 1 : clamp(inst.alpha, 0, 1); CUR.zoff = opts && opts.view ? 0.001 : 0; CUR.noTest = false;
    BX0 = 1e9; BX1 = -1; BY0 = 1e9; BY1 = -1;
    if (RX0.length !== cam.RH) { RX0 = new Int32Array(cam.RH); RX1 = new Int32Array(cam.RH); } RX0.fill(1e9); RX1.fill(-1);
    var cY2 = cam.cosY, sY2 = cam.sinY, eye = cam.eye, inv = 1 / s;
    for (var pi = 0; pi < M.parts.length; pi++) {
      var pt = M.parts[pi]; if (pt.hide || (inst.hide && inst.hide[pt.tag])) continue;
      var B = BM[pt.b], a = pt.a, sz = pt.s, x0 = a[0], y0 = a[1], z0 = a[2], x1 = x0 + sz[0], y1 = y0 + sz[1], z1 = z0 + sz[2];
      for (k = 0; k < 8; k++) {
        var lx = k & 1 ? x1 : x0, ly = k & 2 ? y1 : y0, lz = k & 4 ? z1 : z0;
        VV[k * 3] = B[0] * lx + B[3] * ly + B[6] * lz + B[9];
        VV[k * 3 + 1] = B[1] * lx + B[4] * ly + B[7] * lz + B[10];
        VV[k * 3 + 2] = B[2] * lx + B[5] * ly + B[8] * lz + B[11];
      }
      var maxDep = Math.max(VV[1], VV[4], VV[7], VV[10], VV[13], VV[16], VV[19], VV[22]);
      if (maxDep < P.near) continue;
      for (var f = 0; f < 6; f++) {
        var fn = FN[f], nx = (B[0] * fn[0] + B[3] * fn[1] + B[6] * fn[2]) * inv, ny = (B[1] * fn[0] + B[4] * fn[1] + B[7] * fn[2]) * inv, nz = (B[2] * fn[0] + B[5] * fn[1] + B[8] * fn[2]) * inv;
        var FC = FACES[f], c0 = FC[0] * 3, c2 = FC[2] * 3;
        var mx = (VV[c0] + VV[c2]) * 0.5, my = (VV[c0 + 1] + VV[c2 + 1]) * 0.5, mz = (VV[c0 + 2] + VV[c2 + 2]) * 0.5 - eye;
        if (nx * mx + ny * my + nz * mz >= 0) continue;   // de espaldas a la cámara
        // luz de la cara: normal al mundo (x, y del suelo, z arriba)
        var wx = -nx * sY2 + ny * cY2, wy = nx * cY2 + ny * sY2;
        if (opts && opts.view) { wx = nx; wy = ny; }
        var sun = wx * SUNX + wy * SUNY + nz * SUNZ, kf = 0.6 + 0.28 * (nz > 0 ? nz : 0) + 0.3 * (sun > 0 ? sun : 0) - 0.14 * (nz < 0 ? -nz : 0);
        var ik = 1 - fogK;
        CUR.kr = Lr * kf * ik; CUR.kg = Lg * kf * ik; CUR.kb = Lb * kf * ik;
        CUR.fr = cam.fogR * fogK; CUR.fg = cam.fogG * fogK; CUR.fb = cam.fogB * fogK;
        face(VV, FC[0], FC[1], FC[2], FC[3], pt.tx[f]);
      }
    }
    if (P.outline && BX1 >= BX0) {
      var hpx = BY1 - BY0, o = hpx > 70 ? Math.max(1, Math.round(cam.q * 0.75)) : 1;
      outline(stampId, o, opts && opts.view ? 0.4 : 0.3);
    }
    ST.models++; ST.ms += performance.now() - t0;
    inst.sx0 = BX0; inst.sx1 = BX1; inst.sy0 = BY0; inst.sy1 = BY1;
    return BX1 >= BX0;
  }

  /* =====================================================================================================
   *  HUMANOIDE. look = {
   *    H (alto), head, torso, hip, ua, fa, tw (ancho torso), td (fondo), fat, thin, hunch, belly,
   *    skin, hair:{s, c}, top, slv ('long'|'short'|'none'), slvR, bot, legs ('long'|'short'), shoe, sandal, hat:{k, c}, deco, trim,
   *    skirt:{c, apron?}, bag, backpack, eyes ('zombie'|'blind'|'human'|'glasses'|'shades'), mouth ('closed'|'slack'|'wide'|'smile'),
   *    blood, rot, seed, acc: [ ... ] }
   *  Huesos: 0 base · 1 cadera · 2 torso · 3 cabeza · 4/5 brazo/antebrazo der. · 6/7 izq. · 8/9 muslo/canilla der. · 10/11 izq. · 12+ extras
   * ===================================================================================================== */
  var HB = { base: 0, hips: 1, torso: 2, head: 3, uaR: 4, faR: 5, uaL: 6, faL: 7, thR: 8, shR: 9, thL: 10, shL: 11 };
  function dimsOf(L) {
    var H = L.H || 28, d = {};
    d.H = H;
    d.head = L.head || clamp(Math.round(H * 0.27), 6, 9);
    d.hip = L.hip || Math.max(6, Math.round(H * 0.36));
    d.torso = L.torso || Math.max(5, H - d.hip - d.head - 0.6);
    d.tw = (L.tw || 8) * (L.fat ? 1.12 : 1);
    d.td = L.td || (L.fat ? 5.6 : L.thin ? 3.6 : 4.4) + (L.belly ? 0.8 : 0);
    d.at = L.fat ? 2.9 : L.thin ? 2.1 : 2.5;               // grosor del brazo
    d.lw = L.fat ? 3.5 : L.thin ? 2.6 : 3;                 // ancho de la pierna
    d.ua = L.ua || Math.max(3.4, d.torso * 0.62);
    d.fa = L.fa || Math.max(3.4, d.torso * 0.62);
    d.thigh = d.hip * 0.5; d.shin = d.hip - d.thigh;
    d.hw = d.head * 0.92; d.hd = d.head * 0.92; d.hh = d.head;
    return d;
  }
  function blood(t, L, seed, amt) {
    if (!L.blood) return;
    var R = rng(seed), n = Math.round(t.w * t.h * 0.022 * amt * Math.min(2, L.blood));
    for (var i = 0; i < n; i++) {
      var x = R() * t.w, y = R() * t.h, s = 1 + R() * 2.2;
      rect(t, x, y, s, s * (0.8 + R()), K.blood[1 + ((R() * 2) | 0)]);
      if (R() < 0.5) rect(t, x + 0.5, y + s, 1, 1 + R() * 3, K.blood[1]);   // chorreado
    }
  }
  // ---- cabeza: piel, cara al frente, orejas, pelo ----
  function headTex(L, d) {
    var sk = L.skin, hc = L.hair && L.hair.c ? L.hair.c : null, hs = L.hair ? L.hair.s : 'calvo', seed = L.seed || 1;
    var hatOn = L.hat && L.hat.k;
    var tx = solidFaces([d.hw, d.hd, d.hh], sk, seed + 3, 0.1);
    var tF = tx[2], tB = tx[3], tR = tx[0], tLf = tx[1], tT = tx[4];
    var w = tF.w, h = tF.h, bald = !hc || hs === 'calvo';
    // podredumbre / mejillas
    if (L.rot) { var R = rng(seed + 9); for (var i = 0; i < 6; i++) { var t = tx[(R() * 4) | 0]; rect(t, R() * t.w, R() * t.h, 1 + R() * 2, 1 + R() * 2, R() < 0.5 ? sk[0] : sk[1]); } }
    // --- cara (frente: la derecha del personaje a la izquierda de la imagen) ---
    var ey = Math.round(h * 0.5), ex1 = Math.round(w * 0.24), ex2 = Math.round(w * 0.6), ew = Math.max(2, Math.round(w * 0.17));
    var eyes = L.eyes || 'human';
    hline(tF, ey - 2, sk[1], ex1 - 1, ex1 + ew + 1); hline(tF, ey - 2, sk[1], ex2 - 1, ex2 + ew + 1);   // cejas
    if (eyes === 'zombie') {
      rect(tF, ex1 - 1, ey - 1, ew + 2, 3, sk[0]); rect(tF, ex2 - 1, ey - 1, ew + 2, 3, sk[0]);   // cuencas hundidas
      rect(tF, ex1, ey, ew, 1, K.eye); rect(tF, ex2, ey, ew, 1, K.eye2);
      px(tF, ex1 + ew - 1, ey, K.pupil); px(tF, ex2, ey, K.pupil);
    } else if (eyes === 'blind') {
      rect(tF, ex1 - 1, ey - 1, ew + 2, 3, sk[0]); rect(tF, ex2 - 1, ey - 1, ew + 2, 3, sk[0]);
      rect(tF, ex1, ey, ew, 2, C('#cfcbbb')); rect(tF, ex2, ey, ew, 2, C('#cfcbbb'));
    } else if (eyes === 'shades' || eyes === 'glasses') {
      var gc = eyes === 'shades' ? K.black : C('#2a2a30');
      rect(tF, ex1 - 1, ey - 1, ew + 2, 3, gc); rect(tF, ex2 - 1, ey - 1, ew + 2, 3, gc); hline(tF, ey - 1, gc, ex1 + ew, ex2);
      if (eyes === 'glasses') { rect(tF, ex1, ey, ew, 1, C('#cfe6ee')); rect(tF, ex2, ey, ew, 1, C('#cfe6ee')); px(tF, ex1 + 1, ey, K.pupil); px(tF, ex2 + 1, ey, K.pupil); }
      else { px(tF, ex1, ey - 1, C('#6a6a7a')); px(tF, ex2, ey - 1, C('#6a6a7a')); }
    } else {
      rect(tF, ex1, ey, ew, 2, K.white); rect(tF, ex2, ey, ew, 2, K.white);
      rect(tF, ex1 + ew - 2 < ex1 ? ex1 : ex1 + Math.floor(ew / 2), ey, Math.max(1, Math.ceil(ew / 2)), 2, K.pupil);
      rect(tF, ex2, ey, Math.max(1, Math.ceil(ew / 2)), 2, K.pupil);
    }
    // nariz (sombra) y boca
    var cx0 = Math.round(w / 2) - 1;
    rect(tF, cx0, ey + 1, 2, 2, sk[1]); px(tF, cx0 + 1, ey + 3, sk[0]);
    var my = Math.round(h * 0.79), mo = L.mouth || 'closed';
    if (mo === 'wide') { rect(tF, cx0 - 2, my - 1, 6, 3, K.mouth); hline(tF, my - 1, K.tooth, cx0 - 1, cx0 + 3); rect(tF, cx0, my + 1, 3, 1, K.tongue); }
    else if (mo === 'slack') { rect(tF, cx0 - 1, my - 1, 4, 2, K.mouth); px(tF, cx0 + 1, my, K.tongue); }
    else if (mo === 'smile') { hline(tF, my, K.mouth, cx0 - 2, cx0 + 4); px(tF, cx0 - 3, my - 1, K.mouth); px(tF, cx0 + 4, my - 1, K.mouth); }
    else if (mo === 'beard') { rect(tF, 0, my - 2, w, h - my + 2, hc ? hc[1] : sk[0]); hline(tF, my, K.mouth, cx0 - 1, cx0 + 3); }
    else hline(tF, my, K.mouth, cx0 - 1, cx0 + 3);
    if (L.mustache && hc) hline(tF, my - 2, hc[1], cx0 - 2, cx0 + 4);
    if (L.faceBlood) { rect(tF, cx0, my + 1, 2, 2, K.blood[2]); px(tF, ex1, ey + 3, K.blood[1]); }
    // orejas
    var eary = Math.round(h * 0.42);
    rect(tR, Math.round(tR.w * 0.38), eary, 2, 3, sk[1]); rect(tLf, Math.round(tLf.w * 0.62) - 2, eary, 2, 3, sk[1]);
    // pelo
    if (!bald) {
      var hr = Math.round(h * (hatOn ? 0.18 : hs === 'cana' ? 0.16 : 0.24));
      for (var x = 0; x < w; x++) { var j = hs === 'grena' ? ((hash(x * 7 + seed) * 3) | 0) : (x % 5 === 2 ? 1 : 0); rect(tF, x, 0, 1, hr + j, hc[2]); }
      hline(tF, 0, hc[3]);
      if (hs === 'largo' || hs === 'trenzas') { rect(tF, 0, 0, 2, h * 0.85, hc[1]); rect(tF, w - 2, 0, 2, h * 0.85, hc[1]); }
      // costados: arriba y hacia la nuca (en el costado derecho la nuca está a la izquierda de la imagen)
      [tR, tLf].forEach(function (t, si) {
        var back = Math.round(t.w * 0.55), top = Math.round(t.h * (hs === 'cana' ? 0.28 : 0.38));
        for (var yy = 0; yy < t.h; yy++) {
          var long = hs === 'largo' || hs === 'trenzas', lim = yy < top ? t.w : (yy < t.h * (long ? 1 : 0.72) ? back : 0);
          if (hs === 'cana' && yy < t.h * 0.12) continue;
          for (var xx = 0; xx < lim; xx++) { var X = si === 0 ? xx : t.w - 1 - xx; t.d[yy * t.w + X] = (xx + yy) % 4 === 0 ? hc[1] : hc[2]; }
        }
      });
      var bt = Math.round(tB.h * (hs === 'largo' || hs === 'trenzas' ? 1 : 0.78));
      rect(tB, 0, 0, tB.w, bt, hc[2]); for (var b2 = 0; b2 < tB.w; b2 += 3) vline(tB, b2, hc[1], 0, bt);
      if (hs !== 'cana') { var tt = tT; rect(tt, 0, 0, tt.w, tt.h, hc[2]); grain(tt, hc, seed + 77, 0.3); }
      else { rect(tT, 0, Math.round(tT.h * 0.5), tT.w, tT.h, hc[2]); }
    } else { grain(tT, sk, seed + 51, 0.18); }
    if (L.eyes === 'zombie' && L.blood) blood(tF, L, seed + 4, 0.5);
    return tx;
  }
  // ---- torso con su atuendo ----
  function torsoTex(L, d) {
    var top = L.top, seed = L.seed || 1, tr = L.trim || rampOf('#d8dcd6');
    var tx = solidFaces([d.tw, d.td, d.torso], top, seed + 11, 0.1);
    var F = tx[2], Bk = tx[3], w = F.w, h = F.h, deco = L.deco || '';
    // cuello / escote en la tapa
    var T = tx[4]; rect(T, T.w / 2 - d.hw * P.td * 0.35, T.h / 2 - d.hd * P.td * 0.3, d.hw * P.td * 0.7, d.hd * P.td * 0.6, L.skin[1]);
    function bands(t, ys, c) { ys.forEach(function (y) { hline(t, Math.round(t.h * y), c); hline(t, Math.round(t.h * y) + 1, c); }); }
    var sides = [tx[0], tx[1]];
    switch (deco) {
      case 'chaleco':   // chaleco reflectivo con dos bandas plateadas
        [F, Bk].concat(sides).forEach(function (t) { bands(t, [0.3, 0.68], tr[2]); });
        rect(F, w / 2 - 1, 0, 2, h, top[0]); break;
      case 'enfermera':
        rect(F, w / 2 - 3, 0, 6, 3, tr[2]); px(F, w / 2, 3, tr[2]); rect(F, w * 0.18, h * 0.5, 3, 2, top[1]); break;
      case 'cocinero':
        for (var y = 3; y < h - 2; y += 3) { px(F, w * 0.3, y, (L.trim || top)[1]); px(F, w * 0.6, y, (L.trim || top)[1]); }
        vline(F, Math.round(w * 0.45), top[1], 1, h); break;
      case 'buzo':
        sides.forEach(function (t) { vline(t, Math.round(t.w / 2), tr[3]); vline(t, Math.round(t.w / 2) + 1, tr[3]); });
        vline(F, Math.round(w / 2), tr[1], 0, h); hline(F, Math.round(h * 0.55), tr[3]); break;
      case 'casaca':
        vline(F, Math.round(w / 2), (L.trim || top)[1], 0, h); rect(F, 0, 0, w, 2, top[1]); px(F, w * 0.25, h * 0.65, top[0]); px(F, w * 0.72, h * 0.65, top[0]); break;
      case 'seleccion':   // la franja roja en diagonal
        [F, Bk].forEach(function (t, si) { for (var yy = 0; yy < t.h; yy++) { var xx = Math.round((si ? 1 - yy / t.h : yy / t.h) * (t.w - 4)); rect(t, xx, yy, 4, 1, tr[2]); } });
        break;
      case 'floreada':
        [F, Bk, tx[0], tx[1]].forEach(function (t, si) { var R = rng(seed + si * 13); for (var k = 0; k < t.w * t.h / 14; k++) { var fx = R() * t.w, fy = R() * t.h; px(t, fx, fy, C(R() < 0.5 ? '#f2e46a' : '#f07aa0')); px(t, fx + 1, fy, C('#ffffff')); } });
        break;
      case 'overol':   // peto con tirantes y botones
        rect(F, w * 0.2, h * 0.35, w * 0.6, h * 0.65, L.bot[2]); vline(F, Math.round(w * 0.24), L.bot[1], 0, h); vline(F, Math.round(w * 0.74), L.bot[1], 0, h);
        px(F, w * 0.26, h * 0.38, tr[2]); px(F, w * 0.72, h * 0.38, tr[2]); hline(F, Math.round(h * 0.85), tr[1]); break;
      case 'terno':   // camisa en V, corbata, solapas
        var sc = L.shirt || rampOf('#d2cba8');
        for (var yv = 0; yv < h * 0.6; yv++) { var hw = Math.round((1 - yv / (h * 0.6)) * w * 0.22) + 1; rect(F, w / 2 - hw, yv, hw * 2, 1, sc[2]); }
        rect(F, w / 2 - 1, 1, 2, h * 0.62, tr[2]); px(F, w / 2 - 1, h * 0.62, tr[1]);
        vline(F, Math.round(w / 2 - w * 0.25), top[1], 0, h * 0.6); vline(F, Math.round(w / 2 + w * 0.25), top[1], 0, h * 0.6);
        break;
      case 'short':   // bividí: tirantes, sisa honda
        rect(F, 0, 0, w * 0.2, h * 0.35, L.skin[2]); rect(F, w * 0.8, 0, w * 0.2, h * 0.35, L.skin[2]);
        rect(Bk, 0, 0, w * 0.2, h * 0.35, L.skin[2]); rect(Bk, w * 0.8, 0, w * 0.2, h * 0.35, L.skin[2]);
        sides.forEach(function (t) { rect(t, 0, 0, t.w, h * 0.35, L.skin[2]); });
        rect(F, w / 2 - 2, 0, 4, 2, L.skin[1]); break;
      case 'polo':
        rect(F, w / 2 - 2, 0, 4, 3, top[1]); px(F, w / 2, 1, tr[2]); break;
      case 'olla':   // chaleco lima con banda reflectiva (señora de la olla común)
        bands(F, [0.16], tr[2]); bands(Bk, [0.16], tr[2]); break;
      case 'stripes':   // rayas horizontales (polos, camisetas)
        [F, Bk].concat(sides).forEach(function (t) { for (var ys = 1; ys < t.h; ys += 4) hline(t, ys, tr[2]); }); break;
      case 'vstripe':
        [F, Bk].forEach(function (t) { vline(t, Math.round(t.w / 2) - 1, tr[2]); vline(t, Math.round(t.w / 2), tr[2]); }); break;
      case 'apron':   // mandil al frente
        rect(F, w * 0.15, h * 0.35, w * 0.7, h * 0.65, (L.apron || rampOf('#f0ece0'))[2]); hline(F, Math.round(h * 0.35), (L.apron || rampOf('#f0ece0'))[3]); break;
      case 'jacket':
        vline(F, Math.round(w / 2), top[0], 0, h); rect(F, w / 2 - 2, 0, 4, h * 0.25, (L.shirt || rampOf('#e8e4d8'))[2]); break;
      case 'tie':
        rect(F, w / 2 - 2, 0, 4, 2, (L.shirt || rampOf('#e8e4d8'))[2]); rect(F, w / 2 - 1, 1, 2, h * 0.6, tr[2]); break;
      case 'logo':
        rect(F, w * 0.3, h * 0.3, w * 0.4, h * 0.3, tr[2]); rect(F, w * 0.38, h * 0.36, w * 0.24, h * 0.18, tr[0]); break;
    }
    if (L.belt !== false) { hline(F, h - 1, L.bot ? L.bot[1] : top[0]); hline(Bk, h - 1, L.bot ? L.bot[1] : top[0]); }
    blood(F, L, seed + 21, 1); blood(tx[0], L, seed + 22, 0.6);
    return tx;
  }
  // ---- brazos: manga según el atuendo, mano al final ----
  function armTex(L, d, upper, side) {
    var len = upper ? d.ua : d.fa, sz = [d.at, d.at, len + (upper ? d.at / 2 : 0)];
    var slv = L.slv || 'long', sr = L.slvR || L.top, sk = L.skin, seed = (L.seed || 1) + (upper ? 31 : 41) + side;
    var tx = solidFaces(sz, slv === 'none' || (!upper && slv === 'short') ? sk : sr, seed, 0.1);
    tx.forEach(function (t, f) {
      if (f >= 4) { if (f === 5 && !upper) { t.d.fill(sk[1]); } return; }
      var H = t.h;
      if (upper && slv === 'short') rect(t, 0, H * 0.55, t.w, H, sk[2]);
      if (!upper && slv !== 'none' && slv !== 'short') rect(t, 0, H - Math.round(1.4 * P.td), t.w, H, sk[2]);   // la mano
      if (!upper) { hline(t, H - 1, sk[1]); if (L.gloves) rect(t, 0, H - Math.round(1.6 * P.td), t.w, H, L.gloves[2]); }
      if (upper && slv === 'short') hline(t, Math.round(H * 0.55) - 1, sr[1]);
      if (L.stripeArm && (slv === 'long' || upper)) vline(t, 1, L.stripeArm);
    });
    return { sz: sz, tx: tx };
  }
  // ---- piernas: pantalón / short, zapato ----
  function legTex(L, d, upper, side) {
    var len = upper ? d.thigh : d.shin, sz = [d.lw, d.lw, len + (upper ? 0.5 : 0)];
    var bot = L.bot || L.top, sk = L.skin, shorts = L.legs === 'short', seed = (L.seed || 1) + (upper ? 51 : 61) + side;
    var base = shorts && !upper ? sk : bot;
    var tx = solidFaces(sz, base, seed, 0.1);
    tx.forEach(function (t, f) {
      if (f >= 4) return;
      if (shorts && upper) { rect(t, 0, t.h * 0.6, t.w, t.h, sk[2]); hline(t, Math.round(t.h * 0.6) - 1, bot[1]); }
      if (L.legPat === 'check') for (var y = 0; y < t.h; y += 2) for (var x = (y / 2) % 2; x < t.w; x += 2) px(t, x, y, bot[0]);
      if (L.socks && !upper) rect(t, 0, t.h * 0.5, t.w, t.h, L.socks);
      if (L.stripeLeg && ((side === 0 && f === 0) || (side === 1 && f === 1))) vline(t, Math.round(t.w / 2), L.stripeLeg);
    });
    return { sz: sz, tx: tx };
  }
  function shoeFaces(L, d) {
    var sr = L.shoe || rampOf('#2a2520'), sz = [d.lw + 0.3, d.lw + 2.2, L.sandal ? 0.9 : 1.7];
    var tx = solidFaces(sz, sr, (L.seed || 1) + 71, 0.06, function (t, f) { if (f < 4) { hline(t, t.h - 1, sr[0]); if (!L.sandal) hline(t, 0, sr[3]); } if (f === 4 && L.sandal) { rect(t, 1, 1, t.w - 2, t.h - 2, L.skin[2]); hline(t, Math.round(t.h * 0.4), sr[2]); } });
    return { sz: sz, tx: tx };
  }

  function buildHumanoid(L) {
    var M = new Model(), d = dimsOf(L), td = d.td, tw = d.tw, seed = L.seed || 1;
    M.d = d; M.L = L; M.kind = 'humano';
    var base = M.bone(-1, 0, 0, 0), hips = M.bone(base, 0, 0, d.hip), torso = M.bone(hips, 0, 0, 0.3);
    var head = M.bone(torso, 0, d.hunch ? 0.8 : 0.2, d.torso + 0.5);
    var uaR = M.bone(torso, tw / 2 + d.at / 2 - 0.1, 0, d.torso - d.at / 2), faR = M.bone(uaR, 0, 0, -d.ua);
    var uaL = M.bone(torso, -(tw / 2 + d.at / 2 - 0.1), 0, d.torso - d.at / 2), faL = M.bone(uaL, 0, 0, -d.ua);
    var gap = d.lw / 2 + 0.25;
    var thR = M.bone(hips, gap, 0, 0), shR = M.bone(thR, 0, 0, -d.thigh), thL = M.bone(hips, -gap, 0, 0), shL = M.bone(thL, 0, 0, -d.thigh);
    // torso, pelvis
    M.box(torso, -tw / 2, -td / 2, 0, tw, td, d.torso, torsoTex(L, d), 'torso');
    var pel = [tw * 0.94, td * 0.94, 1.6];
    M.box(hips, -pel[0] / 2, -pel[1] / 2, -1.3, pel[0], pel[1], pel[2], solidFaces(pel, L.bot || L.top, seed + 5, 0.1), 'pelvis');
    if (L.belly) M.cbox(torso, -tw * 0.35, td / 2 - 0.2, 0.6, tw * 0.7, 1.2, d.torso * 0.5, L.top, seed + 6, 0.1, null, 'torso');
    // cuello y cabeza
    var nk = Math.min(tw * 0.4, 3);
    M.cbox(torso, -nk / 2, -nk / 2 + (d.hunch ? 0.6 : 0.1), d.torso - 0.2, nk, nk, 1.2, L.skin, seed + 7, 0.05, null, 'head');
    M.box(head, -d.hw / 2, -d.hd / 2, 0, d.hw, d.hd, d.hh, headTex(L, d), 'head');
    M.cbox(head, -0.5, d.hd / 2 - 0.1, d.hh * 0.4, 1, 1, 1.3, L.skin, seed + 8, 0, function (t, f) { if (f === 5 || f === 3) t.d.fill(L.skin[0]); }, 'head');   // nariz
    hairBoxes(M, head, L, d);
    hatBoxes(M, head, L, d);
    // brazos
    [[uaR, faR, 0], [uaL, faL, 1]].forEach(function (A) {
      var u = armTex(L, d, true, A[2]), f = armTex(L, d, false, A[2]);
      M.box(A[0], -d.at / 2, -d.at / 2, -d.ua, u.sz[0], u.sz[1], u.sz[2], u.tx, 'arm');
      M.box(A[1], -d.at / 2 + 0.05, -d.at / 2 + 0.05, -d.fa, f.sz[0] - 0.1, f.sz[1] - 0.1, f.sz[2], f.tx, 'arm');
    });
    // piernas y zapatos
    [[thR, shR, 0], [thL, shL, 1]].forEach(function (A) {
      var u = legTex(L, d, true, A[2]), s = legTex(L, d, false, A[2]), z = shoeFaces(L, d);
      M.box(A[0], -d.lw / 2, -d.lw / 2, -d.thigh, u.sz[0], u.sz[1], u.sz[2], u.tx, 'leg');
      M.box(A[1], -d.lw / 2 + 0.05, -d.lw / 2 + 0.05, -d.shin, s.sz[0] - 0.1, s.sz[1] - 0.1, s.sz[2], s.tx, 'leg');
      M.box(A[1], -z.sz[0] / 2, -d.lw / 2 - 0.2, -d.shin - 0.05, z.sz[0], z.sz[1], z.sz[2], z.tx, 'leg');
    });
    // falda (señoras, vestidos)
    if (L.skirt) {
      var sr = R4(L.skirt.c) || L.bot, sl = d.thigh * (L.skirt.len || 1.25), sw = tw * 1.08, sd = td * 1.15;
      M.cbox(hips, -sw / 2, -sd / 2, -sl, sw, sd, sl + 0.4, sr, seed + 81, 0.12, function (t, f) {
        if (f < 4) { hline(t, t.h - 1, L.skirt.hem ? C(L.skirt.hem) : sr[0]); if (L.skirt.flowers) { var R = rng(seed + f); for (var k = 0; k < t.w * t.h / 10; k++) px(t, R() * t.w, R() * t.h, C(R() < 0.5 ? '#f06a98' : '#fff0f4')); } }
        if (f === 2 && L.skirt.apron) { var ar = R4(L.skirt.apron); rect(t, t.w * 0.15, 0, t.w * 0.7, t.h, ar[2]); if (L.skirt.gingham) for (var y = 0; y < t.h; y += 2) for (var x = Math.round(t.w * 0.15) + (y / 2) % 2; x < t.w * 0.85; x += 2) px(t, x, y, ar[3]); }
      }, 'skirt');
    }
    // mochila / bolso
    if (L.backpack) { var bp = R4(L.backpack); M.cbox(torso, -tw * 0.36, -td / 2 - 2.2, d.torso * 0.25, tw * 0.72, 2.4, d.torso * 0.66, bp, seed + 91, 0.1, function (t, f) { if (f === 3) { hline(t, Math.round(t.h * 0.45), bp[0]); rect(t, t.w * 0.3, t.h * 0.55, t.w * 0.4, t.h * 0.3, bp[1]); } }, 'bag'); }
    if (L.bag) { var bg = R4(L.bag); M.cbox(torso, -tw * 0.45, -td / 2 - 3.4, d.torso * 0.1, tw * 0.9, 3.4, d.torso * 0.9, bg, seed + 92, 0.06, function (t, f) { if (f < 4) { hline(t, Math.round(t.h * 0.25), bg[1]); hline(t, 0, bg[3]); } }, 'bag'); }
    if (L.fanny) { var fp = R4(L.fanny); M.cbox(hips, -tw * 0.3, td / 2 - 0.4, -0.6, tw * 0.6, 1.6, 1.8, fp, seed + 93, 0.05, null, 'bag'); }
    (L.acc || []).forEach(function (a) { try { accessory(M, a, L, d); } catch (e) { warnOnce('acc ' + a.k, e); } });
    M.nb0 = M.bones.length; M.np0 = M.parts.length;   // desde aquí, lo que agrega cada jefe (jefes3d.js lo reemplaza por piezas modeladas)
    return M;
  }
  function hairBoxes(M, head, L, d) {
    var hs = L.hair && L.hair.s, hc = L.hair && L.hair.c; if (!hc || !hs || hs === 'calvo') return;
    var seed = (L.seed || 1) + 101;
    if (L.hat && L.hat.k && L.hat.k !== 'cofia') return;
    if (hs === 'largo' || hs === 'trenzas') M.cbox(head, -d.hw / 2 + 0.3, -d.hd / 2 - 0.7, -d.hh * (hs === 'trenzas' ? 0.6 : 0.45), d.hw - 0.6, 1, d.hh * 1.25, hc, seed, 0.25, null, 'head');
    if (hs === 'trenzas') { M.cbox(head, -d.hw / 2 - 0.5, -0.5, -d.hh * 0.9, 1.1, 1.1, d.hh * 0.9, hc, seed + 1, 0.3, null, 'head'); M.cbox(head, d.hw / 2 - 0.6, -0.5, -d.hh * 0.9, 1.1, 1.1, d.hh * 0.9, hc, seed + 2, 0.3, null, 'head'); }
    if (hs === 'grena' || hs === 'afro') { var e = hs === 'afro' ? 2.4 : 1.1; M.cbox(head, -d.hw / 2 - e / 2, -d.hd / 2 - e / 2, d.hh * 0.55, d.hw + e, d.hd + e, d.hh * 0.45 + e * 0.8, hc, seed + 3, 0.35, null, 'head'); }
    if (hs === 'corto' || hs === 'largo' || hs === 'trenzas') M.cbox(head, -d.hw / 2 - 0.25, -d.hd / 2 - 0.25, d.hh * 0.72, d.hw + 0.5, d.hd + 0.5, d.hh * 0.3 + 0.2, hc, seed + 4, 0.22, function (t, f) { if (f === 2) { for (var x = 0; x < t.w; x += 3) rect(t, x, t.h - 1, 2, 1, 0); } }, 'head');
    if (hs === 'moño') M.cbox(head, -1.3, -d.hd / 2 - 1.2, d.hh * 0.6, 2.6, 2.4, 2.6, hc, seed + 5, 0.3, null, 'head');
    if (hs === 'rulos') for (var i = 0; i < 5; i++) M.cbox(head, -d.hw / 2 + i * (d.hw - 1.6) / 4, -1, d.hh - 0.2, 1.6, 1.6, 1.4, rampOf('#f0a0c0'), seed + 6 + i, 0.1, null, 'head');
  }
  function hatBoxes(M, head, L, d) {
    var hk = L.hat && L.hat.k; if (!hk) return;
    var hr = R4(L.hat.c) || rampOf('#e8e4dc'), seed = (L.seed || 1) + 201, hw = d.hw, hd = d.hd, hh = d.hh;
    if (hk === 'gorra') { M.cbox(head, -hw / 2 - 0.3, -hd / 2 - 0.3, hh * 0.68, hw + 0.6, hd + 0.6, hh * 0.36, hr, seed, 0.08, null, 'hat'); M.cbox(head, -hw / 2 + 0.4, hd / 2, hh * 0.68, hw - 0.8, 3, 0.6, hr, seed + 1, 0, function (t) { hline(t, t.h - 1, hr[0]); }, 'hat'); }
    else if (hk === 'casco') { M.cbox(head, -hw / 2 - 0.7, -hd / 2 - 0.7, hh * 0.55, hw + 1.4, hd + 1.4, hh * 0.5, hr, seed, 0.06, function (t, f) { if (f < 4) hline(t, t.h - 1, hr[1]); if (f === 4) vline(t, Math.round(t.w / 2), hr[3]); }, 'hat'); M.cbox(head, -hw / 2 - 1.1, -hd / 2 - 1.1, hh * 0.55, hw + 2.2, hd + 2.2, 0.6, hr, seed + 1, 0, null, 'hat'); }
    else if (hk === 'cofia') M.cbox(head, -hw * 0.35, -hd * 0.2, hh - 0.2, hw * 0.7, hd * 0.6, 1.6, hr, seed, 0.04, null, 'hat');
    else if (hk === 'toque') { M.cbox(head, -hw / 2 - 0.2, -hd / 2 - 0.2, hh * 0.7, hw + 0.4, hd + 0.4, 1.6, hr, seed, 0.04, null, 'hat'); M.cbox(head, -hw / 2 - 0.6, -hd / 2 - 0.6, hh * 0.7 + 1.5, hw + 1.2, hd + 1.2, hh * 0.8, hr, seed + 1, 0.08, function (t, f) { if (f < 4) for (var x = 1; x < t.w; x += 3) vline(t, x, hr[1]); }, 'hat'); }
    else if (hk === 'sombrero' || hk === 'chupalla' || hk === 'paja') { M.cbox(head, -hw / 2 - 2.4, -hd / 2 - 2.4, hh * 0.72, hw + 4.8, hd + 4.8, 0.7, hr, seed, 0.15, null, 'hat'); M.cbox(head, -hw / 2 + 0.2, -hd / 2 + 0.2, hh * 0.72, hw - 0.4, hd - 0.4, hh * 0.5, hr, seed + 1, 0.15, function (t, f) { if (f < 4) { hline(t, t.h - 2, L.hat.band ? C(L.hat.band) : hr[0]); } }, 'hat'); }
    else if (hk === 'boina' || hk === 'gorro') M.cbox(head, -hw / 2 - 0.4, -hd / 2 - 0.4, hh * 0.7, hw + 0.8, hd + 0.8, hh * 0.38, hr, seed, 0.14, null, 'hat');
    else if (hk === 'chullo') { M.cbox(head, -hw / 2 - 0.3, -hd / 2 - 0.3, hh * 0.55, hw + 0.6, hd + 0.6, hh * 0.5, hr, seed, 0.1, function (t, f) { if (f < 4) for (var y = 1; y < t.h; y += 3) for (var x = (y % 2); x < t.w; x += 3) px(t, x, y, K.white); }, 'hat'); M.cbox(head, -hw / 2 - 0.2, -0.6, hh * 0.05, 1, 1.2, hh * 0.6, hr, seed + 1, 0.1, null, 'hat'); M.cbox(head, hw / 2 - 0.8, -0.6, hh * 0.05, 1, 1.2, hh * 0.6, hr, seed + 2, 0.1, null, 'hat'); }
    else if (hk === 'vincha' || hk === 'banda') M.cbox(head, -hw / 2 - 0.15, -hd / 2 - 0.15, hh * 0.62, hw + 0.3, hd + 0.3, 1, hr, seed, 0, null, 'hat');
    else if (hk === 'copa') { M.cbox(head, -hw / 2 - 1.6, -hd / 2 - 1.6, hh * 0.78, hw + 3.2, hd + 3.2, 0.6, hr, seed, 0.05, null, 'hat'); M.cbox(head, -hw / 2 + 0.4, -hd / 2 + 0.4, hh * 0.78, hw - 0.8, hd - 0.8, hh * 0.9, hr, seed + 1, 0.05, function (t, f) { if (f < 4) hline(t, t.h - 2, C('#8a1a22')); }, 'hat'); }
    else if (hk === 'velo') { M.cbox(head, -hw / 2 - 0.5, -hd / 2 - 0.9, hh * 0.15, hw + 1, hd * 0.55, hh * 0.95, hr, seed, 0.1, null, 'hat'); M.cbox(head, -hw / 2 - 0.4, -hd / 2 - 0.4, hh * 0.8, hw + 0.8, hd + 0.8, 0.8, hr, seed + 1, 0.05, null, 'hat'); }
    else if (hk === 'tiara') M.cbox(head, -hw / 2 + 0.6, hd / 2 - 1.6, hh - 0.1, hw - 1.2, 0.8, 1.2, hr, seed, 0, null, 'hat');
    else if (hk === 'capucha') M.cbox(head, -hw / 2 - 0.6, -hd / 2 - 0.8, hh * 0.3, hw + 1.2, hd + 0.8, hh * 0.85, hr, seed, 0.1, null, 'hat');
  }
  /* Accesorios: {k, c?, hand?: 'R'|'L', ...}. Van en la mano (antebrazo), en la espalda o en la cabeza. */
  function accessory(M, a, L, d) {
    var k = a.k, seed = (L.seed || 1) + strHash(k) % 997, hand = a.hand === 'L' ? HB.faL : HB.faR, c = R4(a.c);
    var hz = -d.fa - 0.3;   // la palma
    switch (k) {
      case 'olla': { var r = c || R4(['#08080a', '#18181c', '#2c2c32', '#5a5a64']); M.cbox(hand, -3.5, 0.5, hz - 3.2, 7, 6, 4, r, seed, 0.05, function (t, f) { if (f === 4) { rect(t, 1, 1, t.w - 2, t.h - 2, C('#c89a3a')); grain(t, rampOf('#c89a3a'), seed, 0.4); } if (f < 4) hline(t, 0, r[3]); }, 'acc'); M.cbox(hand, -4.3, 2.8, hz + 0.2, 8.6, 1, 0.8, r, seed + 1, 0, null, 'acc'); break; }
      case 'balde': { var b = c || rampOf('#c4382c'); M.cbox(hand, -2.6, 0.5, hz - 4.5, 5.2, 5.2, 5, b, seed, 0.06, function (t, f) { if (f === 4) { t.d.fill(C('#6cb2d8')); grain(t, R4(['#3a78a6', '#6cb2d8', '#a6dcf0', '#eafafe']), seed, 0.4); } if (f < 4) hline(t, 0, b[3]); }, 'acc'); break; }
      case 'baston': M.cbox(hand, -0.4, 0.6, hz - d.hip - d.torso * 0.2, 0.8, 0.8, d.hip + d.torso * 0.2 + 1, c || rampOf('#e8e4d8'), seed, 0, function (t, f) { if (f < 4) for (var y = 0; y < t.h; y += 6) rect(t, 0, y, t.w, 2, C('#c43030')); }, 'acc'); break;
      case 'guitarra': { var gw = c || K.wood; M.cbox(hand, -0.6, 0.2, hz - 0.5, 1.2, 1.2, 9, R4(['#2a1810', '#3a2418', '#5a3a26', '#7a5236']), seed, 0, null, 'acc'); M.cbox(hand, -3.5, -1, hz + 8, 7, 2.6, 7.5, gw, seed + 1, 0.06, function (t, f) { if (f === 2) { rect(t, t.w / 2 - 2, t.h * 0.45, 4, 4, K.black); } }, 'acc'); break; }
      case 'libro': M.cbox(hand, -2.2, 0.6, hz - 2.8, 4.4, 1.2, 3.6, c || rampOf('#8a2a2a'), seed, 0, function (t, f) { if (f === 0 || f === 1) rect(t, 0, 1, t.w, t.h - 2, K.white); }, 'acc'); break;
      case 'botella': M.cbox(hand, -0.9, 0.4, hz - 3.5, 1.8, 1.8, 4.2, c || rampOf('#2a7a3a'), seed, 0.04, function (t, f) { if (f < 4) rect(t, 0, t.h * 0.4, t.w, t.h * 0.3, K.white); }, 'acc'); break;
      case 'vaso': M.cbox(hand, -1, 0.4, hz - 2.4, 2, 2, 2.8, c || rampOf('#f4f2ea'), seed, 0.02, function (t, f) { if (f < 4) rect(t, 0, t.h * 0.35, t.w, t.h * 0.35, C('#2a6a4a')); if (f === 4) t.d.fill(C('#5a3a26')); }, 'acc'); break;
      case 'celular': M.cbox(hand, -1, 0.5, hz - 2.6, 2, 0.5, 3.2, R4(['#08080a', '#18181c', '#2c2c32', '#5a5a64']), seed, 0, function (t, f) { if (f === 2 || f === 3) rect(t, 1, 1, t.w - 2, t.h - 2, C('#8ad0ff')); }, 'acc'); break;
      case 'palo': M.cbox(hand, -0.5, 0.4, hz - 4, 1, 1, 14, c || K.wood, seed, 0.1, null, 'acc'); break;
      case 'escoba': M.cbox(hand, -0.4, 0.4, hz - 3, 0.8, 0.8, 15, K.wood, seed, 0.1, null, 'acc'); M.cbox(hand, -2.2, -0.2, hz - 6, 4.4, 2, 3.4, c || rampOf('#d8b040'), seed + 1, 0.3, null, 'acc'); break;
      case 'bandeja': M.cbox(hand, -4, 0, hz + 0.2, 8, 6, 0.6, c || K.metal, seed, 0.02, null, 'acc'); M.cbox(hand, -2.6, 1, hz + 0.8, 2, 2, 2.6, rampOf('#f4f2ea'), seed + 1, 0, null, 'acc'); M.cbox(hand, 0.6, 2.2, hz + 0.8, 2, 2, 2.2, rampOf('#e0a020'), seed + 2, 0, null, 'acc'); break;
      case 'cucharon': M.cbox(hand, -0.4, 0.4, hz - 1, 0.8, 0.8, 8, K.metal, seed, 0, null, 'acc'); M.cbox(hand, -1.4, -0.6, hz - 2.6, 2.8, 2.8, 1.8, K.metal, seed + 1, 0, null, 'acc'); break;
      case 'sarten': M.cbox(hand, -0.5, 0.4, hz - 2, 1, 4, 1, R4(['#08080a', '#18181c', '#2c2c32', '#5a5a64']), seed, 0, null, 'acc'); M.cbox(hand, -3.5, 4, hz - 2.4, 7, 7, 1.4, R4(['#08080a', '#18181c', '#2c2c32', '#5a5a64']), seed + 1, 0, null, 'acc'); break;
      case 'cuchillo': M.cbox(hand, -0.4, 0.4, hz - 1.4, 0.8, 0.8, 1.6, K.wood, seed, 0, null, 'acc'); M.cbox(hand, -0.15, 0.2, hz - 6, 0.3, 1.4, 4.6, K.metal, seed + 1, 0, null, 'acc'); break;
      case 'tabla': M.cbox(M.bones.length > HB.torso ? HB.torso : 0, -d.tw * 0.25, -d.td / 2 - 1.6, -d.hip * 0.6, d.tw * 0.5, 1.2, d.torso + d.hip * 1.1, c || rampOf('#f2c81c'), seed, 0.04, function (t, f) { if (f === 3 || f === 2) vline(t, Math.round(t.w / 2), K.white); }, 'acc'); break;
      case 'camara': M.cbox(hand, -1.8, 0.5, hz - 2.4, 3.6, 2.2, 2.4, R4(['#08080a', '#18181c', '#2c2c32', '#5a5a64']), seed, 0, function (t, f) { if (f === 2) rect(t, t.w / 2 - 1, t.h / 2 - 1, 2, 2, C('#6ab0e0')); }, 'acc'); break;
      case 'selfie': M.cbox(hand, -0.3, 0.4, hz - 1, 0.6, 0.6, 10, K.metal, seed, 0, null, 'acc'); M.cbox(hand, -1, 0, hz + 8.6, 2, 0.5, 3, R4(['#08080a', '#18181c', '#2c2c32', '#5a5a64']), seed + 1, 0, null, 'acc'); break;
      case 'pincel': M.cbox(hand, -0.3, 0.4, hz - 3, 0.6, 0.6, 5, K.wood, seed, 0, null, 'acc'); M.cbox(hand, -0.5, 0.2, hz - 4, 1, 1, 1.3, c || rampOf('#d83a3a'), seed + 1, 0, null, 'acc'); break;
      case 'paleta': M.cbox(hand, -3, 0.2, hz - 1.5, 6, 0.6, 4.5, K.wood, seed, 0, function (t, f) { if (f === 2 || f === 3) { var cs = ['#d83a3a', '#2a8adf', '#f2c81c', '#3ab060']; for (var i = 0; i < 4; i++) rect(t, 1 + i * 3, 2, 2, 2, C(cs[i])); } }, 'acc'); break;
      case 'cajon': M.cbox(0, -3, 3, 0, 6, 6, 9, K.wood, seed, 0.08, function (t, f) { if (f === 2) rect(t, t.w / 2 - 2, t.h * 0.3, 4, 4, K.black); }, 'acc'); break;
      case 'zampona': M.cbox(hand, -2.2, 0.4, hz - 1, 4.4, 0.8, 3.6, rampOf('#c8a060'), seed, 0, function (t) { for (var x = 0; x < t.w; x += 2) vline(t, x, C('#7a5a30')); }, 'acc'); break;
      case 'ramo': M.cbox(hand, -1.5, 0.4, hz - 1.5, 3, 3, 3, rampOf('#f06a98'), seed, 0.4, null, 'acc'); M.cbox(hand, -0.4, 1.2, hz - 4, 0.8, 0.8, 2.8, rampOf('#3a8a3a'), seed + 1, 0, null, 'acc'); break;
      case 'caja': M.cbox(hand, -3.5, 0.5, hz - 0.8, 7, 5, 5, c || rampOf('#b88b5e'), seed, 0.05, function (t, f) { if (f === 4 || f === 2) vline(t, Math.round(t.w / 2), C('#d8c090')); }, 'acc'); break;
      case 'costal': M.cbox(HB.torso, -d.tw * 0.5, -d.td / 2 - 4, d.torso * 0.2, d.tw, 4, d.torso * 1.05, c || rampOf('#c8b48a'), seed, 0.2, null, 'acc'); break;
      case 'mochilaCubo': M.cbox(HB.torso, -d.tw * 0.5, -d.td / 2 - 4.6, d.torso * 0.05, d.tw, 4.6, d.torso * 1.05, c || rampOf('#d85a26'), seed, 0.06, function (t, f) { if (f < 4) hline(t, Math.round(t.h * 0.2), (c || rampOf('#d85a26'))[1]); }, 'acc'); break;
      case 'casco_moto': break;
      case 'capa': M.cbox(HB.torso, -d.tw / 2 - 0.4, -d.td / 2 - 1, -d.hip * 0.5, d.tw + 0.8, 1, d.torso + d.hip * 0.5, c || rampOf('#8a1a22'), seed, 0.1, null, 'acc'); break;
      case 'chaleco_bolsillos': break;
      case 'aureola': M.cbox(HB.head, -d.hw / 2, -d.hd / 2, d.hh + 1.6, d.hw, d.hd, 0.5, rampOf('#ffe066'), seed, 0, null, 'acc'); break;
      case 'corona': M.cbox(HB.head, -d.hw / 2 + 0.2, -d.hd / 2 + 0.2, d.hh - 0.2, d.hw - 0.4, d.hd - 0.4, 2, rampOf('#f2c81c'), seed, 0, function (t, f) { if (f < 4) for (var x = 1; x < t.w; x += 3) rect(t, x, 0, 1, 1, 0); }, 'acc'); break;
      case 'banda_pres': M.cbox(HB.torso, -d.tw / 2 - 0.1, -d.td / 2 - 0.1, d.torso * 0.15, d.tw + 0.2, d.td + 0.2, 2, rampOf('#e8e4dc'), seed, 0, function (t, f) { if (f < 4) { rect(t, 0, 0, t.w / 3, t.h, C('#d8202c')); rect(t, t.w * 2 / 3, 0, t.w / 3, t.h, C('#d8202c')); } }, 'acc'); break;
      case 'megafono': M.cbox(hand, -1, 0.4, hz - 2, 2, 2, 3, rampOf('#f6f2ea'), seed, 0, null, 'acc'); M.cbox(hand, -2, 2, hz - 3, 4, 4, 4, rampOf('#e04030'), seed + 1, 0, null, 'acc'); break;
      case 'linterna': M.cbox(hand, -0.8, 0.4, hz - 3, 1.6, 1.6, 4, R4(['#08080a', '#18181c', '#2c2c32', '#5a5a64']), seed, 0, function (t, f) { if (f === 5) t.d.fill(C('#fff6c0')); }, 'acc'); break;
      case 'raqueta': M.cbox(hand, -0.4, 0.4, hz - 1, 0.8, 0.8, 4, K.wood, seed, 0, null, 'acc'); M.cbox(hand, -2.4, 0.2, hz - 7, 4.8, 0.6, 6, rampOf('#3a8adf'), seed + 1, 0, null, 'acc'); break;
      default: break;
    }
  }

  /* =====================================================================================================
   *  Vehículos de los zombis: van en la base (no se mueven con el cuerpo); las ruedas tienen su hueso (gira)
   * ===================================================================================================== */
  var VCOL = { rojo: '#c43a34', celeste: '#4aa6d8', amarillo: '#e8be22', negro: '#2a2a30', azul: '#3a6ac8', verde: '#3aa060', blanco: '#e8e6e0', rosado: '#e07aa0' };
  function vRamp(name, def) { return rampOf(VCOL[name] || name || def); }
  function addBike(M, col, moto, box) {
    var fr = vRamp(col, '#c43a34'), b0 = 0, R = moto ? 4.6 : 5.2, wb = moto ? 8.5 : 8;
    var wF = M.bone(b0, 0, wb, R), wB = M.bone(b0, 0, -wb, R);
    M.wheel(wF, -0.7, moto ? 1.8 : 1.1, R); M.wheel(wB, -0.7, moto ? 1.8 : 1.1, R);
    M.wheels = [wF, wB]; M.wheelR = R;
    if (!moto) {
      M.cbox(b0, -0.5, -wb, R - 0.5, 1, wb * 1.15, 1, fr, 3, 0.05, null, 'veh');                 // vaina
      M.cbox(b0, -0.5, -1.5, R, 1, 1, 7.5, fr, 4, 0.05, null, 'veh');                            // tubo del asiento
      M.cbox(b0, -0.5, -1.5, R + 6.6, 1, wb + 0.6, 1, fr, 5, 0.05, null, 'veh');                 // tubo de arriba
      M.cbox(b0, -0.5, wb - 1.5, R, 1, 1, 8.4, fr, 6, 0.05, null, 'veh');                        // horquilla
      M.cbox(b0, -1.4, -2.8, R + 7.4, 2.8, 3.4, 0.9, K.tire, 7, 0, null, 'veh');                 // asiento
      M.cbox(b0, -4, wb - 1.8, R + 8.2, 8, 1, 1, K.metal, 8, 0, null, 'veh');                    // manubrio
    } else {
      M.cbox(b0, -2.2, -wb + 1, R - 1, 4.4, wb * 1.6, 4.2, fr, 3, 0.05, function (t, f) { if (f < 2) { hline(t, 1, fr[3]); rect(t, t.w * 0.55, t.h * 0.5, t.w * 0.25, t.h * 0.4, K.metal[1]); } }, 'veh');
      M.cbox(b0, -2, -wb + 0.5, R + 3, 4, wb * 1.1, 1.4, K.tire, 4, 0, null, 'veh');              // asiento
      M.cbox(b0, -0.7, wb - 1.2, R - 1, 1.4, 1.4, 7.6, K.metal, 5, 0, null, 'veh');               // horquilla
      M.cbox(b0, -2.4, wb - 2.4, R + 4.4, 4.8, 2, 2.4, fr, 6, 0, function (t, f) { if (f === 2) rect(t, 2, 1, t.w - 4, t.h - 2, C('#fff6c0')); }, 'veh');   // faro
      M.cbox(b0, -5, wb - 2, R + 6.2, 10, 1, 1, K.metal, 8, 0, null, 'veh');
      var bx = vRamp(box, '#e8be22');
      M.cbox(b0, -4, -wb - 1.8, R + 3.2, 8, 7, 7, bx, 9, 0.04, function (t, f) { if (f < 4) { hline(t, 0, bx[3]); hline(t, Math.round(t.h * 0.5), bx[1]); } }, 'veh');   // caja de reparto
    }
  }
  function addSkate(M, col) {
    var r = vRamp(col, '#c43a34');
    M.cbox(0, -2.6, -7.5, 1.6, 5.2, 15, 0.8, r, 3, 0.04, function (t, f) { if (f === 4) { t.d.fill(C('#22222a')); grain(t, rampOf('#22222a'), 5, 0.4); } }, 'veh');
    [-5, 5].forEach(function (y, i) { var w = M.bone(0, 0, y, 0.8); M.cbox(w, -3, -0.8, -0.8, 6, 1.6, 1.6, rampOf('#f0ead0'), 6 + i, 0, null, 'veh'); });
  }
  function addChair(M, d) {
    var fr = K.metal, R = 6, x = d.tw / 2 + 1.6;
    var wR = M.bone(0, x, -1, R), wL = M.bone(0, -x, -1, R);
    M.wheel(wR, 0, 1, R, K.tire); M.wheel(wL, -1, 1, R, K.tire); M.wheels = [wR, wL]; M.wheelR = R;
    M.cbox(0, -x + 0.8, -3.5, 7.4, 2 * x - 1.6, 8, 1.2, rampOf('#2a3a6a'), 3, 0.05, null, 'veh');      // asiento
    M.cbox(0, -x + 0.8, -4.6, 7.4, 2 * x - 1.6, 1.2, 9.5, rampOf('#2a3a6a'), 4, 0.05, null, 'veh');    // respaldo
    M.cbox(0, x - 0.8, -4.8, 7.4, 0.8, 0.8, 10.5, fr, 5, 0, null, 'veh'); M.cbox(0, -x, -4.8, 7.4, 0.8, 0.8, 10.5, fr, 6, 0, null, 'veh');
    M.cbox(0, x - 1, 3.5, 1, 0.8, 0.8, 7, fr, 7, 0, null, 'veh'); M.cbox(0, -x + 0.2, 3.5, 1, 0.8, 0.8, 7, fr, 8, 0, null, 'veh');
    M.cbox(0, x - 1.6, 4, 0, 1.4, 2.2, 2.2, K.tire, 9, 0, null, 'veh'); M.cbox(0, -x + 0.2, 4, 0, 1.4, 2.2, 2.2, K.tire, 10, 0, null, 'veh');
    M.cbox(0, -x + 1.4, 3.8, 1.8, 2 * x - 2.8, 3, 0.7, fr, 11, 0, null, 'veh');                     // apoyapiés
  }
  var LOADS = { frutas: ['#e8742e', '#d83a2a', '#f2c81c', '#7ab030'], verduras: ['#3a9a3a', '#6ac040', '#2a7a2a', '#c8d850'], chatarra: ['#6a6e72', '#8c949a', '#5a5048', '#a8aca8'], jabas: ['#b88b5e', '#8a6a40', '#d8b07a', '#e8742e'] };
  function addCart(M, load) {
    var w = K.wood, y0 = 5;
    M.cbox(0, -5.5, y0, 6, 11, 14, 1, w, 3, 0.15, function (t, f) { if (f === 4) for (var y = 2; y < t.h; y += 4) hline(t, y, w[1]); }, 'veh');
    M.cbox(0, -5.5, y0, 7, 0.8, 14, 4, w, 4, 0.1, null, 'veh'); M.cbox(0, 4.7, y0, 7, 0.8, 14, 4, w, 5, 0.1, null, 'veh');
    M.cbox(0, -5.5, y0 + 13.2, 7, 11, 0.8, 4, w, 6, 0.1, null, 'veh'); M.cbox(0, -5.5, y0, 7, 11, 0.8, 3, w, 7, 0.1, null, 'veh');
    M.cbox(0, -4.6, y0 - 7, 6.2, 0.9, 8, 0.9, w, 8, 0, null, 'veh'); M.cbox(0, 3.7, y0 - 7, 6.2, 0.9, 8, 0.9, w, 9, 0, null, 'veh');   // varas
    var wh = M.bone(0, 0, y0 + 11, 3); M.wheel(wh, -1, 2, 3, K.tire); M.wheels = [wh]; M.wheelR = 3;
    M.cbox(0, -5, y0 + 1, 0, 1, 1, 6, w, 10, 0, null, 'veh'); M.cbox(0, 4, y0 + 1, 0, 1, 1, 6, w, 11, 0, null, 'veh');                 // patas
    var cols = LOADS[load] || LOADS.frutas, R = rng(strHash(load || 'x'));
    for (var i = 0; i < 14; i++) { var s = 2 + R() * 1.6; M.cbox(0, -4.6 + R() * 7.6, y0 + 1 + R() * 10.5, 7 + R() * 3.2, s, s, s, rampOf(cols[i % 4]), 20 + i, 0.15, null, 'veh'); }
  }
  function addCrutches(M, d) {
    var top = d.hip + d.torso - 1.5;
    var cR = M.bone(0, d.tw / 2 + d.at + 0.4, 0, top), cL = M.bone(0, -(d.tw / 2 + d.at + 0.4), 0, top);
    [cR, cL].forEach(function (b, i) {
      M.cbox(b, -0.5, -0.5, -top, 1, 1, top, K.metal, 3 + i, 0, null, 'veh');
      M.cbox(b, -0.7, -1.6, -0.6, 1.4, 3.2, 0.9, rampOf('#3a3a42'), 5 + i, 0, null, 'veh');
      M.cbox(b, -0.7, -0.7, -top * 0.45, 1.4, 2.2, 0.7, K.metal, 7 + i, 0, null, 'veh');
    });
    M.crutch = [cR, cL];
  }

  /* =====================================================================================================
   *  Looks: de las tablas del arte (zlook) o medidos del sprite
   * ===================================================================================================== */
  function N4(r) { return r ? r.map(function (c) { return c >>> 0; }) : null; }
  var LOOKS = {};
  function zombieLookFromTable(skin) {
    var ZL = ACH.sprites && ACH.sprites.zlook, e = ZL && ZL.skins && ZL.skins[skin];
    if (!e) return null;
    var sp = e.spec, bd = e.bd, ou = e.ou || {}, T = ZL.TONES, Hh = ZL.HAIRS;
    var L = {
      H: bd.hpx, head: bd.head - 0.5, hip: (bd.legD || 8) + 1.5, torso: bd.torso + 1, tw: (bd.tw || 9) - 1, fat: bd.fat, thin: bd.thin, hunch: bd.hunch, belly: bd.belly,
      skin: N4(T[sp.tone || 'verde'] || T.verde), hair: { s: sp.hair || 'corto', c: N4(Hh[sp.hc || 'negro'] || Hh.negro) },
      top: N4(ou.top), slv: ou.slv || 'long', slvR: N4(ou.slvR), bot: N4(ou.bot || ou.top), legs: ou.legs, shoe: N4(ou.shoe), sandal: ou.sandal,
      hat: ou.hat ? { k: ou.hat, c: N4(ou.hatR || ou.top) } : null, deco: e.senora ? sp.outfit : sp.outfit, trim: N4(ou.trim), shirt: N4(ou.shirt),
      legPat: ou.legPat, stripeLeg: ou.stripe ? ou.stripe >>> 0 : 0, eyes: 'zombie', mouth: hash(sp.seed || 3) < 0.4 ? 'slack' : 'closed', blood: sp.blood || 0, faceBlood: sp.faceBlood, rot: 1,
      seed: sp.seed || 1, bag: ou.bag && !sp.noBag ? N4(ou.bag) : null, apron: N4(ou.apron)
    };
    if (e.senora) {
      L.zombieArms = false; L.mouth = 'wide';
      if (ou.skirt) L.skirt = { c: ou.skirt.r === 'apron' ? N4(ou.apron) : N4(ou.bot), hem: ou.skirt.hemC, flowers: ou.skirt.flowers, gingham: ou.skirt.gingham, apron: sp.outfit === 'olla' ? N4(ou.apron) : null, len: 1.3 };
      if (sp.outfit === 'olla') L.skirt = { c: N4(ou.bot), apron: N4(ou.apron), len: 1.3 };
      L.acc = [sp.kind === 'olla' ? { k: 'olla' } : { k: 'balde', c: ZL.BUCKETS && ZL.BUCKETS[sp.bucket] ? N4(ZL.BUCKETS[sp.bucket]) : null }];
      if (sp.hair === 'largo') L.hair.s = 'trenzas';
      if (sp.outfit === 'bata') L.hair.s = 'rulos';
    }
    L.veh = { bike: sp.bike, board: sp.board, box: sp.box, load: sp.load };
    return L;
  }
  // Mide un sprite (de pie, mirando a la derecha, pies en ax/ay): alto, pelo, piel, ropa de arriba y de abajo, zapatos
  function lookFromSprite(c, extra) {
    if (!c || !c.width) return null;
    var g = null; try { g = c.getContext('2d'); } catch (e) { g = null; }
    if (!g) return null;
    var id; try { id = g.getImageData(0, 0, c.width, c.height); } catch (e) { return null; }
    var w = c.width, h = c.height, d = new Uint32Array(id.data.buffer), top = h, bot = -1, x, y;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) if ((d[y * w + x] >>> 24) >= 128) { if (y < top) top = y; bot = y; }
    if (bot < 0) return null;
    var ay = c.ay === undefined ? h : c.ay; bot = Math.min(bot, ay - 1);
    var Hs = bot - top + 1;
    function dom(y0, y1, frontOnly, avoid) {
      var hist = {}, best = null, bn = 0;
      for (var yy = Math.max(0, Math.round(top + Hs * y0)); yy <= Math.min(bot, Math.round(top + Hs * y1)); yy++) {
        var xa = w, xb = -1;
        for (var xx = 0; xx < w; xx++) if ((d[yy * w + xx] >>> 24) >= 128) { if (xx < xa) xa = xx; xb = xx; }
        if (xb < 0) continue;
        var mid = (xa + xb) / 2;
        for (xx = xa; xx <= xb; xx++) {
          if (frontOnly && xx < mid) continue;
          var cc = d[yy * w + xx]; if ((cc >>> 24) < 128) continue;
          var l = lum(cc); if (l < 26 || l > 246) continue;
          if (avoid && cdist(cc, avoid) < 40) continue;
          var k = ((cc & 0xf0) | ((cc >>> 8) & 0xf0) << 4 | ((cc >>> 16) & 0xf0) << 8);
          var e = hist[k] || (hist[k] = { n: 0, r: 0, g: 0, b: 0 }); e.n++; e.r += cc & 255; e.g += (cc >>> 8) & 255; e.b += (cc >>> 16) & 255;
          if (e.n > bn) { bn = e.n; best = e; }
        }
      }
      return best ? rgbC(best.r / best.n, best.g / best.n, best.b / best.n) : null;
    }
    // piel: el color con más pinta de piel (r > g > b, ni muy claro ni muy oscuro) en la franja de la cara
    function skinPick(y0, y1) {
      var hist = {}, best = null, bs = 0;
      for (var yy = Math.max(0, Math.round(top + Hs * y0)); yy <= Math.min(bot, Math.round(top + Hs * y1)); yy++) for (var xx = 0; xx < w; xx++) {
        var cc = d[yy * w + xx]; if ((cc >>> 24) < 128) continue;
        var r = cc & 255, g2 = (cc >>> 8) & 255, b2 = (cc >>> 16) & 255, l = (r * 3 + g2 * 6 + b2) / 10;
        if (!(r > g2 && g2 >= b2 * 0.85 && r - b2 > 25 && l > 60 && l < 225 && r - g2 < 90)) continue;
        var k = ((cc & 0xf0) | ((cc >>> 8) & 0xf0) << 4 | ((cc >>> 16) & 0xf0) << 8);
        var e = hist[k] || (hist[k] = { n: 0, r: 0, g: 0, b: 0 }); e.n++; e.r += r; e.g += g2; e.b += b2;
        if (e.n > bs) { bs = e.n; best = e; }
      }
      return best && bs >= 3 ? rgbC(best.r / best.n, best.g / best.n, best.b / best.n) : null;
    }
    // los bordes (izquierdo y derecho) de una franja: pelo al costado de la cara, mangas al costado del torso
    function sides(y0, y1, avoid, avoid2) {
      var hist = {}, best = null, bn = 0;
      for (var yy = Math.max(0, Math.round(top + Hs * y0)); yy <= Math.min(bot, Math.round(top + Hs * y1)); yy++) {
        var xa = w, xb = -1, xx;
        for (xx = 0; xx < w; xx++) if ((d[yy * w + xx] >>> 24) >= 128) { if (xx < xa) xa = xx; xb = xx; }
        if (xb < 0) continue;
        var ww2 = Math.max(1, Math.round((xb - xa + 1) * 0.2));
        for (xx = xa; xx <= xb; xx++) {
          if (xx > xa + ww2 && xx < xb - ww2) continue;
          var cc = d[yy * w + xx]; if ((cc >>> 24) < 128) continue;
          var l = lum(cc); if (l < 26 || l > 246) continue;
          if (avoid && cdist(cc, avoid) < 40) continue; if (avoid2 && cdist(cc, avoid2) < 40) continue;
          var k = ((cc & 0xf0) | ((cc >>> 8) & 0xf0) << 4 | ((cc >>> 16) & 0xf0) << 8);
          var e = hist[k] || (hist[k] = { n: 0, r: 0, g: 0, b: 0 }); e.n++; e.r += cc & 255; e.g += (cc >>> 8) & 255; e.b += (cc >>> 16) & 255;
          if (e.n > bn) { bn = e.n; best = e; }
        }
      }
      return best ? rgbC(best.r / best.n, best.g / best.n, best.b / best.n) : null;
    }
    var skin = skinPick(0.08, 0.3) || dom(0.12, 0.26, true) || C('#b08060');
    var crown = dom(0, 0.07, false, skin), hairS = sides(0.1, 0.24, skin) || crown;
    var topC = dom(0.34, 0.56, false, skin) || C('#6a6a7a'), slvC = sides(0.36, 0.5, skin, null), botC = dom(0.68, 0.88, false, skin) || topC, shoe = dom(0.94, 1) || C('#2a2520');
    var L = { H: Math.max(14, Hs), skin: rampOf(skin), hair: hairS && cdist(hairS, skin) > 30 ? { s: 'corto', c: rampOf(hairS) } : { s: 'calvo' },
      top: rampOf(topC), bot: rampOf(botC), shoe: rampOf(shoe), slv: 'long', seed: strHash((extra && extra.key) || Hs) % 9973 };
    // gorra o sombrero: la coronilla no es del color del pelo y tiene color (o es muy clara)
    if (crown && hairS && cdist(crown, hairS) > 60 && cdist(crown, skin) > 40) L.hat = { k: Hs > 30 && (sides(0.05, 0.1) && cdist(sides(0.05, 0.1), crown) < 30) && wideTop() ? 'sombrero' : 'gorra', c: rampOf(crown) };
    function wideTop() {   // el ala del sombrero: la franja de arriba es tan ancha como los hombros
      function wid(y) { var yy = Math.round(top + Hs * y), xa = w, xb = -1; for (var xx = 0; xx < w; xx++) if ((d[yy * w + xx] >>> 24) >= 128) { if (xx < xa) xa = xx; xb = xx; } return xb - xa; }
      return wid(0.1) > wid(0.38) * 0.85;
    }
    if (L.hat) L.H = Math.max(14, L.H - 2);
    if (L.hair.s === 'corto') { var hl = sides(0.3, 0.42, skin); if (hl && cdist(hl, hairS) < 24 && cdist(hl, topC) > 40) L.hair.s = 'largo'; }
    if (slvC && cdist(slvC, skin) < 30) L.slv = 'short';
    else if (slvC && cdist(slvC, topC) > 50) L.slvR = rampOf(slvC);   // chaleco o casaca abierta: las mangas son de otro color
    if (cdist(botC, skin) < 30) { L.bot = rampOf(topC); L.legs = 'short'; }
    return L;
  }
  function merge(L, o) { if (!o) return L; for (var k in o) if (o[k] !== undefined) L[k] = (k === 'skin' || k === 'top' || k === 'bot' || k === 'shoe' || k === 'slvR' || k === 'trim' || k === 'apron' || k === 'shirt' || k === 'gloves') ? R4(o[k]) : o[k]; if (o.hair && o.hair.c) L.hair = { s: o.hair.s || 'corto', c: R4(o.hair.c) }; if (o.hat && o.hat.c) L.hat = { k: o.hat.k, c: R4(o.hat.c), band: o.hat.band }; return L; }

  /* =====================================================================================================
   *  Estado de animación por entidad (WeakMap): rumbo, fase del paso, velocidad, mirada
   * ===================================================================================================== */
  var STATE = typeof WeakMap === 'function' ? new WeakMap() : null;
  function stOf(o) {
    if (!STATE) return o.__c3 || (o.__c3 = { n: 0 });
    var s = STATE.get(o); if (!s) { s = { n: 0 }; STATE.set(o, s); } return s;
  }
  // avanza el rumbo y la fase con la posición: moving = se movió de verdad
  function track(st, x, y, dt, faceHint, stride) {
    if (st.n === 0) { st.x = x; st.y = y; st.yaw = faceHint === undefined ? 0 : faceHint; st.ph = hash(Math.round(x * 13 + y * 7)) * TAU; st.v = 0; st.t = hash(Math.round(x + y)) * 10; }
    var dx = x - st.x, dy = y - st.y, dd = Math.sqrt(dx * dx + dy * dy);
    if (dd > 40) dd = 0;   // teletransporte
    var v = dt > 0 ? dd / dt : 0; st.v += (v - st.v) * Math.min(1, dt * 8);
    if (dd > 0.05) { var want = Math.atan2(dy, dx); st.yaw += wrapA(want - st.yaw) * Math.min(1, dt * 7); }
    else if (faceHint !== undefined) st.yaw += wrapA(faceHint - st.yaw) * Math.min(1, dt * 4);
    st.ph += dd / (stride || 10) * Math.PI;
    st.x = x; st.y = y; st.n++; st.t += dt;
    return st;
  }

  /* =====================================================================================================
   *  Poses
   * ===================================================================================================== */
  function poseArr(M) { var p = new Float32Array(Math.max(M.bones.length, 16) * 6); return p; }
  function S(p, b, yaw, pit, rol) { var o = b * 6; p[o] = yaw || 0; p[o + 1] = pit || 0; p[o + 2] = rol || 0; }
  function T(p, b, dx, dy, dz) { var o = b * 6; p[o + 3] = dx || 0; p[o + 4] = dy || 0; p[o + 5] = dz || 0; }
  function addP(p, b, k, v) { p[b * 6 + k] += v; }
  // caminar (zombi o persona). a: {amp, zombieArms, lean, run}
  function walkPose(p, st, a) {
    var ph = st.ph, amp = (a.amp === undefined ? 1 : a.amp) * clamp(st.v / 18, 0, 1.25), s = Math.sin(ph), c = Math.cos(ph);
    S(p, HB.thR, 0, s * 0.62 * amp, 0); S(p, HB.thL, 0, -s * 0.62 * amp, 0);
    S(p, HB.shR, 0, -Math.max(0, -c) * 0.9 * amp - 0.05, 0); S(p, HB.shL, 0, -Math.max(0, c) * 0.9 * amp - 0.05, 0);
    T(p, HB.hips, 0, 0, -Math.abs(s) * 0.5 * amp);
    S(p, HB.hips, s * 0.1 * amp, 0, 0);
    S(p, HB.torso, -s * 0.12 * amp, -(a.lean || 0), c * 0.05 * amp);
    if (a.zombieArms) {
      var sway = Math.sin(st.t * 1.7 + (a.seed || 0)) * 0.1;
      S(p, HB.uaR, 0, 1.32 + sway + s * 0.12 * amp, -0.12); S(p, HB.faR, 0, 0.18 + Math.max(0, -s) * 0.15, 0);
      S(p, HB.uaL, 0, 1.22 - sway - s * 0.12 * amp, 0.12); S(p, HB.faL, 0, 0.28 + Math.max(0, s) * 0.15, 0);
    } else {
      S(p, HB.uaR, 0, -s * 0.55 * amp, -0.06); S(p, HB.faR, 0, 0.25 + Math.max(0, -s) * 0.4 * amp, 0);
      S(p, HB.uaL, 0, s * 0.55 * amp, 0.06); S(p, HB.faL, 0, 0.25 + Math.max(0, s) * 0.4 * amp, 0);
    }
  }
  function headLook(p, st, inst, cam, a) {
    // girar la cabeza hacia Alexander (si está delante), con bamboleo de zombi
    var dx = cam.ppx - inst.x, dy = cam.ppy - inst.y, want = wrapA(Math.atan2(dy, dx) - inst.yaw), dist = Math.sqrt(dx * dx + dy * dy);
    var hy = Math.abs(want) < 1.9 && dist < (a.lookR || 160) ? clamp(want, -1.05, 1.05) : 0;
    st.hy = (st.hy || 0) + (hy - (st.hy || 0)) * Math.min(1, (cam.dt || 0.016) * 5);
    var wob = a.zombie ? 1 : 0.25, t = st.t + (a.seed || 0);
    var up = a.zombie ? 0 : clamp(Math.atan2(cam.eye - (inst.d ? inst.d.H * 0.9 : 25), Math.max(8, dist)) * 0.8, -0.3, 0.35);
    S(p, HB.head, st.hy + Math.sin(t * 0.8) * 0.12 * wob, -0.06 * wob + Math.sin(t * 1.3) * 0.07 * wob + up, Math.sin(t * 0.9) * 0.2 * wob);
  }
  function zero(p) { p.fill(0); }

  /* ---------- poses por forma de moverse (loco) ---------- */
  function poseZombie(inst, z, cam) {
    var M = inst.model, p = inst.pose, st = inst.st, d = M.d, L = M.L, loco = z.loco || 'camina', seed = (L.seed || 1) * 0.37, t = st.t;
    zero(p);
    var zArms = L.zombieArms !== false;
    var tell = z.tell > 0 || z.lungeTell > 0, lunge = z.lungeT > 0, attack = z.state === 'atacar', hurt = z.state === 'golpeado' || z.clangT > 0;
    var a = { zombieArms: zArms, lean: 0.12 + (d.hunch ? 0.25 : 0), seed: seed, zombie: true };
    switch (loco) {
      case 'silla': {
        T(p, HB.hips, 0, -0.8, 8.2 - d.hip); S(p, HB.thR, 0, 1.5, 0); S(p, HB.thL, 0, 1.5, 0); S(p, HB.shR, 0, -1.45, 0); S(p, HB.shL, 0, -1.45, 0);
        var push = Math.sin(st.ph * 0.6);
        S(p, HB.torso, 0, -0.18 - push * 0.1, 0);
        S(p, HB.uaR, 0, 0.25 + push * 0.5, -0.35); S(p, HB.faR, 0, 0.4, 0); S(p, HB.uaL, 0, 0.25 + push * 0.5, 0.35); S(p, HB.faL, 0, 0.4, 0);
        if (tell || attack) { S(p, HB.uaR, 0, 1.4, -0.1); S(p, HB.uaL, 0, 1.3, 0.1); }
        spin(M, p, st); break;
      }
      case 'gusano': {   // boca abajo, arrastrándose con los brazos
        S(p, HB.base, 0, -1.5, 0); T(p, HB.base, 0, 0, d.td * 0.5 + 0.2);
        T(p, HB.base, 0, -d.hip - d.torso * 0.5, d.td * 0.5 + 0.2);
        var cr = Math.sin(st.ph * 0.7);
        S(p, HB.uaR, 0, 2.6 + cr * 0.45, -0.25); S(p, HB.faR, 0, 0.3 + Math.max(0, cr) * 0.6, 0);
        S(p, HB.uaL, 0, 2.6 - cr * 0.45, 0.25); S(p, HB.faL, 0, 0.3 + Math.max(0, -cr) * 0.6, 0);
        S(p, HB.thR, 0, -0.1 + cr * 0.12, -0.1); S(p, HB.thL, 0, -0.1 - cr * 0.12, 0.1); S(p, HB.shR, 0, -0.3, 0); S(p, HB.shL, 0, -0.5, 0);
        S(p, HB.torso, cr * 0.08, 0, cr * 0.08);
        S(p, HB.head, 0, 0.75 + Math.sin(t * 2) * 0.08, Math.sin(t * 1.1) * 0.2); return;
      }
      case 'cuatro': {   // en cuatro patas, galope
        var g = st.ph * 0.9, gs = Math.sin(g), gc = Math.cos(g), am = clamp(st.v / 25, 0.2, 1.2);
        var low = d.hip - (d.ua + d.fa) * 0.55;
        T(p, HB.hips, 0, -2, -Math.max(0, low) - 1 + Math.abs(gs) * 0.8 * am);
        S(p, HB.torso, 0, -1.25 + gc * 0.08 * am, 0);
        S(p, HB.uaR, 0, 1.25 + gs * 0.55 * am, -0.08); S(p, HB.uaL, 0, 1.25 + Math.sin(g + 0.5) * 0.55 * am, 0.08);
        S(p, HB.faR, 0, 0.1 + Math.max(0, gc) * 0.5 * am, 0); S(p, HB.faL, 0, 0.1 + Math.max(0, -gc) * 0.5 * am, 0);
        S(p, HB.thR, 0, 0.55 - gs * 0.5 * am, 0); S(p, HB.thL, 0, 0.55 - Math.sin(g + 0.5) * 0.5 * am, 0);
        S(p, HB.shR, 0, -0.9 - Math.max(0, gc) * 0.4, 0); S(p, HB.shL, 0, -0.9 - Math.max(0, -gc) * 0.4, 0);
        S(p, HB.head, 0, 1.0 + gc * 0.1, Math.sin(t) * 0.15);
        if (z.leap === 1 || tell) { S(p, HB.uaR, 0, 2.3, -0.2); S(p, HB.uaL, 0, 2.3, 0.2); S(p, HB.torso, 0, -0.95, 0); }
        return;
      }
      case 'skate': {
        T(p, HB.base, 0, 0, 2.4); T(p, HB.hips, 0, 0, -1.4);
        S(p, HB.hips, 0.9, 0, 0); S(p, HB.torso, -0.6, -0.15, 0);
        S(p, HB.thR, 0, 0.55, -0.12); S(p, HB.shR, 0, -0.8, 0); S(p, HB.thL, 0, 0.4, 0.12); S(p, HB.shL, 0, -0.65, 0);
        var bal = Math.sin(t * 2.4 + seed) * 0.2;
        S(p, HB.uaR, 0, 0.3, -1.15 + bal); S(p, HB.uaL, 0, 0.3, 1.15 + bal); S(p, HB.faR, 0, 0.3, 0); S(p, HB.faL, 0, 0.3, 0);
        headLook(p, st, inst, cam, a); addP(p, HB.head, 0, -0.6); break;
      }
      case 'bici': case 'moto': {
        var moto = loco === 'moto', seatZ = moto ? 4.6 + 4.4 : 5.2 + 8.2, pd = st.ph * (moto ? 0 : 0.5);
        T(p, HB.hips, 0, moto ? -2.5 : -2.4, seatZ - d.hip + 0.8);
        S(p, HB.torso, 0, moto ? -0.35 : -0.55, 0);
        S(p, HB.thR, 0, 1.15 + Math.sin(pd) * 0.4, -0.05); S(p, HB.shR, 0, -1.0 - Math.cos(pd) * 0.45, 0);
        S(p, HB.thL, 0, 1.15 - Math.sin(pd) * 0.4, 0.05); S(p, HB.shL, 0, -1.0 + Math.cos(pd) * 0.45, 0);
        if (moto) { S(p, HB.thR, 0, 1.3, -0.25); S(p, HB.shR, 0, -1.2, 0); S(p, HB.thL, 0, 1.3, 0.25); S(p, HB.shL, 0, -1.2, 0); }
        S(p, HB.uaR, 0, 1.0, -0.15); S(p, HB.faR, 0, 0.35, 0); S(p, HB.uaL, 0, 1.0, 0.15); S(p, HB.faL, 0, 0.35, 0);
        headLook(p, st, inst, cam, a); addP(p, HB.head, 1, 0.4);
        spin(M, p, st); break;
      }
      case 'carretilla': {
        walkPose(p, st, { amp: 0.9, zombieArms: false, lean: 0.25 });
        S(p, HB.uaR, 0, 1.0, -0.05); S(p, HB.faR, 0, 0.35, 0); S(p, HB.uaL, 0, 1.0, 0.05); S(p, HB.faL, 0, 0.35, 0);
        headLook(p, st, inst, cam, a); spin(M, p, st); break;
      }
      case 'muletas': {   // brazos en las muletas, el cuerpo se balancea entre ellas, una pierna colgando
        var sw = Math.sin(st.ph * 0.55), am2 = clamp(st.v / 12, 0, 1);
        T(p, HB.hips, 0, -sw * 1.2 * am2, -Math.abs(Math.cos(st.ph * 0.55)) * 0.6 * am2);
        S(p, HB.torso, 0, -0.15 - sw * 0.1, 0);
        S(p, HB.uaR, 0, 0.1, -0.35); S(p, HB.uaL, 0, 0.1, 0.35); S(p, HB.faR, 0, 0.5, 0); S(p, HB.faL, 0, 0.5, 0);
        S(p, HB.thR, 0, 0.35 + sw * 0.2, 0); S(p, HB.shR, 0, -1.1, 0); S(p, HB.thL, 0, -sw * 0.3 * am2, 0); S(p, HB.shL, 0, -0.1, 0);
        if (M.crutch) { S(p, M.crutch[0], 0, sw * 0.35 * am2, -0.08); S(p, M.crutch[1], 0, sw * 0.35 * am2, 0.08); }
        if (z.pokeT > 0) { S(p, HB.uaR, 0, 1.4, -0.1); if (M.crutch) S(p, M.crutch[0], 0, 1.3, 0); }
        headLook(p, st, inst, cam, a); break;
      }
      case 'cojo': {
        var hop = z.hop === 0 ? 0.15 : 1;
        walkPose(p, st, { amp: 0.8 * hop, zombieArms: zArms, lean: 0.2, seed: seed });
        S(p, HB.thR, 0, -0.1 + Math.sin(st.ph) * 0.08, -0.12); S(p, HB.shR, 0, -0.05, 0);   // la pierna tiesa que se arrastra
        S(p, HB.hips, 0, 0, Math.sin(st.ph) * 0.14 * hop);
        T(p, HB.hips, 0, 0, -Math.abs(Math.sin(st.ph)) * 1.2 * hop);
        headLook(p, st, inst, cam, a); break;
      }
      case 'cantor': {
        walkPose(p, st, { amp: 0.8, zombieArms: false, lean: -0.05 });
        S(p, HB.uaR, 0, 2.7 + Math.sin(t * 3) * 0.2, -0.3); S(p, HB.faR, 0, 0.3, 0);
        S(p, HB.uaL, 0, 0.9, 0.5); S(p, HB.faL, 0, 1.3, 0);
        headLook(p, st, inst, cam, a); addP(p, HB.head, 1, 0.35); break;
      }
      default: {
        if (L.zombieArms === false && L.acc && L.acc.length) {   // señoras con olla o balde
          walkPose(p, st, { amp: 0.9, zombieArms: false, lean: 0.05 });
          S(p, HB.uaR, 0, 0.75, -0.1); S(p, HB.faR, 0, 0.6, 0); S(p, HB.uaL, 0, 0.75, 0.1); S(p, HB.faL, 0, 0.6, 0);
          if (z.zpose === 'windup') { S(p, HB.uaR, 0, -0.5, -0.2); S(p, HB.faR, 0, 1.6, 0); S(p, HB.uaL, 0, -0.5, 0.2); S(p, HB.faL, 0, 1.6, 0); S(p, HB.torso, 0, 0.25, 0); }
          else if (z.zpose === 'attack') { S(p, HB.uaR, 0, 1.9, -0.1); S(p, HB.faR, 0, 0.2, 0); S(p, HB.uaL, 0, 1.9, 0.1); S(p, HB.faL, 0, 0.2, 0); S(p, HB.torso, 0, -0.35, 0); }
        } else walkPose(p, st, a);
        headLook(p, st, inst, cam, a);
      }
    }
    // ataque: amago (se agacha), embestida, mordisco
    if (loco !== 'gusano' && loco !== 'cuatro' && loco !== 'silla') {
      if (tell) { addP(p, HB.torso, 1, -0.35); T(p, HB.hips, 0, -0.5, -1.4 + p[HB.hips * 6 + 5]); if (zArms) { S(p, HB.uaR, 0, 1.75, -0.25); S(p, HB.uaL, 0, 1.75, 0.25); S(p, HB.faR, 0, 0.6, 0); S(p, HB.faL, 0, 0.6, 0); } }
      else if (lunge || attack) {
        var bite = Math.sin(t * 14) * 0.5 + 0.5;
        addP(p, HB.torso, 1, -0.3 - bite * 0.15); addP(p, HB.head, 1, -0.2);
        if (zArms) { S(p, HB.uaR, 0, 1.6 + bite * 0.25, -0.05 - bite * 0.2); S(p, HB.uaL, 0, 1.6 + (1 - bite) * 0.25, 0.05 + bite * 0.2); S(p, HB.faR, 0, 0.05, 0); S(p, HB.faL, 0, 0.05, 0); }
      }
    }
    if (hurt) {   // el golpe: se va para atrás
      var k = clamp(z.stunT > 0 ? z.stunT / 0.25 : 0.6, 0, 1);
      addP(p, HB.torso, 1, 0.45 * k); addP(p, HB.head, 1, 0.4 * k); addP(p, HB.uaR, 2, -0.6 * k); addP(p, HB.uaL, 2, 0.6 * k);
    }
  }
  function spin(M, p, st) {
    if (!M.wheels) return;
    var a = -(st.dist || 0) / (M.wheelR || 5);
    for (var i = 0; i < M.wheels.length; i++) S(p, M.wheels[i], 0, a, 0);
  }

  /* =====================================================================================================
   *  Zombis
   * ===================================================================================================== */
  // por tipo de zombie (comportamiento / nivel): retoques del look. Los módulos de nivel lo llenan con
  // (ACH.c3tipos = ACH.c3tipos || {}).tipo = {...} | function (z, L) {...}, aunque carguen antes que este archivo.
  var ZTYPE = ACH.c3tipos = ACH.c3tipos || {};
  // y su pose: ACH.c3poses[tipo] = function (p, HB, t, st, inst, z) { ...setP/setT/addP sobre la animación de zombie... }
  var ZPOSE = ACH.c3poses = ACH.c3poses || {};
  function zombieLook(z, spr) {
    var skin = z.skin || ('t:' + z.type), key = skin + '|' + z.type + (z.sling ? 's' : '') + (z.brInst || '');
    if (LOOKS[key] !== undefined) return LOOKS[key];
    var L = zombieLookFromTable(z.skin);
    if (!L) {
      var src = null, Z = ACH.sprites && ACH.sprites.zvar, set = Z && z.skin && Z[z.skin];
      if (set && set.move && set.move[0]) src = set.move[0];
      else if (spr) src = spr;
      L = lookFromSprite(src, { key: key });
      if (L) { L.eyes = 'zombie'; L.rot = 1; L.mouth = 'slack'; }
    }
    if (!L) { LOOKS[key] = null; return null; }
    var tt = ZTYPE[z.type]; if (typeof tt === 'function') tt = tt(z, L);
    if (tt) merge(L, tt);
    if (z.type === 'ciego') { L.eyes = 'blind'; }
    if (z.type === 'cobrador') { L.mouth = 'wide'; if (!L.fanny) L.fanny = rampOf('#3a2a1a'); }
    if (z.type === 'escolar' && !L.bag && !L.backpack) L.backpack = rampOf(['#c43a34', '#2a6ad8', '#3aa060', '#e8be22'][(L.seed || 1) % 4]);
    if (z.loco === 'cantor') L.mouth = 'wide';
    L.key = key;
    LOOKS[key] = L;
    return L;
  }
  var MODELS = {};
  function modelFor(L, loco) {
    var key = L.key + '#' + (loco || '');
    var M = MODELS[key]; if (M) return M;
    M = buildHumanoid(L);
    var v = L.veh || {};
    if (loco === 'bici') addBike(M, v.bike || 'rojo', false);
    else if (loco === 'moto') addBike(M, v.bike || 'negro', true, v.box || 'amarillo');
    else if (loco === 'skate') addSkate(M, v.board || 'rojo');
    else if (loco === 'silla') addChair(M, M.d);
    else if (loco === 'carretilla') addCart(M, v.load || 'frutas');
    else if (loco === 'muletas') addCrutches(M, M.d);
    else if (/^manta/.test(loco || '')) addManta(M, +loco.slice(5));
    MODELS[key] = M;
    return M;
  }
  // la frazada de los dormidos (huella.js): del pecho a los pies, con franjas; los brazos quedan adentro
  function addManta(M, k) {
    var d = M.d, c = ((ACH.huella && ACH.huella.MANTA) || [['#8a2f3c', '#d8a63a', '#2f6a70']])[k] || ['#8a2f3c', '#d8a63a', '#2f6a70'], w = d.tw + d.at * 2 + 0.8, q = d.td + 1.6, l = d.thigh + d.shin - 1, r = R4(c[0]);
    var fr = function (t, f) { if (f < 4) for (var y = 0; y < t.h; y++) { var m = y % 7; if (m === 2 || m === 5) hline(t, y, C(c[1])); else if (m > 2 && m < 5) hline(t, y, C(c[2])); } };
    M.cbox(HB.torso, -w / 2, -q / 2, -0.4, w, q, d.torso * 0.84, r, 311 + k, 0.1, fr, 'manta'); M.cbox(HB.hips, -w / 2, -q / 2, -l, w, q, l + 0.2, r, 317 + k, 0.1, fr, 'manta');
  }
  function forZombie(z, spr, cam) {
    if (!P.on) return null;
    if (z.soc || z.social) return null;   // músicos y bailarines del concierto (social.js): su sprite
    var L = null; try { L = zombieLook(z, spr); } catch (e) { warnOnce('look', e); L = null; }
    if (!L) return null;
    var M = modelFor(L, z.duerme ? 'manta' + Math.abs(Math.round(z.x * 7 + z.y)) % 3 : z.loco);
    var st = stOf(z), dt = cam.dt || 0.016;
    var hint = z.face !== undefined ? z.face : (z.state === 'perseguir' || z.state === 'atacar' ? Math.atan2(cam.ppy - z.y, cam.ppx - z.x) : undefined);
    var ox = st.x, oy = st.y;
    track(st, z.x, z.y, dt, hint, (M.d.H || 28) * 0.42);
    if (st.n > 1) st.dist = (st.dist || 0) + Math.sqrt((z.x - ox) * (z.x - ox) + (z.y - oy) * (z.y - oy));
    if ((z.state === 'atacar' || z.tell > 0 || z.lungeTell > 0) && z.loco !== 'bici' && z.loco !== 'moto') st.yaw += wrapA(Math.atan2(cam.ppy - z.y, cam.ppx - z.x) - st.yaw) * Math.min(1, dt * 8);
    var inst = st.inst || (st.inst = { pose: null, model: null });
    if (inst.model !== M) { inst.model = M; inst.pose = poseArr(M); }
    inst.x = z.x; inst.y = z.y; inst.z = z.z || 0; inst.yaw = st.yaw; inst.st = st; inst.d = M.d; inst.scale = 1;
    inst.flash = 0;
    if (z.state === 'muerto') {
      if (!P.corpses) return null;
      var ft = clamp((z.deadT || 0) / 0.42, 0, 1), e = ft * ft;
      poseZombie(inst, z, cam);
      var lyingFwd = z.loco === 'gusano';
      if (!lyingFwd) { S(inst.pose, HB.base, 0, e * 1.52, 0); T(inst.pose, HB.base, 0, 0, e * (M.d.td * 0.5)); }
      S(inst.pose, HB.uaR, 0, 2.6 * e, -0.6 * e); S(inst.pose, HB.uaL, 0, 2.2 * e, 0.7 * e); S(inst.pose, HB.head, 0.5 * e, 0.3 * e, 0);
      if (z.duerme) { [HB.uaR, HB.faR, HB.uaL, HB.faL, HB.thR, HB.shR, HB.thL, HB.shL, HB.torso, HB.hips].forEach(function (b) { S(inst.pose, b, 0, 0, 0); }); S(inst.pose, HB.head, 0.4 + Math.sin(st.t * 1.5) * 0.03, 0.05, 0); }   // dormido: bien arropado
      if (z.deadT < 0.08) inst.flash = 0.7;
      inst.alpha = z.deadT > 9 ? Math.max(0, 10 - z.deadT) : 1;
      inst.dead = true;
      return inst;
    }
    inst.dead = false; inst.alpha = 1;
    poseZombie(inst, z, cam);
    if (z.alza > 0) { var al = z.alza / (z.alzaM || 1.25); al = al * al * (3 - 2 * al); S(inst.pose, HB.base, 0, -al * 1.52, 0); T(inst.pose, HB.base, 0, 0, al * (M.d.td * 0.5)); }   // terror.js: se levanta
    var zp = ZPOSE[z.type];   // la acción propia del tipo (declamar, tocar, lanzar…), después de la animación de zombie
    if (typeof zp === 'function') { try { zp(inst.pose, HB, st.t, st, inst, z); } catch (e2) { warnOnce('pose ' + z.type, e2); } }
    if ((z.state === 'golpeado' || z.clangT > 0) && z.stunT > 0.16) inst.flash = clamp((z.stunT - 0.16) * 7, 0, 0.6);
    return inst;
  }

  /* =====================================================================================================
   *  CUADRÚPEDOS (perros, gatos). look = {L (largo), H (alto a la cruz), body, belly, ear, nose, spots, tail ('up'|'down'|'curl'), cat}
   *  Huesos: 0 base · 1 cuerpo · 2 cabeza · 3/4 pata del. der/izq · 5/6 pata tras. der/izq · 7 cola · 8 mandíbula
   * ===================================================================================================== */
  var QB = { base: 0, body: 1, head: 2, fR: 3, fL: 4, bR: 5, bL: 6, tail: 7, jaw: 8 };
  function buildQuad(L) {
    var M = new Model(), len = L.L || 12, H = L.H || 9, leg = H * 0.52, bw = L.cat ? 3.4 : 4.4, bh = L.cat ? 3.4 : 4.2, hs = L.cat ? 3.8 : 4.6;
    var body = R4(L.body) || rampOf('#c89a64'), belly = R4(L.belly) || sh(body[2], 1.25) && rampOf(sh(body[2], 1.2)), ear = R4(L.ear) || rampOf(body[1]);
    var seed = L.seed || 5;
    M.kind = 'quad'; M.L = L; M.d = { H: H, len: len, leg: leg };
    var base = M.bone(-1, 0, 0, 0), bod = M.bone(base, 0, 0, leg + bh / 2);
    var head = M.bone(bod, 0, len / 2 - 0.5, bh * 0.35);
    var fR = M.bone(bod, bw / 2 - 0.8, len / 2 - 1.6, -bh / 2 + 0.4), fL = M.bone(bod, -bw / 2 + 0.8, len / 2 - 1.6, -bh / 2 + 0.4);
    var bR = M.bone(bod, bw / 2 - 0.8, -len / 2 + 1.6, -bh / 2 + 0.4), bL = M.bone(bod, -bw / 2 + 0.8, -len / 2 + 1.6, -bh / 2 + 0.4);
    var tail = M.bone(bod, 0, -len / 2, bh * 0.3), jaw = M.bone(head, 0, hs * 0.5, hs * 0.1);
    function spots(t, f) { if (L.spots) { var R = rng(seed + f * 7), sc = R4(L.spots); for (var i = 0; i < t.w * t.h / 30; i++) rect(t, R() * t.w, R() * t.h, 2 + R() * 3, 2 + R() * 2, sc[2]); } if (f === 5) t.d.fill(belly[2]); if (L.stripes && f !== 5) { var st = R4(L.stripes); for (var x = 1; x < t.w; x += 4) vline(t, x, st[1]); } }
    M.cbox(bod, -bw / 2, -len / 2, -bh / 2, bw, len, bh, body, seed, 0.14, spots, 'body');
    if (!L.cat) M.cbox(bod, -bw / 2 - 0.3, len / 2 - 4, -bh / 2 + 0.2, bw + 0.6, 3.6, bh + 0.5, body, seed + 1, 0.14, spots, 'body');   // pecho
    // cabeza: cráneo, hocico, orejas, ojos, nariz
    M.cbox(head, -hs / 2, -hs * 0.35, -hs * 0.2, hs, hs * 0.85, hs * 0.9, body, seed + 2, 0.1, function (t, f) {
      if (f === 2) { var ey = Math.round(t.h * 0.35); rect(t, 1, ey, 2, 2, L.cat ? C('#c8d040') : K.pupil); rect(t, t.w - 3, ey, 2, 2, L.cat ? C('#c8d040') : K.pupil); if (L.cat) { px(t, 2, ey, K.pupil); px(t, t.w - 2, ey, K.pupil); } }
      if (f === 0 || f === 1) { var ey2 = Math.round(t.h * 0.35); rect(t, f === 0 ? t.w - 3 : 1, ey2, 2, 2, L.cat ? C('#c8d040') : K.pupil); }
      if (L.mask && f !== 3 && f !== 4) rect(t, 0, t.h * 0.15, t.w, t.h * 0.45, R4(L.mask)[1]);
    }, 'head');
    var sn = L.cat ? 1.2 : 2.6;
    M.cbox(head, -hs * 0.3, hs * 0.48, -hs * 0.18, hs * 0.6, sn, hs * 0.42, L.cat ? body : belly, seed + 3, 0.05, function (t, f) { if (f === 2) { rect(t, t.w / 2 - 2, 0, 4, 2, C(L.nose || '#2a1a1a')); } }, 'head');
    M.cbox(jaw, -hs * 0.26, 0, -0.6, hs * 0.52, sn * 0.9, 0.8, belly, seed + 4, 0, function (t, f) { if (f === 4) t.d.fill(C('#7a2a3a')); }, 'head');
    var ew = L.cat ? 1.4 : 1.6, eh = L.cat ? 1.8 : (L.earsUp ? 2.4 : 2.2);
    if (L.cat || L.earsUp) { M.cbox(head, -hs / 2 + 0.2, -0.4, hs * 0.65, ew, 1, eh, ear, seed + 5, 0, null, 'head'); M.cbox(head, hs / 2 - 0.2 - ew, -0.4, hs * 0.65, ew, 1, eh, ear, seed + 6, 0, null, 'head'); }
    else { M.cbox(head, -hs / 2 - 0.8, -0.6, -hs * 0.1, 1, 1.8, hs * 0.75, ear, seed + 5, 0.1, null, 'head'); M.cbox(head, hs / 2 - 0.2, -0.6, -hs * 0.1, 1, 1.8, hs * 0.75, ear, seed + 6, 0.1, null, 'head'); }
    // patas
    var lw = L.cat ? 1.1 : 1.5;
    [fR, fL, bR, bL].forEach(function (b, i) { M.cbox(b, -lw / 2, -lw / 2, -leg - 0.4, lw, lw, leg + 0.6, body, seed + 10 + i, 0.08, function (t, f) { if (f < 4) rect(t, 0, t.h - 2, t.w, 2, L.paws ? R4(L.paws)[2] : body[1]); }, 'leg'); });
    // cola
    var tl = L.cat ? len * 0.75 : len * 0.42;
    M.cbox(tail, -0.6, -tl, -0.6, 1.2, tl, 1.2, L.tailC ? R4(L.tailC) : body, seed + 20, 0.1, null, 'tail');
    return M;
  }
  function poseQuad(inst, ent, cam, mode) {
    var M = inst.model, p = inst.pose, st = inst.st, t = st.t + (M.L.seed || 0), v = st.v, cat = M.L.cat;
    zero(p);
    var run = v > 40, am = clamp(v / (run ? 60 : 25), 0, 1.1), g = st.ph * (run ? 0.7 : 1.1);
    if (v > 3 && mode !== 'sit' && mode !== 'sleep' && mode !== 'hide') {
      var a = run ? 0.75 : 0.5;
      S(p, QB.fR, 0, Math.sin(g) * a * am, 0); S(p, QB.bL, 0, Math.sin(g) * a * am, 0);
      S(p, QB.fL, 0, Math.sin(g + Math.PI) * a * am, 0); S(p, QB.bR, 0, Math.sin(g + Math.PI) * a * am, 0);
      if (run) { S(p, QB.bR, 0, Math.sin(g + 0.6) * a * am, 0); S(p, QB.bL, 0, Math.sin(g + 0.9) * a * am, 0); S(p, QB.body, 0, Math.sin(g) * 0.1, 0); }
      T(p, QB.body, 0, 0, Math.abs(Math.sin(g)) * 0.5 * am);
      S(p, QB.tail, Math.sin(t * 6) * 0.3, cat ? 0.9 : 0.6, 0);
    } else {
      S(p, QB.tail, Math.sin(t * (mode === 'bark' ? 14 : 5)) * 0.5, cat ? 0.6 : 0.8, 0);
      T(p, QB.body, 0, 0, Math.sin(t * 2) * 0.12);
    }
    // cabeza: mira a Alexander si está cerca
    var dx = cam.ppx - inst.x, dy = cam.ppy - inst.y, want = wrapA(Math.atan2(dy, dx) - inst.yaw), dist = Math.sqrt(dx * dx + dy * dy);
    var hyw = Math.abs(want) < 1.7 && dist < 120 ? clamp(want, -0.9, 0.9) : Math.sin(t * 0.5) * 0.3;
    st.hy = (st.hy || 0) + (hyw - (st.hy || 0)) * Math.min(1, (cam.dt || 0.016) * 4);
    S(p, QB.head, st.hy, 0.1, 0);
    if (mode === 'bark') { var bk = Math.max(0, Math.sin(t * 13)); S(p, QB.head, st.hy, 0.35 + bk * 0.2, 0); S(p, QB.jaw, 0, -bk * 0.6, 0); T(p, QB.body, 0, 0, bk * 0.3); }
    if (mode === 'sit') { var Ld = M.d; S(p, QB.body, 0, 0.55, 0); T(p, QB.body, 0, -1, -Ld.leg * 0.45); S(p, QB.bR, 0, 1.2, 0); S(p, QB.bL, 0, 1.2, 0); S(p, QB.fR, 0, -0.45, 0); S(p, QB.fL, 0, -0.45, 0); S(p, QB.head, st.hy, -0.45, 0); S(p, QB.tail, 0.8, 1.4, 0); }
    if (mode === 'sleep' || mode === 'lie') { T(p, QB.body, 0, 0, -M.d.leg * 0.8); S(p, QB.fR, 0, 1.4, 0); S(p, QB.fL, 0, 1.4, 0); S(p, QB.bR, 0, -1.4, 0); S(p, QB.bL, 0, -1.4, 0); S(p, QB.head, 0.4, 0.35, 0.3); S(p, QB.tail, 1.2, 1.5, 0); }
    if (mode === 'hide') { T(p, QB.body, 0, 0, -M.d.leg * 0.5); S(p, QB.head, 0, 0.3, 0); }
    if (mode === 'lick') { S(p, QB.body, 0, 0.5, 0); T(p, QB.body, 0, -1, -M.d.leg * 0.45); S(p, QB.bR, 0, 1.2, 0); S(p, QB.bL, 0, 1.2, 0); S(p, QB.head, 0.7, -0.9 + Math.sin(t * 9) * 0.15, 0); S(p, QB.fR, 0, 0.9, 0); }
  }

  /* =====================================================================================================
   *  AVES (Titina, palomas, gallinazos). look = {L, body, wing, head, neck (tornasol), beak, eye, feet, vulture}
   *  Huesos: 0 base · 1 cuerpo · 2 cabeza · 3 ala der · 4 ala izq · 5 cola · 6/7 patas
   * ===================================================================================================== */
  var AB = { base: 0, body: 1, head: 2, wR: 3, wL: 4, tail: 5, lR: 6, lL: 7 };
  function buildBird(L) {
    var M = new Model(), s = L.L || 6, vul = !!L.vulture, seed = L.seed || 9;
    var body = R4(L.body) || rampOf('#8e939b'), wing = R4(L.wing) || rampOf(sh(body[2], 0.85)), head = R4(L.head) || body;
    M.kind = 'bird'; M.L = L; M.d = { H: s * 1.1, len: s };
    var bw = s * 0.62, bl = s * 1.1, bh = s * 0.62, leg = s * 0.3;
    var base = M.bone(-1, 0, 0, 0), bod = M.bone(base, 0, 0, leg + bh / 2);
    var hd = M.bone(bod, 0, bl * 0.42, bh * 0.35), wR = M.bone(bod, bw / 2, 0.2, bh * 0.3), wL = M.bone(bod, -bw / 2, 0.2, bh * 0.3);
    var tl = M.bone(bod, 0, -bl / 2, bh * 0.1), lR = M.bone(bod, bw * 0.25, 0, -bh / 2), lL = M.bone(bod, -bw * 0.25, 0, -bh / 2);
    M.cbox(bod, -bw / 2, -bl / 2, -bh / 2, bw, bl, bh, body, seed, 0.12, function (t, f) { if (f === 5 && !vul) t.d.fill(body[3]); if (L.neck && (f === 2)) { var nk = R4(L.neck); rect(t, 0, 0, t.w, t.h * 0.5, nk[2]); grain(t, rampOf(C('#8a5a96')), seed, 0.08); } }, 'body');
    var hs = s * (vul ? 0.42 : 0.48);
    M.cbox(hd, -hs / 2, -hs * 0.2, 0, hs, hs * 1.05, hs * 1.05, head, seed + 1, 0.08, function (t, f) {
      if (f === 0 || f === 1) { var ex = f === 0 ? t.w - 3 : 1; rect(t, ex, t.h * 0.35, 2, 2, C(L.eye || (vul ? '#3a2a2a' : '#e8742e'))); px(t, ex + (f === 0 ? 1 : 0), t.h * 0.35, K.pupil); }
      if (L.neck && f !== 4) { var nk = R4(L.neck); rect(t, 0, t.h * 0.7, t.w, t.h, nk[2]); }
    }, 'head');
    if (L.neck) M.cbox(hd, -hs * 0.42, -hs * 0.25, -hs * 0.45, hs * 0.84, hs * 0.8, hs * 0.6, R4(L.neck), seed + 2, 0.3, null, 'head');
    var bk = R4(L.beak) || rampOf(vul ? '#d8d0c0' : '#3a3a40');
    M.cbox(hd, -hs * 0.16, hs * 0.82, hs * 0.3, hs * 0.32, hs * (vul ? 0.75 : 0.55), hs * 0.28, bk, seed + 3, 0, null, 'head');
    if (L.cere) M.cbox(hd, -hs * 0.2, hs * 0.78, hs * 0.5, hs * 0.4, hs * 0.22, hs * 0.2, rampOf(L.cere), seed + 4, 0, null, 'head');
    // alas: la caja cuelga del hombro y se abre con roll
    var ww = s * 0.18, wl = bl * 0.85, span = s * (vul ? 1.6 : 1.1);
    M.cbox(wR, 0, -wl * 0.7, -span, ww, wl, span, wing, seed + 5, 0.14, function (t, f) { if (f < 2) for (var y = t.h - 3; y < t.h; y++) hline(t, y, wing[0]); }, 'wing');
    M.cbox(wL, -ww, -wl * 0.7, -span, ww, wl, span, wing, seed + 6, 0.14, function (t, f) { if (f < 2) for (var y = t.h - 3; y < t.h; y++) hline(t, y, wing[0]); }, 'wing');
    // alas plegadas (posado/caminando): planchas pegadas a los costados que pasan un poco la cola
    var fl0 = bl * (vul ? 0.95 : 0.8), fh = bh * 0.78;
    M.cbox(wR, -ww * 0.4, -fl0 + bl * 0.3, -fh * 0.85, ww, fl0, fh, wing, seed + 12, 0.14, function (t, f) { if (f < 2) { hline(t, t.h - 1, wing[0]); for (var x = 0; x < t.w; x += 3) vline(t, x, wing[1], Math.floor(t.h * 0.55), t.h); } }, 'wingF');
    M.cbox(wL, -ww * 0.6, -fl0 + bl * 0.3, -fh * 0.85, ww, fl0, fh, wing, seed + 13, 0.14, function (t, f) { if (f < 2) { hline(t, t.h - 1, wing[0]); for (var x = 0; x < t.w; x += 3) vline(t, x, wing[1], Math.floor(t.h * 0.55), t.h); } }, 'wingF');
    M.cbox(tl, -bw * 0.4, -s * 0.55, -0.2, bw * 0.8, s * 0.6, s * 0.18, R4(L.tailC) || wing, seed + 7, 0.1, function (t, f) { if (f === 4 && L.tailBand) hline(t, 1, C(L.tailBand)); }, 'tail');
    var ft = R4(L.feet) || rampOf(vul ? '#a8a090' : '#d87a8a');
    M.cbox(lR, -0.3, -0.3, -leg, 0.6, 0.6, leg, ft, seed + 8, 0, null, 'leg'); M.cbox(lL, -0.3, -0.3, -leg, 0.6, 0.6, leg, ft, seed + 9, 0, null, 'leg');
    M.cbox(lR, -0.5, -0.4, -leg, 1, 1.4, 0.3, ft, seed + 10, 0, null, 'leg'); M.cbox(lL, -0.5, -0.4, -leg, 1, 1.4, 0.3, ft, seed + 11, 0, null, 'leg');
    return M;
  }
  // mode: 'fly' | 'glide' | 'walk' | 'perch' | 'peck' | 'dead'
  var HIDE_FOLD = { wingF: 1 }, HIDE_OPEN = { wing: 1 };
  function poseBird(inst, cam, mode, flapT) {
    var M = inst.model, p = inst.pose, st = inst.st, t = (flapT !== undefined ? flapT : st.t) + (M.L.seed || 0) * 0.1;
    zero(p);
    var fold = 0.04;
    inst.hide = mode === 'fly' || mode === 'glide' || mode === 'dead' ? HIDE_FOLD : HIDE_OPEN;
    if (mode === 'fly' || mode === 'glide') {
      var fl = mode === 'glide' ? 0.15 * Math.sin(t * 2) + 1.25 : Math.sin(t * (M.L.vulture ? 9 : 18)) * 0.85 + 0.75;
      S(p, AB.wR, 0, 0, -fl - 0.2); S(p, AB.wL, 0, 0, fl + 0.2);
      S(p, AB.body, 0, 0.1, 0); S(p, AB.lR, 0, -1.1, 0); S(p, AB.lL, 0, -1.1, 0); S(p, AB.tail, 0, -0.15, 0);
      T(p, AB.body, 0, 0, Math.sin(t * 9) * 0.3);
    } else if (mode === 'dead') {
      S(p, AB.base, 0, 0, 1.5); T(p, AB.base, 0, 0, 1); S(p, AB.wR, 0, 0, -1.2); S(p, AB.wL, 0, 0, 0.6);
    } else {
      S(p, AB.wR, 0, 0.05, -fold); S(p, AB.wL, 0, 0.05, fold); S(p, AB.tail, 0, 0.2, 0);
      var hb = mode === 'walk' ? Math.sin(st.ph * 2) : 0;
      if (mode === 'walk') { S(p, AB.lR, 0, Math.sin(st.ph) * 0.6, 0); S(p, AB.lL, 0, -Math.sin(st.ph) * 0.6, 0); }
      var dx = cam.ppx - inst.x, dy = cam.ppy - inst.y, want = wrapA(Math.atan2(dy, dx) - inst.yaw);
      var look = Math.floor(t / 1.7) % 3 === 1 ? clamp(want, -1.2, 1.2) : Math.sin(t * 0.7) * 0.5;
      S(p, AB.head, look, mode === 'peck' ? -0.9 * Math.max(0, Math.sin(t * 9)) : 0, 0);
      T(p, AB.head, 0, hb * 0.5, 0);
    }
  }

  /* =====================================================================================================
   *  Vehículos sueltos (armas.js): bici o moto caída, skate, silla de ruedas, carretilla
   * ===================================================================================================== */
  function buildLooseVeh(id, col, box, load) {
    var M = new Model(); M.bone(-1, 0, 0, 0); M.kind = 'veh'; M.d = { H: 10 }; M.L = { seed: 3 };
    if (id === 'bici') addBike(M, col || 'rojo', false);
    else if (id === 'moto') addBike(M, col || 'rojo', true, box || 'amarillo');
    else if (id === 'skate') addSkate(M, col || 'rojo');
    else if (id === 'silla') addChair(M, { tw: 8 });
    else if (id === 'carretilla') { addCart(M, load || 'frutas'); }
    else return null;
    return M;
  }
  var VALT = { bici: ['rojo', 'celeste', 'amarillo'], skate: ['rojo', 'celeste', 'amarillo'], moto: [['rojo', 'amarillo'], ['negro', 'rojo'], ['negro', 'amarillo']], carretilla: ['frutas', 'verduras', 'chatarra', 'jabas'] };
  function forLoose(L, cam) {
    if (!P.on || !L || !L.id || !VALT[L.id] && L.id !== 'silla') return null;
    if (L.state === 'held' && L.holder === (ACH.G && ACH.G.player)) return null;
    var alt = VALT[L.id], v = (L.v === undefined ? (L.alt | 0) : L.v) | 0, c = alt ? alt[v % alt.length] : null;
    var key = 'loose:' + L.id + ':' + JSON.stringify(c);
    var M = MODELS[key];
    if (!M) { M = buildLooseVeh(L.id, L.id === 'moto' ? c[0] : L.id === 'carretilla' ? null : c, L.id === 'moto' ? c[1] : null, L.id === 'carretilla' ? c : null); if (!M) return null; MODELS[key] = M; }
    var st = stOf(L), dt = cam.dt || 0.016, ox = st.x, oy = st.y;
    track(st, L.x, L.y, dt, L.flip ? Math.PI : 0, 10);
    if (st.n > 1) st.dist = (st.dist || 0) + Math.sqrt((L.x - ox) * (L.x - ox) + (L.y - oy) * (L.y - oy));
    var inst = st.inst || (st.inst = { model: M, pose: poseArr(M) });
    inst.x = L.x; inst.y = L.y; inst.z = L.z || 0; inst.yaw = st.yaw + Math.PI / 2; inst.st = st; inst.d = M.d; inst.scale = 1; inst.flash = 0;
    zero(inst.pose);
    if ((L.id === 'bici' || L.id === 'moto') && !L.thrown) { S(inst.pose, 0, 0, 0, 1.45); T(inst.pose, 0, 0, 0, L.id === 'moto' ? 2.4 : 0.6); }   // caída de costado
    if (L.thrown) { S(inst.pose, 0, (L.t || 0) * 8, 0, 0); }
    spin(M, inst.pose, st);
    return inst;
  }

  /* =====================================================================================================
   *  Perros, gatos, aves, Titina
   * ===================================================================================================== */
  function quadLookFromSprite(c, cat, key) {
    var lk = LOOKS[key]; if (lk) return lk;
    var g = null; try { g = c.getContext('2d'); } catch (e) { g = null; }
    var body = C(cat ? '#8a8a90' : '#c89a64'), dark = null;
    if (g) {
      var id = g.getImageData(0, 0, c.width, c.height), d = new Uint32Array(id.data.buffer), hist = {}, best = null, bn = 0, all = [];
      for (var i = 0; i < d.length; i++) { var cc = d[i]; if ((cc >>> 24) < 128) continue; var l = lum(cc); if (l < 30) continue; all.push(cc); var k2 = (cc & 0xe0e0e0); var e = hist[k2] || (hist[k2] = { n: 0, c: cc }); e.n++; if (e.n > bn) { bn = e.n; best = e; } }
      if (best) body = best.c;
      var bestD = 0; all.forEach(function (cc) { var dd = cdist(cc, body); if (dd > 50 && dd > bestD && lum(cc) < lum(body)) { bestD = dd; dark = cc; } });
    }
    lk = { L: cat ? 9 : 12, H: cat ? 6.5 : 9, body: rampOf(body), ear: rampOf(dark || sh(body, 0.7)), belly: rampOf(sh(body, 1.18)), cat: cat, seed: strHash(key) % 997, earsUp: !cat && hash(strHash(key)) < 0.4 };
    LOOKS[key] = lk; return lk;
  }
  function instFor(ent, key, build, cam, hint, stride) {
    var M = MODELS[key]; if (!M) { M = build(); if (!M) return null; MODELS[key] = M; }
    var st = stOf(ent), dt = cam.dt || 0.016;
    track(st, ent.x, ent.y, dt, hint, stride || 8);
    var inst = st.inst || (st.inst = { model: null, pose: null });
    if (inst.model !== M) { inst.model = M; inst.pose = poseArr(M); }
    inst.x = ent.x; inst.y = ent.y; inst.z = 0; inst.yaw = st.yaw; inst.st = st; inst.d = M.d; inst.scale = 1; inst.flash = 0;
    return inst;
  }
  function forDog(d, spr, cam) {
    if (!P.on || !spr) return null;
    var key = 'dog:' + (d.kind || d.skin || d.col || '') + ':' + spr.width + 'x' + spr.height + ':' + (d.v || 0);
    var L = quadLookFromSprite(spr, false, key);
    var inst = instFor(d, key, function () { return buildQuad(L); }, cam, d.face !== undefined ? (d.face < 0 ? Math.PI : 0) : undefined, 7);
    if (!inst) return null;
    poseQuad(inst, d, cam, d.state === 'bark' ? 'bark' : d.state === 'sit' ? 'sit' : d.state === 'sleep' ? 'sleep' : '');
    return inst;
  }
  function forCat(c, cam) {
    if (!P.on) return null;
    var spr = null; try { var Sg = ACH.sprites && ACH.sprites.npc && ACH.sprites.npc.gato; spr = Sg && Sg.sit && Sg.sit[0]; } catch (e) { spr = null; }
    var key = 'cat:' + (c.col || c.skin || c.v || 0);
    var L = LOOKS[key] || (spr ? quadLookFromSprite(spr, true, key) : (LOOKS[key] = { L: 9, H: 6.5, body: rampOf('#6a6a72'), cat: true, seed: 3 }));
    if (c.col) { L.body = R4(c.col); }
    var inst = instFor(c, key, function () { return buildQuad(L); }, cam, c.face !== undefined ? (c.face < 0 ? Math.PI : 0) : undefined, 6);
    if (!inst) return null;
    inst.z = c.z || 0;
    var m = c.state === 'sit' || c.state === 'idle' ? 'sit' : c.state === 'sleep' ? 'sleep' : c.state === 'lick' ? 'lick' : c.state === 'hide' ? 'hide' : '';
    poseQuad(inst, c, cam, m);
    return inst;
  }
  var TITINA = { L: 5.2, body: '#8e939b', wing: '#7a7f88', head: '#8e939b', neck: '#4f8f78', beak: '#3a3a40', cere: '#f2ece4', eye: '#e8742e', feet: '#d87a8a', tailC: '#6a6f78', tailBand: '#2a2a30', seed: 11 };
  function forTitina(ti, cam) {
    if (!P.on || !ti) return null;
    var col = null; try { var cs = ACH.aspecto && ACH.aspecto.colors ? ACH.aspecto.colors() : null; col = cs && cs.titina; } catch (e) { col = null; }
    var key = 'titina:' + (col || '');
    var inst = instFor(ti, key, function () { var L = {}; for (var k in TITINA) L[k] = TITINA[k]; if (col) { L.body = col; L.head = col; L.wing = sh(C(col), 0.86); } return buildBird(L); }, cam, ti.ang, 4);
    if (!inst) return null;
    var flying = ti.state !== 'suelo' && ti.state !== 'posada' && ti.state !== 'picotea' && ti.state !== 'hombro';
    inst.z = (ti.z || 0) + (flying ? 10 : 0);
    if (flying) inst.yaw = inst.st.yaw;
    poseBird(inst, cam, flying ? 'fly' : (ti.state === 'picotea' ? 'peck' : 'walk'), (ti.anim || 0));
    return inst;
  }
  var GALLINAZO = { L: 8.5, vulture: true, body: '#1e1e24', wing: '#16161a', head: '#5a5a5e', beak: '#d8d0c0', eye: '#3a2a2a', feet: '#8a8478', tailC: '#121216', seed: 21 };
  function forBird(b, cam, kind) {
    if (!P.on || !b) return null;
    var L0 = kind === 'paloma' ? { L: 5, body: '#8e939b', wing: '#767b84', neck: '#4f8f78', beak: '#3a3a40', cere: '#f2ece4', feet: '#d87a8a', tailBand: '#2a2a30', seed: 31 } : GALLINAZO;
    var key = 'bird:' + (kind || 'gallinazo');
    var inst = instFor(b, key, function () { return buildBird(L0); }, cam, b.flip ? Math.PI : 0, 4);
    if (!inst) return null;
    inst.z = b.z || 0;
    var st = b.state || '', mode = /muerto|cae/.test(st) ? 'dead' : /perch|posado|picotea|come/.test(st) && !(b.z > 3 && /come/.test(st)) ? (/picotea|come/.test(st) ? 'peck' : 'perch') : (b.z > 2 || /vuel|vuela|picada|sube|huye|fly|aviso|regresa|gone/.test(st) ? (/vuela/.test(st) ? 'glide' : 'fly') : 'walk');
    if (mode === 'fly' || mode === 'glide') { var vx = b.vx || 0, vy = b.vy || 0; if (vx * vx + vy * vy > 1) inst.yaw = Math.atan2(vy, vx); }
    poseBird(inst, cam, mode, b.anim);
    if (b.hurtT > 0 || b.state === 'golpeado') inst.flash = 0.5;
    return inst;
  }

  /* =====================================================================================================
   *  ETIQUETAS m3d en los dibujables de los ganchos (vecinos, vendedores, señoras, jefes, sobrevivientes…)
   *  o.m3d = { key, look | sprite (lienzo a medir) + over, ent (objeto estable: el personaje), anim, yaw, zombie, hurt, kind,
   *            scale, z, acc, veh, seatZ, held }
   *  anim: 'idle' (por omisión) · 'walk' (sale solo si se mueve) · 'wave' · 'sit' · 'play' · 'dance' · 'cheer' · 'work' · 'carry' · 'point'
   *        · 'lie' · 'fight' · 'zombie' · 'talk' · 'cower' · 'drink' · 'phone' · 'sweep'
   * ===================================================================================================== */
  var HUMAN_DEF = { H: 27, skin: K.skinH, hair: { s: 'corto', c: R4(['#0e0c0e', '#241e1f', '#3e3434', '#5a4c46']) }, top: rampOf('#4a6a9a'), bot: rampOf('#2a3048'), shoe: rampOf('#2a2520'), slv: 'short', eyes: 'human', mouth: 'closed' };
  function tagLook(m) {
    var key = 'tag:' + m.key;
    if (LOOKS[key]) return LOOKS[key];
    var L = {}, k;
    for (k in HUMAN_DEF) L[k] = HUMAN_DEF[k];
    if (m.sprite) { var sl = lookFromSprite(m.sprite, { key: key }); if (sl) for (k in sl) L[k] = sl[k]; }
    var lk = typeof m.look === 'function' ? m.look() : m.look;
    if (lk) merge(L, lk);
    if (m.zombie && !lk || (m.zombie && lk && !lk.eyes)) { L.eyes = 'zombie'; L.rot = 1; }
    L.seed = L.seed || strHash(key) % 9973; L.key = key;
    LOOKS[key] = L; return L;
  }
  function forTag(o, cam) {
    var m = o.m3d; if (!P.on || !m) return null;
    var ent = m.ent || o.a || o, kind = m.kind || 'humano';
    if (kind === 'perro' || kind === 'gato') {
      var Lq = LOOKS['tag:' + m.key] || (LOOKS['tag:' + m.key] = (function () { var q = { L: kind === 'gato' ? 9 : 12, H: kind === 'gato' ? 6.5 : 9, cat: kind === 'gato', seed: strHash(m.key) % 997 }; var lk = typeof m.look === 'function' ? m.look() : m.look; for (var kk in lk || {}) q[kk] = lk[kk]; return q; })());
      var iq = instFor(ent, 'tag:' + m.key, function () { return buildQuad(Lq); }, cam, m.yaw, 7); if (!iq) return null;
      iq.x = o.x; iq.y = o.y; iq.z = m.z || 0; iq.scale = m.scale || 1; poseQuad(iq, ent, cam, m.anim || ''); if (m.yaw !== undefined && iq.st.v < 3) iq.yaw = m.yaw; return iq;
    }
    if (kind === 'ave') { var ib = forBird(ent, cam, m.bird || 'gallinazo'); if (ib) { ib.x = o.x; ib.y = o.y; } return ib; }
    if (kind === 'modelo') {   // modelo a medida (drones, inflables, carros, jefes raros): m.build(C3) → Model, m.animate(inst, pose, t, st, cam)
      var mk = 'tag:' + m.key, Mc = MODELS[mk];
      if (!Mc) { try { Mc = m.build(ACH.cuerpos3d); } catch (e) { warnOnce('build ' + m.key, e); Mc = null; } MODELS[mk] = Mc || false; }
      if (!Mc) return null;
      var sc = stOf(ent), ox2 = sc.x, oy2 = sc.y; track(sc, o.x, o.y, cam.dt || 0.016, m.yaw, 8);
      if (sc.n > 1) sc.dist = (sc.dist || 0) + Math.sqrt((o.x - ox2) * (o.x - ox2) + (o.y - oy2) * (o.y - oy2));
      var ic = sc.inst || (sc.inst = { model: null, pose: null });
      if (ic.model !== Mc) { ic.model = Mc; ic.pose = poseArr(Mc); }
      ic.x = o.x; ic.y = o.y; ic.z = m.z || 0; ic.yaw = m.yaw !== undefined && !m.turn ? m.yaw : sc.yaw; ic.st = sc; ic.d = Mc.d || {}; ic.scale = m.scale || 1;
      ic.flash = m.hurt ? 0.5 : (m.flash || 0); ic.hide = m.hide || null; ic.alpha = m.alpha;
      zero(ic.pose); if (Mc.wheels) spin(Mc, ic.pose, sc);
      if (typeof m.animate === 'function') { try { m.animate(ic, ic.pose, sc.t, sc, cam); } catch (e) { warnOnce('animate ' + m.key, e); } }
      return ic;
    }
    var L = tagLook(m), mkey = L.key + '#' + (m.veh || '');
    var M = MODELS[mkey];
    if (!M) {
      M = buildHumanoid(L);
      if (m.veh === 'bici') addBike(M, m.vehCol || 'rojo', false); else if (m.veh === 'moto') addBike(M, m.vehCol || 'negro', true, m.vehBox); else if (m.veh === 'silla') addChair(M, M.d); else if (m.veh === 'carretilla') addCart(M, m.vehLoad || 'frutas');
      MODELS[mkey] = M;
    }
    var st = stOf(ent), dt = cam.dt || 0.016, ox = st.x, oy = st.y;
    var dxp = cam.ppx - o.x, dyp = cam.ppy - o.y, near = dxp * dxp + dyp * dyp < 70 * 70;
    var hint = m.yaw !== undefined ? m.yaw : (m.face !== undefined ? (m.face < 0 ? Math.PI : 0) : (near && !m.zombie ? Math.atan2(dyp, dxp) : undefined));
    track(st, o.x, o.y, dt, hint, (M.d.H || 27) * 0.42);
    if (st.n > 1) st.dist = (st.dist || 0) + Math.sqrt((o.x - ox) * (o.x - ox) + (o.y - oy) * (o.y - oy));
    var inst = st.inst || (st.inst = { model: null, pose: null });
    if (inst.model !== M) { inst.model = M; inst.pose = poseArr(M); }
    inst.x = o.x; inst.y = o.y; inst.z = m.z || 0; inst.yaw = st.yaw; inst.st = st; inst.d = M.d; inst.scale = m.scale || 1;
    inst.flash = m.hurt ? 0.5 : (m.flash || 0); inst.hide = m.hide || null; inst.alpha = m.alpha;
    poseHuman(inst, m, cam);
    if (m.dead) { var e = clamp(m.dead, 0, 1); S(inst.pose, HB.base, 0, e * 1.52, 0); T(inst.pose, HB.base, 0, 0, e * M.d.td * 0.5); }
    return inst;
  }
  function poseHuman(inst, m, cam) {
    var M = inst.model, p = inst.pose, st = inst.st, d = M.d, t = st.t + (M.L.seed || 0) * 0.01, an = m.anim || 'idle';
    zero(p);
    var moving = st.v > 4, zA = !!m.zombie || an === 'zombie';
    var a = { zombieArms: zA, lean: zA ? 0.15 : 0.02, seed: (M.L.seed || 1) * 0.37, zombie: zA, lookR: m.lookR };
    if (moving && an !== 'sit' && an !== 'lie' && an !== 'carry' && an !== 'play' && !m.veh) walkPose(p, st, a);
    else if (!moving && !m.veh) {   // de pie: respira, se balancea
      var br = Math.sin(t * 1.8) * 0.03;
      S(p, HB.torso, Math.sin(t * 0.6) * 0.05, br - (zA ? 0.15 : 0), 0);
      S(p, HB.uaR, 0, 0.06 + br, -0.08); S(p, HB.uaL, 0, 0.06 - br, 0.08); S(p, HB.faR, 0, 0.12, 0); S(p, HB.faL, 0, 0.12, 0);
      if (zA) { S(p, HB.uaR, 0, 1.3 + Math.sin(t * 1.7) * 0.1, -0.1); S(p, HB.uaL, 0, 1.2 - Math.sin(t * 1.7) * 0.1, 0.1); }
    }
    headLook(p, st, inst, cam, a);
    var w = Math.sin(t * 6);
    switch (an) {
      case 'wave': S(p, HB.uaR, 0, 0.2, -2.6 + w * 0.25); S(p, HB.faR, 0, 0.3 + w * 0.3, 0); break;
      case 'cheer': S(p, HB.uaR, 0, 0.2, -2.7 + w * 0.15); S(p, HB.uaL, 0, 0.2, 2.7 - w * 0.15); T(p, HB.hips, 0, 0, Math.max(0, w) * 0.8); break;
      case 'point': S(p, HB.uaR, 0, 1.55, -0.1); S(p, HB.faR, 0, 0, 0); break;
      case 'talk': S(p, HB.uaR, 0, 0.5 + Math.sin(t * 3) * 0.2, -0.2); S(p, HB.faR, 0, 1.1 + Math.sin(t * 4) * 0.3, 0); S(p, HB.uaL, 0, 0.3, 0.2); S(p, HB.faL, 0, 0.9, 0); break;
      case 'play': S(p, HB.uaR, 0, 0.6, -0.25); S(p, HB.faR, 0, 1.3 + Math.sin(t * 12) * 0.25, 0.2); S(p, HB.uaL, 0, 0.9, 0.5); S(p, HB.faL, 0, 1.0, 0); T(p, HB.hips, 0, 0, Math.abs(Math.sin(t * 4)) * 0.4); break;
      case 'dance': { var dd = Math.sin(t * 5); S(p, HB.hips, dd * 0.25, 0, dd * 0.12); T(p, HB.hips, 0, 0, Math.abs(dd) * 1.0 - 0.6); S(p, HB.uaR, 0, 0.4, -1.6 - dd * 0.6); S(p, HB.uaL, 0, 0.4, 1.6 - dd * 0.6); S(p, HB.faR, 0, 0.8, 0); S(p, HB.faL, 0, 0.8, 0); S(p, HB.thR, 0, Math.max(0, dd) * 0.5, 0); S(p, HB.shR, 0, -Math.max(0, dd) * 0.8, 0); S(p, HB.thL, 0, Math.max(0, -dd) * 0.5, 0); S(p, HB.shL, 0, -Math.max(0, -dd) * 0.8, 0); break; }
      case 'work': case 'cook': case 'sell': S(p, HB.uaR, 0, 0.75 + Math.sin(t * 4) * 0.15, -0.1); S(p, HB.faR, 0, 0.7, 0); S(p, HB.uaL, 0, 0.7, 0.1); S(p, HB.faL, 0, 0.8 + Math.sin(t * 3 + 1) * 0.15, 0); S(p, HB.torso, 0, -0.12, 0); break;
      case 'sweep': S(p, HB.uaR, 0, 0.6 + Math.sin(t * 3) * 0.4, -0.1); S(p, HB.uaL, 0, 0.5 + Math.sin(t * 3) * 0.4, 0.1); S(p, HB.faR, 0, 0.6, 0); S(p, HB.faL, 0, 0.6, 0); S(p, HB.torso, Math.sin(t * 3) * 0.15, -0.2, 0); break;
      case 'carry': S(p, HB.uaR, 0, 0.9, -0.05); S(p, HB.faR, 0, 0.7, 0); S(p, HB.uaL, 0, 0.9, 0.05); S(p, HB.faL, 0, 0.7, 0); if (moving) { var s2 = Math.sin(st.ph); S(p, HB.thR, 0, s2 * 0.5, 0); S(p, HB.thL, 0, -s2 * 0.5, 0); S(p, HB.shR, 0, -Math.max(0, -Math.cos(st.ph)) * 0.7, 0); S(p, HB.shL, 0, -Math.max(0, Math.cos(st.ph)) * 0.7, 0); } break;
      case 'drink': case 'phone': S(p, HB.uaR, 0, 0.3, -0.3); S(p, HB.faR, 0, 2.3 + (an === 'drink' ? Math.max(0, Math.sin(t * 1.3)) * 0.4 : 0), 0); break;
      case 'fight': { var pu = Math.max(0, Math.sin(t * 7)); S(p, HB.uaR, 0, 1.1 + pu * 0.5, -0.15); S(p, HB.faR, 0, 1.2 - pu * 1.1, 0); S(p, HB.uaL, 0, 1.1, 0.2); S(p, HB.faL, 0, 1.4, 0); S(p, HB.torso, pu * 0.3, -0.12, 0); break; }
      case 'cower': S(p, HB.torso, 0, -0.5, 0); T(p, HB.hips, 0, 0, -2.5); S(p, HB.thR, 0, 0.9, 0); S(p, HB.thL, 0, 0.9, 0); S(p, HB.shR, 0, -1.6, 0); S(p, HB.shL, 0, -1.6, 0); S(p, HB.uaR, 0, 2.2, -0.4); S(p, HB.uaL, 0, 2.2, 0.4); S(p, HB.faR, 0, 1.6, 0); S(p, HB.faL, 0, 1.6, 0); S(p, HB.head, 0, -0.5, 0); break;
      case 'lie': S(p, HB.base, 0, 1.52, 0); T(p, HB.base, 0, 0, d.td * 0.5); S(p, HB.uaR, 0, 0.3, -0.5); S(p, HB.uaL, 0, 0.3, 0.5); break;
      case 'sit': {
        var sz = m.seatZ === undefined ? Math.max(4, d.hip - 2.4) : m.seatZ;
        T(p, HB.hips, 0, -1, sz - d.hip + 0.6); S(p, HB.thR, 0, 1.5, -0.05); S(p, HB.thL, 0, 1.5, 0.05); S(p, HB.shR, 0, -1.5, 0); S(p, HB.shL, 0, -1.5, 0);
        S(p, HB.uaR, 0, 0.5, -0.1); S(p, HB.faR, 0, 0.8, 0); S(p, HB.uaL, 0, 0.5, 0.1); S(p, HB.faL, 0, 0.8, 0); break;
      }
    }
    if (m.veh === 'bici' || m.veh === 'moto') {
      var moto = m.veh === 'moto', seatZ = moto ? 9 : 13.4, pd = st.ph * 0.5;
      T(p, HB.hips, 0, -2.4, seatZ - d.hip + 0.8); S(p, HB.torso, 0, moto ? -0.35 : -0.55, 0);
      S(p, HB.thR, 0, 1.15 + Math.sin(pd) * 0.4, -0.05); S(p, HB.shR, 0, -1.0 - Math.cos(pd) * 0.45, 0); S(p, HB.thL, 0, 1.15 - Math.sin(pd) * 0.4, 0.05); S(p, HB.shL, 0, -1.0 + Math.cos(pd) * 0.45, 0);
      S(p, HB.uaR, 0, 1.0, -0.15); S(p, HB.faR, 0, 0.35, 0); S(p, HB.uaL, 0, 1.0, 0.15); S(p, HB.faL, 0, 0.35, 0); spin(M, p, st);
    }
    if (m.hurt) { addP(p, HB.torso, 1, 0.4); addP(p, HB.head, 1, 0.35); }
    if (typeof m.pose === 'function') { try { m.pose(p, HB, t, st, inst); } catch (e) { warnOnce('pose ' + m.key, e); } }
  }

  /* =====================================================================================================
   *  Primera persona de Alexander: el antebrazo, el puño y la guitarra de garrote (y Titina en el hombro izquierdo),
   *  en espacio de cámara (x = derecha, y = adelante, z = arriba, origen en el ojo). Texturas más finas (8 texels por px):
   *  están a un palmo de la cara.
   * ===================================================================================================== */
  var VM = { key: '', M: null, inst: null, tkey: '', TM: null, tinst: null, view: new Float64Array(12) };
  function vmBuild(o) {
    var key = [o.kind, o.skin, o.sA, o.sB, o.guitar, o.crack | 0].join('|');
    if (VM.key === key && VM.M) return VM.M;
    var td0 = P.td; P.td = 8;
    var M = new Model();
    try {
      var root = M.bone(-1, 0, 0, 0), arm = M.bone(root, 0, 0, 0), hand = M.bone(root, 0, 0, 0), gt = M.bone(hand, 0, 0, 0);
      var sk = R4(o.skin || '#a8714c'), sA = R4(o.sA || '#1f2f66'), sB = R4(o.sB || '#e6e6e0'), wood = R4(o.guitar || '#a86e38');
      var dark = rampOf(sh(wood[2], 0.55)), fret = C('#d2c296'), strC = C('#f0f0f6'), blk = C('#0e0a0c');
      // antebrazo: del codo (atrás, abajo) a la muñeca; la manga del polo a rayas en la punta del codo
      var Lf = 10;
      M.cbox(arm, -1.15, -Lf, -1.05, 2.3, Lf - 0.9, 2.1, sk, 5, 0.05, function (t, f) {
        if (f === 4 || f === 0 || f === 1) for (var y = 0; y < t.h; y += 9) { px(t, (y * 7) % t.w, y, sk[1]); }   // vello y pecas
        if (f < 4) shadeV(t, sk, 0, 1);
      }, 'arm');
      M.cbox(arm, -1.45, -Lf - 0.2, -1.35, 2.9, 3.2, 2.7, sA, 6, 0.05, function (t, f) {
        var horiz = f === 0 || f === 1 || f === 4 || f === 5, n = horiz ? t.w : t.h;
        for (var i = 0; i < n; i++) if (Math.floor(i / 5) % 2) { if (horiz) vline(t, i, sB[2]); else hline(t, i, sB[2]); }
      }, 'arm');
      // el puño cerrado sobre el mástil: nudillos arriba, el pulgar por delante
      M.cbox(hand, -1.35, -1.1, -1.35, 2.7, 2.3, 2.7, sk, 7, 0.04, function (t, f) {
        if (f === 3 || f === 0 || f === 4) for (var k = 1; k < 4; k++) hline(t, Math.round(t.h * k / 4), sk[1]);
        if (f === 4) for (var x = 0; x < t.w; x += 5) px(t, x + 2, 2, sk[3]);
      }, 'hand');
      M.cbox(hand, -1.5, -1.45, -0.2, 1.1, 1.0, 1.5, sk, 8, 0.03, null, 'hand');   // pulgar
      for (var fg = 0; fg < 4; fg++) M.cbox(hand, -1.3 + fg * 0.66, 0.95, -0.9 + (fg === 0 || fg === 3 ? 0.15 : 0), 0.6, 0.6, 2.1 - (fg === 3 ? 0.3 : 0), sk, 20 + fg, 0.02, function (t, f) { hline(t, 0, sk[3]); if (f === 2) hline(t, Math.round(t.h * 0.5), sk[1]); }, 'hand');   // nudillos y dedos doblados
      if (o.kind === 'guitar') {
        var g = gt, cr = o.crack | 0;
        // clavijero (abajo, bajo la mano) con sus clavijas
        M.cbox(g, -0.85, -0.35, -3.6, 1.7, 0.7, 3.2, dark, 9, 0.06, function (t, f) { if (f === 3) { vline(t, 2, wood[3]); } }, 'gtr');
        for (var k = 0; k < 3; k++) { M.cbox(g, -1.35, -0.2, -3.2 + k * 0.95, 0.5, 0.4, 0.45, rampOf('#d8d0b8'), 10, 0, null, 'gtr'); M.cbox(g, 0.85, -0.2, -3.2 + k * 0.95, 0.5, 0.4, 0.45, rampOf('#d8d0b8'), 11, 0, null, 'gtr'); }
        // mástil: diapasón oscuro con trastes y tres cuerdas
        M.cbox(g, -0.6, -0.45, -0.4, 1.2, 0.9, 7.0, rampOf('#3a2418'), 12, 0.05, function (t, f) {
          if (f === 3) { for (var y = 4; y < t.h; y += 7) hline(t, y, fret); for (var s2 = 0; s2 < 3; s2++) vline(t, Math.round(t.w * (0.25 + s2 * 0.25)), strC); }
          if (f === 2) vline(t, Math.round(t.w * 0.7), rampOf('#5a3a26')[2]);
        }, 'gtr');
        function strings(t) { for (var s3 = 0; s3 < 3; s3++) vline(t, Math.round(t.w / 2 + (s3 - 1) * 2.4), strC); }
        function rim(t, f) { if (f === 0 || f === 1 || f === 4 || f === 5) { t.d.fill(dark[1]); hline(t, 0, dark[3]); } }
        // caja: hombro (con la boca), cintura y cadera ancha arriba (el lado que pega)
        M.cbox(g, -2.3, -0.8, 6.0, 4.6, 1.6, 2.8, wood, 13, 0.08, function (t, f) {
          rim(t, f);
          if (f === 3) { var cx = t.w / 2, cy = t.h * 0.15, r0 = t.w * 0.2;   // la boca, que sigue en la cintura
            for (var y = 0; y < t.h; y++) for (var x = 0; x < t.w; x++) { var dd = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)); if (dd < r0 + 1.5 && dd >= r0) px(t, x, y, C('#e6d6b0')); else if (dd < r0) px(t, x, y, blk); }
            strings(t); rect(t, t.w * 0.72, t.h * 0.45, t.w * 0.16, t.h * 0.4, dark[2]); }
        }, 'gtr');
        M.cbox(g, -1.9, -0.8, 8.7, 3.8, 1.6, 1.5, wood, 14, 0.08, function (t, f) {
          rim(t, f);
          if (f === 3) { var cx = t.w / 2, cy = t.h + 2.6, r0 = 4.6 * 8 * 0.2; strings(t);   // la parte de arriba de la boca
            for (var y = 0; y < t.h; y++) for (var x = 0; x < t.w; x++) { var dd = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)); if (dd < r0 + 1.5 && dd >= r0) px(t, x, y, C('#e6d6b0')); else if (dd < r0) px(t, x, y, blk); } }
        }, 'gtr');
        M.cbox(g, -2.9, -0.8, 10.1, 5.8, 1.6, 4.3, wood, 15, 0.08, function (t, f) {
          rim(t, f);
          if (f === 3) {
            strings(t);
            rect(t, t.w * 0.28, t.h * 0.3, t.w * 0.44, t.h * 0.12, C('#1c1418')); rect(t, t.w * 0.3, t.h * 0.32, t.w * 0.4, t.h * 0.07, C('#4a2c1c')); hline(t, Math.round(t.h * 0.4), C('#efe4c8'));   // puente
            vline(t, 2, wood[3]); vline(t, 3, wood[3]);
            if (cr > 0) {   // rajaduras: la guitarra gastada
              var R = rng(77), n = cr * 3;
              for (var c2 = 0; c2 < n; c2++) { var x0 = R() * t.w, y0 = R() * t.h, dx = R() < 0.5 ? -1 : 1; for (var j = 0; j < 6 + R() * 8; j++) { px(t, x0, y0, blk); y0 += 1; if (R() < 0.4) x0 += dx; } }
              if (cr >= 3) for (var q = 0; q < t.d.length; q++) t.d[q] = sh(t.d[q], 0.8);
            }
          }
          if (f === 4) { t.d.fill(dark[2]); hline(t, 1, dark[3]); }
        }, 'gtr');
        // el canto de las esquinas redondeado: dos tacos que achaflanan la cadera
        M.cbox(g, -2.5, -0.75, 14.3, 5.0, 1.5, 0.5, wood, 16, 0.08, function (t, f) { rim(t, f); }, 'gtr');
      } else if (o.kind === 'skate') {   // el skate agarrado de una punta: la lija hacia Alexander, los ejes y las ruedas atrás
        var dk = rampOf('#c43a34');
        M.cbox(gt, -2.5, -0.35, -1.5, 5.0, 0.7, 15.5, dk, 3, 0.04, function (t, f) { if (f === 3) { t.d.fill(C('#22222a')); grain(t, rampOf('#22222a'), 5, 0.5); } if (f === 2) { rect(t, t.w * 0.2, t.h * 0.3, t.w * 0.6, t.h * 0.2, C('#f2c81c')); } }, 'gtr');
        [2.5, 10.5].forEach(function (z, i) {
          M.cbox(gt, -1.8, 0.35, z - 0.4, 3.6, 0.7, 0.8, K.metal, 30 + i, 0, null, 'gtr');
          M.cbox(gt, -2.9, 0.9, z - 0.7, 1.2, 1.2, 1.4, rampOf('#f0ead0'), 32 + i, 0, null, 'gtr'); M.cbox(gt, 1.7, 0.9, z - 0.7, 1.2, 1.2, 1.4, rampOf('#f0ead0'), 34 + i, 0, null, 'gtr');
        });
      } else if (o.kind === 'escoba') {   // la escoba: palo largo y la paja arriba
        M.cbox(gt, -0.45, -0.45, -3, 0.9, 0.9, 15, K.wood, 40, 0.1, null, 'gtr');
        M.cbox(gt, -2.6, -1.0, 12, 5.2, 2.0, 1.2, rampOf('#c83a2a'), 41, 0.1, null, 'gtr');
        M.cbox(gt, -2.8, -1.1, 13.1, 5.6, 2.2, 4.2, rampOf('#d8b040'), 42, 0.35, function (t, f) { if (f < 4) for (var x = 0; x < t.w; x += 2) vline(t, x, rampOf('#d8b040')[1]); }, 'gtr');
      }
    } finally { P.td = td0; }
    VM.key = key; VM.M = M; VM.inst = { model: M, pose: poseArr(M), x: 0, y: 0, z: 0, yaw: 0, scale: 1, flash: 0, hide: null };
    return M;
  }
  function vmTitina(col) {
    var key = 'vt:' + (col || '');
    if (VM.tkey === key && VM.TM) return VM.TM;
    var L = {}; for (var k in TITINA) L[k] = TITINA[k]; if (col) { L.body = col; L.head = col; L.wing = sh(C(col), 0.86); }
    var td0 = P.td; P.td = 6; try { VM.TM = buildBird(L); } finally { P.td = td0; }
    VM.tkey = key; VM.tinst = { model: VM.TM, pose: poseArr(VM.TM), x: 0, y: 0, z: 0, yaw: 0, scale: 1, flash: 0, hide: HIDE_OPEN };
    return VM.TM;
  }
  // raíz de la vista: rotación (yaw, pitch, roll) y posición (lat, dep, h desde el ojo)
  function vmView(out, lat, dep, h, yaw, pit, rol) { local(out, lat, dep, h + (CAM ? CAM.eye : 0), yaw || 0, pit || 0, rol || 0); return out; }
  /* o = { kind: 'guitar'|'punch', skin, sA, sB, guitar, crack,
   *       hand: [lat, dep, h], rot: [yaw, pitch, roll] (de la mano y la guitarra), elbow: [lat, dep, h] (de dónde sale el brazo),
   *       titina: null | { col, t, lat, dep, h, look } , light: [r,g,b] }
   * Se dibuja sin la inclinación de la mirada (el horizonte al centro): la mano no sube ni baja con el pitch. */
  function viewmodel(o) {
    if (!P.on || !CAM) return false;
    var hy0 = CAM.hy; CAM.hy = CAM.RH / 2;
    try {
      var M = vmBuild(o), inst = VM.inst, p = inst.pose; zero(p);
      var H = o.hand, E = o.elbow, dx = H[0] - E[0], dy = H[1] - E[1], dz = H[2] - E[2], dl = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      // el antebrazo apunta del codo a la mano
      S(p, 1, Math.atan2(-dx, dy), Math.asin(clamp(dz / dl, -1, 1)), 0); T(p, 1, H[0], H[1], H[2]);
      S(p, 2, o.rot[0], o.rot[1], o.rot[2]); T(p, 2, H[0], H[1], H[2]);
      draw(inst, o.light, { view: vmView(VM.view, 0, 0, 0, 0, 0, 0) });
      if (o.titina) {
        var tt = o.titina, TM = vmTitina(tt.col), ti = VM.tinst, q = ti.pose; zero(q);
        S(q, AB.head, tt.look || 0, Math.sin(tt.t * 1.3) * 0.12, 0); S(q, AB.tail, 0, 0.2, 0);
        S(q, AB.wR, 0, 0.05, -0.04); S(q, AB.wL, 0, 0.05, 0.04);
        draw(ti, o.light, { view: vmView(VM.view, tt.lat, tt.dep, tt.h, tt.yaw || 0, 0, 0) });
      }
    } finally { CAM.hy = hy0; }
    return true;
  }

  /* =====================================================================================================
   *  API
   * ===================================================================================================== */
  ACH.cuerpos3d = {
    P: P, begin: begin, draw: draw, forZombie: forZombie, zombieLook: zombieLook, tagLook: tagLook, forTag: forTag, forDog: forDog, forCat: forCat, forBird: forBird, forTitina: forTitina, forLoose: forLoose, viewmodel: viewmodel,
    buildQuad: buildQuad, buildBird: buildBird, poseQuad: poseQuad, poseBird: poseBird, poseHuman: poseHuman, QB: QB, AB: AB, HUMAN_DEF: HUMAN_DEF,
    // para extender desde otros módulos (y cuerpos3d-tipos): looks por tipo, humanoides genéricos
    ZTYPE: ZTYPE, LOOKS: LOOKS, MODELS: MODELS, buildHumanoid: buildHumanoid, lookFromSprite: lookFromSprite, merge: merge, rampOf: rampOf, R4: R4, C: C,
    stOf: stOf, track: track, poseArr: poseArr, walkPose: walkPose, headLook: headLook, HB: HB, Model: Model, solidFaces: solidFaces,
    addBike: addBike, addSkate: addSkate, addChair: addChair, addCart: addCart, spin: spin, setP: S, addP: addP, setT: T, zero: zero, K: K, dimsOf: dimsOf, accessory: accessory, addCrutches: addCrutches, hairBoxes: hairBoxes, hatBoxes: hatBoxes,
    Tx: Tx, px: px, rect: rect, hline: hline, vline: vline, grain: grain, sh: sh, mixC: mixC, rng: rng, strHash: strHash, warnOnce: warnOnce,
    stats: function () { return { on: P.on, models: ST.models, tris: ST.tris, ms: +ST.ms.toFixed(2), looks: Object.keys(LOOKS).length, built: Object.keys(MODELS).length }; }
  };
})();
