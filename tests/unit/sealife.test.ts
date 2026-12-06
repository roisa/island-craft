import { describe, it, expect } from 'vitest';
import { AIR_BASE, AIR_MASK, AIR_TANK, AIR_BUBBLES, maxAir, breathStep, bubblesLeft, SEA_LIFE } from '../../src/game/sealife';

describe('breath under the water', () => {
  it('lasts longer with the diving mask, and much longer with the air tank (Full only)', () => {
    expect(maxAir({}, false, false)).toBe(AIR_BASE);
    expect(maxAir({}, true, false)).toBe(AIR_MASK);
    expect(maxAir({ tank: true }, false, true)).toBe(AIR_TANK);
    expect(maxAir({ tank: true }, true, false)).toBe(AIR_MASK); // (the tank needs Full BabyMo Craft)
    expect(AIR_TANK).toBeGreaterThan(AIR_MASK);
  });
  it('goes down under the water, never below zero, and fills quickly at the air', () => {
    let a = AIR_BASE;
    for (let i = 0; i < 100; i++) a = breathStep(a, AIR_BASE, 0.5, true);
    expect(a).toBe(0);
    for (let i = 0; i < 4; i++) a = breathStep(a, AIR_BASE, 0.5, false);
    expect(a).toBe(AIR_BASE);
  });
  it('shows bubbles that pop one by one', () => {
    expect(bubblesLeft(AIR_BASE, AIR_BASE)).toBe(AIR_BUBBLES);
    expect(bubblesLeft(0, AIR_BASE)).toBe(0);
    expect(bubblesLeft(AIR_BASE / 2, AIR_BASE)).toBe(AIR_BUBBLES / 2);
    expect(bubblesLeft(0.01, AIR_BASE)).toBe(1);
  });
});

describe('sea creatures', () => {
  it('each has a name, a fact and an English word, in both languages, with unique ids', () => {
    expect(new Set(SEA_LIFE.map(k => k.id)).size).toBe(SEA_LIFE.length);
    for (const k of SEA_LIFE) expect(k.name[0] && k.name[1] && k.fact[0] && k.fact[1] && k.word.en && k.word.id, k.id).toBeTruthy();
    for (const id of ['dolphin', 'seahorse', 'octopus', 'manta', 'turtle', 'whale_shark', 'jellyfish']) expect(SEA_LIFE.some(k => k.id === id), id).toBe(true);
  });
});
