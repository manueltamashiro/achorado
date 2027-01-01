/* ACHORADO — js/pueblolibre/vecinos.js: los sobrevivientes de Pueblo Libre, sus datos reales, sus tiendas y las comidas nuevas
   (PUEBLOLIBRE.md §5). Copia adaptada de js/jesusmaria/vecinos.js.
   - Subnivel 1: DON CELESTINO (sacristán de la Magdalena, tienda) · DOÑA ROSA (vecina de la Plaza Bolívar, tienda) · MARIELA (moza de la
     Queirolo: LA CARTA de la taberna)
   - Subnivel 2: LA AUXILIAR NORMA (el colegio, quiosco) · DON TEÓFILO (cachinero del mercado, tienda) · DOÑA CHARO (juguera, tienda)
   - Los datos salen de ../diseno/investigacion-pueblolibre.md. Lo que una sola fuente dice se cuenta como «dicen que…».
   - E: la primera vez, presentación. Después, menú CUÉNTAME DE PUEBLO LIBRE / COMPRAR / CHAU. Cada dato nuevo: +5 XP y diario 'pl-dato-<id>-<n>'.
   API: ACH.pl.vecinos = { list(), datos() → {n, total}, talk(id), state(), ITEMS, VDATA }   Debug: ACH.debug.pl.vecinos */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var JM = ACH.pl = ACH.jm = ACH.jm || {}; JM.systems = JM.systems || [];
  if (!JM.register) JM.register = function (s) { if (JM.systems.indexOf(s) < 0) JM.systems.push(s); return s; };
  var SUB = (+window.ACH_PL_SUB === 2) ? 2 : 1;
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
  function eatDog(id, p) { var D = JM.perros; if (D && D.feed && D.feed(id)) return true; toast('Esto es para un perro, causa. Búscate uno.'); return false; }
  var ITEMS = {
    lomoSaltado: { name: 'LOMO SALTADO', unit: 'lomo saltado', plural: 'lomos saltados', stack: 3, fx: '+40 VIDA', tint: '#8a3a22',
      desc: 'Lomo al wok con cebolla, tomate y ají amarillo, papas fritas y su arroz. Clásico de la taberna.', use: { fn: function (id, p) { return eat(id, p, 40); } } },
    ajiGallina: { name: 'AJÍ DE GALLINA', unit: 'ají de gallina', plural: 'ajíes de gallina', stack: 3, fx: '+35 VIDA · ALIENTO LLENO', tint: '#e8b81c',
      desc: 'Gallina deshilachada en crema de ají amarillo, con papa, huevo y aceituna.', use: { fn: function (id, p) { return eat(id, p, 35, true); } } },
    caucau: { name: 'CAU CAU', unit: 'cau cau', plural: 'cau caus', stack: 3, fx: '+30 VIDA', tint: '#d8b040',
      desc: 'Guiso amarillito de mondonguito con papa, palillo y hierbabuena. Está en la pizarra de la puerta.', use: { fn: function (id, p) { return eat(id, p, 30); } } },
    tacuTacu: { name: 'TACU TACU', unit: 'tacu tacu', plural: 'tacu tacus', stack: 3, fx: '+45 VIDA', tint: '#8a5a34',
      desc: 'Arroz con frejoles dorados en la sartén, con su huevo frito encima. Llena hasta mañana.', use: { fn: function (id, p) { return eat(id, p, 45); } } },
    ceviche: { name: 'CEVICHE', unit: 'ceviche', plural: 'ceviches', stack: 3, fx: '+30 VIDA · ALIENTO LLENO', tint: '#f3f3ea',
      desc: 'Pescado en limón con cebolla morada, ají limo, camote y choclo. Despierta a un muerto (bueno, casi).', use: { fn: function (id, p) { return eat(id, p, 30, true); } } },
    chichaMorada: { name: 'CHICHA MORADA', unit: 'chicha morada', plural: 'chichas moradas', stack: 4, fx: '+10 VIDA · ALIENTO LLENO', tint: '#5a1a4a',
      desc: 'Maíz morado hervido con piña, canela y clavo, con su limón. Bien heladita.', use: { fn: function (id, p) { return eat(id, p, 10, true); } } },
    sangucheChicharron: { name: 'SÁNGUCHE DE CHICHARRÓN', unit: 'sánguche de chicharrón', plural: 'sánguches de chicharrón', stack: 4, fx: '+35 VIDA', tint: '#d8a050',
      desc: 'Pan francés, chicharrón, camote frito y salsa criolla. El de la Queirolo tiene fama.', use: { fn: function (id, p) { return eat(id, p, 35); } } },
    jugoPapaya: { name: 'JUGO DE PAPAYA', unit: 'jugo de papaya', plural: 'jugos de papaya', stack: 4, fx: '+25 VIDA · ALIENTO LLENO', tint: '#f0882a',
      desc: 'De la juguería del mercado, con su yapa en la jarra.', use: { fn: function (id, p) { return eat(id, p, 25, true); } } },
    picarones: { name: 'PICARONES', unit: 'porción de picarones', plural: 'porciones de picarones', stack: 4, fx: '+20 VIDA', tint: '#c87a3a',
      desc: 'Aros de zapallo y camote fritos, con miel de chancaca.', use: { fn: function (id, p) { return eat(id, p, 20); } } },
    chocoteja: { name: 'CHOCOTEJA', unit: 'chocoteja', plural: 'chocotejas', stack: 8, fx: '+12 VIDA', tint: '#5a3020',
      desc: 'Chocolate relleno de manjar y pecanas. Del quiosco del colegio.', use: { fn: function (id, p) { return eat(id, p, 12); } } },
    huesito: { name: 'HUESITO', unit: 'huesito', plural: 'huesitos', stack: 6, fx: 'PARA TU PERRO', tint: '#f3efe2',
      desc: 'Un hueso con su carnecita. No es para ti: cerca de un perro, USAR se lo da (y te gana su confianza).', use: { fn: function (id, p) { return eatDog(id, p); } } },
    botellaPisco: { name: 'BOTELLA DE PISCO', unit: 'botella de pisco', plural: 'botellas de pisco', stack: 4, fx: 'MATERIAL', tint: '#f2d480',
      desc: 'Pisco puro de la bodega. No es para tomar: en la mesa de trabajo sirve para curar heridas o hacer humo.', use: { fn: function () { toast('Esto no se toma, causa. Llévalo a la mesa de trabajo.'); return false; } } }
  };
  function registerItems() {
    var I = ACH.inv, D = I && I.defs; if (!D) return;
    for (var id in ITEMS) if (!D[id] || D[id]._jm || D[id]._pl) { var d = {}; for (var k in ITEMS[id]) d[k] = ITEMS[id][k]; d._jm = true; d._pl = true; D[id] = d; }
    try { if (JM.art && JM.art.ensure) JM.art.ensure(); } catch (e) { /* íconos provisorios */ }
  }
  var VDATA = {
    celestino: { name: 'DON CELESTINO', titulo: 'LA SACRISTÍA DE DON CELESTINO', nivel: 'pueblolibre', frase: 'Lo que hay en la sacristía, hijo. Para el alma y para el cuerpo.',
      stock: [{ id: 'agua', precio: 1 }, { id: 'curitas', precio: 2 }, { id: 'estampita', precio: 4 }] },
    rosapl: { name: 'DOÑA ROSA', titulo: 'LA CANASTA DE DOÑA ROSA', nivel: 'pueblolibre', frase: '¡Picarones calientitos, emoliente, chicha! Como en la plaza de antes.',
      stock: [{ id: 'picarones', precio: 3 }, { id: 'emoliente', precio: 2 }, { id: 'chichaMorada', precio: 2 }, { id: 'huesito', precio: 1 }] },
    mariela: { name: 'MARIELA', titulo: 'LA CARTA · ANTIGUA TABERNA QUEIROLO', nivel: 'pueblolibre', frase: '¿Qué le sirvo? La cocina sigue prendida… mientras dure el gas.',
      stock: [{ id: 'lomoSaltado', precio: 5 }, { id: 'ajiGallina', precio: 4 }, { id: 'caucau', precio: 4 }, { id: 'tacuTacu', precio: 5 }, { id: 'ceviche', precio: 5 }, { id: 'sangucheChicharron', precio: 3 }, { id: 'chichaMorada', precio: 2 }, { id: 'huesito', precio: 1 }] },
    norma: { name: 'LA AUXILIAR NORMA', titulo: 'EL QUIOSCO DEL COLEGIO', nivel: 'loreto', frase: 'En fila, en fila. Aquí se compra en orden.',
      stock: [{ id: 'chocoteja', precio: 1 }, { id: 'gaseosa', precio: 2 }, { id: 'agua', precio: 1 }, { id: 'sangucheChicharron', precio: 3 }] },
    teofilo: { name: 'DON TEÓFILO', titulo: 'LA CACHINA DE DON TEÓFILO', nivel: 'loreto', frase: 'Todo usado, todo funciona. Casi todo.',
      stock: [{ id: 'cuerdas', precio: 2 }, { id: 'chatarra', precio: 1 }, { id: 'trapo', precio: 1 }, { id: 'pilas', precio: 2 }, { id: 'botellaPisco', precio: 3 }] },
    charo: { name: 'DOÑA CHARO', titulo: 'JUGUERÍA DOÑA CHARO', nivel: 'loreto', frase: '¿Con leche o con agua, casero? ¿Surtido o de papaya?',
      stock: [{ id: 'jugoPapaya', precio: 3 }, { id: 'chichaMorada', precio: 2 }, { id: 'ceviche', precio: 5 }, { id: 'huesito', precio: 1 }] }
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
     LOS VECINOS Y SUS DATOS ([voz del personaje, texto del diario]; fuentes en ../diseno/investigacion-jesusmaria.md)
     ===================================================================================== */
  function L(quien, nombre, cara, texto) { return { quien: quien, nombre: nombre, cara: cara || 'habla', texto: texto }; }
  function AX(cara, texto) { return { quien: 'alexander', cara: cara, texto: texto }; }
  var V1 = [
    { id: 'celestino', name: 'DON CELESTINO', shop: 'celestino', at: 'celestino',
      intro: [
        L('celestino', 'DON CELESTINO', 'sorpresa', '¡Shhh! ¡Estamos en la casa de Dios, muchacho! Y con esa guitarra… ¿estás vivo?'),
        AX('serio', 'Vivo y buscando a unos de bata blanca con neveras. ¿Pasaron por aquí?'),
        L('celestino', 'DON CELESTINO', 'serio', 'Pasaron, pasaron. Pararon en la plaza y bajaron por el Jirón San Martín, hacia la taberna de los Queirolo. Iban con soldados.'),
        L('celestino', 'DON CELESTINO', 'habla', 'Celestino, sacristán de esta iglesia hace cuarenta años. Pregúntame lo que quieras de ella.')],
      datos: [
        ['Esta es la Iglesia Santa María Magdalena. Dicen que es la iglesia rural más antigua de Lima. La han reparado y cambiado muchas veces.',
          'La Iglesia Santa María Magdalena, en Pueblo Libre, es considerada la iglesia rural más antigua de Lima; ha tenido varias reformas.'],
        ['El terreno lo donó el cacique Gonzalo Taulichusco, el 14 de agosto de 1557, después de bautizarse.',
          'El solar de la iglesia lo donó el cacique Gonzalo Taulichusco el 14 de agosto de 1557, tras su bautizo.'],
        ['Esa donación la confirmó el virrey Fernando Torres y Portugal, en 1587.',
          'La donación fue confirmada en 1587 por el virrey Fernando Torres y Portugal.'],
        ['Los retablos son de cedro tallado, barrocos, cubiertos con pan de oro. Los hicieron a mediados del siglo XVII.',
          'Los retablos de la Magdalena son de cedro tallado, barrocos y dorados con pan de oro, de mediados del siglo XVII.'],
        ['Mira las columnas del retablo mayor: son salomónicas, torcidas como un tirabuzón.',
          'El retablo mayor de la Magdalena tiene columnas salomónicas.'],
        ['Dicen que la fachada del siglo XVI la cambiaron hace mucho por una neocolonial, y se quedó sin su atrio.',
          'Según una fuente, la fachada del siglo XVI fue reemplazada por una neocolonial, sin el atrio original.']],
      react: { 1: [AX('sorpresa', '¿1557? Esta iglesia ha visto más fin del mundo que yo.')] },
      fin: 'Ya te conté todo, muchacho. Que Santa María Magdalena te acompañe.', gift: [{ id: 'estampita', n: 1 }, { id: 'agua', n: 1 }], giftTxt: 'Don Celestino te dio una estampita y agua.' },
    { id: 'rosapl', name: 'DOÑA ROSA', shop: 'rosapl', at: 'rosa',
      intro: [
        L('rosapl', 'DOÑA ROSA', 'feliz', '¡Hijito! ¿Tú también vienes por el pan? Ya no hay pan, hijito. Pero picarones sí.'),
        AX('feliz', 'Señora, ¿usted vive aquí en la plaza?'),
        L('rosapl', 'DOÑA ROSA', 'habla', 'Rosa, para servirte. Ochenta años en Pueblo Libre. Siéntate, que de este pueblo yo sé todito.')],
      datos: [
        ['Pueblo Libre se fundó en 1557. Al principio se llamaba la Magdalena Vieja.',
          'Pueblo Libre se fundó en 1557 con el nombre de Magdalena Vieja.'],
        ['En 1821 el libertador San Martín le cambió el nombre: el «Pueblo de los Libres». De ahí viene Pueblo Libre.',
          'En 1821 San Martín rebautizó al pueblo como «Pueblo de los Libres».'],
        ['La pileta de la plaza es de bronce, hijito, de 1742. Más vieja que la independencia.',
          'La pileta de bronce de la Plaza Bolívar es de 1742.'],
        ['El busto de Bolívar del medio de la plaza lo regaló el gobierno de Venezuela, en 1985.',
          'El busto de Bolívar de la plaza fue donado por el gobierno de Venezuela en 1985.'],
        ['Ahí al lado está el Museo Nacional de Arqueología, Antropología e Historia: el más antiguo y el más grande del Perú. En esa casona vivieron San Martín y Bolívar.',
          'El Museo Nacional de Arqueología, Antropología e Historia del Perú, en la Plaza Bolívar, es el museo más antiguo y grande del país; su casona la ocuparon San Martín y Bolívar.'],
        ['En el Parque El Ombú está el árbol que, dicen, plantó el mismito San Martín. Lo arreglaron para el Bicentenario.',
          'En el Parque El Ombú está el ombú que, según la tradición, plantó San Martín; el parque se remodeló para el Bicentenario.']],
      react: { 1: [AX('picaro', 'El Pueblo de los Libres… y ahora de los zombies. Hay que recuperarlo.')] },
      fin: 'Ya te conté todito, hijito. Anda, y cuídate en la taberna.', gift: [{ id: 'picarones', n: 2 }], giftTxt: 'Doña Rosa te regaló dos porciones de picarones.' },
    { id: 'mariela', name: 'MARIELA', shop: 'mariela', at: 'mariela',
      intro: [
        L('mariela', 'MARIELA', 'sorpresa', '¡Bienvenido a la Queirolo! ¿Mesa para uno? … Perdón, es la costumbre. ¿Estás vivo de verdad?'),
        AX('serio', 'Vivo. Busco a unos de bata blanca con neveras. Dicen que pasaron por aquí.'),
        L('mariela', 'MARIELA', 'serio', 'Sí. Pidieron pisco, pero del más puro, de 45 grados, «para las muestras». Se llevaron cajas de la bodega con unos soldados.'),
        L('mariela', 'MARIELA', 'triste', 'Y el compadre que estaba esa noche en la barra… se quedó en el patio de la parra. Ya no es él. Canta y rompe botijas.')],
      datos: [
        ['Esta es la Antigua Taberna Queirolo, en el Jirón San Martín 1090, a unas cuadras de la Plaza Bolívar.',
          'La Antigua Taberna Queirolo está en el Jr. San Martín 1090, Pueblo Libre.'],
        ['Empezó hacia 1880 como pulpería, una bodeguita de barrio, de la familia Queirolo, que vino de Génova.',
          'La Queirolo empezó hacia 1880 como pulpería de la familia Queirolo, de origen genovés, en la Magdalena Vieja.'],
        ['Dicen que el fundador, don Santiago Queirolo Raggio, vendía pulpo y mariscos en la calle antes de abrirla.',
          'Según algunas fuentes, el fundador Santiago Queirolo Raggio vendía pulpo y mariscos en la calle antes de abrir la taberna.'],
        ['La familia se hizo conocida por sus vinos y su pisco. «Santiago Queirolo» es una marca de vinos y piscos.',
          'La familia Queirolo es conocida por sus vinos y piscos; «Santiago Queirolo» es marca de vinos y destilados.'],
        ['Hoy la atiende Santiago Queirolo, la tercera generación. Dicen que es el bar más antiguo de Lima.',
          'La taberna la atiende Santiago Queirolo, tercera generación; se dice que es el bar-restaurante más antiguo de Lima.'],
        ['En 2024 la eligieron la mejor taberna en los Premios Somos, y en 2023 el mejor restaurante clásico en los Premios Summum.',
          'La Antigua Taberna Queirolo fue elegida mejor taberna en los Premios Somos 2024 y mejor restaurante clásico en los Premios Summum 2023.'],
        ['El pisco es aguardiente de uva, peruano. Se destila en alambique y antes se guardaba en botijas de barro. Las uvas: quebranta, italia, torontel…',
          'El pisco es un aguardiente de uva peruano; se destila en alambique y se guardaba en botijas de barro. Algunas uvas pisqueras: quebranta, italia y torontel.']],
      react: { 1: [AX('sorpresa', '¿1880? Este bar es más viejo que el abuelo de mi abuelo.')], 6: [AX('serio', 'Pisco puro para conservar las muestras… Por eso vinieron hasta aquí.')] },
      fin: 'Ya te conté todo, joven. ¿Le sirvo algo más? La casa invita… la próxima.', gift: [{ id: 'lomoSaltado', n: 1 }, { id: 'botellaPisco', n: 1 }], giftTxt: 'Mariela te regaló un lomo saltado y una botella de pisco (para la mesa de trabajo).' }
  ];
  var V2 = [
    { id: 'norma', name: 'LA AUXILIAR NORMA', shop: 'norma', at: 'norma',
      intro: [
        L('norma', 'LA AUXILIAR NORMA', 'serio', '¡Jovencito! ¿De qué salón eres? ¿Y tu uniforme? ¡Fuera del patio!'),
        AX('mueca', 'Ya salí del colegio hace rato, señorita. Ahora estudio zombies.'),
        L('norma', 'LA AUXILIAR NORMA', 'habla', 'Norma, auxiliar de este colegio. Los soldados pasaron por la avenida con un camión, rumbo al cuartel. Pregúntame lo que quieras del colegio.')],
      datos: [
        ['Este colegio es la Institución Educativa 1073, Hermann Buse de la Guerra, en la avenida General Vivanco 720.',
          'La I.E. N.º 1073 «Hermann Buse de la Guerra» es un colegio público en la Av. General Vivanco 720, Pueblo Libre.'],
        ['Hermann Buse de la Guerra fue historiador, geógrafo, periodista y profesor. Escribió sobre la historia, el mar y la geografía del Perú.',
          'Hermann Buse de la Guerra fue un historiador, geógrafo, periodista y profesor peruano.'],
        ['Estudió en La Salle, terminó en 1937, y después Historia en San Marcos. En 1944 se recibió de abogado.',
          'Hermann Buse de la Guerra estudió en el Colegio La Salle (1937) y en San Marcos; se graduó de abogado en 1944.'],
        ['Fue profesor del Colegio Militar Leoncio Prado de 1946 a 1976, y de Geografía en la Universidad Católica.',
          'Hermann Buse de la Guerra enseñó en el Colegio Militar Leoncio Prado (1946–1976) y fue profesor de Geografía en la PUCP.']],
      react: { 3: [AX('serio', 'Treinta años enseñando a cadetes… Ese señor sí sabía de disciplina.')] },
      fin: 'Ya te conté todo. Ahora fórmate y sal en orden.', gift: [{ id: 'chocoteja', n: 2 }], giftTxt: 'La auxiliar Norma te regaló dos chocotejas.' },
    { id: 'teofilo', name: 'DON TEÓFILO', shop: 'teofilo', at: 'teofilo',
      intro: [
        L('teofilo', 'DON TEÓFILO', 'habla', 'Psst, joven. ¿Una radio? ¿Un casco? ¿Una bota de soldado, solo la izquierda?'),
        AX('serio', '¿De soldado? Don, ¿vio unas neveras por aquí?'),
        L('teofilo', 'DON TEÓFILO', 'serio', 'Las trajeron los del cuartel. El General las guardó en el patio de carga: dice que «el enemigo nunca busca entre la cachina».'),
        L('teofilo', 'DON TEÓFILO', 'habla', 'Teófilo, cachinero de este mercado. Y de este barrio sé más que de precios.')],
      datos: [
        ['Este es el Mercado de Pueblo Libre, en la Calle Loreto, al ladito del Parque 3 de Octubre.',
          'El Mercado de Pueblo Libre está en la Calle Loreto, junto al Parque 3 de Octubre.'],
        ['En el Parque 3 de Octubre está el Cuartel Bolívar, que es del Ministerio de Defensa.',
          'El Cuartel Bolívar, del Ministerio de Defensa, está en el Parque 3 de Octubre.'],
        ['Ahí también tiene su sede la Legión de Caballería del Perú. Por eso aquí siempre ves uniformes.',
          'La Legión de Caballería del Perú tiene su sede en el Parque 3 de Octubre, Pueblo Libre.'],
        ['En 2019 propusieron juntar ese parque en un «Gran Parque del Bicentenario».',
          'En 2019 se propuso integrar el Parque 3 de Octubre a un «Gran Parque del Bicentenario».'],
        ['En la avenida La Marina, cuadras 6 a 8, hay cinco mercados artesanales: galerías como Tesoros del Inka y el Gran Mercado Inka.',
          'En las cuadras 6 a 8 de la Av. La Marina (Pueblo Libre) hay cinco mercados artesanales, entre ellos Tesoros del Inka y el Gran Mercado Inka.'],
        ['Cachina es lo usado, lo de segunda mano, barato. Aquí todo tiene segunda vida… como tú, joven.',
          '«Cachina» es un peruanismo: cosas de segunda mano que se venden baratas.']],
      react: { 1: [AX('serio', 'El Cuartel Bolívar… De ahí salieron los soldados con las cajas.')] },
      fin: 'Ya no tengo más historia, joven. ¿Te llevas algo o no?', gift: [{ id: 'pilas', n: 2 }, { id: 'trapo', n: 1 }], giftTxt: 'Don Teófilo te regaló pilas y un trapo.' },
    { id: 'charo', name: 'DOÑA CHARO', shop: 'charo', at: 'charo',
      intro: [
        L('charo', 'DOÑA CHARO', 'feliz', '¡Jugo, jugo! ¡Casero, vivo! Pase, que la licuadora todavía funciona.'),
        AX('feliz', '¿Un jugo, doña? Y… ¿ese perrito que se escondió en el pasadizo?'),
        L('charo', 'DOÑA CHARO', 'habla', 'Es Chaski, el perro del mercado. Está asustado. Si le das un huesito, se va contigo. Charo, para servirle.')],
      datos: [
        ['El perro sin pelo del Perú, el perro calato, es Patrimonio Cultural de la Nación desde 2001.',
          'El perro sin pelo del Perú es Patrimonio Cultural de la Nación desde 2001 (Ley N.º 27537).'],
        ['Los moches, los chimús y los vicús ya lo dibujaban en su cerámica. Es de aquí, como nosotros.',
          'El perro sin pelo del Perú aparece en la cerámica moche, chimú y vicús.'],
        ['La lúcuma, la chirimoya y el aguaymanto son frutas nativas de los Andes. Con lúcuma sale el mejor jugo.',
          'La lúcuma, la chirimoya y el aguaymanto son frutas nativas de los Andes.']],
      react: { 0: [AX('feliz', 'Patrimonio… Entonces Machu es un perro de museo.')] },
      fin: 'Ya te conté todo, casero. ¡Ahora tómate un jugo, que estás pálido!', gift: [{ id: 'jugoPapaya', n: 1 }, { id: 'huesito', n: 2 }], giftTxt: 'Doña Charo te regaló un jugo de papaya y dos huesitos.' }
  ];
  var V = SUB === 1 ? V1 : V2;
  var TOTAL = V.reduce(function (a, v) { return a + v.datos.length; }, 0);
  var BYID = {}; V.forEach(function (v) { BYID[v.id] = v; });
  var PISTA = { celestino: ['pl-neveras', 'Las neveras bajaron por el Jr. San Martín', 'Don Celestino, sacristán de la Magdalena: los de bata blanca pararon en la Plaza Bolívar y bajaron por el Jr. San Martín hacia la Taberna Queirolo, con soldados.'],
    mariela: ['cura-13', 'Pisco puro para las muestras', 'Mariela, moza de la Queirolo: «Pidieron pisco del más puro, de 45 grados, para las muestras. Se llevaron cajas de la bodega con unos soldados.»'],
    teofilo: ['cura-14', 'Las neveras, en el patio de carga', 'Don Teófilo, cachinero del Mercado de Pueblo Libre: «Las trajeron los del cuartel. El General las guardó en el patio de carga del mercado.»'] };

  /* ---------------- estado ---------------- */
  var near = null, menu = null, busy = false, placed = false;
  function diaryEntries() { try { var O = ACH.objetivo; return O && O.entradas ? O.entradas() : []; } catch (e) { return []; } }
  function diaryCount(id) { var pre = 'pl-dato-' + id + '-', n = 0; diaryEntries().forEach(function (e) { if (e.id.indexOf(pre) === 0) n++; }); return n; }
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
  var CSS = '#plMenu{position:absolute;left:50%;bottom:calc(var(--u,2px)*58);transform:translateX(-50%) rotate(-.6deg);z-index:7;display:none;flex-direction:column;gap:calc(var(--u,2px)*2);' +
    'min-width:calc(var(--u,2px)*150);max-width:92%;padding:calc(var(--u,2px)*4) calc(var(--u,2px)*6);background:#0b0a0d;border:calc(var(--u,2px)*1) solid #1fe07a;box-shadow:calc(var(--u,2px)*2) calc(var(--u,2px)*2) 0 #ffe500;font-family:var(--display,"Arial Black",sans-serif)}' +
    '#plMenu.on{display:flex}#plMenu .bk{margin:0;font-size:calc(var(--u,2px)*4.5);letter-spacing:.14em;color:#ff2e88;font-family:var(--pixel,monospace)}' +
    '#plMenu h3{margin:0 0 calc(var(--u,2px)*1);font-weight:400;font-size:calc(var(--u,2px)*9);line-height:1;color:#ffe500;text-shadow:calc(var(--u,2px)*1) calc(var(--u,2px)*1) 0 #1fe07a}' +
    '#plMenu button{display:flex;align-items:center;justify-content:space-between;gap:calc(var(--u,2px)*4);font-family:inherit;font-size:calc(var(--u,2px)*6.5);padding:calc(var(--u,2px)*2) calc(var(--u,2px)*4);background:#131015;color:#f2f2f2;border:calc(var(--u,2px)*1) solid #2a2630;cursor:pointer;outline:none;text-align:left;min-height:32px}' +
    '#plMenu button.sel{border-color:#3ad6ff;color:#3ad6ff;background:rgba(58,214,255,.12)}#plMenu button small{font-family:var(--pixel,monospace);font-size:calc(var(--u,2px)*4.5);color:#9a96a2}' +
    '#plMenu button b{color:#ffe500;font-weight:400;margin-right:calc(var(--u,2px)*2)}#plMenu .plm-ft{margin:0;font-family:var(--pixel,monospace);font-size:calc(var(--u,2px)*4);color:#8a8692;text-align:center}' +
    'body.touch #plMenu .plm-ft{display:none}body.touch #plMenu button{min-height:44px;font-size:max(13px,calc(var(--u,2px)*6.5))}';
  var EL = null;
  function buildMenu() {
    if (EL) return EL;
    var st = document.getElementById('stage') || document.body;
    var sty = document.createElement('style'); sty.textContent = CSS; document.head.appendChild(sty);
    EL = document.createElement('div'); EL.id = 'plMenu'; EL.setAttribute('data-ui', '');
    EL.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    EL.addEventListener('click', function (e) { var b = e.target && e.target.closest ? e.target.closest('button') : null; if (!b || !menu) return; e.preventDefault(); e.stopPropagation(); choose(+b.getAttribute('data-i')); });
    st.appendChild(EL);
    return EL;
  }
  function optsFor(v) {
    var o = [], n = n0(v), m = v.datos.length;
    o.push({ k: 'cuenta', t: 'CUÉNTAME DE PUEBLO LIBRE', s: n >= m ? 'YA TE LO CONTÓ TODO' : n + '/' + m });
    if (v.shop) o.push({ k: 'compra', t: 'COMPRAR', s: '' });
    o.push({ k: 'chau', t: 'CHAU', s: '' });
    return ACH.vidas ? ACH.vidas.opt(v, o) : o;
  }
  function renderMenu() {
    if (!menu) return;
    var v = menu.v, h = '<p class="bk">DATOS DE PUEBLO LIBRE ' + totalHeard() + '/' + TOTAL + '</p><h3>' + v.name + '</h3>';
    menu.opts.forEach(function (o, i) { h += '<button type="button" tabindex="-1" data-i="' + i + '" class="' + (i === menu.sel ? 'sel' : '') + '"><span><b>' + (i + 1) + '</b>' + o.t + '</span><small>' + o.s + '</small></button>'; });
    h += '<p class="plm-ft">↑↓ + ENTER · 1–' + menu.opts.length + ' · ESC = CHAU</p>';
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
  } catch (e) { console.warn('[ACHORADO pl] vecinos keyFilter', e); }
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
      try { var O = ACH.objetivo; if (O && O.diario) isNew = O.diario('pl-dato-' + v.id + '-' + (n + 1), 'DATOS DE PUEBLO LIBRE · ' + totalHeard() + '/' + TOTAL, v.name + ': ' + d[1], { quiet: true }); } catch (e) { isNew = false; }
      var tot = totalHeard();
      if (isNew) { addXP(XP_DATO); toast('DATOS DE PUEBLO LIBRE ' + tot + '/' + TOTAL + ' · +' + XP_DATO + ' XP'); sfx('ui.ok'); ftext(v.x, v.y - 40, '+' + XP_DATO + ' XP', '#3ad6ff'); }
      else toast('DATOS DE PUEBLO LIBRE ' + tot + '/' + TOTAL + ' · ya lo tenías en el diario');
      if (n + 1 >= m && isNew && !flag('regalo.' + v.id)) {
        flag('regalo.' + v.id, true);
        giveItems(v.x + 10, v.y + 8, v.gift);
        setTimeout(function () { toast(v.giftTxt + ' · ¡te contó todo!'); sfx('ui.ok'); }, 900);
      }
      if (tot >= TOTAL && isNew) setTimeout(function () { toast('¡DATOS DE PUEBLO LIBRE ' + TOTAL + '/' + TOTAL + '! Ya eres de Pueblo Libre de corazón.'); }, 1800);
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
        if (v.id === 'charo' && JM.perros && JM.perros.hint) { try { JM.perros.hint('chaski'); } catch (e2) { /* nada */ } }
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
    var A = ACH.armas; if (!A || typeof A.update !== 'function' || A.update._plv) return;
    var origU = A.update, origC = A.context;
    A.update = function (G, dt) {
      var In = ACH.input, self = this, args = arguments;
      try {
        if (G && G.state === 'playing' && G.player && G.player.hp > 0 && In && typeof In.pressed === 'function') {
          computeNear(G);
          if (near && !busy && !menu && !dlgOn() && In.pressed('KeyE')) { var v = near; interact(G, v); return mask(In, ['KeyE'], function () { return origU.apply(self, args); }); }
        } else near = null;
      } catch (e) { if (!wrapArmas.warned) { wrapArmas.warned = true; console.warn('[ACHORADO pl] vecinos E', e); } }
      return origU.apply(this, arguments);
    };
    for (var k in origU) if (Object.prototype.hasOwnProperty.call(origU, k) && k.charAt(0) === '_') A.update[k] = origU[k];
    A.update._plv = true;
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
    celestino: { H: 27, skin: '#c08a68', hair: { s: 'cana', c: '#8a8a8a' }, top: '#f3efe2', slv: 'long', bot: '#2a2a30', skirt: { c: '#2a2a30', len: 1.9 }, shoe: '#1c1a22', belt: false },
    rosapl: { H: 25, skin: '#b8805e', hair: { s: 'moño', c: '#d8d8d8' }, top: '#c8402c', slv: 'long', slvR: '#3e6a8a', deco: 'apron', apron: '#3e6a8a', bot: '#3a3a48', shoe: '#2a2228', hunch: 1, acc: [{ k: 'caja', c: '#8a5a34', hand: 'L' }] },
    mariela: { H: 26, skin: '#b07a52', hair: { s: 'moño', c: '#1c1a22' }, top: '#f3efe2', slv: 'long', deco: 'apron', apron: '#1c1a22', bot: '#2a2a30', shoe: '#1c1a22', acc: [{ k: 'bandeja' }] },
    norma: { H: 26, skin: '#b8805e', hair: { s: 'moño', c: '#3a2a22' }, top: '#2a4a7a', slv: 'long', deco: 'tie', shirt: '#2a4a7a', trim: '#e8c22a', bot: '#2a2a40', shoe: '#1c1a22' },
    teofilo: { H: 27, skin: '#a8724e', hair: { s: 'corto', c: '#3a2a22' }, top: '#8a6a4a', slv: 'long', bot: '#3a3a48', shoe: '#2a2228', hat: { k: 'gorra', c: '#2f7a3f' }, mouth: 'smile' },
    charo: { H: 26, skin: '#b07a52', hair: { s: 'corto', c: '#1c1a22' }, top: '#e0457b', slv: 'short', deco: 'apron', apron: '#f08a1c', bot: '#2a2a40', shoe: '#2a2228', hat: { k: 'gorro', c: '#f3efe2' }, mouth: 'smile', acc: [{ k: 'vaso', hand: 'L' }] }
  };
  var C3ANIM = { celestino: 'idle', rosapl: 'sell', mariela: 'idle', norma: 'idle', teofilo: 'sell', charo: 'cook' };
  function c3tag(v) {
    var habla = v === near && (busy || !!menu || dlgOn()), lk = C3V[v.id];
    return { key: 'pl:vecino:' + v.id, ent: v, look: lk, sprite: lk ? null : npcSpr(v, ACH.G || {}), anim: habla ? 'talk' : (C3ANIM[v.id] || 'idle'), lookR: 200 };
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
    reset: function () { try { registerItems(); registerVendors(); wrapArmas(); wrapIsOpen(); closeMenu(true); busy = false; near = null; placeAll(); } catch (e) { console.warn('[ACHORADO pl] vecinos.reset', e); } },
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
  var DB = ACH.debug.pl = ACH.debug.pl || {};
  DB.vecinos = {
    list: function () { return JM.vecinos.list(); },
    tp: function (id) { var v = BYID[id] || V[0]; if (ACH.debug.teleport) ACH.debug.teleport(v.x - 18, v.y + 4); return JM.vecinos.state(); },
    talk: function (id) { return JM.vecinos.talk(id || V[0].id); },
    choose: function (i) { choose(i | 0); return JM.vecinos.state(); },
    shop: function (id) { return openShop(id || (SUB === 1 ? 'mariela' : 'charo')); },
    state: function () { return JM.vecinos.state(); }
  };
})();
