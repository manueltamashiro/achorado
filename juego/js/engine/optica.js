/* ACHORADO — js/engine/optica.js → ACH.optica: LA ÓPTICA del dibujo realista (agreste.js). Contrato: AGRESTE.md «La óptica»
 *
 * agreste.js dibuja el mundo; aquí está lo que lo vuelve una fotografía:
 *   · luz LINEAL y de alto rango (RGBA16F; sin esa extensión, 8 bits con curva): el sol es unas seis veces más fuerte que la sombra;
 *   · materiales físicos (GGX + reflejo del cielo) y micro-texturas de asfalto, concreto, tierra, ladrillo, tarrajeo y metal horneadas UNA vez en la tarjeta gráfica;
 *   · luz que rebota y oclusión en pantalla, reflejos de lo que se ve en charcos y vidrios, luz en el aire (sol, postes, linterna);
 *   · antialias temporal: suma los cuadros anteriores (cámara reproyectada), así lo que era grano queda liso;
 *   · el ojo que se acostumbra a la luz, resplandor de lente en cinco tamaños y curva de película (ACES).
 * Todo son pases de pantalla: ninguna regla del juego depende de esto. Cada efecto tiene su interruptor por escalón (TIERS de agreste.js).
 * API: ACH.optica = { P, LIB, defs(gl), hdr(), targets(X, w, h, need), mats(X), jitter(...), resolve(X, cam, o), reset(), stats() } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};

  var P = {
    ao: 0.95, gi: 1.0, giR: 46,                 // oclusión, luz que rebota, hasta dónde busca (px de mundo: 16 = 1 m)
    ssr: 1, vol: 0.58, lampAir: 1.0,             // reflejos en pantalla, luz del sol en el aire, halo de los postes
    taa: 0.09, sharp: 0.38,                     // cuánto entra del cuadro nuevo, nitidez al final
    bloom: 0.055, key: 0.32, adapt: 0.62, expo: 1.08, speed: 1.7,   // resplandor, gris medio, cuánto se acostumbra el ojo, exposición, rapidez
    sat: 1.14, grain: 0.012, vign: 0.19, ca: 0.0010,
    dbg: 0                                      // 1 = oclusión, 2 = rebote, 3 = luz en el aire, 4 = sin suma temporal
  };

  /* ---------------- biblioteca GLSL: la incluye cada sombreador de agreste.js ---------------- */
  var LIB =
    // los colores del arte vienen en sRGB; la luz se suma en lineal
    'vec3 lin(vec3 c) { c = max(c, 0.0); return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }\n' +
    '#ifdef HDR\n' +
    'vec4 OUT(vec3 c, float a) { return vec4(min(c, 60.0), a); }\n' +
    'vec3 DEC(vec3 c) { return c; }\n' +
    '#else\n' +
    'vec4 OUT(vec3 c, float a) { return vec4(sqrt(clamp(c, 0.0, 6.0) / 6.0), a); }\n' +
    'vec3 DEC(vec3 c) { return c * c * 6.0; }\n' +
    '#endif\n' +
    'float LUM(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }\n' +
    'float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }\n' +
    // brillo del sol (GGX). La luz va sin dividir por π en lo difuso: aquí se compensa
    'vec3 ggx(vec3 n, vec3 V, vec3 L, float ro, vec3 F0) {\n' +
    '  float nl = dot(n, L); if (nl <= 0.0) return vec3(0.0);\n' +
    '  vec3 h = normalize(L + V); float nh = max(dot(n, h), 0.0), nv = max(dot(n, V), 0.04), lh = max(dot(L, h), 0.0), a = max(ro * ro, 0.004), a2 = a * a;\n' +
    '  float d = nh * nh * (a2 - 1.0) + 1.0, D = a2 / max(d * d, 1e-6), k = a * 0.5, G = 0.25 / ((nl * (1.0 - k) + k) * (nv * (1.0 - k) + k));\n' +
    '  return (F0 + (1.0 - F0) * pow(1.0 - lh, 5.0)) * min(D * G * nl, 24.0);\n' +
    '}\n' +
    // cuánto refleja el entorno un material (aproximación de Karis)
    'vec3 envF(vec3 F0, float ro, float nv) {\n' +
    '  vec4 r = ro * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04); float a = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y;\n' +
    '  vec2 ab = vec2(-1.04, 1.04) * a + r.zw; return F0 * ab.x + ab.y;\n' +
    '}\n';

  /* ---------------- alto rango ---------------- */
  var HF = null, hdrOk = null, hdrGL = null, ANI = null;
  function hdr(gl) {
    if (hdrOk !== null && hdrGL === gl) return hdrOk;
    hdrGL = gl; hdrOk = false; HF = gl.getExtension('OES_texture_half_float'); gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('WEBGL_color_buffer_float');
    ANI = gl.getExtension('EXT_texture_filter_anisotropic') || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
    if (HF && gl.getExtension('OES_texture_half_float_linear')) {
      var t = tex(gl, 4, 4, gl.LINEAR, true), f = fbo(gl, t); hdrOk = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(t);
    }
    return hdrOk;
  }
  function defs(gl) { return hdr(gl) ? '#define HDR 1\n' : ''; }
  function tex(gl, w, h, filter, half) {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, half ? HF.HALF_FLOAT_OES : gl.UNSIGNED_BYTE, null);
    return t;
  }
  function fbo(gl, t) { var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; }
  function T2(gl, w, h, half, filter) { var t = tex(gl, w, h, filter || gl.LINEAR, half); return { t: t, f: fbo(gl, t), w: w, h: h }; }
  function kill(gl, q) { if (q) { gl.deleteTexture(q.t); gl.deleteFramebuffer(q.f); } }

  /* ---------------- materiales, hechos en la tarjeta y repetidos sin costura. rg = relieve, b = claro u oscuro (0,5 = igual), a = aspereza o máscara:
     0 asfalto (con grietas selladas con brea), 1 concreto, 2 tierra: a = aspereza;
     3 ladrillo (4 ladrillos × 16 hiladas de 24 × 9 cm, juntas de 1 cm): a = mortero;
     4 tarrajeo pintado (grano, piel de naranja, llana, rajaduras finas): a = pintura que se descascara;
     5 metal pintado (cepillado, rayones, abolladuras): a = óxido. AGRESTE.md «Superficies» ---------------- */
  var FS_MAT =
    'uniform float u_kind; uniform float u_n; varying vec2 v_uv;\n' +
    'float hp(vec2 i, float p) { i = mod(i, p); vec3 q = fract(vec3(i.xyx) * vec3(0.1031, 0.1030, 0.0973) + u_kind * 0.17); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\n' +
    'float vp(vec2 p, float k) { p *= k; vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(hp(i, k), hp(i + vec2(1.0, 0.0), k), f.x), mix(hp(i + vec2(0.0, 1.0), k), hp(i + vec2(1.0, 1.0), k), f.x), f.y); }\n' +
    'float fb(vec2 p, float k) { return vp(p, k) * 0.5 + vp(p + 0.31, k * 2.0) * 0.26 + vp(p + 0.67, k * 4.0) * 0.15 + vp(p + 0.13, k * 8.0) * 0.09; }\n' +
    // ruido estirado (k distinto en x y en y), también sin costura: el cepillado y los rayones del metal
    'float vpa(vec2 p, vec2 k) { p *= k; vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 j = mod(i + 1.0, k); i = mod(i, k); return mix(mix(hp(i, 4096.0), hp(vec2(j.x, i.y), 4096.0), f.x), mix(hp(vec2(i.x, j.y), 4096.0), hp(j, 4096.0), f.x), f.y); }\n' +
    // piedritas: (distancia al borde, número de la piedra)
    'vec2 cell(vec2 p, float k) { p *= k; vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0, id = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), o = vec2(hp(i + g, k), hp(i + g + 71.0, k)); float d = length(g + o - f); if (d < a) { b = a; a = d; id = hp(i + g + 37.0, k); } else if (d < b) b = d; } return vec2(b - a, id); }\n' +
    // x = altura, y = tono, z = aspereza
    'vec3 S(vec2 p) {\n' +
    '  if (u_kind < 0.5) {\n' +
    '    vec2 c = cell(p, 84.0), d = cell(p + 0.4, 190.0); float w = fb(p, 7.0), up = step(0.30, c.y), s = smoothstep(0.03, 0.30, c.x) * up * (0.55 + 0.45 * c.y), s2 = smoothstep(0.04, 0.32, d.x) * (0.4 + 0.6 * d.y);\n' +
    '    float bare = smoothstep(0.34, 0.62, w);\n' +
    // grietas selladas con brea: una culebra negra, lisa y apenas alzada que brilla con el sol
    '    float sc = abs(fb(p + 0.71, 3.0) - 0.5), tar = smoothstep(0.011, 0.005, sc + 0.010 * (vp(p, 90.0) - 0.5)) * smoothstep(0.56, 0.68, vp(p + 0.3, 4.0)) * 0.55;\n' +
    '    vec3 o = vec3(mix(s2 * 0.34, max(s * 0.95, s2 * 0.45), bare) + w * 0.30, 0.34 + 0.20 * s * (0.4 + 1.2 * c.y) * bare + 0.12 * s2 * d.y + 0.16 * (w - 0.5), 0.94 - 0.20 * s * bare - 0.08 * (1.0 - w));\n' +
    '    return mix(o, vec3(0.62 + 0.02 * w, 0.10 + 0.04 * w, 0.30), tar);\n' +
    '  }\n' +
    '  if (u_kind < 1.5) {\n' +
    '    float a = fb(p, 5.0), b = fb(p + 0.5, 34.0), g = vp(p, 210.0), tr = vp(vec2(p.x + a * 0.02, p.y), 9.0) * 0.5 + 0.5 * vp(vec2(p.x * 1.0, p.y) + b * 0.004, 63.0); vec2 c = cell(p, 58.0); float pit = smoothstep(0.80, 0.86, c.y) * smoothstep(0.24, 0.52, c.x + 0.15 * b);\n' +
    '    float cr = abs(fb(p + 0.21, 4.0) - 0.5), ck = smoothstep(0.006, 0.0, cr) * smoothstep(0.45, 0.6, vp(p, 6.0));\n' +
    '    return vec3(a * 0.55 + b * 0.36 + g * 0.12 + tr * 0.12 - pit * 0.42 - ck * 0.4, 0.44 + 0.16 * (a - 0.5) + 0.13 * (b - 0.5) + 0.07 * (g - 0.5) - pit * 0.16 - ck * 0.16, 0.84 + 0.14 * (b - 0.5) + 0.05 * pit);\n' +
    '  }\n' +
    '  if (u_kind > 2.5 && u_kind < 3.5) {\n' +   // ladrillo: canto gastado, desportilladuras, poros, ladrillos más cocidos o más crudos; mortero arenoso hundido
    '    vec2 b = vec2(p.x * 4.0, p.y * 16.0); float row = floor(b.y); b.x += 0.5 * mod(row, 2.0); vec2 id = vec2(mod(floor(b.x), 4.0), row), f = fract(b);\n' +
    '    float r1 = hp(id, 64.0), r2 = hp(id + 13.0, 64.0), r3 = hp(id + 29.0, 64.0); vec2 e = min(f, 1.0 - f) * vec2(24.0, 9.4);\n' +   // distancia al borde, en cm
    '    float ch = (fb(p, 24.0) - 0.5) * 1.2 + (vp(p + 0.2, 96.0) - 0.5) * 0.6, d = min(e.x, e.y) - 0.55 + ch * (0.5 + 0.9 * r3);\n' +
    '    float face = smoothstep(0.0, 0.9, d), mort = 1.0 - smoothstep(-0.15, 0.25, d); vec2 c = cell(p, 150.0); float pit = smoothstep(0.86, 0.9, c.y) * smoothstep(0.02, 0.25, c.x);\n' +
    '    float gr = vp(p, 220.0), sand = vp(p + 0.5, 380.0), hb = 0.55 + 0.25 * face + 0.07 * (fb(p + 0.2, 40.0) - 0.5) + 0.04 * gr - 0.2 * pit + 0.05 * (r2 - 0.5) * face;\n' +
    '    float tb = 0.5 + 0.26 * (r1 - 0.5) + 0.10 * (fb(p + 0.6, 20.0) - 0.5) + 0.06 * (gr - 0.5) - 0.10 * pit - 0.15 * step(0.88, r2) + 0.10 * step(r2, 0.08) - 0.06 * (1.0 - face);\n' +
    '    return vec3(mix(hb, 0.12 + 0.10 * sand, mort), mix(tb, 0.5 + 0.2 * (sand - 0.5), mort), mort);\n' +
    '  }\n' +
    '  if (u_kind > 3.5 && u_kind < 4.5) {\n' +   // tarrajeo pintado
    '    float a = fb(p, 4.0), b = fb(p + 0.3, 26.0), g = vp(p, 300.0), g2 = vp(p + 0.4, 160.0); vec2 c = cell(p, 110.0); float pe = smoothstep(0.02, 0.3, c.x);\n' +
    '    float sw = vp(p + 0.09 * vec2(fb(p, 3.0), fb(p + 0.5, 3.0)), 18.0), cr = abs(fb(p + 0.9, 6.0) - 0.5), ck = smoothstep(0.006, 0.0015, cr) * smoothstep(0.5, 0.65, vp(p + 0.2, 5.0));\n' +
    '    float fl = smoothstep(0.60, 0.635, a * 0.6 + b * 0.4 + 0.08 * (g2 - 0.5));\n' +
    '    return vec3(0.5 + 0.06 * pe + 0.07 * g + 0.04 * g2 + 0.05 * sw - 0.16 * fl - 0.22 * ck, 0.5 + 0.08 * (a - 0.5) + 0.06 * (b - 0.5) + 0.05 * (g - 0.5) + 0.03 * (sw - 0.5) - 0.2 * ck, fl);\n' +
    '  }\n' +
    '  if (u_kind > 4.5) {\n' +   // metal pintado: cepillado a lo largo, rayones que dejan ver el metal, abolladuras, picaduras y óxido
    '    float a = fb(p, 3.0), b = fb(p + 0.4, 14.0), g = vp(p, 260.0), br = vpa(p, vec2(3.0, 420.0)) * 0.6 + vpa(p + 0.3, vec2(7.0, 900.0)) * 0.4;\n' +
    '    float sc = smoothstep(0.93, 0.985, vpa(p + 0.17, vec2(2.0, 700.0))) * smoothstep(0.4, 0.6, vp(p + 0.6, 6.0)), dent = fb(p + 0.8, 5.0);\n' +
    '    float ru = smoothstep(0.56, 0.72, a * 0.55 + b * 0.35 + 0.18 * g + 0.1 * vp(p, 40.0)); vec2 c = cell(p, 70.0); float pit = smoothstep(0.82, 0.88, c.y) * smoothstep(0.01, 0.2, c.x) * (0.3 + ru); ru = max(ru, pit * 0.8);\n' +
    '    return vec3(0.5 + 0.25 * dent + 0.03 * br + 0.10 * ru * b - 0.12 * pit - 0.05 * sc, 0.5 + 0.07 * (br - 0.5) + 0.06 * (a - 0.5) + 0.25 * sc * (1.0 - ru) + 0.08 * (g - 0.5) * ru, ru);\n' +
    '  }\n' +
    '  float a = fb(p, 6.0), b = fb(p + 0.37, 38.0), g = vp(p, 180.0); vec2 c = cell(p, 30.0), d = cell(p + 0.2, 96.0); float st = smoothstep(0.80, 0.84, c.y) * smoothstep(0.05, 0.34, c.x), gr = smoothstep(0.55, 0.6, d.y) * smoothstep(0.05, 0.3, d.x);\n' +
    '  return vec3(a * 0.6 + b * 0.7 + g * 0.16 + st * 0.55 + gr * 0.2, 0.40 + 0.24 * (a - 0.5) + 0.26 * (b - 0.5) + 0.12 * (g - 0.5) + st * 0.16 + gr * 0.06, 0.96 - st * 0.22);\n' +
    '}\n' +
    'void main() { float e = 1.0 / u_n; vec3 s = S(v_uv), x = S(v_uv + vec2(e, 0.0)), y = S(v_uv + vec2(0.0, e)); vec2 g = vec2(x.x - s.x, y.x - s.x) * u_n * 0.012; gl_FragColor = vec4(clamp(-g * 0.5 + 0.5, 0.0, 1.0), clamp(s.y, 0.0, 1.0), clamp(s.z, 0.0, 1.0)); }\n';
  var MATS = null;
  function mats(X, small) {
    var gl = X.gl; if (MATS && MATS.gl === gl) return MATS;
    hdr(gl); var n = small ? 512 : 1024, pr = X.program(X.VS_Q, X.HEAD + FS_MAT, ['a_pos']), M = { gl: gl, t: [] };
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(pr.p); gl.uniform1f(pr.U.u_n, n);
    for (var i = 0; i < 6; i++) {
      var q = T2(gl, n, n, false); gl.bindFramebuffer(gl.FRAMEBUFFER, q.f); gl.viewport(0, 0, n, n); gl.uniform1f(pr.U.u_kind, i); quad(gl); X.stats.draws++;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(q.f);
      gl.bindTexture(gl.TEXTURE_2D, q.t); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      if (ANI) gl.texParameterf(gl.TEXTURE_2D, ANI.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(ANI.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      M.t.push(q.t);
    }
    gl.deleteProgram(pr.p); gl.enable(gl.DEPTH_TEST);
    return (MATS = M);
  }

  /* ---------------- pases de pantalla ---------------- */
  var qb = null, qbGL = null;
  function quad(gl) {
    if (!qb || qbGL !== gl) { qb = gl.createBuffer(); qbGL = gl; gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW); }
    gl.bindBuffer(gl.ARRAY_BUFFER, qb); for (var a = 1; a < 6; a++) gl.disableVertexAttribArray(a);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  // de la profundidad al mundo y del mundo a la pantalla. u_jit = el corrimiento del antialias temporal
  var RECON =
    'uniform sampler2D u_dep; uniform vec2 u_ts; uniform vec2 u_nf; uniform vec3 u_f; uniform vec3 u_r; uniform vec3 u_u; uniform vec2 u_tan; uniform vec2 u_jit; uniform float u_fr;\n' +
    'float linz(float d) { return 2.0 * u_nf.x * u_nf.y / (u_nf.y + u_nf.x - (d * 2.0 - 1.0) * (u_nf.y - u_nf.x)); }\n' +
    'vec3 ray(vec2 uv) { vec2 q = (uv * 2.0 - 1.0 - u_jit) * u_tan; return u_f + u_r * q.x + u_u * q.y; }\n' +
    'vec3 proj(vec3 v) { float z = dot(v, u_f); return vec3((vec2(dot(v, u_r), dot(v, u_u)) / (z * u_tan) + u_jit) * 0.5 + 0.5, z); }\n';
  // luz que rebota (rgb) y oclusión (a), a media resolución: 14 puntos en espiral alrededor de cada píxel, a más distancia cada vez
  function fsGI() {
    return 'uniform sampler2D u_col; uniform float u_R; uniform float u_giK; varying vec2 v_uv;\n' + RECON +
      // el píxel de media resolución cae en la esquina de cuatro: se lee la profundidad en el centro justo de uno (si no, el suelo se tapa a sí mismo y salen rayas)
      'vec2 cen(vec2 q) { return (floor(q / u_ts + 0.01) + 0.5) * u_ts; }\nvoid main() {\n  vec2 q0 = cen(v_uv);\n' +
      '  float d0 = texture2D(u_dep, q0).r; if (d0 > 0.99999 || d0 < 0.061) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }\n' +
      '  float z0 = linz(d0); vec3 p0 = ray(q0) * z0; if (z0 > u_nf.y * 0.45) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }\n' +
      '  vec2 ex = vec2(u_ts.x, 0.0), ey = vec2(0.0, u_ts.y);\n' +
      '  vec3 a = ray(q0 + ex) * linz(texture2D(u_dep, q0 + ex).r) - p0, b = p0 - ray(q0 - ex) * linz(texture2D(u_dep, q0 - ex).r), c = ray(q0 + ey) * linz(texture2D(u_dep, q0 + ey).r) - p0, d = p0 - ray(q0 - ey) * linz(texture2D(u_dep, q0 - ey).r);\n' +
      '  vec3 dx = dot(a, a) < dot(b, b) ? a : b, dy = dot(c, c) < dot(d, d) ? c : d, N = normalize(cross(dx, dy)); if (dot(N, p0) > 0.0) N = -N;\n' +
      '  float an = (ign(gl_FragCoord.xy) + u_fr * 0.618) * 6.2832, js = fract(ign(gl_FragCoord.yx + 17.0) + u_fr * 0.7549), occ = 0.0; vec3 gi = vec3(0.0); float sc = u_R / (z0 * u_tan.y) * 0.5, wa = u_tan.x / u_tan.y;\n' +
      '  for (int i = 0; i < 14; i++) {\n' +
      '    float k = (float(i) + js) / 14.0, r = k * k * 0.94 + 0.02, th = an + float(i) * 2.39996; vec2 su = cen(q0 + vec2(cos(th) / wa, sin(th)) * r * min(sc, 0.45)); if (su.x < 0.0 || su.y < 0.0 || su.x > 1.0 || su.y > 1.0) continue;\n' +
      '    float sd = texture2D(u_dep, su).r; if (sd < 0.061 || sd > 0.99999) continue;\n' +
      '    vec3 v = ray(su) * linz(sd) - p0; float l2 = dot(v, v), l = sqrt(l2) + 0.001, co = dot(v, N) / l - 0.09 - 0.0012 * z0 / l; if (co <= 0.0) continue;\n' +
      '    float rng = 1.0 - smoothstep(u_R * 0.8, u_R * 1.6, l); occ += co * rng / (1.0 + l2 / 90.0);\n' +
      '    vec3 s = DEC(texture2D(u_col, su).rgb); gi += s / (1.0 + 0.35 * LUM(s)) * co * rng;\n' +
      '  }\n' +
      '  gl_FragColor = vec4(gi / 14.0 * u_giK, clamp(1.0 - occ / 14.0 * 2.9, 0.0, 1.0));\n' +
      '}\n';
  }
  // la luz en el aire, a un cuarto: el sol que pasa entre los edificios (mapa de sombras), el halo de los postes y el cono de la linterna
  function fsVol(common) {
    return common + 'uniform float u_t0; uniform float u_vk; uniform float u_lk; uniform vec4 u_L[12]; uniform vec3 u_LC[12]; uniform float u_LZ[12]; varying vec2 v_uv;\n' + RECON +
      'float at(float y, float x) { return x > 0.0 ? atan(y / x) : atan(y / x) + 3.14159; }\n' +
      'void main() {\n' +
      '  float d0 = texture2D(u_dep, v_uv).r, z = d0 < 0.061 ? 900.0 : linz(d0); vec3 r = ray(v_uv); float rl = length(r), T = min(z * rl, u_t0 + 760.0); vec3 d = r / rl;\n' +
      '  float js = fract(ign(gl_FragCoord.xy) + u_fr * 0.618), dt = max(T - u_t0, 0.0) / 14.0, sun = 0.0, cone = 0.0;\n' +
      '  for (int i = 0; i < 14; i++) {\n' +
      '    float t = u_t0 + (float(i) + js) * dt; vec3 p = u_eye + d * t; float den = exp(-max(p.z, 0.0) * 0.0105) * exp(-(t - u_t0) * u_fogP.x * 1.1);\n' +
      '    if (u_smP.y > 0.5) { vec3 s = (u_smM * vec4(p, 1.0)).xyz * 0.5 + 0.5; float e = max(abs(s.x - 0.5), abs(s.y - 0.5)) * 2.0; sun += den * (e > 0.98 || s.z > 1.0 ? 0.6 : step(s.z, texture2D(u_sm, s.xy).r)); } else sun += den * 0.6;\n' +
      '    if (u_fl.w > 0.0 && u_flC.w > 0.5) { vec3 q = p - u_fl.xyz; float l = length(q) + 0.01; cone += smoothstep(0.86, 0.985, dot(q / l, u_fd)) / (1.0 + l * l / 5200.0); }\n' +
      '  }\n' +
      '  float mu = dot(d, u_sunD), g = 0.68, ph = 0.10 + 0.13 * (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5);\n' +
      '  vec3 c = u_sunC * sun * dt * u_fogP.x * ph * u_vk + u_flC.rgb * u_fl.w * cone * dt * 0.00050 * u_vk;\n' +
      // halo de un punto de luz en la neblina: integral exacta a lo largo del rayo
      '  if (u_lk > 0.0) for (int i = 0; i < 12; i++) { vec4 L = u_L[i]; if (L.w <= 0.02) continue; vec3 q = vec3(L.xy, u_LZ[i] + (L.z > 80.0 ? 58.0 : 10.0)) - u_eye; float b = dot(q, d), h = sqrt(max(dot(q, q) - b * b, 6.0)); c += lin(u_LC[i]) * L.w * (at(T - b, h) - at(-b, h)) / h * 0.085 * u_lk * (L.z > 80.0 ? 1.0 : 0.35); }\n' +
      '  gl_FragColor = OUT(c, 1.0);\n' +
      '}\n';
  }
  // junta el cuadro: oclusión y rebote, reflejos de lo que se ve en pantalla (alfa del cuadro = 1 − cuánto refleja) y luz en el aire
  function fsRes(common, ssr) {
    return common + 'uniform sampler2D u_col; uniform sampler2D u_gi; uniform sampler2D u_vol; uniform vec2 u_gts; uniform vec2 u_vts; uniform float u_aoK; uniform float u_volK; uniform float u_dbg; varying vec2 v_uv;\n' + RECON +
      (ssr ? 'uniform sampler2D u_wm; uniform vec2 u_wmS; uniform float u_time;\n' : '') +   // v0.21: la máscara del agua de agreste.js (las olas también rompen el reflejo)
      'void main() {\n' +
      '  vec4 s = texture2D(u_col, v_uv); vec3 c = DEC(s.rgb); float d0 = texture2D(u_dep, v_uv).r, z = linz(d0); bool solid = d0 < 0.99999 && d0 > 0.061;\n' +
      '  vec4 gi = vec4(0.0, 0.0, 0.0, 1.0);\n' +
      '  if (u_aoK > 0.0 && solid) {\n' +
      '    float ws = 0.0; gi = vec4(0.0);\n' +
      '    for (int i = 0; i < 9; i++) { vec2 o = vec2(mod(float(i), 3.0) - 1.0, floor(float(i) / 3.0) - 1.0) * u_gts * 1.25; float zz = linz(texture2D(u_dep, v_uv + o).r), w = 1.0 / (0.02 + abs(zz - z) / z * 12.0); gi += texture2D(u_gi, v_uv + o) * w; ws += w; }\n' +
      '    gi /= ws; float am = LUM(u_skyA) * 0.75 + 0.002, l = LUM(c); vec3 alb = min(c / am, vec3(0.75));\n' +
      '    c *= mix(1.0, gi.a, u_aoK * mix(1.0, 0.42, smoothstep(am * 0.5, am * 2.6, l))); c += gi.rgb * alb;\n' +   // en pleno sol la oclusión casi no se ve
      '  }\n' +
      (ssr ?
      '  float w = 1.0 - s.a;\n' +
      '  if (w > 0.012 && solid) {\n' +
      '    vec3 r = ray(v_uv), p = r * z, dxp = ray(v_uv + vec2(u_ts.x, 0.0)) * linz(texture2D(u_dep, v_uv + vec2(u_ts.x, 0.0)).r) - p, dyp = ray(v_uv + vec2(0.0, u_ts.y)) * linz(texture2D(u_dep, v_uv + vec2(0.0, u_ts.y)).r) - p;\n' +
      '    vec3 V = normalize(r), n = normalize(cross(dxp, dyp)); if (dot(n, V) > 0.0) n = -n; bool flo = n.z > 0.85;\n' +
      '    vec2 wp = (p + u_eye).xy; if (flo) n = normalize(vec3((h1(floor(wp * 3.0)) - 0.5) * 0.004 + sin(wp.x * 0.9 + u_fr * 0.02) * 0.004, sin(wp.y * 1.1 + wp.x * 0.4) * 0.005, 1.0));\n' +      '    if (flo && u_wmS.x > 0.0) { float wk = smoothstep(0.3, 0.7, texture2D(u_wm, wp * u_wmS).r); if (wk > 0.0) { vec2 q = wp / 16.0, sl = vec2(sin(q.x * 0.70 + q.y * 0.30 - u_time * 1.3), sin(q.y * 0.90 - q.x * 0.40 - u_time * 1.1)) * 0.045 + vec2(sin(q.x * 2.3 + q.y * 1.1 - u_time * 2.2), sin(q.y * 2.7 + q.x * 0.8 - u_time * 2.0)) * 0.022 + vec2(sin(q.x * 6.1 - q.y * 2.3 - u_time * 3.6), sin(q.y * 5.3 + q.x * 3.1 - u_time * 3.3)) * 0.009; n = normalize(mix(n, vec3(-sl, 1.0), wk)); } }\n' +
      '    else n = abs(n.x) > abs(n.y) ? vec3(sign(n.x), 0.0, 0.0) : (abs(n.y) > 0.5 ? vec3(0.0, sign(n.y), 0.0) : n);\n' +
      '    vec3 R = reflect(V, n), e = envMap(R, 0.06); float st = 1.6 + z * 0.012, t = st * (0.4 + fract(ign(gl_FragCoord.xy) + u_fr * 0.618)), hit = 0.0, pt = 0.0; vec2 hu = vec2(0.0);\n' +
      '    for (int i = 0; i < 30; i++) {\n' +
      '      vec3 q = proj(p + R * t); if (q.z < 1.0 || q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) break;\n' +
      '      float sd = texture2D(u_dep, q.xy).r, sz = sd < 0.061 ? 1e5 : linz(sd); if (sd < 0.99999 && q.z > sz + 0.15 && q.z - sz < st * 2.2 + 3.0) { hit = 1.0; hu = q.xy; break; }\n' +
      '      pt = t; t += st; st *= 1.17;\n' +
      '    }\n' +
      '    if (hit > 0.5) { float a = pt, b = t; for (int i = 0; i < 5; i++) { float m = (a + b) * 0.5; vec3 q = proj(p + R * m); if (q.z > linz(texture2D(u_dep, q.xy).r) + 0.1) { b = m; hu = q.xy; } else a = m; }\n' +
      '      vec2 ed = smoothstep(vec2(0.0), vec2(0.10), hu) * smoothstep(vec2(0.0), vec2(0.10), 1.0 - hu); e = mix(e, min(DEC(texture2D(u_col, hu).rgb), 8.0), ed.x * ed.y); }\n' +
      '    c += e * w;\n' +
      '  }\n' : '') +
      '  vec3 vo = vec3(0.0); if (u_volK > 0.0 && d0 > 0.061) { vo = (DEC(texture2D(u_vol, v_uv + u_vts * vec2(0.5, 0.2)).rgb) + DEC(texture2D(u_vol, v_uv + u_vts * vec2(-0.2, 0.5)).rgb) + DEC(texture2D(u_vol, v_uv + u_vts * vec2(-0.5, -0.2)).rgb) + DEC(texture2D(u_vol, v_uv + u_vts * vec2(0.2, -0.5)).rgb)) * 0.25; c += vo * u_volK; }\n' +
      '  if (u_dbg > 0.5) c = u_dbg < 1.5 ? vec3(gi.a) : (u_dbg < 2.5 ? gi.rgb : vo);\n' +
      '  gl_FragColor = OUT(c, 1.0);\n' +
      '}\n';
  }
  // antialias temporal: busca este punto del mundo en el cuadro anterior y lo mezcla, recortado a los colores de alrededor
  function fsTAA() {
    return 'uniform sampler2D u_col; uniform sampler2D u_his; uniform mat4 u_pvp; uniform vec3 u_eye; uniform float u_k; varying vec2 v_uv;\n' + RECON +
      'vec3 tw(vec3 c) { return c / (1.0 + LUM(c)); }\n' + 'vec3 un(vec3 c) { return c / max(1.0 - LUM(c), 0.02); }\n' +
      'vec3 yc(vec3 c) { return vec3(dot(c, vec3(0.25, 0.5, 0.25)), c.r * 0.5 - c.b * 0.5, dot(c, vec3(-0.25, 0.5, -0.25))); }\n' +
      'vec3 cy(vec3 c) { return vec3(c.x + c.y - c.z, c.x + c.z, c.x - c.y - c.z); }\n' +
      'vec3 cr(vec2 uv) {\n' +   // Catmull-Rom con 5 lecturas: el pasado no se va poniendo borroso
      '  vec2 p = uv / u_ts, c = floor(p - 0.5) + 0.5, f = p - c, w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f), w12 = w1 + w2;\n' +
      '  vec2 a = (c - 1.0) * u_ts, b = (c + w2 / w12) * u_ts, d = (c + 2.0) * u_ts; vec4 s = vec4(0.0);\n' +
      '  s += vec4(tw(DEC(texture2D(u_his, vec2(b.x, a.y)).rgb)), 1.0) * w12.x * w0.y; s += vec4(tw(DEC(texture2D(u_his, vec2(a.x, b.y)).rgb)), 1.0) * w0.x * w12.y; s += vec4(tw(DEC(texture2D(u_his, b).rgb)), 1.0) * w12.x * w12.y;\n' +
      '  s += vec4(tw(DEC(texture2D(u_his, vec2(d.x, b.y)).rgb)), 1.0) * w3.x * w12.y; s += vec4(tw(DEC(texture2D(u_his, vec2(b.x, d.y)).rgb)), 1.0) * w12.x * w3.y; return max(s.rgb / s.a, 0.0);\n' +
      '}\n' +
      'void main() {\n' +
      '  vec3 c = tw(DEC(texture2D(u_col, v_uv).rgb)), y0 = yc(c), m = y0, q = y0 * y0, lo = y0, hi = y0;\n' +
      '  for (int i = 0; i < 9; i++) { if (i == 4) continue; vec3 s = yc(tw(DEC(texture2D(u_col, v_uv + vec2(mod(float(i), 3.0) - 1.0, floor(float(i) / 3.0) - 1.0) * u_ts).rgb))); m += s; q += s * s; lo = min(lo, s); hi = max(hi, s); }\n' +
      '  m /= 9.0; vec3 sg = sqrt(max(q / 9.0 - m * m, 0.0));\n' +
      '  vec2 o = u_ts; float d = texture2D(u_dep, v_uv).r, d1 = texture2D(u_dep, v_uv + vec2(o.x, o.y)).r, d2 = texture2D(u_dep, v_uv + vec2(-o.x, o.y)).r, d3 = texture2D(u_dep, v_uv + vec2(o.x, -o.y)).r, d4 = texture2D(u_dep, v_uv - o).r; float dn = min(d, min(min(d1, d2), min(d3, d4)));\n' +
      '  bool hand = dn < 0.061; vec2 uv = v_uv; float k = u_k;\n' +
      '  if (!hand) { vec4 h = u_pvp * vec4(u_eye + ray(v_uv) * linz(dn), 1.0); uv = v_uv + ((h.xy / h.w) - (v_uv * 2.0 - 1.0 - u_jit)) * 0.5; if (h.w <= 0.0) k = 1.0; } else k = max(k, 0.35);\n' +
      '  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) k = 1.0;\n' +
      '  if (k >= 0.999) { gl_FragColor = OUT(un(c), 1.0); return; }\n' +
      '  vec3 h = yc(cr(uv)), e = sg * 1.15 + 0.0006, a = max(lo, m - e), b = min(hi, m + e), ct = (a + b) * 0.5, ex = (b - a) * 0.5 + 0.0004, dl = h - ct, r = abs(dl / ex); float mx = max(r.x, max(r.y, r.z)); if (mx > 1.0) h = ct + dl / mx;\n' +
      '  float mv = length((uv - v_uv) / u_ts); k = clamp(k + 0.05 * smoothstep(1.0, 4.0, mx) + 0.06 * smoothstep(2.0, 30.0, mv), 0.0, 1.0);\n' +
      '  gl_FragColor = OUT(un(clamp(cy(mix(h, y0, k)), 0.0, 0.98)), 1.0);\n' +
      '}\n';
  }
  var FS_DN = 'uniform sampler2D u_src; uniform vec2 u_ts; uniform float u_first; varying vec2 v_uv;\n' +
    'void main() { vec3 s = vec3(0.0); float w = 0.0; for (int i = 0; i < 4; i++) { vec3 c = DEC(texture2D(u_src, v_uv + (vec2(mod(float(i), 2.0), floor(float(i) / 2.0)) * 2.0 - 1.0) * u_ts).rgb); float k = u_first > 0.5 ? 1.0 / (1.0 + LUM(c)) : 1.0; s += c * k; w += k; } gl_FragColor = OUT(s / w, 1.0); }\n';
  var FS_UP = 'uniform sampler2D u_src; uniform vec2 u_ts; varying vec2 v_uv;\n' +
    'void main() { vec3 s = DEC(texture2D(u_src, v_uv).rgb) * 4.0; for (int i = 0; i < 4; i++) { float f = float(i); vec2 d = vec2(mod(f, 2.0), floor(f / 2.0)) * 2.0 - 1.0; s += DEC(texture2D(u_src, v_uv + d * u_ts).rgb); s += 2.0 * DEC(texture2D(u_src, v_uv + (i < 2 ? vec2(d.x, 0.0) : vec2(0.0, d.x)) * u_ts).rgb); } gl_FragColor = vec4(s / 16.0, 1.0); }\n';
  // el ojo: brillo medio del cuadro (en logaritmo, el centro pesa más), mezclado de a pocos con el del cuadro anterior
  var FS_AD = 'uniform sampler2D u_src; uniform sampler2D u_his; uniform float u_k; varying vec2 v_uv;\n' +
    'void main() { float s = 0.0, w = 0.0; for (int j = 0; j < 7; j++) for (int i = 0; i < 9; i++) { vec2 p = vec2((float(i) + 0.5) / 9.0, (float(j) + 0.5) / 7.0), q = p - vec2(0.5, 0.48); float k = 1.0 - 1.5 * dot(q, q); s += k * log2(max(LUM(DEC(texture2D(u_src, p).rgb)), 0.0004)); w += k; } float v = clamp((s / w + 12.0) / 16.0, 0.0, 1.0); gl_FragColor = vec4(mix(texture2D(u_his, vec2(0.5)).r, v, u_k)); }\n';
  var FS_CO = 'uniform sampler2D u_col; uniform sampler2D u_bl; uniform sampler2D u_ad; uniform vec4 u_ex; uniform float u_bk; uniform float u_bn; uniform float u_sat; uniform float u_ca; uniform float u_hurt; uniform float u_time; uniform float u_grain; uniform float u_vig; uniform float u_nt; varying vec2 v_uv;\n' +
    'vec3 film(vec3 c) {\n' +   // ACES (ajuste de S. Hill): los brillos se queman hacia el blanco como en una película, sin cambiar de color
    '  c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c;\n' +
    '  c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);\n' +
    '  return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * c, 0.0, 1.0);\n' +
    '}\n' +
    'float gh(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\n' +
    'void main() {\n' +
    '  vec2 q = v_uv - 0.5; float r2 = dot(q, q); vec2 o = q * r2 * u_ca * 8.0;\n' +
    '  vec3 c = vec3(DEC(texture2D(u_col, v_uv + o).rgb).r, DEC(texture2D(u_col, v_uv).rgb).g, DEC(texture2D(u_col, v_uv - o).rgb).b);\n' +
    '  c = mix(c, DEC(texture2D(u_bl, v_uv).rgb) * u_bn, u_bk);\n' +
    '  float L = exp2(texture2D(u_ad, vec2(0.5)).r * 16.0 - 12.0), ex = u_ex.x * clamp(pow(u_ex.y / L, u_ex.w), 0.45, u_ex.z);\n' +
    '  c *= ex * (1.0 - u_vig * smoothstep(0.10, 0.62, r2)); float dk = LUM(c); c = mix(c, dk * vec3(0.62, 0.95, 1.5), 0.42 * u_nt * smoothstep(0.10, 0.004, dk));\n' +   // de noche el ojo casi no ve colores en lo oscuro
    '  c = film(c); c = mix(vec3(LUM(c)), c, u_sat); c = mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));\n' +
    '  float l = LUM(c); c *= mix(vec3(0.95, 0.99, 1.045), vec3(1.025, 1.0, 0.965), smoothstep(0.10, 0.72, l));\n' +
    '  c = mix(c, vec3(l * 1.1, l * 0.28, l * 0.2), u_hurt * 0.8 * smoothstep(0.08, 0.46, r2));\n' +
    '  c += (gh(gl_FragCoord.xy + fract(u_time) * 517.0) + gh(gl_FragCoord.xy + fract(u_time) * 311.0 + 71.0) - 1.0) * (u_grain * (1.0 - 0.6 * l) + 0.0025);\n' +
    '  gl_FragColor = vec4(clamp(c, 0.0, 1.0), LUM(c));\n' +
    '}\n';
  // nitidez que respeta el contraste (como CAS): no hace halos
  var FS_SH = 'uniform sampler2D u_src; uniform vec2 u_ts; uniform float u_k; varying vec2 v_uv;\n' +
    'void main() { vec3 e = texture2D(u_src, v_uv).rgb, a = texture2D(u_src, v_uv + vec2(0.0, -u_ts.y)).rgb, b = texture2D(u_src, v_uv + vec2(-u_ts.x, 0.0)).rgb, c = texture2D(u_src, v_uv + vec2(u_ts.x, 0.0)).rgb, d = texture2D(u_src, v_uv + vec2(0.0, u_ts.y)).rgb;\n' +
    '  float mn = min(e.g, min(min(a.g, b.g), min(c.g, d.g))), mx = max(e.g, max(max(a.g, b.g), max(c.g, d.g))), w = -sqrt(clamp(min(mn, 1.0 - mx) / max(mx, 0.001), 0.0, 1.0)) * mix(0.0, 0.2, u_k); gl_FragColor = vec4(clamp((e + (a + b + c + d) * w) / (1.0 + 4.0 * w), 0.0, 1.0), 1.0); }\n';

  var Q = null, PP = { w: 0, h: 0 }, S = { fr: 0, valid: false, pvp: new Float32Array(16), eye: [0, 0, 0], f: [0, 0, 0], ad: false };
  function progs(X, common) {
    if (Q && Q.gl === X.gl) return Q;
    var gl = X.gl, H = X.HEAD + defs(gl), L = H + LIB; function p(src) { return X.program(X.VS_Q, src, ['a_pos']); }
    // common (agreste.js) ya trae LIB
    Q = { gl: gl, gi: p(L + fsGI()), vol: p(H + fsVol(common)), res: p(H + fsRes(common, false)), taa: p(L + fsTAA()), dn: p(L + FS_DN), up: p(L + FS_UP), ad: p(L + FS_AD), co: p(L + FS_CO), sh: p(X.HEAD + FS_SH), fx: p(X.FS_FX) };
    try { Q.ssr = p(H + fsRes(common, true)); } catch (e) { Q.ssr = null; console.info('[ACHORADO] óptica: sin reflejos en pantalla'); }
    return Q;
  }
  // los lienzos: cuadro (con profundidad que se puede leer), rebote a ½, aire a ¼, dos cuadros de memoria, cinco del resplandor, uno de salida
  function targets(X, w, h, need, depthTex) {
    var gl = X.gl, hd = hdr(gl), key = [w, h, need.taa ? 1 : 0, need.gi ? 1 : 0, need.vol ? 1 : 0].join(); if (PP.key === key && PP.gl === gl) return PP;
    if (PP.gl === gl) { ['col', 'gi', 'vol', 'res', 'h0', 'h1', 'out', 'a0', 'a1'].forEach(function (k) { kill(gl, PP[k]); }); (PP.bl || []).forEach(function (q) { kill(gl, q); }); if (PP.dep) gl.deleteTexture(PP.dep); }
    var o = { gl: gl, w: w, h: h, key: key, bl: [] };
    o.col = T2(gl, w, h, hd); o.dep = depthTex(X, w, h, false); gl.bindFramebuffer(gl.FRAMEBUFFER, o.col.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, o.dep, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('fbo');
    if (need.gi) o.gi = T2(gl, Math.max(1, w >> 1), Math.max(1, h >> 1), hd);
    if (need.vol) o.vol = T2(gl, Math.max(1, w >> 2), Math.max(1, h >> 2), hd);
    o.res = T2(gl, w, h, hd); if (need.taa) { o.h0 = T2(gl, w, h, hd); o.h1 = T2(gl, w, h, hd); }
    for (var i = 0, bw = w >> 2, bh = h >> 2; i < 5; i++, bw >>= 1, bh >>= 1) o.bl.push(T2(gl, Math.max(2, bw), Math.max(2, bh), hd));
    o.out = T2(gl, w, h, false); o.a0 = T2(gl, 1, 1, hd, gl.NEAREST); o.a1 = T2(gl, 1, 1, hd, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); PP = o; S.valid = false; S.ad = false;
    return o;
  }
  function pass(X, pr, dst, tx) {
    var gl = X.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); gl.viewport(0, 0, dst ? dst.w : PP.w, dst ? dst.h : PP.h);
    for (var k = 0; k < tx.length; k++) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, tx[k]); }
    quad(gl); X.stats.draws++;
  }
  function prog(X, pr, smp) { var gl = X.gl; gl.useProgram(pr.p); for (var i = 0; i < smp.length; i++) if (pr.U[smp[i]]) gl.uniform1i(pr.U[smp[i]], i); return pr.U; }

  /* ---------------- el corrimiento de cada cuadro (menos de un píxel): el antialias sale de sumarlos ---------------- */
  var JIT = [0, 0], HAL = [];
  (function () { function h(i, b) { var f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; } for (var i = 1; i <= 16; i++) HAL.push([h(i, 2) - 0.5, h(i, 3) - 0.5]); })();
  function jitter(m, w, h, on) {   // m = matriz de la cámara (se corrige aquí y agreste.js la devuelve al final)
    if (!on) { JIT = [0, 0]; return JIT; }
    var q = HAL[S.fr % 16]; JIT = [q[0] * 2 / w, q[1] * 2 / h]; shift(m); return JIT;
  }
  function shift(m) { for (var c = 0; c < 4; c++) { m[c * 4] += JIT[0] * m[c * 4 + 3]; m[c * 4 + 1] += JIT[1] * m[c * 4 + 3]; } return m; }

  function recon(X, U) {
    var gl = X.gl, C = X.C; if (U.u_ts) gl.uniform2f(U.u_ts, 1 / PP.w, 1 / PP.h); if (U.u_nf) gl.uniform2f(U.u_nf, C.near, C.far); if (U.u_f) gl.uniform3fv(U.u_f, C.f); if (U.u_r) gl.uniform3fv(U.u_r, C.r); if (U.u_u) gl.uniform3fv(U.u_u, C.u);
    if (U.u_tan) gl.uniform2f(U.u_tan, C.th * C.aspect, C.th); if (U.u_jit) gl.uniform2f(U.u_jit, JIT[0], JIT[1]); if (U.u_fr) gl.uniform1f(U.u_fr, S.taa ? S.fr % 64 : 0);
  }
  // o: { use(X, pr), common, taa, gi, vol, ssr, nt, now, dt, calm, hurt, orbit, mvp (sin corrimiento), white }
  function resolve(X, cam, o) {
    var gl = X.gl, C = X.C, U, i; progs(X, o.common); S.taa = !!(o.taa && PP.h0 && P.dbg !== 4);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(false);
    if (o.gi && PP.gi) { U = prog(X, Q.gi, ['u_dep', 'u_col']); recon(X, U); gl.uniform1f(U.u_R, P.giR * (o.orbit ? 1.5 : 1)); gl.uniform1f(U.u_giK, P.gi); pass(X, Q.gi, PP.gi, [PP.dep, PP.col.t]); }
    if (o.vol && PP.vol) {
      o.use(X, Q.vol); U = Q.vol.U; gl.uniform1i(U.u_dep, 0); recon(X, U); gl.uniform1f(U.u_vk, P.vol * (o.orbit ? 0.45 : 1)); gl.uniform1f(U.u_lk, o.nt > 0.05 ? P.lampAir * (o.orbit ? 0.5 : 1) : 0);
      gl.uniform1f(U.u_t0, o.orbit ? Math.max(0, C.dist - cam.reach * 0.8) : 0); pass(X, Q.vol, PP.vol, [PP.dep]);
    }
    var R = o.ssr && Q.ssr ? Q.ssr : Q.res; o.use(X, R); U = prog(X, R, ['u_col', 'u_dep', 'u_gi', 'u_vol']); recon(X, U);
    gl.uniform2f(U.u_gts, 2 / PP.w, 2 / PP.h); gl.uniform2f(U.u_vts, 4 / PP.w, 4 / PP.h); gl.uniform1f(U.u_aoK, o.gi && PP.gi ? P.ao : 0); gl.uniform1f(U.u_volK, o.vol && PP.vol ? 1 : 0); gl.uniform1f(U.u_dbg, P.dbg);
    pass(X, R, PP.res, [PP.col.t, PP.dep, PP.gi ? PP.gi.t : o.white, PP.vol ? PP.vol.t : o.white]);
    var img = PP.res;
    if (S.taa) {
      var E = C.eye, jump = Math.hypot(E[0] - S.eye[0], E[1] - S.eye[1], E[2] - S.eye[2]) > (o.orbit ? 220 : 60) || C.f[0] * S.f[0] + C.f[1] * S.f[1] + C.f[2] * S.f[2] < 0.6;   // corte de cámara: se empieza de nuevo
      var dst = S.fr & 1 ? PP.h1 : PP.h0, old = S.fr & 1 ? PP.h0 : PP.h1;
      U = prog(X, Q.taa, ['u_col', 'u_his', 'u_dep']); recon(X, U); gl.uniform3fv(U.u_eye, E); gl.uniformMatrix4fv(U.u_pvp, false, S.pvp); gl.uniform1f(U.u_k, S.valid && !jump ? P.taa : 1);
      pass(X, Q.taa, dst, [PP.res.t, old.t, PP.dep]); img = dst; S.valid = true; S.eye = E.slice(); S.f = C.f.slice(); S.pvp.set(o.mvp);
    } else S.valid = false;
    // resplandor: cinco tamaños hacia abajo y de vuelta
    var B = PP.bl, src = img; U = prog(X, Q.dn, ['u_src']);
    for (i = 0; i < 5; i++) { gl.uniform2f(U.u_ts, (i ? 0.5 : 1) / src.w, (i ? 0.5 : 1) / src.h); gl.uniform1f(U.u_first, i ? 0 : 1); pass(X, Q.dn, B[i], [src.t]); src = B[i]; }
    var ad = S.fr & 1 ? PP.a1 : PP.a0, ao = S.fr & 1 ? PP.a0 : PP.a1; U = prog(X, Q.ad, ['u_src', 'u_his']); gl.uniform1f(U.u_k, S.ad ? 1 - Math.exp(-o.dt * P.speed) : 1); pass(X, Q.ad, ad, [B[4].t, ao.t]); S.ad = true;
    if (hdrOk) { U = prog(X, Q.up, ['u_src']); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (i = 4; i > 0; i--) { gl.uniform2f(U.u_ts, 1 / B[i].w, 1 / B[i].h); pass(X, Q.up, B[i - 1], [B[i].t]); } gl.disable(gl.BLEND); }
    U = prog(X, Q.co, ['u_col', 'u_bl', 'u_ad']); var bk = P.bloom * (1 + 0.9 * o.nt);
    var te = ACH.terror && !(cam && cam.cine) ? ACH.terror.env() : { sat: 1, vig: 0, ca: 0, grain: 0, expo: 1 };   // TERROR.md
    gl.uniform4f(U.u_ex, P.expo * te.expo * (1 + 0.15 * o.nt), P.key, 2.0 + 3.4 * o.nt, P.adapt); gl.uniform1f(U.u_bk, bk); gl.uniform1f(U.u_bn, hdrOk ? 0.2 : 1); gl.uniform1f(U.u_sat, P.sat * te.sat); gl.uniform1f(U.u_ca, o.orbit ? 0 : P.ca + te.ca); gl.uniform1f(U.u_hurt, cam.hurt || 0);
    gl.uniform1f(U.u_time, o.now % 100); gl.uniform1f(U.u_grain, o.calm ? 0 : P.grain + te.grain); gl.uniform1f(U.u_vig, P.vign + te.vig); gl.uniform1f(U.u_nt, o.nt);
    pass(X, Q.co, PP.out, [img.t, B[0].t, ad.t]);
    if (S.taa) { U = prog(X, Q.sh, ['u_src']); gl.uniform2f(U.u_ts, 1 / PP.w, 1 / PP.h); gl.uniform1f(U.u_k, P.sharp); pass(X, Q.sh, null, [PP.out.t]); }
    else { U = prog(X, Q.fx, ['u_src']); gl.uniform2f(U.u_ts, 1 / PP.w, 1 / PP.h); gl.uniform1f(U.u_vig, 0); pass(X, Q.fx, null, [PP.out.t]); }
    for (i = 3; i >= 0; i--) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null); }
    gl.depthMask(true); gl.viewport(0, 0, X.cv.width, X.cv.height); S.fr++;
  }

  ACH.optica = { P: P, LIB: LIB, defs: defs, hdr: function () { return !!hdrOk; }, targets: targets, mats: mats, jitter: jitter, shift: shift, resolve: resolve, frame: function () { return S.fr; }, reset: function () { S.valid = false; },
    stats: function () { return { hdr: !!hdrOk, taa: !!S.taa, ssr: !!(Q && Q.ssr), frames: S.fr, size: [PP.w, PP.h] }; } };
})();
