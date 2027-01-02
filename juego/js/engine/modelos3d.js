/* ACHORADO — js/engine/modelos3d.js «Modelos 3D» (v5 de la vista 3D isométrica) — contrato juego/ISO3D.md «Modelos 3D (v5)»
 * Pedido (2026-12-04): «rehaz cada personaje y cada componente como un objeto 3D de verdad, usando el 2D como plantilla; Alexander,
 * un personaje 3D que mueve los brazos, camina y corre». Esto arma, SOLO A PARTIR DE LOS SPRITES 2D que ya existen, mallas 3D:
 *   - PERSONAJES (Alexander, los zombies de todos los niveles, jefes, señoras): un muñeco de vóxeles con esqueleto (cadera, torso,
 *     cabeza, dos brazos, dos piernas, la mano y el hombro para lo que lleva). La cara, el polo, el short y los zapatos salen de los
 *     píxeles del sprite (cara de frente, perfil, espalda); los brazos y las piernas se animan (caminar, correr, guitarrazo, golpe,
 *     muerte, salto, la forma de moverse de cada zombie: cojo, muletas, silla de ruedas, gusano, en cuatro patas, skate, bici, moto…);
 *   - ANIMALES: perros y gatos de cuatro patas, gallinazos y Titina con alas que aletean;
 *   - PROPS: modelos hechos a mano para lo que más se ve (bicis, carretillas, carritos, conos, tachos, postes, faroles, árboles,
 *     palmeras, bancas, semáforos, señales) con los colores sacados de su sprite; lo demás, el sprite «inflado»: cada píxel con su
 *     grosor (redondo donde el dibujo es redondo, delgado donde es una lámina), con el arte pegado en la cara de adelante y de atrás;
 *   - OBJETOS SUELTOS Y NPC de otros módulos (que solo traen una función de dibujo): el cuadro inflado, cacheado por su contenido.
 * No toca lógica ni colisiones: iso3d.js pregunta aquí y dibuja. Sin WebGL o sin iso3d.js, esto no hace nada.
 * Vértice (13 floats): x y z · nx ny nz · u v · r g b emisivo · hueso. Espacio local de un personaje: +X adelante, +Y su derecha,
 * +Z arriba, pies en el origen. Props: x este, y sur (la cara del sprite mira al sur, como en el 2D), z arriba.
 * API: ACH.modelos3d = { P, character(e, G), pose(e, G, dt, ...), prop(pr, s), loose(canvas, key), corpse(z), FL, mats…, stats() } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var FL = 13;   // floats por vértice
  var P = {
    on: 1,             // 0 = las tarjetas de siempre (v4)
    props: 1,          // props 3D (0 = tarjetas)
    loose: 1,          // objetos sueltos / NPC inflados
    walkLeg: 0.62, walkArm: 0.5, runLeg: 0.95, runArm: 1.05, runLean: 0.22, bob: 0.7,
    zReach: 1.32,      // brazos de zombie hacia adelante (rad)
    inflMax: 9,        // grosor máximo (a cada lado) de un sprite inflado
    smooth: 1, smoothMax: 7000,   // props inflados con piel lisa (inflateSmooth) y desde cuántas celdas se arman a menos resolución (celular: menos)
    looseMax: 140      // cuadros sueltos en caché (GPU)
  };
  try { if (window.matchMedia('(pointer: coarse)').matches) P.smoothMax = 2600; } catch (e) { /* sin matchMedia */ }
  var STATS = { chars: 0, props: 0, loose: 0, looseHit: 0, looseMiss: 0, verts: 0, fails: 0 };

  /* ======================== utilidades ======================== */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lum(r, g, b) { return 0.3 * r + 0.59 * g + 0.11 * b; }
  var scr = null, scrG = null;
  function pixels(c) {   // RGBA de un lienzo (cacheado en el lienzo; los sprites no cambian salvo el recoloreo de aspecto.js)
    if (!c || !c.width) return null;
    if (c.__m3px && c.__m3px.w === c.width && c.__m3px.ver === VER) return c.__m3px;
    var d = null;
    try {
      if (!scr) { scr = document.createElement('canvas'); scrG = scr.getContext('2d', { willReadFrequently: true }); }
      if (scr.width < c.width || scr.height < c.height) { scr.width = Math.max(scr.width, c.width); scr.height = Math.max(scr.height, c.height); }
      scrG.globalCompositeOperation = 'copy'; scrG.drawImage(c, 0, 0); scrG.globalCompositeOperation = 'source-over';
      d = scrG.getImageData(0, 0, c.width, c.height).data;
    } catch (e) { d = null; }
    if (!d) return null;
    var o = { w: c.width, h: c.height, d: d, ver: VER, ax: c.ax === undefined ? (c.width >> 1) : c.ax, ay: c.ay === undefined ? c.height - 1 : c.ay };
    try { c.__m3px = o; } catch (e2) { /* nada */ }
    return o;
  }
  function px(I, x, y) { if (x < 0 || y < 0 || x >= I.w || y >= I.h) return null; var i = (y * I.w + x) * 4; return I.d[i + 3] < 128 ? null : [I.d[i], I.d[i + 1], I.d[i + 2], I.d[i + 3]]; }
  // contorno: el negro del sprite (#141216) y la luz de borde fría (outlineRim de sprites.js): no son cuerpo
  function isOutline(c) { if (!c) return true; var l = lum(c[0], c[1], c[2]); if (l < 30) return true; return (c[0] === 213 && c[1] === 219 && c[2] === 224) || (c[0] === 159 && c[1] === 176 && c[2] === 196); }
  function body(I, x, y) { var c = px(I, x, y); return c && !isOutline(c) ? c : null; }
  function modeOf(list, skip) {   // el color más común (agrupado de a 8 por canal)
    var cnt = {}, best = null, bn = 0;
    for (var i = 0; i < list.length; i++) {
      var c = list[i]; if (!c) continue;
      if (skip && skip(c)) continue;
      var k = (c[0] >> 3) + ',' + (c[1] >> 3) + ',' + (c[2] >> 3);
      var e = cnt[k] || (cnt[k] = { n: 0, c: c }); e.n++;
      if (e.n > bn) { bn = e.n; best = e.c; }
    }
    return best;
  }
  function near(a, b, t) { return a && b && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) <= (t || 40); }
  function hex(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16), 255]; }
  function sh(c, k) { return [clamp(Math.round(c[0] * k), 0, 255), clamp(Math.round(c[1] * k), 0, 255), clamp(Math.round(c[2] * k), 0, 255), 255]; }
  function sat(c) { var mx = Math.max(c[0], c[1], c[2]), mn = Math.min(c[0], c[1], c[2]); return mx ? (mx - mn) / mx : 0; }
  function hsh(a, b) { var h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  var VER = 1;   // sube al cambiar el aspecto de Alexander (los sprites se recolorean en su lugar)

  /* ======================== matrices (columna mayor, como WebGL) ======================== */
  function mI() { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }
  function mMul(a, b, o) {
    o = o || new Float32Array(16);
    var r = new Float32Array(16);
    for (var c = 0; c < 4; c++) for (var rr = 0; rr < 4; rr++) r[c * 4 + rr] = a[rr] * b[c * 4] + a[4 + rr] * b[c * 4 + 1] + a[8 + rr] * b[c * 4 + 2] + a[12 + rr] * b[c * 4 + 3];
    o.set(r); return o;
  }
  function mT(x, y, z) { var m = mI(); m[12] = x; m[13] = y; m[14] = z; return m; }
  function mS(x, y, z) { var m = mI(); m[0] = x; m[5] = y; m[10] = z; return m; }
  function mRx(a) { var c = Math.cos(a), s = Math.sin(a), m = mI(); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; }
  function mRy(a) { var c = Math.cos(a), s = Math.sin(a), m = mI(); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; }   // +Z → +X con a > 0
  function mRz(a) { var c = Math.cos(a), s = Math.sin(a), m = mI(); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; }
  function chain() { var m = arguments[0]; for (var i = 1; i < arguments.length; i++) m = mMul(m, arguments[i]); return m; }
  function apply(m, p) { return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]]; }

  /* ======================== constructor de mallas ======================== */
  function MB() { this.a = []; this.min = [1e9, 1e9, 1e9]; this.max = [-1e9, -1e9, -1e9]; }
  MB.prototype.v = function (p, n, uv, c, bone) {
    var a = this.a;
    a.push(p[0], p[1], p[2], n[0], n[1], n[2], uv ? uv[0] : 0, uv ? uv[1] : 0, c[0] / 255, c[1] / 255, c[2] / 255, c[4] || 0, bone || 0);
    for (var k = 0; k < 3; k++) { if (p[k] < this.min[k]) this.min[k] = p[k]; if (p[k] > this.max[k]) this.max[k] = p[k]; }
  };
  // cuadrilátero a b c d (en orden), normal n, color c ([r,g,b,a,emisivo]), uvs (4 pares) opcionales
  MB.prototype.quad = function (a, b, c, d, n, col, uvs, bone) {
    if (!n) { var u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; n = norm([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]); }
    var U = uvs || [null, null, null, null];
    this.v(a, n, U[0], col, bone); this.v(b, n, U[1], col, bone); this.v(c, n, U[2], col, bone);
    this.v(a, n, U[0], col, bone); this.v(c, n, U[2], col, bone); this.v(d, n, U[3], col, bone);
  };
  MB.prototype.tri = function (a, b, c, n, col, bone) {
    if (!n) { var u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; n = norm([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]); }
    this.v(a, n, null, col, bone); this.v(b, n, null, col, bone); this.v(c, n, null, col, bone);
  };
  // caja alineada; col = color o {t, b, n (−y), s (+y), e (+x), w (−x)}
  MB.prototype.box = function (x0, y0, z0, x1, y1, z1, col, bone, noBottom) {
    var t_; if (x0 > x1) { t_ = x0; x0 = x1; x1 = t_; } if (y0 > y1) { t_ = y0; y0 = y1; y1 = t_; } if (z0 > z1) { t_ = z0; z0 = z1; z1 = t_; }
    var C = col.length ? { t: col, b: col, n: col, s: col, e: col, w: col } : col;
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], C.t || C.s, null, bone);
    if (!noBottom) this.quad([x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0], [0, 0, -1], C.b || C.s, null, bone);
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], C.s, null, bone);
    this.quad([x1, y0, z1], [x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [0, -1, 0], C.n || C.s, null, bone);
    this.quad([x1, y1, z1], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [1, 0, 0], C.e || C.s, null, bone);
    this.quad([x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0], [-1, 0, 0], C.w || C.s, null, bone);
  };
  // tubo de a a b (radio r, n lados) con tapas
  MB.prototype.tube = function (a, b, r, n, col, bone, r2, caps) {
    n = n || 6; r2 = r2 === undefined ? r : r2;
    var d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), t = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    var u = norm(cross(d, t)), w = cross(d, u), i;
    var ra = [], rb = [], ns = [];
    for (i = 0; i < n; i++) {
      var an = (i + 0.5) / n * Math.PI * 2, cs = Math.cos(an), sn = Math.sin(an), dir = [u[0] * cs + w[0] * sn, u[1] * cs + w[1] * sn, u[2] * cs + w[2] * sn];
      ra.push([a[0] + dir[0] * r, a[1] + dir[1] * r, a[2] + dir[2] * r]); rb.push([b[0] + dir[0] * r2, b[1] + dir[1] * r2, b[2] + dir[2] * r2]); ns.push(dir);
    }
    for (i = 0; i < n; i++) {
      var j = (i + 1) % n, nn = norm([ns[i][0] + ns[j][0], ns[i][1] + ns[j][1], ns[i][2] + ns[j][2]]);
      this.quad(ra[i], ra[j], rb[j], rb[i], nn, col, null, bone);
    }
    if (caps !== false) for (i = 1; i + 1 < n; i++) { this.tri(rb[0], rb[i], rb[i + 1], d, col, bone); if (r > 0.01) this.tri(ra[0], ra[i + 1], ra[i], [-d[0], -d[1], -d[2]], col, bone); }
  };
  // elipsoide de baja resolución (centro c, radios r[3]); colFn(normal) opcional para variar el color
  MB.prototype.ell = function (c, r, seg, col, bone, colFn) {
    seg = seg || 6; var rows = Math.max(3, seg >> 1) + 1, i, j;
    function pt(i, j) { var th = i / (rows - 1) * Math.PI, ph = j / seg * Math.PI * 2; return [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)]; }
    for (i = 0; i < rows - 1; i++) for (j = 0; j < seg; j++) {
      var q = [pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j)], nn = norm([q[0][0] + q[2][0], q[0][1] + q[2][1], q[0][2] + q[2][2]]);
      var P4 = q.map(function (v) { return [c[0] + v[0] * r[0], c[1] + v[1] * r[1], c[2] + v[2] * r[2]]; });
      var cc = colFn ? colFn(nn, i, j) : col;
      if (i === 0) this.tri(P4[0], P4[3], P4[2], nn, cc, bone);
      else if (i === rows - 2) this.tri(P4[0], P4[3], P4[1], nn, cc, bone);
      else this.quad(P4[0], P4[3], P4[2], P4[1], nn, cc, null, bone);
    }
  };
  // cilindro vertical (eje z) con radios rx, ry
  MB.prototype.cyl = function (cx, cy, z0, z1, rx, ry, n, col, bone, topCol, rTop) {
    n = n || 8; var i, k = rTop === undefined ? 1 : rTop;
    for (i = 0; i < n; i++) {
      var a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, am = (a0 + a1) / 2;
      var p0 = [cx + Math.cos(a0) * rx, cy + Math.sin(a0) * ry], p1 = [cx + Math.cos(a1) * rx, cy + Math.sin(a1) * ry];
      var q0 = [cx + Math.cos(a0) * rx * k, cy + Math.sin(a0) * ry * k], q1 = [cx + Math.cos(a1) * rx * k, cy + Math.sin(a1) * ry * k];
      this.quad([q0[0], q0[1], z1], [q1[0], q1[1], z1], [p1[0], p1[1], z0], [p0[0], p0[1], z0], norm([Math.cos(am), Math.sin(am), (1 - k) * rx / Math.max(0.1, z1 - z0)]), col, null, bone);
      if (k > 0.01) this.tri([cx, cy, z1], [q1[0], q1[1], z1], [q0[0], q0[1], z1], [0, 0, 1], topCol || col, bone);
    }
  };
  MB.prototype.add = function (o) { if (o && o.a) { for (var i = 0; i < o.a.length; i++) this.a.push(o.a[i]); for (var k = 0; k < 3; k++) { this.min[k] = Math.min(this.min[k], o.min[k]); this.max[k] = Math.max(this.max[k], o.max[k]); } } };
  MB.prototype.done = function (extra) {
    var o = { v: new Float32Array(this.a), n: this.a.length / FL, min: this.min.slice(), max: this.max.slice() };
    if (extra) for (var k in extra) o[k] = extra[k];
    STATS.verts += o.n; return o;
  };
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }

  /* ======================== vóxeles (mallado voraz) ========================
     V = { nx, ny, nz, x0, y0, z0, s (lado del vóxel), occ: Uint8Array } ; color(i, j, k, cara) → [r,g,b] (cara: 0 +x, 1 −x, 2 +y, 3 −y, 4 +z, 5 −z)
     Junta en rectángulos las caras vecinas del mismo color: una cabeza de 8×8×10 sale en ~60 cuadros. */
  function voxel(nx, ny, nz, x0, y0, z0, s) { return { nx: nx, ny: ny, nz: nz, x0: x0, y0: y0, z0: z0, s: s || 1, occ: new Uint8Array(nx * ny * nz) }; }
  function vI(V, i, j, k) { return (k * V.ny + j) * V.nx + i; }
  function vGet(V, i, j, k) { return i >= 0 && j >= 0 && k >= 0 && i < V.nx && j < V.ny && k < V.nz && V.occ[vI(V, i, j, k)]; }
  var FN = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  function voxMesh(mb, V, color, bone) {
    var dims = [V.nx, V.ny, V.nz], s = V.s;
    for (var f = 0; f < 6; f++) {
      var ax = f >> 1, sg = (f & 1) ? -1 : 1, ua = (ax + 1) % 3, va = (ax + 2) % 3, nu = dims[ua], nv = dims[va];
      var mask = new Array(nu * nv);
      for (var sl = 0; sl < dims[ax]; sl++) {
        var any = false, u, v, q = [0, 0, 0];
        for (v = 0; v < nv; v++) for (u = 0; u < nu; u++) {
          q[ax] = sl; q[ua] = u; q[va] = v;
          var m = null;
          if (vGet(V, q[0], q[1], q[2])) {
            var nb = [q[0], q[1], q[2]]; nb[ax] += sg;
            if (!vGet(V, nb[0], nb[1], nb[2])) { var c = color(q[0], q[1], q[2], f); if (c) { m = c; any = true; } }
          }
          mask[v * nu + u] = m;
        }
        if (!any) continue;
        for (v = 0; v < nv; v++) for (u = 0; u < nu;) {
          var c0 = mask[v * nu + u]; if (!c0) { u++; continue; }
          var w = 1; while (u + w < nu && same(mask[v * nu + u + w], c0)) w++;
          var h = 1, ok = true;
          while (v + h < nv && ok) { for (var k = 0; k < w; k++) if (!same(mask[(v + h) * nu + u + k], c0)) { ok = false; break; } if (ok) h++; }
          for (var hh = 0; hh < h; hh++) for (var ww = 0; ww < w; ww++) mask[(v + hh) * nu + u + ww] = null;
          // cuadro en el plano ax = sl (+1 si mira hacia +)
          var pl = sl + (sg > 0 ? 1 : 0), A = [0, 0, 0], Bq = [0, 0, 0], Cq = [0, 0, 0], D = [0, 0, 0];
          A[ax] = Bq[ax] = Cq[ax] = D[ax] = pl;
          A[ua] = u; A[va] = v; Bq[ua] = u + w; Bq[va] = v; Cq[ua] = u + w; Cq[va] = v + h; D[ua] = u; D[va] = v + h;
          var P4 = [A, Bq, Cq, D].map(function (p) { return [V.x0 + p[0] * s, V.y0 + p[1] * s, V.z0 + p[2] * s]; });
          if (sg > 0) mb.quad(P4[0], P4[1], P4[2], P4[3], FN[f], c0, null, bone);
          else mb.quad(P4[0], P4[3], P4[2], P4[1], FN[f], c0, null, bone);
          u += w;
        }
      }
    }
  }
  function same(a, b) { return a && b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && (a[4] || 0) === (b[4] || 0); }

  /* ======================== sprite inflado (texturado) ========================
     Cada celda (cs×cs px) del sprite tiene un grosor a cada lado: el menor entre su perfil redondo a lo ancho (la corrida horizontal
     de píxeles que la contiene, como un cilindro) y a lo alto (la corrida vertical): un poste sale redondo, una cruceta o un letrero
     delgados, una copa gorda. La cara de adelante y la de atrás llevan el arte (textura, recorte por alfa); los costados, el color
     del borde. Ancla: x = ax, z = 0 en la última fila sólida (lo de abajo del ancla no se entierra), la cara de adelante mira a +y. */
  function inflate(c, opt) {
    opt = opt || {};
    var I = pixels(c); if (!I) return null;
    if (P.smooth && !opt.hard && ACH.iso3d && ACH.iso3d.P && ACH.iso3d.P.real) { var sm = inflateSmooth(c, opt, I); if (sm) return sm; }
    var w = I.w, h = I.h, d = I.d, x, y, i;
    var thr = opt.thr || 200, bot = -1, top = h, cL = w, cR = -1;
    var op = new Uint8Array(w * h);
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { i = (y * w + x) * 4; if (d[i + 3] >= thr) { op[y * w + x] = 1; if (y > bot) bot = y; if (y < top) top = y; if (x < cL) cL = x; if (x > cR) cR = x; } }
    if (bot < 0) return null;
    if (opt.bot !== undefined) bot = opt.bot;
    var cs = opt.cs || (Math.max(w, h) > 150 ? 3 : Math.max(w, h) > 70 ? 2 : 1);
    var gw = Math.ceil(w / cs), gh = Math.ceil(h / cs), g = new Uint8Array(gw * gh), gx, gy;
    for (gy = 0; gy < gh; gy++) for (gx = 0; gx < gw; gx++) {
      var n = 0; for (y = gy * cs; y < Math.min(h, gy * cs + cs); y++) for (x = gx * cs; x < Math.min(w, gx * cs + cs); x++) n += op[y * w + x];
      g[gy * gw + gx] = n * 2 >= cs * cs ? 1 : (n && cs === 1 ? 1 : 0);
    }
    // grosor por celda
    var T = new Float32Array(gw * gh), maxT = opt.maxT === undefined ? P.inflMax : opt.maxT, kT = opt.k || 1, minT = opt.minT === undefined ? 0.7 : opt.minT;
    for (gy = 0; gy < gh; gy++) {
      for (gx = 0; gx < gw;) {
        if (!g[gy * gw + gx]) { gx++; continue; }
        var e = gx; while (e + 1 < gw && g[gy * gw + e + 1]) e++;
        var R = (e - gx + 1) * cs / 2, cc = (gx + e + 1) * cs / 2;
        for (var q = gx; q <= e; q++) { var dx = (q + 0.5) * cs - cc; T[gy * gw + q] = Math.sqrt(Math.max(0, R * R - dx * dx)) + 0.5; }
        gx = e + 1;
      }
    }
    for (gx = 0; gx < gw; gx++) {
      for (gy = 0; gy < gh;) {
        if (!g[gy * gw + gx]) { gy++; continue; }
        var e2 = gy; while (e2 + 1 < gh && g[(e2 + 1) * gw + gx]) e2++;
        var R2 = (e2 - gy + 1) * cs / 2, c2 = (gy + e2 + 1) * cs / 2;
        for (var q2 = gy; q2 <= e2; q2++) { var dy = (q2 + 0.5) * cs - c2, tv = Math.sqrt(Math.max(0, R2 * R2 - dy * dy)) + 0.5, k2 = gy * gw + gx + (q2 - gy) * gw; T[k2] = Math.max(minT, Math.min(T[k2], tv, maxT) * kT); }
        gy = e2 + 1;
      }
    }
    // cuantizado (para juntar caras): de a 1 px (de a cs en los grandes)
    var qz = opt.q || (cs > 1 ? cs * 0.5 : 0.5);
    for (i = 0; i < T.length; i++) if (g[i]) T[i] = Math.max(qz, Math.round(T[i] / qz) * qz);
    var ax = opt.ax !== undefined ? opt.ax : I.ax, zb = bot + 1, mb = new MB(), W1 = 1 / w, H1 = 1 / h, white = [255, 255, 255, 255, 0];
    var em = opt.emissive || 0; if (em) white = [255, 255, 255, 255, em];
    function X(px_) { return px_ - ax; } function Z(py_) { return (zb - py_) * (opt.kz || 1); }
    // caras de adelante y atrás: rectángulos de igual grosor
    var used = new Uint8Array(gw * gh);
    for (gy = 0; gy < gh; gy++) for (gx = 0; gx < gw; gx++) {
      var k0 = gy * gw + gx; if (!g[k0] || used[k0]) continue;
      var t0 = T[k0], ww = 1; while (gx + ww < gw && g[k0 + ww] && !used[k0 + ww] && T[k0 + ww] === t0) ww++;
      var hh = 1, ok = true;
      while (gy + hh < gh && ok) { for (var kk = 0; kk < ww; kk++) { var k3 = (gy + hh) * gw + gx + kk; if (!g[k3] || used[k3] || T[k3] !== t0) { ok = false; break; } } if (ok) hh++; }
      for (var a1 = 0; a1 < hh; a1++) for (var b1 = 0; b1 < ww; b1++) used[(gy + a1) * gw + gx + b1] = 1;
      var x0 = gx * cs, x1 = Math.min(w, (gx + ww) * cs), y0 = gy * cs, y1 = Math.min(h, (gy + hh) * cs);
      var uv = [[x0 * W1, y0 * H1], [x1 * W1, y0 * H1], [x1 * W1, y1 * H1], [x0 * W1, y1 * H1]];
      mb.quad([X(x0), t0, Z(y0)], [X(x1), t0, Z(y0)], [X(x1), t0, Z(y1)], [X(x0), t0, Z(y1)], [0, 1, 0], white, uv, 0);
      mb.quad([X(x1), -t0, Z(y0)], [X(x0), -t0, Z(y0)], [X(x0), -t0, Z(y1)], [X(x1), -t0, Z(y1)], [0, -1, 0], white, [uv[1], uv[0], uv[3], uv[2]], 0);
    }
    // costados: donde la vecina es más delgada (o no hay), una pared de su grosor al nuestro (adelante y atrás)
    function Tn(xx, yy) { return xx < 0 || yy < 0 || xx >= gw || yy >= gh || !g[yy * gw + xx] ? 0 : T[yy * gw + xx]; }
    function edgeUV(xx, yy, ddx, ddy) {   // el píxel opaco del borde de la celda hacia (ddx, ddy)
      var bx = xx * cs + (ddx > 0 ? cs - 1 : 0), by = yy * cs + (ddy > 0 ? cs - 1 : 0), sx = bx, sy = by;
      for (var s2 = 0; s2 < cs; s2++) {
        sx = ddx ? clamp(bx - ddx * s2, 0, w - 1) : clamp(xx * cs + (cs >> 1), 0, w - 1);
        sy = ddy ? clamp(by - ddy * s2, 0, h - 1) : clamp(yy * cs + (cs >> 1), 0, h - 1);
        if (op[sy * w + sx]) break;
      }
      return [(sx + 0.5) * W1, (sy + 0.5) * H1];
    }
    // paredes horizontales (arriba/abajo de la celda): juntadas a lo largo de x
    [-1, 1].forEach(function (ddy) {
      for (gy = 0; gy < gh; gy++) for (gx = 0; gx < gw;) {
        var t = g[gy * gw + gx] ? T[gy * gw + gx] : 0, tn = Tn(gx, gy + ddy);
        if (t <= tn) { gx++; continue; }
        var e3 = gx; while (e3 + 1 < gw && g[gy * gw + e3 + 1] && T[gy * gw + e3 + 1] === t && Tn(e3 + 1, gy + ddy) === tn) e3++;
        var yy = ddy < 0 ? gy * cs : Math.min(h, (gy + 1) * cs), xa = gx * cs, xb = Math.min(w, (e3 + 1) * cs);
        var ua = edgeUV(gx, gy, 0, ddy), ub = edgeUV(e3, gy, 0, ddy), nrm = [0, 0, ddy < 0 ? 1 : -1];
        var UVq = [ua, [ub[0], ua[1]], [ub[0], ua[1]], ua];
        if (ddy < 0) {
          mb.quad([X(xa), tn, Z(yy)], [X(xb), tn, Z(yy)], [X(xb), t, Z(yy)], [X(xa), t, Z(yy)], nrm, white, UVq, 0);
          mb.quad([X(xa), -t, Z(yy)], [X(xb), -t, Z(yy)], [X(xb), -tn, Z(yy)], [X(xa), -tn, Z(yy)], nrm, white, UVq, 0);
        } else {
          mb.quad([X(xa), t, Z(yy)], [X(xb), t, Z(yy)], [X(xb), tn, Z(yy)], [X(xa), tn, Z(yy)], nrm, white, UVq, 0);
          mb.quad([X(xa), -tn, Z(yy)], [X(xb), -tn, Z(yy)], [X(xb), -t, Z(yy)], [X(xa), -t, Z(yy)], nrm, white, UVq, 0);
        }
        gx = e3 + 1;
      }
    });
    // paredes verticales (izquierda/derecha): juntadas a lo largo de y
    [-1, 1].forEach(function (ddx) {
      for (gx = 0; gx < gw; gx++) for (gy = 0; gy < gh;) {
        var t = g[gy * gw + gx] ? T[gy * gw + gx] : 0, tn = Tn(gx + ddx, gy);
        if (t <= tn) { gy++; continue; }
        var e4 = gy; while (e4 + 1 < gh && g[(e4 + 1) * gw + gx] && T[(e4 + 1) * gw + gx] === t && Tn(gx + ddx, e4 + 1) === tn) e4++;
        var xx = ddx < 0 ? gx * cs : Math.min(w, (gx + 1) * cs), ya = gy * cs, yb = Math.min(h, (e4 + 1) * cs);
        var va = edgeUV(gx, gy, ddx, 0), vb = edgeUV(gx, e4, ddx, 0), nrm = [ddx, 0, 0];
        var UVq = [va, va, [va[0], vb[1]], [va[0], vb[1]]];
        mb.quad([X(xx), t, Z(ya)], [X(xx), tn, Z(ya)], [X(xx), tn, Z(yb)], [X(xx), t, Z(yb)], nrm, white, UVq, 0);
        mb.quad([X(xx), -tn, Z(ya)], [X(xx), -t, Z(ya)], [X(xx), -t, Z(yb)], [X(xx), -tn, Z(yb)], nrm, white, UVq, 0);
        gy = e4 + 1;
      }
    });
    var o = mb.done({ tex: c, cut: 0.5, top: Z(top), zb: zb });
    return o;
  }

  /* ======================== sprite inflado LISO (AGRESTE.md «Calidad») ========================
     El mismo grosor que inflate(), pero como una sola piel: los vértices van en las esquinas de las celdas, con el grosor promediado y
     suavizado; en el borde se corren hacia el contorno («surface nets» en 2D) y las escaleras de píxeles quedan como curvas y diagonales.
     Las normales salen de la malla: un poste se alumbra como un cilindro, un letrero como una plancha con canto. La textura es el sprite
     con el borde estirado 2 px (así el contorno corrido nunca cae en un texel transparente). */
  function dilated(c, I, op) {
    var w = I.w, h = I.h, o = document.createElement('canvas'); o.width = w; o.height = h;
    var g = o.getContext('2d'), im = g.createImageData(w, h), d = im.data, on = new Uint8Array(op), i, x, y, k;
    for (i = 0; i < w * h; i++) if (op[i]) { for (k = 0; k < 3; k++) d[i * 4 + k] = I.d[i * 4 + k]; d[i * 4 + 3] = 255; }
    for (var it = 0; it < 3; it++) {
      var nw = new Uint8Array(on);
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        i = y * w + x; if (on[i]) continue;
        var r = 0, gg = 0, b = 0, n = 0;
        for (var a = -1; a <= 1; a++) for (var e = -1; e <= 1; e++) { var X = x + e, Y = y + a; if (X < 0 || Y < 0 || X >= w || Y >= h || !on[Y * w + X]) continue; var j = (Y * w + X) * 4; r += d[j]; gg += d[j + 1]; b += d[j + 2]; n++; }
        if (n) { d[i * 4] = r / n; d[i * 4 + 1] = gg / n; d[i * 4 + 2] = b / n; d[i * 4 + 3] = 255; nw[i] = 1; }
      }
      on = nw;
    }
    g.putImageData(im, 0, 0); return o;
  }
  function inflateSmooth(c, opt, I) {
    var w = I.w, h = I.h, d = I.d, thr = opt.thr || 200, op = new Uint8Array(w * h), x, y, i, j, k, bot = -1, top = h, cnt = 0;
    for (i = 0; i < w * h; i++) if (d[i * 4 + 3] >= thr) { op[i] = 1; cnt++; y = (i / w) | 0; if (y > bot) bot = y; if (y < top) top = y; }
    if (bot < 0) return null;
    if (opt.bot !== undefined) bot = opt.bot;
    var cs = opt.cs || 1; if (!opt.cs) while (cnt / (cs * cs) > P.smoothMax && cs < 4) cs++;
    var gw = Math.ceil(w / cs), gh = Math.ceil(h / cs), g = new Uint8Array(gw * gh);
    for (y = 0; y < gh; y++) for (x = 0; x < gw; x++) { var n = 0; for (j = y * cs; j < Math.min(h, y * cs + cs); j++) for (i = x * cs; i < Math.min(w, x * cs + cs); i++) n += op[j * w + i]; g[y * gw + x] = n * 2 >= cs * cs ? 1 : 0; }
    // grosor: perfil redondo por fila y por columna, el menor de los dos; después se suaviza (solo entre celdas llenas)
    var T = new Float32Array(gw * gh), Tv = new Float32Array(gw * gh), maxT = opt.maxT === undefined ? P.inflMax : opt.maxT, kT = opt.k || 1, minT = opt.minT === undefined ? 0.7 : opt.minT;
    function runs(N, M, at, out) { for (var a = 0; a < M; a++) for (var b = 0; b < N;) { if (!g[at(b, a)]) { b++; continue; } var e = b; while (e + 1 < N && g[at(e + 1, a)]) e++; var R = (e - b + 1) * cs / 2, cc = (b + e + 1) * cs / 2; for (var q = b; q <= e; q++) { var dx = (q + 0.5) * cs - cc; out[at(q, a)] = Math.sqrt(Math.max(0, R * R - dx * dx)) + 0.5; } b = e + 1; } }
    runs(gw, gh, function (b, a) { return a * gw + b; }, T); runs(gh, gw, function (b, a) { return b * gw + a; }, Tv);
    for (i = 0; i < T.length; i++) T[i] = g[i] ? Math.max(minT, Math.min(T[i], Tv[i], maxT) * kT) : 0;
    function blurT(times) { for (var t = 0; t < times; t++) { var o = new Float32Array(T); for (y = 0; y < gh; y++) for (x = 0; x < gw; x++) { i = y * gw + x; if (!g[i]) continue; var s = o[i] * 2, m = 2; if (x && g[i - 1]) { s += o[i - 1]; m++; } if (x + 1 < gw && g[i + 1]) { s += o[i + 1]; m++; } if (y && g[i - gw]) { s += o[i - gw]; m++; } if (y + 1 < gh && g[i + gw]) { s += o[i + gw]; m++; } T[i] = s / m; } } }
    blurT(maxT > 2 ? 2 : 1);
    // vértices en las esquinas
    var VW = gw + 1, VH = gh + 1, px_ = new Float32Array(VW * VH), py_ = new Float32Array(VW * VH), pt = new Float32Array(VW * VH), bd = new Uint8Array(VW * VH);
    function G_(a, b) { return a >= 0 && b >= 0 && a < gw && b < gh ? g[b * gw + a] : 0; }
    for (y = 0; y < VH; y++) for (x = 0; x < VW; x++) {
      i = y * VW + x; var a0 = G_(x - 1, y - 1), a1 = G_(x, y - 1), a2 = G_(x - 1, y), a3 = G_(x, y), s4 = a0 + a1 + a2 + a3; px_[i] = x; py_[i] = y; if (!s4) continue;
      pt[i] = ((a0 ? T[(y - 1) * gw + x - 1] : 0) + (a1 ? T[(y - 1) * gw + x] : 0) + (a2 ? T[y * gw + x - 1] : 0) + (a3 ? T[y * gw + x] : 0)) / s4;
      if (s4 === 4) continue;
      bd[i] = 1; var ex = 0, ey = 0, ne = 0;
      if (a0 !== a1) { ey -= 0.5; ne++; } if (a2 !== a3) { ey += 0.5; ne++; } if (a0 !== a2) { ex -= 0.5; ne++; } if (a1 !== a3) { ex += 0.5; ne++; }
      if (ne) { px_[i] += ex / ne; py_[i] += ey / ne; }
      pt[i] *= maxT > 2 ? 0.72 : 0.92;
    }
    // una pasada a lo largo del contorno: los dientes de 1 px desaparecen
    var nx_ = new Float32Array(px_), ny_ = new Float32Array(py_);
    for (y = 0; y < VH; y++) for (x = 0; x < VW; x++) {
      i = y * VW + x; if (!bd[i]) continue; var sx = 0, sy = 0, m2 = 0;
      if (x && bd[i - 1] && G_(x - 1, y - 1) !== G_(x - 1, y)) { sx += px_[i - 1]; sy += py_[i - 1]; m2++; } if (x + 1 < VW && bd[i + 1] && G_(x, y - 1) !== G_(x, y)) { sx += px_[i + 1]; sy += py_[i + 1]; m2++; }
      if (y && bd[i - VW] && G_(x - 1, y - 1) !== G_(x, y - 1)) { sx += px_[i - VW]; sy += py_[i - VW]; m2++; } if (y + 1 < VH && bd[i + VW] && G_(x - 1, y) !== G_(x, y)) { sx += px_[i + VW]; sy += py_[i + VW]; m2++; }
      if (m2 === 2) { nx_[i] = clamp(px_[i] * 0.5 + sx * 0.25, x - 0.5, x + 0.5); ny_[i] = clamp(py_[i] * 0.5 + sy * 0.25, y - 0.5, y + 0.5); }
    }
    px_ = nx_; py_ = ny_;
    var ax = opt.ax !== undefined ? opt.ax : I.ax, zb = bot + 1, kz = opt.kz || 1, mb = new MB(), col = [255, 255, 255, 255, opt.emissive || 0];
    function pos(i, sg) { return [px_[i] * cs - ax, sg * pt[i], (zb - py_[i] * cs) * kz]; }
    function uvo(i) { return [clamp(px_[i] * cs / w, 0, 1), clamp(py_[i] * cs / h, 0, 1)]; }
    // normales de la cara de adelante, por vértice (la de atrás es su espejo)
    var N = new Float32Array(VW * VH * 3);
    function addN(a, b, c_) { var A = pos(a, 1), B = pos(b, 1), C = pos(c_, 1), u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], q = cross(u, v); if (q[1] < 0) q = [-q[0], -q[1], -q[2]]; [a, b, c_].forEach(function (e) { N[e * 3] += q[0]; N[e * 3 + 1] += q[1]; N[e * 3 + 2] += q[2]; }); }
    for (y = 0; y < gh; y++) for (x = 0; x < gw; x++) if (g[y * gw + x]) { i = y * VW + x; addN(i, i + 1, i + VW + 1); addN(i, i + VW + 1, i + VW); }
    function nr(i, sg) { return norm([N[i * 3], sg * N[i * 3 + 1], N[i * 3 + 2]]); }
    // letreros de dos caras: si la silueta es pareja, la de atrás lleva el dibujo volteado para que se lea desde los dos lados
    // (cada fila se voltea alrededor de su propio centro: un PARE en su poste, con el semáforo al lado, también se lee bien por atrás)
    var uvb = uvo; if (opt.both) {
      var RC = new Float32Array(h), eq = 0, last = -1; for (y = 0; y < h; y++) { var L0 = w, R0 = -1; for (x = 0; x < w; x++) if (op[y * w + x]) { if (x < L0) L0 = x; R0 = x; } if (R0 < 0) { RC[y] = last; continue; } RC[y] = last = (L0 + R0 + 1) / 2; for (x = L0; x <= R0; x++) if (op[y * w + x] && op[y * w + L0 + R0 - x]) eq++; }
      if (eq > cnt * 0.86) uvb = function (i) { var yy = clamp(Math.floor(py_[i] * cs), 0, h - 1), c0 = RC[yy], n = 1; for (var q = 1; q < 3; q++) { if (yy - q >= top && RC[yy - q] >= 0) { c0 += RC[yy - q]; n++; } if (yy + q <= bot && RC[yy + q] >= 0) { c0 += RC[yy + q]; n++; } } return [clamp((2 * c0 / n - px_[i] * cs) / w, 0, 1), clamp(py_[i] * cs / h, 0, 1)]; };
    }
    function emit(a, b, c_, sg) { var uf = sg < 0 ? uvb : uvo; mb.v(pos(a, sg), nr(a, sg), uf(a), col, 0); mb.v(pos(b, sg), nr(b, sg), uf(b), col, 0); mb.v(pos(c_, sg), nr(c_, sg), uf(c_), col, 0); }
    // interior plano: las celdas parejas de una fila van en un solo cuadro
    for (y = 0; y < gh; y++) for (x = 0; x < gw;) {
      if (!g[y * gw + x]) { x++; continue; }
      i = y * VW + x; var e5 = x, fl = function (q) { var z = y * VW + q; return !bd[z] && !bd[z + VW] && Math.abs(pt[z] - pt[z + 1]) < 0.01 && Math.abs(pt[z + VW] - pt[z + VW + 1]) < 0.01 && !bd[z + 1] && !bd[z + VW + 1]; };
      if (fl(x)) while (e5 + 1 < gw && g[y * gw + e5 + 1] && fl(e5 + 1)) e5++;
      var r1 = y * VW + e5 + 1;
      emit(i, r1, r1 + VW, 1); emit(i, r1 + VW, i + VW, 1); emit(r1, i, i + VW, -1); emit(r1, i + VW, r1 + VW, -1);
      x = e5 + 1;
    }
    // canto: donde la celda vecina está vacía
    function rim(a, b, nx, nz) {
      var A = pos(a, 1), B = pos(b, 1), A2 = pos(a, -1), B2 = pos(b, -1), n0 = [B[2] - A[2], 0, A[0] - B[0]]; if (n0[0] * nx + n0[2] * nz < 0) n0 = [-n0[0], 0, -n0[2]]; n0 = norm(n0);
      mb.quad(A, B, B2, A2, n0, col, [uvo(a), uvo(b), uvo(b), uvo(a)], 0);
    }
    for (y = 0; y < gh; y++) for (x = 0; x < gw; x++) if (g[y * gw + x]) {
      i = y * VW + x;
      if (!G_(x, y - 1)) rim(i, i + 1, 0, 1); if (!G_(x, y + 1)) rim(i + VW, i + VW + 1, 0, -1); if (!G_(x - 1, y)) rim(i, i + VW, -1, 0); if (!G_(x + 1, y)) rim(i + 1, i + VW + 1, 1, 0);
    }
    return mb.done({ tex: dilated(c, I, op), cut: 0, smooth: 1, top: (zb - top) * kz, zb: zb });
  }

  /* ======================== PERSONAJES: muñeco de vóxeles con esqueleto ========================
     Huesos: 0 cadera · 1 torso · 2 cabeza · 3 brazo derecho · 4 brazo izquierdo · 5 pierna derecha · 6 pierna izquierda.
     Cada hueso guarda su malla en coordenadas propias (el pivote en el origen): el torso sube desde la cintura, la cabeza desde el
     cuello, los brazos cuelgan del hombro, las piernas de la cadera.
     Dos familias de sprites (sprites.js y zombies.js):
       - DE FRENTE (Alexander, los zombies base y los músicos): plantilla de 20 px de ancho, ancla en (10, pies). Se busca el cuello
         (la fila más angosta entre la cabeza y el polo) y desde ahí todo cae en su sitio: cabeza, polo (6 filas), short, piernas.
         La cara, el polo y el short salen tal cual (vóxel por píxel); con perfil y espalda (Alexander) la cabeza es la intersección
         de las dos siluetas (la de frente y la de perfil) y cada costado lleva su arte;
       - DE PERFIL (los zombies variados, las señoras, los jefes): la cabeza lleva el perfil del sprite en sus costados; el cuerpo,
         los colores de cada franja (pelo, piel, polo, pantalón, zapatos). */
  function rowCount(I, r, c0, c1) { var n = 0; for (var x = c0; x <= c1; x++) if (body(I, x, r)) n++; return n; }
  function findNeck(F) {
    var ax = F.ax, ay = F.ay, best = -1, bn = 99;
    for (var r = ay - 18; r <= ay - 9; r++) {
      var n = rowCount(F, r, ax - 5, ax + 4);
      if (n >= 1 && n <= 4 && rowCount(F, r - 1, ax - 5, ax + 4) >= 4 && rowCount(F, r + 1, ax - 5, ax + 4) >= 7 && n < bn) { bn = n; best = r; }
    }
    return best;
  }
  function frontOk(F) { return F && F.w >= 18 && F.w <= 24 && findNeck(F) > 0; }
  function edgeCol(I, r, c0, c1, fromLeft) {
    if (fromLeft) { for (var x = c0; x <= c1; x++) { var c = body(I, x, r); if (c) return c; } }
    else for (var x2 = c1; x2 >= c0; x2--) { var c2 = body(I, x2, r); if (c2) return c2; }
    return null;
  }
  function colTop(I, x, r0, r1) { for (var r = r0; r <= r1; r++) { var c = body(I, x, r); if (c) return c; } return null; }
  function colBot(I, x, r0, r1) { for (var r = r1; r >= r0; r--) { var c = body(I, x, r); if (c) return c; } return null; }

  // una parte de la plantilla de frente: columnas [c0, c1], filas [r0, r1] del sprite F; profundidad por fila depth(r) → [xa, xb)
  // (o la silueta de perfil S: columnas [s0, s1]). piv = [x, y, z] del pivote en coordenadas del modelo (z desde los pies).
  function frontPart(mb, F, B, S, o, bone, piv) {
    var c0 = o.c0, c1 = o.c1, r0 = o.r0, r1 = o.r1, ax = F.ax, ay = F.ay, nW = c1 - c0 + 1, nH = r1 - r0 + 1;
    var xa = 1e9, xb = -1e9, r, i, j, k;
    var dep = [];
    for (r = r0; r <= r1; r++) {
      var dd = o.depth(r); dep.push(dd); if (dd) { xa = Math.min(xa, dd[0]); xb = Math.max(xb, dd[1]); }
    }
    if (xa > xb) return;
    var nD = xb - xa, V = voxel(nD, nW, nH, xa - piv[0], ax - 1 - c1 - piv[1], ay - r1 - piv[2], 1);
    for (k = 0; k < nH; k++) {
      r = r1 - k; var d2 = dep[r - r0]; if (!d2) continue;
      for (j = 0; j < nW; j++) {
        var sx = c1 - j; if (!body(F, sx, r)) continue;
        for (i = 0; i < nD; i++) {
          var X = xa + i; if (X < d2[0] || X >= d2[1]) continue;
          if (o.chamfer && (i === 0 || i === nD - 1) && (j === 0 || j === nW - 1)) continue;
          if (o.sideMask && !o.sideMask(X, r)) continue;
          V.occ[vI(V, i, j, k)] = 1;
        }
      }
    }
    var hair = o.hair;
    voxMesh(mb, V, function (i, j, k, f) {
      var sx = c1 - j, rr = r1 - k, X = xa + i, c = null;
      switch (f) {
        case 0: c = body(F, sx, rr); break;
        case 1: if (B) c = body(B, B.ax + (ax - 1 - c1 + j), rr); if (!c) c = o.back ? o.back(sx, rr) : body(F, sx, rr); break;
        case 2: if (o.side) c = o.side(X, rr); if (!c) c = edgeCol(F, rr, c0, c1, true); break;
        case 3: if (o.side) c = o.side(X, rr); if (!c) c = edgeCol(F, rr, c0, c1, false); break;
        case 4: c = (o.topCol && o.topCol(sx, X)) || colTop(F, sx, r0, r1); break;
        case 5: c = colBot(F, sx, r0, r1); if (c) c = sh(c, 0.75); break;
      }
      return c || hair || [128, 128, 128, 255];
    }, bone);
  }
  // un brazo sintetizado: 2×2, manga arriba (si la hay) y mano abajo, colgando del hombro (z de 0 a −L)
  function armMesh(mb, bone, L, sleeve, skin, nS, w) {
    w = w || 2; var h = w / 2;
    if (nS > 0) mb.box(-h, -h, -nS, h, h, 0, sleeve, bone);
    mb.box(-h, -h, -L, h, h, -nS, skin, bone, false);
    mb.box(-h - 0.01, -h - 0.01, -L, h + 0.01, h + 0.01, -L + 1, sh(skin, 1.08), bone);   // la mano, un pelito más clara
  }
  function armCols(F, cols, r0, r1) {
    var out = [];
    for (var r = r0; r <= r1; r++) { var best = null; for (var q = 0; q < cols.length; q++) { var c = body(F, cols[q], r); if (c) { best = c; break; } } if (best) out.push(best); }
    return out;
  }
  function buildFront(F, B, S, opts) {
    opts = opts || {};
    var ax = F.ax, ay = F.ay, N = findNeck(F); if (N < 0) return null;
    var hc0 = ax - 5, hc1 = ax + 4, top = -1, r, x;
    for (r = 0; r < N && top < 0; r++) if (rowCount(F, r, hc0, hc1)) top = r;
    var hx0 = 99, hx1 = -1;
    for (r = top; r <= N; r++) for (x = hc0; x <= hc1; x++) if (body(F, x, r)) { hx0 = Math.min(hx0, x); hx1 = Math.max(hx1, x); }
    var hipR = N + 7, hipZ = ay - hipR, neckZ = ay - N, small = ay - N < 12;
    var mb = new MB(), rig = { hipZ: hipZ, torsoH: neckZ - hipZ, neckZ: neckZ, shY: 6, shZ: neckZ - hipZ - 0.5, legY: 2, armL: small ? 4 : 5, headH: neckZ + 1 - (ay - top), H: ay - top + 1 };
    var hair = modeOf([body(F, ax - 1, top), body(F, ax, top), body(F, ax - 2, top + 1), body(F, ax + 1, top + 1), body(F, ax, top + 1)]) || [50, 40, 30, 255];
    rig.hair = hair;
    // cabeza (con el cuello): perfil si hay, si no una caja con las esquinas redondeadas
    var hs0 = 0, hs1 = -1, sideMask = null, side = null, hD = 8;
    if (S) {
      hs0 = 99; for (r = top; r <= N; r++) for (x = 0; x < S.w; x++) if (body(S, x, r)) { hs0 = Math.min(hs0, x); hs1 = Math.max(hs1, x); }
      if (hs1 - hs0 >= 5 && hs1 - hs0 <= 11) {
        var sc = (hs0 + hs1 + 1) / 2;
        hD = hs1 - hs0 + 1;
        sideMask = function (X, rr) { return !!body(S, Math.floor(X + sc), rr); };
        side = function (X, rr) { return body(S, Math.floor(X + sc), rr); };
      }
    }
    var faceBot = N - 1;
    frontPart(mb, F, B, S, { c0: hx0, c1: hx1, r0: top, r1: N, hair: hair, chamfer: !sideMask, sideMask: sideMask, side: side,
      depth: function (rr) { if (rr === N) return [-1, 1]; return [-Math.floor(hD / 2), Math.ceil(hD / 2)]; },
      back: function (sx, rr) { return rr >= faceBot ? (body(F, sx, rr) && sh(body(F, sx, rr), 0.85)) : hair; } }, 2, [0, 0, neckZ]);
    // torso: polo + la primera fila del short
    var tD = S ? 6 : (small ? 5 : 6);
    frontPart(mb, F, B, null, { c0: ax - 5, c1: ax + 4, r0: N + 1, r1: hipR, depth: function () { return [-Math.floor(tD / 2), Math.ceil(tD / 2)]; } }, 1, [0, 0, hipZ]);
    // piernas: el resto del short, la pierna y el zapato (que asoma adelante)
    function legDepth(rr) {
      if (rr === ay) return [-1, 2];
      var lw = rowCount(F, rr, ax - 4, ax - 1);
      return lw >= 3 ? [-2, 2] : [-1, 1];
    }
    frontPart(mb, F, null, null, { c0: ax - 4, c1: ax - 1, r0: hipR + 1, r1: ay, depth: legDepth }, 5, [0, 2, hipZ]);
    frontPart(mb, F, null, null, { c0: ax, c1: ax + 3, r0: hipR + 1, r1: ay, depth: legDepth }, 6, [0, -2, hipZ]);
    rig.legY = 2;
    // brazos: colores de las columnas de los brazos del sprite (manga y piel)
    var skin = modeOf(armCols(F, [ax - 7, ax - 6, ax + 5, ax + 6], N + 1, hipR + 2)) || [168, 113, 76, 255];
    var aR = armCols(F, [ax - 7, ax - 6], N - 3, hipR + 1), sleeve = aR.length ? aR[0] : skin;
    var nS = near(sleeve, skin, 30) ? 0 : 2;
    if (opts.skin) skin = opts.skin;
    rig.skin = skin; rig.sleeve = nS ? sleeve : null;
    armMesh(mb, 3, rig.armL, sleeve, skin, nS); armMesh(mb, 4, rig.armL, sleeve, skin, nS);
    rig.shY = 6;
    return { mesh: mb.done({ rig: rig }), rig: rig };
  }

  // familia de perfil: el sprite mira a la derecha
  function buildProfile(S, opts) {
    opts = opts || {};
    var ax = S.ax, ay = S.ay, top = -1, r, x, w = S.w;
    for (r = 0; r <= ay && top < 0; r++) for (x = 0; x < w; x++) if (body(S, x, r)) { top = r; break; }
    if (top < 0) return null;
    var H = ay - top + 1; if (H < 12) return null;
    var hH = clamp(Math.round(H * (opts.headK || 0.34)), 6, 11), hipZ = Math.round(H * (opts.hipK || 0.4)), neckZ = H - hH;
    // centro del cuerpo: el promedio de las columnas a la altura de la cadera
    var sx = 0, sn = 0;
    for (r = ay - hipZ - 2; r <= ay - hipZ + 2; r++) for (x = 0; x < w; x++) if (body(S, x, r)) { sx += x; sn++; }
    var cx = sn ? Math.round(sx / sn) : ax;
    function band(z0, z1, c0, c1) { var L = []; for (var zz = z0; zz <= z1; zz++) { var rr = ay - zz; for (var xx = c0; xx <= c1; xx++) L.push(body(S, xx, rr)); } return L; }
    var headRows = [ay - H + 1, ay - neckZ];
    var hs0 = 99, hs1 = -1;
    for (r = headRows[0]; r <= headRows[1]; r++) for (x = 0; x < w; x++) if (body(S, x, r)) { hs0 = Math.min(hs0, x); hs1 = Math.max(hs1, x); }
    var hair = modeOf(band(H - 2, H, 0, w - 1)) || [50, 40, 30, 255];
    var skin = opts.skin || modeOf(band(neckZ, H - 2, hs0, hs1), function (c) { return near(c, hair, 24); }) || [147, 160, 131, 255];
    var shirt = opts.shirt || modeOf(band(hipZ + 1, neckZ - 1, cx - 2, cx + 2), function (c) { return near(c, skin, 20); }) || [107, 90, 71, 255];
    var pants = opts.pants || modeOf(band(2, hipZ - 1, cx - 4, cx + 4), function (c) { return near(c, skin, 18); }) || [61, 65, 73, 255];
    var shoe = modeOf(band(0, 1, 0, w - 1)) || [43, 38, 34, 255];
    var eye = null, eyeR = -1, eyeX = -1;
    for (r = headRows[0]; r <= headRows[1]; r++) for (x = hs0; x <= hs1; x++) { var c = body(S, x, r); if (c && lum(c[0], c[1], c[2]) > 185 && (!eye || x > eyeX)) { eye = c; eyeR = r; eyeX = x; } }
    var mb = new MB(), rig = { hipZ: hipZ, torsoH: neckZ - hipZ, neckZ: neckZ, H: H, headH: hH, hair: hair, skin: skin, sleeve: null, armL: Math.max(4, Math.round((neckZ - hipZ) * 0.85)), legY: 1.7 };
    // cabeza: alto hH, ancho 7, profundidad la del perfil
    var hD = clamp(hs1 - hs0 + 1, 5, 10), hW = opts.headW || 7, sc = (hs0 + hs1 + 1) / 2, V = voxel(hD, hW, hH, -hD / 2, -hW / 2, 0, 1), i, j, k;
    for (k = 0; k < hH; k++) for (i = 0; i < hD; i++) {
      var rr = ay - (neckZ + k), sxx = Math.floor(i - hD / 2 + sc);
      if (!body(S, sxx, rr) && !(k === 0 && i > 1 && i < hD - 2)) continue;
      for (j = 0; j < hW; j++) { if ((j === 0 || j === hW - 1) && (i === 0 || i === hD - 1 || k === hH - 1)) continue; V.occ[vI(V, i, j, k)] = 1; }
    }
    var mouth = sh(skin, 0.45), eyeC = eye || [233, 236, 213, 255];
    voxMesh(mb, V, function (i, j, k, f) {
      var rr = ay - (neckZ + k), sxx = Math.floor(i - hD / 2 + sc);
      if (f === 2 || f === 3) return body(S, sxx, rr) || skin;
      if (f === 4) return hair;
      if (f === 5) return sh(skin, 0.8);
      if (f === 1) return edgeCol(S, rr, hs0, hs1, true) || hair;
      // la cara (de frente): el color del borde de adelante del perfil, con los ojos y la boca
      var cc = edgeCol(S, rr, hs0, hs1, false) || skin;
      if (eye && rr === eyeR && (j === 1 || j === hW - 2)) return eyeC;
      if (eye && rr === eyeR + 2 && (j === (hW >> 1) || j === (hW >> 1) - 1) && !opts.human) return mouth;
      return cc;
    }, 2);
    // torso: caja con el perfil del polo en los costados (franjas, chalecos, bandas)
    var tW = opts.torsoW || 8, tD = 5, tH = neckZ - hipZ;
    var V2 = voxel(tD, tW, tH, -tD / 2, -tW / 2, 0, 1);
    for (k = 0; k < tH; k++) for (i = 0; i < tD; i++) for (j = 0; j < tW; j++) if (!((j === 0 || j === tW - 1) && (i === 0 || i === tD - 1) && k === tH - 1)) V2.occ[vI(V2, i, j, k)] = 1;
    voxMesh(mb, V2, function (i, j, k, f) {
      var rr = ay - (hipZ + k), sxx = cx - 2 + i, c;
      if (f === 2 || f === 3) c = body(S, sxx, rr);
      else if (f === 0) c = body(S, cx + 2, rr);
      else if (f === 1) c = body(S, cx - 3, rr);
      if (c && near(c, skin, 14) && f !== 4) c = shirt;   // el brazo pintado encima del polo: se ve el polo
      return c || shirt;
    }, 1);
    // piernas y brazos (colores)
    var legL = hipZ;
    [5, 6].forEach(function (b) {
      mb.box(-1.25, -1.25, -legL + 1, 1.25, 1.25, 0, pants, b);
      mb.box(-1.5, -1.3, -legL, 2.5, 1.3, -legL + 1, shoe, b);
    });
    armMesh(mb, 3, rig.armL, shirt, skin, 2); armMesh(mb, 4, rig.armL, shirt, skin, 2);
    rig.shY = tW / 2 + 1;
    rig.skirt = !!opts.skirt;
    if (opts.skirt) mb.box(-3, -3.6, -Math.round(hipZ * 0.6), 3, 3.6, 0.5, pants, 0);
    return { mesh: mb.done({ rig: rig }), rig: rig, cols: { hair: hair, skin: skin, shirt: shirt, pants: pants, shoe: shoe } };
  }

  /* ======================== ACCESORIOS (cosas que se llevan o en las que se va) ========================
     Cada uno es una malla suelta (hueso 0) con su origen donde se agarra o donde toca el suelo. */
  var ACC = {};
  function acc(k, fn) { if (ACC[k] && ACC[k].ver === VER) return ACC[k]; var m = null; try { m = fn(); } catch (e) { warn('acc.' + k, e); } if (m) m.ver = VER; ACC[k] = m; return m; }
  // guitarra: origen en el agarre (el mástil cerca del clavijero), la caja hacia −Z, la tapa mira a +X
  function guitarMesh(wood, dmg) {
    var mb = new MB(), wd = sh(wood, 0.62), hd = [58, 42, 30, 255], tape = [203, 191, 152, 255], hole = [30, 20, 14, 255];
    mb.box(-0.6, -1.1, 0.4, 0.6, 1.1, 3.2, hd, 0);                              // clavijero
    mb.box(-0.3, -1.5, 1.2, 0.3, 1.5, 1.6, [201, 201, 190, 255], 0);            // clavijas
    mb.box(-0.5, -0.7, -9.5, 0.5, 0.7, 0.6, wd, 0);                             // mástil
    mb.ell([0, 0, -11.6], [1.2, 2.6, 2.6], 8, wood, 0);                          // caja: parte de arriba
    mb.ell([0, 0, -15.2], [1.3, 3.4, 3.3], 8, wood, 0);                          // parte de abajo
    mb.box(1.05, -0.9, -13.3, 1.35, 0.9, -11.6, hole, 0);                       // boca
    mb.box(1.1, -1.4, -16.6, 1.45, 1.4, -16.0, wd, 0);                           // puente
    if (dmg >= 1) mb.box(1.2, 1.2, -15.6, 1.5, 2.6, -14.8, tape, 0);             // cinta de la rajadura
    if (dmg >= 2) mb.box(1.2, -2.4, -13.0, 1.5, -1.0, -12.3, tape, 0);
    return mb.done();
  }
  function guitarFor(p) {
    var st = 0; try { st = ACH.armas && ACH.armas.guitarState ? ACH.armas.guitarState() : 0; } catch (e) { st = 0; }
    if (st >= 3) return null;
    var wood = [168, 110, 56, 255];
    try { var I = pixels(spriteOf('alex.nobird.idle.up')); var m = I && modeOf(armRegion(I, 7, 14, 13, 21)); if (m && sat(m) > 0.25) wood = m; } catch (e2) { /* nada */ }
    var h3 = H3();
    return acc('guitar|' + st + '|' + wood.join(',') + (h3 ? '|v6' : ''), function () { return h3 ? h3.guitar(wood, st) : guitarMesh(wood, st); });
  }
  function armRegion(I, x0, x1, y0, y1) { var L = []; for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) L.push(body(I, x, y)); return L; }
  // rueda en el plano XZ (eje y), centro (x, y, z), radio r
  function wheel(mb, x, y, z, r, w, tire, hub, bone, spokes) {
    var n = 12, i;
    for (i = 0; i < n; i++) {
      var a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, am = (a0 + a1) / 2;
      var p0 = [x + Math.cos(a0) * r, z + Math.sin(a0) * r], p1 = [x + Math.cos(a1) * r, z + Math.sin(a1) * r];
      var q0 = [x + Math.cos(a0) * (r - 1), z + Math.sin(a0) * (r - 1)], q1 = [x + Math.cos(a1) * (r - 1), z + Math.sin(a1) * (r - 1)];
      mb.quad([p0[0], y - w / 2, p0[1]], [p1[0], y - w / 2, p1[1]], [p1[0], y + w / 2, p1[1]], [p0[0], y + w / 2, p0[1]], [Math.cos(am), 0, Math.sin(am)], tire, null, bone);
      [-1, 1].forEach(function (sd) {
        var yy = y + sd * w / 2;
        mb.quad([p0[0], yy, p0[1]], [p1[0], yy, p1[1]], [q1[0], yy, q1[1]], [q0[0], yy, q0[1]], [0, sd, 0], tire, null, bone);
      });
    }
    if (spokes) { mb.box(x - r + 1, y - 0.15, z - 0.2, x + r - 1, y + 0.15, z + 0.2, hub, bone); mb.box(x - 0.2, y - 0.15, z - r + 1, x + 0.2, y + 0.15, z + r - 1, hub, bone); }
    else mb.cyl(x, y, z - 0.01, z + 0.01, 0.1, 0.1, 4, hub, bone);
    mb.box(x - 0.8, y - w / 2 - 0.2, z - 0.8, x + 0.8, y + w / 2 + 0.2, z + 0.8, hub, bone);
  }
  // bicicleta de costado (largo en X), origen en el suelo bajo el centro
  function bikeMesh(frame, opt) {
    opt = opt || {};
    var mb = new MB(), tire = [34, 34, 38, 255], hub = [176, 180, 186, 255], r = opt.r || 4.6, L = opt.L || 8.4, seat = [40, 34, 32, 255];
    wheel(mb, -L, 0, r, r, 1.1, tire, hub, 0, true); wheel(mb, L, 0, r, r, 1.1, tire, hub, 0, true);
    var BB = [-1, 0, r - 0.5], ST = [-2.6, 0, r + 5.6], HT = [L - 2.2, 0, r + 6], HB = [L - 1.6, 0, r + 3];
    mb.tube([-L, 0, r], BB, 0.45, 4, frame, 0); mb.tube([-L, 0, r], ST, 0.45, 4, frame, 0);
    mb.tube(BB, ST, 0.55, 4, frame, 0); mb.tube(BB, HB, 0.55, 4, frame, 0); mb.tube(ST, HT, 0.5, 4, frame, 0);
    mb.tube(HB, [L, 0, r], 0.45, 4, frame, 0); mb.tube(HB, HT, 0.5, 4, frame, 0);
    mb.tube(HT, [L - 2.6, 0, r + 7.6], 0.4, 4, hub, 0);
    mb.tube([L - 2.6, -3, r + 7.6], [L - 2.6, 3, r + 7.6], 0.45, 4, tire, 0);          // manubrio
    mb.box(-4.2, -1.1, r + 5.9, -1.2, 1.1, r + 6.7, seat, 0);                         // asiento
    mb.box(-1.6, -2.2, r - 0.8, -0.4, 2.2, r - 0.2, [60, 60, 64, 255], 0);              // pedales
    return mb.done({ seatZ: r + 6.7, barX: L - 2.6, barZ: r + 7.6 });
  }
  function motoMesh(col) {
    var mb = new MB(), tire = [28, 28, 30, 255], dk = [40, 40, 44, 255], chrome = [190, 194, 200, 255], r = 4.6;
    wheel(mb, -9, 0, r, r, 2.2, tire, chrome, 0); wheel(mb, 9, 0, r, r, 2.2, tire, chrome, 0);
    mb.box(-6, -2, r + 1, 5, 2, r + 5, col, 0);                                         // tanque y carenado
    mb.box(-8.5, -2.2, r + 5, -1, 2.2, r + 6.4, dk, 0);                                 // asiento
    mb.box(-3, -2.4, r - 1.5, 3, 2.4, r + 1.5, dk, 0);                                  // motor
    mb.box(-11, -3.5, r + 3, -6, 3.5, r + 7, [200, 40, 40, 255], 0);                    // la caja del delivery
    mb.tube([5, 0, r + 5], [9, 0, r], 0.6, 4, chrome, 0);
    mb.tube([6.5, -3.2, r + 8], [6.5, 3.2, r + 8], 0.5, 4, dk, 0); mb.tube([5, 0, r + 5], [6.5, 0, r + 8], 0.6, 4, chrome, 0);
    mb.box(7, -1, r + 5.5, 8.5, 1, r + 7, [250, 240, 180, 255, 0.8], 0);                // faro
    return mb.done({ seatZ: r + 6.4, barX: 6.5, barZ: r + 8 });
  }
  function skateMesh(col) {
    var mb = new MB(), w = [230, 226, 210, 255], tr = [150, 156, 160, 255];
    mb.box(-8, -2.5, 2, 8, 2.5, 2.9, col, 0); mb.box(-9, -2.2, 2.4, -8, 2.2, 3.3, col, 0); mb.box(8, -2.2, 2.4, 9, 2.2, 3.3, col, 0);
    mb.box(-6, -2, 1.4, -4, 2, 2, tr, 0); mb.box(4, -2, 1.4, 6, 2, 2, tr, 0);
    [-5, 5].forEach(function (x) { [-2.4, 2.4].forEach(function (y) { mb.box(x - 0.9, y - 0.7, 0, x + 0.9, y + 0.7, 1.6, w, 0); }); });
    return mb.done();
  }
  function chairMesh() {   // silla de ruedas: el zombie se sienta en z ≈ 7, mirando a +X
    var mb = new MB(), m = [150, 156, 166, 255], seat = [52, 60, 92, 255], tire = [30, 30, 34, 255];
    wheel(mb, -1.5, 4.5, 5.5, 5.5, 1, tire, m, 0, true); wheel(mb, -1.5, -4.5, 5.5, 5.5, 1, tire, m, 0, true);
    wheel(mb, 5.5, 3.2, 1.4, 1.4, 0.8, tire, m, 0); wheel(mb, 5.5, -3.2, 1.4, 1.4, 0.8, tire, m, 0);
    mb.box(-3.5, -3.6, 6.2, 3.5, 3.6, 7, seat, 0);                                      // asiento
    mb.box(-4.2, -3.6, 7, -3.4, 3.6, 13.5, seat, 0);                                    // respaldo
    [-3.8, 3.8].forEach(function (y) { mb.tube([-4, y, 6.6], [-4, y, 14.5], 0.4, 4, m, 0); mb.tube([-4, y, 6.6], [5.5, y * 0.85, 2], 0.4, 4, m, 0); mb.tube([-4, y, 10], [3, y, 10], 0.35, 4, m, 0); });
    mb.box(4.5, -3, 1.6, 7, 3, 2.1, m, 0);                                              // apoyapiés
    return mb.done();
  }
  function cartMesh(col) {   // carretilla de obra: tolva, una rueda adelante, mangos hacia atrás (los agarra en x = 0)
    var mb = new MB(), dk = sh(col, 0.6), w = [70, 52, 36, 255], tire = [30, 30, 34, 255];
    wheel(mb, 13, 0, 2.6, 2.6, 1.4, tire, [140, 140, 140, 255], 0);
    mb.box(3, -4, 4, 12, 4, 7.5, col, 0); mb.box(4, -3.2, 3, 11, 3.2, 4, dk, 0);
    [-2.6, 2.6].forEach(function (y) { mb.tube([0, y * 1.2, 7.2], [13, y * 0.4, 2.6], 0.4, 4, w, 0); mb.tube([5, y, 3], [5, y, 0], 0.35, 4, w, 0); });
    return mb.done();
  }
  // la frazada de los que duermen de verdad (huella.js): de la clavícula a los pies, con sus franjas; envuelve el cuerpo, así sirve echado de cualquier lado
  var MANTA = [[[138, 47, 60], [216, 166, 58], [47, 106, 112]], [[47, 79, 122], [216, 208, 184], [168, 68, 58]], [[90, 63, 106], [224, 138, 58], [63, 122, 90]]];
  function mantaMesh(c, top, bot) {
    var mb = new MB(), R = 22, N = 14, i, j, P0 = function (i, j) { var z = top + (bot - top) * i / R, a = j / N * 6.28318, f = 1 + 0.07 * Math.sin(i * 1.3 + j * 2.1) + 0.05 * Math.sin(j * 5 + i * 0.4), k = i === 0 ? 0.86 : 1, t = i / R; return [Math.sin(a) * (3.7 - t * 0.7) * f * k, Math.cos(a) * (6.1 - t * 0.9 + (i === R ? 0.5 : 0)) * f * k, z]; }, n = function (j) { var a = j / N * 6.28318; return norm([Math.sin(a) * 1.6, Math.cos(a), 0]); };
    for (i = 0; i < R; i++) { var b = i % 11, col = (b === 2 || b === 8 ? c[1] : b > 3 && b < 7 ? c[2] : c[0]).concat(255); for (j = 0; j < N; j++) { var A = P0(i, j), B = P0(i, j + 1), C = P0(i + 1, j + 1), D = P0(i + 1, j), na = n(j), nb = n(j + 1); mb.v(A, na, null, col, 0); mb.v(B, nb, null, col, 0); mb.v(C, nb, null, col, 0); mb.v(A, na, null, col, 0); mb.v(C, nb, null, col, 0); mb.v(D, na, null, col, 0); mb.v(A, na, null, col, 0); mb.v(C, nb, null, col, 0); mb.v(B, nb, null, col, 0); mb.v(A, na, null, col, 0); mb.v(D, na, null, col, 0); mb.v(C, nb, null, col, 0); } }
    return mb.done();
  }
  function crutchMesh() {   // origen en la axila, cae a −Z
    var mb = new MB(), m = [160, 160, 150, 255], rub = [40, 40, 40, 255];
    mb.box(-1.5, -0.4, -0.2, 1.5, 0.4, 0.4, rub, 0); mb.tube([-1.2, 0, 0], [0, 0, -5], 0.3, 4, m, 0); mb.tube([1.2, 0, 0], [0, 0, -5], 0.3, 4, m, 0);
    mb.tube([0, 0, -5], [0, 0, -15], 0.35, 4, m, 0); mb.box(-0.5, -0.5, -15.6, 0.5, 0.5, -15, rub, 0);
    return mb.done();
  }
  function potMesh(col, bucket) {   // olla / balde, origen en el asa (se lleva con las dos manos)
    var mb = new MB(), dk = sh(col, 0.55);
    if (bucket) { mb.cyl(0, 0, -7, 0, 3.2, 3.2, 10, col, 0, dk, 1.25); mb.tube([0, -4, 0], [0, -4, 2], 0.25, 3, dk, 0); mb.tube([0, 4, 0], [0, 4, 2], 0.25, 3, dk, 0); mb.tube([0, -4, 2], [0, 4, 2], 0.25, 3, dk, 0); }
    else { mb.cyl(0, 0, -5, 0, 4.2, 4.2, 10, col, 0, dk); mb.box(-0.8, -5.6, -1.6, 0.8, 5.6, -0.8, dk, 0); mb.cyl(0, 0, 0, 0.8, 3.6, 3.6, 10, sh(col, 1.15), 0, [230, 220, 200, 255], 0.3); }
    return mb.done();
  }

  /* ======================== ANIMALES ========================
     Perro y gato: cuerpo, cabeza con hocico y orejas, cola y cuatro patas (huesos 0 cuerpo, 1 cabeza, 2 cola, 3–6 patas: DD DI TD TI).
     Colores del sprite (el más común es el pelaje). Aves: cuerpo, cabeza y dos alas (huesos 0, 1 ala derecha, 2 ala izquierda). */
  function quadMesh(fur, dark, opt) {
    var mb = new MB(), L = opt.L, W = opt.W, Hb = opt.Hb, legH = opt.legH, nose = [36, 30, 28, 255], eye = [20, 18, 18, 255];
    mb.box(-L / 2, -W / 2, 0, L / 2, W / 2, Hb, { t: sh(fur, 1.06), b: dark, s: fur, n: fur, e: fur, w: fur }, 0);   // cuerpo (origen = la cadera a media altura)
    if (opt.spots) mb.box(-L / 4, -W / 2 - 0.05, Hb * 0.4, L / 6, W / 2 + 0.05, Hb + 0.05, dark, 0);
    var hW = opt.hW, hH = opt.hH;
    mb.box(0, -hW / 2, 0, opt.hL, hW / 2, hH, fur, 1);                                                // cabeza
    mb.box(opt.hL, -hW * 0.3, 0, opt.hL + opt.snout, hW * 0.3, hH * 0.55, sh(fur, 1.08), 1);           // hocico
    mb.box(opt.hL + opt.snout - 0.6, -0.6, hH * 0.3, opt.hL + opt.snout + 0.1, 0.6, hH * 0.6, nose, 1);
    [-1, 1].forEach(function (s) {
      mb.box(opt.hL - 1.6, s * hW * 0.25 - 0.4, hH * 0.55, opt.hL - 0.6 + 0.05, s * hW * 0.25 + 0.4, hH * 0.8, eye, 1);
      if (opt.cat) mb.tri([0.4, s * hW / 2, hH], [2.2, s * hW / 2, hH], [1.2, s * (hW / 2 - 0.8), hH + 2.2], null, dark, 1);
      else mb.box(0, s * (hW / 2 - 0.1) - 0.6, hH * 0.2, 1.6, s * (hW / 2 - 0.1) + 0.6, hH + 0.6, dark, 1);
    });
    mb.tube([0, 0, 0], [-opt.tail, 0, opt.tail * (opt.cat ? 0.9 : 0.5)], opt.cat ? 0.5 : 0.7, 4, opt.cat ? fur : dark, 2);
    for (var b = 3; b <= 6; b++) mb.box(-0.75, -0.75, -legH, 0.75, 0.75, 0, b === 3 || b === 4 ? fur : sh(fur, 0.9), b);
    return mb.done();
  }
  function birdMesh(bodyC, headC, wingC, beak, eye, opt) {
    opt = opt || {};
    var mb = new MB(), k = opt.k || 1;
    mb.ell([0, 0, 3.2 * k], [3.4 * k, 2 * k, 2.2 * k], 8, bodyC, 0);
    mb.ell([2.8 * k, 0, 5.6 * k], [1.5 * k, 1.3 * k, 1.4 * k], 6, headC, 0);
    mb.box(4.1 * k, -0.4 * k, 5.1 * k, 5.3 * k, 0.4 * k, 5.7 * k, beak, 0);
    mb.box(3.5 * k, -1.25 * k, 5.8 * k, 3.9 * k, 1.25 * k, 6.2 * k, eye, 0);
    mb.quad([-2.6 * k, -1 * k, 3.6 * k], [-2.6 * k, 1 * k, 3.6 * k], [-5.6 * k, 1.6 * k, 3.2 * k], [-5.6 * k, -1.6 * k, 3.2 * k], [0, 0, 1], wingC, null, 0);   // cola
    mb.tube([0.4 * k, 0.8 * k, 1.2 * k], [0.6 * k, 0.8 * k, 0], 0.25 * k, 3, beak, 0); mb.tube([0.4 * k, -0.8 * k, 1.2 * k], [0.6 * k, -0.8 * k, 0], 0.25 * k, 3, beak, 0);
    [[1, 1], [2, -1]].forEach(function (q) {   // alas: pivote en el hombro (0, ±1.6, 4), se extienden a lo ancho
      var s = q[1], b = q[0], span = (opt.span || 6) * k;
      mb.box(-2.4 * k, 0, -0.3 * k, 1.6 * k, s * span, 0.3 * k, wingC, b);
      mb.box(-3.2 * k, s * span * 0.45, -0.25 * k, -1.2 * k, s * span * 1.05, 0.25 * k, sh(wingC, 0.75), b);
    });
    return mb.done();
  }

  /* ======================== de qué sprite sale cada uno ======================== */
  var warned = {};
  function warn(k, e) { if (!warned[k]) { warned[k] = 1; console.warn('[ACHORADO] modelos3d.' + k, e); } STATS.fails++; }
  function dig(path) { var o = ACH.sprites, ps = path.split('.'); for (var i = 0; i < ps.length && o != null; i++) o = o[ps[i]]; return o; }
  function first(o) { if (Array.isArray(o)) o = o[0]; return o && o.width ? o : null; }
  function spriteOf(path) { return first(dig(path)); }
  var CH = {};   // caché de muñecos por clave
  function cacheBy(key, fn) {
    var e = CH[key];
    if (e && e.ver === VER) return e.m;
    var m = null; try { m = fn(); } catch (err) { warn('build', err); m = null; }
    CH[key] = { m: m, ver: VER }; if (m) STATS.chars++;
    return m;
  }
  function spriteH(I) { if (!I) return 28; for (var r = 0; r <= I.ay; r++) for (var x = 0; x < I.w; x++) if (body(I, x, r)) return I.ay - r + 1; return 28; }
  function H3() { var h = ACH.humanos3d; return h && h.P.on && ACH.iso3d && ACH.iso3d.P && ACH.iso3d.P.real ? h : null; }
  function alexModel(p) {
    var h3 = H3();
    if (h3) {   // v6: Alexander de verdad (humanos3d.js), con los colores del aspecto
      var hH = CH.alexH || (CH.alexH = spriteH(pixels(spriteOf('alex.nobird.idle.down'))));
      var L = h3.alexLook(hH), r = h3.build(L, L.key);
      if (r) { if (!r.counted) { r.counted = 1; STATS.chars++; } return r; }
    }
    return cacheBy('alex', function () {
      var F = pixels(spriteOf('alex.nobird.idle.down')), B = pixels(spriteOf('alex.nobird.idle.up')), S = pixels(spriteOf('alex.nobird.idle.right'));
      if (!F || !frontOk(F)) return null;
      return buildFront(F, B, S);
    });
  }
  var HUMAN_SKIN = /^(gb_|trabajador|vendedor|senor|vecin)/;
  function zombieModel(z) {
    var h3 = H3(), C3 = ACH.cuerpos3d;
    if (h3 && C3 && C3.zombieLook) {   // v6: el look de cuerpos3d.js (tablas de zombies.js o lo medido del sprite) → persona lisa
      var Lz = null; try { Lz = C3.zombieLook(z, spriteOf('zombie.' + z.type + '.walk')); } catch (e) { Lz = null; }
      if (Lz) { var hz = h3.build(h3.fromC3(Lz, Lz.key), 'z|' + Lz.key); if (hz) { if (!hz.counted) { hz.counted = 1; STATS.chars++; } return hz; } }
    }
    var skin = z.skin, set = skin && ACH.sprites && ACH.sprites.zvar && ACH.sprites.zvar[skin];
    if (set) {
      var base = skin;
      // sobre ruedas o arrastrándose el cuadro trae el vehículo o el cuerpo echado: el cuerpo sale del mismo atuendo caminando
      var m = /^(cojo|muletas|silla|gusano|cuatro|skate|bici|carretilla|cantor|moto)_(.*)$/.exec(skin);
      if (m && ACH.sprites.zvar['camina_' + m[2]]) base = 'camina_' + m[2];
      return cacheBy('zv|' + base, function () {
        var c = first(ACH.sprites.zvar[base].move) || first(set.move); var I = pixels(c); if (!I) return null;
        if (frontOk(I)) return buildFront(I, null, null);
        var sen = /^senora|^presidenta/.test(base);
        return buildProfile(I, { skirt: sen, headK: sen ? 0.32 : 0.34, hipK: sen ? 0.34 : 0.4, torsoW: sen ? 9 : 8, human: HUMAN_SKIN.test(base) });
      });
    }
    var t = z.sling && dig('zombie.escolarSling.walk') ? 'escolarSling' : z.type;
    return cacheBy('z|' + t, function () {
      var I = pixels(spriteOf('zombie.' + t + '.walk')); if (!I) return null;
      return frontOk(I) ? buildFront(I, null, null) : buildProfile(I, {});
    });
  }
  function qMesh(fur, dark, o) { var h = H3(); return h ? h.quad(fur, dark, o) : quadMesh(fur, dark, o); }   // v6: animales lisos
  function bMesh(a, b, c, d, e, o) { var h = H3(); return h ? h.bird(a, b, c, d, e, o) : birdMesh(a, b, c, d, e, o); }
  function dogModel(d) {
    return cacheBy('dog', function () {
      var I = pixels(first(dig('npc.perro.idle')) || first(dig('npc.perro.walk.right')));
      var fur = (I && modeOf(armRegion(I, 0, I.w - 1, 0, I.h - 1))) || [201, 167, 122, 255];
      return { mesh: qMesh(fur, sh(fur, 0.62), { L: 11, W: 5, Hb: 5, legH: 5, hW: 4.4, hH: 4.4, hL: 3.4, snout: 2.4, tail: 4 }), quad: { hipZ: 5.5, L: 11, W: 5, Hb: 5 } };
    });
  }
  function catModel(c) {
    var key = 'cat|' + (c.coat || c.fur || c.col || c.v || 0);
    return cacheBy(key, function () {
      var fur = [120, 110, 100, 255];
      try {
        var cv = document.createElement('canvas'); cv.width = 48; cv.height = 40; var g = cv.getContext('2d');
        var st = c.state; c.state = 'sit'; ACH.inter.drawCat(g, c, Math.round(c.x) - 24, Math.round(c.y - (c.z || 0)) - 30); c.state = st;
        var I = pixels(cv); delete cv.__m3px; var m = I && modeOf(armRegion(I, 0, 47, 0, 39)); if (m) fur = m;
      } catch (e) { /* nada */ }
      return { fur: fur, mesh: qMesh(fur, sh(fur, 0.6), { L: 7.5, W: 3.4, Hb: 3.4, legH: 3.4, hW: 3.6, hH: 3.2, hL: 2.8, snout: 0.8, tail: 4.5, cat: true }), quad: { hipZ: 3.7, L: 7.5, W: 3.4, Hb: 3.4 } };
    });
  }
  function birdModel(kind) {
    return cacheBy('bird|' + kind, function () {
      if (kind === 'titina') {
        var I = pixels(first(dig('titina.fly'))), grey = (I && modeOf(armRegion(I, 0, I.w - 1, 0, I.h - 1))) || [142, 147, 155, 255];
        return { mesh: bMesh(grey, sh(grey, 0.92), sh(grey, 0.72), [59, 52, 54, 255], [224, 122, 42, 255], { k: H3() ? 0.62 : 0.75, span: 5.5, irid: true, pale: 0.1 }) };
      }
      return { mesh: bMesh([34, 32, 36, 255], [120, 100, 98, 255], [28, 26, 30, 255], [200, 190, 170, 255], [200, 60, 40, 255], { k: 1.05, span: 8 }) };
    });
  }

  /* ======================== POSES ======================== */
  var ST = typeof WeakMap === 'function' ? new WeakMap() : null;
  function stOf(e) { var s = ST ? ST.get(e) : e.__m3st; if (!s) { s = { ang: null, lx: e.x, ly: e.y, spd: 0, ph: 0, t: 0 }; if (ST) ST.set(e, s); else e.__m3st = s; } return s; }
  function angLerp(a, b, k) { var d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + d * k; }
  function track(e, s, dt, want) {
    var dx = e.x - s.lx, dy = e.y - s.ly, d = Math.hypot(dx, dy);
    if (dt > 0) { var v = d / dt; if (d > 40) v = 0; s.spd += (v - s.spd) * Math.min(1, dt * 10); }
    s.mx = d < 40 ? dx : 0; s.my = d < 40 ? dy : 0; s.md = d < 40 ? d : 0;   // lo que avanzó en este cuadro (marcha: andar3d.js)
    s.lx = e.x; s.ly = e.y; s.t += dt; var a0 = s.ang;
    if (want === null || want === undefined) want = d > 0.05 && d < 40 ? Math.atan2(dy, dx) : s.ang;
    if (s.ang === null) s.ang = want || 0;
    else if (want !== null && want !== undefined) s.ang = angLerp(s.ang, want, Math.min(1, dt * (s.gk || 12) + (dt <= 0 ? 1 : 0)));
    if (dt > 0) {
      var k = Math.min(1, dt * 9), da = a0 === null ? 0 : wrapA(s.ang - a0), ac = (s.spd - (s.sp0 || 0)) / dt; s.sp0 = s.spd;
      s.tr = (s.tr || 0) + (clamp(da / dt, -9, 9) - (s.tr || 0)) * k; s.ac = (s.ac || 0) + (clamp(ac, -500, 500) - (s.ac || 0)) * k;
    }
  }
  /* la fase de la marcha sale de lo que de verdad avanzó: el pie apoyado no patina. Si va de costado o para atrás respecto de adonde mira,
     la cadera gira hacia el camino y las piernas andan al revés. Devuelve { u, v, rel } */
  var GA = { u: 0, v: 0, rel: 0 };
  function paso(s, cad) {
    var A = ACH.andar, v = s.spd, rel = 0, back = false; if (s.u === undefined) s.u = Math.random();
    if (s.md > 0.01) { s.rel = angLerp(s.rel || 0, wrapA(Math.atan2(s.my, s.mx) - s.ang), 0.25); } rel = s.rel || 0; if (Math.abs(rel) > 1.75) { back = true; rel = wrapA(rel + Math.PI); }
    s.u += (back ? -1 : 1) * s.md / A.stride(Math.max(v, 6)) * (cad || 1); GA.u = s.u; GA.v = v; GA.rel = clamp(rel, -1.0, 1.0); return GA;
  }
  function peso(q, s, k) {   // el cuerpo se echa al arrancar, se sienta al frenar y se inclina en la curva
    q.lean += clamp((s.ac || 0) * 0.00045, -0.16, 0.20) * k; q.roll += clamp((s.tr || 0) * s.spd * 0.00032, -0.16, 0.16) * k;
  }
  function Q() { return { bob: 0, lean: 0, twist: 0, roll: 0, hp: 0, hy: 0, hr: 0, aR: [0, 0.06], aL: [0, 0.06], lR: 0, lL: 0, root: null, hip: null, eR: null, eL: null, kR: null, kL: null, pv: 0, sw: 0, pr: 0, far: false }; }
  function codos(q) { if (q.eR === null) q.eR = elbowOf(q, q.aR); if (q.eL === null) q.eL = elbowOf(q, q.aL); if (q.kR === null) q.kR = kneeOf(q.lR); if (q.kL === null) q.kL = kneeOf(q.lL); return q; }
  // v6 (humanos3d.js): codos y rodillas. Si la pose no los dio: el codo se dobla un poco (más con el brazo adelante); la rodilla,
  // con el muslo levantado (sentado, saltando: la canilla queda vertical) o un poco con la pierna atrás
  function elbowOf(q, a) { return 0.14 + Math.max(0, Math.min(2.4, a[0])) * 0.22; }
  function kneeOf(l) { return l > 0.4 ? Math.min(2.2, l * 0.98) : Math.max(0.04, -l * 0.45); }
  // matrices de los 7 huesos de un muñeco (E = la entidad en el mundo)
  function humanMats(rig, E, q, out) {
    if (rig.v2) return humanMats2(rig, E, q, out);
    var hz = (q.hip === null || q.hip === undefined ? rig.hipZ : q.hip) + q.bob;
    var M0 = q.root ? mMul(E, q.root) : E;
    var Mp = mMul(M0, mT(0, 0, hz));
    var Mt = chain(Mp, mRz(q.twist), mRy(q.lean), mRx(q.roll));
    var Mh = chain(Mt, mT(0, 0, rig.torsoH), mRy(q.hp), mRz(q.hy), mRx(q.hr));
    var Ma = chain(Mt, mT(0, rig.shY, rig.torsoH - 0.2), mRy(-q.aR[0]), mRx(q.aR[1]));
    var Mb = chain(Mt, mT(0, -rig.shY, rig.torsoH - 0.2), mRy(-q.aL[0]), mRx(-q.aL[1]));
    var Ml = chain(Mp, mT(0, rig.legY, 0), mRy(-q.lR));
    var Mm = chain(Mp, mT(0, -rig.legY, 0), mRy(-q.lL));
    [Mp, Mt, Mh, Ma, Mb, Ml, Mm].forEach(function (m, i) { out.set(m, i * 16); });
    return { Mp: Mp, Mt: Mt, Mh: Mh, Ma: Ma, Mb: Mb, hand: function (side) { return mMul(side < 0 ? Mb : Ma, mT(0, 0, -rig.armL + 0.6)); } };
  }
  // v6: esqueleto de 11 huesos (humanos3d.js). La malla está en el espacio del modelo de pie: cada matriz es la del hueso por la inversa
  // de su pivote de descanso (skinning lineal: la piel cerca de una articulación mezcla dos huesos).
  // sin crear nada por cuadro: cada giro multiplica en su sitio (eran unas 50 matrices nuevas por persona y por cuadro)
  function gT(m, x, y, z) { m[12] += m[0] * x + m[4] * y + m[8] * z; m[13] += m[1] * x + m[5] * y + m[9] * z; m[14] += m[2] * x + m[6] * y + m[10] * z; return m; }
  function gX(m, a) { var c = Math.cos(a), s = Math.sin(a), i, u, v; for (i = 0; i < 3; i++) { u = m[4 + i]; v = m[8 + i]; m[4 + i] = c * u + s * v; m[8 + i] = c * v - s * u; } return m; }
  function gY(m, a) { var c = Math.cos(a), s = Math.sin(a), i, u, v; for (i = 0; i < 3; i++) { u = m[i]; v = m[8 + i]; m[i] = c * u - s * v; m[8 + i] = s * u + c * v; } return m; }
  function gZ(m, a) { var c = Math.cos(a), s = Math.sin(a), i, u, v; for (i = 0; i < 3; i++) { u = m[i]; v = m[4 + i]; m[i] = c * u + s * v; m[4 + i] = c * v - s * u; } return m; }
  function sk(out, i, m, x, y, z) {   // hueso i: su matriz por la inversa de su pivote de descanso
    var o = i * 16, k; for (k = 0; k < 12; k++) out[o + k] = m[k]; out[o + 12] = m[12] - m[0] * x - m[4] * y - m[8] * z; out[o + 13] = m[13] - m[1] * x - m[5] * y - m[9] * z; out[o + 14] = m[14] - m[2] * x - m[6] * y - m[10] * z; out[o + 15] = 1;
  }
  var HB = []; (function () { for (var i = 0; i < 14; i++) HB.push(mI()); })();
  // lo que devuelve vale hasta la siguiente persona: quien guarde una matriz, la copia
  var HR = { Mp: HB[0], Mt: HB[1], Mh: HB[2], Ma: HB[3], Mb: HB[4], v2: true, rig: null, hand: function (side) { return gT(new Float32Array(side < 0 ? HB[12] : HB[11]), 0, 0, -HR.rig.fa - HR.rig.hand * 0.45); } };
  function humanMats2(rig, E, q, out) {
    var hz = (q.hip === null || q.hip === undefined ? rig.hipZ : q.hip) + q.bob, H0 = rig.hipZ, ab = rig.abd || 0;
    var Mp = HB[0], Mt = HB[1], Mh = HB[2], Ma = HB[3], Mb = HB[4], Ml = HB[5], Mm = HB[6], Mfa = HB[7], Mfb = HB[8], Msl = HB[9], Msm = HB[10];
    Mp.set(E); if (q.root) Mp.set(mMul(E, q.root)); gT(Mp, 0, q.sw || 0, hz);
    Mt.set(Mp); gZ(Mt, q.twist); gY(Mt, q.lean); gX(Mt, q.roll); if (q.pv) gZ(Mp, q.pv); if (q.pr) gX(Mp, q.pr);   // la cadera gira aparte de los hombros (andar3d.js)
    Mh.set(Mt); gT(Mh, 0, 0, rig.torsoH); gY(Mh, q.hp); gZ(Mh, q.hy); gX(Mh, q.hr);
    Ma.set(Mt); gT(Ma, 0, rig.shY, rig.shZ); gY(Ma, -q.aR[0]); gX(Ma, q.aR[1]); Mb.set(Mt); gT(Mb, 0, -rig.shY, rig.shZ); gY(Mb, -q.aL[0]); gX(Mb, -q.aL[1]);
    codos(q); Mfa.set(Ma); gT(Mfa, 0, 0, -rig.ua); gY(Mfa, -q.eR); Mfb.set(Mb); gT(Mfb, 0, 0, -rig.ua); gY(Mfb, -q.eL); HB[11].set(Mfa); HB[12].set(Mfb); HR.rig = rig;
    Ml.set(Mp); gT(Ml, 0, rig.legY, 0); gY(Ml, -q.lR); Mm.set(Mp); gT(Mm, 0, -rig.legY, 0); gY(Mm, -q.lL);
    Msl.set(Ml); gT(Msl, 0, 0, -rig.thigh); gY(Msl, q.kR); Msm.set(Mm); gT(Msm, 0, 0, -rig.thigh); gY(Msm, q.kL);
    var ey = rig.shY, eh = H0 + rig.shZ - rig.ua, sz = H0 + rig.shZ;
    if (ab) { ey = rig.shY + rig.ua * Math.sin(ab); eh = sz - rig.ua * Math.cos(ab); gX(Mfa, -ab); gX(Mfb, ab); gX(Ma, -ab); gX(Mb, ab); }   // gente3d.js: la malla se esculpe con los brazos abiertos; aquí se cierran
    sk(out, 0, Mp, 0, 0, H0); sk(out, 1, Mt, 0, 0, H0); sk(out, 2, Mh, 0, 0, H0 + rig.torsoH); sk(out, 3, Ma, 0, rig.shY, sz); sk(out, 4, Mb, 0, -rig.shY, sz); sk(out, 5, Ml, 0, rig.legY, H0); sk(out, 6, Mm, 0, -rig.legY, H0);
    sk(out, 7, Mfa, 0, ey, eh); sk(out, 8, Mfb, 0, -ey, eh); sk(out, 9, Msl, 0, rig.legY, H0 - rig.thigh); sk(out, 10, Msm, 0, -rig.legY, H0 - rig.thigh);
    jawMat(rig, out, q.jaw, q.lid, q.far ? null : q.mira, q.ceja, q.far); return HR;
  }
  // las mismas matrices desde los 11 huesos ya puestos en el mundo (jefes3d.js copia la animación de cuerpos3d.js)
  function skinOut(rig, B, out) {
    var H0 = rig.hipZ, piv = [[0, 0, H0], [0, 0, H0], [0, 0, H0 + rig.torsoH], [0, rig.shY, H0 + rig.shZ], [0, -rig.shY, H0 + rig.shZ], [0, rig.legY, H0], [0, -rig.legY, H0],
      [0, rig.shY, H0 + rig.shZ - rig.ua], [0, -rig.shY, H0 + rig.shZ - rig.ua], [0, rig.legY, H0 - rig.thigh], [0, -rig.legY, H0 - rig.thigh]], ab = rig.abd || 0;
    if (ab) { var ey = rig.shY + rig.ua * Math.sin(ab), eh = H0 + rig.shZ - rig.ua * Math.cos(ab); piv[7] = [0, ey, eh]; piv[8] = [0, -ey, eh]; }
    B.forEach(function (m, i) { if (ab && (i === 3 || i === 7)) m = mMul(m, mRx(-ab)); else if (ab && (i === 4 || i === 8)) m = mMul(m, mRx(ab)); out.set(mMul(m, mT(-piv[i][0], -piv[i][1], -piv[i][2])), i * 16); }); jawMat(rig, out, rig.boca, rig.ojo, rig.mira, rig.ceja);
  }
  // la quijada (gente3d.js, hueso 11): gira en la bisagra, delante de la oreja. a = cuánto se abre (rad); los vivos se esculpen con los labios apartados y en reposo la cierran (jaw[3])
  function jawMat(rig, out, a, lid, mira, ceja, far) {   // far: de lejos los ojos y las cejas van con la cabeza (no se distinguen)
    if (!rig.jaw || out.length < 192) return; var H = HB[13], h = rig.jaw, J = JM, i; for (i = 0; i < 16; i++) H[i] = out[32 + i];
    J.set(H); gT(J, h[0], 0, h[2]); gY(J, (a || 0) + h[3]); gT(J, -h[0], 0, -h[2]); out.set(J, 176);
    if (out.length < 256) return; if (far) { out.set(H, 208); out.set(H, 224); out.set(H, 240); } else ojosMat(rig, out, H, mira, ceja); var l = rig.lid, c = clamp(lid || 0, 0, 1); if (!l) { out.set(H, 192); return; }   // los párpados (hueso 12): 0 abiertos, 1 cerrados
    J.set(H); gT(J, l[0], 0, l[2]); gY(J, -0.98 * (1 - c)); gT(J, -l[0], 0, -l[2]); out.set(J, 192);
  }
  var JM = mI();
  // los ojos (huesos 13 y 14) giran cada uno en su centro; las cejas (15) suben (+) o bajan (−). mira = {x, y, z} un punto del mundo, {a, b} ángulos (lado, arriba) o nada (de frente)
  function ojosMat(rig, out, H, mira, ceja) {
    var e = rig.eye, i; out.set(ceja ? mMul(H, mT(0.0006 * rig.H * Math.max(0, ceja), 0, 0.0030 * rig.H * ceja)) : H, 240); if (!e || !mira) { out.set(H, 208); out.set(H, 224); return; }
    for (i = 0; i < 2; i++) {
      var s = i ? -1 : 1, cx = e[0], cy = e[1] * s, cz = e[2] + (i ? 0 : e[3]), a = mira.a || 0, b = mira.b || 0;
      if (mira.x !== undefined) {
        var wx = mira.x - (H[0] * cx + H[4] * cy + H[8] * cz + H[12]), wy = mira.y - (H[1] * cx + H[5] * cy + H[9] * cz + H[13]), wz = mira.z - (H[2] * cx + H[6] * cy + H[10] * cz + H[14]), lx = H[0] * wx + H[1] * wy + H[2] * wz, ly = H[4] * wx + H[5] * wy + H[6] * wz, lz = H[8] * wx + H[9] * wy + H[10] * wz;
        a += lx > 0 ? Math.atan2(ly, lx) : ly > 0 ? 1 : -1; b += Math.atan2(lz, Math.max(1e-3, Math.hypot(lx, ly)));
      }
      JM.set(H); gT(JM, cx, cy, cz); gZ(JM, clamp(a, -0.50, 0.50)); gY(JM, -clamp(b, -0.34, 0.34)); gT(JM, -cx, -cy, -cz); out.set(JM, 208 + i * 16);
    }
  }
  // adónde mira alguien tranquilo: salta de un punto a otro, no se desliza; con alguien delante, lo mira y de rato en rato aparta la vista
  function vista(now, seed, p, alto) {
    var u = now / 1.35 + seed * 1.7, n = Math.floor(u), r = function (k) { return Math.abs(Math.sin(n * 7.13 + seed * 31.7 + k) * 9631.77) % 1; }; if (p && r(1) < 0.80) return { x: p.x, y: p.y, z: alto + (p.z || 0), a: (r(2) - 0.5) * 0.05, b: (r(3) - 0.5) * 0.05 };
    return { a: (r(4) - 0.5) * 0.75, b: (r(5) - 0.6) * 0.30 };
  }
  // pestañear: cada 2–6 s, cada quien a su tiempo, a veces dos seguidas; cerrar es más rápido que abrir
  function blink(now, seed) { if (P.pest !== undefined) return P.pest;   // P.pest: fijo, para las fotos de prueba
    var P0 = 3.9, u = now / P0 + seed * 0.37, n = Math.floor(u), h = Math.abs(Math.sin(n * 12.9898 + seed * 78.233) * 43758.5453) % 1, t = (u - n) * P0 - 0.2 - h * 2.9, d = h > 0.72 ? 0.30 : 9;
    var w = function (x) { return x < 0 || x > 0.20 ? 0 : x < 0.06 ? x / 0.06 : 1 - (x - 0.06) / 0.14; }; return Math.max(w(t), w(t - d));
  }
  // abrir la boca: gruñidos lentos, desiguales, cada uno a su tiempo
  function groanJaw(now, seed) { var s = Math.sin(now * 0.9 + seed * 3.7) + Math.sin(now * 1.57 + seed * 1.9); return 0.05 + 0.16 * clamp(s - 0.5, 0, 1) + 0.015 * Math.sin(now * 9 + seed) * clamp(s, 0, 1); }
  function talkJaw(t) { var v = Math.sin(t * 13.1) * 0.5 + Math.sin(t * 8.3 + 1) * 0.5, p = Math.sin(t * 1.9) > -0.55 ? 1 : 0.1; return Math.max(0, 0.06 + 0.11 * v) * p; }
  var KJ = { mul: mMul, chain: chain, T: mT, S: mS, ent: function (x, y, z, a, s) { return ent(x, y, z, a, s); }, skin: skinOut, blink: blink, vista: vista };
  function faceAt(rig, m) { var h = (rig.H - rig.hipZ - rig.torsoH) * 0.52, f = rig.H * 0.05; return [m[0] * f + m[8] * h + m[12], m[1] * f + m[9] * h + m[13], m[2] * f + m[10] * h + m[14]]; }
  function matsOf(rig, s) { var n = 16 * (rig.v2 ? 16 : 7); if (!s) return new Float32Array(n); if (!s.out || s.out.length !== n) s.out = new Float32Array(n); return s.out; }   // cada quien reusa las suyas
  function ent(x, y, z, ang, s) { var E = mMul(mT(x, y, z), mRz(ang)); return s && s !== 1 ? mMul(E, mS(s, s, s)) : E; }
  function walkQ(q, ph, A, run) {
    var s = Math.sin(ph);
    q.lR = s * A[0]; q.lL = -s * A[0]; q.aR[0] = -s * A[1]; q.aL[0] = s * A[1];
    q.bob = (1 - Math.cos(ph * 2)) * 0.5 * (run ? P.bob * 1.5 : P.bob);
    q.twist = s * (run ? 0.12 : 0.06); q.lean = run ? P.runLean : 0.03;
    q.hy = -q.twist * 0.6;
    var c = Math.cos(ph), kk = run ? 1.25 : 0.62;   // la rodilla se dobla al pasar la pierna adelante (y un poco al empujar)
    q.kR = 0.1 + kk * Math.max(0, c) + 0.12 * Math.max(0, -s); q.kL = 0.1 + kk * Math.max(0, -c) + 0.12 * Math.max(0, s);
    q.eR = (run ? 1.2 : 0.3) + Math.max(0, q.aR[0]) * 0.35; q.eL = (run ? 1.2 : 0.3) + Math.max(0, q.aL[0]) * 0.35;
  }

  /* brazo de dos huesos: t = la mano respecto del hombro [adelante, derecha, arriba]. Devuelve [adelante/atrás, hacia afuera, codo] para humanMats2 */
  function armIK(rig, t, side) {
    var ua = rig.ua, fb = rig.fa + rig.hand * 0.45, d = clamp(Math.hypot(t[0], t[1], t[2]), Math.abs(ua - fb) + 0.3, (ua + fb) * 0.995);
    var e = Math.acos(clamp((d * d - ua * ua - fb * fb) / (2 * ua * fb), -1, 1)), L = ua + fb * Math.cos(e), th = Math.asin(clamp(t[1] / Math.max(0.5, L), -0.97, 0.97));
    var a0 = Math.atan2(t[0], -t[2]) - Math.atan2(fb * Math.sin(e), L * Math.cos(th)); if (a0 < -2.2) a0 += Math.PI * 2;
    return [a0, side * th, e];
  }
  if (ACH.andar) ACH.andar.IK = armIK;
  // la guitarra en las manos: la caja va hacia −Z en su malla y la tapa mira a +X
  function gripBasis(P, D, N) {
    var l = Math.hypot(D[0], D[1], D[2]) || 1, z = [-D[0] / l, -D[1] / l, -D[2] / l], k = N[0] * z[0] + N[1] * z[1] + N[2] * z[2], x = [N[0] - z[0] * k, N[1] - z[1] * k, N[2] - z[2] * k]; l = Math.hypot(x[0], x[1], x[2]) || 1; x = [x[0] / l, x[1] / l, x[2] / l];
    var m = mI(); m[0] = x[0]; m[1] = x[1]; m[2] = x[2]; m[4] = z[1] * x[2] - z[2] * x[1]; m[5] = z[2] * x[0] - z[0] * x[2]; m[6] = z[0] * x[1] - z[1] * x[0]; m[8] = z[0]; m[9] = z[1]; m[10] = z[2]; m[12] = P[0]; m[13] = P[1]; m[14] = P[2]; return m;
  }
  // un arma de la mano (sprite inflado: casi todas en diagonal, el mango abajo a la izquierda) puesta a lo largo de +Z, con el mango en el origen
  function heldGrip(m, len) {
    if (m.arma) return mS(0.85, 0.85, 0.85);
    var a = m.min, b = m.max, w = b[0] - a[0], h = b[2] - a[2], diag = h > w * 0.7, L = diag ? Math.hypot(w, h) : w, k = Math.min(0.85, (len || 15) / L);
    return chain(mS(k, k, k), mRy(diag ? -Math.atan2(w, h) : -Math.PI / 2), mT(-a[0] - w * (diag ? 0.16 : 0.12), 0, -a[2] - (diag ? h * 0.16 : h / 2)));
  }
  function heldBasis(P, D, N) { var g = gripBasis(P, D, N), c = mI(); c[0] = 0; c[1] = -1; c[4] = -1; c[5] = 0; c[10] = -1; return mMul(g, c); }   // de la base de la guitarra a la de las armas (+Z = la punta, −Y = la cara)
  // ---- Alexander ----
  // ¿lo persiguen? 0..1, mirado cuatro veces por segundo
  function alerta(G, p, s, now) {
    if (!(now - s.alT < 0.25) || now < s.alT) { s.alT = now; var Z = G && G.zombies || [], n = 1e9, i, z, d; for (i = 0; i < Z.length; i++) { z = Z[i]; if (z.soc || !(z.state === 'perseguir' || z.state === 'atacar')) continue; d = (z.x - p.x) * (z.x - p.x) + (z.y - p.y) * (z.y - p.y); if (d < n) n = d; } s.alW = clamp(1.5 - Math.sqrt(n) / 130, 0, 1); }
    s.al = (s.al || 0) + ((s.alW || 0) - (s.al || 0)) * 0.08; return s.al < 0.02 ? 0 : s.al;
  }
  function alexPose(p, G, dt, zg, faceAng) {
    var mdl = alexModel(p); if (!mdl) return null;
    var s = stOf(p), rig = mdl.rig, q = Q(), now = (G && G.clock) || 0, CFG = ACH.ent && ACH.ent.CFG || {};
    track(p, s, dt, faceAng);
    var ps = null; try { ps = ACH.armas && ACH.armas.pose ? ACH.armas.pose(p) : null; } catch (e) { ps = null; }
    var w = p.atkW || {}, dur = w.dur || CFG.atkDur || 0.27, t = p.atkT >= 0 ? clamp(p.atkT / dur, 0, 1) : -1;
    var held = null, guitar = 'back', run = p.moving && p.running, ES = ACH.esgrima, EB = null, gripM = null;
    if (ES && !(ACH.agreste && ACH.agreste.on && ACH.agreste.on())) ES.frame(G, dt);   // en primera persona el reloj de la pose lo lleva agreste.js
    var AN = rig.v2 ? ACH.andar : null, lib = p.atkT < 0 && !p.held && !(p.dashT > 0) && !(p.hurtT > 0), gst = null, mal = clamp((38 - p.hp) / 30, 0, 1), al = AN ? alerta(G, p, s, now) : 0;
    if (AN && p.moving) {   // la marcha sale de lo que avanzó (andar3d.js); el ruido de la pisada (p.animT) y el talón van juntos
      var ga = paso(s, 1), df = p.animT / 4 + 0.75 - ga.u; df -= Math.round(df * 2) / 2; s.u += df * Math.min(1, dt * 3);
      AN.gait(q, ga.u, ga.v, rig, { amp: p.agacha ? 0.72 : 1, drag: mal > 0.2 ? 1 : 0, dragK: mal * 0.55, sway: 1 + mal }); q.pv += ga.rel * 0.85; q.twist += ga.rel * 0.25; q.hy -= ga.rel * 0.25; peso(q, s, 1); s.idle = 0;
    } else if (AN) {
      s.idle = (s.idle || 0) + dt; gst = AN.gesture(q, rig, now, 3.3, { hands: lib && s.idle > 2.5 && !p.agacha && al < 0.2 && p.hp > 30 });
      var tu = Math.min(1, Math.abs(s.tr || 0) / 3.5); if (tu > 0.08) { s.u = (s.u || 0) + Math.abs(s.tr) * dt * 0.28; var uu = Math.sin(s.u * 6.283); q.lR += 0.35 * tu * Math.max(0, uu); q.kR += 0.75 * tu * Math.max(0, uu); q.lL += 0.35 * tu * Math.max(0, -uu); q.kL += 0.75 * tu * Math.max(0, -uu); }   // gira sobre el sitio con pasitos
      if (al > 0) { q.lR += 0.30 * al; q.kR += 0.38 * al; q.lL -= 0.18 * al; q.kL += 0.34 * al; q.bob -= 1.0 * al; q.lean += 0.13 * al; q.hp -= 0.09 * al; q.aR[0] += 0.42 * al; q.aL[0] += 0.55 * al; q.eR += 0.85 * al; q.eL += 0.95 * al; q.hy *= 1 - 0.7 * al; }   // alguien lo persigue: rodillas sueltas, manos listas
      if (mal > 0) { q.lean += (0.20 + 0.03 * Math.sin(now * 4.4)) * mal; AN.hand(q, rig, -1, 0.12, 0.10, -0.30, mal * (lib ? 0.9 : 0)); }   // malherido: se agarra el costado y respira hondo
    } else if (p.moving) walkQ(q, p.animT / 4 * Math.PI * 2, run ? [P.runLeg, P.runArm] : [P.walkLeg, P.walkArm], run);
    else { q.bob = Math.sin(now * 2.2) * 0.18; q.aR[0] = Math.sin(now * 1.3) * 0.04; q.aL[0] = -q.aR[0]; }
    var hd = p.held && ACH.armas && ACH.armas.defs ? ACH.armas.defs[p.held.id] : null;
    if (hd) held = { spr: hd.spr || p.held.id, carry: hd.mode === 'carry', push: hd.mode === 'push' };
    if (ps === 'kick') { var kt = clamp(1 - (p.kickT || 0) / 0.24, 0, 1); q.lR = Math.sin(kt * Math.PI) * 1.4; q.lean = -0.2; q.aL[0] = 0.5; q.aR[0] = -0.4; }
    else if (ps === 'carry' || ps === 'carryThrow') { q.aR = [2.9, 0.15]; q.aL = [2.9, 0.15]; if (p.carryCharging) { q.lean = -0.25; } }
    else if (ps === 'throwMolotov' || ps === 'sling' || (p.atkT < 0 && ACH.inter && ACH.G && ACH.inter.slingPose && ACH.inter.slingPose(ACH.G))) {
      var sp = ps === 'throwMolotov' ? (ACH.inter.molotovPose ? ACH.inter.molotovPose(ACH.G) : 0) : (ACH.inter.slingPose(ACH.G) === 'charge' ? 0 : 2);
      if (sp < 2) { q.aR = [2.8 + Math.sin(now * 18) * 0.3, 0.3 + Math.cos(now * 18) * 0.3]; q.twist = 0.35; }
      else { q.aR = [1.4, -0.1]; q.twist = -0.3; q.lean = 0.15; }
      q.aL[0] = 0.6;
    } else if (ps === 'escobaSpin') {
      var spin = p.fanT >= 0 ? now * 14 : (t >= 0 ? t * Math.PI * 2 : 0);
      q.twist = spin; q.aR = [1.5, 0.3]; q.aL = [1.5, 0.3];
    } else if (rig.v2 && ES && !(held && (held.carry || held.push)) && (EB = ES.body(p, rig))) {   // las poses de esgrima.js: las dos manos en la guitarra, hombros y piernas
      var fist = !held && (ps === 'punch' || (ACH.ent.curWeapon(p) || {}).kind === 'punch'), hR = fist ? EB.fR : EB.R, hL = fist ? EB.fL : EB.L;
      var iR = armIK(rig, [hR[0], hR[1] - rig.shY, hR[2]], 1), iL = armIK(rig, [hL[0], hL[1] + rig.shY, hL[2]], -1);
      q.aR = [iR[0], iR[1]]; q.eR = iR[2]; if (!held || fist) { q.aL = [iL[0], iL[1]]; q.eL = iL[2]; }
      q.twist = EB.twist; q.lean = EB.lean; q.hy = -EB.twist * 0.7; q.hp = -EB.lean * 0.6; q.roll = q.hr = 0; if (!p.moving) q.sw = q.pr = 0;
      if (!p.moving || EB.lunge > 0.1) {   // piernas: de guardia (una adelante) y a fondo en la estocada
        var lg = EB.lunge, gd = Math.max(EB.guard, 0.6) * (1 - lg); q.lR = 0.42 * gd + 1.05 * lg; q.kR = 0.42 * gd + 0.95 * lg; q.lL = -0.30 * gd - 0.75 * lg; q.kL = 0.35 * gd + 0.12 * lg; q.bob = -0.7 * gd - 3.0 * lg;
      }
      if (!fist && !held) { guitar = 'hand'; gripM = gripBasis([EB.R[0], EB.R[1], rig.shZ + EB.R[2]], EB.D, EB.N); }
    } else if (t >= 0 && (ps === 'punch')) {
      var pk = Math.sin(t * Math.PI); q.aR = [1.6 * pk, -0.15 * pk]; q.twist = -0.35 * pk; q.lean = 0.12 * pk; q.aL[0] = 0.5;
    } else if (t >= 0) {
      // el guitarrazo (o el arma en la mano): arriba y atrás → barre hacia adelante y cruzado → vuelve
      var a, tw, sp2;
      if (t < 0.28) { var u = t / 0.28; a = 0.3 + (2.75 - 0.3) * u; tw = 0.45 * u; sp2 = 0.25 * u; }
      else if (t < 0.6) { var u2 = (t - 0.28) / 0.32, e2 = 1 - Math.pow(1 - u2, 2); a = 2.75 + (1.05 - 2.75) * e2; tw = 0.45 - 1.05 * e2; sp2 = 0.25 - 0.6 * e2; }
      else { var u3 = (t - 0.6) / 0.4; a = 1.05 - 0.75 * u3; tw = -0.6 * (1 - u3); sp2 = -0.35 * (1 - u3); }
      q.aR = [a, sp2]; q.twist = tw; q.lean = 0.08 + 0.1 * Math.sin(t * Math.PI); q.aL = [0.5 - 0.3 * t, 0.25];
      if (!held) guitar = 'hand';
    }
    if (held && !held.carry && t < 0 && !EB && ps !== 'escobaSpin') { q.aR = [held.push ? 1.2 : 0.55, 0.05]; if (held.push) q.aL = [1.2, 0.05]; }
    if (ps === 'sick') { q.lean = 0.32 + Math.sin(now * 6) * 0.04; q.hp = 0.25; q.aR = [0.5, 0.1]; q.aL = [0.5, 0.1]; }
    if (p.agacha && rig.v2 && !(p.dashT > 0) && !(p.jumpT >= 0) && !(EB && EB.lunge > 0.1)) { q.lR += 0.72; q.kR += 1.22; q.lL += 0.72; q.kL += 1.22; q.hip = rig.hipZ - rig.thigh * 0.26 - rig.shin * 0.20; q.lean += 0.34; q.hp -= 0.30; if (!EB && !held) { q.aR[0] += 0.45; q.aL[0] += 0.45; q.eR = Math.max(q.eR || 0, 0.9); q.eL = Math.max(q.eL || 0, 0.9); } }   // agachado (C): antes, en tercera persona, caminaba parado
    // salto: p.z arriba, las piernas recogidas
    var lift = 0;
    if (p.jumpT >= 0 || p.z > 0) { lift = p.z || 0; q.lR = 0.9; q.lL = 0.5; q.aR[0] = Math.max(q.aR[0], 1.2); q.aL[0] = Math.max(q.aL[0], 1.2); q.bob = 0; }
    if (p.dashT > 0 && p.hp > 0) {   // quite: el cuerpo se tira hacia donde va; barrida: al suelo con las piernas por delante
      var dl = Math.hypot(p.dashVX || 0, p.dashVY || 0) || 1, da = Math.atan2(p.dashVY || 0, p.dashVX || 0) - (s.ang || 0), df = Math.cos(da), dr = Math.sin(da); void dl;
      if (p.dashKind === 'barrida') { q.hip = rig.hipZ * 0.42; q.bob = 0; q.lean = -0.75; q.hp = 0.55; q.lR = 1.45; q.kR = 0.05; q.lL = 1.25; q.kL = 1.7; q.aL = [-0.7, 0.5]; q.eL = 0.2; if (!EB) { q.aR = [0.9, 0.5]; q.eR = 0.6; } }
      else { q.lean = 0.5 * df + (df < 0 ? 0.1 : 0); q.roll = -0.45 * dr; q.bob = -2.2; q.lR = 0.55 * df + 0.35; q.kR = 0.8; q.lL = -0.75 * Math.abs(df) - 0.2; q.kL = 0.55; q.hp = -q.lean * 0.6; if (!EB) { q.aR = [0.7, 0.5]; q.aL = [-0.4, 0.7]; q.eR = q.eL = 0.9; } }
    }
    // caído
    var dead = p.hp <= 0;
    if (dead) { var ft = clamp((G && G.deadT || 0) / 0.35, 0, 1); q.root = mMul(mT(0, 0, ft * 2.6), mRx(ft * Math.PI / 2)); q.aR = [0.3, 0.9 * ft]; q.aL = [0.3, 0.9 * ft]; }
    q.mira = vista(now, 1, null, 0); q.ceja = p.hurtT > 0 ? -1 : p.atkT >= 0 ? -0.8 : p.hp < 35 ? 0.7 : 0;
    q.lid = dead ? 1 : p.hurtT > 0 ? 0.8 : Math.max(blink(now, 1), gst ? gst.lid : 0);   // el golpe le cierra los ojos
    if (gst && gst.jaw) q.jaw = gst.jaw;
    if (AN) AN.settle(s, codos(q), (dead ? 'x' : p.dashT > 0 ? 'd' : lift > 0 || p.jumpT >= 0 ? 'j' : EB || t >= 0 ? 'e' : ps || (p.moving ? 'm' : 'i')) + (p.agacha ? 'a' : ''), dt, EB || p.dashT > 0 ? 0.07 : lift > 0 ? 0.10 : 0.20, rig);
    var out = matsOf(rig, s), E = ent(p.x, p.y, zg + lift, s.ang), H = humanMats(rig, E, q, out), atts = [];
    if (guitar === 'hand' && !held) { var gm = guitarFor(p); if (gm) atts.push({ mesh: gm, m: gripM ? chain(H.Mt, gripM, mT(0, 0, 1.4)) : mMul(H.hand(1), mRy(-0.25)) }); }
    else { var gb = guitarFor(p); if (gb) atts.push({ mesh: gb, m: chain(H.Mt, mT(rig.v2 ? rig.backX - 0.7 : -4.3, rig.v2 ? 0.6 : 2.2, rig.torsoH + (rig.v2 ? 1.5 : 2.5)), mRx(-0.42), mRz(Math.PI)) }); }
    if (held) {
      var hm = heldMesh(held.spr), fgo = hm && hm.arma && EB ? ACH.arsenal.flashM() : null;
      if (fgo) atts.push({ mesh: ACH.arsenal.flashMesh(), m: chain(H.Mt, heldBasis([EB.R[0], EB.R[1], rig.shZ + EB.R[2]], EB.D, EB.N), heldGrip(hm), fgo) });
      if (hm && !held.push) {   // la bici / moto empujada la dibuja su objeto suelto (loose), no la mano
        if (held.carry) atts.push({ mesh: hm, m: chain(H.Mt, mT(0, 0, rig.torsoH + rig.headH + 1.5)) });
        else if (EB) atts.push({ mesh: hm, m: chain(H.Mt, heldBasis([EB.R[0], EB.R[1], rig.shZ + EB.R[2]], EB.D, EB.N), heldGrip(hm, 20)) });
        else atts.push({ mesh: hm, m: chain(H.hand(1), mRy(Math.PI / 2 + 0.25), heldGrip(hm, 20)) });
      }
    }
    if (p.bird) { var tb = birdModel('titina'); if (tb) atts.push({ mesh: tb.mesh, mats: birdMats(chain(H.Mt, rig.v2 ? mT(-0.3, rig.shY * 0.95, rig.shZ + 0.7) : mT(0.5, rig.shY - 0.6, rig.torsoH + 0.2)), rig.v2 ? 0.62 : 0.75, Math.sin(now * 3) > 0.97 ? 0.6 : 0, true), nb: 3 }); }
    var a = 1, tint = null;
    if (p.hurtT > 0 && Math.floor(p.hurtT * 20) % 2 === 0) a = 0.45;
    var inv = p.invisT > 0 && p.hp > 0;
    if (inv) { a = 0.28 + 0.08 * Math.sin(now * 9); tint = [0.75, 0.92, 1.0, 0.5]; }
    if (p.sickT > 0) tint = [0.55, 0.85, 0.35, 0.35];
    return { mesh: mdl.mesh, mats: out, nb: rig.v2 ? 11 : 7, atts: atts, alpha: a, tint: tint, flash: 0, ang: s.ang, shadow: !inv && !dead, h: rig.H };
  }
  // lo que Alexander lleva en la mano: su sprite de prop inflado (skate, escoba, tele…)
  function heldMesh(k) {
    var am = ACH.arsenal && /^ar_/.test(k) ? ACH.arsenal.mesh(k.slice(3)) : null; if (am) return am;   // modelo propio (arsenal.js)
    var c = null; try { c = ACH.render && ACH.render.fp ? ACH.render.fp.propSprite(k) : null; } catch (e) { c = null; }
    if (!c || !c.width) return null;
    return acc('held|' + k, function () { return inflate(c, { maxT: 2.5 }); });
  }
  // huesos de un ave: cuerpo + dos alas (plegadas a lo largo del lomo o abiertas aleteando)
  function birdMats(E, k, flap, folded) {
    var o = new Float32Array(48), sy = 1.6 * k, sz = 4 * k;
    o.set(E, 0);
    if (folded) {
      o.set(chain(E, mT(0, sy * 0.7, sz), mRz(Math.PI / 2 - 0.12), mRx(-0.25 - flap)), 16);
      o.set(chain(E, mT(0, -sy * 0.7, sz), mRz(-(Math.PI / 2 - 0.12)), mRx(0.25 + flap)), 32);
    } else {
      o.set(chain(E, mT(0, sy, sz), mRx(flap)), 16);
      o.set(chain(E, mT(0, -sy, sz), mRx(-flap)), 32);
    }
    return o;
  }

  function wrapA(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  /* la mordida y el manotazo: el amago (z.tell) recoge el cuerpo hacia atrás, el golpe lo suelta hacia adelante y sigue de largo. Cuatro
     maneras (dos manos, zarpazo de un lado u otro, cabezazo con la boca abierta): cada ataque saca una. */
  function ataque(q, s, z, st, dt, now, seed) {
    var c = 0, r = 0, k; if (z.tell > 0 || z.lungeTell > 0) { k = z.tell > 0 ? z.tell / (z.tellMax || 0.45) : z.lungeTell / (z.lungeTellMax || 0.16); if (!(s.tk > 0)) { s.tn = (s.tn || 0) + 1; s.tv = Math.floor(ACH.andar.rnd(s.tn, seed) * 4); } s.tk = 1; c = clamp((1 - k) * 2.2, 0, 1); c = c * (2 - c); }
    else if (s.tk > 0) { r = 1 - s.tk; s.tk = Math.max(0, s.tk - dt * 2.6); c = Math.max(0, 1 - r * 7); r = clamp(r * 5, 0, 1) * clamp((1 - r) * 1.5, 0, 1); }
    if (z.lungeT > 0) r = Math.max(r, 0.8); if (c + r < 0.01) return; var v = s.tv || 0, S = v === 2 ? -1 : 1, a = S > 0 ? q.aR : q.aL, b = S > 0 ? q.aL : q.aR, h = 1 - Math.min(1, c + r);
    q.lean = q.lean * h - 0.20 * c + 0.52 * r; q.lR += 0.34 * r - 0.12 * c; q.lL -= 0.42 * r - 0.10 * c; q.kR += 0.30 * (c + r); q.kL += 0.22 * (c + r); q.bob -= 0.9 * (c + r); q.hp = q.hp * h - 0.22 * c - 0.34 * r;
    if (v === 0) { q.aR[0] = q.aR[0] * h + 1.42 * c + 1.12 * r; q.aL[0] = q.aL[0] * h + 1.34 * c + 1.20 * r; q.aR[1] = q.aL[1] = 0.34 * c + 0.02 * r; q.eR = q.eR * h + 1.15 * c + 0.16 * r; q.eL = q.eL * h + 1.20 * c + 0.16 * r; }
    else if (v < 3) { a[0] = a[0] * h + 1.55 * c + 1.05 * r; a[1] = a[1] * h + 1.15 * c - 0.42 * r; b[0] = b[0] * h + 0.75 * c + 0.30 * r; q.twist = q.twist * h + S * (0.55 * c - 0.70 * r); q.hy = q.hy * h - S * (0.50 * c - 0.62 * r); if (S > 0) { q.eR = 0.85 * c + 0.20 * r; } else { q.eL = 0.85 * c + 0.20 * r; } }
    else { q.aR[0] = q.aR[0] * h + 0.55 * c + 0.62 * r; q.aL[0] = q.aL[0] * h + 0.55 * c + 0.62 * r; q.aR[1] = q.aL[1] = 0.55 * (c + r); q.eR = q.eL = 1.30 * c + 0.95 * r; q.lean += 0.16 * r; q.hr = q.hr * h + 0.35 * r; }
  }
  // cómo se dobla un cuerpo según el golpe. A = fuerza del sacudón (0..1); en el modelo: +x = su frente, +y = su derecha
  function hitPose(q, rig, s, rk, A, stand) {
    var mv = rk ? rk.mv : '', a = rk ? rk.ang - (mv === 'bat' ? rk.side * Math.PI / 2 : 0) - s.ang : Math.PI, fx = Math.cos(a), fy = Math.sin(a);
    function to(o, k, v) { o[k] += (v - o[k]) * A; }
    if (!stand) { to(q, 'lean', q.lean - 0.3); q.roll -= fy * 0.35 * A; q.hy += fy * 0.5 * A; return; }
    if (mv === 'bat') {   // el barrido se lo lleva de costado: hombros y cabeza giran, los brazos se quedan atrás
      q.twist += fy * 0.85 * A; q.roll -= fy * 0.50 * A; to(q, 'lean', -0.16 + fx * 0.3); q.hy += fy * 0.7 * A; q.hr -= fy * 0.5 * A;
      to(q.aR, 0, 0.5); to(q.aL, 0, 0.5); to(q.aR, 1, fy > 0 ? 0.2 : 1.1); to(q.aL, 1, fy > 0 ? 1.1 : 0.2); to(q, 'lR', fy > 0 ? 0.35 : -0.45); to(q, 'lL', fy > 0 ? -0.45 : 0.35);
    } else if (mv === 'estocada') {   // se dobla sobre la punta y retrocede
      to(q, 'lean', 0.62); to(q, 'hp', 0.35); to(q.aR, 0, 1.7); to(q.aL, 0, 1.7); to(q.aR, 1, 0.35); to(q.aL, 1, 0.35); to(q, 'lR', 0.75); to(q, 'lL', 0.25); q.bob -= 1.2 * A;
    } else if (mv === 'katana') {   // le cae encima: rodillas dobladas y la cabeza hundida
      q.sit = 1 - 0.26 * A; to(q, 'lean', 0.34); to(q, 'hp', 0.7); q.lR = 0.85 * A; q.kR = 1.55 * A; q.lL = 0.7 * A; q.kL = 1.45 * A; to(q.aR, 0, 0.3); to(q.aL, 0, 0.3); to(q.aR, 1, 0.8); to(q.aL, 1, 0.8);
    } else if (mv === 'barrida') {   // le barren los pies
      to(q, 'lean', 0.95); to(q, 'lR', -0.8); to(q, 'lL', -0.6); to(q.aR, 0, 2.2); to(q.aL, 0, 2.2); q.bob -= 2.5 * A;
    } else { to(q, 'lean', -0.38); to(q, 'hp', -0.4); to(q.aR, 0, 0.6); to(q.aL, 0, 0.6); to(q.aR, 1, 0.5); to(q.aL, 1, 0.5); to(q, 'lR', -0.4); to(q, 'lL', 0.3); }
  }

  // ---- zombies (y jefes, señoras, trabajadores: todo lo que está en G.zombies) ----
  var ZFPS = { cojo: 11, muletas: 6, gusano: 4, cuatro: 12, carretilla: 6, cantor: 7 };
  function zombiePose(z, G, dt, zg) {
    if (z.soc) {   // músicos y bailarines: su modelo a medida (instrumento y baile propios); los músicos van sobre la tarima
      if (!ACH.jefes3d || !ACH.social || !ACH.social.bandTag || !G || !G.player) return null;
      var tg = ACH.social.bandTag(z, G.player); return ACH.jefes3d.pose({ x: z.x, y: z.y, m3d: tg }, tg, G, dt, zg + (z.social && z.soc.kind !== 'baile' ? 8 : 0), KJ);
    }
    var mdl = zombieModel(z); if (!mdl) return null;
    var s = stOf(z), rig = mdl.rig, q = Q(), now = (G && G.clock) || 0, p = G && G.player, loco = z.loco || 'camina';
    var dead = z.state === 'muerto', want = null;
    if (!dead && !z.moving && p && (z.state === 'perseguir' || z.state === 'atacar' || z.state === 'golpeado' || z.pokeT > 0 || z.leap === 1 || z.windT > 0)) want = Math.atan2(p.y - z.y, p.x - z.x);
    if (typeof z.hd === 'number' && /^(bici|moto|skate|silla)$/.test(loco)) want = z.hd;
    if (!dead && p && (z.come || z.agarra || z.mira || (z.lisiado && (z.state === 'perseguir' || z.state === 'atacar')))) want = Math.atan2(p.y - z.y, p.x - z.x);
    if (!dead && p && p.hp > 0 && want === null && (z.state === 'perseguir' || z.state === 'atacar') && /^(camina|cojo|muletas|cuatro)$/.test(loco) && Math.hypot(p.x - z.x, p.y - z.y) < 80) want = Math.atan2(p.y - z.y, p.x - z.x);   // de cerca no te da la espalda aunque ronde de costado
    if (s.ang === null) s.ang = want !== null ? want : z.flip ? Math.PI : 0;
    if (dead) want = s.ang;
    track(z, s, dt, want);
    var ZT = ACH.ent && ACH.ent.ZT && ACH.ent.ZT[z.type], fps = (ZFPS[loco] || (ZT && ZT.anim) || 6);
    var ph = z.animT * fps / 4 * Math.PI * 2, mv = z.moving && !dead;
    var atts = [], scale = 1, hip = null, seed = (z.id || 0) * 0.37 + (z.x0 || z.homeY || 0) * 0.01;
    // la base: caminar arrastrando los pies, brazos hacia adelante
    var AN = rig.v2 ? ACH.andar : null, hunt = !dead && (z.state === 'perseguir' || z.state === 'atacar'), zst = null, pd = p ? Math.hypot(p.x - z.x, p.y - z.y) : 999;
    if (AN) {   // cada uno con su cuerpo malogrado (andar3d.js): la fase sale de lo que avanza, los pies no patinan
      zst = AN.style(seed); if (loco === 'cojo') zst = s.coj || (s.coj = Object.assign({}, zst, { drag: 1, dragK: 1, warp: 0.55, sway: 2.6, stiff: 0 }));
      var zg1 = paso(s, zst.cad); if (/^(cojo|muletas)$/.test(loco)) ph = zg1.u * Math.PI * 2;
      AN.zombie(q, zst, zg1.u, zg1.v, rig, now, seed, mv, dead ? 0 : clamp(1 - (pd - 26) / 60, 0, 1), hunt, dt); if (mv) { q.pv += zg1.rel * 0.7; q.twist += zg1.rel * 0.2; peso(q, s, 0.8); }
      if (dead) { q.aR = [0.3, 0.1]; q.aL = [0.3, 0.1]; q.pv = q.sw = q.pr = 0; }
    } else if (mv) walkQ(q, ph, [0.45, 0.12], false);
    if (AN) { /* ya está */ } else if (mdl.gen) {   // gente3d.js: cada uno a su manera — un brazo busca, el otro cuelga; encorvado, la cabeza ladeada, una pierna que arrastra
      var r1 = hsh(Math.round(seed * 97) + 3, 7), r2 = hsh(Math.round(seed * 89) + 5, 13), r3 = hsh(Math.round(seed * 83) + 9, 19), sR = r1 > 0.5, nr = p ? clamp(1 - (Math.hypot(p.x - z.x, p.y - z.y) - 26) / 60, 0, 1) : 0, hi = 0.62 + 0.45 * r2 + (0.62 - 0.38 * r2) * nr, lo = 0.12 + 0.45 * r3 + (0.92 - 0.35 * r3) * nr;   // de cerca, los dos brazos buscan hacia adelante (nunca en alto: parecía un saludo)
      if (dead) hi = lo = 0.3;
      var A1 = sR ? q.aR : q.aL, A2 = sR ? q.aL : q.aR; A1[0] += hi + Math.sin(ph + 1 + seed) * 0.10; A2[0] += lo + Math.sin(ph + seed) * 0.12; A1[1] = 0.02 + 0.16 * r3; A2[1] = 0.12 + 0.12 * r1;
      var e1 = 0.30 + 0.35 * r1 - 0.12 * nr + Math.sin(now * 2.3 + seed) * 0.08, e2 = 0.45 + 0.6 * r2 - 0.25 * nr; q.eR = sR ? e1 : e2; q.eL = sR ? e2 : e1;
      if (mv) { if (sR) q.lR *= 0.55; else q.lL *= 0.55; q.bob += Math.sin(ph) * 0.25; }
      q.kR = Math.max(q.kR || 0, 0.14 + 0.12 * r2); q.kL = Math.max(q.kL || 0, 0.14 + 0.12 * r3); q.bob -= 0.12;
      q.lean += 0.15 + 0.14 * r3; q.hp = -0.10 - 0.10 * r3; q.hr = (r2 - 0.5) * 0.65 + Math.sin(now * 1.1 + seed) * 0.08; q.hy += (r1 - 0.5) * 0.3 + Math.sin(now * 0.7 + seed) * 0.08; q.roll = Math.sin(ph * 0.5) * 0.06 + (r1 - 0.5) * 0.14; q.twist += (sR ? 1 : -1) * -0.16;
    } else {
    q.aR[0] += P.zReach + Math.sin(ph + 1) * 0.12; q.aL[0] += P.zReach + Math.sin(ph) * 0.12;
    q.lean += 0.1; q.hr = Math.sin(now * 1.3 + seed) * 0.16; q.roll = Math.sin(ph * 0.5) * 0.06; q.hp = 0.12;
    }
    if (!mv && !AN) { q.bob = Math.sin(now * 2 + seed) * 0.2; q.aR[0] += Math.sin(now * 1.7 + seed) * 0.08; }
    var type = z.type;
    if (type === 'ciego') { q.aR = [0.5, 1.1 + Math.sin(ph) * 0.15]; q.aL = [0.5, 1.1 - Math.sin(ph) * 0.15]; }
    else if (type === 'cobrador' && !(p && Math.hypot(p.x - z.x, p.y - z.y) < 60)) { q.aR = [2.9 + Math.sin(now * 5) * 0.1, 0.1]; }
    else if (/^senora|presidenta/.test(type)) {
      q.aR = [0.85, -0.25]; q.aL = [0.85, -0.25];
      var zp = z.zpose, zf = z.zposeF | 0;
      if (zp === 'windup') { q.aR = [2.8, 0.1]; q.aL = [2.8, 0.1]; q.lean = -0.15; }
      else if (zp === 'attack') { q.aR = [1.2 + zf * 0.2, 0]; q.aL = [1.2 + zf * 0.2, 0]; q.lean = 0.3; }
      var pot = potFor(type);
      if (pot) atts.push({ kind: 'pot', mesh: pot });
    }
    if (z.sling) { q.aR = [2.8 + Math.sin(now * 16) * 0.3, 0.3 + Math.cos(now * 16) * 0.3]; }
    if (AN && !dead && (hunt || z.lungeT > 0) && !z.agarra && !z.come && /^(camina|cojo)$/.test(loco)) ataque(q, s, z, zst, dt, now, seed);
    else if (z.state === 'atacar' || z.lungeT > 0) { var at = Math.sin(now * 14); q.aR[0] = 1.7 + at * 0.35; q.aL[0] = 1.7 - at * 0.35; q.lean = 0.25; if (mdl.gen) { q.aR[0] = 1.42 + at * 0.24; q.aL[0] = 1.42 - at * 0.24; q.eR = 0.14 + 0.12 * at; q.eL = 0.14 - 0.12 * at; } }   // la gente esculpida suma el codo: sin esto las manos acababan arriba
    // formas de moverse
    switch (loco) {
      case 'cojo':
        if (AN) { if (z.hop) q.bob += Math.abs(Math.sin(ph)) * 2.0; break; }
        q.lL = 0.15; q.lR = mv ? Math.sin(ph) * 0.5 : 0; q.bob = z.hop ? Math.abs(Math.sin(ph)) * 2.5 : 0; q.roll = 0.18; break;
      case 'muletas':
        q.aR = [0.35 + (mv ? Math.sin(ph) * 0.25 : 0), 0.35]; q.aL = [0.35 + (mv ? Math.sin(ph) * 0.25 : 0), 0.35];
        q.lR = mv ? Math.sin(ph) * 0.5 : 0.1; q.lL = 0.6;
        if (z.pokeT > 0) q.aR = [1.6, 0.1];
        atts.push({ kind: 'crutch', side: 1 }, { kind: 'crutch', side: -1 }); break;
      case 'silla':
        hip = 7.2; q.lR = 1.45; q.lL = 1.45; q.lean = 0.05; q.aR = [0.35 + Math.sin(ph * 2) * 0.35, 0.45]; q.aL = [0.35 + Math.sin(ph * 2 + 1) * 0.35, 0.45];
        atts.push({ kind: 'chair' }); break;
      case 'gusano':
        var gu = z.lisiado ? 0.24 + (z.state === 'atacar' || z.tell > 0 ? 0.22 : 0) + Math.sin(ph) * 0.04 : 0.1;   // el lisiado levanta el pecho para mirarte
        q.root = chain(mT(-rig.H * 0.45, 0, 2.6), mRy(Math.PI / 2 - gu));
        q.aR = [Math.PI - 0.5 + Math.sin(ph) * 0.45, 0.25]; q.aL = [Math.PI - 0.5 - Math.sin(ph) * 0.45, 0.25];
        q.lR = Math.sin(ph) * 0.2; q.lL = -Math.sin(ph) * 0.2; q.hp = z.lisiado ? -1.15 : -0.9; q.bob = 0; if (z.lisiado) { q.lR = -0.45; q.lL = -0.38; q.kR = 0.1; q.kL = 0.25; q.lean = -0.12; } break;
      case 'cuatro':
        var ln = z.leap === 1 ? 1.45 : 1.25; q.lean = ln; hip = rig.hipZ * 0.85;
        q.aR = [ln + (mv ? Math.sin(ph) * 0.5 : 0), 0.15]; q.aL = [ln - (mv ? Math.sin(ph) * 0.5 : 0), 0.15];
        q.lR = mv ? -Math.sin(ph) * 0.5 : 0.2; q.lL = mv ? Math.sin(ph) * 0.5 : 0.2; q.hp = -1.1; break;
      case 'skate':
        q.lR = 0.3; q.lL = -0.3; q.aR = [0.4, 0.7 + Math.sin(now * 2) * 0.1]; q.aL = [0.4, 0.7]; q.lean = 0.12; q.roll = Math.sin(now * 1.6) * 0.06; q.bob = 0;
        atts.push({ kind: 'skate' }); break;
      case 'bici': case 'moto':
        var vh = loco === 'bici' ? bikeFor(z) : motoFor(z), pd = z.animT * 9;
        hip = vh ? vh.seatZ + 0.3 : 10; q.lean = 0.45; q.aR = [1.35, -0.12]; q.aL = [1.35, -0.12]; q.hp = -0.35;
        if (loco === 'bici') { q.lR = 0.9 + Math.sin(pd) * 0.5; q.lL = 0.9 - Math.sin(pd) * 0.5; } else { q.lR = 1.1; q.lL = 1.1; }
        q.bob = 0; atts.push({ kind: loco, mesh: vh }); break;
      case 'carretilla':
        q.aR = [1.05, -0.1]; q.aL = [1.05, -0.1]; q.lean = 0.28; atts.push({ kind: 'cart' }); break;
      case 'cantor':
        q.aR = [1.9 + Math.sin(now * 3) * 0.2, 0.6]; q.aL = [1.9 - Math.sin(now * 3) * 0.2, 0.6]; q.hp = -0.35; break;
    }
    if (!/^(camina|cojo)$/.test(loco)) { q.pv = q.sw = q.pr = 0; }
    // golpeado: echado para atrás, brazos sueltos
    var flash = 0;
    var rk = z.rk || null, stand = /^(camina|cojo|muletas|carretilla|cantor)$/.test(loco);
    if (z.state === 'golpeado') { if (!s.hit) { s.hit = true; s.ht = now; } if (rk && rk.t > s.ht) s.ht = rk.t; } else s.hit = false;
    var hage = s.ht !== undefined ? now - s.ht : 9; if (rk && rk.t < s.ht - 0.05) rk = null;
    if (hage >= 0 && hage < 1 && !dead) {   // sacudón que se va apagando: entra de golpe y se endereza (esgrima.js: rk = con qué le dieron y hacia dónde)
      var hold = z.state === 'golpeado' ? 1 : 0, A = Math.min(1, 0.45 + hage * 11) * Math.exp(-Math.max(0, hage - 0.10) * (hold ? 3.2 : 8));
      hitPose(q, rig, s, rk, A, stand); if (q.sit && hip === null) hip = rig.hipZ * q.sit; flash = 0.85 * Math.exp(-hage * 16);
    }
    if (z.agarra) {   // te tiene agarrado (terror.js): brazos a los hombros, la cara encima, sacudiéndose
      var gt = now * 11; q.aR = [1.12 + Math.sin(gt) * 0.05, 0.16]; q.aL = [1.12 + Math.cos(gt * 0.9) * 0.05, 0.16]; q.eR = q.eL = 0.25; q.lean = 0.10 + Math.sin(gt * 0.7) * 0.03; q.hp = -0.05 + Math.sin(gt * 1.3) * 0.07; q.hr = 0.22 * Math.sin(now * 3.1); q.hy = 0.10 * Math.sin(now * 5.3); q.roll = 0; q.twist = Math.sin(gt * 0.5) * 0.05; q.bob = 0; flash = 0;
    }
    if (z.come) {   // de rodillas sobre Alexander, comiendo
      var ct = now * 6 + seed; q.kR = q.kL = 1.62; q.lR = 0.02; q.lL = 0.12; hip = rig.hipZ * 0.50; q.lean = 0.72 + Math.sin(ct) * 0.10; q.hp = -0.28 + Math.sin(ct * 1.7) * 0.20; q.hr = Math.sin(ct * 0.8) * 0.25; q.aR = [0.55 + Math.sin(ct) * 0.25, 0.42]; q.aL = [0.55 - Math.sin(ct) * 0.25, 0.42]; q.eR = q.eL = 0.55; q.bob = 0; q.roll = Math.sin(ct * 0.5) * 0.05; q.twist = Math.sin(ct) * 0.10;
    }
    if (z.clangT > 0) { q.lean = -0.35; q.hp = -0.4; flash = Math.max(flash, 0.4); }
    if (z.squash > 0) scale = 1;
    var alpha = 1;
    if (z.alza > 0) {   // se levanta: primero el torso, de golpe, después las piernas (terror.js)
      var au = 1 - z.alza / (z.alzaM || 1.25), a1 = clamp(au / 0.45, 0, 1), a2 = clamp((au - 0.4) / 0.6, 0, 1), lie = 1 - a2 * a2 * (3 - 2 * a2), sitU = a1 * a1 * (3 - 2 * a1), jt = Math.sin(now * 38) * 0.05 * (1 - au);
      q.root = chain(mT(-lie * 1.5, 0, lie * 2.4), mRy(-lie * (Math.PI / 2) * (1 - 0.0 * sitU))); q.lean = 1.25 * sitU * lie + 0.25 * (1 - lie); q.lR = q.lL = 1.1 * sitU * lie; q.kR = 1.4 * sitU * lie; q.kL = 0.9 * sitU * lie; q.hr = 0.6 * lie + jt * 4; q.hp = -0.2 + jt * 3; q.aR = [0.5 + 0.9 * a2, 0.5 * lie + 0.1]; q.aL = [0.3 + 0.7 * a2, 0.7 * lie + 0.1]; q.twist = jt; q.roll = 0; q.bob = 0; hip = null; flash = 0;
    }
    if (dead) {
      if (z.deadT < ((ACH.ent && ACH.ent.CFG.fx.killFlashT) || 0.05)) flash = 1;
      var kat = rk && rk.mv === 'katana', ft = clamp((z.deadT - (kat ? 0.10 : 0)) / (kat ? 0.5 : 0.42), 0, 1), fe = ft * ft * (2.6 - 1.6 * ft);   // cae con peso (acelera), no de un tirón
      // cae hacia donde lo mandó el golpe: de espaldas y girado hacia el barrido (batazo), sentado y hacia atrás (katanazo), volando (estocada)
      var fa0 = rk ? wrapA(rk.ang - (rk.mv === 'bat' ? rk.side * 0.75 : 0) - s.ang) : Math.PI;
      q.root = chain(mRz(fa0), mT(fe * 1.5, 0, fe * 2.4 + (rk && rk.mv === 'estocada' ? Math.sin(ft * Math.PI) * 4 : 0)), mRy(fe * Math.PI / 2), mRz(-fa0));
      if (kat) { hip = null; q.kR = q.kL = 1.5 * (1 - ft) * Math.min(1, z.deadT * 9) + 0.5 * fe; }
      q.twist = rk && rk.mv === 'bat' ? -rk.side * 0.5 * (1 - fe * 0.4) : 0; q.roll = 0; q.hp = 0; q.aR = [0.4 + fe * 2.2, 0.5]; q.aL = [0.4 + fe * 2.0, 0.6]; q.lR = 0.2; q.lL = -0.1; q.hr = 0.5 * fe; q.lean = 0; q.bob = 0;
      atts = atts.filter(function (a) { return a.kind === 'chair' || a.kind === 'bici' || a.kind === 'moto' || a.kind === 'skate' || a.kind === 'cart'; });
      if (z.deadT > 9) alpha = Math.max(0, 10 - z.deadT);
      if (z.tendido || z.vuelve > 0) { var tw = z.vuelve > 0 && z.vuelve < 1.1 || z.paso ? 1 : 0.25; if (Math.sin(now * 2.3 + seed * 9) > 0.82 - tw * 0.3) { q.hr += Math.sin(now * 31) * 0.12 * tw; q.aR[1] += Math.sin(now * 27) * 0.14 * tw; q.eR = 0.3 + 0.3 * tw * Math.abs(Math.sin(now * 13)); } }   // un temblor: ese no está muerto
      if (z.duerme) { var br = Math.sin(now * 1.5 + seed * 9); q.hr = 0.55 + br * 0.03; q.twist = 0.25 + br * 0.035; q.aR = [0.08, 0]; q.aL = [0.05, 0]; q.eR = 0.3; q.eL = 0.25; q.lR = 0.12; q.lL = 0; q.kR = 0.15; q.kL = 0.05; }   // dormido de verdad: respira
      if (z.gira && !z.duerme && z.gx !== undefined) {   // el muerto que te mira (terror.js, «miran»): la dirección hacia Alexander, llevada al cuerpo tendido
        var gd = Math.hypot(z.gx - z.x, z.gy - z.y) || 1, g0 = Math.atan2(z.gy - z.y, z.gx - z.x) - s.ang - fa0, gz = 22 / gd, gX = -gz, gY = Math.sin(g0), gZ = Math.cos(g0), gc = Math.cos(fa0), gs = Math.sin(fa0), ux = gX * gc - gY * gs, uy = gX * gs + gY * gc;
        q.hy = clamp(Math.atan2(uy, Math.hypot(ux, gZ)) * (ux < -0.3 ? 1.4 : 1), -1.25, 1.25); q.hp = clamp(-Math.atan2(gZ, Math.max(0.2, ux)), -0.70, 0.70); q.hr = 0;
      }
      hip = null;
    }
    // la cabeza te sigue: gira hacia Alexander aunque el cuerpo vaya a otro lado (con retraso y un tirón, como quien huele)
    if (!dead && p && p.hp > 0 && !z.come && !z.agarra && !(z.alza > 0) && loco !== 'gusano' && (z.mira || z.state === 'perseguir' || z.state === 'atacar')) {
      var hr0 = wrapA(Math.atan2(p.y - z.y, p.x - z.x) - s.ang - q.twist), hk0 = (z.mira ? 1 : clamp(1.5 - Math.hypot(p.x - z.x, p.y - z.y) / 140, 0, 1)) * (Math.abs(hr0) > 2.2 ? 0 : 1); s.hy = (s.hy || 0) + (clamp(hr0, -1.05, 1.05) * hk0 - (s.hy || 0)) * Math.min(1, dt * 5);
      q.hy = q.hy * (1 - 0.7 * hk0) + s.hy; q.hp += (-q.lean * 0.7 - 0.02 - q.hp) * 0.7 * hk0; if (Math.sin(now * 1.7 + seed * 5) > 0.985) q.hr += 0.22;
    }
    q.jaw = dead ? 0.16 : z.agarra ? 0.14 + 0.20 * Math.abs(Math.sin(now * 8.5)) : z.come ? 0.05 + 0.26 * Math.abs(Math.sin(now * 5.2 + seed)) : groanJaw(now, seed);
    if (!dead) { var jt = z.tell > 0 ? 0.40 * clamp(1.25 * (1 - z.tell / (z.tellMax || 0.45)) + 0.3, 0, 1) : z.lungeT > 0 || z.lungeTell > 0 || z.shoutT > 0 ? 0.36 : (z.state === 'perseguir' ? 0.07 : 0); if (!z.agarra && !z.come) s.jaw = (s.jaw || 0) + (jt - (s.jaw || 0)) * Math.min(1, dt * (jt > (s.jaw || 0) ? 14 : 26)); else s.jaw = 0; q.jaw = Math.min(0.46, q.jaw + s.jaw); }   // antes de morder abre la boca; la cierra de golpe
    q.hip = hip; q.far = pd > 190;
    if (AN) AN.settle(s, codos(q), dead ? 'x' : z.agarra ? 'g' : z.come ? 'c' : z.state === 'golpeado' ? 'h' : (mv ? 'm' : 'i') + (hunt ? 'p' : ''), dt, z.agarra || z.state === 'golpeado' ? 0.06 : 0.24, rig);
    // los ojos: el que te persigue no te los quita de encima; el muerto los tiene en blanco, y el que se hace el muerto… te mira
    var ve = p && p.hp > 0 && (z.agarra || z.mira || z.state === 'perseguir' || z.state === 'atacar' || z.tell > 0 || (dead && (z.gira || z.tendido || z.vuelve > 0) && Math.hypot(p.x - z.x, p.y - z.y) < (z.gira ? 240 : 90)));
    q.mira = rig.blind ? null : ve ? { x: p.x, y: p.y, z: zg + 24 + (p.z || 0) } : dead ? { a: 0.12, b: 0.34 } : z.come ? { a: 0, b: -0.2 } : vista(now * 0.6, seed, null, 0);
    q.ceja = dead ? 0 : z.agarra || z.tell > 0 || z.lungeT > 0 ? 1 : z.state === 'perseguir' ? -0.6 : 0.2;
    var vx = z.x, vy = z.y;
    if (!dead && !z.agarra && p && ACH.primera && ACH.primera.active && ACH.primera.active() && !(ACH.primera.tp && ACH.primera.tp())) {   // primera persona: el que muerde se dibuja a un brazo de distancia (si no, solo se ve su pecho)
      var qx = z.x - p.x, qy = z.y - p.y, qd = Math.hypot(qx, qy) || 1; if (loco === 'gusano' ? qd < 56 : qd < 20) { var qn = loco === 'gusano' ? 44 + 12 * qd / 56 : 15.5 + 4.5 * qd / 20; vx = p.x + qx / qd * qn; vy = p.y + qy / qd * qn; }
    }
    if (z.brazoMal && !dead) { var bm = Math.sin(now * 5 + seed) * 0.06; if (z.brazoMal === 7) { q.aL = [0.05 + bm, 0.08]; } else { q.aR = [0.05 + bm, 0.08]; } }   // un brazo que no responde (terror.js «Los cortes»): cuelga
    var out = matsOf(rig, s), E = ent(vx, vy, zg, s.ang, scale), H = humanMats(rig, E, q, out);
    if (z.agarra || z.come || (p && p.hp <= 0)) z.cara = faceAt(rig, H.Mh);   // terror.js: la cámara mira la cara de verdad
    var fa = []; if (z.cortes && z.cortes.length && rig.v2) cut(z, rig, out, mdl.mesh, zg, dt, fa);
    if (z.duerme) { var mk = Math.abs(Math.round(z.x * 7 + z.y)) % 3, mt = Math.round(rig.torsoH * 0.82 * 2) / 2, mb0 = -Math.round(rig.hipZ * 2) / 2 - 0.5, mm = acc('manta|' + mk + '|' + mt + '|' + mb0, function () { return mantaMesh(MANTA[mk], mt, mb0); }); if (mm) fa.push({ mesh: mm, m: new Float32Array(H.Mp) }); }
    atts.forEach(function (a) {
      switch (a.kind) {
        case 'pot': fa.push({ mesh: a.mesh, m: chain(H.Mt, mT(4.5, 0, rig.torsoH * 0.15)) }); break;
        case 'crutch': { var cm = acc('crutch', crutchMesh); if (cm) fa.push({ mesh: cm, m: chain(H.Mt, mT(0.5, a.side * (rig.shY + 1), rig.torsoH - 1.2), mRy(-(a.side > 0 ? q.aR[0] : q.aL[0]) * 0.6 - 0.1)) }); break; }
        case 'chair': { var ch = acc('chair', chairMesh); if (ch) fa.push({ mesh: ch, m: mMul(E, dead ? mT(-6, 0, 0) : mT(1.5, 0, 0)) }); break; }
        case 'skate': { var sk = skateFor(z); if (sk) fa.push({ mesh: sk, m: mMul(E, mRz(0)) }); break; }
        case 'bici': case 'moto': if (a.mesh) fa.push({ mesh: a.mesh, m: dead ? chain(E, mT(-8, 6, 1.4), mRx(Math.PI / 2)) : mMul(E, mT(-1.5, 0, 0)) }); break;
        case 'cart': { var cr = acc('cart', function () { return cartMesh([120, 124, 128, 255]); }); if (cr) fa.push({ mesh: cr, m: mMul(E, mT(rig.armL + 2, 0, 0)) }); break; }
      }
    });
    return { mesh: mdl.mesh, mats: out, nb: rig.v2 ? 11 : 7, atts: fa, alpha: alpha, flash: flash, tint: null, ang: s.ang, shadow: !dead || z.deadT < 0.4, h: rig.H, dead: dead };
  }
  // TERROR.md «Los cortes»: el hueso cortado (2 cabeza, 7/8 antebrazos) se encoge en su articulación (queda un muñón rojo) y la pieza suelta es la
  // MISMA malla con todo lo demás encogido: vuela, rebota y queda en el piso
  function shrink(M, i, piv) {   // hueso i de M: todo a su pivote (piv = en el espacio de la malla)
    var o = i * 16, x = M[o] * piv[0] + M[o + 4] * piv[1] + M[o + 8] * piv[2] + M[o + 12], y = M[o + 1] * piv[0] + M[o + 5] * piv[1] + M[o + 9] * piv[2] + M[o + 13], z = M[o + 2] * piv[0] + M[o + 6] * piv[1] + M[o + 10] * piv[2] + M[o + 14], k;
    for (k = 0; k < 11; k++) M[o + k] *= 0.004; M[o + 12] = x - (M[o] * piv[0] + M[o + 4] * piv[1] + M[o + 8] * piv[2]); M[o + 13] = y - (M[o + 1] * piv[0] + M[o + 5] * piv[1] + M[o + 9] * piv[2]); M[o + 14] = z - (M[o + 2] * piv[0] + M[o + 6] * piv[1] + M[o + 10] * piv[2]); return [x, y, z];
  }
  function cut(z, rig, out, mesh, zg, dt, fa) {
    var ab = rig.abd || 0, H0 = rig.hipZ, ey = rig.shY + rig.ua * Math.sin(ab), eh = H0 + rig.shZ - rig.ua * Math.cos(ab), PV = { 2: [0, 0, H0 + rig.torsoH + rig.H * 0.035], 7: [0, ey, eh - rig.fa * 0.12], 8: [0, -ey, eh - rig.fa * 0.12] };
    z.cortes.forEach(function (c) {
      var pv = PV[c.b], w = shrink(out, c.b, pv), wj = c.b === 2 && out.length >= 256 && [11, 12, 13, 14, 15].forEach(function (k) { shrink(out, k, pv); }), r = c.b === 2 ? rig.H * 0.030 : rig.H * 0.019, st = acc('munon', function () { var m = new MB(); m.ell([0, 0, 0], [1, 1, 0.8], 7, [104, 10, 12, 255, -0.7], 0); m.ell([0.1, 0, 0.35], [0.36, 0.36, 0.7], 6, [206, 188, 160, 255], 0); return m.done(); });
      if (st) fa.push({ mesh: st, m: mMul(mT(w[0], w[1], w[2]), mS(r, r, r)) });
      if (!c.p) { c.p = [w[0], w[1], w[2]]; c.v = [c.nx * 62 - c.ny * 24 * Math.cos(c.r), c.ny * 62 + c.nx * 24 * Math.cos(c.r), c.b === 2 ? 74 : 58]; c.a = 0; c.w = 9; c.t = 0; }
      c.t += dt; var g = zg + (c.b === 2 ? rig.H * 0.055 : 1.1);
      if (c.v) { c.v[2] -= 260 * dt; c.p[0] += c.v[0] * dt; c.p[1] += c.v[1] * dt; c.p[2] += c.v[2] * dt; c.a += c.w * dt; if (c.p[2] < g) { c.p[2] = g; if (Math.abs(c.v[2]) < 34) c.v = null; else { c.v[2] *= -0.32; c.v[0] *= 0.5; c.v[1] *= 0.5; c.w *= 0.45; } } }
      var M2 = c.m || (c.m = new Float32Array(out.length)), i, F = chain(mT(c.p[0], c.p[1], c.p[2]), mRz(c.r), mRy(c.b === 2 ? c.a : Math.PI / 2 + c.a * (c.v ? 1 : 0)), c.b === 2 ? mRx(0.4) : mRx(c.b === 7 ? -ab : ab), mT(-pv[0], -pv[1], -pv[2]));
      for (i = 0; i < M2.length / 16; i++) { M2.set(F, i * 16); if (i !== c.b && !(i >= 11 && c.b === 2)) shrink(M2, i, pv); } if (c.b === 2) jawMat(rig, M2, 0.22, 0, { a: 0.2, b: 0.34 }); fa.push({ mesh: mesh, mats: M2 });
    });
  }
  function potFor(type) { return /Balde/.test(type) ? acc('balde', function () { return potMesh([70, 120, 190, 255], true); }) : acc('olla', function () { return potMesh([120, 122, 128, 255], false); }); }
  function bikeFor(z) { var c = [[200, 40, 40, 255], [40, 110, 200, 255], [40, 160, 80, 255], [220, 180, 40, 255]][Math.abs(Math.floor((z.homeY || z.y || 0) / 7)) % 4]; return acc('bike|' + c.join(), function () { return bikeMesh(c); }); }
  function motoFor() { return acc('moto', function () { return motoMesh([200, 40, 40, 255]); }); }
  function skateFor(z) { return acc('skate', function () { return skateMesh([180, 70, 50, 255]); }); }

  // ---- perros y gatos ----
  function quadPose(mdl, e, G, dt, zg, run, sit, bark) {
    var s = stOf(e), Qd = mdl.quad, now = (G && G.clock) || 0, want = null;
    if (typeof e.face === 'number' && !(s.spd > 4)) want = e.face < 0 ? Math.PI : 0;
    track(e, s, dt, s.spd > 4 ? undefined : want);
    var mv = s.spd > 4, ph = s.t * (run ? 16 : 9), sw = mv ? (run ? 0.8 : 0.5) : 0, E = ent(e.x, e.y, zg + (e.z || 0), s.ang);
    var L = Qd.L, W = Qd.W, hz = Qd.hipZ + (mv ? Math.abs(Math.sin(ph)) * 0.6 : 0), o = new Float32Array(16 * 7);
    var Mb = chain(E, mT(0, 0, hz), sit ? mRy(-0.6) : mI());
    o.set(Mb, 0);
    o.set(chain(Mb, mT(L / 2 - 0.5, 0, Qd.Hb - 1), mRy(bark ? -0.25 + Math.sin(now * 20) * 0.15 : (sit ? 0.5 : 0)), mRz(mv ? 0 : Math.sin(now * 0.7) * 0.3)), 16);
    o.set(chain(Mb, mT(-L / 2, 0, Qd.Hb - 1), mRz(Math.sin(now * (mv ? 14 : 6)) * 0.5)), 32);
    var legs = [[L / 2 - 1, W / 2 - 0.8, sw], [L / 2 - 1, -W / 2 + 0.8, -sw], [-L / 2 + 1, W / 2 - 0.8, -sw], [-L / 2 + 1, -W / 2 + 0.8, sw]];
    legs.forEach(function (lg, i) {
      var a = Math.sin(ph) * lg[2];
      if (sit && i >= 2) a = 1.2;
      o.set(chain(Mb, mT(lg[0], lg[1], 0.5), mRy(-a)), 48 + i * 16);
    });
    return { mesh: mdl.mesh, mats: o, nb: 7, atts: [], alpha: 1, flash: 0, tint: null, ang: s.ang, shadow: true, h: 10 };
  }
  // animales3d.js: los de verdad, en el dibujo realista
  function animal(e, G, dt, zg, o) {
    var A = ACH.animales3d; if (!A || !(ACH.iso3d && ACH.iso3d.rich && ACH.iso3d.rich())) return null; var s = stOf(e), want = null; if (typeof e.face === 'number' && !(s.spd > 4)) want = e.face < 0 ? Math.PI : 0; s.gk = 9; track(e, s, dt, s.spd > 4 ? undefined : want); return A.quad(e, s, o, G, dt, zg);
  }
  function dogPose(d, G, dt, zg) { var r = animal(d, G, dt, zg, { modo: d.state === 'bark' ? 'bark' : d.state === 'sit' ? 'sit' : d.state === 'lie' ? 'lie' : null, run: d.state === 'flee' || d.state === 'chase', look: d.look3 }); if (r) return r; var m = dogModel(d); return m && quadPose(m, d, G, dt, zg, d.state === 'flee' || d.state === 'chase', !d.moving && d.state !== 'bark', d.state === 'bark'); }
  function catPose(c, G, dt, zg) { var m = catModel(c), r = m && animal(c, G, dt, zg, { cat: true, modo: c.state === 'sleep' ? 'sleep' : c.state === 'lick' ? 'lick' : c.state === 'sit' || c.state === 'hide' ? 'sit' : null, run: c.state === 'run', look: c.look3, fur: m.fur }); if (r) return r; return m && quadPose(m, c, G, dt, zg, c.state === 'run', c.state === 'sit' || c.state === 'sleep' || c.state === 'lick' || c.state === 'hide', false); }
  // ---- aves (gallinazos posados o en vuelo, Titina volando) ----
  function birdPose(b, G, dt, zg, kind) {
    var m = birdModel(kind); if (!m) return null;
    var s = stOf(b), now = (G && G.clock) || 0, perch = b.state === 'perch' || b.state === 'hombro';
    track(b, s, dt, perch ? (b.flip ? Math.PI : (s.ang === null ? Math.PI : s.ang)) : (typeof b.ang === 'number' ? b.ang : undefined));
    if (ACH.animales3d && ACH.iso3d && ACH.iso3d.rich && ACH.iso3d.rich()) {   // aletea un rato, planea otro; posada se acicala y mira de un lado a otro
      var ga = kind !== 'titina', hz2 = ga ? 3.4 : 7.5, pl = perch ? 0 : ga ? ACH.andar.ss(-0.2, 0.3, Math.sin(now * 0.35 + (b.id || 0) * 2)) : ACH.andar.ss(0.75, 0.95, Math.sin(now * 0.9)), lk = Math.floor(now / 1.3 + (s.r0 || (s.r0 = Math.random() * 9))), E2 = ent(b.x, b.y, zg + (b.z || 0) - (perch ? 0 : 2), s.ang); if (!perch) E2 = mMul(E2, mRx(clamp((s.tr || 0) * 0.35, -0.6, 0.6)));
      var wk = perch && s.spd > 2 ? (s.u = (s.u || 0) + s.md / 5) : null, po = ACH.animales3d.ave(kind === 'titina' ? 'titina' : 'gallinazo', E2, { posada: perch, flap: perch ? 0 : (Math.sin(now * hz2 * 6.283 * 0.5 + s.r0) * 0.75 + 0.12) * (1 - pl) + 0.16 * pl, plan: pl, paso: wk, mira: perch ? (ACH.andar.rnd(lk, s.r0) - 0.5) * 2 : 0, pica: b.state === 'picotea' || b.pecking ? Math.max(0, Math.sin(now * 5)) : 0 }, s.am || (s.am = new Float32Array(144))); if (po) return po;
    }
    var flap = perch ? 0 : Math.sin(now * (kind === 'titina' ? 22 : 9) + (b.x || 0)) * 0.9;
    var k = kind === 'titina' ? (H3() ? 0.62 : 0.75) : 1.05, E = ent(b.x, b.y, zg + (b.z || 0), s.ang);
    if (!perch) E = mMul(E, mRy(0.15));
    return { mesh: m.mesh, mats: birdMats(E, k, flap, perch), nb: 3, atts: [], alpha: 1, flash: 0, tint: null, ang: s.ang, shadow: true, h: 6 };
  }

  /* ======================== PROPS ========================
     prop(pr, s, solid) → { mesh, m (matriz local: se compone con la posición del prop en el suelo) } o null (sigue como estaba: la
     ficha de vehículo de iso3d.js o la tarjeta). Lo que se veía «hundido» (bicis, carretillas, carritos extruidos como bloques
     oscuros, o tarjetas con las ruedas bajo el ancla) se arma aquí con su forma de verdad, apoyado en el suelo. */
  var PCH = typeof WeakMap === 'function' ? new WeakMap() : null;
  function satColor(I, def, minS) {   // el color vivo más común del sprite (el cuadro de la bici, el naranja del cono)
    var L = [], x, y;
    for (y = 0; y < I.h; y++) for (x = 0; x < I.w; x++) { var c = body(I, x, y); if (c && sat(c) > (minS || 0.4) && lum(c[0], c[1], c[2]) > 45) L.push(c); }
    return modeOf(L) || def;
  }
  function rowColors(I, r0, r1) { var L = []; for (var y = r0; y <= r1; y++) for (var x = 0; x < I.w; x++) { var c = body(I, x, y); if (c && sat(c) > 0.3) L.push(c); } return L; }
  function coneMesh(I) {
    var mb = new MB(), or = satColor(I, [236, 112, 32, 255]), wh = [236, 232, 226, 255], base = [44, 40, 40, 255];
    var h = Math.max(8, Math.round((I.h - 2) * 0.85)), r = Math.max(2.2, I.w * 0.26), bw = r * 1.45;
    mb.box(-bw, -bw, 0, bw, bw, 1, base, 0);
    function rz(z) { return r * (1 - 0.86 * z / h); }
    var cuts = [1, h * 0.38, h * 0.58, h * 0.62, h * 0.74, h];
    for (var i = 0; i + 1 < cuts.length; i++) mb.cyl(0, 0, cuts[i], cuts[i + 1], rz(cuts[i]), rz(cuts[i]), 10, i === 1 || i === 3 ? wh : or, 0, or, rz(cuts[i + 1]) / rz(cuts[i]));
    return mb.done();
  }
  function shopCartMesh() {   // carrito de supermercado: canasta de alambre, cuatro rueditas, manubrio rojo (a −X)
    var mb = new MB(), m = [178, 184, 192, 255], dk = [96, 100, 108, 255], red = [196, 44, 44, 255], tire = [34, 34, 38, 255];
    var x0 = -6.5, x1 = 6.5, y0 = -4.5, y1 = 4.5, z0 = 5, z1 = 12;
    mb.box(x0, y0, z0, x1, y1, z0 + 0.5, dk, 0);                                         // fondo
    [[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]].forEach(function (e) { mb.tube([e[0], e[1], z1], [e[2], e[3], z1], 0.35, 4, m, 0); mb.tube([e[0], e[1], z0 + 0.5], [e[2], e[3], z0 + 0.5], 0.3, 4, m, 0); });
    for (var x = x0 + 2; x < x1; x += 2) { mb.tube([x, y0, z0], [x, y0, z1], 0.2, 3, m, 0); mb.tube([x, y1, z0], [x, y1, z1], 0.2, 3, m, 0); }
    for (var y = y0 + 1.8; y < y1; y += 1.8) mb.tube([x1, y, z0], [x1, y, z1], 0.2, 3, m, 0);
    for (var z = z0 + 2.2; z < z1; z += 2.2) { mb.tube([x0, y0, z], [x1, y0, z], 0.15, 3, m, 0); mb.tube([x0, y1, z], [x1, y1, z], 0.15, 3, m, 0); }
    mb.tube([x0, y0, z1], [x0 - 2.2, y0, z1 + 1.5], 0.35, 4, m, 0); mb.tube([x0, y1, z1], [x0 - 2.2, y1, z1 + 1.5], 0.35, 4, m, 0);
    mb.tube([x0 - 2.2, y0 - 0.5, z1 + 1.5], [x0 - 2.2, y1 + 0.5, z1 + 1.5], 0.55, 6, red, 0);   // manubrio
    [[x0 + 1, y0 + 1], [x0 + 1, y1 - 1], [x1 - 1, y0 + 1], [x1 - 1, y1 - 1]].forEach(function (q) { mb.tube([q[0], q[1], z0], [q[0], q[1], 1.6], 0.3, 4, m, 0); wheel(mb, q[0], q[1], 1.2, 1.2, 0.8, tire, m, 0); });
    return mb.done();
  }
  function vendorCartMesh(I) {   // carretilla de fruta: cajón con la fruta arriba, dos ruedas a cada lado, el mango hacia +X
    var mb = new MB(), bodyC = satColor(I, [60, 110, 200, 255], 0.35), fr = rowColors(I, 0, Math.min(I.h - 1, 4)), tire = [36, 36, 40, 255], hub = [120, 120, 124, 255];
    var dk = sh(bodyC, 0.6), wood = [120, 84, 52, 255];
    mb.box(-12, -6, 6, 9, 6, 15, { t: sh(bodyC, 1.1), b: dk, n: sh(bodyC, 0.85), s: bodyC, e: sh(bodyC, 0.9), w: sh(bodyC, 0.9) }, 0);
    mb.box(-12.5, -6.5, 14.4, 9.5, 6.5, 15.6, dk, 0);                                    // borde
    var cols = fr.length ? fr : [[236, 140, 40, 255], [230, 200, 40, 255], [200, 40, 50, 255], [110, 180, 60, 255]];
    for (var i = 0; i < 4; i++) for (var j = 0; j < 3; j++) { var c = cols[Math.floor((i * 3 + j) * cols.length / 12)] || cols[0]; for (var q = 0; q < 5; q++) { var a = q * 2.4 + i, rr = q === 4 ? 0 : 1.15; mb.ell([-9.2 + i * 5 + Math.cos(a) * rr, -3.6 + j * 3.4 + Math.sin(a) * rr * 0.8, q === 4 ? 17.9 : 16.5], [1.02, 1.02, 0.95], 8, sh(c, 0.84 + 0.07 * ((q * 3 + i + j) % 5)), 0); } }
    [-7.5, 4.5].forEach(function (x) { wheel(mb, x, -6.8, 3.6, 3.6, 1.2, tire, hub, 0); wheel(mb, x, 6.8, 3.6, 3.6, 1.2, tire, hub, 0); });
    mb.tube([-7.5, -7.4, 3.6], [-7.5, 7.4, 3.6], 0.35, 4, hub, 0); mb.tube([4.5, -7.4, 3.6], [4.5, 7.4, 3.6], 0.35, 4, hub, 0);
    mb.tube([9, -4, 12], [15, -4, 13.5], 0.45, 4, wood, 0); mb.tube([9, 4, 12], [15, 4, 13.5], 0.45, 4, wood, 0); mb.tube([15, -4.4, 13.5], [15, 4.4, 13.5], 0.5, 4, wood, 0);
    return mb.done();
  }
  function woodCartMesh(I) {   // la carretilla suelta (armas.js): la de obra, de madera, con la fruta
    var mb = new MB(), wood = [128, 88, 52, 255], fr = rowColors(I, 0, 6);
    mb.add(acc('cart|wood', function () { return cartMesh(wood); }));
    for (var i = 0; i < 5; i++) { var c = fr[Math.floor(i * fr.length / 5)] || [220, 60, 50, 255]; mb.ell([5 + i * 1.5, (i % 3 - 1) * 2, 8.2], [1.4, 1.4, 1.2], 6, c, 0); }
    return mb.done();
  }
  // pone una malla acostada (rotada en x) con lo más bajo en z = 0
  function lying(mesh, rx, rz) {
    var R = mMul(mRz(rz || 0), mRx(rx)), lo = 1e9;
    for (var i = 0; i < 8; i++) { var p = apply(R, [i & 1 ? mesh.max[0] : mesh.min[0], i & 2 ? mesh.max[1] : mesh.min[1], i & 4 ? mesh.max[2] : mesh.min[2]]); lo = Math.min(lo, p[2]); }
    return mMul(mT(0, 0, -lo * 0.88), R);
  }
  // dibujados casi desde arriba (piletas, flores): se acuestan en el suelo, con el arte mirando al cielo
  var FLAT = /pileta|flores|alfombra|charco|tapaBuzon|rejilla/i;
  var THIN = /senal|señal|cartel|letrero|pizarra|bandera|afiche|reja|porton|portón|manga|toldo|cortina|retablo|mampara|baranda|muroMosaico|solMosaico|arco(?!Pizz)|caballete|atril|pecera/i;
  function propKind(pr, s, solid) {
    var k = pr.k || '';
    if (pr.lift) return null;
    if (/bici$/i.test(k)) return 'bike';
    if (/carretilla$/i.test(k)) return 'vcart';
    if (/carrito$/i.test(k)) return 'shop';
    if (/(^|_)cono$/i.test(k)) return 'cone';
    if (/sillaRuedas$/i.test(k)) return 'chair';
    if (ACH.mobiliario3d && ACH.mobiliario3d.P.on && ACH.mobiliario3d.has(k) && ACH.iso3d && ACH.iso3d.P && ACH.iso3d.P.real) return 'urb';   // MOBILIARIO.md: faroles, postes, bustos, bancas… modelados
    if (/arbolito|palmera|ficus|molle$|olivo|jacaranda/i.test(k) && H3() && ACH.paisaje3d) return 'tree';   // sin la marca «tree» en el nivel, pero árboles igual
    if (solid) return null;   // vehículos, puestos, bancas: la ficha sólida de iso3d.js (ya apoyada en el suelo)
    if (pr.tree && !/pergola|arco/i.test(k)) return 'tree';
    if (FLAT.test(k)) return 'flat';
    if (BOXY.test(k) && ACH.iso3d && ACH.iso3d.P && ACH.iso3d.P.real) return 'boxy';
    return THIN.test(k) ? 'thin' : 'infl';
  }
  /* Letreros, banderas, rejas, pizarras: una plancha recortada (el borde lo corta el sombreador, píxel a píxel), no una almohada delgada.
     Cuatro capas muy juntas le dan canto. Si abajo el sprite es solo un palo, el palo es un tubo de verdad. Por atrás se lee igual. */
  function plate(I, s) {
    var w = I.w, h = I.h, d = I.d, x, y, x0 = w, x1 = -1, y0 = h, y1 = -1, R = [];
    for (y = 0; y < h; y++) { var a = w, b = -1; for (x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] >= 200) { if (x < a) a = x; if (x > b) b = x; } R.push([a, b]); if (b >= 0) { if (y < y0) y0 = y; if (y > y1) y1 = y; if (a < x0) x0 = a; if (b > x1) x1 = b; } }
    if (x1 < 0) return null; var mb = new MB(), zb = y1 + 1, white = [255, 255, 255, 255, 0], cut = y1 + 1, i;
    var base = R[y1][1] - R[y1][0] <= 5 ? 1 : 0; for (y = y1; y > y0; y--) { if (R[y][1] < 0 || R[y][1] - R[y][0] > (y1 - y < 2 && base ? 6 : 4)) break; cut = y; } if (y1 + 1 - cut < 7 || cut <= y0 + 3) cut = y1 + 1;
    function X(q) { return q - I.ax; } function Z(q) { return zb - q; }
    if (cut <= y1) { var my = Math.min(y1 - 1, cut + 3), cx = (R[my][0] + R[my][1] + 1) / 2 - I.ax, pc = px(I, (R[my][0] + R[my][1]) >> 1, my) || [140, 142, 146, 255], steel = [pc[0], pc[1], pc[2], 255, ACH.agreste ? -1.3 : 0], pr = Math.max(0.55, Math.min(1.1, (R[my][1] - R[my][0] + 1) * 0.35)); mb.tube([cx, -0.9, 0], [cx, -0.9, Z(y0) - 2], pr, 9, steel, 0); mb.box(cx - 2, -2.9, 0, cx + 2, 1.1, 0.7, [120, 116, 108, 255, ACH.agreste ? -1.4 : 0], 0); }
    // el tubo usa una franja blanca que se agrega debajo del dibujo: así lleva su propio color
    var c2 = document.createElement('canvas'), h2 = h + 4; c2.width = w; c2.height = h2; var g2 = c2.getContext('2d'); g2.drawImage(s, 0, 0); g2.clearRect(0, h, w, 4); g2.fillStyle = '#fff'; g2.fillRect(0, h, w, 4); for (i = 0; i < mb.a.length; i += FL) { mb.a[i + 6] = 0.5; mb.a[i + 7] = (h + 2.5) / h2; }
    [0.42, 0.14, -0.14, -0.42].forEach(function (yy, j) { var f = j < 2 ? 1 : -1, u0 = x0 / w, u1 = (x1 + 1) / w, v0 = y0 / h2, v1 = cut / h2, xa = X(x0), xb = X(x1 + 1), za = Z(y0), zc = Z(cut), uv = f > 0 ? [[u0, v0], [u1, v0], [u1, v1], [u0, v1]] : [[u1, v0], [u0, v0], [u0, v1], [u1, v1]]; mb.quad([xa, yy, za], [xb, yy, za], [xb, yy, zc], [xa, yy, zc], [0, f, 0], white, uv, 0); });
    return mb.done({ tex: c2, cut: 0.5 });
  }
  /* Cajeros, quioscos, vitrinas, refrigeradoras, estantes: un cuerpo recto con el dibujo en la cara. El contorno del sprite, fila por fila, es el
     perfil; los costados llevan el color del borde de su fila y los techos cierran cada escalón. */
  var BOXY = /cajero|ticker|arcade|vitrina|neon|estante|nevera|kiosko|kiosco|quiosco|hvac|molinete|retablo|mostrador|barricada|casita|rocola|mesaComida|torreSalvavidas|biombo|locker|buzon|surtidor|gn_caj|cofre|sillaGamer|valla/i;
  function extrude(I, s, k) {
    var w = I.w, h = I.h, d = I.d, x, y, i, R = [], x0 = w, x1 = -1, y0 = h, y1 = -1, wood = /estante|quiosco|kiosko|kiosco|mostrador|barricada|casita|mesa|torre|retablo/i.test(k) ? -1.5 : -1.3;
    for (y = 0; y < h; y++) { var a = w, b = -1; for (x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] >= 200) { if (x < a) a = x; if (x > b) b = x; } R.push([a, b]); if (b >= 0) { if (y < y0) y0 = y; if (y > y1) y1 = y; if (a < x0) x0 = a; if (b > x1) x1 = b; } }
    if (x1 < 0 || y1 - y0 < 6) return null; var W = x1 - x0 + 1, D = clamp(W * 0.5, 4, 18) / 2, mb = new MB(), G = [], g = null, zb = y1 + 1, h2 = h + 4, wt = [0.5, (h + 2.5) / h2], WU = [wt, wt, wt, wt];
    function edge(y, q, dir) { for (var n = 0; n < 6; n++) { var c = body(I, q + dir * n, y); if (c) return c; } return px(I, q, y) || [90, 88, 86, 255]; }
    for (y = y0; y <= y1; y++) {   // filas con el mismo ancho y color parecido = un tramo
      if (R[y][1] < 0) { g = null; continue; } var cl = edge(y, R[y][0], 1), cr = edge(y, R[y][1], -1);
      if (g && Math.abs(g.a - R[y][0]) < 1 && Math.abs(g.b - R[y][1]) < 1 && Math.abs(lum(cl[0], cl[1], cl[2]) - lum(g.l[0], g.l[1], g.l[2])) < 26 && Math.abs(lum(cr[0], cr[1], cr[2]) - lum(g.r[0], g.r[1], g.r[2])) < 26) { g.y1 = y; continue; }
      g = { a: R[y][0], b: R[y][1], l: cl, r: cr, y0: y, y1: y }; G.push(g);
    }
    function C(c, q) { return [c[0] * q, c[1] * q, c[2] * q, 255, wood]; }
    G.forEach(function (g, i) {
      var xa = g.a - I.ax, xb = g.b + 1 - I.ax, zt = zb - g.y0, z0 = zb - g.y1 - 1, up = G[i - 1], dn = G[i + 1], top = !up || up.a > g.a || up.b < g.b, bot = dn && (dn.a > g.a || dn.b < g.b);
      mb.quad([xa, -D, zt], [xa, D, zt], [xa, D, z0], [xa, -D, z0], [-1, 0, 0], C(g.l, 0.9), WU, 0); mb.quad([xb, D, zt], [xb, -D, zt], [xb, -D, z0], [xb, D, z0], [1, 0, 0], C(g.r, 0.9), WU, 0);
      if (top) mb.quad([xa, -D, zt], [xb, -D, zt], [xb, D, zt], [xa, D, zt], [0, 0, 1], C(g.l, 1.0), WU, 0); if (bot) mb.quad([xa, D, z0], [xb, D, z0], [xb, -D, z0], [xa, -D, z0], [0, 0, -1], C(g.l, 0.6), WU, 0);
    });
    var c2 = document.createElement('canvas'); c2.width = w; c2.height = h2; var q2 = c2.getContext('2d'); q2.drawImage(s, 0, 0); q2.clearRect(0, h, w, 4); q2.fillStyle = '#fff'; q2.fillRect(0, h, w, 4);
    [1, -1].forEach(function (f) { var u0 = x0 / w, u1 = (x1 + 1) / w, v0 = y0 / h2, v1 = (y1 + 1) / h2, xa = x0 - I.ax, xb = x1 + 1 - I.ax, za = zb - y0, yy = f * D, cc = f > 0 ? [255, 255, 255, 255, 0] : [150, 148, 146, 255, 0]; if (f > 0) mb.quad([xa, yy, za], [xb, yy, za], [xb, yy, 0], [xa, yy, 0], [0, 1, 0], cc, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], 0); else mb.quad([xb, yy, za], [xa, yy, za], [xa, yy, 0], [xb, yy, 0], [0, -1, 0], cc, [[u1, v0], [u0, v0], [u0, v1], [u1, v1]], 0); });
    return mb.done({ tex: c2, cut: 0.5 });
  }
  function propMesh(kind, s, k) {
    var I = pixels(s); if (!I) return null;
    if (kind === 'tree' && H3() && ACH.paisaje3d) { var tm = ACH.paisaje3d.tree(I, k); if (tm) return { mesh: tm, m: mI(), tree: 1 }; }   // v6: árbol o palmera de verdad
    switch (kind) {
      case 'bike': { var fc = satColor(I, [200, 40, 40, 255]); return { mesh: acc('pbike|' + fc.join(), function () { return bikeMesh(fc); }), m: mI() }; }
      case 'vcart': return { mesh: vendorCartMesh(I), m: mT(1.5, -1, 0) };
      case 'shop': return { mesh: acc('shop', shopCartMesh), m: mT(1, -1, 0) };
      case 'urb': { var um = ACH.mobiliario3d.model(k, I, s); return um ? { mesh: um, m: mI() } : { mesh: inflate(s, { maxT: Math.max(4, Math.min(16, s.width * 0.22)), k: 0.9, both: 1 }), m: mI() }; }
      case 'cone': return { mesh: coneMesh(I), m: mT(0, -1, 0) };
      case 'chair': return { mesh: acc('chair', chairMesh), m: mMul(mT(0, -3, 0), mRz(Math.PI)) };
      case 'tree': { var cs = Math.max(s.width, s.height) > 150 ? 3 : 2; return { mesh: inflate(s, { maxT: Math.max(8, s.width * 0.3), q: cs * 1.5, cs: cs, minT: 1 }), m: mI(), tree: 1 }; }
      case 'flat': { var fm = inflate(s, { maxT: 1.2, minT: 0.5 }); return fm && { mesh: fm, m: chain(mT(0, 2, 1.3), mRx(Math.PI / 2), mS(1, 1, 0.85)) }; }
      case 'boxy': { var bx = extrude(I, s, k); if (bx) return { mesh: bx, m: mI() }; return { mesh: inflate(s, { maxT: 8, k: 0.9, both: 1 }), m: mI() }; }
      case 'thin': if (ACH.iso3d && ACH.iso3d.P && ACH.iso3d.P.real) { var pl = plate(I, s); if (pl) return { mesh: pl, m: mI() }; }
        return { mesh: inflate(s, { maxT: 1.4, minT: 0.6, both: 1 }), m: mI() };
      default: return { mesh: inflate(s, { maxT: Math.max(4, Math.min(16, s.width * 0.22)), k: 0.9, both: 1 }), m: mI() };
    }
  }
  function prop(pr, s, solid) {
    if (!P.on || !P.props || !s || !s.width) return null;
    var kind = propKind(pr, s, solid); if (!kind) return null;
    var key = kind + '|' + VER + (kind === 'tree' && H3() ? '|v6' : ''), e = PCH ? PCH.get(s) : s.__m3prop;
    if (!e || e.key !== key) {
      var r = null; try { r = propMesh(kind, s, pr.k); } catch (er) { warn('prop.' + (pr.k || '?'), er); r = null; }
      e = { key: key, r: r && r.mesh ? r : null };
      if (e.r) STATS.props++;
      if (PCH) PCH.set(s, e); else try { s.__m3prop = e; } catch (e2) { /* nada */ }
    }
    if (!e.r) return null;
    // de fondo: el pie del prop (su huella va de y − fh a y); lo delgado se para en la línea de la huella
    var r2 = e.r, m = r2.m;
    if (kind === 'tree' && r2.mesh.flora) m = mMul(m, mRz(((pr.x * 0.37 + pr.y * 0.61) % 6.283)));   // cada árbol girado distinto: no se repiten
    if (kind === 'infl' || kind === 'thin') { var dz = Math.min((pr.fh || 0) / 2, r2.mesh.max[1]); if (dz > 0) m = mMul(mT(0, -dz, 0), m); }
    return { mesh: r2.mesh, m: m, kind: kind, tall: kind === 'tree' || r2.mesh.max[2] > 34 };
  }

  /* ======================== OBJETOS SUELTOS (armas.js) Y DIBUJABLES DE OTROS MÓDULOS ========================
     Los de armas.js con forma propia (bici, moto, carretilla, skate, silla de ruedas) se arman a mano: tirados de costado en el
     suelo, de pie mientras ruedan o Alexander los empuja. El resto (lo que solo trae una función draw: botín, vendedores, NPC de
     cada nivel) se dibuja en un lienzo, se recorta y se infla; la malla se guarda por el contenido del cuadro (un NPC animado
     repite sus pocos cuadros). */
  var LS = typeof WeakMap === 'function' ? new WeakMap() : null;
  function looseArmas(L, G, dt) {
    var id = L.id || (L.def && L.def.name), held = L.state === 'held', broken = L.state === 'broken' || L.state === 'wrecked', I = null;
    var spd = Math.hypot(L.vx || 0, L.vy || 0), s = LS ? LS.get(L) : L.__m3ls;
    if (!s) { s = { ang: L.flip ? Math.PI : 0, roll: 0 }; if (LS) LS.set(L, s); else L.__m3ls = s; }
    if (spd > 8) s.ang = Math.atan2(L.vy, L.vx);
    else if (held && G && G.player) { var fa = ACH.ent && ACH.ent.facingAng ? ACH.ent.facingAng(G.player) : null; if (typeof fa === 'number') s.ang = angLerp(s.ang, fa, Math.min(1, dt * 12)); }
    var up = held || spd > 8, mesh = null, m = mI(), lift = held ? 0 : Math.round(L.z || 0);
    switch (id) {
      case 'bici': mesh = acc('lbike', function () { return bikeMesh([200, 40, 40, 255]); }); if (!up) m = lying(mesh, Math.PI / 2 - 0.22); break;
      case 'moto': mesh = acc('lmoto', function () { return motoMesh([200, 40, 40, 255]); }); if (!up || broken) m = lying(mesh, Math.PI / 2 - 0.15); break;
      case 'carretilla': {
        try { I = pixels(spriteOf('props.carretillaSuelta') || (ACH.render.fp && ACH.render.fp.propSprite('carretillaSuelta'))); } catch (e) { I = null; }
        mesh = acc('lcart', function () { return I ? woodCartMesh(I) : cartMesh([128, 88, 52, 255]); });
        m = broken ? lying(mesh, Math.PI / 2 - 0.3) : mT(-7, 0, 0);
        break;
      }
      case 'skate': if (held) return null; mesh = acc('lskate', function () { return skateMesh([180, 40, 40, 255]); }); if (broken) m = mS(0.55, 1, 1); break;
      case 'silla': mesh = acc('chair', chairMesh); if (broken) m = lying(mesh, Math.PI / 2); break;
      default: {
        var ar = ACH.arsenal && L.def && L.def.arma ? ACH.arsenal.mesh(id) : null; if (!ar) return undefined;   // no es de los de forma propia
        return { mesh: ar, m: chain(mT(0, 0, lift + 0.7), mRz(L.fijo ? (L.x * 7 + L.y * 3) % 6.28 : s.ang), mRy(Math.PI / 2), L.thrown && L.z > 0 ? mRy(((G && G.clock) || 0) * 16) : mI()), shadow: true };
      }
    }
    if (!mesh) return null;
    if (L.thrown && L.z > 0) m = mMul(mRy(((G && G.clock) || 0) * 9), m);   // por el aire, dando vueltas
    return { mesh: mesh, m: mMul(mMul(mT(0, 0, lift), mRz(s.ang)), m), shadow: true };
  }
  var LW = new WeakMap(), LWn = 0, LP = new Map(), LPf = -1, LPu = {};
  // de quién es la imagen guardada: el arma suelta, o (si la envoltura se hace de nuevo en cada cuadro) el sitio exacto donde está
  function dueno(L, fN) {
    if (!L) return null; if (L.loose && typeof L.loose === 'object') return L.loose; if (typeof L.x !== 'number') return L;
    if (LPf !== fN) { LPf = fN; LPu = {}; if (LP.size > 400) LP.clear(); } var k = L.x + ',' + L.y, n = LPu[k] = (LPu[k] || 0) + 1, o; k += '#' + n; o = LP.get(k); if (!o) LP.set(k, o = {}); return o;
  }
  var LC = {}, LCn = [], lcv = null, lcg = null, missN = 0, missFrame = -1;
  function hashPx(d, w, h) { var a = 2166136261 | 0, b = w * 131 + h; for (var i = 0; i < d.length; i += 4) { if (d[i + 3] < 8) { b = (b * 33 + i) | 0; continue; } a = Math.imul(a ^ d[i], 16777619); a = Math.imul(a ^ d[i + 1], 16777619); a = Math.imul(a ^ (d[i + 2] + (d[i + 3] << 8)), 16777619); } return (a >>> 0).toString(36) + '.' + (b >>> 0).toString(36); }
  // e: la entrada de isoScene ({ loose }); draw(g, cx, cy) la pinta con los pies en (cx, cy)
  function loose(e, G, dt, draw, frameN, zg) {
    if (!P.on || !P.loose) return null;
    var L = e.loose;
    if (L && L.m3d && typeof L.x === 'number') { var pn = null; try { pn = npcPose(L, L.m3d, G, dt || 0, zg || 0); } catch (en) { warn('npc', en); pn = null; } if (pn) return { pose: pn }; }
    if (L && L.loose && typeof L.loose.x === 'number' && (L.loose.id || L.loose.def)) { var ra = looseArmas(L.loose, G, dt || 0); if (ra !== undefined) return ra; }
    if (L && L.mob3d && ACH.mobiliario3d) { var mo = ACH.mobiliario3d.propio(L.mob3d); if (mo) STATS.loose++; if (mo) return { mesh: mo, m: mI(), shadow: true }; }
    if (L && L.spr3d && ACH.mobiliario3d && ACH.iso3d && ACH.iso3d.P && ACH.iso3d.P.real) { var sp = L.spr3d, ms = ACH.mobiliario3d.model(sp.k, pixels(sp.s), sp.s); if (ms) { STATS.loose++; return { mesh: ms, m: mI() }; } }   // un sprite suelto con familia modelada (los puestos de los vendedores)
    if (L && L.ball3d && ACH.mobiliario3d) { STATS.loose++; var bd = L.ball3d, bm = ACH.mobiliario3d.ball(bd.leather ? [150, 92, 52] : null, 2.6); return { mesh: bm, m: mMul(mT(0, 0, 2.6 + (bd.z || 0)), mMul(mRz(bd.dir || 0), mRy((bd.roll || 0) * 1.57))), shadow: true }; }   // una pelota es una esfera, no un sprite inflado
    if (!draw) return null;
    // rasterizarlo y leerlo cuesta: cada objeto se vuelve a mirar cada 5 cuadros (unas 12 veces por segundo, como su animación de píxeles)
    var fN = frameN || 0, LK = dueno(L, fN), old = LK && LW.get(LK); if (old && fN - old.f < 5 && fN >= old.f && old.ver === VER && (old.none || LC[old.hit.key])) { if (old.none) return { none: true }; if (old.hit.mesh) { old.hit.t = fN; return looseOut(old.hit); } }
    var S = 128, AX = 64, AY = 104;
    if (!lcv) { lcv = document.createElement('canvas'); lcv.width = S; lcv.height = S; lcg = lcv.getContext('2d', { willReadFrequently: true }); }
    lcg.setTransform(1, 0, 0, 1, 0, 0); lcg.clearRect(0, 0, S, S);
    // draw(g, cx, cy) pinta como render(): en (x − cx, y − cy), con (cx, cy) la esquina de la cámara (lo mismo que hace slotCard
    // en iso3d.js). Para dejar los pies de la entrada en (AX, AY) la esquina es (x − AX, y − AY). Antes se pasaba (AX, AY) tal cual:
    // la pelota, los perros, los vendedores y los NPC de cada nivel se pintaban fuera del cuadro y desaparecían en la vista 3D.
    var wx = L && typeof L.x === 'number' ? Math.round(L.x) : 0, wy = L && typeof L.y === 'number' ? Math.round(L.y) : 0;
    try { draw(lcg, wx - AX, wy - AY); } catch (er) { return null; }
    var d = lcg.getImageData(0, 0, S, S).data, x0 = S, y0 = S, x1 = -1, y1 = -1, x, y;
    for (y = 0; y < S; y++) for (x = 0; x < S; x++) if (d[(y * S + x) * 4 + 3] >= 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) { if (LK) LW.set(LK, { f: fN - (fN + LWn++) % 3, none: true, ver: VER }); return { none: true }; }
    // lo que toca el borde del cuadro (algo más grande que 128 px) o vuela muy alto: mejor como estaba (tarjeta)
    if (x0 === 0 || y0 === 0 || x1 === S - 1 || y1 === S - 1) return null;
    var w = x1 - x0 + 1, h = y1 - y0 + 1, sub = lcg.getImageData(x0, y0, w, h), key = hashPx(sub.data, w, h) + '|' + VER;
    var hit = LC[key];
    if (hit) { STATS.looseHit++; hit.t = frameN || 0; }
    else {
      if (missFrame !== frameN) { missFrame = frameN; missN = 0; }
      if (++missN > 6) return null;   // muchos cuadros nuevos a la vez: los demás, en la tarjeta, hasta el próximo cuadro
      STATS.looseMiss++;
      var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(sub, 0, 0);
      c.ax = AX - x0; c.ay = AY - y0;
      var mesh = null; try { mesh = inflate(c, { maxT: Math.max(2, Math.min(6, w * 0.2)), k: 0.9, ax: AX - x0 }); } catch (er2) { warn('loose', er2); }
      hit = LC[key] = { mesh: mesh, t: frameN || 0, lift: Math.max(0, AY - y1 - 1), key: key };
      LCn.push(key);
      if (LCn.length > P.looseMax) {   // fuera los más viejos (iso3d.js suelta sus búferes con dropMesh)
        LCn.sort(function (a, b) { return (LC[a] ? LC[a].t : 0) - (LC[b] ? LC[b].t : 0); });
        var drop = LCn.splice(0, LCn.length - Math.floor(P.looseMax * 0.8));
        drop.forEach(function (k) { if (LC[k] && LC[k].mesh && API.dropMesh) API.dropMesh(LC[k].mesh); delete LC[k]; });
      }
    }
    if (L && hit.mesh) LW.set(LK, { f: fN - (fN + LWn++) % 3, hit: hit, ver: VER });
    if (!hit.mesh) return null;
    return looseOut(hit);
  }
  function looseOut(hit) {
    STATS.loose++;
    // lo que flota sobre sus pies (algo en el aire, una pelota que rebota) sube lo mismo
    return { mesh: hit.mesh, m: mT(0, 0, hit.lift), shadow: hit.lift < 3, face: true };
  }
  /* ---- v6: NPC con etiqueta m3d (vecinos, vendedores, jefes, sobrevivientes…): persona lisa (humanos3d.js) con su animación ---- */
  var PX = typeof WeakMap === 'function' ? new WeakMap() : null;
  function proxyOf(e) { var o = PX ? PX.get(e) : e.__m3px2; if (!o) { o = { x: 0, y: 0, z: 0, state: '', moving: false }; if (PX) PX.set(e, o); else e.__m3px2 = o; } return o; }
  /* el vecino que nadie mira de cerca no espera plantado: da unos pasos, se para, vuelve. Es solo el dibujo (el sitio para hablarle es el mismo) y
     cuando Alexander se acerca ya está de regreso */
  function pasea(px, s, D, p, now, seed, dt) {
    var W = ACH.world, d = p ? Math.hypot(p.x - D.x, p.y - D.y) : 0, o = s.ps || (s.ps = { x: 0, y: 0, tx: 0, ty: 0, n: -1 }), AN = ACH.andar, k, f;
    if (d < 120) { o.tx = o.ty = 0; } else if (d < 700) {
      k = Math.floor(now / 7.5 + seed); if (k !== o.n) { o.n = k; var a = AN.rnd(k, seed) * 6.283, r = AN.rnd(k + 5, seed) < 0.3 ? 0 : 14 + 22 * AN.rnd(k + 2, seed), ok = true; for (f = 1; f <= 4 && ok; f++) { var x = D.x + Math.cos(a) * r * f / 4, y = D.y + Math.sin(a) * r * f / 4; try { ok = !W.collideCircle(x, y, 7); } catch (e) { ok = false; } } o.tx = ok ? Math.cos(a) * r : 0; o.ty = ok ? Math.sin(a) * r : 0; }
    }
    var dx = o.tx - o.x, dy = o.ty - o.y, L = Math.hypot(dx, dy), v = Math.min(L * 3 + 2, d < 120 ? 42 : 20) * Math.min(1, dt > 0 ? 1 : 0); if (L > 0.3) { f = Math.min(1, v * dt / L); o.x += dx * f; o.y += dy * f; }
    px.x += o.x; px.y += o.y;
  }
  // hablar con las manos: cada frase (1,1 a 1,9 s) saca un gesto: una mano que explica, las dos que abren, el dedo que cuenta, la mano al pecho
  function habla(q, rig, AN, now, sd) {
    var per = 1.55, u = now / per + sd, n = Math.floor(u), f = u - n, w = AN.ss(0, 0.22, f) * AN.ss(1, 0.78, f), g = Math.floor(AN.rnd(n, sd) * 6), sh = rig.shY / rig.s, b = Math.sin(now * 7.5) * 0.02 + Math.sin(now * 3.1) * 0.03, side = AN.rnd(n >> 2, sd) > 0.4 ? 1 : -1;
    AN.hand(q, rig, 1, 0.20, -sh + 0.06, -0.24, 0.75); AN.hand(q, rig, -1, 0.20, sh - 0.06, -0.26, 0.75);   // en reposo, las manos quedan a la altura del ombligo
    if (g === 0 || g === 5) AN.hand(q, rig, side, 0.34, 0.10 * side, -0.06 + b, w); else if (g === 1) { AN.hand(q, rig, 1, 0.30, 0.16, -0.12 + b, w); AN.hand(q, rig, -1, 0.30, -0.16, -0.12 - b, w); q.hr += 0.08 * w; } else if (g === 2) AN.hand(q, rig, side, 0.28, 0.04 * side, 0.08 + b * 1.6, w); else if (g === 3) AN.hand(q, rig, side, 0.15, -sh * side + 0.02 * side, -0.12, w);
    q.hp += 0.05 * Math.sin(now * 5.1 + sd) * (0.4 + w) + (g === 5 ? 0.10 * w : 0); q.hr += 0.05 * Math.sin(now * 2.2 + sd); q.twist += 0.05 * Math.sin(now * 1.7 + sd); q.lean += 0.03 * w;
  }
  function npcPose(D, m, G, dt, zg) {
    var h3 = H3(), C3 = ACH.cuerpos3d; if (!h3 || !C3 || !C3.tagLook) return null;
    var kind = m.kind || 'humano', who = m.ent || D, px = proxyOf(who);
    px.x = D.x; px.y = D.y; px.z = m.z || 0;
    if (kind === 'paloma') {   // calle.js: la bandada
      if (!ACH.animales3d) return null; var fl = who.st === 'vuela' && !(who.re > 0), cae = fl && who.meta ? 1 : 0, tt = ((G && G.clock) || 0) + who.f;
      return ACH.animales3d.ave('paloma', ent(D.x, D.y, zg + (fl ? who.z : 0), who.a), { posada: !fl, flap: fl ? Math.sin(tt * (cae ? 34 : 44)) * (cae ? 0.55 : 0.85) + 0.15 : 0, plan: 0, pitch: fl ? (cae ? -0.35 : -0.12) : 0, paso: !fl && who.acc === 'anda' ? who.paso : null, pica: fl ? 0 : who.pica, mira: !fl && who.acc === 'mira' ? Math.sin(tt * 1.7) * 0.9 : 0 });
    }
    if (kind === 'perro' || kind === 'gato') {
      px.look3 = m.look; px.state = m.anim === 'sit' ? 'sit' : m.anim === 'lie' ? 'lie' : (m.anim === 'bark' ? 'bark' : ''); px.moving = stOf(px).spd > 4;
      if (typeof m.yaw === 'number') px.face = Math.cos(m.yaw) < 0 ? -1 : 1;
      return kind === 'gato' ? catPose(px, G, dt, zg) : dogPose(px, G, dt, zg);
    }
    if (ACH.jefes3d && (kind === 'modelo' || ACH.jefes3d.P.on && ACH.jefes3d.T[m.key])) return ACH.jefes3d.pose(D, m, G, dt, zg, KJ);
    if (kind !== 'humano') return null;
    var L = null; try { L = C3.tagLook(m); } catch (e) { L = null; }
    if (!L) return null;
    var mdl = h3.build(h3.fromC3(L, L.key), 't|' + L.key); if (!mdl) return null;
    if (!mdl.counted) { mdl.counted = 1; STATS.chars++; }
    var rig = mdl.rig, s = stOf(px), q = Q(), now = (G && G.clock) || 0, p = G && G.player, seed = (hsh(Math.round(D.x), Math.round(D.y)) * 10) || 0;
    var want;
    if (typeof m.yaw === 'number') want = m.yaw;
    else if (typeof m.face === 'number') want = m.face < 0 ? Math.PI : 0;
    else if (p && !m.zombie && (p.x - D.x) * (p.x - D.x) + (p.y - D.y) * (p.y - D.y) < 70 * 70) want = Math.atan2(p.y - D.y, p.x - D.x);
    var gs = s.gs || (s.gs = 1 + Math.random() * 40);
    if (rig.v2 && !m.zombie && !(m.dead > 0) && typeof m.yaw !== 'number' && m.pasea !== false && (!m.anim || m.anim === 'idle' || m.anim === 'talk') && kind === 'humano') pasea(px, s, D, p, now, gs, dt);
    var ox = s.lx, oy = s.ly;
    s.gk = 6; track(px, s, dt, s.spd > 6 ? undefined : want);
    s.ph = (s.ph || 0) + Math.hypot(D.x - ox, D.y - oy) / Math.max(4, rig.H * 0.42) * Math.PI;
    var anim = m.anim || 'idle', mv = s.spd > 6, t = now + seed, k, AN = rig.v2 && !m.zombie ? ACH.andar : null, gst = null;
    if (AN && mv && anim !== 'sit' && anim !== 'lie') { var gn = paso(s, 1); AN.gait(q, gn.u, gn.v, rig, null); q.pv += gn.rel * 0.8; peso(q, s, 1); }
    else if (AN && anim !== 'sit' && anim !== 'lie') { gst = AN.gesture(q, rig, now, gs, { hands: anim === 'idle' && !m.manos }); }
    else if (mv && anim !== 'sit' && anim !== 'lie') walkQ(q, s.ph, m.zombie ? [0.45, 0.12] : [P.walkLeg, P.walkArm], false);
    else { q.bob = Math.sin(t * 2.1) * 0.15; q.aR[0] = Math.sin(t * 1.3) * 0.05; q.aL[0] = -q.aR[0]; q.hy = Math.sin(t * 0.4) * 0.25; }
    switch (anim) {
      case 'talk': if (!AN) { k = Math.sin(t * 3.1); q.aR = [0.45 + 0.25 * k, 0.15]; q.eR = 1.25 + 0.3 * k; q.aL = [0.3 - 0.15 * k, 0.12]; q.eL = 1.0; q.hp = 0.05 * Math.sin(t * 5); break; }
        habla(q, rig, AN, now, gs); break;
      case 'wave': q.aR = [2.5, 0.55 + 0.35 * Math.sin(t * 9)]; q.eR = 0.6; break;
      case 'cheer': q.aR = [2.8, 0.25 + 0.2 * Math.sin(t * 7)]; q.aL = [2.8, 0.25 - 0.2 * Math.sin(t * 7)]; q.eR = q.eL = 0.3; q.bob = Math.abs(Math.sin(t * 7)) * 1.2; break;
      case 'point': q.aR = [1.5, 0.05]; q.eR = 0.05; break;
      case 'play': q.aR = [0.9, -0.35]; q.eR = 1.5 + 0.2 * Math.sin(t * 12); q.aL = [1.05, 0.3]; q.eL = 1.35; q.hp = 0.15; break;
      case 'dance': q.twist = Math.sin(t * 4) * 0.35; q.bob = Math.abs(Math.sin(t * 8)) * 1.1; q.aR = [1.2 + Math.sin(t * 4), 0.4]; q.aL = [1.2 - Math.sin(t * 4), 0.4]; q.eR = q.eL = 1.2; q.lR = Math.max(0, Math.sin(t * 4)) * 0.5; q.lL = Math.max(0, -Math.sin(t * 4)) * 0.5; break;
      case 'work': case 'cook': case 'sell': k = Math.sin(t * 4.5); q.aR = [0.85 + 0.15 * k, -0.1]; q.aL = [0.8 - 0.1 * k, -0.1]; q.eR = q.eL = 1.25; q.lean = 0.1; q.hp = 0.2; break;
      case 'sweep': k = Math.sin(t * 3); q.aR = [0.75, -0.25]; q.aL = [0.95, -0.2]; q.eR = 0.8; q.eL = 1.1; q.twist = k * 0.3; q.lean = 0.12; break;
      case 'carry': q.aR = [1.15, 0.1]; q.aL = [1.15, 0.1]; q.eR = q.eL = 1.0; break;
      case 'drink': case 'phone': q.aR = [0.55, 0.35]; q.eR = 2.3; q.hr = 0.1; break;
      case 'fight': k = Math.sin(t * 7); q.aR = [1.4 + 0.3 * Math.max(0, k), -0.1]; q.eR = 1.6 - 1.4 * Math.max(0, k); q.aL = [1.4 + 0.3 * Math.max(0, -k), -0.1]; q.eL = 1.6 - 1.4 * Math.max(0, -k); q.lean = 0.12; break;
      case 'cower': q.lean = 0.55; q.aR = [2.5, 0.3]; q.aL = [2.5, 0.3]; q.eR = q.eL = 2.0; q.hip = rig.hipZ * 0.8; q.lR = q.lL = 0.6; q.hp = 0.4; break;
      case 'sit': q.hip = (m.seatZ !== undefined ? m.seatZ : rig.hipZ * 0.5) + rig.s * 0.02; q.lR = q.lL = 1.5; q.kR = q.kL = 1.5; q.aR = [0.5, 0.1]; q.aL = [0.5, 0.1]; q.eR = q.eL = 0.9; q.bob = 0; break;
      case 'lie': q.root = mMul(mT(0, 0, rig.s * 0.12), mRy(-Math.PI / 2)); q.bob = 0; break;
      case 'zombie': q.aR[0] += P.zReach; q.aL[0] += P.zReach; q.lean += 0.1; q.hp = 0.12; break;
    }
    if (m.zombie && anim !== 'zombie') { q.aR[0] += P.zReach * 0.9; q.aL[0] += P.zReach * 0.9; q.lean += 0.08; }
    if (m.dead > 0) { var fe = clamp(m.dead, 0, 1); q.root = mMul(mT(-fe * 1.5, 0, fe * 2.4), mRy(-fe * Math.PI / 2)); q.aR = [0.4 + fe * 2.2, 0.5]; q.aL = [0.4 + fe * 2, 0.6]; q.bob = 0; q.hip = null; }
    q.jaw = m.zombie ? groanJaw(now, seed) + (m.dead > 0 ? 0.1 : 0) : anim === 'talk' || anim === 'sell' ? talkJaw(t) : anim === 'cheer' ? 0.16 + 0.06 * Math.sin(t * 7) : 0;
    q.mira = m.zombie ? (p ? { x: p.x, y: p.y, z: zg + 24 } : null) : vista(now, seed, p && !(m.dead > 0) && Math.hypot(p.x - D.x, p.y - D.y) < 120 ? p : null, zg + 24);
    q.ceja = m.dead > 0 ? 0 : m.zombie ? -0.3 : anim === 'cower' ? 1 : anim === 'cheer' ? 0.8 : anim === 'fight' ? -0.8 : anim === 'talk' || anim === 'sell' ? 0.35 + 0.6 * Math.max(0, Math.sin(t * 2.3) * Math.sin(t * 0.9 + 1)) : 0.25 * Math.max(0, Math.sin(t * 0.7));
    // te sigue con la cabeza: el vecino que está ocupado (o mira a otro lado) gira la cara hacia Alexander si lo tiene cerca y no a la espalda
    if (!m.zombie && !(m.dead > 0) && anim !== 'lie' && anim !== 'cower' && p) {
      var gx = p.x - D.x, gy = p.y - D.y, gd = Math.hypot(gx, gy), ga = Math.atan2(gy, gx) - s.ang - q.twist, ok; while (ga > Math.PI) ga -= 2 * Math.PI; while (ga < -Math.PI) ga += 2 * Math.PI;
      ok = gd > 6 && gd < 110 && Math.abs(ga) < 1.9; s.mira = (s.mira || 0) + ((ok ? clamp(ga, -1.05, 1.05) : 0) - (s.mira || 0)) * (1 - Math.exp(-(dt || 0) * 4)); q.hy = q.hy * (ok ? 0.3 : 1) + s.mira; if (ok) q.hp += 0.04;
    }
    q.lid = m.dead > 0.3 || anim === 'lie' ? 1 : m.dead > 0 ? 0.5 : anim === 'cower' ? Math.max(0.75, blink(now, seed)) : blink(now, seed);
    if (AN && anim !== 'lie') { if (gst && gst.jaw) { q.jaw = Math.max(q.jaw, gst.jaw); q.lid = Math.max(q.lid, gst.lid); } q.far = p && (p.x - D.x) * (p.x - D.x) + (p.y - D.y) * (p.y - D.y) > 36100; AN.settle(s, codos(q), anim + (mv ? 'm' : ''), dt, 0.35, rig); }
    var out = matsOf(rig, s), E = ent(px.x, px.y, zg + (m.z || 0), s.ang, m.scale || 1);
    var Hn = humanMats(rig, E, q, out); if (m.cara) who.cara = faceAt(rig, Hn.Mh);
    return { mesh: mdl.mesh, mats: out, nb: 11, atts: [], x: px.x, y: px.y, alpha: m.alpha === undefined ? 1 : m.alpha, flash: m.hurt ? 0.5 : (m.flash || 0), tint: null, ang: s.ang, shadow: !(m.dead > 0.5), h: rig.H * (m.scale || 1), zom: !!m.zombie };
  }
  // cadáveres 3D: los muertos se tumban con zombiePose; render.js deja de pintarlos en el suelo mientras esto esté prendido
  function corpses() { return !!P.on; }

  var API = {
    P: P, FL: FL, STATS: STATS,
    alexPose: function (p, G, dt, zg, fa) { if (!P.on) return null; try { return alexPose(p, G, dt, zg, fa); } catch (e) { warn('alex', e); return null; } },
    zombiePose: function (z, G, dt, zg) { if (!P.on) return null; try { return zombiePose(z, G, dt, zg); } catch (e) { warn('zombie.' + (z && z.type), e); return null; } },
    dogPose: function (d, G, dt, zg) { if (!P.on) return null; try { return dogPose(d, G, dt, zg); } catch (e) { warn('dog', e); return null; } },
    catPose: function (c, G, dt, zg) { if (!P.on) return null; try { return catPose(c, G, dt, zg); } catch (e) { warn('cat', e); return null; } },
    birdPose: function (b, G, dt, zg, kind) { if (!P.on) return null; try { return birdPose(b, G, dt, zg, kind); } catch (e) { warn('bird', e); return null; } },
    prop: prop, loose: function (e, G, dt, draw, fr, zg) { try { return loose(e, G, dt, draw, fr, zg); } catch (er) { warn('loose', er); return null; } },
    prewarm: function (G) { var a = (G && G.zombies) || [], i; if (ACH.gente3d) ACH.gente3d.warm(function () { for (i = 0; i < a.length; i++) if (!a[i].soc && a[i].state !== 'muerto') { try { zombieModel(a[i]); } catch (e) { /* nada */ } } }); },   // pide de una vez a todos los del nivel
    corpses: corpses, inflate: inflate, guitarFor: guitarFor, heldMesh: heldMesh, heldGrip: heldGrip,   // las manos de agreste.js
    titinaVM: function (E, flap) { var m = birdModel('titina'); return m ? { mesh: m.mesh, mats: birdMats(E, 1, flap || 0, true) } : null; },
    dropMesh: null,   // lo pone iso3d.js (suelta el búfer de GL de una malla)
    refresh: function () { VER++; CH = {}; },   // el aspecto de Alexander cambió: se rearman los muñecos
    stats: function () { var o = {}; for (var k in STATS) o[k] = STATS[k]; o.ver = VER; o.looseCache = LCn.length; return o; }
  };
  API.kindOf = propKind;   // pruebas: qué familia le toca a cada mueble
  ACH.modelos3d = API;
  // aspecto.js recolorea los sprites en su lugar: cuando cambia, se rearma todo lo que sale de ellos
  (function hookAspecto(n) {
    var A = ACH.aspecto;
    if (A && typeof A.on === 'function') { try { A.on(function () { API.refresh(); }); } catch (e) { /* nada */ } return; }
    if (n > 0) setTimeout(function () { hookAspecto(n - 1); }, 500);
  })(20);
})();
