/* ACHORADO - js/sprites/luz.js  (v0.4, P1 luz y atmósfera)
 * Dueño: motor (luz). Todo se hornea UNA vez al cargar (ImageData y degradados aquí están permitidos: no es el bucle).
 * Registra ACH.sprites.light:
 *   poste, local, cruz, foco, brasa, alex   focos para el mapa de luz (se suman con 'lighter' sobre el ambiente).
 *                                           4 bandas duras con borde tramado 2×2; .cx/.cy = punto que va sobre la luz.
 *   glow(r, '#rrggbb')                      halo emisivo de 3 bandas (cacheado por r+color).
*/
(function () {
"use strict";
var ACH = window.ACH = window.ACH || {};
var S = ACH.sprites = ACH.sprites || {};

function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function rgb(hex) { var n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
var BAYER = [0, 2, 3, 1];                                  // 2×2 ordenado: (x&1) + 2*(y&1)
function dith(x, y) { return (BAYER[(x & 1) + 2 * (y & 1)] + 0.5) / 4 - 0.5; }   // -0,375 … +0,375

/* Foco en bandas. shape 'ell' = elipse centrada; 'fan' = abanico que nace arriba al centro y se abre hacia abajo.
   col = color que se SUMA al ambiente en la banda central. lv = intensidad de cada banda (de adentro hacia afuera). */
var TH = [0.30, 0.55, 0.78, 1.0], LV = [1, 0.7, 0.44, 0.2];
function pool(w, h, col, shape, lv, spread) {
  var c = mk(w, h), g = c.getContext('2d'), img = g.createImageData(w, h), b = img.data, k = rgb(col);
  lv = lv || LV; spread = spread || 0.07;
  var cx = (w - 1) / 2, cy = shape === 'fan' ? 0 : (h - 1) / 2, rx = w / 2, ry = shape === 'fan' ? h : h / 2;
  for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
    var dx = (x - cx) / rx, dy = (y - cy) / ry, d = Math.sqrt(dx * dx + dy * dy);
    if (shape === 'fan') d = Math.max(d, Math.abs(dx) * 1.15 - dy * 0.25);   // el abanico se cierra contra el muro
    d += dith(x, y) * (1.4 / Math.min(rx, ry));   // v0.4 #6: el tramado ocupa solo ~1 px en el cambio de banda (antes 3-6 px)
    var band = -1;
    for (var i = 0; i < TH.length; i++) if (d < TH[i]) { band = i; break; }
    if (band < 0) continue;
    var o = (y * w + x) * 4, f = lv[band];
    b[o] = Math.round(k[0] * f); b[o + 1] = Math.round(k[1] * f); b[o + 2] = Math.round(k[2] * f); b[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  c.cx = Math.floor(w / 2); c.cy = shape === 'fan' ? 0 : Math.floor(h / 2);
  return c;
}

/* Halo emisivo: 3 bandas (núcleo, medio, borde tramado). */
var glowCache = {};
function glow(r, col) {
  var key = r + col;
  if (glowCache[key]) return glowCache[key];
  var c = pool(r * 2, r * 2, col, 'ell', [1, 0.55, 0.28, 0.1], 0.09);
  glowCache[key] = c; return c;
}

S.light = {
  poste: pool(112, 72, '#9a6c28'),           // sodio: 110×70, cálido
  local: pool(68, 44, '#8c5e2c', 'fan'),     // abanico desde una puerta o persiana abierta
  ventana: pool(40, 28, '#7a5428'),          // halo sobre la fachada alrededor de una luz de local
  cruz: pool(56, 36, '#145f34'),             // verde de botica sobre la vereda
  foco: pool(72, 52, '#56564a'),             // reflector blanco sobre un muro (mural, almacén, escalera)
  brasa: pool(34, 22, '#a04a10'),            // anticuchos
  alex: pool(132, 84, '#2a2824', null, [1, 0.75, 0.5, 0.25]),   // halo suave para que Alexander no se pierda
  glow: glow
};
})();
