/* ACHORADO — js/concierto/concierto.js: EL GRAN CONCIERTO, el final de la historia (HISTORIA.md, «El final»).
   Diálogos → canción 1 → diálogo → canción 2 (con apagón) → diálogo → el vals de la abuela → uno de tres finales → «Así quedaron» → créditos.
   Se toca con cuatro cuerdas (D F J K, flechas, 1–4, mando o dedos). Cada nota buena duerme a alguien; cada amigo que subió al cerro
   te cubre un error por canción y suma un instrumento. No se pierde: si no alcanza, se ofrece repetir o seguir igual.
   ?salta=1|2|3|fin (pruebas) · ?auto=1 toca solo · ?rapido=1 todo ×6 (historia-check) · ?fin=completo|bueno|solo · API de pruebas: ACH.cn.G, ACH.cn.avanza() */
(function () {
  'use strict';
  var ACH = window.ACH, CN = ACH.cn, SG = CN.cancion, H = ACH.historia, TX = CN.textos, F = ACH.film, q = new URLSearchParams(location.search), $ = function (id) { return document.getElementById(id); };
  var KEYS = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3, Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 }, LET = ['D', 'F', 'J', 'K'], COL = ['#ff5c8a', '#ffc247', '#5fe0a0', '#6fb2ff'], VE = 1.9;
  var FU = getComputedStyle(document.body).fontFamily, root = $('cn'), cv = $('cnCv'), g = cv.getContext('2d'), W = 0, HH = 0, dpr = 1, touch = false, auto = q.get('auto') === '1', RAP = q.get('rapido') === '1', suave = false, vent = 0.13;
  try { var op = JSON.parse(localStorage.getItem('achorado.opciones.v1') || '{}'); suave = op.dif === 'papaya' || op.dif === 'tranqui'; } catch (e) { /* nada */ } if (suave) vent = 0.18;
  function tr(s) { return ACH.t ? ACH.t(s) : s; }
  function calma() { return !!(F && F.util && F.util.calm()) || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function sfx(n, d) { try { ACH.audio.emit(n, d); } catch (e) { /* nada */ } }

  var rec = null; try { rec = ACH.viaje && ACH.viaje.take ? ACH.viaje.take() : null; } catch (e) { rec = null; }   // trae lo decidido (viaje.js)
  var d0 = H.data(), AM = H.JEFES.filter(function (k) { return d0.perdon[k] === 1; }), orden = ['jaranon', 'presidenta', 'general', 'invicto'], FIN = q.get('fin') || H.final();
  AM.sort(function (a, b) { var x = orden.indexOf(a), y = orden.indexOf(b); return (x < 0 ? 9 : x) - (y < 0 ? 9 : y); });
  var amigos = AM.map(function (k) { return 'h_' + k; }); amigos.splice(Math.min(2, amigos.length), 0, 'p_lucho'); if (d0.quispe === 1) amigos.splice(Math.min(4, amigos.length), 0, 'h_quispe');
  var banda = AM.length >= 8 ? 4 : AM.length >= 5 ? 3 : AM.length >= 3 ? 2 : AM.length >= 1 ? 1 : 0;
  var ST = { modo: 'llegan', plano: 'arriba', s: 0, beat: 0, golpe: 0, amigos: amigos, apagon: 0, tapada: 0, cohetes: [], cancion: 1, hz: 1.6, solo: FIN === 'solo', mama: undefined }, t0 = 0, T = 0, tm = 0, on3 = false;
  var G = { fase: 'portada', pausa: false, m: null };

  /* ---------------- pantalla ---------------- */
  function fit() { dpr = Math.min(2, window.devicePixelRatio || 1); W = window.innerWidth; HH = window.innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(HH * dpr); document.documentElement.style.setProperty('--u', Math.max(1, Math.min(W / 480, HH / 270)) + 'px'); }
  fit(); window.addEventListener('resize', fit);
  function negro(on) { $('cnNegro').classList.toggle('off', !on); }
  function modo(m) { ST.modo = m; tm = T; }
  function panel(h, bts) { var p = $('cnPan'); p.innerHTML = h; var b = document.createElement('div'); b.className = 'cn-bts'; bts.forEach(function (x, i) { var e = document.createElement('button'); e.type = 'button'; if (i) e.className = 'alt'; e.textContent = x[0]; e.addEventListener('click', function () { cierra(); x[1](); }); b.appendChild(e); }); p.appendChild(b); p.classList.add('on'); b.firstChild.focus(); }
  function cierra() { $('cnPan').classList.remove('on'); }
  function panOn() { return $('cnPan').classList.contains('on'); }
  function cartel(a, b, c, sec, fn) { var e = $('cnTit'); e.children[0].textContent = a; e.children[1].textContent = b; e.children[2].textContent = c || ''; e.classList.add('on'); espera(sec, function () { e.classList.remove('on'); if (fn) fn(); }); }
  var esp = []; function espera(s, fn) { esp.push([T + s, fn]); }

  /* ---------------- diálogos como subtítulos ---------------- */
  var DL = null;
  function habla(L, fin) { root.classList.add('cine'); DL = { L: L, i: -1, fin: fin, n: 0 }; sigue(); }
  function sigue() {
    if (!DL) return; var e = $('cnSub'), p = e.children[1]; if (DL.i >= 0 && DL.n < DL.tx.length) { DL.n = DL.tx.length; p.textContent = DL.tx; return; }
    DL.i++; if (DL.i >= DL.L.length) { var f = DL.fin; DL = null; ST.habla = null; e.classList.remove('on'); root.classList.remove('cine'); f(); return; }
    var l = DL.L[DL.i]; DL.tx = tr(l[1]); DL.n = 0; DL.t = T; e.children[0].textContent = l[0] ? tr(TX.NOM[l[0]] || l[0]) : ''; p.textContent = ''; e.classList.toggle('nar', !l[0]); e.classList.add('on'); ST.habla = l[0] || null;
    if (l[2]) { ST.plano = l[2] === 'vacio' ? 'tapada' : l[2]; if (l[2] === 'vacio') ST.tapada = 0; if (l[2] === 'tapada' && ST.modo === 'hablan' && G.acto >= 4 && FIN !== 'solo') ST.velo = true; }
    if (l[0] === 'titina') sfx('titina.coo'); G.linea = l;
  }

  /* ---------------- la canción ---------------- */
  var ACTO = { 1: 'convoca', 2: 'mundo', 3: 'vals' }, AV = 0;
  function aviso(s, sec) { var e = $('cnAv'); e.textContent = s; e.classList.add('on'); AV = T + (sec || 2); }
  function canta(n) {
    G.acto = n; var id = ACTO[n], c = SG.carta(id, suave); ST.cancion = n; ST.hz = 1 / c.sp / (n === 3 ? 3 : 1); modo('toca'); ST.plano = 'espalda'; ST.s = n === 1 ? 0 : n === 2 ? 0.1 : 0.3; if (n === 3) ST.mama = 0.05; root.classList.add('toca'); root.classList.toggle('t3', n === 3);
    G.m = { id: id, n: n, c: c, N: c.notas.length, ok: 0, per: 0, mal: 0, rac: 0, max: 0, s: 0, cub: Math.min(6, AM.length + (d0.quispe === 1 ? 1 : 0)), i0: 0, hold: [null, null, null, null], dn: [0, 0, 0, 0], fx: [], cmp: -9 }; $('cnSong').textContent = tr(c.titulo); G.fase = 'toca'; SG.toca(id, banda); info();
    cartel(tr(['PRIMERA', 'SEGUNDA', 'ÚLTIMA'][n - 1]), tr(c.titulo), n === 1 ? tr(touch ? 'Toca cada cuerda cuando la nota llegue a la línea.' : 'D F J K o las flechas: toca cada nota cuando llegue a la línea.') : n === 2 ? tr('No dejes que se apague.') : tr('Despacito. Para ella.'), 2.6);
  }
  function info() { var m = G.m; $('cnMed').style.width = Math.round(Math.min(1, m.s) * 100) + '%'; $('cnInfo').textContent = tr('SUEÑO') + (m.rac > 4 ? ' · ' + tr('RACHA') + ' ' + m.rac : '') + (m.cub ? ' · ' + tr('TE CUBREN') + ' ' + m.cub : ''); }
  function acierta(n, dt, aut) {
    var m = G.m, per = Math.abs(dt) < vent * 0.45; n.ok = 1; SG.nota(n, aut && !auto ? 0.8 : 1); ST.golpe = Math.min(1, ST.golpe + 0.35); if (!aut || auto) { m.ok++; if (per) m.per++; m.rac++; m.max = Math.max(m.max, m.rac); m.fx.push({ l: n.l, t: T, per: per }); } else m.ok++;
    m.s += (per || aut ? 1.25 : 1.1) / m.N; if (n.d) m.hold[n.l] = { n: n, t: n.t + n.d }; if (m.rac === 25 || m.rac === 50 || m.rac === 75) aviso(tr(m.rac === 25 ? 'Se están calmando.' : m.rac === 50 ? 'Ya nadie gruñe.' : 'Todo el cerro respira contigo.')); info();
  }
  var CUB = { jaranon: 'Don Jaranón te hace la segunda.', presidenta: 'La Presidenta marca el compás.', general: 'El General sostiene el paso.', invicto: 'El Invicto te ilumina la cuerda.', guardia: 'El Dr. Guardia te cuenta los tiempos.', quispe: 'La doctora tararea contigo.' };
  function falla(n) {
    var m = G.m; n.mal = 1; if (m.cub > 0) { m.cub--; var qs = d0.quispe === 1 ? AM.concat('quispe') : AM, k = qs[m.cub % Math.max(1, qs.length)]; aviso(tr(CUB[k] || 'Un amigo te cubre la nota.')); SG.nota(n, 0.5); m.s += 0.6 / m.N; info(); return; }
    m.mal++; if (m.rac > 9) sfx('cn.uy'); m.rac = 0; m.s = Math.max(0, m.s - 0.35 / m.N); ST.cerca = Math.min(1, (ST.cerca || 0) + 0.08); info();
  }
  function pulsa(l) {
    if (G.fase !== 'toca' || G.pausa) return; var m = G.m, t = SG.t(), b = null, i, n; m.dn[l] = T; for (i = m.i0; i < m.N; i++) { n = m.c.notas[i]; if (n.t > t + vent) break; if (n.ok || n.mal || n.auto || Math.abs(n.t - t) > vent) continue; if (n.l === l || m.libre) { b = n; break; } }
    if (b) acierta(b, t - b.t); else { SG.fallo(); if (m.rac > 3) { m.rac = Math.floor(m.rac / 2); info(); } }
  }
  function suelta(l) { var m = G.m; if (!m) return; var h = m.hold[l]; if (h) m.hold[l] = null; m.dn[l] = 0; }
  function pasoCancion(dt) {
    var m = G.m, t = SG.t(), i, n, c = m.c; if (G.pausa) return;
    for (i = m.i0; i < m.N; i++) { n = c.notas[i]; if (n.t > t + 0.02) break; if (n.ok || n.mal) { if (i === m.i0 && t > n.t + n.d + 0.5) m.i0++; continue; } if (n.auto || auto) { if (t >= n.t - 0.01) acierta(n, 0, true); } else if (t > n.t + vent) falla(n); }
    m.hold.forEach(function (h, l) { if (!h) return; if (t >= h.t) m.hold[l] = null; else { ST.golpe = Math.min(1, ST.golpe + dt * 1.2); m.s += dt * 0.12 / m.N; } });
    // el pulso y los planos (cambian cada cuatro compases, en el uno)
    var b = (t - c.entra) / c.sp, f = ((b % 1) + 1) % 1; ST.beat = Math.pow(1 - f, 2.2) * (c.pulso === 3 && Math.floor(b) % 3 ? 0.35 : 1) * (calma() ? 0.3 : 1); var cm = Math.floor(b / c.pulso), u = Math.max(0, Math.min(1, t / c.dur));
    if (cm !== m.cmp) { m.cmp = cm; if (cm >= 0 && cm % 4 === 0) { var P = m.n === 3 ? ['espalda', 'lado', 'mama', 'publico', 'mama', 'banda', 'mama', 'espalda', 'mama'] : m.n === 2 ? ['publico', 'espalda', 'lado', 'espalda', 'banda', 'ciudad'] : ['espalda', 'ciudad', 'publico', 'espalda', 'banda']; ST.plano = P[(cm / 4) % P.length]; }
      if (m.n === 3 && cm === 16) { aviso(tr('(Tu abuela lo cantaba así, en mayor, cuando ya casi todos dormían.)'), 5); } if (m.n === 3 && cm === 19) aviso(tr('«Tú te dormías en la segunda vuelta…»'), 5); if (m.n === 3 && cm === 28) { m.libre = true; aviso(tr('Cualquier cuerda. Ya no importa. Sigue.'), 5); } if (m.n === 2 && cm === 9) { aviso(tr('¡SE FUE LA LUZ! Sigue de oído.'), 3); sfx('pole.spark'); } if (m.n === 2 && cm === 15) aviso(tr('¡Volvió!'), 1.6); }
    if (m.n === 2) { var ob = cm >= 9 && cm < 15 ? 1 : 0; ST.apagon += (ob - ST.apagon) * Math.min(1, dt * 5); }
    if (m.n === 2 && u > 0.7 || m.n === 3 && u > 0.9) cohete(dt);
    var K = Math.min(1, m.s); ST.s += ((m.n === 1 ? K * 0.1 : m.n === 2 ? 0.1 + K * 0.22 : 0.3 + K * 0.75 * u + 0.1 * u) - ST.s) * Math.min(1, dt * 1.5); if (m.n === 3) ST.mama += (Math.min(1, 0.05 + 1.02 * u * (0.55 + 0.45 * K)) - ST.mama) * Math.min(1, dt); ST.cerca = Math.max(0, (ST.cerca || 0) - dt * 0.03); if (m.n === 1) ST.tapada = Math.max(0, u - 0.6) * 1.6;
    if (t > c.dur + 0.8) termina();
  }
  var coT = 0;
  function cohete(dt) { coT -= dt; if (coT > 0) return; coT = 0.55 + Math.random() * 0.7; var C = [[1, 0.5, 0.35], [0.5, 1, 0.65], [0.55, 0.7, 1], [1, 0.85, 0.45], [1, 0.5, 0.85]]; ST.cohetes.push({ x: -26 - Math.random() * 30, y: -24 + Math.random() * 48, z: 17 + Math.random() * 9, t: -0.8, s: Math.floor(Math.random() * 99), c: C[Math.floor(Math.random() * 5)] }); }
  function termina() {
    var m = G.m, pc = Math.round(100 * m.ok / m.N), n = m.n; G.fase = 'fin'; root.classList.remove('toca'); ST.beat = 0; SG.para(); G.notas = G.notas || {}; G.notas[n] = Math.max(G.notas[n] || 0, pc);
    function sale() { negro(true); espera(1.2, function () { negro(false); modo('hablan'); if (n === 1) { ST.tapada = 1; habla(TX.entre1(), function () { canta(2); }); } else if (n === 2) { ST.cancion = 2; ST.mama = 0; ST.plano = 'ciudad'; G.lluvia = T + 9; habla(TX.entre2(H), function () { canta(3); }); } else final(); }); }
    if (m.s < 0.45 && !auto) { panel('<h2>' + tr('Todavía tienen los ojos abiertos.') + '</h2><p>' + tr('Tocaste {n} de cada 100 notas. Puedes intentarlo otra vez, o seguir: la historia continúa igual.').replace('{n}', pc) + '</p>', [[tr('OTRA VEZ'), function () { vent = Math.min(0.22, vent + 0.025); canta(n); }], [tr('SEGUIR'), sale]]); return; }
    cartel('', tr(n === 3 ? 'Se durmieron.' : n === 1 ? 'Te están escuchando.' : 'No se apagó.'), tr('{a} % de las notas · mejor racha {b}').replace('{a}', pc).replace('{b}', m.max), 2.8, sale);
  }

  /* ---------------- el final ---------------- */
  function final() {
    G.acto = 4; ST.s = 1; ST.mama = 1; ST.tapada = 1; ST.apagon = 0; ST.velo = false; G.fase = 'final'; try { H.data().fin = { solo: 1, bueno: 2, completo: 3 }[FIN]; H.save(); } catch (e) { /* nada */ }
    try { if (ACH.viaje && ACH.viaje.setDone) ACH.viaje.setDone('concierto'); } catch (e2) { /* nada */ } var L = TX.FIN[FIN];
    // en el final completo, mamá despierta al amanecer
    var corte = FIN === 'completo' ? 5 : L.length; habla(L.slice(0, corte), function () { negro(true); espera(1.3, function () { ST.tapada = 0; modo('amanece'); ST.despierta = FIN === 'completo'; ST.plano = FIN === 'completo' ? 'mama' : 'ciudad'; negro(false); if (FIN === 'completo') espera(2.4, function () { habla(L.slice(corte), epi); }); else epi(); }); });
  }
  function musicaFin() { if (G.fase === 'epilogo' || G.fase === 'creditos' || G.fase === 'salida') try { ACH.audio.partitura.paso({ modo: 'calma', s: 0, vol: 2.4 }); } catch (e) { /* nada */ } }   // el vals entero, en mayor
  function epi() {
    var E = TX.epilogo(H, FIN), i = -1, PL = ['ciudad', 'publico', 'lado', 'arriba', 'banda', 'espalda']; G.fase = 'epilogo'; cartel('', tr(TX.TITULO[FIN]), '', 3.2, function () { G.sig = sig; sig(); });
    function sig() { var e = $('cnEpi'), my = ++i; if (i >= E.length) { e.classList.remove('on'); G.sig = null; creditos(); return; } e.classList.remove('on'); espera(i ? 0.5 : 0, function () { if (my !== i) return; e.children[0].textContent = tr(E[my][0]); e.children[1].textContent = tr(E[my][1]); e.classList.toggle('no', !E[my][2]); e.classList.add('on'); ST.plano = E[my][3] === 'mama' ? 'mama' : PL[my % PL.length]; }); espera(5.6, function () { if (my === i && G.fase === 'epilogo' && !G.pausa) sig(); }); }
  }
  function creditos() {
    G.fase = 'creditos'; ST.plano = 'ciudad'; var c = $('cnCred'), N = G.notas || {}; c.innerHTML = '<h1>ACHORADO</h1><p>' + [tr('Canciones para el fin del mundo'), '', tr('Para los que trabajan de noche.'), tr('Para las que limpian los pisos donde otros duermen mal.'), tr('Para los que se quedaron dormidos parados, agarrados del fierro de la combi.'), '', tr('Tu concierto: {a} % · {b} % · {c} %').replace('{a}', N[1] || 0).replace('{b}', N[2] || 0).replace('{c}', N[3] || 0), tr('Se durmieron contigo: {a} de 12').replace('{a}', AM.length), '', tr('Ahora apaga esto un rato, causa.'), tr('Duerme.')].join('</p><p>') + '</p>';
    G.cy = 0; G.ch = c.offsetHeight;
  }
  function salida() {
    G.fase = 'salida'; $('cnCred').style.display = 'none'; panel('<h2>' + tr(TX.TITULO[FIN]) + '</h2><p>' + tr(FIN === 'completo' ? 'Gracias por escucharlos a todos.' : 'Hay {n} finales. En una partida nueva puedes escuchar a los que dejaste despiertos. Ya te caben cuatro recuerdos.').replace('{n}', 3) + '</p>', [[tr('VOLVER AL MAPA'), function () { vete({ mapa: true, from: 'concierto' }); }], [tr('IR AL TÍTULO'), function () { vete({ titulo: true }); }], [tr('TOCAR OTRA VEZ'), function () { location.reload(); }]]);
  }
  function vete(ex) { SG.para(); try { if (ACH.viaje.go('main', G.carry || null, ex) !== false) return; } catch (e) { /* nada */ } location.href = 'index.html'; }

  /* ---------------- pausa ---------------- */
  function pausa() { if (G.pausa || panOn() || G.fase === 'portada') return; G.pausa = true; SG.pausa(true); var b = [[tr('SEGUIR'), function () { G.pausa = false; SG.pausa(false); }]]; if (G.fase === 'toca') b.push([tr('EMPEZAR LA CANCIÓN DE NUEVO'), function () { G.pausa = false; canta(G.m.n); }]); b.push([tr('VOLVER AL MAPA'), function () { vete({ mapa: true, from: 'concierto' }); }]); panel('<h2>' + tr('PAUSA') + '</h2>', b); }
  $('cnPausa').addEventListener('click', pausa); document.addEventListener('visibilitychange', function () { if (document.hidden && G.fase === 'toca') pausa(); });

  /* ---------------- entrada ---------------- */
  function avanza() { if (panOn()) return; if (DL) sigue(); else if (G.sig && T - (G.ts || 0) > 0.35) { G.ts = T; G.sig(); } else if (G.fase === 'creditos') G.cy += HH * 0.25; }
  window.addEventListener('keydown', function (e) {
    if (e.code === 'Escape' || e.code === 'KeyP') { if (G.pausa && panOn()) { var s = $('cnPan').querySelector('button'); if (s) s.click(); } else pausa(); e.preventDefault(); return; }
    if (panOn()) { if (/^Arrow/.test(e.code)) { var B = [].slice.call($('cnPan').querySelectorAll('button')), i = B.indexOf(document.activeElement); B[(i + (e.code === 'ArrowRight' || e.code === 'ArrowDown' ? 1 : B.length - 1)) % B.length].focus(); e.preventDefault(); } else if (e.code === 'Enter' && document.activeElement === document.body) { $('cnPan').querySelector('button').click(); } return; }
    if (e.repeat) return; if (KEYS[e.code] !== undefined && G.fase === 'toca') { pulsa(KEYS[e.code]); e.preventDefault(); return; } if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') { avanza(); e.preventDefault(); }
  });
  window.addEventListener('keyup', function (e) { if (KEYS[e.code] !== undefined) suelta(KEYS[e.code]); });
  var ded = {};
  root.addEventListener('pointerdown', function (e) { if (e.target.closest && e.target.closest('button')) return; if (e.pointerType === 'touch') { touch = true; document.body.classList.add('touch'); } if (G.fase === 'toca') { var R = riel(), l = touch ? Math.floor(e.clientX / W * 4) : Math.floor((e.clientX - R.x0) / (R.w / 4)); if (l >= 0 && l < 4) { ded[e.pointerId] = l; pulsa(l); } } else avanza(); });
  ['pointerup', 'pointercancel'].forEach(function (n) { window.addEventListener(n, function (e) { if (ded[e.pointerId] !== undefined) { suelta(ded[e.pointerId]); delete ded[e.pointerId]; } }); });
  var PB = {}, MAP = { 14: 0, 4: 0, 13: 1, 12: 1, 6: 1, 0: 2, 2: 2, 7: 2, 1: 3, 3: 3, 5: 3, 15: 3 };
  function mando() { var L = navigator.getGamepads ? navigator.getGamepads() : [], p = null, i; for (i = 0; i < L.length; i++) if (L[i] && L[i].connected) { p = L[i]; break; } if (!p) return; for (i = 0; i < p.buttons.length; i++) { var d = p.buttons[i].pressed; if (d && !PB[i]) { if (i === 9) { if (G.pausa) { var s = $('cnPan').querySelector('button'); if (s) s.click(); } else pausa(); } else if (panOn()) { if (i === 0) (document.activeElement && document.activeElement.click ? document.activeElement : $('cnPan').querySelector('button')).click(); else if (i >= 12) window.dispatchEvent(new KeyboardEvent('keydown', { code: i === 15 || i === 13 ? 'ArrowRight' : 'ArrowLeft' })); } else if (G.fase === 'toca') { if (MAP[i] !== undefined) pulsa(MAP[i]); } else if (i === 0) avanza(); } else if (!d && PB[i] && MAP[i] !== undefined) suelta(MAP[i]); PB[i] = d; } }

  /* ---------------- las cuerdas ---------------- */
  function riel() { var w = touch ? W : Math.min(W * 0.36, HH * 0.62), x0 = touch ? 0 : W * 0.60 - w * 0.1; return { x0: x0, w: w, y0: HH * 0.24, y1: HH * (touch ? 0.80 : 0.86), k: touch ? 0.35 : 0.42 }; }   // k = ancho arriba / ancho abajo
  function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function pua(x, y, r) { g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 0.5, y + r * 0.6, x - r * 1.15, y - r * 0.3, x - r * 0.8, y - r * 0.72); g.quadraticCurveTo(x, y - r * 1.05, x + r * 0.8, y - r * 0.72); g.bezierCurveTo(x + r * 1.15, y - r * 0.3, x + r * 0.5, y + r * 0.6, x, y + r); g.closePath(); }
  function rielDraw() {
    var m = G.m, R = riel(), t = SG.t(), i, l, ve = m.n === 3 ? 2.3 : VE, al = Math.min(1, Math.max(0, T - tm - 1.2)), cx = R.x0 + R.w / 2;
    function P(u, lx) { var q = Math.pow(u, 1.7), y = R.y0 + (R.y1 - R.y0) * q, w = R.w * (R.k + (1 - R.k) * q); return [cx - w / 2 + w * lx, y, w / 4]; }   // u: 0 arriba, 1 en la línea
    g.save(); g.globalAlpha = al; var gr = g.createLinearGradient(0, R.y0, 0, R.y1 + 40); gr.addColorStop(0, 'rgba(8,6,10,0)'); gr.addColorStop(0.3, 'rgba(8,6,10,.55)'); gr.addColorStop(1, 'rgba(8,6,10,.82)'); var a = P(0, 0), b = P(0, 1), c = P(1.12, 1), d = P(1.12, 0); g.fillStyle = gr; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.fill();
    for (l = 0; l < 4; l++) { var p0 = P(0.05, (l + 0.5) / 4), p1 = P(1.12, (l + 0.5) / 4), vi = m.dn[l] ? Math.max(0, 1 - (T - m.dn[l]) * 2) : 0; g.strokeStyle = COL[l]; g.globalAlpha = al * (0.35 + 0.5 * vi); g.lineWidth = (1.2 + 1.6 * vi) * (3 - l * 0.45) * 0.6; g.beginPath(); g.moveTo(p0[0], p0[1]); if (vi > 0.05 && !calma()) g.quadraticCurveTo((p0[0] + p1[0]) / 2 + Math.sin(T * 70) * 5 * vi, (p0[1] + p1[1]) / 2, p1[0], p1[1]); else g.lineTo(p1[0], p1[1]); g.stroke(); }
    g.globalAlpha = al; for (i = Math.ceil((t - m.c.entra) / m.c.sp / m.c.pulso); i < 999; i++) { var tb = m.c.entra + i * m.c.sp * m.c.pulso, ub = 1 - (tb - t) / ve; if (ub < 0.02) break; if (ub > 1) continue; var q0 = P(ub, 0), q1 = P(ub, 1); g.strokeStyle = 'rgba(255,255,255,' + (0.14 * ub) + ')'; g.lineWidth = 1; g.beginPath(); g.moveTo(q0[0], q0[1]); g.lineTo(q1[0], q1[1]); g.stroke(); }
    // la línea donde se toca
    for (l = 0; l < 4; l++) { var h = P(1, (l + 0.5) / 4), r = h[2] * (touch ? 0.26 : 0.36), dn = m.dn[l] && T - m.dn[l] < 0.15 || m.hold[l]; g.fillStyle = dn ? COL[l] : 'rgba(12,9,14,.85)'; g.strokeStyle = COL[l]; g.lineWidth = 2.5; pua(h[0], h[1], r * (dn ? 1.1 : 1)); g.fill(); g.stroke(); if (!touch) { g.fillStyle = dn ? '#140d10' : '#f3ebdd'; g.font = [600, Math.round(r * 0.85) + 'px', FU].join(' '); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(LET[l], h[0], h[1] - r * 0.12); } }
    for (i = m.N - 1; i >= m.i0; i--) {
      var n = m.c.notas[i], u = 1 - (n.t - t) / ve, h2 = m.hold[n.l] && m.hold[n.l].n === n; if (u < 0 || (u > 1.12 && !h2) || (n.ok && !h2)) continue; if (n.mal && u > 1.12) continue; var luz = ST.apagon > 0.1 ? Math.max(0, Math.min(1, (u - (banda >= 2 ? 0.35 : 0.55)) * 5)) * ST.apagon + (1 - ST.apagon) : 1, p = P(h2 ? 1 : Math.min(1.12, u), (n.l + 0.5) / 4), rr2 = p[2] * (n.auto ? 0.16 : touch ? 0.24 : 0.34);
      g.globalAlpha = al * luz * Math.min(1, u * 5) * (n.mal ? 0.25 : n.auto ? 0.5 : 1);
      if (n.d) { var ue = 1 - (n.t + n.d - t) / ve, pe = P(Math.max(0, ue), (n.l + 0.5) / 4); g.strokeStyle = COL[n.l]; g.globalAlpha *= 0.55; g.lineCap = 'round'; g.lineWidth = rr2 * 0.55; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(pe[0], pe[1]); g.stroke(); g.globalAlpha /= 0.55; }
      g.fillStyle = COL[n.l]; pua(p[0], p[1], rr2); g.fill(); if (!n.auto) { g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(p[0] - rr2 * 0.2, p[1] - rr2 * 0.5, rr2 * 0.38, rr2 * 0.16, -0.1, 0, 7); g.fill(); }
    }
    m.fx = m.fx.filter(function (x) { return T - x.t < 0.5; }); m.fx.forEach(function (x) { var k = (T - x.t) / 0.5, p = P(1, (x.l + 0.5) / 4); g.globalAlpha = al * (1 - k); g.strokeStyle = x.per ? '#fff6e0' : COL[x.l]; g.lineWidth = 3 * (1 - k); pua(p[0], p[1], p[2] * (0.36 + 0.5 * k)); g.stroke(); });
    g.restore();
  }

  /* ---------------- bucle ---------------- */
  var ult = 0;
  function cuadro(ms) {
    requestAnimationFrame(cuadro); var dt = Math.min(0.1, (ms - ult) / 1000 || 0); if (RAP) dt *= 6; ult = ms; mando(); if (G.pausa) dt = 0; T += dt; var i;
    for (i = 0; i < esp.length; i++) if (esp[i][0] <= T) { var f = esp.splice(i--, 1)[0][1]; f(); }
    if (AV && T > AV) { AV = 0; $('cnAv').classList.remove('on'); } ST.golpe = Math.max(0, ST.golpe - dt * 0.7); ST.cohetes = ST.cohetes.filter(function (c) { var a = c.t; c.t += dt; if (a < 0 && c.t >= 0) sfx('cn.cohete'); return c.t < 2.6; }); if (G.lluvia && T < G.lluvia) cohete(dt);
    if (DL && DL.n < DL.tx.length) { var nn = Math.min(DL.tx.length, Math.floor((T - DL.t) * 42)); if (nn !== DL.n) { DL.n = nn; $('cnSub').children[1].textContent = DL.tx.slice(0, nn); } }
    if (G.fase === 'toca') pasoCancion(dt); if (G.fase === 'creditos') { G.cy += dt * HH * 0.075; $('cnCred').style.transform = 'translateY(' + (-G.cy) + 'px)'; if (G.cy > G.ch + HH * 0.75) salida(); }
    musicaFin(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, HH); if (G.fase === 'portada' && !G.lista) return;
    var ok = false; if (on3) { ST.quieto = true; ok = F.rueda('concierto', ST, ST.modo === 'amanece' || ST.modo === 'llegan' ? T - tm : T); } if (!ok) CN.escena.plano2d(g, W, HH, ST, T);
    if (G.fase === 'toca' && SG.suena()) rielDraw();
  }

  /* ---------------- sonidos propios ---------------- */
  (function () { var R = ACH.audio && ACH.audio.recipes; if (!R) return; R['cn.cohete'] = function (ctx, out, d, L) { var t = ctx.currentTime, o = L.bus(ctx, out, 0.34); L.noiseHit(ctx, o, t, { kind: 'brown', type: 'lowpass', f: 420, a: 0.002, d: 0.9, gain: 0.9 }); for (var i = 0; i < 12; i++) L.noiseHit(ctx, o, t + 0.15 + Math.random() * 0.9, { type: 'bandpass', f: 2500 + Math.random() * 3500, q: 1, a: 0.001, d: 0.03, gain: 0.12 }); }; R['cn.cohete'].dur = 1.8; R['cn.uy'] = function (ctx, out, d, L) { var t = ctx.currentTime, o = L.bus(ctx, out, 0.22); for (var i = 0; i < 4; i++) L.tone(ctx, o, t + i * 0.05, { type: 'sawtooth', f0: 110 + i * 17, f1: 74, d: 0.5, a: 0.06, gain: 0.14 }); }; R['cn.uy'].dur = 0.8; })();

  /* ---------------- arranque ---------------- */
  function prepara() {
    on3 = !!(F && F.ok && F.ok() && q.get('film') !== '0'); if (on3) { try { on3 = F.open(root, cv) !== false; } catch (e) { on3 = false; } } if (!on3) return;
    try { F.PLANOS.concierto(Object.assign({}, ST, { mama: 0.1, tapada: 1 }), 1); F.PLANOS.concierto(Object.assign({}, ST, { mama: 0.9, modo: 'amanece' }), 1); } catch (e2) { console.warn('[ACHORADO] concierto', e2); on3 = false; }
  }
  function empieza() {
    try { ACH.audio.unlock(); } catch (e) { /* nada */ } G.fase = 'espera'; var s = q.get('salta'); negro(true);
    setTimeout(function () { if (!G.lista) { prepara(); G.lista = true; } negro(false); if (s === 'fin') { modo('hablan'); G.notas = { 1: 90, 2: 88, 3: 96 }; final(); } else if (s) { modo('hablan'); ST.tapada = 1; canta(+s); } else { modo('llegan'); cartel(tr('LA CIMA DEL CERRO · CALLAO'), tr('EL GRAN CONCIERTO'), '', 3.4, function () { habla(TX.intro(H), function () { canta(1); }); }); } }, 60);
  }
  G.carry = rec && rec.carry;
  try { if (ACH.opciones === undefined) ACH.opciones = { get: function (k) { try { return JSON.parse(localStorage.getItem('achorado.opciones.v1') || '{}')[k]; } catch (e) { return undefined; } } }; } catch (e) { /* nada */ }
  document.title = tr('ACHORADO — El gran concierto');
  panel('<h1>' + tr('EL GRAN CONCIERTO') + '</h1><p>' + tr('La última noche. Cuatro cuerdas, tres canciones, una ciudad que no puede dormir.') + '</p><div class="cn-k">' + LET.map(function (k, i) { return '<kbd style="--c:' + COL[i] + '">' + k + '</kbd>'; }).join('') + '</div><p>' + tr('Toca cada nota cuando llegue a su cuerda. También sirven las flechas, el mando o los dedos.') + '</p>', [[tr('SUBIR AL ESCENARIO'), empieza], [tr('VOLVER AL MAPA'), function () { vete({ mapa: true, from: 'concierto' }); }]]);
  requestAnimationFrame(cuadro);
  CN.G = G; CN.ST = ST; CN.avanza = avanza; CN.empieza = function () { cierra(); empieza(); }; CN.FIN = FIN; CN.amigos = AM;
})();
