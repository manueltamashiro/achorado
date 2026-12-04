/* ACHORADO — js/galeon/jefe.js: los jefes de «El galeón» (CHORRILLOS.md §7), en el alcázar. Pelean JUNTOS (datos en FICHAS).
     EL CAPITÁN PANZAEBURRO (vida ~30) — ¡ANDANADA!: llama a los artilleros: tres filas de balas cruzan el alcázar (franjas de aviso en el
         piso) · GARFIAZO: de cerca, un arco corto con su garfio de cartón (abanico de aviso).
     LA CONTRAMAESTRE GARÚA (vida ~22) — ESTOCADA: se lanza en línea recta con el sable de palo (franja de aviso) · COLUMPIO: cruza la arena
         colgada de una cuerda (círculo donde va a caer y su sombra que avanza) · RED: tira una red donde estás (círculo; si te agarra, frena).
   - Todo ataque se avisa en el piso antes. Al entrar al alcázar la reja se cierra. El CAÑÓN DEL ALCÁZAR (barco.js, E) los aturde 1,5 s.
   - Si cae uno, se sienta mareado y el otro SE ENOJA (más rápido, menos espera). Cuando caen los dos: «¡RETIRADA!»: corren a la popa, saltan a
     su lancha con las neveras (barco.js huida) y prenden la pólvora: el galeón se hunde (barco.js hundir) · pista cura-18.
   - Dificultad (ACH.dif): vida, velocidad y avisos (M.gnDif().wind de barco.js).
   API: ACH.gn.jefe = { state, start(), win(), info(), canonazo(x, y) → true si le dio a alguno }   Debug: ACH.debug.gn.jefe */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var M = ACH.gn = ACH.pl = ACH.jm = ACH.gn || ACH.jm || {}; M.systems = M.systems || [];
  if (!M.register) M.register = function (s) { if (M.systems.indexOf(s) < 0) M.systems.push(s); return s; };
  var TAU = Math.PI * 2;

  var FICHAS = {
    panzaeburro: { id: 'panzaeburro', name: 'EL CAPITÁN PANZAEBURRO', short: 'EL CAPITÁN', rage: '¡EL CAPITÁN SE ENOJÓ!', hp: 30, speed: 24, r: 13, contact: 7, col: '#b8302a', home: 'jefeAt',
      lines: { andanada: '¡ANDANADA! ¡Artilleros, fuego a discreción!', garfio: ['¡Prueba mi garfio!', '¡Toma, grumete!', '¡Por las barbas de neblina!'], enojo: '¡GARÚA! ¡Ahora sí me enojé, por mil neblinas!', cae: '¡Ay… se me movió el piso! ¡Me mareo en mi propio barco!', stun: '¡Eso dolió, marinero de agua dulce!' } },
    garua: { id: 'garua', name: 'LA CONTRAMAESTRE GARÚA', short: 'LA CONTRAMAESTRE', rage: '¡LA CONTRAMAESTRE SE ENOJÓ!', hp: 22, speed: 46, r: 9, contact: 5, col: '#5a7a9a', home: 'jefeAt2',
      lines: { estocada: ['¡En guardia!', '¡Estocada!', '¡Rápida como la garúa!'], columpio: '¡Al abordaje! ¡Yijaaa!', red: '¡A la red, pescadito!', enojo: '¡Capitán! ¡Ahora me toca a mí, y estoy empapada de rabia!', cae: '¡Me resbalé! ¡Siempre estoy mojada!', stun: '¡Ay, el cañonazo me secó la ropa!' } }
  };
  var ENTRADA = [
    { quien: 'panzaeburro', nombre: 'EL CAPITÁN PANZAEBURRO', cara: 'habla', texto: '¡YO-JO-JO! ¿Quién se atreve a subir a mi alcázar? ¡Este es el galeón del Capitán Panzaeburro!' },
    { quien: 'garua', nombre: 'LA CONTRAMAESTRE GARÚA', cara: 'habla', texto: 'Y de su Contramaestre Garúa, capitán. Siempre mojadita, nunca seca. Como el cielo de Lima.' },
    { quien: 'alexander', cara: 'serio', texto: 'Vengo por las neveras del Morro. Esas muestras son para la cura, no un tesoro pirata.' },
    { quien: 'panzaeburro', nombre: 'EL CAPITÁN PANZAEBURRO', cara: 'habla', texto: '¿Cura? ¡Están frías y brillan! ¡Eso es tesoro! ¡Garúa, a ese grumete con guitarra!' },
    { quien: 'alexander', cara: 'picaro', texto: 'Ustedes ponen el barco. Yo pongo la música.' }
  ];
  var RETIRADA = [
    { quien: 'panzaeburro', nombre: 'EL CAPITÁN PANZAEBURRO', cara: 'triste', texto: '¡Rayos y centellas! ¡Este grumete toca más fuerte de lo que pega la garúa!' },
    { quien: 'panzaeburro', nombre: 'EL CAPITÁN PANZAEBURRO', cara: 'habla', texto: '¡¡RETIRADA!! ¡Garúa, a la lancha! ¡Y las neveras con nosotros!' },
    { quien: 'garua', nombre: 'LA CONTRAMAESTRE GARÚA', cara: 'habla', texto: '¡Ya corté el ancla, capitán! ¡Y prendí la pólvora de la santabárbara, como dijo!' },
    { quien: 'alexander', cara: 'sorpresa', texto: '¿La pólvora? ¿Prendida? ¡Oigan, que yo sigo aquí arriba!' },
    { quien: 'panzaeburro', nombre: 'EL CAPITÁN PANZAEBURRO', cara: 'habla', texto: '¡Pues nada, chalaquito! ¡Nos vemos en el mar! ¡YO-JO-JOOO!' }
  ];
  var CURA = ['cura-18', 'Las neveras, en la lancha pirata', 'El Capitán Panzaeburro y la Contramaestre Garúa huyeron del galeón en su lancha, con las neveras del laboratorio del Morro, y prendieron la pólvora. Desde la cofa del palo mayor se puede saltar a la lancha de Don Olaya.'];
  var DROPS = [{ id: 'sencillo', n: 12 }, { id: 'galletaBarco', n: 2 }, { id: 'limonada', n: 1 }];

  var J = { state: 'espera', t: 0, bosses: [], retT: 0 };
  M.jefe = J;
  function W() { return ACH.world || {}; }
  function T() { return W().T || 16; }
  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function sfx(n, d) { if (M.sfx) M.sfx(n, d); }
  function toast(t) { if (M.toast) M.toast(t); }
  function flag(k, v) { return M.flag ? M.flag(k, v) : undefined; }
  function tr(s) { try { var I = ACH.i18n, r = I && I.tr ? I.tr(String(s)) : null; return r == null ? s : r; } catch (e) { return s; } }
  function wrapA(a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; }
  function hurtP(G, dmg, fx, fy, f) { var p = G.player, E = ACH.ent; if (p.mercyT > 0) return false;   /* son dos: un golpe de cada uno en el mismo instante no se suma (gracia de 0,6 s) */ if (E && E.hurtPlayer) return E.hurtPlayer(G, dmg, { push: { x: p.x - fx, y: p.y - fy, f: f || 26 }, src: 'pirata' }); p.hp = Math.max(0, p.hp - dmg); return true; }
  function difId() { try { return ACH.dif && ACH.dif.get ? ACH.dif.get() : 'achorado'; } catch (e) { return 'achorado'; } }
  var DIFK = { papaya: { hp: 0.8, sp: 0.8, cd: 1.35 }, tranqui: { hp: 0.9, sp: 0.9, cd: 1.15 }, achorado: { hp: 1, sp: 1, cd: 1 }, bravazo: { hp: 1.15, sp: 1.1, cd: 0.85 } };
  function dk() { return DIFK[difId()] || DIFK.achorado; }
  function windK(b) { var w = (M.gnDif ? M.gnDif().wind : 1) || 1; return Math.max(0.75, w) * (b && b.enraged ? 0.85 : 1); }
  function dmgMul() { var D = ACH.dif, m = D && typeof D.bossDmgMul === 'function' ? +D.bossDmgMul() : 1; return m > 0 && isFinite(m) ? m : 1; }
  var texts = [], shots = [], warns = [], nets = [], parts = [];
  function addText(s, x, y, col) { texts.push({ s: tr(s), x: x, y: y, t: 0, col: col || '#ffe500' }); if (texts.length > 7) texts.shift(); }
  function sayLine(b, s) { var ok = M.say ? M.say(s, { who: 'zombie', x: b.x, y: b.y }, s) : false; if (!ok) addText(s, b.x, b.y - 80, '#f3efe2'); }
  function pickLine(L) { return Array.isArray(L) ? L[Math.floor(Math.random() * L.length)] : L; }

  /* ---------------- La reja de la arena (la baranda del alcázar) ---------------- */
  var gate = null;
  function ensureGate() {
    var A = W().arena; if (!A || !A.gate || !W().dynSolids) return null;
    if (gate && W().dynSolids.indexOf(gate) >= 0) return gate;
    gate = { x0: A.gate.x0, y0: A.gate.y0, x1: A.gate.x1, y1: A.gate.y1, off: true, jmGate: true, jefa: true };
    W().dynSolids.push(gate);
    return gate;
  }
  function closeGate(on) { var g = ensureGate(); if (g) g.off = !on; }
  function inArena(x, y, pad) { var A = W().arena, q = pad || 0; return !!A && x >= A.x0 + q && x < A.x1 - q && y >= A.y0 + q && y < A.y1 - q; }

  /* ---------------- Barra doble (HTML) ---------------- */
  var UI = { bar: null, fills: {}, rows: {} };
  function barEl() {
    if (UI.bar) return UI.bar;
    var s = document.getElementById('stage'); if (!s) return null;
    var st = document.createElement('style');
    st.textContent = '#gnBossBar{position:absolute;left:50%;top:calc(var(--u)*31);transform:translateX(-50%) rotate(-1deg);z-index:5;pointer-events:none;display:none;width:calc(var(--u)*176);background:#131015;border:var(--u) solid #ffe500;box-shadow:calc(var(--u)*2) calc(var(--u)*2) 0 #2a62d0;padding:calc(var(--u)*2) calc(var(--u)*3);text-align:center}' +
      '#gnBossBar.on{display:block}#gnBossBar .jr{display:flex;align-items:center;gap:calc(var(--u)*2)}#gnBossBar .jr+.jr{margin-top:calc(var(--u)*1.5)}' +
      '#gnBossBar .jn{flex:0 0 auto;width:calc(var(--u)*64);font-family:var(--display);font-size:calc(var(--u)*4.6);line-height:1;color:#ffe500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:left;text-shadow:var(--u) var(--u) 0 #c8202a}' +
      '#gnBossBar .jb{flex:1;position:relative;height:calc(var(--u)*3.5);background:#2a2630;border:var(--u) solid #000}#gnBossBar .jb i{position:absolute;left:0;top:0;bottom:0;width:100%;background:#ff2e88;transition:width .15s linear}' +
      '#gnBossBar .jr.g .jb i{background:#3ad6ff}#gnBossBar .jr.hit .jb i{background:#fff6b0}#gnBossBar .jr.stun .jn{color:#3ad6ff}#gnBossBar .jr.down{opacity:.45}#gnBossBar .jr.rage .jn{color:#ff2e3a}' +
      'body.gn-pelea #toasts{top:calc(var(--u)*52)}body.gn-pelea.opt-txtbig #toasts{top:calc(var(--u)*56)}';
    document.head.appendChild(st);
    var d = document.createElement('div'); d.id = 'gnBossBar'; d.setAttribute('data-ui', '');
    s.appendChild(d); UI.bar = d;
    return d;
  }
  function buildBar() {
    var d = barEl(); if (!d) return;
    d.innerHTML = J.bosses.map(function (b) { return '<div class="jr' + (b.id === 'garua' ? ' g' : '') + '" data-b="' + b.id + '"><span class="jn">' + tr(b.f.name) + '</span><div class="jb"><i></i></div></div>'; }).join('');
    UI.fills = {}; UI.rows = {};
    J.bosses.forEach(function (b) { var r = d.querySelector('[data-b="' + b.id + '"]'); UI.rows[b.id] = r; UI.fills[b.id] = r && r.querySelector('i'); });
  }
  function showBar(on) { if (on) buildBar(); var b = on ? barEl() : UI.bar; if (b) b.classList.toggle('on', !!on); document.body.classList.toggle('gn-pelea', !!(on && b)); syncBar(); }
  function syncBar() {
    J.bosses.forEach(function (b) {
      var f = UI.fills[b.id], r = UI.rows[b.id]; if (!f || !r) return;
      f.style.width = Math.max(0, Math.round(1000 * b.hp / b.hpMax) / 10) + '%';
      r.classList.toggle('stun', b.stunT > 0); r.classList.toggle('down', !!b.down); r.classList.toggle('rage', !!b.enraged && !b.down);
    });
  }
  function flashBar(b) { var r = UI.rows[b.id]; if (!r) return; r.classList.add('hit'); clearTimeout(r._to); r._to = setTimeout(function () { r.classList.remove('hit'); }, 90); }

  /* ---------------- Ciclo ---------------- */
  function makeBoss(id) { var f = FICHAS[id]; return { id: id, f: f, x: 0, y: 0, z: 0, hp: f.hp, hpMax: f.hp, flip: true, atk: null, cd: 2, hurtT: 0, stunT: 0, down: false, enraged: false, contactCD: 0, t: Math.random() * 3, alpha: 1, gone: false }; }
  J.bosses = [makeBoss('panzaeburro'), makeBoss('garua')];
  function resetBosses() {
    var P = W().places || {}, k = dk();
    J.bosses.forEach(function (b, i) {
      var h = P[b.f.home] || P.jefe || { x: 0, y: 0 };
      b.x = h.x; b.y = h.y; b.z = 0; b.hp = b.hpMax = Math.round(b.f.hp * k.hp); b.atk = null; b.cd = 1.6 + i * 0.9; b.hurtT = 0; b.stunT = 0; b.down = false; b.enraged = false; b.contactCD = 0; b.alpha = 1; b.gone = false; b.run = null; b.flip = true;
    });
    shots.length = 0; warns.length = 0; nets.length = 0; parts.length = 0; texts.length = 0; J.retT = 0;
  }
  function start() {
    var G = ACH.G; if (!G || J.state === 'pelea' || J.state === 'entrada' || J.state === 'retirada' || J.state === 'vencido') return J.state;
    resetBosses(); J.state = 'entrada'; closeGate(true);
    sfx('boss.intro', { x: J.bosses[0].x, y: J.bosses[0].y });
    var go = function () { if (J.state !== 'entrada') return; J.state = 'pelea'; showBar(true); toast('EL CAPITÁN PANZAEBURRO Y LA CONTRAMAESTRE GARÚA'); try { if (ACH.objetivo && ACH.objetivo.set) ACH.objetivo.set('Vence al Capitán y a la Contramaestre (el cañón del alcázar los aturde: E)'); } catch (e) { /* nada */ } };
    if (M.talk) M.talk(ENTRADA, go, { id: 'gn.jefes' }); else go();
    return J.state;
  }
  function other(b) { return J.bosses[0] === b ? J.bosses[1] : J.bosses[0]; }
  function active(b) { return !b.down && !b.gone; }

  /* ---------------- Ataques ---------------- */
  function pick(G, b) {
    var p = G.player, d = dist(b.x, b.y, p.x, p.y), r = Math.random();
    if (b.id === 'panzaeburro') return d < 46 ? (r < 0.75 ? 'garfio' : 'andanada') : (r < 0.7 ? 'andanada' : 'acercar');
    if (d < 40) return r < 0.6 ? 'estocada' : 'columpio';
    if (d < 120) return r < 0.4 ? 'estocada' : r < 0.7 ? 'red' : 'columpio';
    return r < 0.55 ? 'columpio' : 'red';
  }
  function begin(G, b, k) {
    var p = G.player, A = W().arena, w = windK(b);
    if (k === 'acercar') { b.cd = 0.8; return; }
    var a = { k: k, t: 0, wind: 0.6 * w, done: false };
    if (k === 'andanada') {
      a.wind = Math.max(0.6, 0.95 * w);
      var y0 = Math.max(A.y0 + 18, Math.min(A.y1 - 14, p.y)), rows = [y0 - 40, y0, y0 + 40].map(function (y) { return Math.max(A.y0 + 14, Math.min(A.y1 - 10, y)); });
      a.rows = rows; rows.forEach(function (y, i) { warns.push({ k: 'fila', x0: A.x0, x1: A.x1, y: y, t: -i * 0.15, dur: a.wind }); });
      sayLine(b, b.f.lines.andanada);
    } else if (k === 'garfio') {
      a.wind = Math.max(0.55, 0.65 * w); a.ang = Math.atan2(p.y - b.y, p.x - b.x);
      warns.push({ k: 'arco', x: b.x, y: b.y, ang: a.ang, r: 44, half: 1.0, t: 0, dur: a.wind });
      if (Math.random() < 0.6) sayLine(b, pickLine(b.f.lines.garfio));
    } else if (k === 'estocada') {
      a.wind = Math.max(0.55, 0.65 * w); var ang = Math.atan2(p.y - b.y, p.x - b.x); a.dx = Math.cos(ang); a.dy = Math.sin(ang);
      warns.push({ k: 'linea', x: b.x, y: b.y, dx: a.dx, dy: a.dy, len: 130, t: 0, dur: a.wind + 0.4 });   // el aviso sigue mientras dura la embestida
      if (Math.random() < 0.5) sayLine(b, pickLine(b.f.lines.estocada));
    } else if (k === 'columpio') {
      a.wind = Math.max(0.6, 0.9 * w); a.tx = p.x; a.ty = p.y;
      if (!inArena(a.tx, a.ty, 12) || W().collideCircle(a.tx, a.ty, b.f.r)) { b.cd = 0.4; return; }
      a.sx = b.x; a.sy = b.y; a.fly = 0.75;
      warns.push({ k: 'circulo', x: a.tx, y: a.ty, r: 20, t: 0, dur: a.wind + a.fly });
      sayLine(b, b.f.lines.columpio);
    } else if (k === 'red') {
      a.wind = Math.max(0.5, 0.6 * w); a.tx = p.x; a.ty = p.y; a.fly = 0.5;
      warns.push({ k: 'circulo', x: a.tx, y: a.ty, r: 22, t: 0, dur: a.wind + a.fly, col: '#ffe500' });
      if (Math.random() < 0.6) sayLine(b, b.f.lines.red);
    }
    b.atk = a; b.flip = p.x < b.x;
    sfx('boss.wind', { x: b.x, y: b.y });
  }
  function updateAtk(G, b, dt) {
    var a = b.atk, p = G.player; a.t += dt;
    if (a.t < a.wind) { if (a.k !== 'estocada') b.flip = p.x < b.x; return; }
    var u = a.t - a.wind, A = W().arena;
    if (a.k === 'andanada') {
      if (!a.done) { a.done = true; a.rows.forEach(function (y, i) { shots.push({ x: A.x1 - 6 + i * 22, y: y, vx: -250, vy: 0, t: -i * 0.15, life: 1.6, dmg: 9, r: 8 }); }); sfx('boss.shot', { x: A.x1, y: b.y }); if (ACH.fx && ACH.fx.shake) { try { ACH.fx.shake(3, 0.2); } catch (e) { /* nada */ } } }
      if (u > 0.5) b.atk = null; return;
    }
    if (a.k === 'garfio') {
      if (!a.done) {
        a.done = true; sfx('swing', { x: b.x, y: b.y }); parts.push({ x: b.x, y: b.y, t: 0, ring: 0, arc: a.ang });
        var d = dist(b.x, b.y, p.x, p.y), da = Math.abs(wrapA(Math.atan2(p.y - b.y, p.x - b.x) - a.ang));
        if (p.hp > 0 && d < 46 && da < 1.05 && !(p.z > 6)) hurtP(G, 10, b.x, b.y, 60);
      }
      if (u > 0.35) b.atk = null; return;
    }
    if (a.k === 'estocada') {
      var sp = 320 * dt, hit = W().moveCircle(b, a.dx * sp, a.dy * sp, b.f.r);
      if (p.hp > 0 && !a.hitP && dist(b.x, b.y, p.x, p.y) < 16 && !(p.z > 6)) { a.hitP = true; hurtP(G, 8, b.x - a.dx * 20, b.y - a.dy * 20, 50); }
      if (hit || u > 0.4) { b.atk = null; if (hit) { b.stunT = 0.6; sfx('jm.choque', { x: b.x, y: b.y }); } }
      return;
    }
    if (a.k === 'columpio') {
      var k = Math.min(1, u / a.fly);
      b.x = a.sx + (a.tx - a.sx) * k; b.y = a.sy + (a.ty - a.sy) * k; b.z = Math.sin(k * Math.PI) * 34;
      if (k >= 1) {
        b.z = 0; b.atk = null; sfx('player.land', { x: b.x, y: b.y }); parts.push({ x: b.x, y: b.y, t: 0, ring: 22 });
        if (p.hp > 0 && dist(b.x, b.y, p.x, p.y) < 22 && !(p.z > 6)) hurtP(G, 10, b.x, b.y, 50);
        b.cd = Math.max(b.cd, 0.6);
      }
      return;
    }
    if (a.k === 'red') {
      if (u >= a.fly && !a.done) {
        a.done = true; nets.push({ x: a.tx, y: a.ty, t: 0 }); if (nets.length > 4) nets.shift();
        sfx('prop.break.cart', { x: a.tx, y: a.ty });
        if (p.hp > 0 && dist(a.tx, a.ty, p.x, p.y) < 22 && !(p.z > 6)) { p.gnRedT = 2.2; addText('¡ENREDADO!', p.x, p.y - 40, '#ffe500'); hint('red', '¡Te agarró la red! Vas lento: aléjate de la Contramaestre.'); }
      }
      if (u > a.fly + 0.2) b.atk = null;
      return;
    }
    b.atk = null;
  }
  var hinted = {};
  function hint(k, s) { if (hinted[k]) return; hinted[k] = true; toast(s); }
  function updateBoss(G, b, dt) {
    var p = G.player, k = dk();
    b.t += dt; if (b.hurtT > 0) b.hurtT -= dt; if (b.contactCD > 0) b.contactCD -= dt;
    if (b.down) return;
    if (b.stunT > 0) { b.stunT -= dt; if (b.atk && b.atk.k === 'columpio') { b.z = 0; } b.atk = null; return; }
    if (b.atk) { updateAtk(G, b, dt); }
    else {
      b.cd -= dt;
      var d = dist(b.x, b.y, p.x, p.y), sp = b.f.speed * k.sp * (b.enraged ? 1.35 : 1) * dt, want = b.id === 'garua' ? 80 : 34;
      if (b.id === 'garua' && d < want - 20) W().moveCircle(b, -(p.x - b.x) / d * sp, -(p.y - b.y) / d * sp, b.f.r);   // la contramaestre guarda distancia y da vueltas
      else if (d > want) W().moveCircle(b, (p.x - b.x) / d * sp, (p.y - b.y) / d * sp, b.f.r);
      if (b.id === 'garua' && d > 1) { var tx = -(p.y - b.y) / d, ty = (p.x - b.x) / d, s2 = Math.sin(b.t * 0.7) > 0 ? 1 : -1; W().moveCircle(b, tx * sp * 0.6 * s2, ty * sp * 0.6 * s2, b.f.r); }
      b.flip = p.x < b.x;
      if (b.cd <= 0 && p.hp > 0) {
        var o = other(b);   // nunca atacan los dos a la vez con la misma franja: si el otro está en aviso, espera un poquito
        if (o && active(o) && o.atk && o.atk.t < o.atk.wind && !b.enraged) b.cd = 0.35;
        else { begin(G, b, pick(G, b)); b.cd = rand(1.9, 2.8) * k.cd * (b.enraged ? 0.7 : 1) * (b.id === 'garua' ? 0.9 : 1); }
      }
    }
    var o2 = other(b);   // no se montan uno sobre el otro
    if (o2 && active(o2) && b.z < 8 && o2.z < 8) { var sd = dist(b.x, b.y, o2.x, o2.y), need = b.f.r + o2.f.r + 20; if (sd < need && sd > 0.01) W().moveCircle(b, (b.x - o2.x) / sd * (need - sd) * 0.5, (b.y - o2.y) / sd * (need - sd) * 0.5, b.f.r); else if (sd <= 0.01) b.x += 1; }
    if (p.hp > 0 && b.contactCD <= 0 && b.z < 8 && !(b.atk && b.atk.t < b.atk.wind) && dist(b.x, b.y, p.x, p.y) < b.f.r + 3) {   // en su aviso no muerde por contacto: el golpe que viene ya es la amenaza
      b.contactCD = 0.9; hurtP(G, b.f.contact, b.x, b.y, 40); }
  }
  function updateShots(G, dt) {
    var p = G.player, i;
    for (i = shots.length - 1; i >= 0; i--) {
      var s = shots[i]; s.t += dt; if (s.t < 0) continue;
      s.x += s.vx * dt; s.y += s.vy * dt;
      var gone = s.t > s.life || !inArena(s.x, s.y, -20);
      if (!gone && p.hp > 0 && Math.abs(s.x - p.x) < s.r + 3 && Math.abs(s.y - p.y) < s.r && !(p.z > 6)) { hurtP(G, s.dmg, s.x + 10, s.y, 30); gone = true; }
      if (gone) shots.splice(i, 1);
    }
    for (i = warns.length - 1; i >= 0; i--) { warns[i].t += dt; if (warns[i].t >= warns[i].dur) warns.splice(i, 1); }
    for (i = nets.length - 1; i >= 0; i--) { nets[i].t += dt; if (nets[i].t > 3.5) nets.splice(i, 1); }
    for (i = parts.length - 1; i >= 0; i--) { parts[i].t += dt; if (parts[i].t > 0.5) parts.splice(i, 1); }
    for (i = texts.length - 1; i >= 0; i--) { texts[i].t += dt; if (texts[i].t > 1.6) texts.splice(i, 1); }
    if (p.gnRedT > 0) p.gnRedT -= dt;
  }
  function update(G, dt) {
    J.t += dt;
    updateShots(G, dt);
    var p = G.player; if (!p) return;
    if (J.state === 'espera') {
      if (flag('jefe')) { J.state = 'vencido'; return; }
      if (inArena(p.x, p.y, 14) && p.hp > 0) start();
      return;
    }
    if (J.state === 'retirada') { updateRetirada(G, dt); return; }
    if (J.state !== 'pelea') return;
    J.bosses.forEach(function (b) { updateBoss(G, b, dt); });
    syncBar();
  }

  /* ---------------- Daño a los jefes ---------------- */
  function hittable(b) { return J.state === 'pelea' && active(b) && b.z < 10; }
  function damage(G, b, dmg, label) {
    if (!hittable(b) || !(dmg > 0)) return 0;
    var m = (b.stunT > 0 ? 1.25 : 1) * dmgMul();
    b.hp -= dmg * m; b.hurtT = 0.12; flashBar(b);
    addText(label || ('-' + Math.round(dmg * m * 10) / 10), b.x + rand(-8, 8), b.y - (b.id === 'panzaeburro' ? 78 : 70), label ? '#3ad6ff' : '#ffe500');
    sfx('hit.zombie', { x: b.x, y: b.y });
    if (ACH.fx && ACH.fx.burst) { try { ACH.fx.burst(b.x, b.y - 24, '#ffe08a', 6); } catch (e) { /* nada */ } }
    if (b.hp <= 0) fall(G, b);
    syncBar();
    return 1;
  }
  function swingHits(sw, b) {
    var cy = b.y - (b.id === 'panzaeburro' ? 26 : 22), d = dist(sw.x, sw.y, b.x, cy), dd = dist(sw.x, sw.y, b.x, b.y), R = (sw.range || 24) + b.f.r + 4;
    var full = (sw.arc || 0) >= 6, ang = Math.abs(wrapA(Math.atan2(cy - sw.y, b.x - sw.x) - (sw.ang || 0)));
    return dd < b.f.r + 10 || (Math.min(d, dd) < R && (full || ang < (sw.arc || Math.PI / 2) / 2 + 0.45));
  }
  function onSwing(G, sw) {
    if (!sw || J.state !== 'pelea') return 0;
    var n = 0;
    J.bosses.forEach(function (b) { if (hittable(b) && swingHits(sw, b)) n += damage(G, b, sw.dmg !== undefined ? sw.dmg : 1); });
    return n;
  }
  function onProjectile(G, pr) {
    if (!pr || J.state !== 'pelea') return false;
    var t = G.time || G.clock || 0;
    if (pr._jmHitAt !== undefined && t - pr._jmHitAt < 0.35) return false;
    var r = pr.r || 2, kind = String(pr.kind || 'stone');
    for (var i = 0; i < J.bosses.length; i++) {
      var b = J.bosses[i]; if (!hittable(b)) continue;
      if (dist(pr.x, pr.y, b.x, b.y - 18) > r + b.f.r + 6) continue;
      pr._jmHitAt = t; pr._cvHitAt = t; pr._brHitAt = t; pr.cvHit = 'jefe';
      var dmg = typeof pr.dmg === 'number' ? pr.dmg : 1; if (kind === 'ball') dmg *= 1.5;
      damage(G, b, Math.max(0.5, dmg));
      return true;
    }
    return false;
  }
  // el cañón del alcázar (barco.js): aturde 1,5 s y quita 3
  function canonazo(x, y) {
    var G = ACH.G; if (!G || J.state !== 'pelea') return false;
    for (var i = 0; i < J.bosses.length; i++) {
      var b = J.bosses[i]; if (!active(b) || b.z > 14) continue;
      if (dist(x, y, b.x, b.y - 14) > b.f.r + 12) continue;
      b.stunT = 1.5; b.atk = null; b.z = 0;
      if (ACH.fx && ACH.fx.shake) { try { ACH.fx.shake(4, 0.25); } catch (e) { /* nada */ } }
      sayLine(b, b.f.lines.stun);
      damage(G, b, 3, '¡CAÑONAZO!');
      return true;
    }
    return false;
  }
  function fall(G, b) {
    b.down = true; b.hp = 0; b.atk = null; b.z = 0; b.stunT = 0;
    sfx('boss.die', { x: b.x, y: b.y });
    sayLine(b, b.f.lines.cae);
    var o = other(b);
    if (o && active(o)) {
      o.enraged = true; o.cd = Math.min(o.cd, 0.8);
      setTimeout(function () { if (J.state === 'pelea' && active(o)) { sayLine(o, o.f.lines.enojo); toast(o.f.rage); } }, 500);
      return;
    }
    retirada(G);
  }

  /* ---------------- ¡Retirada! ---------------- */
  function retirada(G) {
    J.state = 'retirada'; J.retT = 0; shots.length = 0; warns.length = 0; syncBar();
    (G.zombies || []).forEach(function (z) { if (z.state !== 'muerto' && inArena(z.x, z.y) && ACH.ent && ACH.ent.hitZombie) { try { ACH.ent.hitZombie(G, z, 0, 0, { dmg: 99, src: 'jefe' }); } catch (e) { /* nada */ } } });
    setTimeout(function () {
      showBar(false);
      var run = function () {
        J.retT = 0; J.bosses.forEach(function (b, i) { b.down = false; b.run = { t: -i * 0.25, tx: 171.2 * T(), ty: (52 + i * 2) * T() }; });
        sfx('boss.intro', { x: 170 * T(), y: 53 * T() });
      };
      if (M.talk) M.talk(RETIRADA, run, { id: 'gn.retirada' }); else run();
    }, 700);
  }
  function updateRetirada(G, dt) {
    var all = true;
    J.bosses.forEach(function (b) {
      b.t += dt; var r = b.run; if (!r) { all = false; return; }
      r.t += dt; if (r.t < 0) { all = false; return; }
      if (!r.jump) {
        var d = dist(b.x, b.y, r.tx, r.ty), sp = 130 * dt;
        if (d > sp) { b.x += (r.tx - b.x) / d * sp; b.y += (r.ty - b.y) / d * sp; b.flip = r.tx < b.x; all = false; return; }
        r.jump = { t: 0, x0: b.x, y0: b.y }; sfx('player.jump', { x: b.x, y: b.y });
      }
      var j = r.jump; j.t += dt;
      var k = Math.min(1, j.t / 0.7);
      b.x = j.x0 + (175 * T() - j.x0) * k; b.y = j.y0 + (53 * T() - j.y0) * k; b.z = Math.sin(k * Math.PI) * 40; b.alpha = 1 - Math.max(0, (k - 0.6) / 0.4);
      if (k < 1) all = false; else b.gone = true;
    });
    if (all && J.state === 'retirada') vencidos(G);
  }
  function vencidos(G) {
    J.state = 'vencido'; closeGate(false);
    var B = M.barco;
    try { if (B && B.huida) B.huida(175 * T(), 52 * T()); } catch (e) { /* nada */ }
    flag('jefe', true);
    try { if (ACH.hab && ACH.hab.addXP) ACH.hab.addXP(150, true); } catch (e2) { /* nada */ }
    try { if (ACH.inv && ACH.inv.drop) { var P = W().places || {}, q = P.jefe || { x: 160 * T(), y: 53 * T() }; ACH.inv.drop(q.x, q.y + 10, DROPS, true); } } catch (e3) { /* nada */ }
    try { if (ACH.objetivo && ACH.objetivo.diario) ACH.objetivo.diario(CURA[0], CURA[1], CURA[2]); } catch (e4) { /* nada */ }
    setTimeout(function () {
      try { if (B && B.hundir) B.hundir(); } catch (e5) { /* nada */ }
      toast('¡El galeón se hunde! Trepa la jarcia del palo mayor hasta la cofa.');
      if (ACH.fx && ACH.fx.shake) { try { ACH.fx.shake(5, 0.6); } catch (e6) { /* nada */ } }
      sfx('boss.slam', { x: 160 * T(), y: 53 * T() });
    }, 900);
  }

  /* ---------------- Primera persona: los jefes en 3D (cuerpos3d.js, PRIMERA-PERSONA.md «Cuerpos 3D») ----------------
     Humanoides a medida (kind 'modelo': ACH.cuerpos3d.buildHumanoid + piezas propias), con los colores de js/galeon/arte-barco.js. */
  var C3SKIN = ['#4a6250', '#64825f', '#86a67a', '#a9c294'];
  function c3look(C3, id, o) { var L = {}, k; for (k in C3.HUMAN_DEF) L[k] = C3.HUMAN_DEF[k]; C3.merge(L, o); L.seed = id === 'garua' ? 141 : 140; L.key = 'gn:jefe:' + id; return L; }
  function c3buildCapitan(C3) {
    var R = C3.rampOf, R4 = C3.R4, HB = C3.HB;
    var CO = R4(['#5e1414', '#8a2020', '#b8302a', '#e86450']), GD = R4(['#7a5a10', '#a8841a', '#e8c22a', '#fff0a0']), GR = R4(['#545c62', '#7a848a', '#a8b0b6', '#d8dde0']), FOG = R4(['#9aa2a6', '#b8c0c4', '#dfe4e6', '#f6f8f8']), SH = R4(['#968e7a', '#c4bca8', '#e8dcbc', '#f4ead0']);
    var L = c3look(C3, 'panzaeburro', { H: 27, head: 8.4, hip: 8.6, torso: 10, tw: 11.5, td: 7, fat: 1, skin: C3SKIN, hair: { s: 'corto', c: FOG }, top: CO, slv: 'long', bot: R4(['#1c1a26', '#2a2636', '#3a3448', '#4e4860']), shoe: R4(['#1a120c', '#2a1e16', '#3a2a1e', '#5a4232']), eyes: 'zombie', mouth: 'wide', rot: 1, belt: false });
    var Mo = C3.buildHumanoid(L), d = Mo.d, tw = d.tw, td = d.td, hz = -d.fa - 0.3, s = 700;
    // la panza: camisa crema que no alcanza, con la casaca abierta y botones dorados
    Mo.cbox(HB.torso, -tw * 0.36, td * 0.2, -1, tw * 0.72, td * 0.5 + 2.6, d.torso * 0.6, SH, s, 0.05, null, 'torso');
    Mo.cbox(HB.torso, -tw / 2 - 0.3, td / 2 - 0.2, 0, tw + 0.6, 0.4, d.torso, CO, s + 1, 0.05, function (t, f) { if (f !== 2) return; for (var y = 2; y < t.h - 1; y += 5) { C3.rect(t, 1, y, 2, 2, GD[2]); C3.rect(t, t.w - 3, y, 2, 2, GD[2]); } }, 'torso');
    Mo.cbox(HB.hips, -tw * 0.52, -td * 0.52, -1.6, tw * 1.04, td * 1.04 + 1.6, 1.6, R('#3a281a'), s + 2, 0, function (t, f) { if (f === 2) C3.rect(t, t.w / 2 - 2, 0, 4, t.h, GD[2]); }, 'pelvis');
    // la barba de neblina
    Mo.cbox(HB.head, -d.hw / 2 - 0.6, d.hd / 2 - 1.6, -1.8, d.hw + 1.2, 2.6, d.hh * 0.5, FOG, s + 3, 0.2, null, 'head');
    // el sombrero de tres puntas, gris panza de burro, con galón dorado
    Mo.cbox(HB.head, -d.hw / 2 - 3.4, -d.hd / 2 - 2.8, d.hh * 0.74, d.hw + 6.8, d.hd + 5.6, 1, GR, s + 4, 0.1, function (t, f) { if (f < 4) C3.hline(t, 0, GD[2]); }, 'hat');
    Mo.cbox(HB.head, -d.hw / 2 + 0.2, -d.hd / 2 + 0.2, d.hh * 0.74 + 0.8, d.hw - 0.4, d.hd - 0.4, d.hh * 0.42, GR, s + 5, 0.1, null, 'hat');
    // el parche y el garfio de cartón (izquierda), el sable de palo (derecha)
    Mo.cbox(HB.head, d.hw * 0.06, d.hd / 2 - 0.15, d.hh * 0.42, d.hw * 0.36, 0.5, d.hh * 0.26, R('#2a2630'), s + 6, 0, null, 'head');
    Mo.cbox(HB.faL, -0.5, -0.5, hz - 4.2, 1, 1, 4.4, R4(['#7a5a30', '#a07a50', '#b8945e', '#d8b888']), s + 7, 0, null, 'acc');
    Mo.cbox(HB.faL, -0.5, -0.5, hz - 4.6, 1, 3, 1, R4(['#7a5a30', '#a07a50', '#b8945e', '#d8b888']), s + 8, 0, null, 'acc');
    Mo.cbox(HB.faR, -0.45, 0.5, hz - 11, 0.9, 0.9, 12, R4(['#5a3a20', '#7a5030', '#a07a50', '#c8a070']), s + 9, 0, null, 'acc');
    // el loro en el hombro derecho
    Mo.cbox(HB.torso, tw / 2 - 2.6, -1.2, d.torso + 0.2, 2.6, 2.4, 3.6, R4(['#2a4a22', '#3a6a2e', '#5a8a4a', '#7aaa62']), s + 10, 0.1, function (t, f) { if (f === 2) C3.rect(t, t.w - 2, 0, 2, 2, C3.C('#e8c22a')); }, 'torso');
    return Mo;
  }
  function c3buildGarua(C3) {
    var R = C3.rampOf, R4 = C3.R4, HB = C3.HB;
    var SC = R4(['#2a3e56', '#3e5a78', '#5a7a9a', '#8aa8c8']), ST = R4(['#c4c4bc', '#dcdcd4', '#f2f2ea', '#ffffff']), NV = C3.C('#1c2a3a');
    var L = c3look(C3, 'garua', { H: 29, head: 7.4, hip: 13, torso: 9.5, tw: 7.5, td: 4.6, fat: 0, skin: ['#56705a', '#728e6c', '#94b088', '#b8cca8'], hair: { s: 'largo', c: ['#141218', '#1c1a22', '#2a2a36', '#3a3a48'] }, top: ST, slv: 'long', bot: R4(['#1a1a26', '#262636', '#36364a', '#4a4a5a']), shoe: C3.C('#728e6c'), eyes: 'zombie', mouth: 'wide', rot: 1, belt: false });
    var Mo = C3.buildHumanoid(L), d = Mo.d, tw = d.tw, td = d.td, hz = -d.fa - 0.3, s = 760;
    // la camiseta a rayas y la faja roja
    Mo.cbox(HB.torso, -tw / 2 - 0.15, -td / 2 - 0.15, 0.5, tw + 0.3, td + 0.3, d.torso - 1, ST, s, 0.03, function (t, f) { if (f > 3) return; for (var y = 1; y < t.h; y += 3) C3.hline(t, y, NV); }, 'torso');
    Mo.cbox(HB.hips, -tw * 0.56, -td * 0.56, -0.6, tw * 1.12, td * 1.12, 1.8, R('#c8402c'), s + 1, 0, null, 'pelvis');
    // el pañuelo con lunares y su nudo
    Mo.cbox(HB.head, -d.hw / 2 - 0.3, -d.hd / 2 - 0.3, d.hh * 0.62, d.hw + 0.6, d.hd + 0.6, d.hh * 0.4, SC, s + 2, 0.05, function (t, f) { for (var x = 1; x < t.w; x += 3) C3.px(t, x, 1 + (x % 2), ST[3]); }, 'hat');
    Mo.cbox(HB.head, -1, -d.hd / 2 - 2.2, d.hh * 0.6, 2, 2.2, 1.6, SC, s + 3, 0, null, 'hat');
    // el sable de palo (izquierda) y el catalejo (derecha)
    Mo.cbox(HB.faL, -0.4, 0.4, hz - 10, 0.8, 0.8, 11, R4(['#5a3a20', '#7a5030', '#a07a50', '#c8a070']), s + 4, 0, null, 'acc');
    Mo.cbox(HB.faR, -0.7, -0.7, hz - 3.4, 1.4, 1.4, 4.2, R4(['#7a5a10', '#a8841a', '#c8a040', '#fff0a0']), s + 5, 0, null, 'acc');
    return Mo;
  }
  function c3fase(b) {
    if (b.run) return { k: b.run.jump ? 'salta' : 'corre', u: 0 };
    if (b.down) return { k: 'sentado', u: 0 };
    if (b.stunT > 0) return { k: 'mareo', u: b.stunT };
    var a = b.atk; if (!a) return { k: 'idle', u: 0 };
    if (a.t < a.wind) return { k: 'aviso', u: a.t / a.wind, a: a.k };
    return { k: 'ataque', u: a.t - a.wind, a: a.k };
  }
  function c3animate(b) {
    return function (inst, p, t, st, cam) {
      var C3 = ACH.cuerpos3d, HB = C3.HB, S = C3.setP, Tt = C3.setT, A = C3.addP, f = c3fase(b), cap = b.id === 'panzaeburro';
      C3.poseHuman(inst, { anim: f.k === 'corre' ? 'run' : 'idle', lookR: 260 }, cam);
      switch (f.k) {
        case 'idle':
          if (cap) { A(p, HB.torso, 2, Math.sin(t * 1.1) * 0.08); S(p, HB.uaR, 0, 0.3, -0.25); S(p, HB.faR, 0, 0.8, 0); }
          else { S(p, HB.uaL, 0, 1.3, 0.1); S(p, HB.faL, 0, 0.3, 0); A(p, HB.torso, 1, 0.1); Tt(p, HB.hips, Math.sin(t * 3) * 0.5, 0, 0); }   // en guardia, bailando sobre los pies
          break;
        case 'aviso':
          if (f.a === 'andanada') { S(p, HB.uaR, 0, 0.3, -2.7); S(p, HB.faR, 0, 0.3, 0); A(p, HB.torso, 1, 0.12); }
          else if (f.a === 'garfio') { S(p, HB.uaL, 0, 1.0, 1.9 * f.u); S(p, HB.faL, 0, 1.0, 0); A(p, HB.torso, 2, 0.3 * f.u); }
          else if (f.a === 'columpio') { S(p, HB.uaR, 0, 3, -0.1); S(p, HB.uaL, 0, 3, 0.1); S(p, HB.faR, 0, 0.2, 0); S(p, HB.faL, 0, 0.2, 0); Tt(p, HB.hips, 0, 0, -1.2 * f.u); }
          else if (f.a === 'red') { S(p, HB.uaR, 0, 2.4, -0.6); S(p, HB.uaL, 0, 2.4, 0.6); S(p, HB.faR, 0, 0.8, 0); S(p, HB.faL, 0, 0.8, 0); }
          else { S(p, HB.uaL, 0, -0.4, 0.2); S(p, HB.faL, 0, 0.6, 0); A(p, HB.torso, 1, 0.25 * f.u); Tt(p, HB.hips, 0, -0.6 * f.u, -0.8 * f.u); }   // estocada: se recoge
          break;
        case 'ataque':
          if (f.a === 'andanada') { S(p, HB.uaR, 0, 1.6, -0.05); S(p, HB.faR, 0, 0.1, 0); }
          else if (f.a === 'garfio') { var e = Math.min(1, f.u / 0.12); S(p, HB.uaL, 0, 1.0, 1.9 - 3.4 * e); S(p, HB.faL, 0, 0.6, 0); A(p, HB.torso, 2, 0.3 - 0.7 * e); }
          else if (f.a === 'columpio') { S(p, HB.uaR, 0, 3, -0.1); S(p, HB.uaL, 0, 3, 0.1); S(p, HB.thR, 0, 0.9, 0); S(p, HB.thL, 0, 0.5, 0); S(p, HB.shR, 0, -0.9, 0); S(p, HB.shL, 0, -0.6, 0); }
          else if (f.a === 'red') { S(p, HB.uaR, 0, 1.4, -0.1); S(p, HB.uaL, 0, 1.4, 0.1); S(p, HB.faR, 0, 0.1, 0); S(p, HB.faL, 0, 0.1, 0); }
          else { S(p, HB.uaL, 0, 1.6, 0.05); S(p, HB.faL, 0, 0.05, 0); A(p, HB.torso, 1, -0.35); S(p, HB.thR, 0, 0.9, 0); S(p, HB.shR, 0, -0.5, 0); }   // la estocada
          break;
        case 'mareo':
          S(p, HB.torso, Math.sin(t * 5) * 0.2, -0.1, Math.sin(t * 6) * 0.22); S(p, HB.head, Math.sin(t * 4) * 0.5, 0.25, Math.sin(t * 7) * 0.3);
          S(p, HB.uaR, 0, 0.3, -0.7 - Math.sin(t * 6) * 0.3); S(p, HB.uaL, 0, 0.3, 0.7 - Math.sin(t * 6) * 0.3); Tt(p, HB.hips, Math.sin(t * 6) * 0.8, 0, -0.6); break;
        case 'sentado':   // sentado en el piso, mareado
          Tt(p, HB.hips, 0, 0, -inst.model.d.hip * 0.8); S(p, HB.thR, 0, 1.5, -0.2); S(p, HB.thL, 0, 1.5, 0.2); S(p, HB.shR, 0, 0, 0); S(p, HB.shL, 0, 0, 0);
          S(p, HB.head, Math.sin(t * 3) * 0.3, 0.2, Math.sin(t * 4) * 0.25); S(p, HB.uaR, 0, 0.2, -0.5); S(p, HB.uaL, 0, 0.2, 0.5); break;
        case 'salta':
          S(p, HB.uaR, 0, 2.8, -0.3); S(p, HB.uaL, 0, 2.8, 0.3); S(p, HB.thR, 0, 1.0, 0); S(p, HB.shR, 0, -1.2, 0); S(p, HB.thL, 0, 1.0, 0); S(p, HB.shL, 0, -1.2, 0); break;
      }
      if (cap && f.k !== 'sentado' && f.k !== 'mareo') A(p, HB.head, 1, -0.15);
    };
  }
  var C3BUILD = { panzaeburro: c3buildCapitan, garua: c3buildGarua }, C3SCALE = { panzaeburro: 2.3, garua: 1.95 }, C3ANIM = {};
  function c3tag(b) {
    var G = ACH.G, p = G && G.player, a = b.atk;
    C3ANIM[b.id] = C3ANIM[b.id] || c3animate(b);
    var yaw = a && a.k === 'estocada' && a.t >= a.wind ? Math.atan2(a.dy, a.dx) : b.run && !b.run.jump ? Math.atan2(b.run.ty - b.y, b.run.tx - b.x) : (p ? Math.atan2(p.y - b.y, p.x - b.x) : 0);
    return { kind: 'modelo', key: 'gn:jefe:' + b.id, ent: b, scale: C3SCALE[b.id], turn: true, yaw: yaw, alpha: b.alpha, hurt: b.hurtT > 0, build: C3BUILD[b.id], animate: C3ANIM[b.id] };
  }

  /* ---------------- Dibujo ---------------- */
  function sprSet(id) { try { return M.gnJefe ? M.gnJefe(id) : (M.art && M.art.jefe ? M.art.jefe(id) : null); } catch (e) { return null; } }
  function spr(b) {
    var S = sprSet(b.id); if (!S) return null;
    if (b.down) return S.sentado ? S.sentado[0] : S.idle[0];
    if (b.hurtT > 0) return S.hurt;
    if (b.atk && (b.atk.t < b.atk.wind || b.atk.k === 'columpio' || b.atk.k === 'estocada')) return S.wind;
    return S.idle[Math.floor(b.t * (b.run ? 10 : 5)) % S.idle.length];
  }
  function blit(g, s, x, y, flip) {
    if (!flip) { g.drawImage(s, Math.round(x - s.ax), Math.round(y - s.ay)); return; }
    g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(-1, 1); g.drawImage(s, -s.ax, -s.ay); g.restore();
  }
  function visible() { return J.state === 'pelea' || J.state === 'entrada' || J.state === 'retirada' || J.state === 'espera'; }
  function drawables(G, out) {
    if (!visible()) return;
    var V = (ACH.render && ACH.render.VIEW) || { w: 480, h: 270 }, c = G.cam, pp = ACH.primera && ACH.primera.active && ACH.primera.active() ? 360 : 0;
    // avisos en el piso (debajo de todo)
    warns.forEach(function (w) {
      out.push({ y: -1e5 + (w.y || 0), x: w.x || 0, draw: function (g, cx, cy) {
        if (w.t < 0) return;
        var k = w.t / w.dur, blink = Math.floor(J.t * 12) % 2; g.globalAlpha = 0.22 + 0.35 * k * (blink ? 1 : 0.6); g.fillStyle = w.col || '#ff2e3a';
        if (w.k === 'fila') g.fillRect(Math.round(w.x0 - cx), Math.round(w.y - cy) - 8, Math.round(w.x1 - w.x0), 14);
        else if (w.k === 'arco') { g.beginPath(); g.moveTo(Math.round(w.x - cx), Math.round(w.y - cy)); g.arc(Math.round(w.x - cx), Math.round(w.y - cy), w.r, w.ang - w.half, w.ang + w.half); g.closePath(); g.fill(); }
        else if (w.k === 'linea') { g.save(); g.translate(Math.round(w.x - cx), Math.round(w.y - cy)); g.rotate(Math.atan2(w.dy, w.dx)); g.fillRect(0, -13, w.len, 26); g.restore(); }
        else if (w.k === 'circulo') { var rr = w.r * (0.55 + 0.45 * k); g.beginPath(); g.ellipse(Math.round(w.x - cx), Math.round(w.y - cy), rr, rr * 0.5, 0, 0, TAU); g.fill(); g.globalAlpha = 0.8; g.strokeStyle = w.col || '#ff2e3a'; g.beginPath(); g.ellipse(Math.round(w.x - cx), Math.round(w.y - cy), w.r, w.r * 0.5, 0, 0, TAU); g.stroke(); }
        g.globalAlpha = 1;
      } });
    });
    nets.forEach(function (n) {
      out.push({ y: -1e5 + n.y + 1, x: n.x, draw: function (g, cx, cy) {
        var x = Math.round(n.x - cx), y = Math.round(n.y - cy), a = Math.max(0, 1 - Math.max(0, n.t - 2.5)); g.globalAlpha = a; g.strokeStyle = '#c8b48a'; g.lineWidth = 1;
        for (var i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x + i * 8 - 4, y - 10); g.lineTo(x + i * 8 + 4, y + 10); g.stroke(); g.beginPath(); g.moveTo(x - 20, y + i * 4); g.lineTo(x + 20, y + i * 4); g.stroke(); }
        g.globalAlpha = 1;
      } });
    });
    J.bosses.forEach(function (b) {
      if (b.gone || J.state === 'vencido') return;
      if (b.x < c.x - 80 - pp || b.x > c.x + V.w + 80 + pp || b.y < c.y - 40 - pp || b.y > c.y + V.h + 100 + pp) return;
      out.push({ y: b.y, x: b.x, m3d: c3tag(b), draw: function (g, cx, cy) {
        var x = b.x - cx, y = b.y - cy, sw = b.atk && b.atk.k === 'columpio' && b.atk.t >= b.atk.wind;
        g.fillStyle = 'rgba(20,12,24,.35)'; g.beginPath(); g.ellipse(Math.round(x), Math.round(y), b.f.r + 3 - Math.min(6, b.z / 8), 4, 0, 0, TAU); g.fill();
        if (sw) { g.strokeStyle = '#c8b48a'; g.lineWidth = 1; g.beginPath(); g.moveTo(Math.round(x), Math.round(y - b.z - 52)); g.lineTo(Math.round((b.atk.sx + b.atk.tx) / 2 - cx), Math.round(Math.min(b.atk.sy, b.atk.ty) - cy - 150)); g.stroke(); }
        var s = spr(b), wob = b.stunT > 0 ? Math.round(Math.sin(b.t * 18) * 2) : 0;
        g.globalAlpha = b.alpha;
        if (s) blit(g, s, x + wob, y - b.z, b.flip);
        else { g.fillStyle = b.f.col; g.fillRect(Math.round(x) - 12, Math.round(y - b.z) - 54, 24, 54); }
        g.globalAlpha = 1;
        var top = b.id === 'panzaeburro' ? 74 : 66;
        if (b.stunT > 0 || b.down) { g.fillStyle = '#ffe500'; for (var i = 0; i < 3; i++) { var a = b.t * 5 + i * 2.1; g.fillRect(Math.round(x + Math.cos(a) * 12) - 1, Math.round(y - (b.down ? 46 : top) + Math.sin(a) * 4) - 1, 3, 3); } }
        if (b.enraged && !b.down && J.state === 'pelea') { g.fillStyle = '#ff2e3a'; g.fillRect(Math.round(x) + 8, Math.round(y - b.z - top) + 2, 2, 5); g.fillRect(Math.round(x) + 11, Math.round(y - b.z - top), 2, 5); }
      } });
    });
  }
  function drawTop(g, G, cx, cy) {
    var i;
    for (i = 0; i < shots.length; i++) {
      var s = shots[i]; if (s.t < 0) continue; var x = Math.round(s.x - cx), y = Math.round(s.y - cy);
      g.fillStyle = 'rgba(20,12,24,.35)'; g.fillRect(x - 5, y + 2, 10, 3);
      g.fillStyle = '#1c1a22'; g.fillRect(x - 5, y - 10, 10, 10); g.fillStyle = '#4a4a56'; g.fillRect(x - 4, y - 9, 8, 8); g.fillStyle = '#9a9aa6'; g.fillRect(x - 3, y - 8, 2, 2);
      g.fillStyle = 'rgba(200,200,208,.5)'; g.fillRect(x + 6, y - 7, 8, 2); g.fillRect(x + 8, y - 4, 6, 2);
    }
    // la red en el aire (de la Contramaestre al círculo)
    J.bosses.forEach(function (b) {
      var a = b.atk; if (!a || a.k !== 'red' || a.t < a.wind || a.done) return;
      var k = Math.min(1, (a.t - a.wind) / a.fly), nx = b.x + (a.tx - b.x) * k, ny = b.y - 30 + (a.ty - b.y + 30) * k - Math.sin(k * Math.PI) * 30;
      var X = Math.round(nx - cx), Y = Math.round(ny - cy), r = 6 + 10 * k; g.strokeStyle = '#c8b48a'; g.lineWidth = 1;
      g.beginPath(); g.ellipse(X, Y, r, r * 0.6, 0, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(X - r, Y); g.lineTo(X + r, Y); g.moveTo(X, Y - r * 0.6); g.lineTo(X, Y + r * 0.6); g.stroke();
    });
    for (i = 0; i < parts.length; i++) {
      var q = parts[i], k2 = q.t / 0.5; g.globalAlpha = 1 - k2; g.strokeStyle = '#ffe500'; g.lineWidth = 2;
      if (q.arc !== undefined) { g.beginPath(); g.arc(Math.round(q.x - cx), Math.round(q.y - cy - 10), 30 + 10 * k2, q.arc - 1, q.arc + 1); g.stroke(); }
      else { g.beginPath(); g.ellipse(Math.round(q.x - cx), Math.round(q.y - cy), q.ring * (0.4 + 0.6 * k2) + 4, (q.ring * (0.4 + 0.6 * k2) + 4) * 0.48, 0, 0, TAU); g.stroke(); }
    }
    g.globalAlpha = 1; g.lineWidth = 1;
    if (!texts.length) return;
    var lat = !/^(ja)/.test((ACH.i18n && ACH.i18n.get && ACH.i18n.get()) || 'es');
    g.font = lat ? '7px Silkscreen, monospace' : '8px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (i = 0; i < texts.length; i++) {
      var t = texts[i], xx = Math.round(t.x - cx), yy = Math.round(t.y - cy - t.t * 10);
      g.globalAlpha = Math.max(0, 1 - t.t / 1.6); g.fillStyle = '#131015'; g.fillText(t.s, xx + 1, yy + 1); g.fillStyle = t.col; g.fillText(t.s, xx, yy);
    }
    g.globalAlpha = 1; g.textAlign = 'start'; g.textBaseline = 'alphabetic';
  }

  function backToWait() {
    resetBosses(); J.state = 'espera'; closeGate(false); showBar(false);
  }
  M.register({
    name: 'jefe',
    reset: function (G) { resetBosses(); hinted = {}; J.state = flag('jefe') ? 'vencido' : 'espera'; ensureGate(); closeGate(false); showBar(false); if (G && G.player) G.player.gnRedT = 0; },
    onRespawn: function (G) {
      if (G && G.player) G.player.gnRedT = 0;
      if (J.state === 'pelea' || J.state === 'entrada') { backToWait(); toast('¡Los piratas te esperan de nuevo en el alcázar!'); }
    },
    update: update,
    speedMul: function (G) { var p = G.player; return p && p.gnRedT > 0 ? 0.5 : 1; },
    mood: function () { return J.state === 'pelea' ? { m: 'horde' } : null; },
    onSwing: onSwing, onProjectile: onProjectile, drawables: drawables, drawTop: drawTop
  });
  if (M.on) {
    M.on('skip', function (what) { if (what === 'jarcia' || what === 'cofa' || what === 'final') { J.state = 'vencido'; closeGate(false); showBar(false); shots.length = 0; warns.length = 0; } });
    M.on('tp', function () { if (J.state === 'pelea' || J.state === 'entrada') { var G = ACH.G, p = G && G.player; if (p && !inArena(p.x, p.y)) backToWait(); } });
  }
  J.start = start;
  J.canonazo = canonazo;
  J.win = function () {
    var G = ACH.G; if (!G) return null; if (J.state === 'vencido' || J.state === 'retirada') return J.state;
    if (J.state !== 'pelea') { resetBosses(); J.state = 'pelea'; closeGate(true); showBar(true); }
    J.bosses.forEach(function (b) { b.down = true; b.hp = 0; b.atk = null; });
    retirada(G); return 'win';
  };
  J.info = function () { return { state: J.state, bosses: J.bosses.map(function (b) { return { id: b.id, hp: Math.round(b.hp * 10) / 10, hpMax: b.hpMax, atk: b.atk ? b.atk.k : null, stun: b.stunT > 0, down: b.down, enraged: b.enraged, x: Math.round(b.x), y: Math.round(b.y), z: Math.round(b.z) }; }), shots: shots.length, warns: warns.length, nets: nets.length }; };
  ACH.debug = ACH.debug || {};
  var DB = ACH.debug.gn = ACH.debug.gn || {};
  DB.jefe = {
    start: start, win: J.win, state: J.info, canonazo: function (id) { var b = J.bosses[id === 'garua' ? 1 : 0]; return canonazo(b.x, b.y - 14); },
    hp: function (id, n) { var b = J.bosses[id === 'garua' ? 1 : 0]; b.hp = Math.max(0.1, +n || 1); syncBar(); return J.info(); },
    tumbar: function (id) { var G = ACH.G, b = J.bosses[id === 'garua' ? 1 : 0]; if (G && J.state === 'pelea' && active(b)) { b.hp = 0.1; damage(G, b, 1); } return J.info(); },
    warns: function () { return warns; }, shots: function () { return shots; }, bosses: function () { return J.bosses; },   // para el bot de balance
    atk: function (id, k) { var G = ACH.G, b = J.bosses[id === 'garua' ? 1 : 0]; if (G && J.state === 'pelea' && active(b)) begin(G, b, k); return J.info(); }
  };
})();
