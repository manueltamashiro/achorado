/* ACHORADO — js/pueblolibre/extras.js: lo demás que es nuevo en Pueblo Libre (PUEBLOLIBRE.md §6.2–§6.4).
   - BARRICAS QUE RUEDAN (sub 1): un guitarrazo a una barrica (pl_barrica) la echa a rodar en línea recta hasta chocar; tumba a los zombies
     del camino (daño 2; tres o más = «¡CHUZA!») y le pega al jefe. Las botijas ya se rompían (mundo.js).
   - ESCONDERSE ENTRE LOS PUESTOS (sub 2, en el mercado): quieto 1 s en un pasadizo, pegado a un puesto, sin un zombie encima → «ESCONDIDO»:
     los zombies te pierden (p.invisT, el mismo mecanismo de la invisibilidad). Moverte, pegar o correr te descubre.
   - LA PERSECUCIÓN (sub 2): la primera vez que llegas a la Calle Loreto, un camión deja dos filas de reclutas en la calle. «¡Métete al mercado!»
   - RECETAS NUEVAS (recetario L, sin mesa): BOTELLA DE HUMO (pisco + trapo: nube que aturde 3,5 s y te esconde), ALCOHOL PARA CURAR
     (pisco + curitas: +25 vida), COLLAR CON PLACA (chatarra + jebe: tu perro recibe −20 % de daño).
   - Sonidos: 'pl.*' se mandan a sonidos que ya existen. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var PL = ACH.pl = ACH.jm = ACH.jm || {}; PL.systems = PL.systems || [];
  if (!PL.register) PL.register = function (s) { if (PL.systems.indexOf(s) < 0) PL.systems.push(s); return s; };
  var SUB = (+window.ACH_PL_SUB === 2) ? 2 : 1, T = 16;
  function W() { return ACH.world || {}; }
  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
  function wrapA(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
  function toast(t) { if (PL.toast) PL.toast(t); }
  function ftext(x, y, s, c) { if (ACH.fx && typeof ACH.fx.text === 'function') { try { ACH.fx.text(x, y, s, c); } catch (e) { /* nada */ } } }

  /* ---------------- sonidos: alias a los que ya existen ---------------- */
  var ALIAS = { 'pl.grito': 'zombie.lunge', 'pl.sorpresa': 'zombie.lunge', 'pl.rueda': 'prop.break.cart', 'pl.humo': 'prop.break.cart' };
  var oSfx = PL.sfx;
  PL.sfx = function (n, d) { return oSfx ? oSfx(ALIAS[n] || n, d) : undefined; };

  /* ================= BARRICAS QUE RUEDAN ================= */
  var rollers = [];
  function kick(G, sw) {
    var w = W(), P = w.props || [], best = -1, bd = 1e9;
    for (var i = 0; i < P.length; i++) {
      var p = P[i]; if (p.k !== 'pl_barrica') continue;
      var d = dist(sw.x, sw.y, p.x, p.y - 6); if (d > (sw.range || 24) + 14 || d > bd) continue;
      var ang = Math.abs(wrapA(Math.atan2(p.y - 6 - sw.y, p.x - sw.x) - (sw.ang || 0)));
      if (d > 12 && ang > (sw.arc || Math.PI / 2) / 2 + 0.5) continue;
      best = i; bd = d;
    }
    if (best < 0) return 0;
    var pr = P.splice(best, 1)[0], a = Math.atan2(pr.y - 6 - G.player.y, pr.x - G.player.x);
    rollers.push({ x: pr.x, y: pr.y, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, t: 0, hit: {}, n: 0, pr: pr });
    PL.sfx('pl.rueda', { x: pr.x, y: pr.y }); ftext(pr.x, pr.y - 26, '¡RUEDA!', '#ffe500');
    return 0;   // el golpe sigue su curso (puede pegarle a un zombie también)
  }
  function updateRollers(G, dt) {
    var w = W(), E = ACH.ent;
    for (var i = rollers.length - 1; i >= 0; i--) {
      var r = rollers[i]; r.t += dt;
      var blocked = w.moveCircle(r, r.vx * dt, r.vy * dt, 7);
      (G.zombies || []).forEach(function (z, k) {
        if (z.state === 'muerto' || r.hit[k] || dist(z.x, z.y, r.x, r.y) > 14) return;
        r.hit[k] = true; r.n++;
        try { if (E && E.hitZombie) E.hitZombie(G, z, r.vx / 170, r.vy / 170, { dmg: 2, src: 'barrica', from: { x: r.x - r.vx * 0.1, y: r.y - r.vy * 0.1 } }); } catch (e) { /* nada */ }
        if (r.n === 3) { ftext(r.x, r.y - 30, '¡CHUZA!', '#ff2e88'); try { if (ACH.hab && ACH.hab.addXP) ACH.hab.addXP(10, true); } catch (e2) { /* nada */ } }
      });
      try { var N = ACH.nivel; if (N && N.onProjectile && !r.boss) { if (N.onProjectile(G, { x: r.x, y: r.y - 8, dmg: 3, kind: 'barrica', r: 10 })) r.boss = true; } } catch (e3) { /* nada */ }
      if (blocked || r.t > 3) {
        // se parte contra el muro: tablas para la mochila
        rollers.splice(i, 1); PL.sfx('pl.rueda', { x: r.x, y: r.y });
        try { if (ACH.inv && ACH.inv.drop) ACH.inv.drop(r.x, r.y, [{ id: 'tablas', n: 1 }], false); } catch (e4) { /* nada */ }
        for (var q = 0; q < 6; q++) splint.push({ x: r.x, y: r.y - 6, vx: (Math.random() - .5) * 90, vy: -40 - Math.random() * 50, t: 0 });
      }
    }
    for (var j = splint.length - 1; j >= 0; j--) { var s = splint[j]; s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 220 * dt; if (s.t > .6) splint.splice(j, 1); }
  }
  var splint = [];

  /* ================= ESCONDERSE ENTRE LOS PUESTOS ================= */
  var HIDE = { t: 0, on: false, lx: 0, ly: 0 };
  function nextToStall(x, y) {
    var w = W(), c = Math.floor(x / T), r = Math.floor(y / T), L = w.LOTS || [];
    function stall(cc, rr) { var li = w.lotAt && w.lotAt[rr] ? w.lotAt[rr][cc] : -1; return li >= 0 && L[li] && L[li].arch === 'jm_puestos'; }
    return stall(c, r - 1) || stall(c, r + 1) || stall(c - 1, r) || stall(c + 1, r);
  }
  function updateHide(G, dt) {
    var p = G.player, w = W(); if (!p || SUB !== 2) return;
    var moved = Math.abs(p.x - HIDE.lx) + Math.abs(p.y - HIDE.ly) > 0.3; HIDE.lx = p.x; HIDE.ly = p.y;
    var inMarket = w.tramoAt && w.tramoAt(p.x, p.y) === 'mercado';
    var close = (G.zombies || []).some(function (z) { return z.state !== 'muerto' && dist(z.x, z.y, p.x, p.y) < 34; });
    var ok = inMarket && !moved && !close && !p.running && p.hp > 0 && nextToStall(p.x, p.y) && !(p.attackT > 0);
    if (!ok) { if (HIDE.on) { HIDE.on = false; if (moved) toast('Saliste del escondite.'); } HIDE.t = 0; return; }
    HIDE.t += dt;
    if (HIDE.t > 1 && !HIDE.on) { HIDE.on = true; toast('ESCONDIDO entre la mercadería. Los zombies te pierden.'); }
    if (HIDE.on) p.invisT = Math.max(p.invisT || 0, 0.15);
  }

  /* ================= LA PERSECUCIÓN EN LA CALLE LORETO ================= */
  var chased = false;
  function updateChase(G) {
    if (SUB !== 2 || chased || !G.player) return;
    var w = W(), t = w.tramoAt ? w.tramoAt(G.player.x, G.player.y) : null;
    if (t !== 'loreto') return;
    chased = true;
    var Z = PL.zombis; if (!Z || !Z.spawn) return;
    [[101.5, 4], [101.5, 50]].forEach(function (q, f) {
      for (var j = 0; j < 4; j++) {
        var z = Z.spawn('pl_recluta', q[0] * T + (j % 2 ? 10 : -10), (q[1] + (f ? 1 : -1) * j * 1.3) * T);
        if (z) { z.plFila = 900 + f; z.plN = j; z.state = 'perseguir'; z.lastX = G.player.x; z.lastY = G.player.y; }
      }
    });
    PL.sfx('boss.intro', { x: G.player.x, y: G.player.y });
    toast('¡Un camión del cuartel soltó a sus reclutas! ¡Métete al mercado y escóndete entre los puestos!');
    if (ACH.fx && ACH.fx.shake) { try { ACH.fx.shake(3, 0.3); } catch (e) { /* nada */ } }
  }

  /* ================= RECETAS Y OBJETOS NUEVOS ================= */
  var ITEMS = {
    botellaHumo: { name: 'BOTELLA DE HUMO', unit: 'botella de humo', plural: 'botellas de humo', stack: 3, fx: 'ATURDE 3,5 S · TE ESCONDE', tint: '#8a8a92',
      desc: 'Pisco y un trapo, sin fuego: se revienta a tus pies y la nube aturde a los zombies de alrededor (y te pierden de vista).', use: { fn: function (id, p) { return humo(id, p); } } },
    alcoholCurar: { name: 'ALCOHOL PARA CURAR', unit: 'alcohol para curar', plural: 'alcoholes para curar', stack: 3, fx: '+25 VIDA', tint: '#f3efe2',
      desc: 'Pisco puro y curitas: arde, pero cierra las heridas.', use: { fn: function (id, p) { return cura(id, p); } } },
    collarPerro: { name: 'COLLAR CON PLACA', unit: 'collar con placa', plural: 'collares con placa', stack: 2, fx: 'TU PERRO: −20 % DAÑO', tint: '#c8402c',
      desc: 'Jebe y una placa de chatarra con su nombre rayado. Para tu perro compañero.', use: { fn: function (id) { var D = PL.perros; if (D && D.collar && D.collar()) { ACH.inv.take(id, 1); return true; } return false; } } }
  };
  var RECS = [
    { id: 'botellaHumo', name: 'BOTELLA DE HUMO', out: { id: 'botellaHumo', n: 1 }, need: [['botellaPisco', 1], ['trapo', 1]], desc: 'Nube que aturde a los zombies y te esconde. (Pueblo Libre)' },
    { id: 'alcoholCurar', name: 'ALCOHOL PARA CURAR', out: { id: 'alcoholCurar', n: 1 }, need: [['botellaPisco', 1], ['curitas', 1]], desc: '+25 de vida. (Pueblo Libre)' },
    { id: 'collarPerro', name: 'COLLAR CON PLACA', out: { id: 'collarPerro', n: 1 }, need: [['chatarra', 1], ['jebe', 1]], desc: 'Tu perro compañero recibe menos daño. (Pueblo Libre)' }
  ];
  function humo(id, p) {
    var I = ACH.inv, G = ACH.G; if (!I || !I.take(id, 1) || !G) return false;
    clouds.push({ x: p.x, y: p.y, t: 0 });
    (G.zombies || []).forEach(function (z) { if (z.state !== 'muerto' && dist(z.x, z.y, p.x, p.y) < 80) { z.state = 'golpeado'; z.stunT = 3.5; } });
    p.invisT = Math.max(p.invisT || 0, 2.5);
    PL.sfx('pl.humo', { x: p.x, y: p.y }); toast('¡PUF! Nube de humo.');
    return true;
  }
  function cura(id, p) {
    var C = (ACH.ent && ACH.ent.CFG) || {}, I = ACH.inv;
    if (p.hp >= (C.hpMax || 100)) { toast('Estás al cien, causa. Guárdalo.'); return false; }
    if (!I || !I.take(id, 1)) return false;
    p.hp = Math.min(C.hpMax || 100, p.hp + 25); toast('+25 vida · ¡arde!'); PL.sfx('item.eat', { x: p.x, y: p.y });
    return true;
  }
  var clouds = [];
  function register() {
    var D = ACH.inv && ACH.inv.defs;
    if (D) for (var id in ITEMS) if (!D[id] || D[id]._pl) { var d = {}; for (var k in ITEMS[id]) d[k] = ITEMS[id][k]; d._pl = true; d._jm = true; D[id] = d; }
    var R = ACH.RECETAS; if (Array.isArray(R)) RECS.forEach(function (r) { if (!R.some(function (x) { return x.id === r.id; })) R.push(r); });
    var IT = ACH.sprites && ACH.sprites.items, IC = PL.plIcons;
    if (!IT && PL.art && PL.art.ensure) { try { PL.art.ensure(); } catch (e) { /* nada */ } }
  }

  PL.register({
    name: 'extras',
    reset: function () { rollers.length = 0; splint.length = 0; clouds.length = 0; HIDE.on = false; HIDE.t = 0; chased = !!(PL.flag && PL.flag('persecucion')); register(); },
    update: function (G, dt) {
      updateRollers(G, dt); updateHide(G, dt);
      if (!chased) { updateChase(G); if (chased && PL.flag) PL.flag('persecucion', true); }
      for (var i = clouds.length - 1; i >= 0; i--) { clouds[i].t += dt; if (clouds[i].t > 3.5) clouds.splice(i, 1); }
    },
    onSwing: function (G, sw) { if (SUB === 1 && sw) return kick(G, sw); return 0; },
    drawables: function (G, out) {
      rollers.forEach(function (r) {
        out.push({ y: r.y, x: r.x, draw: function (g, cx, cy) {
          var S = ACH.sprites && ACH.sprites.props && ACH.sprites.props.pl_barrica, s = S && S[0];
          var x = Math.round(r.x - cx), y = Math.round(r.y - cy), bob = Math.floor(r.t * 16) % 2;
          if (s) { g.save(); g.translate(x, y - 12 + bob); g.rotate(r.t * 10 * (r.vx < 0 ? -1 : 1)); g.drawImage(s, -s.width / 2, -s.height / 2); g.restore(); }
          else { g.fillStyle = '#8a5a34'; g.fillRect(x - 10, y - 20, 20, 20); }
        } });
      });
    },
    drawTop: function (g, G, cx, cy) {
      var i;
      g.fillStyle = '#c8a060';
      for (i = 0; i < splint.length; i++) g.fillRect(Math.round(splint[i].x - cx), Math.round(splint[i].y - cy), 3, 1);
      for (i = 0; i < clouds.length; i++) {
        var c = clouds[i], k = c.t / 3.5, R = 30 + 50 * Math.min(1, c.t * 3);
        g.globalAlpha = 0.55 * (1 - k);
        for (var j = 0; j < 10; j++) { var a = j / 10 * 6.283 + c.t; g.fillStyle = j % 2 ? '#c8c8d0' : '#9a9aa2'; g.beginPath(); g.arc(Math.round(c.x - cx + Math.cos(a) * R * .6), Math.round(c.y - cy - 10 + Math.sin(a) * R * .3), 14 + j % 3 * 4, 0, 6.283); g.fill(); }
        g.globalAlpha = 1;
      }
      if (HIDE.on && G.player) { var x = Math.round(G.player.x - cx), y = Math.round(G.player.y - cy) - 44; g.font = '7px Silkscreen, monospace'; g.textAlign = 'center'; g.fillStyle = '#131015'; g.fillText('ESCONDIDO', x + 1, y + 1); g.fillStyle = '#8ac8e8'; g.fillText('ESCONDIDO', x, y); g.textAlign = 'start'; }
    }
  });
  try { register(); } catch (e) { /* se reintenta en reset */ }
  ACH.debug = ACH.debug || {};
  var DB = ACH.debug.pl = ACH.debug.pl || {};
  DB.extras = { state: function () { return { rollers: rollers.length, hidden: HIDE.on, chased: chased, recetas: RECS.map(function (r) { return r.id; }) }; } };
})();
