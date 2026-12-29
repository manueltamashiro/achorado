/* ACHORADO — js/engine/gl2.js → ACH.gl2: WebGL 2 para todos los dibujos en 3D, con WebGL 1 de respaldo. Contrato: AGRESTE.md «WebGL 2»
 *
 * Los lienzos de iso3d.js (y con él agreste.js y optica.js), pelicula.js y postfx.js piden su contexto aquí: ACH.gl2.context(lienzo, opciones).
 * Si el aparato tiene WebGL 2, se usa; si no (o si ya falló una vez en este aparato, o con ?webgl=1), WebGL 1 como siempre.
 * Los sombreadores siguen escritos en GLSL ES 1.00: con WebGL 2 se traducen solos a GLSL ES 3.00 al compilar (attribute → in,
 * texture2D → texture, gl_FragColor → una salida…); si la traducción no compila, se compila el original (WebGL 2 también lo acepta).
 * Las extensiones de WebGL 1 que en WebGL 2 ya vienen de fábrica (profundidad en textura, índices de 32 bits, medio flotante, derivadas…)
 * se siguen pidiendo igual: aquí se devuelven equivalentes, y texImage2D recibe el formato con tamaño que WebGL 2 exige.
 * Así el resto del código no cambia; lo que solo hay en WebGL 2 (muestreadores, comparación de profundidad) se pregunta con ACH.gl2.is(gl).
 * API: ACH.gl2 = { context(cv, attrs), is(gl), info(), timer(gl), fail(why), off(), translate(src, frag) } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var KEY = 'achorado.webgl1';   // si WebGL 2 falló en este aparato: por qué (y desde cuándo); entonces, WebGL 1 una semana
  var forced = null; (function () { var m = /[?&]webgl=(\d)/.exec(location.search || ''); if (m) forced = +m[1]; })();
  var last = { v: 0, why: '', tr: 0, back: 0 };

  function off() {
    if (forced === 1) return 'forced (?webgl=1)';
    if (forced === 2) return '';
    try { var s = JSON.parse(window.localStorage.getItem(KEY) || 'null'); if (s && Date.now() - s.t < 7 * 864e5) return s.why; } catch (e) { /* memoria */ }
    return '';
  }
  function fail(why) {   // algo de WebGL 2 salió mal: la próxima página (y una semana) va con WebGL 1
    console.warn('[ACHORADO] gl2: WebGL 2 falló (' + why + '); la próxima vez, WebGL 1');
    try { window.localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), why: String(why).slice(0, 120) })); } catch (e) { /* memoria */ }
  }

  /* ---------------- GLSL ES 1.00 → 3.00 ---------------- */
  var FRAG = 'ach_FragColor', HEAD3 = ['#version 300', 'es', '\n#define GLSL3 1\n'].join(' ').replace(' \n', '\n');
  function translate(src, frag) {
    if (/^\s*#version/.test(src)) return src;
    var s = src
      .replace(/^[ \t]*#extension[ \t]+GL_(OES_standard_derivatives|EXT_shader_texture_lod|EXT_frag_depth|EXT_draw_buffers)[^\n]*\n?/gm, '')
      .replace(/\btexture2DLod(EXT)?\s*\(/g, 'textureLod(').replace(/\btexture2DProj\s*\(/g, 'textureProj(')
      .replace(/\btexture(2D|Cube)\s*\(/g, 'texture(').replace(/\bgl_FragDepthEXT\b/g, 'gl_FragDepth');
    if (frag) {
      s = s.replace(/\bvarying\b/g, 'in');
      if (/\bgl_FragColor\b/.test(s)) s = s.replace(/\bgl_FragColor\b/g, FRAG);
      // la salida va después de la primera declaración de precisión (o al principio): vec4 sin precisión no compila
      var dec = 'layout(location = 0) out highp vec4 ' + FRAG + ';\n';
      s = s.indexOf(FRAG) >= 0 ? dec + s : s;
    } else s = s.replace(/\battribute\b/g, 'in').replace(/\bvarying\b/g, 'out');
    return HEAD3 + s;
  }

  /* ---------------- un contexto WebGL 2 que también habla WebGL 1 ---------------- */
  function patch(gl) {
    var ext = gl.getExtension.bind(gl), kinds = new WeakMap(), srcs = new WeakMap();
    var cbf = null; function colorFloat() { if (cbf === null) cbf = ext('EXT_color_buffer_float') || ext('EXT_color_buffer_half_float') || false; return cbf; }
    var CORE = {
      OES_element_index_uint: {}, OES_standard_derivatives: { FRAGMENT_SHADER_DERIVATIVE_HINT_OES: gl.FRAGMENT_SHADER_DERIVATIVE_HINT },
      WEBGL_depth_texture: { UNSIGNED_INT_24_8_WEBGL: gl.UNSIGNED_INT_24_8 },
      OES_texture_half_float: { HALF_FLOAT_OES: gl.HALF_FLOAT }, OES_texture_half_float_linear: {}, OES_texture_float: {},
      EXT_frag_depth: {}, EXT_shader_texture_lod: {}, EXT_blend_minmax: { MIN_EXT: gl.MIN, MAX_EXT: gl.MAX }, EXT_sRGB: null,
      ANGLE_instanced_arrays: { VERTEX_ATTRIB_ARRAY_DIVISOR_ANGLE: gl.VERTEX_ATTRIB_ARRAY_DIVISOR, drawArraysInstancedANGLE: gl.drawArraysInstanced.bind(gl), drawElementsInstancedANGLE: gl.drawElementsInstanced.bind(gl), vertexAttribDivisorANGLE: gl.vertexAttribDivisor.bind(gl) },
      OES_vertex_array_object: { VERTEX_ARRAY_BINDING_OES: gl.VERTEX_ARRAY_BINDING, createVertexArrayOES: gl.createVertexArray.bind(gl), deleteVertexArrayOES: gl.deleteVertexArray.bind(gl), bindVertexArrayOES: gl.bindVertexArray.bind(gl), isVertexArrayOES: gl.isVertexArray.bind(gl) }
    };
    gl.getExtension = function (n) {
      if (n === 'EXT_color_buffer_half_float' || n === 'WEBGL_color_buffer_float') return colorFloat() || null;
      if (Object.prototype.hasOwnProperty.call(CORE, n)) return CORE[n];
      return ext(n);
    };
    // WebGL 2 pide el formato interno con tamaño para medio flotante, flotante y profundidad
    var tex = gl.texImage2D.bind(gl);
    function sized(i, f, t) {
      if (t === gl.HALF_FLOAT) return i === gl.RGBA ? gl.RGBA16F : i === gl.RGB ? gl.RGB16F : i;
      if (t === gl.FLOAT) return i === gl.RGBA ? gl.RGBA32F : i === gl.RGB ? gl.RGB32F : i;
      if (i === gl.DEPTH_COMPONENT) return t === gl.UNSIGNED_SHORT ? gl.DEPTH_COMPONENT16 : gl.DEPTH_COMPONENT24;
      if (i === gl.DEPTH_STENCIL) return gl.DEPTH24_STENCIL8;
      return i;
    }
    gl.texImage2D = function (a, b, i) {
      var A = Array.prototype.slice.call(arguments);
      if (A.length >= 8) { A[2] = sized(i, A[6], A[7]); if (A.length === 8) A.push(null); } else if (A.length === 6) A[2] = sized(i, A[3], A[4]);
      if (A[2] !== i) colorFloat();
      return tex.apply(null, A);
    };
    // sombreadores: se traducen al compilar; si la traducción no compila, el original
    var cs = gl.createShader.bind(gl), ss = gl.shaderSource.bind(gl), cp = gl.compileShader.bind(gl);
    gl.createShader = function (t) { var s = cs(t); if (s) kinds.set(s, t); return s; };
    gl.shaderSource = function (s, src) { srcs.set(s, src); ss(s, translate(src, kinds.get(s) === gl.FRAGMENT_SHADER)); };
    gl.compileShader = function (s) {
      cp(s);
      if (gl.isContextLost() || gl.getShaderParameter(s, gl.COMPILE_STATUS)) { last.tr++; return; }
      var o = srcs.get(s); if (!o) return;
      if (!last.back++) console.warn('[ACHORADO] gl2: un sombreador no se pudo traducir; va en GLSL 1.00: ' + String(gl.getShaderInfoLog(s)).split('\n')[0]);
      ss(s, o); cp(s);
    };
    gl.ACH2 = true;
    return gl;
  }

  function context(cv, attrs) {
    var gl = null, why = off();
    if (!why && window.WebGL2RenderingContext) { try { gl = cv.getContext('webgl2', attrs); } catch (e) { gl = null; } }
    if (gl) { last.v = 2; last.why = ''; return patch(gl); }
    try { gl = cv.getContext('webgl', attrs) || cv.getContext('experimental-webgl', attrs); } catch (e) { gl = null; }
    if (gl) { last.v = 1; last.why = why || 'no WebGL 2'; }
    return gl;
  }
  /* ---------------- tiempo de la tarjeta gráfica (WebGL 2 + EXT_disjoint_timer_query_webgl2; Safari y muchos celulares no lo tienen) ----------------
     T.begin() … T.end() alrededor del dibujo de un cuadro; T.avg = ms promedio de la tarjeta (−1 = no se sabe). La respuesta llega unos
     cuadros después; agreste.js (pace) la usa para no bajar la calidad cuando lo lento no es la tarjeta. */
  function timer(gl) {
    var x = is(gl) && gl.getExtension('EXT_disjoint_timer_query_webgl2'); if (!x) return null;
    var pool = [], live = [], T = { ms: -1, avg: -1, t: 0, on: false };
    function poll() {
      var dis = gl.getParameter(x.GPU_DISJOINT_EXT);
      while (live.length && gl.getQueryParameter(live[0], gl.QUERY_RESULT_AVAILABLE)) {
        var q = live.shift(), ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; pool.push(q);
        if (!dis && ms > 0 && ms < 1000) { T.ms = ms; T.avg = T.avg < 0 ? ms : T.avg + (ms - T.avg) * 0.12; T.t = performance.now(); }
      }
    }
    T.begin = function () { if (T.on || live.length > 8 || gl.isContextLost()) return; var q = pool.pop() || gl.createQuery(); gl.beginQuery(x.TIME_ELAPSED_EXT, q); live.push(q); T.on = true; };
    T.end = function () { if (!T.on) return; gl.endQuery(x.TIME_ELAPSED_EXT); T.on = false; poll(); };
    T.fresh = function () { return T.avg >= 0 && performance.now() - T.t < 1500 ? T.avg : -1; };
    return T;
  }
  function is(gl) { return !!(gl && gl.ACH2); }
  function info() { return { v: last.v, why: last.why, translated: last.tr, fallbackShaders: last.back }; }

  ACH.gl2 = { context: context, is: is, info: info, timer: timer, fail: fail, off: off, translate: translate };
})();
