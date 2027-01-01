// Light graphics as a safety net for older iPads and phones. Safari doesn't tell a page how much memory the
// device has, so older iPads can start in full graphics and run out of graphics memory (the world stops being
// drawn, or the game can't start). Two guards: older devices are recognised by their screen size, and once the
// 3D view is lost or the game fails to start, light graphics comes on by itself the next time.
// localStorage (not the save) because it must survive a crash before the next save.
const KEY = 'babymo-ic-gfx-trouble';

export function markGfxTrouble() { try { localStorage.setItem(KEY, '1'); } catch { /* ignore */ } }
export function hadGfxTrouble(): boolean { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } }
/** a grown-up chose full graphics again: stop forcing light graphics */
export function clearGfxTrouble() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } }

export interface DeviceInfo { mem?: number; cores?: number; ios: boolean; w: number; h: number }

/** devices that should start in light graphics: little memory, few cores, or an older iPad/iPhone (by screen size in points) */
export function olderDevice(d: DeviceInfo): boolean {
  if ((d.mem ?? 4) <= 3 || (d.cores ?? 8) <= 4) return true;
  if (!d.ios) return false;
  const long = Math.max(d.w, d.h), short = Math.min(d.w, d.h);
  // iPads up to 10.5": 768×1024 (iPad 5/6, mini 5), 810×1080 (iPad 7/8/9), 834×1112 (Air 3, Pro 10.5): 2–4 GB
  if (short >= 700) return long <= 1112 && short <= 834;
  // iPhones up to the 8 Plus / SE: 736 points long or less (2–3 GB)
  return long <= 736;
}

export function thisDevice(): DeviceInfo {
  const n = navigator as any;
  const ios = /iPhone|iPad|iPod/.test(n.userAgent) || (n.platform === 'MacIntel' && n.maxTouchPoints > 1);
  return { mem: n.deviceMemory, cores: n.hardwareConcurrency, ios, w: screen.width, h: screen.height };
}
