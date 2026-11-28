// ACHORADO — tools/pixel-sprites.js: genera css/pixel-sprites.css (sprites de la UI pixelada, PIXEL-UI.md).
// Cada sprite es una grilla ASCII (1 carácter = 1 píxel lógico) + una paleta; sale como SVG en data: URI dentro de
// una variable CSS (--px-*). Los marcos se usan con border-image (slice = grosor del borde en píxeles del sprite),
// el resto como background-image. Uso:  node juego/tools/pixel-sprites.js   (reescribe juego/css/pixel-sprites.css)
'use strict';
const fs = require('fs');
const path = require('path');

// ---------- utilidades ----------
function svg(rows, pal) {
  const h = rows.length, w = rows[0].length;
  let body = '';
  rows.forEach((row, y) => {
    if (row.length !== w) throw new Error('fila ' + y + ' mide ' + row.length + ', se esperaba ' + w + ': ' + row);
    for (let x = 0; x < w;) {
      const c = row[x];
      let n = 1; while (x + n < w && row[x + n] === c) n++;
      if (c !== '.' && c !== ' ') {
        if (!(c in pal)) throw new Error('color sin paleta: ' + c);
        const [fill, op] = String(pal[c]).split('@');
        body += `<rect x='${x}' y='${y}' width='${n}' height='1' fill='${fill}'${op ? ` fill-opacity='${op}'` : ''}/>`;
      }
      x += n;
    }
  });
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
const WOOD = { o: '#2b1408', H: '#f6c26a', L: '#d98a3c', M: '#b4642b', D: '#7c3f17', i: '#4a220c', g: '#ffe08a' };

// ---------- marcos (border-image) ----------
// panel de madera con pergamino (slice 6)
out['frame-wood'] = svg(frame(16, ['o', 'HD', 'LM', 'MD', 'i', 'sp'], 'p', { notch: 2, rivet: 2 }),
  Object.assign({}, WOOD, { s: '#d9a65f', p: '#f6d8a0' }));
// panel de madera con fondo nogal oscuro (slice 6)
out['frame-dark'] = svg(frame(16, ['o', 'HD', 'LM', 'MD', 'i', 'sk'], 'k', { notch: 2, rivet: 2 }),
  Object.assign({}, WOOD, { s: '#1e110a@0.96', k: '#2f1d12@0.95' }));
// marco chico de madera sin relleno oscuro (HUD, avisos) — slice 4, interior nogal translúcido
out['frame-hud'] = svg(frame(10, ['o', 'HD', 'MD', 'i'], 'k', { notch: 1 }),
  Object.assign({}, WOOD, { k: '#24150d@0.82' }));
// cartel de pergamino con borde café (avisos, objetivo) — slice 3
out['frame-note'] = svg(frame(8, ['o', 'pq', 'ps'], 'p', { notch: 1 }),
  { o: '#4a2a12', p: '#fbe6bb', q: '#e2b878', s: '#ecc98f' });
// botón tablón (slice 4): normal, enfocado (dorado), apagado, verde y rojo
out['btn'] = svg(frame(12, ['o', 'LD', 'MD', 'M'], 'M', { notch: 1 }), WOOD);
out['btn-f'] = svg(frame(12, ['o', 'hm', 'yb', 'y'], 'y', { notch: 1 }), { o: '#2b1408', h: '#fff4c2', m: '#c9862c', y: '#ffcf5a', b: '#e9a93c' });
out['btn-off'] = svg(frame(12, ['o', 'hd', 'md', 'm'], 'm', { notch: 1 }), { o: '#231a14', h: '#8f8276', m: '#6d6158', d: '#4e443d' });
out['btn-go'] = svg(frame(12, ['o', 'hd', 'md', 'm'], 'm', { notch: 1 }), { o: '#14270b', h: '#a8e070', m: '#5fae32', d: '#3a7a1c' });
out['btn-red'] = svg(frame(12, ['o', 'hd', 'md', 'm'], 'm', { notch: 1 }), { o: '#2a0b08', h: '#ff8f7a', m: '#d8452f', d: '#94261a' });
// casillas: pergamino hundido (Stardew), azul translúcido (Terraria), elegida (dorada/roja) — slice 3
out['slot'] = svg(frame(9, ['o', 'sh', 'tp'], 'p', { notch: 1 }), { o: '#7a4a20', s: '#c38a4e', h: '#fbe4b6', t: '#e2b26f', p: '#f1cd8d' });
out['slot-sel'] = svg(frame(9, ['r', 'R', 'sh'], 'p', { notch: 1 }), { r: '#7a1208', R: '#e8402a', s: '#c38a4e', h: '#fbe4b6', p: '#f7dba2' });
out['slot-blue'] = svg(frame(9, ['o', 'hd', 'b'], 'b', { notch: 1 }), { o: '#0d1230@0.95', h: '#7d93ec@0.95', d: '#27348a@0.95', b: '#3a4ca8@0.72' });
out['slot-gold'] = svg(frame(9, ['o', 'hd', 'b'], 'b', { notch: 1 }), { o: '#3a2400', h: '#fff1a6', d: '#b88412', b: '#e0a92a@0.85' });
out['slot-dark'] = svg(frame(9, ['o', 'dh', 'k'], 'k', { notch: 1 }), { o: '#120a06', d: '#0f0805', h: '#5a3a24', k: '#2a1a10@0.9' });
// barra: marco con riel oscuro (slice 2)
out['bar'] = svg(frame(6, ['o', 'dt'], 't', { notch: 1 }), { o: '#1c0e06', d: '#120905', t: '#3a2418' });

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
], { o: '#2b1408', y: '#ffe27a', b: '#e09a2a' });
// diamante pequeño para separar texto (5×5)
out['gem'] = svg([
  '..o..',
  '.oyo.',
  'oyybo',
  '.obo.',
  '..o..',
], { o: '#2b1408', y: '#ffe27a', b: '#d9902a' });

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

// ---------- escritura ----------
let css = '/* ACHORADO — css/pixel-sprites.css: GENERADO por tools/pixel-sprites.js (no editar a mano; ver PIXEL-UI.md). */\n:root {\n';
for (const k of Object.keys(out)) css += `  --px-${k}: ${out[k]};\n`;
css += '}\n';
const dest = path.join(__dirname, '..', 'css', 'pixel-sprites.css');
fs.writeFileSync(dest, css);
console.log('OK: ' + path.relative(process.cwd(), dest) + ' (' + css.length + ' bytes, ' + Object.keys(out).length + ' sprites)');
