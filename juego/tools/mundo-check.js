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
  const MUDO = `ACH.dialogo.play=function(l,o){setTimeout(()=>{try{o&&o.onDone&&o.onDone()}catch(e){}},0);return true}`;   // un diálogo para el juego y suelta las teclas: aquí no salen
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
    },
    async carros() {
      console.log('CARROS: subir, manejar, chocar, atropellar, reparar, bajar y cruzar de distrito');
      const p = await page('index'); await p.evaluate(MUDO); const K = p.keyboard, tap = async (k, d) => { await K.press(k, { delay: d || 120 }); await p.waitForTimeout(150); }, V = f => p.evaluate(f);
      const go = i => p.evaluate(i => { const C = ACH.coche, v = C.list()[i], G = ACH.G; G.zombies.length = 0; for (const [dx, dy] of [[0, 24], [0, -24], [44, 0], [-44, 0], [24, 0], [-24, 0]]) if (!ACH.world.collideCircle(v.x + dx, v.y + dy, 5)) { ACH.debug.teleport(v.x + dx, v.y + dy); return 1; } return 0; }, i);
      await go(0); await p.waitForTimeout(300); ok(/subir/.test(await V(() => ACH.armas.prompt(ACH.G) || '')), 'junto al mototaxi dice E subir'); await tap('KeyE'); ok(await V(() => ACH.coche.on()), 'E: adentro del mototaxi');
      const a = await V(() => { const v = ACH.coche.v(); v.ang = 0; return [v.x, v.y]; }); await K.down('KeyD'); await p.waitForTimeout(900); const sp = await V(() => ACH.coche.v().sp); await K.up('KeyD'); const b = await V(() => { const v = ACH.coche.v(), q = ACH.G.player; return [v.x, v.y, Math.hypot(q.x - v.x, q.y - v.y)]; });
      ok(b[0] - a[0] > 40 && sp > 60 && b[2] < 1, 'anda (' + Math.round(b[0] - a[0]) + ' px, ' + Math.round(sp) + ' px/s) y lleva a Alexander');
      await V(() => { const v = ACH.coche.v(), G = ACH.G; v.ang = Math.PI; v.sp = 150; G.zombies.length = 0; const z = window.__z = ACH.ent.makeZombie('caminante', v.x + Math.cos(v.ang) * 48, v.y + Math.sin(v.ang) * 48); G.zombies.push(z); window.__h = z.hp; });
      { await K.down('KeyA'); await p.waitForTimeout(700); await K.up('KeyA'); ok(await V(() => __z.hp < __h || __z.state === 'muerto'), 'atropella a un zombie'); } await V(() => { ACH.G.zombies.length = 0; }); await K.down('Space'); await p.waitForTimeout(900); await K.up('Space'); ok(Math.abs(await V(() => ACH.coche.v() ? ACH.coche.v().sp : 0)) < 40, 'el freno de mano para ' + JSON.stringify(await V(() => [ACH.G.state, ACH.coche.v() && ACH.coche.v().sp | 0, !!(ACH.dialogo && ACH.dialogo.active())])));
      const h = await V(() => { const G = ACH.G, x = G.player.hp; ACH.ent.hurtPlayer(G, 10, { src: 'zombie', from: { x: G.player.x + 9, y: G.player.y } }); return x - G.player.hp; }); ok(h <= 7, 'adentro el golpe llega a medias (' + h + ')'); await tap('KeyE'); ok(!await V(() => ACH.coche.on()) && !await V(() => ACH.world.collideCircle(ACH.G.player.x, ACH.G.player.y, 4)), 'E: baja a un sitio libre');
      const r = await V(() => ACH.coche.list().findIndex(v => v.roto)); await go(r); await p.waitForTimeout(300); await tap('KeyE'); ok(await V(i => 0, 0) === 0 && await p.evaluate(i => ACH.coche.list()[i].roto && !ACH.coche.on(), r), 'malogrado: sin material no anda');
      await p.evaluate(i => { const n = ACH.coche.T[ACH.coche.list()[i].t].need; for (const k in n) ACH.inv.add(k, n[k]); }, r); const m0 = await V(() => ACH.inv.count('chatarra')); await tap('KeyE'); await p.waitForTimeout(3200); ok(await p.evaluate(i => !ACH.coche.list()[i].roto, r) && await V(() => ACH.inv.count('chatarra')) < m0, 'con chatarra y jebe queda reparado (y los gasta)'); await tap('KeyE'); ok(await V(() => ACH.coche.on()), 'y ya se sube');
      await V(() => { const m = ACH.mundo.list().find(q => q.id === 'lamarina'), v = ACH.coche.v(); v.x = ACH.G.player.x = m.ix - 60; v.y = ACH.G.player.y = m.iy; v.ang = 0; v.sp = 90; }); await K.down('KeyD'); const c = await wait(p, () => window.ACH && ACH.mundo && ACH.mundo.here() === 'pueblolibre' && ACH.G && ACH.G.state === 'playing', 15000); await K.up('KeyD'); await p.waitForTimeout(600);
      ok(c && await V(() => ACH.coche.on() && ACH.coche.v().t === 'tico'), 'cruza a Pueblo Libre en el mismo carro'); ok(!p.errs.length, 'sin errores ' + p.errs.join(' | '));
    },
    async botes() {
      console.log('BOTES: nadar, subir, navegar, bajar');
      for (const u of ['barranco', 'galeon']) {
        const p = await page(u), K = p.keyboard, V = f => p.evaluate(f); await p.evaluate(MUDO);
        const o = await V(() => { const C = ACH.coche, b = C.list().find(v => v.t === 'bote'), W = ACH.world; ACH.G.zombies.length = 0; let best = null; for (let r = 30; r < 200; r += 4) for (let a = 0; a < 6.28; a += 0.2) { const x = b.x + Math.cos(a) * r, y = b.y + Math.sin(a) * r; if (!C.sea(x, y) && !W.collideCircle(x, y, 6) && !best && ACH.mundo.list().every(m => Math.hypot(m.x - x, m.y - y) > 110)) for (const [k, dx, dy] of [['KeyA', -1, 0], ['KeyD', 1, 0], ['KeyW', 0, -1], ['KeyS', 0, 1]]) if (C.sea(x + dx * 12, y + dy * 12) && C.sea(x + dx * 28, y + dy * 28)) best = [x, y, k]; } if (best) ACH.debug.teleport(best[0], best[1]); return best; });
        if (!ok(o, u + ': hay orilla cerca del bote')) continue; await p.waitForTimeout(300); await K.down(o[2]); const n = await wait(p, () => ACH.coche.swimming(), 4000); await p.waitForTimeout(300); await K.up(o[2]); ok(n, u + ': camina al agua y nada');
        for (let i = 0; i < 60; i++) { const d = await V(() => { const b = ACH.coche.list().find(v => v.t === 'bote'), q = ACH.G.player; return ACH.coche.S.near === b ? null : [b.x - q.x, b.y - q.y]; }); if (!d) break; const k = Math.abs(d[0]) > Math.abs(d[1]) ? (d[0] > 0 ? 'KeyD' : 'KeyA') : (d[1] > 0 ? 'KeyS' : 'KeyW'); await K.press(k, { delay: 180 }); }
        ok(await V(() => ACH.coche.S.near && ACH.coche.S.near.t === 'bote'), u + ': llega nadando al bote'); await K.press('KeyE', { delay: 120 }); await p.waitForTimeout(150); ok(await V(() => ACH.coche.on() && ACH.coche.v().t === 'bote' && !ACH.coche.swimming()), u + ': E: a bordo');
        const s = await V(() => { const v = ACH.coche.v(); return [v.x, v.y]; }); for (const k of ['KeyA', 'KeyD', 'KeyW', 'KeyS']) { await K.down(k); await p.waitForTimeout(700); await K.up(k); } const e = await V(() => { const v = ACH.coche.v(); return v ? [v.x, v.y, ACH.coche.sea(v.x, v.y)] : null; }); ok(e && Math.hypot(e[0] - s[0], e[1] - s[1]) > 12 && e[2], u + ': navega sin salirse del agua (' + (e ? Math.round(Math.hypot(e[0] - s[0], e[1] - s[1])) : '?') + ' px)');
        await p.waitForTimeout(500); await K.press('KeyE', { delay: 120 }); await p.waitForTimeout(200); ok(await V(() => !ACH.coche.on()), u + ': E: baja (' + (await V(() => ACH.coche.swimming()) ? 'al agua' : 'a tierra') + ')'); ok(!p.errs.length, u + ' sin errores ' + p.errs.join(' | '));
      }
    }
  };
  for (const k in T) if (!only.length || only.includes(k)) { try { await T[k](); } catch (e) { ok(false, k + ': ' + e.message.split('\n')[0]); } }
  await b.close(); srv.close(); console.log(bad ? bad + ' problemas' : 'todo bien'); process.exit(bad ? 1 : 0);
})();
