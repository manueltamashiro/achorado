/* ACHORADO — js/engine/humanos3d.js «Humanos realistas» (v6 de la vista 3D isométrica) — contrato juego/ISO3D.md «Realismo (v6)»
 * Pedido (2026-12-12): «salir del diseño cuadrado tipo Minecraft: personajes de alta resolución, más realistas, redondo lo que es
 * redondo, filudo lo que es filudo, que se vea como un juego AAA». Esto arma, SIN ARCHIVOS NI LIBRERÍAS (todo en código), personas
 * de anatomía real para la vista 3D (iso3d.js): superficies lisas (no cajas) con normales suaves, cara (ojos con brillo, nariz, orejas,
 * cejas, labios), pelo con volumen y peinado, ropa con costuras y estampados, zapatos o sandalias, manos con pulgar. El esqueleto tiene
 * codos y rodillas (11 huesos) y la piel se reparte entre dos huesos cerca de cada articulación (skinning lineal): la rodilla y el codo
 * se doblan sin romperse, el muslo sigue pegado a la cadera, el cuello a la cabeza.
 * De dónde sale cada persona:
 *   - el «look» de cuerpos3d.js (las tablas de zombies de sprites/zombies.js y lo medido de cada sprite, o la etiqueta m3d de los NPC):
 *     alto, piel, pelo y peinado, polo/mangas, pantalón o short, falda, zapatos, sombrero, decoración (chaleco, terno, mandil, buzo…),
 *     sangre y pudrición de los zombies;
 *   - Alexander: los colores de ACH.aspecto (piel, pelo, las dos franjas del polo, short, sandalias).
 * Espacio del modelo: +X adelante, +Y su derecha, +Z arriba, pies en el origen, unidades = px de mundo (se arma en metros para una
 * persona de 1,75 m y se escala a su alto). Vértice como modelos3d.js (13 floats): x y z · nx ny nz · u v · r g b · emisivo · hueso,
 * con dos cambios que entiende el sombreador de iso3d.js: emisivo < 0 = material (−0.1 piel, −0.2 tela, −0.3 pelo, −0.4 cuero/goma,
 * −0.5 metal, −0.6 ojo/brillante, −0.7 sangre/mojado) y hueso = b1 + 16·b2 + 256·round(255·w) (w = peso de b2). Mallas con índices.
 * Huesos: 0 cadera · 1 torso · 2 cabeza · 3 brazo der. · 4 brazo izq. · 5 muslo der. · 6 muslo izq. · 7 antebrazo der. ·
 * 8 antebrazo izq. · 9 canilla der. · 10 canilla izq.
 * API: ACH.humanos3d = { P, build(look, key) → {mesh, rig}, alexLook(sprite), lookOf(z) , tagLook(m), stats() } */
(function HUMANOS() {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var FL = 13;
  var P = {
    on: 1,
    headK: 1.12,     // la cabeza un poco más grande que la real (se lee mejor desde la cámara alta)
    seg: 1,          // detalle (× segmentos)
    eyeK: 1.25       // ojos un pelín más grandes (a la distancia de la cámara)
  };
  var STATS = { built: 0, verts: 0, tris: 0, ms: 0, fails: 0 };
  var M = { SKIN: 1, CLOTH: 2, HAIR: 3, LEATHER: 4, METAL: 5, GLOSS: 6, WET: 7 };

  /* ---------------- utilidades ---------------- */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function sgp(v, e) { return (v < 0 ? -1 : 1) * Math.pow(Math.abs(v), e); }
  function hash3(x, y, z) { var h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function vnoise(x, y, z) {   // ruido de valor 3D, suave
    var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    function h(a, b, c) { return hash3(xi + a, yi + b, zi + c); }
    return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), u), mix(h(0, 1, 0), h(1, 1, 0), u), v), mix(mix(h(0, 0, 1), h(1, 0, 1), u), mix(h(0, 1, 1), h(1, 1, 1), u), v), w);
  }
  function fbm(x, y, z) { return vnoise(x, y, z) * 0.55 + vnoise(x * 2.1, y * 2.1, z * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3, z * 4.3) * 0.15; }
  // colores: [r,g,b] 0..255
  function hex(h) { h = String(h).replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function u32(c) { return [c & 255, (c >>> 8) & 255, (c >>> 16) & 255]; }
  function colOf(r, def) {   // rampa de cuerpos3d (uint32 o '#hex', de 4) o color suelto → [r,g,b]
    if (r === undefined || r === null) return def;
    if (Array.isArray(r)) { if (!r.length) return def; if (typeof r[0] === 'number' && r.length === 3 && r[0] <= 255 && r[1] <= 255 && r[2] <= 255 && !(r[0] > 65535)) return r; r = r.length >= 3 ? r[2] : r[r.length - 1]; }
    if (typeof r === 'string') return hex(r);
    if (typeof r === 'number') return u32(r >>> 0);
    return def;
  }
  function shc(c, k) { return [clamp(c[0] * k, 0, 255), clamp(c[1] * k, 0, 255), clamp(c[2] * k, 0, 255)]; }
  function mixc(a, b, t) { return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; }
  function lumc(c) { return 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; }
  function cd(a, b) { return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]); }

  /* ---------------- geometría con índices ---------------- */
  function Geo() { this.v = []; this.i = []; this.n = 0; this.min = [1e9, 1e9, 1e9]; this.max = [-1e9, -1e9, -1e9]; }
  Geo.prototype.vert = function (p, n, c, m, b1, b2, w) {
    var em = m ? -m / 10 : 0, wq = Math.round(clamp(w || 0, 0, 1) * 255);
    if (wq === 0) b2 = 0;
    if (wq === 255) { b1 = b2; b2 = 0; wq = 0; }
    this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], 0, 0, c[0] / 255, c[1] / 255, c[2] / 255, em, (b1 || 0) + 16 * (b2 || 0) + 256 * wq);
    for (var k = 0; k < 3; k++) { if (p[k] < this.min[k]) this.min[k] = p[k]; if (p[k] > this.max[k]) this.max[k] = p[k]; }
    return this.n++;
  };
  Geo.prototype.tri = function (a, b, c) { this.i.push(a, b, c); };
  Geo.prototype.done = function (extra) {
    var o = { v: new Float32Array(this.v), n: this.n, idx: this.n < 65536 ? new Uint16Array(this.i) : new Uint32Array(this.i), ni: this.i.length, min: this.min.slice(), max: this.max.slice(), skin2: true };
    if (extra) for (var k in extra) o[k] = extra[k];
    STATS.verts += o.n; STATS.tris += o.ni / 3;
    return o;
  };
  /* superficie en rejilla: u alrededor (cerrada), v a lo largo. fn(u, v, o) llena o.p (punto) y o.c (centro, para orientar la normal)
     o o.n (normal fija: polos). attr(u, v, p, n, o) → [color, material, b1, b2, w]. */
  var TMP = {};
  function surf(G, nu, nv, fn, attr, open) {
    var cols = open ? nu + 1 : nu, P2 = [], C2 = [], N2 = [], O2 = [], i, j;
    for (j = 0; j <= nv; j++) for (i = 0; i < cols; i++) {
      var o = { p: null, c: null, n: null }; fn(i / nu, j / nv, o);
      P2.push(o.p); C2.push(o.c); N2.push(o.n); O2.push(o);
    }
    function at(ii, jj) { if (open) ii = clamp(ii, 0, cols - 1); else ii = (ii + cols) % cols; jj = clamp(jj, 0, nv); return P2[jj * cols + ii]; }
    var base = G.n;
    for (j = 0; j <= nv; j++) for (i = 0; i < cols; i++) {
      var k = j * cols + i, p = P2[k], n = N2[k];
      if (!n) {
        var du = sub(at(i + 1, j), at(i - 1, j)), dv = sub(at(i, j + 1), at(i, j - 1)), cr = cross(du, dv), l = Math.hypot(cr[0], cr[1], cr[2]);
        if (l < 1e-9) {   // polo: el promedio de la fila vecina
          var jj = j === 0 ? 1 : (j === nv ? nv - 1 : j), acc = [0, 0, 0];
          for (var q = 0; q < cols; q++) { var pq = P2[jj * cols + q], cq = C2[jj * cols + q] || p; acc[0] += pq[0] - cq[0]; acc[1] += pq[1] - cq[1]; acc[2] += pq[2] - cq[2]; }
          var cc0 = C2[k] || p; cr = [p[0] - cc0[0] + acc[0] * 0.001, p[1] - cc0[1] + acc[1] * 0.001, p[2] - cc0[2] + acc[2] * 0.001]; l = Math.hypot(cr[0], cr[1], cr[2]) || 1;
        }
        n = [cr[0] / l, cr[1] / l, cr[2] / l];
        var c = C2[k]; if (c && dot(n, sub(p, c)) < 0) n = [-n[0], -n[1], -n[2]];
      }
      var a = attr(open ? i / nu : i / nu, j / nv, p, n, O2[k]);
      G.vert(p, n, a[0], a[1], a[2], a[3], a[4]);
    }
    for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) {
      var i1 = open ? i + 1 : (i + 1) % cols;
      var a0 = base + j * cols + i, a1 = base + j * cols + i1, b0 = base + (j + 1) * cols + i, b1 = base + (j + 1) * cols + i1;
      G.tri(a0, a1, b1); G.tri(a0, b1, b0);
    }
  }
  // perfil por tabla: filas [z, ...valores] → interpolado suave (Catmull-Rom) en z
  function profile(rows) {
    return function (z) {
      var n = rows.length, k = 0;
      if (z <= rows[0][0]) return rows[0].slice(1);
      if (z >= rows[n - 1][0]) return rows[n - 1].slice(1);
      while (k < n - 2 && rows[k + 1][0] < z) k++;
      var r0 = rows[Math.max(0, k - 1)], r1 = rows[k], r2 = rows[k + 1], r3 = rows[Math.min(n - 1, k + 2)], t = (z - r1[0]) / (r2[0] - r1[0]), out = [];
      for (var c = 1; c < r1.length; c++) {
        var p0 = r0[c], p1 = r1[c], p2 = r2[c], p3 = r3[c], t2 = t * t, t3 = t2 * t;
        var v = 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
        out.push(Math.max(Math.min(p1, p2) - Math.abs(p2 - p1) * 0.25, Math.min(Math.max(p1, p2) + Math.abs(p2 - p1) * 0.25, v)));
      }
      return out;
    };
  }
  // sección superelipse: ángulo th (0 = +X adelante, π/2 = +Y derecha), media anchura w, adelante f, atrás b, exponente e
  function sect(th, w, f, b, e) { var c = Math.cos(th), s = Math.sin(th), ex = 2 / (e || 2); return [(c >= 0 ? f : b) * sgp(c, ex), w * sgp(s, ex)]; }
  // elipsoide (centro, radios, rotación opcional por una función)
  function ellipsoid(G, nu, nv, c, r, attr, xf) {
    surf(G, nu, nv, function (u, v, o) {
      var th = u * Math.PI * 2, ph = v * Math.PI, sp = Math.sin(ph);
      var p = [Math.cos(th) * sp * r[0], Math.sin(th) * sp * r[1], -Math.cos(ph) * r[2]];
      if (xf) p = xf(p);
      o.p = [c[0] + p[0], c[1] + p[1], c[2] + p[2]]; o.c = c;
    }, attr);
  }

  /* ---------------- dimensiones (metros, persona de 1,75 m) ---------------- */
  function dims(L) {
    var H = L.H || 28, kid = clamp((24 - H) / 7, 0, 1), fat = L.fat ? 1 : 0, thin = L.thin ? 1 : 0, fem = L.fem ? 1 : 0;
    var d = { H: H, kid: kid, s: H / 1.75 };
    d.hk = (L.hk || (L.hd ? 1.07 : P.headK)) * (1 + kid * 0.32);                     // los chicos: cabeza más grande en proporción
    d.headH = 0.232 * d.hk;
    var legK = 1 - kid * 0.1;
    d.ankle = 0.08; d.knee = 0.08 + 0.42 * legK; d.hip = d.knee + 0.42 * legK;   // muslo y canilla (0,42 m cada uno)
    d.neck = 1.75 - d.headH - 0.035; d.chin = d.neck + 0.045 * d.hk;
    var tK = (d.neck - d.hip) / (1.50 - 0.92);                                // el torso se estira o encoge al alto que queda
    d.tK = tK;
    d.wK = (fat ? 1.2 : thin ? 0.86 : 1) * (1 - kid * 0.12);                   // ancho del cuerpo
    d.limbK = (fat ? 1.18 : thin ? 0.88 : 1) * 1.1;
    d.hipW = (fem ? 0.182 : 0.17) * d.wK; d.waistW = (fem ? 0.128 : 0.145) * d.wK * (L.belly ? 1.12 : 1);
    d.chestW = 0.168 * d.wK; d.shW = 0.178 * d.wK;
    d.belly = (L.belly ? 0.035 : 0) + (fat ? 0.025 : 0);
    d.bust = fem ? 0.03 : 0;
    d.shY = 0.17 * d.wK + 0.006; d.shZ = d.hip + (1.425 - 0.92) * tK;
    d.ua = 0.30 * legK; d.fa = 0.26 * legK; d.hand = 0.18 * legK;
    d.legY = 0.09 * d.wK;
    d.hunch = L.hunch ? 0.06 : 0;
    return d;
  }

  /* ---------------- ropa y piel: el color de cada punto ---------------- */
  function palette(L) {
    var skin = colOf(L.skin, [184, 122, 82]), top = colOf(L.top, [74, 106, 154]), bot = colOf(L.bot, top), shoe = colOf(L.shoe, [42, 37, 32]);
    var hairC = L.hair && L.hair.c ? colOf(L.hair.c, [40, 32, 30]) : [40, 32, 30];
    var pal = { skin: skin, top: top, bot: bot, shoe: shoe, hair: hairC, slv: colOf(L.slvR, top), trim: colOf(L.trim, null), shirt: colOf(L.shirt, [232, 230, 222]), apron: colOf(L.apron, null) };
    pal.lip = mixc(skin, [150, 70, 70], 0.32);
    if (L.rot) pal.lip = shc(skin, 0.6);
    pal.blood = [92, 22, 24];
    return pal;
  }
  function stripes(L) { return L.stripes2 || null; }
  // color de la ropa de arriba en un punto del torso o del brazo. part: 'torso' | 'arm'; th = ángulo alrededor (0 adelante);
  // zt = 0 (cintura) … 1 (cuello) en el torso; p = punto en metros (para estampados y ruido)
  function topAt(L, pal, part, th, zt, p, side) {
    var c = pal.top, m = M.CLOTH, deco = L.deco || '', front = Math.cos(th), sd = Math.sin(th);
    if (part === 'arm') c = pal.slv;
    var st = stripes(L);
    if (st) {   // polo a rayas verticales (Alexander): franjas alrededor del cuerpo
      var k = part === 'arm' ? (th / (Math.PI * 2) * 7 + 0.25) : (th / (Math.PI * 2) * 22 + 0.25);
      c = (k - Math.floor(k)) < 0.42 ? st[0] : st[1];
      if (part === 'torso' && zt > 0.93) c = st[0];   // el cuello del polo
    }
    if (part === 'torso') {
      if (deco === 'stripes' && Math.floor(p[2] * 30) % 2 === 0) c = pal.trim || shc(c, 0.55);
      if (deco === 'vstripe' && Math.abs(sd) > 0.93) c = pal.trim || [230, 230, 220];
      if (deco === 'buzo' && Math.abs(sd) > 0.95) c = [235, 235, 228];
      if (deco === 'seleccion' && Math.abs(p[1] * 0.85 - (p[2] - 1.25) * 0.85 + (front > 0 ? 0 : 0)) < 0.045) c = [196, 30, 40];
      if ((deco === 'casaca' || deco === 'jacket') && front > 0.86 && zt > 0.05) c = pal.shirt;
      if (deco === 'terno' || deco === 'tie') {
        if (front > 0.9 && zt > 0.48) c = pal.shirt;
        if (front > 0.985 && zt > 0.3) c = pal.trim || [150, 30, 36];
      }
      if ((deco === 'apron' || deco === 'cocinero' || pal.apron) && front > 0.35 && zt < 0.78) c = pal.apron || [236, 234, 226];
      if (deco === 'overol' && front > 0.25 && zt < 0.72) c = pal.bot;
      if (deco === 'overol' && Math.abs(sd) > 0.25 && Math.abs(sd) < 0.42 && zt >= 0.72) c = pal.bot;
      if (deco === 'logo' && front > 0.85 && zt > 0.55 && zt < 0.75 && sd > 0.1 && sd < 0.4) c = pal.trim || [240, 200, 40];
      if (deco === 'floreada' && fbm(p[0] * 40, p[1] * 40, p[2] * 40) > 0.62) c = [[220, 70, 90], [240, 200, 60], [90, 170, 220]][Math.floor(hash3(Math.round(p[0] * 30), Math.round(p[1] * 30), Math.round(p[2] * 30)) * 3)];
      if (L.trim && deco !== 'stripes' && deco !== 'vstripe' && deco !== 'terno' && deco !== 'tie' && zt > 0.95) c = pal.trim;   // cuello; en el terno el adorno es la corbata, no los hombros
      if (zt < 0.035) c = shc(c, 0.82);   // el ruedo
    }
    if (part === 'arm' && L.slvR && (deco === 'chaleco' || deco === 'jacket')) c = pal.slv;
    return [c, m];
  }
  // ruido de suciedad, sangre, pudrición (zombies) y arrugas: devuelve el color final
  function weather(L, pal, c, m, p, isSkin) {
    var n = fbm(p[0] * 9 + 3.1, p[1] * 9, p[2] * 9);
    if (!isSkin) c = shc(c, 0.9 + n * 0.16);
    else c = shc(c, 0.95 + n * 0.08);
    if (L.blood && !L.hd) {   // con hd la sangre la pone el sombreador de pelicula.js
      var b = fbm(p[0] * 14 + 11, p[1] * 14 + 7, p[2] * 6);
      var thr = 0.66 - Math.min(2, L.blood) * 0.05;
      if (b > thr) { var t = smooth(thr, thr + 0.05, b); c = mixc(c, mixc(pal.blood, [52, 12, 14], smooth(thr + 0.06, thr + 0.16, b)), t * 0.95); if (t > 0.5) m = M.WET; }
    }
    if (L.rot && isSkin) { var r = fbm(p[0] * 18, p[1] * 18 + 5, p[2] * 18); if (r > 0.6) c = mixc(c, [78, 70, 52], smooth(0.6, 0.75, r) * 0.6); }
    if (L.rot && !isSkin) { var g = fbm(p[0] * 7 + 40, p[1] * 7, p[2] * 7); c = mixc(c, [70, 64, 52], smooth(0.5, 0.8, g) * 0.35); }
    return [c, m];
  }

  /* ---------------- partes ---------------- */
  // torso entero (de la entrepierna a la nuca): huesos 0 (cadera) → 1 (torso) → 2 (cabeza, el cuello)
  function torso(G, L, d, pal, s) {
    var tK = d.tK, hz = d.hip, Z = function (z) { return hz + (z - 0.92) * tK; };
    var tuck = L.legs === 'short' || L.skirt ? 0 : 1;
    var rows = [
      [Z(0.80), 0.06, 0.05, 0.05, 2],
      [Z(0.84), d.hipW * 0.82, 0.088, 0.095, 2.2],
      [Z(0.90), d.hipW, 0.098, 0.115, 2.3],
      [Z(0.97), d.hipW * 0.97, 0.096 + d.belly * 0.5, 0.105, 2.3],
      [Z(1.05), d.waistW, 0.094 + d.belly, 0.09, 2.2],
      [Z(1.13), d.waistW * 1.03, 0.1 + d.belly * 0.8, 0.09, 2.2],
      [Z(1.21), d.chestW * 0.96, 0.11 + d.bust * 0.6 + d.belly * 0.3, 0.096, 2.4],
      [Z(1.29), d.chestW, 0.118 + d.bust, 0.1, 2.5],
      [Z(1.37), d.shW * 0.99, 0.112, 0.1, 2.6],
      [Z(1.425), d.shW * 1.02, 0.1, 0.097, 2.7],
      [Z(1.465), d.shW * 0.86, 0.082, 0.086, 2.5],
      [Z(1.49), 0.09, 0.062, 0.066, 2],
      [Z(1.50) + 0.03, 0.057, 0.052, 0.058, 2],
      [Z(1.50) + 0.075, 0.05, 0.046, 0.05, 2]
    ];
    if (L.hd) rows.splice(10, 4, [Z(1.455), d.shW * 0.90, 0.088, 0.092, 2.4], [Z(1.485), 0.118 * d.wK, 0.070, 0.080, 2.1], [Z(1.50) + 0.012, 0.076, 0.058, 0.070, 2], [Z(1.50) + 0.040, 0.062, 0.056, 0.064, 2], [Z(1.50) + 0.095, 0.058, 0.054, 0.060, 2]);   // de cerca: trapecios y cuello más ancho
    var pr = profile(rows), z0 = rows[0][0] - 0.02, z1 = rows[rows.length - 1][0] + 0.012, nz = Math.round(40 * P.seg), nu = Math.round(28 * P.seg);
    var waistZ = Z(1.05) - (tuck ? 0.0 : 0.04), neckZ = Z(1.50);
    if (L.hd) { nu = 64; nz = 96; }
    surf(G, nu, nz, function (u, v, o) {
      var th = u * Math.PI * 2, z;
      if (v < 0.05) { var a = v / 0.05; z = mix(z0, rows[0][0], Math.sin(a * Math.PI / 2)); var r0 = pr(rows[0][0]), ks = Math.sin(a * Math.PI / 2); var q0 = sect(th, r0[0] * ks, r0[1] * ks, r0[2] * ks, 2); o.p = [q0[0], q0[1], z]; o.c = [0, 0, z + 0.05]; return; }
      if (v > 0.97) { var b = (1 - v) / 0.03; z = mix(z1, rows[rows.length - 1][0], Math.sin(b * Math.PI / 2)); var r1 = pr(rows[rows.length - 1][0]), kb = Math.sin(b * Math.PI / 2); var q1 = sect(th, r1[0] * kb, r1[1] * kb, r1[2] * kb, 2); o.p = [q1[0], q1[1], z]; o.c = [0, 0, z - 0.05]; return; }
      z = mix(rows[0][0], rows[rows.length - 1][0], (v - 0.05) / 0.92);
      var r = pr(z), q = sect(th, r[0], r[1], r[2], r[3]);
      var hx = d.hunch * Math.pow(clamp((z - Z(1.1)) / (Z(1.5) - Z(1.1)), 0, 1), 2);   // jorobado: la espalda se curva hacia adelante
      // omóplatos y pecho: un poco de relieve
      var sd = Math.sin(th);
      if (z > Z(1.18) && z < Z(1.42) && Math.cos(th) < -0.3) q[0] -= 0.008 * Math.sin((z - Z(1.18)) / (Z(1.42) - Z(1.18)) * Math.PI) * Math.abs(sd * 2 - Math.sign(sd));
      o.p = [q[0] + hx, q[1], z]; o.c = [hx, 0, z];
    }, function (u, v, p, n) {
      var th = u * Math.PI * 2, z = p[2], c, m, b1 = 0, b2 = 1, w = smooth(Z(0.98), Z(1.12), z);
      if (z > neckZ - 0.01) { b1 = 1; b2 = 2; w = smooth(neckZ - 0.005, neckZ + 0.05, z); }
      var zt = clamp((z - waistZ) / (neckZ - waistZ), 0, 1), isSkin = false;
      if (z > neckZ - (L.slv === 'none' ? 0.08 : 0.004)) { c = pal.skin; m = M.SKIN; isSkin = true; }   // el cuello
      else if (z < waistZ) { c = pal.bot; m = M.CLOTH; if (L.legs === 'short' && L.deco !== 'overol') c = pal.bot; }
      else { var tp = topAt(L, pal, 'torso', th, zt, p); c = tp[0]; m = tp[1]; }
      if (!isSkin && L.slv === 'none' && z > Z(1.39) && Math.abs(Math.sin(th)) > 0.6) { c = pal.skin; m = M.SKIN; isSkin = true; }   // bividí: hombros al aire
      if (tuck && !isSkin && Math.abs(z - waistZ) < 0.012 && !L.skirt) c = [36, 30, 28];   // correa
      if (L.belly && !isSkin && Math.abs(z - Z(1.1)) < 0.006 && Math.cos(th) > 0.9) c = shc(c, 0.7);
      // oclusión: axilas, entrepierna, bajo la quijada
      var ao = 1;
      if (z > Z(1.25) && z < Z(1.43)) ao *= 1 - 0.28 * smooth(0.8, 0.98, Math.abs(Math.sin(th))) * Math.sin((z - Z(1.25)) / (Z(1.43) - Z(1.25)) * Math.PI);
      if (z < Z(0.88)) ao *= 0.78 + 0.22 * smooth(Z(0.80), Z(0.88), z);
      if (z > neckZ + 0.02 && Math.cos(th) > 0) ao *= 0.8;
      var wt = weather(L, pal, c, m, p, isSkin); c = shc(wt[0], ao); m = wt[1];
      return [c, m, b1, b2, w];
    });
    return { waistZ: waistZ, neckZ: neckZ };
  }
  // falda (cuelga de la cadera, hueso 0)
  function skirt(G, L, d, pal, waistZ) {
    var sk = L.skirt || {}, c = colOf(sk.c, pal.bot), len = (sk.len || 1) * 0.36, z1 = waistZ + 0.02, z0 = waistZ - len, hem = colOf(sk.hemC || sk.hem, null), ap = colOf(sk.apron, null);
    surf(G, 32, 14, function (u, v, o) {
      var th = u * Math.PI * 2, z = mix(z0, z1, v), k = 1 - v, fl = 1 + k * 0.55 + 0.04 * Math.sin(th * 7) * k;
      var q = sect(th, d.hipW * 1.06 * fl, 0.11 * fl, 0.12 * fl, 2.2);
      o.p = [q[0], q[1], z]; o.c = [0, 0, z];
    }, function (u, v, p) {
      var th = u * Math.PI * 2, cc = c;
      if (sk.gingham && (Math.floor(p[2] * 40) + Math.floor(th * 9)) % 2 === 0) cc = shc(cc, 0.75);
      if (sk.flowers && fbm(p[0] * 40, p[1] * 40, p[2] * 40) > 0.64) cc = [236, 200, 70];
      if (ap && Math.cos(th) > 0.3) cc = ap;
      if (hem && v < 0.1) cc = hem;
      return [weather(L, pal, cc, M.CLOTH, p, false)[0], M.CLOTH, 0, L.hd ? (p[1] > 0 ? 5 : 6) : 0, L.hd ? smooth(d.hip + 0.02, d.hip - 0.16, p[2]) : 0];   // de cerca, la falda sigue a los muslos (se sientan)
    }, false);
    // tapa de adentro (no se ve el hueco)
    if (!L.hd) { surf(G, 32, 2, function (u, v, o) { var th = u * Math.PI * 2, k = 1.55 * (1 - v); var q = sect(th, d.hipW * 1.06 * k, 0.11 * k, 0.12 * k, 2.2); o.p = [q[0], q[1], z0 + 0.002]; o.n = [0, 0, -1]; }, function () { return [shc(c, 0.4), M.CLOTH, 0, 0, 0]; }); }
  }
  // pierna entera (muslo y canilla), hueso del muslo → canilla en la rodilla; arriba se pega a la cadera
  function leg(G, L, d, pal, side) {
    var y0 = side * d.legY, bm = side > 0 ? 5 : 6, bc = side > 0 ? 9 : 10, lk = d.limbK, hz = d.hip, kz = d.knee, az = d.ankle;
    var T = hz - kz, Sh = kz - az;
    // filas: z (absoluto), media anchura (lado), adelante, atrás, corrimiento lateral
    var rows = [
      [hz + 0.07, 0.07 * lk, 0.07 * lk, 0.07 * lk, 0],
      [hz + 0.02, 0.088 * lk, 0.088 * lk, 0.092 * lk, 0],
      [hz - T * 0.2, 0.084 * lk, 0.084 * lk, 0.086 * lk, -0.004],
      [hz - T * 0.5, 0.072 * lk, 0.075 * lk, 0.07 * lk, -0.008],
      [hz - T * 0.8, 0.058 * lk, 0.06 * lk, 0.056 * lk, -0.012],
      [kz, 0.052 * lk, 0.056 * lk, 0.05 * lk, -0.014],
      [kz - Sh * 0.2, 0.056 * lk, 0.05 * lk, 0.07 * lk, -0.014],
      [kz - Sh * 0.4, 0.052 * lk, 0.046 * lk, 0.066 * lk, -0.014],
      [kz - Sh * 0.65, 0.04 * lk, 0.038 * lk, 0.04 * lk, -0.013],
      [kz - Sh * 0.88, 0.032, 0.032, 0.032, -0.012],
      [az, 0.03, 0.032, 0.034, -0.012]
    ];
    var pr = profile(rows), ztop = rows[0][0] + 0.02, zbot = az - 0.01, nu = Math.round(18 * P.seg * (L.hd ? 2 : 1)), nz = Math.round(30 * P.seg * (L.hd ? 2 : 1));
    var pants = L.legs === 'short' ? kz + 0.06 : (L.legs === 'capri' ? kz - Sh * 0.45 : az + 0.02);
    if (L.skirt) pants = hz + 0.05;   // con falda: piernas al aire
    var socks = L.socks ? colOf(L.socks, [235, 232, 225]) : null;
    surf(G, nu, nz, function (u, v, o) {
      var th = u * Math.PI * 2, z;
      if (v < 0.04) { var a = v / 0.04, ka = Math.sin(a * Math.PI / 2); z = mix(zbot, az, ka); var rb = pr(az), qb = sect(th, rb[0] * ka, rb[1] * ka, rb[2] * ka, 2); o.p = [qb[0], y0 + qb[1] + rb[3] * side, z]; o.c = [0, y0, z + 0.03]; return; }
      if (v > 0.96) { var b = (1 - v) / 0.04, kb = Math.sin(b * Math.PI / 2); z = mix(ztop, rows[0][0], kb); var rt = pr(rows[0][0]), qt = sect(th, rt[0] * kb, rt[1] * kb, rt[2] * kb, 2); o.p = [qt[0], y0 + qt[1], z]; o.c = [0, y0, z - 0.03]; return; }
      z = mix(az, rows[0][0], (v - 0.04) / 0.92);
      var r = pr(z), q = sect(th, r[0], r[1], r[2], 2);
      if (Math.abs(z - kz) < 0.04 && Math.cos(th) > 0.5) q[0] += 0.006 * (1 - Math.abs(z - kz) / 0.04);   // la rótula
      o.p = [q[0], y0 + q[1] + r[3] * side, z]; o.c = [0, y0 + r[3] * side, z];
    }, function (u, v, p) {
      var th = u * Math.PI * 2, z = p[2], c, m, isSkin = false;
      var w = smooth(kz + 0.05, kz - 0.05, z), b1 = bm, b2 = bc;
      if (z > hz - 0.04) { b1 = bm; b2 = 0; w = smooth(hz - 0.04, hz + 0.06, z) * 0.85; }
      if (z > pants) { c = pal.bot; m = M.CLOTH; } else { c = pal.skin; m = M.SKIN; isSkin = true; }
      if (socks && z < az + 0.07) { c = socks; m = M.CLOTH; isSkin = false; }
      if (L.stripeLeg && !isSkin && Math.abs(Math.sin(th) * side + 1) < 0.08) c = u32(L.stripeLeg);
      if (!isSkin && Math.abs(z - pants) < 0.015 && L.legs !== 'short') c = shc(c, 0.8);   // basta
      if (!isSkin && Math.abs(z - pants) < 0.012 && L.legs === 'short') c = shc(c, 0.78);
      if (!isSkin && Math.abs(z - kz) < 0.06) c = shc(c, 0.93 + 0.07 * Math.cos((z - kz) * 90));   // arrugas en la rodilla
      var ao = 1 - 0.22 * smooth(0.5, 1, Math.sin(th) * -side) * smooth(hz - 0.2, hz, z);   // entrepierna
      var wt = weather(L, pal, c, m, p, isSkin);
      return [shc(wt[0], ao), wt[1], b1, b2, w];
    });
    foot(G, L, d, pal, side, bc);
  }
  function foot(G, L, d, pal, side, bone) {
    var y0 = side * d.legY - 0.012 * side, sandal = !!(L.sandal || L.sandals), shoeC = pal.shoe;
    var len = 0.27, x0 = -0.06, x1 = x0 + len;
    var rows = sandal ? [[0, 0.03, 0.035], [0.15, 0.036, 0.06], [0.45, 0.042, 0.055], [0.72, 0.046, 0.035], [0.9, 0.04, 0.022], [1, 0.02, 0.012]]
      : [[0, 0.038, 0.055], [0.12, 0.044, 0.08], [0.45, 0.047, 0.075], [0.72, 0.05, 0.05], [0.9, 0.043, 0.034], [1, 0.02, 0.016]];
    var pr = profile(rows);
    surf(G, 18, 16, function (u, v, o) {
      var th = u * Math.PI * 2, t = v, x = mix(x0, x1, t), r = pr(t), k = 1;
      if (t < 0.06) k = Math.sin(t / 0.06 * Math.PI / 2); if (t > 0.94) k = Math.sin((1 - t) / 0.06 * Math.PI / 2);
      var hw = r[0] * k, hh = r[1] * k, c = Math.cos(th), s = Math.sin(th);
      var zc = hh * 0.5 + (t < 0.35 ? 0.012 : 0) * (1 - t / 0.35), zz = zc + (c > 0 ? c * hh * 0.5 : sgp(c, 0.4) * zc);   // planta plana
      if (zz < 0.002) zz = 0.002;
      o.p = [x, y0 + s * hw, zz]; o.c = [x, y0, zc];
    }, function (u, v, p) {
      var c, m, z = p[2];
      if (sandal) {
        c = pal.skin; m = M.SKIN;
        if (z < 0.016) { c = shc(shoeC, 0.75); m = M.LEATHER; }
        var x = (p[0] - x0) / len;
        if ((Math.abs(x - 0.58) < 0.07 || Math.abs(x - 0.3) < 0.05) && z > 0.01) { c = shoeC; m = M.LEATHER; }
        if (x > 0.88 && z > 0.016) c = shc(pal.skin, 0.95);
      } else {
        c = shoeC; m = M.LEATHER;
        if (z < 0.014) c = lumc(shoeC) > 150 ? [200, 196, 188] : [30, 28, 28];   // suela
        if (lumc(shoeC) > 170 && z > 0.014 && Math.abs(u - 0.75) < 0.04) c = shc(shoeC, 0.8);
      }
      return [c, m, bone, 0, 0];
    });
  }
  // brazo entero (del hombro a la muñeca) + mano: hueso del brazo → antebrazo en el codo; arriba se pega al torso
  function arm(G, L, d, pal, side) {
    var ba = side > 0 ? 3 : 4, bf = side > 0 ? 7 : 8, lk = d.limbK, sz = d.shZ, y0 = side * d.shY, ua = d.ua, fa = d.fa;
    var ez = sz - ua, wz = ez - fa;
    var rows = [
      L.hd ? [sz + 0.006, 0.050 * lk, 0.054 * lk, 0.052 * lk] : [sz + 0.025, 0.05 * lk, 0.052 * lk, 0.052 * lk],
      [sz - (L.hd ? 0.025 : 0.0), 0.056 * lk, 0.056 * lk, 0.054 * lk],
      [sz - ua * 0.18, 0.052 * lk, 0.052 * lk, 0.05 * lk],
      [sz - ua * 0.5, 0.045 * lk, 0.047 * lk, 0.045 * lk],
      [ez + 0.03, 0.04 * lk, 0.04 * lk, 0.042 * lk],
      [ez, 0.038 * lk, 0.038 * lk, 0.042 * lk],
      [ez - fa * 0.22, 0.043 * lk, 0.043 * lk, 0.04 * lk],
      [ez - fa * 0.6, 0.036 * lk, 0.034 * lk, 0.033 * lk],
      [wz + 0.01, 0.031, 0.024, 0.024],
      [wz - 0.005, 0.03, 0.023, 0.023]
    ];
    var pr = profile(rows), ztop = rows[0][0] + 0.012, zbot = rows[rows.length - 1][0], nu = Math.round(16 * P.seg * (L.hd ? 2 : 1)), nz = Math.round(28 * P.seg * (L.hd ? 2 : 1));
    var slv = L.slv === 'none' ? sz + 0.2 : L.slv === 'short' ? sz - ua * 0.42 : (L.slv === 'mid' ? ez - 0.04 : wz + 0.025);
    function slvLoose(z) { return L.slv === 'short' || L.slv === 'mid' ? 1 + 0.2 * smooth(slv - 0.004, slv + 0.01, z) * (1 - smooth(sz - 0.02, sz + 0.05, z) * 0.7) : (L.slv === 'none' ? 1 : 1.06 * (1 - 0.0) ); }
    surf(G, nu, nz, function (u, v, o) {
      var th = u * Math.PI * 2, z;
      var loose = 1;
      if (v > 0.88) { var b = (1 - v) / 0.12, kb = Math.sin(b * Math.PI / 2); z = rows[0][0] + rows[0][1] * (L.hd ? 0.72 : 0.45) * Math.cos(b * Math.PI / 2); var rt = pr(rows[0][0]); loose = slvLoose(rows[0][0]); var qt = sect(th, rt[0] * kb * loose, rt[1] * kb * loose, rt[2] * kb * loose, 2); o.p = [qt[0], y0 + qt[1], z]; o.c = [0, y0, z - 0.03]; return; }
      z = mix(zbot, rows[0][0], v / 0.88);
      var r = pr(z); loose = slvLoose(z);   // r[0] lado, r[1] adelante, r[2] atrás
      o.p = [(Math.cos(th) >= 0 ? r[1] : r[2]) * Math.cos(th) * loose, y0 + Math.sin(th) * r[0] * loose - (L.hd ? side * 0.014 * smooth(sz - 0.09, sz, z) : 0), z];
      o.c = [0, y0, z];
    }, function (u, v, p) {
      var th = u * Math.PI * 2, z = p[2], c, m, isSkin = false;
      var w = smooth(ez + 0.045, ez - 0.045, z), b1 = ba, b2 = bf;
      if (z > sz - 0.02) { b1 = ba; b2 = 1; w = smooth(sz - 0.02, sz + 0.06, z) * 0.9; }
      if (z > slv) { var tp = topAt(L, pal, 'arm', th, 0.5, p, side); c = tp[0]; m = tp[1]; } else { c = pal.skin; m = M.SKIN; isSkin = true; }
      if (!isSkin && Math.abs(z - slv) < 0.012) c = (L.stripes2 ? L.stripes2[0] : shc(c, 0.8));   // puño de la manga
      if (L.gloves && z < wz + 0.05) { c = colOf(L.gloves, [40, 40, 44]); m = M.LEATHER; isSkin = false; }
      var ao = 1 - 0.25 * smooth(0.6, 1, -Math.sin(th) * side) * smooth(sz - 0.15, sz - 0.02, z);   // axila
      var wt = weather(L, pal, c, m, p, isSkin);
      return [shc(wt[0], ao), wt[1], b1, b2, w];
    });
    hand(G, L, d, pal, side, bf, wz);
  }
  function hand(G, L, d, pal, side, bone, wz) {
    if (L.hd && API.hd && API.hd.hand) { API.hd.hand(G, L, d, pal, side, bone, wz); return; }   // js/cine/pelicula-cuerpos.js: mano con dedos
    var y0 = side * d.shY, hl = d.hand, c = L.gloves ? colOf(L.gloves, [40, 40, 44]) : pal.skin, m = L.gloves ? M.LEATHER : M.SKIN;
    var at = function (u, v, p) { var cc = c; if (v > 0.55 && !L.gloves) cc = shc(c, 0.97 + 0.05 * Math.cos(v * 40)); return [cc, m, bone, 0, 0]; };
    // la mano: muñeca → palma → nudillos → dedos juntos, curvados hacia adentro (relajada), la palma mirando al muslo
    var rows = [[0, 0.028, 0.02], [0.18, 0.04, 0.022], [0.45, 0.046, 0.022], [0.6, 0.046, 0.019], [0.82, 0.042, 0.016], [0.96, 0.034, 0.013], [1, 0.0, 0.0]];
    var pr = profile(rows), z0 = wz + 0.004;
    surf(G, 14, 14, function (u, v, o) {
      var th = u * Math.PI * 2, t = v, r = pr(t), cur = t > 0.55 ? (t - 0.55) * (t - 0.55) * 0.12 : 0;
      var x = Math.cos(th) * r[0] * 0.5 + cur + 0.004, y = Math.sin(th) * r[1], z = z0 - t * hl;
      if (t >= 0.999) { x = cur + 0.004; y = 0; }
      o.p = [x, y0 - side * 0.006 + y * side, z]; o.c = [cur + 0.004, y0 - side * 0.006, z + 0.01];
    }, at);
    // pulgar
    var tb = [0.026, y0 - side * 0.016, wz - hl * 0.3];
    ellipsoid(G, 8, 6, tb, [0.011, 0.011, 0.03], function () { return [c, m, bone, 0, 0]; }, function (q) { var a = 0.45; return [q[0] * Math.cos(a) - q[2] * Math.sin(a) * 0.6, q[1], q[2] * Math.cos(a) + q[0] * Math.sin(a)]; });
  }

  /* ---------------- cabeza, cara, pelo, sombreros ---------------- */
  function headRows(d) {
    // z desde la barbilla (m, para hk = 1), media anchura, adelante, atrás
    return [
      [0.000, 0.016, 0.046, 0.0],
      [0.010, 0.034, 0.072, 0.012],
      [0.030, 0.050, 0.083, 0.040],
      [0.055, 0.060, 0.088, 0.068],
      [0.080, 0.066, 0.094, 0.088],
      [0.105, 0.070, 0.098, 0.099],
      [0.130, 0.074, 0.098, 0.105],
      [0.155, 0.077, 0.095, 0.108],
      [0.180, 0.077, 0.090, 0.106],
      [0.200, 0.071, 0.080, 0.096],
      [0.216, 0.058, 0.062, 0.078],
      [0.226, 0.036, 0.040, 0.050],
      [0.232, 0.000, 0.000, 0.000]
    ];
  }
  function head(G, L, d, pal) {
    if (L.hd && API.hd && API.hd.head) { API.hd.head(G, L, d, pal, { hair: hair, hat: hat, headRows: headRows, sect: sect, weather: weather }); return; }   // js/cine/pelicula-cuerpos.js: cara de cine
    var hk = d.hk, ch = d.chin, cx = 0.008, rows = headRows(d), pr = profile(rows), top = 0.232;
    var hp = function (th, rz, out) {   // punto de la superficie de la cabeza (sin escalar), rz en m desde la barbilla
      var r = pr(clamp(rz, 0, top)), q = sect(th, r[0], r[1], r[2], 2.15);
      // la cara más plana adelante, las mejillas
      if (Math.cos(th) > 0.55 && rz > 0.04 && rz < 0.2) q[0] *= 1 - 0.035 * Math.cos(th);
      return [cx + q[0], q[1], rz];
    };
    var H = function (p) { return [p[0] * hk, p[1] * hk, ch + p[2] * hk]; };
    var eyes = L.eyes || 'human', zom = eyes === 'zombie' || eyes === 'blind';
    var hs = (L.hair && L.hair.s) || 'corto', beard = L.mouth === 'beard' || L.beard, must = L.mustache;
    surf(G, Math.round(30 * P.seg), Math.round(26 * P.seg), function (u, v, o) {
      var th = u * Math.PI * 2, rz = v * top, s0 = hp(th, rz);
      if (v <= 0.001) s0 = [cx + 0.02, 0, 0];
      o.p = H(s0); o.c = H([cx, 0, Math.min(0.15, Math.max(0.06, rz))]);
    }, function (u, v, p, n) {
      var th = u * Math.PI * 2, rz = (p[2] - ch) / hk, c = pal.skin, m = M.SKIN, fr = Math.cos(th), sd = Math.sin(th);
      // labios
      if (fr > 0.82 && rz > 0.066 && rz < 0.086) { c = pal.lip; if (Math.abs(rz - 0.077) < 0.0035) c = shc(pal.lip, 0.55); }
      if ((L.mouth === 'slack' || L.mouth === 'wide') && fr > 0.9 && Math.abs(rz - 0.074) < (L.mouth === 'wide' ? 0.012 : 0.007) && Math.abs(sd) < 0.2) { c = [30, 14, 16]; m = M.WET; }
      if (L.mouth === 'smile' && fr > 0.86 && Math.abs(rz - 0.074 - sd * sd * 0.03) < 0.0035) c = shc(pal.lip, 0.5);
      // mejillas, nariz y orejas un poco más rojas; ojeras (zombies: hundidas y oscuras)
      if (fr > 0.6 && Math.abs(sd) > 0.35 && rz > 0.09 && rz < 0.13 && !L.rot) c = mixc(c, [200, 110, 100], 0.1);
      if (fr > 0.7 && Math.abs(sd) > 0.12 && Math.abs(sd) < 0.55 && rz > 0.135 && rz < 0.165) c = shc(c, zom || L.rot ? 0.55 : 0.88);
      if (beard && rz < 0.095 && fr > -0.2) { c = pal.hair; m = M.HAIR; if (fr > 0.9 && Math.abs(rz - 0.077) < 0.009) c = pal.lip; }
      if (must && fr > 0.85 && rz > 0.084 && rz < 0.097) { c = pal.hair; m = M.HAIR; }
      if (L.faceBlood && fbm(p[0] * 30, p[1] * 30, p[2] * 30) > 0.58) { c = pal.blood; m = M.WET; }
      if (hs === 'calvo' || hs === 'cana' && false) { /* nada */ }
      // oclusión bajo la quijada
      if (rz < 0.03) c = shc(c, 0.8 + rz * 6);
      var wt = weather(L, pal, c, m, p, true);
      return [wt[0], wt[1] === M.WET ? M.WET : m, 2, 0, 0];
    });
    // ojos: globo con brillo + iris
    var eyeR = 0.0125 * P.eyeK, ez = 0.152, ey = 0.032;
    [1, -1].forEach(function (s) {
      var sp = hp(0.33 * s, ez), ec = H([sp[0] - eyeR * 0.75, s * ey, ez]);
      var white = zom ? (eyes === 'blind' ? [214, 220, 214] : [214, 206, 150]) : [236, 232, 224];
      var eyesShade = eyes === 'shades';
      ellipsoid(G, 10, 8, ec, [eyeR * hk, eyeR * hk, eyeR * hk], function (u, v, p) {
        var dx = (p[0] - ec[0]) / (eyeR * hk), c = eyesShade ? [16, 16, 20] : white;
        if (!zom && !eyesShade && dx > 0.6) c = dx > 0.86 ? [16, 12, 12] : (L.eyeC ? colOf(L.eyeC, [70, 46, 30]) : [74, 48, 30]);
        if (eyes === 'zombie' && dx > 0.9) c = [140, 30, 24];
        return [c, M.GLOSS, 2, 0, 0];
      });
      // párpado de arriba (piel) y ceja
      ellipsoid(G, 10, 5, [ec[0] - 0.002 * hk, ec[1], ec[2] + eyeR * 0.55 * hk], [eyeR * 1.15 * hk, eyeR * 1.25 * hk, eyeR * 0.5 * hk], function () { return [shc(pal.skin, 0.92), M.SKIN, 2, 0, 0]; });
      var bp = hp(0.34 * s, 0.177);
      ellipsoid(G, 8, 4, H([bp[0] - 0.003, s * 0.033, 0.177]), [0.009 * hk, 0.02 * hk, 0.0045 * hk], function () { return [shc(pal.hair, 0.9), M.HAIR, 2, 0, 0]; },
        function (q) { var a = s * 0.12; return [q[0], q[1] * Math.cos(a) - q[2] * Math.sin(a), q[2] * Math.cos(a) + q[1] * Math.sin(a)]; });
      if (eyesShade) ellipsoid(G, 10, 4, H([sp[0] + 0.004, s * ey, ez]), [0.006 * hk, 0.024 * hk, 0.014 * hk], function () { return [[12, 12, 16], M.GLOSS, 2, 0, 0]; });
      // oreja
      var er = hp(Math.PI / 2 * s, 0.14);
      ellipsoid(G, 10, 6, H([er[0] - 0.012, er[1] + s * 0.004, 0.142]), [0.016 * hk, 0.009 * hk, 0.03 * hk], function (u, v, p) { return [mixc(pal.skin, [190, 100, 90], L.rot ? 0 : 0.08), M.SKIN, 2, 0, 0]; },
        function (q) { var a = -0.2; return [q[0] * Math.cos(a) - q[1] * Math.sin(a) * s, q[1] * Math.cos(a) + q[0] * Math.sin(a) * s, q[2]]; });
    });
    // nariz: puente, punta y aletas
    var nb = hp(0, 0.152), tip = hp(0, 0.112);
    surf(G, 10, 8, function (u, v, o) {
      var th = u * Math.PI * 2, rz = mix(0.158, 0.106, v), k = Math.sin(v * Math.PI * 0.95 + 0.08), base = hp(0, rz)[0] - 0.006;
      var out = 0.004 + 0.02 * Math.pow(v, 1.4), wdt = (0.007 + 0.011 * Math.pow(v, 2)) * (v > 0.9 ? (1 - v) * 10 * 0.6 + 0.4 : 1);
      var c = Math.cos(th), s = Math.sin(th);
      o.p = H([base + Math.max(0, c) * out * k + 0.001, s * wdt, rz + (c < 0 ? 0 : 0)]); o.c = H([base - 0.01, 0, rz]);
    }, function (u, v, p) { return [mixc(pal.skin, [200, 112, 100], L.rot ? 0 : 0.07), M.SKIN, 2, 0, 0]; });
    var hres = { hp: hp, H: H, top: top };
    hair(G, L, d, pal, hres);
    hat(G, L, d, pal, hres);
  }
  function hair(G, L, d, pal, R) {
    var hs = (L.hair && L.hair.s) || 'corto';
    if (hs === 'calvo') return;
    var c = pal.hair, hk = d.hk, top = R.top;
    if (hs === 'cana') c = [196, 192, 186];
    var th0 = { corto: 0.01, largo: 0.016, grena: 0.02, afro: 0.05, cana: 0.008, moño: 0.009, rulos: 0.022, trenzas: 0.01, alex: 0.022 }[hs] || 0.012;
    var hatOn = L.hat && L.hat.k && !/vincha|tiara|aureola/.test(L.hat.k);
    var long = hs === 'largo' || hs === 'trenzas' || hs === 'grena' && false;
    function cut(th) {   // altura del borde del pelo (m desde la barbilla)
      var f = Math.cos(th), base = 0.128 + 0.062 * f;
      if (hs === 'alex' || hs === 'grena') base = 0.128 + 0.06 * f - (L.hd ? -0.004 : 0.02) * smooth(0.4, 1, f) + (L.hd ? 0.002 : 0.007) * Math.sin(th * 11) - 0.016 * smooth(-0.1, -0.9, f);   // flequillo desordenado, cubre la nuca
      if (long && f < 0.2) base = mix(base, -0.13, smooth(0.2, -0.6, f));
      return base;
    }
    var bump = hs === 'rulos' || hs === 'afro' ? 1 : (hs === 'grena' || hs === 'alex' ? 0.5 : 0.15);
    surf(G, Math.round(30 * P.seg), Math.round(16 * P.seg), function (u, v, o) {
      var th = u * Math.PI * 2, z0 = cut(th), vv = Math.pow(v, 0.85), rz = mix(z0, top, vv), t = th0;
      var nz = vnoise(Math.cos(th) * 6 + 7, Math.sin(th) * 6, rz * 50) - 0.5;
      t += nz * bump * 0.012 + (hs === 'afro' ? 0.02 * Math.sin(vv * Math.PI) : 0);
      if (v < 0.08) t *= 0.25 + v / 0.08 * 0.75;   // se afina en el borde
      var below = rz < 0, s0;
      if (below) { var sb = R.hp(th, 0.0); var k = 1 + (0 - rz) * 1.2; s0 = [sb[0] * 0.9 * k - 0.02, sb[1] * 1.15 * k, rz]; }
      else s0 = R.hp(th, Math.min(rz, top - 0.001));
      var cx = 0.008, r = Math.hypot(s0[0] - cx, s0[1]) || 0.001, up = smooth(0.17, top, rz);
      var sc = (r + t * (1 - up * 0.6)) / r, p = [cx + (s0[0] - cx) * sc, s0[1] * sc, s0[2] + t * up * 1.1];
      if (v >= 0.999) p = [cx, 0, top + t];
      o.p = R.H(p); o.c = R.H([cx, 0, below ? rz : 0.12]);
    }, function (u, v, p) {
      var n = vnoise(p[0] * 300, p[1] * 300, p[2] * 90);
      var cc = shc(c, 0.82 + n * 0.3);
      if (v < 0.1) cc = shc(cc, 0.85);
      return [cc, M.HAIR, 2, 0, 0];
    });
    if (hs === 'moño') ellipsoid(G, 12, 8, R.H([-0.09, 0, 0.2]), [0.04 * hk, 0.045 * hk, 0.04 * hk], function () { return [c, M.HAIR, 2, 0, 0]; });
    if (hs === 'trenzas') [1, -1].forEach(function (s) {
      for (var k = 0; k < 6; k++) ellipsoid(G, 8, 5, R.H([-0.05, s * 0.07, 0.06 - k * 0.035]), [0.02 * hk, 0.02 * hk, 0.022 * hk], function () { return [shc(c, 0.9 + (k % 2) * 0.12), M.HAIR, k < 2 ? 2 : 1, 0, 0]; });
    });
  }
  function hat(G, L, d, pal, R) {
    if (!L.hat || !L.hat.k) return;
    var k = L.hat.k, c = colOf(L.hat.c, [180, 40, 40]), band = colOf(L.hat.band, null), hk = d.hk, top = R.top;
    var dome = function (cutZ, th, colf, lift) {
      surf(G, 28, 10, function (u, v, o) {
        var a = u * Math.PI * 2, rz = mix(cutZ, top, Math.pow(v, 0.8)), s0 = R.hp(a, Math.min(rz, top - 0.001)), cx = 0.008, r = Math.hypot(s0[0] - cx, s0[1]) || 0.001, up = smooth(0.16, top, rz);
        var sc = (r + th) / r, p = [cx + (s0[0] - cx) * sc, s0[1] * sc, s0[2] + th * up + (lift || 0) * up];
        if (v >= 0.999) p = [cx, 0, top + th + (lift || 0)];
        o.p = R.H(p); o.c = R.H([cx, 0, 0.12]);
      }, function (u, v, p) { return [colf ? colf(u, v, p) : c, M.CLOTH, 2, 0, 0]; });
    };
    var brim = function (z, r0, r1, col, fwd, droop) {
      surf(G, 32, 3, function (u, v, o) {
        var a = u * Math.PI * 2, r = mix(r0, r1, v), x = Math.cos(a) * r + (fwd || 0) * v, y = Math.sin(a) * r * 0.92;
        o.p = R.H([0.008 + x, y, z - (droop || 0) * v * v]); o.c = R.H([0.008, 0, z - 0.2]);
      }, function () { return [col, M.CLOTH, 2, 0, 0]; }, false);
    };
    if (k === 'gorra') {
      dome(0.17, 0.014, function (u, v) { return band && v < 0.15 ? band : (Math.floor(u * 6) % 2 && v > 0.3 ? shc(c, 0.94) : c); });
      // visera: media luna curva que baja hacia adelante, con canto y forro (de frente se ve; plana era un filo y la gorra parecía un casquete)
      [1, -1].forEach(function (f) {
        surf(G, 20, 6, function (u, v, o) {
          var a = (f > 0 ? u - 0.5 : 0.5 - u) * Math.PI * 0.92, r = mix(0.055, 0.178, v), sa = Math.sin(a), z = 0.186 - 0.040 * v - 0.030 * sa * sa * v + (f > 0 ? 0.0035 : -0.0035) * (1 - 0.7 * v * v);
          o.p = R.H([0.026 + Math.cos(a) * r * 0.84, sa * r * 0.56, z]); o.n = [0.30 * f, sa * 0.35 * f, 0.9 * f];
        }, function (u, v) { return [f > 0 ? shc(c, v > 0.9 ? 0.74 : 0.92) : shc(c, 0.5), M.CLOTH, 2, 0, 0]; }, true);
      });
    } else if (/sombrero|chupalla|paja|copa/.test(k)) {
      var straw = k === 'chupalla' || k === 'paja';
      var colf = function (u, v, p) { return straw ? shc(c, 0.9 + 0.2 * vnoise(p[0] * 400, p[1] * 400, p[2] * 400)) : c; };
      dome(0.165, 0.016, function (u, v, p) { return band && v < 0.25 ? band : colf(u, v, p); }, k === 'copa' ? 0.12 : 0.05);
      brim(0.168, 0.08, k === 'copa' ? 0.12 : 0.17, straw ? shc(c, 0.95) : c, 0, k === 'copa' ? 0 : 0.012);
      brim(0.166, 0.08, k === 'copa' ? 0.12 : 0.17, shc(c, 0.7), 0, k === 'copa' ? 0 : 0.012);
    } else if (k === 'casco') {
      dome(0.15, 0.026, null, 0.01);
      brim(0.152, 0.1, 0.13, c, 0.015, 0.004);
    } else if (k === 'toque' || k === 'cofia') {
      dome(0.17, 0.012, null, k === 'toque' ? 0.14 : 0.03);
    } else if (k === 'boina') {
      dome(0.175, 0.016, null, 0.025);
    } else if (k === 'vincha') {
      dome(0.17, 0.006, function (u, v) { return v < 0.25 ? c : pal.hair; });
    } else if (k === 'manto' || k === 'mantoAbierto') { var gap = k === 'manto' ? 0 : 0.72;   // la Tapada (terror.js): el manto cubre la cabeza y la cara y deja ver un solo ojo
      dome(0.172, 0.024, function (u, v, p) { return shc(c, 0.75 + 0.5 * vnoise(p[0] * 260, p[1] * 260, p[2] * 40)); }, 0.012);
      surf(G, 72, 44, function (u, v, o) {   // la tela: de la frente al pecho, por delante y por detrás
        v = 1 - v; var a = gap + u * (Math.PI * 2 - gap * 2), z = v < 0.5 ? mix(0.19, 0.04, v * 2) : mix(0.04, -0.80, v * 2 - 1), s0 = R.hp(a, clamp(z, 0.02, top - 0.02)), r = Math.hypot(s0[0], s0[1]) + 0.022 + 0.13 * smooth(0.02, -0.40, z) + 0.03 * smooth(-0.4, -0.8, z) + 0.008 * Math.sin(a * 9 + z * 14) * smooth(0.12, -0.2, z);
        var f = Math.cos(a), ez = z - 0.128, ey = Math.sin(a) * r + 0.034, hole = f > 0.4 ? smooth(1.0, 0.55, Math.hypot(ez / 0.028, ey / 0.038)) : 0;
        r -= hole * 0.085; r = Math.max(r, 0.03);
        o.p = R.H([0.008 + Math.cos(a) * r * (z < 0 ? 0.92 : 1), Math.sin(a) * r * (z < 0 ? 1.18 : 1), z]); o.c = R.H([0.008, 0, z - 0.05]);
      }, function (u, v, p) { v = 1 - v; var w = clamp((v - 0.53) / 0.08, 0, 1); return [shc(c, 0.7 + 0.55 * vnoise(p[0] * 220, p[1] * 220, p[2] * 30)), M.CLOTH, 2, 1, w]; }, gap > 0);
    } else if (k === 'capucha') {
      dome(0.06, 0.03, null, 0.01);
    } else if (k === 'tiara' || k === 'corona' || k === 'aureola') {
      brim(0.205, 0.07, 0.08, [230, 196, 70], 0, -0.02);
    } else {   // gorro, chullo y lo demás
      dome(0.16, 0.016, function (u, v, p) { return Math.floor(p[2] * 400) % 2 && k === 'chullo' ? shc(c, 0.75) : c; }, 0.02);
    }
  }

  /* ---------------- accesorios del cuerpo ---------------- */
  function backpack(G, L, d, pal, c) {
    var z0 = d.hip + (1.12 - 0.92) * d.tK, z1 = d.hip + (1.42 - 0.92) * d.tK, cz = (z0 + z1) / 2;
    ellipsoid(G, 14, 10, [-0.15, 0, cz], [0.07, 0.15, (z1 - z0) / 2], function (u, v, p) { var cc = c; if (Math.abs(p[2] - cz) < 0.01) cc = shc(c, 0.7); return [weather(L, pal, cc, M.CLOTH, p, false)[0], M.CLOTH, 1, 0, 0]; },
      function (q) { return [q[0] * (q[0] < 0 ? 1 : 0.4), q[1], q[2]]; });
  }

  /* ---------------- guitarra lisa (la de Alexander) ----------------
     Origen en el agarre (el mástil cerca del clavijero), la caja hacia −Z, la tapa mira a +X (como guitarMesh de modelos3d.js), en px. */
  function guitar(wood, dmg) {
    var G = new Geo(), wd = shc(wood, 0.62), fb = [44, 30, 22], hd = [58, 42, 30], tape = [203, 191, 152];
    var bodyW = profile([[-18.8, 0.0], [-18.5, 2.2], [-17.6, 3.3], [-16.2, 3.6], [-14.6, 3.1], [-13.2, 2.2], [-12.2, 2.3], [-10.8, 2.7], [-9.8, 2.2], [-9.3, 1.0], [-9.15, 0.0]]);
    surf(G, 26, 30, function (u, v, o) {
      var th = u * Math.PI * 2, z = mix(-18.8, -9.15, v), w = bodyW(z)[0], k = clamp(w / 1.2, 0, 1), c = Math.cos(th), sn = Math.sin(th);
      o.p = [sgp(c, 0.45) * 0.95 * Math.sqrt(k), sgp(sn, 0.9) * w, z]; o.c = [0, 0, z];
    }, function (u, v, p, n) {
      var c = wood, m = M.LEATHER, top = p[0] > 0.85;
      if (!top) c = wd;
      if (top) {
        var hz = p[2] + 12.4, hy = p[1];
        if (hz * hz / 1.0 + hy * hy / 0.9 < 1) c = [26, 18, 14];
        else if (hz * hz / 1.5 + hy * hy / 1.4 < 1) c = [222, 200, 150];
        if (Math.abs(p[2] + 16.2) < 0.32 && Math.abs(p[1]) < 1.5) c = fb;
        if (Math.abs(p[1]) < 0.55 && p[2] > -16.2 && Math.abs(p[1] * 4 - Math.round(p[1] * 4)) < 0.12) c = [220, 220, 210];   // cuerdas
        if (dmg >= 1 && Math.abs(p[2] + 15.2) < 0.5 && p[1] > 1.2) c = tape;
        if (dmg >= 2 && Math.abs(p[2] + 12.6) < 0.4 && p[1] < -1.0) c = tape;
      }
      if (Math.abs(Math.abs(p[0]) - 0.82) < 0.08) c = shc(wood, 0.45);   // filete
      return [c, m, 0, 0, 0];
    });
    // mástil (en D), diapasón con trastes, clavijero con clavijas
    surf(G, 12, 16, function (u, v, o) {
      var th = u * Math.PI * 2, z = mix(-9.6, 0.4, v), w = mix(0.75, 0.6, v), c = Math.cos(th), sn = Math.sin(th);
      o.p = [c > 0 ? c * 0.35 + 0.55 : c * 0.5 + 0.55, sgp(sn, 0.6) * w, z]; o.c = [0.5, 0, z];
    }, function (u, v, p) { var top = p[0] > 0.8, c = top ? fb : wd; if (top && Math.abs(((p[2] + 9.6) * 1.15) % 1.3) < 0.08) c = [190, 190, 180]; if (top && Math.abs(p[1]) < 0.45 && Math.abs(p[1] * 4 - Math.round(p[1] * 4)) < 0.1) c = [225, 225, 215]; return [c, M.LEATHER, 0, 0, 0]; });
    surf(G, 12, 8, function (u, v, o) {
      var th = u * Math.PI * 2, z = mix(0.2, 3.4, v), k = v > 0.9 ? Math.sqrt((1 - v) / 0.1) : 1, c = Math.cos(th), sn = Math.sin(th);
      o.p = [0.4 + sgp(c, 0.5) * 0.4 * Math.max(0.2, k), sgp(sn, 0.4) * 1.1 * Math.max(0.15, k), z]; o.c = [0.4, 0, z];
    }, function () { return [hd, M.LEATHER, 0, 0, 0]; });
    [0.9, 1.8, 2.7].forEach(function (z) { [-1, 1].forEach(function (sd) { ellipsoid(G, 6, 4, [0.4, sd * 1.45, z], [0.28, 0.4, 0.28], function () { return [[200, 200, 190], M.METAL, 0, 0, 0]; }); }); });
    return G.done();
  }

  /* ---------------- ANIMALES LISOS (mismos huesos y pivotes que quadMesh / birdMesh de modelos3d.js, en px) ----------------
     Perro y gato: 0 cuerpo (origen abajo al centro, x adelante), 1 cabeza (pivote en (L/2 − 0.5, 0, Hb − 1)), 2 cola (pivote en
     (−L/2, 0, Hb − 1)), 3–6 patas DD DI TD TI (pivote en (±(L/2 − 1), ±(W/2 − 0.8), 0.5), hacia −Z). Mallas en el espacio de cada hueso. */
  function quadSmooth(fur, dark, o) {
    var G = new Geo(), L = o.L, W = o.W, Hb = o.Hb, legH = o.legH, cat = !!o.cat, belly = mixc(fur, [235, 225, 205], 0.35);
    function furAt(p, n, base) { var c = shc(base || fur, 0.9 + 0.2 * vnoise(p[0] * 2.2, p[1] * 2.2, p[2] * 2.2)); if (n && n[2] < -0.4) c = mixc(c, belly, 0.6); return c; }
    // cuerpo: de la grupa al pecho
    var rows = cat ? [[0, 0.3, 0.35, 0.55], [0.15, 0.44, 0.44, 0.55], [0.5, 0.4, 0.38, 0.58], [0.8, 0.46, 0.47, 0.52], [0.95, 0.38, 0.4, 0.58], [1, 0.0, 0.0, 0.6]]
      : [[0, 0.3, 0.32, 0.6], [0.12, 0.46, 0.44, 0.6], [0.45, 0.4, 0.36, 0.66], [0.75, 0.48, 0.56, 0.52], [0.93, 0.42, 0.46, 0.6], [1, 0.0, 0.0, 0.64]];
    var pr = profile(rows);
    surf(G, 18, 18, function (u, v, oo) {
      var th = u * Math.PI * 2, r = pr(v), x = mix(-L / 2 - 0.4, L / 2 + 0.3, v), k = v < 0.06 ? Math.sin(v / 0.06 * Math.PI / 2) : 1;
      oo.p = [x, Math.sin(th) * r[0] * W * 1.05 * k, r[2] * Hb + Math.cos(th) * r[1] * Hb * k]; oo.c = [x, 0, r[2] * Hb];
    }, function (u, v, p, n) { var c = furAt(p, n); if (o.spots && vnoise(p[0] * 0.5 + 3, p[1] * 0.5, p[2] * 0.5) > 0.6) c = dark; if (n[2] > 0.5 && !cat && o.saddle) c = mixc(c, dark, 0.5); return [c, M.CLOTH, 0, 0, 0]; });
    // cuello + cabeza (hueso 1): cráneo, hocico, nariz, ojos, orejas
    var hW = o.hW, hH = o.hH, hL = o.hL, sn = o.snout;
    surf(G, 12, 6, function (u, v, oo) {   // cuello: del pecho (en el espacio de la cabeza) a la nuca
      var th = u * Math.PI * 2, x = mix(-1.6, 0.8, v), z = mix(-1.4, hH * 0.45, v), r = mix(hW * 0.48, hW * 0.42, v);
      oo.p = [x + Math.cos(th) * r * 0.7, Math.sin(th) * r, z + Math.cos(th) * r * 0.5]; oo.c = [x, 0, z];
    }, function (u, v, p, n) { return [furAt(p, n), M.CLOTH, 1, 0, 0]; });
    ellipsoid(G, 16, 12, [hL * 0.5, 0, hH * 0.55], [hL * 0.62, hW * 0.5, hH * 0.5], function (u, v, p, n) { return [furAt(p, n), M.CLOTH, 1, 0, 0]; });
    surf(G, 12, 8, function (u, v, oo) {   // hocico
      var th = u * Math.PI * 2, x = mix(hL * 0.55, hL + sn, v), r = mix(hW * 0.34, hW * (cat ? 0.2 : 0.22), v), rz = mix(hH * 0.3, hH * 0.2, v);
      if (v > 0.92) { var kk = Math.sqrt((1 - v) / 0.08); r *= kk; rz *= kk; }
      oo.p = [x, Math.sin(th) * r, hH * 0.32 + Math.cos(th) * rz]; oo.c = [x, 0, hH * 0.32];
    }, function (u, v, p, n) { var c = furAt(p, n, mixc(fur, belly, 0.3)); if (!cat && n[2] < -0.5 && v > 0.4) c = [60, 34, 34]; return [c, M.CLOTH, 1, 0, 0]; });
    ellipsoid(G, 8, 6, [hL + sn - 0.1, 0, hH * 0.42], [0.4, cat ? 0.3 : 0.55, cat ? 0.25 : 0.38], function () { return [[30, 24, 24], M.WET, 1, 0, 0]; });
    [-1, 1].forEach(function (s) {
      ellipsoid(G, 8, 6, [hL * 0.92, s * hW * 0.28, hH * 0.72], [0.32, 0.32, 0.32], function () { return [cat ? [150, 160, 60] : [26, 20, 18], M.GLOSS, 1, 0, 0]; });
      if (cat) surf(G, 3, 4, function (u, v, oo) { var a = u * Math.PI * 2, r = 1.0 * (1 - v); oo.p = [hL * 0.35 + Math.cos(a) * r * 0.5, s * (hW * 0.34 + Math.sin(a) * r * 0.45), hH * 0.95 + v * 2.0]; oo.c = [hL * 0.35, s * hW * 0.34, hH]; }, function () { return [dark, M.CLOTH, 1, 0, 0]; });
      else ellipsoid(G, 8, 6, [hL * 0.2, s * hW * 0.5, hH * 0.62], [0.9, 0.3, 1.5], function () { return [dark, M.CLOTH, 1, 0, 0]; }, function (q) { var a = s * 0.35; return [q[0], q[1] * Math.cos(a) - q[2] * Math.sin(a), q[2] * Math.cos(a) + q[1] * Math.sin(a) - 0.6]; });
    });
    // cola (hueso 2), curvada hacia arriba
    var tl = o.tail;
    surf(G, 8, 10, function (u, v, oo) {
      var th = u * Math.PI * 2, x = -v * tl, z = v * tl * (cat ? 0.9 : 0.5) + v * v * tl * 0.15, r = mix(cat ? 0.5 : 0.75, 0.2, v) * (v > 0.95 ? 0.5 : 1);
      oo.p = [x, Math.sin(th) * r, z + Math.cos(th) * r]; oo.c = [x, 0, z];
    }, function (u, v, p, n) { return [v > 0.7 && cat ? dark : furAt(p, n, cat ? fur : mixc(fur, dark, 0.3)), M.CLOTH, 2, 0, 0]; });
    // patas
    for (var b = 3; b <= 6; b++) (function (b) {
      var front = b <= 4, rr = front ? 0.95 : 1.15;
      surf(G, 10, 10, function (u, v, oo) {
        var th = u * Math.PI * 2, z = -v * legH, r = mix(rr * (cat ? 0.75 : 1), 0.42, Math.pow(v, 0.7)) * (cat ? 0.85 : 1), x = front ? 0 : Math.sin(v * Math.PI) * -0.6;
        if (v < 0.05) r *= 0.6 + v * 8;
        oo.p = [x + Math.cos(th) * r, Math.sin(th) * r * 0.85, z]; oo.c = [x, 0, z];
      }, function (u, v, p, n) { return [furAt(p, n, front ? fur : shc(fur, 0.92)), M.CLOTH, b, 0, 0]; });
      ellipsoid(G, 8, 6, [0.35, 0, -legH + 0.25], [0.7, 0.5, 0.35], function (u, v, p, n) { return [shc(fur, 0.85), M.CLOTH, b, 0, 0]; });
    })(b);
    return G.done();
  }
  // ave: 0 cuerpo, 1 ala derecha (pivote (0, 1.6k, 4k), hacia +Y), 2 ala izquierda (hacia −Y)
  function birdSmooth(bodyC, headC, wingC, beak, eye, o) {
    o = o || {};
    var G = new Geo(), k = o.k || 1, span = (o.span || 6) * k;
    ellipsoid(G, 16, 12, [0, 0, 3.2 * k], [3.5 * k, 2.0 * k, 2.2 * k], function (u, v, p, n) { var c = n[2] < -0.3 ? mixc(bodyC, [230, 225, 220], o.pale || 0.2) : bodyC; return [shc(c, 0.92 + 0.12 * vnoise(p[0] * 2, p[1] * 2, p[2] * 2)), M.CLOTH, 0, 0, 0]; },
      function (q) { return [q[0], q[1], q[2] + (q[0] > 0 ? q[0] * 0.25 : 0)]; });
    ellipsoid(G, 14, 10, [2.9 * k, 0, 5.5 * k], [1.5 * k, 1.3 * k, 1.4 * k], function (u, v, p, n) { var c = headC; if (o.irid && n[1] * n[1] > 0.3 && p[2] < 5.2 * k) c = mixc(c, [80, 140, 110], 0.4); return [c, M.CLOTH, 0, 0, 0]; });
    surf(G, 8, 6, function (u, v, oo) { var th = u * Math.PI * 2, x = mix(4.1, 5.6, v) * k, r = mix(0.42, 0.04, v) * k; oo.p = [x, Math.sin(th) * r, 5.3 * k + Math.cos(th) * r * 0.8 - v * 0.25 * k]; oo.c = [x, 0, 5.3 * k]; }, function () { return [beak, M.LEATHER, 0, 0, 0]; });
    [-1, 1].forEach(function (s) { ellipsoid(G, 8, 6, [3.75 * k, s * 0.95 * k, 5.85 * k], [0.32 * k, 0.32 * k, 0.32 * k], function () { return [eye, M.GLOSS, 0, 0, 0]; }); });
    surf(G, 8, 3, function (u, v, oo) { var a = (u - 0.5) * 1.2, r = mix(2.4, 6.2, v) * k; oo.p = [-r * Math.cos(a), r * Math.sin(a) * 0.5, 3.4 * k + 0.25 * k * Math.cos(u * Math.PI * 2) * (1 - v)]; oo.n = [0, 0, 1]; }, function (u, v) { return [v > 0.7 ? shc(wingC, 0.7) : wingC, M.CLOTH, 0, 0, 0]; }, true);
    [[1, 1], [2, -1]].forEach(function (q) {
      var b = q[0], s = q[1];
      surf(G, 10, 10, function (u, v, oo) {   // ala: perfil grueso adelante, plumas largas atrás y en la punta
        var th = u * Math.PI * 2, y = v * span, chord = mix(4.0, 2.2, v) * k * (v > 0.85 ? (1 - v) / 0.15 * 0.6 + 0.4 : 1), th2 = mix(0.35, 0.1, v) * k;
        var x = 1.6 * k - (0.5 - 0.5 * Math.cos(th)) * chord, z = Math.sin(th) * th2 * (Math.cos(th) > 0 ? 1.4 : 0.6);
        oo.p = [x - v * v * 1.2 * k, s * y, z]; oo.c = [1.6 * k - chord * 0.5, s * y, 0];
      }, function (u, v, p) { var tip = 0.5 - 0.5 * Math.cos(u * Math.PI * 2); return [shc(wingC, tip > 0.7 || v > 0.7 ? 0.72 : 1), M.CLOTH, b, 0, 0]; });
    });
    surf(G, 6, 4, function (u, v, oo) { var th = u * Math.PI * 2; oo.p = [0.5 * k + Math.cos(th) * 0.22 * k, 0.8 * k + Math.sin(th) * 0.22 * k, mix(1.4, 0, v) * k]; oo.c = [0.5 * k, 0.8 * k, mix(1.4, 0, v) * k]; }, function () { return [beak, M.LEATHER, 0, 0, 0]; });
    surf(G, 6, 4, function (u, v, oo) { var th = u * Math.PI * 2; oo.p = [0.5 * k + Math.cos(th) * 0.22 * k, -0.8 * k + Math.sin(th) * 0.22 * k, mix(1.4, 0, v) * k]; oo.c = [0.5 * k, -0.8 * k, mix(1.4, 0, v) * k]; }, function () { return [beak, M.LEATHER, 0, 0, 0]; });
    return G.done();
  }

  /* ---------------- armar ---------------- */
  var CACHE = {};
  function build(L, key) {
    if (!L) return null;
    key = key || L.key || JSON.stringify(L).slice(0, 200);
    var GT = ACH.gente3d, gn = GT && !L.hd && ACH.iso3d && ACH.iso3d.rich && ACH.iso3d.rich() ? GT.get(L, key) : null; if (gn) return gn;   // dibujo realista: la persona esculpida, cuando ya está (las películas, hd, usan la suya: 14 huesos y quijada)
    if (CACHE[key] !== undefined) return CACHE[key];
    var t0 = performance.now(), out = null;
    try {
      var d = dims(L), pal = palette(L), G = new Geo();
      var tr = torso(G, L, d, pal);
      if (L.skirt) skirt(G, L, d, pal, tr.waistZ);
      leg(G, L, d, pal, 1); leg(G, L, d, pal, -1);
      arm(G, L, d, pal, 1); arm(G, L, d, pal, -1);
      head(G, L, d, pal);
      if (L.hd && L.extra) L.extra(G, L, d, pal, API.lib);   // lo propio de cada personaje (medallas, banda, audífonos…)
      if (L.backpack) backpack(G, L, d, pal, colOf(L.backpack, [60, 60, 120]));
      if (L.bag) ellipsoid(G, 10, 8, [0.02, d.shY * 0.95, d.hip + 0.02], [0.06, 0.03, 0.07], function (u, v, p) { return [colOf(L.bag, [90, 60, 40]), M.LEATHER, 0, 0, 0]; });
      if (L.fanny) ellipsoid(G, 10, 6, [0.1, 0, d.hip + (1.03 - 0.92) * d.tK], [0.04, 0.09, 0.035], function () { return [colOf(L.fanny, [60, 40, 26]), M.LEATHER, 0, 0, 0]; });
      // a px de mundo
      var s = d.s, v = G.v;
      for (var i = 0; i < v.length; i += FL) { v[i] *= s; v[i + 1] *= s; v[i + 2] *= s; }
      G.min = G.min.map(function (x) { return x * s; }); G.max = G.max.map(function (x) { return x * s; });
      var rig = {
        v2: true, nb: 11, s: s,
        hipZ: d.hip * s, torsoH: (d.neck - d.hip) * s, neckZ: d.neck * s, shY: d.shY * s, shZ: (d.shZ - d.hip) * s, legY: d.legY * s,
        ua: d.ua * s, fa: d.fa * s, hand: d.hand * s, thigh: (d.hip - d.knee) * s, shin: (d.knee - d.ankle) * s,
        armL: (d.ua + d.fa + d.hand * 0.5) * s, H: d.H, headH: (1.75 - d.neck) * s, backX: -0.13 * s, chestX: 0.12 * s, hipW: d.hipW * s
      };
      out = { mesh: G.done({ rig: rig }), rig: rig };
      STATS.built++;
    } catch (e) { STATS.fails++; if (!build.warned) { build.warned = 1; console.warn('[ACHORADO] humanos3d.build', e); } out = null; }
    STATS.ms += performance.now() - t0;
    CACHE[key] = out;
    return out;
  }

  /* ---------------- looks ---------------- */
  // Alexander: los colores del aspecto (aspecto.js), el alto de su sprite
  function alexLook(H) {
    var A = ACH.aspecto, c = A && A.colors ? A.colors() : null;
    var L = { H: H || 28, key: 'alex', eyes: 'human', mouth: 'closed', slv: 'short', legs: 'short', sandal: true, hair: { s: 'alex', c: hex(c ? c.pelo : '#34261f') },
      skin: hex(c ? c.piel : '#a8714c'), top: hex(c ? c.poloA : '#1f2f66'), bot: hex(c ? c.short : '#5d6150'), shoe: hex(c ? c.sandalia : '#5e3f27') };
    L.stripes2 = [hex(c ? c.poloA : '#1f2f66'), hex(c ? c.poloB : '#e6e6e0')];
    if (c && c.poloA && c.poloB && cd(hex(c.poloA), hex(c.poloB)) < 50) L.stripes2 = null;
    L.key = 'alex|' + (c ? [c.piel, c.pelo, c.poloA, c.poloB, c.short, c.sandalia].join(',') : '');
    return L;
  }
  // un look de cuerpos3d.js: se copia (las rampas quedan como están; colOf las entiende)
  function fromC3(L, key) {
    if (!L) return null;
    var o = {}; for (var k in L) o[k] = L[k];
    o.key = 'h|' + (key || L.key || '');
    if (/senora|presidenta|vecina|señora|mujer|novia|charo|doña|tia_|abuela/i.test(o.key) || L.skirt || (L.hair && /^(largo|moño|trenzas)$/.test(L.hair.s) && L.mouth !== 'beard' && !L.beard && !L.mustache)) o.fem = true;
    if (L.legs === 'short' && L.skirt) o.legs = 'long';
    return o;
  }

  var API = ACH.humanos3d = {
    hd: null,   // cabeza y manos de cine (js/cine/pelicula-cuerpos.js), solo para los looks con hd: true
    src: String(HUMANOS),   // gente3d.js lo lleva a su Worker
    P: P, M: M, STATS: STATS, build: build, guitar: guitar, quad: quadSmooth, bird: birdSmooth, alexLook: alexLook, fromC3: fromC3, dims: dims,
    lib: { Geo: Geo, surf: surf, ellipsoid: ellipsoid, profile: profile, vnoise: vnoise, fbm: fbm, shc: shc, mixc: mixc, lumc: lumc, clamp: clamp, mix: mix, smooth: smooth, hash3: hash3, palette: palette, topAt: topAt, colOf: colOf, skirt: skirt, hat: hat, backpack: backpack },   // para paisaje3d.js
    clear: function () { CACHE = {}; },
    stats: function () { var o = {}; for (var k in STATS) o[k] = STATS[k]; o.cached = Object.keys(CACHE).length; return o; }
  };
})();
