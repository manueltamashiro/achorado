/* ACHORADO — js/audio/partitura.js: LA PARTITURA DEL MIEDO (TERROR.md, «La partitura»).
   Un vals criollo propio, en caja de música, que dice cómo estás sin decirlo:
     calma — en la animita: el vals entero, en mayor, con bordón y chasquido de guitarra; es el tema del lugar seguro.
     caja  — algo te ronda: el mismo vals en menor, a pedazos, con la cuerda gastada (se cae de tono y se come notas cuanto más miedo tienes).
     caza  — te tienen: contrabajos en 3+3+2, cuerdas altas en cluster que se cierran, y el vals no vuelve hasta que te sueltan.
   Debajo, una cama de cuerdas graves en segundas menores que se abre con la tensión. La maneja terror.js (hush), solo cuando la música del barrio
   se retira: nunca pisa el compás del combate. Sale por el bus de efectos y también obedece al volumen de música.
   API: ACH.audio.partitura = { paso(st), parar(), nueva(ctx, out), info(), P } */
(function () {
  'use strict';
  var A = (window.ACH = window.ACH || {}).audio = window.ACH.audio || {}, P = { on: true, vol: 0.9, caja: 0.15, cama: 0.13, caza: 0.34, cuerdas: 0.055 };
  // [nota MIDI, negras]; 0 = silencio. Dieciséis compases de 3/4 en La menor
  var VALS = [[76, 2], [75, 0.5], [76, 0.5], [72, 1], [69, 2], [71, 2], [70, 0.5], [71, 0.5], [68, 3], [74, 2], [73, 0.5], [74, 0.5], [71, 1], [68, 1], [64, 1], [72, 2], [71, 1], [69, 3], [73, 1], [76, 1], [79, 1], [78, 0.5], [79, 0.5], [76, 2], [77, 2], [76, 0.5], [77, 0.5], [74, 3], [76, 1], [72, 1], [69, 1], [71, 1], [68, 1], [64, 1], [69, 3], [0, 3]];
  var ACO = ['A', 'A', 'E', 'E', 'E', 'E', 'A', 'A', 'S', 'S', 'D', 'D', 'A', 'E', 'A', 'A'];
  var AC = { A: [45, [57, 60, 64]], E: [40, [56, 59, 62]], S: [45, [55, 61, 64]], D: [50, [57, 62, 65]] };
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function mayor(m) { var c = m % 12; return c === 0 ? m + 1 : c === 5 ? m + 1 : m; }   // Do → Do#, Fa → Fa#
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function nueva(ctx, dst) {
    var out = ctx.createGain(), seco = ctx.createGain(), env = ctx.createGain(), con = ctx.createConvolver(), cam = null, nodos = 0, S = { t: 0, i: 0, compas: 0, modo: '', pausa: 0, hechas: 0, notas: 0 };
    // una sala grande y oscura, propia: la caja de música suena lejos aunque estés en la calle
    var n = Math.floor(ctx.sampleRate * 2.4), ir = ctx.createBuffer(2, n, ctx.sampleRate), c, i; for (c = 0; c < 2; c++) { var d = ir.getChannelData(c), lp = 0; for (i = 0; i < n; i++) { var k = i / n; lp += ((Math.random() * 2 - 1) - lp) * (0.5 - 0.42 * k); d[i] = lp * Math.pow(1 - k, 2.6) * (i < 700 ? i / 700 : 1); } }
    con.buffer = ir; out.gain.value = 1; seco.gain.value = 0.72; env.gain.value = 0.85; out.connect(seco); seco.connect(dst); out.connect(env); env.connect(con); con.connect(dst);
    function osc(type, f, t, dur, g0, a, dest, f1) { var o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.linearRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(g0, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05); S.notas++; return o; }
    function pan(x) { if (!ctx.createStereoPanner) return out; var p = ctx.createStereoPanner(); p.pan.value = x; p.connect(out); return p; }
    // lengüeta de caja de música: fundamental, parciales de barra de acero y el clic del diente
    function lengueta(t, m, v, gasto) { var cae = 1 - gasto * (0.012 + 0.03 * Math.random()), f = hz(m) * (1 + (Math.random() - 0.5) * 0.004 + gasto * 0.012 * Math.sin(t * 1.7)), p = pan(clamp((m - 71) * 0.05, -0.5, 0.5)); osc('sine', f, t, 1.9, v, 0.003, p, f * cae); osc('sine', f * 2.005, t, 0.8, v * 0.30, 0.002, p, f * 2.005 * cae); osc('sine', f * 5.42, t, 0.22, v * 0.20, 0.001, p); osc('triangle', f * 9.1, t, 0.03, v * 0.18, 0.001, p); }
    function bordon(t, m, v) { var f = hz(m), g = ctx.createBiquadFilter(); g.type = 'lowpass'; g.frequency.setValueAtTime(1500, t); g.frequency.exponentialRampToValueAtTime(260, t + 0.6); g.connect(out); osc('triangle', f, t, 1.5, v, 0.006, g); osc('sawtooth', f, t, 0.7, v * 0.25, 0.004, g); }
    function chasquido(t, L, v) { var g = ctx.createBiquadFilter(); g.type = 'lowpass'; g.frequency.value = 1700; g.connect(out); L.forEach(function (m, i) { osc('triangle', hz(mayor(m)), t + i * 0.012, 0.55, v, 0.004, g); }); }
    function ruido(t, dur, f, q, v) { var N = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, N, ctx.sampleRate), x = b.getChannelData(0), s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain(); for (var i = 0; i < N; i++) x[i] = Math.random() * 2 - 1; s.buffer = b; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(bp); bp.connect(g); g.connect(out); s.start(t); S.notas++; }
    // contrabajo golpeado con la vara del arco
    function vara(t, m, v) { var f = hz(m), g = ctx.createBiquadFilter(); g.type = 'lowpass'; g.frequency.setValueAtTime(900, t); g.frequency.exponentialRampToValueAtTime(140, t + 0.22); g.connect(out); osc('sawtooth', f, t, 0.34, v * 0.55, 0.004, g); osc('sine', f, t, 0.42, v * 0.8, 0.004, g, f * 0.93); ruido(t, 0.05, 1900, 1.4, v * 0.35); }
    // cuerdas altas: cinco voces a medio tono que se cierran sobre una, con el arco temblando
    function cluster(t, dur, m, v) { var g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(), h = ctx.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 500; g.gain.value = 0.72; l.frequency.setValueAtTime(8, t); l.frequency.linearRampToValueAtTime(13, t + dur); lg.gain.value = 0.28; l.connect(lg); lg.connect(g.gain); l.start(t); l.stop(t + dur + 0.1); g.connect(h); h.connect(out); for (var i = 0; i < 5; i++) { var o = ctx.createOscillator(), q = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz(m + i - 2) * (1 + (Math.random() - 0.5) * 0.006), t); o.frequency.linearRampToValueAtTime(hz(m + (i - 2) * 0.35), t + dur); q.gain.setValueAtTime(0.0001, t); q.gain.linearRampToValueAtTime(v, t + dur * 0.8); q.gain.linearRampToValueAtTime(0.0001, t + dur); o.connect(q); q.connect(g); o.start(t); o.stop(t + dur + 0.05); S.notas++; } }
    // la cama: contrabajos en segundas menores; se crea cuando hace falta y se apaga sola
    function cama(on, x, now) {
      if (on && !cam) { var g = ctx.createGain(), f = ctx.createBiquadFilter(), l = ctx.createOscillator(), lg = ctx.createGain(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 160; f.Q.value = 1.2; l.frequency.value = 0.13; lg.gain.value = 45; l.connect(lg); lg.connect(f.frequency); l.start(); f.connect(g); g.connect(out); cam = { g: g, f: f, o: [l], v: 0 }; [38, 38.06, 39, 45, 50.9].forEach(function (m, i) { var o = ctx.createOscillator(), q = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(m); q.gain.value = i === 4 ? 0.10 : 0.22; o.connect(q); q.connect(f); o.start(); cam.o.push(o); }); }
      if (!cam) return; var v = on ? P.cama * x : 0; cam.g.gain.cancelScheduledValues(now); cam.g.gain.setTargetAtTime(v, now, on ? 1.4 : 0.8); if (on) cam.g.gain.setTargetAtTime(0, now + 1.1, 0.5);   // si nadie la refresca (pausa, película, muerte), se apaga sola
       cam.f.frequency.setTargetAtTime(150 + 620 * x * x, now, 1.2); if (on) cam.fin = 0; else if (!cam.fin) cam.fin = now + 5; else if (now > cam.fin) { cam.o.forEach(function (o) { try { o.stop(); } catch (e) { /* ya paró */ } }); cam.g.disconnect(); cam = null; }
    }
    /* st: { modo: '' | 'calma' | 'caja' | 'caza', s: miedo 0..1, vol } · llena hasta `hasta` segundos */
    function tocar(st, hasta) {
      var now = ctx.currentTime, s = clamp(st.s || 0, 0, 1), v = P.vol * (st.vol === undefined ? 1 : st.vol); out.gain.setTargetAtTime(v, now, 0.3);
      cama(st.modo === 'caja' || st.modo === 'caza', 0.35 + 0.65 * s, now); if (st.modo !== S.modo) { if (st.modo && (st.modo === 'calma' || !S.modo || S.modo === 'calma')) { S.i = 0; S.compas = 0; } S.t = Math.max(now + (st.modo === 'caza' ? 0.05 : 0.7), st.modo === 'caza' ? 0 : S.t); S.modo = st.modo; S.pausa = 0; }
      if (!st.modo) return; if (S.t < now - 0.5) S.t = now + 0.1; var tope = 24;
      while (S.t < now + hasta && tope-- > 0) {
        if (st.modo === 'caza') {   // un compás de 3+3+2 corcheas
          var q = 60 / (92 + 54 * s) / 2, b = S.compas % 4, i, R = b === 3 ? [0, 2, 3, 5, 6, 7] : [0, 3, 6]; for (i = 0; i < R.length; i++) vara(S.t + R[i] * q, [33, 33, 34, 32][b] + (R[i] === 6 ? 1 : 0), P.caza * (R[i] ? 0.7 : 1) * (0.6 + 0.4 * s)); if (b === 0) cluster(S.t, q * 32 * 0.96, 81 + (S.compas >> 2) % 3, P.cuerdas * (0.4 + 0.6 * s)); S.t += q * 8; S.compas++; continue;
        }
        var N = VALS[S.i], cal = st.modo === 'calma', neg = 60 / (cal ? 104 : 84 - 26 * s), gasto = cal ? 0.05 : 0.25 + 0.75 * s, pos = 0, j; for (j = 0; j < S.i; j++) pos += VALS[j][1];
        if (S.pausa > 0) { S.t += S.pausa; S.pausa = 0; continue; }
        if (N[0] && (cal || Math.random() > 0.05 + 0.30 * s * s)) lengueta(S.t + (cal ? 0 : Math.random() * 0.05 * gasto), cal ? mayor(N[0]) : N[0], P.caja * (cal ? 0.85 : 0.75 + 0.3 * Math.random()), gasto);
        if (cal && Math.abs(pos % 3) < 0.01) { var a = AC[ACO[Math.floor(pos / 3) % 16]]; bordon(S.t, a[0], 0.10); chasquido(S.t + neg, a[1], 0.020); chasquido(S.t + neg * 2, a[1], 0.017); }
        S.t += N[1] * neg * (cal ? 1 : 1 + 0.25 * gasto * Math.max(0, Math.sin(pos))); S.i++; S.hechas++;
        if (S.i >= VALS.length) { S.i = 0; S.pausa = cal ? 1.2 : 6 + Math.random() * 8; } else if (!cal && Math.abs((pos + N[1]) % 12) < 0.01) S.pausa = 1.6 + Math.random() * (5 - 3 * s);   // tras cada frase, la caja se atasca un rato
      }
    }
    return { tocar: tocar, S: S, out: out };
  }

  var viva = null;
  function paso(st) {
    if (!P.on || !A.ctx || !A.bus || !A.bus.sfx) return; if (!viva && !st.modo) return;
    try { if (!viva || viva.ctx !== A.ctx) { viva = nueva(A.ctx, A.bus.sfx); viva.ctx = A.ctx; } st.vol = (st.vol === undefined ? 1 : st.vol) * (A.musicLevel ? Math.min(1, A.musicLevel() / 0.6) : 1); viva.tocar(st, 0.9); } catch (e) { P.on = false; if (window.console) console.warn('[ACHORADO] partitura', e); }
  }
  A.partitura = { VALS: VALS, ACO: ACO, AC: AC, mayor: mayor, paso: paso, parar: function () { if (viva) paso({ modo: '', s: 0 }); }, nueva: nueva, P: P, info: function () { return viva ? { modo: viva.S.modo, notas: viva.S.notas, i: viva.S.i, t: +(viva.S.t - A.ctx.currentTime).toFixed(2) } : null; } };
})();
