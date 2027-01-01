/* ACHORADO — js/lancha/persecucion.js → ACH.lx (CHORRILLOS.md §2, §3.2, §4.2, §7, §8): «La lancha», subnivel 2 de Chorrillos.
   Motor propio de esta página (no usa game.js), hermano de js/viaexpresa/persecucion.js: la persecución en la lancha de Don Olaya
   detrás de los piratas zombies, desde la bahía de Chorrillos (el galeón hundiéndose detrás) hasta la Playa San Isidro, con la cámara
   DETRÁS de la lancha como en el Mario Kart de la SNES (modo 7: js/lancha/modo7.js).
   · La pista es un carril en el mar marcado con boyas rojas y verdes y letreros flotantes con flechas. Todo se mide en «s» (distancia
     por el eje del carril) y «d» (de costado, + = hacia la costa, al este). Fuera del carril hay bajos y rocas (frenan y dañan); muy
     afuera, «¡POR AHÍ NO, CAUSA!» y vuelve a la última boya. Dos bifurcaciones (atajo entre rocas / mar abierto), olas que son rampa,
     corrientes de costado.
   · Tramos en el orden real (sur → norte): bahía de Chorrillos · Agua Dulce · acantilados de Barranco · Miraflores (Larcomar, parapentes)
     · hacia San Isidro · los jefes (el Capitán Panzaeburro y la Contramaestre Garúa en su lancha con cañón) · Playa San Isidro.
   · Estados: title → intro (diálogo) → playing (con la salida 3-2-1) → dead/respawn en el punto de control → jefes → fin (diálogo)
     → la escena de la Playa San Isidro (diálogo) → won (cartel) → ENTER al mapa (se abre San Isidro: cima.js TRAS.lancha).
   Debug: ACH.debug.lx.{tp(lugar | s), god(), win(), skip(), state(), dif(m), give(k, n), rapido(n), perf()}; ?lx=<punto> en la URL. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var LX = ACH.lx = ACH.lx || {};
  var ART = null, TX = LX.textos, M7 = LX.modo7;
  var W = 480, H = 270, F = M7.F, HZ = M7.HZ;
  var CAM_D = 56, CAM_H = 22;

  /* ================= La pista ================= */
  var STEP = 8, S0 = -1600;
  var S_BOSS = 36000, S_END = S_BOSS + 15000, WRAP = 6144, GATE = 192;
  var SECS = [
    { id: 'bahia', s: -99999, pano: 'bahia' }, { id: 'aguadulce', s: 6400, pano: 'aguadulce' }, { id: 'barranco', s: 13600, pano: 'barranco' },
    { id: 'miraflores', s: 21600, pano: 'miraflores' }, { id: 'sanisidro', s: 30400, pano: 'sanisidro' }, { id: 'jefes', s: S_BOSS - 200, pano: 'sanisidro' }
  ];
  var CPS = [
    { id: 'bahia', s: 0, n: 'BAHÍA DE CHORRILLOS' }, { id: 'aguadulce', s: 6400, n: 'AGUA DULCE' }, { id: 'barranco', s: 13600, n: 'BARRANCO' },
    { id: 'miraflores', s: 21600, n: 'MIRAFLORES' }, { id: 'sanisidro', s: 30400, n: 'SAN ISIDRO' }, { id: 'jefes', s: S_BOSS - 900, n: 'LOS JEFES' }
  ];
  // curvas suaves: s0, largo, giro total en grados (− = a la derecha, hacia la costa); la última endereza al norte antes de los jefes
  var CURVAS = [
    [900, 1400, -16], [2900, 1600, 22], [5000, 1200, -10], [7400, 1400, -14], [9600, 1600, 18], [12000, 1400, -8], [14200, 1200, 12],
    [18800, 1600, -20], [21000, 1200, 10], [22800, 1400, -12], [27800, 1600, 16], [30000, 1400, -14], [32200, 1600, 8]
  ];
  (function () { var sum = 0; CURVAS.forEach(function (c) { sum += c[2]; }); CURVAS.push([34000, 1200, -sum]); })();
  var FORKS = [{ s0: 15800, s1: 18200, L: 230, R: 50, hwL: 72, hwR: 28 }, { s0: 24800, s1: 27200, L: 240, R: 55, hwL: 72, hwR: 28 }];
  var OLAS = [3900, 8600, 11300, 19300, 23400, 29000, 33000];
  var CORRIENTES = [{ s0: 19900, s1: 21300, push: -55 }, { s0: 31000, s1: 32100, push: 45 }];
  var COAST_K = [[-2000, 470], [0, 500], [6400, 450], [13600, 540], [21600, 560], [30400, 540], [S_BOSS - 600, 600]];

  var NS = Math.ceil((S_END + 400 - S0) / STEP) + 2;
  var TXs = new Float64Array(NS), TYs = new Float64Array(NS), TAs = new Float64Array(NS), TCs = new Float32Array(NS);
  function ss(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  function baseHW(s) { if (s < 0) return 92; if (s > S_BOSS - 900) return 80 + 70 * ss((s - (S_BOSS - 900)) / 800); return 80; }
  function forkAt(s) { for (var i = 0; i < FORKS.length; i++) if (s > FORKS[i].s0 && s < FORKS[i].s1) return FORKS[i]; return null; }
  function forkE(s, f) { var t = (s - f.s0) / (f.s1 - f.s0); return t < 0.25 ? ss(t / 0.25) : t > 0.75 ? ss((1 - t) / 0.25) : 1; }
  var LN = { n: 1, c: [0, 0], h: [80, 80] };
  function lanes(s, out) {
    out = out || LN; var hw = baseHW(s), f = forkAt(s);
    if (!f) { out.n = 1; out.c[0] = 0; out.h[0] = hw; return out; }
    var e = forkE(s, f); out.n = 2;
    out.c[0] = -f.L * e; out.h[0] = hw - (hw - f.hwL) * e; out.c[1] = f.R * e; out.h[1] = hw - (hw - f.hwR) * e;
    return out;
  }
  // distancia al borde del carril más cercano (negativa adentro) y cuál
  var LD = { e: 0, i: 0, c: 0, h: 0 };
  function laneDist(s, d) {
    var L = lanes(s), best = 1e9;
    for (var i = 0; i < L.n; i++) { var e = Math.abs(d - L.c[i]) - L.h[i]; if (e < best) { best = e; LD.i = i; LD.c = L.c[i]; LD.h = L.h[i]; } }
    LD.e = best; return LD;
  }
  function coastBase(s) {
    for (var i = 1; i < COAST_K.length; i++) if (s < COAST_K[i][0]) { var a = COAST_K[i - 1], b = COAST_K[i]; return a[1] + (b[1] - a[1]) * ss((s - a[0]) / (b[0] - a[0])); }
    return COAST_K[COAST_K.length - 1][1];
  }
  function coastF(s) {
    var c = coastBase(s), w = 1 - ss((s - (S_BOSS - 800)) / 600);
    return c + w * (50 * Math.sin(s / 1700) + 24 * Math.sin(s / 530 + 1.3));
  }
  function secAt(s) { var k = 0; for (var i = 0; i < SECS.length; i++) if (s >= SECS[i].s) k = i; return k; }
  // zona del mar en (s, d): 0 mar abierto · 1 carril · 2 bajos · 3 rompiente · 4 arena · 5 roca/tierra
  function zoneSD(s, d, C) {
    if (d > C + 36) return 5; if (d > C) return 4; if (d > C - 34) return 3;
    var L = lanes(s), best = 1e9;
    for (var i = 0; i < L.n; i++) { var e = Math.abs(d - L.c[i]) - L.h[i]; if (e < 0) return s < -40 ? 0 : 1; if (e < best) best = e; }
    return best < 150 ? 2 : 0;
  }

  function buildTrack() {
    var x = 0, y = S0, a = Math.PI / 2, xb = 0;
    for (var i = 0; i < NS; i++) {
      var s = S0 + i * STEP;
      if (s >= S_BOSS) { a = Math.PI / 2; if (!xb) xb = x || 1e-9; x = xb; }
      TXs[i] = x; TYs[i] = y; TAs[i] = a; TCs[i] = coastF(s);
      // curvatura de esta muestra
      var k = 0;
      for (var c = 0; c < CURVAS.length; c++) { var q = CURVAS[c]; if (s >= q[0] && s < q[0] + q[1]) k += (q[2] * Math.PI / 180) * (Math.PI / (2 * q[1])) * Math.sin(Math.PI * (s - q[0]) / q[1]); }
      var am = a + k * STEP / 2;
      x += Math.cos(am) * STEP; y += Math.sin(am) * STEP; a += k * STEP;
    }
  }
  // (s, d) → mundo
  var PT = { x: 0, y: 0, a: 0 };
  function posAt(s, d, out) {
    out = out || PT;
    var fi = (s - S0) / STEP, i = Math.floor(fi); if (i < 0) i = 0; if (i > NS - 2) i = NS - 2;
    var t = fi - i, a = TAs[i] + (TAs[i + 1] - TAs[i]) * t;
    out.x = TXs[i] + (TXs[i + 1] - TXs[i]) * t + Math.sin(a) * d;
    out.y = TYs[i] + (TYs[i + 1] - TYs[i]) * t - Math.cos(a) * d;
    out.a = a; return out;
  }
  function headingAt(s) { var i = Math.max(0, Math.min(NS - 1, Math.round((s - S0) / STEP))); return TAs[i]; }
  function coastAt(s) { var i = Math.max(0, Math.min(NS - 1, Math.round((s - S0) / STEP))); return TCs[i]; }
  // mundo → (s, d), buscando cerca de la última muestra conocida
  function locate(o) {
    var i0 = o.i == null ? -1 : o.i, best = -1, bd = 1e18, a, b;
    if (i0 < 0) { a = 0; b = NS - 1; for (var j = a; j <= b; j += 8) { var dx = o.x - TXs[j], dy = o.y - TYs[j], dd = dx * dx + dy * dy; if (dd < bd) { bd = dd; best = j; } } i0 = best; }
    a = Math.max(0, i0 - 12); b = Math.min(NS - 1, i0 + 12); bd = 1e18;
    for (var k = a; k <= b; k++) { var ex = o.x - TXs[k], ey = o.y - TYs[k], e2 = ex * ex + ey * ey; if (e2 < bd) { bd = e2; best = k; } }
    var ta = TAs[best], fx = Math.cos(ta), fy = Math.sin(ta), rx = o.x - TXs[best], ry = o.y - TYs[best];
    o.i = best; o.s = S0 + best * STEP + rx * fx + ry * fy; o.d = rx * Math.sin(ta) - ry * Math.cos(ta);
    return o;
  }

  /* ================= La rejilla de zonas para el modo 7 ================= */
  var CELL = 8;
  function buildZones() {
    var minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9, P = { x: 0, y: 0, a: 0 };
    for (var s = S0; s < S_END; s += 64) { var C = coastF(s);
      [-1400, C + 520].forEach(function (d) { posAt(s, d, P); if (P.x < minx) minx = P.x; if (P.x > maxx) maxx = P.x; if (P.y < miny) miny = P.y; if (P.y > maxy) maxy = P.y; }); }
    var ox = Math.floor(minx / CELL) * CELL - CELL * 4, oy = Math.floor(miny / CELL) * CELL - CELL * 4;
    var gw = Math.ceil((maxx - ox) / CELL) + 8, gh = Math.ceil((maxy - oy) / CELL) + 8;
    var g = new Uint8Array(gw * gh); g.fill(255);
    for (var s2 = S0; s2 < S_END; s2 += 5) {
      var fi = (s2 - S0) / STEP, i = Math.min(NS - 2, Math.floor(fi)), t = fi - i;
      var a = TAs[i] + (TAs[i + 1] - TAs[i]) * t, cx = TXs[i] + (TXs[i + 1] - TXs[i]) * t, cy = TYs[i] + (TYs[i + 1] - TYs[i]) * t;
      var nx = Math.sin(a), ny = -Math.cos(a), C2 = coastF(s2), dmax = C2 + 520;
      for (var d = -1400; d < dmax; d += 5) {
        var gx = ((cx + nx * d - ox) / CELL) | 0, gy = ((cy + ny * d - oy) / CELL) | 0;
        if (gx < 0 || gy < 0 || gx >= gw || gy >= gh) continue;
        g[gy * gw + gx] = zoneSD(s2, d, C2);
      }
    }
    // lo que no tocó ninguna muestra: tierra al este de la costa, mar abierto al oeste
    for (var y = 0; y < gh; y++) {
      var o = y * gw, x2 = gw - 1;
      while (x2 >= 0 && g[o + x2] === 255) { g[o + x2] = 5; x2--; }
      for (var x3 = 0; x3 < gw; x3++) if (g[o + x3] === 255) g[o + x3] = 0;
    }
    M7.setZones(g, gw, gh, ox, oy, CELL, 0, 5);
  }

  /* ================= Decorado fijo (ordenado por s): boyas, letreros, rocas, costa, muelles, botes, el galeón ================= */
  var DECOR = [];
  function hash(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function addDecor(o) { DECOR.push(o); return o; }
  var SIGNS = [];
  function buildDecor() {
    DECOR = [];
    var L = { n: 1, c: [0, 0], h: [0, 0] };
    // boyas: cada GATE, rojas del lado del mar (izquierda) y verdes del lado de la costa (derecha)
    for (var g = 0; g * GATE < S_END; g++) {
      var s = g * GATE; lanes(s, L);
      for (var i = 0; i < L.n; i++) {
        addDecor({ k: 'boya', s: s, d: L.c[i] - L.h[i] - 3, img: 'boyaR', ww: 5, cw: 3 });
        addDecor({ k: 'boya', s: s, d: L.c[i] + L.h[i] + 3, img: 'boyaV', ww: 5, cw: 3 });
      }
    }
    // rocas en los bajos (en la zona de los jefes, un patrón que se repite cada WRAP)
    var r = 0;
    for (var s2 = 200; s2 < S_END; s2 += 46) {
      var sr = s2 >= S_BOSS ? S_BOSS + ((s2 - S_BOSS) % WRAP) : s2, h1 = hash(sr * 0.37 + 3), h2 = hash(sr * 0.91 + 7), C = coastF(s2);
      lanes(s2, L);
      var f = forkAt(s2);
      if (f && forkE(s2, f) > 0.6) {   // el islote entre los dos caminos: muchas rocas; y rocas al borde del atajo
        var a0 = L.c[0] + L.h[0] + 16, a1 = L.c[1] - L.h[1] - 14;
        for (var dd = a0; dd < a1; dd += 26 + h1 * 14) addDecor({ k: 'roca', s: s2 + h2 * 20, d: dd + (hash(dd + s2) - 0.5) * 10, img: (r++) % 3, ww: 12 + hash(dd * 3 + s2) * 8, cw: 5 });
        if (h2 < 0.75) addDecor({ k: 'roca', s: s2, d: L.c[1] + L.h[1] + 12 + h1 * 30, img: (r++) % 3, ww: 11 + h2 * 6, cw: 5 });
        continue;
      }
      if (s2 < 0) continue;
      if (h1 < 0.5) { var dl = -(L.h[0] + 18 + h2 * 130); addDecor({ k: 'roca', s: s2, d: dl, img: (r++) % 3, ww: 11 + h1 * 12, cw: 5 }); }
      if (h2 < 0.55) { var dr = L.h[0] + 18 + h1 * 140; if (dr < C - 70) addDecor({ k: 'roca', s: s2 + 20, d: dr, img: (r++) % 3, ww: 10 + h2 * 12, cw: 5 }); }
    }
    // la costa: carteles cada 256 (patrón fijo en la zona de los jefes)
    for (var s3 = -1500; s3 < S_END + 6000; s3 += 256) {
      var sc = s3 >= S_BOSS ? S_BOSS + ((s3 - S_BOSS) % WRAP) : s3, sec = SECS[secAt(sc)].pano, v = (hash(Math.round(sc / 256) * 1.7) * 3) | 0;
      addDecor({ k: 'costa', s: s3, d: coastAt(Math.min(s3, S_END)) + 70, img: sec, v: v, ww: 330, far: true });
    }
    addDecor({ k: 'costa', s: 24200, d: coastAt(24200) + 40, img: 'larcomar', ww: 380, far: true });
    // muelles, botes de pescadores y el galeón
    addDecor({ k: 'deco', s: 260, d: coastAt(260) - 150, img: 'muelle', ww: 280, far: true });
    addDecor({ k: 'deco', s: 1700, d: coastAt(1700) - 130, img: 'muelleRegatas', ww: 240, far: true });
    for (var b = 0; b < 9; b++) addDecor({ k: 'deco', s: -300 + b * 330, d: coastAt(b * 330) - 120 - hash(b * 9) * 170, img: 'bote', v: b % 4, ww: 13 });
    addDecor({ k: 'galeon', s: -560, d: -140, img: 'galeon', ww: 250, far: true });
    // surfistas en Miraflores
    for (var u = 0; u < 10; u++) addDecor({ k: 'surf', s: 22000 + u * 760, d: coastAt(22000 + u * 760) - 70 - hash(u) * 40, img: 'surfista', ww: 7, ph: u });
    // olas rampa (de borde a borde del carril)
    OLAS.forEach(function (s4) { lanes(s4, L); addDecor({ k: 'ola', s: s4, d: 0, img: 'ola', ww: 2 * L.h[0] + 30 }); });
    // letreros flotantes con flechas
    SIGNS = [];
    function sign(s5, side, txt, mode) { lanes(s5, L); var d5 = side < 0 ? L.c[0] - L.h[0] - 30 : L.c[L.n - 1] + L.h[L.n - 1] + 30; SIGNS.push({ k: 'sign', s: s5, d: d5, txt: txt, mode: mode }); }
    CURVAS.forEach(function (c) { if (c[0] > 0 && c[0] < S_BOSS - 600 && Math.abs(c[2]) > 9) { var right = c[2] < 0; sign(c[0] - 260, right ? -1 : 1, right ? '→ →' : '← ←'); } });
    var LT = ART.LETREROS;   // los textos viven en arte.js: se quedan en español, como los letreros de la calle (IDIOMAS.md)
    [[6000, LT.aguadulce], [13200, LT.barranco], [21200, LT.miraflores], [30000, LT.sanisidro]].forEach(function (q) { sign(q[0], 1, '→ ' + q[1]); sign(q[0] + 30, -1, '↑ ' + q[1]); });
    FORKS.forEach(function (f2) {
      sign(f2.s0 - 360, -1, LT.mar); sign(f2.s0 - 360, 1, LT.atajo);
      SIGNS.push({ k: 'sign', s: f2.s0 + 520, d: (-f2.L + f2.hwL + f2.R - f2.hwR) / 2 - 10, txt: LT.rocas, mode: 'peligro' });
    });
    sign(S_BOSS - 1200, -1, '↑ ' + LT.sanisidro); sign(S_BOSS - 1200, 1, LT.piratas, 'peligro');
    sign(60, 1, LT.norte);
    SIGNS.forEach(function (q) { var im = ART.letrero(q.txt, q.mode); q.img = im; q.ww = im.width * 0.9; q.cw = q.ww * 0.35; DECOR.push(q); });
    DECOR.sort(function (a, b2) { return a.s - b2.s; });
  }
  function decorFrom(s) { var lo = 0, hi = DECOR.length; while (lo < hi) { var m = (lo + hi) >> 1; if (DECOR[m].s < s) lo = m + 1; else hi = m; } return lo; }

  // cosas fijas que se vuelven entidades al acercarse: lobos marinos en su boya, cajas (y premios en los atajos)
  var STATIC = [];
  function buildStatic() {
    STATIC = [];
    var L = { n: 1, c: [0, 0], h: [0, 0] };
    for (var s = 2600; s < S_BOSS - 1400; s += 1500 + hash(s) * 500) {
      if (forkAt(s) || forkAt(s + 300)) continue;
      lanes(s, L); var side = hash(s * 2) < 0.5 ? -1 : 1, dd = side * (L.h[0] - 12 - hash(s * 3) * 40);
      STATIC.push({ s: s, d: dd, k: 'lobo' });
    }
    var items = ['casco', 'botellas', 'turbo', 'sencillo', 'casco', 'balas', 'botellas', 'turbo'];
    for (var s2 = 1800, n = 0; s2 < S_BOSS - 1000; s2 += 1300 + hash(s2 * 5) * 600, n++) {
      if (forkAt(s2)) continue;
      lanes(s2, L); STATIC.push({ s: s2, d: (hash(s2 * 7) - 0.5) * L.h[0] * 1.4, k: 'caja', item: items[n % items.length] });
    }
    FORKS.forEach(function (f) {   // premios del atajo (estrecho, entre rocas)
      [0.4, 0.55, 0.7].forEach(function (t, j) { STATIC.push({ s: f.s0 + (f.s1 - f.s0) * t, d: f.R, k: 'caja', item: ['balas', 'casco', 'turbo'][j] }); });
    });
    STATIC.sort(function (a, b) { return a.s - b.s; });
  }

  /* ================= Dificultad (como la Vía Expresa: muy pasable en fácil) ================= */
  var DIFS = {
    papaya:   { dmg: 0.4,  tele: 1.7,  atk: 1.7,  tope: 0.45, every: 1.7,  regen: 2.5, bossHp: 26, bossTele: 1.6,  aim: 1.7, catMul: 0.4,  heat: 5,   assist: 1,   eHp: 0.6, cd: 0.12 },
    tranqui:  { dmg: 0.55, tele: 1.45, atk: 1.45, tope: 0.6,  every: 1.4,  regen: 1.2, bossHp: 38, bossTele: 1.35, aim: 1.35, catMul: 0.55, heat: 6,   assist: 0.6, eHp: 0.8, cd: 0.13 },
    achorado: { dmg: 0.8,  tele: 1.2,  atk: 1.2,  tope: 0.8,  every: 1.15, regen: 0,   bossHp: 54, bossTele: 1.15, aim: 1,   catMul: 0.75, heat: 7.5, assist: 0,   eHp: 1,   cd: 0.14 },
    bravazo:  { dmg: 1,    tele: 1,    atk: 1,    tope: 1,    every: 1,    regen: 0,   bossHp: 70, bossTele: 1,    aim: 0.8, catMul: 1,    heat: 9,   assist: 0,   eHp: 1.25, cd: 0.15 }
  };
  function difId() {
    var m = null;
    try { if (ACH.dif && typeof ACH.dif.get === 'function') m = ACH.dif.get(); } catch (e) { m = null; }
    if (!m) try { var o = JSON.parse(window.localStorage.getItem('achorado.opciones.v1') || '{}'); m = o && o.dif; } catch (e) { m = null; }
    return DIFS[m] ? m : 'achorado';
  }
  var D = DIFS.achorado;
  function readDif() { D = DIFS[difId()]; return D; }

  /* ================= Tipos ================= */
  // ww: ancho en el mundo (dibujo) · cw/cl: medio ancho y medio largo de choque · dmg: daño al chocar · v: velocidad base por el carril
  var TIPOS = {
    moto:      { hp: 2,  ww: 9,  cw: 4,  cl: 6,  dmg: 5,  fans: 1, spr: 'moto', vehi: true },
    lanchaP:   { hp: 6,  ww: 15, cw: 7,  cl: 10, dmg: 8,  fans: 3, spr: 'lanchaP', vehi: true },
    chalana:   { hp: 3,  ww: 15, cw: 7,  cl: 8,  dmg: 6,  fans: 2, spr: 'chalana', vehi: true },
    balandra:  { hp: 14, ww: 21, cw: 9,  cl: 14, dmg: 16, fans: 5, spr: 'balandra', vehi: true },
    parapente: { hp: 2,  ww: 16, cw: 8,  cl: 8,  fans: 2, spr: 'parapente', air: true },
    barril:    { hp: 1,  ww: 5,  cw: 3,  cl: 3,  dmg: 8,  spr: 'barril' },
    red:       { hp: 1,  ww: 16, cw: 8,  cl: 3,  spr: 'red' },
    caja:      { hp: 1,  ww: 6,  cw: 5,  cl: 5,  spr: 'caja' },
    nevera:    { hp: 1,  ww: 9,  cw: 4,  cl: 4,  deco: true },   // las neveras de la doctora, flotando (nado.js)
    lobo:      { hp: 1,  ww: 9,  cw: 4,  cl: 4,  dmg: 4,  spr: 'lobo' },
    pelicano:  { hp: 1,  ww: 7,  air: true, deco: true, spr: 'pelicano' },
    guanay:    { hp: 1,  ww: 3,  air: true, deco: true, spr: 'guanay' },
    capitan:   { hp: 1,  ww: 11, deco: true, spr: 'capitanAgua' }
  };

  /* ================= Estado ================= */
  var G = LX.G = {
    state: 'title', t: 0, ents: [], shots: [], eshots: [], fx: [], p: null, cp: 0, fans: 0, deaths: 0, datos: {}, ruta: 0, boss: null, god: false,
    wonT: 0, deadT: 0, shake: 0, spawn: {}, mouse: { x: 240, y: 150, on: false, down: false }, timePlayed: 0, sec: 0, secPrev: 0, secMix: 0,
    salida: 0, loro: null, board: null, warn: null, scene: null, flashT: 0, stIdx: 0, olaDone: {}, bajosT: 0
  };
  var carryIn = null;
  var cam = { x: 0, y: 0, a: Math.PI / 2, h: CAM_H, hz: HZ, fx: 0, fy: 1, rx: 1, ry: 0 };

  var NADO = LX.nado;   // nadar, subirse y el destino (nado.js)
  function newPlayer(s) {
    var o = { s: s, d: 0, x: 0, y: 0, a: headingAt(s), v: 0, st: 0, z: 0, vz: 0, hp: 100, max: 100, turbo: 100, heat: 0, hot: false, bot: 6, cool: 0, bcool: 0,
      hitT: 0, slowT: 0, flash: 0, inv: 1.5, balasT: 0, i: null, zone: 1, hopCd: 0, calmT: 0, frame: 0, ft: 0, bank: 0 };
    posAt(s, 0); o.x = PT.x; o.y = PT.y; locate(o);
    return o;
  }

  /* ================= Utilidades ================= */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function sfx(n, d) { try { if (ACH.audio && ACH.audio.emit) ACH.audio.emit(n, d); } catch (e) { /* sin audio */ } }
  function tr(s) { try { return ACH.i18n && ACH.i18n.t ? ACH.i18n.t(s) : s; } catch (e) { return s; } }
  function $(id) { return document.getElementById(id); }
  function kmh(v) { return Math.round(v * 0.32); }
  function angDiff(a, b) { var d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }

  /* ================= Sonidos propios ================= */
  (function recetas() {
    var A = ACH.audio = ACH.audio || {}; var Rr = A.recipes = A.recipes || {};
    function env(g, t, a, d, peak) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
    function noise(ctx, sec, pw) { var n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(1, n, ctx.sampleRate), ch = b.getChannelData(0); for (var i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, pw); var s = ctx.createBufferSource(); s.buffer = b; return s; }
    Rr['lx.canon'] = function (ctx, out, d) {   // el cañoncito de proa: «¡pum!» seco
      var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), big = d && d.big;
      o.type = 'square'; o.frequency.setValueAtTime(big ? 150 : 220, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.1);
      env(g, t, 0.003, 0.12, big ? 0.3 : 0.2); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.18);
      var s = noise(ctx, 0.1, 3), f = ctx.createBiquadFilter(), g2 = ctx.createGain(); f.type = 'lowpass'; f.frequency.value = 1800; g2.gain.value = 0.25;
      s.connect(f); f.connect(g2); g2.connect(out); s.start(t); return 0.18;
    };
    Rr['lx.canon'].cooldown = 0.05;
    Rr['lx.splash'] = function (ctx, out, d) {   // agua: chapuzón
      var t = ctx.currentTime, big = d && d.big, s = noise(ctx, big ? 0.9 : 0.45, 1.4), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.frequency.setValueAtTime(big ? 900 : 1400, t); f.frequency.exponentialRampToValueAtTime(300, t + (big ? 0.8 : 0.4)); f.Q.value = 0.8;
      g.gain.value = big ? 0.55 : 0.35; s.connect(f); f.connect(g); g.connect(out); s.start(t); return big ? 0.9 : 0.45;
    };
    Rr['lx.splash'].cooldown = 0.06;
    Rr['lx.boom'] = function (ctx, out) {
      var t = ctx.currentTime, s = noise(ctx, 0.8, 1.6), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'lowpass'; f.frequency.setValueAtTime(1300, t); f.frequency.exponentialRampToValueAtTime(110, t + 0.7); g.gain.value = 0.7;
      s.connect(f); f.connect(g); g.connect(out); s.start(t); return 0.8;
    };
    Rr['lx.boom'].cooldown = 0.07;
    Rr['lx.ladrido'] = function (ctx, out) {   // el lobo marino: «¡orf, orf!»
      var t = ctx.currentTime;
      [0, 0.22].forEach(function (dt) {
        var o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(320, t + dt); o.frequency.exponentialRampToValueAtTime(150, t + dt + 0.14);
        f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 2; env(g, t + dt, 0.01, 0.15, 0.3);
        o.connect(f); f.connect(g); g.connect(out); o.start(t + dt); o.stop(t + dt + 0.2);
      });
      return 0.45;
    };
    Rr['lx.ladrido'].cooldown = 0.3;
    Rr['lx.motor'] = function (ctx, out, d) {   // el fuera de borda: zumbido que sube con la velocidad
      var o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0.045;
      lfo.frequency.value = 9; lg.gain.value = 0.012; lfo.connect(lg); lg.connect(g.gain);
      o.connect(f); o2.connect(f); f.connect(g); g.connect(out); o.start(); o2.start(); lfo.start();
      function set(p) { var sp = clamp(+((p && p.speed) || 0), 0, 1.3), t = ctx.currentTime; o.frequency.setTargetAtTime(70 + sp * 90, t, 0.1); o2.frequency.setTargetAtTime(35 + sp * 45, t, 0.1); f.frequency.setTargetAtTime(380 + sp * 900, t, 0.1); }
      set(d);
      var stop = function () { try { g.gain.setTargetAtTime(0, ctx.currentTime, 0.03); o.stop(ctx.currentTime + 0.1); o2.stop(ctx.currentTime + 0.1); lfo.stop(ctx.currentTime + 0.1); } catch (e) { /* nada */ } };
      stop.set = set; return stop;
    };
    Rr['lx.motor'].loop = true;
  })();
  var motorLoop = null;
  function motorSound(on) {
    try {
      if (on && !motorLoop && ACH.audio && ACH.audio.loop) motorLoop = ACH.audio.loop('lx.motor', { speed: 0.4 });
      if (!on && motorLoop) { motorLoop.stop(); motorLoop = null; }
    } catch (e) { motorLoop = null; }
  }

  /* ================= Entidades ================= */
  function spawn(k, s, d, o) {
    var T = TIPOS[k], e = { k: k, s: s, d: d, v: 0, vd: 0, z: 0, hp: Math.max(1, Math.round(T.hp * (T.vehi ? D.eHp : 1))), t: 0, ph: Math.random() * 6.28,
      flash: 0, act: null, actT: 0, cd: rnd(1.5, 3) * D.atk, dead: false, wx: 0, wy: 0, stun: 0, hitCd: 0, var: (Math.random() * 8) | 0 };
    e.max = e.hp;
    if (o) for (var i in o) e[i] = o[i];
    G.ents.push(e); return e;
  }
  function vivos(ai) { var n = 0; for (var i = 0; i < G.ents.length; i++) if (!G.ents[i].dead && G.ents[i].ai === ai) n++; return n; }
  function laneSpot(s, spread) { var L = lanes(s), i = (Math.random() * L.n) | 0; return L.c[i] + (Math.random() - 0.5) * 2 * L.h[i] * (spread || 0.8); }
  function chaser(k) {   // desde atrás (fuera de cámara)
    var p = G.p, side = Math.random() < 0.5 ? -1 : 1;
    return spawn(k, p.s - 150 - rnd(0, 60), p.d + side * rnd(30, 70), { v: p.v + 40, ai: 'caza', side: side, off: k === 'moto' ? rnd(-6, 30) : rnd(-4, 16) });
  }
  function ahead(k, o) { var p = G.p, s = p.s + rnd(1500, 1900); var e = spawn(k, s, laneSpot(s), o); return e; }

  function spawner(dt) {
    var p = G.p, S = G.spawn, boss = G.boss && !G.boss.dead, k = clamp(p.s / S_BOSS, 0, 1);
    if (p.s < 700 || G.salida > 0 || (G.boss && G.boss.dead)) return;
    if (G.nado && vivos('caza') > 0) return;
    function every(id, sec, fn) { S[id] = (S[id] == null ? rnd(0.5, sec) : S[id]) - dt; if (S[id] <= 0) { S[id] = sec * rnd(0.75, 1.25); fn(); } }
    var f = forkAt(p.s + 300), sec = SECS[secAt(p.s)].id;
    var tope = Math.max(1, Math.round((boss ? 1.5 : 2 + k * 3) * D.tope)), ev = D.every;
    if (vivos('caza') < tope) {
      if (p.s > 3600) every('moto', (boss ? 7 : 6 - 2.4 * k) * ev, function () { chaser('moto'); });
      if (p.s > 8200 && !boss && !G.ents.some(function (e) { return e.k === 'lanchaP' && !e.dead; })) every('lanchaP', (10 - 3 * k) * ev, function () { chaser('lanchaP'); });   // de a una
    }
    if (boss) { every('pel', 9, pelicanos); return; }
    // en el mar abierto de las bifurcaciones hay más piratas; en el atajo, menos
    var openSea = f && p.d < -60, atajo = f && p.d > -20;
    if (vivos('lento') < Math.round(3 * D.tope) + 1) every('chalana', (atajo ? 9 : openSea ? 3.4 : 5.2 - 1.4 * k) * ev, function () { ahead('chalana', { ai: 'lento', v: 26 }); });
    if (p.s > 13800) every('balandra', (16 - 4 * k) * ev, function () { if (!atajo) ahead('balandra', { ai: 'balandra', v: 64 }); });
    if (sec === 'miraflores') every('parapente', 4.8 * ev, function () { var s = p.s + rnd(1300, 1700); spawn('parapente', s, rnd(-60, 160), { ai: 'aire', z: rnd(50, 64), v: 40, cd: rnd(0.5, 1.5) }); });
    every('barril', 4.2, function () { ahead('barril', { ai: 'quieto' }); });
    if (p.s > 2400) every('red', 6.5, function () { ahead('red', { ai: 'quieto' }); });
    every('pel', 7, pelicanos);
  }
  function pelicanos() {
    var p = G.p, s = p.s + rnd(700, 1200), d = rnd(-300, 260), vd = Math.random() < 0.5 ? -46 : 46, n = 3 + ((Math.random() * 3) | 0);
    if (Math.random() < 0.3) { for (var g = 0; g < 9; g++) spawn('guanay', s + rnd(-40, 40), d + rnd(-40, 40), { ai: 'vuela', z: rnd(60, 80), v: 120, vd: vd * 1.4, life: 14 }); return; }
    for (var i = 0; i < n; i++) spawn('pelicano', s + i * 9, d - vd * 0.15 * i, { ai: 'vuela', z: 22 + i * 2, v: 60, vd: vd, life: 16 });
  }
  function feedStatic() {   // lobos y cajas que ya están cerca
    var p = G.p;
    while (G.stIdx < STATIC.length && STATIC[G.stIdx].s < p.s + 1700) {
      var q = STATIC[G.stIdx++]; if (q.s < p.s - 50) continue;
      if (q.k === 'lobo') spawn('lobo', q.s, q.d, { ai: 'lobo' });
      else spawn('caja', q.s, q.d, { ai: 'quieto', item: q.item });
    }
  }

  /* ================= Disparos ================= */
  function fireCannon(dirA) {
    var p = G.p; if (p.cool > 0 || G.state !== 'playing' || G.salida > 0) return;
    if (G.board) { toast(TX.aviso.abordaje); p.cool = 0.4; return; }
    if (p.hot) return;
    var big = p.balasT > 0, sp = 640;
    var bx = p.x + Math.cos(p.a) * 9, by = p.y + Math.sin(p.a) * 9;
    G.shots.push({ k: 'canon', x: bx, y: by, z: 5, vx: Math.cos(dirA) * sp + Math.cos(p.a) * p.v, vy: Math.sin(dirA) * sp + Math.sin(p.a) * p.v, life: 1.05, big: big });
    p.cool = D.cd * (big ? 0.85 : 1); p.recoil = 0.08;
    if (!big) { p.heat += D.heat; if (p.heat >= 100) { p.heat = 100; p.hot = true; toast(TX.aviso.recalento); sfx('pole.spark'); } }
    p.heatT = 0;
    G.fx.push({ k: 'boca', x: bx, y: by, z: 6, t: 0, life: 0.07 });
    sfx('lx.canon', { big: big });
    if (G.loro && G.loro.t > 0.15) { G.loro.flee = true; }
  }
  // ayudita de puntería: el blanco más cercano en un cono adelante
  function aimAssist(baseA, cone) {
    var p = G.p, best = null, bs = 1e9;
    function test(wx, wy, sc, wide) {
      var dx = wx - p.x, dy = wy - p.y, dist = Math.sqrt(dx * dx + dy * dy); if (dist < 20 || dist > 950) return;
      var ang = Math.atan2(dy, dx), da = Math.abs(angDiff(ang, baseA)); if (da > cone * (wide || 1)) return;
      var sc2 = dist * (1 + da * 6) * sc; if (sc2 < bs) { bs = sc2; best = ang; }
    }
    for (var i = 0; i < G.ents.length; i++) { var e = G.ents[i], T = TIPOS[e.k]; if (e.dead || T.deco || e.k === 'caja' || e.k === 'lobo' || e.dive > 0) continue; test(e.wx, e.wy, e.k === 'barril' ? 1.3 : 1); }
    var B = G.boss; if (B && !B.dead && B.on) test(B.wx, B.wy, 0.7, 1.8);   // al jefe se le apunta con más ayudita
    return best == null ? baseA : best;
  }
  function fireForward() { var p = G.p; fireCannon(aimAssist(p.a, 0.2 * D.aim)); }
  function fireMouse() {
    var p = G.p, m = G.mouse, da = Math.atan((m.x - W / 2) / F);
    var a = cam.a - da; fireCannon(aimAssist(a, 0.07 * D.aim));
  }
  function throwBack() {
    var p = G.p; if (p.bcool > 0 || G.state !== 'playing' || G.salida > 0) return;
    if (p.bot <= 0) { toast(TX.aviso.sinBotellas); p.bcool = 0.6; return; }
    p.bot--; p.bcool = 0.5; sfx('molotov.throw');
    if (G.board) { boardOff(); }
    var ba = p.a + Math.PI + rnd(-0.15, 0.15), dist = 58;
    // cae al costado-atrás, donde vienen pegados los perseguidores
    var best = null; G.ents.forEach(function (e) { if (!e.dead && e.ai === 'caza' && e.s < p.s + 14 && e.s > p.s - 120) { if (!best || Math.abs(e.s - p.s) < Math.abs(best.s - p.s)) best = e; } });
    var ts = best ? best.s : p.s - dist, td = best ? best.d : p.d + rnd(-10, 10);
    G.eshots.push({ k: 'botella', mine: true, s0: p.s, d0: p.d, z0: 8, ts: ts, td: td, T: 0.45, t: 0, r: 24 });
  }

  function boom(s, d, r, dmg, mine) {
    posAt(s, d); var bx = PT.x, by = PT.y;
    G.fx.push({ k: 'boom', x: bx, y: by, z: 0, r: r, t: 0, life: 0.5 });
    for (var i = 0; i < 10; i++) G.fx.push({ k: 'gota', x: bx, y: by, z: 2, vx: rnd(-40, 40), vy: rnd(-40, 40), vz: rnd(40, 110), t: 0, life: 0.8, c: '#e8f0ec' });
    sfx('lx.boom'); G.shake = Math.max(G.shake, 3);
    if (mine) {
      G.ents.forEach(function (e) { if (!e.dead && !TIPOS[e.k].deco && e.k !== 'caja' && e.k !== 'lobo' && Math.abs(e.s - s) < r + TIPOS[e.k].cl && Math.abs(e.d - d) < r + TIPOS[e.k].cw) hurt(e, dmg); });
      var B = G.boss; if (B && B.on && !B.dead && Math.abs(B.s - s) < r + 14 && Math.abs(B.d - d) < r + 15) bossHurt(dmg);
    }
  }
  function splash(x, y, big) {
    for (var i = 0; i < (big ? 16 : 7); i++) G.fx.push({ k: 'gota', x: x, y: y, z: 1, vx: rnd(-30, 30), vy: rnd(-30, 30), vz: rnd(30, big ? 120 : 80), t: 0, life: 0.7, c: i % 3 ? '#e8f0ec' : '#a8c8c4' });
  }

  /* ================= Daño ================= */
  function hurt(e, d) {
    if (e.dead) return;
    var T = TIPOS[e.k];
    if (e.k === 'lobo') { lobito(e); return; }
    if (T.deco) return;
    if (e.k === 'caja') return;
    e.hp -= d; e.flash = 0.12;
    if (e.hp > 0) { if (T.vehi) { sfx('stone.hit.metal'); e.v -= 50; } return; }
    e.dead = true;
    if (T.fans) addFans(T.fans, e);
    if (e.k === 'barril') { boom(e.s, e.d, 30, 3, true); return; }
    if (e.k === 'red') { sfx('glass.crunch'); return; }
    // los piratas vencidos se tiran al agua (de cuento): la lancha queda flotando vacía y se va
    G.fx.push({ k: 'chapuzon', s: e.s, d: e.d, z: e.z, t: 0, life: 1.1, spr: T.spr, ww: T.ww, v: e.v * 0.4 });
    posAt(e.s, e.d); splash(PT.x, PT.y, e.k === 'balandra');
    sfx('lx.splash', { big: e.k === 'balandra' });
    if (Math.random() < (e.k === 'balandra' ? 1 : 0.3)) spawn('caja', e.s + 30, e.d, { ai: 'quieto', item: pickItem() });
  }
  function lobito(e) {   // al lobo marino no se le hace nada: ladra y se zambulle
    if (e.dive > 0) return;
    e.dive = 2.4; e.bark = 0.6; sfx('lx.ladrido');
    posAt(e.s, e.d); splash(PT.x, PT.y, false);
    G.fx.push({ k: 'txt', x: PT.x, y: PT.y, z: 16, t: 0, life: 0.9, s: tr('¡ARF!') });
    if (!G.loboToast) { G.loboToast = true; toast(TX.aviso.lobo); }
  }
  function addFans(n, e) { G.fans += n; posAt(e.s, e.d); G.fx.push({ k: 'txt', x: PT.x, y: PT.y, z: (e.z || 0) + 14, t: 0, life: 0.8, s: '+' + n }); }
  function hurtPlayer(d, why, src) {
    var p = G.p; d *= D.dmg; G.dmgLog = G.dmgLog || {}; var lk = why + (src ? ':' + src : ''); G.dmgLog[lk] = Math.round((G.dmgLog[lk] || 0) + d);   // ACH.debug.lx.state().dmg
    if (G.god || G.state !== 'playing' || d <= 0 || p.inv > 0 || (G.boss && G.boss.dead)) return;
    p.hp -= d; p.calmT = 0; p.flash = 0.25; G.shake = Math.max(G.shake, Math.min(7, 2 + d / 3));
    var el = $('hurt'); if (el) { el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }
    sfx(why === 'golpe' ? 'player.hurt' : 'prop.hit.metal');
    try { var gp = padObj(); if (gp && gp.vibrationActuator) gp.vibrationActuator.playEffect('dual-rumble', { duration: 120, strongMagnitude: 0.6, weakMagnitude: 0.4 }); } catch (e) { /* nada */ }
    if (p.hp <= 0) die();
  }
  function pickItem() { var p = G.p, r = Math.random(); if (p.hp < 55 && r < 0.45) return 'casco'; if (r < 0.3) return 'botellas'; if (r < 0.5) return 'turbo'; if (r < 0.65) return 'balas'; if (r < 0.85) return 'casco'; return 'sencillo'; }
  function take(it) {
    var p = G.p; sfx('loot.pickup');
    if (it === 'casco') { p.hp = Math.min(p.max, p.hp + 25); toast(TX.aviso.casco); }
    else if (it === 'botellas') { p.bot = Math.min(12, p.bot + 4); toast(TX.aviso.botellas); }
    else if (it === 'turbo') { p.turbo = 100; toast(TX.aviso.turbo); }
    else if (it === 'balas') { p.balasT = 8; p.heat = 0; p.hot = false; toast(TX.aviso.balas); }
    else { G.sencillo = (G.sencillo || 0) + 1 + ((Math.random() * 3) | 0); sfx('loot.coins'); toast(TX.aviso.sencillo); }
  }

  /* ================= Teclado, táctil y mando ================= */
  var K = {};
  function key(c) { return !!K[c]; }
  var TOUCH = { left: false, right: false, thr: false, brk: false, fw: false, bk: false, turbo: false, hop: false };
  var PAD = { steer: 0, thr: false, brk: false, fw: false, bk: false, turbo: false, hop: false, prev: {} };
  function padObj() { try { var ps = navigator.getGamepads ? navigator.getGamepads() : []; for (var i = 0; i < ps.length; i++) if (ps[i] && ps[i].connected) return ps[i]; } catch (e) { /* nada */ } return null; }
  function pollPad() {
    var gp = padObj(); if (!gp) { PAD.steer = 0; PAD.thr = PAD.brk = PAD.fw = PAD.bk = PAD.turbo = false; return; }
    function b(i) { var q = gp.buttons[i]; return !!(q && (q.pressed || q.value > 0.4)); }
    var ax = gp.axes && gp.axes.length ? gp.axes[0] : 0; if (Math.abs(ax) < 0.18) ax = 0;
    PAD.steer = clamp(ax + (b(15) ? 1 : 0) - (b(14) ? 1 : 0), -1, 1);
    PAD.thr = b(7) || b(12); PAD.brk = b(6) || b(13); PAD.fw = b(2); PAD.bk = b(1) || b(3); PAD.turbo = b(5) || b(4);
    var hop = b(0), st = b(9);
    if (hop && !PAD.prev.hop) { if (G.state === 'playing') doHop(); else advance(); }
    if (st && !PAD.prev.st) { if (G.state === 'playing') pause(true); else if (G.state === 'paused') pause(false); else advance(); }
    PAD.prev.hop = hop; PAD.prev.st = st;
  }

  /* ================= La lancha ================= */
  function doHop() { var p = G.p; if (!p || G.state !== 'playing' || G.salida > 0 || p.z > 0.5 || p.hopCd > 0) return; p.vz = 92; p.hopCd = 0.55; sfx('lx.splash'); }
  function updPlayer(dt) {
    var p = G.p;
    var go = G.salida <= 0;
    var thr = key('KeyW') || key('ArrowUp') || TOUCH.thr || PAD.thr, brk = key('KeyS') || key('ArrowDown') || TOUCH.brk || PAD.brk;
    var stIn = clamp((key('KeyD') || key('ArrowRight') || TOUCH.right ? 1 : 0) - (key('KeyA') || key('ArrowLeft') || TOUCH.left ? 1 : 0) + PAD.steer, -1, 1);
    var turbo = (key('ShiftLeft') || key('ShiftRight') || TOUCH.turbo || PAD.turbo) && p.turbo > 1 && go;
    // velocidad: crucero solo (como Don Olaya la dejó), W más rápido, S frena, SHIFT turbo
    if (brk) { p.brkT = (p.brkT || 0) + dt; if (p.brkT > 0.9 && !(G.boss && !G.boss.dead)) p.quieta = true; } else p.brkT = 0;   // S sostenida: se para del todo
    if (thr || turbo) { p.quieta = false; p.parar = false; } if (p.parar) { p.quieta = true; if (p.v < 24 && p.z <= 0) { NADO.tirarse(); return; } }
    var target = !go || p.quieta ? 0 : brk ? 55 : thr ? 245 : 185;
    if (turbo) target = 350;
    if (p.zone === 2 && p.z <= 0) target = Math.min(target, 105);
    if (p.slowT > 0) { p.slowT -= dt; target = Math.min(target, 70); }
    var acc = target > p.v ? (turbo ? 300 : 170) : p.parar ? 380 : 240;
    p.v += clamp(target - p.v, -acc * dt, acc * dt);
    if (turbo) { p.turbo = Math.max(0, p.turbo - 30 * dt); if (Math.random() < 0.7) G.fx.push({ k: 'gota', x: p.x - Math.cos(p.a) * 8 + rnd(-3, 3), y: p.y - Math.sin(p.a) * 8 + rnd(-3, 3), z: 3, vx: 0, vy: 0, vz: rnd(10, 40), t: 0, life: 0.5, c: '#ff8a1c' }); }
    else p.turbo = Math.min(100, p.turbo + 6 * dt);
    // timón (suave) y ayuda para volver al carril en Papaya / Tranqui
    if (G.board) { G.board.st = G.board.st || 0; }
    p.st += (stIn - p.st) * Math.min(1, dt * 7);
    var steer = p.st;
    var ld = laneDist(p.s, p.d);
    if (D.assist > 0 && ld.e > -6 && go) { var toC = clamp((ld.c - p.d) / 60, -1, 1); steer += -toC * 0.5 * D.assist * clamp((ld.e + 6) / 40, 0, 1); }
    var turn = steer * (1.5 - 0.4 * Math.min(1, p.v / 300)) * Math.min(1, p.v / 40);
    if (p.z > 0) turn *= 0.5;
    p.a -= turn * dt;
    p.bank += (-p.st * 0.17 - p.bank) * Math.min(1, dt * 8);
    // corrientes de costado
    var push = 0; CORRIENTES.forEach(function (c) { if (p.s > c.s0 && p.s < c.s1) push = c.push * Math.sin(Math.PI * (p.s - c.s0) / (c.s1 - c.s0)); });
    if (push && !G.corrToast) { G.corrToast = true; toast(TX.aviso.corriente); }
    var ta = headingAt(p.s);
    p.x += Math.cos(p.a) * p.v * dt + Math.sin(ta) * push * dt; p.y += Math.sin(p.a) * p.v * dt - Math.cos(ta) * push * dt;
    // salto
    if (p.z > 0 || p.vz !== 0) {
      p.vz -= 300 * dt; p.z += p.vz * dt;
      if (p.z <= 0) { if (p.vz < -90) { splash(p.x, p.y, true); sfx('lx.splash', { big: true }); G.shake = Math.max(G.shake, 3); } p.z = 0; p.vz = 0; }
    }
    locate(p);
    p.zone = M7.zoneAt(p.x, p.y);
    // olas rampa
    for (var oi = 0; oi < OLAS.length; oi++) {
      var os = OLAS[oi];
      if (!G.olaDone[oi] && p.s > os - 6 && p.s < os + 30 && laneDist(os, p.d).e < 4) {
        G.olaDone[oi] = true;
        if (p.z < 4 && p.v > 120) { p.vz = 128 + p.v * 0.12; toast(TX.aviso.ola); sfx('lx.splash', { big: true }); splash(p.x, p.y, true); }
      }
    }
    // bajos y fuera de la pista
    ld = laneDist(p.s, p.d);
    if (p.zone === 2 && p.z <= 0) {
      G.bajosT += dt; if (G.bajosT > 0.6 && !G.bajosToast) { G.bajosToast = true; toast(TX.aviso.bajos); }
      if (Math.random() < 0.5) G.fx.push({ k: 'gota', x: p.x + rnd(-5, 5), y: p.y + rnd(-5, 5), z: 1, vx: 0, vy: 0, vz: rnd(20, 50), t: 0, life: 0.4, c: '#c8b890' });
    } else G.bajosT = 0;
    if (go && p.s > -200 && (ld.e > 235 || p.zone >= 3 || p.d > coastAt(p.s) - 40)) { resetToGate(); return; }
    // cámara (con retraso en las curvas) y la lancha en la pantalla
    p.cool -= dt; p.bcool -= dt; p.hitT -= dt; p.flash -= dt; p.inv -= dt; p.hopCd -= dt; p.balasT -= dt; p.recoil = Math.max(0, (p.recoil || 0) - dt);
    p.heatT = (p.heatT || 0) + dt;
    if (p.heatT > 0.22) p.heat = Math.max(0, p.heat - (p.hot ? 26 : 38) * dt);
    if (p.hot && p.heat < 35) { p.hot = false; }
    p.calmT = (p.calmT || 0) + dt;
    if (D.regen > 0 && p.calmT > 3 && p.hp < p.max) p.hp = Math.min(p.max, p.hp + D.regen * dt);
    p.ft += dt * (4 + p.v / 30); p.frame = (p.ft | 0) % 2;
    // estela y espuma de la proa (partículas en el mundo)
    if (p.z <= 0 && p.v > 40) {
      var sx = Math.sin(p.a), sy = -Math.cos(p.a), bx = p.x - Math.cos(p.a) * 7, by = p.y - Math.sin(p.a) * 7;
      for (var w = -1; w <= 1; w += 2) if (Math.random() < 0.9) G.fx.push({ k: 'gota', x: bx + sx * w * 5, y: by + sy * w * 5, z: 1, vx: sx * w * rnd(10, 30), vy: sy * w * rnd(10, 30), vz: rnd(10, 30 + p.v * 0.1), t: 0, life: rnd(0.4, 0.8), c: '#eef4f0' });
      if (Math.abs(p.st) > 0.4 && Math.random() < 0.8) { var side = p.st > 0 ? -1 : 1; G.fx.push({ k: 'gota', x: p.x + sx * side * 7, y: p.y + sy * side * 7, z: 2, vx: sx * side * 40, vy: sy * side * 40, vz: rnd(30, 70), t: 0, life: 0.5, c: '#ffffff' }); }
    }
    // disparos sostenidos
    if (go) {
      if (key('KeyJ') || key('KeyL') || TOUCH.fw || PAD.fw) fireForward();
      if (key('KeyK') || TOUCH.bk || PAD.bk) throwBack();
      if (G.mouse.down) fireMouse();
    }
    if (motorLoop && !motorLoop.alive) motorLoop = null;
    if (!motorLoop && (G.t % 1) < dt) motorSound(true);
    if (motorLoop) try { motorLoop.set({ speed: p.v / 300 }); } catch (e) { /* nada */ }
  }
  function updCam(dt) {
    var p = G.p, n = G.nado;
    if (n) { cam.a += angDiff(n.a, cam.a) * Math.min(1, dt * 4.2); cam.x = n.x - Math.cos(cam.a) * 44; cam.y = n.y - Math.sin(cam.a) * 44; cam.h = 17 + Math.sin(G.t * 1.7) * 0.5; cam.hz = HZ + Math.sin(G.t * 1.5) * 1.4; M7.prep(cam); return; }
    if (G.salida > 0) {   // la vuelta de cámara de la salida: del galeón (atrás) a la lancha
      var k = clamp(1 - (G.salida - 1.6) / 1.3, 0, 1), th = Math.PI * (1 - ss(k));
      cam.a = p.a + th;
      var back = CAM_D * ss(k);
      cam.x = p.x - Math.cos(cam.a) * back; cam.y = p.y - Math.sin(cam.a) * back;
    } else {
      cam.a += angDiff(p.a, cam.a) * Math.min(1, dt * 4.2);
      cam.x = p.x - Math.cos(cam.a) * CAM_D; cam.y = p.y - Math.sin(cam.a) * CAM_D;
    }
    cam.h = CAM_H + p.z * 0.5 + Math.sin(G.t * 2.3) * 0.35;
    cam.hz = HZ + Math.sin(G.t * 1.9) * 0.9 - (p.v - 185) * 0.012;
    M7.prep(cam);
  }
  function resetToGate() {
    var p = G.p, cpS = CPS[G.cp].s, gs = Math.max(cpS, Math.floor(p.s / GATE) * GATE - GATE);
    var L = lanes(gs), li = 0, bd = 1e9; for (var i = 0; i < L.n; i++) { var dd = Math.abs(p.d - L.c[i]); if (dd < bd) { bd = dd; li = i; } }
    var keep = { hp: p.hp, turbo: p.turbo, bot: p.bot, heat: p.heat };
    G.p = newPlayer(gs); G.p.d = L.c[li]; posAt(gs, L.c[li]); G.p.x = PT.x; G.p.y = PT.y; locate(G.p);
    G.p.hp = keep.hp; G.p.turbo = keep.turbo; G.p.bot = keep.bot; G.p.v = 110; G.p.inv = 1.6;
    cam.a = G.p.a; G.flashT = 0.35; toast(TX.aviso.porAhiNo); sfx('lx.splash', { big: true });
    G.ents.forEach(function (e) { if (e.ai === 'caza' && Math.abs(e.s - gs) < 200) e.s = gs - 260; });
  }

  /* ================= IA ================= */
  function updEnt(e, dt) {
    var p = NADO.tgt(), T = TIPOS[e.k];
    e.t += dt; e.flash -= dt; e.hitCd -= dt;
    if (e.life != null) { e.life -= dt; if (e.life <= 0) { e.dead = true; return; } }
    if (e.ai === 'vuela') { e.s += e.v * dt; e.d += e.vd * dt; return; }
    if (e.ai === 'lobo') { if (e.dive > 0) e.dive -= dt; if (e.bark > 0) e.bark -= dt; else if (Math.abs(e.s - p.s) < 160 && Math.random() < dt * 0.6) { e.bark = 0.5; } return; }
    if (e.ai === 'quieto') { e.d += Math.sin(e.t * 0.8 + e.ph) * 2 * dt; return; }
    if (e.stun > 0) { e.stun -= dt; e.v += (p.v - 60 - e.v) * dt * 2; e.s += e.v * dt; e.d += e.vd * dt; e.vd *= 0.9; return; }
    var td = e.d, vT = e.v, lat = 60;
    if (e.ai === 'caza') {
      var ds = p.s + e.off - e.s;
      vT = p.v + clamp(ds * 1.3, -110, (e.k === 'moto' ? 150 : 110) * D.catMul);
      td = p.d + e.side * (T.cw + 13);
      if (e.k === 'moto') td += Math.sin(e.t * 3 + e.ph) * 12;
      lat = e.k === 'moto' ? 90 : 60;
      e.cd -= dt;
      if (!e.act && e.cd <= 0 && Math.abs(ds - e.off) < 18 && Math.abs(e.d - p.d) < 46) { e.act = 'tele'; e.actT = (e.k === 'moto' ? 0.45 : 0.6) * D.tele; e.lunge = p.d; }
      if (e.act === 'tele') { e.actT -= dt; td = e.d; if (e.actT <= 0) { e.act = 'embiste'; e.actT = 0.35; } }
      else if (e.act === 'embiste') { td = e.lunge; lat = 210; e.actT -= dt; if (e.actT <= 0) { e.act = null; e.cd = rnd(2.4, 4) * D.atk; } }
      // que no se metan a las rocas: se quedan en el agua de su carril
      var ld = laneDist(e.s, td); if (ld.e > 30) td = ld.c + clamp(td - ld.c, -ld.h - 30, ld.h + 30);
    } else if (e.ai === 'lento') {   // chalana: lenta, tapa el carril; los remeros tiran botellas
      vT = e.v; td = e.d + Math.sin(e.t * 0.6 + e.ph) * 6;
      e.cdT = (e.cdT == null ? rnd(0.8, 2) : e.cdT) - dt;
      var ahead2 = e.s - p.s;
      if (e.cdT <= 0 && ahead2 > 90 && ahead2 < 520) { e.cdT = rnd(2.2, 3.4) * D.atk; lob(e, 'botellaZ', 0.95 * D.tele, 6, 15); }
    } else if (e.ai === 'balandra') {   // andanada: tres círculos rojos en el agua
      vT = e.v; td = e.d;
      var ah = e.s - p.s;
      e.cdT = (e.cdT == null ? rnd(0.5, 1.5) : e.cdT) - dt;
      if (e.cdT <= 0 && ah > 120 && ah < 720) {
        e.cdT = rnd(3.2, 4.4) * D.atk; e.fire = 0.3;
        for (var i = -1; i <= 1; i++) G.eshots.push({ k: 'bala', s0: e.s, d0: e.d, z0: 8, ts: p.s + p.v * 0.8 * D.tele + i * 28, td: p.d + i * 26 + rnd(-6, 6), T: 0.8 * D.tele, t: 0, r: 15, dmg: 9 });
        sfx('lx.canon', { big: true });
      }
      e.fire = (e.fire || 0) - dt;
    } else if (e.ai === 'aire') {   // parapente: deja caer botellas (la sombra crece en el agua)
      vT = e.v; td = e.d + (p.d - e.d) * 0.3 * dt;
      e.cd -= dt;
      var ah2 = e.s - p.s;
      if (e.cd <= 0 && ah2 > 40 && ah2 < 420) { e.cd = rnd(2, 3) * D.atk; G.eshots.push({ k: 'botellaZ', s0: e.s, d0: e.d, z0: e.z, ts: p.s + p.v * 1.05 * D.tele, td: p.d + rnd(-8, 8), T: 1.05 * D.tele, t: 0, r: 13, dmg: 7, drop: true }); }
      e.s += vT * dt; e.d += clamp(td - e.d, -30, 30) * dt; return;
    }
    e.vd = clamp((td - e.d) * 4, -lat, lat);
    e.d += e.vd * dt;
    e.v += clamp(vT - e.v, -260 * dt, 200 * dt);
    e.s += e.v * dt;
  }
  function lob(e, k, T, dmg, r) {
    var p = NADO.tgt();
    G.eshots.push({ k: k, s0: e.s, d0: e.d, z0: 9, ts: p.s + p.v * T, td: p.d + rnd(-10, 10), T: T, t: 0, r: r || 14, dmg: dmg });
    sfx('throw.generic');
  }

  /* ================= Choques ================= */
  function collide(dt) {
    var p = G.p; if (G.nado) return;   // en el agua, los golpes son de Alexander (nado.js)
    if (p.inv > 0 && G.salida <= 0) { /* invulnerable un ratito después de volver a la boya */ }
    // entidades
    for (var i = 0; i < G.ents.length; i++) {
      var e = G.ents[i]; if (e.dead) continue; var T = TIPOS[e.k];
      if (T.deco || T.air) continue;
      if (e.dive > 0) continue;
      if (Math.abs(e.s - p.s) > T.cl + 9 || Math.abs(e.d - p.d) > T.cw + 7) continue;
      if (p.z > 7 && e.k !== 'caja') continue;   // por encima (salto)
      if (e.k === 'caja') { e.dead = true; take(e.item); continue; }
      if (e.k === 'red') { if (p.z > 2) continue; e.dead = true; p.slowT = 1.0; toast(TX.aviso.red); sfx('glass.crunch'); continue; }
      if (e.k === 'barril') { e.dead = true; boom(e.s, e.d, 30, 3, true); hurtPlayer(T.dmg, 'barril'); continue; }
      if (e.k === 'lobo') { if (p.hitT <= 0) { p.hitT = 0.8; hurtPlayer(T.dmg, 'lobo'); lobito(e); bounce(e.d, 0.7); } continue; }
      // embarcaciones: se empujan
      var dd = p.d - e.d, side = dd >= 0 ? 1 : -1;
      if (Math.abs(e.s - p.s) < T.cl + 4 && Math.abs(dd) > T.cw) { p.d += side * 2; e.d -= side * 3; e.vd = -side * 80; nudge(side * 22); }
      else { if (e.s > p.s) { p.v = Math.min(p.v, Math.max(40, e.v - 20)); e.vd = -side * 70; e.stun = Math.max(e.stun, 0.5); } else { e.v = p.v - 40; } nudge(side * 12); }   // por atrás: el bote se hace a un lado y se puede pasar
      if (e.hitCd <= 0 && p.hitT <= 0) {
        e.hitCd = 1.0; p.hitT = 0.4;
        hurtPlayer(Math.round((T.dmg || 6) * (e.act === 'embiste' ? 1.3 : 1)), 'choque', e.k);
        hurt(e, 1); if (e.act) { e.act = null; e.cd = 2.5 * D.atk; }
        if (e.ai === 'caza') { e.stun = 0.9; e.vd = -side * 60; }   // el que embiste rebota y se queda atrás un rato
        posAt((p.s + e.s) / 2, (p.d + e.d) / 2); splash(PT.x, PT.y, false);
      }
    }
    // rocas, boyas y letreros (decorado fijo)
    if (p.z < 6) {
      var j = decorFrom(p.s - 20);
      for (; j < DECOR.length && DECOR[j].s < p.s + 20; j++) {
        var q = DECOR[j]; if (!q.cw) continue;
        if (Math.abs(q.s - p.s) > (q.k === 'roca' ? 8 : 5) || Math.abs(q.d - p.d) > q.cw + 6) continue;
        if (p.hitT > 0) continue;
        p.hitT = 0.6;
        if (q.k === 'roca') { hurtPlayer(8, 'roca'); toast(TX.aviso.roca); p.v *= 0.45; bounce(q.d, 1); }
        else { hurtPlayer(2, 'boya'); p.v *= 0.8; bounce(q.d, 0.6); sfx('prop.hit.metal'); }
        posAt(q.s, q.d); splash(PT.x, PT.y, false);
      }
    }
    // los disparos del cañón
    for (var k = 0; k < G.shots.length; k++) {
      var sh = G.shots[k]; if (sh.dead) continue;
      for (var n = 0; n < G.ents.length; n++) {
        var t = G.ents[n], TT = TIPOS[t.k]; if (t.dead || TT.deco || t.k === 'caja' || t.dive > 0) continue;
        var dx = sh.x - t.wx, dy = sh.y - t.wy, r = Math.max(TT.cw, 5) + (sh.big ? 4 : 2);
        if (dx * dx + dy * dy > r * r) continue;
        sh.dead = true; impacto(sh.x, sh.y, t.z || 0);
        if (t.k === 'lobo') lobito(t);
        else { hurt(t, sh.big ? 2 : 1); if (!t.dead && TT.vehi) { t.stun = 0.2; t.vd = rnd(-30, 30); if (t.act === 'tele') { t.act = null; t.cd = 1.3 * D.atk; } } }
        break;
      }
      var B = G.boss;
      if (!sh.dead && B && B.on && !B.dead && (B.act !== 'llega' || B.s - G.p.s < 420)) { var bx = sh.x - B.wx, by = sh.y - B.wy; if (bx * bx + by * by < 17 * 17) { sh.dead = true; impacto(sh.x, sh.y, 6); bossHurt(sh.big ? 2 : 1); sfx('stone.hit.metal'); } }
      if (!sh.dead && G.loro && !G.loro.flee) { /* cualquier disparo espanta al loro (fireCannon) */ }
    }
    // el jefe contra la lancha
    var Bo = G.boss;
    if (Bo && Bo.on && !Bo.dead && Math.abs(Bo.s - p.s) < 16 && Math.abs(Bo.d - p.d) < 20 && p.hitT <= 0 && p.z < 8) {
      p.hitT = 0.8; hurtPlayer(Bo.act === 'embiste' && Bo.phase === 1 ? 16 : 8, 'choque'); bounce(Bo.d, 1.2); p.v = Math.min(p.v, 120);
    }
  }
  function nudge(dd) { var p = G.p, ta = headingAt(p.s); p.x += Math.sin(ta) * dd * 0.1; p.y -= Math.cos(ta) * dd * 0.1; }
  function bounce(fromD, k) { var p = G.p, side = p.d >= fromD ? 1 : -1, ta = headingAt(p.s); p.x += Math.sin(ta) * side * 8 * k; p.y -= Math.cos(ta) * side * 8 * k; p.a += side * -0.12 * k; }
  function impacto(x, y, z) { G.fx.push({ k: 'boom', x: x, y: y, z: z, r: 4, t: 0, life: 0.16 }); for (var i = 0; i < 4; i++) G.fx.push({ k: 'gota', x: x, y: y, z: z + 2, vx: rnd(-30, 30), vy: rnd(-30, 30), vz: rnd(20, 60), t: 0, life: 0.3, c: pick(['#ffe500', '#ff8a1c', '#f2f2f2']) }); }

  /* ================= Proyectiles enemigos (y las botellas de Alexander): vuelan en arco hasta un círculo en el agua ================= */
  function updEshots(dt) {
    var p = G.p;
    for (var i = 0; i < G.eshots.length; i++) {
      var s = G.eshots[i]; if (s.dead) continue;
      s.t += dt;
      if (s.t >= s.T) {
        s.dead = true; posAt(s.ts, s.td);
        splash(PT.x, PT.y, s.k === 'bala' || s.k === 'jefe'); sfx('lx.splash', { big: s.k === 'jefe' });
        if (s.mine) { boom(s.ts, s.td, s.r, 3, true); continue; }
        if (s.k === 'bala' || s.k === 'jefe') G.fx.push({ k: 'boom', x: PT.x, y: PT.y, z: 0, r: s.r, t: 0, life: 0.35 });
        if (Math.abs(p.s - s.ts) < s.r + 6 && Math.abs(p.d - s.td) < s.r + 5 && p.z < 10) hurtPlayer(s.dmg || 6, 'golpe', s.k);
      }
    }
  }

  /* ================= Los jefes: la lancha del Capitán Panzaeburro y la Contramaestre Garúa ================= */
  function bossStart() {
    if (G.boss) return;
    var p = G.p, hp = D.bossHp;
    G.boss = { on: true, s: p.s + 640, d: 0, v: p.v + 40, hp: hp, max: hp, act: 'llega', actT: 0, t: 0, flash: 0, fire: 0, garua: 'bote', phase: 0, side: 1, angry: 0, wx: 0, wy: 0, bordeo: false };
    G.ents.forEach(function (e) { if (e.ai === 'caza' || e.ai === 'lento' || e.ai === 'balandra') e.dead = true; });
    TX.jefe.forEach(function (l) { say(l[0], l[1]); });
    toast(TX.tramo.jefes);
    music('horde', 1);
    var hb = $('lxBoss'); if (hb) hb.classList.add('on');
    for (var i = 0; i < CPS.length; i++) if (CPS[i].id === 'jefes') G.cp = i;
  }
  function bossHurt(d) {
    var B = G.boss; if (!B || B.dead || (B.act === 'llega' && B.s - G.p.s > 420)) return;
    B.hp -= d; B.flash = 0.1;
    if (!B.bordeo && B.hp / B.max < 0.5 && B.garua === 'bote') { B.bordeo = true; B.next = 'abordaje'; }
    if (B.hp <= 0) bossDie();
  }
  function bossDie() {
    var B = G.boss; B.dead = true; B.act = 'muere'; B.actT = 1.8; G.fans += 25; B.hp = 0;
    G.ents.forEach(function (e) { if (e.ai === 'caza') hurt(e, 99); if (e.k === 'barril') e.dead = true; });
    G.eshots.length = 0; G.loro = null; if (G.board) { G.board = null; }
    G.warn = null; music('explore', 0.3);
    toast(TX.aviso.neveras);
  }
  function bossShout(id) { var l = TX.grito[id]; if (l) say(l[0], l[1]); }
  function updBoss(dt) {
    var B = G.boss, p = G.p; if (!B) return;
    B.t += dt; B.flash -= dt; B.fire -= dt; B.angry -= dt;
    var L = lanes(B.s), hw = L.h[0];
    if (B.dead) {
      B.actT -= dt; B.v += (p.v * 0.5 - B.v) * dt; B.s += B.v * dt;
      if (B.actT > 0 && Math.random() < dt * 10) { posAt(B.s, B.d + rnd(-10, 10)); G.fx.push({ k: 'humo', x: PT.x, y: PT.y, z: rnd(4, 12), t: 0, life: 1.2 }); }
      if (B.actT <= 0 && !B.done) {
        B.done = true; B.capitanOut = true;
        posAt(B.s, B.d); splash(PT.x, PT.y, true); sfx('lx.splash', { big: true });
        spawn('capitan', B.s - 6, B.d + 18, { ai: 'quieto', v: 0 });
        NADO.neveras();
      }
      return;
    }
    var gap = 210, ty = B.d, vT;
    B.actT -= dt;
    var atk = D.atk * (B.angry > 0 ? 0.7 : 1);
    switch (B.act) {
      case 'llega':
        vT = p.v + clamp((p.s + gap - B.s) * 1.2, -150, 60); ty = 0;
        if (B.s - p.s < gap + 60) { B.act = 'pausa'; B.actT = 1.2; }
        break;
      case 'pausa':
        vT = p.v + clamp((p.s + gap - B.s) * 1.5, -140, 140); ty = Math.sin(B.t * 0.7) * hw * 0.6;
        if (B.actT <= 0) {
          var n = B.next || pick(['canon', 'canon', 'embiste', 'barriles', 'loro']);
          if (n === 'loro' && G.loro) n = 'canon';
          B.next = null; B.act = n; B.phase = 0;
          bossShout(n === 'abordaje' ? 'abordaje' : n);
          if (n === 'canon') { B.actT = 1.6; B.volleys = 0; B.vt = 0.2; }
          else if (n === 'embiste') { B.actT = 6; B.side = p.d > 0 ? -1 : 1; }
          else if (n === 'barriles') { B.actT = 1.6; B.nb = 0; B.bt = 0; }
          else if (n === 'loro') { B.actT = 0.6; G.loro = { t: 0, dur: 1.15, side: Math.random() < 0.5 ? -1 : 1, flee: false, fy: 0 }; toast(TX.aviso.loro); sfx('titina.squawk'); }
          else if (n === 'abordaje') { B.actT = 0.9; B.garua = 'salta'; B.jt = 0; }
        }
        break;
      case 'canon':   // cañonazos: círculos rojos en el agua
        vT = p.v + clamp((p.s + gap - B.s) * 1.5, -140, 140); ty = B.d;
        B.vt -= dt;
        var nv = D.bossHp > 50 ? 2 : 1;
        if (B.vt <= 0 && B.volleys <= nv) {
          B.volleys++; B.vt = 0.75; B.fire = 0.25;
          var nb = D.bossHp >= 54 ? 4 : 3;
          for (var i = 0; i < nb; i++) G.eshots.push({ k: 'jefe', s0: B.s, d0: B.d, z0: 8, ts: p.s + p.v * 0.9 * D.bossTele + rnd(-30, 50), td: clamp(p.d + (i - (nb - 1) / 2) * 34 + rnd(-8, 8), -hw, hw), T: 0.9 * D.bossTele, t: 0, r: 17, dmg: 12 });
          sfx('lx.canon', { big: true }); G.shake = Math.max(G.shake, 2);
        }
        if (B.actT <= 0) { B.act = 'pausa'; B.actT = 1.4 * atk; }
        break;
      case 'embiste':   // se deja alcanzar, avisa con una franja en el agua y se cruza por delante
        if (B.phase === 0) {
          vT = p.v + clamp((p.s + 95 - B.s) * 2, -220, 120); ty = B.side * (hw - 20);
          if (Math.abs(B.s - (p.s + 95)) < 25 && Math.abs(B.d - ty) < 20) { B.phase = 1; B.pt = 1.0 * D.bossTele; G.warn = { s: B.s, w: 26 }; }
        } else if (B.phase === 1) {
          vT = p.v; ty = B.d; B.pt -= dt; G.warn.s = B.s;
          if (B.pt <= 0) { B.phase = 2; sfx('vx.bocina', { big: true }); }
        } else {
          vT = p.v; ty = -B.side * (hw - 20); G.warn.s = B.s;
          if (Math.abs(B.d - ty) < 8) { B.phase = 3; G.warn = null; B.act = 'pausa'; B.actT = 1.4 * atk; }
        }
        if (B.actT <= 0) { G.warn = null; B.act = 'pausa'; B.actT = 1; }
        break;
      case 'barriles':   // la Contramaestre los tira por la popa en zigzag
        vT = p.v + clamp((p.s + gap - B.s) * 1.5, -140, 140); ty = B.d;
        B.bt -= dt;
        if (B.bt <= 0 && B.nb < (D.bossHp >= 54 ? 6 : 4) && B.garua === 'bote') { B.bt = 0.22; B.nb++; spawn('barril', B.s - 16, clamp(B.d + (B.nb % 2 ? 1 : -1) * (20 + B.nb * 8), -hw + 8, hw - 8), { ai: 'quieto' }); sfx('throw.generic'); }
        if (B.actT <= 0) { B.act = 'pausa'; B.actT = 1.2 * atk; }
        break;
      case 'loro':
        vT = p.v + clamp((p.s + gap - B.s) * 1.5, -140, 140); ty = B.d;
        if (B.actT <= 0) { B.act = 'pausa'; B.actT = 1.6 * atk; }
        break;
      case 'abordaje':
        vT = p.v + clamp((p.s + 120 - B.s) * 1.5, -160, 140); ty = B.d;
        B.jt += dt;
        if (B.jt > 0.9 && B.garua === 'salta') { B.garua = 'lancha'; G.board = { shake: 0, last: 0, hitT: 1.2 }; toast(TX.aviso.abordaje); sfx('player.hurt'); }
        if (B.garua !== 'salta') { B.act = 'pausa'; B.actT = 1.4 * atk; }
        break;
    }
    var lat = B.act === 'embiste' && B.phase === 2 ? 230 : 70;
    B.vd = clamp((ty - B.d) * 4, -lat, lat);
    B.d = clamp(B.d + B.vd * dt, -hw + 10, hw - 10);
    B.v += clamp(vT - B.v, -320 * dt, 260 * dt);
    B.s += B.v * dt;
  }
  // la Contramaestre trepada en tu lancha: se la sacude con A/D rápido (o con una botella)
  function updBoard(dt) {
    var Bd = G.board; if (!Bd) return;
    var dir = (key('KeyD') || key('ArrowRight') || TOUCH.right || PAD.steer > 0.5) ? 1 : (key('KeyA') || key('ArrowLeft') || TOUCH.left || PAD.steer < -0.5) ? -1 : 0;
    if (dir && dir !== Bd.last) { Bd.shake++; Bd.last = dir; G.shake = Math.max(G.shake, 1.5); }
    Bd.hitT -= dt;
    if (Bd.hitT <= 0) { Bd.hitT = 1.3 * D.atk; hurtPlayer(3, 'golpe'); }
    if (Bd.shake >= 7) boardOff();
  }
  function boardOff() {
    var B = G.boss; G.board = null;
    var p = G.p; splash(p.x - Math.cos(p.a) * 12, p.y - Math.sin(p.a) * 12, true); sfx('lx.splash', { big: true });
    toast(TX.aviso.sacudida); bossShout('fuera');
    if (B) { B.garua = 'agua'; B.angry = 6; setTimeout(function () { if (G.boss && !G.boss.dead) { G.boss.garua = 'bote'; bossShout('enojo'); } }, 4500); }
    if (B && !B.dead) bossHurt(3);
  }

  /* ================= Avisos y diálogos ================= */
  function toast(s) {
    var box = $('toasts'); if (!box) return;
    var d = document.createElement('div'); d.className = 'toast lx-toast'; d.textContent = s; box.appendChild(d);
    setTimeout(function () { try { box.removeChild(d); } catch (e) { /* nada */ } }, 2200);
    while (box.children.length > 3) box.removeChild(box.firstChild);
  }
  var SAY = { q: [], t: 0 };
  function say(who, t, dato) { SAY.q.push({ who: who, t: t, dato: dato }); }
  function updSay(dt) {
    var box = $('lxSay'); if (!box) return;
    if (SAY.t > 0) { SAY.t -= dt * (SAY.q.length > 1 ? 1.6 : 1); if (SAY.t <= 0) box.classList.remove('on'); return; }
    if (!SAY.q.length) return;
    var l = SAY.q.shift();
    $('lxSayWho').textContent = l.who; $('lxSayTxt').textContent = l.t;
    box.classList.toggle('dato', !!l.dato);
    box.classList.add('on'); SAY.t = 2.0 + l.t.length * 0.042;
    if (l.dato) G.datos[l.dato] = true;
    sfx('dlg.blip');
  }
  var DLG = { lines: null, i: 0, done: null };
  function dialog(lines, done) { DLG.lines = lines; DLG.i = 0; DLG.done = done; setState('intro'); showLine(); }
  function showLine() { var l = DLG.lines[DLG.i]; $('introWho').textContent = l[0]; $('introText').textContent = l[1]; sfx('dlg.blip'); }
  function nextLine() {
    if (!DLG.lines) return;
    DLG.i++; sfx('dlg.next');
    if (DLG.i >= DLG.lines.length) { var d = DLG.done; DLG.lines = null; if (d) d(); return; }
    showLine();
  }
  function diario(c) { try { if (ACH.objetivo && ACH.objetivo.diario && ACH.objetivo.diario(c[0], c[1], c[2], { quiet: true })) toast(tr(TX.aviso.cura) + ': ' + tr(c[1])); } catch (e) { /* nada */ } }

  /* ================= Estados ================= */
  function setState(s) {
    G.state = s; document.body.setAttribute('data-state', s);
    ['title', 'intro', 'pause', 'death', 'win'].forEach(function (id) { var el = $(id); if (el) el.classList.toggle('on', (s === 'title' && id === 'title') || (s === 'intro' && id === 'intro') || (s === 'paused' && id === 'pause') || (s === 'dead' && id === 'death') || (s === 'won' && id === 'win')); });
  }
  function music(m, i) { try { ACH.audio.music.setMood(m); ACH.audio.music.setIntensity(i); } catch (e) { /* sin música */ } }
  function resetRun(cpIdx, keepAmmo) {
    readDif();
    var c = CPS[cpIdx] || CPS[0], old = G.p;
    G.p = newPlayer(c.s);
    if (keepAmmo && old) G.p.bot = Math.max(old.bot, 4);
    G.cp = cpIdx; G.ents = []; G.shots = []; G.eshots = []; G.fx = []; G.spawn = {}; G.boss = null; G.loro = null; G.board = null; G.warn = null;
    G.nado = null; G.fase = null; G.meta = null; G.nev = 0; G.nadoHp = 100;
    G.olaDone = {}; G.stIdx = 0; while (G.stIdx < STATIC.length && STATIC[G.stIdx].s < c.s + 60) G.stIdx++;
    G.ruta = 0; while (G.ruta < TX.ruta.length && TX.ruta[G.ruta].at < c.s) G.ruta++;
    G.sec = secAt(c.s); G.secPrev = G.sec; G.secMix = 0; G.scene = null;
    cam.a = G.p.a; cam.x = G.p.x - Math.cos(cam.a) * CAM_D; cam.y = G.p.y - Math.sin(cam.a) * CAM_D;
    var hb = $('lxBoss'); if (hb) hb.classList.remove('on');
    SAY.q = []; SAY.t = 0; var sb = $('lxSay'); if (sb) sb.classList.remove('on');
  }
  function startGame() {
    try { if (ACH.audio && ACH.audio.unlock) ACH.audio.unlock(); } catch (e) { /* nada */ }
    sfx('game.start');
    var jump = (/[?&]lx=([a-z]+)/.exec(location.search || '') || [])[1];
    var ci = 0; CPS.forEach(function (c, i) { if (c.id === jump) ci = i; });
    resetRun(ci, false);
    G.timePlayed = 0; G.fans = 0; G.deaths = 0; G.datos = {};
    if (ci > 0) { play(true); return; }
    G.scene = 'galeon'; G.salida = 2.9;
    dialog(TX.intro, function () { G.scene = null; play(true); G.p.v = 0; NADO.empieza(); });   // primero hay que nadar hasta la lancha
  }
  function play(quick) {
    setState('playing'); music('chase', 0.8); motorSound(true);
    if (quick) { G.salida = 0; G.p.v = 150; }
    else { G.salida = 2.9; }
    G.goShown = false;
  }
  function die() {
    var p = NADO.tgt(); G.deaths++; setState('dead'); G.deadT = 0;
    splash(p.x, p.y, true); if (!G.nado) boom(p.s, p.d, 20, 0, false); motorSound(false); sfx('player.death');
    G.board = null; G.loro = null;
  }
  function respawn() { resetRun(G.cp, true); setState('playing'); play(true); sfx('player.respawn'); toast(tr(TX.aviso.cp) + ' · ' + tr(CPS[G.cp].n)); }
  function outro() {
    if (G.state !== 'playing') return;
    motorSound(false);
    diario(TX.cura19);
    dialog(TX.fin, cine);
  }
  function cine() {
    G.scene = 'sanisidro'; G.cineT = 0;
    try { var F3 = ACH.film; if (F3 && F3.ok && F3.ok() && F3.open(cv.parentNode, cv)) F3.prepara('lancha'); } catch (e) { console.warn('[ACHORADO] lancha 3D', e); }   // PELICULAS.md
    music('explore', 0.25);
    dialog(TX.cine, function () { diario(TX.cura20); win(); });
  }
  function win() {
    setState('won'); G.wonT = 0; sfx('win');
    try { if (ACH.viaje && ACH.viaje.setDone) ACH.viaje.setDone('lancha'); } catch (e) { /* nada */ }
    $('winTime').textContent = fmtTime(G.timePlayed); $('winFans').textContent = G.fans; $('winDeaths').textContent = G.deaths;
    $('winDatos').textContent = Object.keys(G.datos).length + ' / ' + TX.totalDatos;
    $('winGo').textContent = tr(canTravel() ? 'ENTER — VOLVER AL MAPA' : 'ENTER para jugar de nuevo');
  }
  function fmtTime(s) { s = Math.round(s); return ((s / 60) | 0) + ':' + ('0' + (s % 60)).slice(-2); }
  function canTravel() { var V = ACH.viaje; return !!(V && V.go && V.PAGES && V.PAGES.main); }
  function carryOut() {
    var k = null; try { k = carryIn ? JSON.parse(JSON.stringify(carryIn)) : null; } catch (e) { k = null; }
    if (!k) k = { hp: 100, fans: 0, deaths: 0 };
    k.fans = (k.fans || 0) + G.fans; k.deaths = (k.deaths || 0) + G.deaths;
    return k;
  }
  var leaving = false;
  function toMap(won) {
    if (leaving) return; var V = ACH.viaje;
    if (!canTravel()) { setState('title'); return; }
    leaving = true; motorSound(false);
    var k = carryOut();
    try { if (ACH.partida && ACH.partida.save) ACH.partida.save({}, won ? { force: true, level: 'mapa', page: 'main', fresh: true, carry: k } : { force: true, level: 'lancha', page: 'lancha', fresh: true, carry: k }); } catch (e) { /* nada */ }
    if (V.go('main', k, { mapa: true, from: 'lancha' }) === false) leaving = false;
  }

  /* ================= Bucle ================= */
  function update(dt) {
    G.t += dt;
    pollPad();
    if (G.state === 'dead') { G.deadT += dt; updFx(dt); if (G.deadT > 2.4) respawn(); return; }
    if (G.state === 'won') { G.wonT += dt; if (G.scene === 'sanisidro') G.cineT += dt; return; }
    if (G.state === 'intro') { if (G.scene === 'sanisidro') G.cineT += dt; updFx(dt); if (G.p) updCam(0); return; }
    if (G.state !== 'playing') return;
    if (G.salida > 0) { G.salida -= dt; if (G.salida <= 0 && !G.goShown) { G.goShown = true; toast(TX.aviso.dale); sfx('vx.bocina'); } }
    G.timePlayed += dt;
    if (G.nado) NADO.paso(dt); else updPlayer(dt);
    if (G.state !== 'playing') return;
    NADO.llega(dt); if (G.state !== 'playing') return;
    updCam(dt);
    var p = G.p;
    // puntos de control y tramos
    for (var i = G.cp + 1; i < CPS.length; i++) if (p.s >= CPS[i].s && CPS[i].id !== 'jefes') { G.cp = i; p.hp = Math.max(p.hp, Math.min(p.max, p.hp + 30)); toast(tr(TX.aviso.cp) + ' · ' + tr(CPS[i].n)); sfx('rest'); }   // en el punto de control te parchan el casco
    var sc = secAt(p.s);
    if (sc !== G.sec) { G.secPrev = G.sec; G.sec = sc; G.secMix = 1; if (SECS[sc].id !== 'jefes') toast(TX.tramo[SECS[sc].id]); }
    G.secMix = Math.max(0, G.secMix - dt * 0.5);
    while (G.ruta < TX.ruta.length && p.s >= TX.ruta[G.ruta].at) { var r = TX.ruta[G.ruta++]; say(r.who, r.t, r.dato); }
    if (p.s >= S_BOSS && !G.boss) bossStart();
    // zona de los jefes: el mar se repite cada WRAP (recta al norte): se corre todo para atrás sin que se note
    if (G.boss && !G.boss.dead && p.s > S_BOSS + 1400 + WRAP) shiftWorld(-WRAP);
    spawner(dt); feedStatic();
    for (var n = 0; n < G.ents.length; n++) { var e = G.ents[n]; updEnt(e, dt); posAt(e.s, e.d); e.wx = PT.x; e.wy = PT.y; }
    updBoss(dt); if (G.boss) { posAt(G.boss.s, G.boss.d); G.boss.wx = PT.x; G.boss.wy = PT.y; }
    updBoard(dt);
    if (G.loro) { G.loro.t += dt; if (G.loro.flee) G.loro.fy += dt * 500; if (G.loro.t > G.loro.dur || G.loro.fy > 300) G.loro = null; }
    for (var k = 0; k < G.shots.length; k++) { var s = G.shots[k]; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; if (s.life <= 0) { s.dead = true; splash(s.x, s.y, false); } }
    updEshots(dt);
    collide(dt);
    G.ents = G.ents.filter(function (e2) { return !e2.dead && e2.s > p.s - 320 && e2.s < p.s + 2600; });
    G.shots = G.shots.filter(function (s2) { return !s2.dead; });
    G.eshots = G.eshots.filter(function (s3) { return !s3.dead; });
    updFx(dt); updSay(dt);
    G.shake = Math.max(0, G.shake - dt * 14); G.flashT -= dt;
  }
  function shiftWorld(ds) {
    var p = G.p, dy = ds;   // recta al norte: s y el y del mundo se mueven igual
    p.s += ds; p.y += dy; p.i += Math.round(ds / STEP); cam.y += dy;
    G.ents.forEach(function (e) { e.s += ds; }); if (G.boss) G.boss.s += ds;
    G.shots.forEach(function (s) { s.y += dy; }); G.eshots.forEach(function (s) { s.s0 += ds; s.ts += ds; });
    G.fx.forEach(function (f) { if (f.y != null) f.y += dy; if (f.s != null) f.s += ds; });
    if (G.warn) G.warn.s += ds;
  }
  function updFx(dt) {
    for (var i = 0; i < G.fx.length; i++) {
      var f = G.fx[i]; f.t += dt;
      if (f.vx != null) { f.x += f.vx * dt; f.y += f.vy * dt; }
      if (f.vz != null) { f.vz -= 260 * dt; f.z += f.vz * dt; if (f.z < 0) f.t = f.life; }
      if (f.k === 'humo') f.z += 14 * dt;
      if (f.k === 'chapuzon') f.s += f.v * dt;
    }
    G.fx = G.fx.filter(function (f2) { return f2.t < f2.life; });
    if (G.fx.length > 500) G.fx.splice(0, G.fx.length - 500);
  }

  /* ================= Dibujo ================= */
  var cv, cx, PJ = { x: 0, y: 0, k: 0, f: 0 }, DL = [], DLn = 0;
  function dl(f, kind, a, b, c) { var o = DL[DLn] || (DL[DLn] = {}); o.f = f; o.kind = kind; o.a = a; o.b = b; o.c = c; DLn++; }
  function sprImg(name, v) {
    var a = ART[name]; if (!a) return null;
    if (a.getContext) return a;
    if (Array.isArray(a)) return a[(v || 0) % a.length];
    return a[v] || null;
  }
  // un sprite en el mundo: (wx, wy) y altura wz; ww = ancho en el mundo; anclado abajo (la línea del agua)
  function bill(img, wx, wy, wz, ww, flash, maxF) {
    var pj = M7.project(cam, wx, wy, wz, PJ); if (!pj) return;
    if (maxF && pj.f > maxF) return;
    var sw = ww * pj.k; if (sw < 0.8) return;
    var sh = sw * img.height / img.width, x0 = pj.x - sw / 2, y0 = pj.y - sh;
    if (x0 > W || x0 + sw < 0 || y0 > H || y0 + sh < 0) return;
    var rx = Math.round(x0), ry = Math.round(y0), rw = Math.max(1, Math.round(sw)), rh = Math.max(1, Math.round(sh));
    cx.drawImage(img, rx, ry, rw, rh);
    if (flash) { cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.6; cx.drawImage(img, rx, ry, rw, rh); cx.restore(); }
    return pj;
  }
  function project(s, d, z) { posAt(s, d); return M7.project(cam, PT.x, PT.y, z || 0, PJ); }
  function fOf(x, y) { return (x - cam.x) * cam.fx + (y - cam.y) * cam.fy; }
  // círculo en el agua (aviso): filas pixeladas
  function waterRing(s, d, r, col, k) {
    posAt(s, d); var pj = M7.project(cam, PT.x, PT.y, 0, PJ); if (!pj) return;
    var rx = r * pj.k, ry = Math.max(1, rx * cam.h / pj.f); if (rx < 1.5) return;
    var cxx = pj.x, cyy = pj.y;
    cx.fillStyle = col; cx.globalAlpha = 0.28 + 0.25 * k;
    var n = Math.ceil(ry);
    for (var y = -n; y <= n; y++) { var w = rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))); cx.fillRect(Math.round(cxx - w), Math.round(cyy + y), Math.max(1, Math.round(w * 2)), 1); }
    cx.globalAlpha = 1; cx.fillStyle = col;
    for (var y2 = -n; y2 <= n; y2++) { var w2 = rx * Math.sqrt(Math.max(0, 1 - (y2 * y2) / (ry * ry))); cx.fillRect(Math.round(cxx - w2) - 1, Math.round(cyy + y2), 2, 1); cx.fillRect(Math.round(cxx + w2) - 1, Math.round(cyy + y2), 2, 1); }
    // la mira: se cierra con el tiempo
    var ir = rx * (1 - k); cx.fillRect(Math.round(cxx - ir), Math.round(cyy), Math.max(1, Math.round(ir * 2)), 1);
  }
  function drawGround() {
    // avisos en el agua: botellas y cañonazos que van a caer
    for (var i = 0; i < G.eshots.length; i++) { var s = G.eshots[i]; if (s.mine) continue; var k = s.t / s.T; if ((G.t * 10 | 0) % 2 && k > 0.5) continue; waterRing(s.ts, s.td, s.r, s.k === 'botellaZ' ? '#ffe500' : '#ff2e88', k); }
    // la franja de la embestida
    if (G.warn && G.boss) {
      var L = lanes(G.warn.s), hw = L.h[0], c = (G.t * 10 | 0) % 2 ? 'rgba(255,46,136,.42)' : 'rgba(255,46,136,.2)';
      var a = project(G.warn.s - G.warn.w, -hw, 0), ax = a && a.x, ay = a && a.y;
      var b = project(G.warn.s - G.warn.w, hw, 0), bx = b && b.x, by = b && b.y;
      var e = project(G.warn.s + G.warn.w, hw, 0), ex = e && e.x, ey = e && e.y;
      var f = project(G.warn.s + G.warn.w, -hw, 0);
      if (a && b && e && f) { cx.fillStyle = c; cx.beginPath(); cx.moveTo(ax, ay); cx.lineTo(bx, by); cx.lineTo(ex, ey); cx.lineTo(f.x, f.y); cx.closePath(); cx.fill(); }
    }
    // sombras de lo que vuela bajito (parapentes y sus botellas)
    G.ents.forEach(function (e2) { if (e2.k !== 'parapente' || e2.dead) return; posAt(e2.s, e2.d); var pj = M7.project(cam, PT.x, PT.y, 0, PJ); if (!pj) return; var w = 8 * pj.k; cx.fillStyle = 'rgba(10,20,24,.35)'; cx.fillRect(Math.round(pj.x - w / 2), Math.round(pj.y - 1), Math.round(w), Math.max(1, Math.round(w * 0.15))); });
  }
  function drawWorld() {
    var p = G.p; DLn = 0;
    var back = (G.scene === 'galeon' || G.salida > 0 || G.state === 'title') ? 1500 : 140;   // en la salida la cámara mira atrás, al galeón
    var ps = p ? p.s : G.titleS, j0 = decorFrom(ps - back), maxS = ps + 4800;
    for (var j = j0; j < DECOR.length && DECOR[j].s < maxS; j++) {
      var q = DECOR[j];
      if (!q.far && q.s > ps + 2600) continue;
      posAt(q.s, q.d); var f = fOf(PT.x, PT.y); if (f < 8) continue;
      dl(f, 'decor', q, PT.x, PT.y);
    }
    if (p) {
      G.ents.forEach(function (e) { if (e.dead) return; var f = fOf(e.wx, e.wy); if (f > 6) dl(f, 'ent', e); });
      var B = G.boss; if (B && B.on) { var fb = fOf(B.wx, B.wy); if (fb > 6) dl(fb, 'boss', B); }
      G.shots.forEach(function (s) { var f = fOf(s.x, s.y); if (f > 6) dl(f, 'shot', s); });
      G.eshots.forEach(function (s) { var k = s.t / s.T, ss2 = s.s0 + (s.ts - s.s0) * k, dd = s.d0 + (s.td - s.d0) * k; posAt(ss2, dd); var f = fOf(PT.x, PT.y); if (f > 6) dl(f, 'eshot', s, PT.x, PT.y); });
      G.fx.forEach(function (fx) { var x = fx.x, y = fx.y; if (fx.s != null) { posAt(fx.s, fx.d); x = PT.x; y = PT.y; } var f = fOf(x, y); if (f > 6) dl(f, 'fx', fx, x, y); });
      if (G.state !== 'dead' && !(G.salida > 1.9)) { var fp = fOf(p.x, p.y); if (!G.nado || fp > 6) dl(fp, 'player', p); } if (G.nado && G.state !== 'dead') dl(fOf(G.nado.x, G.nado.y), 'nado', G.nado);
    }
    // de atrás para adelante
    var arr = DL.slice(0, DLn).sort(function (a, b) { return b.f - a.f; });
    for (var i = 0; i < arr.length; i++) drawItem(arr[i]);
  }
  function drawItem(o) {
    var q = o.a;
    switch (o.kind) {
      case 'nado': NADO.dibuja(bill); return;
      case 'decor': {
        var img;
        if (q.k === 'costa') { var set = ART.costa[q.img]; img = Array.isArray(set) ? set[q.v % set.length] : set; bill(img, o.b, o.c, 0, q.ww, false, 6200); return; }
        if (q.k === 'sign') { bill(q.img, o.b, o.c, 0, q.ww, false, 2400); return; }
        if (q.k === 'roca') { bill(ART.roca[q.img], o.b, o.c, 0, q.ww, false, 2600); return; }
        if (q.k === 'boya') { bill(ART[q.img], o.b, o.c, 0, q.ww, false, 2400); return; }
        if (q.k === 'ola') { bill(ART.ola, o.b, o.c, 0, q.ww, false, 2600); return; }
        if (q.k === 'surf') { bill(ART.surfista[((G.t * 2 + q.ph) | 0) % 2], o.b, o.c, Math.sin(G.t * 2 + q.ph) * 1.5 + 1.5, q.ww, false, 2200); return; }
        if (q.k === 'galeon') {
          var pj = bill(ART.galeon, o.b, o.c, -6 - Math.min(14, G.t * 0.6), q.ww, false, 6000);
          if (pj && Math.random() < 0.9) { G.fx.push({ k: 'humo', x: o.b + rnd(-60, 60), y: o.c + rnd(-10, 10), z: rnd(40, 70), t: 0, life: 2.4, big: true }); G.fx.push({ k: 'brasa', x: o.b + rnd(-70, 70), y: o.c, z: rnd(20, 60), vx: 0, vy: 0, vz: rnd(20, 50), t: 0, life: 1.2 }); }
          return;
        }
        img = sprImg(q.img, q.v); if (img) bill(img, o.b, o.c, 0, q.ww, false, 3200);
        return;
      }
      case 'ent': {
        var e = q, T = TIPOS[e.k], im;
        if (e.k === 'caja') im = ART.caja[e.item];
        else if (e.k === 'lobo') { if (e.dive > 0) { if (e.dive > 1.8) splashBill(e.wx, e.wy); return; } im = ART.lobo[e.bark > 0 ? 1 : 0]; }
        else if (e.k === 'barril') im = ART.barril; else if (e.k === 'red') im = ART.red; else if (e.k === 'balandra') im = ART.balandra; else if (e.k === 'nevera') im = NADO.imagen();
        else { var a = ART[T.spr]; im = Array.isArray(a) ? a[((e.t * (T.air ? 3 : 5)) | 0) % a.length] : a; }
        var z = (e.z || 0) + (T.air ? 0 : Math.sin(G.t * 3 + e.ph) * 0.4);
        var pj2 = bill(im, e.wx, e.wy, z, T.ww, e.flash > 0, T.deco ? 2200 : 2600);
        if (pj2 && (e.act === 'tele' || (e.cdT != null && e.cdT < 0.3 && e.ai === 'lento'))) warnMark(Math.round(pj2.x), Math.round(pj2.y - T.ww * pj2.k * im.height / im.width - 4), e.act === 'tele' ? '#ff2e88' : '#ffe500');
        if (pj2 && e.hp < e.max && e.max > 2 && T.vehi) { var bw = 16, bx = Math.round(pj2.x - bw / 2), by = Math.round(pj2.y - T.ww * pj2.k * im.height / im.width - 3); cx.fillStyle = '#131015'; cx.fillRect(bx, by, bw, 3); cx.fillStyle = '#ff2e88'; cx.fillRect(bx + 1, by + 1, Math.max(0, (bw - 2) * e.hp / e.max), 1); }
        return;
      }
      case 'boss': drawBoss(q); return;
      case 'shot': {
        var pj3 = M7.project(cam, q.x, q.y, q.z, PJ); if (!pj3) return;
        var sz = Math.max(2, Math.round((q.big ? 3.2 : 2.2) * pj3.k));
        cx.fillStyle = 'rgba(255,138,28,.7)'; cx.fillRect(Math.round(pj3.x - sz / 2), Math.round(pj3.y - sz / 2 + sz * 0.6), sz, Math.max(1, sz >> 1));
        cx.drawImage(ART.bala, Math.round(pj3.x - sz / 2), Math.round(pj3.y - sz / 2), sz, sz);
        return;
      }
      case 'eshot': {
        var s = q, k = s.t / s.T, z2 = s.z0 * (1 - k) + Math.sin(k * Math.PI) * (s.drop ? 0 : 26 + (s.k === 'jefe' ? 20 : 0));
        if (s.drop) z2 = s.z0 * (1 - k * k);
        var im2 = s.k === 'botella' ? ART.botella : s.k === 'botellaZ' ? ART.botellaZ : ART.bala;
        var pj4 = M7.project(cam, o.b, o.c, z2, PJ); if (!pj4) return;
        var sz2 = Math.max(3, Math.round((s.k === 'jefe' || s.k === 'bala' ? 3.4 : 2.4) * pj4.k));
        cx.drawImage(im2, Math.round(pj4.x - sz2 / 2), Math.round(pj4.y - sz2), sz2, Math.round(sz2 * im2.height / im2.width));
        return;
      }
      case 'fx': drawFx(q, o.b, o.c); return;
      case 'player': drawPlayer(); return;
    }
  }
  function splashBill(x, y) { var pj = M7.project(cam, x, y, 0, PJ); if (!pj) return; var w = 6 * pj.k; cx.fillStyle = '#e8f0ec'; cx.fillRect(Math.round(pj.x - w / 2), Math.round(pj.y - w * 0.6), Math.round(w), Math.max(1, Math.round(w * 0.6))); }
  function drawFx(f, x, y) {
    var k = f.t / f.life;
    if (f.k === 'gota' || f.k === 'brasa') {
      var pj = M7.project(cam, x, y, f.z, PJ); if (!pj) return;
      var sz = Math.max(1, Math.min(f.k === 'brasa' ? 4 : 3, Math.round((f.k === 'brasa' ? 1.6 : 1.1) * pj.k * (1 - k * 0.5))));
      cx.fillStyle = f.k === 'brasa' ? ((G.t * 12 | 0) % 2 ? '#ffe500' : '#ff8a1c') : f.c; cx.fillRect(Math.round(pj.x), Math.round(pj.y), sz, sz); return;
    }
    if (f.k === 'humo') {
      var pj2 = M7.project(cam, x, y, f.z, PJ); if (!pj2) return;
      var r = (f.big ? 18 : 5) * (0.5 + k) * pj2.k; cx.fillStyle = f.big ? 'rgba(58,53,64,' + (0.45 * (1 - k)).toFixed(2) + ')' : 'rgba(90,86,96,' + (0.5 * (1 - k)).toFixed(2) + ')';
      cx.fillRect(Math.round(pj2.x - r / 2), Math.round(pj2.y - r / 2), Math.round(r), Math.round(r)); return;
    }
    if (f.k === 'boom' || f.k === 'boca') {
      var pj3 = M7.project(cam, x, y, f.z, PJ); if (!pj3) return;
      var R2 = (f.k === 'boca' ? 3 : f.r) * (0.4 + k) * pj3.k;
      cx.fillStyle = k < 0.3 ? '#fff3b0' : k < 0.6 ? '#ff8a1c' : 'rgba(230,240,236,.8)';
      if (f.k === 'boom' && f.r > 10) cx.fillStyle = k < 0.25 ? '#ffffff' : 'rgba(230,240,236,' + (0.85 * (1 - k)).toFixed(2) + ')';
      cx.fillRect(Math.round(pj3.x - R2 / 2), Math.round(pj3.y - R2), Math.round(R2), Math.round(R2)); cx.fillRect(Math.round(pj3.x - R2 * 0.7), Math.round(pj3.y - R2 * 0.6), Math.round(R2 * 1.4), Math.round(R2 / 2));
      return;
    }
    if (f.k === 'txt') {
      var pj4 = M7.project(cam, x, y, f.z, PJ); if (!pj4) return;
      cx.font = '8px Bungee, sans-serif'; cx.textAlign = 'center'; cx.fillStyle = '#131015'; cx.fillText(f.s, Math.round(pj4.x) + 1, Math.round(pj4.y - k * 14) + 1); cx.fillStyle = '#ffe500'; cx.fillText(f.s, Math.round(pj4.x), Math.round(pj4.y - k * 14)); cx.textAlign = 'left';
      return;
    }
    if (f.k === 'chapuzon') {   // la embarcación vencida queda atrás, vacía, y el pirata cae al agua
      var a = ART[f.spr], im = Array.isArray(a) ? a[0] : a; if (!im) return;
      cx.globalAlpha = 1 - k * 0.6; bill(im, x, y, -k * 4, f.ww, false, 2600); cx.globalAlpha = 1;
      var pj5 = M7.project(cam, x, y, 4 + Math.sin(k * Math.PI) * 10, PJ); if (pj5 && k < 0.7) { var zs = Math.max(2, Math.round(2.6 * pj5.k)); cx.fillStyle = '#7da35a'; cx.fillRect(Math.round(pj5.x + zs * 2), Math.round(pj5.y - zs), zs, zs); cx.fillStyle = '#d8202c'; cx.fillRect(Math.round(pj5.x + zs * 2), Math.round(pj5.y - zs), zs, Math.max(1, zs >> 1)); }
    }
  }
  function warnMark(x, y, c) {
    if ((G.t * 8 | 0) % 2) return;
    cx.fillStyle = '#131015'; cx.fillRect(x - 3, y - 9, 7, 11); cx.fillStyle = c; cx.fillRect(x - 2, y - 8, 5, 6); cx.fillRect(x - 2, y - 1, 5, 2);
    cx.fillStyle = '#131015'; cx.fillRect(x, y - 7, 1, 4); cx.fillRect(x, y - 1, 1, 1);
  }
  function drawPlayer() {
    var p = G.p, img = ART.lancha[p.frame];
    var pj = M7.project(cam, p.x, p.y, p.z, PJ); if (!pj) return;
    var sc = pj.k * 15 / img.width; if (sc > 0.8 && sc < 1.25) sc = 1;
    var w = Math.round(img.width * sc), h = Math.round(img.height * sc);
    var bob = Math.sin(G.t * 3.1) * 1.2 + (p.zone === 2 ? Math.sin(G.t * 23) * 0.8 : 0);
    // sombra en el agua cuando salta
    if (p.z > 0.5) { var sp = M7.project(cam, p.x, p.y, 0, { x: 0, y: 0, k: 0, f: 0 }); if (sp) { cx.fillStyle = 'rgba(10,20,24,.35)'; cx.fillRect(Math.round(sp.x - w * 0.4), Math.round(sp.y - 3), Math.round(w * 0.8), 4); } }
    cx.save(); cx.translate(Math.round(pj.x), Math.round(pj.y + 6 * sc + bob)); cx.rotate(p.bank);
    if (p.inv > 0 && (G.t * 14 | 0) % 2) cx.globalAlpha = 0.5;
    cx.drawImage(img, -w / 2 | 0, -h, w, h);
    if (p.flash > 0 && (G.t * 20 | 0) % 2) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.6; cx.drawImage(img, -w / 2 | 0, -h, w, h); }
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
    if (G.board) { var gi = ART.garuaAbordo[((G.t * 6) | 0) % 2]; cx.drawImage(gi, Math.round(-w / 2 + 6 + Math.sin(G.t * 9) * 3), -h + 2); }
    if (p.balasT > 0 && (G.t * 8 | 0) % 2) { cx.fillStyle = '#ffe500'; cx.fillRect(-2, -h + 1, 4, 2); }
    cx.restore();
  }
  function drawBoss(B) {
    var st = B.dead ? (B.done ? 2 : 0) : B.fire > 0 ? 1 : 0;
    var img = ART.jefe[st];
    var pj = bill(img, B.wx, B.wy, Math.sin(G.t * 2.6) * 0.6, 34, B.flash > 0, 4000);
    if (!pj) return;
    if (B.garua === 'agua' && !B.dead) { var gp = M7.project(cam, B.wx - 6, B.wy, 0, { x: 0, y: 0, k: 0, f: 0 }); if (gp) { cx.fillStyle = '#d8202c'; var gs = Math.max(2, Math.round(2 * gp.k)); cx.fillRect(Math.round(gp.x - 16 * gp.k), Math.round(gp.y - gs), gs * 2, gs); } }
    if (B.garua === 'salta' && !B.dead) {   // salta de su lancha a la tuya
      var k = clamp(B.jt / 0.9, 0, 1), p = G.p, sx2 = B.wx + (p.x - B.wx) * k, sy2 = B.wy + (p.y - B.wy) * k;
      bill(ART.garuaAbordo[0], sx2, sy2, 8 + Math.sin(k * Math.PI) * 30, 6, false);
    }
  }
  function drawSpeed() {
    var p = G.p; if (!p || p.v < 260) return;
    var a = clamp((p.v - 260) / 90, 0, 1) * 0.55; cx.fillStyle = 'rgba(242,242,242,' + a.toFixed(2) + ')';
    var vx = W / 2, vy = cam.hz;
    for (var i = 0; i < 14; i++) {
      var ang = hash(i * 3.7 + (G.t * 9 | 0)) * Math.PI - Math.PI, r0 = 150 + hash(i * 9.1 + (G.t * 11 | 0)) * 120, len = 16 + a * 30;
      if (Math.sin(ang) < -0.2) continue;
      var x0 = vx + Math.cos(ang) * r0, y0 = vy + Math.sin(ang) * r0 * 0.6;
      for (var t = 0; t < len; t += 2) cx.fillRect(Math.round(x0 + Math.cos(ang) * t), Math.round(y0 + Math.sin(ang) * t * 0.6), 2, 1);
    }
  }
  function drawEdgeWarnings() {   // lo que se acerca por detrás: flechitas abajo, del lado que viene
    var p = G.p; if ((G.t * 6 | 0) % 2) return;
    G.ents.forEach(function (e) {
      if (e.dead || e.ai !== 'caza') return; var ds = e.s - p.s; if (ds > -24 || ds < -260) return;
      var side = e.d < p.d ? -1 : 1, x = W / 2 + side * (90 + Math.min(120, Math.abs(e.d - p.d) * 2)), y = H - 14;
      cx.fillStyle = '#131015'; cx.fillRect(x - 5, y - 6, 11, 9); cx.fillStyle = '#ff2e88'; cx.fillRect(x - 4, y - 1, 9, 2); cx.fillRect(x - 3, y - 3, 7, 2); cx.fillRect(x - 1, y - 5, 3, 2);
    });
  }
  function drawLoro() {
    var L = G.loro; if (!L) return;
    var img = ART.loro[((G.t * 8) | 0) % 2], k = clamp(L.t / 0.18, 0, 1);
    var x = L.side < 0 ? -20 : W - img.width + 20, y = H - img.height * k - 10 - L.fy;
    cx.drawImage(img, Math.round(x), Math.round(y));
  }
  function drawCountdown() {
    if (!(G.salida > 0) || G.salida > 1.55) return;
    var n = Math.ceil(G.salida / 0.5); if (n > 3) n = 3;
    cx.font = '40px Bungee, sans-serif'; cx.textAlign = 'center';
    cx.fillStyle = '#131015'; cx.fillText(String(n), W / 2 + 3, 92 + 3); cx.fillStyle = '#ff2e88'; cx.fillText(String(n), W / 2 + 1, 92 + 1); cx.fillStyle = '#ffe500'; cx.fillText(String(n), W / 2, 92);
    cx.textAlign = 'left';
  }
  function drawCrosshair() {
    if (!G.mouse.on || G.state !== 'playing') return;
    var mx = G.mouse.x | 0, my = G.mouse.y | 0; cx.fillStyle = '#ffe500';
    cx.fillRect(mx - 5, my, 3, 1); cx.fillRect(mx + 3, my, 3, 1); cx.fillRect(mx, my - 5, 1, 3); cx.fillRect(mx, my + 3, 1, 3);
  }
  function drawScene() {   // la Playa San Isidro: la escena horneada con un poco de vida
    cx.drawImage(ART.escena, 0, 0);
    var t = G.cineT || 0;
    cx.fillStyle = 'rgba(232,240,236,.8)'; for (var i = 0; i < 8; i++) { var x = ((i * 61 + t * 14) % 230) | 0; cx.fillRect(x, 119 + (i % 3) * 2, 10, 1); }
    if (Math.sin(t * 5) > 0.7) { cx.fillStyle = ART.LOOK.titina; cx.fillRect(240, 134, 5, 2); }   // Titina se esponja
  }
  function draw() {
    if (!cx) return;
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.imageSmoothingEnabled = false;
    var F3 = ACH.film, on3 = !!(F3 && F3.isOpen && F3.isOpen());
    if (G.scene === 'sanisidro') { if (on3 && F3.rueda('lancha', { t: G.cineT || 0 }, G.cineT || 0)) { cx.clearRect(0, 0, W, H); return; } drawScene(); return; }
    if (on3) F3.close();
    var p = G.p;
    if (!p) { titleCam(); }
    var sh = G.shake > 0 ? G.shake : 0;
    if (sh) cx.setTransform(1, 0, 0, 1, Math.round(rnd(-sh, sh) * 0.6), Math.round(rnd(-sh, sh) * 0.6));
    var secNow = p ? G.sec : secAt(G.titleS), prev = p ? G.secPrev : secNow;
    M7.drawSky(cx, cam, ART.pano[SECS[secNow].pano], G.secMix > 0 ? ART.pano[SECS[prev].pano] : null, G.secMix);
    M7.render(cx, cam, G.t);
    if (p) drawGround();
    drawWorld();
    if (p) { drawSpeed(); drawEdgeWarnings(); drawLoro(); drawCountdown(); if (!G.nado) drawCrosshair(); NADO.marca(cx, project); }
    if (G.flashT > 0) { cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = 'rgba(240,248,246,' + clamp(G.flashT * 2, 0, 0.8).toFixed(2) + ')'; cx.fillRect(0, 0, W, H); }
    if (G.boss && G.boss.dead && !G.boss.done) { cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = 'rgba(255,240,200,' + clamp(G.boss.actT - 1.4, 0, 0.35).toFixed(2) + ')'; cx.fillRect(0, 0, W, H); }
  }
  // título: la bahía con la cámara dando vueltas despacito
  G.titleS = 300;
  function titleCam() {
    G.titleS = 300; posAt(G.titleS, 0);
    var a = Math.PI / 2 + Math.sin(G.t * 0.12) * 1.1 + G.t * 0.05;
    cam.a = a; cam.x = PT.x - Math.cos(a) * 30; cam.y = PT.y - Math.sin(a) * 30; cam.h = CAM_H + 6; cam.hz = HZ;
    M7.prep(cam);
  }

  /* ================= HUD ================= */
  var hudCache = {};
  function setTxt(id, v) { if (hudCache[id] === v) return; hudCache[id] = v; var el = $(id); if (el) el.textContent = v; }
  function setW(id, f) { f = Math.round(clamp(f, 0, 1) * 1000) / 10; if (hudCache[id] === f) return; hudCache[id] = f; var el = $(id); if (el) el.style.width = f + '%'; }
  function setCls(id, c, on) { var k = id + '.' + c; if (hudCache[k] === on) return; hudCache[k] = on; var el = $(id); if (el) el.classList.toggle(c, on); }
  function hud() {
    var p = G.p; if (!p) return;
    NADO.hud(); setW('lxHp', G.nado ? G.nado.hp / 100 : p.hp / p.max); setTxt('lxHpT', tr(G.nado ? 'ALEXANDER' : 'CASCO')); setW('lxTurbo', p.turbo / 100); setW('lxHeat', p.balasT > 0 ? 0 : p.heat / 100);
    setTxt('lxKmh', String(kmh(p.v))); setTxt('lxFans', String(G.fans)); setTxt('lxBot', String(p.bot));
    setCls('lxHeatBar', 'hot', p.hot); setCls('lxHeatBar', 'balas', p.balasT > 0); setCls('lxHpBar', 'low', p.hp < 30);
    var f = clamp(p.s / S_BOSS, 0, 1), m = $('lxMe'); if (m && hudCache.me !== Math.round(f * 300)) { hudCache.me = Math.round(f * 300); m.style.left = (f * 100) + '%'; }
    var B = G.boss; if (B) setW('lxBossHp', B.hp / B.max); if (B && B.dead) setCls('lxBoss', 'on', false); else if (B) setCls('lxBoss', 'on', true);
  }
  function buildProgress() {
    var t = $('lxTrack'); if (!t) return;
    CPS.forEach(function (c) { if (c.s <= 0) return; var d = document.createElement('i'); d.className = 'lx-mk cp'; d.style.left = (c.s / S_BOSS * 100) + '%'; d.title = c.n; t.appendChild(d); });
    FORKS.forEach(function (fk) { var d = document.createElement('i'); d.className = 'lx-mk'; d.style.left = (fk.s0 / S_BOSS * 100) + '%'; t.appendChild(d); });
  }

  /* ================= Táctil, teclado y mouse ================= */
  function setupTouch() {
    var isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0 && window.matchMedia && matchMedia('(pointer: coarse)').matches);
    if (!isTouch) return;
    document.body.classList.add('touch');
    document.querySelectorAll('[data-t]').forEach(function (b) {
      var k = b.getAttribute('data-t');
      function on(e) { e.preventDefault(); try { ACH.audio.unlock(); } catch (er) { /* nada */ } if (k === 'use') { if (G.state === 'playing') NADO.usar(); } else if (k === 'hop') { if (!G.nado) doHop(); } TOUCH[k] = true; b.classList.add('on'); }
      function off(e) { e.preventDefault(); TOUCH[k] = false; b.classList.remove('on'); }
      b.addEventListener('touchstart', on, { passive: false }); b.addEventListener('touchend', off, { passive: false }); b.addEventListener('touchcancel', off, { passive: false });
    });
  }
  function advance() {
    if (G.state === 'title') { startGame(); return true; }
    if (G.state === 'intro') { nextLine(); return true; }
    if (G.state === 'won' && G.wonT > 0.6) { if (canTravel()) toMap(true); else setState('title'); return true; }
    return false;
  }
  function pause(on) {
    if (on && G.state === 'playing') { setState('paused'); sfx('game.pause'); motorSound(false); }
    else if (!on && G.state === 'paused') { setState('playing'); sfx('game.resume'); motorSound(!G.nado); }
  }
  window.addEventListener('keydown', function (e) {
    var c = e.code; K[c] = true;
    if (c === 'Enter' || c === 'NumpadEnter' || (c === 'Space' && G.state !== 'playing')) { if (!e.repeat && advance()) { e.preventDefault(); return; } }
    if (c === 'Escape' || c === 'KeyP') { if (G.state === 'playing') pause(true); else if (G.state === 'paused') pause(false); e.preventDefault(); return; }
    if (G.state !== 'playing') return;
    if (c === 'KeyE' && !e.repeat) { NADO.usar(); return; }
    if (c === 'Space' && !e.repeat && !G.nado) doHop();
    if (/^(Arrow|Space|Tab)/.test(c)) e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { K[e.code] = false; });
  window.addEventListener('blur', function () { K = {}; G.mouse.down = false; pause(true); });
  function mpos(e) { var r = cv.getBoundingClientRect(); G.mouse.x = (e.clientX - r.left) / r.width * W; G.mouse.y = (e.clientY - r.top) / r.height * H; G.mouse.on = true; }
  function setupMouse() {
    cv.addEventListener('mousemove', mpos);
    cv.addEventListener('mouseleave', function () { G.mouse.on = false; G.mouse.down = false; });
    cv.addEventListener('mousedown', function (e) { if (document.body.classList.contains('touch')) return; mpos(e); if (G.state === 'playing') { if (e.button === 2) throwBack(); else G.mouse.down = true; } else advance(); });
    window.addEventListener('mouseup', function () { G.mouse.down = false; });
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    ['title', 'intro', 'win'].forEach(function (id) { var el = $(id); if (el) el.addEventListener('click', function (e) { if (e.target.closest('button') && e.target.id !== 'winGo') return; advance(); }); });
    var pb = $('lxResume'); if (pb) pb.addEventListener('click', function () { pause(false); });
    var mb = $('lxToMap'); if (mb) mb.addEventListener('click', function () { toMap(false); });
    var ps = $('lxPauseBtn'); if (ps) ps.addEventListener('click', function () { pause(G.state === 'playing'); });
    var wg = $('winGo'); if (wg) wg.addEventListener('click', function (e) { e.stopPropagation(); advance(); });
  }

  /* ================= Escala ================= */
  function fit() {
    var st = $('stage'); if (!st) return;
    var sw = window.innerWidth, sh = window.innerHeight, s = Math.min(sw / W, sh / H);
    var si = s >= 1 ? Math.floor(s) : s;
    if (s >= 1 && s - si > 0.1 && document.body.classList.contains('touch')) si = s;   // en el teléfono, que llene la pantalla (los botones necesitan tamaño)
    st.style.width = Math.round(W * si) + 'px'; st.style.height = Math.round(H * si) + 'px';
    document.documentElement.style.setProperty('--u', si + 'px');
  }

  /* ================= Arranque ================= */
  var last = 0, SPEEDUP = 1, slowN = 0, frameN = 0, frameMs = 0, frameAvg = 0, frameMax = 0;
  function frame(ts) {
    var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016; last = ts;
    try {
      var t0 = performance.now();
      if (G.state !== 'paused') for (var q = 0; q < SPEEDUP; q++) update(dt);
      else pollPad();
      draw(); hud();
      frameMs = performance.now() - t0; frameAvg = frameAvg ? frameAvg * 0.95 + frameMs * 0.05 : frameMs; if (frameN > 30) frameMax = Math.max(frameMax, frameMs);
      // máquinas lentas: si el mar tarda mucho, se dibuja a media resolución
      frameN++;
      if (M7.quality() === 1 && frameN > 30 && !/[?&]lxq=1/.test(location.search)) { if (M7.stats().ms > 11) slowN++; else slowN = Math.max(0, slowN - 1); if (slowN > 40) { M7.setQuality(2); slowN = 0; } }
    } catch (e) { console.warn('[ACHORADO lx] frame', e); }
    requestAnimationFrame(frame);
  }
  function init() {
    NADO.init({ G: G, K: function () { return K; }, TOUCH: TOUCH, PAD: PAD, S_BOSS: S_BOSS, locate: locate, spawn: spawn, splash: splash, sfx: sfx, motor: motorSound, toast: toast, take: take, die: die, outro: outro, clamp: clamp, tr: tr, dmg: function () { return D.dmg; } });
    cv = $('world'); cx = cv.getContext('2d'); cx.imageSmoothingEnabled = false;
    try { if (ACH.lienzo && ACH.lienzo.gpu) ACH.lienzo.gpu(cv); } catch (e) { /* nada */ }
    ART = LX.arte.bake();
    M7.setTextures(ART.mips);
    if (/[?&]lxq=2/.test(location.search)) M7.setQuality(2);
    buildTrack(); buildZones(); buildDecor(); buildStatic();
    var rec = null; try { rec = ACH.viaje && ACH.viaje.take ? ACH.viaje.take() : null; } catch (e) { rec = null; }
    carryIn = rec && rec.carry ? rec.carry : null;
    if (!carryIn) { try { var sv = ACH.partida && ACH.partida.load ? ACH.partida.load() : null; if (sv && sv.carry) carryIn = sv.carry; } catch (e) { /* nada */ } }
    try { if (ACH.audio && ACH.audio.setLevel) ACH.audio.setLevel('lancha'); } catch (e) { /* hawaiana tropical (musica.js §11) */ }
    setupTouch(); setupMouse(); buildProgress(); fit();
    window.addEventListener('resize', fit);
    var fs = $('fsBtn'); if (fs) fs.addEventListener('click', function () { try { var d = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else if (d.requestFullscreen) d.requestFullscreen(); } catch (e) { /* nada */ } });
    setState('title');
    if (/[?&]lx=/.test(location.search || '')) startGame();
    requestAnimationFrame(frame);
  }

  /* ================= Debug ================= */
  ACH.debug = ACH.debug || {};
  ACH.debug.lx = {
    tp: function (where) {
      if (G.state === 'title' || !G.p) startGame();
      if (G.state === 'intro') { DLG.lines = null; G.scene = null; play(true); }
      var s = typeof where === 'number' ? where : null;
      CPS.forEach(function (c, i) { if (c.id === where) { s = c.s; G.cp = i; } });
      if (where === 'fork' || where === 'bifurcacion') s = FORKS[0].s0 - 500;
      if (where === 'larcomar') s = 22900;
      if (s == null) return '[lx] tp: ' + CPS.map(function (c) { return c.id; }).join(', ') + ', fork, larcomar';
      var keep = G.p, cpKeep = G.cp; resetRun(cpKeep, false); G.p = newPlayer(s); G.p.bot = keep.bot; G.p.v = 180; G.p.inv = 1;
      var Lt = lanes(s); if (Lt.n > 1) { G.p.d = Lt.c[0]; posAt(s, Lt.c[0]); G.p.x = PT.x; G.p.y = PT.y; locate(G.p); }   // en una bifurcación: al carril, no a las rocas del medio
      cam.a = G.p.a; G.stIdx = 0; while (G.stIdx < STATIC.length && STATIC[G.stIdx].s < s + 60) G.stIdx++;
      G.ruta = 0; while (G.ruta < TX.ruta.length && TX.ruta[G.ruta].at < s) G.ruta++;
      G.sec = secAt(s); G.secPrev = G.sec;
      if (G.state !== 'playing') setState('playing');
      G.salida = 0; updCam(1);
      return Math.round(s);
    },
    rapido: function (n) { SPEEDUP = Math.max(1, Math.min(8, n | 0)); return SPEEDUP; },
    god: function (on) { G.god = on === undefined ? !G.god : !!on; return G.god; },
    boss: function () { ACH.debug.lx.tp(S_BOSS - 60); update(0.016); update(0.016); return G.boss ? 'jefes' : 'nada'; },
    fin: function () { G.nado = null; G.meta = null; G.fase = null; outro(); return '[lx] llegó a la playa'; },   // el final, sin neveras ni playa
    win: function () { if (!G.boss) { ACH.debug.lx.tp(S_BOSS + 10); update(0.016); } if (G.boss) { G.boss.act = 'pausa'; bossHurt(9999); } return '[lx] boss down'; },
    skip: function () {
      if (G.state === 'title') { startGame(); return 'intro'; }
      if (G.state === 'intro') { var d = DLG.done; DLG.lines = null; if (d) d(); return G.state; }
      if (G.state === 'playing' && !G.boss) { ACH.debug.lx.boss(); return 'jefes'; }
      if (G.state === 'playing' && G.boss) { ACH.debug.lx.win(); return 'ganado'; }
      return G.state;
    },
    give: function (k, n) { if (!G.p) return; if (k === 'botellas') G.p.bot += n || 5; if (k === 'vida') G.p.hp = G.p.max; if (k === 'turbo') G.p.turbo = 100; if (k === 'balas') G.p.balasT = 8; return { bot: G.p.bot, hp: G.p.hp }; },
    dif: function (m) { if (m && DIFS[m]) { try { if (ACH.dif && ACH.dif.set) ACH.dif.set(m); else { var o = JSON.parse(window.localStorage.getItem('achorado.opciones.v1') || '{}'); o.dif = m; window.localStorage.setItem('achorado.opciones.v1', JSON.stringify(o)); } } catch (e) { /* nada */ } } readDif(); return difId(); },
    state: function () { var p = G.p; return { state: G.state, scene: G.scene, nado: !!G.nado, fase: G.fase, meta: G.meta || 0, dif: difId(), s: p && Math.round(p.s), d: p && Math.round(p.d), zone: p && p.zone, kmh: p && kmh(p.v), hp: p && Math.round(p.hp), heat: p && Math.round(p.heat), ents: G.ents.length, fans: G.fans, cp: CPS[G.cp].id, sec: SECS[G.sec].id, deaths: G.deaths, dmg: G.dmgLog, datos: Object.keys(G.datos).length, boss: G.boss ? { hp: G.boss.hp, act: G.boss.act, garua: G.boss.garua, ahead: Math.round(G.boss.s - p.s), d: Math.round(G.boss.d) } : null, board: !!G.board }; },
    headingAt: function (s) { return headingAt(s); },
    perf: function (reset) { if (reset) frameMax = 0; var m = M7.stats(); return { modo7: m.ms, modo7Avg: m.avg, q: m.q, frame: Math.round(frameMs * 100) / 100, frameAvg: Math.round(frameAvg * 100) / 100, frameMax: Math.round(frameMax * 100) / 100 }; },
    quality: function (q) { return M7.setQuality(q); },
    G: G, cam: cam
  };
  LX.S_BOSS = S_BOSS; LX.CPS = CPS; LX.FORKS = FORKS; LX.lanes = lanes; LX.posAt = posAt; LX.laneDist = laneDist;
  LX.checkpoint = function () { return CPS[G.cp] || CPS[0]; };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
