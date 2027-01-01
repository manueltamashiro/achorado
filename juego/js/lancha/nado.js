/* ACHORADO — js/lancha/nado.js → ACH.lx.nado (CHORRILLOS.md «Nadar y subirse»): en la lancha se sube y se baja de verdad.
   Se empieza en el agua: hay que nadar hasta la lancha de Don Olaya y subirse (E). Manejando, E frena y Alexander se tira al agua; nadando,
   las cajas que flotan se recogen igual. Al hundir a los jefes, las dos neveras quedan flotando (fase 'neveras'): parar, tirarse, tocarlas
   y volver a la lancha; después hay un destino (fase 'playa', G.meta): la Playa San Isidro.
   G.nado = Alexander en el agua {x, y, a, s, d, v}; null = a bordo. G.p sigue siendo la lancha. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {}, LX = ACH.lx = ACH.lx || {}, A = null, G = null, IM = {}, PX = 0.0889;   // metros por px (kmh usa 0,32)
  function tgt() { return G.nado || G.p; }
  function k(c) { return !!A.K()[c]; }
  function tirarse() {
    var p = G.p, n = { a: p.a, v: 0, t: 0, hitT: 1, hp: G.nadoHp == null ? 100 : G.nadoHp, i: p.i }; n.x = p.x + Math.sin(p.a) * 15; n.y = p.y - Math.cos(p.a) * 15; A.locate(n); G.nado = n; p.v = 0; p.parar = false; p.quieta = true;
    A.splash(n.x, n.y, true); A.sfx('lx.splash', { big: true }); A.motor(false); hint('nado', 'En el agua: W nada, A y D giran, SHIFT más rápido. E junto a la lancha: subir');
  }
  function subir() {
    var n = G.nado; G.nadoHp = Math.max(50, n.hp); G.nado = null; A.sfx('lx.splash'); A.motor(true); G.p.quieta = false; G.p.inv = 1.5;
    if (G.fase === 'subir') { G.fase = null; G.salida = 2.9; G.goShown = false; } else if (G.fase === 'neveras' && G.nev >= 2) { G.fase = 'playa'; G.meta = Math.round(G.p.s + 1500); A.toast('DESTINO: PLAYA SAN ISIDRO'); }
  }
  function cerca() { var n = G.nado, p = G.p; return n && Math.hypot(n.x - p.x, n.y - p.y) < 21; }
  function uso() {
    if (G.state !== 'playing' || !G.p) return null; if (G.nado) return cerca() ? { t: 'E SUBIR A LA LANCHA', go: subir } : null; var p = G.p; if (G.salida > 0 || (G.boss && !G.boss.dead)) return null;
    if (p.parar) return { t: 'FRENANDO…', go: function () { p.parar = false; } }; var nv = nevera(); return { t: 'E TIRARTE AL AGUA', go: function () { if (p.v < 30 && p.z <= 0) tirarse(); else p.parar = true; }, flojo: !(p.v < 60 || (nv && Math.abs(nv.s - p.s) < 200)) };
  }
  function usar() { var u = uso(); if (u) { u.go(); return true; } if (!G.nado && G.boss && !G.boss.dead) A.toast('¡AHORA NO: TE DISPARAN!'); return false; }
  function nevera() { for (var i = 0; i < G.ents.length; i++) if (G.ents[i].k === 'nevera' && !G.ents[i].dead) return G.ents[i]; return null; }
  function paso(dt) {
    var n = G.nado, p = G.p, T = A.TOUCH, D = A.PAD, st = A.clamp((k('KeyD') || k('ArrowRight') || T.right ? 1 : 0) - (k('KeyA') || k('ArrowLeft') || T.left ? 1 : 0) + (D.steer || 0), -1, 1), f = (k('KeyW') || k('ArrowUp') || T.thr || D.thr ? 1 : 0) - (k('KeyS') || k('ArrowDown') || T.brk || D.brk ? 0.5 : 0), r = k('ShiftLeft') || k('ShiftRight') || T.turbo || D.turbo;
    n.t += dt; n.hitT -= dt; n.a -= st * 2.1 * dt; n.v += (f * (r ? 62 : 42) - n.v) * Math.min(1, dt * 4); var x = n.x + Math.cos(n.a) * n.v * dt, y = n.y + Math.sin(n.a) * n.v * dt; if (Math.hypot(x - p.x, y - p.y) < 9) {   // la lancha no se atraviesa: se rodea (chocar de frente no lo deja clavado)
      var ra = Math.atan2(n.y - p.y, n.x - p.x), sg = Math.sin(n.a - ra) >= 0 ? 1 : -1; ra += sg * Math.abs(n.v) * dt / 9; x = p.x + Math.cos(ra) * 9.1; y = p.y + Math.sin(ra) * 9.1;
    } n.x = x; n.y = y; A.locate(n);
    if (n.v > 15 && Math.random() < dt * 12) A.splash(n.x - Math.cos(n.a) * 3, n.y - Math.sin(n.a) * 3, false); p.v = 0; p.bank *= 0.9; p.flash -= dt; p.hitT -= dt; n.hp = Math.min(100, n.hp + dt);
    if (Math.hypot(n.x - p.x, n.y - p.y) > 420) { n.x = p.x - Math.cos(p.a) * 30; n.y = p.y - Math.sin(p.a) * 30; n.a = p.a; A.locate(n); A.toast('LA CORRIENTE TE DEVUELVE A LA LANCHA'); }
    G.ents.forEach(function (e) { if (e.dead) return; var d = Math.hypot(e.s - n.s, e.d - n.d); if (e.k === 'caja' && d < 11) { e.dead = true; A.take(e.item); } else if (e.k === 'nevera' && d < 13) { e.dead = true; G.nev++; A.sfx('loot.pickup'); A.toast(G.nev >= 2 ? '¡LAS DOS NEVERAS! VUELVE A LA LANCHA' : 'UNA NEVERA: FALTA OTRA'); } else if ((e.ai === 'caza' && d < 13) || (e.k === 'barril' && d < 8)) dano(e.k === 'barril' ? 14 : 9); });
    G.eshots.forEach(function (s) { if (!s.hitN && s.t / s.T > 0.94) { s.hitN = true; if (Math.hypot(s.ts - n.s, s.td - n.d) < s.r) dano(s.dmg); } });
  }
  function dano(d) { var n = G.nado; if (n.hitT > 0 || G.god) return; n.hitT = 1; n.hp -= d * A.dmg(); A.sfx('player.hurt'); G.shake = Math.max(G.shake, 3); if (n.hp <= 0) { G.nadoHp = 100; A.die(); } }
  // al hundirse los jefes
  function neveras() { var p = G.p; G.fase = 'neveras'; G.nev = 0; p.hp = p.max; [-34, 30].forEach(function (d, i) { A.spawn('nevera', p.s + 620 + i * 26, d, { ai: 'quieto', v: 0 }); }); A.toast('¡LAS NEVERAS FLOTAN! PÁRATE JUNTO A ELLAS'); hint('nev', 'Frena junto a las neveras y E: tírate al agua y tócalas'); }
  function llega(dt) {
    var p = G.p, v = nevera(), lim = G.fase === 'neveras' && v && !G.nado ? v.s - 14 : G.meta && !G.nado ? G.meta : null; if (lim === null) return; var t = Math.max(0, (lim - p.s) * 1.5); if (p.v > t) p.v = Math.max(t, p.v - 420 * dt);
    if (G.meta && p.s > G.meta - 12) { G.meta = null; G.fase = null; A.outro(); }
  }
  function destino() {
    var q = tgt(), v; if (G.fase === 'subir' || (G.nado && !(G.fase === 'neveras' && nevera()))) return [G.fase === 'subir' ? 'NADA HASTA LA LANCHA' : 'VUELVE A LA LANCHA', Math.hypot(q.x - G.p.x, q.y - G.p.y), G.p.s, G.p.d]; v = nevera(); if (G.fase === 'neveras' && v) return ['RECOGE LAS NEVERAS ' + (G.nev | 0) + '/2', Math.hypot(v.s - q.s, v.d - q.d), v.s, v.d];
    if (G.meta) return ['DESTINO: PLAYA SAN ISIDRO', G.meta - q.s, G.meta, 0]; if (G.boss && !G.boss.dead) return ['HUNDE A LOS PIRATAS', null]; return ['DESTINO: PLAYA SAN ISIDRO', Math.max(0, A.S_BOSS + 2000 - q.s), null];
  }
  var seen = {}; function hint(id, t) { if (seen[id]) return; seen[id] = 1; var el = document.getElementById('lxHint'); if (el) { el.textContent = t; el.classList.add('on'); clearTimeout(hint.t); hint.t = setTimeout(function () { el.classList.remove('on'); }, 7000); } }
  /* ---------------- Dibujo ---------------- */
  function art() {
    function mk(w, h, fn) { var c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); return c; } function R(x, c, a, b, w, h) { x.fillStyle = c; x.fillRect(a, b, w, h); }
    IM.nada = [0, 1, 2, 3].map(function (f) { return mk(34, 24, function (x) { var I = '#131015', S = '#c58a5a', l = f < 2, u = f % 2; R(x, 'rgba(220,240,244,.55)', 3, 20, 28, 2); R(x, I, 10, 12, 14, 10); for (var i = 0; i < 4; i++) R(x, i % 2 ? '#1c2a4a' : '#f2f2f2', 11, 13 + i * 2, 12, 2); R(x, I, 12, 2, 10, 11); R(x, '#2a1c16', 13, 3, 8, 8); R(x, '#2a1c16', 12, 5, 10, 4); R(x, S, 14, 10, 6, 2);
      R(x, I, l ? 4 : 24, u ? 4 : 9, 6, 10); R(x, S, l ? 5 : 25, u ? 5 : 10, 4, 8); R(x, S, l ? 24 : 5, 17, 5, 3); R(x, '#f2f2f2', l ? 3 : 25, 19, 7, 2); R(x, 'rgba(220,240,244,.8)', 6, 21, 22, 1); }); });
    IM.nevera = mk(26, 22, function (x) { var I = '#131015'; R(x, I, 2, 2, 22, 16); R(x, '#e8eef0', 3, 3, 20, 14); R(x, '#c2ccd2', 3, 9, 20, 1); R(x, '#c2ccd2', 19, 3, 4, 14); R(x, '#d8202c', 10, 11, 6, 2); R(x, '#d8202c', 12, 9, 2, 6); R(x, '#8f9aa2', 5, 5, 1, 3); R(x, 'rgba(220,240,244,.75)', 0, 17, 26, 2); R(x, 'rgba(220,240,244,.45)', 3, 19, 20, 2); });
  }
  function dibuja(bill) { var n = G.nado; if (!n || (n.hitT > 0 && n.hitT < 0.9 && (G.t * 16 | 0) % 2)) return; if (!IM.nada) art(); bill(IM.nada[Math.abs(n.v) > 8 ? (n.t * 5 | 0) % 4 : (n.t * 1.2 | 0) % 2 * 2], n.x, n.y, Math.sin(n.t * 2.4) * 0.5 - 0.5, 8); }
  function imagen() { if (!IM.nevera) art(); return IM.nevera; }
  function marca(cx, project) {   // flecha sobre lo que hay que alcanzar
    if (G.state !== 'playing') return; var d = destino(); if (d[2] == null || d[1] == null) return; var b = Math.sin(G.t * 5) * 2, j = project(d[2], d[3], 20), x = j ? A.clamp(j.x, 14, 466) : 14, y = j ? A.clamp(j.y, 50, 220) : 200; x = Math.round(x); y = Math.round(y + b); cx.fillStyle = '#131015'; cx.fillRect(x - 5, y - 9, 11, 6); cx.fillRect(x - 4, y - 4, 9, 3); cx.fillRect(x - 2, y - 2, 5, 3); cx.fillStyle = '#ffe500'; cx.fillRect(x - 4, y - 8, 9, 3); cx.fillRect(x - 3, y - 5, 7, 2); cx.fillRect(x - 1, y - 3, 3, 2);
  }
  var hc = {}; function put(id, t) { if (hc[id] === t) return; hc[id] = t; var e = document.getElementById(id); if (e) { e.textContent = t; e.classList.toggle('on', !!t); } }
  function hud() {
    if (G.state !== 'playing' || !G.p) { put('lxUse', ''); put('lxDest', ''); return; } var u = uso(), d = destino(), m = d[1] == null ? 0 : d[1] * PX; put('lxUse', u && !u.flojo ? A.tr(u.t) : ''); var t = d[0].replace(/ \d\/2$/, ''), q = d[0].slice(t.length); put('lxDest', A.tr(t) + q + (d[1] == null ? '' : ' · ' + (m > 950 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(m) + ' m')));
  }
  function init(api) { A = api; G = api.G; }
  LX.nado = { init: init, tgt: tgt, tirarse: tirarse, subir: subir, uso: uso, usar: usar, paso: paso, neveras: neveras, llega: llega, destino: destino, dibuja: dibuja, imagen: imagen, marca: marca, hud: hud, nevera: nevera,
    empieza: function () { var p = G.p; tirarse(); G.fase = 'subir'; var n = G.nado; n.x = p.x - Math.cos(p.a) * 78 + Math.sin(p.a) * 20; n.y = p.y - Math.sin(p.a) * 78 - Math.cos(p.a) * 20; n.a = p.a; A.locate(n); } };
})();
