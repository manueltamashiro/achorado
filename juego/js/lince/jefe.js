/* ACHORADO — js/lince/jefe.js: los dos jefes de Lince (LINCE.md §7), uno detrás del otro, cada uno en su arena.
     LA CASERITA MAYOR (vida ~40) — Plaza Pedro Ruiz Gallo (la arena 'plaza' de mundo.js):
       ¡CASERO, CASERO!: tres abanicos de choclos, uno tras otro, apuntados adonde estás (abanico de aviso en el piso) ·
       CARRETILLAZO: tres carritos de mercado en paralelo (tres franjas de aviso; hay que meterse entre ellas) ·
       LA YAPA: al 66 % y al 33 % llama caseras y un carretillero · BALANZAZO: de cerca, un arco con la balanza de fierro; si falla,
       queda ATASCADA 1,5 s (daño ×1,5).
     EL INVICTO (vida ~48) — el local de torneos del 2.º piso del CC Arenales (la arena 'torneo'), con cartel ROUND 1 / ROUND 2 y la barra
       de juego de peleas (Alexander a la izquierda, el Invicto a la derecha):
       COMBO: tres golpes en cadena (tres círculos de aviso que se encienden uno tras otro); si los esquivas todos queda en LAG 2 s (daño ×2) ·
       ESPECIAL: una onda que cruza la sala de lado a lado por una franja (en el ROUND 2, dos franjas): sal de la franja o salta (C) ·
       HINCHADA: al pasar al ROUND 2 (50 %) llama gamers y cosplayers; mientras quede hinchada en la sala, se cura de a poquito ·
       RAGE QUIT: al 15 % voltea la mesa: sillas gamer rodando por tres carriles (franjas de aviso).
   - Todo ataque se avisa en el piso antes. Al entrar a la arena la reja se cierra; si Alexander muere, se abre y el jefe vuelve a empezar.
   - Dificultad (ACH.dif): vida, velocidad, espera entre ataques y tiempo de aviso (M.lnDif().wind de zombis.js).
   - Al caer: la despedida (ACH.despedida 'caseritamayor' / 'invicto', js/lince/despedida.js; sin ella, un diálogo) y la pista
     cura-15b / cura-15c. El Invicto, además, te da la torre gamer (arcade.js M.torre.give).
   API: ACH.ln.jefe = { state, cur, done{}, start(id), win(), markDone(id), info() }   Debug: ACH.debug.ln.jefe */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var M = ACH.ln = ACH.gn = ACH.pl = ACH.jm = ACH.ln || ACH.gn || ACH.jm || {}; M.systems = M.systems || [];
  if (!M.register) M.register = function (s) { if (M.systems.indexOf(s) < 0) M.systems.push(s); return s; };
  var TAU = Math.PI * 2;

  var FICHAS = {
    caseritamayor: { id: 'caseritamayor', name: 'LA CASERITA MAYOR', hp: 40, speed: 22, r: 14, contact: 7, col: '#c83a8a', home: [80.5, 26.5], arena: 'plaza', top: 72,
      lines: { casero: ['¡Casero, casero! ¡Choclo gordito!', '¡A sol la mano, casero!', '¡Llévate tu choclito!'], carretillazo: '¡Abran paso, que pasa la carretilla!', yapa: '¡Mi yapa! ¡Caseras, vengan!', balanza: ['¡Te peso, casero!', '¡Kilo exacto!'], atascada: '¡Ay, se me trabó la balanza!', cae: '¡Ay, mis rodillas… cuarenta años parada en el puesto!' } },
    invicto: { id: 'invicto', name: 'EL INVICTO', hp: 48, speed: 42, r: 11, contact: 7, col: '#7a3aff', home: [95, 59], arena: 'torneo', top: 70,
      lines: { combo: ['¡Combo!', '¡Arriba, abajo, izquierda!', '¡Toma este combo!'], especial: '¡ESPECIAL!', lag: '¡LAG! ¡Se me trabó el mando!', hinchada: '¡Hinchada! ¡Aliéntenme!', rage: '¡RAGE QUIT! ¡Esto está roto!', cae: 'No… no puede ser… perdí.' } }
  };
  var ENTRADA = {
    caseritamayor: [
      { quien: 'caseritamayor', nombre: 'LA CASERITA MAYOR', cara: 'habla', texto: '¡Casero, casero! ¿Qué va a llevar? ¡Choclo gordito, a sol la mano!' },
      { quien: 'alexander', cara: 'serio', texto: 'Solo quiero pasar, señora. Voy al Arenales.' },
      { quien: 'caseritamayor', nombre: 'LA CASERITA MAYOR', cara: 'habla', texto: '¿Sin comprar nada? ¡En mi plaza nadie pasa sin llevarse su yapa!' },
      { quien: 'alexander', cara: 'picaro', texto: 'Entonces cóbreme en canciones.' }
    ],
    invicto: [
      { quien: 'invicto', nombre: 'EL INVICTO', cara: 'habla', texto: 'Nuevo retador… ¿Sabes cuántas partidas llevo sin perder? Ni yo. Por eso me dicen El Invicto.' },
      { quien: 'alexander', cara: 'serio', texto: 'Vengo por una de esas máquinas. Es para la cura.' },
      { quien: 'invicto', nombre: 'EL INVICTO', cara: 'habla', texto: 'Si la quieres, gánamela. Al mejor de dos rounds. ¿Listo?' },
      { quien: 'alexander', cara: 'picaro', texto: 'Yo no juego con mando. Juego con guitarra.' }
    ]
  };
  var FIN = {
    caseritamayor: [
      { quien: 'caseritamayor', cara: 'triste', texto: 'Cuarenta años vendiendo en este barrio, hijito… y hoy le tiré choclos a un cliente.' },
      { quien: 'caseritamayor', cara: 'serio', texto: 'Los muchachos se llevaron las computadoras de las cabinas. Al Arenales, a su campeonato.' }
    ],
    invicto: [
      { quien: 'invicto', cara: 'triste', texto: 'Nunca nadie me había ganado… GG, causa.' },
      { quien: 'invicto', cara: 'serio', texto: 'Llévate la máquina. Tus doctores la necesitan más que yo.' }
    ]
  };
  var CURA = {
    caseritamayor: ['cura-15b', 'Las computadoras, al Arenales', 'La Caserita Mayor me contó que los fans saquearon las computadoras de las cabinas de internet y se las llevaron al CC Arenales, para su campeonato. La máquina de torneo que necesita la Dra. Quispe tiene que estar allá.'],
    invicto: ['cura-15c', 'La torre gamer, al Morro Solar', 'El Invicto me dio su torre gamer. Hay que llevarla al laboratorio del Morro Solar, en Chorrillos: Don Lucho me espera con la combi al otro lado del Parque Castilla.']
  };
  var DROPS = {
    caseritamayor: [{ id: 'sencillo', n: 10 }, { id: 'choclo', n: 2 }, { id: 'jugoMaracuya', n: 1 }],
    invicto: [{ id: 'sencillo', n: 12 }, { id: 'ramen', n: 1 }, { id: 'kimbap', n: 1 }]
  };
  var XP = { caseritamayor: 120, invicto: 160 };

  var J = { state: 'espera', t: 0, cur: null, b: null, done: { caseritamayor: false, invicto: false } };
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
  function hurtP(G, dmg, fx, fy, f, stun) {
    var p = G.player, E = ACH.ent; if (p.mercyT > 0) return false;
    var o = { push: { x: p.x - fx, y: p.y - fy, f: f || 26 }, src: 'jefe' }; if (stun) o.stun = stun;
    if (E && E.hurtPlayer) return E.hurtPlayer(G, dmg, o); p.hp = Math.max(0, p.hp - dmg); return true;
  }
  function difId() { try { return ACH.dif && ACH.dif.get ? ACH.dif.get() : 'achorado'; } catch (e) { return 'achorado'; } }
  var DIFK = { papaya: { hp: 0.8, sp: 0.8, cd: 1.35 }, tranqui: { hp: 0.9, sp: 0.9, cd: 1.15 }, achorado: { hp: 1, sp: 1, cd: 1 }, bravazo: { hp: 1.15, sp: 1.1, cd: 0.85 } };
  function dk() { return DIFK[difId()] || DIFK.achorado; }
  var ADDS = { papaya: 2, tranqui: 2, achorado: 3, bravazo: 4 };
  function windK(b) { var w = (M.lnDif ? M.lnDif().wind : 1) || 1; return Math.max(0.75, w) * (b && b.rage ? 0.85 : 1); }
  function dmgMul() { var D = ACH.dif, m = D && typeof D.bossDmgMul === 'function' ? +D.bossDmgMul() : 1; return m > 0 && isFinite(m) ? m : 1; }
  var texts = [], shots = [], warns = [], parts = [];
  function addText(s, x, y, col) { texts.push({ s: tr(s), x: x, y: y, t: 0, col: col || '#ffe500' }); if (texts.length > 7) texts.shift(); }
  function sayLine(b, s) { var ok = M.say ? M.say(s, { who: 'zombie', x: b.x, y: b.y }, s) : false; if (!ok) addText(s, b.x, b.y - 84, '#f3efe2'); }
  function pickLine(L) { return Array.isArray(L) ? L[Math.floor(Math.random() * L.length)] : L; }
  function arenaOf(id) { var A = W().arenas || {}; return A[FICHAS[id].arena] || W().arena; }
  function A0() { return J.cur ? arenaOf(J.cur) : W().arena; }
  function inArena(x, y, pad) { var A = A0(), q = pad || 0; return !!A && x >= A.x0 + q && x < A.x1 - q && y >= A.y0 + q && y < A.y1 - q; }
  function nextId() { return !J.done.caseritamayor ? 'caseritamayor' : !J.done.invicto ? 'invicto' : null; }

  /* ---------------- Las rejas de las arenas ---------------- */
  var GATES = {};
  function gatesOf(key) {
    var A = (W().arenas || {})[key], D = W().dynSolids; if (!A || !D) return [];
    var L = GATES[key];
    if (L && L.length && D.indexOf(L[0]) >= 0) return L;
    L = GATES[key] = [];
    [A.gate, A.gate2].forEach(function (q) { if (!q) return; var g = { x0: q.x0, y0: q.y0, x1: q.x1, y1: q.y1, off: true, jmGate: true, jefa: true, lnGate: key }; D.push(g); L.push(g); });
    return L;
  }
  function closeGates(key, on) { gatesOf(key).forEach(function (g) { g.off = !on; }); }
  function openAll() { closeGates('plaza', false); closeGates('torneo', false); }

  /* ---------------- Barras (HTML): la de la Caserita y la de juego de peleas del Invicto ---------------- */
  var UI = { bar: null, fight: null, banner: null };
  function css() {
    if (UI.css) return; UI.css = true;
    var st = document.createElement('style');
    st.textContent = '#lnBossBar{position:absolute;left:50%;top:calc(var(--u)*31);transform:translateX(-50%) rotate(-1deg);z-index:5;pointer-events:none;display:none;width:calc(var(--u)*170);background:#131015;border:var(--u) solid #ffe500;box-shadow:calc(var(--u)*2) calc(var(--u)*2) 0 #c83a8a;padding:calc(var(--u)*2) calc(var(--u)*3);text-align:center}' +
      '#lnBossBar.on{display:block}#lnBossBar .jn{font-family:var(--display);font-size:calc(var(--u)*5);line-height:1;color:#ffe500;text-shadow:var(--u) var(--u) 0 #c8202a;margin-bottom:calc(var(--u)*1.5)}' +
      '#lnBossBar .jb{position:relative;height:calc(var(--u)*4);background:#2a2630;border:var(--u) solid #000}#lnBossBar .jb i{position:absolute;left:0;top:0;bottom:0;width:100%;background:#ff2e88;transition:width .15s linear}' +
      '#lnBossBar.hit .jb i{background:#fff6b0}#lnBossBar.stun .jn{color:#3ad6ff}' +
      '#lnFight{position:absolute;left:50%;top:calc(var(--u)*29);transform:translateX(-50%);z-index:5;pointer-events:none;display:none;width:calc(var(--u)*236);align-items:center;gap:calc(var(--u)*3)}' +
      '#lnFight.on{display:flex}#lnFight .fs{flex:1;display:flex;flex-direction:column;gap:calc(var(--u)*1)}#lnFight .fs.r{align-items:flex-end}' +
      '#lnFight .fn{font-family:var(--display);font-size:calc(var(--u)*4.6);line-height:1;color:#ffe500;text-shadow:var(--u) var(--u) 0 #131015,calc(var(--u)*-1) calc(var(--u)*-1) 0 #131015;white-space:nowrap}' +
      '#lnFight .fb{position:relative;width:100%;height:calc(var(--u)*6);background:#c8202a;border:var(--u) solid #f2f2f2;box-shadow:0 0 0 var(--u) #131015;transform:skewX(-14deg)}#lnFight .fs.r .fb{transform:skewX(14deg)}' +
      '#lnFight .fb i{position:absolute;top:0;bottom:0;width:100%;background:linear-gradient(#ffe500,#f0a020);transition:width .12s linear}#lnFight .fs.l .fb i{right:0}#lnFight .fs.r .fb i{left:0}' +
      '#lnFight.hit .fs.r .fb i{background:#fff6b0}#lnFight .pips{display:flex;gap:calc(var(--u)*1.5)}#lnFight .pips b{width:calc(var(--u)*3);height:calc(var(--u)*3);border:var(--u) solid #f2f2f2;background:#131015;transform:rotate(45deg)}#lnFight .pips b.w{background:#3ad6ff}' +
      '#lnFight .vs{flex:0 0 auto;font-family:var(--display);font-size:calc(var(--u)*8);color:#ff2e88;text-shadow:var(--u) var(--u) 0 #131015}' +
      '#lnBanner{position:absolute;left:0;right:0;top:38%;z-index:6;pointer-events:none;text-align:center;font-family:var(--display);font-size:calc(var(--u)*22);color:#ffe500;text-shadow:calc(var(--u)*2) calc(var(--u)*2) 0 #c8202a,calc(var(--u)*-1) calc(var(--u)*-1) 0 #131015;opacity:0;transform:scale(1.6);transition:opacity .2s,transform .25s}' +
      '#lnBanner.on{opacity:1;transform:scale(1)}#lnBanner small{display:block;font-size:calc(var(--u)*7);color:#3ad6ff;text-shadow:var(--u) var(--u) 0 #131015}' +
      'body.ln-pelea #toasts{top:calc(var(--u)*52)}body.ln-pelea.opt-txtbig #toasts{top:calc(var(--u)*56)}';
    document.head.appendChild(st);
  }
  function stage() { return document.getElementById('stage'); }
  function barEl() {
    if (UI.bar) return UI.bar; var s = stage(); if (!s) return null; css();
    var d = document.createElement('div'); d.id = 'lnBossBar'; d.setAttribute('data-ui', ''); s.appendChild(d); UI.bar = d; return d;
  }
  function fightEl() {
    if (UI.fight) return UI.fight; var s = stage(); if (!s) return null; css();
    var d = document.createElement('div'); d.id = 'lnFight'; d.setAttribute('data-ui', ''); s.appendChild(d); UI.fight = d; return d;
  }
  function bannerEl() {
    if (UI.banner) return UI.banner; var s = stage(); if (!s) return null; css();
    var d = document.createElement('div'); d.id = 'lnBanner'; d.setAttribute('data-ui', ''); s.appendChild(d); UI.banner = d; return d;
  }
  function banner(txt, sub, ms) {
    var d = bannerEl(); if (!d) return;
    d.innerHTML = tr(txt) + (sub ? '<small>' + tr(sub) + '</small>' : '');
    d.classList.add('on'); clearTimeout(d._to); d._to = setTimeout(function () { d.classList.remove('on'); }, ms || 1400);
    UI.bannerTxt = txt; UI.bannerT = (ms || 1400) / 1000;
  }
  function showBar(on) {
    var b = J.b, inv = b && b.id === 'invicto';
    var bar = barEl(), fi = fightEl();
    if (bar) { bar.classList.toggle('on', !!(on && !inv)); if (on && !inv) bar.innerHTML = '<div class="jn">' + tr(b.f.name) + '</div><div class="jb"><i></i></div>'; }
    if (fi) {
      fi.classList.toggle('on', !!(on && inv));
      if (on && inv) fi.innerHTML = '<div class="fs l"><span class="fn">ALEXANDER</span><div class="fb"><i></i></div><span class="pips"><b></b><b></b></span></div><span class="vs">VS</span>' +
        '<div class="fs r"><span class="fn">' + tr(b.f.name) + '</span><div class="fb"><i></i></div><span class="pips"><b></b><b></b></span></div>';
    }
    document.body.classList.toggle('ln-pelea', !!on);
    syncBar();
  }
  function syncBar() {
    var b = J.b; if (!b) return;
    var pct = Math.max(0, Math.round(1000 * b.hp / b.hpMax) / 10) + '%';
    if (b.id !== 'invicto') {
      var bar = UI.bar; if (!bar) return; var f = bar.querySelector('i'); if (f) f.style.width = pct;
      bar.classList.toggle('stun', b.stunT > 0); return;
    }
    var fi = UI.fight; if (!fi) return;
    var G = ACH.G, p = G && G.player, hpM = (ACH.ent && ACH.ent.CFG && ACH.ent.CFG.hpMax) || 100;
    var bars = fi.querySelectorAll('.fb i');
    if (bars[0] && p) bars[0].style.width = Math.max(0, Math.min(100, Math.round(100 * p.hp / hpM))) + '%';
    // el Invicto: cada round es media barra llena (round 1 = la mitad de arriba de su vida, round 2 = la de abajo)
    var half = b.hpMax / 2, inRound = b.round === 1 ? (b.hp - half) / half : b.hp / half;
    if (bars[1]) bars[1].style.width = Math.max(0, Math.min(100, Math.round(100 * inRound))) + '%';
    var pips = fi.querySelectorAll('.fs.l .pips b'); if (pips[0]) pips[0].classList.toggle('w', b.round >= 2);
    if (pips[1]) pips[1].classList.toggle('w', b.down);
  }
  function flashBar() { var el = J.b && J.b.id === 'invicto' ? UI.fight : UI.bar; if (!el) return; el.classList.add('hit'); clearTimeout(el._to); el._to = setTimeout(function () { el.classList.remove('hit'); }, 90); }

  /* ---------------- Ciclo ---------------- */
  function makeBoss(id) {
    var f = FICHAS[id], k = dk(), hp = Math.round(f.hp * k.hp), h = { x: f.home[0] * T(), y: f.home[1] * T() };
    return { id: id, f: f, x: h.x, y: h.y, z: 0, hp: hp, hpMax: hp, flip: true, atk: null, cd: 2.2, hurtT: 0, stunT: 0, stuck: false, lag: false, down: false, contactCD: 0, t: Math.random() * 3,
      alpha: 1, yapa: 0, round: 1, rage: false, invulT: 0, sit: false };
  }
  function start(id) {
    var G = ACH.G; id = id || nextId(); if (!G || !id || !FICHAS[id]) return J.state;
    if (J.state === 'pelea' || J.state === 'entrada' || J.state === 'muriendo') return J.state;
    if (J.done[id]) return 'vencido';
    J.cur = id; W().arena = arenaOf(id);
    J.b = makeBoss(id); shots.length = 0; warns.length = 0; parts.length = 0; texts.length = 0;
    J.state = 'entrada'; closeGates(FICHAS[id].arena, true);
    sfx('boss.intro', { x: J.b.x, y: J.b.y });
    var go = function () {
      if (J.state !== 'entrada') return; J.state = 'pelea'; showBar(true);
      if (id === 'invicto') { banner('ROUND 1', '¡PELEA!', 1500); J.b.invulT = 1.2; J.b.cd = 2.2; }
      else toast('LA CASERITA MAYOR');
      try { if (ACH.objetivo && ACH.objetivo.set) ACH.objetivo.set(id === 'invicto' ? 'Gánale al Invicto: esquiva el combo y castiga el LAG' : 'Vence a la Caserita Mayor: si falla el balanzazo, se atasca'); } catch (e) { /* nada */ }
    };
    if (M.talk) M.talk(ENTRADA[id], go, { id: 'ln.jefe.' + id }); else go();
    return J.state;
  }

  /* ---------------- Ataques ---------------- */
  function pick(G, b) {
    var p = G.player, d = dist(b.x, b.y, p.x, p.y), r = Math.random();
    if (b.id === 'caseritamayor') {
      if (d < 58) return r < 0.6 ? 'balanza' : r < 0.8 ? 'casero' : 'carretillazo';
      return r < 0.55 ? 'casero' : 'carretillazo';
    }
    if (b.rage && r < 0.35) return 'sillas';
    r = Math.random();
    if (d < 80) return r < 0.6 ? 'combo' : 'especial';
    return r < 0.5 ? 'especial' : 'combo';
  }
  function begin(G, b, k) {
    var p = G.player, A = A0(), w = windK(b);
    var a = { k: k, t: 0, wind: 0.6 * w, done: false };
    if (k === 'casero') {   // tres abanicos, uno tras otro, cada uno apuntado adonde estás en ese momento
      a.wind = Math.max(0.55, 0.7 * w); a.fans = []; a.next = 0; a.every = 0.55 * Math.max(0.85, w); a.n = (difId() === 'papaya' || difId() === 'tranqui') ? 2 : 3;
      sayLine(b, pickLine(b.f.lines.casero));
    } else if (k === 'carretillazo') {
      a.wind = Math.max(0.65, 0.85 * w);
      var ang = Math.atan2(p.y - b.y, p.x - b.x); a.dx = Math.cos(ang); a.dy = Math.sin(ang);
      var nx = -a.dy, ny = a.dx; a.lanes = [-54, 0, 54].map(function (o) { return { x: b.x + nx * o - a.dx * 10, y: b.y + ny * o - a.dy * 10 }; });
      a.lanes.forEach(function (l, i) { warns.push({ k: 'linea', x: l.x, y: l.y, dx: a.dx, dy: a.dy, len: 300, w: 24, t: -i * 0.08, dur: a.wind + 0.5, col: '#ffb020' }); });
      sayLine(b, b.f.lines.carretillazo);
    } else if (k === 'balanza') {
      a.wind = Math.max(0.6, 0.75 * w); a.ang = Math.atan2(p.y - b.y, p.x - b.x);
      warns.push({ k: 'arco', x: b.x, y: b.y, ang: a.ang, r: 56, half: 1.0, t: 0, dur: a.wind });
      if (Math.random() < 0.6) sayLine(b, pickLine(b.f.lines.balanza));
    } else if (k === 'combo') {   // tres golpes en cadena: los círculos se encienden en orden
      a.wind = Math.max(0.55, 0.7 * w); a.gap = Math.max(0.32, 0.38 * Math.max(0.85, w));
      var ang2 = Math.atan2(p.y - b.y, p.x - b.x), px0 = p.x, py0 = p.y, ux = Math.cos(ang2), uy = Math.sin(ang2), vx = -uy, vy = ux;
      a.hits = [{ x: px0, y: py0 }, { x: px0 + ux * 22 + vx * 32, y: py0 + uy * 22 + vy * 32 }, { x: px0 + ux * 22 - vx * 32, y: py0 + uy * 22 - vy * 32 }];
      a.hits.forEach(function (h, i) {
        h.x = Math.max(A.x0 + 18, Math.min(A.x1 - 18, h.x)); h.y = Math.max(A.y0 + 18, Math.min(A.y1 - 14, h.y));
        warns.push({ k: 'circulo', x: h.x, y: h.y, r: 22, t: -i * 0.12, dur: a.wind + a.gap * i + 0.12, col: i ? '#ff7a2e' : '#ff2e3a', num: i + 1 });
      });
      a.i = 0; a.hitAny = false; a.from = { x: b.x, y: b.y };
      sayLine(b, pickLine(b.f.lines.combo));
    } else if (k === 'especial') {   // una onda de lado a lado por una franja (dos en el ROUND 2)
      a.wind = Math.max(0.75, 0.95 * w);
      var y0 = Math.max(A.y0 + 20, Math.min(A.y1 - 16, p.y));
      a.rows = b.round >= 2 ? [y0, y0 + (y0 + 60 < A.y1 - 16 ? 60 : -60)] : [y0];
      a.fromL = b.x > (A.x0 + A.x1) / 2;   // sale del lado del Invicto
      a.rows.forEach(function (y, i) { warns.push({ k: 'fila', x0: A.x0, x1: A.x1, y: y, t: -i * 0.1, dur: a.wind, col: '#3ad6ff' }); });
      sayLine(b, b.f.lines.especial);
    } else if (k === 'sillas') {   // RAGE QUIT: sillas gamer rodando por tres carriles
      a.wind = Math.max(0.75, 0.9 * w);
      var ys = [], yy = A.y0 + 30 + Math.random() * 30; while (yy < A.y1 - 20) { ys.push(yy); yy += 66; }
      a.rows = ys; a.fromR = b.x > (A.x0 + A.x1) / 2;
      ys.forEach(function (y, i) { warns.push({ k: 'fila', x0: A.x0, x1: A.x1, y: y, t: -i * 0.08, dur: a.wind, col: '#ff2e88' }); });
      sayLine(b, '¡Toma, toma, toma!');
    }
    b.atk = a; b.flip = p.x < b.x;
    sfx('boss.wind', { x: b.x, y: b.y });
  }
  function choclo(b, ang, sp) { shots.push({ x: b.x + Math.cos(ang) * 12, y: b.y - 2 + Math.sin(ang) * 8, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, t: 0, life: 170 / sp, dmg: 6, r: 6, k: 'choclo', rot: Math.random() * 6 }); }
  function updateAtk(G, b, dt) {
    var a = b.atk, p = G.player, A = A0(); a.t += dt;
    if (a.k === 'casero') {
      // los abanicos: cada uno con su aviso (arco) y luego su ráfaga de choclos
      while (a.fans.length < a.n && a.t >= a.next) {
        var ang = Math.atan2(p.y - b.y, p.x - b.x), f = { ang: ang, t0: a.t, fired: false };
        a.fans.push(f); a.next += a.every;
        warns.push({ k: 'arco', x: b.x, y: b.y - 2, ang: ang, r: 180, half: 0.32, t: 0, dur: a.wind, col: '#ffe500' });
        b.flip = p.x < b.x;
      }
      a.fans.forEach(function (f2) {
        if (f2.fired || a.t - f2.t0 < a.wind) return;
        f2.fired = true; for (var i = -2; i <= 2; i++) choclo(b, f2.ang + i * 0.14, 190 + Math.abs(i) * 6);
        sfx('throw.choclo', { x: b.x, y: b.y });
      });
      if (a.fans.length >= a.n && a.fans.every(function (f3) { return f3.fired; })) b.atk = null;
      return;
    }
    if (a.t < a.wind) { if (a.k === 'balanza' || a.k === 'especial' || a.k === 'sillas') b.flip = p.x < b.x; return; }
    var u = a.t - a.wind;
    if (a.k === 'carretillazo') {
      if (!a.done) {
        a.done = true;
        a.lanes.forEach(function (l, i) { shots.push({ x: l.x, y: l.y, vx: a.dx * 230, vy: a.dy * 230, t: -i * 0.08, life: 1.6, dmg: 10, r: 10, k: 'carrito', stun: 0.3 }); });
        sfx('kick.cart', { x: b.x, y: b.y }); if (ACH.fx && ACH.fx.shake) { try { ACH.fx.shake(2, 0.15); } catch (e) { /* nada */ } }
      }
      if (u > 0.5) b.atk = null; return;
    }
    if (a.k === 'balanza') {
      if (!a.done) {
        a.done = true; sfx('swing', { x: b.x, y: b.y }); parts.push({ x: b.x, y: b.y, t: 0, arc: a.ang });
        var d = dist(b.x, b.y, p.x, p.y), da = Math.abs(wrapA(Math.atan2(p.y - b.y, p.x - b.x) - a.ang));
        if (p.hp > 0 && d < 58 && da < 1.05 && !(p.z > 6)) { hurtP(G, 12, b.x, b.y, 60); a.hitP = true; }
        if (!a.hitP) {   // falló: la balanza se clava en el piso
          b.stunT = 1.5; b.stuck = true; b.atk = null; addText('¡ATASCADA!', b.x, b.y - 84, '#3ad6ff'); sayLine(b, b.f.lines.atascada);
          parts.push({ x: b.x + Math.cos(a.ang) * 30, y: b.y + Math.sin(a.ang) * 18, t: 0, ring: 18 }); if (ACH.fx && ACH.fx.shake) { try { ACH.fx.shake(3, 0.2); } catch (e2) { /* nada */ } }
          hint('atascada', '¡La balanza se trabó! Pégale ahora: daño ×1,5.');
          return;
        }
      }
      if (u > 0.4) b.atk = null; return;
    }
    if (a.k === 'combo') {
      var i = Math.min(2, Math.floor(u / a.gap)), h = a.hits[a.i];
      if (a.i < 3) {
        var k0 = Math.min(1, (u - a.i * a.gap) / 0.12), from = a.i === 0 ? a.from : a.hits[a.i - 1];
        b.x = from.x + (h.x - from.x) * k0; b.y = from.y + (h.y - from.y) * k0 - 4; b.flip = h.x < from.x;
        if (k0 >= 1 && !h.done) {
          h.done = true; parts.push({ x: h.x, y: h.y, t: 0, ring: 22 }); sfx('hit.punch', { x: h.x, y: h.y });
          if (p.hp > 0 && dist(h.x, h.y, p.x, p.y) < 22 && !(p.z > 6)) { hurtP(G, 7, h.x, h.y, 40); a.hitAny = true; }
          addText(['¡PAM!', '¡PUM!', '¡KAPOW!'][a.i], h.x, h.y - 40, '#ffe500');
          a.i++;
        }
      }
      if (i >= 2 && a.i >= 3) {
        b.atk = null;
        var W0 = W(); if (W0.collideCircle && W0.collideCircle(b.x, b.y, b.f.r)) { var hm = b.f.home; b.x = hm[0] * T(); b.y = hm[1] * T(); }
        if (!a.hitAny) { b.stunT = 2; b.lag = true; addText('LAG', b.x, b.y - 80, '#3ad6ff'); sayLine(b, b.f.lines.lag); hint('lag', '¡LAG! Esquivaste todo el combo: pégale ahora, daño ×2.'); }
      }
      return;
    }
    if (a.k === 'especial' || a.k === 'sillas') {
      if (!a.done) {
        a.done = true;
        var left = a.k === 'especial' ? a.fromL : a.fromR;
        a.rows.forEach(function (y, n) {
          var x0 = left ? A.x1 - 4 : A.x0 + 4, vx = left ? -1 : 1;
          if (a.k === 'especial') shots.push({ x: x0, y: y, vx: vx * 300, vy: 0, t: -n * 0.1, life: 2, dmg: 9, r: 10, k: 'onda' });
          else shots.push({ x: x0, y: y, vx: vx * 210, vy: 0, t: -n * 0.15, life: 2.6, dmg: 8, r: 10, k: 'silla', stun: 0.2 });
        });
        sfx(a.k === 'especial' ? 'boss.shot' : 'kick.cart', { x: b.x, y: b.y });
      }
      if (u > 0.6) b.atk = null; return;
    }
    b.atk = null;
  }
  var hinted = {};
  function hint(k, s) { if (hinted[k]) return; hinted[k] = true; toast(s); }
  function yapa(G, b) {
    var Z = M.zombis; if (!Z || !Z.spawn) return;
    var A = A0(), pts = [[A.x0 + 40, A.y0 + 140], [A.x1 - 40, A.y0 + 140], [A.x0 + 40, A.y1 - 30], [A.x1 - 40, A.y1 - 30]];
    // cuántos llegan depende de la dificultad (Papaya/Tranqui 2 · Achorado 3 · Bravazo 4); vienen con menos vida que los de la calle
    var n = ADDS[difId()] || 3;
    var types = (b.id === 'caseritamayor' ? (b.yapa >= 2 ? ['ln_carretillero', 'ln_casera', 'ln_casera', 'ln_carretillero'] : ['ln_casera', 'ln_casera', 'ln_casera', 'ln_casera'])
      : ['ln_gamer', 'ln_cosplayer', 'ln_gamer', 'ln_cosplayer']).slice(0, n);
    types.forEach(function (ty, i) {
      var q = pts[i % pts.length], z = null;
      for (var tries = 0; tries < 6 && !z; tries++) z = Z.spawn(ty, q[0] + rand(-20, 20), q[1] + rand(-16, 16));
      if (z) { z.lnHinchada = b.id; z.state = 'perseguir'; if (z.hpMax > 1.5) { z.hpMax = Math.max(1.5, z.hpMax * 0.7); z.hp = Math.min(z.hp, z.hpMax); } parts.push({ x: z.x, y: z.y, t: 0, ring: 14 }); }
    });
  }
  function hinchadaViva(G) { var n = 0; (G.zombies || []).forEach(function (z) { if (z.lnHinchada === 'invicto' && z.state !== 'muerto') n++; }); return n; }
  function updateBoss(G, b, dt) {
    var p = G.player, k = dk();
    b.t += dt; if (b.hurtT > 0) b.hurtT -= dt; if (b.contactCD > 0) b.contactCD -= dt; if (b.invulT > 0) b.invulT -= dt;
    if (b.down) return;
    if (b.stunT > 0) { b.stunT -= dt; b.atk = null; if (b.stunT <= 0) { b.stuck = false; b.lag = false; b.cd = Math.max(b.cd, 0.6); } return; }
    // el Invicto: la hinchada lo cura de a poquito (hasta ~60 % de su vida)
    if (b.id === 'invicto' && b.round >= 2 && !b.rage) {
      var n = hinchadaViva(G); if (n > 0 && b.hp < b.hpMax * 0.6) { b.hp = Math.min(b.hpMax * 0.6, b.hp + 0.45 * n * dt); b.healT = (b.healT || 0) + dt; if (b.healT > 0.8) { b.healT = 0; addText('+', b.x + rand(-10, 10), b.y - 70, '#1fe07a'); } }
    }
    if (b.atk) { updateAtk(G, b, dt); }
    else {
      b.cd -= dt;
      var d = dist(b.x, b.y, p.x, p.y), sp = b.f.speed * k.sp * (b.rage ? 1.3 : 1) * dt, want = b.id === 'invicto' ? 64 : 40;
      if (d > want && d > 1) W().moveCircle(b, (p.x - b.x) / d * sp, (p.y - b.y) / d * sp, b.f.r);
      else if (b.id === 'invicto' && d < want - 24 && d > 1) W().moveCircle(b, -(p.x - b.x) / d * sp, -(p.y - b.y) / d * sp, b.f.r);
      if (b.id === 'invicto' && d > 1) { var tx = -(p.y - b.y) / d, ty = (p.x - b.x) / d, s2 = Math.sin(b.t * 0.8) > 0 ? 1 : -1; W().moveCircle(b, tx * sp * 0.5 * s2, ty * sp * 0.5 * s2, b.f.r); }
      b.flip = p.x < b.x;
      if (b.cd <= 0 && p.hp > 0 && b.invulT <= 0) { begin(G, b, pick(G, b)); b.cd = rand(1.9, 2.7) * k.cd * (b.rage ? 0.75 : 1) * (b.id === 'invicto' ? 0.95 : 1); }
    }
    if (p.hp > 0 && b.contactCD <= 0 && b.z < 8 && !(b.atk && b.atk.t < b.atk.wind) && !(b.atk && b.atk.k === 'combo') && dist(b.x, b.y, p.x, p.y) < b.f.r + 3) { b.contactCD = 0.9; hurtP(G, b.f.contact, b.x, b.y, 40); }
  }
  function updateShots(G, dt) {
    var p = G.player, i;
    for (i = shots.length - 1; i >= 0; i--) {
      var s = shots[i]; s.t += dt; if (s.t < 0) continue;
      s.x += s.vx * dt; s.y += s.vy * dt; if (s.rot !== undefined) s.rot += dt * 12;
      var gone = s.t > s.life || !inArena(s.x, s.y, -24);
      if (!gone && s.k === 'choclo' && W().isSolidTile && W().isSolidTile(Math.floor(s.x / T()), Math.floor(s.y / T()))) gone = true;
      var hy = s.k === 'onda' || s.k === 'silla' ? 9 : s.r;
      if (!gone && p.hp > 0 && Math.abs(s.x - p.x) < s.r + 3 && Math.abs(s.y - p.y) < hy && !(p.z > 6)) { hurtP(G, s.dmg, s.x - (s.vx > 0 ? 10 : -10), s.y, 30, s.stun); if (s.k !== 'onda') gone = true; else s.hitP = true; }
      if (s.hitP && s.k === 'onda') { s.dmg = 0; }
      if (gone) shots.splice(i, 1);
    }
    for (i = warns.length - 1; i >= 0; i--) { warns[i].t += dt; if (warns[i].t >= warns[i].dur) warns.splice(i, 1); }
    for (i = parts.length - 1; i >= 0; i--) { parts[i].t += dt; if (parts[i].t > 0.5) parts.splice(i, 1); }
    for (i = texts.length - 1; i >= 0; i--) { texts[i].t += dt; if (texts[i].t > 1.6) texts.splice(i, 1); }
  }
  function update(G, dt) {
    J.t += dt;
    if (UI.bannerT > 0) UI.bannerT -= dt;
    updateShots(G, dt);
    var p = G.player; if (!p) return;
    if (J.state === 'espera' || J.state === 'vencido') {
      var nid = nextId(); if (!nid) { J.state = 'vencido'; return; }
      J.state = 'espera';
      var A = arenaOf(nid); if (W().arena !== A) W().arena = A;
      J.cur = nid;
      if (A && p.hp > 0 && p.x >= A.x0 + 14 && p.x < A.x1 - 14 && p.y >= A.y0 + 14 && p.y < A.y1 - 14) start(nid);
      return;
    }
    if (J.state !== 'pelea') return;
    updateBoss(G, J.b, dt);
    if (J.b.id === 'invicto' || (J.t * 10 | 0) % 3 === 0) syncBar();
  }

  /* ---------------- Daño a los jefes ---------------- */
  function hittable(b) { return J.state === 'pelea' && b && !b.down && b.z < 10 && !(b.invulT > 0); }
  function damage(G, b, dmg, label) {
    if (!hittable(b) || !(dmg > 0)) return 0;
    var m = (b.stuck ? 1.5 : b.lag ? 2 : b.stunT > 0 ? 1.25 : 1) * dmgMul();
    b.hp -= dmg * m; b.hurtT = 0.12; flashBar();
    addText(label || ('-' + Math.round(dmg * m * 10) / 10), b.x + rand(-8, 8), b.y - b.f.top - 6, (b.stuck || b.lag) ? '#3ad6ff' : '#ffe500');
    sfx('hit.zombie', { x: b.x, y: b.y });
    if (ACH.fx && ACH.fx.burst) { try { ACH.fx.burst(b.x, b.y - 26, '#ffe08a', 6); } catch (e) { /* nada */ } }
    if (b.id === 'caseritamayor') {
      if (b.yapa === 0 && b.hp <= b.hpMax * 0.66) { b.yapa = 1; sayLine(b, b.f.lines.yapa); toast('¡LA YAPA! La Caserita llama a sus caseras.'); yapa(G, b); }
      else if (b.yapa === 1 && b.hp <= b.hpMax * 0.33) { b.yapa = 2; sayLine(b, b.f.lines.yapa); toast('¡OTRA YAPA!'); yapa(G, b); }
    } else {
      if (b.round === 1 && b.hp <= b.hpMax * 0.5) round2(G, b);
      else if (!b.rage && b.hp <= b.hpMax * 0.15) { b.rage = true; b.atk = null; b.cd = 0.5; b.stunT = 0; b.lag = false; banner('¡RAGE QUIT!', '', 1200); sayLine(b, b.f.lines.rage); begin(G, b, 'sillas'); }
    }
    if (b.hp <= 0) fall(G, b);
    syncBar();
    return 1;
  }
  function round2(G, b) {
    b.round = 2; b.hp = b.hpMax * 0.5; b.atk = null; b.stunT = 0; b.lag = false; b.invulT = 2.2; b.cd = 2.6;
    warns.length = 0; shots.length = 0;
    var hm = b.f.home; b.x = hm[0] * T(); b.y = hm[1] * T();
    banner('ROUND 2', '¡HINCHADA!', 1700); sfx('boss.intro', { x: b.x, y: b.y });
    sayLine(b, b.f.lines.hinchada); yapa(G, b);
    hint('hinchada', 'Mientras su hinchada siga en la sala, el Invicto se cura: tumba a los fans.');
  }
  function swingHits(sw, b) {
    var cy = b.y - 24, d = dist(sw.x, sw.y, b.x, cy), dd = dist(sw.x, sw.y, b.x, b.y), R = (sw.range || 24) + b.f.r + 4;
    var full = (sw.arc || 0) >= 6, ang = Math.abs(wrapA(Math.atan2(cy - sw.y, b.x - sw.x) - (sw.ang || 0)));
    return dd < b.f.r + 10 || (Math.min(d, dd) < R && (full || ang < (sw.arc || Math.PI / 2) / 2 + 0.45));
  }
  function onSwing(G, sw) {
    if (!sw || J.state !== 'pelea') return 0;
    var b = J.b; if (hittable(b) && swingHits(sw, b)) return damage(G, b, sw.dmg !== undefined ? sw.dmg : 1);
    return 0;
  }
  function onProjectile(G, pr) {
    if (!pr || J.state !== 'pelea') return false;
    var t = G.time || G.clock || 0;
    if (pr._jmHitAt !== undefined && t - pr._jmHitAt < 0.35) return false;
    var b = J.b; if (!hittable(b)) return false;
    var r = pr.r || 2;
    if (dist(pr.x, pr.y, b.x, b.y - 20) > r + b.f.r + 8) return false;
    pr._jmHitAt = t; pr._cvHitAt = t; pr._brHitAt = t; pr.cvHit = 'jefe';
    var dmg = typeof pr.dmg === 'number' ? pr.dmg : 1; if (String(pr.kind) === 'ball') dmg *= 1.5;
    damage(G, b, Math.max(0.5, dmg));
    return true;
  }
  function fall(G, b) {
    b.down = true; b.hp = 0; b.atk = null; b.z = 0; b.stunT = 0; b.stuck = false; b.lag = false;
    J.state = 'muriendo'; shots.length = 0; warns.length = 0; syncBar();
    sfx('boss.die', { x: b.x, y: b.y });
    sayLine(b, b.f.lines.cae);
    if (b.id === 'invicto') banner('GG', 'K.O.', 1800);
    // su gente también descansa
    (G.zombies || []).forEach(function (z) { if (z.state !== 'muerto' && (z.lnHinchada || inArena(z.x, z.y)) && ACH.ent && ACH.ent.hitZombie) { try { ACH.ent.hitZombie(G, z, 0, 0, { dmg: 99, src: 'jefe' }); } catch (e) { /* nada */ } } });
    var id = b.id;
    setTimeout(function () {
      showBar(false);
      var end = function () { vencido(G, id); };
      var DS = ACH.despedida;   // LINCE.md §8: la despedida corta de cada jefe (js/lince/despedida.js)
      if (DS && typeof DS.play === 'function') { try { if (DS.play(id, { lines: FIN[id], onEnd: end }) !== false) return; } catch (eD) { console.warn('[ACHORADO ln] despedida', eD); } }
      if (M.talk) M.talk(FIN[id].map(function (l) { var o = {}; for (var k in l) o[k] = l[k]; o.nombre = FICHAS[id].name; return o; }), end, { id: 'ln.fin.' + id }); else end();
    }, 1100);
  }
  function vencido(G, id) {
    if (J.done[id] && J.state === 'vencido') return;
    J.done[id] = true; J.state = 'espera'; J.b = null; closeGates(FICHAS[id].arena, false);
    flag(id === 'invicto' ? 'invicto' : 'caserita', true);
    try { if (ACH.hab && ACH.hab.addXP) ACH.hab.addXP(XP[id], true); } catch (e) { /* nada */ }
    try { if (ACH.inv && ACH.inv.drop) { var P = W().places || {}, q = P[id === 'invicto' ? 'jefe2' : 'jefe1'] || { x: G.player.x, y: G.player.y }; ACH.inv.drop(q.x, q.y + 12, DROPS[id], true); } } catch (e2) { /* nada */ }
    try { if (ACH.objetivo && ACH.objetivo.diario) ACH.objetivo.diario(CURA[id][0], CURA[id][1], CURA[id][2]); } catch (e3) { /* nada */ }
    if (id === 'invicto') {
      if (M.torre && M.torre.give) M.torre.give();
      setTimeout(function () { toast('¡La torre gamer! Llévala a la combi: F la deja, E la levanta. Sal por la salida de emergencia.'); }, 600);
    } else {
      setTimeout(function () { toast('¡La plaza está libre! Sigue al oeste, a la Av. Arenales.'); }, 600);
    }
    sfx('ui.ok');
  }

  /* ---------------- Primera persona: los jefes en 3D (cuerpos3d.js, PRIMERA-PERSONA.md «Cuerpos 3D») ----------------
     Humanoides a medida (ACH.cuerpos3d.buildHumanoid + piezas propias), con los colores de js/lince/arte-arenales.js. */
  var C3SKIN = ['#4a6250', '#64825f', '#86a67a', '#a9c294'];
  function c3look(C3, id, o) { var L = {}, k; for (k in C3.HUMAN_DEF) L[k] = C3.HUMAN_DEF[k]; C3.merge(L, o); L.seed = id === 'invicto' ? 151 : 150; L.key = 'ln:jefe:' + id; return L; }
  function c3buildCaserita(C3) {
    var R = C3.rampOf, R4 = C3.R4, HB = C3.HB;
    var PK = R4(['#8e1e5c', '#c83a8a', '#f06ab0', '#ffb0d8']), BL = R4(['#2e64a0', '#4a8ac4', '#7ab8e4', '#b0dcf6']), MET = R4(['#2a2e34', '#4a5058', '#8a9098', '#c8ccd2']);
    var L = c3look(C3, 'caseritamayor', { H: 27, head: 8.6, hip: 8.2, torso: 10, tw: 12.5, td: 8, fat: 1, skin: C3SKIN, hair: { s: 'moño', c: ['#1c1a22', '#2a2630', '#4a4a52', '#6a6a72'] }, top: PK, slv: 'long', bot: R4(['#1c1c2c', '#2a2a40', '#3a3a58', '#4e4e70']), skirt: { c: R4(['#1c1c2c', '#2a2a40', '#3a3a58', '#4e4e70']), len: 1.6 }, shoe: R('#5a4434'), eyes: 'zombie', mouth: 'wide', rot: 1, belt: false });
    var Mo = C3.buildHumanoid(L), d = Mo.d, tw = d.tw, td = d.td, hz = -d.fa - 0.3, s = 800;
    // el mandil celeste a cuadros
    Mo.cbox(HB.torso, -tw * 0.4, td / 2 - 0.1, -d.hip * 0.6, tw * 0.8, 0.5, d.torso * 0.85 + d.hip * 0.6, BL, s, 0.03, function (t, f) { if (f !== 2) return; for (var x = 0; x < t.w; x += 3) C3.vline(t, x, BL[0]); for (var y = 0; y < t.h; y += 3) C3.hline(t, y, BL[0]); }, 'torso');
    // la balanza de fierro (izquierda) y la canasta con choclos (derecha)
    Mo.cbox(HB.faL, -0.4, -0.4, hz - 3, 0.8, 0.8, 3.4, MET, s + 1, 0, null, 'acc');
    Mo.cbox(HB.faL, -4.5, -0.6, hz - 3.6, 9, 1.2, 0.8, MET, s + 2, 0, null, 'acc');
    Mo.cbox(HB.faR, -2.6, -2.2, hz - 3.6, 5.2, 4.4, 3.4, R4(['#6a4a2a', '#8a6a42', '#a8865a', '#c8a878']), s + 3, 0.1, function (t, f) { if (f === 4) for (var x = 1; x < t.w; x += 2) C3.vline(t, x, C3.C('#e8c22a')); }, 'acc');
    return Mo;
  }
  function c3buildInvicto(C3) {
    var R = C3.rampOf, R4 = C3.R4, HB = C3.HB;
    var PU = R4(['#2e0e7a', '#4e1ec8', '#7a3aff', '#9a6aff']), CY = C3.C('#3ad6ff'), DK = R4(['#141218', '#1c1a22', '#2a2a34', '#3a3a48']);
    var L = c3look(C3, 'invicto', { H: 27.5, head: 7.6, hip: 12.5, torso: 9.6, tw: 8, td: 4.8, fat: 0, skin: C3SKIN, hair: { s: 'corto', c: DK }, top: PU, slv: 'short', bot: DK, shoe: R4(['#c8c8d0', '#e0e0e8', '#f3f3f6', '#ffffff']), eyes: 'zombie', mouth: 'wide', rot: 1, belt: false });
    var Mo = C3.buildHumanoid(L), d = Mo.d, tw = d.tw, td = d.td, hz = -d.fa - 0.3, s = 860;
    // la franja cian de la polera
    Mo.cbox(HB.torso, -tw / 2 - 0.15, -td / 2 - 0.15, d.torso * 0.72, tw + 0.3, td + 0.3, 1, R4(['#1a8ab8', '#3ad6ff', '#a8f0ff', '#ffffff']), s, 0, null, 'torso');
    // los audífonos gigantes
    Mo.cbox(HB.head, -d.hw / 2 - 1.6, -1.6, d.hh * 0.3, 1.6, 3.2, 3.6, DK, s + 1, 0.1, function (t, f) { if (f === 0) C3.rect(t, 1, 1, t.w - 2, t.h - 2, CY); }, 'hat');
    Mo.cbox(HB.head, d.hw / 2, -1.6, d.hh * 0.3, 1.6, 3.2, 3.6, DK, s + 2, 0.1, function (t, f) { if (f === 1) C3.rect(t, 1, 1, t.w - 2, t.h - 2, CY); }, 'hat');
    Mo.cbox(HB.head, -d.hw / 2 - 1, -0.5, d.hh + 0.2, d.hw + 2, 1, 0.8, DK, s + 3, 0, null, 'hat');
    // un mando en cada mano
    Mo.cbox(HB.faL, -1.6, -0.8, hz - 1.2, 3.2, 1.6, 1, DK, s + 4, 0, null, 'acc');
    Mo.cbox(HB.faR, -1.6, -0.8, hz - 1.2, 3.2, 1.6, 1, DK, s + 5, 0, null, 'acc');
    return Mo;
  }
  function c3fase(b) {
    if (b.down) return { k: 'sentado', u: 0 };
    if (b.stunT > 0) return { k: 'mareo', u: b.stunT };
    var a = b.atk; if (!a) return { k: 'idle', u: 0 };
    if (a.t < a.wind) return { k: 'aviso', u: a.t / a.wind, a: a.k };
    return { k: 'ataque', u: a.t - a.wind, a: a.k };
  }
  function c3animate(b) {
    return function (inst, p, t, st, cam) {
      var C3 = ACH.cuerpos3d, HB = C3.HB, S = C3.setP, Tt = C3.setT, A = C3.addP, f = c3fase(b);
      C3.poseHuman(inst, { anim: 'idle', lookR: 260 }, cam);
      switch (f.k) {
        case 'idle': A(p, HB.torso, 2, Math.sin(t * 1.4) * 0.08); S(p, HB.uaR, 0, 0.4, -0.2); S(p, HB.faR, 0, 0.9, 0); break;
        case 'aviso': S(p, HB.uaR, 0, 0.3, -2.6); S(p, HB.uaL, 0, 0.3, 2.6); S(p, HB.faR, 0, 0.3, 0); S(p, HB.faL, 0, 0.3, 0); A(p, HB.torso, 1, 0.15 * f.u); break;
        case 'ataque': S(p, HB.uaR, 0, 1.6, -0.1); S(p, HB.uaL, 0, 1.6, 0.1); S(p, HB.faR, 0, 0.1, 0); A(p, HB.torso, 1, -0.3); break;
        case 'mareo':
          S(p, HB.torso, Math.sin(t * 5) * 0.2, -0.1, Math.sin(t * 6) * 0.22); S(p, HB.head, Math.sin(t * 4) * 0.5, 0.25, Math.sin(t * 7) * 0.3);
          S(p, HB.uaR, 0, 0.3, -0.7); S(p, HB.uaL, 0, 0.3, 0.7); break;
        case 'sentado':
          Tt(p, HB.hips, 0, 0, -inst.model.d.hip * 0.8); S(p, HB.thR, 0, 1.5, -0.2); S(p, HB.thL, 0, 1.5, 0.2); S(p, HB.shR, 0, 0, 0); S(p, HB.shL, 0, 0, 0);
          S(p, HB.head, Math.sin(t * 3) * 0.3, 0.2, 0); S(p, HB.uaR, 0, 0.2, -0.5); S(p, HB.uaL, 0, 0.2, 0.5); break;
      }
    };
  }
  var C3BUILD = { caseritamayor: c3buildCaserita, invicto: c3buildInvicto }, C3SCALE = { caseritamayor: 2.4, invicto: 2.3 }, C3ANIM = {};
  function c3tag(b) {
    var G = ACH.G, p = G && G.player;
    C3ANIM[b.id + (b === J.b ? '' : '')] = C3ANIM[b.id] || c3animate(b);
    return { kind: 'modelo', key: 'ln:jefe:' + b.id, ent: b, scale: C3SCALE[b.id], turn: true, yaw: p ? Math.atan2(p.y - b.y, p.x - b.x) : 0, alpha: b.alpha, hurt: b.hurtT > 0, build: C3BUILD[b.id], animate: C3ANIM[b.id] };
  }

  /* ---------------- Dibujo ---------------- */
  function sprSet(id) { try { return M.lnJefe ? M.lnJefe(id) : (M.art && M.art.jefe ? M.art.jefe(id) : null); } catch (e) { return null; } }
  function spr(b) {
    var S = sprSet(b.id); if (!S) return null;
    if (b.down) return S.sentado ? S.sentado[0] : S.idle[0];
    if (b.hurtT > 0) return S.hurt;
    if ((b.stuck || b.lag) && S.extra) return S.extra;
    if (b.atk && (b.atk.t < b.atk.wind || b.atk.k === 'combo')) return S.wind;
    return S.idle[Math.floor(b.t * 5) % S.idle.length];
  }
  function blit(g, s, x, y, flip) {
    if (!flip) { g.drawImage(s, Math.round(x - s.ax), Math.round(y - s.ay)); return; }
    g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(-1, 1); g.drawImage(s, -s.ax, -s.ay); g.restore();
  }
  function drawWarn(g, w, cx, cy) {
    if (w.t < 0) return;
    var k = w.t / w.dur, blink = Math.floor(J.t * 12) % 2; g.globalAlpha = 0.22 + 0.35 * k * (blink ? 1 : 0.6); g.fillStyle = w.col || '#ff2e3a';
    if (w.k === 'fila') g.fillRect(Math.round(w.x0 - cx), Math.round(w.y - cy) - 9, Math.round(w.x1 - w.x0), 18);
    else if (w.k === 'arco') { g.beginPath(); g.moveTo(Math.round(w.x - cx), Math.round(w.y - cy)); g.arc(Math.round(w.x - cx), Math.round(w.y - cy), w.r, w.ang - w.half, w.ang + w.half); g.closePath(); g.fill(); }
    else if (w.k === 'linea') { var hw = (w.w || 26) / 2; g.save(); g.translate(Math.round(w.x - cx), Math.round(w.y - cy)); g.rotate(Math.atan2(w.dy, w.dx)); g.fillRect(0, -hw, w.len, hw * 2); g.restore(); }
    else if (w.k === 'circulo') {
      var rr = w.r * (0.55 + 0.45 * Math.min(1, k * 1.5)); g.beginPath(); g.ellipse(Math.round(w.x - cx), Math.round(w.y - cy), rr, rr * 0.5, 0, 0, TAU); g.fill();
      g.globalAlpha = 0.85; g.strokeStyle = w.col || '#ff2e3a'; g.beginPath(); g.ellipse(Math.round(w.x - cx), Math.round(w.y - cy), w.r, w.r * 0.5, 0, 0, TAU); g.stroke();
      if (w.num) { g.globalAlpha = 1; g.fillStyle = '#131015'; g.fillRect(Math.round(w.x - cx) - 3, Math.round(w.y - cy) - 4, 7, 8); g.fillStyle = '#ffe500'; g.font = '7px Silkscreen, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(w.num), Math.round(w.x - cx) + 0.5, Math.round(w.y - cy)); g.textAlign = 'start'; g.textBaseline = 'alphabetic'; }
    }
    g.globalAlpha = 1;
  }
  function visible() { return J.b && (J.state === 'pelea' || J.state === 'entrada' || J.state === 'muriendo'); }
  function idleBoss() {   // antes de la pelea, el jefe espera en su arena (se ve desde lejos)
    var id = nextId(); if (!id) return null;
    if (!J.idle || J.idle.id !== id) J.idle = makeBoss(id);
    return J.idle;
  }
  function drawables(G, out) {
    var V = (ACH.render && ACH.render.VIEW) || { w: 480, h: 270 }, c = G.cam || { x: 0, y: 0 }, pp = ACH.primera && ACH.primera.active && ACH.primera.active() ? 360 : 0;
    warns.forEach(function (w) { out.push({ y: -1e5 + (w.y || 0), x: w.x || 0, draw: function (g, cx, cy) { drawWarn(g, w, cx, cy); } }); });
    var b = visible() ? J.b : (J.state === 'espera' ? idleBoss() : null);
    if (!b) return;
    if (b.x < c.x - 80 - pp || b.x > c.x + V.w + 80 + pp || b.y < c.y - 40 - pp || b.y > c.y + V.h + 110 + pp) return;
    if (b === J.idle) b.t += 1 / 60;
    out.push({ y: b.y, x: b.x, m3d: c3tag(b), draw: function (g, cx, cy) {
      var x = b.x - cx, y = b.y - cy;
      g.fillStyle = 'rgba(20,12,24,.35)'; g.beginPath(); g.ellipse(Math.round(x), Math.round(y), b.f.r + 4, 4, 0, 0, TAU); g.fill();
      var s = spr(b), wob = b.stunT > 0 && !b.stuck ? Math.round(Math.sin(b.t * 18) * 2) : 0;
      if (b.invulT > 0 && Math.floor(J.t * 14) % 2) g.globalAlpha = 0.5;
      if (s) blit(g, s, x + wob, y - b.z, b.flip);
      else { g.fillStyle = b.f.col; g.fillRect(Math.round(x) - 12, Math.round(y - b.z) - 60, 24, 60); }
      g.globalAlpha = 1;
      var top = b.f.top;
      if (b.stunT > 0 || b.down) { g.fillStyle = b.lag ? '#3ad6ff' : '#ffe500'; for (var i = 0; i < 3; i++) { var a = b.t * 5 + i * 2.1; g.fillRect(Math.round(x + Math.cos(a) * 12) - 1, Math.round(y - (b.down ? 50 : top) + Math.sin(a) * 4) - 1, 3, 3); } }
      if (b.rage && !b.down && J.state === 'pelea') { g.fillStyle = '#ff2e3a'; g.fillRect(Math.round(x) + 8, Math.round(y - b.z - top) + 2, 2, 5); g.fillRect(Math.round(x) + 11, Math.round(y - b.z - top), 2, 5); }
    } });
  }
  function shotSpr(s) { if (!M.lnSpr) return null; if (s.k === 'choclo') return M.lnSpr('choclo'); if (s.k === 'carrito') return M.lnSpr('carrito'); if (s.k === 'silla') return M.lnSpr('silla', Math.floor(s.t * 10) % 2); return null; }
  function drawTop(g, G, cx, cy) {
    var i;
    for (i = 0; i < shots.length; i++) {
      var s = shots[i]; if (s.t < 0) continue; var x = Math.round(s.x - cx), y = Math.round(s.y - cy);
      if (s.k === 'onda') {
        var len = 26, dir = s.vx > 0 ? -1 : 1;
        for (var q = 0; q < 4; q++) { g.globalAlpha = 0.8 - q * 0.18; g.fillStyle = q % 2 ? '#ff2e88' : '#3ad6ff'; g.fillRect(x + dir * q * 7 - 3, y - 18 + q * 2, 6, 22 - q * 4); }
        g.globalAlpha = 1; g.fillStyle = '#f2f2f2'; g.fillRect(x - 1, y - 20, 3, 24);
        continue;
      }
      g.fillStyle = 'rgba(20,12,24,.35)'; g.fillRect(x - 5, y + 1, 10, 3);
      var sp = shotSpr(s);
      if (sp) {
        if (s.k === 'choclo') { g.save(); g.translate(x, y - 8); g.rotate(s.rot || 0); g.drawImage(sp, -sp.width / 2, -sp.height / 2); g.restore(); }
        else if (s.vx < 0) { g.save(); g.translate(x, y); g.scale(-1, 1); g.drawImage(sp, -sp.ax, -sp.ay); g.restore(); }
        else g.drawImage(sp, x - sp.ax, y - sp.ay);
      } else { g.fillStyle = s.k === 'choclo' ? '#e8c22a' : '#8a9098'; g.fillRect(x - 4, y - 10, 8, 8); }
    }
    for (i = 0; i < parts.length; i++) {
      var pq = parts[i], k2 = pq.t / 0.5; g.globalAlpha = 1 - k2; g.strokeStyle = '#ffe500'; g.lineWidth = 2;
      if (pq.arc !== undefined) { g.beginPath(); g.arc(Math.round(pq.x - cx), Math.round(pq.y - cy - 10), 34 + 10 * k2, pq.arc - 1, pq.arc + 1); g.stroke(); }
      else { g.beginPath(); g.ellipse(Math.round(pq.x - cx), Math.round(pq.y - cy), pq.ring * (0.4 + 0.6 * k2) + 4, (pq.ring * (0.4 + 0.6 * k2) + 4) * 0.48, 0, 0, TAU); g.stroke(); }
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
    J.state = 'espera'; J.b = null; J.idle = null; shots.length = 0; warns.length = 0; openAll(); showBar(false);
    var G = ACH.G; (G ? G.zombies : []).forEach(function (z) { if (z.lnHinchada && z.state !== 'muerto') z.state = 'muerto'; });
  }
  function reset(G) {
    J.done.caseritamayor = !!flag('caserita'); J.done.invicto = !!flag('invicto');
    J.state = nextId() ? 'espera' : 'vencido'; J.b = null; J.idle = null; J.cur = nextId();
    shots.length = 0; warns.length = 0; parts.length = 0; texts.length = 0; hinted = {};
    GATES = {}; gatesOf('plaza'); gatesOf('torneo'); openAll(); showBar(false);
    if (J.cur) W().arena = arenaOf(J.cur);
  }
  M.register({
    name: 'jefe',
    reset: reset,
    onRespawn: function () {
      if (J.state === 'pelea' || J.state === 'entrada') { var id = J.cur; backToWait(); toast(id === 'invicto' ? 'El Invicto te espera para la revancha en el local de torneos.' : 'La Caserita Mayor te espera de nuevo en la plaza.'); }
    },
    update: update,
    mood: function () { return J.state === 'pelea' ? { m: 'horde' } : null; },
    onSwing: onSwing, onProjectile: onProjectile, drawables: drawables, drawTop: drawTop
  });
  function markDone(id) {
    if (!FICHAS[id]) return false;
    J.done[id] = true; flag(id === 'invicto' ? 'invicto' : 'caserita', true);
    if (J.cur === id && (J.state === 'pelea' || J.state === 'entrada' || J.state === 'muriendo')) { J.state = 'espera'; J.b = null; showBar(false); shots.length = 0; warns.length = 0; }
    closeGates(FICHAS[id].arena, false); J.idle = null;
    J.cur = nextId(); if (J.cur) W().arena = arenaOf(J.cur);
    if (!J.cur) J.state = 'vencido';
    return true;
  }
  if (M.on) {
    M.on('tp', function () { if (J.state === 'pelea' || J.state === 'entrada') { var G = ACH.G, p = G && G.player; if (p && !inArena(p.x, p.y)) backToWait(); } });
  }
  J.start = start;
  J.markDone = markDone;
  J.win = function () {   // debug: tumba al jefe actual por el camino de verdad (fall → despedida → pista)
    var G = ACH.G; if (!G) return null;
    if (J.state === 'muriendo') return J.state;   // ya está cayendo: forzar 'pelea' con J.b = null rompía updateBoss
    if (J.state !== 'pelea') { var id = J.cur || nextId(); if (!id) return 'vencido'; if (J.state !== 'entrada') start(id); if (ACH.dialogo && ACH.dialogo.active && ACH.dialogo.active()) { for (var i = 0; i < 20 && ACH.dialogo.active(); i++) ACH.dialogo.advance(); } if (J.state !== 'pelea') { J.state = 'pelea'; showBar(true); } }
    var b = J.b; b.invulT = 0; b.round = 2; b.rage = true; b.hp = 0.1; damage(G, b, 1); return J.state;
  };
  J.info = function () {
    var b = J.b;
    return { state: J.state, cur: J.cur, done: { caseritamayor: J.done.caseritamayor, invicto: J.done.invicto },
      boss: b ? { id: b.id, hp: Math.round(b.hp * 10) / 10, hpMax: b.hpMax, atk: b.atk ? b.atk.k : null, stun: b.stunT > 0, stuck: b.stuck, lag: b.lag, round: b.round, rage: b.rage, down: b.down, x: Math.round(b.x), y: Math.round(b.y) } : null,
      shots: shots.length, warns: warns.length, banner: UI.bannerT > 0 ? UI.bannerTxt : null };
  };
  ACH.debug = ACH.debug || {};
  var DB = ACH.debug.ln = ACH.debug.ln || ACH.debug.gn || {};
  DB.jefe = {
    start: function (id) { return start(id); }, win: J.win, state: J.info,
    hp: function (n) { var b = J.b; if (!b) return null; b.hp = Math.max(0.1, +n || 1); syncBar(); return J.info(); },
    warns: function () { return warns; }, shots: function () { return shots; }, bosses: function () { return J.b ? [J.b] : []; },   // para el bot de balance
    atk: function (k) { var G = ACH.G, b = J.b; if (G && J.state === 'pelea' && b && !b.down) begin(G, b, k); return J.info(); }
  };
})();
