import { describe, it, expect } from 'vitest';
import { Generator, SEA } from '../../src/world/gen';
import { B, BLOCKS } from '../../src/world/blocks';
import { moonAge, moonPhase, phaseIndex, moonLit, SYNODIC, CONSTELLATIONS } from '../../src/game/moon';
import { eidOpen } from '../../src/game/eid';

/** the stamped blocks of a world, last one wins (as in the generator) */
function stamped(g: Generator) {
  const m = new Map<string, number>();
  for (const list of g.stamps.values()) for (const [x, y, z, id] of list) m.set(`${x},${y},${z}`, id);
  return (x: number, y: number, z: number) => m.get(`${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`);
}

describe('new places', () => {
  for (const seed of [1, 42, 777]) {
    const g = new Generator(seed), at = stamped(g);
    const lm = (id: string) => g.landmarks.find(l => l.id === id)!;

    it(`waterfall (seed ${seed}): water falls from the cliff into a pool, with a cave behind it`, () => {
      const l = lm('waterfall'); expect(l).toBeTruthy();
      const [fx, fy, fz] = l.at!.foot;
      // a column of water above the pool, in front of the cliff
      let fall = 0; for (let y = fy; y < fy + 12; y++) if (at(fx - 1, y, fz - 1) === B.WATER) fall++;
      expect(fall).toBeGreaterThanOrEqual(10);
      // the cave: an air room with a chest, reached through the water
      const cave = l.spots!.find(s => s.id === 'waterfall_cave')!;
      expect(at(cave.x, cave.y, cave.z)).toBe(B.AIR);
      expect(at(cave.x, cave.y - 1, cave.z)).toBe(B.STONE);
      expect(at(l.x, cave.y, l.z - 4)).toBe(B.AIR); // the doorway behind the falling water
      expect(at(l.x, cave.y, l.z - 9)).toBe(B.CHEST);
      expect(l.loot?.length).toBeGreaterThan(0);
    });

    it(`reef (seed ${seed}): coral, sea plants and clams under the sea, and an air pocket in the pearl cave`, () => {
      const l = lm('reef');
      const [cx, cy, cz] = l.at!.reef;
      const counts: Record<number, number> = {};
      for (let dx = -8; dx <= 8; dx++) for (let dz = -8; dz <= 8; dz++) for (let y = SEA - 8; y <= SEA; y++) { const id = at(cx + dx, y, cz + dz); if (id !== undefined) counts[id] = (counts[id] || 0) + 1; }
      expect((counts[B.CORAL_PINK] || 0) + (counts[B.CORAL_ORANGE] || 0) + (counts[B.CORAL_PURPLE] || 0)).toBeGreaterThan(8);
      expect((counts[B.SEA_GRASS] || 0) + (counts[B.CORAL_FAN] || 0)).toBeGreaterThan(10);
      expect(counts[B.CLAM] || 0).toBeGreaterThan(1);
      expect(counts[B.WATER] || 0).toBeGreaterThan(200);
      expect(cy).toBeLessThan(SEA);
      // sea plants sit on the floor with water above them
      const cave = l.spots!.find(s => s.id === 'pearl_cave')!;
      expect(at(cave.x, cave.y, cave.z)).toBe(B.AIR);       // you can breathe here
      expect(at(cave.x, cave.y - 1, cave.z)).toBe(B.WATER); // you come up out of the water
      expect(at(cave.x, cave.y + 2, cave.z)).not.toBe(B.WATER); // and it has a roof
      expect(at(cave.x, cave.y + 2, cave.z)).not.toBe(B.AIR);
    });

    it(`stargazing hill (seed ${seed}): a telescope on top`, () => {
      const l = lm('stargaze');
      const [x, y, z] = l.at!.scope;
      expect(at(x, y, z)).toBe(B.TELESCOPE);
      expect(at(x, y - 1, z)).toBe(B.MOSAIC);
      expect(at(x, y + 1, z)).toBe(B.AIR);
    });
  }

  it('sea plants keep the water whole and cannot be walked on', () => {
    for (const id of [B.SEA_GRASS, B.CORAL_FAN]) { expect(BLOCKS[id]!.aquatic).toBe(true); expect(BLOCKS[id]!.solid).toBe(false); }
    expect(BLOCKS[B.TELESCOPE]!.hardness).toBe(Infinity);
    // clams give a pearl about half the time
    const drops = Array.from({ length: 100 }, (_, i) => BLOCKS[B.CLAM]!.drops!(i / 100)[0][0]);
    expect(drops.filter(d => d !== B.SAND).length).toBeGreaterThan(30);
  });
});

describe('the moon', () => {
  const near = (a: number, b: number, tol: number) => Math.min(Math.abs(a - b), SYNODIC - Math.abs(a - b)) <= tol;
  it('is new and full on the right days (within a day)', () => {
    for (const d of ['2023-08-16T09:38:00Z', '2024-01-11T11:57:00Z', '2025-03-29T10:58:00Z']) expect(near(moonAge(new Date(d)), 0, 1), d).toBe(true);
    for (const d of ['2023-08-31T01:35:00Z', '2024-01-25T17:54:00Z']) expect(near(moonAge(new Date(d)), SYNODIC / 2, 1), d).toBe(true);
    expect(phaseIndex(moonPhase(new Date('2024-01-25T17:54:00Z')))).toBe(4);
    expect(moonLit(new Date('2024-01-25T17:54:00Z'))).toBeGreaterThan(0.97);
    expect(moonLit(new Date('2024-01-11T11:57:00Z'))).toBeLessThan(0.03);
  });
  it('star pictures: every path uses real stars and starts at the first one', () => {
    for (const c of CONSTELLATIONS) {
      expect(c.path.length).toBeGreaterThanOrEqual(3);
      for (const i of c.path) expect(c.stars[i], c.id).toBeTruthy();
      expect(c.fact[0] && c.fact[1]).toBeTruthy();
    }
  });
});

describe('Eid bazaar opening', () => {
  it('opens on the real days of Eid and the last days of Ramadhan', () => {
    expect(eidOpen('auto', new Date('2025-03-30T12:00:00Z'), 1)).toBe(true);  // 1 Syawal 1446
    expect(eidOpen('auto', new Date('2025-03-28T12:00:00Z'), 1)).toBe(true);  // 28 Ramadhan
    expect(eidOpen('auto', new Date('2025-03-10T12:00:00Z'), 30)).toBe(false); // mid-Ramadhan waits for the end
  });
  it('outside Ramadhan, opens when the game calendar reaches day 28', () => {
    const d = new Date('2025-06-01T12:00:00Z');
    expect(eidOpen('auto', d, 5)).toBe(false);
    expect(eidOpen('auto', d, 28)).toBe(true);
    expect(eidOpen(undefined, d, 28)).toBe(true);
  });
  it('a parent can open it now or close it', () => {
    const d = new Date('2025-06-01T12:00:00Z');
    expect(eidOpen('on', d, 1)).toBe(true);
    expect(eidOpen('off', new Date('2025-03-30T12:00:00Z'), 30)).toBe(false);
  });
});

describe('volcano island', () => {
  for (const seed of [1, 42, 777]) it(`seed ${seed}: a cone with a warm crater, a path up, springs and a chest`, () => {
    const g = new Generator(seed), at = stamped(g), l = g.landmarks.find(l => l.id === 'volcano')!;
    const c = l.spots![0];
    expect(at(c.x, c.y - 1, c.z)).toBe(B.MAGMA);
    expect(at(c.x, c.y, c.z)).toBe(B.AIR);
    // the stone path climbs one block at a time
    let last = -1;
    for (let dz = 12; dz >= 4; dz--) {
      let y = 120; while (y > 0 && at(l.x, y, l.z + dz) !== B.COBBLE) y--;
      expect(y, `path at ${dz}`).toBeGreaterThan(0);
      if (last >= 0) expect(y - last).toBeLessThanOrEqual(1);
      last = y;
    }
    for (const k of ['spring1', 'spring2']) { const [x, y, z] = l.at![k]; expect(at(x - 1, y - 1, z - 1)).toBe(B.WATER); }
    let chests = 0; for (const list of g.stamps.values()) for (const [x, , z, id] of list) if (id === B.CHEST && Math.hypot(x - l.x, z - l.z) < 8) chests++;
    expect(chests).toBe(1);
  });
});

describe('raft river', () => {
  for (const seed of [1, 42, 777, 99999]) it(`seed ${seed}: water all along the path, a raft at the dock`, () => {
    const g = new Generator(seed), at = stamped(g), l = g.landmarks.find(l => l.id === 'river')!;
    expect(l.path!.length).toBeGreaterThan(40);
    for (const [x, z] of l.path!) expect(at(x, SEA, z), `${x},${z}`).toBe(B.WATER);
    const [dx, dy, dz] = l.at!.dock;
    expect(at(dx, dy, dz)).toBe(B.RAFT_DOCK);
    expect(Math.hypot(l.path![0][0] - dx, l.path![0][1] - dz)).toBeLessThan(4);
    expect(Math.hypot(l.x, l.z)).toBeGreaterThan(55);
  });
});

import { lostSpots } from '../../src/game/sanctuary';
describe('animal sanctuary', () => {
  for (const seed of [1, 42, 777, 99999]) it(`seed ${seed}: a fenced pen, and five lost animals on dry land away from other places`, () => {
    const g = new Generator(seed), at = stamped(g), l = g.landmarks.find(l => l.id === 'sanctuary')!;
    const [px, py, pz] = l.at!.pen;
    expect(at(px, py, pz)).toBe(B.AIR);
    // the fence is two blocks high all round, except the gate
    let fence = 0; for (let i = -6; i <= 6; i++) if (at(l.x + i, py + 1, l.z - 6) !== B.AIR) fence++;
    expect(fence).toBe(13);
    expect(at(l.x, py, l.z + 6)).toBe(B.AIR); // the gate
    const spots = lostSpots(seed, (x, z) => g.column(x, z), [...g.landmarks, ...g.shrines]);
    expect(spots.length).toBe(5);
    expect(lostSpots(seed, (x, z) => g.column(x, z), [...g.landmarks, ...g.shrines])).toEqual(spots);
    for (const s of spots) {
      expect(g.column(Math.floor(s.x), Math.floor(s.z)).h).toBeGreaterThan(SEA);
      for (const o of g.landmarks) expect(Math.hypot(o.x - s.x, o.z - s.z)).toBeGreaterThan(15);
    }
  });
});

import { kiteHeight } from '../../src/game/kites';
import { RECIPES } from '../../src/game/inventory';
import { I } from '../../src/world/blocks';
describe('kites', () => {
  it('fly higher on hills and windy days, and can be made at the workbench', () => {
    expect(kiteHeight(SEA + 1, 0)).toBeLessThan(kiteHeight(SEA + 25, 0));
    expect(kiteHeight(SEA + 10, 1)).toBeGreaterThan(kiteHeight(SEA + 10, 0));
    expect(kiteHeight(SEA + 2, 0.4)).toBeLessThan(12);  // a beach is not quite enough for "up high"
    expect(kiteHeight(SEA + 26, 0.4)).toBeGreaterThan(12); // a tall hill is
    for (const k of [I.KITE_RED, I.KITE_BLUE, I.KITE_YELLOW]) expect(RECIPES.some(r => r.out === k && r.at === 'workbench')).toBe(true);
  });
});

import { MAP_PIECE_PLACES } from '../../src/world/landmarks';
describe('treasure map', () => {
  for (const seed of [1, 42, 777, 99999]) it(`seed ${seed}: four map pieces in four places, and a chest under a red X`, () => {
    const g = new Generator(seed), at = stamped(g);
    const scrolls: [number, number, number][] = [];
    for (const list of g.stamps.values()) for (const [x, y, z, id] of list) if (id === B.MAP_SCROLL && at(x, y, z) === B.MAP_SCROLL) scrolls.push([x, y, z]);
    expect(scrolls.length).toBe(4);
    for (const id of MAP_PIECE_PLACES) { const l = g.landmarks.find(l => l.id === id)!; expect(scrolls.some(([x, , z]) => Math.hypot(x - l.x, z - l.z) < 6), id).toBe(true); }
    const t = g.treasure;
    expect(at(t.x, t.y, t.z)).toBe(B.CHEST);
    expect(at(t.x, t.y + 1, t.z)).toBe(B.DIRT);
    expect(at(t.x, t.y + 3, t.z)).toBe(B.WOOL_RED); // the middle of the X
    expect(at(t.x + 1, t.y + 3, t.z + 1)).toBe(B.WOOL_RED);
    expect(Math.hypot(t.x, t.z)).toBeGreaterThan(110);
    for (const l of g.landmarks) expect(Math.hypot(l.x - t.x, l.z - t.z), l.id).toBeGreaterThan(20);
  });
});

describe('mangrove swamp', () => {
  for (const seed of [1, 42, 777, 99999]) it(`seed ${seed}: shallow water over mud, mangrove trees on roots, a boardwalk and a planting spot`, () => {
    const g = new Generator(seed), at = stamped(g), l = g.landmarks.find(l => l.id === 'mangrove')!;
    const [cx, , cz] = l.at!.centre;
    let roots = 0, logs = 0;
    for (let dx = -13; dx <= 13; dx++) for (let dz = -13; dz <= 13; dz++) { if (at(cx + dx, SEA, cz + dz) === B.MANGROVE_ROOTS) roots++; if (at(cx + dx, SEA + 2, cz + dz) === B.MANGROVE_LOG) logs++; }
    expect(roots).toBeGreaterThan(15); expect(logs).toBeGreaterThan(3);
    expect(at(cx, SEA + 1, cz)).toBe(B.PLANKS); // the platform
    const [px, py, pz] = l.at!.plant;
    expect(at(px + 1, py, pz)).toBe(B.WATER); expect(at(px + 1, py - 1, pz)).toBe(B.MUD); expect(at(px + 1, py + 1, pz)).toBe(B.AIR);
    expect(BLOCKS[B.MANGROVE_SEEDLING]!.aquatic).toBe(true);
  });
});

import { CS, H, idx, Biome as BI } from '../../src/world/gen';
describe('night glow', () => {
  it('forests have a few glowing mushrooms that give light, on spots that were empty', () => {
    const g = new Generator(42);
    let mush = 0, forestChunks = 0;
    for (let cx = -12; cx <= 12 && forestChunks < 12; cx++) for (let cz = -12; cz <= 12 && forestChunks < 12; cz++) {
      const d = new Uint8Array(CS * CS * H);
      if (g.generate(cx, cz, d) !== BI.FOREST) continue;
      forestChunks++;
      for (let i = 0; i < d.length; i++) if (d[i] === B.GLOW_MUSHROOM) mush++;
    }
    expect(forestChunks).toBeGreaterThan(3);
    expect(mush).toBeGreaterThan(forestChunks);   // a couple per forest chunk
    expect(mush).toBeLessThan(forestChunks * 10); // not a carpet
    expect(BLOCKS[B.GLOW_MUSHROOM]!.light).toBeGreaterThan(0.4);
    void idx;
  });
});

import { weatherFor } from '../../src/game/weather';
describe('weather of the day', () => {
  it('is the same for the same world and day, and every kind turns up', () => {
    expect(weatherFor(42, 7)).toBe(weatherFor(42, 7));
    const seen = new Set<string>(); for (let d = 1; d <= 60; d++) seen.add(weatherFor(42, d));
    expect([...seen].sort()).toEqual(['blossom', 'misty', 'sunny', 'windy']);
    const sunny = Array.from({ length: 400 }, (_, d) => weatherFor(9, d)).filter(k => k === 'sunny').length;
    expect(sunny).toBeGreaterThan(100); expect(sunny).toBeLessThan(220); // sunny is the most common
  });
});

describe('hilltop masjid', () => {
  for (const seed of [1, 42, 777, 99999]) it(`seed ${seed}: a hall with a mihrab, and a minaret you can climb one step at a time`, () => {
    const g = new Generator(seed), at = stamped(g), l = g.landmarks.find(l => l.id === 'hill_masjid')!;
    const [dx, dy, dz] = l.at!.door;
    expect(at(dx, dy, dz - 1)).toBe(B.AIR); // the doorway
    const [mx, my, mz] = l.at!.minaret, tx = Math.floor(mx), tz = Math.floor(mz), y = my - 1;
    expect(at(tx - 2, y + 1, tz)).toBe(B.AIR); // the minaret door
    const ring = [[-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0]];
    for (let i = 1; i <= 13; i++) {
      const [ax, az] = ring[(i - 1) % 8];
      expect(at(tx + ax, y + i, tz + az), `step ${i}`).toBe(B.PLANKS);
      expect(at(tx + ax, y + i + 1, tz + az), `headroom ${i}`).not.toBe(B.MARBLE);
    }
    const top = l.spots![0];
    expect(at(top.x, top.y, top.z)).toBe(B.AIR); expect(at(top.x, top.y - 1, top.z)).toBe(B.MARBLE);
  });
});

import { adultSum } from '../../src/game/gate';
describe('grown-ups check', () => {
  it('asks a multiplication too hard to do in your head at seven (over 70)', () => {
    for (let i = 0; i < 200; i++) { const { a, b, ans } = adultSum(); expect(ans).toBe(a * b); expect(ans).toBeGreaterThanOrEqual(72); expect(a).toBeGreaterThanOrEqual(12); }
  });
});

import { jamaahPlan, planLength, RAKAAT, Jamaah, rowPose } from '../../src/game/jamaah';
describe('praying together', () => {
  it('has the real number of rakaat, with sujud twice in each, and ends with salam to both sides', () => {
    for (const p of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const) {
      const plan = jamaahPlan(p);
      expect(plan.filter(s => s.pose === 'ruku').length).toBe(RAKAAT[p]);
      expect(plan.filter(s => s.pose === 'sujud').length).toBe(RAKAAT[p] * 2);
      expect(plan.slice(-2).map(s => s.head)).toEqual([0.9, -0.9]);
      expect(planLength(plan)).toBeLessThan(35); // short enough for a child to follow to the end (about half a minute)
    }
    expect(RAKAAT.fajr).toBe(2); expect(RAKAAT.maghrib).toBe(3); expect(RAKAAT.isha).toBe(4);
  });
  it('moves the whole row through the prayer and then finishes', () => {
    const j = new Jamaah('fajr');
    let done = false, sawSujud = false;
    for (let t = 0; t < 80 && !done; t += 0.1) { done = j.update(0.1); if (rowPose.pose === 'sujud') sawSujud = true; }
    expect(sawSujud).toBe(true); expect(done).toBe(true); expect(rowPose.pose).toBe('qiyam');
  });
});

import { goalsFor, dailyFor, progress } from '../../src/game/daily';
import { newStats } from '../../src/content';
describe('today’s three goals', () => {
  it('are three different goals, stable for a day, and count only what is done today', () => {
    const a = goalsFor('Sun Nov 08 2026', 42, true);
    expect(a.length).toBe(3); expect(new Set(a).size).toBe(3);
    expect(goalsFor('Sun Nov 08 2026', 42, true)).toEqual(a);
    const days = new Set(Array.from({ length: 10 }, (_, i) => goalsFor('day ' + i, 42, true).join()));
    expect(days.size).toBeGreaterThan(5);
    expect(goalsFor('x', 1, false)).not.toContain('letter'); // no letter goal once all 28 are found
    // without Full BabyMo Craft, no letter goal once the 7 free letters are found (it couldn't be done)
    const free7 = { letters: [0, 1, 2, 3, 4, 5, 6] } as any;
    for (let i = 0; i < 30; i++) expect(dailyFor(undefined, { ...free7, mined: {}, petted: 0 } as any, 'day ' + i, 1, false).goals).not.toContain('letter');
    const s = newStats(); s.petted = 7; s.placed = 40;
    const d = dailyFor(undefined, s, 'day A', 1);
    for (const id of d.goals) expect(progress(d, s, id)).toBe(0); // yesterday's work doesn't count
    s.petted += 2; s.placed += 10; s.planted += 1; s.gave += 1; s.jamaah += 1; s.ate += 1; s.quiz += 3; s.cooked = 1; s.fish = 1; s.letters.push(1);
    s.mined = { [B.OAK_LOG]: 5, [B.STONE]: 5 };
    for (const id of d.goals) expect(progress(d, s, id), id).toBeGreaterThan(0);
    expect(dailyFor(d, s, 'day A', 1)).toBe(d);
    expect(dailyFor(d, s, 'day B', 1)).not.toBe(d);
  });
});

import { DEEDS, newLog, record, kindTotal } from '../../src/game/amal';
import { PROJECTS } from '../../src/game/projects';
describe('the Amal Book', () => {
  it('every deed has a hadith in both languages, a source, and a project it helps', () => {
    for (const d of DEEDS) { expect(d.hadith[0] && d.hadith[1] && d.name[0] && d.name[1]).toBeTruthy(); expect(d.src).toMatch(/HR\. /); expect(['kind', 'learn', 'worship']).toContain(d.kind); }
    expect(DEEDS.find(d => d.id === 'jamaah')!.times).toBe(27);
    expect(DEEDS.find(d => d.id === 'letter')!.times).toBe(10);
    for (const k of ['kind', 'learn', 'worship'] as const) expect(PROJECTS.some(p => p.kind === k)).toBe(true);
  });
  it('records deeds per day and in total, and says when one is new', () => {
    const log = newLog();
    expect(record(log, 'jamaah', 'd1')).toBe(true);
    expect(record(log, 'jamaah', 'd1')).toBe(false);
    record(log, 'plant', 'd1', 2);
    expect(log.today.jamaah).toBe(2); expect(log.total.plant).toBe(2);
    record(log, 'plant', 'd2');
    expect(log.today.plant).toBe(1); expect(log.total.plant).toBe(3); expect(log.today.jamaah).toBeUndefined();
    expect(kindTotal(log, 'worship')).toBe(2); expect(kindTotal(log, 'kind')).toBe(3);
    expect(record(log, 'nonsense', 'd2')).toBe(false);
  });
  it('village projects are inside the village and do not overlap each other', () => {
    const owner = new Map<string, string>();
    for (const p of PROJECTS) for (const [x, y, z] of p.cells()) {
      expect(Math.hypot(x, z), p.id).toBeLessThan(30);
      const k = `${x},${y},${z}`, o = owner.get(k);
      expect(!o || o === p.id, `${p.id} overlaps ${o} at ${k}`).toBe(true); owner.set(k, p.id);
    }
  });
});
