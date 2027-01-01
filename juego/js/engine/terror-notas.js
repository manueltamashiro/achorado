/* ACHORADO — js/engine/terror-notas.js: los PAPELES (TERROR.md): una velita y una nota de alguien que ya no está. Dos por distrito.
   Se leen con E (el juego se detiene) y quedan en el DIARIO. Cuentan, de a pocos, quién es la Tapada y cómo se la aguanta.
   API: ACH.terrorNotas = { near(G), open(n), close(), freeze(G), drawables(G), NOTAS, list() } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var NOTAS = {
    gambetta: [
      ['Papel en un poste', 'Se cayó Don Lucho en la puerta y lo tapamos con una sábana. A las tres la sábana estaba en el piso, doblada. No los dejes tirados. Asegúrate.'],
      ['Cuaderno del grifo', 'Pasa todas las noches cuando se va la luz. Vestido largo, manto negro, un solo ojo. No corre. Pero cada vez que parpadeo está más cerca.']],
    cerro: [
      ['Carta a una hermana', 'Desde arriba se ve toda la avenida. Los postes se apagan uno por uno, como si alguien subiera por la cuesta. Ya van por nuestra calle.'],
      ['Tiza en una puerta', 'AQUÍ NO HAY NADIE. AQUÍ NO HAY NADIE. AQUÍ NO HAY NADIE. (La última línea es de otra letra.)']],
    miraflores: [
      ['Reporte del serenazgo', '02:14. Mujer con traje antiguo en el parque. Se le pide documento. No responde. 02:15. El colega voltea a llamar por radio. 02:15. El colega no está.'],
      ['Servilleta', 'Me metí debajo del carro y vi pasar los pies toda la noche. Unos arrastraban zapatillas. Otros, tacones. Los tacones se pararon a mi lado.']],
    costaverde: [
      ['Libreta mojada', 'El mar los devuelve. Los sacamos, los echamos en la arena y nos fuimos a almorzar. Al volver había huellas saliendo de cada uno.'],
      ['Papel en un salvavidas', 'La neblina entra a las seis. Si oyes que alguien canta bajito detrás, no es para ti. No voltees a contestar.']],
    barranco: [
      ['Foto sin fecha', 'El Puente de los Suspiros, 1861. Hay siete personas y una tapada al fondo. En la copia de mi abuela la tapada estaba más atrás.'],
      ['Libro de un museo', 'Saya y manto: así podían andar sin que nadie supiera quiénes eran. A una la enterraron con el manto puesto. Nadie quiso verle la cara.']],
    jesusmaria: [
      ['Historia clínica', 'El paciente no parpadea desde el martes. Dice que mientras la mire no avanza. Le cerramos los ojos para que descansara. Fue nuestro error.'],
      ['Aviso en un edificio', 'Vecinos: no abran aunque les toquen por su nombre. Sobre todo si les tocan por su nombre.']],
    sanfelipe: [
      ['Mensaje del portero', 'El ascensor sube solo al nueve y baja oliendo a flores. A flores de velorio. Yo ya no subo.'],
      ['Dibujo de una niña', 'Esta soy yo, este es mi papá y esta es la señora que vive en el pasillo. Ella no tiene cara porque dice que me la va a enseñar mañana.']],
    pueblolibre: [
      ['Etiqueta del museo', 'Manto de seda, siglo XVIII. Procedencia: tumba sin nombre. PIEZA AUSENTE. La vitrina se rompió desde adentro.'],
      ['Diario de un guardia', 'Le puse la linterna en la cara y tembló como papel quemado. Se deshizo. Gritó con mi voz.']],
    loreto: [
      ['Apuntes de una enfermera', 'Los que mordieron en el puerto llegaron primero. Les dimos algo para dormir: nada. Y nos agarraban la mano para que no la soltáramos.'],
      ['Pared de una bodega', 'Pilas. Compra pilas. No arroz, no agua: pilas.']],
    galeon: [
      ['Bitácora', 'Noche nueve. Falta un hombre y sobra una pasajera. Va cubierta y no come. La tripulación ha dejado de dormir para poder vigilarla.'],
      ['Última hoja', 'Nos turnamos para mirarla. Hoy me toca solo. Me arden los ojos.']],
    lince: [
      ['Volante pegado', 'SE BUSCA a mi esposo. Salió a comprar pan. Si lo ve, no se le acerque: ya volvió una vez y no era él.'],
      ['Recibo de la quinta', 'En la quinta vivimos doce. Anoche conté trece sombras en la pared. Hoy somos once.']],
    sanisidro: [
      ['Correo impreso', 'Asunto: persona en el piso 14. Seguridad confirma que en cámaras no aparece nadie. Se les recuerda no quedarse después de las siete.'],
      ['Nota en el Olivar', 'Creo que ya entendí. No nos persigue. Nos acompaña hasta que nos cansamos de mirarla.']]
  };
  var S = { id: null, list: [], open: null, t: 0, box: null };
  function sfx(n, d) { var a = ACH.audio; if (a && a.emit) { try { a.emit(n, d || {}); } catch (e) { /* nada */ } } }
  function on() { return !!(ACH.terror && ACH.terror.P.on) && !(ACH.tocada && ACH.tocada.on && ACH.tocada.on()); }
  function free(x, y, r) { var W = ACH.world; return x > 24 && y > 24 && x < W.W - 24 && y < W.H - 24 && !W.collideCircle(x, y, r); }
  function bases() {   // puntos del camino del nivel
    var W = ACH.world, base = (W.restPoints || []).concat(W.checkpoints || []); if (base.length < 3) base = base.concat((W.spawns || []).filter(function (s, i) { return i % 5 === 0; }));
    if (base.length < 3) Object.keys(W.places || {}).forEach(function (k) { var o = W.places[k]; if (o && isFinite(o.x) && isFinite(o.y) && !/salida|entrada/i.test(k)) base.push(o); });   // Miraflores no tiene descansos ni rondas: sus lugares
    return base;
  }
  function sitio(b, i, rad) {   // junto a una pared, a la vista de un punto del camino
    var W = ACH.world, a, r, x, y;
    for (r = 44; r <= 120; r += 12) for (a = 0; a < 16; a++) {
      x = Math.round(b.x + Math.cos(a * 0.3927 + i) * r); y = Math.round(b.y + Math.sin(a * 0.3927 + i) * r);
      if (free(x, y, rad || 6) && (W.collideCircle(x, y - 14, 4) || W.collideCircle(x + 14, y, 4) || W.collideCircle(x - 14, y, 4)) && W.los(b.x, b.y - 4, x, y)) return { x: x, y: y };
    }
    return null;
  }
  // Sitios donde pararse dispara una escena (la jefa de las Pizzas, el chifa del chef, el ascensor de la Torre Lucro): ahí ni papeles, ni velas, ni baúles
  function jefeCerca(c) {
    var W = ACH.world, P = W.places || {}, T = W.TILE || 16, e = P.pizzasEntrada, a = P.ascensor, D = W.terr || [], i;
    if (e && Math.hypot(e.x - c.x, e.y - c.y) < 200) return true;
    if (a && Math.hypot(a.x - c.x, a.y - c.y) < 56) return true;
    for (i = 0; i < D.length; i++) if (/^(d|arena)$/i.test(String(D[i].id)) && c.x > (D[i].c0 - 2) * T && c.x < (D[i].c1 + 3) * T && c.y > (D[i].r0 - 1) * T && c.y < (D[i].r1 + 2) * T) return true;
    return false;
  }
  function place() {   // siempre el mismo sitio en el mismo mapa
    var W = ACH.world, id = levelId(), L = NOTAS[id]; S.id = id; S.list = []; if (!L || !on()) return; var base = bases();
    L.forEach(function (n, i) {
      for (var q = 0; q < base.length; q++) {
        var b = base[(Math.floor((i + 0.6) / L.length * base.length) + q) % base.length]; if (!b || Math.hypot(b.x - W.start.x, b.y - W.start.y) < 120) continue;
        var best = sitio(b, i); if (!best || jefeCerca(best) || S.list.some(function (o) { return Math.hypot(o.x - best.x, o.y - best.y) < 90; })) continue;
        S.list.push({ id: 'papel-' + id + i, x: best.x, y: best.y, t: n[0], tx: n[1], i: i, read: false }); break;
      }
    });
  }
  function levelId() { try { return ACH.game && ACH.game.hereId ? ACH.game.hereId() : (ACH.world.id || 'gambetta'); } catch (e) { return ACH.world.id || 'gambetta'; } }
  function near(G) { if (S.id === null) place(); var p = G.player, b = null, bd = 20 * 20; S.list.forEach(function (n) { var q = (n.x - p.x) * (n.x - p.x) + (n.y - p.y) * (n.y - p.y); if (q < bd) { bd = q; b = n; } }); return b; }
  function tr(s) { try { return ACH.i18n && ACH.i18n.tr ? ACH.i18n.tr(s) || s : s; } catch (e) { return s; } }
  function open(n) {
    if (S.open) return; S.open = n; n.read = true; S.t = performance.now(); sfx('terror.papel');
    var d = document.createElement('div'); d.id = 'terNota'; d.setAttribute('role', 'dialog');
    d.innerHTML = '<div class="hoja"><h3></h3><p></p><small></small></div>'; d.querySelector('h3').textContent = tr(n.t); d.querySelector('p').textContent = tr(n.tx); var B = ACH.baules, dorso = B && B.list().length && !B.abierto() ? B.pista(n.i) : ''; if (dorso) { B.leido(n.i); var s = document.createElement('p'); s.className = 'dorso'; s.textContent = dorso; d.querySelector('p').after(s); } d.querySelector('small').textContent = tr(document.body.classList.contains('touch') ? 'Toca para guardar en el diario' : 'E para guardar en el diario');
    d.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); close(); }); (document.getElementById('stage') || document.body).appendChild(d); S.box = d;
    if (ACH.objetivo && ACH.objetivo.diario) { ACH.objetivo.diario(n.id, n.t, n.tx, { silent: true }); if (dorso) ACH.objetivo.diario(n.id + '-dorso', 'Al dorso del papel', dorso, { quiet: true }); }
  }
  function close() { if (!S.open || performance.now() - S.t < 350) return; S.open = null; if (S.box && S.box.parentNode) S.box.parentNode.removeChild(S.box); S.box = null; sfx('terror.papel'); if (ACH.input && ACH.input.releaseAll) ACH.input.releaseAll(); }
  window.addEventListener('keydown', function (e) { if (!S.open) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) close(); }, true);
  function freeze() { if (!S.open) return false; var I = ACH.input; if (I && I.anyPressed && I.anyPressed(['KeyE', 'Space', 'Escape', 'Enter'])) close(); return !!S.open; }   // control y táctil
  function draw(g, x, y, n) {   // velita y papel
    var c = (ACH.G && ACH.G.clock) || 0, f = Math.sin(c * 11 + n.x) > 0 ? 1 : 0, R = function (k, a, b, w, h) { g.fillStyle = k; g.fillRect(x + a, y + b, w, h); };
    R('#3a2c20', 0, -12, 1, 12); R('#cfc2a2', -3, -13, 6, 8); R('#a8987a', -3, -13, 6, 1); R('#8a1a1a', 0, -13, 1, 1);   // la hoja, clavada en un palo
    R('#4a4038', -2, -11, 4, 1); R('#4a4038', -2, -9, 3, 1); R('#4a4038', -2, -7, 4, 1);
    R('#c9bfa8', 4, -3, 1, 3); if (!n.read) R('#d8701a', 4, -5 - f, 1, 2 + f);
  }
  function drawables(G) { if (S.id === null) place(); var p = G.player; return S.list.filter(function (n) { return Math.abs(n.x - p.x) < 520 && Math.abs(n.y - p.y) < 420; }).map(function (n) { return { x: n.x, y: n.y, draw: function (g, cx, cy) { draw(g, Math.round(n.x - cx), Math.round(n.y - cy), n); } }; }); }
  (ACH.levelHooks = ACH.levelHooks || []).push(function () { S.id = null; S.list = []; });
  ACH.terrorNotas = { NOTAS: NOTAS, base: bases, sitio: sitio, jefeCerca: jefeCerca, near: near, open: open, close: close, freeze: freeze, drawables: drawables, list: function () { if (S.id === null) place(); return S.list; } };
})();
