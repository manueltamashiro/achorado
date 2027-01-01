/* ACHORADO — js/engine/esgrima.js → ACH.esgrima: el estilo de pelea de Alexander (ESGRIMA.md).
 *
 *  GOLPES (el mismo botón de siempre; el golpe sale según lo que estás haciendo):
 *    batazo     a dos manos, de lado a lado: derecha → izquierda y, si sigues pegando, izquierda → derecha. Arco ancho; empuja de costado.
 *    katanazo   de arriba abajo, recto: corriendo, después de una ¡PARADA! y como REMATE (equipo.js). Arco angosto, más largo, más daño.
 *    estocada   de esgrima: en guardia + golpe. Poco daño, llega lejos y EMPUJA; el empujado se lleva a los de atrás (¡BOLOS!).
 *  DEFENSA:
 *    guardia    mantener N (clic derecho en primera persona): tapa lo que viene de frente y gasta aliento. Sin aliento, se rompe.
 *    ¡PARADA!   levantar la guardia justo antes de la mordida: no gasta nada, el zombie queda abierto y el siguiente golpe es katanazo.
 *    quite      (equipo.js) también con guardia + salto, o doble toque de A, S o D en primera persona. Sin dirección: para atrás.
 *  MOVIMIENTO (primera persona): arranca y frena con peso, de espaldas y de costado va más lento, el cuerpo se inclina.
 *  POSES: `hands()` da la guitarra y las dos manos en espacio de cámara (agreste.js); `body()` lleva lo mismo al muñeco 3D (modelos3d.js).
 *  Una pose es {P: mano derecha, D: hacia dónde apunta la caja, N: hacia dónde mira la tapa, l: 1 = la izquierda también agarra}. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var P = {
    chain: 0.8,                                                            // s para que el siguiente batazo salga del otro lado
    bat: { arc: 1.22, side: 0.42, step: 2 },                               // side: cuánto se tuerce el empuje hacia donde va el barrido (rad)
    katana: { dmg: 1.5, arc: 0.62, range: 4, knock: 0.9, cost: 1.5, step: 9 },
    estocada: { dmg: 0.5, arc: 0.5, range: 11, knock: 118, stun: 0.55, cost: 0.9, step: 13, bolo: 0.28 },
    guard: { half: 1.35, walk: 0.55, parry: 0.2, parryCD: 0.35, cost: 5, perDmg: 0.45, chip: 0.25, fist: 0.5, breakMul: 0.6, breakStun: 0.45, lock: 0.7, regen: 0.35 },
    parry: { stun: 0.5, open: 0.7, push: 26, air: 10, riposte: 0.9 },
    move: { back: 0.30, side: 0.10, runCone: 0.25, tau: 0.075, tauStop: 0.06, tapMs: 230 }
  };
  // tiempos de la guitarra (los otros pesos ya traen los suyos): [duración, cuadro del golpe, enfriamiento] × los de CFG
  var TIME = { bat: [1.2, 1.12, 1], katana: [1.60, 1.75, 1.50], estocada: [1.35, 1.25, 1.25] };
  var S = { side: -1, at: -9, riposte: -9, lastGuard: -9, lock: 0, tap: null };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function wrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  function call(o, f) { try { return o && typeof o[f] === 'function' ? o[f].apply(o, Array.prototype.slice.call(arguments, 2)) : undefined; } catch (e) { return undefined; } }
  function sfx(n, d) { var A = ACH.audio; if (A && A.emit) A.emit(n, d); }
  function text(x, y, s, c) { if (ACH.fx && ACH.fx.text) ACH.fx.text(x, y, s, c); }
  function isFp(p) { return typeof p.fpYaw === 'number'; }
  function facing(p) { return ACH.ent.facingAng(p); }
  function boss(z) { return !!(z.boss || z.jefe || z.dronBoss || z.presi); }

  /* =====================================================================================================
   *  GOLPES
   * ===================================================================================================== */
  function copy(w) { var v = {}; for (var k in w) v[k] = w[k]; v.base = w.base || w; return v; }
  function shape(v, mv, side) {   // v = copia del arma; mv = estilo
    var w = v.base, own = w.kind !== 'guitar' && w.kind !== 'punch', t = own ? [1, 1, 1] : TIME[mv];
    v.mv = mv; v.side = side || 0; v.step = P[mv].step;
    v.dur = w.dur * t[0]; v.frame = w.frame * t[1]; v.cd = w.cd * t[2];
    if (mv === 'bat') v.arc = w.arc * P.bat.arc;
    return v;
  }
  // entities.js startSwing: el arma de siempre entra, sale el golpe con su estilo
  function pick(G, p, w) {
    if (!w || !(w.dmg >= 0) || w.arc >= 6) return w;   // la escoba gira como siempre
    var now = G.clock || 0, v = copy(w), K;
    if (p.guard > 0) {
      K = P.estocada; shape(v, 'estocada'); v.dmg = w.dmg * K.dmg; v.arc = Math.max(0.7, w.arc * K.arc); v.range = w.range + K.range;
      v.knock = Math.max(w.knock, K.knock); v.stun = K.stun; v.push = true; v.cost = Math.round(w.cost * K.cost);
      v.hitText = [['¡FUERA!'], ['¡FUERA!', '¡TOMA!']];
      return v;
    }
    var rip = now < S.riposte, kc = Math.round(w.cost * (rip ? 1 : P.katana.cost));
    if ((rip || (p.running && p.moving)) && p.stamina >= kc) {
      K = P.katana; S.riposte = -9; shape(v, 'katana'); v.dmg = w.dmg * K.dmg; v.arc = Math.max(0.85, w.arc * K.arc); v.range = w.range + K.range; v.knock = w.knock * K.knock; v.cost = kc;
      if (w.kind === 'guitar') v.hitText = [['¡TAJO!'], ['¡TAJO!', '¡PLANG!', '¡AL MEDIO!']];
      return v;
    }
    S.side = now - S.at < P.chain ? -S.side : 1; S.at = now;
    return shape(v, 'bat', S.side);
  }
  // el REMATE (equipo.js) cae de arriba
  function finisher(p, v) { shape(v, 'katana'); v.arc = v.base.arc; p.atkCD = Math.max(p.atkCD, v.cd); return v; }
  // hacia dónde sale volando el golpeado: con el batazo, un poco hacia donde va el barrido
  function pushDir(w, nx, ny) {
    if (!w || w.mv !== 'bat') return null;
    var a = -(w.side || 1) * P.bat.side, c = Math.cos(a), s = Math.sin(a); return [nx * c - ny * s, nx * s + ny * c];
  }
  function onHit(G, z, w, nx, ny) {   // cómo se le ve el golpe en el cuerpo (modelos3d.js) y el que sale empujado
    z.rk = { mv: w.mv || 'bat', side: w.side || 1, ang: Math.atan2(ny, nx), t: G.clock || 0 };
    if (w.push && !boss(z)) z.bolo = P.estocada.bolo;
  }
  // paso al frente ANTES del contacto (estocada y katanazo): se frena si ya tiene a alguien delante
  function stepIn(G, p, w, dt) {
    if (!w.step || w.mv === 'bat' || p.atkHit) return;
    var a = facing(p), c = Math.cos(a), s = Math.sin(a), Z = G.zombies || [];
    for (var i = 0; i < Z.length; i++) { var z = Z[i]; if (z.state === 'muerto') continue; var dx = z.x - p.x, dy = z.y - p.y, f = dx * c + dy * s; if (f > 0 && f < 15 && Math.abs(dy * c - dx * s) < 9) return; }
    var d = w.step / w.frame * dt; ACH.world.moveCircle(p, c * d, s * d, 5);
  }
  // ¡BOLOS!: el que sale volando de una estocada tumba el equilibrio de los que tiene detrás
  function bolos(G, dt) {
    var Z = G.zombies || [];
    for (var i = 0; i < Z.length; i++) {
      var z = Z[i]; if (!(z.bolo > 0)) continue;
      z.bolo -= dt; if (z.kbx * z.kbx + z.kby * z.kby < 900) continue;
      for (var j = 0; j < Z.length; j++) {
        var o = Z[j]; if (o === z || o.state === 'muerto' || o.state === 'golpeado' || o.social || o.bolo > 0 || boss(o)) continue;
        var dx = o.x - z.x, dy = o.y - z.y; if (dx * dx + dy * dy > 13 * 13) continue;
        var k = o.macizo ? 0.3 : 0.75;
        o.state = 'golpeado'; o.stunT = 0.42; o.tell = 0; o.lungeTell = 0; o.lungeT = 0; o.kbx = z.kbx * k; o.kby = z.kby * k; o.bolo = z.bolo;
        o.rk = { mv: 'estocada', side: 1, ang: Math.atan2(z.kby, z.kbx), t: G.clock || 0 };
        if (!(z.boloN > (G.clock || 0))) { z.boloN = (G.clock || 0) + 1; text(o.x, o.y - 34, '¡BOLOS!', '#3ad6ff'); sfx('punch.hit', { x: o.x, y: o.y }); }
        if (G.stats) G.stats.bolos = (G.stats.bolos || 0) + 1;
      }
    }
  }

  /* =====================================================================================================
   *  DEFENSA
   * ===================================================================================================== */
  function canGuard(G, p) {
    if (p.hp <= 0 || p.stunT > 0 || p.z > 0 || p.jumpT >= 0 || p.dashT > 0 || p.atkT >= 0 || p.habStrumT > 0 || S.lock > 0) return false;
    if (p.held && !(ACH.ent.curWeapon(p))) return false;   // empuja o carga algo
    return !(ACH.inter && ACH.inter.slingActive && ACH.inter.slingActive(G));
  }
  // entities.js, al empezar el paso de Alexander
  function step(G, p, dt, I) {
    if (ACH.manas) ACH.manas.step(dt);
    if (S.lock > 0) S.lock -= dt;
    if (p.parryT > 0) p.parryT -= dt;
    if (p.blk > 0) p.blk = Math.max(0, p.blk - dt * 4);
    bolos(G, dt);
    var want = I.down('KeyN'), now = G.clock || 0;
    if (want && canGuard(G, p)) {
      if (!(p.guard > 0)) {
        p.guard = 0;
        if (I.pressed('KeyN')) { p.parryT = now - S.lastGuard > P.guard.parryCD ? P.guard.parry : 0; sfx('punch.swing', { x: p.x, y: p.y }); }   // apretar y soltar sin parar no da paradas gratis
      }
      p.guard += dt; S.lastGuard = now; p.agacha = false;
      if (I.pressed('KeyC')) { I.consume('KeyC'); call(ACH.equipo, 'dash'); }   // guardia + salto = quite
      if (I.pressed('KeyE') && ACH.manas && ACH.manas.usa(G)) I.consume('KeyE');   // guardia + E = la maña que te enseñó un jefe (HISTORIA.md)
      if (p.guard > 0.6) call(ACH.tuto, 'hecho', 'esg.guardia');
    } else { p.guard = 0; if (!want) p.parryT = 0; }
  }
  // de dónde viene un golpe: su origen, el zombie que está pegando, o al revés de hacia donde empuja
  function fromAng(p, opts, z) {
    var f = opts && opts.from; if (f) return Math.atan2(f.y - p.y, f.x - p.x);
    if (z) return Math.atan2(z.y - p.y, z.x - p.x);
    var q = opts && opts.push; return q && (q.x || q.y) ? Math.atan2(-q.y, -q.x) : null;
  }
  // entities.js hurtPlayer. null = no hay guardia que valga; si no, el daño que pasa (0 = nada)
  function block(G, dmg, opts, z) {
    var p = G.player, K = P.guard, src = (opts && opts.src) || '';
    if (!(p.guard > 0) || p.dashI > 0) return null;
    if (opts && opts.ignoreAir && src !== 'muleta') return null;   // fuego, gas, gritos y lo que cae de arriba no se tapan
    if (/abeja|fire|gas/.test(src)) return null;
    if (!z && opts && opts.from && opts.from.state && (G.zombies || []).indexOf(opts.from) >= 0) z = opts.from;
    var a = fromAng(p, opts, z); if (a === null || Math.abs(wrap(a - facing(p))) > K.half) return null;
    var common = src === 'bite' || src === 'muleta', fx = p.x + Math.cos(a) * 9, fy = p.y + Math.sin(a) * 9, st = G.stats || {}, now = G.clock || 0;
    p.blk = 1; p.blkA = wrap(a - facing(p));
    if (p.parryT > 0) {   // ¡PARADA!
      var R = P.parry; p.parryT = 0; p.parryAt = now; S.riposte = now + R.riposte; S.lastGuard = -9;
      p.stamina = Math.min(ACH.ent.CFG.staminaMax, p.stamina + R.air); p.mercyT = Math.max(p.mercyT || 0, 0.35);
      if (z && common) { z.tell = 0; z.state = 'golpeado'; z.stunT = R.stun; z.whiffT = R.open; z.kbx = Math.cos(a) * R.push * 16; z.kby = Math.sin(a) * R.push * 16; z.rk = { mv: 'bat', side: 1, ang: a, t: now }; }
      if (!z && ACH.jefes) call(ACH.jefes, 'parada', G);   // el golpe de un jefe: lo deja abierto
      text(p.x, p.y - 32, '¡PARADA!', '#3ad6ff'); sfx('shield.clang', { x: fx, y: fy });
      G.hitstop = Math.max(G.hitstop || 0, 0.07); if (ACH.fx && ACH.fx.shake) ACH.fx.shake(2, 0.12);
      if (G.stats) G.stats.paradas = (st.paradas || 0) + 1;
      if (ACH.compas) { ACH.compas.add(ACH.compas.P.tech); ACH.compas.slowmo(0.2, 0.45); }
      return 0;
    }
    var w = ACH.ent.curWeapon(p) || {}, fist = w.kind === 'punch';
    p.stamina -= K.cost + dmg * K.perDmg; p.restT = 0;
    if (p.stamina < 0) {   // sin aliento: se abre
      p.stamina = 0; p.guard = 0; p.parryT = 0; S.lock = K.lock; p.stunT = Math.max(p.stunT || 0, K.breakStun);
      text(p.x, p.y - 32, '¡SE ABRIÓ LA GUARDIA!', '#ff8a30'); sfx('guitar.crack', { x: p.x, y: p.y, state: 2 }); if (ACH.fx && ACH.fx.shake) ACH.fx.shake(3, 0.2);
      return dmg * K.breakMul;
    }
    if (w.kind === 'guitar' && ACH.armas && ACH.armas.afterSwing) call(ACH.armas, 'wearGuitar', G, 1);
    p.mercyT = Math.max(p.mercyT || 0, 0.3);
    if (z && common) { z.kbx = Math.cos(a) * 200; z.kby = Math.sin(a) * 200; z.state = 'golpeado'; z.stunT = 0.12; z.rk = null; }
    sfx(fist ? 'punch.hit' : 'hit', { x: fx, y: fy }); if (ACH.fx && ACH.fx.shake) ACH.fx.shake(1, 0.08);
    if (G.stats) G.stats.tapados = (st.tapados || 0) + 1;
    return dmg * (fist ? K.fist : common ? 0 : K.chip);
  }

  /* =====================================================================================================
   *  MOVIMIENTO
   * ===================================================================================================== */
  function local(p, x, y) { var a = p.fpYaw, c = Math.cos(a), s = Math.sin(a); return [x * c + y * s, y * c - x * s]; }   // [adelante, a la derecha]
  function runOk(p, ax, len) { if (p.guard > 0) return false; return !isFp(p) || !(len > 0) || local(p, ax.x / len, ax.y / len)[0] > P.move.runCone; }
  function speedMul(p, ax, len) {
    var m = p.guard > 0 ? P.guard.walk : 1;
    if (isFp(p) && len > 0) { var l = local(p, ax.x / len, ax.y / len); m *= l[0] < 0 ? 1 + P.move.back * l[0] : 1 - P.move.side * Math.abs(l[1]); }
    return m;
  }
  // primera persona: la velocidad llega y se va con un poco de peso. Devuelve [vx, vy] en px/s, o null (las otras vistas, igual que siempre)
  function glide(p, vx, vy, dt) {
    if (!isFp(p)) { p.gvx = p.gvy = 0; return null; }
    var k = 1 - Math.exp(-dt / (vx || vy ? P.move.tau : P.move.tauStop));
    p.gvx = (p.gvx || 0) + (vx - (p.gvx || 0)) * k; p.gvy = (p.gvy || 0) + (vy - (p.gvy || 0)) * k;
    if (!vx && !vy && p.gvx * p.gvx + p.gvy * p.gvy < 16) { p.gvx = p.gvy = 0; return null; }
    return [p.gvx, p.gvy];
  }

  /* ---------------- teclas de la primera persona ---------------- */
  function playing() {
    var G = ACH.G; if (!G || G.state !== 'playing' || !G.player || !(ACH.primera && ACH.primera.active())) return false;
    return !call(ACH.dialogo, 'active') && !call(ACH.inv, 'isOpen') && !call(ACH.hab, 'treeOpen') && !call(ACH.equipo, 'benchOpen');
  }
  function code(e) { var c = e.code || e.key; return ACH.opciones && ACH.opciones.translate ? ACH.opciones.translate(c) : c; }
  // doble toque de A, S o D = quite hacia ese lado (W no: se confunde con avanzar a toquecitos)
  window.addEventListener('keydown', function (e) {
    if (e.repeat || !playing()) return;
    var c = code(e); if (c !== 'KeyA' && c !== 'KeyS' && c !== 'KeyD') { S.tap = null; return; }
    var n = e.timeStamp; if (S.tap && S.tap.c === c && n - S.tap.t < P.move.tapMs) { S.tap = null; call(ACH.equipo, 'dash'); } else S.tap = { c: c, t: n };
  });
  // el clic derecho es la guardia: la resortera pasa a R (mantener = tensar, soltar = disparar; un toque sigue cambiando de arma)
  var R = { on: false, t: 0, id: 0, sling: false };
  function rDown(e) {
    if (code(e) !== 'KeyR' || !playing()) return false;
    if (ACH.arsenal && ACH.arsenal.armed()) return false;   // con un arma de fuego, R recarga (arsenal.js)
    if (e.repeat || R.on) return true;
    R.on = true; R.sling = false;
    R.id = setTimeout(function () { if (R.on && playing()) { R.sling = true; call(ACH.primera, 'aimNow'); ACH.input.mousePress(); call(ACH.tuto, 'hecho', 'resortera'); } }, 160);
    return true;
  }
  if (ACH.input && ACH.input.addKeyFilter) ACH.input.addKeyFilter(rDown);
  window.addEventListener('keyup', function (e) {
    if (!R.on || code(e) !== 'KeyR') return;
    clearTimeout(R.id); R.on = false; var I = ACH.input;
    if (R.sling) { call(ACH.primera, 'aimNow'); I.mouseRelease(); } else if (playing()) { I.press('KeyR'); I.release('KeyR'); }
    R.sling = false;
  }, true);
  window.addEventListener('blur', function () { if (R.on) { clearTimeout(R.id); if (R.sling) ACH.input.mouseCancel(); R.on = R.sling = false; } });

  /* =====================================================================================================
   *  POSES (espacio de cámara: x derecha, y adelante, z arriba)
   * ===================================================================================================== */
  //            mano derecha            la caja apunta          la tapa mira          izquierda
  var REST = { P: [6.6, 13.2, -7.2], D: [0.20, 0.34, 0.92], N: [-0.22, -0.95, 0.30], l: 1 };
  var GUARD = { P: [6.6, 11.6, -5.4], D: [-0.80, 0.16, 0.56], N: [0.12, -0.92, 0.36], l: 1 };
  // claves: antes del contacto en fracción del cuadro del golpe; después, en segundos. La última vuelve al reposo (que cambia solo)
  var TR = {
    batR: {
      pre: [[0.50, [10.0, 9.2, -3.6], [0.80, -0.30, 0.52], [0.05, -0.80, -0.55], 1], [0.80, [9.0, 13.6, -4.6], [0.78, 0.58, 0.24], [0.10, -0.42, 0.90], 1], [1, [4.8, 15.6, -5.6], [-0.06, 0.94, 0.34], [0.20, -0.42, 0.88], 1]],
      post: [[0.055, [-2.2, 14.8, -5.2], [-0.84, 0.48, 0.25], [0.22, -0.15, 0.96], 1], [0.13, [-7.4, 10.8, -3.6], [-0.86, -0.36, 0.36], [0.40, -0.10, 0.90], 1], [0.24, [-7.0, 10.4, -4.8], [-0.72, -0.42, 0.55], [0.35, -0.60, 0.70], 1]], end: 0.56
    },
    batL: {
      pre: [[0.45, [-8.0, 9.6, -4.0], [-0.84, -0.26, 0.46], [0.30, -0.50, 0.80], 1], [0.78, [-6.0, 13.4, -5.0], [-0.80, 0.56, 0.22], [0.15, -0.15, 0.97], 1], [1, [-0.6, 15.8, -5.8], [0.08, 0.94, 0.34], [0.00, -0.40, 0.90], 1]],
      post: [[0.055, [6.2, 14.2, -5.2], [0.84, 0.50, 0.25], [-0.20, -0.10, 0.97], 1], [0.13, [10.4, 10.8, -3.6], [0.92, -0.10, 0.38], [-0.30, -0.45, 0.84], 1], [0.22, [10.2, 10.6, -4.6], [0.80, -0.05, 0.60], [-0.40, -0.75, 0.50], 1]], end: 0.50
    },
    katana: {
      pre: [[0.42, [3.0, 9.4, 1.4], [0.16, -0.52, 0.84], [-0.72, -0.60, -0.30], 1], [0.60, [2.6, 10.6, 2.2], [0.10, -0.34, 0.94], [-0.78, -0.58, -0.20], 1], [0.82, [2.0, 14.4, 0.8], [0.02, 0.62, 0.78], [-0.84, -0.42, 0.33], 1], [1, [2.4, 15.8, -5.0], [-0.10, 0.92, 0.38], [-0.86, -0.22, 0.42], 1]],
      post: [[0.05, [2.4, 15.4, -7.4], [-0.14, 0.98, 0.02], [-0.88, -0.05, 0.44], 1], [0.11, [2.2, 15.0, -8.0], [-0.17, 0.97, -0.16], [-0.86, -0.05, 0.46], 1], [0.20, [2.6, 14.8, -8.0], [-0.17, 0.97, -0.10], [-0.80, -0.20, 0.52], 1]], end: 0.56
    },
    estocada: {
      pre: [[0.45, [7.4, 6.6, -5.6], [-0.30, 0.95, 0.06], [-0.30, -0.10, 0.95], 0.8], [1, [4.6, 18.6, -6.0], [-0.24, 0.96, 0.17], [-0.30, -0.24, 0.92], 0]],
      post: [[0.05, [4.2, 19.6, -5.8], [-0.23, 0.96, 0.18], [-0.32, -0.24, 0.92], 0], [0.15, [4.6, 18.6, -6.2], [-0.23, 0.96, 0.15], [-0.32, -0.24, 0.92], 0], [0.30, [5.6, 12.0, -6.0], [-0.24, 0.90, 0.36], [-0.25, -0.45, 0.86], 0.7]], end: 0.54
    },
    parada: { pre: [], post: [[0.05, [3.4, 14.6, -2.2], [-0.62, 0.30, 0.72], [0.35, -0.85, 0.40], 1], [0.14, [2.2, 14.0, -1.6], [-0.40, 0.24, 0.88], [0.45, -0.84, 0.30], 1]], end: 0.40 }
  };
  // a puño limpio: {P, L} = las dos manos
  var FR = { rest: [[5.8, 12.0, -6.6], [-5.8, 12.0, -7.0]], guard: [[2.9, 10.4, -3.0], [-2.9, 10.4, -3.0]] };
  var FT = {
    batR: [[0.45, [7.0, 8.0, -5.4], [-4.6, 11.0, -4.8]], [1, [0.6, 19.6, -2.4], [-4.8, 9.6, -4.6]]], batL: [[0.45, [5.0, 10.6, -4.8], [-7.6, 8.0, -4.6]], [1, [5.0, 9.8, -4.6], [0.4, 18.6, -2.0]]],
    katana: [[0.5, [3.0, 9.0, 1.6], [-3.0, 9.0, 1.6]], [1, [1.2, 16.0, -4.6], [-1.2, 16.0, -4.6]]], estocada: [[0.45, [3.6, 7.0, -4.4], [-3.6, 7.0, -4.4]], [1, [2.4, 19.0, -3.0], [-2.4, 19.0, -3.0]]]
  };
  var V = { n: -1, tr: null, t: 0, frame: 0.1, k0: null, keys: null, cur: null, gw: 0, crw: 0, fcur: null, cam: { yaw: 0, pitch: 0, roll: 0, fov: 0, fwd: 0, up: 0 }, parryAt: undefined };
  function l3(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function unit(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function mix(a, b, k) { return { P: l3(a.P, b.P, k), D: unit(l3(a.D, b.D, k)), N: unit(l3(a.N, b.N, k)), l: a.l + (b.l - a.l) * k }; }
  function flat(q) { return q.P.concat(q.D, q.N, [q.l]); }
  function pose(f) { return { P: f.slice(0, 3), D: unit(f.slice(3, 6)), N: unit(f.slice(6, 9)), l: clamp(f[9], 0, 1) }; }
  function rest() { var a = ACH.arsenal ? ACH.arsenal.pose() : null; return a && !(V.gw > 0.05) ? a : mix(REST, GUARD, V.gw); }
  function keysOf(tr, frame, k0) {
    var o = [[0].concat(flat(k0))];
    tr.pre.forEach(function (k) { o.push([k[0] * frame].concat(k[1], unit(k[2]), unit(k[3]), [k[4]])); });
    tr.post.forEach(function (k) { o.push([frame + k[0]].concat(k[1], unit(k[2]), unit(k[3]), [k[4]])); });
    return o;
  }
  // curva suave por las claves (Hermite con tiempos desiguales: no se pasa de largo entre una clave rápida y una lenta)
  function sample(K, end, t, last) {
    var n = K.length, i = 0, L = [end].concat(last);
    function key(j) { return j >= n ? L : K[Math.max(0, j)]; }
    while (i < n - 1 && K[i + 1][0] < t) i++;
    var a = key(i), b = key(i + 1), p = key(i - 1), q = key(i + 2), h = b[0] - a[0] || 1e-4, u = clamp((t - a[0]) / h, 0, 1), u2 = u * u, u3 = u2 * u, o = [];
    for (var c = 1; c < a.length; c++) {
      var ma = i === 0 ? 0 : (b[c] - p[c]) / (b[0] - p[0] || 1) * h, mb = i + 1 >= n ? 0 : (q[c] - a[c]) / (q[0] - a[0] || 1) * h;
      o.push((2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * ma + (-2 * u3 + 3 * u2) * b[c] + (u3 - u2) * mb);
    }
    return o;
  }
  function begin(name, frame) { V.tr = TR[name]; V.name = name; V.t = 0; V.frame = frame; V.k0 = V.cur || rest(); V.keys = keysOf(V.tr, frame, V.k0); }
  function moveName(w) { return !w || !w.mv ? 'batR' : w.mv === 'bat' ? (w.side < 0 ? 'batL' : 'batR') : w.mv; }
  // avanza el reloj de la pose. dt = 0 durante la congelada del golpe (hitstop): la guitarra se clava en el zombie
  function tick(G, p, dt) {
    if ((G.hitstop || 0) > 0) dt = Math.min(dt, 0.002);
    V.gw += ((p.guard > 0 ? 1 : 0) - V.gw) * (1 - Math.exp(-dt * 20));
    if (p.atkT >= 0 && p.atkN !== V.n) { V.n = p.atkN; begin(moveName(p.atkW), (p.atkW && p.atkW.frame) || 0.1); }
    else if (p.parryAt !== undefined && p.parryAt !== V.parryAt) { V.parryAt = p.parryAt; begin('parada', 0); }
    if (V.tr) { V.t = p.atkT >= 0 && V.n === p.atkN && V.name !== 'parada' ? Math.max(V.t, p.atkT) : V.t + dt; if (V.t >= V.frame + V.tr.end) V.tr = null; }
    V.cur = V.tr ? pose(sample(V.keys, V.frame + V.tr.end, V.t, flat(rest()))) : rest();
    // a puño limpio
    var R0 = [l3(FR.rest[0], FR.guard[0], V.gw), l3(FR.rest[1], FR.guard[1], V.gw)], f = V.tr && FT[V.name], q = R0;
    if (f) {
      var fr = V.frame, a = f[0], b = f[1], t = V.t / fr;
      if (t < a[0]) q = [l3(R0[0], a[1], ease(t / a[0])), l3(R0[1], a[2], ease(t / a[0]))];
      else if (t < 1) { var e = Math.pow((t - a[0]) / (1 - a[0]), 1.6); q = [l3(a[1], b[1], e), l3(a[2], b[2], e)]; }
      else { var u = ease(clamp((V.t - fr - 0.05) / 0.22, 0, 1)); q = [l3(b[1], R0[0], u), l3(b[2], R0[1], u)]; }
    }
    V.fcur = q;
  }
  function ease(u) { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }
  // copias tenues de la guitarra unos milisegundos atrás: el barrido se lee (solo mientras va rápido)
  function ghosts() {
    if (!V.tr || V.name === 'parada' || V.t < V.frame * 0.62 || V.t > V.frame + 0.10) return [];
    var o = [], L = flat(rest()); [0.010, 0.020, 0.030].forEach(function (d, i) { if (V.t - d > V.frame * 0.55) o.push({ q: pose(sample(V.keys, V.frame + V.tr.end, V.t - d, L)), a: [0.34, 0.20, 0.10][i] }); });
    return o;
  }
  // la cámara acompaña: hombros en el batazo, cabeza en el katanazo, paso en la estocada, inclinada en el quite y al ir de costado
  function camera(G, p, dt) {
    var c = V.cam, r = rest(), q = V.cur || r, k = 1 - Math.exp(-dt * 16), on = V.tr ? 1 : 0, t = { yaw: 0, pitch: 0, roll: 0, fov: 0, fwd: 0, up: 0 };
    if (on) {
      var dx = (q.P[0] - r.P[0] + (q.D[0] - r.D[0]) * 4) / 16, dz = (q.P[2] - r.P[2]) / 10;
      if (V.name === 'batR' || V.name === 'batL') { t.yaw = dx * 0.085; t.roll = dx * 0.05; }
      else if (V.name === 'katana') { t.pitch = dz * 0.085 - (V.t > V.frame ? 0.03 : 0); t.up = V.t > V.frame * 0.9 ? -1.4 : 0.6; }
      else if (V.name === 'estocada') { t.fwd = (q.P[1] - r.P[1]) * 0.30; t.up = -1.6 * clamp((q.P[1] - 12) / 7, 0, 1); t.fov = -3 * clamp((q.P[1] - 12) / 7, 0, 1); }
    }
    if (p.guard > 0) { t.up -= 1.0; t.fov -= 1.5; }
    if (ACH.arsenal) ACH.arsenal.cam(t);
    if (p.blk > 0) { t.fwd -= 2.2 * p.blk; t.roll += (p.blkA || 0) * 0.05 * p.blk; t.pitch += 0.02 * p.blk; }
    var l = local(p, (p.gvx || 0) / 80, (p.gvy || 0) / 80);
    if (p.dashT > 0 && isFp(p)) { var d = local(p, p.dashVX, p.dashVY); t.roll += d[1] * 0.13; t.up -= p.dashKind === 'barrida' ? 0 : 3.4; t.fov += 5 * Math.abs(d[0]); t.pitch -= p.dashKind ? 0 : d[0] * 0.05; if (p.dashKind) t.roll -= 0.10; k = 1 - Math.exp(-dt * 24); }
    else t.roll += l[1] * 0.016;
    for (var n in t) c[n] += (t[n] - c[n]) * k;
    return c;
  }
  function hands() { return { q: V.cur || REST, fists: V.fcur, ghosts: ghosts(), guard: V.gw, swing: !!V.tr }; }

  /* ---------------- el muñeco 3D (vista 3D y la sombra en primera persona): las mismas poses, llevadas a los hombros ---------------- */
  // rig = medidas de humanos3d.js. Devuelve {R, L: [adelante, a la derecha, arriba] desde el centro de los hombros, D, N, lean, twist, legs}
  function body(p, rig) {
    var ar = ACH.arsenal && !V.tr && !(V.gw > 0.05) ? ACH.arsenal.pose(true) : null;   // arma de fuego en las manos
    if (!(V.tr || V.gw > 0.05 || ar)) return null;
    var q = ar || V.cur || REST, k = (rig.ua + rig.fa) / 24;
    function m(a) { return [(a[1] + 1) * k, a[0] * k, (a[2] + 7.5) * k]; }
    function v(a) { return [a[1], a[0], a[2]]; }
    var L = [q.P[0] - q.D[0] * 3.0, q.P[1] - q.D[1] * 3.0, q.P[2] - q.D[2] * 3.0], st = V.name === 'estocada' && V.tr ? clamp((q.P[1] - 11) / 8, 0, 1) : 0;
    L = l3([-9, 0, -12], L, q.l); if (ar) L = ACH.arsenal.izq(ar)[0];
    var dx = (q.P[0] + q.D[0] * 5 - 5) / 14, on = V.tr ? 1 : 0;
    return { R: m(q.P), L: m(L), D: v(q.D), N: v(q.N), fR: V.fcur && m(V.fcur[0]), fL: V.fcur && m(V.fcur[1]), twist: on * clamp(dx * 0.7, -0.6, 0.6), lean: 0.06 + 0.24 * st + (V.name === 'katana' && V.tr ? clamp((-1 - q.P[2]) / 9, -0.15, 0.32) : 0), lunge: st, guard: V.gw };
  }
  // un cuadro de dibujo: lo llama la vista que esté dibujando (agreste.js en primera persona; modelos3d.js en la 3D)
  function frame(G, dt) { var p = G && G.player; if (p) tick(G, p, dt); }

  function reset() { S.at = S.riposte = S.lastGuard = -9; S.lock = 0; S.side = -1; V.n = -1; V.parryAt = undefined; V.tr = null; V.cur = null; V.gw = 0; }
  ACH.esgrima = { P: P, TR: TR, REST: REST, GUARD: GUARD, V: V, S: S, pick: pick, shape: shape, finisher: finisher, pushDir: pushDir, onHit: onHit, stepIn: stepIn, step: step, block: block,
    runOk: runOk, speedMul: speedMul, glide: glide, frame: frame, camera: camera, hands: hands, body: body, reset: reset };
})();
