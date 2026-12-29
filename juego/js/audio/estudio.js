/* ACHORADO — js/audio/estudio.js → ACH.audio.estudio   (v1.0, ver juego/MUSICA-ESTUDIO.md)
 * El «estudio» compartido por todos los motores de música (musica.js, rock.js, surf.js, criolla.js, himno.js): todo calculado con código, sin archivos de audio.
 *
 *   room(ctx, o)    → AudioBuffer estéreo: respuesta de una sala de verdad para el ConvolverNode. Pre-retardo, reflexiones tempranas de paredes (distintas a cada lado),
 *                     cola difusa con caída distinta por banda (los graves duran más, los agudos se apagan antes, como el aire y las paredes los absorben),
 *                     densidad que crece con el tiempo y el grave limpio (sin barro bajo 110 Hz). o = {secs, pre (ms), er (0..1), hf (0..1: cuánto duran los agudos),
 *                     lf (≥ 1: cuánto más duran los graves), width (0..1), bright (0..1), match (AudioBuffer: iguala su energía, para no mover la mezcla), seed}.
 *   body(ctx, kind) → AudioBuffer mono corto: el «cuerpo» de un instrumento como filtro de convolución. Las cuerdas Karplus-Strong y los osciladores suenan a «sinte»
 *                     porque les falta la caja que resuena; esto se la pone. kind: 'nylon' (guitarra criolla), 'acero' (guitarra de palo con cuerdas de acero, ukelele),
 *                     'parlante' (amplificador de guitarra eléctrica, 1×12), 'bajo' (caja de bajo), 'bronce' (campana de trompeta / trombón), 'tabla' (tabla armónica
 *                     del piano), 'acordeon' (caja del acordeón), 'madera' (cajón / cuerpo de madera). Energía unitaria: no cambia el volumen, solo el color.
 *   insert(ctx, kind, wet) → {input, output}: el cuerpo como inserto (seco + convolución) listo para encadenar. wet 0..1 (por defecto 1).
 *   master(ctx, o)  → {input, output, nodes}: mezcla final de la música. Corte de subgraves (24 dB/oct a 30 Hz), estante de graves, menos barro (300 Hz),
 *                     presencia (3 kHz), aire (10 kHz), ancho estéreo M/S con el grave en mono (bajo 160 Hz), saturación de cinta muy suave (pegamento),
 *                     ganancia y techo suave en −1 dBFS. No añade latencia (sin compresores con anticipación): el pulso de la pelea (compas.js) no se mueve.
 *                     o = {low, mud, pres, air (dB), width (1 = igual; 1,3 = 30 % más de lados), drive (0..1), gain (lineal), ceil (lineal, 0,89 = −1 dBFS)}.
 * Todo es determinista (semilla fija) y se guarda en caché por contexto, así que la segunda vez no cuesta nada. Nada aquí lanza errores hacia el juego:
 * si algo falla, los motores siguen con su cadena vieja.
 */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var A = ACH.audio = ACH.audio || {};

  function rng(seed) {
    var s = seed >>> 0 || 1;
    return function () { s += 0x6D2B79F5; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // biquad RBJ en JS (para hornear filtros dentro de un buffer)
  function biq(x, type, f, q, sr, gainDb) {
    var w = 2 * Math.PI * Math.min(f, sr * 0.45) / sr, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), Ag = Math.pow(10, (gainDb || 0) / 40);
    var b0, b1, b2, a0, a1, a2;
    if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else if (type === 'notch') { b0 = 1; b1 = -2 * c; b2 = 1; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
    else { b0 = 1 + al * Ag; b1 = -2 * c; b2 = 1 - al * Ag; a0 = 1 + al / Ag; a1 = -2 * c; a2 = 1 - al / Ag; }   // 'peak'
    b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
    var x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (var i = 0; i < x.length; i++) { var xi = x[i], y = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = xi; y2 = y1; y1 = y; x[i] = y; }
    return x;
  }
  function energy(d) { var e = 0; for (var i = 0; i < d.length; i++) e += d[i] * d[i]; return e; }
  function cacheOf(ctx) { if (!ctx.__achEstudio) { try { Object.defineProperty(ctx, '__achEstudio', { value: {}, enumerable: false }); } catch (e) { ctx.__achEstudio = {}; } } return ctx.__achEstudio; }

  /* ---------------- Sala ---------------- */
  function room(ctx, o) {
    o = o || {};
    var secs = o.secs || 1.6, pre = (o.pre === undefined ? 14 : o.pre) / 1000, er = o.er === undefined ? 0.55 : o.er, hf = o.hf === undefined ? 0.42 : o.hf,
        lf = o.lf || 1.25, width = o.width === undefined ? 0.85 : o.width, bright = o.bright === undefined ? 0.5 : o.bright, seed = o.seed || 7331;
    var key = ['room', secs, pre, er, hf, lf, width, bright, seed, o.match ? o.match.length : 0].join(':'), C = cacheOf(ctx);
    if (C[key]) return C[key];
    var sr = ctx.sampleRate, n = Math.floor(sr * (pre + secs * 1.05)), ch, i, out = [];
    // T60 por banda: grave (< 450 Hz), medio, agudo (> 4 kHz)
    var T = [secs * lf, secs, secs * (0.25 + 0.6 * hf)];
    var aL = 1 - Math.exp(-2 * Math.PI * 450 / sr), aH = 1 - Math.exp(-2 * Math.PI * 4000 / sr);
    for (ch = 0; ch < 2; ch++) {
      var r = rng(seed + ch * 7919), d = new Float32Array(n), p0 = Math.floor(pre * sr);
      // cola: ruido que se densifica (al principio, granos sueltos; a los ~80 ms, ruido pleno), partido en 3 bandas con caída propia
      var lo = 0, hiLp = 0, k = [Math.pow(10, -3 / (T[0] * sr)), Math.pow(10, -3 / (T[1] * sr)), Math.pow(10, -3 / (T[2] * sr))], e = [1, 1, 1];
      var fadeIn = Math.floor(0.03 * sr), dens0 = 0.08;
      for (i = p0; i < n; i++) {
        var t = (i - p0) / sr, dens = Math.min(1, dens0 + t / 0.08);
        var w = r() < dens ? (r() * 2 - 1) / Math.sqrt(dens) : 0;
        lo += aL * (w - lo); hiLp += aH * (w - hiLp);
        var bL = lo, bH = w - hiLp, bM = hiLp - lo;
        e[0] *= k[0]; e[1] *= k[1]; e[2] *= k[2];
        var v = bL * e[0] * 0.9 + bM * e[1] + bH * e[2] * (0.5 + bright);
        d[i] = v * (i - p0 < fadeIn ? (i - p0) / fadeIn : 1);
      }
      // reflexiones tempranas: «imágenes» de paredes, piso y techo entre 4 y 85 ms tras el pre-retardo; cada una un poco más oscura que la anterior
      var nER = 16, tER = 0.004;
      for (var j = 0; j < nER; j++) {
        tER += 0.002 + r() * 0.009;
        var at = p0 + Math.floor((tER + (ch ? 0.0011 * r() : 0)) * sr), gER = er * 0.9 * Math.pow(0.86, j) * (r() < 0.5 ? -1 : 1), sm = 1 + Math.floor(j / 3);
        for (var q = 0; q < sm && at + q < n; q++) d[at + q] += gER / sm;
      }
      biq(d, 'hp', 110, 0.6, sr);                    // reverb sin barro: el grave del tema queda seco y firme
      biq(d, 'lp', 9000 + 5000 * bright, 0.6, sr);
      // final sin clic
      var fo = Math.floor(0.05 * sr); for (i = 0; i < fo; i++) d[n - 1 - i] *= i / fo;
      out.push(d);
    }
    // ancho: mezcla M/S de la cola (1 = canales independientes; 0 = mono)
    var L = out[0], R = out[1];
    for (i = 0; i < n; i++) { var m = (L[i] + R[i]) * 0.5, s = (L[i] - R[i]) * 0.5 * width; L[i] = m + s; R[i] = m - s; }
    // energía: igual a la sala vieja (match) o a una referencia fija
    var target = o.match ? (function () { var t = 0; for (var c2 = 0; c2 < o.match.numberOfChannels; c2++) t += energy(o.match.getChannelData(c2)); return t / o.match.numberOfChannels; })() : 0.012 * sr * secs;
    var have = (energy(L) + energy(R)) / 2, g = have > 0 ? Math.sqrt(target / have) : 1;
    var b = ctx.createBuffer(2, n, sr);
    for (i = 0; i < n; i++) { L[i] *= g; R[i] *= g; }
    b.getChannelData(0).set(L); b.getChannelData(1).set(R);
    return (C[key] = b);
  }

  /* ---------------- Cuerpos de instrumento ---------------- */
  // modos: [frecuencia Hz, ganancia, caída en s]; direct = cuánto del ataque pasa sin colorear
  var BODY = {
    nylon:    { dur: 0.08, direct: 0.8, modes: [[105, 0.18, 0.02], [205, 0.35, 0.016], [390, 0.42, 0.014], [520, 0.4, 0.011], [740, 0.38, 0.009], [1040, 0.32, 0.006], [1650, 0.24, 0.004], [2500, 0.16, 0.003], [3400, 0.1, 0.002]], hp: 85, lp: 9000, band: [100, 5000] },
    acero:    { dur: 0.07, direct: 0.8, modes: [[115, 0.18, 0.02], [225, 0.32, 0.016], [455, 0.4, 0.012], [690, 0.4, 0.01], [1100, 0.36, 0.007], [2200, 0.26, 0.004], [3300, 0.16, 0.003], [4800, 0.1, 0.002]], hp: 90, lp: 12000, band: [120, 6000] },
    madera:   { dur: 0.07, direct: 0.6, modes: [[82, 0.45, 0.03], [165, 0.6, 0.025], [310, 0.4, 0.015], [620, 0.25, 0.008], [1250, 0.12, 0.004]], hp: 45, lp: 9000, band: [70, 3000] },
    tabla:    { dur: 0.16, direct: 0.65, modes: [[70, 0.5, 0.08], [118, 0.5, 0.07], [180, 0.45, 0.06], [260, 0.4, 0.05], [370, 0.36, 0.045], [520, 0.3, 0.04], [740, 0.24, 0.03], [1020, 0.2, 0.025], [1450, 0.14, 0.018], [2100, 0.09, 0.012]], hp: 40, lp: 9000, band: [100, 5000] },
    acordeon: { dur: 0.05, direct: 0.7, modes: [[240, 0.5, 0.012], [480, 0.5, 0.01], [960, 0.4, 0.008], [1800, 0.3, 0.005]], hp: 90, lp: 7000, band: [200, 5000] },
    // filtros (respuesta horneada, sin modos): parlante de guitarra, caja de bajo, campana de metal
    parlante: { dur: 0.012, filters: [['hp', 80, 0.8], ['peak', 120, 1.4, 2.5], ['peak', 420, 1.1, -2.5], ['peak', 2400, 1.3, 4], ['peak', 3700, 3, -4], ['lp', 6800, 0.8]], refl: [[0.00055, -0.18], [0.0013, 0.1]], band: [150, 4000] },
    bajo:     { dur: 0.012, filters: [['hp', 34, 0.7], ['peak', 85, 1.2, 0], ['peak', 300, 1, -2.5], ['peak', 1100, 1.5, 3], ['lp', 4200, 0.8]], refl: [[0.0008, -0.12]], band: [45, 1200] },
    bronce:   { dur: 0.008, filters: [['hp', 120, 0.7], ['peak', 1150, 1.1, 3], ['peak', 2700, 1.6, 2.5], ['peak', 450, 1, -1.5], ['lp', 9000, 0.7]], refl: [[0.0004, 0.15]], band: [200, 5000] }
  };
  function body(ctx, kind) {
    var spec = BODY[kind]; if (!spec) return null;
    var C = cacheOf(ctx), key = 'body:' + kind;
    if (C[key]) return C[key];
    var sr = ctx.sampleRate, n = Math.max(8, Math.floor(spec.dur * sr)), d = new Float32Array(n), i;
    if (spec.modes) {
      var r = rng(4242 + kind.length * 31);
      d[0] = spec.direct;
      var modal = new Float32Array(n);
      spec.modes.forEach(function (m) {
        var w = 2 * Math.PI * m[0] / sr, dec = Math.exp(-1 / (m[2] * sr)), ph = r() * 0.6, a = m[1];
        for (i = 0; i < n; i++) { modal[i] += a * Math.sin(w * i + ph) * Math.pow(dec, i); }
      });
      // normalizar la parte modal a la misma energía que el impulso directo, y sumar
      var em = energy(modal), k = em > 0 ? Math.sqrt((1 - spec.direct * spec.direct) / em) : 0;
      for (i = 0; i < n; i++) d[i] += modal[i] * k;
      if (spec.hp) biq(d, 'hp', spec.hp, 0.7, sr);
      if (spec.lp) biq(d, 'lp', spec.lp, 0.7, sr);
    } else {
      d[0] = 1;
      (spec.refl || []).forEach(function (rf) { var at = Math.floor(rf[0] * sr); if (at < n) d[at] += rf[1]; });
      spec.filters.forEach(function (f) { biq(d, f[0], f[1], f[2], sr, f[3]); });
    }
    var fo = Math.min(n >> 2, Math.floor(0.003 * sr)); for (i = 0; i < fo; i++) d[n - 1 - i] *= i / fo;
    // ganancia: la respuesta media (en dB) dentro del registro del instrumento queda en 0 dB → el cuerpo colorea pero no sube ni baja el volumen
    var band = spec.band || [150, 4000], NF = 36, sum = 0;
    for (var fi = 0; fi < NF; fi++) {
      var fq = band[0] * Math.pow(band[1] / band[0], fi / (NF - 1)), w0 = 2 * Math.PI * fq / sr, re = 0, im = 0;
      for (i = 0; i < n; i++) { re += d[i] * Math.cos(w0 * i); im -= d[i] * Math.sin(w0 * i); }
      sum += Math.log(Math.max(1e-9, Math.sqrt(re * re + im * im)));
    }
    var g = Math.exp(-sum / NF);
    for (i = 0; i < n; i++) d[i] *= g;
    var b = ctx.createBuffer(1, n, sr); b.getChannelData(0).set(d);
    return (C[key] = b);
  }
  function insert(ctx, kind, wet) {
    var inp = ctx.createGain(), out = ctx.createGain(), buf = body(ctx, kind);
    if (!buf) { inp.connect(out); return { input: inp, output: out }; }
    wet = wet === undefined ? 1 : wet;
    var cv = ctx.createConvolver(); cv.normalize = false; cv.buffer = buf;
    var wg = ctx.createGain(); wg.gain.value = wet;
    inp.connect(cv); cv.connect(wg); wg.connect(out);
    if (wet < 1) { var dg = ctx.createGain(); dg.gain.value = 1 - wet; inp.connect(dg); dg.connect(out); }
    return { input: inp, output: out, conv: cv };
  }

  /* ---------------- Mezcla final ---------------- */
  function softCurve(ceil, knee, drive) {
    var N = 4096, c = new Float32Array(N), kn = knee * ceil, d = drive || 0;
    for (var i = 0; i < N; i++) {
      var x = i / (N - 1) * 2 - 1, ax = Math.abs(x);
      // saturación de cinta: tanh suave con ganancia unitaria en señal chica, luego techo con codo
      var s = ax * (1 - d) + d * Math.tanh(ax * 1.2) / 1.2;          // a −6 dBFS baja ~0,2 dB y a −2 dBFS ~0,5 dB: color, no limitador
      var y = s <= kn ? s : kn + (ceil - kn) * Math.tanh((s - kn) / (ceil - kn));
      c[i] = (x < 0 ? -1 : 1) * Math.min(y, ceil);
    }
    return c;
  }
  function master(ctx, o) {
    o = o || {};
    var c = ctx, nd = {};
    function bq(type, f, q, g) { var b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q !== undefined) b.Q.value = q; if (g !== undefined) b.gain.value = g; return b; }
    nd.input = c.createGain();
    nd.input.channelCount = 2; nd.input.channelCountMode = 'explicit'; nd.input.channelInterpretation = 'speakers';
    nd.hp1 = bq('highpass', 30, 0.54); nd.hp2 = bq('highpass', 30, 1.31);           // Butterworth de 4.º orden
    nd.low = bq('lowshelf', 110, undefined, o.low || 0);
    nd.mud = bq('peaking', 300, 0.9, o.mud === undefined ? -1.5 : o.mud);
    nd.pres = bq('peaking', 3000, 0.8, o.pres === undefined ? 1.5 : o.pres);
    nd.air = bq('highshelf', 10000, undefined, o.air === undefined ? 3 : o.air);
    nd.input.connect(nd.hp1); nd.hp1.connect(nd.hp2); nd.hp2.connect(nd.low); nd.low.connect(nd.mud); nd.mud.connect(nd.pres); nd.pres.connect(nd.air);
    var last = nd.air;
    // excitador: los sintes horneados con paso bajo no tienen brillo que realzar; aquí se genera un poco (armónicos de lo que pasa de 3,2 kHz), como un excitador de estudio
    nd.exHP = bq('highpass', 3200, 0.7); nd.exSh = c.createWaveShaper(); nd.exG = c.createGain(); nd.exHP2 = bq('highpass', 5000, 0.7);
    var exc = new Float32Array(1024); for (var ei = 0; ei < 1024; ei++) { var ex = ei / 511.5 - 1; exc[ei] = Math.tanh(4 * ex) - 0.6 * ex; }
    nd.exSh.curve = exc; nd.exSh.oversample = '2x'; nd.exG.gain.value = o.excite === undefined ? 0.12 : o.excite;
    nd.mix = c.createGain();
    nd.air.connect(nd.mix); nd.air.connect(nd.exHP); nd.exHP.connect(nd.exSh); nd.exSh.connect(nd.exHP2); nd.exHP2.connect(nd.exG); nd.exG.connect(nd.mix);
    last = nd.mix;
    var width = o.width === undefined ? 1.25 : o.width;
    if (Math.abs(width - 1) > 0.01 && c.createChannelSplitter && c.createChannelMerger) {
      // M/S: M = (L+R)/2, S = (L−R)/2; los lados pasan por un paso alto (el grave queda en mono, firme) y se multiplican por width
      var sp = c.createChannelSplitter(2), mg = c.createChannelMerger(2), M = c.createGain(), Sd = c.createGain(), lM = c.createGain(), rM = c.createGain(), lS = c.createGain(), rS = c.createGain();
      lM.gain.value = 0.5; rM.gain.value = 0.5; lS.gain.value = 0.5; rS.gain.value = -0.5;
      last.connect(sp); sp.connect(lM, 0); sp.connect(rM, 1); sp.connect(lS, 0); sp.connect(rS, 1);
      lM.connect(M); rM.connect(M); lS.connect(Sd); rS.connect(Sd);
      var sHP = bq('highpass', 160, 0.7), sW = c.createGain(), sLo = c.createGain(), sLoLP = bq('lowpass', 160, 0.7), inv = c.createGain();
      sW.gain.value = width; sLo.gain.value = 0.35;                                   // lo grave de los lados casi se va (mono abajo)
      Sd.connect(sHP); sHP.connect(sW); Sd.connect(sLoLP); sLoLP.connect(sLo);
      var Sum = c.createGain(); sW.connect(Sum); sLo.connect(Sum);
      inv.gain.value = -1; Sum.connect(inv);
      M.connect(mg, 0, 0); M.connect(mg, 0, 1); Sum.connect(mg, 0, 0); inv.connect(mg, 0, 1);
      nd.width = sW; last = mg;
    }
    nd.gain = c.createGain(); nd.gain.gain.value = o.gain || 1;
    nd.clip = c.createWaveShaper(); nd.clip.curve = softCurve(o.ceil || 0.89, 0.62, o.drive === undefined ? 0.25 : o.drive); nd.clip.oversample = '4x';
    nd.output = c.createGain();
    last.connect(nd.gain); nd.gain.connect(nd.clip); nd.clip.connect(nd.output);
    // tono por pieza o nivel, con rampa (o = {low, mud, pres, air, excite, gain, width})
    function tone(t, secs) {
      t = t || {}; var now = c.currentTime, tc = secs === undefined ? 0.4 : Math.max(0.001, secs / 3);
      function to(p, v) { if (v === undefined) return; p.cancelScheduledValues(now); p.setTargetAtTime(v, now, tc); }
      to(nd.low.gain, t.low); to(nd.mud.gain, t.mud); to(nd.pres.gain, t.pres); to(nd.air.gain, t.air); to(nd.exG.gain, t.excite); to(nd.gain.gain, t.gain);
      if (nd.width) to(nd.width.gain, t.width);
    }
    return { input: nd.input, output: nd.output, nodes: nd, tone: tone };
  }

  // Ayuda para los motores: conecta `from` → master → `to`. Si algo falla, conecta directo y devuelve null.
  function chain(ctx, from, to, o) {
    try { var m = master(ctx, o); from.connect(m.input); m.output.connect(to); return m; }
    catch (e) { try { from.connect(to); } catch (e2) { /* nada */ } return null; }
  }

  A.estudio = { room: room, body: body, insert: insert, master: master, chain: chain, _biq: biq, _BODY: BODY };
})();
