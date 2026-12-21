// Sky City's walkers go round square street loops between the towers.
import { describe, it, expect } from 'vitest';
import { onLoop } from '../../src/game/skyfolk';

describe('Sky City walkers', () => {
  it('stay on their loop, all the way round and back to the start', () => {
    for (const r of [14, 27]) {
      for (let s = 0; s < 8 * r; s += 0.7) {
        const [x, z] = onLoop(r, s);
        expect(Math.max(Math.abs(x), Math.abs(z))).toBeCloseTo(r, 5);
      }
      expect(onLoop(r, 8 * r)).toEqual(onLoop(r, 0));
      expect(onLoop(r, -1)).toEqual(onLoop(r, 8 * r - 1)); // (walking the other way)
    }
  });
  it('the loops miss the towers (towers are 8 wide, 7 and 21 blocks out)', () => {
    const towerSpan = (c: number) => [c - 4, c + 3];
    for (const r of [14, 27]) for (const c of [-21, -7, 7, 21]) { const [a, b] = towerSpan(c); expect(r < a || r > b).toBe(true); expect(-r < a || -r > b).toBe(true); }
  });
});
