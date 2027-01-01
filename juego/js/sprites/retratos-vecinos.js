/* ACHORADO — js/sprites/retratos-vecinos.js: la cara de los vecinos que hablaban sin retrato (Barranco a San Isidro) y de la gente de los encargos
   (ENCARGOS en HISTORIA.md). Solo datos: los dibuja js/sprites/retratos-v013.js. Se carga justo después de ese archivo.
   ACH.retratos.CON[id] avisa a js/<nivel>/nivel.js que ese vecino ya tiene retrato. */
(function () {
  'use strict';
  var ACH = window.ACH = window.ACH || {}, R = ACH.retratos, V = R && R.V013; if (!V) return;
  var N = '#1c1a22', N2 = '#3a3640', C = '#8c8680', C2 = '#b8b4ac', M = '#3a2a22', M2 = '#5a4438', B = '#d8d4cc', B2 = '#f0ece4';
  var P = {
    // Barranco
    tomas: { skin: '#a8724e', hair: C, hair2: C2, style: 'boina', beret: '#5a4a3a', shirt: '#4a6a7a', shirt2: '#e8e4d8', old: 1, stache: '#d0ccc4' },
    lucia: { skin: '#c49270', hair: N, hair2: N2, style: 'largo', shirt: '#8a3a5a', scarf: '#e0b040', blush: 1, earrings: '#e0b040' },
    celedonio: { skin: '#8f5e3e', hair: B, hair2: B2, style: 'sombrero', hat: '#e0d4b0', hatBand: '#2a2228', shirt: '#f0ead8', shirt2: '#c8b48a', old: 1, stache: '#e8e4dc' },
    bohemio: { skin: '#b07a55', hair: M, hair2: M2, style: 'boina', beret: '#7a2a34', shirt: '#2a2a34', beard: '#3a2a22' },
    // Jesús María y San Felipe
    fray: { skin: '#c89070', hair: C, hair2: C2, style: 'tonsura', shirt: '#6b4a2f', shirt2: '#f3efe2', old: 1, beard: '#a8a298' },
    etelvina: { skin: '#a8724e', hair: N, hair2: N2, style: 'trenzas', shirt: '#c4202c', apron: '#4fa0d8', blush: 1, earrings: '#e8c040' },
    pancho: { skin: '#b07a52', hair: M, hair2: M2, style: 'cap', cap: '#c8402c', capMark: '#f2e6c8', shirt: '#5a6a3a', shirt2: '#3a4a2a', stache: M },
    aurelio: { skin: '#c08a68', hair: B, hair2: B2, style: 'sombrero', hat: '#6a5a4a', hatBand: '#3a2e24', shirt: '#d8c8a0', shirt2: '#a89870', old: 1, stache: '#e0dcd4', glasses: 1 },
    gladys: { skin: '#b8805e', hair: '#5a3a2a', hair2: '#7a5a44', style: 'bun', shirt: '#8a4a8a', apron: '#e8e0c8', glasses: 1, blush: 1 },
    marisol: { skin: '#b8805e', hair: N, hair2: N2, style: 'bun', shirt: '#f3f6f8', shirt2: '#8ac8e8', blush: 1 },
    // Pueblo Libre y Loreto
    celestino: { skin: '#c08a68', hair: C, hair2: C2, style: 'corto', shirt: '#2a2a30', shirt2: '#f3efe2', old: 1, glasses: 1 },
    rosapl: { skin: '#b8805e', hair: B, hair2: B2, style: 'bun', shirt: '#c8402c', apron: '#3e6a8a', old: 1, earrings: '#e0b030', blush: 1 },
    mariela: { skin: '#b07a52', hair: N, hair2: N2, style: 'bun', shirt: '#f3efe2', apron: '#2a2a30', earrings: '#c8402c' },
    norma: { skin: '#b8805e', hair: M, hair2: M2, style: 'bun', shirt: '#2a4a7a', shirt2: '#e8c22a', glasses: 1 },
    teofilo: { skin: '#a8724e', hair: M, hair2: M2, style: 'cap', cap: '#2f7a3f', shirt: '#8a6a4a', shirt2: '#5a4430', stache: M },
    charo: { skin: '#b07a52', hair: N, hair2: N2, style: 'panuelo', kerch: '#f3efe2', shirt: '#e0457b', apron: '#f08a1c', blush: 1, earrings: '#f0c838' },
    // Lince
    fermin: { skin: '#b8805e', hair: B, hair2: B2, style: 'gorro', hat: '#5a4a3a', shirt: '#8a7a5a', shirt2: '#5e5038', old: 1, beard: '#d8d4cc' },
    nelly: { skin: '#a8704e', hair: N, hair2: N2, style: 'bun', shirt: '#c83a8a', apron: '#4a8ad8', blush: 1, earrings: '#f0c838' },
    donchalo: { skin: '#9a6444', hair: N, hair2: N2, style: 'panuelo', kerch: '#c8402c', shirt: '#f3efe2', shirt2: '#c8b48a', stache: N },
    pamela: { skin: '#c08a68', hair: M, hair2: M2, style: 'largo', shirt: '#e8602a', shirt2: '#f3efe2', blush: 1 },
    kenji: { skin: '#d0a07a', hair: N, hair2: N2, style: 'corto', shirt: '#7a3aff', shirt2: '#f2e63c', young: 1, glasses: 1 },
    maruja: { skin: '#a8704e', hair: C, hair2: C2, style: 'sombrero', hat: '#e8d8a8', hatBand: '#3e8a3a', shirt: '#3e8a3a', shirt2: '#2a5a2a', old: 1, blush: 1 },
    // Chorrillos
    fortunata: { skin: '#b8805e', hair: B, hair2: B2, style: 'bun', shirt: '#2a8a8a', shawl: 1, old: 1, earrings: '#e0b030' },
    olaya: { skin: '#9a6444', hair: N, hair2: N2, style: 'gorro', hat: '#2a62d0', shirt: '#e8602a', shirt2: '#2a4a7a', stache: N },
    cocinerogn: { skin: '#c08a68', hair: M, hair2: M2, style: 'panuelo', kerch: '#f3efe2', shirt: '#f3efe2', apron: '#c8b48a', beard: M },
    // San Isidro
    valeria: { skin: '#c89270', hair: '#2a1a14', hair2: '#4a3428', style: 'largo', shirt: '#2a3a5a', shirt2: '#f3efe2', earrings: '#e8e8f0' },
    julian: { skin: '#a8724e', hair: C, hair2: C2, style: 'cap', cap: '#2e5a2a', shirt: '#3e7a3a', shirt2: '#2a5a2a', old: 1, stache: '#b8b4ac' },
    eusebio: { skin: '#9a6a48', hair: B, hair2: B2, style: 'sombrero', hat: '#6a4a2a', hatBand: '#2a1c14', shirt: '#d8c8a0', shirt2: '#a8946a', old: 1, beard: '#e0dcd4' },
    carmela: { skin: '#b07a52', hair: N, hair2: N2, style: 'cap', cap: '#2f7a3f', capMark: '#f3efe2', shirt: '#f3efe2', shirt2: '#c8b48a', blush: 1 },
    // la radio
    quispe: { skin: '#b07a55', hair: N, hair2: '#4a4650', style: 'bun', shirt: '#eef2f4', shirt2: '#8ad0d8', glasses: 1 },
    lucho: { skin: '#a8724e', hair: C, hair2: C2, style: 'cap', cap: '#b83a2a', shirt: '#c8a040', shirt2: '#7a5a24', old: 1, stache: '#a8a298' },
    // los encargos (js/engine/encargos-datos.js)
    oscar: { skin: '#b98a68', hair: B, hair2: B2, style: 'corto', shirt: '#6a5a44', apron: '#a8824e', old: 1, glasses: 1, stache: '#d8d4cc' },
    nico: { skin: '#a8724e', hair: N, hair2: N2, style: 'corto', shirt: '#3a7ac0', shirt2: '#f2d21a', young: 1, blush: 1 },
    yesenia: { skin: '#a8724e', hair: N, hair2: N2, style: 'trenzas', shirt: '#e8e0d0', shirt2: '#c0303a', blush: 1 },
    wilfredo: { skin: '#9a6a48', hair: C, hair2: C2, style: 'cap', cap: '#2a3a5a', capMark: '#d8c060', shirt: '#4a5a7a', shirt2: '#2a3a5a', stache: '#8a8680' },
    irma: { skin: '#c49270', hair: B, hair2: B2, style: 'bun', shirt: '#4a3a5a', cardigan: 1, shirt2: '#6a5a7a', old: 1, earrings: '#e8e0d0' },
    tania: { skin: '#9a6448', hair: N, hair2: N2, style: 'largo', shirt: '#e07a2a', shirt2: '#2a2a30', harness: '#2a2a30', earrings: '#8ad0d8' },
    beto: { skin: '#a06a48', hair: N, hair2: N2, style: 'cap', cap: '#d86a9a', shirt: '#4aa07a', shirt2: '#f2f2f2', young: 1 },
    abuela: { skin: '#a8704e', hair: C, hair2: C2, style: 'bun', shirt: '#7a8a5a', shawl: 1, old: 1 },
    marcial: { skin: '#8f5e3e', hair: C, hair2: C2, style: 'gorro', hat: '#8a2a2a', shirt: '#3a5a6a', shirt2: '#e8e4d8', old: 1, beard: '#b8b4ac' },
    gloria: { skin: '#9a6448', hair: N, hair2: N2, style: 'panuelo', kerch: '#6aa8c0', shirt: '#5a98b0', apron: '#dce6ea', blush: 1 }
  };
  R.CON = R.CON || {}; R.NOMBRES = R.NOMBRES || {};
  var gb = !!document.querySelector('script[src*="gambetta-v013"]') || (window.ACH && ACH.gambettaArte) || /(^|\/)(index\.html)?$/.test(location.pathname);   // en la Gambetta, Charo, Eusebio y Lucho tienen su propio retrato
  Object.keys(P).forEach(function (k) { if (gb && /^(charo|eusebio|lucho)$/.test(k)) return; if (!V.PJ[k]) V.PJ[k] = P[k]; R.CON[k] = true; });
  if (!gb) R.CON.rosa = true;
  ACH.retratosVecinos = P;
})();
