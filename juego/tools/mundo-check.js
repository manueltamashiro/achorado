// node tools/mundo-check.js [--src] [--only=calles|portal|camara|rumbo|carros|botes|armas] — el mundo abierto (MUNDO-ABIERTO.md), con teclas de verdad.
// Sin --src usa dist/. Cada parte es independiente: se pueden correr varias a la vez.
const http = require('http'), fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const SRC = process.argv.includes('--src'), only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const root = path.join(__dirname, '..', SRC ? '' : 'dist'), MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let bad = 0; const ok = (c, t) => { console.log((c ? '  ok   ' : '  MAL  ') + t); if (!c) bad++; return c; };
const ALL = ['index', 'miraflores', 'costaverde', 'barranco', 'jesusmaria', 'sanfelipe', 'pueblolibre', 'loreto', 'lince', 'galeon', 'sanisidro'];
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch();
  const Q = 'realista=0&vista=2d&terror=0&film=0';
  async function page(u, q) { const c = await b.newContext({ viewport: { width: 960, height: 540 } }), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto(base + u + '.html?' + (q || Q)); await ready(p); await p.evaluate(START); return p; }
  async function ready(p) { await p.waitForFunction(() => window.ACH && ACH.G && ACH.G.player && ACH.mundo, null, { timeout: 30000 }); await p.waitForTimeout(500); }
  const START = `(()=>{ACH.debug.start();try{ACH.dialogo.close()}catch(e){};ACH.G.zombies.length=0;return 1})()`;
  const st = p => p.evaluate(() => { const q = ACH.G.player; return { lv: ACH.mundo.here(), s: ACH.G.state, x: q.x, y: q.y, hp: q.hp }; });
  async function wait(p, f, t) { try { await p.waitForFunction(f, null, { timeout: t || 6000 }); return true; } catch (e) { return false; } }
  const T = {
    async calles() {
      console.log('CALLES: de un distrito al vecino caminando');
      const p = await page('index'); await p.evaluate(() => { ACH.inv.add('sencillo', 7); ACH.G.player.hp = 61; const m = ACH.mundo.list().find(q => q.id === 'lamarina'); ACH.debug.teleport(m.ix, m.iy); });
      await p.waitForTimeout(1500); await p.keyboard.down('KeyD'); const go = await wait(p, () => window.ACH && ACH.mundo && ACH.mundo.here() === 'pueblolibre' && ACH.G && ACH.G.state === 'playing', 15000); await p.keyboard.up('KeyD');
      ok(go, 'Gambetta → Pueblo Libre por la Av. La Marina, sin escena de entrada'); if (!go) { console.log(await st(p).catch(() => '?')); return; }
      const s = await p.evaluate(() => { const m = ACH.mundo.list().find(q => q.id === 'lamarina'), q = ACH.G.player; return { d: Math.hypot(q.x - m.x, q.y - m.y), hp: q.hp, n: ACH.inv.count('sencillo') }; });
      ok(s.d < 70, 'aparece en la boca de la calle (a ' + Math.round(s.d) + ' px)'); ok(s.hp === 61 && s.n >= 7, 'lleva la vida y la mochila (' + s.hp + ', ' + s.n + ')');
      await p.evaluate(() => { ACH.partida.flag('pueblolibre.jefe', true); }); await p.waitForTimeout(1400); await p.keyboard.down('KeyW'); const back = await wait(p, () => window.ACH && ACH.mundo && ACH.mundo.here() === 'gambetta' && ACH.G && ACH.G.state === 'playing', 15000); await p.keyboard.up('KeyW'); ok(back, 'y de vuelta a la Gambetta');
      await p.evaluate(() => { const m = ACH.mundo.list().find(q => q.id === 'lamarina'); ACH.debug.teleport(m.ix, m.iy); }); await p.waitForTimeout(1400); await p.keyboard.down('KeyD'); await wait(p, () => window.ACH && ACH.mundo && ACH.mundo.here() === 'pueblolibre' && ACH.G && ACH.G.state === 'playing', 15000); await p.keyboard.up('KeyD');
      ok(await p.evaluate(() => ACH.partida.flag('pueblolibre.jefe') === true && ACH.mundo.portals().length > 0), 'el jefe vencido sigue vencido y hay portal'); await p.waitForTimeout(2500); ok((await st(p)).s === 'playing', 'nada se dispara solo al volver'); ok(!p.errs.length, 'sin errores ' + p.errs.join(' | ')); await p.context().close();
    },
    async portal() {
      console.log('PORTAL: ganar, quedarse y viajar');
      for (const u of ['loreto', 'costaverde']) {
        const p = await page(u); await p.evaluate(() => { const id = ACH.mundo.here(); ACH.viaje.setDone(id); ACH.partida.flag(id + (id === 'costaverde' ? '.chef' : '.jefe'), true); ACH.debug.win(); }); await p.waitForTimeout(900); ok((await st(p)).s === 'won', u + ': cartel de victoria'); await p.keyboard.press('KeyE'); await p.waitForTimeout(500); ok((await st(p)).s === 'playing', u + ': E = quedarse en el barrio');
        const n = await p.evaluate(() => { const L = ACH.mundo.portals(), q = L[L.length - 1]; if (!q) return 0; ACH.debug.teleport(q.x, q.y + 6); return ACH.mundo.portals().length; }); ok(n > 0, u + ': ' + n + ' portales'); await p.waitForTimeout(700); await p.keyboard.press('KeyE', { delay: 120 }); await p.waitForTimeout(400); ok(await p.evaluate(() => ACH.saltos.isOpen()), u + ': E abre el portal');
        await p.keyboard.press('Enter'); const nx = await p.evaluate(() => ACH.mundo.NEXT[ACH.mundo.here()]).catch(() => ''); const fin = await wait(p, n => false, 2500); void fin; const url = p.url(); ok(u === 'loreto' ? /viaexpresa/.test(url) : /barranco/.test(url), u + ': el primero es el siguiente distrito (' + nx + ') → ' + path.basename(url.split('#')[0])); ok(!p.errs.length, 'sin errores ' + p.errs.join(' | ')); await p.context().close();
      }
    },
    async rumbo() {
      console.log('RUMBO: destino, ruta y bocas en cada distrito');
      await Promise.all(ALL.map(async (u, i) => { await new Promise(r => setTimeout(r, i * 250)); const p = await page(u); await wait(p, () => ACH.rumbo.S.left > 0, 15000);
        const r = await p.evaluate(async () => { const R = ACH.rumbo, G = ACH.G, o = { d: !!R.dest(), left: R.S.left, n: (R.route() || []).length, mal: [] }; const x = G.player.x, y = G.player.y; for (const m of ACH.mundo.list()) { R.goTo(m.ix, m.iy); await new Promise(r => setTimeout(r, 300)); if (R.S.go && R.left(x, y) < 0) o.mal.push(m.id); } o.m = ACH.mundo.list().length; return o; });
        ok(r.d && r.left > 0 && r.n > 1, `${u}: destino a ${Math.round(r.left / 11)} m`); ok(r.m > 0 && !r.mal.length, `${u}: ${r.m} calles al vecino, todas alcanzables ${r.mal}`); ok(!p.errs.length, u + ' sin errores ' + p.errs.join(' | ')); await p.context().close(); }));
    }
  };
  for (const k in T) if (!only.length || only.includes(k)) { try { await T[k](); } catch (e) { ok(false, k + ': ' + e.message.split('\n')[0]); } }
  await b.close(); srv.close(); console.log(bad ? bad + ' problemas' : 'todo bien'); process.exit(bad ? 1 : 0);
})();
