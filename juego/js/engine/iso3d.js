/* ACHORADO v0.18 — js/engine/iso3d.js «Vista 3D isométrica» (EXPERIMENTO, solo la Gambetta) — contrato juego/ISO3D.md
 * SOLO PRESENTACIÓN, como postfx.js: la lógica, las colisiones y la cámara 2D (G.cam) siguen iguales. Cuando está prendida,
 * ACH.render.render no pinta #world: esto dibuja el mismo mundo en WebGL (sin librerías) sobre <canvas id="world3d">:
 *   - suelo: el suelo horneado de render.js (tiles, calcomanías, lotes) como textura de un plano;
 *   - edificios: cada lote de ACH.world.LOTS es una caja. Manzana norte: techo = la parte de arriba del lote horneado,
 *     fachada = sus últimas faceEff filas (paradas como pared); manzana sur: techo = el lote entero. Costados y fondo: pared
 *     procedural del color de la fachada, con ventanas. Detrás del mapa, una fila de edificios de relleno (la ciudad sigue);
 *   - props, personajes, objetos sueltos, aves: tarjetas (billboards) con la profundidad de los PIES (como el orden por y del 2D:
 *     nada se mete en una pared). Los personajes se dibujan con el código de render.js en un atlas que se sube cada cuadro;
 *   - capas planas: cadáveres, botín, fuego… (pegadas al suelo) y golpes, chispas, puntería (encima de todo);
 *   - luz: ambiente de día/noche (ACH.noche), pozos de luz de los postes de render.js, niebla de distancia;
 *   - lo que tapa a Alexander (edificios del lado de la cámara, copas, postes) se vuelve transparente.
 * Controles: WASD siguen a la pantalla (W = hacia arriba de la pantalla), el clic apunta al suelo bajo el cursor.
 *   , y . giran la cámara · - y = acercan/alejan · F4 prende/apaga · Pausa ▸ OPCIONES ▸ VISTA.
 * Se guarda en localStorage['ach.iso3d'] ('1' | '0'); ?iso=1 / ?iso=0 lo fuerza sin guardarlo. Sin WebGL: siempre 2D.
 * API: ACH.iso3d = { on(), want(), set(b), toggle(), available(), toView(x, y, z), pick(lx, ly), P, stats() }
 */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var KEY = 'ach.iso3d';

  // ---------------- Parámetros (en vivo: ACH.iso3d.P.x = …) ----------------
  var P = {
    elev: 50,          // elevación de la cámara (grados sobre el horizonte)
    yaw: 35,           // giro: >0 = la cámara mira desde el suroeste (la avenida corre en diagonal, hacia arriba a la derecha)
    yawMax: 60,        // tope del giro con , y .
    rotSpeed: 70,      // grados por segundo al mantener , o .
    fov: 28,           // apertura vertical (grados): baja = más «isométrica»
    viewW: 470,        // ancho de mundo visible a la altura de Alexander (px de mundo) con zoom 1
    zoom: 1, zoomMin: 0.6, zoomMax: 1.7,
    hs: 1.3,           // alto de las paredes = px de la fachada horneada × hs (la cámara inclinada las acorta)
    lookAhead: 34,     // la cámara se adelanta hacia donde mira Alexander (px de mundo)
    camSmooth: 6,
    fogNear: 330, fogFar: 900, fogCol: [0.075, 0.07, 0.09],
    propAlign: 0.35,   // tarjetas de props: 0 = paradas a lo largo de la calle (eje x del mundo), 1 = de frente a la cámara
    shadow: 0.42,      // sombra de contacto de los personajes
    fadeTo: 0.32,      // lo que tapa a Alexander baja a esto
    sideK: 0.78, backK: 0.62, topK: 1.0,   // luz por cara (el arte ya trae su sombreado: es leve)
    lightK: 1.15,      // fuerza de los pozos de luz de noche
    dayLights: 0.12,   // de día, los postes casi no se notan
    entLift: 0.42,     // de noche los personajes se leen mejor (como entityLift del 2D)
    // --- volumen (v2) ---
    vol: 0.75,         // relieve de los sprites: los bordes toman luz del sol o de los postes (0 = planos)
    thick: 2, thickStep: 0.6, thickK: 0.42,   // grosor de personajes y props: capas detrás, oscuras (el canto del recorte)
    turnK: 0.55,       // en diagonal, la tarjeta de Alexander gira hacia donde mira (× el ángulo en pantalla)
    sunDir: [0.45, 1], sunElev: 55,           // el sol del 2D: del noroeste, todo proyecta al sureste
    shadowLen: 0.55, shadowA: 0.36, lampShadowA: 0.42, shadowCol: [0.16, 0.14, 0.25],
    solidK: 1.35,      // vehículos y puestos: alto = px del sprite × solidK; fondo = su huella (fh)
    wallAO: 0.3,       // pie de las paredes más oscuro
    rim: 1, clutter: 1,                       // parapetos/cornisas y cosas en las azoteas (tanques, fierros, cuartitos)
    slashT: 0.26, slashSweep: 0.075, slashZ: 13, slashW: 12,   // estela 3D del guitarrazo
    dprMax: 2, maxW: 2400,
    atlas: 1024, slot: 128, slotAx: 64, slotAy: 104
  };

  // ---------------- Preferencia ----------------
  var forced = null;
  (function () {
    var m = /[?&]iso=(\w+)/.exec(location.search || '');
    if (m) forced = /^(1|on|si|sí|true|3d)$/i.test(m[1]);
  })();
  function readPref() { try { return window.localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  var user = readPref();
  function want() { return forced !== null ? forced : user; }
  function set(b) {
    b = !!b; forced = null; user = b;
    if (b && ACH.primera && ACH.primera.on && ACH.primera.on()) { try { ACH.primera.set(false, true); } catch (e) { /* nada */ } }   // la primera persona (PRIMERA-PERSONA.md) no va junto
    try { window.localStorage.setItem(KEY, b ? '1' : '0'); } catch (e) { /* nada */ }
    sync();
    return b;
  }
  function G0() { return ACH.G || (ACH.game && ACH.game.G) || null; }
  function levelOk() {
    var W = ACH.world, L = ACH.levels;
    if (!W || !W.LOTS || !W.ROW || W.groundTile) return false;
    if (ACH.game && ACH.game.levelId) { try { return ACH.game.levelId() === 'gambetta'; } catch (e) { return false; } }
    return !(L && L.cerro && W === L.cerro.world);
  }
  var failed = '';
  function available() { return !failed && levelOk(); }
  function active() { return want() && available() && !!ensureGL(); }

  // ---------------- Lienzo y WebGL ----------------
  var cv = null, gl = null, progW = null, progC = null, lost = false, ui = null, uiG = null;
  function ensureCanvas() {
    if (cv && cv.isConnected) return cv;
    var w = document.getElementById('world'); if (!w || !w.parentNode) return null;
    if (!cv) {
      cv = document.createElement('canvas'); cv.id = 'world3d';
      cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; failed = 'contexto perdido'; sync(); });
    }
    w.parentNode.insertBefore(cv, w.nextSibling);
    if (!ui) { ui = document.createElement('canvas'); ui.id = 'world3dui'; uiG = ui.getContext('2d'); }
    if (ui.parentNode !== w.parentNode || cv.nextSibling !== ui) w.parentNode.insertBefore(ui, cv.nextSibling);
    return cv;
  }
  function ensureGL() {
    if (gl) return gl;
    if (failed) return null;
    var c = ensureCanvas(); if (!c) return null;
    try { gl = c.getContext('webgl', { antialias: true, alpha: false, depth: true, stencil: true, premultipliedAlpha: false, preserveDrawingBuffer: true }) || c.getContext('experimental-webgl'); }
    catch (e) { gl = null; }
    if (!gl) { failed = 'sin WebGL'; console.warn('[ACHORADO] iso3d: sin WebGL → 2D'); return null; }
    try { buildPrograms(); } catch (e2) { failed = String(e2 && e2.message || e2); gl = null; console.warn('[ACHORADO] iso3d: ' + failed); return null; }
    return gl;
  }

  var HEAD = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  var NL = 12;
  var LIGHT_FN =
    'uniform vec3 u_amb; uniform vec4 u_L[' + NL + ']; uniform vec3 u_LC[' + NL + '];\n' +
    'vec3 lightAt(vec3 p) {\n' +
    '  vec3 c = u_amb;\n' +
    '  for (int i = 0; i < ' + NL + '; i++) {\n' +
    '    vec4 L = u_L[i]; if (L.w <= 0.0) continue;\n' +
    '    float d = length(vec2(p.x - L.x, (p.y - L.y) * 1.15)) + max(0.0, p.z - 40.0) * 0.6;\n' +
    '    float k = clamp(1.0 - d / L.z, 0.0, 1.0);\n' +
    '    c += u_LC[i] * (k * k) * L.w;\n' +
    '  }\n' +
    '  return c;\n' +
    '}\n';
  var FOG_FN =
    'uniform vec3 u_fogCol; uniform vec3 u_fog; uniform vec2 u_target;\n' +   // u_fog = (near, far, fuerza)
    'vec3 fogged(vec3 col, vec3 p) { float f = smoothstep(u_fog.x, u_fog.y, length(p.xy - u_target)) * u_fog.z; return mix(col, u_fogCol, f); }\n';
  // mundo estático: suelo, cajas, relleno. a_box = índice de caja → alfa (u_boxA) para el desvanecido de lo que tapa a Alexander
  var VS_W =
    'attribute vec3 a_pos; attribute vec2 a_uv; attribute float a_shade; attribute float a_box;\n' +
    'uniform mat4 u_mvp; uniform float u_boxA[64];\n' +
    'varying vec2 v_uv; varying float v_shade; varying vec3 v_p; varying float v_a;\n' +
    'void main() { v_uv = a_uv; v_shade = a_shade; v_p = a_pos; v_a = u_boxA[int(a_box + 0.5)]; gl_Position = u_mvp * vec4(a_pos, 1.0); }\n';
  var FS_W = HEAD + LIGHT_FN + FOG_FN +
    'uniform sampler2D u_tex; uniform float u_pass; uniform float u_ao;\n' +   // 0 = opacos (a = 1), 1 = desvanecidos (a < 1)
    'varying vec2 v_uv; varying float v_shade; varying vec3 v_p; varying float v_a;\n' +
    'void main() {\n' +
    '  if (u_pass < 0.5 ? v_a < 0.995 : v_a >= 0.995) discard;\n' +
    '  vec4 t = texture2D(u_tex, v_uv);\n' +
    '  float ao = v_p.z > 0.3 ? mix(1.0 - u_ao, 1.0, smoothstep(0.0, 18.0, v_p.z)) : 1.0;\n' +   // pie de pared en sombra
    '  vec3 c = t.rgb * v_shade * ao * lightAt(v_p);\n' +
    '  gl_FragColor = vec4(fogged(c, v_p), v_a);\n' +
    '}\n';
  // tarjetas y quads planos: a_feet = punto de los pies (la profundidad de toda la tarjeta sale de ahí); a_lit: 0 = con luz, 1 = sin luz
  // a_lit: 0 = con luz (y el «lift» nocturno de los personajes), 1 = sin luz, −1 = con luz pero sin lift (vehículos sólidos).
  // v_ld = de dónde viene la luz, en el plano de la tarjeta (x derecha, y arriba, z hacia la cámara): el sol y los postes cercanos.
  var VS_C =
    'attribute vec3 a_pos; attribute vec3 a_feet; attribute vec2 a_uv; attribute vec4 a_col; attribute float a_lit;\n' +
    'uniform mat4 u_mvp; uniform float u_bias; uniform float u_lift; uniform vec4 u_sun; uniform vec2 u_camR; uniform vec2 u_camB;\n' +
    LIGHT_FN +
    'uniform vec3 u_fog; uniform vec2 u_target;\n' +
    'varying vec2 v_uv; varying vec4 v_col; varying vec3 v_light; varying float v_fog; varying vec3 v_ld;\n' +
    'vec3 lightDir(vec3 p) {\n' +
    '  vec3 d = u_sun.xyz * u_sun.w;\n' +
    '  for (int i = 0; i < ' + NL + '; i++) {\n' +
    '    vec4 L = u_L[i]; if (L.w <= 0.0) continue;\n' +
    '    vec2 q = L.xy - p.xy; float dl = length(q) + 1.0;\n' +
    '    float k = clamp(1.0 - dl / (L.z * 1.3), 0.0, 1.0);\n' +
    '    d += normalize(vec3(dot(q, u_camR) / dl, 0.8, dot(q, u_camB) / dl * 0.7 + 0.3)) * (k * k * min(L.w, 1.5) * 2.0);\n' +
    '  }\n' +
    '  return length(d) > 0.01 ? normalize(d) : vec3(0.0, 0.5, 0.86);\n' +
    '}\n' +
    'void main() {\n' +
    '  vec4 c = u_mvp * vec4(a_pos, 1.0); vec4 f = u_mvp * vec4(a_feet, 1.0);\n' +
    '  c.z = (f.z / f.w - u_bias) * c.w;\n' +
    '  gl_Position = c; v_uv = a_uv; v_col = a_col;\n' +
    '  float lit = clamp(a_lit, 0.0, 1.0), lf = a_lit < -0.5 ? 0.0 : 1.0 - lit;\n' +
    '  vec3 l = lightAt(a_feet + vec3(0.0, 0.0, 12.0)); l = mix(l, max(l, vec3(1.0)), u_lift * lf * step(0.5, a_col.a));\n' +
    '  v_light = mix(l, vec3(1.0), lit);\n' +
    '  v_fog = smoothstep(u_fog.x, u_fog.y, length(a_feet.xy - u_target)) * u_fog.z * (1.0 - lit);\n' +
    '  v_ld = lightDir(a_feet);\n' +
    '}\n';
  // u_vol > 0: relieve. La normal sale del borde del sprite (gradiente de alfa a 1 y 2 texeles): el borde que mira a la luz se
  // aclara y el otro se oscurece, como un cojín; el interior queda igual.
  var FS_C = HEAD +
    'uniform sampler2D u_tex; uniform float u_cut; uniform vec3 u_fogCol; uniform float u_vol; uniform vec2 u_ts;\n' +
    'varying vec2 v_uv; varying vec4 v_col; varying vec3 v_light; varying float v_fog; varying vec3 v_ld;\n' +
    'void main() {\n' +
    '  vec4 t = texture2D(u_tex, v_uv);\n' +
    '  if (t.a < u_cut) discard;\n' +
    '  vec3 c = t.rgb * v_col.rgb * v_light;\n' +
    '  if (u_vol > 0.0) {\n' +
    '    vec2 dx = vec2(u_ts.x, 0.0), dy = vec2(0.0, u_ts.y);\n' +
    '    float gx = texture2D(u_tex, v_uv - dx).a - texture2D(u_tex, v_uv + dx).a + 0.5 * (texture2D(u_tex, v_uv - 2.0 * dx).a - texture2D(u_tex, v_uv + 2.0 * dx).a);\n' +
    '    float gy = texture2D(u_tex, v_uv + dy).a - texture2D(u_tex, v_uv - dy).a + 0.5 * (texture2D(u_tex, v_uv + 2.0 * dy).a - texture2D(u_tex, v_uv - 2.0 * dy).a);\n' +
    '    vec3 n = normalize(vec3(gx, gy, 1.2));\n' +
    '    c *= clamp(1.0 + u_vol * (dot(n, v_ld) - v_ld.z), 0.55, 1.5);\n' +
    '  }\n' +
    '  gl_FragColor = vec4(mix(c, u_fogCol, v_fog), t.a * v_col.a);\n' +
    '}\n';

  function compile(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(s));
    return s;
  }
  function program(vs, fs, attrs) {
    var p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    attrs.forEach(function (a, i) { gl.bindAttribLocation(p, i, a); });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
    var U = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var info = gl.getActiveUniform(p, i), nm = info.name.replace(/\[0\]$/, ''); U[nm] = gl.getUniformLocation(p, nm); }
    return { p: p, U: U, n: attrs.length };
  }
  function buildPrograms() {
    progW = program(VS_W, FS_W, ['a_pos', 'a_uv', 'a_shade', 'a_box']);
    progC = program(VS_C, FS_C, ['a_pos', 'a_feet', 'a_uv', 'a_col', 'a_lit']);
    cardBuf = gl.createBuffer();
  }

  // ---------------- Texturas ----------------
  var TEX = typeof WeakMap === 'function' ? new WeakMap() : null, texList = [];
  function newTex(src, w, h) {
    var t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    t._w = src ? src.width : w; t._h = src ? src.height : h;   // para el relieve (tamaño de un texel)
    return t;
  }
  function upload(t, src) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); }
  // textura de un sprite estático (props): una vez por lienzo
  function texOf(c) {
    if (!c || !c.width) return null;
    var e = TEX ? TEX.get(c) : c.__iso3d;
    if (e && e.gen === gen) return e.t;
    var t = newTex(c);
    if (TEX) TEX.set(c, { t: t, gen: gen }); else c.__iso3d = { t: t, gen: gen };
    texList.push(t);
    return t;
  }
  function mk(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // ---------------- Mundo estático (se arma al cambiar de nivel o de suelo horneado) ----------------
  var gen = 0, built = null, meshG = null, meshS = null, gTex = null, sTex = null, BOX = [];
  var T = 16;
  function hash(a, b) { var h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0); }
  function rnd(s) { return (hash(s, 9137) % 10000) / 10000; }
  function faceOfFloors(n) { return { 0: 2, 1: 3, 2: 5, 3: 7 }[n] || 3; }
  function shade(rgb, k) { return [Math.max(0, Math.min(255, Math.round(rgb[0] * k))), Math.max(0, Math.min(255, Math.round(rgb[1] * k))), Math.max(0, Math.min(255, Math.round(rgb[2] * k)))]; }
  function css(rgb) { return 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')'; }

  // color dominante (mediana por canal) de un rectángulo del suelo horneado, sin los píxeles muy oscuros (contorno, ventanas)
  function colorOf(px, W, x0, y0, w, h) {
    var r = [], g = [], b = [], x, y, i;
    for (y = y0; y < y0 + h; y += 2) for (x = x0; x < x0 + w; x += 2) {
      if (x < 0 || y < 0 || x >= W.W || y >= W.H) continue;
      i = (y * W.W + x) * 4;
      if (px[i] + px[i + 1] + px[i + 2] < 120) continue;
      r.push(px[i]); g.push(px[i + 1]); b.push(px[i + 2]);
    }
    if (!r.length) return [120, 110, 100];
    function med(a) { a.sort(function (p, q) { return p - q; }); return a[a.length >> 1]; }
    return [med(r), med(g), med(b)];
  }
  // pared procedural: revoque con manchas, una franja por piso con ventanas, parapeto arriba y zócalo sucio abajo
  function paintWall(g, x, y, w, h, base, seed, floors, windows) {
    g.fillStyle = css(base); g.fillRect(x, y, w, h);
    var i, n = Math.round(w * h / 18);
    for (i = 0; i < n; i++) {
      var hx = hash(seed + i, 1), k = 0.86 + (hash(seed, i) % 100) / 400;
      g.fillStyle = css(shade(base, k)); g.fillRect(x + hx % w, y + (hash(i, seed) % h), 1 + (hx >> 8) % 3, 1);
    }
    g.fillStyle = css(shade(base, 1.12)); g.fillRect(x, y, w, 3);
    g.fillStyle = css(shade(base, 0.7)); g.fillRect(x, y + 3, w, 1);
    g.fillStyle = 'rgba(30,24,20,.35)'; g.fillRect(x, y + h - 5, w, 5);
    if (!windows || floors < 1) return;
    var fh = (h - 6) / floors;
    for (var f = 0; f < floors; f++) {
      var fy = Math.round(y + 6 + f * fh);
      if (f > 0) { g.fillStyle = css(shade(base, 0.8)); g.fillRect(x, fy - 1, w, 1); }
      var ww = 9, wh = Math.min(13, Math.round(fh * 0.45)), gap = 26 + (seed % 3) * 6;
      for (var wx = x + 8 + (seed % 9); wx + ww < x + w - 4; wx += gap) {
        if (hash(wx, seed + f) % 7 === 0) continue;
        var wy = Math.round(fy + fh * 0.28);
        g.fillStyle = css(shade(base, 0.55)); g.fillRect(wx - 1, wy - 1, ww + 2, wh + 2);
        var lit = hash(wx + f, seed) % 9 === 0;
        g.fillStyle = lit ? '#e8b65a' : (hash(wx, f) % 3 ? '#232733' : '#3a4152'); g.fillRect(wx, wy, ww, wh);
        g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(wx, wy, ww, 1);
        if (!lit && hash(f, wx) % 4 === 0) { g.fillStyle = '#4a3a2c'; g.fillRect(wx, wy + wh - 3, ww, 3); }
      }
    }
  }

  function Mesh() { this.v = []; this.n = 0; this.buf = null; }
  Mesh.prototype.quad = function (a, b, c, d, uv, sh, box) {   // a,b,c,d = esquinas [x,y,z] (en orden), uv = [u0,v0,u1,v1] para a→(u0,v0) … c→(u1,v1)
    var V = this.v, U = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]], P4 = [a, b, c, d], idx = [0, 1, 2, 0, 2, 3];
    for (var k = 0; k < 6; k++) { var q = P4[idx[k]], t = U[idx[k]]; V.push(q[0], q[1], q[2], t[0], t[1], sh, box); }
    this.n += 6;
  };
  Mesh.prototype.upload = function () {
    if (!this.buf) this.buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.v), gl.STATIC_DRAW);
    this.v = null;
  };

  function buildWorld() {
    var W = ACH.world, R = ACH.render, Lr = R.layers(), ground = Lr.ground, high = Lr.high;
    if (!ground) return false;
    gen++;
    texList.forEach(function (t) { gl.deleteTexture(t); }); texList.length = 0;
    T = W.T;
    var HS = P.hs, i, j;
    // textura del suelo: suelo horneado + capa alta (toldos, letreros bandera) recortada a los lotes (los cables sobre la pista no)
    var gc = mk(W.W, W.H), gg = gc.getContext('2d');
    gg.drawImage(ground, 0, 0);
    if (high) {
      gg.save(); gg.beginPath();
      W.LOTS.forEach(function (f) { if (f.side === 'N' && !f.walk) gg.rect(f.c0 * T, f.r0 * T, (f.c1 - f.c0 + 1) * T, (f.r1 - f.r0 + 1) * T); });
      gg.clip(); gg.drawImage(high, 0, 0); gg.restore();
    }
    var px = null;
    try { px = gg.getImageData(0, 0, W.W, W.H).data; } catch (e) { px = null; }
    if (gTex) gl.deleteTexture(gTex);
    gTex = newTex(gc);

    // atlas de paredes procedurales (costados, fondos, relleno). Fila 0: un cuadro de color liso para el plano de abajo.
    var SA = 2048, sc = mk(SA, SA), sg = sc.getContext('2d'), sx = 8, sy = 0, rowH = 0;
    sg.fillStyle = '#2b2a30'; sg.fillRect(0, 0, 8, 8);   // el plano de abajo: asfalto oscuro que se pierde en la niebla
    function strip(w, h) {
      w = Math.max(4, Math.min(SA, Math.round(w))); h = Math.max(4, Math.min(SA, Math.round(h)));
      if (sx + w > SA) { sx = 0; sy += rowH + 2; rowH = 0; }
      if (sy + h > SA) return null;
      var r = { x: sx, y: sy, w: w, h: h }; sx += w + 2; rowH = Math.max(rowH, h);
      return r;
    }
    function uvOf(r) { return [r.x / SA, r.y / SA, (r.x + r.w) / SA, (r.y + r.h) / SA]; }

    meshG = new Mesh(); meshS = new Mesh(); BOX = [{ fixed: true }];
    var GW = W.W, GH = W.H;
    // plano de abajo (más allá del mapa) y el suelo
    meshS.quad([-3000, -2400, -0.6], [GW + 3000, -2400, -0.6], [GW + 3000, GH + 2400, -0.6], [-3000, GH + 2400, -0.6], [0.5 / SA, 0.5 / SA, 7.5 / SA, 7.5 / SA], 1, 0);
    meshG.quad([0, 0, 0], [GW, 0, 0], [GW, GH, 0], [0, GH, 0], [0, 0, 1, 1], 1, 0);

    function guv(x0, y0, x1, y1) { return [x0 / GW, y0 / GH, x1 / GW, y1 / GH]; }
    // v2: muestras de color (revoque con grano) para las piezas sólidas: parapetos, tanques, fierros, cuartitos de azotea
    var SWT = {};
    function swatch(rgb) {
      var key = rgb.join(','); if (SWT[key]) return SWT[key];
      var r = strip(8, 8); if (!r) return [0.5 / SA, 0.5 / SA, 7.5 / SA, 7.5 / SA];
      sg.fillStyle = css(rgb); sg.fillRect(r.x, r.y, 8, 8);
      for (var q = 0; q < 12; q++) { sg.fillStyle = css(shade(rgb, 0.86 + (hash(q, r.x) % 28) / 100)); sg.fillRect(r.x + hash(r.y, q) % 8, r.y + hash(q, r.y + 3) % 8, 1, 1); }
      return (SWT[key] = [(r.x + 1) / SA, (r.y + 1) / SA, (r.x + 7) / SA, (r.y + 7) / SA]);
    }
    // caja maciza de un color (luz por cara: el sol viene del noroeste)
    function sbox(x0, y0, z0, x1, y1, z1, rgb, id) {
      var uv = swatch(rgb);
      meshS.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], uv, 1.06, id);   // arriba
      meshS.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], uv, 0.86, id);   // sur
      meshS.quad([x1, y0, z1], [x0, y0, z1], [x0, y0, z0], [x1, y0, z0], uv, 0.95, id);   // norte
      meshS.quad([x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0], uv, 0.92, id);   // oeste
      meshS.quad([x1, y1, z1], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], uv, 0.7, id);    // este
    }
    // parapeto con cornisa: un borde que sobresale `o` px de la fachada (desde 3 px bajo el techo) y sube `ph` px sobre él,
    // de `th` px de ancho hacia adentro (la azotea queda hundida: se ve su pared interior)
    function rim(x0, y0, x1, y1, h, rgb, id) {
      var o = 1.5, ph = 4.5, th = 2.5, X0 = x0 - o, X1 = x1 + o, Y0 = y0 - o, Y1 = y1 + o, zb = h - 3, zt = h + ph;
      var ix0 = x0 + th, ix1 = x1 - th, iy0 = y0 + th, iy1 = y1 - th;
      if (ix1 - ix0 < 4 || iy1 - iy0 < 4) return;
      var uv = swatch(shade(rgb, 1.06)), uvi = swatch(shade(rgb, 0.78));
      meshS.quad([X0, Y1, zt], [X1, Y1, zt], [X1, Y1, zb], [X0, Y1, zb], uv, 0.92, id);
      meshS.quad([X1, Y0, zt], [X0, Y0, zt], [X0, Y0, zb], [X1, Y0, zb], uv, 0.8, id);
      meshS.quad([X0, Y0, zt], [X0, Y1, zt], [X0, Y1, zb], [X0, Y0, zb], uv, 0.88, id);
      meshS.quad([X1, Y1, zt], [X1, Y0, zt], [X1, Y0, zb], [X1, Y1, zb], uv, 0.72, id);
      meshS.quad([X0, Y0, zt], [X1, Y0, zt], [X1, iy0, zt], [X0, iy0, zt], uv, 1.1, id);
      meshS.quad([X0, iy1, zt], [X1, iy1, zt], [X1, Y1, zt], [X0, Y1, zt], uv, 1.1, id);
      meshS.quad([X0, iy0, zt], [ix0, iy0, zt], [ix0, iy1, zt], [X0, iy1, zt], uv, 1.1, id);
      meshS.quad([ix1, iy0, zt], [X1, iy0, zt], [X1, iy1, zt], [ix1, iy1, zt], uv, 1.1, id);
      meshS.quad([ix0, iy0, zt], [ix1, iy0, zt], [ix1, iy0, h], [ix0, iy0, h], uvi, 0.95, id);   // pared interior norte (mira al sur)
      meshS.quad([ix1, iy1, zt], [ix0, iy1, zt], [ix0, iy1, h], [ix1, iy1, h], uvi, 0.6, id);
      meshS.quad([ix0, iy1, zt], [ix0, iy0, zt], [ix0, iy0, h], [ix0, iy1, h], uvi, 0.7, id);
      meshS.quad([ix1, iy0, zt], [ix1, iy1, zt], [ix1, iy1, h], [ix1, iy0, h], uvi, 0.85, id);
    }
    // azotea limeña: tanque (negro, azul o crema) sobre su base, fierros de construcción en las esquinas, cuartito con puerta
    function clutter(rx0, ry0, rx1, ry1, h, rgb, seed, id) {
      var w = rx1 - rx0, d = ry1 - ry0; if (w < 22 || d < 14) return;
      function r(k) { return rnd(seed * 13 + k); }
      var cuarto = r(9) < 0.38 && w > 40 && d > 22;
      if (cuarto) {
        var cw = Math.round(16 + r(10) * 8), cd = Math.round(12 + r(11) * 5), cx = rx0 + 4 + Math.round(r(12) * (w - cw - 8)), cy = ry0 + 3;
        sbox(cx, cy, h, cx + cw, cy + cd, h + 15, shade(rgb, 0.96), id);
        var dx = cx + 3 + Math.round(r(13) * (cw - 10));
        meshS.quad([dx, cy + cd + 0.06, h + 11], [dx + 6, cy + cd + 0.06, h + 11], [dx + 6, cy + cd + 0.06, h], [dx, cy + cd + 0.06, h], swatch([52, 40, 34]), 1, id);
        rx0 = Math.min(rx1 - 14, cx + cw + 2) > cx + cw ? cx + cw + 2 : rx0;   // el tanque, al lado
      }
      if (r(1) < 0.7 && rx1 - rx0 > 14) {
        var tw = 9 + Math.round(r(2) * 3), tx = rx0 + 3 + Math.round(r(3) * Math.max(0, rx1 - rx0 - tw - 6)), ty = ry0 + 3 + Math.round(r(4) * Math.max(0, d - tw - 7));
        var tc = r(5) < 0.62 ? [40, 41, 46] : (r(5) < 0.82 ? [64, 104, 152] : [196, 180, 146]);
        sbox(tx - 1, ty - 1, h, tx + tw + 1, ty + tw + 1, h + 3, [96, 92, 88], id);
        sbox(tx, ty, h + 3, tx + tw, ty + tw, h + 14, tc, id);
        sbox(tx + 3, ty + 3, h + 14, tx + tw - 3, ty + tw - 3, h + 15, shade(tc, 1.25), id);   // tapa
      }
      if (r(6) < 0.55) {   // fierros: 2 o 3 esquinas, 3 varillas cada una
        var cs = [[x0c(), y0c()], [x1c(), y0c()], [x0c(), y1c()], [x1c(), y1c()]];
        for (var k = 0; k < 4; k++) {
          if (r(20 + k) < 0.45) continue;
          for (var v = 0; v < 3; v++) { var vx = cs[k][0] + (v % 2) * 2, vy = cs[k][1] + (v >> 1) * 2; sbox(vx, vy, h, vx + 0.9, vy + 0.9, h + 8 + r(30 + k * 3 + v) * 8, [118, 66, 40], id); }
        }
      }
      function x0c() { return rx0 + 3; } function x1c() { return rx1 - 6; } function y0c() { return ry0 + 3; } function y1c() { return ry1 - 6; }
    }
    // caja: huella x0..x1 × y0..y1, alto h. top: uv del techo (en el suelo); front: uv de la fachada sur (o null → pared procedural)
    function box(x0, y0, x1, y1, h, top, front, wallCol, seed, floors, id, skip) {
      skip = skip || {};
      if (top) meshG.quad([x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h], top, P.topK, id);
      // sur (mira a la cámara)
      if (front) meshG.quad([x0, y1, h], [x1, y1, h], [x1, y1, 0], [x0, y1, 0], front, 1, id);
      else { var rs = strip(x1 - x0, h / HS); if (rs) { paintWall(sg, rs.x, rs.y, rs.w, rs.h, shade(wallCol, 0.9), seed + 7, floors, true); meshS.quad([x0, y1, h], [x1, y1, h], [x1, y1, 0], [x0, y1, 0], uvOf(rs), P.backK + 0.1, id); } }
      // costados oeste y este (desde la altura del vecino pegado, si lo hay)
      [['W', x0, y1, x0, y0], ['E', x1, y0, x1, y1]].forEach(function (sd) {
        var z0 = skip[sd[0]] || 0; if (z0 >= h - 0.5) return;
        var rw = strip(y1 - y0, (h - z0) / HS); if (!rw) return;
        paintWall(sg, rw.x, rw.y, rw.w, rw.h, shade(wallCol, 0.92), seed + (sd[0] === 'W' ? 1 : 2), Math.max(1, Math.round(floors * (h - z0) / h)), true);
        meshS.quad([sd[1], sd[2], h], [sd[3], sd[4], h], [sd[3], sd[4], z0], [sd[1], sd[2], z0], uvOf(rw), P.sideK, id);
      });
      // fondo (norte): casi nunca se ve, pero con la cámara girada asoma
      var rb = strip(x1 - x0, h / HS);
      if (rb) { paintWall(sg, rb.x, rb.y, rb.w, rb.h, shade(wallCol, 0.85), seed + 3, floors, true); meshS.quad([x1, y0, h], [x0, y0, h], [x0, y0, 0], [x1, y0, 0], uvOf(rb), P.backK, id); }
    }
    // alto de un lote (px de mundo, ya × HS) y su cara (filas de fachada)
    function lotH(f) {
      if (f.walk) return 0;
      if (f.side === 'N') return Math.max(2, f.faceEff || f.face || faceOfFloors(f.floors)) * T * HS;
      if (f.arch === 'cerro') return 2 * T * HS;
      return faceOfFloors(f.floors) * T * HS;
    }
    var LOTS = W.LOTS;
    for (i = 0; i < LOTS.length; i++) {
      var f = LOTS[i];
      if (f.walk) continue;
      var x0 = f.c0 * T, x1 = (f.c1 + 1) * T, y0 = f.r0 * T, y1 = (f.r1 + 1) * T, h = lotH(f), id = BOX.length;
      if (id >= 64) break;
      // vecinos pegados (misma franja de filas): su alto tapa la parte de abajo del costado
      var skip = {};
      for (j = 0; j < LOTS.length; j++) {
        var g2 = LOTS[j]; if (g2 === f || g2.walk || g2.r0 > f.r0 || g2.r1 < f.r1) continue;
        if (g2.c1 + 1 === f.c0) skip.W = Math.min(lotH(g2), h);
        if (g2.c0 === f.c1 + 1) skip.E = Math.min(lotH(g2), h);
      }
      var face = f.side === 'N' ? Math.max(1, f.faceEff || f.face || 3) : 0, rows = f.r1 - f.r0 + 1;
      var col = px ? colorOf(px, W, x0 + 4, f.side === 'N' ? y1 - face * T + 6 : y0 + 4, Math.max(8, x1 - x0 - 8), f.side === 'N' ? face * T - 12 : 24) : [130, 120, 110];
      var top, front = null;
      if (f.side === 'N') {
        var roofY1 = y1 - face * T;
        top = roofY1 - y0 >= 4 ? guv(x0, y0, x1, roofY1) : guv(x0, y1 - face * T, x1, y1 - face * T + 3);   // sin techo en el arte: la cornisa estirada
        front = guv(x0, y1 - face * T, x1, y1);
      } else top = guv(x0, y0, x1, y1);
      meshS.quad([x0, y0, 0.05], [x1, y0, 0.05], [x1, y1, 0.05], [x0, y1, 0.05], [0.5 / SA, 0.5 / SA, 7.5 / SA, 7.5 / SA], 1, 0);   // piso oscuro: el arte del lote no se repite en el suelo al desvanecer
      box(x0, y0, x1, y1, h, top, front, col, hash(i, 77) % 1000, f.side === 'N' ? Math.max(1, f.floors) : Math.max(1, f.floors), id, skip);
      if (P.rim && f.arch !== 'cerro' && h > 30) rim(x0, y0, x1, y1, h, col, id);
      if (P.clutter && f.arch !== 'cerro' && h > 30) clutter(x0 + 3, y0 + 3, x1 - 3, y1 - 3, h, col, hash(i, 91) % 1000, id);
      BOX.push({ x0: x0, y0: y0, x1: x1, y1: y1, h: h, a: 1, lot: f.id, side: f.side, rows: rows });
    }
    // relleno: la ciudad sigue detrás del mapa (norte, oeste y este)
    var PAL = [[118, 104, 92], [136, 120, 98], [104, 108, 112], [142, 114, 96], [96, 92, 98], [124, 118, 106], [150, 128, 104]];
    function filler(xa, xb, ya, yb, hMin, hMax, seed) {
      var x = xa, k = 0;
      while (x < xb && k < 80) {
        var w = 48 + Math.round(rnd(seed + k) * 90), d = 60 + Math.round(rnd(seed + k + 50) * (yb - ya - 60));
        var hh = (hMin + rnd(seed + k + 99) * (hMax - hMin)) * HS, c = PAL[hash(seed, k) % PAL.length];
        var y1b = yb - Math.round(rnd(seed + k + 7) * 10), y0b = y1b - d, rt = strip(w, d);
        if (rt) {
          sg.fillStyle = css(shade(c, 0.62)); sg.fillRect(rt.x, rt.y, rt.w, rt.h);
          sg.fillStyle = css(shade(c, 0.78)); sg.fillRect(rt.x, rt.y, rt.w, 2); sg.fillRect(rt.x, rt.y, 2, rt.h);
          for (var q = 0; q < 3; q++) { sg.fillStyle = css(shade(c, 0.5)); sg.fillRect(rt.x + 6 + hash(k, q) % Math.max(1, rt.w - 18), rt.y + 6 + hash(q, k) % Math.max(1, rt.h - 18), 10, 8); }
          meshS.quad([x, y0b, hh], [x + w, y0b, hh], [x + w, y1b, hh], [x, y1b, hh], uvOf(rt), 0.9, 0);
        }
        box(x, y0b, x + w, y1b, hh, null, null, c, seed * 31 + k, Math.max(1, Math.round(hh / HS / 38)), 0);
        if (P.rim) rim(x, y0b, x + w, y1b, hh, c, 0);
        if (P.clutter && k % 2 === 0) clutter(x + 3, y0b + 3, x + w - 3, y1b - 3, hh, c, seed * 7 + k, 0);
        x += w; k++;
      }
    }
    filler(-420, GW + 420, -300, -2, 90, 230, 11);
    filler(-420, 0, 0, 11 * T, 60, 140, 23);
    filler(-420, 0, 39 * T, GH + 200, 50, 120, 37);
    filler(GW, GW + 420, 0, 11 * T, 60, 140, 51);
    filler(GW, GW + 420, 14 * T, GH + 200, 70, 150, 67);
    if (sTex) gl.deleteTexture(sTex);
    sTex = newTex(sc);
    meshG.upload(); meshS.upload();
    built = { W: W, ground: ground };
    return true;
  }

  // ---------------- Cámara ----------------
  var C = { tx: 0, ty: 0, yaw: P.yaw, zoom: P.zoom, eye: [0, 0, 0], f: [0, 0, 0], r: [1, 0, 0], u: [0, 0, 1], mvp: new Float32Array(16),
    aspect: 16 / 9, th: 0.25, dist: 500, lw: 480, lh: 270, init: false, lookX: 0, lookY: 0, shX: 0, shY: 0 };
  function camUpdate(G, dt) {
    var V = ACH.render.VIEW, p = G.player, DIRV = ACH.ent && ACH.ent.DIRV;
    var tx, ty;
    if (G.lookAt) { tx = G.lookAt.x; ty = G.lookAt.y; }
    else {
      var fa = ACH.ent && ACH.ent.facingAng ? ACH.ent.facingAng(p) : null;
      var fv = fa !== null ? [Math.cos(fa), Math.sin(fa)] : ((DIRV && DIRV[p.dir]) || [0, 0]), kl = 1 - Math.exp(-3 * dt);
      C.lookX += (fv[0] * P.lookAhead - C.lookX) * kl; C.lookY += (fv[1] * P.lookAhead * 0.7 - C.lookY) * kl;
      tx = p.x + C.lookX; ty = p.y - 8 + C.lookY;
    }
    if (!C.init || Math.abs(tx - C.tx) + Math.abs(ty - C.ty) > 360 || dt <= 0) { C.tx = tx; C.ty = ty; C.init = true; }
    else { var k = 1 - Math.exp(-P.camSmooth * dt); C.tx += (tx - C.tx) * k; C.ty += (ty - C.ty) * k; }
    C.shX = G.shakeX || 0; C.shY = G.shakeY || 0;
    C.lw = V.w; C.lh = V.h; C.aspect = V.w / V.h;
    var e = P.elev * Math.PI / 180, yw = C.yaw * Math.PI / 180, fov = P.fov * Math.PI / 180;
    C.th = Math.tan(fov / 2);
    var visH = P.viewW * C.zoom / C.aspect;
    C.dist = visH / (2 * C.th);
    var bx = -Math.sin(yw), by = Math.cos(yw);   // hacia la cámara, en el suelo
    var cx = C.tx + C.shX, cy = C.ty + C.shY;
    C.eye = [cx + bx * Math.cos(e) * C.dist, cy + by * Math.cos(e) * C.dist, Math.sin(e) * C.dist];
    var f = [cx - C.eye[0], cy - C.eye[1], -C.eye[2]], fl = Math.hypot(f[0], f[1], f[2]); f = [f[0] / fl, f[1] / fl, f[2] / fl];
    var r = [-f[1], f[0], 0], rl = Math.hypot(r[0], r[1]); r = [r[0] / rl, r[1] / rl, 0];
    var u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];   // f × r → sube
    if (u[2] < 0) u = [-u[0], -u[1], -u[2]];
    C.f = f; C.r = r; C.u = u;
    // mundo → clip (perspectiva). Columnas para WebGL.
    var n = 20, fa = C.dist * 4 + 2000, sx = 1 / (C.th * C.aspect), sy = 1 / C.th, A = (fa + n) / (fa - n), B = -2 * fa * n / (fa - n), E = C.eye;
    function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    var m = C.mvp;
    var rows = [[sx * r[0], sx * r[1], sx * r[2], -sx * dot(r, E)], [sy * u[0], sy * u[1], sy * u[2], -sy * dot(u, E)],
      [A * f[0], A * f[1], A * f[2], -A * dot(f, E) + B], [f[0], f[1], f[2], -dot(f, E)]];
    for (var c = 0; c < 4; c++) for (var rr = 0; rr < 4; rr++) m[c * 4 + rr] = rows[rr][c];
  }
  // mundo (x, y, z) → píxeles lógicos (VIEW) + profundidad (distancia por la vista)
  function project(x, y, z) {
    var m = C.mvp, cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (cw < 1e-3) cw = 1e-3;
    return { x: (cx / cw * 0.5 + 0.5) * C.lw, y: (0.5 - cy / cw * 0.5) * C.lh, d: cw };
  }
  // píxeles lógicos → punto del suelo (z = 0) bajo ese píxel
  function pick(lx, ly) {
    var nx = (lx / C.lw) * 2 - 1, ny = 1 - (ly / C.lh) * 2;
    var d = [C.f[0] + C.r[0] * nx * C.th * C.aspect + C.u[0] * ny * C.th, C.f[1] + C.r[1] * nx * C.th * C.aspect + C.u[1] * ny * C.th, C.f[2] + C.r[2] * nx * C.th * C.aspect + C.u[2] * ny * C.th];
    if (d[2] > -1e-4) d[2] = -1e-4;
    var t = -C.eye[2] / d[2];
    return { x: C.eye[0] + d[0] * t, y: C.eye[1] + d[1] * t };
  }

  // ---------------- Tarjetas ----------------
  var cardBuf = null, CV = new Float32Array(13 * 6 * 512), atlasC = null, atlasG = null, atlasT = null, ovG = null, ovT = null, topC = null, topG = null, topT = null, shadowT = null, whiteT = null;
  var OVW = 768, OVH = 704;
  function ensureLayers() {
    if (!atlasC) {
      atlasC = mk(P.atlas, P.atlas); atlasG = atlasC.getContext('2d'); atlasG.imageSmoothingEnabled = false; atlasT = newTex(atlasC);
      ovG = mk(OVW, OVH).getContext('2d'); ovG.imageSmoothingEnabled = false; ovT = newTex(ovG.canvas);
      topC = mk(OVW, OVH); topG = topC.getContext('2d'); topG.imageSmoothingEnabled = false; topT = newTex(topC);
      upright(topG, true); upright(ovG, false);
      var s = mk(32, 32), sg = s.getContext('2d'), gr = sg.createRadialGradient(16, 16, 2, 16, 16, 16);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.55, 'rgba(0,0,0,.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      sg.fillStyle = gr; sg.fillRect(0, 0, 32, 32); shadowT = newTex(s);
      var wc = mk(2, 2), wg = wc.getContext('2d'); wg.fillStyle = '#fff'; wg.fillRect(0, 0, 2, 2); whiteT = newTex(wc);
    }
  }
  /* Capas planas «derechas»: lo que se pinta en ellas cae al suelo, que con la cámara girada corre en diagonal. Para que los textos y
     carteles («E agarrar…», números) se lean derechos, cada texto, rectángulo e imagen chica gira (UP.th = giro de la cámara) y se
     estira (UP.sy, lo que el suelo se acorta) alrededor de su propio centro: queda en su sitio, de frente. Los trazos (puntería,
     arcos) no se tocan: su dirección en el suelo es la de verdad. all = false: solo los textos. */
  var UP = { on: false, th: 0, sy: 1 };
  function upright(g, all) {
    function wrapAt(name, center) {
      var o = g[name]; if (typeof o !== 'function') return;
      g[name] = function () {
        if (!UP.on || !this.getTransform) return o.apply(this, arguments);
        var c = center(arguments); if (!c) return o.apply(this, arguments);
        var m = this.getTransform(), th = m.a * m.d - m.b * m.c < 0 ? -UP.th : UP.th;
        this.save(); this.translate(c[0], c[1]); this.rotate(th); this.scale(1, UP.sy); this.translate(-c[0], -c[1]);
        var r = o.apply(this, arguments); this.restore(); return r;
      };
    }
    function textC(a) { return [a[1], a[2]]; }
    function rectC(a) { return Math.abs(a[2]) < 200 && Math.abs(a[3]) < 120 ? [a[0] + a[2] / 2, a[1] + a[3] / 2] : null; }
    function imgC(a) {
      var im = a[0], n = a.length, dx, dy, dw, dh;
      if (n >= 9) { dx = a[5]; dy = a[6]; dw = a[7]; dh = a[8]; } else if (n >= 5) { dx = a[1]; dy = a[2]; dw = a[3]; dh = a[4]; } else { dx = a[1]; dy = a[2]; dw = im && im.width; dh = im && im.height; }
      return dw < 200 && dh < 120 ? [dx + dw / 2, dy + dh / 2] : null;
    }
    wrapAt('fillText', textC); wrapAt('strokeText', textC);
    if (all) { wrapAt('fillRect', rectC); wrapAt('strokeRect', rectC); wrapAt('drawImage', imgC); }
  }

  // base de una tarjeta: R (derecha) y U (arriba) entre la calle (align 0) y la pantalla (align 1); turn = giro sobre U;
  // Nh = horizontal hacia el fondo (lejos de la cámara), por donde se apilan las capas de grosor
  function cardBasis(c) {
    var a = c.align, e = P.elev * Math.PI / 180, Rw = [1, 0, 0], Uw = [0, -Math.sin(e), Math.cos(e)];
    var R = [Rw[0] + (C.r[0] - Rw[0]) * a, Rw[1] + (C.r[1] - Rw[1]) * a, Rw[2] + (C.r[2] - Rw[2]) * a];
    var U = [Uw[0] + (C.u[0] - Uw[0]) * a, Uw[1] + (C.u[1] - Uw[1]) * a, Uw[2] + (C.u[2] - Uw[2]) * a];
    var rl = Math.hypot(R[0], R[1], R[2]), ul = Math.hypot(U[0], U[1], U[2]);
    R = [R[0] / rl, R[1] / rl, R[2] / rl]; U = [U[0] / ul, U[1] / ul, U[2] / ul];
    var N = [R[1] * U[2] - R[2] * U[1], R[2] * U[0] - R[0] * U[2], R[0] * U[1] - R[1] * U[0]];
    if (N[0] * (C.eye[0] - c.x) + N[1] * (C.eye[1] - c.y) < 0) N = [-N[0], -N[1], -N[2]];   // N mira a la cámara
    if (c.turn) {
      var ct = Math.cos(c.turn), st = Math.sin(c.turn);
      var R2 = [R[0] * ct + N[0] * st, R[1] * ct + N[1] * st, R[2] * ct + N[2] * st];
      N = [N[0] * ct - R[0] * st, N[1] * ct - R[1] * st, N[2] * ct - R[2] * st]; R = R2;
    }
    var nl = Math.hypot(N[0], N[1]) || 1;
    return { R: R, U: U, Nh: [-N[0] / nl, -N[1] / nl] };
  }
  // una tarjeta: tex, uv [u0,v0,u1,v1], w/h y ancla (px), pies (x, y, z), alineación (0 = calle, 1 = pantalla), color, luz.
  // push > 0: la misma tarjeta corrida hacia el fondo (capa de grosor), con el color × kk
  function cardVerts(out, o, c, push, kk) {
    var B = c._b || (c._b = cardBasis(c)), R = B.R, U = B.U;
    var l = -c.ax, rt = c.w - c.ax, tp = c.ay, bt = c.ay - c.h, fx = c.x, fy = c.y, fz = c.z || 0;
    if (push) { fx += B.Nh[0] * push; fy += B.Nh[1] * push; }
    var u0 = c.uv[0], v0 = c.uv[1], u1 = c.uv[2], v1 = c.uv[3];
    if (c.flip) { var tmp = u0; u0 = u1; u1 = tmp; l = -(c.w - c.ax); rt = c.ax; }
    var pts = [[l, tp, u0, v0], [rt, tp, u1, v0], [rt, bt, u1, v1], [l, tp, u0, v0], [rt, bt, u1, v1], [l, bt, u0, v1]];
    var col = c.col || [1, 1, 1, 1], k3 = kk || 1;
    for (var k = 0; k < 6; k++) {
      var q = pts[k], px = fx + R[0] * q[0] + U[0] * q[1], py = fy + R[1] * q[0] + U[1] * q[1], pz = fz + R[2] * q[0] + U[2] * q[1];
      out[o++] = px; out[o++] = py; out[o++] = pz; out[o++] = fx; out[o++] = fy; out[o++] = fz + (c.feetDz || 0);
      out[o++] = q[2]; out[o++] = q[3]; out[o++] = col[0] * k3; out[o++] = col[1] * k3; out[o++] = col[2] * k3; out[o++] = col[3]; out[o++] = c.lit || 0;
    }
    return o;
  }
  // sombra de silueta: la parte de la tarjeta sobre los pies, tendida en el suelo hacia S (largo × len). Plana: profundidad propia.
  function shadowVerts(out, o, c, S, len, col) {
    var Rg = [C.r[0], C.r[1]], l = -c.ax, rt = c.w - c.ax, tp = c.ay, fx = c.x, fy = c.y;
    var u0 = c.uv[0], v0 = c.uv[1], u1 = c.uv[2], vf = c.uv[1] + (c.uv[3] - c.uv[1]) * (c.ay / c.h);
    var A = [fx + Rg[0] * l + S[0] * tp * len, fy + Rg[1] * l + S[1] * tp * len, u0, v0], Bq = [fx + Rg[0] * rt + S[0] * tp * len, fy + Rg[1] * rt + S[1] * tp * len, u1, v0];
    var Cq = [fx + Rg[0] * rt, fy + Rg[1] * rt, u1, vf], D = [fx + Rg[0] * l, fy + Rg[1] * l, u0, vf], pts = [A, Bq, Cq, A, Cq, D];
    for (var k = 0; k < 6; k++) {
      var q = pts[k];
      out[o++] = q[0]; out[o++] = q[1]; out[o++] = 0.2; out[o++] = q[0]; out[o++] = q[1]; out[o++] = 0.2;
      out[o++] = q[2]; out[o++] = q[3]; out[o++] = col[0]; out[o++] = col[1]; out[o++] = col[2]; out[o++] = col[3]; out[o++] = 1;
    }
    return o;
  }
  // un vértice suelto (estela): profundidad propia, sin luz
  function vtx(out, o, x, y, z, col) {
    out[o++] = x; out[o++] = y; out[o++] = z; out[o++] = x; out[o++] = y; out[o++] = z;
    out[o++] = 0.5; out[o++] = 0.5; out[o++] = col[0]; out[o++] = col[1]; out[o++] = col[2]; out[o++] = col[3]; out[o++] = 1;
    return o;
  }

  /* ---------------- Sólidos (v2): vehículos y puestos de la calle como volúmenes ----------------
     El sprite (de costado, como en el 2D) se extruye hacia el fondo `D` px (su huella fh): cada columna sube hasta su primer
     píxel opaco (cabina alta, plataforma baja, tolva). Caras: frente = el sprite parado; techo de cada tramo = el color de las
     filas de arriba de esa columna; escalones y puntas = la columna del borde estirada; fondo = el sprite, oscuro. Los huecos del
     sprite (entre ruedas) quedan huecos. Un sprite visto desde arriba (huella más honda que ancha: la combi «N») es una caja:
     techo = la parte de arriba del sprite, frente = el resto. Se cachea por lienzo. */
  var SOL = typeof WeakMap === 'function' ? new WeakMap() : null;
  function alphaOf(s) {
    if (s._isoPx !== undefined) return s._isoPx;
    var d = null;
    try { d = s.getContext('2d').getImageData(0, 0, s.width, s.height).data; } catch (e) { d = null; }
    s._isoPx = d; return d;
  }
  function bottomOf(s) {   // última fila con píxeles de verdad (sin la sombra horneada, que es translúcida)
    if (s._isoBot !== undefined) return s._isoBot;
    var d = alphaOf(s), w = s.width, b = -1, x, y;
    if (d) for (y = s.height - 1; y >= 0 && b < 0; y--) for (x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] >= 128) { b = y; break; }
    s._isoBot = b; return b;
  }
  function solidKind(pr, s) {
    if (!pr.fw || pr.fw < 20 || pr.fh < 5 || pr.tree || pr.lift || !s || s.width < 24 || pr.fw < s.width * 0.6) return null;
    return pr.fh > pr.fw * 0.7 ? 'box' : 'ext';
  }
  function solidOf(s, D, kind) {
    var e = SOL ? SOL.get(s) : s.__isoSol;
    if (e && e.gen === gen && e.D === D) return e;
    var px = alphaOf(s); if (!px) return null;
    var w = s.width, h = s.height, x, y, i, VK = P.solidK, ax = s.ax | 0;
    var top = new Int16Array(w), rTop = h, rBot = -1, cL = w, cR = -1;
    for (x = 0; x < w; x++) { top[x] = -1; for (y = 0; y < h; y++) if (px[(y * w + x) * 4 + 3] >= 128) { top[x] = y; break; } }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] >= 128) { if (y < rTop) rTop = y; if (y > rBot) rBot = y; if (x < cL) cL = x; if (x > cR) cR = x; }
    if (rBot < 0) return null;
    // textura: el sprite + una fila con el color del techo de cada columna (promedio de las 3 filas bajo el contorno)
    var H2 = h + 2, c2 = mk(w, H2), g2 = c2.getContext('2d'), row = g2.createImageData(w, 1);
    g2.drawImage(s, 0, 0);
    for (x = 0; x < w; x++) {
      if (top[x] < 0) continue;
      var r = 0, g = 0, b = 0, n = 0;
      for (y = top[x] + 1; y <= Math.min(rBot, top[x] + 3); y++) { i = (y * w + x) * 4; if (px[i + 3] >= 128) { r += px[i]; g += px[i + 1]; b += px[i + 2]; n++; } }
      if (!n) { i = (top[x] * w + x) * 4; r = px[i]; g = px[i + 1]; b = px[i + 2]; n = 1; }
      row.data[x * 4] = Math.min(255, r / n * 1.08); row.data[x * 4 + 1] = Math.min(255, g / n * 1.08); row.data[x * 4 + 2] = Math.min(255, b / n * 1.08); row.data[x * 4 + 3] = 255;
    }
    g2.putImageData(row, 0, h + 1);
    var V = [], vT = (h + 1.5) / H2, zMax = 0;
    function U_(cx) { return cx / w; } function V_(ry) { return ry / H2; }
    function zOf(ry) { return (rBot + 1 - ry) * VK; }
    function quad(a, b, c, d, uv, sh) {   // a→(u0,v0) b→(u1,v0) c→(u1,v1) d→(u0,v1)
      var Pq = [a, b, c, d], Tq = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]], idx = [0, 1, 2, 0, 2, 3];
      for (var k = 0; k < 6; k++) { var q = Pq[idx[k]]; V.push(q[0], q[1], q[2], Tq[idx[k]][0], Tq[idx[k]][1], sh); zMax = Math.max(zMax, q[2]); }
    }
    var XL = cL - ax, XR = cR + 1 - ax;
    if (kind === 'box') {   // visto desde arriba: techo = filas rTop..rTop+D, frente = lo que queda
      var split = Math.min(rBot - 2, rTop + Math.round(D)), zt = (rBot + 1 - split) * VK;
      quad([XL, -D, zt], [XR, -D, zt], [XR, 0, zt], [XL, 0, zt], [U_(cL), V_(rTop), U_(cR + 1), V_(split)], 1.04);
      quad([XL, 0, zt], [XR, 0, zt], [XR, 0, 0], [XL, 0, 0], [U_(cL), V_(split), U_(cR + 1), V_(rBot + 1)], 1);
      quad([XL, -D, zt], [XL, 0, zt], [XL, 0, 0], [XL, -D, 0], [U_(cL), V_(split), U_(cL + 1), V_(rBot + 1)], 0.84);
      quad([XR, 0, zt], [XR, -D, zt], [XR, -D, 0], [XR, 0, 0], [U_(cR), V_(split), U_(cR + 1), V_(rBot + 1)], 0.68);
    } else {
      quad([XL, 0, zOf(rTop)], [XR, 0, zOf(rTop)], [XR, 0, 0], [XL, 0, 0], [U_(cL), V_(rTop), U_(cR + 1), V_(rBot + 1)], 1);   // frente
      quad([XR, -D, zOf(rTop)], [XL, -D, zOf(rTop)], [XL, -D, 0], [XR, -D, 0], [U_(cR + 1), V_(rTop), U_(cL), V_(rBot + 1)], 0.55);   // fondo
      for (x = cL; x <= cR;) {   // techos por tramos de igual alto
        if (top[x] < 0) { x++; continue; }
        var x2 = x; while (x2 + 1 <= cR && top[x2 + 1] === top[x]) x2++;
        var zt2 = zOf(top[x]);
        quad([x - ax, -D, zt2], [x2 + 1 - ax, -D, zt2], [x2 + 1 - ax, 0, zt2], [x - ax, 0, zt2], [U_(x), vT, U_(x2 + 1), vT], 1.05);
        x = x2 + 1;
      }
      for (x = cL; x <= cR + 1; x++) {   // escalones y puntas: la columna más alta, estirada hacia el fondo
        var hl = x - 1 >= cL && top[x - 1] >= 0 ? zOf(top[x - 1]) : 0, hr = x <= cR && top[x] >= 0 ? zOf(top[x]) : 0;
        if (Math.abs(hl - hr) < 0.01) continue;
        var tc = hl > hr ? x - 1 : x, zA = Math.max(hl, hr), zB = Math.min(hl, hr), uC = (tc + 0.5) / w;
        quad([x - ax, 0, zA], [x - ax, -D, zA], [x - ax, -D, zB], [x - ax, 0, zB], [uC, V_(top[tc]), uC, V_(rBot + 1 - zB / VK)], hl > hr ? 0.7 : 0.88);
      }
    }
    var t = newTex(c2); texList.push(t);
    e = { gen: gen, D: D, v: new Float32Array(V), n: V.length / 6, tex: t, zMax: zMax, x0: XL, x1: XR };
    if (SOL) SOL.set(s, e); else s.__isoSol = e;
    return e;
  }
  function solidVerts(out, o, so, x, y, a) {
    var v = so.v;
    for (var i = 0; i < so.n; i++) {
      var j = i * 6, px = x + v[j], py = y + v[j + 1], pz = v[j + 2], sh = v[j + 5];
      out[o++] = px; out[o++] = py; out[o++] = pz; out[o++] = px; out[o++] = py; out[o++] = pz;
      out[o++] = v[j + 3]; out[o++] = v[j + 4]; out[o++] = sh; out[o++] = sh; out[o++] = sh; out[o++] = a; out[o++] = -1;
    }
    return o;
  }

  /* ---------------- Estela 3D del guitarrazo (v2) ----------------
     Una medialuna de frente a la cámara, a la altura del pecho, a lo largo de hacia dónde mira Alexander EN PANTALLA:
     de costado = tajo horizontal (barre de atrás hacia adelante por arriba), de frente o de espaldas = tajo vertical (de arriba
     abajo, por un lado), en diagonal = tajo diagonal. Golpes seguidos alternan el sentido (ida y vuelta). Reemplaza a la estela
     plana de fx.js mientras la 3D está prendida (la escoba sigue con su giro de polvo). */
  var slashes = [], lastSlash = 0, slashAlt = 1;
  function hookFx() {
    var F = ACH.fx; if (!F || !F.swing || F.swing._iso3d) return;
    var o = F.swing;
    var fn = function (G, p) {
      var w = p && p.atkW;
      if (!active() || !p || (w && w.arc >= 6)) return o.apply(this, arguments);
      try { addSlash(p, w); } catch (e) { return o.apply(this, arguments); }
    };
    fn._iso3d = true; F.swing = fn;
  }
  function screenDir(ang) {   // ángulo de mundo → dirección en pantalla (x derecha, y arriba), normalizada
    var vx = Math.cos(ang), vy = Math.sin(ang), e = P.elev * Math.PI / 180;
    var sx = vx * C.r[0] + vy * C.r[1], su = (vx * C.r[1] - vy * C.r[0]) * Math.sin(e), l = Math.hypot(sx, su) || 1;
    return [sx / l, su / l];
  }
  function addSlash(p, w) {
    var ang = typeof p.aimAng === 'number' ? p.aimAng : (ACH.ent.facingAng ? ACH.ent.facingAng(p) : 0), now = performance.now();
    slashAlt = now - lastSlash < 650 ? -slashAlt : 1; lastSlash = now;
    var f = screenDir(ang), Bv = [-f[1], f[0]];
    if (Bv[1] < -0.05 || (Math.abs(Bv[1]) <= 0.05 && slashAlt < 0)) Bv = [-Bv[0], -Bv[1]];   // la panza del tajo, hacia arriba (o a un lado, alternando)
    var reach = (w && w.range) ? Math.max(18, Math.min(34, w.range)) : 24;
    slashes.push({ f: f, b: Bv, dir: slashAlt, t0: now, reach: reach, vert: Math.abs(f[1]) > Math.abs(f[0]) });
    if (slashes.length > 4) slashes.shift();
  }
  function slashVerts(out, o, s, now, px, py) {
    var age = (now - s.t0) / 1000; if (age >= P.slashT) return o;
    var prog = Math.min(1, age / P.slashSweep), fade = age < P.slashSweep ? 1 : 1 - (age - P.slashSweep) / (P.slashT - P.slashSweep);
    var Rx = s.reach, Ry = s.reach * 0.42, cz = P.slashZ, N = 20;
    // centro: el pecho (sobre los pies, en el plano de la pantalla), un poco hacia adelante
    var cx = px + C.u[0] * cz + (C.r[0] * s.f[0] + C.u[0] * s.f[1]) * Rx * 0.18, cy = py + C.u[1] * cz + (C.r[1] * s.f[0] + C.u[1] * s.f[1]) * Rx * 0.18, czz = C.u[2] * cz + C.u[2] * s.f[1] * Rx * 0.18;
    function at(th, k) {   // punto del arco (th: π = atrás, π/2 = la panza, 0 = adelante), k = radio relativo
      var a = Math.cos(th) * Rx * k, b = Math.sin(th) * Ry * (0.55 + 0.45 * k);
      var sx = s.f[0] * a + s.b[0] * b, sy = s.f[1] * a + s.b[1] * b;
      return [cx + C.r[0] * sx + C.u[0] * sy, cy + C.r[1] * sx + C.u[1] * sy, Math.max(0.5, czz + C.r[2] * sx + C.u[2] * sy)];
    }
    var t0 = s.dir > 0 ? Math.PI * 1.08 : -0.08, t1 = s.dir > 0 ? -0.08 : Math.PI * 1.08, prev = null;
    for (var i = 0; i <= N; i++) {
      var u = i / N; if (u > prog + 1e-4) break;
      var rel = prog > 0 ? u / prog : 1, th = t0 + (t1 - t0) * u, wd = (0.18 + 0.82 * rel) * P.slashW / Rx;
      var out1 = at(th, 1), in1 = at(th, 1 - wd), a1 = fade * (0.15 + 0.85 * rel * rel);
      if (prev) {
        var co = [1, 1, 1, a1], ci = [0.7, 0.86, 1, a1 * 0.5], po = [1, 1, 1, prev.a], pi = [0.7, 0.86, 1, prev.a * 0.5];
        o = vtx(out, o, prev.o[0], prev.o[1], prev.o[2], po); o = vtx(out, o, out1[0], out1[1], out1[2], co); o = vtx(out, o, in1[0], in1[1], in1[2], ci);
        o = vtx(out, o, prev.o[0], prev.o[1], prev.o[2], po); o = vtx(out, o, in1[0], in1[1], in1[2], ci); o = vtx(out, o, prev.i[0], prev.i[1], prev.i[2], pi);
      }
      prev = { o: out1, i: in1, a: a1 };
    }
    return o;
  }
  // quad plano en el suelo (sombras, capas): sus propios puntos son los «pies»
  function flatVerts(out, o, x0, y0, x1, y1, z, uv, col, lit) {
    var pts = [[x0, y0, uv[0], uv[1]], [x1, y0, uv[2], uv[1]], [x1, y1, uv[2], uv[3]], [x0, y0, uv[0], uv[1]], [x1, y1, uv[2], uv[3]], [x0, y1, uv[0], uv[3]]];
    for (var k = 0; k < 6; k++) {
      var q = pts[k];
      out[o++] = q[0]; out[o++] = q[1]; out[o++] = z; out[o++] = q[0]; out[o++] = q[1]; out[o++] = z;
      out[o++] = q[2]; out[o++] = q[3]; out[o++] = col[0]; out[o++] = col[1]; out[o++] = col[2]; out[o++] = col[3]; out[o++] = lit || 0;
    }
    return o;
  }

  // ---------------- Uniformes compartidos ----------------
  var LU = new Float32Array(NL * 4), LC = new Float32Array(NL * 3), AMB = [1, 1, 1];
  function lightsFor(G) {
    var R = ACH.render.iso, nt = R.nightT(), N = ACH.noche, na = (N && N.CFG && N.CFG.nightAmbient) || [70, 82, 124];
    var day = [1, 1, 1], nightA = [na[0] / 255 * 0.92, na[1] / 255 * 0.92, na[2] / 255 * 0.9];
    AMB = [day[0] + (nightA[0] - day[0]) * nt, day[1] + (nightA[1] - day[1]) * nt, day[2] + (nightA[2] - day[2]) * nt];
    var L = R.lights() || [], pick = [], i, t = G.clock || 0;
    for (i = 0; i < L.length; i++) {
      var l = L[i]; if (l.night && nt <= 0.05) continue;
      var dx = l.x - C.tx, dy = l.y - C.ty, d2 = dx * dx + dy * dy;
      if (d2 > 700 * 700) continue;
      pick.push({ l: l, d2: d2 });
    }
    pick.sort(function (a, b) { return a.d2 - b.d2; });
    var str = P.dayLights + (P.lightK - P.dayLights) * nt;
    for (i = 0; i < NL; i++) {
      var o = pick[i];
      if (!o) { LU[i * 4 + 3] = 0; continue; }
      var lg = o.l, kind = lg.k, fk = 1;
      try { fk = R.flick(lg, t); } catch (e) { fk = 1; }
      var rad = kind === 'lampLight' ? 92 : kind === 'emberLight' ? 40 : 64, col = kind === 'lampLight' ? [1.0, 0.72, 0.38] : kind === 'emberLight' ? [1.0, 0.45, 0.15] : [1.0, 0.82, 0.55];
      var s = (lg.s === undefined ? 1 : lg.s) * (lg.night ? nt : 1) * fk * str;
      LU[i * 4] = lg.x; LU[i * 4 + 1] = lg.y; LU[i * 4 + 2] = rad; LU[i * 4 + 3] = s;
      LC[i * 3] = col[0]; LC[i * 3 + 1] = col[1]; LC[i * 3 + 2] = col[2];
    }
  }
  function setShared(pr) {
    var U = pr.U;
    gl.uniformMatrix4fv(U.u_mvp, false, C.mvp);
    if (U.u_amb) gl.uniform3f(U.u_amb, AMB[0], AMB[1], AMB[2]);
    if (U.u_L) gl.uniform4fv(U.u_L, LU);
    if (U.u_LC) gl.uniform3fv(U.u_LC, LC);
    var fk = 1 - 0.45 * ACH.render.iso.nightT();   // de noche la niebla también se oscurece
    if (U.u_fogCol) gl.uniform3f(U.u_fogCol, P.fogCol[0] * fk, P.fogCol[1] * fk, P.fogCol[2] * fk);
    if (U.u_fog) gl.uniform3f(U.u_fog, P.fogNear * C.zoom, P.fogFar * C.zoom, 1);
    if (U.u_target) gl.uniform2f(U.u_target, C.tx, C.ty);
    if (U.u_sun) gl.uniform4f(U.u_sun, SUN[0], SUN[1], SUN[2], SUN[3]);
    if (U.u_camR) gl.uniform2f(U.u_camR, C.r[0], C.r[1]);
    if (U.u_camB) gl.uniform2f(U.u_camB, -C.r[1], C.r[0]);
    if (U.u_ao) gl.uniform1f(U.u_ao, P.wallAO);
  }
  // el sol en el plano de las tarjetas (para el relieve) y la dirección de las sombras en el suelo
  var SUN = [0, 0.5, 0.86, 1], SDIR = [0.41, 0.91];
  function sunFor(nt) {
    var l = Math.hypot(P.sunDir[0], P.sunDir[1]) || 1, e = P.sunElev * Math.PI / 180;
    SDIR = [P.sunDir[0] / l, P.sunDir[1] / l];
    var Lw = [-SDIR[0] * Math.cos(e), -SDIR[1] * Math.cos(e), Math.sin(e)];
    var x = Lw[0] * C.r[0] + Lw[1] * C.r[1] + Lw[2] * C.r[2], y = Lw[0] * C.u[0] + Lw[1] * C.u[1] + Lw[2] * C.u[2], z = -(Lw[0] * C.f[0] + Lw[1] * C.f[1] + Lw[2] * C.f[2]);
    SUN = [x, y, z, 1 - 0.85 * nt];
  }
  // hacia dónde mira Alexander en pantalla → sprite de 4 lados + cuánto gira la tarjeta (diagonales)
  function playerLook(p, dt) {
    var fa = ACH.ent && ACH.ent.facingAng ? ACH.ent.facingAng(p) : null;
    if (fa === null) { C.pturn = 0; return dirOnScreen(p.dir); }
    var f = screenDir(fa), ax = Math.abs(f[0]), ay = Math.abs(f[1]), ratio = ay / Math.max(1e-4, ax), cur = C.pdir, side;
    if (cur === 'left' || cur === 'right') side = ratio < 1.6;
    else if (cur === 'up' || cur === 'down') side = ratio < 1.0;
    else side = ratio < 1.3;
    var dir = side ? (f[0] > 0 ? 'right' : 'left') : (f[1] > 0 ? 'up' : 'down'), k = P.turnK, turn;
    if (side) turn = -(f[0] > 0 ? 1 : -1) * Math.atan2(f[1], ax) * k;
    else turn = (dir === 'down' ? -1 : 1) * Math.atan2(f[0], ay) * k;
    if (dir !== C.pdir) C.pturnV = turn;
    C.pdir = dir;
    C.pturnV = (C.pturnV || 0) + (turn - (C.pturnV || 0)) * Math.min(1, dt * 14 + (dt <= 0 ? 1 : 0));
    C.pturn = C.pturnV;
    return dir;
  }
  function bindAttribs(pr, layout) {   // layout = [[n floats]…]
    var stride = 0, off = 0, i; layout.forEach(function (n) { stride += n; });
    for (i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
    for (i = 0; i < layout.length; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, layout[i], gl.FLOAT, false, stride * 4, off * 4); off += layout[i]; }
  }

  // ---------------- Cuadro ----------------
  var BOXA = new Float32Array(64), lastT = 0, stats = { cards: 0, slots: 0, ms: 0, faded: 0, draws: 0, frames: 0 };
  function sizeCanvas() {
    var r = cv.getBoundingClientRect(), dpr = Math.min(P.dprMax, window.devicePixelRatio || 1);
    var w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
    if (w > P.maxW) { h = Math.round(h * P.maxW / w); w = P.maxW; }
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  }
  function dirOnScreen(d) {   // la dirección del mundo → la del sprite según el giro de la cámara (cada 90°)
    var k = Math.round(C.yaw / 90), order = ['up', 'right', 'down', 'left'], i = order.indexOf(d);
    if (i < 0 || !k) return d;
    return order[((i - k) % 4 + 4) % 4];
  }
  function frame(G) {
    var t0 = performance.now(), R = ACH.render, ISO = R.iso, W = ACH.world, V = R.VIEW;
    ISO.tick(G);
    if (!built || built.W !== W || built.ground !== R.layers().ground) { if (!buildWorld()) return; }
    ensureLayers(); sizeCanvas();
    var now = G.clock || 0, dt = Math.max(0, Math.min(0.1, now - lastT)); lastT = now;
    camRotate(dt);
    camUpdate(G, dt);
    lightsFor(G);
    hookFx(); sunFor(ISO.nightT());
    var p = G.player, pf = project(p.x, p.y, 0), pc = project(p.x, p.y, 26);

    // --- desvanecer cajas que tapan a Alexander (del lado de la cámara y encima de él en pantalla)
    var i, j, faded = 0;
    BOXA[0] = 1;
    for (i = 1; i < BOX.length; i++) {
      var b = BOX[i], want = 1;
      if (b.y1 > p.y - 4 || (b.side === 'S' && b.y0 > p.y)) {
        var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, dmin = 1e9;
        var cs = [[b.x0, b.y0, 0], [b.x1, b.y0, 0], [b.x0, b.y1, 0], [b.x1, b.y1, 0], [b.x0, b.y0, b.h], [b.x1, b.y0, b.h], [b.x0, b.y1, b.h], [b.x1, b.y1, b.h]];
        for (j = 0; j < 8; j++) { var q = project(cs[j][0], cs[j][1], cs[j][2]); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); dmin = Math.min(dmin, q.d); }
        var inside = (pc.x > x0 - 6 && pc.x < x1 + 6 && pc.y > y0 - 4 && pc.y < y1 + 4) || (pf.x > x0 && pf.x < x1 && pf.y > y0 && pf.y < y1);
        if (inside && dmin < pf.d - 2 && !(p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1)) want = P.fadeTo;
      }
      b.a += (want - b.a) * Math.min(1, dt * 8 + (dt <= 0 ? 1 : 0));
      if (Math.abs(b.a - want) < 0.01) b.a = want;
      BOXA[i] = b.a; if (b.a < 0.995) faded++;
    }

    // --- escena: tarjetas
    var list = ISO.scene(G), cards = [], RAD = 640 * C.zoom, slotN = 0, SL = P.slot, perRow = Math.floor(P.atlas / SL), maxSlots = perRow * perRow;
    atlasG.setTransform(1, 0, 0, 1, 0, 0); atlasG.clearRect(0, 0, P.atlas, P.atlas);
    function near(x, y) { var dx = x - C.tx, dy = y - C.ty; return dx * dx + dy * dy < RAD * RAD; }
    function slotCard(x, y, drawFn, lit, extra) {
      if (slotN >= maxSlots) return null;
      var sx = (slotN % perRow) * SL, sy = Math.floor(slotN / perRow) * SL; slotN++;
      atlasG.save(); atlasG.beginPath(); atlasG.rect(sx, sy, SL, SL); atlasG.clip();
      drawFn(atlasG, Math.round(x) - sx - P.slotAx, Math.round(y) - sy - P.slotAy);
      atlasG.restore();
      var c = { tex: atlasT, uv: [sx / P.atlas, sy / P.atlas, (sx + SL) / P.atlas, (sy + SL) / P.atlas], w: SL, h: SL, ax: P.slotAx, ay: P.slotAy, x: x, y: y, z: 0, align: 1, lit: lit || 0, col: [1, 1, 1, 1] };
      if (extra) for (var k in extra) c[k] = extra[k];
      cards.push(c); return c;
    }
    // orden: cerca de Alexander primero (si el atlas se llena, lo lejano se cae)
    list.sort(function (a, b) { return dist2(a) - dist2(b); });
    function exOf(e) { return e.prop ? e.prop.x : e.z ? e.z.x : e.player ? e.player.x : e.dog ? e.dog.x : e.cat ? e.cat.x : e.loose ? e.loose.x : undefined; }
    function eyOf(e) { return e.prop ? e.prop.y : e.z ? e.z.y : e.player ? e.player.y : e.dog ? e.dog.y : e.cat ? e.cat.y : e.loose ? (typeof e.loose.x === 'number' ? e.loose.y : e.y) : e.y; }
    function dist2(e) { var x = exOf(e), y = eyOf(e); if (typeof x !== 'number') return 1e12; return (x - p.x) * (x - p.x) + (y - p.y) * (y - p.y); }
    var flat = [], shadows = [], solids = [], chars = [];
    var saveDir = p.dir; p.dir = playerLook(p, dt);
    for (i = 0; i < list.length; i++) {
      var e = list[i], ex = exOf(e), ey = eyOf(e);
      if (e.prop) {
        var pr = e.prop; if (!near(pr.x, pr.y)) continue;
        var s = ISO.curSpr(pr); if (!s || !s.width) continue;
        var sk = solidKind(pr, s);
        if (sk) {
          var fy1 = pr.y, D = Math.max(4, Math.min(44, pr.fh));
          var so = solidOf(s, Math.round(D), sk);
          if (so) { solids.push({ so: so, x: pr.x, y: fy1, D: Math.round(D), pr: pr }); continue; }
        }
        var tx = texOf(s); if (!tx) continue;
        var ay0 = s.ay | 0, bot = bottomOf(s);
        if (bot >= ay0 && bot - ay0 < 8) ay0 = bot + 1;   // ruedas o patas bajo los pies se enterrarían: se sube (una sombra horneada larga, no)
        cards.push({ tex: tx, uv: [0, 0, 1, 1], w: s.width, h: s.height, ax: s.ax | 0, ay: ay0, x: pr.x, y: pr.y, z: pr.lift || 0, feetDz: -(pr.lift || 0),
          align: P.propAlign, col: [1, 1, 1, 1], prop: pr, tall: !!(pr.tall || pr.tree || s.height > 40), thick: s.height > 40 ? 2 : 1, vol: 1 });
        continue;
      }
      if (typeof ex !== 'number') { flat.push(e); continue; }   // sin x: se pinta pegado al suelo
      if (!near(ex, ey)) continue;
      (function (e) {
        var c = slotCard(ex, ey, function (g, cx, cy) { ISO.draw(g, e, G, cx, cy); }, 0);
        if (!c) return;
        c.vol = 1;
        if (e.player || e.z || e.dog || e.cat) {
          var invis = e.player && ISO.invisible(e.player), dead = (e.player && e.player.hp <= 0) || (e.z && e.ghost);
          if (!invis && !dead) { shadows.push({ x: ex, y: ey, w: e.dog ? 16 : (e.z && e.z.type === 'escolar') ? 11 : 14 }); chars.push(c); c.thick = P.thick; }
        }
        if (e.player) { c.player = true; c.turn = C.pturn || 0; }
      })(e);
    }
    p.dir = saveDir;
    // aves y Titina en vuelo
    var fl = ISO.fliers(G);
    for (i = 0; i < fl.length; i++) { if (!near(fl[i].x, fl[i].y)) continue; slotCard(fl[i].x, fl[i].y, fl[i].draw, 0); shadows.push({ x: fl[i].x, y: fl[i].y, w: 7, a: 0.6 }); }
    // vista de paloma (Q): flechas sobre los zombies
    if (G.qT > 0) {
      var QR = ACH.ent.CFG.qRange, bob = Math.round(Math.sin(now * 8) * 2);
      for (i = 0; i < G.zombies.length; i++) {
        var z = G.zombies[i]; if (z.state === 'muerto') continue;
        if ((z.x - p.x) * (z.x - p.x) + (z.y - p.y) * (z.y - p.y) > QR * QR) continue;
        if (!near(z.x, z.y)) continue;
        (function (z) { slotCard(z.x, z.y + 1, function (g, cx, cy) { ISO.arrow(g, Math.round(z.x) - cx, Math.round(z.y + 1) - cy - 44 + bob, Math.PI / 2, 5); }, 1); })(z);
      }
    }
    stats.slots = slotN;

    // --- capas planas (en px de mundo, centradas un poco hacia adelante de la cámara)
    var ox = Math.round(C.tx - OVW / 2), oy = Math.round(C.ty - OVH / 2 - 40);
    ovG.setTransform(1, 0, 0, 1, 0, 0); ovG.clearRect(0, 0, OVW, OVH);
    UP.on = true; UP.th = Math.atan2(C.r[1], C.r[0]); UP.sy = 1 / Math.max(0.3, Math.sin(P.elev * Math.PI / 180));
    try { ISO.ground(ovG, G, ox, oy); } catch (eG) { warnOnce('ground', eG); }
    for (i = 0; i < flat.length; i++) ISO.draw(ovG, flat[i], G, ox, oy);
    topG.setTransform(1, 0, 0, 1, 0, 0); topG.clearRect(0, 0, OVW, OVH);
    UP.on = true; UP.th = Math.atan2(C.r[1], C.r[0]); UP.sy = 1 / Math.max(0.3, Math.sin(P.elev * Math.PI / 180));
    try { ISO.top(topG, G, ox, oy); } catch (eT) { warnOnce('top', eT); }
    UP.on = false;
    upload(atlasT, atlasC); upload(ovT, ovG.canvas); upload(topT, topC);

    // --- desvanecer props altos que tapan a Alexander
    for (i = 0; i < cards.length; i++) {
      var cd = cards[i]; if (!cd.prop || !cd.tall) continue;
      var pr2 = cd.prop, fp = project(cd.x, cd.y, 0), wantA = 1;
      if (fp.d < pf.d - 3) {
        var hw = (cd.w / 2) * (C.lw / (2 * C.th * C.aspect * fp.d)) * 1.0, top = project(cd.x, cd.y, cd.ay * 0.9);
        var lx0 = fp.x - hw, lx1 = fp.x + hw, ly0 = Math.min(top.y, fp.y), ly1 = Math.max(top.y, fp.y);
        if (pc.x > lx0 && pc.x < lx1 && pc.y > ly0 && pc.y < ly1) wantA = pr2.tree ? 0.45 : 0.55;
      }
      if (pr2._isoA === undefined) pr2._isoA = 1;
      pr2._isoA += (wantA - pr2._isoA) * Math.min(1, dt * 8);
      if (Math.abs(pr2._isoA - wantA) < 0.01) pr2._isoA = wantA;
      cd.col = [1, 1, 1, pr2._isoA];
    }
    // --- desvanecer sólidos (vehículos) del lado de la cámara que tapan a Alexander
    for (i = 0; i < solids.length; i++) {
      var sd = solids[i], so2 = sd.so, pr3 = sd.pr, wantS = 1;
      if (sd.y > p.y - 2) {
        var sx0 = 1e9, sy0 = 1e9, sx1 = -1e9, sy1 = -1e9, sdm = 1e9, xs = [sd.x + so2.x0, sd.x + so2.x1], ys = [sd.y - sd.D, sd.y], zs = [0, so2.zMax];
        for (j = 0; j < 8; j++) { var q2 = project(xs[j & 1], ys[(j >> 1) & 1], zs[j >> 2]); sx0 = Math.min(sx0, q2.x); sx1 = Math.max(sx1, q2.x); sy0 = Math.min(sy0, q2.y); sy1 = Math.max(sy1, q2.y); sdm = Math.min(sdm, q2.d); }
        if (pc.x > sx0 && pc.x < sx1 && pc.y > sy0 && pc.y < sy1 && sdm < pf.d - 2) wantS = 0.42;
      }
      if (pr3._isoA === undefined) pr3._isoA = 1;
      pr3._isoA += (wantS - pr3._isoA) * Math.min(1, dt * 8);
      if (Math.abs(pr3._isoA - wantS) < 0.01) pr3._isoA = wantS;
      sd.a = pr3._isoA;
    }

    // --- GL
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clearColor(P.fogCol[0], P.fogCol[1], P.fogCol[2], 1); gl.clearDepth(1); gl.clearStencil(0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
    gl.activeTexture(gl.TEXTURE0);
    stats.draws = 0;
    // 1. mundo opaco
    gl.useProgram(progW.p); setShared(progW); gl.uniform1i(progW.U.u_tex, 0); gl.uniform1fv(progW.U.u_boxA, BOXA);
    gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform1f(progW.U.u_pass, 0);
    drawMesh(meshS, sTex); drawMesh(meshG, gTex);
    // 2. capa del suelo y sombras (sin escribir profundidad)
    gl.useProgram(progC.p); setShared(progC); gl.uniform1i(progC.U.u_tex, 0); gl.uniform1f(progC.U.u_lift, P.entLift * ISO.nightT());
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.uniform1f(progC.U.u_bias, 0.00002); gl.uniform1f(progC.U.u_cut, 0.01);
    var o = flatVerts(CV, 0, ox, oy, ox + OVW, oy + OVH, 0.15, [0, 0, 1, 1], [1, 1, 1, 1], 0);
    drawCards(o, ovT);
    o = 0;
    for (i = 0; i < shadows.length && o < CV.length - 100; i++) {
      var sh = shadows[i], sw = sh.w;
      o = flatVerts(CV, o, sh.x - sw / 2, sh.y - sw * 0.22, sh.x + sw / 2, sh.y + sw * 0.22, 0.25, [0, 0, 1, 1], [0, 0, 0, P.shadow * (sh.a || 1)], 1);
    }
    drawCards(o, shadowT);
    // 2b. sombras de silueta de los personajes (sol de día, postes de noche); el stencil evita que se oscurezcan dos veces
    var nt = ISO.nightT(), sc = P.shadowCol;
    gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 0xff); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
    gl.uniform1f(progC.U.u_cut, 0.5);
    o = 0;
    if (nt > 0.05) for (i = 0; i < chars.length && o < CV.length - 100; i++) {   // de noche: lejos del poste que más alumbra
      var ch = chars[i], best = null, bk = 0;
      for (j = 0; j < NL; j++) {
        if (LU[j * 4 + 3] <= 0) continue;
        var ldx = ch.x - LU[j * 4], ldy = ch.y - LU[j * 4 + 1], ld = Math.hypot(ldx, ldy), kq = (1 - ld / (LU[j * 4 + 2] * 1.25)) * Math.min(1.2, LU[j * 4 + 3]);
        if (kq > bk && ld > 2) { bk = kq; best = [ldx / ld, ldy / ld, ld / LU[j * 4 + 2]]; }
      }
      if (best && bk > 0.05) o = shadowVerts(CV, o, ch, [best[0], best[1]], 0.3 + 0.6 * Math.min(1, best[2]), [sc[0], sc[1], sc[2], P.lampShadowA * Math.min(1, bk * 1.4) * nt]);
    }
    var sunA = P.shadowA * (1 - 0.9 * nt);
    if (sunA > 0.03) for (i = 0; i < chars.length && o < CV.length - 100; i++) o = shadowVerts(CV, o, chars[i], SDIR, P.shadowLen, [sc[0], sc[1], sc[2], sunA]);
    drawCards(o, atlasT);
    gl.disable(gl.STENCIL_TEST);
    // 3. tarjetas opacas (corte de alfa, escriben profundidad), agrupadas por textura; y los sólidos
    gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform1f(progC.U.u_bias, 0.0); gl.uniform1f(progC.U.u_cut, 0.5);
    var solid = cards.filter(function (c) { return c.col[3] >= 0.995; }), soft = cards.filter(function (c) { return c.col[3] < 0.995; });
    drawCardGroups(solid);
    drawSolids(solids.filter(function (s) { return s.a >= 0.995; }));
    // 4. cajas desvanecidas
    if (faded) {
      gl.useProgram(progW.p); gl.enable(gl.BLEND); gl.depthMask(false); gl.uniform1f(progW.U.u_pass, 1);
      drawMesh(meshS, sTex); drawMesh(meshG, gTex);
      gl.useProgram(progC.p);
    }
    // 5. sólidos desvanecidos (primero su profundidad, así solo se mezcla la cara de adelante) y tarjetas desvanecidas
    var softS = solids.filter(function (s) { return s.a < 0.995; });
    if (softS.length) {
      gl.colorMask(false, false, false, false); gl.depthMask(true); gl.disable(gl.BLEND);
      drawSolids(softS);
      gl.colorMask(true, true, true, true); gl.depthMask(false); gl.enable(gl.BLEND);
      drawSolids(softS);
    }
    if (soft.length) {
      gl.enable(gl.BLEND); gl.depthMask(false);
      soft.forEach(function (c) { c._d = project(c.x, c.y, 0).d; });
      soft.sort(function (a, b) { return b._d - a._d; });
      for (i = 0; i < soft.length; i++) drawCardGroups([soft[i]]);
    }
    // 6. efectos encima de todo: la estela del guitarrazo (aditiva) y la capa de efectos
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.uniform1f(progC.U.u_cut, 0.0);
    var nowR = performance.now();
    slashes = slashes.filter(function (s) { return (nowR - s.t0) / 1000 < P.slashT; });
    o = 0;
    for (i = 0; i < slashes.length; i++) o = slashVerts(CV, o, slashes[i], nowR, p.x, p.y);
    if (o) { gl.blendFunc(gl.SRC_ALPHA, gl.ONE); drawCards(o, whiteT); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
    gl.uniform1f(progC.U.u_cut, 0.01);
    o = flatVerts(CV, 0, ox, oy, ox + OVW, oy + OVH, 0.3, [0, 0, 1, 1], [1, 1, 1, 1], 1);
    drawCards(o, topT);
    gl.depthMask(true);
    // 7. ganchos de pantalla (barra del jefe, avisos) en un lienzo 2D lógico encima; la cámara 2D equivalente pone a Alexander donde se ve
    if (ui.width !== V.w || ui.height !== V.h) { ui.width = V.w; ui.height = V.h; }
    uiG.setTransform(1, 0, 0, 1, 0, 0); uiG.clearRect(0, 0, V.w, V.h); uiG.imageSmoothingEnabled = false;
    try { ISO.screen(uiG, G, Math.round(p.x - pf.x), Math.round(p.y - pf.y)); } catch (eS) { warnOnce('screen', eS); }
    stats.cards = cards.length; stats.solids = solids.length; stats.faded = faded; stats.ms = performance.now() - t0; stats.frames++;
  }
  function drawMesh(m, tex) {
    if (!m || !m.n) return;
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
    bindAttribs(progW, [3, 2, 1, 1]); gl.drawArrays(gl.TRIANGLES, 0, m.n); stats.draws++;
  }
  function drawCards(nFloats, tex, vol) {
    if (!nFloats) return;
    var U = progC.U;
    if (U.u_vol) gl.uniform1f(U.u_vol, vol || 0);
    if (vol && U.u_ts) gl.uniform2f(U.u_ts, 1 / (tex._w || P.atlas), 1 / (tex._h || P.atlas));
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.bindBuffer(gl.ARRAY_BUFFER, cardBuf);
    gl.bufferData(gl.ARRAY_BUFFER, CV.subarray(0, nFloats), gl.STREAM_DRAW);
    bindAttribs(progC, [3, 3, 2, 4, 1]); gl.drawArrays(gl.TRIANGLES, 0, nFloats / 13); stats.draws++;
  }
  function drawCardGroups(list) {
    var groups = [], byTex = typeof Map === 'function' ? new Map() : null, i;
    for (i = 0; i < list.length; i++) {
      var c = list[i], gr = byTex ? byTex.get(c.tex) : null;
      if (!gr) { gr = { tex: c.tex, cs: [] }; groups.push(gr); if (byTex) byTex.set(c.tex, gr); }
      gr.cs.push(c);
    }
    for (i = 0; i < groups.length; i++) {
      var o = 0, cs = groups[i].cs, vol = cs[0].vol ? P.vol : 0;
      for (var k = 0; k < cs.length; k++) {
        var c = cs[k], th = c.thick || 0;
        if (o > CV.length - 80 * (th + 1)) { drawCards(o, groups[i].tex, vol); o = 0; }
        for (var t = th; t >= 1; t--) o = cardVerts(CV, o, c, t * P.thickStep, P.thickK * (1 - 0.15 * (t - 1)));   // grosor: capas oscuras, de atrás hacia adelante
        o = cardVerts(CV, o, c, 0, 1);
      }
      drawCards(o, groups[i].tex, vol);
    }
  }
  function drawSolids(list) {
    for (var i = 0; i < list.length; i++) {
      var s = list[i], o = 0;
      if (s.so.n * 13 > CV.length) continue;
      o = solidVerts(CV, 0, s.so, s.x, s.y, s.a === undefined ? 1 : s.a);
      drawCards(o, s.so.tex, 0);
    }
  }
  var warned = {};
  function warnOnce(k, e) { if (!warned[k]) { warned[k] = 1; console.warn('[ACHORADO] iso3d.' + k, e); } }

  // ---------------- Controles de cámara (, . giran · - = zoom · F4 prende/apaga) ----------------
  var keys = {};
  function playing() { var G = G0(); return !!(G && G.state === 'playing'); }
  window.addEventListener('keydown', function (e) {
    var c = e.code;
    if (c === 'F4' && !e.repeat && !e.altKey) { e.preventDefault(); if (levelOk()) { toggle(); toast(); } return; }
    if (!active()) return;
    if (c === 'Comma' || c === 'Period') keys[c] = true;
    if ((c === 'Minus' || c === 'NumpadSubtract') && playing()) C.zoom = Math.min(P.zoomMax, C.zoom * 1.12);
    if ((c === 'Equal' || c === 'NumpadAdd') && playing()) C.zoom = Math.max(P.zoomMin, C.zoom / 1.12);
  });
  window.addEventListener('keyup', function (e) { keys[e.code] = false; });
  window.addEventListener('blur', function () { keys = {}; });
  function camRotate(dt) {
    if (!playing()) return;
    var d = (keys.Period ? 1 : 0) - (keys.Comma ? 1 : 0);
    if (d) C.yaw = Math.max(-P.yawMax, Math.min(P.yawMax, C.yaw + d * P.rotSpeed * dt));
  }
  function toast() {
    var H = ACH.hud; if (!H || !H.toast) return;
    try { H.toast(active() ? 'VISTA 3D (EXPERIMENTO) · , . girar · - = zoom' : 'VISTA 2D'); } catch (e) { /* nada */ }
  }

  // ---------------- Entrada: WASD siguen a la pantalla; el mouse apunta al suelo ----------------
  function hookInput() {
    var I = ACH.input; if (!I || I._iso3d) return !!I;
    I._iso3d = true;
    var axis0 = I.axis, setCam0 = I.setCam, camX = 0, camY = 0, raw = null;
    I.axis = function () {
      var a = axis0.apply(this, arguments);
      if (!(a.x || a.y) || !active() || !playing()) return a;
      var yw = C.yaw * Math.PI / 180, cs = Math.cos(yw), sn = Math.sin(yw);
      // pantalla → mundo: derecha = (cos, sin), arriba = (sin, −cos)
      return { x: a.x * cs - a.y * sn, y: a.x * sn + a.y * cs };
    };
    function repick() {
      if (!raw || !active()) return;
      var m = I.mouse, w = pick(raw.x, raw.y);
      m.wx = w.x; m.wy = w.y; m.x = w.x - camX; m.y = w.y - camY;
    }
    I.setCam = function (x, y) { setCam0.apply(this, arguments); camX = x; camY = y; repick(); };
    function onMouse(e) {
      var w = document.getElementById('world'); if (!w) return;
      var r = w.getBoundingClientRect(), V = ACH.render.VIEW;
      raw = { x: (e.clientX - r.left) * (V.w / r.width), y: (e.clientY - r.top) * (V.h / r.height) };
      if (!active()) return;
      repick();
      if (e.type === 'mousedown' && I.mouse.clicked) { I.mouse.clickX = I.mouse.x; I.mouse.clickY = I.mouse.y; }
    }
    window.addEventListener('mousemove', onMouse);
    window.addEventListener('mousedown', onMouse);
    return true;
  }

  // ---------------- Envolver ACH.render.render ----------------
  function hookRender() {
    var R = ACH.render; if (!R || !R.render || R.render._iso3d) return !!(R && R.render);
    var orig = R.render;
    var fn = function (ctx, G) {
      if (active() && R.iso) {
        try { frame(G); return; }
        catch (e) { failed = String(e && e.message || e); console.warn('[ACHORADO] iso3d: ' + failed + ' → 2D'); sync(); }
      }
      return orig.apply(this, arguments);
    };
    fn._iso3d = true; fn._pfx = orig._pfx;
    R.render = fn;
    return true;
  }
  // body.iso3d: #world y #worldfx se esconden (siguen midiendo: el mouse usa su rectángulo) y se ve #world3d
  var shown = null;
  function sync() {
    var on = active();
    if (on === shown) return on;
    shown = on;
    if (document.body) document.body.classList.toggle('iso3d', on);
    if (on) C.init = false;
    return on;
  }
  function boot() {
    hookRender(); hookInput();
    var css = document.createElement('style');
    css.textContent = '#world3d,#world3dui{position:absolute;inset:0;width:100%;height:100%;display:none;pointer-events:none}' +
      '#world3dui{image-rendering:pixelated;image-rendering:crisp-edges}body.iso3d #world3d,body.iso3d #world3dui{display:block}body.iso3d #world,body.iso3d #worldfx{visibility:hidden}';
    document.head.appendChild(css);
    (function tick() { sync(); setTimeout(tick, 250); })();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  ACH.iso3d = {
    on: function () { return active(); }, want: want, set: set, toggle: function () { return toggle(); }, available: available, P: P, C: C,
    // mundo → píxeles lógicos de #stage (para lo que se posiciona en el DOM, como los textos flotantes)
    toView: function (x, y, z) { var q = project(x, y, z || 0); return { x: q.x, y: q.y }; },
    pick: pick, rebuild: function () { built = null; },
    stats: function () { return { on: active(), want: want(), failed: failed, yaw: +C.yaw.toFixed(1), zoom: +C.zoom.toFixed(2), boxes: BOX.length, cards: stats.cards, solids: stats.solids, pdir: C.pdir, pturn: +(C.pturn || 0).toFixed(2), slashes: slashes.length, slots: stats.slots, faded: stats.faded, draws: stats.draws, frames: stats.frames, ms: +stats.ms.toFixed(2), canvas: cv ? [cv.width, cv.height] : null }; }
  };
  function toggle() { set(!want()); return want(); }
})();
