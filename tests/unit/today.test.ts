import { describe, it, expect } from 'vitest';
import { markDay, todayLines } from '../../src/game/today';
import { newStats } from '../../src/content';

const fresh = () => newStats() as any;
const g = (i: number) => 'L' + i;

describe('today I learned', () => {
  it('keeps a starting point once a day, and shows only what went up since', () => {
    const s = fresh(); s.letters = [0, 1]; s.quiz = 4;
    expect(markDay(s, 'day 1', 2)).toBe(true);
    expect(markDay(s, 'day 1', 9)).toBe(false); // (same day: the start stays)
    expect(todayLines(s, 2, g)).toEqual([]);
    s.letters.push(5, 6); s.quiz = 7; s.jamaah = 1; s.prayedReal = 1;
    const t = todayLines(s, 3, g);
    expect(t[0]).toEqual({ icon: '🔤', text: ['2 huruf baru', '2 new letters'], ar: ['L5', 'L6'] });
    expect(t.map(x => x.icon)).toEqual(['🔤', '🎯', '🤲', '🏆']);
    expect(t.find(x => x.icon === '🤲')!.text[1]).toBe('prayed 2 times');
    expect(t.find(x => x.icon === '🏆')!.text[1]).toBe('1 quest done');
  });
  it('starts again on a new day', () => {
    const s = fresh(); markDay(s, 'day 1', 0); s.quiz = 3;
    expect(todayLines(s, 0, g).length).toBe(1);
    expect(markDay(s, 'day 2', 0)).toBe(true);
    expect(todayLines(s, 0, g)).toEqual([]);
  });
  it('has nothing to show before the first snapshot', () => {
    expect(todayLines(fresh(), 0, g)).toEqual([]);
  });
});
