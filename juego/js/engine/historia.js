/* ACHORADO — js/engine/historia.js → ACH.historia (HISTORIA.md): el hilo que cruza los barrios.
   Por qué pasó todo (la lata de TRASNOCHE), las notas de voz de mamá, lo que decides con cada jefe caído y lo que eso cambia al final.
   - despedir(id, lineas): despedida.js y barranco/final.js pasan por aquí el diálogo del jefe; le mete lo que cuenta de la lata y la DECISIÓN
     (quedarte a tocarle una → RECUERDO y vuelve en el concierto · seguir de largo → plata y un CALLO). decidido(id, op) guarda.
   - radio: llamadas que no paran el juego (las notas de voz, los amigos, la propaganda): ACH.radio.call({quien, lineas}).
   - LLAMADAS[nivel]: qué suena en cada barrio y a los cuántos segundos de calma.
   - Datos en 'achorado.historia.v1' = {v, perdon: {jefe: 1 | -1}, quispe: 0 | 1 | -1, enc: {id: 'si' | 'no'}, rec: {id: fecha}, eq: [ids], callos, oidas: {id: 1}, fin}
   API: data() save() nuevaPartida() snap() merge(o) · perdon(id) · perdonados() duros() · final() · vals(t, n, out) */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {}, KEY = 'achorado.historia.v1', D = null;
  var JEFES = ['chofer', 'presidenta', 'chancaca', 'wantan', 'jaranon', 'caserita', 'guardia', 'tinajon', 'general', 'caseritamayor', 'invicto', 'ceo'];
  function fresh() { return { v: 1, perdon: {}, quispe: 0, enc: {}, rec: {}, eq: [], callos: 0, oidas: {}, jf: {}, firma: 0, mana: '', paz: {}, vidas: {}, fin: 0 }; }
  function limpia(o) { var d = fresh(), k; if (o && typeof o === 'object') for (k in d) if (o[k] !== undefined && typeof o[k] === typeof d[k] && Array.isArray(o[k]) === Array.isArray(d[k])) d[k] = o[k]; d.eq = d.eq.filter(function (id) { return d.rec[id]; }).slice(0, 4); return d; }
  function data() { if (D) return D; var o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { o = null; } return (D = limpia(o)); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data())); } catch (e) { /* queda en memoria */ } }
  function nuevaPartida() { var f = data().fin; D = fresh(); D.fin = f; save(); if (ACH.recuerdos) ACH.recuerdos.aplicar(); }   // haber visto el final no se pierde (4.º sitio para recuerdos)
  // viaja con el jugador entre páginas (viaje.js), por si no hay almacenamiento
  function snap() { return JSON.parse(JSON.stringify(data())); }
  function merge(o) { if (!o || typeof o !== 'object') return; var d = data(), n = function (q) { return Object.keys(q.perdon).length + Object.keys(q.oidas).length + Object.keys(q.rec).length + Object.keys(q.enc).length; }, q = limpia(o); if (n(q) > n(d)) { D = q; save(); } if (ACH.recuerdos) ACH.recuerdos.aplicar(); }
  function diario(id, t, x, q) { if (ACH.objetivo && ACH.objetivo.diario) ACH.objetivo.diario(id, t, x, q ? { quiet: true } : undefined); }

  /* =====================================================================================================
   *  LA LATA Y LA DECISIÓN. lata: [dónde, líneas] · op: [dónde, lo que ve Alexander, quedarse, seguir] · quita: líneas del final que sobran si sigues de largo
   * ===================================================================================================== */
  function A(c, t) { return { quien: 'alexander', cara: c, texto: t }; }
  var TI = function (c, t) { return { quien: 'titina', cara: c, texto: t }; };
  var DESP = {
    chofer: { rec: 'boleto', lata: [1, [['triste', 'Tres días manejando de corrido, joven. En el paradero regalaban unas latitas. TRASNOCHE, decían. «Rinde el doble, duerme después».'], ['triste', 'Y el «después»… ya no me dejó dormir más.'], A('serio', 'Titina, guárdame esa lata.')]],
      op: [99, '(Está cabeceando sobre un timón que ya no existe. Le quedan unos minutos.)', 'Quedarte a tocarle una', 'Bajarle la plata del pasaje y seguir'],
      si: [A('habla', 'Cierre los ojos, maestro. Esta vuelta la manejo yo.'), ['feliz', 'Al fondo… hay… sitio…']], no: [A('serio', 'Usted ya llegó. Yo todavía no.'), TI('molesta', '…grrú.')] },
    presidenta: { rec: 'acta', lata: [1, [['habla', 'Vino una camioneta negra, joven. Cajas y cajas de esas latitas para la asamblea. TRASNOCHE. Gratis.'], ['triste', 'En este cerro nadie regala nada. Debí desconfiar. Firmé el cargo y todo.'], A('serio', '¿Y quién firmó del otro lado, presi?'), ['habla', 'Un sello nomás. GRUPO LUCRO.']]],
      op: [-1, '(Quiere cerrar la sesión y no se acuerda cómo.)', 'Cantarle el himno del Comité', 'Llevarte la caja chica del Comité'],
      si: [A('habla', 'Se abre la sesión, se canta y se cierra. Que conste en actas, presi.'), ['feliz', 'Que… conste…']], no: [A('serio', 'Esto me hace más falta a mí que a la pollada.'), ['triste', 'Eso era para el techo del local, joven…']] },
    chancaca: { rec: 'miel', lata: [1, [['triste', 'Veinte horas parada friendo. Me tomé la latita por no perder la esquina. Al tercer día ya no sentía el aceite en las manos.'], A('triste', '¿Y por qué no se fue a dormir, doña?'), ['serio', '¿Y quién me cuidaba la carretilla?']]],
      op: [-1, '(Las manos le siguen batiendo una masa que ya no está.)', 'Batir con ella, despacito, en tres tiempos', 'Romper la alcancía de la carretilla'],
      si: [A('habla', 'Un vals, doña. La masa se bate a ese compás.'), ['feliz', 'Un, dos, tres… así me enseñó mi abuela, criatura.']], no: [A('serio', 'Disculpe, doña. La calle está cara.'), ['triste', 'Era para el colegio del chico…']] },
    wantan: { rec: 'wok', lata: [1, [['triste', 'En mi cocina no hay domingos, compadre. Me dejaron la caja de TRASNOCHE al lado del sillao. Rendía, sí. Cómo rendía.'], ['serio', 'Una noche probé mi sopa y no sabía a nada. Ahí supe que ya no estaba despierto. Ni dormido.']]],
      op: [99, '(Mira el wok apagado como se mira a un amigo.)', 'Tocarle mientras se enfría el wok', 'Llevarte la caja de propinas'],
      si: [A('habla', 'Se apaga el fuego, maestro. Buen servicio.'), ['feliz', 'Mesa cuatro… servida…']], no: [A('serio', 'Las propinas son del que sirve, ¿no? Hoy serví yo.'), ['triste', 'Eran de los mozos, compadre.']] },
    jaranon: { rec: 'cuerda', lata: [3, [['habla', 'Y fíjate bien en esa guitarra, muchacho. No los tumba. Los duerme.'], A('sorpresa', '¿Los… duerme?'), ['serio', 'Aquí casi nadie se murió. Aquí nadie pudo pegar un ojo. Y ese valsecito que traes en los dedos es de cuna: lo cantaba una señora del Callao, en esta misma peña.'], A('triste', '…Mi abuela.')]],
      op: [-1, '(La Voz de Oro se está quedando sin voz.)', 'Tocar con él la última, a dos voces', 'Pedirle el anillo de oro y salir'],
      si: [A('habla', 'Usted la primera, maestro. Yo le hago la segunda.'), ['feliz', 'Así se termina una jarana, muchacho: bajito.']], no: [A('serio', 'Una peña cerrada no necesita oro, maestro.'), ['triste', 'Toma, pues. Pero a ese precio no se canta.']] },
    caserita: { rec: 'yapa', lata: [1, [['triste', 'La latita me la trajo un chico de corbata. Primero gratis, casero. Después a sol. Después… ya no la podía soltar.'], ['triste', 'Mi hija me decía «mamá, ya vámonos». Y yo: «una venta más». Se fue sola a la clínica, a buscarme un doctor. No volvió.']]],
      op: [-1, '(Sigue ofreciendo fruta a una feria vacía.)', 'Comprarle la última fruta, cantando', 'Llevarte la venta del día'],
      si: [A('feliz', 'Deme un kilo de mandarina, casera. Y cierre nomás, que ya es tarde.'), ['feliz', 'Ay, casero… el último… y me voy…']], no: [A('serio', 'La yapa me la sirvo yo.'), ['triste', 'Así eran los de corbata, casero. Igualito.']] },
    guardia: { rec: 'tarjeta', quita: 1, lata: [1, [['serio', 'Míreme los ojos, joven. Esto no es rabia ni es virus. Es sueño.'], ['habla', 'Ese TRASNOCHE apaga el botón de dormir. A la semana el cuerpo anda solo, con hambre y sin dueño. No están muertos. Están despiertos.'], A('sorpresa', '¿Todos? ¿Desde hace semanas?'), ['triste', 'Una medicina puede prender el botón otra vez. Pero a un cuerpo tan asustado, alguien tiene que convencerlo de cerrar los ojos.']]],
      op: [-2, '(Mira su reloj. Se paró hace un mes.)', 'Hacerle el cambio de guardia', 'Vaciarle el maletín'],
      si: [A('habla', 'Firme aquí, doctor. El turno de la noche lo tomo yo.'), ['feliz', 'Paciente estable… jefe de guardia… saliente.']], no: [A('serio', 'Esto le sirve al que sigue de pie, doctor.'), ['triste', 'Eso mismo decíamos todos.']] },
    tinajon: { rec: 'conchito', quita: 1, lata: [1, [['habla', 'Yo la mezclaba con pisco, compadre. «El Trasnochado»: pa\' que la mesa no se pare nunca. La idea era buena…'], ['triste', 'A la tercera noche brindábamos y nadie hablaba. Puro vaso.']]],
      op: [-2, '(Levanta una copa vacía y espera.)', 'Hacer el último brindis, sin copa', 'Abrir la caja registradora'],
      si: [A('feliz', 'Por los que se quedaron en la mesa, compadre.'), ['feliz', 'Salud… y a dormir… la cuenta la pago yo…']], no: [A('serio', 'La casa invita, ¿no?'), ['triste', 'La casa, sí. El amigo, no sé, compadrito.']] },
    general: { rec: 'relevo', quita: 1, lata: [2, [['serio', 'En la última caja venía un papel que no era para mí. La receta del TRASNOCHE. Con firma y sello.'], A('serio', 'A ver, mi general. ¿De quién?'), ['habla', '«Doctora Inés Quispe». La misma que está haciendo la cura.'], A('sorpresa', 'No. Ella no.')]],
      op: [-2, '(Sigue en posición de firmes. Le tiemblan las rodillas.)', 'Tocarle el toque de silencio', 'Quedarte con sus medallas'],
      si: [A('habla', 'Batallón… a descansar.'), ['feliz', 'Rompan… filas.']], no: [A('serio', 'Estas valen más en el mercado que en su pecho.'), ['triste', 'Tiene razón, soldado. Nunca peleé en una guerra.']] },
    caseritamayor: { rec: 'mandil', lata: [1, [['triste', 'Los chibolos tomaban esa lata pa\' jugar toda la noche, hijito. Y yo, pa\' atenderlos a ellos. ¿Quién nos atendía a nosotros?']]],
      op: [99, '(Cuenta monedas que ya no tiene en la mano.)', 'Ayudarla a bajar la reja del puesto', 'Bajarle el monedero'],
      si: [A('feliz', 'Yo le bajo la reja, madrina. Ya vendió todo.'), ['feliz', '¿Todito? …Ay, qué bueno, hijito. Qué bueno.']], no: [A('picaro', 'Me debe los choclazos, madrina.'), ['triste', 'Ahí está, hijito. Cóbrate.']] },
    invicto: { rec: 'gg', lata: [1, [['serio', 'Ciento doce horas sin parar, causa. El auspiciador era TRASNOCHE. Si te dormías, perdías el cupo.'], ['triste', 'Gané. Ya no quedaba nadie a quien ganarle.']]],
      op: [99, '(En su pantalla apagada se lee: ¿OTRA PARTIDA? SÍ / NO.)', 'Marcar «NO» por él', 'Llevarte la bolsa del premio'],
      si: [A('habla', 'Se acabó la ficha, campeón. Guarda la partida.'), ['feliz', 'Guardando… no apague… la consola…']], no: [A('serio', 'El que gana, cobra. Tus reglas.'), ['triste', 'Sí… mis reglas.']] },
    ceo: { rec: 'reloj', lata: [1, [['serio', '¿Cree que yo dormía? Fui el primero en tomarlo. Un jefe da el ejemplo.'], ['habla', 'Ciento ochenta locales, cuatro mil turnos. La productividad subió once por ciento… antes de que empezaran a morder.'], A('serio', 'Mi mamá limpiaba esta torre.'), ['triste', 'Zoila. Del piso catorce al treinta, tres turnos. …Nunca le di las buenas noches.'], TI('habla', '…gurú.')]],
      op: [-2, '(Desde aquí arriba se ve toda Lima. Y se ve el cerro.)', 'Cantarle también a él', 'Dejarlo despierto'],
      si: [A('serio', 'No lo hago por usted. Lo hago para que en esta torre por fin duerma alguien.'), ['triste', '¿Y mañana… a qué hora… entro…?'], A('habla', 'Mañana no se trabaja.')], no: [A('serio', 'Usted se queda de turno.'), ['triste', 'Por favor. Joven. Por favor…']] }
  };
  function conv(id, o, L) {   // ['cara', 'texto'] = habla el jefe, con el mismo retrato y nombre que trae el diálogo del nivel
    if (!Array.isArray(o)) return o; var m = null; L.forEach(function (l) { if (!m && l && l.quien !== 'alexander' && l.quien !== 'titina') m = l; }); m = m || { quien: id };
    var r = { quien: m.quien, cara: o[0], texto: o[1], nombre: m.nombre }; if (m.quien === null && /^([^:]+): /.test(m.texto)) r.texto = /^([^:]+): /.exec(m.texto)[0] + o[1]; return r;
  }
  function despedir(id, L) {
    var S = DESP[id]; if (!S || !L || !L.length) return L; var c = function (o) { return conv(id, o, L); }, r = ACH.recuerdos && ACH.recuerdos.BY[S.rec], out = L.slice(), ya = data().perdon[id];
    var at = S.op[0] === 99 ? out.length : out.length + S.op[0], fin = out.slice(at), q = S.quita || 0;
    var eleg = { quien: 'alexander', cara: 'triste', texto: S.op[1], elige: [
      { id: 'si', t: S.op[2], sub: 'Se duerme tranquilo. Te deja un recuerdo: ' + (r ? r.name : ''), tono: 'si', lineas: S.si.map(c).concat(fin) },
      { id: 'no', t: S.op[3], sub: '+15 sencillo · CALLO: pegas 4 % más fuerte, para siempre', tono: 'no', lineas: S.no.map(c).concat(fin.slice(q)) }] };
    if (ya) eleg.texto = S.op[1];
    out = out.slice(0, at); var i = Math.min(S.lata[0], out.length); return out.slice(0, i).concat(S.lata[1].map(c), out.slice(i), [eleg]);
  }
  function decidido(id, op) {
    var d = data(), v = op === 'si' ? 1 : -1, antes = d.perdon[id], S = DESP[id]; if (!S) return; d.perdon[id] = v; delete d.paz[id]; save();
    if (!d.oidas['lata-' + id]) { d.oidas['lata-' + id] = 1; save(); }
    if (op === 'si') { if (ACH.recuerdos) ACH.recuerdos.dar(S.rec); aprende(id); }
    else if (!antes) { if (ACH.recuerdos) ACH.recuerdos.callo(1); var G = ACH.G, p = G && G.player, n = 15; try { n = ACH.inv && ACH.inv.add ? ACH.inv.add('sencillo', 15) : 0; if (n > 0 && p && ACH.inv.drop) ACH.inv.drop(p.x, p.y + 6, [{ id: 'sencillo', n: n }], false); } catch (e) { /* nada */ } if (ACH.hab) ACH.hab.addXP(60, true); luego(function () { toast('+15 sencillo · CALLO: pegas más fuerte'); }); }
    if (id === 'chofer' || id === 'presidenta') diario('cura-lata', 'La lata de TRASNOCHE', '«Rinde el doble, duerme después». La regalaban en los paraderos y en las asambleas. El sello de la caja dice GRUPO LUCRO.', true);
    if (id === 'jaranon') diario('cura-vals', 'No los tumba: los duerme', 'Don Jaranón dice que mi guitarra duerme a la gente, y que el valsecito de mi abuela es una canción de cuna.', true);
    if (id === 'guardia') diario('cura-sueno', 'No están muertos. Están despiertos', 'El Dr. Guardia: el TRASNOCHE apaga el botón de dormir. La medicina lo prende otra vez; después alguien tiene que convencer al cuerpo de cerrar los ojos.', true);
    if (id === 'general') diario('cura-firma', 'La firma', 'La receta del TRASNOCHE la firmó la doctora Inés Quispe. La misma que está haciendo la cura. Se lo voy a preguntar de frente.', true);
    if (id === 'ceo') { diario('cura-zoila', 'El fotocheck', 'En el ascensor de la torre estaba el fotocheck de mi mamá. Zoila, limpieza, tres turnos. En la foto está sonriendo.', true); if (ACH.recuerdos) ACH.recuerdos.dar('fotocheck'); }
  }
  // el que se durmió tranquilo también te enseñó su golpe (manas.js)
  function aprende(id) {
    var m = ACH.manas && ACH.manas.BY[id], d = data(); if (!m) return; if (!d.mana) { d.mana = id; save(); } diario('mana-' + id, m.name, m.desc, true);
    luego(function () { setTimeout(function () { toast(tr('Maña nueva') + ': ' + tr(m.name) + '. ' + (d.mana === id ? tr('Guardia + E para usarla') : tr('Póntela en Pausa ▸ MAÑAS'))); ACH.manas.R.k = null; }, 2600); });
  }
  /* ---- lo que dicen de ti: los puestos te cobran según a quién dejaste dormir (tienda.js) ---- */
  var RUMOR = {
    chofer: ['Dicen que el de la 52 al fin se bajó a dormir. Que alguien le cantó.', 'Al de la 52 lo desplumaron y lo dejaron dando vueltas. Qué gente, ¿no?'],
    presidenta: ['La Presidenta está durmiendo en su silla, con el libro abierto. Nadie la quiere despertar.', 'A la Presidenta le robaron la caja del comité. Con ella ahí, mirando.'],
    chancaca: ['En el Kennedy huele a picarones y a siesta. Chancaca ronca, caserito.', 'Chancaca sigue batiendo una paila vacía. Le vaciaron la gaveta.'],
    wantan: ['Las doce cocinas están apagadas. Wantán duerme. Ya era hora.', 'Wantán no encuentra la caja de propinas. Dicen que fue un chico con guitarra.'],
    jaranon: ['Se acabó la jarana en Barranco, y nadie lloró. Dicen que fue bonito.', 'Jaranón sigue cantando solo. Le quitaron hasta el anillo.'],
    caserita: ['En la feria hay un puesto con la manta puesta. Caserita duerme debajo.', 'La Caserita busca su monedero en la feria. Todas las noches.'],
    guardia: ['El doctor colgó la bata. Veintidós días, oiga. Ya le tocaba.', 'El doctor sigue llamando a «siguiente». Y no hay nadie.'],
    tinajon: ['En la Queirolo apagaron la luz. El compadre se durmió en la mesa, con su gente.', 'El compadre Tinajón sigue sirviendo. Le vaciaron la caja, y él igual invita.'],
    general: ['Dicen que al General le tocaron silencio, y que se cuadró antes de dormirse.', 'Las medallas del General están en la cachina. Él, todavía en la puerta.'],
    caseritamayor: ['La madrina bajó su reja. Con ayuda, dicen. De un joven de buena familia.', 'A la madrina del mercado le bajaron el monedero. ¡A la madrina!'],
    invicto: ['El Invicto guardó la partida. Perdió, y sonreía.', 'El Invicto sigue jugando contra nadie. Le quitaron el premio.'],
    ceo: ['En la torre apagaron las luces. Todas. Yo nunca la había visto apagada.', 'En la torre queda una luz prendida, arriba. Alguien camina.']
  };
  function fama() {
    var d = data(), si = cuenta(1), no = cuenta(-1), u = null; JEFES.forEach(function (j) { if (d.perdon[j]) u = j; if (d.perdon[j] === -1 && d.paz[j] === 1) no--; });
    return { k: si - no >= 3 ? 'bien' : no - si >= 3 ? 'mal' : '', rumor: !u ? '' : d.paz[u] === 1 && d.perdon[u] === -1 ? 'Dicen que devolviste una plata que no era tuya. Aquí esas cosas se saben.' : RUMOR[u][d.perdon[u] === 1 ? 0 : 1] };
  }
  function precio(n) { var k = fama().k; return k === 'bien' && n >= 3 ? n - Math.max(1, Math.round(n * 0.15)) : k === 'mal' ? n + Math.max(1, Math.round(n * 0.2)) : n; }
  function toast(t) { try { ACH.hud.toast(t); } catch (e) { /* nada */ } }
  function luego(f) { var n = 0, h = setInterval(function () { var G = ACH.G; if ((G && (G.state === 'playing' || G.state === 'won') && !(ACH.dialogo && ACH.dialogo.active())) || ++n > 120) { clearInterval(h); f(); } }, 250); }
  function cuenta(v) { var d = data(), n = 0; JEFES.forEach(function (j) { if (d.perdon[j] === v) n++; }); return n; }
  function encargos() { var d = data(), n = 0, k; for (k in d.enc) if (d.enc[k] === 'si') n++; return n; }

  /* ---- la doctora: la pregunta se le hace en Lince, con la máquina en la mano ---- */
  var Q = function (c, t) { return { quien: 'quispe', nombre: 'DRA. QUISPE (RADIO)', cara: c, texto: t }; };
  function quispe(L) {   // lince/arcade.js: antes de subir a la combi
    var out = L.slice(), d = data(), ult = out.splice(3);   // después de «allá la conecto»
    return out.concat([A('serio', 'Doctora, una cosa. Encontramos la receta del TRASNOCHE. Con su firma.'), Q('triste', '…Kshhh… Sí. Es mi firma.'), Q('serio', 'La hice para choferes de ambulancia. Para que nadie se durmiera manejando. El Grupo Lucro la compró, le subió la dosis diez veces y la metió en una lata. Yo cobré el cheque.'), Q('triste', 'Desde entonces no salgo de este laboratorio. No para esconderme. Para terminarla.'),
      { quien: 'alexander', cara: 'serio', texto: '(La radio se queda en silencio. Ella también espera.)', elige: [
        { id: 'perdona', t: 'Usted no apagó a nadie. Ayúdeme a dormirlos', sub: 'Ella vendrá al concierto', tono: 'si', lineas: [A('habla', 'Entonces termínela, doctora. Y después viene, y escucha. Le va a hacer falta a usted también.'), Q('feliz', '…Gracias. Traigan esa máquina.')].concat(ult) },
        { id: 'resiente', t: 'Termínela. Pero no me pida que la perdone', sub: 'Ella mandará la cura, pero no vendrá', tono: 'no', lineas: [A('molesta', 'Mi mamá se tomó esa lata, doctora. Termínela. Lo otro no me toca a mí.'), Q('triste', 'No. No te toca. Traigan la máquina.')].concat(ult) }] }]);
  }
  function quispeDice(op) { data().quispe = op === 'perdona' ? 1 : -1; save(); diario('cura-quispe', 'La doctora contestó', op === 'perdona' ? 'La hizo para que los choferes de ambulancia no se durmieran. Le dije que la termine y que venga a escuchar.' : 'La hizo para que los choferes de ambulancia no se durmieran, y cobró el cheque. Que termine la cura. Lo demás no me toca a mí.', true); }

  /* =====================================================================================================
   *  LA RADIO: llamadas que no paran el juego
   * ===================================================================================================== */
  var R = { q: [], cur: null, t: 0, i: 0, n: 0, el: null, nivel: null, calma: 0, sig: 0 };
  var QUIEN = { mama: ['MAMÁ', 'nota de voz', '#ffb0c0'], lucho: ['DON LUCHO', 'radio', '#e0b040'], quispe: ['DRA. QUISPE', 'radio', '#8ad0d8'], anuncio: ['TRASNOCHE', 'propaganda', '#1fe07a'], vecino: ['UN VECINO', 'radio', '#c9bfa6'] };
  function tr(s) { return ACH.t ? ACH.t(s) : s; }
  function dom() { if (R.el) return R.el; var d = document.createElement('div'); d.className = 'rdo'; d.setAttribute('role', 'status'); d.innerHTML = '<i class="rdo-w"><u></u><u></u><u></u><u></u><u></u></i><div><b></b><small></small><p translate="no"></p></div>'; (document.getElementById('stage') || document.body).appendChild(d); R.el = d; return d; }
  function call(c) { if (!c || !c.lineas || !c.lineas.length) return false; R.q.push(c); return true; }
  function linea() {
    var c = R.cur, d = dom(), x = tr(c.lineas[R.i]); R.txt = x; R.n = 0; R.hold = 1.6 + x.length * 0.042; d.querySelector('p').textContent = x;
  }
  function pasoRadio(dt) {
    var G = ACH.G, libre = G && G.state === 'playing' && !(ACH.dialogo && ACH.dialogo.active());
    if (!R.cur) { if (!R.q.length || !libre) return; R.cur = R.q.shift(); R.i = 0; var w = QUIEN[R.cur.quien] || QUIEN.vecino, d = dom(); d.style.setProperty('--rd', w[2]); d.querySelector('b').textContent = R.cur.nombre || w[0]; d.querySelector('small').textContent = R.cur.tipo || w[1]; linea(); d.classList.add('on'); try { ACH.audio.emit('radio.static', { dur: 0.35 }); } catch (e) { /* nada */ } return; }
    dom().classList.toggle('mudo', !libre); if (!libre) return;
    R.hold -= dt; R.bl = (R.bl || 0) - dt; if (R.bl <= 0 && R.hold > 1.3) { R.bl = 0.12 + Math.random() * 0.08; try { ACH.audio.emit('dlg.blip', { quien: R.cur.quien === 'mama' ? 'mama' : 'radio', cara: 'triste' }); } catch (e) { /* nada */ } }
    if (R.hold > 0) return; R.i++; if (R.i < R.cur.lineas.length) { linea(); return; }
    var c = R.cur; R.cur = null; dom().classList.remove('on'); if (c.id) { data().oidas[c.id] = 1; save(); } if (c.fin) { try { c.fin(); } catch (e) { /* nada */ } }
  }
  // [segundos de calma, quién, líneas, condición?]. Las de mamá quedan en el diario: eran catorce, sin escuchar
  var M = 'mama', LLAMADAS = {
    gambetta: [[25, M, ['Hijo, soy tu mamá. Ya sé que cuando ensayas no contestas.', 'Te dejé arroz en la olla azul. Tápalo bien, que le entra hormiga.']]],
    cerro: [[20, M, ['Alexander, hoy me dieron doble turno. Son treinta pisos, pero el baño del gerente casi ni se ensucia.', 'Dicen que él tampoco duerme. Ya. Un beso, pues.']]],
    miraflores: [[20, M, ['Hijo, ¿te acuerdas de la guitarra de la vitrina? La color miel.', 'No te voy a decir nada. Solo pregunto: ¿color miel, o la negra?']], [150, 'anuncio', ['¿Sueño? ¡Eso es de pobres! Con TRASNOCHE rindes el doble… ¡y duermes después!', 'TRASNOCHE. Una bebida de Grupo Lucro. Lima no para.']]],
    costaverde: [[20, M, ['Me quedé dormida parada, agarrada del fierro de la combi.', 'La señora de al lado me sostuvo la cabeza hasta Barranco. Hay gente buena, hijo.']]],
    barranco: [[20, M, ['Hoy pusieron a Jaranón en la radio del ascensor. Me acordé de tu abuela, cantándonos el vals para dormir.', 'Tú te dormías en la segunda vuelta. Yo me hacía la dormida, para que siguiera.']]],
    jesusmaria: [[20, M, ['Nos regalaron unas latitas en el trabajo. Hice los tres turnos y ni un bostezo, hijo.', 'Con esto este mes la termino de pagar. Ay. Ya se me escapó.']]],
    sanfelipe: [[20, M, ['Son las cuatro de la mañana y no me da sueño. Qué raro, ¿no? Si siempre fue al revés.']]],
    pueblolibre: [[20, M, ['Sigo sin dormir. Lavé toda la ropa. La volví a lavar.', 'Si llegas tarde no me despiertes. Ja. Qué cosas digo.']], [160, 'anuncio', ['¿Cerrado por sueño? ¡Jamás! TRASNOCHE para tu negocio: la primera caja, gratis.']]],
    loreto: [[20, M, ['Terminé de pagarla. Está encima de tu cama, con un moño.', 'Toca algo lento, ¿ya? Yo te escucho desde la cocina.']]],
    lince: [[20, M, ['En el piso catorce hay una doctora que llora en el baño. Le di papel.', 'Me dijo: «yo la hice para que nadie se durmiera manejando». No le entendí. Le dije que se fuera a su casa.']]],
    galeon: [[20, M, ['Nos mandaron a todos a la casa. No hay carro, así que subo el cerro a pie.', 'Se ve Lima entera prendida, hijo. Nadie duerme.']]],
    sanisidro: [[20, M, ['Estoy arriba, por la cruz. Me senté un ratito. Me duelen los pies, pero no me da sueño.', 'Si escuchas esto… tócame el de tu abuela.']]]
  };
  function hereId() { try { return ACH.game && ACH.game.hereId ? ACH.game.hereId() : (ACH.nivel && ACH.nivel.id) || (ACH.world && ACH.world.id) || 'gambetta'; } catch (e) { return null; } }
  function pelea(G) { var p = G.player, i, z; if (!p || p.hp <= 0 || p.hurtT > 0) return true; for (i = 0; i < G.zombies.length; i++) { z = G.zombies[i]; if ((z.state === 'perseguir' || z.state === 'atacar') && Math.hypot(z.x - p.x, z.y - p.y) < 170) return true; } return !!(ACH.hab && ACH.hab.busy && ACH.hab.busy()) || !!(ACH.jefeUI && ACH.jefeUI.on && ACH.jefeUI.on()); }
  var lastT = 0;
  function tick() {
    var n = Date.now(), dt = Math.min(0.5, (n - lastT) / 1000); lastT = n; var G = ACH.G; if (!G || !G.zombies) return; pasoRadio(dt); if (G.state !== 'playing') return;
    if (ACH.tocada && ACH.tocada.on && ACH.tocada.on()) return; var id = hereId(); if (id !== R.nivel) { R.nivel = id; R.calma = 0; R.sig = 0; }
    var L = (LLAMADAS[id] || []).concat(R.extra[id] || []); if (R.sig >= L.length || R.cur || (ACH.dialogo && ACH.dialogo.active()) || pelea(G)) return; R.calma += dt;
    var c = L[R.sig]; if (R.calma < c[0]) return; var cid = 'rd-' + id + R.sig; R.sig++; if (data().oidas[cid] || (c[3] && !c[3]())) return;
    call({ id: cid, quien: c[1], lineas: c[2], nombre: c[4], tipo: c[5], fin: c[1] === M ? function () { diario('voz-' + id, 'Nota de voz de mamá', c[2].map(tr).join(' '), true); vals(Object.keys(data().oidas).filter(function (k) { return /^rd-[a-z]+0$/.test(k); }).length); } : c[6] || null });
  }
  R.extra = {};
  // el vals de la abuela, en cajita: cada nota de voz toca una frase más
  var VALS = [[76, 2], [75, .5], [76, .5], [72, 1], [69, 2], [71, 2], [70, .5], [71, .5], [68, 3], [74, 2], [73, .5], [74, .5], [71, 1], [68, 1], [64, 1], [72, 2], [71, 1], [69, 3]];
  function vals(n) {
    var a = ACH.audio, c = a && a.ctx, out = a && a.bus && a.bus.sfx; if (!c || !out) return; var t = c.currentTime + 0.3, N = Math.min(VALS.length, 4 + Math.max(0, n - 1) * 2), i;
    for (i = 0; i < N; i++) { var f = 440 * Math.pow(2, (VALS[i][0] - 69) / 12); [[1, 0.07, 1.6], [2.005, 0.022, 0.7], [5.4, 0.012, 0.2]].forEach(function (p) { var o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * p[0]; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(p[1], t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + p[2]); o.connect(g); g.connect(out); o.start(t); o.stop(t + p[2] + 0.05); }); t += VALS[i][1] * 0.62; }
  }
  setInterval(tick, 120);

  /* ---- el final que te toca (concierto.html) ---- */
  // completo: la mayoría duerme por ti y la doctora viene · bueno: te quedaste con varios · solo: seguiste de largo casi siempre
  function final() { var z = data().paz, paz = JEFES.filter(function (j) { return z[j] === 1 && data().perdon[j] === -1; }).length, p = cuenta(1) + Math.min(paz, 3), n = cuenta(-1) - paz, e = encargos(), q = data().quispe;   /* la deuda pagada cuenta, hasta tres: no reemplaza haberte quedado (huella.js) */ if (p >= 9 && e >= 5 && q === 1) return 'completo'; if (p < 4 && n >= 6) return 'solo'; return 'bueno'; }
  ACH.radio = { call: call, on: function () { return !!R.cur; }, extra: function (nivel, c) { (R.extra[nivel] = R.extra[nivel] || []).push(c); }, calma: function (s) { R.calma = s; }, state: function () { return { q: R.q.length, cur: R.cur, calma: R.calma, sig: R.sig }; } };
  ACH.historia = { fama: fama, precio: precio, KEY: KEY, JEFES: JEFES, DESP: DESP, LLAMADAS: LLAMADAS, data: data, save: save, nuevaPartida: nuevaPartida, snap: snap, merge: merge, despedir: despedir, decidido: decidido, quispe: quispe, quispeDice: quispeDice,
    perdon: function (id) { return data().perdon[id] || 0; }, perdonados: function () { return cuenta(1); }, duros: function () { return cuenta(-1); }, encargos: encargos, voces: function () { return Object.keys(data().oidas).filter(function (k) { return /^rd-[a-z]+0$/.test(k); }).length; }, final: final, vals: vals };
})();
