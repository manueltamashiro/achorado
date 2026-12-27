/* ACHORADO — js/engine/critica.js → ACH.critica: LA CRÍTICA (CRITICA.md)
   Al ganar un distrito, la prensa musical comenta la tocada: puntaje de 0 a 100, púas (1 a 5), una frase y tu mejor marca guardada.
     ritmo 30 (golpes a compás; con el 60 % ya es perfecto) · técnica 30 (contras, quites, paradas, varios de un golpe, jarana)
     aguante 25 (daño recibido y muertes) · público 15 (fans tumbados)
   Con la ayuda de ritmo apagada el ritmo se reparte entre lo demás (nadie pierde nota por jugar sin sonido).
   grade(G) → {score, parts, g, mark} · show(G, level) (hud.js, al armar la victoria) · best(level) · all()
   Marcas en localStorage 'achorado.critica.v1' = {nivel: {score, g, fans, t}} */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {}, KEY = 'achorado.critica.v1', mem = null;
  // de mejor a peor: nota mínima, nombre, frases de la prensa
  var G_ = [
    { k: 'S', min: 88, n: 5, name: 'ACHORADO', q: ['«Lima no veía algo así desde que había luz.»', '«Se fue el público, se fueron los zombies, y uno quería otra.»', '«Tocó con el alma y remató con la guitarra.»'] },
    { k: 'A', min: 72, n: 4, name: 'BRAVO', q: ['«Manda en la vereda. Le falta un pelito para la leyenda.»', '«Buen pulso, buena mano. Que alguien le pague.»', '«Hasta la paloma llevaba el compás.»'] },
    { k: 'B', min: 52, n: 3, name: 'CAUSA', q: ['«Cumplió. El barrio lo saluda.»', '«Hubo fallas, pero hubo sabor.»', '«Si golpea más a tiempo, el próximo llena.»'] },
    { k: 'C', min: 32, n: 2, name: 'TELONERO', q: ['«Abrió la noche. Alguien más la cerró.»', '«Ganas sí tiene. Metrónomo, no.»'] },
    { k: 'D', min: 0, n: 1, name: 'NOVATO', q: ['«El público lo mordió. Literalmente.»', '«La guitarra sufrió más que los zombies.»'] }
  ];
  var LB = { ritmo: 'Ritmo', tecnica: 'Técnica', aguante: 'Aguante', publico: 'Público' };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function load() { if (mem) return mem; try { mem = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { mem = {}; } return mem; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* solo en memoria */ } }
  function of(score) { for (var i = 0; i < G_.length; i++) if (score >= G_[i].min) return G_[i]; return G_[4]; }

  function grade(G) {
    var s = (G && G.stats) || {}, hits = s.golpes | 0, fans = Math.max(0, (G.fans | 0) - (G.fans0 | 0)), off = ACH.compas && ACH.compas.mode() === 'off';
    var need = Math.max(10, fans);   // la técnica se mide contra lo que peleaste, no en absoluto: un nivel corto no castiga
    var t = (s.contras | 0) * 1 + (s.quitesATiempo | 0) * 1.6 + (s.paradas | 0) * 1.6 + (s.multi | 0) * 0.8 + (s.remates | 0) * 0.6 + (s.tocadas | 0) * 2 + (s.jarana | 0) * 1.5;
    var p = {
      ritmo: hits >= 5 ? clamp((s.compas | 0) / hits / 0.6, 0, 1) : 0,
      tecnica: clamp(t / (need * 0.8 + 4), 0, 1),
      aguante: clamp(1 - (s.dano | 0) / (130 + fans * 5), 0, 1) * Math.pow(0.6, G.deaths | 0),
      publico: clamp(fans / 32, 0, 1)
    };
    var w = off ? { ritmo: 0, tecnica: 43, aguante: 36, publico: 21 } : { ritmo: 30, tecnica: 30, aguante: 25, publico: 15 }, sc = 0, k;
    for (k in w) sc += w[k] * p[k];
    sc = Math.round(sc); return { score: sc, parts: p, w: w, g: of(sc), fans: fans, off: off };
  }
  function record(level, R, G) {
    var m = load(), b = m[level], neu = !b || R.score > b.score; if (neu) { m[level] = { score: R.score, g: R.g.k, fans: R.fans, t: Math.round(G.time || 0) }; save(); }
    return { neu: neu, prev: b || null };
  }
  function el(t, c, p, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; if (p) p.appendChild(e); return e; }
  function picks(p, n) { var d = el('div', 'cr-picks', p); d.setAttribute('role', 'img'); d.setAttribute('aria-label', n + '/5'); for (var i = 0; i < 5; i++) { var s = el('i', i < n ? 'on' : '', d); s.style.animationDelay = (0.5 + i * 0.13) + 's'; } return d; }

  function show(G, level) {
    var win = document.getElementById('win'), po = win && win.querySelector('.poster'), st = po && po.querySelector('.stats'); if (!st) return null;
    var R = grade(G), rec = record(level, R, G), box = document.getElementById('critica'), cols = po.querySelector('.cr-cols');
    if (!cols) { cols = el('div', 'cr-cols'); po.insertBefore(cols, st); cols.appendChild(st); box = el('div', '', cols); box.id = 'critica'; }
    po.classList.add('con-critica'); box.innerHTML = '';
    el('p', 'cr-kick', box, 'LA CRÍTICA'); var h = el('div', 'cr-head', box); el('b', 'cr-score', h, String(R.score)); var hh = el('div', '', h); el('strong', 'cr-g', hh, R.g.name).classList.add('cr-' + R.g.k); picks(hh, R.g.n);
    el('p', 'cr-q', box, R.g.q[(R.score + (G.fans | 0)) % R.g.q.length]);
    var bars = el('div', 'cr-bars', box); for (var k in LB) { if (!R.w[k]) continue; var row = el('div', 'cr-bar', bars); el('span', '', row, LB[k]); var tr = el('i', '', row), f = el('u', '', tr); f.style.width = Math.round(R.parts[k] * 100) + '%'; el('b', '', row, String(Math.round(R.parts[k] * R.w[k]))); }
    el('p', 'cr-best' + (rec.neu ? ' neu' : ''), box, rec.neu ? (rec.prev ? '¡NUEVA MARCA! Antes: ' + rec.prev.score : '¡PRIMERA CRÍTICA DE ESTE DISTRITO!') : 'Tu mejor marca: ' + rec.prev.score);
    if (ACH.compas && R.g.n >= 4) ACH.compas.chord(true);
    if (ACH.logros) ACH.logros.onCritica(level, R, G);
    return R;
  }
  function best(level) { return load()[level] || null; }
  // texto corto para el selector de distritos (saltos.js): 'BRAVO · 78'. «main» cuenta la Gambetta
  function tag(id) { var b = best(id === 'main' ? 'gambetta' : id); return b ? of(b.score).name + ' · ' + b.score : ''; }
  ACH.critica = { grade: grade, show: show, best: best, all: load, tag: tag, of: of, picks: picks, GRADES: G_ };
})();
