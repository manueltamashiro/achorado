// node juego/tools/historia-check.js [--src] [--only=jefes|finales|radio|encargos]
// La historia de punta a punta (HISTORIA.md): las 12 despedidas con sus dos decisiones, los recuerdos, la doctora, las notas de voz,
// los encargos de cada barrio y los tres finales del concierto. Cada parte es una página aparte; van de a tres.
const http = require('http'), fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const SRC = process.argv.includes('--src'), only = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7), root = path.join(__dirname, '..', SRC ? '' : 'dist');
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
T.push(['encargos', 'miraflores.html', async p => { await juega(p); const r = await p.evaluate(() => ACH.encargos ? ACH.encargos.LIST.length : -1); ok(r !== -1, 'módulo de encargos: ' + r); }]);
for (const [f, d] of [['completo', { si: 10, enc: 5, q: 1 }], ['bueno', { si: 6, enc: 1, q: 1 }], ['solo', { si: 1, enc: 0, q: -1 }]]) T.push(['finales', 'concierto.html?film=0&auto=1&rapido=1', async p => {
  const r0 = await p.evaluate(d => { const D = ACH.historia.data(); ACH.historia.JEFES.forEach((k, i) => D.perdon[k] = i < d.si ? 1 : -1); D.quispe = d.q; for (let i = 0; i < d.enc; i++) D.enc['e' + i] = 'si'; ACH.historia.save(); return ACH.historia.final(); }, d); await p.reload(); await p.waitForTimeout(500);
  await p.evaluate(() => { ACH.cn.empieza(); window.__v = []; const t = setInterval(() => { const g = ACH.cn.G; if (window.__v[window.__v.length - 1] !== g.fase) window.__v.push(g.fase); ACH.cn.avanza(); if (g.fase === 'salida') clearInterval(t); }, 30); });
  await p.waitForFunction(() => ACH.cn.G.fase === 'salida', null, { timeout: 100000 }).catch(() => 0); const r = await p.evaluate(() => ({ fin: ACH.cn.FIN, fase: ACH.cn.G.fase, notas: ACH.cn.G.notas, dfin: ACH.historia.data().fin, v: window.__v.join('>'), bt: document.querySelectorAll('#cnPan.on button').length }));
  ok(r0 === f && r.fin === f && r.fase === 'salida' && r.dfin === { solo: 1, bueno: 2, completo: 3 }[f] && r.bt === 3, `final «${f}»: ${JSON.stringify(r)}`);
}]);
srv.listen(0, async () => {
  const b = await chromium.launch(), cola = T.filter(t => !only || t[0] === only);
  await Promise.all([0, 1, 2].map(async () => { while (cola.length) { const [g, url, fn] = cola.shift(), cx = await b.newContext({ viewport: { width: 640, height: 360 } }), p = await cx.newPage(); p.on('pageerror', e => ok(false, url + ' error JS: ' + e.message)); try { await p.goto(`http://localhost:${srv.address().port}/${url}`); await p.waitForTimeout(1500); await fn(p); } catch (e) { ok(false, url + ': ' + e.message.split('\n')[0]); } await cx.close(); } }));
  await b.close(); srv.close(); console.log(bad ? `\n${bad} fallas` : '\nhistoria: todo bien'); process.exit(bad ? 1 : 0);
});
