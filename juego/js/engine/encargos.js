/* ACHORADO — js/engine/encargos.js: los encargos, historias cortas de vecinos con nombre (HISTORIA.md «Encargos»). Los textos y las reglas de cada
   uno están en encargos-datos.js; aquí están los seis modos de jugarlos, que sirven en las tres vistas y en cualquier calle:
     traer      n cosas escondidas lejos del camino, cada una con quien la cuida
     prender    n aparatos: E los prende, y el ruido llama gente
     escolta    alguien camina por donde tú caminaste; si un zombie se le acerca se agacha, y si se asusta mucho vuelve a esconderse
     defiende   aguantar junto a alguien mientras termina algo
     canta      tres frases del vals de la abuela, a compás con E; entre frase y frase, los que te oyeron
     carrera    llegar antes de que se acabe el tiempo
     habla      solo conversar, y decidir qué decir
   Estado en ACH.historia.data().enc[id]: nada → 'p' (aceptado) → 'si' | 'no'. Solo 'si' cuenta para el final.
   API: ACH.encargos = { LIST, BY, here(), S, freeze(), estado(id), cumple(id), epilogo(enc), open() }   Pruebas: ACH.debug.enc */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {}; var LIST = ACH.encargosDatos || [], BY = {}; LIST.forEach(function (q) { BY[q.id] = q; });
  var S = { id: null, list: [], near: null, cur: null, talk: false, song: null, el: null, t: 0 };
  function tr(s) { return ACH.t ? ACH.t(s) : s; }
  function sfx(n, d) { try { ACH.audio.emit(n, d || {}); } catch (e) { /* nada */ } }
  function toast(t) { try { ACH.hud.toast(t); } catch (e) { /* nada */ } }
  function H() { return ACH.historia; }
  function enc() { return H().data().enc; }
  function estado(id) { return enc()[id] || ''; }
  function pon(id, v) { enc()[id] = v; H().save(); try { if (ACH.partida && ACH.partida.save) ACH.partida.save(ACH.G); } catch (e) { /* nada */ } }
  function hereId() { try { return ACH.game.hereId(); } catch (e) { return null; } }
  function free(x, y, r) { var W = ACH.world; return x > 20 && y > 20 && x < W.W - 20 && y < W.H - 20 && !W.collideCircle(x, y, r || 6); }
  function libre(x, y, r) { for (var d = 0; d < 110; d += 6) for (var a = 0; a < 12; a++) { var nx = x + Math.cos(a / 12 * 6.283) * d, ny = y + Math.sin(a / 12 * 6.283) * d; if (free(nx, ny, r || 7)) return { x: nx, y: ny }; } return { x: x, y: y }; }
  function lugar(p) { var P = ACH.world.places || {}, q = P[p[0]]; return q ? libre(q.x + (p[1] || 0), q.y + (p[2] || 0)) : null; }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function diario(id, t, x) { try { ACH.objetivo.diario(id, t, x, { quiet: true }); } catch (e) { /* nada */ } }

  /* ---- poner a la gente en el barrio ---- */
  function place() {
    S.id = hereId(); S.list = []; S.cur = null; S.song = null; S.near = null; if (!S.id || (ACH.tocada && ACH.tocada.on && ACH.tocada.on()) || !ACH.world || !ACH.historia) return;
    LIST.forEach(function (q) {
      if (q.nivel !== S.id) return; var at = lugar(q.at); if (!at) return; var fin = q.meta ? lugar(q.meta) : null, e = estado(q.id);
      var o = { q: q, x: at.x, y: at.y, ox: at.x, oy: at.y, meta: fin, n: 0, cosas: [], t: 0, visto: false, miedo: 0, trail: [], flip: false };
      if (q.par) { var b = libre(at.x + 20, at.y + 2); o.par = { x: b.x, y: b.y }; }
      if (e === 'si' && fin && q.tipo === 'escolta') { o.x = fin.x + 14; o.y = fin.y; }
      if (e === 'p') arranca(o, true); S.list.push(o);
    });
  }
  function cosas(o) {   // sitios fijos: los puntos del camino más parejos, a un lado
    var q = o.q, out = []; (q.puestos || []).forEach(function (p) { var s = lugar(p); if (s && !out.some(function (k) { return dist(k, s) < 60; })) out.push({ x: s.x, y: s.y, ok: false }); }); return out.slice(0, q.n);
  }
  function arranca(o, quieto) {
    o.t = 0; o.n = 0; o.miedo = 0; o.fase = 0; o.trail = []; o.emb = 0; if (o.q.tipo === 'traer' || o.q.tipo === 'prender') o.cosas = cosas(o); if (o.q.tipo === 'carrera') o.t = o.q.seg; if (o.q.tipo === 'escolta') { o.x = o.ox; o.y = o.oy; } o.activo = true; S.cur = o; if (!quieto) sfx('ui.ok');
  }

  /* ---- zombies que llegan ---- */
  function manda(n, cx, cy, tipos) {
    var G = ACH.G, p = G.player, out = [], i, k; for (i = 0; i < n; i++) for (k = 0; k < 40; k++) {
      var a = Math.random() * 6.283, r = 190 + Math.random() * 110, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; if (!free(x, y, 7) || Math.hypot(x - p.x, y - p.y) < 130) continue;
      if (k < 26 && ACH.world.los && !ACH.world.los(x, y, cx, cy)) continue; var z = ACH.ent.makeZombie(tipos ? tipos[i % tipos.length] : 'caminante', x, y); z._enc = 1; z.state = 'perseguir'; z.lostT = 0; z.lastX = p.x; z.lastY = p.y; G.zombies.push(z); out.push(z); break;
    }
    if (out.length) sfx('horde'); return out;
  }
  function cerca(x, y, r) { return ACH.G.zombies.filter(function (z) { return z.hp > 0 && z.state !== 'muerto' && Math.hypot(z.x - x, z.y - y) < r; }); }
  function quedan(o) { return (o.ola || []).filter(function (z) { return z.hp > 0 && z.state !== 'muerto' && ACH.G.zombies.indexOf(z) >= 0 && dist(z, ACH.G.player) < 420; }).length; }

  /* ---- hablar ---- */
  function L(q, l) { return Array.isArray(l) ? (l[0] === 'A' ? { quien: 'alexander', cara: l[1], texto: l[2] } : l[0] === 'T' ? { quien: 'titina', cara: l[1], texto: l[2] } : l[0] === '-' ? { quien: null, texto: l[1] } : { quien: l.length > 2 ? l[0] : q.quien, nombre: l.length > 2 ? l[3] : q.nombre, cara: l.length > 2 ? l[1] : l[0], texto: l.length > 2 ? l[2] : l[1] }) : l; }
  function play(q, lineas, onDone, onElige) {
    var D = ACH.dialogo; if (!D || D.active()) return false; S.talk = true; var I = ACH.input; if (I && I.reset) try { I.reset(); } catch (e) { /* nada */ }
    return D.play(lineas.map(function (l) { return L(q, l); }), { onElige: onElige, onDone: function () { S.talk = false; if (I && I.reset) try { I.reset(); } catch (e) { /* nada */ } if (onDone) onDone(); } });
  }
  function val(v) { return typeof v === 'function' ? v(H()) : v; }
  function conv(q, ops) { return ops.map(function (o) { return { id: o.id, t: o.t, sub: o.sub, tono: o.tono || 'si', lineas: (o.lineas || []).map(function (l) { return L(q, l); }) }; }); }
  function habla(o) {
    var q = o.q, e = estado(q.id), pick = null;
    if (e === 'si' || e === 'no') { play(q, val(e === 'si' ? q.despues : q.despuesNo || q.despues)); return; }
    if (e === 'p' && !listo(o)) { if (!o.activo) { arranca(o); } play(q, val(q.falta)); return; }
    if (e === 'p') { cierra(o); return; }
    var of = val(q.oferta).slice(), ult = L(q, of.pop());
    if (q.tipo === 'habla') { ult.elige = conv(q, val(q.ops)); play(q, of.concat([ult]), function () { termina(o, pick); }, function (op) { pick = op; }); return; }
    ult.elige = [{ id: 'va', t: q.si, sub: q.subSi, tono: 'si', lineas: (q.va || []).map(function (l) { return L(q, l); }) }, { id: 'luego', t: q.no || 'Ahorita no puedo', sub: 'Te va a esperar aquí', tono: 'no', lineas: [] }];
    play(q, of.concat([ult]), function () { if (pick !== 'va') return; pon(q.id, 'p'); diario('enc-' + q.id, q.titulo, q.apunte); arranca(o); cartel('ENCARGO', q.titulo); }, function (op) { pick = op; });
  }
  function listo(o) { var t = o.q.tipo; return t === 'traer' || t === 'prender' ? o.n >= o.q.n : !!o.hecho; }
  function cierra(o) {
    var q = o.q, L2 = val(q.fin).slice(), pick = 'si'; if (q.ops) { var u = L(q, L2.pop()); u.elige = conv(q, val(q.ops)); L2.push(u); pick = null; }
    play(q, L2, function () { termina(o, pick || 'si'); }, function (op) { pick = op; });
  }
  function termina(o, op) {
    var q = o.q, ops = q.ops ? val(q.ops) : null, r = ops ? ops.filter(function (k) { return k.id === op; })[0] : null, v = r ? r.da || 'si' : 'si'; if (!op) return; o.activo = false; if (S.cur === o) S.cur = null; pon(q.id, v);
    if (r && r.fn) try { r.fn(H()); } catch (e) { /* nada */ }
    diario('enc-' + q.id + '-fin', q.titulo, v === 'si' ? q.cierre : q.cierreNo || q.cierre); var xp = q.xp || 45; try { ACH.hab.addXP(v === 'si' ? xp : Math.round(xp / 3), true); } catch (e) { /* nada */ }
    (r && r.plata || (!r && q.plata)) && plata(r ? r.plata : q.plata); if (v === 'si') { cartel('ENCARGO CUMPLIDO', q.titulo); sfx('loot.rare'); if (q.rec && ACH.recuerdos) setTimeout(function () { ACH.recuerdos.dar(q.rec); }, 1500); } else sfx('ui.ok');
    try { if (ACH.logros && ACH.logros.check) ACH.logros.check(); } catch (e) { /* nada */ }
  }
  function plata(n) { var p = ACH.G.player; try { var k = ACH.inv.add('sencillo', n); if (k > 0) ACH.inv.drop(p.x, p.y + 6, [{ id: 'sencillo', n: k }], false); } catch (e) { /* nada */ } }

  /* ---- el paso (dentro de ACH.armas.update: solo corre jugando) ---- */
  function step(G, dt) {
    if (S.id !== hereId()) place(); var p = G.player, I = ACH.input, i, o; S.t += dt; S.near = null; if (!p || p.hp <= 0) { S.song = null; return false; }
    var bd = 28; for (i = 0; i < S.list.length; i++) { o = S.list[i]; var d = dist(o, p); if (d < bd && !(o.q.tipo === 'escolta' && o.activo && !o.hecho)) { bd = d; S.near = { o: o, k: 'hablar' }; }
      if (!estado(o.q.id) && !o.visto && d < 210 && !cerca(p.x, p.y, 120).length) { o.visto = true; if (ACH.world.los && d > 60 && !ACH.world.los(p.x, p.y, o.x, o.y)) o.visto = d > 130 ? false : true; if (o.visto) { S.llama = { o: o, t: 7 }; sfx('dlg.blip', { quien: o.q.quien, cara: 'sorpresa' }); } }
      o.flip = p.x < o.x; }
    if (S.llama) { S.llama.t -= dt; if (S.llama.t <= 0 || estado(S.llama.o.q.id)) S.llama = null; }
    o = S.cur; if (o && o.activo && MODO[o.q.tipo]) MODO[o.q.tipo](o, G, dt, p);
    var cont = S.song; if (cont) { canta(cont, G, dt, p, I.pressed('KeyE') || I.pressed('Space')); return true; }
    if (S.near && !p.held && I.pressed('KeyE')) { var n = S.near; S.near = null; if (n.k === 'hablar') habla(n.o); else n.fn(); return true; }
    return false;
  }
  var MODO = {
    traer: function (o, G, dt, p) { o.cosas.forEach(function (c) {
      if (c.ok) return; var d = dist(c, p); if (!c.cuida && d < 230) { c.cuida = true; if (o.q.cuidan) manda(o.q.cuidan, c.x, c.y, o.q.tipos); }
      if (d < 24) S.near = { k: 'cosa', l: 'RECOGER', o: o, fn: function () { c.ok = true; o.n++; sfx('loot.pickup', { x: c.x, y: c.y }); toast(tr(o.q.cosa) + ' ' + o.n + '/' + o.q.n); var s = o.q.alTraer && o.q.alTraer[o.n - 1]; if (s) setTimeout(function () { play(o.q, s); }, 350); if (o.n >= o.q.n) sfx('ui.ok'); } };
    }); },
    prender: function (o, G, dt, p) { o.cosas.forEach(function (c) {
      if (c.ok) return; if (dist(c, p) < 26) S.near = { k: 'cosa', l: 'PRENDER', o: o, fn: function () { c.ok = true; o.n++; sfx('radio.static', { dur: 0.5 }); sfx('ui.ok'); toast(tr(o.q.cosa) + ' ' + o.n + '/' + o.q.n); manda(2 + o.n, c.x, c.y, o.q.tipos); var s = o.q.alTraer && o.q.alTraer[o.n - 1]; if (s) setTimeout(function () { play(o.q, s); }, 500); } };
    }); },
    escolta: function (o, G, dt, p) {
      if (o.hecho) return; var T = o.trail, u = T[T.length - 1]; if (!u || Math.hypot(u.x - p.x, u.y - p.y) > 7) T.push({ x: p.x, y: p.y }); if (T.length > 260) T.shift();
      var z = cerca(o.x, o.y, 64), dp = dist(o, p); o.agacha = z.length > 0; o.moving = false;
      if (o.agacha) { o.miedo = Math.min(1, o.miedo + dt * (z.some(function (k) { return dist(k, o) < 30; }) ? 0.3 : 0.1)); if (o.miedo >= 1) { o.x = o.ox; o.y = o.oy; o.miedo = 0; o.trail = []; o.lejos = 0; toast(tr('Se asustó y volvió a esconderse. Anda a buscarlo')); return; } }
      else { o.miedo = Math.max(0, o.miedo - dt * 0.2); if (dp > 26 && T.length) { var q = T[0], dx = q.x - o.x, dy = q.y - o.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, (dp > 90 ? 150 : 112) * dt); o.x += dx / d * v; o.y += dy / d * v; o.moving = true; if (d < 5) T.shift(); } }
      var k = dist({ x: o.ox, y: o.oy }, o) / Math.max(1, dist({ x: o.ox, y: o.oy }, o.meta)); if (o.emb < 2 && k > (o.emb ? 0.66 : 0.3)) { o.emb++; manda(2 + o.emb, p.x, p.y, o.q.tipos); }
      if (dist(o, o.meta) < 44 && dp < 70 && !z.length) { o.hecho = true; cierra(o); }
    },
    defiende: function (o, G, dt, p) {
      if (o.hecho) return; if (dist(o, p) > 190) { if (o.t > 0) { o.t = Math.max(0, o.t - dt * 2); } o.lejos = true; return; } o.lejos = false;
      o.cd = (o.cd === undefined ? 1.5 : o.cd) - dt; if (o.cd <= 0 && quedan(o) < 5) { o.cd = 7.5; o.ola = (o.ola || []).concat(manda(2 + (o.t > o.q.seg * 0.45 ? 1 : 0), o.x, o.y, o.q.tipos)); }
      o.bloq = cerca(o.x, o.y, 46).length > 0; if (!o.bloq) o.t += dt; if (o.t >= o.q.seg) { o.hecho = true; sfx('ui.ok'); cartel('YA ESTÁ', 'Habla con quien cuidabas'); }
    },
    canta: function (o, G, dt, p) {
      if (o.hecho || S.song) return; if (o.ola && quedan(o)) return; if (dist(o.par || o, p) < 34) S.near = { k: 'canta', l: 'CANTARLE', o: o, fn: function () { S.song = { o: o, t: -1.2, i: 0, hits: 0, notas: FRASES[o.fase], hechas: [] }; ring(true); } };
    },
    carrera: function (o, G, dt, p) {
      if (o.hecho) return; o.t -= dt; if (!o.salio) { o.salio = true; manda(3, (p.x + o.meta.x) / 2, (p.y + o.meta.y) / 2, o.q.tipos); }
      if (Math.floor(o.t + dt) !== Math.floor(o.t) && o.t < 10) sfx('ui.move'); if (dist(p, o.meta) < 34) { o.hecho = true; cierra(o); return; }
      if (o.t <= 0) { o.activo = false; o.salio = false; S.cur = null; pon(o.q.id, ''); delete enc()[o.q.id]; H().save(); toast(tr(o.q.pierde)); }
    }
  };

  /* ---- cantar: el vals de la abuela en tres frases (las notas de ACH.partitura / historia.js) ---- */
  var FRASES = [[[76, 0], [75, .9], [76, 1.35], [72, 1.9], [69, 2.8]], [[71, 0], [70, .9], [71, 1.35], [68, 1.9], [74, 3.2]], [[73, 0], [74, .45], [71, 1.1], [68, 1.9], [64, 2.7], [69, 3.6]]], VENT = 0.24;
  function nota(m, bien) {
    var a = ACH.audio, c = a && a.ctx, out = a && a.bus && a.bus.sfx; if (!c || !out) return; var t = c.currentTime + 0.01, f = 440 * Math.pow(2, (m - 12 - 69) / 12) * (bien ? 1 : 0.97);
    [[1, 0.16, 1.5], [2, 0.07, 0.9], [3, 0.03, 0.5], [0.5, 0.06, 1.8]].forEach(function (p) { var o = c.createOscillator(), g = c.createGain(); o.type = p[0] === 1 ? 'triangle' : 'sine'; o.frequency.value = f * p[0]; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(p[1] * (bien ? 1 : 0.5), t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + p[2] * (bien ? 1 : 0.3)); o.connect(g); g.connect(out); o.start(t); o.stop(t + p[2] + 0.1); });
  }
  function canta(s, G, dt, p, e) {
    if (dist(s.o.par || s.o, p) > 60) { S.song = null; ring(false); toast(tr('No lo dejes a media frase')); return; } s.t += dt; var N = s.notas, n = N[s.i];
    if (n && s.t > n[1] + VENT) { s.hechas[s.i] = -1; s.i++; n = N[s.i]; }
    if (e && n) { var ok = Math.abs(s.t - n[1]) <= VENT; if (ok || s.t > n[1] - 0.6) { s.hechas[s.i] = ok ? 1 : -1; if (ok) s.hits++; nota(n[0], ok); s.i++; } }
    if (s.t > N[N.length - 1][1] + 0.9) {
      S.song = null; ring(false); var o = s.o; if (s.hits < Math.ceil(N.length * 0.6)) { toast(tr(o.q.mal)); return; } o.fase++; if (o.fase >= FRASES.length) { o.hecho = true; cierra(o); return; }
      var l = o.q.entre[o.fase - 1]; play(o.q, l, function () { o.ola = manda(2 + o.fase, o.x, o.y, o.q.tipos); });
    } else ring(true);
  }
  function ring(on) {
    var r = S.ring; if (!r) { if (!on) return; r = S.ring = document.createElement('div'); r.className = 'enc-canta'; (document.getElementById('stage') || document.body).appendChild(r); }
    r.classList.toggle('on', on); if (!on || !S.song) { r.innerHTML = ''; r._n = 0; return; } var s = S.song, N = s.notas, i; if (r._n !== N) { r._n = N; r.innerHTML = '<p></p><div class="ec-v"><u></u>' + N.map(function () { return '<i></i>'; }).join('') + '</div>'; r.querySelector('p').textContent = tr(document.body.classList.contains('touch') ? 'Toca HABLAR cuando la nota llegue a la raya' : 'E cuando la nota llegue a la raya'); }
    var el = r.querySelectorAll('i'); for (i = 0; i < N.length; i++) { var x = 22 + (N[i][1] - s.t) * 30; el[i].style.left = x + '%'; el[i].style.bottom = 18 + (N[i][0] - 64) * 5 + '%'; el[i].className = s.hechas[i] === 1 ? 'ok' : s.hechas[i] === -1 ? 'no' : ''; el[i].style.opacity = x > 100 || x < 0 ? 0 : 1; }
  }

  /* ---- el letrero de arriba a la derecha: qué falta y hacia dónde ---- */
  function yaw() { try { return ACH.primera && ACH.primera.active && ACH.primera.active() ? ACH.primera.stats().yaw * Math.PI / 180 : null; } catch (e) { return null; } }
  function meta(o, p) {   // a dónde apunta la flecha
    var t = o.q.tipo; if ((t === 'traer' || t === 'prender') && o.n < o.cosas.length) { var b = null, bd = 1e9; o.cosas.forEach(function (c) { var d = dist(c, p); if (!c.ok && d < bd) { bd = d; b = c; } }); return b; }
    if ((t === 'escolta' && (dist(o, p) < 130 || o.agacha === undefined)) || t === 'carrera') return t === 'escolta' && !o.trail.length ? o : o.meta; return o;
  }
  function estadoTxt(o) {
    var q = o.q, t = q.tipo; if (t === 'traer' || t === 'prender') return o.n >= q.n ? tr(q.vuelve) : tr(q.hacer) + ' ' + o.n + '/' + q.n;
    if (t === 'escolta') return tr(o.agacha ? 'Está asustado: aléjalos' : dist(o, ACH.G.player) > 170 ? 'Se quedó atrás' : q.hacer);
    if (t === 'defiende') return o.hecho ? tr(q.vuelve) : tr(o.lejos ? 'Vuelve: no lo dejes solo' : o.bloq ? 'Quítaselos de encima' : q.hacer) + ' ' + Math.min(99, Math.floor(o.t / q.seg * 100)) + ' %';
    if (t === 'canta') return o.ola && quedan(o) ? tr('Te oyeron: que no lo despierten') : tr(q.hacer) + ' ' + (o.fase + 1) + '/3'; if (t === 'carrera') return tr(q.hacer) + ' ' + Math.max(0, Math.ceil(o.t)) + ' s'; return tr(q.hacer);
  }
  function hud() {
    var G = ACH.G, p = G && G.player, o = S.cur, on = !!(G && G.state === 'playing' && p && p.hp > 0 && !S.song && !(ACH.dialogo && ACH.dialogo.active()) && ((o && o.activo) || (S.llama && !S.near)) && S.id === hereId());
    if (!S.el) { if (!on) return; S.el = document.createElement('div'); S.el.className = 'enc-hud'; S.el.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1 17 18 10 14 3 18Z"/></svg><div><b></b><span></span></div>'; (document.getElementById('stage') || document.body).appendChild(S.el); }
    S.el.classList.toggle('on', on); if (!on) return; var ll = !(o && o.activo), q = ll ? S.llama.o.q : o.q, m = ll ? S.llama.o : meta(o, p), b = S.el.querySelector('b'), s = S.el.querySelector('span');
    var t1 = tr(ll ? q.nombre : q.titulo), d = m ? Math.round(dist(m, p) / 14) : 0, t2 = ll ? '«' + tr(q.llama) + '»' : estadoTxt(o) + (d > 3 ? ' · ' + d + ' m' : ''); if (b.textContent !== t1) b.textContent = t1; if (s.textContent !== t2) s.textContent = t2;
    if (m) { var a = Math.atan2(m.y - p.y, m.x - p.x), y = yaw(), iso = y === null && ACH.iso3d && ACH.iso3d.on && ACH.iso3d.on() && ACH.iso3d.want && ACH.iso3d.want(); a = y === null ? a + Math.PI / 2 + (iso ? 0 : 0) : a - y; S.el.firstChild.style.transform = 'rotate(' + a.toFixed(2) + 'rad)'; S.el.firstChild.style.opacity = d > 2 ? 1 : 0.15; }
    S.el.classList.toggle('mal', !!(o && o.activo && (o.agacha || o.bloq || (o.q.tipo === 'carrera' && o.t < 8))));
  }
  setInterval(hud, 90);
  var CT = null; function cartel(a, b) { var d = document.createElement('div'); d.className = 'enc-cartel'; d.innerHTML = '<small></small><b></b>'; d.firstChild.textContent = tr(a); d.lastChild.textContent = tr(b); (document.getElementById('stage') || document.body).appendChild(d); if (CT && CT.parentNode) CT.parentNode.removeChild(CT); CT = d; setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 3400); }

  /* ---- dibujo: la gente y las cosas ---- */
  var SP = {};
  function dk(h, k) { var n = parseInt(h.slice(1), 16); return 'rgb(' + Math.round((n >> 16) * k) + ',' + Math.round((n >> 8 & 255) * k) + ',' + Math.round((n & 255) * k) + ')'; }
  function spr(id, k, f, agacha) {   // muñequito 2D desde el mismo look que usan las vistas 3D
    var key = id + f + (agacha ? 'a' : ''); if (SP[key]) return SP[key]; var c = document.createElement('canvas'); c.width = 20; c.height = 32; var g = c.getContext('2d'), R = function (col, x, y, w, h) { g.fillStyle = col; g.fillRect(x, y, w, h); };
    var s = k.H < 23 ? 4 : 0, y = s + (agacha ? 6 : 0), leg = 32 - (k.skirt ? 5 : 9), T = k.top, hc = k.hair.c, b = f === 1 ? 1 : 0, lt = f === 2 ? 1 : f === 3 ? -1 : 0, O = '#17121a';
    var body = function (ox, oy, col) { var C = function (q) { return col || q; };
      if (!agacha) { R(C(k.bot), 7 + ox, leg - 1 + oy, 3, 32 - leg - (lt > 0 ? 2 : 0)); R(C(dk(k.bot, .8)), 11 + ox, leg - 1 + oy, 3, 32 - leg - (lt < 0 ? 2 : 0)); R(C(k.shoe), 6 + ox, 30 + oy - (lt > 0 ? 1 : 0), 4, 2); R(C(k.shoe), 11 + ox, 30 + oy - (lt < 0 ? 1 : 0), 4, 2); } else R(C(k.bot), 5 + ox, 26 + oy, 10, 6);
      R(C(T), 6 + ox, 12 + y + b + oy, 8, 11 - s + (agacha ? 3 : 0)); R(C(dk(T, .8)), 12 + ox, 12 + y + b + oy, 2, 11 - s); if (k.skirt) { R(C(k.skirt.c), 6 + ox, 21 + b + oy, 8, 7); R(C(k.skirt.c), 5 + ox, 24 + b + oy, 10, 4); }
      if (k.apron) { R(C(k.apron), 7 + ox, 14 + y + b + oy, 6, 11 - s); }
      R(C(k.slv === 'short' ? k.skin : T), 4 + ox, 13 + y + b + oy, 2, 8 - s / 2); R(C(k.slv === 'short' ? k.skin : dk(T, .8)), 14 + ox, 13 + y + b + oy, 2, 8 - s / 2); R(C(k.skin), 4 + ox, 20 + y - s / 2 + b + oy, 2, 2); R(C(k.skin), 14 + ox, 20 + y - s / 2 + b + oy, 2, 2);
      R(C(k.skin), 6 + ox, 4 + y + b + oy, 8, 8); R(C(hc), 5 + ox, 2 + y + b + oy, 10, 4); R(C(hc), 5 + ox, 5 + y + b + oy, 2, 3); if (k.hair.s === 'largo' || k.hair.s === 'trenzas') { R(C(hc), 4 + ox, 5 + y + b + oy, 2, 10); R(C(hc), 14 + ox, 5 + y + b + oy, 2, 10); } if (k.hair.s === 'moño') R(C(hc), 8 + ox, 0 + y + b + oy, 4, 3);
      if (k.hat) { R(C(k.hat.c), 5 + ox, 1 + y + b + oy, 10, 4); if (k.hat.k !== 'gorro' && k.hat.k !== 'panuelo') R(C(dk(k.hat.c, .75)), (k.hat.k === 'sombrero' ? 2 : 6) + ox, 5 + y + b + oy, k.hat.k === 'sombrero' ? 16 : 11, 1); } };
    [[-1, 0], [1, 0], [0, -1]].forEach(function (d) { body(d[0], d[1], O); }); body(0, 0); R(O, 8, 7 + y + b, 1, 2); R(O, 12, 7 + y + b, 1, 2); if (k.mustache) R(hc, 8, 10 + y + b, 5, 1); if (k.z) { R('#7a2a24', 11, 15 + y, 2, 3); R('#d8d0a0', 8, 7 + y, 1, 1); R('#d8d0a0', 12, 7 + y, 1, 1); }
    c.ax = 10; c.ay = 31; return (SP[key] = c);
  }
  function persona(o, x, y, id, look, anim, f, ag, fl) {
    return { x: x, y: y, m3d: { key: 'enc:' + id, ent: o, look: look, zombie: !!look.z, anim: anim, lookR: look.z ? 0 : 200 }, draw: function (g, cx, cy) {
      var s = spr(id, look, f, ag), px = Math.round(x - cx), py = Math.round(y - cy); g.fillStyle = 'rgba(20,12,24,.3)'; g.beginPath(); g.ellipse(px, py, 6, 2, 0, 0, 6.283); g.fill(); g.save(); g.translate(px, py); if (fl) g.scale(-1, 1); g.drawImage(s, -s.ax, -s.ay); g.restore();
    } };
  }
  function cosaDraw(c, q) { return function (g, cx, cy) { var x = Math.round(c.x - cx), y = Math.round(c.y - cy), t = ACH.G.clock || 0, R = function (k, a, b, w, h) { g.fillStyle = k; g.fillRect(x + a, y + b, w, h); }; g.fillStyle = 'rgba(20,12,24,.3)'; g.fillRect(x - 5, y - 1, 10, 2); (DIB[q.dib] || DIB.bolsa)(R, c.ok, t, c); if (!c.ok && Math.sin(t * 3 + c.x) > 0.55) { R('#fff6d8', 5, -14, 1, 3); R('#fff6d8', 4, -13, 3, 1); } }; }
  var DIB = {
    bolsa: function (R) { R('#17121a', -5, -9, 10, 9); R('#c8a468', -4, -8, 8, 7); R('#a8844c', 1, -8, 3, 7); R('#17121a', -2, -11, 4, 2); },
    clavija: function (R) { R('#17121a', -5, -5, 11, 5); R('#e8c860', -4, -4, 4, 3); R('#f8ecb0', -4, -4, 2, 1); R('#b8b8c4', 0, -3, 5, 1); R('#6a6a78', 0, -2, 5, 1); },
    fotocheck: function (R) { R('#4a8ab0', -1, -13, 1, 5); R('#4a8ab0', 1, -13, 1, 5); R('#17121a', -4, -9, 9, 9); R('#f2f0e8', -3, -8, 7, 7); R('#8a5a40', -2, -7, 3, 3); R('#8a8a94', -2, -3, 5, 1); R('#4a8ab0', 2, -7, 1, 3); },
    chaleco: function (R) { R('#17121a', -6, -11, 12, 11); R('#e8702a', -5, -10, 10, 9); R('#17121a', -1, -10, 2, 9); R('#f2f0d8', -5, -6, 10, 2); R('#b8501a', 3, -10, 2, 9); },
    tablero: function (R, ok, t) { R('#17121a', -7, -22, 14, 22); R('#7a8088', -6, -21, 12, 20); R('#5a6068', 3, -21, 3, 20); R('#2a2a30', -4, -18, 8, 9); R(ok ? '#5ae08a' : '#c83a2a', -3, -17, 2, 2); R(ok ? '#5ae08a' : Math.sin(t * 6) > 0 ? '#c83a2a' : '#5a1a14', 1, -17, 2, 2); R('#e0b030', -1, ok ? -15 : -13, 2, 4); R('#e0b030', -3, -6, 6, 1); }
  };
  function drawables(G) {
    if (S.id !== hereId()) place(); var p = G.player, out = []; if (!p) return out;
    S.list.forEach(function (o) {
      var q = o.q, t = G.clock || 0, e = estado(q.id), vis = Math.abs(o.x - p.x) < 540 && Math.abs(o.y - p.y) < 440;
      if (vis) { var hab = S.talk && S.near === null && dist(o, p) < 40, f = o.moving ? (Math.floor(t * 7) % 2 ? 2 : 3) : Math.floor(t * 1.4) % 2; out.push(persona(o, o.x, o.y, q.quien, q.look, o.moving ? 'walk' : hab ? 'talk' : q.anim || 'idle', f, o.agacha || (q.escondido && e === '' && dist(o, p) > 70), o.flip)); }
      if (o.par && vis) { var z = o.par; z.an = z.an || {}; out.push(persona(z, z.x, z.y, q.par.id, e === 'si' ? q.par.lookSi || q.par.look : q.par.look, 'idle', Math.floor(t * 0.9) % 2, e === 'si' || o.hecho, false)); }
      if (o.meta && q.metaNpc && (e !== '' || true) && Math.abs(o.meta.x - p.x) < 540 && Math.abs(o.meta.y - p.y) < 440) { o.mn = o.mn || {}; out.push(persona(o.mn, o.meta.x, o.meta.y, q.metaNpc.id, q.metaNpc.look, 'idle', Math.floor(t * 1.1) % 2, false, p.x < o.meta.x)); }
      if (o.activo) o.cosas.forEach(function (c) { if ((!c.ok || q.tipo === 'prender') && Math.abs(c.x - p.x) < 540 && Math.abs(c.y - p.y) < 440) out.push({ x: c.x, y: c.y, draw: cosaDraw(c, q) }); });
    });
    return out;
  }
  function arriba(g, G, cx, cy) {   // 3D: el globo de quien necesita algo
    if (ACH.primera && ACH.primera.active && ACH.primera.active()) return; var t = G.clock || 0;
    S.list.forEach(function (o) { var e = estado(o.q.id); if (e === 'si' || e === 'no' || (e === 'p' && !(listo(o) && o.q.tipo !== 'escolta'))) return; var x = Math.round(o.x - cx), y = Math.round(o.y - cy - 42 + Math.sin(t * 4) * 1.5); g.fillStyle = '#131015'; g.fillRect(x - 5, y - 6, 11, 13); g.fillStyle = e === 'p' ? '#1fe07a' : '#ffc46a'; g.fillRect(x - 4, y - 5, 9, 11); g.fillStyle = '#131015'; if (e === 'p') { g.fillRect(x - 2, y, 2, 2); g.fillRect(x, y + 1, 1, 2); g.fillRect(x + 1, y - 2, 2, 3); } else { g.fillRect(x, y - 3, 1, 5); g.fillRect(x, y + 3, 1, 1); } });
    if (S.song || !S.near || (ACH.touch && ACH.touch.on) || (ACH.dialogo && ACH.dialogo.active()) || (ACH.agrUI && ACH.agrUI.outside && ACH.agrUI.outside())) return;
    var n = S.near.o, l = tr(ACH.armas.prompt()), at = S.near.k === 'canta' ? n.par || n : S.near.k === 'hablar' ? n : G.player; g.save(); g.font = '8px Silkscreen, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; var w = Math.ceil(g.measureText(l).width) + 8, px = Math.round(at.x - cx), py = Math.round(at.y - cy) - 54; g.fillStyle = 'rgba(14,10,16,.88)'; g.fillRect(px - (w >> 1), py - 7, w, 13); g.fillStyle = '#ffe9c0'; g.fillText(l, px, py); g.restore();
  }

  /* ---- enganches ---- */
  function envuelve() {
    var A = ACH.armas; if (!A || typeof A.update !== 'function' || A.update._enc) return; var u = A.update, c = A.context, pr = A.prompt;
    A.update = function (G, dt) {
      var usada = false; try { if (G && G.state === 'playing' && !(ACH.dialogo && ACH.dialogo.active())) usada = step(G, dt); } catch (e) { if (!envuelve.w) { envuelve.w = 1; console.warn('[ACHORADO] encargos', e); } }
      if (!usada) return u.apply(this, arguments); var I = ACH.input, op = I.pressed; I.pressed = function (k) { return k === 'KeyE' || k === 'Space' ? false : op.apply(this, arguments); }; try { return u.apply(this, arguments); } finally { I.pressed = op; }
    };
    for (var k in u) if (Object.prototype.hasOwnProperty.call(u, k) && k.charAt(0) === '_') A.update[k] = u[k]; A.update._enc = true;
    A.context = function () { if (S.song) return { label: 'HABLAR', code: 'KeyE' }; if (S.near) return { label: S.near.l || 'HABLAR', code: 'KeyE' }; return c ? c.apply(this, arguments) : null; };
    A.prompt = function () { if (S.song) return ''; var n = S.near; if (n) return n.k === 'hablar' ? 'E hablar con ' + tr(n.o.q.nombre).toLowerCase().replace(/(^| )(\S)/g, function (m, a, c) { return a + c.toUpperCase(); }) : n.k === 'canta' ? 'E cantarle' : n.l === 'PRENDER' ? 'E prender' : 'E recoger'; return pr ? pr.apply(this, arguments) : ''; };
  }
  var DH = ACH.drawHooks = ACH.drawHooks || { ground: [], ysort: [], air: [], screen: [] }; ['ysort', 'screen'].forEach(function (k) { if (!Array.isArray(DH[k])) DH[k] = []; }); DH.ysort.push(drawables); DH.screen.push(arriba);
  (ACH.levelHooks = ACH.levelHooks || []).push(function () { S.id = null; S.llama = null; S.talk = false; S.song = null; ring(false); });

  /* ---- la lista, en la pausa ---- */
  var over = null;
  function open() {
    var d = enc(), n = 0, h = ''; LIST.forEach(function (q) { var e = d[q.id], v = e === 'si' || e === 'no'; if (e === 'si') n++; h += '<li class="enc-li ' + (e || 'nada') + '"><small>' + tr(q.barrio) + '</small><b>' + (e ? tr(q.titulo) : tr('Alguien necesita una mano')) + '</b><p>' + (v ? tr(e === 'si' ? q.cierre : q.cierreNo || q.cierre) : e === 'p' ? tr(q.apunte) : '') + '</p></li>'; });
    if (!over) { over = document.createElement('div'); over.id = 'encOver'; over.className = 'screen dim lg-over rc-over'; over.setAttribute('data-ui', ''); ['mousedown', 'pointerdown', 'touchstart', 'click', 'wheel'].forEach(function (t) { over.addEventListener(t, function (e) { e.stopPropagation(); if (t === 'click' && e.target.closest('.pz-btn')) close(); }, { passive: true }); }); (document.getElementById('stage') || document.body).appendChild(over); }
    over.innerHTML = '<div class="poster small lg-poster rc-poster"><h2></h2><p class="pz-note"></p><ul class="enc-ul">' + h + '</ul><button type="button" class="pz-btn alt" tabindex="-1"></button></div>'; over.querySelector('h2').textContent = tr('ENCARGOS') + ' ' + n + '/' + LIST.length; over.querySelector('.pz-note').textContent = tr('Lo que te pidió la gente. En el concierto se va a notar quién está.'); over.querySelector('button').textContent = tr('◀ VOLVER'); over.classList.add('on'); return true;
  }
  function isOpen() { return !!(over && over.classList.contains('on')); }
  function close() { if (!isOpen()) return; over.classList.remove('on'); sfx('ui.back'); try { ACH.input.reset(); } catch (e) { /* nada */ } }
  window.addEventListener('keydown', function (e) { if (!isOpen()) return; var c = e.code || e.key; if (/^F\d+$/.test(c)) return; e.preventDefault(); e.stopImmediatePropagation(); var u = over.querySelector('.enc-ul'); if (/^(ArrowDown|KeyS)$/.test(c)) u.scrollTop += 60; else if (/^(ArrowUp|KeyW)$/.test(c)) u.scrollTop -= 60; else if (!e.repeat) close(); }, true);
  function epilogo(d) { return LIST.filter(function (q) { return d[q.id] === 'si' || d[q.id] === 'no'; }).map(function (q) { return [q.nombre, d[q.id] === 'si' ? q.epi[0] : q.epi[1] || q.epi[0], d[q.id] === 'si', q.quien]; }); }
  // los encargos de siempre (Gambetta, Cerro, Costa Verde, Barranco) también cuentan: se leen de las banderas de la partida
  function viejos() { try { var P = ACH.partida, d = enc(); if (!P || !P.flag || !ACH.encargosViejos) return; var c = false; ACH.encargosViejos.forEach(function (v) { if (!d[v[0]] && P.flag(v[1])) { d[v[0]] = 'si'; c = true; } }); if (c) H().save(); } catch (e) { /* nada */ } }
  setInterval(viejos, 3000);
  function listoDoc() { envuelve(); setTimeout(envuelve, 400); if (ACH.pausa && ACH.pausa.addItem && ACH.historia) ACH.pausa.addItem({ id: 'encargos', label: 'ENCARGOS', order: 58, onClick: function () { open(); } }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', listoDoc); else listoDoc();
  ACH.encargos = { LIST: LIST, BY: BY, S: S, here: function () { if (S.id !== hereId()) place(); return S.list; }, estado: estado, freeze: function () { return S.talk && !!(ACH.dialogo && ACH.dialogo.active()); }, cumple: function (id, v) { pon(id, v || 'si'); }, epilogo: epilogo, open: open, close: close, isOpen: isOpen, step: step };
  ACH.debug = ACH.debug || {}; ACH.debug.enc = function (id) { var o = ACH.encargos.here().filter(function (k) { return !id || k.q.id === id; })[0], p = ACH.G.player; if (o) { var s = libre(o.x, o.y + 18, 5); p.x = s.x; p.y = s.y; } return o; };
})();
