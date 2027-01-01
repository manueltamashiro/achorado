/* ACHORADO — js/viaexpresa/persecucion.js → ACH.vx (VIAEXPRESA.md): la persecución por la Vía Expresa («el Zanjón»).
   Motor propio de esta página (no usa game.js): la pista corre de izquierda a derecha (al sur), Don Lucho maneja la combi y
   Alexander va colgado de la puerta tirando cosas para adelante y para atrás. Detrás vienen mototaxis, combis, micros y
   articulados manejados por zombies; al final, el jefe: EL ARTICULADO.
   Comparte con las otras páginas: idioma.js (DOM traducido solo), el audio (sfx.js + musica.js + motor.js), viaje.js y partida.js.
   Debug: ACH.debug.vx.{tp(x | 'javierprado' | 'angamos' | 'benavides' | 'jefe'), god(), win(), state(), give(k, n)}; ?vx=jefe en la URL. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var VX = ACH.vx = ACH.vx || {};
  var ART = VX.arte, TX = VX.textos;
  var W = 480, H = 270;

  /* ================= La pista ================= */
  var TOP_WALL = 22, ROAD_T = 30, MED_T = 96, BUS_T = 100, BUS_B = 170, MED_B = 174, ROAD_B = 240, BOT_WALL = 248;
  var ISLA_T = 128, ISLA_B = 142;                                // la isla de la estación (los buses pasan a los dos lados)
  var LANES = [41, 63, 85, 114, 156, 185, 207, 229];             // 3 carriles · corredor (2) · 3 carriles
  var BUS_LANES = [114, 156];
  var LEN = 37800;                                               // ahí aparece el jefe
  var PUENTES = [
    { x: 2600, n: 'AV. MÉXICO' }, { x: 6200, n: 'AV. CANADÁ', cp: 'canada' }, { x: 10000, n: 'AV. JAVIER PRADO', cp: 'javierprado' },
    { x: 13800, n: 'AV. CANAVAL Y MOREYRA', cp: 'canaval' }, { x: 17400, n: 'AV. ARAMBURÚ' }, { x: 21400, n: 'AV. ANGAMOS', cp: 'angamos' },
    { x: 25600, n: 'AV. RICARDO PALMA', cp: 'ricardopalma' }, { x: 30000, n: 'AV. BENAVIDES', cp: 'benavides' }, { x: 34600, n: 'AV. 28 DE JULIO' }
  ];
  var BRIDGE_W = 58, EST_W = 170;
  PUENTES.forEach(function (b) { b.est = { x0: b.x + 140, x1: b.x + 140 + EST_W, n: 'ESTACIÓN ' + b.n.replace('AV. ', '') }; });
  var CPS = [{ id: 'inicio', x: 0, n: 'SAN FELIPE' }];
  PUENTES.forEach(function (b) { if (b.cp) CPS.push({ id: b.cp, x: b.x, n: b.n }); });
  CPS.push({ id: 'jefe', x: LEN - 400, n: 'EL ARTICULADO' });

  /* ================= Tipos de bichos ================= */
  // w/h = huella de choque (centrada); v = velocidad base; dmg = daño al chocar con la combi; mass: quién empuja a quién
  var TIPOS = {
    moto:  { hp: 3,  w: 28, h: 12, dmg: 5,  mass: 0.5, lat: 120, cat: 150, fans: 1, spr: function (e) { return ART.moto[e.var % 4]; }, wreck: 's' },
    combi: { hp: 8,  w: 44, h: 18, dmg: 8, mass: 1.0, lat: 90,  cat: 120, fans: 2, spr: function (e) { return ART.combiZ[e.var % 3]; }, wreck: 'm' },
    bus:   { hp: 16, w: 76, h: 22, dmg: 12, mass: 2.2, lat: 55,  cat: 90,  fans: 4, spr: function (e) { return ART.bus[e.var % 3]; }, wreck: 'l' },
    metro: { hp: 24, w: 120, h: 24, dmg: 13, mass: 3.0, lat: 45, cat: 110, fans: 6, spr: function () { return ART.articulado; }, wreck: 'l' },
    auto:  { hp: 4,  w: 32, h: 14, dmg: 7,  mass: 0.9, fans: 0, spr: function (e) { return ART.auto[e.var % 4]; }, wreck: 'm', quieto: true },
    wreck: { hp: 99, w: 30, h: 14, dmg: 8,  mass: 1.5, fans: 0, quieto: true },
    zombi: { hp: 1,  w: 8,  h: 10, dmg: 2,  fans: 1, quieto: true },
    cono:  { hp: 1,  w: 7,  h: 7,  fans: 0, quieto: true, suelo: true },
    hueco: { hp: 99, w: 16, h: 9,  dmg: 5,  quieto: true, suelo: true },
    aceite:{ hp: 99, w: 24, h: 11, quieto: true, suelo: true },
    pick:  { hp: 1,  w: 13, h: 13, quieto: true },
    llanta:{ hp: 1,  w: 10, h: 10 },
    mia:   { hp: 999, w: 44, h: 18, dmg: 4, mass: 1, fans: 0, quieto: true }   // un vehículo libre, para subirse (apie.js)
  };
  var VEHI = { moto: 1, combi: 1, bus: 1, metro: 1, auto: 1, wreck: 1 };

  /* ================= Dificultad (v0.20, pedido de la dueña: «casi imposible de pasar») =================
     La elegida en el juego (ACH.dif, o localStorage['achorado.opciones.v1'].dif si esta página no carga dificultad.js).
     shots: cañonazos para reventar una combi (moto y auto, uno menos; micro y articulado, +big) · cd: enfriamiento del cañón
     catMul: cuánto más rápido que la combi pueden ir los que te persiguen para alcanzarte · vMax: tope de velocidad de los
     perseguidores (acelerando con D o con turbo los dejas atrás) · dmg: daño que recibe la combi · tele/atk: avisos más largos
     y ataques más espaciados · tope/every: cuántos perseguidores a la vez y cada cuánto salen · horn/hornR: bocina
     (enfriamiento y alcance) · regen: carrocería que Don Lucho «parcha» por segundo si nadie te toca en 3 s · boss*: el jefe. */
  var DIFS = {
    papaya:   { shots: 2, big: 0, cd: 0.2,  catMul: 0.35, vMax: 370, dmg: 0.4,  tele: 1.7,  atk: 1.7,  tope: 0.45, every: 1.7,  horn: 1.6, hornR: 200, regen: 2.5, bossHp: 36, bossDmg: 4,   bossTele: 1.5 },
    tranqui:  { shots: 2, big: 1, cd: 0.24, catMul: 0.5,  vMax: 390, dmg: 0.55, tele: 1.45, atk: 1.45, tope: 0.6,  every: 1.4,  horn: 2.2, hornR: 180, regen: 1.2, bossHp: 48, bossDmg: 3.5, bossTele: 1.3 },
    achorado: { shots: 3, big: 1, cd: 0.28, catMul: 0.7,  vMax: 420, dmg: 0.75, tele: 1.2,  atk: 1.2,  tope: 0.8,  every: 1.15, horn: 2.8, hornR: 165, regen: 0,   bossHp: 64, bossDmg: 3,   bossTele: 1.15 },
    bravazo:  { shots: 4, big: 1, cd: 0.32, catMul: 1,    vMax: 9999, dmg: 1,   tele: 1,    atk: 1,    tope: 1,    every: 1,    horn: 3.5, hornR: 150, regen: 0,   bossHp: 80, bossDmg: 2.5, bossTele: 1 }
  };
  function difId() {
    var m = null;
    try { if (ACH.dif && typeof ACH.dif.get === 'function') m = ACH.dif.get(); } catch (e) { m = null; }
    if (!m) try { var o = JSON.parse(window.localStorage.getItem('achorado.opciones.v1') || '{}'); m = o && o.dif; } catch (e) { m = null; }
    return DIFS[m] ? m : 'achorado';
  }
  var D = DIFS.achorado;
  function readDif() { D = DIFS[difId()]; return D; }
  // cañonazos que aguanta cada cosa
  function shotsFor(e) {
    if (e.k === 'zombi' || e.k === 'cono' || e.k === 'llanta') return 1;
    if (e.k === 'moto' || e.k === 'auto') return Math.max(1, D.shots - 1);
    if (e.k === 'bus' || e.k === 'metro') return D.shots + D.big;
    return D.shots;
  }

  /* ================= Estado ================= */
  var G = VX.G = {
    state: 'title', t: 0, ents: [], shots: [], eshots: [], fx: [], cam: 0,
    p: null, cp: 0, fans: 0, deaths: 0, choques: 0, sencillo: 0, datos: {}, ruta: 0, boss: null, god: false,
    weapon: 0, wonT: 0, deadT: 0, shake: 0, spawn: {}, mouse: { x: 300, y: 135, on: false }, timePlayed: 0
  };
  var carryIn = null;   // la mochila que llegó de San Felipe: se devuelve tal cual al mapa (con los fans de aquí sumados)

  function newPlayer(x) {
    return { x: x, y: LANES[5], vy: 0, v: 300, sx: 150, hp: 100, max: 100, turbo: 100, bot: 6, llan: 3, cool: 0, hitT: 0, slip: 0,
      hornCd: 0, frame: 0, ft: 0, flash: 0 };
  }

  /* ================= Utilidades ================= */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function sfx(n, d) { try { if (ACH.audio && ACH.audio.emit) ACH.audio.emit(n, d); } catch (e) { /* sin audio */ } }
  function tr(s) { try { return ACH.i18n && ACH.i18n.t ? ACH.i18n.t(s) : s; } catch (e) { return s; } }
  function $(id) { return document.getElementById(id); }
  function kmh(v) { return Math.round(v * 0.3); }
  function overlap(a, b) { return Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2; }
  var PIE = VX.pie;   // subir, bajar, caminar y el destino (apie.js)
  function pbox() { var p = G.p, q = PIE.spec(); return { x: p.x, y: p.y, w: q.w, h: q.h }; }
  function inStation(x) { for (var i = 0; i < PUENTES.length; i++) { var s = PUENTES[i].est; if (x > s.x0 && x < s.x1) return s; } return null; }

  /* ================= Sonidos propios (bocina, choque, motor) ================= */
  (function recetas() {
    var A = ACH.audio = ACH.audio || {}; var Rr = A.recipes = A.recipes || {};
    function env(ctx, g, t, a, d, peak) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
    Rr['vx.bocina'] = function (ctx, out, d) {
      var t = ctx.currentTime, g = ctx.createGain(); g.connect(out); env(ctx, g, t, 0.02, (d && d.big) ? 0.9 : 0.45, (d && d.big) ? 0.32 : 0.22);
      [(d && d.big) ? 220 : 392, (d && d.big) ? 277 : 494].forEach(function (f) { var o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + 1.0); });
      return (d && d.big) ? 1.0 : 0.55;
    };
    Rr['vx.bocina'].cooldown = 0.2;
    Rr['vx.choque'] = function (ctx, out, d) {
      var t = ctx.currentTime, n = Math.floor(ctx.sampleRate * 0.35), b = ctx.createBuffer(1, n, ctx.sampleRate), ch = b.getChannelData(0);
      for (var i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2);
      var s = ctx.createBufferSource(); s.buffer = b; var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = (d && d.big) ? 900 : 1800;
      var g = ctx.createGain(); g.gain.value = (d && d.big) ? 0.7 : 0.45; s.connect(f); f.connect(g); g.connect(out); s.start(t);
      var o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.25); env(ctx, og, t, 0.005, 0.3, 0.5); o.connect(og); og.connect(out); o.start(t); o.stop(t + 0.4);
      return 0.45;
    };
    Rr['vx.choque'].cooldown = 0.08;
    Rr['vx.boom'] = function (ctx, out) {
      var t = ctx.currentTime, n = Math.floor(ctx.sampleRate * 0.9), b = ctx.createBuffer(1, n, ctx.sampleRate), ch = b.getChannelData(0);
      for (var i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.6);
      var s = ctx.createBufferSource(); s.buffer = b; var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(120, t + 0.8);
      var g = ctx.createGain(); g.gain.value = 0.8; s.connect(f); f.connect(g); g.connect(out); s.start(t);
      return 0.9;
    };
    Rr['vx.boom'].cooldown = 0.06;
    Rr['vx.canon'] = function (ctx, out) {   // v0.20: el cañón del techo, un «¡tum!» seco
      var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      env(ctx, g, t, 0.003, 0.14, 0.28); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.2);
      var n = Math.floor(ctx.sampleRate * 0.12), b = ctx.createBuffer(1, n, ctx.sampleRate), ch = b.getChannelData(0);
      for (var i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
      var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g2 = ctx.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = 1600; g2.gain.value = 0.35;
      s.connect(f); f.connect(g2); g2.connect(out); s.start(t);
      return 0.2;
    };
    Rr['vx.canon'].cooldown = 0.05;
    Rr['vx.motor'] = function (ctx, out, d) {
      var o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0.05;
      o.connect(f); o2.connect(f); f.connect(g); g.connect(out); o.start(); o2.start();
      function set(p) { var sp = clamp(+((p && p.speed) || 0), 0, 1), t = ctx.currentTime; o.frequency.setTargetAtTime(48 + sp * 70, t, 0.1); o2.frequency.setTargetAtTime(24 + sp * 35, t, 0.1); f.frequency.setTargetAtTime(300 + sp * 700, t, 0.1); }
      set(d);
      var stop = function () { try { g.gain.setTargetAtTime(0, ctx.currentTime, 0.03); o.stop(ctx.currentTime + 0.1); o2.stop(ctx.currentTime + 0.1); } catch (e) { /* nada */ } };
      stop.set = set; return stop;
    };
    Rr['vx.motor'].loop = true;
  })();
  var motorLoop = null;
  function motorSound(on) {
    try {
      if (on && !motorLoop && ACH.audio && ACH.audio.loop) motorLoop = ACH.audio.loop('vx.motor', { speed: 0.5 });
      if (!on && motorLoop) { motorLoop.stop(); motorLoop = null; }
    } catch (e) { motorLoop = null; }
  }

  /* ================= Entidades ================= */
  function spawn(k, x, y, o) {
    var T = TIPOS[k], e = { k: k, x: x, y: y, w: T.w, h: T.h, hp: T.hp, max: T.hp, v: 0, vy: 0, t: 0, var: (Math.random() * 12) | 0,
      flash: 0, hitCd: 0, tele: 0, act: null, actT: 0, lane: y, dead: false, ph: Math.random() * 6.28 };
    if (o) for (var i in o) e[i] = o[i];
    G.ents.push(e); return e;
  }
  function freeLane(lanes, x) {
    var L = lanes.slice().sort(function () { return Math.random() - 0.5; });
    for (var i = 0; i < L.length; i++) {
      var ok = true;
      for (var j = 0; j < G.ents.length; j++) { var e = G.ents[j]; if (Math.abs(e.x - x) < 90 && Math.abs(e.y - L[i]) < 16) { ok = false; break; } }
      if (ok) return L[i];
    }
    return null;
  }
  var ROAD_LANES = [LANES[0], LANES[1], LANES[2], LANES[5], LANES[6], LANES[7]];
  function chaser(k) {   // desde atrás, fuera de cámara
    var x = G.cam - 90, lanes = k === 'metro' ? BUS_LANES : (Math.random() < 0.2 ? LANES : ROAD_LANES), y = freeLane(lanes, x);
    if (y == null) return null;
    return spawn(k, x, y, { v: Math.min(PIE.tgt().v + 60 * D.catMul, Math.max(D.vMax, 300)), ai: 'caza', off: k === 'bus' ? rnd(-60, -20) : rnd(-24, 24), side: Math.random() < 0.5 ? -1 : 1, cd: rnd(1.5, 3) * D.atk });
  }
  function ahead(k, o) {   // adelante, fuera de cámara
    var x = G.cam + W + 70, lanes = (o && o.lanes) || (k === 'metro' ? BUS_LANES : LANES), y = freeLane(lanes, x);
    if (y == null) return null;
    var e = spawn(k, x, y, o); return e;
  }

  /* ================= Aparición por distancia ================= */
  // ritmo: segundos entre apariciones según el tramo (k sube de 0 a 1 por la pista)
  function spawner(dt) {
    var p = G.p, k = clamp(p.x / LEN, 0, 1), S = G.spawn, boss = G.boss && !G.boss.dead;
    if (!G.foot && p.x < 900) return;
    function every(id, sec, fn) { S[id] = (S[id] == null ? rnd(0.5, sec) : S[id]) - dt; if (S[id] <= 0) { S[id] = sec * rnd(0.75, 1.25); fn(); } }
    if (G.foot) { PIE.aparece(dt, every); return; }
    if (G.meta) return;   // tumbado el jefe, camino libre hasta la salida
    var vivos = 0; G.ents.forEach(function (e) { if (!e.dead && e.ai === 'caza') vivos++; });
    var tope = Math.max(2, Math.round((boss ? 3 : 3 + k * 5) * D.tope)), ev = D.every;
    if (vivos < tope) {
      every('moto', (boss ? 4 : 3.2 - 1.6 * k) * ev, function () { chaser('moto'); });
      if (p.x > 3500 && !boss) every('combi', (7 - 3 * k) * ev, function () { chaser('combi'); });
      if (p.x > 15000 && !boss) every('bus', (13 - 5 * k) * ev, function () { chaser('bus'); });
      if (p.x > 8600 && !boss) every('metro', (24 - 8 * k) * ev, function () { chaser('metro'); });
    }
    if (boss) return;
    every('auto', 3.2 - 1.2 * k, function () { ahead('auto', { v: 0 }); });
    every('hueco', 3.4, function () { ahead(Math.random() < 0.35 ? 'aceite' : 'hueco', { v: 0, lanes: ROAD_LANES }); });
    every('cono', 4.5, function () { var y = freeLane(ROAD_LANES, G.cam + W + 70); if (y != null) for (var i = 0; i < 4; i++) spawn('cono', G.cam + W + 70 + i * 16, y + rnd(-5, 5)); });
    every('zombi', 2.2 - 0.8 * k, function () { var n = 1 + ((Math.random() * 3) | 0); for (var i = 0; i < n; i++) spawn('zombi', G.cam + W + 60 + rnd(0, 60), rnd(ROAD_T + 8, ROAD_B - 8), { v: 0, vy: rnd(-14, 14) }); });
    every('pick', 4.5, function () { var y = freeLane(LANES, G.cam + W + 70); if (y != null) spawn('pick', G.cam + W + 70, y, { v: 0, item: pickItem() }); });
    if (p.x > 6000) every('lento', 9 - 3 * k, function () {   // un micro o combi lento adelante que tapa el carril
      var t = Math.random() < 0.45 && p.x > 12000 ? 'bus' : 'combi'; ahead(t, { v: p.v * 0.6, ai: 'tapon', lanes: ROAD_LANES, cd: rnd(1, 2) });
    });
  }
  function pickItem() {
    var p = G.p, r = Math.random();
    if (p.hp < 55 && r < 0.4) return 'llave';
    if (r < 0.32) return 'botella'; if (r < 0.52) return 'llanta'; if (r < 0.7) return 'gasolina'; if (r < 0.85) return 'llave'; return 'sencillo';
  }
  // zombies que se tiran desde los puentes
  function bridgeDrops() {
    PUENTES.forEach(function (b) {
      if (b.dropped || b.x - G.cam > W + 40 || b.x < G.cam) return;
      b.dropped = true;
      var n = 2 + ((G.p.x / LEN) * 4 | 0);
      for (var i = 0; i < n; i++) G.fx.push({ k: 'cae', x: b.x + rnd(-18, 18), y: rnd(ROAD_T + 10, ROAD_B - 10), t: 0, life: 0.7 });
    });
  }

  /* ================= Disparos ================= */
  // v0.20: el arma 1 ya no son piedras: es EL CAÑÓN que Don Lucho soldó en el techo (∞, gira para adelante y para atrás).
  // Revienta una combi en D.shots cañonazos y cada impacto la frena (se queda atrás).
  var ARMAS = ['canon', 'botella', 'llanta'];
  function throwDir(dx, dy) {
    var p = G.p; if (p.cool > 0 || G.state !== 'playing') return;
    var w = ARMAS[G.weapon];
    if (w === 'botella' && p.bot <= 0) { toast(TX.aviso.sinBotellas); G.weapon = 0; w = 'canon'; }
    if (w === 'llanta' && p.llan <= 0) { toast(TX.aviso.sinLlantas); G.weapon = 0; w = 'canon'; }
    var L = Math.sqrt(dx * dx + dy * dy) || 1; dx /= L; dy /= L;
    var ox = p.x - 2, oy = p.y + 9;   // la puerta, donde va Alexander
    if (w === 'canon' && p.veh && p.veh !== 'combi') { G.shots.push({ k: 'piedra', x: ox, y: oy - 6, vx: p.v + dx * 430, vy: dy * 430, life: 0.7, t: 0 }); p.cool = 0.24; p.aimX = dx; p.aimY = dy; sfx('throw.generic'); }   // sin cañón: piedras
    else if (w === 'canon') {   // sale del techo, desde la torreta
      var cx0 = p.x + dx * 10, cy0 = p.y - 1 + dy * 6;
      G.shots.push({ k: 'canon', x: cx0, y: cy0, vx: p.v + dx * 540, vy: dy * 540, life: 0.8, t: 0 });
      p.cool = D.cd; p.aimX = dx; p.aimY = dy; p.recoil = 0.08;
      G.fx.push({ k: 'boca', x: cx0, y: cy0, vx: p.v, vy: 0, t: 0, life: 0.08 });
      sfx('vx.canon');
    }
    else if (w === 'botella') { p.bot--; G.shots.push({ k: 'botella', x: ox, y: oy, vx: p.v + dx * 330, vy: dy * 330, life: 0.62, t: 0 }); p.cool = 0.45; sfx('molotov.throw'); }
    else {
      p.llan--; p.cool = 0.5; sfx('throw.generic');
      spawn('llanta', ox + dx * 20, clamp(oy + dy * 14, ROAD_T + 6, ROAD_B - 6), { v: dx > 0 ? p.v + 170 : p.v * 0.3, vy: dy * 120, life: 3, mine: true });
    }
    if (p.bot <= 0 && G.weapon === 1) G.weapon = 0;
    if (p.llan <= 0 && G.weapon === 2) G.weapon = 0;
  }
  function throwForward() { var p = G.p; throwDir(1, aimYTo(p.x + 200)); }
  function throwBack() { throwDir(-1, aimYTo(G.p.x - 200)); }
  // ayudita de puntería: apunta un poquito al bicho más cercano en esa dirección
  function aimYTo(tx) {
    var p = G.p, best = null, bd = 1e9, dir = tx > p.x ? 1 : -1;
    G.ents.forEach(function (e) { if (e.dead || !(VEHI[e.k] || e.k === 'zombi') || e.k === 'wreck' || e.k === 'auto') return; var dx = (e.x - p.x) * dir; if (dx < 20 || dx > 320) return; var d = dx + Math.abs(e.y - p.y) * 2; if (d < bd) { bd = d; best = e; } });
    if (G.boss && !G.boss.dead) { var b = G.boss, dx = (b.x - p.x) * dir; if (dx > -60 && dx < 320) best = best && bd < dx ? best : b; }
    if (!best) return 0;
    var oy = ARMAS[G.weapon] === 'canon' ? -1 : 9;   // el cañón sale del techo; lo demás, de la puerta
    return clamp((best.y - p.y - oy) / Math.max(60, Math.abs(best.x - p.x)), -0.7, 0.7);
  }
  function throwMouse() {
    var p = G.p, m = G.mouse, sx = p.x - G.cam, dx = m.x - sx, dy = m.y - (p.y + (ARMAS[G.weapon] === 'canon' ? -1 : 9));
    if (Math.abs(dx) < 4 && Math.abs(dy) < 4) dx = 1;
    throwDir(dx, dy);
  }
  function boom(x, y, r, dmg, big) {
    G.fx.push({ k: 'boom', x: x, y: y, r: r, t: 0, life: big ? 0.6 : 0.4 });
    for (var i = 0; i < (big ? 18 : 10); i++) G.fx.push({ k: 'chispa', x: x, y: y, vx: rnd(-120, 120), vy: rnd(-120, 120), t: 0, life: rnd(0.3, 0.6), c: pick(['#ffe500', '#ff6a1c', '#ff2e88']) });
    sfx('vx.boom');
    G.ents.forEach(function (e) { if (!e.dead && e.k !== 'pick' && Math.abs(e.x - x) < r + e.w / 2 && Math.abs(e.y - y) < r + e.h / 2) hurt(e, dmg, 'boom'); });
    if (G.boss && !G.boss.dead && Math.abs(G.boss.x - x) < r + 70 && Math.abs(G.boss.y - y) < r + 12) bossHurt(dmg);
    G.shake = Math.max(G.shake, big ? 6 : 3);
  }

  /* ================= Daño ================= */
  function hurt(e, d, why) {
    if (e.dead) return;
    var T = TIPOS[e.k];
    if (e.k === 'pick' || e.k === 'hueco' || e.k === 'aceite' || e.k === 'wreck' || e.k === 'mia') return;
    e.hp -= d; e.flash = 0.12;
    if (e.hp > 0) { if (VEHI[e.k]) sfx('stone.hit.metal'); return; }
    e.dead = true;
    if (T.fans) addFans(T.fans, e);
    if (e.k === 'zombi') { splat(e.x, e.y); sfx('hit'); return; }
    if (e.k === 'cono') { for (var i = 0; i < 4; i++) G.fx.push({ k: 'chispa', x: e.x, y: e.y, vx: rnd(-60, 160), vy: rnd(-80, 80), t: 0, life: 0.4, c: '#ff6a1c' }); return; }
    if (e.k === 'llanta') { sfx('tire.burst'); return; }
    if (VEHI[e.k]) {
      boom(e.x, e.y, 18, 0, e.k === 'bus' || e.k === 'metro');
      var sz = T.wreck || 'm', cw = ART.chatarra[sz];
      spawn('wreck', e.x, e.y, { w: cw.width - 4, h: cw.height - 6, v: Math.max(0, e.v * 0.15), spr: cw, life: 12 });
      if (Math.random() < 0.5 && e.k !== 'auto') spawn('pick', e.x + 20, clamp(e.y + rnd(-20, 20), ROAD_T + 8, ROAD_B - 8), { v: e.v * 0.3, item: pickItem() });
      if (why === 'choque') { G.choques++; toast(TX.aviso.choque); }
    }
  }
  function splat(x, y) { G.fx.push({ k: 'mancha', x: x, y: y, t: 0, life: 6 }); for (var i = 0; i < 6; i++) G.fx.push({ k: 'chispa', x: x, y: y, vx: rnd(-80, 80), vy: rnd(-80, 80), t: 0, life: 0.35, c: '#7a1d24' }); }
  function addFans(n, e) { G.fans += n; G.fx.push({ k: 'txt', x: e.x, y: e.y - 14, t: 0, life: 0.8, s: '+' + n }); }
  function hurtPlayer(d, why) {
    var p = G.p; d *= D.dmg; G.dmgLog = G.dmgLog || {}; G.dmgLog[why] = (G.dmgLog[why] || 0) + d; if (G.god || G.state !== 'playing' || d <= 0 || (G.boss && G.boss.dead)) return;
    p.hp -= d; p.calmT = 0; p.flash = 0.25; G.shake = Math.max(G.shake, Math.min(7, 2 + d / 3));
    var el = $('hurt'); if (el) { el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }
    sfx(why === 'golpe' ? 'player.hurt' : 'vx.choque', { big: d > 12 });
    if (p.hp <= 0) die();
  }

  /* ================= El jugador ================= */
  var K = {};   // teclas apretadas
  function key(c) { return !!K[c]; }
  function updPlayer(dt) {
    var p = G.p;
    var up = key('KeyW') || key('ArrowUp') || TOUCH.up, dn = key('KeyS') || key('ArrowDown') || TOUCH.down;
    var fw = key('KeyD') || key('ArrowRight') || TOUCH.right, bk = key('KeyA') || key('ArrowLeft') || TOUCH.left;
    var turbo = (key('ShiftLeft') || key('ShiftRight') || TOUCH.turbo) && p.turbo > 1;
    // velocidad
    var SP = PIE.spec(), target = (turbo ? 540 : fw ? 410 : bk ? 190 : p.parado ? 0 : 300) * SP.v;
    if (bk) { p.bkT = (p.bkT || 0) + dt; if (p.bkT > 0.9 && !(G.boss && !G.boss.dead)) { target = 0; p.parado = true; } } else p.bkT = 0;   // A un ratito: baja a 57 km/h; sostenida: se para
    if (fw || turbo) { p.parado = false; p.parar = false; } if (p.parar) { target = 0; p.parado = true; if (p.v < 24) { PIE.bajar(); return; } }
    if (p.slow > 0) { p.slow -= dt; target = Math.min(target, 230); }
    var acc = target > p.v ? (turbo ? 420 : 240) : p.parar ? 620 : 380;
    p.v += clamp(target - p.v, -acc * dt, acc * dt);
    if (turbo) { p.turbo = Math.max(0, p.turbo - 34 * dt); if (Math.random() < 0.6) G.fx.push({ k: 'humo', x: p.x - 24, y: p.y + rnd(-4, 4), t: 0, life: 0.5, c: '#ff6a1c' }); }
    else p.turbo = Math.min(100, p.turbo + 7 * dt);
    // volante
    var steer = (dn ? 1 : 0) - (up ? 1 : 0);
    if (p.slip > 0) { p.slip -= dt; steer += Math.sin(G.t * 9) * 0.9; }
    var vyT = steer * 175 * SP.lat * Math.min(1, p.v / 120);
    p.vy += clamp(vyT - p.vy, -900 * dt, 900 * dt);
    p.y += p.vy * dt; p.x += p.v * dt;
    // muros del zanjón: se raspa
    var lo = ROAD_T + 9, hi = ROAD_B - 9;
    if (p.y < lo || p.y > hi) {
      p.y = clamp(p.y, lo, hi); p.vy = 0;
      if ((p.scrapeT = (p.scrapeT || 0) - dt) <= 0) { p.scrapeT = 0.25; hurtPlayer(2, 'muro'); sfx('prop.hit.metal'); }
      for (var i = 0; i < 2; i++) G.fx.push({ k: 'chispa', x: p.x + rnd(-20, 20), y: p.y < 135 ? ROAD_T : ROAD_B, vx: rnd(-200, -60), vy: rnd(-30, 30), t: 0, life: 0.3, c: '#ffe500' });
    }
    // la isla de la estación
    var st = inStation(p.x + 20) || inStation(p.x - 20);
    if (st && p.y + 8 > ISLA_T && p.y - 8 < ISLA_B) {
      p.y = p.y < (ISLA_T + ISLA_B) / 2 ? ISLA_T - 8 : ISLA_B + 8; p.vy = 0; p.v *= 0.8;
      if (p.hitT <= 0) { hurtPlayer(10, 'muro'); p.hitT = 0.5; }
    }
    // dónde va en la pantalla: más rápido = más adelante
    var sxT = 130 + Math.max(-60, p.v - 300) * 0.42;
    p.sx += (sxT - p.sx) * Math.min(1, dt * 2.5);
    G.cam = p.x - p.sx;
    p.cool -= dt; p.hitT -= dt; p.hornCd -= dt; p.flash -= dt; p.recoil = Math.max(0, (p.recoil || 0) - dt);
    // Papaya y Tranqui: si nadie te toca en 3 s, Don Lucho va parchando la carrocería
    p.calmT = (p.calmT || 0) + dt;
    if (D.regen > 0 && p.calmT > 3 && p.hp < p.max) p.hp = Math.min(p.max, p.hp + D.regen * dt);
    p.ft += dt * p.v / 60; p.frame = (p.ft | 0) % 2;
    // disparo sostenido
    if (key('KeyJ') || key('KeyL') || TOUCH.fw) throwForward();
    if (key('KeyK') || TOUCH.bk) throwBack();
    if (G.mouse.down) throwMouse();
    if (motorLoop && !motorLoop.alive) motorLoop = null;
    if (!motorLoop && (G.t % 1) < dt) motorSound(true);   // el audio se desbloquea con la primera tecla: se reintenta cada segundo
    if (motorLoop) try { motorLoop.set({ speed: (p.v - 150) / 400 }); } catch (e) { /* nada */ }
  }
  function horn() {
    var p = G.p; if (p.hornCd > 0 || G.state !== 'playing') return;
    p.hornCd = D.horn; sfx('vx.bocina');
    var R = D.hornR;
    G.fx.push({ k: 'onda', x: p.x + 10, y: p.y, t: 0, life: 0.45, r: R });
    // v0.20: la bocina ya no es solo para mototaxis: a todos los vehículos los asusta, se abren de costado y se quedan atrás
    var EMPUJE = { moto: [220, 1.1, 140], combi: [170, 0.9, 120], bus: [120, 0.7, 100], metro: [0, 0.6, 110] };   // [empujón de costado, susto (s), frenón]; el articulado no sale del corredor: solo frena
    G.ents.forEach(function (e) {
      if (e.dead) return;
      var dx = e.x - p.x, dy = e.y - p.y; if (dx * dx + dy * dy > R * R) return;
      var q = EMPUJE[e.k];
      if (q) { e.vy = (dy >= 0 ? 1 : -1) * q[0]; e.stun = q[1]; e.v -= q[2]; e.act = null; e.tiro = 0; e.cd = Math.max(e.cd || 0, 1.5 * D.atk); }
      if (e.k === 'zombi') { e.vy = (dy >= 0 ? 1 : -1) * 90; }
    });
  }

  /* ================= IA ================= */
  function updEnt(e, dt) {
    var p = PIE.tgt(), T = TIPOS[e.k];
    e.t += dt; e.flash -= dt; e.hitCd -= dt;
    if (e.life != null) { e.life -= dt; if (e.life <= 0) { e.dead = true; e.gone = true; return; } }
    if (e.k === 'zombi' && G.foot) { PIE.zombi(e, dt); return; }
    if (e.k === 'mia') { if (e.viene) { e.v = clamp((e.viene - e.x) * 2, 0, 220); if (e.v < 4) e.viene = e.v = 0; } e.x += e.v * dt; return; }
    if (e.k === 'zombi') {   // caminan cruzando la pista, hacia la combi si está cerca
      var dz = p.x - e.x; if (Math.abs(dz) < 140) e.vy += clamp(p.y - e.y, -1, 1) * 40 * dt;
      e.vy = clamp(e.vy, -40, 40); e.y = clamp(e.y + e.vy * dt, ROAD_T + 5, ROAD_B - 5); e.x += 12 * dt; return;
    }
    if (e.k === 'llanta') { e.x += e.v * dt; e.y = clamp(e.y + e.vy * dt, ROAD_T + 6, ROAD_B - 6); e.vy *= 0.97; e.rot = (e.rot || 0) + dt * 12; return; }
    if (T.quieto) { e.x += e.v * dt; return; }
    if (e.stun > 0) { e.stun -= dt; e.y = clamp(e.y + e.vy * dt, ROAD_T + e.h / 2, ROAD_B - e.h / 2); e.vy *= 0.92; e.v += (p.v - 30 - e.v) * dt; e.x += e.v * dt; return; }
    var lo = ROAD_T + e.h / 2 + 1, hi = ROAD_B - e.h / 2 - 1;
    if (e.k === 'metro' && !e.libre) { lo = BUS_T + e.h / 2; hi = BUS_B - e.h / 2; }
    var ty = e.y, vT;
    if (e.ai === 'caza') {
      var tx = p.x + e.off;
      var dx = tx - e.x;
      vT = p.v + clamp(dx * 1.4, -140, T.cat * D.catMul);
      if (vT > D.vMax && vT > 300) vT = Math.max(300, D.vMax);   // v0.20: más o menos tu velocidad; acelerando los dejas atrás
      // carril: se pega al costado de la combi
      var want = p.y + e.side * (e.h / 2 + 12);
      if (Math.abs(dx) < 90) ty = want; else ty = p.y;
      if (e.k === 'moto') ty += Math.sin(e.t * 3 + e.ph) * 14;
      // ataque: aviso y embestida de costado
      e.cd -= dt;
      if (!e.act && e.cd <= 0 && Math.abs(e.x - p.x) < 40 + e.w / 2 && Math.abs(e.y - p.y) < 50) { e.act = 'tele'; e.actT = (e.k === 'moto' ? 0.4 : 0.55) * D.tele; e.lungeY = p.y; }
      if (e.k === 'combi') {   // el cobrador tira piedras
        e.cdT = (e.cdT == null ? rnd(1.5, 3) : e.cdT) - dt;
        if (e.cdT <= 0 && Math.abs(e.x - p.x) < 230 && Math.abs(e.x - p.x) > 30) { e.cdT = rnd(2.4, 3.6) * D.atk; e.tiro = 0.5 * D.tele; }
        if (e.tiro > 0) { e.tiro -= dt; if (e.tiro <= 0) enemyThrow(e); }
      }
    } else if (e.ai === 'tapon') {   // va lento adelante y se cruza en tu carril; el micro frena de golpe
      vT = e.vBase || (e.vBase = e.v);
      if (e.x > p.x && e.x - p.x < 320) ty = p.y;
      if (e.k === 'bus' && !e.act && e.x > p.x && e.x - p.x < 170 && Math.abs(e.y - p.y) < 18) { e.act = 'freno'; e.actT = 0.7 * D.tele; }
      if (e.freno > 0) { e.freno -= dt; vT = 60; }
      if (e.x < G.cam - 200) { e.ai = 'caza'; e.off = rnd(-30, 30); e.side = Math.random() < 0.5 ? -1 : 1; e.cd = 2; }
    } else vT = e.v;
    if (e.act === 'tele') { e.actT -= dt; if (e.actT <= 0) { e.act = 'embiste'; e.actT = 0.32; } }
    else if (e.act === 'embiste') { ty = e.lungeY; e.actT -= dt; if (e.actT <= 0) { e.act = null; e.cd = rnd(2.4, 4) * D.atk; } }
    else if (e.act === 'freno') { e.actT -= dt; if (e.actT <= 0) { e.act = null; e.freno = 1.2; toast(TX.aviso.frenazo); } }
    // estaciones: los del corredor pasan por los costados de la isla
    var st = inStation(e.x + e.w / 2 + 40) || inStation(e.x);
    if (st && ty > ISLA_T - e.h / 2 - 2 && ty < ISLA_B + e.h / 2 + 2) ty = ty < 135 ? ISLA_T - e.h / 2 - 3 : ISLA_B + e.h / 2 + 3;
    var lat = e.act === 'embiste' ? 260 : T.lat;
    e.vy = clamp((ty - e.y) * 4, -lat, lat);
    e.y = clamp(e.y + e.vy * dt, lo, hi);
    e.v += clamp(vT - e.v, -400 * dt, 300 * dt);
    e.x += e.v * dt;
  }
  function enemyThrow(e) {
    var p = PIE.tgt(), sx = e.x - 4, sy = e.y + (e.y < p.y ? 9 : -9), t = 0.55;
    var px = p.x + p.v * t, py = p.y;
    G.eshots.push({ x: sx, y: sy, vx: (px - sx) / t, vy: (py - sy) / t, life: 1.0 });
    sfx('throw.generic');
  }

  /* ================= Choques ================= */
  function collide(dt) {
    var p = G.p, pb = pbox();
    for (var i = 0; i < G.ents.length; i++) {
      var e = G.ents[i]; if (e.dead) continue;
      var T = TIPOS[e.k];
      // vehículos de los zombies contra la chatarra, los autos y las llantas
      if (VEHI[e.k] && !T.quieto) {
        for (var j = 0; j < G.ents.length; j++) {
          var o = G.ents[j]; if (o === e || o.dead) continue;
          if ((o.k === 'wreck' || o.k === 'auto' || o.k === 'llanta' || (o.k === 'zombi')) && overlap(e, o)) {
            if (o.k === 'zombi') { hurt(o, 9); continue; }
            if (e.hitCd > 0) continue;
            e.hitCd = 0.4; hurt(e, o.k === 'llanta' ? 6 : 4, 'choque'); if (o.k === 'llanta' || o.k === 'auto') hurt(o, 9, 'choque');
            if (!e.dead) { e.v *= 0.6; e.stun = 0.5; e.vy = (e.y > o.y ? 1 : -1) * 120; }
          }
        }
      }
      if (e.k === 'llanta' || G.foot) continue;   // a pie, los golpes son de Alexander (apie.js)
      if (!overlap(pb, e)) continue;
      if (e.k === 'pick') { e.dead = true; take(e.item); continue; }
      if (e.k === 'cono') { hurt(e, 1); sfx('prop.break.trash'); continue; }
      if (e.k === 'zombi') { hurt(e, 9); hurtPlayer(T.dmg, 'zombi'); continue; }
      if (e.k === 'aceite') { if (p.slip <= 0) { p.slip = 1.1; sfx('glass.crunch'); } continue; }
      if (e.k === 'hueco') { if (e.hitCd <= 0) { e.hitCd = 1; p.slow = 0.4; p.v *= 0.85; hurtPlayer(T.dmg, 'hueco'); sfx('prop.hit.metal'); } continue; }
      // vehículos
      var dx = e.x - p.x, dy = e.y - p.y, ox = (pb.w + e.w) / 2 - Math.abs(dx), oy = (pb.h + e.h) / 2 - Math.abs(dy);
      var m = T.mass || 1, share = m / (m + 1);
      if (oy < ox) {   // de costado
        var s = dy > 0 ? 1 : -1;
        p.y -= s * oy * share; e.y += s * oy * (1 - share);
        p.vy = -s * 110 * share; e.vy = s * 140;
      } else {   // de frente / por detrás
        if (dx > 0) { p.x = e.x - (pb.w + e.w) / 2; var rel = p.v - e.v; p.v = Math.max(e.v - 20, 150); e.v += rel * (1 - share); }
        else { e.x = p.x - (pb.w + e.w) / 2; p.v += 50 / (1 + 1 / m); e.v = p.v - 60; }
      }
      if (e.hitCd <= 0 && p.hitT <= 0) {
        e.hitCd = 1.0; p.hitT = 0.35; G.dmgBy = G.dmgBy || {}; G.dmgBy[e.k] = (G.dmgBy[e.k] || 0) + 1;
        var hard = (e.act === 'embiste' || e.freno > 0) ? 1.4 : 1;
        hurtPlayer(Math.round((T.dmg || 6) * hard * (e.k === 'auto' || e.k === 'wreck' ? 0.8 : 1)), 'choque');
        hurt(e, e.k === 'moto' ? 3 : 2, 'choque');
        for (var c = 0; c < 6; c++) G.fx.push({ k: 'chispa', x: (p.x + e.x) / 2, y: (p.y + e.y) / 2, vx: rnd(-160, 40), vy: rnd(-90, 90), t: 0, life: 0.3, c: '#ffe500' });
      }
    }
    // disparos de Alexander
    for (var k = 0; k < G.shots.length; k++) {
      var sh = G.shots[k]; if (sh.dead) continue;
      var sb = { x: sh.x, y: sh.y, w: 5, h: 5 };
      for (var n = 0; n < G.ents.length; n++) {
        var t = G.ents[n]; if (t.dead || t.mine || t.k === 'pick' || t.k === 'hueco' || t.k === 'aceite' || t.k === 'cono' || t.k === 'wreck' || t.k === 'mia') continue;
        if (overlap(sb, t)) {
          sh.dead = true;
          if (sh.k === 'botella') boom(sh.x, sh.y, 30, 3, false);
          else if (sh.k === 'canon') canonHit(t, sh);
          else { hurt(t, t.k === 'zombi' ? 9 : 1); G.fx.push({ k: 'chispa', x: sh.x, y: sh.y, vx: rnd(-60, 60), vy: rnd(-60, 60), t: 0, life: 0.2, c: '#f2f2f2' }); }
          break;
        }
      }
      var b = G.boss;
      if (!sh.dead && b && !b.dead && b.on && Math.abs(sh.x - b.x) < 74 && Math.abs(sh.y - b.y) < 13) {
        sh.dead = true; if (sh.k === 'botella') boom(sh.x, sh.y, 30, 3, false); else { bossHurt(sh.k === 'canon' ? D.bossDmg : 1); sfx('stone.hit.metal'); if (sh.k === 'canon') impacto(sh.x, sh.y); }
      }
    }
    // llantas tiradas contra el jefe
    if (G.boss && G.boss.on && !G.boss.dead) G.ents.forEach(function (e) {
      if (e.k === 'llanta' && !e.dead && Math.abs(e.x - G.boss.x) < 78 && Math.abs(e.y - G.boss.y) < 16) { e.dead = true; bossHurt(6); sfx('tire.burst'); G.shake = 5; }
    });
    // piedras de los zombies
    if (!G.foot) G.eshots.forEach(function (s) { if (!s.dead && overlap({ x: s.x, y: s.y, w: 6, h: 6 }, pb)) { s.dead = true; hurtPlayer(6, 'golpe'); } });
    // el jefe contra la combi
    var B = G.boss;
    if (B && B.on && !B.dead && overlap(pb, { x: B.x, y: B.y, w: 146, h: 24 }) && p.hitT <= 0) {
      p.hitT = 0.6; var dyb = p.y - B.y; p.y = B.y + (dyb >= 0 ? 1 : -1) * 22; p.vy = (dyb >= 0 ? 1 : -1) * 160;
      hurtPlayer(B.act === 'embiste' || B.act === 'frena' ? 16 : 8, 'choque'); bossHurt(1);
    }
  }
  function impacto(x, y) {
    G.fx.push({ k: 'boom', x: x, y: y, r: 10, t: 0, life: 0.18 });
    for (var i = 0; i < 5; i++) G.fx.push({ k: 'chispa', x: x, y: y, vx: rnd(-90, 90), vy: rnd(-90, 90), t: 0, life: 0.25, c: pick(['#ffe500', '#ff6a1c', '#f2f2f2']) });
  }
  // un cañonazo: daño para que el vehículo caiga en shotsFor(e) tiros, y lo frena (se queda atrás)
  function canonHit(t, sh) {
    impacto(sh.x, sh.y);
    var n = shotsFor(t);
    hurt(t, t.max / n + 0.01);
    if (!t.dead && VEHI[t.k] && !TIPOS[t.k].quieto) {
      t.v -= t.k === 'moto' ? 140 : t.k === 'combi' ? 110 : 80; t.stun = Math.max(t.stun || 0, 0.25);
      if (t.act === 'tele') { t.act = null; t.cd = Math.max(t.cd || 0, 1.2 * D.atk); }   // si te iba a embestir, se le corta
      G.shake = Math.max(G.shake, 1.5);
    }
  }
  function take(it) {
    var p = G.p; sfx('loot.pickup');
    if (it === 'llave') { p.hp = Math.min(p.max, p.hp + 25); toast(TX.aviso.reparar); }
    else if (it === 'botella') { p.bot = Math.min(12, p.bot + 3); toast(TX.aviso.botellas); }
    else if (it === 'llanta') { p.llan = Math.min(6, p.llan + 2); toast(TX.aviso.llantas); }
    else if (it === 'gasolina') { p.turbo = 100; toast(TX.aviso.gasolina); }
    else { G.sencillo += 1 + ((Math.random() * 3) | 0); sfx('loot.coins'); toast(TX.aviso.sencillo); }
  }

  /* ================= El jefe: EL ARTICULADO ================= */
  function bossStart() {
    if (G.boss) return;
    var BOSS_HP = D.bossHp;   // v0.20: según la dificultad (Bravazo: 80, como antes)
    G.boss = { on: true, x: G.cam - 200, y: BUS_LANES[0], v: G.p.v + 120, hp: BOSS_HP, max: BOSS_HP, act: 'llega', actT: 0, flash: 0, t: 0, calls: 0, frame: 0 };
    sfx('vx.bocina', { big: true });
    G.ents.forEach(function (e) { if (e.ai === 'caza' && e.x < G.cam) e.dead = true; });
    sayQueue(TX.jefe.map(function (l) { return { who: l[0], t: l[1] }; }));
    music('horde', 1);
    var hb = $('vxBoss'); if (hb) hb.classList.add('on');
  }
  function bossHurt(d) {
    var B = G.boss; if (!B || B.dead || B.act === 'llega') return;
    B.hp -= d; B.flash = 0.1;
    var f = B.hp / B.max;
    if ((B.calls === 0 && f < 0.66) || (B.calls === 1 && f < 0.33)) { B.calls++; B.next = 'pasajeros'; }
    if (B.hp <= 0) bossDie();
  }
  function bossDie() {
    var B = G.boss; B.dead = true; B.act = 'muere'; B.actT = 1.6; G.fans += 25;
    G.ents.forEach(function (e) { if (e.ai === 'caza') hurt(e, 99); });
    G.eshots.length = 0;
    music('explore', 0.3);
  }
  function updBoss(dt) {
    var B = G.boss, p = G.p; if (!B) return;
    B.t += dt; B.flash -= dt; B.frame = (B.t * 6 | 0) % 2;
    if (B.dead) {
      B.actT -= dt; B.v += (p.v - 80 - B.v) * dt; B.x += B.v * dt;
      if (Math.random() < dt * 14) boom(B.x + rnd(-70, 70), B.y + rnd(-10, 10), 14, 0, Math.random() < 0.3);
      if (B.actT <= 0 && !B.wrecked) { B.wrecked = true; B.on = false; spawn('wreck', B.x, B.y, { w: 72, h: 20, v: B.v * 0.2, spr: ART.chatarra.l, life: 8 }); boom(B.x, B.y, 40, 0, true); G.p.hp = G.p.max; var hx = $('vxBoss'); if (hx) hx.classList.remove('on'); PIE.salida(); }
      return;
    }
    var ty = B.y, vT = p.v, hi = ROAD_B - 13, lo = ROAD_T + 13;
    B.actT -= dt;
    switch (B.act) {
      case 'llega':
        vT = p.v + clamp((p.x - 40 - B.x) * 1.2, -100, 200); ty = BUS_LANES[0];
        if (Math.abs(B.x - (p.x - 40)) < 30) { B.act = 'pausa'; B.actT = 1.2; }
        break;
      case 'pausa':   // lo sigue de costado
        vT = p.v + clamp((p.x - 30 - B.x) * 1.5, -160, 160); ty = clamp(p.y + (p.y > 135 ? -40 : 40), lo, hi);
        if (B.actT <= 0) {
          var n = B.next || pick(['embiste', 'embiste', 'frena', 'ventanas']); B.next = null; B.act = n;
          if (n === 'embiste') { B.actT = 0.85 * D.bossTele; B.tele = true; B.ty = p.y; }
          else if (n === 'frena') { B.actT = 2.6; B.phase = 0; }
          else if (n === 'ventanas') { B.actT = 1.6; B.volleys = 0; B.vt = 0.6; }
          else if (n === 'pasajeros') { B.actT = 1.2; summon(); }
        }
        break;
      case 'embiste':
        vT = p.v + clamp((p.x - B.x) * 1.6, -160, 160);
        if (B.tele) { ty = B.y; if (B.actT <= 0) { B.tele = false; B.actT = 0.55; sfx('vx.bocina', { big: true }); } }
        else { ty = B.ty; if (B.actT <= 0) { B.act = 'pausa'; B.actT = rnd(1.0, 1.6) * D.atk; } }
        break;
      case 'frena':   // se adelanta, se mete en tu carril, prende las luces y frena
        if (B.phase === 0) { vT = p.v + clamp((p.x + 190 - B.x) * 1.5, -100, 260); ty = p.y; if (B.x > p.x + 160) { B.phase = 1; B.pt = 0.8; } }
        else if (B.phase === 1) { vT = p.v; ty = B.y; B.pt -= dt; if (B.pt <= 0) { B.phase = 2; B.pt = 1.4; toast(TX.aviso.frenazo); } }
        else { vT = 70; ty = B.y; B.pt -= dt; if (B.pt <= 0 || B.x < p.x - 220) { B.act = 'pausa'; B.actT = 1.4; } }
        if (B.actT < -4) { B.act = 'pausa'; B.actT = 1; }
        break;
      case 'ventanas':   // los pasajeros tiran piedras por las ventanas, en abanico
        vT = p.v + clamp((p.x - 30 - B.x) * 1.5, -160, 160); ty = clamp(p.y + (p.y > 135 ? -46 : 46), lo, hi);
        B.vt -= dt;
        if (B.vt <= 0 && B.volleys < 2) {
          B.volleys++; B.vt = 0.75;
          for (var i = -2; i <= 2; i++) { var sx = B.x + i * 26, sy = B.y + (p.y > B.y ? 12 : -12), dirY = p.y > B.y ? 1 : -1; G.eshots.push({ x: sx, y: sy, vx: p.v + i * 40, vy: dirY * 170, life: 1.2 }); }
          sfx('throw.generic');
        }
        if (B.actT <= 0) { B.act = 'pausa'; B.actT = 1.2 * D.atk; }
        break;
      case 'pasajeros':
        vT = p.v + clamp((p.x - 60 - B.x) * 1.5, -160, 160); ty = B.y;
        if (B.actT <= 0) { B.act = 'pausa'; B.actT = 1.5; }
        break;
    }
    var lat = B.act === 'embiste' && !B.tele ? 300 : 80;
    B.vy = clamp((ty - B.y) * 4, -lat, lat);
    B.y = clamp(B.y + B.vy * dt, lo, hi);
    B.v += clamp(vT - B.v, -360 * dt, 300 * dt);
    B.x += B.v * dt;
    if (B.act !== 'frena' && B.x > p.x + 260) B.x = p.x + 260;
    // aplasta lo que se le cruza
    G.ents.forEach(function (e) { if (!e.dead && e.k !== 'pick' && e.k !== 'hueco' && e.k !== 'aceite' && Math.abs(e.x - B.x) < 75 + e.w / 2 && Math.abs(e.y - B.y) < 12 + e.h / 2) { if (e.k === 'wreck') { e.dead = true; bossHurt(3); boom(e.x, e.y, 16, 0); } else if (e.ai !== 'caza') hurt(e, 99); } });
  }
  function summon() {
    if (G.boss) G.boss.flash = 0.3;
    var l = TX.jefeMitad; say(l[0], l[1]);
    for (var i = 0; i < 3; i++) setTimeout(function () { if (G.state === 'playing' && G.boss && !G.boss.dead) chaser('moto'); }, 300 + i * 450);
    setTimeout(function () { if (G.state === 'playing' && G.boss && !G.boss.dead) chaser('combi'); }, 1500);
  }

  /* ================= Avisos y diálogos ================= */
  function toast(s) {
    var box = $('toasts'); if (!box) return;
    var d = document.createElement('div'); d.className = 'toast vx-toast'; d.textContent = s; box.appendChild(d);
    setTimeout(function () { try { box.removeChild(d); } catch (e) { /* nada */ } }, 2200);
    while (box.children.length > 3) box.removeChild(box.firstChild);
  }
  var SAY = { q: [], t: 0 };
  function say(who, t, dato) { SAY.q.push({ who: who, t: t, dato: dato }); }
  function sayQueue(a) { a.forEach(function (l) { say(l.who, l.t, l.dato); }); }
  function updSay(dt) {
    var box = $('vxSay'); if (!box) return;
    if (SAY.t > 0) { SAY.t -= dt; if (SAY.t <= 0) box.classList.remove('on'); return; }
    if (!SAY.q.length) return;
    var l = SAY.q.shift();
    $('vxSayWho').textContent = l.who; $('vxSayTxt').textContent = l.t;
    box.classList.toggle('dato', !!l.dato);
    box.classList.add('on'); SAY.t = 2.2 + l.t.length * 0.045;
    if (l.dato) G.datos[l.dato] = true;
    sfx('dlg.blip');
  }
  // caja de diálogo que para el juego (intro y final)
  var DLG = { lines: null, i: 0, done: null };
  function dialog(lines, done) {
    DLG.lines = lines; DLG.i = 0; DLG.done = done; setState('intro'); showLine();
  }
  function showLine() { var l = DLG.lines[DLG.i]; $('introWho').textContent = l[0]; $('introText').textContent = l[1]; sfx('dlg.blip'); }
  function nextLine() {
    if (!DLG.lines) return;
    DLG.i++; sfx('dlg.next');
    if (DLG.i >= DLG.lines.length) { var d = DLG.done; DLG.lines = null; if (d) d(); return; }
    showLine();
  }

  /* ================= Estados ================= */
  function setState(s) { G.state = s; document.body.setAttribute('data-state', s); ['title', 'intro', 'pause', 'death', 'win'].forEach(function (id) { var el = $(id); if (el) el.classList.toggle('on', (s === 'title' && id === 'title') || (s === 'intro' && id === 'intro') || (s === 'paused' && id === 'pause') || (s === 'dead' && id === 'death') || (s === 'won' && id === 'win')); }); }
  function music(m, i) { try { ACH.audio.music.setMood(m); ACH.audio.music.setIntensity(i); } catch (e) { /* sin música */ } }
  function resetRun(cpIdx, keepAmmo) {
    readDif();
    var c = CPS[cpIdx] || CPS[0], old = G.p;
    G.p = newPlayer(c.x);
    if (keepAmmo && old) { G.p.bot = Math.max(old.bot, 4); G.p.llan = Math.max(old.llan, 2); }
    G.cp = cpIdx; G.ents = []; G.shots = []; G.eshots = []; G.fx = []; G.spawn = {}; G.boss = null; G.cam = c.x - 150;
    G.foot = null; G.meta = null; G.fase = 'manejar'; G.pieHp = 100; G.llaves = 0; G.combiHp = 100; G.corrida = (G.corrida || 0) + 1;
    PUENTES.forEach(function (b) { b.dropped = b.x < c.x + 200; b.cpDone = b.x <= c.x; });
    G.ruta = 0; while (G.ruta < TX.ruta.length && TX.ruta[G.ruta].at < c.x) G.ruta++;
    var hb = $('vxBoss'); if (hb) hb.classList.remove('on');
    SAY.q = []; SAY.t = 0; var sb = $('vxSay'); if (sb) sb.classList.remove('on');
  }
  function startGame() {
    try { if (ACH.audio && ACH.audio.unlock) ACH.audio.unlock(); } catch (e) { /* nada */ }
    sfx('game.start');
    var jump = (/[?&]vx=([a-z]+)/.exec(location.search || '') || [])[1];
    var ci = 0; CPS.forEach(function (c, i) { if (c.id === jump) ci = i; });
    resetRun(ci, false);
    G.timePlayed = 0; G.fans = 0; G.deaths = 0; G.choques = 0; G.datos = {};
    if (ci > 0) { play(); return; }
    dialog(TX.intro, function () { play(); G.p.x = 150; G.cam = 0; PIE.bajar(); G.fase = 'subir'; G.foot.x = 78; G.foot.y = 201; });   // se empieza a pie, junto a la combi
  }
  function play() { setState('playing'); music('chase', 0.75); motorSound(true); sfx('vx.bocina'); }
  function die() {
    G.deaths++; setState('dead'); G.deadT = 0;
    boom(PIE.tgt().x, PIE.tgt().y, 30, 0, true); motorSound(false); sfx('player.death');
  }
  function respawn() { resetRun(G.cp, true); setState('playing'); music('chase', 0.75); motorSound(true); sfx('player.respawn'); }
  function outro() {
    if (G.state !== 'playing') return;
    motorSound(false);
    dialog(TX.fin, win);
  }
  function win() {
    setState('won'); G.wonT = 0; sfx('win');
    try { if (ACH.viaje && ACH.viaje.setDone) ACH.viaje.setDone('viaexpresa'); } catch (e) { /* nada */ }
    $('winTime').textContent = fmtTime(G.timePlayed); $('winFans').textContent = G.fans; $('winDeaths').textContent = G.deaths;
    $('winDatos').textContent = Object.keys(G.datos).length + ' / ' + TX.totalDatos;
    $('winGo').textContent = tr(canTravel() ? (ACH.viaje.PAGES.lince ? 'ENTER — A LINCE' : 'ENTER — VOLVER AL MAPA') : 'ENTER para jugar de nuevo');   // LINCE.md: la radio manda a Lince
  }
  function fmtTime(s) { s = Math.round(s); return ((s / 60) | 0) + ':' + ('0' + (s % 60)).slice(-2); }
  function canTravel() { var V = ACH.viaje; return !!(V && V.go && V.PAGES && V.PAGES.main); }
  function carryOut() {
    var k = null; try { k = carryIn ? JSON.parse(JSON.stringify(carryIn)) : null; } catch (e) { k = null; }
    if (!k) k = { hp: 100, fans: 0, deaths: 0 };
    k.fans = (k.fans || 0) + G.fans; k.deaths = (k.deaths || 0) + G.deaths;
    return k;
  }
  var leaving = false;
  function toMap(won) {
    if (leaving) return; var V = ACH.viaje;
    if (!canTravel()) { setState('title'); return; }
    leaving = true; motorSound(false);
    var k = carryOut();
    if (won && V.PAGES.lince) {   // LINCE.md §1: al ganar, la combi sigue a Lince (como San Felipe → Pueblo Libre)
      try { if (ACH.partida && ACH.partida.save) ACH.partida.save({}, { force: true, level: 'lince', page: 'lince', fresh: true, carry: k }); } catch (e) { /* nada */ }
      if (V.go('lince', k, { from: 'viaexpresa' }) === false) leaving = false;
      return;
    }
    try { if (ACH.partida && ACH.partida.save) ACH.partida.save({}, won ? { force: true, level: 'mapa', page: 'main', fresh: true, carry: k } : { force: true, level: 'viaexpresa', page: 'viaexpresa', fresh: true, carry: k }); } catch (e) { /* nada */ }
    if (V.go('main', k, { mapa: true, from: 'viaexpresa' }) === false) leaving = false;
  }

  /* ================= Bucle ================= */
  function update(dt) {
    G.t += dt;
    if (G.state === 'dead') { G.deadT += dt; updFx(dt); if (G.deadT > 2.4) respawn(); return; }
    if (G.state === 'won') { G.wonT += dt; return; }
    if (G.state !== 'playing') return;
    G.timePlayed += dt;
    if (G.foot) { PIE.paso(dt); G.p.cool -= dt; } else updPlayer(dt);
    if (G.state !== 'playing') return;
    PIE.estaciones(); PIE.llega(dt); if (G.state !== 'playing') return;
    // puntos de control y pistas
    PUENTES.forEach(function (b) {
      if (!b.cpDone && G.p.x > b.x) { b.cpDone = true; if (b.cp) { for (var i = 0; i < CPS.length; i++) if (CPS[i].id === b.cp) G.cp = Math.max(G.cp, i); toast(tr(TX.aviso.cp) + ' · ' + b.n); sfx('rest'); } }
      if (!b.warned && G.p.y > BUS_T && G.p.y < BUS_B && b.est.x0 - G.p.x < 520 && b.est.x0 > G.p.x) { b.warned = true; toast(TX.aviso.estacion); }
    });
    while (G.ruta < TX.ruta.length && G.p.x >= TX.ruta[G.ruta].at) { var r = TX.ruta[G.ruta++]; say(r.who, r.t, r.dato); }
    if (G.p.x >= LEN && !G.boss && !G.foot) { bossStart(); for (var i = 0; i < CPS.length; i++) if (CPS[i].id === 'jefe') G.cp = i; }
    spawner(dt); bridgeDrops();
    for (var n = 0; n < G.ents.length; n++) updEnt(G.ents[n], dt);
    updBoss(dt);
    G.shots.forEach(function (s) {
      s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (s.life <= 0 || s.y < ROAD_T - 6 || s.y > ROAD_B + 6) { s.dead = true; if (s.k === 'botella') boom(s.x, clamp(s.y, ROAD_T + 4, ROAD_B - 4), 30, 3, false); }
    });
    G.eshots.forEach(function (s) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; if (s.life <= 0) s.dead = true; });
    collide(dt);
    G.ents = G.ents.filter(function (e) { if (e.x < G.cam - 420 || e.x > G.cam + W + 900) return false; return !e.dead; });
    G.shots = G.shots.filter(function (s) { return !s.dead; });
    G.eshots = G.eshots.filter(function (s) { return !s.dead; });
    updFx(dt); updSay(dt);
    G.shake = Math.max(0, G.shake - dt * 14);
  }
  function updFx(dt) {
    G.fx.forEach(function (f) {
      f.t += dt; if (f.vx != null) { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.94; f.vy *= 0.94; }
      if (f.k === 'cae' && f.t >= f.life) { f.dead = true; spawn('zombi', f.x, f.y, { v: 0, vy: rnd(-12, 12) }); }
    });
    G.fx = G.fx.filter(function (f) { return !f.dead && f.t < f.life; });
  }

  /* ================= Dibujo ================= */
  var cv, cx;
  function hash(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  // Fuera del zanjón: los techos de Lima vistos de arriba (azoteas de ladrillo y cemento, tanques de agua negros, fierros
  // de la casa que «algún día» crece otro piso, tendales con ropa), ficus, postes y paneles con avisos limeños.
  var AVISOS = ['POLLO A LA BRASA', 'CEVICHE · LECHE DE TIGRE', 'CHIFA', 'SE VENDE ESTE TERRENO', 'CHICHA MORADA', 'MENÚ S/ 12', 'TODO A S/ 5', 'ANTICUCHOS'];
  var PINTAS = [['VOTA', '#d8202c'], ['¡NO AL ALZA!', '#d8202c'], ['ALIANZA', '#1f3c8a'], ['LA U', '#a8201c'], ['PERÚ', '#d8202c'], ['CHALACO', '#1f3c8a']];
  var ROOFS = ['#9c7a5e', '#8f8578', '#a8664a', '#7d7468', '#b08a68', '#6f8a8a'];
  function drawSlope(y0, y1, top) {
    if (y1 <= y0) return;
    var cell = 30, i0 = Math.floor(G.cam / cell), k = top ? 0 : 999;
    // azoteas: una casa por celda, de colores de ladrillo y cemento
    for (var i = i0 - 1; i < i0 + W / cell + 2; i++) {
      var h = hash(i + k), sx = Math.round(i * cell - G.cam);
      cx.fillStyle = ROOFS[(h * 97 | 0) % ROOFS.length]; cx.fillRect(sx, y0, cell - 1, y1 - y0);
      cx.fillStyle = 'rgba(0,0,0,.28)'; cx.fillRect(sx + cell - 2, y0, 1, y1 - y0);                    // pared medianera
      cx.fillStyle = 'rgba(255,255,255,.08)'; cx.fillRect(sx, y0, cell - 1, 1);
      var ty = top ? y0 + 3 : y0 + 6, h2 = hash(i * 3.3 + k + 5);
      if (h2 < 0.45) {        // tanque de agua negro (cilindro visto de arriba) con su tapa
        var tx = sx + 4 + (h2 * 30 | 0) % 14;
        cx.fillStyle = '#131015'; cx.fillRect(tx, ty, 7, 7); cx.fillStyle = '#26232a'; cx.fillRect(tx + 1, ty + 1, 5, 5); cx.fillStyle = '#3e3a42'; cx.fillRect(tx + 2, ty + 2, 2, 2);
      } else if (h2 < 0.7) {  // fierros de construcción que asoman en las esquinas
        cx.fillStyle = '#5a3a2a'; [[1, 1], [cell - 4, 1], [1, y1 - y0 - 3], [cell - 4, y1 - y0 - 3]].forEach(function (q) { cx.fillRect(sx + q[0], y0 + q[1], 1, 2); cx.fillRect(sx + q[0] + 1, y0 + q[1], 1, 1); });
        cx.fillStyle = '#c9c2b4'; cx.fillRect(sx + 9, ty + 2, 8, 4); cx.fillStyle = '#a8a397'; cx.fillRect(sx + 9, ty + 5, 8, 1);   // bolsas de cemento
      } else if (h2 < 0.85) { // tendal con ropa de colores
        cx.fillStyle = '#d8d4c8'; cx.fillRect(sx + 3, ty + 3, cell - 7, 1);
        for (var r = 0; r < 4; r++) { cx.fillStyle = pick2(['#d8202c', '#f4efe6', '#2a6ec8', '#ffe500', '#ff2e88'], i + r); cx.fillRect(sx + 4 + r * 5, ty + 4, 3, 3); }
      }
      if (h > 0.93) {         // la bandera del Perú en la azotea (rojo, blanco, rojo)
        cx.fillStyle = '#131015'; cx.fillRect(sx + cell - 8, ty - 1, 1, 9);
        cx.fillStyle = '#d8202c'; cx.fillRect(sx + cell - 7, ty - 1, 2, 5); cx.fillStyle = '#f4efe6'; cx.fillRect(sx + cell - 5, ty - 1, 2, 5); cx.fillStyle = '#d8202c'; cx.fillRect(sx + cell - 3, ty - 1, 2, 5);
      }
    }
    // paneles publicitarios (uno cada tanto, sin pisarse) y, en lo que queda libre, ficus y postes
    cx.font = '6px Silkscreen, monospace';
    var cb = 190, b0 = Math.floor(G.cam / cb), boards = [];
    for (var bj = b0 - 1; bj < b0 + W / cb + 2; bj++) {
      var hb = hash(bj * 4.1 + k + 13); if (hb > 0.5) continue;
      var txt = AVISOS[(hb * 1000 | 0) % AVISOS.length], aw = Math.min(cb - 30, Math.ceil(cx.measureText(txt).width) + 12);
      var bx0 = Math.round(bj * cb - G.cam + 10 + (hb * 60 | 0)), ay = top ? y1 - 12 : y0 + 2;
      boards.push([bx0 - 18, bx0 + aw + 4]);
      cx.fillStyle = '#131015'; cx.fillRect(bx0 - 1, ay - 1, aw + 2, 11); cx.fillStyle = '#ffe500'; cx.fillRect(bx0, ay, aw, 9);
      cx.fillStyle = '#d8202c'; cx.fillRect(bx0, ay + 7, aw, 2);
      cx.fillStyle = '#131015'; cx.textAlign = 'center'; cx.fillText(txt, bx0 + aw / 2, ay + 6); cx.textAlign = 'left';
    }
    var c2 = 72, j0 = Math.floor(G.cam / c2);
    for (var j = j0 - 2; j < j0 + W / c2 + 2; j++) {
      var hj = hash(j * 1.7 + k + 31), px = Math.round(j * c2 - G.cam);
      var free = boards.every(function (q) { return px + 16 < q[0] || px > q[1]; });
      if (!free) continue;
      if (hj < 0.4) {         // ficus visto de arriba
        var fy = top ? y0 + 4 : y0 + 5;
        cx.fillStyle = '#131015'; cx.fillRect(px - 1, fy - 1, 16, 14); cx.fillStyle = '#2f5a2a'; cx.fillRect(px, fy, 14, 12); cx.fillStyle = '#4a8a3a'; cx.fillRect(px + 2, fy + 1, 7, 5);
      } else if (hj < 0.55) { // poste de luz
        var py = top ? y1 - 4 : y0 + 1; cx.fillStyle = '#6b6570'; cx.fillRect(px, py, 3, 3); cx.fillStyle = '#fff3b0'; cx.fillRect(px + 1, py + 1, 1, 1);
      }
    }
  }
  // pintas en el muro del zanjón: propaganda electoral y barras pintadas a brocha, letras grandes sobre cal blanca
  function drawPintas() {
    var c3 = 150, j0 = Math.floor(G.cam / c3);
    cx.font = '6px Silkscreen, monospace';
    [[TOP_WALL, 0], [ROAD_B, 77]].forEach(function (wl) {
      for (var j = j0 - 1; j < j0 + W / c3 + 2; j++) {
        var hp = hash(j * 2.9 + wl[1] + 7); if (hp > 0.55) continue;
        var pn = PINTAS[(hp * 1000 | 0) % PINTAS.length], px = Math.round(j * c3 - G.cam + 20), pw = pn[0].length * 5 + 8;
        cx.fillStyle = '#ece6d6'; cx.fillRect(px, wl[0] + 1, pw, 6);
        cx.fillStyle = pn[1]; cx.fillText(pn[0], px + 4, wl[0] + 6);
      }
    });
  }
  function pick2(a, i) { return a[Math.abs(i) % a.length]; }
  function drawRoad() {
    var c = G.cam;
    drawSlope(0, TOP_WALL, true); drawSlope(BOT_WALL, H, false);
    // muros de concreto
    cx.fillStyle = '#8f8a80'; cx.fillRect(0, TOP_WALL, W, ROAD_T - TOP_WALL); cx.fillRect(0, ROAD_B, W, BOT_WALL - ROAD_B);
    cx.fillStyle = '#6e6960'; cx.fillRect(0, ROAD_T - 2, W, 2); cx.fillRect(0, ROAD_B, W, 2);
    cx.fillStyle = '#a8a397'; for (var x = -(c % 48); x < W; x += 48) { cx.fillRect(x, TOP_WALL, 1, ROAD_T - TOP_WALL - 2); cx.fillRect(x, ROAD_B + 2, 1, BOT_WALL - ROAD_B - 2); }
    drawPintas();
    // asfalto
    cx.fillStyle = '#3a373e'; cx.fillRect(0, ROAD_T, W, MED_T - ROAD_T); cx.fillRect(0, MED_B, W, ROAD_B - MED_B);
    cx.fillStyle = '#34323a'; cx.fillRect(0, BUS_T, W, BUS_B - BUS_T);   // el corredor: concreto más oscuro
    cx.fillStyle = 'rgba(255,255,255,.03)'; for (var g = -(c % 23); g < W; g += 23) cx.fillRect(g, ROAD_T, 1, ROAD_B - ROAD_T);
    // rayas de carril
    var off = -(c % 40);
    cx.fillStyle = '#d8d4c8';
    [52, 74, 196, 218].forEach(function (y) { for (var x = off; x < W; x += 40) cx.fillRect(x, y, 18, 2); });
    // bermas del corredor: sardinel amarillo y negro
    [MED_T, BUS_B].forEach(function (y) { for (var x = -(c % 16); x < W; x += 16) { cx.fillStyle = '#ffe500'; cx.fillRect(x, y, 8, 4); cx.fillStyle = '#131015'; cx.fillRect(x + 8, y, 8, 4); } });
    cx.fillStyle = '#f2f2f2'; cx.fillRect(0, BUS_T + 1, W, 1); cx.fillRect(0, BUS_B - 2, W, 1);
    for (var x2 = off; x2 < W; x2 += 40) cx.fillRect(x2, 134, 14, 2);
    // «SOLO BUS» pintado
    var sb = 520, i0 = Math.floor(c / sb);
    cx.font = '8px Silkscreen, monospace'; cx.fillStyle = 'rgba(242,242,242,.55)';
    for (var i = i0; i < i0 + 3; i++) { var sx = i * sb - c + 200; if (sx > -60 && sx < W) { cx.fillText('SOLO BUS', sx, 120); cx.fillText('SOLO BUS', sx, 160); } }
  }
  function drawStations() {
    PUENTES.forEach(function (b) {
      var s = b.est, sx = s.x0 - G.cam; if (sx > W || sx + EST_W < 0) return;
      var img = s.img || (s.img = ART.estacion(EST_W));
      cx.drawImage(img, Math.round(sx), ISLA_T - 13);
      cx.fillStyle = '#131015'; cx.fillRect(Math.round(sx) + 40, ISLA_T - 2, 90, 9);
      cx.font = '6px Silkscreen, monospace'; cx.fillStyle = '#f2f2f2'; cx.textAlign = 'center'; cx.fillText(s.n.slice(0, 26), Math.round(sx) + 85, ISLA_T + 5); cx.textAlign = 'left';
    });
  }
  function drawBridges() {
    PUENTES.forEach(function (b) {
      var sx = Math.round(b.x - G.cam - BRIDGE_W / 2); if (sx > W || sx + BRIDGE_W < 0) return;
      cx.fillStyle = 'rgba(0,0,0,.35)'; cx.fillRect(sx + 8, ROAD_T, BRIDGE_W, ROAD_B - ROAD_T);   // sombra
      cx.fillStyle = '#131015'; cx.fillRect(sx - 1, 0, BRIDGE_W + 2, H);
      cx.fillStyle = '#9b968b'; cx.fillRect(sx, 0, BRIDGE_W, H);
      cx.fillStyle = '#4a474e'; cx.fillRect(sx + 6, 0, BRIDGE_W - 12, H);   // pista de arriba
      cx.fillStyle = '#d8d4c8'; for (var y = (G.t * 0) | 0; y < H; y += 18) cx.fillRect(sx + BRIDGE_W / 2 - 1, y, 2, 9);
      cx.fillStyle = '#6e6960'; cx.fillRect(sx, 0, 3, H); cx.fillRect(sx + BRIDGE_W - 3, 0, 3, H);   // barandas
      // letrero verde
      cx.fillStyle = '#131015'; cx.fillRect(sx - 14, 6, BRIDGE_W + 28, 15); cx.fillStyle = '#1d6b3a'; cx.fillRect(sx - 13, 7, BRIDGE_W + 26, 13);
      cx.font = '7px Silkscreen, monospace'; cx.fillStyle = '#f2f2f2'; cx.textAlign = 'center';
      var n = b.n.length > 14 ? b.n.replace('AV. ', '') : b.n; cx.fillText(n, sx + BRIDGE_W / 2, 16); cx.textAlign = 'left';
      if (b.cp) { cx.fillStyle = '#ffe500'; cx.fillRect(sx + 2, ROAD_B - 6, BRIDGE_W - 4, 3); }
    });
    // puentes peatonales (cada ~1,9 km de pista, lejos de los puentes grandes), con su banderola de aviso al medio
    var PP = 1900, k0 = Math.floor(G.cam / PP);
    for (var k = k0; k <= k0 + 1; k++) {
      var bx = k * PP + 950; if (bx <= 0 || bx > LEN + 2000) continue;
      var near = false; PUENTES.forEach(function (b) { if (Math.abs(b.x - bx) < 500 || Math.abs(b.est.x0 + EST_W / 2 - bx) < 200) near = true; });
      if (near) continue;
      var px = Math.round(bx - G.cam); if (px < -30 || px > W + 30) continue;
      cx.fillStyle = 'rgba(0,0,0,.3)'; cx.fillRect(px + 5, ROAD_T, 12, ROAD_B - ROAD_T);
      cx.fillStyle = '#131015'; cx.fillRect(px - 1, 0, 14, H);
      cx.fillStyle = '#a8a397'; cx.fillRect(px, 0, 12, H); cx.fillStyle = '#6e6960'; cx.fillRect(px, 0, 1, H); cx.fillRect(px + 11, 0, 1, H);
      cx.fillStyle = '#8f8a80'; for (var yy = 0; yy < H; yy += 4) cx.fillRect(px + 2, yy, 8, 1);
      // banderola sobre el corredor
      var txt = AVISOS[Math.abs(k) % AVISOS.length], bw2 = txt.length * 5 + 10, by = BUS_T - 14;
      var bl = Math.round(px + 6 - bw2 / 2);
      cx.fillStyle = '#131015'; cx.fillRect(bl - 1, by - 1, bw2 + 2, 12); cx.fillStyle = '#ffe500'; cx.fillRect(bl, by, bw2, 10);
      cx.fillStyle = '#d8202c'; cx.fillRect(bl, by + 8, bw2, 2);
      cx.font = '6px Silkscreen, monospace'; cx.fillStyle = '#131015'; cx.textAlign = 'center'; cx.fillText(txt, px + 6, by + 7); cx.textAlign = 'left';
    }
  }
  function spr(img, x, y, flip) {
    var sx = Math.round(x - G.cam - img.width / 2), sy = Math.round(y - img.height / 2);
    if (sx > W + 10 || sx + img.width < -10) return;
    if (flip) { cx.save(); cx.translate(sx + img.width, sy); cx.scale(-1, 1); cx.drawImage(img, 0, 0); cx.restore(); }
    else cx.drawImage(img, sx, sy);
  }
  function whiteFlash(img, x, y) {
    var sx = Math.round(x - G.cam - img.width / 2), sy = Math.round(y - img.height / 2);
    cx.save(); cx.globalAlpha = 0.6; cx.globalCompositeOperation = 'lighter'; cx.drawImage(img, sx, sy); cx.drawImage(img, sx, sy); cx.restore();
  }
  function shadow(x, y, w, h) { cx.fillStyle = 'rgba(0,0,0,.3)'; cx.fillRect(Math.round(x - G.cam - w / 2 + 3), Math.round(y - h / 2 + 3), w, h); }
  function drawEnt(e) {
    var img;
    if (e.k === 'zombi') { img = ART.zombi[e.var % 4][((e.t * 6) | 0) % 2]; spr(img, e.x, e.y); return; }
    if (e.k === 'cono') { spr(ART.cono, e.x, e.y); return; }
    if (e.k === 'hueco') { spr(ART.hueco, e.x, e.y); return; }
    if (e.k === 'aceite') { spr(ART.aceite, e.x, e.y); return; }
    if (e.k === 'pick') { var bob = Math.sin(G.t * 6 + e.ph) * 1.5; shadow(e.x, e.y + 2, 12, 10); spr(ART.pick[e.item], e.x, e.y + bob); return; }
    if (e.k === 'llanta') { spr(ART.llanta[((e.rot || 0) | 0) % 2], e.x, e.y); return; }
    if (e.k === 'wreck') { img = e.spr; shadow(e.x, e.y, img.width - 2, img.height - 4); spr(img, e.x, e.y); if (Math.random() < 0.3) G.fx.push({ k: 'humo', x: e.x + rnd(-8, 8), y: e.y, t: 0, life: 0.9, c: '#3a3540' }); return; }
    img = e.k === 'mia' ? PIE.sprite(e.veh, e.vr | 0, 0) : TIPOS[e.k].spr(e);
    shadow(e.x, e.y, img.width - 2, img.height - 4);
    spr(img, e.x, e.y);
    if (e.flash > 0) whiteFlash(img, e.x, e.y);
    var sx = Math.round(e.x - G.cam), sy = Math.round(e.y - img.height / 2);
    if (e.act === 'tele' || e.tiro > 0) { warnMark(sx, sy - 6, e.tiro > 0 ? '#ffe500' : '#ff2e88'); }
    if (e.act === 'freno' || e.freno > 0) { cx.fillStyle = (G.t * 10 | 0) % 2 ? '#ff2040' : '#7a1020'; cx.fillRect(sx - img.width / 2, Math.round(e.y) - 8, 2, 4); cx.fillRect(sx - img.width / 2, Math.round(e.y) + 4, 2, 4); if (e.act === 'freno') warnMark(sx - img.width / 2 - 6, sy - 6, '#ff2040'); }
    if (e.hp < e.max && e.max > 2 && VEHI[e.k]) { cx.fillStyle = '#131015'; cx.fillRect(sx - 10, sy - 4, 20, 3); cx.fillStyle = '#ff2e88'; cx.fillRect(sx - 9, sy - 3, Math.max(0, 18 * e.hp / e.max), 1); }
  }
  function warnMark(x, y, c) {
    if ((G.t * 8 | 0) % 2) return;
    cx.fillStyle = '#131015'; cx.fillRect(x - 3, y - 9, 7, 11); cx.fillStyle = c; cx.fillRect(x - 2, y - 8, 5, 6); cx.fillRect(x - 2, y - 1, 5, 2);
    cx.fillStyle = '#131015'; cx.fillRect(x, y - 7, 1, 4); cx.fillRect(x, y - 1, 1, 1);
  }
  function drawPlayer() {
    var p = G.p, img = PIE.sprite(p.veh, p.vr | 0, p.frame);
    if (G.state === 'dead') return;
    shadow(p.x, p.y, img.width - 2, img.height - 4);
    var tilt = clamp(p.vy / 175, -1, 1) * 0.06;
    var sx = Math.round(p.x - G.cam), sy = Math.round(p.y);
    cx.save(); cx.translate(sx, sy); cx.rotate(tilt); cx.drawImage(img, -img.width / 2, -img.height / 2); cx.restore();
    if (p.flash > 0 && (G.t * 20 | 0) % 2) whiteFlash(img, p.x, p.y);
    if (p.veh && p.veh !== 'combi') { mira(); return; }
    // el cañón del techo: base negra y el tubo apuntando adonde fue el último tiro
    var ax = p.aimX == null ? 1 : p.aimX, ay = p.aimY || 0, rc = p.recoil > 0 ? -2 : 0, tx0 = sx, ty0 = sy - 1;
    cx.fillStyle = '#131015'; cx.fillRect(tx0 - 4, ty0 - 4, 9, 8);
    cx.fillStyle = '#5a5560'; cx.fillRect(tx0 - 3, ty0 - 3, 7, 6);
    for (var k = 2; k <= 9; k++) {
      var bx2 = Math.round(tx0 + ax * (k + rc)), by2 = Math.round(ty0 + ay * (k + rc) * 0.7);
      cx.fillStyle = '#131015'; cx.fillRect(bx2 - 1, by2 - 1, 3, 3);
      cx.fillStyle = k > 7 ? '#ff6a1c' : '#8f8a80'; cx.fillRect(bx2, by2, 1, 1);
    }
    mira();
  }
  function mira() {   // la mira (mouse)
    if (G.mouse.on && G.state === 'playing') {
      var mx = G.mouse.x | 0, my = G.mouse.y | 0; cx.fillStyle = '#ffe500';
      cx.fillRect(mx - 4, my, 3, 1); cx.fillRect(mx + 2, my, 3, 1); cx.fillRect(mx, my - 4, 1, 3); cx.fillRect(mx, my + 2, 1, 3);
    }
  }
  function drawBoss() {
    var B = G.boss; if (!B || !B.on) return;
    var img = ART.jefe[B.act === 'frena' && B.phase >= 1 ? B.frame : 0];
    shadow(B.x, B.y, img.width - 2, img.height - 4);
    if (B.act === 'embiste' && B.tele) {   // aviso en el piso: la franja por donde va a pasar
      cx.fillStyle = (G.t * 10 | 0) % 2 ? 'rgba(255,46,136,.35)' : 'rgba(255,46,136,.15)';
      cx.fillRect(Math.round(B.x - G.cam - 75), Math.round(B.ty - 13), 150, 26);
    }
    spr(img, B.x, B.y);
    if (B.flash > 0) whiteFlash(img, B.x, B.y);
    if (B.act === 'frena' && B.phase >= 1) { var bx = Math.round(B.x - G.cam - 75); cx.fillStyle = '#ff2040'; cx.fillRect(bx - 1, Math.round(B.y) - 10, 3, 5); cx.fillRect(bx - 1, Math.round(B.y) + 5, 3, 5); if (B.phase === 1) warnMark(bx - 6, Math.round(B.y) - 16, '#ff2040'); }
    if (B.act === 'ventanas' && B.vt > 0.3 && B.volleys < 2) for (var i = -2; i <= 2; i++) warnMark(Math.round(B.x - G.cam + i * 26), Math.round(B.y) - 16, '#ffe500');
  }
  function drawShots() {
    G.shots.forEach(function (s) {
      if (s.k === 'canon') {   // bala del cañón: bola negra con brillo, y una estela corta
        var bx = Math.round(s.x - G.cam), by = Math.round(s.y), tx = s.vx - G.p.v > 0 ? -1 : 1;
        cx.fillStyle = 'rgba(255,106,28,.55)'; cx.fillRect(bx + tx * 6 - 2, by - 1, 5, 2);
        cx.fillStyle = 'rgba(255,229,0,.8)'; cx.fillRect(bx + tx * 3 - 1, by - 1, 3, 2);
        cx.fillStyle = '#131015'; cx.fillRect(bx - 2, by - 2, 5, 5);
        cx.fillStyle = '#3e3a42'; cx.fillRect(bx - 1, by - 1, 3, 3);
        cx.fillStyle = '#f2f2f2'; cx.fillRect(bx - 1, by - 1, 1, 1);
        return;
      }
      var img = s.k === 'botella' ? ART.botella : ART.piedra;
      var arc = s.k === 'botella' ? Math.sin(Math.min(1, s.t / 0.62) * Math.PI) * 10 : 0;
      cx.fillStyle = 'rgba(0,0,0,.3)'; cx.fillRect(Math.round(s.x - G.cam) - 1, Math.round(s.y) + 1, 4, 2);
      cx.drawImage(img, Math.round(s.x - G.cam - img.width / 2), Math.round(s.y - arc - img.height / 2));
    });
    G.eshots.forEach(function (s) { cx.drawImage(ART.piedraZ, Math.round(s.x - G.cam - 3), Math.round(s.y - 3)); });
  }
  function drawFx(ground) {
    G.fx.forEach(function (f) {
      var sx = Math.round(f.x - G.cam), sy = Math.round(f.y), k = f.t / f.life;
      if (ground !== (f.k === 'mancha')) return;
      if (f.k === 'mancha') { cx.fillStyle = 'rgba(110,20,30,' + (0.6 * (1 - k)) + ')'; cx.fillRect(sx - 5, sy - 3, 10, 6); cx.fillRect(sx - 3, sy - 5, 6, 10); }
      else if (f.k === 'chispa') { cx.fillStyle = f.c; cx.fillRect(sx, sy, 2, 2); }
      else if (f.k === 'boca') { cx.fillStyle = '#fff3b0'; cx.fillRect(sx - 3, sy - 3, 7, 7); cx.fillStyle = '#ff6a1c'; cx.fillRect(sx - 5, sy - 1, 11, 3); cx.fillRect(sx - 1, sy - 5, 3, 11); }
      else if (f.k === 'humo') { cx.fillStyle = f.c; cx.globalAlpha = 0.6 * (1 - k); var r = 2 + k * 6; cx.fillRect(sx - r / 2 - k * 30, sy - r / 2 - k * 8, r, r); cx.globalAlpha = 1; }
      else if (f.k === 'boom') { var R2 = f.r * (0.4 + k); cx.fillStyle = k < 0.3 ? '#fff3b0' : k < 0.6 ? '#ff6a1c' : 'rgba(58,53,64,.8)'; cx.fillRect(sx - R2 / 2, sy - R2 / 2, R2, R2); cx.fillRect(sx - R2 * 0.7, sy - R2 / 4, R2 * 1.4, R2 / 2); }
      else if (f.k === 'onda') { cx.strokeStyle = 'rgba(255,229,0,' + (1 - k) + ')'; cx.lineWidth = 2; cx.beginPath(); cx.arc(sx, sy, f.r * k, 0, 6.283); cx.stroke(); }
      else if (f.k === 'txt') { cx.font = '8px Bungee, sans-serif'; cx.fillStyle = '#131015'; cx.fillText(f.s, sx + 1, sy - k * 14 + 1); cx.fillStyle = '#ffe500'; cx.fillText(f.s, sx, sy - k * 14); }
      else if (f.k === 'cae') {   // sombra que crece: un zombie se tira del puente
        var r3 = 3 + k * 6; cx.fillStyle = 'rgba(0,0,0,.45)'; cx.fillRect(sx - r3, sy - r3 / 2, r3 * 2, r3);
        var img = ART.zombi[0][0]; cx.drawImage(img, sx - 5, Math.round(sy - 30 * (1 - k)) - 6);
      }
    });
  }
  function drawEdgeWarnings() {   // lo que viene adelante: flechita en el borde derecho
    G.ents.forEach(function (e) {
      var sx = e.x - G.cam; if (sx < W + 4 || sx > W + 520) return;
      if (!(VEHI[e.k] || e.k === 'hueco' || e.k === 'aceite')) return;
      var y = Math.round(e.y), c = e.k === 'hueco' || e.k === 'aceite' ? '#ffe500' : '#ff2e88';
      if ((G.t * 6 | 0) % 2) return;
      cx.fillStyle = '#131015'; cx.fillRect(W - 9, y - 5, 8, 10); cx.fillStyle = c; cx.fillRect(W - 8, y - 4, 2, 8); cx.fillRect(W - 6, y - 3, 2, 6); cx.fillRect(W - 4, y - 2, 2, 4);
    });
    G.ents.forEach(function (e) {   // y lo que viene por detrás
      var sx = e.x - G.cam; if (sx > -4 || sx < -400 || e.ai !== 'caza') return;
      var y = Math.round(e.y); if ((G.t * 6 | 0) % 2) return;
      cx.fillStyle = '#131015'; cx.fillRect(1, y - 5, 8, 10); cx.fillStyle = '#ff2e88'; cx.fillRect(6, y - 4, 2, 8); cx.fillRect(4, y - 3, 2, 6); cx.fillRect(2, y - 2, 2, 4);
    });
    var B = G.boss; if (B && B.on && !B.dead && B.x - G.cam < -70 && (G.t * 6 | 0) % 2) { cx.fillStyle = '#ff2e88'; cx.fillRect(2, Math.round(B.y) - 8, 6, 16); }
  }
  function drawSpeed() {
    var p = G.p; if (p.v < 380) return;
    var a = clamp((p.v - 380) / 160, 0, 1) * 0.5; cx.fillStyle = 'rgba(242,242,242,' + a + ')';
    for (var i = 0; i < 14; i++) { var y = ROAD_T + hash(i * 3.7 + (G.t * 7 | 0)) * (ROAD_B - ROAD_T), x = hash(i * 9.1 + (G.t * 11 | 0)) * W; cx.fillRect(x, y, 30 + a * 40, 1); }
  }
  function draw() {
    if (!cx) return;
    var p = G.p;
    cx.setTransform(1, 0, 0, 1, 0, 0);
    if (!p) { cx.fillStyle = '#131015'; cx.fillRect(0, 0, W, H); drawTitleBg(); return; }
    var sh = G.shake > 0 ? G.shake : 0;
    cx.setTransform(1, 0, 0, 1, Math.round(rnd(-sh, sh) * 0.6), Math.round(rnd(-sh, sh) * 0.6));
    drawRoad(); drawStations(); PIE.meta(cx);
    var ground = [], up = [];
    G.ents.forEach(function (e) { (TIPOS[e.k].suelo ? ground : up).push(e); });
    ground.forEach(drawEnt); drawFx(true);
    up.sort(function (a, b) { return a.y - b.y; });
    var drawnP = false, B = G.boss;
    up.forEach(function (e) { if (!drawnP && e.y > p.y) { drawPlayer(); drawnP = true; } drawEnt(e); });
    if (!drawnP) drawPlayer();
    PIE.dibuja(cx);
    drawBoss(); drawShots(); drawFx(false); drawBridges(); drawSpeed(); drawEdgeWarnings();
    if (B && B.dead && B.actT > 0) { cx.fillStyle = 'rgba(255,240,200,' + clamp(B.actT - 1.2, 0, 0.4) + ')'; cx.fillRect(0, 0, W, H); }
  }
  // fondo del título: la pista corriendo sola
  var tCam = 0;
  function drawTitleBg() {
    tCam += 4; var save = G.cam; G.cam = tCam; drawRoad(); G.cam = save;
    var img = ART.combi[(tCam / 20 | 0) % 2]; cx.drawImage(img, 150, LANES[5] - 12);
    var m = ART.moto[1]; cx.drawImage(m, 60 + Math.sin(tCam / 60) * 20, LANES[6] - 9);
    var c2 = ART.combiZ[0]; cx.drawImage(c2, 20 + Math.sin(tCam / 90) * 14, LANES[4] - 12);
  }

  /* ================= HUD ================= */
  var hudCache = {};
  function setTxt(id, v) { if (hudCache[id] === v) return; hudCache[id] = v; var el = $(id); if (el) el.textContent = v; }
  function setW(id, f) { f = Math.round(clamp(f, 0, 1) * 1000) / 10; if (hudCache[id] === f) return; hudCache[id] = f; var el = $(id); if (el) el.style.width = f + '%'; }
  function hud() {
    var p = G.p; if (!p) return;
    PIE.hud(); setW('vxHp', G.foot ? G.foot.hp / 100 : p.hp / p.max); setTxt('vxHpT', tr(G.foot ? 'ALEXANDER' : 'CARROCERÍA')); setW('vxTurbo', p.turbo / 100);
    setTxt('vxKmh', String(kmh(p.v))); setTxt('vxFans', String(G.fans));
    setTxt('vxBot', String(p.bot)); setTxt('vxLlan', String(p.llan));
    for (var i = 0; i < 3; i++) { var el = $('vxW' + i); if (el && hudCache['w' + i] !== (G.weapon === i)) { hudCache['w' + i] = G.weapon === i; el.classList.toggle('sel', G.weapon === i); } }
    var f = clamp(p.x / LEN, 0, 1); var m = $('vxMe'); if (m && hudCache.me !== Math.round(f * 300)) { hudCache.me = Math.round(f * 300); m.style.left = (f * 100) + '%'; }
    var B = G.boss; if (B) setW('vxBossHp', B.hp / B.max);
    var hb = $('vxHp'); if (hb) hb.parentNode.classList.toggle('low', p.hp < 30);
  }
  function buildProgress() {
    var tr2 = $('vxTrack'); if (!tr2) return;
    PUENTES.forEach(function (b) {
      var d = document.createElement('i'); d.className = 'vx-mk' + (b.cp ? ' cp' : ''); d.style.left = (b.x / LEN * 100) + '%'; d.title = b.n; tr2.appendChild(d);
    });
  }

  /* ================= Táctil ================= */
  var TOUCH = { up: false, down: false, left: false, right: false, fw: false, bk: false, turbo: false };
  function setupTouch() {
    var isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0 && window.matchMedia && matchMedia('(pointer: coarse)').matches);
    if (!isTouch) return;
    document.body.classList.add('touch');
    document.querySelectorAll('[data-t]').forEach(function (b) {
      var k = b.getAttribute('data-t');
      function on(e) { e.preventDefault(); try { ACH.audio.unlock(); } catch (er) { /* nada */ } if (k === 'use') { if (G.state === 'playing') PIE.usar(); } else if (k === 'horn') { if (!G.foot) horn(); } else if (k === 'weap') cycleWeapon(); else TOUCH[k] = true; b.classList.add('on'); }
      function off(e) { e.preventDefault(); if (TOUCH[k] !== undefined) TOUCH[k] = false; b.classList.remove('on'); }
      b.addEventListener('touchstart', on, { passive: false }); b.addEventListener('touchend', off, { passive: false }); b.addEventListener('touchcancel', off, { passive: false });
    });
  }
  function cycleWeapon() { for (var i = 1; i <= 3; i++) { var w = (G.weapon + i) % 3; if (w === 0 || (w === 1 && G.p && G.p.bot > 0) || (w === 2 && G.p && G.p.llan > 0)) { G.weapon = w; sfx('ui.move'); return; } } }

  /* ================= Teclado y mouse ================= */
  function advance() {
    if (G.state === 'title') { startGame(); return true; }
    if (G.state === 'intro') { nextLine(); return true; }
    if (G.state === 'won' && G.wonT > 0.6) { if (canTravel()) toMap(true); else { setState('title'); } return true; }
    return false;
  }
  function pause(on) {
    if (on && G.state === 'playing') { setState('paused'); sfx('game.pause'); motorSound(false); }
    else if (!on && G.state === 'paused') { setState('playing'); sfx('game.resume'); motorSound(true); }
  }
  window.addEventListener('keydown', function (e) {
    var c = e.code; K[c] = true;
    if (c === 'Enter' || c === 'NumpadEnter' || (c === 'Space' && G.state !== 'playing')) { if (!e.repeat && advance()) { e.preventDefault(); return; } }
    if (c === 'Escape' || c === 'KeyP') { if (G.state === 'playing') pause(true); else if (G.state === 'paused') pause(false); e.preventDefault(); return; }
    if (G.state !== 'playing') return;
    if (c === 'KeyE' && !e.repeat) { PIE.usar(); return; }
    if (G.foot) { if (/^(Arrow|Space|Tab)/.test(c)) e.preventDefault(); return; }
    if (c === 'Space' && !e.repeat) horn();
    if (c === 'Digit1') G.weapon = 0; if (c === 'Digit2' && G.p.bot > 0) G.weapon = 1; if (c === 'Digit3' && G.p.llan > 0) G.weapon = 2;
    if ((c === 'KeyQ' || c === 'Tab') && !e.repeat) cycleWeapon();
    if (/^(Arrow|Space|Tab)/.test(c)) e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { K[e.code] = false; });
  window.addEventListener('blur', function () { for (var kk in K) delete K[kk]; G.mouse.down = false; pause(true); });
  function mpos(e) {
    var r = cv.getBoundingClientRect(); G.mouse.x = (e.clientX - r.left) / r.width * W; G.mouse.y = (e.clientY - r.top) / r.height * H; G.mouse.on = true;
  }
  function setupMouse() {
    cv.addEventListener('mousemove', mpos);
    cv.addEventListener('mouseleave', function () { G.mouse.on = false; G.mouse.down = false; });
    cv.addEventListener('mousedown', function (e) { if (document.body.classList.contains('touch')) return; mpos(e); if (G.state === 'playing') { if (e.button === 2) { if (!G.foot) horn(); } else G.mouse.down = true; } else advance(); });
    window.addEventListener('mouseup', function () { G.mouse.down = false; });
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    cv.addEventListener('wheel', function (e) { if (G.state === 'playing') { cycleWeapon(); e.preventDefault(); } }, { passive: false });
    ['title', 'intro', 'win'].forEach(function (id) { var el = $(id); if (el) el.addEventListener('click', function (e) { if (e.target.closest('button') && e.target.id !== 'winGo') return; advance(); }); });
    var pb = $('vxResume'); if (pb) pb.addEventListener('click', function () { pause(false); });
    var mb = $('vxToMap'); if (mb) mb.addEventListener('click', function () { toMap(false); });
    var ps = $('vxPauseBtn'); if (ps) ps.addEventListener('click', function () { pause(G.state === 'playing'); });
    var wg = $('winGo'); if (wg) wg.addEventListener('click', function (e) { e.stopPropagation(); advance(); });
  }

  /* ================= Escala ================= */
  function fit() {
    var st = $('stage'); if (!st) return;
    var sw = window.innerWidth, sh = window.innerHeight, s = Math.min(sw / W, sh / H);
    var si = s >= 1 ? Math.floor(s) : s;
    if (s >= 1 && s - si > 0.5 && document.body.classList.contains('touch')) si = s;   // en el teléfono, que llene la pantalla
    st.style.width = Math.round(W * si) + 'px'; st.style.height = Math.round(H * si) + 'px';
    document.documentElement.style.setProperty('--u', si + 'px');
  }

  /* ================= Arranque ================= */
  var last = 0, SPEEDUP = 1;   // SPEEDUP: solo para pruebas (ACH.debug.vx.rapido(n))
  function frame(ts) {
    var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016; last = ts;
    try { if (G.state !== 'paused') for (var q = 0; q < SPEEDUP; q++) update(dt); draw(); hud(); } catch (e) { console.warn('[ACHORADO vx] frame', e); }
    requestAnimationFrame(frame);
  }
  function init() {
    PIE.init({ G: G, K: K, TOUCH: TOUCH, LANES: LANES, ROAD_T: ROAD_T, ROAD_B: ROAD_B, LEN: LEN, spawn: spawn, chaser: chaser, hurt: hurt, splat: splat, fans: addFans, toast: toast, sfx: sfx, motor: motorSound, take: take, die: die, outro: outro, rnd: rnd, clamp: clamp, tr: tr, dmg: function () { return D.dmg; } });
    cv = $('world'); cx = cv.getContext('2d'); cx.imageSmoothingEnabled = false;
    try { if (ACH.lienzo && ACH.lienzo.gpu) ACH.lienzo.gpu(cv); } catch (e) { /* nada */ }
    var rec = null; try { rec = ACH.viaje && ACH.viaje.take ? ACH.viaje.take() : null; } catch (e) { rec = null; }
    carryIn = rec && rec.carry ? rec.carry : null;
    if (!carryIn) { try { var sv = ACH.partida && ACH.partida.load ? ACH.partida.load() : null; if (sv && sv.carry) carryIn = sv.carry; } catch (e) { /* nada */ } }
    try { if (ACH.audio && ACH.audio.setLevel) ACH.audio.setLevel('gambetta'); } catch (e) { /* nada */ }
    try { if (ACH.audio && ACH.audio.setSpace) ACH.audio.setSpace('avenida'); } catch (e) { /* v0.19: la música es la de la Gambetta, pero esto es una vía ancha */ }
    setupTouch(); setupMouse(); buildProgress(); fit();
    window.addEventListener('resize', fit);
    var fs = $('fsBtn'); if (fs) fs.addEventListener('click', function () { try { var d = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else if (d.requestFullscreen) d.requestFullscreen(); } catch (e) { /* nada */ } });
    setState('title');
    if (/[?&]vx=/.test(location.search || '')) startGame();
    requestAnimationFrame(frame);
  }

  /* ================= Debug ================= */
  ACH.debug = ACH.debug || {};
  ACH.debug.vx = {
    tp: function (where) {
      if (G.state === 'title' || !G.p) startGame();
      if (G.state === 'intro') { DLG.lines = null; play(); }
      var x = typeof where === 'number' ? where : null;
      CPS.forEach(function (c) { if (c.id === where) x = c.x; });
      PUENTES.forEach(function (b) { if (b.n.toLowerCase().indexOf(String(where).toLowerCase()) >= 0 && x == null) x = b.x - 300; });
      if (x == null) return 'lugares: ' + CPS.map(function (c) { return c.id; }).join(', ');
      var keep = G.p; resetRun(0, false); G.p.x = x; G.p.bot = keep.bot; G.p.llan = keep.llan; G.cam = x - 150;
      PUENTES.forEach(function (b) { b.dropped = b.x < x + 200; b.cpDone = b.x <= x; });
      G.ruta = 0; while (G.ruta < TX.ruta.length && TX.ruta[G.ruta].at < x) G.ruta++;
      if (G.state !== 'playing') play();
      return x;
    },
    rapido: function (n) { SPEEDUP = Math.max(1, Math.min(8, n | 0)); return SPEEDUP; },
    god: function (on) { G.god = on === undefined ? !G.god : !!on; return G.god; },
    fin: function () { G.meta = null; outro(); return 'llegó a la escalera'; },   // el final, sin cuadrarse en la salida
    win: function () { if (!G.boss) { ACH.debug.vx.tp('jefe'); G.p.x = LEN; update(0.016); } if (G.boss) { G.boss.act = 'pausa'; bossHurt(999); } return 'jefe vencido'; },
    give: function (k, n) { if (!G.p) return; if (k === 'botella') G.p.bot += n || 5; if (k === 'llanta') G.p.llan += n || 5; if (k === 'vida') G.p.hp = G.p.max; return { bot: G.p.bot, llan: G.p.llan, hp: G.p.hp }; },
    dif: function (m) { if (m && DIFS[m]) { try { if (ACH.dif && ACH.dif.set) ACH.dif.set(m); else { var o = JSON.parse(window.localStorage.getItem('achorado.opciones.v1') || '{}'); o.dif = m; window.localStorage.setItem('achorado.opciones.v1', JSON.stringify(o)); } } catch (e) { /* nada */ } } readDif(); return difId(); },
    state: function () { var p = G.p; return { state: G.state, dif: difId(), x: p && Math.round(p.x), kmh: p && kmh(p.v), hp: p && Math.round(p.hp), ents: G.ents.length, fans: G.fans, pie: !!G.foot, veh: p && (p.veh || 'combi'), meta: G.meta || 0, cp: CPS[G.cp].id, dmg: G.dmgLog, by: G.dmgBy, deaths: G.deaths, boss: G.boss ? { hp: G.boss.hp, act: G.boss.act } : null }; },
    G: G
  };
  VX.LEN = LEN; VX.PUENTES = PUENTES; VX.CPS = CPS;
  VX.checkpoint = function () { return CPS[G.cp] || CPS[0]; };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
