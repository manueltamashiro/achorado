/* ACHORADO — js/jesusmaria/vecinos.js: los sobrevivientes de Jesús María, sus datos reales, sus tiendas y las comidas nuevas
   (JESUSMARIA.md §4, §5). Mismo patrón que js/barranco/vecinos.js (sin editarlo).
   - Subnivel 1: FRAY TIMOTEO (capilla del colegio) · DOÑA ETELVINA (frutas, tienda) · DON PANCHO (cachina, tienda)
   - Subnivel 2: DON AURELIO (junto a la pista del viejo hipódromo) · DOÑA GLADYS (portera de la Torre 3, tienda) · ENFERMERA MARISOL (la clínica, tienda)
   - Los datos salen de ../diseno/investigacion-jesusmaria.md (cada uno con su fuente). Ningún dato presentado como real es inventado.
   - E: la primera vez, presentación. Después, menú chicha CUÉNTAME DE JESÚS MARÍA / COMPRAR (si vende) / CHAU.
   - Cada dato nuevo: +5 XP y una entrada del DIARIO ('jm-dato-<id>-<n>', «DATOS DE JESÚS MARÍA · X/Y»). Todos los de un vecino: un regalito.
   API: ACH.jm.vecinos = { list(), datos() → {n, total}, talk(id), state() }   Debug: ACH.debug.jm.vecinos */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var JM = ACH.jm = ACH.jm || {}; JM.systems = JM.systems || [];
  if (!JM.register) JM.register = function (s) { if (JM.systems.indexOf(s) < 0) JM.systems.push(s); return s; };
  var SUB = (+window.ACH_JM_SUB === 2) ? 2 : 1;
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
    mandarina: { name: 'MANDARINA', unit: 'mandarina', plural: 'mandarinas', stack: 8, fx: '+15 VIDA', tint: '#f08a1c',
      desc: 'Dulcecita, de la feria. Se pela con una mano mientras corres.', use: { fn: function (id, p) { return eat(id, p, 15); } } },
    jugoSurtido: { name: 'JUGO SURTIDO', unit: 'jugo surtido', plural: 'jugos surtidos', stack: 4, fx: '+25 VIDA · ALIENTO LLENO', tint: '#f08a1c',
      desc: 'Papaya, plátano, piña y su toque de naranja, en vaso grande con yapa.', use: { fn: function (id, p) { return eat(id, p, 25, true); } } },
    papaRellena: { name: 'PAPA RELLENA', unit: 'papa rellena', plural: 'papas rellenas', stack: 5, fx: '+30 VIDA', tint: '#c88a3a',
      desc: 'Papa amarilla con su relleno de carne, huevo y aceituna, con su salsa criolla.', use: { fn: function (id, p) { return eat(id, p, 30); } } },
    suero: { name: 'SUERO', unit: 'suero', plural: 'sueros', stack: 3, fx: '+40 VIDA · ALIENTO LLENO', tint: '#a8e0f0',
      desc: 'Suero de la clínica, de los buenos. La enfermera dice: «tómatelo despacito».', use: { fn: function (id, p) { return eat(id, p, 40, true); } } }
  };
  function registerItems() {
    var I = ACH.inv, D = I && I.defs; if (!D) return;
    for (var id in ITEMS) if (!D[id] || D[id]._jm) { var d = {}; for (var k in ITEMS[id]) d[k] = ITEMS[id][k]; d._jm = true; D[id] = d; }
    try { if (JM.art && JM.art.ensure) JM.art.ensure(); } catch (e) { /* íconos provisorios */ }
  }
  var VDATA = {
    etelvina: { name: 'DOÑA ETELVINA', titulo: 'FRUTAS DOÑA ETELVINA', nivel: 'jesusmaria', frase: '¡Casero, pruebe, pruebe! Fruta de la chacra, sin químicos ni zombies.',
      stock: [{ id: 'mandarina', precio: 1 }, { id: 'jugoSurtido', precio: 3 }, { id: 'papaRellena', precio: 3 }, { id: 'chocloQueso', precio: 3 }] },
    pancho: { name: 'DON PANCHO', titulo: 'LA CACHINA DE DON PANCHO', nivel: 'jesusmaria', frase: 'Todo usado, todo garantizado… por cinco minutos.',
      stock: [{ id: 'cuerdas', precio: 2 }, { id: 'curitas', precio: 2 }, { id: 'piedras', precio: 1 }, { id: 'botella', precio: 1 }, { id: 'gaseosa', precio: 2 }] },
    gladys: { name: 'DOÑA GLADYS', titulo: 'LA PORTERÍA DE DOÑA GLADYS', nivel: 'sanfelipe', frase: 'Pase, joven, pero límpiese los pies. Aquí vendo lo que me queda de la tienda del bloque.',
      stock: [{ id: 'papaRellena', precio: 3 }, { id: 'panChicharron', precio: 3 }, { id: 'gaseosa', precio: 2 }, { id: 'mandarina', precio: 1 }] },
    marisol: { name: 'ENFERMERA MARISOL', titulo: 'BOTIQUÍN DE LA ENFERMERA MARISOL', nivel: 'sanfelipe', frase: 'Lo que hay en el botiquín, joven. Úselo con cabeza.',
      stock: [{ id: 'suero', precio: 4 }, { id: 'curitas', precio: 2 }, { id: 'agua', precio: 1 }, { id: 'emoliente', precio: 2 }] }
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
    { id: 'fray', name: 'FRAY TIMOTEO', at: 'fray',
      intro: [
        L('fray', 'FRAY TIMOTEO', 'sorpresa', '¡Paz y bien, hijo! ¿Vivo y con guitarra? El Señor sabe lo que hace.'),
        AX('feliz', '¡Un fraile! ¿Usted se quedó solito en el colegio?'),
        L('fray', 'FRAY TIMOTEO', 'habla', 'Timoteo, para servirte. Los chicos se fueron… o se quedaron, ya los viste. Pregúntame lo que quieras de esta casa.')],
      datos: [
        ['Este colegio es franciscano, hijo: el San Antonio de Padua, en el Jirón Estados Unidos 569, aquí en Jesús María.',
          'El Colegio San Antonio de Padua es un colegio particular franciscano, en el Jr. Estados Unidos 569, Jesús María.'],
        ['San Antonio nació en Lisboa, Portugal, hacia el año 1195, y murió en Padua, Italia, en 1231. Por eso le dicen «de Padua».',
          'San Antonio de Padua nació en Lisboa hacia 1195 y murió en Padua (Italia) en 1231.'],
        ['Su fiesta es el 13 de junio. Ese día aquí no faltaba la misa ni el pan.',
          'La fiesta de San Antonio de Padua es el 13 de junio.'],
        ['Lo hicieron santo en 1232, ¡menos de un año después de morir! Pocos santos han sido tan rápidos.',
          'San Antonio de Padua fue canonizado en 1232, menos de un año después de su muerte.'],
        ['Es el patrón de las cosas perdidas: la gente le reza cuando pierde algo. Las llaves, el celular… la esperanza.',
          'San Antonio de Padua es el santo al que se le pide por las cosas perdidas.'],
        ['Jesús María se volvió distrito el 13 de diciembre de 1963, con la Ley 14763. El colegio, los vecinos, todo esto creció con el distrito.',
          'El distrito de Jesús María se creó el 13 de diciembre de 1963 (Ley N.º 14763).'],
        ['¿Ves nuestra iglesia, la Parroquia San Antonio de Padua? Toda de concreto. La diseñó el arquitecto Roberto Wakeham y se inauguró el 30 de noviembre de 1967. Los vitrales son de Adolfo Winternitz.',
          'La Parroquia San Antonio de Padua (Av. San Felipe 571, Jesús María) la diseñó el arquitecto Roberto Wakeham; se inauguró el 30 de noviembre de 1967 y sus vitrales son de Adolfo Winternitz.']],
      react: { 4: [AX('serio', '¿Cosas perdidas? Entonces le pido que me ayude a encontrar la cura, padre.')] },
      fin: 'Ya te conté todo, hijo. Anda con Dios, y con cuidado en la feria.', gift: [{ id: 'estampita', n: 1 }, { id: 'curitas', n: 1 }], giftTxt: 'Fray Timoteo te dio una estampita y curitas.' },
    { id: 'etelvina', name: 'DOÑA ETELVINA', shop: 'etelvina', at: 'etelvina',
      intro: [
        L('etelvina', 'DOÑA ETELVINA', 'feliz', '¡Casero! ¡Casero, vivo! Pase, pase, que la fruta no se va a vender sola.'),
        AX('serio', 'Doña, busco a unos de bata blanca con neveras. ¿Los vio pasar?'),
        L('etelvina', 'DOÑA ETELVINA', 'serio', '¡Claro que los vi! Salieron de la Clínica San Felipe, allá por la Gregorio Escobedo, y me compraron mandarinas pa\'l camino. Se fueron al sur.'),
        L('etelvina', 'DOÑA ETELVINA', 'habla', 'Pero cuidado, que en el patio de carga se ha quedado Doña Caserita. Nadie le gana regateando… ni muerta.')],
      datos: [
        ['Este es el Mercado San José, casero, entre Arnaldo Márquez, República Dominicana y Horacio Urteaga. De los más tradicionales del distrito.',
          'El Mercado San José está entre Arnaldo Márquez, República Dominicana y Horacio Urteaga; es uno de los mercados más tradicionales de Jesús María.'],
        ['Abrió en los años 40. Unos dicen que en 1943, al lado de la Iglesia y la Plaza San José; otros, que el 23 de julio de 1945, cuando se llamaba Mercado N.° 9.',
          'El Mercado San José se fundó en los años 40: en 1943 junto a la Iglesia y Plaza San José según una fuente, o el 23 de julio de 1945 como Mercado N.° 9 según otra.'],
        ['Los puestos los alquila la Asociación de Mercaderes del Mercado San José. Somos 196 socios, casero… bueno, éramos.',
          'La Asociación de Mercaderes del Mercado San José gestiona y alquila los puestos a 196 socios.'],
        ['¿Sabías que el Perú tiene más de 3 000 variedades de papa? Amarilla, huayro, peruanita… y yo las conozco a todas por su nombre.',
          'El Perú tiene más de 3 000 variedades de papa.'],
        ['El Día Nacional de la Papa es el 30 de mayo. Ese día yo hago descuento… a veces.',
          'El Día Nacional de la Papa en el Perú es el 30 de mayo.'],
        ['La lúcuma, la chirimoya y el aguaymanto son frutas nativas de los Andes. Pruébalas, que no hay en otro lado como aquí.',
          'La lúcuma, la chirimoya y el aguaymanto son frutas nativas de los Andes.']],
      react: { 3: [AX('sorpresa', '¿Tres mil? Yo conozco dos: la que se come y la que se fríe.')] },
      fin: 'Ya te conté todo, casero. ¡Ahora compra algo, pues!', gift: [{ id: 'jugoSurtido', n: 1 }], giftTxt: 'Doña Etelvina te regaló un jugo surtido (con yapa).' },
    { id: 'pancho', name: 'DON PANCHO', shop: 'pancho', at: 'pancho',
      intro: [
        L('pancho', 'DON PANCHO', 'habla', 'Psst, joven. ¿Una radio? ¿Un disco de vinilo? ¿Un casco de moto? Todo usado, todo garantizado.'),
        AX('risa', 'Lo que necesito es que no me muerdan, don.'),
        L('pancho', 'DON PANCHO', 'feliz', 'Pancho, cachinero de toda la vida. Y de historia sé más que de precios, pregúntame nomás.')],
      datos: [
        ['El Campo de Marte es parque público desde 1938, joven. Así de antiguo.',
          'El Campo de Marte, en Jesús María, es un parque público creado en 1938.'],
        ['Antes de ser parque, ahí estaba el Hipódromo de Santa Beatriz. Corrían caballos donde ahora corremos nosotros… de los zombies.',
          'El Campo de Marte reemplazó al antiguo Hipódromo de Santa Beatriz.'],
        ['Y dicen que ese hipódromo viejo hasta tenía su laguna. Imagínate.',
          'El antiguo hipódromo donde hoy está el Campo de Marte tenía una laguna.'],
        ['«Cachina» le decimos en Lima a las cosas usadas que se venden baratas. Lo mío, pues.',
          'En Lima, «cachina» son las cosas de segunda mano que se venden baratas.'],
        ['Jesús María limita con el Cercado de Lima, Breña, Lince, San Isidro, Magdalena del Mar y Pueblo Libre. Chiquito pero bien rodeado.',
          'Jesús María limita con el Cercado de Lima, Breña, Lince, San Isidro, Magdalena del Mar y Pueblo Libre.'],
        ['La ley que creó el distrito, del 13 de diciembre de 1963, salió publicada en El Peruano cuatro días después.',
          'La ley de creación de Jesús María (13 de diciembre de 1963) se publicó en el diario oficial El Peruano cuatro días después.']],
      react: { 1: [AX('feliz', 'Caballos en el Campo de Marte… Ahí sí que se corría de verdad.')] },
      fin: 'Ya no tengo más historia, joven. Ahora sí, ¿te llevas algo o no?', gift: [{ id: 'cuerdas', n: 2 }], giftTxt: 'Don Pancho te regaló dos juegos de cuerdas «casi nuevas».' }
  ];
  var V2 = [
    { id: 'aurelio', name: 'DON AURELIO', at: 'aurelio',
      intro: [
        L('aurelio', 'DON AURELIO', 'sorpresa', '¡Alto ahí, jinete! Ah, no, eres un muchacho con guitarra. Mis ojos ya no son lo que eran.'),
        AX('feliz', '¿Jinete? Don, yo apenas monto combi.'),
        L('aurelio', 'DON AURELIO', 'habla', 'Aurelio, vecino de la residencial desde que la entregaron. Siéntate, que te cuento cómo era esto.')],
      datos: [
        ['Aquí donde estás parado estaba el Hipódromo de San Felipe, del Jockey Club de Lima. Se inauguró el 4 de diciembre de 1938.',
          'El Hipódromo de San Felipe, del Jockey Club de Lima, se inauguró el 4 de diciembre de 1938 en lo que hoy es Jesús María.'],
        ['Funcionó casi 22 años, muchacho. Mi papá me traía de chiquito a ver las carreras.',
          'El Hipódromo de San Felipe funcionó casi 22 años.'],
        ['Ya no daba abasto. Los primeros planes de un hipódromo nuevo son de 1951.',
          'El Hipódromo de San Felipe se quedó chico; los primeros planes del nuevo hipódromo datan de 1951.'],
        ['En 1960 las carreras se mudaron al hipódromo nuevo, en Monterrico.',
          'Hacia 1960 las carreras de caballos se mudaron de San Felipe al nuevo hipódromo de Monterrico.'],
        ['Cuando se fueron los caballos, el Estado se quedó con el terreno para hacer vivienda: esta misma residencial.',
          'Tras la mudanza del hipódromo, el Estado tomó el terreno de San Felipe para construir vivienda: la Residencial San Felipe.'],
        ['Donde estaban las tribunas del hipódromo hoy hay un centro comercial. Yo todavía escucho los cascos cuando paso.',
          'Donde estaban las tribunas del Hipódromo de San Felipe hoy hay un centro comercial.']],
      react: { 0: [AX('sorpresa', '¿Caballos aquí? Con razón esos zombies de gorrita corren en círculos.')] },
      fin: 'Ya te conté todo, muchacho. Ahora corre, que esa sí es carrera.', gift: [{ id: 'jugoSurtido', n: 1 }], giftTxt: 'Don Aurelio te regaló un jugo surtido.' },
    { id: 'gladys', name: 'DOÑA GLADYS', shop: 'gladys', at: 'gladys',
      intro: [
        L('gladys', 'DOÑA GLADYS', 'serio', '¡Usted no es de la torre! ¿Su nombre, departamento y a quién visita?'),
        AX('mueca', 'Alexander, de ningún departamento, y vengo a ver a la cura, señora.'),
        L('gladys', 'DOÑA GLADYS', 'feliz', 'Ay, qué gracioso. Gladys, portera de la Torre 3 hace treinta años. Conozco cada piso de esta residencial.')],
      datos: [
        ['La Residencial San Felipe ocupa un terreno de 27 hectáreas, joven. ¡Es una ciudad dentro de la ciudad!',
          'La Residencial San Felipe ocupa un terreno de 27 hectáreas en Jesús María.'],
        ['La diseñó un equipo de arquitectos de la Junta Nacional de la Vivienda.',
          'La Residencial San Felipe la diseñó un equipo de arquitectos de la Junta Nacional de la Vivienda.'],
        ['Entre ellos, Enrique Ciriani y Mario Bernuy, con Jacques Crousse, Jorge Páez, Oswaldo Núñez, Luis Vásquez y Nikita Smirnoff.',
          'Arquitectos de la Residencial San Felipe: Enrique Ciriani y Mario Bernuy, con Jacques Crousse, Jorge Páez, Oswaldo Núñez, Luis Vásquez y Nikita Smirnoff.'],
        ['La empezaron en 1962 y la entregaron hacia 1966. Hay quien dice que las obras siguieron hasta el 69.',
          'La Residencial San Felipe se empezó en 1962 y se entregó hacia 1966 (algunas fuentes extienden la obra hasta 1969).'],
        ['Fue el primer conjunto de vivienda del país con edificios de hasta 15 pisos. Sube a la Torre 3 y me cuentas.',
          'La Residencial San Felipe fue el primer conjunto de vivienda del Perú con edificios de hasta 15 pisos.'],
        ['La impulsó el primer gobierno de Fernando Belaúnde Terry. Y los arquitectos le ven la influencia de Le Corbusier.',
          'La Residencial San Felipe la impulsó el primer gobierno de Fernando Belaúnde Terry; su diseño muestra la influencia de Le Corbusier.']],
      react: { 4: [AX('mueca', '¿Quince pisos sin ascensor? Mejor me quedo con los zombies.')] },
      fin: 'Ya le conté todo, joven. Ahora váyase, que me ensucia el hall.', gift: [{ id: 'papaRellena', n: 2 }], giftTxt: 'Doña Gladys te regaló dos papas rellenas.' },
    { id: 'marisol', name: 'ENFERMERA MARISOL', shop: 'marisol', at: 'marisol',
      intro: [
        L('marisol', 'ENFERMERA MARISOL', 'sorpresa', '¡No se acerque! … Ah, está vivo. Perdón, joven, ya no distingo.'),
        AX('serio', 'Enfermera, ¿de aquí salieron unos de bata blanca con neveras?'),
        L('marisol', 'ENFERMERA MARISOL', 'serio', 'Eran un grupo de médicos voluntarios. Trabajaban noche y día en algo contra la plaga. Se llevaron las muestras en neveras.'),
        L('marisol', 'ENFERMERA MARISOL', 'triste', 'El jefe de guardia se quedó a cuidar la puerta para que salieran… y ya no es él. Está en el patio de emergencia.')],
      datos: [
        ['La Clínica San Felipe está en la Av. Gregorio Escobedo 650, aquí en Jesús María.',
          'La Clínica San Felipe está en la Av. Gregorio Escobedo 650, Jesús María.'],
        ['En 2018 ya llevaba unos cincuenta años atendiendo gente en el país.',
          'Hacia 2018, la Clínica San Felipe llevaba unos cincuenta años de servicio.'],
        ['Además de esta sede tiene el Centro Médico de Camacho.',
          'Además de su sede de Jesús María, la Clínica San Felipe tiene el Centro Médico de Camacho.'],
        ['En 2023 abrió una sede nueva en La Molina, con 95 médicos y 25 especialidades.',
          'En 2023 la Clínica San Felipe abrió una sede en La Molina, con 95 médicos y 25 especialidades.']],
      react: { 3: [AX('serio', 'Noventa y cinco médicos… Ojalá alguno siga vivo allá.')] },
      fin: 'Ya le conté lo que sé, joven. Cuídese, que aquí no hay camas libres.', gift: [{ id: 'suero', n: 1 }], giftTxt: 'La enfermera Marisol te regaló un suero.' }
  ];
  var V = SUB === 1 ? V1 : V2;
  var TOTAL = V.reduce(function (a, v) { return a + v.datos.length; }, 0);
  var BYID = {}; V.forEach(function (v) { BYID[v.id] = v; });
  var CURA11 = ['cura-11', 'Médicos voluntarios con neveras', 'Enfermera Marisol, Clínica San Felipe: «Eran un grupo de médicos voluntarios. Trabajaban noche y día en algo contra la plaga. Se llevaron las muestras en neveras.»'];

  /* ---------------- estado ---------------- */
  var near = null, menu = null, busy = false, placed = false;
  function diaryEntries() { try { var O = ACH.objetivo; return O && O.entradas ? O.entradas() : []; } catch (e) { return []; } }
  function diaryCount(id) { var pre = 'jm-dato-' + id + '-', n = 0; diaryEntries().forEach(function (e) { if (e.id.indexOf(pre) === 0) n++; }); return n; }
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
  var CSS = '#jmMenu{position:absolute;left:50%;bottom:calc(var(--u,2px)*58);transform:translateX(-50%) rotate(-.6deg);z-index:7;display:none;flex-direction:column;gap:calc(var(--u,2px)*2);' +
    'min-width:calc(var(--u,2px)*150);max-width:92%;padding:calc(var(--u,2px)*4) calc(var(--u,2px)*6);background:#0b0a0d;border:calc(var(--u,2px)*1) solid #1fe07a;box-shadow:calc(var(--u,2px)*2) calc(var(--u,2px)*2) 0 #ffe500;font-family:var(--display,"Arial Black",sans-serif)}' +
    '#jmMenu.on{display:flex}#jmMenu .bk{margin:0;font-size:calc(var(--u,2px)*4.5);letter-spacing:.14em;color:#ff2e88;font-family:var(--pixel,monospace)}' +
    '#jmMenu h3{margin:0 0 calc(var(--u,2px)*1);font-weight:400;font-size:calc(var(--u,2px)*9);line-height:1;color:#ffe500;text-shadow:calc(var(--u,2px)*1) calc(var(--u,2px)*1) 0 #1fe07a}' +
    '#jmMenu button{display:flex;align-items:center;justify-content:space-between;gap:calc(var(--u,2px)*4);font-family:inherit;font-size:calc(var(--u,2px)*6.5);padding:calc(var(--u,2px)*2) calc(var(--u,2px)*4);background:#131015;color:#f2f2f2;border:calc(var(--u,2px)*1) solid #2a2630;cursor:pointer;outline:none;text-align:left;min-height:32px}' +
    '#jmMenu button.sel{border-color:#3ad6ff;color:#3ad6ff;background:rgba(58,214,255,.12)}#jmMenu button small{font-family:var(--pixel,monospace);font-size:calc(var(--u,2px)*4.5);color:#9a96a2}' +
    '#jmMenu button b{color:#ffe500;font-weight:400;margin-right:calc(var(--u,2px)*2)}#jmMenu .jmm-ft{margin:0;font-family:var(--pixel,monospace);font-size:calc(var(--u,2px)*4);color:#8a8692;text-align:center}' +
    'body.touch #jmMenu .jmm-ft{display:none}body.touch #jmMenu button{min-height:44px;font-size:max(13px,calc(var(--u,2px)*6.5))}';
  var EL = null;
  function buildMenu() {
    if (EL) return EL;
    var st = document.getElementById('stage') || document.body;
    var sty = document.createElement('style'); sty.textContent = CSS; document.head.appendChild(sty);
    EL = document.createElement('div'); EL.id = 'jmMenu'; EL.setAttribute('data-ui', '');
    EL.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    EL.addEventListener('click', function (e) { var b = e.target && e.target.closest ? e.target.closest('button') : null; if (!b || !menu) return; e.preventDefault(); e.stopPropagation(); choose(+b.getAttribute('data-i')); });
    st.appendChild(EL);
    return EL;
  }
  function optsFor(v) {
    var o = [], n = n0(v), m = v.datos.length;
    o.push({ k: 'cuenta', t: 'CUÉNTAME DE JESÚS MARÍA', s: n >= m ? 'YA TE LO CONTÓ TODO' : n + '/' + m });
    if (v.shop) o.push({ k: 'compra', t: 'COMPRAR', s: '' });
    o.push({ k: 'chau', t: 'CHAU', s: '' });
    return ACH.vidas ? ACH.vidas.opt(v, o) : o;
  }
  function renderMenu() {
    if (!menu) return;
    var v = menu.v, h = '<p class="bk">DATOS DE JESÚS MARÍA ' + totalHeard() + '/' + TOTAL + '</p><h3>' + v.name + '</h3>';
    menu.opts.forEach(function (o, i) { h += '<button type="button" tabindex="-1" data-i="' + i + '" class="' + (i === menu.sel ? 'sel' : '') + '"><span><b>' + (i + 1) + '</b>' + o.t + '</span><small>' + o.s + '</small></button>'; });
    h += '<p class="jmm-ft">↑↓ + ENTER · 1–' + menu.opts.length + ' · ESC = CHAU</p>';
    buildMenu().innerHTML = h;
  }
  // el juego queda en pausa mientras el menú está abierto (como en Barranco: ACH.inv.isOpen; se copian las marcas `_xxx` de la cadena)
  function wrapIsOpen() {
    var I = ACH.inv; if (wrapIsOpen.done || !I || typeof I.isOpen !== 'function') return;
    var prev = I.isOpen, w = function () { return !!menu || prev.apply(this, arguments); };
    for (var k in prev) if (Object.prototype.hasOwnProperty.call(prev, k) && k.charAt(0) === '_') w[k] = prev[k];
    w._jmMenu = true; w._brMenu = true; w._brPrev = prev;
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
  } catch (e) { console.warn('[ACHORADO jm] vecinos keyFilter', e); }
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
      try { var O = ACH.objetivo; if (O && O.diario) isNew = O.diario('jm-dato-' + v.id + '-' + (n + 1), 'DATOS DE JESÚS MARÍA · ' + totalHeard() + '/' + TOTAL, v.name + ': ' + d[1], { quiet: true }); } catch (e) { isNew = false; }
      var tot = totalHeard();
      if (isNew) { addXP(XP_DATO); toast('DATOS DE JESÚS MARÍA ' + tot + '/' + TOTAL + ' · +' + XP_DATO + ' XP'); sfx('ui.ok'); ftext(v.x, v.y - 40, '+' + XP_DATO + ' XP', '#3ad6ff'); }
      else toast('DATOS DE JESÚS MARÍA ' + tot + '/' + TOTAL + ' · ya lo tenías en el diario');
      if (n + 1 >= m && isNew && !flag('regalo.' + v.id)) {
        flag('regalo.' + v.id, true);
        giveItems(v.x + 10, v.y + 8, v.gift);
        setTimeout(function () { toast(v.giftTxt + ' · ¡te contó todo!'); sfx('ui.ok'); }, 900);
      }
      if (tot >= TOTAL && isNew) setTimeout(function () { toast('¡DATOS DE JESÚS MARÍA ' + TOTAL + '/' + TOTAL + '! Ya eres jesusmariano de corazón.'); }, 1800);
      reopen(v);
    });
  }
  function interact(G, v) {
    if (busy || menu) return;
    if (!flag('met.' + v.id) && v.intro) {
      busy = true; flag('met.' + v.id, true);
      talk(v.intro, function () {
        busy = false;
        if (v.id === 'marisol') { try { if (ACH.objetivo && ACH.objetivo.diario) ACH.objetivo.diario(CURA11[0], CURA11[1], CURA11[2]); } catch (e) { /* nada */ } }
        if (v.id === 'etelvina') { try { if (ACH.objetivo && ACH.objetivo.diario) ACH.objetivo.diario('jm-neveras', 'Las neveras salieron de San Felipe', 'Doña Etelvina, casera de la feria: los de bata blanca salieron de la Clínica San Felipe (Av. Gregorio Escobedo) y se fueron al sur.'); } catch (e2) { /* nada */ } }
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
    var A = ACH.armas; if (!A || typeof A.update !== 'function' || A.update._jmv) return;
    var origU = A.update, origC = A.context;
    A.update = function (G, dt) {
      var In = ACH.input, self = this, args = arguments;
      try {
        if (G && G.state === 'playing' && G.player && G.player.hp > 0 && In && typeof In.pressed === 'function') {
          computeNear(G);
          if (near && !busy && !menu && !dlgOn() && In.pressed('KeyE')) { var v = near; interact(G, v); return mask(In, ['KeyE'], function () { return origU.apply(self, args); }); }
        } else near = null;
      } catch (e) { if (!wrapArmas.warned) { wrapArmas.warned = true; console.warn('[ACHORADO jm] vecinos E', e); } }
      return origU.apply(this, arguments);
    };
    for (var k in origU) if (Object.prototype.hasOwnProperty.call(origU, k) && k.charAt(0) === '_') A.update[k] = origU[k];
    A.update._jmv = true;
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
     NPC en js/jesusmaria/arte.js) y una animación según lo que hace: vende, barre, conversa cuando lo tienes al lado. */
  var C3V = {
    fray: { H: 27, skin: '#c89070', hair: { s: 'cana', c: '#8a8a8a' }, top: '#6b4a2f', slv: 'long', bot: '#6b4a2f', deco: 'vstripe', trim: '#f3efe2', skirt: { c: '#6b4a2f', len: 1.9 }, shoe: '#5a4434', sandal: true, belt: false },
    etelvina: { H: 26, skin: '#a8724e', hair: { s: 'trenzas', c: '#1c1a22' }, top: '#c4202c', slv: 'long', deco: 'apron', apron: '#4fa0d8', bot: '#2a2a40', shoe: '#2a2228', fat: 1, acc: [{ k: 'caja', c: '#f08a1c', hand: 'L' }] },
    pancho: { H: 27, skin: '#b07a52', hair: { s: 'corto', c: '#3a2a22' }, top: '#5a6a3a', slv: 'long', bot: '#3a3a48', shoe: '#2a2228', hat: { k: 'gorra', c: '#c8402c' }, mouth: 'smile' },
    aurelio: { H: 26, skin: '#c08a68', hair: { s: 'cana', c: '#d8d8d8' }, top: '#d8c8a0', slv: 'long', bot: '#5a4a3a', shoe: '#2a2228', hat: { k: 'sombrero', c: '#6a5a4a', band: '#3a2e24' }, mustache: true, hunch: 1, acc: [{ k: 'baston', c: '#6a4a2a' }] },
    gladys: { H: 26, skin: '#b8805e', hair: { s: 'moño', c: '#5a3a2a' }, top: '#8a4a8a', slv: 'long', deco: 'apron', apron: '#e8e0c8', bot: '#3a3a48', shoe: '#2a2228', acc: [{ k: 'escoba', c: '#d8b040' }] },
    marisol: { H: 27, skin: '#b8805e', hair: { s: 'moño', c: '#1c1a22' }, top: '#f3f6f8', slv: 'short', bot: '#f3f6f8', deco: 'logo', trim: '#c8202c', skirt: { c: '#f3f6f8', len: 1.3 }, shoe: '#e8ecef', hat: { k: 'cofia', c: '#8ac8e8' } }
  };
  var C3ANIM = { fray: 'idle', etelvina: 'sell', pancho: 'sell', aurelio: 'idle', gladys: 'sweep', marisol: 'idle' };
  function c3tag(v) {
    var habla = v === near && (busy || !!menu || dlgOn()), lk = C3V[v.id];
    return { key: 'jm:vecino:' + v.id, ent: v, look: lk, sprite: lk ? null : npcSpr(v, ACH.G || {}), anim: habla ? 'talk' : (C3ANIM[v.id] || 'idle'), lookR: 200 };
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
    reset: function () { try { registerItems(); registerVendors(); wrapArmas(); wrapIsOpen(); closeMenu(true); busy = false; near = null; placeAll(); } catch (e) { console.warn('[ACHORADO jm] vecinos.reset', e); } },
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
  var DB = ACH.debug.jm = ACH.debug.jm || {};
  DB.vecinos = {
    list: function () { return JM.vecinos.list(); },
    tp: function (id) { var v = BYID[id] || V[0]; if (ACH.debug.teleport) ACH.debug.teleport(v.x - 18, v.y + 4); return JM.vecinos.state(); },
    talk: function (id) { return JM.vecinos.talk(id || V[0].id); },
    choose: function (i) { choose(i | 0); return JM.vecinos.state(); },
    shop: function (id) { return openShop(id || (SUB === 1 ? 'etelvina' : 'marisol')); },
    state: function () { return JM.vecinos.state(); }
  };
})();
