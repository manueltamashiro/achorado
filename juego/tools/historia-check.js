// node juego/tools/historia-check.js [--src] [--only=jefes|finales|radio|encargos]
// La historia de punta a punta (HISTORIA.md): las 12 despedidas con sus dos decisiones, los recuerdos, la doctora, las notas de voz,
// los encargos de cada barrio y los tres finales del concierto. Cada parte es una página aparte; van de a tres.
const http = require('http'), fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const LV = (process.argv.find(a => a.startsWith('--nivel=')) || '').slice(8), SRC = process.argv.includes('--src'), only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7), root = path.join(__dirname, '..', SRC ? '' : 'dist');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' }; let bad = 0;
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const ok = (c, m) => { if (!c) bad++; console.log((c ? '  ok  ' : '  MAL ') + m); };
const JEFES = { chofer: 'index', presidenta: 'index', chancaca: 'miraflores', wantan: 'costaverde', jaranon: 'barranco', caserita: 'jesusmaria', guardia: 'sanfelipe', tinajon: 'pueblolibre', general: 'loreto', caseritamayor: 'lince', invicto: 'lince', ceo: 'sanisidro' };
const juega = p => p.evaluate(() => { ACH.debug.start(); for (let k = 0; k < 12; k++) if (ACH.dialogo.active()) ACH.dialogo.close(); });
const T = [];
for (const op of ['si', 'no']) for (const pag of [...new Set(Object.values(JEFES))]) T.push(['jefes', pag + '.html?film=0&terror=0', async (p) => {
  await juega(p); const r = await p.evaluate(async ([ids, op]) => { const out = []; for (const id of ids) {
    const A = (c, t) => ({ quien: 'alexander', cara: c, texto: t }), L = ACH.historia.despedir(id, [A('triste', 'uno'), A('triste', 'dos'), A('triste', 'tres'), A('triste', 'cuatro')]), e = L[L.length - 1].elige; let fin = 0, n = 0;
    ACH.dialogo.play(L, { id: 'chk-' + id, onElige: o => ACH.historia.decidido(id, o), onDone: () => fin++ }); while (!ACH.dialogo.choosing() && n++ < 60) ACH.dialogo.advance();
    const ch = ACH.dialogo.choosing(); await new Promise(f => setTimeout(f, 900)); ACH.dialogo.choose(op === 'si' ? 0 : 1); n = 0; while (ACH.dialogo.active() && n++ < 60) ACH.dialogo.advance(); const d = ACH.historia.data();
    out.push({ id, ch: ch && ch.length, e: e && e.length, fin, per: d.perdon[id], rec: Object.keys(d.rec).length, callos: d.callos });
  } return out; }, [Object.keys(JEFES).filter(k => JEFES[k] + '.html' === pag + '.html'), op]);
  r.forEach((x, i) => ok(x.ch === 2 && x.fin === 1 && x.per === (op === 'si' ? 1 : -1) && (op === 'si' ? x.rec >= i + 1 : x.callos >= 1), `${x.id}: «${op}» ${JSON.stringify(x)}`));
}]);
T.push(['jefes', 'lince.html?film=0', async p => { await juega(p); const r = await p.evaluate(() => { ACH.historia.quispeDice('perdona'); const a = ACH.historia.data().quispe, L = ACH.historia.quispe([{ quien: 'alexander', texto: 'a' }, { quien: 'alexander', texto: 'b' }]); return [a, L.some(l => l.elige && l.elige.length === 2)]; }); ok(r[0] === 1 && r[1], 'la doctora: ' + JSON.stringify(r)); }]);
T.push(['jefes', 'miraflores.html', async p => { await juega(p); const r = await p.evaluate(() => { const R = ACH.recuerdos, C = ACH.ent.CFG, v0 = C.run; R.dar('boleto', { quiet: 1 }); const v1 = C.run; ['miel', 'yapa', 'hoja'].forEach(k => R.dar(k, { quiet: 1 })); R.open(); const n = document.querySelectorAll('.rc-card.ok').length, eq = ACH.historia.data().eq.length; R.quitar('boleto'); const v2 = C.run, s = ACH.historia.snap(); R.close(); return { v0, v1, v2, n, eq, snap: !!s }; }); ok(r.v1 > r.v0 * 1.1 && Math.abs(r.v2 - r.v0) < 0.01 && r.n === 4 && r.eq === 3 && r.snap, 'recuerdos: ' + JSON.stringify(r)); }]);
T.push(['radio', 'miraflores.html?terror=0', async p => { await juega(p); await p.evaluate(() => setInterval(() => { ACH.G.zombies.length = 0; if (ACH.dialogo.active()) ACH.dialogo.close(); }, 200)); await p.waitForFunction(() => ACH.radio.on(), null, { timeout: 60000 }).catch(() => 0); const r = await p.evaluate(() => [ACH.radio.state().cur && ACH.radio.state().cur.quien, document.querySelector('.rdo p') && document.querySelector('.rdo p').textContent.length]); ok(!!r[0], 'suena una llamada sola en la calle: ' + JSON.stringify(r)); }]);
// los encargos: se juegan enteros con la E de verdad; el camino a cada cosa se busca por el suelo (BFS), así que también prueba que se puede llegar
const ENC = { miraflores: ['clavijas'], jesusmaria: ['nico'], sanfelipe: ['yesenia', 'wilfredo'], pueblolibre: ['irma'], loreto: ['tania'], lince: ['beto'], galeon: ['marcial'], sanisidro: ['gloria'] };
for (const lv of Object.keys(ENC)) T.push(['encargos', lv + '.html?terror=0&film=0&realista=0&vista=0', async p => {
  await juega(p); const r = await p.evaluate(async ids => {   // ACH.game.step: el juego avanza paso a paso, sin depender de los cuadros por segundo
    window.requestAnimationFrame = () => 0; const out = [], E = ACH.encargos, G = ACH.G, W = ACH.world, P = G.player, I = ACH.input, zz = f => new Promise(r => setTimeout(r, f)), D = ACH.dialogo;
    const st = n => { for (let i = 0; i < n; i++) { P.hp = 100; if (D.active() && !E.S.talk) D.close(); G.zombies = G.zombies.filter(z => z._enc && (z.edad = (z.edad || 0) + 1) < 20); ACH.game.step(1); } };
    const ir = (a, b) => { const q = 12, k = (x, y) => x + ',' + y, s = [Math.round(a.x / q), Math.round(a.y / q)], t = [Math.round(b.x / q), Math.round(b.y / q)], from = new Map([[k(...s), null]]), c = [s]; let f = null, h = 0; while (h < c.length && !f) { const n = c[h++]; if (Math.abs(n[0] - t[0]) + Math.abs(n[1] - t[1]) <= 1) { f = n; break; } for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = [n[0] + dx, n[1] + dy], kk = k(...m); if (from.has(kk) || m[0] < 0 || m[1] < 0 || m[0] * q > W.W || m[1] * q > W.H || (W.collideCircle(m[0] * q, m[1] * q, 5) && Math.hypot(m[0] * q - b.x, m[1] * q - b.y) > 20)) continue; from.set(kk, n); c.push(m); } } if (!f) return null; const o = []; while (f) { o.push({ x: f[0] * q, y: f[1] * q }); f = from.get(k(...f)); } return o.reverse(); };
    const e = () => { I.press('KeyE'); st(2); I.release('KeyE'); st(1); };
    const charla = async () => { let n = 0; while (D.active() && n++ < 400) { if (D.choosing()) { await zz(520); D.choose(0); } else D.advance(); } st(2); return n; };
    for (const id of ids) {
      D.active() && D.close(); st(5); const o = E.here().filter(k => k.q.id === id)[0], t = o && o.q.tipo, rep = { id, pasos: [] }; if (!o) { out.push({ id, mal: 'no está' }); continue; }
      const pon = b => { const a = [[0, 14], [14, 0], [-14, 0], [0, -14], [0, 0]].map(d => ({ x: b.x + d[0], y: b.y + d[1] })).filter(s => !W.collideCircle(s.x, s.y, 5))[0] || b; P.x = a.x; P.y = a.y; P.held = null; st(3); };
      const desde = [W.start].concat(W.checkpoints || [], Object.values(W.places).filter(q => q && isFinite(q.x))); if (!desde.slice(0, 1 + (W.checkpoints || []).length).some(q => ir(q, o))) rep.pasos.push('sin camino al vecino'); pon(o); e(); await charla();
      if (t === 'traer' || t === 'prender') { if (o.cosas.length !== o.q.n) rep.pasos.push('faltan sitios ' + o.cosas.length); for (const c of o.cosas) { const ca = ir(o, c); rep.pasos.push(ca ? ca.length : 'NO SE LLEGA'); pon(c); e(); await zz(540); await charla(); } pon(o); e(); await charla(); }
      if (t === 'escolta' || t === 'carrera') { const ca = ir(o, o.meta); P.x = o.x; P.y = o.y; st(2); rep.pasos.push(ca ? ca.length : 'NO SE LLEGA'); for (const c of ca || []) { if (D.active()) break; P.x = c.x; P.y = c.y; st(t === 'escolta' ? 8 : 5); } for (let n = 0; n < 60 && !D.active(); n++) st(10); await charla(); }
      if (t === 'defiende') { pon(o); let n = 0; while (!o.hecho && n++ < 120) st(60); rep.pasos.push(n + ' s'); pon(o); e(); await charla(); }
      if (t === 'canta') for (let f = 0; f < 4 && !o.hecho; f++) { pon(o.par); st(60); e(); let n = 0; while (E.S.song && n++ < 900) { const s = E.S.song, q = s.notas[s.i]; if (q && s.t >= q[1] - 0.05) e(); else st(1); } rep.pasos.push(o.fase); await charla(); }
      if (!/si|no/.test(E.estado(id))) rep.est = [G.state, o.n, +(o.t || 0).toFixed(1), !!o.hecho, o.activo, D.active(), E.S.near && E.S.near.k, Math.hypot(P.x - o.x, P.y - o.y) | 0, o.fase]; rep.fin = E.estado(id); await zz(1600); rep.rec = !!ACH.historia.data().rec[o.q.rec]; out.push(rep);
    } return out;
  }, ENC[lv]); r.forEach(x => ok(x.fin === 'si' && x.rec && !/NO SE|faltan|sin camino/.test(JSON.stringify(x.pasos)), `encargo ${x.id}: ${JSON.stringify(x)}`));
}]);
for (const [f, d] of [['completo', { si: 10, enc: 5, q: 1 }], ['bueno', { si: 6, enc: 1, q: 1 }], ['solo', { si: 1, enc: 0, q: -1 }]]) T.push(['finales', 'concierto.html?film=0&auto=1&rapido=1', async p => {
  const r0 = await p.evaluate(d => { const D = ACH.historia.data(); ACH.historia.JEFES.forEach((k, i) => D.perdon[k] = i < d.si ? 1 : -1); D.quispe = d.q; for (let i = 0; i < d.enc; i++) D.enc['e' + i] = 'si'; ACH.historia.save(); return ACH.historia.final(); }, d); await p.reload(); await p.waitForTimeout(500);
  await p.evaluate(() => { ACH.cn.empieza(); window.__v = []; const t = setInterval(() => { const g = ACH.cn.G; if (window.__v[window.__v.length - 1] !== g.fase) window.__v.push(g.fase); ACH.cn.avanza(); if (g.fase === 'salida') clearInterval(t); }, 30); });
  await p.waitForFunction(() => ACH.cn.G.fase === 'salida', null, { timeout: 100000 }).catch(() => 0); const r = await p.evaluate(() => ({ fin: ACH.cn.FIN, fase: ACH.cn.G.fase, notas: ACH.cn.G.notas, dfin: ACH.historia.data().fin, v: window.__v.join('>'), bt: document.querySelectorAll('#cnPan.on button').length }));
  ok(r0 === f && r.fin === f && r.fase === 'salida' && r.dfin === { solo: 1, bueno: 2, completo: 3 }[f] && r.bt === 3, `final «${f}»: ${JSON.stringify(r)}`);
}]);
srv.listen(0, async () => {
  const b = await chromium.launch(), cola = T.filter(t => (!only || t[0] === only) && (!LV || t[1].startsWith(LV)));
  await Promise.all([0, 1, 2].map(async () => { while (cola.length) { const [g, url, fn] = cola.shift(), cx = await b.newContext({ viewport: { width: 640, height: 360 } }), p = await cx.newPage(); p.on('pageerror', e => ok(false, url + ' error JS: ' + e.message)); try { await p.goto(`http://localhost:${srv.address().port}/${url}`); await p.waitForTimeout(1500); await fn(p); } catch (e) { ok(false, url + ': ' + e.message.split('\n')[0]); } await cx.close(); } }));
  await b.close(); srv.close(); console.log(bad ? `\n${bad} fallas` : '\nhistoria: todo bien'); process.exit(bad ? 1 : 0);
});
