// Per-place acoustics check (motor.js «Espacios», v0.19). For every level page, in the 3D view and in first person:
//   · the sound unlocks and the level picks its own place (ACH.audio.space().now = the level's default from LEVEL_SPACE);
//   · first person hands the listener a facing direction (3D panning);
//   · a burst of the loudest effects (hits, kills, a car breaking, a horde) never gets past the limiter's −1 dBFS ceiling,
//     and the output carries no NaN; it also reports how hard the limiter worked;
//   · walking to each named stretch of the map (tramoAt) switches the reverb to that stretch's place;
//   · no JavaScript errors.
// Usage (after building dist/):  node juego/tools/acustica-check.js [n/m]     (n/m: one share of the levels; about two at once, each level is drawn in 3D)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..', 'dist');
const LEVELS = [['index.html', 'gambetta'], ['index.html', 'cerro', 'nivel=cerro'], ['miraflores.html', 'miraflores'], ['costaverde.html', 'costaverde'],
  ['barranco.html', 'barranco'], ['jesusmaria.html', 'jesusmaria'], ['sanfelipe.html', 'sanfelipe'], ['pueblolibre.html', 'pueblolibre'], ['loreto.html', 'loreto'],
  ['lince.html', 'lince'], ['galeon.html', 'galeon'], ['sanisidro.html', 'sanisidro'], ['lancha.html', 'lancha', '', true], ['viaexpresa.html', 'viaexpresa', '', true]];
const PEAK = Math.pow(10, -1 / 20);

const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  fs.createReadStream(f).pipe(res);
});

const SHARE = (/^(\d+)\/(\d+)$/.exec(process.argv[2] || '') || [0, 1, 1]).slice(1).map(Number); SHARE[0]--;   // n/m: one share of the levels
server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage();
  const errors = [];
  let cur = '';
  page.on('pageerror', e => errors.push(`${cur}: ${e.message}`));
  page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && /\[ACHORADO|\[audio|Error/.test(m.text())) errors.push(`${cur}: ${m.text().split('\n')[0]}`); });
  for (const [file, id, extra, ownEngine] of LEVELS.filter((l, i) => i % SHARE[1] === SHARE[0])) {
    for (const view of ownEngine ? [''] : ['iso=1', 'vista=1p']) {
      const q = [extra, view, 'cuerpos=0'].filter(Boolean).join('&');
      cur = `${file}?${q}`;
      await page.goto(`http://localhost:${port}/${cur}`);
      await page.waitForTimeout(1200);
      const r = await page.evaluate(async ({ id, fp }) => {
        const A = ACH.audio, wait = ms => new Promise(r => setTimeout(r, ms));
        if (window.ACH && ACH.gente3d) ACH.gente3d.P.on = 0;
        A.unlock();
        await wait(200);
        try { if (ACH.debug && ACH.debug.start) ACH.debug.start(); } catch (e) { /* own engine */ }
        await wait(900);
        const out = { state: A.ctx && A.ctx.state, space: A.space(), level: A.level(), expect: (A.LEVEL_SPACE[id] || ['calle'])[0], yaw: A.info().listenerYaw };
        // the level's own default: on pages without stretches, or right after setLevel, before Alexander's stretch is read
        // (tramo changes are checked below)
        // taps: before the limiter (master) and at the output (after the soft clip)
        const ctx = A.ctx, pre = ctx.createAnalyser(), post = ctx.createAnalyser();
        pre.fftSize = post.fftSize = 2048;
        A.bus.master.connect(pre); A._nodes.clip.connect(post);
        const buf = new Float32Array(2048);
        let peakPre = 0, peakPost = 0, nan = 0, red = 0;
        const P = (ACH.game && ACH.game.G && ACH.game.G.player) || { x: 300, y: 300 };
        const loud = ['hit', 'kill', 'prop.break.car', 'horde', 'hit', 'guitar.break', 'olla.clong', 'moto.crash', 'player.hurt', 'hit'];
        for (let k = 0; k < 40; k++) {
          A.emit(loud[k % loud.length], { x: P.x + (k % 5) * 6, y: P.y });
          await wait(50);
          pre.getFloatTimeDomainData(buf); for (const v of buf) { if (!isFinite(v)) nan++; else peakPre = Math.max(peakPre, Math.abs(v)); }
          post.getFloatTimeDomainData(buf); for (const v of buf) { if (!isFinite(v)) nan++; else peakPost = Math.max(peakPost, Math.abs(v)); }
          red = Math.min(red, A._nodes.comp.reduction);
        }
        A.bus.master.disconnect(pre); A._nodes.clip.disconnect(post);
        Object.assign(out, { peakPre, peakPost, nan, red });
        // stretches: teleport Alexander onto one tile of each stretch the map knows and wait for the reverb to follow
        const W = ACH.world, map = A.LEVEL_SPACE[id];
        out.tramos = [];
        if (!fp && W && W.id === id && typeof W.tramoAt === 'function' && map && map[1] && ACH.debug && ACH.debug.teleport && ACH.game && ACH.game.G && ACH.game.G.player) {
          const seen = {}, T = W.T;
          for (let r = 1; r < W.ROWS - 1; r += 2) for (let c = 1; c < W.COLS - 1; c += 2) {
            const x = (c + 0.5) * T, y = (r + 0.5) * T;
            if (W.isSolidTile(c, r)) continue;
            let t = null; try { t = W.tramoAt(x, y); } catch (e) { t = null; }
            if (t && map[1][t] && !seen[t]) seen[t] = [x, y];
          }
          for (const t in seen) {
            ACH.debug.teleport(seen[t][0], seen[t][1]);
            await wait(1100);
            let tr = W.tramoAt(ACH.game.G.player.x, ACH.game.G.player.y);   // a busy machine draws few frames per second: give it up to 8 s more
            for (let q = 0; q < 80 && A.space().now !== (map[1][tr] || map[0]); q++) { await wait(100); tr = W.tramoAt(ACH.game.G.player.x, ACH.game.G.player.y); }
            const got = A.space().now;
            out.tramos.push({ tramo: t, here: tr, want: map[1][tr] || map[0], got });
          }
        }
        return out;
      }, { id, fp: view === 'vista=1p' });
      const fpOn = view === 'vista=1p' ? (r.yaw !== null ? 'yaw ok' : 'NO YAW') : '';
      const tr = r.tramos.length ? ' · tramos ' + r.tramos.map(t => `${t.here}→${t.got}${t.got === t.want ? '' : '(want ' + t.want + ')'}`).join(' ') : '';
      console.log(`${cur.padEnd(40)} ${String(r.state).padEnd(8)} space ${String(r.space.now).padEnd(9)} pre ${(20 * Math.log10(r.peakPre || 1e-9)).toFixed(1)} dB · out ${(20 * Math.log10(r.peakPost || 1e-9)).toFixed(1)} dBFS · limiter ${r.red.toFixed(1)} dB ${fpOn}${tr}`);
      if (r.state !== 'running') errors.push(`${cur}: audio did not start (${r.state})`);
      if (r.peakPost > PEAK + 1e-3) errors.push(`${cur}: output peak ${(20 * Math.log10(r.peakPost)).toFixed(2)} dBFS is over −1 dBFS`);
      if (r.nan) errors.push(`${cur}: ${r.nan} NaN samples`);
      if (view === 'vista=1p' && r.yaw === null && ACH_FP_EXPECTED(file)) errors.push(`${cur}: first person did not give the listener a facing direction`);
      if (!r.tramos.length && r.space.now !== r.expect && !(r.space.forced && id === 'viaexpresa')) {
        // a page with stretches may already have moved to the stretch Alexander starts in; only a page without them must sit on the default
        const W = r.space.now; if (!(ACH_LEVEL_HAS_TRAMOS(id))) errors.push(`${cur}: space ${W}, expected ${r.expect}`);
      }
      for (const t of r.tramos) if (t.got !== t.want) errors.push(`${cur}: in stretch ${t.here} the space is ${t.got}, expected ${t.want}`);
    }
  }
  await browser.close();
  server.close();
  if (errors.length) { console.log('FAIL\n' + errors.join('\n')); process.exit(1); }
  console.log('OK');
});
function ACH_FP_EXPECTED(file) { return !/lancha|viaexpresa/.test(file); }
function ACH_LEVEL_HAS_TRAMOS(id) { return ['barranco', 'galeon', 'jesusmaria', 'sanfelipe', 'pueblolibre', 'loreto', 'lince', 'sanisidro'].indexOf(id) >= 0; }
