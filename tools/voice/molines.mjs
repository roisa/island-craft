// Baby Mo's guidance: every line he says with fixed wording (the tutorial steps, prayer times, game instructions…),
// sentence by sentence, in Indonesian and English. Used by the recording page (build-rekam-data.mjs: lines to
// record) and by the Cloud Shell generator (missing.mjs -> gen.py: lines to make in Baby Mo's app voice).
// A line plays from clips sentence by sentence (src/game/audio.ts talk); a sentence with no clip (a name or a
// number that changes) is read by the device.
//
// Where the lines come from, for each `ui.say(…)` in the game:
//  - the tr('…', '…') pairs written in the call, over as many code lines as it takes (a ternary picks one);
//  - the fixed sentences of a tr(`…${x}…`, `…`) template (the sentences with ${…} change, so they're left out);
//  - the lists the call reads from: a name used in it (`lines`, `TIPS`, `f = FACTS[…]`…) is followed to where it
//    is set in the same file, and its ['…', '…'] pairs are taken (two steps deep);
//  - a method it calls (`this.moLine()`, `g.playLeftLine(true)`) is followed into its body, in any file;
//  - the weather's `say: […]` lines, and every play-time line (playLines in src/game/playtime.ts: one per minute
//    count the game can say).
import fs from 'fs';
import { voiceKey, sentences } from '../../src/game/voicekey';
import { playLines } from '../../src/game/playtime';

const STR = "'((?:[^'\\\\]|\\\\.)*)'";
const TSTR = '`((?:[^`\\\\]|\\\\.)*)`';
const PAIR = new RegExp('tr\\(\\s*' + STR + '\\s*,\\s*' + STR + '\\s*\\)', 'g');
const TPAIR = new RegExp('tr\\(\\s*' + TSTR + '\\s*,\\s*' + TSTR + '\\s*\\)', 'g');
const ARR = new RegExp('\\[\\s*' + STR + '\\s*,\\s*' + STR + '\\s*\\]', 'g'); // (each ['id', 'en'] pair)
const SAYF = new RegExp('\\bsay:\\s*\\[\\s*' + STR + '\\s*,\\s*' + STR + '\\s*\\]', 'g');
const unesc = x => x.replace(/\\(.)/g, '$1');
const KW = new Set('tr t2 g this ui say const let if else return true false null undefined new Math floor random length ok idea alright prio'.split(' '));

/** from `open` (an index just after an opening bracket) to its closing bracket, skipping strings */
function spanFrom(src, open, close = ')') {
  const pairs = { '(': ')', '[': ']', '{': '}' }, stack = [close];
  for (let i = open; i < src.length; i++) {
    const c = src[i];
    if (c === "'" || c === '"' || c === '`') { for (i++; i < src.length && src[i] !== c; i++) if (src[i] === '\\') i++; continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (pairs[c]) stack.push(pairs[c]);
    else if (c === stack[stack.length - 1]) { stack.pop(); if (!stack.length) return src.slice(open, i); }
  }
  return src.slice(open);
}
/** the value a name is set to, closest before `at`: `const x = …;`, `let x = …`, or `x: […]` */
function initOf(src, name, at) {
  const re = new RegExp('(?:\\b(?:const|let|var)\\s+' + name + '\\b[^=]*=|\\b' + name + '\\s*=(?!=))', 'g');
  let best = -1, m;
  while ((m = re.exec(src))) { if (m.index > at && best >= 0) break; best = m.index + m[0].length; }
  if (best < 0) return '';
  // to the end of the statement: the first ; or newline outside brackets
  let depth = 0;
  for (let i = best; i < src.length; i++) {
    const c = src[i];
    if (c === "'" || c === '"' || c === '`') { for (i++; i < src.length && src[i] !== c; i++) if (src[i] === '\\') i++; continue; }
    if ('([{'.includes(c)) depth++; else if (')]}'.includes(c)) depth--;
    if (depth <= 0 && (c === ';' || (c === '\n' && depth === 0))) return src.slice(best, i);
    if (depth < 0) return src.slice(best, i);
  }
  return src.slice(best);
}

/** [{ lang: 'id' | 'en', t: sentence, k: voice key, g: group }], tutorial first; `skip(k)` leaves out lines that have a clip */
export function moLines(skip = () => false) {
  const files = [];
  const walk = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = d + '/' + f.name; if (f.isDirectory()) walk(p); else if (/\.ts$/.test(f.name)) files.push(p); } };
  walk('src');
  files.sort((a, b) => (b.endsWith('game/kid.ts') ? 1 : 0) - (a.endsWith('game/kid.ts') ? 1 : 0) || a.localeCompare(b));
  const SRC = new Map(files.map(f => [f, fs.readFileSync(f, 'utf8')]));
  const seen = new Set(), out = [];
  const add = (idT, enT, g) => {
    for (const [lang, txt] of [['id', idT], ['en', enT]]) for (const t of sentences(unesc(txt), lang)) {
      if (/[{}`$]/.test(t)) continue; // (a sentence with a name or a number in it: the device reads it)
      if (!/\s/.test(t.trim()) && !/[!?…]$/.test(t.trim())) continue; // (a lone word: a piece of a line, not a line)
      const k = voiceKey(t, lang);
      if (k.startsWith('ar|') || seen.has(k) || skip(k)) continue;
      seen.add(k); out.push({ lang, t, k, g });
    }
  };
  // a method's body, by name, in any file (`  name(…) {`)
  const methods = new Map();
  for (const [f, src] of SRC) for (const m of src.matchAll(/^ {2}(?:private |public |static |async )*(\w+)\([^)\n]*\)[^{\n;]*\{/gm)) {
    if (!methods.has(m[1])) methods.set(m[1], [f, spanFrom(src, m.index + m[0].length, '}')]);
  }
  const G = 'Panduan Mo · Mo’s guidance';
  /** the lines in a stretch of code: pairs written there, and the lists and methods it uses */
  const take = (src, code, at, depth, done) => {
    for (const m of code.matchAll(PAIR)) add(m[1], m[2], G);
    for (const m of code.matchAll(TPAIR)) add(m[1], m[2], G);
    if (depth <= 0) return;
    for (const m of code.matchAll(ARR)) add(m[1], m[2], G);
    for (const m of code.matchAll(/\b([A-Za-z_]\w*)\b(\s*\()?/g)) {
      const [, name, call] = m;
      if (KW.has(name) || done.has(name)) continue;
      done.add(name);
      if (call && methods.has(name)) { const [mf, body] = methods.get(name); take(SRC.get(mf), body, 0, depth - 1, done); continue; }
      const init = initOf(src, name, at);
      if (init) { for (const p of init.matchAll(ARR)) add(p[1], p[2], G); take(src, init, at, depth - 1, done); }
    }
  };
  for (const [f, src] of SRC) {
    if (f.endsWith('game/kid.ts')) { const a = src.indexOf('const STEPS'), b = src.indexOf('];', a); for (const m of src.slice(a, b).matchAll(ARR)) add(m[1], m[2], 'Tutorial · rekam dulu / record first'); }
    // a line Baby Mo says: ui.say(…) (and the ui's own this.say(…)); not Speech.say, which reads Arabic
    const re = f.endsWith('/ui.ts') ? /\b(?:ui|this)\.say\(/g : /\bui\.say\(/g;
    for (const m of src.matchAll(re)) take(src, spanFrom(src, m.index + m[0].length), m.index, 2, new Set());
    if (f.endsWith('game/weather.ts')) for (const m of src.matchAll(SAYF)) add(m[1], m[2], G);
  }
  // the play time, for every minute count the game says
  for (const [idT, enT] of playLines()) add(idT, enT, G);
  return out;
}
