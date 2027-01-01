/* ACHORADO v0.14 — js/engine/volumen.js  «Capa B: volumen y sombras horneadas» (contrato juego/V014.md)
 * SOLO DIBUJO: no toca posiciones lógicas, hitboxes, colisiones ni velocidades. Todo se hornea una vez en buildGround (render.js); de esas
 * fachadas y ese suelo salen las paredes y la calle de la primera persona y de la 3D. (Lo de cada cuadro —sombras, filos, nubes, motas—
 * era de la vista desde arriba y se fue con ella.)
 *
 *  Edificios (una vez por lote):  lot(g, res, f, lx, ly)
 *     degradé vertical de fachada (arriba más clara, abajo más oscura), banda de oclusión en la base, borde de azotea con luz
 *     (y labio oscuro debajo), bordes de techo del lado del cielo con luz, reflejo leve en las ventanas que el lote declara (res.lights).
 *  Sombras suaves: buildingShadow() (sin dientes de 2 px, penumbra que se abre lejos del muro), ao() (degradé, no escalones),
 *     softBlit() (sombras SE de props con borde suave).
 *  seaGlints(): el brillo animado del mar de la Costa Verde (costaverde/mundo.js).
 *  API: ACH.volumen = { on(), setOn(b), stats(), P (parámetros) }. ?vol=0 lo apaga; localStorage['ach.vol'] = '0' | '1'.
 */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }

  // ---------------- Parámetros (0 = apagado). Lo horneado se rehace con ACH.render.rebake(). ----------------
  var P = {
    // edificios (horneado)
    faceTop: 0.10,        // luz sobre la parte alta de la fachada
    faceBottom: 0.40,     // oscuro hacia la base de la fachada
    faceAO: 0.40, faceAOpx: 6,   // banda de oclusión al pie de la fachada (alfa, alto en px)
    parapet: 0.34,        // línea de luz en el borde de azotea (donde el techo se vuelve fachada)
    parapetLip: 0.22,     // sombra bajo el labio de la azotea
    roofEdge: 0.16,       // luz en los bordes norte/oeste del techo (lado del cielo); el borde este se oscurece a la mitad
    roofGrad: 0.10,       // el techo se oscurece un poco hacia el sur
    glint: 0.22,          // reflejo diagonal en las ventanas declaradas
    shadowSoft: 1,        // sombra de manzana: 1 = suave (penumbra), 0 = la vieja con dientes
    penumbra: 5,          // px de penumbra al final de la sombra de manzana
    seaGlint: 0.85,       // brillo/reflejo animado del mar de Costa Verde (0 = apagado)
    seaGlintN: 110
  };

  var ON = true;
  try { if (/[?&]vol=0\b/.test(location.search || '')) ON = false; else if (localStorage.getItem('ach.vol') === '0') ON = false; } catch (e) { /* sin almacenamiento */ }

  function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function nightT() { var N = ACH.noche; return N && N.t > 0 ? Math.min(1, N.t) : 0; }

  // =====================================================================================================
  //  EDIFICIOS (horneado)
  // =====================================================================================================
  var bake = null, bakeG = null, bakeMs = 0;
  function bakeBuf(w, h) {
    if (!bake) { bake = mk(Math.max(64, w), Math.max(64, h)); bakeG = bake.getContext('2d'); }
    if (bake.width < w || bake.height < h) { bake.width = Math.max(bake.width, w); bake.height = Math.max(bake.height, h); }
    bakeG.setTransform(1, 0, 0, 1, 0, 0); bakeG.globalAlpha = 1; bakeG.globalCompositeOperation = 'source-over';
    bakeG.imageSmoothingEnabled = false;
    bakeG.clearRect(0, 0, w, h);
    return bakeG;
  }
  function vgrad(g, y0, y1, stops) {
    var gr = g.createLinearGradient(0, y0, 0, y1);
    for (var i = 0; i < stops.length; i++) gr.addColorStop(stops[i][0], stops[i][1]);
    return gr;
  }
  function rgba(r, gg, b, a) { return 'rgba(' + r + ',' + gg + ',' + b + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')'; }

  // Dibuja el lote en g con volumen. Devuelve true si lo dibujó (si no, render.js lo dibuja como siempre).
  function lot(g, res, f, lx, ly) {
    if (!ON || !res || !res.canvas || f.walk) return false;
    var t0 = now(), W = ACH.world, T = W.T, cv = res.canvas, w = cv.width, h = cv.height;
    var face = 0;
    try { face = Math.round((W.effFace ? W.effFace(f, res) : (f.face || 0)) * T); } catch (e) { face = 0; }
    face = Math.max(0, Math.min(h, face));
    var b = bakeBuf(w, h), yf = h - face;     // yf = fila donde el techo se vuelve fachada
    b.drawImage(cv, 0, 0);
    b.globalCompositeOperation = 'source-atop';   // solo sobre los píxeles del lote
    // techo: leve oscurecimiento hacia el sur + bordes del lado del cielo con luz
    if (yf > 2) {
      if (P.roofGrad > 0) { b.fillStyle = vgrad(b, 0, yf, [[0, rgba(255, 255, 255, P.roofGrad * 0.4)], [0.5, 'rgba(0,0,0,0)'], [1, rgba(26, 22, 40, P.roofGrad)]]); b.fillRect(0, 0, w, yf); }
      if (P.roofEdge > 0) {
        b.fillStyle = rgba(240, 244, 250, P.roofEdge); b.fillRect(0, 0, w, 1); b.fillRect(0, 0, 1, yf);
        b.fillStyle = rgba(240, 244, 250, P.roofEdge * 0.45); b.fillRect(0, 1, w, 1);
        b.fillStyle = rgba(26, 22, 40, P.roofEdge * 0.6); b.fillRect(w - 1, 0, 1, yf);
      }
    }
    if (face > 3) {
      // fachada: luz arriba, sombra abajo (cielo panza de burro: luz cenital difusa)
      b.fillStyle = vgrad(b, yf, h, [[0, rgba(255, 250, 240, P.faceTop)], [0.4, 'rgba(0,0,0,0)'], [0.62, 'rgba(0,0,0,0)'], [1, rgba(30, 26, 46, P.faceBottom)]]);
      b.fillRect(0, yf, w, face);
      // oclusión ambiental en la base (donde la fachada toca la vereda)
      if (P.faceAO > 0) { var ah = Math.min(P.faceAOpx, face >> 1); b.fillStyle = vgrad(b, h - ah, h, [[0, 'rgba(20,18,30,0)'], [1, rgba(20, 18, 30, P.faceAO)]]); b.fillRect(0, h - ah, w, ah); }
      // borde de azotea: línea de luz y el labio oscuro justo debajo
      if (yf > 0 && P.parapet > 0) {
        b.fillStyle = rgba(248, 246, 240, P.parapet); b.fillRect(0, yf - 1, w, 1);
        b.fillStyle = rgba(26, 22, 40, P.parapetLip); b.fillRect(0, yf, w, 1);
        b.fillStyle = rgba(26, 22, 40, P.parapetLip * 0.5); b.fillRect(0, yf + 1, w, 1);
      }
      // esquinas: la arista oeste recibe cielo, la este queda en sombra
      b.fillStyle = vgrad(b, yf, h, [[0, rgba(240, 244, 250, 0.10)], [1, 'rgba(240,244,250,0)']]); b.fillRect(0, yf, 1, face);
      b.fillStyle = rgba(26, 22, 40, 0.16); b.fillRect(w - 1, yf, 1, face);
    }
    // ventanas declaradas por el lote: reflejo diagonal del cielo (arriba-izquierda), muy leve
    if (P.glint > 0 && res.lights && res.lights.length) {
      for (var i = 0; i < res.lights.length; i++) {
        var L = res.lights[i]; if (!L.w || !L.h || L.w < 3 || L.h < 3) continue;
        var x0 = Math.round(L.x - L.w / 2), y0 = Math.round(L.y - L.h / 2);
        var gr = b.createLinearGradient(x0, y0, x0 + L.w, y0 + L.h);
        gr.addColorStop(0, rgba(235, 240, 248, P.glint)); gr.addColorStop(0.35, rgba(235, 240, 248, P.glint * 0.25)); gr.addColorStop(0.36, 'rgba(235,240,248,0)'); gr.addColorStop(1, 'rgba(235,240,248,0)');
        b.fillStyle = gr; b.fillRect(x0, y0, L.w, L.h);
        b.fillStyle = rgba(250, 252, 255, P.glint * 0.9); b.fillRect(x0, y0, Math.max(1, L.w >> 2), 1);
      }
    }
    b.globalCompositeOperation = 'source-over';
    g.drawImage(bake, 0, 0, w, h, lx, ly, w, h);
    bakeMs += now() - t0;
    return true;
  }

  // Sombra de la manzana norte sobre su vereda: paralelogramo SE (1 px a la derecha por 2 hacia abajo) con borde antialias y una
  // penumbra que se abre al final (lo más lejos del muro es lo más suave). Reemplaza el diente de 2 px.
  function buildingShadow(g, x0, x1, yb, L, alpha, col) {
    if (!ON || !(P.shadowSoft > 0)) return false;
    var pen = Math.max(1, Math.min(P.penumbra, L >> 1)), y, a;
    g.save(); g.fillStyle = col || '#2a2440';
    for (y = 0; y < L + pen; y++) {
      var sh = y * 0.5, k = y < L - pen ? 1 : Math.max(0, 1 - (y - (L - pen)) / (2 * pen));
      a = alpha * k * (1 - 0.18 * y / Math.max(1, L));   // se aclara un poco al alejarse del muro
      if (a <= 0.004) continue;
      g.globalAlpha = a;
      g.fillRect(x0 + sh, yb + y, x1 - x0, 1);           // x fraccional: borde lateral antialias (sin dientes)
      if (y > L - pen) { g.globalAlpha = a * 0.4; g.fillRect(x0 + sh - 1, yb + y, 1, 1); g.fillRect(x1 + sh, yb + y, 1, 1); }
    }
    g.restore();
    return true;
  }
  // Oclusión ambiental horneada: degradé desde el borde sólido hacia afuera. dir: 'S' (hacia abajo), 'N', 'W', 'E'.
  function ao(g, x, y, w, h, a, dir) {
    var gr;
    if (dir === 'S') gr = g.createLinearGradient(0, y, 0, y + h);
    else if (dir === 'N') gr = g.createLinearGradient(0, y + h, 0, y);
    else if (dir === 'E') gr = g.createLinearGradient(x, 0, x + w, 0);
    else gr = g.createLinearGradient(x + w, 0, x, 0);
    gr.addColorStop(0, rgba(42, 36, 64, a)); gr.addColorStop(0.55, rgba(42, 36, 64, a * 0.4)); gr.addColorStop(1, 'rgba(42,36,64,0)');
    var a0 = g.globalAlpha; g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(x, y, w, h); g.globalAlpha = a0;
  }
  // Sombra SE de un prop (silueta dura de shadowSE): 5 pasadas sub-píxel = borde suave sin filtros (funciona en Safari).
  var SOFT = [[0, 0, 0.36], [0.6, 0, 0.17], [-0.6, 0, 0.17], [0, 0.6, 0.17], [0.5, -0.5, 0.13]];
  function softBlit(g, s, x, y) {
    if (!ON) { g.drawImage(s, x, y); return; }
    var a0 = g.globalAlpha;
    g.imageSmoothingEnabled = true;
    for (var i = 0; i < SOFT.length; i++) { g.globalAlpha = a0 * SOFT[i][2] / 0.36 * 0.42; g.drawImage(s, x + SOFT[i][0], y + SOFT[i][1]); }
    g.imageSmoothingEnabled = false; g.globalAlpha = a0;
  }

  function hash(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
  // --- mar de Costa Verde: destellos que titilan y franjas de brillo que derivan (lo llama mundo.js dentro del recorte de la vista) ---
  function seaGlints(ctx, G, cx, cy, top, w, h) {
    if (!ON || !(P.seaGlint > 0) || top >= h) return;
    var t = G.clock || 0, nt = nightT(), k = P.seaGlint * (1 - 0.75 * nt), i, x, y, a;
    if (k < 0.01) return;
    var a0 = ctx.globalAlpha, op = ctx.globalCompositeOperation, H = h - top, Wg = w + 60;
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = nt > 0.5 ? '#c8d4e0' : '#eef6f0';
    for (i = 0; i < P.seaGlintN; i++) {
      var depth = hash(i, 21);                                        // 0 = horizonte (arriba), 1 = cerca
      y = top + 6 + depth * (H - 8);
      x = ((hash(i, 22) * Wg - cx * (0.75 + 0.2 * depth) + t * (3 + 5 * hash(i, 23))) % Wg + Wg) % Wg - 30;
      var tw = Math.sin(t * (1.6 + 2.2 * hash(i, 24)) + i * 2.1); if (tw <= 0) continue;
      a = k * tw * tw * (0.45 + 0.5 * depth);
      ctx.globalAlpha = Math.min(1, a); ctx.fillRect(Math.round(x), Math.round(y), 2 + Math.round(depth * 3 + hash(i, 25) * 3), 1);
      if (depth > 0.6 && tw > 0.8) { ctx.globalAlpha = Math.min(1, a * 0.5); ctx.fillRect(Math.round(x) + 1, Math.round(y) - 1, 1, 1); }   // chispa en cruz cerca
    }
    // 3 franjas largas de brillo que derivan despacio (reflejo del cielo gris)
    for (i = 0; i < 3; i++) {
      y = top + 10 + ((i * 0.31 + t * 0.012) % 1) * (H - 14);
      x = ((i * 173 - cx * 0.85 + t * 6) % Wg + Wg) % Wg - 30;
      ctx.globalAlpha = k * 0.26 * (0.5 + 0.5 * Math.sin(t * 0.8 + i));
      ctx.fillRect(Math.round(x), Math.round(y), 34 + i * 12, 1);
    }
    ctx.globalAlpha = a0; ctx.globalCompositeOperation = op;
  }

  ACH.volumen = {
    P: P,
    on: function () { return ON; },
    setOn: function (b) {
      b = !!b; if (b === ON) return ON; ON = b;
      try { localStorage.setItem('ach.vol', ON ? '1' : '0'); } catch (e) { /* nada */ }
      bakeMs = 0;
      if (ACH.render && ACH.render.rebake && ACH.world) { try { ACH.render.rebake(); } catch (e2) { console.warn('[ACHORADO] volumen.rebake', e2); } }
      return ON;
    },
    stats: function () { return { on: ON, bakeLotsMs: Math.round(bakeMs) }; },
    // ganchos internos (los llaman render.js y costaverde/mundo.js)
    lot: lot, buildingShadow: buildingShadow, ao: ao, softBlit: softBlit, seaGlints: seaGlints
  };
})();
