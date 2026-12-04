/* ACHORADO — js/barranco/refuerzos.js (v0.17, pedido del dueño 2026-11-28): más ayuda en Barranco, como en los otros niveles.
   - ARMAS SUELTAS: bicis, motos, skates y carretillas tirados por el camino (los de siempre de js/engine/armas.js: E agarrar la bici
     o la moto y F/ESPACIO lanzarla, el skate en la mano, la carretilla se patea con F). Se ponen en cada reset del nivel.
     (Los perritos ya no viven en el corral: js/barranco/mundo.js les da zonas en la playa, la Ermita, el parque y las calles bohemias;
     juguetes.js hace el resto: E = patadita → compañero 20 s que muerde zombies.)
   - MEGÁFONO (`megafono`): se recoge del suelo (3 en el mapa) o se compra a Lucho / Don Celedonio (stock en objetos.js). USAR (mochila o 1-4) = llama a
     LOS CRIOLLOS: guitarrista, cajonero y cantora aparecen alrededor de Alexander y tocan EN SU SITIO 12 s. Cada uno tira canciones
     (notas que buscan al muerto más cercano a ≤ 76 px de la banda: 1,5 de daño) y cada 1,6 s el coro suelta una onda corta (1 de daño
     a todo lo que esté a ≤ 76 px). Al jefe le hace poquito (las notas valen 0,35 y no entran en la onda). Un solo grupo a la vez.
   Sistema de ACH.br (register): reset / onRespawn / update / drawables / drawTop. Funciona aunque falten el arte, el audio o la mochila.
   API: ACH.br.refuerzos = { band(), summon(G), stop(), megas(), LOOSE, BAND }   Debug: ACH.debug.br.ref = { mega(n), band(), loose() } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var BR = ACH.br = ACH.br || {}; BR.systems = BR.systems || [];
  if (!BR.register) BR.register = function (s) { if (BR.systems.indexOf(s) < 0) BR.systems.push(s); return s; };
  var T = 16, K = '#131015';

  /* ---------------- utilidades (todo protegido: nada aquí rompe el juego) ---------------- */
  function sfx(n, d) {
    if (typeof BR.sfx === 'function') { try { BR.sfx(n, d); return; } catch (e) { /* nada */ } }
    var a = ACH.audio; if (a && typeof a.emit === 'function') { try { a.emit(n, d); } catch (e2) { /* nada */ } }
  }
  function toast(t) {
    if (typeof BR.toast === 'function') { try { BR.toast(t); return; } catch (e) { /* nada */ } }
    if (ACH.hud && typeof ACH.hud.toast === 'function') { try { ACH.hud.toast(t); } catch (e2) { /* nada */ } }
  }
  function ftext(x, y, s, c) { if (ACH.fx && typeof ACH.fx.text === 'function') { try { ACH.fx.text(x, y, s, c); } catch (e) { /* nada */ } } }
  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function mk(w, h) { var c = ACH.px && typeof ACH.px.canvas === 'function' ? ACH.px.canvas(w, h) : document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function W() { return ACH.world || {}; }
  function solidAt(x, y, r) { var w = W(); if (typeof w.collideCircle === 'function') { try { return w.collideCircle(x, y, r || 3); } catch (e) { return false; } } return false; }
  function freeNear(x, y, r) {
    if (!solidAt(x, y, r || 4)) return { x: x, y: y };
    for (var d = 4; d <= 80; d += 4) for (var a = 0; a < 16; a++) { var nx = x + Math.cos(a / 16 * 6.283) * d, ny = y + Math.sin(a / 16 * 6.283) * d; if (!solidAt(nx, ny, r || 4)) return { x: nx, y: ny }; }
    return null;
  }
  function inv() { return ACH.inv || null; }
  function take(id, n) { var I = inv(); return I && I.take ? I.take(id, n || 1) : false; }
  function addItem(id, n) { var I = inv(); if (!I || !I.add) return n || 1; try { return I.add(id, n || 1); } catch (e) { return n || 1; } }
  function alive(z) { return z && z.state !== 'muerto' && !z.social && !(z.hp <= 0 && z.dead); }
  function hitZ(G, z, ux, uy, o) { var E = ACH.ent; if (!E || typeof E.hitZombie !== 'function') return undefined; try { return E.hitZombie(G, z, ux, uy, o); } catch (e) { return undefined; } }
  function fxHit(G, z, ux, uy, killed, first) { if (ACH.fx && typeof ACH.fx.hit === 'function') { try { ACH.fx.hit(G, z, ux, uy, killed, first); } catch (e) { /* nada */ } } }
  function view() { return (ACH.render && ACH.render.VIEW) || { w: 480, h: 270 }; }
  function inView(G, x, y, pad) { var V = view(), c = G.cam || { x: 0, y: 0 }; return x > c.x - pad && x < c.x + V.w + pad && y > c.y - pad && y < c.y + V.h + pad; }
  function blit(g, s, x, y, flip) {
    var ax = s.ax !== undefined ? s.ax : s.width >> 1, ay = s.ay !== undefined ? s.ay : s.height - 1;
    if (!flip) { g.drawImage(s, Math.round(x - ax), Math.round(y - ay)); return; }
    g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(-1, 1); g.drawImage(s, -ax, -ay); g.restore();
  }
  function flag(k, v) { var P = ACH.partida; if (!P || typeof P.flag !== 'function') return undefined; try { return v === undefined ? P.flag(k) : P.flag(k, v); } catch (e) { return undefined; } }
  function continuing() { try { var P = ACH.partida; return !!(P && P.continuando && P.continuando()); } catch (e) { return false; } }
  function boss() { var J = BR.jaranon; if (!J || typeof J.targets !== 'function') return null; try { var L = J.targets(); return L && L.length ? L[0] : null; } catch (e) { return null; } }

  /* =====================================================================================
     1. ARMAS SUELTAS (bici · moto · skate · carretilla) por el recorrido
     ===================================================================================== */
  // px de mundo, revisados con collideCircle (radio 9) lejos de los pasos angostos de la Bajada y del puente
  var LOOSE = [
    ['bici', 350, 1300], ['skate', 260, 1220],                 // playa
    ['carretilla', 660, 1240],                                 // pie de la Bajada
    ['bici', 830, 760],                                        // plaza de la Ermita
    ['moto', 1500, 470],                                       // cima de la Bajada
    ['skate', 1660, 760],                                      // frente a la Municipalidad
    ['bici', 1990, 880], ['carretilla', 1900, 840],            // Parque Municipal
    ['moto', 2240, 600],                                       // Av. Grau
    ['bici', 2620, 370], ['moto', 2990, 790],                  // calles bohemias
    ['skate', 3271, 746]                                       // cerca de Don Celedonio
  ];
  function placeLoose() {
    var A = ACH.armas; if (!A || typeof A.spawnLoose !== 'function') return 0;
    if (A.K && A.K.looseMax < 22) A.K.looseMax = 22;   // en Barranco caben todos más lo que se lanza (el motor deja 14)
    var n = 0;
    for (var i = 0; i < LOOSE.length; i++) {
      var L = LOOSE[i]; if (!A.defs || !A.defs[L[0]]) continue;
      var q = freeNear(L[1], L[2], 9); if (!q) continue;
      try { if (A.spawnLoose(L[0], q.x, q.y, 0, 0)) n++; } catch (e) { /* nada */ }
    }
    return n;
  }

  /* =====================================================================================
     2. EL MEGÁFONO
     ===================================================================================== */
  var BAND = { T: 12, R: 76, noteEvery: 0.5, noteSp: 170, noteDmg: 1.5, noteKnock: 26, bossDmg: 0.35, pulseEvery: 1.6, pulseDmg: 1, pulseKnock: 60,
    spread: 30, maxPerTarget: 2, pickR: 13 };
  var MEGA_SPOTS = [[800, 744], [1940, 900], [2870, 570]];   // Ermita · Parque Municipal · calles bohemias
  var megas = [];          // {x, y, t, i}
  var band = null;         // {x, y, t, mus:[{k, x, y, cd, f}], pulseT, rings:[], music}
  var notes = [];          // {x, y, z, tz, t, o (zombie | jefe), boss, dead}
  var puffs = [];          // {x, y, t}

  var ITEM = { name: 'MEGÁFONO', unit: 'megáfono', plural: 'megáfonos', stack: 3, fx: 'LLAMA A LOS MÚSICOS CRIOLLOS', tint: '#e8402c', rare: true,
    desc: 'Rojo, abollado y con pilas de la bodega. Úsalo y llegan los criollos: guitarra, cajón y voz tocan un ratito a tu lado y sus canciones tumban a los muertos de alrededor.',
    use: { fn: useMega } };
  function registerItem() {
    var I = inv(), D = I && I.defs; if (!D) return;
    if (!D.megafono || D.megafono._br) { var d = {}; for (var k in ITEM) d[k] = ITEM[k]; d._br = true; D.megafono = d; }
    ensureIcon();
  }
  /* ---------------- sprites (horneados una vez, contorno oscuro de 1 px) ---------------- */
  var SPR = {};
  function box(g, x, y, w, h, col) { g.fillStyle = K; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = col; g.fillRect(x, y, w, h); }
  function megaSpr() {   // 14 × 10, la bocina mirando a la derecha
    if (SPR.mega) return SPR.mega;
    var c = mk(16, 12), g = c.getContext('2d');
    g.fillStyle = K; g.fillRect(1, 3, 6, 6); g.beginPath(); g.moveTo(5, 2); g.lineTo(15, 0); g.lineTo(15, 12); g.lineTo(5, 10); g.closePath(); g.fill();
    g.fillStyle = '#e8402c'; g.fillRect(2, 4, 4, 4); g.beginPath(); g.moveTo(6, 3); g.lineTo(14, 1.5); g.lineTo(14, 10.5); g.lineTo(6, 9); g.closePath(); g.fill();
    g.fillStyle = '#f2f2f2'; g.fillRect(13, 2, 1, 8); g.fillStyle = '#ff8a6a'; g.fillRect(7, 4, 5, 1);
    g.fillStyle = K; g.fillRect(3, 8, 2, 3); g.fillStyle = '#3a3a48'; g.fillRect(3, 8, 1, 2);   // el mango
    c.ax = 8; c.ay = 11; SPR.mega = c; return c;
  }
  function ensureIcon() {
    var S = ACH.sprites = ACH.sprites || {}, IT = S.items = S.items || {};
    if (IT.megafono && IT.megafono.width && !IT.megafono._br) return;
    if (IT.megafono && IT.megafono._br) return;
    var c = mk(12, 12), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(megaSpr(), 0, 0, 16, 12, 0, 1, 12, 9);
    var big = mk(24, 24), bg = big.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(megaSpr(), 0, 0, 16, 12, 0, 3, 24, 18);
    c.big = big; c._br = true; IT.megafono = c;
  }
  // Los criollos: 22 × 36. f = cuadro de animación (0..3)
  var COL = { piel: '#c98a5a', pielS: '#a86a40', negro: '#26222c', blanco: '#f3efe2', guitarra: '#b07a45', guitarraS: '#7a4a25', cajon: '#9a6233', cajonS: '#6a3e1c',
    rojo: '#c4202c', faldaB: '#f3efe2', panuelo: '#e3b94f', pelo: '#1c1a22', paja: '#e8d08a', cinta: '#26222c' };
  function musSpr(k, f) {
    var key = k + f; if (SPR[key]) return SPR[key];
    var c = mk(24, 38), g = c.getContext('2d'), b = (f & 1);
    if (k === 'guitarra') {   // de pie: camisa blanca, pantalón negro, sombrero de paja, guitarra cruzada
      box(g, 7, 26, 3, 10, COL.negro); box(g, 13, 26, 3, 10, COL.negro);
      box(g, 6, 13, 11, 14, COL.blanco); box(g, 8, 4 + b, 7, 8, COL.piel);
      g.fillStyle = K; g.fillRect(9, 7 + b, 1, 1); g.fillRect(13, 7 + b, 1, 1); g.fillRect(10, 10 + b, 3, 1);
      box(g, 5, 3 + b, 13, 2, COL.paja); box(g, 8, 1 + b, 7, 2, COL.paja); g.fillStyle = COL.cinta; g.fillRect(8, 2 + b, 7, 1);
      g.fillStyle = COL.negro; g.fillRect(10, 13, 3, 2);                                   // pañuelo al cuello
      box(g, 3, 17, 9, 8, COL.guitarra); g.fillStyle = COL.guitarraS; g.fillRect(6, 20, 3, 3);   // caja de la guitarra
      box(g, 12, 15, 9, 2, COL.guitarraS); box(g, 20, 13, 2, 4, COL.guitarraS);            // mástil y clavijero
      box(g, 16, 15, 3, 2, COL.piel);                                                       // mano en el mástil
      box(g, 6, f === 1 || f === 3 ? 19 : 21, 3, 3, COL.piel);                              // mano que rasguea
    } else if (k === 'cajon') {   // sentado en su cajón, las manos golpean por turnos
      box(g, 4, 24, 14, 12, COL.cajon); g.fillStyle = COL.cajonS; g.fillRect(4, 24, 14, 2); g.fillStyle = K; g.fillRect(10, 29, 3, 3);
      box(g, 3, 22, 4, 4, COL.negro); box(g, 15, 22, 4, 4, COL.negro); box(g, 2, 26, 3, 10, COL.negro); box(g, 17, 26, 3, 10, COL.negro);
      box(g, 6, 11, 11, 12, COL.rojo); box(g, 8, 3, 7, 8, COL.pielS);
      g.fillStyle = K; g.fillRect(9, 6, 1, 1); g.fillRect(13, 6, 1, 1); g.fillRect(10, 9, 3, 1);
      box(g, 8, 1, 7, 3, COL.pelo);
      g.fillStyle = COL.blanco; g.fillRect(9, 11, 5, 2);
      var up = f % 2 === 0;
      box(g, 3, up ? 18 : 23, 3, 3, COL.pielS); box(g, 17, up ? 23 : 18, 3, 3, COL.pielS);   // manos alternando sobre la tapa
    } else {   // la cantora: falda larga de vuelo, pañuelo dorado, una mano al aire
      box(g, 4, 22, 15, 14, COL.rojo); g.fillStyle = COL.faldaB; g.fillRect(4, 33, 15, 2); g.fillRect(4, 28, 15, 1);
      box(g, 7, 12, 9, 11, COL.blanco); g.fillStyle = COL.panuelo; g.fillRect(7, 12, 9, 3);
      box(g, 8, 4 + b, 7, 8, COL.piel); box(g, 7, 2 + b, 9, 3, COL.pelo); box(g, 15, 4 + b, 2, 6, COL.pelo);
      g.fillStyle = COL.rojo; g.fillRect(14, 2 + b, 2, 2);                                  // la flor en el pelo
      g.fillStyle = K; g.fillRect(9, 7 + b, 1, 1); g.fillRect(13, 7 + b, 1, 1);
      g.fillRect(10, 9 + b, 3, f >= 2 ? 2 : 1);                                              // canta
      box(g, 16, f >= 2 ? 6 : 9, 3, 7, COL.blanco); box(g, 17, f >= 2 ? 4 : 7, 2, 2, COL.piel);   // brazo arriba
      box(g, 4, 15, 3, 7, COL.blanco);
    }
    c.ax = 12; c.ay = 37; SPR[key] = c; return c;
  }
  function noteSpr(n) {   // ♪ 7 × 9 en tres colores
    var key = 'nota' + n; if (SPR[key]) return SPR[key];
    var cols = ['#ffe500', '#1fe07a', '#ff5fa2'], c = mk(8, 10), g = c.getContext('2d');
    g.fillStyle = K; g.fillRect(0, 5, 5, 5); g.fillRect(3, 0, 3, 8); g.fillRect(3, 0, 5, 4);
    g.fillStyle = cols[n % 3]; g.fillRect(1, 6, 3, 3); g.fillRect(4, 1, 1, 7); g.fillRect(4, 1, 3, 2);
    c.ax = 3; c.ay = 9; SPR[key] = c; return c;
  }

  /* ---------------- recoger del suelo ---------------- */
  function placeMegas() {
    megas.length = 0;
    for (var i = 0; i < MEGA_SPOTS.length; i++) {
      if (continuing() && flag('barranco.mega' + i)) continue;   // al CONTINUAR, el que ya se llevó no vuelve
      var q = freeNear(MEGA_SPOTS[i][0], MEGA_SPOTS[i][1], 5); if (q) megas.push({ x: q.x, y: q.y, t: Math.random() * 6, i: i });
    }
  }
  var firstPick = true;
  function updateMegas(G, dt) {
    var p = G.player; if (!p || p.hp <= 0) return;
    for (var i = megas.length - 1; i >= 0; i--) {
      var m = megas[i]; m.t += dt;
      if (dist(p.x, p.y, m.x, m.y) > BAND.pickR) continue;
      var left = addItem('megafono', 1);
      if (left > 0) { if (!m.full || m.t - m.full > 3) { m.full = m.t; toast('No te entra el megáfono: la mochila está llena, compadre.'); } continue; }
      megas.splice(i, 1); flag('barranco.mega' + m.i, true);
      sfx('loot.pick', { x: m.x, y: m.y }); ftext(m.x, m.y - 14, '¡MEGÁFONO!', '#ffe500');
      toast(firstPick ? '¡Un megáfono! Úsalo (mochila o 1-4) y llegan los músicos criollos a tocar contigo.' : '+1 megáfono');
      firstPick = false;
    }
  }

  /* ---------------- la banda ---------------- */
  var LINES = ['¡Jarana, compadre!', '¡Toque, maestro!', '¡Esa es la que va!', '¡Con cajón y guitarra!', '¡Que se arme la jarana!'];
  function useMega(id, p, G) {
    G = G || ACH.G; if (!G || !p) return false;
    if (band) { toast('Los criollos ya están tocando, compadre. Disfruta la jarana.'); return false; }
    if (!take('megafono')) return false;
    summon(G);
    return true;
  }
  function summon(G) {
    var p = G.player; if (!p) return null;
    stopBand(true);
    var cx = p.x, cy = p.y, offs = [[-BAND.spread, 2], [BAND.spread, 2], [0, -BAND.spread * 0.7]], kinds = ['guitarra', 'cajon', 'canto'], mus = [];
    for (var i = 0; i < 3; i++) {
      var q = freeNear(cx + offs[i][0], cy + offs[i][1], 5) || { x: cx + offs[i][0] * 0.5, y: cy + offs[i][1] * 0.5 };
      mus.push({ k: kinds[i], x: q.x, y: q.y, cd: 0.2 + i * 0.17, f: 0, a: 0 });
      puffs.push({ x: q.x, y: q.y - 10, t: 0 });
    }
    band = { x: cx, y: cy, t: 0, mus: mus, pulseT: 0.8, rings: [{ t: 0, big: true }], music: false, said: 0 };
    sfx('br.pena.eso', { x: cx, y: cy }); sfx('br.aplausos', { x: cx, y: cy });
    ftext(cx, cy - 44, LINES[Math.floor(Math.random() * LINES.length)], '#ffe500');
    toast('¡Llegaron los criollos! Tocan ' + BAND.T + ' s en su sitio: sus canciones tumban a los muertos de alrededor.');
    // la música: un festejo encima (si no hay jefe ni un tema pedido)
    try {
      var AB = ACH.audio && ACH.audio.br;
      if (AB && typeof AB.play === 'function' && !boss() && !(typeof AB.playing === 'function' && AB.playing())) { AB.play('chase', { now: true }); band.music = true; }
    } catch (e) { band.music = false; }
    return band;
  }
  function stopBand(quiet) {
    if (!band) return;
    if (!quiet) {
      band.mus.forEach(function (m) { puffs.push({ x: m.x, y: m.y - 10, t: 0 }); });
      ftext(band.x, band.y - 44, '¡Hasta la próxima jarana!', '#1fe07a');
      sfx('br.aplausos', { x: band.x, y: band.y });
    }
    if (band.music) { try { var AB = ACH.audio && ACH.audio.br; if (AB && typeof AB.stop === 'function' && (typeof AB.playing !== 'function' || AB.playing() === 'chase')) AB.stop(); } catch (e) { /* nada */ } }
    band = null; notes.length = 0;
  }
  function inRange(o) { return band && dist(band.x, band.y, o.x, o.y) <= BAND.R; }
  function pickTarget(G, m) {
    var best = null, bd = 1e9, Z = G.zombies || [];
    for (var i = 0; i < Z.length; i++) {
      var z = Z[i]; if (!alive(z) || !inRange(z)) continue;
      var n = 0; for (var j = 0; j < notes.length; j++) if (notes[j].o === z) n++;
      if (n >= BAND.maxPerTarget) continue;
      var d = dist(m.x, m.y, z.x, z.y); if (d < bd) { bd = d; best = z; }
    }
    if (best) return { o: best, boss: false };
    var J = boss(); if (J && dist(band.x, band.y, J.x, J.y) <= BAND.R + 40) return { o: J, boss: true };
    return null;
  }
  function pulse(G) {
    var Z = G.zombies || [], n = 0;
    band.rings.push({ t: 0 });
    for (var i = 0; i < Z.length; i++) {
      var z = Z[i]; if (!alive(z) || !inRange(z)) continue;
      var d = dist(band.x, band.y, z.x, z.y) || 1, ux = (z.x - band.x) / d, uy = (z.y - band.y) / d;
      var killed = hitZ(G, z, ux, uy, { from: { x: band.x, y: band.y }, dmg: BAND.pulseDmg, knock: BAND.pulseKnock, src: 'cancion' });
      if (killed === undefined) continue;
      fxHit(G, z, ux, uy, killed, n === 0); n++;
      if (killed) sfx('kill', { x: z.x, y: z.y, type: z.type });
    }
    sfx('br.musico.cajon', { x: band.x, y: band.y });
  }
  function updateBand(G, dt) {
    var i;
    for (i = puffs.length - 1; i >= 0; i--) { puffs[i].t += dt; if (puffs[i].t > 0.5) puffs.splice(i, 1); }
    if (!band) { notes.length = 0; return; }
    band.t += dt;
    for (i = band.rings.length - 1; i >= 0; i--) { band.rings[i].t += dt; if (band.rings[i].t > 0.45) band.rings.splice(i, 1); }
    if (band.t >= BAND.T) { stopBand(false); return; }
    band.pulseT -= dt; if (band.pulseT <= 0) { band.pulseT = BAND.pulseEvery; pulse(G); }
    if (band.t > band.said + 3.5 && Math.random() < dt) { band.said = band.t; var m0 = band.mus[Math.floor(Math.random() * 3)]; ftext(m0.x, m0.y - 42, LINES[Math.floor(Math.random() * LINES.length)], '#f3efe2'); }
    for (i = 0; i < band.mus.length; i++) {
      var m = band.mus[i]; m.a += dt; m.cd -= dt;
      if (m.cd > 0) continue;
      var tg = pickTarget(G, m);
      if (!tg) { m.cd = 0.15; continue; }
      m.cd = BAND.noteEvery * rnd(0.85, 1.15);
      notes.push({ x: m.x, y: m.y, z: 26, t: 0, o: tg.o, boss: tg.boss, n: notes.length + i });
      sfx(m.k === 'guitarra' ? 'br.musico.guitarra' : m.k === 'cajon' ? 'br.musico.cajon' : 'br.musico.nota', { x: m.x, y: m.y });
    }
    for (i = notes.length - 1; i >= 0; i--) {
      var q = notes[i], o = q.o; q.t += dt;
      var gone = !o || (q.boss ? !boss() : !alive(o)) || q.t > 1.6;
      if (gone) { notes.splice(i, 1); continue; }
      var tz = q.boss ? 24 : 10, dx = o.x - q.x, dy = o.y - q.y, d = Math.sqrt(dx * dx + dy * dy);
      q.z += (tz - q.z) * Math.min(1, dt * 6);
      if (d <= 6) {
        notes.splice(i, 1);
        var ux = d > 0.5 ? dx / d : 1, uy = d > 0.5 ? dy / d : 0;
        if (q.boss) { try { BR.jaranon.hitBy('cancion', BAND.bossDmg, o.x, o.y); } catch (e) { /* nada */ } continue; }
        var killed = hitZ(G, o, ux, uy, { from: { x: q.x, y: q.y }, dmg: BAND.noteDmg, knock: BAND.noteKnock, src: 'cancion' });
        if (killed === undefined) continue;
        fxHit(G, o, ux, uy, killed, true);
        if (killed) { sfx('kill', { x: o.x, y: o.y, type: o.type }); ftext(o.x, o.y - 22, '¡QUÉ VIVA!', '#ffe500'); }
        continue;
      }
      var sp = BAND.noteSp * dt; q.x += dx / d * Math.min(sp, d); q.y += dy / d * Math.min(sp, d);
    }
  }

  /* ---------------- dibujo ---------------- */
  /* cuerpos 3D de los criollos (vista en primera persona, js/engine/cuerpos3d.js): looks a mano con los colores de musSpr (COL).
     Guitarrista de pie con la guitarra cruzada, cajonero sentado en su cajón golpeando la tapa, cantora con la mano al aire. */
  var CRIO3 = {
    guitarra: { H: 27, skin: COL.piel, hair: { s: 'corto', c: COL.pelo }, top: COL.blanco, slv: 'long', deco: 'tie', shirt: COL.blanco, trim: COL.negro,
      bot: COL.negro, shoe: '#1c1a22', hat: { k: 'paja', c: COL.paja, band: COL.cinta }, mouth: 'smile' },
    cajon: { H: 27, skin: COL.pielS, hair: { s: 'corto', c: COL.pelo }, top: COL.rojo, slv: 'short', deco: 'polo', trim: COL.blanco, bot: COL.negro, shoe: '#1c1a22', mouth: 'wide' },
    canto: { H: 26, skin: COL.piel, hair: { s: 'largo', c: COL.pelo }, top: COL.blanco, slv: 'short', deco: 'olla', trim: COL.panuelo, bot: COL.rojo, shoe: '#5a1a1a',
      skirt: { c: COL.rojo, hem: COL.faldaB, len: 1.9 }, hat: { k: 'cofia', c: COL.rojo }, mouth: 'wide' }
  };
  function mus3d(m, p) {
    var dx = p ? p.x - m.x : 0, dy = p ? p.y - m.y : 0, yaw = Math.atan2(dy, dx), C = BR.c3;
    if (m.k === 'canto') return { key: 'br_crio_canto', ent: m, look: CRIO3.canto, anim: 'wave', yaw: yaw };
    if (!C) return { key: 'br_crio_' + m.k, ent: m, look: CRIO3[m.k], anim: m.k === 'cajon' ? 'sit' : 'play', acc: null, yaw: yaw };
    if (m.k === 'guitarra') return C.tag({ key: 'br_crio_guitarra', ent: m, look: CRIO3.guitarra, add: function (M, C3, d) { C.guitarra(M, C3, d); }, anim: 'idle', yaw: yaw,
      pose: function (pp, HB, t, st, inst) { C.tocar(pp, HB, t, inst.model, 11); ACH.cuerpos3d.setT(pp, HB.hips, 0, 0, Math.abs(Math.sin(t * 5)) * 0.4); } });
    // el cajonero: sentado en el cajón (caja bajo la cadera), inclinado, las manos se turnan sobre la tapa de adelante
    return C.tag({ key: 'br_crio_cajon', ent: m, look: CRIO3.cajon, anim: 'sit', seatZ: 9.2, yaw: yaw,
      add: function (M, C3) {
        var W = C3.R4(['#4a2810', '#6a3e1c', COL.cajon, '#c08a52']);
        M.cbox(0, -3.8, -4.5, 0, 7.6, 7.6, 8.8, W, 821, 0.08, function (t, f) { if (f === 3) C3.rect(t, t.w / 2 - 2, t.h * 0.35, 5, 5, C3.K.black); if (f < 4) C3.hline(t, 0, W[3]); if (f === 2) C3.hline(t, 1, W[1]); }, 'acc');
      },
      pose: function (pp, HB, t) {
        var C3 = ACH.cuerpos3d, a = Math.max(0, Math.sin(t * 16)), b = Math.max(0, -Math.sin(t * 16));
        C3.setP(pp, HB.torso, 0, -0.45, 0); C3.addP(pp, HB.head, 1, 0.35);
        C3.setP(pp, HB.thR, 0, 1.5, -0.45); C3.setP(pp, HB.thL, 0, 1.5, 0.45);   // rodillas abiertas, la tapa entre las piernas
        C3.setP(pp, HB.uaR, -0.2, 0.55 + a * 0.35, -0.15); C3.setP(pp, HB.faR, 0, 0.9 - a * 0.5, 0);
        C3.setP(pp, HB.uaL, 0.2, 0.55 + b * 0.35, 0.15); C3.setP(pp, HB.faL, 0, 0.9 - b * 0.5, 0);
      } });
  }
  function shadow(g, x, y, w) { g.fillStyle = 'rgba(28,26,34,.35)'; g.fillRect(Math.round(x - w / 2), Math.round(y - 1), w, 3); }
  function drawables(G, out) {
    var t = G.clock || 0;
    megas.forEach(function (m) {
      if (!inView(G, m.x, m.y, 30)) return;
      out.push({ y: m.y, x: m.x, draw: function (g, cx, cy) {
        var bob = Math.round(Math.sin(m.t * 3) * 1.5) - 3;
        shadow(g, m.x - cx, m.y - cy + 1, 12);
        blit(g, megaSpr(), m.x - cx, m.y - cy + bob);
        if ((Math.floor(m.t * 2.5) % 3) === 0) { g.fillStyle = '#ffe500'; g.fillRect(Math.round(m.x - cx + 7), Math.round(m.y - cy + bob - 12), 1, 3); g.fillRect(Math.round(m.x - cx + 6), Math.round(m.y - cy + bob - 11), 3, 1); }
      } });
    });
    if (!band) return;
    var p = G.player;
    band.mus.forEach(function (m) {
      if (!inView(G, m.x, m.y, 40)) return;
      out.push({ y: m.y, x: m.x, m3d: mus3d(m, p), draw: function (g, cx, cy) {
        var f = Math.floor((t + m.cd) * (m.k === 'cajon' ? 8 : 5)) & 3, s = musSpr(m.k, f);
        shadow(g, m.x - cx, m.y - cy + 1, 16);
        blit(g, s, m.x - cx, m.y - cy, !!(p && p.x < m.x - 2));
      } });
    });
  }
  function drawTop(g, G, cx, cy) {
    var i;
    for (i = 0; i < puffs.length; i++) {
      var pf = puffs[i], k = pf.t / 0.5, r = 4 + k * 12;
      g.globalAlpha = Math.max(0, 1 - k); g.fillStyle = '#f3efe2';
      for (var a = 0; a < 6; a++) { var an = a / 6 * 6.283 + k; g.fillRect(Math.round(pf.x - cx + Math.cos(an) * r) - 2, Math.round(pf.y - cy + Math.sin(an) * r * 0.7) - 2, 4, 4); }
      g.globalAlpha = 1;
    }
    if (!band) return;
    var bx = band.x - cx, by = band.y - cy;
    // el radio de la jarana (anillo punteado, horneado no hace falta: 24 puntos)
    var rem = 1 - band.t / BAND.T;
    g.fillStyle = 'rgba(255,229,0,.55)';
    for (i = 0; i < 24; i++) { var an2 = i / 24 * 6.283 + band.t * 0.6; g.fillRect(Math.round(bx + Math.cos(an2) * BAND.R) - 1, Math.round(by + Math.sin(an2) * BAND.R * 0.62), 2, 1); }
    for (i = 0; i < band.rings.length; i++) {
      var rg = band.rings[i], kk = rg.t / 0.45, rr = BAND.R * kk;
      g.globalAlpha = Math.max(0, 0.8 * (1 - kk)); g.strokeStyle = rg.big ? '#ffe500' : '#ff5fa2'; g.lineWidth = 2;
      g.beginPath(); g.ellipse(Math.round(bx), Math.round(by), Math.max(1, rr), Math.max(1, rr * 0.62), 0, 0, 6.283); g.stroke();
      g.globalAlpha = 1;
    }
    for (i = 0; i < notes.length; i++) {
      var q = notes[i]; blit(g, noteSpr(q.n || 0), q.x - cx, q.y - cy - q.z + Math.sin(q.t * 18) * 1.5);
    }
    // cuánto le queda a la jarana: barrita sobre la banda
    var top = band.mus.reduce(function (a2, m) { return Math.min(a2, m.y); }, band.y) - cy - 44, w = 30;
    g.fillStyle = K; g.fillRect(Math.round(bx - w / 2 - 1), Math.round(top - 1), w + 2, 4);
    g.fillStyle = '#ffe500'; g.fillRect(Math.round(bx - w / 2), Math.round(top), Math.max(1, Math.round(w * rem)), 2);
  }

  /* ---------------- sistema ---------------- */
  BR.register({
    name: 'refuerzos',
    reset: function (G) {
      try { registerItem(); } catch (e) { console.warn('[ACHORADO br] refuerzos.items', e); }
      stopBand(true); puffs.length = 0; firstPick = true;
      try { placeMegas(); } catch (e2) { megas.length = 0; }
      try { placeLoose(); } catch (e3) { console.warn('[ACHORADO br] refuerzos.loose', e3); }
    },
    onRespawn: function () { stopBand(true); },
    update: function (G, dt) { if (!G || !G.player) return; updateMegas(G, dt); updateBand(G, dt); },
    drawables: drawables,
    drawTop: drawTop
  });
  try { registerItem(); } catch (e) { /* se reintenta en reset */ }

  // traducciones (IDIOMAS.md: la clave es el texto en español)
  if (ACH.i18n && typeof ACH.i18n.add === 'function') {
    try {
      ACH.i18n.add('en', {
        'MEGÁFONO': 'MEGAPHONE', 'megáfono': 'megaphone', 'megáfonos': 'megaphones', 'LLAMA A LOS MÚSICOS CRIOLLOS': 'CALLS THE CRIOLLO MUSICIANS',
        'Rojo, abollado y con pilas de la bodega. Úsalo y llegan los criollos: guitarra, cajón y voz tocan un ratito a tu lado y sus canciones tumban a los muertos de alrededor.':
          'Red, dented, with batteries from the corner store. Use it and the criollo band shows up: guitar, cajón and voice play by your side for a while, and their songs knock down the dead around them.',
        '¡MEGÁFONO!': 'MEGAPHONE!', '+1 megáfono': '+1 megaphone',
        '¡Un megáfono! Úsalo (mochila o 1-4) y llegan los músicos criollos a tocar contigo.': 'A megaphone! Use it (backpack or 1-4) and the criollo musicians come play with you.',
        'No te entra el megáfono: la mochila está llena, compadre.': "The megaphone won't fit: your backpack is full, pal.",
        'Los criollos ya están tocando, compadre. Disfruta la jarana.': 'The band is already playing, pal. Enjoy the party.',
        '¡Llegaron los criollos! Tocan 12 s en su sitio: sus canciones tumban a los muertos de alrededor.': 'The criollo band is here! They play on the spot for 12 s: their songs knock down the dead around them.',
        '¡Jarana, compadre!': 'Party time, pal!', '¡Toque, maestro!': 'Play it, maestro!', '¡Esa es la que va!': "That's the one!", '¡Con cajón y guitarra!': 'With cajón and guitar!',
        '¡Que se arme la jarana!': 'Let the party start!', '¡Hasta la próxima jarana!': 'Until the next party!', '¡QUÉ VIVA!': 'VIVA!'
      });
      ACH.i18n.add('ja', {
        'MEGÁFONO': 'メガホン', 'megáfono': 'メガホン', 'megáfonos': 'メガホン', 'LLAMA A LOS MÚSICOS CRIOLLOS': 'クリオージャ楽団を呼ぶ',
        'Rojo, abollado y con pilas de la bodega. Úsalo y llegan los criollos: guitarra, cajón y voz tocan un ratito a tu lado y sus canciones tumban a los muertos de alrededor.':
          '赤くてへこんだ、売店の電池入り。使うとクリオージャ楽団がやって来る。ギター、カホン、歌がしばらくそばで演奏し、その歌がまわりの死人を倒す。',
        '¡MEGÁFONO!': 'メガホン！', '+1 megáfono': 'メガホン +1',
        '¡Un megáfono! Úsalo (mochila o 1-4) y llegan los músicos criollos a tocar contigo.': 'メガホンだ！（リュックか1-4で）使うとクリオージャの楽師たちが一緒に演奏しに来る。',
        'No te entra el megáfono: la mochila está llena, compadre.': 'メガホンが入らない。リュックがいっぱいだ。',
        'Los criollos ya están tocando, compadre. Disfruta la jarana.': '楽団はもう演奏中だ。宴を楽しめ。',
        '¡Llegaron los criollos! Tocan 12 s en su sitio: sus canciones tumban a los muertos de alrededor.': 'クリオージャ楽団が来た！その場で12秒演奏し、歌がまわりの死人を倒す。',
        '¡Jarana, compadre!': '宴だ、兄弟！', '¡Toque, maestro!': '弾いてくれ、マエストロ！', '¡Esa es la que va!': 'それだ！', '¡Con cajón y guitarra!': 'カホンとギターで！',
        '¡Que se arme la jarana!': '宴を始めよう！', '¡Hasta la próxima jarana!': 'また次の宴で！', '¡QUÉ VIVA!': 'ビバ！'
      });
    } catch (e) { /* sin traducción: queda en español */ }
  }

  /* ---------------- API y debug ---------------- */
  BR.refuerzos = {
    band: function () { return band ? { x: Math.round(band.x), y: Math.round(band.y), t: +band.t.toFixed(2), left: +(BAND.T - band.t).toFixed(2), notes: notes.length, mus: band.mus.map(function (m) { return m.k; }) } : null; },
    summon: summon, stop: function () { stopBand(false); },
    megas: function () { return megas.map(function (m) { return { x: Math.round(m.x), y: Math.round(m.y), i: m.i }; }); },
    LOOSE: LOOSE, BAND: BAND
  };
  var DB = ACH.debug = ACH.debug || {}, DBR = DB.br = DB.br || {};
  DBR.ref = {
    mega: function (n) { registerItem(); addItem('megafono', n || 1); return 'ok'; },
    band: function () { var G = ACH.G; return G ? (summon(G), BR.refuerzos.band()) : null; },
    loose: function () { var A = ACH.armas; return A && A.loose ? A.loose.map(function (L) { return L.id + '@' + Math.round(L.x) + ',' + Math.round(L.y); }) : []; }
  };
})();
