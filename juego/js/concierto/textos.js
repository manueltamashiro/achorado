/* ACHORADO — js/concierto/textos.js: lo que se dice en el Gran Concierto (HISTORIA.md, «El final»). [quien, texto, plano de cámara]
   quien: alexander | lucho | quispe | mama | titina | '' (narración, entre paréntesis) | la clave de un jefe */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {}, CN = ACH.cn = ACH.cn || {};
  var NOM = { alexander: 'ALEXANDER', lucho: 'DON LUCHO', quispe: 'DRA. QUISPE', mama: 'MAMÁ', titina: 'TITINA', chofer: 'EL CHOFER DE LA 52', presidenta: 'LA PRESIDENTA', chancaca: 'DOÑA CHANCACA', wantan: 'EL MAESTRO WANTÁN', jaranon: 'DON JARANÓN', caserita: 'DOÑA CASERITA', guardia: 'EL DR. GUARDIA', tinajon: 'EL COMPADRE TINAJÓN', general: 'EL GENERAL REDUCTO', caseritamayor: 'LA CASERITA MAYOR', invicto: 'EL INVICTO', ceo: 'MAXIMILIANO LUCRO' };
  // lo que dice cada uno al llegar (solo hablan dos)
  var LLEGA = {
    jaranon: 'Usted la primera, muchacho. Yo le hago la segunda.', presidenta: 'Se abre la sesión. Orden del día: dormir.', ceo: 'No sé qué hacer con las manos. Dígame dónde cargo los cables.', invicto: 'Yo manejo las luces. Tengo buenos dedos, dicen.',
    general: 'La escalera está despejada, soldado. Que suban.', chancaca: 'Traje un termo. Después de cantar da frío, criatura.', guardia: 'Si alguien se desmaya, que se desmaye echado. Yo los acomodo.', wantan: 'Para después hay sopa. Con sabor, esta vez.',
    chofer: 'Hice doce viajes, joven. Al fondo sí había sitio.', caserita: 'Vine, casero. Cerré temprano.', tinajon: 'Yo traje vasos. Vacíos, compadre. Para brindar.', caseritamayor: 'Te traje choclo, hijito. De los buenos, no de los que tiro.'
  };
  function intro(h) {
    var q = h.data().quispe, am = h.perdonados(), P = ['jaranon', 'presidenta', 'general', 'invicto', 'ceo', 'guardia', 'chofer', 'caserita', 'chancaca', 'wantan', 'tinajon', 'caseritamayor'].filter(function (k) { return h.data().perdon[k] === 1; }), o = [
      ['', '(La cruz del cerro. La misma de la primera noche.)', 'arriba'], ['alexander', 'Mira, Titina. Prendió. Prendió todo Lima.', 'ciudad'], ['titina', '…grrú.', 'espalda'],
      ['lucho', 'El motor aguanta una hora, causa. Yo lo cuido. Tú toca.', 'banda']];
    if (q === 1) o.push(['quispe', 'La medicina va en los cohetones. Cuando revienten les cae encima, como garúa. Les va a dar sueño. Cerrar los ojos… eso ya es cosa tuya.', 'banda']);
    else o.push(['lucho', 'La doctora mandó la medicina. Va en los cohetones: revientan y les cae encima, como garúa. Ella no vino. Dijo que tú sabías por qué.', 'banda'], ['alexander', '…Sí. Yo sé.', 'cara']);
    if (am >= 4) { o.push(['lucho', 'Y mira quiénes subieron. Los que se durmieron con tu canción se despertaron preguntando por ti.', 'banda']); P.slice(0, 2).forEach(function (k) { o.push([k, LLEGA[k], 'banda']); }); o.push(['alexander', 'Yo pensé que iba a tocar solo.', 'cara']); }
    else if (am >= 1) o.push(['lucho', 'Subió poquita gente, causa. Pero subió.', 'banda'], [P[0], LLEGA[P[0]], 'banda']);
    else o.push(['lucho', 'Pensé que iba a subir más gente, causa.', 'banda'], ['alexander', 'Yo también.', 'cara']);
    o.push(['', '(Abajo, en la escalera, empiezan a sonar los pies. Cientos de pies.)', 'ciudad'], ['alexander', 'Ya vienen.', 'cara']); return o;
  }
  function entre1() { return [['titina', '…gurú.', 'espalda'], ['alexander', 'Sí. Yo también la vi.', 'cara'], ['', '(Al borde de la luz, la Tapada. La estás mirando. Y se mueve igual: un paso. Hacia la música.)', 'tapada'], ['alexander', 'Señora. Hay sitio.', 'cara'], ['lucho', '¡Causa! ¡El motor está tosiendo! ¡Toca la fuerte, antes de que se vaya la luz!', 'banda']]; }
  function entre2(h) {
    var oi = h.voces(), o = [['lucho', '¡Ahí va la medicina!', 'ciudad'], ['', '(Garúa tibia sobre el cerro. Huele a eucalipto.)', 'publico'], ['lucho', 'Ya les dio sueño. Míralos. Se les doblan las piernas… y no cierran los ojos.', 'espalda'], ['alexander', 'Tienen miedo de no despertar.', 'cara'],
      ['', '(En primera fila hay una señora con uniforme de limpieza. Ha estado ahí desde la primera canción.)', 'mama'], ['alexander', '…Mamá.', 'cara'],
      ['alexander', 'Yo estuve parado aquí la primera noche. A diez pasos de ella. Y me quedé mirando la ciudad.', 'cara']];
    o.push(oi >= 6 ? ['alexander', 'Me dejaste tus mensajes, mamá. Ya los escuché. Todos los que pude.', 'mama'] : ['alexander', 'Me dejaste mensajes, mamá. No los escuché todos. Perdóname.', 'mama']);
    var f = h.data().firma; if (f) o.push(['alexander', f > 0 ? 'Me ofrecieron tu turno con un lapicero de oro, mamá. Firmé, y después lo taché. Tarde, pero lo taché.' : 'Me ofrecieron tu turno con un lapicero de oro, mamá. Lo rompí. Aquí están todos, contigo.', 'cara']);
    o.push(['mama', '…', 'mama'], ['alexander', 'Algo lento. Como tú querías.', 'cara']); return o;
  }
  var FIN = {
    completo: [['lucho', 'Causa. Escucha.', 'arriba'], ['', '(Nada. Ni un motor, ni un gruñido. Un gallo, lejos, que se equivocó de hora.)', 'ciudad'], ['lucho', 'Se durmió todo Lima.', 'publico'], ['', '(La Tapada se abre el manto. Debajo hay una señora cualquiera, con cara de haber esperado mucho. Te hace una venia.)', 'tapada'], ['', '(Ya no está.)', 'vacio'],
      ['mama', '…¿Alexander? ¿Qué hora es?', 'mama'], ['alexander', 'Temprano, mamá. Duerme un rato más.', 'cara'], ['mama', '¿Comiste?', 'mama'], ['alexander', 'Había arroz en la olla azul.', 'cara'], ['mama', 'Esa guitarra. Sabía que era la color miel.', 'mama'], ['mama', 'Toca, hijo. Yo te escucho.', 'mama']],
    bueno: [['lucho', 'Se durmieron, causa. Mira eso. Roncan.', 'publico'], ['', '(La Tapada se abre el manto. Te hace una venia. Ya no está.)', 'tapada'], ['alexander', '¿Y mi mamá?', 'cara'], ['lucho', 'Durmiendo. Yo me eché doce horas; ella debe un mes. Va a despertar cuando despierte.', 'mama'], ['alexander', 'Entonces me quedo aquí.', 'cara'], ['', '(Por primera vez en un mes no tienes que ir a ninguna parte. Te sientas a su lado. Se le oye la respiración.)', 'mama'], ['titina', '…grrú.', 'espalda']],
    solo: [['lucho', 'Se durmieron, causa. Los que vinieron.', 'publico'], ['alexander', 'Faltó gente.', 'cara'], ['lucho', 'Faltaron los que dejaste despiertos.', 'banda'], ['alexander', 'Ya sé.', 'cara'], ['', '(Tu mamá duerme. Abajo, en varios barrios, alguien sigue dando vueltas.)', 'mama'], ['', '(La Tapada no se abre el manto. Espera.)', 'tapada'], ['alexander', 'Titina. Apenas aclare, bajamos. Esta vez los escucho.', 'cara']]
  };
  // «Así quedaron»: [si, no]
  var EPI = {
    chofer: ['Maneja de día. Para en todos los paraderos, también cuando no hay nadie.', 'Sigue dando vueltas en la 52. Nadie ha podido subir a decirle que ya llegó.'],
    presidenta: ['Volvió a abrir el local. La primera acta dice: «Se durmió bien».', 'El local sigue sin techo. Ella sigue en sesión.'],
    chancaca: ['Vende picarones de cinco a nueve. A las nueve cierra, aunque haya cola.', 'Compró otra alcancía. La pone al lado de la paila, vacía, y la mira.'],
    wantan: ['Los domingos no abre. El cartel dice: «Cerrado por siesta».', 'La mesa cuatro nunca recibió su sopa.'],
    jaranon: ['Da clases de segunda voz, los jueves. Vas cada vez que puedes.', 'La peña cambió de dueño. Ya nadie sabe quién cantaba la primera.'],
    caserita: ['Todas las tardes cierra a las seis y espera a su hija en la puerta del mercado.', 'Su puesto sigue armado en la feria. La fruta también sigue ahí.'],
    guardia: ['Duerme ocho horas. Sus pacientes, también.', 'Sigue de turno. Nadie ha firmado el relevo.'],
    tinajon: ['Cuenta la historia del brindis sin copa. Cada vez dura más.', 'La mesa sigue puesta. Él sigue sirviendo.'],
    general: ['Colgó el uniforme. Enseña marinera en la cuadra.', 'Hace guardia frente a una casa vacía.'],
    caseritamayor: ['Fía choclos y los anota en un cuaderno. El cuaderno no lo lee nunca.', 'Cuenta las monedas todas las noches. Siempre le faltan las tuyas.'],
    invicto: ['Se duerme a las diez. Perdió tres partidas seguidas y no le importó.', 'La pantalla sigue prendida: ¿OTRA PARTIDA?'],
    ceo: ['Contó todo. La fórmula es pública. De noche, la torre está apagada.', 'Desde el cerro se ve una sola ventana prendida, en el piso treinta.'],
    quispe: ['Se quedó hasta la última canción. Durmió en una silla, con la bata puesta.', 'Mandó una carta. Todavía no la abres.']
  };
  var ZOILA = { completo: 'Renunció a la torre. Dice que la guitarra ya está pagada.', bueno: 'Despertó un martes. Lo primero que preguntó fue si habías comido.', solo: 'Duerme. Tú bajas todas las mañanas, con la guitarra, a buscar a los que faltan.' };
  var TITULO = { completo: 'TODO LIMA DUERME', bueno: 'LA PRIMERA NOCHE', solo: 'FALTA GENTE' };
  function epilogo(h, fin) {
    var d = h.data(), o = []; Object.keys(EPI).forEach(function (k) { var v = k === 'quispe' ? d.quispe : d.perdon[k]; if (v) o.push([NOM[k], EPI[k][v === 1 ? 0 : 1], v === 1, k]); });
    o.forEach(function (e) { if (d.paz && d.paz[e[3]] === 1 && !e[2]) e[1] = 'Le devolviste lo suyo. No es lo mismo que una canción, pero por fin se sentó.'; });
    if (d.enc && d.enc.yesenia === 'si') o.forEach(function (e) { if (e[3] === 'caserita') e[1] = e[2] ? 'Encontró a su hija. Ahora es ella la que dice: «una venta más, mamá, y nos vamos».' : 'Fue la primera a la que le cantaste al bajar del cerro, como prometiste. Yesenia le sostuvo la mano.'; });
    if (ACH.encargos && ACH.encargos.epilogo) ACH.encargos.epilogo(d.enc || {}).forEach(function (e) { o.push(e); });
    if (ACH.vidas) ACH.vidas.epilogo(d).forEach(function (e) { o.push(e); });
    var vd = Object.keys(d.vidas || {}).filter(function (k) { return d.vidas[k] === 2; }).length; if (vd >= 4) o.push(['LOS VECINOS', vd >= 14 ? 'Bajaron sillas a la vereda. Nadie contó el dato del distrito: contaron cómo estaban.' : 'A los que les preguntaste cómo estaban, ahora le preguntan al de al lado.', true, 'vecinos']);
    o.push(['ZOILA', ZOILA[fin], true, 'mama']); o.push(['TITINA', 'Grrú.', true, 'titina']); return o;
  }
  CN.textos = { NOM: NOM, intro: intro, entre1: entre1, entre2: entre2, FIN: FIN, EPI: EPI, epilogo: epilogo, TITULO: TITULO };
})();
