// Combat-style check (ESGRIMA.md): bat combo, katana chop, thrust push, guard, parry, dodge and slide, driven through real key events.
// Usage:  node juego/tools/pelea-check.js [--src]      (--src: the sources, no build needed; default: juego/dist). Exits 1 on any failure.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..', process.argv.includes('--src') ? '' : 'dist');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const server = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(path.resolve(root)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});

function suite(fp) {   // runs in the page; the frame loop is parked and the simulation advances with ACH.game.step
  const G = ACH.G, I = ACH.input, E = ACH.ent, out = [];
  window.requestAnimationFrame = () => 0;
  try { ACH.noche.force(false); ACH.dif.set('achorado'); } catch (e) { /* nada */ }
  const ok = (name, cond, info) => out.push({ name, ok: !!cond, info });
  const key = (t, c) => window.dispatchEvent(new KeyboardEvent(t, { code: c, bubbles: true }));
  const down = c => key('keydown', c), up = c => key('keyup', c), step = n => ACH.game.step(n);
  let x0 = G.player.x + 200, y0 = G.player.y;
  for (let t = 0; t < 80 && ACH.world.collideCircle(x0, y0, 60); t++) x0 += 16;
  function fresh(...zs) {
    I.reset(); try { ACH.dialogo.close(); } catch (e) { /* nada */ }
    const p = G.player; G.hitstop = 0; ACH.fx.reset && 0; step(1);
    Object.assign(p, { x: x0, y: y0, hp: 100, stamina: 100, atkT: -1, atkCD: 0, atkBuf: 0, dir: 'right', guard: 0, mercyT: 0, stunT: 0, dashT: 0, dashCD: 0, running: false, exhausted: false, kbx: 0, kby: 0 });
    if (fp) ACH.primera.S.yaw = 0;
    ACH.esgrima.reset(); G.zombies.length = 0; G.safeT = 0; G.stats = G.stats || {};
    return zs.map(d => { const z = E.makeZombie('caminante', x0 + d, y0, { loco: 'camina', noMacizo: true }); z.hp = z.hpMax = 50; z.difHp = 1; z.wT = 99; G.zombies.push(z); return z; });
  }
  const p = G.player, tap = c => { down(c); step(1); up(c); };
  const until = (f, n) => { for (let i = 0; i < n; i++) { if (f()) return i; step(1); } return -1; };
  const hit = () => { I.press('Space'); step(1); I.release('Space'); };   // the attack action itself (SPACE jumps in the realistic first person; there it is the click)
  const swing = () => { hit(); until(() => p.atkT >= 0, 20); const w = p.atkW; until(() => p.atkT < 0 && !(p.atkCD > 0), 90); return w; };

  let [z] = fresh(20), a = swing(), b = swing();
  ok('batazo: derecha y luego izquierda', a.mv === 'bat' && b.mv === 'bat' && a.side === 1 && b.side === -1, [a.mv, a.side, b.mv, b.side]);
  ok('batazo pega', z.hp < 50, z.hp);
  [z] = fresh(40); down('ShiftLeft'); down(fp ? 'KeyW' : 'KeyD'); step(6); a = swing(); up('ShiftLeft'); up(fp ? 'KeyW' : 'KeyD');
  ok('corriendo: katanazo', a.mv === 'katana', a.mv);
  let two = fresh(22, 58); z = two[0]; down('KeyN'); step(4); ok('guardia arriba', p.guard > 0, p.guard);
  let d0 = z.x - p.x, h0 = z.hp; a = swing(); step(12); up('KeyN');
  ok('en guardia: estocada que empuja', a.mv === 'estocada' && z.x - p.x > d0 + 40, [a.mv, d0, z.x - p.x]);
  ok('estocada: poco daño', h0 - z.hp > 0 && h0 - z.hp < b.dmg, h0 - z.hp);
  ok('¡bolos! al de atrás', G.stats.bolos > 0, G.stats.bolos);
  [z] = fresh(14); down('KeyN'); step(3); let pr0 = G.stats.paradas | 0; E.hurtPlayer(G, 10, { src: 'bite', from: z });
  ok('¡parada!: sin daño y zombie abierto', p.hp === 100 && (G.stats.paradas | 0) === pr0 + 1 && z.state === 'golpeado', [p.hp, z.state]);
  up('KeyN'); step(1); a = swing(); ok('tras la parada: katanazo', a.mv === 'katana', a.mv);
  [z] = fresh(14); z.state = 'golpeado'; z.stunT = 9; down('KeyN'); step(20); let st = p.stamina; E.hurtPlayer(G, 10, { src: 'bite', from: z });
  ok('guardia: tapa y gasta aliento', p.hp === 100 && p.stamina < st, [p.hp, st, p.stamina]);
  p.mercyT = 0; E.hurtPlayer(G, 10, { src: 'bite', from: { x: p.x - 14, y: p.y } }); ok('por la espalda sí duele', p.hp < 100, p.hp);
  p.mercyT = 0; p.hp = 100; p.stamina = 2; E.hurtPlayer(G, 10, { src: 'bite', from: { x: p.x + 14, y: p.y } }); ok('sin aliento se rompe', !(p.guard > 0) && p.hp < 100 && p.stunT > 0, [p.guard, p.hp]);
  up('KeyN');
  fresh(); let y = p.y; down('KeyS'); step(2); tap('KeyY'); up('KeyS'); step(16);
  ok('quite', Math.hypot(p.x - x0, p.y - y0) > 45, [p.x - x0, p.y - y]);
  fresh(); down('KeyN'); step(3); tap(fp && ACH.agrUI && ACH.agrUI.themed() ? 'Space' : 'KeyC'); step(16); up('KeyN'); ok('guardia + salto: quite para atrás', p.x - x0 < -45, p.x - x0);
  if (fp) {
    fresh(); tap('KeyD'); step(3); down('KeyD'); step(1); up('KeyD'); step(16); ok('doble toque: quite de costado', p.y - y0 > 45, p.y - y0);
    [z] = fresh(50); down('ShiftLeft'); down('KeyW'); step(8); down('KeyC'); step(1); up('KeyC'); const k = p.dashKind; step(24); up('KeyW'); up('ShiftLeft');
    ok('corriendo + C: barrida que hace caer', k === 'barrida' && (z.rk || {}).mv === 'barrida', [k, z.rk && z.rk.mv]);
    fresh(); ACH.esgrima.frame(G, 0.016); const H = ACH.esgrima.hands(); ok('dos manos en la guitarra', H.q && H.q.l === 1, H.q && H.q.l);
  }
  const bad = [p.x, p.y, p.stamina, p.hp].concat(ACH.esgrima.V.cur ? ACH.esgrima.V.cur.P.concat(ACH.esgrima.V.cur.D) : []).some(v => !isFinite(v)); ok('sin NaN', !bad);
  I.reset(); return out;
}

server.listen(0, async () => {
  const browser = await chromium.launch(); let fail = 0;
  await Promise.all([['3D', 'index.html?iso=1', false], ['primera persona', 'index.html?vista=1p', true]].map(async ([name, url, fp]) => {
    const page = await browser.newPage({ viewport: { width: 480, height: 270 } }), errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.goto(`http://localhost:${server.address().port}/${url}`); await page.waitForTimeout(1200);
    await page.evaluate(() => { Object.assign(ACH.iso3d.C, { yaw: 0, yawU: 0 }); ACH.debug.start(); });   // the 3D camera looks north: WASD = the four directions
    await page.waitForTimeout(1500);
    const res = await page.evaluate(suite, fp); errs.forEach(e => res.push({ name: 'error JS', ok: false, info: e }));
    res.forEach(r => { if (!r.ok) fail++; console.log((r.ok ? 'ok   ' : 'FALLA') + ' [' + name + '] ' + r.name + (r.ok ? '' : '  ' + JSON.stringify(r.info))); });
  }));
  await browser.close(); server.close(); console.log(fail ? fail + ' fallas' : 'todo bien'); process.exit(fail ? 1 : 0);
});
