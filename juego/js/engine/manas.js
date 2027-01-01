/* ACHORADO — js/engine/manas.js: MAÑAS, lo que te enseñan los jefes que dejaste dormir (HISTORIA.md «Mañas»).
   El que escuchas te deja su recuerdo y también su golpe. Llevas una maña a la vez (Pausa ▸ MAÑAS) y se usa con guardia + E (en el control, LB + X;
   en el celular, su botón). No gasta aliento ni sabor: descansa unos segundos, y cada golpe que das la apura. Seguir de largo no enseña nada: deja CALLO.
   Lo guarda ACH.historia (campo mana). API: ACH.manas = { LIST, sabe(id), cual(), pon(id), usa(G), lista(), open(), close(), isOpen() } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {}, PI = Math.PI;
  // jefe, nombre, qué hace, descanso (s), color, recuerdo del que sale el dibujo
  var L = [
    ['chofer', 'EMBESTIDA DE LA 52', 'Cruzas la calle como la combi: te llevas a todo el que esté en medio.', 14, '#ffb020', 'boleto'],
    ['presidenta', 'MEGÁFONO', '«¡Vecinos, orden!» Los de adelante se quedan quietos.', 16, '#ff7ab0', 'acta'],
    ['chancaca', 'ACEITE HIRVIENDO', 'Un cucharón alrededor tuyo: quema y deja lentos a los que toca.', 15, '#ffb050', 'miel'],
    ['wantan', 'FOGONAZO', 'Una llamarada corta hacia adelante. De cerca, no perdona.', 16, '#ff6a4a', 'wok'],
    ['jaranon', '¡JALEO!', 'Todos los que te oyen se ponen a bailar.', 26, '#e0b84a', 'cuerda'],
    ['caserita', 'FRUTAZO', 'Cinco frutas a los cinco más cercanos, estén donde estén.', 12, '#ff8a5a', 'yapa'],
    ['guardia', 'ALTA MÉDICA', 'Recuperas un tercio de la vida.', 45, '#7ac0e8', 'tarjeta'],
    ['tinajon', 'PANZAZO', 'Un golpe de barriga que tumba y empuja a todos los de tu alrededor.', 14, '#e07a5a', 'conchito'],
    ['general', '¡FIRMES!', 'Te cuadras: aliento lleno y pegas la mitad más fuerte por siete segundos.', 28, '#b0c080', 'relevo'],
    ['caseritamayor', 'BALANZAZO', 'Un solo golpe, pesadísimo, al que tengas delante.', 13, '#ffb0c8', 'mandil'],
    ['invicto', 'LAG', 'A los de tu alrededor se les cae la conexión: se mueven a saltitos.', 22, '#8a7aff', 'gg'],
    ['ceo', '«¡DESPEDIDO!»', 'El más cercano se va a su casa. En el acto.', 30, '#e8c24a', 'reloj']
  ].map(function (a) { return { id: a[0], name: a[1], desc: a[2], cd: a[3], col: a[4], rec: a[5] }; }), BY = {}; L.forEach(function (m) { BY[m.id] = m; });
  var R = { t: 0, fuerza: 0, chip: null, k: null, id: null };
  function tr(s) { return ACH.t ? ACH.t(s) : s; }
  function H() { return ACH.historia ? ACH.historia.data() : null; }
  function sfx(n, d) { try { ACH.audio.emit(n, d || {}); } catch (e) { /* nada */ } }
  function shake(a, t) { try { ACH.fx.shake(a, t); } catch (e) { /* nada */ } }
  function text(x, y, s, c) { try { ACH.fx.text(x, y, tr(s), c); } catch (e) { /* nada */ } }
  function sabe(id) { var d = H(); return !!(d && d.perdon[id] === 1); }
  function lista() { return L.filter(function (m) { return sabe(m.id); }); }
  function cual() { var d = H(); if (!d) return null; if (d.mana && sabe(d.mana)) return BY[d.mana]; var q = lista(); return q.length ? q[q.length - 1] : null; }   // sin escoger, la última que aprendiste
  function pon(id) { var d = H(); if (!sabe(id)) return false; d.mana = id; ACH.historia.save(); R.t = Math.min(R.t, BY[id].cd); pinta(true); return true; }

  /* ---- a quién le cae ---- */
  function vivos(G, r, f) { var p = G.player; return G.zombies.filter(function (z) { if (z.state === 'muerto' || !(z.hp > 0) || z.social || z._cita) return false; var d = Math.hypot(z.x - p.x, z.y - p.y); return d < r && (!f || f(z, d)); }).sort(function (a, b) { return Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y); }); }
  function cono(G, half) { var p = G.player, a = ACH.ent.facingAng(p); return function (z, d) { var q = Math.atan2(z.y - p.y, z.x - p.x) - a; while (q > PI) q -= 2 * PI; while (q < -PI) q += 2 * PI; return d < 16 || Math.abs(q) < half; }; }
  function jefe(z) { return !!(z.boss || z.jefe || z.dronBoss || z.presi); }
  function pega(G, z, dmg, knock, stun) {
    var p = G.player, d = Math.hypot(z.x - p.x, z.y - p.y) || 1; if (dmg > 0) { try { ACH.ent.hitZombie(G, z, (z.x - p.x) / d, (z.y - p.y) / d, { dmg: dmg, knock: knock || 0, src: 'mana', from: { x: p.x, y: p.y } }); } catch (e) { /* nada */ } }
    if (stun && z.hp > 0 && z.state !== 'muerto' && !jefe(z)) { z.tell = 0; z.state = 'golpeado'; z.stunT = Math.max(z.stunT || 0, stun); }
  }
  // los jefes que no son zombies reciben el golpe por el nivel, como cualquier guitarrazo
  function nivel(G, range, arc, dmg) { var N = ACH.nivel, p = G.player; if (!N || !N.onSwing) return 0; try { return +N.onSwing(G, { x: p.x, y: p.y, ang: ACH.ent.facingAng(p), range: range, arc: arc, dmg: dmg, knock: 10, kind: 'mana' }) || 0; } catch (e) { return 0; } }
  function burst(x, y, c, n) { try { ACH.fx.sparks(x, y, n); } catch (e) { /* nada */ } }

  var HACE = {
    chofer: function (G, p) {
      var a = ACH.ent.facingAng(p), dx = Math.cos(a), dy = Math.sin(a), ya = [], i; sfx('gb.bocina', { x: p.x, y: p.y });
      for (i = 0; i < 26; i++) { var x0 = p.x, y0 = p.y; if (ACH.world.moveCircle(p, dx * 5, dy * 5, 5) && Math.hypot(p.x - x0, p.y - y0) < 1) break; vivos(G, 24).forEach(function (z) { if (ya.indexOf(z) < 0) { ya.push(z); pega(G, z, 3, 34, 0.6); } }); }
      nivel(G, 30, 2, 3); p.mercyT = Math.max(p.mercyT || 0, 0.7); return true;
    },
    presidenta: function (G) { vivos(G, 150, cono(G, 0.7)).forEach(function (z) { pega(G, z, 0, 0, 3); }); sfx('senora.yell', { x: G.player.x, y: G.player.y }); return true; },
    chancaca: function (G) { vivos(G, 62).forEach(function (z) { pega(G, z, 2, 10, 0.3); z.habSlowT = 5; z.habSlowMul = 0.45; }); nivel(G, 50, 6.3, 2); sfx('olla.clong', { x: G.player.x, y: G.player.y }); return true; },
    wantan: function (G) { vivos(G, 88, cono(G, 0.6)).forEach(function (z) { pega(G, z, 5, 22, 0.5); }); nivel(G, 74, 1.2, 4); sfx('molotov.break', { x: G.player.x, y: G.player.y }); return true; },
    jaranon: function (G) { var q = vivos(G, 150); q.forEach(function (z) { pega(G, z, 0, 0, 4); z.baila = 4; text(z.x, z.y - 36, '♪', '#e0b84a'); }); try { ACH.compas.chord(true); } catch (e) { /* nada */ } return true; },
    caserita: function (G, p) { var q = vivos(G, 190).slice(0, 5); q.forEach(function (z) { pega(G, z, 2.5, 14, 0.4); burst(z.x, z.y - 14, '#f08a1c', 7); }); if (!q.length && !nivel(G, 150, 6.3, 3)) return false; if (q.length) nivel(G, 150, 6.3, 3); sfx('throw.generic', { x: p.x, y: p.y }); return true; },
    guardia: function (G, p) { var m = ACH.ent.CFG.hpMax; if (p.hp >= m) return false; p.hp = Math.min(m, p.hp + m / 3); sfx('loot.pickup'); return true; },
    tinajon: function (G, p) { vivos(G, 58).forEach(function (z) { pega(G, z, 2, 60, 1.6); }); nivel(G, 44, 6.3, 3); sfx('boss.slam', { x: p.x, y: p.y }); return true; },
    general: function (G, p) { p.stamina = ACH.ent.CFG.staminaMax; R.fuerza = 7; sfx('hab.nivel'); return true; },
    caseritamayor: function (G, p) { var z = vivos(G, 46, cono(G, 0.9))[0]; if (z) pega(G, z, 9, 30, 1.2); else if (!nivel(G, 36, 1.8, 6)) return false; if (z) nivel(G, 36, 1.8, 6); sfx('boss.slam', { x: p.x, y: p.y }); return true; },
    invicto: function (G) { vivos(G, 220).forEach(function (z) { z.habSlowT = 6; z.habSlowMul = 0.28; }); try { ACH.compas.slowmo(0.5, 0.35); } catch (e) { /* nada */ } sfx('ui.back'); return true; },
    ceo: function (G) { var z = vivos(G, 150, function (q) { return !jefe(q); })[0]; if (!z) return false; text(z.x, z.y - 38, '¡DESPEDIDO!', '#e8c24a'); pega(G, z, 99, 20); sfx('boss.slam', { x: z.x, y: z.y }); return true; }
  };
  function usa(G) {
    var m = cual(), p = G && G.player; if (!m || !p || p.hp <= 0) return false;
    if (R.t > 0) { sfx('ui.back'); text(p.x, p.y - 34, tr('Descansa') + ' ' + Math.ceil(R.t) + ' s', '#b8b0a4'); return true; }
    var ok = false; try { ok = HACE[m.id](G, p); } catch (e) { console.warn('[ACHORADO] maña', e); }
    if (!ok) { text(p.x, p.y - 34, m.id === 'guardia' ? 'Estás entero' : 'No hay a quién', '#b8b0a4'); return true; }
    R.t = m.cd; text(p.x, p.y - 42, m.name, m.col); shake(3, 0.2); G.hitstop = Math.max(G.hitstop || 0, 0.05); burst(p.x, p.y - 12, m.col, 12); aro(m.col); try { if (ACH.tuto) ACH.tuto.hecho('mana'); } catch (e2) { /* nada */ } pinta(); return true;
  }
  function aro(c) { var s = document.getElementById('stage'); if (!s || (ACH.opciones && ACH.opciones.get && ACH.opciones.get('calma'))) return; var d = document.createElement('div'); d.className = 'mn-aro'; d.style.setProperty('--mn', c); s.appendChild(d); setTimeout(function () { d.remove(); }, 520); }
  // cada paso (esgrima.js) y cada golpe que entra (entities.js → onHit)
  function step(dt) { if (R.t > 0) { R.t = Math.max(0, R.t - dt); if (R.t === 0) { var m = cual(), p = ACH.G.player; if (m && p) text(p.x, p.y - 40, '¡' + tr('MAÑA LISTA') + '!', m.col); sfx('ui.ok'); } } if (R.fuerza > 0) R.fuerza -= dt; var k = Math.ceil(R.t) + '|' + (cual() || {}).id; if (k !== R.k) { R.k = k; pinta(); } }
  function onHit() { if (R.t > 0) R.t = Math.max(0.05, R.t - 0.7); }
  function dmgMul() { return R.fuerza > 0 ? 1.5 : 1; }

  /* ---- el botón en pantalla ---- */
  function pinta(nuevo) {
    var m = cual(), s = document.getElementById('stage'); if (!m || !s) { if (R.chip) R.chip.classList.remove('on'); return; }
    if (!R.chip) { R.chip = document.createElement('button'); R.chip.type = 'button'; R.chip.tabIndex = -1; R.chip.className = 'mn-chip'; R.chip.setAttribute('data-ui', ''); R.chip.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); if (ACH.G && ACH.G.state === 'playing') usa(ACH.G); }); s.appendChild(R.chip); }
    if (R.id !== m.id || nuevo) { R.id = m.id; R.chip.innerHTML = '<span class="mn-i"><i></i></span><span class="mn-t"><kbd></kbd><b></b></span>'; var c = ACH.recuerdos && ACH.recuerdos.icono(m.rec, 2); if (c) R.chip.firstChild.appendChild(c); R.chip.querySelector('b').textContent = tr(m.name); R.chip.querySelector('kbd').textContent = tr('GUARDIA') + ' + E'; R.chip.style.setProperty('--mn', m.col); R.chip.setAttribute('aria-label', tr(m.name)); }
    R.chip.classList.add('on'); R.chip.classList.toggle('lista', !(R.t > 0)); R.chip.querySelector('i').style.height = Math.round(100 * R.t / m.cd) + '%';
  }

  /* ---- escoger, en la pausa ---- */
  var over = null, sel = 0;
  function open() {
    var s = document.getElementById('stage') || document.body; if (!over) { over = document.createElement('div'); over.id = 'mnOver'; over.className = 'screen dim lg-over rc-over'; over.setAttribute('data-ui', ''); ['mousedown', 'pointerdown', 'touchstart', 'click', 'wheel'].forEach(function (t) { over.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); }); s.appendChild(over); }
    lienzo(''); over.classList.add('on'); return true;
  }
  function lienzo(msg) {
    var q = cual(), n = lista().length; over.innerHTML = '<div class="poster small lg-poster rc-poster"><h2></h2><p class="pz-note"></p><div class="lg-grid rc-grid"></div><p class="pz-note rc-msg"></p><button type="button" class="pz-btn alt" tabindex="-1"></button></div>';
    over.querySelector('h2').textContent = tr('MAÑAS') + ' · ' + n + '/' + L.length; over.querySelector('.pz-note').textContent = tr('Cada jefe que dejaste dormir te enseñó su golpe. Llevas uno: guardia + E.'); over.querySelector('.rc-msg').textContent = msg; var v = over.querySelector('.pz-btn'); v.textContent = tr('◀ VOLVER'); v.addEventListener('click', close);
    var g = over.querySelector('.rc-grid'), J = ACH.jefes ? ACH.jefes.F : {}; L.forEach(function (m, i) {
      var ok = sabe(m.id), b = document.createElement('button'), de = J[m.id] ? J[m.id][0] : m.id === 'invicto' ? 'EL INVICTO' : ''; b.type = 'button'; b.tabIndex = -1; b.className = 'lg-card rc-card'; b.classList.toggle('ok', ok); b.classList.toggle('puesto', q === m); b.style.setProperty('--rc', m.col);
      if (ACH.recuerdos) b.appendChild(ACH.recuerdos.icono(m.rec, 3)); var t = document.createElement('div'); t.innerHTML = '<b></b><span></span><small></small>'; t.children[0].textContent = ok ? tr(m.name) : '???'; t.children[1].textContent = ok ? tr(m.desc) : tr('Todavía no.'); t.children[2].textContent = (ok ? tr(de) + ' · ' + m.cd + ' s' : ''); b.appendChild(t);
      if (q === m) { var e = document.createElement('em'); e.className = 'rc-on'; e.textContent = tr('PUESTO'); b.appendChild(e); } b.addEventListener('click', function (ev) { ev.preventDefault(); sel = i; escoge(); }); b.addEventListener('pointerenter', function () { foco(i); }); g.appendChild(b);
    }); foco(sel);
  }
  function foco(i) { var c = over.querySelectorAll('.rc-card'); sel = (i + c.length) % c.length; c.forEach(function (b, k) { b.classList.toggle('f', k === sel); }); }
  function escoge() { var m = L[sel]; if (pon(m.id)) { sfx('ui.ok'); lienzo(''); } else { sfx('ui.back'); lienzo(tr('Esa solo la enseña él, y solo si te quedas a escucharlo.')); } }
  function isOpen() { return !!(over && over.classList.contains('on')); }
  function close() { if (!isOpen()) return; over.classList.remove('on'); sfx('ui.back'); try { ACH.input.reset(); } catch (e) { /* nada */ } }
  window.addEventListener('keydown', function (e) {
    if (!isOpen()) return; var c = e.code || e.key; if (/^F\d+$/.test(c)) return; e.preventDefault(); e.stopImmediatePropagation(); var g = over.querySelector('.rc-grid'), k = over.querySelectorAll('.rc-card'), cols = Math.max(1, Math.round(g.clientWidth / (k[0].offsetWidth + 8))), d = { ArrowDown: cols, KeyS: cols, ArrowUp: -cols, KeyW: -cols, ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1 }[c];
    if (d) { foco(Math.max(0, Math.min(k.length - 1, sel + d))); try { k[sel].scrollIntoView({ block: 'nearest' }); } catch (x) { /* nada */ } } else if (!e.repeat && /Enter|Space/.test(c)) escoge(); else if (!e.repeat && (c === 'Escape' || c === 'Backspace')) close();
  }, true);
  (ACH.levelHooks = ACH.levelHooks || []).push(function () { R.t = 0; R.fuerza = 0; R.k = null; setTimeout(pinta, 300); });
  function listo() { if (ACH.pausa && ACH.pausa.addItem) ACH.pausa.addItem({ id: 'manas', label: 'MAÑAS', order: 56, onClick: open }); if (ACH.pausa && ACH.pausa.addControl) ACH.pausa.addControl('N + E', 'maña: el golpe que te enseñó un jefe'); pinta(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', listo); else setTimeout(listo, 0);
  ACH.manas = { LIST: L, BY: BY, R: R, sabe: sabe, lista: lista, cual: cual, pon: pon, usa: usa, step: step, onHit: onHit, dmgMul: dmgMul, open: open, close: close, isOpen: isOpen };
})();
