// Under the sea: a more natural swim and the sea's creatures.
// - Your breath: a row of bubbles that pop one by one while your head is under. When they run out it's gentle:
//   Baby Mo says it's time for a breath and you float up by yourself (no hurting). A "haah!" when you come up.
// - Bubbles rise from your mouth (and a burst when you dive in); sun rays slant down through the water, little
//   specks drift, the sea floor shimmers (in the world shader) and seagrass sways.
// - Dive gear from the Dive Shop at the Snorkel Lagoon: a snorkel (look down at the surface and breathe with your
//   face in the water), flippers (faster) and an air tank (much longer breath; Full BabyMo Craft).
// - Sea creatures, all simple blocky ones of our own: dolphins, seahorses, clownfish in their anemones, starfish
//   and a sea turtle in the lagoon (and at the coral reef); manta rays, an octopus that changes colour and squirts
//   ink, glowing jellyfish, a swirling school of sardines and a whale shark at the Deep Dive Site. They're only
//   made when you're near their place, and fewer with low graphics. Each one you meet goes in the Sea Creatures book.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Game } from '../main';
import { tr, t2, type T2 } from '../i18n';
import type { Landmark } from '../world/landmarks';
import { SEA } from '../world/gen';
import { B, BLOCKS } from '../world/blocks';
import { SFX } from './audio';
import type { Activity } from './activity';
import type { Word } from './english';

// ---------------------------------------------------------------- breath (kept apart so it can be tested)
/** seconds of breath: without gear, with the diving mask, with the air tank */
export const AIR_BASE = 20, AIR_MASK = 30, AIR_TANK = 75;
/** how many bubbles the breath meter shows */
export const AIR_BUBBLES = 8;
export interface Gear { snorkel?: boolean; flippers?: boolean; tank?: boolean }
export const maxAir = (gear: Gear, mask: boolean, full: boolean) => (gear.tank && full ? AIR_TANK : mask ? AIR_MASK : AIR_BASE);
/** one step of breath: under the water it goes down; at the air (or through the snorkel) it fills up quickly */
export function breathStep(air: number, max: number, dt: number, under: boolean) {
  return under ? Math.max(0, air - dt) : Math.min(max, air + dt * max / 1.6);
}
/** bubbles left on the meter */
export const bubblesLeft = (air: number, max: number) => Math.max(0, Math.min(AIR_BUBBLES, Math.ceil(air / max * AIR_BUBBLES - 1e-6)));

// ---------------------------------------------------------------- the creatures
export type SeaId = 'dolphin' | 'seahorse' | 'clownfish' | 'starfish' | 'turtle' | 'manta' | 'octopus' | 'jellyfish' | 'sardines' | 'whale_shark';
const svg = (body: string) => `<svg class="seaSvg" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
export interface SeaKind { id: SeaId; icon: string; pic?: string; name: T2; fact: T2; word: Word; deep?: boolean }
export const SEA_LIFE: SeaKind[] = [
  {
    id: 'dolphin', icon: '🐬', name: ['Lumba-lumba', 'Dolphin'], word: { en: 'Dolphin', id: 'Lumba-lumba', icon: '🐬', cat: 'animal' },
    fact: ['Lumba-lumba bernapas dengan lubang di atas kepalanya, dan saling memanggil dengan siulan. Mereka suka berenang bersama teman!', 'Dolphins breathe through a hole on top of their head and call each other with whistles. They love to swim with friends!'],
  },
  {
    id: 'seahorse', icon: '🌊', name: ['Kuda Laut', 'Seahorse'], word: { en: 'Seahorse', id: 'Kuda laut', icon: '🌊', cat: 'animal' },
    pic: svg('<path d="M36 8c8 0 12 6 10 12l8 2-9 4c-1 4-4 7-4 12 0 6 6 7 6 13 0 5-5 7-9 5-3-2-1-6 2-5-2-4-8-5-8-12 0-6 4-10 4-14-4 0-8-3-8-8s4-9 8-9z" fill="#ffb53c" stroke="#d9771f" stroke-width="2"/><circle cx="38" cy="15" r="2.6" fill="#222"/><path d="M28 30l-6 3 6 3" fill="#ffd27a" stroke="#d9771f" stroke-width="1.5"/>'),
    fact: ['Kuda laut berpegangan pada rumput laut dengan ekornya. Yang mengandung bayinya adalah ayahnya!', 'A seahorse holds on to seagrass with its tail. And it’s the dad who carries the babies!'],
  },
  {
    id: 'clownfish', icon: '🐠', name: ['Ikan Badut', 'Clownfish'], word: { en: 'Clownfish', id: 'Ikan badut', icon: '🐠', cat: 'animal' },
    fact: ['Ikan badut tinggal di dalam anemon laut. Anemon menyengat ikan lain, tapi tidak menyengat ikan badut, sahabatnya!', 'Clownfish live in sea anemones. The anemone stings other fish, but not the clownfish, its friend!'],
  },
  {
    id: 'starfish', icon: '⭐', name: ['Bintang Laut', 'Starfish'], word: { en: 'Starfish', id: 'Bintang laut', icon: '⭐', cat: 'animal' },
    fact: ['Bintang laut punya lima lengan, dan kalau satu lengannya putus, bisa tumbuh lagi!', 'A starfish has five arms, and if it loses one, it can grow it back!'],
  },
  {
    id: 'turtle', icon: '🐢', name: ['Penyu', 'Sea Turtle'], word: { en: 'Sea turtle', id: 'Penyu', icon: '🐢', cat: 'animal' },
    fact: ['Penyu berenang jauh sekali melintasi lautan, lalu kembali ke pantai tempat ia menetas untuk bertelur.', 'Sea turtles swim far across the oceans, then come back to the beach where they hatched to lay their eggs.'],
  },
  {
    id: 'manta', icon: '🌊', name: ['Pari Manta', 'Manta Ray'], deep: true, word: { en: 'Manta ray', id: 'Pari manta', icon: '🌊', cat: 'animal' },
    pic: svg('<path d="M32 18c6 0 9 4 12 8 6 0 14 2 18 8-8 0-14 2-20 6-3 2-6 4-10 4s-7-2-10-4c-6-4-12-6-20-6 4-6 12-8 18-8 3-4 6-8 12-8z" fill="#33404f"/><path d="M32 44l1 16" stroke="#33404f" stroke-width="2"/><path d="M27 19l-3-6M37 19l3-6" stroke="#33404f" stroke-width="3" stroke-linecap="round"/><circle cx="27" cy="24" r="1.6" fill="#fff"/><circle cx="37" cy="24" r="1.6" fill="#fff"/>'),
    fact: ['Pari manta bisa selebar 7 meter! Ia terbang di dalam air dengan sayapnya yang lebar.', 'A manta ray can be 7 metres wide! It flies through the water on its big wings.'],
  },
  {
    id: 'octopus', icon: '🐙', name: ['Gurita', 'Octopus'], deep: true, word: { en: 'Octopus', id: 'Gurita', icon: '🐙', cat: 'animal' },
    fact: ['Gurita punya delapan lengan dan tiga jantung. Ia bisa berubah warna untuk bersembunyi, dan menyemburkan tinta!', 'An octopus has eight arms and three hearts. It can change colour to hide, and squirt ink!'],
  },
  {
    id: 'jellyfish', icon: '🪼', name: ['Ubur-ubur', 'Jellyfish'], deep: true, word: { en: 'Jellyfish', id: 'Ubur-ubur', icon: '🪼', cat: 'animal' },
    fact: ['Ubur-ubur tidak punya otak dan tulang. Beberapa bisa bercahaya di laut yang gelap. Lihat saja, jangan disentuh!', 'Jellyfish have no brain and no bones. Some glow in the dark sea. Look, but don’t touch!'],
  },
  {
    id: 'sardines', icon: '🐟', name: ['Kawanan Sarden', 'Sardine School'], deep: true, word: { en: 'Fish', id: 'Ikan', icon: '🐟', cat: 'animal' },
    fact: ['Ribuan ikan kecil berenang bersama berputar-putar seperti bola besar. Bersama-sama mereka lebih aman!', 'Thousands of little fish swim together in a big swirling ball. Together they’re safer!'],
  },
  {
    id: 'whale_shark', icon: '🦈', name: ['Hiu Paus', 'Whale Shark'], deep: true, word: { en: 'Whale shark', id: 'Hiu paus', icon: '🦈', cat: 'animal' },
    fact: ['Hiu paus adalah ikan terbesar di dunia, sepanjang bus! Tapi ia lembut dan hanya makan plankton kecil.', 'The whale shark is the biggest fish in the world, as long as a bus! But it’s gentle and only eats tiny plankton.'],
  },
];
export const seaKind = (id: string) => SEA_LIFE.find(k => k.id === id);
/** the verse on the Sea Creatures page */
export const SEA_VERSE: T2 = ['“Dari keduanya keluar mutiara dan marjan.” (QS Ar-Rahman: 22). Allah menciptakan laut yang indah dan semua makhluk di dalamnya.', '“From both of them come out pearls and coral.” (Ar-Rahman 55:22). Allah made the beautiful sea and every creature in it.'];

// ---------------------------------------------------------------- blocky models
/** [w, h, d, x, y, z, colour, (turn about y)] */
type Part = [number, number, number, number, number, number, number, number?];
const vmat = new THREE.MeshLambertMaterial({ vertexColors: true });
function boxes(parts: Part[]) {
  const col = new THREE.Color();
  const gs = parts.map(([w, h, d, x, y, z, c, ry]) => {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    col.set(c);
    const n = g.getAttribute('position').count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.deleteAttribute('uv');
    return g;
  });
  const m = mergeGeometries(gs)!; gs.forEach(g => g.dispose());
  return m;
}
const mesh = (parts: Part[], mat: THREE.Material = vmat) => new THREE.Mesh(boxes(parts), mat);
/** a part that turns about a pivot */
function joint(parts: Part[], x: number, y: number, z: number, mat?: THREE.Material) { const g = new THREE.Group(); g.position.set(x, y, z); g.add(mesh(parts, mat)); return g; }

interface Critter {
  kind: SeaId; obj: THREE.Object3D; pos: THREE.Vector3; vel: THREE.Vector3;
  /** how close counts as meeting it */
  seeR: number;
  tick(dt: number, t: number): void;
  dispose?(): void;
}

/** steer towards a point (smoothly), and face the way it swims */
function swimTo(c: Critter, x: number, y: number, z: number, speed: number, dt: number, turn = 2) {
  const dx = x - c.pos.x, dy = y - c.pos.y, dz = z - c.pos.z, d = Math.hypot(dx, dy, dz) || 1;
  const k = Math.min(1, dt * turn);
  c.vel.x += (dx / d * speed - c.vel.x) * k; c.vel.y += (dy / d * speed - c.vel.y) * k; c.vel.z += (dz / d * speed - c.vel.z) * k;
  c.pos.addScaledVector(c.vel, dt);
  face(c, dt);
}
function face(c: Critter, dt: number) {
  const h = Math.hypot(c.vel.x, c.vel.z);
  if (h > 0.05) {
    const want = Math.atan2(c.vel.x, c.vel.z);
    let d = want - c.obj.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
    c.obj.rotation.y += d * Math.min(1, dt * 5);
  }
  c.obj.rotation.x = THREE.MathUtils.lerp(c.obj.rotation.x, -Math.atan2(c.vel.y, Math.max(0.3, h)) * 0.8, Math.min(1, dt * 4));
}

// ---------------------------------------------------------------- the places
interface Site { l: Landmark; kind: 'lagoon' | 'dive' | 'reef'; group: THREE.Group | null; critters: Critter[]; cx: number; cz: number; ring?: number; deep?: number; fl?: number; bottom?: number }

export class SeaLife {
  air = AIR_BASE;
  private shown = -1;
  private wasUnder = false;
  private underT = 0;
  private sayT = 0;
  private lockT = 0;
  private bubbleT = 0;
  snorkelling = false;
  private airEl: HTMLElement;
  private popEl: HTMLElement;
  private popT = 0;
  private sites: Site[] = [];
  // bubbles: one instanced mesh
  private bub: THREE.InstancedMesh;
  private bubs: { p: THREE.Vector3; v: number; s: number; life: number; ph: number }[] = [];
  static readonly MAX_BUBBLES = 90;
  // sun rays and drifting specks
  private rays: THREE.Mesh[] = [];
  private specks: THREE.Points;
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private s = new THREE.Vector3(); private v = new THREE.Vector3();
  /** the dive gear on the avatar */
  private gearRig: object | null = null;
  private mask = new THREE.Group(); private fins: THREE.Group[] = []; private tank = new THREE.Group();

  constructor(private g: Game) {
    this.airEl = document.createElement('div'); this.airEl.id = 'air'; this.airEl.className = 'hidden';
    this.airEl.innerHTML = Array.from({ length: AIR_BUBBLES }, () => '<i></i>').join('');
    document.body.appendChild(this.airEl);
    this.popEl = document.createElement('div'); this.popEl.id = 'seaPop'; this.popEl.className = 'hidden';
    document.body.appendChild(this.popEl);

    const bg = new THREE.IcosahedronGeometry(1, 1);
    this.bub = new THREE.InstancedMesh(bg, new THREE.MeshBasicMaterial({ color: 0xe6f8ff, transparent: true, opacity: 0.62, depthWrite: false }), SeaLife.MAX_BUBBLES);
    this.bub.count = 0; this.bub.frustumCulled = false; this.bub.renderOrder = 3;
    g.scene.add(this.bub);

    // a sun ray: a tall soft beam, brighter at the top
    const c = document.createElement('canvas'); c.width = 32; c.height = 128;
    const x = c.getContext('2d')!;
    for (let i = 0; i < 32; i++) {
      const a = Math.pow(Math.sin(i / 31 * Math.PI), 2);
      const gr = x.createLinearGradient(0, 0, 0, 128);
      gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr; x.fillRect(i, 0, 1, 128);
    }
    const rt = new THREE.CanvasTexture(c);
    const rm = new THREE.MeshBasicMaterial({ map: rt, color: 0xc8f0ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const rg = new THREE.PlaneGeometry(2.4, 22); rg.translate(0, -11, 0);
    for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(rg, rm); r.visible = false; r.renderOrder = 2; r.frustumCulled = false; g.scene.add(r); this.rays.push(r); }
    // specks drifting in the water
    const N = 140, pos = new Float32Array(N * 3);
    for (let i = 0; i < N * 3; i++) pos[i] = (Math.random() - 0.5) * 16;
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.specks = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xe8f6ff, size: 0.05, transparent: true, opacity: 0.55, depthWrite: false }));
    this.specks.visible = false; this.specks.frustumCulled = false;
    g.scene.add(this.specks);

    for (const l of g.gen.landmarks) {
      const a = l.at ?? {};
      if (l.id === 'lagoon' && a.centre) this.sites.push({ l, kind: 'lagoon', group: null, critters: [], cx: a.centre[0], cz: a.centre[2], fl: SEA - 3, deep: SEA - 7, ring: 14.5 });
      else if (l.id === 'dive_site' && a.centre) this.sites.push({ l, kind: 'dive', group: null, critters: [], cx: a.centre[0], cz: a.centre[2], fl: SEA - 9, bottom: (a.bottom?.[1] ?? SEA - 29) - 1 });
      else if (l.id === 'reef') this.sites.push({ l, kind: 'reef', group: null, critters: [], cx: l.x + 0.5, cz: l.z + 0.5 });
    }
    this.buildGear();
  }

  get gear(): Gear { return this.g.stats.gear ??= {}; }
  get max() { return maxAir(this.gear, this.g.hasHat('hat_diver'), this.g.full); }

  // ------------------------------------------------------------ every frame
  update(dt: number, t: number, look: { pitch: number; down: boolean }) {
    const g = this.g, p = g.player;
    if (!p) return;
    const gear = this.gear;
    p.flippers = !!gear.flippers;
    // the snorkel: looking down at the surface, your face goes in the water and you breathe through the tube
    const surf = p.inWater ? p.surfaceAt(p.pos.x, p.pos.y, p.pos.z) : null;
    const eyeY = p.pos.y + 1.45;
    this.snorkelling = !!gear.snorkel && p.inWater && !p.flying && !look.down && !p.surfacing && look.pitch < -0.3 && surf !== null && eyeY > surf - 1.1;
    p.floatAt = this.snorkelling ? 1.85 : 1.15;
    const under = p.headInWater && !this.snorkelling;
    const max = this.max;
    if (this.air > max) this.air = max;
    const before = this.air;
    this.air = breathStep(this.air, max, dt, under);
    if (under) this.underT += dt;
    // dived in: a burst of bubbles round you
    if (p.headInWater && !this.wasUnder) { for (let i = 0; i < 12; i++) this.addBubble(p.pos.x + (Math.random() - 0.5) * 0.8, p.pos.y + 0.4 + Math.random() * 1.2, p.pos.z + (Math.random() - 0.5) * 0.8, 0.05 + Math.random() * 0.06); SFX.bubble(); }
    // came up: a big breath
    if (!p.headInWater && this.wasUnder) {
      if (this.underT > 3 || before < max * 0.6) SFX.breath();
      this.underT = 0;
      p.surfacing = false;
    }
    this.wasUnder = p.headInWater;
    // out of breath: Baby Mo says so, and you float up by yourself (nothing bad happens)
    if (under && this.air <= 0 && !p.surfacing) {
      p.surfacing = true;
      if (t - this.sayT > 40) { this.sayT = t; g.ui.say(tr('Waktunya ambil napas! Kita naik dulu ya 🫧', 'Time for a breath! Up we go 🫧'), 'ok', 3500, 1); }
    }
    if (p.surfacing && !p.inWater) p.surfacing = false;
    // breathing out: bubbles from your mouth
    if (under && (this.bubbleT -= dt) <= 0) {
      this.bubbleT = 0.55 + Math.random() * 0.6;
      const lk = p.look(this.v);
      const n = 1 + (Math.random() * 3 | 0);
      for (let i = 0; i < n; i++) this.addBubble(p.pos.x + lk.x * 0.35 + (Math.random() - 0.5) * 0.08, eyeY - 0.25 + i * 0.07, p.pos.z + lk.z * 0.35 + (Math.random() - 0.5) * 0.08, 0.03 + Math.random() * 0.035);
      if (Math.random() < 0.35) SFX.bubble();
    }
    this.meter(max, under || this.air < max - 0.01);
    // the Deep Dive Site: diving deep there is part of Full BabyMo Craft (the surface, and its creatures from above, are free)
    const ds = this.sites.find(s => s.kind === 'dive');
    p.floor = null;
    if (ds && !g.full && p.inWater && Math.hypot(p.pos.x - ds.cx, p.pos.z - ds.cz) < 19) {
      p.floor = SEA - 5;
      this.lockT -= dt;
      if (look.down && p.pos.y < SEA - 4 && this.lockT <= 0) { this.lockT = 25; g.can('dive_site'); }
    }
    this.tickBubbles(dt, t);
    this.tickWater(dt, t, p.headInWater);
    this.tickSites(dt, t);
    this.tickGear();
    if (this.popT > 0 && (this.popT -= dt) <= 0) this.popEl.classList.add('hidden');
  }

  private meter(max: number, show: boolean) {
    this.airEl.classList.toggle('hidden', !show);
    const n = bubblesLeft(this.air, max);
    if (n === this.shown) return;
    if (n < this.shown && this.shown > 0) SFX.bubble();
    this.shown = n;
    this.airEl.classList.toggle('low', n <= 2);
    this.airEl.querySelectorAll('i').forEach((el, i) => el.classList.toggle('gone', i >= n));
  }

  private addBubble(x: number, y: number, z: number, s: number) {
    if (this.bubs.length >= SeaLife.MAX_BUBBLES) this.bubs.shift();
    this.bubs.push({ p: new THREE.Vector3(x, y, z), v: 0.9 + Math.random() * 0.8 + s * 6, s, life: 6, ph: Math.random() * 6 });
  }
  private wet(x: number, y: number, z: number) { const id = this.g.world.get(Math.floor(x), Math.floor(y), Math.floor(z)); return id === B.WATER || !!BLOCKS[id]?.aquatic; }
  private tickBubbles(dt: number, t: number) {
    let k = 0;
    for (const b of this.bubs) {
      b.life -= dt;
      b.p.y += b.v * dt; b.p.x += Math.sin(t * 5 + b.ph) * 0.25 * dt; b.p.z += Math.cos(t * 4.3 + b.ph) * 0.25 * dt;
      if (b.life <= 0 || !this.wet(b.p.x, b.p.y, b.p.z)) { b.life = 0; continue; }
      const w = 1 + Math.sin(t * 9 + b.ph) * 0.12;
      this.s.set(b.s * w, b.s / w, b.s * w);
      this.m.compose(b.p, this.q, this.s);
      this.bub.setMatrixAt(k++, this.m);
    }
    if (this.bubs.some(b => b.life <= 0)) this.bubs = this.bubs.filter(b => b.life > 0);
    this.bub.count = k; this.bub.instanceMatrix.needsUpdate = true;
  }
  /** sun rays from the surface, and specks in the water round you (only while your head is under) */
  private tickWater(dt: number, t: number, under: boolean) {
    const g = this.g, cam = g.camera, day = g.sky.night ? 0 : 1;
    const lite = g.settings.lowGfx;
    for (const [i, r] of this.rays.entries()) {
      const on = under && day > 0 && !lite && i < 6;
      r.visible = on;
      if (!on) continue;
      const mat = r.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.09;
      // each ray has its place round you; it moves along when you swim away
      const a = i * 1.07 + 0.4, d = 3 + (i % 3) * 3.2;
      const want = this.v.set(cam.position.x + Math.cos(a) * d, SEA + 1, cam.position.z + Math.sin(a) * d);
      if (r.position.distanceTo(want) > 9 || r.userData.t === undefined) { r.position.copy(want); r.userData.t = Math.random() * 6; }
      r.userData.t += dt;
      r.scale.x = 0.8 + Math.sin(t * 0.7 + i) * 0.35;
      (r.material as THREE.MeshBasicMaterial).opacity = 0.07 + Math.sin(t * 0.5 + i * 2) * 0.03;
      r.rotation.set(0, Math.atan2(cam.position.x - r.position.x, cam.position.z - r.position.z), 0.18);
    }
    this.specks.visible = under && !lite;
    if (this.specks.visible) {
      const a = this.specks.geometry.getAttribute('position') as THREE.BufferAttribute, arr = a.array as Float32Array, c = cam.position;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] += Math.sin(t * 0.6 + i) * dt * 0.05 + dt * 0.03;
        for (let k = 0; k < 3; k++) {
          const cc = k === 0 ? c.x : k === 1 ? c.y : c.z;
          if (arr[i + k] - cc > 8) arr[i + k] -= 16; else if (arr[i + k] - cc < -8) arr[i + k] += 16;
        }
      }
      a.needsUpdate = true;
    }
  }

  // ------------------------------------------------------------ the sites and their creatures
  private tickSites(dt: number, t: number) {
    const p = this.g.player.pos;
    for (const s of this.sites) {
      const d = Math.hypot(p.x - s.cx, p.z - s.cz);
      if (!s.group && d < 70 && this.g.world.chunkAt(s.cx, s.cz)) this.spawn(s);
      else if (s.group && d > 100) this.despawn(s);
      if (!s.group) continue;
      for (const c of s.critters) { c.tick(dt, t); c.obj.position.copy(c.pos); }
      this.meet(s);
    }
  }
  /** the top of the sea floor under (x, z), or null where there's no water */
  private floorAt(x: number, z: number) {
    const w = this.g.world, X = Math.floor(x), Z = Math.floor(z);
    if (!this.wet(X, SEA, Z)) return null;
    for (let y = SEA - 1; y > 1; y--) { const id = w.get(X, y, Z); if (id !== B.WATER && !BLOCKS[id]?.aquatic) return y + 1; }
    return null;
  }
  /** a free spot on the sea floor near (x, z): plain water above sand (not on a coral) */
  private floorSpot(x: number, z: number, r: number, seed: number) {
    for (let k = 0; k < 14; k++) {
      const a = seed * 2.4 + k * 1.9, rr = r * (0.35 + ((seed * 7 + k * 3) % 10) / 15);
      const X = Math.floor(x + Math.cos(a) * rr) + 0.5, Z = Math.floor(z + Math.sin(a) * rr) + 0.5;
      const y = this.floorAt(X, Z);
      if (y !== null && y < SEA && this.g.world.get(Math.floor(X), y, Math.floor(Z)) === B.WATER) return new THREE.Vector3(X, y, Z);
    }
    return null;
  }
  private spawn(s: Site) {
    const g = this.g, few = g.settings.lowGfx;
    s.group = new THREE.Group(); g.scene.add(s.group);
    const add = (c: Critter | null) => { if (!c) return; s.critters.push(c); s.group!.add(c.obj); c.obj.position.copy(c.pos); };
    const { cx, cz } = s;
    if (s.kind === 'lagoon' || s.kind === 'reef') {
      const lag = s.kind === 'lagoon';
      for (let i = 0; i < (lag ? 3 : 2); i++) { const sp = this.floorSpot(cx, cz, lag ? 8 : 6, i + 1); if (sp) add(this.seahorse(sp, i)); }
      for (let i = 0; i < (lag ? 2 : 1); i++) { const sp = this.floorSpot(cx, cz, lag ? 7 : 5, i + 11); if (sp) add(this.anemone(sp, i)); }
      for (let i = 0; i < (lag ? 5 : 3); i++) { const sp = this.floorSpot(cx, cz, lag ? 10 : 7, i + 21); if (sp) add(this.starfish(sp, i)); }
      add(this.turtle(cx, cz, lag ? 6.5 : 5, lag ? SEA - 1.6 : SEA - 3.5, 0));
      if (lag) for (let i = 0; i < (few ? 2 : 3); i++) add(this.dolphin(s, i));
    } else {
      const fl = s.fl!, bot = s.bottom!;
      add(this.manta(cx, cz, 11, fl + 4.5, 0, 2.2));
      if (!few) add(this.manta(cx, cz, 4, SEA - 15, Math.PI, 1.6));
      add(this.whaleShark(cx, cz, 21, SEA - 4.5));
      add(this.turtle(cx, cz, 9, fl + 3.5, 2));
      const w = s.l.at?.wreck; add(this.octopus(new THREE.Vector3(w ? w[0] - 3 : cx, bot + 1, w ? w[2] + 1 : cz), cx, cz, bot + 1));
      for (let i = 0; i < (few ? 3 : 6); i++) add(this.jelly(cx, cz, i, bot));
      add(this.sardines(cx, cz, SEA - 16, few ? 24 : 48));
    }
  }
  private despawn(s: Site) {
    if (!s.group) return;
    this.g.scene.remove(s.group);
    s.group.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); const mm = m.material as THREE.Material; if (mm !== vmat) mm.dispose(); } });
    for (const c of s.critters) c.dispose?.();
    s.critters = []; s.group = null;
  }
  /** close to a creature (your head in the water, or a dolphin leaping right by you): it goes in the book */
  private meet(s: Site) {
    const p = this.g.player, e = p.eye(this.v);
    const seen = this.g.stats.sea ??= [];
    for (const c of s.critters) {
      if (seen.includes(c.kind)) continue;
      const near = e.distanceTo(c.pos) < c.seeR;
      if (!near) continue;
      if (!p.headInWater && !this.snorkelling && !(c.kind === 'dolphin' && c.pos.y > SEA)) continue;
      this.discover(c.kind);
      return;
    }
  }
  discover(id: SeaId) {
    const g = this.g, k = seaKind(id); if (!k) return;
    const seen = g.stats.sea ??= [];
    if (seen.includes(id)) return;
    seen.push(id);
    SFX.chime();
    this.popEl.innerHTML = `<div class="spPic">${k.pic ?? `<span>${k.icon}</span>`}</div><div><b>${tr('Makhluk laut baru!', 'New sea creature!')} ${t2(k.name)}</b><small>${t2(k.fact)}</small></div>`;
    this.popEl.classList.remove('hidden'); this.popT = 7;
    g.english?.hear(k.word);
    g.kid.reward('biome');
    if (seen.length === 1) g.goodWord('beautiful', true);
    if (seen.length === SEA_LIFE.length) {
      SFX.fanfare(); g.kid.reward('quest');
      g.ui.say(tr('Masya Allah! Kamu sudah bertemu semua makhluk laut! Subhanallah, ciptaan Allah indah sekali 🐬🐙', 'Masha Allah! You met every sea creature! Subhanallah, Allah’s creation is so beautiful 🐬🐙'), 'alright', 7000, 1);
    }
    g.saveSoon();
  }

  // ------------------------------------------------------------ the creatures themselves
  private base(kind: SeaId, obj: THREE.Object3D, pos: THREE.Vector3, seeR: number, tick: (c: Critter, dt: number, t: number) => void): Critter {
    const c: Critter = { kind, obj, pos, vel: new THREE.Vector3(), seeR, tick: (dt, t) => tick(c, dt, t) };
    return c;
  }
  private dolphin(s: Site, i: number): Critter {
    const o = new THREE.Group();
    const grey = 0x7d9db8, belly = 0xe2eaf0;
    o.add(mesh([[0.62, 0.56, 1.6, 0, 0, 0, grey], [0.5, 0.18, 1.3, 0, -0.24, 0.05, belly], [0.46, 0.44, 0.5, 0, -0.02, 0.98, grey], [0.22, 0.16, 0.36, 0, -0.12, 1.38, grey],
      [0.08, 0.42, 0.36, 0, 0.42, -0.12, 0x6a89a3], [0.52, 0.06, 0.26, 0.38, -0.22, 0.32, grey, -0.5], [0.52, 0.06, 0.26, -0.38, -0.22, 0.32, grey, 0.5],
      [0.04, 0.08, 0.08, 0.23, 0.06, 1.0, 0x1b1b22], [0.04, 0.08, 0.08, -0.23, 0.06, 1.0, 0x1b1b22], [0.12, 0.03, 0.2, 0, -0.07, 1.22, 0x5a7890]]));
    const tail = joint([[0.3, 0.3, 0.6, 0, 0, -0.3, grey], [0.95, 0.06, 0.32, 0, 0, -0.66, 0x6a89a3]], 0, 0, -0.8);
    o.add(tail);
    const ring = s.ring!, deep = s.deep!, ph = i * 2.1;
    const pos = new THREE.Vector3(s.cx + Math.cos(ph) * ring, SEA - 2.5, s.cz + Math.sin(ph) * ring);
    let leap = -1, nextLeap = 4 + i * 3.3, follow = 0;
    return this.base('dolphin', o, pos, 6, (c, dt, t) => {
      const p = this.g.player.pos, pd = Math.hypot(p.x - s.cx, p.z - s.cz);
      // swimming with you when you're in the deep water round the lagoon
      const near = this.g.player.inWater && pd > 10 && pd < 24 && Math.hypot(p.x - c.pos.x, p.z - c.pos.z) < 22;
      follow = near ? Math.min(1, follow + dt) : Math.max(0, follow - dt * 0.5);
      if (leap >= 0) {
        // a leap: up out of the water in an arc, and back in with a splash
        leap += dt / 1.3;
        c.pos.addScaledVector(c.vel, dt);
        c.pos.y = SEA - 0.6 + Math.sin(Math.min(1, leap) * Math.PI) * 2.6;
        c.obj.rotation.x = -Math.cos(Math.min(1, leap) * Math.PI) * 0.9;
        if (leap >= 1) { leap = -1; this.splash(c.pos, true); nextLeap = 5 + Math.random() * 6; }
      } else {
        const a = t * 0.32 + ph;
        let tx = s.cx + Math.cos(a) * ring, tz = s.cz + Math.sin(a) * ring, ty = SEA - 2 + Math.sin(t * 0.8 + ph) * 1.2;
        if (follow > 0) {
          const b = t * 0.9 + ph;
          tx += (p.x + Math.cos(b) * 3.2 - tx) * follow; tz += (p.z + Math.sin(b) * 3.2 - tz) * follow; ty += (Math.min(SEA - 1, p.y + 1) - ty) * follow;
        }
        ty = Math.max(deep + 1.4, Math.min(SEA - 1, ty));
        swimTo(c, tx, ty, tz, 4.5 + follow * 1.5, dt);
        if ((nextLeap -= dt) <= 0 && c.pos.y > SEA - 3) {
          // only out where the water is deep enough
          const f = this.floorAt(c.pos.x, c.pos.z);
          if (f !== null && f < SEA - 3) { leap = 0; c.vel.y = 0; this.splash(c.pos, false); if (Math.hypot(p.x - c.pos.x, p.z - c.pos.z) < 20) SFX.dolphin(); }
          else nextLeap = 1;
        }
      }
      tail.rotation.x = Math.sin(t * 7 + ph) * 0.35;
    });
  }
  private splash(at: THREE.Vector3, back: boolean) {
    const p = this.g.player.pos, near = at.distanceTo(p) < 24;
    this.g.fx.sparkle(at.x, SEA + 1.05, at.z, back ? 16 : 10, 0xd8f2ff, 2.2);
    if (near) SFX.splash();
  }
  private seahorse(at: THREE.Vector3, i: number): Critter {
    const col = [0xffb53c, 0xff8a3d, 0xff7fb0][i % 3], dark = [0xd9771f, 0xc85a1e, 0xd2508a][i % 3];
    const o = new THREE.Group();
    const body = mesh([[0.18, 0.18, 0.3, 0, 0.55, 0.08, col], [0.08, 0.08, 0.22, 0, 0.53, 0.32, col], [0.16, 0.2, 0.16, 0, 0.4, 0, col], [0.25, 0.3, 0.22, 0, 0.18, 0.03, col],
      [0.04, 0.16, 0.12, 0, 0.26, -0.14, dark], [0.06, 0.1, 0.06, 0, 0.68, 0, dark], [0.19, 0.05, 0.05, 0, 0.6, 0.12, 0x1b1b22], [0.2, 0.04, 0.2, 0, 0.1, 0.03, dark]]);
    const tail = joint([[0.12, 0.2, 0.12, 0, -0.1, 0, col], [0.1, 0.1, 0.18, 0, -0.22, 0.06, dark]], 0, 0.04, -0.03);
    o.add(body, tail); o.scale.setScalar(0.9);
    const home = at.clone().add(new THREE.Vector3(0, 0.55, 0));
    const pos = home.clone();
    return this.base('seahorse', o, pos, 3.5, (c, dt, t) => {
      c.pos.set(home.x + Math.sin(t * 0.4 + i) * 0.25, home.y + Math.sin(t * 1.1 + i * 2) * 0.18, home.z + Math.cos(t * 0.35 + i) * 0.25);
      c.obj.rotation.y = Math.sin(t * 0.3 + i) * 1.2 + i;
      c.obj.rotation.z = Math.sin(t * 1.4 + i) * 0.08;
      tail.rotation.x = 0.3 + Math.sin(t * 1.8 + i) * 0.25;
    });
  }
  private anemone(at: THREE.Vector3, i: number): Critter {
    const o = new THREE.Group();
    const parts: Part[] = [[0.6, 0.18, 0.6, 0, 0.09, 0, 0x9b4fc0]];
    for (let k = 0; k < 14; k++) { const a = k * 2.4, r = 0.1 + (k % 3) * 0.08; parts.push([0.06, 0.4, 0.06, Math.cos(a) * r, 0.36, Math.sin(a) * r, k % 2 ? 0xff9ed8 : 0xffc2e8]); }
    const tent = mesh(parts); o.add(tent);
    // two clownfish darting in and out of it
    const fish: THREE.Object3D[] = [];
    for (let k = 0; k < 2; k++) {
      const f = mesh([[0.12, 0.2, 0.34, 0, 0, 0, 0xff7a1a], [0.13, 0.21, 0.05, 0, 0, 0.08, 0xffffff], [0.13, 0.21, 0.05, 0, 0, -0.07, 0xffffff], [0.04, 0.16, 0.1, 0, 0, -0.21, 0xff7a1a], [0.13, 0.04, 0.04, 0, 0.04, 0.14, 0x1b1b22]]);
      o.add(f); fish.push(f);
    }
    const pos = at.clone();
    return this.base('clownfish', o, pos, 3.5, (_c, _dt, t) => {
      tent.rotation.x = Math.sin(t * 1.3 + i) * 0.06; tent.rotation.z = Math.cos(t * 1.1 + i) * 0.06;
      fish.forEach((f, k) => {
        const a = t * (1.2 + k * 0.3) + k * 3, r = 0.45 + Math.sin(t * 0.7 + k) * 0.2;
        f.position.set(Math.cos(a) * r, 0.65 + Math.sin(t * 2 + k) * 0.12, Math.sin(a) * r);
        f.rotation.y = -a;
      });
    });
  }
  private starfish(at: THREE.Vector3, i: number): Critter {
    const col = [0xff7a3d, 0xff5a7a, 0xb26bff, 0xffc53d, 0xff8a3d][i % 5];
    const parts: Part[] = [[0.22, 0.07, 0.22, 0, 0.04, 0, col]];
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; parts.push([0.11, 0.06, 0.34, Math.sin(a) * 0.2, 0.035, Math.cos(a) * 0.2, col, a]); }
    parts.push([0.05, 0.02, 0.05, 0, 0.085, 0, 0xffffff]);
    const o = mesh(parts);
    o.rotation.y = i * 1.3;
    return this.base('starfish', o, at.clone().add(new THREE.Vector3(0, 0.01, 0)), 3, () => { });
  }
  private turtle(cx: number, cz: number, r: number, y: number, i: number): Critter {
    const o = new THREE.Group();
    o.add(mesh([[1.0, 0.32, 1.2, 0, 0, 0, 0x6b7f3a], [0.8, 0.16, 1.0, 0, 0.22, 0, 0x8aa356], [0.4, 0.08, 0.4, 0, 0.32, 0.05, 0x6b7f3a], [0.9, 0.08, 1.1, 0, -0.18, 0, 0xe2d29a],
      [0.34, 0.3, 0.42, 0, 0.02, 0.78, 0xb9a86c], [0.05, 0.08, 0.08, 0.17, 0.08, 0.9, 0x1b1b22], [0.05, 0.08, 0.08, -0.17, 0.08, 0.9, 0x1b1b22]]));
    const fl: THREE.Group[] = [];
    for (const sx of [1, -1]) { const f = joint([[0.75, 0.06, 0.3, sx * 0.37, 0, 0, 0xb9a86c]], sx * 0.45, -0.05, 0.35); fl.push(f); o.add(f); }
    for (const sx of [1, -1]) { const f = joint([[0.3, 0.06, 0.24, sx * 0.15, 0, -0.08, 0xb9a86c]], sx * 0.4, -0.05, -0.5); fl.push(f); o.add(f); }
    const pos = new THREE.Vector3(cx + r, y, cz);
    return this.base('turtle', o, pos, 4, (c, dt, t) => {
      const a = t * 0.12 + i;
      swimTo(c, cx + Math.cos(a) * r, y + Math.sin(t * 0.3) * 0.4, cz + Math.sin(a) * r, 1.2, dt, 1);
      const w = Math.sin(t * 2.2 + i);
      fl[0].rotation.z = w * 0.5; fl[1].rotation.z = -w * 0.5; fl[2].rotation.z = -w * 0.2; fl[3].rotation.z = w * 0.2;
    });
  }
  private manta(cx: number, cz: number, r: number, y: number, ph: number, sp: number): Critter {
    const o = new THREE.Group();
    const top = 0x2e3a4a;
    o.add(mesh([[1.0, 0.22, 1.4, 0, 0, 0, top], [0.9, 0.04, 1.2, 0, -0.12, 0, 0xeef2f5], [0.14, 0.12, 0.42, 0.36, 0, 0.86, top], [0.14, 0.12, 0.42, -0.36, 0, 0.86, top],
      [0.06, 0.06, 1.6, 0, 0, -1.4, top], [0.05, 0.06, 0.06, 0.4, 0.08, 0.6, 0xffffff], [0.05, 0.06, 0.06, -0.4, 0.08, 0.6, 0xffffff]]));
    const wings: THREE.Group[] = [];
    for (const sx of [1, -1]) {
      const w = joint([[1.1, 0.12, 1.1, sx * 0.55, 0, -0.05, top], [0.6, 0.1, 0.55, sx * 1.35, 0, -0.15, top], [1.0, 0.04, 1.0, sx * 0.55, -0.08, -0.05, 0xeef2f5]], sx * 0.5, 0, 0);
      wings.push(w); o.add(w);
    }
    o.scale.setScalar(1.8);
    const pos = new THREE.Vector3(cx + Math.cos(ph) * r, y, cz + Math.sin(ph) * r);
    return this.base('manta', o, pos, 7, (c, dt, t) => {
      const a = t * sp / r * 0.9 + ph;
      swimTo(c, cx + Math.cos(a) * r, y + Math.sin(t * 0.4 + ph) * 1.2, cz + Math.sin(a) * r, sp, dt, 1.2);
      const f = Math.sin(t * 1.6 + ph) * 0.45;
      wings[0].rotation.z = f; wings[1].rotation.z = -f;
      c.obj.rotation.z = Math.sin(t * 0.5) * 0.12;
    });
  }
  private whaleShark(cx: number, cz: number, r: number, y: number): Critter {
    const o = new THREE.Group();
    const skin = 0x46617f, belly = 0xdde3ea, spot = 0xe8eef4;
    const parts: Part[] = [[1.6, 1.3, 5, 0, 0, 0, skin], [1.4, 0.3, 4.6, 0, -0.6, 0, belly], [1.7, 1.0, 1.0, 0, -0.1, 2.9, skin], [1.2, 0.12, 0.06, 0, -0.32, 3.41, 0x1d2633],
      [0.15, 1.0, 0.9, 0, 1.0, -0.6, skin], [1.3, 0.12, 0.8, 1.2, -0.4, 1.2, skin, -0.3], [1.3, 0.12, 0.8, -1.2, -0.4, 1.2, skin, 0.3],
      [0.08, 0.14, 0.14, 0.86, 0.1, 3.0, 0x1b1b22], [0.08, 0.14, 0.14, -0.86, 0.1, 3.0, 0x1b1b22]];
    for (let k = 0; k < 26; k++) {
      const z = -2.2 + (k * 0.37) % 4.8, side = k % 3 - 1;
      parts.push(side === 0 ? [0.16, 0.06, 0.16, ((k * 0.53) % 1.2) - 0.6, 0.66, z, spot] : [0.06, 0.16, 0.16, side * 0.81, ((k * 0.41) % 0.9) - 0.2, z, spot]);
    }
    o.add(mesh(parts));
    const tail = joint([[0.9, 0.9, 1.6, 0, 0, -0.8, skin], [0.12, 2.4, 0.7, 0, 0.3, -1.8, skin]], 0, 0, -2.5);
    o.add(tail);
    const pos = new THREE.Vector3(cx + r, y, cz);
    return this.base('whale_shark', o, pos, 9, (c, dt, t) => {
      const a = t * 0.06;
      swimTo(c, cx + Math.cos(a) * r, y + Math.sin(t * 0.2) * 0.6, cz + Math.sin(a) * r, 1.4, dt, 0.6);
      tail.rotation.y = Math.sin(t * 1.4) * 0.3;
    });
  }
  private octopus(at: THREE.Vector3, cx: number, cz: number, bot: number): Critter {
    const o = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ color: 0xe0503a });
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.8, 0.72), mat); head.position.y = 0.78; o.add(head);
    o.add(mesh([[0.16, 0.2, 0.06, 0.2, 0.7, 0.37, 0xffffff], [0.16, 0.2, 0.06, -0.2, 0.7, 0.37, 0xffffff], [0.08, 0.12, 0.04, 0.2, 0.68, 0.41, 0x1b1b22], [0.08, 0.12, 0.04, -0.2, 0.68, 0.41, 0x1b1b22]]));
    const tg = new THREE.BoxGeometry(0.14, 0.12, 0.9); tg.translate(0, 0, 0.45);
    const arms: THREE.Mesh[] = [];
    for (let k = 0; k < 8; k++) { const m = new THREE.Mesh(tg, mat); m.position.y = 0.36; m.rotation.y = k / 8 * Math.PI * 2; o.add(m); arms.push(m); }
    const spots = [at.clone(), new THREE.Vector3(cx - 3.5, bot, cz - 3), new THREE.Vector3(cx + 3, bot, cz - 3.5), new THREE.Vector3(cx - 4, bot, cz + 3.5)];
    const sand = new THREE.Color(0xd9c38c), cols = [0xe0503a, 0xff8a3d, 0xb04bd0, 0xe0503a].map(c => new THREE.Color(c));
    let state: 'idle' | 'flee' | 'hide' = 'idle', st = 0, to = spots[0];
    const pos = at.clone();
    const c = this.base('octopus', o, pos, 4, (c, dt, t) => {
      st += dt;
      const p = this.g.player.pos, d = Math.hypot(p.x - c.pos.x, p.y + 0.8 - c.pos.y, p.z - c.pos.z);
      if (state === 'idle') {
        // slowly shifting colours
        const k = (t * 0.15) % 3, i = Math.floor(k);
        mat.color.copy(cols[i]).lerp(cols[i + 1], k - i);
        o.scale.y += (1 - o.scale.y) * Math.min(1, dt * 3);
        if (d < 3.2 && this.g.player.headInWater) {
          // startled: a puff of ink, and off it shoots to another hiding place
          state = 'flee'; st = 0;
          SFX.ink();
          this.g.fx.sparkle(c.pos.x, c.pos.y + 0.8, c.pos.z, 30, 0x1a1a2a, 1.4);
          to = spots.filter(s => s.distanceTo(c.pos) > 2)[Math.floor(Math.random() * 3)] ?? spots[0];
        }
      } else if (state === 'flee') {
        swimTo(c, to.x, to.y + (st < 0.8 ? 1.2 : 0), to.z, 6, dt, 4);
        if (c.pos.distanceTo(to) < 0.4 || st > 2.5) { state = 'hide'; st = 0; c.pos.copy(to); c.vel.set(0, 0, 0); }
      } else {
        // hiding: the colour of the sand, flat on the floor
        mat.color.lerp(sand, Math.min(1, dt * 2));
        o.scale.y += (0.55 - o.scale.y) * Math.min(1, dt * 2);
        if (st > 7 && d > 3.5) { state = 'idle'; st = 0; }
      }
      c.obj.rotation.x = 0;
      arms.forEach((m, k) => { m.rotation.x = 0.55 + Math.sin(t * (state === 'flee' ? 9 : 2) + k) * 0.25; });
    });
    c.dispose = () => { tg.dispose(); };
    return c;
  }
  private jelly(cx: number, cz: number, i: number, bot: number): Critter {
    const col = [0xff9ee6, 0xb7a2ff, 0x9fe8ff][i % 3];
    const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.7, depthWrite: false });
    const o = new THREE.Group();
    const bell = new THREE.Mesh(boxes([[0.6, 0.32, 0.6, 0, 0, 0, 0xffffff], [0.4, 0.16, 0.4, 0, 0.22, 0, 0xffffff]]), mat);
    o.add(bell);
    const tm = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.45, depthWrite: false });
    const parts: Part[] = [];
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; parts.push([0.03, 0.8, 0.03, Math.cos(a) * 0.2, -0.55, Math.sin(a) * 0.2, 0xffffff]); }
    const tent = new THREE.Mesh(boxes(parts), tm); o.add(tent);
    const a0 = i * 1.9, r = 1.2 + (i % 3) * 1.1, lo = bot + 3, hi = SEA - 8;
    const pos = new THREE.Vector3(cx + Math.cos(a0) * r, lo + (hi - lo) * ((i * 0.37) % 1), cz + Math.sin(a0) * r);
    let vy = 0.3;
    return this.base('jellyfish', o, pos, 3.5, (c, dt, t) => {
      // a pulse pushes it up, then it drifts slowly down
      const pulse = Math.max(0, Math.sin(t * 2.2 + i));
      vy += (pulse * 0.9 - 0.25 - vy) * Math.min(1, dt * 3);
      c.pos.y += vy * dt;
      if (c.pos.y > hi) c.pos.y = hi; if (c.pos.y < lo) { c.pos.y = lo; vy = 0.5; }
      const a = a0 + t * 0.05;
      c.pos.x = cx + Math.cos(a) * r; c.pos.z = cz + Math.sin(a) * r;
      bell.scale.set(1 + pulse * 0.15, 1 - pulse * 0.2, 1 + pulse * 0.15);
      tent.scale.y = 1 + pulse * 0.15;
    });
  }
  private sardines(cx: number, cz: number, y: number, n: number): Critter {
    const geo = new THREE.BoxGeometry(0.07, 0.13, 0.32);
    const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xcdd8e6, emissive: 0x2a3a4a }), n);
    im.frustumCulled = false;
    const fish = Array.from({ length: n }, (_, k) => ({ a: k * 2.39, r: 1.1 + (k % 7) * 0.28, h: ((k * 0.61) % 2.4) - 1.2, sp: 1.3 + (k % 5) * 0.12 }));
    const home = new THREE.Vector3(cx, y, cz), pos = home.clone();
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3();
    // the instanced school sits at the world origin of the site group; the ball's centre moves
    const o = new THREE.Group(); o.add(im);
    const c = this.base('sardines', o, pos, 5, (c, dt, t) => {
      const p = this.g.player;
      // swim close and the ball swirls round you
      const close = p.headInWater && Math.hypot(p.pos.x - home.x, p.pos.z - home.z) < 12 && p.pos.y < SEA - 6;
      const tx = close ? p.pos.x : home.x, ty = close ? p.pos.y + 0.9 : home.y, tz = close ? p.pos.z : home.z;
      c.pos.x += (tx - c.pos.x) * Math.min(1, dt * 0.8); c.pos.y += (ty - c.pos.y) * Math.min(1, dt * 0.8); c.pos.z += (tz - c.pos.z) * Math.min(1, dt * 0.8);
      const wide = close ? 1.6 : 1;
      fish.forEach((f, k) => {
        const a = f.a + t * f.sp, r = f.r * wide;
        at.set(Math.cos(a) * r, f.h + Math.sin(t * 1.3 + k) * 0.25, Math.sin(a) * r);
        e.set(0, -a, 0); q.setFromEuler(e);
        m.compose(at, q, one); im.setMatrixAt(k, m);
      });
      im.instanceMatrix.needsUpdate = true;
    });
    return c;
  }

  // ------------------------------------------------------------ dive gear on the avatar
  private buildGear() {
    const glass = new THREE.MeshLambertMaterial({ color: 0x9fe3ff, transparent: true, opacity: 0.55, emissive: 0x204050 });
    const frame = new THREE.MeshLambertMaterial({ color: 0x1fb5c9 }), tube = new THREE.MeshLambertMaterial({ color: 0xffd23a });
    const gm = new THREE.Mesh(new THREE.BoxGeometry(1, 0.42, 0.12), glass); gm.position.set(0, 0.12, 0.06);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.5, 0.08), frame); fr.position.set(0, 0.12, 0);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.12, 1.06), frame); strap.position.set(0, 0.12, -0.52);
    const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.12), tube); t1.position.set(0.56, 0.4, -0.3);
    const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.36), tube); t2.position.set(0.5, -0.06, -0.12);
    this.mask.add(fr, gm, strap, t1, t2);
    const fin = new THREE.MeshLambertMaterial({ color: 0xff8a3d });
    for (let k = 0; k < 2; k++) { const f = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 1.9), fin); m.position.set(0, 0, 0.55); f.add(m); this.fins.push(f); }
    const tk = new THREE.MeshLambertMaterial({ color: 0xffd23a }), tk2 = new THREE.MeshLambertMaterial({ color: 0x40464f });
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.95, 10), tk); cyl.position.set(0, 0, 0);
    const valve = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), tk2); valve.position.set(0, 0.55, 0);
    this.tank.add(cyl, valve);
    for (const o of [this.mask, this.tank, ...this.fins]) o.visible = false;
  }
  /** fit the gear to the avatar (again after the avatar was rebuilt), and show what's worn in the water */
  private tickGear() {
    const g = this.g, r = g.avatar, p = g.player;
    if (!r) return;
    if (this.gearRig !== r) {
      this.gearRig = r;
      r.root.updateMatrixWorld(true);
      const fit = (part: THREE.Object3D) => {
        // the part's box in its own space (its 8 world corners brought back)
        const b = new THREE.Box3().setFromObject(part), inv = part.matrixWorld.clone().invert(), out = new THREE.Box3();
        for (let k = 0; k < 8; k++) out.expandByPoint(new THREE.Vector3(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z).applyMatrix4(inv));
        return out;
      };
      const h = fit(r.head), hw = h.max.x - h.min.x, hd = h.max.z - h.min.z, hh = h.max.y - h.min.y;
      this.mask.scale.set(hw * 1.02, hh, hd * 1.02);
      this.mask.position.set((h.min.x + h.max.x) / 2, h.min.y + hh * 0.5, h.max.z - 0.06 * hd + 0.02);
      r.head.add(this.mask);
      r.legs.slice(0, 2).forEach((leg, k) => {
        const l = fit(leg), lw = l.max.x - l.min.x;
        const f = this.fins[k]; f.scale.setScalar(lw); f.position.set((l.min.x + l.max.x) / 2, l.min.y + lw * 0.06, (l.min.z + l.max.z) / 2);
        leg.add(f);
      });
      const bd = fit(r.body), bw = bd.max.x - bd.min.x;
      this.tank.scale.setScalar(bw * 0.85); this.tank.position.set((bd.min.x + bd.max.x) / 2, (bd.min.y + bd.max.y) / 2 + bw * 0.1, bd.min.z - bw * 0.2);
      r.body.add(this.tank);
    }
    const gear = this.gear, wet = p.inWater && !g.fun?.riding;
    this.mask.visible = wet && !!gear.snorkel && !g.hasHat('hat_diver');
    for (const f of this.fins) f.visible = wet && !!gear.flippers;
    this.tank.visible = wet && !!gear.tank && g.full;
  }

  // ------------------------------------------------------------ the Dive Shop
  shopModal() {
    const g = this.g, ui = g.ui;
    const items: { id: keyof Gear; icon: string; name: T2; what: T2; price: number; full?: boolean }[] = [
      { id: 'snorkel', icon: '🤿', name: ['Snorkel & Masker', 'Snorkel & Mask'], price: 40, what: ['Lihat ke bawah di permukaan air: wajahmu masuk ke air dan kamu tetap bisa bernapas!', 'Look down at the surface: your face goes in the water and you can still breathe!'] },
      { id: 'flippers', icon: '🐸', name: ['Kaki Katak', 'Flippers'], price: 60, what: ['Berenang dan menyelam jauh lebih cepat.', 'Swim and dive much faster.'] },
      { id: 'tank', icon: '🫧', name: ['Tabung Udara', 'Air Tank'], price: 120, full: true, what: [`Napas jauh lebih lama di bawah air: ${AIR_TANK} detik!`, `Much longer breath under the water: ${AIR_TANK} seconds!`] },
    ];
    const { el, close } = ui.modal(`<div class="shop diveShop"><h2>🤿 ${tr('Toko Selam', 'Dive Shop')}</h2><p class="shopHave"></p><div class="shopList"></div><p class="dsTip"></p><button class="btn ghost small" id="dsX">${tr('Tutup', 'Close')}</button></div>`);
    const render = () => {
      const have = g.stats.coins || 0, gear = this.gear, fmt = (n: number) => n.toLocaleString();
      el.querySelector<HTMLElement>('.shopHave')!.innerHTML = `${tr('Koinmu', 'Your coins')}: <b>🪙 ${fmt(have)}</b>`;
      el.querySelector<HTMLElement>('.shopList')!.innerHTML = items.map((it, i) => {
        const own = !!gear[it.id], lock = it.full && !g.full;
        const sum = own ? tr('Sudah punya ✓', 'You have it ✓') : have >= it.price ? `${fmt(have)} − ${it.price} = ${fmt(have - it.price)}` : tr(`Kurang ${fmt(it.price - have)} koin`, `${fmt(it.price - have)} more coins needed`);
        return `<div class="shopRow ${own || have >= it.price ? '' : 'poor'}"><span class="dsI">${it.icon}</span><div><b>${t2(it.name)}${lock ? ' 🔒' : ''}</b><small>${t2(it.what)}</small><small>${sum}</small></div>${own ? '<span class="jok">✓</span>' : `<button class="btn small ${have >= it.price ? 'gold' : 'ghost'}" data-buy="${i}">🪙 ${it.price}</button>`}</div>`;
      }).join('');
      el.querySelector<HTMLElement>('.dsTip')!.textContent = tr(`Napasmu: ${Math.round(this.max)} detik. Gelembung di atas layar menunjukkan sisa napasmu 🫧`, `Your breath: ${Math.round(this.max)} seconds. The bubbles at the top of the screen show how much breath is left 🫧`);
      el.querySelectorAll<HTMLElement>('[data-buy]').forEach(b => (b.onclick = () => {
        const it = items[+b.dataset.buy!];
        if (it.full && !g.can('air_tank')) return;
        if (!g.spendCoins(it.price)) { SFX.error(); ui.toast(tr('Koinnya belum cukup. Sholat berjamaah dan selesaikan misi untuk dapat koin!', 'Not enough coins yet. Pray together and finish quests to earn coins!')); return; }
        this.gear[it.id] = true; SFX.pickup(); ui.confetti?.(30);
        g.stats.bought = (g.stats.bought || 0) + 1;
        ui.toast(`${it.icon} ${t2(it.name)}! ${t2(it.what)}`, 4500);
        g.saveSoon(); render();
      }));
    };
    render();
    (el.querySelector('#dsX') as HTMLElement).onclick = () => close();
  }
}

/** the Dive Shop counter in the water hut at the Snorkel Lagoon */
export class DiveShop implements Activity {
  readonly id = 'dive_shop';
  active = false;
  private at: THREE.Vector3;
  constructor(private sea: SeaLife, l: Landmark) { const s = l.at!.shop; this.at = new THREE.Vector3(s[0], s[1], s[2]); }
  near(p: THREE.Vector3) { return Math.hypot(p.x - this.at.x, p.z - this.at.z) < 3.2 && Math.abs(p.y - this.at.y) < 2; }
  button(): [string, string] { return ['🤿', tr('Toko Selam', 'Dive Shop')]; }
  open() { this.sea.shopModal(); }
  tap() { }
  step() { return false; }
  quit() { }
}
