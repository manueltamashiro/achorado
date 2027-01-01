/* ACHORADO — js/engine/terror.js: el miedo (TERROR.md).
   1. AGARRE: algunas mordidas se vuelven forcejeo: el zombie te sujeta, su cara llena la vista y hay que zafarse (E).
   2. LOS QUE VUELVEN: hay cuerpos tendidos que no están muertos, y muertos que se levantan si no los rematas (golpéalos en el piso).
   3. LA TAPADA: de noche una limeña de saya y manto te sigue. Solo avanza cuando NO la miras. La luz sostenida la deshace.
   4. EL DIRECTOR: mide la tensión (0..1), la hace latir y suelta sustos cuando el barrio está demasiado tranquilo.
   7. LA NEGRURA: en los distritos donde todavía es de día, cada tanto suena la sirena y el cielo se apaga 38 s: dura lo que dura, y la Tapada sale.
   5. ESCONDERSE bajo los carros (E). 6. PAPELES: notas que cuentan qué pasó (terror-notas.js).
   API: ACH.terror = { pre, update, tryGrab, zUpdate, deadStep, onKill, onSwing, hidden, lampMul, flMul, env, cam, mode, S, P }
   Opción «sustos»: 'normal' | 'suave' | 'off'. ?terror=0 lo apaga todo (pruebas). */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var Q = ''; try { Q = new URLSearchParams(window.location.search).get('terror') || ''; } catch (e) { Q = ''; }
  var P = {
    on: Q !== '0',
    grab: { sorda: 0.7, day: 0.16, night: 0.32, cd: 11, press: 0.135, hold: 0.6, decay: 0.24, max: 3.4, tick: 0.7, dmg: 0.32, end: 0.8 },
    rise: { crawl: 0.4, day: 0.10, night: 0.24, t: [2.6, 5.2], up: 1.25, hp: 0.6, lie: 0.09, lieMax: 7, near: 24 },
    tap: { wait: [35, 60], again: [70, 115], d0: [170, 250], hop: 1.15, k: 0.74, reach: 24, dmg: 20, burn: 2.1, stare: 9, fov: 0.62, lit: 150 },
    dir: { night: [28, 52], day: [48, 85], up: 1.3, down: 0.14 },
    hide: { r: 22, seen: 46 }, cut: 1,
    neg: { first: [95, 140], again: [170, 240], warn: 5.5, up: 4, dur: 38, down: 5, k: 0.96, xp: 40 },
    cuerpos: { n: 6, t: 75, r: 420 },
    pasa: { chance: 0.55, again: 70, v: 30, stop: 1.9 }
  };
  var S = null;
  function fresh() {
    return { stress: 0, grab: null, grabCD: 6, tap: null, tapCD: 0, tapN: 0, next: 0, last: '', beatT: 0, breathT: 0, droneT: 0, dark: 0, darkT: 0, fl: 1, flT: 0, sil: null, steps: null, still: null, tel: null, hum: null, humT: 0,
      hide: null, near: null, note: null, jump: 0, kill: null, seen: {}, scares: 0, t: 0, lied: false, neg: null, negT: 0, negN: 0, negK: 0 };
  }
  S = fresh();

  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function wrapA(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  function sfx(n, d) { var a = ACH.audio; if (a && a.emit) { try { a.emit(n, d || {}); } catch (e) { /* sin sonido */ } } }
  function toast(t) { if (ACH.hud && ACH.hud.toast) ACH.hud.toast(t); }
  function tip(id, t, k) { try { if (ACH.tuto && ACH.tuto.vez) ACH.tuto.vez(id, t, k); } catch (e) { /* sin pistas */ } }
  function tipOk(id) { try { if (ACH.tuto && ACH.tuto.hecho) ACH.tuto.hecho(id); } catch (e) { /* sin pistas */ } }   // ya pasó: que no salga tarde
  function opt(k) { try { return ACH.opciones ? ACH.opciones.get(k) : undefined; } catch (e) { return undefined; } }
  function mode() { var m = opt('sustos'); return m === 'off' || m === 'suave' ? m : 'normal'; }
  // los golpes pesados arrancan brazos y cabezas solo si el jugador lo pide (SUSTOS: CRUDO). La gente está despierta, no muerta: de fábrica el brazo queda dormido, colgando
  function crudo() { return opt('sustos') === 'crudo'; }
  function soft() { return mode() !== 'normal' || !!opt('calma'); }
  function nt() { return (ACH.noche && ACH.noche.t) || 0; }
  function shake(a, d) { try { if (ACH.fx && ACH.fx.shake) ACH.fx.shake(a, d); } catch (e) { /* nada */ } }
  function endless() { try { return !!(ACH.tocada && ACH.tocada.on && ACH.tocada.on()); } catch (e) { return false; } }
  function dlg() { return !!(ACH.dialogo && ACH.dialogo.active && ACH.dialogo.active()); }
  function fp() { return !!(ACH.primera && ACH.primera.active && ACH.primera.active()); }
  function inArena(p) { var A = ACH.world && ACH.world.arena; return !!(A && A.x0 !== undefined && p.x > A.x0 - 40 && p.x < A.x1 + 40 && p.y > A.y0 - 40 && p.y < A.y1 + 40); }
  function lookAng(p) { if (fp()) return ACH.primera.S.yaw; try { return ACH.ent.facingAng(p); } catch (e) { return 0; } }
  function los(a, b) { try { return ACH.world.los(a.x, a.y - 6, b.x, b.y - 6); } catch (e) { return true; } }
  function free(x, y, r) { var W = ACH.world; return x > 24 && y > 24 && x < W.W - 24 && y < W.H - 24 && !W.collideCircle(x, y, r || 7); }
  var WALK = /^(caminante|cobrador|escolar|senoraOlla|senoraBalde|(br|jm|pl|gn|ln|si)_\w+|cv_(corredor|pareja|turista|surfista|seguridad|barista))$/;   // los de cada distrito también agarran y vuelven
  function walker(z) { return !!z && !z.lucho && !z.gbMancha && !z.social && !z.soc && !z.boss && !z.jefe && !z.presi && WALK.test(z.type) && (!z.loco || z.loco === 'camina'); }
  // un punto libre a la distancia d y ángulo a (se abre en abanico hasta encontrar sitio con vista a Alexander)
  function spot(p, a, d, needLos) {
    for (var i = 0; i < 14; i++) {
      var t = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.22, x = p.x + Math.cos(t) * d, y = p.y + Math.sin(t) * d;
      if (free(x, y) && (!needLos || los({ x: x, y: y }, p))) return { x: x, y: y, a: t };
    }
    return null;
  }

  /* =============== 1. AGARRE =============== */
  function tryGrab(G, z, d) {
    var p = G.player, g = P.grab;
    if (!P.on || (ACH.coche && (ACH.coche.on() || ACH.coche.swimming())) || S.grab || S.hide || S.grabCD > 0 || !walker(z) || z.macizo || z.manco || calm() || p.guard > 0 || p.guardT > 0 || p.dashT > 0 || p.mercyT > 0 || (p.z || 0) > 2 || p.held || G.safeT > 0 || p.stunT > 0 || p.hp <= 0) return false;
    if (G.time < 25 || Math.random() > g.day + (g.night - g.day) * nt()) return false;
    startGrab(G, z, d); return true;
  }
  function startGrab(G, z, d) {
    var p = G.player;
    S.grab = { z: z, t: 0, m: 0.12, tick: 0.35, dmg: (d && d.dmg) || 10, a: Math.atan2(z.y - p.y, z.x - p.x), n: 0, shake: 0 };
    z.agarra = true; z.state = 'atacar'; z.tell = 0; z.lungeT = 0; p.atkT = -1; p.moving = false; p.agacha = false;
    S.stress = 1; sfx('terror.agarre', { x: z.x, y: z.y, soft: soft() }); if (!soft()) G.hitstop = 0.05;
  }
  function endGrab(G, how) {
    var g = S.grab, p = G.player, z; if (!g) return; z = g.z; S.grab = null; S.eSorda = P.grab.sorda; if (ACH.input && ACH.input.consume) ACH.input.consume('KeyE'); S.grabCD = P.grab.cd * (how === 'win' ? 1 : 1.4); z.agarra = false;
    p.mercyT = Math.max(p.mercyT || 0, 0.9);
    if (z.state !== 'muerto') {
      var nx = Math.cos(g.a), ny = Math.sin(g.a);
      if (how === 'win') {
        ACH.ent.hitZombie(G, z, nx, ny, { dmg: 0.5, knock: 34, src: 'fist', noCounter: true, stun: 0.9 });
        if (ACH.fx && ACH.fx.text) ACH.fx.text(z.x, z.y - 34, '¡ZAFASTE!', '#ffe500');
        sfx('terror.zafar', { x: p.x, y: p.y }); if (G.stats) G.stats.zafadas = (G.stats.zafadas || 0) + 1;
        shake(2, 0.2);
      } else { z.state = 'golpeado'; z.stunT = 0.5; z.atkCD = 1.2; z.kbx = nx * 90; z.kby = ny * 90; }
    }
  }
  function grabStep(G, dt) {   // true: Alexander está sujeto (no camina ni golpea)
    var g = S.grab, p = G.player, z = g && g.z, I = ACH.input, K = P.grab; if (!g) return false;
    if (p.hp <= 0 || z.state === 'muerto' || G.zombies.indexOf(z) < 0) { endGrab(G, 'cut'); return false; }
    g.t += dt; g.shake = Math.max(0, g.shake - dt * 5);
    var press = g.e || I.pressed('KeyE') || I.pressed('Space') || I.mouse.clicked, held = I.down('KeyE') || I.down('Space'); g.e = 0; if (I.consume) I.consume('KeyE');   // es del forcejeo: si seguía de largo, abría la puerta de al lado
    if (press) { g.m += K.press * (soft() ? 1.35 : 1); g.n++; g.shake = 1; sfx('terror.forcejeo', { x: p.x, y: p.y }); }
    g.m += ((held ? K.hold : 0) - K.decay) * dt; g.m = clamp(g.m, 0, 1);
    // cara a cara: el zombie queda pegado, justo delante
    var want = fp() ? 8.5 : 9, tx = p.x + Math.cos(g.a) * want, ty = p.y + Math.sin(g.a) * want;
    if (free(tx, ty, 3)) { z.x += (tx - z.x) * Math.min(1, dt * 12); z.y += (ty - z.y) * Math.min(1, dt * 12); }
    if (fp()) { var Y = ACH.primera.S; Y.yaw += wrapA(g.a - Y.yaw) * Math.min(1, dt * 11); Y.pitch += (34 - Y.pitch) * Math.min(1, dt * 9); }
    p.faceAng = g.a; p.dir = Math.abs(Math.cos(g.a)) > Math.abs(Math.sin(g.a)) ? (Math.cos(g.a) > 0 ? 'right' : 'left') : (Math.sin(g.a) > 0 ? 'down' : 'up');
    z.flip = p.x < z.x; z.moving = false; z.animT += dt;
    p.mercyT = 0;
    g.tick -= dt;
    if (g.tick <= 0) { g.tick = K.tick; ACH.ent.hurtPlayer(G, Math.max(1.5, g.dmg * K.dmg), { src: 'grab', from: { x: z.x, y: z.y } }); sfx('zombie.bite', { x: z.x, y: z.y, type: z.type }); }
    p.mercyT = Math.max(p.mercyT || 0, 0.2);   // los demás esperan
    if (S.grab !== g) return true;
    if (g.m >= 1) endGrab(G, 'win');
    else if (g.t >= K.max) { p.mercyT = 0; ACH.ent.hurtPlayer(G, g.dmg * K.end, { src: 'grab', from: { x: z.x, y: z.y } }); endGrab(G, 'lose'); }
    return true;
  }

  /* =============== 2. LOS QUE VUELVEN =============== */
  function onKill(G, z, opts) {   // entities.js, al morir
    if (!P.on || endless() || !walker(z) || z.deuda || z.vuelto || z.burnT > 0 || z.macizo) return;
    var src = (opts && opts.src) || '', hard = src === 'fire' || src === 'molotov' || (opts && opts.dmg >= 3) || (opts && opts.from);
    var ch = P.rise.day + (P.rise.night - P.rise.day) * nt(); if (G.time < 60) ch = 0;
    if (hard) ch *= 0.25; if (mode() === 'off') ch *= 0.5;
    if (Math.random() < ch) { z.vuelve = rand(P.rise.t[0], P.rise.t[1]); tip('ter.remata', 'Algunos se vuelven a parar: remátalos en el piso', 'Space'); }
  }
  // LOS CORTES: un golpe pesado arranca un antebrazo (el manco ya no agarra y pega menos) o, al rematarlo, la cabeza (ese no vuelve). modelos3d.js los dibuja
  function onHit(G, z, nx, ny, opts, dmg, dead) {
    if (!P.on || mode() !== 'normal' || !walker(z) || endless() || (opts && opts.from && !/stone|carretilla/.test(opts.src || ''))) return;
    var src = (opts && opts.src) || '', w = src === 'fist' || src === 'stone' ? 0 : /machete|katana|comba|hacha|fierro|bate|palo/.test(src) ? 0.16 : 0.05; w = Math.min(0.42, w + Math.max(0, dmg - 1) * 0.16) * P.cut; if (w <= 0) return;
    if (!crudo()) {
      if (dead || z.manco || Math.random() >= w) return; z.manco = true; z.brazoMal = Math.random() < 0.5 ? 7 : 8; sfx('hit', { x: z.x, y: z.y, type: z.type }); if (ACH.fx && ACH.fx.text) ACH.fx.text(z.x, z.y - 34, '¡BRAZO DORMIDO!', '#a8c8ff'); if (G.stats) G.stats.cortes = (G.stats.cortes || 0) + 1;
      tip('ter.manco', 'Un golpe pesado les duerme el brazo: así ya no te agarran', ''); return;
    }
    z.cortes = z.cortes || []; var b = 0;
    if (dead) { if (Math.random() < w * 1.1) { b = 2; z.vuelve = 0; z.vuelto = true; } }
    else if (!z.manco && Math.random() < w) { b = Math.random() < 0.5 ? 7 : 8; z.manco = true; }
    if (!b) return; z.cortes.push({ b: b, nx: nx, ny: ny, r: Math.random() * 6.28 }); sfx('terror.corte', { x: z.x, y: z.y });
    if (ACH.fx && ACH.fx.text) ACH.fx.text(z.x, z.y - 34, b === 2 ? '¡SIN CABEZA!' : '¡MANCO!', '#ff4a3a'); if (G.stats) G.stats.cortes = (G.stats.cortes || 0) + 1;
    tip('ter.manco', 'Los golpes pesados arrancan brazos: un manco ya no te agarra', '');
  }
  function layDown(G) {   // al empezar el nivel: algunos ya están tirados en la calle
    var n = 0, p = G.player; S.lied = true; if (endless() || mode() === 'off') return;
    G.zombies.forEach(function (z) {
      if (n >= P.rise.lieMax || !walker(z) || z.macizo || z.sling || Math.random() > P.rise.lie * (1 + nt()) || Math.hypot(z.x - p.x, z.y - p.y) < 130) return;
      z.state = 'muerto'; z.deadT = 1; z.tendido = true; z.stunT = 0; z.kbx = z.kby = 0; n++;
    });
  }
  function deadStep(G, z, dt) {   // true: el cuerpo no envejece (espera)
    if (!P.on) return false; if (z.queda && z.deadT >= 8) { z.deadT = 8; z.yace = (z.yace || 0) + dt; }   // los cuerpos no se esfuman: los más cercanos se quedan
    if (!z.tendido && !(z.vuelve > 0)) return false;
    var p = G.player, d = Math.hypot(z.x - p.x, z.y - p.y);
    if (z.tendido) {
      z.deadT = 1;
      if (G.state !== 'playing' || p.hp <= 0) return true;
      if (d < 46 && !z.paso) { z.paso = true; if (Math.random() < 0.5) sfx('terror.cuerpo', { x: z.x, y: z.y }); }
      var back = Math.abs(wrapA(Math.atan2(z.y - p.y, z.x - p.x) - lookAng(p))) > 1.5;
      if (d < P.rise.near || (z.paso && back && d > 26 && d < 90)) rise(G, z);   // te agarra al pasar, o se para cuando le das la espalda
      return true;
    }
    if (z.stunT > 0) return false;
    z.deadT = Math.min(z.deadT + dt, 6); z.vuelve -= dt;
    if (z.vuelve < 1.1 && !z.cruje) { z.cruje = true; sfx('terror.cuerpo', { x: z.x, y: z.y }); }
    if (z.vuelve <= 0) { z.vuelve = 0; if (d < 420 && G.state === 'playing') rise(G, z); else return false; }
    return true;
  }
  // sin piernas también muerde: baja al suelo y se arrastra (el «gusano» de zombies.js), con la misma ropa y la misma cara
  function crawl(z) {
    var V = ACH.zvar, sk = z.skin, h = z.height, o = z.outfit; if (!V || !V.setLoco) return false;
    V.setLoco(z, 'gusano', Math.random); if (z.loco !== 'gusano') { z.skin = sk; return false; }
    z.skinBajo = sk && z.skin === sk.replace(/^camina_/, 'gusano_') ? z.skin : null; z.skin = sk; z.height = h; z.outfit = o; z.lisiado = true; return true;
  }
  function rise(G, z, forceCrawl) {
    if (z.cortes && z.cortes.some(function (c) { return c.b === 2; })) { z.vuelve = 0; z.tendido = false; return; }   // sin cabeza no vuelve nadie
    var d = ACH.ent.ZT[z.type] || {}; if (!z.tendido) { G.fans = Math.max(0, G.fans - 1); }
    z.vuelto = true; z.tendido = false; z.vuelve = 0; z.hp = Math.max(1, (z.hpMax || d.hp || 2) * P.rise.hp); z.state = 'golpeado'; z.stunT = z.alza = z.alzaM = P.rise.up; z.kbx = z.kby = 0; z.rk = null; z.deadT = 0; z.burnT = 0;
    z.lostT = 0; z.lastX = G.player.x; z.lastY = G.player.y; z._ave = 0;
    if ((forceCrawl || Math.random() < P.rise.crawl) && crawl(z)) { z.alza = 0; z.stunT = 0.7; }
    sfx('terror.levanta', { x: z.x, y: z.y }); S.stress = Math.min(1, S.stress + 0.3);
  }
  function finish(G, z) {
    z.tendido = false; z.vuelve = 0; z.vuelto = true; z.deadT = Math.max(1, Math.min(z.deadT, 4));
    if (ACH.fx && ACH.fx.text) ACH.fx.text(z.x, z.y - 14, '¡REMATADO!', '#ff4a3a'); sfx('hit', { x: z.x, y: z.y, type: z.type, killed: true });
    if (G.stats) G.stats.rematados = (G.stats.rematados || 0) + 1;
  }
  function onSwing(G, x, y, ang, range, arc) {   // golpes al piso y a la Tapada. Devuelve cuántos dio
    if (!P.on) return 0; var n = 0;
    G.zombies.forEach(function (z) {
      if (z.state !== 'muerto' || !(z.tendido || z.vuelve > 0) || z.deadT < 0.4) return;
      var d = Math.hypot(z.x - x, z.y - y); if (d > range + 6 || (d > 6 && Math.abs(wrapA(Math.atan2(z.y - y, z.x - x) - ang)) > arc / 2 + 0.25)) return;
      finish(G, z); n++;
    });
    var T = S.tap; if (T && T.st === 'on' && Math.hypot(T.x - x, T.y - y) < range + 8 && Math.abs(wrapA(Math.atan2(T.y - y, T.x - x) - ang)) < arc / 2 + 0.3) { tapGone(G, true); n++; }
    return n;
  }
  function zUpdate(G, z, dt) {   // true: terror.js manda este paso
    if (z.agarra) { if (!S.grab || S.grab.z !== z) { z.agarra = false; return false; } return true; }
    if (S.still && quiet(G, z, dt)) return true;
    if (ACH.animitas && ACH.animitas.zStep(G, z, dt)) return true;
    if (z.alza > 0) { z.alza -= dt; if (z.state !== 'golpeado') { z.alza = 0; return false; } if (z.alza <= 0) { z.alza = 0; sfx('zombie.alert', { x: z.x, y: z.y, type: z.type }); } return false; }
    if (G.state === 'dead' && walker(z)) {   // te comen: los más cercanos se agachan sobre Alexander
      var p = G.player, dx = p.x - z.x, dy = p.y - z.y, d = Math.hypot(dx, dy); if (d > 90) return false;
      if (S.killT !== G.time) { S.killT = G.time; S.kill = null; S.killD = 1e9; } if (d < S.killD) { S.killD = d; S.kill = z; if (fp()) ACH.primera.S.yaw += wrapA(Math.atan2(-dy, -dx) - ACH.primera.S.yaw) * Math.min(1, dt * 4); }   // la cabeza cae mirando al que te come
      var cr = fp() ? 23 : 17; z.come = d < cr; z.moving = !z.come; z.dx = z.dy = 0; if (fp() && d < 20) ACH.world.moveCircle(z, -dx / (d || 1) * 30 * dt, -dy / (d || 1) * 30 * dt, 5); else if (!z.come) ACH.world.moveCircle(z, dx / d * 34 * dt, dy / d * 34 * dt, 5); z.flip = dx < 0; z.animT += z.come ? 0 : dt * 0.2; return true;
    }
    z.come = false; return false;
  }

  /* =============== 3. LA TAPADA =============== */
  var TAPLOOK = { H: 32, thin: 1, fem: 1, skin: '#8b8f86', hair: { s: 'calvo', c: '#0a090b' }, top: '#141218', bot: '#141218', slv: 'long', skirt: { c: '#2a2430', len: 2.72 }, hat: { k: 'manto', c: '#2b2733' }, eyes: 'blind', mouth: 'closed', rot: 1 };
  var TAPCARA = {}; for (var tk in TAPLOOK) TAPCARA[tk] = TAPLOOK[tk]; TAPCARA.hat = { k: 'mantoAbierto', c: '#2b2733' }; TAPCARA.mouth = 'wide'; TAPCARA.skin = '#b9b6a6'; TAPCARA.hair = { s: 'largo', c: '#0a090b' };   // cuando te alcanza, abre el manto
  var TAPPIES = {}; for (tk in TAPLOOK) TAPPIES[tk] = TAPLOOK[tk]; TAPPIES.skirt = { c: '#2a2430', len: 2.28 }; TAPPIES.skin = '#a9ab9e';   // la que pasa: la saya más corta, para que desde el piso se le vean los pies
  function tapOk(G) { return P.on && mode() !== 'off' && !endless() && nt() > 0.55 && G.state === 'playing' && !dlg() && !inArena(G.player) && !calm(); }
  function tapSeen(G, T, wide) {
    var p = G.player, d = Math.hypot(T.x - p.x, T.y - p.y), da = Math.abs(wrapA(Math.atan2(T.y - p.y, T.x - p.x) - lookAng(p)));
    return d < 460 && da < P.tap.fov * (fp() ? 1 : 1.5) + (wide ? 0.25 : 0) && los(T, p);
  }
  function tapSpawn(G, d) {
    var p = G.player, a = lookAng(p) + Math.PI + rand(-0.9, 0.9), s = spot(p, a, d || rand(P.tap.d0[0], P.tap.d0[1]), true); if (!s) return false;
    S.tap = { x: s.x, y: s.y, st: 'on', t: 0, hop: 1.6, burn: 0, stare: 0, a: 1, yaw: Math.atan2(p.y - s.y, p.x - s.x), saw: false, wh: 0 }; S.tapN++;
    sfx('terror.tacones', { x: s.x, y: s.y, n: 4 }); return true;
  }
  function tapGone(G, hurt) {
    var T = S.tap; if (!T || T.st !== 'on') return; T.st = 'off'; T.t = 0; tipOk('ter.tapada'); S.tapCD = rand(P.tap.again[0], P.tap.again[1]) * (soft() ? 1.6 : 1);
    sfx(hurt ? 'terror.tapaGrito' : 'terror.susurro', { x: T.x, y: T.y, soft: soft() });
    if (hurt) { if (G.stats) G.stats.tapadas = (G.stats.tapadas || 0) + 1; if (ACH.objetivo && ACH.objetivo.diario) ACH.objetivo.diario('tapada', 'La Tapada', 'No camina cuando la miro. La luz en la cara la deshace, pero vuelve.'); }
  }
  function tapStep(G, dt) {
    var T = S.tap, p = G.player;
    if (!T) { if (!tapOk(G)) return; if (S.tapCD <= 0 && !S.tapN) S.tapCD = rand(P.tap.wait[0], P.tap.wait[1]); S.tapCD -= dt; if (S.tapCD <= 0 && S.stress < 0.6 && !tapSpawn(G)) S.tapCD = 4; return; }
    T.t += dt;
    if (T.st === 'off') { T.a = Math.max(0, 1 - T.t / 0.8); if (T.a <= 0) S.tap = null; return; }
    if (calm() && T.st === 'on') { tapGone(G); return; }   // la vela la espanta
    if (!tapOk(G)) { S.tapCD = 20; S.tap = null; return; }
    var d = Math.hypot(T.x - p.x, T.y - p.y), seen = tapSeen(G, T);
    T.yaw = Math.atan2(p.y - T.y, p.x - T.x); T.d = d; T.see = seen;
    if (seen) {
      if (!T.saw) { T.saw = true; sfx('terror.sting', { x: p.x, y: p.y, k: clamp(1.2 - d / 260, 0.25, 1), soft: soft() }); tip('ter.tapada', 'No le quites los ojos… alúmbrala', ACH.touch && ACH.touch.on ? '' : 'KeyU'); }
      T.stare += dt; T.hop = Math.max(T.hop, 0.75);
      var lit = d < P.tap.lit && ((ACH.equipo && ACH.equipo.luzOn && ACH.equipo.luzOn()) ? 1 : d < 70 ? 0.45 : 0);
      T.burn = clamp(T.burn + (lit ? lit : -0.3) * dt, 0, 9); T.shiver = lit ? T.burn / P.tap.burn : 0;
      if (T.burn >= P.tap.burn) { tapGone(G, true); return; }
      if (T.stare > P.tap.stare) { T.stare = 0; S.fl = 0; S.flT = 0.5; var b = spot(p, lookAng(p) + Math.PI, Math.max(60, d * 0.8), true); if (b) { T.x = b.x; T.y = b.y; T.saw = false; } else tapGone(G); }
      return;
    }
    S.humT -= dt; if (S.humT <= 0 && d > 45 && d < 300) { S.humT = rand(6.5, 10); sfx('terror.tarareo', { x: T.x, y: T.y, n: T.hn = (T.hn || 0) + 1 }); }
    T.burn = Math.max(0, T.burn - dt); T.shiver = 0; T.saw = T.saw && d < 60; T.stare = Math.max(0, T.stare - dt); T.hop -= dt;
    if (d > 420) { S.tap = null; S.tapCD = 15; return; }
    if (T.hop <= 0) {   // un salto por cada rato sin mirarla
      T.hop = P.tap.hop * (soft() ? 1.5 : 1) * rand(0.8, 1.25);
      var nd = Math.max(13, d * P.tap.k), s = spot(p, Math.atan2(T.y - p.y, T.x - p.x), nd, true);
      if (s) { var was = { x: T.x, y: T.y }; T.x = s.x; T.y = s.y; if (tapSeen(G, T, true) && nd > P.tap.reach) { T.x = was.x; T.y = was.y; } else sfx('terror.tacones', { x: s.x, y: s.y, n: 2 }); }
      if (nd < P.tap.reach && s && !S.grab && !S.hide) tapHit(G);
    }
  }
  function tapHit(G) {   // te alcanzó: la cara encima, frío, y se va
    var T = S.tap, p = G.player; S.jump = 1.15; S.jumpA = Math.atan2(T.y - p.y, T.x - p.x); T.st = 'hit'; T.t = 0; T.x = p.x + Math.cos(S.jumpA) * 9; T.y = p.y + Math.sin(S.jumpA) * 9;
    p.atkT = -1; sfx('terror.susto', { x: p.x, y: p.y, soft: soft() }); S.stress = 1; S.fl = 0; S.flT = 0.25;
  }
  function jumpStep(G, dt) {
    if (!(S.jump > 0)) return false; var T = S.tap, p = G.player, was = S.jump; S.jump -= dt;
    if (fp()) { var Y = ACH.primera.S; Y.yaw += wrapA(S.jumpA - Y.yaw) * Math.min(1, dt * 16); Y.pitch += (8 - Y.pitch) * Math.min(1, dt * 12); }
    if (T) T.yaw = S.jumpA + Math.PI;
    if (was > 0.55 && S.jump <= 0.55) { p.stamina *= 0.35; ACH.ent.hurtPlayer(G, P.tap.dmg * (soft() ? 0.6 : 1), { src: 'tapada', ignoreAir: true, from: { x: p.x + Math.cos(S.jumpA) * 12, y: p.y + Math.sin(S.jumpA) * 12 } }); }
    if (S.jump <= 0) { S.jump = 0; if (T) { T.st = 'on'; tapGone(G); } }
    return true;
  }

  /* =============== 4. EL DIRECTOR =============== */
  function heat(G) {
    var p = G.player, s = 0, i, z, d;
    for (i = 0; i < G.zombies.length; i++) { z = G.zombies[i]; if (z.social || (z.state !== 'perseguir' && z.state !== 'atacar')) continue; d = Math.hypot(z.x - p.x, z.y - p.y); if (d < 190) s += 0.20 * (1.15 - d / 190); }
    S.chase = s; s = Math.min(0.6, s) + 0.13 * nt() + (p.hp < 35 ? 0.35 * (1 - p.hp / 35) + 0.1 : 0);
    var T = S.tap; if (T && T.st !== 'off' && T.d < 260) s += (T.see ? 0.55 : 0.30) * (1.2 - T.d / 260);
    if (S.grab || S.jump > 0) s = 1; else if (calm()) return 0; if (S.hide) s += 0.15; if (S.dark > 0.3) s += 0.15;
    return clamp(s, 0, 1);
  }
  var SCARES = {
    pasos: function (G) { var p = G.player; S.steps = { n: 0, t: 0, a: lookAng(p) + Math.PI + rand(-0.4, 0.4), d: 95 }; return true; },
    susurro: function (G) { var p = G.player, a = lookAng(p) + (Math.random() < 0.5 ? 1 : -1) * 1.9; sfx('terror.susurro', { x: p.x + Math.cos(a) * 26, y: p.y + Math.sin(a) * 26 }); return true; },
    apagon: function (G) { if (nt() < 0.5) return false; S.darkT = rand(5, 8); sfx('terror.apagon', { x: G.player.x, y: G.player.y }); return true; },
    silueta: function (G) {
      var p = G.player, s = spot(p, lookAng(p) + rand(-0.35, 0.35), rand(150, 210), true); if (!s) return false;
      S.sil = { x: s.x, y: s.y, t: 0, see: 0, k: Math.random() < 0.5 && nt() > 0.5 ? 'tapada' : 'quieto', a: 1 }; return true;
    },
    portazo: function (G) { var p = G.player, a = Math.random() * 6.28; sfx('terror.portazo', { x: p.x + Math.cos(a) * 70, y: p.y + Math.sin(a) * 70, soft: soft() }); if (!soft()) shake(1.4, 0.25); return true; },
    grito: function (G) { var p = G.player, a = Math.random() * 6.28; sfx('terror.grito', { x: p.x + Math.cos(a) * 210, y: p.y + Math.sin(a) * 210 }); return true; },
    aves: function (G) { var p = G.player; sfx('birds.fly', { x: p.x, y: p.y }); sfx('terror.graznido', { x: p.x + rand(-60, 60), y: p.y - 40 }); return true; },
    // LA QUIETUD: todos los muertos a la vista se detienen a la vez y voltean a mirarte. Sin música. Tres segundos. Después… depende
    quietud: function (G) {
      var p = G.player, n = 0; G.zombies.forEach(function (z) { if (walker(z) && z.state !== 'muerto' && Math.hypot(z.x - p.x, z.y - p.y) < 270 && los(z, p)) n++; }); if (n < 3) return false;
      S.still = { t: 0, dur: rand(3, 4.2), rush: nt() > 0.5 && !soft() && Math.random() < 0.55 }; sfx('terror.quietud', { x: p.x, y: p.y }); return true;
    },
    // un celular que suena: en el bolsillo de un muerto, si hay uno cerca. Se corta cuando te acercas… y te contestan al oído
    celular: function (G) {
      var p = G.player, b = null, bd = 260; G.zombies.forEach(function (z) { if (z.state !== 'muerto') return; var d = Math.hypot(z.x - p.x, z.y - p.y); if (d > 50 && d < bd) { bd = d; b = z; } });
      if (!b) b = spot(p, Math.random() * 6.28, rand(90, 140), false); if (!b) return false; S.tel = { x: b.x, y: b.y, t: 0, n: 0 }; return true;
    },
    // alguien cruza corriendo delante, y ya no está
    cruza: function (G) {
      var p = G.player, a = lookAng(p) + rand(-0.6, 0.6), d = rand(80, 150), sd = Math.random() < 0.5 ? 1 : -1, x = p.x + Math.cos(a) * d - Math.sin(a) * 90 * sd, y = p.y + Math.sin(a) * d + Math.cos(a) * 90 * sd;
      if (!los({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d }, p) || !free(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d)) return false;
      S.sil = { x: x, y: y, t: 0, see: 0, k: 'corre', a: 0, vx: Math.sin(a) * 175 * sd, vy: -Math.cos(a) * 175 * sd }; return true;
    },
    // los muertos que dejaste atrás: cuando te volteas, todos tienen la cara hacia ti (solo se mueven si no los ves)
    miran: function (G) {
      var p = G.player, a = lookAng(p), n = 0; if (!(ACH.primera && ACH.primera.active && ACH.primera.active())) return false;
      G.zombies.forEach(function (z) { var d = Math.hypot(z.x - p.x, z.y - p.y); if (z.state !== 'muerto' || z.deadT < 1.5 || z.gira || z.cortes || d < 34 || d > 190 || Math.abs(wrapA(Math.atan2(z.y - p.y, z.x - p.x) - a)) < 1.15) return; z.gira = 1; z.gx = p.x; z.gy = p.y; n++; });
      if (n) S.miran = { t: 0, v: false }; return n > 0;
    },
    // una canción de cuna, detrás. Se calla si volteas
    tarareo: function (G) { S.hum = { n: 0, t: 0, a: lookAng(G.player) + Math.PI + rand(-0.6, 0.6), d: 110 }; return true; },
    parpadeo: function () { if (!(ACH.equipo && ACH.equipo.luzOn && ACH.equipo.luzOn())) return false; S.flT = 1.6; return true; }
  };
  function scare(G, id) {
    if (id) return SCARES[id] ? SCARES[id](G) : false;
    var ks = Object.keys(SCARES).filter(function (k) { return !S.seen[k]; }), n = 0; if (ks.length < 3) { S.seen = {}; if (S.last) S.seen[S.last] = 1; ks = Object.keys(SCARES).filter(function (k) { return k !== S.last; }); }
    while (ks.length && n++ < 8) { var k = ks.splice(Math.floor(Math.random() * ks.length), 1)[0]; if (SCARES[k](G)) { S.seen[k] = 1; S.last = k; S.scares++; return k; } }
    return false;
  }
  function quiet(G, z, dt) {   // la quietud: este se queda parado, de cara a Alexander
    var p = G.player; if (!walker(z) || z.state === 'muerto' || Math.hypot(z.x - p.x, z.y - p.y) > 300) return false;
    if (z.state === 'golpeado') { if (z.mira) S.still.roto = true; return false; }
    z.mira = true; z.moving = false; z.tell = 0; z.flip = p.x < z.x; return true;
  }
  function wait() { var r = nt() > 0.5 ? P.dir.night : P.dir.day; return rand(r[0], r[1]) * (mode() === 'suave' ? 1.9 : 1); }
  function director(G, dt) {
    var p = G.player, h = heat(G), k = h > S.stress ? P.dir.up : P.dir.down; S.stress += clamp(h - S.stress, -k * dt, k * dt);
    if (mode() !== 'off' && !endless() && !dlg()) {
      if (!S.next) S.next = wait() * 0.6;
      if (S.chase < 0.05 && !S.grab && !S.hide && !(S.jump > 0) && !inArena(p) && !calm()) S.next -= dt;   // solo cuenta la calma: el susto llega cuando te confías
      if (S.next <= 0) { S.next = scare(G) ? wait() : 6; }
    }
    // apagón: los postes caen en ola y vuelven parpadeando
    if (S.darkT > 0) { S.darkT -= dt; S.dark = Math.min(1, S.dark + dt * 2.4); if (S.darkT <= 0) sfx('terror.vuelve', { x: p.x, y: p.y }); } else S.dark = Math.max(0, S.dark - dt * 0.9);
    if (S.flT > 0) { S.flT -= dt; S.fl = soft() ? 0.35 : (Math.sin(S.t * 47) * Math.sin(S.t * 31) > 0.1 ? 1 : 0.06); if (S.flT <= 0) S.fl = 1; }
    var st = S.steps;
    if (st) {
      st.t -= dt; var back = Math.abs(wrapA(st.a - lookAng(p))) > 1.1;
      if (!back || st.n > 7) S.steps = null;   // te volteaste: no hay nadie
      else if (st.t <= 0) { st.t = 0.52 - st.n * 0.03; st.n++; st.d = Math.max(22, st.d - 11); sfx('terror.paso', { x: p.x + Math.cos(st.a) * st.d, y: p.y + Math.sin(st.a) * st.d, k: st.n / 8 }); }
    }
    var M = S.miran;
    if (M) {
      M.t += dt; var q = 0; G.zombies.forEach(function (z) {
        if (!z.gira) return; if (z.state !== 'muerto') { z.gira = 0; return; } q++; var ve = Math.abs(wrapA(Math.atan2(z.y - p.y, z.x - p.x) - lookAng(p))) < 1.1;
        if (!ve) { z.gx = p.x; z.gy = p.y; } else if (!M.v && los(z, p)) { M.v = true; sfx('terror.cuello', { x: z.x, y: z.y }); S.stress = Math.min(1, S.stress + 0.4); }
      }); if (!q || M.t > 60) { S.miran = null; G.zombies.forEach(function (z) { z.gira = 0; }); }
    }
    var H = S.hum;
    if (H) { H.t -= dt; if (H.t <= 0) { if (Math.abs(wrapA(H.a - lookAng(p))) < 1.1 || H.n > 3 || S.chase > 0.3) S.hum = null; else { H.t = 3.7; H.d = Math.max(26, H.d - 28); sfx('terror.tarareo', { x: p.x + Math.cos(H.a) * H.d, y: p.y + Math.sin(H.a) * H.d, n: H.n++ }); } } }
    var C = S.tel;
    if (C) {
      C.t -= dt; var cd = Math.hypot(C.x - p.x, C.y - p.y);
      if (C.fin) { if (C.t <= 0) { var ca = lookAng(p) + Math.PI + 0.7; sfx('terror.susurro', { x: p.x + Math.cos(ca) * 16, y: p.y + Math.sin(ca) * 16 }); S.stress = Math.min(1, S.stress + 0.35); S.tel = null; } }
      else if (cd < 34) { C.fin = true; C.t = 1.3; sfx('terror.contesta', { x: C.x, y: C.y }); }
      else if (C.t <= 0) { if (C.n++ > 7 || cd > 420) S.tel = null; else { C.t = 2.9; sfx('terror.celular', { x: C.x, y: C.y }); } }
    }
    var Z = S.still;
    if (Z) {
      Z.t += dt; S.stress = Math.max(S.stress, Math.min(0.75, Z.t * 0.4));
      if (Z.t > Z.dur || Z.roto) {
        S.still = null; var go = Z.rush || Z.roto; if (go) sfx('terror.sting', { x: p.x, y: p.y, k: 0.8, soft: soft() });
        G.zombies.forEach(function (z) { if (!z.mira) return; z.mira = false; if (go && z.state !== 'muerto' && Math.hypot(z.x - p.x, z.y - p.y) < 230) { z.state = 'perseguir'; z.lostT = 0; z.lastX = p.x; z.lastY = p.y; } });
      }
    }
    var L = S.sil;
    if (L && L.k === 'corre') { L.t += dt; L.x += L.vx * dt; L.y += L.vy * dt; L.a = clamp(Math.min(L.t * 7, (1.05 - L.t) * 7), 0, 1); L.st = (L.st || 0) - dt; if (L.st <= 0) { L.st = 0.21; sfx('terror.paso', { x: L.x, y: L.y, k: 0.8 }); } if (L.t > 1.05) { S.sil = null; S.stress = Math.min(1, S.stress + 0.2); } }
    else if (L) {
      L.t += dt; var see = Math.abs(wrapA(Math.atan2(L.y - p.y, L.x - p.x) - lookAng(p))) < 0.6 && los(L, p); if (see) L.see += dt;
      if (!L.go && (L.see > 2.2 || L.t > 16 || Math.hypot(L.x - p.x, L.y - p.y) < 95)) { L.go = true; if (L.see > 0.3) { sfx('terror.sting', { x: p.x, y: p.y, k: 0.35, soft: soft() }); S.fl = 0; S.flT = 0.3; } }
      if (L.go) { L.a -= dt * 3; if (L.a <= 0) S.sil = null; }
    }
    // el cuerpo de Alexander: corazón, respiración, y el zumbido grave
    var s = S.stress; S.beatT -= dt;
    if (s > 0.3 && S.beatT <= 0) { S.beatT = 60 / (66 + 82 * s); sfx('terror.latido', { x: p.x, y: p.y, k: clamp((s - 0.25) / 0.75, 0.1, 1) }); S.pulse = 1; }
    S.pulse = Math.max(0, (S.pulse || 0) - dt * 3.2);
    S.breathT -= dt; if (S.breathT <= 0 && (s > 0.5 || S.hide || p.stamina < 18) && !p.agacha) { S.breathT = 2.5 - 1.1 * s; sfx('terror.aliento', { x: p.x, y: p.y, k: S.hide ? 0.35 : s }); }
    S.droneT -= dt; if (S.droneT <= 0 && mode() !== 'off' && (s > 0.22 || nt() > 0.5) && G.state === 'playing') { S.droneT = 7; sfx('terror.zumbido', { x: p.x, y: p.y, k: clamp(0.25 + s * 0.75, 0, 1) }); }
  }

  /* =============== 7. LA NEGRURA =============== */
  // el sol se apaga un rato (noche.js pinta con el mayor entre su hora y negra()). No apura a los zombies: solo cambia lo que ves y quién sale.
  function realNight() { var N = ACH.noche; return !!(N && N.isNight && N.isNight()); }
  function negOk(G) { return P.on && mode() !== 'off' && !endless() && !realNight() && G.state === 'playing' && !inArena(G.player) && !(ACH.nivel && ACH.nivel.sinNegrura); }
  function negStart(G) {
    if (S.neg || realNight()) return false; var p = G.player, k = soft() ? 0.7 : 1; S.neg = { t: 0, dur: P.neg.dur * k, k: P.neg.k * (soft() ? 0.85 : 1), st: 'aviso' }; S.negN++;
    sfx('terror.sirena', { x: p.x, y: p.y, soft: soft() }); toast('EL CIELO SE APAGA…'); tip('ter.negrura', 'La Negrura pasa sola: prende la linterna o escóndete', 'KeyU'); S.stress = Math.max(S.stress, 0.4); return true;
  }
  function negStep(G, dt) {
    var N = S.neg, C = P.neg, p = G.player;
    if (!N) {
      S.negK = Math.max(0, S.negK - dt / C.down); if (!S.negT) S.negT = rand(C.first[0], C.first[1]) * (mode() === 'suave' ? 1.5 : 1);
      if (negOk(G) && !dlg() && S.chase < 0.3) { S.negT -= dt; if (S.negT <= 0 && !S.grab && !S.hide) { S.negT = rand(C.again[0], C.again[1]) * (mode() === 'suave' ? 1.5 : 1); negStart(G); } }
      return;
    }
    if (dlg()) return; N.t += dt; var was = N.st;
    N.st = N.t < C.warn ? 'aviso' : N.t < C.warn + N.dur ? 'negra' : 'fin';
    if (N.st === 'negra') { S.negK = Math.min(N.k, S.negK + dt / C.up); if (was === 'aviso') { S.darkT = N.dur * 0.75; sfx('terror.apagon', { x: p.x, y: p.y }); S.tapN = Math.max(1, S.tapN); S.tapCD = rand(5, 9); S.next = Math.min(S.next || 9, rand(9, 15)); } }
    if (N.st === 'negra' && !negOk(G) && G.state === 'playing') N.t = C.warn + N.dur;   // llegó la noche de verdad, o empezó un jefe
    if (N.st === 'fin') {
      if (S.tap && S.tap.st === 'on') tapGone(G); S.neg = null; tipOk('ter.negrura'); if (p.hp > 0 && was === 'negra') { sfx('terror.vuelve', { x: p.x, y: p.y }); toast('VOLVIÓ LA LUZ'); if (G.stats) G.stats.negruras = (G.stats.negruras || 0) + 1; try { if (ACH.hab && ACH.hab.addXP) ACH.hab.addXP(C.xp, false); } catch (e) { /* sin XP */ } }
    }
  }
  // el silencio: la música se aleja cuando algo te ronda. Con jefe o en plena persecución de día, suena entera
  function hush(G, dt) {
    S.hushT = (S.hushT || 0) - dt; if (S.hushT > 0) return; S.hushT = 0.2; var k = 0, T = S.tap;
    if (mode() !== 'off' && !inArena(G.player)) {
      if (calm()) k = 0.9; else if (S.neg || S.still) k = 1; else if (S.grab || S.jump > 0) k = 0.9; else if (T && T.st === 'on') k = clamp(1.25 - (T.d || 200) / 320, 0.45, 1); else if (S.hide) k = 0.8; else if (S.sil || S.steps || S.hum || S.tel || S.dark > 0.2) k = 0.7; else if (S.chase < 0.1) k = 0.3 * nt();
      if (soft()) k *= 0.7;
    }
    if (ACH.audio && ACH.audio.fearMusic) ACH.audio.fearMusic(k);
    // la partitura (partitura.js) entra por el hueco que deja la música: calma en la animita, caza si te tienen o la Tapada está encima, caja si algo ronda.
    // Durante el silencio de «Quietos» no suena nada: ese vacío es el susto
    var E = ACH.audio && ACH.audio.partitura, m = ''; if (!E) return;
    if (mode() !== 'off' && G.state === 'playing' && !dlg() && !inArena(G.player)) { if (calm()) m = 'calma'; else if (S.still) m = ''; else if (S.grab || T && T.st === 'on' && (T.d || 200) < 95 || S.neg && S.chase > 0.45) m = 'caza'; else if (k >= 0.44 || nt() > 0.6 && S.stress > 0.12 && S.chase < 0.3) m = 'caja'; }
    E.paso({ modo: m, s: S.stress, vol: soft() ? 0.6 : 1 });
  }
  function negra() { return S.negK; }

  /* =============== 5. ESCONDERSE =============== */
  function carNear(p) {
    var H = ACH.inter && ACH.inter.hideSpots ? ACH.inter.hideSpots() : [], b = null, bd = P.hide.r * P.hide.r;
    for (var i = 0; i < H.length; i++) { var h = H[i]; if (h.kind !== 'car' || !h.pr ) continue; var fw = (h.pr.fw || 40) / 2, dx = Math.max(0, Math.abs(p.x - h.ax) - fw), dy = p.y - h.pr.y + 4, q = dx * dx + dy * dy; if (q < bd) { bd = q; b = h; } }
    return b;
  }
  function enterHide(G, h) {
    var p = G.player, saw = false;
    G.zombies.forEach(function (z) { if ((z.state === 'perseguir' || z.state === 'atacar') && Math.hypot(z.x - p.x, z.y - p.y) < P.hide.seen) saw = true; });
    S.hide = { h: h, x0: p.x, y0: p.y, x: clamp(p.x, h.ax - (h.pr.fw || 40) * 0.3, h.ax + (h.pr.fw || 40) * 0.3), y: h.pr.y - Math.min(8, (h.pr.fh || 16) / 2), t: 0, saw: saw, out: 0, side: p.y >= h.pr.y - 4 ? 1 : -1 };
    p.atkT = -1; p.moving = false; p.running = false; p.agacha = false; sfx('terror.arrastra', { x: p.x, y: p.y });
    if (fp()) { ACH.primera.S.pitch = 0; ACH.primera.S.yaw = S.hide.side > 0 ? Math.PI / 2 : -Math.PI / 2; }
    if (!saw) G.zombies.forEach(function (z) { if (z.state === 'perseguir') { z.state = 'investigar'; z.tx = p.x + rand(-40, 40); z.ty = p.y + rand(-24, 24); z.lostT = 0; z.tell = 0; } });
    tip('ter.escondite', 'Escondido: espera a que se vayan. Sal con la misma tecla', 'KeyE');
  }
  function leaveHide(G, forced) {
    var h = S.hide, p = G.player, A = S.pa; if (!h) return; S.hide = null; S.pa = null;
    if (A && !forced && A.a > 0.3) { S.tap = { x: A.x, y: A.y, st: 'on', t: 0, hop: 1.1, burn: 0, stare: 0, a: 1, yaw: Math.atan2(p.y - A.y, p.x - A.x), saw: false, wh: 0 }; S.tapN++; sfx('terror.sting', { x: p.x, y: p.y, k: 0.7, soft: soft() }); }   // saliste antes de tiempo
    tipOk('ter.escondite'); tipOk('ter.carro'); p.x = h.x0; p.y = h.y0; if (ACH.world.collideCircle(p.x, p.y, 5)) ACH.world.moveCircle(p, 0, 1, 5);
    sfx('terror.arrastra', { x: p.x, y: p.y }); if (forced) { p.stunT = 0.35; ACH.ent.hurtPlayer(G, 12, { src: 'saca', from: { x: h.x, y: h.y } }); toast('¡Te sacaron de los pies!'); S.stress = 1; }
  }
  function hideStep(G, dt) {
    var h = S.hide, p = G.player, I = ACH.input, i, z, ax; if (!h) return false; h.t += dt; p.x = h.x; p.y = h.y; p.moving = false;
    p.stamina = Math.min(100, p.stamina + 14 * dt);
    if (h.saw && h.t > 0.8) for (i = 0; i < G.zombies.length; i++) { z = G.zombies[i]; if (z.state === 'muerto' || z.social) continue; if (Math.hypot(z.x - h.x0, z.y - h.y0) < 26) { leaveHide(G, true); return true; } }
    if (h.t > 6) h.saw = false;
    if (I.pressed('KeyE')) { if (I.consume) I.consume('KeyE'); if (h.t > 0.4) { leaveHide(G); return true; } }
    if (S.pa || (!h.pa && h.t > 1.7 && !h.saw && S.chase < 0.1)) pasaStep(G, h, dt);
    ax = I.axis(); h.out = (ax.x || ax.y) ? h.out + dt : 0; if (h.out > 0.7) leaveHide(G);
    return true;
  }
  // LA QUE PASA: escondido bajo un carro, a veces unos tacones cruzan despacio por delante, se detienen… y siguen. Si sales antes de que se vaya, te ve
  function pasaStep(G, h, dt) {
    var p = G.player, A = S.pa, a, k, x, y;
    if (!A) {
      h.pa = true; if (mode() === 'off' || endless() || inArena(p) || S.tap || S.sil || S.paT > S.t || Math.random() > P.pasa.chance) return; a = fp() ? lookAng(p) : h.side > 0 ? Math.PI / 2 : -Math.PI / 2; x = h.x + Math.cos(a) * 30; y = h.y + Math.sin(a) * 30;
      for (k = -2; k <= 2; k++) if (!free(x - Math.sin(a) * 24 * k, y + Math.cos(a) * 24 * k, 4)) return;
      S.pa = { x: x + Math.sin(a) * 74, y: y - Math.cos(a) * 74, vx: -Math.sin(a), vy: Math.cos(a), d: 0, t: 0, st: 0.3, para: 0, a: 0 }; S.paT = S.t + P.pasa.again; return;
    }
    A.t += dt; var quieta = A.d >= 74 && A.para < P.pasa.stop; if (quieta) { A.para += dt; S.stress = Math.min(1, S.stress + dt * 0.35); if (!A.ol) { A.ol = true; sfx('terror.aliento', { x: A.x, y: A.y, k: 0.9 }); } }
    else { var v = P.pasa.v * dt; A.x += A.vx * v; A.y += A.vy * v; A.d += v; A.st -= dt; if (A.st <= 0) { A.st = 0.78; sfx('terror.tacones', { x: A.x, y: A.y, n: 1 }); } S.stress = Math.max(S.stress, Math.min(0.6, A.t * 0.2)); }
    A.a = clamp(Math.min(A.d / 14, (148 - A.d) / 14), 0, 1); A.q = quieta; if (A.d >= 148) S.pa = null;
  }
  function hidden() { return !!(S.hide && !S.hide.saw); }

  /* =============== pasos del juego =============== */
  function lead(z) { return S.hide && S.hide.saw && (z.state === 'perseguir' || z.state === 'atacar'); }
  function calm() { var A = ACH.animitas; return !!(A && A.S.was); }   // ¿dentro de la luz de una vela? (animitas.js)
  function pre(G, dt) {   // antes de updatePlayer: E (papeles y carros)
    if (!P.on || G.state !== 'playing') return; S.t += dt; var p = G.player, I = ACH.input;
    if (S.grab && I.pressed('KeyE')) { S.grab.e = 1; if (I.consume) I.consume('KeyE'); }   // es del forcejeo, antes que de nadie
    if (S.eSorda > 0) { S.eSorda -= dt; if (I.consume) I.consume('KeyE'); }   // recién zafado: las E que sobran del forcejeo no abren puertas, ni compran, ni te meten bajo un carro
    S.near = null; if (S.grab || S.hide || S.jump > 0 || dlg() || p.hp <= 0) return;
    var N = ACH.terrorNotas, n = N && N.near ? N.near(G) : null;
    var v = ACH.animitas ? ACH.animitas.near(G) : null;
    if (n) S.near = { k: 'nota', n: n }; else if (v) S.near = { k: 'vela', a: v }; else if (ACH.baules && (v = ACH.baules.near(G))) S.near = { k: 'baul', b: v }; else if (ACH.tableros && !(p.z > 0) && (v = ACH.tableros.near(G))) S.near = { k: 'tablero', b: v }; else if (!p.held && !(p.z > 0)) { var c = carNear(p); if (c) S.near = { k: 'carro', h: c }; }
    if (S.near && !mia() && ctxOther()) S.near = null;   // pegado al baúl, la E es del baúl (aunque haya un gato o una escoba al lado)
    if (S.near && I.pressed('KeyE')) { if (I.consume) I.consume('KeyE'); if (S.near.k === 'nota') N.open(S.near.n); else if (S.near.k === 'vela') ACH.animitas.light(G, S.near.a); else if (S.near.k === 'baul') ACH.baules.open(S.near.b); else if (S.near.k === 'tablero') ACH.tableros.open(S.near.b); else enterHide(G, S.near.h); S.near = null; }
    else if (S.near && S.near.k === 'carro' && S.chase > 0.2) tip('ter.carro', 'Métete debajo del carro: ahí no te ven', 'KeyE');
  }
  var origCtx = null, origPrompt = null;
  var mute = false;   // ¿otra cosa usa la E aquí? (armas, vendedores, vecinos: envuelven context, antes o después que esto)
  function ctxOther() { var A = ACH.armas; if (!A || !A.context) return false; mute = true; try { var o = A.context(); return !!(o && o.code === 'KeyE'); } catch (e) { return false; } finally { mute = false; } }
  function mia() { return !!S.near && (S.near.k === 'baul' || S.near.k === 'tablero'); }   // pegado a estos, la E es suya
  function label() { var n = S.near; return S.hide ? { l: 'SALIR', p: 'E salir' } : !n ? null : n.k === 'nota' ? { l: 'LEER', p: 'E leer el papel' } : n.k === 'vela' ? { l: 'PRENDER LA VELA', p: 'E prender la vela' } : n.k === 'baul' ? { l: 'VER EL CANDADO', p: 'E ver el candado' } : n.k === 'tablero' ? { l: 'ARREGLAR LA LUZ', p: 'E arreglar la luz' } : { l: 'ESCONDERSE', p: 'E meterse debajo' }; }
  function wrap() {
    var A = ACH.armas; if (!A || origCtx || typeof A.context !== 'function') return; origCtx = A.context; origPrompt = A.prompt;
    A.context = function () { if (S.grab && !mute) return { label: 'ZAFARSE', code: 'KeyE' }; var o = origCtx.apply(this, arguments); if ((o && !mia()) || mute) return o; var l = label(); return l ? { label: l.l, code: 'KeyE' } : o; };
    A.prompt = function () { if (S.grab || S.jump > 0) return ''; var o = origPrompt ? origPrompt.apply(this, arguments) : ''; if (o && !mia()) return o; var l = label(); return l ? l.p : o; };
  }
  function playerStep(G, p, dt) {   // true: Alexander no se mueve solo este paso
    if (!P.on) return false; var r = jumpStep(G, dt) || grabStep(G, dt) || hideStep(G, dt) || (ACH.tableros ? ACH.tableros.step(G, dt) : false);
    if (r) { if (p.hurtT > 0) p.hurtT -= dt; if (p.atkCD > 0) p.atkCD -= dt; p.moving = false; p.wasMoving = false; p.running = false; p.animT = 0; }
    return r;
  }
  function yacen(G) {   // de los muertos ya quietos, los P.cuerpos.n más cercanos se quedan en el piso hasta P.cuerpos.t segundos
    var p = G.player, L = [], C = P.cuerpos; G.zombies.forEach(function (z) { if (z.state !== 'muerto' || !(z.deadT > 5) || z.tendido || z.vuelve > 0) return; var d = Math.hypot(z.x - p.x, z.y - p.y); z.queda = false; if (!endless() && walker(z) && !(z.yace > C.t) && d < C.r) L.push([d, z]); });
    L.sort(function (a, b) { return a[0] - b[0]; }); L.slice(0, C.n).forEach(function (q) { q[1].queda = true; });
  }
  function update(G, dt) {
    if (!P.on) return; wrap(); if (!S.lied && G.time > 0.2) layDown(G);
    if (S.grabCD > 0) S.grabCD -= dt; S.yT = (S.yT || 0) - dt; if (S.yT <= 0) { S.yT = 0.5; yacen(G); } negStep(G, dt); tapStep(G, dt); director(G, dt); hush(G, dt);
    if (ACH.terrorNotas && ACH.terrorNotas.update) ACH.terrorNotas.update(G, dt); if (ACH.animitas) ACH.animitas.update(G, dt); if (ACH.tableros) ACH.tableros.update(G, dt);
  }
  function calm0(G) { if (S.grab) { S.grab.z.agarra = false; } S.grab = null; S.hide = null; S.jump = 0; S.tap = null; S.sil = null; S.steps = S.still = S.tel = S.hum = S.miran = S.pa = null; S.dark = S.darkT = 0; S.fl = 1; S.flT = 0; S.tapCD = 45; S.stress *= 0.3; S.grabCD = 14; if (ACH.audio && ACH.audio.fearMusic) ACH.audio.fearMusic(0); if (ACH.audio && ACH.audio.partitura) ACH.audio.partitura.parar(); S.neg = null; S.negK = 0; S.negT = Math.max(S.negT, 60); void G; }
  (ACH.levelHooks = ACH.levelHooks || []).push(function () { S = T.S = fresh(); if (ACH.audio && ACH.audio.fearMusic) ACH.audio.fearMusic(0); });

  /* =============== lo que ve el resto =============== */
  function lampMul(l) {   // iso3d/agreste: cada poste. El apagón llega en ola, desde lejos hacia Alexander
    if (!(S.dark > 0)) return 1; var p = ACH.G && ACH.G.player, d = p ? Math.hypot(l.x - p.x, l.y - p.y) : 0, k = clamp(S.dark * 1.7 - (1 - Math.min(1, d / 420)) * 0.7, 0, 1);
    if (S.darkT <= 0 && !soft()) k = Math.sin(S.t * 40 + l.x) > 0.3 ? k : Math.min(1, k * 1.6);
    return 1 - k;
  }
  function flMul() { return S.jump > 0 ? Math.max(S.fl, 0.75) : S.fl; }
  function close() { return !!(S.grab || S.jump > 0); }
  var EN = { fog: 1, sat: 1, vig: 0, ca: 0, grain: 0, expo: 1 };
  function env() {   // para la óptica: más miedo = menos color, más borde oscuro, niebla más cerca
    if (!P.on) return EN; var s = S.stress, n = nt(), c = opt('calma') ? 0.4 : 1, on = mode() === 'off' ? 0.4 : 1;
    EN.fog = 1 + on * (0.35 + 0.95 * n + 0.6 * S.dark + 0.9 * S.negK); EN.sat = 1 - on * (0.10 + 0.12 * n + 0.22 * s * c); EN.vig = on * (0.10 * n + 0.34 * s * c + 0.12 * (S.pulse || 0) * s * c); EN.ca = 0.0022 * s * c * (S.jump > 0 || S.grab ? 2 : 1); EN.grain = 0.016 * (n * 0.6 + s) * c;
    EN.expo = 1 - on * (0.12 * n + 0.05 + 0.20 * S.negK); return EN;
  }
  var CM = { x: 0, y: 0, roll: 0, z: 0, low: 0, fov: 0 };
  function cam(G, t) {   // agreste.js: tirones del forcejeo, el susto y la vista a ras de suelo
    var g = S.grab, k = opt('calma') ? 0.25 : 1; CM.x = CM.y = CM.roll = CM.z = CM.fov = 0; CM.low = S.hide ? 1 : 0; CM.face = null; CM.k = 0;
    if (g && g.z.cara) { CM.face = g.z.cara; CM.k = clamp(g.t * 5, 0, 0.94); }
    if (S.jump > 0 && E1.cara) { CM.face = E1.cara; CM.k = clamp((1.15 - S.jump) * 9, 0, 0.96); }
    if (g) { CM.x = (Math.sin(t * 9) * 0.02 + Math.sin(t * 31) * 0.018 * g.shake) * k; CM.y = (Math.sin(t * 7.3) * 0.02 + Math.cos(t * 27) * 0.02 * g.shake) * k; CM.roll = Math.sin(t * 5.1) * 0.05 * k + g.shake * 0.03 * (g.n % 2 ? 1 : -1) * k; CM.z = -1.2; CM.fov = -5 * k; }
    if (S.jump > 0) { CM.x = Math.sin(t * 50) * 0.012 * k; CM.y = Math.cos(t * 43) * 0.012 * k; CM.fov = -9 * k * Math.min(1, (1.15 - S.jump) * 6); }
    return CM;
  }
  function person(o) {
    return { x: o.x, y: o.y, m3d: { key: o.key, look: o.look, ent: o.ent, zombie: true, anim: o.anim || 'idle', yaw: o.yaw, alpha: o.a, scale: 1, cara: true }, draw: function (g, cx, cy) { sprite(g, Math.round(o.x - cx), Math.round(o.y - cy), o); } };
  }
  function sprite(g, x, y, o) {   // sin modelo 3D (lejos, o con gráficos CLÁSICO): una silueta de saya y manto (o un hombre quieto)
    var W = o.tap; g.save(); g.globalAlpha *= clamp(o.a === undefined ? 1 : o.a, 0, 1);
    var R = function (c, a, b, w, h) { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
    if (W) { R('rgba(150,176,214,.42)', -7, -11, 14, 11); R('rgba(150,176,214,.42)', -6, -21, 12, 11); R('rgba(150,176,214,.42)', -5, -30, 10, 11); R('#0b090e', -6, -10, 12, 10); R('#121017', -5, -20, 10, 11); R('#17131d', -4, -29, 8, 10); R('#0b090e', -5, -26, 1, 12); R('#0b090e', 4, -26, 1, 12); R('#d9d6c4', 0, -25, 2, 1); R('#fff', 1, -25, 1, 1); }
    else { R('rgba(150,176,214,.30)', -5, -27, 10, 27); R('#0d0c10', -3, -10, 2, 10); R('#0d0c10', 1, -10, 2, 10); R('#121116', -4, -20, 8, 11); R('#121116', -2, -26, 5, 6); }
    g.restore();
  }
  var QLOOK = { H: 29, skin: '#4a4c48', hair: { s: 'corto', c: '#0b0b0c' }, top: '#15161a', bot: '#101114', slv: 'long', eyes: 'zombie', mouth: 'closed', rot: 1, thin: 1 };
  var E1 = { id: 'tapada' }, E2 = { id: 'silueta' };
  if (!Array.isArray(ACH.extraDrawables)) ACH.extraDrawables = [];
  ACH.extraDrawables.push(function (G) {
    var out = [], T = S.tap, L = S.sil; if (!P.on || !G || G.state === 'title') return out;
    if (T && T.a > 0) out.push(person({ x: T.x + (T.shiver ? Math.sin(S.t * 60) * T.shiver * 0.7 : 0), y: T.y, key: T.st === 'hit' ? 'tapadaCara' : 'tapada', look: T.st === 'hit' ? TAPCARA : TAPLOOK, ent: E1, yaw: T.yaw, a: T.a * (T.shiver > 0.5 && Math.sin(S.t * 70) > 0.4 ? 0.45 : 1), tap: true }));
    if (L) out.push(person({ x: L.x, y: L.y, key: L.k === 'tapada' ? 'tapada' : 'quieto', look: L.k === 'tapada' ? TAPLOOK : QLOOK, ent: E2, anim: L.k === 'corre' ? 'run' : 'idle', yaw: L.k === 'corre' ? Math.atan2(L.vy, L.vx) : Math.atan2(G.player.y - L.y, G.player.x - L.x), a: L.a, tap: L.k === 'tapada' }));
    if (S.pa) out.push(person({ x: S.pa.x, y: S.pa.y, key: 'tapadaPies', look: TAPPIES, ent: E1, anim: S.pa.q ? 'idle' : 'walk', yaw: S.pa.q ? Math.atan2(G.player.y - S.pa.y, G.player.x - S.pa.x) : Math.atan2(S.pa.vy, S.pa.vx), a: S.pa.a, tap: true }));
    if (ACH.terrorNotas && ACH.terrorNotas.drawables) out = out.concat(ACH.terrorNotas.drawables(G) || []);
    if (ACH.animitas) out = out.concat(ACH.animitas.drawables(G));
    if (ACH.baules) out = out.concat(ACH.baules.drawables(G));
    if (ACH.tableros) out = out.concat(ACH.tableros.drawables(G));
    return out;
  });

  /* =============== pantalla: medidor del agarre, borde del miedo, vista bajo el carro =============== */
  var U = null;
  function ui() {
    if (U) return U; var st = document.getElementById('stage'); if (!st) return null;
    var d = document.createElement('div'); d.id = 'terUI'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<div class="tr-bajo"></div><div class="tr-borde"></div><div class="tr-frio"></div><div class="tr-zafa"><b></b><i><u></u></i><span>¡ZÁFATE!</span></div>';
    st.appendChild(d); U = { root: d, bajo: d.children[0], borde: d.children[1], frio: d.children[2], zafa: d.children[3], b: d.querySelector('b'), bar: d.querySelector('u'), v: {} }; return U;
  }
  function frame() {
    window.requestAnimationFrame(frame); var G = ACH.G; if (!P.on || !G || !G.player) return; var u = ui(); if (!u) return;
    var play = G.state === 'playing', g = play && S.grab, V = u.v, c = !!g; if (V.g !== c) { V.g = c; u.zafa.classList.toggle('on', c); if (c) u.b.textContent = ACH.touch && ACH.touch.on ? '✋' : keyName('KeyE'); }
    if (g) { u.bar.style.width = (g.m * 100).toFixed(0) + '%'; u.zafa.style.setProperty('--k', (1 + g.shake * 0.12).toFixed(3)); }
    c = !!(play && S.hide); if (V.h !== c) { V.h = c; u.bajo.classList.toggle('on', c); }
    c = !!(play && S.jump > 0); if (V.j !== c) { V.j = c; u.frio.classList.toggle('on', c); }
    var e = env(), o = play ? clamp((S.stress - 0.35) * 0.9 + (S.pulse || 0) * 0.16 * S.stress, 0, 0.75) * (opt('calma') ? 0.4 : 1) : 0; o = Math.round(o * 50) / 50; void e; if (V.o !== o) { V.o = o; u.borde.style.opacity = o; }
  }
  function keyName(c) { try { return ACH.tuto && ACH.tuto.keyLabel ? ACH.tuto.keyLabel(c) : 'E'; } catch (e) { return 'E'; } }
  window.requestAnimationFrame(frame);

  var DH = ACH.drawHooks = ACH.drawHooks || { ground: [], ysort: [], air: [], screen: [] }; if (!Array.isArray(DH.air)) DH.air = [];
  DH.air.push(function (g, G, cx, cy) {   // rótulo de E en la 3D clásica
    var l = label(), t; if (!l || !P.on || G.state !== 'playing' || (ACH.touch && ACH.touch.on) || (ACH.agrUI && ACH.agrUI.outside && ACH.agrUI.outside())) return;
    t = ACH.t ? ACH.t(l.p) : l.p; g.font = '8px Silkscreen, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; var x = Math.round(G.player.x - cx), y = Math.round(G.player.y - cy) - 44, w = Math.ceil(g.measureText(t).width) + 6;
    g.fillStyle = '#131015'; g.fillRect(x - (w >> 1), y - 5, w, 10); g.fillStyle = '#c8142e'; g.fillRect(x - (w >> 1), y + 5, w, 1); g.fillStyle = '#f2f2f2'; g.fillText(t, x, y); g.textAlign = 'start'; g.textBaseline = 'alphabetic';
  });

  var T = ACH.terror = { P: P, S: S, pre: pre, playerStep: playerStep, update: update, tryGrab: tryGrab, startGrab: startGrab, zUpdate: zUpdate, deadStep: deadStep, onKill: onKill, onHit: onHit, calm: calm, onSwing: onSwing, hidden: hidden, lead: lead,
    lampMul: lampMul, flMul: flMul, close: close, env: env, cam: cam, mode: mode, crudo: crudo, scare: scare, onRespawn: calm0, rise: rise, tapSpawn: tapSpawn, enterHide: enterHide, carNear: carNear, TAPLOOK: TAPLOOK, negra: negra, negStart: negStart };
  ACH.debug = ACH.debug || {};
  ACH.debug.terror = function () { return { stress: +S.stress.toFixed(2), grab: !!S.grab, hide: !!S.hide, tap: S.tap && { st: S.tap.st, d: Math.round(S.tap.d || 0) }, next: +S.next.toFixed(1), scares: S.scares, neg: S.neg && S.neg.st, negK: +S.negK.toFixed(2), mode: mode() }; };
})();
