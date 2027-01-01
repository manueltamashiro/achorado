/* ACHORADO — js/sanisidro/vecinos.js: los sobrevivientes de San Isidro, sus datos reales, sus tiendas y las comidas nuevas
   (SANISIDRO.md §6). Copia adaptada de js/pueblolibre/vecinos.js.
   - VALERIA (analista, en una terraza del Paseo Begonias: café y sánguches) · DON JULIÁN (jardinero del Bosque El Olivar, tienda) ·
     DON EUSEBIO (guardián del museo de sitio de la Huaca Huallamarca) · CARMELA (caddie del Golf, tienda)
   - Los datos salen de ../diseno/investigacion-sanisidro.md §7 (verificados, con su fuente). Nada de lo marcado «sin verificar».
   - E: la primera vez, presentación. Después, menú CUÉNTAME DE SAN ISIDRO / COMPRAR / CHAU. Cada dato nuevo: +5 XP y diario 'si-dato-<id>-<n>'.
   API: ACH.si.vecinos = { list(), datos() → {n, total}, talk(id), state(), ITEMS, VDATA }   Debug: ACH.debug.si.vecinos */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var JM = ACH.si || ACH.pl || ACH.jm || {}; JM.systems = JM.systems || [];
  if (!JM.register) JM.register = function (s) { if (JM.systems.indexOf(s) < 0) JM.systems.push(s); return s; };
  var T = 16, NEAR_R = 26, XP_DATO = 5;

  function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
  function sfx(n, d) { if (JM.sfx) JM.sfx(n, d); }
  function toast(t) { if (JM.toast) JM.toast(t); }
  function ftext(x, y, s, c) { if (ACH.fx && typeof ACH.fx.text === 'function') { try { ACH.fx.text(x, y, s, c); } catch (e) { /* nada */ } } }
  function W() { return ACH.world || {}; }
  function flag(k, v) { return JM.flag ? JM.flag(k, v) : undefined; }
  function dlgOn() { try { return !!(ACH.dialogo && ACH.dialogo.active && ACH.dialogo.active()); } catch (e) { return false; } }
  function shopOn() { try { return !!(ACH.tienda && ACH.tienda.isOpen && ACH.tienda.isOpen()); } catch (e) { return false; } }
  function talk(lines, cb) { if (JM.talk) return JM.talk(lines, cb); if (cb) cb(); return false; }
  function addXP(n) { try { if (ACH.hab && typeof ACH.hab.addXP === 'function') return ACH.hab.addXP(n, true); } catch (e) { /* nada */ } return 0; }
  function CFG() { return (ACH.ent && ACH.ent.CFG) || {}; }
  function giveItems(x, y, items) {
    var I = ACH.inv; if (!I) return;
    items.forEach(function (it) { var left = it.n; try { left = I.add ? I.add(it.id, it.n) : it.n; } catch (e) { left = it.n; } if (left > 0 && I.drop) { try { I.drop(x, y, [{ id: it.id, n: left }], false); } catch (e2) { /* nada */ } } });
  }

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
    cafeAmericano: { name: 'CAFÉ AMERICANO', unit: 'café americano', plural: 'cafés americanos', stack: 4, fx: '+15 VIDA · ALIENTO LLENO', tint: '#2f6a4a',
      desc: 'Café pasado, para llevar, con tu nombre mal escrito en el vaso. El combustible del centro financiero.', use: { fn: function (id, p) { return eat(id, p, 15, true); } } },
    sangucheTriple: { name: 'SÁNGUCHE TRIPLE', unit: 'sánguche triple', plural: 'sánguches triples', stack: 4, fx: '+30 VIDA', tint: '#f3e6c0',
      desc: 'Pan de molde sin corteza con palta, tomate y huevo. El almuerzo de escritorio de toda la vida.', use: { fn: function (id, p) { return eat(id, p, 30); } } },
    alfajor: { name: 'ALFAJOR', unit: 'alfajor', plural: 'alfajores', stack: 8, fx: '+12 VIDA', tint: '#e8d0a0',
      desc: 'Dos galletas de maicena con manjar blanco al medio y azúcar en polvo encima. Ensucia el terno.', use: { fn: function (id, p) { return eat(id, p, 12); } } },
    aceitunas: { name: 'ACEITUNAS', unit: 'frasco de aceitunas', plural: 'frascos de aceitunas', stack: 4, fx: '+20 VIDA', tint: '#3a2a40',
      desc: 'Aceitunas negras en su frasco, de la casa de Don Julián. Las del Olivar no se tocan: está prohibido sacarlas.', use: { fn: function (id, p) { return eat(id, p, 20); } } },
    ceviche: { name: 'CEVICHE', unit: 'ceviche', plural: 'ceviches', stack: 3, fx: '+30 VIDA · ALIENTO LLENO', tint: '#f3f3ea',
      desc: 'Pescado en limón con cebolla morada, ají limo, camote y choclo. Despierta a un muerto (bueno, casi).', use: { fn: function (id, p) { return eat(id, p, 30, true); } } }
  };
  function registerItems() {
    var I = ACH.inv, D = I && I.defs; if (!D) return;
    for (var id in ITEMS) if (!D[id] || D[id]._jm || D[id]._si) { var d = {}; for (var k in ITEMS[id]) d[k] = ITEMS[id][k]; d._jm = true; d._si = true; D[id] = d; }
    try { if (JM.art && JM.art.ensure) JM.art.ensure(); } catch (e) { /* íconos provisorios */ }
  }
  var VDATA = {
    valeria: { name: 'VALERIA', titulo: 'LA TERRAZA DEL PASEO BEGONIAS', nivel: 'sanisidro', frase: 'Pide rápido, que a las tres tengo comité. Bueno… tenía.',
      stock: [{ id: 'cafeAmericano', precio: 2 }, { id: 'sangucheTriple', precio: 3 }, { id: 'alfajor', precio: 1 }, { id: 'agua', precio: 1 }] },
    julian: { name: 'DON JULIÁN', titulo: 'LA CASETA DEL JARDINERO', nivel: 'sanisidro', frase: 'Lo que tengo en la caseta, joven. Las aceitunas son de mi casa, ah.',
      stock: [{ id: 'aceitunas', precio: 2 }, { id: 'agua', precio: 1 }, { id: 'curitas', precio: 2 }, { id: 'emoliente', precio: 2 }] },
    carmela: { name: 'CARMELA', titulo: 'LA BOLSA DE LA CADDIE', nivel: 'sanisidro', frase: 'Aquí entre socios nos ayudamos. Tú no eres socio, pero igual.',
      stock: [{ id: 'gaseosa', precio: 2 }, { id: 'agua', precio: 1 }, { id: 'ceviche', precio: 5 }, { id: 'piedras', precio: 1 }, { id: 'curitas', precio: 2 }] }
  };
  var NOPLATA = 'Sin sencillo no hay trato. Así funciona San Isidro.';
  function registerVendors() {
    var VD = ACH.VENDEDORES_DATA = ACH.VENDEDORES_DATA || {};
    for (var id in VDATA) if (!VD[id] || VD[id]._jm) { var d = JSON.parse(JSON.stringify(VDATA[id])); d._jm = true; VD[id] = d; }
  }
  var msgObs = null;
  function watchNoMoney() {
    if (msgObs || typeof MutationObserver !== 'function') return;
    var el = document.querySelector('#tienda .tienda-msg'); if (!el) return;
    msgObs = new MutationObserver(function () {
      var Ti = ACH.tienda, v = Ti && Ti.vendor ? Ti.vendor() : null;
      if (v && VDATA[v] && /alcanza/i.test(el.textContent) && el.textContent !== NOPLATA) el.textContent = NOPLATA;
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
     LOS VECINOS Y SUS DATOS ([voz del personaje, texto del diario]; fuentes en ../diseno/investigacion-sanisidro.md §7)
     ===================================================================================== */
  function L(quien, nombre, cara, texto) { return { quien: quien, nombre: nombre, cara: cara || 'habla', texto: texto }; }
  function AX(cara, texto) { return { quien: 'alexander', cara: cara, texto: texto }; }
  var V = [
    { id: 'valeria', name: 'VALERIA', shop: 'valeria', at: 'valeria',
      intro: [
        L('valeria', 'VALERIA', 'sorpresa', '¡Alto ahí! ¿Eres de seguridad? …No, con esa guitarra no eres de seguridad.'),
        AX('serio', 'Busco unas neveras con muestras. Se las llevaron unas camionetas negras de GRUPO LUCRO.'),
        L('valeria', 'VALERIA', 'serio', 'GRUPO LUCRO… Yo hacía sus reportes. La semana pasada compraron todo el petróleo de los grifos. Al contado. Nadie compra nada al contado.'),
        L('valeria', 'VALERIA', 'habla', 'Su torre está al otro lado del Golf. Valeria, analista. Si quieres te cuento de San Isidro mientras llega el fin del mundo.')],
      datos: [
        ['Aquí viven unos 60 mil vecinos, pero cada día entraban unas 800 mil personas a trabajar. Ahora entran… otras cosas.',
          'En San Isidro viven unos 60 mil vecinos, pero cada día entran unas 800 mil personas.'],
        ['¿Ves esas dos torres frente a frente? El Westin y la Torre Begonias. Miden casi lo mismo: 120.1 y 120.3 metros.',
          'El Westin y la Torre Begonias, en Las Begonias, miden casi lo mismo: 120.1 y 120.3 metros.'],
        ['Las dos son del mismo arquitecto limeño, Bernardo Fort-Brescia. También hizo la torre del Banco de la Nación.',
          'El Westin, la Torre Begonias y la torre del Banco de la Nación son obra del mismo arquitecto limeño, Bernardo Fort-Brescia.'],
        ['Y no, la más alta del Perú no está aquí. Es la del Banco de la Nación, en San Borja: 140 metros. Eso arde en San Isidro.',
          'La torre más alta del Perú (140 m) no está en San Isidro: es la del Banco de la Nación, en San Borja.'],
        ['La sede del BBVA, en la Javier Prado, era una torre naranja. La remodelaron y ahora es de vidrio, como todas.',
          'La sede del BBVA en San Isidro era una torre naranja; la remodelaron.'],
        ['Debajo de la Av. Rivera Navarrete hay una playa de estacionamiento municipal, subterránea. Ahí abajo nadie quiere bajar ahora.',
          'Bajo la Av. Rivera Navarrete hay una playa de estacionamiento municipal subterránea.'],
        ['San Isidro es distrito desde el 24 de abril de 1931. Lo dice cada placa de cada edificio, créeme.',
          'San Isidro es distrito desde el 24 de abril de 1931 (Decreto Ley 7113).']],
      react: { 1: [AX('sorpresa', '¡Cuarenta pisos de vidrio y ni un zombi en la ventana!')], 3: [AX('picaro', 'O sea que San Isidro perdió… contra San Borja.')] },
      fin: 'Ya te conté todo. Si sobrevivimos, te invito un café. Si no, también.', gift: [{ id: 'cafeAmericano', n: 2 }, { id: 'sangucheTriple', n: 1 }], giftTxt: 'Valeria te regaló dos cafés y un sánguche triple.' },
    { id: 'julian', name: 'DON JULIÁN', shop: 'julian', at: 'julian',
      intro: [
        L('julian', 'DON JULIÁN', 'serio', '¡Cuidado con el olivo! Ese tiene más años que tu abuelo y que el abuelo de tu abuelo.'),
        AX('serio', 'Perdón, don. ¿Vio pasar unas neveras? Se las llevaron unas camionetas de GRUPO LUCRO.'),
        L('julian', 'DON JULIÁN', 'habla', 'Pasaron en camionetas negras, por Camino Real, hacia el Golf. Las obras les cerraron la pista y entraron por la reja del club.'),
        L('julian', 'DON JULIÁN', 'habla', 'Julián, jardinero de este bosque hace treinta años. Pregunta nomás, que de olivos sé.')],
      datos: [
        ['Los primeros olivos llegaron en 1560. Los trajo de Sevilla Antonio de Ribera.',
          'Los primeros olivos de El Olivar llegaron en 1560: Antonio de Ribera los trajo de Sevilla.'],
        ['Hay unos 1,670 olivos en poco más de diez hectáreas. Y todavía dan aceitunas, ah.',
          'El Bosque El Olivar tiene unos 1,670 olivos en poco más de 10 hectáreas, y todavía dan aceitunas.'],
        ['El más viejo tiene unos 380 años. Le dicen el Olivo de San Martín de Porres. Está ahí, junto a la Casa de la Cultura.',
          'El olivo más viejo de El Olivar tiene unos 380 años: el Olivo de San Martín de Porres.'],
        ['El bosque es Monumento Nacional desde el 16 de diciembre de 1959.',
          'El Bosque El Olivar fue declarado Monumento Nacional el 16 de diciembre de 1959.'],
        ['Viven aquí más de 22 especies de aves. El turtupilín, el gavilán acanelado… Ahora andan callados, con tanto muerto.',
          'En El Olivar viven más de 22 especies de aves, como el turtupilín y el gavilán acanelado.'],
        ['Y está prohibido trepar los olivos o sacarles las aceitunas. Así se acabe el mundo.',
          'En El Olivar está prohibido trepar los olivos o sacarles las aceitunas.']],
      react: { 5: [AX('picaro', 'Ni con el apocalipsis, don Julián. Entendido.')] },
      fin: 'Ya te conté todo, hijo. Cuídame el bosque cuando pases.', gift: [{ id: 'aceitunas', n: 2 }, { id: 'curitas', n: 1 }], giftTxt: 'Don Julián te regaló dos frascos de aceitunas (de su casa) y curitas.' },
    { id: 'eusebio', name: 'DON EUSEBIO', at: 'eusebio',
      intro: [
        L('eusebio', 'DON EUSEBIO', 'sorpresa', '¡Quieto! La huaca está cerrada… desde hace como dos semanas. ¿Eres de los que la quieren tumbar?'),
        AX('serio', 'No, don. Solo voy de paso, buscando a los de GRUPO LUCRO.'),
        L('eusebio', 'DON EUSEBIO', 'serio', 'Esos querían comprar el terreno de al lado para otra torre. Que sigan esperando. Esta huaca ya aguantó a otros.'),
        L('eusebio', 'DON EUSEBIO', 'habla', 'Eusebio, guardián del museo de sitio. Siéntate, que esto se cuenta despacio.')],
      datos: [
        ['Antes se llamaba «Huaca Pan de Azúcar». El nombre de Huallamarca se lo puso Julio C. Tello.',
          'La Huaca Huallamarca se llamaba «Pan de Azúcar»; Julio C. Tello le puso su nombre actual.'],
        ['En 1941 la empezaron a demoler. Los arqueólogos lo pararon. Por eso sigue aquí, entre los edificios.',
          'En 1941 empezaron a demoler la Huaca Huallamarca y los arqueólogos lo pararon.'],
        ['En 1958 sacaron de la cima 48 fardos funerarios. Cuarenta y ocho, hijo. Gente que estaba aquí antes que todos.',
          'En 1958 se sacaron 48 fardos funerarios de la cima de la Huaca Huallamarca.'],
        ['Es de adobitos hechos a mano, una pirámide escalonada con su rampa al frente. Esa rampa la subo todos los días. Bueno, la subía.',
          'La Huaca Huallamarca es una pirámide trunca y escalonada de adobitos, con una rampa al frente.']],
      react: { 2: [AX('triste', 'Y ahora los muertos caminan por la Javier Prado…'), L('eusebio', 'DON EUSEBIO', 'serio', 'Esos no. Esos descansan. Los de la avenida son otra cosa.')] },
      fin: 'Ya te conté lo que sé. Anda, que la huaca se cuida sola. Siempre se cuidó.', gift: [{ id: 'sencillo', n: 6 }, { id: 'agua', n: 2 }], giftTxt: 'Don Eusebio te dio unas monedas y dos aguas: «pa\'l camino».' },
    { id: 'carmela', name: 'CARMELA', shop: 'carmela', at: 'carmela',
      intro: [
        L('carmela', 'CARMELA', 'sorpresa', '¡FORE! …Ah, no eres pelota. Perdón, es la costumbre.'),
        AX('serio', 'Busco la torre de GRUPO LUCRO. Dicen que está al otro lado del Golf.'),
        L('carmela', 'CARMELA', 'serio', 'Ahí al fondo, la negra con letras doradas. Su dueño, don Maximiliano, juega aquí los sábados. Yo le cargo los palos.'),
        L('carmela', 'CARMELA', 'serio', 'Hace un rato subió unas neveras al helipuerto. Dijo que la cura «cotiza mejor en el extranjero». Carmela, caddie. Pregunta lo que quieras.')],
      datos: [
        ['El Lima Golf Club se fundó el 28 de mayo de 1924. Cien años y no me dejan jugar ni un hoyo.',
          'El Lima Golf Club se fundó el 28 de mayo de 1924.'],
        ['Al frente está el Country Club Lima Hotel. Se inauguró el 8 de febrero de 1927.',
          'El Country Club Lima Hotel se inauguró el 8 de febrero de 1927.'],
        ['El Centro Comercial Camino Real abrió en 1980. Con Plaza San Miguel, empezó la época de los malls en el Perú.',
          'El Centro Comercial Camino Real abrió en 1980 y, con Plaza San Miguel, inició la era de los malls en el Perú.'],
        ['¿Sabes por qué se llama Javier Prado? Por Javier Prado y Ugarteche, que fue rector de San Marcos.',
          'La Av. Javier Prado se llama así por Javier Prado y Ugarteche, rector de San Marcos.'],
        ['¿El cielo gris? «Panza de burro». Dicen que la frase es de Héctor Velarde, arquitecto y escritor.',
          'A Héctor Velarde se le atribuye lo del «cielo color panza de burro».'],
        ['Y lo que cae no es lluvia: es garúa. En Lima casi no llueve: menos de 50 milímetros al año.',
          'En Lima casi no llueve: la garúa deja menos de 50 mm al año.']],
      react: { 0: [AX('picaro', 'Cuando esto acabe, jugamos un hoyo. Yo pongo la guitarra de palo.')] },
      fin: 'Ya te conté todo. Sube y dale su «¡FORE!» a don Maximiliano de mi parte.', gift: [{ id: 'gaseosa', n: 2 }, { id: 'piedras', n: 10 }], giftTxt: 'Carmela te regaló dos gaseosas y un puñado de pelotas viejas (para la resortera).' }
  ];
  var TOTAL = V.reduce(function (a, v) { return a + v.datos.length; }, 0);
  var BYID = {}; V.forEach(function (v) { BYID[v.id] = v; });
  var PISTA = { valeria: ['cura-21', 'GRUPO LUCRO compró la luz', 'Valeria, analista, en el Paseo Begonias: «GRUPO LUCRO compró todo el petróleo de los grifos la semana pasada, al contado. Por eso su torre es la única con luz y frío. Está al otro lado del Golf.»'],
    julian: ['si-neveras', 'Las neveras, por Camino Real hacia el Golf', 'Don Julián, jardinero del Olivar: las camionetas negras de GRUPO LUCRO pasaron por Camino Real hacia el Golf y entraron por la reja del club.'],
    carmela: ['cura-22', 'Las neveras, en el helipuerto', 'Carmela, caddie del Golf: «Don Maximiliano subió las neveras al helipuerto de la Torre Lucro. Dijo que la cura cotiza mejor en el extranjero.»'] };

  /* ---------------- estado ---------------- */
  var near = null, menu = null, busy = false, placed = false;
  function diaryEntries() { try { var O = ACH.objetivo; return O && O.entradas ? O.entradas() : []; } catch (e) { return []; } }
  function diaryCount(id) { var pre = 'si-dato-' + id + '-', n = 0; diaryEntries().forEach(function (e) { if (e.id.indexOf(pre) === 0) n++; }); return n; }
  function n0(v) { var f = +flag('datos.' + v.id) || 0; return Math.min(v.datos.length, Math.max(f, diaryCount(v.id))); }
  function totalHeard() { var n = 0; V.forEach(function (v) { n += n0(v); }); return n; }
  function freeNear(x, y, r) {
    var w = W(); if (!w.collideCircle || !w.collideCircle(x, y, r)) return { x: x, y: y };
    for (var d = 4; d <= 96; d += 4) for (var a = 0; a < 12; a++) { var nx = x + Math.cos(a / 12 * 6.283) * d, ny = y + Math.sin(a / 12 * 6.283) * d; if (!w.collideCircle(nx, ny, r)) return { x: nx, y: ny }; }
    return { x: x, y: y };
  }
  function placeAll() {
    var P = W().places || {}, s = W().start || { x: 40, y: 40 };
    V.forEach(function (v, i) { var q = P[v.at] || { x: s.x + (4 + i * 3) * T, y: s.y }; var f = freeNear(q.x, q.y, 5); v.x = f.x; v.y = f.y; });
    placed = true;
  }

  /* =====================================================================================
     MENÚ CHICHA: CUÉNTAME / COMPRAR / CHAU
     ===================================================================================== */
  var CSS = '#siMenu{position:absolute;left:50%;bottom:calc(var(--u,2px)*58);transform:translateX(-50%) rotate(-.6deg);z-index:7;display:none;flex-direction:column;gap:calc(var(--u,2px)*2);' +
    'min-width:calc(var(--u,2px)*150);max-width:92%;padding:calc(var(--u,2px)*4) calc(var(--u,2px)*6);background:#0b0a0d;border:calc(var(--u,2px)*1) solid #1fe07a;box-shadow:calc(var(--u,2px)*2) calc(var(--u,2px)*2) 0 #ffe500;font-family:var(--display,"Arial Black",sans-serif)}' +
    '#siMenu.on{display:flex}#siMenu .bk{margin:0;font-size:calc(var(--u,2px)*4.5);letter-spacing:.14em;color:#ff2e88;font-family:var(--pixel,monospace)}' +
    '#siMenu h3{margin:0 0 calc(var(--u,2px)*1);font-weight:400;font-size:calc(var(--u,2px)*9);line-height:1;color:#ffe500;text-shadow:calc(var(--u,2px)*1) calc(var(--u,2px)*1) 0 #1fe07a}' +
    '#siMenu button{display:flex;align-items:center;justify-content:space-between;gap:calc(var(--u,2px)*4);font-family:inherit;font-size:calc(var(--u,2px)*6.5);padding:calc(var(--u,2px)*2) calc(var(--u,2px)*4);background:#131015;color:#f2f2f2;border:calc(var(--u,2px)*1) solid #2a2630;cursor:pointer;outline:none;text-align:left;min-height:32px}' +
    '#siMenu button.sel{border-color:#3ad6ff;color:#3ad6ff;background:rgba(58,214,255,.12)}#siMenu button small{font-family:var(--pixel,monospace);font-size:calc(var(--u,2px)*4.5);color:#9a96a2}' +
    '#siMenu button b{color:#ffe500;font-weight:400;margin-right:calc(var(--u,2px)*2)}#siMenu .sim-ft{margin:0;font-family:var(--pixel,monospace);font-size:calc(var(--u,2px)*4);color:#8a8692;text-align:center}' +
    'body.touch #siMenu .sim-ft{display:none}body.touch #siMenu button{min-height:44px;font-size:max(13px,calc(var(--u,2px)*6.5))}';
  var EL = null;
  function buildMenu() {
    if (EL) return EL;
    var st = document.getElementById('stage') || document.body;
    var sty = document.createElement('style'); sty.textContent = CSS; document.head.appendChild(sty);
    EL = document.createElement('div'); EL.id = 'siMenu'; EL.setAttribute('data-ui', '');
    EL.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    EL.addEventListener('click', function (e) { var b = e.target && e.target.closest ? e.target.closest('button') : null; if (!b || !menu) return; e.preventDefault(); e.stopPropagation(); choose(+b.getAttribute('data-i')); });
    st.appendChild(EL);
    return EL;
  }
  function optsFor(v) {
    var o = [], n = n0(v), m = v.datos.length;
    o.push({ k: 'cuenta', t: 'CUÉNTAME DE SAN ISIDRO', s: n >= m ? 'YA TE LO CONTÓ TODO' : n + '/' + m });
    if (v.shop) o.push({ k: 'compra', t: 'COMPRAR', s: '' });
    o.push({ k: 'chau', t: 'CHAU', s: '' });
    return ACH.vidas ? ACH.vidas.opt(v, o) : o;
  }
  function renderMenu() {
    if (!menu) return;
    var v = menu.v, h = '<p class="bk">DATOS DE SAN ISIDRO ' + totalHeard() + '/' + TOTAL + '</p><h3>' + v.name + '</h3>';
    menu.opts.forEach(function (o, i) { h += '<button type="button" tabindex="-1" data-i="' + i + '" class="' + (i === menu.sel ? 'sel' : '') + '"><span><b>' + (i + 1) + '</b>' + o.t + '</span><small>' + o.s + '</small></button>'; });
    h += '<p class="sim-ft">↑↓ + ENTER · 1–' + menu.opts.length + ' · ESC = CHAU</p>';
    buildMenu().innerHTML = h;
  }
  // el juego queda en pausa mientras el menú está abierto (como en Barranco: ACH.inv.isOpen; se copian las marcas `_xxx` de la cadena)
  function wrapIsOpen() {
    var I = ACH.inv; if (wrapIsOpen.done || !I || typeof I.isOpen !== 'function') return;
    var prev = I.isOpen, w = function () { return !!menu || prev.apply(this, arguments); };
    for (var k in prev) if (Object.prototype.hasOwnProperty.call(prev, k) && k.charAt(0) === '_') w[k] = prev[k];
    w._plMenu = true; w._jmMenu = true; w._brMenu = true; w._brPrev = prev;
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
    else sfx('ui.back');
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
  } catch (e) { console.warn('[ACHORADO si] vecinos keyFilter', e); }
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
      try { var O = ACH.objetivo; if (O && O.diario) isNew = O.diario('si-dato-' + v.id + '-' + (n + 1), 'DATOS DE SAN ISIDRO · ' + totalHeard() + '/' + TOTAL, v.name + ': ' + d[1], { quiet: true }); } catch (e) { isNew = false; }
      var tot = totalHeard();
      if (isNew) { addXP(XP_DATO); toast('DATOS DE SAN ISIDRO ' + tot + '/' + TOTAL + ' · +' + XP_DATO + ' XP'); sfx('ui.ok'); ftext(v.x, v.y - 40, '+' + XP_DATO + ' XP', '#3ad6ff'); }
      else toast('DATOS DE SAN ISIDRO ' + tot + '/' + TOTAL + ' · ya lo tenías en el diario');
      if (n + 1 >= m && isNew && !flag('regalo.' + v.id)) {
        flag('regalo.' + v.id, true);
        giveItems(v.x + 10, v.y + 8, v.gift);
        setTimeout(function () { toast(v.giftTxt + ' · ¡te contó todo!'); sfx('ui.ok'); }, 900);
      }
      if (tot >= TOTAL && isNew) setTimeout(function () { toast('¡DATOS DE SAN ISIDRO ' + TOTAL + '/' + TOTAL + '! Ya eres de San Isidro de corazón.'); }, 1800);
      reopen(v);
    });
  }
  function interact(G, v) {
    if (busy || menu) return;
    if (!flag('met.' + v.id) && v.intro) {
      busy = true; flag('met.' + v.id, true);
      talk(v.intro, function () {
        busy = false;
        var pq = PISTA[v.id]; if (pq) { try { if (ACH.objetivo && ACH.objetivo.diario) ACH.objetivo.diario(pq[0], pq[1], pq[2]); } catch (e) { /* nada */ } }
        reopen(v);
      });
      return;
    }
    openMenu(v);
  }

  /* ---------------- E: envolver ACH.armas.update (el vecino gana a lo demás) ---------------- */
  function computeNear(G) {
    var p = G.player; near = null; if (!p || p.hp <= 0 || !placed) return;
    var bd = NEAR_R;
    for (var i = 0; i < V.length; i++) { var d = dist(p.x, p.y, V[i].x, V[i].y); if (d < bd) { bd = d; near = V[i]; } }
  }
  function mask(In, codes, fn) { var op = In.pressed; In.pressed = function (c) { return codes.indexOf(c) >= 0 ? false : op.apply(this, arguments); }; try { return fn(); } finally { In.pressed = op; } }
  function wrapArmas() {
    var A = ACH.armas; if (!A || typeof A.update !== 'function' || A.update._siv) return;
    var origU = A.update, origC = A.context;
    A.update = function (G, dt) {
      var In = ACH.input, self = this, args = arguments;
      try {
        if (G && G.state === 'playing' && G.player && G.player.hp > 0 && In && typeof In.pressed === 'function') {
          computeNear(G);
          if (near && !busy && !menu && !dlgOn() && In.pressed('KeyE')) { var v = near; interact(G, v); return mask(In, ['KeyE'], function () { return origU.apply(self, args); }); }
        } else near = null;
      } catch (e) { if (!wrapArmas.warned) { wrapArmas.warned = true; console.warn('[ACHORADO si] vecinos E', e); } }
      return origU.apply(this, arguments);
    };
    for (var k in origU) if (Object.prototype.hasOwnProperty.call(origU, k) && k.charAt(0) === '_') A.update[k] = origU[k];
    A.update._siv = true;
    if (typeof origC === 'function') { A.context = function () { if (near && !busy) return { label: 'HABLAR', code: 'KeyE' }; return origC.apply(this, arguments); }; }
  }

  /* ---------------- Dibujo ---------------- */
  var PROMPTS = {};
  function promptPx(label) {
    if (PROMPTS[label] !== undefined) return PROMPTS[label];
    var X = ACH.px, res = null;
    try {
      if (X && X.G && X.text && X.measure) {
        var s = String(label).toUpperCase(), rest = s.slice(1), w0 = X.measure('E', 'a5'), w = X.measure(s, 'a5') + 6, pg = new X.G(w, 12);
        X.text(pg, 'E', 3, 4, { font: 'a5', ink: '#ffe500' }); X.text(pg, rest, 3 + w0, 4, { font: 'a5', ink: '#f2f2f2' });
        res = pg.toCanvas();
      }
    } catch (e) { res = null; }
    PROMPTS[label] = res; return res;
  }
  function inView(G, x, y, pad) { var Vw = (ACH.render && ACH.render.VIEW) || { w: 480, h: 270 }, c = G.cam || { x: 0, y: 0 }; return x > c.x - pad && x < c.x + Vw.w + pad && y > c.y - pad && y < c.y + Vw.h + pad; }
  function npcSpr(v, G) { var A = JM.art; if (A && A.npc) { try { return A.npc(v.id, Math.floor((G.clock || 0) * (v === near ? 4 : 1.2)) % 2); } catch (e) { return null; } } return null; }
  function bubble(g, x, y, ch, col, t) {
    var bx = Math.round(x), by = Math.round(y + Math.sin(t * 4) * 1.5);
    g.fillStyle = '#131015'; g.fillRect(bx - 4, by - 5, 9, 11); g.fillStyle = col; g.fillRect(bx - 3, by - 4, 7, 9);
    g.fillStyle = '#131015';
    if (ch === '!') { g.fillRect(bx, by - 3, 1, 4); g.fillRect(bx, by + 2, 1, 1); }
    else { g.fillRect(bx - 2, by + 1, 1, 1); g.fillRect(bx, by + 1, 1, 1); g.fillRect(bx + 2, by + 1, 1, 1); }
  }
  /* Primera persona (cuerpos3d.js, PRIMERA-PERSONA.md «Cuerpos 3D»): cada vecino es un muñeco 3D con su look a mano (los colores de
     NPC en js/pueblolibre/arte.js) y una animación según lo que hace: vende, sirve, conversa cuando lo tienes al lado. */
  var C3V = {
    valeria: { H: 26, skin: '#c89270', hair: { s: 'largo', c: '#2a1a14' }, top: '#2a3a5a', slv: 'long', deco: 'terno', shirt: '#f3efe2', trim: '#c8202a', bot: '#4a4e58', skirt: { c: '#4a4e58', len: 1.2 }, shoe: '#1c1a22', mouth: 'smile', acc: [{ k: 'vaso', hand: 'L' }] },
    julian: { H: 27, skin: '#a8724e', hair: { s: 'cana', c: '#9a9a9a' }, top: '#3e7a3a', slv: 'long', bot: '#3a3a48', shoe: '#2a2228', hat: { k: 'gorra', c: '#2e5a2a' }, mouth: 'smile' },
    eusebio: { H: 26, skin: '#9a6a48', hair: { s: 'cana', c: '#e8e8e8' }, top: '#d8c8a0', slv: 'long', deco: 'apron', apron: '#7a5a3a', bot: '#5a4a3a', shoe: '#2a2228', hat: { k: 'sombrero', c: '#6a4a2a' }, hunch: 1 },
    carmela: { H: 26, skin: '#b07a52', hair: { s: 'moño', c: '#1c1a22' }, top: '#f3efe2', slv: 'short', bot: '#c8b48a', shoe: '#f3efe2', hat: { k: 'gorra', c: '#2f7a3f' }, mouth: 'smile', backpack: '#2f5a3a' }
  };
  var C3ANIM = { valeria: 'idle', julian: 'idle', eusebio: 'idle', carmela: 'sell' };
  function c3tag(v) {
    var habla = v === near && (busy || !!menu || dlgOn()), lk = C3V[v.id];
    return { key: 'si:vecino:' + v.id, ent: v, look: lk, sprite: lk ? null : npcSpr(v, ACH.G || {}), anim: habla ? 'talk' : (C3ANIM[v.id] || 'idle'), lookR: 200 };
  }
  function c3pad(pad) { try { return ACH.primera && ACH.primera.active && ACH.primera.active() ? 440 : pad; } catch (e) { return pad; } }   // en primera persona se ve más lejos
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
      if (!flag('met.' + v.id)) bubble(g, tx, ty, '!', '#ffe500', t);
      else if (n0(v) < v.datos.length) bubble(g, tx, ty, '…', '#f2f2f2', t);
    });
    if (touch || !near || busy || menu || G.state !== 'playing' || shopOn()) return;
    var label = 'E hablar con ' + near.name.toLowerCase().replace(/(^| )(\S)/g, function (m, a, c) { return a + c.toUpperCase(); });
    var lx = Math.round(near.x - cx), ly = Math.round(near.y - cy - 50), pc = promptPx(label);
    if (pc) {
      g.globalAlpha = 0.82; g.fillStyle = '#131015'; g.fillRect(lx - (pc.width >> 1), ly - 6, pc.width, 12);
      g.globalAlpha = 1; g.fillStyle = '#3ad6ff'; g.fillRect(lx - (pc.width >> 1), ly + 6, pc.width, 1);
      g.drawImage(pc, lx - (pc.width >> 1), ly - 6);
      return;
    }
    g.font = '8px Silkscreen, monospace'; g.textAlign = 'center'; g.fillStyle = '#f2f2f2'; g.fillText(label, lx, ly); g.textAlign = 'start';
  }

  /* ---------------- Sistema ---------------- */
  JM.register({
    name: 'vecinos',
    reset: function () { try { registerItems(); registerVendors(); wrapArmas(); wrapIsOpen(); closeMenu(true); busy = false; near = null; placeAll(); } catch (e) { console.warn('[ACHORADO si] vecinos.reset', e); } },
    onRespawn: function () { closeMenu(true); busy = false; },
    update: function () { if (!placed) placeAll(); },
    drawables: drawables,
    drawTop: drawTop
  });
  try { registerItems(); registerVendors(); } catch (e) { /* se reintenta en reset */ }

  JM.vecinos = {
    list: function () { return V.map(function (v) { return { id: v.id, name: v.name, x: Math.round(v.x), y: Math.round(v.y), datos: n0(v), de: v.datos.length, met: !!flag('met.' + v.id), shop: v.shop || null }; }); },
    datos: function () { return { n: totalHeard(), total: TOTAL }; },
    talk: function (id) { var v = BYID[id], G = ACH.G; if (v && G) interact(G, v); return !!v; },
    state: function () { return { menu: menu ? { v: menu.v.id, sel: menu.sel, opts: menu.opts.map(function (o) { return o.k; }) } : null, busy: busy, near: near ? near.id : null, datos: JM.vecinos.datos() }; },
    openShop: openShop, ITEMS: ITEMS, VDATA: VDATA
  };
  ACH.debug = ACH.debug || {};
  var DB = ACH.debug.si = ACH.debug.si || ACH.debug.pl || {}; ACH.debug.pl = DB;
  DB.vecinos = {
    list: function () { return JM.vecinos.list(); },
    tp: function (id) { var v = BYID[id] || V[0]; if (ACH.debug.teleport) ACH.debug.teleport(v.x - 18, v.y + 4); return JM.vecinos.state(); },
    talk: function (id) { return JM.vecinos.talk(id || V[0].id); },
    choose: function (i) { choose(i | 0); return JM.vecinos.state(); },
    shop: function (id) { return openShop(id || 'valeria'); },
    state: function () { return JM.vecinos.state(); }
  };
})();
