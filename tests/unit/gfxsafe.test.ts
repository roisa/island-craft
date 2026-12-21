import { describe, it, expect, beforeEach } from 'vitest';
import { olderDevice, markGfxTrouble, hadGfxTrouble, clearGfxTrouble } from '../../src/gfxsafe';

describe('light graphics safety net', () => {
  it('recognises older iPads and iPhones by screen size', () => {
    expect(olderDevice({ ios: true, w: 810, h: 1080 })).toBe(true);   // iPad 7/8/9
    expect(olderDevice({ ios: true, w: 1080, h: 810 })).toBe(true);   // the same, sideways
    expect(olderDevice({ ios: true, w: 768, h: 1024 })).toBe(true);   // iPad 6, mini 5
    expect(olderDevice({ ios: true, w: 834, h: 1112 })).toBe(true);   // Air 3
    expect(olderDevice({ ios: true, w: 820, h: 1180 })).toBe(false);  // iPad 10, Air 4/5
    expect(olderDevice({ ios: true, w: 834, h: 1194 })).toBe(false);  // Pro 11
    expect(olderDevice({ ios: true, w: 1024, h: 1366 })).toBe(false); // Pro 12.9
    expect(olderDevice({ ios: true, w: 414, h: 736 })).toBe(true);    // iPhone 8 Plus
    expect(olderDevice({ ios: true, w: 390, h: 844 })).toBe(false);   // iPhone 12–14
  });
  it('uses memory and cores where the browser tells them', () => {
    expect(olderDevice({ ios: false, w: 1920, h: 1080, mem: 2 })).toBe(true);
    expect(olderDevice({ ios: false, w: 1920, h: 1080, cores: 4 })).toBe(true);
    expect(olderDevice({ ios: false, w: 810, h: 1080, mem: 8, cores: 8 })).toBe(false); // screen size only counts on iOS
  });
  describe('after a graphics problem', () => {
    const mem = new Map<string, string>();
    beforeEach(() => {
      mem.clear();
      (globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => mem.set(k, v), removeItem: (k: string) => mem.delete(k) };
    });
    it('remembers it until a grown-up turns full graphics back on', () => {
      expect(hadGfxTrouble()).toBe(false);
      markGfxTrouble();
      expect(hadGfxTrouble()).toBe(true);
      expect(hadGfxTrouble()).toBe(true); // still there on the next start
      clearGfxTrouble();
      expect(hadGfxTrouble()).toBe(false);
    });
    it('never throws when storage is blocked', () => {
      (globalThis as any).localStorage = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }, removeItem: () => { throw new Error('blocked'); } };
      expect(() => markGfxTrouble()).not.toThrow();
      expect(hadGfxTrouble()).toBe(false);
    });
  });
});
