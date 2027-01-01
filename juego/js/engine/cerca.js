/* ACHORADO — js/engine/cerca.js → ACH.cerca(props, x, y, rad): los props que pueden tocar ese punto, en el mismo orden de la lista.
   Los choques (collideCircle, pointBlocked, propAt de cada mundo) recorrían TODOS los props del distrito, cientos de veces por cuadro.
   Aquí se reparten en casillas de 64 px, una vez por paso del juego (los carros y las puertas se mueven). Quien llama sigue haciendo
   su prueba exacta. Fuera del juego en marcha (armando el nivel, pruebas de ruta) o con un radio grande devuelve la lista entera. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {}, C = 64, PAD = 22, NADA = [];
  function arma(P, s) {
    var ix = P._ix || (P._ix = { m: new Map(), n: 0, s: -1 }), i, q, a, b, k, l; ix.m.forEach(function (v) { v.length = 0; });
    for (i = 0; i < P.length; i++) {
      q = P[i]; if (!q || !(q.x1 >= q.x0) || !(q.y1 >= q.y0)) continue; var x1 = Math.floor((q.x1 + PAD) / C), y0 = Math.floor((q.y0 - PAD) / C), y1 = Math.floor((q.y1 + PAD) / C);
      for (a = Math.floor((q.x0 - PAD) / C); a <= x1; a++) for (b = y0; b <= y1; b++) { k = a * 8192 + b; l = ix.m.get(k); if (!l) ix.m.set(k, l = []); l.push(q); }
    }
    ix.n = P.length; ix.s = s; return ix;
  }
  ACH.cerca = function (P, x, y, rad) {
    var G = ACH.G; if (!G || G.state !== 'playing' || !G.simN || rad > 12) return P;
    var ix = P._ix; if (!ix || ix.s !== G.simN || ix.n !== P.length) ix = arma(P, G.simN); return ix.m.get(Math.floor(x / C) * 8192 + Math.floor(y / C)) || NADA;
  };
})();
