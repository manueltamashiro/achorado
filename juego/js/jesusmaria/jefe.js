/* ACHORADO — js/jesusmaria/jefe.js: los jefes de Jesús María (JESUSMARIA.md §7). Un solo motor, una ficha por subnivel.
     1 · DOÑA CASERITA, LA REINA DE LA FERIA (vida 34) — tira fruta en abanico, embiste con su carretilla (si choca con la reja queda
         mareada: daño ×1.5), golpea el piso con la balanza (onda), llama a sus caseras al 66 % y al 33 %.
     2 · EL DR. GUARDIA, JEFE DE GUARDIA (vida 40) — tira jeringas, embiste con una camilla, suelta anestesia (onda que ralentiza),
         llama pacientes y un enfermero al 66 % y al 33 %.
   Patrón de js/barranco/jaranon.js: no va en G.zombies; golpes por onSwing / onProjectile; reja de la arena como dynSolid; barra HTML;
   al morir Alexander, el jefe vuelve a vida completa y la reja se abre. Todo ataque se avisa antes (destello en el piso).
   Al vencerlo: diálogo, bandera <id>.jefe, pista de la cura (cura-10 / cura-12), monedas, y ACH.jm.finish().
   API: ACH.jm.jefe = { state, start(), win(), info() }   Debug: ACH.debug.jm.jefe */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var JM = ACH.jm = ACH.jm || {}; JM.systems = JM.systems || [];
  if (!JM.register) JM.register = function (s) { if (JM.systems.indexOf(s) < 0) JM.systems.push(s); return s; };
  var SUB = (+window.ACH_JM_SUB === 2) ? 2 : 1;

  var FICHA = SUB === 1 ? {
    id: 'caserita', name: 'DOÑA CASERITA · LA REINA DE LA FERIA', hp: 34, speed: 34, shot: 'fruta', shotN: 5, shotSpread: 0.9, shotSpeed: 130, shotDmg: 7,
    dashName: 'carretilla', slamName: 'balanza', slamSlow: false, summon: ['jm_casera', 'jm_cargador'], col: '#c4202c',
    entrada: [
      { quien: 'caserita', nombre: 'DOÑA CASERITA', cara: 'habla', texto: '¡CASEEERO! ¿Qué va a llevar? ¡Todo a sol, todo a sol!' },
      { quien: 'alexander', cara: 'sorpresa', texto: '¡Señora, es gigante! ¿Qué le echaron a esa fruta?' },
      { quien: 'caserita', nombre: 'DOÑA CASERITA', cara: 'habla', texto: '¡Nadie se va de mi feria sin comprar! ¡Y aquí no hay rebaja, casero!' },
      { quien: 'alexander', cara: 'picaro', texto: 'Entonces vamos a regatear a guitarrazos, doña.' }],
    lines: { wind: ['¡Llévate, llévate!', '¡Fruta fresquita!', '¡Casero, casero!'], dash: '¡Abran paso, que pasa la carretilla!', slam: '¡A ver cuánto pesas!', summon: '¡Chicas, atiendan al casero!', dizzy: '¡Ay, mi cabeza! ¡Me mareé!' },
    fin: [
      { quien: 'caserita', nombre: 'DOÑA CASERITA', cara: 'triste', texto: 'Ay, casero… Treinta años en esta feria. Nunca cerré temprano. Hasta hoy.' },
      { quien: 'alexander', cara: 'triste', texto: 'Ya puede descansar, doña. La feria se quedó en paz.' },
      { quien: 'caserita', nombre: 'DOÑA CASERITA', cara: 'habla', texto: 'Esos de bata blanca… me compraron hielo para sus neveras. Decían «a la clínica primero, por las muestras, y después al Morro».' },
      { quien: 'caserita', nombre: 'DOÑA CASERITA', cara: 'habla', texto: 'La clínica está pasando la Residencial San Felipe, casero. Anda… y llévate tu yapa.' },
      { quien: 'alexander', cara: 'serio', texto: 'San Felipe. Allá voy.' }],
    cura: ['cura-10', 'Hielo para las neveras', 'Doña Caserita, la Reina de la Feria: «Los de bata blanca me compraron hielo para sus neveras. Decían "a la clínica primero, por las muestras, y después al Morro".»'],
    drops: [{ id: 'sencillo', n: 10 }, { id: 'jugoSurtido', n: 1 }, { id: 'papaRellena', n: 1 }]
  } : {
    id: 'guardia', name: 'EL DR. GUARDIA · JEFE DE GUARDIA', hp: 40, speed: 36, shot: 'jeringa', shotN: 3, shotSpread: 0.35, shotSpeed: 175, shotDmg: 8,
    dashName: 'camilla', slamName: 'anestesia', slamSlow: true, summon: ['jm_paciente', 'jm_enfermero'], col: '#4a8ab0',
    entrada: [
      { quien: 'guardia', nombre: 'EL DR. GUARDIA', cara: 'habla', texto: '¡Siguiente! ¿Trae su orden de atención? ¿Su seguro? ¿Su DNI?' },
      { quien: 'alexander', cara: 'serio', texto: 'Doctor, la enfermera Marisol me contó que usted cuidó la puerta para que salieran los voluntarios.' },
      { quien: 'guardia', nombre: 'EL DR. GUARDIA', cara: 'habla', texto: '¡Aquí nadie pasa sin su triaje! ¡Prepárese para la vacuna, joven!' },
      { quien: 'alexander', cara: 'picaro', texto: 'Yo traigo mi propia receta, doctor: guitarra, tres veces al día.' }],
    lines: { wind: ['¡Respire hondo!', '¡Esto no le va a doler!', '¡Siguiente paciente!'], dash: '¡Abran paso, camilla, camilla!', slam: '¡Anestesia general!', summon: '¡Enfermería, a la sala!', dizzy: '¡Ay! ¡Me di contra la reja!' },
    fin: [
      { quien: 'guardia', nombre: 'EL DR. GUARDIA', cara: 'triste', texto: 'Gracias, joven… Estuve de guardia tanto tiempo que olvidé por qué.' },
      { quien: 'guardia', nombre: 'EL DR. GUARDIA', cara: 'habla', texto: 'Los voluntarios van al Morro Solar: allá arriba hay un laboratorio. Pero antes pasaron por Pueblo Libre.' },
      { quien: 'guardia', nombre: 'EL DR. GUARDIA', cara: 'habla', texto: 'Necesitaban alcohol puro para conservar las muestras… y en la vieja bodega de los Queirolo todavía destilaban.' },
      { quien: 'guardia', nombre: 'EL DR. GUARDIA', cara: 'habla', texto: 'Toma mi tarjeta. Diles que te mandó el jefe de guardia… y que cumplí con mi turno.' },
      { quien: 'alexander', cara: 'triste', texto: 'Cumplió, doctor. Descanse.' },
      { quien: 'alexander', cara: 'serio', texto: 'Pueblo Libre, entonces. El Morro puede esperar un ratito.' }],   // PUEBLOLIBRE.md §1: Pueblo Libre va antes de Chorrillos
    cura: ['cura-12', 'Un laboratorio en el Morro Solar… pero antes, Pueblo Libre', 'El Dr. Guardia, jefe de guardia: «Los voluntarios van al Morro Solar: allá arriba hay un laboratorio. Pero antes pasaron por Pueblo Libre a buscar alcohol puro, en la vieja bodega de los Queirolo.»'],
    drops: [{ id: 'sencillo', n: 12 }, { id: 'suero', n: 1 }, { id: 'curitas', n: 1 }]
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
    st.textContent = '#jmBossBar{position:absolute;left:50%;top:calc(var(--u)*3);transform:translateX(-50%) rotate(-1deg);z-index:5;pointer-events:none;display:none;width:calc(var(--u)*170);background:#131015;border:var(--u) solid #ffe500;box-shadow:calc(var(--u)*2) calc(var(--u)*2) 0 #1fe07a;padding:calc(var(--u)*2) calc(var(--u)*3);text-align:center}' +
      '#jmBossBar.on{display:block}#jmBossBar .jn{display:block;font-family:var(--display);font-size:calc(var(--u)*6);line-height:1;color:#ffe500;white-space:nowrap;text-shadow:var(--u) var(--u) 0 #c8202a;margin-bottom:var(--u)}' +
      '#jmBossBar .jb{position:relative;height:calc(var(--u)*4);background:#2a2630;border:var(--u) solid #000}#jmBossBar .jb i{position:absolute;left:0;top:0;bottom:0;width:100%;background:#ff2e88;transition:width .15s linear}' +
      '#jmBossBar.hit .jb i{background:#fff6b0}#jmBossBar.dizzy .jn{color:#3ad6ff}';
    document.head.appendChild(st);
    var d = document.createElement('div'); d.id = 'jmBossBar'; d.setAttribute('data-ui', '');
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
    shots.length = 0; parts.length = 0; texts.length = 0;
  }
  function start() {
    var G = ACH.G; if (!G || J.state === 'pelea' || J.state === 'entrada' || J.state === 'vencido') return J.state;
    resetBoss(); J.state = 'entrada'; closeGate(true);
    sfx('boss.intro', { x: J.x, y: J.y });
    var go = function () { J.state = 'pelea'; showBar(true); };
    if (JM.talk) JM.talk(FICHA.entrada, go, { id: SUB === 1 ? 'jm.caserita' : 'jm.guardia' }); else go();
    return J.state;
  }
  function inArena(x, y) { var A = W().arena; return !!A && x >= A.x0 + 4 && x < A.x1 && y >= A.y0 && y < A.y1; }
  function pick(G) {
    var p = G.player, d = dist(J.x, J.y, p.x, p.y), ph = J.hp / J.hpMax;
    if (J.summoned < 1 && ph < 0.66 || J.summoned < 2 && ph < 0.33) return 'summon';
    var fk = JX.firma(J); if (fk) return fk;
    var r = Math.random();
    if (d < 56) return r < 0.6 ? 'slam' : 'shot';
    if (d > 150) return r < 0.6 ? 'dash' : 'shot';
    return r < 0.45 ? 'shot' : r < 0.8 ? 'dash' : 'slam';
  }
  function begin(G, k) {
    var p = G.player;
    J.atk = { k: k, t: 0, wind: k === 'shot' ? 0.6 : k === 'dash' ? 0.75 : k === 'slam' ? 0.85 : 0.9, tx: p.x, ty: p.y, done: false };
    if (k === 'dash') { var a = Math.atan2(p.y - J.y, p.x - J.x); J.atk.dx = Math.cos(a); J.atk.dy = Math.sin(a); sayLine(FICHA.lines.dash); }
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
  function summon(G) {
    J.summoned++;
    var Z = JM.zombis; if (!Z || !Z.spawn) return;
    var A = W().arena;
    for (var i = 0; i < 3; i++) {
      var type = FICHA.summon[i === 2 ? 1 : 0], x = rand(A.x0 + 30, A.x1 - 30), y = rand(A.y0 + 30, A.y1 - 30);
      for (var k = 0; k < 40 && (dist(x, y, G.player.x, G.player.y) < 80 || W().collideCircle(x, y, 6)); k++) { x = rand(A.x0 + 30, A.x1 - 30); y = rand(A.y0 + 30, A.y1 - 30); }
      var z = Z.spawn(type, x, y); if (z) { z._jefe = 1; z.state = 'perseguir'; z.lastX = G.player.x; z.lastY = G.player.y; parts.push({ x: x, y: y - 10, t: 0, ring: 1 }); }
    }
  }
  function slam(G) {
    var p = G.player, R = 62;
    parts.push({ x: J.x, y: J.y, t: 0, ring: R });
    sfx('boss.slam', { x: J.x, y: J.y });
    if (ACH.fx && ACH.fx.shake) { try { ACH.fx.shake(4, 0.25); } catch (e) { /* nada */ } }
    if (p.hp > 0 && dist(J.x, J.y, p.x, p.y) < R && (p.z || 0) < 6) {
      hurtP(G, 10, J.x, J.y, 60);
      if (FICHA.slamSlow) { p.jmSlowT = 2.5; toast('¡Anestesia! Te pesan los pies…'); }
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
    if (J.state === 'espera') {
      if (JM.flag && JM.flag('jefe')) { J.state = 'vencido'; return; }
      if (inArena(p.x, p.y) && !atGate(p) && p.hp > 0) start();
      return;
    }
    if (J.state !== 'pelea') return;
    if (J.hurtT > 0) J.hurtT -= dt;
    if (J.contactCD > 0) J.contactCD -= dt;
    if (J.pararT > 0) J.pararT -= dt;
    JX.sigue(G, J, dt, shots);
    JX.riesgos(G, J, dt, function (dm, x, y) { hurtP(G, dm, x, y, 40); });
    // proyectiles
    for (i = shots.length - 1; i >= 0; i--) {
      var s = shots[i]; s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (JX.vuela(G, J, s, damage, sayLine)) { if (J.state !== 'pelea') return; shots.splice(i, 1); continue; }   // si ese golpe lo tumbó, la lista ya está vacía
      if (J.state !== 'pelea') return;
      var gone = s.t > 2 || (W().isSolidTile && W().isSolidTile(Math.floor(s.x / 16), Math.floor(s.y / 16)));
      if (!gone && !s.dev && p.hp > 0 && dist(s.x, s.y, p.x, p.y - 8) < 9) { hurtP(G, FICHA.shotDmg, s.x, s.y, 20); gone = !JX.rebota(G, J, s); }
      if (gone) shots.splice(i, 1);
    }
    if (FICHA.id === 'guardia') {
      JX.cita(G, J, dt, sayLine); syncBar();
      if (!J.pac && J.dizzyT <= 0 && (J.pacN -= dt) <= 0) { J.pacN = 15; JX.paciente(G, J, W().arena, JM.zombis.spawn, sayLine); }
    }
    if (J.dizzyT > 0) { J.dizzyT -= dt; syncBar(); return; }
    if (J.atk) { updateAtk(G, dt); }
    else {
      J.cd -= dt;
      var d = dist(J.x, J.y, p.x, p.y);
      if (!J.pac) { var sp = FICHA.speed * (J.hp / J.hpMax < 0.33 ? 1.25 : 1) * dt; if (!JX.camina(G, J, dt, sp, W()) && d > 46) W().moveCircle(J, (p.x - J.x) / d * sp, (p.y - J.y) / d * sp, 10); }
      J.flip = p.x < J.x;
      if (J.cd <= 0 && p.hp > 0) { var ak = pick(G); begin(G, J.pac && ak === 'dash' ? 'shot' : ak); J.cd = rand(1.1, 1.9) * (J.hp / J.hpMax < 0.33 ? 0.75 : 1); }
    }
    // contacto
    if (p.hp > 0 && J.contactCD <= 0 && dist(J.x, J.y, p.x, p.y) < 16) { J.contactCD = 0.9; hurtP(G, 8, J.x, J.y, 40); }
  }

  /* ---------------- Daño al jefe ---------------- */
  function hittable() { return J.state === 'pelea' && !J.dead; }
  function damage(G, dmg, x, y, src) {
    if (!hittable() || !(dmg > 0)) return 0;
    var m = (J.dizzyT > 0 ? 1.5 : 1) * (function () { var D = window.ACH && ACH.dif, m = D && typeof D.bossDmgMul === 'function' ? +D.bossDmgMul() : 1; return m > 0 && isFinite(m) ? m : 1; })();   // v0.16 PAPAYA: golpes ×2 al jefe
    J.hp -= dmg * m; J.hurtT = 0.12; flashBar(); syncBar();
    addText(m > 1 ? (SUB === 2 ? '¡MAREADO!' : '¡MAREADA!') : '-' + Math.round(dmg * m * 10) / 10, J.x + rand(-8, 8), J.y - 64, m > 1 ? '#3ad6ff' : '#ffe500');
    sfx('hit.zombie', { x: J.x, y: J.y });
    if (ACH.fx && ACH.fx.burst) { try { ACH.fx.burst(J.x, J.y - 24, '#ffe08a', 6); } catch (e) { /* nada */ } }
    if (J.hp <= 0) die(G);
    return 1;
  }
  function onSwing(G, sw) {
    if (!sw || !hittable()) return 0;
    var nd = JX.golpe(G, J, sw, shots);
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
        try { if (ACH.objetivo && ACH.objetivo.diario) ACH.objetivo.diario(FICHA.cura[0], FICHA.cura[1], FICHA.cura[2]); } catch (e3) { /* nada */ }
        setTimeout(function () { if (JM.finish) JM.finish({ jefe: FICHA.id }); }, 1200);
      };
      // 2026-11-29: en San Felipe (último nivel de Jesús María) la despedida es una cinemática corta (js/cine/despedida.js) con el mismo diálogo
      // 2026-11-30: Doña Caserita (subnivel 1) también tiene la suya (js/cine/despedida-jefes.js, ficha 'caserita')
      var DS = ACH.despedida, cine = SUB === 2 ? 'guardia' : 'caserita';
      if (DS && typeof DS.play === 'function' && DS.FICHAS && DS.FICHAS[cine]) { try { if (DS.play(cine, { lines: FICHA.fin, onEnd: end }) !== false) return; } catch (eD) { console.warn('[ACHORADO jm] despedida', eD); } }
      if (JM.talk) JM.talk(FICHA.fin, end, { id: 'jm.fin.' + FICHA.id }); else end();
    }, 900);
  }

  /* ---------------- Primera persona: el jefe en 3D (cuerpos3d.js, PRIMERA-PERSONA.md «Cuerpos 3D») ----------------
     Un humanoide a medida (kind 'modelo': ACH.cuerpos3d.buildHumanoid + piezas propias) del alto del sprite (~2× una persona), con
     los colores de js/jesusmaria/arte.js. Poses propias: el aviso de cada ataque (fruta o jeringa en alto), el tiro, la embestida con
     la carretilla o la camilla, el golpe al piso, el llamado, el mareo y la caída al morir. Solo lee J: no cambia la pelea. */
  var C3J = { deadAt: -1, bones: null, hideIdle: { veh: 1 } };
  var C3SKIN = ['#4a6250', '#64825f', '#86a67a', '#a9c294'];
  var C3SCALE = SUB === 1 ? 2.0 : 2.1;
  function c3look(C3, o) {
    var L = {}, k; for (k in C3.HUMAN_DEF) L[k] = C3.HUMAN_DEF[k];
    C3.merge(L, o); L.seed = 77 + SUB; L.key = 'jm:jefe:' + FICHA.id;
    return L;
  }
  // tela a cuadros (vichy): rayas claras y oscuras cada 3 texels
  function vichy(C3, r) { return function (t, f) { if (f > 3) return; for (var y = 0; y < t.h; y++) for (var x = 0; x < t.w; x++) { var a = x % 6 < 2, b = y % 6 < 2; if (a && b) t.d[y * t.w + x] = r[0]; else if (a || b) t.d[y * t.w + x] = r[1]; } C3.hline(t, 0, r[3]); }; }
  function c3buildCaserita(C3) {
    var R = C3.rampOf, HB = C3.HB;
    var L = c3look(C3, { H: 27, head: 8, hip: 9, torso: 9.4, tw: 10, fat: 1, belly: 1, skin: C3SKIN, hair: { s: 'trenzas', c: ['#1e1c26', '#33303e', '#56526a', '#6e6a82'] },
      hat: { k: 'paja', c: ['#8a7444', '#b49a5c', '#dcc68a', '#f6e8b8'], band: '#2e2630' }, top: ['#64101c', '#8e1622', '#c4202c', '#e65a4e'], slv: 'long',
      bot: C3SKIN, shoe: '#5a4434', sandal: true, eyes: 'zombie', mouth: 'wide', rot: 1, belt: false });
    var M = C3.buildHumanoid(L), d = M.d, tw = d.tw, td = d.td, hz = -d.fa - 0.3, s = 300;
    var BL = R4(C3, ['#2e64a0', '#4a8ac4', '#7ab8e4', '#b0dcf6']), PK = R4(C3, ['#5e1238', '#8e1e4c', '#c8306a', '#ee5a92']), MET = R4(C3, ['#3a3e48', '#6a707c', '#a8aeb8', '#e4e8ee']);
    // cuello de encaje y mandil a cuadros sobre la chompa
    M.cbox(HB.torso, -tw * 0.32, -td / 2 + 0.6, d.torso - 0.9, tw * 0.64, td - 0.4, 1, R('#f3efe2'), s, 0.05, null, 'torso');
    M.cbox(HB.torso, -tw * 0.36, td / 2, 0.3, tw * 0.72, 0.35, d.torso * 0.7, BL, s + 1, 0, vichy(C3, BL), 'torso');
    // la pollera: dos tramos (se abre hacia abajo) con la basta bordada de colores, y el mandil que sigue encima
    var sl = d.thigh * 1.6, w1 = tw * 1.08, d1 = td * 1.15, w2 = tw * 1.34, d2 = td * 1.5, zm = -sl * 0.45;
    var basta = function (t, f) { if (f > 3) return; var y0 = t.h - 5, ZZ = ['#ffe500', '#1fe07a', '#3ad6ff', '#ff8a1c', '#ff2e88']; C3.rect(t, 0, y0, t.w, 5, C3.C('#3a1a40')); for (var x = 0; x < t.w; x += 2) { var zc = C3.C(ZZ[(x / 2 | 0) % 5]); C3.px(t, x, y0 + 1 + (x % 4 ? 1 : 0), zc); C3.px(t, x + 1, y0 + 2 + (x % 4 ? 0 : 1), zc); } for (var k = 3; k < t.w; k += 5) C3.vline(t, k, PK[1], 0, y0); };
    M.cbox(HB.hips, -w1 / 2, -d1 / 2, zm, w1, d1, -zm + 0.6, PK, s + 2, 0.08, function (t, f) { if (f < 4) for (var k = 3; k < t.w; k += 5) C3.vline(t, k, PK[1]); }, 'skirt');
    M.cbox(HB.hips, -w2 / 2, -d2 / 2, -sl, w2, d2, sl + zm, PK, s + 3, 0.08, basta, 'skirt');
    M.cbox(HB.hips, -tw * 0.36, d1 / 2, zm, tw * 0.72, 0.35, -zm + 0.4, BL, s + 4, 0, vichy(C3, BL), 'skirt');
    M.cbox(HB.hips, -tw * 0.4, d2 / 2, -sl + 1.2, tw * 0.8, 0.35, sl + zm - 1.2, BL, s + 5, 0, vichy(C3, BL), 'skirt');
    // lazos fucsia al final de las trenzas y la flor del sombrero
    M.cbox(HB.head, -d.hw / 2 - 0.75, -0.75, -d.hh * 0.9 - 1.1, 1.6, 1.6, 1.2, R('#ff2e88'), s + 6, 0, null, 'head');
    M.cbox(HB.head, d.hw / 2 - 0.85, -0.75, -d.hh * 0.9 - 1.1, 1.6, 1.6, 1.2, R('#ff2e88'), s + 7, 0, null, 'head');
    M.cbox(HB.head, -d.hw * 0.42, d.hd / 2 - 0.1, d.hh * 0.76, 1.8, 0.8, 1.6, R('#ff2e88'), s + 8, 0, function (t, f) { if (f === 2) C3.rect(t, t.w / 2 - 1, t.h / 2 - 1, 2, 2, C3.C('#ffe500')); }, 'hat');
    // la balanza colgando de la mano izquierda (su propio hueso: cuelga derecha aunque el brazo se mueva)
    var bal = M.bone(HB.faL, 0, 0.6, hz);
    M.cbox(bal, -0.25, -0.25, -2.6, 0.5, 0.5, 2.8, MET, s + 9, 0, null, 'acc');
    M.cbox(bal, -4, -0.35, -3.2, 8, 0.7, 0.7, MET, s + 10, 0, null, 'acc');
    M.cbox(bal, -0.6, -0.6, -3.4, 1.2, 1.2, 1.2, R('#e8b83c'), s + 11, 0, null, 'acc');
    [-3.4, 3.4].forEach(function (x, i) {
      M.cbox(bal, x - 0.15, -0.15, -6, 0.3, 0.3, 2.8, MET, s + 12 + i, 0, null, 'acc');
      M.cbox(bal, x - 1.6, -1.6, -6.5, 3.2, 3.2, 0.6, MET, s + 14 + i, 0, null, 'acc');
    });
    // la mandarina gigante en la derecha
    M.cbox(HB.faR, -2.3, 0.2, hz - 4, 4.6, 4.6, 4.4, R4(C3, ['#a04a0c', '#c05a10', '#f08a1c', '#ffc070']), s + 16, 0.2, null, 'acc');
    M.cbox(HB.faR, -0.4, 2, hz + 0.3, 0.8, 0.8, 1, R('#5a3a1a'), s + 17, 0, null, 'acc');
    M.cbox(HB.faR, 0.3, 1.6, hz + 0.6, 2, 1.4, 0.5, R('#3e8a3a'), s + 18, 0, null, 'acc');
    // la carretilla de fruta: solo se ve cuando embiste
    C3.addCart(M, 'frutas');
    M.parts.forEach(function (pt) { if (M.wheels && pt.b === M.wheels[0]) pt.tag = 'veh'; });   // la rueda también se esconde con la carretilla
    C3J.bones = { bal: bal };
    return M;
  }
  function c3buildGuardia(C3) {
    var R = C3.rampOf, HB = C3.HB;
    var CO = ['#86929e', '#b4c0ca', '#e6ecf0', '#ffffff'], SC = R4(C3, ['#1a4a56', '#256c7c', '#3a9aae', '#7ad2e0']), MET = R4(C3, ['#3a3e48', '#6a707c', '#a8aeb8', '#eef2f6']);
    var L = c3look(C3, { H: 28, head: 8.4, hip: 10, torso: 9.6, tw: 10, skin: C3SKIN, hair: { s: 'corto', c: ['#3a3a40', '#6a6a72', '#9a9aa2', '#c4c4cc'] },
      top: CO, slv: 'long', bot: ['#22405a', '#2e5272', '#4a7a9a', '#6a9aba'], shoe: '#e8ecef', gloves: '#5aa2d8', eyes: 'zombie', mouth: 'closed', rot: 1, blood: 1, belt: false });
    var M = C3.buildHumanoid(L), d = M.d, tw = d.tw, td = d.td, hz = -d.fa - 0.3, s = 400, COr = R4(C3, CO);
    // el ambo turquesa entre las solapas abiertas de la bata, con el escote en V
    M.cbox(HB.torso, -tw * 0.2, td / 2, 0.4, tw * 0.4, 0.3, d.torso - 0.6, SC, s, 0.06, function (t, f) { if (f !== 2) return; for (var y = 0; y < t.h * 0.3; y++) { var hw = Math.round((1 - y / (t.h * 0.3)) * t.w * 0.3); C3.rect(t, t.w / 2 - hw, y, hw * 2, 1, L.skin[1]); } C3.rect(t, 1, t.h * 0.5, t.w * 0.4, t.h * 0.18, SC[1]); }, 'torso');
    // estetoscopio al cuello y el fotocheck
    M.cbox(HB.torso, -tw * 0.27, td / 2 + 0.3, d.torso * 0.4, 0.5, 0.4, d.torso * 0.55, R('#3a3a44'), s + 1, 0, null, 'torso');
    M.cbox(HB.torso, tw * 0.22, td / 2 + 0.3, d.torso * 0.55, 0.5, 0.4, d.torso * 0.4, R('#3a3a44'), s + 2, 0, null, 'torso');
    M.cbox(HB.torso, -tw * 0.32, td / 2 + 0.3, d.torso * 0.32, 1.4, 0.5, 1.4, MET, s + 3, 0, null, 'torso');
    M.cbox(HB.torso, tw * 0.26, td / 2 + 0.25, d.torso * 0.42, 2.2, 0.3, 2.6, R('#f6f6f2'), s + 4, 0, function (t, f) { if (f === 2) { C3.rect(t, 0, 0, t.w, 2, C3.C('#2a8a5a')); C3.rect(t, 1, 3, 2, 2, L.skin[2]); } }, 'torso');
    // el faldón de la bata (abierto adelante) con sus bolsillos y lapiceros
    var fl = d.thigh * 1.55;
    M.cbox(HB.hips, -tw * 0.56, -td * 0.6, -fl, tw * 1.12, td * 1.2, fl + 0.6, COr, s + 5, 0.05, function (t, f) {
      if (f > 3) return;
      C3.hline(t, t.h - 1, COr[0]);
      if (f === 2) { C3.rect(t, t.w / 2 - 2, 0, 4, t.h, L.bot[1]); C3.vline(t, t.w / 2 - 3, COr[0]); C3.vline(t, t.w / 2 + 2, COr[0]); C3.rect(t, 3, t.h * 0.25, 7, 6, COr[1]); C3.rect(t, t.w - 10, t.h * 0.25, 7, 6, COr[1]); C3.rect(t, 4, t.h * 0.25 - 3, 1, 4, C3.C('#2a62d0')); C3.rect(t, 6, t.h * 0.25 - 3, 1, 4, C3.C('#c8202c')); }
      if (f === 2 || f === 0) { C3.rect(t, t.w * 0.7, t.h * 0.6, 3, 2, C3.C('#7e1a22')); C3.px(t, t.w * 0.7 + 1, t.h * 0.6 + 2, C3.C('#7e1a22')); }
    }, 'skirt');
    // la mascarilla celeste
    M.cbox(HB.head, -d.hw / 2 - 0.15, d.hd / 2 - 1.1, d.hh * 0.1, d.hw + 0.3, 1.3, d.hh * 0.38, R4(C3, ['#3a76ae', '#5aa2d8', '#a8daf6', '#d8f0ff']), s + 6, 0, function (t, f) { if (f === 2) for (var y = 2; y < t.h; y += 3) C3.hline(t, y, C3.C('#5aa2d8')); }, 'head');
    // como en el sprite: el portapapeles en la derecha y la jeringa enorme en la izquierda (la aguja hacia abajo)
    M.cbox(HB.faR, -2.6, 0.7, hz - 6.2, 5.2, 0.6, 7, R4(C3, ['#4a301c', '#7a5230', '#a87a48', '#c89a68']), s + 7, 0.05, function (t, f) { if (f === 2 || f === 3) { C3.rect(t, 1, 2, t.w - 2, t.h - 3, C3.C('#f3f3ea')); for (var y = 4; y < t.h - 2; y += 2) C3.hline(t, y, C3.C('#8a8a92'), 2, t.w - 3); C3.rect(t, t.w / 2 - 2, 0, 4, 2, MET[2]); } }, 'acc');
    M.cbox(HB.faL, -1.1, -1.1, hz - 6.5, 2.2, 2.2, 7.4, R4(C3, ['#6a8a9a', '#a8c8d8', '#e8f0f4', '#ffffff']), s + 8, 0, function (t, f) { if (f < 4) { C3.rect(t, 0, t.h * 0.45, t.w, t.h * 0.55, C3.C('#7ae07a')); for (var y = 2; y < t.h * 0.5; y += 3) C3.hline(t, y, C3.C('#6a7a84'), 0, 2); } }, 'acc');
    M.cbox(HB.faL, -0.2, -0.2, hz - 9.5, 0.4, 0.4, 3.1, MET, s + 9, 0, null, 'acc');
    M.cbox(HB.faL, -1.8, -1.8, hz + 0.2, 3.6, 3.6, 0.5, MET, s + 10, 0, null, 'acc');
    // la camilla: solo se ve cuando embiste
    var sab = R4(C3, ['#8a96a2', '#b8c4ce', '#e6eef4', '#ffffff']);
    M.cbox(0, -4.5, 5, 7.2, 9, 17, 1.4, sab, s + 11, 0.05, function (t, f) { if (f === 4) { C3.rect(t, 0, 0, t.w, 5, C3.C('#dfe6ec')); C3.hline(t, 6, C3.C('#9aa6b0')); } }, 'veh');
    M.cbox(0, -4.8, 5, 6.4, 9.6, 17, 0.8, MET, s + 12, 0, null, 'veh');
    [[-4.2, 6], [3.4, 6], [-4.2, 20.2], [3.4, 20.2]].forEach(function (q, i) {
      M.cbox(0, q[0], q[1], 1.2, 0.8, 0.8, 5.2, MET, s + 13 + i, 0, null, 'veh');
      M.cbox(0, q[0] - 0.2, q[1] - 0.4, 0, 1.2, 1.6, 1.4, R('#2a2a32'), s + 17 + i, 0, null, 'veh');
    });
    M.cbox(0, -4.8, 4, 8.6, 0.8, 1.2, 0.8, MET, s + 21, 0, null, 'veh');
    M.cbox(0, 4, 4, 8.6, 0.8, 1.2, 0.8, MET, s + 22, 0, null, 'veh');
    C3J.bones = {};
    return M;
  }
  function R4(C3, a) { return C3.R4(a); }
  function c3build(C3) { return FICHA.id === 'caserita' ? c3buildCaserita(C3) : c3buildGuardia(C3); }
  // fase del jefe: {k, u} con k = idle · aviso-<ataque> · <ataque> · mareo · muere
  function c3fase() {
    if (J.state === 'muriendo') return { k: 'muere', u: C3J.deadAt >= 0 ? Math.min(1, (J.t - C3J.deadAt) / 0.6) : 0 };
    if (J.dizzyT > 0) return { k: 'mareo', u: J.dizzyT };
    var a = J.atk; if (!a) return { k: 'idle', u: 0 };
    if (a.t < a.wind) return { k: 'aviso-' + (a.pose || a.k), u: a.t / a.wind };
    return { k: a.pose || a.k, u: a.t - a.wind };
  }
  function c3animate(inst, p, t, st, cam) {
    var C3 = ACH.cuerpos3d, HB = C3.HB, S = C3.setP, T = C3.setT, A = C3.addP, M = inst.model, d = M.d, f = c3fase(), cas = FICHA.id === 'caserita';
    C3.poseHuman(inst, { anim: f.k === 'idle' ? (cas ? 'sell' : 'idle') : 'idle', lookR: 260 }, cam);   // paso, respiración y mirada
    C3.spin(M, p, st);
    var w = Math.sin(t * 7), k = f.u;
    switch (f.k) {
      case 'idle':
        if (!cas) { S(p, HB.uaL, 0, 0.55, 0.1); S(p, HB.faL, 0, 1.25, 0); A(p, HB.head, 1, -0.12 - Math.max(0, Math.sin(t * 0.7)) * 0.25); }   // lee su portapapeles
        break;
      case 'aviso-shot':   // la fruta o la jeringa en alto, echándose para atrás
        S(p, HB.uaR, 0, 0.3, -2.5 - k * 0.3); S(p, HB.faR, 0, 0.5 + k * 0.4, 0); S(p, HB.uaL, 0, 0.4, cas ? 1.9 : 0.4); S(p, HB.faL, 0, cas ? 0.3 : 1.1, 0); A(p, HB.torso, 1, 0.12 * k); A(p, HB.torso, 0, -0.25 * k); break;
      case 'shot':   // el lanzamiento
        S(p, HB.uaR, 0, Math.max(0.6, 2.2 - k * 5), -0.2); S(p, HB.faR, 0, 0.1, 0); A(p, HB.torso, 1, -0.3); A(p, HB.torso, 0, 0.3); break;
      case 'aviso-dash': case 'dash':   // empuja la carretilla o la camilla, agachada
        S(p, HB.uaR, 0, cas ? 1.05 : 1.4, -0.05); S(p, HB.faR, 0, cas ? 0.35 : 0.1, 0); S(p, HB.uaL, 0, cas ? 1.05 : 1.4, 0.05); S(p, HB.faL, 0, cas ? 0.35 : 0.1, 0);
        A(p, HB.torso, 1, -0.35); if (f.k === 'aviso-dash') { T(p, HB.hips, 0, -0.4, -1.2 * k); S(p, HB.thR, 0, 0.5 * k, 0); S(p, HB.shR, 0, -0.8 * k, 0); S(p, HB.thL, 0, 0.2 * k, 0); S(p, HB.shL, 0, -0.5 * k, 0); } break;
      case 'aviso-slam':   // la balanza (o la jeringa) arriba con las dos manos
        S(p, HB.uaR, 0, 2.7 + k * 0.3, -0.15); S(p, HB.faR, 0, 0.4, 0); S(p, HB.uaL, 0, 2.7 + k * 0.3, 0.15); S(p, HB.faL, 0, 0.4, 0); A(p, HB.torso, 1, 0.18 * k); T(p, HB.hips, 0, 0, 0.6 * k); break;
      case 'slam': {   // ¡pum! contra el piso
        var e = Math.min(1, k / 0.12);
        S(p, HB.uaR, 0, 2.9 - e * 2.1, -0.1); S(p, HB.uaL, 0, 2.9 - e * 2.1, 0.1); S(p, HB.faR, 0, 0.2, 0); S(p, HB.faL, 0, 0.2, 0);
        A(p, HB.torso, 1, -0.6 * e); T(p, HB.hips, 0, 0.6 * e, -2.4 * e); S(p, HB.thR, 0, 0.9 * e, -0.15); S(p, HB.shR, 0, -1.3 * e, 0); S(p, HB.thL, 0, 0.9 * e, 0.15); S(p, HB.shL, 0, -1.3 * e, 0); break;
      }
      case 'aviso-summon': case 'summon':   // llama a los suyos: brazos arriba (la casera) o señala con la jeringa (el doctor)
        if (cas) { S(p, HB.uaR, 0, 0.3, -2.6 + w * 0.2); S(p, HB.uaL, 0, 0.3, 2.6 - w * 0.2); S(p, HB.faR, 0, 0.4, 0); S(p, HB.faL, 0, 0.4, 0); T(p, HB.hips, 0, 0, Math.max(0, w) * 0.5); }
        else { S(p, HB.uaR, 0, 1.55, -0.1); S(p, HB.faR, 0, 0, 0); S(p, HB.uaL, 0, 0.3, 2.4 + w * 0.25); S(p, HB.faL, 0, 0.6, 0); }
        break;
      case 'mareo':   // da vueltas: el torso y la cabeza se bambolean, los brazos sueltos
        S(p, HB.torso, Math.sin(t * 5) * 0.2, -0.1, Math.sin(t * 6) * 0.22); S(p, HB.head, Math.sin(t * 4) * 0.5, 0.25, Math.sin(t * 7) * 0.3);
        S(p, HB.uaR, 0, 0.3, -0.7 - Math.sin(t * 6) * 0.3); S(p, HB.uaL, 0, 0.3, 0.7 - Math.sin(t * 6) * 0.3); S(p, HB.faR, 0, 0.4, 0); S(p, HB.faL, 0, 0.4, 0);
        T(p, HB.hips, Math.sin(t * 6) * 0.8, 0, -0.6); break;
      case 'muere': {   // cae de espaldas
        var e2 = k * k;
        S(p, HB.base, 0, e2 * 1.52, 0); T(p, HB.base, 0, 0, e2 * d.td * 0.5);
        S(p, HB.uaR, 0, 2.4 * e2, -0.6 * e2); S(p, HB.uaL, 0, 2.1 * e2, 0.7 * e2); S(p, HB.head, 0.4 * e2, 0.3 * e2, 0); break;
      }
    }
    if (f.k !== 'muere' && f.k !== 'mareo') A(p, HB.head, 1, -0.22);   // es alta: mira hacia abajo, a Alexander
    if (!cas) {   // el doctor lleva la jeringa en la izquierda: las poses de arriba se escriben para la derecha y aquí se espejan
      [[HB.uaR, HB.uaL], [HB.faR, HB.faL]].forEach(function (q) { for (var i = 0; i < 6; i++) { var a = q[0] * 6 + i, b = q[1] * 6 + i, sg = i === 0 || i === 2 || i === 3 ? -1 : 1, v = p[a]; p[a] = p[b] * sg; p[b] = v * sg; } });
    }
    // la balanza cuelga derecha: su hueso deshace el giro del torso y del brazo
    var B = C3J.bones; if (B && B.bal !== undefined) S(p, B.bal, 0, -(p[HB.torso * 6 + 1] + p[HB.uaL * 6 + 1] + p[HB.faL * 6 + 1] + p[HB.base * 6 + 1]), -p[HB.uaL * 6 + 2]);
  }
  function c3tag() {
    var G = ACH.G, p = G && G.player, a = J.atk, dash = !!(a && a.k === 'dash');
    if (J.state === 'muriendo') { if (C3J.deadAt < 0) C3J.deadAt = J.t; } else C3J.deadAt = -1;
    return { kind: 'modelo', key: 'jm:jefe:' + FICHA.id, ent: J, scale: C3SCALE, turn: true,
      yaw: dash && a.dx !== undefined ? Math.atan2(a.dy, a.dx) : (p ? Math.atan2(p.y - J.y, p.x - J.x) : 0),
      alpha: C3J.deadAt >= 0 ? 1 - 0.3 * Math.min(1, (J.t - C3J.deadAt) / 0.6) : 1,   // al caer queda medio transparente, como el sprite (0.7) mientras dura la despedida
      hurt: J.hurtT > 0, hide: dash ? null : C3J.hideIdle, build: c3build, animate: c3animate };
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
    if (J.pac) out.push({ y: -1e5 + J.y - 1, x: J.x, draw: function (g, cx, cy) {   // la cita: del paciente al consultorio
      var z = J.pac && J.pac.z; if (!z) return; var n = Math.ceil(dist(z.x, z.y, J.x, J.y) / 9); g.fillStyle = '#8af0b0'; g.globalAlpha = 0.75;
      for (var k = 1; k < n; k++) { var u = (k + (J.t * 2) % 1) / n; g.fillRect(Math.round(J.x + (z.x - J.x) * (1 - u) - cx) - 1, Math.round(J.y + (z.y - J.y) * (1 - u) - cy) - 1, 4, 2); } g.globalAlpha = 1;
    } });
    // avisos en el piso (debajo de todo)
    if (J.atk && J.atk.t < J.atk.wind) {
      out.push({ y: -1e5 + J.y, x: J.x, draw: function (g, cx, cy) {
        var a = J.atk, k = a.t / a.wind, blink = Math.floor(J.t * 12) % 2;
        g.globalAlpha = 0.25 + 0.35 * k * (blink ? 1 : 0.6);
        g.fillStyle = '#ff2e3a';
        if (a.k === 'slam') { g.beginPath(); g.ellipse(Math.round(J.x - cx), Math.round(J.y - cy), 62, 30, 0, 0, 6.283); g.fill(); }
        else if (a.k === 'dash') { g.save(); g.translate(Math.round(J.x - cx), Math.round(J.y - cy)); g.rotate(Math.atan2(a.dy, a.dx)); g.fillRect(0, -10, 240, 20); g.restore(); }
        else if (a.k === 'shot' && FICHA.id === 'guardia') { g.save(); g.translate(Math.round(J.x - cx), Math.round(J.y - cy)); g.rotate(Math.atan2(G.player.y - J.y, G.player.x - J.x)); g.globalAlpha *= 0.7; g.beginPath(); g.moveTo(0, 0); g.lineTo(170, -58); g.lineTo(170, 58); g.closePath(); g.fill(); g.restore(); }
        else if (a.k === 'summon') { g.fillStyle = '#ffe500'; g.beginPath(); g.ellipse(Math.round(J.x - cx), Math.round(J.y - cy), 30, 14, 0, 0, 6.283); g.fill(); }
        g.globalAlpha = 1;
      } });
    }
    out.push({ y: J.y, x: J.x, m3d: c3tag(), draw: function (g, cx, cy) {
      g.fillStyle = 'rgba(20,12,24,.35)'; g.beginPath(); g.ellipse(Math.round(J.x - cx), Math.round(J.y - cy), 16, 5, 0, 0, 6.283); g.fill();
      var s = J.hurtT > 0 ? spr('hurt') : (J.atk && J.atk.t < J.atk.wind ? spr('wind') : spr('idle'));
      var wob = J.dizzyT > 0 ? Math.round(Math.sin(J.t * 18) * 2) : 0;
      if (J.state === 'muriendo') g.globalAlpha = 0.7;
      if (s) blit(g, s, J.x + wob - cx, J.y - cy, J.flip);
      else { g.fillStyle = FICHA.col; g.fillRect(Math.round(J.x - cx) - 14, Math.round(J.y - cy) - 54, 28, 54); }
      g.globalAlpha = 1;
      if (J.dizzyT > 0) { g.fillStyle = '#ffe500'; for (var i = 0; i < 3; i++) { var a = J.t * 5 + i * 2.1; g.fillRect(Math.round(J.x - cx + Math.cos(a) * 14) - 1, Math.round(J.y - cy - 62 + Math.sin(a) * 4) - 1, 3, 3); } }
    } });
  }
  function drawShot(g, s, cx, cy) {
    var x = Math.round(s.x - cx), y = Math.round(s.y - cy);
    if (FICHA.shot === 'jeringa') {
      var a = Math.atan2(s.vy, s.vx); g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = '#1c1a22'; g.fillRect(-6, -2, 13, 4); g.fillStyle = '#e8f0f4'; g.fillRect(-5, -1, 8, 2); g.fillStyle = '#7ae07a'; g.fillRect(-3, -1, 4, 2); g.fillStyle = '#c8c8d0'; g.fillRect(3, 0, 4, 1);
      g.restore(); return;
    }
    var C = ['#f08a1c', '#e8c22a', '#c8202c', '#7ab04a', '#f2d480'];
    g.fillStyle = '#1c1a22'; g.fillRect(x - 3, y - 3, 7, 7); g.fillStyle = C[s.c % C.length]; g.fillRect(x - 2, y - 2, 5, 5); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x - 1, y - 1, 1, 1);
  }
  function drawTop(g, G, cx, cy) {
    var i;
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
    reset: function () { resetBoss(); J.state = (JM.flag && JM.flag('jefe')) ? 'vencido' : 'espera'; ensureGate(); closeGate(false); showBar(false); },
    onRespawn: function () {
      if (J.state === 'pelea' || J.state === 'entrada') {
        resetBoss(); J.state = 'espera'; closeGate(false); showBar(false);
        var G = ACH.G; (G ? G.zombies : []).forEach(function (z) { if (z.state !== 'muerto' && !z._jefe && inArena(z.x, z.y)) { z.x = z.homeX || z.x; } });
        if (G) for (var iz = G.zombies.length - 1; iz >= 0; iz--) if (G.zombies[iz]._jefe) G.zombies.splice(iz, 1);   // a los que él llamó, los manda a su casa
        toast('¡' + FICHA.name.split(' · ')[0] + ' te espera de nuevo!');
      }
    },
    update: update,
    speedMul: function (G) { return G.player && G.player.jmSlowT > 0 ? 0.6 : 1; },
    mood: function () { return J.state === 'pelea' ? { m: 'horde' } : null; },
    onSwing: onSwing, onProjectile: onProjectile, drawables: drawables, drawTop: drawTop
  });
  J.start = start;
  J.win = function () { var G = ACH.G; if (!G) return null; if (J.state === 'vencido' || J.state === 'muriendo') return J.state; if (J.state !== 'pelea') { resetBoss(); J.state = 'pelea'; closeGate(true); showBar(true); } die(G); return 'win'; };
  J.info = function () { return { state: J.state, hp: Math.round(J.hp * 10) / 10, hpMax: J.hpMax, atk: J.atk ? J.atk.k : null, dizzy: J.dizzyT > 0, summoned: J.summoned, x: Math.round(J.x), y: Math.round(J.y) }; };
  ACH.debug = ACH.debug || {};
  var DB = ACH.debug.jm = ACH.debug.jm || {};
  DB.jefe = { start: start, win: J.win, state: J.info, hp: function (n) { J.hp = Math.max(0.1, +n || 1); syncBar(); return J.info(); } };
})();
