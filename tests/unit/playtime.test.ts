import { describe, it, expect } from 'vitest';
import { sayMinutes, playLine, playLines } from '../../src/game/playtime';

describe('play time lines (each one can have a clip in Baby Mo’s voice)', () => {
  it('says the minutes exactly up to 10, then in steps of 5 (rounded up)', () => {
    expect(sayMinutes(61)).toBe(2);
    expect(sayMinutes(600)).toBe(10);
    expect(sayMinutes(601)).toBe(15);
    expect(sayMinutes(3600)).toBe(60);
    expect(sayMinutes(3540)).toBe(60);
  });
  it('every line the game can say is in the list for the clips', () => {
    const all = new Set(playLines().flat());
    for (let rem = 1; rem <= 4 * 3600; rem += 7) for (const start of [true, false]) for (const t of playLine(rem, start)) expect(all.has(t)).toBe(true);
  });
});
