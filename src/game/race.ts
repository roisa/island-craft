// Go-kart races on the three race tracks (the big circuit, the Snow track and the Desert track):
// you, Baby Mo and the racers, three or four laps, with mystery boxes, boost pads and a jump ramp.
// Kept easy for a child: after GO your kart drives by itself, you only steer
// (the joystick pulled back brakes), and a gentle helper keeps you pointing
// along the track. The others race you as a pack: each heads for a spot just ahead of or behind you, changing
// it every few seconds, and moves over to overtake, so places swap all race long.
import * as THREE from 'three';
import type { Game } from '../main';
import { tr } from '../i18n';
import type { Landmark } from '../world/landmarks';
import { buildBlocky, type BlockyOpts } from './blocky';
import { applyPrayerPose, buildAnimal, type Rig } from './models';
import { SFX, Speech, RaceAudio, prefetchSums } from './audio';
import { getLang } from '../i18n';
import { TRACKS, LAPS_FOR, letterSet, letterSpots, ranking, rollPower, POWER_ICON, POWER_NAME, type Track, type TrackKind, type PowerUp } from './track';
import { LETTERS } from '../world/blocks';
import { playLetter } from './audio';
import { FREE_LETTERS } from './unlock';
import { hourWords } from './clock';

/** laps on the big circuit (the Snow track has 5) */
export const LAPS = LAPS_FOR.main;
export const PRIZE = [100, 60, 40, 30, 25, 20];
/** the big races of the day, by the game clock: a notice comes a little before, and villagers come to watch */
export const RACE_TIMES = [10, 16];
/** is it time to tell you about the big race? (the hour just went past a quarter of an hour before one) */
export function raceSoon(before: number, now: number): number | null {
  // (only while the race is still ahead: a jump in the clock, e.g. to a prayer time, past the race says nothing)
  for (const h of RACE_TIMES) { const at = h - 0.25; if (before < at && now >= at && now < h) return h; }
  return null;
}
/** are the villagers at the grandstand? (from half an hour before a big race until an hour and a half after) */
export const crowdTime = (hour: number) => RACE_TIMES.some(h => hour >= h - 0.5 && hour < h + 1.5);
const MAX = 13.5, OFF = 6;

interface Kart {
  obj: THREE.Group; name: string; color: number;
  // AI: distance driven along the lap line and the lane; player: position, heading and speed
  s: number; lane: number; top: number;
  x: number; z: number; yaw: number; v: number;
  rig?: Rig; done?: number;
  /** spinning round after a banana or a ⭐ bump (seconds left), and a turbo from a mystery box */
  spin?: number; boost?: number;
  /** a racer's plan: the gap to you it races for (metres, + ahead), until when, and the lane it's moving to */
  aim?: number; aimT?: number; laneTo?: number;
  /** standing on the podium (metres up), and your kart's sideways slide in a drift */
  lift?: number; slide?: number;
}
/** a moment of your best jump, for the replay at the end */
interface JumpFrame { t: number; x: number; z: number; yaw: number; hop: number; hopT: number }
/** the flyover before the countdown, and the finish: slow motion, the jump replay, the podium (seconds) */
const SHOT = 1.4, SETTLE = 1.4, SLOWMO = 2.8, PODIUM = 7;

const DRIVERS: { name: string; color: number; look?: BlockyOpts }[] = [
  { name: 'Kak Dina', color: 0x2f6fde, look: { skin: '#E8B48A', shirt: 0x2f6fde, pants: 0x2a3550, hijab: 0x1f2a44, tunic: true, adult: true, lashes: true, backpack: null, emblem: null, hair: 0x2b2018, shoes: 0xf4f4f4 } },
  { name: 'Bang Rizal', color: 0xf2b134, look: { skin: '#D9A27A', shirt: 0xf2b134, pants: 0x3b3a3d, peci: 0xe4423a, adult: true, backpack: null, emblem: null, hair: 0x1f1a1a, shoes: 0x3b3a3d } },
  { name: 'Pak Budi', color: 0x9b59b6, look: { skin: '#C98E66', shirt: 0x9b59b6, pants: 0x2a3550, peci: 0x1f1f1f, adult: true, backpack: null, emblem: null, hair: 0x1f1a1a, shoes: 0x3b3a3d } },
  { name: 'Kak Sari', color: 0x1abc9c, look: { skin: '#F1C7A3', shirt: 0x1abc9c, pants: 0x3b3a3d, hijab: 0xf2a7c3, tunic: true, adult: true, lashes: true, backpack: null, emblem: null, hair: 0x2b2018, shoes: 0xf4f4f4 } },
];
const KART_COLORS = [0xe4423a, 0x8dc63f, ...DRIVERS.map(d => d.color)];
/** the people watching from the grandstand */
const CROWD: BlockyOpts[] = [
  { skin: '#E8B48A', shirt: 0xe4423a, pants: 0x2a3550, peci: 0x1f1f1f, adult: true, backpack: null, emblem: null, hair: 0x1f1a1a },
  { skin: '#D9A27A', shirt: 0x2e78d6, pants: 0x3b3a3d, hijab: 0xf2b134, tunic: true, adult: true, backpack: null, emblem: null, hair: 0x2b2018 },
  { skin: '#F1C7A3', shirt: 0x8dc63f, pants: 0x2a3550, backpack: null, emblem: null, hair: 0x3b2a1a },
  { skin: '#C98E66', shirt: 0xf2a7c3, pants: 0x3b3a3d, hijab: 0x9b59b6, tunic: true, adult: true, backpack: null, emblem: null, hair: 0x1f1a1a },
  { skin: '#E8B48A', shirt: 0xf2b134, pants: 0x3b3a3d, backpack: null, emblem: null, hair: 0x1f1a1a },
  { skin: '#D9A27A', shirt: 0xffffff, pants: 0x2a3550, peci: 0xe4423a, adult: true, backpack: null, emblem: null, hair: 0x1f1a1a },
  { skin: '#F1C7A3', shirt: 0x1abc9c, pants: 0x3b3a3d, hijab: 0xffffff, tunic: true, backpack: null, emblem: null, hair: 0x2b2018 },
];

/** the sum for the coins you just picked up: what to show and what to say */
export function addLine(before: number, add: number): { show: string; say: [string, string] } {
  const after = before + add;
  if (before === 0) return { show: `🪙 ${after}`, say: [`${after} koin!`, after === 1 ? 'One coin!' : `${after} coins!`] };
  // short enough to finish before the next thing on the track
  return {
    show: `🪙 ${before} + ${add} = ${after}`,
    say: [`${before} tambah ${add} sama dengan ${after}!`, `${before} plus ${add} makes ${after}!`],
  };
}

interface TrackCoin { s: number; lane: number; group: number; mesh: THREE.Object3D; taken: boolean }
interface MysteryBox { s: number; lane: number; mesh: THREE.Object3D; back: number }
interface Peel { x: number; z: number; mesh: THREE.Object3D }
interface Tumbleweed { s: number; lane: number; dir: number; mesh: THREE.Object3D; ph: number }

/** each track: its name, and what its karts' driving feels like */
const TRACK_NAME: Record<TrackKind, [string, string]> = {
  main: ['Sirkuit Balap', 'the Race Track'], snow: ['Sirkuit Salju', 'the Snow Track'], desert: ['Sirkuit Gurun', 'the Desert Track'],
};
/** the landmark that builds each track */
export const TRACK_ID: Record<TrackKind, string> = { main: 'race_track', snow: 'snow_track', desert: 'desert_track' };

export class Race {
  active = false;
  /** intro: the camera flies over the track; finish: slow motion over the line; replay: your best jump; podium */
  phase: 'intro' | 'count' | 'go' | 'finish' | 'replay' | 'podium' | 'done' = 'count';
  karts: Kart[] = [];
  private t = 0; private count = 0; private prevS = 0;
  /** metres driven since the start line (laps × LAP + this lap) */
  total = 0;
  readonly cx: number; readonly cz: number; readonly y: number;
  readonly tk: Track;
  readonly id: string;
  constructor(private g: Game, l: Landmark, readonly kind: TrackKind = 'main') {
    const c = l.at!.centre; this.cx = c[0]; this.cz = c[2]; this.y = c[1];
    this.stand = kind === 'main' ? l.at!.stand ?? null : null; // (the villagers come to the big circuit's grandstand)
    this.tk = TRACKS[kind]; this.id = l.id;
  }
  get name() { const n = TRACK_NAME[this.kind]; return tr(n[0], n[1]); }
  /** the karts waiting on the grid when nobody is racing, so you can find them */
  private parked: THREE.Group[] = []; private armed = true;
  /** the grid spots: you and Baby Mo in front, the racers behind */
  static readonly GRID: [number, number][] = [[-2.5, 1.8], [-2.5, -1.8], [-7, 2.6], [-7, -1.0], [-11.5, 1.0], [-11.5, -2.6]];
  /** a big race (at a set time, with the villagers watching): double prizes */
  grand = false;
  private ramps: THREE.Group[] = [];
  private crowd: { rig: ReturnType<typeof buildBlocky>; ph: number }[] = []; private stand: [number, number, number] | null = null;
  private lastHour = -1;
  /** your kart's place on the grid */
  myKart() { const p = this.tk.pointAt(Race.GRID[0][0], Race.GRID[0][1]); return new THREE.Vector3(this.cx + p.x, this.y, this.cz + p.z); }
  /** is this point close to the track (to show the karts and the 🏁 button)? */
  private around(p: THREE.Vector3, pad: number, dy: number) { return Math.abs(p.x - this.cx) < this.tk.half + this.tk.R + pad && Math.abs(p.z - this.cz) < this.tk.R + pad && Math.abs(p.y - this.y) < dy; }
  /**
   * Every half second when not racing: the karts wait on the grid while you're near, Baby Mo
   * tells you where they are the first time, and walking up to your red kart starts a race.
   */
  idle(p: THREE.Vector3) {
    const g = this.g, close = !this.active && this.around(p, 30, 20);
    if (close && !this.parked.length) {
      this.parked = Race.GRID.map(([s, lane], i) => {
        const obj = kartModel(KART_COLORS[i]);
        const q = this.tk.pointAt(s, lane); obj.position.set(this.cx + q.x, this.y, this.cz + q.z); obj.rotation.y = q.yaw;
        g.scene.add(obj); return obj;
      });
    } else if (!close && this.parked.length) this.clearParked();
    if (!close) return;
    const k = this.myKart(), d = Math.hypot(p.x - k.x, p.z - k.z);
    if (!g.stats.raceHint && this.near(p) && !g.ui.isOpen()) {
      g.stats.raceHint = 1;
      g.ui.say(tr('Gokartnya ada di garis start, di bawah lampu start! Naik ke gokart merah, atau ketuk 🏁 Balapan! 🏎️', 'The go-karts are on the start line, under the start lights! Walk to the red kart, or tap 🏁 Race! 🏎️'), 'idea', 7000);
    }
    if (d > 4) this.armed = true;
    else if (d < 1.4 && this.armed && !g.fun.riding && !g.ui.isOpen() && !g.tennis?.active) { this.armed = false; this.start(); }
  }
  private clearParked() { for (const o of this.parked) dropKart(this.g.scene, o); this.parked = []; }

  /**
   * Every frame: the notice before a big race, and the villagers on the grandstand
   * (there from a little before until a while after, cheering while you race). Only the big circuit has these.
   */
  tick(dt: number, hour: number) {
    const g = this.g;
    if (this.kind !== 'main') return;
    if (this.lastHour >= 0) {
      const h = raceSoon(this.lastHour, hour);
      if (h !== null) this.notice(h);
    }
    this.lastHour = hour;
    // the 🏁 button goes once the race has started or the time has passed
    if (this.soonUntil > 0 && (hour > this.soonUntil || hour < this.soonUntil - 2 || this.active)) { this.soonUntil = -1; g.ui.raceSoon(null); }
    const want = crowdTime(hour) || this.active; // (the villagers come to watch every race on the big circuit; at race time they wait for it)
    if (want && !this.crowd.length && this.stand) this.seatCrowd();
    else if (!want && this.crowd.length) this.clearCrowd();
    if (this.crowd.length) {
      const t = performance.now() / 1000, cheer = this.active && this.phase !== 'count';
      for (const c of this.crowd) {
        const r = c.rig, w = Math.sin(t * (cheer ? 7 : 2) + c.ph);
        r.armL?.rotation.set(cheer ? -2.7 + w * 0.35 : -0.2 + w * 0.1, 0, 0);
        r.armR?.rotation.set(cheer ? -2.7 - w * 0.35 : -0.2 - w * 0.1, 0, 0);
        r.root.position.y = (r.root.userData.y as number) + (cheer ? Math.max(0, w) * 0.12 : 0);
      }
    }
    void dt;
  }
  /** “the big race starts soon”: Baby Mo says so and a 🏁 button lets you go and join (nothing stops the game) */
  private soonUntil = -1;
  private notice(h: number) {
    const g = this.g, at = `${String(h).padStart(2, '0')}:00`;
    if (this.active) return;
    SFX.quest();
    const [hId, hEn] = hourWords(h);
    g.ui.say(tr(`Balapan besar ${hId}! Ada 6 pembalap dan warga desa datang menonton. Hadiahnya dua kali lipat. Ketuk 🏁 untuk ikut!`, `The big race is at ${hEn}! Six racers, and the villagers are coming to watch. Double prizes. Tap 🏁 to join!`), 'idea', 8000);
    g.ui.raceSoon(tr(`Balapan ${at} — ikut!`, `Race at ${at} — join!`), () => { if (g.goPlace('race_track')) setTimeout(() => { if (!this.active) this.start(true); }, 1500); });
    this.soonUntil = h + 0.75;
  }
  private seatCrowd() {
    const g = this.g, [sx, sy, sz] = this.stand!;
    let n = 0;
    for (let k = 0; k < 4; k++) for (let i = -4; i <= 4; i++) {
      if ((i + k) % 2 !== 0 && n > 6) continue;
      const rig = buildBlocky(CROWD[n % CROWD.length]);
      // sitting on the step: each row a block higher and further back
      rig.root.position.set(sx + i * 4 + (k % 2) * 2, sy + 1 + k, sz - k);
      rig.root.userData.y = rig.root.position.y;
      g.scene.add(rig.root); this.crowd.push({ rig, ph: Math.random() * 6 });
      if (++n >= 16) return;
    }
  }
  private clearCrowd() { for (const c of this.crowd) { this.g.scene.remove(c.rig.root); disposeRig(c.rig.root); } this.crowd = []; }
  /** how many villagers are watching */
  get watching() { return this.crowd.length; }

  /** close enough to the track to start a race */
  near(p: THREE.Vector3) { return Math.abs(p.x - this.cx) < this.tk.half + this.tk.R + 12 && Math.abs(p.z - this.cz) < this.tk.R + 14 && Math.abs(p.y - this.y) < 6; }
  // the coins on the track, and adding them up
  private coins: TrackCoin[] = []; private coinLap = 0;
  /** coins picked up this race */
  got = 0;
  private sum: { group: number; before: number; add: number; at: number } | null = null;
  private boostT = 0;
  private coinMat = new THREE.MeshLambertMaterial({ color: 0xffc83d, emissive: 0x8a5a00, emissiveIntensity: 0.45 });
  private coinGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.14, 20);
  private layCoins(lap: number) {
    this.clearCoins(); this.coinLap = lap;
    for (const c of this.tk.coinPlan(lap)) {
      // a gold disc standing up, spinning round so you see its face
      const p = this.tk.pointAt(c.s, c.lane), mesh = new THREE.Group(), disc = new THREE.Mesh(this.coinGeo, this.coinMat);
      disc.rotation.x = Math.PI / 2; mesh.add(disc); mesh.rotation.y = c.s;
      mesh.position.set(this.cx + p.x, this.y + 1.0, this.cz + p.z);
      this.g.scene.add(mesh); this.coins.push({ ...c, mesh, taken: false });
    }
  }
  private clearCoins() { for (const c of this.coins) this.g.scene.remove(c.mesh); this.coins = []; }
  /** show (and say, unless a letter was just read out) the sum for the coins just picked up */
  private flushSum(say = true) {
    const s = this.sum; if (!s) return; this.sum = null;
    const line = addLine(s.before, s.add);
    this.tell(line.show, 1);
    // (it waits for a line being said, and nothing cuts it off: see Speech.talk)
    if (say && this.t - this.letterAt > 2) Speech.talk(getLang() === 'en' ? line.say[1] : line.say[0], getLang(), true, 1, true);
  }
  /** where you are on the track: laps done and metres into this one */
  get lap() { return Math.min(this.laps, Math.floor(Math.max(0, this.total) / this.tk.LAP) + 1); }
  /** how many laps this track's races have (about a minute of racing) */
  get laps() { return LAPS_FOR[this.kind]; }

  // ---------- hijaiyah letters on the track ----------
  /** this race's four letters (indices into LETTERS): ا ب ت ث first, then ج ح خ د … round and round */
  set: number[] = [0, 1, 2, 3];
  /** letters picked up this race, and how many of each */
  read = 0; private readEach: number[] = [0, 0, 0, 0];
  private letters: { s: number; lane: number; slot: number; mesh: THREE.Group; taken: boolean; fly: number; ph: number }[] = [];
  private static letterMats = new Map<number, THREE.MeshLambertMaterial>();
  private static letterKit: { box: THREE.BoxGeometry; side: THREE.MeshLambertMaterial; balloon: THREE.SphereGeometry; knot: THREE.ConeGeometry; string: THREE.CylinderGeometry; strMat: THREE.MeshBasicMaterial; colours: THREE.MeshStandardMaterial[] } | null = null;
  /** a letter face like the tiles at the letter shrines: green, a gold frame, the letter in white (the whole square painted, so no dark corners) */
  private letterMat(i: number) {
    let m = Race.letterMats.get(i);
    if (m) return m;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d')!;
    x.fillStyle = '#ffd23f'; x.fillRect(0, 0, 128, 128);                       // the gold frame, edge to edge
    const gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#3ccf7e'); gr.addColorStop(1, '#138a4c');
    x.fillStyle = gr; x.beginPath(); x.roundRect(9, 9, 110, 110, 16); x.fill();
    x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.roundRect(15, 13, 98, 30, 12); x.fill(); // a little shine
    // the letter, centred by its real ink box (dots included)
    const g = LETTERS[i].g, FONT = '"Scheherazade New","Noto Naskh Arabic","Amiri",serif';
    x.direction = 'rtl'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.font = `700 80px ${FONT}`;
    const mt = x.measureText(g), iw = mt.actualBoundingBoxLeft + mt.actualBoundingBoxRight, ih = mt.actualBoundingBoxAscent + mt.actualBoundingBoxDescent;
    x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 6;
    x.fillText(g, (128 - iw) / 2 + mt.actualBoundingBoxLeft, (128 - ih) / 2 + mt.actualBoundingBoxAscent);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    m = new THREE.MeshLambertMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.3 });
    Race.letterMats.set(i, m);
    return m;
  }
  /** the shared shapes: the letter box, its plain sides, a balloon, its knot and string, and the four balloon colours */
  private static kit() {
    if (this.letterKit) return this.letterKit;
    const colours = [0xff5f6d, 0x4aa8ff, 0xffc93c, 0xb57bff].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.25, metalness: 0.05, emissive: c, emissiveIntensity: 0.15 }));
    this.letterKit = {
      box: new THREE.BoxGeometry(1.3, 1.3, 1.3),
      side: new THREE.MeshLambertMaterial({ color: 0x22a862, emissive: 0x0b5a30, emissiveIntensity: 0.25 }),
      balloon: new THREE.SphereGeometry(0.66, 20, 14), knot: new THREE.ConeGeometry(0.1, 0.16, 8),
      string: new THREE.CylinderGeometry(0.014, 0.014, 0.9, 4), strMat: new THREE.MeshBasicMaterial({ color: 0xffffff }),
      colours,
    };
    return this.letterKit;
  }
  /**
   * A letter box hanging from a balloon: the letter on all four sides (so it reads from any angle as the
   * box turns), plain green on top and bottom. Drive into it and it floats away up into the sky, then pops.
   */
  private letterBox(i: number, slot: number) {
    const K = Race.kit(), face = this.letterMat(i), grp = new THREE.Group();
    const box = new THREE.Mesh(K.box, [face, face, K.side, K.side, face, face]); // (+x −x +y −y +z −z)
    box.name = 'box'; grp.add(box);
    const top = new THREE.Group(); top.name = 'balloon'; top.position.y = 0.65; grp.add(top);
    const str = new THREE.Mesh(K.string, K.strMat); str.position.y = 0.45; top.add(str);
    const knot = new THREE.Mesh(K.knot, K.colours[slot]); knot.position.y = 0.95; knot.rotation.x = Math.PI; top.add(knot);
    const ball = new THREE.Mesh(K.balloon, K.colours[slot]); ball.scale.set(1, 1.18, 1); ball.position.y = 1.7; top.add(ball);
    return grp;
  }
  /** this lap's letters: each of the four once, spread round the lap */
  private layLetters(lap = 1) {
    this.clearLetters();
    for (const sp of letterSpots(this.tk, lap)) {
      const mesh = this.letterBox(this.set[sp.slot], sp.slot), p = this.tk.pointAt(sp.s, sp.lane);
      mesh.position.set(this.cx + p.x, this.y + 1.3, this.cz + p.z); mesh.rotation.y = p.yaw + Math.PI; // (a face towards you as you come)
      this.g.scene.add(mesh); this.letters.push({ ...sp, mesh, taken: false, fly: 0, ph: Math.random() * 6 });
    }
  }
  private clearLetters() { for (const l of this.letters) this.g.scene.remove(l.mesh); this.letters = []; }
  /** a letter that was hit: up, up and away, spinning, then the balloon pops in a puff of colour */
  private flyLetter(l: { mesh: THREE.Group; fly: number; slot: number }, dt: number) {
    l.fly += dt;
    const m = l.mesh, k = l.fly;
    m.position.y += dt * (3 + k * 9);                 // faster and faster
    m.rotation.y += dt * (4 + k * 6);
    m.rotation.z = Math.sin(k * 9) * 0.25;
    m.scale.setScalar(1 + k * 0.35);
    if (k > 1.15) {
      const b = m.getObjectByName('balloon')!, at = new THREE.Vector3(); b.getWorldPosition(at);
      this.g.fx.sparkle(at.x, at.y + 1.7, at.z, 18, [0xff5f6d, 0x4aa8ff, 0xffc93c, 0xb57bff][l.slot], 3);
      SFX.pop(4); m.visible = false; l.fly = -1;
    }
  }
  /** you drove through a letter: say it, show it big, and a green turbo! */
  private readLetter(slot: number, at: THREE.Vector3) {
    const g = this.g, i = this.set[slot], L = LETTERS[i];
    this.read++; this.readEach[slot]++;
    this.boostT = Math.max(this.boostT, 1.6); this.letterZoom = 1.6;
    g.fx.sparkle(at.x, at.y, at.z, 16, 0x3ccf7e, 2.4);
    if (this.sum) this.flushSum(false); // (the coins' sum is shown, but the letter is the one said aloud)
    Speech.queue(() => playLetter(i, L.ar, L.name)); this.letterAt = this.t; // (a sum being said finishes first; then the letter goes before anything else waiting)
    this.tell(`${L.g}  ${L.name}`, 2);
  }
  private letterZoom = 0; private letterAt = -9;
  /**
   * One message in the middle of the screen at a time: a new one only replaces the one showing
   * if it matters as much (2 a letter, 1 the coins' sum, 0 a little cheer) or that one has been
   * read already, so a child is never given two things at once.
   */
  private tell(text: string, prio: 0 | 1 | 2) {
    if (prio < this.toldPrio && this.t - this.toldAt < 1.6) return;
    this.toldPrio = prio; this.toldAt = this.t;
    this.g.ui.raceMath(text);
  }
  private toldPrio = 0; private toldAt = -9;

  // ---------- mystery boxes, power-ups, the ramp and the track's own surprises ----------
  /** the power-up you're holding (tap 🚀 / Space to use it), and the one being rolled in the box */
  item: PowerUp | null = null;
  private rolling = 0; private rolled: PowerUp | null = null;
  private rocketT = 0; private starT = 0; private shieldT = 0; private magnetT = 0;
  /** in the air off the jump ramp (seconds left), and how high */
  private hopT = 0; hop = 0; private jumpT0 = 0;
  /** the way the kart is actually moving (it lags behind where it points on ice) */
  private dir = 0;
  private boxes: MysteryBox[] = []; private peels: Peel[] = []; private weeds: Tumbleweed[] = []; private extras: THREE.Object3D[] = [];
  private bubble: THREE.Mesh | null = null;
  private bannerT = 0; private lastPlace = 0; private placeAt = 0; private calloutAt = -9; private surfaceAt = -9;
  /** the joystick, eased (so a little wobble doesn't jerk the kart), and the drift: seconds held, side, spark level */
  private steer = 0; private drift = 0; private driftSide = 0; private driftLvl = 0;
  /** the chase camera: its own heading (it follows the kart's turns a moment later), position, zoom, shake */
  private cam = { yaw: 0, pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 0, base: 0, at: 0, init: false, shake: 0, roll: 0 };
  private introT = 0; private finT = 0; private finalOrder: number[] | null = null; private finalTime = 0;
  private jumpRec: JumpFrame[] = []; private jumpV = 0; private bestJump: JumpFrame[] | null = null; private bestJumpV = 0;
  private podium: THREE.Group | null = null; private podiumAt = new THREE.Vector3(); private podiumYaw = 0; private fireAt = 0;
  private static speedEl: HTMLElement | null = null;
  private balloons: THREE.Object3D[] = [];
  /** the watchers by the jump: snowmen waving on the Snow track, camels turning their heads on the Desert track (made once) */
  private fans: { obj: THREE.Object3D; arms?: THREE.Object3D[]; head?: THREE.Object3D; ph: number }[] = [];
  private fansSaid = false;
  /** a mystery box: a glowing cube with a “?” on each side, turning and bobbing */
  private static boxMat: THREE.MeshLambertMaterial | null = null;
  private boxMesh() {
    if (!Race.boxMat) {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const x = c.getContext('2d')!;
      const gr = x.createLinearGradient(0, 0, 64, 64); gr.addColorStop(0, '#ff5f6d'); gr.addColorStop(0.35, '#ffc371'); gr.addColorStop(0.7, '#5ee7df'); gr.addColorStop(1, '#b490ca');
      x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
      x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 6; x.strokeRect(3, 3, 58, 58);
      x.fillStyle = '#fff'; x.font = '900 46px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 4; x.fillText('?', 32, 35);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      Race.boxMat = new THREE.MeshLambertMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.45, transparent: true, opacity: 0.92 });
    }
    return new THREE.Mesh(kgeo('mbox', () => new THREE.BoxGeometry(1.1, 1.1, 1.1)), Race.boxMat);
  }
  /** the snowmen wave their stick arms (wildly when you're close); the camels turn their heads to watch you go by */
  private cheerFans() {
    const me = this.karts[0];
    if (!me) return;
    for (const f of this.fans) {
      const dx = me.x - f.obj.position.x, dz = me.z - f.obj.position.z, near = Math.hypot(dx, dz) < 16;
      if (f.arms) {
        const w = Math.sin(this.t * (near ? 9 : 2.5) + f.ph);
        f.arms[0].rotation.z = -(near ? 2.3 : 0.6) + w * (near ? 0.5 : 0.15);
        f.arms[1].rotation.z = (near ? 2.3 : 0.6) + w * (near ? 0.5 : 0.15);
        f.obj.position.y = this.y + (near ? Math.max(0, w) * 0.15 : 0);
      }
      if (f.head) {
        // (the head's turn is relative to the body, which faces the track)
        let a = Math.atan2(dx, dz) - f.obj.rotation.y;
        a = Math.atan2(Math.sin(a), Math.cos(a));
        f.head.rotation.y += (Math.max(-1.1, Math.min(1.1, near ? a : Math.sin(this.t * 0.4 + f.ph) * 0.4)) - f.head.rotation.y) * 0.08;
      }
    }
  }
  private layTrack() {
    const g = this.g, tk = this.tk;
    // a row of three mystery boxes across the track at each box spot
    for (const s of tk.boxRows) for (const lane of [-2.8, 0, 2.8]) {
      const mesh = this.boxMesh(), p = tk.pointAt(s, lane);
      mesh.position.set(this.cx + p.x, this.y + 1.1, this.cz + p.z);
      g.scene.add(mesh); this.boxes.push({ s, lane, mesh, back: 0 });
    }
    // the jump ramp: a yellow and black wedge across the track (you drive up it and fly)
    if (this.ramps.length) { for (const r of this.ramps) { g.scene.add(r); this.extras.push(r); } }
    else for (const r of tk.ramps) {
      const p = tk.pointAt(r.s + r.len / 2, 0), ramp = new THREE.Group(); this.ramps.push(ramp); // (made once for this track)
      const c = document.createElement('canvas'); c.width = 64; c.height = 16;
      const x = c.getContext('2d')!; for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? STRIPE[this.kind][0] : STRIPE[this.kind][1]; x.fillRect(i * 8, 0, 8, 16); }
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const wedge = new THREE.Mesh(new THREE.BoxGeometry(tk.W - 0.4, 0.14, r.len + 1.2), new THREE.MeshLambertMaterial({ map: tex }));
      wedge.rotation.x = -0.22; wedge.position.set(0, 0.32, 0); ramp.add(wedge);
      ramp.position.set(this.cx + p.x, this.y, this.cz + p.z); ramp.rotation.y = p.yaw;
      g.scene.add(ramp); this.extras.push(ramp);
    }
    // balloons tied to the start gantry, bobbing in the wind
    const BAL = this.kind === 'snow' ? [0x8fd3ff, 0xffffff, 0xb388ff, 0x5ab8ff] : this.kind === 'desert' ? [0xffb347, 0xff6f61, 0xffd23f, 0x7fd1b9] : [0xff5f6d, 0xffd23f, 0x5ee7df, 0xb490ca, 0x7fdc6a];
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
      const p = tk.pointAt(-0.6 + (i % 2) * 1.2, side * (tk.W / 2 + 1.5 + (i % 3) * 0.6)), b = balloonModel(BAL[(i + (side > 0 ? 2 : 0)) % BAL.length]);
      const h = (this.kind === 'main' ? 8.6 : 7.4) + (i % 3) * 0.7;
      b.position.set(this.cx + p.x, this.y + h, this.cz + p.z); b.userData.y = this.y + h; b.userData.ph = i + side * 3;
      g.scene.add(b); this.extras.push(b); this.balloons.push(b);
    }
    // the watchers by the jump: a crowd of snowmen on the inside, camels on the dune on the outside
    if (!this.fans.length && tk.ramps.length && this.kind !== 'main') {
      const top = tk.ramps[0].s + tk.ramps[0].len;
      if (this.kind === 'snow') for (let i = 0; i < 7; i++) {
        const f = snowmanModel(i), p = tk.pointAt(top + 3 + i * 1.9, -(tk.W / 2 + 3.2 + (i % 2) * 1.6));
        f.obj.position.set(this.cx + p.x, this.y, this.cz + p.z); f.obj.rotation.y = p.yaw - Math.PI / 2; // (facing the track)
        this.fans.push({ ...f, ph: i * 0.9 });
      }
      else for (let i = 0; i < 3; i++) {
        const r = buildAnimal('camel'), p = tk.pointAt(top + 2.5 + i * 4, tk.W / 2 + 4 + (i % 2) * 1.5);
        r.root.position.set(this.cx + p.x, this.y, this.cz + p.z); r.root.rotation.y = p.yaw + Math.PI / 2;
        this.fans.push({ obj: r.root, head: r.head, ph: i * 1.7 });
      }
    }
    for (const f of this.fans) { g.scene.add(f.obj); this.extras.push(f.obj); }
    // the desert's tumbleweeds rolling across the long straights
    if (this.kind === 'desert') {
      const mat = weedMat ??= new THREE.MeshLambertMaterial({ color: 0xb08a52, flatShading: true }), wire = weedWire ??= new THREE.MeshBasicMaterial({ color: 0x7a5a30, wireframe: true });
      for (const [k, s] of tk.weeds.entries()) {
        const ph = k * 2;
        const m = new THREE.Group(); m.add(new THREE.Mesh(kgeo('weed', () => new THREE.IcosahedronGeometry(0.55, 0)), mat), new THREE.Mesh(kgeo('weedW', () => new THREE.IcosahedronGeometry(0.66, 1)), wire));
        g.scene.add(m); this.weeds.push({ s, lane: -tk.W / 2 - 1.5 + ph, dir: 1, mesh: m, ph });
      }
    }
  }
  private clearTrack() {
    const sc = this.g.scene;
    for (const b of this.boxes) sc.remove(b.mesh); for (const b of this.peels) sc.remove(b.mesh); for (const w of this.weeds) sc.remove(w.mesh); for (const e of this.extras) sc.remove(e);
    this.boxes = []; this.peels = []; this.weeds = []; this.extras = []; this.balloons = [];
    if (this.bubble) this.bubble.parent?.remove(this.bubble); // (kept for next time)
    this.item = null; this.rolled = null; this.rolling = 0; this.g.ui.raceItem(null);
  }
  /** use the power-up you're holding (the 🚀 button, Space or F) */
  useItem() {
    const g = this.g, it = this.item, me = this.karts[0];
    if (this.skip()) return;
    if (!this.active || this.phase !== 'go' || !it || !me) return;
    this.item = null; g.ui.raceItem(null);
    const name = POWER_NAME[it];
    this.tell(`${POWER_ICON[it]} ${tr(name[0], name[1])}!`, 1);
    if (it === 'rocket') { this.rocketT = 2.2; me.v = Math.max(me.v, 15); SFX.boom(); }
    else if (it === 'star') { this.starT = 5.5; SFX.fanfare(); }
    else if (it === 'shield') {
      this.shieldT = 9; SFX.twinkle();
      if (!this.bubble) { this.bubble = new THREE.Mesh(new THREE.SphereGeometry(1.45, 20, 14), new THREE.MeshLambertMaterial({ color: 0x9fe3ff, emissive: 0x2f8fd0, emissiveIntensity: 0.35, transparent: true, opacity: 0.32, depthWrite: false })); this.bubble.position.y = 0.6; }
      me.obj.add(this.bubble);
    }
    else if (it === 'magnet') { this.magnetT = 8; SFX.chime(); }
    else if (it === 'banana') {
      // drop it just behind you: a racer who drives over it spins round (a harmless cartoon spin)
      const x = me.x - Math.sin(me.yaw) * 2.4, z = me.z - Math.cos(me.yaw) * 2.4, mesh = bananaModel();
      mesh.position.set(x, this.y + 0.05, z); g.scene.add(mesh); this.peels.push({ x, z, mesh }); SFX.pop(3);
    }
  }
  /** a racer drove into a banana (or got bumped by your star): a quick spin */
  private spin(k: Kart, why: 'banana' | 'star') {
    if ((k.spin ?? 0) > 0) return;
    k.spin = 1.2; SFX.pop(1);
    this.g.fx.sparkle(k.x, this.y + 0.8, k.z, 10, why === 'banana' ? 0xffe14d : 0xfff3a0, 1.8);
    if (this.t - this.calloutAt > 3) { this.calloutAt = this.t; this.tell(why === 'banana' ? `🍌 ${tr('Wuuush!', 'Whoops!')} ${k.name}` : `⭐ ${tr('Duk!', 'Bonk!')}`, 0); }
  }

  start(grand = false) {
    const g = this.g;
    if (this.active) return;
    if (this.kind !== 'main' && !g.can(this.id)) return; // the Snow and Desert tracks: Full BabyMo Craft
    if (!g.leaveGames()) return; // (another game first stops; on a boat at sea, get to land first)
    this.grand = this.kind === 'main' && (grand || crowdTime(g.hour));
    this.active = true; this.phase = 'intro'; this.introT = 0; this.t = 0; this.count = 3; this.armed = false;
    this.steer = this.drift = this.driftSide = this.driftLvl = 0; this.cam.init = false; this.cam.shake = 0;
    this.finT = 0; this.finalOrder = null; this.finalTime = 0; this.jumpRec = []; this.bestJump = null; this.bestJumpV = 0; this.clearPodium(); this.fansSaid = false;
    this.clearParked();
    // the grid, just behind the start line: you and Baby Mo in front, the racers behind
    const grid = Race.GRID;
    this.got = 0; this.sum = null; this.boostT = 0; this.layCoins(1);
    prefetchSums(getLang()); // (the sums' pieces are ready before the first coin)
    this.rocketT = this.starT = this.shieldT = this.magnetT = this.hopT = this.hop = 0; this.bannerT = 0; this.lastPlace = 0; this.calloutAt = -9;
    this.layTrack();
    this.set = letterSet(g.stats.raceAbc ?? 0, g.full ? LETTERS.length : FREE_LETTERS);
    this.read = 0; this.readEach = [0, 0, 0, 0];
    // (the Arabic font may still be loading the very first time: draw the tiles again once it's there)
    const FONT = '700 84px "Scheherazade New"';
    if (document.fonts && !document.fonts.check(FONT)) void document.fonts.load(FONT).then(() => { Race.letterMats.clear(); if (this.active) this.layLetters(); });
    this.layLetters();
    this.karts = grid.map(([s, lane], i) => {
      const d = i >= 2 ? DRIVERS[i - 2] : null;
      const color = KART_COLORS[i];
      const obj = kartModel(color);
      g.scene.add(obj);
      const k: Kart = { obj, name: d?.name ?? (i === 0 ? tr('Kamu', 'You') : 'Baby Mo'), color, s, lane, top: [13.0, 13.1, 13.6, 13.0, 13.3, 12.8][i] ?? 13, x: 0, z: 0, yaw: 0, v: 0 };
      if (d?.look) { k.rig = buildBlocky(d.look); obj.add(k.rig.root); k.rig.root.position.set(0, 0.05, -0.1); applyPrayerPose(k.rig, 'julus'); }
      const p = this.tk.pointAt(s, lane); k.x = this.cx + p.x; k.z = this.cz + p.z; k.yaw = p.yaw;
      return k;
    });
    this.dir = this.karts[0].yaw;
    this.prevS = this.tk.progressOf(this.karts[0].x - this.cx, this.karts[0].z - this.cz); this.total = this.prevS - this.tk.LAP; // just behind the line
    g.ents.mo.seat = { pos: new THREE.Vector3(), yaw: 0 };
    this.place();
    SFX.click();
    this.toldPrio = 0; this.toldAt = -9; this.letterAt = -9;
    const abc = this.set.map(i => LETTERS[i].name).join(', ');
    // one short line at a time: during the countdown how to race (the very first time) or the laps,
    // then once you're driving (and the start is behind you) today's letters
    const where = this.kind === 'snow' ? tr(' Es itu licin! ❄️', ' The ice is slippery! ❄️') : this.kind === 'desert' ? tr(' Awas pasir! 🌵', ' Watch out for the sand! 🌵') : '';
    g.ui.say(!g.stats.races ? tr('Gokartmu jalan sendiri — kamu tinggal belok! Bismillah!', 'Your kart drives itself — just steer! Bismillah!')
      : this.grand ? tr('Balapan besar — hadiahnya dua kali lipat! Bismillah!', 'The big race — double prizes! Bismillah!')
        : tr(`${this.laps} putaran. Bismillah!`, `${this.laps} laps. Bismillah!`) + where, 'idea', 3800);
    setTimeout(() => { if (this.active && this.phase !== 'done') g.ui.say(tr(`Huruf hari ini: ${abc}. Tabrak hurufnya untuk melesat! 🟩`, `Today’s letters: ${abc}. Drive through them to zoom! 🟩`), 'alright', 4500); }, 6500);
    g.stats.races = (g.stats.races || 0) + 1;
    g.ui.raceCount(`${this.kind === 'snow' ? '❄️' : this.kind === 'desert' ? '🌵' : '🏁'} ${this.name}`);
    RaceAudio.start();
  }
  /**
   * The flyover: a few shots round the start (the only part of a big track a phone has loaded yet): the grid
   * from the front under the gantry and its balloons, then gliding along beside the karts. `ds`: how far the
   * camera glides along the track during the shot.
   */
  private shots(): { s: number; lane: number; h: number; ds: number; look: number; lookLane: number }[] {
    const W2 = this.tk.W / 2;
    return [
      { s: 16, lane: -1.5, h: 2.6, ds: -5, look: -6, lookLane: 0 },
      { s: -16, lane: W2 + 3, h: 2.2, ds: 10, look: -5, lookLane: -1 },
      { s: -2, lane: -(W2 + 3), h: 6.5, ds: 6, look: 6, lookLane: 1 },
    ];
  }
  private get introLen() { return this.shots().length * SHOT + SETTLE; }
  /** a tap (or Space) during the flyover or the finish skips ahead; true if it did */
  skip(): boolean {
    if (!this.active) return false;
    if (this.phase === 'intro') { this.introT = this.introLen; return true; }
    if (this.phase === 'finish' || this.phase === 'replay') { this.toPodium(); return true; }
    if (this.phase === 'podium') { this.finT = PODIUM; return true; }
    return false;
  }

  private stuckAt = 0; private stuckTotal = 0;
  /** back onto the racing line a little ahead, facing the right way */
  private unstick(s: number) {
    const me = this.karts[0], p = this.tk.pointAt(s + 1.5);
    this.g.fx.sparkle(me.x, this.y + 0.6, me.z, 10, 0xffd874, 1.5);
    me.x = this.cx + p.x; me.z = this.cz + p.z; me.yaw = this.dir = p.yaw; me.v = 3;
    this.stuckAt = this.t; this.stuckTotal = this.total;
    SFX.pop(5); this.tell(tr('Ayo, kembali ke lintasan! 🏁', 'Back on the track! 🏁'), 1);
  }
  /** leave the race (✋ or the button) */
  quit() { if (this.active) this.finish(true); }

  /** moves everything; true while it replaces normal walking */
  step(dt: number): boolean {
    if (!this.active) return false;
    const g = this.g, tk = this.tk;
    this.t += dt;
    for (const b of this.balloons) { const ph = b.userData.ph as number; b.position.y = (b.userData.y as number) + Math.sin(this.t * 1.3 + ph) * 0.25; b.rotation.z = Math.sin(this.t * 0.9 + ph) * 0.12; }
    if (this.fans.length) this.cheerFans();
    for (const b of this.boxes) { b.mesh.rotation.y += dt * 1.6; b.mesh.rotation.x = Math.sin(this.t * 1.3 + b.lane) * 0.25; b.mesh.position.y = this.y + 1.1 + Math.sin(this.t * 2.4 + b.s) * 0.15; }
    if (this.phase === 'intro') {
      this.introT += dt;
      if (this.introT > 1.8 && this.introT - dt <= 1.8) g.ui.raceCount(null); // (the track's name, then the view)
      if (this.introT >= this.introLen) { this.phase = 'count'; this.t = 0; this.count = 3; g.ui.raceCount(null); }
      this.place(); return true;
    }
    if (this.phase === 'replay') { this.replayStep(dt); return true; }
    if (this.phase === 'podium') {
      this.finT += dt;
      if (this.finT > 2.5 && this.finT - dt <= 2.5) g.ui.raceCount(null); // (then the podium can be seen)
      if (this.t - this.fireAt > 0.9) { this.fireAt = this.t; g.fx.fireworks(this.podiumAt.x, this.podiumAt.y + 3, this.podiumAt.z); }
      this.place();
      if (this.finT >= PODIUM) this.finish(false);
      return true;
    }
    if (this.phase === 'finish') {
      // slow motion over the line: everyone rolls on at a third of the speed
      this.finT += dt; dt *= 0.32;
      if (this.finT >= SLOWMO) { if (this.bestJump && this.bestJump.length > 5) { this.phase = 'replay'; this.finT = 0; g.ui.raceCount(tr('⭐ Lompatan terbaikmu!', '⭐ Your best jump!')); } else this.toPodium(); return true; }
    }
    if (this.phase === 'count') {
      const c = 3 - Math.floor(this.t);
      if (c !== this.count) { this.count = c; if (c > 0) SFX.pop(2); else { SFX.chime(); this.phase = 'go'; this.t = 0; this.stuckAt = 0; this.stuckTotal = this.total; this.bannerT = 0.8; g.goodWord('start', true); } }
      g.ui.raceCount(c > 0 ? String(c) : 'GO!');
      this.place(); return true;
    }
    if (this.bannerT > 0 && (this.bannerT -= dt) <= 0) g.ui.raceCount(null);
    if (this.phase === 'done') { this.place(); return true; }
    const racing = this.phase === 'go';
    // timers
    this.rocketT = Math.max(0, this.rocketT - dt); this.starT = Math.max(0, this.starT - dt); this.magnetT = Math.max(0, this.magnetT - dt);
    if (this.shieldT > 0 && (this.shieldT -= dt) <= 0 && this.bubble) { this.bubble.parent?.remove(this.bubble); SFX.pop(0); }
    if (this.rolling > 0 && (this.rolling -= dt) <= 0 && this.rolled) {
      this.item = this.rolled; this.rolled = null; SFX.chime(); g.ui.raceItem(POWER_ICON[this.item]);
      if (!g.stats.raceBoxes) { g.stats.raceBoxes = 1; this.tell(tr('Ketuk untuk memakai! 👉', 'Tap it to use it! 👉'), 2); }
    }
    const safe = this.starT > 0 || this.shieldT > 0;
    // you: drive on by yourself, steer with the joystick, pull back to brake
    const me = this.karts[0], ax = g.input.axis();
    const lx = me.x - this.cx, lz = me.z - this.cz, kind = tk.cellKind(lx, lz), sNow = tk.progressOf(lx, lz), laneNow = tk.laneOf(lx, lz);
    // the yellow arrows: a burst of speed
    if (tk.onBoost(sNow, laneNow) && this.boostT < 0.9) { if (this.boostT <= 0) { SFX.pop(6); g.fx.sparkle(me.x, this.y + 0.6, me.z, 8, 0xffd84a, 1.5); } this.boostT = 1.3; }
    this.boostT = Math.max(0, this.boostT - dt);
    // the jump ramp: up you go!
    if (this.hopT <= 0 && tk.onRamp(sNow, laneNow) && me.v > 5) { this.hopT = 0.95; SFX.jump(); g.fx.sparkle(me.x, this.y + 0.4, me.z, 10, 0xffd23f, 2); this.jumpRec = []; this.jumpV = me.v; this.jumpT0 = this.t; }
    if (this.hopT > 0) {
      this.hopT = Math.max(0, this.hopT - dt); this.hop = Math.sin(Math.PI * (1 - this.hopT / 0.95)) * 1.7;
      this.jumpRec.push({ t: this.t - this.jumpT0, x: me.x, z: me.z, yaw: me.yaw, hop: this.hop, hopT: this.hopT });
      if (this.hopT === 0) {
        this.hop = 0; SFX.pop(2); this.cam.shake = 0.35; g.fx.sparkle(me.x, this.y + 0.2, me.z, 8, 0xe8e2d0, 1.6);
        if (racing && this.jumpV >= this.bestJumpV) { this.bestJumpV = this.jumpV; this.bestJump = this.jumpRec; }
        if (racing && this.fans.length && !this.fansSaid) {
          this.fansSaid = true;
          g.ui.say(this.kind === 'snow' ? tr('Para manusia salju bersorak untukmu! ⛄', 'The snowmen are cheering for you! ⛄') : tr('Untanya menonton kamu terbang! 🐪', 'The camels watched you fly! 🐪'), 'idea', 3500);
        }
      }
    }
    // the track's own surprises: ice on the Snow track, soft sand on the Desert track (not while flying or with ⭐ / 🫧)
    const patch = this.hop > 0.2 ? null : tk.patchAt(sNow, laneNow);
    const onIce = !!patch && this.kind === 'snow' && !safe, onSand = !!patch && this.kind === 'desert' && !safe;
    if ((onIce || onSand) && this.t - this.surfaceAt > 0.25) { this.surfaceAt = this.t; g.fx.sparkle(me.x, this.y + 0.3, me.z, 4, onIce ? 0xdff6ff : 0xe6d3a2, 1); }
    const speedy = (this.boostT > 0 || this.rocketT > 0 ? 1.5 : 1) * (this.starT > 0 ? 1.3 : 1) * (onSand ? 0.6 : 1);
    const top = (kind === 'track' || kind === 'kerb' ? MAX : OFF) * speedy;
    const want = ax.fz > 0.4 ? 0 : top;
    me.v += (want - me.v) * Math.min(1, dt * (want < me.v ? 3 : this.rocketT > 0 ? 4 : 1.4));
    // the joystick eased, so a turn builds up smoothly and a wobble doesn't jerk the kart (it still turns as sharply)
    this.steer += ((racing ? ax.fx : 0) - this.steer) * Math.min(1, dt * 4.5);
    me.yaw -= this.steer * 1.6 * dt * Math.min(1, me.v / 5 + 0.3);
    // the helper: turn gently towards the track's direction just ahead (it can't grip on ice)
    const ahead = tk.pointAt(sNow + 4);
    let dy = Math.atan2(this.cx + ahead.x - me.x, this.cz + ahead.z - me.z) - me.yaw;
    while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    // it still helps while you steer, and pulls harder when you're off the track or facing the wrong way,
    // so a child's big wobbles don't send the kart into the grass
    const offTrack = kind !== 'track' && kind !== 'kerb';
    const help = offTrack || Math.abs(dy) > 0.9 ? 3 : Math.abs(ax.fx) > 0.2 ? 1.2 : 2.2;
    me.yaw += dy * Math.min(1, dt * help * (onIce ? 0.35 : 1));
    if (racing) this.driftStep(dt, me, !offTrack && !onIce && !onSand && this.hop === 0);
    // where the kart actually goes: right where it points, except on ice, where it slides on a while
    let dd = me.yaw - this.dir; while (dd > Math.PI) dd -= Math.PI * 2; while (dd < -Math.PI) dd += Math.PI * 2;
    this.dir += dd * Math.min(1, dt * (onIce ? 1.4 : 14));
    const nx = me.x + Math.sin(this.dir) * me.v * dt, nz = me.z + Math.cos(this.dir) * me.v * dt;
    const nk = tk.cellKind(nx - this.cx, nz - this.cz);
    if (this.hop < 0.6 && (nk === 'wall' || g.world.solidAt(Math.floor(nx), Math.floor(this.y + 0.2), Math.floor(nz)))) {
      if (safe) { me.v *= 0.8; me.yaw += dy * 0.5; this.dir = me.yaw; SFX.pop(4); }
      else { if (me.v > 6) g.goodWord('bumped'); me.v *= 0.3; me.yaw += dy * 0.5; this.dir = me.yaw; SFX.pop(1); }
      this.cam.shake = Math.max(this.cam.shake, 0.3);
    }
    else { me.x = nx; me.z = nz; }
    // laps: follow your progress round the line
    const s = tk.progressOf(me.x - this.cx, me.z - this.cz);
    let d = s - this.prevS; if (d < -tk.LAP / 2) d += tk.LAP; if (d > tk.LAP / 2) d -= tk.LAP;
    const lapBefore = this.lap;
    this.total += d; this.prevS = s;
    // stuck against a step in the grass? Baby Mo puts you back on the track
    if (this.total > this.stuckTotal + 1.5 || ax.fz > 0.4) { this.stuckTotal = this.total; this.stuckAt = this.t; } // braking on purpose isn't stuck
    else if (this.t - this.stuckAt > 2.2 && racing) this.unstick(s);
    if (this.lap > lapBefore && this.total >= 0) {
      this.bannerT = 1.6; SFX.quest();
      g.ui.raceCount(this.lap === this.laps ? tr('PUTARAN TERAKHIR!', 'FINAL LAP!') : `${tr('PUTARAN', 'LAP')} ${this.lap}`);
      if (this.lap === this.laps) { RaceAudio.hurry(true); RaceAudio.cheer(); this.bannerT = 2.2; g.ui.say(tr('Putaran terakhir! Ayo, ayo, ayo! 🏁', 'Final lap! Go, go, go! 🏁'), 'idea', 2600); }
    }
    /** how far you drove this frame: added to every pick-up's reach, so nothing is skipped on a slow phone */
    const reach = Math.abs(me.v) * dt;
    // the coins: pick them up (the 🧲 pulls them in), and add them up group by group
    if (this.lap !== this.coinLap && this.total >= 0) { this.flushSum(); this.layCoins(this.lap); this.layLetters(this.lap); }
    for (const c of this.coins) {
      if (c.taken) continue;
      c.mesh.rotation.y += dt * 3;
      const cd = Math.hypot(c.mesh.position.x - me.x, c.mesh.position.z - me.z);
      if (this.magnetT > 0 && cd < 8) { const k = Math.min(1, dt * 6); c.mesh.position.x += (me.x - c.mesh.position.x) * k; c.mesh.position.z += (me.z - c.mesh.position.z) * k; }
      if (cd < 1.6 + reach) {
        c.taken = true; c.mesh.visible = false; this.got++;
        SFX.pop(Math.min(8, this.got % 9)); g.fx.sparkle(c.mesh.position.x, c.mesh.position.y, c.mesh.position.z, 6, 0xffc83d, 1.2);
        if (this.sum && this.sum.group !== c.group) this.flushSum();
        if (this.sum) this.sum.add++; else this.sum = { group: c.group, before: this.got - 1, add: 1, at: 0 };
        this.sum.at = this.t;
      }
    }
    if (this.sum && this.t - this.sum.at > 0.9) this.flushSum();
    // the hijaiyah letters: turning to face you; drive through one to hear it and zoom
    for (const l of this.letters) {
      if (l.taken) { if (l.fly >= 0) this.flyLetter(l, dt); continue; }
      // bobbing on its balloon, swaying a little in the wind
      l.mesh.position.y = this.y + 1.3 + Math.sin(this.t * 2.4 + l.ph) * 0.15;
      l.mesh.rotation.z = Math.sin(this.t * 1.7 + l.ph) * 0.06;
      if (Math.hypot(l.mesh.position.x - me.x, l.mesh.position.z - me.z) < 1.8 + reach && this.hop < 1.4) { l.taken = true; this.readLetter(l.slot, l.mesh.position); }
    }
    if (this.letterZoom > 0) { this.letterZoom -= dt; if (Math.random() < 0.6) g.fx.sparkle(me.x - Math.sin(me.yaw) * 1.1, this.y + 0.5 + this.hop, me.z - Math.cos(me.yaw) * 1.1, 2, 0x3ccf7e, 1.2); }
    // the mystery boxes: drive through one for a surprise (one power-up at a time); they come back after a while
    const order0 = this.order(), myPlace = order0.indexOf(0) + 1;
    for (const b of this.boxes) {
      if (b.back > 0) { if ((b.back -= dt) <= 0) { b.mesh.visible = true; b.mesh.scale.setScalar(0.2); } continue; }
      if (b.mesh.scale.x < 1) b.mesh.scale.setScalar(Math.min(1, b.mesh.scale.x + dt * 3));
      if (Math.hypot(b.mesh.position.x - me.x, b.mesh.position.z - me.z) < 1.5 + reach && this.hop < 1) {
        b.mesh.visible = false; b.back = 3.5;
        g.fx.sparkle(b.mesh.position.x, b.mesh.position.y, b.mesh.position.z, 14, [0xff5f6d, 0xffc371, 0x5ee7df, 0xb490ca][Math.floor(Math.random() * 4)], 2.2);
        if (!this.item && this.rolling <= 0) { this.rolled = rollPower(myPlace, this.karts.length, Math.random()); this.rolling = 0.9; SFX.pop(5); g.ui.raceItem('roll'); }
        else SFX.pop(3);
      }
    }
    // power-up effects you can see: rocket flames, star sparkles, the bubble's shimmer
    if (this.rocketT > 0) g.fx.sparkle(me.x - Math.sin(me.yaw) * 1.1, this.y + 0.4 + this.hop, me.z - Math.cos(me.yaw) * 1.1, 3, Math.random() < 0.5 ? 0xff7a1a : 0xffd23f, 1.2);
    if (this.starT > 0 && Math.random() < 0.5) g.fx.sparkle(me.x, this.y + 1 + this.hop, me.z, 2, [0xff5f6d, 0xffd23f, 0x5ee7df, 0xb490ca][Math.floor(this.t * 8) % 4], 1.6);
    if (this.bubble) { const sc = 1 + Math.sin(this.t * 6) * 0.04; this.bubble.scale.setScalar(this.shieldT < 2 && Math.floor(this.t * 6) % 2 ? 0.001 : sc); }
    // the desert's tumbleweeds roll back and forth across the track
    for (const w of this.weeds) {
      w.lane += w.dir * dt * 2.6;
      if (Math.abs(w.lane) > tk.W / 2 + 1.5) { w.dir *= -1; w.lane = Math.sign(w.lane) * (tk.W / 2 + 1.5); }
      const p = tk.pointAt(w.s, w.lane); w.mesh.position.set(this.cx + p.x, this.y + 0.6 + Math.abs(Math.sin(this.t * 4 + w.ph)) * 0.4, this.cz + p.z);
      w.mesh.rotation.x += dt * 5 * w.dir; w.mesh.rotation.z += dt * 2;
      if (this.hop < 0.8 && Math.hypot(w.mesh.position.x - me.x, w.mesh.position.z - me.z) < 1.3) {
        g.fx.sparkle(w.mesh.position.x, w.mesh.position.y, w.mesh.position.z, 10, 0xc9a46a, 2);
        w.lane = -Math.sign(w.lane || 1) * (tk.W / 2 + 1.5); // (it bounces off to the side)
        if (!safe) { me.v *= 0.55; SFX.pop(1); if (this.t - this.calloutAt > 3) { this.calloutAt = this.t; this.tell(tr('🌾 Ups, bola rumput!', '🌾 Oops, a tumbleweed!'), 0); } } else SFX.pop(4);
      }
    }
    // the others race you as a pack: each heads for a spot near you (a little ahead or a little behind) and picks a
    // new one every few seconds, so places swap all race long and racers really pass you, not just you them.
    // They move over to get past a kart (or you) in front, and drift across the track instead of sitting on rails.
    // On the last lap a racer ahead of you gets no catch-up speed, so driving well (drifts, boosts) wins the race.
    const lastLap = this.total > (this.laps - 1) * tk.LAP, edge = tk.W / 2 - 1.2;
    for (const k of this.karts.slice(1)) {
      if (k.done !== undefined) { k.s += 4 * dt; continue; }
      const gap = k.s - this.total;
      if (k.aim === undefined || this.t > (k.aimT ?? 0)) {
        k.aim = lastLap ? -8 + Math.random() * 14 : -12 + Math.random() * 22; // (a little more often just behind you)
        k.aimT = this.t + 5 + Math.random() * 6;
        if (Math.random() < 0.5) k.laneTo = (Math.random() * 2 - 1) * edge; // (a new line across the track now and then)
      }
      // (behind its spot it pushes harder than it eases off ahead of it, so the pack keeps up with a fast driver)
      const chase = Math.max(-3, Math.min(5, (k.aim - gap) * 0.22));
      let pace = k.top + (lastLap && gap > 0 ? Math.min(0, chase) : chase) + Math.sin(this.t * 0.7 + k.top) * 0.3;
      const sk = ((k.s % tk.LAP) + tk.LAP) % tk.LAP;
      if (this.kind === 'desert' && tk.patchAt(sk, k.lane)) pace *= 0.85;
      // they find boxes too: sometimes a little turbo
      for (const b of this.boxes) if (b.back <= 0 && Math.abs(sk - b.s) < 0.6 && Math.abs(k.lane - b.lane) < 1.6 && Math.random() < 0.5) { k.boost = 1.6; g.fx.sparkle(k.x, this.y + 1, k.z, 6, 0xffc371, 1.5); }
      if ((k.boost ?? 0) > 0) { k.boost! -= dt; pace += 3.5; }
      if ((k.spin ?? 0) > 0) { k.spin! -= dt; pace = 3; }
      // overtaking: close behind a kart (or you) in its lane and faster: move over to the freer side and pass
      const front = [...this.karts.slice(1).filter(o => o !== k && o.done === undefined).map(o => ({ s: o.s, lane: o.lane })), { s: this.total, lane: laneNow }]
        .find(o => o.s - k.s > 0 && o.s - k.s < 6 && Math.abs(o.lane - k.lane) < 1.9);
      if (front && pace > 9) { const side = front.lane > 0 ? -1 : front.lane < 0 ? 1 : (Math.random() < 0.5 ? -1 : 1); k.laneTo = Math.max(-edge, Math.min(edge, front.lane + side * 2.6)); }
      k.laneTo = Math.max(-edge, Math.min(edge, k.laneTo ?? k.lane));
      k.lane += (k.laneTo - k.lane) * Math.min(1, dt * 1.6);
      k.v += (pace - k.v) * Math.min(1, dt * 1.2);
      k.s += k.v * dt;
      if (k.s >= this.laps * tk.LAP) k.done = this.t;
    }
    for (const k of this.karts.slice(1)) { const p = tk.pointAt(k.s, k.lane); k.x = this.cx + p.x; k.z = this.cz + p.z; k.yaw = p.yaw; }
    // bananas you dropped, and bumping racers with ⭐
    // (the reach grows with the distance driven this frame, so a fast kart on a slow phone can't hop over one)
    for (const b of this.peels) for (const k of this.karts.slice(1)) if (b.mesh.visible && Math.hypot(b.x - k.x, b.z - k.z) < 1.3 + k.v * dt) { b.mesh.visible = false; this.spin(k, 'banana'); }
    this.peels = this.peels.filter(b => b.mesh.visible || (this.g.scene.remove(b.mesh), false));
    if (this.starT > 0) for (const k of this.karts.slice(1)) if (Math.hypot(k.x - me.x, k.z - me.z) < 1.8) this.spin(k, 'star');
    this.place();
    const order = this.order(), place = order.indexOf(0) + 1;
    // moving up a place: a cheer (not while a sum is being shown)
    if (place !== this.lastPlace) { if (this.lastPlace && place < this.lastPlace && !this.sum && this.t - this.calloutAt > 4 && this.t > 3) { this.calloutAt = this.t; SFX.pop(6); this.tell(`⬆️ ${nthPlace(place)}!`, 0); } this.lastPlace = place; this.placeAt = this.t; }
    g.ui.raceHud({ lap: this.lap, laps: this.laps, place, of: this.karts.length, coins: this.got });
    // the feel of speed: the engine, the speed lines, the dust from the wheels
    this.speedStep(me, onIce || this.kind === 'snow' ? 0xf2f9ff : onSand || this.kind === 'desert' ? 0xe3c98f : offTrack ? 0x9cc46a : 0xd8d2c2);
    if (racing && this.total >= this.laps * tk.LAP) this.crossLine();
    return true;
  }

  // ---------- the feel of the race: drifting, speed, the finish, the podium and the chase camera ----------
  /**
   * Drifting: hold a turn round a bend at speed and sparks fly from the back wheels, blue, then orange,
   * then pink; let go (or straighten up) for a burst of speed. Nothing goes wrong if you never do it.
   */
  private driftStep(dt: number, me: Kart, grip: boolean) {
    const g = this.g, side = Math.sign(this.steer);
    const holding = grip && me.v > 8 && Math.abs(this.steer) > 0.55 && (!this.driftSide || side === this.driftSide);
    if (holding) {
      if (!this.driftSide) this.driftSide = side;
      this.drift += dt;
      me.yaw -= this.steer * 0.45 * dt; // (a drift turns a little tighter)
      const lvl = this.drift > 2.4 ? 3 : this.drift > 1.4 ? 2 : this.drift > 0.6 ? 1 : 0;
      if (lvl > this.driftLvl) {
        this.driftLvl = lvl; SFX.pop(3 + lvl * 2);
        if (lvl === 1 && !g.stats.raceDrift) { g.stats.raceDrift = 1; this.tell(tr('✨ Drift! Tahan beloknya… lalu lepas!', '✨ A drift! Hold the turn… then let go!'), 2); }
      }
      if (lvl && Math.random() < 0.8) {
        const c = [0x56b6ff, 0xffa23a, 0xff6fd8][lvl - 1], bx = me.x - Math.sin(me.yaw) * 0.9, bz = me.z - Math.cos(me.yaw) * 0.9, rx = Math.cos(me.yaw) * 0.55, rz = -Math.sin(me.yaw) * 0.55;
        g.fx.sparkle(bx + rx, this.y + 0.15, bz + rz, 1, c, 1.3); g.fx.sparkle(bx - rx, this.y + 0.15, bz - rz, 1, c, 1.3);
      }
    } else if (this.driftSide) {
      if (this.driftLvl) {
        this.boostT = Math.max(this.boostT, [0, 0.7, 1.1, 1.6][this.driftLvl]); SFX.pop(7);
        g.fx.sparkle(me.x - Math.sin(me.yaw), this.y + 0.4, me.z - Math.cos(me.yaw), 10, [0x56b6ff, 0xffa23a, 0xff6fd8][this.driftLvl - 1], 2.2);
        if (this.driftLvl >= 2 && this.t - this.calloutAt > 3) { this.calloutAt = this.t; this.tell(this.driftLvl === 3 ? tr('🌈 Super drift!', '🌈 Super drift!') : tr('🔥 Drift turbo!', '🔥 Drift boost!'), 0); }
      }
      this.drift = 0; this.driftSide = 0; this.driftLvl = 0;
    }
    // the kart's body swings out a little while it drifts
    me.slide = (me.slide ?? 0) + ((this.driftSide ? -this.driftSide * (this.driftLvl ? 0.42 : 0.22) : 0) - (me.slide ?? 0)) * Math.min(1, dt * 8);
  }
  /** the engine's hum, the speed lines at the edges of the screen, and dust (or snow, or sand) from the wheels */
  private speedStep(me: Kart, dust: number) {
    const boosting = this.boostT > 0 || this.rocketT > 0, v = Math.min(1.4, me.v / MAX);
    RaceAudio.engine(Math.min(1, v), boosting, this.tk.echoes(this.prevS)); // (louder, echoing, in a tunnel or the canyon)
    this.speedLines(this.phase === 'go' ? Math.max(0, (v - 0.82) * 2.4) * 0.5 + (boosting ? 0.5 : 0) : 0);
    if (me.v > 6 && this.hop === 0 && Math.random() < (boosting ? 0.7 : 0.35)) {
      const bx = me.x - Math.sin(me.yaw) * 1.0, bz = me.z - Math.cos(me.yaw) * 1.0, side = (Math.random() < 0.5 ? -1 : 1) * 0.55;
      this.g.fx.sparkle(bx + Math.cos(me.yaw) * side, this.y + 0.15, bz - Math.sin(me.yaw) * side, 1, dust, 0.7);
    }
  }
  /** the speed lines: streaks round the edge of the screen (0 = none) */
  private speedLines(o: number) {
    let el = Race.speedEl;
    if (!el) { if (!o || typeof document === 'undefined') return; el = Race.speedEl = document.createElement('div'); el.id = 'raceSpeed'; document.body.appendChild(el); }
    el.style.opacity = String(Math.min(0.85, o));
  }
  /** over the line: remember the order and the time, then slow motion */
  private crossLine() {
    const g = this.g;
    this.finalOrder = this.order(); this.finalTime = this.t;
    this.phase = 'finish'; this.finT = 0; this.bannerT = 0;
    const place = this.finalOrder.indexOf(0) + 1;
    g.ui.raceCount(place === 1 ? tr('🏁 MENANG!', '🏁 YOU WIN!') : '🏁 FINISH!');
    SFX.quest(); RaceAudio.cheer(); RaceAudio.hurry(false);
    g.fx.sparkle(this.karts[0].x, this.y + 1.2, this.karts[0].z, 24, 0xffffff, 3);
  }
  /** the replay of your best jump: played back at half speed, seen from the side */
  private replayStep(dt: number) {
    const f = this.bestJump!, me = this.karts[0];
    this.finT += dt;
    for (const k of this.karts.slice(1)) k.obj.visible = false; // (just you, flying)
    if (this.finT > 1.3 && this.finT - dt <= 1.3) this.g.ui.raceCount(null);
    const rt = this.finT * 0.5, last = f[f.length - 1];
    let fr = f[0]; for (const x of f) { if (x.t > rt) break; fr = x; }
    me.x = fr.x; me.z = fr.z; me.yaw = fr.yaw; this.hop = fr.hop; this.hopT = fr.hopT;
    this.place();
    if (rt > last.t + 0.35) this.toPodium();
  }
  /** the podium beside the finish line: the first three on their steps, everyone else behind, fireworks */
  private toPodium() {
    const g = this.g, tk = this.tk, order = this.finalOrder ?? this.order();
    this.phase = 'podium'; this.finT = 0; this.fireAt = this.t - 1;
    this.hop = 0; this.hopT = 0; this.speedLines(0);
    const P = tk.pointAt(9, 0), x = this.cx + P.x, z = this.cz + P.z, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    this.podiumAt.set(x, this.y, z); this.podiumYaw = P.yaw;
    this.clearPodium();
    const grp = this.podium = new THREE.Group();
    const STEP = [[0, 1.0, 0xffd54a], [-2.5, 0.65, 0xdfe4ec], [2.5, 0.4, 0xdc9a5e]] as const;
    STEP.forEach(([off, h, col], i) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(2.4, h, 2.4), new THREE.MeshLambertMaterial({ color: col, emissive: col, emissiveIntensity: 0.18 }));
      m.position.set(x + rx * off, this.y + h / 2, z + rz * off); m.rotation.y = P.yaw; grp.add(m);
      const n = numberTile(i + 1); n.position.set(x + rx * off - fx * 1.21, this.y + h / 2, z + rz * off - fz * 1.21); n.rotation.y = P.yaw + Math.PI; n.scale.setScalar(Math.min(1, h / 0.75)); grp.add(n);
    });
    g.scene.add(grp);
    order.forEach((ki, place) => {
      const k = this.karts[ki]; if (!k) return;
      k.spin = 0; k.slide = 0; k.v = 0; k.yaw = P.yaw + Math.PI; k.obj.visible = true; // (facing the camera, back down the track)
      if (place < 3) { const [off, h] = STEP[place]; k.x = x + rx * off; k.z = z + rz * off; k.lift = h; }
      else { const off = (place - 4) * 2.6; k.x = x + rx * off + fx * 4; k.z = z + rz * off + fz * 4; k.lift = 0; }
    });
    const place = order.indexOf(0) + 1;
    g.ui.raceCount(place === 1 ? tr('🏆 JUARA 1!', '🏆 1st PLACE!') : `🏁 ${nthPlace(place).toUpperCase()}!`);
    RaceAudio.stop(); SFX.fanfare(); RaceAudio.cheer(); g.ui.confetti(place === 1 ? 90 : 45); g.ents.mo.celebrate = 3.5;
    this.place();
  }
  private clearPodium() {
    if (!this.podium) return;
    this.g.scene.remove(this.podium);
    this.podium.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
    this.podium = null;
    for (const k of this.karts) k.lift = 0;
  }

  /**
   * The race camera (instead of the walking camera). Before the start it flies round the track and drops in
   * behind your kart; while racing it follows a moment behind the kart's turns, a little higher and further
   * back, leaning into bends and widening with speed; over the line it swings round in slow motion; then the
   * jump replay from the side, and the podium.
   */
  camera(cam: THREE.PerspectiveCamera): boolean {
    if (!this.active || !this.karts.length || (this.phase === 'done' && !this.podium)) return false; // (the podium stays in view behind the finish card)
    const C = this.cam, me = this.karts[0], now = performance.now() / 1000;
    const dt = C.at ? Math.min(0.1, Math.max(0, now - C.at)) : 0; C.at = now;
    if (!C.base) C.base = cam.fov;
    const ky = this.y + this.hop + (me.lift ?? 0), v = Math.min(1.3, me.v / MAX), boosting = this.boostT > 0 || this.rocketT > 0;
    // the camera's heading eases after the way the kart is moving
    let dy = this.dir - C.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    if (!C.init) { C.yaw = this.dir; dy = 0; }
    C.yaw += dy * (1 - Math.exp(-dt * 3.6));
    const behind = (yaw: number, dist: number, h: number, out: THREE.Vector3) => out.set(me.x - Math.sin(yaw) * dist, ky + h, me.z - Math.cos(yaw) * dist);
    const pos = new THREE.Vector3(), look = new THREE.Vector3();
    let fov = C.base + 6 * v + (boosting ? 9 : 0), roll = 0, snap = false;
    if (this.phase === 'intro') {
      // short shots round the start (the camera gliding past the karts), then down behind your kart
      const shots = this.shots(), n = shots.length, t = this.introT, tk = this.tk;
      if (t < n * SHOT) {
        const i = Math.floor(t / SHOT), u = smooth((t - i * SHOT) / SHOT), sh = shots[i], a = tk.pointAt(sh.s + u * sh.ds, sh.lane), b = tk.pointAt(sh.look + u * sh.ds * 0.5, sh.lookLane);
        pos.set(this.cx + a.x, this.y + sh.h - u * 0.6, this.cz + a.z); look.set(this.cx + b.x, this.y + 1.2, this.cz + b.z);
      } else {
        const k = smooth(Math.min(1, (t - n * SHOT) / SETTLE)), hi = new THREE.Vector3();
        behind(C.yaw, 18, 8, hi); behind(C.yaw, 6.2, 2.9, pos); pos.lerp(hi, 1 - k);
        look.set(me.x + Math.sin(C.yaw) * 5, ky + 1.2, me.z + Math.cos(C.yaw) * 5);
      }
      fov = C.base; snap = true;
    } else if (this.phase === 'replay') {
      behind(me.yaw + Math.PI / 2, 6, 1.2, pos); look.set(me.x, ky + 0.6, me.z); fov = C.base - 6; snap = !C.init;
    } else if (this.phase === 'podium' || this.phase === 'done') {
      const P = this.podiumAt, fy = this.podiumYaw;
      pos.set(P.x - Math.sin(fy) * 9, P.y + 3.4, P.z - Math.cos(fy) * 9); look.set(P.x, P.y + 1.3, P.z); fov = C.base - 4;
    } else if (this.phase === 'finish') {
      // slow motion: swing round to the front of the kart
      const sw = smooth(Math.min(1, this.finT / SLOWMO)) * 2.3;
      behind(C.yaw + sw, 5.6 - sw * 0.5, 2.3, pos); look.set(me.x, ky + 0.8, me.z); fov = C.base + 2;
    } else {
      const dist = 6.2 + 0.9 * v + (boosting ? 0.7 : 0);
      behind(C.yaw, dist, 2.9, pos);
      look.set(me.x + Math.sin(C.yaw) * 5, ky + 1.2, me.z + Math.cos(C.yaw) * 5);
      roll = -this.steer * 0.05 * Math.min(1, v) + (this.driftSide ? -this.driftSide * 0.035 : 0) - this.tk.bankAt(this.prevS) * 0.1;
    }
    // not inside a hill or a wall: come in closer
    const dir = pos.clone().sub(look), len = dir.length(); dir.normalize();
    for (let s = 1; s < len; s += 0.4) {
      const q = look.clone().addScaledVector(dir, s);
      if (this.g.world.solidAt(Math.floor(q.x), Math.floor(q.y), Math.floor(q.z))) { pos.copy(look).addScaledVector(dir, Math.max(1, s - 0.5)); break; }
    }
    if (!C.init || snap) { C.pos.copy(pos); C.look.copy(look); C.fov = fov; C.init = true; }
    else { const k = 1 - Math.exp(-dt * 9); C.pos.lerp(pos, k); C.look.lerp(look, k); }
    C.fov += (fov - C.fov) * (1 - Math.exp(-dt * 4)); C.roll += (roll - C.roll) * (1 - Math.exp(-dt * 6));
    C.shake = Math.max(0, C.shake - dt * 1.4);
    const sh = C.shake * C.shake;
    cam.position.copy(C.pos).add(new THREE.Vector3((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh));
    cam.up.set(0, 1, 0); cam.lookAt(C.look); cam.rotateZ(C.roll);
    if (Math.abs(cam.fov - C.fov) > 0.05) { cam.fov = C.fov; cam.updateProjectionMatrix(); }
    return true;
  }

  /** everyone's place: laps and metres driven */
  private order() { return ranking(this.karts.map((k, i) => (i === 0 ? this.total : k.s))); }

  private place() {
    const g = this.g, wob = Math.sin(performance.now() / 90) * 0.02;
    for (const [i, k] of this.karts.entries()) {
      const up = (i === 0 ? this.hop : 0) + (k.lift ?? 0);
      k.obj.position.set(k.x, this.y + 0.02 + up + (k.v > 1 && !k.lift ? wob : 0), k.z); k.obj.rotation.y = k.yaw + (k.spin ? k.spin * 10 : 0) + (k.slide ?? 0);
      k.obj.rotation.x = i === 0 && this.hopT > 0 ? -0.18 * Math.cos(Math.PI * (1 - this.hopT / 0.95)) : 0;
      // leaning into the banked bend
      k.obj.rotation.z = k.lift ? 0 : this.tk.bankAt(i === 0 ? this.prevS : k.s) * 0.26;
      const wheels = k.obj.userData.wheels as THREE.Mesh[] | undefined; wheels?.forEach(w => (w.rotation.x += k.v * 0.05));
      if (i === 1) { const seat = g.ents.mo.seat; if (seat) { seat.pos.set(k.x, this.y - 0.15 + (k.lift ?? 0), k.z); seat.yaw = k.yaw; } }
    }
    // ⭐: your kart flashes through the colours of the rainbow
    const me = this.karts[0], body = me?.obj.userData.body as THREE.MeshLambertMaterial | undefined;
    if (body) { if (this.starT > 0) { body.emissive.setHSL((this.t * 1.5) % 1, 1, 0.45); } else body.emissive.setRGB(0, 0, 0); }
    const p = g.player;
    p.pos.set(me.x, this.y + 0.05 + this.hop + (me.lift ?? 0), me.z); p.vel.set(0, 0, 0); p.visY = p.pos.y; p.onGround = true; p.speed = 0;
    p.yaw = me.yaw + Math.PI; // the camera looks the way you drive
  }

  private finish(quit: boolean) {
    const g = this.g, order = this.finalOrder ?? this.order(), place = order.indexOf(0) + 1, time = this.finalOrder ? this.finalTime : this.t, st0 = g.stats;
    this.phase = 'done'; Speech.clearWaiting();
    g.ui.raceHud(null); g.ui.raceCount(null); g.ui.raceItem(null);
    RaceAudio.stop(); this.speedLines(0);
    if (quit) this.sum = null; else this.flushSum(); // (leaving: no sum read out as you go)
    let ended = false;
    const end = () => {
      if (ended) return; ended = true;
      this.clearCoins(); this.clearTrack(); this.clearLetters(); this.clearPodium();
      for (const k of this.karts) dropKart(g.scene, k.obj, k.rig);
      this.karts = []; this.active = false;
      g.ents.mo.seat = null;
      // step out beside the start line
      g.player.pos.set(this.cx + 2, this.y, this.cz + 4); g.player.vel.set(0, 0, 0); g.player.visY = this.y;
      g.ents.mo.pos.set(this.cx + 3, this.y, this.cz + 4);
    };
    if (quit) { end(); g.ui.toast(tr('🏁 Keluar dari balapan', '🏁 Left the race'), 2500); return; }
    // the next race brings the next four letters (round and round the alphabet)
    st0.raceAbc = (st0.raceAbc ?? 0) + 1;
    const letterLine = this.read ? `<br>🔤 ${this.set.map((i, k) => `<b class="arTxt">${LETTERS[i].g}</b>×${this.readEach[k]}`).join(' · ')} — ${tr(`kamu membaca <b>${this.read}</b> huruf!`, `you read <b>${this.read}</b> letters!`)}` : '';
    const nextAbc = letterSet(st0.raceAbc, g.full ? LETTERS.length : FREE_LETTERS).map(i => LETTERS[i].g).join(' ');
    const got = this.got, coins = (PRIZE[place - 1] ?? 20) * (this.grand ? 2 : 1) + got;
    if (this.grand) st0.grandRaces = (st0.grandRaces || 0) + 1;
    const st = g.stats; st.raceBest = Math.min(st.raceBest ?? Infinity, time); if (place === 1) st.raceWins = (st.raceWins || 0) + 1;
    const cups = (st.raceCups ??= {}) as Record<string, number>; if (place === 1) cups[this.kind] = (cups[this.kind] || 0) + 1;
    g.addCoins(coins, from => g.ui.coinPop(coins, from));
    SFX.fanfare(); g.ui.confetti(place === 1 ? 80 : 40); g.ents.mo.celebrate = 2.5;
    g.goodWord(place === 1 ? 'won' : 'other_won', true);
    const nth = nthPlace(place);
    const secs = time.toFixed(1), cup = this.kind === 'snow' ? '❄️🏆' : this.kind === 'desert' ? '🌵🏆' : '🏆';
    g.ui.dialog({
      face: place === 1 ? cup : '🏁', who: `${tr('Garis finis', 'Finish line')} · ${this.name}`,
      // (the place and the cheer are fixed lines, so Baby Mo says them in his own voice; the numbers below are shown,
      // not said: a sentence with a changing number would be read by the device's voice)
      text: `<b>${place <= PLACE_LINES.length ? tr(...PLACE_LINES[place - 1]!) : tr(`Kamu ${nth}!`, `You came ${nth}!`)}</b> `
        + (place === 1 ? tr('Alhamdulillah! 🎉', 'Alhamdulillah! 🎉') : tr('Hebat, tetap semangat! Ayo beri selamat ke pemenangnya 🤝', 'Well driven! Let’s congratulate the winner 🤝'))
        + `<span data-mute><br>🪙 ${tr(`Kamu mengumpulkan <b>${got}</b> koin di lintasan!`, `You collected <b>${got}</b> coins on the track!`)}`
        + letterLine
        + `<br>⏱️ ${secs} ${tr('detik', 'seconds')} · ${tr('rekor', 'best')} ${st.raceBest!.toFixed(1)} · 🪙 +${coins}`
        + `<br>${tr('Balapan berikutnya', 'Next race')}: <b class="arTxt">${nextAbc}</b></span>`,
      buttons: [{ label: '🏁 ' + tr('Balapan lagi', 'Race again'), cls: 'gold', fn: () => { end(); setTimeout(() => this.start(), 300); } }, { label: tr('Selesai', 'Done'), fn: end }],
      onClose: end, // (closed any other way, e.g. Escape: the race still ends properly)
    });
    g.checkQuests(); g.saveSoon();
  }
}

/** where you came, said in Baby Mo's voice (fixed lines, so each has its clip) */
const PLACE_LINES: [string, string][] = [
  ['Kamu juara pertama!', 'You came first!'], ['Kamu juara kedua!', 'You came second!'], ['Kamu juara ketiga!', 'You came third!'],
  ['Kamu di urutan keempat!', 'You came fourth!'], ['Kamu di urutan kelima!', 'You came fifth!'], ['Kamu di urutan keenam!', 'You came sixth!'],
];
const smooth = (x: number) => x * x * (3 - 2 * x);
/** a number on the front of a podium step */
function numberTile(n: number) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d')!; x.fillStyle = '#ffffff'; x.font = '900 52px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(String(n), 32, 36);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true }));
  return m;
}

/** a balloon on a string */
function balloonModel(color: number) {
  const g = new THREE.Group();
  const ball = new THREE.Mesh(kgeo('balloon', () => new THREE.SphereGeometry(0.45, 12, 10)), new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.15 }));
  ball.scale.y = 1.18; g.add(ball);
  const str = new THREE.Mesh(kgeo('bstring', () => new THREE.BoxGeometry(0.02, 1.6, 0.02)), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  str.position.y = -1.3; g.add(str);
  return g;
}

/** 1st, 2nd… / ke-1, ke-2… */
function nthPlace(place: number) {
  return [tr('juara 1', '1st'), tr('juara 2', '2nd'), tr('juara 3', '3rd'), tr('ke-4', '4th'), tr('ke-5', '5th'), tr('ke-6', '6th')][place - 1] ?? String(place);
}

/** a yellow banana peel lying on the track */
let peelMat: THREE.MeshLambertMaterial | null = null, weedMat: THREE.MeshLambertMaterial | null = null, weedWire: THREE.MeshBasicMaterial | null = null;
function bananaModel() {
  const g = new THREE.Group(), m = peelMat ??= new THREE.MeshLambertMaterial({ color: 0xffd84a, emissive: 0x6a5200, emissiveIntensity: 0.3 });
  for (let i = 0; i < 3; i++) { const leaf = new THREE.Mesh(kgeo('leaf', () => new THREE.BoxGeometry(0.16, 0.08, 0.62)), m); leaf.rotation.y = (i / 3) * Math.PI * 2; leaf.position.set(Math.sin(leaf.rotation.y) * 0.25, 0.05, Math.cos(leaf.rotation.y) * 0.25); g.add(leaf); }
  const top = new THREE.Mesh(kgeo('stalk', () => new THREE.BoxGeometry(0.2, 0.22, 0.2)), m); top.position.y = 0.14; g.add(top);
  return g;
}

/** a little go-kart: a low body with a nose, a seat, a steering wheel and four fat wheels (faces +z) */
// karts share their shapes and plain colours (made once); only the body colour is each kart's own
const KGEO = new Map<string, THREE.BufferGeometry>(), KMAT = new Map<number, THREE.MeshLambertMaterial>();
const kgeo = (k: string, make: () => THREE.BufferGeometry) => { let x = KGEO.get(k); if (!x) KGEO.set(k, x = make()); return x; };
const kmat = (c: number) => { let x = KMAT.get(c); if (!x) KMAT.set(c, x = new THREE.MeshLambertMaterial({ color: c })); return x; };
/** take a kart away for good: its own body colour, and the driver it carries */
function dropKart(scene: THREE.Scene, obj: THREE.Object3D, rig?: { root: THREE.Object3D }) {
  scene.remove(obj);
  (obj.userData.body as THREE.Material | undefined)?.dispose();
  if (rig) disposeRig(rig.root);
}
/** free a character's own parts (its shapes and face pictures; the shared plain colours stay) */
export function disposeRig(root: THREE.Object3D) {
  root.traverse(o => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    m.geometry.dispose();
    for (const x of Array.isArray(m.material) ? m.material : [m.material]) { const t = (x as THREE.MeshLambertMaterial).map; if (t) { t.dispose(); x.dispose(); } }
  });
}
function kartModel(color: number) {
  const g = new THREE.Group(), own = new THREE.MeshLambertMaterial({ color }), m = (c: number) => c === color ? own : kmat(c);
  const box = (w: number, h: number, d: number, c: number, x: number, y: number, z: number) => { const b = new THREE.Mesh(kgeo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), m(c)); b.position.set(x, y, z); g.add(b); return b; };
  const body = box(1.0, 0.18, 1.8, color, 0, 0.28, 0);
  g.userData.body = body.material; // (⭐ star power makes it glow in rainbow colours)
  box(0.7, 0.16, 0.5, color, 0, 0.36, 0.85);
  box(1.1, 0.08, 0.3, 0xffffff, 0, 0.32, 1.02);
  box(0.6, 0.45, 0.12, 0x2b2b30, 0, 0.55, -0.45);
  box(0.6, 0.1, 0.5, 0x2b2b30, 0, 0.4, -0.25);
  const sw = new THREE.Mesh(kgeo('wheel', () => new THREE.TorusGeometry(0.14, 0.03, 6, 12)), m(0x222222)); sw.position.set(0, 0.62, 0.35); sw.rotation.x = -0.9; g.add(sw);
  const wheels: THREE.Mesh[] = [];
  for (const [x, z] of [[-0.55, 0.6], [0.55, 0.6], [-0.55, -0.6], [0.55, -0.6]]) {
    const w = new THREE.Mesh(kgeo('tyre', () => new THREE.CylinderGeometry(0.22, 0.22, 0.2, 12)), m(0x1d1d20)); w.rotation.z = Math.PI / 2; w.position.set(x, 0.22, z); g.add(w); wheels.push(w);
  }
  g.userData.wheels = wheels;
  return g;
}

/** the jump ramp's stripes: hazard yellow on the big circuit, ice blue on the Snow track, red rock and sand in the desert */
const STRIPE: Record<TrackKind, [string, string]> = { main: ['#1d1d20', '#ffd23f'], snow: ['#4aa8ff', '#ffffff'], desert: ['#b8553a', '#e8c27a'] };

/** a snowman: three snowballs, coal eyes and buttons, a carrot nose, stick arms, and a scarf and a woolly hat in one of four colours */
function snowmanModel(i: number) {
  const obj = new THREE.Group(), snowM = new THREE.MeshLambertMaterial({ color: 0xf6faff }), coal = new THREE.MeshLambertMaterial({ color: 0x222228 });
  const wool = new THREE.MeshLambertMaterial({ color: [0xe94b4b, 0x3f8cff, 0x3fbf6a, 0xffc53d][i % 4] }), stick = new THREE.MeshLambertMaterial({ color: 0x6b4a2b });
  const ball = (r: number, y: number) => { const m = new THREE.Mesh(kgeo('snowball', () => new THREE.SphereGeometry(1, 14, 10)), snowM); m.scale.setScalar(r); m.position.y = y; obj.add(m); };
  ball(0.55, 0.45); ball(0.4, 1.12); ball(0.3, 1.62);
  for (const sx of [-0.1, 0.1]) { const e = new THREE.Mesh(kgeo('coal', () => new THREE.SphereGeometry(0.045, 6, 5)), coal); e.position.set(sx, 1.7, 0.27); obj.add(e); }
  for (const by of [0.95, 1.15, 1.35]) { const c = new THREE.Mesh(kgeo('coal', () => new THREE.SphereGeometry(0.045, 6, 5)), coal); c.position.set(0, by, 0.39 - Math.abs(by - 1.12) * 0.3); obj.add(c); }
  const nose = new THREE.Mesh(kgeo('carrot', () => new THREE.ConeGeometry(0.05, 0.3, 8)), new THREE.MeshLambertMaterial({ color: 0xff8a1f }));
  nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.62, 0.42); obj.add(nose);
  const scarf = new THREE.Mesh(kgeo('scarf', () => new THREE.TorusGeometry(0.29, 0.07, 6, 14)), wool); scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.4; obj.add(scarf);
  const hat = new THREE.Mesh(kgeo('hat', () => new THREE.ConeGeometry(0.26, 0.42, 10)), wool); hat.position.y = 2.0; obj.add(hat);
  const bob = new THREE.Mesh(kgeo('bob', () => new THREE.SphereGeometry(0.08, 8, 6)), snowM); bob.position.y = 2.23; obj.add(bob);
  // the arms: a stick on each side, pivoting at the shoulder (raised up high to cheer)
  const arms = [-1, 1].map(side => {
    const pivot = new THREE.Group(); pivot.position.set(side * 0.36, 1.18, 0); obj.add(pivot);
    const a = new THREE.Mesh(kgeo('stick', () => new THREE.CylinderGeometry(0.03, 0.03, 0.6, 5)), stick);
    a.position.y = -0.3; pivot.add(a);
    return pivot;
  });
  // (rotation.z swings them out and up: negative for the left arm (side -1), positive for the right)
  return { obj, arms };
}
