// Rhythm, review, achievements and endless mode (COMPAS.md, CRITICA.md, LOGROS.md, TOCADA.md), in under a minute.
// Usage:  node juego/tools/tocada-check.js [--src]      (--src: the sources, no build needed; default: juego/dist). Exits 1 on any failure.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..', process.argv.includes('--src') ? '.' : 'dist');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const server = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let bad = 0; const ok = (name, c, info) => { if (!c) bad++; console.log((c ? '  ok   ' : '  FALLA ') + name + (c ? '' : '  ' + JSON.stringify(info))); };

(async () => {
  await new Promise(r => server.listen(0, r)); const U = 'http://localhost:' + server.address().port + '/index.html?gfx=clasico';
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  async function page() { const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(); p.on('pageerror', e => ok('sin errores de JS', false, e.message)); await p.goto(U); await p.waitForFunction(() => window.ACH && ACH.G && ACH.G.state === 'title'); return p; }

  async function campaign() {   // compás, crítica y logros en la campaña
    const p = await page(); await p.evaluate(() => { ACH.audio.unlock(); ACH.debug.start(); }); await p.waitForTimeout(2500);
    const c = await p.evaluate(async () => { const v = []; for (let i = 0; i < 40; i++) { const q = ACH.compas.beat(); if (q) v.push(q); await new Promise(r => setTimeout(r, 25)); } return { n: v.length, q: v[0] }; });
    ok('el compás tiene pulso', c.n > 30, c);
    const g = await p.evaluate(() => { const f = (s, fans, deaths) => ACH.critica.grade({ stats: s, fans, fans0: 0, deaths }); return { best: f({ golpes: 60, compas: 40, contras: 14, quitesATiempo: 6, paradas: 5, multi: 5, tocadas: 3, jarana: 4, dano: 20 }, 34, 0), mid: f({ golpes: 60, compas: 14, contras: 5, quitesATiempo: 1, tocadas: 1, jarana: 2, dano: 160 }, 30, 1), low: f({ golpes: 40, compas: 2, dano: 400 }, 6, 4) }; });
    ok('la nota va de NOVATO a ACHORADO', g.best.g.k === 'S' && g.low.g.k === 'D' && g.mid.score > g.low.score && g.mid.score < g.best.score, [g.best.score, g.mid.score, g.low.score]);
    await p.evaluate(() => { setInterval(() => { if (ACH.dialogo.active()) ACH.dialogo.close(); }, 50); const G = ACH.G; ACH.world.inExit = () => true; Object.assign(G.stats, { golpes: 20, compas: 12, contras: 6 }); G.fans = 20; }); await p.waitForFunction(() => ACH.G.state === 'won'); await p.waitForTimeout(900);
    const w = await p.evaluate(() => ({ s: document.querySelector('#critica .cr-score').textContent, b: ACH.critica.best('gambetta'), n: ACH.logros.count(), r: document.querySelector('#win .poster').getBoundingClientRect(), go: document.getElementById('winGo').getBoundingClientRect() }));
    ok('la victoria muestra y guarda la crítica', +w.s === w.b.score && w.b.score > 0, w); ok('hay logros ganados', w.n > 0, w.n); ok('el botón de seguir entra en la pantalla', w.go.bottom <= 540 && w.go.height > 0, w.go);
  }

  async function endless() {   // la tocada sin fin
    const p = await page(); await p.evaluate(() => { localStorage.setItem('achorado.partida.v1', '"PARTIDA"'); localStorage.setItem('achorado.progreso.v1', '{"x":1}'); });
    const snap = () => p.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!/tocada|logros/.test(k)) o[k] = localStorage[k]; } return JSON.stringify(Object.entries(o).sort()); });
    const before = await snap(); await Promise.all([p.waitForNavigation(), p.evaluate(() => { ACH.tocada.enter(); })]); await p.waitForSelector('.toc-ini'); await p.waitForTimeout(500);
    await p.keyboard.press('Enter'); await p.waitForFunction(() => ACH.G.state === 'playing');
    const r = await p.evaluate(async () => {   // cada zombie que entra cae: así se recorren 6 olas con sus mejoras
      const T = ACH.tocada, G = ACH.G, out = { offers: [], types: {} }, t0 = performance.now();
      while (T.state().ola < 7 && performance.now() - t0 < 110000) {
        const s = T.state(); if (s.phase === 'arreglo') { out.offers.push(s.offer.length); T.pick(0); }
        G.player.hp = 100; T.R.alive.forEach(z => { out.types[z.type] = 1; z.state = 'muerto'; z.deadT = 0; }); for (let i = 0; i < 12 && G.state === 'playing'; i++) { T.step(G); ACH.game.step(1); } await new Promise(q => setTimeout(q, 0));
      }
      G.player.x = 20; G.player.y = 20; T.step(G); const A = T.A; return Object.assign(out, { s: T.state(), inA: G.player.x >= A.x0 - 2 && G.player.y >= A.y0 - 2, night: ACH.noche.isNight ? !!ACH.noche.info().started || ACH.noche.isNight() : null });
    });
    ok('seis olas seguidas', r.s.ola === 7, r.s); ok('tres arreglos por ola', r.offers.length === 6 && r.offers.every(n => n === 3), r.offers); ok('las olas mezclan tipos', Object.keys(r.types).length >= 3, r.types); ok('no se sale de la cuadra', r.inA, r); ok('anochece', r.night, r.night);
    await p.evaluate(() => { const z = setInterval(() => { ACH.G.player.hp = Math.min(1, ACH.G.player.hp); ACH.G.safeT = 0; ACH.G.player.mercyT = 0; ACH.ent.hurtPlayer(ACH.G, 90, { src: 'test' }); if (ACH.G.state === 'dead') clearInterval(z); }, 60); });
    await p.waitForSelector('.toc-fin', { timeout: 12000 }); ok('marca guardada', (await p.evaluate(() => ACH.tocada.best().ola)) === 7);
    await p.waitForTimeout(500); await Promise.all([p.waitForNavigation(), p.locator('.toc-fin .toc-row button').nth(1).click()]); await p.waitForFunction(() => window.ACH && ACH.G && ACH.G.state === 'title');
    const after = await snap(); ok('la partida guardada queda igual', after === before, [before, after]); ok('vuelve al modo normal', !(await p.evaluate(() => ACH.tocada.on())));
  }
  await Promise.all([campaign().catch(e => ok('campaña', false, e.message)), endless().catch(e => ok('tocada', false, e.message))]);
  await b.close(); server.close(); console.log(bad ? bad + ' fallas' : 'todo bien'); process.exit(bad ? 1 : 0);
})();
