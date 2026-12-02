// Smoke test: serves juego/dist/ and loads every page in headless Chromium,
// failing on any uncaught JavaScript error or on an error the game catches and logs ("[ACHORADO ..." warnings).
// Usage (after building dist/):  node juego/tools/smoke-test.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..', 'dist');
const pages = ['index.html', 'miraflores.html', 'costaverde.html', 'barranco.html', 'jesusmaria.html', 'sanfelipe.html', 'pueblolibre.html', 'loreto.html', 'pueblolibre.html?lang=en', 'loreto.html?lang=ja', 'viaexpresa.html', 'cima.html',
  'index.html?lang=en', 'index.html?lang=ja',   // v0.16: idioma.js (IDIOMAS.md)
  'index.html?iso=1',   // v0.18: vista 3D isométrica (ISO3D.md)
  'index.html?vista=1p'];   // vista en primera persona de la Gambetta (PRIMERA-PERSONA.md)

const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split('?')[0].split('#')[0]));
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  fs.createReadStream(f).pipe(res);
});

server.listen(0, async () => {
  const port = server.address().port;
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(`${page.url()}: ${e.message}`));
  page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && /\[ACHORADO|Error/.test(m.text())) errors.push(`${page.url()}: ${m.text().split('\n')[0]}`); });
  for (const p of pages) {
    await page.goto(`http://localhost:${port}/${p}`);
    await page.waitForTimeout(1500);
    // 3D view (ISO3D.md): play the Gambetta in 3D for a moment, walk past the buildings of both sidewalks, then switch back to 2D
    if (p === 'index.html?iso=1') {
      const iso = await page.evaluate(() => { try { ACH.debug.start(); return ACH.iso3d.on(); } catch (e) { return String(e); } });
      if (iso !== true) errors.push(`${p}: 3D view did not turn on (${iso}; ${await page.evaluate(() => JSON.stringify(ACH.iso3d && ACH.iso3d.stats()))})`);
      for (const [x, y] of [[30, 12], [14, 37], [100, 25], [122, 12]]) {
        await page.evaluate(([x, y]) => { ACH.debug.teleport(x * 16, y * 16); }, [x, y]);
        await page.waitForTimeout(400);
      }
      await page.evaluate(() => ACH.iso3d.set(false));
      await page.waitForTimeout(300);
    }
    // Barranco: visit the bridges and the peña (their drawing code only runs when they are on screen)
    if (p === 'barranco.html') {
      for (const place of ['bajadaPie', 'bajoPuente', 'puenteMedio', 'penaPuerta']) {
        await page.evaluate(pl => { try { ACH.debug.br.tp(pl); } catch (e) { /* no debug API */ } }, place);
        await page.waitForTimeout(400);
      }
    }
    // Jesús María: walk the route (the bosses' and survivors' drawing code only runs on screen)
    if (p === 'jesusmaria.html' || p === 'sanfelipe.html') {
      const places = p === 'jesusmaria.html' ? ['patio', 'fray', 'feria', 'etelvina', 'pancho', 'jefe'] : ['aurelio', 'hipodromo', 'gladys', 'avenida', 'marisol', 'jefe'];
      for (const place of places) {
        await page.evaluate(pl => { try { ACH.debug.jm.tp(pl); } catch (e) { /* no debug API */ } }, place);
        await page.waitForTimeout(400);
      }
    }
    // Pueblo Libre: walk the route (the roofs, facades and interiors only draw on screen)
    if (p === 'pueblolibre.html' || p === 'loreto.html') {
      const places = p === 'pueblolibre.html' ? ['plaza', 'iglesiaPuerta', 'iglesia', 'tabernaPuerta', 'salon', 'bodega', 'jefe'] : ['patio', 'caballo', 'cuartel', 'mercadoPuerta', 'pasadizo', 'jefe'];
      for (const place of places) {
        await page.evaluate(pl => { try { ACH.debug.pl.tp(pl); } catch (e) { /* no debug API */ } }, place);
        await page.waitForTimeout(400);
      }
    }
    // Vía Expresa: drive the route and fight the boss (spawning and drawing only run while playing)
    if (p === 'viaexpresa.html') {
      for (const place of ['inicio', 'javierprado', 'angamos', 'benavides', 'jefe']) {
        await page.evaluate(pl => { try { ACH.debug.vx.god(true); ACH.debug.vx.tp(pl); } catch (e) { /* no debug API */ } }, place);
        await page.waitForTimeout(1200);
      }
      await page.evaluate(() => { try { ACH.debug.vx.win(); } catch (e) { /* no debug API */ } });
      await page.waitForTimeout(800);
    }
    // First-person view of the Gambetta (js/engine/primera.js): play it, look around, walk, swing, go east into the night, use Q
    if (p === 'index.html?vista=1p') {
      const r = await page.evaluate(async () => {
        const wait = ms => new Promise(res => setTimeout(res, ms)), I = ACH.input;
        try { ACH.debug.start(); } catch (e) { return 'start: ' + e.message; }
        await wait(400);
        const shut = async () => { for (let k = 0; k < 6; k++) { try { if (ACH.dialogo.active()) ACH.dialogo.close(); } catch (e) { /* nada */ } await wait(40); } };
        await shut();
        if (!ACH.primera || !ACH.primera.active()) return 'first-person view did not turn on';
        for (const [x, y, yaw] of [[null, null, 0], [null, null, 90], [null, null, 180], [null, null, -90], [680, 230, -90], [1300, 470, 0], [1950, 215, -90]]) {
          if (x !== null) ACH.debug.teleport(x, y);
          ACH.primera.look(yaw, 0); await wait(150); await shut();
        }
        I.press('KeyW'); await wait(250); I.release('KeyW');
        I.press('Space'); await wait(60); I.release('Space'); await wait(300);
        try { ACH.debug.night(true); } catch (e) { /* sin noche */ }
        ACH.G.qT = 2; await wait(400);
        const st = ACH.primera.stats();
        return st.active && st.ms > 0 ? true : 'no first-person frames (' + JSON.stringify(st) + ')';
      });
      if (r !== true) errors.push(`${p}: ${r}`);
    }
    // Boss farewell cutscenes (js/cine/despedida*.js): play each one this page has, frozen, through its three shots
    const cines = { 'index.html': ['chofer', 'presidenta'], 'miraflores.html': ['chancaca'], 'costaverde.html': ['wantan'], 'jesusmaria.html': ['caserita'],
      'sanfelipe.html': ['guardia'], 'pueblolibre.html': ['tinajon'], 'loreto.html': ['general'] }[p.split('?')[0]] || [];
    for (const id of cines) {
      const ok = await page.evaluate(id => { try { return !!(ACH.despedida && ACH.despedida.FICHAS[id] && ACH.despedida.play(id, { freeze: true, t: 2 })); } catch (e) { return String(e); } }, id);
      if (ok !== true) { errors.push(`${p}: despedida '${id}' did not play (${ok})`); continue; }
      for (const t of [2, 4.5, 7, 11, 13]) { await page.evaluate(t => ACH.despedida.debug.render(t), t); await page.waitForTimeout(120); }
      await page.evaluate(() => ACH.despedida.stop());
    }
    console.log(`ok  ${p}  (${await page.title()})`);
  }
  await browser.close();
  server.close();
  if (errors.length) { console.error('JS errors:\n' + errors.join('\n')); process.exit(1); }
  console.log('No JS errors.');
});
