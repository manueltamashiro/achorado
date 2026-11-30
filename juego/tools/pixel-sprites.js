// ACHORADO — tools/pixel-sprites.js: genera css/pixel-sprites.css (sprites de la UI pixelada chicha, PIXEL-UI.md).
// Cada sprite es una grilla ASCII (1 carácter = 1 píxel lógico) + una paleta; sale como SVG en data: URI dentro de
// una variable CSS (--px-*). Los marcos se usan con border-image (slice = grosor del borde en píxeles del sprite),
// el resto como background-image. Uso:  node juego/tools/pixel-sprites.js   (reescribe juego/css/pixel-sprites.css)
'use strict';
const fs = require('fs');
const path = require('path');

// ---------- utilidades ----------
function svg(rows, pal) {
  const h = rows.length, w = rows[0].length;
  // tramos horizontales por fila; luego se juntan los tramos idénticos de filas seguidas (mismo x, ancho y color) en un solo rect
  const open = new Map(), rects = [];
  rows.forEach((row, y) => {
    if (row.length !== w) throw new Error('fila ' + y + ' mide ' + row.length + ', se esperaba ' + w + ': ' + row);
    const seen = new Set();
    for (let x = 0; x < w;) {
      const c = row[x];
      let n = 1; while (x + n < w && row[x + n] === c) n++;
      if (c !== '.' && c !== ' ') {
        if (!(c in pal)) throw new Error('color sin paleta: ' + c);
        const key = x + ',' + n + ',' + c, r = open.get(key);
        if (r && r.y + r.h === y) r.h++; else { const nr = { x, y, w: n, h: 1, c }; open.set(key, nr); rects.push(nr); }
        seen.add(key);
      }
      x += n;
    }
  });
  const body = rects.map(r => {
    const [fill, op] = String(pal[r.c]).split('@');
    return `<rect x='${r.x}' y='${r.y}' width='${r.w}' height='${r.h}' fill='${fill}'${op ? ` fill-opacity='${op}'` : ''}/>`;
  }).join('');
  const s = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}' shape-rendering='crispEdges'>${body}</svg>`;
  return `url("data:image/svg+xml,${s.replace(/%/g, '%25').replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E')}")`;
}
// Marco biselado de N×N generado por distancia al borde: ring[d] = [colorLadoLuz, colorLadoSombra] (o un solo color).
// Esquinas con muesca de 1 px (corner) y remaches opcionales.
function frame(n, ring, fillKey, opts) {
  opts = opts || {};
  const rows = [];
  for (let y = 0; y < n; y++) {
    let row = '';
    for (let x = 0; x < n; x++) {
      const d = Math.min(x, y, n - 1 - x, n - 1 - y);
      const cornerD = Math.min(x, n - 1 - x) + Math.min(y, n - 1 - y);
      if (opts.notch && cornerD < opts.notch) { row += '.'; continue; }
      if (opts.notch && cornerD === opts.notch && d < opts.notch) { row += ring[0][0]; continue; }
      if (opts.rivet && d === opts.rivet && Math.min(x, n - 1 - x) === opts.rivet && Math.min(y, n - 1 - y) === opts.rivet) { row += 'g'; continue; }
      if (d < ring.length) {
        const r = ring[d];
        const light = (x + y) < (n - 1);   // arriba-izquierda = luz
        row += r.length > 1 ? (light ? r[0] : r[1]) : r[0];
      } else row += fillKey;
    }
    rows.push(row);
  }
  return rows;
}

const out = {};

// ---------- casillas de la barra rápida y melodías (Terraria): azul translúcido; dorada al usar — slice 3 ----------
out['slot-blue'] = svg(frame(9, ['o', 'hd', 'b'], 'b', { notch: 1 }), { o: '#0d1230@0.95', h: '#7d93ec@0.95', d: '#27348a@0.95', b: '#3a4ca8@0.72' });
out['slot-gold'] = svg(frame(9, ['o', 'hd', 'b'], 'b', { notch: 1 }), { o: '#3a2400', h: '#fff1a6', d: '#b88412', b: '#e0a92a@0.85' });

// ---------- CHICHA: colores fosforescentes de afiche chicha sobre negro (una paleta por sección del menú) ----------
// [base, luz, sombra]; cada color sale como marco de panel (frame-<c>), botón lleno (btn-<c>), botón de línea (btnl-<c>)
// y marquito chico para avisos del HUD (hud-<c>). El marco lleva un segundo filete de color contrastante (PAR).
const CHICHA = {
  pink:    ['#ff2e88', '#ff9ccb', '#b0145a'],
  magenta: ['#e83cff', '#f4a6ff', '#9414b0'],
  purple:  ['#9d55ff', '#d2b0ff', '#5e22c0'],
  blue:    ['#3d7bff', '#a8c4ff', '#1d46b0'],
  cyan:    ['#19d3e6', '#a6f4fb', '#0a8a99'],
  green:   ['#1fe07a', '#9affc6', '#0f9a50'],
  lime:    ['#b8f02a', '#e4ffa0', '#6f9a0a'],
  yellow:  ['#ffe500', '#fff7a6', '#b89f00'],
  orange:  ['#ff7a1a', '#ffc08a', '#b8500a'],
  red:     ['#ff3045', '#ffa4ae', '#a8101f'],
  off:     ['#6d6878', '#a8a2b4', '#45414e'],
};
const PAR = { pink: 'yellow', magenta: 'yellow', purple: 'green', blue: 'yellow', cyan: 'pink', green: 'pink', lime: 'magenta', yellow: 'pink', orange: 'cyan', red: 'yellow', off: 'off' };
const NOCHE = '#150c1c';   // fondo de afiche: negro morado
for (const c of Object.keys(CHICHA)) {
  const [b, h, d] = CHICHA[c], s = CHICHA[PAR[c]][0];
  out['frame-' + c] = svg(frame(16, ['o', 'hb', 'bd', 'o', 's', 'k'], 'k', { notch: 2 }), { o: '#000000', h, b, d, s, k: NOCHE + '@0.96' });
  out['btn-' + c] = svg(frame(12, ['o', 'hd', 'bd', 'b'], 'b', { notch: 1 }), { o: '#000000', h, b, d });
  out['btnl-' + c] = svg(frame(12, ['o', 'bd', 'k', 'k'], 'k', { notch: 1 }), { o: '#000000', b, d, k: '#1d1026@0.94' });
  out['hud-' + c] = svg(frame(10, ['o', 'b', 'o'], 'k', { notch: 1 }), { o: '#000000', b, k: NOCHE + '@0.84' });
}
// casillas de afiche: hundidas y oscuras, con filete morado; la elegida en amarillo con borde rosado
out['slot-noche'] = svg(frame(9, ['o', 'dh', 'k'], 'k', { notch: 1 }), { o: '#000000', d: '#0a0510', h: '#4a2a66', k: '#24142f@0.95' });
out['slot-noche-sel'] = svg(frame(9, ['o', 'p', 'y'], 'k', { notch: 1 }), { o: '#000000', p: '#ff2e88', y: '#ffe500', k: '#3a1a40@0.95' });
// tejido andino (aguayo): rombos escalonados sobre franja roja, filetes de colores arriba y abajo. 12×9, se repite en x
out['tejido'] = svg([
  'oooooooooooo',
  'gggggggggggg',
  'rrryrrrrrcrr',
  'rryPyrrrcYcr',
  'ryPkPyrcYkYc',
  'rryPyrrrcYcr',
  'rrryrrrrrcrr',
  'mmmmmmmmmmmm',
  'oooooooooooo',
], { o: '#000000', g: '#1fe07a', r: '#d81e2c', y: '#ffe500', P: '#ff2e88', k: '#150c1c', c: '#19d3e6', Y: '#ffe500', m: '#ff7a1a' });

// ---------- corazones (Terraria): lleno, vacío y rastro de daño; celda 7×6 ----------
const HEART = [
  '.oo.oo.',
  'ohroRro',
  'orrrrro',
  '.orrrd.',
  '..ord..',
  '...o...',
];
out['heart'] = svg(HEART.map(r => r.replace(/R/g, 'r')), { o: '#3a0708', h: '#ffb3a8', r: '#e3262c', d: '#9a1219' });
out['heart-empty'] = svg(HEART.map(r => r.replace(/R/g, 'r')), { o: '#24070a@0.9', h: '#5a2a2e@0.75', r: '#3a1c20@0.7', d: '#2a1216@0.75' });
out['heart-ghost'] = svg(HEART.map(r => r.replace(/R/g, 'r')), { o: '#3a0708', h: '#ffffff', r: '#ffd6d0', d: '#f2a8a0' });

// ---------- flecha de menú (cursor) 6×7 ----------
out['arrow'] = svg([
  'oo....',
  'oyo...',
  'oyyo..',
  'oyybo.',
  'oybo..',
  'obo...',
  'oo....',
], { o: '#000000', y: '#ffe500', b: '#ff2e88' });

// ---------- nubes y horizonte para el título ----------
out['cloud'] = svg([
  '..........wwwww.................',
  '........wwwwwwwww.......www.....',
  '...www.wwwwwwwwwwww...wwwwwww...',
  '.wwwwwwwwwwwwwwwwwwwwwwwwwwwwww.',
  'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
  'ssswwwwwwwwssswwwwwwwwwwwwwsssss',
  '.ssssssssssssssssssssssssssssss.',
], { w: '#ffe9d6', s: '#e8b6b8' });
// horizonte de Lima: casas con tanques de agua, antenas y ventanas encendidas (96×34, se repite en x)
(function skyline() {
  const W = 96, H = 34, g = Array.from({ length: H }, () => Array(W).fill('.'));
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let x = 0;
  while (x < W) {
    const bw = 6 + Math.floor(rnd() * 9), bh = 8 + Math.floor(rnd() * 20);
    const top = H - bh;
    for (let yy = top; yy < H; yy++) for (let xx = x; xx < Math.min(W, x + bw); xx++) g[yy][xx] = 'b';
    if (rnd() < 0.55 && bw > 6 && top > 4) {   // tanque de agua
      const tx = x + 1 + Math.floor(rnd() * (bw - 4));
      for (let yy = top - 3; yy < top; yy++) for (let xx = tx; xx < tx + 3; xx++) g[yy][xx] = 'b';
    } else if (rnd() < 0.5 && top > 6) {       // antena
      const ax = x + Math.floor(bw / 2);
      for (let yy = top - 5; yy < top; yy++) g[yy][ax] = 'b';
      g[top - 5][ax] = 'r';
    }
    for (let yy = top + 2; yy < H - 2; yy += 3) for (let xx = x + 1; xx < Math.min(W, x + bw) - 1; xx += 2) if (rnd() < 0.22) g[yy][xx] = 'y';
    x += bw + (rnd() < 0.3 ? 1 : 0);
  }
  out['skyline'] = svg(g.map(r => r.join('')), { b: '#1f1430', y: '#ffd36a', r: '#ff5a4a' });
  // segunda fila, más lejana y clara
  seed = 91; const g2 = Array.from({ length: H }, () => Array(W).fill('.'));
  x = 0;
  while (x < W) {
    const bw = 5 + Math.floor(rnd() * 8), bh = 12 + Math.floor(rnd() * 18);
    for (let yy = H - bh; yy < H; yy++) for (let xx = x; xx < Math.min(W, x + bw); xx++) g2[yy][xx] = 'b';
    x += bw;
  }
  out['skyline-far'] = svg(g2.map(r => r.join('')), { b: '#4a2a5a' });
})();

// Lima reconocible detrás del horizonte (240×64, una sola vez, a todo el ancho: el cerro a la izquierda, la Catedral y la bandera a la derecha, el medio libre para el menú): el cerro San Cristóbal con su cruz encendida,
// antenas y casitas prendidas en las laderas; la Catedral de la Plaza de Armas (dos torres con cúpula) y la bandera del Perú.
(function limaHitos() {
  const W = 240, H = 64, g = Array.from({ length: H }, () => Array(W).fill('.'));
  let seed = 23; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const set = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c; };
  const rect = (x, y, w, h, c) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) set(xx, yy, c); };
  // cerro San Cristóbal (izquierda): ladera ancha, cima en x=44
  const hill = (cx, top, half, c) => { for (let x = cx - half; x <= cx + half; x++) { const d = Math.abs(x - cx) / half; const y = Math.round(top + (H - top) * Math.pow(d, 1.6)); for (let yy = y; yy < H; yy++) set(x, yy, c); } };
  hill(40, 12, 58, 'h');
  hill(206, 40, 40, 'h');   // cerro chico a la derecha (las laderas de El Agustino)
  // casitas encendidas en las laderas (asentamientos humanos): ventanitas sueltas
  for (let i = 0; i < 110; i++) {
    const x = Math.floor(rnd() * W), y = 18 + Math.floor(rnd() * (H - 22));
    if (g[y][x] === 'h' && g[y - 1] && g[y - 1][x] === 'h') set(x, y, rnd() < 0.7 ? 'y' : 'c');
  }
  // la cruz del San Cristóbal (encendida) y dos antenas con su lucecita roja
  rect(40, 1, 1, 11, 'c'); rect(38, 4, 5, 1, 'c');
  rect(46, 5, 1, 9, 'k'); set(46, 4, 'r'); rect(33, 7, 1, 7, 'k'); set(33, 6, 'r');
  // la Catedral de Lima (al centro): dos torres con cúpula, fachada y la nave
  const cat = 176;
  rect(cat, 38, 30, 26, 'k');                                // nave y fachada
  [cat - 2, cat + 25].forEach(tx => {
    rect(tx, 24, 7, 40, 'k');                                // torre
    rect(tx + 1, 21, 5, 3, 'k'); rect(tx + 2, 19, 3, 2, 'k'); set(tx + 3, 17, 'k'); set(tx + 3, 18, 'k');   // cúpula y linterna
    set(tx + 2, 28, 'y'); set(tx + 4, 28, 'y'); set(tx + 3, 33, 'y');   // campanario encendido
  });
  rect(cat + 11, 35, 8, 3, 'k'); set(cat + 14, 34, 'k'); set(cat + 15, 34, 'k');   // frontón
  set(cat + 14, 44, 'y'); set(cat + 15, 44, 'y'); set(cat + 10, 47, 'y'); set(cat + 19, 47, 'y');
  // la bandera del Perú en su asta (rojo · blanco · rojo)
  const fx = 222; rect(fx, 14, 1, 50, 'k');
  rect(fx + 1, 14, 4, 7, 'f'); rect(fx + 5, 14, 4, 7, 'w'); rect(fx + 9, 14, 4, 7, 'f');
  out['lima-hitos'] = svg(g.map(r => r.join('')), { h: '#3a2152', k: '#2a1840', y: '#ffd36a', c: '#ffe9d6', r: '#ff5a4a', f: '#d8202c', w: '#f4efe6' });
})();

// ---------- escritura ----------
let css = '/* ACHORADO — css/pixel-sprites.css: GENERADO por tools/pixel-sprites.js (no editar a mano; ver PIXEL-UI.md). */\n:root {\n';
for (const k of Object.keys(out)) css += `  --px-${k}: ${out[k]};\n`;
css += '}\n';
const dest = path.join(__dirname, '..', 'css', 'pixel-sprites.css');
fs.writeFileSync(dest, css);
console.log('OK: ' + path.relative(process.cwd(), dest) + ' (' + css.length + ' bytes, ' + Object.keys(out).length + ' sprites)');
