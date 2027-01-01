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
//    count the game can say);
//  - everything else read aloud: the conversations (ui.dialog: its text, not its buttons), cards and call-outs
//    (Speech.talk, ui.speak), the lost animals' lines, the wudu/sholat picture guides, landmark and star facts,
//    the deed hadiths, the bedtime stories, the tennis score calls and the keepy-uppy count (1-20).
import fs from 'fs';
import { voiceKey, sentences, VOICE_PIECES } from '../../src/game/voicekey';
import { playLines } from '../../src/game/playtime';
import * as EN from '../../src/game/english';
import { hourWords } from '../../src/game/clock';
import { B, I, nameOf } from '../../src/world/blocks';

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
  const add = (idT, enT, g, word = false) => {
    for (const [lang, txt] of [['id', idT], ['en', enT]]) {
      if (txt == null) continue;
      // a ${…} right before a line break ends a sentence when the game fills it in ("Meow… I'm lost. <br>Will you help me?")
      const t0 = unesc(txt).replace(/<span data-mute>[\s\S]*?<\/span>/g, '').replace(/\$\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}(?=\s*<br>)/g, '$$. ');
      for (const t of sentences(t0, lang)) {
      if (/[{}`$]/.test(t)) continue; // (a sentence with a name or a number in it: the device reads it)
      if (!word && !/\s/.test(t.trim()) && !/[!?…]$/.test(t.trim())) continue; // (a lone word: a piece of a line, not a line)
      const k = voiceKey(t, lang);
      if (k.startsWith('ar|') || seen.has(k) || skip(k)) continue;
      seen.add(k); out.push({ lang, t, k, g });
      }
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
    // (an HTML attribute in a line's text, class="…", is not a variable to follow)
    for (const m of code.replace(/\b[\w-]+="[^"]*"/g, ' ').matchAll(/\b([A-Za-z_]\w*)\b(\s*\()?/g)) {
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
    // everything else the game reads aloud in Baby Mo's voice: conversations (ui.dialog), cards and call-outs
    // (Speech.talk, ui.speak) — the text only, not the buttons
    for (const m of src.matchAll(/\b(?:ui|this|Speech)\.(?:dialog|talk|speak)\(/g)) {
      if (f.endsWith('game/audio.ts')) break;
      let code = spanFrom(src, m.index + m[0].length);
      if (m[0].includes('dialog')) code = code.replace(/\bbuttons\s*:\s*\[[\s\S]*$/, '').replace(/\bwho\s*:[^,]*,/, '');
      take(src, code, m.index, 2, new Set());
      // English call-outs written as they are ('In!', 'Goal!')
      if (/^\s*'/.test(code) || /\?\s*'/.test(code)) for (const q of code.matchAll(new RegExp(STR, 'g'))) if (/[!?.…]$/.test(q[1]) && !/^(id|en)$/.test(q[1])) add(null, q[1], G, true);
    }
    // the lost animals' lines, the picture guides, landmark and star facts, the deed hadiths
    if (/game\/(sanctuary|tutorials|moon|amal)\.ts$|world\/landmarks\.ts$/.test(f))
      for (const m of src.matchAll(new RegExp('\\b(say|fact|hadith|name)\\s*:\\s*\\[\\s*' + STR + '\\s*,\\s*' + STR + '\\s*\\]', 'g'))) {
        if (m[1] === 'name') { if (!/(tutorials|moon)\.ts$|landmarks\.ts$/.test(f)) continue; add(m[2].replace(/[.!?…]*$/, '.'), m[3].replace(/[.!?…]*$/, '.'), G, true); }
        else add(m[2], m[3], G);
      }
    // the Mini Stadium: the penalty school's steps and the skills show (step(n, title, say) / title(a, b, say): the
    // title is only shown, the last pair is said) and the football facts between penalties
    if (f.endsWith('game/stadium.ts')) {
      for (const m of src.matchAll(/\b(?:step|title)\(/g)) { const ps = [...spanFrom(src, m.index + m[0].length).matchAll(ARR)]; const l = ps[ps.length - 1]; if (l) add(l[1], l[2], G); }
      const a = src.indexOf('export const FACTS'); if (a >= 0) for (const m of spanFrom(src, src.indexOf('[', src.indexOf('=', a)) + 1, ']').matchAll(ARR)) add(m[1], m[2], G);
    }
    // the bedtime stories: every page and its lesson
    if (f.endsWith('src/content.ts')) { const a = src.indexOf('export const STORIES'); for (const m of src.slice(a).matchAll(ARR)) add(m[1], m[2], 'Cerita · Stories'); }
    // the quests, as the quest card's 🔊 reads them: the title (a sentence of its own), then the description
    if (f.endsWith('src/content.ts')) {
      const a = src.indexOf('export const QUESTS'), q = src.slice(a, src.indexOf('\n];', a));
      for (const m of q.matchAll(new RegExp('title:\\s*\\[\\s*' + STR + '\\s*,\\s*' + STR + '\\s*\\]', 'g'))) add(m[1].replace(/[.!?…]*$/, '.'), m[2].replace(/[.!?…]*$/, '.'), 'Misi · Quests', true);
      for (const m of q.matchAll(new RegExp('desc:\\s*\\[\\s*' + STR + '\\s*,\\s*' + STR + '\\s*\\]', 'g'))) add(m[1], m[2], 'Misi · Quests');
    }
    // tennis score calls ('Fifteen, love!', 'Deuce!')
    if (f.endsWith('game/tennis.ts')) {
      for (const m of src.matchAll(new RegExp('\\bcall:\\s*' + STR, 'g'))) add(null, m[1], G, true);
      const C = ['love', 'fifteen', 'thirty', 'forty'], up = x => x[0].toUpperCase() + x.slice(1);
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) add(null, up(a === b ? (a ? `${C[a]} all!` : 'love all!') : `${C[a]}, ${C[b]}!`), G, true);
    }
    // keepy-uppy counting, 1 to 20
    if (f.endsWith('game/stadium.ts')) {
      const words = n => [...(src.match(new RegExp('const ' + n + '\\s*=\\s*\\[([^\\]]*)\\]')) || ['', ''])[1].matchAll(/'([^']*)'/g)].map(x => x[1]);
      const ID = words('NUM_ID'), EN = words('NUM_EN');
      for (let n = 1; n < Math.min(ID.length, EN.length); n++) add(ID[n], EN[n], G, true);
    }
  }
  // the English words (always said in English): each word, its sentence ("Cat! The cat says meow."), counting
  // ("Three apples!"), fruit trees, the phrase of the day, greetings and replies, and every item's name
  const W = 'English · words';
  const word = w => { if (!w) return; add(null, w.en, W, true); if (w.say) add(null, w.say, W, true); };
  for (const k of ['PRAISE', 'ANIMAL_WORDS', 'FRUIT_WORDS', 'COLOR_WORDS', 'NUMBER_WORDS', 'BODY_WORDS', 'WEATHER_WORDS', 'ACTION_WORDS', 'PHRASES', 'GREETS']) for (const w of Object.values(EN[k])) word(w);
  for (const r of EN.REPLIES) { word(r.me); word(r.back); }
  // the sea creatures' English words (their word card, when you meet one): read from the source, sealife.ts needs a browser
  { const sl = fs.readFileSync('src/game/sealife.ts', 'utf8'); for (const m of sl.matchAll(/word:\s*\{\s*en:\s*'([^']+)'(?:[^}]*?say:\s*'([^']+)')?/g)) word({ en: m[1], say: m[2] }); }
  for (const key of new Set(Object.values(EN.FRUIT_BLOCK))) if (EN.FRUIT_WORDS[key]) word(EN.treeWord(key));
  for (const id of Object.keys(EN.COUNTABLE)) for (let n = 2; n <= 10; n++) word(EN.countWord(n, +id));
  for (const id of [...Object.values(B), ...Object.values(I)].filter(v => typeof v === 'number')) {
    const en = (nameOf(id)?.[1] || '').replace(/\s*\(.*\)\s*/, '');
    if (en) add(null, en + '!', W, true);
  }
  add(null, 'Well done!', W, true);
  // lines with a part that has only a few values, written out for each: the prayer time card (the five prayers)
  // and the level-up card (levels 2 to 30)
  const ui = SRC.get('src/ui.ts') || '';
  const PN = [...(SRC.get('src/game/prayer.ts') || '').matchAll(/\b(?:fajr|dhuhr|asr|maghrib|isha): \['([^']+)', '([^']+)'\]/g)].map(m => [m[1], m[2]]);
  const ph = ui.indexOf('  prayHold('), phEnd = ui.indexOf('\n  }', ph);
  for (const m of ui.slice(ph, phEnd).matchAll(TPAIR)) for (const [a, b] of PN) add(m[1].replaceAll('${name}', a), m[2].replaceAll('${name}', b), G);
  for (const m of ui.matchAll(TPAIR)) if (m[1].includes('<b>${prayer}</b>')) for (const [a, b] of PN) add(m[1].replaceAll('${prayer}', a), m[2].replaceAll('${prayer}', b), G);
  for (const m of ui.matchAll(TPAIR)) if (m[1].includes('${lv}') && !/\$\{(?!lv\})/.test(m[1] + m[2])) for (let lv = 2; lv <= 30; lv++) add(m[1].replaceAll('${lv}', lv), m[2].replaceAll('${lv}', lv), G);
  // the farm: what Baby Mo says there, written out for each of the six animals (their names are fixed), each count
  // of hungry animals (1 to 6), and the coin amounts (constants)
  {
    const fm = SRC.get('src/game/farm.ts') || '';
    const names = [...fm.matchAll(/kind: '\w+', name: '([^']+)'/g)].map(m => m[1]);
    const num = k => +(fm.match(new RegExp('\\b' + k + ' = (\\d+)')) || [])[1];
    const fill = (t, name, n) => t.replaceAll('${f.name}', name).replaceAll('${n}', n).replaceAll('${ALL_FED_COINS}', num('ALL_FED_COINS')).replaceAll('${FEED_COINS}', num('FEED_COINS'));
    for (let at = fm.indexOf('g.ui.say('); at >= 0; at = fm.indexOf('g.ui.say(', at + 1)) {
      const call = spanFrom(fm, at + 'g.ui.say('.length);
      for (const m of call.matchAll(TPAIR)) {
        const many = names.length && m[1].includes('${f.name}') ? names : [''];
        for (const name of many) for (let n = m[1].includes('${n}') && call.includes('n === 1') ? 2 : 1; n <= (m[1].includes('${n}') ? 6 : 1); n++) { // (one hungry animal has its own line)
          const a = fill(m[1], name, n), b = fill(m[2], name, n);
          if (!/\$\{/.test(a + b)) add(a, b, G);
        }
      }
    }
  }
  // the big races, at their times ("The big race is at 4 in the afternoon!")
  const rt = fs.readFileSync('src/game/race.ts', 'utf8').match(/RACE_TIMES\s*=\s*\[([^\]]*)\]/);
  for (const h of (rt ? rt[1].split(',').map(Number) : [])) { const [a, b] = hourWords(h); add(`Balapan besar ${a}!`, `The big race is at ${b}!`, G, true); }
  // the pieces of the lines with a number or a letter in them ("6 plus 1 makes 7!"), each its own clip
  // (pushed as they are: a one-digit number is shorter than a sentence)
  for (const [idT, enT] of VOICE_PIECES) for (const [lang, t] of [['id', idT], ['en', enT]]) { const k = voiceKey(t, lang); if (!seen.has(k) && !skip(k)) { seen.add(k); out.push({ lang, t, k, g: G }); } }
  // the play time, for every minute count the game says
  for (const [idT, enT] of playLines()) add(idT, enT, G);
  return out;
}
