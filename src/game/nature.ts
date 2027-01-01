// Small touches that make the island feel alive:
// - footprints in sand and snow (they fade after a while), little puffs of sand, snow or dust when you run
// - rings on the water round you when you swim at the surface, a bigger ring when you jump in, and rain drops
//   dimpling the water in the rain
// - the sounds of the day outside: birds singing in the meadows and woods, waves washing on the beach and
//   seagulls over it, and the wind in gusts on a windy day or up high
// (The grass, flowers and leaves moving in the wind, and the waves, are in the world shader: world/mesher.ts.)
import * as THREE from 'three';
import type { Game } from '../main';
import { B } from '../world/blocks';
import { SEA, Biome } from '../world/gen';
import { SFX } from './audio';

/** footprints: which ground keeps them, and the colour of the puff when you run on it */
export const PRINT_GROUND: Record<number, number> = { [B.SAND]: 0xe3d3a0, [B.SNOW]: 0xffffff, [B.SNOW_GRASS]: 0xffffff };
export const PUFF_GROUND: Record<number, number> = { [B.SAND]: 0xe8d9a8, [B.SNOW]: 0xffffff, [B.SNOW_GRASS]: 0xffffff, [B.DIRT]: 0xb39270, [B.GRAVEL]: 0xb0aaa4 };
/** how long a footprint stays (s), and how many at most */
export const PRINT_LIFE = 30, MAX_PRINTS = 60;
/** a ripple: how big it is at time a (0..1 of its life) */
export const rippleSize = (a: number, big: boolean) => (big ? 0.4 : 0.25) + a * (big ? 2.4 : 1.4);

function softDot() {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const x = c.getContext('2d')!, g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

export class Nature {
  private prints: THREE.InstancedMesh;
  private pr: { p: THREE.Vector3; yaw: number; life: number }[] = [];
  private rings: THREE.InstancedMesh;
  private rg: { p: THREE.Vector3; t: number; life: number; big: boolean }[] = [];
  private puffs: { s: THREE.Sprite; v: THREE.Vector3; life: number }[] = [];
  private walked = 0; private left = false; private rippleT = 0; private rainT = 0;
  private wasIn = false;
  private soundT = 1; private birdT = 2; private waveT = 0; private gullT = 8; private gustT = 4;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private s = new THREE.Vector3(); private e = new THREE.Euler(); private col = new THREE.Color();
  private nearSea = 0;

  constructor(private g: Game) {
    // a footprint: a small rounded sole, a little darker than the ground
    const fp = new THREE.CircleGeometry(0.5, 10); fp.scale(0.2, 0.32, 1); fp.rotateX(-Math.PI / 2);
    this.prints = new THREE.InstancedMesh(fp, new THREE.MeshBasicMaterial({ color: 0x6b5a3a, transparent: true, opacity: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), MAX_PRINTS);
    this.prints.count = 0; this.prints.frustumCulled = false; this.prints.renderOrder = 1;
    g.scene.add(this.prints);
    // a ripple: a thin ring on the water that grows and fades
    const rg = new THREE.RingGeometry(0.92, 1, 32); rg.rotateX(-Math.PI / 2);
    this.rings = new THREE.InstancedMesh(rg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 40);
    this.rings.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(40 * 3), 3);
    this.rings.count = 0; this.rings.frustumCulled = false; this.rings.renderOrder = 4;
    g.scene.add(this.rings);
    const dot = softDot();
    for (let i = 0; i < 24; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, transparent: true, depthWrite: false }));
      s.visible = false; g.scene.add(s); this.puffs.push({ s, v: new THREE.Vector3(), life: 0 });
    }
  }

  update(dt: number, t: number) {
    const g = this.g, p = g.player;
    if (!p) return;
    const lite = g.settings.lowGfx, pos = p.pos;
    const under = g.world.get(Math.floor(pos.x), Math.floor(pos.y - 0.2), Math.floor(pos.z));
    // ---- footprints and puffs, step by step on the ground
    if (p.onGround && !p.inWater && !g.fun?.riding && p.speed > 0.6) {
      this.walked += p.speed * dt;
      if (this.walked > 0.62) {
        this.walked = 0; this.left = !this.left;
        if (PRINT_GROUND[under] !== undefined) this.addPrint(pos.x, Math.floor(pos.y) + 0.015, pos.z, p.yaw, this.left);
        const pc = PUFF_GROUND[under];
        if (pc !== undefined && p.speed > 5 && !lite) this.puff(pos.x, Math.floor(pos.y) + 0.1, pos.z, pc, 2);
      }
    }
    // ---- rings on the water
    const surf = p.inWater ? p.surfaceAt(pos.x, pos.y, pos.z) : null;
    if (p.inWater && !this.wasIn && surf !== null) { this.addRing(pos.x, surf - 0.14, pos.z, true); this.addRing(pos.x, surf - 0.14, pos.z, true, 0.25); }
    this.wasIn = p.inWater;
    if (surf !== null && !p.headInWater && (this.rippleT -= dt) <= 0) {
      this.rippleT = p.speed > 0.8 ? 0.38 : 1.3;
      this.addRing(pos.x, surf - 0.14, pos.z, false);
    }
    // the rain dimples the water round you
    if (g.sky.raining && g.sky.rainAmount > 0.3 && !lite && (this.rainT -= dt) <= 0) {
      this.rainT = 0.09;
      const a = Math.random() * Math.PI * 2, r = 1.5 + Math.random() * 9, x = pos.x + Math.cos(a) * r, z = pos.z + Math.sin(a) * r;
      const top = g.world.heightAt(Math.floor(x), Math.floor(z));
      if (g.world.get(Math.floor(x), top, Math.floor(z)) === B.WATER && Math.abs(top - pos.y) < 12) this.addRing(x, top + 1 - 0.14, z, false, 0, 0.7);
    }
    this.tickPrints(dt);
    this.tickRings(dt);
    this.tickPuffs(dt);
    this.sounds(dt, t);
  }

  private addPrint(x: number, y: number, z: number, yaw: number, left: boolean) {
    if (this.pr.length >= MAX_PRINTS) this.pr.shift();
    const side = left ? 0.13 : -0.13;
    this.pr.push({ p: new THREE.Vector3(x + Math.cos(yaw) * side, y, z - Math.sin(yaw) * side), yaw, life: PRINT_LIFE });
  }
  private tickPrints(dt: number) {
    let k = 0;
    for (const f of this.pr) {
      f.life -= dt;
      if (f.life <= 0) continue;
      // (a print is gone when the ground under it changed: dug away, or the sea came in)
      const sc = Math.min(1, f.life / 6);
      this.e.set(0, f.yaw, 0); this.q.setFromEuler(this.e); this.s.set(sc, 1, sc);
      this.m.compose(f.p, this.q, this.s); this.prints.setMatrixAt(k++, this.m);
    }
    if (this.pr.length && this.pr[0].life <= 0) this.pr = this.pr.filter(f => f.life > 0);
    this.prints.count = k; this.prints.instanceMatrix.needsUpdate = true;
  }
  private addRing(x: number, y: number, z: number, big: boolean, delay = 0, life = 1.4) {
    if (this.rg.length >= 40) this.rg.shift();
    this.rg.push({ p: new THREE.Vector3(x, y, z), t: -delay, life: big ? 1.8 : life, big });
  }
  private tickRings(dt: number) {
    let k = 0;
    for (const r of this.rg) {
      r.t += dt;
      if (r.t < 0 || r.t >= r.life) continue;
      const a = r.t / r.life, sz = rippleSize(a, r.big);
      this.q.identity(); this.s.set(sz, 1, sz);
      this.m.compose(r.p, this.q, this.s); this.rings.setMatrixAt(k, this.m);
      const v = (1 - a) * (r.big ? 0.32 : 0.2);
      this.rings.setColorAt(k++, this.col.setRGB(v, v, v));
    }
    if (this.rg.length && this.rg[0].t >= this.rg[0].life) this.rg = this.rg.filter(r => r.t < r.life);
    this.rings.count = k; this.rings.instanceMatrix.needsUpdate = true;
    if (this.rings.instanceColor) this.rings.instanceColor.needsUpdate = true;
  }
  private puff(x: number, y: number, z: number, color: number, n: number) {
    for (let i = 0; i < n; i++) {
      const f = this.puffs.find(f => f.life <= 0); if (!f) return;
      f.life = 0.7; f.s.visible = true;
      f.s.position.set(x + (Math.random() - 0.5) * 0.4, y, z + (Math.random() - 0.5) * 0.4);
      f.v.set((Math.random() - 0.5) * 0.6, 0.5 + Math.random() * 0.4, (Math.random() - 0.5) * 0.6);
      (f.s.material as THREE.SpriteMaterial).color.setHex(color);
    }
  }
  private tickPuffs(dt: number) {
    for (const f of this.puffs) {
      if (f.life <= 0) continue;
      f.life -= dt;
      if (f.life <= 0) { f.s.visible = false; continue; }
      f.s.position.addScaledVector(f.v, dt); f.v.multiplyScalar(1 - dt * 2);
      const a = f.life / 0.7;
      f.s.scale.setScalar(0.25 + (1 - a) * 0.5);
      (f.s.material as THREE.SpriteMaterial).opacity = a * 0.6;
    }
  }

  // ---- the sounds of the day, outside
  private sounds(dt: number, t: number) {
    const g = this.g, p = g.player.pos;
    if ((this.soundT -= dt) <= 0) {
      this.soundT = 1;
      // how near the open sea is: look around for sea water
      let best = 99;
      for (let k = 0; k < 12; k++) for (const r of [4, 9, 15]) {
        const a = k / 12 * Math.PI * 2, x = Math.floor(p.x + Math.cos(a) * r), z = Math.floor(p.z + Math.sin(a) * r);
        if (g.world.get(x, SEA, z) === B.WATER && g.world.get(x, SEA - 2, z) === B.WATER) { best = Math.min(best, r); break; }
      }
      this.nearSea = best < 99 ? 1 - best / 18 : 0;
    }
    const col = g.gen.column(Math.floor(p.x), Math.floor(p.z));
    const outside = p.y > col.h - 3 && p.y > SEA - 1 && !g.player.headInWater;
    if (!outside) return;
    const day = !g.sky.night, rain = g.sky.raining && g.sky.rainAmount > 0.4;
    // birds sing by day in the meadows, woods and the orchard (not in the rain)
    const green = col.biome === Biome.MEADOW || col.biome === Biome.FOREST || col.biome === Biome.VILLAGE;
    if (day && !rain && green && (this.birdT -= dt) <= 0) { this.birdT = 2.5 + Math.random() * 6; SFX.bird(); }
    // waves on the beach, and seagulls over it by day
    if (this.nearSea > 0 && p.y < SEA + 12 && (this.waveT -= dt) <= 0) { this.waveT = 3.6 + Math.random() * 2.5; SFX.swell(this.nearSea); }
    if (this.nearSea > 0.3 && day && !rain && (this.gullT -= dt) <= 0) { this.gullT = 14 + Math.random() * 20; SFX.gull(); }
    // the wind: on a windy day, in the rain, and up high in the mountains and the snow
    const windy = g.weather?.kind === 'windy' || rain || p.y > SEA + 32 || col.biome === Biome.SNOWY;
    if (windy && (this.gustT -= dt) <= 0) { this.gustT = 5 + Math.random() * 7; SFX.swell(p.y > SEA + 32 ? 1 : 0.7, true); }
    void t;
  }
}
