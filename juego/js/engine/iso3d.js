/* ACHORADO v0.18 — js/engine/iso3d.js «Vista 3D isométrica» (EXPERIMENTO, todos los niveles de calles) — contrato juego/ISO3D.md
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
 * API: ACH.iso3d = { on(), want(), set(b), toggle(), available(), toView(x, y, z), pick(lx, ly), solidProp(pr, s), P, stats() }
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
    smooth: 1,         // «Movimiento suave»: personajes y cámara interpolados entre pasos fijos de 1/60 s (0 = como antes, a saltos)
    smoothMax: 48,     // más que esto en un paso (px de mundo) = teletransporte: no se interpola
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
    body: [0.7, 0.32, 0.35],    // v3, personajes: sombreado de cilindro, oclusión en los pies, filo de luz (0 = como v2)
    turnK: 0.55,       // en diagonal, la tarjeta de Alexander gira hacia donde mira (× el ángulo en pantalla)
    sunDir: [0.45, 1], sunElev: 55,           // el sol del 2D: del noroeste, todo proyecta al sureste
    shadowLen: 0.55, shadowA: 0.36, lampShadowA: 0.42, shadowCol: [0.16, 0.14, 0.25],
    solidK: 1.2,       // vehículos y puestos: alto del costado = filas del sprite × solidK (o `vk` de su ficha en VEH)
    solidAO: 0.5,      // sombra de contacto bajo vehículos y carretillas
    wallAO: 0.3,       // pie de las paredes más oscuro
    arq: 2, arqMax: 9000,                     // fachadas con relieve: marcos, alféizares, cortinas, toldos, balcones, tanques redondos (1 = lo mínimo, celular; 0 = nada)
    rim: 1, clutter: 1,                       // parapetos/cornisas y cosas en las azoteas (tanques, fierros, cuartitos)
    slashT: 0.26, slashSweep: 0.075, slashZ: 13, slashW: 12,   // estela 3D del guitarrazo
    // --- relieve (v4, ISO3D.md «Relieve»): el suelo deja de ser un plano en el Cerro, Barranco y la Costa Verde ---
    relief: 1,         // 0 = todo plano, como antes (pide rebuild())
    reliefK: 1,        // × las alturas de cada nivel (terrazas, acantilados, quebradas) (pide rebuild())
    slopeK: 0.25,      // luz de las pendientes (las que miran al sol, más claras)
    camZSmooth: 5,     // la cámara sube y baja con Alexander (suavizado)
    post: 1,           // v6: posproceso (oclusión ambiental, resplandor, curva de cine, FXAA, viñeta) según el nivel de gráficos
    aoK: 0.85, aoR: 9, bloomK: 0.22, bloomTh: 0.86, expo: 0.78, satK: 1.1, vign: 0.28,
    detail: 1,         // v6: grano de los materiales del suelo y mugre de las paredes, suelo con filtro lineal (con gráficos «alto» y «medio»)
    real: 1,           // v6 (ISO3D.md «Realismo (v6)»): personas lisas (humanos3d.js), luz por material, posproceso (0 = como v5)
    models: 1,         // v5 (modelos3d.js): personajes, animales, props y objetos sueltos como mallas 3D (0 = las tarjetas de v4)
    // --- las dos vistas desde afuera, realistas (agreste.js, AGRESTE.md «Las otras vistas»): 3D (gira) y 2D (cámara fija, casi vertical) ---
    real3: { elev: 43, fov: 32, w: 440 }, real2: { elev: 61, fov: 22, w: 480 }, realFade: 0.2,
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
    // todos los niveles con mundo de calles (misma forma de ACH.world: LOTS, grid, isSolidTile). La Vía Expresa y la cima no lo tienen.
    var W = ACH.world;
    return !!(W && W.LOTS && W.grid && W.T && W.isSolidTile && ACH.render && ACH.render.iso);
  }
  var failed = '';
  function available() { return !failed && levelOk(); }
  // la «2D» con el motor realista: nadie pidió la 3D ni la primera persona y agreste.js puede (tarjeta gráfica, gráficos no CLÁSICO). Si no, el píxel de siempre
  function orbitOk() { var A = ACH.agreste; return !!(A && A.orbitOk && A.orbitOk()); }
  function topWant() { return !want() && !(ACH.primera && ACH.primera.on && ACH.primera.on()) && orbitOk(); }
  function active() { return want() ? available() && !!ensureGL() : topWant() && available() && !!ensureGL() && !!progM && !!DERIV; }
  function real() { return orbitOk() && active() && !!progM && !!DERIV; }

  // ---------------- Lienzo y WebGL ----------------
  var U32 = null, DERIV = null, DEPTHX = null;
  var cv = null, gl = null, progW = null, progC = null, progM = null, lost = false, ui = null, uiG = null;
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
    try { var ga = { antialias: !(ACH.agreste && ACH.iso3d && ACH.iso3d.real && (ACH.iso3d.real() || ACH.agreste.want())),   // la realista trae su antialias: el del lienzo sería trabajo doble
       alpha: false, depth: true, stencil: true, premultipliedAlpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }; gl = ACH.gl2 ? ACH.gl2.context(c, ga) : c.getContext('webgl', ga) || c.getContext('experimental-webgl'); }   // laptops con dos tarjetas: la buena
    catch (e) { gl = null; }
    if (!gl) { failed = 'sin WebGL'; console.warn('[ACHORADO] iso3d: sin WebGL → 2D'); return null; }
    U32 = gl.getExtension('OES_element_index_uint'); DERIV = gl.getExtension('OES_standard_derivatives'); DEPTHX = gl.getExtension('WEBGL_depth_texture');
    try { buildPrograms(); } catch (e2) { failed = String(e2 && e2.message || e2); if (ACH.gl2 && ACH.gl2.is(gl)) ACH.gl2.fail('iso3d: ' + failed); gl = null; console.warn('[ACHORADO] iso3d: ' + failed); return null; }
    return gl;
  }

  var HEAD = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  var NL = 12;
  var MAXBOX = 256;   // cajas que se pueden desvanecer (la 0 es fija): Loreto tiene 86 lotes, Jesús María 78
  var LIGHT_FN =
    'uniform vec3 u_amb; uniform vec4 u_L[' + NL + ']; uniform vec3 u_LC[' + NL + ']; uniform float u_LZ[' + NL + '];\n' +   // u_LZ: altura del suelo de cada luz (relieve)
    'vec3 lightAt(vec3 p) {\n' +
    '  vec3 c = u_amb;\n' +
    '  for (int i = 0; i < ' + NL + '; i++) {\n' +
    '    vec4 L = u_L[i]; if (L.w <= 0.0) continue;\n' +
    '    float d = length(vec2(p.x - L.x, (p.y - L.y) * 1.15)) + max(0.0, abs(p.z - u_LZ[i] - 20.0) - 20.0) * 0.6;\n' +
    '    float k = clamp(1.0 - d / L.z, 0.0, 1.0);\n' +
    '    c += u_LC[i] * (k * k) * L.w;\n' +
    '  }\n' +
    '  return c;\n' +
    '}\n';
  var FOG_FN =
    'uniform vec3 u_fogCol; uniform vec3 u_fog; uniform vec2 u_target;\n' +   // u_fog = (near, far, fuerza)
    'vec3 fogged(vec3 col, vec3 p) { float f = smoothstep(u_fog.x, u_fog.y, length(p.xy - u_target)) * u_fog.z; return mix(col, u_fogCol, f); }\n';
  // mundo estático: suelo, cajas, relleno. a_box = índice de caja → alfa (u_boxA) para el desvanecido de lo que tapa a Alexander
  // a_zb = la base de la pared (para la oclusión de su pie); −1e4 = sin oclusión (suelo, techos)
  // u_mode > 0: «manto» (v4, relieve): la malla del suelo se dibuja otra vez con una capa plana (cadáveres, botín / efectos) proyectada
  // desde arriba: uv = (x, y) de mundo → u_ov. 1 = con luz y niebla (suelo), 2 = sin luz (efectos).
  // v6 (ISO3D.md «Realismo (v6)»): DETALLE del suelo y las paredes, en el sombreador (sin texturas nuevas). El color del suelo horneado
  // dice qué material es (pasto: verde; agua: azul; tierra/arena: cálido; gris oscuro: asfalto; gris claro: vereda/concreto) y encima
  // va su grano a la escala del mundo (1 px = 6 cm): el árido del asfalto, las hojas del pasto, los granos de la tierra, las manchas
  // del concreto, más variación grande (desgaste). La altura de ese grano se ilumina con el sol (relieve). Paredes: mugre que baja
  // del techo, salpicado del pie, grano del tarrajeo.
  var DETAIL_FN =
    'float hs(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }\n' +
    'float vn(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1.0, 0.0)), u.x), mix(hs(i + vec2(0.0, 1.0)), hs(i + vec2(1.0, 1.0)), u.x), u.y); }\n' +
    'vec4 mats(vec3 c) {\n' +   // pesos: asfalto, concreto, pasto, tierra (el agua queda lisa)
    '  float lum = dot(c, vec3(0.3, 0.59, 0.11));\n' +
    '  float gr = smoothstep(0.02, 0.09, c.g - max(c.r, c.b));\n' +
    '  float wa = smoothstep(0.04, 0.12, c.b - max(c.r, c.g)) * (1.0 - gr);\n' +
    '  float so = smoothstep(0.05, 0.15, c.r - c.b) * (1.0 - gr) * (1.0 - wa);\n' +
    '  float gy = max(0.0, 1.0 - gr - wa - so);\n' +
    '  float as = gy * (1.0 - smoothstep(0.3, 0.46, lum));\n' +
    '  return vec4(as, gy - as, gr, so);\n' +
    '}\n' +
    'float hgt(vec2 w, vec4 m) {\n' +
    '  float a = vn(w * 1.7), b = vn(w * 3.3), g1 = vn(vec2(w.x * 2.6 + w.y * 0.9, w.y * 4.1)), g2 = vn(w * 7.3);\n' +
    '  return m.x * (a * 0.5 + b * 0.5 + step(0.82, hs(floor(w * 2.0))) * 0.6) + m.y * (a * 0.35 + vn(w * 0.4) * 0.3) + m.z * (g1 * 0.9 + g2 * 0.7) + m.w * (b * 0.7 + step(0.9, hs(floor(w * 1.3))) * 0.9);\n' +
    '}\n' +
    'vec4 groundDetail(vec3 c, vec2 w) {\n' +
    '  vec4 m = mats(c);\n' +
    '  float n1 = vn(w * 1.7), n2 = vn(w * 3.3), n3 = vn(w * 0.23), nb = vn(w * 0.045), g1 = vn(vec2(w.x * 2.6 + w.y * 0.9, w.y * 4.1)), g2 = vn(w * 7.3);\n' +
    '  float k = 1.0;\n' +
    '  k += m.x * ((n2 - 0.5) * 0.26 + (n1 - 0.5) * 0.14 + (n3 - 0.5) * 0.16 + step(0.82, hs(floor(w * 2.0))) * 0.14);\n' +   // asfalto: árido, parches
    '  k += m.y * ((n2 - 0.5) * 0.12 + (n3 - 0.5) * 0.14 + (vn(w * 0.4) - 0.5) * 0.1);\n' +   // concreto: grano y manchas
    '  k += m.w * ((n2 - 0.5) * 0.24 + (g2 - 0.5) * 0.16 + step(0.9, hs(floor(w * 1.3))) * 0.18);\n' +   // tierra: granos y piedritas
    '  k += (nb - 0.5) * 0.14 * (1.0 - m.z);\n' +   // desgaste grande
    '  vec3 o = c * k;\n' +
    '  vec3 gv = c * (0.62 + 0.42 * g1 + 0.3 * g2) * mix(vec3(0.92, 1.0, 0.82), vec3(1.12, 1.08, 0.78), n3);\n' +   // pasto: hojas y matas secas
    '  o = mix(o, gv, m.z);\n' +
    '  float h0 = hgt(w, m), h1 = hgt(w + u_sunW.xy * 0.45, m);\n' +
    '  return vec4(o, (h0 - h1) * 0.55 * u_sunK);\n' +   // relieve del grano a contraluz del sol
    '}\n' +
    'vec3 wallDetail(vec3 c, vec3 p, float h) {\n' +
    '  float n = vn(vec2(p.x + p.y, p.z) * 1.9), st = vn(vec2((p.x + p.y) * 0.35, p.z * 0.06)), sp = vn(vec2(p.x + p.y, p.z) * 0.5);\n' +
    '  float k = 1.0 + (n - 0.5) * 0.1 - smoothstep(0.55, 0.9, st) * 0.12 - (1.0 - smoothstep(0.0, 6.0, h)) * (0.1 + 0.1 * sp);\n' +
    '  return c * k;\n' +
    '}\n';
  // v6: el suelo horneado es pixel art (escalones y tramado). Se reconstruye liso: alrededor de cada punto, 8 muestras (filtro lineal)
  // dan el color más oscuro y el más claro de la zona y un promedio. Si hay un borde de verdad (pintura sobre asfalto, vereda y pista),
  // el promedio se vuelve a cortar entre los dos colores (como una silueta suavizada: los escalones salen curvas); si no (tramado,
  // ruido), queda el promedio (liso). Va con el grano de groundDetail encima.
  var SMOOTH_FN =
    'float lu(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }\n' +
    'vec3 smoothGround(vec2 uv, vec3 c0) {\n' +
    '  vec2 o = u_gts * 1.3;\n' +
    '  vec3 s0 = texture2D(u_tex, uv + vec2(o.x, 0.0)).rgb, s1 = texture2D(u_tex, uv - vec2(o.x, 0.0)).rgb, s2 = texture2D(u_tex, uv + vec2(0.0, o.y)).rgb, s3 = texture2D(u_tex, uv - vec2(0.0, o.y)).rgb;\n' +
    '  vec3 s4 = texture2D(u_tex, uv + o * 0.7).rgb, s5 = texture2D(u_tex, uv - o * 0.7).rgb, s6 = texture2D(u_tex, uv + vec2(o.x, -o.y) * 0.7).rgb, s7 = texture2D(u_tex, uv + vec2(-o.x, o.y) * 0.7).rgb;\n' +
    '  vec3 lo = c0, hi = c0; float ll = lu(c0), lh = ll;\n' +
    '  vec3 S[8]; S[0] = s0; S[1] = s1; S[2] = s2; S[3] = s3; S[4] = s4; S[5] = s5; S[6] = s6; S[7] = s7;\n' +
    '  vec3 m = c0;\n' +
    '  for (int i = 0; i < 8; i++) { vec3 q = S[i]; float l = lu(q); m += q; if (l < ll) { ll = l; lo = q; } if (l > lh) { lh = l; hi = q; } }\n' +
    '  m /= 9.0;\n' +
    '  float con = lh - ll;\n' +
    '  vec3 edge = mix(lo, hi, smoothstep(0.32, 0.6, (lu(mix(m, c0, 0.4)) - ll) / max(con, 0.001)));\n' +
    '  return mix(m, edge, smoothstep(0.12, 0.26, con));\n' +
    '}\n';
  var VS_W =
    'attribute vec3 a_pos; attribute vec2 a_uv; attribute float a_shade; attribute float a_box; attribute float a_zb;\n' +
    'uniform mat4 u_mvp; uniform vec4 u_boxA[' + (MAXBOX / 4) + ']; uniform float u_mode; uniform vec4 u_ov;\n' +
    'varying vec2 v_uv; varying float v_shade; varying vec3 v_p; varying float v_a; varying float v_h;\n' +
    'void main() { v_uv = u_mode > 0.5 ? (a_pos.xy - u_ov.xy) * u_ov.zw : a_uv; v_shade = a_shade; v_p = a_pos; v_h = a_pos.z - a_zb; int bi = int(a_box + 0.5); int bq = bi / 4; int bm = bi - bq * 4; vec4 ba = u_boxA[bq]; v_a = bm == 0 ? ba.x : (bm == 1 ? ba.y : (bm == 2 ? ba.z : ba.w)); gl_Position = u_mvp * vec4(a_pos, 1.0); }\n';
  // tableros (puentes): en el manto, lo que cae dentro de un tablero va solo a una de sus dos capas. u_dkm: 1 = solo al tablero
  // (se tapa lo de abajo), 2 = solo a lo de abajo (Alexander pasa por debajo del Puente de los Suspiros)
  var FS_W = HEAD + LIGHT_FN + FOG_FN +
    'uniform sampler2D u_tex; uniform float u_pass; uniform float u_ao; uniform float u_cut; uniform float u_mode; uniform float u_dlift;\n' +   // u_pass: 0 = opacos (a = 1), 1 = desvanecidos (a < 1)
    'uniform vec4 u_dk[4]; uniform float u_dkz[4]; uniform float u_dkm[4];\n' +
    'uniform float u_smp; uniform vec2 u_gts; uniform float u_det; uniform vec3 u_sunW; uniform float u_sunK;\n' +   // v6: muestreo del suelo, detalle, sol
    'varying vec2 v_uv; varying float v_shade; varying vec3 v_p; varying float v_a; varying float v_h;\n' +
    DETAIL_FN + SMOOTH_FN +
    'void main() {\n' +
    '  if (u_mode > 0.5) {\n' +
    '    if (v_uv.x < 0.0 || v_uv.y < 0.0 || v_uv.x > 1.0 || v_uv.y > 1.0) discard;\n' +
    '    for (int i = 0; i < 4; i++) {\n' +
    '      if (u_dkm[i] < 0.5) continue;\n' +
    '      vec4 R = u_dk[i];\n' +
    '      if (v_p.x < R.x || v_p.x > R.z || v_p.y < R.y || v_p.y > R.w) continue;\n' +
    '      if (u_dkm[i] < 1.5 ? v_p.z < u_dkz[i] - 4.0 : v_p.z > u_dkz[i] - 4.0) discard;\n' +
    '    }\n' +
    '    vec4 o = texture2D(u_tex, v_uv);\n' +
    '    if (o.a < 0.01) discard;\n' +
    '    vec3 oc = o.rgb;\n' +
    '    if (u_mode < 1.5) { vec3 l = lightAt(v_p + vec3(0.0, 0.0, 6.0)); oc = fogged(mix(oc * l, oc * max(l, vec3(1.0)), u_dlift), v_p); }\n' +
    '    gl_FragColor = vec4(oc, o.a);\n' +
    '    return;\n' +
    '  }\n' +
    '  if (u_pass < 0.5 ? v_a < 0.995 : (v_a >= 0.995 || v_a < 0.01)) discard;\n' +
    '  bool wall = v_h < 900.0;\n' +
    '  vec4 t;\n' +
    '  if (u_smp > 0.5) {\n' +   // v6: el suelo horneado con filtro lineal
    '    vec2 tp = v_uv / u_gts;\n' +
    '    if (wall) { vec2 fq = fract(tp) - 0.5; t = texture2D(u_tex, (floor(tp) + 0.5 + clamp(fq * 3.0, -0.5, 0.5)) * u_gts); }\n' +   // fachadas: nítidas, sin escalones duros
    '    else { t = texture2D(u_tex, v_uv); t.rgb = smoothGround(v_uv, t.rgb); }\n' +
    '  } else t = texture2D(u_tex, v_uv);\n' +
    '  if (t.a < u_cut) discard;\n' +   // barandas y faroles de los puentes (recortes)
    '  float ao = wall ? mix(1.0 - u_ao, 1.0, smoothstep(0.0, 18.0, v_h)) : 1.0;\n' +   // pie de pared en sombra
    '  vec3 alb = t.rgb, sh = vec3(1.0);\n' +
    '  if (u_det > 0.0) { if (wall) alb = wallDetail(alb, v_p, v_h); else { vec4 gd = groundDetail(alb, v_p.xy); alb = gd.rgb; sh *= 1.0 + gd.a * u_det; } }\n' +
    '  vec3 c = alb * sh * v_shade * ao * lightAt(v_p);\n' +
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
    'varying vec2 v_uv; varying vec4 v_col; varying vec3 v_light; varying float v_fog; varying vec3 v_ld; varying float v_char; varying float v_h;\n' +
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
    '  v_char = a_lit < -1.5 ? 1.0 : 0.0; v_h = a_pos.z - a_feet.z;\n' +   // a_lit = −2: personaje (con luz y lift; volumen de cuerpo)
    '  float lit = clamp(a_lit, 0.0, 1.0), lf = (a_lit < -0.5 && a_lit > -1.5) ? 0.0 : 1.0 - lit;\n' +
    '  vec3 l = lightAt(a_feet + vec3(0.0, 0.0, 12.0)); l = mix(l, max(l, vec3(1.0)), u_lift * lf * step(0.5, a_col.a));\n' +
    '  v_light = mix(l, vec3(1.0), lit);\n' +
    '  v_fog = smoothstep(u_fog.x, u_fog.y, length(a_feet.xy - u_target)) * u_fog.z * (1.0 - lit);\n' +
    '  v_ld = lightDir(a_feet);\n' +
    '}\n';
  // u_vol > 0: relieve. La normal sale del borde del sprite (gradiente de alfa a 1 y 2 texeles): el borde que mira a la luz se
  // aclara y el otro se oscurece, como un cojín; el interior queda igual.
  // v3, personajes (v_char): CUERPO. La normal también sale de qué tan lejos está cada texel de los bordes izquierdo y derecho
  // de la silueta (hasta 6 texeles) y del borde de arriba (cabeza, hombros): el cuerpo se sombrea como un cilindro, no como un
  // recorte. Más: oclusión en los pies (lo de abajo, más oscuro) y un filo de luz en el borde que mira al sol.
  var FS_C = HEAD +
    'uniform sampler2D u_tex; uniform float u_cut; uniform vec3 u_fogCol; uniform float u_vol; uniform vec2 u_ts; uniform vec3 u_body;\n' +   // u_body = (cilindro, oclusión de pies, filo)
    'varying vec2 v_uv; varying vec4 v_col; varying vec3 v_light; varying float v_fog; varying vec3 v_ld; varying float v_char; varying float v_h;\n' +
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
    '  if (v_char > 0.5 && u_body.x > 0.0) {\n' +
    '    float dl = 7.0, dr = 7.0, du = 5.0;\n' +
    '    for (int k = 1; k <= 6; k++) {\n' +
    '      float fk = float(k);\n' +
    '      if (dl > 6.5 && texture2D(u_tex, v_uv - vec2(u_ts.x * fk, 0.0)).a < 0.5) dl = fk;\n' +
    '      if (dr > 6.5 && texture2D(u_tex, v_uv + vec2(u_ts.x * fk, 0.0)).a < 0.5) dr = fk;\n' +
    '      if (k <= 4 && du > 4.5 && texture2D(u_tex, v_uv - vec2(0.0, u_ts.y * fk)).a < 0.5) du = fk;\n' +
    '    }\n' +
    '    float nx = (dl - dr) / (dl + dr), ny = (1.0 - (du - 1.0) / 4.0) * 0.75;\n' +
    '    vec3 nb = normalize(vec3(nx * 1.1, ny, 1.0 - abs(nx) * 0.45));\n' +
    '    float lam = dot(nb, v_ld) - v_ld.z;\n' +
    '    c *= clamp(1.0 + u_body.x * lam, 0.62, 1.4);\n' +
    '    c *= mix(1.0 - u_body.y, 1.0, smoothstep(0.0, 6.0, v_h));\n' +   // pies: oclusión del suelo
    '    float rim = smoothstep(0.35, 0.95, abs(nx)) * max(0.0, nx * v_ld.x) + smoothstep(0.4, 1.0, ny / 0.75) * max(0.0, v_ld.y) * 0.6;\n' +
    '    c += c * rim * u_body.z;\n' +
    '  }\n' +
    '  gl_FragColor = vec4(mix(c, u_fogCol, v_fog), t.a * v_col.a);\n' +
    '}\n';

  // v5, MODELOS 3D (modelos3d.js, ISO3D.md «Modelos 3D (v5)»): mallas de verdad con esqueleto. Vértice: posición, normal, uv,
  // color (rgb + emisivo), hueso. u_B = las matrices de los huesos (de mundo). La luz: la del sol por la normal (la cara que mira
  // al noroeste, clara; la de atrás, en sombra), el cielo desde arriba, los postes por posición, la niebla. u_shadow = 1: la misma
  // malla aplastada en el suelo a lo largo del sol (su sombra de verdad, con el stencil para no oscurecer dos veces).
  var NB = 12;
  var VS_M =
    'attribute vec3 a_pos; attribute vec3 a_nrm; attribute vec2 a_uv; attribute vec4 a_col; attribute float a_bone;\n' +
    'uniform mat4 u_mvp; uniform mat4 u_B[' + NB + ']; uniform float u_shadow; uniform vec3 u_sd; uniform float u_gz;\n' +
    'varying vec3 v_p; varying vec3 v_n; varying vec2 v_uv; varying vec4 v_col; varying float v_h;\n' +
    'void main() {\n' +
    // v6 (humanos3d.js): hueso = b1 + 16·b2 + 256·round(255·w), w = peso de b2 (las mallas viejas: solo b1)
    '  float ab = a_bone + 0.5; float wq = floor(ab / 256.0); float rb = ab - wq * 256.0; float b2 = floor(rb / 16.0); float b1 = floor(rb - b2 * 16.0); float w = wq / 255.0;\n' +
    '  mat4 B = u_B[int(b1)] * (1.0 - w) + u_B[int(b2)] * w;\n' +
    '  vec4 wp = B * vec4(a_pos, 1.0);\n' +
    '  v_n = (B * vec4(a_nrm, 0.0)).xyz; v_uv = a_uv; v_col = a_col; v_h = wp.z - u_gz;\n' +
    '  if (u_shadow > 0.5) { float h = max(0.0, wp.z - u_gz); wp.xy += u_sd.xy * h * u_sd.z; wp.z = u_gz + 0.35; }\n' +
    '  v_p = wp.xyz; gl_Position = u_mvp * wp;\n' +
    '}\n';
  // v6 (ISO3D.md «Realismo (v6)»): luz por material. emisivo < 0 = material (humanos3d.js): 1 piel (luz que envuelve, rojo bajo la piel),
  // 2 tela (mate, brillo de borde), 3 pelo (brillo largo), 4 cuero/goma, 5 metal, 6 ojo/brillante, 7 sangre/mojado. Cielo y suelo
  // (hemisferio), sol con brillo especular (hacia la cámara, u_eye), luz de borde de Fresnel y oclusión cerca del suelo (v_h).
  var FS_M = HEAD + LIGHT_FN + FOG_FN +
    'float h3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }\n' +
    'float vn3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);\n' +
    '  return mix(mix(mix(h3(i), h3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 0.0)), h3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),\n' +
    '             mix(mix(h3(i + vec3(0.0, 0.0, 1.0)), h3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 1.0)), h3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z); }\n' +
    'uniform sampler2D u_tex; uniform float u_useTex; uniform float u_cut; uniform float u_alpha; uniform float u_flash; uniform vec4 u_tint;\n' +
    'uniform vec3 u_sunW; uniform float u_sunK; uniform float u_lift; uniform float u_shadow; uniform vec4 u_shCol; uniform vec3 u_eye; uniform float u_real;\n' +
    'varying vec3 v_p; varying vec3 v_n; varying vec2 v_uv; varying vec4 v_col; varying float v_h;\n' +
    'void main() {\n' +
    '  vec4 t = u_useTex > 0.5 ? texture2D(u_tex, v_uv) : vec4(1.0);\n' +
    '  if (t.a < u_cut) discard;\n' +
    '  if (u_shadow > 0.5) { gl_FragColor = u_shCol; return; }\n' +
    '  vec3 n = normalize(v_n);\n' +
    '  float em = v_col.a, mat = em < -0.01 ? floor(-em * 10.0 + 0.5) : 0.0, emis = max(em, 0.0);\n' +
    '  vec3 base = t.rgb * v_col.rgb;\n' +
    '  vec3 V = normalize(u_eye - v_p);\n' +
    '  bool fol = mat > 7.5 && mat < 9.5;\n' +   // 8 copa (con el dibujo de las hojas), 9 penca de palmera
    '  if (fol && dot(n, V) < 0.0) n = -n;\n' +   // follaje: la hoja tiene dos caras
    '  if (mat == 8.0 && u_real > 0.0) {\n' +   // hojas: manchas de luz, huecos oscuros entre hojas, la normal de cada hoja
    '    vec3 q = v_p * 0.85; float l1 = vn3(q), l2 = vn3(q * 2.3 + 7.0), l3 = vn3(q * 0.4 + 3.0);\n' +
    '    base *= (0.62 + 0.55 * l2) * (0.85 + 0.3 * l3) * mix(0.45, 1.0, smoothstep(0.18, 0.42, l1));\n' +
    '    n = normalize(n + (vec3(l2, vn3(q * 2.3 + 19.0), l1) - 0.5) * 1.1);\n' +
    '  }\n' +
    '  float ndl = dot(n, u_sunW), hemi = 0.5 + 0.5 * n.z;\n' +
    '  float wrap = mat == 1.0 ? 0.5 : (fol ? 0.6 : (mat == 3.0 ? 0.35 : (mat == 2.0 ? 0.25 : 0.12)));\n' +
    '  float diff = max(0.0, (ndl + wrap) / (1.0 + wrap));\n' +
    '  float k = mix(0.5 + 0.28 * hemi + 0.42 * max(0.0, ndl) * u_sunK + 0.22 * (1.0 - u_sunK) * hemi,\n' +
    '                0.4 + 0.3 * hemi + 0.55 * diff * u_sunK + 0.24 * (1.0 - u_sunK) * hemi, u_real);\n' +
    '  vec3 l = lightAt(v_p + vec3(0.0, 0.0, 4.0));\n' +
    '  l = mix(l, max(l, vec3(1.0)), u_lift);\n' +
    '  float ao = mix(1.0, mix(0.7, 1.0, smoothstep(0.0, 7.0, v_h)), u_real);\n' +
    '  vec3 c = base * k * l * ao;\n' +
    '  if (u_real > 0.0) {\n' +
    '    if (mat == 1.0) c += base * vec3(0.9, 0.32, 0.2) * 0.22 * (1.0 - abs(ndl)) * u_sunK * u_real;\n' +
    '    if (fol) c += base * vec3(0.55, 0.75, 0.25) * 0.5 * max(0.0, -dot(V, u_sunW)) * (0.4 + 0.6 * max(0.0, -ndl)) * u_sunK * u_real;\n' +   // el sol que pasa por las hojas   // luz bajo la piel en el borde de sombra
    '    float g = 10.0, ks = 0.035;\n' +
    '    if (mat == 1.0) { g = 22.0; ks = 0.09; } else if (mat == 2.0) { g = 6.0; ks = 0.025; } else if (mat == 3.0) { g = 36.0; ks = 0.16; }\n' +
    '    else if (mat == 4.0) { g = 30.0; ks = 0.22; } else if (mat == 5.0) { g = 60.0; ks = 0.7; } else if (mat == 6.0) { g = 120.0; ks = 1.1; } else if (mat == 7.0) { g = 70.0; ks = 0.55; } else if (fol) { g = 18.0; ks = 0.06; } else if (mat == 10.0) { g = 80.0; ks = 0.55; }\n' +
    '    vec3 Hh = normalize(u_sunW + V);\n' +
    '    float sp = ks * pow(max(dot(n, Hh), 0.0), g) * step(0.0, ndl) * (0.35 + 0.65 * u_sunK);\n' +
    '    vec3 spc = mat == 5.0 ? base * 1.4 + 0.2 : vec3(1.0);\n' +
    '    float fr = pow(1.0 - max(dot(n, V), 0.0), 3.0);\n' +
    '    float rimK = mat == 2.0 ? 0.22 : (mat == 1.0 ? 0.14 : (mat == 0.0 ? 0.06 : (fol ? 0.18 : 0.12)));\n' +   // el polvo de la tela y el brillo de borde
    '    c += (spc * sp + vec3(0.62, 0.68, 0.78) * fr * rimK * hemi) * l * u_real;\n' +
    '    if (mat == 12.0) { vec3 R = reflect(-V, n); c = c * 0.8 + (mix(vec3(0.16, 0.15, 0.14), vec3(0.62, 0.7, 0.82), smoothstep(-0.1, 0.7, R.z)) * (0.16 + 0.6 * fr) + 1.2 * pow(max(dot(n, Hh), 0.0), 140.0) * u_sunK) * l * u_real; }\n' +   // luna de carro
    '    if (mat == 10.0) { vec3 R = reflect(-V, n); c += mix(vec3(0.42, 0.4, 0.38), vec3(0.72, 0.8, 0.92), smoothstep(-0.2, 0.6, R.z)) * (0.06 + 0.32 * fr) * (0.4 + 0.6 * u_sunK) * l * u_real; }\n' +   // pintura de carro: el cielo reflejado (más en el borde)
    '  }\n' +
    '  c = mix(c, base * 1.15, emis);\n' +   // emisivo: faroles, focos, pantallas
    '  c = mix(c, u_tint.rgb * dot(c, vec3(0.35, 0.45, 0.2)) * 1.6, u_tint.a);\n' +
    '  c = mix(c, vec3(1.0), u_flash);\n' +
    '  gl_FragColor = vec4(fogged(c, v_p), u_alpha);\n' +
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
    progW = program(VS_W, FS_W, ['a_pos', 'a_uv', 'a_shade', 'a_box', 'a_zb']);
    progC = program(VS_C, FS_C, ['a_pos', 'a_feet', 'a_uv', 'a_col', 'a_lit']);
    try { progM = program(VS_M, FS_M, ['a_pos', 'a_nrm', 'a_uv', 'a_col', 'a_bone']); }
    catch (eM) { progM = null; console.warn('[ACHORADO] iso3d: sin modelos 3D (' + (eM && eM.message) + ')'); }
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
  /* Subir un lienzo a la tarjeta es lo más caro del cuadro (1024² = varios ms). Por eso: el lienzo avisa si alguien pintó en él
     (testigo: g._n), lo que sigue vacío no se vuelve a subir y del atlas solo van las filas usadas. */
  function testigo(g) {
    g._n = 0; g._sucio = true;
    ['fillRect', 'strokeRect', 'drawImage', 'fill', 'stroke', 'fillText', 'strokeText', 'putImageData'].forEach(function (k) { var f = g[k]; if (typeof f === 'function') g[k] = function () { g._n++; return f.apply(g, arguments); }; });
    return g;
  }
  function uploadOv(t, g) { if (g._n || g._sucio) { upload(t, g.canvas); stats.ups = (stats.ups || 0) + 1; } g._sucio = g._n > 0; }
  function uploadRows(t, src, h) {
    if (gl.texImage3D && h < src.height) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, src.width, h, gl.RGBA, gl.UNSIGNED_BYTE, src); } else upload(t, src);
  }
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

  /* ---------------- Relieve (v4, ISO3D.md «Relieve») ----------------
     El suelo deja de ser un plano: cada tile lleva la altura de sus 4 esquinas (como los juegos de estrategia con niveles de
     acantilado y rampas: el suelo plano de cada nivel, rampas y escaleras inclinadas, y una pared vertical —«falda»— donde dos
     tiles vecinos no coinciden). Encima, los TABLEROS: piezas sueltas a su propia altura (los puentes) por las que se camina
     arriba mientras abajo sigue el suelo (la Bajada pasa por debajo del Puente de los Suspiros).
     Cada nivel con relieve trae su receta en RELIEF[id](W) → { th (altura del centro de cada tile), fixed (1 = fija; 0 = libre: se
     resuelve como una membrana tendida entre las fijas —Laplace—, así la roca y las laderas salen lisas), corner(c, r, k) (rampas y
     escaleras: altura de la esquina k = 0 no, 1 ne, 2 se, 3 so), uvTile(c, r) (otro tile para pintar ese: lo de debajo de un puente),
     rough (granito de las libres), rock (color de las paredes de roca), decks[] }.
     Las alturas son SOLO de la vista: la lógica, las colisiones y la cámara 2D siguen en el plano de siempre. */
  var RL = null, MATPX = null;
  function clampN(v, a, b) { return v < a ? a : (v > b ? b : v); }
  /* Calles (todos los niveles): las veredas, plazas, lotes y patios van un sardinel (CURB) sobre la pista; el pasto un poco más
     (parques con su borde); los muros bajos (W, U, I) son un murito. tab: altura (× CURB) por carácter; def: lo que no está. */
  var CURB = 3;
  function streets(W, tab, def) {
    var C = W.COLS, R = W.ROWS, G = W.grid, K = P.reliefK, N = C * R, th = new Float32Array(N), fx = new Uint8Array(N), r, c;
    for (r = 0; r < R; r++) for (c = 0; c < C; c++) { var v = tab[G[r][c]]; th[r * C + c] = (v === undefined ? def : v) * CURB * K; fx[r * C + c] = 1; }
    return { th: th, fixed: fx };
  }
  function slopeCorner(info, C, T) {
    return function (c, r, k) {
      var q = info[r * C + c]; if (!q) return undefined;
      var y = (r + (k >= 2 ? 1 : 0)) * T;
      return q.a + (q.b - q.a) * clampN((y - q.y0) / Math.max(1, q.y1 - q.y0), 0, 1);
    };
  }
  var ROADS_JM = { g: 0, y: 0, Y: 0, e: 0, h: 0, p: 5 / 3, W: 10 / 3, U: 10 / 3, I: 10 / 3 };
  var RELIEF = {
    /* La Gambetta: veredas y berma central sobre la pista; la escalera pintada (S) sube al cerro (~45 px en sus 11 filas); la azotea
       de S2 (R, con la escalera improvisada en su primera fila) está arriba del techo de S2: se camina por encima. */
    gambetta: function (W) {
      var C = W.COLS, R = W.ROWS, T = W.T, G = W.grid, K = P.reliefK, c, r, cu = CURB * K;
      var sp = streets(W, { '.': 0, '-': 0, j: 0, a: 0, b: 5 / 3 }, 1), info = new Array(C * R), s0 = 1e9, s1 = -1;
      for (r = 0; r < R; r++) for (c = 0; c < C; c++) if (G[r][c] === 'S') { s0 = Math.min(s0, r); s1 = Math.max(s1, r); }
      var top = cu + Math.round(44 * K);
      for (r = 0; r < R; r++) for (c = 0; c < C; c++) {
        var i = r * C + c, ch = G[r][c];
        if (ch === 'S' && s1 >= 0) { info[i] = { a: top, b: cu, y0: s0 * T, y1: (s1 + 1) * T }; sp.th[i] = (top + cu) / 2; }
        else if (ch === 'R') {
          var li = W.lotAt && W.lotAt[r] ? W.lotAt[r][c] : -1, f = li >= 0 ? W.LOTS[li] : null; if (!f) continue;
          var roof = cu + faceOfFloors(f.floors) * T * P.hs + 1;
          if (r === f.r0) { info[i] = { a: cu, b: roof, y0: r * T, y1: (r + 1) * T }; sp.th[i] = (cu + roof) / 2; }   // la escalera improvisada
          else sp.th[i] = roof;
        }
      }
      sp.corner = slopeCorner(info, C, T);
      return sp;
    },
    /* Miraflores: veredas, ciclovía, la calle peatonal y los lotes sobre la pista; el parque (Kennedy, Central) un poco más. */
    miraflores: function (W) { return streets(W, { '.': 0, '-': 0, j: 0, p: 5 / 3 }, 1); },
    /* Jesús María, San Felipe, Pueblo Libre, Loreto: veredas, plazas, patios, losas e interiores sobre la pista (g y Y, el
       estacionamiento y la pista de tierra); el pasto con su borde; los muros del colegio y del mercado y los interiores, muritos. */
    jesusmaria: function (W) { return streets(W, ROADS_JM, 1); },
    sanfelipe: function (W) { return streets(W, ROADS_JM, 1); },
    pueblolibre: function (W) { return streets(W, ROADS_JM, 1); },
    loreto: function (W) { return streets(W, ROADS_JM, 1); },
    /* San Isidro (SANISIDRO.md): la pista, la ciclovía, el Zanjón y el vacío alrededor del helipuerto abajo; parques, El Olivar y el Golf
       con su borde; los muros del lobby, muritos; el mármol, los ascensores y la azotea, a la altura de la vereda. */
    sanisidro: function (W) { return streets(W, { g: 0, y: 0, Y: 0, c: 0, T: 0, Z: 0, w: 0, p: 5 / 3, o: 5 / 3, f: 5 / 3, r: 5 / 3, n: 5 / 3, I: 10 / 3 }, 1); },
    /* El Cerro: terrazas. Cada muro t (corona en wrow[t][c], wface[t][c] filas de cara) separa la terraza de arriba (al norte) de la
       de abajo; la cara va en talud (la pirca inclinada, con su arte); las escaleras (E e T) y rampas (r) bajan en pendiente desde la
       corona hasta el rellano; la quebrada (q) y su orilla, libres. El pie (terraza 11) es el 0; cada muro sube según su cara. */
    cerro: function (W) {
      var RF = W.relief; if (!RF || !RF.wrow || !RF.wface || !RF.wend || !RF.r1Of) return null;
      var C = W.COLS, R = W.ROWS, T = W.T, G = W.grid, TN = RF.wrow.length, t, c, r, K = P.reliefK;
      var dE = [], E = [];
      for (t = 0; t < TN; t++) {
        var sf = 0, nf = 0; for (c = 0; c <= RF.wend[t]; c++) { sf += RF.wface[t][c]; nf++; }
        dE[t] = Math.round((10 + 15 * (nf ? sf / nf : 1)) * K);
      }
      E[TN - 1] = 0; for (t = TN - 2; t >= 0; t--) E[t] = E[t + 1] + dE[t + 1];
      var top = E[0] + dE[0];
      function up(t) { return t > 0 ? E[t - 1] : top; }   // la terraza al norte del muro t
      var STAIR = { E: 1, e: 1, T: 1, r: 1 }, N = C * R, th = new Float32Array(N), fx = new Uint8Array(N), info = new Array(N);
      function wallAbove(c, r) { var tw = -1; for (var q = 0; q < TN; q++) if (RF.wrow[q][c] <= r) tw = q; return tw; }
      function nearQ(c, r) { for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) { var rr = G[r + b]; if (rr && rr[c + a] === 'q') return true; } return false; }
      for (r = 0; r < R; r++) for (c = 0; c < C; c++) {
        var i = r * C + c, ch = G[r][c], tw = wallAbove(c, r);
        fx[i] = 1;
        if (ch === 'q' || (ch === 'R' && nearQ(c, r)) || (tw >= 0 && c > RF.wend[tw])) { fx[i] = 0; th[i] = tw >= 0 ? E[tw] : top; continue; }   // la quebrada: libre
        if (tw < 0) { th[i] = top + (ch === 'R' ? 14 * K : 0); continue; }   // la cima (peñascos)
        var w0 = RF.wrow[tw][c], f = Math.max(1, RF.wface[tw][c]);
        if (STAIR[ch] && r <= RF.r1Of(tw, c)) { info[i] = { k: 's', a: up(tw), b: E[tw], y0: w0 * T, y1: (RF.r1Of(tw, c) + 1) * T }; th[i] = (info[i].a + info[i].b) / 2; continue; }
        if (r === w0) { th[i] = up(tw); continue; }                                      // corona
        if (r <= w0 + f) { info[i] = { k: 's', a: up(tw), b: E[tw], y0: (w0 + 1) * T, y1: (w0 + f + 1) * T }; th[i] = (info[i].a + info[i].b) / 2; continue; }   // cara en talud
        th[i] = E[tw];
      }
      return { th: th, fixed: fx, rough: 3 * K,
        corner: function (c, r, k) {
          var q = info[r * C + c]; if (!q) return undefined;
          var y = (r + (k >= 2 ? 1 : 0)) * T;
          return q.a + (q.b - q.a) * clampN((y - q.y0) / Math.max(1, q.y1 - q.y0), 0, 1);
        } };
    },
    /* Barranco: la playa, la pista y el mar abajo (0); el pueblo arriba (la Ermita, Gardel, el parque, las calles: HT); la Bajada de
       Baños sube de la playa a Gardel siguiendo su polilínea (más empinada arriba: pasa ~50 px bajo el Puente de los Suspiros); sus
       muros (M), un poco más altos; la escalera lateral sube de la Bajada al descanso del puente; la roca (A) es libre: laderas y
       el acantilado. Tableros: el Puente de los Suspiros (a la altura del pueblo, de la Ermita al descanso; arriba solo quien
       anda arriba: ent.brUp) y el puente peatonal sobre el Circuito de Playas (con sus escaleras). */
    barranco: function (W) {
      var BJ = W.bajada; if (!BJ || !BJ.dist || !BJ.pts) return null;
      var C = W.COLS, R = W.ROWS, T = W.T, G = W.grid, K = P.reliefK, HT = Math.round(120 * K), N = C * R, c, r;
      function hB(s) { var u = clampN((s - 0.06) / 0.94, 0, 1); return HT * Math.pow(u, 1.35); }
      function hBxy(x, y) { return hB(BJ.dist(x / T, y / T).s); }
      var th = new Float32Array(N), fx = new Uint8Array(N), info = new Array(N), side = [];
      for (r = 0; r < R; r++) for (c = 0; c < C; c++) if (G[r][c] === 'e' && BJ.dist(c + 0.5, r + 0.5).d >= BJ.half) side.push([c, r]);   // la escalera lateral
      var s0 = 1e9, s1 = -1; side.forEach(function (q) { s0 = Math.min(s0, q[1]); s1 = Math.max(s1, q[1]); });
      var jH = hBxy(47.5 * T, 68.5 * T);
      for (r = 0; r < R; r++) for (c = 0; c < C; c++) {
        var i = r * C + c, ch = G[r][c], cx = (c + 0.5) * T, cy = (r + 0.5) * T;
        fx[i] = 1;
        switch (ch) {
          case 'V': th[i] = -10; break;
          case 'o': case 'k': case 'C': case 'K': case 'i': th[i] = 0; break;
          case 'w': th[i] = 7; break;
          case 'j': th[i] = jH; break;
          case 'M': th[i] = hBxy(cx, cy) + 9 * K; break;
          case 'A': fx[i] = 0; th[i] = 0; break;
          case 'b': case 'e':
            if (ch === 'e' && s1 >= 0 && r >= s0 && r <= s1 && BJ.dist(c + 0.5, r + 0.5).d >= BJ.half) info[i] = 'side';
            else info[i] = 'baj';
            th[i] = info[i] === 'side' ? (hBxy(cx, s0 * T) + HT) / 2 : hBxy(cx, cy);
            break;
          default: th[i] = HT;
        }
      }
      var B3 = null; try { B3 = W.bridges3d ? W.bridges3d() : null; } catch (e) { B3 = null; }
      var decks = [];
      if (B3 && B3.suspiros) { var S = B3.suspiros; decks.push({ kind: 'suspiros', B: S, x0: S.x0, y0: S.y0, x1: S.xWalk, y1: S.y1, both: true, z: HT }); }
      if (B3 && B3.peatonal) {
        var F = B3.peatonal, ox = F.x0;
        decks.push({ kind: 'peatonal', B: F, x0: ox + F.sw0, y0: F.y0, x1: ox + F.sx1, y1: F.y1, both: false, z: F.el,
          prof: [[ox + F.sw0, 0], [ox + F.dx0, F.el], [ox + F.dx1, F.el], [ox + F.sx1, hBxy(ox + F.sx1 + 2, (F.y0 + F.y1) / 2)]] });
      }
      return { th: th, fixed: fx, rough: 7 * K, rock: [146, 128, 104], decks: decks,
        corner: function (c, r, k) {
          var q = info[r * C + c]; if (!q) return undefined;
          var x = (c + (k === 1 || k === 2 ? 1 : 0)) * T, y = (r + (k >= 2 ? 1 : 0)) * T;
          if (q === 'side') return hBxy(x, s0 * T) + (HT - hBxy(x, s0 * T)) * clampN((y - s0 * T) / ((s1 + 1 - s0) * T), 0, 1);
          return hBxy(x, y);
        } };
    },
    /* Costa Verde: la quebrada de la Bajada Balta (Q) es una quebrada de verdad (110 px de hondo); el Puente Villena Rey y el
       Puente Mellizo, tableros a la altura del malecón. Debajo de cada puente se pinta la quebrada de al lado (no el puente otra vez).
       Larcomar (W.terr): cuatro terrazas colgadas del acantilado, cada una más abajo que la anterior; la pared de cada nivel (las
       fachadas de las tiendas y la roca) es un talud del piso de arriba al de abajo, con las escaleras; las tiendas van del piso de
       su terraza a la baranda de la de arriba (lotTop). La vista al mar (V, debajo del parapeto) y los locales de adentro (W, i,
       tallados en la vista) bajan al nivel del mar, bajo la Arena: el malecón queda en lo alto del acantilado. */
    costaverde: function (W) {
      var Q = W.quebrada; if (!Q) return null;
      var C = W.COLS, R = W.ROWS, T = W.T, N = C * R, K = P.reliefK, D = Math.round(110 * K), G = W.grid, c, r;
      var th = new Float32Array(N), fx = new Uint8Array(N), info = new Array(N), qc0 = Math.round(Q.x0 / T), qc1 = Math.round(Q.x1 / T) - 1, qr1 = Math.round(Q.y1 / T) - 1;
      var CVT = { '.': 0, '-': 0, j: 0, p: 5 / 3, P: 13 / 3 }, cu = CURB * K;
      for (r = 0; r < R; r++) for (c = 0; c < C; c++) {
        var v0 = CVT[G[r][c]]; fx[r * C + c] = 1;
        th[r * C + c] = (c >= qc0 && c <= qc1 && r <= qr1) ? -D : (v0 === undefined ? 1 : v0) * cu;
      }
      // Larcomar: cada nivel baja lo que mide la pared de sus tiendas (así la tienda llega justo a la baranda de arriba)
      var TR = (W.terr || []).slice().sort(function (a, b) { return a.wall[0] - b.wall[0]; }), zT = [], z = cu, SEA = 0, VR = W.vista ? W.vista.r0 : 1e9;
      TR.forEach(function (t, k) { z -= Math.round((t.wall[1] - t.wall[0] + 1) * T * P.hs); zT[k] = z; });
      if (TR.length) SEA = z - Math.round(40 * K);
      function terrOf(c, r) { for (var k = 0; k < TR.length; k++) { var t = TR[k]; if (c >= t.c0 && c <= t.c1 && r >= t.wall[0] && r <= t.rail) return k; } return -1; }
      function upOf(k) { return k > 0 ? zT[k - 1] : cu; }
      if (TR.length) for (r = VR; r < R; r++) for (c = 0; c < C; c++) {
        var i = r * C + c, k = terrOf(c, r), t = TR[k];
        if (k < 0) { th[i] = SEA; continue; }   // la vista al mar y los locales de adentro
        if (r <= t.wall[1]) { info[i] = { a: upOf(k), b: zT[k], y0: t.wall[0] * T, y1: (t.wall[1] + 1) * T }; th[i] = (upOf(k) + zT[k]) / 2; }   // la pared, en talud
        else th[i] = zT[k];
      }
      // las barandas de vidrio (G): un murito sobre su piso (el parapeto del malecón, P, ya va en CVT)
      for (r = 0; r < R; r++) for (c = 0; c < C; c++) if (G[r][c] === 'G') th[r * C + c] += Math.round(7 * K);
      var BR = (Q.bridges || []).map(function (b) { return { r0: Math.round(b.y0 / T), r1: Math.round(b.y1 / T) - 1, b: b }; });
      function inBr(r) { for (var k = 0; k < BR.length; k++) if (r >= BR[k].r0 && r <= BR[k].r1) return BR[k]; return null; }
      return { th: th, fixed: fx, rough: 0, rock: [158, 140, 110],
        corner: function (c, r, k) {
          var q = info[r * C + c]; if (!q) return undefined;
          var y = (r + (k >= 2 ? 1 : 0)) * T;
          return q.a + (q.b - q.a) * clampN((y - q.y0) / Math.max(1, q.y1 - q.y0), 0, 1);
        },
        lotTop: function (f) {
          if (!f.larco) return undefined;
          for (var k = 0; k < TR.length; k++) if (TR[k].id === f.terr) return upOf(k);
          return undefined;
        },
        decks: BR.map(function (q) { return { kind: 'slab', x0: q.b.x0, y0: q.b.y0, x1: q.b.x1, y1: q.b.y1, both: false, z: 0 }; }),
        uvTile: function (c, r) {
          if (c < qc0 || c > qc1) return null;
          var q = inBr(r); if (!q) return null;
          for (var d = 1; d < 12; d++) { if (q.r1 + d <= qr1 && !inBr(q.r1 + d)) return [c, q.r1 + d]; if (q.r0 - d >= 0 && !inBr(q.r0 - d)) return [c, q.r0 - d]; }
          return null;
        } };
    }
  };
  function buildRelief(W) {
    if (!P.relief) return null;
    var fn = RELIEF[W.id || W.level]; if (!fn) return null;
    var sp = null;
    try { sp = fn(W); } catch (e) { warnOnce('relief', e); return null; }
    if (!sp) return null;
    var C = W.COLS, R = W.ROWS, N = C * R, th = sp.th, fx = sp.fixed, i, k, c, r, it;
    // libres: primero el valor de la fija más cercana (BFS), después una membrana (SOR) tendida entre las fijas
    var free = [], seen = new Uint8Array(N), queue = [];
    for (i = 0; i < N; i++) { if (fx[i]) { seen[i] = 1; queue.push(i); } else free.push(i); }
    if (free.length) {
      for (var qh = 0; qh < queue.length; qh++) {
        var q = queue[qh], qc = q % C, qr = (q / C) | 0, nb = [qc > 0 ? q - 1 : -1, qc < C - 1 ? q + 1 : -1, qr > 0 ? q - C : -1, qr < R - 1 ? q + C : -1];
        for (k = 0; k < 4; k++) { var j = nb[k]; if (j >= 0 && !seen[j]) { seen[j] = 1; th[j] = th[q]; queue.push(j); } }
      }
      for (it = 0; it < 260; it++) for (k = 0; k < free.length; k++) {
        i = free[k]; c = i % C; r = (i / C) | 0;
        var sum = 0, n = 0;
        if (c > 0) { sum += th[i - 1]; n++; } if (c < C - 1) { sum += th[i + 1]; n++; }
        if (r > 0) { sum += th[i - C]; n++; } if (r < R - 1) { sum += th[i + C]; n++; }
        th[i] += 1.85 * (sum / n - th[i]);
      }
      if (sp.rough) for (k = 0; k < free.length; k++) { i = free[k]; th[i] += (rnd(i * 7 + 3) - 0.5) * sp.rough; }
    }
    var cor = new Float32Array(N * 4), mn = 1e9, mx = -1e9;
    for (r = 0; r < R; r++) for (c = 0; c < C; c++) {
      i = r * C + c;
      for (k = 0; k < 4; k++) {
        var v;
        if (fx[i]) { v = sp.corner ? sp.corner(c, r, k) : undefined; if (v === undefined) v = th[i]; }
        else {   // libre: el promedio de los centros que tocan esa esquina (una ladera lisa)
          var ccx = c + (k === 1 || k === 2 ? 1 : 0), ccy = r + (k >= 2 ? 1 : 0), s2 = 0, n2 = 0;
          for (var a = -1; a <= 0; a++) for (var b = -1; b <= 0; b++) { var tc = ccx + a, tr = ccy + b; if (tc >= 0 && tr >= 0 && tc < C && tr < R) { s2 += th[tr * C + tc]; n2++; } }
          v = s2 / n2;
        }
        cor[i * 4 + k] = v; if (v < mn) mn = v; if (v > mx) mx = v;
      }
    }
    var decks = (sp.decks || []).map(function (d) {
      if (d.prof) d.zAt = function (x) {
        var p = d.prof; if (x <= p[0][0]) return p[0][1];
        for (var q = 1; q < p.length; q++) if (x <= p[q][0]) return p[q - 1][1] + (p[q][1] - p[q - 1][1]) * (x - p[q - 1][0]) / Math.max(1e-3, p[q][0] - p[q - 1][0]);
        return p[p.length - 1][1];
      };
      else d.zAt = function () { return d.z; };
      return d;
    });
    return { C: C, R: R, T: W.T, cor: cor, th: th, fixed: fx, decks: decks, rock: sp.rock || null, uvTile: sp.uvTile || null, lotTop: sp.lotTop || null, min: mn, max: mx };
  }
  // altura del suelo en (x, y): la del triángulo del tile (como la malla: no, ne, se | no, se, so)
  function hAt(x, y) {
    if (!RL) return 0;
    var T0 = RL.T, c = clampN(Math.floor(x / T0), 0, RL.C - 1), r = clampN(Math.floor(y / T0), 0, RL.R - 1);
    var fx = clampN(x / T0 - c, 0, 1), fy = clampN(y / T0 - r, 0, 1), o = (r * RL.C + c) * 4, cr = RL.cor;
    var nw = cr[o], ne = cr[o + 1], se = cr[o + 2], sw = cr[o + 3];
    return fx >= fy ? nw + (ne - nw) * fx + (se - ne) * fy : nw + (se - sw) * fx + (sw - nw) * fy;
  }
  function upGuess() { var G = G0(), p = G && G.player; return !!(p && p.brUp); }
  // altura donde se para algo: el suelo, o un tablero si está encima (tableros de dos capas: solo quien anda arriba, ent.brUp)
  function zAt(x, y, ent) {
    if (!RL) return 0;
    var h = hAt(x, y), D = RL.decks;
    for (var i = 0; i < D.length; i++) {
      var d = D[i]; if (x < d.x0 || x > d.x1 || y < d.y0 - 3 || y > d.y1 + 3) continue;
      if (d.both && !(ent ? !!ent.brUp : upGuess())) continue;
      var z = d.zAt(x); if (z > h) h = z;
    }
    return h;
  }
  // lo más bajo del borde del mapa (el plano de afuera va justo debajo del anillo del borde)
  function edgeMin() {
    var m = 1e9, c, r, o;
    for (c = 0; c < RL.C; c++) for (r = 0; r < RL.R; r += RL.R - 1) { o = (r * RL.C + c) * 4; for (var k = 0; k < 4; k++) m = Math.min(m, RL.cor[o + k]); }
    for (r = 0; r < RL.R; r++) for (c = 0; c < RL.C; c += RL.C - 1) { o = (r * RL.C + c) * 4; for (var k2 = 0; k2 < 4; k2++) m = Math.min(m, RL.cor[o + k2]); }
    return m === 1e9 ? 0 : m;
  }
  function entOf(e) { return e.player || e.z || e.dog || e.cat || null; }

  // ---------------- Mundo estático (se arma al cambiar de nivel o de suelo horneado) ----------------
  var gen = 0, built = null, meshG = null, meshS = null, meshT = null, meshX = null, meshD = null, meshI = null, CASAS = [], casaIn = null, gTex = null, sTex = null, BOX = [], rebakedFor = null;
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
    var fh = (h - 6) / floors, V = Array.isArray(windows) ? windows : bays(w, h, seed, floors, 0);
    for (var f = 1; f < floors; f++) { var fy = Math.round(y + 6 + f * fh); g.fillStyle = css(shade(base, 0.8)); g.fillRect(x, fy - 1, w, 1); }
    if (V.zoc) { g.fillStyle = css(V.zoc); g.fillRect(x, y + h - 19, w, 19); g.fillStyle = css(shade(V.zoc, 0.75)); g.fillRect(x, y + h - 20, w, 1); }   // zócalo pintado
    V.forEach(function (v) {
      var X = x + v.x, Y = y + v.y, q; g.fillStyle = css(shade(base, 0.5)); g.fillRect(X - 1, Y - 1, v.w + 2, v.h + 2);
      if (v.k === 'cortina') {   // cortina metálica: listones, óxido abajo, a veces pintarrajeada
        for (q = 0; q < v.h; q++) { g.fillStyle = css(shade(v.c, q % 3 === 0 ? 0.62 : (q % 3 === 1 ? 1.06 : 0.92))); g.fillRect(X, Y + q, v.w, 1); }
        for (q = 0; q < v.w * 0.7; q++) { g.fillStyle = 'rgba(96,52,26,.5)'; g.fillRect(X + hash(q, seed) % v.w, Y + v.h - 1 - hash(seed, q) % 7, 1 + q % 2, 1 + (q >> 1) % 3); }
        if (v.t) { g.lineWidth = 1.6; g.strokeStyle = v.t; g.beginPath(); for (q = 0; q < 9; q++) g.lineTo(X + 4 + q * (v.w - 8) / 8, Y + v.h * (0.55 + 0.26 * Math.sin(q * 2.1 + seed))); g.stroke(); }
        return;
      }
      if (v.k === 'puerta') { g.fillStyle = css(v.c); g.fillRect(X, Y, v.w, v.h); g.fillStyle = css(shade(v.c, 0.68)); g.fillRect(X + 2, Y + 3, v.w - 4, 9); g.fillRect(X + 2, Y + 15, v.w - 4, v.h - 18); g.fillStyle = css(shade(v.c, 1.18)); g.fillRect(X + 2, Y + 3, v.w - 4, 1); g.fillRect(X + 2, Y + 15, v.w - 4, 1); g.fillStyle = '#b9a261'; g.fillRect(X + v.w - 3, Y + 14, 1, 2); return; }
      if (v.k === 'muro') { g.fillStyle = ['#1c2838', '#1e2c3e', '#1a2434', '#202f44', '#1b2738', '#1e2b3a', '#23344a'][v.to]; g.fillRect(X, Y, v.w, v.h); return; }
      var vd = v.k === 'luz' ? '#e8b65a' : (hash(v.x, v.f + seed) % 3 ? '#1d222e' : '#2f3746'); g.fillStyle = vd; g.fillRect(X, Y, v.w, v.h);
      if (v.k === 'tabla') { for (q = 0; q < 3; q++) { g.fillStyle = q % 2 ? '#6b5238' : '#7d6242'; g.fillRect(X, Y + 1 + q * Math.floor(v.h / 3), v.w, Math.max(2, Math.floor(v.h / 3) - 1)); } return; }
      if (v.cu) { g.fillStyle = v.k === 'luz' ? 'rgba(255,240,205,.55)' : 'rgba(186,176,158,.42)'; g.fillRect(X, Y, Math.round(v.w * v.cu), v.h); for (q = 1; q < v.w * v.cu; q += 2) { g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(X + q, Y, 1, v.h); } }   // cortina de tela
      g.fillStyle = css(shade(v.mc, 1)); if (v.w > 11) g.fillRect(X + (v.w >> 1), Y, 1, v.h); if (v.h > 12) g.fillRect(X, Y + Math.round(v.h * 0.32), v.w, 1);   // marco y parteluz
      if (v.rj) { g.fillStyle = '#17181c'; for (q = 1; q < v.w; q += 3) g.fillRect(X + q, Y, 1, v.h); g.fillRect(X, Y + (v.h >> 1), v.w, 1); }   // reja
      g.fillStyle = 'rgba(38,30,24,.30)'; g.fillRect(X, Y + v.h + 2, 1, 5 + v.x % 5); g.fillRect(X + v.w - 1, Y + v.h + 2, 1, 3 + v.x % 7);   // lo que chorrea del alféizar
    });
  }
  // vanos de una pared de w × h px (y hacia abajo): ventanas por piso y, con calle = 1, cortinas metálicas, puertas y rejas en el primero.
  // La usan paintWall (el dibujo) y dress (los marcos, alféizares, toldos y aires en 3D): salen siempre en el mismo sitio
  var TORRES = false;
  function bays(w, h, seed, floors, calle) {
    var out = [], fh = (h - 6) / floors, st = seed % 4, ww = [10, 17, 9, 13][st], wh0 = [15, 13, 19, 15][st], gap = ww + [15, 14, 12, 19][st] + (seed >> 2) % 4, mc = [[196, 192, 182], [54, 56, 62], [112, 78, 50], [150, 152, 156]][(seed >> 3) % 4];
    var CC = [[118, 124, 130], [92, 108, 128], [134, 122, 100], [104, 112, 104], [138, 96, 78]], PC = [[92, 58, 38], [58, 74, 66], [70, 72, 80], [104, 44, 40]], TC = ['rgba(28,30,40,.75)', 'rgba(170,40,44,.7)', 'rgba(40,86,140,.7)'];
    if (TORRES && floors >= 4) {   // muro cortina (San Isidro): vidrio de piso a techo, un paño oscuro o prendido de rato en rato
      var gw = [15, 20, 12][seed % 3], N0 = Math.max(1, Math.round((w - 4) / gw)), gx = (w - 4) / N0, k0, f0;
      for (f0 = 0; f0 < floors; f0++) for (k0 = 0; k0 < N0; k0++) { var hv = hash(k0 * 5 + f0 * 97, seed); out.push({ k: hv % 31 === 0 ? 'luz' : 'muro', x: Math.round(2 + k0 * gx) + 1, y: Math.round(6 + f0 * fh) + 2, w: Math.round(gx) - 1, h: Math.round(fh) - (seed % 2 ? 6 : 3), f: f0, mc: mc, to: hv % 7 }); }
      return out;
    }
    for (var f = 0; f < floors; f++) {
      var y0 = 6 + f * fh, low = f === floors - 1 && calle && fh > 30, wh = Math.min(wh0, Math.round(fh * 0.5)), x, n = Math.max(0, Math.floor((w - 10 + gap - ww) / gap)), x0 = Math.round((w - (n * gap - (gap - ww))) / 2);
      if (low) {
        for (x = 6 + seed % 7; x < w - 14;) {
          var r = hash(x + 5, seed) % 10, vh = Math.min(Math.round(fh) - 7, 37), W2;
          if (r < 5 && x + 30 < w - 6) { W2 = Math.min(w - 6 - x, 30 + hash(seed, x) % 18); out.push({ k: 'cortina', x: x, y: h - vh - 1, w: W2, h: vh, f: f, c: CC[hash(x, seed + 3) % 5], t: hash(seed + 1, x) % 3 === 0 ? TC[hash(x, 9) % 3] : 0, to: hash(x, seed + 8) % 5 < 2 ? 1 + hash(seed, x + 2) % 4 : 0 }); x += W2 + 6 + r; }
          else if (r < 7) { out.push({ k: 'puerta', x: x, y: h - 34, w: 14, h: 33, f: f, c: PC[hash(x, seed) % 4] }); x += 14 + 9 + r; }
          else { if (x + 18 < w - 6) out.push({ k: 'vidrio', x: x, y: h - 31, w: 18, h: 15, f: f, mc: mc, rj: 1, cu: r === 8 ? 0.5 : 0 }); x += 18 + 10; }
        }
        out.zoc = seed % 3 ? [[96, 62, 50], [74, 88, 92], [112, 98, 72], [70, 66, 74]][seed % 4] : null; continue;
      }
      if (wh < 7) continue;
      for (var k = 0; k < n; k++) {
        x = x0 + k * gap; var hh = hash(k * 7 + f * 131, seed); if (hh % 9 === 0) continue;
        out.push({ k: hh % 23 === 1 ? 'luz' : (hh % 11 === 2 ? 'tabla' : 'vidrio'), x: x, y: Math.round(y0 + fh * 0.27), w: ww, h: wh, f: f, mc: mc, rj: f === floors - 1 && (hh >> 4) % 2 ? 1 : 0, cu: (hh >> 6) % 3 === 0 ? 0.35 + ((hh >> 8) % 5) / 9 : 0, ac: (hh >> 5) % 11 === 0, ba: st === 1 && f < floors - 1 && (hh >> 7) % 4 === 0 });
      }
    }
    return out;
  }

  function Mesh() { this.v = []; this.n = 0; this.buf = null; }
  // zb: base de la pared (oclusión de su pie); sin zb, nada (suelo, techos, piezas de azotea)
  Mesh.prototype.quad = function (a, b, c, d, uv, sh, box, zb) {   // a,b,c,d = esquinas [x,y,z] (en orden), uv = [u0,v0,u1,v1] para a→(u0,v0) … c→(u1,v1)
    var V = this.v, U = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]], P4 = [a, b, c, d], idx = [0, 1, 2, 0, 2, 3];
    if (zb === undefined) zb = -1e4;
    for (var k = 0; k < 6; k++) { var q = P4[idx[k]], t = U[idx[k]]; V.push(q[0], q[1], q[2], t[0], t[1], sh, box, zb); }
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
    // el suelo sin las sombras horneadas de los sólidos (render.js lo arma solo con la 3D pedida al hornear): si falta, se rehornea una vez
    if (!Lr.iso && R.rebake && rebakedFor !== ground) { rebakedFor = ground; try { R.rebake(); } catch (e) { warnOnce('rebake', e); } Lr = R.layers(); ground = Lr.ground; high = Lr.high; if (!ground) return false; rebakedFor = ground; }
    gen++; stats.stripMiss = 0;
    texList.forEach(function (t) { gl.deleteTexture(t); }); texList.length = 0;
    T = W.T;
    TORRES = W.id === 'sanisidro';
    RL = buildRelief(W);   // v4: alturas del suelo (null = plano, como antes)
    var HS = P.hs, i, j;
    // textura del suelo: suelo horneado + capa alta (toldos, letreros bandera) recortada a los lotes (los cables sobre la pista no)
    var gc = mk(W.W, W.H), gg = gc.getContext('2d');
    gg.drawImage(Lr.iso || ground, 0, 0);
    if (high) {
      gg.save(); gg.beginPath();
      W.LOTS.forEach(function (f) { if (f.side === 'N' && !f.walk) gg.rect(f.c0 * T, f.r0 * T, (f.c1 - f.c0 + 1) * T, (f.r1 - f.r0 + 1) * T); });
      gg.clip(); gg.drawImage(high, 0, 0); gg.restore();
    }
    var px = null;
    try { px = gg.getImageData(0, 0, W.W, W.H).data; } catch (e) { px = null; }
    MATPX = px;   // agreste.js (vegetación): los colores del suelo; se suelta apenas los lee
    if (gTex) gl.deleteTexture(gTex);
    // mapas más grandes que la textura máxima del aparato (la Costa Verde mide 4800 px; muchos celus llegan a 4096): se achica el suelo
    // para que entre (las uv son relativas: nada más cambia)
    var maxT = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096, gk = Math.min(1, maxT / W.W, maxT / W.H);
    if (gk < 1) { var gs = mk(Math.floor(W.W * gk), Math.floor(W.H * gk)), gsg = gs.getContext('2d'); gsg.imageSmoothingEnabled = true; gsg.drawImage(gc, 0, 0, gs.width, gs.height); gTex = newTex(gs); }
    else gTex = newTex(gc);

    // atlas de paredes procedurales (costados, fondos, relleno). Fila 0: un cuadro de color liso para el plano de abajo.
    // la Gambetta cabe en 2048²; los niveles grandes (muchos lotes, relleno en bordes largos) piden 4096² donde el aparato lo aguanta
    var SA = (W.id === 'gambetta' || maxT < 8192) ? 2048 : 4096, sc = mk(SA, SA), sg = sc.getContext('2d'), sx = 8, sy = 0, rowH = 0;
    sg.fillStyle = '#2b2a30'; sg.fillRect(0, 0, 8, 8);   // el plano de abajo: asfalto oscuro que se pierde en la niebla
    // lugar en el atlas para una pared procedural. Los niveles grandes (San Felipe, Jesús María, Loreto) no caben a 1 texel por px:
    // pasada la mitad del atlas las paredes van a ½ (y a ¼ al final). Son ventanas y revoque: a esa resolución casi no se nota.
    // Si aun así no entra, null (la pared no se pinta: cuenta en stats().stripMiss).
    function strip(w, h) {
      var k = sy > SA * 0.8 ? 0.25 : (sy > SA * 0.5 ? 0.5 : 1);
      w = Math.max(4, Math.min(SA, Math.round(w * k))); h = Math.max(4, Math.min(SA, Math.round(h * k)));
      if (sx + w > SA) { sx = 0; sy += rowH + 2; rowH = 0; }
      if (sy + h > SA) { stats.stripMiss++; return null; }
      var r = { x: sx, y: sy, w: w, h: h, k: k, fw: Math.round(w / k), fh: Math.round(h / k) }; sx += w + 2; rowH = Math.max(rowH, h);
      return r;
    }
    // pared procedural reutilizable: mismo color, pisos y tamaño (en escalones de 16 px de ancho y 8 de alto) → la misma textura
    // (3 variantes por semilla). El relleno y los lotes parecidos comparten; así entran Loreto, San Felipe y el Cerro.
    var WALLC = {};
    function wallUV(w, h, base, seed, floors, calle) {   // → {uv, V: vanos, w, h}
      var wq = Math.max(16, Math.round(w / 16) * 16), hq = Math.max(8, Math.round(h / 8) * 8);
      var key = base.map(function (v) { return v >> 3; }).join(',') + '|' + floors + '|' + wq + 'x' + hq + '|' + (seed % 5) + (calle ? 'c' : '');
      if (WALLC[key] !== undefined) return WALLC[key];
      var r = strip(wq, hq); if (!r) return (WALLC[key] = null);
      var V = bays(wq, hq, seed, floors, calle); wallIn(r, base, seed, floors, V);
      return (WALLC[key] = { uv: uvOf(r), V: V, w: wq, h: hq });
    }
    // pared en su lugar del atlas: a ½ o ¼ se pinta entera en un lienzo aparte y se achica (las ventanas guardan su tamaño)
    var tmpW = null;
    function wallIn(r, base, seed, floors, V) {
      if (r.k >= 1) { paintWall(sg, r.x, r.y, r.w, r.h, base, seed, floors, V); return; }
      if (!tmpW || tmpW.width < r.fw || tmpW.height < r.fh) tmpW = mk(Math.max(r.fw, tmpW ? tmpW.width : 0), Math.max(r.fh, tmpW ? tmpW.height : 0));
      var tg = tmpW.getContext('2d'); tg.clearRect(0, 0, r.fw, r.fh); paintWall(tg, 0, 0, r.fw, r.fh, base, seed, floors, V);
      sg.save(); sg.imageSmoothingEnabled = true; sg.drawImage(tmpW, 0, 0, r.fw, r.fh, r.x, r.y, r.w, r.h); sg.restore();
    }
    function uvOf(r) { return [r.x / SA, r.y / SA, (r.x + r.w) / SA, (r.y + r.h) / SA]; }

    meshG = new Mesh(); meshS = new Mesh(); meshT = new Mesh(); meshX = new Mesh(); meshD = new Mesh(); meshI = new Mesh(); CASAS = []; BOX = [{ fixed: true }];
    var GW = W.W, GH = W.H;
    // plano de abajo (más allá del mapa) y el suelo
    var gamb = W.id === 'gambetta';
    if (gamb) meshS.quad([-3000, -2400, -0.6], [GW + 3000, -2400, -0.6], [GW + 3000, GH + 2400, -0.6], [-3000, GH + 2400, -0.6], [0.5 / SA, 0.5 / SA, 7.5 / SA, 7.5 / SA], 1, 0);
    // los otros niveles: fuera del mapa sigue el borde del suelo estirado (la textura va con CLAMP_TO_EDGE): la calle, el mar, la arena
    // o el parque continúan hasta perderse en la niebla, en vez de un plano oscuro
    else { var zOut = RL ? edgeMin() - 4 : -0.6; meshG.quad([-3000, -2400, zOut], [GW + 3000, -2400, zOut], [GW + 3000, GH + 2400, zOut], [-3000, GH + 2400, zOut], [-3000 / GW, -2400 / GH, (GW + 3000) / GW, (GH + 2400) / GH], 0.92, 0); }
    // el suelo (meshT): un plano, o con relieve la malla de tiles (más abajo, cuando ya están las muestras del atlas)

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
    /* fachadas con relieve de verdad: marco y alféizar de cada ventana, caja y rieles de las cortinas metálicas, toldos, balcones, aires
       acondicionados, bajadas de agua. (ax, ay) → (bx, by) es la pared de izquierda a derecha en su textura; hacia afuera, (nx, ny) */
    var TOL = [[150, 42, 40], [36, 82, 120], [54, 96, 62], [176, 132, 58]], dressN = 0;
    function dress(R, ax, ay, bx, by, zt, zb, rgb, seed, id, side) {   // side: en los costados la textura va al revés, y afuera queda del otro lado
      if (!P.arq || !R || dressN > P.arqMax) return;
      var L = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / L, dy = (by - ay) / L, nx = side ? dy : -dy, ny = side ? -dx : dx, kx = L / R.w, kz = (zt - zb) / R.h, few = P.arq < 2;
      function pt(u, d, z) { return [ax + dx * u * kx + nx * d, ay + dy * u * kx + ny * d, z]; }
      // bloque pegado a la pared: u0..u1 a lo largo (px de textura), z0..z1, sale de d0 a d1
      function blk(u0, u1, z0, z1, d1, c, uv) {
        uv = uv || swatch(c); dressN++;
        meshS.quad([].concat(pt(u0, d1, z1)), pt(u1, d1, z1), pt(u1, d1, z0), pt(u0, d1, z0), uv, 0.9, id);
        meshS.quad(pt(u0, 0, z1), pt(u1, 0, z1), pt(u1, d1, z1), pt(u0, d1, z1), uv, 1.05, id);
        meshS.quad(pt(u0, d1, z0), pt(u1, d1, z0), pt(u1, 0, z0), pt(u0, 0, z0), uv, 0.55, id);
        meshS.quad(pt(u0, 0, z1), pt(u0, d1, z1), pt(u0, d1, z0), pt(u0, 0, z0), uv, 0.75, id);
        meshS.quad(pt(u1, d1, z1), pt(u1, 0, z1), pt(u1, 0, z0), pt(u1, d1, z0), uv, 0.75, id);
      }
      var fr = shade(rgb, 1.10), sl = shade(rgb, 0.92), V = R.V, lastF = -1;
      for (var i = 0; i < V.length; i++) {
        var v = V[i], z1 = zt - v.y * kz, z0 = zt - (v.y + v.h) * kz, h2 = hash(seed + i, 41);
        if (v.k === 'cortina') {
          blk(v.x - 1, v.x + v.w + 1, z1 - 1, z1 + 4.5, 3.4, shade(v.c, 0.72)); if (!few) { blk(v.x - 1.4, v.x, z0, z1, 1.2, shade(v.c, 0.6)); blk(v.x + v.w, v.x + v.w + 1.4, z0, z1, 1.2, shade(v.c, 0.6)); }
          if (v.to) {   // toldo de lona, con su faldón
            var tc = TOL[v.to - 1], u0 = v.x - 3, u1 = v.x + v.w + 3, za = z1 + 8, zc = z1 + 0.5, uvT = swatch(tc), uvB = swatch(shade(tc, 0.72)), N = Math.max(2, Math.round((u1 - u0) / 6));
            for (var q = 0; q < N; q++) { var a = u0 + (u1 - u0) * q / N, b = u0 + (u1 - u0) * (q + 1) / N, uvq = q % 2 ? swatch([204, 196, 180]) : uvT, sg2 = 0.7 * Math.sin((q + 0.5) * 2.2 + seed); meshS.quad(pt(a, 0.2, za), pt(b, 0.2, za), pt(b, 13, zc + sg2), pt(a, 13, zc + sg2), uvq, 1.05, id); meshS.quad(pt(a, 13, zc + sg2), pt(b, 13, zc + sg2), pt(b, 13.3, zc - 3.6 + sg2), pt(a, 13.3, zc - 3.6 + sg2), uvq, 0.85, id); }
            meshS.quad(pt(u0, 0.2, za), pt(u0, 13, zc), pt(u0, 0.2, zc), pt(u0, 0.2, zc), uvB, 0.8, id); meshS.quad(pt(u1, 0.2, za), pt(u1, 13, zc), pt(u1, 0.2, zc), pt(u1, 0.2, zc), uvB, 0.8, id); dressN += 3;
          }
          continue;
        }
        if (v.k === 'puerta') { blk(v.x - 2, v.x + v.w + 2, z1, z1 + 2.2, 2.2, fr); if (!few) { blk(v.x - 2, v.x, z0, z1, 1.3, fr); blk(v.x + v.w, v.x + v.w + 2, z0, z1, 1.3, fr); } blk(v.x - 1, v.x + v.w + 1, z0 - 1, z0 + 1.2, 3, [120, 116, 110]); continue; }
        if (v.k === 'muro' || (TORRES && V.length && V[0].k === 'muro')) { if (v.f === lastF) continue; lastF = v.f; blk(0, R.w, z0 - (seed % 2 ? 5 : 2) * kz, z0, seed % 2 ? 2.6 : 1.2, seed % 2 ? sl : [58, 62, 70]); continue; }   // el canto de cada losa
        blk(v.x - 2, v.x + v.w + 2, z0 - 1.9, z0, 2.3, sl);   // alféizar
        if (!few) { blk(v.x - 1.6, v.x + v.w + 1.6, z1, z1 + 1.7, 1.5, fr); blk(v.x - 1.6, v.x, z0, z1, 1.2, fr); blk(v.x + v.w, v.x + v.w + 1.6, z0, z1, 1.2, fr); }
        if (v.ac && !few) { var u = v.x + 1; blk(u, u + 9, z0 - 10.5, z0 - 3.8, 5.2, [186, 184, 176]); meshS.quad(pt(u + 1, 5.3, z0 - 4.8), pt(u + 6, 5.3, z0 - 4.8), pt(u + 6, 5.3, z0 - 9.6), pt(u + 1, 5.3, z0 - 9.6), swatch([58, 60, 64]), 0.8, id); }
        if (v.ba && !few) {   // balcón con baranda de fierro
          var b0 = v.x - 4, b1 = v.x + v.w + 4, bz = z0 - 6; blk(b0, b1, bz - 2.4, bz, 9.5, sl); var rc = [46, 46, 50];
          meshS.quad(pt(b0, 9.2, bz + 14), pt(b1, 9.2, bz + 14), pt(b1, 9.2, bz + 13), pt(b0, 9.2, bz + 13), swatch(rc), 1, id);
          for (var bq = 0; bq <= 9; bq++) { var bu = b0 + (b1 - b0) * bq / 9; meshS.quad(pt(bu - 0.28, 9.2, bz + 14), pt(bu + 0.28, 9.2, bz + 14), pt(bu + 0.28, 9.2, bz), pt(bu - 0.28, 9.2, bz), swatch(rc), 1, id); }
          [b0, b1].forEach(function (e) { meshS.quad(pt(e, 0, bz + 14), pt(e, 9.2, bz + 14), pt(e, 9.2, bz + 13), pt(e, 0, bz + 13), swatch(rc), 0.8, id); for (var be = 1; be < 4; be++) meshS.quad(pt(e, be * 2.3 - 0.28, bz + 14), pt(e, be * 2.3 + 0.28, bz + 14), pt(e, be * 2.3 + 0.28, bz), pt(e, be * 2.3 - 0.28, bz), swatch(rc), 0.8, id); }); dressN += 5;
        }
      }
      if (!few && R.w > 40) { var tu = seed % 2 ? 2.4 : R.w - 3.6; blk(tu, tu + 1.3, zb, zt - 3, 1.5, [92, 90, 88]); }   // bajada de agua
    }
    // cilindro parado (tanques): paredes con costillas, hombro redondo y tapa
    function cyl(cx, cy, z0, r, h, rgb, id) {
      var N = few2() ? 10 : 18, pr = [[1, 0], [1, 0.12], [0.96, 0.15], [1, 0.18], [1, 0.42], [0.96, 0.45], [1, 0.48], [1, 0.74], [0.90, 0.85], [0.66, 0.93], [0.34, 0.965], [0.34, 1.0], [0.001, 1.0]], uv = swatch(rgb), uv2 = swatch(shade(rgb, 0.8));
      for (var k = 0; k + 1 < pr.length; k++) for (var a = 0; a < N; a++) {
        var t0 = a / N * Math.PI * 2, t1 = (a + 1) / N * Math.PI * 2, r0 = pr[k][0] * r, r1 = pr[k + 1][0] * r, za = z0 + pr[k][1] * h, zc = z0 + pr[k + 1][1] * h;
        meshS.quad([cx + Math.cos(t0) * r1, cy + Math.sin(t0) * r1, zc], [cx + Math.cos(t1) * r1, cy + Math.sin(t1) * r1, zc], [cx + Math.cos(t1) * r0, cy + Math.sin(t1) * r0, za], [cx + Math.cos(t0) * r0, cy + Math.sin(t0) * r0, za], k === 1 || k === 4 ? uv2 : uv, 0.9 + 0.12 * Math.sin(t0), id);
      }
    }
    function few2() { return P.arq < 2; }
    // antena de televisión: mástil y varillas; o el plato de la señal por satélite
    function antena(x, y, z, seed, id) {
      var c = [120, 122, 126], H = 20 + hash(seed, 5) % 14, a = (hash(seed, 6) % 628) / 100, ca = Math.cos(a), sa = Math.sin(a), uv = swatch(c);
      sbox(x - 0.4, y - 0.4, z, x + 0.4, y + 0.4, z + H, c, id);
      function bar(u0, u1, v0, z2, w) { var p = [x + ca * u0 - sa * v0, y + sa * u0 + ca * v0], q = [x + ca * u1 - sa * v0, y + sa * u1 + ca * v0]; meshS.quad([p[0], p[1], z2 + w], [q[0], q[1], z2 + w], [q[0], q[1], z2], [p[0], p[1], z2], uv, 1, id); }
      if (hash(seed, 7) % 3) { for (var k = 0; k < 6; k++) { var l = 7 - k * 0.8, u = -6 + k * 2.4, px2 = x + ca * u, py2 = y + sa * u; meshS.quad([px2 - sa * l, py2 + ca * l, z + H], [px2 + sa * l, py2 - ca * l, z + H], [px2 + sa * l, py2 - ca * l, z + H - 0.5], [px2 - sa * l, py2 + ca * l, z + H - 0.5], uv, 1, id); } bar(-7, 7, 0, z + H - 0.4, 0.6); }
      else { var R0 = 5, uvd = swatch([190, 188, 182]), N = 14; for (var r = 0; r < 3; r++) for (var t = 0; t < N; t++) { var P4 = [[r + 1, t], [r + 1, t + 1], [r, t + 1], [r, t]].map(function (q) { var rr = q[0] / 3 * R0, th = q[1] / N * Math.PI * 2, d = rr * rr * 0.07, u = Math.cos(th) * rr, w = Math.sin(th) * rr; return [x - sa * u + ca * (d + 1 - w * 0.35), y + ca * u + sa * (d + 1 - w * 0.35), z + 9 + w]; }); meshS.quad(P4[0], P4[1], P4[2], P4[3], uvd, 1, id); } }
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
        if (P.arq) cyl(tx + tw / 2, ty + tw / 2, h + 3, tw * 0.56, 15, tc, id);   // redondo, como los de verdad
        else { sbox(tx, ty, h + 3, tx + tw, ty + tw, h + 14, tc, id); sbox(tx + 3, ty + 3, h + 14, tx + tw - 3, ty + tw - 3, h + 15, shade(tc, 1.25), id); }
      }
      if (P.arq && r(41) < 0.5) antena(rx0 + 5 + r(42) * (rx1 - rx0 - 10), ry0 + 5 + r(43) * (d - 10), h, seed, id);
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
    // zb: la base (con relieve, la altura del suelo bajo la caja); h sigue siendo el alto de la caja
    function box(x0, y0, x1, y1, h, top, front, wallCol, seed, floors, id, skip, zb) {
      skip = skip || {}; zb = zb || 0;
      var zt = zb + h;
      if (top) meshG.quad([x0, y0, zt], [x1, y0, zt], [x1, y1, zt], [x0, y1, zt], top, P.topK, id);
      // sur (mira a la cámara)
      if (front) meshG.quad([x0, y1, zt], [x1, y1, zt], [x1, y1, zb], [x0, y1, zb], front, 1, id, zb);
      else { var rs = wallUV(x1 - x0, h / HS, shade(wallCol, 0.9), seed + 7, floors, 1); if (rs) { meshS.quad([x0, y1, zt], [x1, y1, zt], [x1, y1, zb], [x0, y1, zb], rs.uv, P.backK + 0.1, id, zb); dress(rs, x0, y1, x1, y1, zt, zb, wallCol, seed + 7, id); } }
      // costados oeste y este (desde la altura del vecino pegado, si lo hay)
      [['W', x0, y1, x0, y0], ['E', x1, y0, x1, y1]].forEach(function (sd) {
        var z0 = zb + (skip[sd[0]] || 0); if (z0 >= zt - 0.5) return;
        var rw = wallUV(y1 - y0, (zt - z0) / HS, shade(wallCol, 0.92), seed + (sd[0] === 'W' ? 1 : 2), Math.max(1, Math.round(floors * (zt - z0) / h))); if (!rw) return;
        meshS.quad([sd[1], sd[2], zt], [sd[3], sd[4], zt], [sd[3], sd[4], z0], [sd[1], sd[2], z0], rw.uv, P.sideK, id, zb); dress(rw, sd[1], sd[2], sd[3], sd[4], zt, z0, wallCol, seed + (sd[0] === 'W' ? 1 : 2), id, 1);
      });
      // fondo (norte): casi nunca se ve, pero con la cámara girada asoma
      var rb = wallUV(x1 - x0, h / HS, shade(wallCol, 0.85), seed + 3, floors, 1);
      if (rb) { meshS.quad([x1, y0, zt], [x0, y0, zt], [x0, y0, zb], [x1, y0, zb], rb.uv, P.backK, id, zb); dress(rb, x1, y0, x0, y0, zt, zb, wallCol, seed + 3, id); }
    }
    /* ---- relieve: la malla del suelo, las faldas y los tableros (ver buildRelief) ---- */
    var rockUVs = null;
    function rockTex() {   // roca en capas (paredes de quebrada y acantilado): 32×32, se usa por cuartos de 16×16
      if (rockUVs) return rockUVs;
      var base = RL.rock || [140, 124, 100], r = strip(32, 32);
      if (!r) { var u = swatch(base); return (rockUVs = [u, u, u, u]); }
      var y, x;
      for (y = 0; y < 32; y++) { sg.fillStyle = css(shade(base, 0.84 + 0.16 * Math.sin(y * 0.9 + Math.sin(y * 0.37) * 2) + (hash(y, 5) % 9) / 90)); sg.fillRect(r.x, r.y + y, 32, 1); }
      for (x = 0; x < 70; x++) { var hx = hash(x, 31); sg.fillStyle = css(shade(base, hx % 3 ? 0.68 : 1.18)); sg.fillRect(r.x + hx % 32, r.y + (hx >> 6) % 32, 1 + (hx >> 12) % 3, 1); }
      [5, 13, 22, 29].forEach(function (yy, k) { sg.fillStyle = css(shade(base, 0.6)); sg.fillRect(r.x + (k * 7) % 9, r.y + yy, 18 + (k * 5) % 12, 1); });
      var U4 = [];
      for (var q = 0; q < 4; q++) { var qx = r.x + (q % 2) * 16, qy = r.y + (q >> 1) * 16; U4.push([qx / SA, qy / SA, (qx + 16) / SA, (qy + 16) / SA]); }
      return (rockUVs = U4);
    }
    function slopeShade(nw, ne, se, sw) {   // luz de una pendiente: la que mira al sol (noroeste), más clara
      var dzx = ((ne - nw) + (se - sw)) / (2 * T), dzy = ((sw - nw) + (se - ne)) / (2 * T), nl = Math.sqrt(dzx * dzx + dzy * dzy + 1);
      var e = P.sunElev * Math.PI / 180, sl = Math.hypot(P.sunDir[0], P.sunDir[1]) || 1;
      var Lx = -P.sunDir[0] / sl * Math.cos(e), Ly = -P.sunDir[1] / sl * Math.cos(e), Lz = Math.sin(e);
      return clampN(1 + P.slopeK * ((-dzx * Lx - dzy * Ly + Lz) / nl - Lz), 0.74, 1.12);
    }
    function terrain() {
      var C = RL.C, R = RL.R, cr = RL.cor, c, r, c2;
      rockTex();
      function Kc(c, r, k) { return cr[(r * C + c) * 4 + k]; }
      function flatH(c, r) { var o = (r * C + c) * 4, h = cr[o]; return (Math.abs(cr[o + 1] - h) < 0.01 && Math.abs(cr[o + 2] - h) < 0.01 && Math.abs(cr[o + 3] - h) < 0.01) ? h : null; }
      function ovr(c, r) { return RL.uvTile ? RL.uvTile(c, r) : null; }
      // tiles: los planos seguidos de igual altura van juntos en una tira
      for (r = 0; r < R; r++) for (c = 0; c < C;) {
        var h = flatH(c, r), ov = ovr(c, r);
        if (h !== null && !ov) {
          c2 = c;
          while (c2 + 1 < C) { var hn = flatH(c2 + 1, r); if (hn === null || Math.abs(hn - h) > 0.01 || ovr(c2 + 1, r)) break; c2++; }
          meshT.quad([c * T, r * T, h], [(c2 + 1) * T, r * T, h], [(c2 + 1) * T, (r + 1) * T, h], [c * T, (r + 1) * T, h], guv(c * T, r * T, (c2 + 1) * T, (r + 1) * T), 1, 0);
          c = c2 + 1; continue;
        }
        var a = Kc(c, r, 0), b = Kc(c, r, 1), d2 = Kc(c, r, 2), e2 = Kc(c, r, 3);
        var uvs = ov ? guv(ov[0] * T, ov[1] * T, (ov[0] + 1) * T, (ov[1] + 1) * T) : guv(c * T, r * T, (c + 1) * T, (r + 1) * T);
        meshT.quad([c * T, r * T, a], [(c + 1) * T, r * T, b], [(c + 1) * T, (r + 1) * T, d2], [c * T, (r + 1) * T, e2], uvs, slopeShade(a, b, d2, e2), 0);
        c++;
      }
      // faldas: pared vertical en el borde entre dos tiles que no coinciden, del arte del tile alto (en franjas de ~16 px de alto,
      // así el arte no se estira) o de roca en capas si el nivel la pide y la pared es alta
      function skirt(x0, y0, x1, y1, t0, t1, b0, b1, hc, hr, sh) {
        var span = Math.max(t0 - b0, t1 - b1); if (span < 0.3) return;
        var n = Math.max(1, Math.round(span / 16)), zb = Math.min(b0, b1), rk = !!RL.rock && span > 12, M = rk ? meshS : meshG;
        for (var k = 0; k < n; k++) {
          var f0 = k / n, f1 = (k + 1) / n, uv = rk ? rockUVs[hash(hc * 7 + k, hr) % 4] : guv(hc * T, hr * T, (hc + 1) * T, (hr + 1) * T);
          M.quad([x0, y0, t0 - (t0 - b0) * f0], [x1, y1, t1 - (t1 - b1) * f0], [x1, y1, t1 - (t1 - b1) * f1], [x0, y0, t0 - (t0 - b0) * f1], uv, sh, 0, zb);
        }
      }
      for (r = 0; r < R; r++) for (c = 0; c < C; c++) {
        if (c + 1 < C) {
          var ne = Kc(c, r, 1), se = Kc(c, r, 2), nw = Kc(c + 1, r, 0), sw = Kc(c + 1, r, 3);
          if (Math.abs(ne - nw) > 0.3 || Math.abs(se - sw) > 0.3) {
            var aH = ne + se > nw + sw;
            skirt((c + 1) * T, r * T, (c + 1) * T, (r + 1) * T, Math.max(ne, nw), Math.max(se, sw), Math.min(ne, nw), Math.min(se, sw), aH ? c : c + 1, r, aH ? 0.72 : 0.9);
          }
        }
        if (r + 1 < R) {
          var sw2 = Kc(c, r, 3), se2 = Kc(c, r, 2), nw2 = Kc(c, r + 1, 0), ne2 = Kc(c, r + 1, 1);
          if (Math.abs(sw2 - nw2) > 0.3 || Math.abs(se2 - ne2) > 0.3) {
            var aH2 = sw2 + se2 > nw2 + ne2;
            skirt(c * T, (r + 1) * T, (c + 1) * T, (r + 1) * T, Math.max(sw2, nw2), Math.max(se2, ne2), Math.min(sw2, nw2), Math.min(se2, ne2), c, aH2 ? r : r + 1, aH2 ? 1 : 0.6);
          }
        }
      }
      // borde: el suelo del borde sigue hacia afuera a su altura (si no, el mapa flotaría sobre el plano de afuera)
      var RG = 720, GWp = C * T, GHp = R * T;
      for (c = 0; c < C; c++) {
        var x0 = c * T, x1 = (c + 1) * T;
        meshT.quad([x0, -RG, Kc(c, 0, 0)], [x1, -RG, Kc(c, 0, 1)], [x1, 0, Kc(c, 0, 1)], [x0, 0, Kc(c, 0, 0)], guv(x0, -RG, x1, 0), 1, 0);
        meshT.quad([x0, GHp, Kc(c, R - 1, 3)], [x1, GHp, Kc(c, R - 1, 2)], [x1, GHp + RG, Kc(c, R - 1, 2)], [x0, GHp + RG, Kc(c, R - 1, 3)], guv(x0, GHp, x1, GHp + RG), 1, 0);
      }
      for (r = 0; r < R; r++) {
        var y0 = r * T, y1 = (r + 1) * T;
        meshT.quad([-RG, y0, Kc(0, r, 0)], [0, y0, Kc(0, r, 0)], [0, y1, Kc(0, r, 3)], [-RG, y1, Kc(0, r, 3)], guv(-RG, y0, 0, y1), 1, 0);
        meshT.quad([GWp, y0, Kc(C - 1, r, 1)], [GWp + RG, y0, Kc(C - 1, r, 1)], [GWp + RG, y1, Kc(C - 1, r, 2)], [GWp, y1, Kc(C - 1, r, 2)], guv(GWp, y0, GWp + RG, y1), 1, 0);
      }
      [[-RG, -RG, 0, 0, Kc(0, 0, 0)], [GWp, -RG, GWp + RG, 0, Kc(C - 1, 0, 1)], [-RG, GHp, 0, GHp + RG, Kc(0, R - 1, 3)], [GWp, GHp, GWp + RG, GHp + RG, Kc(C - 1, R - 1, 2)]].forEach(function (q) {
        meshT.quad([q[0], q[1], q[4]], [q[2], q[1], q[4]], [q[2], q[3], q[4]], [q[0], q[3], q[4]], guv(q[0], q[1], q[2], q[3]), 1, 0);
      });
    }
    // un pedazo de un lienzo al atlas → su uv
    function put(cv, sx, sy, sw, sh) {
      sw = Math.max(1, Math.round(sw)); sh = Math.max(1, Math.round(sh));
      var r = strip(sw, sh); if (!r) return null;
      sg.save(); sg.imageSmoothingEnabled = r.k < 1; sg.clearRect(r.x, r.y, r.w, r.h); sg.drawImage(cv, Math.round(sx), Math.round(sy), sw, sh, r.x, r.y, r.w, r.h); sg.restore();
      return uvOf(r);
    }
    function topD(a, b, c, d) { meshD.quad(a, b, c, d, [0, 0, 1, 1], 1, 0); }   // la cara de arriba de un tablero, para el manto
    // Puente de los Suspiros: tablero de madera (el arte del 2D), fascia, punta oeste, dos estribos de piedra hasta el fondo de la
    // quebrada y las dos barandas con sus faroles paradas en los bordes (recortes)
    function deckSuspiros(d, id) {
      var B = d.B, z = d.z, top = B.top, dh = B.dh, fas = B.fas, X0 = d.x0, X1 = d.x1, Wd = X1 - X0, Wf = B.x1 - B.x0, y0 = d.y0, y1 = d.y1, RH = 54;
      var uTop = put(B.body, 0, top, Wd, dh), uFas = put(B.body, 0, top + dh, Wd, fas), uN = put(B.body, 0, top + 4 - RH, Wf, RH), uS = put(B.rail, 0, top + dh + 4 - RH, Wf, RH);
      if (uTop) meshS.quad([X0, y0, z], [X1, y0, z], [X1, y1, z], [X0, y1, z], uTop, 1, id);
      topD([X0, y0, z], [X1, y0, z], [X1, y1, z], [X0, y1, z]);
      if (uFas) {
        meshS.quad([X0, y1, z], [X1, y1, z], [X1, y1, z - fas], [X0, y1, z - fas], uFas, 1, id);
        meshS.quad([X1, y0, z], [X0, y0, z], [X0, y0, z - fas], [X1, y0, z - fas], [uFas[2], uFas[1], uFas[0], uFas[3]], 0.6, id);
      }
      meshS.quad([X0, y0, z], [X0, y1, z], [X0, y1, z - fas], [X0, y0, z - fas], swatch([110, 58, 40]), 0.85, id);
      (B.piers || []).forEach(function (px) {
        var hw = (B.pierW || 22) / 2, ya = y0 + 5, yb = y1 - 5, zf = Math.min(hAt(px - hw, ya), hAt(px + hw, ya), hAt(px - hw, yb), hAt(px + hw, yb)) - 2;
        if (z - fas - zf < 3) return;
        sbox(px - hw, ya, zf, px + hw, yb, z - fas - 3, [141, 130, 118], id);
        sbox(px - hw - 2, ya - 2, z - fas - 3, px + hw + 2, yb + 2, z - fas, [168, 156, 138], id);   // cornisa bajo la viga
      });
      if (uN) meshX.quad([B.x0, y0 + 4, z + RH], [B.x1, y0 + 4, z + RH], [B.x1, y0 + 4, z], [B.x0, y0 + 4, z], uN, 0.9, id);
      if (uS) meshX.quad([B.x0, y1 - 1, z + RH], [B.x1, y1 - 1, z + RH], [B.x1, y1 - 1, z], [B.x0, y1 - 1, z], uS, 1, id);
      d.mask = [X0, y0, X1, y1];
      d.zMin = Math.min(hAt((X0 + X1) / 2, y1), hAt(X0 + 8, y1), hAt(X1 - 8, y1)); d.zMax = z + RH;
    }
    // puente peatonal: tablero de concreto sobre la pista, escaleras macizas a los dos lados, dos columnas y barandas que suben
    // por las escaleras (cada tramo del perfil, con su pedazo del arte)
    function deckPeatonal(d, id) {
      var B = d.B, ox = B.x0, y0 = d.y0, y1 = d.y1, top = B.top, dh = B.dh, PF = d.prof, conc = [143, 136, 126], Wt = B.sx1 - B.sw0;
      var uTop = put(B.body, B.sw0, top, Wt, dh), uN = put(B.body, B.sw0, top + 3 - 17, Wt, 17), uS = put(B.rail, B.sw0, top + dh + 2 - 21, Wt, 21);
      function useg(uv, xa, xb) { if (!uv) return null; var fa = (xa - (ox + B.sw0)) / Wt, fb = (xb - (ox + B.sw0)) / Wt; return [uv[0] + (uv[2] - uv[0]) * fa, uv[1], uv[0] + (uv[2] - uv[0]) * fb, uv[3]]; }
      for (var k = 1; k < PF.length; k++) {
        var xa = PF[k - 1][0], xb = PF[k][0], za = PF[k - 1][1], zb2 = PF[k][1], gA = hAt(xa, y1), gB = hAt(xb, y1), ut = useg(uTop, xa, xb);
        if (ut) meshS.quad([xa, y0, za], [xb, y0, zb2], [xb, y1, zb2], [xa, y1, za], ut, 1, id);
        topD([xa, y0, za], [xb, y0, zb2], [xb, y1, zb2], [xa, y1, za]);
        if (k === 2) {   // tablero: la viga
          meshS.quad([xa, y1, za], [xb, y1, zb2], [xb, y1, zb2 - 8], [xa, y1, za - 8], swatch(conc), 0.95, id);
          meshS.quad([xb, y0, zb2], [xa, y0, za], [xa, y0, za - 8], [xb, y0, zb2 - 8], swatch(conc), 0.6, id);
        } else {          // escalera: maciza hasta el suelo
          var cs = swatch(shade(conc, 0.9));
          meshS.quad([xa, y1, za], [xb, y1, zb2], [xb, y1, Math.min(zb2, gB)], [xa, y1, Math.min(za, gA)], cs, 0.95, id, Math.min(gA, gB));
          meshS.quad([xb, y0, zb2], [xa, y0, za], [xa, y0, Math.min(za, gA)], [xb, y0, Math.min(zb2, gB)], cs, 0.6, id);
        }
        var un = useg(uN, xa, xb), us = useg(uS, xa, xb);
        if (un) meshX.quad([xa, y0 + 3, za + 17], [xb, y0 + 3, zb2 + 17], [xb, y0 + 3, zb2], [xa, y0 + 3, za], un, 0.9, id);
        if (us) meshX.quad([xa, y1 - 1, za + 21], [xb, y1 - 1, zb2 + 21], [xb, y1 - 1, zb2], [xa, y1 - 1, za], us, 1, id);
      }
      (B.cols || []).forEach(function (cx) {
        var x = ox + cx, ya = y0 + 12, yb = y1 - 12, zf = Math.min(hAt(x - 5, ya), hAt(x + 5, yb)) - 2;
        sbox(x - 5, ya, zf, x + 5, yb, d.z - 8, [119, 113, 106], id);
      });
      d.mask = [ox + B.dx0, y0, ox + B.dx1, y1];
      d.zMin = Math.min(hAt(ox + B.dx0, y1), hAt(ox + B.dx1, y1)); d.zMax = d.z + 21;
    }
    // losa (los puentes de la Costa Verde): el tablero con el arte horneado del suelo, viga de concreto y dos pilares hasta el fondo
    function deckSlab(d, id) {
      var z = d.z, X0 = d.x0, X1 = d.x1, y0 = d.y0, y1 = d.y1, th2 = 14, conc = [150, 145, 136];
      meshG.quad([X0, y0, z], [X1, y0, z], [X1, y1, z], [X0, y1, z], guv(X0, y0, X1, y1), 1, id);
      topD([X0, y0, z], [X1, y0, z], [X1, y1, z], [X0, y1, z]);
      meshS.quad([X0, y1, z], [X1, y1, z], [X1, y1, z - th2], [X0, y1, z - th2], swatch(conc), 0.95, id);
      meshS.quad([X1, y0, z], [X0, y0, z], [X0, y0, z - th2], [X1, y0, z - th2], swatch(conc), 0.6, id);
      [0.3, 0.7].forEach(function (f) {
        var px = X0 + (X1 - X0) * f, ya = y0 + 6, yb = y1 - 6;
        if (yb - ya < 8) { ya = y0 + 2; yb = y1 - 2; }
        var zf = Math.min(hAt(px - 7, ya), hAt(px + 7, yb)) - 2;
        if (z - th2 - zf > 4) sbox(px - 7, ya, zf, px + 7, yb, z - th2, shade(conc, 0.9), id);
      });
      d.mask = [X0, y0, X1, y1];
      d.zMin = Math.min(hAt((X0 + X1) / 2, y1 + 2), z - th2); d.zMax = z + 2;
    }
    function decksBuild() {
      RL.decks.forEach(function (d) {
        var id = BOX.length < MAXBOX ? BOX.length : 0;
        try { if (d.kind === 'suspiros') deckSuspiros(d, id); else if (d.kind === 'peatonal') deckPeatonal(d, id); else deckSlab(d, id); }
        catch (e) { warnOnce('deck', e); return; }
        if (id) BOX.push({ x0: d.x0, y0: d.y0, x1: d.x1, y1: d.y1, zb: d.zMin, h: Math.max(4, d.zMax - d.zMin), a: 1, deck: true, dk: d });
      });
    }
    // base de un lote: lo más bajo del suelo bajo su huella (con relieve)
    function lotBase(f) {
      if (!RL) return 0;
      var m = 1e9;
      for (var rr = f.r0; rr <= f.r1; rr++) for (var cc = f.c0; cc <= f.c1; cc++) { var o = (rr * RL.C + cc) * 4; for (var k = 0; k < 4; k++) m = Math.min(m, RL.cor[o + k]); }
      return m === 1e9 ? 0 : m;
    }
    // alto de un lote (px de mundo, ya × HS) y su cara (filas de fachada)
    function lotH(f) {
      if (RL && RL.lotTop) { var tt = RL.lotTop(f); if (tt !== undefined) return Math.max(8, tt - lotBase(f)); }   // relieve: hasta la terraza de arriba
      if (f.walk) return 0;
      if (f.side === 'N') return Math.max(2, f.faceEff || f.face || faceOfFloors(f.floors)) * T * HS;
      if (f.arch === 'cerro') return 2 * T * HS;
      return faceOfFloors(f.floors) * T * HS;
    }
    if (RL) { terrain(); decksBuild(); }
    else meshT.quad([0, 0, 0], [GW, 0, 0], [GW, GH, 0], [0, GH, 0], [0, 0, 1, 1], 1, 0);
    var LOTS = W.LOTS;
    for (i = 0; i < LOTS.length; i++) {
      var f = LOTS[i];
      if (f.walk) continue;
      var x0 = f.c0 * T, x1 = (f.c1 + 1) * T, y0 = f.r0 * T, y1 = (f.r1 + 1) * T, h = lotH(f), id = BOX.length < MAXBOX ? BOX.length : 0;   // más de MAXBOX lotes: los que sobran no se desvanecen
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
      var zb = lotBase(f);
      meshS.quad([x0, y0, zb + 0.05], [x1, y0, zb + 0.05], [x1, y1, zb + 0.05], [x0, y1, zb + 0.05], [0.5 / SA, 0.5 / SA, 7.5 / SA, 7.5 / SA], 1, 0);   // piso oscuro: el arte del lote no se repite en el suelo al desvanecer
      if (f.paso) {   // un portón que se cruza de verdad (la peña de Barranco): dos cuerpos y el dintel
        var pa = f.paso.c0 * T, pb = (f.paso.c1 + 1) * T, ph = f.paso.h * HS, sd0 = hash(i, 77) % 1000, hk = ph / h, fl0 = Math.max(1, f.floors);
        var fu = function (a, b, k0, k1) { var yA = y1 - face * T, H0 = face * T; return guv(a, yA + H0 * k0, b, yA + H0 * k1); }, tu = function (a, b) { return guv(a, y0, b, Math.max(y0 + 3, y1 - face * T)); };
        box(x0, y0, pa, y1, h, tu(x0, pa), fu(x0, pa, 0, 1), col, sd0, fl0, id, { W: skip.W }, zb);
        box(pb, y0, x1, y1, h, tu(pb, x1), fu(pb, x1, 0, 1), col, sd0 + 3, fl0, id, { E: skip.E }, zb);
        box(pa, y0, pb, y1, h - ph, tu(pa, pb), fu(pa, pb, 0, 1 - hk), col, sd0 + 5, 1, id, { W: h, E: h }, zb + ph);
        meshS.quad([pa, y0, zb + ph], [pb, y0, zb + ph], [pb, y1, zb + ph], [pa, y1, zb + ph], swatch(shade(col, 0.5)), 0.6, id);
      } else
      box(x0, y0, x1, y1, h, top, front, col, hash(i, 77) % 1000, f.side === 'N' ? Math.max(1, f.floors) : Math.max(1, f.floors), id, skip, zb);
      if (P.rim && f.arch !== 'cerro' && h > 30) rim(x0, y0, x1, y1, zb + h, col, id);
      if (P.clutter && f.arch !== 'cerro' && h > 30) clutter(x0 + 3, y0 + 3, x1 - 3, y1 - 3, zb + h, col, hash(i, 91) % 1000, id);
      if (id) BOX.push({ x0: x0, y0: y0, x1: x1, y1: y1, zb: zb, h: h, a: 1, lot: f.id, side: f.side, rows: rows });
    }

    /* ---- edificios que se entran (W.casas: iglesia, taberna, mercados, lobby, peña): paredes con grosor, techo y la puerta ABIERTA donde la
       grilla se camina. Antes el techo con la fachada era una tarjeta de 128 px que giraba con la cámara: aparecía, se iba y volvía en otro
       sitio. Ahora es geometría fija en meshI. Cada cuerpo es una caja de BOX (techo + 4 muros + tabiques) para abrirse por partes:
       ver la regla `casa` en frameIn. Ficha: { id, c0, r0, c1, r1, arte() → lienzo {extra, facadeH}, puerta (alto en px de arte), alto (px de
       arte, sin fachada), techo: 'NS'|'EO'|'plano', muro, dentro: [r,g,b], tabiques: 'I', torres, cruz, letrero } */
    function casasBuild() {
      (W.casas || []).forEach(function (B, n) {
        if (BOX.length + 6 >= MAXBOX) return;
        var art = null; try { art = B.arte ? B.arte() : null; } catch (e) { warnOnce('casa', e); return; }
        var x0 = B.c0 * T, y0 = B.r0 * T, x1 = (B.c1 + 1) * T, y1 = (B.r1 + 1) * T, w = x1 - x0, d = y1 - y0, zb = RL ? hAt((x0 + x1) / 2, y1 - 2) : 0, F = (art && art.facadeH) || 0;
        var Hc = (B.interior || B.alto || F || 60) * HS, H = Math.max(Hc, (F || B.alto || 60) * HS), dh = Math.min(Hc - 4, (B.puerta || 40) * HS), muro = B.muro || [222, 212, 190], den = B.dentro || [206, 196, 172], seed = 311 + n * 53;
        var uF = F ? put(art, 0, art.height - F, w, F) : null, uR = null, uP = null, g = { casa: B.id, x0: x0, y0: y0, x1: x1, y1: y1, zb: zb, h: H };
        if (art) { var ry = B.roofY || 0, rh = B.roofH || (F ? art.height - F - (art.extra || 0) : art.height); ry = ry || (F ? (art.extra || 0) : 0); uR = put(art, 0, ry, w, Math.max(4, rh)); }
        var pr = strip(96, 48);   // revoque de adentro
        if (pr) { paintWall(sg, pr.x, pr.y, pr.w, pr.h, den, seed, 0, false); uP = uvOf(pr); } else uP = swatch(den);
        function nb(o) { var id = BOX.length; o.a = 1; o.casa = g; BOX.push(o); return id; }
        var idR = nb({ x0: x0, y0: y0, x1: x1, y1: y1, zb: zb + Hc, h: H - Hc + 30, techo: true });
        function cut(u, a, b, k0, k1) { return [u[0] + (u[2] - u[0]) * a, u[1] + (u[3] - u[1]) * k0, u[0] + (u[2] - u[0]) * b, u[1] + (u[3] - u[1]) * k1]; }
        function solid(c, r) { try { return !!W.isSolidTile(c, r); } catch (e) { return true; } }
        // un muro: A → B (visto de afuera, de izquierda a derecha), (nx, ny) hacia adentro; celda(k) = tile k del muro
        function pared(ax, ay, bx, by, nx, ny, N, celda, uv, sh, box4) {
          var id = nb(box4), dx = (bx - ax) / N, dy = (by - ay) / N, ix = nx * T, iy = ny * T, k = 0, in0 = swatch(shade(den, 0.72));
          function P(k, z, i) { return [ax + dx * k + (i ? ix : 0), ay + dy * k + (i ? iy : 0), zb + z]; }
          function pano(a, b, z0, z1, idq) {   // un tramo: cara de afuera y de adentro
            meshI.quad(P(a, z1), P(b, z1), P(b, z0), P(a, z0), cut(uv, a / N, b / N, 1 - z1 / H, 1 - z0 / H), sh, idq, z0 < 1 ? zb : undefined);
            for (var q = a; q < b; q += 6) { var e = Math.min(b, q + 6); meshI.quad(P(e, z1, 1), P(q, z1, 1), P(q, z0, 1), P(e, z0, 1), cut(uP, 0, (e - q) / 6, 1 - Math.min(1, z1 / 64), 1 - Math.min(1, z0 / 64)), 0.9, idq, z0 < 1 ? zb : undefined); }
          }
          while (k < N) {
            var s = solid.apply(null, celda(k)), e = k; while (e < N && solid.apply(null, celda(e)) === s) e++;
            if (s) pano(k, e, 0, Hc, id);
            else {
              pano(k, e, dh, Hc, id);
              meshI.quad(P(k, dh), P(e, dh), P(e, dh, 1), P(k, dh, 1), in0, 0.6, id);                     // bajo el dintel
              meshI.quad(P(k, dh), P(k, dh, 1), P(k, 0, 1), P(k, 0), in0, 0.85, id); meshI.quad(P(e, dh, 1), P(e, dh), P(e, 0), P(e, 0, 1), in0, 0.75, id);   // jambas
            }
            k = e;
          }
          if (H > Hc + 1) meshI.quad(P(0, H), P(N, H), P(N, Hc), P(0, Hc), cut(uv, 0, 1, 0, 1 - Hc / H), sh, idR);   // lo de arriba (la torre)
        }
        function lado(len, sd) { if (B.torre && uF) return uF; var r = wallUV(len, H / HS, shade(muro, 0.94), seed + sd, Math.max(1, B.pisos || 1)); return r ? r.uv : swatch(muro); }
        var nc = B.c1 - B.c0 + 1, nr = B.r1 - B.r0 + 1, M4 = T;
        pared(x0, y1, x1, y1, 0, -1, nc, function (k) { return [B.c0 + k, B.r1]; }, uF || lado(w, 7), 1, { x0: x0, y0: y1 - M4, x1: x1, y1: y1, zb: zb, h: Hc, muro: [0, 1] });
        pared(x1, y0, x0, y0, 0, 1, nc, function (k) { return [B.c1 - k, B.r0]; }, lado(w, 3), P.backK, { x0: x0, y0: y0, x1: x1, y1: y0 + M4, zb: zb, h: Hc, muro: [0, -1] });
        pared(x0, y0, x0, y1, 1, 0, nr, function (k) { return [B.c0, B.r0 + k]; }, lado(d, 1), P.sideK, { x0: x0, y0: y0, x1: x0 + M4, y1: y1, zb: zb, h: Hc, muro: [-1, 0] });
        pared(x1, y1, x1, y0, -1, 0, nr, function (k) { return [B.c1, B.r1 - k]; }, lado(d, 2), P.sideK, { x0: x1 - M4, y0: y0, x1: x1, y1: y1, zb: zb, h: Hc, muro: [1, 0] });
        function ibox(a, b, za, c, e, ze, rgb, id) {   // como sbox, en la malla de las casas
          var uv = swatch(rgb);
          meshI.quad([a, b, ze], [c, b, ze], [c, e, ze], [a, e, ze], uv, 1.06, id); meshI.quad([a, e, ze], [c, e, ze], [c, e, za], [a, e, za], uv, 0.9, id); meshI.quad([c, b, ze], [a, b, ze], [a, b, za], [c, b, za], uv, 0.95, id);
          meshI.quad([a, b, ze], [a, e, ze], [a, e, za], [a, b, za], uv, 0.92, id); meshI.quad([c, e, ze], [c, b, ze], [c, b, za], [c, e, za], uv, 0.75, id);
        }
        // techo
        var zt = zb + H, o = 5, uMad = swatch([104, 74, 50]), rs = Math.min(46, (B.techo === 'EO' ? d : w) * 0.16);
        if (!uR) uR = swatch([120, 70, 50]);
        if (B.techo === 'NS') {   // a dos aguas, la cumbrera de norte a sur (la iglesia)
          var cx = (x0 + x1) / 2, sl = rs / (w / 2);
          meshI.quad([x0 - o, y0 - o, zt - o * sl], [cx, y0 - o, zt + rs], [cx, y1 - 2, zt + rs], [x0 - o, y1 - 2, zt - o * sl], cut(uR, 0, 0.5, 0, 1), 1.02, idR);
          meshI.quad([cx, y0 - o, zt + rs], [x1 + o, y0 - o, zt - o * sl], [x1 + o, y1 - 2, zt - o * sl], [cx, y1 - 2, zt + rs], cut(uR, 0.5, 1, 0, 1), 0.9, idR);
          [[y1, 1], [y0, 0.8]].forEach(function (q) { meshI.quad([x0, q[0], zt], [cx, q[0], zt + rs + 3], [x1, q[0], zt], [x1, q[0], zt], swatch(muro), q[1], idR); });
          for (var vg = y0 + 40; vg < y1 - 20; vg += 56) ibox(x0 + 8, vg, zt - 5, x1 - 8, vg + 5, zt, [92, 64, 42], idR);   // tirantes de madera
        } else if (B.techo === 'EO') {
          var cy = (y0 + y1) / 2, s2 = rs / (d / 2);
          meshI.quad([x0 - o, cy, zt + rs], [x1 + o, cy, zt + rs], [x1 + o, y1 + o, zt - o * s2], [x0 - o, y1 + o, zt - o * s2], cut(uR, 0, 1, 0.5, 1), 1.02, idR);
          meshI.quad([x0 - o, y0 - o, zt - o * s2], [x1 + o, y0 - o, zt - o * s2], [x1 + o, cy, zt + rs], [x0 - o, cy, zt + rs], cut(uR, 0, 1, 0, 0.5), 0.92, idR);
          [[x0, 0.9], [x1, 0.75]].forEach(function (q) { meshI.quad([q[0], y0, zt], [q[0], cy, zt + rs], [q[0], y1, zt], [q[0], y1, zt], swatch(muro), q[1], idR); });
          for (var vq = x0 + 48; vq < x1 - 30; vq += 64) ibox(vq, y0 + 8, zt - 5, vq + 5, y1 - 8, zt, [92, 64, 42], idR);
        } else {
          meshI.quad([x0, y0, zt], [x1, y0, zt], [x1, y1, zt], [x0, y1, zt], uR, P.topK, idR);
          meshI.quad([x0 + T, y0 + T, zb + Hc - 1], [x1 - T, y0 + T, zb + Hc - 1], [x1 - T, y1 - T, zb + Hc - 1], [x0 + T, y1 - T, zb + Hc - 1], B.cielo ? swatch(B.cielo) : uMad, 0.9, idR);
          [[x0 - 1, y0 - 1, x1 + 1, y0 + 3], [x0 - 1, y1 - 3, x1 + 1, y1 + 1], [x0 - 1, y0, x0 + 3, y1], [x1 - 3, y0, x1 + 1, y1]].forEach(function (q) { ibox(q[0], q[1], zt - 2, q[2], q[3], zt + 5, shade(muro, 0.9), idR); });
        }
        (B.torres || []).forEach(function (q) {   // torres de la fachada: q = [x, ancho, alto de más] en px del arte
          var a = x0 + q[0], b = a + q[1], yb = y1 - q[1], ze = zt + q[2] * HS, uT = put(art, q[0], art.height - F - q[2], q[1], q[2]), N = 8;
          if (!uT) return;
          meshI.quad([a, y1 + 0.3, ze], [b, y1 + 0.3, ze], [b, y1 + 0.3, zt], [a, y1 + 0.3, zt], uT, 1, idR); meshI.quad([b, yb, ze], [a, yb, ze], [a, yb, zt - 4], [b, yb, zt - 4], uT, 0.9, idR);
          meshI.quad([a, yb, ze], [a, y1, ze], [a, y1, zt - 4], [a, yb, zt - 4], uT, 0.9, idR); meshI.quad([b, y1, ze], [b, yb, ze], [b, yb, zt - 4], [b, y1, zt - 4], uT, 0.78, idR);
          meshI.quad([a, yb, ze], [b, yb, ze], [b, y1, ze], [a, y1, ze], swatch(muro), 1, idR); ibox(a - 1.5, yb - 1.5, ze - 2, b + 1.5, y1 + 1.5, ze + 1.5, shade(muro, 0.94), idR);
          for (var v = 0; v < 4; v++) for (var u = 0; u < N * 2; u++) {   // cupulín
            var t0 = u / (N * 2) * 6.2832, t1 = (u + 1) / (N * 2) * 6.2832, e0 = v / 4 * 1.5708, e1 = (v + 1) / 4 * 1.5708, R0 = q[1] * 0.42, mx = (a + b) / 2, my = (yb + y1) / 2;
            var pt = function (t, e) { return [mx + Math.cos(t) * Math.cos(e) * R0, my + Math.sin(t) * Math.cos(e) * R0, ze + 1 + Math.sin(e) * R0 * 0.95]; };
            meshI.quad(pt(t0, e1), pt(t1, e1), pt(t1, e0), pt(t0, e0), swatch(shade(muro, 0.96)), 0.92 + 0.1 * Math.cos(t0 + 2), idR);
          }
          cruz((a + b) / 2, (yb + y1) / 2, ze + q[1] * 0.4, 0.6);
        });
        function cruz(x, y, z, k) { ibox(x - 1.2 * k, y - 1.2 * k, z, x + 1.2 * k, y + 1.2 * k, z + 22 * k, [236, 232, 218], idR); ibox(x - 7 * k, y - 1.2 * k, z + 13 * k, x + 7 * k, y + 1.2 * k, z + 15.5 * k, [236, 232, 218], idR); }
        if (B.cruz) cruz((x0 + x1) / 2, y1 - 3, zt + rs + 2, 1.1);
        if (B.letrero && art && F) {   // letrero parado en el borde del techo: [x, y sobre la fachada, ancho, alto]
          var L = B.letrero(art, w, F), uL = L && put(art, L[0], art.height - F - L[1], L[2], L[3]), zl = zt + (L ? L[1] - L[3] : 0) * HS + 3, zl2 = zl + (L ? L[3] : 0) * HS;
          if (uL) { ibox(x0 + L[0], y1 - 2.5, zl, x0 + L[0] + L[2], y1 + 1.4, zl2, [92, 78, 62], idR); meshI.quad([x0 + L[0], y1 + 1.6, zl2], [x0 + L[0] + L[2], y1 + 1.6, zl2], [x0 + L[0] + L[2], y1 + 1.6, zl], [x0 + L[0], y1 + 1.6, zl], uL, 1.05, idR);
            [0.08, 0.92].forEach(function (k) { var lx = x0 + L[0] + L[2] * k; ibox(lx - 1, y1 - 2, zt - 8, lx + 1, y1, zl, [84, 72, 60], idR); }); }
        }
        // tabiques de adentro: tiras de la letra B.tabiques en la grilla
        if (B.tabiques) {
          var hecho = {}, uT2 = swatch(shade(den, 0.95)), hT = Hc - 1;
          var es = function (c, r) { return c > B.c0 && c < B.c1 && r > B.r0 && r < B.r1 && B.tabiques.indexOf(W.grid[r][c]) >= 0 && !hecho[c + ',' + r]; };
          for (var r = B.r0 + 1; r < B.r1; r++) for (var c = B.c0 + 1; c < B.c1; c++) {
            if (!es(c, r) || BOX.length + 2 >= MAXBOX) continue;
            var c2 = c, r2 = r; while (es(c2 + 1, r)) c2++; if (c2 === c) while (es(c, r2 + 1)) r2++;
            for (var rr = r; rr <= r2; rr++) for (var cc = c; cc <= c2; cc++) hecho[cc + ',' + rr] = 1;
            var bx = { x0: c * T, y0: r * T, x1: (c2 + 1) * T, y1: (r2 + 1) * T, zb: zb, h: hT, tabique: true }, it = nb(bx), zT = zb + hT, hz = c2 > c, m0 = 5;
            var X0 = bx.x0 + (hz ? 0 : m0), X1 = bx.x1 - (hz ? 0 : m0), Y0 = bx.y0 + (hz ? m0 : 0), Y1 = bx.y1 - (hz ? m0 : 0);
            var kL = Math.min(1, Math.max(X1 - X0, Y1 - Y0) / 96), uq = cut(uP, 0, kL, 1 - Math.min(1, hT / 64), 1);
            meshI.quad([X0, Y1, zT], [X1, Y1, zT], [X1, Y1, zb], [X0, Y1, zb], uq, 0.95, it, zb); meshI.quad([X1, Y0, zT], [X0, Y0, zT], [X0, Y0, zb], [X1, Y0, zb], uq, 0.9, it, zb);
            meshI.quad([X0, Y0, zT], [X0, Y1, zT], [X0, Y1, zb], [X0, Y0, zb], uq, 0.92, it, zb); meshI.quad([X1, Y1, zT], [X1, Y0, zT], [X1, Y0, zb], [X1, Y1, zb], uq, 0.8, it, zb);
            meshI.quad([X0, Y0, zT], [X1, Y0, zT], [X1, Y1, zT], [X0, Y1, zT], uT2, 1, it);
          }
        }
        CASAS.push(g);
      });
    }
    casasBuild();
    // relleno: la ciudad sigue detrás del mapa (norte, oeste y este)
    var PAL = [[118, 104, 92], [136, 120, 98], [104, 108, 112], [142, 114, 96], [96, 92, 98], [124, 118, 106], [150, 128, 104]];
    function filler(xa, xb, ya, yb, hMin, hMax, seed) {
      var x = xa, k = 0;
      while (x < xb && k < 80) {
        var w = 48 + Math.round(rnd(seed + k) * 90), d = 60 + Math.round(rnd(seed + k + 50) * (yb - ya - 60));
        var hh = (hMin + rnd(seed + k + 99) * (hMax - hMin)) * HS, c = PAL[hash(seed, k) % PAL.length];
        var y1b = yb - Math.round(rnd(seed + k + 7) * 10), y0b = y1b - d, rt = strip(w, d);
        var zf = RL ? Math.min(hAt(x, y0b), hAt(x + w, y0b), hAt(x, y1b), hAt(x + w, y1b), hAt(x + w / 2, (y0b + y1b) / 2)) - 2 : 0;   // con relieve: sobre el suelo del borde
        if (rt) {
          sg.fillStyle = css(shade(c, 0.62)); sg.fillRect(rt.x, rt.y, rt.w, rt.h);
          sg.fillStyle = css(shade(c, 0.78)); sg.fillRect(rt.x, rt.y, rt.w, 2); sg.fillRect(rt.x, rt.y, 2, rt.h);
          for (var q = 0; q < 3; q++) { sg.fillStyle = css(shade(c, 0.5)); sg.fillRect(rt.x + 6 + hash(k, q) % Math.max(1, rt.w - 18), rt.y + 6 + hash(q, k) % Math.max(1, rt.h - 18), 10, 8); }
          meshS.quad([x, y0b, zf + hh], [x + w, y0b, zf + hh], [x + w, y1b, zf + hh], [x, y1b, zf + hh], uvOf(rt), 0.9, 0);
        }
        box(x, y0b, x + w, y1b, hh, null, null, c, seed * 31 + k, Math.max(1, Math.round(hh / HS / 38)), 0, null, zf);
        if (P.rim) rim(x, y0b, x + w, y1b, zf + hh, c, 0);
        if (P.clutter && k % 2 === 0) clutter(x + 3, y0b + 3, x + w - 3, y1b - 3, zf + hh, c, seed * 7 + k, 0);
        x += w; k++;
      }
    }
    if (gamb) {
      filler(-420, GW + 420, -300, -2, 90, 230, 11);
      filler(-420, 0, 0, 11 * T, 60, 140, 23);
      filler(-420, 0, 39 * T, GH + 200, 50, 120, 37);
      filler(GW, GW + 420, 0, 11 * T, 60, 140, 51);
      filler(GW, GW + 420, 14 * T, GH + 200, 70, 150, 67);
    } else edgeFill();
    // Los otros niveles: relleno solo donde el borde del mapa es macizo (lotes, muros); donde sale una calle, una playa o el mar, queda
    // abierto (el suelo estirado sigue). El borde sur (del lado de la cámara) no lleva: taparía la vista.
    function edgeFill() {
      var COLS = W.COLS, ROWS = W.ROWS, R0 = 7, seed = 101;
      function wet(c, r) {   // agua (mar, laguna): azul en el suelo horneado
        if (!px) return false;
        var x = Math.min(GW - 1, c * T + 8), y = Math.min(GH - 1, r * T + 8), o = (y * GW + x) * 4, rr = px[o], g = px[o + 1], b = px[o + 2];
        return (b > rr + 22 && b >= g - 6) || (b > rr + 15 && g > rr + 20 && b > g - 14);   // azul o verde azulado (el mar de la Costa Verde)
      }
      function solid(c, r) { try { return !!W.isSolidTile(c, r) && !wet(c, r) && !(RL && RL.th[r * COLS + c] < -20); } catch (e) { return false; } }   // una quebrada (relieve) sigue abierta
      function runs(n, at) {   // tramos macizos de ≥ 2 celdas a lo largo de un borde (huecos de 1 celda se ignoran)
        var out = [], a = -1, gap = 0;
        for (var k = 0; k <= n; k++) {
          var on = k < n && at(k);
          if (on) { if (a < 0) a = k; gap = 0; }
          else if (a >= 0) { gap++; if (gap > 1 || k === n) { var b = k - gap; if (b - a + 1 >= 2) out.push([a, b]); a = -1; gap = 0; } }
        }
        return out;
      }
      // norte: de oeste a este, más allá de la fila 0
      runs(COLS, function (c) { return solid(c, 0); }).forEach(function (q, k) {
        filler(q[0] === 0 ? -420 : q[0] * T, q[1] === COLS - 1 ? GW + 420 : (q[1] + 1) * T, -300, -2, 90, 230, seed + k * 17);
      });
      // oeste y este: por tramos de ~R0 filas (si no, salen bloques de un mapa entero de hondo)
      [[-420, 0, 0], [GW, GW + 420, COLS - 1]].forEach(function (E, s) {
        runs(ROWS, function (r) { return solid(E[2], r); }).forEach(function (q, k) {
          for (var r = q[0]; r <= q[1]; r += R0) {
            var rb = Math.min(q[1], r + R0 - 1);
            filler(E[0], E[1], (r === 0 ? -300 : r * T), (rb === ROWS - 1 ? GH : (rb + 1) * T), 60, 150, seed + 300 * (s + 1) + k * 31 + r);
          }
        });
      });
    }
    if (sTex) gl.deleteTexture(sTex);
    sTex = newTex(sc);
    meshG.upload(); meshS.upload(); meshT.upload(); meshX.upload(); meshD.upload(); meshI.upload();
    built = { W: W, ground: ground };
    try { if (ACH.agreste && ACH.agreste.world) ACH.agreste.world({ W: W, px: MATPX, hAt: hAt, relief: !!RL, lotH: lotH, lotBase: lotBase, T: T, gen: gen }); } catch (eAg) { warnOnce('agreste.world', eAg); }
    MATPX = null;
    return true;
  }

  // ---------------- Cámara ----------------
  var C = { tx: 0, ty: 0, tz: 0, yaw: P.yaw, yawU: P.yaw, elev: P.elev, fov: P.fov, vw: P.viewW, zoom: P.zoom, eye: [0, 0, 0], f: [0, 0, 0], r: [1, 0, 0], u: [0, 0, 1], mvp: new Float32Array(16),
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
    if (!want() && !G.lookAt && ACH.world && ACH.world.W) {   // 2D: como siempre, la cámara no se sale del mapa por los lados
      var hw2 = Math.min(ACH.world.W / 2, C.vw * C.zoom / 2); tx = Math.max(hw2, Math.min(ACH.world.W - hw2, tx));
    }
    // relieve: la cámara mira a la altura de Alexander (o de lo que mira la escena), suavizado
    var tz = RL ? (G.lookAt ? zAt(G.lookAt.x, G.lookAt.y) : zAt(p.x, p.y, p)) : 0;
    if (!C.init || Math.abs(tx - C.tx) + Math.abs(ty - C.ty) > 360) { C.tx = tx; C.ty = ty; C.tz = tz; C.init = true; }   // (un cuadro sin paso de juego ya no la clava: eso daba los tirones)
    else { var k = 1 - Math.exp(-P.camSmooth * dt); C.tx += (tx - C.tx) * k; C.ty += (ty - C.ty) * k; C.tz += (tz - C.tz) * (1 - Math.exp(-P.camZSmooth * dt)); }
    C.shX = G.shakeX || 0; C.shY = G.shakeY || 0;
    // qué cámara toca; de 2D a 3D pasa girando, no de golpe
    var top = !want(), rq = RO ? (top ? P.real2 : P.real3) : null, tgt = [top ? 0 : C.yawU, rq ? rq.elev : P.elev, rq ? rq.fov : P.fov, rq ? rq.w : P.viewW], kv = C.snap || dt <= 0 ? 1 : 1 - Math.exp(-(top || C.swing > 0 ? 6 : 30) * dt);
    if (C.top !== top) { C.top = top; C.swing = 0.9; } C.swing = Math.max(0, (C.swing || 0) - dt); C.snap = false;
    C.yaw += (tgt[0] - C.yaw) * kv; C.elev += (tgt[1] - C.elev) * kv; C.fov += (tgt[2] - C.fov) * kv; C.vw += (tgt[3] - C.vw) * kv;
    C.lw = V.w; C.lh = V.h; C.aspect = V.w / V.h;
    var e = C.elev * Math.PI / 180, yw = C.yaw * Math.PI / 180, fov = C.fov * Math.PI / 180;
    C.th = Math.tan(fov / 2);
    var visH = C.vw * C.zoom / C.aspect;
    C.dist = visH / (2 * C.th);
    var bx = -Math.sin(yw), by = Math.cos(yw);   // hacia la cámara, en el suelo
    var cx = C.tx + C.shX, cy = C.ty + C.shY;
    C.eye = [cx + bx * Math.cos(e) * C.dist, cy + by * Math.cos(e) * C.dist, C.tz + Math.sin(e) * C.dist];
    var f = [cx - C.eye[0], cy - C.eye[1], C.tz - C.eye[2]], fl = Math.hypot(f[0], f[1], f[2]); f = [f[0] / fl, f[1] / fl, f[2] / fl];
    var r = [-f[1], f[0], 0], rl = Math.hypot(r[0], r[1]); r = [r[0] / rl, r[1] / rl, 0];
    var u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];   // f × r → sube
    if (u[2] < 0) u = [-u[0], -u[1], -u[2]];
    C.f = f; C.r = r; C.u = u;
    // mundo → clip (perspectiva). Columnas para WebGL.
    var n = 20, fa = C.dist * 4 + 2000; C.near = n; C.far = fa; var sx = 1 / (C.th * C.aspect), sy = 1 / C.th, A = (fa + n) / (fa - n), B = -2 * fa * n / (fa - n), E = C.eye;
    function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    var m = C.mvp;
    var rows = [[sx * r[0], sx * r[1], sx * r[2], -sx * dot(r, E)], [sy * u[0], sy * u[1], sy * u[2], -sy * dot(u, E)],
      [A * f[0], A * f[1], A * f[2], -A * dot(f, E) + B], [f[0], f[1], f[2], -dot(f, E)]];
    for (var c = 0; c < 4; c++) for (var rr = 0; rr < 4; rr++) m[c * 4 + rr] = rows[rr][c];
  }
  /* ---------------- Primera persona realista (agreste.js, AGRESTE.md) ----------------
     El mismo mundo de esta vista, visto desde los ojos: cam = {eye, yaw, pitch, roll (rad), vfov (grados), near, far, scale}. */
  function camMatrix(m, E, f, r, u, th, asp, n, fa) {
    var sx = 1 / (th * asp), sy = 1 / th, A = (fa + n) / (fa - n), B = -2 * fa * n / (fa - n);
    function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    var rows = [[sx * r[0], sx * r[1], sx * r[2], -sx * dot(r, E)], [sy * u[0], sy * u[1], sy * u[2], -sy * dot(u, E)],
      [A * f[0], A * f[1], A * f[2], -A * dot(f, E) + B], [f[0], f[1], f[2], -dot(f, E)]];
    for (var c = 0; c < 4; c++) for (var rr = 0; rr < 4; rr++) m[c * 4 + rr] = rows[rr][c];
    return m;
  }
  function fpCamera(G, cam) {
    var V = ACH.render.VIEW, cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
    var f = [cy * cp, sy * cp, sp], r0 = [-sy, cy, 0], u0 = [-cy * sp, -sy * sp, cp], cr = Math.cos(cam.roll || 0), sr = Math.sin(cam.roll || 0);
    C.f = f; C.r = [r0[0] * cr + u0[0] * sr, r0[1] * cr + u0[1] * sr, r0[2] * cr + u0[2] * sr];
    C.u = [u0[0] * cr - r0[0] * sr, u0[1] * cr - r0[1] * sr, u0[2] * cr - r0[2] * sr];
    C.eye = cam.eye.slice(); C.lw = V.w; C.lh = V.h; C.aspect = V.w / V.h; C.th = Math.tan(cam.vfov * Math.PI / 360);
    C.near = cam.near; C.far = cam.farClip; C.dist = 1; C.init = false; C.shX = C.shY = 0;
    var ahead = 230; C.tx = cam.eye[0] + cy * ahead; C.ty = cam.eye[1] + sy * ahead + 40; C.tz = 0;   // centro de las capas planas y de las luces: adelante
    camMatrix(C.mvp, C.eye, C.f, C.r, C.u, C.th, C.aspect, C.near, C.far);
  }
  var X3c = null;
  function X3() {   // lo que agreste.js necesita de aquí (el contexto de GL y las piezas de dibujo)
    if (!X3c) X3c = { P: P, C: C, HEAD: HEAD, LIGHT_FN: LIGHT_FN, DETAIL_FN: DETAIL_FN, SMOOTH_FN: SMOOTH_FN, VS_W: VS_W, VS_M: VS_M, VS_Q: VS_Q, FS_BL: FS_BL, FS_FX: FS_FX, AOK: AOK,
      program: program, bindAttribs: bindAttribs, setShared: setShared, drape: drape, drawMesh: drawMesh, drawCards: drawCards, drawCardGroups: drawCardGroups, drawSolids: drawSolids,
      drawMM: drawMM, flatVerts: flatVerts, ppTex: ppTex, ppFbo: ppFbo, newTex: newTex, mk: mk, zAt: zAt, camMatrix: camMatrix, warnOnce: warnOnce, stats: stats, detail: detail,
      swap: function (w, c, m) { var o = [progW, progC, progM]; progW = w; progC = c; progM = m; return o; } };
    X3c.gl = gl; X3c.cv = cv; X3c.DERIV = DERIV; X3c.DEPTHX = DEPTHX; X3c.meshS = meshS; X3c.meshG = meshG; X3c.meshT = meshT; X3c.meshX = meshX; X3c.meshI = meshI; X3c.casaIn = FP ? null : casaIn; X3c.sTex = sTex; X3c.gTex = gTex;
    X3c.ovT = ovT; X3c.shadowT = shadowT; X3c.whiteT = whiteT; X3c.CV = CV; X3c.BOXA = BOXA; X3c.AMB = AMB; X3c.progM = progM; X3c.progC = progC; X3c.progW = progW;
    return X3c;
  }
  var VEHB = [];   // cajas de los vehículos dibujados [x0, y0, z0, x1, y1, z1]
  // tercera persona: ¿hasta qué fracción del tramo A → B se llega sin chocar con un edificio? (1 = libre; m = aire que se deja antes)
  function tapado(A, B, m) {
    var D = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], L = Math.hypot(D[0], D[1], D[2]) || 1, best = 1, W = ACH.world;
    for (var i = 1; i < BOX.length; i++) {
      var b = BOX[i]; if (b.deck || b.fixed) continue;
      var zb = b.zb || 0, lo = [b.x0 - 2, b.y0 - 2, zb], hi = [b.x1 + 2, b.y1 + 2, zb + b.h], t0 = 0, t1 = 1, ok = true;
      if (b.techo && b.h < 32) hi[2] = zb + 4;
      if (A[0] > lo[0] && A[0] < hi[0] && A[1] > lo[1] && A[1] < hi[1] && A[2] > lo[2] && A[2] < hi[2]) continue;
      for (var k = 0; k < 3 && ok; k++) { if (Math.abs(D[k]) < 1e-6) { if (A[k] < lo[k] || A[k] > hi[k]) ok = false; continue; } var a = (lo[k] - A[k]) / D[k], c = (hi[k] - A[k]) / D[k]; if (a > c) { var q = a; a = c; c = q; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) ok = false; }
      if (!ok || t0 >= best) continue;
      if (b.muro && A[2] + D[2] * t0 < zb + 40) { var hx = A[0] + D[0] * (t0 + t1) / 2, hy = A[1] + D[1] * (t0 + t1) / 2, s = true; try { s = W.isSolidTile(Math.floor(hx / W.T), Math.floor(hy / W.T)); } catch (e) { s = true; } if (!s) continue; }   // el vano de la puerta
      best = t0;
    }
    for (i = 0; i < VEHB.length; i++) {   // carros y combis del cuadro anterior
      var v = VEHB[i], u0 = 0, u1 = 1, si = true; if (A[0] > v[0] && A[0] < v[3] && A[1] > v[1] && A[1] < v[4] && A[2] < v[5]) continue;
      for (k = 0; k < 3 && si; k++) { if (Math.abs(D[k]) < 1e-6) { if (A[k] < v[k] || A[k] > v[k + 3]) si = false; continue; } a = (v[k] - A[k]) / D[k]; c = (v[k + 3] - A[k]) / D[k]; if (a > c) { q = a; a = c; c = q; } if (a > u0) u0 = a; if (c < u1) u1 = c; if (u0 > u1) si = false; }
      if (si && u0 < best) best = u0;
    }
    return best >= 1 ? 1 : Math.max(0, best - m / L);
  }
  // un cuadro en primera persona. false = no se puede (sin WebGL, sin sombreadores): el que llama usa otra vista
  function fpFrame(G, cam) {
    if (failed || !levelOk() || !ACH.agreste || !ensureGL()) return false;
    if (!progM || !DERIV) return false;
    FP = cam;
    try { frameIn(G); return !failed; }
    finally { FP = null; dibujando = false; }
  }
  // mundo (x, y, z) → píxeles lógicos (VIEW) + profundidad (distancia por la vista)
  function project(x, y, z) {
    var m = C.mvp, cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (cw < 1e-3) cw = 1e-3;
    return { x: (cx / cw * 0.5 + 0.5) * C.lw, y: (0.5 - cy / cw * 0.5) * C.lh, d: cw };
  }
  // píxeles lógicos → punto del suelo bajo ese píxel (plano z = 0; con relieve, el rayo contra la malla: unas vueltas de punto fijo)
  function pick(lx, ly) {
    var nx = (lx / C.lw) * 2 - 1, ny = 1 - (ly / C.lh) * 2;
    var d = [C.f[0] + C.r[0] * nx * C.th * C.aspect + C.u[0] * ny * C.th, C.f[1] + C.r[1] * nx * C.th * C.aspect + C.u[1] * ny * C.th, C.f[2] + C.r[2] * nx * C.th * C.aspect + C.u[2] * ny * C.th];
    if (d[2] > -1e-4) d[2] = -1e-4;
    var z0 = RL ? C.tz : 0, x = 0, y = 0;
    for (var it = 0; it < (RL ? 6 : 1); it++) {
      var t = (z0 - C.eye[2]) / d[2]; x = C.eye[0] + d[0] * t; y = C.eye[1] + d[1] * t;
      if (RL) z0 = zAt(x, y);
    }
    return { x: x, y: y };
  }

  // ---------------- Tarjetas ----------------
  var ovLast = null, atlasUsed = P.atlas;
  var cardBuf = null, CV = new Float32Array(13 * 6 * 512), atlasC = null, atlasG = null, atlasT = null, ovG = null, ovT = null, topC = null, topG = null, topT = null, shadowT = null, whiteT = null;
  var OVW = 768, OVH = 704;
  function ensureLayers() {
    if (!atlasC) {
      atlasC = mk(P.atlas, P.atlas); atlasG = atlasC.getContext('2d'); atlasG.imageSmoothingEnabled = false; atlasT = newTex(atlasC);
      ovG = mk(OVW, OVH).getContext('2d'); ovG.imageSmoothingEnabled = false; ovT = newTex(ovG.canvas);
      topC = mk(OVW, OVH); topG = topC.getContext('2d'); topG.imageSmoothingEnabled = false; topT = newTex(topC);
      upright(topG, true); upright(ovG, false); testigo(ovG); testigo(topG);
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
  var UP = { on: false, th: 0, sy: 1, ox: 0, oy: 0 }, WORDS = [];
  function upright(g, all) {
    function wrapAt(name, center) {
      var o = g[name]; if (typeof o !== 'function') return;
      g[name] = function () {
        // un velo de pantalla completa (la luz de un nivel, un destello): en esta capa caería solo sobre un pedazo del suelo
        if (all && arguments[name === 'drawImage' ? 1 : 0] === 0 && (name === 'fillRect' ? arguments[2] >= ACH.render.VIEW.w && arguments[3] >= ACH.render.VIEW.h : name === 'drawImage' && arguments[2] === 0 && arguments[0].width >= ACH.render.VIEW.w && arguments[0].height >= ACH.render.VIEW.h)) {
          if (!RO && name === 'fillRect') return o.call(this, 0, 0, OVW, OVH);
          return;   // el dibujo realista tiene su propia atmósfera
        }
        if (UP.on && RO && name.slice(-4) === 'Text' && this.getTransform) {   // vistas realistas: las palabras del mundo las escribe la interfaz (agreste-ui.js), nítidas
          if (name === 'fillText' && this.globalAlpha > 0.05 && !/^#(131015|000|000000|0b0a0d)$/i.test(this.fillStyle)) { var mt = this.getTransform(), al = this.textAlign, w0 = al === 'center' ? 0 : this.measureText(arguments[0]).width / 2 * (al === 'right' || al === 'end' ? -1 : 1); WORDS.push({ s: String(arguments[0]), x: UP.ox + mt.a * (arguments[1] + w0) + mt.c * arguments[2] + mt.e, y: UP.oy + mt.b * (arguments[1] + w0) + mt.d * arguments[2] + mt.f, c: this.fillStyle, a: this.globalAlpha }); }
          return;
        }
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
  // U (align 0) se inclina hacia el fondo, pero en el plano vertical de la cámara (su horizontal hacia adelante, fh), no siempre
  // hacia el norte: así lo vertical del sprite (postes, astas, letreros) queda vertical en pantalla con cualquier giro. Antes se
  // inclinaba a −y fijo y, con la cámara girada 35°, los postes salían ladeados ~30° (pedido 2026-12-04).
  function cardBasis(c) {
    if (FP) { var fpl = Math.hypot(C.f[0], C.f[1]) || 1; return { R: C.r, U: [0, 0, 1], Nh: [C.f[0] / fpl, C.f[1] / fpl] }; }   // primera persona: paradas, de cara a la cámara
    var a = c.align, e = C.elev * Math.PI / 180, Rw = [1, 0, 0];
    var fl = Math.hypot(C.f[0], C.f[1]) || 1, fh = [C.f[0] / fl, C.f[1] / fl];
    var Uw = [fh[0] * Math.sin(e), fh[1] * Math.sin(e), Math.cos(e)];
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
    var Rg = [C.r[0], C.r[1]], l = -c.ax, rt = c.w - c.ax, tp = c.ay, fx = c.x, fy = c.y, sz = (c.z || 0) + (RL ? 1 : 0.2);
    var u0 = c.uv[0], v0 = c.uv[1], u1 = c.uv[2], vf = c.uv[1] + (c.uv[3] - c.uv[1]) * (c.ay / c.h);
    var A = [fx + Rg[0] * l + S[0] * tp * len, fy + Rg[1] * l + S[1] * tp * len, u0, v0], Bq = [fx + Rg[0] * rt + S[0] * tp * len, fy + Rg[1] * rt + S[1] * tp * len, u1, v0];
    var Cq = [fx + Rg[0] * rt, fy + Rg[1] * rt, u1, vf], D = [fx + Rg[0] * l, fy + Rg[1] * l, u0, vf], pts = [A, Bq, Cq, A, Cq, D];
    for (var k = 0; k < 6; k++) {
      var q = pts[k];
      out[o++] = q[0]; out[o++] = q[1]; out[o++] = sz; out[o++] = q[0]; out[o++] = q[1]; out[o++] = sz;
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

  /* ---------------- Sólidos (v3): vehículos, carretillas y puestos como volúmenes ----------------
     Los sprites de la calle están dibujados en 3/4: la franja de ARRIBA del sprite es el techo visto desde arriba y lo de abajo,
     el costado. v3 los arma así (antes todo el sprite se paraba como pared: el techo pintado de costado y las ruedas planas
     abajo de un bloque alto, que se veía hundido en la pista):
       - por columna, el primer píxel opaco (`top`) + `T` filas = el techo de esa columna (va ACOSTADO, del fondo al frente,
         con su arte); lo de abajo es el costado (parado, alto = filas × vk). Capó bajo, cabina alta, tolva, todo sale solo;
       - `bands`: una carretilla se arma por franjas de filas (sombrilla / botellas / carro), cada una con su fondo y su lugar
         en la huella (centro, atrás);
       - ruedas de verdad: cilindros (10 lados) en las ruedas pintadas, de los dos lados, apoyados en el suelo. La tapa de
         afuera lleva el arte de la rueda (llanta y aro), la banda es caucho;
       - huella un poco más honda que la de colisión (`pad`: adelante, atrás): un auto de 62 px de largo y 17 de ancho era una
         lámina. Nunca más de ~5 px, así nadie que camina pegado queda adentro;
       - sombra del sol (cada tramo proyecta la suya, sin dobles: stencil) y sombra de contacto debajo.
     Sin ficha en VEH, un prop bajo y ancho se extruye como antes (T = 0). Se cachea por lienzo. */
  var VEH = {
    carVar: { T: 13, wheels: 1, r: 5, pad: [1, 5] },
    tico: { T: 12, wheels: 1, r: 4.5, wx: [12, 41], cutB: 2, pad: [1, 5] },   // wx: ruedas (columnas del sprite hacia el este); cutB: franja de suelo pintada
    mototaxiVar: { T: 7, wheels: 1, r: 4, pad: [1, 4] },
    combiE: { T: 12, wheels: 1, r: 6, pad: [1, 5] },
    custerE: { T: 17, wheels: 1, r: 7, pad: [1, 5] },
    combi: { bands: [[6, 99, 1, 17]], up: 1, r: 6, pad: [1, 3] },   // la volcada del inicio: panza arriba, las ruedas miran al cielo
    combiN: { T: 59, vk: 1.75, axles: [0.17, 0.8], r: 6, pad: [0, 0] },   // de punta: techo largo, frente corto; ruedas a los costados
    br_autoAbandonado: { Tb: 14, vk: 1.6, D: 64, wheels: 0 },   // Barranco: autos de punta en la Bajada (vistos desde arriba, cara trasera abajo); antes se paraban como cartel
    tracto: { bands: [[0, 99, 1, 12, 'c', 0.56, 1], [0, 99, 0.55, 3, 'c', 0, 0.56]], wheels: 1, r: 7, pad: [1, 4] },   // cabina ancha, chasis angosto atrás
    trailer: { T: 19, Tx: [[0.8, 1, 12]], wheels: 1, r: 7, pad: [1, 4] },          // Tx: [desde, hasta (fracción del ancho), T]
    trailerLargo: { T: 19, Tx: [[0.8, 1, 12]], wheels: 1, r: 7, pad: [1, 4] },
    contenedor: { T: 18, pad: [1, 3] },
    emoliente: { bands: [[0, 12, 1, 4], [13, 22, 0.5, 1], [23, 99, 1, 2]], wheels: 1, r: 3, wx: [12.5, 27.5], D: 13 },
    anticuchos: { bands: [[0, 22, 0.8, 3], [23, 99, 1, 1]], wheels: 1, r: 3, wx: [35.5], D: 13 },
    cocheBebe: { bands: [[0, 15, 0.8, 2], [16, 99, 1, 2]], wheels: 1, r: 3, D: 12 },
    triciclo: { T: 3, wheels: 1, r: 4.5, wx: [12.5, 37.5], D: 13 },
    quiosco: { T: 8, vk: 0.95, D: 15 },
    barrera: { bands: [[0, 13, 1, 2], [14, 99, 0.5, 0]], D: 7 },
    tarima: { bands: [[0, 16, 0.14, 0, 'b'], [17, 99, 1, 12]], D: 17 },
    paradero: { bands: [[0, 10, 1, 6], [11, 99, 0.24, 1, 'b']], D: 17 },
    trash: { T: 4, D: 11 }, bags: { T: 5, D: 11 }, bolsas: { T: 5, D: 11 },
    barricada: { T: 3, pad: [0, 2] }
  };
  VEH.choclo = VEH.papaHuevo = VEH.anticuchos;
  function vehSpec(k) { return VEH[k] || VEH[k.replace(/W$/, 'E')] || VEH[k.replace(/W$/, '')] || null; }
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
  // ficha del sólido de un prop (o null → tarjeta): la de VEH, o la extrusión simple de antes para lo bajo y ancho
  function solidSpec(pr, s) {
    if (!s || s.width < 12 || pr.tree || pr.lift) return null;
    var sp = vehSpec(pr.k);
    if (sp) return sp;
    if (!pr.fw || pr.fw < 20 || pr.fh < 5 || s.width < 24 || pr.fw < s.width * 0.6) return null;
    return { T: 0 };
  }
  /* v6 (ISO3D.md «Realismo (v6)»): VEHÍCULOS LISOS. Los carros, ticos, combis, cústers, mototaxis y tráileres de perfil dejan de ser
     el sprite extruido en escalones: la carrocería es un cuerpo liso (secciones redondeadas, una por columna del sprite, con la cabina
     más angosta arriba y la nariz y la cola cerradas en curva) con el sprite como pintura (lunas, logos, óxido: los costados toman las
     filas del costado; el techo, las de arriba), ruedas de verdad (caucho y aro de metal) y material de pintura de carro (brillo del
     sol y reflejo del cielo en el sombreador de modelos). Lo raro (volcada, de punta, carretillas, puestos) sigue como sólido. */
  function vehOk(sp) {
    if (sp && sp.up && sp.bands && sp.bands.length === 1 && !sp.axles) return true;   // la combi volcada del inicio: panza arriba
    return !!(sp && sp.wheels && (sp.T || sp.Tx) && !sp.bands && !sp.up && !sp.axles && !sp.D && !sp.Tb);
  }
  function vehModel(s, fh, sp, mir) {
    if (!P.real || !vehOk(sp)) return null;
    var key = 'v6|' + fh + '|' + JSON.stringify(sp) + '|' + P.solidK, e = s._isoVeh;
    if (e && e.gen === gen && e.key === key) return e.m;
    var m = null;
    try { m = vehBuild(s, fh, sp, mir); } catch (er) { warnOnce('veh', er); m = null; }
    s._isoVeh = { gen: gen, key: key, m: m };
    return m;
  }
  function vehBuild(s, fh, sp, mir) {
    var px = alphaOf(s); if (!px) return null;
    var w = s.width, h = s.height, x, y, i, VK = sp.vk || P.solidK, ax = s.ax | 0;
    function op(xx, yy) { return px[(yy * w + xx) * 4 + 3] >= 250; }
    var rTop = h, rBot = -1, cL = w, cR = -1;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (op(x, y)) { if (y < rTop) rTop = y; if (y > rBot) rBot = y; if (x < cL) cL = x; if (x > cR) cR = x; }
    if (rBot < 0 || cR - cL < 6) return null;
    if (sp.cutB) rBot = Math.max(rTop + 2, rBot - sp.cutB);
    var pad = sp.pad || [0, 0], D = Math.max(4, Math.min(64, fh + pad[0] + pad[1])), yF = pad[0], yB = -(D - pad[0]), yc = (yF + yB) / 2, Wd = (yF - yB) / 2;
    // textura: el sprite hasta rBot con los huecos rellenos (el color opaco más cercano de la columna) + dos filas: caucho y aro
    var H2 = rBot + 4, c2 = mk(w, H2), g2 = c2.getContext('2d'), im = g2.createImageData(w, H2), d2 = im.data;
    for (x = 0; x < w; x++) {
      var last = -1;
      for (y = 0; y <= rBot; y++) {
        var q = (y * w + x) * 4;
        if (op(x, y)) { d2[q] = px[q]; d2[q + 1] = px[q + 1]; d2[q + 2] = px[q + 2]; d2[q + 3] = 255; last = y; }
      }
      for (y = 0; y <= rBot; y++) {
        var q2 = (y * w + x) * 4; if (d2[q2 + 3]) continue;
        var src = -1; for (var k = 1; k < h && src < 0; k++) { if (y + k <= rBot && op(x, y + k)) src = y + k; else if (y - k >= 0 && op(x, y - k)) src = y - k; }
        var xs = x;
        if (src < 0) { for (var k2 = 1; k2 < w && src < 0; k2++) { if (x + k2 < w && op(x + k2, y)) { src = y; xs = x + k2; } else if (x - k2 >= 0 && op(x - k2, y)) { src = y; xs = x - k2; } } }
        if (src < 0) { d2[q2] = d2[q2 + 1] = d2[q2 + 2] = 60; d2[q2 + 3] = 255; continue; }
        var qs = (src * w + xs) * 4; d2[q2] = px[qs]; d2[q2 + 1] = px[qs + 1]; d2[q2 + 2] = px[qs + 2]; d2[q2 + 3] = 255;
      }
    }
    for (x = 0; x < w; x++) { var a1 = ((rBot + 1) * w + x) * 4, a2 = ((rBot + 2) * w + x) * 4, a3 = ((rBot + 3) * w + x) * 4;
      d2[a1] = 34; d2[a1 + 1] = 34; d2[a1 + 2] = 38; d2[a1 + 3] = 255; d2[a2] = 34; d2[a2 + 1] = 34; d2[a2 + 2] = 38; d2[a2 + 3] = 255;
      d2[a3] = 178; d2[a3 + 1] = 180; d2[a3 + 2] = 186; d2[a3 + 3] = 255; }
    g2.putImageData(im, 0, 0);
    var vTire = (rBot + 2) / H2, vRim = (rBot + 3.5) / H2;
    function zOf(ry) { return Math.max(0, (rBot + 1 - ry) * VK); }
    function rowOfZ(z) { return rBot + 1 - z / VK; }
    // perfil: techo (sd) de cada columna; lo de arriba de sd es el techo visto desde arriba
    var up = !!sp.up, r0b = up ? Math.max(rTop, sp.bands[0][0]) : rTop;   // volcada: las primeras filas son las ruedas al aire
    var top = new Float32Array(w).fill(-1), sd = new Float32Array(w), zt = new Float32Array(w);
    for (x = cL; x <= cR; x++) {
      for (y = r0b; y <= rBot; y++) if (op(x, y)) { top[x] = y; break; }
      if (top[x] < 0) continue;
      var T = up ? (sp.bands[0][3] || 0) : (sp.T || 0); if (sp.Tx) for (var t2 = 0; t2 < sp.Tx.length; t2++) { var fx = (x - cL) / Math.max(1, cR - cL); if (fx >= sp.Tx[t2][0] && fx <= sp.Tx[t2][1]) T = sp.Tx[t2][2]; }
      sd[x] = Math.min(rBot + 1, top[x] + T); zt[x] = zOf(sd[x]);
    }
    // ruedas (como solidOf)
    var wheels = [];
    if (up) for (x = cL; x <= cR;) {   // ruedas al cielo: corridas opacas en las primeras filas
      if (!(op(x, rTop) || op(x, rTop + 1))) { x++; continue; }
      var xu = x; while (xu + 1 <= cR && (op(xu + 1, rTop) || op(xu + 1, rTop + 1))) xu++;
      if (xu - x + 1 >= 3) wheels.push({ cx: (x + xu + 1) / 2, r: sp.r || 5, up: 1 });
      x = xu + 1;
    }
    else if (sp.wx) sp.wx.forEach(function (c) { wheels.push({ cx: mir ? w - c : c, r: sp.r || 3 }); });
    else for (x = cL; x <= cR;) {
      if (!op(x, rBot)) { x++; continue; }
      var xe = x; while (xe + 1 <= cR && op(xe + 1, rBot)) xe++;
      var rw = xe - x + 1, rr0 = sp.r || Math.max(2, Math.min(8, rw * 0.9));
      if (rw >= 2 && rw <= rr0 * 2.4) wheels.push({ cx: (x + xe + 1) / 2, r: rr0 });
      x = xe + 1;
    }
    var rMax = 3; wheels.forEach(function (wh) { rMax = Math.max(rMax, wh.r); });
    var zb = up ? 0.4 : rMax * VK * 0.62;   // piso de la carrocería: las ruedas entran en sus guardafangos (volcada: el techo en el suelo)
    // perfil suavizado (los escalones del pixel art salen rampas): promedio de 5 columnas
    var cols = [], zs = [];
    for (x = cL; x <= cR; x++) if (top[x] >= 0) cols.push(x);
    if (cols.length < 4) return null;
    for (i = 0; i < cols.length; i++) {
      var sum = 0, n = 0;
      for (var k3 = -2; k3 <= 2; k3++) { var j3 = i + k3; if (j3 >= 0 && j3 < cols.length) { sum += zt[cols[j3]] * (k3 === 0 ? 2 : 1); n += k3 === 0 ? 2 : 1; } }
      zs.push(Math.max(zb + 2, sum / n));
    }
    var zTopAll = 0; zs.forEach(function (z) { zTopAll = Math.max(zTopAll, z); });
    var V = [], I = [], NU = 22, E = 4.2, mn = [1e9, 1e9, 1e9], mxp = [-1e9, -1e9, -1e9];
    function sg(v, e2) { return (v < 0 ? -1 : 1) * Math.pow(Math.abs(v), e2); }
    // anillos: [x del mundo, alto del techo, escala, columna del arte]
    var rings = [], step = cols.length > 90 ? 2 : 1;
    rings.push([cols[0] - ax - 0.9, zs[0], 0.08, cols[0]]);
    rings.push([cols[0] - ax - 0.35, zs[0], 0.72, cols[0]]);
    for (i = 0; i < cols.length; i += step) rings.push([cols[i] + 0.5 - ax, zs[i], 1, cols[i]]);
    var li = cols.length - 1;
    rings.push([cols[li] + 1 - ax + 0.35, zs[li], 0.72, cols[li]]);
    rings.push([cols[li] + 1 - ax + 0.9, zs[li], 0.08, cols[li]]);
    var P3 = [], UV = [];
    rings.forEach(function (rg) {
      var X = rg[0], ztR = rg[1], sc = rg[2], col = rg[3], zm = (zb + ztR) / 2, hz = (ztR - zb) / 2, zBelt = zb + (ztR - zb) * 0.5;
      for (var a = 0; a < NU; a++) {
        var th = a / NU * Math.PI * 2, cy = sg(Math.cos(th), 2 / E), cz = sg(Math.sin(th), 2 / E);
        var z = zm + hz * cz * (sc < 1 ? 0.35 + 0.65 * sc : 1);
        var fr = up ? Math.max(0, Math.min(1, (zBelt - z) / Math.max(0.01, zBelt - zb))) : Math.max(0, Math.min(1, (z - zBelt) / Math.max(0.01, ztR - zBelt)));   // la cabina angosta: arriba (volcada: abajo)
        var Wz = Wd * (1 - 0.17 * fr * fr) * sc;
        var Y = yc + Wz * cy, Z = z;
        P3.push([X, Y, Z]);
        var u = (col + 0.5) / w, v;
        if (cz > 0.72) v = top[col] + (sd[col] - top[col]) * Math.max(0, Math.min(1, (Y - yB) / (yF - yB)));   // techo: la fila de atrás arriba en el sprite
        else v = Math.max(sd[col], Math.min(rBot + 0.5, rowOfZ(Z)));
        UV.push([u, Math.min(rBot + 0.5, v) / H2]);
      }
    });
    var NR = rings.length;
    function at(r, a) { r = Math.max(0, Math.min(NR - 1, r)); a = (a + NU) % NU; return P3[r * NU + a]; }
    for (var r2 = 0; r2 < NR; r2++) for (var a2 = 0; a2 < NU; a2++) {
      var p = at(r2, a2), du = [at(r2 + 1, a2)[0] - at(r2 - 1, a2)[0], at(r2 + 1, a2)[1] - at(r2 - 1, a2)[1], at(r2 + 1, a2)[2] - at(r2 - 1, a2)[2]];
      var dv = [at(r2, a2 + 1)[0] - at(r2, a2 - 1)[0], at(r2, a2 + 1)[1] - at(r2, a2 - 1)[1], at(r2, a2 + 1)[2] - at(r2, a2 - 1)[2]];
      var nn = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]], nl = Math.hypot(nn[0], nn[1], nn[2]) || 1;
      var rg2 = rings[r2], cen = [p[0], yc, (zb + rg2[1]) / 2];
      if (r2 === 0 || r2 === NR - 1) nn = [r2 === 0 ? -1 : 1, 0, 0], nl = 1;
      else if ((nn[0] * (p[0] - cen[0]) + nn[1] * (p[1] - cen[1]) + nn[2] * (p[2] - cen[2])) < 0) nn = [-nn[0], -nn[1], -nn[2]];
      V.push(p[0], p[1], p[2], nn[0] / nl, nn[1] / nl, nn[2] / nl, UV[r2 * NU + a2][0], UV[r2 * NU + a2][1], 1, 1, 1, -1.0, 0);
      for (var c3 = 0; c3 < 3; c3++) { mn[c3] = Math.min(mn[c3], p[c3]); mxp[c3] = Math.max(mxp[c3], p[c3]); }
    }
    for (r2 = 0; r2 < NR - 1; r2++) for (a2 = 0; a2 < NU; a2++) {
      var b0 = r2 * NU + a2, b1 = r2 * NU + (a2 + 1) % NU, b2 = (r2 + 1) * NU + a2, b3 = (r2 + 1) * NU + (a2 + 1) % NU;
      I.push(b0, b1, b3, b0, b3, b2);
    }
    // ruedas: caucho (cilindro de eje y con canto redondeado) y aro de metal en la cara de afuera, de los dos lados
    var NS = 18;
    wheels.forEach(function (wh) {
      var rr = wh.r, rz = wh.up ? zTopAll + rr * VK * 0.35 : rr * VK, cx = wh.cx - ax;
      (wh.up ? [[yF - 2.5, yF - 5.1, 1], [yB + 2.5, yB + 5.1, -1]] : [[yF + 0.6, yF - 2.4, 1], [yB - 0.6, yB + 2.4, -1]]).forEach(function (sd2) {
        var yo = sd2[0], yi = sd2[1], fl = sd2[2], base = V.length / 13, a3, k4;
        var prof = [[yi, 0.82], [yo - fl * 0.5, 1], [yo, 0.86], [yo, 0.6]];   // del lado de adentro al de afuera: el canto redondeado
        for (k4 = 0; k4 < prof.length; k4++) for (a3 = 0; a3 < NS; a3++) {
          var t3 = a3 / NS * Math.PI * 2, rk = prof[k4][1], X3 = cx + Math.cos(t3) * rr * rk, Z3 = rz + Math.sin(t3) * rr * VK * rk, Y3 = prof[k4][0];
          var ny = k4 >= 2 ? fl : 0, nx2 = Math.cos(t3) * (k4 >= 2 ? 0.4 : 1), nz2 = Math.sin(t3) * (k4 >= 2 ? 0.4 : 1), l3 = Math.hypot(nx2, ny, nz2);
          V.push(X3, Y3, Z3, nx2 / l3, ny / l3, nz2 / l3, 0.5, k4 === 3 ? vRim : vTire, 1, 1, 1, k4 === 3 ? -0.5 : -0.4, 0);
        }
        for (k4 = 0; k4 < prof.length - 1; k4++) for (a3 = 0; a3 < NS; a3++) {
          var e0 = base + k4 * NS + a3, e1 = base + k4 * NS + (a3 + 1) % NS, e2 = e0 + NS, e3 = e1 + NS; I.push(e0, e1, e3, e0, e3, e2);
        }
        var cI = V.length / 13; V.push(cx, yo + fl * 0.25, rz, 0, fl, 0, 0.5, vRim, 1, 1, 1, -0.5, 0);   // tapacubo
        for (a3 = 0; a3 < NS; a3++) I.push(cI, base + 3 * NS + a3, base + 3 * NS + (a3 + 1) % NS);
        var cJ = V.length / 13; V.push(cx, yi, rz, 0, -fl, 0, 0.5, vTire, 1, 1, 1, -0.4, 0);   // tapa de adentro (no se ve hueca)
        for (a3 = 0; a3 < NS; a3++) I.push(cJ, base + (a3 + 1) % NS, base + a3);
        mn[1] = Math.min(mn[1], yo); mxp[1] = Math.max(mxp[1], yo);
      });
    });
    var n = V.length / 13;
    return { v: new Float32Array(V), n: n, idx: n < 65536 ? new Uint16Array(I) : new Uint32Array(I), ni: I.length, min: mn, max: mxp, tex: c2, cut: 0.001, lin: 1, veh: 1 };
  }
  function solidOf(s, fh, sp, mir) {
    var pad = sp.pad || [0, 0], D = Math.max(4, Math.min(64, sp.D ? Math.max(sp.D, fh) : fh + pad[0] + pad[1]));
    var key = D + '|' + JSON.stringify(sp) + '|' + P.solidK;
    var e = SOL ? SOL.get(s) : s.__isoSol;
    if (e && e.gen === gen && e.key === key) return e;
    var px = alphaOf(s); if (!px) return null;
    var w = s.width, h = s.height, x, y, i, VK = sp.vk || P.solidK, ax = s.ax | 0;
    var rTop = h, rBot = -1, cL = w, cR = -1;
    // sólido = alfa ≥ 250: el núcleo de la sombra horneada (alfa 128–249, en las últimas filas) no cuenta. Si contara, el «suelo»
    // quedaba 1–2 filas más abajo que las llantas (una franja oscura parada al pie del vehículo) y la franja entera parecía una rueda
    function op(xx, yy) { return px[(yy * w + xx) * 4 + 3] >= 250; }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (op(x, y)) { if (y < rTop) rTop = y; if (y > rBot) rBot = y; if (x < cL) cL = x; if (x > cR) cR = x; }
    if (rBot < 0) return null;
    if (sp.cutB) rBot = Math.max(rTop + 2, rBot - sp.cutB);   // la franja oscura de suelo que algunos sprites traen pintada bajo las ruedas
    // textura: el sprite + una fila con el color de arriba de cada columna (techos sin arte, T = 0) + un texel de caucho
    var H2 = h + 4, c2 = mk(w, H2), g2 = c2.getContext('2d'), row = g2.createImageData(w, 1);
    g2.drawImage(s, 0, 0);
    var y0c = Math.max(0, rBot - 3), cut = g2.getImageData(0, y0c, w, h - y0c), cd = cut.data;   // fuera la sombra horneada (abajo, translúcida)
    for (i = 0; i < cd.length; i += 4) if (cd[i + 3] < 250 || Math.floor((i >> 2) / w) + y0c > rBot) cd[i + 3] = 0;
    g2.putImageData(cut, 0, y0c);
    for (x = 0; x < w; x++) {
      var t0 = -1; for (y = 0; y < h; y++) if (op(x, y)) { t0 = y; break; }
      if (t0 < 0) continue;
      var r = 0, g = 0, b = 0, n = 0;
      for (y = t0 + 1; y <= Math.min(rBot, t0 + 3); y++) { i = (y * w + x) * 4; if (px[i + 3] >= 128) { r += px[i]; g += px[i + 1]; b += px[i + 2]; n++; } }
      if (!n) { i = (t0 * w + x) * 4; r = px[i]; g = px[i + 1]; b = px[i + 2]; n = 1; }
      row.data[x * 4] = Math.min(255, r / n * 1.08); row.data[x * 4 + 1] = Math.min(255, g / n * 1.08); row.data[x * 4 + 2] = Math.min(255, b / n * 1.08); row.data[x * 4 + 3] = 255;
    }
    g2.putImageData(row, 0, h + 1);
    g2.fillStyle = '#26262c'; g2.fillRect(0, h + 3, 4, 1);
    var vRoofC = (h + 1.5) / H2, uvTire = [1 / w, (h + 3.2) / H2, 3 / w, (h + 3.8) / H2];
    var V = [], zMax = 0, runs = [];
    function U_(cx) { return cx / w; } function V_(ry) { return ry / H2; }
    function zOf(ry) { return Math.max(0, (rBot + 1 - ry) * VK); }
    function rowOfZ(z) { return rBot + 1 - z / VK; }
    function tri(a, b, c, ta, tb, tc, sa, sb, sc) {
      var Pq = [a, b, c], Tq = [ta, tb, tc], Sq = [sa, sb === undefined ? sa : sb, sc === undefined ? sa : sc];
      for (var k = 0; k < 3; k++) { V.push(Pq[k][0], Pq[k][1], Pq[k][2], Tq[k][0], Tq[k][1], Sq[k]); zMax = Math.max(zMax, Pq[k][2]); }
    }
    function quad(a, b, c, d, uv, sh) {   // a→(u0,v0) b→(u1,v0) c→(u1,v1) d→(u0,v1)
      tri(a, b, c, [uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], sh);
      tri(a, c, d, [uv[0], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]], sh);
    }
    var yF = pad[0], yB = -(D - pad[0]);   // frente y fondo (relativos a los pies del prop)
    if (sp.D) { yF = Math.min(1, D - fh); yB = yF - D; }
    // una franja de filas [r0, r1] extruida entre yf (frente) y yb (fondo); T filas de cada columna van de techo
    function band(r0, r1, yf, yb, T0, Tx, f0, f1) {
      r1 = Math.min(r1, rBot); if (r1 < r0) return;
      var top = new Int16Array(w), sd = new Int16Array(w), zb = zOf(r1 + 1), T = T0, k0 = cL + (f0 || 0) * (cR + 1 - cL), k1 = cL + (f1 === undefined ? 1 : f1) * (cR + 1 - cL);
      for (x = 0; x < w; x++) {
        top[x] = -1; if (x < k0 - 0.01 || x >= k1 - 0.01) continue;   // franja limitada a unas columnas (f0..f1)
        for (y = r0; y <= r1; y++) if (op(x, y)) { top[x] = y; break; }
        T = T0; if (Tx) for (var q = 0; q < Tx.length; q++) { var fx = (x - cL) / Math.max(1, cR - cL); if (fx >= Tx[q][0] && fx <= Tx[q][1]) T = Tx[q][2]; }
        sd[x] = top[x] < 0 ? -1 : Math.min(r1 + 1, top[x] + T);
      }
      function has(xx) { return xx >= cL && xx <= cR && top[xx] >= 0; }
      function zc(xx) { return has(xx) ? zOf(sd[xx]) : zb; }
      // alto de los bordes de cada columna: dos vecinas que difieren poco (parabrisas, capó, esquinas redondeadas del arte) se
      // juntan en rampa en vez de escalón. eL[x] / eR[x] = alto del borde izquierdo / derecho de la columna x
      var SL = (sp.slope === undefined ? 2.5 : sp.slope) * VK, eL = new Float32Array(w + 1), eR = new Float32Array(w + 1);
      for (x = cL; x <= cR; x++) eL[x] = eR[x] = zc(x);
      for (x = cL + 1; x <= cR; x++) {
        var za = zc(x - 1), zb2 = zc(x);
        if (has(x - 1) && has(x) && Math.abs(za - zb2) > 0.01 && Math.abs(za - zb2) <= SL) eR[x - 1] = eL[x] = (za + zb2) / 2;
      }
      // letreros (paradero, quiosco, puestos): por atrás el arte se voltea, si la silueta es pareja, para que se lea de los dos lados
      var mm = cL + cR + 1, eq = 0, ntot = 0, flip = false;
      if (!sp.wheels && !sp.axles && !f0 && f1 === undefined) { for (y = r0; y <= r1; y++) for (x = cL; x <= cR; x++) if (op(x, y)) { ntot++; if (op(mm - 1 - x, y)) eq++; } flip = ntot > 60 && eq > ntot * 0.9; }
      function edgeR(xx) { return has(xx) ? eR[xx] : zb; } function edgeL(xx) { return has(xx) ? eL[xx] : zb; }
      for (x = cL; x <= cR;) {   // tramos de igual techo: techo acostado (o en rampa) + frente y fondo parados
        if (top[x] < 0) { x++; continue; }
        var x2 = x, zt = zc(x);
        while (x2 + 1 <= cR && top[x2 + 1] === top[x] && sd[x2 + 1] === sd[x] && Math.abs(eR[x2] - zt) < 0.01 && Math.abs(eL[x2 + 1] - zt) < 0.01) x2++;
        var zl = eL[x], zr = eR[x2], X0 = x - ax, X1 = x2 + 1 - ax;
        if (sd[x] > top[x] + 0.5) quad([X0, yb, zl], [X1, yb, zr], [X1, yf, zr], [X0, yf, zl], [U_(x), V_(top[x]), U_(x2 + 1), V_(sd[x])], 1.06);
        else quad([X0, yb, zl], [X1, yb, zr], [X1, yf, zr], [X0, yf, zl], [U_(x), vRoofC, U_(x2 + 1), vRoofC], 1.04);
        if (Math.max(zl, zr) > zb + 0.01) {
          quad([X0, yf, zl], [X1, yf, zr], [X1, yf, zb], [X0, yf, zb], [U_(x), V_(sd[x]), U_(x2 + 1), V_(r1 + 1)], 1);          // frente (el arte)
          quad([X1, yb, zr], [X0, yb, zl], [X0, yb, zb], [X1, yb, zb], flip ? [U_(mm - x2 - 1), V_(sd[x]), U_(mm - x), V_(r1 + 1)] : [U_(x2 + 1), V_(sd[x]), U_(x), V_(r1 + 1)], 0.58);       // fondo
        }
        runs.push({ x0: X0, x1: X1, yf: yf, yb: yb, z: Math.max(zl, zr) });
        x = x2 + 1;
      }
      for (x = cL; x <= cR + 1; x++) {   // escalones y puntas: la columna más alta, estirada hacia el fondo
        var hl = edgeR(x - 1), hr = edgeL(x);
        if (Math.abs(hl - hr) < 0.01) continue;
        var tc = hl > hr ? x - 1 : x, zA = Math.max(hl, hr), zB = Math.min(hl, hr), uC = (tc + 0.5) / w;
        quad([x - ax, yf, zA], [x - ax, yb, zA], [x - ax, yb, zB], [x - ax, yf, zB], [uC, V_(rowOfZ(zA)), uC, V_(rowOfZ(zB))], hl > hr ? 0.72 : 0.9);
      }
    }
    if (sp.bands) {
      sp.bands.forEach(function (bd) {
        var dk = bd[2] || 1, al = bd[4] || 'c', bw = D * dk, yf2, yb2;
        if (al === 'b') { yb2 = yB; yf2 = yB + bw; } else if (al === 'f') { yf2 = yF; yb2 = yF - bw; } else { yf2 = (yF + yB) / 2 + bw / 2; yb2 = yf2 - bw; }
        band(bd[0], bd[1], yf2, yb2, bd[3] || 0, null, bd[5], bd[6]);
      });
    } else band(rTop, rBot, yF, yB, sp.Tb ? Math.max(0, rBot - rTop + 1 - sp.Tb) : sp.T || 0, sp.Tx);   // Tb: las últimas Tb filas son el costado, lo de arriba es techo (largos distintos por variante)
    // ruedas: cilindros apoyados en el suelo donde el sprite tiene ruedas pintadas (corridas opacas en las filas de abajo)
    var wheels = [];
    if (sp.wheels && sp.wx) sp.wx.forEach(function (c) { wheels.push({ cx: mir ? w - c : c, r: sp.r || 3 }); });
    else if (sp.wheels) {
      for (x = cL; x <= cR;) {
        if (!op(x, rBot)) { x++; continue; }
        var xe = x; while (xe + 1 <= cR && op(xe + 1, rBot)) xe++;
        var rw = xe - x + 1, rr0 = sp.r || Math.max(2, Math.min(8, rw * 0.9));
        if (rw >= 2 && rw <= rr0 * 2.4) wheels.push({ cx: (x + xe + 1) / 2, r: rr0 });   // más ancho que una rueda: un parachoques, una falda
        x = xe + 1;
      }
    }
    if (sp.axles) sp.axles.forEach(function (f) { wheels.push({ ax: yB + (yF - yB) * (1 - f), r: sp.r || 5 }); });
    var NS = 10, tw = 2.6, out = 0.7;
    // una rueda de eje y: centro (cx, zc), radio rr (alto rr × VK), tapa en yo, banda hasta yi. Tapa = el arte de la rueda
    // (cuadro de lado 2·rr centrado en la columna ux, fila vrow), oscurecida a luz `lt`
    function wheelY(cx, rr, zc, yo, yi, ux, vrow, lt) {
      var rz = rr * VK, uc = ux / w, vc = vrow / H2, ur = rr / w, vr = rr / H2, fl = yo < yi ? -1 : 1, i2;
      for (i2 = 0; i2 < NS; i2++) {
        var a0 = i2 / NS * Math.PI * 2, a1 = (i2 + 1) / NS * Math.PI * 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        var p0 = [cx + c0 * rr, yo, zc + s0 * rz], p1 = [cx + c1 * rr, yo, zc + s1 * rz];
        tri([cx, yo, zc], p0, p1, [uc, vc], [uc + c0 * ur * fl, vc - s0 * vr], [uc + c1 * ur * fl, vc - s1 * vr], lt);
        quad([p0[0], yo, p0[2]], [p1[0], yo, p1[2]], [p1[0], yi, p1[2]], [p0[0], yi, p0[2]], uvTire, 0.55 + 0.4 * Math.max(0, (s0 + s1) / 2));   // banda de caucho
      }
    }
    wheels.forEach(function (wh) {
      var rr = wh.r, rz = rr * VK, i2, a0, a1;
      if (wh.ax !== undefined) {   // eje a lo largo de x (vehículo de punta): ruedas en los costados oeste y este, caucho liso
        var yc = wh.ax, xs = [[cL - ax - out, cL - ax + tw, -1], [cR + 1 - ax + out, cR + 1 - ax - tw, 1]];
        xs.forEach(function (q) {
          for (i2 = 0; i2 < NS; i2++) {
            a0 = i2 / NS * Math.PI * 2; a1 = (i2 + 1) / NS * Math.PI * 2;
            var p0 = [q[0], yc + Math.cos(a0) * rr, rz + Math.sin(a0) * rz], p1 = [q[0], yc + Math.cos(a1) * rr, rz + Math.sin(a1) * rz];
            tri([q[0], yc, rz], p0, p1, [uvTire[0], uvTire[1]], [uvTire[0], uvTire[1]], [uvTire[2], uvTire[3]], q[2] > 0 ? 0.62 : 0.8);
            quad([q[0], p0[1], p0[2]], [q[0], p1[1], p1[2]], [q[1], p1[1], p1[2]], [q[1], p0[1], p0[2]], uvTire, 0.6 + 0.35 * Math.max(0, Math.sin((a0 + a1) / 2)));
          }
        });
        return;
      }
      wheelY(wh.cx - ax, rr, rz, yF + out, yF - tw, wh.cx, rBot + 1 - rr, 1);       // lado de la calle (de frente)
      wheelY(wh.cx - ax, rr, rz, yB - out, yB + tw, wh.cx, rBot + 1 - rr, 0.5);     // lado de atrás
    });
    if (sp.up) {   // volcada: ruedas que miran al cielo (corridas opacas en las primeras filas), medio hundidas en la panza, de los dos lados
      var zUp = zMax;
      for (x = cL; x <= cR;) {
        if (!(op(x, rTop) || op(x, rTop + 1))) { x++; continue; }
        var xu = x; while (xu + 1 <= cR && (op(xu + 1, rTop) || op(xu + 1, rTop + 1))) xu++;
        if (xu - x + 1 >= 3) {
          var cu = (x + xu + 1) / 2, ru = sp.r || 5;
          wheelY(cu - ax, ru, zUp + ru * VK * 0.35, yF - 2.5, yF - 2.5 - tw, cu, rTop + ru, 1);
          wheelY(cu - ax, ru, zUp + ru * VK * 0.35, yB + 2.5, yB + 2.5 + tw, cu, rTop + ru, 0.7);
          wheels.push({ up: 1 });
        }
        x = xu + 1;
      }
    }
    var t = newTex(c2); texList.push(t);
    e = { gen: gen, key: key, v: new Float32Array(V), n: V.length / 6, tex: t, zMax: zMax, x0: cL - ax, x1: cR + 1 - ax, yF: yF + (wheels.length ? out : 0), yB: yB - (wheels.length ? out : 0), runs: runs, wheels: wheels.length };
    if (SOL) SOL.set(s, e); else s.__isoSol = e;
    return e;
  }
  function solidVerts(out, o, so, x, y, a, z) {
    var v = so.v; z = z || 0;
    for (var i = 0; i < so.n; i++) {
      var j = i * 6, px = x + v[j], py = y + v[j + 1], pz = z + v[j + 2], sh = v[j + 5];
      out[o++] = px; out[o++] = py; out[o++] = pz; out[o++] = px; out[o++] = py; out[o++] = pz;
      out[o++] = v[j + 3]; out[o++] = v[j + 4]; out[o++] = sh; out[o++] = sh; out[o++] = sh; out[o++] = a; out[o++] = -1;
    }
    return o;
  }
  // sombra del sol de un sólido: cada tramo (caja x0..x1 × yb..yf, alto z) barrido hacia S × z × len; casco convexo en abanico
  function solidShadowVerts(out, o, sd, S, len, col) {
    var runs = sd.so.runs, sz = (sd.z || 0) + (RL ? 1 : 0.2);
    for (var k = 0; k < runs.length && o < out.length - 200; k++) {
      var r = runs[k], dx = S[0] * r.z * len, dy = S[1] * r.z * len, X = sd.x, Y = sd.y;
      var pts = [[X + r.x0, Y + r.yb], [X + r.x1, Y + r.yb], [X + r.x1, Y + r.yf], [X + r.x0, Y + r.yf]];
      for (var q = 0; q < 4; q++) pts.push([pts[q][0] + dx, pts[q][1] + dy]);
      var hl = hull(pts);
      for (var t = 1; t + 1 < hl.length; t++) {
        o = vtx(out, o, hl[0][0], hl[0][1], sz, col); o = vtx(out, o, hl[t][0], hl[t][1], sz, col); o = vtx(out, o, hl[t + 1][0], hl[t + 1][1], sz, col);
      }
    }
    return o;
  }
  function hull(pts) {   // cadena monótona (pocos puntos)
    pts = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    function cr(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    var lo = [], up = [], i;
    for (i = 0; i < pts.length; i++) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], pts[i]) <= 0) lo.pop(); lo.push(pts[i]); }
    for (i = pts.length - 1; i >= 0; i--) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], pts[i]) <= 0) up.pop(); up.push(pts[i]); }
    lo.pop(); up.pop(); return lo.concat(up);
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
    var vx = Math.cos(ang), vy = Math.sin(ang), e = C.elev * Math.PI / 180;
    var sx = vx * C.r[0] + vy * C.r[1], su = (vx * C.r[1] - vy * C.r[0]) * Math.sin(e), l = Math.hypot(sx, su) || 1;
    return [sx / l, su / l];
  }
  function addSlash(p, w) {
    var ang = typeof p.aimAng === 'number' ? p.aimAng : (ACH.ent.facingAng ? ACH.ent.facingAng(p) : 0), now = performance.now();
    slashAlt = now - lastSlash < 650 ? -slashAlt : 1; lastSlash = now;
    var f = screenDir(ang), Bv = [-f[1], f[0]];
    if (Bv[1] < -0.05 || (Math.abs(Bv[1]) <= 0.05 && slashAlt < 0)) Bv = [-Bv[0], -Bv[1]];   // la panza del tajo, hacia arriba (o a un lado, alternando)
    var reach = (w && w.range) ? Math.max(18, Math.min(34, w.range)) : 24;
    var mv = w && w.mv, k = 0.42, dir = slashAlt;
    if (mv === 'bat') { var rt = screenDir(ang + Math.PI / 2 * (w.side || 1)); dir = Bv[0] * rt[0] + Bv[1] * rt[1] > 0 ? 1 : -1; }   // esgrima.js: sale de su lado
    else if (mv === 'katana') { Bv = [0, 1]; if (Math.abs(f[0]) < 0.35) Bv = [f[1] > 0 ? -0.5 : 0.5, 0.87]; k = 0.95; dir = 1; reach += 3; }   // de arriba abajo, alto
    else if (mv === 'estocada') { k = 0.05; dir = 1; reach += 6; }   // casi una línea
    slashes.push({ f: f, b: Bv, dir: dir, t0: now, reach: reach, k: k, vert: Math.abs(f[1]) > Math.abs(f[0]) });
    if (slashes.length > 4) slashes.shift();
  }
  function slashVerts(out, o, s, now, px, py, pz) {
    var age = (now - s.t0) / 1000; if (age >= P.slashT) return o;
    var prog = Math.min(1, age / P.slashSweep), fade = age < P.slashSweep ? 1 : 1 - (age - P.slashSweep) / (P.slashT - P.slashSweep);
    var Rx = s.reach, Ry = s.reach * (s.k || 0.42), cz = P.slashZ, N = 20;
    // centro: el pecho (sobre los pies, en el plano de la pantalla), un poco hacia adelante
    var cx = px + C.u[0] * cz + (C.r[0] * s.f[0] + C.u[0] * s.f[1]) * Rx * 0.18, cy = py + C.u[1] * cz + (C.r[1] * s.f[0] + C.u[1] * s.f[1]) * Rx * 0.18, czz = C.u[2] * cz + C.u[2] * s.f[1] * Rx * 0.18;
    function at(th, k) {   // punto del arco (th: π = atrás, π/2 = la panza, 0 = adelante), k = radio relativo
      var a = Math.cos(th) * Rx * k, b = Math.sin(th) * Ry * (0.55 + 0.45 * k);
      var sx = s.f[0] * a + s.b[0] * b, sy = s.f[1] * a + s.b[1] * b;
      return [cx + C.r[0] * sx + C.u[0] * sy, cy + C.r[1] * sx + C.u[1] * sy, (pz || 0) + Math.max(0.5, czz + C.r[2] * sx + C.u[2] * sy)];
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
  var LU = new Float32Array(NL * 4), LC = new Float32Array(NL * 3), LZ = new Float32Array(NL), AMB = [1, 1, 1], LUP = { brUp: true };
  // tableros de los puentes para el manto (u_dk*): hasta 4
  var DK = new Float32Array(16), DKZ = new Float32Array(4), DKM = new Float32Array(4);
  function deckMask(p) {
    for (var i = 0; i < 4; i++) {
      var d = RL && RL.decks[i]; DKM[i] = 0; if (!d || !d.mask) continue;
      DK[i * 4] = d.mask[0]; DK[i * 4 + 1] = d.mask[1]; DK[i * 4 + 2] = d.mask[2]; DK[i * 4 + 3] = d.mask[3];
      DKZ[i] = d.z; DKM[i] = d.both ? (p && p.brUp ? 1 : 2) : 1;
    }
  }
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
      LU[i * 4] = lg.x; LU[i * 4 + 1] = lg.y; LU[i * 4 + 2] = rad; LU[i * 4 + 3] = s; LZ[i] = RL ? zAt(lg.x, lg.y, LUP) : 0;
      LC[i * 3] = col[0]; LC[i * 3 + 1] = col[1]; LC[i * 3 + 2] = col[2];
    }
  }
  function setShared(pr) {
    var U = pr.U;
    gl.uniformMatrix4fv(U.u_mvp, false, C.mvp);
    if (U.u_amb) gl.uniform3f(U.u_amb, AMB[0], AMB[1], AMB[2]);
    if (U.u_L) gl.uniform4fv(U.u_L, LU);
    if (U.u_LC) gl.uniform3fv(U.u_LC, LC);
    if (U.u_LZ) gl.uniform1fv(U.u_LZ, LZ);
    if (U.u_dk) { gl.uniform4fv(U.u_dk, DK); gl.uniform1fv(U.u_dkz, DKZ); gl.uniform1fv(U.u_dkm, DKM); }
    var fk = 1 - 0.45 * ACH.render.iso.nightT();   // de noche la niebla también se oscurece
    if (U.u_fogCol) gl.uniform3f(U.u_fogCol, P.fogCol[0] * fk, P.fogCol[1] * fk, P.fogCol[2] * fk);
    if (U.u_fog) gl.uniform3f(U.u_fog, P.fogNear * C.zoom, P.fogFar * C.zoom, 1);
    if (U.u_target) gl.uniform2f(U.u_target, C.tx, C.ty);
    if (U.u_sun) gl.uniform4f(U.u_sun, SUN[0], SUN[1], SUN[2], SUN[3]);
    if (U.u_camR) gl.uniform2f(U.u_camR, C.r[0], C.r[1]);
    if (U.u_camB) gl.uniform2f(U.u_camB, -C.r[1], C.r[0]);
    if (U.u_ao) gl.uniform1f(U.u_ao, P.wallAO);
    if (U.u_det) { gl.uniform1f(U.u_det, detail()); gl.uniform3f(U.u_sunW, SUNW[0], SUNW[1], SUNW[2]); gl.uniform1f(U.u_sunK, 1 - 0.85 * ACH.render.iso.nightT()); gl.uniform1f(U.u_smp, 0); }
  }
  // v6: el detalle del suelo y las paredes (y el filtro lineal del suelo): con «Realismo» y gráficos que no sean «clásico»
  // (el nivel ELEGIDO de postfx.js, no el activo: con la vista 3D la lente 2D no corre y level() dice «clasico»). Se mira cada ½ s.
  var detT = -1e9, detV = 1, COARSE = false;
  try { COARSE = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); if (COARSE) { P.arq = 1; P.arqMax = 3000; } } catch (eCo) { /* sin matchMedia */ }
  function slowGL() { try { return window.sessionStorage.getItem('ach.gfx.lento') === '1'; } catch (e) { return false; } }
  function detail() {
    if (!P.real || !P.detail) return 0;
    if (FP) return 1;   // primera persona realista: el detalle lo decide agreste.js
    var now = performance.now();
    if (now - detT > 500) {
      detT = now; var lv = 'alto';
      try { var st = ACH.postfx && ACH.postfx.stats ? ACH.postfx.stats() : null; if (st && st.chosen) lv = st.chosen; } catch (e) { lv = 'alto'; }
      detV = lv === 'clasico' ? 0 : (lv === 'medio' ? 0.75 : 1);
      // la bajada automática de postfx.js mide su lente 2D, que aquí no corre: no puede dejar esta vista sin detalle (AGRESTE.md «Calidad»).
      // La primera persona se regula sola (pace() de agreste.js); la isométrica baja como mucho a «medio».
      if (st && st.auto && detV < 0.75 && !COARSE && !slowGL()) detV = 0.75;
    }
    return detV;
  }
  // el sol en el plano de las tarjetas (para el relieve) y la dirección de las sombras en el suelo
  var SUN = [0, 0.5, 0.86, 1], SDIR = [0.41, 0.91];
  function sunFor(nt) {
    var l = Math.hypot(P.sunDir[0], P.sunDir[1]) || 1, e = P.sunElev * Math.PI / 180;
    SDIR = [P.sunDir[0] / l, P.sunDir[1] / l];
    var Lw = [-SDIR[0] * Math.cos(e), -SDIR[1] * Math.cos(e), Math.sin(e)];
    var x = Lw[0] * C.r[0] + Lw[1] * C.r[1] + Lw[2] * C.r[2], y = Lw[0] * C.u[0] + Lw[1] * C.u[1] + Lw[2] * C.u[2], z = -(Lw[0] * C.f[0] + Lw[1] * C.f[1] + Lw[2] * C.f[2]);
    SUN = [x, y, z, 1 - 0.85 * nt];
    SUNW = Lw;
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
  var BOXA = new Float32Array(MAXBOX), lastT = 0, stats = { cards: 0, slots: 0, ms: 0, faded: 0, draws: 0, frames: 0, stripMiss: 0 };
  function sizeCanvas() {
    var r = cv.getBoundingClientRect(), dpr = Math.min(P.dprMax, window.devicePixelRatio || 1);
    var w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
    var qs = RO ? ACH.agreste.orbitScale() : FP && FP.scale ? FP.scale : 1; if (qs !== 1) { w = Math.max(2, Math.round(w * qs)); h = Math.max(2, Math.round(h * qs)); }   // resolución automática de agreste.js (> 1 = supermuestreo)
    var mxW = RO ? ACH.agreste.P.maxW : FP && FP.maxW ? FP.maxW : P.maxW; if (w > mxW) { h = Math.round(h * mxW / w); w = mxW; }
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  }
  function dirOnScreen(d) {   // la dirección del mundo → la del sprite según el giro de la cámara (cada 90°)
    var k = Math.round(C.yaw / 90), order = ['up', 'right', 'down', 'left'], i = order.indexOf(d);
    if (i < 0 || !k) return d;
    return order[((i - k) % 4 + 4) % 4];
  }
  // ---------------- Movimiento suave (ISO3D.md «Movimiento suave») ----------------
  // El juego avanza a pasos fijos de 1/60 s y la pantalla refresca a su ritmo (60, 120, 144 Hz…, con cuadros que llegan
  // un poco antes o después): unas veces cabe un paso entre dos cuadros, otras cero o dos. Dibujar la posición del último
  // paso tal cual hace que todo avance a tirones. Aquí: antes de cada paso (game.js onPreStep) se guarda dónde estaba cada
  // cosa que se mueve; al dibujar se la pone, solo mientras dura el cuadro, entre ese punto y el actual según G.alpha.
  var SM = { loose: [], cur: [] };
  function smoothEnts(G) {
    var out = [], i, n = G.npcs;
    if (G.player) out.push(G.player);
    if (ACH.coche && ACH.coche.on()) out.push(ACH.coche.v().pr);
    if (G.zombies) for (i = 0; i < G.zombies.length; i++) out.push(G.zombies[i]);
    if (n && n.dogs) for (i = 0; i < n.dogs.length; i++) out.push(n.dogs[i]);
    if (n && n.birds) for (i = 0; i < n.birds.length; i++) out.push(n.birds[i]);
    if (G.cats) for (i = 0; i < G.cats.length; i++) out.push(G.cats[i]);
    if (G.titina) out.push(G.titina);
    for (i = 0; i < SM.loose.length; i++) out.push(SM.loose[i]);   // lo suelto que vino en la escena del cuadro anterior (jefes, NPC, proyectiles…)
    return out;
  }
  var RO = false;   // este cuadro (de afuera) lo pinta agreste.js
  var FP = null;   // primera persona realista (agreste.js): la cámara del cuadro en curso; null = vista isométrica
  function smoothSnap(G) {
    if (!P.smooth || !active()) return;
    var L = smoothEnts(G), n = G.simN || 0;
    for (var i = 0; i < L.length; i++) { var e = L[i]; if (e && typeof e.x === 'number' && typeof e.y === 'number') { e._smX = e.x; e._smY = e.y; e._smN = n; } }
  }
  function smoothOn(G) {
    SM.cur.length = 0;
    var a = G.alpha; if (!P.smooth || !(a >= 0 && a < 1)) return;
    var L = smoothEnts(G), n = (G.simN || 0) - 1, mx = P.smoothMax * P.smoothMax;
    for (var i = 0; i < L.length; i++) {
      var e = L[i]; if (!e || e._smN !== n || e._smOn) continue;
      var x = e.x, y = e.y, dx = x - e._smX, dy = y - e._smY;
      if (typeof x !== 'number' || dx * dx + dy * dy > mx || (!dx && !dy)) continue;
      e._smOn = 1; SM.cur.push(e, x, y);
      e.x = e._smX + dx * a; e.y = e._smY + dy * a;
    }
  }
  function smoothOff() {
    var c = SM.cur;
    for (var i = 0; i < c.length; i += 3) { var e = c[i]; e.x = c[i + 1]; e.y = c[i + 2]; e._smOn = 0; }
    c.length = 0;
  }
  function frame(G) {
    smoothOn(G);
    try { frameIn(G); } finally { smoothOff(); dibujando = false; }
  }
  var dibujando = false;   // dentro de un cuadro de este motor (los ganchos de capa alta preguntan: casas())
  function frameIn(G) {
    dibujando = true;
    var t0 = performance.now(), R = ACH.render, ISO = R.iso, W = ACH.world, V = R.VIEW;
    ISO.tick(G); RO = !FP && real(); if (RO) ACH.agreste.orbitTick();
    if (!built || built.W !== W || built.ground !== R.layers().ground) { if (!buildWorld()) return; }
    ensureLayers(); sizeCanvas();
    // tiempo de verdad entre cuadros (no el reloj del juego, que avanza a saltos de 1/60 s): cámara, giros y fundidos sin tirones
    var now = t0 / 1000, dt = lastT ? Math.max(0, Math.min(0.1, now - lastT)) : 0; lastT = now;
    if (FP) fpCamera(G, FP); else { camRotate(dt); camUpdate(G, dt); }
    lightsFor(G);
    if (!FP) hookFx(); sunFor(ISO.nightT());
    var p = G.player, pz = zAt(p.x, p.y, p), pf = project(p.x, p.y, pz), pc = project(p.x, p.y, pz + 26);
    deckMask(p); C.pz = pz;

    // --- desvanecer cajas que tapan a Alexander: las que cortan de verdad la línea de la cámara a él (pies, pecho, cabeza y un margen a
    // los lados). Antes bastaba con que su rectángulo en pantalla lo rozara: las fachadas de al lado se iban y volvían al caminar
    var i, j, faded = 0;
    function corta(b, tx, ty, tz, m) {   // ¿el segmento ojo → punto cruza la caja (con margen m)?
      var E = C.eye, t0 = 0, t1 = 1, bz = b.zb || 0, lo = [b.x0 - m, b.y0 - m, bz], hi = [b.x1 + m, b.y1 + m, bz + b.h], D = [tx - E[0], ty - E[1], tz - E[2]];
      for (var k = 0; k < 3; k++) { if (Math.abs(D[k]) < 1e-6) { if (E[k] < lo[k] || E[k] > hi[k]) return false; continue; } var a = (lo[k] - E[k]) / D[k], c = (hi[k] - E[k]) / D[k]; if (a > c) { var q = a; a = c; c = q; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) return false; }
      return t0 < 0.999;
    }
    function tapa(b, p) {   // con histéresis: el margen es mayor si ya estaba desvanecida, así no parpadea en el borde
      if (p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1) return false;
      var m = b.a < 0.9 ? 9 : 3, r = C.r; if (Math.abs(p.x - (b.x0 + b.x1) / 2) > (b.x1 - b.x0) / 2 + C.dist || Math.abs(p.y - (b.y0 + b.y1) / 2) > (b.y1 - b.y0) / 2 + C.dist) return false;
      return corta(b, p.x, p.y, pz + 3, 0) || corta(b, p.x - r[0] * m, p.y - r[1] * m, pz + 15, 0) || corta(b, p.x + r[0] * m, p.y + r[1] * m, pz + 15, 0) || corta(b, p.x, p.y, pz + 30, 0);
    }
    casaIn = null;
    for (i = 0; i < CASAS.length; i++) { var K0 = CASAS[i]; if (p.x > K0.x0 && p.x < K0.x1 && p.y > K0.y0 && p.y < K0.y1 - 2) casaIn = K0; else { K0.a = K0.want === undefined ? 1 : K0.want; K0.want = tapa(K0, p) ? (RO ? P.realFade : P.fadeTo) : 1; } }
    BOXA[0] = 1;
    for (i = 1; i < BOX.length; i++) {
      var b = BOX[i], want = 1;
      if (FP) { b.a = 1; BOXA[i] = 1; continue; }   // desde los ojos nada se desvanece
      if (b.casa) {   // un edificio que se entra: con Alexander adentro se abren el techo y los muros del lado de la cámara; afuera, es un solo cuerpo
        if (casaIn === b.casa) {
          if (b.techo) want = 0;
          else if (b.muro) want = b.muro[0] * (C.eye[0] - C.tx) + b.muro[1] * (C.eye[1] - C.ty) > C.dist * 0.12 ? 0 : 1;
          else want = tapa(b, p) ? 0.12 : 1;
        } else want = b.casa.want;
        b.a += (want - b.a) * Math.min(1, dt * 8 + (dt <= 0 ? 1 : 0)); if (Math.abs(b.a - want) < 0.01) b.a = want;
        BOXA[i] = b.a; if (b.a < 0.995) faded++; continue;
      }
      if (b.dk && p.x > b.x0 - 8 && p.x < b.x1 + 8 && p.y > b.y0 - 12 && p.y < b.y1 + 20 && pz < b.dk.zAt(Math.max(b.x0, Math.min(b.x1, p.x))) - 12) want = RO ? P.realFade : P.fadeTo;   // Alexander bajo un puente: el tablero se desvanece
      else if (tapa(b, p)) want = RO ? P.realFade : P.fadeTo;
      b.a += (want - b.a) * Math.min(1, dt * 8 + (dt <= 0 ? 1 : 0));
      if (Math.abs(b.a - want) < 0.01) b.a = want;
      BOXA[i] = b.a; if (b.a < 0.995) faded++;
    }

    // --- escena: tarjetas
    var list = ISO.scene(G);
    SM.loose.length = 0;
    for (i = 0; i < list.length; i++) { var lo = list[i].loose; if (lo && typeof lo.x === 'number' && typeof lo.y === 'number') SM.loose.push(lo); }
    var cards = [], RAD = FP ? FP.far : (RO ? 760 : 640) * C.zoom, slotN = 0, SL = P.slot, perRow = Math.floor(P.atlas / SL), maxSlots = perRow * perRow;
    if (atlasUsed) { atlasG.setTransform(1, 0, 0, 1, 0, 0); atlasG.clearRect(0, 0, P.atlas, Math.min(P.atlas, atlasUsed)); }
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
    var flat = [], shadows = [], solids = [], chars = [], models = [], pools = [], M = M3(), frameId = stats.frames + 1;
    var faceA = null; try { faceA = ACH.ent && ACH.ent.facingAng ? ACH.ent.facingAng(p) : null; } catch (eF) { faceA = null; }
    function wndOf(z) { var mx = z._h0 = Math.max(z._h0 || 0, z.hp); return mx > 0 ? Math.max(z.vuelto ? 0.75 : 0, Math.min(1, 1 - z.hp / mx)) : 0; }   // heridas a la vista (agreste.js)
    function addModel(ps, x, y, zg, ch, extra) {
      var it = { mesh: ps.mesh, mats: ps.mats, atts: ps.atts || [], alpha: ps.alpha === undefined ? 1 : ps.alpha, flash: ps.flash || 0, tint: ps.tint || null,
        char: !!ch, shadow: ps.shadow !== false, gz: zg, x: x, y: y, h: ps.h || ps.mesh.max[2] };
      if (extra) for (var k in extra) it[k] = extra[k];
      models.push(it); return it;
    }
    VEHB.length = 0; var saveDir = p.dir; if (!FP) p.dir = playerLook(p, dt);
    for (i = 0; i < list.length; i++) {
      var e = list[i], ex = exOf(e), ey = eyOf(e);
      if (e.prop) {
        var pr = e.prop; if (!near(pr.x, pr.y)) continue;
        var s = ISO.curSpr(pr); if (!s || !s.width) continue;
        var sp = solidSpec(pr, s);
        if (M && progM && P.real && ACH.vehiculos3d) {   // VEHICULOS.md: carros, combis, mototaxis y tráileres modelados pieza por pieza
          if (pr.coche && ACH.coche) {   // los que se manejan: la misma malla, girada (coche.js)
            var mv = pr.coche, dv = ACH.coche.v() === mv, po = ACH.coche.pose(mv), vm3 = ACH.coche.mesh(mv, !!FP && dv && !(FP.tp > 0.3)), zm = zAt(po.x, po.y);
            if (vm3) {
              addModel({ mesh: vm3, mats: wmat(po.x, po.y, zm + po.z, mulM(rotZ(po.ang), mulM(rotY(po.pitch), rotX(po.roll)))) }, po.x, po.y, zm, false, { prop: pr, kind: 'veh', tall: true });
              var hL = vm3.max[0], hx = Math.abs(Math.cos(po.ang)) * hL + Math.abs(Math.sin(po.ang)) * vm3.max[1], hy = Math.abs(Math.sin(po.ang)) * hL + Math.abs(Math.cos(po.ang)) * vm3.max[1];
              if (FP && !dv) VEHB.push([po.x - hx, po.y - hy, zm, po.x + hx, po.y + hy, zm + vm3.max[2]]);
              if (!(FP && dv && !(FP.tp > 0.3))) for (var sk = -1; sk < 2; sk++) shadows.push({ x: po.x + Math.cos(po.ang) * hL * 0.55 * sk, y: po.y + Math.sin(po.ang) * hL * 0.55 * sk, z: zm, w: vm3.max[1] * 2.3, a: 0.62 });
              continue;
            }
          }
          var vh = ACH.vehiculos3d.model(pr, s);
          if (vh) {
            var zvh = zAt(pr.x, pr.y); addModel({ mesh: vh, mats: wmat(pr.x, pr.y, zvh, null) }, pr.x, pr.y, zvh, false, { prop: pr, kind: 'veh', tall: true }); if (FP) VEHB.push([pr.x + vh.min[0] - 2, pr.y + vh.min[1] - 2, zvh, pr.x + vh.max[0] + 2, pr.y + vh.max[1] + 2, zvh + vh.max[2] + 2]);
            shadows.push({ x: pr.x + (vh.min[0] + vh.max[0]) / 2, y: pr.y + (vh.min[1] + vh.max[1]) / 2, z: zvh, w: (vh.max[0] - vh.min[0]) * 1.02, a: 0.8 });
            continue;
          }
        }
        if (M) {   // v5: el prop como modelo 3D (bicis, carretillas, conos, árboles, postes, letreros…), apoyado en el suelo
          var pm = null; try { pm = M.prop(pr, s, !!sp); } catch (ePm) { pm = null; }
          if (pm && pm.mesh) {
            var zgp = zAt(pr.x, pr.y), mp = wmat(pr.x, pr.y, zgp, pm.m);
            addModel({ mesh: pm.mesh, mats: mp }, pr.x, pr.y, zgp, false, { prop: pr, tall: pm.tall, kind: pm.kind });
            if (pm.kind !== 'tree' && pm.kind !== 'thin' && pm.kind !== 'infl') shadows.push({ x: pr.x, y: pr.y - 1, z: zgp, w: Math.min(30, (pm.mesh.max[0] - pm.mesh.min[0]) * 0.95), a: 0.7 });
            continue;
          }
        }
        if (sp && M && progM) {   // v6: vehículo liso (si no es de los raros)
          var vm = vehModel(s, Math.round(Math.max(4, pr.fh || 0)), sp, /W$/.test(pr.k));
          if (vm) {
            var zv = zAt(pr.x, pr.y);
            addModel({ mesh: vm, mats: wmat(pr.x, pr.y, zv, null) }, pr.x, pr.y, zv, false, { prop: pr, kind: 'veh', tall: true });
            shadows.push({ x: pr.x + (vm.min[0] + vm.max[0]) / 2, y: pr.y + (vm.min[1] + vm.max[1]) / 2 + 1, z: zv, w: (vm.max[0] - vm.min[0]) * 1.05, a: 0.8 });
            continue;
          }
        }
        if (sp) {
          var so = solidOf(s, Math.round(Math.max(4, pr.fh || 0)), sp, /W$/.test(pr.k));
          if (so) { solids.push({ so: so, x: pr.x, y: pr.y, pr: pr, z: zAt(pr.x, pr.y) }); continue; }
        }
        var tx = texOf(s); if (!tx) continue;
        var ay0 = s.ay | 0, bot = bottomOf(s), zg = zAt(pr.x, pr.y);
        if (bot >= ay0 && bot - ay0 < 8) ay0 = bot + 1;   // ruedas o patas bajo los pies se enterrarían: se sube (una sombra horneada larga, no)
        cards.push({ tex: tx, uv: [0, 0, 1, 1], w: s.width, h: s.height, ax: s.ax | 0, ay: ay0, x: pr.x, y: pr.y, z: zg + (pr.lift || 0), feetDz: -(pr.lift || 0),
          align: P.propAlign, col: [1, 1, 1, 1], prop: pr, tall: !!(pr.tall || pr.tree || s.height > 40), thick: s.height > 40 ? 2 : 1, vol: 1 });
        continue;
      }
      if (FP && e.player && !M) continue;
      if (e.player && ACH.coche && ACH.coche.hidden()) continue;   // adentro del carro
      if (FP && e.loose && e.loose.a && e.loose.a === p && !(FP.tp > 0.3)) continue;   // lo pegado a Alexander (mojado, quemándose) no se ve desde sus ojos
      if (e.loose && e.loose.casa3d && CASAS.length) continue;   // techo con fachada de un edificio que se entra: es geometría (casasBuild)
      if (e.loose && e.loose.deck3d && RL && RL.decks.length) continue;   // el puente de Barranco: con relieve es geometría (deckSuspiros/deckPeatonal)
      if (typeof ex !== 'number' || (e.loose && e.loose.flat3d)) { flat.push(e); continue; }   // sin x (o un tablero caminable, flat3d: el puente de Barranco sin relieve): pegado al suelo
      if (!near(ex, ey)) continue;
      if (M) {   // v5: personajes y objetos sueltos como modelos 3D (si algo falla, la tarjeta de siempre)
        if (e.z && e.ghost) continue;   // el muerto recién caído: lo dibuja el bucle de cadáveres de abajo
        var ps = null, zge = RL ? zAt(ex, ey, entOf(e)) : 0; if (e.player && ACH.coche) zge += ACH.coche.lift();   // nadando o parado en el bote
        if (e.player) ps = M.alexPose(e.player, G, dt, zge, FP && typeof FP.body === 'number' ? FP.body : faceA);
        else if (e.z) ps = M.zombiePose(e.z, G, dt, zge);
        else if (e.dog) ps = M.dogPose(e.dog, G, dt, zge);
        else if (e.cat) ps = M.catPose(e.cat, G, dt, zge);
        else if (e.loose) {
          var zgl0 = RL ? zAt(ex, ey, null) : 0;
          var lr = M.loose(e, G, dt, (function (e2) { return function (g, cx, cy) { ISO.draw(g, e2, G, cx, cy); }; })(e), frameId, zgl0);
          if (lr && lr.none) continue;
          if (lr && lr.pose) { addModel(lr.pose, ex, ey, zgl0, true, lr.pose.zom ? { zom: true } : null); if (lr.pose.shadow) shadows.push({ x: ex, y: ey, z: zgl0, w: 14 }); continue; }   // v6: NPC con etiqueta m3d
          if (lr && lr.mesh) {
            var zgl = RL ? zAt(ex, ey, null) : 0, lm = lr.face ? mulM(rotZ(Math.atan2(C.r[1], C.r[0])), lr.m) : lr.m;
            addModel({ mesh: lr.mesh, mats: wmat(ex, ey, zgl, lm), shadow: lr.shadow }, ex, ey, zgl, true);
            if (lr.shadow) shadows.push({ x: ex, y: ey, z: zgl, w: Math.min(16, (lr.mesh.max[0] - lr.mesh.min[0]) * 0.8), a: 0.7 });
            continue;
          }
        }
        if (ps) {
          addModel(ps, ex, ey, zge, true, e.player ? { player: true, hide: !!FP && !(FP.tp > 0.3 && !FP.hide) } : e.z && !e.z.social ? { zom: true, wnd: wndOf(e.z) } : null);
          if (ps.shadow && !(FP && e.player && !(FP.tp > 0.3))) shadows.push({ x: ex, y: ey, z: zge, w: e.dog ? 16 : (e.z && e.z.type === 'escolar') ? 11 : 14 });
          continue;
        }
      }
      if (FP && e.player) continue;
      (function (e) {
        var c = slotCard(ex, ey, function (g, cx, cy) { ISO.draw(g, e, G, cx, cy); }, 0);
        if (!c) return;
        c.vol = 1; c.z = RL ? zAt(ex, ey, entOf(e)) : 0;
        if (e.player || e.z || e.dog || e.cat) {
          var invis = e.player && ISO.invisible(e.player), dead = (e.player && e.player.hp <= 0) || (e.z && e.ghost);
          if (!invis && !dead) { shadows.push({ x: ex, y: ey, z: c.z, w: e.dog ? 16 : (e.z && e.z.type === 'escolar') ? 11 : 14 }); chars.push(c); c.thick = P.thick; c.lit = -2; }
        }
        if (e.player) { c.player = true; c.turn = C.pturn || 0; }
      })(e);
    }
    p.dir = saveDir;
    // v5: cadáveres 3D (se tumban; render.js no los pinta en el suelo: ISO.m3frame)
    if (M && M.corpses()) {
      for (i = 0; i < G.zombies.length; i++) {
        var zd = G.zombies[i];
        if (zd.state !== 'muerto' || !(zd.deadT < 10) || !near(zd.x, zd.y)) continue;
        var zgd = RL ? zAt(zd.x, zd.y, zd) : 0, pd = M.zombiePose(zd, G, dt, zgd);
        if (!pd) continue;
        addModel(pd, zd.x, zd.y, zgd, true, { zom: true, wnd: zd.tendido ? 0.3 : 1 }); zd._m3f = frameId;
        if (zd.deadT > 0.25 && !zd.noBlood) pools.push({ x: zd.x - 3, y: zd.y + 1, z: zgd, w: Math.min(22, 6 + zd.deadT * 30), a: 0.62 * pd.alpha });
      }
    }
    ISO.m3frame = M ? frameId : -1;
    // aves y Titina en vuelo
    var fl = ISO.fliers(G);
    for (i = 0; i < fl.length; i++) {
      if (!near(fl[i].x, fl[i].y)) continue;
      if (M && fl[i].bird) {
        var fzb = RL ? zAt(fl[i].x, fl[i].y) : 0, pb = M.birdPose(fl[i].bird, G, dt, fzb, fl[i].kind);
        if (pb) { if (fl[i].alpha !== undefined) pb.alpha = fl[i].alpha; addModel(pb, fl[i].x, fl[i].y, fzb, true); shadows.push({ x: fl[i].x, y: fl[i].y, z: fzb, w: 7, a: 0.6 }); continue; }
      }
      var fc = slotCard(fl[i].x, fl[i].y, fl[i].draw, 0), fz = RL ? zAt(fl[i].x, fl[i].y) : 0; if (fc) fc.z = fz;
      shadows.push({ x: fl[i].x, y: fl[i].y, z: fz, w: 7, a: 0.6 });
    }
    stats.slots = slotN;

    // --- capas planas (en px de mundo, centradas un poco hacia adelante de la cámara)
    var ox = Math.round(C.tx - OVW / 2), oy = Math.round(C.ty - OVH / 2 - 40); UP.ox = ox; UP.oy = oy; WORDS.length = 0;
    // las capas van pegadas al mundo: se repintan cuadro por medio y mientras tanto sirven las de antes, en su sitio
    var fresh = !ovLast || (stats.frames & 1) === 0 || ovLast.fp !== !!FP || Math.abs(ox - ovLast.x) > 60 || Math.abs(oy - ovLast.y) > 60;
    if (!fresh) { ox = ovLast.x; oy = ovLast.y; UP.ox = ox; UP.oy = oy; } else {
    ovLast = { x: ox, y: oy, fp: !!FP };
    ovG.setTransform(1, 0, 0, 1, 0, 0); ovG.clearRect(0, 0, OVW, OVH); ovG._n = 0;
    UP.on = true; UP.th = Math.atan2(C.r[1], C.r[0]); UP.sy = 1 / Math.max(0.3, Math.sin(C.elev * Math.PI / 180));
    try { ISO.ground(ovG, G, ox, oy); } catch (eG) { warnOnce('ground', eG); }
    for (i = 0; i < flat.length; i++) ISO.draw(ovG, flat[i], G, ox, oy);
    topG.setTransform(1, 0, 0, 1, 0, 0); topG.clearRect(0, 0, OVW, OVH); topG._n = 0;
    UP.on = true; UP.th = Math.atan2(C.r[1], C.r[0]); UP.sy = 1 / Math.max(0.3, Math.sin(C.elev * Math.PI / 180));
    if (!FP) { try { ISO.top(topG, G, ox, oy); } catch (eT) { warnOnce('top', eT); } }
    UP.on = false;
    uploadOv(ovT, ovG); if (!FP) uploadOv(topT, topG);
    }
    var used = Math.ceil(slotN / perRow) * SL; if (used) uploadRows(atlasT, atlasC, Math.min(P.atlas, used)); atlasUsed = used;
    if (FP) {   // primera persona realista: el resto del cuadro (cielo, sombras del sol, vegetación, manos, atmósfera) lo dibuja agreste.js
      stats.draws = 0;
      ACH.agreste.draw(X3(), G, FP, { cards: cards, solids: solids, models: models, shadows: shadows, pools: pools, ox: ox, oy: oy, pz: pz, dt: dt, now: now });
      stats.models = models.length; stats.cards = cards.length; stats.solids = solids.length; stats.faded = 0; stats.ms = performance.now() - t0; stats.frames++;
      return;
    }

    // --- desvanecer props altos que tapan a Alexander
    for (i = 0; i < cards.length; i++) {
      var cd = cards[i]; if (!cd.prop || !cd.tall) continue;
      var pr2 = cd.prop, fz0 = (cd.z || 0) + (cd.feetDz || 0), fp = project(cd.x, cd.y, fz0), wantA = 1;
      if (fp.d < pf.d - 3) {
        var hw = (cd.w / 2) * (C.lw / (2 * C.th * C.aspect * fp.d)) * 1.0, top = project(cd.x, cd.y, fz0 + cd.ay * 0.9);
        var lx0 = fp.x - hw, lx1 = fp.x + hw, ly0 = Math.min(top.y, fp.y), ly1 = Math.max(top.y, fp.y);
        if (pc.x > lx0 && pc.x < lx1 && pc.y > ly0 && pc.y < ly1) wantA = pr2.tree ? 0.45 : 0.55;
      }
      if (pr2._isoA === undefined) pr2._isoA = 1;
      pr2._isoA += (wantA - pr2._isoA) * Math.min(1, dt * 8);
      if (Math.abs(pr2._isoA - wantA) < 0.01) pr2._isoA = wantA;
      cd.col = [1, 1, 1, pr2._isoA];
    }
    // --- v5: desvanecer modelos altos (árboles, postes) que tapan a Alexander
    for (i = 0; i < models.length; i++) {
      var md = models[i]; if (!md.prop || !md.tall) continue;
      var mm = md.mats, mn = md.mesh.min, mx = md.mesh.max, bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9, bdm = 1e9, wantM = 1;
      for (j = 0; j < 8; j++) {
        var lx = j & 1 ? mx[0] : mn[0], ly = j & 2 ? mx[1] : mn[1], lz = j & 4 ? mx[2] : mn[2];
        var q3 = project(mm[0] * lx + mm[4] * ly + mm[8] * lz + mm[12], mm[1] * lx + mm[5] * ly + mm[9] * lz + mm[13], mm[2] * lx + mm[6] * ly + mm[10] * lz + mm[14]);
        bx0 = Math.min(bx0, q3.x); bx1 = Math.max(bx1, q3.x); by0 = Math.min(by0, q3.y); by1 = Math.max(by1, q3.y); bdm = Math.min(bdm, q3.d);
      }
      var fpM = project(md.x, md.y, md.gz);
      if (fpM.d < pf.d - 3 && pc.x > bx0 && pc.x < bx1 && pc.y > by0 && pc.y < by1) wantM = md.kind === 'tree' ? 0.42 : 0.5;
      var prM = md.prop; if (prM._isoA === undefined) prM._isoA = 1;
      prM._isoA += (wantM - prM._isoA) * Math.min(1, dt * 8);
      if (Math.abs(prM._isoA - wantM) < 0.01) prM._isoA = wantM;
      md.alpha = prM._isoA;
    }
    // --- desvanecer sólidos (vehículos) del lado de la cámara que tapan a Alexander
    for (i = 0; i < solids.length; i++) {
      var sd = solids[i], so2 = sd.so, pr3 = sd.pr, wantS = 1;
      if (sd.y + so2.yF > p.y - 2) {
        var sx0 = 1e9, sy0 = 1e9, sx1 = -1e9, sy1 = -1e9, sdm = 1e9, xs = [sd.x + so2.x0, sd.x + so2.x1], ys = [sd.y + so2.yB, sd.y + so2.yF], zs = [sd.z || 0, (sd.z || 0) + so2.zMax];
        for (j = 0; j < 8; j++) { var q2 = project(xs[j & 1], ys[(j >> 1) & 1], zs[j >> 2]); sx0 = Math.min(sx0, q2.x); sx1 = Math.max(sx1, q2.x); sy0 = Math.min(sy0, q2.y); sy1 = Math.max(sy1, q2.y); sdm = Math.min(sdm, q2.d); }
        if (pc.x > sx0 && pc.x < sx1 && pc.y > sy0 && pc.y < sy1 && sdm < pf.d - 2) wantS = 0.42;
      }
      if (pr3._isoA === undefined) pr3._isoA = 1;
      pr3._isoA += (wantS - pr3._isoA) * Math.min(1, dt * 8);
      if (Math.abs(pr3._isoA - wantS) < 0.01) pr3._isoA = wantS;
      sd.a = pr3._isoA;
    }

    // lo que va encima de todo: la estela del guitarrazo (aditiva) y la capa de efectos
    function fxPass() {
      gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.uniform1f(progC.U.u_cut, 0.0);
      var nowR = performance.now(), oF = 0;
      slashes = slashes.filter(function (s) { return (nowR - s.t0) / 1000 < P.slashT; });
      for (var iF = 0; iF < slashes.length; iF++) oF = slashVerts(CV, oF, slashes[iF], nowR, p.x, p.y, pz);
      if (oF) { gl.blendFunc(gl.SRC_ALPHA, gl.ONE); drawCards(oF, whiteT); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
      gl.uniform1f(progC.U.u_cut, 0.01);
      drape(topT, 2, ox, oy);   // la capa de efectos, sin profundidad, sobre el suelo y los tableros
      gl.depthMask(true);
    }
    function uiPass() {   // ganchos de pantalla (barra del jefe, avisos) en un lienzo 2D lógico encima; la cámara 2D equivalente pone a Alexander donde se ve
      if (ui.width !== V.w || ui.height !== V.h) { ui.width = V.w; ui.height = V.h; }
      uiG.setTransform(1, 0, 0, 1, 0, 0); uiG.clearRect(0, 0, V.w, V.h); uiG.imageSmoothingEnabled = false;
      try { ISO.screen(uiG, G, Math.round(p.x - pf.x), Math.round(p.y - pf.y)); } catch (eS) { warnOnce('screen', eS); }
      stats.models = models.length;
      stats.cards = cards.length; stats.solids = solids.length; stats.faded = faded; stats.ms = performance.now() - t0; stats.frames++;
    }
    if (RO) {   // vistas de afuera realistas (AGRESTE.md): el mismo dibujo que la primera persona, con esta cámara
      stats.draws = 0;
      ACH.agreste.draw(X3(), G, ACH.agreste.orbit(C, G, dt), { cards: cards, solids: solids, models: models, shadows: shadows, pools: pools, ox: ox, oy: oy, pz: pz, dt: dt, now: now, faded: faded, fx: fxPass });
      uiPass(); return;
    }

    // --- GL
    var ppL = ppBegin();   // v6: con posproceso, la escena va a un lienzo aparte (ppEnd la pasa a la pantalla)
    gl.viewport(0, 0, cv.width, cv.height);
    gl.clearColor(P.fogCol[0], P.fogCol[1], P.fogCol[2], 1); gl.clearDepth(1); gl.clearStencil(0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
    gl.activeTexture(gl.TEXTURE0);
    stats.draws = 0;
    // 1. mundo opaco
    gl.useProgram(progW.p); setShared(progW); gl.uniform1i(progW.U.u_tex, 0); gl.uniform4fv(progW.U.u_boxA, BOXA);
    gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform1f(progW.U.u_pass, 0); gl.uniform1f(progW.U.u_mode, 0); gl.uniform1f(progW.U.u_cut, 0);
    drawMesh(meshS, sTex); drawMesh(meshG, gTex); drawMesh(meshT, gTex); drawMesh(meshI, sTex);
    gl.uniform1f(progW.U.u_cut, 0.5); drawMesh(meshX, sTex); gl.uniform1f(progW.U.u_cut, 0);
    // 2. capa del suelo y sombras (sin escribir profundidad)
    gl.useProgram(progC.p); setShared(progC); gl.uniform1i(progC.U.u_tex, 0); gl.uniform1f(progC.U.u_lift, P.entLift * ISO.nightT());
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.uniform1f(progC.U.u_bias, 0.00002); gl.uniform1f(progC.U.u_cut, 0.01);
    // la capa del suelo, como manto sobre la malla del suelo (y los tableros): sigue las pendientes y los puentes
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -4);
    drape(ovT, 1, ox, oy);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    var o = 0, zl = RL ? 1 : 0;
    for (i = 0; i < shadows.length && o < CV.length - 100; i++) {
      var sh = shadows[i], sw = sh.w;
      o = flatVerts(CV, o, sh.x - sw / 2, sh.y - sw * 0.22, sh.x + sw / 2, sh.y + sw * 0.22, (sh.z || 0) + 0.25 + zl, [0, 0, 1, 1], [0, 0, 0, P.shadow * (sh.a || 1)], 1);
    }
    for (i = 0; i < solids.length && o < CV.length - 100; i++) {   // sombra de contacto bajo vehículos y carretillas
      var so3 = solids[i].so, ex0 = solids[i].x + so3.x0, ex1 = solids[i].x + so3.x1, ey0 = solids[i].y + so3.yB, ey1 = solids[i].y + so3.yF, mx = 3 + (ex1 - ex0) * 0.06, my = 2.5;
      o = flatVerts(CV, o, ex0 - mx, ey0 - my, ex1 + mx, ey1 + my, (solids[i].z || 0) + 0.22 + zl, [0, 0, 1, 1], [0, 0, 0, P.solidAO * (solids[i].a === undefined ? 1 : solids[i].a)], 1);
    }
    for (i = 0; i < pools.length && o < CV.length - 100; i++) {   // charco bajo los cadáveres 3D
      var bp = pools[i];
      o = flatVerts(CV, o, bp.x - bp.w / 2, bp.y - bp.w * 0.3, bp.x + bp.w / 2, bp.y + bp.w * 0.3, (bp.z || 0) + 0.2 + zl, [0, 0, 1, 1], [0.32, 0.02, 0.04, bp.a], 1);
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
    o = 0;   // sombras del sol de los sólidos (mismo stencil: donde ya hay sombra no se repite)
    if (sunA > 0.03) for (i = 0; i < solids.length && o < CV.length - 400; i++) o = solidShadowVerts(CV, o, solids[i], SDIR, P.shadowLen, [sc[0], sc[1], sc[2], sunA * (solids[i].a === undefined ? 1 : solids[i].a)]);
    drawCards(o, whiteT);
    if (M && models.length) {   // v5: la sombra de cada modelo, su propia malla aplastada en el suelo (sol de día, el poste de noche)
      gl.useProgram(progM.p); setSharedM(); gl.uniform1f(progM.U.u_shadow, 1);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2);
      for (i = 0; i < models.length; i++) {
        var mo = models[i]; if (!mo.shadow || mo.alpha < 0.2) continue;
        if (nt > 0.05 && mo.char) {
          var bestM = null, bkM = 0;
          for (j = 0; j < NL; j++) {
            if (LU[j * 4 + 3] <= 0) continue;
            var mdx = mo.x - LU[j * 4], mdy = mo.y - LU[j * 4 + 1], mdl = Math.hypot(mdx, mdy), kqm = (1 - mdl / (LU[j * 4 + 2] * 1.25)) * Math.min(1.2, LU[j * 4 + 3]);
            if (kqm > bkM && mdl > 2) { bkM = kqm; bestM = [mdx / mdl, mdy / mdl, mdl / LU[j * 4 + 2]]; }
          }
          if (bestM && bkM > 0.05) { gl.uniform3f(progM.U.u_sd, bestM[0], bestM[1], 0.3 + 0.6 * Math.min(1, bestM[2])); gl.uniform4f(progM.U.u_shCol, sc[0], sc[1], sc[2], P.lampShadowA * Math.min(1, bkM * 1.4) * nt); gl.uniform1f(progM.U.u_gz, mo.gz); drawModel(mo, true); }
        }
        if (sunA > 0.03) { gl.uniform3f(progM.U.u_sd, SDIR[0], SDIR[1], P.shadowLen); gl.uniform4f(progM.U.u_shCol, sc[0], sc[1], sc[2], sunA * Math.min(1, mo.alpha)); gl.uniform1f(progM.U.u_gz, mo.gz); drawModel(mo, true); }
      }
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.uniform1f(progM.U.u_shadow, 0);
      gl.useProgram(progC.p);
    }
    gl.disable(gl.STENCIL_TEST);
    // 3. tarjetas opacas (corte de alfa, escriben profundidad), agrupadas por textura; y los sólidos
    gl.disable(gl.BLEND); gl.depthMask(true); gl.uniform1f(progC.U.u_bias, 0.0); gl.uniform1f(progC.U.u_cut, 0.5);
    var solid = cards.filter(function (c) { return c.col[3] >= 0.995; }), soft = cards.filter(function (c) { return c.col[3] < 0.995; });
    drawCardGroups(solid);
    drawSolids(solids.filter(function (s) { return s.a >= 0.995; }));
    var softM = [];
    if (M && models.length) {   // v5: los modelos opacos
      gl.useProgram(progM.p); setSharedM();
      for (i = 0; i < models.length; i++) { if (models[i].alpha >= 0.995) drawModel(models[i]); else if (models[i].alpha > 0.01) softM.push(models[i]); }
      gl.useProgram(progC.p);
    }
    // 4. cajas desvanecidas
    if (faded) {
      gl.useProgram(progW.p); gl.enable(gl.BLEND); gl.depthMask(false); gl.uniform1f(progW.U.u_pass, 1);
      drawMesh(meshS, sTex); drawMesh(meshG, gTex); drawMesh(meshI, sTex);
      gl.uniform1f(progW.U.u_cut, 0.5); drawMesh(meshX, sTex); gl.uniform1f(progW.U.u_cut, 0); gl.uniform1f(progW.U.u_pass, 0);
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
    if (softM.length) {   // v5: modelos desvanecidos (lo que tapa a Alexander, el parpadeo del golpe, la invisibilidad): de atrás hacia adelante
      gl.useProgram(progM.p); setSharedM();
      softM.forEach(function (m) { m._d = project(m.x, m.y, m.gz).d; });
      softM.sort(function (a, b) { return b._d - a._d; });
      for (i = 0; i < softM.length; i++) {
        gl.colorMask(false, false, false, false); gl.depthMask(true); gl.disable(gl.BLEND); drawModel(softM[i]);
        gl.colorMask(true, true, true, true); gl.depthMask(false); gl.enable(gl.BLEND); drawModel(softM[i]);
      }
      gl.depthMask(true);
      gl.useProgram(progC.p);
    }
    if (soft.length) {
      gl.enable(gl.BLEND); gl.depthMask(false);
      soft.forEach(function (c) { c._d = project(c.x, c.y, c.z || 0).d; });
      soft.sort(function (a, b) { return b._d - a._d; });
      for (i = 0; i < soft.length; i++) drawCardGroups([soft[i]]);
    }
    // 6. efectos encima de todo
    fxPass();
    if (ppL) ppEnd(ppL);
    uiPass();   // 7
  }
  /* ---------------- POSPROCESO (v6, ISO3D.md «Realismo (v6)») ----------------
     La escena se dibuja en un lienzo aparte (color + profundidad con stencil) y de ahí a la pantalla en pasadas de pantalla completa:
       1. OCLUSIÓN AMBIENTAL (SSAO, a media resolución): de la profundidad salen la posición y la normal de cada punto; 12 muestras en
          la media esfera de su normal dicen cuánto lo tapan sus vecinos (el pie de las paredes, bajo los carros, las axilas…);
       2. RESPLANDOR (bloom, a ¼): lo más claro (letreros, faroles, el sol en la pared blanca) se desenfoca y se suma;
       3. COMPOSICIÓN: color × oclusión (desenfocada) + resplandor, curva de cine (ACES, con exposición), saturación, sombras frías y
          luces cálidas;
       4. FXAA (bordes sin serrucho: el lienzo aparte no tiene el antialias del navegador) y viñeta.
     Gráficos «alto»: todo. «medio»: solo 3 y 4. «clásico» (o sin lo necesario): nada, como antes. */
  var PP = { w: 0, h: 0, fail: false };
  var VS_Q = 'attribute vec2 a_pos; varying vec2 v_uv; void main() { v_uv = a_pos * 0.5 + 0.5; gl_Position = vec4(a_pos, 0.0, 1.0); }\n';
  var FS_AO = HEAD +
    'uniform sampler2D u_dep; uniform vec2 u_ts; uniform float u_near; uniform float u_far; uniform float u_th; uniform float u_asp; uniform float u_r; uniform vec3 u_K[12];\n' +
    'varying vec2 v_uv;\n' +
    'float lin(float d) { float z = d * 2.0 - 1.0; return 2.0 * u_near * u_far / (u_far + u_near - z * (u_far - u_near)); }\n' +
    'vec3 vpos(vec2 uv) { float z = lin(texture2D(u_dep, uv).r); vec2 nd = uv * 2.0 - 1.0; return vec3(nd.x * z * u_th * u_asp, nd.y * z * u_th, -z); }\n' +
    'void main() {\n' +
    '  float d0 = texture2D(u_dep, v_uv).r;\n' +
    '  if (d0 > 0.99999) { gl_FragColor = vec4(1.0); return; }\n' +
    '  vec3 P0 = vpos(v_uv), px = vpos(v_uv + vec2(u_ts.x, 0.0)), nx = vpos(v_uv - vec2(u_ts.x, 0.0)), py = vpos(v_uv + vec2(0.0, u_ts.y)), ny = vpos(v_uv - vec2(0.0, u_ts.y));\n' +
    '  vec3 dx = abs(px.z - P0.z) < abs(nx.z - P0.z) ? px - P0 : P0 - nx;\n' +
    '  vec3 dy = abs(py.z - P0.z) < abs(ny.z - P0.z) ? py - P0 : P0 - ny;\n' +
    '  vec3 N = normalize(cross(dx, dy)); if (dot(N, -P0) < 0.0) N = -N;\n' +
    '  vec2 g = mod(gl_FragCoord.xy, 4.0); float a = (g.x * 4.0 + g.y) * 2.39996;\n' +   // giro por píxel en un patrón de 4×4 (la pasada 3 lo desenfoca)
    '  vec3 rv = vec3(cos(a), sin(a), 0.37); vec3 T = normalize(rv - N * dot(rv, N)); vec3 B = cross(N, T);\n' +
    '  float occ = 0.0;\n' +
    '  for (int i = 0; i < 12; i++) {\n' +
    '    vec3 sp = P0 + (T * u_K[i].x + B * u_K[i].y + N * u_K[i].z) * u_r;\n' +
    '    vec2 su = vec2(sp.x / (-sp.z * u_th * u_asp), sp.y / (-sp.z * u_th)) * 0.5 + 0.5;\n' +
    '    float sz = lin(texture2D(u_dep, su).r);\n' +
    '    float rc = smoothstep(0.0, 1.0, u_r / max(0.001, abs(-P0.z - sz)));\n' +
    '    occ += (sz < -sp.z - (0.4 + 0.004 * (-P0.z)) ? 1.0 : 0.0) * rc;\n' +
    '  }\n' +
    '  gl_FragColor = vec4(vec3(1.0 - occ / 12.0), 1.0);\n' +
    '}\n';
  var FS_BR = HEAD +
    'uniform sampler2D u_col; uniform vec2 u_ts; uniform float u_th; varying vec2 v_uv;\n' +
    'void main() {\n' +
    '  vec3 c = 0.25 * (texture2D(u_col, v_uv + u_ts * vec2(-1.0, -1.0)).rgb + texture2D(u_col, v_uv + u_ts * vec2(1.0, -1.0)).rgb + texture2D(u_col, v_uv + u_ts * vec2(-1.0, 1.0)).rgb + texture2D(u_col, v_uv + u_ts * vec2(1.0, 1.0)).rgb);\n' +
    '  float l = max(c.r, max(c.g, c.b));\n' +
    '  gl_FragColor = vec4(c * smoothstep(u_th, u_th + 0.28, l), 1.0);\n' +
    '}\n';
  var FS_BL = HEAD +
    'uniform sampler2D u_src; uniform vec2 u_dir; varying vec2 v_uv;\n' +
    'void main() {\n' +   // gaussiana de 9 con 5 muestras (filtro lineal)
    '  vec3 c = texture2D(u_src, v_uv).rgb * 0.2270;\n' +
    '  c += (texture2D(u_src, v_uv + u_dir * 1.3846).rgb + texture2D(u_src, v_uv - u_dir * 1.3846).rgb) * 0.3162;\n' +
    '  c += (texture2D(u_src, v_uv + u_dir * 3.2308).rgb + texture2D(u_src, v_uv - u_dir * 3.2308).rgb) * 0.0703;\n' +
    '  gl_FragColor = vec4(c, 1.0);\n' +
    '}\n';
  var FS_CO = HEAD +
    'uniform sampler2D u_col; uniform sampler2D u_ao; uniform sampler2D u_bloom; uniform vec2 u_ats; uniform float u_aoK; uniform float u_bk; uniform float u_expo; uniform float u_sat; uniform float u_night; uniform float u_dbg;\n' +
    'varying vec2 v_uv;\n' +
    'vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }\n' +
    'void main() {\n' +
    '  vec3 c = texture2D(u_col, v_uv).rgb;\n' +
    '  if (u_aoK > 0.0) {\n' +
    '    float ao = 0.0;\n' +
    '    for (int i = -1; i <= 2; i++) for (int j = -1; j <= 2; j++) ao += texture2D(u_ao, v_uv + (vec2(float(i), float(j)) - 0.5) * u_ats).r;\n' +
    '    c *= mix(1.0, ao / 16.0, u_aoK);\n' +
    '  }\n' +
    '  if (u_bk > 0.0) c += texture2D(u_bloom, v_uv).rgb * u_bk * (1.0 + u_night);\n' +
    '  if (u_dbg > 0.5) { gl_FragColor = vec4(texture2D(u_ao, v_uv).rgb, 1.0); return; }\n' +
    '  c = aces(c * u_expo);\n' +   // (la curva sube los medios: con u_expo ≈ 0.78 los medios del arte quedan donde estaban; las luces se comprimen, las sombras bajan un poco)
    '  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));\n' +
    '  c = mix(vec3(l), c, u_sat);\n' +
    '  c *= mix(vec3(0.96, 0.99, 1.05), vec3(1.04, 1.0, 0.95), smoothstep(0.15, 0.75, l));\n' +   // sombras frías, luces cálidas
    '  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);\n' +
    '}\n';
  var FS_FX = HEAD +
    'uniform sampler2D u_src; uniform vec2 u_ts; uniform float u_vig; varying vec2 v_uv;\n' +
    'float lm(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }\n' +
    'void main() {\n' +   // FXAA (versión corta)
    '  vec3 rgbNW = texture2D(u_src, v_uv + vec2(-1.0, -1.0) * u_ts).rgb, rgbNE = texture2D(u_src, v_uv + vec2(1.0, -1.0) * u_ts).rgb;\n' +
    '  vec3 rgbSW = texture2D(u_src, v_uv + vec2(-1.0, 1.0) * u_ts).rgb, rgbSE = texture2D(u_src, v_uv + vec2(1.0, 1.0) * u_ts).rgb, rgbM = texture2D(u_src, v_uv).rgb;\n' +
    '  float lNW = lm(rgbNW), lNE = lm(rgbNE), lSW = lm(rgbSW), lSE = lm(rgbSE), lM = lm(rgbM);\n' +
    '  float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE))), lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));\n' +
    '  vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), ((lNW + lSW) - (lNE + lSE)));\n' +
    '  float red = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125);\n' +
    '  float rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + red);\n' +
    '  dir = clamp(dir * rcp, vec2(-8.0), vec2(8.0)) * u_ts;\n' +
    '  vec3 A = 0.5 * (texture2D(u_src, v_uv + dir * (1.0 / 3.0 - 0.5)).rgb + texture2D(u_src, v_uv + dir * (2.0 / 3.0 - 0.5)).rgb);\n' +
    '  vec3 Bc = A * 0.5 + 0.25 * (texture2D(u_src, v_uv + dir * -0.5).rgb + texture2D(u_src, v_uv + dir * 0.5).rgb);\n' +
    '  float lB = lm(Bc);\n' +
    '  vec3 c = (lB < lMin || lB > lMax) ? A : Bc;\n' +
    '  vec2 q = v_uv - 0.5; c *= 1.0 - u_vig * smoothstep(0.25, 0.85, dot(q, q) * 2.2);\n' +
    '  gl_FragColor = vec4(c, 1.0);\n' +
    '}\n';
  var AOK = (function () {   // muestras en la media esfera (+z = la normal), más juntas cerca del centro
    var o = [];
    for (var i = 0; i < 12; i++) {
      var a = i * 2.39996, r = Math.sqrt((i + 0.5) / 12), z = 0.25 + 0.75 * ((i * 7) % 12) / 11, k = 0.25 + 0.75 * Math.pow((i + 1) / 12, 2);
      var l = Math.hypot(r, z); o.push(Math.cos(a) * r / l * k, Math.sin(a) * r / l * k, z / l * k);
    }
    return new Float32Array(o);
  })();
  function ppTex(w, h, filter) {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    return t;
  }
  function ppFbo(t) { var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; }
  function ppFree() {
    ['col', 'dep', 'ao', 'b1', 'b2', 'out'].forEach(function (k) { if (PP[k]) gl.deleteTexture(PP[k]); PP[k] = null; });
    ['fbo', 'fao', 'fb1', 'fb2', 'fout'].forEach(function (k) { if (PP[k]) gl.deleteFramebuffer(PP[k]); PP[k] = null; });
    if (PP.rb) { gl.deleteRenderbuffer(PP.rb); PP.rb = null; }
    PP.w = PP.h = 0;
  }
  function ppEnsure(w, h) {
    if (PP.fail) return false;
    if (!PP.progs) {
      try {
        PP.progs = { ao: program(VS_Q, FS_AO, ['a_pos']), br: program(VS_Q, FS_BR, ['a_pos']), bl: program(VS_Q, FS_BL, ['a_pos']), co: program(VS_Q, FS_CO, ['a_pos']), fx: program(VS_Q, FS_FX, ['a_pos']) };
        PP.quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, PP.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
      } catch (e) { PP.fail = true; console.warn('[ACHORADO] iso3d: sin posproceso (' + (e && e.message) + ')'); return false; }
    }
    if (PP.w === w && PP.h === h) return true;
    ppFree();
    try {
      PP.col = ppTex(w, h, gl.LINEAR); PP.fbo = ppFbo(PP.col);
      if (DEPTHX) {   // profundidad que se puede leer (para la oclusión), con su stencil (las sombras lo usan)
        PP.dep = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, PP.dep);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_STENCIL, w, h, 0, gl.DEPTH_STENCIL, DEPTHX.UNSIGNED_INT_24_8_WEBGL, null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.TEXTURE_2D, PP.dep, 0);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.deleteTexture(PP.dep); PP.dep = null; }
      }
      if (!PP.dep) { PP.rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, PP.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_STENCIL, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, PP.rb); }
      var fst = gl.checkFramebufferStatus(gl.FRAMEBUFFER); if (fst !== gl.FRAMEBUFFER_COMPLETE) throw new Error(String(fst));
      PP.aw = Math.max(1, w >> 1); PP.ah = Math.max(1, h >> 1); PP.ao = ppTex(PP.aw, PP.ah, gl.LINEAR); PP.fao = ppFbo(PP.ao);
      PP.bw = Math.max(1, w >> 2); PP.bh = Math.max(1, h >> 2);
      PP.b1 = ppTex(PP.bw, PP.bh, gl.LINEAR); PP.fb1 = ppFbo(PP.b1); PP.b2 = ppTex(PP.bw, PP.bh, gl.LINEAR); PP.fb2 = ppFbo(PP.b2);
      PP.out = ppTex(w, h, gl.LINEAR); PP.fout = ppFbo(PP.out);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      PP.w = w; PP.h = h;
      return true;
    } catch (e2) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); ppFree(); PP.fail = true; console.warn('[ACHORADO] iso3d: sin posproceso (' + (e2 && e2.message) + ')'); return false; }
  }
  function ppLevel() { if (!P.real || !P.post) return 0; var d = detail(); return d >= 1 ? 2 : (d > 0 ? 1 : 0); }
  function ppBegin() {
    var L = ppLevel(); if (!L || !ppEnsure(cv.width, cv.height)) return 0;
    gl.bindFramebuffer(gl.FRAMEBUFFER, PP.fbo);
    return L;
  }
  function ppPass(pr, fbo, w, h, tex) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, w, h);
    gl.useProgram(pr.p);
    for (var k = 0; k < tex.length; k++) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, tex[k]); }
    gl.bindBuffer(gl.ARRAY_BUFFER, PP.quad);
    for (var a = 1; a < 6; a++) gl.disableVertexAttribArray(a);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6); stats.draws++;
  }
  function ppEnd(L) {
    var w = PP.w, h = PP.h, Q = PP.progs, U, nt = ACH.render.iso.nightT();
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.depthMask(false);
    var ao = L >= 2 && PP.dep && P.aoK > 0, bloom = L >= 2 && P.bloomK > 0;
    if (ao) {
      U = Q.ao.U; gl.useProgram(Q.ao.p);
      gl.uniform1i(U.u_dep, 0); gl.uniform2f(U.u_ts, 1 / w, 1 / h); gl.uniform1f(U.u_near, C.near); gl.uniform1f(U.u_far, C.far);
      gl.uniform1f(U.u_th, C.th); gl.uniform1f(U.u_asp, w / h); gl.uniform1f(U.u_r, P.aoR); gl.uniform3fv(U.u_K, AOK);
      ppPass(Q.ao, PP.fao, PP.aw, PP.ah, [PP.dep]);
    }
    if (bloom) {
      U = Q.br.U; gl.useProgram(Q.br.p); gl.uniform1i(U.u_col, 0); gl.uniform2f(U.u_ts, 1 / w, 1 / h); gl.uniform1f(U.u_th, P.bloomTh - 0.25 * nt);
      ppPass(Q.br, PP.fb1, PP.bw, PP.bh, [PP.col]);
      U = Q.bl.U; gl.useProgram(Q.bl.p); gl.uniform1i(U.u_src, 0);
      for (var it = 0; it < 2; it++) {
        gl.uniform2f(U.u_dir, (1 + it) / PP.bw, 0); ppPass(Q.bl, PP.fb2, PP.bw, PP.bh, [PP.b1]);
        gl.uniform2f(U.u_dir, 0, (1 + it) / PP.bh); ppPass(Q.bl, PP.fb1, PP.bw, PP.bh, [PP.b2]);
      }
    }
    U = Q.co.U; gl.useProgram(Q.co.p);
    gl.uniform1i(U.u_col, 0); gl.uniform1i(U.u_ao, 1); gl.uniform1i(U.u_bloom, 2); gl.uniform2f(U.u_ats, 1 / PP.aw, 1 / PP.ah);
    gl.uniform1f(U.u_aoK, ao ? P.aoK : 0); gl.uniform1f(U.u_bk, bloom ? P.bloomK : 0); gl.uniform1f(U.u_expo, P.expo); gl.uniform1f(U.u_sat, P.satK); gl.uniform1f(U.u_night, nt); gl.uniform1f(U.u_dbg, P.ppDebug || 0);
    ppPass(Q.co, PP.fout, w, h, [PP.col, ao ? PP.ao : whiteT, bloom ? PP.b1 : whiteT]);
    U = Q.fx.U; gl.useProgram(Q.fx.p); gl.uniform1i(U.u_src, 0); gl.uniform2f(U.u_ts, 1 / w, 1 / h); gl.uniform1f(U.u_vig, P.vign);
    ppPass(Q.fx, null, w, h, [PP.out]);
    gl.activeTexture(gl.TEXTURE0); gl.viewport(0, 0, cv.width, cv.height); gl.depthMask(true);
  }
  // manto: la malla del suelo (y las caras de arriba de los tableros) otra vez, con una capa plana proyectada desde arriba
  function drape(tex, mode, ox, oy) {
    var U = progW.U;
    gl.useProgram(progW.p);
    gl.uniform1f(U.u_mode, mode); gl.uniform4f(U.u_ov, ox, oy, 1 / OVW, 1 / OVH);
    gl.uniform1f(U.u_dlift, mode === 1 ? P.entLift * ACH.render.iso.nightT() * 0.6 : 0);
    drawMesh(meshT, tex); drawMesh(meshD, tex);
    gl.uniform1f(U.u_mode, 0);
    gl.useProgram(progC.p);
  }
  // primera persona realista: textura «HD» (hdTex de agreste.js: bordes de vector en vez de cuadraditos). Pide filtro lineal y el tamaño del texel
  function texHD(U, tex, can) {
    var hd = can === false ? 0 : RO ? ACH.agreste.Q8.hd : FP && FP.hd ? FP.hd : 0;
    if (U.u_tts) { gl.uniform1f(U.u_hd, hd); if (hd) gl.uniform2f(U.u_tts, 1 / (tex._w || 1), 1 / (tex._h || 1)); }
    return hd;
  }
  function texFilter(tex, lf) { if (tex && (tex._flt || gl.NEAREST) !== lf) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, lf); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, lf); tex._flt = lf; } }
  function drawMesh(m, tex) {
    if (!m || !m.n) return;
    var U = progW.U, hdW = texHD(U, tex);
    if (U.u_smp) {   // v6: el suelo horneado con filtro lineal (y su tramado fundido); lo demás, como siempre
      var sm = tex === gTex && detail() ? 1 : 0, lf = sm || hdW ? gl.LINEAR : gl.NEAREST;
      gl.uniform1f(U.u_smp, sm); if (sm) gl.uniform2f(U.u_gts, 1 / (tex._w || 1), 1 / (tex._h || 1));
      if (tex && tex._flt !== lf) { gl.bindTexture(gl.TEXTURE_2D, tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, lf); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, lf); tex._flt = lf; }
    }
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
    bindAttribs(progW, [3, 2, 1, 1, 1]); gl.drawArrays(gl.TRIANGLES, 0, m.n); stats.draws++;
  }
  function drawCards(nFloats, tex, vol, body) {
    if (!nFloats) return;
    var U = progC.U;
    if (U.u_vol) gl.uniform1f(U.u_vol, vol || 0);
    if (U.u_body) { if (body) gl.uniform3f(U.u_body, P.body[0], P.body[1], P.body[2]); else gl.uniform3f(U.u_body, 0, 0, 0); }
    if (body && !vol && U.u_ts) gl.uniform2f(U.u_ts, 1 / (tex._w || P.atlas), 1 / (tex._h || P.atlas));
    if (vol && U.u_ts) gl.uniform2f(U.u_ts, 1 / (tex._w || P.atlas), 1 / (tex._h || P.atlas));
    gl.bindTexture(gl.TEXTURE_2D, tex); if (tex !== shadowT) texFilter(tex, texHD(U, tex) ? gl.LINEAR : gl.NEAREST); else texHD(U, tex, false);
    gl.bindBuffer(gl.ARRAY_BUFFER, cardBuf);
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
      var o = 0, cs = groups[i].cs, vol = cs[0].vol ? P.vol : 0, body = groups[i].tex === atlasT;
      for (var k = 0; k < cs.length; k++) {
        var c = cs[k], th = c.thick || 0;
        if (o > CV.length - 80 * (th + 1)) { drawCards(o, groups[i].tex, vol, body); o = 0; }
        for (var t = th; t >= 1; t--) o = cardVerts(CV, o, c, t * P.thickStep, P.thickK * (1 - 0.15 * (t - 1)));   // grosor: capas oscuras, de atrás hacia adelante
        o = cardVerts(CV, o, c, 0, 1);
      }
      drawCards(o, groups[i].tex, vol, body);
    }
  }
  function drawSolids(list) {
    for (var i = 0; i < list.length; i++) {
      var s = list[i], o = 0;
      if (s.so.n * 13 > CV.length) CV = new Float32Array(Math.ceil(s.so.n * 13 * 1.25));   // un tráiler largo puede pasar el búfer
      o = solidVerts(CV, 0, s.so, s.x, s.y, s.a === undefined ? 1 : s.a, s.z);
      drawCards(o, s.so.tex, 0);
    }
  }
  // ---------------- Modelos 3D (v5, modelos3d.js) ----------------
  var MBUF = typeof WeakMap === 'function' ? new WeakMap() : null, SUNW = [0, 0, 1];
  function M3() { var m = ACH.modelos3d; if (!(progM && m && m.P && m.P.on && P.models)) return null; if (!m.dropMesh) m.dropMesh = dropMesh; return m; }
  function mbufOf(m) {
    var b = MBUF ? MBUF.get(m) : m.__isoBuf;
    if (b) return b;
    if (!m.n) return null;
    b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW);
    if (m.idx) {   // v6: mallas con índices (humanos3d.js); Uint32 pide OES_element_index_uint
      if (m.idx instanceof Uint32Array && !U32) { m.idx = null; }
      else { b.ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW); b.it = m.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT; }
    }
    if (MBUF) MBUF.set(m, b); else m.__isoBuf = b;
    return b;
  }
  function dropMesh(m) { var b = MBUF ? MBUF.get(m) : m.__isoBuf; if (b && gl) { if (b.ib) gl.deleteBuffer(b.ib); gl.deleteBuffer(b); if (MBUF) MBUF.delete(m); else m.__isoBuf = null; } }
  function mulM(a, b) {   // columnas (como modelos3d.js)
    var o = new Float32Array(16);
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  }
  function rotZ(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }
  function rotY(a) { var c = Math.cos(a || 0), s = Math.sin(a || 0); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }
  function rotX(a) { var c = Math.cos(a || 0), s = Math.sin(a || 0); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }
  function wmat(x, y, z, local) { var o = new Float32Array(local || [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); o[12] += x; o[13] += y; o[14] += z; return o; }
  function setSharedM() {
    setShared(progM); var U = progM.U;
    gl.uniform3f(U.u_sunW, SUNW[0], SUNW[1], SUNW[2]); gl.uniform1f(U.u_sunK, 1 - 0.85 * ACH.render.iso.nightT());
    gl.uniform1i(U.u_tex, 0); gl.uniform1f(U.u_shadow, 0);
    if (U.u_eye) gl.uniform3f(U.u_eye, C.eye[0], C.eye[1], C.eye[2]);
    if (U.u_real) gl.uniform1f(U.u_real, P.real);
  }
  function drawMM(mesh, mats) {
    var U = progM.U; if (U.u_gen) gl.uniform1f(U.u_gen, mesh && mesh.gen ? 1 : 0); var b = mesh && mbufOf(mesh); if (!b) return;
    gl.uniformMatrix4fv(U.u_B, false, mats);
    var t = mesh.tex ? texOf(mesh.tex) : null;
    gl.bindTexture(gl.TEXTURE_2D, t || whiteT);
    if (t && mesh.mip) { texHD(U, t, false); if (!t._mip) { t._mip = 1; gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); } }   // vehiculos3d.js: lienzo de 1024, con mipmaps
    else if (t) texFilter(t, texHD(U, t, !mesh.lin) || mesh.lin ? gl.LINEAR : gl.NEAREST);
    gl.uniform1f(U.u_useTex, t ? 1 : 0); gl.uniform1f(U.u_cut, t ? (mesh.cut === undefined ? 0.5 : mesh.cut) : 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, b); bindAttribs(progM, [3, 3, 2, 4, 1]);
    if (b.ib) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.ib); gl.drawElements(gl.TRIANGLES, mesh.ni, b.it, 0); } else gl.drawArrays(gl.TRIANGLES, 0, mesh.n);
    stats.draws++;
  }
  function drawModel(it, shadowPass) {
    var U = progM.U;
    if (!shadowPass) {
      gl.uniform1f(U.u_alpha, Math.min(1, it.alpha)); gl.uniform1f(U.u_flash, it.flash || 0);
      var tn = it.tint; if (tn) gl.uniform4f(U.u_tint, tn[0], tn[1], tn[2], tn[3]); else gl.uniform4f(U.u_tint, 1, 1, 1, 0);
      gl.uniform1f(U.u_lift, it.char ? P.entLift * ACH.render.iso.nightT() : 0);
      gl.uniform1f(U.u_gz, it.gz || 0);
    }
    drawMM(it.mesh, it.mats);
    for (var i = 0; i < it.atts.length; i++) { var a = it.atts[i]; if (a && a.mesh) drawMM(a.mesh, a.mats || a.m); }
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
    if (d && want()) C.yawU = Math.max(-P.yawMax, Math.min(P.yawMax, C.yawU + d * P.rotSpeed * dt));
  }
  function toast() {
    var H = ACH.hud; if (!H || !H.toast) return;
    try { H.toast(want() && active() ? 'VISTA 3D (EXPERIMENTO) · , . girar · - = zoom' : 'VISTA 2D'); } catch (e) { /* nada */ }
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
        try {
          if (G.state === 'title' && real() && ACH.agrUI && ACH.agrUI.title(G)) { if (uiG && ui.width) uiG.clearRect(0, 0, ui.width, ui.height); return; }   // el título: la calle en vivo
          frame(G); return;
        }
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
    if (on) { C.init = false; C.snap = true; if (ACH.agreste && ACH.agreste.retry) ACH.agreste.retry(); }
    return on;
  }
  function hookStep() {
    var Gm = ACH.game; if (!Gm || !Gm.onPreStep || Gm._iso3dStep) return;
    Gm._iso3dStep = true; Gm.onPreStep(smoothSnap);
  }
  function boot() {
    hookRender(); hookInput(); hookStep();
    var css = document.createElement('style');
    css.textContent = '#world3d,#world3dui{position:absolute;inset:0;width:100%;height:100%;display:none;pointer-events:none}' +
      '#world3dui{image-rendering:pixelated;image-rendering:crisp-edges}body.iso3d #world3d,body.iso3d #world3dui,body.agreste #world3d{display:block}body.iso3d #world,body.iso3d #worldfx,body.agreste #world,body.agreste #worldfx{visibility:hidden}';
    document.head.appendChild(css);
    (function tick() { sync(); hookStep(); setTimeout(tick, 250); })();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  ACH.iso3d = { tapado: tapado, casas: function () { return dibujando && CASAS.length > 0; },
    on: function () { return active(); }, real: real, rich: function () { return RO || !!(FP && ACH.agreste && ACH.agreste.want()); }, needs: function () { return want() || topWant(); }, want: want, set: set, toggle: function () { return toggle(); }, available: available, P: P, C: C,
    // mundo → píxeles lógicos de #stage (para lo que se posiciona en el DOM, como los textos flotantes)
    toView: function (x, y, z) { var q = project(x, y, (z || 0) + (RL ? zAt(x, y) : 0)); return { x: q.x, y: q.y }; },
    // relieve (ISO3D.md «Relieve»): altura del suelo (o del tablero) en (x, y); ¿la 3D arma los puentes? (Barranco no dibuja los suyos)
    groundAt: function (x, y, ent) { return zAt(x, y, ent); }, decksOn: function () { return (active() || !!FP) && !!(RL && RL.decks.length); },
    fpFrame: fpFrame, fpOk: function () { return !failed && levelOk() && !!ensureGL() && !!progM && !!DERIV; }, project: project, zAt: zAt, canvas: function () { return cv; },
    words: function () { return WORDS; }, pick: pick, rebuild: function () { built = null; },
    // render.js, al hornear el suelo: ¿este prop es un sólido en 3D? (su sombra horneada no va al suelo de la 3D)
    solidProp: function (pr, s) { try { return !!solidSpec(pr, s || (ACH.render.iso && ACH.render.iso.propSpr(pr))); } catch (e) { return false; } },
    stats: function () { return { on: active(), want: want(), failed: failed, yaw: +C.yaw.toFixed(1), zoom: +C.zoom.toFixed(2), boxes: BOX.length, cards: stats.cards, solids: stats.solids, models: stats.models || 0, pdir: C.pdir, pturn: +(C.pturn || 0).toFixed(2), slashes: slashes.length, slots: stats.slots, faded: stats.faded, draws: stats.draws, frames: stats.frames, stripMiss: stats.stripMiss, relief: RL ? [Math.round(RL.min), Math.round(RL.max), RL.decks.length] : null, pz: +(C.pz || 0).toFixed(1), ms: +stats.ms.toFixed(2), canvas: cv ? [cv.width, cv.height] : null }; }
  };
  function toggle() { set(!want()); return want(); }
})();
