/* ACHORADO — js/engine/agreste.js → ACH.agreste: PRIMERA PERSONA REALISTA («agreste»). Contrato: AGRESTE.md
 *
 * La primera persona (primera.js) se ve ahora con el motor WebGL de la vista 3D (iso3d.js): el mismo mundo, las mismas personas lisas
 * y los mismos árboles, desde los ojos de Alexander y con la atmósfera de un juego de supervivencia moderno:
 *   · cielo con sol bajo, nubes, cerros y luna; atardece y anochece con ACH.noche.t;
 *   · sombras del sol (y de la luna) de verdad: mapa de sombras de 2048² alrededor de Alexander, con borde suave;
 *   · niebla con altura que toma el color del cielo y del sol, rayos de luz, resplandor, oclusión, curva de cine y grano;
 *   · la ciudad tomada por la maleza: pasto, matas, helechos y enredaderas que nacen solos del color del suelo horneado, con viento,
 *     y que se abren al pasar;
 *   · charcos que reflejan el cielo, revoque y asfalto con relieve de cerca;
 *   · las dos manos: la guitarra en la derecha, la linterna o el encendedor en la izquierda.
 * SOLO PRESENTACIÓN: las reglas son las de siempre (el agacharse vive en agreste-ui.js).
 * Sin WebGL, sin derivadas, con gráficos «clásico» o si el aparato no da, primera.js sigue con su raycaster de siempre.
 * API: ACH.agreste = { want(), on(), render(ctx, G), draw(X, G, cam, L), world(info), P, CAM, ENV, stats() } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var DEG = Math.PI / 180, TAU = Math.PI * 2;

  /* ---------------- Parámetros (en vivo: ACH.agreste.P.x = …) ---------------- */
  var P = {
    on: true, orbit: true,                                      // orbit: también la vista 3D (0 = como antes: realismo v6)
    vfov: 58, fovRun: 7, near: 1.4, farClip: 2600, far: 900,   // apertura (y cuánto se abre al correr), recorte, hasta dónde se dibujan cosas
    eye: 24.5, eyeCrouch: 13.5, back: 3,                       // ojos (px de mundo: 16 px = 1 m), agachado, cámara detrás de los pies
    bobY: 0.55, bobX: 0.4, bobRoll: 0.006, runBob: 1.9,        // vaivén al caminar
    shadow: 2048, shadowR: 430, shadowSoft: 0.024,             // mapa de sombras: lado, medio ancho en px de mundo, cuánto se abre el borde por px de distancia
    shadowFar: 1900,                                           // v0.21: medio ancho de la sombra lejana (escalones con sh >= 2, primera persona); 0 = sin ella
    water: 1,                                                  // v0.21: agua con olas, reflejo y espuma (0 = el dibujo plano de siempre)
    fogD: 0.00052, fogH: 0.012, fogMax: 0.97,                  // densidad de la niebla, cuánto baja con la altura, tope
    grass: 1, grassFar: 400, denseFar: 230, ivy: 1, chunk: 192,   // vegetación: densidad, distancia (y la de la capa fina), enredaderas, lado del pedazo
    vegGL2: 1.35,                                              // WebGL 2: cuánto más lejos llega la maleza si a la tarjeta le sobra tiempo (drawVeg)
    // (exposición, resplandor, oclusión, grano, viñeta: ACH.optica.P)
    wet: 0.6,                                                  // charcos (0 = seco)
    motes: 130,                                                // polen y polvo en el aire
    maxW: 2880, maxWm: 1700,                                   // ancho máximo del cuadro (computadora, celular)
    relief: 1,                                                 // relieve que sale del dibujo de las fachadas y letreros
    auto: true                                                 // calidad automática según el ritmo real de cuadros (pace())
  };

  var COARSE = false; try { COARSE = window.matchMedia('(pointer: coarse)').matches; } catch (e) { /* sin matchMedia */ }

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mix3(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function gmix3(a, b, t) { return [0, 1, 2].map(function (i) { return Math.exp(lerp(Math.log(a[i]), Math.log(b[i]), t)); }); }   // la luz cambia por pasos de diafragma, no en línea recta
  function ss(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function hash(a, b) { var h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

  /* =====================================================================================================
   *  LUZ DEL DÍA: tres momentos (tarde, ocaso, noche) mezclados por ACH.noche.t
   * ===================================================================================================== */
  // luz en LINEAL (optica.js): el sol de la tarde es unas seis veces más fuerte que el cielo que rellena la sombra
  var KEYS = [
    { sun: [6.30, 4.75, 2.95], sky: [0.50, 0.66, 0.92], gnd: [0.40, 0.33, 0.23], fog: [0.42, 0.54, 0.68], sfog: [2.30, 1.62, 0.92], zen: [0.060, 0.19, 0.50], el: 36 },
    { sun: [4.20, 1.28, 0.32], sky: [0.25, 0.25, 0.42], gnd: [0.13, 0.092, 0.085], fog: [0.22, 0.155, 0.175], sfog: [2.30, 0.74, 0.20], zen: [0.040, 0.058, 0.17], el: 6 },
    { sun: [0.085, 0.13, 0.225], sky: [0.019, 0.030, 0.056], gnd: [0.0065, 0.0075, 0.010], fog: [0.0070, 0.0115, 0.021], sfog: [0.028, 0.042, 0.072], zen: [0.0016, 0.0034, 0.0105], el: 44 }
  ];
  var ENV = { sun: [1, 1, 1], sky: [1, 1, 1], gnd: [0, 0, 0], fog: [0, 0, 0], sfog: [0, 0, 0], zen: [0, 0, 0], dir: [0, 0, 1], nt: 0, t: 0, az: 222 * DEG };
  // az: de dónde viene el sol (0 = este, 90° = sur): del suroeste, para que alumbre las fachadas norte y las sombras crucen la pista
  function envFor(nt, t) {
    var a, b, k;
    if (nt < 0.5) { a = KEYS[0]; b = KEYS[1]; k = nt * 2; } else { a = KEYS[1]; b = KEYS[2]; k = nt * 2 - 1; }
    ['sky', 'gnd', 'fog', 'sfog', 'zen'].forEach(function (q) { ENV[q] = gmix3(a[q], b[q], k); });
    var moon = nt > 0.78, el = moon ? KEYS[2].el : lerp(KEYS[0].el, 2.5, ss(0, 0.72, nt)), az = moon ? ENV.az + 150 * DEG : ENV.az;
    var on = moon ? ss(0.78, 1, nt) : 1 - ss(0.6, 0.78, nt);
    var c = moon ? KEYS[2].sun : gmix3(KEYS[0].sun, KEYS[1].sun, ss(0, 0.6, nt));
    ENV.sun = [c[0] * on, c[1] * on, c[2] * on];
    ENV.dir = [Math.cos(az) * Math.cos(el * DEG), Math.sin(az) * Math.cos(el * DEG), Math.sin(el * DEG)];
    ENV.moon = moon; ENV.nt = nt; ENV.t = t;
    return ENV;
  }

  /* =====================================================================================================
   *  SOMBREADORES
   * ===================================================================================================== */
  // luz común: sol con sombra, cielo y suelo (hemisferio), postes (lightAt de iso3d.js con ambiente 0), linterna o encendedor, niebla
  var IN3 = ACH.interiores3d || null;   // INTERIORES.md: techos, paredes y focos de los lugares techados
  var COMMON = ACH.optica.LIB + (IN3 ? IN3.IN_FN : 'float g_am = 1.0; float adentro(vec3 p) { return 0.0; }\n') +
      'uniform vec3 u_eye; uniform vec3 u_sunD; uniform vec3 u_sunC; uniform vec3 u_skyA; uniform vec3 u_gndA; uniform vec3 u_fogC; uniform vec3 u_sfog; uniform vec3 u_zen; uniform vec4 u_fogP; uniform float u_frj; uniform float u_sfk;\n' +
      'uniform sampler2D u_sm; uniform mat4 u_smM; uniform vec4 u_smP; uniform vec4 u_fl; uniform vec3 u_fd; uniform vec4 u_flC;\n' +
      'uniform sampler2D u_sm2; uniform mat4 u_smM2; uniform vec4 u_smP2;\n' +
      'float h1(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }\n' +
      // manchas del césped: las mismas en el suelo y en las hojas que le nacen encima (0 = verde húmedo, 1 = seco), así no se ven púas sobre una alfombra
      'float vp(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y); }\n' +
      'float seco(vec2 w) { return smoothstep(0.34, 0.80, vp(w * 0.011 + 7.0) * 0.62 + vp(w * 0.047) * 0.28 + vp(w * 0.19) * 0.14); }\n' +
      'vec3 cesped(vec3 c, float d, float k) { float l = dot(c, vec3(0.3, 0.59, 0.11)); return mix(c, mix(vec3(0.80, 1.06, 0.38), vec3(1.34, 1.16, 0.62), d) * l * mix(0.86, 1.10, d), k); }\n' +
      // v0.21: sombra lejana (segundo mapa, cuatro veces más ancho, en los escalones altos): edificios y árboles lejos también dan sombra
      'float farSh(vec3 p, vec3 n) {\n' +
      '  if (u_smP2.y < 0.5) return 1.0;\n' +
      '  vec4 q = u_smM2 * vec4(p + n * 2.6 + u_sunD * 2.2, 1.0); vec3 s = q.xyz * 0.5 + 0.5;\n' +
      '  float e = max(abs(q.x), abs(q.y)); if (s.z > 1.0 || e > 1.0) return 1.0;\n' +
      '  float a = (ign(gl_FragCoord.xy) + u_frj) * 6.2832, o = 0.0;\n' +
      '  for (int i = 0; i < 5; i++) { float f = float(i), th = a + f * 2.39996; o += step(s.z, texture2D(u_sm2, s.xy + vec2(cos(th), sin(th)) * sqrt((f + 0.5) / 5.0) * u_smP2.x * 1.7).r); }\n' +
      '  return mix(o / 5.0, 1.0, smoothstep(0.8, 1.0, e));\n' +
      '}\n' +
      // WebGL 2 (gl2.js: GLSL3): el mismo mapa también por u_smC, un muestreador que compara en la tarjeta (PCF bilineal): cada muestra
      // ya promedia cuatro texeles, así el borde de la sombra sale suave y sin grano con las mismas muestras (AGRESTE.md «WebGL 2»)
      '#ifdef GLSL3\n' +
      'uniform highp sampler2DShadow u_smC;\n' +
      (COARSE ?
      'float shadowAt(vec3 p, vec3 n) {\n' +
      '  if (u_smP.y < 0.5) return 1.0;\n' +
      '  vec4 q = u_smM * vec4(p + n * 0.9 + u_sunD * 0.5, 1.0); vec3 s = q.xyz * 0.5 + 0.5;\n' +
      '  float e = max(abs(q.x), abs(q.y)); if (e > 1.0 || s.z > 1.0) return farSh(p, n);\n' +
      '  float a = (ign(gl_FragCoord.xy) + u_frj) * 6.2832, o = 0.0;\n' +
      '  for (int i = 0; i < 6; i++) { float f = float(i), th = a + f * 2.39996; o += texture(u_smC, vec3(s.xy + vec2(cos(th), sin(th)) * sqrt((f + 0.5) / 6.0) * u_smP.x * 2.3, s.z)); }\n' +
      '  return mix(o / 6.0, farSh(p, n), smoothstep(0.86, 1.0, e));\n' +
      '}\n'
      :
      'float shadowAt(vec3 p, vec3 n) {\n' +
      '  if (u_smP.y < 0.5) return 1.0;\n' +
      '  vec4 q = u_smM * vec4(p + n * 0.9 + u_sunD * 0.5, 1.0); vec3 s = q.xyz * 0.5 + 0.5;\n' +
      '  float e = max(abs(q.x), abs(q.y)); if (e > 1.0 || s.z > 1.0) return farSh(p, n);\n' +
      '  float a = (ign(gl_FragCoord.xy) + u_frj) * 6.2832, zb = 0.0, nb = 0.0, o = 0.0;\n' +
      '  for (int i = 0; i < 6; i++) { float f = float(i), th = a + f * 2.39996, d = texture(u_sm, s.xy + vec2(cos(th), sin(th)) * sqrt((f + 0.35) / 6.0) * u_smP.x * u_smP.w).r; if (d < s.z) { zb += d; nb += 1.0; } }\n' +
      '  if (nb < 0.5) return e > 0.86 ? mix(1.0, farSh(p, n), smoothstep(0.86, 1.0, e)) : 1.0;\n' +
      '  float pen = clamp((s.z - zb / nb) * u_smP.z, 1.1, u_smP.w) * 1.15, bi = pen * u_smP.x * 0.16;\n' +
      '  for (int i = 0; i < 12; i++) { float f = float(i), th = a + f * 2.39996; o += texture(u_smC, vec3(s.xy + vec2(cos(th), sin(th)) * sqrt((f + 0.5) / 12.0) * u_smP.x * pen, s.z - bi)); }\n' +
      '  return mix(o / 12.0, farSh(p, n), smoothstep(0.86, 1.0, e));\n' +
      '}\n') +
      '#else\n' +
      (COARSE ?
      'float shadowAt(vec3 p, vec3 n) {\n' +
      '  if (u_smP.y < 0.5) return 1.0;\n' +
      '  vec4 q = u_smM * vec4(p + n * 0.9 + u_sunD * 0.5, 1.0); vec3 s = q.xyz * 0.5 + 0.5;\n' +
      '  float e = max(abs(q.x), abs(q.y)); if (e > 1.0 || s.z > 1.0) return farSh(p, n);\n' +
      '  float a = (ign(gl_FragCoord.xy) + u_frj) * 6.2832, o = 0.0;\n' +
      '  for (int i = 0; i < 6; i++) { float f = float(i), th = a + f * 2.39996; o += step(s.z, texture2D(u_sm, s.xy + vec2(cos(th), sin(th)) * sqrt((f + 0.5) / 6.0) * u_smP.x * 1.9).r); }\n' +
      '  return mix(o / 6.0, farSh(p, n), smoothstep(0.86, 1.0, e));\n' +
      '}\n'
      :
      'float shadowAt(vec3 p, vec3 n) {\n' +
      '  if (u_smP.y < 0.5) return 1.0;\n' +
      '  vec4 q = u_smM * vec4(p + n * 0.9 + u_sunD * 0.5, 1.0); vec3 s = q.xyz * 0.5 + 0.5;\n' +
      '  float e = max(abs(q.x), abs(q.y)); if (e > 1.0 || s.z > 1.0) return farSh(p, n);\n' +
      '  float a = (ign(gl_FragCoord.xy) + u_frj) * 6.2832, zb = 0.0, nb = 0.0, o = 0.0;\n' +
      '  for (int i = 0; i < 6; i++) { float f = float(i), th = a + f * 2.39996, d = texture2D(u_sm, s.xy + vec2(cos(th), sin(th)) * sqrt((f + 0.35) / 6.0) * u_smP.x * u_smP.w).r; if (d < s.z) { zb += d; nb += 1.0; } }\n' +   // ¿qué tapa el sol, y a qué distancia?
      '  if (nb < 0.5) return e > 0.86 ? mix(1.0, farSh(p, n), smoothstep(0.86, 1.0, e)) : 1.0;\n' +
      '  float pen = clamp((s.z - zb / nb) * u_smP.z, 1.1, u_smP.w), bi = pen * u_smP.x * 0.16;\n' +   // la sombra es nítida junto a lo que la hace y se abre al alejarse
      '  for (int i = 0; i < 10; i++) { float f = float(i), th = a + f * 2.39996; o += step(s.z - bi, texture2D(u_sm, s.xy + vec2(cos(th), sin(th)) * sqrt((f + 0.5) / 10.0) * u_smP.x * pen).r); }\n' +
      '  return mix(o / 10.0, farSh(p, n), smoothstep(0.86, 1.0, e));\n' +
      '}\n') +
      '#endif\n' +
      'float handK(vec3 p, out vec3 d) {\n' +   // la luz de la mano: linterna (cono frío, cae con el cuadrado) o encendedor (esfera cálida)
      '  d = u_fl.xyz - p; float L = length(d); d /= max(L, 0.01); if (u_fl.w <= 0.0) return 0.0;\n' +
      '  float c = dot(-d, u_fd); return u_flC.w > 0.5 ? (smoothstep(0.80, 0.94, c) * 0.35 + smoothstep(0.90, 0.985, c)) / (1.0 + L * L / 7000.0) : 1.0 / (1.0 + L * L / 420.0) * smoothstep(210.0, 40.0, L);\n' +
      '}\n' +
      'vec3 handLight(vec3 p, vec3 n, float wrap) { vec3 d; float k = handK(p, d); return u_flC.rgb * u_fl.w * k * max(0.0, (dot(n, d) + wrap) / (1.0 + wrap)); }\n' +
      'vec3 skyFog(vec3 dir) { float s = max(dot(dir, u_sunD), 0.0); return mix(u_fogC, u_sfog, (0.16 * pow(s, 2.0) + 0.55 * pow(s, 12.0)) * u_sfk); }\n' +
      'float fogF(vec3 p) {\n' +
      '  vec3 v = p - u_eye; float L = length(v), dz = v.z * u_fogP.y, hf = abs(dz) < 0.001 ? 1.0 : (1.0 - exp(-dz)) / dz;\n' +
      '  return min(u_fogP.w, 1.0 - exp(-L * u_fogP.x * hf * exp(-max(0.0, u_eye.z - u_fogP.z) * u_fogP.y)));\n' +
      '}\n' +
      'vec3 aired(vec3 col, vec3 p) { float a = 1.0 - g_am; return mix(col, skyFog(normalize(p - u_eye)) * (1.0 - a), fogF(p) * (1.0 - 0.6 * a)); }\n' +
      'vec3 envMap(vec3 R, float ro) {\n' +   // lo que refleja una superficie si no hay nada mejor: cielo, horizonte y suelo, más borroso cuanto más áspera
      '  vec3 s = mix(skyFog(R), u_zen * 1.3 + u_skyA * 0.10, pow(smoothstep(0.0, 0.75, max(R.z, 0.0)), 0.7)); s = mix(s, u_skyA * 0.95, ro * 0.8);\n' +
      '  return mix(u_gndA * 0.75, s, smoothstep(-0.06 - 0.6 * ro, 0.06 + 0.6 * ro, R.z)) * g_am;\n' +
      '}\n';
  var LAMPS =
      'vec3 lamps(vec3 p, vec3 n, float wrap) {\n' +   // postes y brasas: caen con el cuadrado de la distancia y alumbran desde donde están
      '  vec3 c = vec3(0.0);\n' +
      '  for (int i = 0; i < 12; i++) {\n' +
      '    vec4 L = u_L[i]; if (L.w <= 0.0) continue; bool post = L.z > 80.0;\n' +
      '    vec3 q = vec3(L.xy, u_LZ[i] + (post ? 58.0 : 12.0)) - p; float l = length(q), k = clamp(1.0 - l / (L.z * (post ? 2.1 : 1.5)), 0.0, 1.0);\n' +
      '    c += lin(u_LC[i]) * L.w * k * k / (1.0 + l * l / (post ? 1500.0 : 300.0)) * (post ? 7.0 : 3.2) * (0.14 + 0.86 * max(0.0, (dot(n, q / l) + wrap) / (1.0 + wrap)));\n' +
      '  }\n' +
      '  return c;\n' +
      '}\n';

  /* Textura «HD» (AGRESTE.md «Calidad»). El arte del mundo es pixel art a 16 px por metro: de cerca, puros cuadraditos. hdTex() lo lee
     como un dibujo de vectores, por píxel de pantalla y sin texturas más grandes:
       · de cerca (menos de un texel por píxel): xBR (postfx.js): bordes, letras y rayas con curvas y diagonales nítidas a cualquier
         distancia; donde hay poco contraste (tierra, revoque) mezcla suave. En el celular (HDQ 1), una versión de 9 muestras;
       · de lejos o de refilón: 8 muestras a lo largo del estirón del texel (filtro anisótropo), sin hervidero ni manchas.
     u_tts = 1 / tamaño de la textura; u_hd = 0 la apaga. Un texel transparente nunca mancha a su vecino. */
  function hdFn() {
    var H = '#define HDQ ' + (COARSE ? 1 : 2) + '\nuniform vec2 u_tts; uniform float u_hd;\n' +
      'float hl(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }\n' +
      'vec4 hx(vec2 q, vec4 E) { vec4 s = texture2D(u_tex, q * u_tts); return s.a < 0.5 ? E : s; }\n' +
      'vec4 aniso(vec2 uv, vec2 m) { vec2 o = m * u_tts; vec4 s = vec4(0.0); for (int i = 0; i < ' + (COARSE ? 4 : 8) + '; i++) { vec4 q = texture2D(u_tex, uv + o * ((float(i) + 0.5) / ' + (COARSE ? '4.0' : '8.0') + ' - 0.5)); s += vec4(q.rgb * q.a, q.a); } return vec4(s.rgb / max(s.a, 0.001), s.a / ' + (COARSE ? '4.0' : '8.0') + '); }\n';
    H += COARSE ?
      // 9 muestras: la esquina se redondea si sus dos vecinos se parecen entre sí y no al centro
      'vec3 vecTex(vec2 p, float w, vec4 s0) {\n' +
      '  vec2 c = floor(p) + 0.5, q = p - c; vec4 E = texture2D(u_tex, c * u_tts); if (E.a < 0.5) return s0.rgb / max(s0.a, 0.01);\n' +
      '  vec2 sg = vec2(q.x < 0.0 ? -1.0 : 1.0, q.y < 0.0 ? -1.0 : 1.0), a = abs(q);\n' +
      '  vec3 X = hx(c + vec2(sg.x, 0.0), E).rgb, Y = hx(c + vec2(0.0, sg.y), E).rgb, D = hx(c + sg, E).rgb, X2 = hx(c - vec2(sg.x, 0.0), E).rgb, Y2 = hx(c - vec2(0.0, sg.y), E).rgb;\n' +
      '  float e = hl(E.rgb), x = hl(X), y = hl(Y), d = hl(D), con = min(abs(e - x), abs(e - y));\n' +
      '  float cut = smoothstep(0.07, 0.15, con) * step(abs(x - y) + 0.02, con) * step(abs(e - d), abs(x - y) + 0.3) * (1.0 - step(abs(e - d) + 0.03, abs(x - y)));\n' +
      '  cut *= 1.0 - step(abs(hl(X2) - x) + abs(hl(Y2) - y), 0.06);\n' +
      '  float th = max(step(0.10, min(abs(e - x), abs(e - hl(X2)))), step(0.10, min(abs(e - y), abs(e - hl(Y2))))), k1 = 0.5 + 0.24 * th;\n' +
      '  vec3 r = mix(E.rgb, abs(e - x) < abs(e - y) ? X : Y, cut * smoothstep(k1 - w, k1 + w, a.x + a.y));\n' +
      '  float lc = max(max(abs(e - x), abs(e - y)), abs(e - d));\n' +
      '  vec3 bil = mix(mix(E.rgb, X, a.x), mix(Y, D, a.x), a.y); return mix(r, bil, 1.0 - smoothstep(0.07, 0.16, lc));\n' +
      '}\n'
      :
      '#define HT(x, y) hx(c + vec2(x, y), E4).rgb\n' +
      'vec4 df(vec4 a, vec4 b) { return abs(a - b); }\n' +
      'vec4 neq(vec4 a, vec4 b) { return step(0.00002, abs(a - b)); }\n' +
      'vec4 eqf(vec4 a, vec4 b) { return 1.0 - step(0.30, abs(a - b)); }\n' +
      'vec4 wdd(vec4 a, vec4 b, vec4 c, vec4 d, vec4 e, vec4 f, vec4 g, vec4 h) { return df(a, b) + df(a, c) + df(d, e) + df(d, f) + 4.0 * df(g, h); }\n' +
      'float cdf(vec3 a, vec3 b) { vec3 d = abs(a - b); return d.r + d.g + d.b; }\n' +
      'vec3 vecTex(vec2 p, float dl, vec4 s0) {\n' +
      '  vec2 c = floor(p) + 0.5, fp = p - floor(p); vec4 E4 = texture2D(u_tex, c * u_tts); if (E4.a < 0.5) return s0.rgb / max(s0.a, 0.01); vec3 E = E4.rgb;\n' +
      '  vec3 A1 = HT(-1.0, -2.0), B1 = HT(0.0, -2.0), C1 = HT(1.0, -2.0), A0 = HT(-2.0, -1.0), A = HT(-1.0, -1.0), B = HT(0.0, -1.0), C = HT(1.0, -1.0), C4 = HT(2.0, -1.0);\n' +
      '  vec3 D0 = HT(-2.0, 0.0), D = HT(-1.0, 0.0), F = HT(1.0, 0.0), F4 = HT(2.0, 0.0), G0 = HT(-2.0, 1.0), G = HT(-1.0, 1.0), H = HT(0.0, 1.0), I = HT(1.0, 1.0), I4 = HT(2.0, 1.0), G5 = HT(-1.0, 2.0), H5 = HT(0.0, 2.0), I5 = HT(1.0, 2.0);\n' +
      '  float lA = hl(A), lB = hl(B), lC = hl(C), lD = hl(D), lE = hl(E), lF = hl(F), lG = hl(G), lH = hl(H), lI = hl(I);\n' +
      '  vec4 e = vec4(lE), f = vec4(lF, lF, lD, lD), h = vec4(lH, lB, lB, lH), i = vec4(lI, lC, lA, lG), b = vec4(lB, lH, lH, lB), d = vec4(lD, lD, lF, lF), cc = vec4(lC, lI, lG, lA), g = vec4(lG, lA, lC, lI);\n' +
      '  vec4 f4 = vec4(hl(F4), hl(F4), hl(D0), hl(D0)), h5 = vec4(hl(H5), hl(B1), hl(B1), hl(H5)), i4 = vec4(hl(I4), hl(C4), hl(A0), hl(G0)), i5 = vec4(hl(I5), hl(C1), hl(A1), hl(G5));\n' +
      '  vec4 r1 = neq(e, f) * neq(e, h) * clamp((1.0 - eqf(f, b)) * (1.0 - eqf(h, d)) + eqf(e, i) * (1.0 - eqf(f, i4)) * (1.0 - eqf(h, i5)) + eqf(e, g) + eqf(e, cc), 0.0, 1.0);\n' +
      '  vec4 rL = neq(e, g) * neq(d, g), rU = neq(e, cc) * neq(b, cc);\n' +
      '  vec4 edr = step(wdd(e, cc, g, i, h5, f4, h, f) + 0.00001, wdd(h, d, i5, f, i4, b, e, i)) * r1;\n' +
      '  vec4 eL = step(2.0 * df(f, g), df(h, cc)) * rL, eU = step(2.0 * df(h, cc), df(f, g)) * rU;\n' +
      '  vec4 u = vec4(fp.x, fp.x, 1.0 - fp.x, 1.0 - fp.x), v = vec4(fp.y, 1.0 - fp.y, 1.0 - fp.y, fp.y), w = vec4(dl);\n' +
      // trazo de un texel (letras de los letreros) o hueco de un texel: solo se le redondea la esquina, o la A terminaba en M
      '  float th = max(step(0.10, min(abs(lE - lD), abs(lE - lF))), step(0.10, min(abs(lE - lB), abs(lE - lH)))); eL *= 1.0 - th; eU *= 1.0 - th; float k1 = 1.5 + 0.24 * th;\n' +
      '  vec4 m = max(edr * smoothstep(k1 - w * 1.414, k1 + w * 1.414, u + v), max(edr * eL * smoothstep(1.0 - w * 1.118, 1.0 + w * 1.118, v + 0.5 * u), edr * eU * smoothstep(2.0 - w * 2.236, 2.0 + w * 2.236, 2.0 * u + v)));\n' +
      '  m *= smoothstep(vec4(0.05), vec4(0.12), max(df(e, f), df(e, h)));\n' +
      '  vec4 px = step(df(e, f), df(e, h));\n' +
      '  vec3 r1c = mix(mix(E, mix(H, F, px.x), m.x), mix(B, D, px.z), m.z), r2c = mix(mix(E, mix(B, F, px.y), m.y), mix(H, D, px.w), m.w);\n' +
      '  vec3 o = mix(r1c, r2c, step(cdf(E, r1c), cdf(E, r2c)));\n' +
      // el borde recto entre dos texeles también va con antialias, del ancho de un píxel de pantalla
      '  vec2 q = fp - 0.5, a = abs(q); vec3 sx = q.x < 0.0 ? D : F, sy = q.y < 0.0 ? B : H, sd = q.x < 0.0 ? (q.y < 0.0 ? A : G) : (q.y < 0.0 ? C : I);\n' +
      '  o = mix(o, mix(o, sx, 0.5), smoothstep(0.5 - dl, 0.5, a.x) * (1.0 - step(0.02, cdf(o, E)))); o = mix(o, mix(o, sy, 0.5), smoothstep(0.5 - dl, 0.5, a.y) * (1.0 - step(0.02, cdf(o, E))));\n' +
      '  float lc = max(max(abs(lE - hl(sx)), abs(lE - hl(sy))), abs(lE - hl(sd)));\n' +
      '  return mix(o, mix(mix(E, sx, a.x), mix(sy, sd, a.x), a.y), 1.0 - smoothstep(0.07, 0.15, lc));\n' +
      '}\n';
    return H +
      // devuelve el color; k = cuánto de «cerca» (para el relieve)
      'vec4 hdTex(vec2 uv, out float k) {\n' +
      '  vec4 s0 = texture2D(u_tex, uv); k = 0.0; if (u_hd < 0.5) return s0;\n' +
      '  vec2 p = uv / u_tts, dx = dFdx(p), dy = dFdy(p); float lx = length(dx), ly = length(dy), f = max(lx, ly); k = 1.0 - smoothstep(0.35, 0.9, f);\n' +
      '  float w = smoothstep(0.7, 1.05, f); vec3 c = s0.rgb / max(s0.a, 0.01);\n' +
      '  if (w < 1.0) { vec2 wp = vec2(sin(p.y * 1.9 + 1.4 * sin(p.x * 1.3 + p.y * 0.37)), sin(p.x * 1.7 + 1.3 * sin(p.y * 1.5 - p.x * 0.41))) * 0.05 + vec2(sin(p.y * 5.3 + p.x * 2.1), sin(p.x * 4.7 - p.y * 2.6)) * 0.025; c = vecTex(p + wp * k, clamp(f * 0.6, 0.045, 0.45), s0); }\n' +   // la pintura no sigue una cuadrícula: el borde tiembla un poco
      '  if (w > 0.0) { vec4 an = aniso(uv, lx > ly ? dx : dy); c = mix(c, an.rgb, w); s0.a = mix(s0.a, an.a, w); }\n' +
      '  return vec4(c, s0.a);\n' +
      '}\n' +
      // relieve: lo claro del dibujo sale, lo oscuro se hunde (normal desde la pendiente en pantalla, sin importar cómo van las uv)
      'vec3 reliefN(vec3 n, vec3 p, float h, float k) {\n' +
      '  vec3 sx = dFdx(p), sy = dFdy(p), r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1);\n' +
      '  vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2) / max(abs(det), 1e-6); float gl = length(g); g *= min(1.0, 1.1 / max(gl, 1e-4));\n' +
      '  return normalize(n - k * g);\n' +
      '}\n';
  }
  // mundo estático (suelo, edificios, manto). Mismos atributos que iso3d.js: se cambia solo el sombreador de color
  // el metal pide una novena unidad de textura (la 6 es del mapa de sombras de WebGL 2): solo en computadora y si la tarjeta la tiene
  // v0.21: la sombra lejana va en la unidad 9 y la máscara del agua en la 10 (0 dibujo, 1–4 y 7–8 materiales, 5 sombras, 6 sombras WebGL 2)
  function unitsOk(X) { return X.gl.getParameter(X.gl.MAX_TEXTURE_IMAGE_UNITS) > 10; }
  function mtlOk(X) { return !COARSE && X.gl.getParameter(X.gl.MAX_TEXTURE_IMAGE_UNITS) > 8; }
  function fsWorld(X) {
    return X.HEAD + ACH.optica.defs(X.gl) + X.LIGHT_FN + COMMON + LAMPS +
      'uniform sampler2D u_tex; uniform float u_cut; uniform float u_mode; uniform float u_dlift; uniform float u_wet; uniform float u_time; uniform float u_pass; uniform float u_nk; uniform float u_ux; uniform float u_ssr;\n' +
      'uniform sampler2D u_mA; uniform sampler2D u_mC; uniform sampler2D u_mD; uniform sampler2D u_mB; uniform sampler2D u_mP;\n' +
      (mtlOk(X) ? '#define MTL 1\nuniform sampler2D u_mM;\n' : '') +
      'uniform vec4 u_dk[4]; uniform float u_dkz[4]; uniform float u_dkm[4];\n' +
      'uniform float u_smp; uniform vec2 u_gts; uniform float u_det; uniform vec3 u_sunW; uniform float u_sunK; uniform float u_water; uniform sampler2D u_wm; uniform vec2 u_wmS;\n' +
      'varying vec2 v_uv; varying float v_shade; varying vec3 v_p; varying float v_a; varying float v_h;\n' +
      X.DETAIL_FN + X.SMOOTH_FN + hdFn() + 'uniform float u_rel;\n' +
      // de qué está hecha la pared, según el color del dibujo (AGRESTE.md «Superficies»): ladrillo = rojo anaranjado, ni muy claro ni muy oscuro
      'float satC(vec3 c) { float mx = max(c.r, max(c.g, c.b)); return (mx - min(c.r, min(c.g, c.b))) / max(mx, 0.001); }\n' +
      'float dq(vec3 c, float s0, float h0) { return max(abs(satC(c) - s0), abs(hl(c) - h0) * 1.3); }\n' +   // cuánto cambia un texel: de tono o de luz
      'float brickW(vec3 c) { float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), s = (mx - mn) / max(mx, 0.001), l = hl(c), gr = c.g / max(c.r, 0.001), bg = c.b / max(c.g, 0.001);\n' +
      '  return step(mx, c.r + 0.0001) * smoothstep(0.24, 0.34, s) * (1.0 - smoothstep(0.80, 0.92, s)) * smoothstep(0.32, 0.40, gr) * (1.0 - smoothstep(0.70, 0.78, gr)) * (1.0 - smoothstep(0.85, 1.0, bg)) * smoothstep(0.06, 0.11, l) * (1.0 - smoothstep(0.50, 0.60, l)); }\n' +
      // alrededor, en promedio, casi todo es ladrillo y mortero (rojizo apagado): así una ventana o un letrero no se vuelven ladrillo
      'float brickL(vec3 c) { float mx = max(c.r, max(c.g, c.b)), s = (mx - min(c.r, min(c.g, c.b))) / max(mx, 0.001), l = hl(c);\n' +
      '  return step(mx, c.r + 0.0001) * smoothstep(0.12, 0.2, s) * (1.0 - smoothstep(0.86, 0.94, c.g / max(c.r, 0.001))) * smoothstep(0.06, 0.11, l) * (1.0 - smoothstep(0.52, 0.62, l)); }\n' +
      'void main() {\n  g_am = mix(1.0, ' + (IN3 ? IN3.P.amb.toFixed(3) : '1.0') + ', adentro(v_p));\n' +
      '  if (u_mode > 0.5) {\n' +
      '    if (v_uv.x < 0.0 || v_uv.y < 0.0 || v_uv.x > 1.0 || v_uv.y > 1.0) discard;\n' +
      '    for (int i = 0; i < 4; i++) {\n' +
      '      if (u_dkm[i] < 0.5) continue;\n' +
      '      vec4 R = u_dk[i];\n' +
      '      if (v_p.x < R.x || v_p.x > R.z || v_p.y < R.y || v_p.y > R.w) continue;\n' +
      '      if (u_dkm[i] < 1.5 ? v_p.z < u_dkz[i] - 4.0 : v_p.z > u_dkz[i] - 4.0) discard;\n' +
      '    }\n' +
      '    vec4 o = texture2D(u_tex, v_uv); if (o.a < 0.01) discard;\n' +
      '    if (u_mode > 1.5) { gl_FragColor = OUT(lin(o.rgb) * u_ux, o.a); return; }\n' +   // la capa de efectos: sin luz
      '    vec3 up = vec3(0.0, 0.0, 1.0);\n' +
      '    vec3 lt = u_skyA * g_am + u_sunC * max(u_sunD.z, 0.0) * shadowAt(v_p, up) + lamps(v_p, up, 0.1) + handLight(v_p, up, 0.1);\n' +
      '    gl_FragColor = OUT(aired(lin(o.rgb) * lt, v_p), o.a); return;\n' +
      '  }\n' +
      '  if (u_pass < 0.5 ? v_a < 0.995 : (v_a >= 0.995 || v_a < 0.01)) discard;\n' +   // lo que tapa a Alexander va aparte, desvanecido
      '  vec3 n = normalize(cross(dFdx(v_p), dFdy(v_p))); vec3 V = u_eye - v_p; float dist = length(V); V /= dist; if (dot(n, V) < 0.0) n = -n;\n' +
      '  bool wall = abs(n.z) < 0.6;\n' +
      '  float hk; vec4 t = hdTex(v_uv, hk); if (t.a < u_cut) discard; float lum0 = hl(texture2D(u_tex, v_uv).rgb);\n' +
      '  float nearK = 1.0 - smoothstep(120.0, 420.0, dist * u_nk);\n' +
      '  if (u_smp > 0.5 && u_hd < 0.5) t.rgb = mix(t.rgb, smoothGround(v_uv, t.rgb), wall ? 0.85 : 1.0);\n' +
      '  vec3 alb = t.rgb, gn = n; float ro = 0.86, glass = 0.0, pud = 0.0, cav = 1.0, mtl = 0.0, wat = 0.0, foam = 0.0, foamL = 0.0, wh = 0.0, wref = 0.0; vec3 wn = vec3(0.0, 0.0, 1.0);\n' +
      '  if (wall) {\n' +
      '    vec2 q = vec2(abs(n.x) > abs(n.y) ? v_p.y : v_p.x, v_p.z);\n' +
      '    vec4 m1 = texture2D(u_mC, q / 52.0), m2 = texture2D(u_mC, vec2(q.y, -q.x) / 17.0 + 0.37);\n' +
      '    float st = vn(vec2(q.x * 0.33, q.y * 0.045)), big = vn(q * 0.06 + 5.0), pl = vn(q * 0.35), fi = m2.b * 1.12;\n' +
      '    float h = v_h < 900.0 ? v_h : 60.0;\n' +
      // superficies de cerca: ladrillo, metal (la cortina: listones de 3 texeles) o tarrajeo; el color de fondo sale del dibujo, el detalle de los materiales
      '    float wB = 0.0, wM = 0.0, nr = u_hd > 0.5 ? 1.0 - smoothstep(260.0, 720.0, dist) : 0.0; vec4 bt = vec4(0.5, 0.5, 0.5, 0.0), pt = vec4(0.5, 0.5, 0.5, 0.0), mm = pt, p2 = pt; vec2 g2 = vec2(0.0);\n' +
      '    if (nr > 0.0) {\n' +
      '      vec2 o = u_tts; vec3 l1 = texture2D(u_tex, v_uv + o).rgb, l2 = texture2D(u_tex, v_uv - o).rgb, l3 = texture2D(u_tex, v_uv + vec2(o.x, -o.y)).rgb, l4 = texture2D(u_tex, v_uv + vec2(-o.x, o.y)).rgb, lp = 0.25 * (l1 + l2 + l3 + l4);\n' +
      '      vec2 c0 = (floor(v_uv / u_tts - 0.5) + 0.5) * u_tts;\n' +   // los 4 texeles de alrededor: basta uno de ladrillo neto (las juntas del dibujo no lo son)
      '      vec3 e1 = texture2D(u_tex, c0).rgb, e2 = texture2D(u_tex, c0 + vec2(u_tts.x, 0.0)).rgb, e3 = texture2D(u_tex, c0 + vec2(0.0, u_tts.y)).rgb, e4 = texture2D(u_tex, c0 + u_tts).rgb;\n' +
      // el dibujo de ladrillo alterna hiladas (saturadas) y juntas (grises) hacia arriba Y hacia abajo; una pared pintada de naranja es pareja
      // (y en su borde solo cambia hacia un lado): esa queda de tarrajeo
      '      vec2 pm = (floor(v_uv / u_tts) + 0.5) * u_tts, vy = vec2(0.0, u_tts.y); vec3 m0 = texture2D(u_tex, pm).rgb; float s0 = satC(m0), h0 = hl(m0);\n' +
      '      vec3 su = vec3(dq(texture2D(u_tex, pm - vy).rgb, s0, h0), dq(texture2D(u_tex, pm - 3.0 * vy).rgb, s0, h0), dq(texture2D(u_tex, pm - 6.0 * vy).rgb, s0, h0));\n' +
      '      vec3 sd = vec3(dq(texture2D(u_tex, pm + vy).rgb, s0, h0), dq(texture2D(u_tex, pm + 3.0 * vy).rgb, s0, h0), dq(texture2D(u_tex, pm + 6.0 * vy).rgb, s0, h0));\n' +
      '      float sc = min(max(su.x, max(su.y, su.z)), max(sd.x, max(sd.y, sd.z)));\n' +
      '#if HDQ > 1\n' +   // también de costado: hay paredes cuyo dibujo va girado en la textura
      '      vec2 vx = vec2(u_tts.x, 0.0); vec3 sl = vec3(dq(texture2D(u_tex, pm - vx).rgb, s0, h0), dq(texture2D(u_tex, pm - 3.0 * vx).rgb, s0, h0), dq(texture2D(u_tex, pm - 6.0 * vx).rgb, s0, h0));\n' +
      '      vec3 sr = vec3(dq(texture2D(u_tex, pm + vx).rgb, s0, h0), dq(texture2D(u_tex, pm + 3.0 * vx).rgb, s0, h0), dq(texture2D(u_tex, pm + 6.0 * vx).rgb, s0, h0)); sc = max(sc, min(max(sl.x, max(sl.y, sl.z)), max(sr.x, max(sr.y, sr.z))));\n' +
      '#endif\n' +
      '      wB = brickL(lp) * max(max(brickW(e1), brickW(e2)), max(brickW(e3), brickW(e4))) * max(smoothstep(0.035, 0.09, sc), (1.0 - smoothstep(0.33, 0.40, hl(lp))) * smoothstep(34.0, 40.0, h));\n' +   // o es rojo oscuro: el ladrillo dibujado a media resolución queda parejo. Menos en los 2 m de abajo: ahí va el zócalo pintado de paintWall() (rojo oscuro parejo, es pintura)
      '#ifdef MTL\n' +
      '      vec2 pc = (floor(v_uv / u_tts) + 0.5) * u_tts, oy = vec2(0.0, u_tts.y), ox = vec2(u_tts.x, 0.0);\n' +
      '      float y0 = hl(texture2D(u_tex, pc).rgb), y1 = hl(texture2D(u_tex, pc + oy).rgb), y2 = hl(texture2D(u_tex, pc + 2.0 * oy).rgb), y3 = hl(texture2D(u_tex, pc + 3.0 * oy).rgb), y4 = hl(texture2D(u_tex, pc + 4.0 * oy).rgb), y5 = hl(texture2D(u_tex, pc + 5.0 * oy).rgb);\n' +
      '      float z1 = hl(texture2D(u_tex, pc - oy).rgb), z2 = hl(texture2D(u_tex, pc - 2.0 * oy).rgb), z3 = hl(texture2D(u_tex, pc - 3.0 * oy).rgb), xa = hl(texture2D(u_tex, pc + ox).rgb), xb = hl(texture2D(u_tex, pc - ox).rgb);\n' +
      '      float amp = max(y0, max(y1, y2)) - min(y0, min(y1, y2)), per = min(abs(y0 - y3) + abs(y1 - y4) + abs(y2 - y5), abs(y0 - z3) + abs(y2 - z1) + abs(y1 - z2)), hz = abs(xa - y0) + abs(xb - y0);\n' +
      '      wM = smoothstep(0.035, 0.07, amp) * (1.0 - smoothstep(0.35, 0.7, per / max(amp, 0.001))) * (1.0 - smoothstep(0.35, 0.7, hz / max(amp, 0.001)));\n' +
      '#endif\n' +
      '      wB *= 1.0 - wM; float kB = wB * nr, kM = wM * nr, kP = (1.0 - wB - wM) * nr;\n' +
      '      if (kB > 0.0) { bt = texture2D(u_mB, q / vec2(15.6, 24.0)); float hv = vn(q * 0.23 + 17.0) - 0.5;\n' +   // 4 ladrillos de 3,9 px × 16 hiladas de 1,5 px
      '        vec3 bc = max(mix(vec3(hl(lp)), lp, 1.4), 0.0) * (0.62 + 0.76 * bt.b) * vec3(1.0 + 0.10 * hv, 1.0 - 0.02 * hv, 1.0 - 0.10 * hv), mo = vec3(hl(lp)) * vec3(1.10, 1.04, 0.93) * (1.15 + 0.5 * (bt.b - 0.5)) + 0.06;\n' +
      '        alb = mix(alb, mix(bc, mo, bt.a), kB); g2 += (bt.xy * 2.0 - 1.0) * 1.6 * kB; }\n' +
      '#ifdef MTL\n' +
      '      if (kM > 0.0) { mm = texture2D(u_mM, q / 32.0); float ru = mm.a * (0.35 + 0.65 * smoothstep(0.25, 0.8, 0.5 * st + 0.5 * big + 0.4 * smoothstep(30.0, 0.0, h)));\n' +   // el óxido sube desde abajo y sigue las chorreras
      '        alb = mix(alb, mix(alb * (0.85 + 0.3 * mm.b), vec3(0.36, 0.17, 0.08) * (0.7 + 0.6 * mm.b), ru), kM); mtl = kM * smoothstep(0.62, 0.78, mm.b) * (1.0 - ru); mm.a = ru; g2 += (mm.xy * 2.0 - 1.0) * 0.9 * kM; }\n' +
      '#endif\n' +
      '      if (kP > 0.0) { pt = texture2D(u_mP, q / 48.0); p2 = texture2D(u_mP, vec2(q.y, -q.x) / 13.0 + 0.61);\n' +
      '        float fl = pt.a * smoothstep(0.45, 0.72, 0.6 * big + 0.4 * st + 0.25 * smoothstep(40.0, 0.0, h)); pt.a = fl;\n' +   // la pintura se pela donde más le cae el agua y junto al suelo
      '        alb *= mix(1.0, (pt.b * 0.6 + p2.b * 0.4) * 2.0, 0.7 * kP); alb = mix(alb, vec3(0.47, 0.45, 0.41) * (0.8 + 0.4 * p2.b), fl * 0.9 * kP); g2 += ((pt.xy * 2.0 - 1.0) * 0.7 + (p2.yx * vec2(-2.0, 2.0) + vec2(1.0, -1.0)) * 0.5) * kP; }\n' +
      '      wB = kB; wM = kM; pt.a *= kP; mm.a *= kM;\n' +
      '    }\n' +
      '    alb *= (0.84 + 0.14 * pl) * mix(1.0, m1.b * 2.25, 0.85 * (1.0 - 0.6 * wB - 0.5 * wM)) * mix(1.0, m2.b * 2.25, 0.5 * nearK * (1.0 - max(wB, wM)));\n' +
      '    alb *= 1.0 - 0.38 * smoothstep(0.52, 0.86, st);\n' +   // chorreras de lluvia y hollín
      '    float fe = big * 0.70 + 0.19 * vn(q * 0.17 + 3.0) + 0.15 * vn(q * 0.52 + 8.0) + 0.07 * vn(q * 1.7) + 0.05 * (m2.b - 0.45) + 0.03 * (m1.b - 0.45);\n' +
      '    float gl0 = smoothstep(0.015, 0.06, t.b - t.r) * (1.0 - smoothstep(0.30, 0.42, hl(t.rgb))) * step(0.0, t.g - t.r), fall = (1.0 - gl0) * (1.0 - wB) * smoothstep(0.700, 0.722, fe), lip = fall * (1.0 - smoothstep(0.722, 0.752, fe));\n' +   // revoque caído: de cerca se ven los ladrillos y el borde del revoque
      '    vec3 raw = vec3(0.34, 0.31, 0.27) * (0.75 + 0.55 * fi); float bm = 0.0;\n' +
      '    if (u_hd > 0.5) { vec2 bq = q / vec2(3.9, 1.5); bq.x += 0.5 * mod(floor(bq.y), 2.0); vec2 bf = fract(bq), bi = floor(bq); vec2 bw = vec2(0.045, 0.11); vec2 bs = smoothstep(vec2(0.0), bw, bf) * smoothstep(vec2(0.0), bw, 1.0 - bf); bm = bs.x * bs.y;\n' +
      '      vec3 brk = mix(vec3(0.40, 0.375, 0.34), vec3(0.50, 0.255, 0.175) * (0.70 + 0.5 * hs(bi)), bm) * (0.6 + 0.8 * fi); raw = mix(raw, brk, 1.0 - smoothstep(110.0, 330.0, dist)); }\n' +
      '    alb = mix(alb, raw, (u_hd > 0.5 ? 0.94 : 0.5) * fall); cav = 1.0 - 0.45 * lip * nearK;\n' +
      '    alb = mix(alb, vec3(0.23, 0.235, 0.15) * (0.6 + 0.8 * fi), 0.62 * smoothstep(20.0, 0.0, h + 13.0 * (pl - 0.5)));\n' +   // humedad y musgo al pie
      '    float cr = abs(vn(q * 0.14 + 9.0) - 0.5); alb *= 1.0 - 0.45 * nearK * smoothstep(0.010, 0.0, cr);\n' +   // rajaduras
      '    vec3 tx = abs(n.x) > abs(n.y) ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0), n0 = n; vec2 g = (m1.xy * 2.0 - 1.0) * 1.1 + (m2.yx * vec2(-2.0, 2.0) + vec2(1.0, -1.0)) * 0.6 * nearK;\n' +
      '    g = g * (1.0 - max(wB, wM)) + g2;\n' +
      '    n = normalize(n + (tx * g.x + vec3(0.0, 0.0, 1.0) * g.y) * 0.62); ro = mix(m1.a, 0.93, fall);\n' +
      '    ro = mix(ro, mix(0.80, 0.95, bt.a), wB); ro = mix(ro, mix(0.36 - 0.12 * (mm.b - 0.5), 0.90, mm.a / max(wM, 0.001)), wM); ro = mix(ro, 0.95, pt.a);\n' +   // ladrillo áspero, mortero más; el metal pintado brilla, el óxido no
      '    if (hk > 0.0 && u_rel > 0.0) { n = reliefN(n, v_p, lum0 * 1.5 - fall * 0.9 + bm * fall * 0.45, u_rel * hk * (1.0 - 0.85 * wB - 0.5 * (1.0 - wB - wM) * nr));\n' +
      '      glass = gl0; n = normalize(mix(n, n0, glass * 0.985)); alb = mix(alb, t.rgb * 0.55, glass); ro = mix(ro, 0.07, glass); }\n' +   // vidrio: lo azul oscuro y liso de las fachadas
      '  } else if (n.z > 0.0) {\n' +
      '    vec4 m = mats(alb); vec2 w = v_p.xy; float big = vn(w * 0.021), md = vn(w * 0.11), hard = m.x + m.y, soft = m.z + m.w;\n' +
      '    vec4 a1 = texture2D(u_mA, w / 58.0), c1 = texture2D(u_mC, w / 60.0), d1 = texture2D(u_mD, w / 50.0); vec2 w2 = vec2(w.x * 0.8 - w.y * 0.6, w.x * 0.6 + w.y * 0.8); float mac = texture2D(u_mC, w2 / 260.0).b * 1.12 + texture2D(u_mD, w2 / 410.0 + 0.3).b * 1.12;\n' +   // grande y girado: que no se note que la textura se repite
      '    alb = cesped(alb, seco(w), m.z * 0.78); alb *= 1.0 - m.z * 0.30;\n' +   // el verde del dibujo, apagado y a manchas
      '    float cr = abs(vn(w * 0.060 + 3.0) + 0.30 * vn(w * 0.31) + 0.17 * vn(w * 1.15 + 7.0) + 0.08 * vn(w * 3.1) - 0.78), crk = hard * smoothstep(0.011, 0.002, cr) * smoothstep(0.46, 0.62, vn(w * 0.023 + 40.0));\n' +
      '    float dirt = hard * smoothstep(0.54, 0.82, big + 0.22 * (md - 0.5) + 0.35 * (d1.b - 0.42)) * 0.72;\n' +   // tierra que ganó la calle
      '    vec4 mt = a1 * m.x + c1 * m.y + d1 * soft + vec4(0.5, 0.5, 0.44, 0.30) * clamp(1.0 - hard - soft, 0.0, 1.0); mt = mix(mt, d1, max(dirt, crk));\n' +
      '    alb *= mt.b * 2.25 * mix(1.0, mac, 0.55); alb = mix(alb, vec3(0.36, 0.305, 0.225) * d1.b * 2.3, dirt); alb = mix(alb, vec3(0.17, 0.165, 0.12), crk * 0.6);\n' +
      '    pud = hard * u_wet * smoothstep(0.60, 0.665, vn(w * 0.017 + 11.0) + 0.16 * (md - 0.5) - 0.10 * (mt.b - 0.45)); float damp = max(pud, hard * u_wet * smoothstep(0.44, 0.66, vn(w * 0.017 + 11.0) + 0.10 * (md - 0.5)));\n' +
      '    alb *= 1.0 - 0.42 * damp - 0.18 * pud; ro = mix(mt.a, mt.a * 0.52, damp * 0.85);\n' +   // mojado: más oscuro y más liso
      '    n = normalize(vec3(n.xy + (mt.xy * 2.0 - 1.0) * vec2(1.15) * (1.0 - pud) * mix(1.0, 0.6, damp), n.z)); cav = 1.0 - 0.35 * crk * nearK;\n' +
      // v0.21: AGUA (el mar, la bahía, la playa): olas que corren (cinco trenes con la dispersión del agua honda: c = raíz de g/k) + rizos de viento;
      // espuma en las crestas y contra la orilla (donde el dibujo de al lado ya no es agua). AGRESTE.md «El agua».
      '    float wmk = u_wmS.x > 0.0 ? texture2D(u_wm, w * u_wmS).r : 0.0;\n' +
      '    wat = u_water * (u_wmS.x > 0.0 ? smoothstep(0.3, 0.7, wmk) : clamp(1.0 - hard - soft, 0.0, 1.0));\n' +
      '    if (wat > 0.02) {\n' +
      '      vec2 wm = w / 16.0, sl = vec2(0.0); float tt = u_time;\n' +
      '      for (int i = 0; i < 5; i++) { float fi = float(i), an = 0.55 + fi * 1.37 + 0.35 * sin(fi * 2.1), L = 9.0 * pow(0.62, fi), k = 6.2832 / L, A = 0.075 * L / 9.0 * (fi < 0.5 ? 1.4 : 1.0);\n' +
      '        vec2 d = vec2(cos(an), sin(an)); float ph = k * dot(d, wm) - sqrt(9.8 * k) * tt + fi * 1.7; sl += d * (A * k * cos(ph)); wh += A * sin(ph); }\n' +
      '      vec2 rp = wm * 3.1 + vec2(tt * 0.35, -tt * 0.22); float r0 = vn(rp) + 0.5 * vn(rp * 2.3 + 4.0);\n' +
      '      vec2 rg = vec2(vn(rp + vec2(0.07, 0.0)) + 0.5 * vn((rp + vec2(0.07, 0.0)) * 2.3 + 4.0) - r0, vn(rp + vec2(0.0, 0.07)) + 0.5 * vn((rp + vec2(0.0, 0.07)) * 2.3 + 4.0) - r0);\n' +
      '      sl += rg / 0.07 * 0.02 * nearK;\n' +
      '      sl *= mix(1.0, 0.3, smoothstep(250.0, 1500.0, dist));\n' +   // de lejos las olas chicas se pierden (y no titilan)
      '      wn = normalize(vec3(-sl, 1.0));\n' +
      '      foam = smoothstep(0.19, 0.32, wh + 0.12 * (vn(wm * 1.7 + tt * 0.2) - 0.5)) * smoothstep(0.45, 0.75, vn(wm * 4.0 + tt * 0.5)) * 0.35;\n' +
      '      float land = 0.0;\n' +
      '      if (u_wmS.x > 0.0) { for (int j = 0; j < 4; j++) { vec2 o = vec2(j == 0 ? 1.0 : j == 1 ? -1.0 : 0.0, j == 2 ? 1.0 : j == 3 ? -1.0 : 0.0) * 9.0; land = max(land, 1.0 - texture2D(u_wm, (w + o) * u_wmS).r); } land = smoothstep(0.25, 0.75, max(land, 1.0 - wmk)); }\n' +
      '      else { vec2 du = vec2(length(dFdx(v_uv)), length(dFdy(v_uv))) / max(vec2(length(dFdx(v_p.xy)), length(dFdy(v_p.xy))), vec2(1e-3)) * 15.0;\n' +
      '        for (int j = 0; j < 4; j++) { vec2 o = vec2(j == 0 ? 1.0 : j == 1 ? -1.0 : 0.0, j == 2 ? 1.0 : j == 3 ? -1.0 : 0.0) * du; vec4 mm = mats(texture2D(u_tex, v_uv + o).rgb); land = max(land, mm.x + mm.y + mm.z + mm.w); } }\n' +
      '      foamL = land;\n' +
      '      foam = max(foam, land * smoothstep(0.42, 0.78, vn(wm * 3.2 + vec2(tt * 0.3, 0.0)) * 0.7 + 0.3 * vn(wm * 9.0 - tt * 0.6) + 0.25 * sin(tt * 1.4 + vn(wm * 0.7) * 6.0)) * 0.7);\n' +   // la ola que revienta en la orilla
      '      ro = 0.04;\n' +
      '    }\n' +
      '  }\n' +
      '  float sh = shadowAt(v_p, gn), nl = max(dot(n, u_sunD), 0.0) * smoothstep(-0.02, 0.10, dot(gn, u_sunD));\n' +
      '  float foot = wall && v_h < 900.0 ? mix(0.55, 1.0, smoothstep(0.0, 22.0, v_h)) : 1.0;\n' +
      '  vec3 B = lin(alb), hd; float hkk = handK(v_p, hd);\n' +
      '  vec3 lt = mix(u_gndA, u_skyA, 0.5 + 0.5 * n.z) * g_am * foot * cav + u_sunC * nl * sh * cav + lamps(v_p, n, 0.05) + u_flC.rgb * u_fl.w * hkk * max(dot(n, hd), 0.0);\n' +
      '  float nv = max(dot(n, V), 0.03); vec3 F0 = mix(vec3(0.04), B, mtl), c = B * lt * (1.0 - mtl);\n' +
      '  c += (ggx(n, V, u_sunD, max(ro, 0.09), F0) * u_sunC * sh + ggx(n, V, hd, max(ro, 0.12), F0) * u_flC.rgb * u_fl.w * hkk) * (1.0 - pud);\n' +
      '  c += envF(F0, ro, nv) * envMap(reflect(-V, n), ro) * foot * cav * (1.0 - max(pud, glass)) * 0.8;\n' +
      '  if (wat > 0.02) {\n' +   // agua: lo hondo, la luz que atraviesa la cresta, el cielo con las olas (Fresnel) y el brillo del sol
      '    float wnv = max(dot(wn, V), 0.02), F = 0.02 + 0.98 * pow(1.0 - wnv, 5.0);\n' +
      // color del agua: hondo azul verdoso, turquesa donde se hace baja (cerca de la orilla); del dibujo solo queda un asomo del fondo
      '    float shl = clamp(foamL * 0.85 + 0.35 * (vn(v_p.xy * 0.004) - 0.5) + 0.25 * (hl(t.rgb) - 0.35), 0.0, 1.0);\n' +
      '    vec3 body = mix(vec3(0.0035, 0.024, 0.036), vec3(0.020, 0.105, 0.100), shl);\n' +
      '    body = mix(body, B * vec3(0.10, 0.20, 0.20), 0.12 * shl);\n' +
      '    body *= u_skyA * 0.9 + u_sunC * sh * max(u_sunD.z, 0.0) * 0.24;\n' +
      '    float sss = pow(max(dot(-V, u_sunD) * 0.5 + 0.5, 0.0), 4.0) * smoothstep(-0.05, 0.25, wh);\n' +
      '    body += vec3(0.010, 0.060, 0.050) * u_sunC * sh * sss;\n' +
      '    bool ssrOn = u_ssr > 0.5 && u_pass < 0.5;\n' +
      '    vec3 wc = body * (1.0 - F) + envMap(reflect(-V, wn), 0.02) * F * (ssrOn ? 0.55 : 1.0) + ggx(wn, V, u_sunD, 0.05, vec3(0.02)) * u_sunC * sh * 1.5 + lamps(v_p, wn, 0.05) * 0.15;\n' +
      '    vec3 fo = vec3(0.80, 0.82, 0.80) * (mix(u_gndA, u_skyA, 0.8) + u_sunC * sh * max(u_sunD.z, 0.0)) * 0.9;\n' +
      '    foam = clamp(foam, 0.0, 1.0); wc = mix(wc, fo, foam);\n' +
      '    c = mix(c, wc, wat); wref = ssrOn ? wat * F * 0.45 * (1.0 - foam) : 0.0;\n' +
      '  }\n' +
      '  float w = max(max(pud * (0.03 + 0.97 * pow(1.0 - max(V.z, 0.0), 5.0)), glass * (0.06 + 0.94 * pow(1.0 - max(dot(gn, V), 0.0), 5.0))), wref);\n' +   // espejo de verdad: agua y vidrio (Fresnel). Lo que refleja lo busca optica.js en la pantalla
      '  c *= 1.0 - w; if (pud > 0.0) c += ggx(vec3(0.0, 0.0, 1.0), V, u_sunD, 0.09, F0) * u_sunC * sh * pud;\n' +
      '  if (u_ssr < 0.5 || u_pass > 0.5) c += w * envMap(reflect(-V, pud > glass ? vec3(0.0, 0.0, 1.0) : gn), 0.05);\n' +
      '  gl_FragColor = u_pass > 0.5 ? OUT(aired(c, v_p), v_a) : OUT(aired(c, v_p), u_ssr > 0.5 ? 1.0 - w * (1.0 - fogF(v_p)) : 1.0);\n' +
      '}\n';
  }
  // modelos (personas, animales, árboles, vehículos, manos). Materiales de humanos3d.js en el alfa del color
  function fsModel(X) {
    return X.HEAD + ACH.optica.defs(X.gl) + X.LIGHT_FN + COMMON + LAMPS +
      'float h3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }\n' +
      'float vn3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);\n' +
      '  return mix(mix(mix(h3(i), h3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 0.0)), h3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),\n' +
      '             mix(mix(h3(i + vec3(0.0, 0.0, 1.0)), h3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 1.0)), h3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z); }\n' +
      'uniform sampler2D u_tex; uniform float u_useTex; uniform float u_cut; uniform float u_alpha; uniform float u_flash; uniform vec4 u_tint; uniform float u_vm; uniform float u_zom; uniform float u_wnd; uniform float u_leaf; uniform float u_gen; varying vec3 v_o;\n' +
      'varying vec3 v_p; varying vec3 v_n; varying vec2 v_uv; varying vec4 v_col; varying float v_h;\n' + hdFn() + 'uniform float u_rel;\n' +
      'void main() {\n  g_am = mix(1.0, ' + (IN3 ? IN3.P.amb.toFixed(3) : '1.0') + ', adentro(v_p));\n' +
      '  float hk = 0.0; vec4 t = vec4(1.0); if (u_useTex > 0.5) t = hdTex(v_uv, hk); if (t.a < u_cut) discard;\n' +
      '  vec3 n = normalize(v_n), V = normalize(u_eye - v_p); float gA = 1.0, nearD = u_vm > 0.5 ? 1.0 : 1.0 - smoothstep(50.0, 190.0, length(u_eye - v_p));\n' +
      '  if (hk > 0.0 && u_rel > 0.0 && u_vm < 0.5) n = reliefN(n, v_p, hl(texture2D(u_tex, v_uv).rgb) * 0.9, u_rel * hk);\n' +
      '  float eyeS = 0.0; float em = v_col.a, mat = em < -0.01 ? floor(-em * 10.0 + 0.5) : 0.0, emis = max(em, 0.0);\n' +
      '  vec3 base = t.rgb * v_col.rgb; bool fol = mat > 7.5 && mat < 9.5;\n' +
      '  if (fol && dot(n, V) < 0.0) n = -n;\n' +
      // copa: el borde se deshace en hojas (se descarta de refilón, donde la masa se ve como una bola)
      '  if (mat == 8.0 && u_leaf > 0.0) { float ed = abs(dot(n, V)), lf = vn3(v_p * 1.55) * 0.62 + vn3(v_p * 3.7 + 9.0) * 0.38; if (lf > 0.40 + ed * 0.95 / u_leaf) discard; }\n' +
      '  if (mat == 9.0 && base.g > base.r) { float lb = dot(base, vec3(0.3, 0.6, 0.1)); base = mix(base, lb * vec3(0.86, 1.06, 0.42), 0.62) * 0.88; }\n' +
      '  if (mat == 8.0) {\n' +
      '    vec3 q = v_p * 0.85; float l1 = vn3(q), l2 = vn3(q * 2.3 + 7.0), l3 = vn3(q * 0.4 + 3.0), l4 = vn3(q * 5.0);\n' +
      '    float lb = dot(base, vec3(0.3, 0.6, 0.1)); base = mix(base, lb * vec3(0.80, 1.08, 0.42), 0.66) * 0.84; base *= (0.55 + 0.5 * l2 + 0.25 * l4) * (0.85 + 0.3 * l3) * mix(0.34, 1.0, smoothstep(0.2, 0.46, l1));\n' +
      '    n = normalize(n + (vec3(l2, vn3(q * 2.3 + 19.0), l4) - 0.5) * 1.4);\n' +
      '  } else if (u_gen > 0.5) {\n' +
      // personas esculpidas (gente3d.js): v_uv = sangre y sombra de contacto; aquí van los poros, el tejido, las salpicaduras y el ojo
      '    if (mat > 10.5) {\n' +
      '      vec2 e = v_uv * 2.0 - 1.0; float r = length(e), iris = smoothstep(0.50, 0.46, r), pup = smoothstep(0.20, 0.17, r), an = atan(e.y, e.x);\n' +
      '      vec3 wh = mix(vec3(0.74, 0.70, 0.65), vec3(0.62, 0.50, 0.38), u_zom); wh = mix(wh, vec3(0.50, 0.12, 0.09), (0.10 + 0.58 * u_zom) * smoothstep(0.35, 0.95, r) * (0.4 + 0.9 * vn3(vec3(an * 5.0, r * 5.0, 2.0))));\n' +
      '      vec3 ir = v_col.rgb * (0.65 + 0.7 * vn3(vec3(an * 14.0, r * 6.0, 4.0))) * (0.55 + 1.1 * smoothstep(0.15, 0.42, r)); ir *= 1.0 - 0.75 * smoothstep(0.40, 0.49, r);\n' +
      '      base = mix(wh, ir, iris); base = mix(base, vec3(0.012), pup * (1.0 - 0.45 * step(0.6, v_col.g))); base *= mix(1.0, 0.75, u_zom); gA = mix(0.88, 0.72, u_zom) * (1.0 - 0.5 * smoothstep(0.1, 0.55, e.y)); mat = 6.0; eyeS = u_zom * smoothstep(0.62, 0.10, r);\n' +
      '    } else {\n' +
      '      vec3 q = v_o; float md = vn3(q * 1.7), fi = vn3(q * 6.0); gA = v_uv.y; float pat = floor(v_uv.x * 0.5 + 0.002), bld = mat == 3.0 && v_uv.x > 7.9 ? 0.0 : clamp(v_uv.x - 2.0 * pat, 0.0, 1.0), nF = u_vm > 0.5 ? 1.0 : 1.0 - smoothstep(22.0, 62.0, length(u_eye - v_p));\n' +
      '      if (mat == 1.0) { vec3 pq = q * 30.0; float p0 = vn3(pq); n = normalize(n + (vec3(vn3(pq + 9.0), vn3(pq + 21.0), p0) - 0.5) * 0.34 * nearD + (vec3(vn3(q * 9.0 + 9.0), vn3(q * 9.0 + 21.0), vn3(q * 9.0)) - 0.5) * 0.22 * nearD);\n' +
      '        base *= (0.93 + 0.14 * md) * (1.0 - 0.10 * nearD * p0); base = mix(base, vec3(dot(base, vec3(0.3, 0.6, 0.1))) * vec3(1.0, 0.98, 0.86), 0.42 * u_zom);\n' +
      '        float ve = abs(vn3(q * vec3(1.1, 1.1, 0.8) + 31.0) - 0.5); base = mix(base, base * vec3(0.62, 0.66, 0.72), (0.10 + 0.55 * u_zom) * smoothstep(0.040, 0.008, ve));\n' +
      '        base = mix(base, vec3(0.15, 0.115, 0.08), (0.10 + 0.42 * u_zom) * smoothstep(0.50, 0.80, vn3(q * 0.9 + 5.0) * 0.6 + fi * 0.4));\n' +
      '      } else if (mat == 3.0 && v_uv.x > 11.9) {\n' +   // pelaje (animales3d.js): mechones a lo largo del cuerpo, el borde deshilachado
      '        float f1 = vn3(q * vec3(1.6, 4.2, 2.6)), f2 = vn3(q * vec3(4.5, 15.0, 8.0) + 11.0), f3 = vn3(q * vec3(9.0, 34.0, 17.0) + 5.0); if (nF > 0.0 && abs(dot(n, V)) < 0.34 * f2 * nF) discard;\n' +
      '        base *= 0.76 + 0.16 * f1 + 0.20 * f2 + 0.16 * f3 * nF; base = mix(base, vec3(0.20, 0.16, 0.11) * (0.6 + 0.7 * f1), 0.26 * smoothstep(0.50, 0.80, vn3(q * 0.45 + 21.0) * 0.7 + f1 * 0.3)); n = normalize(n + (vec3(f1, vn3(q * vec3(4.5, 15.0, 8.0) + 27.0), f2) - 0.5) * 0.75);\n' +
      '      } else if (mat == 3.0 && v_uv.x > 7.9) {\n' +   // cada cinta de pelo se abre en hebras finas hacia la punta
      '        float su = (v_uv.x - 8.0) * 2.0, st = clamp((gA - 0.5) * 2.0, 0.0, 1.0), si = floor(su), sd = abs(fract(su) - 0.5) * 2.0, sv = vn3(vec3(si * 7.3 + q.x * 1.3, q.y * 1.3, q.z * 0.25)); if (nF > 0.0 && u_vm < 0.5 && sd > 1.02 - (0.18 + 0.62 * st) * (0.35 + 0.9 * sv) * nF) discard;\n' +
      '        base *= 0.55 + 0.55 * sv; gA = 0.42 + 0.30 * st; n = normalize(n + 0.5 * (sd - 0.5) * normalize(cross(n, V) + 1e-4));\n' +
      '      } else if (mat == 2.0) {\n' +
      // telas (gente3d.js elige cuál): dibujo por píxel pegado al cuerpo en reposo. ar = manga; tu = alrededor, tv = a lo largo
      '        bool ar = abs(q.y) > 2.95 && q.z > 12.0; float tu = ar ? q.x * 1.2 : atan(q.y, q.x + 0.25) * 2.5, tv = ar ? abs(q.y) * 0.70 - q.z * 0.71 : q.z, lb0 = dot(base, vec3(0.3, 0.6, 0.1)), fr = ar ? 0.0 : step(0.0, q.x);\n' +
      '        if (pat == 1.0) { float tw = sin((tu + tv) * 46.0); base *= 1.0 + 0.09 * nF * tw; float fd = smoothstep(0.35, 0.75, vn3(q * vec3(0.8, 0.8, 0.35) + 60.0)); base = mix(base, base * 1.30 + 0.035, fd * 0.6);\n' +
      '          float sm = smoothstep(0.10, 0.03, abs(q.x)) * step(1.2, abs(q.y)); base *= 1.0 - 0.45 * sm; base = mix(base, vec3(0.52, 0.36, 0.16), nF * 0.6 * smoothstep(0.05, 0.02, abs(abs(q.x) - 0.17)) * step(1.2, abs(q.y)) * step(0.0, sin(q.z * 34.0))); }\n' +
      '        else if (pat == 2.0) { vec3 rn = normalize(cross(dFdx(q), dFdy(q)) + 1e-6), pc = q * 0.95, ic = floor(pc - 0.5); float bd = 0.0; vec3 fc = base;\n' +
      '          for (int i = 0; i < 8; i++) { float fi2 = float(i); vec3 cc = ic + vec3(mod(fi2, 2.0), mod(floor(fi2 * 0.5), 2.0), floor(fi2 * 0.25)); float h0 = h3(cc + 0.5); if (h0 < 0.30) continue;\n' +
      '            vec3 dv = pc - (cc + 0.5 + 0.55 * (vec3(h3(cc + 3.1), h3(cc + 7.7), h3(cc + 11.3)) - 0.5)); float off = abs(dot(dv, rn)); dv -= rn * dot(dv, rn); vec3 t1 = normalize(cross(rn, vec3(0.31, 0.22, 0.92))), t2 = cross(rn, t1); float r = length(dv), an = atan(dot(dv, t1), dot(dv, t2)) + h0 * 9.0, R = 0.40 * (0.6 + 0.5 * h0) * (1.0 - smoothstep(0.25, 0.7, off)), pe = R * (0.62 + 0.38 * abs(cos(an * 2.5))), aa = 0.02 + fwidth(r);\n' +
      '            float m = smoothstep(pe + aa, pe - aa, r); vec3 fco = h0 < 0.53 ? vec3(0.66, 0.16, 0.20) : h0 < 0.76 ? vec3(0.78, 0.58, 0.20) : vec3(0.80, 0.74, 0.66); fco *= 0.75 + 0.5 * smoothstep(0.0, pe, r); fco = mix(fco, vec3(0.55, 0.36, 0.08), smoothstep(R * 0.30, R * 0.22, r)); fc = mix(fc, fco, m);\n' +
      '            float lf = smoothstep(0.03 + aa, 0.03 - aa, abs(r - R * 1.35) ) * step(0.80, sin(an * 2.0 + h0 * 6.0)); fc = mix(fc, vec3(0.14, 0.26, 0.12), lf * 0.8); }\n' +
      '          base = mix(base, fc, 0.92); }\n' +
      '        else if (pat == 3.0) { float sn = 0.5 + 0.5 * sin(tu * 9.0); base *= 1.0 - 0.10 * smoothstep(0.75, 0.95, sn) * nF; }\n' +
      '        else if (pat == 5.0) { vec2 g = abs(fract(vec2(tu, tv) * 0.42) - 0.5) * 2.0, g2 = abs(fract(vec2(tu, tv) * 0.42 + 0.27) - 0.5) * 2.0; float a = smoothstep(0.42, 0.36, g.x), b = smoothstep(0.42, 0.36, g.y), c1 = smoothstep(0.10, 0.05, g2.x), c2 = smoothstep(0.10, 0.05, g2.y), tl = 0.5 + 0.5 * sin((tu + tv) * 30.0) * nF; vec3 dk = base * 0.34, lt = mix(vec3(lb0), vec3(0.82, 0.77, 0.66), 0.7); base = mix(base, dk, 0.55 * a * (0.8 + 0.2 * tl)); base = mix(base, dk, 0.55 * b * (0.8 + 0.2 * tl)); base = mix(base, lt, 0.55 * max(c1, c2)); }\n' +
      '        else if (pat == 6.0) { float rb = sin(tu * 17.0), vv = abs(fract(tv * 3.2 + abs(fract(tu * 2.7) - 0.5)) - 0.5) * 2.0; base *= 1.0 + nF * (0.16 * rb + 0.20 * (vv - 0.5)); n = normalize(n + vec3(rb * 0.10, rb * 0.10, (vv - 0.5) * 0.35) * nF); }\n' +
      '        if (pat == 3.0 || pat == 5.0) { float pl = abs(q.y - 0.02); base *= 1.0 - 0.45 * fr * smoothstep(0.05, 0.02, abs(pl - 0.30)); float bz = (fract(q.z / 1.55) - 0.5) * 1.55, br = length(vec2(q.y - 0.02, bz)), bt = fr * step(9.0, q.z) * smoothstep(0.135, 0.115, br); base *= 1.0 - 0.4 * fr * smoothstep(0.20, 0.13, length(vec2(q.y - 0.02, bz + 0.05))) * (1.0 - bt); base = mix(base, vec3(0.74, 0.70, 0.62) * (0.7 + 0.3 * step(0.045, abs(br - 0.02))), bt); }\n' +
      '        if (pat > 7.5 && !ar) {\n' +   // terno: camisa en V, corbata, solapas, botones y bolsillo, por píxel
      '          float zc = q.z - (22.5 + 1.4 * (pat - 8.0)), ay = abs(q.y), hw = 0.20 + 1.30 * smoothstep(-6.4, 0.6, zc), dV = ay - hw * step(-6.6, zc), inV = fr * smoothstep(0.03, -0.03, dV) * step(-6.6, zc);\n' +
      '          float lap = fr * step(-6.4, zc) * smoothstep(0.0, 0.03, dV) * smoothstep(1.12, 1.04, dV + 0.9 * smoothstep(-3.0, -6.4, zc)), nt = smoothstep(0.10, 0.03, abs(zc + 1.6 - (dV - 0.6) * 0.5)) * step(0.45, dV); vec3 jk = base;\n' +
      '          base = mix(base, jk * 1.22 + 0.012, lap); base *= 1.0 - 0.55 * fr * smoothstep(0.10, 0.02, abs(dV - 1.10 + 0.9 * smoothstep(-3.0, -6.4, zc))) * step(-6.4, zc); base *= 1.0 - 0.6 * lap * nt;\n' +
      '          base *= 1.0 - 0.55 * fr * smoothstep(0.09, 0.02, abs(q.y - 0.16)) * step(zc, -6.3);\n' +
      '          float bz = min(length(vec2(q.y - 0.02, zc + 7.0)), length(vec2(q.y - 0.02, zc + 9.0))), bt = fr * smoothstep(0.20, 0.17, bz); base = mix(base, jk * 0.35 + 0.02 * smoothstep(0.1, 0.0, bz), bt);\n' +
      '          float pk = fr * smoothstep(0.07, 0.02, abs(abs(zc + 4.6) - 0.10)) * smoothstep(1.0, 0.94, abs(q.y - 2.05)) * step(0.0, q.y); base *= 1.0 - 0.5 * pk;\n' +
      '          vec3 sh = vec3(0.66, 0.64, 0.57) * (0.80 + 0.30 * fi); sh *= 1.0 - 0.35 * smoothstep(0.10, 0.02, abs(ay - 0.62 - 0.28 * zc)) * step(-1.5, zc);\n' +
      '          float tw2 = zc > -0.7 ? 0.36 - 0.10 * (zc + 0.7) : 0.24 + 0.055 * min(5.0, -0.7 - zc), ti = smoothstep(0.03, -0.03, ay - tw2) * smoothstep(0.55, 0.45, zc); vec3 tc = vec3(0.30, 0.025, 0.035) * (0.75 + 0.5 * step(0.5, fract((q.y + q.z) * 1.4))) * (1.0 - 0.45 * smoothstep(0.10, 0.02, abs(zc + 0.75)));\n' +
      '          sh *= 1.0 - 0.5 * smoothstep(0.35, 0.0, abs(ay - tw2)) * (1.0 - ti); base = mix(base, mix(sh, tc, ti), inV); base *= 1.0 - 0.45 * inV * smoothstep(-0.35, -0.02, dV);\n' +
      '          float ta = sin((tu - tv) * 30.0) * nF; base *= 1.0 + 0.05 * ta * (1.0 - inV); }\n' +
      '        if (pat == 4.0) { float z0 = fr * smoothstep(0.10, 0.07, abs(q.y)), zt = step(0.5, fract(q.z * 7.0 + step(0.0, q.y) * 0.5)); base = mix(base, mix(vec3(0.10), vec3(0.62, 0.58, 0.50), zt), z0); base *= 1.0 - 0.35 * fr * smoothstep(0.06, 0.02, abs(abs(q.y) - 0.34)); }\n' +
      '        if (nF > 0.0) { vec3 cq = vec3(q.x * 1.5, q.y * 1.5, q.z * 2.3) + 80.0; float k0 = vn3(cq), k1 = 1.0 - abs(2.0 * k0 - 1.0); k1 *= k1; vec3 kg = vec3(vn3(cq + vec3(0.12, 0.0, 0.0)), vn3(cq + vec3(0.0, 0.12, 0.0)), vn3(cq + vec3(0.0, 0.0, 0.12))) - k0; n = normalize(n + kg * (k0 > 0.5 ? 1.0 : -1.0) * k1 * 4.2 * nF); base *= 1.0 - 0.14 * k1 * k1 * nF; }\n' +   // arrugas finas
      '        float wv = sin(q.z * 210.0) * sin((q.x + q.y) * 190.0) * (1.0 - smoothstep(12.0, 34.0, length(u_eye - v_p))); base *= 1.0 + 0.10 * wv; n = normalize(n + (vec3(vn3(q * 11.0 + 4.0), vn3(q * 11.0 + 17.0), vn3(q * 11.0)) - 0.5) * 0.30 * nearD);\n' +
      '        base *= 0.80 + 0.26 * md; base = mix(base, vec3(dot(base, vec3(0.34, 0.5, 0.16))) * vec3(0.96, 0.92, 0.82), 0.14 + 0.18 * u_zom); base = mix(base, vec3(0.16, 0.125, 0.085) * (0.7 + 0.6 * fi), (0.12 + 0.5 * u_zom) * smoothstep(0.46, 0.80, vn3(q * 0.6 + 3.0) * 0.65 + md * 0.35));\n' +
      '      } else if (mat == 3.0) base *= 0.75 + 0.5 * vn3(q * vec3(16.0, 16.0, 3.0));\n' +
      '      float bv = bld + (vn3(q * 2.6 + 47.0) - 0.5) * 0.42 + (vn3(q * 9.0 + 7.0) - 0.5) * 0.30 * smoothstep(0.02, 0.15, bld), bl = smoothstep(0.40, 0.58, bv), hl0 = smoothstep(0.22, 0.46, bv) * smoothstep(0.02, 0.10, bld);\n' +
      '      base = mix(base, base * vec3(0.78, 0.30, 0.22) + vec3(0.05, 0.004, 0.002), hl0 * (mat == 2.0 ? 0.80 : 0.45));\n' +   // la sangre empapa la tela: primero la mancha aguada, luego el coágulo
      '      base = mix(base, mix(vec3(0.24, 0.036, 0.022), vec3(0.30, 0.018, 0.012), smoothstep(0.5, 0.9, bld)) * (0.55 + 0.7 * fi), bl * 0.88); if (bl > 0.6 && bld > 0.52) mat = 7.0;\n' +
      // TERROR.md: las heridas se acumulan también en la gente esculpida: tajos con labio oscuro, carne con fibras y hueso al fondo, y el chorreo
      '      if (u_wnd > 0.02 && mat != 3.0) { float up = smoothstep(6.0, 11.0, q.z) * (1.0 - 0.75 * smoothstep(25.0, 27.0, q.z)), wn = vn3(q * vec3(0.62, 0.62, 0.40) + 71.0) * 0.80 + md * 0.12 + fi * 0.08, wT = 0.23 + 0.17 * u_wnd, dp = (wT - wn) * 9.0;\n' +
      '        float dr = smoothstep(0.62, 0.72, vn3(vec3(q.xy * 2.2, q.z * 0.20) + 23.0) * 0.85 + fi * 0.15) * u_wnd * up, rim = smoothstep(-0.32, -0.06, dp) * up, wo = smoothstep(-0.05, 0.05, dp) * up;\n' +
      '        base = mix(base, base * vec3(0.62, 0.16, 0.12) + vec3(0.08, 0.004, 0.003), max(dr * 0.85, rim * 0.9)); vec3 fl = mix(vec3(0.42, 0.040, 0.028), vec3(0.16, 0.012, 0.010), smoothstep(0.05, 0.55, dp)) * (0.55 + 0.9 * vn3(vec3(q.xy * 9.0, q.z * 3.0)));\n' +
      '        fl = mix(fl, vec3(0.58, 0.50, 0.36), smoothstep(0.62, 0.80, dp) * 0.8); base = mix(base, fl, wo); n = normalize(n + (vec3(vn3(q * 7.0 + 5.0), vn3(q * 7.0 + 15.0), fi) - 0.5) * 0.7 * wo); gA *= 1.0 - 0.35 * smoothstep(0.0, 0.3, dp) * wo; if (wo > 0.5) mat = 7.0; }\n' +
      '    }\n' +
      '  } else if (u_vm < 0.5 && mat > 0.5 && mat < 4.5) {\n' +
      // gente: pliegues y mugre pegados al cuerpo (v_o = posición en la malla). u_zom = la mancha: piel cadavérica, venas, sangre seca y fresca
      '    vec3 q = v_o; float big = vn3(q * 0.42 + 3.0), md = vn3(q * 1.3), fi = vn3(q * 5.0), hi = clamp(v_h / 28.0, 0.0, 1.0);\n' +
      '    if (mat == 2.0) {\n' +
      '      float f1 = vn3(vec3(q.xy * 1.25, q.z * 0.42) + 11.0), f2 = vn3(vec3(q.xy * 1.25, q.z * 0.42) + vec3(11.35, 11.0, 11.0)), f3 = vn3(vec3(q.xy * 1.25, q.z * 0.42) + vec3(11.0, 11.35, 11.0));\n' +
      '      n = normalize(n - vec3(f2 - f1, f3 - f1, (md - 0.5) * 0.25) * 2.1); base *= (0.72 + 0.34 * f1) * (0.90 + 0.2 * fi);\n' +
      '      base = mix(base, vec3(dot(base, vec3(0.34, 0.5, 0.16))) * vec3(0.94, 0.88, 0.76), 0.22 + 0.24 * u_zom);\n' +
      '    } else if (mat == 1.0) { base *= 0.88 + 0.16 * md + 0.08 * fi; base = mix(base, vec3(dot(base, vec3(0.3, 0.6, 0.1))) * vec3(0.92, 0.97, 0.80), 0.68 * u_zom); base *= 1.0 - 0.38 * u_zom * smoothstep(0.045, 0.0, abs(vn3(q * 0.95 + 31.0) - 0.5)); }\n' +
      '    float grime = smoothstep(0.42, 0.78, big * 0.7 + md * 0.3) * (0.25 + 0.55 * u_zom) + (0.35 + 0.25 * u_zom) * smoothstep(0.34, 0.0, hi) * (0.5 + md);\n' +
      '    base = mix(base, vec3(0.17, 0.13, 0.09) * (0.7 + 0.6 * fi), clamp(grime, 0.0, 0.8));\n' +
      '    float bl = u_zom * smoothstep(0.665, 0.74, vn3(q * 0.62 + 47.0) * 0.72 + md * 0.28 + 0.045 * smoothstep(0.45, 0.85, hi)); base = mix(base, vec3(0.20, 0.018, 0.012) * (0.55 + 0.7 * fi), bl * 0.92); if (bl > 0.5) mat = 7.0;\n' +
      // TERROR.md: las heridas se acumulan: a menos vida, más carne abierta y más chorreo hacia abajo
      '    if (u_wnd > 0.02) { float up = smoothstep(0.22, 0.48, hi), wn = vn3(q * 0.52 + 71.0) * 0.74 + fi * 0.26, wT = 0.27 + 0.24 * u_wnd, wo = smoothstep(wT, wT - 0.06, wn) * up, dr = smoothstep(0.60, 0.70, vn3(vec3(q.xy * 1.5, q.z * 0.22) + 23.0)) * u_wnd * up;\n' +
      '      base = mix(base, vec3(0.62, 0.040, 0.028) * (0.6 + 0.6 * md), dr * 0.85); base = mix(base, mix(vec3(0.86, 0.085, 0.060), vec3(0.42, 0.020, 0.016), smoothstep(wT - 0.06, wT - 0.18, wn)) * (0.7 + 0.6 * fi), wo * 0.95); if (max(wo, dr) > 0.5) mat = 7.0; }\n' +
      '  } else if (mat > 15.5) {\n' +   // cortezas (paisaje3d.js): 16 árbol, surcos a lo largo · 17 palmera, anillos y fibras
      '    vec3 q = v_o; float a1 = vn3(q * 0.35), a3 = vn3(q * 4.5 + 9.0), an = atan(q.y, q.x), h0, h1b; vec3 dw = vec3(vn3(q * 0.9), vn3(q * 0.9 + 21.0), 0.0) - vec3(0.5, 0.5, 0.0);\n' +
      '    if (mat == 16.0) { vec3 s1 = vec3((q.xy + dw.xy * 0.7) * 1.9, q.z * 0.30); h0 = 1.0 - abs(2.0 * vn3(s1) - 1.0); h1b = 1.0 - abs(2.0 * vn3(s1 * 2.3 + 5.0) - 1.0); h0 = h0 * 0.65 + h1b * 0.35; base *= mix(1.15, 0.46, smoothstep(0.55, 0.95, h0)); n = normalize(n + (vec3(vn3(s1 + vec3(0.25, 0.0, 0.0)) - vn3(s1 - vec3(0.25, 0.0, 0.0)), vn3(s1 + vec3(0.0, 0.25, 0.0)) - vn3(s1 - vec3(0.0, 0.25, 0.0)), 0.0)) * 1.6 * nearD); base = mix(base, vec3(0.30, 0.34, 0.20) * (0.6 + 0.6 * a3), 0.55 * smoothstep(0.55, 0.75, a1)); }\n' +
      '    else { float rz = q.z * 0.62 + (vn3(q * 0.7) - 0.5) * 0.7 + 0.12 * sin(an * 3.0), rf = fract(rz), rg = smoothstep(0.0, 0.10, rf) * smoothstep(1.0, 0.72, rf), fb = vn3(vec3(q.xy * 7.0, q.z * 0.7)); base = mix(base, vec3(0.40, 0.33, 0.25), 0.35) * (0.64 + 0.46 * rg) * (0.68 + 0.6 * fb); base *= 1.0 - 0.4 * smoothstep(0.62, 0.80, vn3(vec3(q.xy * 2.5, q.z * 0.25) + 40.0)); n = normalize(n + vec3((fb - 0.5) * 0.5, (vn3(vec3(q.xy * 7.0, q.z * 0.7) + 31.0) - 0.5) * 0.5, (0.45 - rf) * 0.50) * nearD); }\n' +
      '    base *= 0.85 + 0.3 * a3;\n' +
      '  } else if (mat > 12.5) {\n' +   // mobiliario3d.js: 13 metal pintado con óxido · 14 concreto y piedra · 15 madera
      '    vec3 q = v_p; float a1 = vn3(q * 0.35), a2 = vn3(q * 1.3 + 9.0), a3 = vn3(q * 5.0), lowg = 1.0 - smoothstep(0.0, 9.0, v_h);\n' +
      '    if (mat == 13.0) { float ru = smoothstep(0.60, 0.74, a1 * 0.45 + a2 * 0.40 + a3 * 0.15 + 0.13 * lowg), dr = smoothstep(0.62, 0.80, vn3(vec3(q.xy * 1.8, q.z * 0.16)) * 0.8 + a2 * 0.2); base *= 0.86 + 0.26 * a2; base = mix(base, base * vec3(0.80, 0.62, 0.46), dr * 0.6); base = mix(base, vec3(0.30, 0.145, 0.065) * (0.6 + 0.8 * a3), ru * 0.88); n = normalize(n + (vec3(a3, vn3(q * 5.0 + 17.0), a2) - 0.5) * 0.5 * ru); if (ru > 0.45) mat = 0.0; }\n' +
      '    else if (mat == 14.0) { float st = smoothstep(0.50, 0.80, vn3(vec3(q.xy * 1.4, q.z * 0.13) + 5.0)), pit = smoothstep(0.70, 0.86, vn3(q * 3.1 + 31.0)); base *= 0.80 + 0.28 * a1 + 0.14 * a3; base *= 1.0 - 0.30 * st - 0.35 * pit * nearD; base = mix(base, vec3(0.20, 0.22, 0.13) * (0.6 + 0.8 * a2), 0.45 * lowg * smoothstep(0.35, 0.7, a2)); float crk = 1.0 - smoothstep(0.0, 0.035, abs(vn3(q * 0.42 + 77.0) - 0.5)); base *= 1.0 - 0.55 * crk * smoothstep(0.45, 0.65, a1) * nearD; n = normalize(n + (vec3(a3, vn3(q * 5.0 + 17.0), vn3(q * 5.0 + 41.0)) - 0.5) * 0.34 * nearD); }\n' +
      '    else { float gr = vn3(vec3(v_o.x * 0.35, v_o.y * 5.5, v_o.z * 5.5)), g2 = vn3(vec3(v_o.x * 1.1, v_o.y * 15.0, v_o.z * 15.0)); base *= 0.66 + 0.42 * gr + 0.22 * g2 * nearD; base = mix(base, vec3(LUM(base)) * vec3(1.0, 0.95, 0.88), 0.35 * smoothstep(0.45, 0.75, a1)); base *= 1.0 - 0.35 * lowg * a2; n = normalize(n + vec3(0.0, gr - 0.5, g2 - 0.5) * 0.4 * nearD); }\n' +
      '  } else if (u_useTex > 0.5 && u_vm < 0.5 && u_hd > 0.5) { float a1 = vn3(v_p * 0.55), a2 = vn3(v_p * 2.6), a3 = vn3(v_p * 9.0); base *= 0.84 + 0.16 * a1 + 0.12 * a2 + 0.10 * a3; base = mix(base, vec3(0.24, 0.17, 0.11) * (0.6 + 0.8 * a2), 0.45 * smoothstep(0.60, 0.80, a1 * 0.7 + a2 * 0.3)); }\n' +      // props: polvo, óxido y grano
      '  else if (mat == 2.0 || mat == 0.0) base *= 0.86 + 0.28 * vn3((u_vm > 0.5 ? v_p * 9.0 : v_o * 3.4));\n' +      // trama y polvo de la tela
      '  float ndl = dot(n, u_sunD), sh = u_vm > 0.5 ? u_vm - 1.0 : shadowAt(v_p, n), nv = max(dot(n, V), 0.03);\n' +
      '  float ao = u_vm > 0.5 ? 1.0 : mix(0.6, 1.0, smoothstep(0.0, 8.0, v_h)); ao *= gA; if (u_gen > 0.5) sh *= mix(0.35, 1.0, smoothstep(0.10, 0.62, gA));\n' +
      '  vec3 B = lin(base), F0 = vec3(0.04), wr = vec3(0.03); float ro = 0.82, cc = 0.0;\n' +
      '  if (mat == 1.0) { ro = 0.47; F0 = vec3(0.028); wr = vec3(0.46, 0.20, 0.11); }\n' +   // piel: la luz entra y sale roja
      '  else if (mat == 2.0) { ro = 0.88; wr = vec3(0.14); } else if (mat == 3.0) { ro = 0.40; F0 = vec3(0.046); wr = vec3(0.26); } else if (mat == 4.0) ro = 0.48; else if (mat == 5.0) { ro = 0.30; F0 = B * 0.9 + 0.05; } else if (mat == 13.0) { ro = 0.42; F0 = vec3(0.05); } else if (mat == 14.0) ro = 0.92; else if (mat >= 15.0) ro = mat > 15.5 ? 0.92 : 0.66;\n' +
      '  else if (mat == 6.0) ro = 0.09; else if (mat == 7.0) ro = u_gen > 0.5 ? 0.30 : 0.16; else if (fol) { ro = 0.55; wr = vec3(0.42, 0.50, 0.34); } else if (mat == 10.0) { ro = u_vm > 0.5 ? 0.34 : 0.5; cc = 1.0; }\n' +
      '  float dust = 0.0; if (mat == 10.0 && u_vm < 0.5) { dust = smoothstep(0.35, 0.78, vn3(v_p * 0.35) * 0.55 + vn3(v_p * 1.7) * 0.3 + vn3(v_p * 7.0) * 0.15) * mix(0.62, 0.26, smoothstep(4.0, 26.0, v_h)); B = mix(B, vec3(0.115, 0.088, 0.062), dust * 0.62); ro = 0.42; }\n' +   // carro: polvo sobre la laca
      '  if (mat == 12.0) { dust = smoothstep(0.40, 0.85, vn3(v_p * 0.5) * 0.6 + vn3(v_p * 2.1) * 0.4) * 0.5; B = mix(B * 0.35, vec3(0.115, 0.088, 0.062), dust); ro = mix(0.05, 0.6, dust); }\n' +
      '  vec3 dif = max(vec3(0.0), (vec3(ndl) + wr) / ((1.0 + wr) * (1.0 + wr))), hd; float hkk = handK(v_p, hd), wm = wr.g;\n' +
      '  vec3 sunL = u_sunC * sh * dif, hem = mix(u_gndA, u_skyA, 0.5 + 0.5 * n.z) * g_am * ao, hl2 = u_flC.rgb * u_fl.w * hkk * max(vec3(0.0), (vec3(dot(n, hd)) + wr) / ((1.0 + wr) * (1.0 + wr))), lamp = lamps(v_p, n, wm);\n' +
      '  vec3 c = B * (hem + sunL + lamp + hl2) * (mat == 5.0 ? 0.12 : 1.0);\n' +
      '  if (fol) c += B * vec3(1.25, 1.35, 0.45) * (0.55 * max(0.0, -ndl) + 0.8 * pow(max(0.0, -dot(V, u_sunD)), 3.0)) * u_sunC * sh;\n' +   // el sol que atraviesa las hojas
      '  if (mat == 1.0) c += B * vec3(1.0, 0.22, 0.10) * 0.35 * pow(max(0.0, -dot(V, u_sunD)), 4.0) * pow(1.0 - nv, 2.0) * u_sunC * sh;\n' +   // oreja y dedos a contraluz
      '  vec3 R = reflect(-V, n); float oc = clamp(ao + 0.1, 0.0, 1.0); if (oc < 0.9) oc *= 0.7;\n' +
      '  if (mat == 2.0) c += (u_skyA * 0.20 * g_am * ao + u_sunC * sh * 0.055 * max(ndl + 0.3, 0.0)) * pow(1.0 - nv, 3.0) * (0.4 + B);\n' +   // pelusa de la tela
      '  else {\n' +
      '    vec3 sp = ggx(n, V, u_sunD, ro, F0) * u_sunC * sh * smoothstep(0.0, 0.08, ndl) + ggx(n, V, hd, ro, F0) * u_flC.rgb * u_fl.w * hkk; vec3 ev = envF(F0, ro, nv) * envMap(R, ro) * oc;\n' +
      '    if (mat == 1.0) sp = sp * 0.75 + ggx(n, V, u_sunD, 0.30, F0) * u_sunC * sh * 0.25;\n' +   // la grasa de la piel
      '    if (cc > 0.0) { float f = (0.04 + 0.96 * pow(1.0 - nv, 5.0)) * (1.0 - 0.85 * dust); sp += ggx(n, V, u_sunD, 0.13, F0) * u_sunC * sh * (1.0 - dust) * (u_vm > 0.5 ? 0.35 : 1.0); ev = ev * 0.5 + envMap(R, 0.06) * f * oc * (u_vm > 0.5 ? 0.6 : 1.0); }\n' +
      '    if (mat == 7.0 && u_gen > 0.5) { sp *= 0.40 / (1.0 + LUM(sp) * 3.0); ev *= 0.45; }\n' +
      '    if (mat == 3.0) { float hs = vn3(v_o * vec3(22.0, 22.0, 2.5)); float hg = 0.10 + 0.45 * hs * hs; sp = sp * hg / (1.0 + LUM(sp) * 2.5); ev *= 0.55 * (0.5 + hs); }\n' +   // el pelo brilla por hebras, nunca una cinta entera
      '    if (u_vm > 0.5) sp = sp * 0.45 / (1.0 + LUM(sp) * 1.8);\n' +   // lo que lleva en la mano está a un palmo: un brillo entero lo borraría
      '    c += sp + ev;\n' +
      '  }\n' +
      '  c = mix(c, B * (2.6 + 0.4 * length(u_sunC)), emis);\n' +
      '  if (eyeS > 0.0) c += vec3(1.0, 0.84, 0.50) * eyeS * pow(nv, 1.5) * (u_fl.w * hkk * 0.55 + 0.045 * smoothstep(0.30, 0.06, LUM(u_skyA)) * smoothstep(26.0, 70.0, distance(v_p, u_eye)));\n' +   // TERROR.md: el fondo del ojo devuelve la luz, como los animales
      '  c = mix(c, lin(u_tint.rgb) * dot(c, vec3(0.35, 0.45, 0.2)) * 1.9, u_tint.a);\n' +
      '  c = mix(c, vec3(0.52, 0.012, 0.006) * (hem + sunL + lamp) + c * 0.5, u_flash * 0.55);\n' +
      // MOVIMIENTO.md «Que se vean»: a la gente la recorta el cielo (un filo de luz por el contorno) y la bruma se la come menos
      '  float pe = u_vm < 0.5 && (u_gen > 0.5 || (mat > 0.5 && mat < 4.5)) ? 1.0 : 0.0; if (pe > 0.5) c += (B + 0.10) * (u_skyA * 0.75 * g_am * (0.35 + 0.65 * max(n.z, 0.0)) + u_sunC * sh * 0.05) * gA * pow(1.0 - nv, 2.5) + B * hem * 0.22;\n' +
      '  gl_FragColor = OUT(u_vm > 0.5 ? c : mix(aired(c, v_p), c, 0.35 * pe), u_alpha);\n' +
      '}\n';
  }
  // tarjetas (lo que no tiene modelo: puestos, carteles, objetos): paradas, con la luz del punto donde están
  var VS_CARD = 'attribute vec3 a_pos; attribute vec3 a_feet; attribute vec2 a_uv; attribute vec4 a_col; attribute float a_lit;\n' +
    'uniform mat4 u_mvp; varying vec2 v_uv; varying vec4 v_col; varying vec3 v_p; varying float v_lit;\n' +
    'void main() { gl_Position = u_mvp * vec4(a_pos, 1.0); v_uv = a_uv; v_col = a_col; v_p = a_pos; v_lit = clamp(a_lit, 0.0, 1.0); }\n';
  function fsCard(X) {
    return X.HEAD + ACH.optica.defs(X.gl) + X.LIGHT_FN + COMMON + LAMPS +
      'uniform sampler2D u_tex; uniform float u_cut; uniform float u_flat; uniform float u_ux; varying vec2 v_uv; varying vec4 v_col; varying vec3 v_p; varying float v_lit;\n' + hdFn() +
      'void main() {\n  g_am = mix(1.0, ' + (IN3 ? IN3.P.amb.toFixed(3) : '1.0') + ', adentro(v_p));\n' +
      '  float hk; vec4 t = hdTex(v_uv, hk); if (t.a < u_cut) discard;\n' +
      '  vec3 up = vec3(0.0, 0.0, 1.0); vec3 fc = normalize(vec3(u_eye.xy - v_p.xy, 0.0)), lt = u_skyA * 0.85 * g_am + u_sunC * (0.16 + 0.55 * max(dot(fc, u_sunD), 0.0)) * shadowAt(v_p, up) + lamps(v_p, fc, 0.5) + handLight(v_p, fc, 0.3);\n' +
      '  vec3 c = lin(t.rgb * v_col.rgb) * mix(lt, vec3(u_flat > 0.5 ? u_ux : 1.0), v_lit);\n' +
      '  gl_FragColor = OUT(u_flat > 0.5 ? c : aired(c, v_p), u_cut > 0.4 ? 1.0 : t.a * v_col.a);\n' +
      '}\n';
  }
  // cielo: un rayo por píxel. Nubes de Lima (altas, con el borde encendido por el sol), cerros en capas, luna, estrellas
  function fsSky(X) {
    return X.HEAD + ACH.optica.defs(X.gl) + COMMON +
      'varying vec2 v_uv; uniform vec3 u_f; uniform vec3 u_r; uniform vec3 u_u; uniform vec2 u_tan; uniform float u_nt; uniform float u_time; uniform vec4 u_sea;\n' +
      'float vn(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), u.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), u.x), u.y); }\n' +
      'float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { s += a * vn(p); p = mat2(1.62, 1.22, -1.22, 1.62) * p + 17.0; a *= 0.5; } return s; }\n' +
      'float fb3(vec2 p) { return vn(p) * 0.55 + vn(p * 2.1 + 5.0) * 0.29 + vn(p * 4.3 + 9.0) * 0.16; }\n' +
      'float cl(vec2 p) { float w = fb3(p * 0.45 + 3.0), a = fbm(p + (w - 0.5) * 1.7); return smoothstep(0.47, 0.80, a * 0.72 + w * 0.36); }\n' +
      'float ridge(float a, float k, float s) { float r = 1.0 - abs(2.0 * vn(vec2(a * k * 1.7, s + 2.0)) - 1.0); return vn(vec2(a * k, s)) * 0.52 + r * 0.24 + vn(vec2(a * k * 4.7, s + 4.0)) * 0.15 + vn(vec2(a * k * 13.0, s + 9.0)) * 0.06 + vn(vec2(a * k * 34.0, s + 13.0)) * 0.03; }\n' +
      'float gul(vec2 p) { float w = vn(p * 0.6 + 3.0) * 1.1, n1 = 1.0 - abs(2.0 * vn(vec2(p.x + w, p.y * 0.55)) - 1.0), n2 = 1.0 - abs(2.0 * vn(vec2(p.x * 2.3 - w, p.y * 1.3 + 4.0)) - 1.0), n3 = vn(p * 5.1 + 8.0); return n1 * 0.55 + n2 * 0.30 * (0.4 + n1) + n3 * 0.16; }\n' +
      'vec3 hill(vec3 c, float a, float e, float r, float k, float s, float air, vec3 hz, float town) {\n' +   // un cerro de Lima: tierra seca con quebradas que el sol dibuja, casitas trepando desde abajo y aire de por medio
      '  float m = smoothstep(-0.0008, 0.0016, r - e); if (m <= 0.0) return c;\n' +
      // quebradas: crestas que bajan de la cumbre y se abren hacia el pie; el sol alumbra la cara que le toca. Detalle más fino, parejo en las dos direcciones
      '  float y = e / max(r, 0.01); vec2 p = vec2(a * k * 5.0, e * 11.0 + s);\n' +
      '  float h0 = gul(p), h1a = gul(p + vec2(0.05, 0.0)), h2a = gul(p + vec2(0.0, 0.05)); vec2 gr = vec2(h1a - h0, h2a - h0) / 0.05;\n' +
      '  float sl = dot(u_sunD.xy, vec2(-sin(a), cos(a))), g = fbm(vec2(a * k * 60.0, e * 130.0 + s));\n' +
      '  float lit = clamp(0.46 + gr.x * sl * 0.34 - gr.y * 0.10 + 0.22 * (y - 0.4) + (g - 0.5) * 0.34, 0.06, 1.0);\n' +
      '  vec3 al = mix(vec3(0.125, 0.096, 0.072), vec3(0.205, 0.164, 0.122), clamp(h0 * 0.75 + (g - 0.5) * 1.1 + 0.18, 0.0, 1.0));\n' +
      '  vec2 hp = vec2(a * 210.0, e * 250.0); vec2 hi = floor(hp), hf = fract(hp); float hh = h1(hi + s), tw = town * smoothstep(0.62, 0.30, y + 0.35 * (vn(vec2(a * 14.0, s)) - 0.5)) * step(0.30, hh) * step(0.10, hf.x) * step(0.12, hf.y);\n' +
      '  vec3 pc = hh < 0.52 ? vec3(0.34, 0.19, 0.13) : (hh < 0.70 ? vec3(0.42, 0.40, 0.36) : (hh < 0.82 ? vec3(0.20, 0.34, 0.40) : (hh < 0.92 ? vec3(0.48, 0.38, 0.17) : vec3(0.42, 0.24, 0.27)))); al = mix(al, pc * (0.7 + 0.5 * h1(hi + 7.0)) * (hf.y < 0.6 && hf.x > 0.4 && hf.x < 0.62 ? 0.35 : 1.0), tw * 0.85);\n' +
      '  vec3 o = al * (u_skyA * 0.8 + u_sunC * lit * 0.62);\n' +
      '  if (u_nt > 0.3) { float wn = step(0.5, h1(hi + 21.0)) * tw * smoothstep(0.34, 0.12, length(hf - vec2(0.5, 0.45))); o += vec3(1.0, 0.52, 0.18) * wn * (u_nt - 0.3) * 0.16; }\n' +
      '  return mix(c, mix(o, hz, air), m);\n' +
      '}\n' +
      'void main() {\n' +
      '  vec2 q = (v_uv * 2.0 - 1.0) * u_tan; vec3 d = normalize(u_f + u_r * q.x + u_u * q.y);\n' +
      '  float s = max(dot(d, u_sunD), 0.0), z = max(d.z, 0.0), day = 1.0 - smoothstep(0.55, 0.85, u_nt);\n' +
      '  vec3 hz = skyFog(d), c = mix(hz, u_zen, 1.0 - exp(-z * 3.6)); c = mix(c, u_zen * 0.72, smoothstep(0.35, 1.0, z) * 0.7);\n' +
      '  c += u_sfog * (0.10 * pow(s, 5.0) + 0.34 * pow(s, 32.0) + 1.1 * pow(s, 260.0)) * mix(0.35, 1.0, day);\n' +   // el aire encendido alrededor del sol
      '  if (d.z > 0.012) {\n' +
      '    vec2 cp = d.xy / (d.z + 0.09) * 0.92 + vec2(u_time * 0.0042, u_time * 0.0024); float cov = cl(cp), hi = fbm(vec2(cp.x * 0.55 + cp.y * 0.2, cp.y * 2.1) * 0.8 + 31.0);\n' +
      '    float st = u_nt > 0.5 ? 1.0 : 0.0; if (st > 0.5) { vec2 sp = d.xy / (d.z + 0.35) * 210.0; float r = h1(floor(sp)); c += mix(vec3(1.0, 0.82, 0.62), vec3(0.72, 0.85, 1.0), h1(floor(sp) + 3.0)) * step(0.9955, r) * smoothstep(0.42, 0.05, length(fract(sp) - 0.5)) * (0.02 + 0.16 * pow(h1(floor(sp) + 9.0), 5.0)) * (u_nt - 0.5) * 2.0 * smoothstep(0.04, 0.35, d.z); }\n' +
      '    c = mix(c, u_skyA * 0.55 + u_sunC * (0.075 + 0.20 * pow(s, 6.0)), smoothstep(0.50, 0.86, hi) * 0.34 * smoothstep(0.05, 0.4, d.z));\n' +   // cirros altos
      '    if (cov > 0.002) {\n' +
      '      vec2 sd = u_sunD.xy / max(length(u_sunD.xy), 0.01); float d1 = cl(cp + sd * 0.10), d2 = cl(cp + sd * 0.26), th = d1 * 1.3 + d2 * 0.9, li = exp(-th * 1.55), sil = pow(s, 9.0) * (1.0 - cov * 0.75);\n' +
      '      vec3 cc = u_skyA * (0.78 - 0.26 * cov) + u_fogC * 0.18 + u_sunC * (li * 0.36 * (1.0 - 0.40 * cov) + sil * 0.55) + u_sfog * 0.06;\n' +
      '      c = mix(c, mix(cc, hz, smoothstep(0.30, 0.02, d.z) * 0.72), cov * 0.95 * smoothstep(0.012, 0.13, d.z));\n' +
      '    }\n' +
      '  }\n' +
      '  float ds = dot(d, u_sunD), vis = smoothstep(-0.02, 0.04, d.z) * min(1.0, dot(u_sunC, vec3(1.0)) * 4.0);\n' +
      '  if (u_nt > 0.78) { float mr = acos(clamp(ds, -1.0, 1.0)) / 0.021; c = mix(c, vec3(0.82, 0.86, 0.92) * (0.42 + 0.30 * vn(q * 120.0) + 0.22 * vn(q * 260.0)) * sqrt(max(1.0 - mr * mr * 0.8, 0.0)), smoothstep(1.0, 0.94, mr) * vis); }\n' +
      '  else c += smoothstep(0.99962, 0.99978, ds) * u_sfog * 14.0 * vis;\n' +
      '  float a = atan(d.y, d.x), sea = max(u_sea.w * smoothstep(0.55, 0.9, dot(normalize(d.xy + 0.0001), u_sea.xy)), 0.0), e = d.z / max(length(d.xy), 0.001);\n' +
      '  float r1 = (0.075 + 0.21 * ridge(a, 1.4, 2.0)) * (1.0 - sea), r2 = (0.03 + 0.18 * ridge(a, 2.2, 7.0)) * (1.0 - sea), r3 = (0.01 + 0.115 * ridge(a, 3.9, 13.0)) * (1.0 - sea);\n' +
      '  if (e < 0.32) { c = hill(c, a, e, r1, 1.4, 2.0, 0.66, hz, 0.0); c = hill(c, a, e, r2, 2.2, 7.0, 0.42, hz, 0.6); c = hill(c, a, e, r3, 3.9, 13.0, 0.24, hz, 1.0); }\n' +
      '  c = mix(c, hz, smoothstep(0.040, -0.012, e) * 0.72);\n' +
      '  gl_FragColor = OUT(c, 1.0);\n' +
      '}\n';
  }
  // vegetación: a_pos, a_k (0 en la raíz → 1 en la punta), a_col, a_ph (fase; > 1 = hoja pegada a la pared). Viento y pisada en el vértice
  var VS_VEG = 'attribute vec3 a_pos; attribute float a_k; attribute vec3 a_col; attribute float a_ph; attribute vec2 a_root;\n' +
    'uniform mat4 u_mvp; uniform vec2 u_ctr; uniform float u_time; uniform vec3 u_pl; uniform vec3 u_eyeV; uniform vec2 u_fade; uniform vec4 u_cut4;\n' +
    'varying vec3 v_p; varying float v_k; varying vec3 v_c; varying float v_ph;\n' +
    'void main() {\n' +
    '  vec3 p = a_pos; float d = length(a_root - u_ctr), s = 1.0 - smoothstep(u_fade.x, u_fade.y, d);\n' +
    '  if (a_ph < 1.0) {\n' +
    '    p.xy = mix(a_root, p.xy, s); p.z -= (1.0 - s) * a_k * 9.0;\n' +
    '    float g = sin(u_time * 1.3 + a_root.x * 0.035 + a_root.y * 0.022) * 0.5 + 0.5, w = a_k * a_k * (0.35 + 1.25 * g * g);\n' +
    '    p.x += w * (0.75 + 0.5 * sin(u_time * 3.1 + a_ph * 40.0 + a_root.x * 0.2)); p.y += w * 0.55 * sin(u_time * 2.3 + a_ph * 31.0);\n' +
    '    vec2 pd = a_root - u_pl.xy; float pk = 1.0 - smoothstep(3.0, 11.0, length(pd)); p.xy += normalize(pd + 0.001) * pk * a_k * 4.0; p.z -= pk * a_k * 2.2;\n' +
    '  } else if (u_cut4.w > 0.5) {\n' +   // desde afuera: la enredadera de la pared que tapa a Alexander se quita con ella
    '    vec3 a = u_cut4.xyz - u_eyeV, b = p - u_eyeV; float k = dot(b, a) / dot(a, a); if (k < 0.99 && length(b - a * k) < 46.0) p = vec3(0.0, 0.0, -9999.0);\n' +
    '  } else p += vec3(sin(u_time * 1.9 + a_ph * 9.0), cos(u_time * 1.6 + a_ph * 7.0), 0.0) * 0.12;\n' +
    '  v_p = p; v_k = a_ph < 1.0 ? a_k : 0.85; v_c = a_col; v_ph = a_ph; gl_Position = u_mvp * vec4(p, 1.0);\n' +
    '}\n';
  function fsVeg(X) {
    return X.HEAD + ACH.optica.defs(X.gl) + X.LIGHT_FN + COMMON + LAMPS +
      'varying vec3 v_p; varying float v_k; varying vec3 v_c; varying float v_ph;\n' +
      'void main() {\n' +
      '  vec3 V = normalize(u_eye - v_p), up = vec3(0.0, 0.0, 1.0), gn = normalize(cross(dFdx(v_p), dFdy(v_p))); if (dot(gn, V) < 0.0) gn = -gn; float sh = shadowAt(v_p, up);\n' +
      '  vec3 n = normalize(gn * 0.55 + up * 0.75); float ao = mix(0.34, 1.0, v_k * v_k * 0.4 + v_k * 0.6), tr = pow(max(0.0, -dot(V, u_sunD)), 3.0), nl = dot(gn, u_sunD);\n' +
      '  vec3 B = lin(cesped(v_c, seco(v_p.xy), v_ph > 1.0 ? 0.0 : 0.72) * 1.28) * (0.80 + 0.4 * h1(floor(v_p.xy * 0.7)));\n' +
      '  vec3 lt = mix(u_gndA, u_skyA, 0.5 + 0.5 * n.z) * ao + u_sunC * sh * mix(0.35, 1.0, v_k) * (0.22 + 0.62 * max(nl, 0.0)) + lamps(v_p, n, 0.6) * ao + handLight(v_p, up, 0.9) * ao;\n' +
      '  vec3 c = B * lt + B * vec3(1.45, 1.35, 0.42) * u_sunC * sh * v_k * (0.42 * max(-nl, 0.0) + 1.0 * tr);\n' +   // la hoja a contraluz se enciende
      '  c += (ggx(gn, V, u_sunD, 0.42, vec3(0.035)) * u_sunC * sh * 0.5 + envF(vec3(0.035), 0.5, max(dot(gn, V), 0.05)) * envMap(reflect(-V, gn), 0.5) * 0.5) * v_k * ao;\n' +
      '  gl_FragColor = OUT(aired(c, v_p), 1.0);\n' +
      '}\n';
  }
  var VS_PT = 'attribute vec4 a_pos; attribute vec4 a_col; uniform mat4 u_mvp; uniform float u_px; varying vec4 v_c;\n' +
    'void main() { gl_Position = u_mvp * vec4(a_pos.xyz, 1.0); gl_PointSize = clamp(a_pos.w * u_px / max(gl_Position.w, 1.0), 1.0, 420.0); v_c = a_col; }\n';
  function fsPt(X) { return X.HEAD + ACH.optica.defs(X.gl) + ACH.optica.LIB + 'varying vec4 v_c; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = OUT(v_c.rgb, v_c.a * pow(max(0.0, 1.0 - d), 2.0)); }\n'; }   // colores en lineal
  var VS_LN = 'attribute vec3 a_pos; uniform mat4 u_mvp; varying vec3 v_p; void main() { v_p = a_pos; gl_Position = u_mvp * vec4(a_pos, 1.0); }\n';
  function fsLine(X) { return X.HEAD + ACH.optica.defs(X.gl) + COMMON + 'varying vec3 v_p; void main() { gl_FragColor = OUT(aired(u_skyA * 0.03, v_p), 1.0); }\n'; }
  // profundidad para el mapa de sombras
  var VS_SW = 'attribute vec3 a_pos; attribute vec2 a_uv; uniform mat4 u_mvp; varying vec2 v_uv; void main() { v_uv = a_uv; gl_Position = u_mvp * vec4(a_pos, 1.0); }\n';
  var FS_SW = 'precision mediump float; varying vec2 v_uv; uniform sampler2D u_tex; uniform float u_cut; void main() { if (u_cut > 0.0 && texture2D(u_tex, v_uv).a < u_cut) discard; gl_FragColor = vec4(1.0); }\n';
  var FS_SM = 'precision mediump float; varying vec2 v_uv; uniform sampler2D u_tex; uniform float u_useTex; uniform float u_cut; void main() { if (u_useTex > 0.5 && texture2D(u_tex, v_uv).a < u_cut) discard; gl_FragColor = vec4(1.0); }\n';

  /* =====================================================================================================
   *  PROGRAMAS Y LIENZOS DE GL
   * ===================================================================================================== */
  var Q = null, failed = '', PP = { w: 0, h: 0 }, SMAP = null, quad = null;
  function build(X) {
    var D = '#extension GL_OES_standard_derivatives : enable\n';
    if (Q) { if (INM && !Q.inn) Q.inn = X.program(IN3.VS, D + IN3.fs(X, COMMON, LAMPS), ['a_pos', 'a_uv', 'a_m', 'a_h', 'a_q']); return Q; }
    Q = {
      W: X.program(X.VS_W, D + fsWorld(X), ['a_pos', 'a_uv', 'a_shade', 'a_box', 'a_zb']),
      M: X.program(X.VS_M.replace('varying float v_h;', 'varying float v_h; varying vec3 v_o;').replace('void main() {', 'void main() { v_o = a_pos;'), D + fsModel(X), ['a_pos', 'a_nrm', 'a_uv', 'a_col', 'a_bone']),
      C: X.program(VS_CARD, D + fsCard(X), ['a_pos', 'a_feet', 'a_uv', 'a_col', 'a_lit']),
      sky: X.program(X.VS_Q, fsSky(X), ['a_pos']), veg: X.program(VS_VEG, D + fsVeg(X), ['a_pos', 'a_k', 'a_col', 'a_ph', 'a_root']),
      inn: INM ? X.program(IN3.VS, D + IN3.fs(X, COMMON, LAMPS), ['a_pos', 'a_uv', 'a_m', 'a_h', 'a_q']) : null,
      pt: X.program(VS_PT, fsPt(X), ['a_pos', 'a_col']), ln: X.program(VS_LN, fsLine(X), ['a_pos']),
      sw: X.program(VS_SW, FS_SW, ['a_pos', 'a_uv']), sm: X.program(X.VS_M, FS_SM, ['a_pos', 'a_nrm', 'a_uv', 'a_col', 'a_bone'])
    };
    var gl = X.gl; quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    return Q;
  }
  function depthTex(X, w, h, st) {
    var gl = X.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); });
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); });
    if (st) gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_STENCIL, w, h, 0, gl.DEPTH_STENCIL, X.DEPTHX.UNSIGNED_INT_24_8_WEBGL, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    return t;
  }
  function targets(X, w, h) { var o = ACH.optica.targets(X, w, h, { taa: Q8.taa, gi: Q8.ao, vol: Q8.vol }, depthTex); PP.w = w; PP.h = h; PP.fbo = o.col.f; PP.dep = o.dep; }
  function shadowMap(X, n) {
    var gl = X.gl; if (SMAP && SMAP.n === n) return SMAP;
    if (SMAP) { gl.deleteTexture(SMAP.t); gl.deleteTexture(SMAP.c); gl.deleteFramebuffer(SMAP.f); }
    var c = X.ppTex(n, n, gl.NEAREST), f = X.ppFbo(c), t = depthTex(X, n, n, false);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
    var ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    SMAP = { n: n, t: t, c: c, f: f, ok: ok, m: new Float32Array(16), R: 430, smp: SMAP && SMAP.smp };
    if (!SMAP.smp && ACH.gl2 && ACH.gl2.is(gl)) {   // WebGL 2: muestreador que compara la profundidad (PCF bilineal en la tarjeta) para u_smC
      var sp = SMAP.smp = gl.createSampler();
      gl.samplerParameteri(sp, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.samplerParameteri(sp, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
      gl.samplerParameteri(sp, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.samplerParameteri(sp, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.samplerParameteri(sp, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.samplerParameteri(sp, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    return SMAP;
  }
  function drawQuad(gl) {
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); for (var a = 1; a < 6; a++) gl.disableVertexAttribArray(a);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  /* =====================================================================================================
   *  VEGETACIÓN: nace del suelo horneado (qué es pasto, tierra, vereda) en pedazos de P.chunk px, la primera vez que se ven
   * ===================================================================================================== */
  // lugares techados (interiores3d.js): la malla de este nivel, su búfer, cuánto está adentro el ojo (suavizado) y sus focos de ahora
  var INM = null, INB = null, inK = 0, INL = [], LU2 = new Float32Array(48), LC2 = new Float32Array(36), LZ2 = new Float32Array(12), INR = new Float32Array(16), INZ = new Float32Array(4);
  function indoorsIn(X, cam, now) {
    INL = []; INZ.fill(0); if (!INM || cam.orbit) { inK = 0; return; }
    var E = cam.eye, k = IN3.inside(INM, E[0], E[1]); inK += (k - inK) * 0.12; if (k > 0 && inK < 0.02) inK = 0.02;
    IN3.near4(INM, E[0], E[1]).forEach(function (q, i) { INR.set([q.x0, q.y0, q.x1, q.y1], i * 4); INZ[i] = q.z; });
    INM.lamps.forEach(function (l) { var d = Math.hypot(l.x - E[0], l.y - E[1]); if (d < IN3.P.far) INL.push({ l: l, d: d, g: IN3.glow(l, now) }); });
    INL.sort(function (a, b) { return a.d - b.d; });
    LU2.set(X.LU); LC2.set(X.LC); LZ2.set(X.LZ); if (inK < 0.01) return;
    var on = INL.filter(function (o) { return o.l.e > 0; }).slice(0, 8), n = on.length; LU2.copyWithin(n * 4, 0, (12 - n) * 4); LC2.copyWithin(n * 3, 0, (12 - n) * 3); LZ2.copyWithin(n, 0, 12 - n);   // los focos de adentro primero; los postes de la calle más cercanos, en lo que queda
    var day = 1 - ENV.nt, ng = ACH.terror && ACH.terror.S && ACH.terror.S.negK || 0, vs = (INM.vanos || []).map(function (v) { return { v: v, d: Math.hypot(v.x - E[0], v.y - E[1]) }; }).filter(function (o) { return o.d < 420; }).sort(function (a, b) { return a.d - b.d; }).slice(0, 3);
    if (day * (1 - ng) > 0.05) vs.forEach(function (o, i) { var j = 11 - i, q = o.v; LU2[j * 4] = q.x; LU2[j * 4 + 1] = q.y; LU2[j * 4 + 2] = 120; LU2[j * 4 + 3] = day * (1 - ng) * Math.min(2.2, 0.8 + q.n * 0.35) * Math.min(1, inK * 2); LC2.set([0.72, 0.84, 1.0], j * 3); LZ2[j] = q.z - 34; });   // la claridad de las puertas
    on.forEach(function (o, i) { var l = o.l; LU2[i * 4] = l.x; LU2[i * 4 + 1] = l.y; LU2[i * 4 + 2] = 100; LU2[i * 4 + 3] = o.g * 1.25 * IN3.P.k * Math.min(1, inK * 2); LC2.set(l.col, i * 3); LZ2[i] = l.z - 62; });
  }
  // Opción SUSTOS: con «suave» y «sin sustos» adentro se ve más claro
  function inMood() { var m = 'normal'; try { m = ACH.terror ? ACH.terror.mode() : 'off'; } catch (e) { m = 'normal'; } return m === 'off' ? 0.55 : m === 'suave' ? 0.82 : 1; }
  function indoorsBuf(X) { var gl = X.gl; if (!INB) { INB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, INB); gl.bufferData(gl.ARRAY_BUFFER, INM.data, gl.STATIC_DRAW); } return INB; }
  function indoorsDraw(X) {
    if (!INM) return; var gl = X.gl, U = use(X, Q.inn); gl.bindBuffer(gl.ARRAY_BUFFER, indoorsBuf(X)); X.bindAttribs(Q.inn, [3, 2, 1, 1, 1]);
    gl.uniform1f(U.u_lv, 0); gl.uniform3f(U.u_lc, 1, 1, 1); gl.drawArrays(gl.TRIANGLES, 0, INM.n); X.stats.draws++;
    INL.slice(0, 24).forEach(function (o) { if (o.g < 0.02) return; gl.uniform1f(U.u_lv, o.g); gl.uniform3f(U.u_lc, o.l.col[0], o.l.col[1], o.l.col[2]); gl.depthFunc(gl.LEQUAL); gl.drawArrays(gl.TRIANGLES, o.l.a, o.l.n); X.stats.draws++; });
  }
  var VEG = null, CELL = 4, VF = 10, VB = 1;   // VB: alcance extra de la maleza con WebGL 2 (drawVeg)
  var BAJO = /piso(?!Mercado)|loseta$|cocina|marmol|azotea|ascensor|baile|tabladillo|escal|cubierta|bodega|deck|podotactil|cancha|losa$|losaLinea|mosaico/i, DURO = /vereda|pista|raya|plaza|patio|adoquin|piedra|camino|losa|explanada|sendero|ciclovia|mercado|estacion|puente|gal[eo]|malecon/i;
  // info (iso3d.js, al armar el mundo): colores del suelo (px), altura del suelo, lotes
  function world(info) {
    var W = info.W, px = info.px; INM = null; INB = null; try { INM = IN3 ? IN3.mesh(info) : null; } catch (eIn) { INM = null; console.warn('[ACHORADO] interiores3d', eIn); }
    VEG = null; WIRES = null; wiresFor = null;
    if (!px) return;
    var cw = Math.floor(W.W / CELL), ch = Math.floor(W.H / CELL), m = new Uint8Array(cw * ch), wt = new Uint8Array(cw * ch), x, y, bare = W.tileAt && W.sinMaleza, NM = {}, nq = W.tileAt && (W.sueloDe || W.groundTile);
    for (y = 0; y < ch; y++) for (x = 0; x < cw; x++) {
      var o = ((y * CELL + 1) * W.W + x * CELL + 1) * 4, o2 = ((y * CELL + 3) * W.W + x * CELL + 3) * 4;
      var r = (px[o] + px[o2]) / 2, g = (px[o + 1] + px[o2 + 1]) / 2, b = (px[o + 2] + px[o2 + 2]) / 2, l = 0.3 * r + 0.59 * g + 0.11 * b;
      m[y * cw + x] = g - Math.max(r, b) > 9 && l < 190 ? 2 : b - Math.max(r, g) > 18 || (b > r + 22 && b >= g - 6) ? 4 : r - b > 24 && l < 165 ? 3 : l < 92 ? 0 : 1;   // 0 asfalto, 1 vereda, 2 pasto, 3 tierra, 4 agua
      if (m[y * cw + x] === 4) wt[y * cw + x] = 1;   // el agua se recuerda aunque el nivel diga «sin maleza» (el mar del galeón)
      // el color engaña (el ladrillo es «tierra», la loseta verde es «pasto»): manda el nombre del tile. Piso de interior = nada; camino, vereda o plaza = cemento
      if (nq && m[y * cw + x] !== 4) {
        var tc0 = Math.floor((x * CELL + 2) / info.T), tr0 = Math.floor((y * CELL + 2) / info.T), nk = tr0 * 4096 + tc0, nv = NM[nk];
        if (nv === undefined) { var gn0 = null; try { gn0 = nq.call(W, tc0, tr0, ((tc0 * 73856093) ^ (tr0 * 19349663)) >>> 0); } catch (e) { gn0 = null; } gn0 = gn0 ? String(Array.isArray(gn0) ? gn0[0] : gn0) : ''; nv = NM[nk] = BAJO.test(gn0) ? 2 : DURO.test(gn0) ? 1 : 0; }
        if (nv === 2) m[y * cw + x] = 5; else if (nv === 1 && m[y * cw + x] > 1) m[y * cw + x] = 1;
      }
      if (INM && INM.techo(Math.floor((x * CELL + 2) / info.T), Math.floor((y * CELL + 2) / info.T))) m[y * cw + x] = 5;   // bajo techo no crece nada
      if (bare && bare.indexOf(W.tileAt(Math.floor((x * CELL + 2) / info.T), Math.floor((y * CELL + 2) / info.T))) >= 0) m[y * cw + x] = 5;   // 5 nada: arena, canto rodado, tablas de un barco
    }
    // tipo de tile que es mar (más de la mitad de sus celdas tiene color de agua): todo el tile es agua, también lo pintado encima (rocas, algas, fondo)
    if (W.tileAt) {
      var tc = {}, k2, tl;
      for (y = 0; y < ch; y++) for (x = 0; x < cw; x++) { tl = W.tileAt(Math.floor((x * CELL + 2) / info.T), Math.floor((y * CELL + 2) / info.T)); k2 = tc[tl] || (tc[tl] = [0, 0]); k2[0]++; if (wt[y * cw + x]) k2[1]++; }
      var sea = {}; for (tl in tc) if (tc[tl][0] > 64 && tc[tl][1] > tc[tl][0] * 0.5) sea[tl] = 1;
      // solo es agua lo que está en un tile de mar: los charcos pintados sobre la vereda o un cruce peatonal no cuentan
      for (y = 0; y < ch; y++) for (x = 0; x < cw; x++) { var isSea = sea[W.tileAt(Math.floor((x * CELL + 2) / info.T), Math.floor((y * CELL + 2) / info.T))];
        if (isSea) { wt[y * cw + x] = 1; if (m[y * cw + x] !== 5) m[y * cw + x] = 4; } else wt[y * cw + x] = 0; }
      seaT = Object.keys(sea).join('');
    }
    // los techos no son agua (el dibujo de arriba también pinta techos: charcos y musgo celeste): fuera los lotes con edificio
    (W.LOTS || []).forEach(function (f) {
      if (f.walk) return;
      var x0 = Math.max(0, Math.floor(f.c0 * info.T / CELL)), x1 = Math.min(cw, Math.ceil((f.c1 + 1) * info.T / CELL)), y0 = Math.max(0, Math.floor(f.r0 * info.T / CELL)), y1 = Math.min(ch, Math.ceil((f.r1 + 1) * info.T / CELL));
      for (var yy = y0; yy < y1; yy++) for (var xx = x0; xx < x1; xx++) { wt[yy * cw + xx] = 0; if (m[yy * cw + xx] === 4) m[yy * cw + xx] = 1; }
    });
    VEG = { W: W, m: m, cw: cw, ch: ch, hAt: info.hAt, lotH: info.lotH, lotBase: info.lotBase, T: info.T, chunks: {}, n: 0, tris: 0, use: 0, wm: waterMask(m, wt, cw, ch) };
  }
  // v0.21: máscara del agua para el sombreador (AGRESTE.md «El agua»). Lo que el suelo dice que es agua (4), más los manchones pintados dentro del
  // mar (rocas y algas del dibujo: quedan como fondo visto a través del agua, y ya no les crece maleza), con la orilla suavizada. null = no hay agua.
  function waterMask(m, wt, cw, ch) {
    var n = cw * ch, a = new Uint8Array(n), b, i, x, y, any = 0;
    for (i = 0; i < n; i++) if (wt[i]) { a[i] = 1; any++; }
    if (any < 40) return null;
    for (var it = 0; it < 12; it++) {
      b = a.slice(); var ch2 = 0;
      for (y = 1; y < ch - 1; y++) for (x = 1; x < cw - 1; x++) {
        i = y * cw + x; if (a[i] || m[i] === 2) continue;
        var k = a[i - 1] + a[i + 1] + a[i - cw] + a[i + cw] + a[i - cw - 1] + a[i - cw + 1] + a[i + cw - 1] + a[i + cw + 1];
        if (k >= 6) { b[i] = 1; if (m[i] !== 5) m[i] = 4; ch2++; }
      }
      a = b; if (!ch2) break;
    }
    // manchas sueltas (pintura celeste, un balde, un toldo en el piso) no son agua: fuera lo que mida menos de ~3 × 3 m
    // (se cuentan juntas las celdas a una o dos de distancia: el mar pintado con olas sale salpicado)
    var dl = new Uint8Array(n), seen = new Uint8Array(n), st = [], comp = [], keep = 0, R2 = 2;
    for (y = 0; y < ch; y++) for (x = 0; x < cw; x++) { if (!a[y * cw + x]) continue; for (var dy2 = -R2; dy2 <= R2; dy2++) for (var dx2 = -R2; dx2 <= R2; dx2++) { var xx2 = x + dx2, yy2 = y + dy2; if (xx2 >= 0 && yy2 >= 0 && xx2 < cw && yy2 < ch) dl[yy2 * cw + xx2] = 1; } }
    for (i = 0; i < n; i++) {
      if (!dl[i] || seen[i]) continue;
      st.length = 0; comp.length = 0; st.push(i); seen[i] = 1; var cnt = 0;
      while (st.length) { var q = st.pop(), qx = q % cw; comp.push(q); if (a[q]) cnt++;
        if (qx > 0 && dl[q - 1] && !seen[q - 1]) { seen[q - 1] = 1; st.push(q - 1); }
        if (qx < cw - 1 && dl[q + 1] && !seen[q + 1]) { seen[q + 1] = 1; st.push(q + 1); }
        if (q >= cw && dl[q - cw] && !seen[q - cw]) { seen[q - cw] = 1; st.push(q - cw); }
        if (q + cw < n && dl[q + cw] && !seen[q + cw]) { seen[q + cw] = 1; st.push(q + cw); } }
      if (cnt < 150) { for (var ci = 0; ci < comp.length; ci++) a[comp[ci]] = 0; } else keep += cnt;
    }
    if (!keep) return null;
    var o = new Uint8Array(n);
    for (y = 0; y < ch; y++) for (x = 0; x < cw; x++) {
      var s = 0, c = 0;
      for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= cw || yy >= ch) continue; s += a[yy * cw + xx]; c++; }
      o[y * cw + x] = Math.round(255 * s / c);
    }
    return o;
  }
  var WM = { tex: null, veg: null, s: [0, 0] }, seaT = '';
  function waterTex(X) {
    var gl = X.gl, V = VEG;
    if (WM.veg === V) return;
    if (WM.tex) { gl.deleteTexture(WM.tex); WM.tex = null; }
    WM.veg = V; WM.s = [0, 0];
    if (!V || !V.wm || !unitsOk(X) || V.cw > gl.getParameter(gl.MAX_TEXTURE_SIZE) || V.ch > gl.getParameter(gl.MAX_TEXTURE_SIZE)) return;
    var t = gl.createTexture(), fy = gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL), pm = gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL), al = gl.getParameter(gl.UNPACK_ALIGNMENT);
    gl.activeTexture(gl.TEXTURE0 + 10); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, V.cw, V.ch, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, V.wm);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, fy); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pm); gl.pixelStorei(gl.UNPACK_ALIGNMENT, al);
    gl.activeTexture(gl.TEXTURE0);
    WM.tex = t; WM.s = [1 / (V.cw * CELL), 1 / (V.ch * CELL)];
  }
  // ¿hay maleza que tape? (agachado, agreste-ui.js): pasto o tierra bajo los pies
  function cover(x, y) { if (!VEG) return false; var i = Math.floor(x / CELL), j = Math.floor(y / CELL), n = 0; for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) { var k = i + a < 0 || j + b < 0 || i + a >= VEG.cw || j + b >= VEG.ch ? 1 : VEG.m[(j + b) * VEG.cw + i + a]; if (k === 2 || k === 3) n++; } return n >= 5; }
  var GREENS = [[0.17, 0.27, 0.07], [0.22, 0.32, 0.08], [0.30, 0.36, 0.11], [0.13, 0.24, 0.08]], DRY = [[0.46, 0.39, 0.21], [0.38, 0.32, 0.17], [0.52, 0.45, 0.27]];
  function vn2(x, y) { var i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); var a = hash(i, j + 771), b = hash(i + 1, j + 771), c = hash(i, j + 772), d = hash(i + 1, j + 772); return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v; }
  // dense: la capa fina (calidad alta, solo cerca): hojitas delgadas entre las matas de siempre
  function buildChunk(cx, cy, dense) {
    var V = VEG, W = V.W, S = P.chunk, x0 = cx * S, y0 = cy * S, a = [], sd = cx * 73 + cy * 911 + (dense ? 50021 : 0), nR = 0;
    function R() { return hash(sd, nR++); }
    function push(x, y, z, k, c, sh, ph, rx, ry) { a.push(x, y, z, k, c[0] * sh, c[1] * sh, c[2] * sh, ph, rx, ry); }
    // una hoja: dos tramos que se doblan hacia (dx, dy); w = medio ancho en la base
    function blade(x, y, z, h, w, lean, ang, c, tip) {
      var dx = Math.cos(ang), dy = Math.sin(ang), sx = -dy * w, sy = dx * w, ph = R() * 0.98, k0 = 0.8 + R() * 0.4;
      var mx = x + dx * lean * 0.32, my = y + dy * lean * 0.32, mz = z + h * 0.62, tx = x + dx * lean, ty = y + dy * lean, tz = z + h * (1 - Math.min(0.45, lean / h * 0.4)), c2 = tip || c;
      push(x - sx, y - sy, z, 0, c, k0, ph, x, y); push(x + sx, y + sy, z, 0, c, k0, ph, x, y); push(mx + sx * 0.8, my + sy * 0.8, mz, 0.6, c, k0, ph, x, y);
      push(x - sx, y - sy, z, 0, c, k0, ph, x, y); push(mx + sx * 0.8, my + sy * 0.8, mz, 0.6, c, k0, ph, x, y); push(mx - sx * 0.8, my - sy * 0.8, mz, 0.6, c, k0, ph, x, y);
      push(mx - sx * 0.8, my - sy * 0.8, mz, 0.6, c, k0, ph, x, y); push(mx + sx * 0.8, my + sy * 0.8, mz, 0.6, c, k0, ph, x, y); push(tx, ty, tz, 1, c2, k0 * 1.15, ph, x, y);
    }
    function tuft(x, y, n, h, spread, w, lean, pal) {
      var z = V.hAt ? V.hAt(x, y) : 0, c = pal[Math.floor(R() * pal.length)];
      for (var i = 0; i < n; i++) { var an = R() * TAU, r = Math.sqrt(R()) * spread, hh = h * (0.55 + 0.6 * R()); blade(x + Math.cos(an) * r, y + Math.sin(an) * r, z - 0.2, hh, w * (0.7 + 0.6 * R()), lean * hh * (0.5 + R()), an + (R() - 0.5) * 1.6, c, R() < 0.25 ? DRY[0] : c); }
    }
    // florcitas del pasto (diente de león, trébol): tallo y cabecita
    function flor(x, y, n, h) {
      var z = V.hAt ? V.hAt(x, y) : 0, c = R() < 0.6 ? [0.95, 0.80, 0.16] : [0.93, 0.92, 0.86];
      for (var i = 0; i < n; i++) { var fx = x + (R() - 0.5) * 9, fy = y + (R() - 0.5) * 9, hh = h * (0.7 + 0.5 * R()), ph = 1.01 + R() * 0.02, w = 0.42; blade(fx, fy, z - 0.2, hh, 0.09, 0.3, R() * TAU, GREENS[1]);
        for (var a = 0; a < 3; a++) { var an = a * 1.047, ux = Math.cos(an) * w, uy = Math.sin(an) * w; push(fx - ux, fy - uy, z + hh - 0.25, 0.9, c, 1.1, ph, fx, fy); push(fx + ux, fy + uy, z + hh - 0.25, 0.9, c, 1.1, ph, fx, fy); push(fx, fy, z + hh + 0.35, 1, c, 1.25, ph, fx, fy); } }
    }
    function solidAt(x, y) { try { return !!W.isSolidTile(Math.floor(x / V.T), Math.floor(y / V.T)); } catch (e) { return true; } }
    function bajoTecho(x, y) { var K = W.casas; if (!K) return false; for (var q = 0; q < K.length; q++) { var B = K[q], t = V.T; if (x > B.c0 * t && x < (B.c1 + 1) * t && y > B.r0 * t && y < (B.r1 + 1) * t) return true; } return false; }   // dentro de la iglesia o del mercado no crece pasto
    function mat(i, j) { return i < 0 || j < 0 || i >= V.cw || j >= V.ch ? 9 : V.m[j * V.cw + i]; }
    var i0 = Math.floor(x0 / CELL), j0 = Math.floor(y0 / CELL), n = S / CELL, G = P.grass;
    for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) {
      var ci = i0 + i, cj = j0 + j, k = mat(ci, cj); if (k > 3) continue;
      var x = (ci + R()) * CELL, y = (cj + R()) * CELL, q = R(), wild = hash(ci >> 3, (cj >> 3) + 57);
      if (solidAt(x, y) || bajoTecho(x, y)) continue;
      if (dense) {
        if (k === 2) { if (q < 0.92 * G) tuft(x, y, 7, 2.2 + 3.0 * wild, 2.9, 0.12, 0.55, q < 0.12 ? DRY : GREENS); }
        else if (k === 3) { if (q < 0.62 * G) tuft(x, y, 5, 1.8 + 3.4 * wild, 2.6, 0.11, 0.6, q < 0.3 ? DRY : GREENS); }
        else if (q < 0.34 * G && (solidAt(x, y - 5) || solidAt(x, y + 5) || solidAt(x - 5, y) || solidAt(x + 5, y) || mat(ci, cj + 1) !== k || mat(ci, cj - 1) !== k)) tuft(x, y, 5, 1.8 + 3.2 * wild, 1.7, 0.11, 0.65, q < 0.08 ? DRY : GREENS);
        continue;
      }
      if (k === 2) {   // jardín, parque: pasto crecido; a ratos matas altas y helechos
        var alto = 0.45 + 1.1 * vn2(x * 0.021, y * 0.021);   // ratos altos, ratos pisados: el jardín no es parejo
        if (q < 0.86 * G) tuft(x, y, 7, (2.6 + 2.6 * wild) * alto, 2.9, 0.19, 0.6, GREENS);
        if (q > 0.90 && q < 0.912 && alto > 0.8) flor(x, y, 2 + Math.floor(R() * 4), 3.4 + 3 * alto);
        if (q > 0.965) tuft(x, y, 9, 8 + 6 * wild, 1.8, 0.75, 0.95, GREENS);
        else if (q > 0.955) tuft(x, y, 12, 11, 2.0, 0.22, 0.35, DRY);
      } else if (k === 3) {   // tierra: pasto seco ralo
        if (q < 0.55 * G) tuft(x, y, 5, 2.6 + 5 * wild, 2.2, 0.24, 0.5, wild > 0.3 ? GREENS : DRY);
        else if (q > 0.975) tuft(x, y, 11, 9 + 6 * wild, 2.0, 0.72, 0.9, GREENS);
        else if (q > 0.955) tuft(x, y, 12, 10, 2.0, 0.2, 0.35, DRY);
      } else {   // cemento: maleza en los bordes (sardinel, pie de las paredes) y en manchas de grietas
        var foot = solidAt(x, y - 5) || solidAt(x, y + 5) || solidAt(x - 5, y) || solidAt(x + 5, y), curb = mat(ci, cj + 1) !== k || mat(ci, cj - 1) !== k;
        if (foot && q < 0.50 * G) tuft(x, y, 5, 3 + 6 * wild, 1.5, 0.36, 0.6, GREENS);
        else if (foot && q > 0.94) tuft(x, y, 9, 11 + 5 * wild, 1.8, 0.85, 0.85, GREENS);
        else if (curb && q < 0.24 * G) tuft(x, y, 5, 2.4 + 4.4 * wild, 1.3, 0.25, 0.55, wild > 0.75 ? DRY : GREENS);
        else if (curb && q > 0.992) tuft(x, y, 9, 8 + 4 * wild, 1.6, 0.6, 0.85, GREENS);
        else if (wild > 0.74 && q < 0.10 * G) tuft(x, y, 4, 2.2 + 3 * wild, 1.3, 0.24, 0.55, GREENS);
      }
    }
    if (P.ivy && !dense) ivy(x0, y0, S, push);
    return a;
  }
  // enredaderas: bajan de la cornisa y suben por las esquinas de las fachadas; las puertas y los letreros del medio quedan libres
  function ivy(x0, y0, S, push) {
    var V = VEG, L = V.W.LOTS, T = V.T;
    for (var i = 0; i < L.length; i++) {
      var f = L[i]; if (f.walk || (INM && INM.techo((f.c0 + f.c1) >> 1, (f.r0 + f.r1) >> 1))) continue;
      var ax = f.c0 * T, bx = (f.c1 + 1) * T, N = f.side === 'N', wy = N ? (f.r1 + 1) * T : f.r0 * T, out = N ? 0.7 : -0.7;
      if (wy < y0 || wy >= y0 + S || bx <= x0 || ax >= x0 + S || hash(i, 431) > 0.62) continue;
      var h = V.lotH(f), zb = V.lotBase(f), nR = 0, R = (function (i) { return function () { return hash(i * 31 + 7, nR++); }; })(i);
      if (h < 24) continue;
      var strands = Math.round((bx - ax) / 9);
      for (var s = 0; s < strands; s++) {
        var side = R(), edge = Math.min(side, 1 - side), up = R() < 0.35 && edge < 0.12, x = ax + 2 + side * (bx - ax - 4), z = up ? 0 : h + 4, len = up ? h * (0.35 + 0.6 * R()) : (edge < 0.12 ? h * (0.3 + 0.5 * R()) : 5 + 16 * R() * R());
        var c = GREENS[Math.floor(R() * 4)], steps = Math.round(len / 1.25), keep = x >= x0 && x < x0 + S;
        for (var k = 0; k < steps; k++) {
          x += (R() - 0.5) * 1.7; z += (up ? 1 : -1) * 1.25;
          for (var l = 0; l < 2; l++) {
            var lx = x + (R() - 0.5) * 4.2, lz = zb + z + (R() - 0.5) * 2.2, w = 0.8 + 0.9 * R(), rot = (R() - 0.5) * 1.4, o = wy + out * (1 + R() * 1.3), sh = 0.6 + 0.7 * R(), ph = 1.1 + R();
            if (!keep || lx < ax || lx > bx || lz < zb) continue;
            var ux = Math.sin(rot) * w * 1.25, uz = -Math.cos(rot) * w * 1.25, vx = Math.cos(rot) * w * 0.8, vz = Math.sin(rot) * w * 0.8, t = out * 0.7;
            push(lx - ux, o, lz - uz, 1, c, sh, ph, lx, wy); push(lx + vx, o + t, lz + vz, 1, c, sh, ph, lx, wy); push(lx + ux, o + t, lz + uz, 1, c, sh * 1.2, ph, lx, wy);
            push(lx - ux, o, lz - uz, 1, c, sh, ph, lx, wy); push(lx + ux, o + t, lz + uz, 1, c, sh * 1.2, ph, lx, wy); push(lx - vx, o + t, lz - vz, 1, c, sh * 0.85, ph, lx, wy);
          }
        }
      }
    }
  }
  function drawVeg(X, cam, now) {
    if (!VEG || !P.grass || Q8.veg <= 0) return;
    // WebGL 2 con reloj de la tarjeta (GPU): si a la tarjeta le sobra más de la mitad del cuadro, la maleza llega hasta un 35 % más lejos
    // (y la capa fina también); si se aprieta, vuelve sola. Sin reloj (Safari, muchos celulares), como siempre (AGRESTE.md «WebGL 2»)
    var gm = GPU ? GPU.fresh() : -1; VB += ((gm < 0 ? 1 : gm < 7 ? P.vegGL2 : gm > 11 ? 1 : VB) - VB) * 0.02;
    var gl = X.gl, V = VEG, S = P.chunk, E = cam.orbit ? cam.at : cam.eye, far = (cam.orbit ? cam.reach * (0.6 + 0.4 * Q8.veg) : P.grassFar * Q8.veg) * VB, c0 = Math.floor((E[0] - far) / S), c1 = Math.floor((E[0] + far) / S), r0 = Math.floor((E[1] - far) / S), r1 = Math.floor((E[1] + far) / S);
    var U = use(X, Q.veg); gl.uniform1f(U.u_time, now); gl.uniform3f(U.u_pl, cam.px, cam.py, 0); gl.uniform3f(U.u_eyeV, cam.eye[0], cam.eye[1], cam.eye[2]); gl.uniform2f(U.u_ctr, E[0], E[1]); gl.uniform4f(U.u_cut4, cam.px, cam.py, cam.pz || 0, cam.orbit ? 1 : 0); gl.uniform2f(U.u_fade, far * 0.6, far * 0.94);
    var fx = Math.cos(cam.yaw), fy = Math.sin(cam.yaw), list = [], made = 0, madeD = 0; V.use++; V.tris = 0;
    for (var cy = r0; cy <= r1; cy++) for (var cx = c0; cx <= c1; cx++) {
      if (cx < 0 || cy < 0 || cx * S >= V.W.W || cy * S >= V.W.H) continue;
      var mx = (cx + 0.5) * S - E[0], my = (cy + 0.5) * S - E[1], d = Math.hypot(mx, my), rad = S * 0.72;
      if (d - rad > far) continue;
      if (!cam.orbit && mx * fx + my * fy < -rad) continue;
      if (!cam.orbit && Math.abs(-mx * fy + my * fx) - rad * 1.6 > (mx * fx + my * fy + rad) * 1.25) continue;
      list.push([d, cx, cy]);
    }
    list.sort(function (a, b) { return a[0] - b[0]; });
    for (var i = 0; i < list.length; i++) {
      var key = list[i][1] + ',' + list[i][2], ch = V.chunks[key];
      if (!ch) {
        if (made >= (V.warm ? 1 : 40)) continue;   // de a uno por cuadro (el primero del nivel, todos): sin tirones
        made++; var arr = new Float32Array(buildChunk(list[i][1], list[i][2]));
        ch = V.chunks[key] = { n: arr.length / VF, b: null }; V.n++;
        if (ch.n) { ch.b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ch.b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); }
      }
      ch.u = V.use; if (!ch.n) continue;
      gl.bindBuffer(gl.ARRAY_BUFFER, ch.b); X.bindAttribs(Q.veg, [3, 1, 3, 1, 2]); gl.drawArrays(gl.TRIANGLES, 0, ch.n); X.stats.draws++; V.tris += ch.n / 3;
    }
    if (Q8.dense && !cam.orbit) {   // capa fina: se afina y se hunde sola a P.denseFar (sin saltos)
      var dF = P.denseFar * VB; gl.uniform2f(U.u_fade, dF * 0.55, dF * 0.98);
      for (i = 0; i < list.length; i++) {
        if (list[i][0] - S * 0.72 > dF) break;
        ch = V.chunks[list[i][1] + ',' + list[i][2]]; if (!ch) continue;
        if (ch.x === undefined) {
          if (madeD >= (V.warmD ? (made ? 0 : 1) : 12)) continue;
          madeD++; var ax = new Float32Array(buildChunk(list[i][1], list[i][2], true)); ch.xn = ax.length / VF; ch.x = null;
          if (ch.xn) { ch.x = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ch.x); gl.bufferData(gl.ARRAY_BUFFER, ax, gl.STATIC_DRAW); }
        }
        ch.ux = V.use; if (!ch.x) continue;
        gl.bindBuffer(gl.ARRAY_BUFFER, ch.x); X.bindAttribs(Q.veg, [3, 1, 3, 1, 2]); gl.drawArrays(gl.TRIANGLES, 0, ch.xn); X.stats.draws++; V.tris += ch.xn / 3;
      }
      V.warmD = true;
    }
    V.warm = true;
    if (V.use % 60 === 0) for (var kx in V.chunks) { var cq = V.chunks[kx]; if (cq.x !== undefined && cq.ux < V.use - 600) { if (cq.x) gl.deleteBuffer(cq.x); cq.x = undefined; } }
    if (V.n > 60) for (var k in V.chunks) if (V.chunks[k].u < V.use - 240) { if (V.chunks[k].b) gl.deleteBuffer(V.chunks[k].b); if (V.chunks[k].x) gl.deleteBuffer(V.chunks[k].x); delete V.chunks[k]; V.n--; }
  }

  /* ---------------- cables de poste a poste (los mismos de primera.js) ---------------- */
  var WIRES = null, wiresFor = null;
  function drawWires(X) {
    var gl = X.gl, FPV = ACH.primera;
    if (wiresFor !== VEG) {
      wiresFor = VEG; if (WIRES && WIRES.b) gl.deleteBuffer(WIRES.b); WIRES = null;
      var L = []; try { L = FPV && FPV.wires ? FPV.wires(VEG ? VEG.lotH : null) : []; } catch (e) { L = []; }
      var a = [];
      L.forEach(function (w) {
        var za = X.zAt(w.ax, w.ay), zb = X.zAt(w.bx, w.by), p = null;
        for (var i = 0; i <= 12; i++) { var t = i / 12, q = [lerp(w.ax, w.bx, t), lerp(w.ay, w.by, t), lerp(w.ah + za, w.bh + zb, t) - w.sag * 4 * t * (1 - t)]; if (p) a.push(p[0], p[1], p[2], q[0], q[1], q[2]); p = q; }
      });
      if (a.length) { WIRES = { n: a.length / 3, b: gl.createBuffer() }; gl.bindBuffer(gl.ARRAY_BUFFER, WIRES.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW); }
    }
    if (!WIRES) return;
    use(X, Q.ln); gl.bindBuffer(gl.ARRAY_BUFFER, WIRES.b); X.bindAttribs(Q.ln, [3]); gl.drawArrays(gl.LINES, 0, WIRES.n); X.stats.draws++;
  }

  /* ---------------- aire: polen a contraluz, brillo de los postes de noche, chispas y sangre de los golpes ---------------- */
  var ptBuf = null, PT = new Float32Array(8 * 420), parts = [];
  function burst(x, y, z, nx, ny, kill) {
    for (var i = 0; i < (kill ? 34 : 18); i++) {
      var a = Math.random() * TAU, sp = 12 + Math.random() * 46, blood = i % 3 !== 0;
      parts.push({ x: x, y: y, z: z + Math.random() * 6, vx: Math.cos(a) * sp - nx * 14, vy: Math.sin(a) * sp - ny * 14, vz: 8 + Math.random() * 48, t: 0, life: 0.45 + Math.random() * 0.5, s: blood ? 0.8 + Math.random() * 1.6 : 0.5, c: blood ? [0.095, 0.0035, 0.0030] : [0.46, 0.26, 0.11] });
    }
    parts.push({ x: x, y: y, z: z + 3, vx: 0, vy: 0, vz: 3, t: 0, life: 0.4, s: kill ? 17 : 11, c: [0.075, 0.0045, 0.0035], mist: true });
    if (parts.length > 200) parts.splice(0, parts.length - 200);
  }
  var glow = [];
  function chispa(x, y, z, vx, vy, vz, life, s, c, a) { glow.push({ x: x, y: y, z: z, vx: vx, vy: vy, vz: vz, life: life, s: s, c: c, a: a, t: 0 }); if (glow.length > 260) glow.splice(0, glow.length - 260); }
  function drawAir(X, cam, now, dt) {
    var gl = X.gl, o = 0, E = cam.orbit ? cam.at : cam.eye, i, U;
    if (!ptBuf) ptBuf = gl.createBuffer();
    function put(x, y, z, s, r, g, b, a) { if (o + 8 > PT.length) return; PT[o++] = x; PT[o++] = y; PT[o++] = z; PT[o++] = s; PT[o++] = r; PT[o++] = g; PT[o++] = b; PT[o++] = a; }
    function flush(add) {
      if (!o) return;
      gl.useProgram(Q.pt.p); U = Q.pt.U; gl.uniformMatrix4fv(U.u_mvp, false, X.C.mvp); gl.uniform1f(U.u_px, PP.h / (2 * X.C.th));
      gl.blendFunc(gl.SRC_ALPHA, add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); gl.bindBuffer(gl.ARRAY_BUFFER, ptBuf); gl.bufferData(gl.ARRAY_BUFFER, PT.subarray(0, o), gl.STREAM_DRAW);
      X.bindAttribs(Q.pt, [4, 4]); gl.drawArrays(gl.POINTS, 0, o / 8); X.stats.draws++; o = 0;
    }
    gl.enable(gl.BLEND); gl.depthMask(false); gl.colorMask(true, true, true, false);
    var lu = LIGHTS4(X), nt = ENV.nt;
    if (nt > 0.05) { for (i = 0; i < lu.length; i++) if (!lu[i][4]) put(lu[i][0], lu[i][1], lu[i][2] + 48, Q8.vol ? 20 : 46, 1.0, 0.44, 0.12, (Q8.vol ? 0.30 : 0.14) * Math.min(1.2, lu[i][3])); }   // con luz en el aire, el halo grande lo hace optica.js
    if (nt > 0.05 && ACH.transito) { var fa = ACH.transito.faros(); for (i = 0; i < fa.length; i++) { var fo = fa[i]; put(fo[0], fo[1], X.zAt(fo[0], fo[1]) + 7.5, fo[2] ? 5.5 : 3.4, 1, fo[2] ? 0.82 : 0.06, fo[2] ? 0.5 : 0.03, (fo[2] ? 0.95 : 0.7) * nt); } }   // faros y luces de atrás
    var bx = cam.orbit ? 420 : 170, sun = ENV.sun, k = clamp(sun[0] * 0.5 + 0.06, 0, 0.6);
    for (i = 0; i < P.motes; i++) {
      var h1 = hash(i, 1), h2 = hash(i, 2), h3 = hash(i, 3), sx = h1 * bx + now * (3 + 5 * h3) + Math.sin(now * 0.7 + i) * 3, sy = h2 * bx + Math.sin(now * 0.5 + i * 2) * 4, z = 2 + h3 * 52 + Math.sin(now * 0.6 + i) * 3;
      var x = E[0] - bx / 2 + ((sx - E[0]) % bx + bx * 1.5) % bx, y = E[1] - bx / 2 + ((sy - E[1]) % bx + bx * 1.5) % bx, d = Math.hypot(x - E[0], y - E[1]);
      put(x, y, z, 0.42 + 0.3 * h1, ENV.sfog[0], ENV.sfog[1], ENV.sfog[2], k * (cam.orbit ? 0.5 : ss(4, 16, d) * (1 - ss(60, 85, d))) * (0.5 + 0.5 * Math.sin(now * 1.1 + i * 4)));
    }
    for (i = glow.length - 1; i >= 0; i--) {   // chispas y estelas de bala (arsenal.js): brillan solas
      var w = glow[i]; w.t += dt; if (w.t >= w.life) { glow.splice(i, 1); continue; }
      if (w.vx || w.vy || w.vz) { w.vz -= 150 * dt; w.x += w.vx * dt; w.y += w.vy * dt; w.z = Math.max(0.3, w.z + w.vz * dt); }
      put(w.x, w.y, w.z, w.s, w.c[0] * 2.2, w.c[1] * 2.2, w.c[2] * 2.2, w.a * (1 - w.t / w.life));
    }
    flush(true);
    var amb = ENV.sky[1] + ENV.sun[1] * 0.45 + 0.04 * ENV.nt;
    for (i = parts.length - 1; i >= 0; i--) {
      var q = parts[i]; q.t += dt; if (q.t >= q.life) { parts.splice(i, 1); continue; }
      if (!q.mist) { q.vz -= 170 * dt; if (q.z < 0.4) { q.vx *= 0.8; q.vy *= 0.8; } } q.x += q.vx * dt; q.y += q.vy * dt; q.z = Math.max(0.3, q.z + q.vz * dt);
      var f = 1 - q.t / q.life; put(q.x, q.y, q.z, q.mist ? q.s * (1.4 - 0.5 * f) : q.s, q.c[0] * amb, q.c[1] * amb, q.c[2] * amb, q.mist ? 0.5 * f : Math.min(1, f * 2.2));
    }
    flush(false);
    gl.depthMask(true); gl.disable(gl.BLEND); gl.colorMask(true, true, true, true);
  }
  function LIGHTS4(X) { return X._lights || []; }

  /* =====================================================================================================
   *  LAS MANOS: puño que envuelve el mástil, antebrazo; mallas propias (humanos3d.js lib), en px de mundo, con el origen en el agarre
   * ===================================================================================================== */
  var HANDS = {}, VMAT = { key: '' };
  function hexc(h) { h = String(h || '#a8714c').replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  // la mano esculpida (gente3d.js): puño alrededor del eje Z, nudillos, falanges, uñas, tendones y la muñeca que entra al antebrazo
  function sculptHand(GT, L, side, gr, skin) {
    var F = GT.f, mn = F.mn, cap = F.cap, ell = F.ell, FI = [], i, j, zom = 0;
    function ring(a, r, z) { return [Math.sin(a) * r, -Math.cos(a) * r, z]; }
    for (i = 0; i < 4; i++) {
      var fr = [0.41, 0.43, 0.41, 0.35][i], z = 1.14 - i * 0.74, an = [1.35, 2.30, 3.55, [4.75, 4.95, 4.85, 4.45][i]], rr = [0.62, 0.42, 0.30, 0.10], p = [];
      for (j = 0; j < 4; j++) p.push(ring(an[j], gr + fr * 0.92 + rr[j] * 0.8, z + 0.10 * (1.5 - i) * Math.sin((an[j] - 1.5) * 0.9)));
      // entre nudillo y nudillo, un punto intermedio para que el dedo abrace
      var q = [p[0]]; for (j = 1; j < 4; j++) { var am = (an[j - 1] + an[j]) / 2; q.push(ring(am, gr + fr * 0.95 + (rr[j - 1] + rr[j]) * 0.40 + 0.16, z + 0.10 * (1.5 - i) * Math.sin((am - 1.5) * 0.9)), p[j]); }
      FI.push({ q: q, r: fr });
    }
    var T = [ring(0.95, gr + 1.0, -0.15), ring(0.62, gr + 0.95, 0.75), ring(-0.05, gr + 0.86, 1.18), ring(-0.95, gr + 0.66, 1.42)], TR = [0.62, 0.52, 0.46, 0.34];
    function fing(x, y, z, k) { var f = FI[k], q = f.q, d = 9, m; for (m = 0; m < 6; m++) { var r0 = f.r * (1.05 - m * 0.045) * (m % 2 ? 0.95 : 1.05), r1 = f.r * (1.05 - (m + 1) * 0.045) * (m % 2 ? 1.05 : 0.95); d = mn(d, cap(x, y, z, q[m][0], q[m][1], q[m][2], q[m + 1][0], q[m + 1][1], q[m + 1][2], r0, r1), 0.10); } return d; }
    function f(X, y, z) {
      var x = X * side, d = ell(x, y, z, gr + 0.72, 0.02, 0.02, 0.62, 1.20, 1.55), k;
      d = mn(d, ell(x, y, z, gr + 0.46, -0.98, 0.32, 0.60, 0.78, 0.98), 0.45); d = mn(d, ell(x, y, z, gr + 0.62, -1.15, -0.55, 0.52, 0.95, 0.72), 0.4);
      d = mn(d, cap(x, y, z, gr + 0.62, -1.6, -0.15, gr + 0.20, -3.6, -0.55, 0.92, 0.86), 0.6);
      for (k = 0; k < 4; k++) { var q = FI[k].q[0]; d = mn(d, cap(x, y, z, q[0], q[1], q[2], gr + 0.86, -1.5, q[2] * 0.45 - 0.1, 0.40, 0.30), 0.22); }   // los huesos de la mano
      for (k = 0; k < 4; k++) d = mn(d, fing(x, y, z, k), 0.10);
      var t = 9; for (k = 0; k < 3; k++) t = mn(t, cap(x, y, z, T[k][0], T[k][1], T[k][2], T[k + 1][0], T[k + 1][1], T[k + 1][2], TR[k], TR[k + 1] * (k === 1 ? 0.92 : 1)), 0.12);
      d = mn(d, t, 0.20);
      return d + 0.012 * Math.sin((x + z) * 9) * F.ns(x * 3, y * 3, z * 3);
    }
    return GT.sculpt(f, [side > 0 ? -2.2 : -3.1, -3.4, -2.6, side > 0 ? 3.1 : 2.2, 2.9, 2.6], 0.098, function (p, n) {
      var x = p[0] * side, y = p[1], z = p[2], c = L.shc(skin, 0.92 + 0.16 * F.ns(x * 1.6, y * 1.6, z * 1.6)), k, m, rd = Math.hypot(x, y) || 1, out = (n[0] * side * x + n[1] * y) / rd;
      for (k = 0; k < 5; k++) {
        var q = k < 4 ? FI[k].q[6] : T[3], q5 = k < 4 ? FI[k].q[5] : T[2], ax = q[0] + (q[0] - q5[0]) * 0.12, ay2 = q[1] + (q[1] - q5[1]) * 0.12, dt = Math.sqrt((x - ax) * (x - ax) + (y - ay2) * (y - ay2) + (z - q[2]) * (z - q[2]) * 1.5);
        if (out > 0.55 && dt < 0.45) c = L.mixc(c, [226, 176, 154], 0.75 * F.ss(0.45, 0.38, dt)); else if (dt < 0.8) c = L.mixc(c, [178, 88, 70], 0.20 * F.ss(0.8, 0.4, dt));
        if (k < 4) for (m = 0; m < 5; m += 2) { var w = FI[k].q[m], dk = Math.hypot(x - w[0], y - w[1], z - w[2]); if (out > 0.2) c = L.mixc(c, [170, 84, 66], 0.26 * F.ss(0.72, 0.30, dk)); }
      }
      c = L.mixc(c, [74, 56, 42], 0.35 * F.ss(0.5, 0.8, F.ns(x * 0.9 + 4, y * 0.9, z * 0.9)));
      return [c, 1, 0, 0, 0, 0];
    }, 0.35);
  }
  function handMesh(side, grip) {   // side 1 = derecha; el eje de lo que agarra es Z; el antebrazo sale hacia −Y (hacia la cámara) y abajo
    var A = ACH.aspecto, c = A && A.colors ? A.colors() : {}, H = ACH.humanos3d, key = side + '|' + grip + '|' + c.piel;
    if (HANDS[key]) return HANDS[key];
    if (!H || !H.lib) return null;
    var L = H.lib, G = new L.Geo(), skin = hexc(c.piel), nail = L.mixc(skin, [232, 190, 170], 0.5), SK = 1;
    function sk(k) { return function (u, v, p) { return [L.shc(skin, k * (0.92 + 0.16 * L.vnoise(p[0] * 1.6, p[1] * 1.6, p[2] * 1.6))), SK, 0, 0, 0]; }; }
    var GT = ACH.gente3d; if (GT && GT.sculpt) { try { return (HANDS[key] = sculptHand(GT, L, side, grip, skin)); } catch (e) { console.warn('[ACHORADO] agreste mano', e); } }
    // un tubo por puntos con radio variable (los dedos, el antebrazo)
    function tube(pts, rad, nu, attr) {
      var n = pts.length - 1;
      L.surf(G, nu, n, function (u, v, o) {
        var j = Math.round(v * n), p = pts[j], a = pts[Math.max(0, j - 1)], b = pts[Math.min(n, j + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], tl = Math.hypot(t[0], t[1], t[2]) || 1;
        t = [t[0] / tl, t[1] / tl, t[2] / tl]; var up = Math.abs(t[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1];
        var s = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]], sl = Math.hypot(s[0], s[1], s[2]) || 1; s = [s[0] / sl, s[1] / sl, s[2] / sl];
        var w = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]], th = u * TAU, r = rad(v, th), cc = Math.cos(th) * r, ss2 = Math.sin(th) * r;
        o.p = [p[0] + s[0] * cc + w[0] * ss2, p[1] + s[1] * cc + w[1] * ss2, p[2] + s[2] * cc + w[2] * ss2]; o.c = p;
      }, attr);
    }
    function round(v, r) { return r * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.84) / 0.16), 2))) * (v < 0.06 ? Math.sqrt(v / 0.06) : 1); }
    // ángulo alrededor del mango: 0 = hacia la cámara, π/2 = lado de la palma, π = al frente, 3π/2 = el otro lado
    function ring(a, r, z) { return [Math.sin(a) * r * side, -Math.cos(a) * r, z]; }
    var gr = grip, i, j;
    // cuatro dedos: nacen en los nudillos (al frente, del lado de la palma), dan la vuelta y las yemas vuelven hacia la cámara
    for (i = 0; i < 4; i++) {
      var z = 1.12 - i * 0.70, fr = [0.40, 0.42, 0.40, 0.34][i], ln = [3.75, 4.0, 3.85, 3.35][i], pts = [];
      for (j = 0; j <= 26; j++) {
        var a = 1.55 + ln * j / 26, kn = Math.exp(-Math.pow((a - 2.35) / 0.32, 2)) * 0.30 + Math.exp(-Math.pow((a - 3.75) / 0.34, 2)) * 0.20;   // las articulaciones sobresalen
        pts.push(ring(a, gr + fr * 0.95 + kn, z + 0.10 * Math.sin((a - 1.5) * 0.9) * (1.5 - i)));
      }
      (function (fr) {
        tube(pts, function (v) { return round(v, fr * (1.06 - 0.22 * v) * (1 + 0.06 * Math.cos(v * 17.0))); }, 12, function (u, v, p) {
          var cre = Math.exp(-Math.pow((v - 0.30) / 0.02, 2)) + Math.exp(-Math.pow((v - 0.60) / 0.02, 2)), nl = v > 0.88 && Math.cos(u * TAU) > 0.35;
          return [L.mixc(L.shc(nl ? nail : skin, (0.95 + 0.12 * L.vnoise(p[0] * 2, p[1] * 2, p[2] * 2)) * (1 - 0.22 * cre)), [176, 84, 66], 0.16 * Math.exp(-Math.pow((v - 0.22) / 0.10, 2)) + (v > 0.8 ? 0.12 : 0)), SK, 0, 0, 0];
        });
      })(fr);
    }
    // pulgar: cruza por delante, encima de las yemas
    var tp = []; for (j = 0; j <= 18; j++) { var ta = 0.95 - 2.35 * j / 18, tk = Math.exp(-Math.pow((j / 18 - 0.5) / 0.14, 2)) * 0.16; tp.push(ring(ta, gr + 0.62 + tk, 1.0 + 0.62 * Math.sin(j / 18 * 1.9))); }
    tube(tp, function (v) { return round(v, 0.50 * (1 - 0.24 * v) * (1 + 0.08 * Math.cos(v * 12.6))); }, 12, function (u, v, p) { var nl = v > 0.80 && v < 0.97 && Math.cos(u * TAU - 1.2) > 0.5; return [L.shc(nl ? nail : skin, (0.95 + 0.12 * L.vnoise(p[0] * 2, p[1] * 2, p[2] * 2)) * (1 - 0.2 * Math.exp(-Math.pow((v - 0.55) / 0.025, 2)))), SK, 0, 0, 0]; });
    // palma, base del pulgar y dorso
    L.ellipsoid(G, 20, 14, [side * (gr + 0.62), 0.05, 0.02], [0.72, 1.32, 1.62], sk(0.97));
    L.ellipsoid(G, 16, 12, [side * (gr + 0.40), -0.95, 0.35], [0.66, 0.80, 1.05], sk(1.0));
    L.ellipsoid(G, 16, 12, [side * (gr + 0.66), -1.25, -0.25], [0.66, 0.95, 0.98], sk(0.95));
    return (HANDS[key] = G.done());
  }
  // el antebrazo: de la muñeca (origen) hacia −Y; se orienta aparte, siempre hacia el codo
  function armMesh(side) {
    var A = ACH.aspecto, c = A && A.colors ? A.colors() : {}, H = ACH.humanos3d, key = 'brazo' + side + c.piel;
    if (HANDS[key]) return HANDS[key];
    if (!H || !H.lib) return null;
    var L = H.lib, G = new L.Geo(), skin = hexc(c.piel), band = side > 0 ? [58, 40, 28] : [122, 30, 34];
    L.surf(G, 22, 44, function (u, v, o) {
      var th = u * TAU, r = lerp(0.80, 1.75, ss(0.05, 0.60, v)) * (1 - 0.13 * Math.cos(th * 2)) * (1 + 0.05 * Math.sin(th * 3 + v * 5)), y = -v * 17 + 0.5, be = v > 0.115 && v < 0.19;
      if (be) r = r * 1.10 + 0.03 * Math.sin(th * 20); if (v < 0.03) r *= 0.75;
      o.p = [Math.cos(th) * r, y, Math.sin(th) * r * 0.92 - 0.5 * v * v]; o.c = [0, y, -0.5 * v * v];
    }, function (u, v, p) {
      if (v > 0.115 && v < 0.19) return [L.shc(band, 0.7 + 0.6 * L.vnoise(p[0] * 5, p[1] * 5, p[2] * 5)), side > 0 ? 4 : 2, 0, 0, 0];   // pulsera de cuero / de hilo
      var dirt = L.vnoise(p[0] * 0.8 + 4, p[1] * 0.8, p[2] * 0.8), vein = Math.exp(-Math.pow((L.vnoise(p[0] * 0.7, p[1] * 0.35 + 8, 2) - 0.5) / 0.03, 2));
      return [L.mixc(L.shc(skin, (0.93 + 0.14 * L.vnoise(p[0] * 2, p[1] * 2, p[2] * 2)) * (1 - 0.06 * vein)), [74, 56, 42], 0.6 * ss(0.5, 0.8, dirt)), SKIN, 0, 0, 0];
    });
    return (HANDS[key] = G.done());
  }
  var SKIN = 1;
  // matriz del antebrazo: origen en la muñeca, +Y apuntando del codo a la muñeca (todo en espacio de cámara)
  function aim(w, e) {
    var y = [w[0] - e[0], w[1] - e[1], w[2] - e[2]], l = Math.hypot(y[0], y[1], y[2]) || 1; y = [y[0] / l, y[1] / l, y[2] / l];
    var x = [y[1], -y[0], 0], xl = Math.hypot(x[0], x[1]) || 1; x = [x[0] / xl, x[1] / xl, 0]; var z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
    return [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, w[0], w[1], w[2], 1];
  }
  function at(m, x, y, z) { return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]; }
  /* la guitarra de cerca: tapa pintada a 1024 px (veta, roseta, cuerdas, trastes, calcomanías, rajaduras según el estado), agarrada por el mástil:
     el agarre en el origen, el cuerpo hacia +Z, la tapa hacia −Y (la cámara) */
  var GZ0 = -4.6, GZ1 = 13.9, GX = 3.5;
  function bodyW(v) {   // medio ancho del cuerpo; v 0 (arriba, junto al mástil) → 1 (abajo)
    var e = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, 1 - v / 0.13), 2))) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.72) / 0.28), 2)));
    return Math.max(0.02, (2.30 + 0.85 * ss(0.30, 0.78, v) - 0.62 * Math.exp(-Math.pow((v - 0.36) / 0.13, 2))) * e);
  }
  function guitarTex(wood, st) {
    var c = document.createElement('canvas'), g = c.getContext('2d'), S = 1024, i, j, n = 0; c.width = c.height = S;
    function R() { return hash(77, n++); }
    function col(k, a) { return 'rgba(' + wood.map(function (q) { return Math.round(clamp(q * k, 0, 255)); }).join(',') + ',' + (a === undefined ? 1 : a) + ')'; }
    function X(x) { return (x / GX * 0.5 + 0.5) * S / 2; } function Y(z) { return (1 - (z - GZ0) / (GZ1 - GZ0)) * S; }
    var kx = S / 2 / (2 * GX), ky = S / (GZ1 - GZ0);
    // tapa: abeto con el color de la guitarra
    g.fillStyle = col(1.12); g.fillRect(0, 0, S / 2, S);
    for (i = 0; i < 260; i++) { g.fillStyle = col(0.7 + R() * 0.75, 0.10 + 0.14 * R()); g.fillRect(R() * S / 2, 0, 0.6 + R() * 2.2, S); }
    // fondo, aros y mástil: caoba
    g.fillStyle = col(0.42); g.fillRect(S / 2, 0, S / 2, S);
    for (i = 0; i < 420; i++) { g.fillStyle = R() < 0.6 ? 'rgba(20,9,4,' + (0.08 + 0.15 * R()) + ')' : col(0.75, 0.12); g.fillRect(S / 2 + R() * S / 2, R() * S, 1 + R() * 2, 30 + R() * 170); }
    var bz0 = 5.6, bz1 = 13.6, hz = 8.35;   // cuerpo; centro de la boca
    // quemado del borde (sunburst) y filete
    function outline(k, o) { g.beginPath(); for (j = 0; j <= 80; j++) { var v = j / 80, w = Math.max(0, bodyW(v) * k - o); g[j ? 'lineTo' : 'moveTo'](X(w), Y(lerp(bz0, bz1, v))); } for (j = 80; j >= 0; j--) { v = j / 80; w = Math.max(0, bodyW(v) * k - o); g.lineTo(X(-w), Y(lerp(bz0, bz1, v))); } g.closePath(); }
    for (i = 14; i > 0; i--) { outline(1, 0); g.lineWidth = i * 7; g.strokeStyle = 'rgba(42,16,5,0.075)'; g.stroke(); }
    outline(1, 0.13); g.lineWidth = 6; g.strokeStyle = '#e2d3a8'; g.stroke(); g.lineWidth = 2; outline(1, 0.22); g.strokeStyle = '#20120a'; g.stroke();
    // boca y roseta
    function disc(r, f) { g.beginPath(); g.ellipse(X(0), Y(hz), r * kx, r * ky, 0, 0, TAU); g.fillStyle = f; g.fill(); }
    disc(1.34, '#24150c'); disc(1.28, '#c9b27c'); disc(1.22, '#5a2a16'); disc(1.10, '#d8c48e'); disc(1.05, '#1c0f08'); disc(0.98, '#060302');
    g.fillStyle = 'rgba(120,70,30,0.25)'; g.beginPath(); g.ellipse(X(0.2), Y(hz - 0.35), 0.6 * kx, 0.4 * ky, 0, 0, TAU); g.fill();
    // golpeador y desgaste
    g.fillStyle = 'rgba(28,12,8,0.86)'; g.beginPath(); g.moveTo(X(0.9), Y(hz - 0.2)); g.quadraticCurveTo(X(2.4), Y(hz + 0.3), X(2.15), Y(hz + 2.3)); g.quadraticCurveTo(X(1.1), Y(hz + 2.9), X(0.55), Y(hz + 1.15)); g.closePath(); g.fill();
    for (i = 0; i < 90; i++) { g.strokeStyle = R() < 0.6 ? 'rgba(236,206,150,' + (0.1 + 0.3 * R()) + ')' : 'rgba(30,14,6,' + (0.15 + 0.3 * R()) + ')'; g.lineWidth = 0.6 + R() * 1.6; var x0 = (R() - 0.5) * 5, z0 = lerp(bz0, bz1, 0.2 + 0.75 * R()); g.beginPath(); g.moveTo(X(x0), Y(z0)); g.lineTo(X(x0 + (R() - 0.5) * 1.2), Y(z0 + (R() - 0.5) * 0.9)); g.stroke(); }
    // calcomanía rojiblanca y cinta
    g.save(); g.translate(X(-1.75), Y(11.6)); g.rotate(-0.3); g.fillStyle = '#c62a2a'; g.fillRect(-34, -22, 68, 44); g.fillStyle = '#e9e4d6'; g.fillRect(-11, -22, 22, 44); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; g.strokeRect(-34, -22, 68, 44); g.restore();
    // puente
    g.fillStyle = '#23130b'; g.fillRect(X(-1.15), Y(11.35), 2.3 * kx, 0.42 * ky); g.fillStyle = '#e8dfc4'; g.fillRect(X(-0.72), Y(11.18), 1.44 * kx, 0.07 * ky);
    // diapasón, trastes, cabeza, cuerdas
    g.fillStyle = '#25160e'; g.fillRect(X(-0.62), Y(7.5), 1.24 * kx, (7.5 + 1.6) * ky);
    for (i = 0, j = -1.5; i < 19 && j < 7.4; i++) { g.fillStyle = '#b9b6a8'; g.fillRect(X(-0.60), Y(j), 1.2 * kx, 3.2); if (i === 3 || i === 5 || i === 7 || i === 9 || i === 12) { g.fillStyle = '#e6dcc0'; g.beginPath(); g.arc(X(0), Y(j - 0.22), 5, 0, TAU); g.fill(); } j += 0.72 * Math.pow(0.955, i); }
    g.fillStyle = '#3a2012'; g.fillRect(X(-0.95), Y(-1.65), 1.9 * kx, 3 * ky); g.fillStyle = '#e8dfc4'; g.fillRect(X(-0.62), Y(-1.5), 1.24 * kx, 7);
    for (i = 0; i < 6; i++) { var sx = lerp(-0.48, 0.48, i / 5); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(sx * 0.9) + 3, Y(-1.5)); g.lineTo(X(sx * 1.2) + 3, Y(11.2)); g.stroke(); g.strokeStyle = i < 3 ? '#d6b878' : '#e8e8e4'; g.lineWidth = 2.6 - i * 0.24; g.beginPath(); g.moveTo(X(sx * 0.9), Y(-1.5)); g.lineTo(X(sx * 1.2), Y(11.2)); g.stroke(); }
    // rajaduras: más con cada estado; con cinta de embalaje encima
    for (i = 0; i < st * 4; i++) { var cx = (R() - 0.5) * 4.2, cz = lerp(9.5, 13.2, R()); g.strokeStyle = '#0a0402'; g.lineWidth = 2 + 3 * R(); g.beginPath(); g.moveTo(X(cx), Y(cz)); for (j = 0; j < 6; j++) { cx += (R() - 0.5) * 0.5; cz -= 0.25 + R() * 0.5; g.lineTo(X(cx), Y(cz)); } g.stroke(); }
    if (st) { g.save(); g.translate(X(0.8), Y(12)); g.rotate(0.5); g.fillStyle = 'rgba(186,176,150,0.92)'; g.fillRect(-90, -20, 180, 40); g.fillStyle = 'rgba(0,0,0,0.12)'; for (i = -88; i < 88; i += 9) g.fillRect(i, -20, 2, 40); g.restore(); }
    if (st > 1) { g.fillStyle = '#080403'; g.beginPath(); g.moveTo(X(-2.7), Y(12.6)); g.lineTo(X(-1.5), Y(12.9)); g.lineTo(X(-1.0), Y(12.1)); g.lineTo(X(-1.6), Y(11.9)); g.lineTo(X(-2.1), Y(11.2)); g.closePath(); g.fill(); }
    return c;
  }
  function guitarVM(st) {
    var A = ACH.aspecto, c = A && A.colors ? A.colors() : {}, key = 'guit' + st + (c.guitarra || '');
    if (HANDS[key]) return HANDS[key];
    var H = ACH.humanos3d; if (!H || !H.lib) return null;
    var L = H.lib, G = new L.Geo(), wood = c.guitarra ? hexc(c.guitarra) : [196, 128, 62], W4 = [255, 255, 255], bz0 = 5.6, bz1 = 13.6, D = 0.95, NEAR = 10;
    function attr() { return [W4, NEAR, 0, 0, 0]; }
    function face(sgn) { L.surf(G, 18, 48, function (u, v, o) { var w = bodyW(v), x = (2 * u - 1), e = 1 - Math.pow(Math.abs(x), 14) * 0.10; o.p = [x * w, sgn * (D * e + 0.05 * (1 - x * x)), lerp(bz0, bz1, v)]; o.n = [0.0, sgn, 0]; o.c = [0, 0, lerp(bz0, bz1, v)]; }, attr, true); }
    face(-1); face(1);
    [-1, 1].forEach(function (k) { L.surf(G, 5, 48, function (u, v, o) { o.p = [k * bodyW(v), lerp(-D, D, u) * 0.92, lerp(bz0, bz1, v)]; o.c = [0, 0, lerp(8.5, 10.8, v)]; }, attr, true); });
    // mástil en D, talón y cabeza con clavijas
    function bar(z0, z1, w0, w1, d0, d1, y0, n) { L.surf(G, 20, n, function (u, v, o) { var th = u * TAU, t = clamp((v * (n + 2) - 1) / n, 0, 1), e = v === 0 || v === 1 ? 0.001 : 1, sn = Math.sin(th), w = lerp(w0, w1, t) * e, d = lerp(d0, d1, t) * e, z = lerp(z0, z1, t); o.p = [Math.cos(th) * w, y0 + (sn < 0 ? Math.max(-0.16, sn * d) : sn * d), z]; o.c = [0, y0 + 0.1, lerp(z0 + 0.3, z1 - 0.3, t)]; }, attr); }
    bar(-1.7, 7.5, 0.58, 0.66, 0.52, 0.62, -0.95, 12); bar(4.9, 5.9, 0.6, 0.7, 1.2, 1.7, -0.75, 4); bar(-4.5, -1.6, 0.86, 0.74, 0.22, 0.26, -0.85, 5);
    for (var i = 0; i < 6; i++) (function (i) { var k = i % 2 ? 1 : -1, z = -4.0 + Math.floor(i / 2) * 0.85; L.ellipsoid(G, 8, 6, [k * 1.25, -0.7, z], [0.32, 0.12, 0.2], function () { return [[215, 212, 200], 5, 0, 0, 0]; }); })(i);
    var m = G.done(), v = m.v; m.tex = guitarTex(wood, st); m.lin = true;
    for (i = 0; i < m.n; i++) { var o = i * 13, fr = v[o + 4] < -0.45, u = (v[o] / GX * 0.5 + 0.5) * 0.5, w = 1 - (v[o + 2] - GZ0) / (GZ1 - GZ0); v[o + 6] = fr ? u : 0.52 + 0.46 * ((v[o + 1] * 0.31 + v[o] * 0.11 + 8) % 1); v[o + 7] = w; }
    return (HANDS[key] = m);
  }
  function toolMesh(kind) {   // linterna o encendedor, a lo largo de Z (la luz sale por +Z)
    if (HANDS[kind]) return HANDS[kind];
    var H = ACH.humanos3d; if (!H || !H.lib) return null;
    var L = H.lib, G = new L.Geo();
    function cyl(z0, z1, r0, r1, col, m) { L.surf(G, 18, 6, function (u, v, o) { var t = clamp((v - 1 / 6) * 1.5, 0, 1), e = v < 0.01 || v > 0.99 ? 0.001 : 1, th = u * TAU, r = lerp(r0, r1, t) * e; o.p = [Math.cos(th) * r, Math.sin(th) * r, lerp(z0, z1, t)]; o.c = [0, 0, lerp(z0, z1, 0.5)]; }, function (u, v, p) { return [typeof col === 'function' ? col(p) : col, m, 0, 0, 0]; }); }
    if (kind === 'linterna') {
      cyl(-3.4, 2.4, 0.62, 0.62, function (p) { return Math.sin(p[2] * 9) > 0.4 ? [30, 32, 36] : [48, 50, 54]; }, 5); cyl(2.3, 3.7, 0.66, 1.05, [150, 34, 34], 4); cyl(3.6, 4.0, 1.07, 1.07, [40, 42, 46], 5); cyl(3.95, 4.03, 0.9, 0.9, [255, 250, 225], -10);
    } else {
      cyl(-1.6, 1.3, 0.5, 0.5, [196, 58, 34], 4); cyl(1.2, 1.9, 0.52, 0.5, [170, 172, 176], 5);
      L.ellipsoid(G, 10, 10, [0, 0, 3.0], [0.34, 0.34, 1.15], function (u, v) { return [v < 0.35 ? [120, 150, 255] : [255, 206, 110], -10, 0, 0, 0]; });
    }
    return (HANDS[kind] = G.done());
  }
  // matriz (cámara: x derecha, y adelante, z arriba) → mundo
  function camM(X, m) {
    var C = X.C, E = C.eye, o = new Float32Array(16), R = C.r, F = C.f, U = C.u;
    for (var c = 0; c < 4; c++) { var a = m[c * 4], b = m[c * 4 + 1], d = m[c * 4 + 2]; o[c * 4] = R[0] * a + F[0] * b + U[0] * d; o[c * 4 + 1] = R[1] * a + F[1] * b + U[1] * d; o[c * 4 + 2] = R[2] * a + F[2] * b + U[2] * d; o[c * 4 + 3] = c === 3 ? 1 : 0; }
    o[12] += E[0]; o[13] += E[1]; o[14] += E[2]; return o;
  }
  function mul(a, b) { var o = new Float32Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
  function T3(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; }
  function RX(a) { var c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }
  function RY(a) { var c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }
  function RZ(a) { var c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  function chain() { var m = arguments[0]; for (var i = 1; i < arguments.length; i++) m = mul(m, arguments[i]); return m; }
  /* las poses vienen de esgrima.js (posición de la mano, hacia dónde apunta la caja y hacia dónde mira la tapa). Aquí se arma el resto:
     el codo sale solo del hombro (dos huesos) y la muñeca gira para seguir al antebrazo, como en un brazo de verdad */
  function v3n(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function v3x(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function v3o(a, z) { var d = a[0] * z[0] + a[1] * z[1] + a[2] * z[2]; return [a[0] - z[0] * d, a[1] - z[1] * d, a[2] - z[2] * d]; }   // a sin su parte a lo largo de z
  function basis(P, D, N) { var z = v3n(D), y = v3n(v3o([-N[0], -N[1], -N[2]], z)), x = v3x(y, z); return [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, P[0], P[1], P[2], 1]; }
  function elbowOf(P, side) {
    var S = [side * 7.5, -3.5, -9.5], d = [P[0] - S[0], P[1] - S[1], P[2] - S[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, L = 12.5, u = [d[0] / l, d[1] / l, d[2] / l];
    var h = Math.sqrt(Math.max(0, L * L - Math.min(l, 2 * L) * Math.min(l, 2 * L) / 4)), q = v3n(v3o([side * 0.75, -0.2, -1], u)), m = Math.min(l, 2 * L) / 2;
    return [S[0] + u[0] * m + q[0] * h, S[1] + u[1] * m + q[1] * h, S[2] + u[2] * m + q[2] * h];
  }
  // la mano cerrada sobre un eje D: la muñeca (en la malla: side·(gr + 0,62), −1,75) cae del lado del codo
  function gripM(P, D, E, side, gr) {
    var z = v3n(D), e = v3n([E[0] - P[0], E[1] - P[1], E[2] - P[2]]), p = v3o(e, z), b = v3o([side * 0.35, -1, -0.45], z), x, y;
    p = v3n([p[0] + b[0] * 0.30, p[1] + b[1] * 0.30, p[2] + b[2] * 0.30]); var q = v3x(z, p), wx = side * (gr + 0.62), wy = -1.75, l = Math.hypot(wx, wy); wx /= l; wy /= l;
    x = [p[0] * wx - q[0] * wy, p[1] * wx - q[1] * wy, p[2] * wx - q[2] * wy]; y = [p[0] * wy + q[0] * wx, p[1] * wy + q[1] * wx, p[2] * wy + q[2] * wx];
    return [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, P[0], P[1], P[2], 1];
  }
  function hold(X, out, P, D, side) { var E = elbowOf(P, side); fist(X, out, gripM(P, D, E, side, 0.50), side, 0.50, E); }
  function SC(k) { return [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1]; }
  function fist(X, out, m, side, gr, elbow) {
    var h = handMesh(side, gr), a = armMesh(side), w = at(m, side * (gr + 0.62), -1.75, -0.35);
    if (h) out.push({ mesh: h, mats: camM(X, m) }); if (a) out.push({ mesh: a, mats: camM(X, aim(w, elbow)) });
  }
  var GR = 2.9;   // dónde agarra la derecha, a lo largo de la guitarra (0 = la cejuela, 5,6 = la caja)
  var HV = { sx: 0, sy: 0, run: 0, light: 0, lowT: 0, blk: 0 };
  function handsFor(X, G, cam, dt) {   // → [{mesh, mats}] en el mundo
    var p = G.player, A = ACH.armas, M = ACH.modelos3d, out = [], w = null, now = cam.now;
    if (!p || p.hp <= 0 || !M || cam.cine || (ACH.terror && ACH.terror.S.hide) || (ACH.coche && (ACH.coche.on() || ACH.coche.swimming()))) return out;
    try { w = A && A.weapon ? A.weapon(p) : null; } catch (e) { w = null; }
    var ES = ACH.esgrima, EH = ES.hands(), t = p.atkT >= 0 || EH.swing ? 1 : -1, kk = 1 - Math.exp(-dt * 9);
    HV.sx += (clamp(-cam.dyaw * 26, -2.4, 2.4) - HV.sx) * kk; HV.sy += (clamp(cam.dpitch * 22, -1.8, 1.8) - HV.sy) * kk;   // las manos llegan un poco tarde a la mirada
    HV.run += ((p.running && t < 0 ? 1 : 0) - HV.run) * (1 - Math.exp(-dt * 7));
    var bx = Math.sin(cam.bob) * (0.22 + 0.55 * HV.run) * cam.mv, bz = -Math.abs(Math.cos(cam.bob)) * (0.22 + 0.5 * HV.run) * cam.mv + Math.sin(now * 1.5) * 0.09, kick = cam.kick;
    var held = p.held && A && A.defs ? A.defs[p.held.id] : null, guit = !held && (!w || w.kind !== 'punch') ? M.guitarFor(p) : null, lz = cam.lamp;
    var blk = p.blk > 0 ? p.blk * p.blk : 0, off = [HV.sx + bx + kick * 0.3 + Math.sin(now * 70) * blk * 0.5, -HV.run * 1.2 - kick * 0.9 - blk * 2.4, HV.sy + bz - HV.run * 1.5 - cam.land * 1.6 - blk * 0.5];
    function place(q) {   // pose de esgrima.js + lo que mueve el cuerpo (pasos, mirada, carrera, golpe recibido)
      var D = q.D; if (HV.run > 0.01) D = v3n([D[0] - HV.run * 0.45, D[1] - HV.run * 0.10, D[2] - HV.run * 0.10]);
      return { P: [q.P[0] + off[0], q.P[1] + off[1], q.P[2] + off[2]], D: D, N: q.N, l: q.l };
    }
    function guitM(q) { return camM(X, chain(basis(q.P, q.D, q.N), SC(0.80), T3(0, 0.95, -GR))); }
    var AR = ACH.arsenal, arma = held && held.balas && AR && !EH.swing && !(EH.guard > 0.05);
    if (arma && AR.lente()) return out;   // por la mira del rifle no se ven las manos
    if (arma) {   // arma de fuego (arsenal.js): la derecha en el mango, la izquierda en el guardamano o abrazando
      var gq = place(EH.q), gm = AR.mesh(p.held.id), fm = AR.flashM(), iz = AR.izq(gq), gb = basis(gq.P, gq.D, gq.N); hold(X, out, gq.P, AR.mango(gq), 1); if (!lz) hold(X, out, iz[0], iz[1], -1);
      if (gm) out.push({ mesh: gm, mats: camM(X, gb) }); if (fm) out.push({ mesh: AR.flashMesh(), mats: camM(X, mul(gb, fm)) });
    } else if (guit || (held && held.mode !== 'push' && held.mode !== 'carry')) {
      var q = place(EH.q), two = guit && !lz ? q.l : 0;
      hold(X, out, q.P, q.D, 1);
      if (guit) {
        var gs = 0; try { gs = A.guitarState ? A.guitarState() : 0; } catch (e) { gs = 0; } var gmsh = guitarVM(clamp(gs, 0, 2)) || guit;
        out.push({ mesh: gmsh, mats: guitM(q) }); EH.ghosts.forEach(function (g) { out.push({ mesh: gmsh, mats: guitM(place(g.q)), a: g.a }); });
      } else { var hm = M.heldMesh(held.spr || p.held.id); if (hm) { var hg = M.heldGrip(hm); out.push({ mesh: hm, mats: camM(X, chain(basis(q.P, q.D, q.N), hg)) }); EH.ghosts.forEach(function (g) { var gq = place(g.q); out.push({ mesh: hm, mats: camM(X, chain(basis(gq.P, gq.D, gq.N), hg)), a: g.a }); }); } }
      if (!lz) {   // la izquierda agarra más abajo, junto al clavijero; en la estocada se suelta y va atrás, como en la esgrima
        var LP = [q.P[0] - q.D[0] * 3.05, q.P[1] - q.D[1] * 3.05, q.P[2] - q.D[2] * 3.05], LO = [-9.5 + off[0], 8.5, -12.5];
        if (two < 0.98) LP = [lerp(LO[0], LP[0], two), lerp(LO[1], LP[1], two), lerp(LO[2], LP[2], two)];
        if (two > 0.02) hold(X, out, LP, q.D, -1);
      }
    } else if (!held && EH.fists) {   // a puño limpio
      var fr = EH.fists[0], fl = EH.fists[1];
      hold(X, out, [fr[0] + off[0], fr[1] + off[1], fr[2] + off[2]], [-0.55, 0.12, 0.82], 1); if (!lz) hold(X, out, [fl[0] + off[0], fl[1] + off[1], fl[2] + off[2]], [0.55, 0.12, 0.82], -1);
    }
    // izquierda: la linterna prendida o, si no hay, el encendedor cuando oscurece
    var up = lz && !p.running && t < 0 ? 1 : (lz ? 0.45 : 0); HV.light += (up - HV.light) * (1 - Math.exp(-dt * 6));
    if (HV.light > 0.02) {
      var cone = lz !== 'encendedor', fl = 1 - HV.light, jig = cone ? 0 : Math.sin(now * 17) * 0.02;
      var lm = chain(T3(-7.0 + HV.sx * 0.8 - bx * 0.7, 13 - fl * 2, -5.4 - fl * 7 + HV.sy + bz), RZ(-0.18 + jig), RX(cone ? -1.42 : -0.10), RY(cone ? 0 : 0.18)), tm = toolMesh(cone ? 'linterna' : 'encendedor');
      fist(X, out, lm, -1, 0.50, [-11.5, -1.5, -13.5]);
      if (tm) out.push({ mesh: tm, mats: camM(X, chain(lm, T3(0, 0, cone ? 0.4 : 0.9))) });
    }
    // Titina en el hombro izquierdo
    if (p.bird && G.titina && G.titina.state === 'hombro' && M.titinaVM && HV.light < 0.3) {
      var tl = Math.floor(now / 2.3) % 4 === 3 ? -0.9 : 0.35, te = camM(X, chain(T3(-9.4 + HV.sx * 0.3 - bx * 0.4, 9.6, -7.4 + HV.sy * 0.4 + bz * 1.4 - HV.run), RZ(Math.PI / 2 + tl), [0.72, 0, 0, 0, 0, 0.72, 0, 0, 0, 0, 0.72, 0, 0, 0, 0, 1]));
      var tv = M.titinaVM(te, Math.sin(now * 3) > 0.97 ? 0.5 : 0); if (tv) out.push(tv);
    }
    return out;
  }

  /* =====================================================================================================
   *  EL CUADRO
   * ===================================================================================================== */
  /* Escalones de calidad (AGRESTE.md «Calidad»), de más a menos. scale: resolución (> 1 = supermuestreo); sh: sombras (2 = 4096², 1 = 2048²,
     0.5 = 1024², 0 = sin); ao: oclusión y luz que rebota; veg: hasta dónde hay pasto; dense: capa de pasto fino; hd: dibujo «HD» (hdTex); de optica.js: taa (antialias temporal), vol (luz en el aire), ssr (reflejos en pantalla) */
  var TIERS = COARSE ? [
    { scale: 1.00, sh: 1, ao: 1, veg: 1.00, dense: 0, hd: 1, taa: 1, vol: 1, ssr: 0 },
    { scale: 0.85, sh: 1, ao: 0, veg: 0.90, dense: 0, hd: 1, taa: 1, vol: 1, ssr: 0 },
    { scale: 0.72, sh: 0.5, ao: 0, veg: 0.75, dense: 0, hd: 1, taa: 1, vol: 0, ssr: 0 },   // aquí empieza un celular
    { scale: 0.62, sh: 0.5, ao: 0, veg: 0.65, dense: 0, hd: 1, taa: 1, vol: 0, ssr: 0 },
    { scale: 0.52, sh: 0.5, ao: 0, veg: 0.50, dense: 0, hd: 1 },
    { scale: 0.45, sh: 0, ao: 0, veg: 0.40, dense: 0, hd: 0 },
    { scale: 0.36, sh: 0, ao: 0, veg: 0.30, dense: 0, hd: 0 }
  ] : [
    { scale: 1.50, sh: 2, ao: 1, veg: 1.35, dense: 1, hd: 1, taa: 1, vol: 1, ssr: 1 },
    { scale: 1.25, sh: 2, ao: 1, veg: 1.20, dense: 1, hd: 1, taa: 1, vol: 1, ssr: 1 },
    { scale: 1.00, sh: 1, ao: 1, veg: 1.00, dense: 1, hd: 1, taa: 1, vol: 1, ssr: 1 },     // aquí empieza una computadora
    { scale: 0.85, sh: 1, ao: 1, veg: 1.00, dense: 0, hd: 1, taa: 1, vol: 1, ssr: 1 },
    { scale: 0.72, sh: 1, ao: 1, veg: 1.00, dense: 0, hd: 1, taa: 1, vol: 1, ssr: 0 },
    { scale: 0.72, sh: 0.5, ao: 0, veg: 0.80, dense: 0, hd: 1, taa: 1, vol: 0, ssr: 0 },
    { scale: 0.60, sh: 0.5, ao: 0, veg: 0.70, dense: 0, hd: 1, taa: 1, vol: 0, ssr: 0 },
    { scale: 0.50, sh: 0.5, ao: 0, veg: 0.55, dense: 0, hd: 0 },
    { scale: 0.42, sh: 0, ao: 0, veg: 0.40, dense: 0, hd: 0 }
  ];
  var SLOW0 = 18.4;   // ms por cuadro: más que esto y ya no son 60 por segundo → baja un escalón
  var LV0 = 2, LAST = TIERS.length - 1;
  var Q8 = { scale: 1, veg: 1, sh: 1, ao: 1, dense: 0, hd: 1, avg: 16, n: 0, acc: 0, lv: LV0, ceil: 0, tries: 0, slow: SLOW0, good: 0, stall: 0, trial: false, log: [] };   // calidad automática
  function tier(l) { var t = TIERS[l]; Q8.lv = l; Q8.scale = t.scale; Q8.sh = t.sh; Q8.ao = t.ao; Q8.veg = t.veg; Q8.dense = t.dense; Q8.hd = t.hd; Q8.taa = t.taa || 0; Q8.vol = t.vol || 0; Q8.ssr = t.ssr || 0; Q8.n = 0; Q8.acc = 0; Q8.good = 0; }
  tier(LV0);
  var FL = { p: [0, 0, 0], k: 0, d: [1, 0, 0], c: [1, 1, 1], cone: 1 };
  function use(X, pr) {   // programa + los uniformes de luz comunes
    var gl = X.gl, U = pr.U; gl.useProgram(pr.p); X.setShared(pr);
    if (U.u_amb) gl.uniform3f(U.u_amb, 0, 0, 0);
    function v3(n, a) { if (U[n]) gl.uniform3f(U[n], a[0], a[1], a[2]); }
    v3('u_eye', X.C.eye); v3('u_sunD', ENV.dir); v3('u_sunC', ENV.sun); v3('u_skyA', ENV.sky); v3('u_gndA', ENV.gnd); v3('u_fogC', ENV.fog); v3('u_sfog', ENV.sfog); v3('u_fd', FL.d); v3('u_sunW', ENV.dir); v3('u_zen', ENV.zen);
    if (U.u_in) { gl.uniform4fv(U.u_in, INR); gl.uniform1fv(U.u_inZ, INZ); gl.uniform1f(U.u_inK, INM && !X._orb ? inMood() : 0); }
    if (INM && !X._orb && inK >= 0.01) { if (U.u_L) gl.uniform4fv(U.u_L, LU2); if (U.u_LC) gl.uniform3fv(U.u_LC, LC2); if (U.u_LZ) gl.uniform1fv(U.u_LZ, LZ2); }
    if (U.u_frj) gl.uniform1f(U.u_frj, Q8.taa ? (ACH.optica.frame() % 64) * 0.618 % 1 : 0);
    if (U.u_sfk) gl.uniform1f(U.u_sfk, Q8.vol ? 0.55 : 1);   // con luz en el aire, el sol de la niebla lo pone ella
    if (U.u_ssr) gl.uniform1f(U.u_ssr, Q8.ssr);
    if (U.u_ux) gl.uniform1f(U.u_ux, lerp(1.25, 0.16, ENV.nt));   // lo que va sin luz (palabras, estelas): el brillo que el ojo espera a esa hora
    if (U.u_mA) { gl.uniform1i(U.u_mA, 1); gl.uniform1i(U.u_mC, 2); gl.uniform1i(U.u_mD, 3); }
    if (U.u_mB) { gl.uniform1i(U.u_mB, 4); gl.uniform1i(U.u_mP, 7); }   // ladrillo, tarrajeo (5 = mapa de sombras; 6 = el de WebGL 2)
    if (U.u_mM) gl.uniform1i(U.u_mM, 8);   // metal
    if (U.u_fogP) gl.uniform4f(U.u_fogP, P.fogD * (1 + 0.5 * ENV.nt) * TE().fog, P.fogH, 0, P.fogMax);
    if (U.u_fl) gl.uniform4f(U.u_fl, FL.p[0], FL.p[1], FL.p[2], FL.k);
    if (U.u_flC) gl.uniform4f(U.u_flC, FL.c[0], FL.c[1], FL.c[2], FL.cone);
    if (U.u_smP) gl.uniform4f(U.u_smP, SMAP ? 1 / SMAP.n : 0, SMAP && SMAP.ok && Q8.sh ? 1 : 0, SMAP ? 2200 * P.shadowSoft * SMAP.n / (2 * SMAP.R) : 1, SMAP ? Math.min(14, 5.5 * SMAP.n / (2 * SMAP.R)) : 1);
    if (U.u_rel) gl.uniform1f(U.u_rel, P.relief);
    if (U.u_leaf) gl.uniform1f(U.u_leaf, 1);
    if (U.u_smM && SMAP) gl.uniformMatrix4fv(U.u_smM, false, SMAP.m);
    if (U.u_sm2) gl.uniform1i(U.u_sm2, 9);
    if (U.u_smP2) gl.uniform4f(U.u_smP2, SMAP2 ? 1 / SMAP2.n : 0, farOn ? 1 : 0, 0, 0);
    if (U.u_smM2 && SMAP2) gl.uniformMatrix4fv(U.u_smM2, false, SMAP2.m);
    if (U.u_water) gl.uniform1f(U.u_water, P.water ? 1 : 0);
    if (U.u_wm) gl.uniform1i(U.u_wm, 10);
    if (U.u_wmS) gl.uniform2f(U.u_wmS, WM.tex ? WM.s[0] : 0, WM.tex ? WM.s[1] : 0);
    if (U.u_sm) gl.uniform1i(U.u_sm, 5);
    if (U.u_smC) gl.uniform1i(U.u_smC, 6);   // WebGL 2: el mismo mapa, con comparación (shadowMap)
    if (U.u_tex) gl.uniform1i(U.u_tex, 0);
    if (U.u_time) gl.uniform1f(U.u_time, ENV.t % 1000);
    if (U.u_wet) gl.uniform1f(U.u_wet, P.wet);
    if (U.u_sunK) gl.uniform1f(U.u_sunK, 0.5);
    return U;
  }
  // ¿qué tan grande es? (para descartar lo que no se ve) una vez por malla
  function radio(m) {
    var q = m.mesh, r = q._rad; if (r === undefined) r = q._rad = q.max && q.min ? Math.hypot(Math.max(Math.abs(q.min[0]), Math.abs(q.max[0])), Math.max(Math.abs(q.min[1]), Math.abs(q.max[1]))) : 0;
    return Math.max(40, (m.h || 30) * 1.4, r * 1.25);
  }
  // los dos costados de la mirada: [nx, ny, nz, d] con la normal hacia adentro
  function costados(m) { return [1, -1].map(function (s) { var a = m[3] + s * m[0], b = m[7] + s * m[4], c = m[11] + s * m[8], d = m[15] + s * m[12], l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l, d / l]; }); }
  // caja: en el mapa de sombras, [x, y, medio ancho] de lo que entra en él
  function modelsPass(X, L, U, shadow, caja) {
    var gl = X.gl, i, k, CO = shadow ? null : costados(X.C.mvp);
    for (i = 0; i < L.length; i++) {
      var m = L[i]; if (m.alpha !== undefined && m.alpha < 0.05) continue;
      if (shadow) { if (m.shadow === false) continue; if (caja && Math.hypot(m.x - caja[0], m.y - caja[1]) > caja[2] + radio(m)) continue; }
      else {
        if (m.hide) continue;
        var dx = m.x - X.C.eye[0], dy = m.y - X.C.eye[1], r = radio(m);
        if (!L.orbit && dx * X.C.f[0] + dy * X.C.f[1] < -r) continue;   // detrás
        var zc = X.C.eye[2] * 0.5; if (!L.orbit && (CO[0][0] * m.x + CO[0][1] * m.y + CO[0][2] * zc + CO[0][3] < -r || CO[1][0] * m.x + CO[1][1] * m.y + CO[1][2] * zc + CO[1][3] < -r)) continue;   // a un costado
        if (m.alpha < 0.995) { gl.colorMask(true, true, true, false); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
        gl.uniform1f(U.u_alpha, Math.min(1, m.alpha)); gl.uniform1f(U.u_flash, m.flash || 0); gl.uniform1f(U.u_zom, m.zom ? 1 : 0); if (U.u_wnd) gl.uniform1f(U.u_wnd, m.wnd || 0); if (m.tint) gl.uniform4f(U.u_tint, m.tint[0], m.tint[1], m.tint[2], m.tint[3]); else gl.uniform4f(U.u_tint, 1, 1, 1, 0);
      }
      if (U.u_gz) gl.uniform1f(U.u_gz, m.gz || 0);
      var mh = m.mesh; if (mh.lods) mh = ACH.gente3d.lod(mh, shadow ? (L.orbit || mh.flora ? 1e4 : 300) : (L.orbit ? 300 : Math.sqrt(dx * dx + dy * dy) * (mh.flora ? 1.6 : 1)));
      X.drawMM(mh, m.mats); for (k = 0; k < (m.atts || []).length; k++) { var a = m.atts[k]; if (a && a.mesh) X.drawMM(a.mesh, a.mats || a.m); }
      if (!shadow && m.alpha < 0.995) { gl.disable(gl.BLEND); gl.colorMask(true, true, true, true); }
    }
  }
  function drawRaw(X, m, tex, cut) {   // malla del mundo en el mapa de sombras
    if (!m || !m.n) return; var gl = X.gl; gl.uniform1f(Q.sw.U.u_cut, cut || 0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.bindBuffer(gl.ARRAY_BUFFER, m.buf); gl.disableVertexAttribArray(2); gl.disableVertexAttribArray(3); gl.disableVertexAttribArray(4);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 32, 12); gl.drawArrays(gl.TRIANGLES, 0, m.n); X.stats.draws++;
  }
  function shadowPass(X, cam, L) {
    var gl = X.gl, S = shadowMap(X, Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), Q8.sh > 1 ? P.shadow * 2 : Q8.sh >= 1 ? P.shadow : 1024)); if (!S.ok) return;
    var d = ENV.dir, R = cam.orbit ? cam.reach * 0.85 : P.shadowR, f = [-d[0], -d[1], -d[2]], rl = Math.hypot(d[0], d[1]) || 1, r = [f[1] / rl * -1, f[0] / rl, 0], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    var c = cam.orbit ? [cam.at[0] + Math.cos(cam.yaw) * R * 0.2, cam.at[1] + Math.sin(cam.yaw) * R * 0.2, cam.at[2]] : [cam.eye[0] + Math.cos(cam.yaw) * R * 0.62, cam.eye[1] + Math.sin(cam.yaw) * R * 0.62, X.C.eye[2] * 0.5], tx = 2 * R / S.n;
    function dt3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    S.R = R; var cr = Math.round(dt3(c, r) / tx) * tx, cu = Math.round(dt3(c, u) / tx) * tx, cf = dt3(c, f), D = 1100, m = S.m;   // pegado a los texeles: la sombra no tiembla al caminar
    [[r, R, cr], [u, R, cu], [f, D, cf]].forEach(function (q, k) { m[k] = q[0][0] / q[1]; m[4 + k] = q[0][1] / q[1]; m[8 + k] = q[0][2] / q[1]; m[12 + k] = -q[2] / q[1]; }); m[3] = m[7] = m[11] = 0; m[15] = 1;
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, null); if (S.smp) { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, null); } gl.activeTexture(gl.TEXTURE0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.f); gl.viewport(0, 0, S.n, S.n); gl.colorMask(false, false, false, false); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3);
    gl.useProgram(Q.sw.p); gl.uniformMatrix4fv(Q.sw.U.u_mvp, false, m); gl.uniform1i(Q.sw.U.u_tex, 0);
    drawRaw(X, X.meshS, X.sTex); drawRaw(X, X.meshG, X.gTex); drawRaw(X, X.meshX, X.sTex, 0.5); if (!X.casaIn) drawRaw(X, X.meshI, X.sTex); if (INM && !cam.orbit) drawRaw(X, { n: INM.n, buf: indoorsBuf(X) }, X.sTex);
    var pm = X.swap(Q.W, Q.C, Q.sm); gl.useProgram(Q.sm.p); gl.uniformMatrix4fv(Q.sm.U.u_mvp, false, m); gl.uniform1i(Q.sm.U.u_tex, 0); if (Q.sm.U.u_shadow) gl.uniform1f(Q.sm.U.u_shadow, 0);
    modelsPass(X, L.models, Q.sm.U, true, [c[0], c[1], R * 1.5 + 60]); X.swap(pm[0], pm[1], pm[2]);
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true);
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, S.t);
    if (S.smp) { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, S.t); gl.bindSampler(6, S.smp); }
    gl.activeTexture(gl.TEXTURE0);
  }
  // v0.21: sombra lejana. Un segundo mapa de 2048², P.shadowFar px de medio ancho, adelante de la mirada: los edificios, árboles y autos
  // de lejos también dan sombra (la gente no: de lejos no se nota y cuesta). Solo primera persona y escalones con sombras 4096² (sh >= 2).
  var SMAP2 = null, farOn = false;
  function farMap(X, n) {
    var gl = X.gl; if (SMAP2 && SMAP2.n === n) return SMAP2;
    if (SMAP2) { gl.deleteTexture(SMAP2.t); gl.deleteTexture(SMAP2.c); gl.deleteFramebuffer(SMAP2.f); }
    var c = X.ppTex(n, n, gl.NEAREST), f = X.ppFbo(c), t = depthTex(X, n, n, false);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
    var ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    SMAP2 = { n: n, t: t, c: c, f: f, ok: ok, m: new Float32Array(16), R: P.shadowFar };
    return SMAP2;
  }
  function farPass(X, cam, L) {
    if (!unitsOk(X)) return; var gl = X.gl, S = farMap(X, Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), 2048)); if (!S.ok) return;
    // los edificios no se mueven: se vuelve a dibujar solo si uno caminó, giró o el sol cambió (o cada 20 cuadros, por los carros)
    var at = S.at; S.age = (S.age || 0) + 1;
    if (at && S.age < 20 && at.ms === X.meshS && at.casa === X.casaIn && Math.hypot(cam.eye[0] - at.x, cam.eye[1] - at.y) < 40 && Math.abs(Math.atan2(Math.sin(cam.yaw - at.yaw), Math.cos(cam.yaw - at.yaw))) < 0.16 && Math.abs(ENV.dir[0] - at.d[0]) + Math.abs(ENV.dir[1] - at.d[1]) + Math.abs(ENV.dir[2] - at.d[2]) < 0.004) {
      gl.activeTexture(gl.TEXTURE0 + 9); gl.bindTexture(gl.TEXTURE_2D, S.t); gl.activeTexture(gl.TEXTURE0); farOn = true; return;
    }
    S.age = 0; S.at = { x: cam.eye[0], y: cam.eye[1], yaw: cam.yaw, d: [ENV.dir[0], ENV.dir[1], ENV.dir[2]], ms: X.meshS, casa: X.casaIn };
    var d = ENV.dir, R = P.shadowFar, f = [-d[0], -d[1], -d[2]], rl = Math.hypot(d[0], d[1]) || 1, r = [f[1] / rl * -1, f[0] / rl, 0], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    var c = [cam.eye[0] + Math.cos(cam.yaw) * R * 0.6, cam.eye[1] + Math.sin(cam.yaw) * R * 0.6, 0], tx = 2 * R / S.n;
    function dt3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    S.R = R; var cr = Math.round(dt3(c, r) / tx) * tx, cu = Math.round(dt3(c, u) / tx) * tx, cf = dt3(c, f), D = 2600, m = S.m;
    [[r, R, cr], [u, R, cu], [f, D, cf]].forEach(function (q, k) { m[k] = q[0][0] / q[1]; m[4 + k] = q[0][1] / q[1]; m[8 + k] = q[0][2] / q[1]; m[12 + k] = -q[2] / q[1]; }); m[3] = m[7] = m[11] = 0; m[15] = 1;
    gl.activeTexture(gl.TEXTURE0 + 9); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.f); gl.viewport(0, 0, S.n, S.n); gl.colorMask(false, false, false, false); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2.2, 4);
    gl.useProgram(Q.sw.p); gl.uniformMatrix4fv(Q.sw.U.u_mvp, false, m); gl.uniform1i(Q.sw.U.u_tex, 0);
    drawRaw(X, X.meshS, X.sTex); drawRaw(X, X.meshG, X.gTex); drawRaw(X, X.meshX, X.sTex, 0.5); if (!X.casaIn) drawRaw(X, X.meshI, X.sTex); if (INM && !cam.orbit) drawRaw(X, { n: INM.n, buf: indoorsBuf(X) }, X.sTex);
    var big = L.models.filter(function (q) { return (q.h || 30) > 48; });
    if (big.length) { var pm = X.swap(Q.W, Q.C, Q.sm); gl.useProgram(Q.sm.p); gl.uniformMatrix4fv(Q.sm.U.u_mvp, false, m); gl.uniform1i(Q.sm.U.u_tex, 0); if (Q.sm.U.u_shadow) gl.uniform1f(Q.sm.U.u_shadow, 0); modelsPass(X, big, Q.sm.U, true); X.swap(pm[0], pm[1], pm[2]); }
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true);
    gl.activeTexture(gl.TEXTURE0 + 9); gl.bindTexture(gl.TEXTURE_2D, S.t); gl.activeTexture(gl.TEXTURE0);
    farOn = true;
  }

  // WebGL 2: cuánto tarda la tarjeta en el cuadro (gl2.js timer; null si el aparato no lo dice). pace() lo mira antes de bajar la calidad
  var GPU = null, gpuGL = null;
  function draw(X, G, cam, L) {
    if (gpuGL !== X.gl) { gpuGL = X.gl; GPU = ACH.gl2 ? ACH.gl2.timer(X.gl) : null; }
    if (GPU) GPU.begin();
    try { drawFrame(X, G, cam, L); } finally { if (GPU) GPU.end(); }
  }
  function drawFrame(X, G, cam, L) {
    var gl = X.gl, C = X.C, nt = ACH.render.iso.nightT(), now = L.now, i;
    build(X); var MT = ACH.optica.mats(X, COARSE), MV = new Float32Array(C.mvp); envFor(cam.ntForce !== undefined ? cam.ntForce : nt, now); targets(X, X.cv.width, X.cv.height);
    if (STAT.frames % 90 === 1 && ACH.modelos3d && ACH.modelos3d.prewarm) ACH.modelos3d.prewarm(G);
    if (cam.tp > 0.3 && !cam.orbit && G.player) {   // letreros, postes y troncos entre la cámara y él: no se dibujan (su sombra sí)
      var ex3 = C.eye[0], ey3 = C.eye[1], vx3 = G.player.x - ex3, vy3 = G.player.y - ey3, l3 = Math.hypot(vx3, vy3) || 1; vx3 /= l3; vy3 /= l3; var al3 = !!(ACH.coche && ACH.coche.on());   // al volante la cámara va alta, a la altura de las copas: el árbol que se le viene encima tampoco
      for (i = 0; i < L.models.length; i++) { var o3 = L.models[i]; if (o3.player || o3.zom || o3.kind === 'veh') continue; var px3 = o3.x - ex3, py3 = o3.y - ey3, a3 = px3 * vx3 + py3 * vy3; if (al3 && o3.kind === 'tree' && a3 > -30 && a3 < 56 && Math.abs(px3 * vy3 - py3 * vx3) < 36) { o3.hide = true; continue; } if (a3 < -6 || a3 > l3 - 9) continue; if (Math.abs(px3 * vy3 - py3 * vx3) < (o3.kind === 'tree' ? 7 : Math.min(20, Math.max(6, radio(o3) * 0.4)))) o3.hide = true; }
    }
    L.models.orbit = !!cam.orbit; X._orb = !!cam.orbit; lampsIn(X, cam); indoorsIn(X, cam, now); handLamp(G, cam);
    waterTex(X); gl.activeTexture(gl.TEXTURE0 + 10); gl.bindTexture(gl.TEXTURE_2D, WM.tex); gl.activeTexture(gl.TEXTURE0);
    gl.disable(gl.STENCIL_TEST); gl.disable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL);
    if (Q8.sh > 0) shadowPass(X, cam, L);
    farOn = false; if (Q8.sh > 1 && P.shadowFar > 0 && !cam.orbit) farPass(X, cam, L);
    var old = X.swap(Q.W, Q.C, Q.M);
    ACH.optica.jitter(C.mvp, PP.w, PP.h, Q8.taa);
    try {
      for (i = 0; i < 6; i++) { if (i < 5 || mtlOk(X)) { gl.activeTexture(gl.TEXTURE0 + [1, 2, 3, 4, 7, 8][i]); gl.bindTexture(gl.TEXTURE_2D, MT.t[i]); } } gl.activeTexture(gl.TEXTURE0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, PP.fbo); gl.viewport(0, 0, PP.w, PP.h); gl.clearColor(0, 0, 0, 1); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // cielo: después de los edificios y solo donde no hay nada (profundidad 1): con la calle llena es un tercio de la pantalla
      var U; function cielo() { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthRange(1, 1); gl.depthMask(false); gl.disable(gl.BLEND); U = use(X, Q.sky);
      gl.uniform3f(U.u_f, C.f[0], C.f[1], C.f[2]); gl.uniform3f(U.u_r, C.r[0], C.r[1], C.r[2]); gl.uniform3f(U.u_u, C.u[0], C.u[1], C.u[2]); gl.uniform2f(U.u_tan, C.th * C.aspect, C.th);
      gl.uniform1f(U.u_nt, ENV.nt); var sea = seaDir(); gl.uniform4f(U.u_sea, sea ? Math.cos(sea[0]) : 0, sea ? Math.sin(sea[0]) : 0, 0, sea ? 1 : 0); drawQuad(gl);
      gl.depthRange(0, 1); gl.depthMask(true); }
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
      // edificios y suelo
      U = use(X, Q.W); gl.uniform4fv(U.u_boxA, X.BOXA); gl.uniform1f(U.u_mode, 0); gl.uniform1f(U.u_cut, 0); gl.uniform1f(U.u_pass, 0); gl.uniform1f(U.u_nk, cam.orbit ? 0.3 : 1); if (U.u_det) gl.uniform1f(U.u_det, 1);
      X.drawMesh(X.meshS, X.sTex); X.drawMesh(X.meshG, X.gTex); X.drawMesh(X.meshT, X.gTex); X.drawMesh(X.meshI, X.sTex); gl.uniform1f(U.u_cut, 0.5); X.drawMesh(X.meshX, X.sTex); gl.uniform1f(U.u_cut, 0);
      if (!cam.orbit) indoorsDraw(X);
      // el manto del suelo (sangre, vidrio, botín plano) y las sombras de contacto
      gl.colorMask(true, true, true, false);   // el alfa del cuadro dice cuánto refleja cada píxel (optica.js): lo que se mezcla encima no lo toca
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -4);
      X.drape(X.ovT, 1, L.ox, L.oy);
      U = use(X, Q.C); gl.uniform1f(U.u_cut, 0.01); var o = 0, CV = X.CV;
      for (i = 0; i < L.shadows.length && o < CV.length - 200; i++) { var s = L.shadows[i]; o = X.flatVerts(CV, o, s.x - s.w * 0.55, s.y - s.w * 0.4, s.x + s.w * 0.55, s.y + s.w * 0.4, (s.z || 0) + 0.4, [0, 0, 1, 1], [0, 0, 0, 0.5 * (s.a || 1)], 1); }
      for (i = 0; i < L.pools.length && o < CV.length - 200; i++) { var b = L.pools[i]; o = X.flatVerts(CV, o, b.x - b.w * 0.6, b.y - b.w * 0.45, b.x + b.w * 0.6, b.y + b.w * 0.45, (b.z || 0) + 0.45, [0, 0, 1, 1], [0.36 * Math.pow(Math.min(1, (ENV.sky[0] + ENV.sun[0] * 0.45) / 2), 0.45), 0.02, 0.02, b.a * 1.3], 1); }
      X.drawCards(o, X.shadowT); gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.BLEND); gl.depthMask(true); gl.colorMask(true, true, true, true);
      // tarjetas y sólidos sin modelo
      gl.uniform1f(U.u_cut, 0.5); var softC = []; X.drawCardGroups(L.cards.filter(function (c) { c.thick = 0; if (!cam.orbit) { c.col = [1, 1, 1, 1]; return !c.player; } if (c.col[3] < 0.995) { softC.push(c); return false; } return true; }));
      if (!cam.orbit) L.solids.forEach(function (q) { q.a = 1; }); X.drawSolids(L.solids.filter(function (q) { return !(q.a < 0.995); }));
      cielo();
      // personas, animales, árboles, vehículos
      U = use(X, Q.M); gl.uniform1f(U.u_vm, 0); if (U.u_shadow) gl.uniform1f(U.u_shadow, 0); modelsPass(X, L.models, U, false);
      drawVeg(X, cam, now); drawWires(X); drawAir(X, cam, now, L.dt);
      if (cam.orbit) {   // lo que tapa a Alexander, desvanecido: primero su profundidad, así solo se mezcla la cara de adelante
        var softS = L.solids.filter(function (q) { return q.a < 0.995; }), two = function (f) {
          gl.colorMask(false, false, false, false); gl.depthMask(true); gl.disable(gl.BLEND); f(); gl.colorMask(true, true, true, false); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); f(); gl.disable(gl.BLEND); gl.depthMask(true); gl.colorMask(true, true, true, true); };
        if (softS.length || softC.length) { U = use(X, Q.C); gl.uniform1f(U.u_cut, 0.3); two(function () { X.drawSolids(softS); X.drawCardGroups(softC); }); }
        if (L.faded) { U = use(X, Q.W); gl.uniform4fv(U.u_boxA, X.BOXA); gl.uniform1f(U.u_mode, 0); gl.uniform1f(U.u_nk, 0.3); if (U.u_det) gl.uniform1f(U.u_det, 1); gl.uniform1f(U.u_pass, 1); two(function () { gl.uniform1f(U.u_cut, 0); X.drawMesh(X.meshS, X.sTex); X.drawMesh(X.meshG, X.gTex); X.drawMesh(X.meshI, X.sTex); gl.uniform1f(U.u_cut, 0.5); X.drawMesh(X.meshX, X.sTex); }); gl.uniform1f(U.u_pass, 0); gl.uniform1f(U.u_cut, 0); }
        if (L.fx) { gl.colorMask(true, true, true, false); use(X, Q.W); U = use(X, Q.C); gl.uniform1f(U.u_flat, 1); L.fx(); gl.useProgram(Q.C.p); gl.uniform1f(Q.C.U.u_flat, 0); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.colorMask(true, true, true, true); }
      }
      // las manos, en su franja de profundidad (nunca se meten en una pared)
      var H = cam.orbit || cam.tp > 0.3 ? [] : handsFor(X, G, cam, L.dt);
      if (H.length) {
        U = use(X, Q.M); gl.uniform1f(U.u_vm, 1 + cam.lit * 0.72); gl.uniform1f(U.u_zom, 0); if (U.u_wnd) gl.uniform1f(U.u_wnd, 0); if (U.u_shadow) gl.uniform1f(U.u_shadow, 0); gl.uniform1f(U.u_alpha, 1); gl.uniform1f(U.u_flash, 0); gl.uniform4f(U.u_tint, 1, 1, 1, 0); gl.uniform1f(U.u_gz, -100);
        gl.uniform4f(U.u_fl, C.eye[0] + C.f[0] * 4 - C.r[0] * 7, C.eye[1] + C.f[1] * 4 - C.r[1] * 7, C.eye[2] + 6, FL.k * 0.35); gl.uniform4f(U.u_flC, FL.c[0], FL.c[1], FL.c[2], 0);
        X.camMatrix(VMM, C.eye, C.f, C.r, C.u, C.th * 0.94, C.aspect, 0.5, 120); ACH.optica.shift(VMM); gl.uniformMatrix4fv(U.u_mvp, false, VMM);
        gl.depthRange(0, 0.06); for (i = 0; i < H.length; i++) if (!H[i].a) X.drawMM(H[i].mesh, H[i].mats);
        gl.colorMask(true, true, true, false); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);   // la estela del barrido
        for (i = 0; i < H.length; i++) if (H[i].a) { gl.uniform1f(U.u_alpha, H[i].a); X.drawMM(H[i].mesh, H[i].mats); }
        gl.disable(gl.BLEND); gl.depthMask(true); gl.depthRange(0, 1); gl.colorMask(true, true, true, true);
      }
      ACH.optica.resolve(X, cam, { use: use, common: COMMON, taa: Q8.taa, gi: Q8.ao, vol: Q8.vol, ssr: Q8.ssr, nt: ENV.nt, now: now, dt: L.dt || 0.016, calm: calm(), orbit: !!cam.orbit, mvp: MV, white: X.whiteT });
    } finally { X.swap(old[0], old[1], old[2]); C.mvp.set(MV); gl.colorMask(true, true, true, true); gl.activeTexture(gl.TEXTURE0); }
    if (!cam.orbit) cam.lit = lerp(cam.lit, sunOnPlayer(X, cam), 0.12);
  }
  var VMM = new Float32Array(16);
  // ¿le da el sol a Alexander? (para las manos): un rayo hacia el sol contra las cajas de los lotes
  function sunOnPlayer(X, cam) {
    var V = VEG; if (!V) return 1; var d = ENV.dir, L = V.W.LOTS, T = V.T;
    for (var s = 12; s < 420; s += 12) { var x = cam.eye[0] + d[0] * s, y = cam.eye[1] + d[1] * s, z = cam.eye[2] + d[2] * s; for (var i = 0; i < L.length; i++) { var f = L[i]; if (!f.walk && x > f.c0 * T && x < (f.c1 + 1) * T && y > f.r0 * T && y < (f.r1 + 1) * T && z < V.lotH(f) + V.lotBase(f)) return 0; } }
    return 1;
  }
  var seaC = null, seaW = null;
  function seaDir() { if (seaW !== ACH.world) { seaW = ACH.world; try { seaC = ACH.primera && ACH.primera.sea ? ACH.primera.sea() : null; } catch (e) { seaC = null; } } return seaC && seaC.length ? seaC : null; }
  function lampsIn(X, cam) {
    var L = [], A = cam.orbit ? cam.at : X.C.eye, t = ENV.t, all = ACH.render.iso.lights() || [], nt = ENV.nt;
    if (nt > 0.05) for (var i = 0; i < all.length && L.length < 40; i++) { var l = all[i]; if (l.k !== 'lampLight') continue; var dx = l.x - A[0], dy = l.y - A[1]; if (dx * dx + dy * dy > 620 * 620) continue; var fk = 1; try { fk = ACH.render.iso.flick(l, t); } catch (e) { fk = 1; } if (ACH.terror) fk *= ACH.terror.lampMul(l); L.push([l.x, l.y, X.zAt(l.x, l.y), (l.s === undefined ? 1 : l.s) * nt * fk]); }
    if (ACH.arsenal && ACH.arsenal.S.flash > 0 && ACH.G && ACH.G.player) { var bc = ACH.arsenal.boca(ACH.G.player); L.unshift([bc[0], bc[1], bc[2] - 46, 2.2]); }   // el fogonazo alumbra la calle
    if (ACH.rumbo) ACH.rumbo.lamps().forEach(function (v) { L.push([v.x, v.y, X.zAt(v.x, v.y), v.s * (0.35 + 0.65 * nt)]); });   // el foco de las puertas que se abren
    if (ACH.animitas) ACH.animitas.lamps().forEach(function (v) { L.unshift([v.x, v.y, X.zAt(v.x, v.y), v.s * (0.35 + 0.65 * nt)]); });   // la vela de una animita
    if (ACH.tableros) ACH.tableros.lamps().forEach(function (v) { L.unshift([v.x, v.y, X.zAt(v.x, v.y) + 8, v.s]); });   // las chispas de un tablero (tableros.js)
    if (ACH.transito) ACH.transito.lamps().forEach(function (v) { L.unshift([v.x, v.y, X.zAt(v.x, v.y) - 26, v.s, 1]); });   // los faros de los que pasan
    X._lights = L;
  }
  function handLamp(G, cam) {
    var S = ACH.equipo && ACH.equipo.S, on = false; try { on = !!(ACH.equipo && ACH.equipo.luzOn && ACH.equipo.luzOn()); } catch (e) { on = !!(S && S.luz && S.luz.on); }
    var dark = (ENV.nt > 0.35 || inK > 0.5) && G.player && G.player.hp > 0 && !cam.cine && !(ACH.terror && ACH.terror.S.hide), t = ENV.t;
    cam.lamp = on ? 'linterna' : (dark ? 'encendedor' : null);
    var cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), E = cam.eye;
    FL.d = [cy * cp, sy * cp, Math.sin(cam.pitch)];
    if (cam.tp > 0.3 && G.player) { var pq = G.player; E = [pq.x + cy * 5, pq.y + sy * 5, (cam.zs || 0) + 22]; }   // tercera persona: la luz sale de él, no de la cámara
    if (on) { FL.p = [E[0] + sy * 5, E[1] - cy * 5, E[2] - 5]; FL.k = 3.4; FL.c = [1.0, 0.90, 0.70]; FL.cone = 1; }
    else if (dark) { FL.p = [E[0] + cy * 9 + sy * 5, E[1] + sy * 9 - cy * 5, E[2] - 1]; FL.k = Math.max(ss(0.35, 0.8, ENV.nt), ss(0.5, 1, inK) * 0.8) * 0.62 * (0.92 + 0.08 * Math.sin(t * 13) * Math.sin(t * 7.3)); FL.c = [1.0, 0.36, 0.09]; FL.cone = 0; }
    else FL.k = 0;
    var kl = G.player && G.player.hp <= 0 && !cam.cine && !cam.orbit && ACH.terror && ACH.terror.S.kill;   // muerto: el encendedor quedó prendido en el piso y alumbra al que te come
    if (kl) { FL.p = [E[0] + cy * 5 + sy * 6, E[1] + sy * 5 - cy * 6, E[2] + 1.5]; FL.k = 0.8 * (0.85 + 0.15 * Math.sin(t * 17) * Math.sin(t * 9)); FL.c = [1.0, 0.40, 0.13]; FL.cone = 0; }
    else if (ACH.terror) { FL.k *= ACH.terror.flMul(); if (!on && FL.k && ACH.terror.close()) { FL.p = [E[0] + sy * 6, E[1] - cy * 6, E[2] - 4]; FL.k *= 1.9; } }   // cara a cara: la llama la alumbra desde abajo
    var fa0 = ACH.coche && ACH.coche.on() ? ACH.coche.faro() : null; if (ACH.coche && ACH.coche.on() && !cam.orbit) { if (fa0) { FL.p = [fa0.x, fa0.y, (cam.zs || 0) + fa0.z]; FL.d = [fa0.c * 0.995, fa0.s * 0.995, -0.1]; FL.k = (on || dark) ? 4.6 * ss(0.15, 0.6, Math.max(ENV.nt, on ? 1 : 0)) : 0; FL.c = [1.0, 0.92, 0.74]; FL.cone = 1; } }   // los faros
    if (cam.orbit && FL.k) {   // desde afuera: la luz sale de la mano de Alexander, hacia donde mira
      var p = G.player, fa = null; try { fa = ACH.ent.facingAng(p); } catch (e) { fa = null; } if (fa === null) { var dv = (ACH.ent && ACH.ent.DIRV && ACH.ent.DIRV[p.dir]) || [0, 1]; fa = Math.atan2(dv[1], dv[0]); }
      if (cam.fa === undefined) cam.fa = fa; cam.fa += Math.atan2(Math.sin(fa - cam.fa), Math.cos(fa - cam.fa)) * 0.2;
      var ca = Math.cos(cam.fa), sa = Math.sin(cam.fa); FL.p = [p.x + ca * 8, p.y + sa * 8, cam.pz + 19]; FL.d = [ca * 0.985, sa * 0.985, -0.17]; FL.k *= on ? 2.3 : 1.7;
    }
  }
  var TE0 = { fog: 1 }; function TE() { return ACH.terror ? ACH.terror.env() : TE0; }   // TERROR.md: el miedo acerca la niebla
  function calm() { try { return !!(ACH.opciones && ACH.opciones.get('calma')); } catch (e) { return false; } }

  /* =====================================================================================================
   *  LA CÁMARA: pasos, carrera, agacharse, aterrizaje, golpe, caída
   * ===================================================================================================== */
  var CAM = { eye: [0, 0, 0], yaw: 0, pitch: 0, roll: 0, vfov: 58, near: 1.4, farClip: 2600, far: 900, scale: 1, px: 0, py: 0, bob: 0, mv: 0, run: 0, cr: 0, kick: 0, land: 0, hurt: 0, dyaw: 0, dpitch: 0, lit: 1, dead: 0, zs: null, lamp: null, now: 0 };
  function camera(G, S, dt) {   // S = estado de primera.js (yaw, pitch en px lógicos)
    var p = G.player, c = CAM, V = ACH.render.VIEW, calmK = calm() ? 0.25 : 1, k = 1 - Math.exp(-dt * 9);
    var pitch = Math.atan(S.pitch / ((V.h / 2) / Math.tan(P.vfov * DEG / 2))) * 1.15, dead = G.state === 'dead' || p.hp <= 0, mv = p.moving && !dead && !(p.z > 0);
    c.dyaw = clamp(Math.atan2(Math.sin(S.yaw - c.yaw0), Math.cos(S.yaw - c.yaw0)) || 0, -0.3, 0.3); c.dpitch = clamp(pitch - (c.pitch0 || 0), -0.3, 0.3); c.yaw0 = S.yaw; c.pitch0 = pitch;
    c.mv += ((mv ? 1 : 0) - c.mv) * k; c.run += ((p.running && mv ? 1 : 0) - c.run) * (1 - Math.exp(-dt * 6)); c.cr += ((p.agacha ? 1 : 0) - c.cr) * (1 - Math.exp(-dt * 10));
    if (mv) c.bob += dt * lerp(lerp(6.6, 4.6, c.cr), 10.6, c.run);
    var z = p.z || 0; if (c.pz > 1 && z <= 0) c.land = 1; c.pz = z; c.land = Math.max(0, c.land - dt * 4.5);
    if (S.lastHpA !== undefined && p.hp < S.lastHpA - 0.5) { c.hurt = 1; c.hroll = (Math.random() < 0.5 ? -1 : 1) * 0.05; } S.lastHpA = p.hp;
    c.hurt = Math.max(p.hp > 0 && p.hp < 30 ? 0.28 + 0.12 * Math.sin(c.now * 4.2) : 0, c.hurt - dt * 1.6); c.hroll = (c.hroll || 0) * Math.exp(-dt * 6);
    c.kick = Math.max(0, c.kick - dt * 6); c.dead = dead ? Math.min(1, c.dead + dt * 1.6) : 0;
    ACH.esgrima.frame(G, dt); var ec = ACH.esgrima.camera(G, p, dt);   // hombros, cabeza y paso de cada golpe (esgrima.js)
    var amp = c.mv * lerp(1, P.runBob, c.run) * calmK, by = Math.sin(c.bob * 2) * P.bobY * amp, bx = Math.cos(c.bob) * P.bobX * amp;
    var eh = lerp(lerp(P.eye, P.eyeCrouch, c.cr), 4.5, ss(0, 1, c.dead)) + by + Math.min(9, z * 0.6) - Math.sin(c.land * Math.PI) * 3.2 * calmK + Math.sin(c.now * 1.4) * 0.09 + ec.up * calmK;
    var gz = 0; try { gz = ACH.iso3d.zAt(p.x, p.y, p); } catch (e) { gz = 0; } c.zs = c.zs === null || Math.abs(gz - c.zs) > 60 ? gz : c.zs + (gz - c.zs) * (1 - Math.exp(-dt * 14));   // escalones suaves
    c.yaw = S.yaw + ec.yaw * calmK + (G.shakeX || 0) * 0.0035; c.pitch = clamp(pitch + ec.pitch * calmK - c.kick * 0.02 * calmK + (G.shakeY || 0) * 0.003 + c.dead * 0.25, -1.35, 1.35);
    c.roll = (Math.cos(c.bob) * P.bobRoll * amp + ec.roll * calmK + c.hroll * calmK) + c.dead * 1.05;
    c.vfov = P.vfov + (P.fovRun * c.run - 2.5 * c.cr + ec.fov) * calmK; c.near = P.near; c.farClip = P.farClip; c.far = P.far; c.px = p.x; c.py = p.y;
    var cy = Math.cos(S.yaw), sy = Math.sin(S.yaw), bk = dead ? 0 : P.back - ec.fwd * calmK, W = ACH.world;
    try { if (bk > 0 && W.isSolidTile(Math.floor((p.x - cy * (bk + 4)) / W.T), Math.floor((p.y - sy * (bk + 4)) / W.T))) bk = 0; } catch (e) { bk = 0; }
    c.eye = [p.x - cy * bk - sy * bx, p.y - sy * bk + cy * bx, c.zs + eh];
    var vc = ACH.coche && !dead ? ACH.coche.cam() : null; if (vc) { c.eye = [vc.ex, vc.ey, c.zs + vc.ez + Math.sin(c.now * 31) * 0.05 * vc.k * calmK]; c.roll = vc.roll * 0.5 * calmK; c.vfov += vc.k * 7 * calmK; c.near = 0.8; }   // los ojos del que maneja
    else if (ACH.coche && ACH.coche.swimming()) c.eye[2] += -13 + Math.sin(c.now * 2.1) * 0.8;   // la cabeza afuera del agua
    var tc = ACH.terror && !dead ? ACH.terror.cam(G, c.now) : null;   // forcejeo, susto, bajo el carro
    if (tc && tc.face) { var fx = tc.face[0] - c.eye[0], fy = tc.face[1] - c.eye[1], fz = tc.face[2] - c.eye[2] - tc.z, fk = tc.k; c.yaw += Math.atan2(Math.sin(Math.atan2(fy, fx) - c.yaw), Math.cos(Math.atan2(fy, fx) - c.yaw)) * fk; c.pitch += (Math.atan2(fz, Math.hypot(fx, fy)) - c.pitch) * fk; }
    var kz = dead && ACH.terror && ACH.terror.S.kill; if (kz && kz.cara) { var kx = kz.cara[0] - c.eye[0], ky = kz.cara[1] - c.eye[1], kh = Math.hypot(kx, ky), kk = ss(0.1, 0.8, c.dead); c.yaw += Math.atan2(Math.sin(Math.atan2(ky, kx) - c.yaw), Math.cos(Math.atan2(ky, kx) - c.yaw)) * kk; c.pitch += (clamp(Math.atan2(kz.cara[2] - c.eye[2], Math.max(3, kh)), -0.2, 1.1) - c.pitch) * kk; c.roll *= 0.55; }   // la cabeza cae de lado, mirándolo
    if (c.tp > 0.3) tc = null;   // en tercera persona el forcejeo se ve desde afuera
    if (tc) { c.yaw += tc.x; c.pitch += tc.y; c.roll += tc.roll; c.vfov += tc.fov; c.eye[2] += tc.z; if (tc.low) { c.eye[2] = c.zs + 4.2; c.vfov += 10; } }
    tercera(G, S, dt, pitch, dead);
    return c;
  }
  /* ---------------- Tercera persona ----------------
     El mismo cuadro, la misma mirada y los mismos controles que la primera persona; la cámara sale de los ojos y se va detrás del hombro
     derecho (TP.dist px) sin meterse en las paredes (iso3d.js tapado()). c.tp 0..1 = cuánto salió: J la alterna (primera.js). */
  var TP = { dist: 70, side: 12, up: 6, run: 12, tilt: -0.11, fov: 56 };
  function tercera(G, S, dt, pitch, dead) {
    var c = CAM, p = G.player, want = S.tp && !c.cine ? 1 : 0; c.tp = c.tp === undefined || !S.tpSuave ? want : c.tp + (want - c.tp) * (1 - Math.exp(-dt * 11)); S.tpSuave = true;
    if (Math.abs(c.tp - want) < 0.004) c.tp = want;
    c.body = null; if (c.tp <= 0) { c.tpD = 0; return; }
    var V = ACH.coche && ACH.coche.cam ? ACH.coche.cam() : null;   // al volante (coche.js): más lejos y más alto
    var apu = ACH.arsenal ? ACH.arsenal.S.aim : 0, DI = V ? V.dist : TP.dist + TP.run * c.run - 12 * c.cr - 26 * apu, UP = V ? V.up : TP.up, SD = V ? 0 : TP.side, tl = V ? V.tilt : TP.tilt;
    var pt = clamp(pitch + tl, -1.2, dead ? -0.45 : 0.75), yw = S.yaw, cy = Math.cos(yw), sy = Math.sin(yw), cp = Math.cos(pt), sp = Math.sin(pt);
    var bz = c.zs + (V ? 20 : lerp(lerp(25, 15, c.cr), 8, c.dead)) + Math.min(14, (p.z || 0) * 0.8) + UP, px = p.x, py = p.y;
    // el cuerpo se adelanta un poco y la cámara lo alcanza: así se siente el peso al arrancar y al frenar
    if (!V) { if (c.sx3 === undefined || Math.abs(px - c.sx3) + Math.abs(py - c.sy3) > 40) { c.sx3 = px; c.sy3 = py; } var kf = calm() ? 1 : 1 - Math.exp(-dt * 13); c.sx3 += (px - c.sx3) * kf; c.sy3 += (py - c.sy3) * kf; px = c.sx3; py = c.sy3; } else { c.sx3 = undefined; }
    /* Del cuerpo al hombro y del hombro hacia atrás; cada tramo para antes de la pared. Si detrás no hay sitio (la espalda contra un
       muro), se prueba el otro hombro y desde más arriba, y se queda con lo que deje la cámara más lejos. */
    function prueba(sd, alto) {
      var k1 = sd ? ACH.iso3d.tapado([px, py, bz], [px - sy * sd, py + cy * sd, bz], 3) : 1, hx = px - sy * sd * k1, hy = py + cy * sd * k1, a2 = clamp(pt - alto, -1.25, 0.75), c2 = Math.cos(a2), s2 = Math.sin(a2);
      var to = [hx - cy * c2 * DI, hy - sy * c2 * DI, Math.max(c.zs + 4, bz - s2 * DI)], k2 = ACH.iso3d.tapado([hx, hy, bz], to, 7); return { hx: hx, hy: hy, to: to, d: Math.max(9, DI * k2), sd: sd, alto: alto, pt: a2 };
    }
    var W3 = c.w3 || (c.w3 = { sd: SD, alto: 0 }); var best = prueba(SD, 0);
    if (best.d < DI * 0.62) { var T3 = [[-SD, 0], [SD, 0.42], [-SD, 0.42], [SD * 0.3, 0.85]], sc = best.d; for (var t3 = 0; t3 < T3.length; t3++) { var o3 = prueba(T3[t3][0], T3[t3][1]), v3 = o3.d - 7 * (t3 + 1) + (W3.pick === t3 ? 10 : 0); if (v3 > sc) { sc = v3; best = o3; best.i = t3; } } }
    W3.pick = best.i; var kw = 1 - Math.exp(-dt * 7); W3.sd += (best.sd - W3.sd) * kw; W3.alto += (best.alto - W3.alto) * kw; if (c.tp < 0.05) { W3.sd = best.sd; W3.alto = best.alto; }
    var F3 = prueba(W3.sd, W3.alto), hx = F3.hx, hy = F3.hy, to = F3.to, d = F3.d; pt = F3.pt + W3.alto * 0.35;
    c.tpD = !c.tpD || d < c.tpD ? d : c.tpD + (d - c.tpD) * (1 - Math.exp(-dt * 5)); var q = Math.min(1, c.tpD / DI), e = ss(0, 1, c.tp);
    c.eye = [lerp(c.eye[0], lerp(hx, to[0], q), e), lerp(c.eye[1], lerp(hy, to[1], q), e), lerp(c.eye[2], lerp(bz, to[2], q), e)];
    c.pitch = lerp(c.pitch, clamp(pt + (G.shakeY || 0) * 0.003, -1.3, 1.3), e); c.yaw = lerp(c.yaw, yw + (G.shakeX || 0) * 0.0035, e); c.roll *= 1 - e; c.vfov = lerp(c.vfov, (V ? V.fov : TP.fov - 8 * apu) + P.fovRun * 0.6 * c.run * (calm() ? 0.25 : 1), e); c.hide = c.tpD < 15;
    // el cuerpo mira adonde camina; al pelear, apuntar o cubrirse, adonde mira la cámara
    var I = ACH.input, a = null, lucha = p.atkT >= 0 || p.guard > 0 || (G.sling && G.sling.charging) || p.apunta;
    if (V) a = V.ang; else if (p.moving && !lucha && I) { var ax = I.axis(); if (ax.x || ax.y) a = Math.atan2(ax.y, ax.x); }
    if (lucha) a = yw; if (a === null) a = c.bodyT === undefined ? yw : c.bodyT; c.bodyT = a; if (c.bodyA === undefined || V) c.bodyA = a;
    c.bodyA += Math.atan2(Math.sin(a - c.bodyA), Math.cos(a - c.bodyA)) * (1 - Math.exp(-dt * (lucha ? 26 : 12))); c.body = c.bodyA;   // gira, no salta
  }

  /* ---------------- ¿va esta vista? ---------------- */
  var lvT = -1e9, lvV = 'alto';
  // el nivel de GRÁFICOS que escogió el jugador. La bajada automática de postfx.js mide su propio dibujo: aquí manda pace()
  function level() {
    var n = performance.now(); if (n - lvT <= 500) return lvV;
    lvT = n; try { var s = ACH.postfx && ACH.postfx.stats ? ACH.postfx.stats() : null; lvV = s && s.chosen && !s.auto ? s.chosen : 'alto'; } catch (e) { lvV = 'alto'; }
    return lvV;
  }
  // «muy lento» se recuerda una semana (cada distrito es otra página) o hasta que el jugador vuelva a escoger la primera persona: un mal rato
  // (batería baja, otro programa pesado) no le quita la vista para siempre
  var LK = 'achorado.agreste.lento', LDAYS = 7;
  try { var lk = +window.localStorage.getItem(LK) || 0; if (lk > 1e12 && Date.now() - lk < LDAYS * 864e5) failed = 'lento'; else if (lk) window.localStorage.removeItem(LK); } catch (e) { /* memoria */ }
  function able() { return !!(P.on && !failed && level() !== 'clasico' && ACH.iso3d && ACH.iso3d.fpFrame); }
  function tooSlow() {
    failed = 'lento'; show(false); try { window.localStorage.setItem(LK, String(Date.now())); } catch (e) { /* memoria */ }
    console.info('[ACHORADO] agreste:', failed);
  }
  // ¿este equipo la mueve? Sin tarjeta gráfica (o un celular con muy poca memoria), el raycaster por software de primera.js. ?vista=1p la pide igual
  var asked = /[?&]vista=(1p|1|fp|primera|3p|tp|tercera)\b/i.test(location.search || '');
  function fit() { return forced !== null ? forced : asked || (!(COARSE && navigator.deviceMemory && navigator.deviceMemory < 3) && gpu()); }
  function want() { return !!(P.on && !failed && level() !== 'clasico' && ACH.primera && ACH.primera.on() && ACH.iso3d && ACH.iso3d.fpFrame && fit()); }
  function on() { return want() && ACH.primera.active() && ACH.iso3d.fpOk(); }
  /* ---------------- Calidad automática: resolución y efectos según el ritmo real (el costo de la GPU no se ve desde JS: se mira el
     tiempo entre cuadros). Baja si va lento y SUBE si va sobrado; si subir sale mal, vuelve y no insiste. Si bajar no arregla nada, el
     ritmo lo limita otra cosa (pantalla a 30 Hz, ahorro de batería, el procesador): devuelve la calidad y se acostumbra a ese ritmo.
     El escalón se recuerda en la pestaña: el distrito siguiente (otra página) empieza donde quedó este. */
  var QK = 'ach.agreste.q', drops = [];
  var stored = false;
  try { var qs = JSON.parse(window.sessionStorage.getItem(QK) || 'null'); if (qs && qs.t === TIERS.length && TIERS[qs.lv]) { Q8.ceil = qs.ceil || 0; Q8.tries = qs.tries || 0; Q8.slow = qs.slow || SLOW0; tier(qs.lv); stored = true; } } catch (e) { /* memoria */ }
  // v0.21: cada aparato empieza donde puede. Una tarjeta fuerte (Apple M Pro/Max/Ultra o M2 en adelante, RTX, Radeon RX/Pro, Arc) arranca en el
  // escalón más alto: supermuestreo, sombras 4096² más la lejana, todo prendido; una mediana (Apple M1, «Apple GPU» de Safari, Iris Xe), en el 1.
  // Si no aguanta, pace() baja como siempre. ?gpu=fuerte|media|base lo fuerza (pruebas).
  if (!stored && !COARSE) setTimeout(function () { try { var k = gpuClass(); if (k === 'fuerte' && Q8.lv > 0) step(0, 'gpu-fuerte'); else if (k === 'media' && Q8.lv > 1) step(1, 'gpu-media'); } catch (e) { /* nada */ } }, 0);
  Q8.n = -45;   // los primeros cuadros de la página (atlas, sombreadores, mallas) no cuentan
  function step(l, why) {
    Q8.log.push([Q8.lv, l, +Q8.avg.toFixed(1), why]); if (Q8.log.length > 24) Q8.log.shift(); tier(l);
    try { window.sessionStorage.setItem(QK, JSON.stringify({ t: TIERS.length, lv: l, ceil: Q8.ceil, tries: Q8.tries, slow: Q8.slow })); } catch (e) { /* memoria */ }
  }
  // GRÁFICOS: ULTRA empieza arriba y solo baja si va muy mal; MEDIO no pasa del escalón de entrada
  function top() { return Math.max(Q8.ceil, level() === 'medio' ? LV0 + 1 : 0); }
  var lvWas = null;
  function pace(ms) {
    if (!P.auto) return;
    if (ms > 400) { if (++Q8.stall < 4) return; } else Q8.stall = 0;   // un tirón largo (carga, pestaña) no cuenta; varios seguidos, sí: es el aparato
    var lvl = level(); if (lvl !== lvWas) { if (lvWas !== null || lvl === 'ultra') { Q8.ceil = 0; Q8.tries = 0; drops = []; step(lvl === 'ultra' ? 0 : lvl === 'medio' ? LV0 + 1 : LV0, 'gráficos ' + lvl); } else if (Q8.lv < top()) step(top(), 'gráficos ' + lvl); lvWas = lvl; return; }
    if (Q8.n < 0) { Q8.n = Math.min(0, Q8.n + (ms > 150 ? 5 : 1)); Q8.avg = 16; return; }
    var hi = lvl === 'ultra' ? Math.max(23, Q8.slow) : Q8.slow;
    Q8.avg += (Math.min(ms, Math.max(40, Q8.avg * 2.2), 120) - Q8.avg) * clamp(Q8.avg / 280, 0.03, 0.3); Q8.n++; Q8.acc += Math.min(ms, 500);   // un tirón suelto no cuenta como lentitud
    var a = Q8.avg;
    if (a > hi) {
      Q8.good = 0;
      // WebGL 2 con reloj de la tarjeta: si la tarjeta usa menos de la mitad del cuadro, lo lento es otra cosa (procesador, pantalla,
      // ahorro de batería) y bajar la resolución no lo arregla: no se baja (AGRESTE.md «WebGL 2»)
      var g = GPU ? GPU.fresh() : -1; if (g >= 0 && g < Math.min(hi, a) * 0.5 && !Q8.trial) { Q8.gpuKeep = (Q8.gpuKeep || 0) + 1; return; }
      if (Q8.n < 8 || Q8.acc < (a > 45 || Q8.trial ? 1300 : 1900)) return;
      if (Q8.trial) { Q8.trial = false; Q8.tries++; Q8.ceil = Q8.lv + 1; step(Q8.lv + 1, 'volver'); return; }   // la prueba salió mal
      var d0 = drops[drops.length - 4];
      if (d0 && a < 45 && a > d0.a * 0.92) {   // cuatro bajadas y nada: no es la tarjeta gráfica
        Q8.slow = a * 1.25; Q8.ceil = d0.lv; drops = []; step(d0.lv, 'limitado'); return;
      }
      // apagarla: nunca si la dirección la fuerza (?realista=1); y con gente a medio esculpir (gente3d.js ocupa el procesador un rato) se espera más
      if (Q8.lv >= LAST) { if (a > 62 && !forced && Q8.acc > (ACH.gente3d && ACH.gente3d.pending() ? 25000 : 7000)) tooSlow(); return; }
      drops.push({ lv: Q8.lv, a: a });
      if (Q8.up) { Q8.up = 0; Q8.tries++; }   // había subido: que no suba y baje sin fin
      step(Math.min(LAST, Q8.lv + (a > 70 ? 2 : 1)), 'lento'); return;
    }
    if (a < (Q8.slow > SLOW0 ? Q8.slow * 0.85 : 17.4)) Q8.good += ms; else Q8.good = Math.max(0, Q8.good - ms);
    if (Q8.good < (Q8.trial ? 4000 : 6000 + 6000 * Q8.tries)) return;
    if (Q8.trial) { Q8.trial = false; Q8.up = 1; drops = []; Q8.good = 3000; return; }   // aguanta: se queda
    var gs = GPU ? GPU.fresh() : -1; if (gs > 10) { Q8.good = 3000; return; }   // la tarjeta ya usa casi todo el cuadro: subir rompería los 60
    if (Q8.lv > top() && Q8.tries < 3) { step(Q8.lv - 1, 'sobra'); Q8.trial = true; }
  }
  /* ---------------- la vista 3D (iso3d.js): el mismo dibujo, desde afuera ---------------- */
  var forced = null, gpuV = null;
  (function () { var m = /[?&]realista=(\w+)/i.exec(location.search || ''); if (m) forced = /^(1|si|sí|on|true)$/i.test(m[1]); })();
  // ¿hay tarjeta gráfica de verdad? (si dibuja el procesador, va mejor el raycaster)
  function gpu() {
    if (gpuV !== null) return gpuV;
    gpuV = false;
    try {
      var g = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true });
      if (g) {
        var d = g.getExtension('WEBGL_debug_renderer_info'), r = String(d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER));
        gpuV = !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(r) && g.getParameter(g.MAX_TEXTURE_SIZE) >= 4096 && !!g.getExtension('OES_standard_derivatives') && !!g.getExtension('WEBGL_depth_texture');
        var x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext();
      }
    } catch (e) { gpuV = false; }
    return gpuV;
  }
  var gpuK = null;
  function gpuClass() {
    if (gpuK !== null) return gpuK;
    var m = /[?&]gpu=(fuerte|media|base)/i.exec(location.search || ''); if (m) return (gpuK = m[1].toLowerCase());
    gpuK = 'base';
    if (!gpu()) return gpuK;
    try {
      var g = document.createElement('canvas').getContext('webgl'), d = g && g.getExtension('WEBGL_debug_renderer_info'), r = g ? String(d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)) : '';
      if (/Apple M\d+ (Pro|Max|Ultra)|Apple M([2-9]|1\d)\b|RTX|GTX 1(0[6-8]|6)\d|Radeon( RX| Pro)|\bRX [5-9]\d{3}|Arc\(?TM\)? A\d/i.test(r)) gpuK = 'fuerte';
      else if (/Apple (M1|GPU)|Iris|Radeon|GeForce|Quadro/i.test(r)) gpuK = 'media';
      var x = g && g.getExtension('WEBGL_lose_context'); if (x) x.loseContext();
    } catch (e) { /* nada */ }
    return gpuK;
  }
  function orbitOk() { return !!(P.orbit && !COARSE && able() && (forced !== null ? forced : gpu())); }
  var ORB = { orbit: true, eye: [0, 0, 0], at: [0, 0, 0], yaw: 0, pitch: 0, reach: 500, px: 0, py: 0, pz: 0, hurt: 0, lit: 1, cine: false };
  function orbitTick() { var t = performance.now(), gap = lastT ? t - lastT : 16; lastT = t; if (document.visibilityState !== 'hidden') pace(gap); STAT.frames++; }
  function orbitScale() { return scaleK(); }   // MEDIO ya tiene su tope de escalón (top)
  function orbit(C, G, dt) {
    var p = G.player, o = ORB; o.eye = C.eye; o.at = [C.tx, C.ty, C.tz]; o.yaw = Math.atan2(C.f[1], C.f[0]); o.pitch = Math.asin(C.f[2]); o.reach = C.vw * C.zoom * 1.12;
    o.px = p.x; o.py = p.y; o.pz = 0; try { o.pz = ACH.iso3d.zAt(p.x, p.y, p) || 0; } catch (e) { o.pz = 0; }
    if (o.hp !== undefined && p.hp < o.hp - 0.5) o.hurt = 0.8; o.hp = p.hp;
    o.hurt = Math.max(p.hp > 0 && p.hp < 30 ? 0.24 + 0.1 * Math.sin(performance.now() / 240) : 0, o.hurt - dt * 1.8);
    return o;
  }
  var lastT = 0, STAT = { ms: 0, frames: 0 };
  // resolución del cuadro: el supermuestreo (scale > 1) se gana sobre pantallas de densidad normal; en una retina, 1 ya es el doble
  function scaleK() { var d = window.devicePixelRatio || 1, k = Q8.scale; return k > 1 ? Math.max(1, Math.min(k, 2.2 / Math.min(2, d))) : k; }
  function sizeFor() {
    CAM.scale = scaleK(); CAM.hd = Q8.hd; CAM.maxW = COARSE ? P.maxWm : P.maxW;
  }
  // un cuadro de juego (lo llama primera.js después de girar la mirada). false = no se pudo: que siga el raycaster
  function render(G, S) {
    if (!on()) return false;
    var t0 = performance.now(), gap = lastT ? t0 - lastT : 16, dt = Math.min(0.1, gap / 1000); lastT = t0;
    CAM.now = t0 / 1000; if (document.visibilityState !== 'hidden') pace(gap);
    camera(G, S, dt); sizeFor(); CAM.cine = false; CAM.ntForce = undefined;
    return shoot(G, t0);
  }
  var shown = false, seen = 0;
  function show(b) { if (b !== shown && document.body) { shown = b; document.body.classList.toggle('agreste', b); } }
  // se quita sola cuando deja de dibujar (cambio de vista, viaje, raycaster)
  setInterval(function () { if (shown && performance.now() - seen > 400 && document.visibilityState !== 'hidden' && !want()) show(false); }, 120);
  function shoot(G, t0) {
    show(true); seen = t0;
    try { if (!ACH.iso3d.fpFrame(G, CAM)) { failed = 'sin WebGL'; show(false); return false; } }
    catch (e) { failed = String(e && e.message || e); console.warn('[ACHORADO] agreste: ' + failed); show(false); return false; }
    STAT.ms = performance.now() - t0; STAT.frames++;
    return true;
  }
  // un plano de cine (el título): cam = {eye, yaw, pitch, roll, vfov, nt}
  function cine(G, o) {
    if (!P.on || failed || level() === 'clasico' || !ACH.iso3d || !ACH.iso3d.fpOk || !ACH.iso3d.fpOk()) return false;
    var t0 = performance.now(), gap = lastT ? t0 - lastT : 16; lastT = t0; CAM.now = t0 / 1000; if (document.visibilityState !== 'hidden') pace(gap);
    CAM.eye = o.eye; CAM.yaw = o.yaw; CAM.pitch = o.pitch; CAM.roll = o.roll || 0; CAM.vfov = o.vfov || 46; CAM.near = P.near; CAM.farClip = P.farClip; CAM.far = P.far; CAM.px = -999; CAM.py = -999; CAM.hurt = 0; CAM.kick = 0; CAM.cine = true; CAM.ntForce = o.nt; sizeFor();
    return shoot(G, t0);
  }

  ACH.agreste = { P: P, TP: TP, tp: function () { return CAM.tp || 0; }, CAM: CAM, ENV: ENV, Q8: Q8, tier: tier, pace: pace, KEYS: KEYS, want: want, on: on, render: render, cine: cine, draw: draw, world: world, cover: cover, burst: burst, chispa: chispa, hit: function () { CAM.kick = 1; }, able: able, gpu: gpu, gpuClass: gpuClass, waterAt: function (x, y) { var V = VEG; if (!V || !V.wm) return 0; var i = Math.floor(x / CELL), j = Math.floor(y / CELL); return i < 0 || j < 0 || i >= V.cw || j >= V.ch ? 0 : V.wm[j * V.cw + i] / 255; },   /* v0.21: cuánto es agua (0..1) en (x, y) px de mundo */ orbitOk: orbitOk, orbitTick: orbitTick, orbitScale: orbitScale, orbit: orbit, retry: function () { if (failed === 'lento') failed = ''; Q8.n = -20; Q8.avg = 16; Q8.tries = 0; try { window.localStorage.removeItem(LK); } catch (e) { /* memoria */ } },
    stats: function () { return { on: on(), failed: failed, frames: STAT.frames, ms: +STAT.ms.toFixed(1), pace: +Q8.avg.toFixed(1), lv: Q8.lv, tiers: TIERS.length, hd: Q8.hd, sh: Q8.sh, slow: +Q8.slow.toFixed(1), gpu: GPU ? +GPU.avg.toFixed(2) : null, gpuKeep: Q8.gpuKeep || 0, gl: ACH.gl2 ? ACH.gl2.info().v : 1, log: Q8.log, scale: Q8.scale, size: [PP.w, PP.h], chunks: VEG ? VEG.n : 0, vegTris: VEG ? Math.round(VEG.tris) : 0, shadow: SMAP ? SMAP.n : 0, far: farOn, gpuClass: gpuK, water: WM.tex ? 1 : (VEG && VEG.wm ? -1 : 0), seaT: seaT, wcells: VEG && VEG.wm ? Array.prototype.reduce.call(VEG.wm, function (a, v) { return a + (v > 127 ? 1 : 0); }, 0) : 0, nt: ENV.nt }; } };
})();
