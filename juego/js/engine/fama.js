/* ACHORADO — engine/fama.js → ACH.fama (RANKING.md): el SALÓN DE LA FAMA y el nombre del jugador (afiche encima de todo).
   Se abre desde el título (fila SALÓN DE LA FAMA, partida.js) y desde la pausa (pausa.js, ítem que se agrega aquí).
   La primera PARTIDA NUEVA pide el nombre (pedirNombre). Datos: ACH.perfil (perfil.js).
   Teclado: este archivo carga ANTES que partida.js / pausa.js / el juego, así su escucha en captura va primero:
   con el afiche abierto se traga todas las teclas (las de escribir llegan al <input>, sin ir al juego).
   API: abrir(alCerrar) · pedirNombre(fn(ok)) · cambiarNombre(alCerrar) · cerrar() · abierto() */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};

  var TOP = 50;
  var F = { root: null, box: null, view: null, rows: [], sel: 0, alCerrar: null, list: null, primera: false, pide: 0 };

  function el(tag, cls, parent, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (parent) parent.appendChild(e); return e; }
  function sfx(n) { try { if (ACH.audio && ACH.audio.emit) ACH.audio.emit(n); } catch (e) { /* nada */ } }
  function t(s, v) { return ACH.t ? ACH.t(s, v) : String(s).replace(/\{(\w+)\}/g, function (x, k) { return v && v[k] != null ? v[k] : x; }); }
  function P() { return ACH.perfil; }
  function miles(n) { n = Math.floor(+n || 0); return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function sinTraducir(e) { e.setAttribute('translate', 'no'); e.setAttribute('data-no-i18n', ''); return e; }

  /* ---------------- armazón ---------------- */
  function build() {
    if (F.root) return;
    var r = F.root = el('div', 'fama', document.body);
    r.setAttribute('data-ui', ''); r.setAttribute('role', 'dialog'); r.setAttribute('aria-modal', 'true');
    F.box = el('div', 'fama-box', r);
    r.addEventListener('mousedown', function (e) { e.stopPropagation(); });
    r.addEventListener('click', function (e) { e.stopPropagation(); if (e.target === r) cerrarVista(); });
    r.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
  }
  function btn(label, fn, cls, parent) {
    var b = el('button', 'fama-btn' + (cls ? ' ' + cls : ''), parent, label);
    b.type = 'button'; b.setAttribute('data-ui', '');
    var i = F.rows.length; F.rows.push({ b: b, fn: fn });
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); focus(i); act(i); });
    b.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') focus(i); });
    return b;
  }
  function focus(i) {
    if (!F.rows.length) return;
    F.sel = (i + F.rows.length) % F.rows.length;
    F.rows.forEach(function (r, k) { r.b.classList.toggle('f', k === F.sel); });
  }
  function act(i) { var r = F.rows[i]; if (!r) return; sfx('ui.ok'); try { r.fn(); } catch (e) { try { console.warn('[fama]', e); } catch (x) { /* nada */ } } }
  function show(view) {
    build();
    F.view = view; F.rows = []; F.sel = 0; F.box.innerHTML = ''; F.list = null;
    F.root.className = 'fama on fama-' + view;
    if (view === 'nombre') renderNombre(); else renderFama();
    focus(F.sel);
  }

  /* ---------------- SALÓN DE LA FAMA ---------------- */
  function renderFama() {
    var pf = P(), b = F.box;
    el('p', 'fama-kick', b, 'SALÓN DE LA FAMA');
    // tu tarjeta
    var st = pf.stats(), pts = pf.puntos(st), card = el('div', 'fama-yo', b);
    var nm = el('div', 'fama-yo-nom', card); sinTraducir(el('b', null, nm, pf.nombre()));
    el('span', 'fama-yo-pts', nm, miles(pts) + ' ' + t('PTS'));
    var pu = el('p', 'fama-yo-puesto', card, '');
    function puesto(u) {
      if (!pf.enLinea()) pu.textContent = t('Ranking en línea: todavía no conectado. Tu puntaje se guarda en este equipo.');
      else if (u && u.puesto) pu.textContent = t('Puesto #{n} de {m}', { n: u.puesto, m: u.total });
      else pu.textContent = pf.error() ? t('Sin conexión con el ranking. Se manda solo cuando vuelva la red.') : t('Buscando tu puesto…');
    }
    puesto(pf.ultimo());
    var bd = el('ul', 'fama-desglose', card);
    [[t('NIVELES'), st.niveles + '/' + pf.MAX.niveles, st.niveles * pf.PTS.nivel],
     [t('DISTRITOS'), st.distritos + '/' + pf.MAX.distritos, st.distritos * pf.PTS.distrito],
     ['XP', miles(st.xp), st.xp * pf.PTS.xp],
     [t('ZOMBIES'), miles(st.zombies), st.zombies * pf.PTS.zombi]].forEach(function (r) {
      var li = el('li', null, bd); el('span', null, li, r[0]); el('b', null, li, r[1]); el('em', null, li, '+' + miles(r[2]));
    });
    // la lista
    var wrap = el('div', 'fama-lista', b); F.list = wrap;
    var msg = el('p', 'fama-msg', wrap, pf.enLinea() ? t('Cargando a los más achorados…') : t('Cuando se conecte el ranking en línea, aquí salen los {n} mejores de todo el Perú.', { n: TOP }));
    var botones = el('div', 'fama-row', b);
    btn('CAMBIAR NOMBRE', function () { show('nombre'); }, 'alt', botones);
    btn('◀ VOLVER', cerrar, '', botones);
    F.sel = 1;
    if (!pf.enLinea()) return;
    var pide = ++F.pide;
    pf.enviar(true).then(function (u) {
      if (pide !== F.pide || F.view !== 'fama') return null;
      puesto(u);
      return pf.top(TOP).then(function (rows) { if (pide === F.pide && F.view === 'fama') lista(wrap, msg, rows, u); });
    }).catch(function () {
      if (pide !== F.pide || F.view !== 'fama') return;
      puesto(pf.ultimo());
      msg.textContent = t('No se pudo cargar el ranking. Revisa tu conexión, causa.');
    });
  }
  function lista(wrap, msg, rows, u) {
    if (!rows.length) { msg.textContent = t('Nadie todavía. ¡Sé el primero!'); return; }
    msg.remove();
    var tb = el('ol', 'fama-tabla', wrap), yo = false;
    rows.forEach(function (r) {
      if (r.yo) yo = true;
      fila(tb, r.puesto, r.nombre, r.puntos, r.dificultad, r.yo, r);
    });
    if (!yo && u && u.puesto) {   // fuera del top: tu fila abajo, después de «…»
      el('li', 'fama-sep', tb, '⋯');
      fila(tb, u.puesto, P().nombre(), u.puntos, P().stats().dificultad, true, null);
    }
    var mine = tb.querySelector('.yo');
    if (mine && mine.scrollIntoView) { try { mine.scrollIntoView({ block: 'nearest' }); } catch (e) { /* nada */ } }
  }
  var DIFC = { papaya: 'PAPAYA', tranqui: 'TRANQUI', achorado: 'ACHORADO', bravazo: 'BRAVAZO' };
  function fila(tb, pu, nombre, pts, dif, yo, r) {
    var li = el('li', 'fama-fila' + (yo ? ' yo' : '') + (pu <= 3 ? ' podio p' + pu : ''), tb);
    el('span', 'fama-pu', li, '#' + pu);
    var n = sinTraducir(el('span', 'fama-nom', li, nombre));
    if (yo) { n.textContent = ''; sinTraducir(el('b', null, n, nombre)); el('small', 'fama-tu', n, t('TÚ')); }
    el('span', 'fama-dif', li, DIFC[dif] || '');
    el('span', 'fama-pts', li, miles(pts));
    if (r) li.title = t('{a} niveles · {b} distritos · {c} XP · {d} zombies', { a: r.niveles, b: r.distritos, c: r.xp, d: r.zombies });
  }

  /* ---------------- ¿CÓMO TE DICEN? ---------------- */
  function renderNombre() {
    var pf = P(), b = F.box;
    el('p', 'fama-kick', b, '¿CÓMO TE DICEN EN EL BARRIO?');
    el('p', 'fama-nota', b, 'Con ese nombre sales en el Salón de la Fama. No hay contraseña: este equipo es tu cuenta.');
    var inp = el('input', 'fama-input', b); sinTraducir(inp);
    inp.type = 'text'; inp.maxLength = 24; inp.value = pf.nombre(); inp.setAttribute('autocomplete', 'off'); inp.setAttribute('spellcheck', 'false');
    inp.setAttribute('aria-label', t('Tu nombre'));
    var err = el('p', 'fama-err', b, '');
    var row = el('div', 'fama-row', b);
    function listo() {
      if (!pf.setNombre(inp.value)) { err.textContent = t('Mínimo 2 letras, causa.'); sfx('ui.back'); inp.focus(); return; }
      sfx('ui.ok');
      if (F.primera) { var fn = F.alCerrar; F.primera = false; F.alCerrar = null; ocultar(); if (fn) fn(true); }
      else show('fama');
    }
    F.listo = listo;
    btn(F.primera ? '¡A LA CALLE!' : 'LISTO', listo, 'main', row);
    btn('AL AZAR', function () { inp.value = pf.apodo(); err.textContent = ''; inp.focus(); inp.select(); }, 'alt', row);
    btn('◀ VOLVER', cerrarVista, '', row);
    F.input = inp;
    try { inp.focus(); inp.select(); } catch (e) { /* nada */ }   // ya está en el DOM y visible (show pone .on antes); en el celu abre el teclado en el mismo toque
  }

  /* ---------------- abrir / cerrar ---------------- */
  function ocultar() { if (F.root) { F.root.className = 'fama'; F.box.innerHTML = ''; } F.view = null; F.rows = []; F.input = null; F.pide++; }
  function cerrar() {
    if (!F.view) return;
    var fn = F.alCerrar, primera = F.primera; F.alCerrar = null; F.primera = false;
    sfx('ui.back'); ocultar();
    if (fn) { try { fn(primera ? false : true); } catch (e) { /* nada */ } }
  }
  // ESC / VOLVER: desde el nombre (si no es la primera vez) se vuelve a la lista
  function cerrarVista() { if (F.view === 'nombre' && !F.primera && F.desdeFama) { sfx('ui.back'); show('fama'); } else cerrar(); }
  function abrir(alCerrar) { if (!P()) return false; F.alCerrar = alCerrar || null; F.primera = false; F.desdeFama = true; show('fama'); return true; }
  function cambiarNombre(alCerrar) { if (!P()) return false; F.alCerrar = alCerrar || null; F.primera = false; F.desdeFama = false; show('nombre'); return true; }
  function pedirNombre(fn) {
    if (!P() || P().elegido()) { if (fn) fn(true); return false; }
    F.alCerrar = fn || null; F.primera = true; F.desdeFama = false; show('nombre'); return true;
  }
  function abierto() { return !!F.view; }

  /* ---------------- teclado (captura, antes que el título, la pausa y el juego) ---------------- */
  function onKey(e) {
    if (!F.view) return;
    var c = e.code || e.key, typing = F.input && document.activeElement === F.input;
    e.stopImmediatePropagation();
    if (c === 'Escape') { e.preventDefault(); if (!e.repeat) cerrarVista(); return; }
    if (typing) {
      if (c === 'Enter' || c === 'NumpadEnter') { e.preventDefault(); if (!e.repeat && F.listo) F.listo(); }
      else if (c === 'ArrowDown' || c === 'Tab') { e.preventDefault(); F.input.blur(); focus(0); }
      return;   // lo demás se escribe
    }
    var used = true;
    if (c === 'ArrowLeft' || c === 'KeyA' || (c === 'Tab' && e.shiftKey)) { focus(F.sel - 1); sfx('ui.move'); }
    else if (c === 'ArrowRight' || c === 'KeyD' || c === 'Tab') { focus(F.sel + 1); sfx('ui.move'); }
    else if ((c === 'ArrowUp' || c === 'KeyW') && F.input) { F.input.focus(); }
    else if ((c === 'ArrowUp' || c === 'KeyW' || c === 'ArrowDown' || c === 'KeyS') && F.list) { F.list.scrollTop += (c === 'ArrowUp' || c === 'KeyW' ? -1 : 1) * 40; }
    else if (c === 'PageUp' || c === 'PageDown') { if (F.list) F.list.scrollTop += (c === 'PageUp' ? -1 : 1) * F.list.clientHeight * 0.9; }
    else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') { if (!e.repeat) act(F.sel); }
    else used = false;
    if (used || !/^(F\d+)$/.test(c)) e.preventDefault();
  }
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keyup', function (e) { if (F.view) e.stopImmediatePropagation(); }, true);

  /* ---------------- en la pausa ---------------- */
  function enPausa() {
    var Z = ACH.pausa;
    if (!Z || typeof Z.addItem !== 'function') return;
    Z.addItem({ id: 'fama', label: 'SALÓN DE LA FAMA', order: 57, onClick: function () { abrir(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enPausa); else setTimeout(enPausa, 0);

  ACH.fama = { abrir: abrir, cerrar: cerrar, pedirNombre: pedirNombre, cambiarNombre: cambiarNombre, abierto: abierto };
  ACH.debug = ACH.debug || {};
  ACH.debug.fama = { abrir: abrir, cerrar: cerrar, view: function () { return F.view; }, rows: function () { return F.rows.map(function (r) { return r.b.textContent; }); } };
})();
