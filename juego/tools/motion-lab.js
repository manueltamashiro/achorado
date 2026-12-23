// Motion lab (REVISION-JUEGO-2.md): measures how smoothly the world moves on screen and how often Alexander snags on corners.
// Serves juego/dist/ and opens the Gambetta in headless Chromium, with the page's requestAnimationFrame frozen so the real game
// loop (game.js → frame) can be driven with synthetic timestamps.
//
//  1. smoothness: walks (and runs) east for 3 s on a clear lane at 60 Hz (±1.5 ms vsync jitter), 120 Hz and 144 Hz, and records
//     the camera x the renderer actually used each frame. Reports, over the last 1.5 s:
//       stillFrames  frames where the background did not move at all (ideal at 144 Hz walking: ~45 %, never 2 in a row)
//       bigJumps     frames where it moved more than the ideal per-frame step rounded up (judder: a stall followed by a catch-up)
//       maxErrPx     worst distance, in logical px, from perfectly even motion
//       playerRange  how many logical px Alexander wobbles on screen while the camera follows him
//  2. corners: walks Alexander straight at ~40 prop footprints with the path overlapping a corner by 1–5 px and counts how many
//     times he gets past (instead of stopping dead against the corner).
//
// Usage (after building dist/):  node juego/tools/motion-lab.js [--json] [--page=index.html] [--interp=0] [--src]
//   --src serves juego/ itself (the unbuilt pages) instead of dist/
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const JSON_OUT = args.includes('--json');
const PAGE = (args.find(a => a.startsWith('--page=')) || '--page=index.html').slice(7);
const NO_INTERP = args.includes('--interp=0');
const root = path.join(__dirname, '..', args.includes('--src') ? '' : 'dist');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };

const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0]));
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  // freeze rAF: callbacks are kept by name; the game's own frame() is told apart from other «frame» functions by its source
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window);
    window.__frozen = false; window.__raf = {};
    window.requestAnimationFrame = function (cb) {
      return raf(function (t) {
        if (window.__frozen) { window.__raf[(cb.name === 'frame' && String(cb).indexOf('lienzo') >= 0) ? 'gameFrame' : (cb.name || 'anon')] = cb; return; }
        cb(t);
      });
    };
  });
  await page.goto(`http://localhost:${port}/${PAGE}?vista=0${NO_INTERP ? '&interp=0' : ''}`);
  await page.waitForTimeout(2500);
  await page.evaluate(() => { ACH.debug.start(); if (ACH.dialogo && ACH.dialogo.active()) ACH.dialogo.close(); window.__frozen = true; });
  await page.waitForTimeout(300);

  const smooth = {};
  const runs = [[60, 'walk', false], [60, 'walk'], [60, 'run'], [120, 'walk'], [120, 'run'], [144, 'walk'], [144, 'run']];   // the first is a warm-up
  for (const [hz, mode, keep] of runs) {
    const r = await page.evaluate(([hz, mode]) => {
      const G = ACH.G;
      if (ACH.dialogo && ACH.dialogo.active()) ACH.dialogo.close();
      G.zombies.length = 0; ACH.debug.teleport(1000, 242); ACH.game.step(30);
      const rec = [], orig = ACH.render.render;
      ACH.render.render = function (ctx, g) { orig.call(this, ctx, g); rec.push([Math.round(g.cam.x), Math.round(g.player.x) - Math.round(g.cam.x)]); };
      const kd = c => window.dispatchEvent(new KeyboardEvent('keydown', { code: c, key: c }));
      const ku = c => window.dispatchEvent(new KeyboardEvent('keyup', { code: c, key: c }));
      kd('KeyD'); if (mode === 'run') kd('ShiftLeft');
      let t = Math.max(performance.now(), window.__tsyn || 0) + 20, cb = window.__raf.gameFrame, s = 7;
      const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (let i = 0; i < Math.round(hz * 3); i++) {
        t += 1000 / hz + (hz === 60 ? (rnd() - 0.5) * 3 : 0);
        if (ACH.dialogo && ACH.dialogo.active()) ACH.dialogo.close();
        G.player.stamina = 100;
        window.__raf.gameFrame = null; cb(t); cb = window.__raf.gameFrame || cb;
      }
      window.__tsyn = t; window.__raf.gameFrame = cb; ku('KeyD'); ku('ShiftLeft'); ACH.render.render = orig;
      const st = rec.slice(Math.round(hz * 1.5)), cx = st.map(a => a[0]), ps = st.map(a => a[1]), n = cx.length;
      const slope = (cx[n - 1] - cx[0]) / (n - 1);
      let maxErr = 0; for (let i = 0; i < n; i++) maxErr = Math.max(maxErr, Math.abs(cx[i] - (cx[0] + slope * i)));
      const dx = []; for (let i = 1; i < n; i++) dx.push(cx[i] - cx[i - 1]);
      return { pxPerFrame: +slope.toFixed(3), stillFrames: dx.filter(v => v === 0).length + '/' + dx.length,
        bigJumps: dx.filter(v => Math.abs(v) > Math.ceil(Math.abs(slope))).length, maxErrPx: +maxErr.toFixed(2),
        playerRange: Math.max(...ps) - Math.min(...ps), pattern: dx.slice(0, 24).join('') };
    }, [hz, mode]);
    if (keep !== false) smooth[`${hz} Hz ${mode}`] = r;
  }

  const corners = await page.evaluate(() => {
    const G = ACH.G, W = ACH.world; G.zombies.length = 0;
    const kd = c => window.dispatchEvent(new KeyboardEvent('keydown', { code: c }));
    const ku = c => window.dispatchEvent(new KeyboardEvent('keyup', { code: c }));
    let tries = 0, pass = 0, frames = 0;
    for (const pr of W.props.filter(p => p.fw > 8 && p.fh > 4 && p.fw < 60).slice(0, 40)) {
      const x0 = pr.x - pr.fw / 2, x1 = pr.x + pr.fw / 2, y0 = pr.y - pr.fh, y1 = pr.y;
      for (const side of [-1, 1]) for (let k = 1; k <= 5; k++) {
        const y = side < 0 ? y0 - 5 + k - 0.5 : y1 + 5 - k + 0.5, sx = x0 - 12;
        if (W.collideCircle(sx, y, 5) || W.collideCircle(x1 + 14, y, 5)) continue;
        G.player.x = sx; G.player.y = y; G.player.kbx = G.player.kby = 0; G.player.stamina = 100;
        if (ACH.dialogo && ACH.dialogo.active()) ACH.dialogo.close();
        tries++; kd('KeyD'); let n = 0;
        for (; n < 90; n++) { ACH.game.step(1); if (G.player.x > x1 + 10) break; }
        ku('KeyD'); ACH.game.step(1);
        if (G.player.x > x1 + 10) { pass++; frames += n; }
      }
    }
    return { tries, passed: pass, stuck: tries - pass, avgFrames: +(frames / Math.max(1, pass)).toFixed(1) };
  });

  await browser.close(); server.close();
  if (JSON_OUT) { console.log(JSON.stringify({ smooth, corners, errors }, null, 2)); return; }
  console.log(`Motion lab · ${PAGE}${NO_INTERP ? ' · interpolation OFF' : ''}`);
  console.table(smooth);
  console.log(`Corners: ${corners.passed}/${corners.tries} grazes got past (${corners.stuck} stuck), ${corners.avgFrames} frames on average`);
  if (errors.length) { console.log('JS errors:\n' + errors.join('\n')); process.exitCode = 1; }
});
