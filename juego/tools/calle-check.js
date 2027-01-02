// Street life check (MOVIMIENTO.md): in every street level passers-by appear, walk without going through walls, flee zombies, pigeons take off and land,
// the ball can be kicked, and everybody leaves when a boss fight starts. The simulation advances with ACH.game.step, no rendering.
// Usage:  node juego/tools/calle-check.js [1/2] [--src]      (--src: the sources, no build needed; default: juego/dist). Exits 1 on any failure.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..', process.argv.includes('--src') ? '' : 'dist');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const server = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(path.resolve(root)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let PAGES = ['index', 'miraflores', 'costaverde', 'barranco', 'jesusmaria', 'sanfelipe', 'pueblolibre', 'loreto', 'lince', 'galeon', 'sanisidro'];
const sh = (process.argv.find(a => /^\d+\/\d+$/.test(a)) || '1/1').split('/').map(Number); PAGES = PAGES.filter((_, i) => i % sh[1] === sh[0] - 1);
function suite() {
  const G = ACH.G, C = ACH.calle, S = C.S, p = G.player, W = ACH.world, out = [], ok = (n, c, i) => out.push({ n, ok: !!c, i });
  window.requestAnimationFrame = () => 0; ACH.iso3d.real = () => true; const sin = () => { G.zombies.length = 0; p.hp = 100; if (ACH.dialogo && ACH.dialogo.active()) ACH.dialogo.close(); if (ACH.encargos) ACH.encargos.S.talk = false; p.x = ax; p.y = ay; if (ACH.terror) { ACH.terror.S.next = 999; ACH.terror.S.neg = null; } };
  // somewhere open: the start of some districts is a corner of the map
  let ax = p.x, ay = p.y, best = -1; for (let i = 0; i < 160; i++) { const x = p.x + Math.random() * 520 - 260, y = p.y + Math.random() * 520 - 260; if (x < 40 || y < 40 || x > W.W - 40 || y > W.H - 40 || W.collideCircle(x, y, 9)) continue; let n = 0; for (let k = 0; k < 40; k++) { const a = k * 2.4, r = 60 + k * 5, u = x + Math.cos(a) * r, v = y + Math.sin(a) * r; if (u > 24 && v > 24 && u < W.W - 24 && v < W.H - 24 && !W.collideCircle(u, v, 8)) n++; } if (n > best) { best = n; ax = x; ay = y; } }
  const step = n => { for (let i = 0; i < n; i++) { if (i % 20 === 0) sin(); ACH.game.step(1); } };
  C.limpia(); let mal = 0, mov = 0; const X = new Map();
  // the crowd is shared with transito.js (sidewalk people): together they pass by, and together they have a ceiling
  const TR = ACH.transito, todos = () => S.gente.concat(TR ? TR.gente() : []); let mx = 0;
  for (let k = 0; k < 90; k++) { step(20); mx = Math.max(mx, todos().length); todos().forEach(g => { if (W.collideCircle(g.x, g.y, 3)) mal++; const o = X.get(g); if (o) mov += Math.hypot(g.x - o[0], g.y - o[1]); X.set(g, [g.x, g.y]); }); }
  ok('pasa gente', X.size >= 3, X.size); ok('camina', mov > 300, Math.round(mov)); ok('nadie atraviesa paredes', mal === 0, mal); ok('no se acumulan', S.gente.length <= 10 && mx <= 16, [S.gente.length, mx]);
  if (TR) { TR.set('no'); C.limpia(); C.update(G, 7); for (let i = 0; i < 600; i++) { sin(); C.update(G, 1 / 60); } ok('CALLES: VACÍAS vale para los dos', S.gente.length === 0 && TR.cupo(G)[1] === 0, S.gente.length); TR.set('si'); TR.S.ps.length = 0; for (let i = 0; i < 1500 && !S.gente.some(q => !q.esc); i++) { sin(); C.update(G, 1 / 60); } }
  const g = S.gente.filter(q => !q.esc)[0]; if (g) { const z = ACH.ent.makeZombie('caminante', g.x + 40, g.y, {}); z.state = 'deambular'; G.zombies.push(z); g.mz = 0; const d0 = 40; C.update(G, 1 / 60); ok('huye del zombi', g.st === 'huye' || g.st === 'agacha', g.st); for (let i = 0; i < 90; i++) C.update(G, 1 / 60); ok('se aleja', g.st === 'agacha' || Math.hypot(g.x - z.x, g.y - z.y) > d0 + 20, [g.st, Math.round(Math.hypot(g.x - z.x, g.y - z.y))]); }
  sin(); S.aves.length = 0; for (let i = 0; i < 12 && !S.aves.length; i++) C.bandada(G); const b = S.aves[0]; ok('hay palomas', !!b);
  if (b) { G.noises.push({ x: b.x, y: b.y, r: 200, t: 0 }); C.update(G, 1 / 60); ok('levantan vuelo', b.st === 'vuela', b.st); let zm = 0, i = 0; G.noises.length = 0; for (; i < 1800 && b.st === 'vuela' && S.aves.includes(b); i++) { C.update(G, 1 / 60); zm = Math.max(zm, b.z); } ok('vuelan y bajan', zm > 25 && (b.st === 'suelo' || !S.aves.includes(b)), [Math.round(zm), b.st, i]); }
  C.limpia(); S.ball = null; for (let i = 0; i < 80 && !S.ball; i++) { C.limpia(); C.monta(G); } if (S.ball) { const e = S.ball.E; for (let i = 0; i < 600; i++) { C.update(G, 1 / 60); if (!S.ball) break; } ok('la pichanga sigue', !!S.ball && Math.hypot(S.ball.x - e.x, S.ball.y - e.y) < 220, !!S.ball); if (S.ball) { S.ball.t = 0; S.ball.z = 0; p.x = S.ball.x - 4; p.y = S.ball.y; const n = S.toques; C.update(G, 1 / 60); ok('pateas la pelota', S.toques === n + 1 && Math.hypot(S.ball.vx, S.ball.vy) > 60, S.toques); } }
  const bf = ACH.dif.bossFight; ACH.dif.bossFight = () => true; for (let i = 0; i < 400; i++) C.update(G, 1 / 60); ok('con el jefe no queda nadie', S.gente.length === 0 && !S.ball, S.gente.length); ACH.dif.bossFight = bf;
  return out;
}
(async () => {
  await new Promise(r => server.listen(0, r)); const port = server.address().port, br = await chromium.launch(); let bad = 0;
  await Promise.all(PAGES.map(async (pg, i) => {
    await new Promise(r => setTimeout(r, i % 2 * 100)); const ctx = await br.newContext({ viewport: { width: 640, height: 360 } }), t = await ctx.newPage(), errs = [], warns = []; t.on('pageerror', e => errs.push(e.message)); t.on('console', m => { if (/hook|calle/i.test(m.text()) && m.type() === 'warning') warns.push(m.text()); });
    await lock(); try {
      await t.goto(`http://127.0.0.1:${port}/${pg}.html?gfx=clasico&iso=1&realista=0&webgl=1`); await t.waitForFunction(() => window.ACH && ACH.G && ACH.G.player && ACH.calle && ['title', 'intro', 'playing'].includes(ACH.G.state), null, { timeout: 40000 });
      await t.waitForFunction(() => { if (ACH.G.state === 'title' && ACH.debug.start) ACH.debug.start(); return ACH.G.state === 'playing'; }, null, { timeout: 40000 });
      const R = await t.evaluate(suite); R.forEach(r => { if (!r.ok) bad++; }); console.log((R.every(r => r.ok) ? 'OK  ' : 'FAIL') + ' ' + pg + ' ' + R.filter(r => !r.ok).map(r => r.n + ' ' + JSON.stringify(r.i)).join(' | ') + ' (' + R.length + ')');
    } catch (e) { bad++; console.log('FAIL ' + pg + ' ' + e.message.split('\n')[0]); } finally { unlock(); }
    if (errs.length || warns.length) { bad++; console.log('  errors ' + pg, errs.concat(warns).slice(0, 4)); } await ctx.close();
  })); await br.close(); server.close(); process.exit(bad ? 1 : 0);
})();
let busy = 0; const Q = []; function lock() { if (busy < 2) { busy++; return Promise.resolve(); } return new Promise(r => Q.push(r)); } function unlock() { const n = Q.shift(); if (n) n(); else busy--; }   // two levels at a time
