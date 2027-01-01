/* ACHORADO — js/pueblolibre/jefe.js: los jefes de Pueblo Libre (PUEBLOLIBRE.md §7). Copia adaptada de js/jesusmaria/jefe.js.
     1 · EL COMPADRE TINAJÓN (vida 38, patio de la parra de la Queirolo) — BARRICAZO: echa a rodar 3 barricas en abanico; PANZAZO: embiste
         tambaleándose (si choca con un muro queda mareado: daño ×1.5); SALPICÓN: rompe una botija contra el piso (onda + charco que
         resbala); ¡SALUD!: llama mozos y cocineros al 66 % y al 33 %.
     2 · EL GENERAL REDUCTO (vida 46, patio de carga del Mercado de Pueblo Libre) — ¡FIRMES!: llama una FILA DE 4 RECLUTAS al empezar, al
         66 % y al 33 %; mientras quede un recluta suyo en pie, recibe la MITAD del daño (hay que romper la fila); CARGA DE CABALLERÍA:
         embiste en línea recta (si choca, queda enterrado en la cachina: daño ×1.5); MEGÁFONO: onda que empuja y frena; FUEGO DE COBERTURA:
         una lluvia de ollas y zapatos en abanico.
   Al vencerlo: pista (cura-13b / cura-15), monedas, la despedida corta de js/cine/despedida.js ('tinajon' / 'general') y ACH.pl.finish().
   API: ACH.pl.jefe = { state, start(), win(), info() }   Debug: ACH.debug.pl.jefe */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var JM = ACH.pl = ACH.jm = ACH.jm || {}; JM.systems = JM.systems || [];
  if (!JM.register) JM.register = function (s) { if (JM.systems.indexOf(s) < 0) JM.systems.push(s); return s; };
  var SUB = (+window.ACH_PL_SUB === 2) ? 2 : 1;

  var FICHA = SUB === 1 ? {
    id: 'tinajon', name: 'EL COMPADRE TINAJÓN · REY DE LA JARANA', hp: 38, speed: 30, shot: 'barrica', shotN: 3, shotSpread: 0.55, shotSpeed: 95, shotDmg: 11,
    dashName: 'panzazo', slamName: 'salpicón', slamSlow: false, summon: ['pl_mozo', 'pl_cocinero'], col: '#c8402c',
    entrada: [
      { quien: 'tinajon', nombre: 'EL COMPADRE TINAJÓN', cara: 'habla', texto: '¡COMPADRITOOO! ¡Llegaste justo para el último brindis! ¡Mozo, otra ronda!' },
      { quien: 'alexander', cara: 'sorpresa', texto: '¡Compadre, es del tamaño de una barrica! ¿Qué le sirvieron?' },
      { quien: 'tinajon', nombre: 'EL COMPADRE TINAJÓN', cara: 'habla', texto: '¡De aquí nadie se va sin cantar! ¡Y si no cantas, bailas… con las barricas!' },
      { quien: 'alexander', cara: 'picaro', texto: 'Yo pongo la guitarra, compadre. Usted pone la cabeza.' }],
    lines: { wind: ['¡Salud, compadre!', '¡Otra ronda!', '¡Esta va por la casa!'], dash: '¡Abran cancha, que ahí voy!', slam: '¡Se me cayó la botija!', summon: '¡Mozo! ¡Cocina! ¡Atiendan al compadre!', dizzy: '¡Ay… me dio vueltas el patio!' },
    fin: [
      { quien: 'tinajon', nombre: 'EL COMPADRE TINAJÓN', cara: 'triste', texto: 'Ay, compadrito… Esta casa lleva casi siglo y medio sirviendo al barrio. Y yo me olvidé de servir.' },
      { quien: 'tinajon', nombre: 'EL COMPADRE TINAJÓN', cara: 'habla', texto: 'Los de bata se llevaron el último pisco puro, pa\' sus frasquitos. Unos soldados cargaron las cajas… al cuartel.' },
      { quien: 'tinajon', nombre: 'EL COMPADRE TINAJÓN', cara: 'triste', texto: 'El cuartel del Parque 3 de Octubre, compadre. Detrás del colegio de la General Vivanco…' },
      { quien: 'alexander', cara: 'triste', texto: 'Duerma, compadre. Yo le cuido la taberna.' },
      { quien: 'alexander', cara: 'serio', texto: 'Al cuartel, entonces. Machu, vamos.' }],
    cura: ['cura-13b', 'Las cajas de pisco, al cuartel', 'El Compadre Tinajón, en el patio de la Queirolo: «Los de bata se llevaron el último pisco puro. Unos soldados cargaron las cajas al cuartel del Parque 3 de Octubre.»'],
    drops: [{ id: 'sencillo', n: 12 }, { id: 'lomoSaltado', n: 1 }, { id: 'botellaPisco', n: 2 }]
  } : {
    id: 'general', name: 'EL GENERAL REDUCTO · JEFE DE LA PLAZA', hp: 46, speed: 32, shot: 'ollas', shotN: 5, shotSpread: 0.8, shotSpeed: 150, shotDmg: 7,
    dashName: 'carga', slamName: 'megáfono', slamSlow: true, summon: ['pl_recluta', 'pl_recluta'], col: '#4e5e3c',
    entrada: [
      { quien: 'general', nombre: 'EL GENERAL REDUCTO', cara: 'habla', texto: '¡ALTO! ¡Identifíquese! ¡Esta es zona militar desde que yo lo digo!' },
      { quien: 'alexander', cara: 'serio', texto: 'General, solo vengo por las neveras de los médicos. Las necesitan en el Morro Solar.' },
      { quien: 'general', nombre: 'EL GENERAL REDUCTO', cara: 'habla', texto: '¡Negativo! ¡Mis órdenes son custodiarlas! ¡RECLUTAS, FIRMES! ¡A formar fila!' },
      { quien: 'alexander', cara: 'picaro', texto: 'Si es por formar, yo también tengo mi banda.' }],
    lines: { wind: ['¡Fuego de cobertura!', '¡A discreción!', '¡Tiren lo que tengan!'], dash: '¡CARGA DE CABALLERÍA!', slam: '¡ATENCIÓÓÓN!', summon: '¡RECLUTAS, FIRMES! ¡A formar fila!', dizzy: '¡Me… me enterré en la cachina!' },
    fin: [
      { quien: 'general', nombre: 'EL GENERAL REDUCTO', cara: 'triste', texto: 'Me dieron una orden: custodiar las neveras. Nadie vino a relevarme.' },
      { quien: 'general', nombre: 'EL GENERAL REDUCTO', cara: 'habla', texto: 'Los médicos se llevaron las muestras en el último camión. Al Morro Solar. Allá terminan la cura.' },
      { quien: 'general', nombre: 'EL GENERAL REDUCTO', cara: 'triste', texto: 'Soldado… queda usted relevado. Yo también.' },
      { quien: 'alexander', cara: 'serio', texto: 'Misión cumplida, mi general. Descanse.' },
      { quien: 'alexander', cara: 'serio', texto: 'El Morro Solar. Chorrillos. Ahora sí, ¡allá voy!' }],
    cura: ['cura-15', 'El último camión, al Morro Solar', 'El General Reducto, en el patio de carga del Mercado de Pueblo Libre: «Los médicos se llevaron las muestras en el último camión, al Morro Solar. Allá terminan la cura.»'],
    drops: [{ id: 'sencillo', n: 15 }, { id: 'ceviche', n: 1 }, { id: 'pilas', n: 2 }]
  };

  var J = { state: 'espera', x: 0, y: 0, hp: FICHA.hp, hpMax: FICHA.hp, flip: false, atk: null, cd: 2, hurtT: 0, dizzyT: 0, summoned: 0, slowT: 0, contactCD: 0, t: 0, dead: false };
  J.id = FICHA.id; JM.jefe = J;
  var JX = ACH.jefes;   // lo que comparten los jefes, y la regla propia de cada uno (js/engine/jefes.js)
  function W() { return ACH.world || {}; }
  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function sfx(n, d) { if (JM.sfx) JM.sfx(n, d); }
  function toast(t) { if (JM.toast) JM.toast(t); }
  function wrapA(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
  function hurtP(G, dmg, fx, fy, f) { var p = G.player, E = ACH.ent; if (E && E.hurtPlayer) return E.hurtPlayer(G, dmg, { push: { x: p.x - fx, y: p.y - fy, f: f || 26 } }); p.hp = Math.max(0, p.hp - dmg); return true; }
  var texts = [], shots = [], parts = [];
  function addText(s, x, y, col) { texts.push({ s: s, x: x, y: y, t: 0, col: col || '#ffe500' }); if (texts.length > 6) texts.shift(); }
  function sayLine(s) { var ok = JM.say ? JM.say(s, { who: 'zombie', x: J.x, y: J.y }, s) : false; if (!ok) addText(s, J.x, J.y - 70, '#f3efe2'); }   // globo de voces.js; sin audio, texto flotante

  /* ---------------- La reja de la arena ---------------- */
  var gate = null;
  function ensureGate() {
    var A = W().arena; if (!A || !A.gate) return null;
    if (gate && W().dynSolids.indexOf(gate) >= 0) return gate;
    gate = { x0: A.gate.x0, y0: A.gate.y0, x1: A.gate.x1, y1: A.gate.y1, off: true, jmGate: true, jefa: true };
    W().dynSolids.push(gate);
    return gate;
  }
  function closeGate(on) { var g = ensureGate(); if (g) g.off = !on; }
  // Alexander todavía está cruzando la reja: la pelea espera a que termine de entrar (si no, la reja se cerraba encima y lo dejaba atrapado)
  function atGate(p) { var A = W().arena, g = A && A.gate, m = 8; return !!g && p.x > g.x0 - m && p.x < g.x1 + m && p.y > g.y0 - m && p.y < g.y1 + m; }

  /* ---------------- Barra (HTML chicha) ---------------- */
  var UI = { bar: null, fill: null };
  function barEl() {
    if (UI.bar) return UI.bar;
    var s = document.getElementById('stage'); if (!s) return null;
    var st = document.createElement('style');
    st.textContent = '#plBossBar{position:absolute;left:50%;top:calc(var(--u)*3);transform:translateX(-50%) rotate(-1deg);z-index:5;pointer-events:none;display:none;width:calc(var(--u)*170);background:#131015;border:var(--u) solid #ffe500;box-shadow:calc(var(--u)*2) calc(var(--u)*2) 0 #1fe07a;padding:calc(var(--u)*2) calc(var(--u)*3);text-align:center}' +
      '#plBossBar.on{display:block}#plBossBar .jn{display:block;font-family:var(--display);font-size:calc(var(--u)*6);line-height:1;color:#ffe500;white-space:nowrap;text-shadow:var(--u) var(--u) 0 #c8202a;margin-bottom:var(--u)}' +
      '#plBossBar .jb{position:relative;height:calc(var(--u)*4);background:#2a2630;border:var(--u) solid #000}#plBossBar .jb i{position:absolute;left:0;top:0;bottom:0;width:100%;background:#ff2e88;transition:width .15s linear}' +
      '#plBossBar.hit .jb i{background:#fff6b0}#plBossBar.dizzy .jn{color:#3ad6ff}';
    document.head.appendChild(st);
    var d = document.createElement('div'); d.id = 'plBossBar'; d.setAttribute('data-ui', '');
    d.innerHTML = '<span class="jn">' + FICHA.name + '</span><div class="jb"><i></i><u style="left:66%"></u><u style="left:33%"></u></div>';
    s.appendChild(d); UI.bar = d; UI.fill = d.querySelector('i');
    return d;
  }
  function showBar(on) { var b = on ? barEl() : UI.bar; if (b) b.classList.toggle('on', !!on); syncBar(); }
  function syncBar() { if (!UI.fill) return; UI.fill.style.width = Math.max(0, Math.round(1000 * J.hp / J.hpMax) / 10) + '%'; UI.bar.classList.toggle('dizzy', J.dizzyT > 0); }
  var hitTO = 0;
  function flashBar() { if (!UI.bar) return; UI.bar.classList.add('hit'); clearTimeout(hitTO); hitTO = setTimeout(function () { if (UI.bar) UI.bar.classList.remove('hit'); }, 90); }

  /* ---------------- Ciclo ---------------- */
  function home() { var P = W().places || {}; return P.jefeAt || P.jefe || { x: 0, y: 0 }; }
  function resetBoss() {
    var h = home(); J.x = h.x; J.y = h.y; J.hp = J.hpMax = JX.vida(FICHA.hp); J.dev = 0; J.fn = undefined; J.alto = 0; J.swT = 0; J.pararT = 0; J.ciego = 0; J.pac = null; J.pacN = 14; J.ofrecio = false; J.heli = 0; JX.calma(); J.atk = null; J.cd = 2.2; J.hurtT = 0; J.dizzyT = 0; J.summoned = 0; J.slowT = 0; J.dead = false;
    shots.length = 0; parts.length = 0; texts.length = 0; charcos.length = 0;
  }
  function start() {
    var G = ACH.G; if (!G || J.state === 'pelea' || J.state === 'entrada' || J.state === 'vencido') return J.state;
    resetBoss(); J.state = 'entrada'; closeGate(true);
    sfx('boss.intro', { x: J.x, y: J.y });
    var go = function () { J.state = 'pelea'; showBar(true); };
    if (FICHA.id === 'general') { J.summoned = -1; }
    if (JM.talk) JM.talk(FICHA.entrada, go, { id: 'pl.' + FICHA.id }); else go();
    return J.state;
  }
  function inArena(x, y) { var A = W().arena; return !!A && x >= A.x0 + 4 && x < A.x1 && y >= A.y0 && y < A.y1; }
  function pick(G) {
    var p = G.player, d = dist(J.x, J.y, p.x, p.y), ph = J.hp / J.hpMax;
    if (J.summoned < 0) return 'summon';
    var s0 = Math.max(0, J.summoned) + (FICHA.id === 'general' ? 0 : 0);
    if (FICHA.id === 'general') { if (J.summoned < 1 && ph < 0.66 || J.summoned < 2 && ph < 0.33) return 'summon'; }
    else if (s0 < 1 && ph < 0.66 || s0 < 2 && ph < 0.33) return 'summon';
    var fk = JX.firma(J); if (fk) return fk;
    var r = Math.random();
    if (d < 56) return r < 0.6 ? 'slam' : 'shot';
    if (d > 150) return r < 0.6 ? 'dash' : 'shot';
    return r < 0.45 ? 'shot' : r < 0.8 ? 'dash' : 'slam';
  }
  function begin(G, k) {
    var p = G.player;
    J.atk = { k: k, t: 0, wind: k === 'shot' ? 0.6 : k === 'dash' ? 0.75 : k === 'slam' ? 0.85 : 0.9, tx: p.x, ty: p.y, done: false };
    if (k === 'dash') { var a = Math.atan2(p.y - J.y, p.x - J.x); if (J.ciego > 0) { a += rand(0.45, 0.95) * (Math.random() < 0.5 ? -1 : 1); J.ciego = 0; }
      J.atk.dx = Math.cos(a); J.atk.dy = Math.sin(a); J.atk.salta = charcos.filter(function (c) { return dist(c.x, c.y, J.x, J.y) < 34; }); sayLine(FICHA.lines.dash); }
    else if (JX.avisa(J, J.atk, sayLine)) { /* su propio ataque (jefes.js «La coreografía») */ }
    else if (k === 'slam') sayLine(FICHA.lines.slam);
    else if (k === 'summon') sayLine(FICHA.lines.summon);
    else if (Math.random() < 0.5) sayLine(FICHA.lines.wind[Math.floor(Math.random() * FICHA.lines.wind.length)]);
    sfx('boss.wind', { x: J.x, y: J.y });
  }
  function fire(G) {
    var p = G.player, base = Math.atan2(p.y - 8 - (J.y - 30), p.x - J.x), n = FICHA.shotN;
    for (var i = 0; i < n; i++) {
      var a = base + (n > 1 ? (i / (n - 1) - 0.5) * FICHA.shotSpread * 2 : 0);
      shots.push({ x: J.x, y: J.y - 30, vx: Math.cos(a) * FICHA.shotSpeed, vy: Math.sin(a) * FICHA.shotSpeed, t: 0, c: i });
    }
    sfx('boss.shot', { x: J.x, y: J.y });
  }
  var filaN = 100;
  function summon(G) {
    J.summoned++;
    var Z = JM.zombis; if (!Z || !Z.spawn) return;
    var A = W().arena, p = G.player;
    if (FICHA.id === 'general') {   // una fila de 4 reclutas detrás de un cabo, entrando por el lado más lejos de Alexander
      filaN++;
      var fx = p.x < (A.x0 + A.x1) / 2 ? A.x1 - 40 : A.x0 + 40, fy = rand(A.y0 + 50, A.y1 - 50), dir = fx > p.x ? 1 : -1;
      for (var j = 0; j < 4; j++) {
        var z = Z.spawn('pl_recluta', fx + dir * j * 18, fy);
        if (z) { z._jefe = 1; z.plFila = filaN; z.plN = j; z.plDelGeneral = true; z.state = 'perseguir'; z.lastX = p.x; z.lastY = p.y; parts.push({ x: z.x, y: z.y - 10, t: 0, ring: 1 }); }
      }
      return;
    }
    for (var i = 0; i < 3; i++) {
      var type = FICHA.summon[i === 2 ? 1 : 0], x = rand(A.x0 + 30, A.x1 - 30), y = rand(A.y0 + 30, A.y1 - 30);
      for (var k = 0; k < 40 && (dist(x, y, p.x, p.y) < 80 || W().collideCircle(x, y, 6)); k++) { x = rand(A.x0 + 30, A.x1 - 30); y = rand(A.y0 + 30, A.y1 - 30); }
      var z2 = Z.spawn(type, x, y); if (z2) { z2._jefe = 1; z2.state = 'perseguir'; z2.lastX = p.x; z2.lastY = p.y; parts.push({ x: x, y: y - 10, t: 0, ring: 1 }); }
    }
  }
  function reclutasVivos(G) { var n = 0; (G.zombies || []).forEach(function (z) { if (z.plDelGeneral && z.state !== 'muerto') n++; }); return n; }
  var charcos = [];
  function rompe(s) {   // una barrica rota a golpes: queda el charco
    J.rotas = (J.rotas || 0) + 1; charcos.push({ x: s.x, y: s.y + 8, t: 0 }); if (charcos.length > 5) charcos.shift();
    parts.push({ x: s.x, y: s.y + 6, t: 0, ring: 20 }); addText('¡BARRICA ROTA!', s.x, s.y - 14, '#ffb0a0'); sfx('boss.slam', { x: s.x, y: s.y });
    if (ACH.fx && ACH.fx.burst) { try { ACH.fx.burst(s.x, s.y, '#8e2a1e', 10); } catch (e) { /* nada */ } }
  }
  function slam(G) {
    var p = G.player, R = 62;
    parts.push({ x: J.x, y: J.y, t: 0, ring: R });
    sfx('boss.slam', { x: J.x, y: J.y });
    if (FICHA.id === 'tinajon') { charcos.push({ x: J.x, y: J.y, t: 0 }); if (charcos.length > 4) charcos.shift(); }
    if (ACH.fx && ACH.fx.shake) { try { ACH.fx.shake(4, 0.25); } catch (e) { /* nada */ } }
    if (p.hp > 0 && dist(J.x, J.y, p.x, p.y) < R && (p.z || 0) < 6) {
      hurtP(G, 10, J.x, J.y, 60);
      if (FICHA.slamSlow) { p.jmSlowT = 2.0; toast('¡MEGÁFONO! Te zumban los oídos…'); }
    }
  }
  function updateAtk(G, dt) {
    var a = J.atk; a.t += dt;
    var p = G.player;
    if (a.t < a.wind) { if (a.k !== 'dash') J.flip = p.x < J.x; return; }
    if (JX.firmaPaso(G, J, a, dt, W().arena, null, slam)) return;
    if (a.k === 'shot') { if (!a.done) { a.done = true; fire(G); } if (a.t > a.wind + 0.35) J.atk = null; return; }
    if (a.k === 'slam') { if (!a.done) { a.done = true; slam(G); } if (a.t > a.wind + 0.4) J.atk = null; return; }
    if (a.k === 'summon') { if (!a.done) { a.done = true; summon(G); } if (a.t > a.wind + 0.3) J.atk = null; return; }
    if (a.k === 'dash') {
      var sp = 190 * dt, hit = W().moveCircle(J, a.dx * sp, a.dy * sp, 10);
      J.flip = a.dx < 0;
      if (p.hp > 0 && !a.hitP && dist(J.x, J.y, p.x, p.y) < 20) { a.hitP = true; hurtP(G, 13, J.x - a.dx * 20, J.y - a.dy * 20, 70); }
      if (FICHA.id === 'tinajon' && JX.resbalon(J, a, charcos, sayLine)) return;
      if (FICHA.id === 'general') JX.fuego(G, J, a);
      if ((hit || a.t > a.wind + 1.4) && JX.embestidaFin(J, a, sayLine)) return;
      if (hit) { J.atk = null; J.dizzyT = 2.2; sayLine(FICHA.lines.dizzy); sfx('jm.choque', { x: J.x, y: J.y }); if (ACH.fx && ACH.fx.shake) { try { ACH.fx.shake(3, 0.2); } catch (e) { /* nada */ } } }
      else if (a.t > a.wind + 1.4) J.atk = null;
    }
  }
  function update(G, dt) {
    J.t += dt;
    for (var i = texts.length - 1; i >= 0; i--) { texts[i].t += dt; if (texts[i].t > 1.6) texts.splice(i, 1); }
    for (i = parts.length - 1; i >= 0; i--) { parts[i].t += dt; if (parts[i].t > 0.5) parts.splice(i, 1); }
    var p = G.player; if (!p) return;
    if (p.jmSlowT > 0) p.jmSlowT -= dt;
    for (i = charcos.length - 1; i >= 0; i--) { charcos[i].t += dt; if (charcos[i].t > 11) charcos.splice(i, 1); else if (dist(charcos[i].x, charcos[i].y, p.x, p.y) < 26) p.plCharco = 0.2; }
    if (p.plCharco > 0) p.plCharco -= dt;
    if (J.state === 'espera') {
      if (JM.flag && JM.flag('jefe')) { J.state = 'vencido'; return; }
      if (inArena(p.x, p.y) && !atGate(p) && p.hp > 0) start();
      return;
    }
    if (J.state !== 'pelea') return;
    if (J.hurtT > 0) J.hurtT -= dt;
    if (J.contactCD > 0) J.contactCD -= dt;
    if (J.pararT > 0) J.pararT -= dt;
    JX.sigue(G, J, dt, shots, FICHA.shot === 'barrica' ? rompe : null);
    JX.riesgos(G, J, dt, function (dm, x, y) { hurtP(G, dm, x, y, 40); });
    // proyectiles
    for (i = shots.length - 1; i >= 0; i--) {
      var s = shots[i]; s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (JX.vuela(G, J, s, damage, sayLine)) { if (J.state !== 'pelea') return; shots.splice(i, 1); continue; }   // si ese golpe lo tumbó, la lista ya está vacía
      if (J.state !== 'pelea') return;
      var gone = s.t > (FICHA.shot === 'barrica' ? 3 : 2) || (W().isSolidTile && W().isSolidTile(Math.floor(s.x / 16), Math.floor(s.y / 16)));
      if (!gone && !s.dev && p.hp > 0 && dist(s.x, s.y, p.x, p.y - 8) < (FICHA.shot === 'barrica' ? 13 : 9) && (p.z || 0) < 6) { hurtP(G, FICHA.shotDmg, s.x, s.y, FICHA.shot === 'barrica' ? 40 : 20); gone = !JX.rebota(G, J, s); }
      if (gone) shots.splice(i, 1);
    }
    if (J.dizzyT > 0) { J.dizzyT -= dt; syncBar(); return; }
    if (J.atk) { updateAtk(G, dt); }
    else {
      J.cd -= dt;
      var d = dist(J.x, J.y, p.x, p.y);
      if (true) { var sp = FICHA.speed * (J.hp / J.hpMax < 0.33 ? 1.25 : 1) * dt; if (!JX.camina(G, J, dt, sp, W()) && d > 46) W().moveCircle(J, (p.x - J.x) / d * sp, (p.y - J.y) / d * sp, 10); }
      J.flip = p.x < J.x;
      if (J.cd <= 0 && p.hp > 0) { begin(G, pick(G)); J.cd = rand(1.1, 1.9) * (J.hp / J.hpMax < 0.33 ? 0.75 : 1); }
    }
    // contacto
    if (p.hp > 0 && J.contactCD <= 0 && dist(J.x, J.y, p.x, p.y) < 16) { J.contactCD = 0.9; hurtP(G, 8, J.x, J.y, 40); }
  }

  /* ---------------- Daño al jefe ---------------- */
  function hittable() { return J.state === 'pelea' && !J.dead; }
  function damage(G, dmg, x, y, src) {
    if (!hittable() || !(dmg > 0)) return 0;
    var fila = FICHA.id === 'general' && J.dizzyT <= 0 && reclutasVivos(G) > 0;
    var m = (J.dizzyT > 0 ? 1.5 : fila ? 0.5 : 1) * (function () { var D = window.ACH && ACH.dif, m = D && typeof D.bossDmgMul === 'function' ? +D.bossDmgMul() : 1; return m > 0 && isFinite(m) ? m : 1; })();   // v0.16 PAPAYA: golpes ×2 al jefe
    J.hp -= dmg * m; J.hurtT = 0.12; flashBar(); syncBar();
    addText(m > 1 ? '¡MAREADO!' : fila ? '¡LA FILA LO CUBRE!' : '-' + Math.round(dmg * m * 10) / 10, J.x + rand(-8, 8), J.y - 70, m > 1 ? '#3ad6ff' : fila ? '#8ac8e8' : '#ffe500');
    sfx('hit.zombie', { x: J.x, y: J.y });
    if (ACH.fx && ACH.fx.burst) { try { ACH.fx.burst(J.x, J.y - 24, '#ffe08a', 6); } catch (e) { /* nada */ } }
    if (J.hp <= 0) die(G);
    return 1;
  }
  function onSwing(G, sw) {
    if (!sw || !hittable()) return 0;
    var nd = JX.golpe(G, J, sw, shots, FICHA.shot === 'barrica' ? rompe : null);
    var cx = J.x, cy = J.y - 22, d = dist(sw.x, sw.y, cx, cy), dd = dist(sw.x, sw.y, J.x, J.y), R = (sw.range || 24) + 18;
    var full = (sw.arc || 0) >= 6;
    var ang = Math.abs(wrapA(Math.atan2(cy - sw.y, cx - sw.x) - (sw.ang || 0)));
    if (dd < 22 || (Math.min(d, dd) < R && (full || ang < (sw.arc || Math.PI / 2) / 2 + 0.45))) return damage(G, sw.dmg !== undefined ? sw.dmg : 1, sw.x, sw.y, sw.kind);
    return nd;
  }
  function onProjectile(G, pr) {
    if (!pr || !hittable()) return false;
    var t = G.time || G.clock || 0;
    if (pr._jmHitAt !== undefined && t - pr._jmHitAt < 0.35) return false;
    var r = pr.r || 2, kind = String(pr.kind || 'stone');
    if (dist(pr.x, pr.y, J.x, J.y - 18) > r + 18) return false;
    pr._jmHitAt = t; pr._cvHitAt = t; pr._brHitAt = t; pr.cvHit = 'jefe';
    var dmg = typeof pr.dmg === 'number' ? pr.dmg : 1;
    if (kind === 'ball') dmg *= 1.5;
    if (/^throw:helado/.test(kind)) dmg = 0.5;
    damage(G, Math.max(0.5, dmg), pr.x, pr.y, kind);
    return true;
  }
  function die(G) {
    J.dead = true; J.hp = 0; J.state = 'muriendo'; J.atk = null; J.alto = 0; JX.calma(); shots.length = 0; syncBar();
    sfx('boss.die', { x: J.x, y: J.y });
    // los convocados que queden también descansan
    (G.zombies || []).forEach(function (z) { if (z.state !== 'muerto' && inArena(z.x, z.y) && ACH.ent && ACH.ent.hitZombie) { try { ACH.ent.hitZombie(G, z, 0, 0, { dmg: 99, src: 'jefe' }); } catch (e) { /* nada */ } } });
    setTimeout(function () {
      showBar(false);
      if (JM.flag) JM.flag('jefe', true);
      try { if (ACH.hab && ACH.hab.addXP) ACH.hab.addXP(150, true); } catch (e) { /* nada */ }
      try { if (ACH.inv && ACH.inv.drop) ACH.inv.drop(J.x, J.y + 10, FICHA.drops, true); } catch (e2) { /* nada */ }
      var end = function () {
        J.state = 'vencido'; closeGate(false);
        if (FICHA.id === 'tinajon' && JM.perros && !JM.perros.has()) { try { JM.perros.adopt('machu'); } catch (eP) { /* nada */ } }   // Machu sale de la bodega y se va con Alexander
        try { if (ACH.objetivo && ACH.objetivo.diario) ACH.objetivo.diario(FICHA.cura[0], FICHA.cura[1], FICHA.cura[2]); } catch (e3) { /* nada */ }
        setTimeout(function () { if (JM.finish) JM.finish({ jefe: FICHA.id }); }, 1200);
      };
      var DS = ACH.despedida;   // PUEBLOLIBRE.md §8: la despedida corta de cada jefe
      if (DS && typeof DS.play === 'function') { try { if (DS.play(FICHA.id, { lines: FICHA.fin, onEnd: end }) !== false) return; } catch (eD) { console.warn('[ACHORADO pl] despedida', eD); } }
      if (JM.talk) JM.talk(FICHA.fin, end, { id: 'pl.fin.' + FICHA.id }); else end();
    }, 900);
  }

  /* ---------------- Primera persona: el jefe en 3D (cuerpos3d.js, PRIMERA-PERSONA.md «Cuerpos 3D») ----------------
     Un humanoide a medida (kind 'modelo': ACH.cuerpos3d.buildHumanoid + piezas propias) del alto del sprite (~2.3× una persona), con
     los colores de js/pueblolibre/arte.js. Poses propias: el compadre baila la marinera con su pañuelo, se empina el jarro y embiste con
     la panza; el general levanta la vara de mando, marcha, pisotea y saluda. También el mareo y la caída al morir. Solo lee J. */
  var C3J = { deadAt: -1 };
  var C3SKIN = ['#4a6250', '#64825f', '#86a67a', '#a9c294'];
  var C3SCALE = SUB === 1 ? 2.2 : 2.15;
  function c3look(C3, o) {
    var L = {}, k; for (k in C3.HUMAN_DEF) L[k] = C3.HUMAN_DEF[k];
    C3.merge(L, o); L.seed = 91 + SUB; L.key = 'pl:jefe:' + FICHA.id;
    return L;
  }
  function c3buildTinajon(C3) {
    var R = C3.rampOf, R4 = C3.R4, HB = C3.HB;
    var PO = R4(['#5e1a14', '#8e2a1e', '#c8402c', '#e86450']), SH = R4(['#968e7a', '#c4bca8', '#ece6d6', '#ffffff']), ST = R4(['#7a6436', '#b49a5c', '#dcc68a', '#f6e8b8']), YE = C3.C('#e8c22a'), GD = R4(['#7a5a10', '#a8841a', '#e8c22a', '#fff0a0']);
    var L = c3look(C3, { H: 27, head: 8.4, hip: 8.6, torso: 10, tw: 11, td: 7, fat: 1, skin: C3SKIN, hair: { s: 'corto', c: ['#141218', '#1c1a22', '#2e2a30', '#3a3036'] }, mustache: true,
      top: PO, slv: 'long', bot: ['#141218', '#1c1a22', '#2e2a30', '#3a3036'], shoe: '#3a1a1e', eyes: 'zombie', mouth: 'wide', rot: 1, belt: false });
    var M = C3.buildHumanoid(L), d = M.d, tw = d.tw, td = d.td, hz = -d.fa - 0.3, s = 500;
    var rayas = function (t, f) { if (f > 3) return; for (var x = 1; x < t.w; x += 4) C3.vline(t, x, YE); var y0 = t.h - 2; C3.rect(t, 0, y0, t.w, 2, YE); for (var x2 = 0; x2 < t.w; x2 += 2) C3.px(t, x2, y0 + 1, PO[1]); };
    // la panza de barrica que revienta la camisa (con sus botones) y el correaje con hebilla dorada
    M.cbox(HB.torso, -tw * 0.56, -td * 0.5, -1.2, tw * 1.12, td * 0.5 + td * 0.5 + 3.2, d.torso * 0.62, SH, s, 0.05, function (t, f) {
      if (f === 2) { for (var y = 2; y < t.h - 1; y += 4) C3.rect(t, t.w / 2 - 1, y, 2, 2, C3.C('#6a8a5a')); C3.hline(t, 0, SH[1]); }
      if (f < 4) C3.hline(t, t.h - 1, SH[1]);
    }, 'torso');
    M.cbox(HB.hips, -tw * 0.52, -td * 0.52, -1.6, tw * 1.04, td * 1.04 + 1.6, 1.6, R('#1c1a22'), s + 1, 0, function (t, f) { if (f === 2) C3.rect(t, t.w / 2 - 2, 0, 4, t.h, GD[2]); }, 'pelvis');
    // el poncho a rayas sobre los hombros, con su fleco
    M.cbox(HB.torso, -tw / 2 - 0.5, -td / 2 - 0.5, d.torso * 0.5, tw + 1, td + 1.4, d.torso * 0.52, PO, s + 2, 0.06, rayas, 'torso');
    // sombrero de paja de ala anchísima con cinta negra
    M.cbox(HB.head, -d.hw / 2 - 5.5, -d.hd / 2 - 4.5, d.hh * 0.72, d.hw + 11, d.hd + 9, 0.8, ST, s + 3, 0.15, function (t, f) { if (f === 4 || f === 5) for (var y = 1; y < t.h; y += 3) C3.hline(t, y, ST[1]); }, 'hat');
    M.cbox(HB.head, -d.hw / 2 + 0.2, -d.hd / 2 + 0.2, d.hh * 0.72, d.hw - 0.4, d.hd - 0.4, d.hh * 0.55, ST, s + 4, 0.15, function (t, f) { if (f < 4) C3.rect(t, 0, t.h - 3, t.w, 2, C3.C('#1c1a22')); }, 'hat');
    // la nariz colorada de la jarana
    M.cbox(HB.head, -0.9, d.hd / 2 - 0.2, d.hh * 0.3, 1.8, 1.1, 1.5, R('#c8202c'), s + 5, 0, null, 'head');
    // el pañuelo de la marinera (derecha) y el jarro de barro con espuma (izquierda)
    M.cbox(HB.faR, -1.6, 0.9, hz - 5.6, 3.6, 0.4, 6, R4(['#c4bca8', '#ece6d6', '#ffffff', '#ffffff']), s + 6, 0.03, function (t, f) { if (f === 2 || f === 3) { C3.hline(t, t.h - 1, SH[1]); for (var x = 0; x < t.w; x += 2) C3.px(t, x, t.h - 2, SH[2]); } }, 'acc');
    M.cbox(HB.faL, -1.8, 0.6, hz - 2.2, 3.6, 3.6, 4.4, R4(['#5a2e18', '#7a3e22', '#b0623a', '#d88a5a']), s + 7, 0.1, function (t, f) { if (f === 4) t.d.fill(C3.C('#f6f0dc')); if (f < 4) C3.hline(t, 0, C3.C('#f6f0dc')); }, 'acc');
    M.cbox(HB.faL, -0.5, 4.1, hz - 1.4, 1, 1.2, 2.8, R4(['#5a2e18', '#7a3e22', '#b0623a', '#d88a5a']), s + 8, 0, null, 'acc');
    return M;
  }
  function c3buildGeneral(C3) {
    var R = C3.rampOf, R4 = C3.R4, HB = C3.HB;
    var OL = R4(['#2e3824', '#3e4c30', '#566842', '#7a8c5c']), GD = R4(['#7a5a10', '#a8841a', '#e8c22a', '#fff0a0']), RED = C3.C('#c8202c'), BK = R4(['#141218', '#1c1a22', '#2e2c36', '#4e4e60']);
    var L = c3look(C3, { H: 28, head: 8.4, hip: 9.4, torso: 10, tw: 11.5, td: 6, fat: 1, skin: C3SKIN, hair: { s: 'corto', c: ['#968e7a', '#c4bca8', '#ece6d6', '#ffffff'] }, mustache: true,
      top: OL, slv: 'long', bot: OL, shoe: ['#1c1a22', '#2e2c36', '#3e3c48', '#5a5a66'], socks: C3.C('#2e2c36'), stripeLeg: RED, eyes: 'zombie', mouth: 'closed', rot: 1, belt: false });
    var M = C3.buildHumanoid(L), d = M.d, tw = d.tw, td = d.td, hz = -d.fa - 0.3, s = 600;
    // pechera: botones dorados, medallas a la derecha y la banda roja en diagonal
    M.cbox(HB.torso, -tw / 2 + 0.2, td / 2, 1.6, tw - 0.4, 0.3, d.torso - 2.2, OL, s, 0.05, function (t, f) {
      if (f !== 2) return;
      for (var y = 2; y < t.h - 2; y += 5) { C3.rect(t, t.w * 0.38, y, 2, 2, GD[2]); C3.rect(t, t.w * 0.62 - 2, y, 2, 2, GD[2]); }
      var MC = ['#c8202c', '#2a62d0', '#e8c22a', '#1fa05a']; for (var i = 0; i < 4; i++) { C3.rect(t, 2 + i * 3, 4, 2, 3, C3.C(MC[i])); C3.rect(t, 2 + i * 3, 7, 2, 2, GD[2]); }
      for (var x = 0; x < t.w; x++) { var yy = Math.round(x / t.w * (t.h - 1)); C3.rect(t, x, yy - 1, 1, 3, RED); }
    }, 'torso');
    // charreteras doradas con fleco
    [1, -1].forEach(function (sx, i) { M.cbox(HB.torso, sx > 0 ? tw / 2 - 2.6 : -tw / 2 - 1.2, -td / 2 + 0.2, d.torso - 0.2, 3.8, td - 0.4, 1, GD, s + 1 + i, 0.05, function (t, f) { if (f < 4) for (var x = 0; x < t.w; x += 2) C3.px(t, x, t.h - 1, GD[0]); }, 'torso'); });
    // correaje negro y hebilla
    M.cbox(HB.torso, -tw / 2 - 0.2, -td / 2 - 0.2, 0, tw + 0.4, td + 0.4, 1.6, BK, s + 3, 0, function (t, f) { if (f === 2) C3.rect(t, t.w / 2 - 2, 0, 4, t.h, GD[2]); }, 'torso');
    // la gorra de plato: copa ancha, cinta dorada, escudo y visera negra
    M.cbox(HB.head, -d.hw / 2 - 0.3, -d.hd / 2 - 0.3, d.hh * 0.66, d.hw + 0.6, d.hd + 0.6, 1.6, BK, s + 4, 0, function (t, f) { if (f < 4) C3.hline(t, 0, GD[2]); }, 'hat');
    M.cbox(HB.head, -d.hw / 2 - 1.3, -d.hd / 2 - 1.1, d.hh * 0.66 + 1.5, d.hw + 2.6, d.hd + 2.2, 2.2, OL, s + 5, 0.06, function (t, f) { if (f === 2) C3.rect(t, t.w / 2 - 1, t.h / 2 - 1, 3, 3, GD[3]); }, 'hat');
    M.cbox(HB.head, -d.hw / 2 + 0.3, d.hd / 2, d.hh * 0.62, d.hw - 0.6, 2.4, 0.5, BK, s + 6, 0, null, 'hat');
    // el parche en el ojo derecho y su tira
    M.cbox(HB.head, d.hw * 0.06, d.hd / 2 - 0.15, d.hh * 0.42, d.hw * 0.36, 0.5, d.hh * 0.26, BK, s + 7, 0, null, 'head');
    M.cbox(HB.head, -d.hw / 2 - 0.1, d.hd / 2 - 0.2, d.hh * 0.6, d.hw + 0.2, 0.35, 0.4, BK, s + 8, 0, null, 'head');
    // la vara de mando (derecha) y el guante blanco (izquierda)
    M.cbox(HB.faR, -0.45, 0.5, hz - 9.5, 0.9, 0.9, 11.5, R4(['#141218', '#2a1a12', '#3a2418', '#5a3a26']), s + 9, 0, function (t, f) { if (f < 4) { C3.rect(t, 0, 0, t.w, 2, GD[2]); C3.rect(t, 0, t.h - 2, t.w, 2, GD[2]); } }, 'acc');
    M.cbox(HB.faL, -d.at / 2 - 0.2, -d.at / 2 - 0.2, hz - 0.6, d.at + 0.4, d.at + 0.4, 2.6, R4(['#c4bca8', '#ece6d6', '#f6f2ea', '#ffffff']), s + 10, 0, null, 'acc');
    return M;
  }
  function c3build(C3) { return FICHA.id === 'tinajon' ? c3buildTinajon(C3) : c3buildGeneral(C3); }
  // fase del jefe: {k, u} con k = idle · aviso-<ataque> · <ataque> · mareo · muere
  function c3fase() {
    if (J.state === 'muriendo') return { k: 'muere', u: C3J.deadAt >= 0 ? Math.min(1, (J.t - C3J.deadAt) / 0.6) : 0 };
    if (J.dizzyT > 0) return { k: 'mareo', u: J.dizzyT };
    var a = J.atk; if (!a) return { k: 'idle', u: 0 };
    if (a.t < a.wind) return { k: 'aviso-' + (a.pose || a.k), u: a.t / a.wind };
    return { k: a.pose || a.k, u: a.t - a.wind };
  }
  function c3animate(inst, p, t, st, cam) {
    var C3 = ACH.cuerpos3d, HB = C3.HB, S = C3.setP, T = C3.setT, A = C3.addP, d = inst.model.d, f = c3fase(), tin = FICHA.id === 'tinajon';
    C3.poseHuman(inst, { anim: 'idle', lookR: 260 }, cam);   // paso, respiración y mirada
    var w = Math.sin(t * 7), k = f.u;
    switch (f.k) {
      case 'idle':
        if (tin) {   // borracho de jarana: se bambolea, agita el pañuelo y de rato en rato se empina el jarro
          A(p, HB.torso, 2, Math.sin(t * 1.3) * 0.1); A(p, HB.head, 2, Math.sin(t * 1.3 + 0.6) * 0.14);
          S(p, HB.uaR, 0, 0.5, -0.5 - Math.max(0, Math.sin(t * 3)) * 0.4); S(p, HB.faR, 0, 0.6 + Math.sin(t * 6) * 0.3, 0);
          var tr = Math.max(0, Math.sin(t * 0.8)); tr = tr > 0.75 ? (tr - 0.75) * 4 : 0;
          S(p, HB.uaL, 0.3 * tr, 0.4 + tr * 1.5, 0.3); S(p, HB.faL, 0, 0.5 + tr * 1.4, 0); A(p, HB.head, 1, tr * 0.5);
        } else {   // firmes: pecho afuera, la vara bajo el brazo y el guante a la espalda
          S(p, HB.uaR, 0, 0.2, -0.12); S(p, HB.faR, 0, 1.35, 0); S(p, HB.uaL, 0, -0.35, 0.1); S(p, HB.faL, 0, 0.6, 0); A(p, HB.torso, 1, 0.08);
          A(p, HB.head, 0, Math.sin(t * 0.5) * 0.35);
        }
        break;
      case 'aviso-shot':
        if (tin) { S(p, HB.uaR, 0, 0.4, -2.6 - k * 0.2); S(p, HB.uaL, 0, 0.4, 2.6 + k * 0.2); S(p, HB.faR, 0, 0.6, 0); S(p, HB.faL, 0, 0.6, 0); A(p, HB.torso, 1, 0.2 * k); }   // jarro y pañuelo arriba, como en el sprite
        else { S(p, HB.uaR, 0, 0.3, -2.7); S(p, HB.faR, 0, 0.3, 0); S(p, HB.uaL, 0, 0.5, 2.2 + w * 0.15); S(p, HB.faL, 0, 1.2, 0); A(p, HB.torso, 1, 0.12 * k); }   // la vara en alto
        break;
      case 'shot':   // lanza (barricas o la orden de tirar las ollas): los brazos hacia adelante
        if (tin) { S(p, HB.uaR, 0, Math.max(1.2, 2.8 - k * 6), -0.2); S(p, HB.uaL, 0, Math.max(1.2, 2.8 - k * 6), 0.2); S(p, HB.faR, 0, 0.1, 0); S(p, HB.faL, 0, 0.1, 0); A(p, HB.torso, 1, -0.3); }
        else { S(p, HB.uaR, 0, 1.6, -0.05); S(p, HB.faR, 0, 0.05, 0); S(p, HB.uaL, 0, -0.35, 0.1); S(p, HB.faL, 0, 0.6, 0); A(p, HB.torso, 1, -0.15); }
        break;
      case 'aviso-dash': case 'dash':
        if (tin) {   // embiste con la panza: se echa para atrás, los brazos atrás
          A(p, HB.torso, 1, 0.3); S(p, HB.uaR, 0, -0.7, -0.4); S(p, HB.uaL, 0, -0.7, 0.4); S(p, HB.faR, 0, 0.3, 0); S(p, HB.faL, 0, 0.3, 0);
        } else {   // carga con la vara por delante
          A(p, HB.torso, 1, -0.35); S(p, HB.uaR, 0, 1.5, -0.05); S(p, HB.faR, 0, 0.1, 0); S(p, HB.uaL, 0, -0.6, 0.15); S(p, HB.faL, 0, 0.4, 0);
        }
        if (f.k === 'aviso-dash') { T(p, HB.hips, 0, -0.4, -1.2 * k); S(p, HB.thR, 0, 0.5 * k, 0); S(p, HB.shR, 0, -0.8 * k, 0); S(p, HB.thL, 0, 0.2 * k, 0); S(p, HB.shL, 0, -0.5 * k, 0); }
        break;
      case 'aviso-slam':
        if (tin) { S(p, HB.uaR, 0, 0.3, -2.5); S(p, HB.uaL, 0, 0.3, 2.5); S(p, HB.faR, 0, 0.8, 0); S(p, HB.faL, 0, 0.8, 0); T(p, HB.hips, 0, 0, 1.2 * k); S(p, HB.thR, 0, 0.6 * k, -0.2); S(p, HB.shR, 0, -1.1 * k, 0); S(p, HB.thL, 0, 0.6 * k, 0.2); S(p, HB.shL, 0, -1.1 * k, 0); }   // salta para el panzazo
        else { S(p, HB.thR, 0, 1.5 * k, 0); S(p, HB.shR, 0, -1.4 * k, 0); S(p, HB.uaR, 0, 0.3, -2.7); S(p, HB.faR, 0, 0.3, 0); A(p, HB.torso, 1, 0.1); }   // levanta la rodilla para el pisotón
        break;
      case 'slam': {
        var e = Math.min(1, k / 0.12);
        if (tin) { T(p, HB.hips, 0, 0.6 * e, -2.6 * e); A(p, HB.torso, 1, -0.5 * e); S(p, HB.thR, 0, 1.0 * e, -0.25); S(p, HB.shR, 0, -1.4 * e, 0); S(p, HB.thL, 0, 1.0 * e, 0.25); S(p, HB.shL, 0, -1.4 * e, 0); S(p, HB.uaR, 0, 0.6, -1.3); S(p, HB.uaL, 0, 0.6, 1.3); S(p, HB.faR, 0, 0.4, 0); S(p, HB.faL, 0, 0.4, 0); }
        else { S(p, HB.thR, 0, 1.5 * (1 - e), 0); S(p, HB.shR, 0, -1.4 * (1 - e), 0); S(p, HB.uaR, 0, 0.3 + 1.6 * e, -2.7 * (1 - e)); S(p, HB.faR, 0, 0.3, 0); A(p, HB.torso, 1, -0.3 * e); T(p, HB.hips, 0, 0, -0.8 * e); }
        break;
      }
      case 'aviso-summon': case 'summon':
        if (tin) {   // la marinera: el pañuelo en alto que gira, la otra mano en la cintura, la cadera que va y viene
          S(p, HB.uaR, Math.sin(t * 5) * 0.4, 0.5, -2.4); S(p, HB.faR, 0, 0.8 + Math.sin(t * 10) * 0.4, 0); S(p, HB.uaL, 0, -0.2, 0.9); S(p, HB.faL, 0, 1.8, 0);
          T(p, HB.hips, Math.sin(t * 5) * 0.9, 0, Math.abs(Math.sin(t * 5)) * 0.5); A(p, HB.torso, 2, -Math.sin(t * 5) * 0.12); S(p, HB.thR, 0, Math.max(0, Math.sin(t * 5)) * 0.6, 0); S(p, HB.shR, 0, -Math.max(0, Math.sin(t * 5)) * 0.9, 0);
        } else {   // el saludo militar con la izquierda y la vara arriba
          S(p, HB.uaL, -0.5, 1.2, 1.25); S(p, HB.faL, 0, 2.3, 0); S(p, HB.uaR, 0, 0.3, -2.7 + w * 0.15); S(p, HB.faR, 0, 0.3, 0); A(p, HB.torso, 1, 0.1);
        }
        break;
      case 'mareo':
        S(p, HB.torso, Math.sin(t * 5) * 0.2, -0.1, Math.sin(t * 6) * 0.22); S(p, HB.head, Math.sin(t * 4) * 0.5, 0.25, Math.sin(t * 7) * 0.3);
        S(p, HB.uaR, 0, 0.3, -0.7 - Math.sin(t * 6) * 0.3); S(p, HB.uaL, 0, 0.3, 0.7 - Math.sin(t * 6) * 0.3); S(p, HB.faR, 0, 0.4, 0); S(p, HB.faL, 0, 0.4, 0);
        T(p, HB.hips, Math.sin(t * 6) * 0.8, 0, -0.6); break;
      case 'muere': {   // cae de espaldas
        var e2 = k * k;
        S(p, HB.base, 0, e2 * 1.52, 0); T(p, HB.base, 0, 0, e2 * d.td * 0.5);
        S(p, HB.uaR, 0, 2.4 * e2, -0.6 * e2); S(p, HB.uaL, 0, 2.1 * e2, 0.7 * e2); S(p, HB.head, 0.4 * e2, 0.3 * e2, 0); break;
      }
    }
    if (f.k !== 'muere' && f.k !== 'mareo') A(p, HB.head, 1, -0.2);   // es enorme: mira hacia abajo, a Alexander
  }
  function c3tag() {
    var G = ACH.G, p = G && G.player, a = J.atk, dash = !!(a && a.k === 'dash');
    if (J.state === 'muriendo') { if (C3J.deadAt < 0) C3J.deadAt = J.t; } else C3J.deadAt = -1;
    return { kind: 'modelo', key: 'pl:jefe:' + FICHA.id, ent: J, scale: C3SCALE, turn: true, z: J.alto || 0,
      yaw: dash && a.dx !== undefined ? Math.atan2(a.dy, a.dx) : (p ? Math.atan2(p.y - J.y, p.x - J.x) : 0),
      alpha: C3J.deadAt >= 0 ? 1 - 0.3 * Math.min(1, (J.t - C3J.deadAt) / 0.6) : 1,   // al caer queda medio transparente, como el sprite (0.7) mientras dura la despedida
      hurt: J.hurtT > 0, build: c3build, animate: c3animate };
  }

  /* ---------------- Dibujo ---------------- */
  function spr(which) { var A = JM.art; try { var S = A && A.jefe ? A.jefe(FICHA.id) : null; if (!S) return null; return which === 'hurt' ? S.hurt : which === 'wind' ? S.wind : S.idle[Math.floor(J.t * 5) % S.idle.length]; } catch (e) { return null; } }
  function blit(g, s, x, y, flip) {
    if (!flip) { g.drawImage(s, Math.round(x - s.ax), Math.round(y - s.ay)); return; }
    g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(-1, 1); g.drawImage(s, -s.ax, -s.ay); g.restore();
  }
  function visible() { return J.state === 'pelea' || J.state === 'entrada' || J.state === 'muriendo' || J.state === 'espera'; }
  function drawables(G, out) {
    if (!visible() || J.state === 'vencido') return;
    var V = (ACH.render && ACH.render.VIEW) || { w: 480, h: 270 }, c = G.cam;
    var pp = ACH.primera && ACH.primera.active && ACH.primera.active() ? 360 : 0;   // en primera persona se ve más allá de la pantalla de la 3D
    if (J.x < c.x - 80 - pp || J.x > c.x + V.w + 80 + pp || J.y < c.y - 40 - pp || J.y > c.y + V.h + 90 + pp) return;
    // avisos en el piso (debajo de todo)
    if (J.atk && J.atk.t < J.atk.wind) {
      out.push({ y: -1e5 + J.y, x: J.x, draw: function (g, cx, cy) {
        var a = J.atk, k = a.t / a.wind, blink = Math.floor(J.t * 12) % 2;
        g.globalAlpha = 0.25 + 0.35 * k * (blink ? 1 : 0.6);
        g.fillStyle = '#ff2e3a';
        if (a.k === 'slam') { g.beginPath(); g.ellipse(Math.round(J.x - cx), Math.round(J.y - cy), 62, 30, 0, 0, 6.283); g.fill(); }
        else if (a.k === 'dash') { g.save(); g.translate(Math.round(J.x - cx), Math.round(J.y - cy)); g.rotate(Math.atan2(a.dy, a.dx)); g.fillRect(0, -10, 240, 20); g.restore(); }
        else if (a.k === 'summon') { g.fillStyle = '#ffe500'; g.beginPath(); g.ellipse(Math.round(J.x - cx), Math.round(J.y - cy), 30, 14, 0, 0, 6.283); g.fill(); }
        g.globalAlpha = 1;
      } });
    }
    out.push({ y: J.y, x: J.x, m3d: c3tag(), draw: function (g, cx, cy) {
      g.fillStyle = 'rgba(20,12,24,.35)'; g.beginPath(); g.ellipse(Math.round(J.x - cx), Math.round(J.y - cy), 16, 5, 0, 0, 6.283); g.fill();
      var s = J.hurtT > 0 ? spr('hurt') : (J.atk && J.atk.t < J.atk.wind ? spr('wind') : spr('idle'));
      var wob = J.dizzyT > 0 ? Math.round(Math.sin(J.t * 18) * 2) : 0;
      if (J.state === 'muriendo') g.globalAlpha = 0.7;
      if (s) blit(g, s, J.x + wob - cx, J.y - cy - (J.alto || 0), J.flip);
      else { g.fillStyle = FICHA.col; g.fillRect(Math.round(J.x - cx) - 14, Math.round(J.y - cy) - 54, 28, 54); }
      g.globalAlpha = 1;
      if (J.dizzyT > 0) { g.fillStyle = '#ffe500'; for (var i = 0; i < 3; i++) { var a = J.t * 5 + i * 2.1; g.fillRect(Math.round(J.x - cx + Math.cos(a) * 14) - 1, Math.round(J.y - cy - 62 + Math.sin(a) * 4) - 1, 3, 3); } }
    } });
  }
  function drawShot(g, s, cx, cy) {
    var x = Math.round(s.x - cx), y = Math.round(s.y - cy);
    if (FICHA.shot === 'barrica') {   // la barrica rueda: zunchos que giran
      var r = Math.floor(s.t * 14) % 4;
      g.fillStyle = 'rgba(20,12,24,.35)'; g.fillRect(x - 9, y + 14, 18, 3);
      g.fillStyle = '#1c1a22'; g.fillRect(x - 9, y - 1, 18, 16); g.fillStyle = '#8a5a34'; g.fillRect(x - 8, y, 16, 14);
      g.fillStyle = '#3a3a40'; g.fillRect(x - 8, y + 2 + r, 16, 2); g.fillRect(x - 8, y + ((r + 2) % 4) + 8, 16, 2);
      return;
    }
    var k = s.c % 3;   // ollas, zapatos y una tetera
    g.fillStyle = '#1c1a22'; g.fillRect(x - 4, y - 3, 9, 7);
    g.fillStyle = k === 0 ? '#8a8a92' : k === 1 ? '#5a3620' : '#c8402c'; g.fillRect(x - 3, y - 2, 7, 5);
    if (k === 0) { g.fillStyle = '#c8c8d0'; g.fillRect(x - 3, y - 2, 7, 1); } else if (k === 1) { g.fillStyle = '#f3efe2'; g.fillRect(x - 3, y + 2, 7, 1); }
  }
  function drawTop(g, G, cx, cy) {
    var i;
    for (i = 0; i < charcos.length; i++) { var ch = charcos[i]; g.globalAlpha = Math.max(0, 0.55 - ch.t / 16); g.fillStyle = '#c8a860'; g.beginPath(); g.ellipse(Math.round(ch.x - cx), Math.round(ch.y - cy), 26, 11, 0, 0, 6.283); g.fill(); }
    g.globalAlpha = 1;
    for (i = 0; i < shots.length; i++) drawShot(g, shots[i], cx, cy);
    for (i = 0; i < parts.length; i++) {
      var q = parts[i], k = q.t / 0.5;
      g.globalAlpha = 1 - k; g.strokeStyle = FICHA.slamSlow && q.ring > 10 ? '#8ac8e8' : '#ffe500'; g.lineWidth = 2;
      g.beginPath(); g.ellipse(Math.round(q.x - cx), Math.round(q.y - cy), q.ring * (0.4 + 0.6 * k) + 4, (q.ring * (0.4 + 0.6 * k) + 4) * 0.48, 0, 0, 6.283); g.stroke();
    }
    g.globalAlpha = 1; g.lineWidth = 1;
    if (!texts.length) return;
    g.font = '7px Silkscreen, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (i = 0; i < texts.length; i++) {
      var t = texts[i], x = Math.round(t.x - cx), y = Math.round(t.y - cy - t.t * 10);
      g.globalAlpha = Math.max(0, 1 - t.t / 1.6); g.fillStyle = '#131015'; g.fillText(t.s, x + 1, y + 1); g.fillStyle = t.col; g.fillText(t.s, x, y);
    }
    g.globalAlpha = 1; g.textAlign = 'start'; g.textBaseline = 'alphabetic';
  }

  JM.register({
    name: 'jefe',
    reset: function () { charcos.length = 0; resetBoss(); J.state = (JM.flag && JM.flag('jefe')) ? 'vencido' : 'espera'; ensureGate(); closeGate(false); showBar(false); },
    onRespawn: function () {
      if (J.state === 'pelea' || J.state === 'entrada') {
        resetBoss(); J.state = 'espera'; closeGate(false); showBar(false);
        var G = ACH.G; (G ? G.zombies : []).forEach(function (z) { if (z.state !== 'muerto' && !z._jefe && inArena(z.x, z.y)) { z.x = z.homeX || z.x; } });
        if (G) for (var iz = G.zombies.length - 1; iz >= 0; iz--) if (G.zombies[iz]._jefe) G.zombies.splice(iz, 1);   // a los que él llamó, los manda a su casa
        toast('¡' + FICHA.name.split(' · ')[0] + ' te espera de nuevo!');
      }
    },
    update: update,
    speedMul: function (G) { var p = G.player; return (p && p.jmSlowT > 0 ? 0.6 : 1) * (p && p.plCharco > 0 ? 0.75 : 1); },
    mood: function () { return J.state === 'pelea' ? { m: 'horde' } : null; },
    onSwing: onSwing, onProjectile: onProjectile, drawables: drawables, drawTop: drawTop
  });
  J.start = start; J.charcos = function () { return charcos; };
  J.win = function () { var G = ACH.G; if (!G) return null; if (J.state === 'vencido' || J.state === 'muriendo') return J.state; if (J.state !== 'pelea') { resetBoss(); J.state = 'pelea'; closeGate(true); showBar(true); } die(G); return 'win'; };
  J.info = function () { return { state: J.state, hp: Math.round(J.hp * 10) / 10, hpMax: J.hpMax, atk: J.atk ? J.atk.k : null, dizzy: J.dizzyT > 0, summoned: J.summoned, x: Math.round(J.x), y: Math.round(J.y) }; };
  ACH.debug = ACH.debug || {};
  var DB = ACH.debug.pl = ACH.debug.pl || {};
  DB.jefe = { start: start, win: J.win, state: J.info, hp: function (n) { J.hp = Math.max(0.1, +n || 1); syncBar(); return J.info(); } };
})();
