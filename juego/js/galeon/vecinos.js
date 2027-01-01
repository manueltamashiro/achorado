/* ACHORADO — js/galeon/vecinos.js: los sobrevivientes de «El galeón», sus datos reales, sus tiendas y las comidas nuevas (CHORRILLOS.md §5).
   Copia adaptada de js/pueblolibre/vecinos.js.
   - DOÑA FORTUNATA (vecina del malecón, en la Plaza Matriz de San Pedro) · DON OLAYA (pescador, en la punta del muelle: su bote te lleva al
     galeón) · EL COCINERO (prisionero en una jaula de la bodega: la abre barco.js; al presentarse te da la llave del alcázar)
   - Los datos salen de ../diseno/investigacion-chorrillos-nivel.md (solo los que no llevan ⚠). La historia de los piratas es del CALLAO:
     nunca se dice que hubo piratas en Chorrillos (el galeón es ficción).
   - E: la primera vez, presentación. Después, menú CUÉNTAME DE CHORRILLOS / COMPRAR / (LLÉVAME AL GALEÓN) / CHAU. Cada dato nuevo: +5 XP y
     diario 'gn-dato-<id>-<n>'.
   API: ACH.gn.vecinos = { list(), datos() → {n, total}, talk(id), state(), openShop, ITEMS, VDATA }   Debug: ACH.debug.gn.vecinos */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var M = ACH.gn = ACH.pl = ACH.jm = ACH.gn || ACH.jm || {}; M.systems = M.systems || [];
  if (!M.register) M.register = function (s) { if (M.systems.indexOf(s) < 0) M.systems.push(s); return s; };
  var T = 16, NEAR_R = 26, XP_DATO = 5;

  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
  function sfx(n, d) { if (M.sfx) M.sfx(n, d); }
  function toast(t) { if (M.toast) M.toast(t); }
  function ftext(x, y, s, c) { if (ACH.fx && typeof ACH.fx.text === 'function') { try { ACH.fx.text(x, y, s, c); } catch (e) { /* nada */ } } }
  function W() { return ACH.world || {}; }
  function flag(k, v) { return M.flag ? M.flag(k, v) : undefined; }
  function dlgOn() { try { return !!(ACH.dialogo && ACH.dialogo.active && ACH.dialogo.active()); } catch (e) { return false; } }
  function shopOn() { try { return !!(ACH.tienda && ACH.tienda.isOpen && ACH.tienda.isOpen()); } catch (e) { return false; } }
  function talk(lines, cb) { if (M.talk) return M.talk(lines, cb); if (cb) cb(); return false; }
  function addXP(n) { try { if (ACH.hab && typeof ACH.hab.addXP === 'function') return ACH.hab.addXP(n, true); } catch (e) { /* nada */ } return 0; }
  function CFG() { return (ACH.ent && ACH.ent.CFG) || {}; }
  function tr(s) { try { var I = ACH.i18n, r = I && I.tr ? I.tr(String(s)) : null; return r == null ? s : r; } catch (e) { return s; } }
  function giveItems(x, y, items) {
    var I = ACH.inv; if (!I) return;
    items.forEach(function (it) { var left = it.n; try { left = I.add ? I.add(it.id, it.n) : it.n; } catch (e) { left = it.n; } if (left > 0 && I.drop) { try { I.drop(x, y, [{ id: it.id, n: left }], false); } catch (e2) { /* nada */ } } });
  }
  function cageShut() { var B = M.barco; try { return !!(B && B.jaulaAbierta && !B.jaulaAbierta()); } catch (e) { return false; } }

  /* =====================================================================================
     COMIDAS NUEVAS (ACH.inv.defs) Y TIENDAS (ACH.VENDEDORES_DATA)
     ===================================================================================== */
  function eat(id, p, hp, st) {
    var C = CFG();
    if (p.hp >= C.hpMax && !(st && p.stamina < C.staminaMax - 1)) { toast('Estás al cien, causa. Guárdalo.'); return false; }
    var I = ACH.inv; if (!I || !I.take || !I.take(id, 1)) return false;
    sfx('item.eat', { x: p.x, y: p.y });
    var before = p.hp; p.hp = Math.min(C.hpMax || 100, p.hp + hp);
    var msg = '+' + Math.round(p.hp - before) + ' vida';
    if (st) { p.stamina = C.staminaMax || 100; p.exhausted = false; msg += ' · aliento lleno'; }
    toast(msg);
    return true;
  }
  var ITEMS = {
    jaleaPescado: { name: 'JALEA DE PESCADO', unit: 'jalea', plural: 'jaleas', stack: 3, fx: '+40 VIDA', tint: '#e8b060',
      desc: 'Pescado y mariscos fritos, crocantes, con yuca, salsa criolla y limón. De los puestos del muelle: la pesca del día.', use: { fn: function (id, p) { return eat(id, p, 40); } } },
    pejerreyFrito: { name: 'PEJERREY FRITO', unit: 'pejerrey frito', plural: 'pejerreyes fritos', stack: 3, fx: '+30 VIDA · ALIENTO LLENO', tint: '#d8a050',
      desc: 'Pejerreyes arrebozados, doraditos, con su arroz y su limón. Los pescadores de Chorrillos hasta le hacen festival.', use: { fn: function (id, p) { return eat(id, p, 30, true); } } },
    galletaBarco: { name: 'GALLETA DE BARCO', unit: 'galleta de barco', plural: 'galletas de barco', stack: 8, fx: '+15 VIDA', tint: '#c8a070',
      desc: 'Galleta dura, sin sal, que aguanta meses en la bodega sin malograrse. Hay que remojarla… o tener buenos dientes.', use: { fn: function (id, p) { return eat(id, p, 15); } } },
    limonada: { name: 'LIMONADA', unit: 'limonada', plural: 'limonadas', stack: 4, fx: '+10 VIDA · ALIENTO LLENO', tint: '#d8f07a',
      desc: 'Limonada fresquita del cocinero del barco. «Contra el escorbuto», dice él.', use: { fn: function (id, p) { return eat(id, p, 10, true); } } },
    // también en Pueblo Libre (si esa página no está cargada, se definen aquí; los íconos son los de js/pueblolibre/arte.js)
    ceviche: { name: 'CEVICHE', unit: 'ceviche', plural: 'ceviches', stack: 3, fx: '+30 VIDA · ALIENTO LLENO', tint: '#f3f3ea',
      desc: 'Pescado en limón con cebolla morada, ají limo, camote y choclo. Despierta a un muerto (bueno, casi).', use: { fn: function (id, p) { return eat(id, p, 30, true); } } },
    picarones: { name: 'PICARONES', unit: 'porción de picarones', plural: 'porciones de picarones', stack: 4, fx: '+20 VIDA', tint: '#c87a3a',
      desc: 'Aros de zapallo y camote fritos, con miel de chancaca.', use: { fn: function (id, p) { return eat(id, p, 20); } } }
  };
  function registerItems() {
    var I = ACH.inv, D = I && I.defs; if (!D) return;
    for (var id in ITEMS) if (!D[id] || D[id]._gn) { var d = {}; for (var k in ITEMS[id]) d[k] = ITEMS[id][k]; d._jm = true; d._gn = true; D[id] = d; }
    try { if (M.art && M.art.ensure) M.art.ensure(); } catch (e) { /* íconos provisorios */ }
  }
  var VDATA = {
    fortunata: { name: 'DOÑA FORTUNATA', titulo: 'LA CANASTA DE DOÑA FORTUNATA', nivel: 'galeon', frase: '¡Emoliente calientito, picarones! Para el frío de la garúa.',
      stock: [{ id: 'emoliente', precio: 2 }, { id: 'picarones', precio: 3 }, { id: 'agua', precio: 1 }, { id: 'curitas', precio: 2 }] },
    olaya: { name: 'DON OLAYA', titulo: 'EL PUESTO DE DON OLAYA', nivel: 'galeon', frase: 'La pesca del día, hermano. Fresquita, del muelle a la sartén.',
      stock: [{ id: 'ceviche', precio: 5 }, { id: 'jaleaPescado', precio: 5 }, { id: 'pejerreyFrito', precio: 4 }, { id: 'cuerdas', precio: 2 }] },
    cocinerogn: { name: 'EL COCINERO', titulo: 'LA COCINA DEL GALEÓN', nivel: 'galeon', frase: 'Lo que quedó en la despensa, grumete. Ron no hay: limonada.',
      stock: [{ id: 'galletaBarco', precio: 1 }, { id: 'limonada', precio: 2 }, { id: 'curitas', precio: 2 }, { id: 'agua', precio: 1 }] }
  };
  var NOPLATA = 'Sin sencillo no hay yapa, casero.';
  function registerVendors() {
    var VD = ACH.VENDEDORES_DATA = ACH.VENDEDORES_DATA || {};
    for (var id in VDATA) if (!VD[id] || VD[id]._jm) { var d = JSON.parse(JSON.stringify(VDATA[id])); d._jm = true; VD[id] = d; }
  }
  var msgObs = null;
  function watchNoMoney() {
    if (msgObs || typeof MutationObserver !== 'function') return;
    var el = document.querySelector('#tienda .tienda-msg'); if (!el) return;
    msgObs = new MutationObserver(function () {
      var Ti = ACH.tienda, v = Ti && Ti.vendor ? Ti.vendor() : null, np = tr(NOPLATA);
      if (v && VDATA[v] && /alcanza|afford|足り/i.test(el.textContent) && el.textContent !== np) el.textContent = np;
    });
    msgObs.observe(el, { childList: true, characterData: true, subtree: true });
  }
  function openShop(id, at) {
    var Ti = ACH.tienda; if (!Ti || typeof Ti.open !== 'function') return false;
    registerVendors();
    var ok = false; try { ok = Ti.open(id, at || null); } catch (e) { ok = false; }
    if (ok) watchNoMoney();
    return ok;
  }

  /* =====================================================================================
     LOS VECINOS Y SUS DATOS ([voz del personaje, texto del diario]; fuentes en ../diseno/investigacion-chorrillos-nivel.md)
     ===================================================================================== */
  function L(quien, nombre, cara, texto) { return { quien: quien, nombre: nombre, cara: cara || 'habla', texto: texto }; }
  function AX(cara, texto) { return { quien: 'alexander', cara: cara, texto: texto }; }
  var V = [
    { id: 'fortunata', name: 'DOÑA FORTUNATA', shop: 'fortunata', at: 'fortunata',
      intro: [
        L('fortunata', 'DOÑA FORTUNATA', 'sorpresa', '¡Ay, hijito! ¿Viste eso? ¡Un barco de piratas, con velas y todo, en nuestra bahía!'),
        AX('serio', 'Lo vi desde la baranda, señora. ¿Vio a los piratas con unas neveras?'),
        L('fortunata', 'DOÑA FORTUNATA', 'serio', 'Bajaron del Morro con unas cajas blancas y se fueron en su lancha al galeón. Don Olaya, el pescador del muelle, tiene bote.'),
        L('fortunata', 'DOÑA FORTUNATA', 'habla', 'Fortunata, para servirte. Toda la vida en el malecón. De Chorrillos te cuento lo que quieras.')],
      datos: [
        ['Al pueblo lo fundaron como San Pedro de los Chorrillos. El nombre viene de los chorrillos de agua dulce que caían del acantilado, frente a la playa Agua Dulce.',
          'Chorrillos se fundó como San Pedro de los Chorrillos; el nombre viene de los chorrillos de agua dulce que caían del acantilado frente a la playa Agua Dulce.'],
        ['Empezó como un pueblo de pescadores. Por eso es San Pedro: el patrón de los pescadores.',
          'Chorrillos empezó como pueblo de pescadores; por eso su patrón es San Pedro, patrón de los pescadores.'],
        ['Al ladito del Morro hubo un pueblo antiguo, de antes de los españoles: Armatambo.',
          'Junto al Morro Solar hubo un asentamiento prehispánico, Armatambo.'],
        ['Como distrito, lo creó una ley del 2 de enero de 1857, del presidente Ramón Castilla. Cada año se celebra.',
          'El distrito de Chorrillos se creó el 2 de enero de 1857, por ley promulgada por Ramón Castilla.'],
        ['En el siglo XIX, Chorrillos era el balneario de moda de Lima. Toda la gente elegante veraneaba aquí.',
          'En el siglo XIX Chorrillos fue el balneario de moda de Lima, balneario de lujo hasta fines de ese siglo.'],
        ['Y fue el primer distrito de Lima con alumbrado público a gas. ¡Antes que nadie!',
          'Chorrillos fue el primer distrito de Lima con alumbrado público a gas.'],
        ['Esta es la Plaza Matriz de San Pedro, frente a la parroquia, en el Malecón Grau. La arreglaron y le restauraron su pileta original.',
          'La Plaza Matriz de San Pedro está frente a la parroquia, en el Malecón Grau; se remodeló con su pileta original restaurada.']],
      react: { 0: [AX('feliz', 'Chorrillos por los chorritos de agua… Tiene sentido.')], 4: [AX('picaro', 'Balneario de moda… y ahora de piratas zombies. Qué decadencia.')] },
      fin: 'Ya te conté todito, hijito. Anda al muelle, y abrígate, que la garúa no perdona.', gift: [{ id: 'emoliente', n: 1 }, { id: 'picarones', n: 1 }], giftTxt: 'Doña Fortunata te regaló un emoliente y unos picarones.' },
    { id: 'olaya', name: 'DON OLAYA', shop: 'olaya', at: 'olaya', ferry: true,
      intro: [
        L('olaya', 'DON OLAYA', 'sorpresa', '¡Alto ahí! … Ah, estás vivo. Pensé que eras otro pirata de esos, hermano.'),
        AX('serio', 'Necesito llegar a ese galeón, don. Se llevaron unas neveras que son importantísimas.'),
        L('olaya', 'DON OLAYA', 'serio', 'Mi bote te lleva. Pero ojo: arriba son un montón, y el capitán es grandazo. Panzaeburro le dicen, como el cielo gris de Lima.'),
        L('olaya', 'DON OLAYA', 'habla', 'Olaya, como el héroe. Pescador de este muelle desde chiquito. Cuando quieras, zarpamos.')],
      datos: [
        ['José Olaya fue un pescador chorrillano. Llevaba a nado los mensajes de los patriotas entre Chorrillos y el Callao. Lo capturaron y lo fusilaron el 29 de junio de 1823.',
          'José Olaya, pescador chorrillano, llevaba a nado mensajes de los patriotas entre Chorrillos y el Callao; fue capturado y fusilado el 29 de junio de 1823.'],
        ['El 29 de junio, día de San Pedro y San Pablo, es el Día del Pescador: hay misa, procesión en tierra, y la procesión en el mar con San Pedro, que sale del muelle. Todos los botes desfilan.',
          'El 29 de junio (San Pedro y San Pablo, Día del Pescador) hay misa, procesión en tierra y procesión marina con la imagen de San Pedro desde el muelle de Chorrillos, con desfile de botes.'],
        ['Esa procesión la organiza el sindicato de pescadores. Se llama José Silverio Olaya Balandra, como el héroe. El espacio del muelle se lo asignaron en 1997.',
          'El Sindicato de Pescadores Artesanales «José Silverio Olaya Balandra» organiza la procesión de San Pedro; su espacio en el muelle se asignó en 1997.'],
        ['En este muelle se pasea en bote, se pesca desde el muelle, y en los puestos te cocinan la pesca del día.',
          'En el muelle de pescadores de Chorrillos hay paseos en bote, pesca desde el muelle y puestos que cocinan la pesca del día.'],
        ['Aquí todavía hay un carpintero que hace chalanas y botes de madera a mano, como antes.',
          'Un carpintero chorrillano sigue haciendo chalanas y botes de madera a mano.'],
        ['Los pescadores de Chorrillos hasta tenemos un Festival del Pejerrey. ¡Así de rico es!',
          'Los pescadores de Chorrillos celebran un Festival del Pejerrey.'],
        ['Ese muelle de al lado es del Club Regatas Lima. Lo fundaron el 26 de abril de 1875. Sus colores: celeste, blanco y negro.',
          'El Club Regatas Lima, con muelle propio en Chorrillos, se fundó el 26 de abril de 1875; sus colores son celeste, blanco y negro.']],
      react: { 0: [AX('serio', 'Cruzar a nado hasta el Callao con mensajes… Eso sí es ser achorado.')] },
      fin: 'Ya te conté todo, hermano. ¿Zarpamos o qué?', gift: [{ id: 'pejerreyFrito', n: 1 }, { id: 'jaleaPescado', n: 1 }], giftTxt: 'Don Olaya te regaló un pejerrey frito y una jalea.' },
    { id: 'cocinerogn', name: 'EL COCINERO', shop: 'cocinerogn', at: 'cocinero', fixed: true,
      intro: [
        L('cocinerogn', 'EL COCINERO', 'feliz', '¡Libre! ¡Por fin! Tres días en esa jaula comiendo galleta dura. ¡Gracias, grumete!'),
        AX('serio', '¿Y usted quién es? ¿No es pirata?'),
        L('cocinerogn', 'EL COCINERO', 'serio', 'Era el cocinero de este barco, antes de que la tripulación se volviera zombie. Me encerraron porque no quise cocinarles… cerebros.'),
        L('cocinerogn', 'EL COCINERO', 'serio', 'Las neveras que buscas las tiene el Capitán Panzaeburro en el alcázar, con la Contramaestre Garúa. Toma: la llave de la reja.'),
        L('cocinerogn', 'EL COCINERO', 'habla', 'Pero primero hunde esas chalanas desde la batería, que si no, suben más. Y si quieres, te cuento de los piratas de verdad, los del Callao.')],
      datos: [
        ['Los piratas de verdad nunca vinieron a Chorrillos, ojo: todo lo que te voy a contar pasó en el Callao. El inglés Francis Drake llegó al Callao el 15 de febrero de 1579. La costa estaba casi sin defensas y se llevó barcos mal armados del puerto.',
          'Francis Drake llegó al Callao el 15 de febrero de 1579; la costa estaba casi indefensa y tomó barcos mal armados en el puerto.'],
        ['Después Drake persiguió al Nuestra Señora de la Concepción, al que le decían «Cacafuego», y lo capturó cerca de Esmeraldas, en Ecuador, el 1 de marzo de 1579. Fue su mayor botín.',
          'Drake capturó el Nuestra Señora de la Concepción («Cacafuego») cerca de Esmeraldas (Ecuador) el 1 de marzo de 1579: su mayor botín.'],
        ['En julio de 1615 vino el holandés Joris van Spilbergen. Le ganó a una escuadra española frente a Cañete… pero al Callao no pudo entrar: estaba bien defendido.',
          'El holandés Joris van Spilbergen venció a una escuadra española frente a Cañete en julio de 1615, pero no pudo entrar al Callao por sus defensas.'],
        ['En 1624 llegó la Flota de Nassau: once barcos holandeses, con la nave capitana Amsterdam, al mando de Jacques l\'Hermite. Bloquearon el Callao desde el 9 de mayo.',
          'La Flota de Nassau (11 barcos, nave capitana Amsterdam), al mando de Jacques l\'Hermite, bloqueó el Callao desde el 9 de mayo de 1624.'],
        ['El almirante l\'Hermite se enfermó y murió frente al Callao, el 2 de junio de 1624.',
          'Jacques l\'Hermite murió frente al Callao el 2 de junio de 1624.'],
        ['Después de ese susto se hizo un gran plan de defensa: el virrey Mancera levantó la muralla del Callao.',
          'Tras el bloqueo de 1624 se emprendió un plan de defensa: el virrey Mancera levantó la muralla del Callao.'],
        ['Y después del terremoto y maremoto de 1746, el virrey Manso de Velasco mandó hacer la fortaleza del Real Felipe, desde 1747. Se llama así por el rey Felipe V. Hoy es el Museo del Ejército.',
          'Tras el terremoto y maremoto de 1746, el virrey Manso de Velasco ordenó construir la fortaleza del Real Felipe (desde 1747, obra hasta 1774), llamada así por Felipe V; hoy es Museo del Ejército.']],
      react: { 0: [AX('sorpresa', '¿Drake? ¿El pirata de los libros? ¿En el Callao?')], 3: [AX('serio', 'Once barcos… y yo aquí peleando con uno solo.')] },
      fin: 'Ya te conté todo, grumete. Anda, que el Capitán no espera… y el barco tampoco.', gift: [{ id: 'galletaBarco', n: 3 }, { id: 'limonada', n: 1 }], giftTxt: 'El cocinero te regaló tres galletas de barco y una limonada.' }
  ];
  var TOTAL = V.reduce(function (a, v) { return a + v.datos.length; }, 0);
  var BYID = {}; V.forEach(function (v) { BYID[v.id] = v; });
  var PISTA = {
    fortunata: ['gn-neveras', 'Las neveras, en el galeón', 'Doña Fortunata, vecina del malecón: los piratas bajaron del Morro con unas cajas blancas y se fueron en su lancha al galeón. Don Olaya, el pescador del muelle, tiene bote.'],
    cocinerogn: ['gn-llave', 'La llave del alcázar', 'El cocinero del galeón: el Capitán Panzaeburro y la Contramaestre Garúa tienen las neveras en el alcázar. Me dio la llave de la reja. Antes hay que hundir las chalanas desde la batería.']
  };

  /* ---------------- estado ---------------- */
  var near = null, menu = null, busy = false, placed = false;
  function diaryEntries() { try { var O = ACH.objetivo; return O && O.entradas ? O.entradas() : []; } catch (e) { return []; } }
  function diaryCount(id) { var pre = 'gn-dato-' + id + '-', n = 0; diaryEntries().forEach(function (e) { if (e.id.indexOf(pre) === 0) n++; }); return n; }
  function n0(v) { var f = +flag('datos.' + v.id) || 0; return Math.min(v.datos.length, Math.max(f, diaryCount(v.id))); }
  function totalHeard() { var n = 0; V.forEach(function (v) { n += n0(v); }); return n; }
  function freeNear(x, y, r) {
    var w = W(); if (!w.collideCircle || !w.collideCircle(x, y, r)) return { x: x, y: y };
    for (var d = 4; d <= 96; d += 4) for (var a = 0; a < 12; a++) { var nx = x + Math.cos(a / 12 * 6.283) * d, ny = y + Math.sin(a / 12 * 6.283) * d; if (!w.collideCircle(nx, ny, r)) return { x: nx, y: ny }; }
    return { x: x, y: y };
  }
  function placeAll() {
    var P = W().places || {}, s = W().start || { x: 40, y: 40 };
    V.forEach(function (v, i) { var q = P[v.at] || { x: s.x + (4 + i * 3) * T, y: s.y }; var f = v.fixed ? q : freeNear(q.x, q.y, 5); v.x = f.x; v.y = f.y; });
    placed = true;
  }
  function locked(v) { return v.id === 'cocinerogn' && cageShut(); }

  /* =====================================================================================
     MENÚ: CUÉNTAME / COMPRAR / (LLÉVAME AL GALEÓN) / CHAU
     ===================================================================================== */
  var CSS = '#gnMenu{position:absolute;left:50%;bottom:calc(var(--u,2px)*58);transform:translateX(-50%) rotate(-.6deg);z-index:7;display:none;flex-direction:column;gap:calc(var(--u,2px)*2);' +
    'min-width:calc(var(--u,2px)*150);max-width:92%;padding:calc(var(--u,2px)*4) calc(var(--u,2px)*6);background:#0b0a0d;border:calc(var(--u,2px)*1) solid #3ad6ff;box-shadow:calc(var(--u,2px)*2) calc(var(--u,2px)*2) 0 #ffe500;font-family:var(--display,"Arial Black",sans-serif)}' +
    '#gnMenu.on{display:flex}#gnMenu .bk{margin:0;font-size:calc(var(--u,2px)*4.5);letter-spacing:.14em;color:#ff2e88;font-family:var(--pixel,monospace)}' +
    '#gnMenu h3{margin:0 0 calc(var(--u,2px)*1);font-weight:400;font-size:calc(var(--u,2px)*9);line-height:1;color:#ffe500;text-shadow:calc(var(--u,2px)*1) calc(var(--u,2px)*1) 0 #2a62d0}' +
    '#gnMenu button{display:flex;align-items:center;justify-content:space-between;gap:calc(var(--u,2px)*4);font-family:inherit;font-size:calc(var(--u,2px)*6.5);padding:calc(var(--u,2px)*2) calc(var(--u,2px)*4);background:#131015;color:#f2f2f2;border:calc(var(--u,2px)*1) solid #2a2630;cursor:pointer;outline:none;text-align:left;min-height:32px}' +
    '#gnMenu button.sel{border-color:#3ad6ff;color:#3ad6ff;background:rgba(58,214,255,.12)}#gnMenu button small{font-family:var(--pixel,monospace);font-size:calc(var(--u,2px)*4.5);color:#9a96a2}' +
    '#gnMenu button b{color:#ffe500;font-weight:400;margin-right:calc(var(--u,2px)*2)}#gnMenu .gnm-ft{margin:0;font-family:var(--pixel,monospace);font-size:calc(var(--u,2px)*4);color:#8a8692;text-align:center}' +
    'body.touch #gnMenu .gnm-ft{display:none}body.touch #gnMenu button{min-height:44px;font-size:max(13px,calc(var(--u,2px)*6.5))}';
  var EL = null;
  function buildMenu() {
    if (EL) return EL;
    var st = document.getElementById('stage') || document.body;
    var sty = document.createElement('style'); sty.textContent = CSS; document.head.appendChild(sty);
    EL = document.createElement('div'); EL.id = 'gnMenu'; EL.setAttribute('data-ui', '');
    EL.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    EL.addEventListener('click', function (e) { var b = e.target && e.target.closest ? e.target.closest('button') : null; if (!b || !menu) return; e.preventDefault(); e.stopPropagation(); choose(+b.getAttribute('data-i')); });
    st.appendChild(EL);
    return EL;
  }
  function optsFor(v) {
    var o = [], n = n0(v), m = v.datos.length;
    if (v.ferry) o.push({ k: 'ferry', t: 'LLÉVAME AL GALEÓN', s: '' });
    o.push({ k: 'cuenta', t: 'CUÉNTAME DE CHORRILLOS', s: n >= m ? 'YA TE LO CONTÓ TODO' : n + '/' + m });
    if (v.shop) o.push({ k: 'compra', t: 'COMPRAR', s: '' });
    o.push({ k: 'chau', t: 'CHAU', s: '' });
    return ACH.vidas ? ACH.vidas.opt(v, o) : o;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function renderMenu() {
    if (!menu) return;
    var v = menu.v, h = '<p class="bk">' + esc(tr('DATOS DE CHORRILLOS') + ' ' + totalHeard() + '/' + TOTAL) + '</p><h3>' + esc(tr(v.name)) + '</h3>';
    menu.opts.forEach(function (o, i) { h += '<button type="button" tabindex="-1" data-i="' + i + '" class="' + (i === menu.sel ? 'sel' : '') + '"><span><b>' + (i + 1) + '</b>' + esc(tr(o.t)) + '</span><small>' + esc(o.s ? tr(o.s) : '') + '</small></button>'; });
    h += '<p class="gnm-ft">' + esc(tr('↑↓ + ENTER · 1–' + menu.opts.length + ' · ESC = CHAU')) + '</p>';
    buildMenu().innerHTML = h;
  }
  // el juego queda en pausa mientras el menú está abierto (ACH.inv.isOpen; se copian las marcas `_xxx` de la cadena)
  function wrapIsOpen() {
    var I = ACH.inv; if (wrapIsOpen.done || !I || typeof I.isOpen !== 'function') return;
    var prev = I.isOpen, w = function () { return !!menu || prev.apply(this, arguments); };
    for (var k in prev) if (Object.prototype.hasOwnProperty.call(prev, k) && k.charAt(0) === '_') w[k] = prev[k];
    w._gnMenu = true; w._plMenu = true; w._jmMenu = true; w._brMenu = true; w._brPrev = prev;
    I.isOpen = w; wrapIsOpen.done = true;
  }
  function openMenu(v) {
    if (menu || busy) return false;
    wrapIsOpen();
    menu = { v: v, opts: optsFor(v), sel: 0 };
    renderMenu(); EL.classList.add('on');
    try { if (ACH.input && ACH.input.reset) ACH.input.reset(); } catch (e) { /* nada */ }
    sfx('ui.ok');
    return true;
  }
  function closeMenu(silent) {
    if (!menu) return;
    menu = null; if (EL) EL.classList.remove('on');
    try { if (ACH.input && ACH.input.reset) ACH.input.reset(); } catch (e) { /* nada */ }
    if (!silent) sfx('ui.back');
  }
  function choose(i) {
    if (!menu) return;
    var o = menu.opts[i], v = menu.v; if (!o) return;
    closeMenu(true);
    if (o.k === 'cuenta') tell(v);
    else if (o.k === 'vida') { busy = true; ACH.vidas.cuenta(v, talk, function () { busy = false; reopen(v); }); }   // lo suyo (js/engine/vidas.js)
    else if (o.k === 'compra') { if (!openShop(v.shop, { x: v.x, y: v.y })) toast(v.name + ': «Ahorita no tengo nada, casero.»'); }
    else if (o.k === 'ferry') ferry(v);
    else sfx('ui.back');
  }
  function ferry(v) {
    busy = true;
    talk([L(v.id, v.name, 'feliz', '¡Sube, hermano! Agárrate fuerte, que hay oleaje.')], function () {
      busy = false;
      var B = M.barco; if (B && B.ferry) { try { B.ferry(); } catch (e) { console.warn('[ACHORADO gn] ferry', e); } }
    });
  }
  try {
    if (ACH.input && ACH.input.addKeyFilter) ACH.input.addKeyFilter(function (e) {
      if (!menu) return false;
      var c = e.code || e.key;
      if (c === 'KeyM' || c === 'F3' || e.ctrlKey || e.metaKey) return false;
      if (e.repeat) return true;
      if (c === 'ArrowUp' || c === 'KeyW') { menu.sel = (menu.sel + menu.opts.length - 1) % menu.opts.length; renderMenu(); sfx('ui.move'); }
      else if (c === 'ArrowDown' || c === 'KeyS') { menu.sel = (menu.sel + 1) % menu.opts.length; renderMenu(); sfx('ui.move'); }
      else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space' || c === 'KeyE') choose(menu.sel);
      else if (c === 'Escape' || c === 'KeyQ') closeMenu(false);
      else { var m = /^(Digit|Numpad)([1-9])$/.exec(c); if (m) choose(+m[2] - 1); }
      return true;
    });
  } catch (e) { console.warn('[ACHORADO gn] vecinos keyFilter', e); }
  setInterval(function () { var G = ACH.G; if (menu && G && G.state !== 'playing') closeMenu(true); }, 250);

  /* =====================================================================================
     HABLAR
     ===================================================================================== */
  function reopen(v) { setTimeout(function () { var G = ACH.G; if (G && G.state === 'playing' && !dlgOn() && !shopOn() && near === v) openMenu(v); }, 60); }
  function tell(v) {
    var n = n0(v), m = v.datos.length;
    if (n >= m) { busy = true; talk([L(v.id, v.name, 'feliz', v.fin)], function () { busy = false; }); return; }
    var d = v.datos[n], lines = [L(v.id, v.name, 'habla', d[0])].concat(v.react && v.react[n] ? v.react[n] : []);
    busy = true;
    talk(lines, function () {
      busy = false;
      flag('datos.' + v.id, n + 1);
      var isNew = false;
      try { var O = ACH.objetivo; if (O && O.diario) isNew = O.diario('gn-dato-' + v.id + '-' + (n + 1), 'DATOS DE CHORRILLOS · ' + totalHeard() + '/' + TOTAL, v.name + ': ' + d[1], { quiet: true }); } catch (e) { isNew = false; }
      var tot = totalHeard();
      if (isNew) { addXP(XP_DATO); toast('DATOS DE CHORRILLOS ' + tot + '/' + TOTAL + ' · +' + XP_DATO + ' XP'); sfx('ui.ok'); ftext(v.x, v.y - 40, '+' + XP_DATO + ' XP', '#3ad6ff'); }
      else toast('DATOS DE CHORRILLOS ' + tot + '/' + TOTAL + ' · ya lo tenías en el diario');
      if (n + 1 >= m && isNew && !flag('regalo.' + v.id)) {
        flag('regalo.' + v.id, true);
        giveItems(v.x + 10, v.y + 8, v.gift);
        setTimeout(function () { toast(v.giftTxt + ' · ¡te contó todo!'); sfx('ui.ok'); }, 900);
      }
      if (tot >= TOTAL && isNew) setTimeout(function () { toast('¡DATOS DE CHORRILLOS ' + TOTAL + '/' + TOTAL + '! Ya eres chorrillano de corazón.'); }, 1800);
      reopen(v);
    });
  }
  function introDone(v) {
    var pq = PISTA[v.id]; if (pq) { try { if (ACH.objetivo && ACH.objetivo.diario) ACH.objetivo.diario(pq[0], pq[1], pq[2]); } catch (e) { /* nada */ } }
    if (v.id === 'cocinerogn' && !flag('llave')) {
      flag('llave', true); sfx('ui.ok');
      setTimeout(function () { toast('Tienes la LLAVE DEL ALCÁZAR. Primero: la batería de cañones.'); }, 300);
    }
  }
  function interact(G, v) {
    if (busy || menu) return;
    if (!flag('met.' + v.id) && v.intro) {
      busy = true; flag('met.' + v.id, true);
      talk(v.intro, function () { busy = false; introDone(v); reopen(v); });
      return;
    }
    openMenu(v);
  }

  /* ---------------- E: envolver ACH.armas.update (el vecino gana a lo demás) ---------------- */
  function computeNear(G) {
    var p = G.player; near = null; if (!p || p.hp <= 0 || !placed) return;
    var bd = NEAR_R;
    for (var i = 0; i < V.length; i++) { if (locked(V[i])) continue; var d = dist(p.x, p.y, V[i].x, V[i].y); if (d < bd) { bd = d; near = V[i]; } }
  }
  function mask(In, codes, fn) { var op = In.pressed; In.pressed = function (c) { return codes.indexOf(c) >= 0 ? false : op.apply(this, arguments); }; try { return fn(); } finally { In.pressed = op; } }
  function wrapArmas() {
    var A = ACH.armas; if (!A || typeof A.update !== 'function' || A.update._gnv) return;
    var origU = A.update, origC = A.context;
    A.update = function (G, dt) {
      var In = ACH.input, self = this, args = arguments;
      try {
        if (G && G.state === 'playing' && G.player && G.player.hp > 0 && In && typeof In.pressed === 'function') {
          computeNear(G);
          if (near && !busy && !menu && !dlgOn() && In.pressed('KeyE')) { var v = near; interact(G, v); return mask(In, ['KeyE'], function () { return origU.apply(self, args); }); }
        } else near = null;
      } catch (e) { if (!wrapArmas.warned) { wrapArmas.warned = true; console.warn('[ACHORADO gn] vecinos E', e); } }
      return origU.apply(this, arguments);
    };
    for (var k in origU) if (Object.prototype.hasOwnProperty.call(origU, k) && k.charAt(0) === '_') A.update[k] = origU[k];
    A.update._gnv = true;
    if (typeof origC === 'function') { A.context = function () { if (near && !busy) return { label: tr('HABLAR'), code: 'KeyE' }; return origC.apply(this, arguments); }; }
  }

  /* ---------------- Dibujo ---------------- */
  var PROMPTS = {};
  function promptPx(label) {
    if (PROMPTS[label] !== undefined) return PROMPTS[label];
    var X = ACH.px, res = null;
    try {
      if (X && X.G && X.text && X.measure && !/[^\u0000-ɏ]/.test(label)) {
        var s = String(label).toUpperCase(), rest = s.slice(1), w0 = X.measure('E', 'a5'), w = X.measure(s, 'a5') + 6, pg = new X.G(w, 12);
        X.text(pg, 'E', 3, 4, { font: 'a5', ink: '#ffe500' }); X.text(pg, rest, 3 + w0, 4, { font: 'a5', ink: '#f2f2f2' });
        res = pg.toCanvas();
      }
    } catch (e) { res = null; }
    PROMPTS[label] = res; return res;
  }
  function inView(G, x, y, pad) { var Vw = (ACH.render && ACH.render.VIEW) || { w: 480, h: 270 }, c = G.cam || { x: 0, y: 0 }; return x > c.x - pad && x < c.x + Vw.w + pad && y > c.y - pad && y < c.y + Vw.h + pad; }
  function npcSpr(v, G) { var A = M.art; if (A && A.npc) { try { return A.npc(v.id, Math.floor((G.clock || 0) * (v === near ? 4 : 1.2)) % 2); } catch (e) { return null; } } return null; }
  function bubble(g, x, y, ch, col, t) {
    var bx = Math.round(x), by = Math.round(y + Math.sin(t * 4) * 1.5);
    g.fillStyle = '#131015'; g.fillRect(bx - 4, by - 5, 9, 11); g.fillStyle = col; g.fillRect(bx - 3, by - 4, 7, 9);
    g.fillStyle = '#131015';
    if (ch === '!') { g.fillRect(bx, by - 3, 1, 4); g.fillRect(bx, by + 2, 1, 1); }
    else { g.fillRect(bx - 2, by + 1, 1, 1); g.fillRect(bx, by + 1, 1, 1); g.fillRect(bx + 2, by + 1, 1, 1); }
  }
  /* Primera persona (cuerpos3d.js «Cuerpos 3D»): cada vecino es un muñeco 3D con su look a mano (los colores de js/galeon/arte.js) */
  var C3V = {
    fortunata: { H: 25, skin: '#b8805e', hair: { s: 'moño', c: '#d8d8d8' }, top: '#2a8a8a', slv: 'long', bot: '#3a3a48', skirt: { c: '#3a3a48', len: 1.6 }, shoe: '#2a2228', hunch: 1, acc: [{ k: 'caja', c: '#8a5a34', hand: 'L' }] },
    olaya: { H: 27, skin: '#9a6444', hair: { s: 'corto', c: '#2a2228' }, top: '#e8602a', slv: 'long', bot: '#2a4a7a', shoe: '#e8c22a', hat: { k: 'gorro', c: '#2a62d0' }, mouth: 'smile' },
    cocinerogn: { H: 26, skin: '#c08a68', hair: { s: 'corto', c: '#3a2a22' }, top: '#f3efe2', slv: 'short', deco: 'apron', apron: '#c8b48a', bot: '#5a4a3a', shoe: '#2a2228', hat: { k: 'gorro', c: '#f3efe2' }, mouth: 'smile', acc: [{ k: 'cucharon' }] }
  };
  var C3ANIM = { fortunata: 'sell', olaya: 'idle', cocinerogn: 'cook' };
  function c3tag(v) {
    var habla = v === near && (busy || !!menu || dlgOn()), lk = C3V[v.id];
    return { key: 'gn:vecino:' + v.id, ent: v, look: lk, sprite: lk ? null : npcSpr(v, ACH.G || {}), anim: habla ? 'talk' : (locked(v) ? 'idle' : (C3ANIM[v.id] || 'idle')), lookR: 200 };
  }
  function c3pad(pad) { try { return ACH.primera && ACH.primera.active && ACH.primera.active() ? 440 : pad; } catch (e) { return pad; } }
  function drawables(G, out) {
    if (!placed) return;
    V.forEach(function (v) {
      if (!inView(G, v.x, v.y, c3pad(40))) return;
      out.push({ y: v.y, x: v.x, m3d: c3tag(v), draw: function (g, cx, cy) {
        var s = npcSpr(v, G), p = G.player, flip = p && p.x < v.x;
        g.fillStyle = 'rgba(20,12,24,.3)'; g.beginPath(); g.ellipse(Math.round(v.x - cx), Math.round(v.y - cy), 6, 2, 0, 0, 6.283); g.fill();
        if (!s) { g.fillStyle = '#ffe500'; g.fillRect(Math.round(v.x - cx) - 4, Math.round(v.y - cy) - 26, 8, 26); return; }
        if (!flip) g.drawImage(s, Math.round(v.x - cx - s.ax), Math.round(v.y - cy - s.ay));
        else { g.save(); g.translate(Math.round(v.x - cx), Math.round(v.y - cy)); g.scale(-1, 1); g.drawImage(s, -s.ax, -s.ay); g.restore(); }
      } });
    });
  }
  function drawTop(g, G, cx, cy) {
    if (!placed) return;
    var t = G.clock || 0, touch = ACH.touch && ACH.touch.on;
    V.forEach(function (v) {
      if (!inView(G, v.x, v.y, 30)) return;
      var tx = v.x - cx, ty = v.y - cy - 38;
      if (!flag('met.' + v.id)) bubble(g, tx, ty, '!', locked(v) ? '#ff2e3a' : '#ffe500', t);
      else if (n0(v) < v.datos.length) bubble(g, tx, ty, '…', '#f2f2f2', t);
    });
    if (touch || !near || busy || menu || G.state !== 'playing' || shopOn()) return;
    var es = 'E hablar con ' + near.name.toLowerCase().replace(/(^| )(\S)/g, function (m, a, c) { return a + c.toUpperCase(); }), label = tr(es);
    var lx = Math.round(near.x - cx), ly = Math.round(near.y - cy - 50), pc = promptPx(label);
    if (pc) {
      g.globalAlpha = 0.82; g.fillStyle = '#131015'; g.fillRect(lx - (pc.width >> 1), ly - 6, pc.width, 12);
      g.globalAlpha = 1; g.fillStyle = '#3ad6ff'; g.fillRect(lx - (pc.width >> 1), ly + 6, pc.width, 1);
      g.drawImage(pc, lx - (pc.width >> 1), ly - 6);
      return;
    }
    g.font = '8px sans-serif'; g.textAlign = 'center'; var tw = g.measureText(label).width + 8;
    g.globalAlpha = 0.82; g.fillStyle = '#131015'; g.fillRect(lx - tw / 2, ly - 8, tw, 12); g.globalAlpha = 1;
    g.fillStyle = '#f2f2f2'; g.fillText(label, lx, ly + 1); g.textAlign = 'start';
  }

  /* ---------------- Sistema ---------------- */
  M.register({
    name: 'vecinos',
    reset: function () { try { registerItems(); registerVendors(); wrapArmas(); wrapIsOpen(); closeMenu(true); busy = false; near = null; placeAll(); } catch (e) { console.warn('[ACHORADO gn] vecinos.reset', e); } },
    onRespawn: function () { closeMenu(true); busy = false; },
    update: function () { if (!placed) placeAll(); },
    drawables: drawables,
    drawTop: drawTop
  });
  try { registerItems(); registerVendors(); } catch (e) { /* se reintenta en reset */ }

  M.vecinos = {
    list: function () { return V.map(function (v) { return { id: v.id, name: v.name, x: Math.round(v.x), y: Math.round(v.y), datos: n0(v), de: v.datos.length, met: !!flag('met.' + v.id), shop: v.shop || null, locked: locked(v) }; }); },
    datos: function () { return { n: totalHeard(), total: TOTAL }; },
    talk: function (id) { var v = BYID[id], G = ACH.G; if (v && G) interact(G, v); return !!v; },
    state: function () { return { menu: menu ? { v: menu.v.id, sel: menu.sel, opts: menu.opts.map(function (o) { return o.k; }) } : null, busy: busy, near: near ? near.id : null, datos: M.vecinos.datos() }; },
    openShop: openShop, ITEMS: ITEMS, VDATA: VDATA
  };
  ACH.debug = ACH.debug || {};
  var DB = ACH.debug.gn = ACH.debug.gn || {};
  DB.vecinos = {
    list: function () { return M.vecinos.list(); },
    tp: function (id) { var v = BYID[id] || V[0]; if (ACH.debug.teleport) ACH.debug.teleport(v.x - 18, v.y + 4); return M.vecinos.state(); },
    talk: function (id) { return M.vecinos.talk(id || V[0].id); },
    choose: function (i) { choose(i | 0); return M.vecinos.state(); },
    shop: function (id) { return openShop(id || 'olaya'); },
    state: function () { return M.vecinos.state(); }
  };
})();
