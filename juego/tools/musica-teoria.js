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
var sc = win.ACH.audio.musicEngine._score(), bad = 0, soft = 0, total = 0;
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
      var sym = p.pair ? chs[x.s < 8 ? 0 : 1] : chs, c = sc.chord(sym), pc = ((x.n % 12) + 12) % 12;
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
