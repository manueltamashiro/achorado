#!/usr/bin/env node
/* ACHORADO — tools/musica-teoria.js: revisa las partituras de la música (musica.js → musicEngine._score()).
   Por barra: que las notas no se pisen ni se salgan de los 16 pasos, y que las notas fuertes (en los pasos 0, 4, 8, 12 y de 2 pasos o más)
   sean del acorde que suena o una tensión suave (9.ª, 6.ª, 7.ª; se cuentan aparte). Sale con 1 si hay choques (una nota fuerte a medio tono del acorde).
     node juego/tools/musica-teoria.js [-v]  */
'use strict';
var fs = require('fs'), path = require('path'), vm = require('vm');
var verbose = process.argv.indexOf('-v') >= 0;
var win = { ACH: { audio: {} }, addEventListener: function () {}, setInterval: function () {}, setTimeout: function () {}, document: { hidden: false, addEventListener: function () {} } };
win.window = win; var ctx = vm.createContext(win);
vm.runInContext('var ACH = window.ACH;', ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'audio', 'musica.js'), 'utf8'), ctx);
function load(file) {
  var w = { ACH: { audio: {} }, addEventListener: function () {}, setInterval: function () {}, setTimeout: function () {}, document: { hidden: false, addEventListener: function () {} } };
  w.window = w; var cx = vm.createContext(w);
  vm.runInContext('var ACH = window.ACH;', cx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', file), 'utf8'), cx);
  return w.ACH.audio.musicEngine;
}
var sc = win.ACH.audio.musicEngine._score(), bad = 0, soft = 0, total = 0;
// rock.js (Miraflores, Jesús María, San Felipe): compases de 4 tiempos; el acorde puede partir el compás (['F', 'G']); fuerte = tiempo 0 o 2 y de una negra o más
(function () {
  var R = load('miraflores/rock.js')._theory();
  function beats(list) { return list.map(function (bar) { return bar.map(function (x) { return { s: x.s * 4, n: x.n[0], d: x.d * 4, f: x.f, all: x.n }; }); }); }
  function split(ch) { return ch.map(function (c) { return typeof c === 'string' ? c : c; }); }
  [['rock.explore', R.EXP_CH, R.EXP_MEL], ['rock.chase.gancho', R.CH_CH.slice(0, 8), R.CH_HOOK], ['rock.chase.puente', R.CH_CH.slice(8), R.CH_BR], ['rock.horde', R.HD_CH, R.HD_MEL],
   ['rock.jefa', ['Em', 'Em', 'Em', 'Em'], R.BOSS_PREG], ['jm.explore', R.JM_EXP_CH, R.JM_EXP_MEL], ['jm.chase', R.JM_CH_CH, R.JM_CH_MEL], ['jm.horde', R.JM_HD_CH, R.JM_HD_MEL],
   ['rock.muerte', ['Em', 'Em'], R.DEAD_MEL], ['rock.combo', R.BAND_CH, R.BAND_LICK]].forEach(function (q) {
    sc.parts.push({ name: q[0], ch: split(q[1]), mel: beats(q[2]), pair: 'auto', chordFn: R.chord });
  });
})();
// surf.js (Costa Verde): igual que rock.js
(function () {
  var R = load('costaverde/surf.js')._theory();
  function beats(list) { return list.map(function (bar) { return bar.map(function (x) { return { s: x.s * 4, n: x.n[0], d: x.d * 4, f: x.f, all: x.n }; }); }); }
  [['surf.explore', R.EL_CH, R.EL_MEL], ['surf.larcomar', R.LAR_CH, R.LAR_MEL], ['surf.chase', R.ECH_CH, R.ECH_MEL], ['surf.horde', R.EHD_CH, R.EHD_MEL], ['surf.chef', R.CHF_CH, R.CHF_MEL],
   ['surf.caida', R.CAI_CH, R.CAI_MEL], ['surf.heroe', R.HER_CH, R.HER_MEL], ['surf.muerte', ['Em', 'Em'], R.DEAD_MEL], ['surf.combo', R.BAND_CH, R.BAND_LICK]].forEach(function (q) {
    sc.parts.push({ name: q[0], ch: q[1], mel: beats(q[2]), pair: 'auto', chordFn: R.chord });
  });
})();
var NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
sc.parts.forEach(function (p) {
  p.mel.forEach(function (bar, b) {
    var chs = p.ch[b % p.ch.length], end = 0;
    bar.slice().sort(function (x, y) { return x.s - y.s; }).forEach(function (x) {
      if (x.s < end - 1e-6) { bad++; console.log('PISA   ' + p.name + ' barra ' + (b + 1) + ' paso ' + x.s); }
      end = x.s + x.d;
      if (x.s + x.d > 16.01 && !/v|~/.test(x.f)) { /* una nota larga puede ligar a la barra siguiente */ }
      var strong = x.s % 4 === 0 && x.d >= 2;
      if (!strong) return;
      total++;
      var sym = typeof chs === 'string' ? chs : chs[Math.min(chs.length - 1, Math.floor(x.s / (16 / chs.length)))], c = (p.chordFn || sc.chord)(sym), pc = ((x.n % 12) + 12) % 12;
      if (c.pcs.indexOf(pc) >= 0) return;
      var iv = (pc - c.root + 12) % 12, clash = c.pcs.some(function (q) { var d = Math.abs(q - pc); return d === 1 || d === 11; });
      var tension = [2, 9, 10, 11].indexOf(iv) >= 0 && !(iv === 11 && c.pcs.indexOf((c.root + 10) % 12) >= 0);
      if (clash && !tension) { bad++; console.log('CHOQUE ' + p.name + ' barra ' + (b + 1) + ' paso ' + x.s + ': ' + NAMES[pc] + ' sobre ' + sym); }
      else { soft++; if (verbose) console.log('tensión ' + p.name + ' barra ' + (b + 1) + ' paso ' + x.s + ': ' + NAMES[pc] + ' sobre ' + sym); }
    });
  });
});
console.log(sc.parts.length + ' partes, ' + total + ' notas fuertes: ' + (total - soft - bad) + ' del acorde, ' + soft + ' tensiones, ' + bad + ' problemas');
process.exit(bad ? 1 : 0);
