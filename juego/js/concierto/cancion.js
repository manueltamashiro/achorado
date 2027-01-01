/* ACHORADO — js/concierto/cancion.js → ACH.cn.cancion: las tres canciones del Gran Concierto (HISTORIA.md, «El final»).
   Cada canción = acordes + melodía [midi, negras]. La banda la toca el programa; la melodía (la guitarra de Alexander) suena SOLO si el jugador
   acierta la nota. La banda crece con los amigos que subieron al cerro: bajo, cajón, segunda voz, coro (según `banda` 0..4).
   API: lista, carta(id, dif) → {notas:[{t, l (0..3), m, d (segundos sostenida)}], dur, bpm}, toca(id, banda) / para() / pausa(b) / t() / nota(n, v) / fallo() */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {}, CN = ACH.cn = ACH.cn || {};
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  var Am = [45, 57, 60, 64], G = [43, 55, 59, 62], F = [41, 53, 57, 60], E = [40, 52, 56, 59], C = [48, 55, 60, 64], Dm = [50, 57, 62, 65], Em = [40, 55, 59, 64], D = [50, 57, 62, 66], B7 = [47, 54, 57, 63];
  // 1 · cumbia chicha en La menor: la que convoca
  var M1 = [[69, .5], [72, .5], [74, .5], [76, 1], [74, .5], [72, .5], [69, .5], [67, .5], [69, .5], [72, 1], [69, 2], [72, .5], [74, .5], [76, .5], [79, 1], [76, .5], [74, .5], [72, .5], [74, .5], [76, .5], [74, 1], [71, 2],
    [81, .5], [79, .5], [76, .5], [79, 1], [76, .5], [74, .5], [76, .5], [77, .5], [76, .5], [74, .5], [72, .5], [74, 2], [76, .5], [74, .5], [72, .5], [71, .5], [72, .5], [71, .5], [69, 1], [68, .5], [71, .5], [68, 1], [64, 1], [0, 1]];
  // 2 · rock en Mi menor: la del fin del mundo
  var M2 = [[64, 1], [67, .5], [69, .5], [71, 1], [69, .5], [67, .5], [69, 1], [67, .5], [64, .5], [62, 2], [64, 1], [67, .5], [69, .5], [71, 1], [74, 1], [76, 3], [0, 1],
    [76, .5], [76, .5], [74, .5], [71, .5], [74, 1], [71, 1], [72, .5], [72, .5], [71, .5], [67, .5], [71, 2], [69, .5], [71, .5], [72, .5], [71, .5], [69, 1], [66, 1], [67, 1], [66, 1], [64, 2]];
  function lista() {
    var P = ACH.audio && ACH.audio.partitura, V = P ? P.VALS : [[69, 3]], vm = V.map(function (n) { return [n[0] ? P.mayor(n[0]) : 0, n[1]]; });
    return {
      convoca: { n: 1, titulo: 'LA ÚLTIMA Y NOS VAMOS', bpm: 100, pulso: 4, entra: 8, mel: M1.concat(M1), ac: [Am, G, C, Em, F, G, E, E], estilo: 'cumbia' },
      mundo: { n: 2, titulo: 'CANCIÓN PARA EL FIN DEL MUNDO', bpm: 128, pulso: 4, entra: 8, mel: M2.concat(M2, M2), ac: [Em, D, Em, C, C, G, Am, B7], estilo: 'rock' },
      vals: { n: 3, titulo: 'EL VALS DE LA ABUELA', bpm: 84, pulso: 3, entra: 6, mel: V.concat(vm), ac: P ? P.ACO.map(function (k) { return [P.AC[k][0]].concat(P.AC[k][1]); }) : [Am], estilo: 'vals', mayorEn: 16 }
    };
  }
  if (/[?&]rapido=1/.test(location.search)) { var L0 = lista; lista = function () { var o = L0(), k; for (k in o) { o[k].bpm *= 6; } return o; }; }   // pruebas
  function largo(s) { return s.mel.reduce(function (a, n) { return a + n[1]; }, 0); }
  // las notas que se tocan: en SUAVE solo las del pulso; el resto las pone la mano sola
  function carta(id, suave) {
    var s = lista()[id], sp = 60 / s.bpm, b = s.entra, out = [], ult = -1, um = 0, lo = 99, hi = 0;
    s.mel.forEach(function (n) { if (n[0]) { lo = Math.min(lo, n[0]); hi = Math.max(hi, n[0]); } });
    s.mel.forEach(function (n) {
      if (n[0]) {
        var l = Math.max(0, Math.min(3, Math.round((n[0] - lo) / (hi - lo) * 3.4 - 0.2))); if (l === ult && n[0] !== um) l += n[0] > um ? (l < 3 ? 1 : -1) : (l > 0 ? -1 : 1);
        var en = (b - s.entra) % 1, auto = suave && en > 0.01; out.push({ t: b * sp, l: l, m: n[0], d: n[1] >= 2 ? (n[1] - 0.35) * sp : 0, auto: auto, b: b - s.entra }); if (!auto) { ult = l; um = n[0]; }
      } b += n[1];
    });
    return { id: id, titulo: s.titulo, notas: out, dur: (s.entra + largo(s) + s.pulso) * sp, sp: sp, pulso: s.pulso, entra: s.entra * sp, compases: largo(s) / s.pulso };
  }

  /* ---------------- instrumentos ---------------- */
  var X = null, bufs = {}, S = null;
  function mesa() {
    var A = ACH.audio; if (!A) return null; try { if (A.unlock) A.unlock(); } catch (e) { /* nada */ } if (!A.ctx || !A.bus) return null; if (X && X.c === A.ctx) return X;
    var c = A.ctx, m = c.createGain(), eco = c.createConvolver(), eg = c.createGain(), n = Math.floor(c.sampleRate * 2.6), ir = c.createBuffer(2, n, c.sampleRate), k, i;
    for (k = 0; k < 2; k++) { var d = ir.getChannelData(k), lp = 0; for (i = 0; i < n; i++) { var u = i / n; lp += ((Math.random() * 2 - 1) - lp) * (0.6 - 0.5 * u); d[i] = lp * Math.pow(1 - u, 3); } }   // la plaza abierta de un cerro
    eco.buffer = ir; eg.gain.value = 0.16; m.gain.value = 0.9; var out = c.createGain(); m.connect(out); m.connect(eco); eco.connect(eg); eg.connect(out);
    if (A.estudio) A.estudio.chain(c, out, A.bus.music, { width: 1.15 }); else out.connect(A.bus.music);
    return (X = { c: c, m: m, g: c.createGain() }, X.g.connect(m), X);
  }
  function cuerda(c, m, dura) {   // Karplus-Strong
    var k = m + (dura ? 'd' : ''); if (bufs[k]) return bufs[k]; var sr = c.sampleRate, f = hz(m), N = Math.max(8, Math.round(sr / f - 0.5)), n = Math.floor(sr * 2.2), b = c.createBuffer(1, n, sr), y = b.getChannelData(0), r = new Float32Array(N), lp = 0, i, g = Math.pow(10, -3 / (2.1 * f));
    for (i = 0; i < N; i++) { lp += (dura ? 0.8 : 0.45) * ((Math.random() * 2 - 1) - lp); r[i] = lp; }
    for (i = 0; i < n; i++) { var a = r[i % N], e = r[(i + 1) % N]; r[i % N] = g * 0.5 * (a + e); y[i] = (dura ? Math.tanh(a * 4) * 0.45 : a) * Math.min(1, (n - i) / 3000); } return (bufs[k] = b);
  }
  function vivo(o) { if (S) S.vivos.push(o); }
  function pulsa(m, t, v, dura, pan, dest) { var x = mesa(); if (!x) return; var s = x.c.createBufferSource(), g = x.c.createGain(); s.buffer = cuerda(x.c, m, dura); g.gain.value = v; s.connect(g); if (x.c.createStereoPanner && pan) { var p = x.c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(dest || x.g); } else g.connect(dest || x.g); s.start(Math.max(t, x.c.currentTime)); vivo(s); }
  function osc(type, f, t, d, v, a, f1, lp) { var x = mesa(); if (!x) return; var o = x.c.createOscillator(), g = x.c.createGain(), q; o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d); if (lp) { q = x.c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = lp; o.connect(q); q.connect(g); } else o.connect(g); g.connect(x.g); o.start(t); o.stop(t + d + 0.05); vivo(o); }
  var rui = null;
  function ruido(t, d, f, q, v, tipo) { var x = mesa(); if (!x) return; if (!rui || rui.sampleRate !== x.c.sampleRate) { rui = x.c.createBuffer(1, x.c.sampleRate, x.c.sampleRate); var y = rui.getChannelData(0); for (var i = 0; i < y.length; i++) y[i] = Math.random() * 2 - 1; } var s = x.c.createBufferSource(), b = x.c.createBiquadFilter(), g = x.c.createGain(); s.buffer = rui; b.type = tipo || 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(x.g); s.start(t, Math.random() * 0.5, d + 0.05); vivo(s); }
  function bombo(t, v) { osc('sine', 130, t, 0.28, v, 0.003, 44); ruido(t, 0.03, 1800, 0.8, v * 0.3); }
  function caja(t, v) { ruido(t, 0.16, 1900, 0.6, v); osc('triangle', 210, t, 0.1, v * 0.7, 0.002, 140); }
  function plato(t, v, d) { ruido(t, d || 0.05, 8500, 0.8, v, 'highpass'); }
  function guiro(t, v) { for (var i = 0; i < 4; i++) ruido(t + i * 0.022, 0.018, 4200, 2, v); }
  function coro(m, t, d, v) { [0.997, 1.004].forEach(function (k) { osc('sawtooth', hz(m) * k, t, d, v, d * 0.3, 0, 900); }); }

  // un pulso de la banda. b = negra absoluta (0 = primera de la entrada)
  function pulso(s, b, t, sp, bd) {
    var cm = Math.floor((b - s.entra) / s.pulso), q = ((b % s.pulso) + s.pulso) % s.pulso, n = s.mel.length, ac = s.ac[((cm % s.ac.length) + s.ac.length) % s.ac.length], intro = b < s.entra, i; n = cm >= (s.mayorEn || 99); var P = ACH.audio.partitura;
    if (n && P) ac = ac.map(P.mayor);
    if (s.estilo === 'cumbia') {
      bombo(t, 0.34); guiro(t, 0.05); guiro(t + sp * 0.5, 0.035); guiro(t + sp * 0.75, 0.035);
      [0.5].forEach(function (o) { for (i = 1; i < 4; i++) pulsa(ac[i] + 12, t + sp * o + i * 0.008, 0.16, true, 0.35); });
      if (bd >= 1 && q % 2 === 0) { osc('triangle', hz(ac[0]), t, sp * 1.1, 0.34, 0.01, 0, 500); osc('triangle', hz(ac[0] + 7), t + sp * 1.5, sp * 0.45, 0.26, 0.01, 0, 500); }
      if (bd >= 2 && q % 2 === 1) { caja(t, 0.14); ruido(t + sp * 0.5, 0.08, 900, 2, 0.16); }
      if (bd >= 3 && !intro && q === 0) coro(ac[2] + 12, t, sp * 3.6, 0.018);
    } else if (s.estilo === 'rock') {
      if (q % 2 === 0) bombo(t, 0.5); else caja(t, 0.34); if (q === 2) bombo(t + sp * 0.5, 0.36); plato(t, 0.06); plato(t + sp * 0.5, 0.04); if (q === 0 && cm % 4 === 0) plato(t, 0.14, 0.9);
      for (i = 0; i < 2; i++) { pulsa(ac[0], t + sp * i * 0.5, 0.30, true, -0.3); pulsa(ac[0] + 7, t + sp * i * 0.5, 0.24, true, -0.3); pulsa(ac[0] + 12, t + sp * i * 0.5, 0.18, true, 0.3); }
      if (bd >= 1) osc('sawtooth', hz(ac[0]), t, sp * 0.95, 0.15, 0.006, 0, 420);
      if (bd >= 3 && !intro && q === 0) { coro(ac[1] + 12, t, sp * 3.8, 0.02); coro(ac[3], t, sp * 3.8, 0.016); }
    } else {   // vals: bordón y dos chasquidos; el cajón entra bajito
      if (q === 0) pulsa(ac[0], t, 0.42, false, -0.15); else for (i = 1; i < ac.length; i++) pulsa(ac[i], t + i * 0.014, 0.17, false, 0.15);
      if (bd >= 1 && q === 0) osc('triangle', hz(ac[0]), t, sp * 2.2, 0.13, 0.02, 0, 320);
      if (bd >= 2 && cm >= 8) { if (q === 0) ruido(t, 0.09, 160, 1.5, 0.26); else ruido(t, 0.03, 1700, 1.4, 0.05); }
      if (bd >= 3 && cm >= 16 && q === 0) { coro(ac[1] + 12, t, sp * 3, 0.012); coro(ac[2] + 12, t, sp * 3, 0.010); }
    }
  }
  function toca(id, banda) {
    para(); var x = mesa(), s = lista()[id], sp = 60 / s.bpm, real = function () { return performance.now() / 1000; }, c = x && x.c, now = function () { return c && c.state === 'running' ? c.currentTime : null; };
    if (x) { x.g.gain.cancelScheduledValues(0); x.g.gain.value = 1; }
    S = { id: id, s: s, sp: sp, bd: banda, b: 0, vivos: [], fin: s.entra + largo(s), t0: null, w0: real() + 1.2, pausa: 0, c: c };
    if (now() !== null) S.t0 = now() + 1.2;
    S.iv = setInterval(llena, 40); llena(); return true;
  }
  function llena() {
    if (!S || S.pausa || !S.c) return; if (S.t0 === null && S.c.state === 'running') { S.t0 = S.c.currentTime - Math.max(-1.2, performance.now() / 1000 - S.w0); S.b = Math.max(0, Math.ceil((S.c.currentTime - S.t0) / S.sp)); } if (S.t0 === null) return;
    while (S.b < S.fin && S.t0 + S.b * S.sp < S.c.currentTime + 0.22) { var t = S.t0 + S.b * S.sp; if (t > S.c.currentTime - 0.05) pulso(S.s, S.b, Math.max(t, S.c.currentTime), S.sp, S.bd); S.b++; }
    if (S.b >= S.fin && !S.cierre) { S.cierre = 1; var e = S.t0 + S.fin * S.sp, ac = S.s.estilo === 'vals' ? [45, 57, 61, 64, 69] : S.s.ac[0]; ac.forEach(function (m, i) { pulsa(m, e + i * 0.05, 0.3, false, 0); }); }
    if (S.vivos.length > 400) S.vivos.splice(0, 200);
  }
  function t() {
    if (!S) return 0; if (S.pausa) return S.pt; if (S.t0 === null) return performance.now() / 1000 - S.w0;
    // el reloj del audio avanza a saltos: se suaviza con el del navegador
    var a = S.c.currentTime - S.t0 - Math.min(0.2, S.c.outputLatency || 0), w = performance.now() / 1000; if (S.lw) { var e = S.lt + (w - S.lw); a = Math.abs(a - e) < 0.05 ? e + (a - e) * 0.06 : a; } S.lw = w; S.lt = a; return a;
  }
  function pausa(on) { if (!S) return; if (on && !S.pausa) { S.pt = t(); S.pausa = 1; S.lw = 0; if (S.c) S.pc = S.c.currentTime; if (X) X.g.gain.setTargetAtTime(0, X.c.currentTime, 0.02); } else if (!on && S.pausa) { S.pausa = 0; if (S.t0 !== null) S.t0 += S.c.currentTime - S.pc; S.w0 = performance.now() / 1000 - S.pt; if (X) X.g.gain.setTargetAtTime(1, X.c.currentTime, 0.02); } }
  function para() { if (!S) return; clearInterval(S.iv); S.vivos.forEach(function (o) { try { o.stop(); } catch (e) { /* ya paró */ } }); S = null; }
  function nota(n, v) { var x = mesa(); if (!x || !S) return; var d = S.s.estilo === 'rock', t0 = x.c.currentTime; pulsa(n.m, t0, (v || 1) * 0.72, d, 0); if (d) pulsa(n.m + 12, t0, 0.16, d, 0.2); if (S.bd >= 4 || (S.s.estilo === 'vals' && S.bd >= 3)) pulsa(n.m - (S.s.estilo === 'vals' ? 3 : 5), t0 + 0.006, 0.26, d, -0.4); }   // la segunda guitarra
  function fallo() { var x = mesa(); if (!x) return; ruido(x.c.currentTime, 0.06, 320, 2, 0.3); }
  CN.cancion = { lista: lista, carta: carta, toca: toca, para: para, pausa: pausa, t: t, nota: nota, fallo: fallo, mesa: mesa, pulsa: pulsa, ruido: ruido, osc: osc, suena: function () { return S && S.id; } };
})();
