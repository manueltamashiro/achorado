#!/usr/bin/env node
/* ACHORADO — tools/musica-render.js: renderiza la música (todas las piezas de todos los niveles) sin tiempo real, con OfflineAudioContext en Chromium sin ventana,
   y mide pico, RMS, recortes y loudness aproximado (LUFS integrados, filtro K). Escribe WAV de 44,1 kHz estéreo.
     node juego/tools/musica-render.js [carpeta] [--dur 20] [--only gambetta,barranco] [--src]
   Sin --src lee juego/js (los fuentes; la música no cambia al construir). Sale con 1 si alguna pieza lanza error, recorta (> −0,1 dBFS) o queda muda. */
'use strict';
var path = require('path'), fs = require('fs');
var args = process.argv.slice(2), outDir = null, DUR = 20, only = null, ESTUDIO = true;
for (var i = 0; i < args.length; i++) {
  if (args[i] === '--dur') DUR = +args[++i];
  else if (args[i] === '--only') only = args[++i].split(',');
  else if (args[i] === '--src') { /* siempre fuentes */ }
  else if (args[i] === '--sin-estudio') ESTUDIO = false;
  else outDir = args[i];
}
outDir = path.resolve(outDir || '/tmp/achorado-musica');
fs.mkdirSync(outDir, { recursive: true });
var JS = path.join(__dirname, '..', 'js');
// [nombre, archivo del motor, nivel, guion]
var I = 0.85;
function S(mood, level, extra) { var s = [{ t: 0, mood: mood, intensity: I, level: level }]; if (level) s.push({ t: 0.01, level: level }); return s.concat(extra || []); }
var JOBS = [];
function add(eng, level, moods, extra) { moods.forEach(function (m) { JOBS.push({ name: level + '-' + m, eng: eng, level: level, script: S(m === 'night' ? 'explore' : m === 'boss' ? 'horde' : m, level, m === 'night' ? [{ t: 0.02, night: true, secs: 0 }] : (m === 'boss' ? [{ t: 0.02, boss: true }] : [])) }); }); }
add('audio/musica.js', 'gambetta', ['title', 'explore', 'chase', 'horde', 'night', 'won', 'dead']);
add('audio/musica.js', 'cerro', ['explore', 'chase', 'horde']);
add('audio/musica.js', 'pueblolibre', ['explore', 'chase', 'horde']);
add('audio/musica.js', 'galeon', ['explore', 'chase', 'horde']);
add('audio/musica.js', 'lancha', ['explore', 'chase', 'horde']);
add('audio/musica.js', 'lince', ['explore', 'chase', 'horde']);
add('miraflores/rock.js', 'miraflores', ['explore', 'chase', 'horde', 'boss']);
add('miraflores/rock.js', 'jesusmaria', ['explore', 'chase', 'horde']);
add('costaverde/surf.js', 'costaverde', ['explore', 'chase', 'horde', 'boss']);
[['larco', { zone: 'larcomar', dirt: 0.4 }], ['caida', { play: 'caida' }], ['heroe', { play: 'heroe' }]].forEach(function (q) {
  JOBS.push({ name: 'costaverde-' + q[0], eng: 'costaverde/surf.js', level: 'costaverde', script: [Object.assign({ t: 0, mood: 'explore', intensity: I, level: 'costaverde' }, q[1])] });
});
add('barranco/criolla.js', 'barranco', ['explore', 'chase', 'horde', 'boss']);
JOBS.push({ name: 'titulo-himno', himno: true });
if (only) JOBS = JOBS.filter(function (j) { return only.some(function (o) { return j.name.indexOf(o) === 0; }); });

function wav(L, R, sr) {
  var n = L.length, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (var i = 0; i < n; i++) { b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4); b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4); }
  return b;
}
// loudness aproximado (BS.1770: filtro K de dos etapas, bloques de 400 ms, compuerta absoluta −70 y relativa −10)
function lufs(L, R, sr) {
  function kf(x) {
    var y = new Float64Array(x.length), st = [[1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585], [1, -2, 1, -1.99004745483398, 0.99007225036621]];
    var a = Float64Array.from(x);
    st.forEach(function (c) { var x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (var i = 0; i < a.length; i++) { var v = c[0] * a[i] + c[1] * x1 + c[2] * x2 - c[3] * y1 - c[4] * y2; x2 = x1; x1 = a[i]; y2 = y1; y1 = v; y[i] = v; } a = Float64Array.from(y); });
    return a;
  }
  var l = kf(L), r = kf(R), blk = Math.floor(0.4 * sr), hop = Math.floor(0.1 * sr), z = [];
  for (var s = 0; s + blk <= l.length; s += hop) { var e = 0; for (var i = s; i < s + blk; i++) e += l[i] * l[i] + r[i] * r[i]; z.push(e / blk); }
  var ld = function (e) { return -0.691 + 10 * Math.log10(e); };
  var g = z.filter(function (e) { return ld(e) > -70; }); if (!g.length) return -99;
  var m = g.reduce(function (a, b) { return a + b; }, 0) / g.length, rel = ld(m) - 10;
  var g2 = g.filter(function (e) { return ld(e) > rel; });
  return ld(g2.reduce(function (a, b) { return a + b; }, 0) / g2.length);
}

(async function () {
  var pw = require('playwright');
  var br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  var bad = 0, rows = [];
  for (var j of JOBS) {
    var page = await br.newPage();
    var errs = [];
    page.on('pageerror', function (e) { errs.push(String(e)); });
    await page.setContent('<!DOCTYPE html><html><body></body></html>');
    await page.addScriptTag({ content: 'window.ACH = window.ACH || {}; ACH.audio = ACH.audio || {};' });
    var files = (ESTUDIO ? ['audio/estudio.js'] : []).concat(j.himno ? ['audio/himno.js'] : [j.eng]);
    for (var f of files) await page.addScriptTag({ path: path.join(JS, f) });
    var t0 = Date.now();
    var res = await page.evaluate(async function (o) {
      var sr = 44100, dur = o.dur, ctx = new OfflineAudioContext(2, Math.ceil(sr * dur), sr), err = null;
      try {
        if (o.himno) ACH.audio.himno._offline(ctx, { dur: dur });
        else ACH.audio.musicEngine._offline(ctx, ctx.destination, null, o.script, dur);
      } catch (e) { err = String(e && e.stack || e); }
      var buf = await ctx.startRendering();
      var L = buf.getChannelData(0), R = buf.getChannelData(1);
      function b64(a) { var u = new Uint8Array(a.buffer.slice(0)), s = '', CH = 0x8000; for (var i = 0; i < u.length; i += CH) s += String.fromCharCode.apply(null, u.subarray(i, i + CH)); return btoa(s); }
      return { err: err, L: b64(L), R: b64(R) };
    }, { dur: DUR, script: j.script, himno: !!j.himno });
    var dec = function (s) { var b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); };
    var L = dec(res.L), R = dec(res.R), pk = 0, ss = 0, clip = 0, nan = 0;
    for (var k = 0; k < L.length; k++) { var a = Math.abs(L[k]), b = Math.abs(R[k]); if (!(a === a) || !(b === b)) { nan++; continue; } pk = Math.max(pk, a, b); ss += L[k] * L[k] + R[k] * R[k]; if (a > 0.989 || b > 0.989) clip++; }
    var db = function (v) { return v > 0 ? 20 * Math.log10(v) : -99; };
    var row = { name: j.name, peak: +db(pk).toFixed(2), rms: +db(Math.sqrt(ss / (2 * L.length))).toFixed(2), lufs: +lufs(L, R, 44100).toFixed(1), clip: clip, nan: nan, ms: Date.now() - t0, err: res.err || errs[0] || null };
    var fail = row.err || row.nan || row.clip > 0 || row.peak < -40;
    if (fail) bad++;
    rows.push(row);
    console.log((fail ? 'FALLA ' : 'ok    ') + row.name.padEnd(22) + ' pico ' + String(row.peak).padStart(6) + ' dBFS  RMS ' + String(row.rms).padStart(6) + '  ' + String(row.lufs).padStart(6) + ' LUFS  recortes ' + row.clip + (row.err ? '  ' + row.err.split('\n')[0] : ''));
    fs.writeFileSync(path.join(outDir, j.name + '.wav'), wav(L, R, 44100));
    await page.close();
  }
  fs.writeFileSync(path.join(outDir, 'medidas.json'), JSON.stringify(rows, null, 1));
  await br.close();
  console.log(bad ? bad + ' pieza(s) con problemas' : 'todas las piezas suenan sin errores ni recortes');
  process.exit(bad ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(2); });
