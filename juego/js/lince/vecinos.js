/* ACHORADO — js/lince/vecinos.js: los sobrevivientes de Lince, sus datos reales, sus tiendas y las comidas nuevas (LINCE.md §5).
   Copia adaptada de js/galeon/vecinos.js.
   - DON FERMÍN (jubilado, junto a la estación Canadá) · LA CASERA NELLY (dentro del mercado) · DON CHALO (huariquero del Jr. Risso) ·
     LA SEÑORITA PAMELA (de la Municipalidad) · KENJI (vendedor de figuras, en las galerías del CC Arenales) · DOÑA MARUJA (del Parque Castilla)
   - Los datos salen de ../diseno/investigacion-lince.md (solo los que no llevan ⚠). Los personajes y la historia del brote son ficción.
   - E: la primera vez, presentación. Después, menú CUÉNTAME DE LINCE / COMPRAR / CHAU. Cada dato nuevo: +5 XP y diario 'ln-dato-<id>-<n>';
     al oírle todo a uno, un regalito.
   API: ACH.ln.vecinos = { list(), datos() → {n, total}, talk(id), state(), near(), openShop, ITEMS, VDATA }   Debug: ACH.debug.ln.vecinos */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  var M = ACH.ln = ACH.gn = ACH.pl = ACH.jm = ACH.ln || ACH.gn || ACH.jm || {}; M.systems = M.systems || [];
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
    conchasNegras: { name: 'CONCHAS NEGRAS', unit: 'porción de conchas negras', plural: 'porciones de conchas negras', stack: 3, fx: '+30 VIDA · ALIENTO LLENO', tint: '#8a3a6a',
      desc: 'Conchas negras con su cebollita, ají y limón, como en los huariques del Jr. Risso. Te despiertan hasta el alma.', use: { fn: function (id, p) { return eat(id, p, 30, true); } } },
    frejolSeco: { name: 'FREJOL CON SECO', unit: 'frejol con seco', plural: 'platos de frejol con seco', stack: 3, fx: '+45 VIDA', tint: '#6a3a2a',
      desc: 'Frejol, arroz y seco de carne con su culantro: cocina criolla que llena hasta el lunes.', use: { fn: function (id, p) { return eat(id, p, 45); } } },
    choclo: { name: 'CHOCLO', unit: 'choclo', plural: 'choclos', stack: 6, fx: '+25 VIDA', tint: '#e8c22a',
      desc: 'Choclo sancochado de grano gordo, del mercado. También sirve de proyectil, según las caseras.', use: { fn: function (id, p) { return eat(id, p, 25); } } },
    jugoMaracuya: { name: 'JUGO DE MARACUYÁ', unit: 'jugo de maracuyá', plural: 'jugos de maracuyá', stack: 4, fx: '+20 VIDA · ALIENTO LLENO', tint: '#f0c020',
      desc: 'Jugo de maracuyá helado, ácido y dulce a la vez. Del puesto de jugos del mercado.', use: { fn: function (id, p) { return eat(id, p, 20, true); } } },
    ramen: { name: 'RAMEN', unit: 'ramen', plural: 'ramens', stack: 3, fx: '+30 VIDA', tint: '#e8c070',
      desc: 'Fideos en caldo calientito con su huevo y su cebollita china, del patio de comidas.', use: { fn: function (id, p) { return eat(id, p, 30); } } },
    kimbap: { name: 'KIMBAP', unit: 'porción de kimbap', plural: 'porciones de kimbap', stack: 4, fx: '+25 VIDA · ALIENTO LLENO', tint: '#5aaa4a',
      desc: 'Rollitos de arroz con alga, verduras y huevo, del patio de comidas. Se comen al paso.', use: { fn: function (id, p) { return eat(id, p, 25, true); } } },
    // también en Pueblo Libre y Chorrillos (si esas páginas no están cargadas, se define aquí)
    ceviche: { name: 'CEVICHE', unit: 'ceviche', plural: 'ceviches', stack: 3, fx: '+30 VIDA · ALIENTO LLENO', tint: '#f3f3ea',
      desc: 'Pescado en limón con cebolla morada, ají limo, camote y choclo. Despierta a un muerto (bueno, casi).', use: { fn: function (id, p) { return eat(id, p, 30, true); } } }
  };
  function registerItems() {
    var I = ACH.inv, D = I && I.defs; if (!D) return;
    for (var id in ITEMS) if (!D[id] || D[id]._ln) { var d = {}; for (var k in ITEMS[id]) d[k] = ITEMS[id][k]; d._jm = true; d._ln = true; D[id] = d; }
    try { if (M.art && M.art.ensure) M.art.ensure(); } catch (e) { /* íconos provisorios */ }
  }
  var VDATA = {
    fermin: { name: 'DON FERMÍN', titulo: 'LA BOLSA DE DON FERMÍN', nivel: 'lince', frase: 'Lo que traje para el camino, joven. Precio de vecino.',
      stock: [{ id: 'agua', precio: 1 }, { id: 'gaseosa', precio: 2 }, { id: 'curitas', precio: 2 }] },
    nelly: { name: 'LA CASERA NELLY', titulo: 'EL PUESTO DE LA CASERA NELLY', nivel: 'lince', frase: '¡Pase, casero! Choclo gordito y jugo recién hecho.',
      stock: [{ id: 'choclo', precio: 2 }, { id: 'jugoMaracuya', precio: 2 }, { id: 'agua', precio: 1 }] },
    donchalo: { name: 'DON CHALO', titulo: 'EL HUARIQUE DE DON CHALO', nivel: 'lince', frase: 'La carta del día, causa. Del Jr. Risso, con cariño.',
      stock: [{ id: 'conchasNegras', precio: 5 }, { id: 'frejolSeco', precio: 5 }, { id: 'ceviche', precio: 5 }] },
    pamela: { name: 'LA SEÑORITA PAMELA', titulo: 'EL BOTIQUÍN DE LA MUNICIPALIDAD', nivel: 'lince', frase: 'Lo del botiquín de emergencia. Firme aquí… es broma.',
      stock: [{ id: 'curitas', precio: 2 }, { id: 'pilas', precio: 2 }, { id: 'agua', precio: 1 }] },
    kenji: { name: 'KENJI', titulo: 'EL LOCAL DE KENJI', nivel: 'lince', frase: 'Del patio de comidas y de mi vitrina. Todo original, nada de marcas.',
      stock: [{ id: 'ramen', precio: 4 }, { id: 'kimbap', precio: 3 }, { id: 'pilas', precio: 2 }, { id: 'linterna', precio: 6 }] },
    maruja: { name: 'DOÑA MARUJA', titulo: 'EL CARRITO DE DOÑA MARUJA', nivel: 'lince', frase: 'Emoliente calientito, hijito, para el frío del parque.',
      stock: [{ id: 'emoliente', precio: 2 }, { id: 'agua', precio: 1 }, { id: 'curitas', precio: 2 }] }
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
    { id: 'fermin', name: 'DON FERMÍN', shop: 'fermin', at: 'fermin',
      intro: [
        L('fermin', 'DON FERMÍN', 'sorpresa', '¡Joven! ¿Usted bajó de esa combi amarilla? Pensé que ya no quedaba nadie vivo por aquí.'),
        AX('serio', 'Busco una computadora potente, de esas de torneo. ¿Sabe dónde hay?'),
        L('fermin', 'DON FERMÍN', 'serio', 'Al oeste, cruzando todo el distrito. Pero la calle está cerrada frente al mercado: tendrá que pasar por dentro.'),
        L('fermin', 'DON FERMÍN', 'habla', 'Fermín, para servirle. Cincuenta años en este barrio. De Lince le cuento lo que quiera.')],
      datos: [
        ['Lince es el distrito más chiquito de Lima, joven: tres kilómetros cuadrados nomás. 3,03, para ser exactos.',
          'Lince es el distrito más pequeño de Lima: 3,03 km².'],
        ['Lo creó la Resolución Legislativa 8281, en 1936, siendo presidente el mariscal Óscar R. Benavides.',
          'Lince se creó por la Resolución Legislativa N.º 8281 (1936), siendo presidente el mariscal Óscar R. Benavides.'],
        ['Antes, todo esto era parte de Miraflores y de San Isidro. Lince se separó de los dos.',
          'Al crearse, Lince se separó de Miraflores y San Isidro.'],
        ['Esa Vía Expresa de ahí, el Paseo de la República, es el borde del distrito. Al otro lado ya es La Victoria.',
          'Al este, Lince limita con La Victoria por el Paseo de la República (la Vía Expresa).'],
        ['El barrio empezó por el lado de la Av. Salaverry y después creció para acá, hacia la Vía Expresa. Este año salió un libro de Augusto Tamayo San Román sobre su «vida de barrio».',
          'La urbanización de Lince empezó hacia la Av. Salaverry y luego creció hacia el Paseo de la República; un libro de Augusto Tamayo San Román (2026) destaca su «vida de barrio».']],
      react: { 0: [AX('picaro', 'El más chiquito… y el que más me va a hacer caminar hoy.')] },
      fin: 'Ya le conté todito, joven. Vaya nomás, y cuídese de las caseras del mercado: tiran choclos.', gift: [{ id: 'agua', n: 1 }, { id: 'gaseosa', n: 1 }], giftTxt: 'Don Fermín te regaló un agua y una gaseosa.' },
    { id: 'nelly', name: 'LA CASERA NELLY', shop: 'nelly', at: 'nelly',
      intro: [
        L('nelly', 'LA CASERA NELLY', 'sorpresa', '¡Ay, casero, me asustaste! Pensé que eras otra de esas caseras zombies. ¡Tiran choclos, oye!'),
        AX('serio', 'Ya me di cuenta. ¿Por dónde salgo al otro lado, señora?'),
        L('nelly', 'LA CASERA NELLY', 'serio', 'Por la puerta del otro extremo. Sales al Jr. Risso. Y ojo con los carretilleros: embisten con el carrito.'),
        L('nelly', 'LA CASERA NELLY', 'habla', 'Nelly, casera de este mercado. Si quieres te cuento de dónde sale el nombre de Lince.')],
      datos: [
        ['Estas tierras eran del Convento de Santa Teresa de Jesús. Las compró un español, Fernando de Lince Chávez de la Rota, y les decían el «Fundo Lince». ¡De ahí el nombre!',
          'Las tierras del Convento de Santa Teresa de Jesús las compró el español Fernando de Lince Chávez de la Rota: el «Fundo Lince».'],
        ['A comienzos del siglo XX, los hermanos Roberto y Manuel Risso compraron los fundos Lince y Lobatón. Después vino la familia Brescia.',
          'A inicios del siglo XX los hermanos Roberto y Manuel Risso compraron los fundos Lince y Lobatón; después vino la familia Brescia.'],
        ['Antes de los españoles, esto era parte del curacazgo de Guatca. La acequia Guatca traía agua del Rímac hasta Lince, San Isidro y Miraflores. De esa época se sabe poquito, ojo.',
          'Antes, Lince era parte del curacazgo de Guatca; la acequia Guatca llevaba agua del Rímac hacia Lince, San Isidro y Miraflores (hay poca información prehispánica).'],
        ['¿Viste la Petit Thouars? La renovaron: 6,2 kilómetros, de Miraflores al Cercado. Aquí en Lince, el tramo de Pardo de Zela a Manuel Candamo.',
          'La Av. Petit Thouars se renovó en 6,2 km (Emape, 2025), de Miraflores al Cercado; en Lince, el tramo Pardo de Zela–Manuel Candamo.']],
      react: { 1: [AX('serio', 'Risso… como el jirón de los huariques.')] },
      fin: 'Ya te conté todo, casero. Llévate un choclito para el camino.', gift: [{ id: 'choclo', n: 2 }, { id: 'jugoMaracuya', n: 1 }], giftTxt: 'La casera Nelly te regaló dos choclos y un jugo de maracuyá.' },
    { id: 'donchalo', name: 'DON CHALO', shop: 'donchalo', at: 'chalo',
      intro: [
        L('donchalo', 'DON CHALO', 'feliz', '¡Causa! ¡Un cliente vivo! Hace días que solo vienen comensales zombies… y ni pagan.'),
        AX('serio', 'Voy al oeste, don. A la Municipalidad y después al Arenales.'),
        L('donchalo', 'DON CHALO', 'serio', 'Ten cuidado en la plaza de la Municipalidad: la tomó una casera gigante. Le dicen La Caserita Mayor.'),
        L('donchalo', 'DON CHALO', 'habla', 'Chalo, huariquero del Jr. Risso. Come algo antes de ir, que con hambre no se pelea.')],
      datos: [
        ['El Jr. Risso es zona huariquera de toda la vida, causa. Aquí se come rico y barato.',
          'El Jr. Risso es una tradicional zona «huariquera» de Lince.'],
        ['Las conchas negras del «Tío Emilio», en el Jr. Risso 437 y 439. Sin letrero: el que sabe, sabe.',
          'Las conchas negras del «Tío Emilio» se sirven en el Jr. Risso 437–439, sin letrero.'],
        ['¿Sabías que Teresa Izquierdo, la gran cocinera criolla, nació en Lince? En 1934.',
          'Teresa Izquierdo, la gran cocinera criolla, nació en Lince en 1934.'],
        ['Su restaurante es El Rincón que no Conoces, en el Jr. Bernardo Alcedo 363. Plato insignia: frejol con seco. Hoy lo lleva su hija.',
          'El Rincón que no Conoces (Jr. Bernardo Alcedo 363), de Teresa Izquierdo: cocina criolla, plato insignia frejol con seco; hoy lo lleva su hija.'],
        ['Y si quieres cebiche, El Cebiche de Ronald, en la Av. Ignacio Merino 2427.',
          'El Cebiche de Ronald está en la Av. Ignacio Merino 2427.']],
      react: { 3: [AX('feliz', 'Frejol con seco… Ya me dio hambre.')] },
      fin: 'Ya te conté todo, causa. Anda, y vuelve cuando esto se acabe: la casa invita.', gift: [{ id: 'conchasNegras', n: 1 }, { id: 'frejolSeco', n: 1 }], giftTxt: 'Don Chalo te regaló unas conchas negras y un frejol con seco.' },
    { id: 'pamela', name: 'LA SEÑORITA PAMELA', shop: 'pamela', at: 'pamela',
      intro: [
        L('pamela', 'LA SEÑORITA PAMELA', 'sorpresa', '¡Alto! ¿Tiene cita? … Perdón, costumbre. ¡Qué bueno ver a alguien vivo!'),
        AX('serio', '¿Qué pasó en la plaza? Hay puestos volcados por todos lados.'),
        L('pamela', 'LA SEÑORITA PAMELA', 'serio', 'La Caserita Mayor. Era la vendedora más antigua del barrio; ahora es zombie y gigante. Nadie cruza la plaza.'),
        L('pamela', 'LA SEÑORITA PAMELA', 'habla', 'Pamela, de la Municipalidad. Si necesita un dato del distrito, para eso estoy.')],
      datos: [
        ['La Municipalidad está en la Av. Juan Pardo de Zela 480. Cinco pisos y un sótano.',
          'La Municipalidad de Lince está en la Av. Juan Pardo de Zela 480: cinco pisos y sótano.'],
        ['La plaza es la Plaza Teniente Coronel Pedro Ruiz Gallo, en Juan Pardo de Zela 500. Y Lince tiene ocho parques y plazas con nombres de personajes históricos.',
          'La Plaza Teniente Coronel Pedro Ruiz Gallo está en la Av. Juan Pardo de Zela 500; Lince tiene 8 parques y plazas con nombres de personajes históricos.'],
        ['En el aniversario de 2019 hubo misa y Te Deum, embanderamiento y serenata en el Parque Pedro Ruiz Gallo. Y en 2026 Lince cumplió 90 años.',
          'Aniversario de Lince (2019): misa y Te Deum, embanderamiento y serenata en el Parque Pedro Ruiz Gallo; en 2026 el distrito cumplió 90 años.'],
        ['Ese centro comercial de la Av. Arequipa 2296 abrió en 1968 y lo remodelaron en 2017.',
          'El Centro Comercial Risso (Av. Arequipa 2296) abrió en 1968 y se remodeló en 2017.'],
        ['Por la Av. Arequipa pasa el Corredor Azul. En 2026 probaron un carril de bus en los dos sentidos, pero lo suspendieron tras las protestas.',
          'Por la Av. Arequipa pasa el Corredor Azul; en 2026 se probó un carril bus bidireccional, suspendido tras protestas.']],
      react: { 0: [AX('picaro', 'Cinco pisos… y ningún ascensor para zombies, espero.')] },
      fin: 'Ya le di toda la información disponible. Trámite concluido. ¡Suerte!', gift: [{ id: 'curitas', n: 2 }, { id: 'pilas', n: 1 }], giftTxt: 'La señorita Pamela te regaló dos curitas y unas pilas.' },
    { id: 'kenji', name: 'KENJI', shop: 'kenji', at: 'kenji',
      intro: [
        L('kenji', 'KENJI', 'sorpresa', '¡Eh! ¿Vienes por el torneo? Mejor no subas… el campeón se volvió zombie y no deja salir a nadie.'),
        AX('serio', 'Busco una computadora de torneo. Una buena. Es para la cura.'),
        L('kenji', 'KENJI', 'serio', 'Entonces sí tienes que subir. Las mejores máquinas están en el local de torneos, en el 2.º piso. Las tiene El Invicto.'),
        L('kenji', 'KENJI', 'habla', 'Kenji, vendo figuras aquí desde chico. Si quieres te cuento del Arenales mientras te armas de valor.')],
      datos: [
        ['Esto es el CC Arenales, Av. Arenales 1737. Le dicen «Arenitas».',
          'El Centro Comercial Arenales («Arenitas») está en la Av. Arenales 1737.'],
        ['Lo empezaron a construir en 1978, en un terreno de 5500 metros cuadrados. El primer piso y el sótano se inauguraron en noviembre de 1979.',
          'El CC Arenales se construyó desde 1978 en un terreno de 5500 m²; su primera etapa (primer piso y sótano) se inauguró en noviembre de 1979.'],
        ['Tiene 21 100 metros cuadrados techados. Galerías y galerías de locales chiquitos.',
          'El CC Arenales tiene 21 100 m² techados.'],
        ['Es el punto de encuentro de los fans de la cultura japonesa: cómics, pop coreano y japonés, videojuegos, juegos de cartas, figuras.',
          'El CC Arenales es el principal punto de encuentro de los fans de la cultura japonesa: cómics, K-pop, videojuegos, juegos de cartas y figuras.'],
        ['Aquí se hacen torneos de e-sports, de verdad. Por eso las mejores máquinas del barrio están en este edificio.',
          'En el CC Arenales se hacen torneos de e-sports.'],
        ['La municipalidad lo clausuró en enero de 2020, por Defensa Civil, y en mayo de 2022, por los extintores. En 2020 los otakus se despidieron cantando canciones de anime.',
          'El CC Arenales tuvo clausuras temporales en enero de 2020 (Defensa Civil) y mayo de 2022 (extintores); en 2020 los otakus se «despidieron» cantando anime.']],
      react: { 1: [AX('serio', 'Más viejo que mi papá… y todavía es el lugar de moda.')] },
      fin: 'Ya te conté todo, causa. Sube por la escalera del fondo y gánale. Yo te hago barra desde aquí.', gift: [{ id: 'ramen', n: 1 }, { id: 'kimbap', n: 1 }], giftTxt: 'Kenji te regaló un ramen y un kimbap.' },
    { id: 'maruja', name: 'DOÑA MARUJA', shop: 'maruja', at: 'maruja',
      intro: [
        L('maruja', 'DOÑA MARUJA', 'sorpresa', '¡Hijito! ¿Esa es una computadora? ¡Y con lucecitas! Corre, que los corredores zombies no se cansan nunca… bueno, un ratito sí.'),
        AX('serio', 'La combi de Don Lucho me espera al otro lado del parque, señora.'),
        L('maruja', 'DOÑA MARUJA', 'serio', 'Entonces sigue el sendero amarillo de este a oeste, y cruza la César Vallejo por la cebra.'),
        L('maruja', 'DOÑA MARUJA', 'habla', 'Maruja, riego estas plantas desde hace años. Si quieres te cuento del parque, pero no sueltes esa máquina mucho rato.')],
      datos: [
        ['Este es el Parque Mariscal Ramón Castilla, en la Av. César Vallejo 600. La avenida lo cruza por la mitad.',
          'El Parque Mariscal Ramón Castilla está en la Av. César Vallejo 600; la avenida cruza el parque.'],
        ['Es Área de Reserva Ambiental del distrito, por la Ordenanza 376-2016-MDL.',
          'El Parque Castilla es Área de Reserva Ambiental distrital (Ordenanza 376-2016-MDL).'],
        ['Los vecinos lo llevaron hasta el Tribunal Constitucional, y salió sentencia el 9 de junio de 2020.',
          'Vecinos llevaron el caso del Parque Castilla al Tribunal Constitucional (Exp. 00013-2017-PI/TC, sentencia del 9 de junio de 2020).'],
        ['En 2026 terminaron de remodelarlo: senderos podotáctiles, rampas, juegos inclusivos, gimnasio al aire libre, complejo deportivo, biblioteca municipal y anfiteatro.',
          'La remodelación del Parque Castilla terminó en 2026: senderos podotáctiles, rampas, juegos inclusivos, gimnasio al aire libre, complejo deportivo, biblioteca municipal y anfiteatro.'],
        ['Hubo protesta, ¿ah? Los vecinos salieron con un lema: «Más árboles, no más cemento».',
          'Hubo una protesta vecinal por el Parque Castilla: «Más árboles, no más cemento».']],
      react: { 3: [AX('serio', 'Senderos podotáctiles… por eso la franja amarilla.')] },
      fin: 'Ya te conté todo, hijito. Anda, que Don Lucho ya debe estar tocando la bocina.', gift: [{ id: 'emoliente', n: 2 }], giftTxt: 'Doña Maruja te regaló dos emolientes.' }
  ];
  var TOTAL = V.reduce(function (a, v) { return a + v.datos.length; }, 0);
  var BYID = {}; V.forEach(function (v) { BYID[v.id] = v; });
  var PISTA = {
    pamela: ['ln-plaza', 'La Caserita Mayor', 'La señorita Pamela, de la Municipalidad: la Caserita Mayor, la vendedora más antigua del barrio, ahora es zombie y gigante y tomó la Plaza Pedro Ruiz Gallo.'],
    kenji: ['ln-torneo', 'El local de torneos', 'Kenji, vendedor de figuras del CC Arenales: las mejores máquinas están en el local de torneos del 2.º piso. Las tiene El Invicto.']
  };
  /* ---------------- estado ---------------- */
  var near = null, menu = null, busy = false, placed = false;
  function diaryEntries() { try { var O = ACH.objetivo; return O && O.entradas ? O.entradas() : []; } catch (e) { return []; } }
  function diaryCount(id) { var pre = 'ln-dato-' + id + '-', n = 0; diaryEntries().forEach(function (e) { if (e.id.indexOf(pre) === 0) n++; }); return n; }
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
  function locked(v) { return false; }

  /* =====================================================================================
     MENÚ: CUÉNTAME / COMPRAR / (LLÉVAME AL GALEÓN) / CHAU
     ===================================================================================== */
  var CSS = '#lnMenu{position:absolute;left:50%;bottom:calc(var(--u,2px)*58);transform:translateX(-50%) rotate(-.6deg);z-index:7;display:none;flex-direction:column;gap:calc(var(--u,2px)*2);' +
    'min-width:calc(var(--u,2px)*150);max-width:92%;padding:calc(var(--u,2px)*4) calc(var(--u,2px)*6);background:#0b0a0d;border:calc(var(--u,2px)*1) solid #3ad6ff;box-shadow:calc(var(--u,2px)*2) calc(var(--u,2px)*2) 0 #ffe500;font-family:var(--display,"Arial Black",sans-serif)}' +
    '#lnMenu.on{display:flex}#lnMenu .bk{margin:0;font-size:calc(var(--u,2px)*4.5);letter-spacing:.14em;color:#ff2e88;font-family:var(--pixel,monospace)}' +
    '#lnMenu h3{margin:0 0 calc(var(--u,2px)*1);font-weight:400;font-size:calc(var(--u,2px)*9);line-height:1;color:#ffe500;text-shadow:calc(var(--u,2px)*1) calc(var(--u,2px)*1) 0 #2a62d0}' +
    '#lnMenu button{display:flex;align-items:center;justify-content:space-between;gap:calc(var(--u,2px)*4);font-family:inherit;font-size:calc(var(--u,2px)*6.5);padding:calc(var(--u,2px)*2) calc(var(--u,2px)*4);background:#131015;color:#f2f2f2;border:calc(var(--u,2px)*1) solid #2a2630;cursor:pointer;outline:none;text-align:left;min-height:32px}' +
    '#lnMenu button.sel{border-color:#3ad6ff;color:#3ad6ff;background:rgba(58,214,255,.12)}#lnMenu button small{font-family:var(--pixel,monospace);font-size:calc(var(--u,2px)*4.5);color:#9a96a2}' +
    '#lnMenu button b{color:#ffe500;font-weight:400;margin-right:calc(var(--u,2px)*2)}#lnMenu .lnm-ft{margin:0;font-family:var(--pixel,monospace);font-size:calc(var(--u,2px)*4);color:#8a8692;text-align:center}' +
    'body.touch #lnMenu .lnm-ft{display:none}body.touch #lnMenu button{min-height:44px;font-size:max(13px,calc(var(--u,2px)*6.5))}';
  var EL = null;
  function buildMenu() {
    if (EL) return EL;
    var st = document.getElementById('stage') || document.body;
    var sty = document.createElement('style'); sty.textContent = CSS; document.head.appendChild(sty);
    EL = document.createElement('div'); EL.id = 'lnMenu'; EL.setAttribute('data-ui', '');
    EL.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    EL.addEventListener('click', function (e) { var b = e.target && e.target.closest ? e.target.closest('button') : null; if (!b || !menu) return; e.preventDefault(); e.stopPropagation(); choose(+b.getAttribute('data-i')); });
    st.appendChild(EL);
    return EL;
  }
  function optsFor(v) {
    var o = [], n = n0(v), m = v.datos.length;
    o.push({ k: 'cuenta', t: 'CUÉNTAME DE LINCE', s: n >= m ? 'YA TE LO CONTÓ TODO' : n + '/' + m });
    if (v.shop) o.push({ k: 'compra', t: 'COMPRAR', s: '' });
    o.push({ k: 'chau', t: 'CHAU', s: '' });
    return ACH.vidas ? ACH.vidas.opt(v, o) : o;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function renderMenu() {
    if (!menu) return;
    var v = menu.v, h = '<p class="bk">' + esc(tr('DATOS DE LINCE') + ' ' + totalHeard() + '/' + TOTAL) + '</p><h3>' + esc(tr(v.name)) + '</h3>';
    menu.opts.forEach(function (o, i) { h += '<button type="button" tabindex="-1" data-i="' + i + '" class="' + (i === menu.sel ? 'sel' : '') + '"><span><b>' + (i + 1) + '</b>' + esc(tr(o.t)) + '</span><small>' + esc(o.s ? tr(o.s) : '') + '</small></button>'; });
    h += '<p class="lnm-ft">' + esc(tr('↑↓ + ENTER · 1–' + menu.opts.length + ' · ESC = CHAU')) + '</p>';
    buildMenu().innerHTML = h;
  }
  // el juego queda en pausa mientras el menú está abierto (ACH.inv.isOpen; se copian las marcas `_xxx` de la cadena)
  function wrapIsOpen() {
    var I = ACH.inv; if (wrapIsOpen.done || !I || typeof I.isOpen !== 'function') return;
    var prev = I.isOpen, w = function () { return !!menu || prev.apply(this, arguments); };
    for (var k in prev) if (Object.prototype.hasOwnProperty.call(prev, k) && k.charAt(0) === '_') w[k] = prev[k];
    w._lnMenu = true; w._gnMenu = true; w._plMenu = true; w._jmMenu = true; w._brMenu = true; w._brPrev = prev;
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
  } catch (e) { console.warn('[ACHORADO ln] vecinos keyFilter', e); }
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
      try { var O = ACH.objetivo; if (O && O.diario) isNew = O.diario('ln-dato-' + v.id + '-' + (n + 1), 'DATOS DE LINCE · ' + totalHeard() + '/' + TOTAL, v.name + ': ' + d[1], { quiet: true }); } catch (e) { isNew = false; }
      var tot = totalHeard();
      if (isNew) { addXP(XP_DATO); toast('DATOS DE LINCE ' + tot + '/' + TOTAL + ' · +' + XP_DATO + ' XP'); sfx('ui.ok'); ftext(v.x, v.y - 40, '+' + XP_DATO + ' XP', '#3ad6ff'); }
      else toast('DATOS DE LINCE ' + tot + '/' + TOTAL + ' · ya lo tenías en el diario');
      if (n + 1 >= m && isNew && !flag('regalo.' + v.id)) {
        flag('regalo.' + v.id, true);
        giveItems(v.x + 10, v.y + 8, v.gift);
        setTimeout(function () { toast(v.giftTxt + ' · ¡te contó todo!'); sfx('ui.ok'); }, 900);
      }
      if (tot >= TOTAL && isNew) setTimeout(function () { toast('¡DATOS DE LINCE ' + TOTAL + '/' + TOTAL + '! Ya eres linceño de corazón.'); }, 1800);
      reopen(v);
    });
  }
  function introDone(v) {
    var pq = PISTA[v.id]; if (pq) { try { if (ACH.objetivo && ACH.objetivo.diario) ACH.objetivo.diario(pq[0], pq[1], pq[2]); } catch (e) { /* nada */ } }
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
    var A = ACH.armas; if (!A || typeof A.update !== 'function' || A.update._lnv) return;
    var origU = A.update, origC = A.context;
    A.update = function (G, dt) {
      var In = ACH.input, self = this, args = arguments;
      try {
        if (G && G.state === 'playing' && G.player && G.player.hp > 0 && In && typeof In.pressed === 'function') {
          computeNear(G);
          if (near && !busy && !menu && !dlgOn() && In.pressed('KeyE')) { var v = near; interact(G, v); return mask(In, ['KeyE'], function () { return origU.apply(self, args); }); }
        } else near = null;
      } catch (e) { if (!wrapArmas.warned) { wrapArmas.warned = true; console.warn('[ACHORADO ln] vecinos E', e); } }
      return origU.apply(this, arguments);
    };
    for (var k in origU) if (Object.prototype.hasOwnProperty.call(origU, k) && k.charAt(0) === '_') A.update[k] = origU[k];
    A.update._lnv = true;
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
    fermin: { H: 25, skin: '#b8805e', hair: { s: 'corto', c: '#d8d8d8' }, top: '#8a7a5a', slv: 'long', bot: '#3a3a48', shoe: '#2a2228', hat: { k: 'gorro', c: '#5a4a3a' }, hunch: 1, acc: [{ k: 'palo', c: ['#4a3420', '#6a4a2a', '#8a6a4a', '#a88a6a'] }] },
    nelly: { H: 24, skin: '#a8704e', hair: { s: 'moño', c: '#2a2228' }, top: '#c83a8a', slv: 'short', deco: 'apron', apron: '#4a8ad8', bot: '#3a3a48', skirt: { c: '#3a3a48', len: 1.4 }, shoe: '#2a2228', mouth: 'smile' },
    donchalo: { H: 26, skin: '#9a6444', hair: { s: 'corto', c: '#2a2228' }, top: '#f3efe2', slv: 'short', deco: 'apron', apron: '#f3efe2', bot: '#2a2a3a', shoe: '#2a2228', hat: { k: 'gorro', c: '#c8402c' }, mouth: 'smile', acc: [{ k: 'cucharon' }] },
    pamela: { H: 25, skin: '#c08a68', hair: { s: 'largo', c: '#3a2a22' }, top: '#e8602a', slv: 'long', bot: '#2a2a3a', shoe: '#2a2228' },
    kenji: { H: 25, skin: '#d0a07a', hair: { s: 'corto', c: '#1c1a22' }, top: '#7a3aff', slv: 'short', bot: '#2a2a3a', shoe: '#f3f3f6', mouth: 'smile' },
    maruja: { H: 24, skin: '#a8704e', hair: { s: 'moño', c: '#8a8a8a' }, top: '#3e8a3a', slv: 'long', bot: '#5a4a3a', skirt: { c: '#5a4a3a', len: 1.6 }, shoe: '#2a2228', hat: { k: 'gorro', c: '#e8d8a8' }, hunch: 1 }
  };
  var C3ANIM = { fermin: 'idle', nelly: 'sell', donchalo: 'cook', pamela: 'idle', kenji: 'sell', maruja: 'idle' };
  function c3tag(v) {
    var habla = v === near && (busy || !!menu || dlgOn()), lk = C3V[v.id];
    return { key: 'ln:vecino:' + v.id, ent: v, look: lk, sprite: lk ? null : npcSpr(v, ACH.G || {}), anim: habla ? 'talk' : (locked(v) ? 'idle' : (C3ANIM[v.id] || 'idle')), lookR: 200 };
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
    g.globalAlpha = 0.82; g.fillStyle = '#131015'; g.fillRect(lx - tw / 2, ly - 8, tw, 14); g.globalAlpha = 1;
    g.fillStyle = '#f2f2f2'; g.fillText(label, lx, ly + 1); g.textAlign = 'start';
  }

  /* ---------------- Sistema ---------------- */
  M.register({
    name: 'vecinos',
    reset: function () { try { registerItems(); registerVendors(); wrapArmas(); wrapIsOpen(); closeMenu(true); busy = false; near = null; placeAll(); } catch (e) { console.warn('[ACHORADO ln] vecinos.reset', e); } },
    onRespawn: function () { closeMenu(true); busy = false; },
    update: function () { if (!placed) placeAll(); },
    drawables: drawables,
    drawTop: drawTop
  });
  try { registerItems(); registerVendors(); } catch (e) { /* se reintenta en reset */ }

  M.vecinos = {
    near: function () { return near && !busy ? near.id : null; },
    list: function () { return V.map(function (v) { return { id: v.id, name: v.name, x: Math.round(v.x), y: Math.round(v.y), datos: n0(v), de: v.datos.length, met: !!flag('met.' + v.id), shop: v.shop || null, locked: locked(v) }; }); },
    datos: function () { return { n: totalHeard(), total: TOTAL }; },
    talk: function (id) { var v = BYID[id], G = ACH.G; if (v && G) interact(G, v); return !!v; },
    state: function () { return { menu: menu ? { v: menu.v.id, sel: menu.sel, opts: menu.opts.map(function (o) { return o.k; }) } : null, busy: busy, near: near ? near.id : null, datos: M.vecinos.datos() }; },
    openShop: openShop, ITEMS: ITEMS, VDATA: VDATA
  };
  ACH.debug = ACH.debug || {};
  var DB = ACH.debug.ln = ACH.debug.gn = ACH.debug.gn || {};
  DB.vecinos = {
    list: function () { return M.vecinos.list(); },
    tp: function (id) { var v = BYID[id] || V[0]; if (ACH.debug.teleport) ACH.debug.teleport(v.x - 18, v.y + 4); return M.vecinos.state(); },
    talk: function (id) { return M.vecinos.talk(id || V[0].id); },
    choose: function (i) { choose(i | 0); return M.vecinos.state(); },
    shop: function (id) { return openShop(id || 'donchalo'); },
    state: function () { return M.vecinos.state(); }
  };
})();
