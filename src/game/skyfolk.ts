// The people of Sky City, so it isn't an empty town: walkers going round the streets (they stop for you), a few
// friends chatting in the square and by the masjid door, and people on the rooftops who wave — faster when you
// swing past — and everyone cheers when you fly through a golden ring. Only there while you're near the city.
import * as THREE from 'three';
import type { Game } from '../main';
import type { Landmark } from '../world/landmarks';
import { buildBlocky, type BlockyOpts } from './blocky';
import type { Rig } from './models';
import { disposeRig } from './entities';

const LOOKS: BlockyOpts[] = [
  { skin: '#E8B48A', shirt: 0xe4423a, pants: 0x2a3550, peci: 0x1f1f1f, adult: true, backpack: null, emblem: null, hair: 0x1f1a1a },
  { skin: '#D9A27A', shirt: 0x2e78d6, pants: 0x3b3a3d, hijab: 0xf2b134, tunic: true, adult: true, backpack: null, emblem: null, hair: 0x2b2018 },
  { skin: '#F1C7A3', shirt: 0x8dc63f, pants: 0x2a3550, backpack: 0xe4423a, emblem: null, hair: 0x3b2a1a },
  { skin: '#C98E66', shirt: 0xf2a7c3, pants: 0x3b3a3d, hijab: 0x9b59b6, tunic: true, adult: true, backpack: null, emblem: null, hair: 0x1f1a1a },
  { skin: '#E8B48A', shirt: 0xf2b134, pants: 0x3b3a3d, backpack: 0x2e78d6, emblem: 'star', hair: 0x1f1a1a },
  { skin: '#D9A27A', shirt: 0xffffff, pants: 0x2a3550, peci: 0xe4423a, adult: true, beard: '#3a2a20', backpack: null, emblem: null, hair: 0x1f1a1a },
  { skin: '#F1C7A3', shirt: 0x1abc9c, pants: 0x3b3a3d, hijab: 0xffffff, tunic: true, backpack: null, emblem: null, hair: 0x2b2018 },
  { skin: '#B97A55', shirt: 0x34495e, pants: 0x2a3550, adult: true, glasses: true, backpack: null, emblem: null, hair: 0x111111 },
  { skin: '#E8B48A', shirt: 0xff8c42, pants: 0x2a3550, hoodie: true, teen: true, backpack: null, emblem: null, hair: 0x3b2a1a },
];

/** a point on a square loop of half-size `r` round the middle, `s` blocks along it (corners included) */
export function onLoop(r: number, s: number): [number, number] {
  const side = 2 * r, L = 4 * side, u = ((s % L) + L) % L, k = Math.floor(u / side), d = u - k * side;
  return k === 0 ? [-r + d, -r] : k === 1 ? [r, -r + d] : k === 2 ? [r - d, r] : [-r, r - d];
}

interface Walker { rig: Rig; r: number; s: number; v: number; ph: number; wait: number }
interface Stander { rig: Rig; ph: number; wave: number }

export class SkyFolk {
  private walkers: Walker[] = [];
  private standers: Stander[] = [];   // the square and the masjid door
  private roofers: Stander[] = [];    // on the rooftops
  private cheerT = 0;
  private here = false;
  private readonly cx: number; private readonly cz: number; private readonly y: number;
  constructor(private g: Game, private l: Landmark) {
    const c = l.at?.centre ?? [l.x + 0.5, l.y + 1, l.z + 0.5];
    this.cx = c[0]; this.cz = c[2]; this.y = c[1];
  }
  get count() { return this.walkers.length + this.standers.length + this.roofers.length; }
  /** a ring flown through: everyone jumps and cheers for a moment */
  cheer() { this.cheerT = 2.5; }

  private rig(n: number, x: number, y: number, z: number) {
    const r = buildBlocky(LOOKS[n % LOOKS.length]);
    r.root.position.set(x, y, z); r.root.userData.y = y;
    this.g.scene.add(r.root);
    return r;
  }
  private spawn() {
    const low = this.g.settings.lowGfx, at = this.l.at ?? {};
    // walkers on the two street loops round the square (14 blocks out) and round the edge (27 out)
    const nw = low ? 5 : 10;
    for (let i = 0; i < nw; i++) {
      const r = i % 3 === 2 ? 27 : 14, L = 8 * r;
      this.walkers.push({ rig: this.rig(i, 0, this.y, 0), r, s: (i / nw) * L * 1.7, v: (i % 2 ? 1 : -1) * (1.1 + (i % 4) * 0.2), ph: i * 1.3, wait: 0 });
    }
    // friends chatting in the square, and someone at the masjid door
    for (const [dx, dz, face] of [[1.0, 1.8, 2.03], [2.6, 1.0, -1.1], [0.5, 1.2, 0], [-3, 2.0, 0.4]] as [number, number, number][]) {
      if (low && this.standers.length >= 2) break;
      const r = this.rig(this.standers.length + 3, this.cx + dx, this.y, this.cz + dz);
      r.root.rotation.y = face;
      this.standers.push({ rig: r, ph: this.standers.length * 2.1, wave: 0 });
    }
    // people on the rooftops, looking out over the city
    const roofs = Object.keys(at).filter(k => /^roof\d+$/.test(k)).map(k => at[k]);
    roofs.filter((_, i) => i % (low ? 4 : 2) === 0).forEach((p, i) => {
      const r = this.rig(i + 5, p[0], p[1], p[2]);
      r.root.rotation.y = Math.atan2(this.cx - p[0], this.cz - p[2]);
      this.roofers.push({ rig: r, ph: i * 1.7, wave: 0 });
    });
  }
  private clear() {
    for (const o of [...this.walkers, ...this.standers, ...this.roofers]) { this.g.scene.remove(o.rig.root); disposeRig(o.rig.root); }
    this.walkers = []; this.standers = []; this.roofers = [];
  }

  update(dt: number, t: number) {
    const p = this.g.player.pos, far = Math.hypot(p.x - this.cx, p.z - this.cz);
    if (!this.here && far < 100) { this.here = true; this.spawn(); }
    else if (this.here && far > 130) { this.here = false; this.clear(); }
    if (!this.here) return;
    this.cheerT = Math.max(0, this.cheerT - dt);
    const cheer = this.cheerT > 0;
    for (const w of this.walkers) {
      const r = w.rig, [ox, oz] = onLoop(w.r, w.s);
      const x = this.cx + ox, z = this.cz + oz;
      // someone in the way (you): stop, turn to you and wave, then walk on
      const close = Math.hypot(p.x - x, p.z - z) < 1.8 && Math.abs(p.y - this.y) < 2;
      if (close) w.wait = 1.5;
      w.wait = Math.max(0, w.wait - dt);
      const walking = !cheer && w.wait <= 0;
      if (walking) w.s += w.v * dt;
      const [nx, nz] = onLoop(w.r, w.s + Math.sign(w.v) * 0.5);
      r.root.position.set(x, this.y + (cheer ? Math.max(0, Math.sin(t * 9 + w.ph)) * 0.25 : 0), z);
      r.root.rotation.y = w.wait > 0 ? Math.atan2(p.x - x, p.z - z) : Math.atan2(this.cx + nx - x, this.cz + nz - z);
      const sw = walking ? Math.sin(t * 7 + w.ph) * 0.6 : 0;
      r.legs[0] && (r.legs[0].rotation.x = sw); r.legs[1] && (r.legs[1].rotation.x = -sw);
      if (cheer) { r.armL?.rotation.set(-2.7, 0, 0); r.armR?.rotation.set(-2.7, 0, 0); }
      else if (w.wait > 0) { r.armL?.rotation.set(-sw, 0, 0); r.armR?.rotation.set(-2.6 + Math.sin(t * 10) * 0.3, 0, 0); }
      else { r.armL?.rotation.set(-sw * 0.8, 0, 0); r.armR?.rotation.set(sw * 0.8, 0, 0); }
    }
    for (const s of this.standers) this.idle(s, t, cheer, Math.hypot(p.x - s.rig.root.position.x, p.z - s.rig.root.position.z) < 6);
    for (const s of this.roofers) {
      const q = s.rig.root.position, near = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < 18;
      // turn to watch you when you swing past
      if (near) s.rig.root.rotation.y = Math.atan2(p.x - q.x, p.z - q.z);
      this.idle(s, t, cheer, near);
    }
  }
  /** standing: chatting (a small nod and hand), waving when you're near, jumping when everyone cheers */
  private idle(s: Stander, t: number, cheer: boolean, near: boolean) {
    const r = s.rig, base = r.root.userData.y as number;
    if (cheer) {
      r.root.position.y = base + Math.max(0, Math.sin(t * 9 + s.ph)) * 0.3;
      r.armL?.rotation.set(-2.7 + Math.sin(t * 9 + s.ph) * 0.3, 0, 0); r.armR?.rotation.set(-2.7 - Math.sin(t * 9 + s.ph) * 0.3, 0, 0);
      return;
    }
    r.root.position.y = base;
    r.armL?.rotation.set(-0.1 + Math.sin(t * 1.3 + s.ph) * 0.08, 0, 0);
    r.armR?.rotation.set(near ? -2.6 + Math.sin(t * 10 + s.ph) * 0.35 : -0.3 + Math.sin(t * 2 + s.ph) * 0.25, 0, near ? 0.2 : 0);
    r.head.rotation.x = Math.sin(t * 1.7 + s.ph) * 0.08;
  }
}
