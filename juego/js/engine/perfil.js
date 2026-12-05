/* ACHORADO — engine/perfil.js → ACH.perfil (RANKING.md): quién juega en este equipo y cuánto lleva.
   Sin cuentas ni contraseñas: la primera vez se inventa un id (uuid) y un secreto y se guardan en
   localStorage['achorado.perfil.v1'] = {v:1, id, secreto, nombre, elegido, zombies, creado, enviado}. Ese equipo (navegador) ES el jugador.
   Puntaje = niveles ganados × 1000 + distritos visitados × 250 + XP total del árbol + zombies tumbados × 2
     (lo mismo calcula supabase/ranking.sql, que es el que manda: topa y solo deja subir).
   Zombies: se cuentan mirando G.fans (lo que suma cada zombie que cae, venga de donde venga) solo mientras se juega.
   Ranking en línea: si js/ranking-config.js trae url + key, se manda el progreso cada minuto (si cambió), al salir de la página
   y al abrir el Salón de la Fama. Sin red o sin config, todo sigue funcionando en este equipo.
   API: get() · stats() · puntos(st?) · nombre() · setNombre(s) · elegido() · enLinea() · enviar(force) → Promise · top(n) → Promise
        ultimo() → {puntos, puesto, total, ts} | null · error() · limpiarNombre(s) · PTS */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};

  var KEY = 'achorado.perfil.v1', HKEY = 'achorado.habilidades.v1', PKEY = 'achorado.progreso.v1', DKEY = 'achorado.distritos.v1';
  var NIVELES = ['gambetta', 'cerro', 'miraflores', 'costaverde', 'barranco', 'jesusmaria', 'sanfelipe', 'pueblolibre', 'loreto', 'viaexpresa', 'lince', 'galeon', 'lancha', 'sanisidro'];
  var MAX = { niveles: 14, distritos: 14, xp: 2380 };
  var PTS = { nivel: 1000, distrito: 250, xp: 1, zombi: 2 };
  var SYNC_EVERY = 60000, MIN_GAP = 8000, TIMEOUT = 8000;
  var APODOS = ['CHALACO', 'CAUSA', 'COMPADRE', 'PATA', 'BRODER', 'CHOCHE', 'MOSTRO', 'BACÁN', 'JEFE', 'TROME'];
  var P = null, dirty = false, lastTry = 0, lastErr = null, inflight = null;
  var fans = { last: null };

  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function parse(s) { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function fnOk(o, f) { return !!(o && typeof o[f] === 'function'); }
  function int(v, a, b) { v = Math.floor(+v || 0); return v < a ? a : v > b ? b : v; }

  /* ---------------- identidad ---------------- */
  function rnd(n) {
    var a = new Uint8Array(n);
    try { (window.crypto || window.msCrypto).getRandomValues(a); } catch (e) { for (var i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 256); }
    return a;
  }
  function hex(a) { var s = ''; for (var i = 0; i < a.length; i++) s += (a[i] < 16 ? '0' : '') + a[i].toString(16); return s; }
  function uuid() {
    try { if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID(); } catch (e) { /* respaldo */ }
    var b = rnd(16); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128; var h = hex(b);
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }
  var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  function apodo() { var b = rnd(2); return APODOS[b[0] % APODOS.length] + '-' + (100 + ((b[0] << 8 | b[1]) % 900)); }
  // igual que ranking_nombre() del servidor: sin caracteres de control, espacios juntados, máx. 16
  function limpiarNombre(s) {
    s = String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f]/g, '').replace(/\s+/g, ' ').trim();
    var a = Array.from ? Array.from(s) : s.split('');
    return a.slice(0, 16).join('').trim();
  }
  function nuevo() { return { v: 1, id: uuid(), secreto: hex(rnd(24)), nombre: apodo(), elegido: false, zombies: 0, creado: Date.now(), enviado: null }; }
  function load() {
    var r = parse(lsGet(KEY)), ok = r && typeof r === 'object' && r.v === 1 && UUID_RE.test(r.id || '') && typeof r.secreto === 'string' && r.secreto.length >= 16;
    if (!ok) { P = nuevo(); save(); return; }
    P = { v: 1, id: r.id, secreto: r.secreto, nombre: limpiarNombre(r.nombre) || apodo(), elegido: !!r.elegido, zombies: int(r.zombies, 0, 1e9),
      creado: +r.creado || Date.now(), enviado: (r.enviado && typeof r.enviado === 'object') ? r.enviado : null };
  }
  function save() { dirty = false; lsSet(KEY, JSON.stringify(P)); }
  load();

  /* ---------------- progreso ---------------- */
  function progreso() {
    var p = null;
    try { if (fnOk(ACH.viaje, 'progress')) p = ACH.viaje.progress(); } catch (e) { p = null; }
    if (!p) p = parse(lsGet(PKEY)) || {};
    var n = 0; NIVELES.forEach(function (k) { if (p[k] === true) n++; });
    return n;
  }
  function distritos() {
    var v = null;
    try { if (ACH.cima && fnOk(ACH.cima, 'progress')) v = ACH.cima.progress(true).visited; } catch (e) { v = null; }
    if (!v) { var d = parse(lsGet(DKEY)); v = d && Array.isArray(d.visited) ? d.visited : []; }
    var u = {}; v.forEach(function (id) { if (typeof id === 'string') u[id] = 1; });
    return Object.keys(u).length;
  }
  function need(L) { return fnOk(ACH.hab, 'need') ? ACH.hab.need(L) : 40 + 20 * (L - 1); }
  function xpTotal() {
    var s = null;
    try { if (fnOk(ACH.hab, 'info')) s = ACH.hab.info().state; } catch (e) { s = null; }
    if (!s) s = parse(lsGet(HKEY));
    if (!s || typeof s !== 'object') return 0;
    var n = Math.max(0, +s.xp || 0), L = int(s.nivel || 1, 1, 15);
    for (var i = 1; i < L; i++) n += need(i);
    return Math.floor(n);
  }
  function dificultad() { try { return fnOk(ACH.dif, 'get') ? ACH.dif.get() : null; } catch (e) { return null; } }
  function stats() {
    return { niveles: int(progreso(), 0, MAX.niveles), distritos: int(distritos(), 0, MAX.distritos), xp: int(xpTotal(), 0, MAX.xp),
      zombies: P.zombies, dificultad: dificultad() };
  }
  function puntos(st) { st = st || stats(); return st.niveles * PTS.nivel + st.distritos * PTS.distrito + st.xp * PTS.xp + st.zombies * PTS.zombi; }

  // Zombies tumbados: lo que sube G.fans mientras se juega. Fuera de 'playing' (cargas, viajes, partida nueva) solo se toma la base.
  function contar() {
    var G = ACH.G || (ACH.game && ACH.game.G), f = G && typeof G.fans === 'number' ? G.fans : null;
    if (f === null || G.state !== 'playing') { fans.last = f; return; }
    if (fans.last !== null && f > fans.last && f - fans.last <= 40) { P.zombies += f - fans.last; dirty = true; }
    fans.last = f;
  }

  /* ---------------- ranking en línea (Supabase, supabase/ranking.sql) ---------------- */
  function cfg() { var c = ACH.RANKING || {}; return { url: String(c.url || '').replace(/\/+$/, ''), key: String(c.key || '') }; }
  function enLinea() { var c = cfg(); return /^https:\/\//.test(c.url) && c.key.length > 20 && typeof window.fetch === 'function'; }
  function rpc(fn, body, keep) {
    var c = cfg(), h = { 'Content-Type': 'application/json', apikey: c.key };
    if (/^eyJ/.test(c.key)) h.Authorization = 'Bearer ' + c.key;   // llave anon (JWT) de siempre; las «publishable» van solo en apikey
    var ctl = null, tm = null;
    try { ctl = new AbortController(); tm = setTimeout(function () { ctl.abort(); }, TIMEOUT); } catch (e) { ctl = null; }
    return window.fetch(c.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: h, body: JSON.stringify(body), keepalive: !!keep, signal: ctl ? ctl.signal : undefined })
      .then(function (r) {
        if (tm) clearTimeout(tm);
        if (!r.ok) return r.text().then(function (t) { throw new Error('HTTP ' + r.status + (t ? ': ' + t.slice(0, 160) : '')); });
        return r.json();
      }, function (e) { if (tm) clearTimeout(tm); throw e; });
  }
  function firma(st) { return [P.nombre, st.niveles, st.distritos, st.xp, st.zombies, st.dificultad].join('|'); }
  // enviar(force): manda el progreso si cambió desde el último envío. Resuelve con el último resultado ({puntos, puesto, total}) o null.
  function enviar(force, keep) {
    if (!enLinea()) return Promise.resolve(null);
    if (inflight) return inflight;
    var st = stats(), f = firma(st), now = Date.now();
    if (!force && P.enviado && P.enviado.firma === f) return Promise.resolve(P.enviado);
    if (!force && now - lastTry < MIN_GAP) return Promise.resolve(P.enviado);
    lastTry = now;
    inflight = rpc('ranking_enviar', { p_id: P.id, p_secreto: P.secreto, p_nombre: P.nombre, p_niveles: st.niveles, p_distritos: st.distritos,
      p_xp: st.xp, p_zombies: st.zombies, p_dificultad: st.dificultad }, keep)
      .then(function (r) {
        inflight = null;
        if (!r || r.ok !== true) { lastErr = (r && r.error) || 'respuesta'; return P.enviado; }
        lastErr = null;
        P.enviado = { firma: f, puntos: r.puntos | 0, puesto: r.puesto | 0, total: r.total | 0, ts: Date.now() };
        save();
        return P.enviado;
      }, function (e) { inflight = null; lastErr = String((e && e.message) || e || 'red'); return P.enviado; });
    return inflight;
  }
  // top(n): los mejores n (máx. 100), cada fila {puesto, nombre, puntos, niveles, distritos, xp, zombies, dificultad, yo}
  function top(n) {
    if (!enLinea()) return Promise.reject(new Error('sin ranking en línea'));
    return rpc('ranking_top', { p_limite: n || 50, p_id: P.id }).then(function (rows) {
      if (!Array.isArray(rows)) throw new Error('respuesta');
      lastErr = null; return rows;
    }, function (e) { lastErr = String((e && e.message) || e || 'red'); throw e; });
  }

  function setNombre(s) {
    var n = limpiarNombre(s);
    if (n.length < 2) return false;
    P.nombre = n; P.elegido = true; save();
    enviar(true);
    return true;
  }

  /* ---------------- relojes ---------------- */
  setInterval(function () { try { contar(); } catch (e) { /* nada */ } }, 500);
  setInterval(function () { if (dirty) save(); }, 5000);
  setInterval(function () { enviar(false); }, SYNC_EVERY);
  setTimeout(function () { enviar(false); }, 4000);   // al abrir la página (si hubo progreso sin mandar)
  function alSalir() { try { contar(); save(); enviar(false, true); } catch (e) { /* nada */ } }
  document.addEventListener('visibilitychange', function () { if (document.hidden) alSalir(); });
  window.addEventListener('pagehide', alSalir);

  ACH.perfil = {
    KEY: KEY, PTS: PTS, MAX: MAX, NIVELES: NIVELES,
    get: function () { return { id: P.id, nombre: P.nombre, elegido: P.elegido, zombies: P.zombies, creado: P.creado }; },
    stats: stats, puntos: puntos, nombre: function () { return P.nombre; }, elegido: function () { return P.elegido; },
    setNombre: setNombre, limpiarNombre: limpiarNombre, apodo: apodo,
    enLinea: enLinea, enviar: enviar, top: top, ultimo: function () { return P.enviado; }, error: function () { return lastErr; }
  };

  ACH.debug = ACH.debug || {};
  ACH.debug.perfil = {
    raw: function () { return lsGet(KEY); }, stats: stats, puntos: function () { return puntos(); },
    zombies: function (n) { if (n != null) { P.zombies = int(n, 0, 1e9); save(); } return P.zombies; },
    reset: function () { P = nuevo(); save(); return P.id; }
  };
})();
