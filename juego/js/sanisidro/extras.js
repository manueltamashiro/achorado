/* ACHORADO — js/sanisidro/extras.js: lo demás que es nuevo en San Isidro (SANISIDRO.md §6).
   - EL ASCENSOR DE LA TORRE LUCRO: pisar las puertas de los ascensores ('e', al fondo del lobby) te sube al helipuerto del piso 30:
     fundido, el tablero que cuenta los pisos (L, 1, 2 … 30) con su «ding» y apareces junto a la caseta del ascensor (PLACES.azotea).
     Con el jefe vencido el ascensor ya no sube. Si mueres arriba, vuelves al lobby (el punto de control 'jefe').
   - Un aviso flotante «▲ ASCENSOR · PISO 30» cuando te acercas.
   - Sonidos: los nombres 'pl.*' / 'jm.*' que usan zombis.js y jefe.js se mandan a sonidos que ya existen.
   API: ACH.si.ascensor = { ride(), riding() }   Debug: ACH.debug.si.ascensor() */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var JM = ACH.si || ACH.pl || ACH.jm || {}; JM.systems = JM.systems || [];
  if (!JM.register) JM.register = function (s) { if (JM.systems.indexOf(s) < 0) JM.systems.push(s); return s; };
  var T = 16;
  function W() { return ACH.world || {}; }
  function toast(t) { if (JM.toast) JM.toast(t); }

  /* ---------------- sonidos: alias a los que ya existen ---------------- */
  var ALIAS = { 'pl.grito': 'zombie.lunge', 'jm.choque': 'prop.break.cart', 'jm.lanza': 'swing', 'si.ding': 'checkpoint' };
  var oSfx = JM.sfx;
  JM.sfx = function (n, d) { return oSfx ? oSfx(ALIAS[n] || n, d) : undefined; };

  /* ================= EL ASCENSOR ================= */
  var R = { on: false, el: null, cool: 0 };
  function overlay() {
    if (R.el) return R.el;
    var s = document.getElementById('stage'); if (!s) return null;
    var st = document.createElement('style');
    st.textContent = '#siAsc{position:absolute;inset:0;z-index:6;pointer-events:none;background:#0c0a10;opacity:0;transition:opacity .45s linear;display:flex;align-items:center;justify-content:center}' +
      '#siAsc.on{opacity:1}#siAsc b{font-family:var(--display);font-size:calc(var(--u)*16);color:#e8c24a;text-shadow:calc(var(--u)*1.5) calc(var(--u)*1.5) 0 #2a62d0;min-width:calc(var(--u)*60);text-align:center;border:var(--u) solid #e8c24a;padding:calc(var(--u)*3) calc(var(--u)*6);background:#131015}' +
      '#siAsc i{display:block;font-style:normal;font-family:var(--display);font-size:calc(var(--u)*5);color:#f3efe2;margin-top:calc(var(--u)*2);text-align:center}';
    document.head.appendChild(st);
    var d = document.createElement('div'); d.id = 'siAsc'; d.setAttribute('data-ui', '');
    d.innerHTML = '<div><b>L</b><i>GRUPO LUCRO · ASCENSOR PRIVADO</i></div>';
    s.appendChild(d); R.el = d; return d;
  }
  function bossDone() { var J = JM.jefe; return !!(J && J.state === 'vencido') || !!(JM.flag && JM.flag('jefe')); }
  function ride() {
    var G = ACH.G, P = W().places || {}; if (!G || R.on || !P.azotea) return false;
    if (bossDone()) { toast('El ascensor ya no sube: arriba no queda nadie.'); R.cool = 3; return false; }
    R.on = true;
    var el = overlay(), b = el && el.querySelector('b');
    if (JM.freeze) JM.freeze(true);
    if (el) { el.classList.add('on'); if (b) b.textContent = 'L'; }
    JM.sfx('ui.ok');
    // el tablero cuenta los pisos según el tiempo que pasó (no por ticks: los temporizadores pueden llegar tarde)
    var t0 = Date.now(), DUR = 1700, arrived = false, tick = function () {
      if (!R.on || arrived) return;
      var u = Math.max(0, Math.min(1, (Date.now() - t0 - 480) / DUR)), piso = Math.round(30 * u * u * (3 - 2 * u));
      if (b) b.textContent = piso < 1 ? 'L' : String(piso);
      if (u < 1) { setTimeout(tick, 60); return; }
      arrived = true;
      JM.sfx('si.ding');
      if (ACH.debug && ACH.debug.teleport) ACH.debug.teleport(P.azotea.x, P.azotea.y);
      else { G.player.x = P.azotea.x; G.player.y = P.azotea.y; }
      var p = G.player; if (p) { p.vx = 0; p.vy = 0; p.dir = 'up'; }
      setTimeout(function () {
        if (el) el.classList.remove('on');
        if (JM.freeze) JM.freeze(false);
        R.on = false; R.cool = 1.5;
        toast('PISO 30 · EL HELIPUERTO DE LA TORRE LUCRO');
      }, 420);
    };
    setTimeout(tick, 60);
    return true;
  }
  function onElevator(p) {
    var w = W(); if (!w.tileAt) return false;
    return w.tileAt(Math.floor(p.x / T), Math.floor((p.y - 2) / T)) === 'e';
  }
  function nearElevator(p) { var P = W().places || {}, A = P.ascensor; return !!A && Math.abs(p.x - A.x) < 80 && Math.abs(p.y - A.y) < 56; }

  JM.ascensor = { ride: ride, riding: function () { return R.on; } };
  JM.register({
    name: 'ascensor',
    reset: function () { R.on = false; R.cool = 0; if (R.el) R.el.classList.remove('on'); },
    onRespawn: function () { R.cool = 1.2; },
    update: function (G, dt) {
      if (R.cool > 0) R.cool -= dt;
      var p = G.player; if (!p || R.on || R.cool > 0 || p.hp <= 0) return;
      if (onElevator(p)) ride();
    },
    drawTop: function (g, G, cx, cy) {
      var p = G.player, P = W().places || {}, A = P.ascensor; if (!p || !A || R.on || bossDone() || !nearElevator(p)) return;
      var x = Math.round(A.x - cx), y = Math.round(A.y - cy) - 30 + Math.round(Math.sin((G.time || 0) * 4) * 1.5), s = '▲ ASCENSOR · PISO 30';
      g.font = '7px Silkscreen, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      var w = Math.ceil(g.measureText(s).width) + 8;
      g.fillStyle = '#131015'; g.fillRect(x - w / 2, y - 6, w, 12); g.fillStyle = '#e8c24a'; g.fillRect(x - w / 2 + 1, y - 5, w - 2, 10);
      g.fillStyle = '#131015'; g.fillText(s, x, y + 1);
      g.textAlign = 'start'; g.textBaseline = 'alphabetic';
    }
  });
  ACH.debug = ACH.debug || {};
  var DB = ACH.debug.si = ACH.debug.si || {};
  DB.ascensor = function () { return ride(); };
})();
