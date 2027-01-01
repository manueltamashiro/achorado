// Models check (MOBILIARIO.md, INTERIORES.md): in every street level, every prop on the map that has a modelled family gives a mesh with finite
// numbers, and the level's interiors (walls, ceilings, lamps) build and cover the place they should.
// Usage:  node juego/tools/modelos-check.js [n/m] [--src] [--lista]   (--lista: print the props still drawn as inflated sprites). Exits 1 on failure.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..', process.argv.includes('--src') ? '' : 'dist');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const server = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(path.resolve(root)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
// page → least number of roofed cells (0 = the level has no interiors)
const LV = { 'index.html?cam=2': 0, 'index.html?nivel=cerro&cam=2': 0, 'miraflores.html': 0, 'costaverde.html': 0, 'barranco.html': 60, 'jesusmaria.html': 200, 'sanfelipe.html': 60, 'pueblolibre.html': 100, 'loreto.html': 200, 'lince.html': 300, 'galeon.html': 500, 'sanisidro.html': 60 };
const share = (process.argv.find(a => /^\d+\/\d+$/.test(a)) || '1/1').split('/').map(Number);

function run() {   // in the page
  const W = ACH.world, bad = [], old = {}, seen = new Set(); let models = 0;
  const pix = s => { const q = s.img || s.canvas || s, c = document.createElement('canvas'); c.width = q.width; c.height = q.height; const g = c.getContext('2d'); g.drawImage(q, 0, 0); return { w: q.width, h: q.height, d: g.getImageData(0, 0, q.width, q.height).data, ax: s.ax, ay: s.ay }; };
  const finite = a => { for (let i = 0; i < a.length; i++) if (!isFinite(a[i])) return false; return true; };
  (W.props || []).forEach(pr => {
    const A = ACH.sprites.props[pr.k]; if (!A) return;
    if (!ACH.mobiliario3d.has(pr.k)) { let k = ''; try { k = ACH.modelos3d.kindOf(pr, { width: 20, height: 20 }, false); } catch (e) { bad.push(pr.k + ' kindOf: ' + e.message); } if (k === 'infl') old[pr.k] = (old[pr.k] || 0) + 1; return; }
    (Array.isArray(A) ? A : [A]).forEach((s, i) => {
      const id = pr.k + '#' + i; if (seen.has(id) || !s || s.ax === undefined) return; seen.add(id);
      try { const m = ACH.mobiliario3d.model(pr.k, pix(s), s); if (!m || !m.v || !m.v.length) bad.push(id + ': no mesh'); else if (!finite(m.v)) bad.push(id + ': NaN'); else models++; } catch (e) { bad.push(id + ': ' + e.message); }
    });
  });
  let cells = 0, lamps = 0, tris = 0;
  try { const m = ACH.interiores3d.mesh({ W: W, px: 1 }); if (m) { tris = m.n / 3 | 0; lamps = m.lamps.length; if (!finite(m.data)) bad.push('interiores: NaN'); for (let r = 0; r < W.H; r++) for (let c = 0; c < W.W; c++) if (m.techo(c, r)) cells++; if (!m.rects.length) bad.push('interiores: no rects'); } } catch (e) { bad.push('interiores: ' + e.message); }
  return { bad, models, old, cells, lamps, tris };
}

(async () => {
  await new Promise(r => server.listen(0, r)); const base = `http://127.0.0.1:${server.address().port}/`;
  const br = await chromium.launch(); let fail = 0;
  for (const [u, min] of Object.entries(LV).filter((_, i) => i % share[1] === share[0] - 1)) {
    const p = await br.newPage({ viewport: { width: 320, height: 180 } }), err = []; p.on('pageerror', e => err.push(e.message));
    await p.goto(base + u + (u.includes('?') ? '&' : '?') + 'vista=0'); await p.waitForFunction(() => window.ACH && ACH.world && ACH.sprites && ACH.sprites.props && ACH.mobiliario3d && ACH.interiores3d, null, { timeout: 40000 });
    await p.waitForFunction(() => ACH.world.props && ACH.world.props.length, null, { timeout: 20000 });
    const r = await p.evaluate(run); err.forEach(e => r.bad.push('page: ' + e)); if (r.cells < min) r.bad.push(`interiores: ${r.cells} roofed cells, expected ${min}`); if (!min && r.cells) r.bad.push('interiores: unexpected ' + r.cells);
    console.log(`${r.bad.length ? 'FAIL' : 'ok  '} ${u.padEnd(30)} ${r.models} models, interior ${r.cells} cells / ${r.lamps} lamps / ${r.tris} tris`); r.bad.slice(0, 12).forEach(b => console.log('      ' + b)); if (r.bad.length) fail++;
    if (process.argv.includes('--lista')) console.log('      inflated: ' + (Object.entries(r.old).map(e => e.join('×')).join(' ') || '—'));
    await p.close();
  }
  await br.close(); server.close(); process.exit(fail ? 1 : 0);
})();
