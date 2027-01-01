// Translation coverage check (IDIOMAS.md): for every game page, takes the Spanish strings in its HTML and in the
// string literals of the scripts it loads, runs them through the real js/engine/idioma.js with the dictionaries
// that page loads, and lists what still comes out in Spanish.
// Usage:  node juego/tools/i18n-check.js [--lang en|ja] [--page viaexpresa.html] [--all] [--json out.json]
//   default: only strings that look like prose (letters + a space or an accent/¡¿), street signs and sprite art skipped.
//   Exit code 1 if anything is missing (so it can run in CI).
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const LANGS = opt('--lang') ? [opt('--lang')] : ['en', 'ja'];
const PAGES = opt('--page') ? [opt('--page')] :
  ['index.html', 'miraflores.html', 'costaverde.html', 'barranco.html', 'jesusmaria.html', 'sanfelipe.html', 'pueblolibre.html', 'loreto.html', 'sanisidro.html', 'concierto.html', 'lince.html', 'viaexpresa.html', 'galeon.html', 'lancha.html'];
for (let i = PAGES.length - 1; i >= 0; i--) if (PAGES[i] === 'lince.html' && !require('fs').existsSync(require('path').join(root, 'lince.html'))) { console.log('SKIP lince.html (todavía no existe)'); PAGES.splice(i, 1); }   // LINCE.md

// Scripts whose strings are not shown as text (pixel art, sprite tables, the dictionaries themselves, audio).
const SKIP_SCRIPT = /^js\/(sprites\/|idiomas\/|audio\/|.*\/arte[^/]*\.js$|.*\/idiomas\.js$|engine\/idioma\.js$|engine\/vehiculos3d\.js$|sprites\.js$)/;

/* ---------- a small JS tokenizer → tokens {t:'s'|'p'|'o', v}; then 'a ' + x + ' b' chains are joined into 'a {x} b' ---------- */
function tokens(src) {
  const out = []; let i = 0, prev = '';   // prev: last significant token, to tell a regex from a division
  const n = src.length;
  const regexOk = () => prev === '' || /^[(,=:[!&|?{};+\-*%<>~^]$/.test(prev) || /^(return|typeof|case|in|of|delete|void|throw|new|else|do)$/.test(prev);
  const push = (t, v) => { out.push({ t, v }); prev = t === 's' ? 'str' : v; };
  while (i < n) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2); i = i < 0 ? n : i + 2; continue; }
    if (c === '"' || c === "'") {
      let j = i + 1, s = '';
      while (j < n && src[j] !== c) {
        if (src[j] === '\\') { s += esc(src, j); j += escLen(src, j); } else s += src[j++];
      }
      push('s', s); i = j + 1; continue;
    }
    if (c === '`') {
      let j = i + 1, s = '';
      while (j < n && src[j] !== '`') {
        if (src[j] === '\\') { s += esc(src, j); j += escLen(src, j); }
        else if (src[j] === '$' && src[j + 1] === '{') { s += '{x}'; let d = 1; j += 2; while (j < n && d) { if (src[j] === '{') d++; else if (src[j] === '}') d--; j++; } }
        else s += src[j++];
      }
      push('s', s); i = j + 1; continue;
    }
    if (c === '/' && regexOk()) {
      let j = i + 1, cls = false;
      while (j < n && src[j] !== '\n') { if (src[j] === '\\') { j += 2; continue; } if (src[j] === '[') cls = true; else if (src[j] === ']') cls = false; else if (src[j] === '/' && !cls) break; j++; }
      i = j + 1; while (/[a-z]/.test(src[i] || '')) i++; prev = 're'; out.push({ t: 'o', v: 're' }); continue;
    }
    if (/\s/.test(c)) { i++; continue; }
    if (/[A-Za-z_$0-9]/.test(c)) { let j = i; while (j < n && /[A-Za-z_$0-9.]/.test(src[j])) j++; push('o', /^\d/.test(src[i]) ? 'num' : src.slice(i, j)); i = j; continue; }
    push(c === '+' && src[i + 1] !== '+' && src[i + 1] !== '=' ? 'p' : 'o', c); i++;
    if (c === '+' && (src[i] === '+' || src[i] === '=')) i++;
  }
  return out;
}
// every string literal, plus each 'a' + expr + 'b' chain as one template 'a{x}b'
function strings(src) {
  const T = tokens(src), out = [];
  for (let k = 0; k < T.length; k++) {
    if (T[k].t !== 's' || T[k].used) continue;
    const lead = T[k - 1] && T[k - 1].t === 'p' && T[k - 2] && T[k - 2].t !== 's';   // x + ' de 4'
    let tpl = (lead ? '{x}' : '') + T[k].v, j = k + 1, joined = lead;
    while (j < T.length && T[j].t === 'p') {
      // the operand after '+': a string, or a simple expression (names, calls, member access, brackets) up to the next '+'
      if (T[j + 1] && T[j + 1].t === 's') { tpl += T[j + 1].v; T[j + 1].used = true; j += 2; joined = true; continue; }
      let d = 0, m = j + 1;
      for (; m < T.length; m++) {
        const v = T[m].v;
        if (T[m].t === 's' && d === 0) break;
        if ('([{'.includes(v)) d++;
        else if (')]}'.includes(v)) { if (d === 0) break; d--; }
        else if (d === 0 && (T[m].t === 'p' || ',;?:'.includes(v) || v === '=' )) break;
      }
      if (m === j + 1 || !T[m] || T[m].t !== 'p') { if (m > j + 1) { tpl += '{x}'; joined = true; } break; }
      tpl += '{x}'; joined = true; j = m;
    }
    out.push(joined ? tpl.replace(/(\{x\}){2,}/g, '{x}') : T[k].v);
  }
  return out;
}
function escLen(s, j) { const c = s[j + 1]; if (c === 'u') return s[j + 2] === '{' ? s.indexOf('}', j) - j + 1 : 6; if (c === 'x') return 4; return 2; }
function esc(s, j) {
  const c = s[j + 1];
  if (c === 'u') { const h = s[j + 2] === '{' ? s.slice(j + 3, s.indexOf('}', j)) : s.slice(j + 2, j + 6); return String.fromCodePoint(parseInt(h, 16)); }
  if (c === 'x') return String.fromCharCode(parseInt(s.slice(j + 2, j + 4), 16));
  return { n: '\n', t: '\t', r: '', '0': '' }[c] ?? c;
}

/* ---------- which strings count as player-facing Spanish ---------- */
function looksSpanish(s, all) {
  const t = s.trim();
  if (t.length < 2 || !/[A-Za-zÁÉÍÓÚÑáéíóúñ]{2}/.test(t)) return false;
  if (/^[a-z][A-Za-z0-9_]*$/.test(t) && !all) return false;                         // identifiers / keys
  if (/^\[[A-Za-z]/.test(t) || /^ACH\./.test(t)) return false;                     // console tags: '[ACHORADO] …'
  if (/[{};]/.test(t.replace(/\{x\}/g, '')) && /[a-z-]+\s*:\s*[^\s]/.test(t)) return false;   // CSS
  if (/\b(vec[234]|uniform|varying|gl_\w+|texture2D|precision|#define|void main)\b/.test(t)) return false;   // GLSL
  if (/^\s*[.#]?[a-z][\w-]*(\s+[.#]?[a-z][\w-]*)*\s*$/.test(t) && !/[áéíóúñ]/.test(t) && /\b(hide|on|off|dim|small|alt|btn|row|box)\b/.test(t)) return false;   // class lists
  if (/(calc\(|var\(--|translate\(|rotate\(|scale\(|\(pointer|\(prefers-|px\))/.test(t)) return false;
  if (/^[#.]?[a-z][\w-]*([ .>#:[][\w-="'\]]*)*$/.test(t) && /[-#.>[]/.test(t)) return false;   // selectors / class lists
  if (/^(https?:|data:|\.\/|js\/|css\/)|\.(png|js|css|html|mp3|ogg|json)$/.test(t)) return false;
  if (/^[\d\s.]*(px|em|rem|%|deg|ms|s)?\b|rgba?\(|hsla?\(|^#[0-9a-f]{3,8}$|^\d+px /i.test(t) && /\d/.test(t) && !/[a-zñ]{4}/i.test(t.replace(/px|rgba?|hsla?|deg|bold|italic|serif|sans/g, ''))) return false;
  if (/(^|\s)(bold|italic|\d+px)\s.*(serif|sans|mono|Bungee|Silkscreen|Patrick)/.test(t)) return false;  // ctx.font
  if (/^(source-over|lighter|multiply|screen|destination-\w+|source-\w+|middle|alphabetic|center|left|right|top|bottom|round|butt|miter)$/.test(t)) return false;
  if (/^[A-Z0-9_]+$/.test(t) && t.length <= 3) return false;                       // 'OK', 'HP' …
  if (/[<>]\s*\/?\s*[a-z]+[ >]|=\s*["']/.test(t) && /<\/?[a-z]/.test(t)) return false;   // HTML snippets (their text arrives via the DOM)
  if (all) return true;
  // prose: has a space, or Spanish letters/punctuation, or is an all-caps word of 4+ letters (menu labels)
  return /\s/.test(t) || /[áéíóúñÁÉÍÓÚÑ¡¿]/.test(t) || /^[A-ZÁÉÍÓÚÑ]{4,}[!?.]*$/.test(t);
}

// a translation that still has Spanish function words in it is only half done ('+2 points · K para el árbol')
const ES_WORDS = new Set(('de del la las el los un una unos unas y que en con para por al se te tu tus su sus le lo les mi mis ' +
  'es está están hay ya más muy pero como cuando donde aquí allí sí todo toda todos nada otro otra este esta eso esto ' +
  'causa mochila baúl baúles cuarto vida aliento golpes daño arma armas falta tienes puedes vuelve agarra suelta usa').split(' '));
function stillSpanish(r) {
  const words = String(r).replace(/«[^»]*»|arroz con pollo|dulce de leche|ají de gallina|papa a la huancaína/gi, ' ').replace(/\b(Don|Doña|DON|DOÑA|Av|AV|Jr|JR)\.?\s+\S+/g, ' ').match(/[A-Za-zÁÉÍÓÚÑáéíóúñü]+/g) || [];
  return words.some((w, i) => {
    if (!ES_WORDS.has(w.toLowerCase()) || w.length === 1) return false;   // Y / O / E / U are keys
    let j = i + 1; while (/^(de|la|el|del|las|los|le|y)$/i.test(words[j] || '')) j++;   // article chains: 'Buse de la Guerra'
    if (/^(de|la|el|del|las|los|le|y)$/i.test(w) && /^[A-ZÁÉÍÓÚÑ]/.test(words[j] || '')) return false;   // names: 'Parque de la Reserva', 'La Victoria'
    return true;
  });
}

/* ---------- HTML: scripts in order + visible text ---------- */
function pageInfo(html) {
  const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  const body = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, ' ');
  const text = [];
  const noTr = [];
  for (const m of body.matchAll(/>([^<>]+)</g)) text.push(m[1].replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim());
  for (const m of body.matchAll(/\s(?:aria-label|title|placeholder)="([^"]+)"/g)) text.push(m[1]);
  const t = (html.match(/<title>([^<]*)<\/title>/) || [])[1]; if (t) noTr.push(t);   // <title> is not observed
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  return { scripts, text: text.filter(Boolean), inline };
}

/* ---------- the real idioma.js in a sandbox ---------- */
function makeI18n(lang, dictFiles) {
  const win = {
    location: { search: '?lang=' + lang },
    localStorage: { getItem: () => null, setItem() {} },
    document: { readyState: 'complete', documentElement: {}, body: null, head: null, addEventListener() {}, createTreeWalker() {} },
    setTimeout, queueMicrotask: f => f(),
  };
  win.window = win; win.ACH = {};
  const ctx = vm.createContext(win);
  vm.runInContext(fs.readFileSync(path.join(root, 'js/engine/idioma.js'), 'utf8'), ctx);
  for (const f of dictFiles) {
    try { vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f }); }
    catch (e) { /* files that register a dictionary as a side effect of other code (refuerzos.js): pull the add() calls */ }
  }
  return win.ACH.i18n;
}

/* ---------- main ---------- */
// tools/i18n-keep.txt: strings that stay in Spanish on purpose (names, street signs, debug-only messages), one per line
const KEEP = new Set((fs.existsSync(path.join(__dirname, 'i18n-keep.txt')) ? fs.readFileSync(path.join(__dirname, 'i18n-keep.txt'), 'utf8') : '')
  .split('\n').filter(l => l.trim() && !l.startsWith('# ')).map(l => l.replace(/\s+$/, '').trim()));
function main() {
  const all = argv.includes('--all');
  const report = {};
  let missing = 0;
  for (const page of PAGES) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    const info = pageInfo(html);
    const dictFiles = info.scripts.filter(s => /idiomas|^js\/barranco\/refuerzos\.js$/.test(s));
    const src = new Map();   // string → first file it came from
    for (const s of info.text) if (looksSpanish(s, all)) src.has(s) || src.set(s, page);
    for (const code of info.inline) for (const s of strings(code)) if (looksSpanish(s, all)) src.has(s) || src.set(s, page + ' <script>');
    for (const f of info.scripts) {
      if (SKIP_SCRIPT.test(f) || !fs.existsSync(path.join(root, f))) continue;
      for (const s of strings(fs.readFileSync(path.join(root, f), 'utf8'))) if (looksSpanish(s, all)) src.has(s) || src.set(s, f);
    }
    for (const lang of LANGS) {
      const i18n = makeI18n(lang, dictFiles);
      const miss = [], vals = new Set();
      for (const L of ['en', 'ja']) { const d = i18n.dict(L); for (const k in d) vals.add(String(d[k]).trim()); }
      const ok = s => { const r = i18n.tr(s); return r != null && !stillSpanish(r); };   // a key mapped to itself ('Miraflores') counts
      for (const [s, f] of src) {
        if (KEEP.has(s.trim()) || vals.has(s.trim())) continue;
        if (/\{x\}/.test(s) ? (ok(s.replace(/\{x\}/g, '7')) || ok(s.replace(/\{x\}/g, '')) || ok(s.replace(/\{x\}/g, 'X'))) : ok(s)) continue;
        miss.push({ s, f });
      }
      report[page + ' ' + lang] = miss;
      missing += miss.length;
      console.log(`${page.padEnd(17)} ${lang}  ${src.size} strings, ${miss.length} untranslated`);
    }
  }
  const out = opt('--json');
  if (out) fs.writeFileSync(out, JSON.stringify(report, null, 1));
  if (argv.includes('-v') || out == null) {
    const seen = new Set();
    for (const k in report) for (const m of report[k]) { const key = k.split(' ')[1] + '|' + m.s; if (seen.has(key)) continue; seen.add(key); console.log(`  [${k.split(' ')[1]}] ${m.f}: ${JSON.stringify(m.s)}`); }
  }
  process.exit(missing ? 1 : 0);
}
module.exports = { makeI18n, strings, looksSpanish };
if (require.main === module) main();
