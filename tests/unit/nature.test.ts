import { describe, it, expect } from 'vitest';
import { PRINT_GROUND, PUFF_GROUND, PRINT_LIFE, MAX_PRINTS, rippleSize } from '../../src/game/nature';
import { B } from '../../src/world/blocks';

describe('nature', () => {
  it('footprints stay in sand and snow (not on grass or stone), for a while, and not too many', () => {
    expect(PRINT_GROUND[B.SAND]).toBeDefined(); expect(PRINT_GROUND[B.SNOW]).toBeDefined();
    expect(PRINT_GROUND[B.GRASS]).toBeUndefined(); expect(PRINT_GROUND[B.STONE]).toBeUndefined();
    expect(PUFF_GROUND[B.SAND]).toBeDefined(); expect(PUFF_GROUND[B.GRASS]).toBeUndefined();
    expect(PRINT_LIFE).toBeGreaterThan(10); expect(MAX_PRINTS).toBeLessThanOrEqual(80);
  });
  it('a ripple grows as it fades, and a jump-in ring is bigger', () => {
    expect(rippleSize(1, false)).toBeGreaterThan(rippleSize(0, false));
    expect(rippleSize(0.5, true)).toBeGreaterThan(rippleSize(0.5, false));
  });
});
