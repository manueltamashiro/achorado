/* ACHORADO — js/audio/terror-sfx.js: los sonidos del miedo (TERROR.md), sintetizados como todo lo demás. Van después de sfx.js. */
(function () {
  'use strict';
  var A = (window.ACH = window.ACH || {}).audio = window.ACH.audio || {}, R = A.recipes = A.recipes || {}, lib = A.lib = A.lib || {};
  function rr(a, b) { return a + (b - a) * Math.random(); }
  function T0(ctx) { return ctx.currentTime + 0.008; }
  function def(name, fn, o) { R[name] = function (ctx, out, d, L) { return fn(ctx, out, d || {}, L || lib); }; for (var k in o) R[name][k] = o[k]; }
  function modal(L, ctx, o, t, q) { L.modal(ctx, o, t, { freqs: q.modes.map(function (m) { return m[0]; }), decays: q.modes.map(function (m) { return m[1]; }), gains: q.modes.map(function (m) { return m[2]; }), gain: q.gain }); }
  // golpe grave de corazón: dos latidos (bum-bum); k = cuánto miedo
  def('terror.latido', function (ctx, out, d, L) {
    var t = T0(ctx), k = d.k || 0.5, o = L.bus(ctx, out, 0.20 + 0.42 * k), g = 0.13 + 0.06 * (1 - k);
    [[0, 1], [g + 0.05, 0.72]].forEach(function (b) { L.tone(ctx, o, t + b[0], { f0: 74, f1: 38, d: 0.13, a: 0.006, gain: 0.95 * b[1] }); L.noiseHit(ctx, o, t + b[0], { kind: 'pink', type: 'lowpass', f: 190, a: 0.004, d: 0.06, gain: 0.5 * b[1] }); });
  }, { cooldown: 0.25, dur: 0.6, priority: 4 });
  def('terror.aliento', function (ctx, out, d, L) {
    var t = T0(ctx), k = d.k || 0.5, o = L.bus(ctx, out, 0.05 + 0.13 * k);
    L.noiseHit(ctx, o, t, { type: 'bandpass', f: 1500, f1: 2300, q: 0.9, a: 0.22, d: 0.28, gain: 0.5 });
    L.noiseHit(ctx, o, t + 0.62, { kind: 'pink', type: 'bandpass', f: 1150, f1: 620, q: 0.8, a: 0.12, d: 0.46, gain: 0.7 });
  }, { cooldown: 0.8, dur: 1.4, priority: 2 });
  // cuarto de tono, frotado: sube y se queda temblando
  def('terror.sting', function (ctx, out, d, L) {
    var t = T0(ctx), k = d.k || 0.6, o = L.bus(ctx, out, (d.soft ? 0.05 : 0.10) + 0.12 * k), g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(5200, t + 0.35); lp.frequency.exponentialRampToValueAtTime(700, t + 2.4);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + (d.soft ? 0.3 : 0.05)); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6); lp.connect(g); g.connect(o);
    [220, 233.5, 311, 329.6, 466, 480].forEach(function (f, i) { var s = ctx.createOscillator(), v = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); s.type = 'sawtooth'; s.frequency.setValueAtTime(f * 0.94, t); s.frequency.linearRampToValueAtTime(f, t + 0.12); l.frequency.value = 6 + i; lg.gain.value = 18; l.connect(lg); lg.connect(s.detune); v.gain.value = 0.16; s.connect(v); v.connect(lp); s.start(t); l.start(t); s.stop(t + 2.7); l.stop(t + 2.7); });
    L.tone(ctx, o, t, { f0: 60, f1: 32, d: 0.7, a: 0.01, gain: 0.7 });
  }, { cooldown: 1.5, dur: 3, priority: 5 });
  // el susto: golpe, grito y cuerdas a la vez
  def('terror.susto', function (ctx, out, d, L) {
    var t = T0(ctx), o = L.bus(ctx, out, d.soft ? 0.18 : 0.46);
    L.tone(ctx, o, t, { f0: 130, f1: 34, d: 0.55, a: 0.002, gain: 1 }); L.noiseHit(ctx, o, t, { type: 'bandpass', f: 1800, f1: 600, q: 0.6, a: 0.002, d: 0.35, gain: 0.7 });
    L.voice(ctx, o, t + 0.02, { dur: 0.95, f0: [[0, 640], [0.12, 990], [0.6, 900], [1, 520]], vowels: [[0, 'e'], [0.3, 'a'], [1, 'ae']], amp: [[0, 0], [0.03, 1], [0.6, 0.9], [1, 0]], fscale: 1.12, bw: 1.6, breath: 0.6, rasp: 0.6, raspHz: 92, jitter: 0.05, gain: 2.4, drive: 0.7 });
    [523, 554, 740, 784, 1108].forEach(function (f) { var s = ctx.createOscillator(), g = ctx.createGain(); s.type = 'sawtooth'; s.frequency.setValueAtTime(f, t); s.frequency.linearRampToValueAtTime(f * 1.06, t + 0.8); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.075, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1); s.connect(g); g.connect(o); s.start(t); s.stop(t + 1.2); });
  }, { cooldown: 1, dur: 1.6, priority: 6 });
  def('terror.tapaGrito', function (ctx, out, d, L) {
    var t = T0(ctx), o = L.bus(ctx, out, d.soft ? 0.14 : 0.30);
    L.voice(ctx, o, t, { dur: 1.5, f0: [[0, 420], [0.15, 880], [0.5, 760], [1, 190]], vowels: [[0, 'i'], [0.4, 'a'], [1, 'u']], amp: [[0, 0], [0.05, 1], [0.7, 0.6], [1, 0]], fscale: 1.1, bw: 1.8, breath: 0.9, rasp: 0.5, raspHz: 70, vib: 0.05, vibHz: 8, jitter: 0.05, gain: 2.2, drive: 0.5 });
    L.noiseHit(ctx, o, t + 0.2, { type: 'bandpass', f: 3800, f1: 900, q: 0.7, a: 0.1, d: 1.2, gain: 0.5 });
  }, { cooldown: 1, dur: 2, priority: 5 });
  // susurro: sílabas de aire pegadas al oído, sin palabras que se entiendan del todo («a-le-xan-der»)
  def('terror.susurro', function (ctx, out, d, L) {
    var t = T0(ctx), o = L.bus(ctx, out, 0.30), v = ['a', 'e', 'a', 'e'], i;
    for (i = 0; i < 4; i++) { L.voice(ctx, o, t + i * 0.21, { dur: 0.22, f0: [[0, 130], [1, 118]], vowels: [[0, v[i]], [1, 'uh']], amp: [[0, 0], [0.3, 0.9], [1, 0]], fscale: 1.15, bw: 2, breath: 2.4, rasp: 0, gain: 0.55 }); if (i === 2) L.noiseHit(ctx, o, t + i * 0.21 - 0.05, { type: 'highpass', f: 5200, a: 0.03, d: 0.09, gain: 0.35 }); }
    L.noiseHit(ctx, o, t + 0.85, { type: 'bandpass', f: 1800, f1: 900, q: 0.8, a: 0.2, d: 0.6, gain: 0.22 });
  }, { cooldown: 2, dur: 2, priority: 4 });
  def('terror.tacones', function (ctx, out, d, L) {
    var t = T0(ctx), o = L.bus(ctx, out, 0.30), n = d.n || 2;
    for (var i = 0; i < n; i++) { var q = t + i * 0.40; modal(L, ctx, o, q, { modes: [[1650, 0.02, 0.6], [2900, 0.012, 0.35], [820, 0.03, 0.5]], gain: 0.5 }); L.noiseHit(ctx, o, q, { type: 'bandpass', f: 2600, q: 2, a: 0.0008, d: 0.014, gain: 0.7 }); L.tone(ctx, o, q, { f0: 190, f1: 90, d: 0.04, gain: 0.35 }); }
    L.noiseHit(ctx, o, t + 0.1, { kind: 'pink', type: 'bandpass', f: 2600, f1: 1400, q: 0.6, a: 0.2, d: 0.5, gain: 0.10 });   // la seda
  }, { cooldown: 0.4, dur: 2.4, priority: 4 });
  def('terror.paso', function (ctx, out, d, L) {
    var t = T0(ctx), o = L.bus(ctx, out, 0.24 + 0.2 * (d.k || 0)); L.tone(ctx, o, t, { f0: 105, f1: 55, d: 0.07, gain: 0.6 }); L.noiseHit(ctx, o, t, { kind: 'pink', type: 'bandpass', f: 780, q: 0.9, a: 0.004, d: 0.06, gain: 0.5 }); L.noiseHit(ctx, o, t + 0.06, { type: 'bandpass', f: 2600, q: 0.8, a: 0.02, d: 0.1, gain: 0.14 });
  }, { cooldown: 0.15, dur: 0.4, priority: 4 });
  def('terror.apagon', function (ctx, out, d, L) {
    var t = T0(ctx), o = L.bus(ctx, out, 0.34), s = ctx.createOscillator(), g = ctx.createGain(); s.type = 'sawtooth'; s.frequency.setValueAtTime(120, t); s.frequency.exponentialRampToValueAtTime(22, t + 1.5); g.gain.setValueAtTime(0.22, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7); s.connect(g); g.connect(o); s.start(t); s.stop(t + 1.8);
    for (var i = 0; i < 6; i++) L.noiseHit(ctx, o, t + i * 0.16, { type: 'bandpass', f: rr(1500, 3200), q: 3, a: 0.001, d: 0.03, gain: 0.5 });
    L.tone(ctx, o, t + 0.95, { f0: 70, f1: 30, d: 0.6, gain: 0.8 });
  }, { cooldown: 2, dur: 2.2, priority: 5 });
  // la sirena de la Negrura: dos bocinas viejas que suben, se quedan y bajan, desafinadas entre sí, lejos
  def('terror.sirena', function (ctx, out, d, L) {
    var t = T0(ctx), o = L.bus(ctx, out, d.soft ? 0.10 : 0.24), lp = ctx.createBiquadFilter(), g = ctx.createGain(); lp.type = 'lowpass'; lp.Q.value = 0.8; lp.frequency.setValueAtTime(380, t); lp.frequency.linearRampToValueAtTime(1250, t + 2.6); lp.frequency.linearRampToValueAtTime(420, t + 6.4);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.42, t + 1.4); g.gain.setValueAtTime(0.42, t + 4.2); g.gain.linearRampToValueAtTime(0.0001, t + 6.9); lp.connect(g); g.connect(o);
    [[1, 0], [1.017, 0.12], [1.189, 0.3], [0.5, 0]].forEach(function (q) { var s = ctx.createOscillator(), v = ctx.createGain(); s.type = 'sawtooth'; v.gain.value = q[0] === 0.5 ? 0.3 : 0.24; s.frequency.setValueAtTime(92 * q[0], t); s.frequency.exponentialRampToValueAtTime(418 * q[0], t + 2.7 + q[1]); s.frequency.setValueAtTime(418 * q[0], t + 4.1); s.frequency.exponentialRampToValueAtTime(84 * q[0], t + 6.9); s.connect(v); v.connect(lp); s.start(t); s.stop(t + 7); });
    L.tone(ctx, o, t, { f0: 44, f1: 31, d: 5.5, a: 1.5, gain: 0.55 });
  }, { cooldown: 8, dur: 7.2, priority: 6 });
  def('terror.vuelve', function (ctx, out, d, L) { var t = T0(ctx), o = L.bus(ctx, out, 0.16); for (var i = 0; i < 5; i++) { L.noiseHit(ctx, o, t + i * rr(0.08, 0.2), { type: 'highpass', f: 3000, a: 0.001, d: 0.02, gain: 0.5 }); } L.tone(ctx, o, t + 0.5, { f0: 118, f1: 121, d: 0.7, a: 0.1, gain: 0.25 }); }, { cooldown: 1, dur: 1.5, priority: 2 });
  def('terror.portazo', function (ctx, out, d, L) {
    var t = T0(ctx), o = L.bus(ctx, out, d.soft ? 0.18 : 0.42); L.tone(ctx, o, t, { f0: 95, f1: 42, d: 0.28, a: 0.001, gain: 0.9 });
    for (var i = 0; i < 4; i++) { modal(L, ctx, o, t + i * 0.055, { modes: [[rr(300, 420), 0.28, 0.5], [rr(700, 900), 0.2, 0.4], [rr(1400, 1900), 0.12, 0.3]], gain: 0.5 / (i + 1) }); L.noiseHit(ctx, o, t + i * 0.055, { type: 'bandpass', f: 1600, q: 0.8, a: 0.001, d: 0.09, gain: 0.55 / (i + 1) }); }
  }, { cooldown: 1, dur: 1.2, priority: 5 });
  def('terror.grito', function (ctx, out, d, L) {   // alguien, a varias cuadras; se corta de golpe
    var t = T0(ctx), o = L.bus(ctx, out, 0.9); L.voice(ctx, o, t, { dur: 1.35, f0: [[0, 380], [0.15, 720], [0.7, 690], [0.93, 610], [1, 300]], vowels: [[0, 'o'], [0.2, 'a'], [1, 'a']], amp: [[0, 0], [0.08, 1], [0.92, 0.9], [0.96, 0], [1, 0]], fscale: 1.08, bw: 1.2, breath: 0.35, rasp: 0.35, raspHz: 60, vib: 0.03, vibHz: 6, jitter: 0.03, gain: 2.4, drive: 0.4 });
  }, { cooldown: 3, dur: 2.2, priority: 4 });
  def('terror.graznido', function (ctx, out, d, L) { var t = T0(ctx), o = L.bus(ctx, out, 0.2); for (var i = 0; i < 3; i++) L.voice(ctx, o, t + i * 0.24, { dur: 0.17, f0: [[0, 470], [1, 330]], vowels: [[0, 'a'], [1, 'ae']], amp: [[0, 0], [0.1, 1], [1, 0]], fscale: 1.5, bw: 2, breath: 0.7, rasp: 0.8, raspHz: 75, gain: 1.5, drive: 0.6 }); }, { cooldown: 1, dur: 1.2, priority: 3 });
  // huesos y tela: un cuerpo que se mueve en el piso
  function bones(ctx, o, t, n, span, L) { for (var i = 0; i < n; i++) { var q = t + rr(0, span); L.noiseHit(ctx, o, q, { type: 'bandpass', f: rr(900, 2600), q: 5, a: 0.0006, d: 0.012, gain: rr(0.3, 0.8) }); L.tone(ctx, o, q, { f0: rr(240, 460), f1: rr(110, 200), d: 0.022, gain: 0.3 }); } }
  def('terror.cuerpo', function (ctx, out, d, L) { var t = T0(ctx), o = L.bus(ctx, out, 0.30); bones(ctx, o, t, 4, 0.5, L); L.noiseHit(ctx, o, t, { kind: 'pink', type: 'bandpass', f: 520, f1: 1200, q: 0.7, a: 0.2, d: 0.5, gain: 0.35 }); L.voice(ctx, o, t + 0.3, { dur: 0.7, f0: [[0, 58], [1, 74]], vowels: [[0, 'm'], [1, 'uh']], amp: [[0, 0], [0.4, 0.7], [1, 0]], fscale: 0.86, bw: 1.6, breath: 0.6, rasp: 0.6, raspHz: 22, gain: 1.6 }); }, { cooldown: 0.5, dur: 1.4, priority: 3 });
  def('terror.levanta', function (ctx, out, d, L) { var t = T0(ctx), o = L.bus(ctx, out, 0.36); bones(ctx, o, t, 11, 1.0, L); L.voice(ctx, o, t + 0.1, { dur: 1.2, f0: [[0, 52], [0.6, 88], [1, 150]], vowels: [[0, 'm'], [0.4, 'uh'], [1, 'a']], amp: [[0, 0], [0.3, 0.6], [0.9, 1], [1, 0]], fscale: 0.9, bw: 1.5, breath: 0.6, rasp: 0.6, raspHz: 27, gargle: 0.4, jitter: 0.04, gain: 2.6, drive: 0.4 }); }, { cooldown: 0.3, dur: 1.8, priority: 5 });
  def('terror.agarre', function (ctx, out, d, L) {
    var t = T0(ctx), o = L.bus(ctx, out, d.soft ? 0.18 : 0.36); L.tone(ctx, o, t, { f0: 150, f1: 48, d: 0.2, a: 0.002, gain: 0.9 }); L.noiseHit(ctx, o, t, { kind: 'pink', type: 'bandpass', f: 900, q: 0.8, a: 0.004, d: 0.16, gain: 0.8 });
    L.voice(ctx, o, t + 0.03, { dur: 0.95, f0: [[0, 150], [0.2, 235], [1, 120]], vowels: [[0, 'a'], [0.5, 'ae'], [1, 'o']], amp: [[0, 0], [0.05, 1], [0.7, 0.8], [1, 0]], fscale: 0.95, bw: 1.5, breath: 0.6, rasp: 0.7, raspHz: 46, gargle: 0.3, jitter: 0.05, gain: 3.2, drive: 0.7 });
  }, { cooldown: 0.5, dur: 1.4, priority: 6 });
  def('terror.forcejeo', function (ctx, out, d, L) { var t = T0(ctx), o = L.bus(ctx, out, 0.22); L.noiseHit(ctx, o, t, { kind: 'pink', type: 'bandpass', f: rr(500, 1100), q: 0.8, a: 0.01, d: 0.09, gain: 0.7 }); L.tone(ctx, o, t, { f0: rr(110, 150), f1: 70, d: 0.05, gain: 0.35 }); }, { cooldown: 0.05, dur: 0.3, priority: 4 });
  def('terror.zafar', function (ctx, out, d, L) { var t = T0(ctx), o = L.bus(ctx, out, 0.34); L.tone(ctx, o, t, { f0: 170, f1: 55, d: 0.16, gain: 0.8 }); L.noiseHit(ctx, o, t, { type: 'bandpass', f: 700, f1: 2200, q: 0.7, a: 0.01, d: 0.2, gain: 0.6 }); }, { cooldown: 0.3, dur: 0.5, priority: 5 });
  def('terror.arrastra', function (ctx, out, d, L) { var t = T0(ctx), o = L.bus(ctx, out, 0.22); L.noiseHit(ctx, o, t, { kind: 'pink', type: 'bandpass', f: 700, f1: 1500, q: 0.6, a: 0.08, d: 0.34, gain: 0.7 }); L.noiseHit(ctx, o, t + 0.24, { type: 'bandpass', f: 2400, q: 1, a: 0.03, d: 0.18, gain: 0.25 }); }, { cooldown: 0.3, dur: 0.8, priority: 3 });
  // las ruedas del candado y el candado: trinquete seco; al abrir, un golpe de fierro y la tapa que cruje
  def('terror.rueda', function (ctx, out, d, L) { var t = T0(ctx), o = L.bus(ctx, out, 0.26); [0, 0.035].forEach(function (q, i) { modal(L, ctx, o, t + q, { modes: [[rr(2300, 2600), 0.018, 0.6], [rr(4100, 4600), 0.012, 0.4], [960, 0.02, 0.3]], gain: i ? 0.5 : 0.3 }); }); }, { cooldown: 0.03, dur: 0.15, priority: 3 });
  def('terror.candado', function (ctx, out, d, L) {
    var t = T0(ctx), o = L.bus(ctx, out, 0.4); modal(L, ctx, o, t, { modes: [[rr(880, 960), 0.07, 0.6], [2150, 0.05, 0.5], [3900, 0.03, 0.3]], gain: 0.5 }); if (d.no) { modal(L, ctx, o, t + 0.09, { modes: [[840, 0.06, 0.6], [2050, 0.04, 0.4]], gain: 0.4 }); return; }
    modal(L, ctx, o, t + 0.16, { modes: [[520, 0.16, 0.6], [1460, 0.12, 0.5], [3100, 0.07, 0.3]], gain: 0.7 }); for (var i = 0; i < 14; i++) modal(L, ctx, o, t + 0.42 + i * 0.055 + rr(0, 0.02), { modes: [[300 + i * 16, 0.03, 0.5], [760 + i * 30, 0.02, 0.3]], gain: 0.16 }); L.tone(ctx, o, t + 1.25, { f0: 110, f1: 60, d: 0.16, a: 0.002, gain: 0.5 });
  }, { cooldown: 0.1, dur: 1.6, priority: 5 });
  // el tablero: la chispa (un arco que muerde y su zumbido de 60 Hz) y la cuchilla de cobre
  def('terror.chispa', function (ctx, out, d, L) {
    var t = T0(ctx), o = L.bus(ctx, out, d.k ? 0.42 : 0.30), i, s = ctx.createOscillator(), g = ctx.createGain(), D = d.k ? 0.9 : rr(0.18, 0.4); for (i = 0; i < (d.k ? 9 : 5); i++) L.noiseHit(ctx, o, t + rr(0, D), { type: 'bandpass', f: rr(2600, 6800), q: 1.6, a: 0.0006, d: rr(0.012, 0.05), gain: rr(0.5, 1) });
    s.type = 'sawtooth'; s.frequency.value = 120; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09, t + 0.02); g.gain.setValueAtTime(0.09, t + D); g.gain.exponentialRampToValueAtTime(0.0001, t + D + 0.12); s.connect(g); g.connect(o); s.start(t); s.stop(t + D + 0.15);
  }, { cooldown: 0.2, dur: 1.2, priority: 4 });
  // un cuello que cruje, seco, y una nota muy baja debajo
  def('terror.cuello', function (ctx, out, d, L) { var t = T0(ctx), o = L.bus(ctx, out, 0.36), i; for (i = 0; i < 6; i++) L.noiseHit(ctx, o, t + i * 0.045 + rr(0, 0.03), { type: 'bandpass', f: rr(900, 2400), q: 3, a: 0.0006, d: rr(0.008, 0.02), gain: rr(0.4, 0.9) }); L.tone(ctx, o, t + 0.1, { f0: 62, f1: 40, d: 1.6, a: 0.2, gain: 0.5 }); }, { cooldown: 1, dur: 2, priority: 5 });
  def('terror.cuchilla', function (ctx, out, d, L) { var t = T0(ctx), o = L.bus(ctx, out, 0.42); modal(L, ctx, o, t, { modes: [[rr(330, 370), 0.06, 0.6], [1240, 0.05, 0.5], [2900, 0.02, 0.4]], gain: 0.7 }); L.noiseHit(ctx, o, t, { type: 'bandpass', f: 2200, q: 1.2, a: 0.0008, d: 0.03, gain: 0.7 }); L.tone(ctx, o, t, { f0: 130, f1: 70, d: 0.06, gain: 0.5 }); }, { cooldown: 0.03, dur: 0.3, priority: 4 });
  def('terror.papel', function (ctx, out, d, L) { var t = T0(ctx), o = L.bus(ctx, out, 0.2); for (var i = 0; i < 5; i++) L.noiseHit(ctx, o, t + i * 0.045, { type: 'highpass', f: rr(2200, 4200), a: 0.004, d: 0.035, gain: rr(0.3, 0.7) }); }, { cooldown: 0.2, dur: 0.5, priority: 4 });
  // zumbido: un aire grave, dos senos desafinados que baten y metal lejano. Se encadena solo (7 s con cola)
  def('terror.zumbido', function (ctx, out, d, L) {
    var t = T0(ctx), k = d.k || 0.4, D = 9, o = L.bus(ctx, out, 0.10 + 0.16 * k), g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 2); g.gain.setValueAtTime(0.5, t + D - 2.4); g.gain.linearRampToValueAtTime(0.0001, t + D); g.connect(o);
    var b = rr(40, 46); [b, b * 1.013, b * 1.498, b * 2.12].forEach(function (f, i) { var s = ctx.createOscillator(), v = ctx.createGain(); s.type = i > 1 ? 'triangle' : 'sine'; s.frequency.setValueAtTime(f, t); s.frequency.linearRampToValueAtTime(f * rr(0.97, 1.03), t + D); v.gain.value = [0.6, 0.6, 0.16, 0.09 * k][i]; s.connect(v); v.connect(g); s.start(t); s.stop(t + D + 0.1); });
    if (k > 0.35) modal(L, ctx, g, t + rr(2, 5), { modes: [[rr(210, 260), 1.6, 0.4], [rr(520, 610), 1.2, 0.25], [rr(1180, 1300), 0.8, 0.12]], gain: 0.25 * k });
  }, { cooldown: 5, dur: 9.2, priority: 3 });
  /* ---- animitas, la quietud, el celular, el tarareo y los cortes ---- */
  def('terror.vela', function (ctx, out, d, L) { var t = T0(ctx), o = L.bus(ctx, out, 0.26); L.noiseHit(ctx, o, t, { type: 'highpass', f: 2600, a: 0.002, d: 0.16, gain: 0.5 }); L.noiseHit(ctx, o, t + 0.16, { kind: 'pink', type: 'bandpass', f: 900, f1: 420, q: 0.7, a: 0.03, d: 0.5, gain: 0.5 }); modal(L, ctx, o, t + 0.35, { modes: [[523, 1.8, 0.3], [784, 1.4, 0.2], [1568, 0.8, 0.08]], gain: 0.35 }); }, { cooldown: 0.5, dur: 2.4, priority: 5 });
  def('terror.apagaVela', function (ctx, out, d, L) { var t = T0(ctx), o = L.bus(ctx, out, 0.3); L.noiseHit(ctx, o, t, { kind: 'pink', type: 'bandpass', f: 1300, f1: 500, q: 0.7, a: 0.02, d: 0.22, gain: 0.8 }); L.noiseHit(ctx, o, t + 0.2, { type: 'highpass', f: 5200, a: 0.05, d: 0.6, gain: 0.12 }); }, { cooldown: 0.5, dur: 1.2, priority: 5 });
  // la cajita de música de la animita: en la menor, la última nota siempre llega tarde
  def('terror.cajita', function (ctx, out, d, L) {
    var t = T0(ctx), o = L.bus(ctx, out, 0.20), M = [[0, 69], [0.8, 72], [1.6, 76], [2.4, 74], [3.2, 72], [4.0, 71], [4.8, 72], [5.6, 69], [7.3, 64]];
    M.forEach(function (n, i) { var f = 440 * Math.pow(2, (n[1] + 12 - 69) / 12) * (1 + rr(-0.002, 0.002)); modal(L, ctx, o, t + n[0] + rr(0, 0.02), { modes: [[f, 1.5, 0.5], [f * 3.01, 0.35, 0.13], [f * 5.4, 0.12, 0.06]], gain: i === 8 ? 0.34 : 0.45 }); if (i % 2 === 0) modal(L, ctx, o, t + n[0], { modes: [[f / 4, 1.9, 0.3], [f / 2, 1.0, 0.12]], gain: 0.4 }); });
  }, { cooldown: 5, dur: 9.4, priority: 4 });
  // la quietud: el aire se va hacia adentro y queda un silbido
  def('terror.quietud', function (ctx, out, d, L) { var t = T0(ctx), o = L.bus(ctx, out, 0.30); L.noiseHit(ctx, o, t, { kind: 'pink', type: 'bandpass', f: 300, f1: 1700, q: 0.8, a: 0.55, d: 0.05, gain: 0.7 }); L.tone(ctx, o, t + 0.6, { f0: 3130, f1: 3105, d: 2.6, a: 0.5, gain: 0.035 }); L.tone(ctx, o, t + 0.6, { f0: 48, f1: 41, d: 2.8, a: 0.3, gain: 0.7 }); }, { cooldown: 3, dur: 3.8, priority: 6 });
  def('terror.celular', function (ctx, out, d, L) {   // parlantito de celular viejo, bajo una casaca
    var t = T0(ctx), o = L.bus(ctx, out, 0.42), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.9; f.connect(o);
    [88, 85, 88, 85, 81, 83, 85, 78].forEach(function (n, i) { var s = ctx.createOscillator(), g = ctx.createGain(), q = t + i * 0.15; s.type = 'square'; s.frequency.value = 440 * Math.pow(2, (n - 69) / 12); g.gain.setValueAtTime(0.0001, q); g.gain.linearRampToValueAtTime(0.16, q + 0.008); g.gain.setValueAtTime(0.16, q + 0.10); g.gain.linearRampToValueAtTime(0.0001, q + 0.135); s.connect(g); g.connect(f); s.start(q); s.stop(q + 0.15); });
    for (var i = 0; i < 2; i++) L.noiseHit(ctx, o, t + 1.35 + i * 0.4, { kind: 'pink', type: 'bandpass', f: 170, q: 3, a: 0.02, d: 0.26, gain: 0.7 });   // vibra contra el cemento
  }, { cooldown: 1, dur: 2.4, priority: 4 });
  def('terror.contesta', function (ctx, out, d, L) { var t = T0(ctx), o = L.bus(ctx, out, 0.3); L.noiseHit(ctx, o, t, { type: 'bandpass', f: 2200, q: 4, a: 0.001, d: 0.03, gain: 0.7 }); L.noiseHit(ctx, o, t + 0.08, { type: 'bandpass', f: 1700, q: 1.4, a: 0.1, d: 0.9, gain: 0.22 }); }, { cooldown: 1, dur: 1.2, priority: 4 });
  // canción de cuna a boca cerrada (la Tapada, o quien sea): tres frases que no terminan
  def('terror.tarareo', function (ctx, out, d, L) {
    var t = T0(ctx), o = L.bus(ctx, out, 0.34), F = [[64, 67, 69, 67, 64], [64, 67, 71, 69, 67], [69, 67, 64, 62, 60], [64, 63, 64, 60]][(d.n || 0) % 4], q = t;
    F.forEach(function (n, i) { var f = 440 * Math.pow(2, (n - 69) / 12) * (1 + rr(-0.012, 0.008)), l = i === F.length - 1 ? 1.1 : 0.52; L.voice(ctx, o, q, { dur: l, f0: [[0, f * 0.97], [0.2, f], [1, f * (i === F.length - 1 ? 0.95 : 1)]], vowels: [[0, 'u'], [1, 'uh']], amp: [[0, 0], [0.18, 0.8], [0.75, 0.7], [1, 0]], fscale: 1.14, bw: 1.6, breath: 0.7, rasp: 0.03, vib: 0.018, vibHz: 5.2, gain: 0.9 }); q += l * 0.93; });
  }, { cooldown: 2, dur: 3.6, priority: 4 });
  def('terror.corte', function (ctx, out, d, L) { var t = T0(ctx), o = L.bus(ctx, out, 0.5); L.noiseHit(ctx, o, t, { type: 'bandpass', f: 1700, q: 4, a: 0.0006, d: 0.03, gain: 0.9 }); L.noiseHit(ctx, o, t + 0.02, { type: 'bandpass', f: 2600, q: 6, a: 0.0006, d: 0.02, gain: 0.7 }); L.noiseHit(ctx, o, t + 0.03, { kind: 'pink', type: 'bandpass', f: 620, f1: 260, q: 0.9, a: 0.01, d: 0.26, gain: 1 }); L.noiseHit(ctx, o, t + 0.42, { kind: 'pink', type: 'lowpass', f: 420, a: 0.004, d: 0.1, gain: 0.8 }); }, { cooldown: 0.15, dur: 0.8, priority: 5 });
})();
