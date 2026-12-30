/* ACHORADO — js/cine/pelicula.js «Películas en 3D» — contrato juego/PELICULAS.md
 * El motor de las escenas de cine realistas y de miedo: el mismo aspecto que la primera persona «agreste» (AGRESTE.md) pero con cámara,
 * decorados, actores y luces propios de cada película. Tiene su propio lienzo WebGL, así que sirve en cualquier página (también en la
 * lancha y en la cima, que no cargan la vista 3D) y no toca el mundo del nivel.
 * Lo que dibuja: materiales por código (asfalto mojado, revoque, ladrillo, madera, mar, cerro, fachadas con ventanas), personas de
 * humanos3d.js con cara de cine (pelicula-cuerpos.js), hasta 8 luces (postes, linternas, neón) con dos mapas de sombras (el sol o la
 * luna, y un foco), niebla con volumen (la luz se ve en el aire), SSAO, resplandor, desenfoque de lente, grano y viñeta.
 * Unidades: METROS en los guiones y decorados (aquí se pasan a px de mundo, 16 px = 1 m). x al este, y al sur, z arriba.
 * El lienzo va DEBAJO del lienzo 2D de cada película: el 2D queda transparente y pone solo letreros, cortes y bandas. Si no hay WebGL,
 * los gráficos están en CLÁSICO o la máquina no puede, ok() da false y la película sigue con su dibujo de siempre.
 * API: ACH.film = { ok(), open(caja, lienzo2d), close(), draw(plano), P, Q, G, stats(), FK(...), sonido } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var M = 16, DEG = Math.PI / 180, TAU = Math.PI * 2, NL = 8, NB = 14, FL = 13;
  var P = { on: true, maxW: 1600, grain: 0.055, bloom: 0.62, ao: 0.85, aoR: 7, shadowA: 2048, shadowB: 1024 };
  var Q = { lv: 0, scale: 1, ao: 1, vol: 1, dof: 1, avg: 16, n: 0, auto: true };
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ss(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function calm() { try { return !!(ACH.opciones && ACH.opciones.get('calma')); } catch (e) { return false; } }

  /* =====================================================================================================
   *  SOMBREADORES
   * ===================================================================================================== */
  var HEAD = '#extension GL_OES_standard_derivatives : enable\n#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
    'vec4 enc(vec3 c) { return vec4(sqrt(clamp(c, 0.0, 4.0) * 0.25), 1.0); }\nvec3 dec(vec4 c) { return c.rgb * c.rgb * 4.0; }\n' +   // el lienzo de 8 bits guarda luz de 0 a 4, con más pasos en lo oscuro
    'float h1(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }\n' +
    'float vn(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), u.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), u.x), u.y); }\n' +
    'float h3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }\n' +
    'float vn3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);\n' +
    '  return mix(mix(mix(h3(i), h3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 0.0)), h3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),\n' +
    '             mix(mix(h3(i + vec3(0.0, 0.0, 1.0)), h3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 1.0)), h3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z); }\n';
  var LIGHT =
    'uniform vec3 u_eye; uniform vec3 u_sunD; uniform vec3 u_sunC; uniform vec3 u_skyA; uniform vec3 u_gndA; uniform vec3 u_fogC; uniform vec3 u_sfog; uniform vec4 u_fogP; uniform float u_time;\n' +
    'uniform sampler2D u_smA; uniform mat4 u_mA; uniform vec2 u_pA; uniform sampler2D u_smB; uniform mat4 u_mB; uniform vec2 u_pB;\n' +
    'uniform vec4 u_lp[' + NL + ']; uniform vec4 u_lc[' + NL + ']; uniform vec4 u_ld[' + NL + '];\n' +   // (x y z alcance) (r g b tipo: 0 apagada, 1 punto, 2 foco) (dir, cos del borde)
    'float tap(sampler2D s, vec2 uv, float z) { return step(z, texture2D(s, uv).r); }\n' +
    'float shA(vec3 p, vec3 n) {\n' +
    '  if (u_pA.y < 0.5) return 1.0; vec4 q = u_mA * vec4(p + n * 0.9 + u_sunD * 0.5, 1.0); vec3 s = q.xyz * 0.5 + 0.5; float e = max(abs(q.x), abs(q.y)); if (e > 1.0 || s.z > 1.0) return 1.0;\n' +
    '  float a = h1(gl_FragCoord.xy) * 6.2832, r = u_pA.x * 1.7; mat2 R = mat2(cos(a), sin(a), -sin(a), cos(a)); float o = 0.0;\n' +
    '  o += tap(u_smA, s.xy + R * vec2(-0.33, -0.12) * r, s.z) + tap(u_smA, s.xy + R * vec2(0.52, 0.18) * r, s.z) + tap(u_smA, s.xy + R * vec2(0.05, 0.62) * r, s.z) + tap(u_smA, s.xy + R * vec2(-0.71, 0.48) * r, s.z);\n' +
    '  o += tap(u_smA, s.xy + R * vec2(0.18, -0.77) * r, s.z) + tap(u_smA, s.xy + R * vec2(0.93, -0.32) * r, s.z) + tap(u_smA, s.xy + R * vec2(-0.62, -0.74) * r, s.z) + tap(u_smA, s.xy + R * vec2(0.58, 0.79) * r, s.z);\n' +
    '  return mix(o / 8.0, 1.0, smoothstep(0.86, 1.0, e)); }\n' +
    'float shB(vec3 p, vec3 n) {\n' +
    '  if (u_pB.y < 0.5) return 1.0; vec4 q = u_mB * vec4(p + n * 0.7, 1.0); if (q.w < 0.1) return 1.0; vec3 s = q.xyz / q.w; if (max(abs(s.x), abs(s.y)) > 1.0) return 1.0; s = s * 0.5 + 0.5; s.z -= 0.0006;\n' +
    '  float a = h1(gl_FragCoord.yx) * 6.2832, r = u_pB.x * 2.2; mat2 R = mat2(cos(a), sin(a), -sin(a), cos(a)); float o = 0.0;\n' +
    '  o += tap(u_smB, s.xy + R * vec2(-0.33, -0.12) * r, s.z) + tap(u_smB, s.xy + R * vec2(0.52, 0.18) * r, s.z) + tap(u_smB, s.xy + R * vec2(0.05, 0.72) * r, s.z) + tap(u_smB, s.xy + R * vec2(-0.71, 0.48) * r, s.z) + tap(u_smB, s.xy + R * vec2(0.18, -0.87) * r, s.z);\n' +
    '  return o / 5.0; }\n' +
    'float att(vec4 lp, float ty, vec4 ld, vec3 d, float L) { float R = lp.w, k = 1.0 / (1.0 + L * L / (R * R * 0.035)) * (1.0 - smoothstep(R * 0.35, R, L)); if (ty > 1.5) { float c = dot(-d, ld.xyz), e = ld.w; k *= smoothstep(e, mix(e, 1.0, 0.45), c); } return k; }\n' +
    'vec3 skyFog(vec3 dir) { float s = max(dot(dir, u_sunD), 0.0); return mix(u_fogC, u_sfog, 0.18 * pow(s, 2.0) + 0.62 * pow(s, 12.0)); }\n' +
    'vec3 aired(vec3 col, vec3 p) { vec3 v = p - u_eye; float L = length(v); vec3 d = v / max(L, 0.01); float dz = v.z * u_fogP.y, hf = abs(dz) < 0.001 ? 1.0 : (1.0 - exp(-dz)) / dz;\n' +
    '  float f = min(u_fogP.w, 1.0 - exp(-L * u_fogP.x * hf * exp(-max(0.0, u_eye.z - u_fogP.z) * u_fogP.y))); return mix(col, skyFog(d), f); }\n';

  var VS = 'attribute vec3 a_pos; attribute vec3 a_nrm; attribute vec2 a_uv; attribute vec4 a_col; attribute float a_bone;\n' +
    'uniform mat4 u_mvp; uniform mat4 u_B[' + NB + ']; varying vec3 v_p; varying vec3 v_n; varying vec2 v_uv; varying vec4 v_col; varying vec3 v_o; varying float v_w;\n' +
    'void main() {\n' +
    '  float w = floor(a_bone / 256.0), r = a_bone - w * 256.0, b2 = floor(r / 16.0), b1 = r - b2 * 16.0; w /= 255.0;\n' +
    '  mat4 A = u_B[int(b1 + 0.5)]; vec4 p = A * vec4(a_pos, 1.0); vec3 n = mat3(A[0].xyz, A[1].xyz, A[2].xyz) * a_nrm;\n' +
    '  if (w > 0.0) { mat4 C = u_B[int(b2 + 0.5)]; p = mix(p, C * vec4(a_pos, 1.0), w); n = mix(n, mat3(C[0].xyz, C[1].xyz, C[2].xyz) * a_nrm, w); }\n' +
    '  v_p = p.xyz; v_n = n; v_uv = a_uv; v_col = a_col; v_o = a_pos; gl_Position = u_mvp * vec4(p.xyz, 1.0); v_w = gl_Position.w;\n' +
    '}\n';

  // materiales: 1 piel 2 tela 3 pelo 4 cuero 5 metal 6 brillo/ojo 7 sangre/mojado 8 follaje 9 penca 10 pintura de carro
  // 11 mar 12 revoque 13 asfalto mojado 14 ladrillo 15 madera 16 losetas 17 tierra y roca 18 fachada con ventanas 19 calamina 20 vidrio 21 letrero (textura) 22 letrero prendido 23 mancha de sangre 24 empedrado
  var FS = HEAD + LIGHT +
    'uniform sampler2D u_tex; uniform float u_zom; uniform float u_alpha; uniform vec4 u_tint; uniform float u_wet; uniform float u_win; uniform vec3 u_zen;\n' +
    'varying vec3 v_p; varying vec3 v_n; varying vec2 v_uv; varying vec4 v_col; varying vec3 v_o; varying float v_w;\n' +
    'float bw(vec2 q) { return vn(q * 0.9) * 0.55 + vn(q * 2.7) * 0.3 + vn(q * 7.0) * 0.15; }\n' +
    'void main() {\n' +
    '  vec3 n = normalize(v_n), V = u_eye - v_p; float dist = length(V); V /= dist; if (dot(n, V) < 0.0 && u_zom < 1.5) n = -n;\n' +
    '  float em = v_col.a, mat = em < -0.01 ? floor(-em * 10.0 + 0.5) : 0.0, emis = max(em, 0.0), alpha = u_alpha; vec3 base = v_col.rgb, add = vec3(0.0);\n' +
    '  float nearK = 1.0 - smoothstep(130.0, 520.0, dist), g = 14.0, ks = 0.04, wrap = 0.05, mir = 0.0; vec2 q; vec3 T; bool wall = abs(n.z) < 0.6, fol = mat > 7.5 && mat < 9.5;\n' +
    '  if (abs(n.x) > abs(n.y)) { q = vec2(v_p.y, v_p.z); T = vec3(0.0, 1.0, 0.0); } else { q = vec2(v_p.x, v_p.z); T = vec3(1.0, 0.0, 0.0); }\n' +
    '  if (mat > 0.5 && mat < 4.5) {\n' +
    // gente
    '    vec3 o = v_o; float big = vn3(o * 0.42 + 3.0), md = vn3(o * 1.3), fi = vn3(o * 5.0), nk = 1.0 - smoothstep(40.0, 170.0, dist);\n' +
    '    if (mat == 2.0) {\n' +
    '      vec3 k = vec3(o.xy * 1.25, o.z * 0.42) + 11.0; float f1 = vn3(k), f2 = vn3(k + vec3(0.35, 0.0, 0.0)), f3 = vn3(k + vec3(0.0, 0.35, 0.0)); n = normalize(n - vec3(f2 - f1, f3 - f1, (md - 0.5) * 0.25) * 2.1);\n' +
    '      float tw = sin(o.z * 34.0 + o.y * 22.0) * sin(o.y * 34.0 - o.z * 9.0); base *= (0.66 + 0.40 * f1) * (0.90 + 0.2 * fi) * (1.0 + 0.10 * tw * nk); base = mix(base, vec3(dot(base, vec3(0.34, 0.5, 0.16))) * vec3(0.94, 0.88, 0.76), 0.18 + 0.26 * min(u_zom, 1.0)); wrap = 0.2; g = 16.0; ks = 0.05;\n' +
    '    } else if (mat == 1.0) {\n' +
    '      float po = vn3(o * 26.0), p2 = vn3(o * 26.0 + vec3(0.4, 0.0, 0.0)), p3 = vn3(o * 26.0 + vec3(0.0, 0.4, 0.4)), w1 = vn3(o * 9.0), w2 = vn3(o * 9.0 + vec3(0.3)), z1 = min(u_zom, 1.0);\n' +
    '      n = normalize(n + (vec3(p2 - po, p3 - po, po - 0.5) * 0.34 + vec3(w2 - w1) * 0.35 * (0.35 + z1)) * nk);\n' +
    '      base *= 0.80 + 0.20 * md + 0.14 * fi; base = mix(base, base * vec3(1.12, 0.82, 0.74), 0.4 * smoothstep(0.5, 0.8, vn3(o * 2.2 + 9.0)) * (1.0 - z1)); base = mix(base, vec3(dot(base, vec3(0.3, 0.6, 0.1))) * vec3(0.94, 0.95, 0.80), 0.62 * z1);\n' +
    '      float ve = abs(vn3(o * 0.95 + 31.0) - 0.5), v2 = abs(vn3(o * 2.3 + 71.0) - 0.5); base *= 1.0 - 0.50 * z1 * smoothstep(0.045, 0.0, ve) - 0.42 * z1 * smoothstep(0.03, 0.0, v2) * nk; base = mix(base, vec3(0.16, 0.10, 0.15), 0.38 * z1 * smoothstep(0.58, 0.8, vn3(o * 0.8 + 90.0)));\n' +
    '      wrap = 0.35; float we = smoothstep(0.06, 0.16, v_col.r - v_col.g * 1.9); g = mix(mix(26.0, 46.0, po), 80.0, we); ks = 0.16 + 0.16 * smoothstep(0.35, 0.8, md) + 0.55 * we;\n' +
    '    } else if (mat == 3.0) { float hs = vn3(vec3(o.xy * 14.0, o.z * 1.6)); base *= 0.55 + 0.8 * hs; n = normalize(n + (hs - 0.5) * 0.7 * T); g = 40.0; ks = 0.20; wrap = 0.25; }\n' +
    '    else { base *= 0.8 + 0.3 * md; g = 34.0; ks = 0.25; }\n' +
    '    float z0 = min(u_zom, 1.0), gr = smoothstep(0.42, 0.78, big * 0.7 + md * 0.3) * (0.18 + 0.55 * z0); if (mat != 3.0) base = mix(base, vec3(0.17, 0.13, 0.09) * (0.7 + 0.6 * fi), clamp(gr, 0.0, 0.7));\n' +
    '    float bl = z0 * smoothstep(0.665, 0.74, vn3(o * 0.62 + 47.0) * 0.72 + md * 0.28 + 0.03); base = mix(base, vec3(0.17, 0.012, 0.010) * (0.55 + 0.7 * fi), bl * 0.92); if (bl > 0.5) { g = 70.0; ks = 0.6; }\n' +
    '  } else if (mat == 5.0) { float r = vn3(v_o * 0.9) * 0.6 + vn3(v_o * 4.0) * 0.4; base = mix(base, vec3(0.23, 0.11, 0.06), 0.55 * smoothstep(0.55, 0.75, r)); g = 60.0; ks = 0.8 * (1.0 - 0.7 * smoothstep(0.55, 0.75, r)); mir = 0.25; }\n' +
    '  else if (mat == 6.0) { g = 160.0; ks = 1.7; mir = 0.12; } else if (mat == 7.0) { g = 80.0; ks = 0.75; base *= 0.7 + 0.5 * vn3(v_o * 3.0); mir = 0.06; }\n' +
    '  else if (fol) { vec3 k = v_p * 0.85; float l1 = vn3(k), l2 = vn3(k * 2.3 + 7.0), l4 = vn3(k * 5.0); base *= (0.5 + 0.5 * l2 + 0.25 * l4) * mix(0.30, 1.0, smoothstep(0.2, 0.46, l1)); n = normalize(n + (vec3(l2, vn3(k * 2.3 + 19.0), l4) - 0.5) * 1.5); wrap = 0.5; }\n' +
    '  else if (mat == 10.0) { float du = vn3(v_o * 0.35) * 0.6 + vn3(v_o * 1.7) * 0.4, sc = smoothstep(0.72, 0.78, vn(vec2(q.x * 0.25, q.y * 3.0))); base = mix(base, vec3(0.30, 0.26, 0.21), 0.6 * smoothstep(0.38, 0.75, du)); base = mix(base, vec3(0.24, 0.10, 0.05), 0.75 * smoothstep(0.62, 0.72, vn3(v_o * 0.55 + 20.0))); base = mix(base, vec3(0.4), sc * 0.25 * nearK); g = 80.0; ks = 0.6 * (1.0 - 0.7 * du); mir = 0.35 * (1.0 - 0.8 * du); }\n' +
    '  else if (mat == 11.0) {\n' +
    '    vec2 w = v_p.xy * 0.02; float t = u_time * 0.35, fd = 1.0 / (1.0 + dist * 0.0011); vec2 gr = vec2(0.0);\n' +
    '    for (int i = 0; i < 4; i++) { float fi = float(i), k = pow(2.05, fi); vec2 a = w * k + vec2(t * (0.6 + 0.2 * fi), t * 0.45 * (1.0 - 0.6 * fi)); float c0 = vn(a); gr += vec2(vn(a + vec2(0.15, 0.0)) - c0, vn(a + vec2(0.0, 0.15)) - c0) / 0.15 / (1.0 + fi * 0.5); }\n' +
    '    n = normalize(vec3(-gr * 0.34 * fd, 1.0)); float cr = smoothstep(0.62, 0.9, vn(w * 1.4 + vec2(t, 0.0)) * 0.6 + vn(w * 5.0 - t) * 0.4); base = mix(base, vec3(0.34, 0.38, 0.38), 0.45 * cr * fd); g = 140.0; ks = 1.6; mir = 1.0;\n' +
    '  } else if (mat == 12.0 || mat == 14.0) {\n' +
    '    float st = vn(vec2(q.x * 0.33, q.y * 0.045)), big = vn(q * 0.06 + 5.0), pl = vn(q * 0.35), fi = vn(q * 3.1), ff = vn(q * 9.0), hz = v_p.z;\n' +
    '    if (mat == 14.0) { vec2 b = vec2(q.x / 4.0, q.y / 1.5); b.x += 0.5 * mod(floor(b.y), 2.0); vec2 f = fract(b); float id = h1(floor(b)); float mo = 1.0 - smoothstep(0.03, 0.08, min(f.x, 1.0 - f.x)) * smoothstep(0.08, 0.2, min(f.y, 1.0 - f.y)); base *= 0.65 + 0.6 * id; base = mix(base, vec3(0.30, 0.28, 0.25), mo * 0.8); n = normalize(n + T * (f.x < 0.06 ? -0.5 : (f.x > 0.94 ? 0.5 : 0.0)) * nearK + vec3(0.0, 0.0, f.y < 0.14 ? -0.6 : 0.0) * nearK); }\n' +
    '    base *= 0.76 + 0.2 * pl + (fi - 0.5) * 0.18 * nearK + (ff - 0.5) * 0.16 * nearK; base *= 1.0 - 0.48 * smoothstep(0.5, 0.86, st); base = mix(base, vec3(0.30, 0.17, 0.12) * (0.7 + 0.5 * fi), 0.75 * smoothstep(0.70, 0.76, big + 0.10 * pl) * step(mat, 13.0));\n' +
    '    base = mix(base, vec3(0.09, 0.10, 0.07) * (0.7 + 0.6 * fi), 0.75 * smoothstep(26.0, 0.0, hz + 16.0 * (pl - 0.5))); float cr = abs(vn(q * 0.14 + 9.0) - 0.5); base *= 1.0 - 0.55 * nearK * smoothstep(0.012, 0.0, cr);\n' +
    '    float b0 = bw(q), e = 0.12; vec2 gg = vec2(bw(q + vec2(e, 0.0)) - b0, bw(q + vec2(0.0, e)) - b0) / e; if (wall) n = normalize(n - (T * gg.x + vec3(0.0, 0.0, 1.0) * gg.y) * 0.36 * nearK);\n' +
    '  } else if (mat == 13.0 || mat == 16.0 || mat == 24.0) {\n' +
    '    vec2 w = v_p.xy; float big = vn(w * 0.021), md = vn(w * 0.11), fi = vn(w * 5.3), f2 = vn(w * 11.0), jo = 0.0;\n' +
    '    if (mat == 13.0) base *= 0.55 + 0.35 * md + 0.5 * fi * nearK * 0.6 + (f2 - 0.5) * 0.45 * nearK;\n' +
    '    else if (mat == 16.0) { vec2 b = w / 7.0, f = fract(b); float id = h1(floor(b)); jo = 1.0 - smoothstep(0.012, 0.035, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y))); base *= (0.62 + 0.36 * id) * (0.85 + 0.3 * fi * nearK); base = mix(base, vec3(0.05, 0.05, 0.045), jo * 0.85); if (id > 0.93) base *= 0.35; }\n' +
    '    else { vec2 b = w / vec2(3.4, 2.6); b.x += 0.5 * mod(floor(b.y), 2.0); vec2 f = fract(b) - 0.5; float id = h1(floor(b)), r = length(f * vec2(1.0, 0.95)); jo = smoothstep(0.36, 0.5, max(abs(f.x), abs(f.y)) * 0.55 + r * 0.45); base *= 0.6 + 0.6 * id; base = mix(base, vec3(0.05, 0.05, 0.04), jo); n = normalize(n + vec3(f * 1.1, 0.0) * nearK); }\n' +
    '    float cr = abs(vn(w * 0.085 + 3.0) + 0.35 * vn(w * 0.4) - 0.68); base = mix(base, vec3(0.05, 0.05, 0.04), 0.8 * smoothstep(0.014, 0.0, cr) * (0.4 + 0.6 * nearK)); base = mix(base, vec3(0.19, 0.155, 0.11) * (0.75 + 0.5 * md), 0.55 * smoothstep(0.56, 0.8, big + 0.22 * (md - 0.5)));\n' +
    '    float e = 0.18, b0 = bw(w * 0.8) + fi * 0.2; vec2 gg = vec2(bw((w + vec2(e, 0.0)) * 0.8) + vn((w + vec2(e, 0.0)) * 5.3) * 0.2 - b0, bw((w + vec2(0.0, e)) * 0.8) + vn((w + vec2(0.0, e)) * 5.3) * 0.2 - b0) / e;\n' +
    '    float pud = u_wet * smoothstep(0.56, 0.68, vn(w * 0.017 + 11.0) + 0.18 * (md - 0.5)); base *= 1.0 - 0.6 * smoothstep(0.0, 0.6, pud) - 0.22 * u_wet; n = normalize(n - vec3(gg, 0.0) * 0.26 * nearK * (1.0 - pud));\n' +
    '    if (pud > 0.01) { float rp = (vn(w * 0.7 + u_time * 0.35) - 0.5) * 0.03 * pud; n = normalize(mix(n, vec3(rp, -rp, 1.0), pud)); } g = mix(18.0, 170.0, pud); ks = mix(0.05 + 0.25 * u_wet, 1.4, pud); mir = pud + 0.10 * u_wet;\n' +
    '  } else if (mat == 15.0) { float pk = floor(q.x / 2.6), id = h1(vec2(pk, 3.0)); vec2 u = wall ? vec2(q.x, q.y) : vec2(v_p.y, v_p.x); pk = floor(u.x / 2.6); id = h1(vec2(pk, 3.0)); float f = fract(u.x / 2.6), gn = vn(vec2(u.x * 5.0, u.y * 0.22 + id * 50.0)), g2 = vn(vec2(u.x * 16.0, u.y * 0.6)); base *= (0.55 + 0.45 * id) * (0.65 + 0.5 * gn + 0.2 * g2 * nearK); base *= mix(0.22, 1.0, smoothstep(0.0, 0.05, min(f, 1.0 - f))); g = 30.0; ks = 0.14; n = normalize(n + T * (gn - 0.5) * 0.3 * nearK); }\n' +
    '  else if (mat == 17.0) { vec2 w = v_p.xy + v_p.z * 0.7; float a = vn(w * 0.045), b = vn(w * 0.22), c = vn(w * 1.3), d = vn(w * 5.0); base *= 0.5 + 0.45 * a + 0.35 * b + 0.25 * (c - 0.5) + 0.3 * (d - 0.5) * nearK; float b0 = bw(w * 0.4); n = normalize(n - vec3(vn(w * 0.4 + 0.2) - vn(w * 0.4 - 0.2), vn(w * 0.9 + 0.2) - vn(w * 0.9 - 0.2), 0.0) * 0.9 + (vec3(c, d, b0) - 0.5) * 0.35 * nearK); }\n' +
    '  else if (mat == 18.0) {\n' +
    '    if (wall) {\n' +
    '      vec2 cs = vec2(max(v_uv.x, 20.0), max(v_uv.y, 20.0)), c = q / cs, f = fract(c); vec2 id = floor(c) + floor(abs(n.x) > abs(n.y) ? v_o.x : v_o.y) * 0.013; float r = h1(id), r2 = h1(id + 17.0), wx = smoothstep(0.17, 0.19, f.x) * smoothstep(0.83, 0.81, f.x) * smoothstep(0.24, 0.27, f.y) * smoothstep(0.86, 0.83, f.y);\n' +
    '      float st = vn(vec2(q.x * 0.2, q.y * 0.03)), pl = vn(q * 0.2); base *= (0.72 + 0.3 * pl) * (1.0 - 0.4 * smoothstep(0.5, 0.85, st)); vec3 gl = vec3(0.018, 0.024, 0.03); float mu = max(1.0 - smoothstep(0.0, 0.03, abs(f.x - 0.5)), 1.0 - smoothstep(0.0, 0.025, abs(f.y - 0.62)));\n' +
    '      float on = step(1.0 - u_win, r); vec3 lc = r2 < 0.12 ? vec3(0.35, 0.6, 0.9) : (r2 < 0.2 ? vec3(0.9, 0.25, 0.12) : mix(vec3(1.0, 0.62, 0.28), vec3(1.0, 0.78, 0.5), r2)); lc *= (0.35 + 0.9 * r2) * (0.55 + 0.6 * smoothstep(0.2, 0.7, f.y)) * (r2 > 0.9 ? step(0.25, vn(vec2(u_time * 9.0, r * 90.0))) : 1.0); lc *= mix(1.0, 0.35, step(0.55, h1(id + 5.0)) * step(f.x, 0.52));\n' +
    '      base = mix(base, mix(gl, base * 0.5, mu * 0.7), wx); add += lc * on * wx * (1.0 - mu * 0.8) * 1.15; if (wx > 0.5) { g = 90.0; ks = 0.7; mir = 0.28; }\n' +
    '      base *= 1.0 - 0.45 * (1.0 - wx) * smoothstep(0.2, 0.26, f.y) * smoothstep(0.32, 0.26, f.y);\n' +
    '    } else base *= 0.6 + 0.5 * vn(v_p.xy * 0.2);\n' +
    '  } else if (mat == 19.0) { float c = sin(q.x * 3.2), rr = vn(vec2(q.x * 0.35, q.y * 0.09)) * 0.65 + vn(q * 1.4) * 0.35; if (wall) n = normalize(n + T * cos(q.x * 3.2) * 0.75 * nearK); base *= 0.7 + 0.2 * c * nearK + 0.2 * vn(q * 3.0); base = mix(base, vec3(0.24, 0.10, 0.045) * (0.6 + 0.8 * vn(q * 2.0)), smoothstep(0.46, 0.66, rr)); g = 34.0; ks = 0.35; }\n' +
    '  else if (mat == 20.0) { base *= 0.6; g = 150.0; ks = 1.2; mir = 0.8; }\n' +
    '  else if (mat == 21.0 || mat == 22.0) { vec4 t = texture2D(u_tex, v_uv); if (t.a < 0.4) discard; float d = vn(v_uv * 40.0) * 0.5 + vn(v_uv * 9.0) * 0.5; base = t.rgb * t.rgb * v_col.rgb; base *= 1.0 - 0.5 * smoothstep(0.5, 0.8, d); if (mat == 22.0) { add += base * 1.7; base *= 0.2; } }\n' +
    '  else if (mat == 23.0) { vec2 c = v_uv * 2.0 - 1.0; float r = length(c) + 0.55 * (vn(v_p.xy * 0.28) - 0.5) + 0.25 * (vn(v_p.xy * 1.3) - 0.5); if (r > 0.75) discard; base = mix(vec3(0.12, 0.004, 0.006), vec3(0.045, 0.004, 0.004), smoothstep(0.3, 0.75, r)); g = 170.0; ks = 1.5; mir = 0.22; n = vec3(0.0, 0.0, 1.0); }\n' +
    '  else base *= 0.82 + 0.3 * vn3(v_o * 2.4);\n' +
    '  if (u_zom > 1.5) { gl_FragColor = enc(aired(vec3(0.004), v_p)); gl_FragColor.a = alpha; return; }\n' +   // silueta
    // luz
    '  float ndl = dot(n, u_sunD), sh = shA(v_p, n), fo = (mat > 0.5 && mat < 4.5) ? 1.0 : mix(0.55, 1.0, smoothstep(0.0, 10.0, v_p.z));\n' +
    '  vec3 dif = mix(u_gndA, u_skyA, 0.5 + 0.5 * n.z) * fo + u_sunC * sh * max(0.0, (ndl + wrap) / (1.0 + wrap)), spc = u_sunC * sh * pow(max(dot(n, normalize(u_sunD + V)), 0.0), g) * step(0.0, ndl), sss = vec3(0.0);\n' +
    '  if (mat == 1.0) sss += u_sunC * sh * (1.0 - abs(ndl)) * 0.35;\n' +
    '  for (int i = 0; i < ' + NL + '; i++) { if (u_lc[i].w < 0.5) continue; vec3 d = u_lp[i].xyz - v_p; float L = length(d); if (L > u_lp[i].w) continue; d /= max(L, 0.01); float k = att(u_lp[i], u_lc[i].w, u_ld[i], d, L); if (k < 0.0005) continue; float nl = dot(n, d); if (i == 0) k *= shB(v_p, n);\n' +
    '    dif += u_lc[i].rgb * k * max(0.0, (nl + wrap) / (1.0 + wrap)); spc += u_lc[i].rgb * k * pow(max(dot(n, normalize(d + V)), 0.0), g) * step(0.0, nl); if (mat == 1.0) sss += u_lc[i].rgb * k * (1.0 - abs(nl)) * 0.35; if (fol) dif += u_lc[i].rgb * k * 0.4 * max(0.0, -nl); }\n' +
    '  vec3 c = base * dif; if (mat == 1.0) c += base * vec3(0.85, 0.20, 0.12) * sss * (u_zom > 0.5 ? 0.35 : 1.0);\n' +
    '  float fr = pow(1.0 - max(dot(n, V), 0.0), 4.0); c += (mat == 5.0 ? base * 1.4 + 0.12 : vec3(1.0)) * ks * spc;\n' +
    '  if (mat > 0.5 && mat < 4.5) c += (u_skyA * 0.45 + u_sfog * u_sunC * 0.3 * sh * pow(max(0.0, -dot(V, u_sunD)), 3.0)) * fr * 0.8;\n' +
    '  if (mir > 0.0) { vec3 R = reflect(-V, n); vec3 rc = mix(skyFog(R), mix(u_skyA, u_zen, 0.5), smoothstep(0.02, 0.55, abs(R.z))); float fm = (mat == 11.0 ? 0.03 : 0.05) + 0.95 * pow(1.0 - max(dot(V, n), 0.0), 4.0); c = mix(c, rc, clamp(mir * fm, 0.0, 0.9)); }\n' +
    '  c += add + base * emis * 3.2; c = mix(c, u_tint.rgb * dot(c, vec3(0.35, 0.45, 0.2)) * 1.6, u_tint.a);\n' +
    '  gl_FragColor = enc(aired(c, v_p)); gl_FragColor.a = alpha;\n' +
    '}\n';

  var VQ = 'attribute vec2 a_pos; varying vec2 v_uv; void main() { v_uv = a_pos * 0.5 + 0.5; gl_Position = vec4(a_pos, 0.0, 1.0); }\n';
  var FSKY = HEAD + LIGHT +
    'varying vec2 v_uv; uniform vec3 u_f; uniform vec3 u_r; uniform vec3 u_u; uniform vec2 u_tan; uniform vec3 u_zen; uniform vec4 u_sky;\n' +   // u_sky: noche, nubes, cerros, tamaño del disco
    'float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + 17.0; a *= 0.5; } return s; }\n' +
    'float ridge(float a, float k, float s) { return vn(vec2(a * k, s)) * 0.6 + vn(vec2(a * k * 2.7, s + 4.0)) * 0.27 + vn(vec2(a * k * 8.0, s + 9.0)) * 0.13; }\n' +
    'void main() {\n' +
    '  vec2 q = (v_uv * 2.0 - 1.0) * u_tan; vec3 d = normalize(u_f + u_r * q.x + u_u * q.y); float s = max(dot(d, u_sunD), 0.0), z = max(d.z, 0.0), nt = u_sky.x;\n' +
    '  vec3 hz = skyFog(d), c = mix(hz, u_zen, pow(smoothstep(0.0, 0.75, z), 0.7)); c += u_sfog * (0.30 * pow(s, 6.0) + 0.5 * pow(s, 60.0)) * (1.0 - 0.6 * nt);\n' +
    '  if (d.z > 0.01) {\n' +
    '    vec2 cp = d.xy / (d.z + 0.11) * 1.15 + vec2(u_time * 0.012, u_time * 0.007); float f1 = fbm(cp), f2 = fbm(cp * 1.9 + f1 * 1.6 + 3.0), cov = smoothstep(0.62 - u_sky.y * 0.3, 0.92 - u_sky.y * 0.3, f1 * 0.62 + f2 * 0.42);\n' +
    '    float lit = clamp(fbm(cp * 1.9 + f1 * 1.6 + 3.0 + u_sunD.xy * 0.22) - f2 + 0.5, 0.0, 1.0); vec3 cc = mix(mix(u_skyA, u_fogC, 0.45) * (0.45 + 0.5 * f2), u_sfog * 1.02 + u_sunC * 0.12, (1.0 - lit) * (0.16 + 0.80 * pow(s, 2.0)));\n' +
    '    c = mix(c, cc, cov * 0.92 * smoothstep(0.01, 0.16, d.z));\n' +
    '    if (nt > 0.4) { vec2 sp = d.xy / (d.z + 0.35) * 190.0; float st = step(0.9972, h1(floor(sp))) * smoothstep(0.5, 0.1, length(fract(sp) - 0.5)); c += vec3(0.8, 0.88, 1.0) * st * nt * 0.7 * (1.0 - cov) * smoothstep(0.05, 0.3, d.z); }\n' +
    '    float ds = 0.9994 - 0.0012 * u_sky.w, dk = smoothstep(ds, ds + 0.00012, dot(d, u_sunD)); vec3 dc = nt > 0.6 ? vec3(0.80, 0.84, 0.90) * (0.6 + 0.5 * vn(q * 60.0) + 0.2 * vn(q * 160.0)) : u_sfog * 2.6; c = mix(c, dc, dk * (1.0 - cov * 0.7) * step(0.01, u_sky.w));\n' +
    '  }\n' +
    '  float a = atan(d.y, d.x), e = d.z / max(length(d.xy), 0.001); vec3 hc = mix(u_skyA, u_gndA, 0.7) * 0.5;\n' +
    '  if (u_sky.z > 0.0) { float r1 = (0.05 + 0.19 * ridge(a, 1.4, 2.0)) * u_sky.z, r2 = (0.02 + 0.14 * ridge(a, 2.2, 7.0)) * u_sky.z; c = mix(c, mix(hc, hz, 0.75), smoothstep(0.0, 0.004, r1 - e)); c = mix(c, mix(hc, hz, 0.5), smoothstep(0.0, 0.004, r2 - e));\n' +
    '    if (nt > 0.3 && e < r2 && e > 0.0) { vec2 lp = vec2(a * 260.0, e * 300.0); float w = step(0.965, h1(floor(lp))) * smoothstep(0.5, 0.15, length(fract(lp) - 0.5)); c += vec3(1.0, 0.62, 0.28) * w * nt * 0.4; } }\n' +
    '  c = mix(c, hz, smoothstep(0.045, -0.01, e) * 0.85); gl_FragColor = enc(c);\n' +
    '}\n';
  var FSM = 'precision mediump float; varying vec4 v_col; void main() { gl_FragColor = vec4(1.0); }\n';
  var VPT = 'attribute vec4 a_pos; attribute vec4 a_col; uniform mat4 u_mvp; uniform float u_px; varying vec4 v_c; void main() { gl_Position = u_mvp * vec4(a_pos.xyz, 1.0); gl_PointSize = clamp(a_pos.w * u_px / max(gl_Position.w, 1.0), 1.0, 256.0); v_c = a_col; }\n';
  var FPT = 'precision mediump float; varying vec4 v_c; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(v_c.rgb, v_c.a * pow(max(0.0, 1.0 - d), 2.0)); }\n';
  var DEPTH = 'uniform sampler2D u_dep; uniform vec2 u_nf; float lin(float d) { float z = d * 2.0 - 1.0; return 2.0 * u_nf.x * u_nf.y / (u_nf.y + u_nf.x - z * (u_nf.y - u_nf.x)); }\n';
  var FAO = HEAD + DEPTH + 'uniform vec2 u_ts; uniform float u_th; uniform float u_asp; uniform float u_r; uniform vec3 u_K[12]; varying vec2 v_uv;\n' +
    'vec3 vp(vec2 uv) { float z = lin(texture2D(u_dep, uv).r); vec2 nd = uv * 2.0 - 1.0; return vec3(nd.x * z * u_th * u_asp, nd.y * z * u_th, -z); }\n' +
    'void main() {\n' +
    '  float d0 = texture2D(u_dep, v_uv).r; if (d0 > 0.99999) { gl_FragColor = vec4(1.0); return; } vec3 P0 = vp(v_uv); if (-P0.z > 900.0) { gl_FragColor = vec4(1.0); return; }\n' +
    '  vec3 px = vp(v_uv + vec2(u_ts.x, 0.0)), nx = vp(v_uv - vec2(u_ts.x, 0.0)), py = vp(v_uv + vec2(0.0, u_ts.y)), ny = vp(v_uv - vec2(0.0, u_ts.y));\n' +
    '  vec3 dx = abs(px.z - P0.z) < abs(nx.z - P0.z) ? px - P0 : P0 - nx, dy = abs(py.z - P0.z) < abs(ny.z - P0.z) ? py - P0 : P0 - ny; vec3 N = normalize(cross(dx, dy)); if (dot(N, -P0) < 0.0) N = -N;\n' +
    '  vec2 g = mod(gl_FragCoord.xy, 4.0); float a = (g.x * 4.0 + g.y) * 2.39996, r = u_r * clamp(-P0.z / 60.0, 0.25, 2.2); vec3 rv = vec3(cos(a), sin(a), 0.37), T = normalize(rv - N * dot(rv, N)), B = cross(N, T); float occ = 0.0;\n' +
    '  for (int i = 0; i < 12; i++) { vec3 sp = P0 + (T * u_K[i].x + B * u_K[i].y + N * u_K[i].z) * r; vec2 su = vec2(sp.x / (-sp.z * u_th * u_asp), sp.y / (-sp.z * u_th)) * 0.5 + 0.5; float sz = lin(texture2D(u_dep, su).r); occ += (sz < -sp.z - (0.12 + 0.006 * (-P0.z)) ? 1.0 : 0.0) * smoothstep(0.0, 1.0, r / max(0.001, abs(-P0.z - sz))); }\n' +
    '  gl_FragColor = vec4(vec3(1.0 - occ / 12.0), 1.0);\n}\n';
  // niebla con volumen: la luz de los postes, la linterna y la luna en el aire, con sombras
  var FVO = HEAD + LIGHT + DEPTH + 'varying vec2 v_uv; uniform vec3 u_f; uniform vec3 u_r; uniform vec3 u_u; uniform vec2 u_tan; uniform vec3 u_vol;\n' +   // u_vol: fuerza, altura (px) en que cae, fuerza del sol
    'void main() {\n' +
    '  vec2 q = (v_uv * 2.0 - 1.0) * u_tan; vec3 dv = u_f + u_r * q.x + u_u * q.y; float z = min(lin(texture2D(u_dep, v_uv).r), 780.0), j = h1(gl_FragCoord.xy + fract(u_time) * 91.0); vec3 S = vec3(0.0); float st = z / 14.0;\n' +
    '  vec3 up = vec3(0.0); for (int k = 0; k < 14; k++) {\n' +
    '    float t = (float(k) + j) * st; vec3 p = u_eye + dv * t; float n = vn(p.xy * 0.018 + vec2(u_time * 0.12, p.z * 0.03)) * 0.65 + vn(p.xz * 0.05 - u_time * 0.1) * 0.35, de = (0.35 + 1.3 * smoothstep(0.25, 0.8, n)) * (0.30 + 0.9 * exp(-max(p.z, 0.0) / u_vol.y)) * exp(-t * 0.0016);\n' +
    '    vec3 c = u_vol.z > 0.0 ? u_sunC * u_vol.z * shA(p, up) : vec3(0.0);\n' +
    '    for (int i = 0; i < ' + NL + '; i++) { if (u_lc[i].w < 0.5) continue; vec3 d = u_lp[i].xyz - p; float L = length(d); if (L > u_lp[i].w) continue; d /= max(L, 0.01); float a = att(u_lp[i], u_lc[i].w, u_ld[i], d, L); if (i == 0) a *= shB(p, up); c += u_lc[i].rgb * a; }\n' +
    '    S += c * de; }\n' +
    '  gl_FragColor = enc(S * st * u_vol.x * 0.0011);\n}\n';
  var FBR = HEAD + 'uniform sampler2D u_col; uniform vec2 u_ts; uniform float u_th; varying vec2 v_uv;\n' +
    'void main() { vec3 c = 0.25 * (dec(texture2D(u_col, v_uv + u_ts * vec2(-1.0, -1.0))) + dec(texture2D(u_col, v_uv + u_ts * vec2(1.0, -1.0))) + dec(texture2D(u_col, v_uv + u_ts * vec2(-1.0, 1.0))) + dec(texture2D(u_col, v_uv + u_ts * vec2(1.0, 1.0)))); float m = max(c.r, max(c.g, c.b)); gl_FragColor = enc(c * smoothstep(u_th, u_th + 0.6, m)); }\n';
  var FBL = HEAD + 'uniform sampler2D u_src; uniform vec2 u_dir; varying vec2 v_uv; void main() { vec3 c = dec(texture2D(u_src, v_uv)) * 0.2270; c += (dec(texture2D(u_src, v_uv + u_dir * 1.3846)) + dec(texture2D(u_src, v_uv - u_dir * 1.3846))) * 0.3162; c += (dec(texture2D(u_src, v_uv + u_dir * 3.2308)) + dec(texture2D(u_src, v_uv - u_dir * 3.2308))) * 0.0703; gl_FragColor = enc(c); }\n';
  // junta la niebla con volumen y desenfoca lo que no está en foco
  var FDF = HEAD + DEPTH + 'uniform sampler2D u_col; uniform sampler2D u_vo; uniform sampler2D u_ao; uniform vec2 u_ts; uniform vec2 u_ats; uniform float u_aoK; uniform vec3 u_foc; varying vec2 v_uv;\n' +   // u_foc: distancia, apertura, tope (px)
    'float coc(vec2 uv) { float z = lin(texture2D(u_dep, uv).r); return min(u_foc.z, abs(1.0 / u_foc.x - 1.0 / z) * u_foc.x * u_foc.y); }\n' +
    'void main() {\n' +
    '  vec3 c = dec(texture2D(u_col, v_uv)); float r = coc(v_uv), w = 1.0;\n' +
    '  if (u_foc.y > 0.0) { float a0 = h1(gl_FragCoord.xy) * 6.2832; for (int i = 0; i < 20; i++) { float fi = float(i) + 0.5, rr = sqrt(fi / 20.0) * u_foc.z, a = fi * 2.39996 + a0 * 0.15; vec2 o = vec2(cos(a), sin(a)) * rr; float cs = coc(v_uv + o * u_ts), k = smoothstep(rr - 1.0, rr + 1.0, max(min(cs, r * 1.4), cs * step(r, cs) * 0.0 + min(cs, r))); c += dec(texture2D(u_col, v_uv + o * u_ts)) * k; w += k; } c /= w; }\n' +
    '  if (u_aoK > 0.0) { float ao = 0.0; for (int i = -1; i <= 2; i++) for (int j = -1; j <= 2; j++) ao += texture2D(u_ao, v_uv + (vec2(float(i), float(j)) - 0.5) * u_ats).r; c *= mix(1.0, ao / 16.0, u_aoK); }\n' +
    '  c += dec(texture2D(u_vo, v_uv)); gl_FragColor = enc(c);\n}\n';
  var FCO = HEAD + 'uniform sampler2D u_col; uniform sampler2D u_bloom; uniform float u_bk; uniform float u_expo; uniform float u_sat; uniform float u_ca; uniform float u_time; uniform float u_grain; uniform float u_vig; uniform vec3 u_shT; uniform vec3 u_hiT; uniform float u_fade; varying vec2 v_uv;\n' +
    'vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }\n' +
    'void main() { vec2 q = v_uv - 0.5; float r2 = dot(q, q); vec2 o = q * r2 * u_ca * 8.0; vec3 c = vec3(dec(texture2D(u_col, v_uv + o)).r, dec(texture2D(u_col, v_uv)).g, dec(texture2D(u_col, v_uv - o)).b);\n' +
    '  c += dec(texture2D(u_bloom, v_uv)) * u_bk; c = aces(c * u_expo); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, u_sat); c *= mix(u_shT, u_hiT, smoothstep(0.04, 0.6, l));\n' +
    '  float gr = h1(gl_FragCoord.xy + fract(u_time) * 517.0) - 0.5, g2 = vn(gl_FragCoord.xy * 0.55 + fract(u_time * 1.7) * 300.0) - 0.5; c += (gr * 0.7 + g2 * 0.6) * u_grain * (1.0 - 0.6 * l); c = mix(vec3(l * 0.0 + 0.012, 0.014, 0.018) * 0.6 + c * 0.985, c, 0.4);\n' +
    '  c *= (1.0 - u_vig * smoothstep(0.12, 0.62, r2 * 1.25)) * u_fade; gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }\n';
  var FFX = 'precision highp float; uniform sampler2D u_src; uniform vec2 u_ts; varying vec2 v_uv; float lm(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }\n' +
    'void main() { vec3 a = texture2D(u_src, v_uv + vec2(-1.0, -1.0) * u_ts).rgb, b = texture2D(u_src, v_uv + vec2(1.0, -1.0) * u_ts).rgb, e = texture2D(u_src, v_uv + vec2(-1.0, 1.0) * u_ts).rgb, f = texture2D(u_src, v_uv + u_ts).rgb, m = texture2D(u_src, v_uv).rgb;\n' +
    '  float A = lm(a), B = lm(b), E = lm(e), F = lm(f), K = lm(m), mn = min(K, min(min(A, B), min(E, F))), mx = max(K, max(max(A, B), max(E, F))); vec2 d = vec2(-((A + B) - (E + F)), ((A + E) - (B + F))); float rd = max((A + B + E + F) * 0.03125, 0.0078125), rc = 1.0 / (min(abs(d.x), abs(d.y)) + rd); d = clamp(d * rc, vec2(-8.0), vec2(8.0)) * u_ts;\n' +
    '  vec3 X = 0.5 * (texture2D(u_src, v_uv + d * (1.0 / 3.0 - 0.5)).rgb + texture2D(u_src, v_uv + d * (2.0 / 3.0 - 0.5)).rgb), Y = X * 0.5 + 0.25 * (texture2D(u_src, v_uv + d * -0.5).rgb + texture2D(u_src, v_uv + d * 0.5).rgb); float l = lm(Y); gl_FragColor = vec4((l < mn || l > mx) ? X : Y, 1.0); }\n';

  /* =====================================================================================================
   *  WebGL: contexto propio, programas, lienzos
   * ===================================================================================================== */
  var cv = null, gl = null, DX = null, U32 = null, failed = '', PR = null, quad = null, PP = { w: 0, h: 0 }, SA = null, SB = null, white = null, ptBuf = null, soft = null;
  var AOK = (function () { var o = []; for (var i = 0; i < 12; i++) { var a = i * 2.39996, r = Math.sqrt((i + 0.5) / 12), z = 0.25 + 0.75 * ((i * 7) % 12) / 11, k = 0.25 + 0.75 * Math.pow((i + 1) / 12, 2); var x = Math.cos(a) * r, y = Math.sin(a) * r, l = Math.hypot(x, y, z); o.push(x / l * k, y / l * k, z / l * k); } return new Float32Array(o); })();
  var forced = null; try { var mq = /[?&]film=([01])/.exec(window.location.search); if (mq) forced = mq[1] === '1'; } catch (e) { /* nada */ }
  function level() { try { var s = ACH.postfx && ACH.postfx.stats ? ACH.postfx.stats() : null; return s && s.chosen ? s.chosen : 'alto'; } catch (e) { return 'alto'; } }
  // ¿se pueden hacer películas en 3D aquí? (sin GPU de verdad la película iría a saltos: se queda el dibujo 2D)
  function ok() {
    if (forced === false || !P.on || failed || !ACH.humanos3d || !ACH.film.guion) return false;
    if (level() === 'clasico' && !forced) return false;
    if (!ctx()) return false;
    return !(soft && !forced);
  }
  function ctx() {
    if (gl) return gl; if (failed) return null;
    try {
      cv = document.createElement('canvas'); cv.className = 'film-cv'; cv.width = 960; cv.height = 540;
      var o = { antialias: false, alpha: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' };
      gl = ACH.gl2 ? ACH.gl2.context(cv, o) : cv.getContext('webgl', o) || cv.getContext('experimental-webgl', o);
      if (!gl) { failed = 'sin WebGL'; return null; }
      cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); failed = 'contexto perdido'; hide(); });
      DX = gl.getExtension('WEBGL_depth_texture'); U32 = gl.getExtension('OES_element_index_uint');
      if (!DX || !gl.getExtension('OES_standard_derivatives')) { failed = 'sin extensiones'; gl = null; return null; }
      var d = gl.getExtension('WEBGL_debug_renderer_info'), r = String(d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); soft = /swiftshader|llvmpipe|software|basic render|softpipe/i.test(r);
    } catch (e) { failed = String(e && e.message || e); gl = null; return null; }
    return gl;
  }
  function comp(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }
  function prog(vs, fs, at) {
    var p = gl.createProgram(), a = comp(gl.VERTEX_SHADER, vs), b = comp(gl.FRAGMENT_SHADER, fs); gl.attachShader(p, a); gl.attachShader(p, b); at.forEach(function (n, i) { gl.bindAttribLocation(p, i, n); }); gl.linkProgram(p);
    return { p: p, a: a, b: b, U: null, n: at.length };
  }
  function ready(r) {   // los uniformes, recién cuando se usa (así los programas se compilan en paralelo)
    if (r.U) return r.U; if (!gl.getProgramParameter(r.p, gl.LINK_STATUS)) throw new Error('película: ' + (gl.getShaderInfoLog(r.b) || gl.getShaderInfoLog(r.a) || gl.getProgramInfoLog(r.p)));
    var U = r.U = {}, n = gl.getProgramParameter(r.p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var nm = gl.getActiveUniform(r.p, i).name.replace(/\[0\]$/, ''); U[nm] = gl.getUniformLocation(r.p, nm); } return U;
  }
  function build() {
    if (PR) return; var A = ['a_pos', 'a_nrm', 'a_uv', 'a_col', 'a_bone'], q = ['a_pos'];
    PR = { M: prog(VS, FS, A), sm: prog(VS, FSM, A), sky: prog(VQ, FSKY, q), pt: prog(VPT, FPT, ['a_pos', 'a_col']), ao: prog(VQ, FAO, q), vo: prog(VQ, FVO, q), br: prog(VQ, FBR, q), bl: prog(VQ, FBL, q), df: prog(VQ, FDF, q), co: prog(VQ, FCO, q), fx: prog(VQ, FFX, q) };
    quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW); ptBuf = gl.createBuffer();
    white = tex(1, 1, gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
  }
  function tex(w, h, f) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); return t; }
  function dtex(w, h) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); return t; }
  function fbo(t, d) { var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); if (d) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('fbo'); } return f; }
  function targets(w, h) {
    if (PP.w === w && PP.h === h) return;
    for (var k in PP) if (PP[k] && typeof PP[k] === 'object') { if (/^f/.test(k)) gl.deleteFramebuffer(PP[k]); else gl.deleteTexture(PP[k]); }
    PP = { w: w, h: h, hw: Math.max(1, w >> 1), hh: Math.max(1, h >> 1), qw: Math.max(1, w >> 2), qh: Math.max(1, h >> 2) };
    PP.col = tex(w, h, gl.LINEAR); PP.dep = dtex(w, h); PP.f0 = fbo(PP.col, PP.dep); PP.ao = tex(PP.hw, PP.hh, gl.LINEAR); PP.fao = fbo(PP.ao);
    PP.v1 = tex(PP.qw, PP.qh, gl.LINEAR); PP.fv1 = fbo(PP.v1); PP.v2 = tex(PP.qw, PP.qh, gl.LINEAR); PP.fv2 = fbo(PP.v2); PP.b1 = tex(PP.qw, PP.qh, gl.LINEAR); PP.fb1 = fbo(PP.b1); PP.b2 = tex(PP.qw, PP.qh, gl.LINEAR); PP.fb2 = fbo(PP.b2);
    PP.c2 = tex(w, h, gl.LINEAR); PP.fc2 = fbo(PP.c2); PP.out = tex(w, h, gl.LINEAR); PP.fout = fbo(PP.out);
  }
  function smap(n) { var c = tex(n, n, gl.NEAREST), t = dtex(n, n), f = fbo(c, t); return { n: n, t: t, f: f, m: new Float32Array(16), on: 0 }; }
  function dq() { gl.bindBuffer(gl.ARRAY_BUFFER, quad); for (var a = 1; a < 5; a++) gl.disableVertexAttribArray(a); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 6); STAT.draws++; }
  function pass(r, f, w, h, tx, set) { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); gl.useProgram(r.p); var U = ready(r), k = 0; for (var n in tx) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, tx[n]); if (U[n]) gl.uniform1i(U[n], k); k++; } if (set) set(U); dq(); }

  /* ---------------- mallas ---------------- */
  var bufs = [];
  function mbuf(m) {
    if (m._f) return m._f; if (!m.n) return null;
    var b = { v: gl.createBuffer(), i: null, t: 0, tx: null }; gl.bindBuffer(gl.ARRAY_BUFFER, b.v); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW);
    if (m.idx) { b.i = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW); b.t = m.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT; }
    if (m.tex) { b.tx = tex(1, 1, gl.LINEAR); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m.tex); }
    m._f = b; bufs.push(m); return b;
  }
  function free() { bufs.forEach(function (m) { var b = m._f; if (!b) return; gl.deleteBuffer(b.v); if (b.i) gl.deleteBuffer(b.i); if (b.tx) gl.deleteTexture(b.tx); m._f = null; }); bufs = []; }
  var I16 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  function dm(U, m, mats) {
    var b = mbuf(m); if (!b) return; gl.uniformMatrix4fv(U.u_B, false, mats || I16); if (U.u_tex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, b.tx || white); }
    gl.bindBuffer(gl.ARRAY_BUFFER, b.v); var o = 0; [3, 3, 2, 4, 1].forEach(function (n, i) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, FL * 4, o * 4); o += n; });
    if (b.i) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.i); gl.drawElements(gl.TRIANGLES, m.ni, b.t, 0); } else gl.drawArrays(gl.TRIANGLES, 0, m.n); STAT.draws++; STAT.tris += (m.idx ? m.ni : m.n) / 3;
  }
  // items: {mesh, mats, atts, zom, alpha, tint, shadow, noA}
  function items(U, L, shadow) {
    for (var i = 0; i < L.length; i++) {
      var it = L[i]; if (!it || !it.mesh || it.hide) continue; if (shadow && it.shadow === false) continue;
      if (!shadow) { var a = it.alpha === undefined ? 1 : it.alpha; if (a < 0.02) continue; gl.uniform1f(U.u_zom, it.sil ? 2 : (it.zom || 0)); gl.uniform1f(U.u_alpha, a); var t = it.tint; gl.uniform4f(U.u_tint, t ? t[0] : 1, t ? t[1] : 1, t ? t[2] : 1, t ? t[3] : 0); if (a < 0.995) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); } }
      dm(U, it.mesh, it.mats); if (it.atts) for (var k = 0; k < it.atts.length; k++) if (it.atts[k] && it.atts[k].mesh) dm(U, it.atts[k].mesh, it.atts[k].mats);
      if (!shadow && it.alpha < 0.995) gl.disable(gl.BLEND);
    }
  }

  /* ---------------- cámara ---------------- */
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function nrm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function persp(m, E, f, r, u, th, asp, n, fa) {
    var sx = 1 / (th * asp), sy = 1 / th, A = (fa + n) / (fa - n), B = -2 * fa * n / (fa - n);
    var R = [[sx * r[0], sx * r[1], sx * r[2], -sx * dot(r, E)], [sy * u[0], sy * u[1], sy * u[2], -sy * dot(u, E)], [A * f[0], A * f[1], A * f[2], -A * dot(f, E) + B], [f[0], f[1], f[2], -dot(f, E)]];
    for (var c = 0; c < 4; c++) for (var k = 0; k < 4; k++) m[c * 4 + k] = R[k][c]; return m;
  }
  function basis(f, roll) {   // derecha = (−sen, cos) de la dirección (y crece al sur)
    var r = nrm([-f[1], f[0], 0]); if (!isFinite(r[0]) || Math.hypot(f[0], f[1]) < 1e-4) r = [0, 1, 0]; var u = cross(f, r); u = [-u[0], -u[1], -u[2]]; if (u[2] < 0) u = [-u[0], -u[1], -u[2]];
    var c = Math.cos(roll || 0), s = Math.sin(roll || 0); return { r: [r[0] * c + u[0] * s, r[1] * c + u[1] * s, r[2] * c + u[2] * s], u: [u[0] * c - r[0] * s, u[1] * c - r[1] * s, u[2] * c - r[2] * s] };
  }
  var C = { mvp: new Float32Array(16) };

  /* ---------------- dibujar un plano ----------------
     S = { cam: {eye, at, roll, fov, focus, ap}, env, lights: [...], items: [...], pts: [[x, y, z, tamaño, r, g, b, a]…], fx: {fade, expo, …} } (metros) */
  var STAT = { frames: 0, draws: 0, tris: 0, ms: 0 }, LP = new Float32Array(NL * 4), LC = new Float32Array(NL * 4), LD = new Float32Array(NL * 4), T0 = 0;
  function setLight(U, E, t) {
    function v3(n, a) { if (U[n]) gl.uniform3f(U[n], a[0], a[1], a[2]); }
    v3('u_eye', C.eye); v3('u_sunD', E.dir); v3('u_sunC', E.sun); v3('u_skyA', E.sky); v3('u_gndA', E.gnd); v3('u_fogC', E.fog); v3('u_sfog', E.sfog); v3('u_zen', E.zen);
    if (U.u_fogP) gl.uniform4f(U.u_fogP, E.fogD / M, E.fogH / M, 0, E.fogMax); if (U.u_time) gl.uniform1f(U.u_time, t % 1000);
    if (U.u_lp) gl.uniform4fv(U.u_lp, LP); if (U.u_lc) gl.uniform4fv(U.u_lc, LC); if (U.u_ld) gl.uniform4fv(U.u_ld, LD);
    if (U.u_smA) { gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, SA.t); gl.uniform1i(U.u_smA, 4); gl.uniformMatrix4fv(U.u_mA, false, SA.m); gl.uniform2f(U.u_pA, 1 / SA.n, SA.on); }
    if (U.u_smB) { gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, SB.t); gl.uniform1i(U.u_smB, 5); gl.uniformMatrix4fv(U.u_mB, false, SB.m); gl.uniform2f(U.u_pB, 1 / SB.n, SB.on); }
  }
  function shadow(S, m, L) {
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.f); gl.viewport(0, 0, S.n, S.n); gl.colorMask(false, false, false, false); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.8, 3);
    gl.useProgram(PR.sm.p); var U = ready(PR.sm); gl.uniformMatrix4fv(U.u_mvp, false, m); items(U, L, true); gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true);
  }
  function paint(S, t) {
    build(); if (!SA) { SA = smap(P.shadowA); SB = smap(P.shadowB); }
    var E = S.env, fx = S.fx || {}, cam = S.cam, w = cv.width, h = cv.height, i; targets(w, h); STAT.draws = 0; STAT.tris = 0;
    var eye = cam.eye.map(function (x) { return x * M; }), at = cam.at.map(function (x) { return x * M; }), f = nrm([at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]]), b = basis(f, cam.roll);
    C.eye = eye; C.f = f; C.r = b.r; C.u = b.u; C.th = Math.tan((cam.fov || 40) * DEG / 2); C.asp = w / h; C.near = (cam.near || 0.12) * M; C.far = (cam.far || 400) * M; persp(C.mvp, eye, f, b.r, b.u, C.th, C.asp, C.near, C.far);
    // luces: la 0 es la que hace sombra (si es un foco)
    LC.fill(0); var Ls = S.lights || []; for (i = 0; i < NL && i < Ls.length; i++) { var l = Ls[i], k = l.k === undefined ? 1 : l.k; if (k <= 0.001) continue; LP.set([l.p[0] * M, l.p[1] * M, l.p[2] * M, (l.r || 14) * M], i * 4); LC.set([l.c[0] * k, l.c[1] * k, l.c[2] * k, l.at ? 2 : 1], i * 4); if (l.at) { var ld = nrm([l.at[0] - l.p[0], l.at[1] - l.p[1], l.at[2] - l.p[2]]); LD.set([ld[0], ld[1], ld[2], Math.cos((l.ang || 24) * DEG)], i * 4); } }
    gl.disable(gl.CULL_FACE); gl.disable(gl.STENCIL_TEST); gl.disable(gl.SCISSOR_TEST); gl.depthFunc(gl.LEQUAL);
    var d = E.dir, sunOn = Math.max(E.sun[0], E.sun[1], E.sun[2]) > 0.01;
    if (sunOn) {
      var R = (E.shR || 26) * M, ff = [-d[0], -d[1], -d[2]], bs = basis(ff, 0), ce = S.shAt ? S.shAt.map(function (x) { return x * M; }) : [eye[0] + f[0] * R * 0.6, eye[1] + f[1] * R * 0.6, 20], tx = 2 * R / SA.n, D = 1500, m = SA.m;
      var cr = Math.round(dot(ce, bs.r) / tx) * tx, cu = Math.round(dot(ce, bs.u) / tx) * tx, cf = dot(ce, ff); [[bs.r, R, cr], [bs.u, R, cu], [ff, D, cf]].forEach(function (q, k2) { m[k2] = q[0][0] / q[1]; m[4 + k2] = q[0][1] / q[1]; m[8 + k2] = q[0][2] / q[1]; m[12 + k2] = -q[2] / q[1]; }); m[3] = m[7] = m[11] = 0; m[15] = 1;
      shadow(SA, m, S.items); SA.on = 1;
    } else SA.on = 0;
    if (Ls[0] && Ls[0].at && LC[3] > 1.5) {
      var p0 = [LP[0], LP[1], LP[2]], f0 = [LD[0], LD[1], LD[2]], b0 = basis(f0, 0); persp(SB.m, p0, f0, b0.r, b0.u, Math.tan((Ls[0].ang || 24) * DEG * 1.04), 1, 3, LP[3] * 1.05); shadow(SB, SB.m, S.items); SB.on = 1;
    } else SB.on = 0;
    // cuadro
    gl.bindFramebuffer(gl.FRAMEBUFFER, PP.f0); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    function rays(U) { gl.uniform3f(U.u_f, f[0], f[1], f[2]); gl.uniform3f(U.u_r, b.r[0], b.r[1], b.r[2]); gl.uniform3f(U.u_u, b.u[0], b.u[1], b.u[2]); gl.uniform2f(U.u_tan, C.th * C.asp, C.th); }
    var U; if (!E.inside) { gl.useProgram(PR.sky.p); U = ready(PR.sky); setLight(U, E, t); rays(U); gl.uniform4f(U.u_sky, E.nt, E.clouds, E.hills, E.disc); dq(); }
    gl.enable(gl.DEPTH_TEST); gl.useProgram(PR.M.p); U = ready(PR.M); setLight(U, E, t); gl.uniformMatrix4fv(U.u_mvp, false, C.mvp); gl.uniform1i(U.u_tex, 0); gl.uniform1f(U.u_wet, E.wet); gl.uniform1f(U.u_win, E.win); items(U, S.items, false);
    air(S, E, t);
    // posproceso
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(false); var nf = function (U) { gl.uniform2f(U.u_nf, C.near, C.far); }, ao = Q.ao;
    if (ao) pass(PR.ao, PP.fao, PP.hw, PP.hh, { u_dep: PP.dep }, function (U) { nf(U); gl.uniform2f(U.u_ts, 1 / w, 1 / h); gl.uniform1f(U.u_th, C.th); gl.uniform1f(U.u_asp, C.asp); gl.uniform1f(U.u_r, P.aoR); gl.uniform3fv(U.u_K, AOK); });
    if (Q.vol && E.vol > 0) {
      pass(PR.vo, PP.fv1, PP.qw, PP.qh, { u_dep: PP.dep }, function (U) { nf(U); setLight(U, E, t); rays(U); gl.uniform3f(U.u_vol, E.vol, (E.volH || 5) * M, E.volSun); });
      pass(PR.bl, PP.fv2, PP.qw, PP.qh, { u_src: PP.v1 }, function (U) { gl.uniform2f(U.u_dir, 1 / PP.qw, 0); }); pass(PR.bl, PP.fv1, PP.qw, PP.qh, { u_src: PP.v2 }, function (U) { gl.uniform2f(U.u_dir, 0, 1 / PP.qh); });
    } else { gl.bindFramebuffer(gl.FRAMEBUFFER, PP.fv1); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    var foc = (cam.focus || 4) * M, ap = Q.dof ? (cam.ap === undefined ? 5 : cam.ap) * h / 540 : 0;
    pass(PR.df, PP.fc2, w, h, { u_col: PP.col, u_dep: PP.dep, u_vo: PP.v1, u_ao: PP.ao }, function (U) { nf(U); gl.uniform2f(U.u_ts, 1 / w, 1 / h); gl.uniform2f(U.u_ats, 1 / PP.hw, 1 / PP.hh); gl.uniform1f(U.u_aoK, ao ? P.ao : 0); gl.uniform3f(U.u_foc, foc, ap, Math.max(0.5, Math.min(ap * 1.6, 11 * h / 540))); });
    pass(PR.br, PP.fb1, PP.qw, PP.qh, { u_col: PP.c2 }, function (U) { gl.uniform2f(U.u_ts, 1 / w, 1 / h); gl.uniform1f(U.u_th, E.bth); });
    for (i = 0; i < 3; i++) { pass(PR.bl, PP.fb2, PP.qw, PP.qh, { u_src: PP.b1 }, function (U) { gl.uniform2f(U.u_dir, (1 + i * 1.3) / PP.qw, 0); }); pass(PR.bl, PP.fb1, PP.qw, PP.qh, { u_src: PP.b2 }, function (U) { gl.uniform2f(U.u_dir, 0, (1 + i * 1.3) / PP.qh); }); }
    pass(PR.co, PP.fout, w, h, { u_col: PP.c2, u_bloom: PP.b1 }, function (U) { gl.uniform1f(U.u_bk, P.bloom); gl.uniform1f(U.u_expo, E.expo * (fx.expo === undefined ? 1 : fx.expo)); gl.uniform1f(U.u_sat, E.sat); gl.uniform1f(U.u_ca, 0.004 + (fx.ca || 0)); gl.uniform1f(U.u_time, t % 100); gl.uniform1f(U.u_grain, calm() ? 0.01 : P.grain * (fx.grain || 1)); gl.uniform1f(U.u_vig, E.vig); gl.uniform3f(U.u_shT, E.shT[0], E.shT[1], E.shT[2]); gl.uniform3f(U.u_hiT, E.hiT[0], E.hiT[1], E.hiT[2]); gl.uniform1f(U.u_fade, fx.fade === undefined ? 1 : fx.fade); });
    pass(PR.fx, null, w, h, { u_src: PP.out }, function (U) { gl.uniform2f(U.u_ts, 1 / w, 1 / h); }); gl.depthMask(true); for (i = 0; i < 6; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null); }
  }
  // lo que flota: ceniza y polvo, chispas, halos de los focos, ojos que brillan
  var PT = new Float32Array(8 * 700);
  function hs(a, b) { var x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); }
  function air(S, E, t) {
    var o = 0, i, U; function put(x, y, z, s, r, g, b, a) { if (o + 8 > PT.length) return; PT[o++] = x; PT[o++] = y; PT[o++] = z; PT[o++] = s; PT[o++] = r; PT[o++] = g; PT[o++] = b; PT[o++] = a; }
    function flush(add) { if (!o) return; gl.useProgram(PR.pt.p); U = ready(PR.pt); gl.uniformMatrix4fv(U.u_mvp, false, C.mvp); gl.uniform1f(U.u_px, PP.h / (2 * C.th)); gl.blendFunc(gl.SRC_ALPHA, add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); gl.bindBuffer(gl.ARRAY_BUFFER, ptBuf); gl.bufferData(gl.ARRAY_BUFFER, PT.subarray(0, o), gl.STREAM_DRAW); for (var a = 0; a < 5; a++) gl.disableVertexAttribArray(a); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16); gl.drawArrays(gl.POINTS, 0, o / 8); STAT.draws++; o = 0; }
    gl.enable(gl.BLEND); gl.depthMask(false); var bx = 190, e = C.eye, n = E.motes === undefined ? 150 : E.motes;
    (S.pts || []).forEach(function (p) { if (!p[8]) put(p[0] * M, p[1] * M, p[2] * M, p[3] * M, p[4], p[5], p[6], p[7]); });
    (S.lights || []).forEach(function (l) { if (l.halo) put(l.p[0] * M, l.p[1] * M, l.p[2] * M, l.halo * M, l.c[0] * 0.4, l.c[1] * 0.4, l.c[2] * 0.4, Math.min(1, (l.k === undefined ? 1 : l.k) * 0.5)); });
    flush(true);
    var mc = E.moteC || [E.fog[0] * 1.6 + 0.03, E.fog[1] * 1.6 + 0.03, E.fog[2] * 1.6 + 0.03];
    for (i = 0; i < n; i++) {   // ceniza que cae despacio
      var a1 = hs(i, 1), a2 = hs(i, 2), a3 = hs(i, 3), sx = a1 * bx + t * (4 + 6 * a3) + Math.sin(t * 0.7 + i) * 4, sy = a2 * bx + Math.sin(t * 0.5 + i * 2) * 5, z = ((a3 * 90 - t * (1.6 + 2 * a1)) % 90 + 90) % 90;
      var x = e[0] - bx / 2 + ((sx - e[0]) % bx + bx * 1.5) % bx, y = e[1] - bx / 2 + ((sy - e[1]) % bx + bx * 1.5) % bx, dd = Math.hypot(x - e[0], y - e[1], z - e[2]);
      put(x, y, z, 0.34 + 0.34 * a1, Math.sqrt(mc[0]), Math.sqrt(mc[1]), Math.sqrt(mc[2]), 0.55 * ss(6, 22, dd) * (1 - ss(70, 95, dd)));
    }
    (S.pts || []).forEach(function (p) { if (p[8]) put(p[0] * M, p[1] * M, p[2] * M, p[3] * M, p[4], p[5], p[6], p[7]); });
    flush(false); gl.depthMask(true); gl.disable(gl.BLEND);
  }

  /* =====================================================================================================
   *  LA CAJA: el lienzo 3D va debajo del lienzo 2D de la película
   * ===================================================================================================== */
  var box = null, over = null, shown = false, last = 0;
  function css() { if (document.getElementById('film-css')) return; var s = document.createElement('style'); s.id = 'film-css'; s.textContent = '.film-cv{position:absolute;left:0;top:0;width:100%;height:100%;display:none;background:#000}.film-on>.film-cv{display:block}' +
    '.film-on .dsp-lab,.film-on .chz-lab,.film-on .brf-lab{transform:none;transition:opacity 1.1s ease}.film-on .dsp-lab.on,.film-on .chz-lab.on,.film-on .brf-lab.on{transform:none}' +
    '.film-on .dsp-lab b,.film-on .chz-lab b,.film-on .brf-lab b{background:none;border:0;box-shadow:none;padding:0;color:#e8dfcc;font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif;font-weight:400;letter-spacing:.24em;text-shadow:0 0 .5em #000,0 1px 2px #000}' +
    '.film-on .dsp-lab i,.film-on .chz-lab i,.film-on .brf-lab i{color:#b7a88c;font-family:Georgia,"Times New Roman",serif;font-style:italic;text-shadow:0 0 .5em #000,0 1px 2px #000}' +
    'html.film3d.film3d .cm-labtag,html.film3d.film3d .cm-lab.hot .cm-labtag{background:none!important;border:0!important;box-shadow:none!important;color:#d9cdb4!important;font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif!important;font-weight:400;letter-spacing:.22em;text-shadow:0 0 .5em #000,0 1px 2px #000!important;--r:0deg}' +
    'html.film3d.film3d .cm-lab.hot .cm-labtag{color:#f0b45a!important}html.film3d.film3d .cm-lab::after{width:1px;margin-left:1px;background:#d9cdb4}' +
    'html.film3d.film3d .dlgx{background:linear-gradient(0deg,rgba(4,5,5,.82),rgba(4,5,5,.42) 20%,transparent 38%)!important;justify-content:center!important}' +
    'html.film3d.film3d .dlgx-row{flex-direction:column!important;align-items:center!important;gap:calc(var(--u)*2)!important;width:100%;margin:0 auto}html.film3d.film3d .dlgx-por{margin:0!important}html.film3d.film3d .dlgx-frame{display:none!important}' +
    'html.film3d.film3d .dlgx-name,html.film3d.film3d #introWho{position:static!important;transform:none!important;background:none!important;border:0!important;box-shadow:none!important;padding:0!important;color:#d59a4a!important;font:500 calc(var(--u)*7.5)/1 "Barlow Condensed","Arial Narrow",Arial,sans-serif!important;letter-spacing:.2em!important;text-shadow:0 1px 3px #000!important}' +
    'html.film3d.film3d .chicha.dlg{flex:none!important;width:min(calc(var(--u)*400),92%)!important;max-width:none!important;min-height:calc(var(--u)*30)!important;margin:0!important;padding:0 calc(var(--u)*12) calc(var(--u)*6)!important;background:none!important;border:0!important;border-image:none!important;outline:0!important;box-shadow:none!important;transform:none!important;text-align:center}' +
    'html.film3d.film3d .chicha.dlg::before,html.film3d.film3d .chicha.dlg::after{content:none!important}html.film3d.film3d .dlgx-txt,html.film3d.film3d #introText{color:#ece4d3!important;font:400 calc(var(--u)*12)/1.25 "Barlow Condensed","Arial Narrow",Arial,sans-serif!important;text-shadow:0 0 .4em #000,0 1px 2px #000!important}html.film3d.film3d .dlgx-next{color:#ece4d3!important}' +
    'html.film3d:lang(ja) .dlgx-txt{font-family:"Barlow Condensed","DotGothic16",sans-serif!important}'; (document.head || document.documentElement).appendChild(s); }
  function open(parent, canvas2d) {
    if (!ok()) return false; css();
    try { build(); } catch (e) { fail(e); return false; }
    box = parent; over = canvas2d; parent.insertBefore(cv, canvas2d); shown = false; last = 0; Q.n = 0; Q.avg = 16; Q.slow = 0;
    var co = window.getComputedStyle(canvas2d); if (co.zIndex !== 'auto') cv.style.zIndex = String(+co.zIndex); else cv.style.zIndex = '';
    fit(); return true;
  }
  function fit() {   // el mismo rectángulo que el lienzo 2D, a la resolución de la pantalla (tope P.maxW) por la escala automática
    if (!box || !over) return; var r = over.getBoundingClientRect(), pr = box.getBoundingClientRect(), dpr = Math.min(1.5, window.devicePixelRatio || 1);
    var kx = box.offsetWidth ? pr.width / box.offsetWidth : 1; cv.style.left = ((r.left - pr.left) / kx) + 'px'; cv.style.top = ((r.top - pr.top) / kx) + 'px'; cv.style.width = (r.width / kx) + 'px'; cv.style.height = (r.height / kx) + 'px';
    var w = Math.max(320, Math.min(P.maxW, r.width * dpr)) * Q.scale * (level() === 'medio' ? 0.8 : 1), h = w * (r.height || 9) / (r.width || 16); w = Math.round(w); h = Math.round(h); if (Math.abs(cv.width - w) > 1 || Math.abs(cv.height - h) > 1) { cv.width = w; cv.height = h; }
  }
  function show() { if (box && !shown) { shown = true; box.classList.add('film-on'); document.documentElement.classList.add('film3d'); } }
  function hide() { if (box && shown) { shown = false; box.classList.remove('film-on'); document.documentElement.classList.remove('film3d'); } }
  function close() { hide(); if (cv && cv.parentNode) cv.parentNode.removeChild(cv); box = over = null; if (gl) { free(); if (ACH.film.guion && ACH.film.guion.drop) ACH.film.guion.drop(); } }
  function fail(e) { failed = String(e && e.message || e); console.warn('[ACHORADO] película: ' + failed); hide(); }
  // resolución y efectos según el ritmo real; si ni así, la película sigue en 2D (solo esta visita: no toca lo de la primera persona)
  function pace(t0) {
    var ms = last ? t0 - last : 16; last = t0; if (!Q.auto || forced || ms > 700 || document.visibilityState === 'hidden') return;
    Q.avg += (Math.min(ms, 160) - Q.avg) * 0.1; Q.n++; if (Q.n < 24) return;
    if (Q.avg > 27 && Q.lv < 5) { Q.lv++; Q.n = 0; Q.scale = [1, 0.85, 0.72, 0.6, 0.5, 0.42][Q.lv]; Q.dof = Q.lv < 3 ? 1 : 0; Q.ao = Q.lv < 4 ? 1 : 0; Q.vol = Q.lv < 5 ? 1 : 0; }
    else if (Q.avg > 95 && Q.lv >= 5) { failed = 'lento'; console.info('[ACHORADO] película: lento → 2D'); hide(); }
  }
  /* un cuadro. S = plano (ver paint) o null. true = dibujado: el 2D solo pone los letreros encima */
  function draw(S, t) {
    if (!box || failed || !S) { hide(); return false; }
    var t0 = performance.now(); pace(t0); if (failed) return false;
    try { fit(); paint(S, t); } catch (e) { fail(e); return false; }
    STAT.ms = performance.now() - t0; STAT.frames++; show(); return true;
  }

  /* ---------------- luz de cada escena ---------------- */
  var ENVS = {
    noche: { sun: [0.20, 0.28, 0.44], sky: [0.050, 0.070, 0.110], gnd: [0.018, 0.020, 0.026], fog: [0.022, 0.032, 0.050], sfog: [0.085, 0.120, 0.180], zen: [0.006, 0.010, 0.026], el: 38, az: 215, nt: 1, clouds: 0.55, hills: 1, disc: 1, win: 0.16, expo: 1.62, sat: 0.80, shT: [0.84, 0.98, 1.10], hiT: [1.06, 1.0, 0.90] },
    ocaso: { sun: [1.25, 0.46, 0.15], sky: [0.120, 0.105, 0.150], gnd: [0.055, 0.040, 0.040], fog: [0.120, 0.082, 0.088], sfog: [0.85, 0.34, 0.12], zen: [0.045, 0.042, 0.095], el: 7, az: 200, nt: 0.45, clouds: 0.9, hills: 1, disc: 2, win: 0.12, expo: 1.26, sat: 0.86, shT: [0.86, 0.96, 1.08], hiT: [1.07, 0.99, 0.90] },
    gris: { sun: [0.30, 0.31, 0.31], sky: [0.26, 0.29, 0.31], gnd: [0.10, 0.10, 0.09], fog: [0.25, 0.275, 0.285], sfog: [0.36, 0.37, 0.36], zen: [0.16, 0.18, 0.20], el: 52, az: 230, nt: 0, clouds: 1.4, hills: 0.7, disc: 0, win: 0.05, expo: 1.06, sat: 0.62, shT: [0.88, 1.0, 1.04], hiT: [1.0, 1.0, 0.95] },
    dentro: { sun: [0, 0, 0], sky: [0.030, 0.030, 0.040], gnd: [0.020, 0.018, 0.018], fog: [0.014, 0.013, 0.018], sfog: [0.03, 0.025, 0.02], zen: [0, 0, 0], el: 60, az: 200, nt: 1, clouds: 0, hills: 0, disc: 0, win: 0, expo: 2.0, sat: 0.86, inside: true, shT: [0.88, 0.98, 1.08], hiT: [1.07, 1.0, 0.90] }
  };
  function env(name, o) {
    var B = ENVS[name] || ENVS.noche, E = { fogD: 0.022, fogH: 0.10, fogMax: 0.96, vol: 1, volH: 5, volSun: 0.35, wet: 0.75, vig: 0.78, bth: 0.85, inside: false, shR: 26 }, k; for (k in B) E[k] = B[k]; if (o) for (k in o) E[k] = o[k];
    E.dir = [Math.cos(E.az * DEG) * Math.cos(E.el * DEG), Math.sin(E.az * DEG) * Math.cos(E.el * DEG), Math.sin(E.el * DEG)]; return E;
  }

  ACH.film = { P: P, Q: Q, M: M, ok: ok, open: open, close: close, draw: draw, env: env, ENVS: ENVS, guion: null, util: { clamp: clamp, lerp: lerp, ss: ss, calm: calm, nrm: nrm, cross: cross, dot: dot, hs: hs },
    isOpen: function () { return !!box; }, canvas: function () { return cv; }, retry: function () { if (failed === 'lento') failed = ''; }, force: function (b) { forced = b; },
    stats: function () { return { ok: ok(), failed: failed, soft: soft, lv: Q.lv, avg: +Q.avg.toFixed(1), size: [PP.w, PP.h], draws: STAT.draws, tris: Math.round(STAT.tris), ms: +STAT.ms.toFixed(1), frames: STAT.frames }; } };
})();
