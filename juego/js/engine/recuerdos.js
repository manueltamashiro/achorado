/* ACHORADO — js/engine/recuerdos.js → ACH.recuerdos (HISTORIA.md): lo que te dejan los que escuchaste.
   Cada jefe al que te quedas a tocarle una y cada vecino al que le cumples un encargo te deja un RECUERDO: una cosa chica que se lleva puesta
   y cambia cómo peleas. Caben 3 a la vez (4 al terminar la historia). Lo contrario, seguir de largo y llevarte la plata, deja un CALLO:
   +4 % de fuerza cada uno, para siempre, sin ocupar sitio.
   API: dar(id, {quiet}) · tiene(id) · puesto(id) · poner(id) · quitar(id) · callo(n) · mod(k) · hurt(G, dmg) · onKill(G) · yapa() · open(done) · LIST
   Lo guarda ACH.historia (achorado.historia.v1: rec, eq, callos). Efectos: los números de ACH.ent.CFG se recalculan en aplicar(); vida, aliento y
   fuerza pasan por ACH.hab.applyStats, que los suma a los suyos. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {}, CALLO = 0.04;
  // [id, nombre, de quién, qué hace, efectos, color, dibujo 12×12]
  var L = [
    ['boleto', 'EL ÚLTIMO BOLETO', 'El Chofer de la 52', 'Corres 12 % más rápido.', { run: 0.12 }, '#e0b040', ['............', '.##########.', '.#oooooooo#.', '.#o##o##oo#.', '.#oooooooo#.', '.#o####ooo#.', '.#oooooooo#.', '.#o#o##o#o#.', '.#oooooooo#.', '.##########.', '............', '............']],
    ['acta', 'LIBRO DE ACTAS', 'La Presidenta del Comité', 'Ganas 20 % más experiencia.', { xp: 0.2 }, '#4f8a3a', ['............', '..########..', '..#oooooo#..', '..#o####o#..', '..#oooooo#..', '..#o###oo#..', '..#oooooo#..', '..#o####o#..', '..#oooooo#..', '..########..', '............', '............']],
    ['miel', 'MIEL DE CHANCACA', 'Doña Chancaca', 'Dormir a un zombie te cura 2 de vida.', { cura: 2 }, '#b8742e', ['............', '...######...', '...#oooo#...', '..########..', '..#oooooo#..', '..#o#oooo#..', '..#oooooo#..', '..#oooooo#..', '..#oooo#o#..', '...######...', '............', '............']],
    ['wok', 'ALIENTO DE WOK', 'El Maestro Wantán', 'Tus golpes empujan 30 % más.', { knock: 0.3 }, '#d0603a', ['............', '....o..o....', '...o..o.....', '....o..o....', '............', '##########..', '#oooooooo###', '.#oooooo#...', '..#oooo#....', '...####.....', '............', '............']],
    ['cuerda', 'CUERDA DE ORO', 'Don Jaranón', 'Cada golpe carga 60 % más sabor.', { sabor: 0.6 }, '#ffd75a', ['.........##.', '........#oo#', '.......o##..', '......o.....', '.....o......', '....o.......', '...o........', '..o.........', '.##.........', '#oo#........', '.##.........', '............']],
    ['yapa', 'LA YAPA', 'Doña Caserita', 'Uno de cada cuatro zombies suelta el doble.', { yapa: 0.25 }, '#e0783a', ['............', '.....#......', '....##......', '...####.....', '..#oooo#....', '.#oooooo#...', '.#o#oooo#...', '.#oooooo#...', '..#oooo#....', '...####.....', '............', '............']],
    ['tarjeta', 'TARJETA DE GUARDIA', 'El Dr. Guardia', 'Recibes 12 % menos daño.', { hurt: -0.12 }, '#8ac0d0', ['............', '.##########.', '.#oooooooo#.', '.#oo##oooo#.', '.#o####o#o#.', '.#oo##oooo#.', '.#oooo##oo#.', '.#oooooooo#.', '.##########.', '............', '............', '............']],
    ['conchito', 'EL CONCHITO', 'El Compadre Tinajón', 'Golpear te cansa 30 % menos.', { cost: -0.3 }, '#c9b46a', ['....####....', '....#..#....', '....#..#....', '...##..##...', '..#......#..', '..#......#..', '..#......#..', '..#oooooo#..', '..#oooooo#..', '..########..', '............', '............']],
    ['relevo', 'ORDEN DE RELEVO', 'El General Reducto', 'Con poca vida, recibes 30 % menos daño.', { hurtLow: -0.3 }, '#6a7a44', ['............', '..########..', '..#oooooo#..', '..#o#oo#o#..', '..#oo##oo#..', '..#oo##oo#..', '..#o#oo#o#..', '..#oooooo#..', '..########..', '....#..#....', '...#....#...', '............']],
    ['mandil', 'EL MANDIL AZUL', 'La Caserita Mayor', 'Después de un golpe, nadie te toca por más tiempo.', { mercy: 0.5 }, '#5a8ab8', ['............', '...#....#...', '...#....#...', '...######...', '...#oooo#...', '..########..', '..#oooooo#..', '..#o##o#o#..', '..#oooooo#..', '..#oooooo#..', '..########..', '............']],
    ['gg', 'PARTIDA GUARDADA', 'El Invicto', 'El contragolpe pega el doble, no la mitad más.', { counter: 0.5 }, '#8a5ad8', ['............', '.##########.', '.#oo#..#oo#.', '.#oo#..#oo#.', '.#oo####oo#.', '.#oooooooo#.', '.#o######o#.', '.#o#....#o#.', '.#o#....#o#.', '.##########.', '............', '............']],
    ['reloj', 'EL RELOJ PARADO', 'Maximiliano Lucro', 'Las mordidas se ven venir con más tiempo.', { tell: 0.12 }, '#c8ccd4', ['....####....', '....#..#....', '..########..', '.#oooooooo#.', '.#ooo#oooo#.', '.#ooo#oooo#.', '.#ooo###oo#.', '.#oooooooo#.', '..########..', '....#..#....', '....####....', '............']],
    // los encargos (encargos.js)
    ['puaJulia', 'PÚA DE CARNE', 'Don Óscar, el de las guitarras', 'Golpear hace menos ruido.', { noise: -0.35 }, '#e8dcc0', ['............', '.##########.', '.#oooooooo#.', '.#oooooooo#.', '..#oooooo#..', '..#oooooo#..', '...#oooo#...', '...#oooo#...', '....#oo#....', '.....##.....', '............', '............']],
    ['trenza', 'CINTA ROJA', 'Yesenia, la hija de Caserita', 'Tienes 15 más de vida.', { hp: 15 }, '#c0303a', ['............', '..##....##..', '.#oo#..#oo#.', '.#ooo##ooo#.', '..#oooooo#..', '...#o##o#...', '..#oo..oo#..', '..#o#..#o#..', '.#o#....#o#.', '.##......##.', '............', '............']],
    ['silbato', 'SILBATO DE PORTERO', 'Don Wilfredo, de la Torre 4', 'Titina vuelve a estar lista más rápido.', { qcd: -0.3 }, '#d8d8c0', ['............', '............', '..########..', '.#oooooooo##', '.#oo##oooo##', '.#o#..#oo#..', '.#o#..#oo#..', '.#oo##ooo#..', '..#oooo##...', '...####.....', '............', '............']],
    ['copita', 'COPITA DE PLATA', 'Doña Irma', 'Recuperas el aliento 35 % más rápido.', { regen: 0.35 }, '#b8c0cc', ['............', '..########..', '..#oooooo#..', '..#oooooo#..', '...#oooo#...', '....#oo#....', '.....##.....', '.....##.....', '.....##.....', '...######...', '............', '............']],
    ['trompo', 'EL TROMPO', 'Beto y su abuela', 'Tienes 20 más de aliento.', { sta: 20 }, '#d86a9a', ['.....##.....', '.....##.....', '...######...', '..#oooooo#..', '.#o######o#.', '.#oooooooo#.', '..#o####o#..', '...#oooo#...', '....#oo#....', '.....##.....', '.....##.....', '............']],
    ['anzuelo', 'ANZUELO DE OLAYA', 'Don Marcial, el del bote', 'Golpeas 10 % más lejos.', { range: 0.1 }, '#9ab0b8', ['............', '.....##.....', '....#..#....', '.....##.....', '.....##.....', '.....##.....', '..#..##.....', '.##..##.....', '.##..##.....', '..####......', '............', '............']],
    ['hoja', 'HOJA DE OLIVO', 'Gloria, del turno noche', 'Te curas solo, de a poquitos, fuera de la pelea.', { calma: 0.6 }, '#7a9a5a', ['............', '.........##.', '.......##o#.', '.....##oo#..', '....#ooo#...', '...#ooo#....', '..#ooo#.....', '..#oo#......', '..###.......', '.#..........', '#...........', '............']],
['lucecita', 'LUCECITA DE ZAPATILLA', 'Nico', 'Corres 6 % más rápido y tienes 10 más de aliento.', { run: 0.06, sta: 10 }, '#f04a5a', ['............', '............', '.....##.....', '....#oo#....', '...#o##o#...', '..#o#oo#o#..', '..#o#oo#o#..', '...#o##o#...', '....#oo#....', '.....##.....', '............', '............']],
    ['fusible', 'FUSIBLE QUEMADO', 'Tania, la de la radio', 'Cada golpe carga 30 % más sabor, y haces 15 % menos ruido.', { sabor: 0.3, noise: -0.15 }, '#8ad0d8', ['............', '............', '............', '.##......##.', '.#o######o#.', '.#o#oooo#o#.', '.#o#o##o#o#.', '.#o######o#.', '.##......##.', '............', '............', '............']],
    ['fotocheck', 'EL FOTOCHECK', 'Mamá', 'Una vez por barrio, un golpe mortal te deja en pie.', { milagro: 1 }, '#ffb0c0', ['.....##.....', '.....##.....', '..########..', '..#oooooo#..', '..#o####o#..', '..#o#..#o#..', '..#o####o#..', '..#oooooo#..', '..#o#o#oo#..', '..########..', '............', '............']]
  ].map(function (a) { return { id: a[0], name: a[1], de: a[2], desc: a[3], ef: a[4], col: a[5], art: a[6] }; });
  var BY = {}; L.forEach(function (r) { BY[r.id] = r; });
  function H() { return ACH.historia && ACH.historia.data ? ACH.historia.data() : (H.d = H.d || { rec: {}, eq: [], callos: 0, fin: 0 }); }
  function save() { if (ACH.historia && ACH.historia.save) ACH.historia.save(); }
  function sfx(n) { try { if (ACH.audio && ACH.audio.emit) ACH.audio.emit(n); } catch (e) { /* nada */ } }
  function max() { return H().fin ? 4 : 3; }
  function tiene(id) { return !!H().rec[id]; }
  function puesto(id) { return H().eq.indexOf(id) >= 0; }
  function mod(k) { var n = 0; H().eq.forEach(function (id) { var r = BY[id]; if (r && r.ef[k]) n += r.ef[k]; }); return n; }
  function fuerza() { return 1 + CALLO * (H().callos | 0); }

  /* ---- los números del combate ---- */
  var B = null;
  function aplicar() {
    var C = ACH.ent && ACH.ent.CFG; if (!C) return;
    if (!B) B = { run: C.run, atkKnock: C.atkKnock, atkCost: C.atkCost, atkNoise: C.atkNoise, staminaRegen: C.staminaRegen, mercyT: C.mercyT, counterMul: C.counterMul, zTell: C.zTell, qCD: C.qCD, atkRange: C.atkRange };
    C.run = B.run * (1 + mod('run')); C.atkKnock = B.atkKnock * (1 + mod('knock')); C.atkCost = B.atkCost * (1 + mod('cost')); C.atkNoise = B.atkNoise * (1 + mod('noise'));
    C.staminaRegen = B.staminaRegen * (1 + mod('regen')); C.mercyT = B.mercyT + mod('mercy'); C.counterMul = B.counterMul + mod('counter'); C.zTell = B.zTell + mod('tell'); C.qCD = B.qCD * (1 + mod('qcd')); C.atkRange = B.atkRange * (1 + mod('range'));
    try { if (ACH.hab && ACH.hab.applyStats) ACH.hab.applyStats(); } catch (e) { /* nada */ }
  }
  function hurt(G, dmg) {
    var p = G.player, C = ACH.ent.CFG, k = 1 + mod('hurt'); if (p.hp < C.hpMax * 0.3) k += mod('hurtLow'); dmg *= Math.max(0.3, k); S.calm = 0;
    if (mod('milagro') && dmg >= p.hp && p.hp > 0 && S.milagro !== nivel()) { S.milagro = nivel(); if (ACH.fx && ACH.fx.text) ACH.fx.text(p.x, p.y - 34, '¡LEVÁNTATE, HIJO!', '#ffb0c0'); sfx('hab.nivel'); p.mercyT = 2; return Math.max(0, p.hp - 1); }
    return dmg;
  }
  var S = { milagro: null, calm: 0 };
  function nivel() { try { return ACH.game && ACH.game.hereId ? ACH.game.hereId() : 'x'; } catch (e) { return 'x'; } }
  function onKill(G) { var c = mod('cura'), p = G.player; if (c && p.hp > 0) p.hp = Math.min(ACH.ent.CFG.hpMax, p.hp + c); }
  function yapa() { var y = mod('yapa'); return y > 0 && Math.random() < y; }
  (ACH.levelHooks = ACH.levelHooks || []).push(function () { S.milagro = null; S.calm = 0; });
  // la hoja de olivo: a los 6 s sin que te peguen, vuelve la vida de a pocos hasta la mitad
  setInterval(function () { var G = ACH.G, h = mod('calma'); if (!h || !G || G.state !== 'playing' || !G.player) return; S.calm += 0.5; var p = G.player, m = ACH.ent.CFG.hpMax; if (S.calm > 6 && p.hp > 0 && p.hp < m * 0.6) p.hp = Math.min(m * 0.6, p.hp + h * 0.5); }, 500);

  /* ---- ganar, ponerse, quitarse ---- */
  var cola = [], viendo = null;
  function dar(id, o) {
    var r = BY[id], d = H(); if (!r || d.rec[id]) return false; d.rec[id] = Date.now(); var auto = d.eq.length < max(); if (auto) d.eq.push(id); save(); aplicar();
    if (ACH.objetivo && ACH.objetivo.diario) ACH.objetivo.diario('rec-' + id, 'Recuerdo: ' + r.name, r.desc, { quiet: true });
    if (!(o && o.quiet)) { cola.push([r, auto]); bomba(); } return true;
  }
  function callo(n) { var d = H(); d.callos = (d.callos | 0) + (n || 1); save(); aplicar(); return d.callos; }
  function poner(id) { var d = H(); if (!d.rec[id] || puesto(id)) return false; if (d.eq.length >= max()) return 'lleno'; d.eq.push(id); save(); aplicar(); return true; }
  function quitar(id) { var d = H(), i = d.eq.indexOf(id); if (i < 0) return false; d.eq.splice(i, 1); save(); aplicar(); return true; }
  function el(t, c, p, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; if (p) p.appendChild(e); return e; }
  function icono(r, k) {
    var c = el('canvas', 'rc-ico'); c.width = c.height = 12 * k; var g = c.getContext('2d'), y, x; for (y = 0; y < 12; y++) for (x = 0; x < 12; x++) { var q = r.art[y].charAt(x); if (q === '.') continue; g.fillStyle = q === '#' ? '#1a1218' : r.col; g.fillRect(x * k, y * k, k, k); if (q === 'o' && y > 0 && r.art[y - 1].charAt(x) === '#') { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x * k, y * k, k, k); } } return c;
  }
  function ocupado() { var G = ACH.G; return !!((ACH.dialogo && ACH.dialogo.active()) || (ACH.despedida && ACH.despedida.isOn && ACH.despedida.isOn()) || (G && G.state !== 'playing' && G.state !== 'won')); }
  function bomba(n) {
    if (viendo || !cola.length) return; if (ocupado() && (n || 0) < 240) { clearTimeout(bomba.t); bomba.t = setTimeout(function () { bomba((n || 0) + 1); }, 250); return; }
    var a = cola.shift(), r = a[0], d = el('div', 'rc-toast', document.getElementById('stage') || document.body); viendo = d; d.setAttribute('role', 'status'); d.style.setProperty('--rc', r.col); d.appendChild(icono(r, 4));
    var t = el('div', '', d); el('small', '', t, a[1] ? 'RECUERDO · YA LO LLEVAS PUESTO' : 'RECUERDO · PÓNTELO EN LA PAUSA'); el('b', '', t, r.name); el('span', '', t, r.desc); sfx('loot.rare');
    setTimeout(function () { d.classList.add('on'); }, 30); setTimeout(function () { d.classList.remove('on'); }, 5200); setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); viendo = null; bomba(); }, 5600);
  }

  /* ---- la caja de recuerdos (Pausa ▸ RECUERDOS) ---- */
  var over = null, cb = null, sel = 0, cards = [];
  function open(done) {
    cb = done || null; if (!over) { over = el('div', 'screen dim lg-over rc-over', document.getElementById('stage') || document.body); over.id = 'rcOver'; over.setAttribute('data-ui', ''); ['mousedown', 'pointerdown', 'touchstart', 'click', 'wheel'].forEach(function (t) { over.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); }); }
    pinta(); over.classList.add('on'); return true;
  }
  function pinta(msg) {
    var d = H(), g0 = over.querySelector('.rc-grid'), sc = g0 ? g0.scrollTop : 0; over.innerHTML = ''; cards = []; var p = el('div', 'poster small lg-poster rc-poster', over); el('h2', '', p, 'RECUERDOS');
    el('p', 'pz-note', p, 'Lo que te dejaron los que escuchaste. Te caben pocos: escoge con qué vas a pelear.');
    var top = el('div', 'rc-top', p), i; for (i = 0; i < max(); i++) { var r0 = BY[d.eq[i]], s = el('div', 'rc-slot' + (r0 ? ' on' : ''), top); if (r0) { s.style.setProperty('--rc', r0.col); s.appendChild(icono(r0, 3)); el('b', '', s, r0.name); } else el('b', '', s, 'VACÍO'); }
    var c = el('div', 'rc-callos', top); el('b', '', c, 'CALLOS'); el('span', '', c, String(d.callos | 0)); el('small', '', c, d.callos ? '+' + Math.round(CALLO * 100 * d.callos) + ' %' : '—');
    var g = el('div', 'lg-grid rc-grid', p); L.forEach(function (r, k) {
      var ok = tiene(r.id), on = puesto(r.id), b = el('button', 'lg-card rc-card', g); b.classList.toggle('ok', ok); b.classList.toggle('puesto', on); b.type = 'button'; b.tabIndex = -1; b.style.setProperty('--rc', r.col); b.appendChild(icono(r, 3));
      var t = el('div', '', b); el('b', '', t, ok ? r.name : '???'); el('span', '', t, ok ? r.desc : 'Todavía no.'); el('small', '', t, ok ? r.de : ''); if (on) el('em', 'rc-on', b, 'PUESTO');
      b.addEventListener('pointerenter', function () { foco(k); }); b.addEventListener('click', function (e) { e.preventDefault(); foco(k); cambia(k); }); cards.push(b);
    });
    el('p', 'pz-note rc-msg', p, msg || ''); var v = el('button', 'pz-btn alt', p, '◀ VOLVER'); v.type = 'button'; v.tabIndex = -1; v.addEventListener('click', function (e) { e.preventDefault(); close(); }); g.scrollTop = sc; foco(sel);
  }
  function foco(k) { sel = (k + cards.length) % cards.length; cards.forEach(function (c, i) { c.classList.toggle('f', i === sel); }); }
  function cambia(k) { var r = L[k]; if (!tiene(r.id)) { sfx('ui.back'); pinta('Ese todavía no te lo han dado, causa.'); return; } if (puesto(r.id)) { quitar(r.id); sfx('ui.back'); pinta(); return; } var x = poner(r.id); sfx(x === true ? 'ui.ok' : 'ui.back'); pinta(x === 'lleno' ? 'No caben más: quítate uno primero.' : ''); }
  function close() { if (!isOpen()) return false; over.classList.remove('on'); sfx('ui.back'); try { ACH.input.reset(); } catch (e) { /* nada */ } var f = cb; cb = null; if (f) f(); return true; }
  function isOpen() { return !!(over && over.classList.contains('on')); }
  window.addEventListener('keydown', function (e) {
    if (!isOpen()) return; var c = e.code || e.key; if (/^F\d+$/.test(c)) return; e.preventDefault(); e.stopImmediatePropagation();
    var g = over.querySelector('.rc-grid'), cols = Math.max(1, Math.round(g.clientWidth / (cards[0].offsetWidth + 8))), d = { ArrowDown: cols, KeyS: cols, ArrowUp: -cols, KeyW: -cols, ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1 }[c];
    if (d) { foco(Math.max(0, Math.min(cards.length - 1, sel + d))); try { cards[sel].scrollIntoView({ block: 'nearest' }); } catch (x) { /* nada */ } } else if (!e.repeat && (c === 'Enter' || c === 'NumpadEnter' || c === 'Space')) cambia(sel); else if (!e.repeat && (c === 'Escape' || c === 'Backspace')) close();
  }, true);
  function hook() { aplicar(); if (ACH.pausa && ACH.pausa.addItem) ACH.pausa.addItem({ id: 'recuerdos', label: 'RECUERDOS', order: 57, onClick: function () { open(); } }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook); else setTimeout(hook, 0);
  ACH.recuerdos = { LIST: L, BY: BY, dar: dar, tiene: tiene, puesto: puesto, poner: poner, quitar: quitar, callo: callo, fuerza: fuerza, mod: mod, aplicar: aplicar, hurt: hurt, onKill: onKill, yapa: yapa, open: open, close: close, isOpen: isOpen, icono: function (id, k) { return icono(BY[id], k || 3); }, max: max, count: function () { return Object.keys(H().rec).length; } };
})();
