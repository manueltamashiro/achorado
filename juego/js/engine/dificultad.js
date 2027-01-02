/* ACHORADO v0.13 — js/engine/dificultad.js (contrato V013.md §2, agente A2): la dificultad y lo que pierdes al morir.
   ACH.dif = { MODOS, get, set, nombre, desc, dmgMul, zHpBonus, foodMul, canEnterBase, camaCura, usarCama, onDeath, state, restore, resetRun }.
   - Modo en localStorage['achorado.opciones.v1'].dif (try/catch con respaldo en memoria). Por defecto 'achorado'.
   - dmgMul(): entities.js lo aplica en ACH.ent.hurtPlayer (todo daño que pasa por ahí: zombies, jefes, señoras, gallinazos, fuego).
   - zHpBonus(z): entities.js lo suma una vez al primer paso del zombie (así vale aunque otro módulo fije z.hp después de makeZombie).
   - foodMul(): inventario.js lo usa al soltar botín del mundo (zombies, basura, carretillas): cada comida o curación se queda con esa probabilidad.
   - canEnterBase(G): game.js (goBase) — bloquea con jefe en pelea o zombie persiguiendo a ≤ 140 px, en todos los modos.
   - camaCura(G) / usarCama(G): base.js (la cama) — Papaya y Tranqui siempre; Achorado y Bravazo, una vez por nivel (página + nivel).
   - v0.16 PAPAYA: popMul() (mitad de zombis comunes: cullStart al cargar + tope de reaparición), zDmgMul() (golpes ×1,5 a zombis),
     bossDmgMul() (golpes ×2 a jefes: la vida y las fases no cambian, solo caen en la mitad de golpes), dmgMul() 0,4.
   - onDeath(G): game.js justo al morir — saca sencillos y comida/curación de la mochila a la bolsa (ACH.inv.setDeathBag).
   No depende de otros módulos al cargar: todo se lee al llamar. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var KEY = 'achorado.opciones.v1';
  var MODOS = ['papaya', 'tranqui', 'achorado', 'bravazo'];   // v0.16: PAPAYA («está papaya» = está facilísimo), más fácil que Tranqui
  var NOMBRE = { papaya: 'PAPAYA', tranqui: 'TRANQUI', achorado: 'ACHORADO', bravazo: 'BRAVAZO' };
  var DESC = {
    papaya: 'Está papaya: menos zombis, pegan menos de la mitad, caen más rápido, los jefes aguantan la mitad, la cama siempre cura y al morir no pierdes nada.',
    tranqui: 'Para pasear: pegan más suave, la cama siempre cura y al morir no pierdes nada.',
    achorado: 'Como debe ser: pelea pareja, y si te caes seguido el barrio te da una mano. Al morir se te cae parte de la bolsa.',
    bravazo: 'Solo para bravos: pegan durísimo, aguantan un golpe más, hay menos comida y al morir lo pierdes todo.'
  };
  var DMG = { papaya: 0.4, tranqui: 0.7, achorado: 1.0, bravazo: 1.6 };
  var LOSE = { papaya: 0, tranqui: 0, achorado: 0.25, bravazo: 1 };
  // v0.16 PAPAYA: población (fracción de zombis comunes que quedan al cargar un nivel y tope de reaparición), daño a zombis y a jefes
  var POP = { papaya: 0.5 }, ZDMG = { papaya: 1.5 }, BOSSDMG = { papaya: 2 };
  var CHASE_R = 140;
  var MACIZO = { papaya: 0, tranqui: 0.04, achorado: 0.09, bravazo: 0.25 };   // v0.19 (REVISION-JUEGO.md, it. 3): caminantes macizos (entities.js)
  function macizoChance() { var m = MACIZO[get()]; return m === undefined ? 0.09 : m; }
  // v0.19 (REVISION-JUEGO.md, it. 5): el CALOR del nivel. Sube de 0 a 1 con los zombis que tumbas en este nivel (36) o con el
  // tiempo que llevas en él (10 min), lo que llegue antes. entities.js lo usa para que la mancha crezca a medida que avanzas:
  // reaparecen más seguido, el tope sube y salen más macizos. rampa() dice cuánto pesa en cada dificultad (nada en Papaya).
  var RAMPA = { papaya: 0, tranqui: 0.35, achorado: 0.65, bravazo: 1.2 };
  var CALOR = { kills: 36, secs: 600 };
  function calor(G) {
    G = G || ACH.G; if (!G) return 0;
    var k = Math.max(0, (G.fans || 0) - (G.fans0 || 0)) / CALOR.kills, t = (G.time || 0) / CALOR.secs;
    var v = Math.max(k, t); return v > 1 ? 1 : v > 0 ? v : 0;
  }
  function rampa() { var r = RAMPA[get()]; return r === undefined ? 0.65 : r; }
  var MSG = {
    jefe: '¡Con la jefa encima no hay cuarto que valga!',
    chef: '¡Con el chef encima no hay cuarto que valga!',
    jaranon: '¡Con Don Jaranón cantando encima no hay cuarto que valga!',
    chofer: '¡Con la combi encima no hay cuarto que valga!',
    sigue: '¡Te están siguiendo, causa! Piérdelos primero.',
    cama: 'Ya descansaste aquí. La vida no se regala, causa.',
    bolsa: 'Se te cayó la bolsa donde caíste. Ve por ella.'
  };

  var mem = { dif: null };   // respaldo si localStorage no está
  var camas = {};            // 'pagina:nivel' → true (la cama ya curó en este nivel)

  function readOpts() {
    try { var s = window.localStorage.getItem(KEY); var o = s ? JSON.parse(s) : null; return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; }
  }
  function valid(m) { return MODOS.indexOf(m) >= 0; }
  function get() {
    if (mem.dif && valid(mem.dif)) return mem.dif;
    var o = readOpts();
    mem.dif = valid(o.dif) ? o.dif : 'achorado';
    return mem.dif;
  }
  function set(m) {
    if (!valid(m)) return get();
    mem.dif = m;
    try { var o = readOpts(); o.dif = m; window.localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* queda en memoria */ }
    return m;
  }
  function nombre(m) { return NOMBRE[valid(m) ? m : get()]; }
  function desc(m) { return DESC[valid(m) ? m : get()]; }
  // LA MANO: si te caes seguido en el mismo nivel, pegan menos (−12 % por caída desde la segunda, hasta −36 %). En Bravazo no.
  var caidas = 0;
  function mano() { return get() === 'bravazo' ? 1 : 1 - 0.12 * Math.min(3, Math.max(0, caidas - 1)); }
  ACH.levelHooks = ACH.levelHooks || []; var nivelDe = '';
  ACH.levelHooks.push(function () { var k = camaKey(); if (k !== nivelDe) { nivelDe = k; caidas = 0; } });
  function dmgMul() { return (DMG[get()] || 1) * mano(); }
  function foodMul() { return get() === 'bravazo' ? 0.6 : 1; }
  function zHpBonus(z) {
    if (get() !== 'bravazo' || !z) return 0;
    if (z.boss || z.jefe || z.swarm || z.enjambre || z.dumpling || z.social || z.noDifHp || z.dronBoss || z.presi) return 0;
    return 1;
  }

  /* ---------------- v0.16 PAPAYA: menos zombis y más fáciles de tumbar ---------------- */
  function popMul() { return POP[get()] || 1; }
  function zDmgMul() { return ZDMG[get()] || 1; }
  function bossDmgMul() { return BOSSDMG[get()] || 1; }
  function isBoss(z) { return !!(z && (z.boss || z.jefe || z.dronBoss || z.presi)); }
  // Solo la población común del nivel: nada con guion (jefes, músicos y grupos sociales, parejas, el poeta del cuaderno, trabajadores,
  // locales, carretillas con botín, el escolar de la resortera, refuerzos…). Los que llegan después (emboscadas, refuerzos) no se tocan.
  var KEEP = ['boss', 'jefe', 'dronBoss', 'presi', 'social', 'noDifHp', 'swarm', 'enjambre', 'dumpling', 'sling', 'lootCart', 'fromCart', 'trab',
    'cvLocal', 'grp', 'calm', 'ret', 'brMark', 'refuerzo', 'mamb', 'luchoF', 'gbMancha', 'noLoot', 'noCull'];
  function cullable(z) {
    if (!z || z.state === 'muerto' || !(z.hp > 0)) return false;
    for (var i = 0; i < KEEP.length; i++) if (z[KEEP[i]]) return false;
    var t = String(z.type || '') + ' ' + String(z.skin || '');
    return !/novi[oa]|pareja|poetaRojo|jefe|jefa|chef|jaranon|presidenta|chofer/i.test(t);
  }
  var cullPending = false;
  // entities.js la llama al empezar cada paso de zombis: la primera vez después de cargar un nivel quita (en silencio) la mitad
  // de la población común, repartida (uno sí, uno no en el orden de aparición), y la marca muerta por si un módulo guarda referencias.
  function cullStart(G) {
    if (!cullPending || !G || !G.zombies || !G.zombies.length) return 0;
    cullPending = false;
    var keep = popMul(); if (keep >= 1) return 0;
    var Z = G.zombies, cand = [], i, n = 0;
    for (i = 0; i < Z.length; i++) if (cullable(Z[i])) cand.push(Z[i]);
    var drop = Math.round(cand.length * (1 - keep)), step = cand.length / Math.max(1, drop);
    for (i = 0; i < drop; i++) {
      var z = cand[Math.min(cand.length - 1, Math.floor(i * step))];
      if (!z || z._culled) continue;
      z._culled = true; z.hp = 0; z.state = 'muerto'; z.deadT = 1e6; z.noLoot = true;
      var k = Z.indexOf(z); if (k >= 0) { Z.splice(k, 1); n++; }
    }
    return n;
  }
  ACH.levelHooks = ACH.levelHooks || [];
  function armCull() { cullPending = true; }
  ACH.levelHooks.push(armCull);

  /* ---------------- El cuarto: ¿se puede entrar? ---------------- */
  var JEFA_ON = { tutorial: 1, yendo: 1, pelea: 1, muriendo: 1 }, CHEF_ON = { entrada: 1, pelea: 1, muriendo: 1 }, JARANON_ON = { entrada: 1, pelea: 1, muriendo: 1 };
  function bossKind() {   // 'jefa' | 'jaranon' | 'chef' | 'caida' | 'cine' | ''
    try {
      var M = ACH.mira, J = M && M.jefa, C = ACH.cv, K = C && C.chef;
      if (J && JEFA_ON[J.state]) return 'jefa';                                                // la picaronera del Kennedy
      var BRo = ACH.br, JR = (BRo && BRo.jaranon) || (K && K.jaranon ? K : null);
      if (JR) { if (JARANON_ON[JR.state]) return 'jaranon'; K = (K === JR) ? null : K; }      // Don Jaranón (Barranco); también va como ACH.cv.chef: no es el chef
      if (K && CHEF_ON[K.state]) return 'chef';                                                // el chef de Larcomar (arena)
      if (C && C.caida && typeof C.caida.isOn === 'function' && C.caida.isOn()) return 'caida';  // la caída en tabla
      if (C && typeof C.frozen === 'function' && C.frozen()) return 'cine';                    // cinemáticas de Costa Verde
      var P = ACH.presidenta, ps = P && typeof P.state === 'function' ? P.state() : null;      // v0.13 T2: la Presidenta del Comité (Cerro)
      if (ps && (ps.st === 'dialogo' || ps.st === 'pelea' || ps.st === 'muriendo')) return 'presidenta';
      var B = ACH.gambetta, gi = B && typeof B.info === 'function' ? B.info() : null;          // v0.13 T2: El Chofer (Gambetta)
      if (gi && gi.choferOn && !gi.choferDone) return 'chofer';
      if (ACH.jefes && ACH.jefes.on(true)) return 'jefe';                                          // Jesús María, Pueblo Libre, Lince, el galeón, San Isidro
    } catch (e) { /* nada */ }
    return '';
  }
  function bossFight() { return !!bossKind(); }
  function chased(G) {
    var p = G && G.player, Z = G && G.zombies; if (!p || !Z) return false;
    for (var i = 0; i < Z.length; i++) {
      var z = Z[i];
      if (!z || z.social || z.state === 'muerto' || !(z.hp > 0)) continue;
      if (z.state !== 'perseguir' && z.state !== 'atacar') continue;
      var dx = z.x - p.x, dy = z.y - p.y;
      if (dx * dx + dy * dy <= CHASE_R * CHASE_R) return true;
    }
    return false;
  }
  function canEnterBase(G) {
    G = G || (ACH.game && ACH.game.G);
    var k = bossKind();
    if (k) return { ok: false, msg: k === 'jaranon' ? MSG.jaranon : k === 'chef' ? MSG.chef : k === 'chofer' ? MSG.chofer : MSG.jefe };
    if (chased(G)) return { ok: false, msg: MSG.sigue };
    return { ok: true };
  }

  /* ---------------- La cama ---------------- */
  function page() { var N = ACH.nivel; return (N && N.id) || 'main'; }
  function camaKey(G) { var W = ACH.world; return page() + ':' + ((W && W.id) || page()); }
  function easy() { var m = get(); return m === 'tranqui' || m === 'papaya'; }
  function camaCura(G) { return easy() || !camas[camaKey(G)]; }
  function usarCama(G) { if (!easy()) camas[camaKey(G)] = true; }

  /* ---------------- Al morir: la bolsa ---------------- */
  function isLoss(id, d) { return id === 'sencillo' || !!(d && d.use && d.use.hp > 0); }
  function onDeath(G) {
    caidas++;
    G = G || (ACH.game && ACH.game.G);
    var iv = ACH.inv, frac = LOSE[get()] || 0, p = G && G.player;
    if (!iv || !p || typeof iv.setDeathBag !== 'function') return null;
    var had = iv.deathBag && iv.deathBag();
    if (frac <= 0) return null;
    var defs = iv.defs || {}, snap = iv.snapshot ? iv.snapshot() : null, tot = {}, out = [], id;
    if (!snap) return null;
    (snap.slots || []).forEach(function (s) { if (s && isLoss(s.id, defs[s.id])) tot[s.id] = (tot[s.id] || 0) + s.n; });
    for (id in tot) {
      var n = Math.floor(tot[id] * frac);
      if (n > 0 && iv.take(id, n)) out.push({ id: id, n: n });
    }
    if (!out.length) return null;   // nada que perder: no hay bolsa (la vieja, si había, sigue donde estaba)
    iv.setDeathBag(p.x, p.y, out);
    if (ACH.hud && ACH.hud.toast) { try { ACH.hud.toast(MSG.bolsa); } catch (e) { /* nada */ } }
    return { items: out, replaced: !!had };
  }

  /* ---------------- Guardado (A1) ---------------- */
  function state() { return { camas: Object.keys(camas) }; }
  function restore(s) {
    camas = {};
    if (s && Array.isArray(s.camas)) s.camas.forEach(function (k) { if (typeof k === 'string') camas[k] = true; });
  }
  function resetRun() { camas = {}; }   // PARTIDA NUEVA: las camas vuelven a curar

  ACH.dif = {
    MODOS: MODOS, get: get, set: set, nombre: nombre, desc: desc,
    dmgMul: dmgMul, mano: mano, caidas: function () { return caidas; }, zHpBonus: zHpBonus, foodMul: foodMul, easy: easy, popMul: popMul, zDmgMul: zDmgMul, bossDmgMul: bossDmgMul, isBoss: isBoss, cullStart: cullStart, armCull: armCull,
    canEnterBase: canEnterBase, bossFight: bossFight, chased: chased, camaCura: camaCura, usarCama: usarCama, MSG: MSG,
    onDeath: onDeath, state: state, restore: restore, resetRun: resetRun, macizoChance: macizoChance, calor: calor, rampa: rampa, CALOR: CALOR
  };
})();
