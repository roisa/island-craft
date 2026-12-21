// The pieces Baby Mo's lines with a number or a letter in them are made of ("6", "plus", "1", "makes", "7"):
// the voice made them with up to 0.7 s of silence before and after, so a sum played piece by piece sounded slow
// and broken ("six … plus … one …"). This cuts the silence before and after each piece down to a breath, in place
// (public/voice/game-*.mp3), so the pieces run together like one sentence. Safe to run again (a trimmed clip
// stays as it is). Needs ffmpeg. Run it after merging a voice-clips branch that brought new pieces:
//   npx vite-node tools/voice/trim-pieces.mjs
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { VOICE_PIECES, voiceKey } from '../../src/game/voicekey';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const MAN = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/game/voice-manifest.game.json'), 'utf8'));
/** silence kept before and after the voice (seconds) */
const KEEP = 0.04;
const ff = args => spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-y', ...args], { encoding: 'utf8' });
const dur = f => Number((ff(['-i', f, '-f', 'null', '-']).stderr.match(/time=(\d+):(\d+):([\d.]+)/g) || []).pop()?.replace(/time=(\d+):(\d+):([\d.]+)/, (_, h, m, s) => String(+h * 3600 + +m * 60 + +s)) ?? 0);
const cut = `silenceremove=start_periods=1:start_threshold=-42dB:start_silence=${KEEP},areverse,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=${KEEP},areverse`;
let done = 0, saved = 0;
const files = new Set();
for (const [idT, enT] of VOICE_PIECES) for (const [lang, t] of [['id', idT], ['en', enT]]) { const f = MAN[voiceKey(t, lang)]; if (f) files.add(f); }
for (const f of files) {
  const src = path.join(ROOT, 'public/voice', f), tmp = src + '.tmp.mp3';
  const before = dur(src);
  const r = ff(['-i', src, '-af', cut, '-ac', '1', '-ar', '24000', '-b:a', '32k', tmp]);
  const after = r.status === 0 ? dur(tmp) : 0;
  // (kept only when it really is shorter and still has a voice in it)
  if (after > 0.12 && before - after > 0.05) { fs.renameSync(tmp, src); done++; saved += before - after; } else fs.rmSync(tmp, { force: true });
}
console.log(`${done} of ${files.size} pieces trimmed (${saved.toFixed(1)} s of silence cut)`);
