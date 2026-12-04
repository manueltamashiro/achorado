/* ACHORADO — js/pueblolibre/perros.js: los PERROS COMPAÑEROS (PUEBLOLIBRE.md §6.1). Lo nuevo de Pueblo Libre.
   - En cada subnivel hay un perro perdido: MACHU (perro sin pelo del Perú, el «calato») en el Jr. San Martín y CHASKI (chusco marrón) en el
     pasadizo de las juguerías del mercado. Asustado: gime y no se deja tocar.
   - Se gana su confianza: con E al lado, si llevas un HUESITO (o un sánguche, lomo saltado, anticucho…) se lo das; o defendiéndolo: si tumbas
     3 zombies cerca de él, te sigue solo.
   - Ya adoptado te sigue (si se queda atrás o atrapado, aparece a tu lado), LADRA cuando un zombie viene por ti (y lo marca), MUERDE al que te
     ataca (lo frena 1,5 s), y de vez en cuando ESCARBA y te trae algo (sencillo, un huesito, curitas).
   - Vida 40. Si se le acaba, huye y se esconde: vuelve al rato (o en el siguiente punto de control). USAR un huesito lo cura; el COLLAR CON
     PLACA (mesa/recetario) le baja el daño.
   - Solo uno te acompaña: si adoptas otro, el primero se va a descansar a tu cuarto. Viaja entre páginas en carryState().perro.
   API: ACH.pl.perros = { state(), adopt(id), feed(itemId), hint(id), restore(o), carry() }   Debug: ACH.debug.pl.perros */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var PL = ACH.pl = ACH.jm = ACH.jm || {}; PL.systems = PL.systems || [];
  if (!PL.register) PL.register = function (s) { if (PL.systems.indexOf(s) < 0) PL.systems.push(s); return s; };
  var SUB = (+window.ACH_PL_SUB === 2) ? 2 : 1;
  var K = '#1c1a22';
  var INFO = {
    machu: { name: 'MACHU', calato: true, body: '#7a6a6a', dark: '#5a4a4a', place: SUB === 1 ? 'machu' : null },
    chaski: { name: 'CHASKI', calato: false, body: '#9a6438', dark: '#6a4024', place: SUB === 2 ? 'chaski' : null }
  };
  var COMIDA = ['huesito', 'sangucheChicharron', 'lomoSaltado', 'anticucho', 'panChicharron', 'polloFrito'];
  var D = { cur: null, owned: [], hp: 40, hpMax: 40, collar: false, x: 0, y: 0, vx: 0, vy: 0, face: 1, t: 0, state: 'off', hideT: 0, stuckT: 0, barkCD: 0, biteCD: 0, digT: 30, sayT: 0, anim: 0 };
  var stray = null, restored = null, defend = 0, near = false;

  function W() { return ACH.world || {}; }
  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
  function sfx(n, d) { if (PL.sfx) PL.sfx(n, d); }
  function toast(t) { if (PL.toast) PL.toast(t); }
  function ftext(x, y, s, c) { if (ACH.fx && typeof ACH.fx.text === 'function') { try { ACH.fx.text(x, y, s, c); } catch (e) { /* nada */ } } }
  function inv() { return ACH.inv; }
  function has(id) { var I = inv(); try { return I && I.count ? I.count(id) > 0 : false; } catch (e) { return false; } }
  function take(id) { var I = inv(); try { return !!(I && I.take && I.take(id, 1)); } catch (e) { return false; } }
  function free(x, y) { var w = W(); return !(w.collideCircle && w.collideCircle(x, y, 4)); }
  function diario(id, t, s) { try { if (ACH.objetivo && ACH.objetivo.diario) ACH.objetivo.diario(id, t, s); } catch (e) { /* nada */ } }

  /* ---------------- dibujo del perro (16×12, horneado por raza y cuadro) ---------------- */
  var CACHE = {};
  function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return c; }
  function R(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function sprite(id, f, sit) {
    var k = id + f + (sit ? 's' : ''); if (CACHE[k]) return CACHE[k];
    var I = INFO[id], c = mk(20, 15), g = c.getContext('2d'), b = I.body, dk = I.dark, s = f % 2;
    if (sit) { R(g, 3, 6, 10, 6, K); R(g, 4, 7, 8, 4, b); R(g, 4, 11, 3, 3, K); R(g, 5, 11, 1, 2, dk); R(g, 10, 11, 3, 3, K); R(g, 11, 11, 1, 2, dk); R(g, 1, 8 + s, 3, 2, dk); }
    else {
      R(g, 3, 6, 11, 6, K); R(g, 4, 7, 9, 4, b);                                              // lomo
      R(g, 4 + s, 11, 2, 3, K); R(g, 11 - s, 11, 2, 3, K); R(g, 7 - s, 11, 2, 3, dk); R(g, 9 + s, 11, 2, 3, dk);   // patas
      R(g, 0, 6 - s, 4, 2, K); R(g, 1, 6 - s, 2, 1, dk);                                       // cola
    }
    R(g, 12, 2, 7, 7, K); R(g, 13, 3, 5, 5, b); R(g, 18, 5, 2, 2, K);                         // cabeza y hocico
    R(g, 13, 0, 2, 3, K); R(g, 16, 0, 2, 3, K); R(g, 13, 1, 1, 2, dk); R(g, 16, 1, 1, 2, dk); // orejas paradas
    R(g, 16, 4, 1, 1, '#f3efe2');
    if (I.calato) { R(g, 13, 2, 3, 1, '#e8e0d0'); R(g, 6, 8, 2, 1, '#9a8a86'); R(g, 9, 7, 2, 1, '#6a5a5a'); }   // el copete y la piel manchada
    else { R(g, 6, 7, 4, 1, '#b07848'); }
    c.ax = 9; c.ay = 14;
    return (CACHE[k] = c);
  }

  /* ---------------- primera persona: el perro en 3D (cuerpos3d.js, kind 'perro') ----------------
     Machu: perro sin pelo, piel gris rosada con manchas y su copete blanco; Chaski: chusco marrón de pecho claro. Orejas paradas. */
  var C3P = {
    machu: { L: 12, H: 9, body: ['#3a2e2e', '#5a4a4a', '#7a6a6a', '#9a8a86'], belly: '#9a8a86', ear: '#5a4a4a', spots: '#6a5a5a', nose: '#2a1a1a', earsUp: true, tailC: '#6a5a5a', seed: 41 },
    chaski: { L: 12, H: 9, body: ['#4a2a14', '#6a4024', '#9a6438', '#b07848'], belly: '#c89060', ear: '#6a4024', nose: '#2a1a1a', earsUp: true, seed: 43 }
  };
  function c3perro(id, ent, anim, face) {
    return { kind: 'perro', key: 'pl:perro:' + id, ent: ent, look: C3P[id], anim: anim, yaw: face < 0 ? Math.PI : 0 };
  }

  /* ---------------- adopción ---------------- */
  function placeStray() {
    stray = null;
    var P = W().places || {};
    for (var id in INFO) {
      var I = INFO[id]; if (!I.place || !P[I.place]) continue;
      if (D.owned.indexOf(id) >= 0) continue;
      stray = { id: id, x: P[I.place].x, y: P[I.place].y, hx: P[I.place].x, hy: P[I.place].y, t: 0, face: -1, whine: 2 };
    }
  }
  function adopt(id, how) {
    var prev = D.cur;
    if (D.owned.indexOf(id) < 0) D.owned.push(id);
    D.cur = id; D.hp = D.hpMax; D.state = 'sigue'; D.hideT = 0;
    if (stray && stray.id === id) { D.x = stray.x; D.y = stray.y; stray = null; }
    else { var p = ACH.G && ACH.G.player; if (p) { D.x = p.x - 18; D.y = p.y + 4; } }
    sfx('dog.bark', { x: D.x, y: D.y });
    var n = INFO[id].name;
    toast('¡' + n + ' ahora te acompaña!' + (how ? ' ' + how : ''));
    if (prev && prev !== id) setTimeout(function () { toast(INFO[prev].name + ' se fue a descansar a tu cuarto.'); }, 1400);
    diario('pl-perro-' + id, n + ', PERRO COMPAÑERO', id === 'machu'
      ? 'Machu, un perro sin pelo del Perú (un «calato»), se vino conmigo desde el Jr. San Martín. Ladra cuando viene un zombie y muerde al que me ataca.'
      : 'Chaski, el perro del Mercado de Pueblo Libre, se vino conmigo. Ladra cuando viene un zombie y muerde al que me ataca.');
    try { if (ACH.hab && ACH.hab.addXP) ACH.hab.addXP(15, true); } catch (e) { /* nada */ }
    return true;
  }
  function tryFeedStray() {
    if (!stray) return false;
    for (var i = 0; i < COMIDA.length; i++) if (has(COMIDA[i]) && take(COMIDA[i])) { ftext(stray.x, stray.y - 20, '♥', '#ff2e88'); return adopt(stray.id, 'Le diste de comer.'); }
    toast(INFO[stray.id].name + ' tiene hambre y está asustado. Un HUESITO lo convence (lo venden en la taberna y en la juguería).');
    stray.whine = 0.6; sfx('dog.whine', { x: stray.x, y: stray.y });
    return false;
  }
  function feed(itemId) {
    var p = ACH.G && ACH.G.player;
    if (stray && p && dist(p.x, p.y, stray.x, stray.y) < 40) { if (take(itemId)) { ftext(stray.x, stray.y - 20, '♥', '#ff2e88'); return adopt(stray.id, 'Le diste un huesito.'); } return false; }
    if (D.cur && D.state === 'sigue') {
      if (D.hp >= D.hpMax) { toast(INFO[D.cur].name + ' está lleno. Guárdalo para después.'); return false; }
      if (!take(itemId)) return false;
      D.hp = Math.min(D.hpMax, D.hp + 20); ftext(D.x, D.y - 18, '+20 ♥', '#ff2e88'); sfx('item.eat', { x: D.x, y: D.y }); return true;
    }
    return false;
  }

  /* ---------------- comportamiento ---------------- */
  function follow(G, dt) {
    var p = G.player, w = W(), d = dist(D.x, D.y, p.x, p.y);
    if (d > 260) { warp(p); return; }
    var want = d > 30 ? Math.min(1, (d - 24) / 30) : 0, sp = (p.running ? 140 : 96) * want;
    if (sp > 1) {
      var ux = (p.x - 14 * (p.x > D.x ? 1 : -1) - D.x), uy = (p.y + 6 - D.y), m = Math.sqrt(ux * ux + uy * uy) || 1;
      var ox = D.x, oy = D.y;
      w.moveCircle(D, ux / m * sp * dt, uy / m * sp * dt, 4);
      if (Math.abs(D.x - ox) + Math.abs(D.y - oy) < sp * dt * 0.3) { D.stuckT += dt; if (D.stuckT > 1.4) { warp(p); D.stuckT = 0; } } else D.stuckT = 0;
      D.face = ux < 0 ? -1 : 1; D.anim += dt * 10;
    }
  }
  function warp(p) {   // aparece a tu lado (fuera de la vista, si se puede)
    var tries = [[-18, 6], [18, 6], [0, 14], [-12, -8], [12, -8]];
    for (var i = 0; i < tries.length; i++) { var x = p.x + tries[i][0], y = p.y + tries[i][1]; if (free(x, y)) { D.x = x; D.y = y; return; } }
    D.x = p.x; D.y = p.y;
  }
  var marks = [];
  function guard(G, dt) {
    var p = G.player, Z = G.zombies || [], i, z, best = null, bd = 1e9;
    if (D.barkCD > 0) D.barkCD -= dt; if (D.biteCD > 0) D.biteCD -= dt;
    // ladra: un zombie viene por ti
    if (D.barkCD <= 0) {
      for (i = 0; i < Z.length; i++) { z = Z[i]; if (z.state === 'muerto' || (z.state !== 'perseguir' && z.state !== 'investigar')) continue; var dz = dist(z.x, z.y, p.x, p.y); if (dz < 130 && dz < bd) { bd = dz; best = z; } }
      if (best) { D.barkCD = 4.5; sfx('dog.bark', { x: D.x, y: D.y }); marks.push({ z: best, t: 2.2 }); ftext(D.x, D.y - 18, '¡GUAU!', '#ffe500'); }
    }
    // muerde: el que te está atacando
    if (D.biteCD <= 0) {
      best = null; bd = 1e9;
      for (i = 0; i < Z.length; i++) { z = Z[i]; if (z.state !== 'atacar' && !(z.state === 'perseguir' && dist(z.x, z.y, p.x, p.y) < 26)) continue; var d2 = dist(z.x, z.y, D.x, D.y); if (d2 < 90 && d2 < bd) { bd = d2; best = z; } }
      if (best) { D.state = 'muerde'; D.target = best; D.biteT = 1.2; }
    }
  }
  function bite(G, dt) {
    var z = D.target, w = W();
    D.biteT -= dt;
    if (!z || z.state === 'muerto' || D.biteT <= 0) { D.state = 'sigue'; D.target = null; D.biteCD = 2; return; }
    var d = dist(D.x, D.y, z.x, z.y);
    if (d > 10) { w.moveCircle(D, (z.x - D.x) / d * 150 * dt, (z.y - D.y) / d * 150 * dt, 4); D.face = z.x < D.x ? -1 : 1; D.anim += dt * 14; return; }
    // ¡ñac!
    var E = ACH.ent;
    try { if (E && E.hitZombie) E.hitZombie(G, z, (z.x - D.x) / (d || 1), (z.y - D.y) / (d || 1), { dmg: 0.5, src: 'perro', from: { x: D.x, y: D.y } }); } catch (e) { /* nada */ }
    if (z.state !== 'muerto') { z.state = 'golpeado'; z.stunT = 1.5; z.hurtT = Math.max(z.hurtT || 0, 0.2); }
    ftext(z.x, z.y - 30, '¡ÑAC!', '#ff2e88'); sfx('dog.bark', { x: D.x, y: D.y });
    if (Math.random() < 0.35) hurt(8 * (D.collar ? 0.8 : 1));
    D.state = 'sigue'; D.target = null; D.biteCD = 3.2;
  }
  function hurt(n) {
    D.hp -= n; ftext(D.x, D.y - 16, '-' + Math.round(n), '#ff4a4a'); sfx('dog.whine', { x: D.x, y: D.y });
    if (D.hp <= 0) { D.hp = 0; D.state = 'escondido'; D.hideT = 30; toast(INFO[D.cur].name + ' se asustó y se escondió. Volverá en un rato.'); }
  }
  function dig(G, dt) {
    D.digT -= dt; if (D.digT > 0) return;
    D.digT = 40 + Math.random() * 25;
    var r = Math.random(), it = r < 0.55 ? { id: 'sencillo', n: 2 + Math.floor(Math.random() * 3) } : r < 0.8 ? { id: 'huesito', n: 1 } : { id: 'curitas', n: 1 };
    try { if (ACH.inv && ACH.inv.drop) ACH.inv.drop(D.x, D.y + 4, [it], false); } catch (e) { /* nada */ }
    ftext(D.x, D.y - 18, '¡ENCONTRÓ ALGO!', '#3ad6ff'); sfx('dog.bark', { x: D.x, y: D.y });
  }

  /* ---------------- E con el perro perdido (antes que las armas) ---------------- */
  function wrapArmas() {
    var A = ACH.armas; if (!A || typeof A.update !== 'function' || A.update._plPerro) return;
    var origU = A.update, origC = A.context;
    A.update = function (G, dt) {
      var In = ACH.input;
      try {
        if (G && G.state === 'playing' && stray && G.player && In && typeof In.pressed === 'function') {
          near = dist(G.player.x, G.player.y, stray.x, stray.y) < 28;
          if (near && In.pressed('KeyE')) { tryFeedStray(); var op = In.pressed; In.pressed = function (c) { return c === 'KeyE' ? false : op.apply(this, arguments); }; try { return origU.apply(this, arguments); } finally { In.pressed = op; } }
        } else near = false;
      } catch (e) { /* nada */ }
      return origU.apply(this, arguments);
    };
    for (var k in origU) if (Object.prototype.hasOwnProperty.call(origU, k) && k.charAt(0) === '_') A.update[k] = origU[k];
    A.update._plPerro = true;
    if (typeof origC === 'function') A.context = function () { if (near && stray) return { label: 'DAR DE COMER', code: 'KeyE' }; return origC.apply(this, arguments); };
  }
  /* ---------------- carryState().perro ---------------- */
  function wrapCarry() {
    var GM = ACH.game; if (!GM || typeof GM.carryState !== 'function' || GM.carryState._pl) return;
    var o = GM.carryState;
    GM.carryState = function () { var k = o.apply(this, arguments); if (k && D.cur) k.perro = carry(); return k; };
    GM.carryState._pl = true;
  }
  function carry() { return D.cur ? { cur: D.cur, owned: D.owned.slice(), hp: Math.max(10, Math.round(D.hp)), collar: !!D.collar } : null; }

  /* ---------------- sistema ---------------- */
  var killsSeen = {};
  PL.register({
    name: 'perros',
    reset: function (G) {
      wrapArmas(); wrapCarry(); marks.length = 0; defend = 0; killsSeen = {};
      var cont = !!PL.continuando;
      if (restored) { D.cur = restored.cur; D.owned = (restored.owned || [restored.cur]).slice(); D.hp = restored.hp || D.hpMax; D.collar = !!restored.collar; restored = null; }
      else if (!cont) { D.cur = null; D.owned = []; D.hp = D.hpMax; D.collar = false; }
      D.state = D.cur ? 'sigue' : 'off'; D.hideT = 0; D.digT = 30;
      if (D.cur && G && G.player) warp(G.player);
      placeStray();
    },
    onRespawn: function (G) { if (D.cur) { D.state = 'sigue'; D.hp = Math.max(D.hp, D.hpMax * 0.5); warp(G.player); } },
    update: function (G, dt) {
      if (!G.player) return;
      D.t += dt;
      if (stray) {
        stray.t += dt; stray.whine -= dt;
        if (stray.whine <= 0) { stray.whine = 5 + Math.random() * 4; if (dist(stray.x, stray.y, G.player.x, G.player.y) < 160) sfx('dog.whine', { x: stray.x, y: stray.y }); }
        stray.face = G.player.x < stray.x ? -1 : 1;
        // defenderlo: 3 zombies tumbados cerca de él
        (G.zombies || []).forEach(function (z, i) { if (z.state === 'muerto' && !z._plDog && dist(z.x, z.y, stray.x, stray.y) < 90) { z._plDog = true; defend++; } });
        if (defend >= 3 && stray) { adopt(stray.id, 'Lo defendiste de los zombies.'); defend = 0; }
      }
      if (!D.cur) return;
      if (D.state === 'escondido') { D.hideT -= dt; if (D.hideT <= 0) { D.state = 'sigue'; D.hp = D.hpMax * 0.6; warp(G.player); toast(INFO[D.cur].name + ' volvió, moviendo la cola.'); } return; }
      if (G.player.hp <= 0) return;
      if (D.state === 'muerde') bite(G, dt); else { follow(G, dt); guard(G, dt); dig(G, dt); }
      for (var i = marks.length - 1; i >= 0; i--) { marks[i].t -= dt; if (marks[i].t <= 0 || marks[i].z.state === 'muerto') marks.splice(i, 1); }
    },
    drawables: function (G, out) {
      if (stray) out.push({ y: stray.y, x: stray.x, m3d: c3perro(stray.id, stray, 'sit', stray.face), draw: function (g, cx, cy) {
        var s = sprite(stray.id, 0, true), x = Math.round(stray.x - cx), y = Math.round(stray.y - cy) + (Math.floor(stray.t * 6) % 2 && stray.whine > 4 ? 1 : 0);
        g.fillStyle = 'rgba(20,12,24,.3)'; g.fillRect(x - 7, y, 14, 2);
        g.save(); g.translate(x, y); if (stray.face < 0) g.scale(-1, 1); g.drawImage(s, -s.ax, -s.ay); g.restore();
      } });
      if (!D.cur || D.state === 'escondido' || D.state === 'off') return;
      var quieto = D.state !== 'muerde' && dist(D.x, D.y, G.player.x, G.player.y) <= 32;
      out.push({ y: D.y, x: D.x, m3d: c3perro(D.cur, D, D.state === 'muerde' ? 'bark' : quieto ? 'sit' : '', D.face), draw: function (g, cx, cy) {
        var moving = D.state === 'muerde' || dist(D.x, D.y, G.player.x, G.player.y) > 32, s = sprite(D.cur, Math.floor(D.anim) % 2, !moving), x = Math.round(D.x - cx), y = Math.round(D.y - cy);
        g.fillStyle = 'rgba(20,12,24,.3)'; g.fillRect(x - 7, y, 14, 2);
        g.save(); g.translate(x, y); if (D.face < 0) g.scale(-1, 1); g.drawImage(s, -s.ax, -s.ay); g.restore();
        if (D.collar) { g.fillStyle = '#c8402c'; g.fillRect(x + (D.face < 0 ? -6 : 3), y - 9, 3, 1); }
      } });
    },
    drawTop: function (g, G, cx, cy) {
      var t = D.t;
      marks.forEach(function (m) { var x = Math.round(m.z.x - cx), y = Math.round(m.z.y - cy) - 40 - Math.round(Math.sin(t * 8) * 1.5); g.fillStyle = '#131015'; g.fillRect(x - 3, y - 6, 7, 10); g.fillStyle = '#ff2e3a'; g.fillRect(x - 2, y - 5, 5, 8); g.fillStyle = '#ffffff'; g.fillRect(x, y - 4, 1, 4); g.fillRect(x, y + 1, 1, 1); });
      if (stray) {   // el corazoncito roto sobre el perro perdido y el aviso
        var x = Math.round(stray.x - cx), y = Math.round(stray.y - cy) - 24;
        g.fillStyle = '#131015'; g.fillRect(x - 4, y - 4, 9, 8); g.fillStyle = '#8a8a92'; g.fillRect(x - 3, y - 3, 3, 3); g.fillRect(x + 1, y - 3, 3, 3); g.fillRect(x - 2, y, 5, 2); g.fillRect(x, y + 2, 1, 1);
        if (near && !(ACH.touch && ACH.touch.on)) { g.font = '8px Silkscreen, monospace'; g.textAlign = 'center'; g.fillStyle = '#131015'; g.fillText('E dar de comer a ' + INFO[stray.id].name.toLowerCase(), x + 1, y - 9); g.fillStyle = '#ffe500'; g.fillText('E dar de comer a ' + INFO[stray.id].name.toLowerCase(), x, y - 10); g.textAlign = 'start'; }
      }
      if (D.cur && D.state === 'sigue' && D.hp < D.hpMax) {   // la vida del perro, chiquita
        var bx = Math.round(D.x - cx) - 8, by = Math.round(D.y - cy) - 20;
        g.fillStyle = '#131015'; g.fillRect(bx, by, 16, 3); g.fillStyle = '#ff2e88'; g.fillRect(bx + 1, by + 1, Math.round(14 * D.hp / D.hpMax), 1);
      }
    }
  });

  PL.perros = {
    state: function () { return { cur: D.cur, owned: D.owned.slice(), hp: Math.round(D.hp), state: D.state, collar: D.collar, x: Math.round(D.x), y: Math.round(D.y), stray: stray ? stray.id : null }; },
    adopt: function (id) { return INFO[id] ? adopt(id) : false; },
    feed: feed,
    collar: function () { if (!D.cur) { toast('Primero necesitas un perro, causa.'); return false; } if (D.collar) { toast(INFO[D.cur].name + ' ya tiene su collar.'); return false; } D.collar = true; toast(INFO[D.cur].name + ' estrena collar con placa: −20 % de daño.'); return true; },
    hint: function (id) { if (stray && stray.id === id) toast('Busca a ' + INFO[id].name + ' en el pasadizo de las juguerías. Un huesito y es tuyo.'); },
    restore: function (o) { if (o && INFO[o.cur]) restored = o; },
    carry: carry,
    has: function () { return !!D.cur; }, name: function () { return D.cur ? INFO[D.cur].name : null; }
  };
  ACH.debug = ACH.debug || {};
  var DB = ACH.debug.pl = ACH.debug.pl || {};
  DB.perros = { state: PL.perros.state, adopt: PL.perros.adopt, hurt: function (n) { hurt(+n || 10); return PL.perros.state(); }, dig: function () { D.digT = 0; return 'ok'; } };
})();
