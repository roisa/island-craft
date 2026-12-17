// The Arabic lines the game says that don't have a recorded clip yet (they're read by the device
// for now): Iqro syllables with tanwin and long vowels, the Iqro words, the ayat and the du'a.
//   npx vite-node tools/voice/missing.mjs > tools/voice/missing.tsv
// tools/voice/cloudshell.sh makes the clips (same voice as the Baby Mo app) into public/voice/game-*.mp3
// and src/game/voice-manifest.game.json (the ayat too, until a reciter's recording replaces them).
import { voiceKey, spellings, spoken } from '../../src/game/voicekey';
import { lessons, WORDS, SURAHS } from '../../src/game/iqro';
import { DUAS } from '../../src/content';
import { LETTERS } from '../../src/world/blocks';
import { DZIKIR } from '../../src/game/phrases';
import { moLines } from './molines.mjs';
import fs from 'fs';
const M = JSON.parse(fs.readFileSync(new URL('../../src/game/voice-manifest.json', import.meta.url), 'utf8'));
const rows = new Map();
const G = (() => { try { return JSON.parse(fs.readFileSync(new URL('../../src/game/voice-manifest.game.json', import.meta.url), 'utf8')); } catch { return {}; } })();
// (an app clip marked broken in voice-manifest.fix.json doesn't count: it's near-silent)
const FIX = (() => { try { return JSON.parse(fs.readFileSync(new URL('../../src/game/voice-manifest.fix.json', import.meta.url), 'utf8')); } catch { return {}; } })();
const has = k => (M[k] && FIX[k] !== '') || G[k];
const want = (kind, ar, lat) => { if (!spellings(ar).some(t => has(voiceKey(t, 'ar'))) && !rows.has(ar)) rows.set(ar, [kind, ar, lat, voiceKey(ar, 'ar')]); };
// the letters with their vowel marks (the letter cards' a / i / u buttons), and the Iqro syllables
for (const [i, L] of LETTERS.entries()) ['َ', 'ِ', 'ُ'].forEach((m, k) => { const v = 'aiu'[k]; want('syllable', i === 0 ? ['أَ', 'إِ', 'أُ'][k] : L.g + m, i === 0 ? v : L.lat === "'" ? "'" + v : L.lat + v); });
// (and the card's "More" row: long vowels and tanwin)
for (const [i, L] of LETTERS.entries()) if (i) { const b = L.lat === "'" ? "'" : L.lat; [['َا', 'aa'], ['ِي', 'ii'], ['ُو', 'uu'], ['ً', 'an'], ['ٍ', 'in'], ['ٌ', 'un']].forEach(([m, v]) => want('syllable', L.g + m, b + v)); }
for (const l of lessons()) if (l.kind === 'syll') for (const s of l.items) want('syllable', s.ar, s.lat);
for (const w of WORDS) want('word', w.ar, w.lat.replace(/-/g, ''));
// the good words Baby Mo says (Alhamdulillah, Barakallahu fik, Tawakkaltu ‘alallah…)
for (const d of Object.values(DZIKIR)) want('phrase', d.ar, d.say);
for (const s of SURAHS) s.ayat.forEach((a, i) => want(`ayah ${s.name} ${i + 1}`, a.ar, a.lat));
for (const [id, d] of Object.entries(DUAS)) want(`dua ${id}`, d.ar, d.lat ?? '');
// Baby Mo's guidance in Indonesian and English (made with the app's id-ID / en-US voice; a recording wins)
// the text the voice is made from: symbols and emoji left out, as the device voice does (☰ → 👕 aren't said)
const sayable = t => t.replace(/<[^>]+>/g, ' ').replace(/[^\p{L}\p{N}\s,.!?'’‘()-]/gu, '').replace(/\s+/g, ' ').replace(/\s+([,.!?)])/g, '$1').replace(/^[\s,.]+/, '').trim();
const REC = (() => { try { return JSON.parse(fs.readFileSync(new URL('../../src/game/voice-manifest.rec.json', import.meta.url), 'utf8')); } catch { return {}; } })();
for (const L of moLines(k => has(k) || REC[k])) rows.set(L.k, ['mo-' + L.lang, sayable(spoken(L.t, L.lang)), '', L.k]); // (the key keeps ﷺ; the voice says it in words)
console.log('kind\tarabic\tlatin\tkey');
for (const r of rows.values()) console.log(r.join('\t'));
console.error(`${rows.size} lines without a clip`);
