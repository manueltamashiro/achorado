/* ACHORADO — js/cine/pelicula-guion.js «El guion de las películas» — contrato juego/PELICULAS.md
 * Qué se ve en cada segundo de cada película: cámara, luces, actores y decorado. Los tiempos, el diálogo, los letreros y los cortes los
 * sigue mandando el archivo de cada película (despedida.js, final.js, chorrillos.js, cima.js, prologo.js, persecucion.js): aquí solo se arma
 * el plano de ACH.film.draw a partir de su estado, así que un cuadro depende nada más que del tiempo que le pasan.
 * API: ACH.film.rueda(nombre, estado, t) → true si dibujó en 3D (si no, la película usa su dibujo de siempre)
 *      nombre: 'despedida' {id, mode, t, u} · 'jarana' {t, mode} · 'aterrizaje' {t} · 'cima' {t, camX} · 'prologo' {P} · 'lancha' {t}
 * La capa de miedo (zumbido, viento, golpes en los cortes, quejidos) es ACH.film.terror. */
(function () {
  'use strict';
  var ACH = window.ACH, F = ACH && ACH.film, K = F && F.cuerpos, D = F && F.deco; if (!F || !K || !D) return;
  var U = F.util, clamp = U.clamp, lerp = U.lerp, ss = U.ss, hs = U.hs, M = F.M, Pi = Math.PI, m = K.m;
  function ramp(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
  function eio(u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
  function eout(u) { return 1 - (1 - u) * (1 - u); }
  function V(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function dlg() { try { return ACH.dialogo && ACH.dialogo.active && ACH.dialogo.active() ? ACH.dialogo.state() : null; } catch (e) { return null; } }

  /* ---------------- cámara en mano y luces que fallan ---------------- */
  function mano(c, t, k) { if (U.calm()) return c; k = k === undefined ? 1 : k; var a = Math.sin(t * 0.83) + 0.6 * Math.sin(t * 1.71 + 1) + 0.25 * Math.sin(t * 4.3 + 2), b = Math.sin(t * 0.67 + 3) + 0.6 * Math.sin(t * 1.53 + 2) + 0.25 * Math.sin(t * 3.9), d = Math.hypot(c.at[0] - c.eye[0], c.at[1] - c.eye[1], c.at[2] - c.eye[2]), q = 0.0045 * k * d; c.at = [c.at[0] + a * q * 0.5, c.at[1] + a * q * 0.6, c.at[2] + b * q]; c.eye = [c.eye[0], c.eye[1] + b * 0.006 * k, c.eye[2] + a * 0.005 * k]; c.roll = (c.roll || 0) + 0.004 * k * Math.sin(t * 0.5 + 1); return c; }
  function falla(l, t, i) {   // 1 foco que falla, 2 neón con zumbido, 3 circulina
    if (!l.fl) return 1; if (U.calm()) return l.fl === 3 ? 0.7 : 0.9; if (l.fl === 3) return 0.12 + 1.1 * Math.pow(0.5 + 0.5 * Math.sin(t * 4.2 + i), 3);
    var a = Math.floor(t * (l.fl === 2 ? 20 : 13)), r = hs(a, i + 3), bad = hs(Math.floor(t * 0.7), i + 9) > 0.55; return l.fl === 2 ? 0.88 + 0.12 * r : (bad ? (r > 0.45 ? 1 : 0.18 + 0.4 * r) : 0.96 + 0.04 * r);
  }
  // junta las luces: primero la del foco con sombra, luego las puestas a mano para los actores y al final las del lugar, por cercanía
  function luces(own, set, foc, t, k) {
    var A = set.map(function (l, i) { var q = falla(l, t, i) * (k === undefined ? 1 : k), d = Math.hypot(l.p[0] - foc[0], l.p[1] - foc[1], l.p[2] - foc[2]); return { l: { p: l.p, c: l.c, k: (l.k === undefined ? 1 : l.k) * q, r: l.r, at: l.at, ang: l.ang, halo: l.halo }, d: d / (l.r || 8) }; }).sort(function (a, b) { return a.d - b.d; });
    var sp = null, rest = []; A.forEach(function (o) { if (!sp && o.l.at && !(own[0] && own[0].at)) sp = o.l; else { if (o.l.at && 0) o.l.at = null; rest.push(o.l); } }); return (sp ? [sp] : []).concat(own, rest).slice(0, 8);
  }
  // luces para una cara: la principal de un lado, el contraluz del otro y un relleno muy bajo
  function cara(p, yaw, warm, cool, k) { var c = Math.cos(yaw), s = Math.sin(yaw); function R(x, y, z) { return [p[0] + x * c - y * s, p[1] + x * s + y * c, p[2] + z]; } k = k || 1; return [{ p: R(1.1, -1.5, 0.75), c: warm, k: 2.7 * k, r: 5 }, { p: R(-1.0, 1.2, 0.8), c: cool, k: 1.9 * k, r: 4.5 }, { p: R(1.7, 0.7, -0.6), c: [0.45, 0.5, 0.6], k: 0.8 * k, r: 5 }]; }

  /* ---------------- el montón que ronda ---------------- */
  // [quién, x, y, hacia dónde mira, velocidad, desfase]
  function monton(L, t, n) { var o = []; L.slice(0, n || 99).forEach(function (z, i) { var v = z[4] || 0, x = z[1] + Math.cos(z[3]) * v * t, y = z[2] + Math.sin(z[3]) * v * t; o.push(K.actor(z[0], { x: x, y: y, z: z[6] || 0, yaw: z[3] + 0.08 * Math.sin(t * 0.6 + i), pose: v ? 'arrastra' : (z[7] || 'acecha'), t: t + i * 1.7 })); }); return o; }
  function ojos(pts, x, y, z, a, yaw) { var c = Math.cos(yaw || 0), s = Math.sin(yaw || 0); [-1, 1].forEach(function (q) { pts.push([x - s * q * 0.034, y + c * q * 0.034, z, 0.075, 1.0, 0.78, 0.36, a], [x - s * q * 0.034, y + c * q * 0.034, z, 0.26, 0.9, 0.32, 0.08, a * 0.45]); }); }

  /* =====================================================================================================
   *  LA DESPEDIDA DE LOS JEFES. El jefe cae en (0, 0) mirando a −x; Alexander llega por −x.
   * ===================================================================================================== */
  var WA = [1.0, 0.66, 0.40], CO = [0.36, 0.55, 0.95];
  var DS = {
    chofer: { set: 'gambetta', vista: 'cerro', seat: 0.45, h: 1.46, warm: [1, 0.60, 0.30], cool: [0.40, 0.48, 0.80], wide: [[-5.0, -5.4, 0.75], [0.8, 1.2, 1.35]], mob: [[1, 9, 4.2, 3.3, 0.16], [4, 15, 1.4, 3.0, 0.22], [6, 7, 7.6, 3.6, 0.12], [2, -9, 7, 0.3, 0.1]], humo: [3.6, 1.6, 1.5], vc: [[-2.8, 1.0, 1.0], [9, -0.3, 5.6]] },
    presidenta: { set: 'cima', vista: 'ciudad', seat: 0.55, h: 1.66, warm: [1, 0.68, 0.40], cool: [0.55, 0.36, 0.60], wide: [[-5.6, -5.2, 0.7], [1.6, 1.4, 2.1]], mob: [[3, 10, -2, 2.9, 0.16], [5, 8, 7, 3.7, 0.12], [1, -4, 9, 5.0, 0.1], [8, 12.5, 3, 3.1, 0.18]], vc: [[-3.4, 1.3, 1.9], [9, 2.4, 1.9]] },
    chancaca: { set: 'kennedy', vista: 'malecon', seat: 0.42, h: 1.44, sit: 'piso', wide: [[-5.2, -5.6, 0.8], [0.6, 1.6, 1.35]], mob: [[2, 8, 7, 3.6, 0.14], [7, 12, 2, 3.0, 0.2], [4, -4, 10.5, 5.2, 0.08], [9, 4, 12, 4.4, 0.1]], vc: [[-3.0, -2.6, 1.9], [4.4, 9, 2.6]], va: 1.05 },
    wantan: { set: 'chifa', vista: 'costa', seat: 0.42, h: 1.52, sit: 'piso', warm: [1, 0.55, 0.26], cool: [0.9, 0.24, 0.14], wide: [[-4.8, -6.4, 0.9], [-0.4, 2.2, 1.5]], mob: [[3, 9, -4, 2.8, 0.14], [6, -12.6, -2.4, 0.2, 0.12], [1, 11, 1, 3.0, 0.16]], vc: [[-3.2, -1.5, 1.8], [8, 2.2, 1.9]] },
    caserita: { set: 'feria', vista: 'sanfelipe', seat: 0.45, h: 1.6, sit: 'piso', warm: [1, 0.62, 0.32], wide: [[-5.6, -5.0, 0.9], [0.8, 1.6, 1.4]], mob: [[7, 7.4, 2.4, 3.2, 0.12], [2, 12, -1.6, 3.0, 0.2], [9, -3, 7.8, 4.9, 0.06], [4, 5, -5.8, 2.4, 0.1]], vc: [[-3.4, 1.4, 1.2], [9, -0.4, 3.8]] },
    guardia: { set: 'clinica', vista: 'morroVerde', seat: 0.62, h: 1.80, warm: [0.72, 0.92, 1.0], cool: [1, 0.12, 0.08], wide: [[-5.2, -5.6, 0.8], [1.0, 2.2, 1.6]], mob: [[8, 4.6, 7.2, 4.2, 0.05], [3, 12, 0.5, 3.1, 0.18], [5, -8, 6.6, 5.6, 0.07]], vc: [[-3.6, 1.2, 1.7], [10, -0.6, 3.2]] },
    tinajon: { set: 'queirolo', vista: 'bolivar', seat: 0.55, h: 1.68, warm: [1, 0.62, 0.30], wide: [[-5.4, -5.4, 0.9], [0.4, 1.6, 1.55]], mob: [[2, 7.6, 3.6, 3.4, 0.08], [6, -9.4, 4.0, 0.0, 0.07], [1, 9.4, -2, 3.0, 0.14]], dog: 'machu', sleep: 1, vc: [[-3.4, 1.4, 1.6], [9, 0.4, 2.6]] },
    general: { set: 'loreto', vista: 'morroCamion', seat: 0.46, h: 1.62, warm: [0.92, 0.95, 1.0], cool: [0.55, 0.62, 0.70], kk: 0.8, wide: [[-5.8, -5.8, 0.9], [1.2, 1.8, 1.6]], mob: [[3, -3.4, 6.4, 4.7, 0.02], [7, 13, 1.2, 3.1, 0.16], [9, 11, -3, 2.8, 0.14], [1, -11, 3, 0.1, 0.12]], dog: 'chaski', salute: 1, vc: [[-3.4, 1.2, 1.5], [10, -0.6, 3.4]] },
    caseritamayor: { set: 'lince', vista: 'arequipa', seat: 0.41, h: 1.50, warm: [0.95, 0.95, 0.96], cool: [0.55, 0.62, 0.70], kk: 0.8, wide: [[-5.4, -5.8, 0.8], [0.6, 2.2, 1.9]], mob: [[2, -2, 19, 4.8, 0.08], [6, 10, 5, 3.4, 0.14], [4, -9, 9, 5.8, 0.1], [8, 12, -1, 3.0, 0.18]], vc: [[-3.4, 1.0, 1.0], [10, 0.6, 3.2]] },
    invicto: { set: 'arenales', vista: 'morroCruz', seat: 0.50, h: 1.48, warm: [0.40, 0.82, 1.0], cool: [1.0, 0.18, 0.62], kk: 1.1, wide: [[-4.8, -5.4, 0.9], [0.2, 2.4, 1.6]], mob: [[7, 6.6, 1.6, 3.2, 0.05], [1, -8, 1.2, 0.1, 0.08], [3, 9, -2.4, 2.9, 0.1]], vc: [[-3.6, 1.2, 1.4], [10, -1.0, 4.4]] },
    ceo: { set: 'helipuerto', vista: 'morroOcaso', seat: 0.45, h: 1.62, warm: [1, 0.60, 0.32], cool: [0.30, 0.95, 0.55], wide: [[-4.4, -6.2, 0.8], [-0.8, 2.0, 1.7]], mob: [[5, 9.4, 6.2, 4.0, 0.08], [2, 12, 1, 3.1, 0.14], [8, 6, 10, 4.2, 0.08]], vc: [[-3.6, 1.2, 1.8], [10, -0.4, 2.8]] }
  };
  F.DESPEDIDAS = DS;
  function vistaAt(d, a) { return a; }
  function jefe(id, d, t, st) {   // cae, se sienta, respira; al final: duerme, saluda o se va
    var sit = K.LIB[d.sit || 'sentado'](t, 1), dz = (d.sit === 'piso' ? 0 : d.seat - 0.45), o = { x: 0, y: 0, z: dz, yaw: Pi - 0.10, t: t, seed: 1 }, p = sit;
    if (st.ph === 'in') { var q = ramp(st.t, 0.15, 1.5), up = K.LIB.alcanza(t, 2); up.jaw = 1; p = K.mixP(up, sit, eio(q)); o.z = dz * eio(q); p.lean += 0.5 * Math.sin(q * Pi); p.hr += 0.10 * Math.sin(st.t * 30) * (1 - q); }
    if (st.cu) { p.lean *= 0.45; p.hp = lerp(0.10, -0.06, ss(0.3, 0.8, st.cu)); p.hy = 0.30; p.hr = 0.16 * (1 - st.cu); p.jaw = 0.25 + 0.5 * ss(0.55, 0.95, st.cu); }   // levanta la cara y mira
    if (st.ph === 'out') { var u = st.u; if (d.sleep) { p = K.mixP(sit, K.pose({ h: sit.h, lR: 1.5, kR: 1.0, lL: 1.35, kL: 1.2, oR: 0.2, oL: 0.2, lean: -0.22, hp: 0.55, hr: 0.35, aR: 0.5, eR: 1.1, aL: 0.55, eL: 1.1, jaw: 0.35, lid: 1 }), eio(ramp(u, 0.1, 0.5))); } else if (d.salute) p = K.mixP(K.mixP(sit, K.LIB.saluda(), eio(ramp(u, 0.05, 0.25))), sit, eio(ramp(u, 0.66, 0.9))), p.h = sit.h, p.lR = sit.lR, p.lL = sit.lL, p.kR = sit.kR, p.kL = sit.kL; else { p.hy = lerp(0, 1.15, eio(ramp(u, 0.12, 0.45))); p.hp = lerp(p.hp, 0.45, eio(ramp(u, 0.55, 0.9))); } if (!d.sleep) p.lid = eio(ramp(u, 0.72, 0.95)); }
    o.pose = p; o.talk = st.boca || 0; return K.actor(id, o);
  }
  function despedida(st, t) {
    var d = DS[st.id]; if (!d) return null; var w = d.warm || WA, c = d.cool || CO, kk = d.kk || 1, own = [], items = [], pts = [], cam, foc = [0, 0, 1], fx = {}, mode = st.mode, tt = st.t, X;
    if (mode === 'montage' && tt >= 9.2 && tt < 13.6) return vista(d, tt - 9.2, t);
    X = D.get(d.set); if (!X) return null; var env = X.env, lk = 1;
    var A = { x: -1.95, y: -0.30, yaw: 0.16, t: t, gt: 'espalda', seed: 2 }, bs = { ph: 'hold', t: tt, u: st.u || 0 }, hB = d.h - (d.sit === 'piso' ? 0.72 : 0.42) + (d.sit === 'piso' ? 0 : d.seat - 0.45), hz = hB, al = true, mb = 9, hx = 0, hy = 0;
    function cabeza(cu) { var q = jefe(st.id, d, t, { ph: 'hold', t: 9, u: 0, cu: cu }), J = q.J.h, k = q.rig.d.hk * q.rig.s * 0.11 + q.rig.d.chin * q.rig.s - q.rig.hipZ - q.rig.torsoH; hx = (J[12] + J[8] * k + J[0] * 0.5) / M; hy = (J[13] + J[9] * k) / M; hz = (J[14] + J[10] * k) / M; }   // dónde está de verdad la cara
    var S = dlg(), who = S ? S.quien : '', talkA = who === 'alexander', boca = S && !S.done ? 1 : 0; bs.boca = S && !talkA && who !== 'titina' ? boca : 0; A.talk = talkA ? boca : 0;
    if (mode === 'montage' && tt < 2.5) {   // el jefe se desploma; al fondo, los que rondan
      bs.ph = 'in'; al = false; var q = ramp(tt, 0, 2.5), kick = tt < 1.7 ? Math.max(0, 1 - Math.abs(tt - 1.3) * 5) : 0; cam = { eye: V([d.wide[0][0], d.wide[0][1], d.wide[0][2]], [d.wide[0][0] * 0.72, d.wide[0][1] * 0.72, d.wide[0][2] * 0.85], q), at: V(d.wide[1], [0, 0.1, hz * 0.95], eout(q)), fov: 40, focus: lerp(6.6, 4.8, q), ap: 3.2, roll: 0.02 }; cam.at[2] += U.calm() ? 0 : 0.05 * Math.sin(tt * 60) * kick; foc = [0, 0, 1];
      own = [{ p: [-1.8, -2.0, 2.3], c: w, k: 2.8 * kk, r: 6.5 }, { p: [1.6, 1.8, 2.2], c: c, k: 1.7 * kk, r: 6 }];
    } else if (mode === 'montage' && tt < 5.0) {   // por encima del hombro: Alexander llega
      var a = ramp(tt, 2.3, 4.7), e = eout(a); A.x = lerp(-4.6, -1.95, e); A.y = lerp(-0.75, -0.30, e); A.pose = a < 0.97 ? K.mixP(K.LIB.sigilo(t, 0), K.LIB.quieto(t, 2), ss(0.75, 1, a)) : 'quieto'; cam = { eye: [A.x - 1.55, A.y - 1.55, 1.60], at: [lerp(-0.7, -0.35, a), 0.0, lerp(1.25, hz + 0.02, 0.6)], fov: 36, focus: lerp(4.4, 3.9, a), ap: 3.6 }; foc = [-1, 0, 1]; bs.t = 9;
      own = [{ p: [-1.2, -1.5, 2.1], c: w, k: 2.6 * kk, r: 5.5 }, { p: [1.4, 1.5, 2.0], c: c, k: 1.9 * kk, r: 5.5 }, { p: [-3.4, 1.6, 2.4], c: c, k: 1.2 * kk, r: 4.5 }]; bs.ph = 'hold';
    } else if (mode === 'montage' && tt < 7.3) {   // la cara del jefe, cada vez más cerca
      var b = ramp(tt, 5, 7.3); bs.cu = 0.001 + b; cabeza(bs.cu); cam = { eye: [hx - lerp(1.05, 0.72, b), hy - lerp(0.62, 0.36, b), hz - 0.08], at: [hx, hy, hz - 0.01], fov: 27, focus: lerp(1.16, 0.74, b), ap: 4.5, roll: -0.03 }; own = cara([hx, hy, hz], Pi - 0.1, w, c, kk); al = false; foc = [0, 0, hz];
    } else if (mode === 'montage' && tt < 9.2) {   // la cara de Alexander; detrás, algo cruza
      var f = ramp(tt, 7.3, 9.2); cam = { eye: [lerp(-1.02, -1.10, f), lerp(0.10, 0.02, f), 1.60], at: [-1.86, -0.27, 1.555], fov: 28, focus: 0.98, ap: 5.5, roll: 0.02 }; own = cara([A.x, A.y, 1.58], A.yaw, w, c, kk); foc = [A.x, A.y, 1.5]; A.set = { hy: 0.10, hp: 0.04 }; if (f > 0.55) A.set.hy = 0.10 + 0.55 * eio(ramp(f, 0.6, 0.8)); mb = 0;
      items.push(K.actor(9, { x: -5.6, y: lerp(-3.6, 1.6, f), yaw: Pi / 2, pose: 'arrastra', t: t })); own.push({ p: [-5.0, -0.8, 2.6], c: c, k: 1.5 * kk, r: 4.5 });
    } else if (mode === 'out') {
      var u = st.u; bs.ph = 'out'; var go = eio(ramp(u, 0.14, 0.62)), gx = ramp(u, 0.14, 0.72); A.yaw = lerp(0.16, -2.9, eio(ramp(u, 0.05, 0.22))); A.x = lerp(-1.95, -7.6, gx); A.y = lerp(-0.30, -2.0, gx); A.pose = u < 0.16 ? 'quieto' : 'camina'; if (u > 0.40 && u < 0.52) A.set = { hy: 0.9 * Math.sin(ramp(u, 0.40, 0.52) * Pi) };
      cam = { eye: [lerp(1.5, 2.3, u), lerp(-1.35, -1.6, u), hz + lerp(0.25, 0.5, u)], at: [lerp(-1.6, -2.6, go), -0.55, lerp(hz * 0.95, hz * 0.8, u)], fov: 38, focus: lerp(3.4, 6.5, go), ap: 3 }; foc = [-1.4, -0.6, 1]; own = [{ p: [-2.6, -2.4, 2.4], c: w, k: 1.7 * kk * (1 - 0.75 * ss(0.62, 0.8, u)), r: 7 }, { p: [1.3, 1.6, 2.0], c: c, k: 1.7 * kk * (1 - 0.5 * ss(0.62, 0.8, u)), r: 5 }, { p: [-14, 0.5, 4.0], c: c, k: 3.4 * ss(0.5, 0.7, u), r: 12, halo: 0 }];
      lk = 1 - 0.85 * ss(0.62, 0.70, u) * (U.calm() ? 1 : 1 - 0.6 * (hs(Math.floor(t * 14), 2) > 0.7 ? 1 : 0) * (u < 0.8 ? 1 : 0)); mb = 0; fx.expo = 1 - 0.15 * ss(0.62, 0.78, u);
      // los que lo siguen: salen de la niebla cuando se apaga el foco
      if (u > 0.5) { var g = ramp(u, 0.6, 1); [[4, -8.6, 3.2, -1.2], [7, -10.4, 1.4, -0.7], [2, -11.4, -4.6, 0.5], [8, -7.4, 5.4, -1.6]].forEach(function (z, i) { var x = z[1] + Math.cos(z[3]) * g * 0.9, y = z[2] + Math.sin(z[3]) * g * 0.9; items.push(K.actor(z[0], { x: x, y: y, yaw: z[3] + (i > 1 ? 0 : 0.25), pose: 'arrastra', t: t + i * 2 })); }); [[-12.6, 0.4, 1.60], [-13.8, 3.4, 1.52], [-14.6, -2.4, 1.66], [-12.0, 5.2, 1.48], [-13.0, -5.0, 1.55]].forEach(function (e, i) { var on = ss(0.66 + i * 0.045, 0.72 + i * 0.045, u) * (((t * 0.9 + i * 0.7) % 2.6) < 0.10 ? 0 : 1); if (on > 0) ojos(pts, e[0], e[1], e[2], on, 0); }); }
    } else {   // el diálogo: la cámara busca a quien habla
      var li = S ? S.i : 0, dr = 0.12 * Math.sin(t * 0.23);
      if (talkA || who === 'titina') { cam = li % 2 ? { eye: [0.05 + dr, 0.75, 1.36], at: [-1.95, -0.22, 1.18], fov: 34, focus: 2.2, ap: 3.6 } : { eye: [-0.52, -0.95 + dr, 1.50], at: [-1.95, -0.28, 1.31], fov: 33, focus: 1.55, ap: 4 }; foc = [-1.6, -0.3, 1.4]; own = cara([A.x, A.y, 1.58], A.yaw, w, c, kk); A.set = { hy: 0.06 }; }
      else { bs.cu = li % 3 === 1 ? 0.45 : 0.25; cabeza(bs.cu); cam = li % 3 === 1 ? { eye: [hx - 1.15, hy - 0.85 + dr * 0.6, hz + 0.02], at: [hx, hy, hz - 0.15], fov: 32, focus: 1.42, ap: 4.4 } : { eye: [-3.0 + dr * 0.5, -1.75, 1.60], at: [hx - 0.10, hy + 0.02, hz - 0.30], fov: 33, focus: 3.2, ap: 4 }; if (d.sit !== 'piso' && 0) cam.at[2] += 0; foc = [-0.4, 0, 1.2]; own = cara([hx, hy, hz], Pi - 0.1, w, c, kk); }
    }
    items.push(jefe(st.id, d, t, bs)); if (al) { items.push(K.actor('alex', A)); if (d.dog) { var mv = A.pose === 'camina' || A.pose !== 'quieto' && mode === 'montage' && tt < 4.6; items.push(K.dog(d.dog, { x: A.x - 0.45, y: A.y + 0.85, yaw: A.yaw + 0.15, t: t, walk: mv, sit: !mv, look: 0.3 })); } }
    if (mb) items = items.concat(monton(d.mob, t % 60, mb)); if (d.humo) humo(pts, d.humo, t);
    return { cam: mano(cam, t, mode === 'montage' ? 1.2 : 0.8), env: env, lights: luces(own, X.lights, foc, t, lk), items: X.items.concat(items), pts: X.pts.concat(pts), shAt: [foc[0], foc[1], 0], fx: fx };
  }
  function humo(pts, p, t) { for (var i = 0; i < 26; i++) { var u = (t * 0.16 + i / 26) % 1; pts.push([p[0] + 1.6 * u * u + 0.22 * Math.sin(i * 3 + t * 0.7) * u, p[1] + 0.35 * Math.sin(i * 5) * u, p[2] + 4.4 * u, 0.35 + 1.7 * u, 0.12, 0.11, 0.11, 0.20 * Math.sin(u * Pi), 1]); } }
  function vista(d, tt, t) {   // Alexander de espaldas mira lo que sigue; algo lo mira a él
    var X = D.get(d.vista), u = ramp(tt, 0, 4.4), va = d.va || 0, A = { x: 0, y: 0, yaw: va, t: t, gt: 'espalda', pose: 'mira', seed: 2 }, e = d.vc[0], pts = [], items = [];
    var cam = { eye: [e[0] * lerp(1.12, 0.92, u), e[1] * lerp(1.15, 0.85, u), lerp(e[2] - 0.15, e[2] + 0.25, u)], at: d.vc[1], fov: 40, focus: Math.hypot(e[0], e[1]) + 0.2, ap: 1.6, far: 3000 }, c = Math.cos(va), s = Math.sin(va);
    items.push(K.actor('alex', A)); if (d.dog) items.push(K.dog(d.dog, { x: 0.2 * c + 0.9 * s, y: 0.2 * s - 0.9 * c, yaw: va + 0.2, t: t, sit: true }));
    if (X.verde) { var q = 0.6 + 0.4 * Math.sin(t * 2.4); pts.push([X.verde[0], X.verde[1], X.verde[2], 22, 0.10, 0.9, 0.35, 0.55 * q], [X.verde[0], X.verde[1], X.verde[2], 6, 0.4, 1, 0.6, 0.9 * q]); }
    if (X.camion) { var cx = lerp(120, 170, u); pts.push([cx, -8, 2.0, 2.2, 1, 0.12, 0.06, 0.8], [cx, -5.6, 2.0, 2.2, 1, 0.12, 0.06, 0.8]); }
    // en la niebla, a media distancia, uno que se da la vuelta
    var zx = 11 * c - (d.vista === 'malecon' ? 0 : 3.2) * s, zy = 11 * s + 3.2 * c; if (!/ciudad|cerro|malecon|costa|morroOcaso/.test(d.vista)) items.push(K.actor(5, { x: zx, y: zy + 1.4, yaw: lerp(0.4, 3.3, eio(ramp(tt, 2.0, 3.4))), pose: 'acecha', t: t }), K.actor(1, { x: 17 * c, y: 17 * s - 5.4, yaw: 1.2, pose: 'arrastra', t: t }));
    var own = [{ p: [-1.6 * c - 1.6 * s, -1.6 * s + 1.6 * c, 2.3], c: d.cool || CO, k: 1.25, r: 5 }, { p: [1.3 * c + 1.6 * s, 1.3 * s - 1.6 * c, 2.0], c: d.warm || WA, k: 1.3, r: 5 }];
    return { cam: mano(cam, t, 0.7), env: X.env, lights: luces(own, X.lights, [2, 0, 1], t), items: X.items.concat(items), pts: X.pts.concat(pts), shAt: [3 * c, 3 * s, 0] };
  }

  /* =====================================================================================================
   *  LA ÚLTIMA JARANA (Barranco). Jaranón en el borde del tabladillo; el público muerto se mece.
   * ===================================================================================================== */
  var PUB = [[2, -1.0, -2.6], [5, -1.3, 1.9], [7, -2.6, -0.9], [1, -2.9, 2.9], [4, -3.7, -2.9], [8, -4.2, 0.9], [3, -5.3, -1.0], [6, -5.6, 2.4], [9, -0.4, 3.6]];
  function jarana(st, t) {
    var X = D.get('pena'), S = dlg(), who = S ? S.quien : '', boca = S && !S.done ? 1 : 0, items = [], pts = [], own = [], cam, foc = [2, -0.4, 1.2], play = ramp(t, 7.0, 7.6), sw = ramp(t, 9.2, 12.5), point = eio(ramp(t, 17.2, 18.4)), end = t >= 21.6;
    var J = K.LIB.sentado(t, 1); J.jaw = play * (0.12 + 0.14 * Math.abs(Math.sin(t * 1.96))) * (1 - point); J.lean = 0.16; J.hp = 0.02 + 0.05 * Math.sin(t * 0.98) * play; J.hr = 0.10 * Math.sin(t * 1.96) * play; if (point > 0 && !(end && S && S.i > 1)) { var Pq = K.mixP(J, K.pose({ h: J.h, lR: J.lR, kR: J.kR, lL: J.lL, kL: J.kL, oR: J.oR, oL: J.oL, lean: 0.12, hy: -1.15, tw: -0.35, aR: 0.6, eR: 0.8, aL: 1.35, sL: 1.15, gL: 0.3, eL: 0.12, jaw: 0.2 }), point); J = Pq; }
    items.push(K.actor('jaranon', { x: 2.12, y: 0.30, z: 0.17, yaw: Pi, pose: J, t: t, talk: who === 'jaranon' ? boca : 0, seed: 1 }));
    if (t < 4.8) { var a = ramp(t, 0.8, 4.6), ax = lerp(-6.2, 0.7, a), ay = lerp(-1.6, -0.75, a); items.push(K.actor('alex', { x: ax, y: ay, yaw: 0.12, pose: a < 1 ? 'camina' : 'quieto', t: t, gt: 'espalda', seed: 2 })); }
    else { var P = K.LIB.toca(t * (play > 0 ? 1 : 0.15)); if (play < 1) P.eR = 1.2; P.hy = who === 'alexander' ? 0.55 : 0.30 + 0.2 * Math.sin(t * 0.4); items.push(K.actor('alex', { x: 2.14, y: -0.92, z: 0.17, yaw: Pi, pose: P, t: t, talk: who === 'alexander' ? boca : 0, gt: 'toca', seed: 2, bird: false }));
      var bz = 0.62 + 0.48, fl = 1 - eio(ramp(t, 4.95, 6.6)), k = 0.62; items.push({ mesh: K.titina(), mats: K.birdM(m.ch(m.T((3.4 - 3.6 * fl) * M, (-1.9 - 1.4 * fl) * M, (bz + 0.02 + 1.3 * fl) * M), m.RZ(Pi - 0.4 + 0.5 * Math.sin(t * 0.8) * (1 - fl))), k, fl > 0.02 ? Math.sin(t * 26) * 0.9 : 0, fl <= 0.02) }); }
    PUB.forEach(function (z, i) { var p = K.LIB.acecha(t, z[0] * 1.7); var q = Math.sin(t * 1.309 + 0.25 * Math.sin(i)); p.roll = lerp(p.roll, 0.17 * q, sw); p.hr = lerp(p.hr, 0.22 * q, sw); p.jaw = lerp(p.jaw, 0.25 + 0.15 * q, sw); items.push(K.actor(z[0], { x: z[1], y: z[2], yaw: Math.atan2(-0.3 - z[2], 2.1 - z[1]), pose: p, t: t, seed: z[0] * 1.7 })); });
    var luna = 0.4 + 1.6 * ramp(t, 11, 14.4);
    if (t < 4.8) { var u = ramp(t, 0, 4.8); cam = { eye: [lerp(-8.6, -7.0, u), lerp(-3.6, -2.7, u), lerp(1.15, 1.45, u)], at: [1.6, -0.1, 1.25], fov: 40, focus: lerp(9, 8, u), ap: 2.6 }; own = [{ p: [0.2, -1.6, 2.6], c: [1, 0.6, 0.28], k: 1.9, r: 8 }, { p: [-6.4, 1.8, 3.2], c: [0.4, 0.5, 0.9], k: 1.6, r: 8 }]; foc = [0, 0, 1]; }
    else if (t < 7.2) { var b = ramp(t, 4.8, 7.2); cam = { eye: [lerp(0.35, 0.55, b), lerp(-2.6, -2.2, b), 1.45], at: [2.05, -0.36, 1.18], fov: 38, focus: 2.4, ap: 3.4 }; own = cara([2.1, -0.3, 1.5], Pi, [1, 0.62, 0.32], [0.5, 0.35, 0.8], 1); }
    else if (t < 9.6) { var c = ramp(t, 7.2, 9.6); cam = { eye: [lerp(0.90, 1.05, c), 0.80, 1.40], at: [2.0, 0.30, 1.47], fov: 31, focus: 1.12, ap: 4.4, roll: -0.03 }; own = cara([2.12, 0.3, 1.45], Pi, [1, 0.62, 0.32], [0.9, 0.2, 0.16], 1); }
    else if (t < 13.2) { var e = ramp(t, 9.6, 13.2); cam = { eye: [lerp(3.7, 3.2, e), lerp(-1.9, 0.6, e), 1.75], at: [-2.6, lerp(-0.6, 0.4, e), 1.30], fov: 42, focus: 5.0, ap: 2.6 }; foc = [-2, 0, 1]; own = [{ p: [0.4, 0.2, 3.4], c: [1, 0.58, 0.26], k: 1.9, r: 7 }, { p: [-6.2, 0.2, 2.8], c: [0.36, 0.46, 0.85], k: 2.0, r: 7 }, { p: [-3.0, 4.6, 2.4], c: [0.9, 0.2, 0.12], k: 1.3, r: 6 }]; PUB.forEach(function (z, i) { var on = ramp(t, 10.2 + i * 0.12, 10.7 + i * 0.12) * (((t * 0.8 + i * 0.7) % 3) < 0.12 ? 0 : 1); if (i > 2) ojos(pts, z[1] + 0.09, z[2], 1.55, 0.35 * on, 0); }); }
    else if (t < 16.8) { var f = ramp(t, 13.2, 16.8); cam = { eye: [lerp(0.9, 1.5, f), lerp(0.2, 2.6, f), 1.62], at: [2.45, 7.4, 1.98], fov: 40, focus: lerp(6.8, 5, f), ap: 1.2, far: 900 }; own = [{ p: [2.3, 6.2, 2.4], c: [0.36, 0.50, 0.9], k: 1.6, r: 5 }]; foc = [2.3, 6, 1.6]; }
    else if (!end || !S) { var g = ramp(t, 16.8, 21.6); cam = { eye: [lerp(-0.7, -0.35, g), lerp(-2.5, -2.1, g), 1.62], at: [2.2, 0.55, 1.22], fov: 40, focus: 3.3, ap: 2.8 }; own = cara([2.1, -0.2, 1.5], Pi, [1, 0.62, 0.32], [0.42, 0.5, 0.9], 1); }
    else if (who === 'alexander') { cam = { eye: [0.72, -1.75, 1.50], at: [2.1, -0.86, 1.30], fov: 34, focus: 1.6, ap: 4 }; own = cara([2.14, -0.92, 1.5], Pi, [1, 0.62, 0.32], [0.42, 0.5, 0.9], 1); }
    else { cam = { eye: [0.62, 1.15, 1.42], at: [2.08, 0.26, 1.24], fov: 34, focus: 1.6, ap: 4 }; own = cara([2.12, 0.3, 1.45], Pi, [1, 0.62, 0.32], [0.42, 0.5, 0.9], 1); }
    var L = X.lights.map(function (l) { if (l.c[2] > l.c[0] && l.p[1] > 6) { return { p: l.p, c: l.c, k: l.k * luna, r: l.r, halo: l.halo }; } return l; });
    pts.push([13.7, 200, 30, 30, 1, 0.7, 0.36, 0.4 * ramp(t, 11, 14)]); return { cam: mano(cam, t, 0.8), env: X.env, lights: luces(own, L, foc, t), items: X.items.concat(items), pts: X.pts.concat(pts), shAt: [foc[0], foc[1], 0] };
  }

  /* =====================================================================================================
   *  EL ATERRIZAJE (Costa Verde → Playa Barranco)
   * ===================================================================================================== */
  var MESH = {};
  function kit(n, fn) { if (!MESH[n]) { var k = new D.Kit(); fn(k); MESH[n] = k.malla(); } return MESH[n]; }
  function vela() { return kit('vela', function (k) { k.srf(56, 10, function (u, v, o) { var a = (u - 0.5) * 1.9, r = 4.2, x = 0.75 - v * 2.0 * (1 - 0.5 * Math.pow(Math.abs(u - 0.5) * 2, 3)), z = Math.cos(a) * r - 4.2 + 6.6 + 0.22 * Math.sin(v * Pi) + 0.05 * Math.abs(Math.sin(u * 56)); o.p = [x, Math.sin(a) * r, z]; o.n = [0.1, Math.sin(a), Math.cos(a)]; }, function (u) { var q = Math.floor(u * 14); return q % 4 === 0 ? [176, 44, 110] : (q % 4 === 2 ? [190, 156, 40] : [52, 128, 150]); }, 2, true); for (var i = 0; i < 15; i++) { var a = (i / 14 - 0.5) * 1.8, s = a < 0 ? -1 : 1; k.tubo([0.55, Math.sin(a) * 4.2, Math.cos(a) * 4.2 + 2.4], [0.06, s * 0.24, 1.72], 0.008, 0.006, [30, 28, 30], 2, 4); k.tubo([-0.8, Math.sin(a) * 4.2, Math.cos(a) * 4.2 + 2.4], [-0.02, s * 0.24, 1.72], 0.008, 0.006, [30, 28, 30], 2, 4); } }); }
  function gaviota(x, y, z, yaw, t, i) { var G = MESH.gav || (MESH.gav = ACH.humanos3d.bird([176, 176, 172], [70, 72, 76], [180, 180, 176], [60, 52, 40], [170, 120, 40], { k: 0.8 })); return { mesh: G, mats: K.birdM(m.ch(m.T(x * M, y * M, z * M), m.RZ(yaw)), 0.8, Math.sin(t * 7 + i * 2) * 0.7, false), shadow: false }; }
  function E3(x, y, z, yaw, r, p) { return m.ch(m.T(x * M, y * M, z * M), m.RZ(yaw || 0), m.RX(r || 0), m.RY(p || 0)); }
  function aterrizaje(st, t) {
    var X = D.get('playa'), items = [], pts = [], own = [], cam, foc = [0, 0, 1], i, w = [1, 0.58, 0.28], c = [0.40, 0.46, 0.80], S = dlg(), tk = S && S.quien === 'alexander' && !S.done ? 1 : 0;
    var mob = [[1, 7, 6, 3.4, 0.2], [4, 12, 3, 3.2, 0.25], [2, -9, 7.5, 5.6, 0.12], [6, 16, 8, 3.7, 0.2]];
    function vuela(x, y, z, yaw, r) { items.push({ mesh: vela(), mats: m.one(m.ch(E3(x, y, z, yaw, r), m.I())) }); var P = K.LIB.cuelga(t); P.rr = r; items.push(K.actor('alex', { x: x, y: y, z: z + 0.0, yaw: yaw, pose: P, t: t, gt: 'espalda', seed: 2 })); }
    if (t < 4) { var u = t / 4, x = lerp(-34, -8, u), y = lerp(-36, -22, u), z = lerp(34, 17, u); vuela(x, y, z, 0.42, 0.12 * Math.sin(t * 0.9)); cam = { eye: [lerp(-46, -20, u), lerp(-46, -34, u), lerp(34.5, 19.5, u)], at: [x + lerp(5, 1, u), y + 4, z + lerp(0.5, 2.2, u)], fov: 42, focus: 14, ap: 1, far: 3000 }; own = [{ p: [x - 2, y - 3, z + 3], c: w, k: 2.2, r: 9 }]; foc = [x, y, z]; for (i = 0; i < 6; i++) items.push(gaviota(x + 5 + i * 1.8 + t * 1.5, y - 2 + Math.sin(i * 3) * 6, z - 1 + Math.cos(i * 2) * 3, 0.5, t, i)); }
    else if (t < 8.75) { var a = (t - 4) / 4.75, x2 = lerp(-30, -9, eio(a) * 0.7 + a * 0.3), y2 = lerp(-13, -3, a), z2 = lerp(13, 5.6, a); vuela(x2, y2, z2, 0.45, 0.14 * Math.sin(t * 0.8 + 0.6)); var Y = t < 6.6; cam = Y ? { eye: [x2 + 3.6, y2 - 1.9, z2 + 0.6], at: [x2 - 0.2, y2 + 0.2, z2 + 1.5], fov: 48, focus: 3.9, ap: 2.6, far: 3000 } : { eye: [x2 - 3.4, y2 - 1.6, z2 + 2.4], at: [lerp(-3, 0.5, a), 3.2, 1.0], fov: 46, focus: 9, ap: 1.4, far: 3000 }; own = [{ p: [x2 + 1.8, y2 - 2, z2 + 2.4], c: w, k: 2.0, r: 6 }, { p: [x2 - 1.8, y2 + 1.8, z2 + 2.2], c: c, k: 1.5, r: 5 }]; foc = [x2, y2, z2]; [[1, -4, 2.4], [5, 0.5, 4.2], [2, 3.5, 1.0], [7, -1.6, 6.4], [3, 6, 4], [8, 8.4, 1.6], [4, -7, 5.4]].forEach(function (z, i) { items.push(K.actor(z[0], { x: z[1], y: z[2], z: 0, yaw: Math.atan2(y2 - z[2], x2 - z[1]), pose: 'alcanza', t: t + i, add: { hp: -0.45, aR: 0.5, aL: 0.5 } })); }); items.push({ mesh: K.titina(), mats: K.birdM(E3(x2 + 0.7, y2 - 1.2 + 0.2 * Math.sin(t * 2), z2 + 1.7 + 0.15 * Math.sin(t * 2.6), 0.45), 0.62, Math.sin(t * 24) * 0.9, false) }); }
    else if (t < 14) { var q = t - 8.75, tc = 1.25, air = q < tc, h = air ? 5.2 * Math.pow(1 - q / tc, 0.8) : 0, sq = Math.max(0, 1 - Math.abs(q - tc - 0.12) * 4), fall = ramp(q, tc, 2.6), x3 = lerp(-1.6, 0, Math.min(1, q / tc)); var kn = K.pose({ h: 0.42, lR: 1.25, kR: 1.35, lL: 0.15, kL: 1.65, lean: 0.55, hp: 0.15, aR: 1.05, eR: 0.10, aL: 0.4, eL: 0.6, sL: 0.3 }), up = K.LIB.guardia(t, 2), P3 = air ? K.LIB.cuelga(t) : K.mixP(kn, up, eio(ramp(q, 3.1, 4.3))); if (!air) P3.hy = 0.7 * Math.sin(ramp(q, 2.4, 3.2) * Pi); items.push(K.actor('alex', { x: x3, y: 0, z: h - 0.02, yaw: -0.35, pose: P3, t: t, gt: 'espalda', seed: 2 }));
      items.push({ mesh: vela(), mats: m.one(m.ch(E3(x3 - 2.6 * fall, 0.4 * fall, h - 6.2 * fall * fall, -0.35, 0.25 * Math.sin(q * 4) * fall), m.S(1, 1, 1 - 0.35 * fall))) }); cam = { eye: [lerp(3.5, 2.7, ramp(q, 0, 5)), lerp(-3.0, -2.2, ramp(q, 0, 5)), 0.55], at: [x3 * 0.5, 0.1, air ? 0.9 + h * 0.75 : lerp(0.85, 1.2, ramp(q, 3.1, 4.3))], fov: 42, focus: 4.0, ap: 3, roll: 0.03 * sq }; if (!U.calm()) cam.at[2] += 0.08 * sq * Math.sin(q * 70); own = [{ p: [2.0, -2.0, 2.0], c: w, k: 1.5, r: 6 }, { p: [-1.8, 1.8, 2.0], c: c, k: 1.6, r: 5.5 }]; for (i = 0; i < 20; i++) { var g = ramp(q, tc, tc + 1.6), an = i * 0.7; if (g > 0 && g < 1) pts.push([Math.cos(an) * (0.4 + 1.5 * g), Math.sin(an) * (0.4 + 1.3 * g), 0.15 + 0.5 * g * hs(i, 2), 0.4 + 0.7 * g, 0.42, 0.34, 0.26, 0.30 * (1 - g), 1]); } if (q > 2.2) items = items.concat(monton([[4, -6.5, 3.8, -0.5, 0.25], [1, -8, 1.2, 0, 0.2], [6, -7.4, 6.4, -0.7, 0.2]], q - 2.2)); }
    else { var r = t - 14, z4 = ramp(r, 0, 4.6), bo = r > 4.6; items.push(K.actor('alex', { x: 0, y: 0, yaw: -0.75, pose: 'quieto', t: t, gt: 'espalda', seed: 2, talk: tk, set: { hy: 0.15 * Math.sin(t * 0.6), hp: -0.05, sR: 0.24, sL: 0.24 } })); items.push({ mesh: kit('capa', function (k) { k.srf(22, 26, function (u, v, o) { var y = (u - 0.5) * (0.42 + v * 0.7); o.p = [-0.13 - v * 0.75 + 0.10 * Math.sin(v * 6 + u * 4) * v, y, 1.40 - v * 0.95 + 0.07 * Math.sin(u * 9 + v * 5) * v]; o.n = [-0.8, 0.3 * Math.cos(u * 9), 0.4]; }, function (u) { return Math.floor(u * 7) % 2 ? [176, 44, 110] : [52, 128, 150]; }, 2, true); }), mats: m.one(E3(0, 0, 0, -0.75, 0.05 * Math.sin(t * 5), 0.06 * Math.sin(t * 3.4))) });
      cam = bo ? { eye: [1.30, -1.55, 1.42], at: [0, -0.05, 1.32], fov: 36, focus: 2.0, ap: 3.4 } : { eye: [lerp(2.7, 1.9, z4), lerp(-3.2, -2.2, z4), lerp(0.40, 0.75, z4)], at: [0, 0, lerp(1.25, 1.42, z4)], fov: 38, focus: lerp(4.1, 2.95, z4), ap: 2.8 }; own = cara([0, 0, 1.55], -0.75, w, c, 1); items = items.concat(monton(mob, r, 4)); items.push(K.actor(8, { x: -3.6 + r * 0.05, y: 5.4 - r * 0.12, yaw: -1.0, pose: 'arrastra', t: t })); }
    return { cam: mano(cam, t, 1), env: X.env, lights: luces(own, X.lights, foc, t), items: X.items.concat(items), pts: X.pts.concat(pts), shAt: [foc[0], foc[1], 0] };
  }

  /* =====================================================================================================
   *  LA CIMA DEL CERRO: de espaldas, el paneo sobre Lima y la cara
   * ===================================================================================================== */
  function cima(st, t) {
    var X = D.get('cima'), items = [], pts = [], own, cam, ex = -13.6, ey = 0, yaw = Pi, foc = [ex, ey, 1], w = [1, 0.58, 0.32], c = [0.42, 0.44, 0.78];   // el filo da a −x
    function dir(a, z, r) { return [ex + Math.cos(a) * (r || 60), ey + Math.sin(a) * (r || 60), z]; }
    if (t < 3) { var u = eio(ramp(t, 0.2, 2.6)); items.push(K.actor('alex', { x: ex, y: ey, yaw: yaw, pose: 'mira', t: t, gt: 'espalda', seed: 2 })); cam = { eye: [ex + lerp(4.6, 2.9, u), ey + lerp(1.5, 0.95, u), lerp(1.0, 1.85, u)], at: [ex - 7, ey - 0.4, lerp(1.9, 0.9, u)], fov: 40, focus: lerp(4.7, 3.1, u), ap: 1.8, far: 1500 }; own = [{ p: [ex + 1.6, ey - 1.6, 2.3], c: c, k: 1.3, r: 5 }, { p: [ex - 1.2, ey + 1.6, 2.2], c: w, k: 1.8, r: 5 }]; }
    else if (t < 9) { var a = Pi + 0.75 - (st.camX || 0) / 720; cam = { eye: [ex, ey, 1.75], at: dir(a, -7), fov: 42, focus: 60, ap: 0, far: 1500 }; own = []; for (var i = 0; i < 7; i++) { var q = (t * 0.10 + i * 0.37) % 1; pts.push([ex + Math.cos(Pi + 0.9 - i * 0.42) * (70 + i * 17), ey + Math.sin(Pi + 0.9 - i * 0.42) * (70 + i * 17), -28 + q * 26, 8 + q * 14, 0.10, 0.09, 0.09, 0.22 * (1 - q), 1]); pts.push([ex + Math.cos(Pi + 0.9 - i * 0.42) * (70 + i * 17), ey + Math.sin(Pi + 0.9 - i * 0.42) * (70 + i * 17), -28, 5 + 1.5 * Math.sin(t * 9 + i), 1, 0.4, 0.1, 0.7]); } }
    else { var p = ramp(t, 9, 16.5), wd = t >= 12 && t < 12.7, tr = eio(ramp(t, 14.2, 14.7)) * (1 - eio(ramp(t, 15.6, 16.1))); items.push(K.actor('alex', { x: ex, y: ey, yaw: yaw, pose: 'mira', t: t, gt: 'espalda', seed: 2, set: { hy: 0.10 - 1.0 * tr, hp: wd ? -0.10 : 0.02, jaw: wd ? 0.25 : 0.03 } })); cam = { eye: [ex - lerp(1.55, 0.86, p), ey + lerp(-0.75, -0.34, p), lerp(1.36, 1.54, p)], at: [ex, ey + lerp(0.04, 0.02, p), lerp(1.50, 1.56, p)], fov: 32, focus: lerp(1.72, 0.92, p), ap: 4, roll: -0.03 * p }; own = cara([ex, ey, 1.57], yaw, w, c, 1); foc = [ex, ey, 1.5]; var h = ramp(t, 10.5, 16.5); [[3, 6.4, 1.9], [7, 8.0, -0.8], [1, 9.6, 3.0], [5, 7.4, 4.2]].forEach(function (z, i) { items.push(K.actor(z[0], { x: ex + z[1] - h * 2.3, y: ey + z[2] - 0.3 * h, z: 0, yaw: Pi - 0.15, pose: 'arrastra', t: t + i })); }); own.push({ p: [ex + 5.4, ey + 1.4, 3.0], c: c, k: 1.6, r: 7 }); }
    var E = X.env; if (t < 9) { E = {}; for (var q0 in X.env) E[q0] = X.env[q0]; E.fogD = 0.0042; E.fogH = 0.03; E.fogMax = 0.9; E.win = 0.42; }
    return { cam: mano(cam, t, t > 3 && t < 9 ? 0.15 : 1), env: E, lights: luces(own, X.lights, foc, t), items: X.items.concat(items), pts: X.pts.concat(pts), shAt: [foc[0], foc[1], 0] };
  }

  /* =====================================================================================================
   *  EL PRÓLOGO: la combi por dentro (se juega). El juego usa x a lo ancho, z hacia el fondo; aquí X = z, Y = −x.
   * ===================================================================================================== */
  var CL = {
    celular: { H: 26.5, thin: 1, skin: [186, 128, 92], top: [52, 88, 96], slv: 'long', bot: [44, 50, 70], hair: { s: 'grena', c: [28, 24, 26] }, shoe: [190, 186, 180] },
    duerme: { H: 28, skin: [172, 116, 82], top: [112, 92, 60], slv: 'long', bot: [58, 58, 62], hair: { s: 'corto', c: [40, 34, 32] }, hat: { k: 'gorra', c: [44, 60, 96] }, stubble: 1, shoe: [30, 28, 28] },
    audifonos: { H: 27, fem: true, skin: [196, 140, 104], top: [126, 40, 56], slv: 'short', bot: [40, 44, 62], hair: { s: 'largo', c: [36, 26, 24] }, shoe: [40, 38, 42] },
    tose: { H: 28.5, skin: [168, 128, 96], top: [132, 126, 112], slv: 'long', bot: [62, 58, 56], hair: { s: 'cana', c: [150, 146, 140] }, old: 1, mostacho: 1, shoe: [30, 26, 24] },
    senora: { H: 25.5, fem: true, fat: 1, skin: [180, 124, 90], top: [120, 62, 98], slv: 'long', bot: [60, 50, 64], skirt: { c: [66, 54, 72], len: 1.2 }, hair: { s: 'moño', c: [70, 64, 62] }, old: 1, shoe: [40, 32, 30] },
    lucho: { H: 28, fat: 1, belly: 1, skin: [178, 120, 84], top: [104, 126, 146], slv: 'short', bot: [44, 44, 54], hair: { s: 'corto', c: [34, 32, 30] }, hat: { k: 'gorra', c: [40, 40, 46] }, mustache: true, shoe: [26, 24, 26] }
  };
  Object.keys(CL).forEach(function (k) { var a = CL[k], z = {}, q; a.mouth = 'closed'; K.LOOKS['p_' + k] = a; for (q in a) z[q] = a[q]; z.skin = [122, 130, 102]; z.eyes = 'zombie'; z.mouth = 'wide'; z.rot = 1; z.blood = 1.6; z.faceBlood = 1; z.stubble = 0; K.LOOKS['z_' + k] = z; });
  D.SET.busP = function () {   // las medidas de prologo.js: ancho ±1,8, alto 2, del parabrisas (0,8) al fondo (7,15)
    var k = new D.Kit(), T = D.mats, i, c = [150, 148, 138], W = 1.82, x0 = 0.2, x1 = 7.15, h = 2.05; k.piso(x0, -W, x1, W, 0, [62, 58, 60], T.LOSA); k.quad([x0, -W, h], [x1, -W, h], [x1, W, h], [x0, W, h], [0, 0, -1], [128, 120, 106], T.CUERO);
    [1, -1].forEach(function (s) { var d0 = 3.65, d1 = 4.6; function pared(a, b) { k.box(a, s > 0 ? W : -W - 0.06, 0, b, s > 0 ? W + 0.06 : -W, 0.98, c, T.MURO); k.box(a, s > 0 ? W : -W - 0.06, 1.74, b, s > 0 ? W + 0.06 : -W, h, c, T.MURO); } if (s < 0) { pared(x0, d0); pared(d1, x1); } else pared(x0, x1); [1.5, 2.6, 3.62, 4.62, 5.55, 6.25, 7.05].forEach(function (x) { k.box(x - 0.05, s > 0 ? W - 0.03 : -W - 0.06, 0.98, x + 0.05, s > 0 ? W + 0.06 : -W + 0.03, 1.74, c, T.MURO); }); k.tubo([1.2, s * 0.5, 1.93], [6.9, s * 0.5, 1.93], 0.018, 0.018, [170, 168, 158], T.METAL, 8); for (i = 0; i < 6; i++) k.tubo([1.8 + i * 0.9, s * 0.5, 1.93], [1.8 + i * 0.9, s * 0.5, h], 0.012, 0.012, [170, 168, 158], T.METAL, 6); });
    k.box(x1, -W, 0, x1 + 0.06, W, 0.98, c, T.MURO); k.box(x1, -W, 1.74, x1 + 0.06, W, h, c, T.MURO); k.box(x1, -0.05, 0.98, x1 + 0.06, 0.05, 1.74, c, T.MURO);
    [5.2, 5.9, 6.6].forEach(function (x) { [[0.33, 1.76], [-1.76, -0.33]].forEach(function (b) { k.box(x - 0.24, b[0], 0.28, x + 0.24, b[1], 0.45, [96, 34, 36], T.CUERO); k.box(x + 0.20, b[0], 0.40, x + 0.30, b[1], 1.12, [84, 28, 30], T.CUERO); k.box(x - 0.2, b[0] + 0.1, 0, x - 0.16, b[0] + 0.14, 0.28, [70, 70, 72], T.METAL); k.box(x - 0.2, b[1] - 0.14, 0, x - 0.16, b[1] - 0.1, 0.28, [70, 70, 72], T.METAL); }); });
    k.letrero(7.11, 0.9, 1.88, 1.2, 0.2, Pi, 'DIOS ES MI COPILOTO', { bg: '#701814', fg: '#e8c060' }); k.letrero(7.11, -0.9, 1.88, 1.2, 0.2, Pi, 'AL FONDO HAY SITIO', { bg: '#14181c', fg: '#e8e0c8' }); k.basura(4.3, -1.4, 6.8, 1.4, 16, 3); k.box(3.2, -0.2, 2.0, 3.6, 0.2, h - 0.005, [255, 206, 140], -0.7);
    // la calle que pasa: casas a oscuras a los dos lados (se mueven aparte)
    return k.fin(F.env('noche', { fogD: 0.018, wet: 0.35, vol: 0.5, motes: 60, hills: 0.4, expo: 1.10, vig: 1.0, nt: 0.8 }));
  };
  function calle() { return kit('calle', function (k) { var T = D.mats, i; k.piso(-6, -16, 40, 16, -0.75, [66, 64, 64], T.PISTA); for (i = 0; i < 5; i++) [1, -1].forEach(function (s) { var x = -4 + i * 8.6; k.en(s > 0 ? x : x + 7.8, s * 7.5, -0.7, s > 0 ? 0 : Pi, function (q) { q.casa(0, 7.8, 2.8 + (hs(i, s) > 0.5 ? 2.8 : 0), 5, [[128, 104, 78], [96, 108, 108], [124, 80, 70]][i % 3], T.MURO, i + s * 3); }); }); }); }
  function prologo(st) {
    var P = st.P, t = P.t, X = D.get('busP'), items = [], pts = [], i, SP = 8, S = dlg(), who = S ? S.quien : '', bk = S && !S.done ? 1 : 0, fl = U.calm() ? 1 : (hs(Math.floor(t * 12), 4) > 0.93 || (Math.sin(t * 0.5) > 0.93 && hs(Math.floor(t * 16), 5) > 0.5) ? 0.25 : 1), dead = P.zs.length > 0;
    var OF = 43, sx = ((t * SP) % OF); [0, 1].forEach(function (q) { items.push({ mesh: calle(), mats: m.one(m.T((sx - OF * q) * M, 0, 0)), shadow: false }); }); var own = [{ p: [3.4, 0, 1.92], c: dead ? [1, 0.42, 0.24] : [1, 0.74, 0.44], k: 2.3 * fl, r: 7 }, { p: [6.4, 0, 1.85], c: dead ? [1, 0.36, 0.20] : [0.95, 0.72, 0.46], k: 1.35 * fl, r: 4 }, { p: [1.9, 0.3, 1.7], c: [0.90, 0.80, 0.70], k: 2.6, r: 6.5 }];
    for (i = 0; i < 2; i++) { var lx = ((t * SP + i * 11) % 22) - 3; own.push({ p: [lx, i ? 3.6 : -3.6, 2.8], c: [1, 0.55, 0.22], k: 2.4, r: 6.5 }); pts.push([lx, i ? 4.2 : -4.2, 2.8, 1.6, 1, 0.5, 0.2, 0.7]); }
    P.pax.forEach(function (q, j) { if (q.zombi) return; var p = K.LIB.sentado(t, j), yaw = Pi; p.lean = 0.02; p.hp = 0.08; p.jaw = 0; if (q.kind === 'celular') { p.hp = 0.5; p.aR = 0.75; p.eR = 1.35; } if (q.kind === 'duerme') { p.hp = 0.55; p.hr = 0.45; p.lid = 1; } if (q.kind === 'audifonos') p.hr = 0.12 * Math.sin(t * 5); if (q.kind === 'tose') { var co = Math.max(0, Math.sin(t * 2.2)); p.lean = 0.25 * co; p.hp = 0.25 * co; p.aR = 1.3; p.eR = 1.9; } items.push(K.actor('p_' + q.kind, { x: q.z - 0.08, y: -q.x, z: 0.03, yaw: yaw, pose: p, t: t, seed: j })); });
    P.zs.forEach(function (z, j) { var dz = z.hp <= 0, dx = P.p.x - z.x, dd = P.p.z - z.z, yaw = Math.atan2(-dx, dd), o = { x: z.z, y: -z.x, yaw: yaw, t: z.t + j, seed: j + 1, pose: 'alcanza' }; if (dz) { o.yaw = Pi; o.x = z.z + 0.7; o.pose = 'tirado'; o.z = 0.02; } else { if (z.stun > 0.4) o.pose = 'acecha'; else if (Math.hypot(dx, dd) > 1.1) o.pose = 'arrastra'; if (z.hurtT > 0) { o.add = { lean: -0.5 * z.hurtT / 0.2, hr: 0.5 }; o.tint = [0.9, 0.25, 0.15, 0.45]; } } var a = K.actor('z_' + z.kind, o); if (a) items.push(a); });
    if (!P.lucho.gone) items.push(K.actor('p_lucho', { x: P.lucho.z, y: -P.lucho.x + 0.12, yaw: 1.9, pose: 'quieto', t: t, talk: who === 'lucho' ? bk : 0, seed: 3 }));
    var p = P.p, yw = { up: 0, down: Pi, left: Pi / 2, right: -Pi / 2 }[p.dir] || 0, pp, gt = 'mano'; if (P.phase === 'canta' || P.phase === 'abre' || P.singT > 0 || P.phase === 'remate') { pp = K.LIB.toca(t); pp.h = 0; pp.lR = pp.lL = 0; pp.kR = pp.kL = 0.05; pp.oR = pp.oL = 0.08; pp.lean = 0.04; pp.hp = 0.02; gt = 'toca'; } else if (p.atkT >= 0) { var q = ramp(p.atkT, 0, 0.27); pp = K.pose({ lean: 0.25, aR: lerp(2.6, 0.5, eout(q)), eR: 0.15, aL: lerp(2.3, 0.5, eout(q)), eL: 0.4, tw: lerp(-0.6, 0.7, eout(q)), lR: 0.4, kR: 0.35, lL: -0.3, kL: 0.2 }); } else pp = (p.walkT !== P._w) ? K.LIB.camina(p.walkT * (p.run ? 1.7 : 1.2), 0) : K.LIB.guardia(t, 2); P._w = p.walkT;
    if (!(p.x > 3)) items.push(K.actor('alex', { x: p.z, y: -p.x, z: p.h || 0, yaw: yw, pose: pp, t: t, gt: gt, bird: P.tit.state === 'hombro', talk: who === 'alexander' ? bk : 0, seed: 2, tint: p.hurtT > 0 ? [0.8, 0.1, 0.05, 0.4] : undefined }));
    if (P.tit.state !== 'hombro') { var zz = P.tit.target ? P.tit.target.z - 0.25 : p.z; items.push({ mesh: K.titina(), mats: K.birdM(m.ch(m.T(zz * M, -(P.tit.x - 240) * zz / 300 * M, Math.min(1.95, 1.75 - (P.tit.y - 82) * zz / 300) * M), m.RZ(P.tit.state === 'vuelve' ? Pi : 0)), 0.62, Math.sin(t * 26) * 0.9, false) }); }
    if (P.doorOpen) { items.push({ mesh: kit('hoja', function (k) { k.box(0, -1.90, 0, 0.95, -1.85, 1.95, [150, 148, 138], D.mats.PINTA); }), mats: m.one(m.T((3.65 + 0.95 * Math.min(1, P.doorT / 0.3)) * M, 0, 0)) }); } else items.push({ mesh: kit('puerta', function (k) { k.box(3.65, -1.88, 0, 4.6, -1.82, 0.98, [142, 140, 130], D.mats.PINTA); k.box(3.65, -1.88, 1.74, 4.6, -1.82, 2.05, [142, 140, 130], D.mats.PINTA); }), mats: m.one(m.I()) });
    var sh = P.shake > 0 && !U.calm() ? Math.min(1, P.shake * 2) * 0.035 : 0, tq = U.calm() ? 0 : 0.006 * Math.sin(t * 23) * (Math.sin(t * 1.3) > 0.4 ? 1 : 0.3), cr = P.phase === 'choque' ? P.crashT : 0;
    return { cam: { eye: [0.0, sh * Math.sin(t * 91), 1.72 + tq + sh * Math.cos(t * 77)], at: [6, sh, 0.70], roll: 0.012 * Math.sin(t * 0.9) + cr * 0.6, fov: 48, focus: p.z, ap: 0.9, near: 0.3 }, env: X.env, lights: luces(own, [], [4, 0, 1], t), items: X.items.concat(items), pts: pts, shAt: [4, 0, 0], fx: {} };
  }

  /* =====================================================================================================
   *  LA PLAYA SAN ISIDRO (fin de la lancha): el bote varado y, arriba, las torres que se apagan
   * ===================================================================================================== */
  D.SET.sanisidroPlaya = function () {
    var B = D.get('playaBaja'), k = new D.Kit(), T = D.mats, i; for (i = 0; i < 24; i++) k.torre(-110 + i * 11 + hs(i, 1) * 5, 48 + hs(i, 2) * 40, 13 + hs(i, 3) * 5, 13, 26 + 62 * hs(i, 4) * hs(i, 5) + (i % 5 === 2 ? 34 : 0), [70, 80, 96], { z: 15, uv: [3.4, 3.4] }); k.en(-2.4, -6.0, -0.1, 1.15, function (s) { s.srf(40, 22, function (u, v, o) { var x = lerp(-2.3, 2.6, u), w = 0.95 * Math.pow(1 - Math.pow(Math.max(0, (u - 0.45) / 0.55), 2.2), 0.6) + 0.01, a = lerp(-Pi / 2, Pi / 2, v), z = 0.10 + 0.72 * Math.pow(Math.abs(Math.sin(a)), 1.7) + 0.35 * u * u; o.p = [x, Math.sin(a) * w, z]; o.c = [x, 0, 1.0]; }, function (u, v) { return v < 0.12 || v > 0.88 ? [186, 180, 164] : [150, 40, 38]; }, T.PINTA, true); s.box(-2.3, -0.8, 0.45, 2.0, 0.8, 0.50, [110, 84, 58], T.MADERA); s.box(-0.7, -0.75, 0.75, -0.3, 0.75, 0.82, [120, 92, 62], T.MADERA); s.box(-2.65, -0.2, 0.4, -2.3, 0.2, 1.2, [36, 36, 40], T.PINTA); });
    var E = {}, q; for (q in B.env) E[q] = B.env[q]; E.fogD = 0.0055; E.nt = 0.75; E = F.env('ocaso', { az: 262, el: 3, hills: 0, fogD: 0.0060, fogH: 0.02, disc: 2.6, nt: 0.7 }); return k.fin(E, { extra: B });
  };
  function lancha(st, t) {
    var X = D.get('sanisidroPlaya'), B = X.extra, S = dlg(), tk = S && S.quien === 'alexander' && !S.done ? 1 : 0, u = ramp(t, 0, 5), a = ramp(t, 0.4, 3.4), A = { x: lerp(-1.9, -0.2, a), y: lerp(-4.4, -1.2, a), z: 0, yaw: 1.12, t: t, pose: a < 1 ? 'camina' : 'mira', gt: 'espalda', seed: 2, talk: tk }, cam, own, w = [1, 0.56, 0.28], c = [0.36, 0.5, 0.9], items, pts = [];
    if (t < 5 || !S) cam = { eye: [lerp(-4.6, -3.0, u), lerp(-9.4, -7.4, u), lerp(1.0, 2.0, u)], at: [lerp(1, 4, u), 12, lerp(3.2, 8.5, u)], fov: 50, focus: 6.5, ap: 1.2, far: 3000 }; else if (S.quien === 'alexander') cam = { eye: [0.85, 0.35, 1.48], at: [-0.16, -1.14, 1.32], fov: 36, focus: 1.8, ap: 3.6 }; else cam = { eye: [-2.2, -4.2, 1.9], at: [4.0, 12, 7.0], fov: 50, focus: 3.6, ap: 1.4, far: 3000 };
    own = cara([A.x, A.y, 1.56], A.yaw, w, c, 1); items = X.items.concat(B.items, [K.actor('alex', A)], monton([[3, 5, 9, 3.9, 0.10], [7, -7, 10, 5.4, 0.08], [1, 10, 5, 3.4, 0.14], [5, 1.6, 12, 4.5, 0.05]], t % 40)); for (var i = 0; i < 7; i++) pts.push([-55 + i * 24, 52 + i * 3, 70 + 22 * hs(i, 4), 4, 1, 0.08, 0.05, 0.7 * (Math.sin(t * 2.2 + i * 1.7) > 0 ? 1 : 0.1)]);
    return { cam: mano(cam, t, 0.8), env: X.env, lights: luces(own, B.lights, [0, -1, 1], t), items: items, pts: B.pts.concat(pts), shAt: [0, 0, 0] };
  }

  /* =====================================================================================================
   *  LA CAPA DE MIEDO (Web Audio, sin archivos): zumbido grave, viento, latidos, quejidos y un golpe en cada corte
   * ===================================================================================================== */
  var TR = null;
  function ctx() { var A = ACH.audio; return A && A.ctx && A.ctx.state === 'running' && A.ctx.createGain ? A.ctx : null; }
  function terrorOn() {
    if (TR) return; var c = ctx(); if (!c) return; try {
      var bus = ACH.audio.bus && (ACH.audio.bus.sfx || ACH.audio.bus.music) || c.destination, g = c.createGain(), n = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = n.getChannelData(0), b = 0, i; for (i = 0; i < d.length; i++) { b = b * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = b * 6; } g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.linearRampToValueAtTime(0.5, c.currentTime + 2.5); g.connect(bus); TR = { c: c, g: g, n: n, o: [], next: c.currentTime + 3, beat: c.currentTime + 1.2 };
      [[36.7, 'sawtooth', 0.10], [36.95, 'sawtooth', 0.10], [55.3, 'triangle', 0.10], [77.9, 'sine', 0.05]].forEach(function (q) { var o = c.createOscillator(), f = c.createBiquadFilter(), a = c.createGain(); o.type = q[1]; o.frequency.value = q[0]; f.type = 'lowpass'; f.frequency.value = 150; a.gain.value = q[2]; o.connect(f); f.connect(a); a.connect(g); o.start(); TR.o.push(o); });
      var s = c.createBufferSource(), wf = c.createBiquadFilter(), wg = c.createGain(), lf = c.createOscillator(), lg = c.createGain(); s.buffer = n; s.loop = true; wf.type = 'bandpass'; wf.frequency.value = 420; wf.Q.value = 1.4; wg.gain.value = 0.20; lf.frequency.value = 0.13; lg.gain.value = 190; lf.connect(lg); lg.connect(wf.frequency); s.connect(wf); wf.connect(wg); wg.connect(g); s.start(); lf.start(); TR.o.push(s, lf);
    } catch (e) { TR = null; }
  }
  function terrorOff() { if (!TR) return; var T = TR; TR = null; try { var n = T.c.currentTime; T.g.gain.cancelScheduledValues(n); T.g.gain.setValueAtTime(Math.max(0.0001, T.g.gain.value), n); T.g.gain.linearRampToValueAtTime(0.0001, n + 0.5); T.o.forEach(function (o) { o.stop(n + 0.6); }); setTimeout(function () { try { T.g.disconnect(); } catch (e) { /* nada */ } }, 900); } catch (e) { /* nada */ } }
  function sono(type, f0, f1, at, dur, pk, lp) { var c = TR.c, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + dur); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = 3; g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(pk, at + Math.min(0.12, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0003, at + dur); o.connect(f); f.connect(g); g.connect(TR.g); o.start(at); o.stop(at + dur + 0.05); }
  function terrorTick(golpe) { if (!TR) return; var n = TR.c.currentTime; if (golpe) { sono('sine', 74, 27, n, 1.5, 0.55, 300); sono('sawtooth', 232, 205, n, 1.2, 0.05, 900); sono('sawtooth', 246, 214, n, 1.2, 0.05, 900); } if (n > TR.beat) { TR.beat = n + 1.15; sono('sine', 62, 36, n + 0.02, 0.16, 0.26, 200); sono('sine', 58, 34, n + 0.26, 0.15, 0.18, 200); } if (n > TR.next) { TR.next = n + 3.5 + Math.random() * 5; var f = 74 + Math.random() * 50; sono('sawtooth', f, f * 0.66, n, 1.7, 0.13, 420); sono('sawtooth', f * 1.03, f * 0.70, n + 0.05, 1.6, 0.10, 620); } }
  F.terror = { on: terrorOn, off: terrorOff, tick: terrorTick };

  /* =====================================================================================================
   *  LA RUEDA
   * ===================================================================================================== */
  var PL = { despedida: despedida, jarana: jarana, aterrizaje: aterrizaje, cima: cima, prologo: prologo, lancha: lancha };
  var CORTES = { despedida: [2.5, 5.0, 7.3, 9.2, 13.6], jarana: [4.8, 9.6, 13.2, 16.8], aterrizaje: [4, 6.6, 8.75, 14], cima: [3, 9], lancha: [] }, lastCut = -1, lastN = '';
  function rueda(n, st, t) {
    if (!F.isOpen()) return false; var S; try { S = PL[n](st, t); } catch (e) { if (!rueda.bad) { rueda.bad = 1; console.warn('[ACHORADO] película ' + n, e); } return F.draw(null, t); } if (!S) return F.draw(null, t); S.items = S.items.filter(Boolean); var ok = F.draw(S, t);
    if (ok && n !== 'prologo' && !st.quieto) { terrorOn(); var tt = st.t === undefined ? t : st.t, k = 0; (CORTES[n] || []).forEach(function (c) { if (tt >= c) k++; }); if (st.mode === 'out') k = 90 + (st.u > 0.66 ? 1 : 0); if (st.mode === 'dialogo') k = lastCut; terrorTick(lastN === n && k !== lastCut && k > 0); lastCut = k; lastN = n; } else if (!ok) terrorOff();
    return ok;
  }
  // arma todo lo que va a salir (decorados y actores) antes de que empiece a correr el tiempo, para que no haya tirones entre planos
  function prepara(n, x) {
    var t0 = performance.now(), T = n === 'despedida' ? [1, 4, 8, 11] : n === 'jarana' ? [2, 6] : n === 'aterrizaje' ? [2, 5, 12, 16] : n === 'cima' ? [1, 10] : n === 'lancha' ? [1] : [0];
    T.forEach(function (t) { try { PL[n](n === 'despedida' ? { id: x, mode: 'montage', t: t } : n === 'prologo' ? { P: x } : { t: t, camX: 0 }, t); } catch (e) { console.warn('[ACHORADO] película ' + n, e); } });
    if (n === 'despedida') PL[n]({ id: x, mode: 'out', t: 99, u: 0.8 }, 9); if (n === 'prologo') ['celular', 'duerme', 'audifonos', 'tose', 'senora'].forEach(function (k) { K.actor('z_' + k, { x: 0, y: 0 }); }); lastN = ''; lastCut = -1; F.msPrep = Math.round(performance.now() - t0);
  }
  F.prepara = prepara; F.rueda = rueda; F.PLANOS = PL;
  F.guion = { drop: function () { terrorOff(); K.clear(); D.drop(); MESH = {}; lastN = ''; } };
})();
