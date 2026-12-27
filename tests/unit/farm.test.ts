import { describe, it, expect } from 'vitest';
import { isHungry, FULL_FOR, FARM_ANIMALS } from '../../src/game/farm';
import { Generator } from '../../src/world/gen';
import { landmarkIds } from '../../src/world/landmarks';
import { B, I, ITEMS } from '../../src/world/blocks';
import { GOALS } from '../../src/game/daily';

describe('the farm', () => {
  it('an animal is hungry until fed, full for a while, then hungry again', () => {
    const now = 1_000_000_000;
    expect(isHungry(undefined, now)).toBe(true);
    expect(isHungry(now - 1000, now)).toBe(false);
    expect(isHungry(now - FULL_FOR + 1000, now)).toBe(false);
    expect(isHungry(now - FULL_FOR, now)).toBe(true);
  });
  it('six animals with names, each giving back an egg, milk or wool', () => {
    expect(FARM_ANIMALS.length).toBe(6);
    expect(new Set(FARM_ANIMALS.map(f => f.id)).size).toBe(6);
    for (const f of FARM_ANIMALS) {
      expect([I.EGG, I.MILK, B.WOOL_WHITE]).toContain(f.gives[0]);
      expect(f.name && f.eats[0] && f.eats[1]).toBeTruthy();
    }
  });
  it('is last in the list of places, so the places made before it stay where they were', () => {
    expect(landmarkIds().at(-1)).toBe('farm');
  });
  it('every world has it near the village: a pen with a fence, and the feed shed by the gate', () => {
    for (const seed of [1, 42, 777, 123456789]) {
      const g = new Generator(seed), l = g.landmarks.find(l => l.id === 'farm')!;
      expect(l, `seed ${seed}`).toBeTruthy();
      expect(Math.hypot(l.x, l.z), `seed ${seed}`).toBeLessThan(260);
      const m = new Map<string, number>();
      for (const list of g.stamps.values()) for (const [x, y, z, id] of list) m.set(`${x},${y},${z}`, id);
      const [px, py, pz] = l.at!.pen.map(Math.floor), [sx, sy, sz] = l.at!.shed.map(Math.floor);
      // the fence's west side, and the shed's roof over the shed spot
      expect([B.OAK_LOG, B.PLANKS], `fence seed ${seed}`).toContain(m.get(`${px - 9},${py},${pz}`));
      expect(m.get(`${sx},${sy + 3},${sz}`), `shed roof seed ${seed}`).toBe(B.PLANKS);
      // the pen and the shed spot are open to walk in
      expect(m.get(`${px},${py},${pz}`) ?? B.AIR, `pen seed ${seed}`).toBe(B.AIR);
      expect(m.get(`${sx},${sy},${sz}`) ?? B.AIR, `shed seed ${seed}`).toBe(B.AIR);
    }
  }, 30000); // (it generates whole worlds: a few seconds, more on a busy machine)
  it('the feed is an item with a name, and feeding is one of today’s goals', () => {
    expect(ITEMS.get(I.FEED)!.name[1]).toBe('Animal Feed');
    const goal = GOALS.find(g => g.id === 'farm')!;
    expect(goal.count({ farmFed: 2 } as any)).toBe(2);
  });
});
