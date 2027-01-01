/* ACHORADO — js/engine/interiores3d.js: los lugares techados, por dentro (ACH.interiores3d, INTERIORES.md).
 * La taberna, los mercados, el centro comercial, la clínica, la peña y el lobby se dibujan de arriba, sin techo: en primera persona
 * uno estaba parado en un bar con el cielo encima. Aquí, del mapa de tiles, salen sus paredes de piso a techo, los dinteles de las
 * puertas, el techo con sus vigas y los focos. Solo en primera persona (agreste.js): la vista 3D sigue viendo desde arriba.
 *   · adentro no llega el cielo: la luz del ambiente baja (u_in, `adentro` en el sombreador) y el sol solo entra por las puertas;
 *   · cada foco tiene su suerte: la mayoría muertos, alguno firme, alguno que titila. La Negrura y el apagón se los llevan todos;
 *   · el techo va también en el mapa de sombras, así el sol entra en rayos por los vanos (optica.js «luz en el aire»).
 * No cambia nada del juego: las paredes están donde ya había tiles sólidos. ?interiores=0 lo apaga.
 * API: mesh(info) → {data, n, lamps, rects} · near(x, y) · P */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var P = { on: true, amb: 0.17, step: 6, far: 620, k: 1.0 };
  try { if (/[?&]interiores=0\b/.test(location.search)) P.on = false; } catch (e) { /* sin location */ }
  // por nivel: paredes (tiles sólidos) y salas: tiles → [alto en px, estilo]. Estilos: 0 madera (taberna, peña), 1 calamina (mercado), 2 cielo raso (centro comercial, clínica), 3 lobby
  var NIV = {
    pueblolibre: { w: 'I', s: { s: [66, 0], k: [66, 0], B: [88, 0] } },
    jesusmaria: { w: 'U', s: { M: [104, 1] } },
    loreto: { w: 'U', s: { M: [104, 1] } },
    lince: { w: 'IU', s: { C: [78, 2], K: [78, 2], N: [66, 2], M: [104, 1] } },
    sanfelipe: { w: 'X', s: { k: [60, 2] } },
    sanisidro: { w: 'I', s: { m: [110, 3], e: [110, 3] } },
    galeon: { llena: 1, w: 'Iu', s: { B: [47, 4], D: [47, 4] } },
    barranco: { w: 'W', s: { P: [92, 0], T: [92, 0], D: [92, 0] } }
  };
  var VANO = 40;   // alto de las puertas
  function hash(a, b) { var h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

  /* Vértice (32 bytes, como las mallas del mundo para el mapa de sombras): x y z · u v · pieza · altura · semilla
     pieza = estilo × 10 + 0 pared, 1 techo, 2 pared de afuera, 3 foco, 4 viga, 5 dintel */
  function mesh(info) {
    var W = info.W, L = W && NIV[W.id]; if (!P.on || !L || !W.tileAt) return null;
    var T = W.T || 16, C = W.COLS, R = W.ROWS, a = [], lamps = [], H = new Float32Array(C * R), E = new Uint8Array(C * R), r, c, any = false;
    function at(c, r) { return c < 0 || r < 0 || c >= C || r >= R ? null : W.tileAt(c, r); }
    function wall(c, r) { var t = at(c, r); return t !== null && L.w.indexOf(t) >= 0 && W.isSolidTile(c, r); }
    for (r = 0; r < R; r++) for (c = 0; c < C; c++) { var s = L.s[W.tileAt(c, r)]; if (s) { H[r * C + c] = s[0]; E[r * C + c] = s[1]; any = true; } }
    if (!any) return null;
    // los puestos de adentro (lotes rodeados de sala) también van bajo techo
    (W.LOTS || []).forEach(function (f) {
      var best = 0, es = 0, n = 0, m = 0, k; if (f.walk) return;
      for (k = f.c0; k <= f.c1; k++) [f.r0 - 1, f.r1 + 1].forEach(function (rr) { var i = rr * C + k; m++; if (rr >= 0 && rr < R && (H[i] || wall(k, rr))) { n++; if (H[i] > best) { best = H[i]; es = E[i]; } } });
      if (best && n > m * 0.55) for (r = f.r0; r <= f.r1; r++) for (k = f.c0; k <= f.c1; k++) { var i = r * C + k; if (r >= 0 && r < R && k >= 0 && k < C && !H[i]) { H[i] = best; E[i] = es + 100; } }
    });
    function hAt(c, r) { return c < 0 || r < 0 || c >= C || r >= R ? 0 : H[r * C + c]; }
    function es(c, r) { return E[r * C + c] % 100; }
    // edificios que se entran y tienen cuerpo propio (W.casas, casasBuild de iso3d.js): de afuera se ve ese, con su fachada y su techo; lo de
    // aquí va METE px más adentro, para que las dos paredes no peleen por el mismo plano
    var METE = 0.7, KS = W.casas || []; function enCasa(c, r) { for (var i = 0; i < KS.length; i++) { var k = KS[i]; if (c >= k.c0 && c <= k.c1 && r >= k.r0 && r <= k.r1) return true; } return false; }
    var zB = 0;
    function gz(x, y) { return info.hAt ? info.hAt(x, y) : 0; }
    function v(x, y, z, u, w, m, h, q) { a.push(x, y, z, u, w, m, h, q); }
    function quad(p, q, z0, z1, m, h, sd) {   // pared entre los puntos p y q
      var l = Math.hypot(q[0] - p[0], q[1] - p[1]), u0 = Math.abs(q[0] - p[0]) > 0.1 ? p[0] : p[1], u1 = u0 + (Math.abs(q[0] - p[0]) > 0.1 ? q[0] - p[0] : q[1] - p[1]) * (l > 0 ? 1 : 0);
      var w0 = z0 - zB, w1 = z1 - zB;   // altura sobre el piso de esa celda
      v(p[0], p[1], z0, u0, w0, m, h, sd); v(q[0], q[1], z0, u1, w0, m, h, sd); v(q[0], q[1], z1, u1, w1, m, h, sd);
      v(p[0], p[1], z0, u0, w0, m, h, sd); v(q[0], q[1], z1, u1, w1, m, h, sd); v(p[0], p[1], z1, u0, w1, m, h, sd);
    }
    function flat(x0, y0, x1, y1, z, m, h, sd) { v(x0, y0, z, x0, y0, m, h, sd); v(x1, y0, z, x1, y0, m, h, sd); v(x1, y1, z, x1, y1, m, h, sd); v(x0, y0, z, x0, y0, m, h, sd); v(x1, y1, z, x1, y1, m, h, sd); v(x0, y1, z, x0, y1, m, h, sd); }
    function box(x0, y0, x1, y1, z0, z1, m, h, sd) { quad([x0, y0], [x1, y0], z0, z1, m, h, sd); quad([x0, y1], [x1, y1], z0, z1, m, h, sd); quad([x0, y0], [x0, y1], z0, z1, m, h, sd); quad([x1, y0], [x1, y1], z0, z1, m, h, sd); flat(x0, y0, x1, y1, z0, m, h, sd); }
    // las puertas que dan afuera: por ahí entra la claridad del día (agreste.js las usa de focos fríos)
    var vanos = [];
    function vano(x, y, dx, dy, z) { for (var i = 0; i < vanos.length; i++) { var q = vanos[i]; if (q.dx === dx && q.dy === dy && Math.hypot(q.x1 - x, q.y1 - y) <= T * 1.5) { q.x1 = x; q.y1 = y; q.n++; q.x = (q.x0 + x) / 2 + dx * 6; q.y = (q.y0 + y) / 2 + dy * 6; return; } } vanos.push({ x: x + dx * 6, y: y + dy * 6, x0: x, y0: y, x1: x, y1: y, dx: dx, dy: dy, n: 1, z: z }); }
    if (L.llena) for (r = 0; r < R; r++) for (c = 1; c < C - 2; c++) {   // la escotilla parte la fila: el techo sigue por encima
      if (H[r * C + c] || wall(c, r) || !hAt(c - 1, r)) continue; var cf = c; while (cf < C && cf < c + 4 && !hAt(cf, r) && !wall(cf, r)) cf++;
      if (hAt(cf, r)) for (var cg = c; cg < cf; cg++) { H[r * C + cg] = hAt(c - 1, r); E[r * C + cg] = E[r * C + c - 1]; }
    }
    var D4 = [[0, -1, 0, 0, 1, 0], [0, 1, 0, 1, 1, 1], [-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1]];   // vecino · los dos extremos de ese borde
    for (r = 0; r < R; r++) for (c = 0; c < C; c++) {
      var i0 = r * C + c, x = c * T, y = r * T, h, st, j, d, n, z0;
      if (H[i0]) {
        h = H[i0]; st = es(c, r); z0 = zB = gz(x + T / 2, y + T / 2);
        // techo: por tramos de igual alto en la fila
        if (!hAt(c - 1, r) || hAt(c - 1, r) !== h || es(c - 1, r) !== st) { var c2 = c; while (c2 + 1 < C && hAt(c2 + 1, r) === h && es(c2 + 1, r) === st) c2++; flat(x, y, (c2 + 1) * T, y + T, z0 + h, st * 10 + 1, h, 0); }
        for (j = 0; j < 4; j++) {
          d = D4[j]; n = hAt(c + d[0], r + d[1]); var me = j ? me : enCasa(c, r) ? METE : 0, nx = c + d[0], nr = r + d[1], pA = [x + d[2] * T - d[0] * me, y + d[3] * T - d[1] * me], pB = [x + d[4] * T - d[0] * me, y + d[5] * T - d[1] * me];
          if (n) { if (n < h - 1) quad(pA, pB, z0 + n, z0 + h, st * 10 + 5, h, 0); continue; }   // de una sala alta a una baja
          if (wall(nx, nr)) { quad(pA, pB, z0, z0 + h, st * 10, h, 0); continue; }
          if (E[i0] >= 100) continue;
          if (W.isSolidTile(nx, nr)) { var lt = W.tileAt(nx, nr); if (lt !== null) quad(pA, pB, z0 + (lt === 'L' ? VANO : 0), z0 + h, st * 10, h, 0); }   // colinda con un edificio de afuera
          else { quad(pA, pB, z0 + VANO, z0 + h, st * 10 + 5, h, 0); vano((pA[0] + pB[0]) / 2, (pA[1] + pB[1]) / 2, d[0], d[1], z0); }   // puerta: dintel
        }
      } else if (wall(c, r) && !enCasa(c, r)) {   // la cara de afuera de las paredes (se ve desde la calle y el patio)
        h = 0; st = 0; for (j = -1; j <= 1; j++) for (d = -1; d <= 1; d++) if (hAt(c + d, r + j) > h) { h = hAt(c + d, r + j); st = es(c + d, r + j); }
        if (!h) continue; z0 = zB = gz(x + T / 2, y + T / 2); flat(x, y, x + T, y + T, z0 + h, st * 10 + 1, h, 0);
        for (j = 0; j < 4; j++) { d = D4[j]; if (hAt(c + d[0], r + d[1]) || wall(c + d[0], r + d[1])) continue; var g2 = Math.min(z0, gz((c + d[0] + 0.5) * T, (r + d[1] + 0.5) * T)); quad([x + d[2] * T, y + d[3] * T], [x + d[4] * T, y + d[5] * T], g2 - 2, z0 + h + 7, st * 10 + 2, h, 0); }
      }
    }
    // vigas y focos
    var BW = [3.2, 2.2, 0, 0, 2.6], ev = [4, 5, 0, 0, 3];
    for (r = 0; r < R; r++) for (c = 0; c < C; c++) {
      var k0 = r * C + c; h = H[k0]; if (!h) continue; st = es(c, r); x = c * T; y = r * T; z0 = zB = gz(x + 8, y + 8);
      if (ev[st] && c % ev[st] === 0 && (hAt(c, r - 1) !== h)) { var r2 = r; while (r2 + 1 < R && hAt(c, r2 + 1) === h) r2++; box(x - BW[st], y, x + BW[st], (r2 + 1) * T, z0 + h - (st === 4 ? 5 : st ? 6 : 7), z0 + h, st * 10 + 4, h, hash(c, r)); }
      if (E[k0] >= 100 || c % P.step !== 2 || r % P.step !== (st === 1 ? 3 : 2)) continue;
      var q = hash(c * 7 + 3, r * 13 + 5), est = q < 0.46 ? 0 : q < 0.68 ? 2 : 1, lx = x + 8, ly = y + 8, lz = z0 + h - (st === 0 ? 20 : st === 4 ? 11 : st === 1 ? 16 : 1.5), m = st * 10 + 3, n0 = a.length / 8;   // 0 muerto, 1 firme, 2 titila
      if (st === 0 || st === 4) { box(lx - 0.15, ly - 0.15, lx + 0.15, ly + 0.15, lz + 2, z0 + h, 4, h, 0); n0 = a.length / 8; box(lx - 1.1, ly - 1.1, lx + 1.1, ly + 1.1, lz - 1, lz + 2, m, h, q); flat(lx - 1.1, ly - 1.1, lx + 1.1, ly + 1.1, lz + 2, m, h, q); }
      else if (st === 1) { box(lx - 9, ly - 0.2, lx - 8.7, ly + 0.2, lz + 1.5, z0 + h, 14, h, 0); box(lx + 8.7, ly - 0.2, lx + 9, ly + 0.2, lz + 1.5, z0 + h, 14, h, 0); n0 = a.length / 8; box(lx - 11, ly - 1.2, lx + 11, ly + 1.2, lz - 1, lz + 1.5, m, h, q); }
      else flat(lx - (st === 2 ? 12 : 7), ly - (st === 2 ? 5 : 7), lx + (st === 2 ? 12 : 7), ly + (st === 2 ? 5 : 7), lz, m, h, q);
      lamps.push({ x: lx, y: ly, z: lz, zg: z0, st: st, e: est, q: q, a: n0, n: a.length / 8 - n0, col: st === 0 || st === 4 ? [1.0, 0.62, 0.28] : st === 1 ? [0.82, 0.95, 0.80] : st === 2 ? [0.80, 0.92, 1.0] : [1.0, 0.86, 0.62] });
    }
    return { data: new Float32Array(a), n: a.length / 8, lamps: lamps, vanos: vanos, rects: rects(W, H, C, R, T, gz), techo: function (c, r) { return hAt(c, r) > 0; } };
  }
  // los rectángulos para «adentro» (sombreador): por zona unida, su caja; las zonas en L se parten por filas de igual ancho
  function rects(W, H, C, R, T, gz) {
    var out = [], open = [];
    for (var r = 0; r <= R; r++) {
      var runs = [], c = 0;
      if (r < R) while (c < C) { if (H[r * C + c]) { var c1 = c, g = 0, last = c; while (c1 + 1 < C && g < 2) { c1++; if (H[r * C + c1]) { last = c1; g = 0; } else g++; } runs.push([c, last]); c = last + 2; } else c++; }
      var next = [];
      open.forEach(function (o) { var hit = runs.find(function (q) { return !q.u && Math.abs(q[0] - o.c0) <= 1 && Math.abs(q[1] - o.c1) <= 1; }); if (hit) { hit.u = 1; o.r1 = r; next.push(o); } else if (o.gap < 1) { o.gap++; next.push(o); } else out.push(o); });
      runs.forEach(function (q) { if (!q.u && q[1] - q[0] > 1) next.push({ c0: q[0], c1: q[1], r0: r, r1: r, gap: 0 }); });
      open = next;
    }
    open.forEach(function (o) { out.push(o); });
    out = out.filter(function (o) { return o.r1 - o.r0 >= 1; }).map(function (o) {   // las puertas dan a la calle o a otra sala: junto a otra sala no se aclara
      var h = 0; for (var c = o.c0; c <= o.c1; c++) h = Math.max(h, H[o.r0 * C + c]); var m = (o.r0 + o.r1) >> 1;
      return { x0: o.c0 * T, y0: o.r0 * T, x1: (o.c1 + 1) * T, y1: (o.r1 + 1) * T, z: gz((o.c0 + o.c1) / 2 * T, m * T) + h };
    });
    return out;
  }
  // ¿qué tan adentro está este punto? (0 afuera … 1)
  function inside(M, x, y) { if (!M) return 0; var k = 0; for (var i = 0; i < M.rects.length; i++) { var q = M.rects[i], d = Math.min(x - q.x0, q.x1 - x, y - q.y0, q.y1 - y); k = Math.max(k, Math.min(1, Math.max(0, d / 20))); } return k; }
  function near4(M, x, y) { return M.rects.slice().sort(function (a, b) { return dR(a, x, y) - dR(b, x, y); }).slice(0, 4); }
  function dR(q, x, y) { return Math.hypot(Math.max(q.x0 - x, 0, x - q.x1), Math.max(q.y0 - y, 0, y - q.y1)); }
  // brillo de un foco ahora: 0 muerto … 1
  function glow(l, t) {
    if (!l.e) return 0; var k = 1;
    if (l.e === 2) { var s = Math.floor(t * 14 + l.q * 90), b = hash(s, Math.floor(l.q * 9999)), g = hash(Math.floor(t * 0.7 + l.q * 30), 71); k = g < 0.35 ? (b < 0.5 ? 0.04 : 0.8) : g < 0.5 ? 0.03 : 0.92 + 0.08 * b; }
    else k = 0.94 + 0.06 * Math.sin(t * 90 + l.q * 50);
    return k * (ACH.terror ? ACH.terror.lampMul(l) : 1) * (ACH.terror && ACH.terror.S && ACH.terror.S.negK ? 1 - ACH.terror.S.negK : 1);
  }

  /* ---------------- el sombreador ---------------- */
  var IN_FN =   // se suma a COMMON (agreste.js): cuánto de este punto está bajo techo
    'uniform vec4 u_in[4]; uniform float u_inZ[4]; uniform float u_inK; float g_am = 1.0;\n' +
    'float adentro(vec3 p) { float k = 0.0; for (int i = 0; i < 4; i++) { if (u_inZ[i] < 1.0) continue; vec4 r = u_in[i]; float d = min(min(p.x - r.x, r.z - p.x), min(p.y - r.y, r.w - p.y)); k = max(k, smoothstep(-2.5, 1.0, d) * step(p.z, u_inZ[i] + 1.0)); } return k * u_inK; }\n';
  var VS = 'attribute vec3 a_pos; attribute vec2 a_uv; attribute float a_m; attribute float a_h; attribute float a_q; uniform mat4 u_mvp; varying vec3 v_p; varying vec2 v_uv; varying float v_m; varying float v_h; varying float v_q;\n' +
    'void main() { v_p = a_pos; v_uv = a_uv; v_m = a_m; v_h = a_h; v_q = a_q; gl_Position = u_mvp * vec4(a_pos, 1.0); }\n';
  function fs(X, common, lamps) {
    return X.HEAD + ACH.optica.defs(X.gl) + X.LIGHT_FN + common + lamps +
      'varying vec3 v_p; varying vec2 v_uv; varying float v_m; varying float v_h; varying float v_q; uniform float u_lv; uniform vec3 u_lc; uniform sampler2D u_mC; uniform sampler2D u_mP; uniform sampler2D u_mB;\n' +
      'void main() {\n' +
      '  float m = floor(v_m + 0.5), st = floor(m / 10.0), pz = m - st * 10.0; vec3 V = normalize(u_eye - v_p), gn = normalize(cross(dFdx(v_p), dFdy(v_p))); if (dot(gn, V) < 0.0) gn = -gn;\n' +
      '  if (pz > 2.5 && pz < 3.5) { vec3 off = vec3(0.10, 0.10, 0.09) * (u_skyA * 0.12 + 0.02); gl_FragColor = OUT(aired(off + u_lc * u_lv * 3.2, v_p), 1.0); return; }\n' +
      '  float ext = step(1.5, pz) * step(pz, 2.5); g_am = ext > 0.5 ? 1.0 : mix(1.0, ' + P.amb.toFixed(3) + ', adentro(v_p + gn * 3.0 + vec3(0.0, 0.0, -2.0)));\n' +
      '  float h = v_uv.y, H = v_h, zr = v_p.z, big = vp(v_p.xy * 0.02 + v_p.z * 0.017), md = vp(v_uv * 0.13), ro = 0.85; vec3 c, n = gn; vec4 pl = texture2D(u_mP, v_uv / 46.0), cn = texture2D(u_mC, v_uv / 60.0); float g = pl.b * 2.0, cg = cn.b * 2.2;\n' +
      '  vec2 rl = pl.xy * 2.0 - 1.0;\n' +
      '  if (pz < 0.5 || pz > 4.5 || ext > 0.5) {\n' +   // paredes y dinteles
      '    vec3 up = st > 3.5 ? vec3(0.23, 0.145, 0.085) : st < 0.5 ? vec3(0.62, 0.50, 0.32) : st < 1.5 ? vec3(0.56, 0.60, 0.55) : st < 2.5 ? vec3(0.64, 0.64, 0.60) : vec3(0.42, 0.38, 0.33), lo = st > 3.5 ? vec3(0.19, 0.12, 0.07) : st < 0.5 ? vec3(0.27, 0.15, 0.09) : st < 1.5 ? vec3(0.20, 0.34, 0.33) : st < 2.5 ? vec3(0.34, 0.42, 0.46) : vec3(0.17, 0.15, 0.14);\n' +
      '    float zo = st < 0.5 ? 19.0 : st < 1.5 ? 26.0 : st < 2.5 ? 16.0 : 200.0, kz = 1.0 - step(zo, h); c = mix(up, lo, kz * (1.0 - step(4.5, pz)));\n' +
      '    if (kz > 0.5 && st < 0.5) { float tb = fract(v_uv.x / 5.0); c *= 0.75 + 0.35 * smoothstep(0.0, 0.06, tb) * smoothstep(1.0, 0.94, tb); ro = 0.45; }\n' +   // zócalo de tablas
      '    if (kz > 0.5 && st > 0.5 && st < 2.5) { vec2 tl = fract(v_uv / 5.0); float jt = smoothstep(0.0, 0.05, tl.x) * smoothstep(0.0, 0.05, tl.y); c *= mix(0.45, 1.0, jt) * (0.88 + 0.24 * h1(floor(v_uv / 5.0))); ro = mix(0.9, 0.16, jt); rl *= 0.3; if (h1(floor(v_uv / 5.0) + 9.0) > 0.93) { c = vec3(0.30, 0.28, 0.25) * cg; ro = 0.95; } }\n' +   // mayólica, con piezas caídas
      '    if (st > 3.5) { float tb = h / 5.2, f = fract(tb); c *= (0.66 + 0.6 * h1(vec2(floor(tb), floor(v_uv.x / 61.0 + 0.37 * floor(tb))))) * (0.7 + 0.55 * vp(vec2(v_uv.x * 0.07, v_uv.y * 1.5))) * smoothstep(0.0, 0.08, f) * smoothstep(1.0, 0.94, f); ro = 0.6; }\n' +   // tablazón del casco
      '    else if (st > 2.5) { vec2 tl = fract(v_uv / vec2(34.0, 27.0)); vec2 vq = v_uv * mat2(0.8, 0.6, -0.6, 0.8); float vet = abs(vp(vq * vec2(0.016, 0.055) + vec2(0.7 * vp(v_uv * 0.09), 0.5 * vp(v_uv * 0.23))) - 0.5); c *= (0.80 + 0.55 * smoothstep(0.022, 0.0, vet) * vp(v_uv * 0.05 + 4.0) + 0.3 * vp(vq * vec2(0.03, 0.10))) * smoothstep(0.0, 0.014, min(tl.x, tl.y)); ro = 0.14; rl *= 0.15; }\n' +   // mármol oscuro con vetas
      '    c = mix(c, vec3(0.40, 0.19, 0.12) * (0.7 + 0.6 * texture2D(u_mB, v_uv / 40.0).b), (st < 2.5 && (ext > 0.5 || (st < 1.5 && kz < 0.5)) ? 1.0 : 0.0) * smoothstep(0.66, 0.74, 0.55 * vp(v_uv * 0.035 + 3.0) + 0.45 * vp(v_uv * 0.16)) * 0.9);\n' +   // tarrajeo caído
      '    float chor = smoothstep(0.52, 0.85, vp(vec2(v_uv.x * 0.34, v_uv.y * 0.03 + 2.0))) * smoothstep(0.1, 1.0, h / max(H, 1.0)), hum = smoothstep(14.0, 0.0, h) * (0.4 + 0.6 * md);\n' +
      '    c *= g * (1.0 - 0.55 * chor) * (1.0 - 0.45 * hum) * (0.78 + 0.34 * big);\n' +
      '    float mano = ext > 0.5 || (st > 2.5 && st < 3.5) ? 0.0 : smoothstep(0.80, 0.86, vp(v_uv * vec2(0.05, 0.09) + 21.0)) * smoothstep(8.0, 20.0, h) * smoothstep(46.0, 30.0, h) * smoothstep(0.35, 0.75, vp(v_uv * vec2(1.3, 0.16) + 5.0)); c = mix(c, vec3(0.11, 0.018, 0.012), mano * 0.85); ro = mix(ro, 0.35, mano);\n' +   // arrastres oscuros a la altura de la mano
      '  } else if (pz < 1.5) {\n' +   // techo
      '    if (st < 0.5 || st > 3.5) { float tb = (st > 3.5 ? v_uv.y : v_uv.x) / 6.5, f = fract(tb); c = vec3(0.24, 0.145, 0.085) * (0.7 + 0.55 * h1(vec2(floor(tb), 3.0))) * (0.72 + 0.5 * vp(st > 3.5 ? vec2(v_uv.y * 1.3, v_uv.x * 0.09) : vec2(v_uv.x * 1.3, v_uv.y * 0.09))) * smoothstep(0.0, 0.07, f) * smoothstep(1.0, 0.93, f); }\n' +   // tablas
      '    else if (st < 1.5) { float w = sin(v_uv.x * 1.5); c = vec3(0.34, 0.36, 0.35) * (0.72 + 0.28 * w); rl.x += cos(v_uv.x * 1.5) * 0.9; ro = 0.5; float ox = smoothstep(0.45, 0.75, 0.6 * vp(v_uv * 0.045) + 0.4 * vp(v_uv * vec2(0.5, 0.06))); c = mix(c, vec3(0.30, 0.13, 0.05) * (0.7 + 0.5 * md), ox); ro = mix(ro, 0.95, ox);\n' +
      '      vec2 tr = vec2(floor(v_uv.x / 80.0), floor(v_uv.y / 48.0)), tf = fract(v_uv / vec2(80.0, 48.0)); if (h1(tr) > 0.72 && tf.x > 0.36 && tf.x < 0.56) { gl_FragColor = OUT(aired(c * 0.3 + (u_skyA * 0.42 + u_sunC * 0.10) * vec3(0.75, 0.88, 0.72) * (0.45 + 0.55 * vp(v_uv * 0.3)), v_p), 1.0); return; } }\n' +   // calamina oxidada y planchas translúcidas
      '    else if (st < 2.5) { vec2 tl = fract(v_uv / vec2(20.0, 20.0)), ti = floor(v_uv / 20.0); float fr = smoothstep(0.0, 0.05, tl.x) * smoothstep(0.0, 0.05, tl.y), q = h1(ti + 4.0); c = mix(vec3(0.20), vec3(0.56, 0.55, 0.50) * (0.86 + 0.2 * h1(ti)), fr); if (q > 0.90 && fr > 0.5) c = vec3(0.012); c *= 1.0 - 0.62 * smoothstep(0.55, 0.8, vp(v_uv * 0.05 + 8.0)) * vec3(0.55, 0.75, 1.0); }\n' +   // baldosas de techo: manchas de agua, huecos negros
      '    else { vec2 tl = fract(v_uv / 48.0); float fr = smoothstep(0.0, 0.03, min(tl.x, tl.y)); c = mix(vec3(0.30, 0.22, 0.10), vec3(0.50, 0.47, 0.43), fr); }\n' +
      '    c *= cg * (0.7 + 0.4 * big);\n' +
      '  } else { c = (st < 0.5 || st > 3.5 ? vec3(0.20, 0.115, 0.065) * (0.7 + 0.6 * vp(vec2(v_uv.x * 0.9, v_uv.y * 0.9) + v_p.xy * vec2(0.9, 0.07))) : vec3(0.22, 0.20, 0.19) * (0.6 + 0.8 * vp(v_p.xy * 0.2 + v_p.z))) * cg; ro = 0.7; }\n' +
      '  vec3 t1 = abs(gn.z) > 0.6 ? vec3(1.0, 0.0, 0.0) : normalize(cross(vec3(0.0, 0.0, 1.0), gn)), t2 = cross(gn, t1); n = normalize(gn + (t1 * rl.x + t2 * rl.y) * 0.55);\n' +
      '  vec3 B = lin(c); float sh = shadowAt(v_p, gn) * (ext > 0.5 || (pz > 0.5 && pz < 1.5) ? 1.0 : smoothstep(H - 1.0, H - 9.0, h)), nl = max(dot(n, u_sunD), 0.0) * step(0.0, dot(gn, u_sunD)), nv = max(dot(n, V), 0.03), cor = mix(0.55, 1.0, smoothstep(0.0, 16.0, h)) * (pz < 0.5 ? mix(0.55, 1.0, smoothstep(0.0, 14.0, H - h)) : 1.0);\n' +
      '  vec3 lt = mix(u_gndA, u_skyA, 0.5 + 0.5 * n.z * (1.0 - step(g_am, 0.9))) * g_am * cor + u_sunC * nl * sh + lamps(v_p, n, 0.10) * cor + handLight(v_p, n, 0.0);\n' +
      '  vec3 F0 = vec3(0.04), o = B * lt + ggx(n, V, u_sunD, max(ro, 0.1), F0) * u_sunC * sh * step(0.0, dot(gn, u_sunD)) + envF(F0, ro, nv) * envMap(reflect(-V, n), ro) * cor * 0.7;\n' +
      '  vec3 hd; float hk = handK(v_p, hd); o += ggx(n, V, hd, max(ro, 0.12), F0) * u_flC.rgb * u_fl.w * hk;\n' +
      '  gl_FragColor = OUT(aired(o, v_p), 1.0);\n' +
      '}\n';
  }
  ACH.interiores3d = { P: P, NIV: NIV, mesh: mesh, inside: inside, near4: near4, glow: glow, IN_FN: IN_FN, VS: VS, fs: fs };
})();
