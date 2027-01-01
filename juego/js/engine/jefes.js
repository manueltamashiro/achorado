/* ACHORADO — js/engine/jefes.js: lo que comparten todos los jefes (HISTORIA.md «Jefes») y la regla propia de cada uno de los que usan la
   plantilla (jesusmaria/jefe.js, pueblolibre/jefe.js, sanisidro/jefe.js).
     Presentación   una tarjeta con el nombre y quién era antes de quedarse despierto
     Memoria        el jefe se acuerda de las veces que te tumbó y te lo dice; desde la segunda, Alexander apunta una pista
     ¡PARADA!       parar el golpe de un jefe lo deja abierto (esgrima.js llama a parada())
     ¡DEVUELTA!     la fruta, las jeringas, las ollas y las pelotas de golf se devuelven a guitarrazos
     Caserita       cada fruta devuelta le baja el precio; a la tercera hay trato y se queda abierta
     Dr. Guardia    llama a un paciente: si llega a su lado, lo cura; si no llega, el doctor se queda sin turno. Dos jeringas devueltas lo duermen de pie
     Tinajón        sus barricas se rompen y dejan charcos: si embiste por encima de uno, se resbala
     General        embiste sin mirar: si su propia fila está en medio, se la lleva de encuentro
     Lucro          a media pelea ofrece un contrato, y después llama a su helicóptero
   API: ACH.jefes (= ACH.jefeUI) = { on(todo), swing, vuela, devuelta, parada, vida, paciente, fuego, resbalon, oferta, rotor, tick } */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {};
  function tr(s) { return ACH.t ? ACH.t(s) : s; }
  function sfx(n, d) { try { ACH.audio.emit(n, d || {}); } catch (e) { /* nada */ } }
  function shake(a, t) { try { ACH.fx.shake(a, t); } catch (e) { /* nada */ } }
  function text(x, y, s, c) { try { ACH.fx.text(x, y, tr(s), c || '#ffe500'); } catch (e) { /* nada */ } }
  function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
  function wrap(a) { while (a > Math.PI) a -= 6.28318; while (a < -Math.PI) a += 6.28318; return a; }
  function hist() { return ACH.historia ? ACH.historia.data() : null; }
  function dif() { try { return ACH.dif.get(); } catch (e) { return 'achorado'; } }
  function vida(n) { return Math.round(n * ({ papaya: 0.8, tranqui: 0.9, bravazo: 1.15 }[dif()] || 1)); }

  /* ---- ¿con quién estoy peleando? todo = también mientras entra o cae ---- */
  function plantilla() { var L = ACH.jm || ACH.pl || ACH.si, J = L && L.jefe; return J && J.id && J.hpMax ? J : null; }
  function on(todo) {
    var ok = function (s) { return s === 'pelea' || (todo && (s === 'entrada' || s === 'muriendo' || s === 'retirada')); }, q;
    try {
      q = plantilla(); if (q && ok(q.state)) return q.id;
      q = ACH.ln && ACH.ln.jefe; if (q && ok(q.state)) return q.cur;
      q = ACH.gn && ACH.gn.jefe; if (q && q.bosses && ok(q.state)) return 'piratas';
      q = ACH.mira && ACH.mira.jefa; if (q && ok(q.state)) return 'chancaca';
      q = ACH.br && ACH.br.jaranon; if (q && ok(q.state)) return 'jaranon';
      q = ACH.cv && ACH.cv.chef; if (q && !q.jaranon && ok(q.state)) return 'wantan';
      q = ACH.presidenta && ACH.presidenta.state && ACH.presidenta.state(); if (q && !q.dead && q.st === 'pelea') return 'presidenta';
      q = ACH.gambetta && ACH.gambetta.info && ACH.gambetta.info(); if (q && q.choferOn && !q.choferDone && q.chofer && q.chofer.cs !== 'entra') return 'chofer';
    } catch (e) { /* un jefe a medio cargar */ }
    return null;
  }

  /* ---- quién era · qué te dice cuando vuelves (1.ª, 2.ª, 3.ª vez o más) · la pista ---- */
  var F = {
    chofer: ['EL CHOFER', 'RUTA 52 · TREINTA AÑOS SIN FALTAR UN DÍA', '#ffb020', ['¿Otra vez en el paradero? ¡Sube, sube!', 'Ya te conozco, pasajero. Tú nunca bajas.', 'Te guardé tu sitio. Al fondo.'], 'Embiste en línea recta. Párate delante de algo duro y salta a un lado.'],
    presidenta: ['LA PRESIDENTA DEL COMITÉ', 'LE DABA DE COMER A TODO EL CERRO', '#ff7ab0', ['Vecino, usted quedó en el acta. Falta.', 'Segunda citación, vecino.', 'Usted debe más cuotas que nadie, vecino.'], 'Cuando levanta el megáfono, sal del cono. Después se queda sin aire.'],
    chancaca: ['DOÑA CHANCACA', 'PICARONERA DEL KENNEDY · NUNCA CERRABA', '#ffb050', ['¿Otra docena, caserito?', '¡Ay, qué hambriento! ¡Volvió!', 'A ti ya te fío, de tanto que vienes.'], 'Mírale las manos: el cucharón avisa antes de caer.'],
    wantan: ['EL MAESTRO WANTÁN', 'DOCE CHIFAS, UNA SOLA COCINA', '#ff6a4a', ['¿Recalentado? Aquí no se recalienta.', 'El cliente regresa. La comida, mala no era.', 'Ya sé lo que vas a pedir: otra paliza.'], 'Después del fuego se agacha a respirar. Ahí.'],
    jaranon: ['DON JARANÓN', 'TRES DÍAS DE JARANA, Y NADIE SE FUE', '#e0b84a', ['¡Volvió el de la guitarra! ¡Afina, pues!', '¡Otra, otra! ¡Que no se acabe!', 'Ya te sabes la letra, hijo. Ahora siéntela.'], 'Contéstale al compás. Lo que toca él, tócalo tú.'],
    caserita: ['DOÑA CASERITA', 'TREINTA AÑOS EN LA FERIA · NUNCA CERRÓ TEMPRANO', '#ff6a5a', ['¿Regresaste por tu vuelto, casero?', 'A los que vuelven les subo el precio.', 'Casero fijo ya eres. ¡Te pongo silla!'], 'La fruta se devuelve a guitarrazos. Y cada vez que se la devuelves, baja el precio.'],
    guardia: ['EL DR. GUARDIA', 'JEFE DE GUARDIA · VEINTIDÓS DÍAS SIN RELEVO', '#7ac0e8', ['¿Recaída? Le dije reposo.', 'Su historia clínica ya tiene tres tomos.', 'Ya ni le pido el DNI, joven. Pase.'], 'Si su paciente llega a la consulta, él se cura. Que pierda su cita.'],
    tinajon: ['EL COMPADRE TINAJÓN', 'CERRABA CON LA ÚLTIMA RONDA. NO HUBO ÚLTIMA', '#e07a5a', ['¡Compadre! ¡Te dejé tu vaso servido!', '¡Ya eres de la casa! ¡Otra ronda!', 'Contigo ya no brindo, compadre: contigo me caigo.'], 'Rómpele las barricas a golpes. Si embiste sobre lo mojado, se va al piso.'],
    general: ['EL GENERAL REDUCTO', 'LE DIERON UNA ORDEN Y NADIE LO RELEVÓ', '#b0c080', ['Soldado, usted desertó. Regrese a la fila.', 'Segundo ataque en el mismo flanco. Previsible.', 'Persistente. Lo habría ascendido.'], 'Ponte detrás de su fila. Cuando embiste, no ve a nadie.'],
    caseritamayor: ['LA CASERITA MAYOR', 'MADRINA DE TODO EL MERCADO', '#ffb0c8', ['¿Con hambre otra vez, hijito?', 'Te guardé tu platito, hijito. Está caliente.', 'Hijito, ya almuerzas aquí todos los días.'], 'Si falla el balanzazo, se atora. Ahí pégale.'],
    piratas: ['PANZAEBURRO Y GARÚA', 'UN CAPITÁN, UNA CONTRAMAESTRE, NINGÚN PUERTO', '#8ad0ff', ['¡El polizón volvió a nado!', '¡A este ya le falta la pata de palo!', '¡Este vive en el barco más que nosotros!'], 'El cañón del alcázar también te obedece a ti.'],
    ceo: ['MAXIMILIANO LUCRO', 'FUE EL PRIMERO EN TOMARLO', '#e8c24a', ['Su segunda entrevista. No mejora su perfil.', 'Le descuento cada vez que se muere, joven.', 'A estas alturas debería ponerlo en planilla.'], 'Sus pelotas de golf también vuelan para el otro lado.']
  };
  // los que ya se presentan solos (el cartel de pelea del Invicto) solo guardan la cuenta
  var SOLO_CUENTA = { invicto: 1 };

  var U = { cur: null, el: null, t: 0, muerto: false, v: null };
  function veces(id) { var d = hist(); return (d && d.jf && d.jf[id]) || 0; }
  function carta(id) {
    var f = F[id], s = document.getElementById('stage'); if (!f || !s) return; if (U.el) U.el.remove();
    var n = veces(id), d = document.createElement('div'); d.className = 'jf-carta'; d.style.setProperty('--jf', f[2]); d.setAttribute('role', 'status');
    var h = '<small></small><b></b><i></i>', q = ''; if (n) q += '<q></q>'; if (n > 1) q += '<p></p>'; d.innerHTML = h + q;
    d.children[0].textContent = tr(f[1]); d.children[1].textContent = tr(f[0]);
    if (n) d.querySelector('q').textContent = tr(f[3][Math.min(n, 3) - 1]); if (n > 1) d.querySelector('p').textContent = tr(f[4]);
    s.appendChild(d); U.el = d; U.n = n; d.style.animationDuration = (n ? 5.2 : 3.6) + 's'; setTimeout(function () { if (U.el === d) U.el = null; d.remove(); }, (n ? 5.2 : 3.6) * 1000);
  }
  function tick() {
    var G = ACH.G, id = G && G.player ? on() : null, p = G && G.player;
    if (id && p.hp <= 0 && !U.muerto) { U.muerto = true; var d = hist(); if (d) { d.jf[id] = Math.min(99, (d.jf[id] || 0) + 1); ACH.historia.save(); } }
    if (p && p.hp > 0) U.muerto = false;
    if (id !== U.cur) { U.cur = id; if (id && p.hp > 0 && !SOLO_CUENTA[id]) carta(id); if (!id && U.v) viento(false); }
  }
  setInterval(function () { try { tick(); } catch (e) { /* nada */ } }, 160);

  /* ---- ¡DEVUELTA! ---- */
  function manda(s, J, p) { var a = Math.atan2(J.y - 22 - s.y, J.x - s.x), v = 250; s.dev = true; s.t = 0; s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; if (p) { s.x += Math.cos(a) * 8; s.y += Math.sin(a) * 8; } }
  // el golpe dura un momento: lo que entra en el arco durante ese rato también vuelve
  function swing(G, J, sw, shots, pesada) {
    var n = 0, p = G.player, R = (sw.range || 24) + 12, full = (sw.arc || 0) >= 6;
    for (var i = shots.length - 1; i >= 0; i--) {
      var s = shots[i]; if (s.dev || s.hecho) continue; var d = dist(p.x, p.y - 8, s.x, s.y); if (d > R) continue;
      if (!full && d > 12 && Math.abs(wrap(Math.atan2(s.y - (p.y - 8), s.x - p.x) - (sw.ang || 0))) > (sw.arc || 1.57) / 2 + 0.35) continue;
      n++; if (pesada) { s.hecho = true; pesada(s); continue; }
      manda(s, J, p); text(s.x, s.y - 12, '¡DEVUELTA!', '#3ad6ff'); sfx('shield.clang', { x: s.x, y: s.y }); G.hitstop = Math.max(G.hitstop || 0, 0.045);
    }
    return n;
  }
  function golpe(G, J, sw, shots, pesada) { J.sw = { range: sw.range, arc: sw.arc, ang: sw.ang }; J.swT = 0.14; return swing(G, J, J.sw, shots, pesada); }
  function sigue(G, J, dt, shots, pesada) {
    if (U.v && !(J.atk && J.atk.k === 'rotor')) viento(false);
    if (J.swT > 0) { J.swT -= dt; swing(G, J, J.sw, shots, pesada); } }
  function abre(J, t, s, quien) { if (J.atk && J.atk.k === 'salto' && J.alto > 0) { J.x = J.atk.x1; J.y = J.atk.y1; } J.atk = null; J.dizzyT = Math.max(J.dizzyT || 0, t); if (s && quien) quien(s); sfx('jm.choque', { x: J.x, y: J.y }); shake(3, 0.2); try { if (ACH.compas) ACH.compas.slowmo(0.25, 0.4); } catch (e) { /* nada */ } }
  // lo devuelto le llegó. pega(d) = damage del nivel, di(s) = su globo
  var PRECIO = ['¡Ya, a ocho!', '¡Cinco, y me arruinas!', '¡Uno! ¡Llévatelo, llévatelo!'];
  function devuelta(G, J, pega, di) {
    J.dev = (J.dev || 0) + 1;
    if (J.id === 'caserita') {
      var n = (J.dev - 1) % 3; text(J.x, J.y - 84, ['S/ 8', 'S/ 5', 'S/ 1'][n], '#ffe500'); pega(G, 1.2); if (J.dead) return;
      if (n === 2) { abre(J, 3.6); text(J.x, J.y - 96, '¡TRATO HECHO!', '#1fe07a'); } di(PRECIO[n]);
    } else if (J.id === 'guardia') { pega(G, 1); if (J.dead) return; if (J.dev % 2 === 0) { abre(J, 3.2, 'Zzz… ¿siguiente…? zzz…', di); text(J.x, J.y - 90, '¡SE DURMIÓ DE PIE!', '#8ac8e8'); } else di('¡Esa era para usted!'); }
    else if (J.id === 'general') { pega(G, 1); if (J.dead) return; if (!(J.ciego > 0)) { J.ciego = 9; text(J.x, J.y - 90, '¡OLLA EN LA CABEZA!', '#8ac8e8'); di('¿Quién apagó la luz? ¡Informe!'); } }
    else if (J.id === 'ceo') { text(J.x, J.y - 88, '¡BIRDIE!', '#1fe07a'); pega(G, 2); }
    else pega(G, 1);
  }

  /* ---- ¡PARADA! a un jefe (esgrima.js) ---- */
  function parada(G) {
    var p = G.player, J = plantilla(), q;
    if (J && J.state === 'pelea') {
      if (dist(J.x, J.y, p.x, p.y) < 62) { if (J.dizzyT > 0) return true; abre(J, 1.5); text(J.x, J.y - 86, '¡ABIERTO!', '#3ad6ff'); return true; }
      J.pararT = 0.12; return true;   // de lejos era un tiro: el que le iba a dar vuelve (vuela())
    }
    q = ACH.ln && ACH.ln.jefe; var L = q && q.state === 'pelea' && q.b ? [q.b] : [];
    q = ACH.gn && ACH.gn.jefe; if (q && q.state === 'pelea') L = L.concat(q.bosses);
    return L.some(function (b) { if (b.down || b.gone || b.invulT > 0 || b.stunT > 0.2 || dist(b.x, b.y, p.x, p.y) > 62) return false; b.stunT = 1.3; b.atk = null; b.z = 0; text(b.x, b.y - 84, '¡ABIERTO!', '#3ad6ff'); sfx('jm.choque', { x: b.x, y: b.y }); return true; });
  }
  // un tiro más, dentro del lazo del nivel. Devuelve true si ya terminó (o sea: sácalo)
  function vuela(G, J, s, pega, di) {
    if (s.hecho) return true; if (!s.dev) return false;
    if (dist(s.x, s.y, J.x, J.y - 22) < 20) { devuelta(G, J, pega, di); return true; } return false;
  }
  function rebota(G, J, s) { if (!(J.pararT > 0) || s.hecho) return false; J.pararT = 0; manda(s, J, G.player); text(s.x, s.y - 12, '¡DEVUELTA!', '#3ad6ff'); return true; }

  /* ---- Dr. Guardia: el paciente que va a su cita ---- */
  var PAC = null;
  function recto(x0, y0, x1, y1) { var n = Math.ceil(dist(x0, y0, x1, y1) / 8); for (var i = 1; i < n - 2; i++) if (ACH.world.collideCircle(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 7)) return false; return true; }
  function paciente(G, J, A, spawn, di) {
    var p = G.player, lejos = null, i; for (i = 0; i < 40; i++) { var x = A.x0 + 24 + Math.random() * (A.x1 - A.x0 - 48), y = A.y0 + 24 + Math.random() * (A.y1 - A.y0 - 48), d = dist(x, y, J.x, J.y) + (dist(x, y, p.x, p.y) > 50 ? 60 : 0); if (!ACH.world.collideCircle(x, y, 8) && d < 290 && (!lejos || d + (recto(x, y, J.x, J.y) ? 400 : 0) > lejos.d)) lejos = { x: x, y: y, d: d + (recto(x, y, J.x, J.y) ? 400 : 0) }; }
    if (!lejos) return; var z = spawn('jm_paciente', lejos.x, lejos.y); if (!z) return; z._jefe = 1; z._cita = 1; z.hp = Math.min(z.hp, 3); PAC = { z: z, t: 0, lado: 0, giro: 1 }; J.pac = PAC; envuelve();
    di('¡Siguiente! Ventanilla uno.'); text(z.x, z.y - 40, '¡A SU CITA!', '#8af0b0');
  }
  var envuelto = false;
  function envuelve() {
    var B = ACH.zbeh = ACH.zbeh || {}, o = B.jm_paciente = B.jm_paciente || {}, u = o.update; if (envuelto) return; envuelto = true;
    o.update = function (G, z, dt) { if (!z._cita) return u ? u.apply(this, arguments) : undefined; z.moving = true; return true; };   // mientras va a su cita no le hace caso a nadie
  }
  function cita(G, J, dt, di) {
    var P = J.pac; if (!P) return; var z = P.z; P.t += dt;
    if (z.state === 'muerto' || G.zombies.indexOf(z) < 0) { J.pac = null; if (z.hp <= 0) { abre(J, 2.4, '¿Y mi paciente? ¡Perdió su cita!', di); text(z.x, z.y - 36, '¡PERDIÓ SU CITA!', '#3ad6ff'); } return; }
    var d = dist(z.x, z.y, J.x, J.y) || 1; if (z.state !== 'golpeado') { z.state = 'perseguir'; var ux = (J.x - z.x) / d, uy = (J.y - z.y) / d, l = P.lado > 0 ? P.giro : 0, x0 = z.x, y0 = z.y; P.lado -= dt;
      ACH.world.moveCircle(z, (l ? -uy * l : ux) * 30 * dt, (l ? ux * l : uy) * 30 * dt, 6); if (dist(x0, y0, z.x, z.y) < 8 * dt) { P.giro = -(P.giro || 1); P.lado = 0.5 + Math.random() * 0.9; }   // rodea lo que se le cruce
      z.flip = J.x < z.x; z.animT = (z.animT || 0) + dt; }
    if (d < 26 || P.t > 16) { z._cita = 0; J.pac = null; if (d < 26) { J.hp = Math.min(J.hpMax, J.hp + J.hpMax * 0.12); text(J.x, J.y - 88, '¡ALTA MÉDICA! +VIDA', '#1fe07a'); sfx('loot.pickup', { x: J.x, y: J.y }); di('¡De alta! ¿Ve que sí funciona?'); } }
  }

  /* ---- El General se lleva de encuentro a su fila ---- */
  function fuego(G, J, a) {
    G.zombies.forEach(function (z) { if (!z.plDelGeneral || z.state === 'muerto' || dist(z.x, z.y, J.x, J.y) > 24) return; a.fila = (a.fila || 0) + 1; text(z.x, z.y - 36, '¡FUEGO AMIGO!', '#ff8a30'); try { ACH.ent.hitZombie(G, z, a.dx, a.dy, { dmg: 99, knock: 40, src: 'jefe', from: { x: J.x - a.dx * 20, y: J.y - a.dy * 20 } }); } catch (e) { /* nada */ } });
  }
  function embestidaFin(J, a, di) { if (!a.fila) return false; abre(J, 2 + Math.min(3, a.fila) * 0.5, '¡Mi fila! ¡Alto el fuego! ¡ALTO!', di); return true; }

  /* ---- Tinajón se resbala en lo que derramó ---- */
  function resbalon(J, a, charcos, di) {
    for (var i = 0; i < charcos.length; i++) { var c = charcos[i]; if (a.salta && a.salta.indexOf(c) >= 0) continue; if (dist(c.x, c.y, J.x, J.y) < 24) { charcos.splice(i, 1); abre(J, 3.2, '¡Ay, mamita! ¡Quién mojó el piso!', di); text(J.x, J.y - 90, '¡SE RESBALÓ!', '#3ad6ff'); return true; } }
    return false;
  }

  /* ---- Lucro: la oferta, y después el helicóptero ---- */
  function oferta(J) {
    var talk = function (L, o) { if (ACH.dialogo && ACH.dialogo.play) ACH.dialogo.play(L, o); else o.onEnd(); };
    J.ofrecio = true; var C = function (c, t) { return { quien: 'ceo', nombre: 'MAXIMILIANO LUCRO', cara: c, texto: t }; }, A = function (c, t) { return { quien: 'alexander', cara: c, texto: t }; }, antes = (hist() || {}).firma || 0;
    var fin = function (op) { var d = hist(); if (d) { d.firma = op === 'firma' ? 1 : -1; ACH.historia.save(); } if (op === 'firma') { J.hp = Math.min(J.hpMax, J.hp + J.hpMax * 0.2); } else abre(J, 3.2); J.cd = 1.4; J.heli = 3; };
    talk([C('serio', 'Tiempo fuera. Hablemos como gente grande.'), C('habla', 'Su mamá. Zoila, piso catorce al treinta. Una nevera, una dosis, el primer turno. Hoy mismo.'),
      C('habla', 'Usted firma que el resto de la cura es de Grupo Lucro. Y se va a su casa con ella.'), { quien: 'titina', cara: 'molesta', texto: '¡Grrrú!' },
      { quien: 'alexander', cara: 'triste', texto: antes ? '(El mismo papel. El mismo lapicero de oro.)' : '(El papel pesa. El lapicero es de oro. Tiene el nombre de tu mamá, y está bien escrito.)', elige: [
        { id: 'rompe', t: 'Romper el contrato', sub: 'O alcanza para todos, o no es cura', tono: 'si', lineas: [A('serio', 'Ella no le haría la cola a nadie.'), C('sorpresa', '¡Era papel membretado!')] },
        { id: 'firma', t: 'Firmar', sub: 'Mamá primero. Los demás, después', tono: 'no', lineas: [C('risa', '¿Leyó la letra chica? «Sujeto a disponibilidad». Nunca hay disponibilidad, joven.'), A('molesta', 'Entonces tampoco hay firma.')] }] }],
    { onElige: fin, onEnd: function () { if (!J.heli) fin('rompe'); } });
  }
  function viento(si) {
    var s = document.getElementById('stage'); if (!si) { if (U.v) { U.v.remove(); U.v = null; } if (U.au) { try { U.au.g.gain.setTargetAtTime(0, U.au.c.currentTime, 0.25); U.au.n.stop(U.au.c.currentTime + 1.2); } catch (e) { /* nada */ } U.au = null; } return; }
    if (U.v || !s) return; var d = document.createElement('div'); d.className = 'jf-viento'; for (var i = 0; i < 16; i++) { var u = document.createElement('u'); u.style.cssText = 'top:' + (4 + i * 6) + '%;animation-delay:' + (-(i * 0.37) % 1).toFixed(2) + 's;width:' + (18 + (i * 13) % 30) + '%'; d.appendChild(u); } s.appendChild(d); U.v = d;
    try { var a = ACH.audio, c = a.ctx, b = c.createBuffer(1, c.sampleRate, c.sampleRate), q = b.getChannelData(0), y = 0; for (i = 0; i < q.length; i++) { y = y * 0.94 + (Math.random() * 2 - 1) * 0.06; q[i] = y * 3.4 * (0.35 + 0.65 * Math.pow(Math.abs(Math.sin(i / c.sampleRate * Math.PI * 12)), 3)); }
      var n = c.createBufferSource(), g = c.createGain(); n.buffer = b; n.loop = true; g.gain.setValueAtTime(0, c.currentTime); g.gain.setTargetAtTime(0.55, c.currentTime, 0.3); n.connect(g); g.connect(a.bus.sfx); n.start(); U.au = { n: n, g: g, c: c }; } catch (e) { /* sin audio */ }
  }
  // la ráfaga: empuja lejos del helicóptero; en guardia (o agachado) aguantas; contra el parapeto, duele
  function rotor(G, J, dt, hx, hy, pega) {
    var a = J.atk, p = G.player, u = a.t - a.wind; if (!a.done) { a.done = 1; viento(true); shake(2, 0.5); }
    if (p.hp > 0) { var d = dist(hx, hy, p.x, p.y) || 1, k = (p.guard > 0 || p.agacha ? 0.25 : 1) * 92 * Math.min(1, u * 2), x0 = p.x, y0 = p.y, dx = (p.x - hx) / d, dy = (p.y - hy) / d;
      ACH.world.moveCircle(p, dx * k * dt, dy * k * dt, 6); a.pared = (a.pared || 0) + (k > 60 && dist(x0, y0, p.x, p.y) < k * dt * 0.3 ? dt : -a.pared); if (a.pared > 0.5) { a.pared = -0.6; pega(6); } }
    if (u > 2.6) { J.atk = null; viento(false); J.dizzyT = 0; return true; } return false;
  }

  /* =====================================================================================================
   *  LA COREOGRAFÍA (HISTORIA.md «Jefes»): cada jefe de la plantilla camina distinto y tiene un ataque que solo es suyo.
   *    Caserita   retrocede y te mantiene lejos        LLUVIA   fruta al aire: sal de las sombras
   *    Guardia    te da vueltas                        CAMILLA  una camilla cruza toda la sala por una franja
   *    Tinajón    camina borracho, a tirones           SALTO    cae de panza y la onda se salta
   *    General    marcha en línea recta y se cuadra    DESCARGA todas las filas disparan menos una
   *    Lucro      se pasea al otro lado de la mesa     FOCO     el reflector del helicóptero te busca: no te quedes en la luz
   *  Los avisos del piso se dibujan con ACH.drawHooks.ground, así que salen en las tres vistas.
   * ===================================================================================================== */
  var FIRMA = { caserita: ['lluvia', 'summon', 0.7, '¡Agárrese, casero, que va surtido!'], guardia: ['camilla', 'shot', 0.5, '¡Paso a la camilla! ¡Emergencia!'], tinajon: ['salto', 'slam', 0.55, '¡Abran cancha, compadres!'], general: ['descarga', 'summon', 0.6, '¡Pelotón! ¡Apunten!'], ceo: ['foco', 'summon', 0.6, '¡Ilumínenlo! ¡Que se vea quién no trabaja!'] };
  var Z = [], FJ = null;   // lo que está por caer
  function firma(J) {   // ¿le toca su ataque? al principio cada cuatro, en la última parte casi la mitad
    var f = FIRMA[J.id]; if (!f || Z.length) return null; var ph = J.hp / J.hpMax; J.fn = (J.fn === undefined ? 2 : J.fn) - 1; if (J.fn > 0) return null; J.fn = ph < 0.34 ? 2 : ph < 0.67 ? 3 : 4; return f[0];
  }
  function esFirma(k) { for (var i in FIRMA) if (FIRMA[i][0] === k) return FIRMA[i]; return null; }
  function avisa(J, a, di) { var f = esFirma(a.k); if (!f) return false; a.pose = f[1]; a.wind = f[2]; di(f[3]); return true; }
  // dentro de updateAtk, ya pasado el aviso. true = era de los suyos
  function firmaPaso(G, J, a, dt, A, pega, cae) {
    if (!esFirma(a.k)) return false; var p = G.player, ph = J.hp / J.hpMax, i, u = a.t - a.wind; FJ = J;
    if (a.k === 'salto') {
      if (!a.done) { a.done = 1; var d = dist(J.x, J.y, p.x, p.y) || 1, k = Math.min(1, 190 / d); a.x0 = J.x; a.y0 = J.y; a.x1 = J.x + (p.x - J.x) * k; a.y1 = J.y + (p.y - J.y) * k;
        for (i = 0; i < 8 && ACH.world.collideCircle(a.x1, a.y1, 10); i++) { a.x1 += (a.x0 - a.x1) * 0.25; a.y1 += (a.y0 - a.y1) * 0.25; }
        Z.push({ k: 'sombra', x: a.x1, y: a.y1, r: 60, t: 0, w: 0.8 }); sfx('boss.wind', { x: J.x, y: J.y }); }
      var q = Math.min(1, u / 0.8); J.x = a.x0 + (a.x1 - a.x0) * q; J.y = a.y0 + (a.y1 - a.y0) * q; J.alto = Math.sin(q * Math.PI) * 46;
      if (q >= 1) { J.alto = 0; cae(G); Z.push({ k: 'onda', x: J.x, y: J.y, r: 62, t: 0, w: 1.1, d: 11 }); if (ph < 0.34 && !a.otra) { a.otra = 1; a.done = 0; a.t = a.wind - 0.35; } else { J.atk = null; J.cd = Math.max(J.cd, 1.2); } }
      return true;
    }
    if (!a.done) { a.done = 1;
      if (a.k === 'lluvia') { var n = ph < 0.34 ? 9 : 6; for (i = 0; i < n; i++) { var an = i * 2.4, rr = i ? 26 + (i % 4) * 17 : 0, x = Math.max(A.x0 + 14, Math.min(A.x1 - 14, p.x + Math.cos(an) * rr)), y = Math.max(A.y0 + 14, Math.min(A.y1 - 14, p.y + Math.sin(an) * rr * 0.8)); Z.push({ k: 'fruta', x: x, y: y, r: 19, t: -i * 0.13, w: 0.95, d: 9, c: i }); } }
      else if (a.k === 'camilla') { Z.push(franja(A, p, Math.abs(p.x - J.x) > Math.abs(p.y - J.y), 0)); if (ph < 0.5) Z.push(franja(A, p, Math.abs(p.x - J.x) <= Math.abs(p.y - J.y), -0.55)); }
      else if (a.k === 'descarga') { var F = Math.max(7, Math.round((A.y1 - A.y0) / 60)), h = (A.y1 - A.y0) / F,   // filas angostas y la libre siempre al lado: se llega caminando
        L0 = Math.max(0, Math.min(F - 1, Math.floor((p.y - A.y0) / h))), lib = L0 < 1 ? 1 : L0 > F - 2 ? F - 2 : L0 + (Math.random() < 0.5 ? 1 : -1);
        for (var v = 0; v < (ph < 0.34 ? 2 : 1); v++) { for (i = 0; i < F; i++) if (i !== lib) Z.push({ k: 'fila', x0: A.x0, x1: A.x1, y: A.y0 + h * (i + 0.5), h: h, t: -v * 1.15, w: 1.25, d: 11, n: i }); else Z.push({ k: 'libre', x0: A.x0, x1: A.x1, y: A.y0 + h * (i + 0.5), h: h, t: -v * 1.15, w: 1.25 }); lib = lib + (lib > 2 ? -1 : 1); } }
      else if (a.k === 'foco') Z.push({ k: 'foco', x: J.x, y: J.y, r: 30, t: 0, w: ph < 0.34 ? 5 : 3.8, v: ph < 0.34 ? 84 : 70, luz: 0, d: 12 }); }
    if (u > 0.5) J.atk = null; return true;
  }
  function franja(A, p, hor, t) { var s = Math.random() < 0.5 ? 1 : -1; return hor ? { k: 'camilla', hor: 1, s: s, x: s > 0 ? A.x0 : A.x1, y: Math.max(A.y0 + 14, Math.min(A.y1 - 14, p.y)), a: A.x0, b: A.x1, r: 15, t: t, w: 0.95, d: 13 } : { k: 'camilla', s: s, x: Math.max(A.x0 + 14, Math.min(A.x1 - 14, p.x)), y: s > 0 ? A.y0 : A.y1, a: A.y0, b: A.y1, r: 15, t: t, w: 0.95, d: 13 }; }
  function riesgos(G, J, dt, pega) {
    if (J.alto > 0 && !(J.atk && J.atk.k === 'salto')) J.alto = Math.max(0, J.alto - 220 * dt);   // lo pararon en el aire: cae
    var p = G.player, aire = (p.z || 0) >= 6; FJ = J; for (var i = Z.length - 1; i >= 0; i--) {
      var z = Z[i], antes = z.t; z.t += dt; var toca = false;
      if (z.k === 'sombra' || z.k === 'libre') { if (z.t > z.w) Z.splice(i, 1); continue; }
      if (z.k === 'fruta') { if (z.t >= z.w) { if (antes < z.w) { sfx('jm.choque', { x: z.x, y: z.y }); try { ACH.fx.sparks(z.x, z.y, 6); } catch (e) { /* nada */ } toca = dist(z.x, z.y, p.x, p.y) < z.r; } if (z.t > z.w + 0.25) { Z.splice(i, 1); } } }
      else if (z.k === 'onda') { var r0 = z.r; z.r = 62 + 90 * (z.t / z.w); if (!z.dio) toca = !aire && Math.abs(dist(p.x, p.y, z.x, z.y) - (r0 + z.r) / 2) < 7 + (z.r - r0); if (z.t > z.w) Z.splice(i, 1); }
      else if (z.k === 'camilla') { if (z.t > z.w) { if (antes <= z.w) sfx('gb.freno', { x: z.x, y: z.y }); var m = z.s * 300 * dt; if (z.hor) z.x += m; else z.y += m; toca = !z.dio && dist(z.x, z.y, p.x, p.y) < z.r + 5 && !aire; G.zombies.forEach(function (q) { if (q.state !== 'muerto' && dist(q.x, q.y, z.x, z.y) < z.r + 4) try { ACH.ent.hitZombie(G, q, z.hor ? z.s : 0, z.hor ? 0 : z.s, { dmg: 3, knock: 40, src: 'jefe', from: { x: z.x - (z.hor ? z.s * 20 : 0), y: z.y - (z.hor ? 0 : z.s * 20) } }); } catch (e) { /* nada */ } }); var c = z.hor ? z.x : z.y; if (c < z.a - 10 || c > z.b + 10) { Z.splice(i, 1); } } }
      else if (z.k === 'fila') { if (z.t >= z.w) { if (antes < z.w) { if (z.n === 0 || z.n === 1) { sfx('boss.shot', { x: p.x, y: p.y }); shake(3, 0.15); } toca = Math.abs(p.y - z.y) <= z.h / 2; } if (z.t > z.w + 0.2) Z.splice(i, 1); } }
      else if (z.k === 'foco') { var d = dist(z.x, z.y, p.x, p.y); if (d > 2) { var s = Math.min(d, z.v * dt); z.x += (p.x - z.x) / d * s; z.y += (p.y - z.y) / d * s; } z.luz = Math.max(0, z.luz + (d < z.r ? dt : -dt * 1.6)); if (z.luz > 1.15) { z.luz = -0.9; toca = true; text(p.x, p.y - 40, '¡TE VIERON!', '#ffe9a0'); sfx('boss.shot', { x: z.x, y: z.y }); } if (z.t > z.w) Z.splice(i, 1); }
      if (toca && p.hp > 0) { z.dio = 1; if (p.guard > 0 && z.k === 'fruta') pega(Math.round(z.d / 2), z.x, z.y); else pega(z.d, z.k === 'fila' ? p.x - 20 : z.x, z.k === 'fila' ? p.y : z.y); }
    }
  }
  // cómo camina cada uno. true = ya se movió (si no, el nivel lo acerca como siempre)
  function camina(G, J, dt, sp, W) {
    var p = G.player, d = dist(J.x, J.y, p.x, p.y) || 1, ux = (p.x - J.x) / d, uy = (p.y - J.y) / d, x0 = J.x, y0 = J.y, mv = function (vx, vy) { W.moveCircle(J, vx * sp, vy * sp, 10); }; J.mt = (J.mt || 0) + dt; if (!J.gir) J.gir = 1;
    if (J.id === 'caserita') { if (d < 92) mv(-ux * 1.15 - uy * 0.5 * J.gir, -uy * 1.15 + ux * 0.5 * J.gir); else if (d > 150) mv(ux, uy); else mv(-uy * 0.7 * J.gir, ux * 0.7 * J.gir); }
    else if (J.id === 'guardia') { var k = (d - 84) / 60; mv(-uy * 1.3 * J.gir + ux * k, ux * 1.3 * J.gir + uy * k); if (J.mt > 3.4) { J.mt = 0; J.gir = -J.gir; } }
    else if (J.id === 'tinajon') { var w = Math.sin(J.t * 1.9) * 1.15, paso = Math.max(0, Math.sin(J.t * 3.3) + 0.35) * 1.5; if (d > 40) mv((ux * Math.cos(w) - uy * Math.sin(w)) * paso, (ux * Math.sin(w) + uy * Math.cos(w)) * paso); }
    else if (J.id === 'general') { if (!(J.pa > 0)) { J.pa = 1.25; J.px = Math.abs(p.x - J.x) > Math.abs(p.y - J.y) ? 1 : 0; } J.pa -= dt; if (J.pa > 0.35 && d > 40) { if (J.px) mv(ux < 0 ? -1.35 : 1.35, 0); else mv(0, uy < 0 ? -1.35 : 1.35); } return true; }
    else if (J.id === 'ceo') { if (d < 70) mv(-ux, -uy); else if (d > 130) mv(ux, uy); else mv(-uy * 0.8 * J.gir, ux * 0.8 * J.gir); }
    else return false;
    if (dist(x0, y0, J.x, J.y) < sp * 0.3) { J.pegado = (J.pegado || 0) + dt; if (J.pegado > 0.25) { J.gir = -J.gir; J.pegado = 0; } } else J.pegado = 0;   // contra la pared, da la vuelta
    return true;
  }
  function pinta(g, G, cx, cy) {
    if (!Z.length || !FJ || FJ.state !== 'pelea') return; var now = (G && G.clock) || 0, i, X = function (v) { return Math.round(v - cx); }, Y = function (v) { return Math.round(v - cy); }, el = function (x, y, r) { g.beginPath(); g.ellipse(X(x), Y(y), Math.max(0.5, r), Math.max(0.5, r), 0, 0, 6.2832); };
    for (i = 0; i < Z.length; i++) { var z = Z[i], u = Math.max(0, Math.min(1, z.t / z.w)); if (z.t < 0) continue; g.globalAlpha = 1;
      if (z.k === 'fruta' || z.k === 'sombra') { var cae = z.t >= z.w; g.globalAlpha = 0.3; g.fillStyle = '#ff2e3a'; el(z.x, z.y, z.r); g.fill(); g.globalAlpha = cae ? 0.9 : 0.55; g.fillStyle = cae ? ['#f08a1c', '#e8c22a', '#c8202c', '#7ab04a'][(z.c || 0) % 4] : '#3a0a10'; el(z.x, z.y, z.r * (cae ? 0.9 : u)); g.fill(); g.globalAlpha = 0.9; g.strokeStyle = '#ff5a4a'; g.lineWidth = 1.5; el(z.x, z.y, z.r); g.stroke(); }
      else if (z.k === 'onda') { g.globalAlpha = 1 - u * 0.6; g.strokeStyle = '#ffd06a'; g.lineWidth = 5; el(z.x, z.y, z.r); g.stroke(); g.strokeStyle = '#fff6d0'; g.lineWidth = 1.5; el(z.x, z.y, z.r + 2); g.stroke(); }
      else if (z.k === 'camilla') { var va = z.t > z.w; if (!va) { g.globalAlpha = 0.2 + 0.3 * u * (Math.floor(now * 10) % 2 ? 1 : 0.6); g.fillStyle = '#ff2e3a'; if (z.hor) g.fillRect(X(z.a), Y(z.y) - 13, z.b - z.a, 26); else g.fillRect(X(z.x) - 13, Y(z.a), 26, z.b - z.a); } else { g.globalAlpha = 0.35; g.fillStyle = '#141018'; el(z.x, z.y, z.r + 3); g.fill(); } }
      else if (z.k === 'fila') { if (z.t < z.w) { g.globalAlpha = 0.14 + 0.3 * u * (Math.floor(now * 10) % 2 ? 1 : 0.7); g.fillStyle = '#ff2e3a'; g.fillRect(X(z.x0), Y(z.y - z.h / 2) + 1, z.x1 - z.x0, z.h - 2); } else { g.globalAlpha = 0.95; g.fillStyle = '#fff0b0'; g.fillRect(X(z.x0), Y(z.y) - 2, z.x1 - z.x0, 4); } }
      else if (z.k === 'libre') { g.globalAlpha = 0.16; g.fillStyle = '#1fe07a'; g.fillRect(X(z.x0), Y(z.y - z.h / 2), z.x1 - z.x0, z.h); g.globalAlpha = 0.8; g.fillRect(X(z.x0), Y(z.y - z.h / 2), z.x1 - z.x0, 2); g.fillRect(X(z.x0), Y(z.y + z.h / 2) - 2, z.x1 - z.x0, 2); }
      else if (z.k === 'foco') { var l = Math.max(0, z.luz) / 1.15; g.globalAlpha = 0.22; g.fillStyle = '#fff6c8'; el(z.x, z.y, z.r * 1.35); g.fill(); g.globalAlpha = 0.45; el(z.x, z.y, z.r); g.fill(); g.globalAlpha = 0.5 + 0.4 * l; g.fillStyle = '#ff5a3a'; el(z.x, z.y, z.r * l); g.fill(); g.strokeStyle = '#fffbe6'; g.lineWidth = 2; el(z.x, z.y, z.r); g.stroke(); } }
    g.globalAlpha = 1; g.lineWidth = 1;
  }
  // la camilla es una cosa de verdad: va parada, con su orden por y
  function camillas(G, out) { var L = []; Z.forEach(function (z) { if (z.k !== 'camilla' || z.t <= z.w) return; L.push({ x: z.x, y: z.y, draw: function (g, cx, cy) { var x = Math.round(z.x - cx), y = Math.round(z.y - cy), w = z.hor ? 15 : 8; g.fillStyle = '#141018'; g.fillRect(x - w + 1, y - 3, 3, 4); g.fillRect(x + w - 4, y - 3, 3, 4); g.fillStyle = '#8a94a0'; g.fillRect(x - w, y - 10, w * 2, 7); g.fillStyle = '#eef4f6'; g.fillRect(x - w + 1, y - 15, w * 2 - 2, 6); g.fillStyle = '#7ad2e0'; g.fillRect(x - w + 1, y - 11, w * 2 - 2, 2); g.fillStyle = '#c8202c'; g.fillRect(x - 1, y - 15, 3, 5); g.fillRect(x - 3, y - 14, 7, 2); } }); }); return L; }
  (function () { var DH = ACH.drawHooks = ACH.drawHooks || { ground: [], ysort: [], air: [], screen: [] }; ['ground', 'ysort'].forEach(function (k) { if (!Array.isArray(DH[k])) DH[k] = []; }); DH.ground.push(pinta); DH.ysort.push(camillas); })();
  function calma() { viento(false); Z.length = 0; }

  ACH.jefes = ACH.jefeUI = { abre: abre, on: on, F: F, veces: veces, carta: carta, tick: tick, vida: vida, golpe: golpe, sigue: sigue, vuela: vuela, rebota: rebota, parada: parada, paciente: paciente, cita: cita, fuego: fuego, embestidaFin: embestidaFin, resbalon: resbalon, oferta: oferta, rotor: rotor, calma: calma, firma: firma, avisa: avisa, firmaPaso: firmaPaso, riesgos: riesgos, camina: camina, FIRMA: FIRMA, Z: Z };
})();
