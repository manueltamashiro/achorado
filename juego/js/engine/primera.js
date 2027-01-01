/* ACHORADO — js/engine/primera.js → ACH.primera: VISTA EN PRIMERA PERSONA (todos los niveles de calles). Contrato: PRIMERA-PERSONA.md
 *
 * SOLO PRESENTACIÓN Y CONTROL DE CÁMARA. La simulación es la de siempre (mismas posiciones, colisiones, zombis, golpes):
 * esto la dibuja desde los ojos de Alexander con un raycaster por software de profundidad por píxel, hecho con el MISMO arte:
 *   · piso     = el suelo horneado de render.js (tiles, pintura vial, calcomanías, sombras horneadas) con mipmaps
 *                + una capa dinámica a ras de suelo (cadáveres, charcos, vidrio, sombras de contacto) que se rehace cada pocos cuadros;
 *   · paredes  = la fachada horneada de cada lote (la misma de la vista de arriba; las de la manzana sur se hornean con
 *                ACH.sprites.buildLot como si dieran a la avenida), con sus toldos y letreros, ventanas encendidas de noche;
 *   · vehículos (combis, ticos, mototaxis, tráileres, contenedores, la tarima) = cajas con su sprite de costado;
 *   · todo lo demás (zombis, postes, árboles, vendedores, perros, gatos, objetos sueltos, botín) = sprites de cara a la cámara,
 *     con el arte HD cuando están cerca;
 *   · luz = el mismo mapa de luz de render.js (ambiente del día y de la noche, postes de sodio, alarmas, fuego, linterna)
 *     horneado en coordenadas de mundo; niebla de distancia «panza de burro»; cielo con el cerro al este y el puerto al oeste.
 * Control: W/S adelante-atrás, A/D de costado, ←/→ (o el mouse, con el puntero capturado) para girar, ↑/↓ también avanzan.
 *   Clic izquierdo = guitarrazo (además de ESPACIO), clic derecho = guardia (mantener; esgrima.js), R = resortera / molotov (mantener para tensar, soltar para tirar),
 *   clic del medio (o Y) = quite
 *   apuntando a la mira. J alterna la vista. En el celu: el joystick avanza con el eje vertical y gira con el horizontal.
 * Se activa con J, con Pausa ▸ Opciones ▸ VISTA, o con ?vista=1p en la URL (?vista=0 la apaga). Se guarda en
 * localStorage['achorado.vista.v1'] ('1p' | 'arriba'). En el Cerro y en las otras páginas no hace nada (vista de arriba).
 * API: ACH.primera = { on(), active(), set(b), toggle(), step(G, dt), render(ctx, G), P, stats() } · ACH.debug.primera(...)
 */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var KEY = 'achorado.vista.v1';
  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* memoria */ } }
  function mk(w, h, rf) {
    var c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0);
    if (rf) { try { c.getContext('2d', { willReadFrequently: true }); } catch (e) { /* nada */ } }
    return c;
  }
  function warnOnce(k, e) { if (!warnOnce[k]) { warnOnce[k] = 1; try { console.warn('[ACHORADO] primera: ' + k, e); } catch (x) { /* nada */ } } }

  /* ---------------- Parámetros (en vivo: ACH.primera.P.x = …) ---------------- */
  var P = {
    vfov: 62,            // campo de visión vertical (grados); el horizontal sale de la proporción de la ventana
    back: 6,             // la cámara va estos px detrás de los pies (si hay sitio): los zombis a la mano no tapan toda la pantalla
    eye: 23,             // altura de los ojos (px de mundo; Alexander mide 28)
    maxDist: 820,        // hasta dónde llega el rayo (px de mundo)
    fogNear: 60, fogFar: 640, fogMax: 0.94,
    expo: 1.22,          // exposición sobre el mapa de luz (la vista de arriba tiene además neblina que aclara)
    sens: 0.0024,        // rad por px de mouse
    sensY: 0.5,          // px de horizonte por px de mouse
    pitchMax: 70,        // px lógicos que el horizonte sube o baja
    turn: 2.5,           // rad/s con ←/→
    turnTouch: 2.6,      // rad/s con el joystick a fondo
    bob: 1.1,            // vaivén al caminar (px)
    aimMin: 24, aimMax: 200,   // alcance del punto apuntado (resortera, tiros, linterna) según cuánto mires hacia abajo
    q: 0,                // resolución del raycaster en múltiplos de la vista lógica (0 = automática: arranca en 2,25 — 50 % más que 1,5 —
                         //   y se mueve entre QSTEPS según el costo del cuadro, sin pasar de los píxeles reales de la pantalla;
                         //   en táctil arranca en 1,5 y no pasa de 2)
    qStart: 2.25, qStartTouch: 1.5, qMaxTouch: 2,
    costHi: 13, costLo: 6,     // ms: baja / sube un paso la resolución automática
    halfAt: 4,           // lo muy cercano (cada texel ≥ halfAt px del raycaster: piso, paredes, sprites) se calcula en bloques de 2×2:
                         //   ya no tiene más detalle que dar, y así la resolución alta cuesta casi lo mismo que la de antes. 0 = apagado
    uiFont: '12px "Pixelify Sans", "DotGothic16", "Silkscreen", monospace',   // avisos y textos de golpe (la letra del HUD; el tamaño se cambia en uiFont())
    ovEvery: 3,          // cada cuántos cuadros se rehace la capa dinámica del piso
    lightEvery: 2,       // cada cuántos cuadros se rehace el mapa de luz
    minimap: false,   // el mapita es el de rumbo.js
    crosshair: true, viewmodel: true,
    smooth: 1.6,         // de cerca (cada texel > 2 px de pantalla) se filtra entre texels: 1 = suave, 3+ = casi el píxel duro, 0 = sin filtro
    smoothAt: 3,         // desde cuántos px del raycaster por texel entra el filtro en piso y paredes (más cerca, los bloques ya se notan)
    smoothSpr: 1.0, smoothSprAt: 1.8   // ídem para personajes, props y vehículos (más suave: siluetas redondas de cerca)
  };
  var DEG = Math.PI / 180, TAU = Math.PI * 2;

  /* ---------------- Estado ---------------- */
  var S = {
    on: false, yaw: 0, pitch: 0, mdx: 0, mdy: 0, locked: false, wantLock: false, lastStep: 0,
    q: 2.25, qAuto: true, costAvg: 0, costN: 0, settle: 90, frame: 0, ms: 0, deadT: 0, hurtT: 0, lastHp: -1,
    swing: 0, kick: 0, bobT: 0, built: null, pf: null
  };
  (function initOn() {
    var m = /[?&]vista=([a-z0-9]+)/i.exec(location.search || '');
    if (m) { S.on = /^(1p|1|fp|primera|3p|tp|tercera)$/i.test(m[1]); S.tp = /^(3p|tp|tercera)$/i.test(m[1]); }
    else { var k = lsGet(KEY); S.on = k === '1p' || k === '3p'; S.tp = k === '3p'; S.pick = k === null; }   // nunca escogió vista: install() decide (AGRESTE.md)
  })();

  function G0() { return ACH.G || null; }
  // todos los niveles con mundo de calles (la Gambetta, el Cerro, Miraflores, la Costa Verde, Barranco, Jesús María, San Felipe, Pueblo Libre,
  // Loreto): la misma forma de ACH.world (LOTS, grid, isSolidTile). La Vía Expresa (otro motor) y la cima (cine) no la tienen.
  function levelOk() { var W = ACH.world; return !!(W && W.LOTS && W.grid && W.isSolidTile && W.T && ACH.render && ACH.render.fp); }
  // la vista 3D isométrica (iso3d.js, ISO3D.md) y esta no van juntas: si la 3D está prendida, manda ella
  function isoOn() { try { return !!(ACH.iso3d && ACH.iso3d.on && ACH.iso3d.on()); } catch (e) { return false; } }
  function active() { return S.on && levelOk() && !isoOn(); }
  function dlgOn() { try { return !!(ACH.dialogo && ACH.dialogo.active && ACH.dialogo.active()); } catch (e) { return false; } }
  // ventanas con mouse: mochila / tienda / recetario (inv.isOpen), árbol de melodías, mesa de trabajo → el mouse se suelta
  function invOpen() {
    try {
      if (ACH.inv && ACH.inv.isOpen && ACH.inv.isOpen()) return true;
      if (ACH.hab && ACH.hab.treeOpen && ACH.hab.treeOpen()) return true;
      if (ACH.equipo && ACH.equipo.benchOpen && ACH.equipo.benchOpen()) return true;
    } catch (e) { /* nada */ }
    return false;
  }
  function canLook() { var G = G0(); return !!(G && (G.state === 'playing' || G.state === 'intro') && !invOpen()); }
  function hud(msg) { try { if (ACH.hud && ACH.hud.toast) ACH.hud.toast(msg); } catch (e) { /* nada */ } }

  // tercera persona (agreste.js tercera()): la primera persona realista con la cámara detrás del hombro. Solo con la vista realista
  function tpOk() { return !!(ACH.agreste && ACH.agreste.on()); }
  function tp() { return !!(S.tp && S.on && tpOk()); }
  function tercera(b) {
    b = !!b; if (!active()) { S.tp = b; S.tpSuave = false; set(true, true); if (!tpOk()) S.tp = false; } else { if (b && !tpOk()) return false; S.tp = b; }
    lsSet(KEY, S.tp ? '3p' : '1p'); hud(S.tp ? 'TERCERA PERSONA · J: volver a sus ojos' : 'PRIMERA PERSONA · J: verlo desde atrás'); return S.tp;
  }
  function set(b, quiet) {
    b = !!b;
    if (b) { try { if (ACH.iso3d && ACH.iso3d.want && ACH.iso3d.want()) ACH.iso3d.set(false); } catch (e) { /* nada */ } }
    var was = active();
    S.on = b; S.def = false; lsSet(KEY, b ? (S.tp ? '3p' : '1p') : 'arriba'); if (b && ACH.agreste) ACH.agreste.retry();
    var G = G0(), p = G && G.player;
    if (b && p) S.yaw = yawFromDir(p.dir);
    if (!b && p) { delete p.fpYaw; }
    if (!b) releaseLock();
    syncPostfx();
    document.body && document.body.classList.toggle('vista-1p', active());
    if (quiet) { syncHint(); return S.on; }
    if (active() !== was) {
      if (active()) hud(touchOn() && ACH.agreste && ACH.agreste.want() ? 'VISTA EN PRIMERA PERSONA · arrastra a la derecha para mirar' : touchOn() ? 'VISTA EN PRIMERA PERSONA · joystick: avanzar y girar' : 'VISTA EN PRIMERA PERSONA · clic: capturar el mouse · J: tercera persona');
      else if (b && !levelOk()) hud('Aquí no hay primera persona, causa.');
      else hud('VISTA DE ARRIBA');
    } else if (b && !levelOk()) hud('Aquí no hay primera persona, causa.');
    syncHint();
    return S.on;
  }
  // J: de sus ojos a detrás del hombro y de vuelta, al toque (las vistas de arriba se escogen en OPCIONES ▸ VISTA o con F4). Sin la vista
  // realista (gráficos CLÁSICO, sin WebGL) no hay tercera persona: J alterna primera persona y vista de arriba, como antes.
  function toggle() { if (ACH.agreste && ACH.agreste.able()) return active() ? tercera(!S.tp) : set(true); return set(!active()); }
  function yawFromDir(d) { return d === 'left' ? Math.PI : d === 'up' ? -Math.PI / 2 : d === 'down' ? Math.PI / 2 : 0; }
  function padOn() { return !!(ACH.mando && ACH.mando.active && ACH.mando.active()); }
  function lookDrag() { return (touchOn() || padOn()) && !!(ACH.agreste && ACH.agreste.on()); }
  function touchOn() { return !!(ACH.touch && ACH.touch.on); }

  /* ---------------- Lente WebGL: sin inclinación, tilt-shift ni bruma de arriba (no tienen sentido aquí) ---------------- */
  var PFX_KEYS = ['warp', 'dofTop', 'dofBot', 'haze', 'ca'], pfxSaved = null;
  function syncPostfx() {
    var PF = ACH.postfx, PP = PF && PF.P; if (!PP) return;
    if (active()) {
      if (!pfxSaved) { pfxSaved = {}; PFX_KEYS.forEach(function (k) { pfxSaved[k] = PP[k]; PP[k] = 0; }); }
    } else if (pfxSaved) { PFX_KEYS.forEach(function (k) { if (pfxSaved[k] !== undefined) PP[k] = pfxSaved[k]; }); pfxSaved = null; }
  }

  /* ---------------- Franja de controles (#hint) ---------------- */
  var hintOrig = null;
  var HINT_1P = 'WASD moverse · MOUSE / ← → girar · CLIC guitarrazo · CLIC DER. guardia (con CLIC: estocada) · Y / CLIC MEDIO quite · R resortera (mantén y suelta) · SHIFT correr · C saltar · Q Titina · E agarrar · J primera / tercera persona';
  function syncHint() {
    var h = document.getElementById('hint'); if (!h) return;
    if (active()) {
      var tr = HINT_1P; try { if (ACH.i18n && ACH.i18n.tr) tr = ACH.i18n.tr(HINT_1P) || HINT_1P; } catch (e) { tr = HINT_1P; }
      if (h.textContent === HINT_1P || h.textContent === tr) return;
      if (hintOrig === null) hintOrig = h.textContent;
      h.textContent = HINT_1P;
    }
    else if (hintOrig !== null) { h.textContent = hintOrig; hintOrig = null; }
  }

  /* ---------------- Mouse: puntero capturado, clics traducidos ---------------- */
  function stageEl() { return document.getElementById('stage'); }
  function lockEl() { return stageEl() || document.body; }
  function isLocked() { var d = document; return !!(d.pointerLockElement && d.pointerLockElement === lockEl()); }
  // Sin captura (iframe sin permiso, navegador que no la tiene): el clic golpea igual y se gira arrastrando o con ←/→.
  function requestLock() {
    var el = lockEl(); if (!el || !el.requestPointerLock) { S.lockFailed = true; return; }
    S.lockAsked = now();
    try { var r = el.requestPointerLock(); if (r && r.catch) r.catch(function () { S.lockFailed = true; }); } catch (e) { S.lockFailed = true; }
    setTimeout(function () { if (!isLocked() && S.lockAsked && now() - S.lockAsked > 700) S.lockFailed = true; }, 800);
  }
  var releasing = false;
  function releaseLock() { try { if (isLocked() && document.exitPointerLock) { releasing = true; document.exitPointerLock(); } } catch (e) { /* nada */ } }
  document.addEventListener('pointerlockerror', function () { S.lockFailed = true; });
  document.addEventListener('pointerlockchange', function () {
    var was = S.locked; S.locked = isLocked();
    if (S.locked) { S.lockFailed = false; S.lockAsked = 0; }
    // ESC con el mouse capturado: el navegador suelta el mouse y se traga la tecla → se abre la pausa, como con ESC
    if (was && !S.locked && !releasing && active() && playingFree() && ACH.input) { ACH.input.press('Escape', true); setTimeout(function () { ACH.input.release('Escape'); }, 30); }
    releasing = false;
  });
  function onWorld(e) {
    var t = e.target; if (!t || !t.closest) return true;
    if (isLocked()) return true;
    return !t.closest('button,input,select,textarea,label,a,[data-ui],.inv,#inv,#inventario,#mochila,.pz,#pause');
  }
  function playingFree() { var G = G0(); return !!(G && G.state === 'playing' && !dlgOn() && !invOpen()); }
  var dragging = false, lastMX = null, lastMY = null;
  window.addEventListener('mousedown', function (e) {
    if (!active() || !onWorld(e)) return;
    if (isLocked() && dlgOn() && e.button === 0) {           // con el mouse capturado, el clic pasa la línea del diálogo (como ENTER)
      try { ACH.dialogo.advance(); } catch (x) { /* nada */ }
      e.stopImmediatePropagation(); e.preventDefault(); return;
    }
    if (!playingFree()) return;                               // diálogos, mochila, menús: el clic de siempre
    if (!isLocked() && !touchOn() && e.button === 0) { dragging = true; lastMX = e.clientX; lastMY = e.clientY; }
    if (!isLocked() && !touchOn() && e.button === 0 && !S.lockFailed) {   // primer clic: captura el mouse (no golpea)
      requestLock(); e.stopImmediatePropagation(); e.preventDefault(); return;
    }
    var I = ACH.input; if (!I) return;
    if (e.button === 0) { I.press('Space'); e.stopImmediatePropagation(); e.preventDefault(); }
    else if (e.button === 2) { I.press('KeyN'); e.stopImmediatePropagation(); e.preventDefault(); }   // guardia: mantener (la resortera va con R: esgrima.js)
    else if (e.button === 1) {                                 // quite (en la vista de arriba es el clic derecho)
      try { if (ACH.equipo && ACH.equipo.dash) ACH.equipo.dash(); } catch (x) { /* nada */ }
      e.stopImmediatePropagation(); e.preventDefault();
    }
  }, true);
  window.addEventListener('mouseup', function (e) {
    dragging = false;
    if (!active()) return;
    var I = ACH.input; if (!I) return;
    if (e.button === 0 && I.down('Space') && !spaceKey) { I.release('Space'); }
    else if (e.button === 2) { I.release('KeyN'); e.stopImmediatePropagation(); }
  }, true);
  window.addEventListener('mousemove', function (e) {
    if (!active()) return;
    if (isLocked()) { S.mdx += e.movementX || 0; S.mdy += e.movementY || 0; e.stopImmediatePropagation(); return; }
    if (dragging && lastMX !== null) { S.mdx += e.clientX - lastMX; S.mdy += e.clientY - lastMY; }
    lastMX = e.clientX; lastMY = e.clientY;
  }, true);
  window.addEventListener('auxclick', function (e) { if (active() && (e.button === 1 || e.button === 2)) e.preventDefault(); }, true);
  window.addEventListener('contextmenu', function (e) { if (active() && playingFree() && onWorld(e)) e.preventDefault(); }, true);
  // ESPACIO del teclado y el clic comparten la tecla 'Space': se recuerda quién la apretó para que soltar uno no suelte al otro
  window.addEventListener('keydown', function (e) { if (e.code === 'Space') spaceKey = true; }, true);
  window.addEventListener('keyup', function (e) { if (e.code === 'Space') spaceKey = false; }, true);
  var spaceKey = false;
  // J: alternar la vista (fuera de los menús y de la mochila)
  window.addEventListener('keydown', function (e) {
    if (e.code !== 'KeyJ' || e.repeat) return;
    var G = G0(); if (!G || !(G.state === 'playing' || G.state === 'paused' || G.state === 'title')) return;
    if (invOpen() || dlgOn()) return;
    var t = e.target; if (t && t.closest && t.closest('input,textarea,select')) return;
    toggle(); e.preventDefault();
  });

  /* ---------------- Movimiento relativo a la mirada (envuelve ACH.input.axis) ---------------- */
  function wrapInput() {
    var I = ACH.input; if (!I || I.__fpWrapped) return;
    I.__fpWrapped = true;
    var base = I.axis, baseAnalog = I.analog;
    I.axis = function () {
      if (!active()) return base.call(I);
      var f = 0, s = 0;
      if (I.down('KeyW') || I.down('ArrowUp')) f += 1;
      if (I.down('KeyS') || I.down('ArrowDown')) f -= 1;
      if (I.down('KeyD')) s += 1;
      if (I.down('KeyA')) s -= 1;
      var va = I.vaxis ? I.vaxis() : { x: 0, y: 0 };
      if (va.y) f = Math.max(-1, Math.min(1, f - va.y));
      if (va.x && lookDrag()) s = Math.max(-1, Math.min(1, s + va.x));   // en el celular con la vista realista se mira arrastrando: el joystick camina de costado
      if (!f && !s) return { x: 0, y: 0 };
      var c = Math.cos(S.yaw), sn = Math.sin(S.yaw);
      return { x: f * c - s * sn, y: f * sn + s * c };
    };
    I.analog = function () {
      if (!active()) return baseAnalog ? baseAnalog.call(I) : false;
      var va = I.vaxis ? I.vaxis() : { x: 0, y: 0 };
      return !!(va.y || (va.x && lookDrag())) && !I.any(['KeyA', 'KeyD', 'KeyW', 'ArrowUp', 'KeyS', 'ArrowDown']);
    };
  }

  /* ---------------- Paso de juego (game.js lo llama después de setCam): la mirada manda ---------------- */
  function aimDist() {
    var a = Math.atan2(-S.pitch, focalLogical());   // mirar abajo → apunta más cerca
    if (a <= 0.02) return P.aimMax;
    return Math.max(P.aimMin, Math.min(P.aimMax, P.eye / Math.tan(a)));
  }
  function focalLogical() { var V = ACH.render.VIEW; return (V.h / 2) / Math.tan(P.vfov * DEG / 2); }
  function aimNow() {
    var G = G0(), p = G && G.player, I = ACH.input; if (!p || !I || !I.mouseTo) return;
    var d = aimDist();
    I.mouseTo(p.x + Math.cos(S.yaw) * d, p.y + Math.sin(S.yaw) * d);
  }
  function dirOfYaw(y) { var c = Math.cos(y), s = Math.sin(y); return Math.abs(c) >= Math.abs(s) ? (c < 0 ? 'left' : 'right') : (s < 0 ? 'up' : 'down'); }
  function step(G, dt) {
    var p = G && G.player; if (!p) return;
    if (!active()) { if (p.fpYaw !== undefined) delete p.fpYaw; return; }
    p.fpYaw = S.yaw;
    if (p.atkT < 0) p.dir = dirOfYaw(S.yaw);
    aimNow();
  }
  // El giro corre en tiempo real (también durante el hitstop y la intro), una vez por cuadro dibujado.
  function look(dt) {
    var G = G0(), I = ACH.input;
    var free = canLook() && !dlgOn();
    if (free) {
      var t = 0;
      if (I && (I.down('ArrowLeft'))) t -= 1;
      if (I && (I.down('ArrowRight'))) t += 1;
      S.yaw += t * P.turn * dt;
      var va = I && I.vaxis ? I.vaxis() : null;
      if (va && va.x && !lookDrag()) S.yaw += va.x * Math.abs(va.x) * P.turnTouch * dt;
      if (S.rueda) { S.mdx = 0; S.mdy = 0; S.yaw -= t * P.turn * dt; }   // la rueda de armas usa el mouse y las flechas
      S.yaw += S.mdx * P.sens;
      S.pitch = Math.max(-P.pitchMax, Math.min(P.pitchMax, S.pitch - S.mdy * P.sensY));
    }
    S.mdx = 0; S.mdy = 0;
    if (S.yaw > Math.PI) S.yaw -= TAU; else if (S.yaw < -Math.PI) S.yaw += TAU;
    // fuera del juego (pausa, mochila, título) se suelta el mouse
    if (G && G.state !== 'playing' && G.state !== 'intro' && isLocked()) releaseLock();
    if (invOpen() && isLocked()) releaseLock();
    var p = G && G.player;
    // un salto grande de posición (reaparecer, puerta, viaje): la mirada sigue a donde quedó mirando Alexander
    if (p) {
      if (S.lpx !== undefined && ((p.x - S.lpx) * (p.x - S.lpx) + (p.y - S.lpy) * (p.y - S.lpy)) > 48 * 48) { S.yaw = yawFromDir(p.dir); S.pitch = 0; }
      S.lpx = p.x; S.lpy = p.y;
    }
    if (p && free) { p.fpYaw = S.yaw; if (p.atkT < 0) p.dir = dirOfYaw(S.yaw); }
  }

  /* =====================================================================================================
   *  Texturas: {w, h, d: Uint32Array (ABGR), m: [mip1, mip2…]}
   * ===================================================================================================== */
  function texOf(c, sx, sy, w, h, mips) {
    sx = sx | 0; sy = sy | 0; w = w === undefined ? c.width : w | 0; h = h === undefined ? c.height : h | 0;
    var src = c;
    if (!(c.getContext) || sx || sy || w !== c.width || h !== c.height) { src = mk(w, h, true); var g0 = src.getContext('2d'); g0.drawImage(c, sx, sy, w, h, 0, 0, w, h); }
    var g = src.getContext('2d'), id;
    try { id = g.getImageData(0, 0, w, h); } catch (e) { warnOnce('getImageData', e); return null; }
    var t = { w: w, h: h, d: new Uint32Array(id.data.buffer), m: [] };
    if (mips) {
      var cur = src, cw = w, ch = h;
      for (var i = 0; i < mips && cw > 2 && ch > 2; i++) {
        var nw = Math.max(1, cw >> 1), nh = Math.max(1, ch >> 1), mc = mk(nw, nh, true), mg = mc.getContext('2d');
        mg.imageSmoothingEnabled = true; try { mg.imageSmoothingQuality = 'high'; } catch (e) { /* nada */ }
        mg.drawImage(cur, 0, 0, cw, ch, 0, 0, nw, nh);
        var md = mg.getImageData(0, 0, nw, nh);
        t.m.push({ w: nw, h: nh, d: new Uint32Array(md.data.buffer) });
        cur = mc; cw = nw; ch = nh;
      }
    }
    return t;
  }
  // Primera y última fila opaca de cada columna (para no recorrer lo transparente de postes, árboles y cables)
  function colRange(t) {
    if (t.ct) return t;
    var w = t.w, h = t.h, d = t.d, ct = new Int16Array(w), cb = new Int16Array(w);
    for (var x = 0; x < w; x++) {
      var a = -1, b = -1;
      for (var y = 0; y < h; y++) if ((d[y * w + x] >>> 24) >= 128) { if (a < 0) a = y; b = y; }
      ct[x] = a; cb[x] = b;
    }
    t.ct = ct; t.cb = cb; return t;
  }
  function lvOf(t, lv) { return lv <= 0 || !t.m.length ? t : t.m[Math.min(lv, t.m.length) - 1]; }
  function shadeTex(t, k) {   // copia oscurecida (caras de costado)
    function one(s) { var d = new Uint32Array(s.d.length); for (var i = 0; i < d.length; i++) { var c = s.d[i]; d[i] = (c & 0xff000000) | ((((c >>> 16) & 255) * k) << 16) | ((((c >>> 8) & 255) * k) << 8) | ((c & 255) * k); } return { w: s.w, h: s.h, d: d }; }
    var o = one(t); o.m = t.m.map(one); o.k = t.k; o.ww = t.ww; o.wh = t.wh; return o;
  }
  // Detalle ×2 (Scale2x / EPX, el mismo principio que el escalado de hd.js): cada texel se parte en 4 y los bordes del pixel art
  // se redondean en vez de agrandarse en escalones. La textura original pasa a ser el primer mip. k = texels por px de mundo.
  function epx2(t, again) {
    if (!t || (t.k >= 2 && !again)) return t;
    var w = t.w, h = t.h, sd = t.d, W2 = w * 2, o = new Uint32Array(w * h * 4);
    for (var y = 0; y < h; y++) {
      var r = y * w, ru = y > 0 ? r - w : r, rd = y < h - 1 ? r + w : r, oi = y * 2 * W2;
      for (var x = 0; x < w; x++) {
        var P0 = sd[r + x], A = sd[ru + x], D = sd[rd + x], C = x > 0 ? sd[r + x - 1] : P0, Bq = x < w - 1 ? sd[r + x + 1] : P0;
        var i = oi + x * 2;
        if (A !== D && C !== Bq) {
          o[i] = C === A ? A : P0; o[i + 1] = A === Bq ? Bq : P0;
          o[i + W2] = C === D ? C : P0; o[i + W2 + 1] = D === Bq ? D : P0;
        } else { o[i] = o[i + 1] = o[i + W2] = o[i + W2 + 1] = P0; }
      }
    }
    var out = { w: W2, h: h * 2, d: o, m: [t].concat(t.m), k: 2 * (t.k || 1), ww: t.ww || w, wh: t.wh || h };
    if (t.ax !== undefined) { out.ax = t.ax; out.ay = t.ay; }
    return out;
  }
  // nivel de detalle según cuántos texels caen por píxel de pantalla (fp): 0 = la textura entera, 1.. = mips
  // Muestra filtrada (texel con bordes suaves) en coordenadas de texel continuas. sharp: 1 = bilineal, más = bordes más duros.
  // El alfa se promedia y los colores se pesan por alfa: las siluetas de los sprites salen redondas, sin halo.
  function bil(M, fu, fv, sharp) {
    var w = M.w, h = M.h, d = M.d;
    fu -= 0.5; fv -= 0.5;
    var x0 = Math.floor(fu), y0 = Math.floor(fv), ax = fu - x0, ay = fv - y0;
    if (sharp > 1) { ax = (ax - 0.5) * sharp + 0.5; ay = (ay - 0.5) * sharp + 0.5; ax = ax < 0 ? 0 : ax > 1 ? 1 : ax; ay = ay < 0 ? 0 : ay > 1 ? 1 : ay; }
    var x1 = x0 + 1, y1 = y0 + 1;
    if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 >= w) x1 = w - 1; if (y1 >= h) y1 = h - 1; if (x0 >= w) x0 = w - 1; if (y0 >= h) y0 = h - 1;
    var c00 = d[y0 * w + x0], c10 = d[y0 * w + x1], c01 = d[y1 * w + x0], c11 = d[y1 * w + x1];
    var w00 = (1 - ax) * (1 - ay) * (c00 >>> 24), w10 = ax * (1 - ay) * (c10 >>> 24), w01 = (1 - ax) * ay * (c01 >>> 24), w11 = ax * ay * (c11 >>> 24);
    var a = w00 + w10 + w01 + w11; if (a <= 0) return 0;
    var r = ((c00 & 255) * w00 + (c10 & 255) * w10 + (c01 & 255) * w01 + (c11 & 255) * w11) / a;
    var g = (((c00 >>> 8) & 255) * w00 + ((c10 >>> 8) & 255) * w10 + ((c01 >>> 8) & 255) * w01 + ((c11 >>> 8) & 255) * w11) / a;
    var b = (((c00 >>> 16) & 255) * w00 + ((c10 >>> 16) & 255) * w10 + ((c01 >>> 16) & 255) * w01 + ((c11 >>> 16) & 255) * w11) / a;
    return ((a + 0.5) << 24) >>> 0 | ((b | 0) << 16) | ((g | 0) << 8) | (r | 0);
  }
  // la misma muestra filtrada, para texturas opacas (paredes): sin pesos de alfa ni divisiones
  function bilO(M, fu, fv, sharp) {
    var w = M.w, h = M.h, d = M.d;
    fu -= 0.5; fv -= 0.5;
    var x0 = Math.floor(fu), y0 = Math.floor(fv), ax = fu - x0, ay = fv - y0;
    if (sharp > 1) { ax = (ax - 0.5) * sharp + 0.5; ay = (ay - 0.5) * sharp + 0.5; ax = ax < 0 ? 0 : ax > 1 ? 1 : ax; ay = ay < 0 ? 0 : ay > 1 ? 1 : ay; }
    var x1 = x0 + 1, y1 = y0 + 1;
    if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 >= w) x1 = w - 1; if (y1 >= h) y1 = h - 1; if (x0 >= w) x0 = w - 1; if (y0 >= h) y0 = h - 1;
    var c00 = d[y0 * w + x0], c10 = d[y0 * w + x1], c01 = d[y1 * w + x0], c11 = d[y1 * w + x1];
    var w00 = (1 - ax) * (1 - ay), w10 = ax * (1 - ay), w01 = (1 - ax) * ay, w11 = ax * ay;
    return 0xff000000 | (((((c00 >>> 16) & 255) * w00 + ((c10 >>> 16) & 255) * w10 + ((c01 >>> 16) & 255) * w01 + ((c11 >>> 16) & 255) * w11) | 0) << 16)
      | (((((c00 >>> 8) & 255) * w00 + ((c10 >>> 8) & 255) * w10 + ((c01 >>> 8) & 255) * w01 + ((c11 >>> 8) & 255) * w11) | 0) << 8)
      | (((c00 & 255) * w00 + (c10 & 255) * w10 + (c01 & 255) * w01 + (c11 & 255) * w11) | 0);
  }
  function lvFor(fp) { return fp < 1.5 ? 0 : fp < 3 ? 1 : fp < 6 ? 2 : fp < 12 ? 3 : fp < 24 ? 4 : 5; }


  /* Sprites → textura cacheada por lienzo (y su HD cuando existe) */
  var sprCache = typeof WeakMap === 'function' ? new WeakMap() : null;
  function sprTex(c) {
    if (!c || !c.width) return null;
    var t = sprCache ? sprCache.get(c) : c.__fpT;
    if (t) return t;
    t = texOf(c, 0, 0, c.width, c.height, 2);
    if (!t) return null;
    t.ax = c.ax === undefined ? c.width >> 1 : c.ax; t.ay = c.ay === undefined ? c.height : c.ay;
    t.hd = undefined;
    if (sprCache) sprCache.set(c, t); else c.__fpT = t;
    return t;
  }
  // La HD del arte de personajes (hd.js), por variante (zombis: 6 por tipo). Se arma perezosa: hasta HD_BUDGET por cuadro.
  var hdBudget = 0, HD_BUDGET = 4;
  function sprHd(c, t, v) {
    v = v | 0;
    if (!t.hdv) t.hdv = {};
    var cur = t.hdv[v];
    if (cur !== undefined) return cur;
    var R = ACH.render, H = ACH.hd;
    if (!R || !R.K || R.K() < 2 || !H || typeof H.src !== 'function' || (R.hd && R.hd.on && !R.hd.on())) return null;
    if (!c.__hd) return null;   // sin arte HD propio (zvar, props): el render usa el sprite ×2 (epx2)
    if (!(H.has && H.has(c, v))) { if (hdBudget <= 0) return null; hdBudget--; }
    var s = null; try { s = H.src(c, v); } catch (e) { s = null; }
    if (!s || !s.img) { t.hdv[v] = null; return null; }
    var k = s.k || R.K(), ht = texOf(s.img, s.sx, s.sy, c.width * k, c.height * k, 0);
    if (ht) ht.k = k;
    t.hdv[v] = ht || null;
    return t.hdv[v];
  }

  /* =====================================================================================================
   *  Mundo: celdas, paredes con su fachada, cajas (vehículos), cielo
   * ===================================================================================================== */
  var B = null;   // lo horneado para el mundo actual
  function build() {
    var W = ACH.world, R = ACH.render, L = R.layers(), ground = L.ground;
    if (!ground) return false;
    var t0 = now(), T = W.T, COLS = W.COLS, ROWS = W.ROWS;
    var b = { world: W, gen: ground, T: T, COLS: COLS, ROWS: ROWS, kind: new Int16Array(COLS * ROWS), walls: [], calK: -1 };
    // el suelo ×2 (Scale2x) pesa 16 B por px de mundo: en los mapas grandes (Costa Verde, Barranco: > 4 M px) o en el celu con más de
    // 1,6 M px va ×1 (el filtro de cerca lo suaviza igual)
    var gpx = W.W * W.H, gBig = gpx > (touchOn() ? 1.6e6 : 4.2e6);
    b.ground = texOf(ground, 0, 0, W.W, W.H, 4); if (!gBig) b.ground = epx2(b.ground);
    if (!b.ground) return false;
    var kind = b.kind, r, c;
    for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) kind[r * COLS + c] = W.isSolidTile(c, r) ? -2 : -1;
    // ---- lotes: fachada al frente, costados con la misma fachada espejada y más oscura ----
    var fpR = R.fp;
    W.LOTS.forEach(function (f, li) {
      var def = lotWall(W, f, ground, fpR);
      if (!def) return;
      var id = b.walls.length; b.walls.push(def);
      for (r = f.r0; r <= f.r1; r++) for (c = f.c0; c <= f.c1; c++) if (kind[r * COLS + c] === -2) kind[r * COLS + c] = id;
    });
    // ---- barricadas al final de los jirones, calamina de la escalera, el resto ----
    var bar = { h: 34, x0: 0, x1: T, y0: 0, y1: T, front: -1, ftex: barricadeTex(), stex: null, wrap: true, lit: null };
    bar.stex = bar.ftex; var barK = b.walls.length; b.walls.push(bar);
    if (W.GB && W.GB.escalera) {   // solo la Gambetta: la calamina que tapa la escalera al cerro
      var calC = calaminaCanvas(), calT = epx2(texOf(calC, 0, 0, calC.width, calC.height, 2));
      var cal = { h: calT.wh, x0: 120 * T, x1: 124 * T, y0: 9 * T, y1: 11 * T, front: 1, ftex: calT, stex: shadeTex(calT, 0.8), wrap: false, lit: null };
      b.calK = b.walls.length; b.walls.push(cal);
    }
    var gen = { h: 48, x0: 0, x1: T, y0: 0, y1: T, front: -1, ftex: null, stex: null, wrap: true, lit: null };
    gen.ftex = b.walls[0] ? b.walls[0].stex : bar.ftex; gen.stex = gen.ftex; var genK = b.walls.length; b.walls.push(gen);
    // paredes propias del nivel (ACH.world.fpWalls): sin esto, todo tile sólido que no es lote sale como fachada de casa (el mar, la borda
    // y el vacío del galeón se veían como casas pegadas). {ch: 'piso'} = se ve el suelo horneado; {ch: {h, w, paint(g, w, h), fog}} = pared
    var FPW = W.fpWalls || null, fpK = {};
    if (FPW) for (var fch in FPW) {
      if (FPW[fch] === 'piso') { fpK[fch] = -1; continue; }
      var fd = null; try { fd = customWall(FPW[fch], T); } catch (e) { warnOnce('fpWalls', e); }
      if (fd) { fpK[fch] = b.walls.length; b.walls.push(fd); }
    }
    for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
      var i = r * COLS + c, ch = W.grid[r][c];
      if (ch === 'S' && b.calK >= 0 && r >= 9 && r <= 10 && c >= 120 && c <= 123) { kind[i] = b.calK; continue; }
      if (kind[i] !== -2) continue;
      if (FPW && fpK[ch] !== undefined) { kind[i] = fpK[ch]; continue; }
      kind[i] = ch === 'X' ? barK : genK;
    }
    SKYCFG = skyConfig(W, ground); b.sea = SKYCFG.sea; b.sky = buildSky();
    try { b.wires = buildWires(W, fpR, b); } catch (e) { b.wires = []; warnOnce('wires', e); }
    b.ms = Math.round(now() - t0);
    B = b;
    return true;
  }
  // La fachada de un lote. N: la del suelo horneado (con el volumen y las sombras de la vista de arriba) + su capa alta (toldos,
  // banderas). S: horneada de nuevo con buildLot como lote del lado norte (da a la avenida). Cerro: ladera con casitas.
  function lotWall(W, f, ground, fpR) {
    var T = W.T, x0 = f.c0 * T, x1 = (f.c1 + 1) * T, y0 = f.r0 * T, y1 = (f.r1 + 1) * T, w = x1 - x0;
    var def = { lot: f.id, x0: x0, x1: x1, y0: y0, y1: y1, front: f.side === 'N' ? 1 : 0, h: 48, ftex: null, stex: null, wrap: false, lit: null };
    if (f.walk) return null;
    if (f.arch === 'cerro' && f.side === 'S') {   // K1: el cerro al final de la avenida
      var cc = cerroCanvas(ground, x0, y0, w, Math.min(y1 - y0, 512));
      def.h = cc.height; def.ftex = epx2(texOf(cc, 0, 0, cc.width, cc.height, 2)); def.stex = def.ftex; def.wrap = true; def.front = -1;
      return def;
    }
    var fc = mk(w, 16, true), g, face, res = f._res;
    if (f.side === 'N') {
      face = Math.max(2, (f.faceEff || f.face || 3) | 0);
      var fy0 = y1 - face * T;
      fc = mk(w, face * T, true); g = fc.getContext('2d');
      g.drawImage(ground, x0, fy0, w, face * T, 0, 0, w, face * T);
      if (res && res.over && res.over.width) g.drawImage(res.over, (res.overX || 0), (res.overY || 0) - (fy0 - y0));
      def.lit = litMask(W.lights.filter(function (L) { return L.lot === f.id; }), x0, fy0, w, face * T, false);
    } else {
      var cl = {}; for (var k in f) cl[k] = f[k];
      cl.side = 'N'; cl.r0 = 0; cl.r1 = 10; cl.face = Math.min({ 0: 3, 1: 3, 2: 5, 3: 7 }[f.floors] || 3, 7);
      var rr = null; try { rr = ACH.sprites && ACH.sprites.buildLot ? ACH.sprites.buildLot(cl) : null; } catch (e) { rr = null; }
      if (rr && rr.width) rr = { canvas: rr };
      if (!rr || !rr.canvas) { try { rr = fpR.motorLot ? fpR.motorLot(cl) : null; } catch (e) { rr = null; } }
      if (!rr || !rr.canvas) return null;
      face = W.effFace ? W.effFace(cl, rr) : cl.face;
      var cv = rr.canvas, ch = cv.height, fy = ch - face * T;
      fc = mk(w, face * T, true); g = fc.getContext('2d');
      g.drawImage(cv, 0, fy, Math.min(w, cv.width), face * T, 0, 0, Math.min(w, cv.width), face * T);
      if (rr.over && rr.over.width) g.drawImage(rr.over, (rr.overX || 0), (rr.overY || 0) - fy);
      shadeFacade(g, w, face * T);
      def.lit = litMask((rr.lights || []).map(function (L) { return { x: L.x, y: L.y, w: L.w, h: L.h, col: L.col, kind: L.kind }; }), 0, fy, w, face * T, false);
    }
    def.h = fc.height;
    def.ftex = epx2(texOf(fc, 0, 0, fc.width, fc.height, 3));
    def.stex = shadeTex(def.ftex, 0.74);   // costados: la misma fachada, en sombra (la u ya sale orientada: los letreros se leen)
    return def;
  }
  // degradé de fachada como volumen.js (arriba más clara, abajo más oscura) para las fachadas horneadas aquí
  function shadeFacade(g, w, h) {
    var gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(255,255,255,0.08)'); gr.addColorStop(0.55, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(10,8,16,0.32)');
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = gr; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
  }
  // Máscara de ventanas que se prenden de noche (Uint8: 0 = nada, >0 = brillo), en coordenadas de la fachada
  function litMask(lights, ox, oy, w, h) {
    if (!lights || !lights.length) return null;
    var m = new Uint8Array(w * h), any = false, col = [255, 196, 120];
    lights.forEach(function (L) {
      var lw = L.w || 8, lh = L.h || 8, lx0 = Math.round(L.x - ox - lw / 2), ly0 = Math.round(L.y - oy - lh / 2);
      for (var y = Math.max(0, ly0); y < Math.min(h, ly0 + lh); y++) for (var x = Math.max(0, lx0); x < Math.min(w, lx0 + lw); x++) { m[y * w + x] = 200; any = true; }
      if (L.col && /^#?[0-9a-f]{6}$/i.test(L.col)) { var hx = L.col.replace('#', ''); col = [parseInt(hx.slice(0, 2), 16), parseInt(hx.slice(2, 4), 16), parseInt(hx.slice(4, 6), 16)]; }
    });
    return any ? { m: m, w: w, h: h, r: col[0], g: col[1], b: col[2] } : null;
  }
  function cerroCanvas(ground, x0, y0, w, h) {   // la ladera: el cerro horneado de arriba, parado como pared (alto 150)
    var H = 150, c = mk(w, H, true), g = c.getContext('2d');
    g.drawImage(ground, x0, y0 + 40, w, Math.min(h - 40, 300), 0, 0, w, H);
    var gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, 'rgba(160,150,150,0.25)'); gr.addColorStop(1, 'rgba(20,14,10,0.25)');
    g.fillStyle = gr; g.fillRect(0, 0, w, H);
    return c;
  }
  // Pared pintada por el nivel (ACH.world.fpWalls): repetida a lo ancho, costados un poco más oscuros. fog: se pinta del color exacto de
  // la niebla (un banco de niebla que tapa lo que no se debe ver, como las cubiertas de adentro del galeón vistas desde afuera)
  function customWall(spec, T) {
    if (!spec || typeof spec.paint !== 'function') return null;
    var w = spec.w || 32, h = Math.max(1, spec.h | 0), c = mk(w, h, true);
    spec.paint(c.getContext('2d'), w, h);
    var tex = epx2(texOf(c, 0, 0, w, h, 1));
    if (!tex) return null;
    return { h: h, x0: 0, x1: T, y0: 0, y1: T, front: -1, ftex: tex, stex: shadeTex(tex, spec.side || 0.82), wrap: true, lit: null, fog: !!spec.fog };
  }
  function barricadeTex() {   // tablas con franjas rojas y blancas + costales (la misma idea que drawBarricade de render.js)
    var w = 32, h = 34, c = mk(w, h, true), g = c.getContext('2d');
    g.fillStyle = '#3a2e24'; g.fillRect(0, 0, w, h);
    for (var i = 0; i < 4; i++) {
      var y = 3 + i * 8;
      g.fillStyle = i % 2 ? '#8a6a48' : '#7a5c3c'; g.fillRect(0, y, w, 6);
      g.fillStyle = '#5e4630'; g.fillRect(0, y + 5, w, 1);
      if (i === 1 || i === 2) for (var x = (i * 5) % 8; x < w; x += 8) { g.fillStyle = '#c23030'; g.fillRect(x, y + 1, 4, 4); g.fillStyle = '#e8e2d8'; g.fillRect(x + 4, y + 1, 4, 4); }
    }
    g.fillStyle = '#9a8e72'; g.fillRect(0, h - 9, w, 9);
    g.fillStyle = '#7c7058'; for (var s = 0; s < w; s += 8) { g.fillRect(s, h - 9, 1, 9); g.fillRect(s + 2, h - 5, 4, 1); }
    return epx2(texOf(c, 0, 0, w, h, 1));
  }
  function calaminaCanvas() {
    var A = ACH.sprites && ACH.sprites.gb, cv = null;
    try { cv = A && A.calamina ? A.calamina() : null; } catch (e) { cv = null; }
    var w = 64, h = 44, c = mk(w, h, true), g = c.getContext('2d');
    if (cv && cv.width) { g.imageSmoothingEnabled = false; g.drawImage(cv, 0, 0, cv.width, cv.height, 0, 0, w, h); return c; }
    for (var x = 0; x < w; x++) { var k = (x % 4); g.fillStyle = ['#8e949a', '#a4aab0', '#7a8086', '#6a7076'][k]; g.fillRect(x, 0, 1, h); }
    g.fillStyle = 'rgba(140,70,30,0.45)'; g.fillRect(6, 30, 18, 14); g.fillRect(40, 0, 12, 10);
    return c;
  }

  /* ---------------- La maraña de cables: los mismos hilos de render.js (buildCables), ahora en 3D y con comba ----------------
     Cada hilo: {ax, ay, ah, bx, by, bh, sag, c} = extremos (x, y de piso, altura) y cuánto cuelga al medio. */
  function buildWires(W, fpR, b) {
    var out = [], F = ACH.ent.CFG.fx || {}, SAG = (F.cableSag || 6) * 1.6, T = W.T;
    var THICK = [28, 26, 34], THIN = [51, 48, 58];
    function tops(pr) { var t = []; try { t = fpR.poleTops(pr) || []; } catch (e) { t = []; } return t.map(function (q) { return { x: q.x, h: pr.y - q.y }; }); }
    function wallH(f) { for (var i = 0; i < b.walls.length; i++) if (b.walls[i].lot === f.id) return b.walls[i].h; return 48; }
    var lotAtPx = function (x, y) { var c = Math.floor(x / T), r = Math.floor(y / T); if (c < 0 || r < 0 || c >= W.COLS || r >= W.ROWS) return null; var i = W.lotAt[r][c]; return i < 0 ? null : W.LOTS[i]; };
    ['N', 'S'].forEach(function (side) {
      var ps = (W.poles[side] || []).filter(function (p) { return p.top; }).sort(function (a, c) { return a.x - c.x; });
      var tp = ps.map(tops);
      for (var i = 0; i + 1 < ps.length; i++) {
        var A = tp[i], Bt = tp[i + 1], dx = ps[i + 1].x - ps[i].x, n = Math.min(A.length, Bt.length, 4);
        if (dx > 16 * T || !n) continue;
        for (var k = 0; k < n; k++) out.push({ ax: A[k].x, ay: ps[i].y, ah: A[k].h, bx: Bt[k].x, by: ps[i + 1].y, bh: Bt[k].h, sag: SAG * Math.min(1.2, dx / 110) + k * 2.2 + ((i + k) % 2) * 1.5, c: k < 2 ? THICK : THIN });
      }
      // acometidas: del hilo más bajo a la fachada (norte) o al borde de la azotea (sur)
      ps.forEach(function (p, i) {
        if ((i + (side === 'S' ? 1 : 0)) % 2 || !tp[i].length) return;
        var from = tp[i][tp[i].length - 1], dir = (i % 4 < 2) ? -1 : 1, tx = p.x + dir * (16 + (i * 7) % 10), f = lotAtPx(tx, side === 'N' ? 40 : 640);
        if (!f || f.walk || f.mural || f.side !== side) return;
        var wy = side === 'N' ? (f.r1 + 1) * T : f.r0 * T, wh = side === 'N' ? Math.max(20, (f.faceEff || 3) * T - 10 - (i * 5) % 8) : wallH(f) - 6;
        out.push({ ax: from.x, ay: p.y, ah: from.h - 1, bx: tx, by: wy, bh: wh, sag: 5, c: THIN });
      });
    });
    // cruces de jirón: poste norte y poste sur casi alineados
    var pN = (W.poles.N || []).filter(function (p) { return p.top; }), pS = (W.poles.S || []).filter(function (p) { return p.top; });
    pN.forEach(function (pn) {
      if (!(W.JIRONES || []).some(function (J) { return Math.abs(pn.x - (J[0] * T - 6)) < 2; })) return;
      pS.forEach(function (ps) {
        if (Math.abs(ps.x - pn.x) > 10) return;
        var tn = tops(pn), ts = tops(ps);
        for (var k = 0; k < Math.min(2, tn.length, ts.length); k++) out.push({ ax: tn[k].x, ay: pn.y, ah: tn[k].h, bx: ts[k].x, by: ps.y, bh: ts[k].h, sag: 14 + k * 4, c: k ? THIN : THICK });
      });
    });
    return out;
  }
  function drawWires(px, py, cosY, sinY, focal, hy, eye, RW, RH, fogR, fogG, fogB, fogN, fogSpan, fogMax) {
    var Wr = B.wires, buf = F.buf, zb = F.zb, maxD = P.maxDist;
    for (var i = 0; i < Wr.length; i++) {
      var w = Wr[i];
      var ad = (w.ax - px) * cosY + (w.ay - py) * sinY, bd = (w.bx - px) * cosY + (w.by - py) * sinY;
      if ((ad < 4 && bd < 4) || (ad > maxD && bd > maxD)) continue;
      // proyección de los extremos para saber cuántas muestras hacen falta
      var a = projP(w.ax, w.ay, w.ah, px, py, cosY, sinY, focal, hy, eye, RW), bq = projP(w.bx, w.by, w.bh, px, py, cosY, sinY, focal, hy, eye, RW);
      var len = a && bq ? Math.abs(a.x - bq.x) + Math.abs(a.y - bq.y) : RW;
      var n = Math.max(6, Math.min(900, Math.ceil(len * 1.2)));
      var cr = w.c[0], cg = w.c[1], cb = w.c[2];
      for (var k = 0; k <= n; k++) {
        var t = k / n, x = w.ax + (w.bx - w.ax) * t, y = w.ay + (w.by - w.ay) * t, h = w.ah + (w.bh - w.ah) * t - w.sag * 4 * t * (1 - t);
        var dx = x - px, dy = y - py, d = dx * cosY + dy * sinY; if (d < 4 || d > maxD) continue;
        var s = focal / d, sx = (RW / 2 + (-dx * sinY + dy * cosY) * s) | 0, sy = (hy + (eye - h) * s) | 0;
        if (sx < 0 || sx >= RW || sy < 0 || sy >= RH) continue;
        var f = Math.max(0, Math.min(fogMax, (d - fogN) / fogSpan)), ii = sy * RW + sx;
        if (zb[ii] <= d) continue;
        var col = 0xff000000 | (((cb + (fogB - cb) * f) | 0) << 16) | (((cg + (fogG - cg) * f) | 0) << 8) | ((cr + (fogR - cr) * f) | 0);
        buf[ii] = col; zb[ii] = d;
        if (s > 2.2 && sy + 1 < RH && zb[ii + RW] > d) { buf[ii + RW] = col; zb[ii + RW] = d; }   // de cerca, más gruesos
      }
    }
  }
  // rumbo.js: punto del mundo → px lógicos del último cuadro del raycaster
  var LP = null;
  function project(x, y, z) { if (!LP || LP.hy === undefined) return null; var dx = x - LP.px, dy = y - LP.py, d = dx * LP.c + dy * LP.s, k = ACH.render.VIEW.w / LP.rw; if (d < 2) return { x: 0, y: 0, d: d, s: 0 }; var s = LP.f / d; return { x: (LP.rw / 2 + (-dx * LP.s + dy * LP.c) * s) * k, y: (LP.hy + (LP.eye - z) * s) * k, d: d, s: s * k }; }
  function projP(x, y, h, px, py, cosY, sinY, focal, hy, eye, RW) {
    var dx = x - px, dy = y - py, d = dx * cosY + dy * sinY; if (d < 4) return null;
    var s = focal / d; return { x: RW / 2 + (-dx * sinY + dy * cosY) * s, y: hy + (eye - h) * s };
  }

  /* ---------------- Cielo: panza de burro, el cerro al este, grúas del puerto al oeste ---------------- */
  var PW = 2048, PH = 240, PHZ = 200;   // panorama: 360° en PW px; el horizonte en la fila PHZ
  function rnd(seed) { var s = seed | 0; return function () { s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // Lo que se ve en el horizonte depende del nivel: las grúas del puerto solo en el Callao (Gambetta, Cerro); el mar hacia el borde del
  // mapa que es agua (se mide en el suelo horneado: Barranco al oeste, la Costa Verde al sur…); el cerro con su cruz al este si ahí no hay mar.
  var SKYCFG = { cranes: true, sea: [] };
  function skyConfig(W, ground) {
    var cfg = { cranes: W.id === 'gambetta' || W.id === 'cerro', sea: [] };
    var d = null; try { d = ground.getContext('2d').getImageData(0, 0, W.W, W.H).data; } catch (e) { d = null; }
    if (!d) return cfg;
    var fr = [];
    function wet(x, y) { var o = ((y | 0) * W.W + (x | 0)) * 4, r = d[o], g = d[o + 1], b = d[o + 2]; return (b > r + 22 && b >= g - 6) || (b > r + 15 && g > r + 20 && b > g - 14); }   // azul o verde azulado (el mar de la Costa Verde)
    // [yaw del panorama (0 = este, +π/2 = sur), muestras a lo largo del borde (franja de 3 filas/columnas hacia adentro)]
    [[0, function (t, k) { return [W.W - 8 - k * 16, t * (W.H - 1)]; }], [Math.PI / 2, function (t, k) { return [t * (W.W - 1), W.H - 8 - k * 16]; }],
     [Math.PI, function (t, k) { return [8 + k * 16, t * (W.H - 1)]; }], [-Math.PI / 2, function (t, k) { return [t * (W.W - 1), 8 + k * 16]; }]].forEach(function (E) {
      var n = 0, w = 0;
      for (var i = 0; i < 64; i++) for (var k = 0; k < 3; k++) { var q = E[1](i / 63, k); n++; if (wet(q[0], q[1])) w++; }
      fr.push([E[0], w / n]);
    });
    // el mar va hacia el borde más mojado (si al menos un 30 % es agua) y hacia los que son casi todo agua: la Costa Verde tiene el mar
    // al sur aunque la franja toque los bordes este y oeste
    fr.sort(function (a, c) { return c[1] - a[1]; });
    fr.forEach(function (q, i) { if ((i === 0 && q[1] > 0.3) || q[1] >= 0.75) cfg.sea.push(q[0]); });
    return cfg;
  }
  function skyCanvas(night) {
    var c = mk(PW, PH, true), g = c.getContext('2d'), R = rnd(night ? 77 : 41), i, x, y;
    var top = night ? '#0c0c18' : '#8c8a98', mid = night ? '#191a2c' : '#a9a7b4', hor = night ? '#24243a' : '#b9b7c2';
    var gr = g.createLinearGradient(0, 0, 0, PHZ);
    gr.addColorStop(0, top); gr.addColorStop(0.65, mid); gr.addColorStop(1, hor);
    g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
    // bandas de nube (panza de burro): manchas horizontales suaves
    for (i = 0; i < 140; i++) {
      x = R() * PW; y = R() * PHZ * 0.85; var w = 80 + R() * 260, h = 4 + R() * 10;
      g.fillStyle = night ? 'rgba(40,40,64,' + (0.15 + R() * 0.2).toFixed(2) + ')' : 'rgba(' + (R() < 0.5 ? '200,198,206' : '120,118,132') + ',' + (0.08 + R() * 0.12).toFixed(2) + ')';
      g.fillRect(x, y, w, h); if (x + w > PW) g.fillRect(x - PW, y, w, h);
    }
    // silueta lejana: la ciudad baja con tanques de agua y antenas (todo el horizonte)
    var far = night ? '#1d1d2e' : '#9a98a6', mid2 = night ? '#16162a' : '#8b8998';
    function seaAt(xx) { for (var q = 0; q < SKYCFG.sea.length; q++) { var c = (SKYCFG.sea[q] / TAU) * PW, dd = Math.abs(((xx - c) % PW + PW * 1.5) % PW - PW / 2); if (dd < PW * 0.17) return true; } return false; }
    for (x = 0; x < PW;) {
      var bw = 10 + R() * 34, bh = 4 + R() * 14;
      if (seaAt(x)) { x += bw; continue; }
      g.fillStyle = far; g.fillRect(x, PHZ - bh, bw, bh + 1);
      if (R() < 0.35) { g.fillRect(x + 3, PHZ - bh - 5, 5, 5); }
      if (R() < 0.15) { g.fillRect(x + bw / 2, PHZ - bh - 12, 1, 12); }
      if (night && R() < 0.4) { g.fillStyle = 'rgba(255,196,120,0.7)'; g.fillRect(x + 2 + R() * (bw - 4), PHZ - bh + 2 + R() * (bh - 3), 1, 1); }
      x += bw;
    }
    // el cerro al este (yaw 0 = este = x 0 del panorama; se dibuja centrado en 0 y repetido): ladera con casitas de colores
    var cx0 = 0, cw = 620;
    (seaAt(0) ? [] : [cx0, cx0 + PW]).forEach(function (cx) {
      var HH = 96;
      function hillY(t) { return PHZ - Math.pow(Math.sin(t * Math.PI), 0.8) * HH * (0.86 + 0.14 * Math.sin(t * 9 + 1)); }
      var hg = g.createLinearGradient(0, PHZ - HH, 0, PHZ);
      hg.addColorStop(0, night ? '#1a1a2e' : '#7c7a8a'); hg.addColorStop(1, night ? '#202036' : '#9896a4');
      g.fillStyle = hg; g.beginPath(); g.moveTo(cx - cw / 2, PHZ + 1);
      for (var k = 0; k <= 60; k++) { var t = k / 60; g.lineTo(cx - cw / 2 + t * cw, hillY(t)); }
      g.lineTo(cx + cw / 2, PHZ + 1); g.closePath(); g.fill();
      var RR = rnd(9), cols = night ? ['#1f1c2e', '#221f32', '#1c1a2a'] : ['#9c8c8c', '#9298a4', '#a49c84', '#9a94a6', '#8e9a8e', '#a2928e'];
      for (var n = 0; n < 260; n++) {
        var tt = 0.04 + RR() * 0.92, xx2 = cx - cw / 2 + tt * cw, hill = hillY(tt);
        var yy2 = hill + 4 + Math.pow(RR(), 0.7) * (PHZ - hill - 6);
        g.globalAlpha = night ? 1 : 0.55; g.fillStyle = cols[(RR() * cols.length) | 0]; g.fillRect(Math.round(xx2), Math.round(yy2), 3, 2); g.globalAlpha = 1;
        if (night && RR() < 0.45) { g.fillStyle = RR() < 0.8 ? 'rgba(255,190,110,0.95)' : 'rgba(170,220,255,0.9)'; g.fillRect(Math.round(xx2) + 1, Math.round(yy2) + 1, 1, 1); }
      }
      // la cruz arriba
      g.fillStyle = night ? '#3a3448' : '#6a6470'; g.fillRect(cx - 1, PHZ - HH - 14, 2, 14); g.fillRect(cx - 4, PHZ - HH - 10, 8, 2);
      if (night) { g.fillStyle = 'rgba(255,240,200,0.9)'; g.fillRect(cx - 1, PHZ - HH - 14, 2, 1); }
    });
    // grúas del puerto al oeste (yaw π = x PW/2)
    var px0 = PW / 2;
    g.fillStyle = night ? '#1a1a2c' : '#8f8d9a';
    for (i = -3; i <= (SKYCFG.cranes ? 3 : -4); i++) {
      var gx = px0 + i * 46 + (R() - 0.5) * 10, gh = 50 + R() * 26;
      g.fillRect(gx, PHZ - gh, 3, gh); g.fillRect(gx - 6, PHZ - gh, 30, 2); g.fillRect(gx + 20, PHZ - gh, 2, 14);
      g.fillRect(gx - 4, PHZ - gh * 0.45, 12, 2);
      if (night) { g.fillStyle = '#ff4a3a'; g.fillRect(gx + 1, PHZ - gh - 2, 1, 1); g.fillStyle = '#1a1a2c'; }
    }
    // el mar: una franja plana gris azulada hasta el horizonte, con reflejos
    SKYCFG.sea.forEach(function (yw) {
      var c = (yw / TAU) * PW, w2 = PW * 0.19;
      [c, c - PW, c + PW].forEach(function (cc) {
        g.fillStyle = night ? '#141a2a' : '#8592a0'; g.fillRect(cc - w2, PHZ - 7, w2 * 2, 8);
        g.fillStyle = night ? 'rgba(120,140,190,0.25)' : 'rgba(225,232,240,0.45)';
        for (var q = 0; q < 70; q++) g.fillRect(cc - w2 + R() * w2 * 2, PHZ - 6 + R() * 6, 4 + R() * 14, 1);
      });
    });
    // la bruma pega el cielo con la niebla del piso
    var fg = g.createLinearGradient(0, PHZ - 50, 0, PHZ);
    fg.addColorStop(0, night ? 'rgba(20,20,34,0)' : 'rgba(150,148,160,0)'); fg.addColorStop(1, night ? 'rgba(20,20,34,0.85)' : 'rgba(150,148,160,0.85)');
    g.fillStyle = fg; g.fillRect(0, PHZ - 50, PW, 51);
    g.fillStyle = night ? '#141422' : '#9694a0'; g.fillRect(0, PHZ, PW, PH - PHZ);
    return c;
  }
  function buildSky() {
    var d = skyCanvas(false), n = skyCanvas(true);
    var dt = texOf(d, 0, 0, PW, PH, 0), nt = texOf(n, 0, 0, PW, PH, 0);
    return { day: dt, night: nt, cur: { w: PW, h: PH, d: new Uint32Array(dt.d) }, k: -1 };
  }
  function skyFor(nt) {
    var s = B.sky, k = Math.round(nt * 32);
    if (s.k === k) return s.cur;
    s.k = k;
    var a = k / 32, d = s.day.d, n = s.night.d, o = s.cur.d, ia = 1 - a;
    for (var i = 0; i < o.length; i++) {
      var c1 = d[i], c2 = n[i];
      o[i] = 0xff000000 | ((((c1 >>> 16) & 255) * ia + ((c2 >>> 16) & 255) * a) << 16) | ((((c1 >>> 8) & 255) * ia + ((c2 >>> 8) & 255) * a) << 8) | (((c1 & 255) * ia + (c2 & 255) * a) | 0);
    }
    return s.cur;
  }

  /* ---------------- Cajas: vehículos y estructuras con huella ancha ---------------- */
  var BOXK = /^(combi|custer|car|tico|mototaxi|trailer|tracto|contenedor|tarima|bus|camion|auto|micro|cisterna)/;
  function boxOf(pr, spr) {
    if (!spr || !(pr.fw >= 22) || !(pr.fh >= 10) || pr.tree || !BOXK.test(pr.k)) return null;
    var key = '_fpBox', bx = pr[key];
    if (bx && bx.spr === spr) return bx;
    var side = spr, longX = pr.fw >= pr.fh;
    if (!longX) {   // de punta (combiN): el costado sale de la versión E/W del mismo vehículo
      var F = ACH.render.fp, alt = null;
      try { alt = F.propSprite(pr.k.replace(/N$/, 'E'), pr.v); } catch (e) { alt = null; }
      if (alt && alt.width) side = alt;
    }
    var st = sprTex(side); if (!st) return null;
    // alto del costado: el sprite de 3/4 trae el techo arriba; se le quita ~45 % de la huella (el techo) y queda el costado
    var H = Math.max(P.eye + 6, Math.min(st.ay - Math.round(pr.fh * 0.45), 72));
    // franja lateral: las columnas del sprite que cubren la huella, filas [ay - H, ay)
    var fwTex = longX ? pr.fw : (side === spr ? pr.fh : (side.fw || pr.fh));
    var u0 = Math.max(0, Math.round(st.ax - fwTex / 2)), u1 = Math.min(st.w, Math.round(st.ax + fwTex / 2));
    var v0 = Math.max(0, st.ay - H);
    var endW = Math.max(3, Math.min(12, Math.round((u1 - u0) / 5)));
    var roof = avgRow(st, Math.max(0, v0), u0, u1);
    bx = { spr: spr, st: st, tx: epx2(st), H: st.ay - v0, u0: u0, u1: u1, v0: v0, longX: longX, endW: endW, roof: roof,
      x0: pr.x - pr.fw / 2, x1: pr.x + pr.fw / 2, y0: pr.y - pr.fh, y1: pr.y };
    if (pr.x0 !== undefined) { bx.x0 = pr.x0; bx.x1 = pr.x1; bx.y0 = pr.y0; bx.y1 = pr.y1; }
    pr[key] = bx;
    return bx;
  }
  function avgRow(t, v, u0, u1) {
    var r = 0, g = 0, b = 0, n = 0;
    for (var vv = v; vv < Math.min(t.h, v + 6); vv++) for (var u = u0; u < u1; u++) { var c = t.d[vv * t.w + u]; if ((c >>> 24) < 128) continue; r += c & 255; g += (c >>> 8) & 255; b += (c >>> 16) & 255; n++; }
    if (!n) return 0xff404048;
    return 0xff000000 | (((b / n) | 0) << 16) | (((g / n) | 0) << 8) | ((r / n) | 0);
  }

  /* =====================================================================================================
   *  Búferes de cuadro
   * ===================================================================================================== */
  var F = { RW: 0, RH: 0, cv: null, g: null, img: null, buf: null, zb: null, rdx: null, rdy: null, cang: null,
    rowD: null, rowF: null, rowL: null, ov: null, ovg: null, ovd: null, ovx: 0, ovy: 0, OVW: 512, OVH: 400,
    lm: null, lmg: null, lmd: null, LW: 0, LH: 0, scr: null, scg: null };
  function ensureBuf(RW, RH) {
    if (F.RW === RW && F.RH === RH && F.cv) return;
    F.RW = RW; F.RH = RH;
    F.cv = mk(RW, RH); F.g = F.cv.getContext('2d');
    F.img = F.g.createImageData(RW, RH); F.buf = new Uint32Array(F.img.data.buffer);
    F.zb = new Float32Array(RW * RH); F.fm = new Uint8Array(RW * RH);
    F.rdx = new Float32Array(RW); F.rdy = new Float32Array(RW); F.cang = new Float32Array(RW);
    F.rowD = new Float32Array(RH); F.rowF = new Float32Array(RH); F.rowL = new Uint8Array(RH); F.rowS = new Uint8Array(RH); F.rowH = new Uint8Array(RH);
    F.colC = new Uint32Array(RH);   // sprites en bloques 2×2: los colores de la columna anterior
  }

  /* ---------------- Capa dinámica del piso: cadáveres, charcos, vidrio, sombras (todo con el dibujo de la vista de arriba) ---------------- */
  function buildOverlay(G) {
    var W = ACH.world, p = G.player;
    if (!F.ov) { F.ov = mk(F.OVW, F.OVH, true); F.ovg = F.ov.getContext('2d'); F.ovg.imageSmoothingEnabled = false; }
    var g = F.ovg, ox = Math.round(p.x - F.OVW / 2), oy = Math.round(p.y - F.OVH / 2);
    ox = Math.max(0, Math.min(W.W - F.OVW, ox)); oy = Math.max(0, Math.min(W.H - F.OVH, oy));
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, F.OVW, F.OVH);
    var RF = ACH.render.fp, i, z;
    // sombras de contacto bajo lo que está parado (zombis, perros, vendedores…)
    g.fillStyle = 'rgba(8,6,12,0.30)';
    function blob(x, y, rw) { var sx = Math.round(x - ox), sy = Math.round(y - oy); if (sx < -20 || sy < -10 || sx > F.OVW + 20 || sy > F.OVH + 10) return; g.beginPath(); g.ellipse(sx, sy, rw, rw * 0.42, 0, 0, TAU); g.fill(); }
    for (i = 0; i < G.zombies.length; i++) { z = G.zombies[i]; if (z.state !== 'muerto') blob(z.x, z.y, 7); }
    if (G.npcs) for (i = 0; i < G.npcs.dogs.length; i++) blob(G.npcs.dogs[i].x, G.npcs.dogs[i].y, 6);
    // cadáveres (el cuadro «dead» es de arriba: va pegado al piso)
    for (i = 0; i < G.zombies.length; i++) {
      z = G.zombies[i]; if (z.state !== 'muerto' || z.deadT < 0.12) continue;
      if (c3On() && ACH.cuerpos3d.P.corpses && z.deadT < 9.7 && Math.abs(z.x - p.x) + Math.abs(z.y - p.y) < ACH.cuerpos3d.P.far * 0.7) continue;   // el cuerpo 3D tendido
      var ds = null; try { ds = RF.deadSprite(z); } catch (e) { ds = null; }
      if (!ds) continue;
      g.globalAlpha = z.deadT > 9 ? Math.max(0, 10 - z.deadT) : 1;
      var dx = Math.round(z.x) - ox, dy = Math.round(z.y) - oy;
      if (z.flip) { g.save(); g.translate(dx, dy); g.scale(-1, 1); g.drawImage(ds, -ds.ax, -ds.ay); g.restore(); } else g.drawImage(ds, dx - ds.ax, dy - ds.ay);
    }
    g.globalAlpha = 1;
    try { if (ACH.inter && ACH.inter.drawGround) ACH.inter.drawGround(g, ox, oy); } catch (e) { warnOnce('inter.drawGround', e); }
    var DH = ACH.drawHooks;
    if (DH && DH.ground) for (i = 0; i < DH.ground.length; i++) { try { DH.ground[i](g, G, ox, oy); } catch (e) { warnOnce('ground' + i, e); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.setTransform(1, 0, 0, 1, 0, 0); }
    try { if (ACH.armas && ACH.armas.drawGround) ACH.armas.drawGround(g, ox, oy, G); } catch (e) { warnOnce('armas.drawGround', e); }
    var id; try { id = g.getImageData(0, 0, F.OVW, F.OVH); } catch (e) { F.ovd = null; return; }
    F.ovd = new Uint32Array(id.data.buffer); F.ovx = ox; F.ovy = oy;
  }

  /* ---------------- Mapa de luz en coordenadas de mundo (¼ de resolución), con el mismo relleno de render.js ---------------- */
  function buildLight(G) {
    var W = ACH.world, LW = Math.ceil(W.W / 4), LH = Math.ceil(W.H / 4);
    if (!F.lm || F.LW !== LW || F.LH !== LH) { F.LW = LW; F.LH = LH; F.lm = mk(LW, LH, true); F.lmg = F.lm.getContext('2d'); }
    var g = F.lmg, RF = ACH.render.fp;
    g.setTransform(0.25, 0, 0, 0.25, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = true;
    var ok = false;
    try { ok = RF.fillLight(g, G, 0, 0, W.W, W.H, { noAlex: false }); } catch (e) { warnOnce('fillLight', e); ok = false; }
    if (!ok) { g.fillStyle = '#b6b4c4'; g.fillRect(0, 0, W.W, W.H); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    var id; try { id = g.getImageData(0, 0, LW, LH); } catch (e) { F.lmd = null; return; }
    F.lmd = id.data;
  }

  /* =====================================================================================================
   *  Render
   * ===================================================================================================== */
  var STAT = { ms: 0, msAvg: 0, cols: 0, bills: 0, scr: 0, q: 1, prof: null };
  function mark(k, t) { if (P.prof) { var n = now(); (STAT.prof = STAT.prof || {})[k] = ((STAT.prof[k] || 0) * 0.9 + (n - t) * 0.1); return n; } return t; }
  function nightT() { var N = ACH.noche; return N && N.t > 0 ? Math.min(1, N.t) : 0; }
  function mixC(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  var FOG_DAY = [150, 148, 160], FOG_NIGHT = [20, 20, 34];
  var lastT = 0;

  function render(ctx, G) {
    var t0 = now();
    var dt = lastT ? Math.min(0.1, (t0 - lastT) / 1000) : 1 / 60; lastT = t0;
    var R = ACH.render, V = R.VIEW, W = ACH.world, p = G.player;
    try { if (ACH.noche && ACH.noche.update) ACH.noche.update(G); } catch (e) { warnOnce('noche', e); }
    // la primera persona realista (agreste.js, AGRESTE.md) dibuja el mismo cuadro con WebGL; si no puede, sigue el raycaster
    var AG = ACH.agreste, looked = false;
    if (AG && AG.on()) {
      look(dt); looked = true;
      if (AG.render(G, S)) { S.frame++; FX.parts.length = 0; STAT.ms = now() - t0; STAT.msAvg = STAT.msAvg ? STAT.msAvg * 0.93 + STAT.ms * 0.07 : STAT.ms; return; }
    }
    if (!B || B.world !== W || B.gen !== R.layers().ground) {
      if (!R.layers().ground && R.rebake) R.rebake();
      if (!build()) return false;
      F.ovd = null; F.lmd = null;
    }
    if (!looked) look(dt);
    S.frame++;
    // resolución
    if (!S.qInit) { S.qInit = true; S.q = P.qStart; }
    if (touchOn() && !S.qTouch) { S.qTouch = true; S.q = P.qStartTouch; }
    if (S.frame % 30 === 1) S.qCap = qCap(V);
    if (P.q <= 0 && S.q > S.qCap) S.q = S.qCap;
    var q = P.q > 0 ? P.q : S.q;
    var RW = Math.round(V.w * q), RH = Math.round(V.h * q);
    ensureBuf(RW, RH);
    // #world mide exactamente lo que el raycaster: el cuadro se copia 1:1 (sin estirarlo con filtro) y la lente de postfx.js
    // lo escala a la pantalla tratándolo como imagen fina (K = 1). render.js lo devuelve a VIEW×K al volver a la vista de arriba.
    var cvw = ctx.canvas;
    if (cvw.width !== RW || cvw.height !== RH) { cvw.width = RW; cvw.height = RH; }
    var tm = now();
    if (!F.lmd || S.frame % P.lightEvery === 0) buildLight(G);
    tm = mark('light', tm);
    if (!F.ovd || S.frame % P.ovEvery === 0) buildOverlay(G);
    tm = mark('overlay', tm);

    // ---- cámara ----
    var nt = nightT();
    var fog = mixC(FOG_DAY, FOG_NIGHT, nt), fogR = fog[0] | 0, fogG = fog[1] | 0, fogB = fog[2] | 0, fogC = 0xff000000 | (fogB << 16) | (fogG << 8) | fogR;
    var dead = G.state === 'dead' || p.hp <= 0;
    S.deadT = dead ? Math.min(1, S.deadT + dt * 2.2) : 0;
    var bob = 0, sway = 0;
    if (p.moving && !dead) { S.bobT += dt * (p.running ? 11 : 7.5); bob = Math.sin(S.bobT * 2) * P.bob * (p.running ? 1.5 : 1); sway = Math.cos(S.bobT) * 0.004; }
    else S.bobT = 0;
    var eye = Math.min(P.eye + 6, P.eye + (p.z || 0) * 0.5) + bob;
    eye = eye + (5 - eye) * S.deadT;
    var yaw = S.yaw + sway + (G.shakeX || 0) * 0.004;
    var cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    var focal = (RH / 2) / Math.tan(P.vfov * DEG / 2), tanH = (RW / 2) / focal;
    var hy = RH / 2 + (S.pitch + (G.shakeY || 0) + S.deadT * -40) * q;
    hdBudget = HD_BUDGET;
    var px = p.x, py = p.y, bk0 = dead ? 0 : P.back;
    if (bk0 > 0) {   // un poco detrás de los pies, si ahí no hay pared ni vehículo
      var bx0 = p.x - Math.cos(S.yaw) * bk0, by0 = p.y - Math.sin(S.yaw) * bk0;
      if (!(W.collideCircle && W.collideCircle(bx0, by0, 2))) { px = bx0; py = by0; }
    }
    LP = { px: px, py: py, c: cosY, s: sinY, f: focal, rw: RW, hy: hy, eye: eye };
    var i, x, y;
    for (x = 0; x < RW; x++) {
      var cx = (2 * (x + 0.5) / RW - 1) * tanH;
      F.rdx[x] = cosY - sinY * cx; F.rdy[x] = sinY + cosY * cx; F.cang[x] = Math.atan(cx);
    }
    var hyRow = Math.max(0, Math.ceil(hy - 0.5)), maxD = P.maxDist, fogN = P.fogNear, fogSpan = P.fogFar - P.fogNear, fogMax = P.fogMax;
    var fpH = 2 * tanH / RW, GK = B.ground.k || 1, smOn = P.smooth > 0, smS = P.smooth, halfAt = P.halfAt > 0 ? P.halfAt : 0;
    // los umbrales del filtro son de pantalla: a más resolución, el mismo texel cubre más px del raycaster (se escalan desde 1,5×)
    var qK = Math.max(1, q / 1.5), smAt = P.smoothAt * qK, smSprAt = P.smoothSprAt * qK;
    for (y = 0; y < RH; y++) {
      if (y < hyRow) { F.rowD[y] = 1e9; F.rowF[y] = 1; F.rowL[y] = 0; F.rowS[y] = 0; F.rowH[y] = 0; continue; }
      var d = eye * focal / (y + 0.5 - hy);
      F.rowD[y] = d;
      F.rowF[y] = d >= maxD ? 1 : Math.max(0, Math.min(fogMax, (d - fogN) / fogSpan));
      var fp = Math.max(d * fpH, d * d / (eye * focal) * 0.3) * GK;   // texels del piso (×2) por píxel
      F.rowL[y] = lvFor(fp);
      F.rowS[y] = smOn && fp * smAt < 1 ? 1 : 0;   // de cerca: piso filtrado
      F.rowH[y] = F.rowS[y] && halfAt && fp * halfAt <= 1 ? 1 : 0;   // muy de cerca: en bloques de 2×2
    }

    // ---- locales al lazo ----
    var buf = F.buf, zb = F.zb, rowD = F.rowD, rowF = F.rowF, rowL = F.rowL, rowS = F.rowS, rowH = F.rowH;
    var GT = B.ground, GM = [GT].concat(GT.m), GW = W.W, GH = W.H, GTW = GT.w, GTH = GT.h;
    var ovd = F.ovd, ovx = F.ovx, ovy = F.ovy, OVW = F.OVW, OVH = F.OVH, ovM = { w: OVW, h: OVH, d: ovd };
    var lmd = F.lmd, LW = F.LW, LH = F.LH, expo = P.expo * 255, expoK = expo / 65025;
    var sky = skyFor(nt), skd = sky.d;
    var kind = B.kind, walls = B.walls, COLS = B.COLS, ROWS = B.ROWS, T = B.T, calOpen = !(W.escaleraCerrada && W.escaleraCerrada());
    var calK = B.calK;

    // luz en un punto del mundo → [r, g, b] multiplicadores (0..~1.4)
    function lightAt(wx, wy, out) {
      if (!lmd) { out[0] = out[1] = out[2] = 0.85; return out; }
      var lx = (wx / 4) | 0, ly = (wy / 4) | 0;
      if (lx < 0) lx = 0; else if (lx >= LW) lx = LW - 1;
      if (ly < 0) ly = 0; else if (ly >= LH) ly = LH - 1;
      var li = (ly * LW + lx) * 4;
      out[0] = lmd[li] * expo / 65025; out[1] = lmd[li + 1] * expo / 65025; out[2] = lmd[li + 2] * expo / 65025;
      return out;
    }
    var LT = [0, 0, 0];

    // ---- piso de una columna, filas [y0, y1) ----
    // El piso se marca por columnas (lo que queda visible entre paredes y cajas) y se pinta después por filas (floorRows):
    // cada fila está a una distancia fija, así que recorre el suelo en línea recta y escribe la memoria en orden.
    var fm = F.fm; fm.fill(0);
    function floorSpan(x, y0, y1) {
      if (y0 < hyRow) y0 = hyRow;
      if (y1 > RH) y1 = RH;
      for (var yy = y0; yy < y1; yy++) fm[yy * RW + x] = 1;
    }
    function floorRows() {
      var GD = GT.d, LWm = LW - 1, LHm = LH - 1;
      for (var yy = hyRow; yy < RH; yy++) {
        var base = yy * RW, d = rowD[yy], f = rowF[yy], x, hx = rowH[yy], lastX = -9;
        if (f >= 0.999) { for (x = 0; x < RW; x++) if (fm[base + x]) { buf[base + x] = fogC; zb[base + x] = d; } continue; }
        // bloques de 2×2 (cada texel cubre ≥ halfAt px): las filas impares copian la de arriba donde las dos son piso
        if (hx && (yy & 1) && yy > hyRow && rowH[yy - 1]) {
          for (x = 0; x < RW; x++) { var ic = base + x; if (fm[ic] && fm[ic - RW] === 2) { buf[ic] = buf[ic - RW]; zb[ic] = d; fm[ic] = 0; } }
        }
        var wx = px + F.rdx[0] * d, wy = py + F.rdy[0] * d, dwx = (F.rdx[1] - F.rdx[0]) * d, dwy = (F.rdy[1] - F.rdy[0]) * d;
        var lv = rowL[yy], sm = rowS[yy], M = GM[lv] || GM[GM.length - 1], MD = M.d, MW = M.w, MH = M.h, fR = fogR * f, fG = fogG * f, fB = fogB * f, kf = 1 - f;
        var ovOk = ovd && lv < 3;
        for (x = 0; x < RW; x++, wx += dwx, wy += dwy) {
          var ii = base + x;
          if (!fm[ii]) continue;
          if (hx && (x & 1) && lastX === x - 1) { buf[ii] = buf[ii - 1]; zb[ii] = d; fm[ii] = 2; continue; }   // columnas impares: la de al lado
          var ix = wx | 0, iy = wy | 0;
          if (wx < 0) ix = 0; else if (ix >= GW) ix = GW - 1;
          if (wy < 0) iy = 0; else if (iy >= GH) iy = GH - 1;
          var c, tx, ty;
          if (sm) {   // de cerca: filtrado entre texels del piso ×2 (opaco: sin alfa)
            var fu = wx * GK - 0.5, fv = wy * GK - 0.5, x0 = Math.floor(fu), y0 = Math.floor(fv), ax = fu - x0, ay = fv - y0;
            if (smS > 1) { ax = (ax - 0.5) * smS + 0.5; ay = (ay - 0.5) * smS + 0.5; ax = ax < 0 ? 0 : ax > 1 ? 1 : ax; ay = ay < 0 ? 0 : ay > 1 ? 1 : ay; }
            var x1 = x0 + 1, y1 = y0 + 1;
            if (x0 < 0) x0 = 0; else if (x0 >= GTW) x0 = GTW - 1; if (x1 < 0) x1 = 0; else if (x1 >= GTW) x1 = GTW - 1;
            if (y0 < 0) y0 = 0; else if (y0 >= GTH) y0 = GTH - 1; if (y1 < 0) y1 = 0; else if (y1 >= GTH) y1 = GTH - 1;
            var c00 = GD[y0 * GTW + x0], c10 = GD[y0 * GTW + x1], c01 = GD[y1 * GTW + x0], c11 = GD[y1 * GTW + x1];
            var w00 = (1 - ax) * (1 - ay), w10 = ax * (1 - ay), w01 = (1 - ax) * ay, w11 = ax * ay;
            c = 0xff000000 | (((((c00 >>> 16) & 255) * w00 + ((c10 >>> 16) & 255) * w10 + ((c01 >>> 16) & 255) * w01 + ((c11 >>> 16) & 255) * w11) | 0) << 16)
              | (((((c00 >>> 8) & 255) * w00 + ((c10 >>> 8) & 255) * w10 + ((c01 >>> 8) & 255) * w01 + ((c11 >>> 8) & 255) * w11) | 0) << 8)
              | (((c00 & 255) * w00 + (c10 & 255) * w10 + (c01 & 255) * w01 + (c11 & 255) * w11) | 0);
          } else {
            tx = (wx * GK) >> lv; ty = (wy * GK) >> lv;
            if (wx < 0) tx = 0; else if (tx >= MW) tx = MW - 1;
            if (wy < 0) ty = 0; else if (ty >= MH) ty = MH - 1;
            c = MD[ty * MW + tx];
          }
          if (ovOk) {
            var ox = ix - ovx, oy = iy - ovy, o = 0, oa = 0;
            if (sm) {   // de cerca, la capa dinámica (cadáveres, charcos, vidrio) también filtrada: sin bloques gigantes a los pies
              var ofx = Math.floor(wx - 0.5) - ovx, ofy = Math.floor(wy - 0.5) - ovy;
              if (ofx >= 0 && ofy >= 0 && ofx + 1 < OVW && ofy + 1 < OVH) {
                var oi = ofy * OVW + ofx;
                if ((ovd[oi] | ovd[oi + 1] | ovd[oi + OVW] | ovd[oi + OVW + 1]) >>> 24) { o = bil(ovM, wx - ovx, wy - ovy, smS); oa = o >>> 24; }
              }
              ox = -1;
            }
            if (ox >= 0 && oy >= 0 && ox < OVW && oy < OVH) { o = ovd[oy * OVW + ox]; oa = o >>> 24; }
            {
              if (oa) {
                if (oa > 250) c = o;
                else { var k = oa / 255, ik = 1 - k; c = ((((c >>> 16) & 255) * ik + ((o >>> 16) & 255) * k) << 16) | ((((c >>> 8) & 255) * ik + ((o >>> 8) & 255) * k) << 8) | (((c & 255) * ik + (o & 255) * k) | 0); }
              }
            }
          }
          var r, g, b;
          if (lmd) {
            var lx = ix >> 2, ly = iy >> 2; if (lx > LWm) lx = LWm; if (ly > LHm) ly = LHm;
            var li = (ly * LW + lx) << 2;
            r = (c & 255) * lmd[li] * expoK; g = ((c >>> 8) & 255) * lmd[li + 1] * expoK; b = ((c >>> 16) & 255) * lmd[li + 2] * expoK;
          } else { r = (c & 255) * 0.85; g = ((c >>> 8) & 255) * 0.85; b = ((c >>> 16) & 255) * 0.85; }
          if (r > 255) r = 255; if (g > 255) g = 255; if (b > 255) b = 255;
          buf[ii] = 0xff000000 | (((b * kf + fB) | 0) << 16) | (((g * kf + fG) | 0) << 8) | ((r * kf + fR) | 0);
          zb[ii] = d; fm[ii] = 2; lastX = x;
        }
      }
    }
    // ---- un tramo vertical de pared texturada ----
    function wallSpan(x, ya, yb, t, h, tex, u, Lr, Lg, Lb, f, lit, litU) {
      if (ya < 0) ya = 0; if (yb > RH) yb = RH;
      if (yb <= ya) return;
      var step = t / focal, tk = tex.k || 1, lv = lvFor(step * tk);
      var M = lvOf(tex, lv), mw = M.w, mh = M.h, md = M.d;
      var kx = tk * mw / tex.w, ky = tk * mh / tex.h;   // px de mundo → texels de este nivel
      var tu = ((u * kx) | 0); if (tu >= mw) tu = mw - 1; if (tu < 0) tu = 0;
      var wsm = smOn && lv === 0 && step * tk * smAt < 1;
      // filtro de cerca: la mitad horizontal es la misma en toda la columna (u fijo) → se calcula una vez
      var cx0 = 0, cx1 = 0, cax = 0, cbx = 1;
      if (wsm) {
        var fu = u * kx - 0.5; cx0 = Math.floor(fu); cax = fu - cx0;
        if (smS > 1) { cax = (cax - 0.5) * smS + 0.5; cax = cax < 0 ? 0 : cax > 1 ? 1 : cax; }
        cbx = 1 - cax; cx1 = cx0 + 1;
        if (cx0 < 0) cx0 = 0; else if (cx0 >= mw) cx0 = mw - 1; if (cx1 >= mw) cx1 = mw - 1; if (cx1 < 0) cx1 = 0;
      }
      var nl = nt * 1.1, half = wsm && halfAt && step * tk * halfAt <= 1;
      for (var yy = ya; yy < yb; yy++) {
        if (half && ((yy - ya) & 1)) { var ih = yy * RW + x; buf[ih] = buf[ih - RW]; zb[ih] = t; continue; }   // bloques de 2×2: la fila de arriba
        var hh = eye - (yy + 0.5 - hy) * step;     // altura del píxel (px de mundo)
        var v = h - hh; if (v < 0) v = 0; else if (v >= h) v = h - 1;
        var tv = (v * ky) | 0; if (tv >= mh) tv = mh - 1;
        var c;
        if (wsm) {
          var fv = v * ky - 0.5, ry0 = Math.floor(fv), ay = fv - ry0;
          if (smS > 1) { ay = (ay - 0.5) * smS + 0.5; ay = ay < 0 ? 0 : ay > 1 ? 1 : ay; }
          var ry1 = ry0 + 1; if (ry0 < 0) ry0 = 0; if (ry1 >= mh) ry1 = mh - 1; if (ry0 >= mh) ry0 = mh - 1;
          var o0 = ry0 * mw, o1 = ry1 * mw, c00 = md[o0 + cx0], c10 = md[o0 + cx1], c01 = md[o1 + cx0], c11 = md[o1 + cx1], by = 1 - ay;
          c = (((((c00 >>> 16) & 255) * cbx + ((c10 >>> 16) & 255) * cax) * by + (((c01 >>> 16) & 255) * cbx + ((c11 >>> 16) & 255) * cax) * ay) << 16)
            | (((((c00 >>> 8) & 255) * cbx + ((c10 >>> 8) & 255) * cax) * by + (((c01 >>> 8) & 255) * cbx + ((c11 >>> 8) & 255) * cax) * ay) << 8)
            | ((((c00 & 255) * cbx + (c10 & 255) * cax) * by + ((c01 & 255) * cbx + (c11 & 255) * cax) * ay) | 0);
        } else c = md[tv * mw + tu];
        var ao = hh < 7 ? 0.62 + 0.38 * (hh / 7) : 1;
        var r = (c & 255) * Lr * ao, g = ((c >>> 8) & 255) * Lg * ao, b = ((c >>> 16) & 255) * Lb * ao;
        if (lit && nl > 0) { var lvv = lit.m[(v | 0) * lit.w + litU]; if (lvv) { var e = lvv / 255 * nl; r += lit.r * e; g += lit.g * e; b += lit.b * e; } }
        if (r > 255) r = 255; if (g > 255) g = 255; if (b > 255) b = 255;
        r += (fogR - r) * f; g += (fogG - g) * f; b += (fogB - b) * f;
        var ii = yy * RW + x;
        buf[ii] = 0xff000000 | ((b | 0) << 16) | ((g | 0) << 8) | (r | 0); zb[ii] = t;
      }
    }

    // ---- cajas cercanas (vehículos) ----
    var boxes = [], props = W.props, RF = R.fp;
    for (i = 0; i < props.length; i++) {
      var pr = props[i];
      var spr = null; try { spr = RF.curSpr(pr); } catch (e) { spr = null; }
      pr._fpSpr = spr;
      var ddx = pr.x - px, ddy = pr.y - py;
      if (ddx * ddx + ddy * ddy > maxD * maxD) { pr._fpBoxNow = null; continue; }
      var bx = boxOf(pr, spr);
      pr._fpBoxNow = bx;
      if (bx) boxes.push(bx);
    }
    var NB = boxes.length, bT = new Float32Array(NB + 1), bT2 = new Float32Array(NB + 1), bI = new Int16Array(NB + 1), bN = new Int8Array(NB + 1), nb;

    // ---- columnas ----
    var occ, LTw = [0, 0, 0];
    // tramos de pared muy cercanos de la columna par anterior (wp*) y de esta (wc*): cara, desde, hasta
    var wpK = F.wpK || (F.wpK = new Int32Array(16)), wpA = F.wpA || (F.wpA = new Int32Array(16)), wpB = F.wpB || (F.wpB = new Int32Array(16));
    var wcK = F.wcK || (F.wcK = new Int32Array(16)), wcA = F.wcA || (F.wcA = new Int32Array(16)), wcB = F.wcB || (F.wcB = new Int32Array(16));
    var wpN = 0, wcN = 0;
    for (x = 0; x < RW; x++) {
      var rdx = F.rdx[x], rdy = F.rdy[x];
      occ = RH;
      if (!(x & 1)) { wcN = 0; }
      // cajas que corta este rayo, ordenadas por distancia
      nb = 0;
      for (i = 0; i < NB; i++) {
        var bb = boxes[i], tmin = 0, tmax = maxD, nrm = -1, t1, t2, tn;
        if (Math.abs(rdx) < 1e-6) { if (px < bb.x0 || px > bb.x1) continue; }
        else {
          t1 = (bb.x0 - px) / rdx; t2 = (bb.x1 - px) / rdx; tn = 2;   // 2 = cara oeste, 3 = este
          if (t1 > t2) { var tt = t1; t1 = t2; t2 = tt; tn = 3; }
          if (t1 > tmin) { tmin = t1; nrm = tn; }
          if (t2 < tmax) tmax = t2;
        }
        if (Math.abs(rdy) < 1e-6) { if (py < bb.y0 || py > bb.y1) continue; }
        else {
          t1 = (bb.y0 - py) / rdy; t2 = (bb.y1 - py) / rdy; tn = 0;     // 0 = cara norte, 1 = sur
          if (t1 > t2) { var t3 = t1; t1 = t2; t2 = t3; tn = 1; }
          if (t1 > tmin) { tmin = t1; nrm = tn; }
          if (t2 < tmax) tmax = t2;
        }
        if (tmax < tmin || nrm < 0 || tmin <= 0.5) continue;
        var j = nb++;
        while (j > 0 && bT[j - 1] > tmin) { bT[j] = bT[j - 1]; bT2[j] = bT2[j - 1]; bI[j] = bI[j - 1]; bN[j] = bN[j - 1]; j--; }
        bT[j] = tmin; bT2[j] = tmax; bI[j] = i; bN[j] = nrm;
      }
      var bk = 0;
      // DDA por la grilla
      var mapX = Math.floor(px / T), mapY = Math.floor(py / T);
      var stepX = rdx < 0 ? -1 : 1, stepY = rdy < 0 ? -1 : 1;
      var adx = Math.abs(rdx) < 1e-9 ? 1e-9 : Math.abs(rdx), ady = Math.abs(rdy) < 1e-9 ? 1e-9 : Math.abs(rdy);
      var dX = T / adx, dY = T / ady;
      var sX = (rdx < 0 ? (px - mapX * T) : ((mapX + 1) * T - px)) / adx;
      var sY = (rdy < 0 ? (py - mapY * T) : ((mapY + 1) * T - py)) / ady;
      var prevK = -1, side, tHit;
      for (var guard = 0; guard < 400 && occ > 0; guard++) {
        if (sX < sY) { tHit = sX; sX += dX; mapX += stepX; side = 0; } else { tHit = sY; sY += dY; mapY += stepY; side = 1; }
        if (tHit > maxD) break;
        var cxl = mapX < 0 ? 0 : mapX >= COLS ? COLS - 1 : mapX, cyl = mapY < 0 ? 0 : mapY >= ROWS ? ROWS - 1 : mapY;
        var k = kind[cyl * COLS + cxl];
        if (k === calK && calOpen) k = -1;
        if (k < 0 || k === prevK) { prevK = k; continue; }
        prevK = k;
        // cajas más cerca que esta pared
        while (bk < nb && bT[bk] < tHit && occ > 0) { drawBox(x, bk); bk++; }
        if (occ <= 0) break;
        var wd = walls[k], h = wd.h;
        var top = hy - (h - eye) * focal / tHit, bot = hy + eye * focal / tHit;
        var yT = Math.ceil(top - 0.5), yB = Math.ceil(bot - 0.5);
        if (yB < occ) floorSpan(x, yB, occ);
        var yEnd = Math.min(yB, occ);
        if (yEnd > 0 && yT < yEnd) {
          var hx = px + rdx * tHit, hyw = py + rdy * tHit, nrmW, u, front;
          if (side === 0) nrmW = stepX > 0 ? 2 : 3; else nrmW = stepY > 0 ? 0 : 1;   // cara que mira al oeste / este / norte / sur
          front = (wd.front === nrmW) || wd.front === -1;
          if (nrmW === 1) u = hx - wd.x0;            // cara sur (se mira hacia el norte): oeste a la izquierda
          else if (nrmW === 0) u = wd.x1 - hx;       // cara norte (se mira hacia el sur): espejada para que los letreros se lean
          else if (nrmW === 3) u = wd.y1 - hyw;      // cara este (se mira hacia el oeste)
          else u = hyw - wd.y0;                      // cara oeste
          var tex = front ? wd.ftex : wd.stex, tw = tex.ww || tex.w;
          if (wd.wrap || u < 0 || u >= tw) { u = u % tw; if (u < 0) u += tw; }
          var lxw = hx + (nrmW === 2 ? -3 : nrmW === 3 ? 3 : 0), lyw = hyw + (nrmW === 0 ? -3 : nrmW === 1 ? 3 : 0);
          lightAt(lxw, lyw, LTw);
          var shadeK = side === 0 ? 0.86 : 1;
          var fW = (tHit >= maxD || wd.fog) ? 1 : Math.max(0, Math.min(fogMax, (tHit - fogN) / fogSpan));
          var lit = front && wd.lit ? wd.lit : null, litU = lit ? Math.min(lit.w - 1, Math.max(0, u | 0)) : 0;
          var wKey = k * 4 + nrmW, ya0 = Math.max(0, yT), wHalf = smOn && halfAt > 0 && (tHit / focal) * (tex.k || 1) * halfAt <= 1, cp = -1;
          // muy de cerca (bloques de 2×2): la columna impar copia de la de al lado lo que las dos tienen de la misma cara
          if (wHalf && (x & 1)) for (var pj = 0; pj < wpN; pj++) if (wpK[pj] === wKey) { cp = pj; break; }
          if (cp >= 0) {
            var c0 = Math.max(ya0, wpA[cp]), c1 = Math.min(yEnd, wpB[cp]);
            if (c1 > c0) {
              for (var yc = c0; yc < c1; yc++) { var icp = yc * RW + x; buf[icp] = buf[icp - 1]; zb[icp] = tHit; }
              if (ya0 < c0) wallSpan(x, ya0, c0, tHit, h, tex, u, LTw[0] * shadeK, LTw[1] * shadeK, LTw[2] * shadeK, fW, lit, litU);
              if (c1 < yEnd) wallSpan(x, c1, yEnd, tHit, h, tex, u, LTw[0] * shadeK, LTw[1] * shadeK, LTw[2] * shadeK, fW, lit, litU);
            } else wallSpan(x, yT, yEnd, tHit, h, tex, u, LTw[0] * shadeK, LTw[1] * shadeK, LTw[2] * shadeK, fW, lit, litU);
          } else wallSpan(x, yT, yEnd, tHit, h, tex, u, LTw[0] * shadeK, LTw[1] * shadeK, LTw[2] * shadeK, fW, lit, litU);
          if (wHalf && !(x & 1) && wcN < 16) { wcK[wcN] = wKey; wcA[wcN] = ya0; wcB[wcN] = yEnd; wcN++; }
        }
        if (yT < occ) occ = Math.max(0, yT);
      }
      while (bk < nb && occ > 0) { drawBox(x, bk); bk++; }
      if (!(x & 1)) { var swK = wpK, swA = wpA, swB = wpB; wpK = wcK; wpA = wcA; wpB = wcB; wcK = swK; wcA = swA; wcB = swB; wpN = wcN; wcN = 0; }
      if (occ > hyRow) floorSpan(x, hyRow, occ);
      // cielo
      var sEnd = Math.min(occ, hyRow);
      if (sEnd > 0) {
        var ang = yaw + F.cang[x], su = ((ang / TAU) * PW) % PW; if (su < 0) su += PW; su |= 0;
        for (y = 0; y < sEnd; y++) {
          var sv = (PHZ - (hy - y - 0.5) / q) | 0; if (sv < 0) sv = 0; else if (sv >= PH) sv = PH - 1;
          var ii2 = y * RW + x; buf[ii2] = skd[sv * PW + su]; zb[ii2] = 1e9;
        }
      }
    }
    tm = mark('walls', tm);
    floorRows();
    STAT.cols = RW;
    tm = mark('floor', tm);

    function drawBox(x, n) {
      var bb = boxes[bI[n]], t = bT[n], nrm = bN[n], st = bb.st, H = bb.H;
      var top = hy - (H - eye) * focal / t, bot = hy + eye * focal / t;
      var yT = Math.ceil(top - 0.5), yB = Math.ceil(bot - 0.5);
      if (yB < occ) floorSpan(x, yB, occ);
      var yEnd = Math.min(yB, occ);
      var hx = px + F.rdx[x] * t, hyw = py + F.rdy[x] * t, u;
      var longFace = bb.longX ? (nrm <= 1) : (nrm >= 2);
      if (longFace) {
        var span = bb.longX ? (bb.x1 - bb.x0) : (bb.y1 - bb.y0), pos = bb.longX ? (hx - bb.x0) : (hyw - bb.y0);
        var fr = pos / span; if (nrm === 0 || nrm === 3) fr = 1 - fr;   // el lado de atrás, espejado
        u = bb.u0 + fr * (bb.u1 - bb.u0);
      } else {   // las puntas: la franja del extremo del costado, estirada a lo ancho
        var espan = bb.longX ? (bb.y1 - bb.y0) : (bb.x1 - bb.x0), epos = bb.longX ? (hyw - bb.y0) : (hx - bb.x0), ef = Math.max(0, Math.min(0.999, epos / espan));
        u = (nrm === 2 || nrm === 0) ? bb.u0 + ef * bb.endW : bb.u1 - bb.endW + ef * bb.endW;
      }
      u = Math.max(0, Math.min(st.w - 0.01, u));
      lightAt(hx + (nrm === 2 ? -3 : nrm === 3 ? 3 : 0), hyw + (nrm === 0 ? -3 : nrm === 1 ? 3 : 0), LT);
      var sk = longFace ? 1 : 0.72, fB = Math.max(0, Math.min(fogMax, (t - fogN) / fogSpan));
      var Lr = LT[0] * sk, Lg = LT[1] * sk, Lb = LT[2] * sk;
      var tx2 = bb.tx || st, tk = tx2.k || 1;   // costado ×2 (Scale2x)
      var ya = Math.max(0, yT), step = t / focal, lv = lvFor(step * tk), M = lvOf(tx2, lv), kx = tk * M.w / tx2.w, ky = tk * M.h / tx2.h;
      var mu = Math.min(M.w - 1, (u * kx) | 0), bsm = smOn && lv === 0 && step * tk * smSprAt < 1;
      for (var yy = ya; yy < yEnd; yy++) {
        var hh = eye - (yy + 0.5 - hy) * step, v = bb.v0 + (H - hh); if (v < bb.v0) v = bb.v0; if (v >= st.ay) v = st.ay - 0.01;
        var mv = Math.min(M.h - 1, (v * ky) | 0), c = bsm ? bil(M, u * kx, v * ky, P.smoothSpr) : M.d[mv * M.w + mu];
        if ((c >>> 24) < 100) c = bb.roof;   // huecos del sprite (ventanas sin vidrio, bordes): color del techo
        var r = (c & 255) * Lr, g = ((c >>> 8) & 255) * Lg, b = ((c >>> 16) & 255) * Lb;
        if (r > 255) r = 255; if (g > 255) g = 255; if (b > 255) b = 255;
        r += (fogR - r) * fB; g += (fogG - g) * fB; b += (fogB - b) * fB;
        var ii = yy * RW + x; buf[ii] = 0xff000000 | ((b | 0) << 16) | ((g | 0) << 8) | (r | 0); zb[ii] = t;
      }
      var newOcc = Math.max(0, yT);
      if (eye > H) {   // de un salto se ve el techo: color plano hasta el borde de atrás
        var topFar = hy - (H - eye) * focal / bT2[n], yF = Math.max(0, Math.ceil(topFar - 0.5));
        var rc = bb.roof, rr = Math.min(255, (rc & 255) * Lr * 1.1), rg = Math.min(255, ((rc >>> 8) & 255) * Lg * 1.1), rb = Math.min(255, ((rc >>> 16) & 255) * Lb * 1.1);
        rr += (fogR - rr) * fB; rg += (fogG - rg) * fB; rb += (fogB - rb) * fB;
        var rcol = 0xff000000 | ((rb | 0) << 16) | ((rg | 0) << 8) | (rr | 0);
        for (var y2 = yF; y2 < Math.min(ya, occ); y2++) { var i3 = y2 * RW + x; buf[i3] = rcol; zb[i3] = t; }
        newOcc = Math.min(newOcc, yF);
      }
      if (newOcc < occ) occ = newOcc;
    }

    // ---- sprites (de cara a la cámara), con profundidad por píxel ----
    // cuerpos 3D (cuerpos3d.js): la misma cámara, el mismo búfer y la misma profundidad
    var C3 = c3On() ? ACH.cuerpos3d : null;
    if (C3) C3.begin(F.c3c = { RW: RW, RH: RH, focal: focal, hy: hy, eye: eye, px: px, py: py, cosY: cosY, sinY: sinY, buf: buf, zb: zb, q: q, dt: dt,
      fogR: fogR, fogG: fogG, fogB: fogB, fogN: fogN, fogSpan: fogSpan, fogMax: fogMax, ppx: p.x, ppy: p.y, t: G.clock || 0 });
    F.c3cam = C3 ? true : false; F.c3n = 0;
    var bills = collectBillboards(G, px, py, cosY, sinY, maxD, C3);
    STAT.bills = bills.length;
    tm = mark('collect', tm);
    var scr = 0;
    for (i = 0; i < bills.length; i++) {
      var bl = bills[i];
      var dxs = bl.x - px, dys = bl.y - py;
      var depth = dxs * cosY + dys * sinY;
      if (bl.m3d) {   // modelo 3D: se dibuja con su esqueleto (cuerpos3d.js)
        if (depth < -30 || depth > maxD) continue;
        lightAt(bl.x, bl.y, LT);
        try { C3.draw(bl.m3d, LT); } catch (e) { warnOnce('cuerpos3d', e); }
        bl.sd = depth; continue;
      }
      if (depth < (bl.zom ? 5 : 8) || depth > maxD) continue;   // lo que está dentro de la cámara no se dibuja (se vería como bloques gigantes)
      var lat = -dxs * sinY + dys * cosY, s = focal / depth;
      var sxc = RW / 2 + lat * s;
      var tex2 = bl.tex;
      if (!tex2 && bl.draw) { tex2 = scratchTex(bl, G); scr++; }
      if (!tex2) continue;
      var w = tex2.w, hgt = tex2.h, ax = tex2.ax, ay = tex2.ay;
      if (sxc + (w - ax) * s < 0 || sxc - (w) * s > RW) continue;
      var feetY = hy + (eye - (bl.z || 0)) * s;
      var left = bl.flip ? sxc - (w - ax) * s : sxc - ax * s, topY = feetY - ay * s;
      var X0 = Math.max(0, Math.floor(left)), X1 = Math.min(RW, Math.ceil(left + w * s));
      var cropRows = bl.crop === false ? hgt : Math.min(hgt, ay + (bl.below || 0));
      var Y0 = Math.max(0, Math.floor(topY)), Y1 = Math.min(RH, Math.ceil(topY + cropRows * s));
      if (X1 <= X0 || Y1 <= Y0) continue;
      lightAt(bl.x, bl.y, LT);
      var fS = Math.max(0, Math.min(fogMax, (depth - fogN) / fogSpan));
      var lr = LT[0] * (bl.lk || 1), lg = LT[1] * (bl.lk || 1), lb = LT[2] * (bl.lk || 1);
      if (bl.flash) { lr = lg = lb = 1.25; }
      // detalle: de cerca el arte HD de personajes (hd.js) o el sprite ×2 (Scale2x); de lejos sus mips
      var inv = 1 / s, src = tex2, kx = 1;
      if (inv < (bl.zom ? 1.8 : 0.75)) {
        var hdT = bl.canvas && bl.canvas.__hd ? sprHd(bl.canvas, tex2, bl.hv) : null;
        if (hdT) src = hdT;
        else if (inv < 0.75) { if (!tex2.x2) tex2.x2 = epx2(tex2); src = tex2.x2; }
        // muy de cerca (cada texel de esa textura > 2,5 px): otra pasada de Scale2x, que redondea las escaleras del pixel art
        if (src !== tex2 && inv / (src.w / w) < 0.4) { if (!src.x2) src.x2 = epx2(src, true); src = src.x2; }
      }
      if (src === tex2 && inv >= 1.5 && tex2.m.length) src = lvOf(tex2, inv < 3 ? 1 : 2);
      kx = src.w / w;
      var ssm = smOn && inv / kx * smSprAt < 1, smSp = P.smoothSpr;   // cada texel de esta textura cubre más de smoothAt px: filtro
      var sw = src.w, sd = src.d, sh2 = src.h, dith = bl.alpha !== undefined && bl.alpha < 1 ? bl.alpha : 1;
      var cr = colRange(src), ctA = cr.ct, cbA = cr.cb, rowK = s / kx;
      // muy de cerca (cada texel ≥ halfAt px), en bloques de 2×2: la columna impar reusa los colores de la par (colC; 0 = nada)
      // y la fila impar el de la fila de arriba. Donde la vecina no pintó (borde, algo delante), se calcula igual.
      var sHalf = ssm && halfAt > 0 && inv / kx * halfAt <= 1, colC = F.colC, pA = 0, pB = 0, pX = -9;
      for (x = X0; x < X1; x++) {
        var tu2 = ((x + 0.5 - left) * inv); if (bl.flip) tu2 = w - tu2;
        var su2 = (tu2 * kx) | 0; if (su2 < 0 || su2 >= sw) continue;
        var cT = ctA[su2]; if (cT < 0) continue;   // columna transparente entera
        var yA = Math.floor(topY + cT * rowK), yB = Math.ceil(topY + (cbA[su2] + 1) * rowK);
        if (yA < Y0) yA = Y0; if (yB > Y1) yB = Y1;
        var useCol = sHalf && (x & 1) && pX === x - 1, keep = sHalf && !(x & 1), prevC = 0;
        if (keep) { pX = x; pA = yA; pB = yB; }
        for (y = yA; y < yB; y++) {
          var ii3 = y * RW + x;
          if (zb[ii3] <= depth) { if (keep) colC[y] = 0; prevC = 0; continue; }
          if (dith < 1 && ((x + y) & 3) >= dith * 4) { if (keep) colC[y] = 0; prevC = 0; continue; }
          var cc;
          if (useCol && y >= pA && y < pB && colC[y]) cc = colC[y];
          else if (sHalf && prevC && ((y - yA) & 1)) cc = prevC;
          else {
            var fv2 = ((y + 0.5 - topY) * inv) * kx, sv2 = fv2 | 0; if (sv2 < 0 || sv2 >= sh2) { if (keep) colC[y] = 0; prevC = 0; continue; }
            var c2 = ssm ? bil(src, tu2 * kx, fv2, smSp) : sd[sv2 * sw + su2];
            if ((c2 >>> 24) < 128) { if (keep) colC[y] = 0; prevC = 0; continue; }
            var r2 = (c2 & 255) * lr, g2 = ((c2 >>> 8) & 255) * lg, b2 = ((c2 >>> 16) & 255) * lb;
            if (r2 > 255) r2 = 255; if (g2 > 255) g2 = 255; if (b2 > 255) b2 = 255;
            r2 += (fogR - r2) * fS; g2 += (fogG - g2) * fS; b2 += (fogB - b2) * fS;
            cc = 0xff000000 | ((b2 | 0) << 16) | ((g2 | 0) << 8) | (r2 | 0);
          }
          buf[ii3] = cc; zb[ii3] = depth; prevC = cc;
          if (keep) colC[y] = cc;
        }
      }
      bl.sx = sxc; bl.sy = topY; bl.sd = depth; bl.ss = s;
    }
    STAT.scr = scr;
    tm = mark('sprites', tm);
    if (B.wires && B.wires.length) drawWires(px, py, cosY, sinY, focal, hy, eye, RW, RH, fogR, fogG, fogB, fogN, fogSpan, fogMax);
    tm = mark('wires', tm);
    // ---- brillos de faroles de noche (aditivo, con profundidad) ----
    if (nt > 0.05) glows(G, px, py, cosY, sinY, focal, hy, eye, RW, RH, nt, q);

    // ---- a la pantalla ----
    tm = mark('glow', tm);
    F.vm3 = false;
    if (C3 && P.viewmodel && p.hp > 0 && G.state !== 'dead') { try { F.vm3 = vm3d(G, C3, lightAt, LT); } catch (e) { F.vm3 = false; warnOnce('vm3d', e); } }
    ctx.putImageData(F.img, 0, 0);   // 1:1, sin reescalar
    ctx.setTransform(RW / V.w, 0, 0, RH / V.h, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = false;
    var ssc = 1 / q;
    overlay2d(ctx, G, V, { focal: focal * ssc, hy: hy * ssc, cosY: cosY, sinY: sinY, eye: eye, px: px, py: py, W: V.w, H: V.h, nt: nt, bills: bills, q: q, dt: dt });
    tm = mark('present+2d', tm);
    // costo y resolución automática
    var ms = now() - t0;
    STAT.ms = ms; STAT.msAvg = STAT.msAvg ? STAT.msAvg * 0.93 + ms * 0.07 : ms; STAT.q = q;
    if (P.q <= 0) autoQ(ms);
  }
  var QSTEPS = [1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 3];
  // tope: los píxeles reales de #world en pantalla (no sirve calcular más de lo que se ve); en táctil, P.qMaxTouch
  function qCap(V) {
    var cv = document.getElementById('world'), cw = cv && cv.clientWidth ? cv.clientWidth : 0;
    var dpr = Math.min(window.devicePixelRatio || 1, 2), cap = cw ? cw * dpr / V.w : 3;
    if (touchOn()) cap = Math.min(cap, P.qMaxTouch);
    var best = QSTEPS[0];
    for (var i = 0; i < QSTEPS.length; i++) if (QSTEPS[i] <= cap + 0.13) best = QSTEPS[i];
    return best;
  }
  function autoQ(ms) {
    if (ms > 50) return;   // cuadros sueltos caros (horneado, arte HD nuevo, GC): no cuentan
    S.costN++; S.costAvg = S.costN < 20 ? ms : S.costAvg * 0.95 + ms * 0.05;
    if (S.settle > 0) { S.settle--; return; }
    var i = QSTEPS.indexOf(S.q); if (i < 0) i = QSTEPS.indexOf(2.25);
    var top = Math.max(0, QSTEPS.indexOf(S.qCap || 3));
    if (i > 0 && S.costAvg > P.costHi && S.costN > 30) { S.q = QSTEPS[i - 1]; S.settle = 120; S.costN = 0; }
    else if (i < top && S.costAvg < P.costLo && S.costN > 120) { S.q = QSTEPS[i + 1]; S.settle = 180; S.costN = 0; }
  }


  /* ---------------- Lo que se dibuja de cara a la cámara ---------------- */
  var lastZ = typeof WeakMap === 'function' ? new WeakMap() : null;
  function zFlip(z, sinY, cosY) {
    if (!lastZ) return !!z.flip;
    var L = lastZ.get(z), fl = L ? L.f : !!z.flip;
    if (L) { var lat = (z.x - L.x) * -sinY + (z.y - L.y) * cosY; if (lat > 0.05) fl = false; else if (lat < -0.05) fl = true; }
    lastZ.set(z, { x: z.x, y: z.y, f: fl });
    return fl;
  }
  function inFront(x, y, px, py, cosY, sinY, maxD, pad) {
    var dx = x - px, dy = y - py, dep = dx * cosY + dy * sinY;
    if (dep < -pad || dep > maxD) return false;
    return true;
  }
  function C3cam() { return F.c3c; }
  function c3On() { var C = ACH.cuerpos3d; return !!(C && C.P && C.P.on); }
  // ¿va en 3D? cerca y por delante, sin pasar el tope de modelos del cuadro (F.c3n se pone en 0 en cada render)
  function c3Near(x, y, px, py, cosY, sinY) { var C = ACH.cuerpos3d, dx = x - px, dy = y - py, dep = dx * cosY + dy * sinY; if (!C || dep >= C.P.far || dep <= -40 || F.c3n >= C.P.maxModels) return false; F.c3n++; return true; }
  function collectBillboards(G, px, py, cosY, sinY, maxD, C3) {
    var out = [], W = ACH.world, RF = ACH.render.fp, i, z, s;
    // props (lo que no es caja)
    for (i = 0; i < W.props.length; i++) {
      var pr = W.props[i];
      if (pr.coche) { if (ACH.coche && ACH.coche.v() === pr.coche) continue; pr._fpSpr = pr._spr; }   // los que se manejan (coche.js)
      if (pr._fpBoxNow || !pr._fpSpr) continue;
      if (!inFront(pr.x, pr.y, px, py, cosY, sinY, maxD, 40)) continue;
      s = pr._fpSpr; var tx = sprTex(s); if (!tx) continue;
      out.push({ x: pr.x, y: pr.y, z: pr.lift || 0, tex: tx, canvas: s, flip: false });
    }
    // zombis vivos
    for (i = 0; i < G.zombies.length; i++) {
      z = G.zombies[i];
      var c3z = C3 && c3Near(z.x, z.y, px, py, cosY, sinY) && !(z.state === 'muerto' && !C3.P.corpses);
      if (z.state === 'muerto' && (z.deadT >= 0.12 && !c3z || z.deadT >= 9.7)) continue;
      if (!inFront(z.x, z.y, px, py, cosY, sinY, maxD, c3z ? 40 : 20)) continue;
      var ghost = z.state === 'muerto';
      s = null; try { s = RF.zombieSprite(z, ghost); } catch (e) { s = null; }
      if (c3z) {
        var mi = null; try { mi = C3.forZombie(z, s, C3cam()); } catch (e) { mi = null; warnOnce('forZombie', e); }
        if (mi) { out.push({ x: z.x, y: z.y, m3d: mi, zom: z }); continue; }
        if (z.state === 'muerto' && z.deadT >= 0.12) continue;
      }
      if (!s) continue;
      var tz = sprTex(s); if (!tz) continue;
      var hv = 0; try { hv = RF.zVar ? RF.zVar(z) : 0; } catch (e) { hv = 0; }
      out.push({ x: z.x, y: z.y, z: z.z || 0, tex: tz, canvas: s, flip: zFlip(z, sinY, cosY), zom: z, flash: ghost, hv: hv });
    }
    // perros
    if (G.npcs) for (i = 0; i < G.npcs.dogs.length; i++) {
      var dg = G.npcs.dogs[i]; if (!inFront(dg.x, dg.y, px, py, cosY, sinY, maxD, 20)) continue;
      var ds = null; try { ds = RF.dogSprite(dg); } catch (e) { ds = null; }
      if (C3 && ds && ds.s && c3Near(dg.x, dg.y, px, py, cosY, sinY)) { var di = null; try { di = C3.forDog(dg, ds.s, C3cam()); } catch (e) { warnOnce('forDog', e); } if (di) { out.push({ x: dg.x, y: dg.y, m3d: di }); continue; } }
      if (ds && ds.s) { var tdg = sprTex(ds.s); if (tdg) out.push({ x: dg.x, y: dg.y, tex: tdg, canvas: ds.s, flip: !!ds.flip }); }
    }
    // gatos
    if (G.cats && ACH.inter && ACH.inter.drawCat) for (i = 0; i < G.cats.length; i++) {
      var ct = G.cats[i]; if (!inFront(ct.x, ct.y, px, py, cosY, sinY, Math.min(maxD, 420), 20)) continue;
      if (C3 && c3Near(ct.x, ct.y, px, py, cosY, sinY)) { var ci = null; try { ci = C3.forCat(ct, C3cam()); } catch (e) { warnOnce('forCat', e); } if (ci) { out.push({ x: ct.x, y: ct.y, m3d: ci }); continue; } }
      (function (ct) { out.push({ x: ct.x, y: ct.y, draw: function (g, cx, cy) { ACH.inter.drawCat(g, ct, cx, cy); } }); })(ct);
    }
    // Titina volando
    if (G.titina && G.titina.state !== 'hombro') {
      var ti = G.titina, tsp = null; try { tsp = RF.titina(Math.floor(ti.anim * 10)); } catch (e) { tsp = null; }
      var tmi = null; if (C3 && c3Near(ti.x, ti.y, px, py, cosY, sinY)) { try { tmi = C3.forTitina(ti, C3cam()); } catch (e) { warnOnce('forTitina', e); } }
      if (tmi) { out.push({ x: ti.x, y: ti.y, m3d: tmi }); tsp = null; }
      var ttx = sprTex(tsp);
      if (ttx) out.push({ x: ti.x, y: ti.y, z: (ti.z || 0) + 10, tex: ttx, canvas: tsp, flip: ti.state === 'volando' ? Math.sin(ti.ang) > 0 : false, crop: false });
    }
    // botín en el suelo (ícono que flota, como arriba)
    if (ACH.inv && ACH.inv.groundItems && ACH.inv.icon) {
      var gi = []; try { gi = ACH.inv.groundItems(); } catch (e) { gi = []; }
      for (i = 0; i < gi.length; i++) {
        var it = gi[i]; if (!inFront(it.x, it.y, px, py, cosY, sinY, 360, 10)) continue;
        var ic = null; try { ic = ACH.inv.icon(it.id); } catch (e) { ic = null; }
        var tic = sprTex(ic); if (!tic) continue;
        tic.ay = tic.h; tic.ax = tic.w >> 1;
        out.push({ x: it.x, y: it.y, z: (it.z || 0) + 2 + (Math.sin((it.t || 0) * 3.4) > 0.2 ? 1 : 0), tex: tic, canvas: ic, flip: false, lk: 1.25 });
      }
    }
    // objetos sueltos de armas.js (skate, bici, moto, carretilla…)
    var looseList = null; try { looseList = ACH.armas && ACH.armas.ysortItems ? ACH.armas.ysortItems(G) : null; } catch (e) { looseList = null; }
    if (looseList) for (i = 0; i < looseList.length; i++) {
      var li = looseList[i]; if (!li || typeof li.x !== 'number' || typeof li.draw !== 'function') continue;
      if (!inFront(li.x, li.y, px, py, cosY, sinY, 480, 10)) continue;
      if (C3 && li.loose && c3Near(li.x, li.y, px, py, cosY, sinY)) { var lm = null; try { lm = C3.forLoose(li.loose, C3cam()); } catch (e) { warnOnce('forLoose', e); } if (lm) { out.push({ x: li.x, y: li.y, m3d: lm }); continue; } }
      out.push({ x: li.x, y: li.y, draw: li.draw, below: 2 });
    }
    // ganchos del orden por y (vendedores, la historia de la Gambetta, fuego, señoras, gallinazos…): los que traen x
    var DH = ACH.drawHooks, tmp = [];
    if (DH && DH.ysort) for (i = 0; i < DH.ysort.length; i++) {
      var r = null; try { r = DH.ysort[i](G, tmp); } catch (e) { r = null; warnOnce('ysort' + i, e); }
      if (r && r.length) for (var j = 0; j < r.length; j++) {
        var o = r[j]; if (!o || typeof o.x !== 'number' || typeof o.y !== 'number' || typeof o.draw !== 'function') continue;
        if (o.a && o.a === G.player) continue;   // lo que va pegado a Alexander (mojado, quemándose) no se ve desde sus ojos
        if (o.flat3d) continue;   // un tablero caminable visto desde arriba (el puente de Barranco): parado sería una pared que tapa todo
        if (!inFront(o.x, o.y, px, py, cosY, sinY, 480, 20)) continue;
        if (o.m3d && C3 && o.m3d.kind === 'ave' && ACH.aves && ACH.aves.list) continue;   // los gallinazos van abajo, con los que vuelan
        if (o.m3d && C3 && c3Near(o.x, o.y, px, py, cosY, sinY)) { var tm = null; try { tm = C3.forTag(o, C3cam()); } catch (e) { warnOnce('forTag', e); } if (tm) { out.push({ x: o.x, y: o.y, m3d: tm }); continue; } }
        out.push({ x: o.x, y: o.y, draw: o.draw, below: 2 });
      }
    }
    if (ACH.nivel && ACH.nivel.drawables) { var nv = []; try { ACH.nivel.drawables(G, nv); } catch (e) { nv = []; } nv.forEach(function (o) {
      if (!o || typeof o.x !== 'number' || !o.draw) return;
      if (o.m3d && C3 && c3Near(o.x, o.y, px, py, cosY, sinY)) { var tm2 = null; try { tm2 = C3.forTag(o, C3cam()); } catch (e) { warnOnce('forTag', e); } if (tm2) { out.push({ x: o.x, y: o.y, m3d: tm2 }); return; } }
      out.push({ x: o.x, y: o.y, draw: o.draw }); }); }
    // aves en 3D: los gallinazos posados en los postes (entities.js) y los del Cerro (aves.js, también los que vuelan alto)
    if (C3) {
      var BL = (G.npcs && G.npcs.birds) || [];
      for (i = 0; i < BL.length; i++) { var bd = BL[i]; if (bd.state === 'gone' || !c3Near(bd.x, bd.y, px, py, cosY, sinY)) continue; var bi = null; try { bi = C3.forBird(bd, C3cam(), 'gallinazo'); } catch (e) { warnOnce('forBird', e); } if (bi) out.push({ x: bd.x, y: bd.y, m3d: bi }); }
      var AL = ACH.aves && ACH.aves.list ? ACH.aves.list : [];
      for (i = 0; i < AL.length; i++) { var av = AL[i]; if (av.state === 'gone' || (av.state === 'muerto' && av.deadT > 4) || !c3Near(av.x, av.y, px, py, cosY, sinY)) continue; var ai = null; try { ai = C3.forBird(av, C3cam(), 'gallinazo'); } catch (e) { warnOnce('forBird', e); } if (ai) out.push({ x: av.x, y: av.y, m3d: ai }); }
    }
    // de cerca a lejos: lo tapado se descarta con la prueba de profundidad antes de leer la textura
    out.sort(function (a, b) { return ((a.x - px) * cosY + (a.y - py) * sinY) - ((b.x - px) * cosY + (b.y - py) * sinY); });
    return out;
  }
  // Un dibujable con su propia función draw(g, cx, cy): se dibuja en un lienzo de prueba con los pies en (SX, SY) y se lee.
  var SW = 224, SH = 240, SX = 112, SY = 200;
  function scratchTex(bl, G) {
    if (!F.scr) { F.scr = mk(SW, SH, true); F.scg = F.scr.getContext('2d'); }
    var g = F.scg;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, SW, SH);
    try { bl.draw(g, Math.round(bl.x) - SX, Math.round(bl.y) - SY, G); } catch (e) { warnOnce('draw', e); return null; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    var id; try { id = g.getImageData(0, 0, SW, SH); } catch (e) { return null; }
    var d = new Uint32Array(id.data.buffer), x0 = SW, x1 = -1, y0 = SH, y1 = -1, x, y;
    for (y = 0; y < SH; y++) { var r = y * SW; for (x = 0; x < SW; x++) if (d[r + x] >>> 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; } }
    if (x1 < 0) return null;
    var w = x1 - x0 + 1, h = y1 - y0 + 1, o = new Uint32Array(w * h);   // recortado a lo que se pintó
    for (y = 0; y < h; y++) o.set(d.subarray((y + y0) * SW + x0, (y + y0) * SW + x0 + w), y * w);
    return { w: w, h: h, d: o, m: [], ax: SX - x0, ay: SY - y0 };
  }

  /* ---------------- Brillo de los faroles de noche ---------------- */
  function glows(G, px, py, cosY, sinY, focal, hy, eye, RW, RH, nt, q) {
    var RF = ACH.render.fp, LIGHTS = RF.lights(), buf = F.buf, zb = F.zb, clock = G.clock || 0;
    for (var i = 0; i < LIGHTS.length; i++) {
      var L = LIGHTS[i]; if (L.k !== 'lampLight' || !L.pr || !L.pr.top) continue;
      var a = 0; try { a = RF.lightS(L, nt) * RF.flickAt(L, clock); } catch (e) { a = nt; }
      if (L.pr.lampOut) a *= 0;
      if (!(a > 0.05)) continue;
      var wx = L.pr.x, wy = L.pr.y, hz = L.pr.y - L.pr.top.y - 4;
      var dx = wx - px, dy = wy - py, dep = dx * cosY + dy * sinY; if (dep < 8 || dep > P.maxDist) continue;
      var lat = -dx * sinY + dy * cosY, s = focal / dep, sx = RW / 2 + lat * s, sy = hy + (eye - hz) * s;
      var rad = Math.max(2, 26 * s * 0.5 + 3);
      var x0 = Math.max(0, Math.floor(sx - rad)), x1 = Math.min(RW, Math.ceil(sx + rad)), y0 = Math.max(0, Math.floor(sy - rad)), y1 = Math.min(RH, Math.ceil(sy + rad));
      var fade = Math.max(0, 1 - dep / P.maxDist) * a;
      for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) {
        var ii = y * RW + x; if (zb[ii] < dep - 6) continue;
        var ddx = (x - sx) / rad, ddy = (y - sy) / rad, d2 = ddx * ddx + ddy * ddy; if (d2 >= 1) continue;
        var k = (1 - d2) * (1 - d2) * fade, c = buf[ii];
        var r = (c & 255) + 255 * k, gg = ((c >>> 8) & 255) + 190 * k, b = ((c >>> 16) & 255) + 90 * k;
        buf[ii] = 0xff000000 | ((b > 255 ? 255 : b | 0) << 16) | ((gg > 255 ? 255 : gg | 0) << 8) | (r > 255 ? 255 : r | 0);
      }
    }
  }

  /* =====================================================================================================
   *  Capa 2D encima: mano con la guitarra, Titina en el hombro, mira, textos de golpe, marcas de Titina, mapita, avisos
   * ===================================================================================================== */
  var FX = { parts: [], texts: [], flash: 0 };
  function zGround(z) { try { return ACH.iso3d.zAt(z.x, z.y, z) || 0; } catch (e) { return 0; } }
  // las vistas de afuera realistas (AGRESTE.md) usan las mismas palabras y salpicaduras
  function outside() { try { return !!(ACH.iso3d && ACH.iso3d.real && ACH.iso3d.real()); } catch (e) { return false; } }
  function wrapFx() {
    var X = ACH.fx; if (!X || X.__fpWrapped) return;
    X.__fpWrapped = true;
    var bh = X.hit, bt = X.text;
    X.hit = function (G, z, nx, ny, kill, first) {
      var r = bh.apply(X, arguments);
      if (!active() && z && outside()) ACH.agreste.burst(z.x - nx * 3, z.y - ny * 3, zGround(z) + 15, nx, ny, kill);
      if (active() && z) {
        for (var i = 0; i < (kill ? 16 : 9); i++) {
          var a = Math.random() * TAU, sp = 30 + Math.random() * 70;
          FX.parts.push({ x: z.x - nx * 3, y: z.y - ny * 3, z: 14 + Math.random() * 6, vx: Math.cos(a) * sp * 0.5 - nx * 20, vy: Math.sin(a) * sp * 0.5 - ny * 20, vz: 20 + Math.random() * 60, t: 0, life: 0.35 + Math.random() * 0.3, col: i % 3 === 0 ? '#c8a070' : (i % 2 ? '#ffffff' : '#ffe9b0') });
        }
        var FXc = X.FX || {}, list = kill ? FXc.killText : FXc.hitText;
        if ((first || kill) && list && list.length) FX.texts.push({ x: z.x, y: z.y, z: 34, s: list[(Math.random() * list.length) | 0], t: 0, c: kill ? '#ff2e88' : '#ffe500' });
        if (ACH.agreste && ACH.agreste.on()) { ACH.agreste.burst(z.x - nx * 3, z.y - ny * 3, zGround(z) + 15, nx, ny, kill); ACH.agreste.hit(); if (ACH.agrUI) ACH.agrUI.hit(kill); }
        FX.flash = Math.max(FX.flash, kill ? 0.16 : 0.09);
        S.kick = 1;
      }
      return r;
    };
    X.text = function (x, y, str, color) {
      var r = bt.apply(X, arguments);
      if ((active() || outside()) && str !== undefined && str !== null) FX.texts.push({ x: x, y: y + 30, z: 30, s: String(str), t: 0, c: color || '#ffe500' });
      return r;
    };
  }
  function proj(o, wx, wy, wz) {
    var dx = wx - o.px, dy = wy - o.py, dep = dx * o.cosY + dy * o.sinY;
    if (dep < 4) return null;
    var lat = -dx * o.sinY + dy * o.cosY, s = o.focal / dep;
    return { x: o.W / 2 + lat * s, y: o.hy + (o.eye - wz) * s, s: s, d: dep };
  }
  var vmCache = {};
  function uiFont(weight, px) { return weight + ' ' + String(P.uiFont).replace(/^\s*\d+(\.\d+)?px\s*/, px + 'px '); }
  // arte de la mano/guitarra/Titina con detalle ×2 (Scale2x): se guarda el lienzo al doble y se dibuja a su tamaño de siempre
  function art2(c) {
    var t = texOf(c, 0, 0, c.width, c.height, 0), e = t ? epx2(t) : null;
    if (!e) return c;
    var o = mk(e.w, e.h), g = o.getContext('2d'), id = g.createImageData(e.w, e.h);
    new Uint32Array(id.data.buffer).set(e.d); g.putImageData(id, 0, 0);
    o.k = 2; return o;
  }
  function drawArt(ctx, img, x, y) {
    var k = img.k || 1, sm = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = true; try { ctx.imageSmoothingQuality = 'high'; } catch (e) { /* nada */ }
    ctx.drawImage(img, x, y, img.width / k, img.height / k);
    ctx.imageSmoothingEnabled = sm;
  }
  function overlay2d(ctx, G, V, o) {
    var p = G.player, dt = o.dt;
    // chispas y astillas del golpe (3D proyectadas)
    for (var i = FX.parts.length - 1; i >= 0; i--) {
      var q = FX.parts[i]; q.t += dt; if (q.t >= q.life) { FX.parts.splice(i, 1); continue; }
      q.x += q.vx * dt; q.y += q.vy * dt; q.vz -= 160 * dt; q.z = Math.max(0, q.z + q.vz * dt);
      var s = proj(o, q.x, q.y, q.z); if (!s) continue;
      var sz = Math.max(1, Math.min(4, s.s * 1.6));
      ctx.globalAlpha = 1 - q.t / q.life; ctx.fillStyle = q.col; ctx.fillRect(Math.round(s.x - sz / 2), Math.round(s.y - sz / 2), Math.ceil(sz), Math.ceil(sz));
    }
    ctx.globalAlpha = 1;
    // v0.19: Titina (titina.js): «^» sobre los zombis distraídos y «?» sobre los mareados (la vista de paloma se quitó)
    drawTit(ctx, G, o);
    // textos (¡PUM!, avisos de objetos)
    ctx.font = '8px Silkscreen, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (i = FX.texts.length - 1; i >= 0; i--) {
      var tx = FX.texts[i]; tx.t += dt; if (tx.t > 0.9) { FX.texts.splice(i, 1); continue; }
      var st = proj(o, tx.x, tx.y, tx.z + tx.t * 20); if (!st) continue;
      ctx.globalAlpha = tx.t > 0.6 ? 1 - (tx.t - 0.6) / 0.3 : 1;
      var fs = Math.max(10, Math.min(20, Math.round(st.s * 9)));
      ctx.font = uiFont(700, fs);
      ctx.fillStyle = '#131015'; ctx.fillText(tx.s, Math.round(st.x) + 1, Math.round(st.y) + 1);
      ctx.fillStyle = tx.c; ctx.fillText(tx.s, Math.round(st.x), Math.round(st.y));
    }
    ctx.globalAlpha = 1; ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
    // destello del golpe
    if (FX.flash > 0) { ctx.fillStyle = 'rgba(255,250,235,' + Math.min(0.35, FX.flash * 2).toFixed(3) + ')'; ctx.fillRect(0, 0, V.w, V.h); FX.flash -= dt; }
    // viñeta (de noche cierra más)
    vignette(ctx, V, 0.30 + 0.35 * o.nt);
    // mano, guitarra, Titina
    if (P.viewmodel && p.hp > 0 && G.state !== 'dead') viewmodel(ctx, G, V, o);
    if (P.crosshair && G.state === 'playing' && p.hp > 0) crosshair(ctx, G, V, o);
    if (G.state === 'playing') prompt(ctx, G, V);
    if (P.minimap && G.state !== 'title') minimap(ctx, G, V, o);
    if (G.state === 'dead') { ctx.fillStyle = 'rgba(120,0,20,' + (0.35 * S.deadT).toFixed(3) + ')'; ctx.fillRect(0, 0, V.w, V.h); }
    if (G.debugOn) {
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(V.w - 150, V.h - 40, 148, 36);
      ctx.fillStyle = '#9fffa0'; ctx.font = '8px monospace';
      ctx.fillText('1P ' + STAT.ms.toFixed(1) + 'ms q' + STAT.q + ' bb' + STAT.bills + ' scr' + STAT.scr, V.w - 146, V.h - 28);
      ctx.fillText('yaw:' + (S.yaw / DEG).toFixed(0) + '/' + S.pitch.toFixed(0), V.w - 146, V.h - 16);
    }
  }
  var vignC = null;
  function vignette(ctx, V, a) {
    if (!vignC || vignC.width !== V.w || vignC.height !== V.h) {
      vignC = mk(V.w, V.h); var g = vignC.getContext('2d');
      var gr = g.createRadialGradient(V.w / 2, V.h / 2, V.h * 0.35, V.w / 2, V.h / 2, V.h * 0.95);
      gr.addColorStop(0, 'rgba(8,6,14,0)'); gr.addColorStop(1, 'rgba(8,6,14,1)');
      g.fillStyle = gr; g.fillRect(0, 0, V.w, V.h);
    }
    ctx.globalAlpha = Math.min(1, a); ctx.drawImage(vignC, 0, 0); ctx.globalAlpha = 1;
  }
  function drawTit(ctx, G, o) {
    var t = G.clock || 0;
    for (var i = 0; i < G.zombies.length; i++) {
      var z = G.zombies[i]; if (z.state === 'muerto' || z.social || (!(z.titDistT > 0) && !(z.titConfT > 0))) continue;
      var s = proj(o, z.x, z.y, 40); if (!s || s.x < 4 || s.x > o.W - 4) continue;
      var x = Math.round(s.x), y = Math.round(Math.max(8, Math.min(o.H - 12, s.y))), dist = z.titDistT > 0;
      ctx.fillStyle = '#131015'; if (dist) ctx.fillRect(x - 2, y - 7, 7, 6); else ctx.fillRect(x - 1, y - 8, 5, 10);
      ctx.fillStyle = dist ? '#ffe500' : (Math.floor(t * 6) % 2 ? '#ff2e88' : '#ffd0e4');
      if (dist) { var hy = y - 4 - Math.round(Math.abs(Math.sin(t * 7)) * 2); ctx.fillStyle = '#ff2e88'; ctx.fillRect(x + 1, hy, 1, 1); ctx.fillRect(x, hy + 1, 1, 1); ctx.fillRect(x + 2, hy + 1, 1, 1); ctx.fillRect(x - 1, hy + 2, 1, 1); ctx.fillRect(x + 3, hy + 2, 1, 1); }
      else { ctx.fillRect(x, y - 7, 3, 1); ctx.fillRect(x + 2, y - 6, 1, 2); ctx.fillRect(x + 1, y - 4, 1, 2); ctx.fillRect(x + 1, y, 1, 1); }
    }
  }
  function crosshair(ctx, G, V, o) {
    var p = G.player, cx = Math.round(V.w / 2), cy = Math.round(V.h / 2 + 0), hot = false;
    var CF = ACH.ent && ACH.ent.CFG, rng = (CF && CF.atkRange || 24) + 10;
    for (var i = 0; i < G.zombies.length && !hot; i++) {
      var z = G.zombies[i]; if (z.state === 'muerto' || z.social) continue;
      var dx = z.x - p.x, dy = z.y - p.y, d = Math.sqrt(dx * dx + dy * dy); if (d > rng) continue;
      var a = Math.atan2(dy, dx) - S.yaw; while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU;
      if (Math.abs(a) < 0.9) hot = true;
    }
    var col = hot ? '#ffe500' : '#ff2e88';
    ctx.fillStyle = 'rgba(19,16,21,0.75)';
    ctx.fillRect(cx - 5, cy - 1, 4, 3); ctx.fillRect(cx + 2, cy - 1, 4, 3); ctx.fillRect(cx - 1, cy - 5, 3, 4); ctx.fillRect(cx - 1, cy + 2, 3, 4);
    ctx.fillStyle = col;
    ctx.fillRect(cx - 4, cy, 3, 1); ctx.fillRect(cx + 2, cy, 3, 1); ctx.fillRect(cx, cy - 4, 1, 3); ctx.fillRect(cx, cy + 2, 1, 3);
    // resortera / molotov tensándose (clic derecho mantenido): barrita bajo la mira; llena = alcance máximo, amarilla
    var sl = G.sling;
    if (sl && sl.charging) {
      var bw = 17, bx = cx - 8, by = cy + 8, c = Math.max(0, Math.min(1, sl.c || 0)), lit = !(sl.light > 0);
      ctx.fillStyle = 'rgba(19,16,21,0.75)'; ctx.fillRect(bx - 1, by - 1, bw + 2, 4);
      ctx.fillStyle = !lit ? '#ff8a2e' : c >= 1 ? '#ffe500' : '#ff2e88';
      ctx.fillRect(bx, by, Math.round(bw * (lit ? c : 1)), 2);
    }
  }
  // «E agarrar skate» bajo la mira: la tecla en su casilla amarilla y el resto con la letra del HUD, a la resolución del raycaster
  // (12 px lógicos ≈ 27 px reales a 2,25×). Se traduce entero antes de partirlo (idioma.js traduce el fillText solo si está completo).
  function prompt(ctx, G, V) {
    var A = ACH.armas, s = null;
    try { s = A && A.prompt ? A.prompt() : null; } catch (e) { s = null; }
    if (!s || (ACH.touch && ACH.touch.on)) return;
    try { var tS = ACH.i18n && ACH.i18n.tr ? ACH.i18n.tr(s) : null; if (tS) s = tS; } catch (e) { /* nada */ }
    var m = /^(\S{1,3})\s+(.+)$/.exec(s), key = m ? m[1] : '', rest = m ? m[2] : s;
    ctx.save();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = uiFont(600, 12);
    var tw = Math.ceil(ctx.measureText(rest).width);
    ctx.font = uiFont(700, 10);
    var kw = key ? Math.max(12, Math.ceil(ctx.measureText(key).width) + 6) : 0;
    var padX = 6, gap = key ? 5 : 0, h = 20, w = padX * 2 + kw + gap + tw;
    var x0 = Math.round(V.w / 2 - w / 2), y0 = Math.round(V.h * 0.68), cy = y0 + h / 2;
    ctx.globalAlpha = 0.9; ctx.fillStyle = '#131015'; ctx.fillRect(x0, y0, w, h);
    ctx.globalAlpha = 1; ctx.fillStyle = '#2ad4e6';
    ctx.fillRect(x0, y0, w, 1); ctx.fillRect(x0, y0 + h - 1, w, 1); ctx.fillRect(x0, y0, 1, h); ctx.fillRect(x0 + w - 1, y0, 1, h);
    if (key) {
      var kx = x0 + padX, ky = Math.round(cy - 6.5);
      ctx.fillStyle = '#ffe500'; ctx.fillRect(kx, ky, kw, 13);
      ctx.fillStyle = '#8a7a00'; ctx.fillRect(kx, ky + 12, kw, 1);
      ctx.fillStyle = '#131015'; ctx.textAlign = 'center'; ctx.fillText(key, kx + kw / 2, cy);
      ctx.textAlign = 'left';
    }
    ctx.font = uiFont(600, 12);
    var rx = x0 + padX + kw + gap;
    ctx.fillStyle = '#000000'; ctx.globalAlpha = 0.6; ctx.fillText(rest, rx + 0.5, cy + 0.5);
    ctx.globalAlpha = 1; ctx.fillStyle = '#f2f2f2'; ctx.fillText(rest, rx, cy);
    ctx.restore();
  }
  // Mapita que gira con la mirada (arriba = adonde miras): el suelo horneado, zombis, la escalera al cerro
  function minimap(ctx, G, V, o) {
    var R = ACH.render, ground = R.layers().ground; if (!ground) return;
    var W = ACH.world, p = G.player, r = 30, cx = V.w - r - 8, cy = r + 24, sc = 0.32;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.closePath();
    ctx.fillStyle = '#131015'; ctx.fill();
    ctx.clip();
    ctx.translate(cx, cy); ctx.rotate(-S.yaw - Math.PI / 2); ctx.scale(sc, sc);
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = 0.85;
    ctx.drawImage(ground, -p.x, -p.y);
    ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false;
    for (var i = 0; i < G.zombies.length; i++) {
      var z = G.zombies[i]; if (z.state === 'muerto') continue;
      var dx = z.x - p.x, dy = z.y - p.y; if (dx * dx + dy * dy > 160 * 160) continue;
      ctx.fillStyle = z.state === 'perseguir' || z.state === 'atacar' ? '#ff2e88' : '#e05a5a';
      ctx.fillRect(dx - 6, dy - 6, 12, 12);
    }
    var E = W.GB && W.GB.escalera;
    if (E) { var ex = (E.x0 + E.x1) / 2 - p.x, ey = E.y - 8 - p.y, ed = Math.sqrt(ex * ex + ey * ey), lim = (r - 4) / sc; if (ed > lim) { ex *= lim / ed; ey *= lim / ed; } ctx.fillStyle = '#ffe500'; ctx.fillRect(ex - 9, ey - 9, 18, 18); }
    ctx.restore();
    ctx.strokeStyle = '#ff2e88'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, r + 0.5, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#f2f2f2'; ctx.beginPath(); ctx.moveTo(cx, cy - 4); ctx.lineTo(cx - 3, cy + 3); ctx.lineTo(cx + 3, cy + 3); ctx.closePath(); ctx.fill();
    // norte
    var na = -S.yaw - Math.PI / 2 - Math.PI / 2, nx = cx + Math.cos(na) * (r - 5), ny = cy + Math.sin(na) * (r - 5);
    ctx.font = uiFont(700, 10); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#131015'; ctx.fillText('N', Math.round(nx) + 1, Math.round(ny) + 1); ctx.fillStyle = '#ffe500'; ctx.fillText('N', Math.round(nx), Math.round(ny));
    ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
  }

  /* ---------------- La guitarra en la mano (pixel art horneado una vez por color) ---------------- */
  function colors() { var A = ACH.aspecto; try { return A && A.colors ? A.colors() : null; } catch (e) { return null; } }
  function shadeHex(hex, k) {
    var h = String(hex || '#a86e38').replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    function f(v) { return Math.max(0, Math.min(255, Math.round(k < 1 ? v * k : v + (255 - v) * (k - 1)))); }
    return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
  }
  // Guitarra de garrote: la caja arriba (el lado que pega), el mástil baja hasta la mano, el clavijero abajo. 52 × 156 px de arte.
  // crack 0 sana … 3 casi rota (la misma cuenta de armas.js).
  function guitarArt(col, crack) {
    var key = col + '|' + crack; if (vmCache[key]) return vmCache[key];
    var w = 52, h = 156, c = mk(w, h), g = c.getContext('2d'), cx = 26;
    var wood = col, dark = shadeHex(col, 0.62), dark2 = shadeHex(col, 0.45), light = shadeHex(col, 1.28), out = '#1c1418';
    function ell(y, rx, ry, fill) { g.fillStyle = fill; for (var yy = -ry; yy <= ry; yy++) { var xx = Math.round(rx * Math.sqrt(Math.max(0, 1 - (yy * yy) / (ry * ry)))); g.fillRect(cx - xx, y + yy, xx * 2, 1); } }
    // caja: cadera ancha arriba, cintura, hombro abajo (hacia el mástil)
    ell(26, 23, 21, out); ell(60, 17, 15, out);
    ell(26, 22, 20, wood); ell(60, 16, 14, wood);
    g.fillStyle = wood; g.fillRect(cx - 14, 40, 28, 10);
    // aro (canto) a la derecha, en sombra: da volumen
    g.fillStyle = dark2; for (var yy = 10; yy < 72; yy++) { var rx = yy < 46 ? Math.round(22 * Math.sqrt(Math.max(0, 1 - Math.pow((yy - 26) / 20, 2)))) : Math.round(16 * Math.sqrt(Math.max(0, 1 - Math.pow((yy - 60) / 14, 2)))); if (rx > 2) g.fillRect(cx + rx - 3, yy, 3, 1); }
    g.fillStyle = light; g.fillRect(cx - 18, 16, 3, 16); g.fillRect(cx - 13, 52, 2, 10); g.fillRect(cx - 10, 9, 8, 2);
    // filete y boca
    ell(48, 8, 7, '#e6d6b0'); ell(48, 7, 6, '#3a2418'); ell(48, 6, 5, '#0e0a0c');
    // puente y cuerdas
    g.fillStyle = out; g.fillRect(cx - 9, 18, 18, 5); g.fillStyle = '#4a2c1c'; g.fillRect(cx - 8, 19, 16, 3); g.fillStyle = '#efe4c8'; g.fillRect(cx - 7, 22, 14, 1);
    // golpeador
    g.fillStyle = dark; g.fillRect(cx + 6, 52, 8, 9); g.fillRect(cx + 8, 50, 5, 2);
    // mástil (diapasón oscuro, trastes) hasta el clavijero
    g.fillStyle = out; g.fillRect(cx - 5, 68, 10, 72);
    g.fillStyle = '#3a2418'; g.fillRect(cx - 4, 68, 8, 72);
    g.fillStyle = '#5a3a26'; g.fillRect(cx + 2, 68, 2, 72);
    g.fillStyle = '#d2c296'; for (var f = 74; f < 136; f += 6) g.fillRect(cx - 4, f, 8, 1);
    g.fillStyle = '#f0f0f6'; for (var st = 0; st < 3; st++) g.fillRect(cx - 3 + st * 3, 20, 1, 122);
    g.fillStyle = '#ffffff'; g.fillRect(cx - 1, 90, 1, 1); g.fillRect(cx - 1, 102, 1, 1);
    // clavijero y clavijas
    g.fillStyle = out; g.fillRect(cx - 7, 138, 14, 18); g.fillStyle = dark; g.fillRect(cx - 6, 139, 12, 16); g.fillStyle = light; g.fillRect(cx - 5, 140, 2, 14);
    g.fillStyle = '#d8d0b8'; for (var k = 0; k < 3; k++) { g.fillRect(cx - 11, 141 + k * 5, 4, 2); g.fillRect(cx + 7, 141 + k * 5, 4, 2); }
    // rajaduras (guitarra gastada)
    if (crack > 0) {
      g.fillStyle = '#0e0a0c';
      var cr = [[cx - 12, 10, 1, 9], [cx - 11, 18, 1, 6], [cx - 10, 23, 2, 1], [cx + 8, 30, 1, 10], [cx + 9, 39, 1, 5], [cx - 4, 58, 1, 8], [cx + 12, 8, 1, 7], [cx - 15, 30, 1, 8]];
      for (var r = 0; r < Math.min(cr.length, crack * 3); r++) g.fillRect(cr[r][0], cr[r][1], cr[r][2], cr[r][3]);
      if (crack >= 3) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(cx - 22, 6, 44, 40); }
    }
    vmCache[key] = art2(c); return vmCache[key];
  }
  // Mano derecha cerrada sobre el mástil (vista desde arriba), con el antebrazo y la manga a rayas del polo. 34 × 64.
  function handArt(skin, sleeveA, sleeveB) {
    var key = 'h' + skin + sleeveA + sleeveB; if (vmCache[key]) return vmCache[key];
    var c = mk(34, 64), g = c.getContext('2d'), sk = skin, skD = shadeHex(skin, 0.72), skL = shadeHex(skin, 1.18), out = '#1c1418';
    g.fillStyle = out; g.fillRect(4, 0, 26, 30); g.fillRect(7, 28, 22, 36);
    g.fillStyle = sk; g.fillRect(5, 1, 24, 28);
    g.fillStyle = skL; g.fillRect(6, 2, 10, 2); g.fillRect(6, 8, 10, 2); g.fillRect(6, 14, 10, 2);
    g.fillStyle = skD; g.fillRect(5, 6, 24, 1); g.fillRect(5, 12, 24, 1); g.fillRect(5, 18, 24, 1); g.fillRect(23, 1, 6, 28);   // dedos
    g.fillStyle = sk; g.fillRect(2, 18, 6, 8); g.fillStyle = skD; g.fillRect(2, 25, 6, 1);   // pulgar
    g.fillStyle = sk; g.fillRect(8, 29, 20, 9); g.fillStyle = skD; g.fillRect(22, 29, 6, 9);     // muñeca
    for (var y = 38; y < 64; y += 5) { g.fillStyle = ((y - 38) / 5) % 2 ? sleeveB : sleeveA; g.fillRect(8, y, 20, 5); }
    g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(21, 38, 7, 26);
    vmCache[key] = art2(c); return vmCache[key];
  }
  // Titina asomada en el hombro izquierdo: cabeza y cuello tornasol, mirando hacia el centro. 22 × 24.
  function titinaArt(col) {
    var key = 't' + col; if (vmCache[key]) return vmCache[key];
    var c = mk(24, 26), g = c.getContext('2d');
    function px(x, y, w, h, f) { g.fillStyle = f; g.fillRect(x, y, w, h); }
    var base = col || '#8e939b', dk = shadeHex(base, 0.68), lt = shadeHex(base, 1.22), out = '#1c1418';
    px(5, 12, 14, 14, out); px(6, 13, 12, 13, base); px(14, 13, 4, 13, dk);             // cuello y pecho
    px(7, 13, 11, 3, '#4f8f78'); px(7, 16, 11, 3, '#8a5a96'); px(12, 13, 3, 6, '#6fb09a');  // tornasol
    px(6, 2, 13, 12, out); px(7, 3, 11, 10, base); px(8, 3, 6, 3, lt);                    // cabeza
    px(15, 5, 3, 3, '#e8742e'); px(16, 6, 1, 1, out); px(15, 5, 1, 1, '#ffd0a0');         // ojo
    px(18, 7, 2, 2, '#f2ece4'); px(18, 9, 5, 2, '#b88a7a'); px(22, 9, 1, 2, out);         // cera y pico
    px(4, 18, 4, 8, dk); px(4, 18, 1, 8, out);                                            // ala
    vmCache[key] = art2(c); return vmCache[key];
  }
  // La mano, la guitarra y Titina en 3D (cuerpos3d.viewmodel), con las mismas claves del barrido que la versión plana.
  // Pasa los puntos de la vista lógica (480 × 270, mano en 0,74 del ancho) al espacio de cámara a la profundidad D.
  function vm3d(G, C3, lightAt, LT) {
    var p = G.player, A = ACH.armas, col = colors() || {}, w = null;
    try { w = A && A.weapon ? A.weapon(p) : null; } catch (e) { w = null; }
    var kind = w ? (w.kind || 'guitar') : (p.held ? 'held' : 'none');
    if (kind !== 'guitar' && kind !== 'punch' && kind !== 'skate' && kind !== 'escoba') return false;   // lo que se empuja o se carga sigue plano
    var V = ACH.render.VIEW, fl = focalLogical(), cxv = V.w / 2, cyv = V.h / 2;
    var CF = ACH.ent && ACH.ent.CFG || {}, dur = (p.atkW && p.atkW.dur) || CF.atkDur || 0.27;
    var k = p.atkT >= 0 ? Math.min(1, p.atkT / dur) : -1;
    var mv = p.moving ? (p.running ? 1.5 : 1) : 0, clock = G.clock || 0;
    var bobX = Math.sin(S.bobT) * 3 * mv, bobY = Math.abs(Math.cos(S.bobT)) * 3 * mv, breathe = Math.sin(clock * 1.6) * 1.2;
    function cam(sx, sy, D) { return [(sx - cxv) / fl * D, D, -(sy - cyv) / fl * D]; }
    var o = { kind: kind, skin: col.piel || '#a8714c', sA: col.poloA || '#1f2f66', sB: col.poloB || '#e6e6e0', guitar: col.guitarra || '#a86e38', crack: 0, light: null };
    var hand, rot, D;
    if (kind !== 'punch') {   // la guitarra, el skate o la escoba: el mismo barrido
      var gs = 0; try { gs = kind === 'guitar' && A && A.guitarState ? (A.guitarState(p) | 0) : 0; } catch (e) { gs = 0; }
      if (w && w.dur) dur = w.dur;
      k = p.atkT >= 0 ? Math.min(1, p.atkT / dur) : -1;
      o.crack = Math.max(0, Math.min(3, gs));
      // ang: giro en el plano de la pantalla (+ = la caja a la derecha); pit: la caja se aleja (−) o se acerca (+); yw: barre en profundidad
      var ang = 0.5, dx = 0, dy = 0, pit = -0.55, yw = -0.15; D = 11;
      if (k >= 0) {
        if (k < 0.28) { var a1 = k / 0.28, e1 = a1 * a1; ang = 0.5 + 0.55 * e1; dx = 22 * e1; dy = -14 * e1; pit = -0.55 + 0.75 * e1; yw = -0.15 - 0.35 * e1; }
        else if (k < 0.62) { var a2 = (k - 0.28) / 0.34, e = a2 * a2 * (3 - 2 * a2); ang = 1.05 - 2.6 * e; dx = 22 - 190 * e; dy = -14 + 18 * Math.sin(e * Math.PI); pit = 0.2 - 1.25 * e; yw = -0.5 + 1.1 * e; D = 11 + 4 * Math.sin(e * Math.PI); }
        else { var a3 = (k - 0.62) / 0.38, e3 = 1 - (1 - a3) * (1 - a3); ang = -1.55 + 2.05 * e3; dx = -168 + 168 * e3; dy = 4 - 4 * e3; pit = -1.05 + 0.5 * e3; yw = 0.6 - 0.75 * e3; }
      }
      if (p.running && k < 0) { ang += 0.12; dy += 6; pit -= 0.15; }
      dx += S.kick * -4; dy += S.kick * 3;
      hand = cam(V.w * 0.73 + bobX + dx, V.h - 16 + bobY + breathe + dy, D);
      rot = [yw, pit, ang];
    } else {   // el puño: sale hacia el centro y adelante
      var pk = k >= 0 ? Math.sin(Math.min(1, k * 1.6) * Math.PI) : 0;
      D = 8 + pk * 6;
      hand = cam(V.w * 0.68 + bobX - pk * 70, V.h - 36 + bobY + breathe - pk * 40, D);
      rot = [0.25 + pk * 0.2, 0.35 - pk * 0.3, -0.2];
    }
    o.hand = hand; o.rot = rot;
    o.elbow = [hand[0] + 4.5, hand[1] - 7.5, hand[2] - 5];   // el codo atrás, abajo y a la derecha
    lightAt(p.x, p.y, LT); o.light = LT;
    if (p.bird && G.titina && G.titina.state === 'hombro') {
      var look = Math.floor(clock / 2.3) % 4 === 3 ? 0.9 : Math.sin(clock * 0.7) * 0.25 - 0.25, tb = Math.sin(clock * 2.2) * 1.5 + bobY * 0.6;
      var tp = cam(40 - bobX * 0.4, V.h + 12 + tb, 24);
      o.titina = { col: col.titina, t: clock, lat: tp[0], dep: tp[1], h: tp[2], look: look, yaw: -2.0 };
    }
    return C3.viewmodel(o);
  }
  function viewmodel(ctx, G, V, o) {
    var p = G.player, A = ACH.armas, col = colors() || {}, w = null;
    try { w = A && A.weapon ? A.weapon(p) : null; } catch (e) { w = null; }
    var kind = w ? (w.kind || 'guitar') : (p.held ? 'held' : 'none');
    var CF = ACH.ent && ACH.ent.CFG || {}, dur = (p.atkW && p.atkW.dur) || CF.atkDur || 0.27;
    var k = p.atkT >= 0 ? Math.min(1, p.atkT / dur) : -1;
    var mv = p.moving ? (p.running ? 1.5 : 1) : 0;
    var bobX = Math.sin(S.bobT) * 3 * mv, bobY = Math.abs(Math.cos(S.bobT)) * 3 * mv;
    var breathe = Math.sin((G.clock || 0) * 1.6) * 1.2;
    S.kick = Math.max(0, S.kick - o.dt * 6);
    var SC = 1.5, skin = col.piel || '#a8714c', sA = col.poloA || '#1f2f66', sB = col.poloB || '#e6e6e0';
    // pose: ang = giro del garrote (0 = parado; + = la caja hacia la derecha). Reposo 0.62; se levanta atrás, barre a la izquierda, vuelve.
    var ang = 0.62, dx = 0, dy = 0;
    if (k >= 0) {
      if (k < 0.28) { var a1 = k / 0.28, e1 = a1 * a1; ang = 0.62 + 0.45 * e1; dx = 22 * e1; dy = -14 * e1; }
      else if (k < 0.62) { var a2 = (k - 0.28) / 0.34, e = a2 * a2 * (3 - 2 * a2); ang = 1.07 - 2.55 * e; dx = 22 - 190 * e; dy = -14 + 18 * Math.sin(e * Math.PI); }
      else { var a3 = (k - 0.62) / 0.38, e3 = 1 - (1 - a3) * (1 - a3); ang = -1.48 + 2.1 * e3; dx = -168 + 168 * e3; dy = 4 - 4 * e3; }
    }
    if (p.running && k < 0) { ang += 0.12; dy += 6; }
    dx += S.kick * -4; dy += S.kick * 3;
    var hx = V.w * 0.74 + bobX + dx, hy = V.h + 4 + bobY + breathe + dy;   // la mano (pivote)
    if (F.vm3) kind = 'vm3';   // ya va en 3D (vm3d), con Titina
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (kind === 'guitar') {
      var gs = 0; try { gs = A && A.guitarState ? (A.guitarState(p) | 0) : 0; } catch (e) { gs = 0; }
      var gimg = guitarArt(col.guitarra || '#a86e38', Math.max(0, Math.min(3, gs)));
      // estela del barrido (dos copias tenues detrás)
      if (k >= 0.3 && k < 0.66) {
        for (var gh = 1; gh <= 2; gh++) {
          var ee = Math.max(0, (k - 0.28 - gh * 0.06) / 0.34), e2 = ee * ee * (3 - 2 * ee);
          ctx.save(); ctx.globalAlpha = 0.18 / gh;
          ctx.translate(V.w * 0.74 + 22 - 190 * e2, V.h + 4 - 14 + 18 * Math.sin(e2 * Math.PI)); ctx.rotate(1.07 - 2.55 * e2); ctx.scale(SC, SC);
          drawArt(ctx, gimg, -26, -146); ctx.restore();
        }
      }
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang); ctx.scale(SC, SC);
      drawArt(ctx, gimg, -26, -146);
      ctx.restore();
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang * 0.35); ctx.scale(SC, SC);
      drawArt(ctx, handArt(skin, sA, sB), -17, -14);
      ctx.restore();
    } else if (kind === 'punch') {   // sin guitarra: el puño
      var pk = k >= 0 ? Math.sin(Math.min(1, k * 1.6) * Math.PI) : 0;
      ctx.translate(V.w * 0.66 + bobX - pk * 60, V.h + 6 + bobY - pk * 30); ctx.rotate(-0.25 - pk * 0.3); ctx.scale(SC * 1.2, SC * 1.2);
      drawArt(ctx, handArt(skin, sA, sB), -17, -20);
    } else if (p.held && kind !== 'vm3') {   // lo que va en la mano (skate, escoba, tele…): su sprite grande, con la mano debajo
      var hs = heldSprite(p.held.id);
      if (hs) { ctx.save(); ctx.translate(hx, hy - 10); ctx.rotate((ang - 0.62) * 0.6 + 0.2); var sc = Math.min(3, 90 / Math.max(hs.width, hs.height)); ctx.scale(sc, sc); ctx.drawImage(hs, -hs.width / 2, -hs.height); ctx.restore(); }
      ctx.save(); ctx.translate(hx, hy); ctx.scale(SC, SC); drawArt(ctx, handArt(skin, sA, sB), -17, -14); ctx.restore();
    }
    ctx.restore();
    // Titina en el hombro izquierdo (se asoma; de vez en cuando voltea la cabeza)
    if (p.bird && G.titina && G.titina.state === 'hombro' && kind !== 'vm3') {
      var ti = titinaArt(col.titina), tb = Math.sin((G.clock || 0) * 2.2) * 1.5 + bobY * 0.6, look = Math.floor((G.clock || 0) / 2.3) % 4 === 3;
      ctx.save(); ctx.imageSmoothingEnabled = false;
      ctx.translate(26 - bobX * 0.4, V.h - 22 + tb); ctx.scale(look ? -2 : 2, 2); drawArt(ctx, ti, -12, -13);
      ctx.restore();
    }
  }
  function heldSprite(id) {
    var A = ACH.armas, d = A && A.defs && A.defs[id], sp = ACH.sprites && ACH.sprites.props;
    var s = d && sp ? sp[d.spr] : null;
    if (Array.isArray(s)) s = s[0];
    if (s && s.width) return s;
    try { var ic = ACH.inv && ACH.inv.icon ? ACH.inv.icon(id) : null; if (ic && ic.width) return ic; } catch (e) { /* nada */ }
    return null;
  }

  /* ---------------- Instalar ---------------- */
  // AGRESTE.md: en una computadora con mouse o un celular con tarjeta gráfica, quien nunca escogió vista empieza en la primera persona realista
  function byDefault() {
    try {
      if (!ACH.agreste || !ACH.agreste.able() || (ACH.iso3d && ACH.iso3d.want())) return false;
      // con mouse, o un teléfono/tableta (con sus controles: tactil.js); un celular con muy poca memoria sigue en la vista de arriba
      var mouse = !!window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches, finger = !!window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      if (!mouse && !finger) return false;
      if (finger && navigator.deviceMemory && navigator.deviceMemory < 3) return false;
      if (!ACH.agreste.gpu()) return false;   // dibuja el procesador: la vista de arriba
      return true;
    } catch (e) { return false; }
  }
  function install() {
    if (S.pick) { S.pick = false; S.on = S.def = byDefault(); }
    wrapInput(); wrapFx();
    try { if (document.fonts && document.fonts.load) { document.fonts.load(uiFont(600, 12)); document.fonts.load(uiFont(700, 10)); } } catch (e) { /* nada */ }
    if (S.on && /[?&]vista=(1p|1|fp|primera|3p|tp|tercera)\b/i.test(location.search || '')) { try { if (ACH.iso3d && ACH.iso3d.want && ACH.iso3d.want() && !/[?&]iso=/.test(location.search || '')) ACH.iso3d.set(false); } catch (e) { /* nada */ } }
    if (ACH.levelHooks) ACH.levelHooks.push(function (id) {
      B = null;
      var G = G0(); if (G && G.player) { if (active()) { S.yaw = yawFromDir(G.player.dir); G.player.fpYaw = S.yaw; } else delete G.player.fpYaw; }
      syncPostfx(); syncHint();
      if (document.body) document.body.classList.toggle('vista-1p', active());
    });
    if (ACH.lienzo && ACH.lienzo.onRebake) ACH.lienzo.onRebake(function () { B = null; F.ovd = null; F.lmd = null; });
    syncPostfx();
    if (document.body) document.body.classList.toggle('vista-1p', active());
    syncHint();
    setInterval(syncHint, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install); else install();
  window.addEventListener('load', function () { wrapInput(); wrapFx(); syncPostfx(); });

  function stats() { return { on: S.on, active: active(), yaw: +(S.yaw / DEG).toFixed(1), pitch: +S.pitch.toFixed(1), q: STAT.q, ms: +STAT.ms.toFixed(2), msAvg: +STAT.msAvg.toFixed(2), bills: STAT.bills, scratch: STAT.scr, locked: isLocked(), buildMs: B ? B.ms : null, walls: B ? B.walls.length : 0, sea: B && B.sea ? B.sea.map(function (y) { return Math.round(y / DEG); }) : [], cranes: SKYCFG.cranes, prof: STAT.prof ? JSON.parse(JSON.stringify(STAT.prof, function (k, v) { return typeof v === 'number' ? +v.toFixed(2) : v; })) : null }; }
  ACH.primera = { project: project, tp: tp, tercera: tercera, aimNow: aimNow, on: function () { return S.on; }, active: active, levelOk: levelOk, set: set, toggle: toggle, step: step, render: render, P: P, S: S, stats: stats,
    look: function (yawDeg, pitch) { var G = G0(); if (G && G.player) { S.lpx = G.player.x; S.lpy = G.player.y; } if (typeof yawDeg === 'number') S.yaw = yawDeg * DEG; if (typeof pitch === 'number') S.pitch = pitch; return stats(); } };
  // para agreste.js: los cables y hacia dónde queda el mar
  ACH.primera.wires = function (lotH) {
    var W = ACH.world, T = W.T; if (!W.poles) return [];
    return buildWires(W, ACH.render.fp, { walls: W.LOTS.map(function (f) { var h = 48; try { h = lotH(f); } catch (e) { h = 48; } return { lot: f.id, h: h }; }) });
  };
  ACH.primera.sea = function () { var g = ACH.render.layers().ground; return g ? skyConfig(ACH.world, g).sea : []; };
  ACH.primera.FX = FX;
  ACH.primera._tex = function (c) { return sprCache ? sprCache.get(c) : null; };   // QA
  ACH.debug = ACH.debug || {};
  ACH.debug.primera = function (on) { if (on !== undefined) set(on); return stats(); };
})();
