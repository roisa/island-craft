// The Iqro syllable clips (ba, bi, bu, ban, bin, bun, baa, bii, buu …) came from the Baby Mo app with up to 0.9 s
// of silence before the voice. On an iPad that, plus the device's own start-up delay, felt like a silent button:
// a child tapped "bun", heard nothing for a second, tapped again (which starts it over) and gave up. This cuts the
// silence before and after each syllable down to a breath, in place (public/voice/*.mp3). Safe to run again (a
// trimmed clip stays as it is). Needs ffmpeg. Run it after merging a voice-clips branch with new syllables:
//   npx vite-node tools/voice/trim-syllables.mjs
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { clipFor } from '../../src/game/audio';
import { syll } from '../../src/game/iqro';
import { LETTERS } from '../../src/world/blocks';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
/** silence kept before and after the voice (seconds) */
const KEEP = 0.05;
const ff = args => spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-y', ...args], { encoding: 'utf8' });
const probe = f => spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration,bit_rate', '-of', 'csv=p=0', f], { encoding: 'utf8' }).stdout.trim().split(',').map(Number);
const cut = `silenceremove=start_periods=1:start_threshold=-42dB:start_silence=${KEEP},areverse,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=${KEEP},areverse`;

// every syllable a child can tap: the letter cards (a i u, long vowels, tanwin) and the Iqro lessons (the same set)
const files = new Set();
for (let l = 0; l < LETTERS.length; l++) for (const m of ['a', 'i', 'u', 'an', 'in', 'un', 'aa', 'ii', 'uu']) {
  const s = syll(l, m), u = clipFor(s.ar, 'ar', s.lat);
  if (u) files.add(u.replace(/^voice\//, ''));
}
let done = 0, saved = 0;
for (const f of files) {
  const src = path.join(ROOT, 'public/voice', f), tmp = src + '.tmp.mp3';
  const [before, rate] = probe(src);
  const r = ff(['-i', src, '-af', cut, '-ac', '1', '-ar', '24000', '-b:a', (rate >= 48000 ? 64 : 32) + 'k', tmp]);
  const after = r.status === 0 ? probe(tmp)[0] : 0;
  // (kept only when it really is shorter and still has a voice in it)
  if (after > 0.15 && before - after > 0.08) { fs.renameSync(tmp, src); done++; saved += before - after; } else fs.rmSync(tmp, { force: true });
}
console.log(`${done} of ${files.size} syllables trimmed (${saved.toFixed(1)} s of silence cut)`);
