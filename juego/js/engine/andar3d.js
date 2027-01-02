/* ACHORADO — js/engine/andar3d.js → ACH.andar: CÓMO SE MUEVE LA GENTE (juego/MOVIMIENTO.md)
   Antes todos caminaban con la misma onda seno (las piernas pedaleaban, los pies patinaban) y, parados, eran estatuas.
   Aquí están: la marcha de verdad (curvas de cadera y rodilla de una persona caminando y corriendo, el pie apoyado en el piso, la
   cadera que gira y se hunde, el largo del paso según la velocidad), el modo de andar de cada zombie, los gestos de quien espera,
   y el paso suave de una pose a la otra. Solo números sobre la pose «q» de modelos3d.js: nada de mallas ni de GL, nada que recolectar.
   API: gait(q, u, v, rig, o) · stride(v) · style(seed) · zombie(q, st, …) · gesture(q, rig, now, seed, o) · settle(s, q, key, dt, T, rig) */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var TAU = Math.PI * 2, D = Math.PI / 180, N = 64, M = 16;   // M: px de mundo por metro

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ss(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function rnd(n, seed) { var x = Math.sin(n * 12.9898 + seed * 78.233) * 43758.5453; return x - Math.floor(x); }

  /* ---------------- Curvas de la marcha: u = 0 cuando el talón toca el piso, 1 = el mismo pie otra vez ---------------- */
  function table(K) {   // [u, grados] → 64 muestras en radianes, curva suave y cerrada
    var n = K.length, T = new Float32Array(N + 1), i, j, k;
    for (i = 0; i <= N; i++) {
      var u = (i % N) / N; for (j = n - 1; j > 0 && K[j][0] > u; j--) { /* busca el tramo */ }
      var a = K[j], b = K[(j + 1) % n], p = K[(j + n - 1) % n], q = K[(j + 2) % n], bu = b[0] + (j + 1 >= n ? 1 : 0), t = (u - a[0]) / (bu - a[0]);
      k = ((2 * a[1]) + (b[1] - p[1]) * t + (2 * p[1] - 5 * a[1] + 4 * b[1] - q[1]) * t * t + (3 * a[1] - p[1] - 3 * b[1] + q[1]) * t * t * t) * 0.5;
      T[i] = k * D;
    }
    return T;
  }
  var WH = table([[0, 27], [0.12, 23], [0.3, 6], [0.5, -11], [0.62, -4], [0.75, 20], [0.87, 31]]);
  var WK = table([[0, 4], [0.13, 17], [0.32, 6], [0.48, 11], [0.62, 42], [0.73, 61], [0.87, 26]]);
  var RH = table([[0, 38], [0.16, 27], [0.34, -8], [0.44, -17], [0.6, 8], [0.78, 47], [0.9, 52]]);
  var RK = table([[0, 18], [0.16, 43], [0.34, 20], [0.48, 48], [0.64, 104], [0.8, 82], [0.93, 26]]);
  function at(T, u) { u = (u - Math.floor(u)) * N; var i = u | 0; return T[i] + (T[i + 1] - T[i]) * (u - i); }

  // cuánto avanza un ciclo (dos pasos), en px, a v px por segundo: caminando ~1,4 m; corriendo, 3 o 4 m
  function stride(v) { var m = v / M; return M * (m < 2.2 ? 0.65 + 0.55 * m : 1.86 + (m - 2.2) * 0.36); }

  // cuánto baja la pierna desde la cadera hasta el piso (con la punta del pie, que es rígido con la canilla)
  function drop(rig, h, k, toe) { var s = h - k; return rig.thigh * Math.cos(h) + rig.shin * Math.cos(s) + (s < 0 ? toe * Math.sin(-s) : 0); }

  /* o: amp (1), drag (pierna que arrastra: 1 derecha, −1 izquierda), dragK, stiff (rodillas duras 0..1), arms (1), sway (1), low (agachado, px) */
  var NO = {};
  function gait(q, u, v, rig, o) {
    o = o || NO; var m = v / M, r = ss(2.1, 3.5, m), am = o.amp === undefined ? 1 : o.amp, ul = u + 0.5, S = rig.s || M;
    var A = (1 - r) * clamp(0.5 + 0.34 * m, 0.5, 1.15) + r * clamp(0.72 + 0.045 * m, 0.72, 1.12); A *= am;
    var hR = at(WH, u) * (1 - r) + at(RH, u) * r, hL = at(WH, ul) * (1 - r) + at(RH, ul) * r, kA = am < 1 ? 0.35 + 0.65 * am : 1;
    var kR = (at(WK, u) * (1 - r) + at(RK, u) * r) * kA, kL = (at(WK, ul) * (1 - r) + at(RK, ul) * r) * kA;
    hR *= A; hL *= A;
    if (o.stiff) { kR *= 1 - 0.8 * o.stiff; kL *= 1 - 0.8 * o.stiff; }
    if (o.drag) { var dk = o.dragK === undefined ? 0.6 : o.dragK; if (o.drag > 0) { hR = hR * (1 - dk * 0.7) - 0.16 * dk; kR = kR * (1 - dk) + 0.10 * dk; } else { hL = hL * (1 - dk * 0.7) - 0.16 * dk; kL = kL * (1 - dk) + 0.10 * dk; } }
    q.lR = hR; q.lL = hL; q.kR = Math.max(0.02, kR); q.kL = Math.max(0.02, kL);
    var c = Math.cos(u * TAU), s = Math.sin(u * TAU), toe = S * 0.13, sw = o.sway === undefined ? 1 : o.sway;
    // el pie apoyado manda la altura: la cadera sube y baja lo justo para que no flote ni se hunda
    var full = rig.thigh + rig.shin, dR = drop(rig, q.lR, q.kR, toe), dL = drop(rig, q.lL, q.kL, toe), bw = Math.max(dR, dL) - full, br = S * (-0.030 - 0.036 * Math.cos((u - 0.17) * TAU * 2)) * (0.6 + 0.4 * am);
    q.bob = bw * (1 - r) + br * r;
    // cadera: adelanta el lado de la pierna que va adelante, se corre sobre el pie apoyado y cae un poco del otro lado
    q.pv = -c * (0.09 + 0.05 * r) * am; q.sw = s * S * (0.022 - 0.012 * r) * sw; q.pr = s * 0.055 * sw;
    q.twist = c * (0.08 + 0.13 * r) * am; q.roll = -s * 0.03 * sw; q.lean = 0.035 + 0.17 * r + 0.012 * Math.cos((u - 0.1) * TAU * 2);
    q.hy = -q.twist; q.hp = -q.lean * 0.75; q.hr = -q.roll;
    var ar = (o.arms === undefined ? 1 : o.arms) * am, ca = Math.cos((u - 0.04) * TAU), sa = (0.36 * clamp(0.45 + m * 0.4, 0.4, 1.1)) * (1 - r) + 0.80 * r;
    var fR = -ca * sa * ar, fL = ca * sa * ar; q.aR[0] = fR + 0.05 * r; q.aL[0] = fL + 0.05 * r; q.aR[1] = 0.07 + 0.07 * r; q.aL[1] = 0.07 + 0.07 * r;
    q.eR = (0.22 + 0.24 * Math.max(0, fR)) * (1 - r) + (1.68 + 0.30 * fR) * r; q.eL = (0.22 + 0.24 * Math.max(0, fL)) * (1 - r) + (1.68 + 0.30 * fL) * r;
    return q;
  }

  /* ---------------- Cada zombie, su manera de andar ----------------
     De la semilla sale un cuerpo malogrado distinto: qué pierna arrastra, cuánto se encorva, cómo lleva los brazos y la cabeza, a qué ritmo
     tropieza. El mismo zombie anda siempre igual; dos vecinos, casi nunca. */
  var STY = {};
  function style(seed) {
    var k = Math.round(seed * 100), t = STY[k]; if (t) return t;
    var r = function (i) { return rnd(i, seed * 3.1 + 1.7); }, a = r(1);
    t = STY[k] = {
      drag: a < 0.30 ? 1 : a < 0.60 ? -1 : 0, dragK: 0.45 + 0.5 * r(2), stiff: a > 0.60 && a < 0.76 ? 0.85 : 0.15 * r(3), warp: (a < 0.60 ? 0.34 : 0.12) * (0.5 + r(4)),
      hunch: 0.02 + 0.42 * r(5) * r(5), side: (r(6) - 0.5) * 0.30, sway: 1 + 2.2 * r(7), amp: 0.78 + 0.34 * r(8), cad: 0.88 + 0.28 * r(9),
      arms: Math.floor(r(10) * 6), armS: r(11) > 0.5 ? 1 : -1, ht: (r(12) - 0.5) * 0.95, hp: -0.24 + 0.5 * r(13), hy: (r(14) - 0.5) * 0.5, tw: (r(15) - 0.5) * 0.34, jit: r(16) > 0.68 ? 1 : 0.25, per: 3.1 + 3.4 * r(17)
    };
    return t;
  }
  // un tirón del cuerpo: 0 casi siempre; de rato en rato, un golpe seco que se apaga. Devuelve −1..1
  function jerk(now, seed, per, len) { var n = Math.floor(now / per + seed), t = (now / per + seed - n) * per, r = rnd(n, seed); t -= r * (per - len); return t < 0 || t > len ? 0 : Math.sin(t / len * Math.PI) * (1 - t / len) * (r > 0.5 ? 1.6 : -1.6); }

  /* u: fase · v: px/s · nr: 0 lejos .. 1 a un paso de Alexander · hunt: te persigue */
  function zombie(q, st, u, v, rig, now, seed, mv, nr, hunt, dt) {
    var S = rig.s || M, t = now + seed * 5, s1 = Math.sin(u * TAU), jk = jerk(now, seed, st.per * (hunt ? 0.55 : 1), 0.34) * st.jit, sd = st.armS;
    if (mv) {
      var w = u + st.warp * Math.sin(u * TAU + (st.drag < 0 ? 3.14 : 0)) / TAU;   // el paso cojo: una pierna se apura, la otra se queda
      gait(q, w, v, rig, { amp: st.amp, drag: st.drag, dragK: st.dragK * (hunt ? 0.7 : 1), stiff: st.stiff, sway: st.sway, arms: 0.5 });
      q.roll += st.drag ? -st.drag * 0.10 * Math.max(0, Math.sin(w * TAU) * st.drag) * st.sway * 0.6 : 0;
      q.lean += 0.07 * Math.max(0, st.drag ? Math.sin(w * TAU) * -st.drag : Math.sin(w * 2 * TAU) * 0.5);   // se va de cara y se ataja
    } else {   // parado: se mece sobre los pies, las rodillas flojas
      var sw = Math.sin(t * 0.9) * 0.6 + Math.sin(t * 0.37 + 1) * 0.4; q.sw = sw * S * 0.035; q.pr = sw * 0.05; q.roll = -sw * 0.07; q.lR = 0.05 + 0.10 * Math.max(0, -sw); q.lL = 0.05 + 0.10 * Math.max(0, sw); q.kR = 0.12 + 0.20 * Math.max(0, -sw); q.kL = 0.12 + 0.20 * Math.max(0, sw);
      q.bob = Math.max(drop(rig, q.lR, q.kR, 0), drop(rig, q.lL, q.kL, 0)) - rig.thigh - rig.shin; q.twist = Math.sin(t * 0.53) * 0.08; q.lean = 0.03 * Math.sin(t * 0.7); q.aR[0] = Math.sin(t * 0.9) * 0.06; q.aL[0] = -Math.sin(t * 0.8) * 0.06;
    }
    var hu = st.hunch * (1 - 0.35 * nr) + (hunt ? 0.10 + 0.10 * ss(40, 70, v) : 0); q.lean += hu; q.roll += st.side * 0.6; q.twist += st.tw + jk * 0.16; q.lean -= Math.abs(jk) * 0.06;
    // brazos: seis maneras; de cerca, todos te buscan
    var aR = q.aR, aL = q.aL, f = Math.sin(t * 1.7) * 0.06, g = Math.sin(t * 1.3 + 2) * 0.06, sR, sL, oR = 0.08, oL = 0.08, eR = 0.25, eL = 0.25;
    sR = aR[0] + Math.max(0, q.lean); sL = aL[0] + Math.max(0, q.lean);   // lo que cuelga, cuelga a plomo aunque el cuerpo vaya echado
    switch (st.arms) {
      case 0: if (sd > 0) { sR = 0.72 + f; eR = 0.45; } else { sL = 0.72 + f; eL = 0.45; } break;                      // uno busca, el otro cuelga
      case 1: eR = 0.12; eL = 0.12; oR = oL = 0.04; sR += s1 * 0.16; sL -= s1 * 0.16; break;                           // los dos colgando, sueltos
      case 2: sR = 0.74 + f; sL = 0.58 + g; eR = 0.35; eL = 0.52; break;                                               // los dos adelante
      case 3: sR = 0.55 + f; sL = 0.45 + g; eR = 1.75; eL = 1.95; oR = oL = 0.16; break;                               // recogidos contra el pecho
      case 4: if (sd > 0) { sR = -0.35 + s1 * 0.20; eR = 0.05; oR = 0.20; sL = 0.55 + g; eL = 0.95; } else { sL = -0.35 - s1 * 0.20; eL = 0.05; oL = 0.20; sR = 0.55 + g; eR = 0.95; } break;   // uno quebrado que se bambolea atrás
      default: oR = 0.42 + 0.08 * s1; oL = 0.42 - 0.08 * s1; sR = 0.25 + f; sL = 0.25 + g; eR = eL = 0.55;              // abiertos, buscando equilibrio
    }
    var re = clamp(nr * 1.05 + (hunt ? 0.34 : 0), 0, 1) * (st.arms === 4 ? 0.75 : 1), rR = 0.98 + f * 2 + 0.12 * sd, rL = 0.92 + g * 2 - 0.12 * sd;
    aR[0] = sR + (rR - sR) * re + jk * 0.22; aL[0] = sL + (rL - sL) * re - jk * 0.18; aR[1] = oR + (0.08 - oR) * re; aL[1] = oL + (0.08 - oL) * re; q.eR = eR + (0.34 - eR) * re + Math.abs(jk) * 0.3; q.eL = eL + (0.42 - eL) * re;
    // cabeza: cada cuello quebrado a su modo; a veces se sacude
    q.hr = st.ht * 0.75 + Math.sin(t * 1.1) * 0.06 + jk * 0.45; q.hp = -q.lean * 0.55 + st.hp * (1 - 0.6 * nr) + Math.sin(t * 0.8) * 0.05; q.hy = st.hy + Math.sin(t * 0.6) * 0.16 - q.twist * 0.6 + jk * 0.35;
    if (!mv && !hunt) { var lk = Math.floor(t / 4.3), lt = (t / 4.3 - lk) * 4.3, tgt = (rnd(lk, seed) - 0.5) * 1.3, pr0 = (rnd(lk - 1, seed) - 0.5) * 1.3; q.hy += pr0 + (tgt - pr0) * ss(0, 0.35, lt); if (rnd(lk + 9, seed) > 0.72) q.hp -= 0.45 * ss(0.3, 1.2, lt) * ss(4.2, 3.2, lt); }   // voltea de golpe; a veces mira al cielo
    return q;
  }

  /* ---------------- Gestos de quien espera ----------------
     Cada 5 a 8 s, uno: se rasca la cabeza, bosteza (nadie duerme en esta ciudad), cruza los brazos, mira el reloj, se estira… El resto
     del tiempo respira, cambia el peso de pierna y mira alrededor. T = [adelante, derecha, arriba] de la mano respecto del hombro, en metros. */
  function hand(q, rig, side, x, y, z, w) {
    if (w <= 0 || !ACH.andar.IK) return; var S = rig.s, a = ACH.andar.IK(rig, [x * S, y * S, z * S], side), A = side > 0 ? q.aR : q.aL, e = side > 0 ? q.eR : q.eL; if (e === null || e === undefined) e = 0.2;
    A[0] += (a[0] - A[0]) * w; A[1] += (a[1] - A[1]) * w; e += (a[2] - e) * w; if (side > 0) q.eR = e; else q.eL = e;
  }
  function weight(q, rig, now, seed, k) {   // el peso va de una pierna a la otra, con calma
    var t = now / 4.6 + seed, n = Math.floor(t), f = t - n, a = rnd(n, seed) * 2 - 1, b = rnd(n + 1, seed) * 2 - 1, w = (a + (b - a) * ss(0.55, 0.85, f)) * k, S = rig.s;
    q.sw = w * S * 0.045; q.pr = w * 0.07; q.roll = -w * 0.035; q.kR = 0.04 + 0.30 * Math.max(0, -w); q.lR = 0.02 + 0.16 * Math.max(0, -w); q.kL = 0.04 + 0.30 * Math.max(0, w); q.lL = 0.02 + 0.16 * Math.max(0, w);
    q.bob = Math.max(drop(rig, q.lR, q.kR, 0), drop(rig, q.lL, q.kL, 0)) - rig.thigh - rig.shin;
  }
  // o: { k: cuánto (1), only: lista de gestos permitidos, hands: false si tiene las manos ocupadas }. Devuelve { jaw, lid } del gesto
  var OUT = { jaw: 0, lid: 0, name: 0 }, ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  function gesture(q, rig, now, seed, o) {
    o = o || NO; var k = o.k === undefined ? 1 : o.k, S = rig.s, br = Math.sin(now * 1.5 + seed * 7); OUT.jaw = OUT.lid = OUT.name = 0;
    weight(q, rig, now, seed, k);
    q.lean = 0.015 + br * 0.010; q.aR[0] = 0.03 + br * 0.018 + q.lean; q.aL[0] = 0.03 - br * 0.012 + q.lean; q.aR[1] = 0.07 + br * 0.012; q.aL[1] = 0.07 + br * 0.012; q.eR = 0.24 + 0.05 * Math.sin(now * 0.6 + seed); q.eL = 0.24 + 0.05 * Math.sin(now * 0.5 + seed + 2);
    // mirar alrededor: la cabeza va por delante y el torso la sigue un poco
    var lu = now / 2.7 + seed * 1.3, ln = Math.floor(lu), lf = lu - ln, l0 = (rnd(ln, seed + 3) - 0.5) * 1.1, l1 = (rnd(ln + 1, seed + 3) - 0.5) * 1.1, lk = l0 + (l1 - l0) * ss(0.70, 0.95, lf); q.hy = lk * k; q.twist = lk * 0.16 * k; q.hp = (rnd(ln, seed + 5) - 0.45) * 0.14; q.hr = br * 0.01 + (rnd(ln, seed + 8) - 0.5) * 0.10;
    var per = 6.4, gu = now / per + seed * 0.61, gn = Math.floor(gu), t = (gu - gn) * per, L = o.only || ALL, r = rnd(gn, seed + 11); if (r < 0.22 || o.hands === false) return OUT;
    var g = L[Math.floor(rnd(gn, seed + 17) * L.length)], w = ss(0.2, 0.85, t) * ss(per - 0.5, per - 1.3, t) * k, sd = rnd(gn, seed + 23) > 0.35 ? 1 : -1, hy = -rig.shY / S * sd; OUT.name = g;
    switch (g) {
      case 1: hand(q, rig, sd, 0.02 + 0.015 * Math.sin(now * 17), hy + 0.10 * sd, 0.27 + 0.015 * Math.cos(now * 17), w); q.hr += 0.16 * sd * w; q.hp += 0.10 * w; break;                       // se rasca la cabeza
      case 2: hand(q, rig, 1, 0.17, -rig.shY / S + 0.03, -0.45, w); hand(q, rig, -1, 0.19, rig.shY / S - 0.03, -0.44, w); q.lean -= 0.03 * w; break;   // las manos juntas adelante
      case 3: hand(q, rig, sd, 0.13, hy + (0.02 + 0.07 * Math.sin(ss(1, 3, t) * 3.1)) * sd, 0.25, w); q.hp += 0.14 * w; break;                                                                    // se seca la frente
      case 4: hand(q, rig, -1, 0.26, rig.shY / S - 0.02, -0.12, w); q.hp += 0.34 * w; q.hy = q.hy * (1 - w) - 0.16 * w; break;                                                                   // mira el reloj
      case 5: hand(q, rig, 1, -0.02, 0.10, 0.48, w); hand(q, rig, -1, 0.02, -0.06, 0.50, w); q.lean -= 0.14 * w; q.hp -= 0.24 * w; q.twist += 0.12 * Math.sin(now * 1.4) * w; OUT.jaw = 0.26 * w; OUT.lid = 0.9 * w; break;   // se estira
      case 6: hand(q, rig, 1, 0.02, 0.05, -0.40, w); hand(q, rig, -1, 0.02, -0.05, -0.40, w); q.aR[1] += 0.50 * w; q.aL[1] += 0.50 * w; q.eR += 1.0 * w; q.eL += 1.0 * w; break;                // manos a la cintura
      case 7: hand(q, rig, sd, 0.16, hy + 0.01 * sd, 0.13, w); q.hp -= 0.12 * w; OUT.jaw = 0.34 * ss(0.6, 1.5, t) * ss(4.2, 3.0, t) * k; OUT.lid = OUT.jaw > 0.1 ? 0.92 : 0; break;              // bosteza, con la mano en la boca
      case 8: q.hy += (1.15 * sd - q.hy) * w; q.twist += 0.38 * sd * w; break;                                                                                                                    // mira para atrás
      case 9: var rb = Math.sin(now * 9) * 0.03; hand(q, rig, 1, 0.24 + rb, -rig.shY / S + 0.05, -0.34, w); hand(q, rig, -1, 0.24 - rb, rig.shY / S - 0.05, -0.34, w); q.hp += 0.10 * w; break;   // se frota las manos
      case 10: hand(q, rig, sd, -0.03, hy + 0.05 * sd, 0.10, w); q.hr -= 0.20 * sd * Math.sin(now * 2.1) * w; q.hp += 0.14 * w; break;                                                            // se soba la nuca
    }
    return OUT;
  }

  /* ---------------- De una pose a la otra, sin saltos ----------------
     Cuando cambia lo que hace (key), la pose que tenía se funde con la nueva en T segundos. No retrasa nada: el movimiento nuevo corre entero. */
  var F = ['bob', 'lean', 'twist', 'roll', 'hp', 'hy', 'hr', 'lR', 'lL', 'eR', 'eL', 'kR', 'kL', 'pv', 'sw', 'pr'], FN = F.length, TMP = [0, 0, 0, 0, 0];
  function settle(s, q, key, dt, T, rig) {
    var P = s.pz || (s.pz = { a: new Float32Array(FN + 5), b: new Float32Array(FN + 5), t: 1, T: 1, key: key, ok: false }), i, v, k;
    if (key !== P.key) { P.key = key; if (P.ok) { P.b.set(P.a); P.t = 0; P.T = T; } }
    P.t = Math.min(1, P.t + dt / P.T); k = 1 - ss(0, 1, P.t); if (q.root) { P.ok = false; P.t = 1; return q; }
    for (i = 0; i < FN; i++) { v = q[F[i]] || 0; if (k > 0) q[F[i]] = v += (P.b[i] - v) * k; P.a[i] = v; }
    var h = q.hip === null || q.hip === undefined ? rig.hipZ : q.hip, A = TMP; A[0] = q.aR[0]; A[1] = q.aR[1]; A[2] = q.aL[0]; A[3] = q.aL[1]; A[4] = h; for (i = 0; i < 5; i++) { if (k > 0) A[i] += (P.b[FN + i] - A[i]) * k; P.a[FN + i] = A[i]; }
    if (k > 0) { q.aR[0] = A[0]; q.aR[1] = A[1]; q.aL[0] = A[2]; q.aL[1] = A[3]; q.hip = A[4]; } P.ok = true; return q;
  }

  ACH.andar = { gait: gait, stride: stride, style: style, zombie: zombie, gesture: gesture, settle: settle, hand: hand, jerk: jerk, rnd: rnd, ss: ss, IK: null };
})();
