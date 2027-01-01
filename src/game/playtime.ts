// What Baby Mo says about today's play time. The minutes are said in steps (every minute up to 10, then every
// 5), so each line can have a clip in Baby Mo's voice (tools/voice/molines.mjs makes the list from playLines).

/** the minutes Baby Mo says for `rem` seconds left: exact up to 10, then rounded up to the next 5 */
export function sayMinutes(rem: number): number {
  const m = Math.max(1, Math.ceil(rem / 60));
  return m <= 10 ? m : Math.ceil(m / 5) * 5;
}

/** [Indonesian, English]: the line at the start of play (`start`) or later on; `rem` in seconds */
export function playLine(rem: number, start: boolean): [string, string] {
  const m = sayMinutes(rem);
  if (rem <= 60) return ['Sebentar lagi waktunya tidur 🌙 Yuk bersiap!', 'It’s nearly bedtime 🌙 Let’s get ready!'];
  if (start) return [`Hari ini kita bisa main <b>${m} menit</b> ☀️ Lihat matahari di dekat jam: kalau sudah berubah jadi bulan 🌙, waktunya kita istirahat.`, `Today we can play for <b>${m} minutes</b> ☀️ Watch the sun by the clock: when it turns into a moon 🌙, it’s time for us to rest.`];
  return [`Kita masih bisa main <b>${m} menit</b> lagi hari ini ${rem <= 600 ? '🌙' : '☀️'} Kalau mataharinya sudah jadi bulan, waktunya tidur.`, `We can still play for <b>${m} more minutes</b> today ${rem <= 600 ? '🌙' : '☀️'} When the sun turns into the moon, it’s bedtime.`];
}

/** every play-time line the game can say (up to 4 hours left), for the voice clips */
export function playLines(): [string, string][] {
  const out: [string, string][] = [];
  const mins = new Set<number>();
  for (let s = 61; s <= 4 * 3600; s += 30) mins.add(sayMinutes(s));
  out.push(playLine(30, false));
  for (const m of mins) out.push(playLine(m * 60, true), playLine(m * 60, false));
  return out;
}
