/* ACHORADO — js/cine/pelicula-cuerpos.js «Los actores de las películas» — contrato juego/PELICULAS.md
 * Personas de humanos3d.js con detalle de primer plano (look.hd): cara esculpida (cuencas, nariz con fosas, labios, dientes, quijada que
 * se abre), ojos con iris, párpados que parpadean, mechones de pelo, manos con cinco dedos. Los muertos tienen la cara hundida, la
 * piel rota y la boca abierta. Además: el esqueleto (14 huesos: los 11 de humanos3d.js + 11 la quijada + 12 los párpados), una
 * biblioteca de poses y los actores (Alexander con Titina y la guitarra, los jefes, el montón de zombies, los perros).
 * API: ACH.film.cuerpos = { actor(quien, opts) → item para ACH.film.draw, pose, mixP, LOOKS } */
(function () {
  'use strict';
  var ACH = window.ACH, F = ACH && ACH.film, H = ACH && ACH.humanos3d; if (!F || !H) return;
  var lib = H.lib, U = F.util, clamp = U.clamp, ss = U.ss, lerp = U.lerp, hs = U.hs, M = F.M, TAU = Math.PI * 2;
  function G2(y, z, cy, cz, sy, sz) { var a = (y - cy) / sy, b = (z - cz) / sz; return Math.exp(-(a * a + b * b)); }

  /* =====================================================================================================
   *  LA CABEZA: se esculpe sobre el cráneo de humanos3d.js. Metros desde la barbilla; x adelante, y a la derecha
   * ===================================================================================================== */
  // los rasgos de humanos3d.js están altos para la cámara de lejos: de cerca, los ojos van a media cabeza
  var ZM = lib.profile([[0, 0], [0.026, 0.018], [0.058, 0.0400], [0.0755, 0.0535], [0.105, 0.0800], [0.1485, 0.1185], [0.1705, 0.1375], [0.200, 0.1800], [0.232, 0.232]]);
  function hdHead(G, L, d, pal, X) {
    var hk = d.hk, ch = d.chin, cx = 0.008, pr = lib.profile(X.headRows(d)), top = 0.232, zom = L.eyes === 'zombie' || L.eyes === 'blind', rot = L.rot || 0, old = L.old || 0, fat = L.fat ? 1 : 0, fem = L.fem ? 1 : 0;
    var open = L.mouth === 'wide' ? 1 : (L.mouth === 'slack' ? 0.55 : 0), sd = (L.seed || 7) * 0.37, EY = 0.0315, EZ = 0.1485, MZ = 0.0755;
    // el cráneo sin escalar
    function base(th, rz) { var r = pr(clamp(rz, 0, top)), q = X.sect(th, r[0], r[1], r[2], 2.12); if (Math.cos(th) > 0.55 && rz > 0.04 && rz < 0.2) q[0] *= 1 - 0.035 * Math.cos(th); return [cx + q[0], q[1], rz]; }
    // relieve de la cara (hacia adelante) en (y, z)
    function relief(y, z) {
      var a = Math.abs(y), k = 0, sunk = zom ? 1 : 0;
      k -= (0.0125 + 0.0085 * sunk + 0.002 * old) * G2(a, z, EY, EZ - 0.001, 0.0185, 0.0135);                       // cuencas
      k += (0.0052 + 0.002 * sunk - 0.0022 * fem) * G2(a, z, 0.026, 0.1685, 0.021, 0.0075);                            // arco de las cejas
      k += 0.0045 * G2(a, z, 0.050, 0.124, 0.017, 0.012) + 0.0035 * sunk * G2(a, z, 0.052, 0.128, 0.014, 0.009);        // pómulos
      k -= (0.0035 + 0.0105 * sunk - 0.004 * fat) * G2(a, z, 0.047, 0.088, 0.017, 0.021);                              // mejillas hundidas
      k += 0.0055 * fat * G2(a, z, 0.045, 0.075, 0.025, 0.025);
      var t = clamp((0.163 - z) / 0.055, 0, 1), under = ss(0.0985, 0.1075, z), nh = (0.003 + 0.0205 * Math.pow(t, 1.25)) * under * ss(0.172, 0.150, z), nw = 0.0082 + 0.0070 * t * t; k += nh * Math.exp(-(y / nw) * (y / nw));   // nariz
      k += 0.0085 * G2(a, z, 0.0122, 0.1095, 0.0052, 0.0062); k -= 0.0045 * G2(a, z, 0.0195, 0.112, 0.0035, 0.008);       // aletas
      k -= 0.0055 * G2(a, z, 0.0065, 0.1015, 0.0034, 0.0026);                                                            // fosas
      k -= 0.0020 * G2(y, z, 0, 0.0935, 0.0035, 0.006);                                                                   // surco del labio
      k += 0.0062 * G2(y, z, 0, 0.0825, 0.021, 0.0050) + 0.0066 * G2(y, z, 0, 0.0690, 0.018, 0.0055) - 0.0045 * G2(y, z, 0, 0.0580, 0.020, 0.0055);   // labios
      k += 0.0066 * G2(y, z, 0, 0.0260, 0.018, 0.016);                                                                    // mentón
      var fold = a - (0.0205 + (0.110 - z) * 0.42); if (z < 0.112 && z > 0.066) k -= (0.0016 + 0.0024 * old + 0.0015 * sunk) * Math.exp(-(fold / 0.0032) * (fold / 0.0032)) * ss(0.066, 0.076, z) * ss(0.114, 0.104, z);   // del ala de la nariz a la boca
      if (z > 0.178) k += (0.0005 + 0.0011 * old + 0.0006 * sunk) * Math.sin((z - 0.178) * 760 + 6 * y * y * 100) * ss(0.178, 0.184, z) * ss(0.206, 0.196, z) * ss(0.05, 0.03, a);   // arrugas de la frente
      k -= (0.0018 + 0.0016 * old) * G2(a, z, 0.030, 0.1325, 0.017, 0.0036);                                              // ojeras
      k -= 0.0022 * G2(a, z, 0.0045, 0.171, 0.0022, 0.008);                                                               // ceño
      if (rot) { var n = lib.fbm(y * 60 + sd, z * 60, 3.3); k -= 0.0055 * ss(0.56, 0.70, n) * (0.4 + 0.6 * sunk); k += 0.0022 * (lib.fbm(y * 150, z * 150 + sd, 1.7) - 0.5); }
      return k;
    }
    var NU = 84, rowsZ = [], i, j;
    // filas: más juntas en la cara; en la línea de la boca, cuatro filas (labio de abajo, adentro, adentro, labio de arriba)
    for (j = 0; j <= 30; j++) rowsZ.push([MZ * Math.pow(j / 30, 0.85), 1, 0]); rowsZ.push([MZ, 1, 1], [MZ, 0, 1]); for (j = 0; j <= 62; j++) rowsZ.push([lerp(MZ, top, Math.pow(j / 62, 1.05)), 0, 0]);
    var cheekGone = rot && L.torn ? 1 : 0, NV = rowsZ.length - 1;
    function pt(u, v) {
      var R = rowsZ[v], th = u * TAU - 0.6 * Math.sin(u * TAU), rz = R[0], p = base(th, rz), c = Math.cos(th), front = ss(0.05, 0.45, c), inM = 0;
      if (v === 0) return { p: [cx + 0.022, 0, 0.001], th: th, rz: rz, R: R, k: 0, inM: 0 };
      var k = relief(p[1], rz) * front; p[0] += k; p[1] += (c > 0 ? 0 : 0);
      if (rz < 0.05 && !fat) p[1] *= 1 - (zom ? 0.10 : 0.04) * ss(0.05, 0.015, rz);
      if (R[2]) { inM = ss(0.0285, 0.020, Math.abs(p[1])) * front; p[0] -= 0.030 * inM; }
      if (rot) { var nn = lib.fbm(c * 5 + sd, Math.sin(th) * 5, rz * 30); p[0] *= 1 - 0.03 * ss(0.55, 0.75, nn); p[1] *= 1 - 0.05 * ss(0.55, 0.75, nn); }
      return { p: p, th: th, rz: rz, R: R, k: k, inM: inM };
    }
    function HH(p) { return [p[0] * hk, p[1] * hk, ch + (p[2] <= 0 || p[2] >= 0.232 ? p[2] : ZM(p[2])[0]) * hk]; }
    var jawW = function (rz, y, x) { return ss(0.0, 0.05, x) * ss(0.062, 0.045, Math.abs(y)) * (1 - 0.9 * ss(0.010, 0.0285, Math.abs(y)) * ss(0.046, 0.070, rz)); };
    var vRow = 0; lib.surf(G, NU, NV, function (u, v, o) { vRow = Math.round(v * NV); var q = pt(u, vRow); o.p = HH(q.p); o.c = HH([cx, 0, Math.min(0.15, Math.max(0.05, q.rz))]); o.q = q; }, function (u, v, p, n, o) {
      var q = o.q, y = q.p[1], a = Math.abs(y), rz = q.rz, fr = Math.cos(q.th), c = pal.skin.slice(), m = 1, face = ss(0.35, 0.6, fr);
      // hueso: de los labios para abajo manda la quijada (11)
      var w = 0; if (q.R[1]) w = jawW(rz, y, q.p[0] - cx) * ss(0.0, 0.02, rz + 0.02);
      if (q.inM > 0.3) return [q.R[2] ? [20, 6, 7] : [60, 20, 20], 7, 2, 11, q.R[1] ? w : 0];
      var lipU = G2(y, rz, 0, 0.0818, 0.0215, 0.0048), lipD = G2(y, rz, 0, 0.0692, 0.0190, 0.0055), lip = Math.max(lipU, lipD) * face; c = lib.mixc(c, zom ? lib.shc(pal.skin, 0.42) : pal.lip, ss(0.35, 0.65, lip) * 0.85);
      c = lib.shc(c, 1 - (zom ? 0.62 : 0.26 + 0.12 * old) * face * G2(a, rz, EY, EZ - 0.004, 0.0205, 0.0145)); if (zom) c = lib.mixc(c, [70, 34, 40], 0.55 * face * G2(a, rz, EY, EZ - 0.008, 0.022, 0.016));
      c = lib.shc(c, 1 - 0.75 * face * G2(a, rz, 0.0065, 0.1010, 0.0032, 0.0024)); if (!rot) c = lib.mixc(c, [190, 92, 80], 0.13 * face * (G2(a, rz, 0.045, 0.112, 0.018, 0.016) + G2(y, rz, 0, 0.111, 0.014, 0.009)));
      if (rz < 0.03) c = lib.shc(c, 0.72 + rz * 9);
      if (L.mouth === 'beard' || L.beard) { var bd = ss(0.112, 0.082, rz + 0.012 * lib.vnoise(y * 300, rz * 90, 2)) * ss(-0.35, 0.1, fr) * (1 - ss(0.4, 0.7, lip)); if (bd > 0.35) { c = lib.shc(pal.hair, 0.6 + 0.6 * lib.vnoise(y * 500, rz * 120, 1)); m = 3; } }
      if (L.stubble) c = lib.mixc(c, [46, 38, 36], 0.34 * ss(0.105, 0.075, rz) * ss(-0.2, 0.3, fr) * (0.6 + 0.5 * lib.vnoise(y * 900, rz * 900, 1)));
      if (rot) { var n1 = lib.fbm(y * 60 + sd, rz * 60, 3.3); if (n1 > 0.56) { c = lib.mixc(c, [96, 26, 24], ss(0.56, 0.68, n1) * 0.85); } }
      var bl = lib.fbm(y * 34 + sd * 3, rz * 26 + 9, q.p[0] * 20); if (L.faceBlood && bl > 0.60) { c = lib.mixc(c, [74, 8, 10], ss(0.60, 0.68, bl)); }
      if (zom && rz < 0.075 && fr > 0.5 && a < 0.022) { var dr = lib.vnoise(y * 420 + sd, 1, rz * 40); if (dr > 0.5) { c = lib.mixc(c, [66, 7, 9], ss(0.5, 0.7, dr)); } }   // lo que chorrea de la boca
      if (L.sweat || L.cut) { var ct = Math.abs(y - 0.036 - (rz - 0.12) * 0.7); if (L.cut && rz > 0.108 && rz < 0.136 && ct < 0.0016 && fr > 0) { c = [96, 14, 14]; } }
      return [c, m, 2, 11, w];
    });
    // dientes: dos arcos; los de abajo van con la quijada
    [[0.0800, 2, 0.0052, -1], [0.0705, 11, 0.0045, 1]].forEach(function (T) {
      for (var k = -5; k <= 5; k++) {
        if (rot && hs(k + 7 + sd, T[1]) < 0.22) continue; var a = k * 0.0045, x = base(0, MZ)[0] - 0.0085 - a * a * 14, h = T[2] * (1 - Math.abs(k) * 0.05) * (rot ? 0.8 + 0.5 * hs(k, 3 + sd) : 1), tc = rot ? lib.mixc([176, 158, 104], [92, 60, 40], hs(k, 9 + sd)) : [226, 220, 204];
        lib.ellipsoid(G, 8, 6, HH([x, a, T[0] + T[3] * h * 0.4]), [0.0026 * hk, 0.0023 * hk, h * hk], function (u, v, p) { return [v < 0.3 && T[3] > 0 || v > 0.7 && T[3] < 0 ? lib.mixc(tc, [120, 40, 36], 0.5) : tc, 6, T[1], 0, 0]; });
      }
    });
    lib.ellipsoid(G, 10, 6, HH([0.058, 0, 0.066]), [0.026 * hk, 0.0135 * hk, 0.0055 * hk], function () { return [zom ? [70, 34, 40] : [150, 66, 62], 7, 11, 0, 0]; });   // lengua
    // ojos: el polo de la esfera mira adelante, así el iris sale redondo
    var eR = 0.0121, blind = L.eyes === 'blind', shades = L.eyes === 'shades';
    [1, -1].forEach(function (s) {
      var bx = base(0.34 * s, EZ), ex = bx[0] + relief(EY, EZ) - eR * (zom ? 0.80 : 0.66), ec = [ex, s * EY, EZ], rnd = hs(s + 3, sd), dead = zom && (blind || rnd < 0.25), gx = 0.10 * s * (zom ? 1.4 : 0) , gz = zom ? 0.10 * (rnd - 0.3) : 0;
      lib.surf(G, 22, 20, function (u, v, o) { var a = u * TAU, f = v * Math.PI, sf = Math.sin(f), x = Math.cos(f), y = Math.cos(a) * sf, z = Math.sin(a) * sf, bu = f < 0.55 ? 0.05 * (1 - f / 0.55) : 0; var y2 = y + gx * x, z2 = z + gz * x; o.p = HH([ec[0] + eR * x * (1 + bu), ec[1] + eR * y2, ec[2] + eR * z2]); o.c = HH(ec); o.f = f; o.a = a; }, function (u, v, p, n, o) {
        var f = o.f, c, ir = zom ? 0.40 : 0.47, pu = zom ? 0.10 : 0.20, sc = zom ? [186, 172, 132] : [214, 206, 196]; if (shades) return [[10, 10, 12], 6, 2, 0, 0];
        if (f < pu && !dead) c = [6, 5, 5]; else if (f < ir) { var st = 0.72 + 0.5 * lib.vnoise(Math.cos(o.a) * 7, Math.sin(o.a) * 7, f * 4), ic = zom ? (dead ? [170, 176, 166] : [176, 186, 150]) : (L.eyeC || [82, 50, 26]); c = lib.shc(ic, st * (f > ir - 0.09 ? 0.45 : 1)); }
        else { c = sc; var vv = Math.abs(lib.vnoise(Math.cos(o.a) * 5 + 3, Math.sin(o.a) * 5, f * 3 + s) - 0.5); if (vv < (zom ? 0.10 : 0.028)) c = lib.mixc(c, [150, 24, 20], zom ? 0.75 : 0.40); c = lib.shc(c, 1 - 0.5 * ss(0.7, 1.3, f)); if (zom) c = lib.mixc(c, [120, 30, 20], 0.35 * ss(0.5, 1.1, f)); }
        return [c, 6, 2, 0, 0]; });
      // párpados (el de arriba, hueso 12: parpadea)
      [[1, zom ? 0.50 : 0.36 - (L.sleepy ? 0.2 : 0), 12], [-1, zom ? 0.56 : 0.46, 2]].forEach(function (Lq) { lib.surf(G, 14, 7, function (u, v, o) { var a = lerp(-1.45, 1.45, u), e0 = Math.PI / 2, el = lerp(e0, Lq[1] * (1 - 0.42 * a * a), v), r = eR * (1.10 + (v > 0.9 ? 0.02 : 0)); o.p = HH([ec[0] + r * Math.cos(el) * Math.cos(a), ec[1] + r * Math.sin(a) * Math.cos(el) * 1.10, ec[2] + Lq[0] * r * Math.sin(el)]); o.c = HH(ec); }, function (u, v) { var c = lib.shc(pal.skin, (zom ? 0.52 : 0.80) - 0.15 * v); if (v > 0.8) c = zom ? [92, 30, 28] : lib.shc(c, fem ? 0.25 : 0.45); return [c, 1, Lq[2], 0, 0]; }, true); });
      // ceja: pelitos
      if (!L.noBrow && !shades) for (var k = 0; k < 26; k++) { var kk = k / 25, yb = lerp(0.012, 0.050, kk), zb = 0.1705 + 0.0055 * Math.sin(kk * 2.6) - (zom ? 0.004 * (1 - kk) : 0), xb = base(Math.atan2(yb, 0.09), zb)[0] + relief(yb, zb); strand(G, HH([xb - 0.0005, s * (yb + (hs(k, 4) - 0.5) * 0.002), zb + (hs(k, 5) - 0.5) * 0.005]), [0.0035 * hk, s * 0.0052 * hk, 0.0030 * hk * (1 - kk * 1.4)], 0.0009 * hk, pal.hair, [1, 0, 0.2]); }
      // oreja: el pabellón con su canal
      var er = base(Math.PI / 2 * s, 0.138); lib.surf(G, 18, 9, function (u, v, o) { var a = u * TAU, r = Math.sin(v * Math.PI * 0.5), rim = 0.0035 * Math.sin(v * Math.PI) * (v > 0.5 ? 1.6 : 0.3) - 0.004 * (1 - r); o.p = HH([er[0] - 0.014 + Math.cos(a) * r * 0.0155 * (1 + 0.25 * Math.sin(a)) - 0.004 * Math.sin(a) * r, er[1] + s * (0.0035 + rim + 0.010 * r * (0.5 - 0.5 * Math.cos(a))), 0.139 + Math.sin(a) * r * 0.029]); o.c = HH([er[0] - 0.014, er[1] - s * 0.03, 0.139]); }, function (u, v) { return [lib.shc(lib.mixc(pal.skin, [170, 80, 70], rot ? 0.05 : 0.16), v < 0.35 ? 0.42 : 1), 1, 2, 0, 0]; });
    });
    if (L.mustache || L.mostacho) for (i = 0; i < 90; i++) { var my = lerp(-0.027, 0.027, hs(i, 21)), mz = 0.0915 - 0.004 * hs(i, 22) - Math.abs(my) * 0.12, mx = base(0, mz)[0] + relief(my, mz) + 0.0005; strand(G, HH([mx - Math.abs(my) * 0.25, my, mz]), [0.003 * hk, my * 0.35 * hk, -0.0095 * hk], 0.0012 * hk, pal.hair, [1, 0, 0]); }
    // anteojos
    if (L.glasses) [1, -1].forEach(function (s) { lib.surf(G, 20, 6, function (u, v, o) { var a = u * TAU, b = v * TAU, R = 0.0185, r = 0.0013; o.p = HH([0.112 + Math.cos(b) * r, s * EY + Math.cos(a) * (R + Math.sin(b) * r), EZ + Math.sin(a) * (R * 0.82 + Math.sin(b) * r)]); o.c = HH([0.112, s * EY + Math.cos(a) * R, EZ + Math.sin(a) * R * 0.82]); }, function () { return [[22, 20, 22], 6, 2, 0, 0]; }); });
    var R = { hp: function (th, rz) { return base(th, rz); }, H: HH, top: top }; L.P0 = null;
    if (!(L.hair && L.hair.s === 'calvo')) { X.hair(G, L, d, pal, R); if (!L.hat || /vincha|corona|tiara/.test(L.hat.k || '')) locks(G, L, d, pal, R); else locks(G, L, d, pal, R, true); }
    X.hat(G, L, d, pal, R);
  }
  // un pelo o mechón: cinta de 3 tramos que se afina
  function strand(G, p, dv, w, c, n) {
    var sd = U.nrm(U.cross(dv, n || [0, 0, 1])), b = -1, k; for (k = 0; k <= 3; k++) { var t = k / 3, ww = w * (1 - t * 0.85), q = [p[0] + dv[0] * t, p[1] + dv[1] * t, p[2] + dv[2] * t - (strand.sag || 0) * t * t], cc = lib.shc(c, 0.7 + 0.5 * t); var a = G.vert([q[0] - sd[0] * ww, q[1] - sd[1] * ww, q[2] - sd[2] * ww], n || [0, 0, 1], cc, 3, 2, 0, 0), a2 = G.vert([q[0] + sd[0] * ww, q[1] + sd[1] * ww, q[2] + sd[2] * ww], n || [0, 0, 1], cc, 3, 2, 0, 0); if (b >= 0) { G.tri(b, b + 1, a2); G.tri(b, a2, a); } b = a; }
  }
  function locks(G, L, d, pal, R, hatOn) {   // mechones sueltos sobre la capa de pelo
    var h = (L.hair && L.hair.s) || 'corto', c = h === 'cana' ? [176, 172, 166] : pal.hair, hk = d.hk, n = { corto: 420, cana: 420, alex: 620, grena: 620, largo: 620, moño: 420, rulos: 520, afro: 700, trenzas: 380 }[h] || 420, len = { corto: 0.022, cana: 0.020, alex: 0.050, grena: 0.055, largo: 0.085, moño: 0.030, rulos: 0.035, afro: 0.050, trenzas: 0.02 }[h] || 0.025;
    for (var i = 0; i < n; i++) {
      var th = hs(i, 1) * TAU, f = Math.cos(th), lo = 0.128 + 0.060 * f - (f < -0.1 ? 0.02 : 0), rz = lerp(lo, 0.228, Math.pow(hs(i, 2), 0.8)); if (hatOn && rz > 0.155) continue; var b = R.hp(th, rz), nx = b[0] - 0.008, ny = b[1], nz = (rz - 0.12) * 0.9, l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      var t0 = h === 'afro' ? 0.045 : (h === 'alex' || h === 'grena' ? 0.016 : 0.010), ln = len * (0.5 + 0.9 * hs(i, 3)), dn = h === 'afro' ? 0 : 1, sw = (hs(i, 4) - 0.5) * 1.2, up = ss(0.17, 0.225, rz);
      var dv = [nx * (0.35 + (dn ? 0 : 0.7)) + (dn ? f * 0.5 * up - ny * sw : 0), ny * (0.35 + (dn ? 0 : 0.7)) + (dn ? Math.sin(th) * 0.6 * up + nx * sw : 0), dn ? -0.75 * (1 - up * 0.7) + 0.25 * up : nz * 0.9]; var q = R.H([b[0] + nx * t0, b[1] + ny * t0, rz + nz * t0]);
      strand.sag = dn ? ln * 0.35 : 0; strand(G, q, [dv[0] * ln * hk, dv[1] * ln * hk, dv[2] * ln * hk], (0.0016 + 0.0022 * hs(i, 6)) * hk, lib.shc(c, 0.55 + 0.9 * hs(i, 5)), [nx, ny, nz]);
    } strand.sag = 0;
  }
  // la mano: palma y cinco dedos de tres falanges, un poco doblados (los muertos, como garras)
  function hdHand(G, L, d, pal, side, bone, wz) {
    var y0 = side * d.shY, hl = d.hand, sk = L.gloves ? [44, 42, 44] : pal.skin, m = L.gloves ? 4 : 1, zom = L.eyes === 'zombie' || L.eyes === 'blind', cu = (L.curl === undefined ? (zom ? 0.42 : 0.34) : L.curl), dark = lib.shc(sk, zom ? 0.45 : 0.9);
    lib.surf(G, 16, 9, function (u, v, o) { var th = u * TAU, z = wz + 0.008 - v * hl * 0.54, w = lerp(0.027, 0.043, ss(0, 0.6, v)) * (v > 0.94 ? 0.9 : 1), t = lerp(0.019, 0.0125, v) * (v > 0.94 ? 0.75 : 1); o.p = [Math.cos(th) * w, y0 + Math.sin(th) * t, z]; o.c = [0, y0, z]; }, function () { return [sk, m, bone, 0, 0]; });
    function finger(p, l, r, a0, sp, c0) {
      var q = p.slice(), a = a0; for (var k = 0; k < 3; k++) { var ln = l * [0.44, 0.31, 0.25][k], dv = [sp * ln, -side * Math.sin(a) * ln, -Math.cos(a) * ln], e = [q[0] + dv[0], q[1] + dv[1], q[2] + dv[2]], r0 = r * (1 - k * 0.12), r1 = r * (1 - (k + 1) * 0.12), tip = k === 2;
        (function (q, e, r0, r1, tip) { var ax = U.nrm([e[0] - q[0], e[1] - q[1], e[2] - q[2]]), s1 = U.nrm(U.cross(ax, [1, 0, 0.01])), s2 = U.cross(ax, s1); lib.surf(G, 8, 5, function (u, v, o) { var th = u * TAU, kk = v < 0.12 ? 0.75 : (tip && v > 0.8 ? Math.sqrt(Math.max(0, 1 - Math.pow((v - 0.8) / 0.2, 2))) * 0.95 + 0.02 : 1), r = lerp(r0, r1, v) * kk * (1 + (v < 0.2 ? 0.08 : 0)), c = [lerp(q[0], e[0], v), lerp(q[1], e[1], v), lerp(q[2], e[2], v)]; o.p = [c[0] + (s1[0] * Math.cos(th) + s2[0] * Math.sin(th)) * r, c[1] + (s1[1] * Math.cos(th) + s2[1] * Math.sin(th)) * r, c[2] + (s1[2] * Math.cos(th) + s2[2] * Math.sin(th)) * r]; o.c = c; }, function (u, v) { return [tip && v > 0.55 && zom ? [58, 14, 14] : (tip ? lib.mixc(sk, dark, 0.7) : (v < 0.25 ? lib.shc(sk, 0.85) : sk)), m, bone, 0, 0]; }); })(q, e, r0, r1, tip); q = e; a += c0; }
    }
    var zk = wz + 0.008 - hl * 0.52; [[-0.032, 0.80, 0.0070], [-0.0115, 0.95, 0.0077], [0.0105, 1.0, 0.0079], [0.0315, 0.92, 0.0076]].forEach(function (f, i) { var j = zom ? (hs(i, side + 5) - 0.5) * 0.5 : 0; finger([f[0], y0, zk], hl * 0.50 * f[1], f[2], cu * 0.5 + j * 0.4, f[0] * (zom ? 6 : 2), cu + j); });
    finger([0.030, y0 - side * 0.006, wz - hl * 0.14], hl * 0.40, 0.0088, 0.35, 0.75, 0.25);
  }
  H.hd = { head: hdHead, hand: hdHand };

  /* =====================================================================================================
   *  ESQUELETO Y POSES (radianes). a = brazo adelante, s = abierto, e = codo; l = muslo adelante, o = abierto, k = rodilla; g = girado
   * ===================================================================================================== */
  function I() { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  function mul(a, b) { var o = new Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
  function T(x, y, z) { var m = I(); m[12] = x; m[13] = y; m[14] = z; return m; }
  function S(k, y, z) { var m = I(); m[0] = k; m[5] = y === undefined ? k : y; m[10] = z === undefined ? k : z; return m; }
  function RX(a) { var c = Math.cos(a), s = Math.sin(a), m = I(); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; }
  function RY(a) { var c = Math.cos(a), s = Math.sin(a), m = I(); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; }
  function RZ(a) { var c = Math.cos(a), s = Math.sin(a), m = I(); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; }
  function ch() { var m = arguments[0]; for (var i = 1; i < arguments.length; i++) m = mul(m, arguments[i]); return m; }
  var P0 = { h: 0, x: 0, rp: 0, rr: 0, lean: 0, tw: 0, roll: 0, hp: 0, hy: 0, hr: 0, aR: 0.05, sR: 0.10, gR: 0, eR: 0.22, aL: 0.05, sL: 0.10, gL: 0, eL: 0.22, lR: 0, oR: 0.05, kR: 0.04, lL: 0, oL: 0.05, kL: 0.04, jaw: 0, lid: 0 };
  function pose(o) { var p = {}, k; for (k in P0) p[k] = P0[k]; for (k in o) p[k] = o[k]; return p; }
  function mixP(a, b, t) { var p = {}; for (var k in P0) p[k] = lerp(a[k], b[k], t); return p; }
  // h = cuánto baja la cadera (m)
  function FK(rig, E, p, out) {
    var H0 = rig.hipZ, M0 = ch(E, T(p.x * M, 0, 0), RY(p.rp), RX(p.rr)), Mp = mul(M0, T(0, 0, H0 - p.h * M)), Mt = ch(Mp, RZ(p.tw), RY(p.lean), RX(p.roll)), Mh = ch(Mt, T(0, 0, rig.torsoH), RZ(p.hy), RY(p.hp), RX(p.hr));
    var Ma = ch(Mt, T(0, rig.shY, rig.shZ), RZ(p.gR), RY(-p.aR), RX(p.sR)), Mb = ch(Mt, T(0, -rig.shY, rig.shZ), RZ(-p.gL), RY(-p.aL), RX(-p.sL)), Fa = ch(Ma, T(0, 0, -rig.ua), RY(-p.eR)), Fb = ch(Mb, T(0, 0, -rig.ua), RY(-p.eL));
    var La = ch(Mp, T(0, rig.legY, 0), RX(p.oR), RY(-p.lR)), Lb = ch(Mp, T(0, -rig.legY, 0), RX(-p.oL), RY(-p.lL)), Sa = ch(La, T(0, 0, -rig.thigh), RY(p.kR)), Sb = ch(Lb, T(0, 0, -rig.thigh), RY(p.kL));
    var hd = rig.d, hk = hd.hk * rig.s, cz = hd.chin * rig.s, Jw = ch(Mh, T(0, 0, -(H0 + rig.torsoH)), T(-0.005 * hk, 0, cz + 0.085 * hk), RY(p.jaw * 0.42), T(0.005 * hk, 0, -(cz + 0.085 * hk))), ex = 0.077 * hk, ez = cz + 0.1185 * hk, Ld = ch(Mh, T(0, 0, -(H0 + rig.torsoH)), T(ex, 0, ez), RY(p.lid * 0.75), T(-ex, 0, -ez));
    var pv = [[0, 0, H0], [0, 0, H0], [0, 0, H0 + rig.torsoH], [0, rig.shY, H0 + rig.shZ], [0, -rig.shY, H0 + rig.shZ], [0, rig.legY, H0], [0, -rig.legY, H0], [0, rig.shY, H0 + rig.shZ - rig.ua], [0, -rig.shY, H0 + rig.shZ - rig.ua], [0, rig.legY, H0 - rig.thigh], [0, -rig.legY, H0 - rig.thigh]];
    [Mp, Mt, Mh, Ma, Mb, La, Lb, Fa, Fb, Sa, Sb].forEach(function (m, i) { out.set(mul(m, T(-pv[i][0], -pv[i][1], -pv[i][2])), i * 16); }); out.set(Jw, 176); out.set(Ld, 192); out.set(I(), 208);
    return { p: Mp, t: Mt, h: Mh, hR: ch(Fa, T(0, 0, -rig.fa - rig.hand * 0.42)), hL: ch(Fb, T(0, 0, -rig.fa - rig.hand * 0.42)) };
  }
  // biblioteca. t = segundos; s = semilla del actor
  var LIB = {
    quieto: function (t, s) { var b = Math.sin(t * 1.5 + s); return pose({ lean: 0.04 + 0.012 * b, aR: 0.08 + 0.02 * b, aL: 0.02 - 0.02 * b, eR: 0.30, eL: 0.26, lR: 0.05, lL: -0.04, kR: 0.06, hy: 0.10 * Math.sin(t * 0.43 + s), hp: 0.03 }); },
    camina: function (t, s) { var a = t * 5.2 + s, q = Math.sin(a), c = Math.cos(a); return pose({ h: 0.012 - 0.018 * Math.cos(a * 2), lR: 0.46 * q, lL: -0.46 * q, kR: 0.12 + 0.75 * Math.max(0, c), kL: 0.12 + 0.75 * Math.max(0, -c), aR: -0.34 * q, aL: 0.34 * q, eR: 0.35, eL: 0.35, tw: 0.07 * q, hy: -0.05 * q, lean: 0.07, sR: 0.10, sL: 0.10 }); },
    sigilo: function (t, s) { var a = t * 3.6 + s, q = Math.sin(a), c = Math.cos(a); return pose({ h: 0.10, lR: 0.42 + 0.36 * q, lL: 0.42 - 0.36 * q, kR: 0.55 + 0.55 * Math.max(0, c), kL: 0.55 + 0.55 * Math.max(0, -c), aR: 0.75, eR: 1.05, sR: 0.05, aL: 0.35 + 0.2 * q, eL: 0.7, lean: 0.24, hp: -0.16, hy: 0.30 * Math.sin(t * 0.9) }); },
    arrastra: function (t, s) {   // el paso del muerto: un pie que se arrastra, el cuerpo torcido, los brazos a medio levantar
      var a = t * 2.5 + s * 3, q = Math.sin(a), c = Math.cos(a), z = Math.sin(t * 0.8 + s); return pose({ h: 0.05 - 0.02 * Math.cos(a * 2), lR: 0.30 * q, kR: 0.18 + 0.45 * Math.max(0, c), lL: -0.18 * q - 0.08, kL: 0.20, oL: 0.12, lean: 0.26 + 0.05 * q, roll: 0.12 * Math.sin(s * 5) + 0.09 * q, tw: 0.12 * q, hp: -0.12 + 0.05 * z, hr: 0.34 * Math.sin(s * 7), hy: 0.2 * Math.sin(s * 3) + 0.08 * z,
        aR: 0.75 + 0.55 * Math.sin(s * 11) + 0.08 * z, eR: 0.55 + 0.4 * Math.sin(s * 2), sR: 0.10, aL: 0.45 + 0.55 * Math.sin(s * 13) - 0.08 * z, eL: 0.7 + 0.4 * Math.sin(s * 5), sL: 0.12, jaw: 0.55 + 0.25 * Math.sin(t * 1.7 + s) }); },
    acecha: function (t, s) { var z = Math.sin(t * 0.7 + s), k = Math.sin(t * 13 + s) * (Math.sin(t * 0.9 + s * 2) > 0.86 ? 0.10 : 0); return pose({ h: 0.03, lean: 0.20 + 0.03 * z, roll: 0.10 * Math.sin(s * 5), hr: 0.45 * Math.sin(s * 7) + k, hy: 0.10 * z + k, hp: 0.02, aR: 0.12, aL: 0.04, eR: 0.45, eL: 0.35, sR: 0.12, sL: 0.14, tw: 0.08 * Math.sin(s * 3), lR: 0.08, kR: 0.16, lL: -0.05, jaw: 0.35 + 0.15 * z }); },
    alcanza: function (t, s) { var z = Math.sin(t * 2.3 + s); return pose({ h: 0.06, lean: 0.38 + 0.04 * z, hp: -0.30, hr: 0.25 * Math.sin(s * 7) + 0.05 * z, aR: 1.65 + 0.12 * z, eR: 0.22 + 0.12 * z, sR: 0.02, aL: 1.50 - 0.12 * z, eL: 0.30, sL: 0.02, lR: 0.35, kR: 0.35, lL: -0.30, kL: 0.15, jaw: 0.85 + 0.15 * z }); },
    sentado: function (t, s) { var b = Math.sin(t * 1.3 + s); return pose({ h: 0.42, lR: 1.45, kR: 1.42, oR: 0.12, lL: 1.40, kL: 1.36, oL: 0.14, lean: 0.34 + 0.02 * b, hp: 0.22 + 0.03 * b, hy: 0.06 * Math.sin(t * 0.37), aR: 0.75, eR: 0.75, sR: 0.06, aL: 0.72, eL: 0.78, sL: 0.06, jaw: 0.12 + 0.05 * b }); },   // h: asiento de 0,45 m
    piso: function (t, s) { var b = Math.sin(t * 1.2 + s); return pose({ h: 0.76, lR: 1.32, kR: 0.40, oR: 0.24, lL: 1.10, kL: 0.95, oL: 0.10, lean: -0.05 + 0.02 * b, hp: 0.34 + 0.04 * b, hr: 0.12, aR: -0.25, eR: 0.12, sR: 0.32, aL: 0.55, eL: 0.60, sL: 0.08, jaw: 0.25 + 0.06 * b }); },
    tirado: function (t, s) { return pose({ rp: -1.50, x: 0, h: 0.80, lR: 0.10, oR: 0.22, kR: 0.25, lL: -0.05, oL: 0.10, kL: 0.05, aR: 0.35, sR: 1.05, eR: 0.35, aL: 0.15, sL: 0.55, eL: 0.7, hy: 0.7, hp: -0.1, jaw: 0.7 }); },
    guardia: function (t, s) { var b = Math.sin(t * 1.6 + s); return pose({ h: 0.03, lean: 0.10, lR: 0.22, kR: 0.22, lL: -0.18, kL: 0.12, aR: 0.55 + 0.02 * b, eR: 1.15, sR: 0.12, aL: 0.75, eL: 1.05, sL: 0.05, hp: 0.0, hy: 0.05 * Math.sin(t * 0.6), tw: -0.15 }); },
    señala: function (t, s) { var b = Math.sin(t * 1.4 + s); return pose({ lean: 0.03, aR: 1.42 + 0.02 * b, eR: 0.06, sR: 0.10, gR: 0.15, aL: 0.05, hy: 0.12, tw: -0.12, lR: 0.06, jaw: 0.10 }); },
    saluda: function () { return pose({ aR: 1.10, sR: 0.55, gR: 0.35, eR: 2.25, lean: -0.04, hp: -0.06, sL: 0.05, aL: 0, eL: 0.05 }); },
    toca: function (t) { var r = Math.sin(t * 9); return pose({ h: 0.42, lR: 1.45, kR: 1.45, oR: 0.10, lL: 1.45, kL: 1.30, oL: 0.16, lean: 0.20, hp: 0.22 + 0.04 * Math.sin(t * 2.2), hy: 0.25, aR: 0.35, sR: 0.20, gR: 0.25, eR: 1.25 + 0.10 * r, aL: 0.75, sL: 0.42, gL: -0.1, eL: 1.35 }); },
    maneja: function (t) { return pose({ h: 0.42, lR: 1.35, kR: 1.10, lL: 1.35, kL: 1.10, lean: -0.05, aR: 1.05 + 0.05 * Math.sin(t * 2), eR: 0.55, aL: 1.05 - 0.05 * Math.sin(t * 2), eL: 0.55, hp: 0.04 }); },
    cuelga: function (t) { var b = Math.sin(t * 1.1); return pose({ h: 0, lR: 1.15 + 0.08 * b, kR: 0.75, lL: 0.95 - 0.08 * b, kL: 0.95, lean: -0.08 + 0.03 * b, aR: 2.55, sR: 0.28, eR: 0.45, aL: 2.50, sL: 0.28, eL: 0.50, hp: 0.12 }); },
    mira: function (t, s) { var b = Math.sin(t * 1.3 + s); return pose({ lean: 0.02 + 0.01 * b, hp: -0.06, aR: 0.02, aL: 0.04, eR: 0.18, eL: 0.22, lR: 0.10, kR: 0.14, lL: -0.03, hy: 0.10 * Math.sin(t * 0.5) }); }
  };

  /* =====================================================================================================
   *  LOS LOOKS
   * ===================================================================================================== */
  var Z1 = [128, 134, 104], Z2 = [112, 124, 106], Z3 = [142, 136, 112];
  function E3(G, c, r, col, m, bone, xf) { lib.ellipsoid(G, 14, 10, c, r, function () { return [col, m, bone, 0, 0]; }, xf); }
  function band(G, d, th0, th1, z0, z1, r, col, bone) { lib.surf(G, 14, 14, function (u, v, o) { var a = lerp(th0, th1, v), z = lerp(z0, z1, v), w = (u - 0.5) * 0.085; o.p = [Math.cos(a) * r[0], Math.sin(a) * r[1], z + w]; o.n = [Math.cos(a), Math.sin(a), 0]; }, function (u, v) { var c = typeof col === 'function' ? col(u, v) : col; return [c, 2, bone || 1, 0, 0]; }, true); }
  var LOOKS = {
    chofer: { H: 28.5, skin: Z2, fat: 1, belly: 1, eyes: 'zombie', mouth: 'slack', mustache: true, hair: { s: 'corto', c: [34, 32, 30] }, hat: { k: 'gorra', c: [44, 44, 50] }, top: [96, 116, 136], slv: 'short', bot: [52, 52, 62], shoe: [26, 24, 26], rot: 1, blood: 1, old: 0.6,
      extra: function (G, L, d) { var z = d.hip + 0.46 * d.tK; [0.05, -0.05].forEach(function (y) { E3(G, [0.125, y, z], [0.012, 0.028, 0.034], [70, 88, 106], 2, 1); }); } },
    presidenta: { H: 30.5, skin: Z1, fem: true, fat: 1, belly: 1, eyes: 'zombie', mouth: 'wide', hair: { s: 'afro', c: [34, 28, 34] }, top: [66, 104, 36], slv: 'short', bot: [28, 28, 34], skirt: { c: [30, 30, 38], len: 1.3 }, shoe: [40, 70, 120], sandal: true, rot: 1, blood: 1, old: 1,
      extra: function (G, L, d) { var zs = d.hip + (1.44 - 0.92) * d.tK, zw = d.hip + 0.06; band(G, d, -0.95, 1.35, zs, zw + 0.06, [0.150 * d.wK + 0.012, 0.185 * d.wK], function (u) { return u < 0.33 || u > 0.67 ? [176, 24, 30] : [226, 220, 206]; }); E3(G, [0.15, -0.085, zs - 0.13], [0.012, 0.022, 0.022], [214, 176, 70], 5, 1); } },
    chancaca: { H: 28, skin: Z1, fem: true, fat: 1, belly: 1, eyes: 'zombie', mouth: 'wide', hair: { s: 'moño', c: [150, 148, 138] }, hat: { k: 'cofia', c: [150, 34, 32] }, top: [150, 104, 34], slv: 'short', apron: [206, 194, 166], bot: [28, 42, 76], skirt: { c: [30, 44, 80], apron: [200, 190, 160], len: 1.35 }, shoe: [46, 30, 22], rot: 1, blood: 1, old: 1 },
    wantan: { H: 31, skin: [150, 140, 104], fat: 1, belly: 1, eyes: 'zombie', mouth: 'slack', mustache: true, hair: { s: 'corto', c: [40, 34, 34] }, hat: { k: 'toque', c: [216, 210, 196] }, top: [206, 200, 186], slv: 'mid', deco: 'cocinero', apron: [196, 188, 170], bot: [40, 40, 46], shoe: [24, 22, 22], rot: 0.5, blood: 1, old: 0.8,
      extra: function (G, L, d) { var z = d.hip + 0.52 * d.tK; lib.surf(G, 24, 6, function (u, v, o) { var a = u * TAU, r = 0.072 + 0.016 * Math.sin(v * Math.PI); o.p = [Math.cos(a) * r + 0.012, Math.sin(a) * r * 1.05, z + v * 0.045]; o.c = [0.012, 0, z + 0.02]; }, function () { return [[150, 26, 26], 2, 1, 0, 0]; }); } },
    caserita: { H: 30, skin: Z1, fem: true, fat: 1, eyes: 'zombie', mouth: 'wide', hair: { s: 'trenzas', c: [30, 26, 28] }, hat: { k: 'paja', c: [186, 158, 92], band: [170, 40, 36] }, top: [150, 30, 34], slv: 'short', apron: [70, 128, 168], bot: [36, 30, 40], skirt: { c: [46, 32, 48], apron: [74, 130, 170], gingham: true, len: 1.4 }, shoe: [50, 34, 26], rot: 1, blood: 1, old: 1 },
    guardia: { H: 31, thin: 1, skin: [150, 158, 140], eyes: 'blind', glasses: true, mouth: 'slack', hair: { s: 'cana', c: [170, 168, 164] }, top: [206, 212, 208], slv: 'long', deco: 'jacket', shirt: [44, 120, 128], bot: [40, 108, 116], shoe: [206, 206, 200], rot: 1, blood: 1.4, old: 1, faceBlood: false,
      extra: function (G, L, d) { var zn = d.hip + 0.54 * d.tK; lib.surf(G, 10, 30, function (u, v, o) { var a = u * TAU, q = v * Math.PI, r = 0.006, y = Math.cos(q) * 0.075, z = zn - Math.sin(q) * 0.19, x = 0.085 + 0.045 * Math.sin(q); o.p = [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; o.c = [x, y, z]; }, function () { return [[26, 26, 30], 6, 1, 0, 0]; }); E3(G, [0.135, 0, zn - 0.2], [0.010, 0.020, 0.020], [170, 172, 176], 5, 1);
        lib.surf(G, 14, 18, function (u, v, o) { var a = (u - 0.5) * 2.0, z = d.hip - 0.36 + v * 0.42, r = 0.150 + (1 - v) * 0.055; o.p = [Math.cos(a + Math.PI) * r * 0.86, Math.sin(a + Math.PI) * (r + 0.05), z]; o.n = [Math.cos(a + Math.PI), Math.sin(a + Math.PI), 0]; }, function (u, v) { return [lib.vnoise(u * 9, v * 9, 2) > 0.72 ? [84, 16, 18] : [196, 202, 198], 2, 0, 0, 0]; }, true); } },
    tinajon: { H: 31.5, skin: Z3, fat: 1, belly: 1, eyes: 'zombie', mouth: 'slack', mustache: true, hair: { s: 'corto', c: [60, 54, 50] }, hat: { k: 'paja', c: [196, 172, 112], band: [40, 34, 30] }, top: [214, 208, 192], slv: 'long', bot: [34, 34, 42], shoe: [36, 26, 22], rot: 0.6, blood: 0.6, old: 1,
      extra: function (G, L, d) { var z = d.hip + 0.45 * d.tK; lib.surf(G, 34, 12, function (u, v, o) { var a = u * TAU, r = lerp(0.085, 0.262, Math.pow(v, 0.8)); o.p = [0.012 + Math.cos(a) * r * 0.86, Math.sin(a) * r * 1.16, z + 0.125 - v * v * 0.27 - 0.015 * Math.sin(a * 6) * v]; o.c = [0, 0, z - 0.1]; }, function (u, v) { var k = Math.floor((u * 40) % 4); return [v > 0.92 ? [190, 176, 140] : [[150, 34, 30], [176, 92, 30], [150, 34, 30], [120, 24, 26]][k], 2, 1, 0, 0]; }); } },
    general: { H: 31.5, skin: Z2, eyes: 'zombie', mouth: 'slack', mustache: true, hair: { s: 'cana', c: [150, 146, 140] }, hat: { k: 'gorra', c: [58, 68, 40], band: [150, 26, 28] }, top: [62, 74, 42], slv: 'long', bot: [48, 56, 34], shoe: [20, 18, 18], gloves: true, rot: 1, blood: 1, old: 1,
      extra: function (G, L, d) { var zs = d.shZ; [1, -1].forEach(function (s) { E3(G, [0, s * (d.shY + 0.018), zs + 0.045], [0.062, 0.066, 0.018], [190, 150, 52], 5, 1); for (var k = 0; k < 9; k++) E3(G, [-0.05 + k * 0.0125, s * (d.shY + 0.066), zs + 0.018], [0.005, 0.005, 0.026], [180, 142, 50], 5, 1); }); var z = d.hip + 0.40 * d.tK; for (var i = 0; i < 9; i++) E3(G, [0.128, -0.045 - (i % 3) * 0.036, z - Math.floor(i / 3) * 0.03], [0.006, 0.014, 0.009], [[170, 34, 34], [196, 160, 60], [50, 84, 150]][i % 3], 5, 1); for (i = 0; i < 5; i++) E3(G, [0.132, 0, d.hip + 0.12 + i * 0.075], [0.006, 0.009, 0.009], [196, 160, 60], 5, 1); band(G, d, -0.95, 1.2, zs + 0.01, d.hip + 0.12, [0.142, 0.178], [140, 22, 26]);
        lib.surf(G, 4, 14, function (u, v, o) { o.p = [0.112 * d.hk, (-0.0315 - 0.0165 * Math.cos(u * 0 + (v - 0.5) * 3.1) + (u) * 0.033) * d.hk, d.chin + (0.1485 + (v - 0.5) * 0.030) * d.hk]; o.n = [1, 0, 0]; }, function () { return [[14, 12, 12], 4, 2, 0, 0]; }, true); } },
    caseritamayor: { H: 29, skin: Z1, fem: true, fat: 1, belly: 1, eyes: 'zombie', mouth: 'wide', hair: { s: 'moño', c: [36, 30, 36] }, top: [170, 48, 116], slv: 'short', apron: [86, 138, 176], bot: [40, 34, 44], skirt: { c: [52, 40, 58], apron: [90, 140, 178], gingham: true, len: 1.35 }, shoe: [44, 30, 26], rot: 1, blood: 1, old: 1 },
    invicto: { H: 28, thin: 1, skin: Z2, eyes: 'zombie', mouth: 'slack', hair: { s: 'grena', c: [24, 22, 28] }, top: [84, 44, 180], slv: 'short', bot: [28, 28, 36], shoe: [208, 208, 212], rot: 1, blood: 1,
      extra: function (G, L, d) { var hk = d.hk, z = d.chin + 0.142 * hk; [1, -1].forEach(function (s) { E3(G, [0.0, s * 0.092 * hk, z], [0.036 * hk, 0.020 * hk, 0.042 * hk], [24, 24, 30], 6, 2); lib.surf(G, 20, 4, function (u, v, o) { var a = u * TAU, r = 0.026 + 0.004 * Math.cos(v * TAU); o.p = [Math.cos(a) * r * hk, s * (0.110 + 0.003 * Math.sin(v * TAU)) * hk, z + Math.sin(a) * r * 1.1 * hk]; o.c = [0, s * 0.1 * hk, z]; }, function () { return [[58, 214, 255], 0, 2, 0, 0]; }); }); lib.surf(G, 8, 20, function (u, v, o) { var a = u * TAU, q = v * Math.PI, r = 0.098 * hk; o.p = [Math.cos(a) * 0.014 * hk, Math.cos(q) * (r + Math.sin(a) * 0.006), z + Math.sin(q) * (r + 0.012 + Math.sin(a) * 0.006)]; o.c = [0, Math.cos(q) * r, z + Math.sin(q) * r]; }, function () { return [[24, 24, 30], 6, 2, 0, 0]; }); } },
    ceo: { H: 30.5, skin: [148, 148, 124], eyes: 'zombie', mouth: 'slack', hair: { s: 'corto', c: [26, 24, 26] }, top: [28, 34, 56], slv: 'long', deco: 'terno', shirt: [214, 214, 212], trim: [150, 22, 28], bot: [26, 32, 52], shoe: [16, 14, 14], rot: 1, blood: 1, old: 0.6 },
    jaranon: { H: 30, skin: Z3, fat: 1, belly: 1, eyes: 'zombie', mouth: 'slack', mustache: true, hair: { s: 'corto', c: [40, 36, 36] }, hat: { k: 'sombrero', c: [44, 38, 38], band: [150, 30, 32] }, top: [210, 204, 190], slv: 'long', deco: 'jacket', shirt: [196, 188, 170], trim: [150, 26, 34], bot: [30, 28, 34], shoe: [20, 18, 18], rot: 0.8, blood: 0.6, old: 0.9 }
  };
  // el montón: trece vecinos distintos, por número
  var TOPS = [[88, 82, 76], [64, 74, 92], [116, 60, 52], [70, 84, 62], [128, 118, 96], [54, 50, 60], [100, 84, 110], [140, 130, 120]], BOTS = [[44, 48, 62], [58, 50, 44], [36, 36, 40], [72, 68, 58]], HAIRS = ['corto', 'grena', 'largo', 'corto', 'calvo', 'moño', 'rulos'];
  function zombieLook(i) {
    var r = function (k) { return hs(i * 7.3 + 2, k); }, fem = r(1) < 0.42, h = HAIRS[Math.floor(r(2) * HAIRS.length)]; if (fem && (h === 'calvo' || h === 'corto')) h = 'largo'; if (!fem && h === 'moño') h = 'grena';
    return { H: 26 + r(3) * 4, fem: fem, fat: r(4) < 0.22 ? 1 : 0, thin: r(4) > 0.6 ? 1 : 0, skin: [[122, 128, 102], [104, 112, 98], [138, 130, 110], [116, 108, 96]][Math.floor(r(5) * 4)], eyes: r(6) < 0.3 ? 'blind' : 'zombie', mouth: r(7) < 0.6 ? 'wide' : 'slack', hair: { s: h, c: [[26, 24, 26], [48, 38, 32], [96, 90, 84]][Math.floor(r(8) * 3)] }, top: TOPS[Math.floor(r(9) * 8)], slv: r(10) < 0.5 ? 'short' : 'long', bot: BOTS[Math.floor(r(11) * 4)], legs: r(12) < 0.25 ? 'short' : 'long', shoe: [34, 30, 30], rot: 1, blood: 2, faceBlood: r(13) < 0.55, hunch: r(14) < 0.4, old: r(15), seed: i * 13 + 5 };
  }

  /* =====================================================================================================
   *  ACTORES
   * ===================================================================================================== */
  var CACHE = {}, META = {};
  function human(key, L) {
    if (CACHE[key]) return CACHE[key]; L.hd = true; L.key = 'cine|' + key; if (!L.seed) { var s = 0; for (var i = 0; i < key.length; i++) s += key.charCodeAt(i) * (i + 3); L.seed = s % 97; }
    var b = H.build(L, L.key); if (b) { b.rig.d = H.dims(L); b.zom = L.eyes === 'zombie' || L.eyes === 'blind' ? 1 : 0; } return (CACHE[key] = b);
  }
  function alexL() { var L = H.alexLook(28); L.cut = 1; L.stubble = 1; L.mouth = 'closed'; L.blood = 0.4; return L; }
  function rgb(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function guitar() { return CACHE.gt || (CACHE.gt = H.guitar([140, 82, 38], 1)); }
  function titina() { if (CACHE.tt) return CACHE.tt; var c = {}; try { c = ACH.aspecto && ACH.aspecto.colors ? ACH.aspecto.colors() : {}; } catch (e) { c = {}; } return (CACHE.tt = H.bird(c.paloma ? rgb(c.paloma) : [118, 124, 138], [84, 92, 108], [104, 110, 126], [60, 52, 50], [214, 120, 40], { k: 0.62, irid: true, pale: 0.15 })); }
  function birdM(E, k, fl, fold) { var o = new Float32Array(224), i; for (i = 0; i < 14; i++) o.set(I(), i * 16); o.set(E, 0); var sy = 1.6 * k, sz = 4 * k; if (fold) { o.set(ch(E, T(0, sy * 0.7, sz), RZ(1.45), RX(-0.25 - fl)), 16); o.set(ch(E, T(0, -sy * 0.7, sz), RZ(-1.45), RX(0.25 + fl)), 32); } else { o.set(ch(E, T(0, sy, sz), RX(fl)), 16); o.set(ch(E, T(0, -sy, sz), RX(-fl)), 32); } return o; }
  function one(m) { var o = new Float32Array(224); for (var i = 0; i < 14; i++) o.set(m, i * 16); return o; }
  // actor('alex' | jefe | número de zombie, {x, y, z, yaw, pose (nombre o ángulos), t, talk, sc, bird, gt: 'espalda'|'mano'|'toca', sil, alpha, look})
  function actor(who, o) {
    var al = who === 'alex', key = typeof who === 'number' ? 'z' + who : who, L = al ? null : (typeof who === 'number' ? zombieLook(who) : LOOKS[who]), b = human(al ? 'alex' : key, CACHE[key] ? {} : (al ? alexL() : L)); if (!b) return null;
    var s = o.seed === undefined ? (typeof who === 'number' ? who * 1.7 : who.length) : o.seed, t = o.t || 0, p = typeof o.pose === 'string' ? LIB[o.pose](t, s) : (o.pose || LIB.quieto(t, s)), k;
    if (o.add) { p = pose(p); for (k in o.add) p[k] += o.add[k]; } if (o.set) { p = pose(p); for (k in o.set) p[k] = o.set[k]; }
    if (o.talk) p.jaw = Math.max(p.jaw * 0.5, o.talk * (0.18 + 0.5 * Math.abs(Math.sin(t * 8.3) * Math.sin(t * 5.1 + 1)))); var bl = (t + s * 0.7) % (b.zom ? 5.7 : 3.4); p.lid = Math.max(p.lid, bl < 0.14 ? Math.sin(bl / 0.14 * Math.PI) : 0);
    var E = ch(T(o.x * M, o.y * M, (o.z || 0) * M), RZ(o.yaw || 0), S(o.sc || 1)), mats = new Float32Array(224), J = FK(b.rig, E, p, mats), it = { mesh: b.mesh, mats: mats, atts: [], zom: o.zom === undefined ? b.zom : o.zom, alpha: o.alpha, sil: o.sil, J: J, rig: b.rig, tint: o.tint };
    if (al && o.bird !== false) { var hb = Math.max(0, Math.sin(t * 0.9)) * 0.05; it.atts.push({ mesh: titina(), mats: birdM(ch(J.t, T(-0.3, -b.rig.shY * 0.92, b.rig.shZ + 0.9), RZ(0.75 + 0.35 * Math.sin(t * 0.7)), RY(hb)), 0.50, 0, true) }); }
    if (al && o.gt === 'espalda') it.atts.push({ mesh: guitar(), mats: one(ch(J.t, T(-3.1, 2.6, b.rig.shZ + 3.2), RX(0.55), RZ(Math.PI))) });
    if (al && o.gt === 'mano') it.atts.push({ mesh: guitar(), mats: one(ch(J.hR, RY(0.5), RZ(0.4))) });
    if (o.gt === 'toca') it.atts.push({ mesh: guitar(), mats: one(ch(J.t, T(3.4, -7.4, b.rig.torsoH * 0.56), RX(1.24), RY(0.10))) });
    if (o.hold) o.hold.forEach(function (h) { it.atts.push({ mesh: h.mesh, mats: one(ch(J[h.at || 'hR'], h.m || I())) }); });
    return it;
  }
  function dog(kind, o) {
    var key = 'dog' + kind, m = CACHE[key], L = 12, W = 5, Hb = 5, lg = 6; if (!m) { m = CACHE[key] = kind === 'machu' ? H.quad([74, 64, 60], [40, 34, 34], { L: L, W: 4.2, Hb: Hb, legH: lg, hW: 3.6, hH: 3.8, hL: 3.8, snout: 2.4, tail: 6 }) : H.quad([150, 108, 62], [70, 48, 34], { L: L, W: W, Hb: Hb, legH: lg, hW: 4, hH: 4, hL: 3.8, snout: 2.2, tail: 5, saddle: true }); }
    var t = o.t || 0, sit = o.sit, a = t * 9, q = o.walk ? Math.sin(a) * 0.55 : 0, E = ch(T(o.x * M, o.y * M, (o.z || 0) * M), RZ(o.yaw || 0), S(0.85)), B = ch(E, T(0, 0, lg - (sit ? 1.6 : 0)), RY(sit ? -0.55 : 0)), mt = new Float32Array(224), i; for (i = 0; i < 14; i++) mt.set(I(), i * 16); mt.set(B, 0);
    mt.set(ch(B, T(L / 2 - 0.5, 0, Hb - 1), RY((sit ? 0.5 : 0) - 0.15 + 0.05 * Math.sin(t * 2)), RZ((o.look || 0) + 0.1 * Math.sin(t * 0.8))), 16); mt.set(ch(B, T(-L / 2, 0, Hb - 1), RZ(0.3 * Math.sin(t * 7)), RY(o.scared ? -0.9 : 0)), 32);
    [[1, 1, q], [1, -1, -q], [-1, 1, -q], [-1, -1, q]].forEach(function (g, k) { mt.set(ch(B, T(g[0] * (L / 2 - 1), g[1] * (W / 2 - 0.8), 0.5), RY(sit ? (g[0] > 0 ? 0.55 : -1.15) : -g[2])), (3 + k) * 16); }); return { mesh: m, mats: mt, atts: [] };
  }

  F.cuerpos = { actor: actor, dog: dog, pose: pose, mixP: mixP, LIB: LIB, LOOKS: LOOKS, human: human, m: { I: I, mul: mul, T: T, S: S, RX: RX, RY: RY, RZ: RZ, ch: ch, one: one }, guitar: guitar, titina: titina, birdM: birdM, strand: strand,
    clear: function () { CACHE = {}; } };
  try { if (ACH.aspecto && ACH.aspecto.on) ACH.aspecto.on(function () { delete CACHE.alex; delete CACHE.tt; }); } catch (e) { /* nada */ }
})();
