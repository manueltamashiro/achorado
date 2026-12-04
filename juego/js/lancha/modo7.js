/* ACHORADO — js/lancha/modo7.js → ACH.lx.modo7 (CHORRILLOS.md §3.2): el mar en perspectiva, «modo 7» como en el Mario Kart de la SNES.
   Sin WebGL: cada fila de la pantalla debajo del horizonte es una recta del plano del mar; se recorre con un paso afín (dos sumas por
   píxel) y se lee la textura del mar de la zona que toca (carril, bajos, mar abierto, rompiente, arena, roca) de una rejilla de zonas.
   Todo en un solo ImageData reusado (480 × 270, o 240 × 135 en máquinas lentas: setQuality(2)) que se pinta en un lienzo aparte y se
   sube ×1 o ×2 sin suavizado al #world. Texturas: 256 × 256, Uint32 (ABGR), 3 niveles «mip» (borrosos) por distancia para que el mar
   lejano no centellee. La niebla del horizonte es una franja degradada encima.
   Cámara: {x, y, a (rumbo: 0 = este, π/2 = norte), h (altura), hz (fila del horizonte, con decimales)}; prep(cam) calcula los vectores.
   API: setTextures(mips), setZones(grid, gw, gh, ox, oy, cell, outWest, outEast), setQuality(q), prep(cam), render(ctx, cam, t),
        project(cam, wx, wy, wz, out) → out {x, y, k (px por unidad), f (distancia hacia adelante)} o null, drawSky(ctx, cam, pano, alt, mix),
        stats() (ms del último cuadro). */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var LX = ACH.lx = ACH.lx || {};
  var W = 480, H = 270;
  var M = LX.modo7 = { W: W, H: H, F: 240, HZ: 100, TS: 2, FMAX: 9000 };

  var q = 1, rw = W, rh = H, seaCv = null, seaCx = null, img = null, buf = null;
  var TEX = null, NZ = 0, PLANE = 65536;                 // TEX[(mip * NZ + zona) * 65536 + v * 256 + u]
  var Z = null, GW = 0, GH = 0, OX = 0, OY = 0, INV = 1 / 8, OUTW = 0, OUTE = 5;
  var fogCv = null, last = 0, avg = 0;

  function mkCanvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  M.setQuality = function (qq) {
    q = qq === 2 ? 2 : 1; rw = W / q; rh = H / q;
    seaCv = mkCanvas(rw, rh);
    try { if (ACH.lienzo && ACH.lienzo.gpu) ACH.lienzo.gpu(seaCv); } catch (e) { /* nada */ }
    seaCx = seaCv.getContext('2d');
    img = seaCx.createImageData(rw, rh);
    buf = new Uint32Array(img.data.buffer);
    return q;
  };
  M.quality = function () { return q; };

  // mips: [ [zona0, zona1, …] (nítido), [...] (borroso), [...] (más borroso) ] — cada una Uint32Array(65536)
  M.setTextures = function (mips) {
    NZ = mips[0].length;
    TEX = new Uint32Array(mips.length * NZ * PLANE);
    for (var m = 0; m < mips.length; m++) for (var z = 0; z < NZ; z++) TEX.set(mips[m][z], (m * NZ + z) * PLANE);
  };
  M.setZones = function (grid, gw, gh, ox, oy, cell, outWest, outEast) {
    Z = grid; GW = gw; GH = gh; OX = ox; OY = oy; INV = 1 / cell; OUTW = outWest | 0; OUTE = outEast == null ? 5 : outEast;
  };
  // zona en un punto del mundo (la misma cuenta que el dibujo; la física la usa para saber dónde está la lancha)
  M.zoneAt = function (wx, wy) {
    var gx = Math.floor((wx - OX) * INV), gy = Math.floor((wy - OY) * INV);
    if (gx < 0) return OUTW; if (gx >= GW) return OUTE;
    if (gy < 0 || gy >= GH) return OUTW;
    return Z[gy * GW + gx];
  };

  M.prep = function (cam) {
    cam.fx = Math.cos(cam.a); cam.fy = Math.sin(cam.a);
    cam.rx = Math.sin(cam.a); cam.ry = -Math.cos(cam.a);
    return cam;
  };

  M.project = function (cam, wx, wy, wz, out) {
    var dx = wx - cam.x, dy = wy - cam.y;
    var f = dx * cam.fx + dy * cam.fy;
    if (f < 6) return null;
    var r = dx * cam.rx + dy * cam.ry, k = M.F / f;
    out.x = W / 2 + r * k; out.y = cam.hz + (cam.h - (wz || 0)) * k; out.k = k; out.f = f;
    return out;
  };

  // el mar: fila por fila
  M.render = function (ctx, cam, t) {
    if (!TEX || !Z) return;
    var t0 = performance.now();
    var F = M.F, TS = M.TS, h = cam.h, hz = cam.hz, fx = cam.fx, fy = cam.fy, rx = cam.rx, ry = cam.ry;
    var cx = cam.x, cy = cam.y;
    var first = Math.max(0, Math.floor(hz / q));
    buf.fill(0, 0, Math.min(rh, first + 1) * rw);
    var waveU = t * 5.5, waveV = t * 2.2;
    for (var y = first; y < rh; y++) {
      var sy = (y + 0.5) * q, dy = sy - hz, o = y * rw;
      if (dy < 0.35) { for (var x0 = 0; x0 < rw; x0++) buf[o + x0] = 0; continue; }
      var f = h * F / dy;
      if (f > M.FMAX) f = M.FMAX;
      var step = f / F * q;                       // unidades del mundo por píxel de esta fila
      var tpp = step * TS;                         // texeles por píxel
      var mip = tpp < 1.7 ? 0 : tpp < 4 ? 1 : 2;
      var wob = Math.sin(t * 1.6 + f * 0.012) * 1.4;
      var px = cx + fx * f, py = cy + fy * f;
      var off = (q * 0.5 - W / 2) / q;            // del centro de la fila al centro del primer píxel, en píxeles internos
      var wx = px + rx * step * off, wy = py + ry * step * off;
      var dxs = rx * step, dys = ry * step;
      var gxs = dxs * INV, gys = dys * INV, gxf = (wx - OX) * INV, gyf = (wy - OY) * INV;
      var us = dxs * TS, vs = dys * TS, uf = wx * TS + waveU + wob, vf = wy * TS + waveV;
      var base = mip * NZ * PLANE;
      for (var x = 0; x < rw; x++) {
        var gx = gxf | 0, gy = gyf | 0, z;
        if (gxf < 0) z = OUTW; else if (gx >= GW) z = OUTE; else if (gyf < 0 || gy >= GH) z = OUTW; else z = Z[gy * GW + gx];
        buf[o + x] = TEX[base + (z << 16) + ((vf & 255) << 8) + (uf & 255)];
        gxf += gxs; gyf += gys; uf += us; vf += vs;
      }
    }
    seaCx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(seaCv, 0, 0, rw, rh, 0, 0, W, H);
    // niebla del horizonte
    if (!fogCv) {
      fogCv = mkCanvas(1, 48); var fc = fogCv.getContext('2d'), g = fc.createLinearGradient(0, 0, 0, 48);
      g.addColorStop(0, 'rgba(196,186,178,0.95)'); g.addColorStop(0.18, 'rgba(176,170,166,0.6)'); g.addColorStop(0.55, 'rgba(150,152,150,0.18)'); g.addColorStop(1, 'rgba(140,146,146,0)');
      fc.fillStyle = g; fc.fillRect(0, 0, 1, 48);
    }
    ctx.drawImage(fogCv, 0, 0, 1, 48, 0, Math.floor(hz) - 1, W, 48);
    last = performance.now() - t0; avg = avg ? avg * 0.95 + last * 0.05 : last;
  };

  // el cielo y el telón del horizonte: pano = lienzo de 1920 de ancho (360°, 480 px = 90°), su borde de abajo en el horizonte
  M.drawSky = function (ctx, cam, pano, alt, mix) {
    var brg = Math.PI / 2 - cam.a;                       // rumbo de brújula (0 = norte, sentido horario)
    var pw = pano.width, ph = pano.height;
    var px = ((brg / (Math.PI * 2)) * pw) % pw; if (px < 0) px += pw;
    var y0 = Math.round(cam.hz) - ph + 1;
    ctx.fillStyle = pano.top || '#8f8b93'; ctx.fillRect(0, 0, W, Math.max(0, y0 + 2));
    function one(img, a) {
      if (!img || a <= 0) return;
      ctx.globalAlpha = a;
      var x = Math.round(W / 2 - px);
      for (var k = -1; k <= 1; k++) { var dx = x + k * pw; if (dx > W || dx + pw < 0) continue; ctx.drawImage(img, dx, y0); }
      ctx.globalAlpha = 1;
    }
    one(pano, 1);
    if (alt && mix > 0) one(alt, mix);
  };

  M.stats = function () { return { ms: Math.round(last * 100) / 100, avg: Math.round(avg * 100) / 100, q: q }; };

  M.setQuality(1);
})();
