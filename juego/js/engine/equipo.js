/* ACHORADO v0.17 — js/engine/equipo.js → ACH.equipo (contrato V017.md): el equipo de Alexander.
   - QUITE (esquive, Y / clic derecho / botón QUITE): ráfaga corta con invulnerabilidad; ESPACIO durante o justo después = GUITARRAZO VOLADOR (360°).
   - Guitarra: REMATE (el 3.er guitarrazo seguido que conecta pega ×1,75 y empuja el doble) y PLANCHAZO (ESPACIO en el aire = golpe al piso al caer).
   - LINTERNA (U o desde la mochila): cono de luz en el mapa de luz; gasta PILAS; de noche deslumbra (frena) a los zombies que alumbra.
   - CORREA DE ARMAS: 2 armas colgadas además de lo de la mano. O (o la rueda del mouse) cambia: guitarra → arma 1 → arma 2 → guitarra.
   - ARMAS NUEVAS (ACH.armas.define, modo 'hand'): palo con clavos, machete, fierro corrugado, comba. Se arman en la MESA DE TRABAJO.
   - ARMADURA: 3 casillas (CABEZA · CUERPO · PIERNAS). Son objetos de mochila: USAR = ponérsela. Quitan % del daño y se gastan por golpe.
   - MESA DE TRABAJO (mueble del cuarto, E): ARMAR (recetas con banco:true de ACH.RECETAS, contando mochila + baúles), REPARAR y GUARDAR.
   Ganchos (todos protegidos): entities.js updatePlayer → playerStep(G, p, dt, I, ax, len) (true = está en el quite: no camina ni golpea)
     · hurtPlayer → filterHurt(G, dmg, opts) (0 = no entra) · game.js update(G, dt) · carry() / restore(k) · render.js ACH.lightHooks.
   Estado: en memoria y en carryState (como la mochila): se vacía con PARTIDA NUEVA. Debug: ACH.debug.equipo.* */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var D2R = Math.PI / 180;

  var CFG = {
    dash: { dist: 74, dur: 0.20, iframe: 0.24, cost: 18, cd: 0.45, noise: 40, atkWin: 0.22, buf: 0.15 },
    barrida: { dist: 104, dur: 0.46, iframe: 0.16, cost: 14, cd: 0.6, dmg: 0.34, knock: 34, stun: 1.0, r: 13 },   // C corriendo (primera persona realista): se tira al piso y los hace caer
    volador: { mul: 1.5, range: 6, knock: 95, cd: 0.42 },
    combo: { win: 1.3, mul: 1.75, knock: 2.2, need: 2 },
    slam: { r: 38, dmg: 1.5, knock: 85, cost: 6, guitar: 2, noise: 130 },
    luz: { len: 124, half: 30 * D2R, drain: 1 / 1.6, dazzle: 112, dazMul: 0.55, nightMin: 0.3 },
    armorCap: 0.6, belt: 2
  };
  var KEYS = { dash: 'KeyY', luz: 'KeyU', arma: 'KeyO' };

  /* ---------------- datos ---------------- */
  var WEAPONS = {
    paloClavos: { name: 'PALO CON CLAVOS', short: 'PALO', spr: 'eq_paloClavos', lift: 5, txt: ['¡TAC!', '¡PUM!', '¡TOMA!'],
      hold: { dmg: 1.25, range: 24, arc: 100, knock: 45, cd: 0.32, cost: 8, noise: 90, dur: 0.27, frame: 0.09, hits: 25 },
      desc: 'Una tabla con clavos torcidos. Pega más que la guitarra y no la gasta.' },
    machete: { name: 'MACHETE DE CHACRA', short: 'MACHETE', spr: 'eq_machete', lift: 5, txt: ['¡ZAS!', '¡ZAS!', '¡CHAS!'],
      hold: { dmg: 2, range: 22, arc: 120, knock: 35, cd: 0.30, cost: 9, noise: 70, dur: 0.25, frame: 0.08, hits: 30 },
      desc: 'Del tío de la chacra. Corto, rápido y bien afilado.' },
    fierro: { name: 'FIERRO CORRUGADO', short: 'FIERRO', spr: 'eq_fierro', lift: 4, txt: ['¡TONG!', '¡TONG!', '¡CLANG!'],
      hold: { dmg: 1.4, range: 32, arc: 60, knock: 60, cd: 0.40, cost: 10, noise: 100, dur: 0.30, frame: 0.10, hits: 40 },
      peso: { stop: 0.09, shake: 3, shakeT: 0.14 },
      desc: 'Fierro de construcción con cinta en el mango. Llega lejos: pega antes de que te agarren.' },
    comba: { name: 'COMBA', short: 'COMBA', spr: 'eq_comba', lift: 6, txt: ['¡BUUM!', '¡BUUM!', '¡CATAPLÚN!'],
      hold: { dmg: 3, range: 24, arc: 140, knock: 120, cd: 0.80, cost: 16, noise: 140, dur: 0.42, frame: 0.16, hits: 35, guard: true },   // it. 9: rompe el amago del macizo
      peso: { stop: 0.13, shake: 5, shakeT: 0.22, dust: 6 },
      desc: 'La comba del maestro de obra. Lenta, pesada y manda a volar a todos. Rompe la guardia del macizo.' }
  };
  var SLOTS = ['cabeza', 'cuerpo', 'piernas'], SLOT_NAME = { cabeza: 'CABEZA', cuerpo: 'CUERPO', piernas: 'PIERNAS' };
  var ARMOR = {
    cascoObra: { slot: 'cabeza', name: 'CASCO DE OBRA', unit: 'casco de obra', plural: 'cascos de obra', def: 0.15, dur: 30, tint: '#f2c81c',
      desc: 'Amarillo, rayado y con el sticker de la constructora. Aguanta mordiscos en la cabeza.' },
    cascoMoto: { slot: 'cabeza', name: 'CASCO DE MOTO', unit: 'casco de moto', plural: 'cascos de moto', def: 0.25, dur: 50, tint: '#3a3a44',
      desc: 'El visor está rajado y amarrado con cinta, pero protege harto.' },
    chalecoCarton: { slot: 'cuerpo', name: 'CHALECO DE CARTÓN', unit: 'chaleco de cartón', plural: 'chalecos de cartón', def: 0.15, dur: 25, tint: '#b08a5a',
      desc: 'Cajas de cartón dobladas y cinta de embalaje. Mejor que nada.' },
    chalecoLlanta: { slot: 'cuerpo', name: 'CHALECO DE LLANTA', unit: 'chaleco de llanta', plural: 'chalecos de llanta', def: 0.25, dur: 45, tint: '#2a2a30',
      desc: 'Tiras de llanta cosidas con alambre. Los dientes rebotan.' },
    petoLata: { slot: 'cuerpo', name: 'PETO DE LATA', unit: 'peto de lata', plural: 'petos de lata', def: 0.35, dur: 70, spd: 0.92, tint: '#8a929a',
      desc: 'Latas de pintura aplanadas y remachadas. Pesa, pero casi nada te entra.' },
    rodilleras: { slot: 'piernas', name: 'RODILLERAS DE JEBE', unit: 'rodilleras', plural: 'rodilleras', def: 0.10, dur: 30, dash: 0.65, tint: '#34343c',
      desc: 'Jebe de llanta en las rodillas. El quite gasta mucho menos aliento.' },
    canilleras: { slot: 'piernas', name: 'CANILLERAS DE CHAPA', unit: 'canilleras', plural: 'canilleras', def: 0.18, dur: 45, tint: '#7e868a',
      desc: 'Chapa doblada con jebe. Que muerdan los tobillos, a ver.' }
  };
  var ITEMS = {
    pilas: { name: 'PILAS', unit: 'pila', plural: 'pilas', stack: 10, fx: 'PARA LA LINTERNA', tint: '#ffe500',
      desc: 'Pilas doble A de la cachina. Cargan la linterna (se cambian solas cuando se acaba).' },
    linterna: { name: 'LINTERNA', unit: 'linterna', plural: 'linternas', stack: 1, fx: 'U PRENDE · GASTA PILAS', rare: true, tint: '#d8263a',
      desc: 'Linterna vieja con la luz amarillita. De noche alumbra lejos y deslumbra a los zombies. U para prenderla.' }
  };

  /* ---------------- utilidades ---------------- */
  function G0() { return ACH.G || (ACH.game && ACH.game.G) || null; }
  function warn(k, e) { if (!warn[k]) { warn[k] = 1; console.warn('[ACHORADO] equipo.' + k, e); } }
  function call(o, f) { if (o && typeof o[f] === 'function') { try { return o[f].apply(o, [].slice.call(arguments, 2)); } catch (e) { warn(f, e); } } return undefined; }
  function sfx(n, d) { var a = ACH.audio; if (a && a.emit) { try { a.emit(n, d); } catch (e) { /* el sonido nunca rompe */ } } }
  function toast(t) { call(ACH.hud, 'toast', t); }
  function tx(s, v) { return ACH.t ? ACH.t(s, v) : String(s).replace(/\{(\w+)\}/g, function (x, k) { return v && v[k] != null ? v[k] : x; }); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
  function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function invCount(id) { return call(ACH.inv, 'count', id) | 0; }
  function isNight() { var N = ACH.noche; return N && N.t > 0 ? N.t : 0; }
  function playing() { var G = G0(); return !!(G && G.state === 'playing'); }
  function ent() { return ACH.ent || {}; }
  function dirv(p) { var D = ent().DIRV; return (D && D[p.dir]) || [1, 0]; }
  function invOpen() { try { return !!(ACH.inv && ACH.inv.isOpen && ACH.inv.isOpen()); } catch (e) { return false; } }
  function fmt(n) { return String(Math.round(n * 100) / 100).replace('.', ','); }

  /* ---------------- estado ---------------- */
  function fresh() { return { belt: [null, null], cur: 0, armor: { cabeza: null, cuerpo: null, piernas: null }, spare: {}, luz: { on: false, bat: 100 } }; }
  var S = fresh();
  var R = { dashBuf: 0, rmb: false, slam: false, combo: 0, comboT: -9, remate: false, slide: false, trip: [], prevAtk: -1, ghosts: [], dust: [], sig: '', lastWheel: 0,
    luzAng: 0, luzAngSet: false, hint: {}, noAirAt: -9 };
  function reset() {
    S = fresh(); R.combo = 0; R.slam = false; R.ghosts.length = 0; R.sig = '';
    var G = G0(); if (G && G.player) { var p = G.player; p.dashT = 0; p.dashI = 0; p.dashCD = 0; }
    hudDirty();
  }
  function carry() { return JSON.parse(JSON.stringify(S)); }
  function restore(k) {
    if (!k || typeof k !== 'object') return;
    var s = fresh();
    if (Array.isArray(k.belt)) for (var i = 0; i < Math.max(CFG.belt, k.belt.length) && i < 4; i++) { var b = k.belt[i]; s.belt[i] = b && b.id ? { id: b.id, dur: +b.dur || 0, max: +b.max || 0 } : null; }
    s.cur = clamp(k.cur | 0, 0, s.belt.length);
    if (k.armor) SLOTS.forEach(function (sl) { var a = k.armor[sl]; s.armor[sl] = a && ARMOR[a.id] ? { id: a.id, dur: +a.dur || 0, max: ARMOR[a.id].dur } : null; });
    if (k.spare && typeof k.spare === 'object') for (var id in k.spare) if (ARMOR[id] && Array.isArray(k.spare[id])) s.spare[id] = k.spare[id].map(Number).filter(function (v) { return v > 0; });
    if (k.luz) { s.luz.on = !!k.luz.on; s.luz.bat = clamp(+k.luz.bat || 0, 0, 100); }
    S = s; hudDirty();
  }

  /* ---------------- registro: objetos de mochila, armas y reemplazos de arte ---------------- */
  function registerItems() {
    var I = ACH.inv, D = I && I.defs; if (!D) return false;
    var id, d, k;
    for (id in ITEMS) if (!D[id] || D[id]._eq) { d = {}; for (k in ITEMS[id]) d[k] = ITEMS[id][k]; d._eq = true; D[id] = d; }
    D.linterna.use = { fn: function () { return toggleLuz(true) && false; } };   // no se gasta
    D.pilas.use = { fn: function () { return usePilas(); } };
    D.pilas.noQuick = true;
    for (id in ARMOR) {
      if (D[id] && !D[id]._eq) continue;
      var a = ARMOR[id];
      D[id] = { name: a.name, unit: a.unit, plural: a.plural, stack: 1, rare: true, tint: a.tint, _eq: true, noQuick: true,
        fx: 'ARMADURA · ' + SLOT_NAME[a.slot] + ' · −' + Math.round(a.def * 100) + ' % DAÑO', desc: a.desc,
        use: { fn: (function (aid) { return function () { return equipArmor(aid); }; })(id) } };
    }
    return true;
  }
  function weaponDef(id) { var A = ACH.armas; return A && A.defs ? A.defs[id] : null; }
  function registerWeapons() {
    var A = ACH.armas; if (!A || typeof A.define !== 'function') return false;
    for (var id in WEAPONS) {
      if (A.defs[id] && A.defs[id]._eq) continue;
      var w = WEAPONS[id], h = {}, k;
      for (k in w.hold) h[k] = w.hold[k];
      h.kind = id; h.arc = w.hold.arc * D2R; h.hitText = [[w.txt[0]], w.txt];
      var d = A.define(id, { name: w.name.toLowerCase(), spr: w.spr, mode: 'hand', lift: w.lift, hold: h, swingArt: true,   // v0.19 it. 7: golpe propio (armas.js)
        fly: { sp: 220, fric: 2.2, dmg: Math.max(1, w.hold.dmg), knock: 50, slow: 0.7, pierce: 2 },
        breakSfx: 'skate.break', breakText: '¡Se rompió ' + (id === 'comba' ? 'la ' : 'el ') + w.short.toLowerCase() + '!' });
      d._eq = true;
      ensureWeaponArt(id);
    }
    return true;
  }
  // reemplazo provisorio si items-v017.js no trajo el arte (palo marrón, fierro gris, etc.)
  function ensureWeaponArt(id) {
    var SP = ACH.sprites = ACH.sprites || {}, P = SP.props = SP.props || {}, w = WEAPONS[id];
    if (!(P[w.spr] && P[w.spr].width)) {
      var c = mk(22, 10), g = c.getContext('2d'), col = { paloClavos: '#8a5a2b', machete: '#c8ccd4', fierro: '#6f3b2e', comba: '#5c6570' }[id];
      g.fillStyle = '#141216'; g.fillRect(1, 4, 20, 3); g.fillStyle = col; g.fillRect(2, 5, 18, 1);
      if (id === 'comba') { g.fillStyle = '#141216'; g.fillRect(15, 1, 7, 8); g.fillStyle = col; g.fillRect(16, 2, 5, 6); }
      if (id === 'paloClavos') { g.fillStyle = '#c8ccd4'; g.fillRect(16, 3, 1, 1); g.fillRect(19, 7, 1, 1); }
      c.ax = 3; c.ay = 7; c.fw = 0; c.fh = 0; c.placeholder = true; P[w.spr] = c;
    }
  }
  // provisorios de íconos (si falta el arte): el de inventario.js ya hace un cuadrado; aquí uno con el color del objeto
  function ensureIcons() {
    var SP = ACH.sprites = ACH.sprites || {}, IT = SP.items = SP.items || {};
    function ph(id, col, shape) {
      if (IT[id] && IT[id].width) return;
      var c = mk(12, 12), g = c.getContext('2d');
      g.fillStyle = '#141216'; shape(g, '#141216'); g.fillStyle = col; shape(g, null);
      c.ax = 6; c.ay = 11; c.prov = true; IT[id] = c;
    }
    var bar = function (g, o) { if (o) g.fillRect(0, 4, 12, 4); else g.fillRect(1, 5, 10, 2); };
    var blob = function (g, o) { if (o) g.fillRect(1, 1, 10, 10); else g.fillRect(2, 2, 8, 8); };
    for (var id in WEAPONS) ph(id, { paloClavos: '#8a5a2b', machete: '#c8ccd4', fierro: '#8a4b38', comba: '#5c6570' }[id], bar);
    for (var a in ARMOR) ph(a, ARMOR[a].tint, blob);
    ph('pilas', '#ffe500', blob); ph('linterna', '#d8263a', bar);
  }

  /* ---------------- mods de Alexander: peso del peto ---------------- */
  function armorSpd() { var m = 1; SLOTS.forEach(function (sl) { var a = S.armor[sl]; if (a && ARMOR[a.id].spd) m *= ARMOR[a.id].spd; }); return m; }
  function wrapArmas() {
    var A = ACH.armas; if (!A) return;
    if (typeof A.playerMods === 'function' && !A.playerMods._eq) {
      var pm = A.playerMods;
      A.playerMods = function (p) { var m = pm.apply(A, arguments); var k = armorSpd(); if (m && k !== 1) m.spd *= k; return m; };
      A.playerMods._eq = true;
    }
    if (typeof A.afterSwing === 'function' && !A.afterSwing._eq) {   // racha de guitarrazos para el REMATE
      var as = A.afterSwing;
      A.afterSwing = function (G, r) {
        try {
          if (r && r.kind === 'guitar') {
            if (R.remate) { R.remate = false; R.combo = 0; }
            else if (r.hits > 0) { R.combo++; R.comboT = G.clock || 0; }   // fallar uno no corta la racha (el empuje los aleja); la corta el tiempo
          }
          // v0.19 it. 7 (REVISION-JUEGO.md): el peso de cada arma de la correa al conectar (la comba sacude, el fierro retumba)
          var pw = r && r.hits > 0 && WEAPONS[r.kind] && WEAPONS[r.kind].peso;
          if (pw) {
            G.hitstop = Math.max(G.hitstop || 0, pw.stop);
            if (ACH.fx && ACH.fx.shake) ACH.fx.shake(G, pw.shake, pw.shakeT);
            if (pw.dust && ACH.fx && ACH.fx.dust && G.player) { var v = (ACH.ent.DIRV && ACH.ent.DIRV[G.player.dir]) || [1, 0]; ACH.fx.dust(G.player.x + v[0] * 18, G.player.y + v[1] * 14 + 1, pw.dust); }
          }
        } catch (e) { warn('combo', e); }
        return as.apply(A, arguments);
      };
      A.afterSwing._eq = true;
    }
  }

  /* ---------------- QUITE (esquive) ---------------- */
  function dashCost() { var c = CFG.dash.cost, a = S.armor.piernas; if (a && ARMOR[a.id].dash) c *= ARMOR[a.id].dash; return Math.round(c); }
  function canDash(G, p) {
    if (!p || p.hp <= 0 || p.stunT > 0 || (p.z || 0) > 0 || p.jumpT >= 0 || p.habStrumT > 0) return false;
    if (p.held && p.held.push) return false;   // bici, moto o algo cargado
    if (ACH.inter && ACH.inter.slingActive && ACH.inter.slingActive(G)) return false;
    return true;
  }
  function startDash(G, p, ax, len, kind) {
    var vx, vy, D = kind ? CFG.barrida : CFG.dash, fp = typeof p.fpYaw === 'number';
    if (len > 0.1) { vx = ax.x / len; vy = ax.y / len; }
    else if (fp || p.guard > 0) { var fa = ent().facingAng(p); vx = -Math.cos(fa); vy = -Math.sin(fa); }   // mirando al zombie y sin dirección: un paso atrás
    else { var v = dirv(p); vx = v[0]; vy = v[1]; }
    var cost = kind ? D.cost : dashCost();
    if (p.stamina < cost) {
      if ((G.clock || 0) - R.noAirAt > 0.6) { R.noAirAt = G.clock || 0; G.noAirAt = G.clock; sfx('ui.back'); }
      return false;
    }
    p.stamina -= cost; p.restT = 0;
    p.dashT = p.dashDur = D.dur; p.dashDist = D.dist; p.dashI = D.iframe; p.dashCD = D.cd + D.dur; p.dashKind = kind || null; p.guard = 0; p.gvx = p.gvy = 0; if (kind) { p.agacha = true; R.trip = []; }
    p.dashVX = vx; p.dashVY = vy; p.dashAtk = false; p.dashEnd = -9;
    p.atkT = -1; p.atkBuf = 0;
    if (ent().dirFromVec && !fp) p.dir = ent().dirFromVec(vx, vy);
    sfx('whiff', { x: p.x, y: p.y }); sfx('jump', { x: p.x, y: p.y, surface: call(ent(), 'surfaceAt', p.x, p.y) });
    call(ent(), 'emitNoise', G, p.x, p.y, CFG.dash.noise);
    puff(p.x, p.y, 5, -vx, -vy);
    if (G.stats) G.stats.dashes = (G.stats.dashes || 0) + 1;
    hint('dash', 'ESPACIO justo al terminar el quite: ¡guitarrazo volador!');
    return true;
  }
  // entities.js: al inicio de updatePlayer. true = se está esquivando (no camina ni golpea en este paso).
  function playerStep(G, p, dt, I, ax, len) {
    if (p.dashCD > 0) p.dashCD -= dt;
    if (p.dashI > 0) p.dashI -= dt;
    if (R.dashBuf > 0) R.dashBuf -= dt;
    if (I && I.pressed && I.pressed(KEYS.dash)) R.dashBuf = CFG.dash.buf;
    if (R.rmb) { R.rmb = false; R.dashBuf = CFG.dash.buf; }
    if (R.slide) { R.slide = false; if (!(p.dashT > 0) && !(p.dashCD > 0) && canDash(G, p) && p.atkT < 0) startDash(G, p, ax || { x: 0, y: 0 }, len || 0, 'barrida'); }
    if (!(p.dashT > 0) && R.dashBuf > 0 && !(p.dashCD > 0) && canDash(G, p)) {   // v0.18: !(>0): un Alexander recién hecho trae dashCD sin definir y el quite no salía
      R.dashBuf = 0;
      if (!startDash(G, p, ax || { x: 0, y: 0 }, len || 0)) return false;
    }
    if (!(p.dashT > 0)) {
      // ESPACIO apenas termina el quite: también sale el volador (y no un guitarrazo normal)
      if (I && I.pressed && I.pressed('Space') && p.atkT < 0 && (G.clock || 0) - (p.dashEnd || -9) <= CFG.dash.atkWin) { p.dashEnd = -9; if (volador(G, p)) p.atkBuf = 0; }
      return false;
    }
    // en pleno quite
    if (I && I.pressed && I.pressed('Space')) p.dashAtk = true;
    var du = p.dashDur || CFG.dash.dur, step = Math.min(dt, p.dashT), u = 1 - (p.dashT - step / 2) / du, sp = (p.dashDist || CFG.dash.dist) / du * (1.6 - 1.2 * u), d = sp * step,   // sale rápido y frena (el área de la curva es 1: la distancia no cambia)
      n = Math.max(1, Math.ceil(d / 3));
    var W = ACH.world, r = (ent().CFG && ent().CFG.radius) || 5;
    for (var i = 0; i < n; i++) W.moveCircle(p, p.dashVX * d / n, p.dashVY * d / n, r);
    if (p.dashKind === 'barrida') trip(G, p);
    p.dashT -= dt; p.moving = true; p.running = false; p.mx = p.dashVX; p.my = p.dashVY;
    p.animT = (p.animT || 0) + dt * 14;
    ghost(G, p);
    if (Math.random() < 0.5) puff(p.x, p.y, 1, -p.dashVX, -p.dashVY);
    if (p.dashT <= 0) {
      p.dashT = 0; p.dashEnd = G.clock || 0;
      if (p.dashAtk) volador(G, p);
    }
    return true;
  }
  // BARRIDA: los pies por delante; a cada uno que toca lo hace caer una vez
  function trip(G, p) {
    var B = CFG.barrida, Z = G.zombies || [];
    for (var i = 0; i < Z.length; i++) {
      var z = Z[i]; if (!z || z.state === 'muerto' || z.social || R.trip.indexOf(z) >= 0) continue;
      var dx = z.x - p.x, dy = z.y - p.y, dl = Math.sqrt(dx * dx + dy * dy) || 1; if (dl > B.r) continue;
      R.trip.push(z);
      var k; try { k = ent().hitZombie(G, z, p.dashVX * 0.8 + dx / dl * 0.6, p.dashVY * 0.8 + dy / dl * 0.6, { dmg: B.dmg * ((ent().CFG || {}).atkDmg || 1), knock: B.knock, stun: B.stun, src: 'fist', noCounter: true }); } catch (e) { warn('barrida', e); continue; }
      if (k === undefined) continue;
      z.rk = { mv: 'barrida', side: 1, ang: Math.atan2(p.dashVY, p.dashVX), t: G.clock || 0 };
      try { ACH.fx.hit(G, z, dx / dl, dy / dl, k, false); } catch (e2) { /* nada */ }
      call(ACH.fx, 'text', z.x, z.y - 30, '¡BARRIDA!', '#3ad6ff'); sfx('punch.hit', { x: z.x, y: z.y });
      if (G.stats) G.stats.barridas = (G.stats.barridas || 0) + 1;
    }
  }
  function ghost(G, p) {
    var spr = null; try { spr = ACH.render && ACH.render.vol && ACH.render.vol.playerSprite ? ACH.render.vol.playerSprite(p) : null; } catch (e) { spr = null; }
    if (!spr || !spr.width) return;
    R.ghosts.push({ spr: spr, x: Math.round(p.x), y: Math.round(p.y), t: 0, life: 0.22 });
    if (R.ghosts.length > 8) R.ghosts.shift();
  }
  function puff(x, y, n, dx, dy) {
    for (var i = 0; i < n; i++) R.dust.push({ x: x + (Math.random() * 6 - 3), y: y + (Math.random() * 2 - 1), vx: (dx || 0) * (20 + Math.random() * 30) + (Math.random() * 16 - 8), vy: (dy || 0) * 14 + (Math.random() * 8 - 6), t: 0, life: 0.3 + Math.random() * 0.25, s: Math.random() < 0.5 ? 2 : 3 });
    if (R.dust.length > 40) R.dust.splice(0, R.dust.length - 40);
  }
  // ESPACIO durante el quite o hasta 0,22 s después: golpe giratorio (cualquier arma de golpe; con la guitarra, 360°)
  function volador(G, p) {
    var w = call(ent(), 'curWeapon', p); if (!w || !(w.dmg >= 0) || p.atkT >= 0) return false;
    if (p.stamina < 2) return false;
    var spin = w.kind === 'guitar' || w.kind === 'punch';
    var v = {}; for (var k in w) v[k] = w[k];
    v.dmg = (w.dmg || 1) * CFG.volador.mul; v.range = (w.range || 24) + CFG.volador.range; v.arc = spin ? 2 * Math.PI : Math.max(w.arc || 1.5, Math.PI);
    v.knock = Math.max(w.knock || 40, CFG.volador.knock); v.cd = CFG.volador.cd; v.cost = 0; v.dur = Math.max(0.28, w.dur || 0.27); v.frame = 0.08;
    v.hitText = [['¡VOLADOR!'], ['¡VOLADOR!', '¡ZUM!', '¡TOMA!']];
    v.base = w; v.mv = 'bat'; v.side = 1; p.atkN = (p.atkN || 0) + 1;
    p.atkW = v; p.atkT = 0; p.atkHit = false; p.atkCD = v.cd; p.restT = 0; p.dashAtk = false;
    sfx(w.swingSfx || (w.kind === 'guitar' ? 'swing' : 'swing'), { x: p.x, y: p.y, dir: p.dir });
    call(ent(), 'emitNoise', G, p.x, p.y, w.noise || 90);
    call(ACH.fx, 'spin', p, v.range, 0.3);
    if (G.stats) G.stats.voladores = (G.stats.voladores || 0) + 1;
    return true;
  }

  /* ---------------- guitarra: REMATE y PLANCHAZO (game.js → update, después de updatePlayer) ---------------- */
  function guitarMoves(G, p, I) {
    // REMATE: el golpe que empieza con la racha en 2 y dentro de la ventana sale reforzado
    var started = p.atkT >= 0 && (R.prevAtk < 0 || p.atkT < R.prevAtk) && !p.atkHit;
    R.prevAtk = p.atkT;
    if ((G.clock || 0) - R.comboT > CFG.combo.win + 0.35) R.combo = 0;
    if (started && p.atkW && p.atkW.kind === 'guitar' && p.atkW.cost !== 0 && p.atkW.mv !== 'estocada' && R.combo >= CFG.combo.need && (G.clock || 0) - R.comboT <= CFG.combo.win) {
      var w = p.atkW, v = {}; for (var k in w) v[k] = w[k];
      v.dmg = (w.dmg || 1) * CFG.combo.mul; v.knock = (w.knock || 40) * CFG.combo.knock; v.arc = (w.arc || Math.PI / 2) * 1.3;
      v.hitText = [['¡Y TOMA!'], ['¡Y TOMA!', '¡REMATE!']];
      if (ACH.esgrima && w.base) { ACH.esgrima.finisher(p, v); }   // el remate cae de arriba, como katana
      v.dmg = ((w.base || w).dmg || 1) * CFG.combo.mul; v.knock = ((w.base || w).knock || 40) * CFG.combo.knock; v.range = (w.base || w).range + 4;
      p.atkW = v; R.remate = true;
      G.hitstop = Math.max(G.hitstop || 0, 0.04);
      call(ACH.fx, 'shake', 2, 0.12);
      if (G.stats) G.stats.remates = (G.stats.remates || 0) + 1;
    }
    // PLANCHAZO: ESPACIO en el aire con la guitarra (o a puño limpio)
    var air = p.jumpT >= 0 && (p.z || 0) > 2;
    if (air && I.pressed('Space') && !p.held) { R.slam = true; hint('slam', '¡PLANCHAZO! Saltar + ESPACIO: golpe al piso que tumba a todos alrededor.'); }
    if (R.slam) {
      p.atkBuf = 0;
      if (!(p.jumpT >= 0)) { R.slam = false; slam(G, p); }
    }
  }
  function slam(G, p) {
    var c = CFG.slam, zs = G.zombies || [], hits = 0, guitar = p.guitar && p.guitar.dur > 0;
    var dmg = guitar ? c.dmg : c.dmg * 0.5;
    if (p.stamina < c.cost) { sfx('land', { x: p.x, y: p.y }); return; }
    p.stamina -= c.cost; p.restT = 0;
    for (var i = 0; i < zs.length; i++) {
      var z = zs[i]; if (!z || z.state === 'muerto' || z.social) continue;
      var d = dist(p.x, p.y, z.x, z.y); if (d > c.r) continue;
      var nx = d > 0.1 ? (z.x - p.x) / d : 1, ny = d > 0.1 ? (z.y - p.y) / d : 0;
      var killed; try { killed = ent().hitZombie(G, z, nx, ny, { dmg: dmg, knock: c.knock, src: guitar ? 'guitar' : 'fist' }); } catch (e) { warn('slam', e); continue; }
      if (killed === undefined) continue;
      hits++;
      try { ACH.fx.hit(G, z, nx, ny, killed, hits === 1); } catch (e) { /* nada */ }
      if (killed) sfx('kill', { x: z.x, y: z.y, type: z.type });
    }
    try { if (ACH.inter && ACH.inter.hitProps) ACH.inter.hitProps(G, p.x, p.y, c.r * 0.8, dmg, 'swing', { ang: 0, half: Math.PI }); } catch (e) { /* nada */ }
    var NV = ACH.nivel; if (NV && NV.onSwing) { try { var nh = NV.onSwing(G, { x: p.x, y: p.y, ang: 0, range: c.r, arc: 2 * Math.PI, dmg: dmg, knock: c.knock, kind: guitar ? 'guitar' : 'punch' }); if (nh > 0) hits += nh; } catch (e) { warn('slam.nivel', e); } }
    if (guitar && hits) { p.guitar.dur = Math.max(0, p.guitar.dur - c.guitar); }
    call(ent(), 'emitNoise', G, p.x, p.y, c.noise);
    call(ACH.fx, 'shake', 4, 0.22); call(ACH.fx, 'dust', p.x, p.y, 10);
    R.ring = { x: p.x, y: p.y, t: 0, r: c.r };
    sfx('land', { x: p.x, y: p.y, surface: call(ent(), 'surfaceAt', p.x, p.y) }); sfx(hits ? 'hit' : 'whiff', { x: p.x, y: p.y, combo: hits });
    call(ACH.fx, 'text', p.x, p.y - 30, '¡PLANCHAZO!', '#ffe500');
    if (G.stats) G.stats.planchazos = (G.stats.planchazos || 0) + 1;
  }

  /* ---------------- LINTERNA ---------------- */
  function hasLuz() { return invCount('linterna') > 0; }
  function toggleLuz(fromBag) {
    if (!hasLuz()) { if (!fromBag) toast('No tienes linterna, causa. Se arma en la mesa de trabajo o la vende Don Pocho.'); return false; }
    if (!S.luz.on && S.luz.bat <= 0) { if (!usePilas(true)) { toast('La linterna no tiene pilas, causa.'); sfx('ui.back'); return false; } }
    S.luz.on = !S.luz.on;
    sfx(S.luz.on ? 'ui.ok' : 'ui.back');
    if (S.luz.on) hint('luz', 'De noche la linterna deslumbra a los zombies: caminan más lento dentro del cono.');
    hudDirty();
    if (fromBag) call(ACH.inv, 'close');
    return true;
  }
  function usePilas(silent) {
    if (S.luz.bat >= 99.5) { if (!silent) toast('La linterna ya está cargada, causa.'); return false; }
    if (invCount('pilas') <= 0) return false;
    if (call(ACH.inv, 'take', 'pilas', 1) !== true) return false;
    S.luz.bat = 100; hudDirty();
    if (!silent) toast('Pilas nuevas: linterna al 100 %.');
    sfx('grab', {});
    return true;
  }
  function luzAim(p) {
    if (typeof p.fpYaw === 'number') return p.fpYaw;   // primera persona: la linterna alumbra adonde miras
    var tx = p.mx, ty = p.my;
    if (!(p.moving && (tx || ty))) { var v = dirv(p); tx = v[0]; ty = v[1]; }
    return Math.atan2(ty, tx);
  }
  function updateLuz(G, p, dt) {
    if (!S.luz.on) return;
    if (!hasLuz()) { S.luz.on = false; hudDirty(); return; }
    S.luz.bat -= CFG.luz.drain * dt;
    if (S.luz.bat <= 0) {
      S.luz.bat = 0;
      if (usePilas(true)) toast('Cambiaste las pilas de la linterna.');
      else { S.luz.on = false; toast('Se acabaron las pilas de la linterna.'); sfx('ui.back'); }
      hudDirty();
    }
    var want = luzAim(p);
    if (!R.luzAngSet) { R.luzAng = want; R.luzAngSet = true; }
    var da = want - R.luzAng; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    R.luzAng += da * Math.min(1, dt * 14);
    // de noche deslumbra (frena) a los que alumbra; los ciegos y los jefes no se enteran
    var nt = isNight(); if (nt < CFG.luz.nightMin) return;
    var zs = G.zombies || [], ca = Math.cos(R.luzAng), sa = Math.sin(R.luzAng), cosH = Math.cos(CFG.luz.half);
    for (var i = 0; i < zs.length; i++) {
      var z = zs[i]; if (!z || z.state === 'muerto' || z.social || z.boss || z.jefe || z.dronBoss || z.presi || /ciego/.test(z.type || '')) continue;
      var dx = z.x - p.x, dy = z.y - p.y, d = Math.sqrt(dx * dx + dy * dy); if (d > CFG.luz.dazzle || d < 2) continue;
      if ((dx * ca + dy * sa) / d < cosH) continue;
      if (!(z.habSlowT > 0.3)) z.habSlowMul = CFG.luz.dazMul; else z.habSlowMul = Math.min(z.habSlowMul || 1, CFG.luz.dazMul);
      z.habSlowT = Math.max(z.habSlowT || 0, 0.3);
      if (!z.eqDaz) { z.eqDaz = 1; if (Math.random() < 0.35) call(ACH.fx, 'text', z.x, z.y - 26, '¡MI OJO!', '#fff2c8'); }
    }
  }
  var cone = null;
  function coneSpr() {
    if (cone) return cone;
    var L = CFG.luz.len, h = Math.ceil(Math.tan(CFG.luz.half) * L) + 6, c = mk(L + 8, h * 2), g = c.getContext('2d');
    var gr = g.createRadialGradient(4, h, 2, 4, h, L);   // horneado una sola vez
    gr.addColorStop(0, 'rgba(255,244,214,1)'); gr.addColorStop(0.55, 'rgba(255,236,190,0.75)'); gr.addColorStop(1, 'rgba(255,230,170,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(4, h - 3); g.lineTo(4 + L, h - Math.tan(CFG.luz.half) * L); g.lineTo(4 + L, h + Math.tan(CFG.luz.half) * L); g.lineTo(4, h + 3); g.closePath(); g.fill();
    c.ox = 4; c.oy = h; cone = c; return c;
  }
  function lightHook(lmg, G, cx, cy) {
    if (!S.luz.on || !G || !G.player || G.state === 'base') return;
    var p = G.player, c = coneSpr(), nt = isNight(), fl = S.luz.bat < 12 ? (Math.sin((G.clock || 0) * 40) > 0.2 ? 1 : 0.45) : 1;
    lmg.save();
    lmg.globalAlpha = (0.55 + 0.45 * nt) * fl;
    lmg.translate(Math.round(p.x - cx), Math.round(p.y - 8 - (p.z || 0) - cy));
    lmg.rotate(R.luzAng);
    lmg.drawImage(c, -c.ox, -c.oy);
    lmg.restore();
    var LS = ACH.sprites && ACH.sprites.light;
    if (LS && LS.glow) { var gs = LS.glow(14, '#fff0c0'); lmg.globalAlpha = 0.5 * fl; lmg.drawImage(gs, Math.round(p.x + Math.cos(R.luzAng) * 6 - cx - gs.cx), Math.round(p.y - 8 + Math.sin(R.luzAng) * 6 - cy - gs.cy)); }
    lmg.globalAlpha = 1;
  }
  (ACH.lightHooks = ACH.lightHooks || []).push(lightHook);

  /* ---------------- CORREA DE ARMAS ---------------- */
  function heldInfo() { return call(ACH.armas, 'heldInfo') || null; }
  function heldMode() { var G = G0(), h = G && G.player && G.player.held; return h ? h.mode : null; }
  function beltFree() { for (var i = 0; i < S.belt.length; i++) if (!S.belt[i]) return i; return -1; }
  function swapWeapon(dir) {
    var G = G0(); if (!G || !G.player || !ACH.armas) return false;
    var p = G.player;
    if (p.atkT >= 0 || p.dashT > 0) return false;
    if (p.held && p.held.mode !== 'hand') { toast('Suelta lo que estás cargando primero, causa.'); sfx('ui.back'); return false; }
    var n = S.belt.length, cur = clamp(S.cur | 0, 0, n), hi = heldInfo();
    var any = false; for (var i = 0; i < n; i++) if (S.belt[i]) any = true;
    if (!any && !hi) { toast('Tu correa está vacía. Arma algo en la mesa de trabajo (H).'); sfx('ui.back'); return false; }
    // 1) lo de la mano vuelve a su casilla (o a la primera libre)
    if (hi) {
      var slot = cur > 0 && !S.belt[cur - 1] ? cur - 1 : beltFree();
      if (slot < 0) { toast('La correa está llena: suelta algo (F) o cuélgalo en tu cuarto.'); sfx('ui.back'); return false; }
      var got = call(ACH.armas, 'stow'); if (!got) return false;
      S.belt[slot] = { id: got.id, dur: got.dur, max: got.max };
      cur = slot + 1;
    }
    // 2) la siguiente posición con algo (0 = la guitarra)
    var step = dir < 0 ? -1 : 1, pos = cur;
    for (var k = 0; k <= n; k++) { pos = (pos + step + n + 1) % (n + 1); if (pos === 0 || S.belt[pos - 1]) break; }
    if (pos > 0) {
      var b = S.belt[pos - 1];
      if (!call(ACH.armas, 'equip', b.id, b.dur)) { toast('No se pudo agarrar el arma.'); return false; }
      S.belt[pos - 1] = null;
      toast(nameOf(b.id) + ' EN LA MANO');
    } else toast(p.guitar && p.guitar.dur > 0 ? 'LA GUITARRA EN LA MANO' : 'A PUÑO LIMPIO');
    S.cur = pos;
    sfx('grab', { x: p.x, y: p.y });
    hint('arma', 'O o la rueda del mouse: cambias de arma. Mantén O: la rueda para escoger.');
    hudDirty();
    return true;
  }
  // lo de la mano a la correa (armas.js, al agarrar otra). false si está llena
  function guarda() {
    var hi = heldInfo(), i = beltFree(); if (!hi || i < 0) return false;
    var got = call(ACH.armas, 'stow'); if (!got) return false;
    S.belt[i] = { id: got.id, dur: got.dur, max: got.max }; S.cur = 0; hudDirty(); return true;
  }
  function saca(id) {   // de la correa a la mano, esa misma (al bajar de un carro)
    for (var i = 0; i < S.belt.length; i++) { var b = S.belt[i]; if (b && b.id === id) { S.belt[i] = null; if (!call(ACH.armas, 'equip', b.id, b.dur)) { S.belt[i] = b; return false; } S.cur = i + 1; hudDirty(); return true; } }
    return false;
  }
  // la rueda de armas: lo de la mano, la guitarra y lo de la correa. pos: -1 la mano, 0 la guitarra, 1… la correa
  function opciones() {
    var G = G0(), p = G && G.player, hi = heldInfo(), L = []; if (!p || (p.held && p.held.mode !== 'hand')) return L;
    L.push({ pos: 0, id: 'guitarra', n: p.guitar && p.guitar.dur > 0 ? 'GUITARRA' : 'PUÑOS', icon: guitarIcon(), dur: p.guitar ? p.guitar.dur : 0, max: p.guitar && p.guitar.max, mano: !hi });
    if (hi) L.push({ pos: -1, id: hi.id, n: nameOf(hi.id), icon: itemIcon(hi.id), dur: hi.dur, max: hi.max, mano: true });
    S.belt.forEach(function (b, i) { if (b) L.push({ pos: i + 1, id: b.id, n: nameOf(b.id), icon: itemIcon(b.id), dur: b.dur, max: b.max }); }); return L;
  }
  function elige(pos) {
    var G = G0(), p = G && G.player, b = pos > 0 ? S.belt[pos - 1] : null, hi = heldInfo(); if (!p || pos < 0 || (pos > 0 && !b) || p.atkT >= 0) return false;
    if (hi && !guarda()) {   // la correa llena: cambian de sitio
      if (!b) { toast('La correa está llena: suelta algo (F) o cuélgalo en tu cuarto.'); sfx('ui.back'); return false; }
      var got = call(ACH.armas, 'stow'); if (!got) return false; S.belt[pos - 1] = { id: got.id, dur: got.dur, max: got.max }; if (!call(ACH.armas, 'equip', b.id, b.dur)) return false; S.cur = pos;
    } else if (b) saca(b.id); else S.cur = 0;
    sfx('grab', { x: p.x, y: p.y }); hudDirty(); return true;
  }
  function nameOf(id) {
    if (WEAPONS[id]) return WEAPONS[id].name;
    if (ARMOR[id]) return ARMOR[id].name;
    var D = ACH.inv && ACH.inv.defs; if (D && D[id]) return D[id].name;
    var CB = ACH.base && ACH.base.CATALOGO; if (CB && CB[id] && CB[id].name) return CB[id].name;   // v0.19 it. 6: muebles con su nombre (BAÚL DE LATA)
    var d = weaponDef(id); return d ? String(d.name).toUpperCase() : String(id).toUpperCase();
  }
  // un arma nueva (mesa de trabajo): a la correa; si está llena, a la percha del cuarto
  function giveWeapon(id) {
    var d = weaponDef(id); if (!d) return false;
    var max = d.balas ? d.balas + 1 : d.hold && d.hold.hits ? Math.round(d.hold.hits * ((ACH.cfg && ACH.cfg.durMul) || 1)) : 0, it = { id: id, dur: max, max: max };
    var i = beltFree();
    if (i >= 0) { S.belt[i] = it; hudDirty(); return 'correa'; }
    if (ACH.base && typeof ACH.base.armeroAdd === 'function' && ACH.base.armeroAdd(it)) return 'percha';
    return false;
  }

  /* ---------------- ARMADURA ---------------- */
  function armorDef() { var t = 0; SLOTS.forEach(function (sl) { var a = S.armor[sl]; if (a && a.dur > 0) t += ARMOR[a.id].def; }); return Math.min(CFG.armorCap, t); }
  function equipArmor(id) {
    var a = ARMOR[id]; if (!a) return false;
    if (invCount(id) <= 0) return false;
    var prev = S.armor[a.slot];
    if (call(ACH.inv, 'take', id, 1) !== true) return false;
    if (prev) {
      var left = call(ACH.inv, 'add', prev.id, 1);
      if (typeof left === 'number' && left > 0) { call(ACH.inv, 'add', id, 1); toast('No entra lo que tenías puesto en la mochila, causa.'); return false; }
      (S.spare[prev.id] = S.spare[prev.id] || []).push(prev.dur);
    }
    var sp = S.spare[id], dur = sp && sp.length ? sp.pop() : a.dur;
    S.armor[a.slot] = { id: id, dur: dur, max: a.dur };
    sfx('grab', {}); sfx('ui.ok');
    toast('Te pusiste: ' + a.name + ' (−' + Math.round(a.def * 100) + ' % de daño)');
    hint('armor', 'La armadura se gasta con cada golpe. Repárala en la mesa de trabajo de tu cuarto.');
    hudDirty();
    return true;
  }
  function unequipArmor(sl) {
    var a = S.armor[sl]; if (!a) return false;
    var left = call(ACH.inv, 'add', a.id, 1);
    if (typeof left !== 'number' || left > 0) { toast('La mochila está llena, causa.'); return false; }
    (S.spare[a.id] = S.spare[a.id] || []).push(a.dur);
    S.armor[sl] = null; sfx('ui.back'); hudDirty();
    return true;
  }
  // entities.js hurtPlayer (después de la dificultad): el quite esquiva todo y la armadura quita su %.
  function filterHurt(G, dmg, opts) {
    var p = G && G.player; if (!p) return dmg;
    if (p.dashI > 0) {
      if ((G.clock || 0) - (R.dodgeAt || -9) > 0.4) { R.dodgeAt = G.clock || 0; call(ACH.fx, 'text', p.x, p.y - 28, '¡QUITE!', '#3ad6ff'); sfx('whiff', { x: p.x, y: p.y }); }
      return 0;
    }
    var red = armorDef(); if (!(red > 0) || !(dmg > 0)) return dmg;
    var broke = [];
    SLOTS.forEach(function (sl) {
      var a = S.armor[sl]; if (!a || a.dur <= 0) return;
      a.dur -= 1;
      if (a.dur <= 0) { broke.push(ARMOR[a.id].name); S.armor[sl] = null; }
    });
    if (broke.length) { toast('¡Se rompió: ' + broke.join(', ') + '!'); sfx('skate.break', { x: p.x, y: p.y }); }
    if (Math.random() < 0.3) call(ACH.fx, 'text', p.x, p.y - 30, '¡CLANK!', '#c8ccd4');
    hudDirty();
    return Math.round(dmg * (1 - red) * 10) / 10;
  }

  /* ---------------- update (game.js, estado 'playing') ---------------- */
  function update(G, dt) {
    var p = G.player; if (!p) return;
    var I = ACH.input;
    if (I && I.pressed) {
      if (I.pressed(KEYS.luz)) toggleLuz(false);
      if (ACH.estilo) { if (ACH.estilo.rueda.paso(G, I, KEYS.arma, dt) === 'toque') swapWeapon(1); } else if (I.pressed(KEYS.arma)) swapWeapon(1);   // O: un toque, la siguiente; mantenida, la rueda (estilo.js)
    }
    try { guitarMoves(G, p, I); } catch (e) { warn('guitarra', e); }
    try { updateLuz(G, p, dt); } catch (e) { warn('luz', e); }
    if (S.cur > 0 && !p.held) { S.cur = 0; hudDirty(); }   // se rompió o la soltó
    for (var i = R.ghosts.length - 1; i >= 0; i--) { R.ghosts[i].t += dt; if (R.ghosts[i].t > R.ghosts[i].life) R.ghosts.splice(i, 1); }
    for (var j = R.dust.length - 1; j >= 0; j--) { var q = R.dust[j]; q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.9; q.vy *= 0.9; if (q.t > q.life) R.dust.splice(j, 1); }
    if (R.ring) { R.ring.t += dt; if (R.ring.t > 0.35) R.ring = null; }
    syncHud();
  }

  /* ---------------- dibujo en el mundo ---------------- */
  var DH = ACH.drawHooks = ACH.drawHooks || { ground: [], ysort: [], air: [], screen: [] };
  ['ground', 'ysort', 'air', 'screen'].forEach(function (k) { if (!Array.isArray(DH[k])) DH[k] = []; });
  DH.ground.push(function (ctx, G, cx, cy) {
    if (!G || G.state === 'base') return;
    if (R.dust.length) {
      for (var i = 0; i < R.dust.length; i++) { var q = R.dust[i], a = 1 - q.t / q.life; ctx.globalAlpha = 0.5 * a; ctx.fillStyle = '#b8b0a0'; ctx.fillRect(Math.round(q.x - cx), Math.round(q.y - cy - 1), q.s, q.s - 1); }
      ctx.globalAlpha = 1;
    }
    if (R.ring) {
      var k = R.ring.t / 0.35, rr = 6 + R.ring.r * k;
      ctx.globalAlpha = 0.7 * (1 - k); ctx.strokeStyle = '#ffe500'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(Math.round(R.ring.x - cx), Math.round(R.ring.y - cy), rr, rr * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1; ctx.lineWidth = 1;
    }
  });
  // v0.18 (COMBATE.md): la racha del REMATE se ve. Puntitos bajo los pies (uno por guitarrazo que conectó) y, con la racha lista,
  // el tercero parpadea en amarillo: el próximo guitarrazo es el remate.
  if (!Array.isArray(DH.air)) DH.air = [];
  DH.air.push(function (ctx, G, cx, cy) {
    var p = G && G.player; if (!p || G.state !== 'playing' || !(R.combo > 0) || !(p.hp > 0)) return;
    var left = CFG.combo.win - ((G.clock || 0) - R.comboT); if (left <= 0) return;
    var w = call(ent(), 'curWeapon', p); if (!w || w.kind !== 'guitar') return;
    var n = Math.min(R.combo, CFG.combo.need), x = Math.round(p.x) - cx - 7, y = Math.round(p.y) - cy + 4, ready = n >= CFG.combo.need;
    var fade = left < 0.35 && (Math.floor((G.clock || 0) * 16) & 1);
    for (var i = 0; i <= CFG.combo.need; i++) {
      var lit = i < n, last = i === CFG.combo.need;
      ctx.fillStyle = '#131015'; ctx.fillRect(x + i * 5 - 1, y - 1, 5, 4);
      ctx.fillStyle = lit ? (fade ? '#806a10' : '#ffe500') : last && ready ? ((Math.floor((G.clock || 0) * 10) & 1) ? '#ff2e88' : '#ffffff') : 'rgba(255,255,255,0.3)';
      ctx.fillRect(x + i * 5, y, 3, 2);
    }
    if (ready && !R.remateHint) { R.remateHint = 1; hint('remate', '¡Racha! El próximo guitarrazo seguido es el REMATE (pega casi el doble).'); }
  });
  DH.ysort.push(function (G) {
    if (!R.ghosts.length || !G || G.state === 'base') return null;
    var out = [];
    R.ghosts.forEach(function (gh) {
      out.push({ y: gh.y - 0.5, draw: function (ctx, cx, cy) {
        ctx.globalAlpha = 0.32 * (1 - gh.t / gh.life);
        ctx.drawImage(gh.spr, gh.x - cx - (gh.spr.ax || 0), gh.y - cy - (gh.spr.ay || 0));
        ctx.globalAlpha = 1;
      } });
    });
    return out;
  });

  /* ---------------- HUD: fila de equipo dentro de #hud ---------------- */
  var hudCv = null, hudG = null, HW = 62, HH = 12;
  function hudDirty() { R.sig = ''; }
  function buildHud() {
    if (hudCv) return true;
    var hud = document.getElementById('hud'); if (!hud) return false;
    var row = document.createElement('div'); row.className = 'eqrow'; row.setAttribute('data-ui', '');
    hudCv = mk(HW, HH); hudCv.className = 'eqcv'; row.appendChild(hudCv);
    hudCv.title = 'O cambia de arma · U linterna · Y quite';
    hud.appendChild(row);
    hudG = hudCv.getContext('2d'); hudG.imageSmoothingEnabled = false;
    return true;
  }
  var guitarIc = null;
  function guitarIcon() {
    if (guitarIc) return guitarIc;
    var c = mk(12, 12), g = c.getContext('2d');
    g.fillStyle = '#141216'; g.fillRect(1, 6, 6, 5); g.fillRect(6, 2, 2, 6); g.fillRect(7, 0, 4, 3);
    g.fillStyle = '#c07a3a'; g.fillRect(2, 7, 4, 3); g.fillStyle = '#6a3a1a'; g.fillRect(3, 8, 2, 1);
    g.fillStyle = '#e0c090'; g.fillRect(6, 3, 1, 4); g.fillStyle = '#3a2a20'; g.fillRect(8, 1, 2, 1);
    guitarIc = c; return c;
  }
  function itemIcon(id) {
    var IT = ACH.sprites && ACH.sprites.items; if (IT && IT[id] && IT[id].width) return IT[id];
    var c = call(ACH.inv, 'icon', id); return c && c.width ? c : null;
  }
  function durCol(f) { return f > 0.5 ? '#1fe07a' : f > 0.2 ? '#ffe500' : '#ff2e88'; }
  function syncHud() {
    if (!buildHud()) return;
    var G = G0(), p = G && G.player; if (!p) return;
    var hi = heldInfo(), lz = hasLuz();
    var sig = [hi ? hi.id + Math.round(hi.dur) : 'g' + (p.guitar ? Math.round(p.guitar.dur) : 0), S.cur,
      S.belt.map(function (b) { return b ? b.id + Math.round(b.dur) : '-'; }).join(','),
      SLOTS.map(function (sl) { var a = S.armor[sl]; return a ? a.id + a.dur : '-'; }).join(','),
      lz ? (S.luz.on ? 1 : 0) + ':' + Math.ceil(S.luz.bat / 10) : 'x', p.dashCD > 0 ? 1 : 0].join('|');
    if (sig === R.sig) return; R.sig = sig;
    var g = hudG; g.clearRect(0, 0, HW, HH);
    // mano
    // REVISION-JUEGO-2.md, it. 4: la barrita de lo que llevas en la mano tiene 2 px (antes 1) y, por debajo del 25 %, la casilla
    // se pone rosada: se ve antes de que se rompa (armas.js avisa con un crujido al cruzar ese punto).
    var ic = hi ? itemIcon(hi.id) : guitarIcon(), f = hi ? (hi.max ? hi.dur / hi.max : 1) : (p.guitar && p.guitar.max ? p.guitar.dur / p.guitar.max : 0);
    var low = f > 0 && f <= 0.25;
    g.fillStyle = low ? '#3a1426' : '#1d1a22'; g.fillRect(0, 0, 12, 12); g.strokeStyle = low ? '#ff2e88' : '#ffe500'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, 11, 11);
    if (ic) g.drawImage(ic, 1, 1, 10, 10);
    g.fillStyle = '#000'; g.fillRect(1, 9, 10, 2); g.fillStyle = durCol(f); g.fillRect(1, 9, Math.max(0, Math.round(10 * clamp(f, 0, 1))), 2);
    // correa
    for (var i = 0; i < S.belt.length && i < 2; i++) {
      var x = 13 + i * 11, b = S.belt[i];
      g.fillStyle = '#1d1a22'; g.fillRect(x, 1, 10, 10); g.strokeStyle = b ? '#7a7484' : '#3a3542'; g.strokeRect(x + 0.5, 1.5, 9, 9);
      if (b) { var bi = itemIcon(b.id); if (bi) g.drawImage(bi, x + 1, 2, 8, 8); var bf = b.max ? b.dur / b.max : 1; g.fillStyle = durCol(bf); g.fillRect(x + 1, 9, Math.max(1, Math.round(8 * bf)), 1); }
    }
    // armadura: 3 barritas (cabeza, cuerpo, piernas)
    SLOTS.forEach(function (sl, k) {
      var x = 37 + k * 4, a = S.armor[sl];
      g.fillStyle = '#2a2630'; g.fillRect(x, 1, 3, 10);
      if (a) { var af = a.dur / a.max, h = Math.max(1, Math.round(10 * af)); g.fillStyle = '#9ab4c8'; g.fillRect(x, 11 - h, 3, h); }
    });
    // linterna
    if (lz) {
      var on = S.luz.on, bf2 = clamp(S.luz.bat / 100, 0, 1);
      g.fillStyle = on ? '#ffe500' : '#5a5560'; g.fillRect(50, 2, 4, 4); g.fillRect(51, 6, 2, 2);
      g.fillStyle = '#000'; g.fillRect(55, 3, 7, 5); g.fillStyle = bf2 > 0.2 ? '#1fe07a' : '#ff2e88'; g.fillRect(56, 4, Math.max(0, Math.round(5 * bf2)), 3);
      if (on) { g.fillStyle = 'rgba(255,229,0,.5)'; g.fillRect(49, 8, 6, 3); }
    }
    // quite listo
    g.fillStyle = p.dashCD > 0 ? '#3a3542' : '#3ad6ff'; g.fillRect(50, 10, 12, 1);
  }
  function injectCss() {
    if (document.getElementById('eqCss')) return;
    var st = document.createElement('style'); st.id = 'eqCss';
    st.textContent =
      '.eqrow{display:flex;align-items:center}.eqcv{width:calc(var(--u)*62);height:calc(var(--u)*12);image-rendering:pixelated;display:block}' +
      'body.touch .eqrow{display:none}' +
      // mesa de trabajo
      '#eqBench{position:absolute;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:rgba(8,7,10,.72);font-family:var(--pixel)}' +
      '#eqBench.on{display:flex}' +
      '#eqBench .eb-box{position:relative;width:calc(var(--u)*300);max-width:96%;max-height:94%;display:flex;flex-direction:column;background:#131015;border:calc(var(--u)*1) solid #ff2e88;box-shadow:calc(var(--u)*3) calc(var(--u)*3) 0 #ffe500;padding:calc(var(--u)*5);gap:calc(var(--u)*3);color:#f2f2f2}' +
      '#eqBench h2{margin:0;font-family:var(--display);font-weight:400;font-size:calc(var(--u)*11);color:#ffe500;letter-spacing:.02em}' +
      '#eqBench .eb-sub{margin:0;font-family:var(--hand);font-size:calc(var(--u)*7);color:#c9c5cf}' +
      '#eqBench .eb-tabs{display:flex;gap:calc(var(--u)*2)}' +
      '#eqBench .eb-tabs button,#eqBench .eb-go,#eqBench .eb-x{font-family:var(--pixel);font-size:calc(var(--u)*5.5);background:#1d1a22;color:#f2f2f2;border:calc(var(--u)*1) solid #3a3542;padding:calc(var(--u)*1.5) calc(var(--u)*3);cursor:pointer;outline:none}' +
      '#eqBench .eb-tabs button.on{background:#ff2e88;color:#131015;border-color:#ff2e88}' +
      '#eqBench .eb-list{overflow-y:auto;display:flex;flex-direction:column;gap:calc(var(--u)*1.5);min-height:calc(var(--u)*60);max-height:calc(var(--u)*150);padding-right:calc(var(--u)*2)}' +
      '#eqBench .eb-row{display:flex;align-items:center;gap:calc(var(--u)*3);padding:calc(var(--u)*1.5) calc(var(--u)*2);border:calc(var(--u)*1) solid #2a2630;background:#18151c;cursor:pointer}' +
      '#eqBench .eb-row.sel{border-color:#ffe500;background:#221e28}' +
      '#eqBench .eb-row.ok .eb-n{color:#1fe07a}#eqBench .eb-row.dim{opacity:.62}' +
      '#eqBench .eb-row canvas{width:calc(var(--u)*16);height:calc(var(--u)*16);image-rendering:pixelated;flex:none}' +
      '#eqBench .eb-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:calc(var(--u)*.5)}' +
      '#eqBench .eb-n{font-size:calc(var(--u)*6);color:#ffe500}#eqBench .eb-tag{font-size:calc(var(--u)*4.5);color:#3ad6ff;margin-left:calc(var(--u)*2)}' +
      '#eqBench .eb-st{font-size:calc(var(--u)*4.5);color:#c9c5cf}#eqBench .eb-ing{font-size:calc(var(--u)*4.5);color:#c9c5cf}' +
      '#eqBench .eb-ing i{font-style:normal;color:#1fe07a}#eqBench .eb-ing i.no{color:#ff2e88}' +
      '#eqBench .eb-go{flex:none}#eqBench .eb-go:disabled{opacity:.35;cursor:default}' +
      '#eqBench .eb-go:not(:disabled){background:#1fe07a;color:#131015;border-color:#1fe07a}' +
      '#eqBench .eb-bar{display:inline-block;width:calc(var(--u)*30);height:calc(var(--u)*3);background:#000;border:calc(var(--u)*.5) solid #3a3542;vertical-align:middle;margin-left:calc(var(--u)*2)}#eqBench .eb-bar i{display:block;height:100%;background:#1fe07a}' +
      '#eqBench .eb-msg{margin:0;min-height:calc(var(--u)*7);font-family:var(--hand);font-size:calc(var(--u)*7);color:#1fe07a}' +
      '#eqBench .eb-help{margin:0;font-size:calc(var(--u)*4.5);color:#8a8494}' +
      '#eqBench .eb-x{position:absolute;right:calc(var(--u)*3);top:calc(var(--u)*3)}' +
      '#eqBench .eb-sum{font-size:calc(var(--u)*5);color:#c9c5cf;line-height:1.6}' +
      // botones táctiles
      '#tcDash{right:calc(env(safe-area-inset-right) + 236px);bottom:calc(env(safe-area-inset-bottom) + 40px);width:58px;height:58px;font-size:10px;border-color:rgba(58,214,255,.9);color:#bff2ff}' +
      '#tcGuardia{right:calc(env(safe-area-inset-right) + 302px);bottom:calc(env(safe-area-inset-bottom) + 34px);width:58px;height:58px;font-size:9px;border-color:rgba(58,214,255,.9);color:#bff2ff}' +
      '#tcLuz,#tcArma{width:46px;height:40px;font-size:9px;border-color:rgba(255,229,0,.8);color:#ffe500}' +
      '#tcLuz{right:calc(env(safe-area-inset-right) + 236px);bottom:calc(env(safe-area-inset-bottom) + 108px)}' +
      '#tcArma{right:calc(env(safe-area-inset-right) + 290px);bottom:calc(env(safe-area-inset-bottom) + 108px)}' +
      '#tcLuz.on{background:rgba(255,229,0,.35)}';
    document.head.appendChild(st);
  }

  /* ---------------- MESA DE TRABAJO (panel dentro del cuarto) ---------------- */
  // v0.19 it. 6 (REVISION-JUEGO.md): la mesa lista TODAS las recetas (las suyas primero): en tu cuarto todo se arma con mochila + baúles
  function benchRecipes() { var L = ACH.RECETAS || []; return L.filter(function (r) { return r && r.banco; }).concat(L.filter(function (r) { return r && !r.banco && r.out; })); }
  function chestCount(id) { return (ACH.base && typeof ACH.base.chestCount === 'function') ? (ACH.base.chestCount(id) | 0) : 0; }
  function have(id) { return invCount(id) + chestCount(id); }
  function spend(id, n) {
    var a = Math.min(n, invCount(id));
    if (a > 0) call(ACH.inv, 'take', id, a);
    if (n - a > 0) call(ACH.base, 'chestTake', id, n - a);
  }
  function unitOf(id, n) { var D = ACH.inv && ACH.inv.defs, d = D && D[id]; return d ? (n === 1 ? d.unit : d.plural) : id; }
  function kindOf(r) {
    var id = r.out.id;
    if (WEAPONS[id]) return 'arma';
    if (ARMOR[id]) return 'armadura';
    if (ACH.base && ACH.base.CATALOGO && ACH.base.CATALOGO[id] && !(ACH.inv && ACH.inv.defs && ACH.inv.defs[id])) return 'mueble';
    return r.banco ? 'objeto' : 'calle';
  }
  var TAG = { arma: 'ARMA → CORREA', armadura: 'ARMADURA → MOCHILA', mueble: 'MUEBLE → CUARTO', objeto: 'HERRAMIENTA → MOCHILA', calle: 'DEL RECETARIO → MOCHILA' };
  function statsOf(r) {
    var id = r.out.id, w = WEAPONS[id], a = ARMOR[id], dm = (ACH.cfg && ACH.cfg.durMul) || 1;
    if (w) { var h = w.hold; if (h.guard) return 'Daño ' + fmt(h.dmg) + ' · alcance ' + h.range + ' · ' + Math.round(h.hits * dm) + ' golpes · rompe cascos'; return 'Daño ' + fmt(h.dmg) + ' · alcance ' + h.range + ' · ' + Math.round(h.hits * dm) + ' golpes'; }
    if (a) return SLOT_NAME[a.slot] + ' · −' + Math.round(a.def * 100) + ' % daño · aguanta ' + a.dur + ' golpes' + (a.dash ? ' · quite más barato' : '') + (a.spd ? ' · pesa' : '');
    return r.desc || '';
  }
  function recStatus(r) {
    var ok = true, parts = r.need.map(function (q) { var h = have(q[0]); if (h < q[1]) ok = false; return { id: q[0], n: q[1], have: h, ok: h >= q[1] }; });
    return { ok: ok, parts: parts };
  }
  function craft(r) {
    var st = recStatus(r); if (!st.ok) return { ok: false, msg: 'Te falta material, causa.' };
    var k = kindOf(r), id = r.out.id, n = r.out.n || 1, where;
    if (k === 'arma') {
      if (beltFree() < 0 && !(ACH.base && ACH.base.armeroFree && ACH.base.armeroFree() > 0)) return { ok: false, msg: 'La correa y la percha están llenas, causa.' };
      r.need.forEach(function (q) { spend(q[0], q[1]); });
      where = giveWeapon(id);
      return { ok: !!where, msg: where === 'percha' ? '¡' + nameOf(id) + ' listo! Colgado en tu percha (la correa está llena).' : '¡' + nameOf(id) + ' listo! Va en tu correa: O para sacarlo.' };
    }
    if (k === 'mueble') {
      if (!(ACH.base && ACH.base.give)) return { ok: false, msg: 'Primero consigue un cuarto.' };
      r.need.forEach(function (q) { spend(q[0], q[1]); });
      ACH.base.give(id, n);
      return { ok: true, msg: '¡' + nameOf(id) + ' al almacén del cuarto! (C para decorar)' };
    }
    var D = ACH.inv && ACH.inv.defs, d = D && D[id];
    if (d && d.stack === 1 && invCount(id) > 0) return { ok: false, msg: 'Ya tienes uno en la mochila, causa.' };
    var left = call(ACH.inv, 'add', id, n);
    if (typeof left !== 'number') return { ok: false, msg: 'Sin mochila no hay dónde guardarlo.' };
    if (left > 0) { if (left < n) call(ACH.inv, 'take', id, n - left); return { ok: false, msg: '¡Ya no entra nada en la mochila, causa!' }; }
    r.need.forEach(function (q) { spend(q[0], q[1]); });
    return { ok: true, msg: '¡' + nameOf(id) + ' a la mochila!' + (ARMOR[id] ? ' USAR para ponértelo.' : '') };
  }
  // reparar: guitarra (1 cuerda + 1 tabla) · armas y armadura (la mitad del material principal de su receta)
  function recipeFor(id) { var L = ACH.RECETAS || []; for (var i = 0; i < L.length; i++) if (L[i].out && L[i].out.id === id) return L[i]; return null; }
  function repairCost(id) {
    if (id === 'guitarra') return [['cuerdas', 1], ['tablas', 1]];
    var r = recipeFor(id); if (!r) return [['uhu', 1]];
    return [[r.need[0][0], Math.max(1, Math.ceil(r.need[0][1] / 2))]];
  }
  function repairTargets() {
    var G = G0(), p = G && G.player, out = [];
    if (p && p.guitar) out.push({ key: 'guitarra', id: 'guitarra', name: 'GUITARRA', dur: p.guitar.dur, max: p.guitar.max, set: function () { p.guitar.dur = p.guitar.max; } });
    var hi = heldInfo();
    if (hi && hi.max > 0) out.push({ key: 'mano', id: hi.id, name: nameOf(hi.id) + ' (EN LA MANO)', dur: hi.dur, max: hi.max, set: function () { var h = p.held; if (h) { h.dur = hi.max; if (h.L) h.L.dur = hi.max; } } });
    S.belt.forEach(function (b, i) { if (b && b.max > 0) out.push({ key: 'belt' + i, id: b.id, name: nameOf(b.id) + ' (CORREA ' + (i + 1) + ')', dur: b.dur, max: b.max, set: function () { b.dur = b.max; } }); });
    SLOTS.forEach(function (sl) { var a = S.armor[sl]; if (a) out.push({ key: 'arm' + sl, id: a.id, name: ARMOR[a.id].name + ' (' + SLOT_NAME[sl] + ')', dur: a.dur, max: a.max, set: function () { a.dur = a.max; } }); });
    return out;
  }
  function doRepair(t) {
    if (t.dur >= t.max - 0.01) return { ok: false, msg: 'Eso está como nuevo, causa.' };
    var cost = repairCost(t.id), ok = cost.every(function (q) { return have(q[0]) >= q[1]; });
    if (!ok) return { ok: false, msg: 'Para repararlo te falta: ' + cost.map(function (q) { return q[1] + ' ' + unitOf(q[0], q[1]); }).join(', ') + '.' };
    cost.forEach(function (q) { spend(q[0], q[1]); });
    t.set(); hudDirty();
    return { ok: true, msg: '¡' + t.name.replace(/ \(.*$/, '') + ' reparado al cien!' };
  }
  var MATS = ['tablas', 'chatarra', 'jebe', 'botella', 'trapo', 'gasolina', 'cuerdas', 'pilas', 'piedras'];

  var B = { el: null, open: false, tab: 'armar', i: 0, rows: [], msg: '' };
  function benchOpen() { return B.open; }
  function buildBench() {
    if (B.el) return;
    injectCss();
    var root = document.createElement('div'); root.id = 'eqBench'; root.setAttribute('data-ui', '');
    root.innerHTML = '<div class="eb-box"><h2>MESA DE TRABAJO</h2><p class="eb-sub">Usa lo de tu mochila y lo de tus baúles.</p>' +
      '<div class="eb-tabs"><button type="button" tabindex="-1" data-t="armar">ARMAR</button><button type="button" tabindex="-1" data-t="reparar">REPARAR</button><button type="button" tabindex="-1" data-t="guardar">GUARDAR</button></div>' +
      '<div class="eb-list"></div><p class="eb-msg"></p><p class="eb-help">↑↓ elegir · ←→ pestaña · ENTER armar / reparar · T seguir · I mochila · ESC, E o L cerrar</p>' +
      '<button type="button" tabindex="-1" class="eb-x">✕</button></div>';
    var stage = document.getElementById('stage') || document.body;
    stage.appendChild(root);
    B.el = root; B.list = root.querySelector('.eb-list'); B.msgEl = root.querySelector('.eb-msg');
    Array.prototype.forEach.call(root.querySelectorAll('.eb-tabs button'), function (b) {
      b.addEventListener('mousedown', function (e) { e.preventDefault(); e.stopPropagation(); });
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); setTab(b.getAttribute('data-t')); });
    });
    root.querySelector('.eb-x').addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); closeBench(); });
    ['mousedown', 'click', 'pointerdown', 'touchstart', 'wheel'].forEach(function (t) { root.addEventListener(t, function (e) { e.stopPropagation(); }, t === 'touchstart' || t === 'wheel' ? { passive: true } : false); });
  }
  function setTab(t) { B.tab = t; B.i = 0; B.msg = ''; sfx('ui.move'); renderBench(); }
  function openBench(rid) {   // v0.19 it. 6: rid = receta a elegir (ARMAR → A LA MESA desde el recetario)
    buildBench(); B.open = true; B.i = 0; B.msg = ''; B.tab = 'armar';
    B.el.classList.add('on'); sfx('ui.open', {});
    renderBench();
    if (typeof rid === 'string') {
      for (var i = 0; i < B.rows.length; i++) if (B.rows[i].rid === rid) { B.i = i; B.msg = 'ENTER para armarlo.'; renderBench(); break; }
    }
    return true;
  }
  function closeBench() { if (!B.open) return; B.open = false; if (B.el) B.el.classList.remove('on'); sfx('ui.back', {}); call(ACH.input, 'reset'); }
  function iconCanvas(id, kind) {
    var c = mk(24, 24), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    var src = null;
    if (kind === 'mueble' && ACH.base && ACH.base.icon) src = call(ACH.base, 'icon', id, 24);
    if (!src && id === 'guitarra') src = guitarIcon();
    if (!src) { var IT = ACH.sprites && ACH.sprites.items, s = IT && IT[id]; src = s && s.big && s.big.width ? s.big : (s && s.width ? s : call(ACH.inv, 'iconBig', id)); }
    if (src && src.width) { var k = Math.max(1, Math.floor(24 / Math.max(src.width, src.height))); var w = src.width * k, h = src.height * k; g.drawImage(src, (24 - w) >> 1, (24 - h) >> 1, w, h); }
    return c;
  }
  function el(tag, cls, parent, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (parent) parent.appendChild(e); return e; }
  function renderBench() {
    if (!B.el) return;
    Array.prototype.forEach.call(B.el.querySelectorAll('.eb-tabs button'), function (b) { b.classList.toggle('on', b.getAttribute('data-t') === B.tab); });
    var L = B.list; L.innerHTML = ''; B.rows = [];
    if (B.tab === 'armar') {
      var list = benchRecipes().map(function (r) { return { r: r, st: recStatus(r) }; });
      list.forEach(function (o, k) { o.k = k; });
      list.sort(function (a, b) { return ((b.st.ok ? 2 : 0) + (b.r.banco ? 1 : 0)) - ((a.st.ok ? 2 : 0) + (a.r.banco ? 1 : 0)) || a.k - b.k; });
      B.recs = list.map(function (o) { return o.r; });   // v0.19: T sigue la receta elegida
      list.forEach(function (o, i) {
        var r = o.r, k = kindOf(r), row = el('div', 'eb-row' + (o.st.ok ? ' ok' : ' dim'), L);
        row.appendChild(iconCanvas(r.out.id, k));
        var m = el('div', 'eb-main', row), top = el('div', '', m);
        el('span', 'eb-n', top, r.name || nameOf(r.out.id)); el('span', 'eb-tag', top, TAG[k]);
        el('div', 'eb-st', m, statsOf(r));
        var ing = el('div', 'eb-ing', m);
        // v0.19 it. 6: las mismas fichas que el recetario (MATERIAL lo-que-tienes/lo-que-pide)
        o.st.parts.forEach(function (q) { el('i', q.ok ? 'ok' : 'no', ing, nameOf(q.id) + ' ' + Math.min(q.have, 99) + '/' + q.n); });
        if (!o.st.ok && ACH.inv && ACH.inv.whereText) {   // v0.19 (REVISION-JUEGO.md, it. 2): dónde se consigue lo que falta
          var wt = ACH.inv.whereText(o.st.parts.filter(function (q) { return !q.ok; }).map(function (q) { return q.id; }));
          if (wt) el('div', 'eb-where', m, 'DÓNDE: ' + wt);
        }
        if (ACH.inv && ACH.inv.tracked && ACH.inv.tracked() === r.id) row.classList.add('trk');
        // it. 10 (REVISION-JUEGO.md): ARMAR y SEGUIR, como en el recetario
        var bx = el('div', 'eb-btns', row), go = el('button', 'eb-go', bx, 'ARMAR'); go.type = 'button'; go.tabIndex = -1; go.disabled = !o.st.ok;
        var on = !!(ACH.inv && ACH.inv.tracked && ACH.inv.tracked() === r.id), tb = el('button', 'eb-trk' + (on ? ' on' : ''), bx, on ? 'SIGUIENDO' : 'SEGUIR'); tb.type = 'button'; tb.tabIndex = -1;
        tb.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); benchTrack(r.id); });
        B.rows.push({ el: row, rid: r.id, act: function () { var res = craft(r); if (res.ok) call(ACH.inv, 'trackDone', r.id); B.msg = res.msg; sfx(res.ok ? 'craft' : 'shop.nomoney', { id: r.out.id }); if (res.ok) sfx('grab', {}); renderBench(); } });
      });
      if (!list.length) el('p', 'eb-sum', L, 'No hay recetas para la mesa.');
    } else if (B.tab === 'reparar') {
      repairTargets().forEach(function (t) {
        var row = el('div', 'eb-row' + (t.dur < t.max - 0.01 ? ' ok' : ' dim'), L);
        row.appendChild(iconCanvas(t.id, ''));
        var m = el('div', 'eb-main', row), top = el('div', '', m);
        el('span', 'eb-n', top, t.name);
        var st = el('div', 'eb-st', m, Math.max(0, Math.round(t.dur)) + ' / ' + Math.round(t.max)), bar = el('span', 'eb-bar', st), bi = el('i', '', bar);
        bi.style.width = Math.round(clamp(t.max ? t.dur / t.max : 0, 0, 1) * 100) + '%';
        var cost = repairCost(t.id), ing = el('div', 'eb-ing', m);
        cost.forEach(function (q) { var h = have(q[0]); el('i', h >= q[1] ? 'ok' : 'no', ing, nameOf(q[0]) + ' ' + Math.min(h, 99) + '/' + q[1]); });
        var go = el('button', 'eb-go', row, 'REPARAR'); go.type = 'button'; go.tabIndex = -1;
        go.disabled = !(t.dur < t.max - 0.01) || !cost.every(function (q) { return have(q[0]) >= q[1]; });
        B.rows.push({ el: row, act: function () { var res = doRepair(t); B.msg = res.msg; sfx(res.ok ? 'craft' : 'shop.nomoney', {}); renderBench(); } });
      });
    } else {
      var tot = (ACH.base && ACH.base.chestTotals) ? call(ACH.base, 'chestTotals') || {} : {}, ids = Object.keys(tot).sort();
      var row = el('div', 'eb-row ok', L);
      row.appendChild(iconCanvas('tablas', ''));
      var m2 = el('div', 'eb-main', row); el('span', 'eb-n', m2, 'GUARDAR MATERIALES');
      el('div', 'eb-st', m2, 'Todo lo de armar que tengas en la mochila pasa a tus baúles. La mesa lo usa igual.');
      var go2 = el('button', 'eb-go', row, 'GUARDAR'); go2.type = 'button'; go2.tabIndex = -1;
      go2.disabled = !MATS.some(function (id) { return invCount(id) > 0; });
      B.rows.push({ el: row, act: function () {
        var r0 = call(ACH.base, 'depositMats', MATS);
        B.msg = r0 && r0.moved ? 'Guardaste ' + r0.moved + ' cosas en tus baúles.' + (r0.left ? ' (No entró todo: arma otro baúl.)' : '') : (r0 && r0.left ? 'Tus baúles están llenos, causa.' : 'No tienes materiales en la mochila.');
        sfx(r0 && r0.moved ? 'ui.ok' : 'ui.back', {}); renderBench();
      } });
      var cap = call(ACH.base, 'chestCap') || { used: 0, total: 0 };
      var sum = el('div', 'eb-sum', L);
      sum.appendChild(document.createTextNode('EN TUS BAÚLES (' + cap.used + '/' + cap.total + ' casillas): '));
      sum.appendChild(document.createTextNode(ids.length ? ids.map(function (id) { return tot[id] + ' ' + unitOf(id, tot[id]); }).join(' · ') : 'nada todavía.'));
    }
    B.i = clamp(B.i, 0, Math.max(0, B.rows.length - 1));
    B.rows.forEach(function (rw, i) {
      rw.el.classList.toggle('sel', i === B.i);
      rw.el.addEventListener('mouseenter', function () { B.i = i; B.rows.forEach(function (q, j) { q.el.classList.toggle('sel', j === i); }); });
      rw.el.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); B.i = i; rw.act(); });
    });
    var cur = B.rows[B.i]; if (cur && cur.el.scrollIntoView) { try { cur.el.scrollIntoView({ block: 'nearest' }); } catch (e) { /* nada */ } }
    B.msgEl.textContent = B.msg || '';
  }
  function benchTrack(rid) {
    if (!(rid && ACH.inv && ACH.inv.track)) return;
    var on = ACH.inv.tracked() !== rid; ACH.inv.track(on ? rid : null);
    B.msg = on ? 'Siguiendo la receta: la ves en el HUD.' : 'Ya no sigues esa receta.'; sfx(on ? 'ui.ok' : 'ui.back'); renderBench();
  }
  function benchKey(e) {
    if (!B.open) return;
    var c = e.code || e.key;
    if (/^F\d+$/.test(c) || e.ctrlKey || e.metaKey) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.type !== 'keydown') return;
    var TABS = ['armar', 'reparar', 'guardar'], ti = TABS.indexOf(B.tab);
    switch (c) {
      case 'Escape': case 'KeyE': case 'KeyP': closeBench(); break;
      case 'ArrowUp': case 'KeyW': B.i = Math.max(0, B.i - 1); sfx('ui.move'); renderBench(); break;
      case 'ArrowDown': case 'KeyS': B.i = Math.min(B.rows.length - 1, B.i + 1); sfx('ui.move'); renderBench(); break;
      case 'ArrowLeft': case 'KeyA': setTab(TABS[(ti + 2) % 3]); break;
      case 'ArrowRight': case 'KeyD': case 'Tab': setTab(TABS[(ti + 1) % 3]); break;
      case 'Enter': case 'NumpadEnter': case 'Space': case 'KeyF': if (!e.repeat && B.rows[B.i]) B.rows[B.i].act(); break;
      case 'KeyT':   // v0.19: seguir la receta (HUD)
        if (!e.repeat && B.tab === 'armar' && B.rows[B.i] && B.rows[B.i].rid) benchTrack(B.rows[B.i].rid);
        break;
      case 'KeyL': if (!e.repeat) closeBench(); break;   // it. 10: en el cuarto, L abre y cierra la mesa
      case 'KeyI': if (!e.repeat) { closeBench(); call(ACH.inv, 'open'); } break;   // de la mesa a la mochila
    }
  }
  window.addEventListener('keydown', benchKey, true);
  window.addEventListener('keyup', function (e) { if (B.open) { e.stopImmediatePropagation(); } }, true);

  /* ---------------- mouse: clic derecho = quite · rueda = cambiar de arma ---------------- */
  function onWorld(e) { var t = e.target; return !!(t && (t.id === 'world' || (t.closest && t.closest('#stage')) )) && !(t.closest && t.closest('button, #inv, #eqBench, [data-ui], .screen')); }
  window.addEventListener('mousedown', function (e) { if (e.button === 2 && playing() && !invOpen() && onWorld(e)) { R.rmb = true; e.preventDefault(); } });
  window.addEventListener('contextmenu', function (e) { if (playing() && onWorld(e)) e.preventDefault(); });
  window.addEventListener('wheel', function (e) {
    if (!playing() || invOpen() || !onWorld(e)) return;
    var now = (window.performance ? performance.now() : Date.now());
    if (now - R.lastWheel < 180 || !(Math.abs(e.deltaY) > 2)) return;
    R.lastWheel = now; swapWeapon(e.deltaY > 0 ? 1 : -1);
  }, { passive: true });

  /* ---------------- táctil: QUITE, GUARDIA (mantener), LUZ y ARMA ---------------- */
  var tcBtns = null;
  function buildTouch() {
    if (tcBtns || !(ACH.touch && ACH.touch.on)) return;
    var host = document.getElementById('tc'); if (!host) { var g = document.getElementById('tcGuit'); host = g && g.parentNode; }
    if (!host) return;
    injectCss();
    tcBtns = {};
    [['tcDash', 'QUITE', function () { R.rmb = true; }], ['tcLuz', 'LUZ', function () { toggleLuz(false); }], ['tcArma', 'ARMA', function () { if (!ACH.estilo || !ACH.estilo.rueda.dedo()) swapWeapon(1); }], ['tcGuardia', 'GUARDIA', function () { ACH.input.press('KeyN'); }, function () { ACH.input.release('KeyN'); }]].forEach(function (d) {
      var b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.id = d[0]; b.className = 'tcb' + (d[0] === 'tcDash' || d[3] ? '' : ' hide'); b.textContent = d[1];
      b.addEventListener('touchstart', function (e) { e.preventDefault(); e.stopPropagation(); if (playing()) { d[2](); if (d[3]) b.classList.add('on'); } }, { passive: false });
      if (d[3]) ['touchend', 'touchcancel'].forEach(function (n) { b.addEventListener(n, function (e) { e.preventDefault(); e.stopPropagation(); d[3](); b.classList.remove('on'); }, { passive: false }); });
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); });
      host.appendChild(b); tcBtns[d[0]] = b;
    });
  }
  function syncTouch() {
    if (!(ACH.touch && ACH.touch.on)) return;
    buildTouch(); if (!tcBtns) return;
    var any = S.belt.some(Boolean) || !!heldInfo();
    tcBtns.tcLuz.classList.toggle('hide', !hasLuz()); tcBtns.tcLuz.classList.toggle('on', !!S.luz.on);
    tcBtns.tcArma.classList.toggle('hide', !any);
  }
  setInterval(function () { try { syncTouch(); } catch (e) { /* nada */ } }, 500);

  /* ---------------- partida nueva: se vacía como la mochila ---------------- */
  var lastState = null;
  setInterval(function () {
    var G = G0(); if (!G) return;
    if (G.state === 'intro' && lastState !== 'intro' && lastState !== 'paused') reset();
    lastState = G.state;
  }, 150);

  /* ---------------- pistas de la primera vez ---------------- */
  var HKEY = 'achorado.equipo.pistas.v1', seen = null;
  function hint(id, txt) {
    if (!seen) { try { seen = JSON.parse(window.localStorage.getItem(HKEY) || '{}') || {}; } catch (e) { seen = {}; } }
    if (seen[id]) return; seen[id] = 1;
    try { window.localStorage.setItem(HKEY, JSON.stringify(seen)); } catch (e) { /* memoria */ }
    setTimeout(function () { toast(txt); }, 900);
  }

  /* ---------------- arranque ---------------- */
  function init() {
    injectCss();
    var a = registerItems(), b = registerWeapons(); wrapArmas(); ensureIcons();
    try { if (ACH.base && typeof ACH.base.grant === 'function') ACH.base.grant('mesaTrabajo'); } catch (e) { warn('grant', e); }
    return a && b;
  }
  init();
  // por si inventario.js / armas.js terminan de cargar después (otras páginas)
  var tries = 0, tm = setInterval(function () { if (init() || ++tries > 20) clearInterval(tm); }, 300);
  (ACH.levelHooks = ACH.levelHooks || []).push(function () { R.ghosts.length = 0; R.dust.length = 0; R.slam = false; R.combo = 0; R.luzAngSet = false; hudDirty(); });

  /* ---------------- v0.19 (REVISION-JUEGO.md, it. 4): la armadura se ve puesta en Alexander ----------------
     Casco sobre la cabeza, chaleco sobre el pecho y canilleras/rodilleras en las piernas, dibujados justo después de Alexander
     (gancho ysort: lo que pasa por delante lo tapa igual que a él). Se gasta: con poco aguante, el color se apaga. */
  function shade(hex, k) { var n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; return 'rgb(' + Math.round(r * k) + ',' + Math.round(g * k) + ',' + Math.round(b * k) + ')'; }
  function drawArmorOn(g, p, G, cx, cy) {
    if (!p || !(p.hp > 0) || (p.invisT > 0)) return;
    var x = Math.round(p.x) - cx, y = Math.round(p.y) - cy - Math.round(p.z || 0), dir = p.dir || 'down', side = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
    var hx = x + (side < 0 ? -1 : 0);
    if (p.hurtT > 0 && Math.floor(p.hurtT * 20) % 2 === 0) g.globalAlpha = 0.45;
    var ink = '#131015';
    SLOTS.forEach(function (sl) {
      var a = S.armor[sl]; if (!a || !ARMOR[a.id]) return;
      var A = ARMOR[a.id], k = a.max ? 0.65 + 0.35 * clamp(a.dur / a.max, 0, 1) : 1, c = shade(A.tint, k), hi = shade(A.tint, Math.min(1.35, k + 0.35));
      if (sl === 'cabeza') {
        var ty = y - 24;
        if (a.id === 'cascoMoto') {
          ty = y - 25;
          g.fillStyle = ink; g.fillRect(hx - 5, ty - 1, 10, 9);
          g.fillStyle = c; g.fillRect(hx - 4, ty, 8, 7);
          g.fillStyle = '#c8303a'; g.fillRect(hx - 4, ty + 1, 8, 1);   // franja
          if (dir !== 'up') { g.fillStyle = '#7fd0ff'; g.fillRect(side > 0 ? hx : side < 0 ? hx - 4 : hx - 3, ty + 4, side ? 4 : 6, 2); g.fillStyle = '#ffffff'; g.fillRect(side > 0 ? hx + 1 : hx - 2, ty + 4, 1, 1); }
        } else {
          g.fillStyle = ink; g.fillRect(hx - 4, ty - 1, 8, 4); g.fillRect(hx - 5, ty + 2, 10, 3);
          g.fillStyle = c; g.fillRect(hx - 3, ty, 6, 3); g.fillRect(hx - 4, ty + 3, 8, 1);
          g.fillStyle = hi; g.fillRect(hx - 2, ty, 2, 1);
        }
      } else if (sl === 'cuerpo') {
        var by = y - 15, bw = side ? 6 : 8, bx = x - (bw >> 1) + (side < 0 ? -1 : 0);
        g.fillStyle = ink; g.fillRect(bx - 1, by - 1, bw + 2, 7);
        g.fillStyle = c; g.fillRect(bx, by, bw, 5);
        g.fillStyle = hi;
        if (a.id === 'petoLata') { g.fillRect(bx + 1, by + 1, 1, 1); g.fillRect(bx + bw - 2, by + 1, 1, 1); g.fillRect(bx + 1, by + 3, 1, 1); g.fillRect(bx + bw - 2, by + 3, 1, 1); }
        else if (a.id === 'chalecoLlanta') { g.fillStyle = '#4a4a52'; g.fillRect(bx, by + 1, bw, 1); g.fillRect(bx, by + 3, bw, 1); }
        else { g.fillStyle = '#d8c090'; g.fillRect(bx + 1, by + 2, bw - 2, 1); }   // cinta de embalaje
      } else if (sl === 'piernas') {
        var ly = y - 6;
        [-3, 1].forEach(function (o) { var lx = x + o + (side < 0 ? -1 : 0); g.fillStyle = ink; g.fillRect(lx - 1, ly - 1, 4, 4); g.fillStyle = c; g.fillRect(lx, ly, 2, 2); g.fillStyle = hi; g.fillRect(lx, ly, 1, 1); });
      }
    });
    g.globalAlpha = 1;
  }
  (function () {
    var DHa = ACH.drawHooks = ACH.drawHooks || { ground: [], ysort: [], air: [], screen: [] };
    if (!Array.isArray(DHa.ysort)) DHa.ysort = [];
    DHa.ysort.push(function (G) {
      var p = G && G.player; if (!p || !(p.hp > 0)) return null;
      if (!S.armor.cabeza && !S.armor.cuerpo && !S.armor.piernas) return null;
      return [{ y: p.y + 0.05, draw: function (g, cx, cy, G2) { drawArmorOn(g, p, G2 || G, cx, cy); } }];
    });
  })();

  ACH.equipo = { guarda: guarda, saca: saca, opciones: opciones, elige: elige, correa: function () { return S.belt; },
    CFG: CFG, WEAPONS: WEAPONS, ARMOR: ARMOR, SLOTS: SLOTS, KEYS: KEYS,
    playerStep: playerStep, filterHurt: filterHurt, update: update, carry: carry, restore: restore, reset: reset,
    swapWeapon: swapWeapon, giveWeapon: giveWeapon, equipArmor: equipArmor, unequipArmor: unequipArmor, armorDef: armorDef,
    toggleLuz: function () { return toggleLuz(false); }, luzOn: function () { return !!S.luz.on; },
    dash: function () { R.rmb = true; }, barrida: function () { R.slide = true; }, openBench: openBench, closeBench: closeBench, benchOpen: benchOpen,
    state: function () { return carry(); }
  };
  ACH.debug = ACH.debug || {};
  ACH.debug.equipo = {
    state: function () { var G = G0(), p = G && G.player; return { eq: carry(), armorDef: armorDef(), combo: R.combo, dash: p ? { t: p.dashT, i: p.dashI, cd: p.dashCD } : null, held: heldInfo() }; },
    give: function () {
      for (var id in WEAPONS) giveWeapon(id);
      ['tablas', 'chatarra', 'jebe', 'trapo', 'botella', 'cuerdas', 'pilas'].forEach(function (m) { call(ACH.inv, 'add', m, 10); });
      call(ACH.inv, 'add', 'linterna', 1); call(ACH.inv, 'add', 'cascoObra', 1); call(ACH.inv, 'add', 'chalecoLlanta', 1);
      return ACH.debug.equipo.state();
    },
    weapon: function (id) { return giveWeapon(id || 'machete'); },
    armor: function (id) { call(ACH.inv, 'add', id || 'cascoObra', 1); return equipArmor(id || 'cascoObra'); },
    dash: function () { R.rmb = true; return true; },
    luz: function (on) { if (!hasLuz()) call(ACH.inv, 'add', 'linterna', 1); if (!!on !== S.luz.on) toggleLuz(false); return S.luz; },
    bench: function () { return openBench(); },
    craft: function (rid) { var r = benchRecipes().filter(function (x) { return x.id === rid; })[0]; return r ? craft(r) : { ok: false, msg: 'no existe' }; },
    repair: function () { return repairTargets().map(function (t) { return doRepair(t); }); }
  };
})();
