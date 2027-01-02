/* ACHORADO — js/engine/transito.js → ACH.transito (TRANSITO.md): carros que circulan y gente que camina.
   VIAS: las pistas de verdad de cada distrito, a mano (centro, ancho y veredas, en baldosas). Con eso se arma solo, de a pocos y una vez por
   distrito, el camino de cada carril (por la derecha) esquivando lo que hay tirado: trazo(). Donde no se pasa, la vía se parte en dos.
   Los carros siguen su carril con la mirada puesta un poco adelante (como quien maneja), doblan en los cruces, frenan por lo que tengan
   delante, tocan claxon y rodean lo que no se mueve. E junto a uno parado: el que maneja se baja corriendo y el carro es tuyo (coche.js).
   La gente va por las veredas, se para a conversar o a mirar el celular, corre de los zombies y de los balazos y salta si le echan el carro.
   Nadie de la calle muere: se caen, se paran y se van corriendo. Los zombies no los persiguen ni oyen a estos carros: la dificultad no cambia.
   De noche y en los apagones casi no hay gente. Salen y se van solo donde no se ve. Pausa ▸ OPCIONES ▸ CALLES: CON VIDA / POCA GENTE / VACÍAS.
   API: ACH.transito = { S, update(G, dt), cars(), gente(), pose(v), cerca(p), roba(G, v), toca(x, y, r), empuja(v, sp, c, s), lamps(), mode(), set(m), VIAS }  ?calles=0 lo apaga */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {}, T = 16, KEY = 'achorado.calles.v1', OFF = /[?&]calles=0\b/.test(location.search || '');
  var P = { paso: 12, r: 11, ver: 760, lejos: 900, mira: 30, carros: 7, gente: 12, ms: 1.6 };
  // [x0, y0, x1, y1, ancho de pista, vereda izquierda, vereda derecha] mirando de 0 a 1 · ancho 0 = solo peatones
  var VIAS = {
    gambetta: [[1, 19, 119, 19, 8, 3, 0], [1, 31, 119, 31, 8, 0, 3]],
    miraflores: [[1, 17.5, 159, 17.5, 5, 3, 2.5], [1, 31.8, 158, 68, 5.2, 1.5, 2], [148, 22, 148, 62, 4, 0, 0], [14, 25, 88, 25, 0], [104, 40, 145, 40, 0], [64, 34, 88, 34, 0]],
    costaverde: [[1, 15.2, 299, 15.2, 4, 2.5, 2.5], [2, 28, 148, 28, 0], [175, 28, 298, 28, 0], [2, 22.5, 128, 22.5, 0]],
    barranco: [[142, 13, 142, 74, 4, 1.2, 1.2], [144, 22.5, 213, 22.5, 3, 1.2, 1.2], [144, 48.5, 247, 48.5, 3, 1.2, 1.2], [108, 36, 137, 36, 0], [108, 60.5, 137, 60.5, 0], [178.5, 26, 178.5, 46, 0], [88, 28, 105, 28, 0], [19, 62, 19, 95, 0], [48, 76, 84, 40, 0]],
    jesusmaria: [[74.6, 1, 74.6, 53, 5, 1.2, 1.2], [1, 55, 149, 55, 4, 1.3, 1.3], [79.5, 12, 79.5, 49, 0], [121, 12, 121, 49, 0]],
    sanfelipe: [[108.5, 1, 108.5, 69, 5, 1.2, 1.2], [2, 34.5, 104, 34.5, 0], [22, 8, 22, 61, 0], [53, 8, 53, 61, 0], [85, 8, 85, 61, 0], [2, 62, 104, 62, 0]],
    pueblolibre: [[77, 1, 77, 53, 4, 1.2, 1.2], [1, 55.2, 168, 55.2, 4, 1.3, 1.3], [12, 37.5, 60, 37.5, 0], [35.5, 24, 35.5, 51, 0]],
    loreto: [[102, 1, 102, 53, 4, 1.2, 1.2], [1, 55.2, 168, 55.2, 4, 1.3, 1.3], [50, 31.5, 97, 31.5, 0], [73.5, 7, 73.5, 26, 0], [50, 49.5, 97, 49.5, 0]],
    lince: [[4, 14.5, 224, 14.5, 5, 1.2, 1.2], [51.5, 3, 51.5, 32, 5, 1.2, 1.2], [113, 3, 113, 32, 4, 1.2, 0], [119, 3, 119, 32, 4, 0, 1.2], [189.5, 3, 189.5, 32, 5, 1.2, 1.2],
      [3, 99.5, 212, 99.5, 3, 1.2, 1.2], [4.5, 99, 4.5, 150, 5, 1.2, 1.2], [121, 99, 121, 150, 4, 1.2, 1.2], [194.5, 99, 194.5, 150, 5, 1.2, 1.2], [9, 120.5, 117, 120.5, 0], [124, 120.5, 189, 120.5, 0], [124, 21, 150, 21, 0]],
    galeon: [[1, 11.5, 205, 11.5, 3, 1.2, 1.2], [1, 28.5, 205, 28.5, 3, 1.2, 0], [1, 31, 204, 31, 0], [8, 20, 56, 20, 0], [2, 43, 90, 43, 0]],
    sanisidro: [[108, 4, 108, 56, 4, 1.5, 1.5], [1, 57, 111, 57, 4, 1.2, 0], [1, 63, 111, 63, 4, 0, 1.2], [110, 49, 199, 49, 4, 1.5, 1.2], [128, 12, 170, 12, 0], [147.5, 14, 147.5, 44, 0], [114, 69.5, 168, 69.5, 0]]
  };
  function R(c, n) { return { s: c, c: n }; }
  // la gente: ropa de calle limeña. v = paso (px/s)
  var LOOK = [
    { H: 26, skin: '#b07a54', hair: R('corto', '#1c1a22'), top: '#3f6fa8', slv: 'short', bot: '#33384a', shoe: '#e8e4da' },
    { H: 25, skin: '#c2906c', hair: R('largo', '#241a18'), top: '#c8503f', slv: 'short', bot: '#3a4a6a', shoe: '#2a2228' },
    { H: 26, skin: '#9a6a48', hair: R('corto', '#1c1a22'), top: '#e6e2d6', slv: 'long', deco: 'tie', shirt: '#e6e2d6', trim: '#7a2a2a', bot: '#2a2d3a', shoe: '#1c1a22' },
    { H: 24, skin: '#a8704e', hair: R('moño', '#8c8680'), top: '#7a5a8a', slv: 'long', bot: '#3a3040', skirt: { c: '#3a3040', len: 1.5 }, shoe: '#2a2228', v: 25 },
    { H: 27, skin: '#8a5a3c', hair: R('corto', '#15131a'), top: '#2f7a58', slv: 'short', bot: '#5a5248', shoe: '#c8452e', hat: { k: 'gorra', c: '#1f3a5a' } },
    { H: 25, skin: '#b98a68', hair: R('cana', '#d8d4cc'), top: '#6a5a44', slv: 'long', bot: '#3a3a48', shoe: '#2a2228', mustache: true, hunch: 1, v: 23 },
    { H: 25, skin: '#a8724e', hair: R('trenzas', '#1c1a22'), top: '#e0a83a', slv: 'short', bot: '#4a5a7a', shoe: '#e8e0d0' },
    { H: 20, skin: '#a8724e', hair: R('corto', '#1c1a22'), top: '#d8d4cc', slv: 'short', bot: '#4a4a5a', shoe: '#2a2a34', v: 38 },
    { H: 26, skin: '#c49270', hair: R('largo', '#4a2e1e'), top: '#3a3f4a', slv: 'long', bot: '#22252e', shoe: '#e8e4da' },
    { H: 27, skin: '#a06c4a', hair: R('corto', '#241e1f'), top: '#e07a2a', slv: 'long', bot: '#2a2a34', shoe: '#5a4430', hat: { k: 'gorra', c: '#e07a2a' } }
  ];
  var DICE = {
    choca: ['¡Oe, fíjate!', '¡Con cuidado, causa!', '¡Permiso, joven!'],
    corre: ['¡Corre, corre!', '¡Ahí vienen!', '¡Mamita linda!', '¡Por la sombrita!'],
    roba: ['¡Mi carro, causa!', '¡Ni lo he terminado de pagar!', '¡Devuélvemelo con gasolina!'],
    salta: ['¡Loco!', '¡Casi me matas!', '¿Quién te dio brevete?'],
    charla: ['¿Supiste lo del cerro?', 'Dicen que hoy sí llega el agua.', 'No he pegado el ojo, vecina.', 'De noche no salgas.', 'El pan está a un sol cincuenta.', 'Yo ya no prendo la radio.'],
    saluda: ['¡Habla, guitarrista!', '¡Toca una, pues!', 'Suerte, flaco.']
  };
  var S = { W: null, N: null, loops: [], send: [], cars: [], ps: [], obra: null, cc: [], cp: [], nc: 0, t: 0, di: 0, nac: 0, listo: false, hit: null };
  var mode = 'si'; try { mode = localStorage.getItem(KEY) || 'si'; } catch (e) { /* nada */ } if (!/^(si|poca|no)$/.test(mode)) mode = 'si';
  function call(o, f) { if (!o || typeof o[f] !== 'function') return null; try { return o[f].apply(o, Array.prototype.slice.call(arguments, 2)); } catch (e) { return null; } }
  function tr(s) { var r = call(ACH.i18n, 'tr', s); return r == null ? s : r; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function wrapA(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  function pick(L) { return L[Math.floor(Math.random() * L.length)]; }
  function here() { return ACH.mundo ? ACH.mundo.here() : (ACH.nivel && ACH.nivel.id) || 'gambetta'; }
  function TY(v) { return ACH.coche.T[v.t]; }
  function dice(o, k, seguro) { if (!seguro && S.di > 0) return; S.di = 3.2; call(ACH.fx, 'text', o.x, o.y - 34, tr(pick(DICE[k])), '#f2ead2'); }

  /* =============== 1. Los carriles =============== */
  function arenas() { var W = ACH.world, o = []; if (W.arena && W.arena.x0 !== undefined) o.push(W.arena); if (W.GB && W.GB.chofer) o.push(W.GB.chofer); return o; }
  // un camino a lo largo de una vía que se quiere quedar en `u` (px a la derecha del centro) y se abre lo justo para pasar. Devuelve los pedazos.
  function* trazo(v, u, lo, hi, r) {
    var W = ACH.world, ax = v[0] * T, ay = v[1] * T, dx = v[2] * T - ax, dy = v[3] * T - ay, L = Math.hypot(dx, dy), c = dx / L, s = dy / L, n = Math.floor(L / P.paso), U = [], A = arenas(), i, k, j, q;
    for (q = lo; q <= hi + 0.1; q += 6) U.push(q); var m = U.length, C = [], B = [], out = [], t0 = performance.now(), ini = 0;
    function corta(fin) { if (fin - ini >= 14) { var b = 0, L2 = C[fin - 1]; for (var a = 1; a < m; a++) if (L2[a] < L2[b]) b = a; var pts = []; for (var z = fin - 1; z >= ini; z--) { pts.push([ax + c * z * P.paso - s * U[b], ay + s * z * P.paso + c * U[b], U[b], z]); b = B[z][b]; } out.push(pts.reverse()); } }
    for (i = 0; i <= n; i++) {
      C[i] = []; B[i] = []; var x = ax + c * i * P.paso, y = ay + s * i * P.paso, vivo = false, pr = i > ini ? C[i - 1] : null;
      for (k = 0; k < m; k++) {
        var X = x - s * U[k], Y = y + c * U[k], best = Infinity, bb = k;
        if (!(X < 24 || Y < 24 || X > W.W - 24 || Y > W.H - 24 || W.collideCircle(X, Y, r) || A.some(function (a) { return X > a.x0 - 20 && X < a.x1 + 20 && Y > a.y0 - 20 && Y < a.y1 + 20; }))) {
          if (!pr) best = 0; else for (j = Math.max(0, k - 1); j <= Math.min(m - 1, k + 1); j++) { var w = pr[j] + (j === k ? 0 : 5); if (w < best) { best = w; bb = j; } }
          best += Math.abs(U[k] - u) * 0.12;
        }
        C[i][k] = best; B[i][k] = bb; if (best < Infinity) vivo = true;
      }
      if (!vivo) { if (pr) corta(i); ini = i + 1; }
      if (performance.now() - t0 > P.ms) { yield 0; t0 = performance.now(); }
    }
    if (ini <= n) corta(n + 1); return out;
  }
  function suave(p) { for (var k = 0; k < 2; k++) for (var i = 1; i < p.length - 1; i++) { p[i][0] = (p[i - 1][0] + 2 * p[i][0] + p[i + 1][0]) / 4; p[i][1] = (p[i - 1][1] + 2 * p[i][1] + p[i + 1][1]) / 4; } }
  function camino(pts, cerrado) {   // puntos cada ~12 px → {p, d: px recorridos, L, c}
    var p = [], d = [0], i; for (i = 0; i < pts.length; i++) p.push(pts[i]); if (cerrado) p.push(pts[0]);
    for (i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { p: p, d: d, L: d[d.length - 1], c: !!cerrado, j: [] };
  }
  function en(K, s, o) {   // el punto a `s` px (o = dónde dejar [x, y, i])
    if (K.c) s = ((s % K.L) + K.L) % K.L; else s = clamp(s, 0, K.L); var lo = 0, hi = K.d.length - 1; while (hi - lo > 1) { var m = (lo + hi) >> 1; if (K.d[m] <= s) lo = m; else hi = m; }
    var f = (s - K.d[lo]) / (K.d[hi] - K.d[lo] || 1); o[0] = K.p[lo][0] + (K.p[hi][0] - K.p[lo][0]) * f; o[1] = K.p[lo][1] + (K.p[hi][1] - K.p[lo][1]) * f; o[2] = lo; return o;
  }
  function* obra() {
    var V = VIAS[here()] || [], i, k, W = ACH.world;
    for (i = 0; i < V.length; i++) {
      var v = V[i], w = v[4] * 8, side;
      if (w) {
        var of = v[4] < 3.5 ? 12 : v[4] * 4, lim = v[4] < 3.5 ? 12 : w - 9, D = yield* trazo(v, of, -lim, lim, P.r), I = yield* trazo(v, -of, -lim, lim, P.r);
        for (k = 0; k < D.length; k++) { var a = D[k].slice(3, -3), b = (I[k] || []).slice(3, -3); if (a.length < 12 || b.length < 12) continue; lazo(a, b, v, i); }
      }
      for (side = w ? 0 : 2; side < (w ? 2 : 3); side++) {
        var sw = side < 2 ? v[5 + side] || 0 : 0; if (side < 2 && !sw) continue; var sg = side ? 1 : -1, lo = side < 2 ? w + 5 : -26, hi = side < 2 ? w + sw * 16 - 6 : 26; if (hi < lo) hi = lo;
        var q = yield* trazo(v, side < 2 ? sg * (lo + hi) / 2 : 0, side < 2 ? (sg > 0 ? lo : -hi) : lo, side < 2 ? (sg > 0 ? hi : -lo) : hi, 6);
        q.forEach(function (z) { suave(z); var K = camino(z); if (K.L > 130) S.send.push(K); });
      }
    }
    ACH.coche.list().forEach(function (o) { o.fijo = o.x + o.y; });   // los estacionados ya están esquivados en el trazo
    // los cruces: de un carril a otro, con una curva que no choque
    for (i = 0; i < S.loops.length; i++) for (k = 0; k < S.loops.length; k++) if (i !== k && S.loops[i].via !== S.loops[k].via) { cruces(S.loops[i], S.loops[k]); yield 0; }
    void W;
  }
  // ida por la derecha, media vuelta, regreso por la otra mano, media vuelta. Donde los dos carriles se juntan hay un paso angosto (uno solo por sentido)
  function lazo(a, b, v, via) {
    suave(a); suave(b); var i, k, U = {}, F = [], N = {}, Z = 0, W = ACH.world, pts = [];
    b.forEach(function (q) { U[q[3]] = q; }); a = a.filter(function (q) { return U[q[3]]; });
    a.forEach(function (q) { if (q[2] - U[q[3]][2] < 21) N[q[3]] = 1; }); for (k in N) for (i = -4; i <= 4; i++) F[+k + i] = 1;
    var c = (v[2] - v[0]), s = (v[3] - v[1]), l = Math.hypot(c, s); c /= l; s /= l;
    function curva(p, q, g) { var o = [], n = Math.max(3, Math.round(Math.hypot(p[0] - q[0], p[1] - q[1]) * 1.57 / P.paso)), cx = (p[0] + q[0]) / 2, cy = (p[1] + q[1]) / 2, rx = p[0] - cx, ry = p[1] - cy, R0 = Math.hypot(rx, ry); for (var t = 1; t < n; t++) { var h = t / n * Math.PI; o.push([cx + rx * Math.cos(h) + c * g * R0 * Math.sin(h), cy + ry * Math.cos(h) + s * g * R0 * Math.sin(h), 0, -1]); } return o; }
    // la media vuelta: lejos de los pasos angostos (si no, el que da la vuelta tranca al que viene) y sin tocar nada
    function buena(q, g) { for (var h = 0; h < 11; h++) if (F[q[3] - g * h]) return false; return !curva(g > 0 ? q : U[q[3]], g > 0 ? U[q[3]] : q, g).some(function (z) { return W.collideCircle(z[0], z[1], 10); }); }
    while (a.length > 14 && !buena(a[a.length - 1], 1)) a.pop(); while (a.length > 14 && !buena(a[0], -1)) a.shift(); if (a.length <= 14) return;
    var i0 = a[0][3], i1 = a[a.length - 1][3], ult = -99; for (i = i0; i <= i1; i++) if (F[i]) { if (i - ult > 14) Z++; else for (k = ult + 1; k < i; k++) F[k] = Z; F[i] = Z; ult = i; }   // dos pasos muy juntos son uno solo
    a.forEach(function (q) { pts.push([q[0], q[1], F[q[3]] || 0, 1]); }); pts = pts.concat(curva(a[a.length - 1], U[i1], 1)); a.slice().reverse().forEach(function (q) { var w = U[q[3]]; pts.push([w[0], w[1], F[q[3]] || 0, 2]); }); pts = pts.concat(curva(U[i0], a[0], -1));
    var K = camino(pts, true); K.via = via; K.ancho = v[4]; K.zona = []; for (i = 0; i <= Z; i++) K.zona.push({ dir: 0, n: 0, seg: 0, pide: 0, pt: -9 }); S.loops.push(K);
  }
  function cruces(A, B) {
    var best = {}, i, j, W = ACH.world, a, b, q = B.p.length - 1;
    for (i = 1; i < A.p.length - 2; i += 2) { a = A.p[i]; if (a[3] < 0 || a[2]) continue; var ac = A.p[i + 1][0] - A.p[i - 1][0], as = A.p[i + 1][1] - A.p[i - 1][1], al = Math.hypot(ac, as) || 1; ac /= al; as /= al;
      for (j = 1; j < q - 1; j += 2) { b = B.p[j]; if (b[3] < 0 || b[2]) continue; var dx = b[0] - a[0], dy = b[1] - a[1]; if (Math.abs(dx) > 90 || Math.abs(dy) > 90) continue; var d = Math.hypot(dx, dy); if (d < 30 || d > 90) continue;
        var bc = B.p[j + 1][0] - B.p[j - 1][0], bs = B.p[j + 1][1] - B.p[j - 1][1], bl = Math.hypot(bc, bs) || 1; bc /= bl; bs /= bl; var f = dx * ac + dy * as, g = dx * bc + dy * bs, co = ac * bc + as * bs; if (f < 16 || g < 16 || Math.abs(co) > 0.5) continue;
        var sc = Math.abs(f - g) + Math.abs(d - 52) * 0.5, k = a[3] + '-' + b[3]; if (best[k] && best[k][0] <= sc) continue; best[k] = [sc, i, j, a[0] + ac * f * 0.9, a[1] + as * f * 0.9]; } }
    for (var z in best) { var e = best[z], pts = [], ok = true; a = A.p[e[1]]; b = B.p[e[2]]; for (i = 0; i <= 6; i++) { var t = i / 6, u = 1 - t, x = u * u * a[0] + 2 * u * t * e[3] + t * t * b[0], y = u * u * a[1] + 2 * u * t * e[4] + t * t * b[1]; if (W.collideCircle(x, y, P.r)) { ok = false; break; } pts.push([x, y, 0, 0]); } if (!ok) continue; var K = camino(pts); K.sale = A.d[e[1]]; K.a = B; K.as = B.d[e[2]]; A.j.push(K); }
  }

  /* =============== 2. Quién hay y dónde salen =============== */
  function yaw() { return ACH.primera && ACH.primera.active() ? ACH.primera.S.yaw : null; }
  function seVe(x, y) {
    var p = ACH.G.player, dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy), a = yaw(), W = ACH.world; if (d > P.ver) return false; if (a === null) return d < 470; if (d > 120 && Math.abs(wrapA(Math.atan2(dy, dx) - a)) > 1.12) return false; return !(d > 200 && W.los && !W.los(p.x, p.y, x, y));
  }
  function noche() { var k = 0; try { k = ACH.render.iso.nightT() || 0; } catch (e) { k = 0; } if (ACH.terror && ACH.terror.S && ACH.terror.S.neg) k = 1; return k; }
  function jefe() { return !!(ACH.jefes && call(ACH.jefes, 'on', true)); }
  function cupo(G) {
    if (OFF || mode === 'no' || !ACH.coche || call(ACH.tocada, 'active') || jefe()) return [0, 0]; var n = noche(), q = ACH.touch && ACH.touch.on ? 0.55 : 1, A = ACH.agreste; if (A && A.Q8 && A.on && A.on()) { if (A.Q8.lv >= 6) q *= 0.5; else if (A.Q8.lv >= 4) q *= 0.75; } if (mode === 'poca') q *= 0.45;
    var la = S.cc.length * P.paso, ls = S.cp.length * P.paso; void G;
    return [Math.round(Math.min(P.carros, la / 420) * q * (1 - 0.5 * n)), Math.round(Math.min(P.gente, ls / 130) * q * (1 - 0.85 * n))];
  }
  // los puntos de las pistas y veredas que quedan cerca (se rehace cada segundo y pico): ahí nace lo nuevo
  function cerquita(L, max) { var p = ACH.G.player, o = [], i, k, q; for (k = 0; k < L.length; k++) for (i = 0; i < L[k].p.length - 1; i++) { q = L[k].p[i]; if (Math.abs(q[0] - p.x) < max && Math.abs(q[1] - p.y) < max) o.push([L[k], L[k].d[i]]); } return o; }
  function libre(x, y, r, yo) { var i, a; for (i = 0; i < S.cars.length; i++) { a = S.cars[i]; if (a !== yo && Math.hypot(a.x - x, a.y - y) < r) return false; } var L = ACH.coche.list(); for (i = 0; i < L.length; i++) if (Math.hypot(L[i].x - x, L[i].y - y) < r) return false; return true; }
  var Q = [0, 0, 0], Q2 = [0, 0, 0];
  function naceCarro(G, ya) {
    var K, p = G.player; if (!S.cc.length) return;
    for (var n = 0; n < 12; n++) {
      var r = pick(S.cc); K = r[0]; r = r[1]; en(K, r, Q); var d = Math.hypot(Q[0] - p.x, Q[1] - p.y); if (d > P.lejos - 60 || d < (ya ? 190 : 260) || K.p[Q[2]][2] || K.p[Q[2]][3] < 0 || !cabe(K, null) || !ya && seVe(Q[0], Q[1]) || !libre(Q[0], Q[1], 110)) continue;
      if (ACH.world.collideCircle(Q[0], Q[1], P.r)) continue; var x = Q[0], y = Q[1]; en(K, r + 20, Q2); var t = K.ancho < 3.5 ? pick(['mototaxi', 'tico', 'mototaxi']) : pick(['mototaxi', 'tico', 'tico', 'sedan', 'sedan', 'combi', 'combi']);
      var v = ACH.coche.crea(t, x, y, Math.atan2(Q2[1] - y, Q2[0] - x), Math.floor(Math.random() * 3)); v.tr = { K: K, s: r, z: null, off: 0, offT: 0, q: 0, cl: 0, vel: 88 + Math.random() * 46, susto: 0, look: Math.floor(Math.random() * LOOK.length) }; v.sp = ya ? 60 : 90; v.ox = v.x; v.oy = v.y; v.oa = v.ang; S.cars.push(v); return v;
    }
  }
  function quitaCarro(i) { var v = S.cars[i]; suelta(v); S.cars.splice(i, 1); call(ACH.coche, 'borra', v); }
  function nacePersona(G, ya) {
    var K, p = G.player; if (!S.cp.length) return;
    for (var n = 0; n < 12; n++) { var r = pick(S.cp); K = r[0]; r = r[1]; en(K, r, Q); var d = Math.hypot(Q[0] - p.x, Q[1] - p.y); if (d > P.lejos - 120 || d < (ya ? 130 : 200) || !ya && seVe(Q[0], Q[1]) || zombi(G, Q[0], Q[1], 90)) continue; return persona(Q[0], Q[1], K, r); }
  }
  function persona(x, y, K, s, look) {
    var l = look === undefined ? Math.floor(Math.random() * LOOK.length) : look, k = LOOK[l], o = { x: x, y: y, K: K, s: s, dir: Math.random() < 0.5 ? 1 : -1, l: l, v: (k.v || 31) + Math.random() * 5, off: (Math.random() - 0.5) * 8, st: 'anda', t: 0, e: 2 + Math.random() * 12, an: 0, yaw: undefined, fase: Math.random() * 9, cara: 1, dead: 0 };
    o.m3d = { key: 'calle:' + l, ent: o, look: k, anim: 'idle' }; o.dib = { x: x, y: y, m3d: o.m3d, draw: function (g, cx, cy) { pinta(g, o, cx, cy); } }; S.ps.push(o); return o;
  }
  function zombi(G, x, y, r) { var Z = G.zombies, b = null, bd = r; for (var i = 0; i < Z.length; i++) { var z = Z[i]; if (z.state === 'muerto' || z.social || z.soc || z.duerme) continue; var d = Math.hypot(z.x - x, z.y - y); if (d < bd) { bd = d; b = z; } } return b; }

  /* =============== 3. Manejar =============== */
  function suelta(v) { var z = v.tr && v.tr.z; if (z) { z.n = Math.max(0, z.n - 1); v.tr.z = null; } }
  // lo que hay delante: [cuánto falta, qué es]
  function delante(G, v, max) {
    var t = TY(v), c = Math.cos(v.ang), s = Math.sin(v.ang), hw = t.W2 / 2, b = max, que = null, i, o, p = G.player, C = ACH.coche, mio = C.v();
    function mira(x, y, r, k, ob) { var dx = x - v.x, dy = y - v.y, a = dx * c + dy * s - t.L / 2 - r; if (a < -t.L * 0.6 || a > b) return; if (Math.abs(-dx * s + dy * c) > hw + r + 1) return; b = Math.max(0, a); que = { k: k, o: ob }; }
    if (!C.on()) { if (!(p.z > 14) && !(v.tr.emp > 0)) mira(p.x, p.y, 5, 'alex', p); } else mira(mio.x, mio.y, 15, 'mio', mio);
    for (i = 0; i < S.ps.length; i++) { o = S.ps[i]; if (Math.abs(o.x - v.x) < 120 && Math.abs(o.y - v.y) < 120) mira(o.x, o.y, 1.5, 'gente', o); }
    for (i = 0; i < S.cars.length; i++) { o = S.cars[i]; if (o === v || Math.abs(o.x - v.x) > 190 || Math.abs(o.y - v.y) > 190 || v.tr.fant > 0) continue; var d = TY(o).L * 0.3, oc = Math.cos(o.ang) * d, os = Math.sin(o.ang) * d, r = TY(o).W2 * 0.45; mira(o.x + oc, o.y + os, r, 'carro', o); mira(o.x - oc, o.y - os, r, 'carro', o); }
    var L = C.list(); for (i = 0; i < L.length; i++) { o = L[i]; if (o === mio || o.fijo === o.x + o.y || Math.abs(o.x - v.x) > 160 || Math.abs(o.y - v.y) > 160) continue; d = TY(o).L * 0.3; oc = Math.cos(o.ang) * d; os = Math.sin(o.ang) * d; r = TY(o).W2 * 0.45; mira(o.x + oc, o.y + os, r, 'quieto', o); mira(o.x - oc, o.y - os, r, 'quieto', o); }
    return [b, que];
  }
  function guia(G, v, dt) {
    var q = v.tr, K = q.K, t = TY(v), i, p = G.player; v.ox = v.x; v.oy = v.y; v.oa = v.ang; if (q.fant > 0) q.fant -= dt; if (q.cl > 0) q.cl -= dt;
    if (q.ko > 0) { q.ko -= dt; v.sp *= Math.exp(-4 * dt); }
    // doblar: se decide una vez por cruce, al llegar
    if (K.c) for (i = 0; i < K.j.length; i++) { var J = K.j[i], dd = J.sale - q.s; if (dd < 0) dd += K.L; if (dd < 4 && q.vio !== J) { q.vio = J; if (Math.random() < 0.42 && cabe(J.a, v) && sitio(J, v)) { suelta(v); q.K = K = J; q.s = 0; break; } } else if (dd > 60 && q.vio === J) q.vio = null; }
    else if (q.s >= K.L - 3) { q.s = K.as; q.K = K = K.a; q.vio = null; }
    en(K, q.s + P.mira, Q); var tx = Q[0], ty = Q[1], zi = Q[2]; if (!K.c && q.s + P.mira > K.L) { en(K.a, K.as + q.s + P.mira - K.L, Q); tx = Q[0]; ty = Q[1]; } en(K, q.s + P.mira + 34, Q2); var ba = wrapA(Math.atan2(Q2[1] - ty, Q2[0] - tx) - v.ang); if (!K.c) ba = 0.7;
    if (q.off) { var oc = Math.cos(v.ang), os = Math.sin(v.ang); tx -= os * q.off; ty += oc * q.off; q.offT -= dt; if (q.offT <= 0) { q.off *= Math.exp(-dt * 2.2); if (Math.abs(q.off) < 1.5) q.off = 0; } }
    var al = wrapA(Math.atan2(ty - v.y, tx - v.x) - v.ang), want = q.vel * (1 - 0.66 * Math.min(1, Math.abs(ba) / 0.8)) * (1 - 0.5 * Math.min(1, Math.abs(al) / 0.9)) * (q.susto > 0 ? 1.45 : 1); if (q.susto > 0) q.susto -= dt; if (want < 24) want = 24;
    var zona = 0;
    // un paso angosto: entra uno solo por sentido
    if (K.c) { var P1 = K.p[zi], z = P1[2] ? K.zona[P1[2]] : null, dir = P1[3]; if (z && z !== q.z) { var otro = z.pide && z.pide !== dir && S.t - z.pt < 0.5; if ((!z.n && !(otro && z.dir === dir && z.seg > 1)) || (z.n && z.dir === dir && !(otro && z.seg > 1))) { suelta(v); z.n++; z.seg = z.dir === dir ? z.seg + 1 : 1; z.dir = dir; q.z = z; } else { want = 0; zona = 1; z.pide = dir; z.pt = S.t; } } else if (!z && q.z && !K.p[en(K, q.s - t.L * 0.5, Q2)[2]][2]) suelta(v); }
    var f = delante(G, v, 30 + v.sp * 0.75), que = f[1]; if (que) { var gap = f[0] - 9; want = Math.min(want, gap < 3 ? 0 : gap * 1.7); }
    var Z = G.zombies, cz = Math.cos(v.ang), sz = Math.sin(v.ang); for (i = 0; i < Z.length; i++) { var z2 = Z[i]; if (Math.abs(z2.x - v.x) > 80 || Math.abs(z2.y - v.y) > 80 || z2.state === 'muerto') continue; var dx = z2.x - v.x, dy = z2.y - v.y, a = dx * cz + dy * sz, b = -dx * sz + dy * cz; if (Math.abs(a) < t.L / 2 + 34 && a > 0 && Math.abs(b) < t.W2 / 2 + 8) { want = Math.min(want, 46); if (q.cl <= 0) claxon(v, 2.6); } if (Math.abs(a) < t.L / 2 + 5 && Math.abs(b) < t.W2 / 2 + 5 && !z2.boss && !z2.jefe) ACH.world.moveCircle(z2, -sz * (b > 0 ? 1 : -1) * 70 * dt, cz * (b > 0 ? 1 : -1) * 70 * dt, 5); }
    if (q.emp > 0) { q.emp -= dt; want = Math.min(want, 15); }
    if (q.ko > 0) want = 0;
    q.de = !zona && que && que.k === 'carro' ? que.o : null; q.por = zona ? 'zona' : que ? que.k : '';
    v.sp += clamp(want - v.sp, -(v.sp > 20 && want < 5 ? 330 : 230) * dt, 78 * dt); if (want < 1 && v.sp < 4) v.sp = 0;
    // parado: claxon, y si no se mueve, lo rodea
    if (v.sp < 6) { q.q += dt; var quien = que && que.k; if (q.q > 1.1 && q.cl <= 0 && quien && quien !== 'gente' && !(q.ko > 0)) { claxon(v, 2.4 + Math.random() * 2.5); }
      if (q.q > 2.6 && /^(alex|mio|quieto)$/.test(quien || '') && !q.off) { var lado = [1, -1]; for (i = 0; i < 2; i++) { var o2 = lado[i] * 34, ok = true; for (var h = 10; h < 120 && ok; h += 14) { var X = v.x + cz * h - sz * o2, Y = v.y + sz * h + cz * o2; if (ACH.world.collideCircle(X, Y, P.r) || !libre(X, Y, 30, v)) ok = false; } if (ok) { q.off = o2; q.offT = 4.5; q.atr = 0.75; break; } } }
      if (q.q > 4.5 && quien === 'alex') { q.emp = 5; claxon(v, 3); }   // se cansó: pasa despacito, apartándolo sin hacerle daño
      if (q.q > 2.5 && quien === 'carro' && ronda(v)) { q.fant = 2.2; q.q = 2; }
    } else q.q = 0;
    if (que && que.k === 'gente' && q.q > 0.9) { if (que.o.st !== 'huye' && que.o.st !== 'cae') { claxon(v, 2); huye(que.o, v, 1.6); } }
    if (q.atr > 0) { q.atr -= dt; var hx = v.x - cz * (t.L / 2 + 8), hy = v.y - sz * (t.L / 2 + 8); v.sp = ACH.world.collideCircle(hx, hy, P.r) || !libre(hx - cz * 20, hy - sz * 20, 26, v) ? 0 : -34; al = 0; }
    else if (q.off && q.offT > 0 && que && que.k !== 'carro' && f[0] < 20) { v.sp = Math.max(v.sp, 22); al = clamp(al, -0.9, 0.9); }
    v.ang = wrapA(v.ang + clamp(2 * Math.max(v.sp, 0) * Math.sin(al) / P.mira, -2.9, 2.9) * dt + (Math.abs(al) > 2 && v.sp > 0 ? 1.5 * dt : 0)); v.x += Math.cos(v.ang) * v.sp * dt; v.y += Math.sin(v.ang) * v.sp * dt; v.hit = Math.max(0, (v.hit || 0) - dt);
    v.pitch = (v.pitch || 0) + (clamp((want < v.sp - 20 ? v.sp : 0) / 2600, 0, 0.035) - (v.pitch || 0)) * (1 - Math.exp(-dt * 6)); v.roll = (v.roll || 0) + (-0.05 * Math.sin(al) * Math.min(1, v.sp / 80) - (v.roll || 0)) * (1 - Math.exp(-dt * 5));
    // cuánto avanzó por su camino: el punto más cercano alrededor de donde iba
    var bs = q.s, bd = 1e9; for (i = -8; i <= 24; i += 4) { en(K, q.s + i, Q2); var e = (Q2[0] - v.x) * (Q2[0] - v.x) + (Q2[1] - v.y) * (Q2[1] - v.y); if (e < bd) { bd = e; bs = q.s + i; } } q.s = K.c ? ((bs % K.L) + K.L) % K.L : Math.max(0, bs); if (!K.c && bd > 2500) q.s = K.L;
    call(ACH.coche, 'sync', v);
    // Alexander a pie: no lo atraviesa; si no alcanzó a frenar, lo golpea
    if (!ACH.coche.on() && p.hp > 0 && !(p.z > 16)) choca(G, v, p, t);
  }
  function choca(G, v, p, t) {
    var c = Math.cos(v.ang), s = Math.sin(v.ang), dx = p.x - v.x, dy = p.y - v.y, a = dx * c + dy * s, b = -dx * s + dy * c, ha = t.L / 2 + 5, hb = t.W2 / 2 + 5, oa = ha - Math.abs(a), ob = hb - Math.abs(b); if (oa <= 0 || ob <= 0) return;
    if (v.sp > 62 && a > t.L * 0.2 && !(v.hit > 0) && !(G.safeT > 0)) { v.hit = 1.6; v.sp *= 0.25; call(ACH.ent, 'hurtPlayer', G, 8, { src: 'coche', from: { x: v.x, y: v.y }, knock: 90 }); call(ACH.audio, 'emit', 'prop.hit.metal', { x: p.x, y: p.y }); claxon(v, 2); v.tr.q = 0; }
    if (oa <= ob && p.moving) { var l = b > 0 ? 1 : -1; if (Math.abs(b) < 3) { l = v.tr.lado = v.tr.lado || (ACH.world.collideCircle(p.x - s * 30, p.y + c * 30, 6) ? -1 : 1); } if (ACH.world.moveCircle(p, -s * l * 1.1, c * l * 1.1, 5)) v.tr.lado = -l; }   // de frente contra el carro: resbala hacia el costado y lo pasa
    var W = ACH.world, k = ob < oa ? [-s * (b > 0 ? ob : -ob), c * (b > 0 ? ob : -ob)] : [c * (a > 0 ? oa : -oa), s * (a > 0 ? oa : -oa)]; if (W.moveCircle(p, k[0], k[1], 5) && !(v.tr.atr > 0)) { v.sp = Math.min(v.sp, 0); v.tr.atr = 0.9; v.tr.emp = 0; v.tr.off = b > 0 ? -30 : 30; v.tr.offT = 4.5; }   // lo tiene contra algo: retrocede y va por el otro lado
  }
  function cabe(K, v) { if (v && K.ancho < 3.5 && !/mototaxi|tico/.test(v.t)) return false; var n = 0; for (var i = 0; i < S.cars.length; i++) if (S.cars[i].tr.K === K) n++; return n < Math.max(1, K.L / 380); }
  function sitio(J, v) { en(J.a, J.as, Q2); var x = Q2[0], y = Q2[1]; en(J.a, J.as - 60, Q2); return libre(x, y, 62, v) && libre(Q2[0], Q2[1], 46, v); }   // la otra pista tiene hueco para entrar
  function ronda(v) { var d = v.tr.de; if (d && d.tr && d.tr.por === 'zona' && Math.cos(d.ang - v.ang) < 0.3) return true; for (var o = v.tr.de, n = 0; o && o.tr && n < 9; n++, o = o.tr.de) if (o === v) return true; return false; }   // se esperan unos a otros en redondo: nadie va a salir solo
  function claxon(v, t) { v.tr.cl = t; var p = ACH.G.player, d = Math.hypot(v.x - p.x, v.y - p.y); if (d < 420) tono(v, d); }

  /* =============== 4. Caminar =============== */
  function paso(G, o, dt) {
    var p = G.player, i, K = o.K, m = o.m3d, C = ACH.coche; o.fase += dt; o.t -= dt; o.e -= dt; if (o.mudo > 0) o.mudo -= dt; if (o.hab > 0) o.hab -= dt;
    if (o.st === 'cae') { o.dead = Math.min(1, o.dead + dt * 4.5); if (o.vx || o.vy) { ACH.world.moveCircle(o, o.vx * dt, o.vy * dt, 5); o.vx *= Math.exp(-4 * dt); o.vy *= Math.exp(-4 * dt); } if (o.t <= 0) { o.dead = Math.max(0, o.dead - dt * 9); o.st = 'para2'; o.t = 0.5; } m.dead = o.dead; m.anim = 'idle'; return pon(o); }
    if (o.st === 'para2') { o.dead = Math.max(0, o.dead - dt * 2.4); m.dead = o.dead; if (o.dead <= 0) { m.dead = 0; huye(o, p, 5); } return pon(o); }
    // un carro encima: el de Alexander lo bota, los de la calle frenan
    if (C.on()) { var v = C.v(), vt = TY(v), cc = Math.cos(v.ang), cs = Math.sin(v.ang), dx = o.x - v.x, dy = o.y - v.y, a = (dx * cc + dy * cs) * (v.sp < 0 ? -1 : 1), b = -dx * cs + dy * cc, sp = Math.abs(v.sp);
      if (Math.abs(a) < vt.L / 2 + 4 && Math.abs(b) < vt.W2 / 2 + 4) { if (sp > 50) { o.st = 'cae'; o.t = 1.7; o.vx = cc * v.sp * 0.7 - cs * (b > 0 ? 50 : -50); o.vy = cs * v.sp * 0.7 + cc * (b > 0 ? 50 : -50); v.sp *= 0.86; call(ACH.audio, 'emit', 'land', { x: o.x, y: o.y }); dice(o, 'salta', true); return pon(o); } ACH.world.moveCircle(o, -cs * (b > 0 ? 1 : -1) * 90 * dt, cc * (b > 0 ? 1 : -1) * 90 * dt, 5); }
      else if (sp > 70 && a > 0 && a < 40 + sp * 0.5 && Math.abs(b) < vt.W2 / 2 + 12 && o.st !== 'salta') { o.st = 'salta'; o.t = 0.38; o.vx = -cs * (b > 0 ? 1 : -1) * 130; o.vy = cc * (b > 0 ? 1 : -1) * 130; dice(o, 'salta'); } }
    if (o.st === 'salta') { ACH.world.moveCircle(o, o.vx * dt, o.vy * dt, 5); m.anim = 'idle'; m.yaw = undefined; if (o.t <= 0) huye(o, C.on() ? C.v() : p, 2.5); return pon(o); }
    // miedo
    if ((o.mz = (o.mz || Math.random() * 0.25) - dt) <= 0) { o.mz = 0.22; var z = zombi(G, o.x, o.y, o.st === 'huye' ? 130 : 82); if (z) { if (o.st !== 'huye') dice(o, 'corre'); huye(o, z, 3.2); }
      for (i = 0; i < G.noises.length; i++) { var n = G.noises[i]; if (n.r >= 210 && n.t < 0.3 && !(C.on() && Math.hypot(n.x - C.v().x, n.y - C.v().y) < 20) && Math.hypot(n.x - o.x, n.y - o.y) < n.r * 0.9) { if (o.st !== 'huye') dice(o, 'corre'); huye(o, n, 4); } } }
    var pd = Math.hypot(p.x - o.x, p.y - o.y); if (!C.on() && p.atkT >= 0 && pd < 30 && o.st !== 'huye') { dice(o, 'salta', true); huye(o, p, 4); }
    var vel = 0;
    if (o.st === 'huye') { vel = 92; if (o.t <= 0) { o.st = 'anda'; o.e = 4; } }
    else if (o.st === 'para') { if (o.t <= 0) { o.st = 'anda'; o.par = null; o.e = 9 + Math.random() * 16; m.yaw = undefined; } }
    else if (o.st === 'agacha') { if (o.t <= 0) { o.st = 'anda'; o.dir = -o.dir; } }
    else { vel = o.v; if (o.e <= 0) { o.st = 'para'; o.t = 3 + Math.random() * 6; o.an = Math.random(); o.e = 9; var ms = vecino(o); if (ms) { ms.st = 'para'; ms.t = o.t; ms.par = o; o.par = ms; dice(o, 'charla'); } } }
    if (vel) {
      o.s += o.dir * vel * dt; if (o.s < 4 || o.s > K.L - 4) { if (o.st === 'huye') { o.st = 'agacha'; o.t = 2.5; } o.dir = o.s < 4 ? 1 : -1; o.s = clamp(o.s, 4, K.L - 4); } en(K, o.s, Q); var kx = Q[0], ky = Q[1]; en(K, o.s + o.dir * 14, Q2); var ang = Math.atan2(Q2[1] - ky, Q2[0] - kx), q = o.off;
      if (!C.on() && pd < 26 && o.st === 'anda') { var la = -(p.x - o.x) * Math.sin(ang) + (p.y - o.y) * Math.cos(ang); q += la > 0 ? -13 : 13; if (pd < 11 && !(o.mudo > 0)) { o.mudo = 7; dice(o, 'choca'); } else if (pd < 24 && !(o.mudo > 0) && Math.random() < 0.01) { o.mudo = 12; dice(o, 'saluda'); } }
      var gx = kx - Math.sin(ang) * q - o.x, gy = ky + Math.cos(ang) * q - o.y, gl = Math.hypot(gx, gy), st = vel * 1.5 * dt; if (gl > 0.01) { var mv = Math.min(1, st / gl), x0 = o.x, y0 = o.y; ACH.world.moveCircle(o, gx * mv, gy * mv, 4); if (Math.hypot(o.x - x0, o.y - y0) < vel * dt * 0.25) { o.tr = (o.tr || 0) + dt; if (o.tr > 0.8) { o.tr = 0; o.dir = -o.dir; o.off = (Math.random() - 0.5) * 8; if (gl > 60) o.ido = true; } } else o.tr = 0; }
      o.cara = Math.cos(ang) * 1 < -0.1 ? -1 : 1; m.yaw = undefined; m.anim = 'idle';
    } else { m.anim = o.st === 'agacha' ? 'cower' : o.par ? (Math.floor(o.fase / 2.2) % 2 === (o.par.fase > o.fase ? 1 : 0) ? 'talk' : 'idle') : o.an < 0.45 ? 'phone' : 'idle'; if (o.par) { m.yaw = Math.atan2(o.par.y - o.y, o.par.x - o.x); o.cara = o.par.x < o.x ? -1 : 1; } }
    if (!C.on() && pd < 10 && pd > 0.1 && !(p.z > 12)) ACH.world.moveCircle(o, (o.x - p.x) / pd * 60 * dt, (o.y - p.y) / pd * 60 * dt, 4);   // no se atraviesan
    pon(o);
  }
  function pon(o) { o.dib.x = o.x; o.dib.y = o.y; o.dib.y0 = o.y; }
  function vecino(o) { for (var i = 0; i < S.ps.length; i++) { var q = S.ps[i]; if (q !== o && q.st === 'anda' && Math.abs(q.x - o.x) < 26 && Math.abs(q.y - o.y) < 26) return q; } return null; }
  function huye(o, de, t) { o.par = null; if (o.st !== 'huye') { en(o.K, o.s + 12, Q); en(o.K, o.s - 12, Q2); o.dir = Math.hypot(Q[0] - de.x, Q[1] - de.y) > Math.hypot(Q2[0] - de.x, Q2[1] - de.y) ? 1 : -1; } o.st = 'huye'; o.t = t; o.m3d.yaw = undefined; }
  // el muñequito de la vista clásica
  function pinta(g, o, cx, cy) {
    var k = LOOK[o.l], x = Math.round(o.dib.x - cx), y = Math.round(o.dib.y - cy), h = k.H, l = o.st === 'anda' || o.st === 'huye' ? Math.sin(o.fase * (o.st === 'huye' ? 16 : 8)) * 2 : 0; if (o.dead > 0.5) { g.fillStyle = k.top; g.fillRect(x - 11, y - 6, 12, 5); g.fillStyle = k.skin; g.fillRect(x + 1, y - 6, 6, 5); return; }
    g.fillStyle = 'rgba(20,12,24,.3)'; g.fillRect(x - 6, y - 1, 12, 3); g.fillStyle = k.bot; g.fillRect(x - 3, y - 10, 3, Math.round(9 + l / 2)); g.fillRect(x + 1, y - 10, 3, Math.round(9 - l / 2)); g.fillStyle = k.top; g.fillRect(x - 5, y - h + 8, 10, h - 17); g.fillStyle = k.skin; g.fillRect(x - 4, y - h, 8, 8); g.fillStyle = (k.hat || k.hair).c; g.fillRect(x - 5, y - h - 2, 10, 4);
  }

  /* =============== 5. Cada paso del juego =============== */
  function arranca() { S.W = ACH.world; S.loops = []; S.send = []; S.cars.forEach(function (v) { call(ACH.coche, 'borra', v); }); S.cars = []; S.ps = []; S.obra = OFF || !VIAS[here()] ? null : obra(); S.listo = false; S.nac = 0; }
  function censo() { S.cc = cerquita(S.loops, P.lejos - 60); S.cp = cerquita(S.send, P.lejos - 120); }
  function llena(G) { censo(); var c = cupo(G), i; S.px = G.player.x; S.py = G.player.y; for (i = S.cars.length; i < c[0]; i++) naceCarro(G, true); for (i = S.ps.length; i < c[1]; i++) nacePersona(G, true); }
  function update(G, dt) {
    if (S.W !== ACH.world) arranca(); if (OFF || !ACH.coche || !ACH.world.moveCircle) return; S.t += dt; if (S.di > 0) S.di -= dt;
    if (S.obra) { if (S.obra.next().done) { S.obra = null; S.listo = true; llena(G); } return; }
    if (!S.listo) return; var p = G.player, i;
    if (Math.abs(p.x - S.px) + Math.abs(p.y - S.py) > 400) llena(G); S.px = p.x; S.py = p.y;   // apareció en otro lado: la calle ya estaba andando
    for (i = 0; i < S.cars.length; i++) guia(G, S.cars[i], dt); for (i = 0; i < S.ps.length; i++) paso(G, S.ps[i], dt); motor(G);
    if ((S.nac -= dt) > 0) return; S.nac = 0.35; if (--S.nc < 0) { S.nc = 3; censo(); } var c = cupo(G);
    for (i = S.cars.length - 1; i >= 0; i--) { var v = S.cars[i], d = Math.hypot(v.x - p.x, v.y - p.y); if (d > P.lejos || (S.cars.length > c[0] || v.tr.q > 14) && !seVe(v.x, v.y)) quitaCarro(i); }
    for (i = S.ps.length - 1; i >= 0; i--) { var o = S.ps[i]; d = Math.hypot(o.x - p.x, o.y - p.y); if (d > P.lejos || (S.ps.length > c[1] || o.ido) && !seVe(o.x, o.y)) S.ps.splice(i, 1); }
    if (S.cars.length < c[0]) naceCarro(G); if (S.ps.length < c[1]) nacePersona(G);
  }
  // para coche.js: el carro parado (o casi) que Alexander puede llevarse
  function cerca(p) {
    var b = null, bd = 18; for (var i = 0; i < S.cars.length; i++) { var v = S.cars[i], t = TY(v); if (v.sp > 48) continue; var c = Math.cos(v.ang), s = Math.sin(v.ang), dx = p.x - v.x, dy = p.y - v.y, d = Math.hypot(Math.max(0, Math.abs(dx * c + dy * s) - t.L / 2), Math.max(0, Math.abs(-dx * s + dy * c) - t.W2 / 2)); if (d < bd) { bd = d; b = v; } } return b;
  }
  function roba(G, v) {   // el que maneja se baja por el otro lado y corre; el carro pasa a ser de los de siempre
    var i = S.cars.indexOf(v); if (i < 0) return false; var q = v.tr, t = TY(v); suelta(v); S.cars.splice(i, 1); v.tr = null; v.sp = 0; v.roll = v.pitch = 0;
    var c = Math.cos(v.ang), s = Math.sin(v.ang), w = t.W2 / 2 + 8, sd = (-(G.player.x - v.x) * s + (G.player.y - v.y) * c) > 0 ? -1 : 1, K = null, bd = 1e9, bs = 0; S.send.forEach(function (k) { for (var j = 0; j < k.p.length; j += 3) { var d = Math.hypot(k.p[j][0] - v.x, k.p[j][1] - v.y); if (d < bd) { bd = d; K = k; bs = k.d[j]; } } });
    if (K) { for (var n = 0; n < 2; n++, sd = -sd) { var x = v.x - s * w * sd, y = v.y + c * w * sd; if (ACH.world.collideCircle(x, y, 5)) continue; var o = persona(x, y, K, bs, q.look); huye(o, G.player, 6); dice(o, 'roba', true); break; } }
    return true;
  }
  // ¿ese punto toca un carro de la calle? (el carro de Alexander choca con ellos)
  function toca(x, y, r) { for (var i = 0; i < S.cars.length; i++) { var v = S.cars[i], dx = x - v.x, dy = y - v.y; if (Math.abs(dx) > 60 || Math.abs(dy) > 60) continue; var t = TY(v), c = Math.cos(v.ang), s = Math.sin(v.ang), a = Math.max(0, Math.abs(dx * c + dy * s) - t.L / 2), b = Math.max(0, Math.abs(-dx * s + dy * c) - t.W2 / 2); if (a * a + b * b < r * r) { S.hit = v; return true; } } return false; }
  function empuja(sp, c, s) {   // el golpe: lo corre un poco; si fue fuerte, el que maneja sale corriendo y deja el carro
    var v = S.hit, k = Math.abs(sp); S.hit = null; if (!v || !v.tr) return; var W = ACH.world, d = clamp(k * 0.05, 1, 9), g = sp > 0 ? 1 : -1, x = v.x + c * g * d, y = v.y + s * g * d; if (!W.collideCircle(x, y, P.r)) { v.x = x; v.y = y; } v.tr.ko = Math.max(v.tr.ko || 0, 0.5 + k / 160); v.hp = Math.max(20, v.hp - k * 0.12); if (v.tr.cl <= 0) claxon(v, 2.5);
    if (k > 150) { var G = ACH.G; if (roba(G, v)) call(ACH.coche, 'adopta', v); }
  }
  function pose(v) { var a = ACH.G ? ACH.G.alpha : 1; if (!(a >= 0 && a <= 1) || v.ox === undefined) a = 1; var k = 1 - a; return { x: v.x - (v.x - (v.ox || v.x)) * k, y: v.y - (v.y - (v.oy || v.y)) * k, ang: v.ang - wrapA(v.ang - (v.oa === undefined ? v.ang : v.oa)) * k, z: Math.sin(performance.now() / 31 + v.x) * 0.05, roll: v.roll || 0, pitch: v.pitch || 0 }; }
  function lamps() { var n = noche(), p = ACH.G && ACH.G.player, o = []; if (n < 0.15 || !p) return o; S.cars.map(function (v) { return [Math.hypot(v.x - p.x, v.y - p.y), v]; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, 3).forEach(function (q) { var v = q[1]; if (q[0] < 520) o.push({ x: v.x + Math.cos(v.ang) * (TY(v).L / 2 + 20), y: v.y + Math.sin(v.ang) * (TY(v).L / 2 + 20), s: 1.3 * n }); }); return o; }

  function faros() {   // [x, y, 1 adelante | 0 atrás]: los dos focos y las dos luces rojas de cada uno, y del que maneja Alexander
    var o = [], L = S.cars.slice(), C = ACH.coche; if (C && C.on() && !C.T[C.v().t].agua) L.push(C.v());
    L.forEach(function (v) { var q = C.pose(v), a = q.ang === undefined ? v.ang : q.ang, c = Math.cos(a), s = Math.sin(a), t = TY(v), w = t.W2 / 2 - 4; [1, -1].forEach(function (k) { [1, 0].forEach(function (f) { if (v.t === 'mototaxi' && f && k < 0) return; var d = (f ? 1 : -1) * (t.L * 0.55 + 1.4), b = v.t === 'mototaxi' && f ? 0 : w * k; o.push([q.x + c * d - s * b, q.y + s * d + c * b, f]); }); }); }); return o;
  }

  /* =============== 6. Lo que suena: un solo motor (el más cercano) y los claxons =============== */
  var M = null;
  function paneo(x, y) { var p = ACH.G.player, a = yaw(); return clamp(a === null ? (x - p.x) / 260 : Math.sin(Math.atan2(y - p.y, x - p.x) - a), -1, 1) * 0.8; }
  function motor(G) {
    var A = ACH.audio, c = A && A.ctx, i, v = null, bd = 300, p = G.player; for (i = 0; i < S.cars.length; i++) { var d = Math.hypot(S.cars[i].x - p.x, S.cars[i].y - p.y); if (d < bd) { bd = d; v = S.cars[i]; } }
    if (!c || !A.bus || !A.bus.sfx) return; if (!M) { if (!v) return; try { var a = c.createOscillator(), b = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), n = c.createStereoPanner ? c.createStereoPanner() : null; a.type = 'sawtooth'; b.type = 'square'; f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = 0; a.connect(f); b.connect(f); f.connect(g); if (n) { g.connect(n); n.connect(A.bus.sfx); } else g.connect(A.bus.sfx); a.start(); b.start(); M = { a: a, b: b, f: f, g: g, n: n }; } catch (e) { M = { mal: 1 }; } }
    if (M.mal) return; M.k = (M.k || 0) + 1; if (M.k % 6) return; var t = c.currentTime; if (!v || ACH.coche.on()) { M.g.gain.setTargetAtTime(0, t, 0.2); return; }
    var k = v.sp / 130, r = (34 + 30 * k) * (v.t === 'mototaxi' ? 1.7 : v.t === 'combi' ? 0.85 : 1), q = 1 - bd / 300; M.a.frequency.setTargetAtTime(r, t, 0.1); M.b.frequency.setTargetAtTime(r * 0.5, t, 0.1); M.f.frequency.setTargetAtTime(160 + 420 * q * (0.5 + k), t, 0.1); M.g.gain.setTargetAtTime(0.055 * q * q * (0.5 + 0.5 * k), t, 0.12); if (M.n) M.n.pan.setTargetAtTime(paneo(v.x, v.y), t, 0.1);
  }
  function calla() { if (M && M.g) try { M.g.gain.setTargetAtTime(0, ACH.audio.ctx.currentTime, 0.1); } catch (e) { /* nada */ } }
  function tono(v, d) {
    var A = ACH.audio, c = A && A.ctx; if (!c || !A.bus || !A.bus.sfx) return; try { var t = c.currentTime, k = 0.06 * Math.pow(1 - d / 420, 1.5), n = c.createStereoPanner ? c.createStereoPanner() : c.createGain(), h = v.t === 'mototaxi' ? 1.5 : v.t === 'combi' ? 0.8 : 1, dos = Math.random() < 0.5; if (n.pan) n.pan.value = paneo(v.x, v.y); n.connect(A.bus.sfx);
      [392 * h, 494 * h].forEach(function (f) { var o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(k, t + 0.02); if (dos) { g.gain.setValueAtTime(k, t + 0.1); g.gain.linearRampToValueAtTime(0.0001, t + 0.13); g.gain.linearRampToValueAtTime(k, t + 0.19); } g.gain.setValueAtTime(k, t + 0.34); g.gain.linearRampToValueAtTime(0.0001, t + 0.4); o.connect(g); g.connect(n); o.start(t); o.stop(t + 0.42); }); } catch (e) { /* nada */ }
  }
  setInterval(function () { var G = ACH.G; if (!G || G.state !== 'playing') calla(); }, 300);

  var DH = ACH.drawHooks = ACH.drawHooks || { ground: [], ysort: [], air: [], screen: [] }; if (!Array.isArray(DH.ysort)) DH.ysort = [];
  DH.ysort.push(function () { return S.ps.map(function (o) { return o.dib; }); });
  (ACH.levelHooks = ACH.levelHooks || []).push(function () { S.W = null; S.cars = []; S.ps = []; S.loops = []; S.send = []; S.obra = null; S.listo = false; calla(); });
  ACH.transito = { S: S, P: P, VIAS: VIAS, LOOK: LOOK, update: update, cars: function () { return S.cars; }, gente: function () { return S.ps; }, pose: pose, cerca: cerca, roba: roba, toca: toca, empuja: empuja, lamps: lamps, faros: faros, cupo: cupo, mode: function () { return mode; }, set: function (m) { mode = m; try { localStorage.setItem(KEY, m); } catch (e) { /* nada */ } } };
})();
