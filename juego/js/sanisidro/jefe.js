/* ACHORADO — js/sanisidro/jefe.js: el jefe de San Isidro (SANISIDRO.md §7). Copia adaptada de js/pueblolibre/jefe.js.
     MAXIMILIANO LUCRO · CEO DE GRUPO LUCRO (vida 54, el helipuerto de la Torre Lucro, piso 30; se sube en el ascensor del lobby)
       ¡FORE!               saca el driver y tira dos ráfagas de 3 pelotas de golf en abanico (rápidas, poco daño).
       ¡RECORTE DE PERSONAL! embiste en línea recta con el maletín (si choca con el parapeto o el helicóptero queda mareado: daño ×1.5).
       ¡ESTÁS DESPEDIDO!     golpea la mesa invisible: onda + lluvia de cartas de despido; si te alcanza, te frena 2 s.
       ¡JUNTA DE DIRECTORIO! llama 3 ejecutivos (si_ejecutivo, embisten más seguido) al empezar, al 66 % y al 33 %; mientras quede
                             uno de la junta en pie, Lucro recibe la MITAD del daño (como la fila del General Reducto).
   Al vencerlo: pista cura-23 (Lucro presta el grupo electrógeno y la cámara de frío de la torre), monedas, la despedida corta de js/sanisidro/despedida.js ('ceo') y ACH.si.finish().
   API: ACH.si.jefe = { state, start(), win(), info() }   Debug: ACH.debug.si.jefe */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var JM = ACH.si || ACH.pl || ACH.jm || {}; JM.systems = JM.systems || [];
  if (!JM.register) JM.register = function (s) { if (JM.systems.indexOf(s) < 0) JM.systems.push(s); return s; };

  var FICHA = {
    id: 'ceo', name: 'MAXIMILIANO LUCRO · CEO DE GRUPO LUCRO', hp: 54, speed: 34, shotN: 3, shotSpread: 0.32, shotSpeed: 190, shotDmg: 6,
    col: '#1c2438',
    entrada: [
      { quien: 'ceo', nombre: 'MAXIMILIANO LUCRO', cara: 'habla', texto: 'Ah, el delivery. Llegas tarde: la junta empezó hace cinco minutos. Siéntate… ah, no. No hay silla para ti.' },
      { quien: 'alexander', cara: 'serio', texto: 'Vengo por las neveras de la Dra. Quispe. Esa cura no es suya.' },
      { quien: 'ceo', nombre: 'MAXIMILIANO LUCRO', cara: 'habla', texto: '¿No es mía? Está en mi torre, enfriada con mi luz, que pagué al contado. En esta ciudad todo tiene precio. Hasta el fin del mundo.' },
      { quien: 'ceo', nombre: 'MAXIMILIANO LUCRO', cara: 'molesta', texto: 'El helicóptero sale en diez minutos. Y tú… tú estás DESPEDIDO.' },
      { quien: 'alexander', cara: 'picaro', texto: 'Ni siquiera trabajo para usted, compadre.' }],
    lines: { wind: ['¡FORE!', '¡Cuidado con la bola!', '¡Hoyo en uno!'], dash: '¡RECORTE DE PERSONAL!', slam: '¡ESTÁS DESPEDIDO!', summon: '¡JUNTA DE DIRECTORIO! ¡Respáldenme!', dizzy: '¡Mi… mi bono de fin de año!' },
    fin: [
      { quien: 'ceo', nombre: 'MAXIMILIANO LUCRO', cara: 'triste', texto: 'Treinta pisos, un helipuerto, tres directorios… y no pude comprar ni una mañana más.' },
      { quien: 'ceo', nombre: 'MAXIMILIANO LUCRO', cara: 'habla', texto: 'Las neveras están ahí, junto al helicóptero. Adentro va la cura. Iba a vendérsela al que pagara más.' },
      { quien: 'ceo', nombre: 'MAXIMILIANO LUCRO', cara: 'triste', texto: 'Llévatelas. Y dile a tu doctora que el grupo electrógeno y la cámara de frío del sótano son suyos. Que termine la cura.' },
      { quien: 'alexander', cara: 'serio', texto: 'Entonces la cura se termina aquí, con su luz. Y esta vez no tiene precio.' },
      { quien: 'alexander', cara: 'feliz', texto: 'Titina, agarra la nevera chica. ¡Doctora, ya bajamos!' }],
    cura: ['cura-23', 'Luz y frío para la cura', 'Maximiliano Lucro, en el helipuerto de la Torre Lucro: «Las neveras están junto al helicóptero. El grupo electrógeno y la cámara de frío del sótano son de tu doctora: que termine la cura.»'],
    drops: [{ id: 'sencillo', n: 20 }, { id: 'sangucheTriple', n: 1 }, { id: 'cafeAmericano', n: 2 }]
  };

  var J = { state: 'espera', x: 0, y: 0, hp: FICHA.hp, hpMax: FICHA.hp, flip: false, atk: null, cd: 2, hurtT: 0, dizzyT: 0, summoned: 0, contactCD: 0, t: 0, dead: false, waitT: 0 };
  J.id = FICHA.id; JM.jefe = J;
  var JX = ACH.jefes;   // lo que comparten los jefes, y la regla propia de cada uno (js/engine/jefes.js)
  function W() { return ACH.world || {}; }
  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function sfx(n, d) { if (JM.sfx) JM.sfx(n, d); }
  function toast(t) { if (JM.toast) JM.toast(t); }
  function wrapA(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
  function hurtP(G, dmg, fx, fy, f) { var p = G.player, E = ACH.ent; if (E && E.hurtPlayer) return E.hurtPlayer(G, dmg, { push: { x: p.x - fx, y: p.y - fy, f: f || 26 } }); p.hp = Math.max(0, p.hp - dmg); return true; }
  var texts = [], shots = [], parts = [], papeles = [];
  function addText(s, x, y, col) { texts.push({ s: s, x: x, y: y, t: 0, col: col || '#ffe500' }); if (texts.length > 6) texts.shift(); }
  function sayLine(s) { var ok = JM.say ? JM.say(s, { who: 'zombie', x: J.x, y: J.y }, s) : false; if (!ok) addText(s, J.x, J.y - 72, '#f3efe2'); }

  /* ---------------- La puerta de la caseta del ascensor (se cierra durante la pelea) ---------------- */
  var gate = null;
  function ensureGate() {
    var A = W().arena; if (!A || !A.gate || !W().dynSolids) return null;
    if (gate && W().dynSolids.indexOf(gate) >= 0) return gate;
    gate = { x0: A.gate.x0, y0: A.gate.y0, x1: A.gate.x1, y1: A.gate.y1, off: true, jmGate: true, jefa: true };
    W().dynSolids.push(gate);
    return gate;
  }
  function closeGate(on) { var g = ensureGate(); if (g) g.off = !on; }
  // Alexander todavía está cruzando la reja: la pelea espera a que termine de entrar (si no, la reja se cerraba encima y lo dejaba atrapado)
  function atGate(p) { var A = W().arena, g = A && A.gate, m = 8; return !!g && p.x > g.x0 - m && p.x < g.x1 + m && p.y > g.y0 - m && p.y < g.y1 + m; }

  /* ---------------- Barra (HTML, con los colores de GRUPO LUCRO: azul noche y dorado) ---------------- */
  var UI = { bar: null, fill: null };
  function barEl() {
    if (UI.bar) return UI.bar;
    var s = document.getElementById('stage'); if (!s) return null;
    var st = document.createElement('style');
    st.textContent = '#siBossBar{position:absolute;left:50%;top:calc(var(--u)*3);transform:translateX(-50%) rotate(-1deg);z-index:5;pointer-events:none;display:none;width:calc(var(--u)*176);background:#131015;border:var(--u) solid #e8c24a;box-shadow:calc(var(--u)*2) calc(var(--u)*2) 0 #2a62d0;padding:calc(var(--u)*2) calc(var(--u)*3);text-align:center}' +
      '#siBossBar.on{display:block}#siBossBar .jn{display:block;font-family:var(--display);font-size:calc(var(--u)*6);line-height:1;color:#e8c24a;white-space:nowrap;text-shadow:var(--u) var(--u) 0 #1c2438;margin-bottom:var(--u)}' +
      '#siBossBar .jb{position:relative;height:calc(var(--u)*4);background:#2a2630;border:var(--u) solid #000}#siBossBar .jb i{position:absolute;left:0;top:0;bottom:0;width:100%;background:#1fe07a;transition:width .15s linear}' +
      '#siBossBar.hit .jb i{background:#fff6b0}#siBossBar.dizzy .jn{color:#3ad6ff}#siBossBar.junta .jb i{background:#8ac8e8}';
    document.head.appendChild(st);
    var d = document.createElement('div'); d.id = 'siBossBar'; d.setAttribute('data-ui', '');
    d.innerHTML = '<span class="jn">' + FICHA.name + '</span><div class="jb"><i></i><u style="left:66%"></u><u style="left:33%"></u><u style="left:50%;background:#ffe9a0"></u></div>';
    s.appendChild(d); UI.bar = d; UI.fill = d.querySelector('i');
    return d;
  }
  function showBar(on) { var b = on ? barEl() : UI.bar; if (b) b.classList.toggle('on', !!on); syncBar(); }
  function syncBar() { if (!UI.fill) return; UI.fill.style.width = Math.max(0, Math.round(1000 * J.hp / J.hpMax) / 10) + '%'; UI.bar.classList.toggle('dizzy', J.dizzyT > 0); UI.bar.classList.toggle('junta', !!ACH.G && juntaViva(ACH.G) > 0); }
  var hitTO = 0;
  function flashBar() { if (!UI.bar) return; UI.bar.classList.add('hit'); clearTimeout(hitTO); hitTO = setTimeout(function () { if (UI.bar) UI.bar.classList.remove('hit'); }, 90); }

  /* ---------------- Ciclo ---------------- */
  function home() { var P = W().places || {}; return P.jefeAt || P.jefe || { x: 0, y: 0 }; }
  function resetBoss() {
    var h = home(); J.x = h.x; J.y = h.y; J.hp = J.hpMax = JX.vida(FICHA.hp); J.dev = 0; J.fn = undefined; J.alto = 0; J.swT = 0; J.pararT = 0; J.ciego = 0; J.pac = null; J.pacN = 14; J.ofrecio = false; J.heli = 0; JX.calma(); J.atk = null; J.cd = 2.2; J.hurtT = 0; J.dizzyT = 0; J.summoned = 0; J.dead = false; J.waitT = 0;
    shots.length = 0; parts.length = 0; texts.length = 0; papeles.length = 0;
  }
  function start() {
    var G = ACH.G; if (!G || J.state === 'pelea' || J.state === 'entrada' || J.state === 'vencido') return J.state;
    resetBoss(); J.state = 'entrada'; closeGate(true);
    sfx('boss.intro', { x: J.x, y: J.y });
    var go = function () { J.state = 'pelea'; J.summoned = -1; showBar(true); };
    if (JM.talk) JM.talk(FICHA.entrada, go, { id: 'si.' + FICHA.id }); else go();
    return J.state;
  }
  function inArena(x, y) { var A = W().arena; return !!A && x >= A.x0 + 4 && x < A.x1 && y >= A.y0 && y < A.y1; }
  function pick(G) {
    var p = G.player, d = dist(J.x, J.y, p.x, p.y), ph = J.hp / J.hpMax;
    if (J.summoned < 0) return 'summon';
    if (!J.ofrecio && ph < 0.5) return 'oferta';
    if (J.heli && --J.heli <= 0) { J.heli = 4; return 'rotor'; }
    if (J.summoned < 1 && ph < 0.66 || J.summoned < 2 && ph < 0.33) return 'summon';
    var fk = JX.firma(J); if (fk) return fk;
    var r = Math.random();
    if (d < 56) return r < 0.6 ? 'slam' : 'shot';
    if (d > 150) return r < 0.55 ? 'dash' : 'shot';
    return r < 0.45 ? 'shot' : r < 0.8 ? 'dash' : 'slam';
  }
  function begin(G, k) {
    var p = G.player;
    if (k === 'oferta') { JX.oferta(J); return; }
    J.atk = { k: k, t: 0, wind: k === 'shot' ? 0.65 : k === 'dash' ? 0.75 : k === 'slam' ? 0.85 : 0.9, tx: p.x, ty: p.y, done: 0 };
    if (k === 'dash') { var a = Math.atan2(p.y - J.y, p.x - J.x); J.atk.dx = Math.cos(a); J.atk.dy = Math.sin(a); sayLine(FICHA.lines.dash); }
    else if (JX.avisa(J, J.atk, sayLine)) { /* su propio ataque (jefes.js «La coreografía») */ }
    else if (k === 'slam') sayLine(FICHA.lines.slam);
    else if (k === 'summon') sayLine(FICHA.lines.summon);
    else if (k === 'rotor') { J.atk.wind = 1.3; sayLine('¡Piloto! ¡Hágame espacio!'); toast('¡EL HELICÓPTERO! Cúbrete o agáchate para que no te arrastre'); }
    else sayLine(FICHA.lines.wind[Math.floor(Math.random() * FICHA.lines.wind.length)]);
    sfx('boss.wind', { x: J.x, y: J.y });
  }
  function fire(G, volley) {   // un abanico de pelotas de golf, desde el driver (a la altura de la cintura)
    var p = G.player, base = Math.atan2(p.y - 8 - (J.y - 20), p.x - J.x) + (volley ? 0.16 : -0.08), n = FICHA.shotN;
    for (var i = 0; i < n; i++) {
      var a = base + (n > 1 ? (i / (n - 1) - 0.5) * FICHA.shotSpread * 2 : 0);
      shots.push({ x: J.x + (J.flip ? -12 : 12), y: J.y - 20, vx: Math.cos(a) * FICHA.shotSpeed, vy: Math.sin(a) * FICHA.shotSpeed, t: 0, c: i });
    }
    sfx('boss.shot', { x: J.x, y: J.y });
  }
  var juntaN = 300;
  function summon(G) {   // la junta: tres ejecutivos que salen de la caseta del ascensor y de las esquinas lejos de Alexander
    J.summoned = Math.max(0, J.summoned) + 1;
    var Z = JM.zombis; if (!Z || !Z.spawn) return;
    var A = W().arena, p = G.player; juntaN++;
    // lo que hiciste en los otros barrios llega hasta la azotea: por cada tres jefes que dejaste dormir, uno de la junta renuncia; si fuiste desplumando, viene uno más (HISTORIA.md)
    var H = ACH.historia, si = H ? H.perdonados() : 0, no = H ? H.duros() : 0, van = no - si >= 3 ? 4 : 3, fuera = Math.min(3, Math.floor(si / 3)); J.renuncian = fuera;
    if (van > 3) sayLine('¿Ve? Nadie le debe nada a usted, joven. ¡Horas extras!'); else if (fuera === 3) { ACH.jefes.abre(J, 3, '¿Nadie? …¿Nadie?', sayLine); } else if (fuera) sayLine('¿Renuncia? ¿Con qué permiso?');
    for (var i = 0; i < van; i++) {
      var x = rand(A.x0 + 40, A.x1 - 40), y = rand(A.y0 + 30, A.y1 - 36);
      for (var k = 0; k < 40 && (dist(x, y, p.x, p.y) < 90 || W().collideCircle(x, y, 6)); k++) { x = rand(A.x0 + 40, A.x1 - 40); y = rand(A.y0 + 30, A.y1 - 36); }
      if (i < fuera) { if (ACH.fx && ACH.fx.text) ACH.fx.text(x, y - 34, '¡RENUNCIO!', '#1fe07a'); for (var h = 0; h < 5; h++) papeles.push({ x: x, y: y - 20, vx: rand(-40, 40), vy: rand(-50, -20), t: 0, r: rand(0, 6) }); continue; }
      var z = Z.spawn('si_ejecutivo', x, y);
      if (z) { z.siJunta = juntaN; z.siDelCeo = true; z.state = 'perseguir'; z.lastX = p.x; z.lastY = p.y; parts.push({ x: x, y: y - 10, t: 0, ring: 1 }); }
    }
    syncBar();
  }
  function juntaViva(G) { var n = 0; (G.zombies || []).forEach(function (z) { if (z.siDelCeo && z.state !== 'muerto') n++; }); return n; }
  function slam(G) {
    var p = G.player, R = 64;
    parts.push({ x: J.x, y: J.y, t: 0, ring: R });
    for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2 + rand(-0.2, 0.2); papeles.push({ x: J.x, y: J.y - 30, vx: Math.cos(a) * rand(40, 80), vy: Math.sin(a) * rand(20, 40) - 30, t: 0, r: rand(0, 6) }); }
    if (papeles.length > 40) papeles.splice(0, papeles.length - 40);
    sfx('boss.slam', { x: J.x, y: J.y });
    if (ACH.fx && ACH.fx.shake) { try { ACH.fx.shake(4, 0.25); } catch (e) { /* nada */ } }
    if (p.hp > 0 && dist(J.x, J.y, p.x, p.y) < R && (p.z || 0) < 6) {
      hurtP(G, 10, J.x, J.y, 60);
      p.jmSlowT = 2.0; toast('¡DESPEDIDO! Te tiemblan las piernas…');
    }
  }
  function updateAtk(G, dt) {
    var a = J.atk; a.t += dt;
    var p = G.player;
    if (a.t < a.wind) { if (a.k !== 'dash') J.flip = p.x < J.x; return; }
    if (JX.firmaPaso(G, J, a, dt, W().arena, null, slam)) return;
    if (a.k === 'shot') { if (a.done < 1) { a.done = 1; fire(G, 0); } else if (a.done < 2 && a.t > a.wind + 0.3) { a.done = 2; fire(G, 1); } if (a.t > a.wind + 0.6) J.atk = null; return; }
    if (a.k === 'slam') { if (!a.done) { a.done = 1; slam(G); } if (a.t > a.wind + 0.4) J.atk = null; return; }
    if (a.k === 'summon') { if (!a.done) { a.done = 1; summon(G); } if (a.t > a.wind + 0.3) J.atk = null; return; }
    if (a.k === 'rotor') { J.flip = p.x < J.x; JX.rotor(G, J, dt, 42 * 16, 9 * 16, function (d) { hurtP(G, d, 42 * 16, 9 * 16, 20); }); return; }
    if (a.k === 'dash') {
      var sp = 195 * dt, hit = W().moveCircle(J, a.dx * sp, a.dy * sp, 10);
      J.flip = a.dx < 0;
      if (p.hp > 0 && !a.hitP && dist(J.x, J.y, p.x, p.y) < 20) { a.hitP = true; hurtP(G, 13, J.x - a.dx * 20, J.y - a.dy * 20, 70); }
      if (hit) { J.atk = null; J.dizzyT = 2.2; sayLine(FICHA.lines.dizzy); sfx('jm.choque', { x: J.x, y: J.y }); if (ACH.fx && ACH.fx.shake) { try { ACH.fx.shake(3, 0.2); } catch (e) { /* nada */ } } }
      else if (a.t > a.wind + 1.4) J.atk = null;
    }
  }
  function update(G, dt) {
    J.t += dt;
    var i;
    for (i = texts.length - 1; i >= 0; i--) { texts[i].t += dt; if (texts[i].t > 1.6) texts.splice(i, 1); }
    for (i = parts.length - 1; i >= 0; i--) { parts[i].t += dt; if (parts[i].t > 0.5) parts.splice(i, 1); }
    for (i = papeles.length - 1; i >= 0; i--) { var q = papeles[i]; q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 60 * dt; q.vx *= 0.97; if (q.t > 1.6) papeles.splice(i, 1); }
    var p = G.player; if (!p) return;
    if (p.jmSlowT > 0) p.jmSlowT -= dt;
    if (J.state === 'espera') {
      if (JM.flag && JM.flag('jefe')) { J.state = 'vencido'; return; }
      // al salir del ascensor: un respiro para mirar la ciudad, y empieza
      if (inArena(p.x, p.y) && !atGate(p) && p.hp > 0) { J.waitT += dt; if (J.waitT > 0.7) start(); } else J.waitT = 0;
      return;
    }
    if (J.state !== 'pelea') return;
    if (J.hurtT > 0) J.hurtT -= dt;
    if (J.contactCD > 0) J.contactCD -= dt;
    if (J.pararT > 0) J.pararT -= dt;
    JX.sigue(G, J, dt, shots);
    JX.riesgos(G, J, dt, function (dm, x, y) { hurtP(G, dm, x, y, 40); });
    // las pelotas de golf
    for (i = shots.length - 1; i >= 0; i--) {
      var s = shots[i]; s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (JX.vuela(G, J, s, damage, sayLine)) { if (J.state !== 'pelea') return; shots.splice(i, 1); continue; }   // si ese golpe lo tumbó, la lista ya está vacía
      if (J.state !== 'pelea') return;
      var gone = s.t > 1.8 || (W().isSolidTile && W().isSolidTile(Math.floor(s.x / 16), Math.floor(s.y / 16)));
      if (!gone && !s.dev && p.hp > 0 && dist(s.x, s.y, p.x, p.y - 8) < 8 && (p.z || 0) < 6) { hurtP(G, FICHA.shotDmg, s.x, s.y, 18); gone = !JX.rebota(G, J, s); }
      if (gone) { if (s.t <= 1.8) parts.push({ x: s.x, y: s.y, t: 0.3, ring: 2 }); shots.splice(i, 1); }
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
    if (p.hp > 0 && J.contactCD <= 0 && dist(J.x, J.y, p.x, p.y) < 16) { J.contactCD = 0.9; hurtP(G, 8, J.x, J.y, 40); }
    if (Math.floor(J.t * 4) !== Math.floor((J.t - dt) * 4)) syncBar();
  }

  /* ---------------- Daño al jefe ---------------- */
  function hittable() { return J.state === 'pelea' && !J.dead; }
  function damage(G, dmg) {
    if (!hittable() || !(dmg > 0)) return 0;
    var junta = J.dizzyT <= 0 && juntaViva(G) > 0;
    var m = (J.dizzyT > 0 ? 1.5 : junta ? 0.5 : 1) * (function () { var D = window.ACH && ACH.dif, m = D && typeof D.bossDmgMul === 'function' ? +D.bossDmgMul() : 1; return m > 0 && isFinite(m) ? m : 1; })();
    J.hp -= dmg * m; J.hurtT = 0.12; flashBar(); syncBar();
    addText(J.dizzyT > 0 ? '¡MAREADO!' : junta ? '¡LA JUNTA LO RESPALDA!' : '-' + Math.round(dmg * m * 10) / 10, J.x + rand(-8, 8), J.y - 72, J.dizzyT > 0 ? '#3ad6ff' : junta ? '#8ac8e8' : '#ffe500');
    sfx('hit.zombie', { x: J.x, y: J.y });
    if (ACH.fx && ACH.fx.burst) { try { ACH.fx.burst(J.x, J.y - 24, '#e8c24a', 6); } catch (e) { /* nada */ } }
    if (J.hp <= 0) die(G);
    return 1;
  }
  function onSwing(G, sw) {
    if (!sw || !hittable()) return 0;
    var nd = JX.golpe(G, J, sw, shots);
    var cx = J.x, cy = J.y - 22, d = dist(sw.x, sw.y, cx, cy), dd = dist(sw.x, sw.y, J.x, J.y), R = (sw.range || 24) + 18;
    var full = (sw.arc || 0) >= 6;
    var ang = Math.abs(wrapA(Math.atan2(cy - sw.y, cx - sw.x) - (sw.ang || 0)));
    if (dd < 22 || (Math.min(d, dd) < R && (full || ang < (sw.arc || Math.PI / 2) / 2 + 0.45))) return damage(G, sw.dmg !== undefined ? sw.dmg : 1);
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
    damage(G, Math.max(0.5, dmg));
    return true;
  }
  function die(G) {
    J.dead = true; J.hp = 0; J.state = 'muriendo'; J.atk = null; J.alto = 0; JX.calma(); shots.length = 0; syncBar();
    sfx('boss.die', { x: J.x, y: J.y });
    // la junta que quede también descansa
    (G.zombies || []).forEach(function (z) { if (z.state !== 'muerto' && inArena(z.x, z.y) && ACH.ent && ACH.ent.hitZombie) { try { ACH.ent.hitZombie(G, z, 0, 0, { dmg: 99, src: 'jefe' }); } catch (e) { /* nada */ } } });
    setTimeout(function () {
      showBar(false);
      if (JM.flag) JM.flag('jefe', true);
      try { if (ACH.hab && ACH.hab.addXP) ACH.hab.addXP(160, true); } catch (e) { /* nada */ }
      try { if (ACH.inv && ACH.inv.drop) ACH.inv.drop(J.x, J.y + 10, FICHA.drops, true); } catch (e2) { /* nada */ }
      var end = function () {
        J.state = 'vencido'; closeGate(false);
        try { if (ACH.objetivo && ACH.objetivo.diario) ACH.objetivo.diario(FICHA.cura[0], FICHA.cura[1], FICHA.cura[2]); } catch (e3) { /* nada */ }
        setTimeout(function () { if (JM.finish) JM.finish({ jefe: FICHA.id }); }, 1200);
      };
      var DS = ACH.despedida;   // SANISIDRO.md §8: la despedida corta en el helipuerto, al atardecer
      if (DS && typeof DS.play === 'function') { try { if (DS.play(FICHA.id, { lines: FICHA.fin, onEnd: end }) !== false) return; } catch (eD) { console.warn('[ACHORADO si] despedida', eD); } }
      if (JM.talk) JM.talk(FICHA.fin, end, { id: 'si.fin.' + FICHA.id }); else end();
    }, 900);
  }

  /* ---------------- Primera persona: el CEO en 3D (cuerpos3d.js, PRIMERA-PERSONA.md «Cuerpos 3D») ----------------
     Un humanoide a medida (kind 'modelo') del alto del sprite (~2.2× una persona): terno azul noche a la medida, camisa blanca, corbata
     roja con su prendedor dorado, pañuelo en el bolsillo, el pelo engominado con canas a los costados, reloj de oro; en la derecha, el
     driver de golf. Poses propias: se arregla la corbata y mira el reloj; el swing de golf (¡FORE!); embiste con el maletín; levanta el
     dedo y golpea la mesa (¡ESTÁS DESPEDIDO!); abre los brazos ante la junta. Mareo y caída al morir. Solo lee J. */
  var C3J = { deadAt: -1 };
  var C3SKIN = ['#4a6250', '#64825f', '#86a67a', '#a9c294'];
  function c3build(C3) {
    var R = C3.rampOf, R4 = C3.R4, HB = C3.HB;
    var SU = R4(['#10141e', '#1c2438', '#2a3450', '#3e4a6a']), WH = R4(['#a8acb4', '#d8dce2', '#f2f4f6', '#ffffff']), RED = C3.C('#c8202c'), GD = R4(['#7a5a10', '#a8841a', '#e8c22a', '#fff0a0']);
    var L = {}, k; for (k in C3.HUMAN_DEF) L[k] = C3.HUMAN_DEF[k];
    C3.merge(L, { H: 27.5, head: 8.2, hip: 9.2, torso: 10, tw: 11, td: 6.4, fat: 0.4, skin: C3SKIN, hair: { s: 'corto', c: ['#141218', '#1c1a22', '#2e2a30', '#8a8a92'] },
      top: SU, slv: 'long', bot: SU, shoe: ['#0c0a10', '#16141c', '#2a2630', '#4a4650'], eyes: 'zombie', mouth: 'closed', rot: 1, belt: false });
    L.seed = 131; L.key = 'si:jefe:ceo';
    var M = C3.buildHumanoid(L), d = M.d, tw = d.tw, td = d.td, hz = -d.fa - 0.3, s = 700;
    // pechera: la camisa blanca en V, la corbata roja con prendedor dorado, las solapas y el pañuelo del bolsillo
    M.cbox(HB.torso, -tw / 2 + 0.2, td / 2, 1.2, tw - 0.4, 0.3, d.torso - 1.6, SU, s, 0.04, function (t, f) {
      if (f !== 2) return;
      var cx = t.w / 2;
      for (var y = 0; y < t.h; y++) { var hw = Math.max(0, Math.round((y / t.h) * t.w * 0.22)); if (y > t.h * 0.15) C3.rect(t, cx - (t.w * 0.22 - hw), t.h - 1 - y, (t.w * 0.22 - hw) * 2, 1, WH[2]); }
      C3.rect(t, cx - 1, 2, 2, t.h - 4, RED); C3.rect(t, cx - 1.5, t.h - 4, 3, 2, RED); C3.rect(t, cx - 1.5, Math.round(t.h * 0.45), 3, 1, GD[2]);
      C3.rect(t, t.w * 0.72, t.h * 0.62, 3, 2, WH[3]);   // pañuelo
      for (var b = 0; b < 2; b++) C3.rect(t, cx - 0.5, 1 + b * 3, 1, 1, C3.C('#0c0a10'));   // botones
    }, 'torso');
    // el cuello blanco de la camisa
    M.cbox(HB.torso, -tw * 0.22, -td * 0.25, d.torso - 0.6, tw * 0.44, td * 0.75, 1.1, WH, s + 1, 0, null, 'torso');
    // gemelos y reloj de oro en las muñecas
    M.cbox(HB.faL, -d.at / 2 - 0.25, -d.at / 2 - 0.25, hz + 0.6, d.at + 0.5, d.at + 0.5, 0.9, GD, s + 2, 0, null, 'acc');
    M.cbox(HB.faR, -d.at / 2 - 0.15, -d.at / 2 - 0.15, hz + 0.6, d.at + 0.3, d.at + 0.3, 0.7, WH, s + 3, 0, null, 'acc');
    // el pelo engominado hacia atrás (brillo) y las canas de los costados
    M.cbox(HB.head, -d.hw / 2 - 0.2, -d.hd / 2 - 0.3, d.hh * 0.78, d.hw + 0.4, d.hd + 0.5, 1.2, R4(['#0c0a10', '#141218', '#2e2a30', '#5a5660']), s + 4, 0, function (t, f) { if (f === 4) for (var x = 1; x < t.w; x += 3) C3.vline(t, x, C3.C('#4a4650')); }, 'hat');
    // el driver: varilla larga y cabeza de metal
    M.cbox(HB.faR, -0.3, 0.4, hz - 13, 0.6, 0.6, 14, R4(['#5a5a62', '#8a8a92', '#c8c8d0', '#f2f2f6']), s + 5, 0, null, 'acc');
    M.cbox(HB.faR, -0.8, -0.2, hz - 14.4, 1.6, 3.2, 1.6, R4(['#141218', '#2a2630', '#3e3a46', '#8a8a92']), s + 6, 0, null, 'acc');
    return M;
  }
  function c3fase() {
    if (J.state === 'muriendo') return { k: 'muere', u: C3J.deadAt >= 0 ? Math.min(1, (J.t - C3J.deadAt) / 0.6) : 0 };
    if (J.dizzyT > 0) return { k: 'mareo', u: J.dizzyT };
    var a = J.atk; if (!a) return { k: 'idle', u: 0 };
    if (a.t < a.wind) return { k: 'aviso-' + (a.pose || (a.k === 'rotor' ? 'summon' : a.k)), u: a.t / a.wind };
    return { k: a.pose || (a.k === 'rotor' ? 'summon' : a.k), u: a.t - a.wind };
  }
  function c3animate(inst, p, t, st, cam) {
    var C3 = ACH.cuerpos3d, HB = C3.HB, S = C3.setP, T = C3.setT, A = C3.addP, d = inst.model.d, f = c3fase(), k = f.u;
    C3.poseHuman(inst, { anim: 'idle', lookR: 260 }, cam);
    switch (f.k) {
      case 'idle': {   // se arregla la corbata y de rato en rato mira el reloj
        var w = Math.max(0, Math.sin(t * 0.9)); w = w > 0.7 ? (w - 0.7) / 0.3 : 0;
        S(p, HB.uaR, 0, 0.15, -0.1); S(p, HB.faR, 0, 0.4, 0);
        S(p, HB.uaL, 0, 0.5 + w * 0.6, 0.35); S(p, HB.faL, 0, 1.6 + w * 0.3, 0); A(p, HB.head, 1, w * 0.35);
        A(p, HB.torso, 1, -0.05); break;
      }
      case 'aviso-shot':   // el backswing: el driver arriba, por detrás del hombro
        A(p, HB.torso, 2, -0.6 * k); S(p, HB.uaR, -0.4, 0.4, -2.4 * k); S(p, HB.faR, 0, 0.9, 0); S(p, HB.uaL, -0.4, 0.6, 1.4 * k); S(p, HB.faL, 0, 0.6, 0); A(p, HB.head, 1, 0.25);
        break;
      case 'shot': {   // el golpe y el acompañamiento
        var e = Math.min(1, k / 0.15);
        A(p, HB.torso, 2, 0.7 * e); S(p, HB.uaR, 0, 0.6 + 1.6 * e, -0.3); S(p, HB.faR, 0, 0.2, 0); S(p, HB.uaL, 0, 0.6 + 1.4 * e, 0.3); S(p, HB.faL, 0, 0.2, 0); A(p, HB.head, 1, 0.2);
        break;
      }
      case 'aviso-dash': case 'dash':   // el maletín por delante, el cuerpo inclinado
        A(p, HB.torso, 1, -0.35); S(p, HB.uaR, 0, 1.4, -0.1); S(p, HB.faR, 0, 0.2, 0); S(p, HB.uaL, 0, -0.6, 0.15); S(p, HB.faL, 0, 0.4, 0);
        if (f.k === 'aviso-dash') { T(p, HB.hips, 0, -0.4, -1.2 * k); S(p, HB.thR, 0, 0.5 * k, 0); S(p, HB.shR, 0, -0.8 * k, 0); S(p, HB.thL, 0, 0.2 * k, 0); S(p, HB.shL, 0, -0.5 * k, 0); }
        break;
      case 'aviso-slam':   // levanta el dedo: «tú…»
        S(p, HB.uaL, 0, 1.5, 0.2); S(p, HB.faL, 0, 0.3, 0); S(p, HB.uaR, 0, 0.3, -2.4 * k); S(p, HB.faR, 0, 0.8, 0); A(p, HB.torso, 1, 0.12 * k);
        break;
      case 'slam': {   // …¡DESPEDIDO!: el puñetazo sobre la mesa que no hay
        var e2 = Math.min(1, k / 0.12);
        S(p, HB.uaR, 0, 0.3 + 1.1 * e2, -2.4 * (1 - e2)); S(p, HB.faR, 0, 0.4, 0); S(p, HB.uaL, 0, 1.5, 0.2); S(p, HB.faL, 0, 0.3, 0); A(p, HB.torso, 1, -0.35 * e2); T(p, HB.hips, 0, 0, -0.7 * e2);
        break;
      }
      case 'aviso-summon': case 'summon':   // abre los brazos ante la junta
        S(p, HB.uaR, 0, 0.6, -1.6 - Math.sin(t * 4) * 0.1); S(p, HB.faR, 0, 0.5, 0); S(p, HB.uaL, 0, 0.6, 1.6 + Math.sin(t * 4) * 0.1); S(p, HB.faL, 0, 0.5, 0); A(p, HB.torso, 1, 0.12);
        break;
      case 'mareo':
        S(p, HB.torso, Math.sin(t * 5) * 0.2, -0.1, Math.sin(t * 6) * 0.22); S(p, HB.head, Math.sin(t * 4) * 0.5, 0.25, Math.sin(t * 7) * 0.3);
        S(p, HB.uaR, 0, 0.3, -0.7 - Math.sin(t * 6) * 0.3); S(p, HB.uaL, 0, 0.3, 0.7 - Math.sin(t * 6) * 0.3); S(p, HB.faR, 0, 0.4, 0); S(p, HB.faL, 0, 0.4, 0);
        T(p, HB.hips, Math.sin(t * 6) * 0.8, 0, -0.6); break;
      case 'muere': {
        var e3 = k * k;
        S(p, HB.base, 0, e3 * 1.52, 0); T(p, HB.base, 0, 0, e3 * d.td * 0.5);
        S(p, HB.uaR, 0, 2.4 * e3, -0.6 * e3); S(p, HB.uaL, 0, 2.1 * e3, 0.7 * e3); S(p, HB.head, 0.4 * e3, 0.3 * e3, 0); break;
      }
    }
    if (f.k !== 'muere' && f.k !== 'mareo') A(p, HB.head, 1, -0.2);
  }
  function c3tag() {
    var G = ACH.G, p = G && G.player, a = J.atk, dash = !!(a && a.k === 'dash');
    if (J.state === 'muriendo') { if (C3J.deadAt < 0) C3J.deadAt = J.t; } else C3J.deadAt = -1;
    return { kind: 'modelo', key: 'si:jefe:ceo', ent: J, scale: 2.2, turn: true,
      yaw: dash && a.dx !== undefined ? Math.atan2(a.dy, a.dx) : (p ? Math.atan2(p.y - J.y, p.x - J.x) : 0),
      alpha: C3J.deadAt >= 0 ? 1 - 0.3 * Math.min(1, (J.t - C3J.deadAt) / 0.6) : 1,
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
    if (J.state === 'espera' && !J.x) { var h = home(); J.x = h.x; J.y = h.y; }
    var V = (ACH.render && ACH.render.VIEW) || { w: 480, h: 270 }, c = G.cam;
    var pp = ACH.primera && ACH.primera.active && ACH.primera.active() ? 360 : 0;
    if (J.x < c.x - 80 - pp || J.x > c.x + V.w + 80 + pp || J.y < c.y - 40 - pp || J.y > c.y + V.h + 90 + pp) return;
    if (J.atk && J.atk.t < J.atk.wind) {
      out.push({ y: -1e5 + J.y, x: J.x, draw: function (g, cx, cy) {
        var a = J.atk, k = a.t / a.wind, blink = Math.floor(J.t * 12) % 2;
        g.globalAlpha = 0.25 + 0.35 * k * (blink ? 1 : 0.6);
        g.fillStyle = '#ff2e3a';
        if (a.k === 'slam') { g.beginPath(); g.ellipse(Math.round(J.x - cx), Math.round(J.y - cy), 64, 31, 0, 0, 6.283); g.fill(); }
        else if (a.k === 'dash') { g.save(); g.translate(Math.round(J.x - cx), Math.round(J.y - cy)); g.rotate(Math.atan2(a.dy, a.dx)); g.fillRect(0, -10, 240, 20); g.restore(); }
        else if (a.k === 'summon') { g.fillStyle = '#e8c24a'; g.beginPath(); g.ellipse(Math.round(J.x - cx), Math.round(J.y - cy), 30, 14, 0, 0, 6.283); g.fill(); }
        else if (a.k === 'shot') { var p = G.player, an = Math.atan2(p.y - J.y, p.x - J.x); g.save(); g.translate(Math.round(J.x - cx), Math.round(J.y - cy)); g.rotate(an); g.beginPath(); g.moveTo(0, 0); g.lineTo(150, -40); g.lineTo(150, 40); g.closePath(); g.fill(); g.restore(); }
        g.globalAlpha = 1;
      } });
    }
    out.push({ y: J.y, x: J.x, m3d: c3tag(), draw: function (g, cx, cy) {
      g.fillStyle = 'rgba(20,12,24,.35)'; g.beginPath(); g.ellipse(Math.round(J.x - cx), Math.round(J.y - cy), 16, 5, 0, 0, 6.283); g.fill();
      var s = J.hurtT > 0 ? spr('hurt') : (J.atk && J.atk.t < J.atk.wind ? spr('wind') : spr('idle'));
      var wob = J.dizzyT > 0 ? Math.round(Math.sin(J.t * 18) * 2) : 0;
      if (J.state === 'muriendo') g.globalAlpha = 0.7;
      if (s) blit(g, s, J.x + wob - cx, J.y - cy, J.flip);
      else { g.fillStyle = FICHA.col; g.fillRect(Math.round(J.x - cx) - 14, Math.round(J.y - cy) - 56, 28, 56); }
      g.globalAlpha = 1;
      if (J.dizzyT > 0) { g.fillStyle = '#e8c24a'; for (var i = 0; i < 3; i++) { var a = J.t * 5 + i * 2.1; g.fillRect(Math.round(J.x - cx + Math.cos(a) * 14) - 1, Math.round(J.y - cy - 64 + Math.sin(a) * 4) - 1, 3, 3); } }
    } });
  }
  function drawShot(g, s, cx, cy) {   // la pelota vuela en arco: la sombra en el piso, la bola arriba
    var x = Math.round(s.x - cx), y = Math.round(s.y - cy), h = Math.round(Math.sin(Math.min(1, s.t / 0.9) * Math.PI) * 8);
    g.fillStyle = 'rgba(20,12,24,.35)'; g.fillRect(x - 2, y + 6, 4, 2);
    g.fillStyle = '#1c1a22'; g.fillRect(x - 2, y - 2 - h, 5, 5);
    g.fillStyle = '#f6f6f2'; g.fillRect(x - 1, y - 1 - h, 3, 3); g.fillStyle = '#c8c8d0'; g.fillRect(x + 1, y + 1 - h, 1, 1);
  }
  function drawTop(g, G, cx, cy) {
    var i;
    for (i = 0; i < shots.length; i++) drawShot(g, shots[i], cx, cy);
    for (i = 0; i < papeles.length; i++) {   // las cartas de despido que vuelan
      var q = papeles[i], x = Math.round(q.x - cx), y = Math.round(q.y - cy), fl = Math.floor(q.t * 10 + q.r) % 2;
      g.globalAlpha = Math.max(0, 1 - q.t / 1.6);
      g.fillStyle = '#1c1a22'; g.fillRect(x - 3, y - (fl ? 2 : 1), 7, fl ? 5 : 3);
      g.fillStyle = '#ffb6c8'; g.fillRect(x - 2, y - (fl ? 1 : 0), 5, fl ? 3 : 1);
    }
    g.globalAlpha = 1;
    for (i = 0; i < parts.length; i++) {
      var pq = parts[i], k = pq.t / 0.5;
      g.globalAlpha = 1 - k; g.strokeStyle = pq.ring > 10 ? '#ffb6c8' : '#e8c24a'; g.lineWidth = 2;
      g.beginPath(); g.ellipse(Math.round(pq.x - cx), Math.round(pq.y - cy), pq.ring * (0.4 + 0.6 * k) + 4, (pq.ring * (0.4 + 0.6 * k) + 4) * 0.48, 0, 0, 6.283); g.stroke();
    }
    g.globalAlpha = 1; g.lineWidth = 1;
    if (!texts.length) return;
    g.font = '7px Silkscreen, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (i = 0; i < texts.length; i++) {
      var t = texts[i], tx = Math.round(t.x - cx), ty = Math.round(t.y - cy - t.t * 10);
      g.globalAlpha = Math.max(0, 1 - t.t / 1.6); g.fillStyle = '#131015'; g.fillText(t.s, tx + 1, ty + 1); g.fillStyle = t.col; g.fillText(t.s, tx, ty);
    }
    g.globalAlpha = 1; g.textAlign = 'start'; g.textBaseline = 'alphabetic';
  }

  JM.register({
    name: 'jefe',
    reset: function () { resetBoss(); J.state = (JM.flag && JM.flag('jefe')) ? 'vencido' : 'espera'; ensureGate(); closeGate(false); showBar(false); },
    onRespawn: function () {
      if (J.state === 'pelea' || J.state === 'entrada') {
        resetBoss(); J.state = 'espera'; closeGate(false); showBar(false);
        var G = ACH.G, Z = G ? G.zombies : []; for (var i = Z.length - 1; i >= 0; i--) if (Z[i].siDelCeo) Z.splice(i, 1);   // la junta se levanta
        toast('¡Maximiliano Lucro te espera en el helipuerto!');
      }
    },
    update: update,
    speedMul: function (G) { var p = G.player; return p && p.jmSlowT > 0 ? 0.6 : 1; },
    mood: function () { return J.state === 'pelea' ? { m: 'horde' } : null; },
    onSwing: onSwing, onProjectile: onProjectile, drawables: drawables, drawTop: drawTop
  });
  J.start = start;
  J.win = function () { var G = ACH.G; if (!G) return null; if (J.state === 'vencido' || J.state === 'muriendo') return J.state; if (J.state !== 'pelea') { resetBoss(); J.state = 'pelea'; closeGate(true); showBar(true); } die(G); return 'win'; };
  J.info = function () { var G = ACH.G; return { state: J.state, hp: Math.round(J.hp * 10) / 10, hpMax: J.hpMax, atk: J.atk ? J.atk.k : null, dizzy: J.dizzyT > 0, summoned: J.summoned, junta: G ? juntaViva(G) : 0, x: Math.round(J.x), y: Math.round(J.y) }; };
  ACH.debug = ACH.debug || {};
  var DB = ACH.debug.si = ACH.debug.si || {};
  DB.jefe = { start: start, win: J.win, state: J.info, hp: function (n) { J.hp = Math.max(0.1, +n || 1); syncBar(); return J.info(); } };
})();
