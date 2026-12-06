/* ACHORADO v0.16 — js/engine/idioma.js → ACH.i18n: idioma del juego (ESPAÑOL por defecto · ENGLISH · 日本語). Contrato: IDIOMAS.md.
   - El texto fuente es el español de siempre: los diccionarios (js/idiomas/*.js) van de «texto en español» → traducción.
     Lo que no está en el diccionario se queda en español (nunca se rompe nada, solo falta traducir).
   - ACH.i18n.t('SEGUIR JUGANDO') → 'RESUME'. Con variables: t('hace {n} min', {n: 5}) → '5 min ago'.
   - Traducción automática del DOM: un MutationObserver sobre <body> traduce cada nodo de texto (y aria-label / title)
     cuyo texto entero esté en el diccionario. Si no está entero, prueba por partes: «A · B · C» (cada trozo) y «ETIQUETA: VALOR».
     Así el HTML estático de las 4 páginas y los menús que arman los .js (pausa, título, toasts, táctil) se traducen sin tocarlos.
     Para no traducir algo: atributo translate="no" (o data-no-i18n) en el elemento o en un ancestro.
   - Guardado: localStorage['achorado.opciones.v1'].idioma (vía ACH.opciones si ya cargó, para no pisar sus otras claves).
     ?lang=en|ja|es en la URL fuerza el idioma (no se guarda): sirve para QA.
   - Japonés: <html lang="ja"> → css/idioma.css agrega fuentes japonesas a las pilas (Bungee/Patrick Hand no tienen kana ni kanji);
     las de Google Fonts se piden solo al escoger 日本語, y sin red cae a la fuente japonesa del sistema.
   API: ACH.i18n = { LANGS, get(), set(id), cycle(d), nombre(id?), t(s, vars), tr(s), add(id, dict), on(fn), refresh(), has(s) } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};

  var KEY = 'achorado.opciones.v1';
  var LANGS = [{ id: 'es', nombre: 'ESPAÑOL' }, { id: 'en', nombre: 'ENGLISH' }, { id: 'ja', nombre: '日本語' }];
  var DICT = { es: {}, en: {}, ja: {} };
  var fns = [], has = Object.prototype.hasOwnProperty;

  function valid(id) { return id === 'es' || id === 'en' || id === 'ja'; }
  function stored() {
    try { var o = JSON.parse(window.localStorage.getItem(KEY) || 'null'); if (o && valid(o.idioma)) return o.idioma; } catch (e) { /* sin localStorage */ }
    return 'es';
  }
  var forced = (function () { var m = /[?&]lang=(es|en|ja)\b/.exec(location.search || ''); return m ? m[1] : null; })();
  var cur = forced || stored();

  function save(id) {
    if (ACH.opciones && typeof ACH.opciones.set === 'function') { try { ACH.opciones.set('idioma', id); return; } catch (e) { /* abajo */ } }
    try { var o = JSON.parse(window.localStorage.getItem(KEY) || '{}') || {}; o.idioma = id; window.localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* memoria */ }
  }

  /* ---------------- Traducción de cadenas ---------------- */
  function look(s) { var d = DICT[cur]; return cur !== 'es' && d && has.call(d, s) ? d[s] : null; }
  function fill(r, v) { return v ? String(r).replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; }) : r; }

  /* v0.16 (revisión final): búsquedas más tolerantes, todas con caché por idioma.
     1. exacta · 2. sin importar mayúsculas (el código hace .toUpperCase() de nombres ya traducidos) y se copia el estilo:
        'PIEDRAS' → 'STONES', 'armar' → 'craft' · 3. PLANTILLAS: una clave con {huecos} calza con cualquier texto en el hueco,
        y lo de adentro también se traduce: 'TE FALTA: {x}' + '2 tablas, 1 jebe' → 'MISSING: 2 planks, 1 rubber band'.
     4. trozos: «A · B», «ETIQUETA: VALOR», listas «a, b, c» y «2 tablas» (número + nombre). */
  var CI = null, TPL = null, CACHE = {}, nCache = 0;
  function reset() { CI = null; TPL = null; CACHE = {}; nCache = 0; }
  function ciIndex() {
    if (CI) return CI; CI = {};
    var d = DICT[cur] || {};
    for (var k in d) if (has.call(d, k)) { var l = k.toLowerCase(); if (!has.call(CI, l)) CI[l] = d[k]; }
    return CI;
  }
  function caseLike(src, r) {
    var up = src.toUpperCase(), lo = src.toLowerCase();
    if (CJK.test(r)) return r;   // japonés: no tiene mayúsculas, y no hay que tocar las teclas ('(H)', 'K') que lleva adentro
    if (src === up && src !== lo) return r.toUpperCase();
    if (src !== up && r === r.toUpperCase() && r !== r.toLowerCase() && r.length > 3) { r = r.toLowerCase(); r = src.charAt(0) === src.charAt(0).toUpperCase() ? r.charAt(0).toUpperCase() + r.slice(1) : r; return r; }
    var c0 = src.charAt(0);
    if (c0 !== c0.toUpperCase() && r.charAt(0) !== r.charAt(0).toLowerCase() && !/[A-Z]{2}/.test(r.slice(0, 2))) return r.charAt(0).toLowerCase() + r.slice(1);
    return r;
  }
  function lookCI(s) {
    var r = look(s); if (r != null) return r;
    if (cur === 'es') return null;
    var c = ciIndex()[s.toLowerCase()];
    return c == null ? null : caseLike(s, c);
  }
  function esc(x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function tplList() {
    if (TPL) return TPL; TPL = [];
    var d = DICT[cur] || {};
    for (var k in d) {
      if (!has.call(d, k) || k.indexOf('{') < 0) continue;
      var names = [], lits = [], re = '', last = 0, m, rx = /\{(\w+)\}/g;
      while ((m = rx.exec(k))) { lits.push(k.slice(last, m.index)); re += esc(k.slice(last, m.index)) + '(.+?)'; names.push(m[1]); last = rx.lastIndex; }
      if (!names.length) continue;
      lits.push(k.slice(last)); re += esc(k.slice(last));
      var lit = lits.join(''); if (lit.replace(/[\s\W\d]/g, '').length < 2) continue;   // una plantilla sin letras calzaría con todo
      var big = lits.reduce(function (x, y) { return y.length > x.length ? y : x; }, '').toLowerCase();
      TPL.push({ re: new RegExp('^' + re + '$', 'i'), names: names, val: d[k], big: big, n: lit.length });
    }
    TPL.sort(function (x, y) { return y.n - x.n; });
    return TPL;
  }
  function tplMatch(s, depth) {
    var L = tplList(), low = s.toLowerCase();
    for (var i = 0; i < L.length; i++) {
      var T = L[i]; if (T.big && low.indexOf(T.big) < 0) continue;
      var m = T.re.exec(s); if (!m) continue;
      var v = {};
      for (var j = 0; j < T.names.length; j++) { var g = m[j + 1], x = depth < 3 ? core(g, depth + 1) : null; v[T.names[j]] = x == null ? g : x; }
      return caseLike(s, fill(T.val, v));
    }
    return null;
  }
  // traduce un texto sin espacios en los bordes; null si no encuentra nada
  function core(s, depth) {
    depth = depth || 0;
    if (!s || !/[A-Za-zÀ-ÿ]/.test(s)) return null;
    var r = lookCI(s); if (r != null) return r;
    r = tplMatch(s, depth); if (r != null) return r;
    var k = /^([+\-−×]?\d+(?:[.,]\d+)?\s*[%×x]?)\s+(\S[\s\S]*)$/.exec(s);          // '2 tablas', '+20 VIDA'
    if (k) { var n = lookCI(k[2]); if (n != null) return k[1] + ' ' + n; }
    if (depth < 3) {
      var seps = [/(\s*·\s*)/, /(,\s+)/];
      for (var q = 0; q < seps.length; q++) {
        if (!seps[q].test(s)) continue;
        var hit = false, miss = false, parts = s.split(seps[q]).map(function (p, i) {
          if (i % 2 || !p) return p;
          var x = core(p, depth + 1); if (x != null) { hit = true; return x; }
          if (/[A-Za-zÀ-ÿ]{2}/.test(p)) miss = true;
          return p;
        });
        if (hit && !(q === 1 && miss)) return parts.join('');   // listas con coma: solo si se tradujo cada elemento (si no, es prosa)
      }
    }
    var tn = /^(.*?[A-Za-zÀ-ÿ].*?)(\s+[+\-−×x]?\d[\d\/.,:%×]*(?:\s*(?:s|%|px|m))?)$/.exec(s);         // 'TABLAS 0/1', 'Vida máxima +10', 'SABOR 40'
    if (tn) { var hn = lookCI(tn[1]) || (depth < 3 ? core(tn[1], depth + 1) : null); if (hn != null) return hn + tn[2]; }
    var pr = /^(.+?)(\s*\([^()]{1,14}\))$/.exec(s);                                   // 'HUAYNO DEL ALIVIO (Z)', 'MOCHILA (I)'
    if (pr) { var hd = core(pr[1], depth + 1); if (hd != null) { var tl = core(pr[2].trim().slice(1, -1), depth + 1); return hd + (tl != null ? pr[2].replace(pr[2].trim(), '(' + tl + ')') : pr[2]); } }
    var lv = /^([^:]+?):\s+([\s\S]+)$/.exec(s);                                    // 'PAUSA CON P: SÍ'
    if (lv) { var a = lookCI(lv[1]); if (a != null) { var b = depth < 3 ? core(lv[2], depth + 1) : null; return a + (cur === 'ja' ? '：' : ': ') + (b == null ? lv[2] : b); } }
    // al final (para no aceptar antes una traducción a medias): varias oraciones, una por una; y la puntuación final aparte
    var sn = s.split(/([.!?…]+\s+)/);
    if (sn.length > 2 && depth < 4) {
      var okS = false, outS = sn.map(function (p, i) { if (i % 2 || !p) return p; var x = core(p, depth + 1); if (x != null) { okS = true; return x; } return p; });
      if (okS) return outS.join('');
    }
    var pu = /^([\s\S]*[^.!?…:;,\s])([.!?…:;,]+)$/.exec(s);                                // 'cuerda.' → 'string.'
    if (pu && depth < 4) { var bp = core(pu[1], depth + 1); if (bp != null) return bp + pu[2]; }
    return null;
  }
  function t(s, v) { if (s == null) return s; var r = cur === 'es' ? null : lookCI(String(s)); return fill(r == null ? s : r, v); }
  // tr(texto) → traducción (conserva los espacios de los bordes) o null si no hay nada que traducir
  function tr(s) {
    if (cur === 'es' || s == null) return null;
    if (has.call(CACHE, s)) return CACHE[s];
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), r = m[2] ? core(m[2], 0) : null;
    r = r == null ? null : m[1] + r + m[3];
    if (++nCache > 6000) { CACHE = {}; nCache = 0; }
    CACHE[s] = r;
    return r;
  }

  /* ---------------- DOM ---------------- */
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1, CANVAS: 1 };
  var ATTRS = ['aria-label', 'title', 'placeholder'];
  function skipEl(e) { return !e || SKIP[e.nodeName] || (e.closest && e.closest('[translate="no"],[data-no-i18n]')); }
  // cada nodo recuerda su texto en español (__esSrc) y lo que le pusimos (__esOut): si el juego le cambia el texto, ese es el nuevo original
  function doText(n) {
    if (skipEl(n.parentNode)) return;
    var src = (n.__esOut != null && n.data === n.__esOut) ? n.__esSrc : n.data;
    var out = tr(src);
    n.__esSrc = src;
    if (out == null || out === src) { n.__esOut = null; if (n.data !== src) n.data = src; }
    else { n.__esOut = out; if (n.data !== out) n.data = out; }
  }
  function doAttr(e, a) {
    if (!e.hasAttribute || !e.hasAttribute(a) || skipEl(e)) return;
    var M = e.__esA || (e.__esA = {}), v = e.getAttribute(a), rec = M[a];
    var src = rec && rec.out != null && v === rec.out ? rec.src : v;
    var out = tr(src);
    M[a] = { src: src, out: out };
    var want = out == null ? src : out;
    if (v !== want) e.setAttribute(a, want);
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 || SKIP[root.nodeName]) return;
    ATTRS.forEach(function (a) { doAttr(root, a); });
    if (root.closest && root.closest('[translate="no"],[data-no-i18n]')) return;
    var tw = document.createTreeWalker(root, 5 /* ELEMENT | TEXT */, null), n;
    while ((n = tw.nextNode())) {
      if (n.nodeType === 3) doText(n);
      else if (n.attributes && n.attributes.length) ATTRS.forEach(function (a) { doAttr(n, a); });
    }
  }
  var obs = null;
  function onMut(list) {
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') doAttr(m.target, m.attributeName);
      else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
    }
  }
  function startObs() {
    if (obs || !document.body || typeof MutationObserver === 'undefined') return;
    obs = new MutationObserver(onMut);
    obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  /* ---------------- Fuentes japonesas (solo si se escoge 日本語) ---------------- */
  var jaFonts = false;
  function loadJaFonts() {
    if (jaFonts || !document.head) return; jaFonts = true;
    try {
      var l = document.createElement('link'); l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=M+PLUS+Rounded+1c:wght@500;800&display=swap';
      document.head.appendChild(l);
    } catch (e) { /* sin red: fuente del sistema */ }
  }

  var pend = false;
  function refresh() {
    pend = false;
    var h = document.documentElement; if (h) h.lang = cur;
    if (cur === 'ja') loadJaFonts();
    if (document.body) { walk(document.body); if (obs) obs.takeRecords(); startObs(); }
  }
  // La primera pasada espera a DOMContentLoaded: los demás scripts (hud.js, tactil.js) retocan el HTML buscando el texto en español.
  function ready() { return document.readyState !== 'loading'; }
  function later() { if (pend || !ready()) return; pend = true; (window.queueMicrotask || function (f) { setTimeout(f, 0); })(refresh); }

  function set(id) {
    if (!valid(id)) return cur;
    forced = null;
    var prev = cur; cur = id; save(id); reset();
    if (id !== prev) {
      refresh();
      try { if (ACH.ui && ACH.ui.refresh) ACH.ui.refresh(); } catch (e) { /* ui-v014: la «cara» de los títulos (data-t) copia el texto */ }
      fns.forEach(function (f) { try { f(id, prev); } catch (e) { /* nada */ } });
    }
    return cur;
  }
  function cycle(d) { var i = 0; LANGS.forEach(function (L, k) { if (L.id === cur) i = k; }); return set(LANGS[(i + (d || 1) + LANGS.length) % LANGS.length].id); }
  function nombre(id) { var r = ''; LANGS.forEach(function (L) { if (L.id === (id || cur)) r = L.nombre; }); return r; }
  function add(id, d) {
    if (!DICT[id] || !d) return;
    for (var k in d) if (has.call(d, k)) DICT[id][k] = d[k];
    reset();
    if (id === cur) later();
  }

  /* ---------------- Texto en canvas (fillText / strokeText / measureText) ----------------
     Los globos de jefes, textos flotantes y carteles de juego dibujados con fillText se traducen si el texto entero está en el diccionario.
     Los letreros de la calle (horneados con la letra pixelada de base.js) NO pasan por aquí y se quedan en español: son parte de Lima.
     Japonés en canvas: con letra de 5–7 px un kanji no se lee → se sube a JA_MIN px solo para esa llamada (medir y dibujar igual). */
  var CJK = /[　-ヿ㐀-鿿＀-￯]/, JA_MIN = 8;
  function cjk(s) { return typeof s === 'string' && CJK.test(s); }
  // lines('texto largo', 26) → ['texto', 'largo'] por palabras; si es japonés (sin espacios), por letras (~la mitad: son el doble de anchas)
  function lines(s, maxC) {
    s = String(s); maxC = maxC || 26;
    var out = [''];
    if (cjk(s)) { var n = Math.max(4, Math.floor(maxC / 2)); for (var i = 0; i < s.length; i += n) out[out.length - 1] !== '' ? out.push(s.slice(i, i + n)) : (out[0] = s.slice(i, i + n)); return out; }
    s.split(' ').forEach(function (w) { var L = out[out.length - 1]; if ((L + ' ' + w).trim().length > maxC && L) out.push(w); else out[out.length - 1] = (L + ' ' + w).trim(); });
    return out;
  }
  (function wrapCanvas() {
    [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D].forEach(function (C) {
      var P = C && C.prototype; if (!P || P.__i18n) return; P.__i18n = true;
      ['fillText', 'strokeText', 'measureText'].forEach(function (m) {
        var orig = P[m]; if (typeof orig !== 'function') return;
        P[m] = function (text) {
          if (cur === 'es' || typeof text !== 'string') return orig.apply(this, arguments);
          var r = tr(text), s = r == null ? text : r;
          if (s === text && !CJK.test(s)) return orig.apply(this, arguments);
          var a = Array.prototype.slice.call(arguments); a[0] = s;
          var f0 = null, px = CJK.test(s) && /(\d+(?:\.\d+)?)px/.exec(this.font || '');
          if (px && +px[1] < JA_MIN) { f0 = this.font; this.font = f0.replace(px[0], JA_MIN + 'px') + ', "M PLUS Rounded 1c", "Hiragino Sans", "Noto Sans JP", sans-serif'; }
          try { return orig.apply(this, a); } finally { if (f0 !== null) this.font = f0; }
        };
      });
    });
  })();

  ACH.i18n = { LANGS: LANGS, KEY: KEY, get: function () { return cur; }, set: set, cycle: cycle, nombre: nombre, t: t, tr: tr, add: add,
    on: function (f) { if (typeof f === 'function') fns.push(f); }, refresh: refresh, has: function (s) { return look(s) != null; },
    dict: function (id) { return DICT[id || cur]; }, cjk: cjk, lines: lines, JA_MIN: JA_MIN };
  ACH.t = t;

  if (ready()) refresh(); else { var h = document.documentElement; if (h) h.lang = cur; document.addEventListener('DOMContentLoaded', refresh); }

  /* ---------------- Debug (QA) ---------------- */
  ACH.debug = ACH.debug || {};
  ACH.debug.idioma = function (id) { if (id) set(id); return { idioma: cur, claves: Object.keys(DICT[cur] || {}).length }; };
})();
