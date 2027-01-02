/* ACHORADO — js/engine/coche.js → ACH.coche (VEHICULOS-MANEJAR.md): subirse, manejar, chocar, reparar y bajarse. Y el agua: nadar y botes.
   En cada distrito hay unos cuantos carros que andan (signo azul) y otros malogrados (signo rojo: dice qué material falta). E junto a uno:
   SUBIR / REPARAR; E al volante: BAJAR. Primera y tercera persona: W/S acelera y frena, A/D timón; vistas de arriba y joystick: se
   apunta hacia donde se quiere ir. ESPACIO = freno de mano · F = claxon. El mismo carro cruza de un distrito a otro (mundo-abierto.js).
   Agua (Barranco y Chorrillos): caminar contra el mar = nadar; los botes y lanchas solo andan en el agua; se sube nadando o desde la orilla.
   Cada vehículo es un prop de ACH.world.props (pr.coche = v) con su huella mientras está estacionado; iso3d.js lo dibuja girado (mesh()).
   API: ACH.coche = { ajena(), on(), vel(), cam(), list(), carry(), restore(), pre(G, dt), step(G, p, dt), hurt(dmg, o), lift(), mesh(v), faro(), T: tipos } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {}, TL = 16; if (/[?&]coches=0\b/.test(location.search || '')) return;
  var TY = {   // L, W: largo y ancho · v: px/s · a: aceleración · g: giro · need: con qué se repara
    mototaxi: { n: 'MOTOTAXI', E: 'mototaxiVar', W: 'mototaxiVarW', L: 44, W2: 19, H: 30, v: 170, a: 150, g: 3.0, need: { chatarra: 1, jebe: 1 }, open: 1, eye: [3, 0, 21] },
    tico: { n: 'TICO', E: 'tico', W: 'ticoW', N: 'car', L: 50, W2: 21, H: 21, v: 215, a: 165, g: 2.7, need: { chatarra: 2, jebe: 1 }, eye: [-1, -4.6, 16.4] },
    sedan: { n: 'CARRO', E: 'carVar', W: 'carVarW', N: 'car', L: 62, W2: 24, H: 21, v: 255, a: 185, g: 2.4, need: { chatarra: 2, jebe: 1, gasolina: 1 }, eye: [0, -5.2, 17] },
    combi: { n: 'COMBI', E: 'combiE', W: 'combiW', N: 'combiN', S: 'combiS', L: 74, W2: 26, H: 36, v: 200, a: 135, g: 2.1, need: { chatarra: 3, jebe: 2, gasolina: 1 }, eye: [22, -6, 27] },
    bote: { n: 'BOTE', agua: 1, L: 46, W2: 18, H: 8, v: 95, a: 70, g: 2.0, need: { tablas: 2 }, open: 1, pie: 4, eye: [-12, 0, 22] },
    lancha: { n: 'LANCHA', agua: 1, L: 66, W2: 24, H: 12, v: 260, a: 130, g: 2.0, need: { chatarra: 2, gasolina: 1 }, open: 1, pie: 5.5, eye: [-10, -4, 27] }
  };
  // [tipo, c, r, ángulo, malogrado, variante]: el sitio libre más cercano a esa baldosa
  var H = Math.PI / 2, SITE = {
    gambetta: [['mototaxi', 24, 31, 0, 0, 1], ['tico', 50, 31, 0, 1, 0], ['sedan', 110, 13, 0, 0, 1]],
    miraflores: [['sedan', 12, 25, 0, 0, 1], ['combi', 64, 14, 0, 1, 0], ['tico', 146, 16, 0, 0, 1], ['mototaxi', 101, 68, H, 0, 0]],
    costaverde: [['tico', 18, 16, 0, 0, 1], ['combi', 130, 16, 0, 1, 1], ['sedan', 238, 16, 0, 0, 0]],
    barranco: [['tico', 162, 26, 0, 0, 1], ['combi', 141, 40, H, 1, 0], ['mototaxi', 108, 52, 0, 0, 0], ['bote', 8, 82, H, 0, 0], ['lancha', 6, 60, H, 1, 0]],
    jesusmaria: [['mototaxi', 12, 56, 0, 0, 0], ['combi', 74, 44, H, 1, 0], ['tico', 74, 14, H, 0, 1]],
    sanfelipe: [['combi', 12, 35, 0, 0, 1], ['sedan', 64, 36, 0, 1, 2], ['tico', 108, 46, H, 0, 1]],
    pueblolibre: [['tico', 12, 56, 0, 0, 1], ['combi', 62, 56, 0, 1, 0], ['mototaxi', 76, 14, H, 0, 2]],
    loreto: [['mototaxi', 11, 56, 0, 0, 1], ['sedan', 68, 56, 0, 1, 1], ['tico', 102, 16, H, 0, 1]],
    lince: [['combi', 208, 15, 0, 0, 0], ['tico', 146, 15, 0, 1, 1], ['sedan', 64, 15, 0, 0, 1], ['mototaxi', 176, 121, 0, 0, 0]],
    galeon: [['tico', 14, 30, 0, 0, 1], ['bote', 66, 57, H, 0, 1], ['lancha', 52, 54, 0, 1, 0]],
    sanisidro: [['sedan', 14, 59, 0, 0, 1], ['combi', 107, 44, H, 1, 1], ['tico', 124, 14, 0, 0, 1], ['sedan', 172, 72, 0, 0, 2]]
  };
  var S = { W: null, list: [], v: null, near: null, fix: null, nada: false, wet: 0, out: 0, pend: null, zt: new WeakMap(), look: 0 };
  function call(o, f) { if (!o || typeof o[f] !== 'function') return null; try { return o[f].apply(o, Array.prototype.slice.call(arguments, 2)); } catch (e) { return null; } }
  function tr(s) { var r = call(ACH.i18n, 'tr', s); return r == null ? s : r; }
  function sfx(n, d) { call(ACH.audio, 'emit', n, d); }
  function toast(s) { call(ACH.hud, 'toast', s); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function wrapA(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
  function here() { return ACH.mundo ? ACH.mundo.here() : (ACH.nivel && ACH.nivel.id) || 'gambetta'; }
  function fp() { return !!(ACH.primera && ACH.primera.active()); }

  /* ---------------- El agua ---------------- */
  function sea(x, y) {
    var W = ACH.world; if (W.isWater) return !!W.isWater(x, y) && W.tileAt(Math.floor(x / TL), Math.floor(y / TL)) === 'w';
    return here() === 'barranco' && W.tileAt(Math.floor(x / TL), Math.floor(y / TL)) === 'V';
  }
  function hasSea() { var h = here(); return h === 'barranco' || h === 'galeon'; }

  /* ---------------- Los vehículos del distrito ---------------- */
  function pts(v, a) { var t = TY[v.t], q = a === undefined ? v.ang : a, c = Math.cos(q), s = Math.sin(q), d = t.L * 0.33; return [[v.x, v.y], [v.x + c * d, v.y + s * d], [v.x - c * d, v.y - s * d]]; }
  function blocked(v, x, y, a) {
    var t = TY[v.t], W = ACH.world, r = t.W2 * 0.42, L = pts({ t: v.t, x: x, y: y, ang: a }), i;
    for (i = 0; i < 3; i++) { if (t.agua) { if (!sea(L[i][0], L[i][1]) || !sea(L[i][0] + r, L[i][1]) || !sea(L[i][0] - r, L[i][1]) || !sea(L[i][0], L[i][1] + r) || !sea(L[i][0], L[i][1] - r)) return true; } else if ((v === S.v && ACH.transito && ACH.transito.toca(L[i][0], L[i][1], r)) || W.collideCircle(L[i][0], L[i][1], r)) return true; }
    return false;
  }
  function make(t, x, y, a, roto, vr, hp, suelto) {
    var v = { t: t, x: x, y: y, ang: a, sp: 0, hp: roto ? 0 : hp || 100, roto: !!roto, vr: vr | 0, id: t + (vr | 0) + Math.round(x), pr: null };
    v.pr = { k: 'mx_' + t, v: 0, dir: 'E', x: x, y: y, fw: 1, fh: 1, x0: 0, y0: 0, x1: 0, y1: 0, tall: false, tree: false, cob: false, fade: 1, fb: null, lift: 0, sortDy: 0, coche: v };
    if (suelto) v.tr = {}; else S.list.push(v); ACH.world.props.push(v.pr); sync(v); return v;
  }
  // los de la calle (transito.js): no están en la lista hasta que Alexander se los lleva
  function crea(t, x, y, a, vr) { return make(t, x, y, a, false, vr, 100, true); }
  function borra(v) { var P = ACH.world.props, i = P.indexOf(v.pr); if (i >= 0) P.splice(i, 1); }
  function adopta(v) { v.tr = null; if (S.list.indexOf(v) < 0) S.list.push(v); sync(v); }
  function sync(v) {   // huella (0 mientras se maneja) y sprite de la vista clásica
    var t = TY[v.t], p = v.pr, c = Math.abs(Math.cos(v.ang)), s = Math.abs(Math.sin(v.ang)), hx = (c * t.L + s * t.W2) * 0.46, hy = (s * t.L + c * t.W2) * 0.46, on = S.v !== v && !v.tr;
    p.x0 = v.x - hx; p.x1 = v.x + hx; p.y0 = v.y - hy; p.y1 = v.y + hy; p.fw = on ? hx * 2 : 0; p.fh = on ? hy * 2 : 0;
    var sp = spr(v); p.x = v.x; p.y = v.y + (t.agua ? t.W2 * 0.5 : hy); p._spr = sp; p.rx0 = p.x - (sp.ax | 0); p.ry0 = p.y - (sp.ay === undefined ? sp.height : sp.ay); p.rx1 = p.rx0 + sp.width; p.ry1 = p.ry0 + sp.height;
  }
  var BS = {};
  function spr(v) {
    var t = TY[v.t], c = Math.cos(v.ang), s = Math.sin(v.ang), k;
    if (!t.agua) { k = Math.abs(c) > 0.72 || !t.N ? (c >= 0 ? t.E : t.W) : s > 0 && t.S ? t.S : t.N; return ACH.gfx.prop(k, v.vr, /W$/.test(k) ? 'W' : 'E', k); }
    var n = Math.round(v.ang / 6.2832 * 24), id = v.t + ((n % 24) + 24) % 24; if (BS[id]) return BS[id];
    var cv = document.createElement('canvas'), R = Math.ceil(t.L * 0.55); cv.width = cv.height = R * 2; var g = cv.getContext('2d'), L = t.L / 2, W = t.W2 / 2, la = v.t === 'lancha'; g.translate(R, R); g.rotate(n / 24 * 6.2832);
    function hull(k, col) { g.fillStyle = col; g.beginPath(); g.moveTo(L * k, 0); g.quadraticCurveTo(L * 0.55 * k, W * k, -L * 0.1 * k, W * k); g.lineTo(-L * k, W * 0.8 * k); g.lineTo(-L * k, -W * 0.8 * k); g.lineTo(-L * 0.1 * k, -W * k); g.quadraticCurveTo(L * 0.55 * k, -W * k, L * k, 0); g.fill(); }
    hull(1, '#131015'); hull(0.94, la ? '#f2f2ea' : '#2e78b8'); hull(0.8, la ? '#c8402c' : '#e8c15a'); hull(0.72, la ? '#8a6a48' : '#7a5230'); g.fillStyle = la ? '#26353f' : '#b9783a'; if (la) { g.fillRect(2, -W * 0.5, 5, W); g.fillStyle = '#303338'; g.fillRect(-L - 2, -4, 7, 8); } else { g.fillRect(-8, -W * 0.68, 4, W * 1.36); g.fillRect(5, -W * 0.6, 4, W * 1.2); }
    cv.ax = R; cv.ay = R + Math.round(t.W2 * 0.5); return (BS[id] = cv);
  }
  function place(q) {   // el sitio libre más cercano (con el ángulo pedido o cruzado)
    var t = { t: q[0] }, x0 = (q[1] + 0.5) * TL, y0 = (q[2] + 0.5) * TL, n, a, k;
    for (var pas = 0; pas < 2; pas++) for (n = 0; n < (pas ? 26 : 14); n++) for (k = 0; k < (n ? 12 : 1); k++) { var x = x0 + Math.cos(k * 0.5236) * n * 9, y = y0 + Math.sin(k * 0.5236) * n * 9; for (a = 0; a < 2; a++) { var g = q[3] + a * H; if (!blocked(t, x, y, g) && !blocked(t, x + 8, y, g) && !blocked(t, x - 8, y, g) && !blocked(t, x, y + 8, g) && !blocked(t, x, y - 8, g) && (pas || salida(t, x, y, g))) return { x: x, y: y, a: g }; } }
    return null;
  }
  function salida(t, x, y, a) { for (var d = 24; d <= 96; d += 24) if (blocked(t, x + Math.cos(a) * d, y + Math.sin(a) * d, a)) return false; return true; }   // con calle por delante
  function build() {
    S.W = ACH.world; S.list = []; S.v = null; S.near = null; S.fix = null; S.nada = false; if (!ACH.gfx || call(ACH.tocada, 'active')) return;
    var P = ACH.world.props; for (var i = P.length - 1; i >= 0; i--) if (P[i].coche) P.splice(i, 1);
    (SITE[here()] || []).forEach(function (q) { var o = place(q); if (o) make(q[0], o.x, o.y, o.a, q[4], q[5]); });
  }
  function list() { if (S.W !== ACH.world) build(); return S.list; }

  /* ---------------- Subir, bajar, reparar ---------------- */
  function enter(G, v) {
    var p = G.player; S.v = v; v.sp = 0; S.near = null; S.nada = false; p.nada = false; p.atkT = -1; p.moving = false; p.running = false; p.agacha = false; p.x = v.x; p.y = v.y; if (G.sling) G.sling.charging = false; sync(v);
    if (fp()) { ACH.primera.S.yaw = v.ang; ACH.primera.S.pitch = 0; } S.look = 0; sfx('door', { x: v.x, y: v.y }); motor(true);
    if (ACH.touch && ACH.touch.on) call(ACH.tuto, 'vez', TY[v.t].agua ? 'coche.bote' : 'coche.manejar', TY[v.t].agua ? 'Estás al timón: el joystick maneja y BAJAR te saca' : 'Estás al volante: el joystick maneja, FRENO es el freno de mano y BAJAR te saca', 'KeyE');
    else call(ACH.tuto, 'vez', TY[v.t].agua ? 'coche.bote' : 'coche.manejar', TY[v.t].agua ? 'Estás al timón: W y S empujan, A y D giran. E para tirarte al agua o bajar en la orilla' : 'Estás al volante: W acelera, S frena, A y D giran, ESPACIO freno de mano, F claxon. E para bajar', 'KeyE');
  }
  function exit(G, forced) {
    var v = S.v, p = G.player, W = ACH.world, t, i, L, ok = null; if (!v) return false; t = TY[v.t]; if (!forced && Math.abs(v.sp) > 70) { v.sp *= 0.6; return false; }
    S.v = null; v.sp = 0; v.roll = v.pitch = v.st = v.slip = 0; v.va = undefined; chilla(0); sync(v); var c = Math.cos(v.ang), s = Math.sin(v.ang), w = t.W2 / 2 + 9, l = t.L / 2 + 9; L = [[s * w, -c * w], [-s * w, c * w], [-c * l, -s * l], [c * l, s * l]];
    for (var k = 1; k < 2.6 && !ok; k += 0.5) for (i = 0; i < 4 && !ok; i++) { var x = v.x + L[i][0] * k, y = v.y + L[i][1] * k; if (!W.collideCircle(x, y, 5) && !(W.los && !t.agua && !W.los(v.x, v.y, x, y) && k > 1)) ok = [x, y]; }
    if (!ok && t.agua) { ok = [v.x + L[0][0], v.y + L[0][1]]; if (!sea(ok[0], ok[1])) ok = [v.x + L[1][0], v.y + L[1][1]]; S.nada = true; }
    if (!ok) { S.v = v; sync(v); if (!forced) { toast('Aquí no hay sitio para bajar'); return false; } S.v = null; ok = [v.x, v.y]; v.pr.fw = 0; }
    p.x = ok[0]; p.y = ok[1]; p.nada = S.nada; motor(false); sfx('door', { x: v.x, y: v.y }); S.out = 0.4; saca(G); return true;
  }
  function missing(v) { var n = TY[v.t].need, o = []; for (var k in n) { var h = ACH.inv ? ACH.inv.count(k) : 0; if (h < n[k]) o.push((n[k] - h) + ' ' + tr(ACH.inv.name(k))); } return o; }
  function needTxt(v) { var n = TY[v.t].need, o = []; for (var k in n) o.push(Math.min(n[k], ACH.inv ? ACH.inv.count(k) : 0) + '/' + n[k] + ' ' + tr(ACH.inv.name(k))); return o.join(' · '); }
  // lo de la mano va a la correa (con la correa llena, al suelo) y al bajar vuelve a la mano
  function manos(G) {
    var h = G.player.held; if (!h) return; var id = h.id; S.mano = null;
    if (h.mode === 'hand' && call(ACH.equipo, 'guarda') === true) S.mano = id; else call(ACH.armas, 'drop', G);
  }
  function saca(G) { var id = S.mano; S.mano = null; if (id && !S.nada && !G.player.held) call(ACH.equipo, 'saca', id); }
  function use(G, v) {
    if (v.tr) { ACH.transito.roba(G, v); adopta(v); }
    if (!v.roto) { manos(G); enter(G, v); return; }
    var m = missing(v); if (m.length) { toast(tr('Está malogrado. Te falta:') + ' ' + m.join(' · ')); sfx('ui.back'); return; }
    S.fix = { v: v, t: 0, hp: G.player.hp }; sfx('ui.ok');
  }
  function fixStep(G, p, dt) {
    var f = S.fix; if (!f) return false; f.t += dt; p.moving = false; p.dir = call(ACH.ent, 'dirFromVec', f.v.x - p.x, f.v.y - p.y) || p.dir;
    if (p.hp < f.hp - 0.5) { S.fix = null; toast('Te interrumpieron la reparación'); return true; } f.hp = p.hp;
    if (Math.floor(f.t * 3) !== Math.floor((f.t - dt) * 3)) { sfx('prop.hit.metal', { x: f.v.x, y: f.v.y }); if (ACH.fx && ACH.fx.dust) ACH.fx.dust(f.v.x + (Math.random() - 0.5) * 24, f.v.y + 8, 2); }
    if (f.t > 2.6) { var n = TY[f.v.t].need; for (var k in n) ACH.inv.take(k, n[k]); f.v.roto = false; f.v.hp = 100; S.fix = null; toast(tr(TY[f.v.t].n) + ': ' + tr('¡arrancó! Sube con E')); sfx('ui.ok'); call(ACH.hab, 'addXP', 15, true); }
    return true;
  }

  // la E que ya es de otro: del forcejeo (y las que sobran justo después), del escondite o de la maña (guardia + E)
  function otra() { try { var o = ACH.armas.context(); return !!(o && o.code === 'KeyE'); } catch (e) { return false; } }   // (con S.near vacío: lo que ofrecen los demás)
  function ajena() { var s = ACH.terror && ACH.terror.S, p = ACH.G && ACH.G.player; return !!(s && (s.grab || s.hide || s.eSorda > 0)) || !!(p && (p.guard > 0 || ACH.input.down('KeyN'))); }
  /* ---------------- pre: antes de updatePlayer, E manda aquí primero ---------------- */
  function pre(G, dt) {
    if (S.W !== ACH.world) build(); var p = G.player, I = ACH.input, v, i; if (!p) return; if (S.out > 0) S.out -= dt; if (S.pend) { var q = S.pend; S.pend = null; restore(q.c, G, q.m); } S.near = null;
    if (S.v) { if (p.hp <= 0) { exit(G, true); return; } if (Math.hypot(p.x - S.v.x, p.y - S.v.y) > 40) { var b = S.v; S.v = null; b.sp = 0; sync(b); motor(false); return; } return; }   // una escena lo movió: el carro se queda
    if (S.fix || p.hp <= 0 || (ACH.terror && ACH.terror.S && (ACH.terror.S.grab || ACH.terror.S.hide))) return;
    var bd = 30; for (i = 0; i < S.list.length; i++) { v = S.list[i]; var t = TY[v.t], c = Math.cos(v.ang), s = Math.sin(v.ang), dx = p.x - v.x, dy = p.y - v.y, a = Math.max(0, Math.abs(dx * c + dy * s) - t.L / 2), e = Math.max(0, Math.abs(-dx * s + dy * c) - t.W2 / 2), d = Math.hypot(a, e); if (d < (t.agua ? 34 : 20) && d < bd) { bd = d; S.near = v; } }
    if (!S.near && ACH.transito && (v = ACH.transito.cerca(p)) && !otra()) S.near = v;   // el que pasa no le quita la E a un vecino, una puerta o algo que recoger
    if (S.near && !(p.held && p.held.mode !== 'hand') && I.pressed('KeyE') && S.out <= 0 && !ajena()) { if (I.consume) I.consume('KeyE'); use(G, S.near); return; }
    if (hasSea() && !S.nada && p.moving !== undefined) {   // caminar contra el mar: se mete a nadar
      var ax = I.axis(), l = Math.hypot(ax.x, ax.y); if (l > 0.3 && sea(p.x + ax.x / l * 11, p.y + ax.y / l * 11) && !sea(p.x, p.y)) { S.wet += dt; if (S.wet > 0.3) { S.wet = 0; S.nada = true; p.nada = true; p.x += ax.x / l * 13; p.y += ax.y / l * 13; p.atkT = -1; manos(G); sfx('water.splash', { x: p.x, y: p.y }); splash(p.x, p.y, 8); call(ACH.tuto, 'vez', 'coche.nadar', 'Nadas: se gasta el aliento. Llega a un bote (signo azul) y súbete con E', 'KeyE'); } } else S.wet = 0;
    }
  }
  function splash(x, y, n) { if (ACH.fx && ACH.fx.dust) ACH.fx.dust(x, y, n); }

  /* ---------------- step: el paso de Alexander al volante o nadando. true = updatePlayer no sigue ---------------- */
  function step(G, p, dt) {
    if (S.fix) return fixStep(G, p, dt); if (S.v) { drive(G, p, S.v, dt); tick(p, dt); return true; } if (S.nada) { swim(G, p, dt); tick(p, dt); return true; } return false;
  }
  function tick(p, dt) { if (p.hurtT > 0) p.hurtT -= dt; if (p.mercyT > 0) p.mercyT -= dt; if (p.atkCD > 0) p.atkCD -= dt; p.atkT = -1; p.running = false; p.wasMoving = false; }
  function swim(G, p, dt) {
    var I = ACH.input, ax = I.axis(), l = Math.hypot(ax.x, ax.y), run = I.any(['ShiftLeft', 'ShiftRight', 'Shift']) && p.stamina > 4, sp = run ? 78 : 50, W = ACH.world;
    p.moving = l > 0.1; p.z = 0;
    if (p.moving) {
      var vx = ax.x / l * sp * dt, vy = ax.y / l * sp * dt, free = function (x, y) { return sea(x, y) || !W.collideCircle(x, y, 5); };
      if (free(p.x + vx, p.y)) p.x += vx; if (free(p.x, p.y + vy)) p.y += vy; p.dir = call(ACH.ent, 'dirFromVec', ax.x, ax.y) || p.dir; p.faceAng = Math.atan2(ax.y, ax.x); p.animT = (p.animT || 0) + dt * 5; S.st = (S.st || 0) + dt; if (S.st > 0.55) { S.st = 0; sfx('water.step', { x: p.x, y: p.y }); splash(p.x, p.y + 2, 2); }
    }
    p.stamina = Math.max(0, p.stamina - (run ? 13 : p.moving ? 3.2 : 0.8) * dt); p.restT = 0; if (p.stamina <= 0) { S.cold = (S.cold || 0) + dt; if (S.cold > 1) { S.cold = 0; p.hp = Math.max(0, p.hp - 4); call(ACH.hud, 'toast', 'Te estás cansando: ¡sal del agua!'); } }
    if (!sea(p.x, p.y) && !W.collideCircle(p.x, p.y, 5)) { S.nada = false; p.nada = false; p.wetT = Math.max(p.wetT || 0, 3); splash(p.x, p.y, 5); saca(G); }
  }
  function drive(G, p, v, dt) {
    var t = TY[v.t], I = ACH.input, thr = 0, st = 0, hb = I.down('Space'), raw = fp() && !(I.analog && I.analog()); p.moving = false; v.ang0 = v.ang;
    if (I.pressed('KeyE')) { if (I.consume) I.consume('KeyE'); if (exit(G)) return; }
    if (I.pressed('KeyF')) { if (I.consume) I.consume('KeyF'); horn(G, v); }
    if (!v.roto) {
      if (raw) { thr = (I.any(['KeyW', 'ArrowUp']) ? 1 : 0) - (I.any(['KeyS', 'ArrowDown']) ? 1 : 0); st = (I.down('KeyD') ? 1 : 0) - (I.down('KeyA') ? 1 : 0); }
      else { var ax = I.axis(), l = Math.min(1, Math.hypot(ax.x, ax.y)); if (l > 0.15) { var d = wrapA(Math.atan2(ax.y, ax.x) - v.ang); if (Math.abs(d) > 2.5 && v.sp < 30) { thr = -1; st = -clamp(wrapA(d + Math.PI) * 3, -1, 1); } else { st = clamp(d * 2.6, -1, 1); thr = Math.abs(d) > 1.9 && v.sp > 60 ? -1 : Math.abs(d) > 1 ? 0.5 * l : l; } } }
    }
    v.st = (v.st || 0) + (st - (v.st || 0)) * (1 - Math.exp(-dt * (st ? 9 : 13))); if (Math.abs(v.st) < 0.01) v.st = 0; st = v.st;   // el timón no salta de un lado al otro
    var old = v.sp, dr = t.agua ? 0.55 : 0.42; if (thr) v.sp += thr * t.a * (thr * v.sp < 0 ? 2.4 : 1) * dt; else v.sp *= Math.exp(-dr * 2 * dt); v.sp *= Math.exp(-dr * 0.35 * dt); if (hb) v.sp *= Math.exp(-(Math.abs(st) > 0.3 && Math.abs(v.sp) > 70 ? 1.1 : 3.2) * dt); if (Math.abs(v.sp) < 2 && !thr) v.sp = 0;
    v.sp = clamp(v.sp, -t.v * 0.35, t.v * (v.hp < 35 ? 0.7 : 1)); void old;
    if (st && v.sp) { var g = st * t.g * Math.min(1, Math.abs(v.sp) / 55) * (1 - 0.38 * Math.abs(v.sp) / t.v) * (hb ? 1.75 : 1) * (v.sp < 0 ? -1 : 1) * dt, na = wrapA(v.ang + g); if (!blocked(v, v.x, v.y, na) || blocked(v, v.x, v.y, v.ang)) v.ang = na; else v.sp *= Math.exp(-2 * dt); }
    v.roll = (v.roll || 0) + ((t.agua ? 0.16 : -0.085) * st * Math.min(1, Math.abs(v.sp) / 140) - (v.roll || 0)) * (1 - Math.exp(-dt * 6));
    v.pitch = (v.pitch || 0) + ((t.agua ? -0.10 * Math.min(1, Math.abs(v.sp) / t.v) : clamp((old - v.sp) / dt / 900, -0.035, 0.05)) - (v.pitch || 0)) * (1 - Math.exp(-dt * 7));   // se sienta al acelerar, clava la nariz al frenar
    // adónde va no es adónde mira: con freno de mano o una curva brava, derrapa y de a pocos vuelve a agarrar
    var agarre = t.agua ? 2.6 : hb ? 1.5 : 10 - 4.5 * Math.abs(st) * Math.min(1, Math.abs(v.sp) / t.v); if (v.va === undefined || Math.abs(v.sp) < 25) v.va = v.ang; v.va = wrapA(v.va + clamp(wrapA(v.ang - v.va), -0.95, 0.95) * (1 - Math.exp(-dt * agarre))); if (Math.abs(wrapA(v.ang - v.va)) > 0.95) v.va = wrapA(v.ang - 0.95 * (wrapA(v.ang - v.va) > 0 ? 1 : -1));
    v.slip = Math.abs(wrapA(v.ang - v.va)); if (v.slip > 0.25) v.sp *= Math.exp(-0.5 * v.slip * dt); huella(v, t, hb && Math.abs(v.sp) > 60, dt);
    var c = Math.cos(v.va), s = Math.sin(v.va), D = v.sp * dt, n = Math.max(1, Math.ceil(Math.abs(D) / 3)), i;
    if (ACH.transito) ACH.transito.S.hit = null;
    for (i = 0; i < n; i++) {
      var x = v.x + c * D / n, y = v.y + s * D / n; if (!blocked(v, x, y, v.ang)) { v.x = x; v.y = y; continue; }
      if (ACH.transito && ACH.transito.S.hit) ACH.transito.empuja(v.sp, c, s);
      if (Math.abs(v.sp) > 75) ram(G, v, c * (v.sp > 0 ? 1 : -1), s * (v.sp > 0 ? 1 : -1));
      if (Math.abs(c) > 0.25 && !blocked(v, x, v.y, v.ang)) { v.x = x; bump(G, v, Math.abs(s)); } else if (Math.abs(s) > 0.25 && !blocked(v, v.x, y, v.ang)) { v.y = y; bump(G, v, Math.abs(c)); } else { bump(G, v, 1); break; }
    }
    c = Math.cos(v.ang); s = Math.sin(v.ang);
    p.x = v.x; p.y = v.y; p.z = 0; p.dir = call(ACH.ent, 'dirFromVec', c, s) || p.dir; p.faceAng = v.ang; people(G, v, c, s, dt); sync(v); gas(v, thr);
    if (v.hp < 35 && Math.random() < dt * 9) splash(v.x + c * t.L * 0.35, v.y + s * t.L * 0.35, 1); if (t.agua && Math.abs(v.sp) > 40 && Math.random() < dt * 14) splash(v.x - c * t.L * 0.5, v.y - s * t.L * 0.5, 2);
    S.nz = (S.nz || 0) - dt; if (S.nz <= 0 && Math.abs(v.sp) > 60 && !t.agua) { S.nz = 1.1; call(ACH.ent, 'emitNoise', G, v.x, v.y, 150); }
    if (fp()) {   // la mirada vuelve sola al frente si no se mueve el mouse
      var P = ACH.primera.S; if (S.py !== undefined && Math.abs(wrapA(P.yaw - S.py)) > 0.004) S.look = 1.6; else S.look -= dt; if (S.look <= 0) { P.yaw = wrapA(P.yaw + wrapA((v.sp < -25 && !raw ? v.ang : v.ang) - P.yaw) * (1 - Math.exp(-dt * 4.5))); P.pitch *= Math.exp(-dt * 2); } S.py = P.yaw; S.lastPy = P.yaw;
    }
  }
  /* Huellas de llanta: dos rayas que quedan en la pista un rato, humo y el chillido */
  var MK = [];
  function huella(v, t, hb, dt) {
    var on = !t.agua && Math.abs(v.sp) > 55 && (v.slip > 0.2 || hb); chilla(on ? Math.min(1, v.slip * 1.6 + (hb ? 0.35 : 0)) : 0); if (!on) { v.mk = null; return; }
    var c = Math.cos(v.ang), s = Math.sin(v.ang), b = -t.L * 0.32, w = t.W2 * 0.36, n = [v.x + c * b - s * w, v.y + s * b + c * w, v.x + c * b + s * w, v.y + s * b - c * w];
    if (v.mk && Math.hypot(n[0] - v.mk[0], n[1] - v.mk[1]) > 4) { MK.push([v.mk, n, performance.now()]); if (MK.length > 260) MK.shift(); v.mk = n; } else if (!v.mk) v.mk = n;
    S.hu = (S.hu || 0) - dt; if (S.hu <= 0) { S.hu = 0.045; splash(n[0], n[1], 1); splash(n[2], n[3], 1); }
  }
  function marcas(g, G, cx, cy) {
    if (!MK.length) return; var now = performance.now(); while (MK.length && now - MK[0][2] > 16000) MK.shift(); g.save(); g.lineWidth = 2; g.strokeStyle = '#0c0b0d';
    for (var i = 0; i < MK.length; i++) { var m = MK[i], a = m[0], b = m[1]; g.globalAlpha = 0.5 * Math.min(1, (16000 - (now - m[2])) / 5000); g.beginPath(); g.moveTo(a[0] - cx, a[1] - cy); g.lineTo(b[0] - cx, b[1] - cy); g.moveTo(a[2] - cx, a[3] - cy); g.lineTo(b[2] - cx, b[3] - cy); g.stroke(); } g.restore();
  }
  var CH = null;
  function chilla(k) {
    var A = ACH.audio, c = A && A.ctx; if (!c || !A.bus || !A.bus.sfx) return; if (!CH) { if (!k) return; try { var n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; var s = c.createBufferSource(); s.buffer = n; s.loop = true; var f = c.createBiquadFilter(), f2 = c.createBiquadFilter(), g = c.createGain(); f.type = f2.type = 'bandpass'; f.frequency.value = 950; f.Q.value = 9; f2.frequency.value = 1420; f2.Q.value = 12; g.gain.value = 0; s.connect(f); s.connect(f2); f.connect(g); f2.connect(g); g.connect(A.bus.sfx); s.start(); CH = { f: f, f2: f2, g: g }; } catch (e) { CH = null; return; } }
    if (CH.k === 0 && !k) return; CH.k = k; var t = c.currentTime; CH.g.gain.setTargetAtTime(0.30 * k, t, k ? 0.04 : 0.09); CH.f.frequency.setTargetAtTime(880 + 180 * k, t, 0.1);
  }
  function bump(G, v, k) { var f = Math.abs(v.sp) * k; if (f > 95 && !(S.bt > G.clock)) { S.bt = (G.clock || 0) + 0.35; v.hp = Math.max(0, v.hp - (f - 80) * 0.11); sfx('moto.crash', { x: v.x, y: v.y }); if (ACH.fx && ACH.fx.shake) ACH.fx.shake(Math.min(5, f / 50), 0.22); splash(v.x, v.y, 5); dead(v); } v.sp *= k > 0.8 ? -0.18 : 1 - 0.5 * k; if (Math.abs(v.sp) < 8) v.sp = 0; }
  function dead(v) { if (v.hp <= 0 && !v.roto) { v.roto = true; v.sp *= 0.3; motor(false); toast(tr(TY[v.t].n) + ': ' + tr('se malogró. Bájate con E y repáralo')); } }
  function ram(G, v, c, s) {   // lo que se rompe (tachos, sillas, carretillas…) se rompe
    var t = TY[v.t], x = v.x + c * (t.L * 0.5 + 6), y = v.y + s * (t.L * 0.5 + 6), P = ACH.world.props; if (!ACH.inter || !ACH.inter.damageProp || t.agua) return;
    for (var i = 0; i < P.length; i++) { var q = P[i]; if (!(q.fw > 0) || q.coche || q.broken || q.fw > 46) continue; var dx = Math.max(q.x0 - x, 0, x - q.x1), dy = Math.max(q.y0 - y, 0, y - q.y1); if (dx * dx + dy * dy < 110) { if (S.zt.get(q) > (G.clock || 0)) continue; S.zt.set(q, (G.clock || 0) + 0.3); call(ACH.inter, 'damageProp', G, q, 3, 'swing'); } }
  }
  function people(G, v, c, s, dt) {
    var t = TY[v.t], Z = G.zombies, k = Math.abs(v.sp), i, now = G.clock || 0, hw = t.W2 / 2 + 5, hl = t.L / 2 + 5; if (t.agua) return;
    for (i = 0; i < Z.length; i++) {
      var z = Z[i]; if (z.state === 'muerto') continue; var dx = z.x - v.x, dy = z.y - v.y, a = dx * c + dy * s, b = -dx * s + dy * c; if (Math.abs(a) > hl || Math.abs(b) > hw) continue;
      if (k > 45 && !(S.zt.get(z) > now)) { S.zt.set(z, now + 0.5); var g = v.sp > 0 ? 1 : -1; call(ACH.ent, 'hitZombie', G, z, c * g * 0.9 - s * (b > 0 ? 0.35 : -0.35), s * g * 0.9 + c * (b > 0 ? 0.35 : -0.35), { src: 'coche', dmg: k > 140 ? 3.2 : 1.6, knock: 60 + k * 0.9, from: { x: v.x, y: v.y }, noCounter: true }); v.sp *= 0.9; v.hp = Math.max(1, v.hp - 1.2); if (ACH.fx && ACH.fx.shake) ACH.fx.shake(1.6, 0.12); }
      else if (k <= 45) { var o = (hw - Math.abs(b)) * (b > 0 ? 1 : -1); ACH.world.moveCircle(z, -s * o * Math.min(1, dt * 12), c * o * Math.min(1, dt * 12), 5); }
    }
    if (k > 90 && ACH.nivel && ACH.nivel.onProjectile && !(S.bz > now)) { var h = false; try { h = ACH.nivel.onProjectile(G, { x: v.x + c * t.L * 0.45, y: v.y + s * t.L * 0.45, r: 14, dmg: 2.5, kind: 'carrito', vx: c * v.sp, vy: s * v.sp }) === true; } catch (e) { h = false; } if (h) { S.bz = now + 1.2; v.sp *= -0.3; v.hp = Math.max(0, v.hp - 14); dead(v); sfx('moto.crash', { x: v.x, y: v.y }); } }
  }
  function horn(G, v) { if (!(S.hz > G.clock)) { S.hz = (G.clock || 0) + 0.5; tone(); call(ACH.ent, 'emitNoise', G, v.x, v.y, 260); } }
  // entities.js hurtPlayer(): adentro, los golpes le caen al carro (en los abiertos, la mitad pasa). null = como siempre
  function hurt(dmg, o) { var v = S.v; if (!v || (o && /caida|fuego|burn|ahogo/.test(o.src || ''))) return null; v.hp = Math.max(0, v.hp - dmg * 0.3); dead(v); return TY[v.t].open ? dmg * 0.5 : 0; }

  /* ---------------- El motor que suena ---------------- */
  var M = null;
  function motor(on) {
    var A = ACH.audio, c = A && A.ctx; if (!on) { if (M) { try { M.g.gain.setTargetAtTime(0, c.currentTime, 0.12); var m = M; setTimeout(function () { try { m.a.stop(); m.b.stop(); m.g.disconnect(); } catch (e) { /* nada */ } }, 600); } catch (e) { /* nada */ } M = null; } return; }
    if (!c || !A.bus.sfx || M || !S.v || S.v.t === 'bote' || S.v.roto) return; try { var a = c.createOscillator(), b = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); a.type = 'sawtooth'; b.type = 'square'; f.type = 'lowpass'; f.frequency.value = 300; g.gain.value = 0; a.connect(f); b.connect(f); f.connect(g); g.connect(A.bus.sfx); a.start(); b.start(); M = { a: a, b: b, f: f, g: g }; } catch (e) { M = null; }
  }
  function gas(v, thr) { if (!M) return; var c = ACH.audio.ctx, t = c.currentTime, k = Math.abs(v.sp) / TY[v.t].v, ge = (k * 3.2) % 1, r = 34 + 42 * (k < 0.05 ? 0 : 0.35 + ge * 0.65) + k * 26, h = v.t === 'mototaxi' ? 1.7 : v.t === 'combi' ? 0.85 : 1; M.a.frequency.setTargetAtTime(r * h, t, 0.07); M.b.frequency.setTargetAtTime(r * h * 0.5, t, 0.07); M.f.frequency.setTargetAtTime(220 + 700 * k + (thr ? 260 : 0), t, 0.08); M.g.gain.setTargetAtTime(0.05 + 0.06 * k + (thr ? 0.025 : 0), t, 0.1); }
  function tone() { var A = ACH.audio, c = A && A.ctx; if (!c || !A.bus.sfx) return; try { [392, 494].forEach(function (f) { var o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.linearRampToValueAtTime(0.07, c.currentTime + 0.02); g.gain.setValueAtTime(0.07, c.currentTime + 0.28); g.gain.linearRampToValueAtTime(0.0001, c.currentTime + 0.34); o.connect(g); g.connect(A.bus.sfx); o.start(); o.stop(c.currentTime + 0.36); }); } catch (e) { /* nada */ } }

  /* ---------------- Lo que ven las cámaras ---------------- */
  function cam() {
    var v = S.v; if (!v) return null; var t = TY[v.t], k = Math.abs(v.sp) / t.v, q = pose(v), c = Math.cos(q.ang), s = Math.sin(q.ang), e = t.eye;
    return { dist: t.L * 1.35 + 34 + 26 * k, up: t.H * 0.5 + (t.agua ? 12 : 4), tilt: -0.2, fov: 56 + 8 * k, ang: q.ang, slip: v.slip || 0, ex: q.x + c * e[0] - s * e[1], ey: q.y + s * e[0] + c * e[1], ez: e[2] + q.z, k: k, roll: q.roll };
  }
  // dónde se dibuja: entre el paso anterior y el actual, como Alexander (p.x ya viene interpolado en el cuadro)
  function pose(v) {
    if (v.tr && ACH.transito) return ACH.transito.pose(v);
    if (S.v !== v || !ACH.G) return { x: v.x, y: v.y, ang: v.ang, z: TY[v.t].agua ? Math.sin(performance.now() / 700 + v.x) * 0.5 : 0, roll: 0 };
    var p = ACH.G.player, a = ACH.G.alpha; if (!(a >= 0 && a <= 1)) a = 1; return { x: p.x, y: p.y, ang: v.ang0 === undefined ? v.ang : v.ang0 + wrapA(v.ang - v.ang0) * a, z: TY[v.t].agua ? Math.sin(performance.now() / 700 + 1) * 0.5 : 0, roll: v.roll || 0, pitch: v.pitch || 0 };
  }
  function lift() { return S.nada ? -15 : S.v && TY[S.v.t].pie ? TY[S.v.t].pie : 0; }
  function hidden() { return !!(S.v && !TY[S.v.t].pie); }   // adentro del carro no se le ve
  function faro() { var v = S.v; if (!v || TY[v.t].agua || v.roto) return null; var t = TY[v.t], c = Math.cos(v.ang), s = Math.sin(v.ang); return { x: v.x + c * t.L * 0.5, y: v.y + s * t.L * 0.5, z: 9, c: c, s: s }; }
  function mesh(v, dentro) {   // la malla sana mirando al este; iso3d.js la gira
    var t = TY[v.t], V3 = ACH.vehiculos3d; if (!V3) return null; if (t.agua) return V3.boat ? V3.boat(v.t) : null; if (dentro && !t.open) return V3.cabina(v.t + v.vr, t.L, t.W2, t.H, t.eye, v.t === 'combi' ? [172, 174, 178] : v.t === 'tico' ? [186, 176, 150] : [150, 60, 52]);
    return V3.libre({ k: t.E, v: v.vr, dir: 'E', fh: t.W2 - 4, sano: !v.roto, dentro: dentro ? 1 : 0 }, ACH.gfx.prop(t.E, v.vr, 'E', t.E));
  }

  /* ---------------- De un distrito a otro ---------------- */
  function carry() { var v = S.v; return v ? { t: v.t, vr: v.vr, hp: Math.round(v.hp) } : null; }
  function restore(c, G, m) {
    if (!c || !TY[c.t] || here() === 'cerro') return; if (S.W !== ACH.world) { S.pend = { c: c, m: m }; return; }
    var p = G.player, a = m ? Math.atan2(-m.dy, -m.dx) : 0, o = TY[c.t].agua ? null : place([c.t, p.x / TL - 0.5, p.y / TL - 0.5, a]); if (TY[c.t].agua && m) { var q = { t: c.t }; if (!blocked(q, m.ix, m.iy, a)) o = { x: m.ix, y: m.iy, a: a }; else o = place([c.t, m.ix / TL, m.iy / TL, a]); }
    if (!o || (!TY[c.t].agua && Math.hypot(o.x - p.x, o.y - p.y) > 130)) return; var v = make(c.t, o.x, o.y, Math.abs(wrapA(o.a - a)) > 2 ? wrapA(o.a + Math.PI) : o.a, false, c.vr, c.hp); enter(G, v);
  }

  /* ---------------- Signos, aviso de la E, tablero ---------------- */
  if (ACH.rumbo) ACH.rumbo.add(function () { return list().filter(function (v) { return v !== S.v; }).map(function (v) { var t = TY[v.t]; return { x: v.x, y: v.y, dx: 0, dy: 0, k: t.agua ? 'boat' : 'car', open: !v.roto, label: t.n, why: v.roto ? tr('REPARAR:') + ' ' + needTxt(v) : '', far: t.agua ? 420 : 300, lab: t.agua ? 200 : 110, z: t.H + 16 }; }); });
  function label() { var v = S.near; return S.v ? { l: 'BAJAR', p: '' } : S.fix ? { l: 'REPARANDO', p: 'Reparando…' } : v ? (v.roto ? { l: 'REPARAR', p: 'E reparar' } : { l: 'SUBIR', p: 'E subir' }) : null; }
  var oc = null, op = null;
  function wrap() { var A = ACH.armas; if (!A || oc || typeof A.context !== 'function') return; oc = A.context; op = A.prompt; A.context = function () { var l = label(); return l ? { label: l.l, code: 'KeyE' } : oc.apply(this, arguments); }; A.prompt = function () { var l = label(); return l ? l.p : op ? op.apply(this, arguments) : ''; }; }
  function ready() { setTimeout(wrap, 0); } if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
  var hud = null, hs = '';
  function board() {
    var G = ACH.G, v = S.v, on = !!(v && G && G.state === 'playing'); if (document.body.classList.contains('al-volante') !== on) document.body.classList.toggle('al-volante', on); if (!hud) { if (!on) return; hud = document.createElement('div'); hud.id = 'cocheHud'; hud.innerHTML = '<b></b><span></span><i><u></u></i>'; document.getElementById('stage').appendChild(hud); } hud.classList.toggle('on', on); if (!on) return;
    var s = Math.round(Math.abs(v.sp) * 0.31) + ' km/h'; if (s !== hs) { hs = s; hud.children[1].textContent = s; } var n = tr(TY[v.t].n); if (hud.firstChild.textContent !== n) hud.firstChild.textContent = n; hud.lastChild.firstChild.style.width = Math.round(v.hp) + '%'; hud.classList.toggle('low', v.hp < 35);
  }
  setInterval(board, 90);
  var DH = ACH.drawHooks = ACH.drawHooks || { ground: [], ysort: [], air: [], screen: [] };
  if (!Array.isArray(DH.ground)) DH.ground = []; DH.ground.push(marcas);
  DH.air.push(function (g, G, cx, cy) { var p = G && G.player; if (!p || !S.nada || (ACH.iso3d && ((ACH.iso3d.on && ACH.iso3d.on()) || (ACH.iso3d.real && ACH.iso3d.real())))) return; g.fillStyle = 'rgba(52,104,128,.9)'; g.fillRect(Math.round(p.x - 9 - cx), Math.round(p.y - 12 - cy), 18, 13); g.fillStyle = 'rgba(220,240,244,.75)'; g.fillRect(Math.round(p.x - 9 - cx), Math.round(p.y - 12 - cy), 18, 1); });
  (ACH.levelHooks = ACH.levelHooks || []).push(function () { S.W = null; motor(false); S.v = null; S.nada = false; });

  ACH.coche = { ajena: ajena, S: S, T: TY, SITE: SITE, on: function () { return !!S.v; }, v: function () { return S.v; }, vel: function () { var v = S.v; return v ? { x: Math.cos(v.ang) * v.sp, y: Math.sin(v.ang) * v.sp, agua: !!TY[v.t].agua } : null; }, list: list, enter: enter, exit: exit, pre: pre, step: step, hurt: hurt, cam: cam, pose: pose, lift: lift, hidden: hidden, faro: faro, mesh: mesh, crea: crea, borra: borra, adopta: adopta, sync: sync, carry: carry, restore: restore, sea: sea, swimming: function () { return S.nada; } };
})();
