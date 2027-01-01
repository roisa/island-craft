// "Today I learned": what changed since the start of today, for the goodnight screen and the grown-ups panel.
// At the first moment of each day a snapshot of the counts is kept (stats.dayStart); today's card is the
// difference. Only things that went up are shown, most important first.
import type { Stats } from '../content';
import type { T2 } from '../i18n';
import { learnedSurahs } from './iqroquest';

export interface DayStart { day: string; letters: number[]; v: Record<string, number>; surahs: string[] }

/** the counts that make up the card (each a number that only grows) */
export function counts(s: Stats, questsDone: number): Record<string, number> {
  return {
    quiz: s.quiz || 0, words: s.words || 0, iqro: s.iqro?.n ?? 0,
    prayed: (s.prayedReal || 0) + (s.jamaah || 0),
    deeds: (s.gave || 0) + (s.planted || 0) + (s.iftar || 0),
    quests: questsDone, water: s.water || 0,
  };
}

/** keep today's starting point (once a day); true when a new day began */
export function markDay(s: Stats & { dayStart?: DayStart }, day: string, questsDone: number): boolean {
  if (s.dayStart?.day === day) return false;
  s.dayStart = { day, letters: s.letters.slice(), v: counts(s, questsDone), surahs: learnedSurahs(s.iqro?.stars).map(x => x.name) };
  return true;
}

export interface TodayLine { icon: string; text: T2; ar?: string[] }

/** today's lines: new letters (with the letters themselves), surahs, Iqro, quiz, words, prayers, good deeds, quests */
export function todayLines(s: Stats & { dayStart?: DayStart }, questsDone: number, glyph: (i: number) => string): TodayLine[] {
  const st = s.dayStart; if (!st) return [];
  const now = counts(s, questsDone), d = (k: string) => Math.max(0, (now[k] ?? 0) - (st.v[k] ?? 0));
  const out: TodayLine[] = [];
  const newL = s.letters.filter(i => !st.letters.includes(i));
  if (newL.length) out.push({ icon: '🔤', text: [`${newL.length} huruf baru`, `${newL.length} new letter${newL.length > 1 ? 's' : ''}`], ar: newL.map(glyph) });
  const newS = learnedSurahs(s.iqro?.stars).map(x => x.name).filter(n => !st.surahs.includes(n));
  if (newS.length) out.push({ icon: '🕋', text: [`Surat ${newS.join(', ')}`, `Surah ${newS.join(', ')}`] });
  const n = (k: string, icon: string, id: (x: number) => string, en: (x: number) => string) => { const x = d(k); if (x) out.push({ icon, text: [id(x), en(x)] }); };
  n('iqro', '📖', x => `${x} pelajaran Iqro`, x => `${x} Iqro lesson${x > 1 ? 's' : ''}`);
  n('quiz', '🎯', x => `${x} jawaban tebak huruf benar`, x => `${x} letter quiz answer${x > 1 ? 's' : ''} right`);
  n('words', '🧩', x => `${x} kata disusun`, x => `${x} word${x > 1 ? 's' : ''} built`);
  n('prayed', '🤲', x => `${x} kali sholat`, x => `prayed ${x} time${x > 1 ? 's' : ''}`);
  n('deeds', '💚', x => `${x} kebaikan`, x => `${x} good deed${x > 1 ? 's' : ''}`);
  n('quests', '🏆', x => `${x} misi selesai`, x => `${x} quest${x > 1 ? 's' : ''} done`);
  n('water', '💧', x => `${x} gelas air`, x => `${x} glass${x > 1 ? 'es' : ''} of water`);
  return out;
}
