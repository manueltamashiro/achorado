// Smoke test: serves juego/dist/ and loads every page in headless Chromium,
// failing on any uncaught JavaScript error or on an error the game catches and logs ("[ACHORADO ..." warnings).
// Usage (after building dist/):  node juego/tools/smoke-test.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..', 'dist');
const pages = ['index.html', 'miraflores.html', 'costaverde.html', 'barranco.html', 'jesusmaria.html', 'sanfelipe.html', 'pueblolibre.html', 'loreto.html', 'sanisidro.html', 'pueblolibre.html?lang=en', 'loreto.html?lang=ja', 'sanisidro.html?lang=en', 'sanisidro.html?lang=ja', 'viaexpresa.html', 'cima.html',
  'galeon.html', 'lancha.html', 'galeon.html?lang=en', 'lancha.html?lang=ja',   // CHORRILLOS.md
  'lince.html', 'lince.html?lang=en', 'lince.html?lang=ja',   // LINCE.md
  'concierto.html', 'concierto.html?lang=en', 'concierto.html?lang=ja',   // HISTORIA.md: el final
  'index.html?lang=en', 'index.html?lang=ja',   // v0.16: idioma.js (IDIOMAS.md)
  'index.html?iso=1',   // v0.18: vista 3D isométrica (ISO3D.md)
  'index.html?vista=1p',   // vista en primera persona de la Gambetta (PRIMERA-PERSONA.md)
  'index.html?vista=3p',   // tercera persona (MUNDO-ABIERTO.md)
  'index.html?vista=1p&webgl=1', 'index.html?realista=1&iso=1&webgl=1'];   // AGRESTE.md «WebGL 2»: the WebGL 1 fallback (every other page runs WebGL 2)
// The 3D and first-person views on every other street level (ISO3D.md, PRIMERA-PERSONA.md): the Cerro (index.html, level 'cerro') and each level page
const VIEW_LEVELS = [['index.html', 'cerro'], ['miraflores.html'], ['costaverde.html'], ['barranco.html'], ['jesusmaria.html'], ['sanfelipe.html'], ['pueblolibre.html'], ['loreto.html'], ['galeon.html'], ['lince.html'], ['sanisidro.html']];
for (const [f, lvl] of VIEW_LEVELS) for (const v of ['iso=1', 'vista=1p']) pages.push(`${f}?${v}${lvl ? '&nivel=' + lvl : ''}`);
// AGRESTE.md «La vista 3D», «Las personas»: the realistic 3D view and the sculpted people, forced on (the test machine has no GPU)
for (const [f, lvl] of [['index.html']].concat(VIEW_LEVELS)) pages.push(`${f}?realista=1&iso=1${lvl ? '&nivel=' + lvl : ''}`);
// LINCE.md: lince.html se agrega mientras se construye; si todavía no está en dist/, se salta (y se dice)
for (let i = pages.length - 1; i >= 0; i--) if (pages[i].startsWith('lince.html') && !fs.existsSync(path.join(root, 'lince.html'))) { console.log('SKIP ' + pages[i] + ' (lince.html todavía no existe)'); pages.splice(i, 1); }
// node juego/tools/smoke-test.js 1/3 → only the first of three equal shares (run them at the same time; any number of shares works)
const part = /^(\d+)\/(\d+)$/.exec(process.argv[2] || '');
if (part) { const mine = pages.filter((p, i) => i % +part[2] === +part[1] - 1); pages.length = 0; pages.push(...mine); }
const viewPage = p => !/realista=1/.test(p) && /[?&]nivel=|^(?!index\.html).*[?&](iso=1|vista=1p)/.test(p);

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
    await page.goto(`http://localhost:${port}/${p}`, { timeout: 75000 });   // the 3D pages take 20–30 s to start without a GPU when other tests share the machine
    await page.waitForTimeout(1500);
    if (!/realista=1/.test(p)) await page.evaluate(() => { if (window.ACH && ACH.gente3d) ACH.gente3d.P.on = 0; });   // sculpting people keeps every core busy: only the realista=1 pages test it
    // 3D view (ISO3D.md): play the Gambetta in 3D for a moment, walk past the buildings of both sidewalks, then switch to first person
    if (p === 'index.html?iso=1') {
      const iso = await page.evaluate(() => { try { ACH.debug.start(); return ACH.iso3d.on(); } catch (e) { return String(e); } });
      if (iso !== true) errors.push(`${p}: 3D view did not turn on (${iso}; ${await page.evaluate(() => JSON.stringify(ACH.iso3d && ACH.iso3d.stats()))})`);
      for (const [x, y] of [[30, 12], [14, 37], [100, 25], [122, 12]]) {
        await page.evaluate(([x, y]) => { ACH.debug.teleport(x * 16, y * 16); }, [x, y]);
        await page.waitForTimeout(400);
      }
      const rl = await page.evaluate(() => ACH.iso3d.stats().relief);   // the painted stairs and the S2 rooftop (ISO3D.md «Relieve»)
      if (!rl || rl[1] - rl[0] < 50) errors.push(`${p}: no 3D relief on the Gambetta (${JSON.stringify(rl)})`);
      const m3 = await page.evaluate(() => [ACH.iso3d.stats().models, ACH.modelos3d && ACH.modelos3d.stats()]);   // ISO3D.md «Modelos 3D (v5)»
      if (!(m3[0] > 0) || !m3[1] || !(m3[1].chars > 0) || m3[1].fails) errors.push(`${p}: 3D models missing or broken (${JSON.stringify(m3)})`);
      const fp = await page.evaluate(async () => { ACH.iso3d.set(false); await new Promise(f => setTimeout(f, 600)); return !ACH.iso3d.on() && ACH.primera.active() && ACH.primera.stats().ms > 0; });
      if (!fp) errors.push(`${p}: turning the 3D view off does not lead to first person`);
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
    // San Isidro: walk the route, ride the elevator of the Torre Lucro up to the helipad and fight the CEO a little
    if (p === 'sanisidro.html') {
      await page.evaluate(async () => { const wait = ms => new Promise(res => setTimeout(res, ms)); try { ACH.debug.start(); ACH.debug.si.god(true); } catch (e) { /* no debug API */ } await wait(400); for (let k = 0; k < 8; k++) { try { if (ACH.dialogo.active()) ACH.dialogo.close(); } catch (e) { /* nada */ } await wait(60); } });
      for (const place of ['jp', 'begonias', 'paseo', 'olivar', 'laguna', 'huaca', 'caminoreal', 'golf', 'green', 'plaza', 'lobby', 'ascensor']) {
        await page.evaluate(pl => { try { ACH.debug.si.tp(pl); } catch (e) { /* no debug API */ } }, place);
        await page.waitForTimeout(400);
      }
      await page.evaluate(() => { try { ACH.debug.teleport(187.5 * 16, 53.6 * 16); } catch (e) { /* no debug API */ } });   // onto the elevator doors
      await page.waitForFunction(() => ACH.world.tramoAt(ACH.G.player.x, ACH.G.player.y) === 'helipuerto', null, { timeout: 20000 }).catch(() => 0);   // the elevator ride takes 2.2 s, plus the frames a busy machine loses; checked below
      await page.waitForTimeout(700);   // the fade
      const r = await page.evaluate(async () => {
        const wait = ms => new Promise(res => setTimeout(res, ms));
        const W = ACH.world, p = ACH.G.player;
        if (W.tramoAt(p.x, p.y) !== 'helipuerto') return 'the elevator did not reach the helipad (' + W.tramoAt(p.x, p.y) + ', ' + ACH.G.state + ', hp ' + p.hp + ')';
        for (let k = 0; k < 8; k++) { try { if (ACH.dialogo.active()) ACH.dialogo.close(); } catch (e) { /* nada */ } await wait(60); }
        try { ACH.debug.si.god(true); } catch (e) { /* nada */ }
        await wait(2500);
        const st = ACH.debug.si.jefe.state();
        return st.state === 'pelea' || 'the CEO fight did not start (' + JSON.stringify(st) + ')';
      });
      if (r !== true) errors.push(`${p}: ${r}`);
    }
    // Vía Expresa: drive the route and fight the boss (spawning and drawing only run while playing)
    if (p === 'viaexpresa.html') {
      for (const place of ['inicio', 'javierprado', 'angamos', 'benavides', 'jefe']) {
        await page.evaluate(pl => { try { ACH.debug.vx.god(true); ACH.debug.vx.tp(pl); } catch (e) { /* no debug API */ } }, place);
        await page.waitForTimeout(1200);
      }
      await page.evaluate(() => { try { ACH.debug.vx.win(); } catch (e) { /* no debug API */ } });
      await page.waitForTimeout(800);
      await page.evaluate(() => { try { ACH.debug.vx.fin(); } catch (e) { /* no debug API */ } });   // past the drive to the exit: the ending
      await page.waitForTimeout(800);
    }
    // El galeón (CHORRILLOS.md): walk the ship (pier, deck, hold, gun deck, stern), fight both bosses, retreat, rigging
    if (p.split('?')[0] === 'galeon.html') {
      for (const place of ['malecon', 'muelle', 'cubierta', 'bodega', 'bateria', 'popa', 'jefe']) {
        await page.evaluate(pl => { try { ACH.debug.gn.god(true); ACH.debug.gn.tp(pl); } catch (e) { /* no debug API */ } }, place);
        await page.waitForTimeout(400);
      }
      await page.evaluate(() => { try { ACH.debug.gn.jefe.start(); } catch (e) { /* no debug API */ } });
      await page.waitForTimeout(1500);
      await page.evaluate(() => { try { ACH.debug.gn.jefe.win(); } catch (e) { /* no debug API */ } });
      await page.waitForTimeout(1500);
      for (const place of ['jarcia', 'cofa']) {
        await page.evaluate(pl => { try { ACH.debug.gn.tp(pl); } catch (e) { /* no debug API */ } }, place);
        await page.waitForTimeout(400);
      }
    }
    // La lancha (CHORRILLOS.md): sail the route, both bosses, win
    if (p.split('?')[0] === 'lancha.html') {
      for (const place of ['bahia', 'aguadulce', 'fork', 'barranco', 'miraflores', 'larcomar', 'jefes']) {
        await page.evaluate(pl => { try { ACH.debug.lx.god(true); ACH.debug.lx.tp(pl); } catch (e) { /* no debug API */ } }, place);
        await page.waitForTimeout(900);
      }
      await page.evaluate(() => { try { ACH.debug.lx.win(); } catch (e) { /* no debug API */ } });
      await page.waitForTimeout(800);
      await page.evaluate(() => { try { ACH.debug.lx.fin(); } catch (e) { /* no debug API */ } });   // past the fridges and the beach: the ending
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
        // realistic first person (AGRESTE.md): it must draw without errors; then turn it off to test the raycaster behind it
        const ag = async () => {
          const A = ACH.agreste; if (!A) return 'agreste.js not loaded';
          A.P.auto = false; A.Q8.scale = 0.25; A.retry(); A.P.on = true; const f0 = A.stats().frames;
          for (let k = 0; k < 60 && A.stats().frames < f0 + 3; k++) await wait(100);
          const st = A.stats(); if (st.failed || st.frames < f0 + 3) return 'realistic first person did not draw (' + JSON.stringify(st) + ')';
          return '';
        };
        const a1 = await ag(); if (a1) return a1;
        if (!document.documentElement.classList.contains('agr')) return 'survival theme is not on';
        I.press('KeyW'); ACH.agrUI.crouch(true); ACH.debug.night(true); await wait(500); I.release('KeyW');
        if (!ACH.G.player.agacha) return 'crouch does not hold';
        ACH.agrUI.crouch(false); const a2 = await ag(); if (a2) return 'night: ' + a2;
        ACH.agreste.P.on = false; await wait(300); if (document.documentElement.classList.contains('agr')) return 'survival theme stays on without the view';
        for (const [x, y, yaw] of [[null, null, 0], [null, null, 90], [null, null, 180], [null, null, -90], [680, 230, -90], [1300, 470, 0], [1950, 215, -90]]) {
          if (x !== null) ACH.debug.teleport(x, y);
          ACH.primera.look(yaw, 0); await wait(150); await shut();
        }
        I.press('KeyW'); await wait(250); I.release('KeyW');
        I.press('Space'); await wait(60); I.release('Space'); await wait(300);
        try { ACH.debug.night(true); } catch (e) { /* sin noche */ }
        ACH.G.qT = 2; await wait(400);
        const st = ACH.primera.stats();
        if (!(st.active && st.ms > 0)) return 'no first-person frames (' + JSON.stringify(st) + ')';
        // 3D bodies (PRIMERA-PERSONA.md «Cuerpos 3D»): a zombie of each gait in front of Alexander is drawn as a model, and the hand is 3D
        const C3 = ACH.cuerpos3d; if (!C3) return 'cuerpos3d.js not loaded';
        const p0 = ACH.G.player;
        ['camina', 'cojo', 'muletas', 'silla', 'gusano', 'cuatro', 'skate', 'bici', 'carretilla', 'moto'].forEach((l, i) => ACH.debug.spawnZ(l, p0.x + 50 + (i % 5) * 14, p0.y - 30 + Math.floor(i / 5) * 40));
        ACH.primera.look(0, 0); await wait(400);
        const c3 = C3.stats();
        return c3.models >= 5 ? true : 'no 3D bodies drawn (' + JSON.stringify(c3) + ')';
      });
      if (r !== true) errors.push(`${p}: ${r}`);
    }
    if (/realista=1/.test(p)) {
      const r = await page.evaluate(async lvl => {
        const wait = ms => new Promise(res => setTimeout(res, ms)), A = ACH.agreste, I = ACH.iso3d, N = ACH.gente3d;
        if (!A || !I || !N) return 'agreste.js, iso3d.js or gente3d.js not loaded';
        A.P.auto = false; A.Q8.scale = 0.25; ACH.modelos3d.prewarm = () => {};
        try { if (lvl) ACH.debug.level(lvl); else ACH.debug.start(); } catch (e) { return 'start: ' + e.message; }
        await wait(300);
        try { if (ACH.dialogo.active()) ACH.dialogo.close(); } catch (e) { /* nada */ }
        if (!I.real()) return 'the realistic 3D view is not on (' + JSON.stringify([I.stats(), A.stats()]) + ')';
        const f0 = I.stats().frames; for (let k = 0; k < 100 && I.stats().frames < f0 + 3; k++) await wait(100);
        if (I.stats().frames < f0 + 3 || A.stats().failed) return 'the realistic 3D view did not draw (' + JSON.stringify([I.stats(), A.stats()]) + ')';
        if (!document.documentElement.classList.contains('agr')) return 'no survival theme in 3D';
        if (Math.abs(I.C.yaw - I.C.yawU) > 25) return '3D camera at ' + I.C.yaw;
        for (let k = 0; k < 200 && !(N.stats().built > 0); k++) await wait(100);
        const n = N.stats(); if (!n.built || n.fails) return 'people not sculpted (' + JSON.stringify(n) + ')';
        if (ACH.modelos3d.stats().fails) return 'some 3D models failed (' + JSON.stringify(ACH.modelos3d.stats()) + ')';
        I.set(false); return true;
      }, (/[?&]nivel=(\w+)/.exec(p) || [])[1] || null);
      if (r !== true) errors.push(`${p}: ${r}`);
      console.log(`ok  ${p}  (${await page.title()})`);
      continue;
    }
    // 3D / first-person view on the other levels: turn it on, walk to a third and two thirds of the map, look around
    if (viewPage(p)) {
      const iso = /iso=1/.test(p), lvl = (/[?&]nivel=(\w+)/.exec(p) || [])[1] || null;
      const r = await page.evaluate(async ([iso, lvl]) => {
        const wait = ms => new Promise(res => setTimeout(res, ms));
        try { if (lvl) ACH.debug.level(lvl); else ACH.debug.start(); } catch (e) { return 'start: ' + e.message; }
        await wait(400);
        const shut = async () => { for (let k = 0; k < 6; k++) { try { if (ACH.dialogo.active()) ACH.dialogo.close(); } catch (e) { /* nada */ } await wait(40); } };
        await shut();
        const on = () => iso ? ACH.iso3d.on() : ACH.primera.active();
        if (!on()) return (iso ? '3D' : 'first-person') + ' view did not turn on';
        const W = ACH.world, T = W.T, p0 = ACH.G.player;
        if (!iso) {   // realistic first person (AGRESTE.md), then the raycaster behind it
          const A = ACH.agreste; if (!A) return 'agreste.js not loaded';
          A.P.auto = false; A.Q8.scale = 0.25; A.retry(); const f0 = A.stats().frames;
          for (let k = 0; k < 80 && A.stats().frames < f0 + 2; k++) await wait(100);
          const sa = A.stats(); if (sa.failed || sa.frames < f0 + 2) return 'realistic first person did not draw (' + JSON.stringify(sa) + ')';
          A.P.on = false; await wait(200);
        }
        for (const fx of [0.33, 0.66]) {   // a walkable 3×3 spot in that column, as close as possible to the player's row
          let spot = null;
          for (let dr = 0; dr < W.ROWS && !spot; dr++) for (const sg of [1, -1]) {
            const rr = Math.floor(p0.y / T) + dr * sg, cc = Math.floor(W.COLS * fx); if (rr < 1 || rr >= W.ROWS - 1) continue;
            let ok = true; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (W.isSolidTile(cc + a, rr + b)) ok = false;
            if (ok) { spot = [cc * T + 8, rr * T + 8]; break; }
          }
          if (spot) ACH.debug.teleport(spot[0], spot[1]);
          ACH.debug.setHp(99);
          if (!iso) for (const yaw of [0, 120, 240]) { ACH.primera.look(yaw, 0); await wait(120); }
          await wait(300); await shut();
        }
        const st = iso ? ACH.iso3d.stats() : ACH.primera.stats();
        if (iso && st.stripMiss) return 'walls left out of the 3D atlas (' + JSON.stringify(st) + ')';
        // relief (ISO3D.md «Relieve»): [minimum height span in px, bridge decks] per level — the hill, the Bajada, the ravine and
        // Larcomar, the Gambetta's stairs and rooftop; curbs everywhere else
        const RELIEF = { cerro: [50, 0], barranco: [50, 2], costaverde: [300, 2], gambetta: [50, 0], miraflores: [3, 0], jesusmaria: [3, 0], sanfelipe: [3, 0], pueblolibre: [3, 0], loreto: [3, 0], sanisidro: [3, 0] };
        const want = iso && RELIEF[W.id || W.level];
        if (want && (!st.relief || st.relief[1] - st.relief[0] < want[0] || st.relief[2] < want[1])) return 'no 3D relief (' + JSON.stringify(st) + ')';
        // 3D models (ISO3D.md «Modelos 3D (v5)»): Alexander, the zombies and the props are meshes, and none failed to build
        if (iso && ACH.modelos3d) {
          const m3 = ACH.modelos3d.stats();
          if (!(st.models > 0) || !(m3.chars > 0) || !(m3.props > 0)) return 'no 3D models (' + JSON.stringify([st.models, m3]) + ')';
          if (m3.fails) return 'some 3D models failed to build (' + JSON.stringify(m3) + ')';
          // things drawn by level hooks (the football and the dogs of juguetes.js, vendors, NPCs) must come out as meshes, not vanish
          const J = ACH.debug.cv && ACH.debug.cv.juguetes;
          if (J) {
            try { J.ball(); J.dog(); } catch (e) { return 'juguetes debug: ' + e.message; }
            await wait(400);
            if (!(ACH.modelos3d.stats().loose > 0)) return 'ball and dog not drawn in 3D (' + JSON.stringify(ACH.modelos3d.stats()) + ')';
          }
        }
        if (!on()) return 'view turned itself off';
        ACH.primera.toggle(); await wait(200); if (on()) return 'J does not change the view';
        return iso ? (st.frames > 0 || 'no 3D frames (' + JSON.stringify(st) + ')') : (st.ms > 0 || 'no first-person frames (' + JSON.stringify(st) + ')');
      }, [iso, lvl]);
      if (r !== true) errors.push(`${p}: ${r}`);
      await page.waitForTimeout(200);
      console.log(`ok  ${p}  (${await page.title()})`);
      continue;
    }
    // Boss farewell cutscenes (js/cine/despedida*.js): play each one this page has, frozen, through its three shots
    const cines = { 'index.html': ['chofer', 'presidenta'], 'miraflores.html': ['chancaca'], 'costaverde.html': ['wantan'], 'jesusmaria.html': ['caserita'],
      'sanfelipe.html': ['guardia'], 'pueblolibre.html': ['tinajon'], 'loreto.html': ['general'], 'sanisidro.html': ['ceo'] }[p.split('?')[0]] || [];
    for (const id of cines) {
      const ok = await page.evaluate(id => { try { return !!(ACH.despedida && ACH.despedida.FICHAS[id] && ACH.despedida.play(id, { freeze: true, t: 2 })); } catch (e) { return String(e); } }, id);
      if (ok !== true) { errors.push(`${p}: despedida '${id}' did not play (${ok})`); continue; }
      for (const t of [2, 4.5, 7, 11, 13]) { await page.evaluate(t => ACH.despedida.debug.render(t), t); await page.waitForTimeout(120); }
      await page.evaluate(() => ACH.despedida.stop());
    }
    // The same films in 3D (js/cine/pelicula*.js, PELICULAS.md): forced on, because this browser has no GPU and would keep the 2D art
    if (!p.includes('?')) {
      await page.setViewportSize({ width: 480, height: 270 });
      const films = { 'lince.html': ['caseritamayor', 'invicto'], 'barranco.html': ['@jarana'], 'costaverde.html': ['wantan', '@aterrizaje'], 'index.html': ['chofer', 'presidenta', '@prologo'], 'lancha.html': ['@lancha'] }[p] || cines;
      for (const id of films) {
        const r = await page.evaluate(async id => {
          const F = ACH.film, nap = ms => new Promise(r => setTimeout(r, ms));
          if (!F) return 'ACH.film is missing';
          F.force(true);
          const who = id === '@jarana' ? ACH.br.final : id === '@aterrizaje' ? ACH.cv.chorrillos : ACH.despedida;
          if (id === '@prologo') ACH.debug.prologo();
          else if (id === '@lancha') { ACH.debug.lx.boss(); ACH.debug.lx.win(); await nap(400); ACH.debug.lx.fin(); for (let i = 0; i < 60 && !F.isOpen(); i++) { await nap(200); ACH.debug.lx.skip(); } }
          else if (id[0] === '@') who.play({ freeze: true, t: 2 });
          else who.play(id, { freeze: true, t: 2 });
          if (!F.isOpen()) return 'the 3D film did not open';
          for (const t of id === '@prologo' || id === '@lancha' ? [0] : [2, 4.5, 7, 11]) { if (t) (who.debug.render)(t); await nap(500); }
          const st = F.stats(), on = document.documentElement.classList.contains('film3d');
          if (id === '@prologo') ACH.debug.prologo.skip(); else if (id !== '@lancha') who.stop();
          await nap(300);
          if (id !== '@lancha' && F.isOpen()) return 'the 3D film stayed open after its end';
          F.force(null);
          return on && !st.failed && st.tris > 1000 ? true : 'no 3D picture ' + JSON.stringify(st);
        }, id).catch(e => String(e));
        if (r !== true) errors.push(`${p}: 3D film '${id}': ${r}`);
      }
      await page.setViewportSize({ width: 1280, height: 720 });
    }
    console.log(`ok  ${p}  (${await page.title()})`);
  }
  await browser.close();
  server.close();
  if (errors.length) { console.error('JS errors:\n' + errors.join('\n')); process.exit(1); }
  console.log('No JS errors.');
});
