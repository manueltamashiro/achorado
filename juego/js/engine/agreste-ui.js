/* ACHORADO — js/engine/agreste-ui.js → ACH.agrUI: la interfaz de supervivencia y el sigilo de la primera persona realista (AGRESTE.md).
 *
 *  1. TEMA: mientras la vista realista está escogida, <html> lleva «agr» y suelta «px» (css/agreste.css en lugar de css/pixel-ui.css).
 *  2. HUD: casi nada en pantalla. Abajo a la derecha, los signos vitales en anillos que se apagan cuando están llenos; abajo a la izquierda,
 *     el GPS; un punto al centro; la tecla de lo que tienes a la mano; de dónde vino el golpe; el ojo del sigilo.
 *  3. SIGILO: C se agacha. Agachado: más lento, los ojos más abajo, no corre, te ven a menos distancia (menos todavía entre la maleza)
 *     y el primer golpe a uno que no te ha visto pega más fuerte. ESPACIO salta (con el mouse capturado, el guitarrazo es el clic).
 *  4. TÍTULO: la calle de fondo, en vivo, con una cámara lenta.
 *  Las vistas 2D y 3D realistas (iso3d.js, AGRESTE.md «Las otras vistas») usan el mismo tema, HUD y título; el sigilo y sus teclas son solo de la
 *  primera persona. Con el píxel de siempre (CLÁSICO, sin tarjeta gráfica) nada de esto existe. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var P = { crouchSpd: 0.56, crouchSee: 0.62, coverSee: 0.40, sneakMul: 2.5, fadeAfter: 4, gps: 62, touchX: 2.3, touchY: 1.5 };
  var AG = function () { return ACH.agreste; };
  function outside() { var I = ACH.iso3d; return !!(I && I.real && I.real()); }   // 2D o 3D realistas
  function wantUI() { var A = AG(); return !!(A && (A.want() || outside())); }
  function live() { var A = AG(), G = ACH.G; return !!(A && A.on() && G && G.player); }
  function call(o, f) { try { return o && typeof o[f] === 'function' ? o[f].apply(o, Array.prototype.slice.call(arguments, 2)) : undefined; } catch (e) { return undefined; } }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function dlgOn() { return !!call(ACH.dialogo, 'active'); }
  function invOpen() { return !!call(ACH.inv, 'isOpen'); }
  function free() { var G = ACH.G; return !!(G && G.state === 'playing' && !dlgOn() && !invOpen()); }

  /* ---------------- 1. tema ---------------- */
  var root = document.documentElement, hadPx = null, themed = false;
  function theme() {
    var w = wantUI(); if (w === themed) return;
    themed = w;
    if (hadPx === null) hadPx = root.classList.contains('px');
    root.classList.toggle('agr', w); root.classList.toggle('px', !w && hadPx);
    if (!w) { stand(); if (H) H.root.classList.remove('on'); }
  }

  /* ---------------- 3. sigilo ---------------- */
  function pl() { return ACH.G && ACH.G.player; }
  function stand() { var p = pl(); if (p) p.agacha = false; }
  function crouch(b) { var p = pl(); if (!p || p.hp <= 0) return; p.agacha = b === undefined ? !p.agacha : !!b; if (p.agacha) call(ACH.tuto, 'hecho', 'agr.agacha'); }
  // input.js pregunta aquí por cada tecla ya traducida: en esta vista ESPACIO salta y C se agacha (fuera de diálogos y menús)
  function key(code, isDown) {
    if (!live() || !free()) return code;
    if (code === 'Space') { if (isDown && pl().agacha) { stand(); return null; } return 'KeyC'; }
    if (code === 'KeyC') {
      if (isDown) { var q = pl(); if (q.running && q.moving && !(q.dashT > 0)) call(ACH.equipo, 'barrida'); else crouch(); }   // corriendo: barrida (equipo.js)
      return null;
    }
    if (isDown && (code === 'ShiftLeft' || code === 'ShiftRight')) stand();
    return code;
  }
  function cover(p) { var A = AG(); return !!(A && A.cover && A.cover(p.x, p.y)); }
  // entities.js: cuánto camina y a qué distancia lo ven
  function spdMul(p) { return p.agacha ? P.crouchSpd : 1; }
  function seeMul(p) { return p.agacha ? (p.agrCover ? P.coverSee : P.crouchSee) : 1; }
  // golpe callado: agachado y contra uno que no lo ha visto
  function sneak(G, z) {
    var p = G.player; if (!p.agacha || z.boss || z.jefe || !(z.state === 'deambular' || z.state === 'investigar')) return 1;
    if (ACH.fx && ACH.fx.text) ACH.fx.text(z.x, z.y - 34, '¡CALLADITO!', '#d8e6c8');
    return P.sneakMul;
  }

  /* ---------------- 2. HUD ---------------- */
  var FONT = '';   // la de css/agreste.css (--agr-f)
  var H = null, R0 = 21, LEN = 2 * Math.PI * R0;
  var ICON = {
    vida: '<path d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.4-7 10-7 10z"/>',
    aire: '<path d="M12 4v8M12 12c-1 0-2 .8-2 2v3c0 2-1.4 3-3 3s-3-1-3-3c0-4 2-8 4-9 1.500-.6 2 .6 2 2M12 12c1 0 2 .8 2 2v3c0 2 1.400 3 3 3s3-1 3-3c0-4-2-8-4-9-1.500-.6-2 .6-2 2"/>',
    guit: '<path d="M20 4l-7.500 7.500M18 3.500L20.500 6M12.800 8.600c-2-1.400-4-.8-4.700 1-.5 1.200-1.600 1.500-2.700 2-2.200 1-2.500 4-.6 6 2 1.900 5 1.600 6-.6.500-1.100.8-2.200 2-2.700 1.800-.7 2.400-2.700 1-4.700"/><circle cx="9.200" cy="14.800" r="1.300"/>',
    sabor: '<path d="M9 18V6l10-2v11"/><circle cx="6.700" cy="18" r="2.300"/><circle cx="16.700" cy="15" r="2.300"/>',
    titi: '<path d="M3 13c4 0 5-6 9-6 2 0 3 1 3.500 2L20 10l-3.500 1.500C16 16 13 18 9 18l-4 2 1.500-3.500"/><circle cx="12.800" cy="9.800" r=".6"/>'
  };
  function gauge(id) { return '<div class="ag-g ag-' + id + '"><svg viewBox="0 0 50 50"><circle class="b" cx="25" cy="25" r="' + R0 + '"/><circle class="v" cx="25" cy="25" r="' + R0 + '" stroke-dasharray="' + LEN.toFixed(1) + '" transform="rotate(-90 25 25)"/><svg x="13" y="13" width="24" height="24" viewBox="0 0 24 24" class="i">' + ICON[id] + '</svg></svg></div>'; }
  function build() {
    if (H) return H;
    var st = document.getElementById('stage'); if (!st) return null;
    var d = document.createElement('div'); d.id = 'agHud'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<canvas class="ag-cv"></canvas><div class="ag-dot"></div><svg class="ag-charge" viewBox="0 0 50 50"><circle cx="25" cy="25" r="' + R0 + '" stroke-dasharray="' + LEN.toFixed(1) + '" transform="rotate(-90 25 25)"/></svg>' +
      '<div class="ag-mark"></div><div class="ag-dir"></div>' +
      '<div class="ag-use"><kbd></kbd><span></span></div>' +
      '<div class="ag-eye"><svg viewBox="0 0 48 28"><path class="o" d="M3 14C10 4 38 4 45 14C38 24 10 24 3 14Z"/><circle class="p" cx="24" cy="14" r="6"/><path class="x" d="M8 24L40 4"/></svg></div>' +
      '<div class="ag-vit">' + ['titi', 'sabor', 'guit', 'aire', 'vida'].map(gauge).join('') + '</div>' +
      '<div class="ag-gps"><canvas width="248" height="248"></canvas><i></i></div>';
    st.insertBefore(d, document.getElementById('hud'));
    H = { root: d, cv: d.querySelector('.ag-cv'), dot: d.querySelector('.ag-dot'), chg: d.querySelector('.ag-charge'), chgC: d.querySelector('.ag-charge circle'), mark: d.querySelector('.ag-mark'), dir: d.querySelector('.ag-dir'), use: d.querySelector('.ag-use'), eye: d.querySelector('.ag-eye'), gps: d.querySelector('.ag-gps canvas'), g: {}, v: {} };
    ['titi', 'sabor', 'guit', 'aire', 'vida'].forEach(function (k) { var e = d.querySelector('.ag-' + k); H.g[k] = { el: e, c: e.querySelector('.v'), v: -1, at: 0 }; });
    return H;
  }
  function cls(e, c, b) { if (!!e['_' + c] !== !!b) { e['_' + c] = !!b; e.classList.toggle(c, !!b); } }
  function setG(k, v, t, low, hot) {   // un anillo: se enciende cuando cambia, se apaga si está lleno y quieto
    var g = H.g[k], q = Math.round(clamp(v, 0, 1) * 200);
    if (q !== g.v) { g.v = q; g.c.style.strokeDashoffset = (LEN * (1 - q / 200)).toFixed(1); g.at = t; }
    cls(g.el, 'quiet', q >= 200 && t - g.at > P.fadeAfter); cls(g.el, 'low', low); cls(g.el, 'hot', hot);
  }
  var looked = false;
  var hpWas = null, dirT = 0, dirA = 0, seen = 0, frameN = 0;
  function hud(G, t, dt) {
    var p = G.player, C = (ACH.ent && ACH.ent.CFG) || {}, S = ACH.primera.S, out = !live(), vy = out ? ACH.iso3d.C.yaw * Math.PI / 180 - Math.PI / 2 : S.yaw, playing = G.state === 'playing' && !invOpen(), h = build(); if (!h) return;
    cls(h.root, 'on', G.state === 'playing' || G.state === 'intro'); cls(h.root, 'dlg', dlgOn() || G.state === 'intro'); cls(h.root, 'inv', invOpen()); cls(h.root, 'out', out);
    // signos vitales
    setG('vida', p.hp / (C.hpMax || 100), t, p.hp < 35); setG('aire', p.stamina / (C.staminaMax || 100), t, p.exhausted || p.stamina < (C.atkCost || 10));
    var gu = p.guitar, gs = +call(ACH.armas, 'guitarState', p) || 0; setG('guit', gu ? gu.dur / gu.max : 0, t, gs >= 2);
    var sb = 0; try { sb = ACH.hab && ACH.hab.sabor ? ACH.hab.sabor() / 100 : 0; } catch (e) { sb = 0; } setG('sabor', sb, t, false, sb >= 1); cls(h.g.sabor.el, 'none', !(ACH.hab && ACH.hab.sabor));
    var cd = G.qCD > 0 ? 1 - clamp(G.qCD / (h.qMax = Math.max(h.qMax || 0, G.qCD)), 0, 1) : 1; if (!(G.qCD > 0)) h.qMax = 0; setG('titi', p.bird ? cd : 0, t, false, G.qT > 0);
    // mira, resortera, tecla de lo que está a la mano
    var hot = false, rng = (C.atkRange || 24) + 10, Z = G.zombies || [], best = 0, i, z;
    for (i = 0; i < Z.length; i++) {
      z = Z[i]; if (z.state === 'muerto' || z.social) continue; var dx = z.x - p.x, dy = z.y - p.y, d2 = dx * dx + dy * dy;
      if (z.state === 'perseguir' || z.state === 'atacar') { if (d2 < 500 * 500) best = 2; } else if (z.state === 'investigar' && d2 < 420 * 420 && best < 1) best = 1;
      if (d2 < rng * rng) { var a = Math.atan2(dy, dx) - S.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) < 0.9) hot = true; }
    }
    cls(h.dot, 'hot', hot); cls(h.dot, 'off', !playing || dlgOn());
    var sl = G.sling, ch = !!(sl && sl.charging); cls(h.chg, 'on', ch); if (ch) { h.chgC.style.strokeDashoffset = (LEN * (1 - clamp(sl.c || 0, 0, 1))).toFixed(1); cls(h.chg, 'full', sl.c >= 1); }
    var s = playing && !dlgOn() && !(ACH.touch && ACH.touch.on) ? call(ACH.armas, 'prompt') : null; s = s || (!out && playing && !dlgOn() && !S.locked && !S.lockFailed && !(ACH.touch && ACH.touch.on) ? 'CLIC para mirar con el mouse' : '');
    if (h.v.use !== s) { h.v.use = s; if (s) { var tr = call(ACH.i18n, 'tr', s) || s, m = /^(\S{1,3}|CLIC|CLICK|クリック)\s+(.+)$/.exec(tr); h.use.firstChild.textContent = m ? m[1] : ''; h.use.lastChild.textContent = m ? m[2] : tr; cls(h.use, 'nokey', !m); } cls(h.use, 'on', !!s); }
    // de dónde vino el golpe
    if (hpWas !== null && p.hp < hpWas - 0.5) {
      var nd = 1e9; dirT = 0; for (i = 0; i < Z.length; i++) { z = Z[i]; if (z.state !== 'atacar' && z.state !== 'perseguir') continue; var q = (z.x - p.x) * (z.x - p.x) + (z.y - p.y) * (z.y - p.y); if (q < nd && q < 70 * 70) { nd = q; dirA = Math.atan2(z.y - p.y, z.x - p.x); dirT = 1.1; } }
    }
    hpWas = p.hp; dirT = Math.max(0, dirT - dt); if (dirT > 0 || h.v.dir) { h.v.dir = dirT > 0; h.dir.style.opacity = Math.min(1, dirT * 1.6).toFixed(2); h.dir.style.transform = 'rotate(' + ((dirA - vy) * 180 / Math.PI).toFixed(1) + 'deg)'; }
    // el ojo: agachado, siempre; de pie, solo si alguien sospecha o ya lo vio
    if (frameN % 6 === 0) { p.agrCover = p.agacha && cover(p); }
    seen += (best - seen) * Math.min(1, dt * 6); var lv = best === 2 ? 'v2' : best === 1 ? 'v1' : 'v0';
    if (h.v.eye !== lv) { h.v.eye = lv; h.eye.className = ['ag-eye', lv].join(' '); h.eye._on = h.eye._cov = undefined; }
    cls(h.eye, 'on', playing && (p.agacha || best > 0)); cls(h.eye, 'cov', p.agacha && p.agrCover && best < 2);
    if (p.agacha && (p.z > 0 || p.hp <= 0 || G.state === 'dead')) p.agacha = false;
    if (!out && playing && best === 0 && Z.length && !p.agacha && frameN % 60 === 0) for (i = 0; i < Z.length; i++) if (Z[i].state === 'deambular' && Math.hypot(Z[i].x - p.x, Z[i].y - p.y) < 190) { call(ACH.tuto, 'vez', 'agr.agacha', 'Agáchate: entre la maleza casi no te ven', ACH.touch && ACH.touch.on ? 'AGACHAR' : 'KeyC'); break; }
    if (S.def && playing && G.time > 25 && frameN % 60 === 0) call(ACH.tuto, 'vez', 'agr.vista', 'Cambia de vista cuando quieras', ACH.touch && ACH.touch.on ? '❚❚ OPCIONES' : 'KeyJ');
    if (!out && ACH.touch && ACH.touch.on && playing && !looked && G.time > 2 && frameN % 60 === 0) call(ACH.tuto, 'vez', 'agr.mira', 'Arrastra el dedo por el lado derecho para mirar', '');
    if (frameN % 2 === 0) gps(G, p, vy);
    floats(G, dt);
  }
  // GPS: el suelo horneado, girado con la mirada; los que te siguen, la bolsa, la escalera
  function gps(G, p, yaw) {
    var g = H.gps.getContext('2d'), ground = ACH.render.layers().ground, W = ACH.world, r = 124, k = 0.72, i; if (!ground) return;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#0b0f0c'; g.fillRect(0, 0, 248, 248);
    g.translate(r, r); g.rotate(-yaw - Math.PI / 2); g.scale(k, k);
    g.imageSmoothingEnabled = true; g.globalAlpha = 0.8; try { g.drawImage(ground, -p.x, -p.y); } catch (e) { /* nada */ }
    g.globalCompositeOperation = 'color'; g.globalAlpha = 0.85; g.fillStyle = '#6f8f68'; g.fillRect(-190, -190, 380, 380); g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 0.4; g.strokeStyle = '#a9d39a'; g.lineWidth = 1; g.beginPath(); for (i = -4; i <= 4; i++) { var o = i * 64 - (p.x % 64), q = i * 64 - (p.y % 64); g.moveTo(o, -200); g.lineTo(o, 200); g.moveTo(-200, q); g.lineTo(200, q); } g.stroke();
    g.globalAlpha = 1;
    var Z = G.zombies || [];
    for (i = 0; i < Z.length; i++) { var z = Z[i]; if (z.state !== 'perseguir' && z.state !== 'atacar') continue; g.fillStyle = '#ff5a3c'; g.beginPath(); g.arc(z.x - p.x, z.y - p.y, 5, 0, 7); g.fill(); }
    function pin(x, y, c) { var dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy), l = (r - 10) / k; if (d > l) { dx *= l / d; dy *= l / d; } g.fillStyle = c; g.strokeStyle = '#0b0f0c'; g.lineWidth = 3; g.beginPath(); g.arc(dx, dy, 7, 0, 7); g.stroke(); g.fill(); }
    var E = W.GB && W.GB.escalera; if (E) pin((E.x0 + E.x1) / 2, E.y - 8, '#e8c15a');
    var b = call(ACH.inv, 'deathBag'); if (b) pin(b.x, b.y, '#f2f2ea');
  }
  // palabras que salen del golpe o del botín, y lo que Titina les hace a los zombis: pegadas a su sitio en el mundo
  function floats(G, dt) {
    var F = ACH.primera.FX, cv = H.cv, w = cv.clientWidth | 0, h = cv.clientHeight | 0, V = ACH.render.VIEW, I = ACH.iso3d, out = !live(), W = out ? I.words() : [], i, any = F.texts.length || W.length || (G.zombies || []).some(function (z) { return z.titDistT > 0 || z.titConfT > 0; });
    if (!any && !H.v.fl) return; H.v.fl = !!any;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    var g = cv.getContext('2d'), k = w / V.w; g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
    function word(s, x, y, zz, a, c, size) { var q = I.project(x, y, zz + (I.zAt(x, y) || 0)); if (q.d < 5 || (!out && q.d > 700)) return; g.globalAlpha = a; if (!FONT) FONT = getComputedStyle(root).getPropertyValue('--agr-f').trim() || 'sans-serif'; g.font = [600, Math.round(size * (out ? 1 : clamp(90 / q.d, 0.6, 1.5)) * k) + 'px', FONT].join(' '); g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 6; g.fillStyle = c; g.fillText(s, q.x * k, q.y * k); }
    for (i = F.texts.length - 1; i >= 0; i--) { var t = F.texts[i]; t.t += dt; if (t.t > 0.9) { F.texts.splice(i, 1); continue; } word(t.s, t.x, t.y, t.z + t.t * 14, t.t > 0.5 ? 1 - (t.t - 0.5) / 0.4 : 1, soft(t.c), 9); }
    (G.zombies || []).forEach(function (z) { if (z.state === 'muerto' || z.social) return; if (z.titDistT > 0) word('!', z.x, z.y, 38, 0.9, '#e8c15a', 13); else if (z.titConfT > 0) word('?', z.x, z.y, 38, 0.9, '#d9b8e8', 13); });
    for (i = 0; i < W.length; i++) word(call(ACH.i18n, 'tr', W[i].s) || W[i].s, W[i].x, W[i].y, 0, W[i].a, soft(W[i].c), 8);
    g.globalAlpha = 1; g.shadowBlur = 0;
  }
  function soft(c) { return ({ '#ffe500': '#f0e6c4', '#ff2e88': '#ff7a5a', '#3ad6ff': '#bfe6ea', '#ffffff': '#ffffff' })[c] || c || '#f0e6c4'; }
  function hit(kill) { if (!H) return; H.mark.className = 'ag-mark'; void H.mark.offsetWidth; H.mark.classList.add('go'); if (kill) H.mark.classList.add('kill'); }

  /* ---------------- 4. la cámara del título: paseo lento por la calle, a la altura de la cintura ---------------- */
  var shotT = 0, SHOT = null;
  function plan() {
    var G = ACH.G, W = ACH.world, p = G && G.player; if (!p || !W) return null;
    if (SHOT && SHOT.w === W) return SHOT;
    // el tramo despejado más largo cerca de donde empieza Alexander, mirando a lo largo
    var best = null;
    for (var y = p.y - 60; y <= p.y + 60; y += 12) for (var s = -1; s <= 1; s += 2) { var n = 0; while (n < 60 && !solid(W, p.x + s * n * 8, y)) n++; if (!best || n > best.n) best = { n: n, y: y, s: s }; }
    SHOT = { w: W, x: p.x, y: best ? best.y : p.y, yaw: best && best.s < 0 ? Math.PI : 0, n: best ? best.n * 8 : 60 };
    return SHOT;
  }
  function solid(W, x, y) { try { return !!W.isSolidTile(Math.floor(x / W.T), Math.floor(y / W.T)); } catch (e) { return true; } }
  // game.js/render.js: en el título, la calle en vez del cielo de siempre. false = no se pudo
  function title(G) {
    var A = AG(), q = wantUI() ? plan() : null; if (!q) return false;
    var t = performance.now() / 1000; if (!shotT) shotT = t; t -= shotT;
    var u = 0.5 - 0.5 * Math.cos(t * 0.045), sg = q.yaw === 0 ? 1 : -1, x = q.x + sg * Math.min(q.n * 0.45, 110) * u, y = q.y + Math.sin(t * 0.06) * 6, z = (ACH.iso3d.zAt(x, y) || 0) + 13 + 3 * Math.sin(t * 0.08);
    return A.cine(G, { eye: [x, y, z], yaw: q.yaw + 0.10 * Math.sin(t * 0.05) - sg * 0.16, pitch: 0.075 + 0.02 * Math.sin(t * 0.07), roll: 0.006 * Math.sin(t * 0.11), vfov: 44, nt: 0.27 });
  }

  /* ---------------- bucle ---------------- */
  var last = 0;
  function loop(ts) {
    requestAnimationFrame(loop); frameN++;
    theme();
    if (!themed) return;
    var dt = clamp((ts - last) / 1000, 0, 0.1); last = ts;
    if (live() || (outside() && ACH.G && ACH.G.player)) { try { hud(ACH.G, ts / 1000, dt); } catch (e) { if (!loop.err) { loop.err = 1; console.warn('[ACHORADO] agrUI', e); } } } else if (H) cls(H.root, 'on', false);
  }
  function start() { theme(); requestAnimationFrame(loop); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  // tactil.js: el dedo de la derecha mueve la mirada (px de pantalla), como el mouse capturado
  function lookBy(dx, dy) {
    var S = ACH.primera && ACH.primera.S; if (!S) return; var q = 844 / Math.max(480, window.innerWidth), v = 1 + Math.min(0.6, Math.hypot(dx, dy) / 40);   // de lado a lado, el mismo giro en cualquier pantalla; rápido, un poco más
    S.mdx += dx * P.touchX * q * v; S.mdy += dy * P.touchY * q;
    if (!looked && Math.abs(dx) > 1) { looked = true; call(ACH.tuto, 'hecho', 'agr.mira'); }
  }
  ACH.agrUI = { P: P, key: key, crouch: crouch, stand: stand, lookBy: lookBy, spdMul: spdMul, seeMul: seeMul, sneak: sneak, hit: hit, title: title, live: live, outside: outside, themed: function () { return themed; },
    label: function (c) { return live() || (themed && ACH.primera.active()) ? ({ Space: 'CLIC', KeyC: 'C', KeyN: 'CLIC DER.' })[c] : null; } };
})();
