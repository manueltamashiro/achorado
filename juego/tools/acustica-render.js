// Renders before/after audio of the per-place acoustics (motor.js «Espacios», v0.19) to WAV files you can listen to.
// Uses ACH.audio._offlineRender in headless Chromium: the same graph as the game (buses, reverbs, limiter), sound effects only, no music.
//   antes.wav                 the old mix: one shared wet-street reverb, screen panning, no walls
//   despues-<lugar>.wav       the same sequence in each kind of place (calle, playa, cubierta, bodega, iglesia…)
//   giro-antes.wav / giro-despues.wav   a zombie groaning from 8 spots around Alexander in first person (old: left/right of the screen; new: in front, beside, behind)
//   muro-antes.wav / muro-despues.wav   a zombie groan in the open, then the same groan behind a building of the Gambetta
// Also prints the peak of each file (the limiter keeps everything at or under −1 dBFS).
// Usage (after building dist/):  node juego/tools/acustica-render.js [output dir]   (default: juego/dist/acustica)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..', 'dist');
const outDir = path.resolve(process.argv[2] || path.join(root, 'acustica'));
fs.mkdirSync(outDir, { recursive: true });

function wav(name, b64, sr) {
  const pcm = Buffer.from(b64, 'base64'), h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(sr, 24); h.writeUInt32LE(sr * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(path.join(outDir, name), Buffer.concat([h, pcm]));
}

const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  fs.createReadStream(f).pipe(res);
});

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  // a seeded Math.random from the start (sfx.js keeps its own reference to it), reset before each render: same groans, same footsteps
  await page.addInitScript(() => {
    let seed = 1; window.__seed = n => { seed = n >>> 0 || 1; };
    Math.random = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
  });
  await page.goto(`http://localhost:${port}/index.html?audio=hq`);   // desktop quality: full-length tails
  await page.waitForTimeout(1500);
  await page.evaluate(() => { try { ACH.debug.start(); } catch (e) { /* the world is enough */ } });
  await page.waitForTimeout(500);

  const jobs = await page.evaluate(() => {
    const SR = 44100;
    // a short fight in the street: footsteps, a swing, two hits, a zombie groan to the right, a dog barking far to the left, a metal clang
    const L = { x: 600, y: 400 };
    const fight = [
      { t: 0.1, emit: 'step', data: { x: L.x, y: L.y } }, { t: 0.45, emit: 'step', data: { x: L.x, y: L.y } },
      { t: 0.8, emit: 'swing', data: { x: L.x + 10, y: L.y } }, { t: 0.95, emit: 'hit', data: { x: L.x + 20, y: L.y } },
      { t: 1.9, emit: 'zombie.idle', data: { x: L.x + 150, y: L.y } },
      { t: 3.0, emit: 'dog.bark', data: { x: L.x - 260, y: L.y - 60 } },
      { t: 3.9, emit: 'prop.hit.metal', data: { x: L.x - 40, y: L.y } },
      { t: 4.5, emit: 'swing', data: { x: L.x + 10, y: L.y } }, { t: 4.62, emit: 'hit', data: { x: L.x + 20, y: L.y } }
    ];
    const lis = { x: L.x, y: L.y };   // no walls here: only the place changes
    const out = [{ file: 'antes.wav', script: fight, secs: 6.5, opts: { legacy: true, listener: { x: L.x, y: L.y } } }];
    Object.keys(ACH.audio.SPACES).forEach(s => out.push({ file: 'despues-' + s + '.wav', script: fight, secs: 6.5, opts: { space: s, listener: lis } }));
    // first person: the listener looks east (yaw 0) and the same zombie groans from 8 spots around him, 110 px away:
    // in front, front-right, right, behind-right, behind, behind-left, left, front-left
    const R = 110, turn = [];
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; turn.push({ t: 0.1 + k * 1.1, emit: 'zombie.idle', data: { x: L.x + Math.cos(a) * R, y: L.y + Math.sin(a) * R } }); }
    out.push({ file: 'giro-antes.wav', script: turn, secs: 9.6, opts: { legacy: true, listener: { x: L.x, y: L.y } } });
    out.push({ file: 'giro-despues.wav', script: turn, secs: 9.6, opts: { space: 'calle', listener: { x: L.x, y: L.y, yaw: 0, ex: L.x, ey: L.y } } });
    // a wall: find a spot on the Gambetta with an open line and one with a building in between, at the same distance
    const W = ACH.world, T = W.T, solid = (x, y) => W.isSolidTile(Math.floor(x / T), Math.floor(y / T));
    let wall = null;
    const dirs = []; for (let k = 0; k < 16; k++) dirs.push([Math.cos(k * Math.PI / 8), Math.sin(k * Math.PI / 8)]);
    const walk = (ex, ey, dx, dy) => { let run = 0, best = 0; for (let k = 1; k < 30; k++) { if (solid(ex + dx * 5 * k, ey + dy * 5 * k)) { run++; best = Math.max(best, run); } else run = 0; } return best; };
    const inside = (x, y) => x > 0 && y > 0 && x < W.W && y < W.H && !solid(x, y);
    for (let r = 2; r < W.ROWS - 2 && !wall; r++) for (let c = 2; c < W.COLS - 2 && !wall; c++) {
      const ex = (c + 0.5) * T, ey = (r + 0.5) * T;
      if (solid(ex, ey)) continue;
      let open = null, behind = null;
      for (const [dx, dy] of dirs) {
        const x = ex + dx * 150, y = ey + dy * 150;
        if (!inside(x, y)) continue;
        const w = walk(ex, ey, dx, dy);
        if (!open && w === 0) open = [x, y];
        if (!behind && w >= 6) behind = [x, y];
      }
      if (open && behind) wall = { ex, ey, open, behind };
    }
    if (wall) {
      const g = [{ t: 0.2, emit: 'zombie.idle', data: { x: wall.open[0], y: wall.open[1] } }, { t: 2.4, emit: 'zombie.idle', data: { x: wall.behind[0], y: wall.behind[1] } }];
      out.push({ file: 'muro-antes.wav', script: g, secs: 4.6, opts: { legacy: true, level: 'gambetta', listener: { x: wall.ex, y: wall.ey } } });
      out.push({ file: 'muro-despues.wav', script: g, secs: 4.6, opts: { level: 'gambetta', space: 'calle', listener: { x: wall.ex, y: wall.ey, ex: wall.ex, ey: wall.ey } } });
    }
    window.__jobs = out; window.__SR = SR;
    window.requestAnimationFrame = () => 0;   // stop the game loop: it would use Math.random while the renders run
    return out.map(j => j.file);
  });

  console.log('Writing to ' + outDir);
  for (let i = 0; i < jobs.length; i++) {
    const r = await page.evaluate(async (i) => {
      const j = window.__jobs[i];
      j.opts.sr = window.__SR;
      // the same random choices in every file (which groan, which footstep), so before and after differ only by the acoustics
      window.__seed(0x2545f491);
      const buf = await ACH.audio._offlineRender(j.script, j.secs, j.opts);
      const n = buf.length, a = buf.getChannelData(0), b = buf.getChannelData(1), pcm = new Int16Array(n * 2);
      let peak = 0, nan = 0;
      for (let k = 0; k < n; k++) {
        const l = a[k], r = b[k];
        if (!isFinite(l) || !isFinite(r)) { nan++; continue; }
        peak = Math.max(peak, Math.abs(l), Math.abs(r));
        pcm[2 * k] = Math.max(-32768, Math.min(32767, Math.round(l * 32767))); pcm[2 * k + 1] = Math.max(-32768, Math.min(32767, Math.round(r * 32767)));
      }
      let s = ''; const u8 = new Uint8Array(pcm.buffer); for (let k = 0; k < u8.length; k += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(k, k + 0x8000));
      return { file: j.file, b64: btoa(s), peak, nan, sr: buf.sampleRate };
    }, i);
    wav(r.file, r.b64, r.sr);
    const db = r.peak > 0 ? (20 * Math.log10(r.peak)).toFixed(1) : '-inf';
    console.log(`${r.file.padEnd(26)} peak ${db} dBFS${r.nan ? '  NaN samples: ' + r.nan : ''}`);
    if (r.peak > Math.pow(10, -1 / 20) + 1e-3 || r.nan) errors.push(`${r.file}: peak ${db} dBFS, NaN ${r.nan}`);
  }
  await browser.close();
  server.close();
  if (errors.length) { console.log('FAIL\n' + errors.join('\n')); process.exit(1); }
  console.log('OK');
});
