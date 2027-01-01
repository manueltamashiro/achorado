/* ACHORADO — js/engine/huella.js → ACH.huella: lo que tus decisiones dejan en la calle (HISTORIA.md «La huella»).
   EL SUEÑO SE CONTAGIA  por cada jefe que dejaste dormir, más gente amanece tirada en las veredas, durmiendo de verdad. No pelean y no se les puede
                         pegar: si pasas corriendo o haces bulla encima, se despiertan de mal humor. Si pasas callado, los dejaste dormir (+XP).
   LA DEUDA              al jefe que desplumaste en el barrio anterior le quedó gente. Te encuentran una vez por barrio. Al tumbarlos decides:
                         devolver la plata (la deuda queda en paz: historia.data().paz) o quedarte con ella.
   Un dormido es un zombie con state 'muerto' y duerme = true: nadie lo persigue, nadie lo apunta y el cuerpo no envejece (entities.js llama a zStep).
   API: ACH.huella = { zStep(G, z, dt), update(G, dt), DEUDA, S, acuesta(G), llega(G), dormidos(G) } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var P = { porJefe: 0.055, tope: 0.5, corre: 58, pisa: 9, bulla: 70, deudaT: [55, 95], plata: 15 };
  // el barrio al que llegas → el jefe que dejaste atrás, los suyos, y lo que te dicen al caer
  var DEUDA = {
    cerro: ['chofer', 'LOS PASAJEROS DE LA 52', '(Uno todavía aprieta su boleto. Está picado. Pagó, y nunca llegó.)'],
    miraflores: ['presidenta', 'LOS DEL COMITÉ', '(Traen la caja del comité, vacía. La habían cargado desde el cerro.)'],
    costaverde: ['chancaca', 'LAS AYUDANTES DE LA PAILA', '(Tienen las manos pegajosas de miel. Cobraban por día.)'],
    barranco: ['wantan', 'LOS MOZOS DEL CHIFA', '(Uno lleva la cuenta de la mesa cuatro en el bolsillo. Las propinas eran de ellos.)'],
    jesusmaria: ['jaranon', 'LOS DEL CORO', '(Uno mueve los labios. Todavía está haciendo la segunda voz.)'],
    sanfelipe: ['caserita', 'LAS CASERAS DE LA FERIA', '(Una trae una bolsa con mandarinas. Creo que eran para mí.)'],
    pueblolibre: ['guardia', 'LOS DE LA SALA DE ESPERA', '(Todos tienen su número en la mano. Nadie los llamó.)'],
    loreto: ['tinajon', 'LOS DE LA ÚLTIMA MESA', '(Huelen a pisco. Uno pregunta quién paga.)'],
    lince: ['general', 'LA FILA DEL GENERAL', '(Están en el suelo y siguen en fila. Del más alto al más chico.)'],
    galeon: ['caseritamayor', 'LAS AHIJADAS DE LA MADRINA', '(Una me mira la cara, buscando a alguien. Le fiaba a todo el mundo, la madrina.)'],
    sanisidro: ['invicto', 'LA BARRA DEL INVICTO', '(Uno tiene el cartel doblado: «TÚ PUEDES». Lo hizo a mano.)']
  };
  var S = { id: null, t: 0, deuda: 0, banda: null, paso: 0, zz: 0 };
  function H() { return ACH.historia ? ACH.historia.data() : null; }
  function tr(s) { return ACH.t ? ACH.t(s) : s; }
  function sfx(n, d) { try { ACH.audio.emit(n, d || {}); } catch (e) { /* nada */ } }
  function text(x, y, s, c) { try { ACH.fx.text(x, y, tr(s), c); } catch (e) { /* nada */ } }
  function toast(s) { try { ACH.hud.toast(s); } catch (e) { /* nada */ } }
  function aqui() { try { return ACH.game.hereId(); } catch (e) { return ''; } }
  function sinFin() { return !!(ACH.tocada && ACH.tocada.on && (typeof ACH.tocada.on !== 'function' || ACH.tocada.on())); }
  function dormidos(G) { return G.zombies.filter(function (z) { return z.duerme; }); }
  function sirve(z) { return z.state === 'deambular' && /^(caminante|cobrador|escolar|ciego|trabajador)$|^(jm|pl|ln|gn|si|cv|br|mira)_/.test(z.type) && (!z.loco || z.loco === 'camina') && !z.social && !z.soc && !z.boss && !z.jefe && !z.presi && !z.sling && !z._jefe && !z._enc && !z.macizo && !z.gbMancha && !z.brCuaderno && !z.brMate; }

  /* ---- los que duermen ---- */
  function acuesta(G) {
    var n = ACH.historia ? ACH.historia.perdonados() : 0, k = Math.min(P.tope, n * P.porJefe), p = G.player, q = 0; if (!(k > 0)) return 0;
    G.zombies.forEach(function (z) { if (z.hv) return; z.hv = true; if (!sirve(z) || Math.random() > k || Math.hypot(z.x - p.x, z.y - p.y) < 70) return; z.state = 'muerto'; z.duerme = z.noBlood = true; z.deadT = 1; z.stunT = 0; z.kbx = z.kby = 0; z.zz = Math.random() * 3; q++; });
    return q;
  }
  function despierta(G, z, porque) {
    z.duerme = z.noBlood = false; z.tendido = true; z.hp = z.hpMax || z.hp; text(z.x, z.y - 26, porque === 'pisa' ? '¡LO PISASTE!' : '¡LO DESPERTASTE!', '#ff8a5a'); S.paso = Math.max(0, S.paso - 1);
    if (ACH.terror && ACH.terror.rise) ACH.terror.rise(G, z); else { z.tendido = false; z.state = 'perseguir'; z.deadT = 0; z.lastX = G.player.x; z.lastY = G.player.y; }
  }
  function zStep(G, z, dt) {
    z.deadT = 1; var p = G.player, d = Math.hypot(z.x - p.x, z.y - p.y); z.moving = false; if (G.state !== 'playing' || p.hp <= 0) return;
    z.zz -= dt; if (z.zz <= 0) { z.zz = 2.6 + Math.random() * 1.6; if (d < 190) text(z.x + 5, z.y - 12, 'z z z', '#a8c8ff'); }
    if (d < 40 && !z.cerca) { z.cerca = true; if (ACH.tuto && ACH.tuto.vez) { try { ACH.tuto.vez('huella', 'Están durmiendo de verdad. Camina, no corras', ''); } catch (e) { /* nada */ } } }
    if ((p.z || 0) < 4 && d < P.pisa && p.moving && !p.agacha) { despierta(G, z, 'pisa'); return; }
    if (d < P.corre && p.running && p.moving) { z.susto = (z.susto || 0) + dt; if (z.susto > 0.45) { despierta(G, z); return; } } else z.susto = Math.max(0, (z.susto || 0) - dt * 0.5);
    for (var i = 0; i < G.noises.length; i++) { var q = G.noises[i]; if (!(q.t > 0.06) && q.r >= 85 && Math.hypot(q.x - z.x, q.y - z.y) < Math.min(P.bulla, q.r * 0.6)) { despierta(G, z); return; } }
    if (z.cerca && !z.visto && d > 95) { z.visto = true; S.paso++; text(p.x, p.y - 36, 'LO DEJASTE DORMIR', '#a8c8ff'); try { ACH.hab.addXP(3, true); } catch (e) { /* nada */ } if (G.stats) G.stats.dormidos = (G.stats.dormidos || 0) + 1; }
  }

  /* ---- los que vienen a cobrar ---- */
  function debe(id) { var D = DEUDA[id], h = H(); return D && h && h.perdon[D[0]] === -1 && !(h.paz && h.paz[D[0]]) ? D : null; }
  function enPaz(G) { return G.state === 'playing' && G.player.hp > 0 && !(ACH.dialogo && ACH.dialogo.active()) && !(ACH.jefes && ACH.jefes.on(true)) && !(ACH.encargos && ACH.encargos.S && (ACH.encargos.S.song || ACH.encargos.S.near)) && !(ACH.terror && ACH.terror.S && (ACH.terror.S.grab || ACH.terror.S.hide || ACH.terror.S.neg)); }
  function llega(G) {
    var D = debe(aqui()), p = G.player, W = ACH.world, L = [], i, n = 4; if (!D || !ACH.ent.makeZombie) return false;
    for (i = 0; i < 60 && L.length < n; i++) { var a = Math.random() * 6.283, r = 150 + Math.random() * 70, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (x < 20 || y < 20 || x > W.W - 20 || y > W.H - 20 || W.collideCircle(x, y, 9)) continue; if (W.arena && x > W.arena.x0 - 10 && x < W.arena.x1 + 10 && y > W.arena.y0 - 10 && y < W.arena.y1 + 10) continue;
      var z = ACH.ent.makeZombie(L.length ? 'caminante' : 'cobrador', x, y, { loco: 'camina', noMacizo: true }); z.hp += L.length ? 1 : 4; z.hpMax = z.hp; z.refuerzo = true; z.deuda = true; z.state = 'perseguir'; z.lastX = p.x; z.lastY = p.y; G.zombies.push(z); L.push(z); }
    if (!L.length) return false; S.banda = { D: D, L: L, t: 0 }; S.deuda = -1; toast(tr('Te siguieron') + ': ' + tr(D[1])); sfx('zombie.alert', { x: L[0].x, y: L[0].y }); text(L[0].x, L[0].y - 40, '¡ESO NO ERA TUYO!', '#ffb050'); return true;
  }
  function cobra(G) {
    var D = S.banda.D, I = ACH.inv, tiene = 0; S.banda = null; try { tiene = I.count ? I.count('sencillo') : 0; } catch (e) { tiene = 0; } var paga = Math.min(P.plata, tiene);
    var A = function (c, t) { return { quien: 'alexander', cara: c, texto: t }; };
    if (tiene < P.plata) { ACH.dialogo.play([A('triste', D[2]), A('triste', '(Quiero devolverlo. No me alcanza.)')], { id: 'huella-' + D[0] }); return; }   // sigue debiendo: volverán
    ACH.dialogo.play([A('triste', D[2]), { quien: 'titina', cara: 'habla', texto: '…gurú.' }, { quien: 'alexander', cara: 'serio', texto: '(Vinieron hasta aquí por lo que me llevé.)', elige: [
      { id: 'devuelve', t: 'Devolver lo que te llevaste', sub: 'S/ 15 menos, y un callo menos en la mano', tono: 'si', lineas: [A('habla', 'Llévenselo. Díganle que no era mío.')] },
      { id: 'queda', t: 'Quedártelo', sub: 'Ya te lo ganaste dos veces', tono: 'no', lineas: [A('serio', 'Mala suerte, causa.')] }] }],
    { id: 'huella-' + D[0], onElige: function (op) { var h = H(); if (op === 'devuelve') { try { if (paga > 0) I.take('sencillo', paga); } catch (e) { /* nada */ } h.paz[D[0]] = 1; if (ACH.recuerdos && h.callos > 0) ACH.recuerdos.callo(-1); toast(tr('La deuda quedó en paz')); try { ACH.hab.addXP(20, true); } catch (e2) { /* nada */ } sfx('ui.ok'); } else h.paz[D[0]] = -1; ACH.historia.save(); } });
  }
  function update(G, dt) {
    if (!G.player || sinFin()) return; var id = aqui(); if (S.id !== id) { S.id = id; S.t = 0; S.deuda = P.deudaT[0] + Math.random() * (P.deudaT[1] - P.deudaT[0]); S.banda = null; }
    S.t += dt; S.paso2 = (S.paso2 || 0) - dt; if (G.time > 0.3 && S.paso2 <= 0) { S.paso2 = 1; if (!(ACH.jefes && ACH.jefes.on(true))) acuesta(G); }   // también los que van llegando: a cada uno se le pregunta una sola vez
    if (S.banda) { var B = S.banda; B.t += dt; var vivos = B.L.filter(function (z) { return z.state !== 'muerto' && G.zombies.indexOf(z) >= 0; }); if (!vivos.length && enPaz(G)) { if ((B.fin = (B.fin || 0) + dt) > 0.9) cobra(G); } else if (B.t > 80 && vivos.length && G.player.hp > 0 && vivos.every(function (z) { return Math.hypot(z.x - G.player.x, z.y - G.player.y) > 420; })) S.banda = null; return; }
    if (S.deuda > 0 && enPaz(G) && debe(id)) { S.deuda -= dt; if (S.deuda <= 0 && !llega(G)) S.deuda = 8; }
  }
  /* ---- la frazada: alguien pasó antes que tú y los tapó. En 2D cubre el cuerpo; en 3D es una malla (modelos3d.js mantaMesh) ---- */
  var MANTA = [['#8a2f3c', '#d8a63a', '#2f6a70'], ['#2f4f7a', '#d8d0b8', '#a8443a'], ['#5a3f6a', '#e08a3a', '#3f7a5a']];
  function pinta(g, G, cx, cy) {
    if (ACH.iso3d && ACH.iso3d.on && ACH.iso3d.on() && ACH.modelos3d) return;   // en 3D la frazada es una malla (modelos3d.js)
    for (var i = 0; i < G.zombies.length; i++) { var z = G.zombies[i]; if (!z.duerme) continue; var c = MANTA[Math.abs(Math.round(z.x * 7 + z.y)) % 3], s = z.flip ? -1 : 1, b = Math.sin((G.clock || 0) * 1.5 + z.x) > 0 ? 1 : 0, x = Math.round(z.x - cx) + (s > 0 ? -3 : -15), y = Math.round(z.y - cy) - 7 - b, h = 11 + b;
      g.fillStyle = 'rgba(12,8,16,0.55)'; g.fillRect(x - 1, y - 1, 20, h + 2); g.fillStyle = c[0]; g.fillRect(x, y, 18, h); g.fillStyle = c[1]; g.fillRect(x + 3, y, 2, h); g.fillRect(x + 13, y, 2, h); g.fillStyle = c[2]; g.fillRect(x + 7, y, 4, h); g.fillStyle = c[1]; for (var k = 1; k < h; k += 3) g.fillRect(x + 8, y + k, 2, 1); g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(x, y, 18, 1); }
  }
  (function () { var DH = ACH.drawHooks = ACH.drawHooks || { ground: [], ysort: [], air: [], screen: [] }; if (!Array.isArray(DH.ground)) DH.ground = []; DH.ground.push(pinta); })();
  (ACH.levelHooks = ACH.levelHooks || []).push(function () { S.id = null; });
  ACH.huella = { P: P, S: S, DEUDA: DEUDA, zStep: zStep, update: update, acuesta: acuesta, despierta: despierta, dormidos: dormidos, llega: llega, debe: debe };
})();
