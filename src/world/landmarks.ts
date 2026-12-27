// Handcrafted places hidden in the generated world. Each world seed puts every
// landmark in a fitting biome (a lighthouse on a beach, an igloo in the snow…),
// away from the village and the letter shrines. Each one has a treasure chest
// and a "discovery" with a short fun fact when you first get close.
import { B, I } from './blocks';
import { cellKind, laneOf, onBoost, progressOf, TRACK, TRACKS, type Track } from '../game/track';
const TRACK_MAIN = TRACKS.main;
import { COURT, courtCell } from '../game/court';
import { Biome, H, SEA, type Column } from './gen';
import { mulberry32, hash3 } from './noise';
import type { T2 } from '../i18n';

export interface Landmark {
  id: string; icon: string; name: T2;
  /** a gentle clue for the explorer's journal before it's found */
  hint: T2;
  /** what you learn when you find it */
  fact: T2;
  x: number; y: number; z: number;
  /** discovered when you come this close (blocks) */
  r: number;
  /** secret spots inside the landmark: a second, smaller discovery */
  spots?: Spot[];
  /** named points the game uses for effects (the waterfall's foot, the reef's middle…) */
  at?: Record<string, [number, number, number]>;
  /** what its treasure chest holds (instead of a random gift) */
  loot?: [number, number][];
  /** a route through it (the river, from its source to the sea) */
  path?: [number, number][];
}
export interface Spot { id: string; icon: string; name: T2; fact: T2; x: number; y: number; z: number; r: number }
type Built = number | { y: number; spots?: Spot[]; at?: Record<string, [number, number, number]>; path?: [number, number][]; pos?: [number, number] };
type Taken = { x: number; z: number; r: number }[];

/** what a landmark builder can do with the generator */
export interface Builder {
  column(x: number, z: number): Column;
  stamp(x: number, y: number, z: number, id: number): void;
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, id: number | ((x: number, y: number, z: number) => number | null)): void;
}

type Spec = Omit<Landmark, 'x' | 'y' | 'z'> & {
  /** an old spot kept reserved for a place that moved: placed (so nothing else moves) but not built */
  ghost?: boolean;
  biomes: Biome[];
  /** extra check on a candidate column */
  ok?: (c: Column) => boolean;
  /** min / max distance from the village */
  dist: [number, number];
  /** returns the y used for the discovery point (and any secret spots) */
  build(b: Builder, x: number, y: number, z: number, plan?: any): Built;
  /** look ahead before choosing a spot (e.g. trace a river); null means try somewhere else */
  plan?: (b: Builder, x: number, z: number, taken: Taken) => unknown | null;
  loot?: [number, number][];
  /** when no fitting spot exists in this world, build it on any dry land rather than leave it out */
  loose?: boolean;
  /** biomes to try in a second search when the first finds nothing (only then: old worlds don't change) */
  relaxed?: Biome[];
  /** look this far out (ring by ring) for a spot that fits, before the relaxed search */
  far?: number;
  /** the direction from the village to look first (radians; -π/2 is north, behind the masjid) */
  angle?: number;
  /** extra room needed around it (a big place like the race track); others keep that far away too */
  clear?: number;
  /** build right next to this place (tried at these offsets from it, in order) */
  near?: { id: string; at: [number, number][] };
};

/** fill from the ground up to y (so buildings never float over a dip) */
function foundation(b: Builder, x0: number, z0: number, x1: number, z1: number, y: number, id: number) {
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    const h = b.column(x, z).h;
    for (let yy = Math.min(h, y) - 2; yy <= y; yy++) b.stamp(x, yy, z, id);
  }
}
const palm = (b: Builder, x: number, y: number, z: number, th: number) => {
  for (let i = 1; i <= th; i++) b.stamp(x, y + i, z, B.PALM_LOG);
  const t = y + th + 1;
  b.stamp(x, t, z, B.PALM_LEAVES);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { b.stamp(x + dx, t, z + dz, B.PALM_LEAVES); b.stamp(x + dx * 2, t, z + dz * 2, B.PALM_LEAVES); b.stamp(x + dx * 3, t - 1, z + dz * 3, B.PALM_LEAVES); }
};

// built on first use: gen.ts and this file import each other
let specs: Spec[] | null = null;
const SPECS = (): Spec[] => specs ??= [
  {
    id: 'lighthouse', icon: '🗼', name: ['Mercusuar', 'The Lighthouse'], biomes: [Biome.BEACH], dist: [70, 260], r: 9,
    ok: c => c.h >= SEA && c.h <= SEA + 3,
    hint: ['Di tempat pasir bertemu laut, ada menara tinggi bergaris.', 'Where the sand meets the sea stands a tall striped tower.'],
    fact: ['Mercusuar menolong kapal menemukan jalan di malam hari. Dalam Al-Qur’an, bintang-bintang juga menjadi petunjuk jalan bagi para musafir (QS An-Nahl: 16).', 'Lighthouses help ships find their way at night. In the Qur’an, the stars are also a guide for travellers (An-Nahl 16:16).'],
    build(b, x, y, z) {
      foundation(b, x - 3, z - 3, x + 3, z + 3, y, B.SANDSTONE);
      b.box(x - 3, y + 1, z - 3, x + 3, y + 22, z + 3, B.AIR);
      // a striped round-ish tower with a spiral stair around the outside
      for (let yy = 1; yy <= 14; yy++) b.box(x - 1, y + yy, z - 1, x + 1, y + yy, z + 1, (xx, _y, zz) => (xx === x && zz === z ? B.AIR : Math.floor((yy - 1) / 3) % 2 ? B.WOOL_RED : B.WOOL_WHITE));
      const ring = [[2, -1], [2, 0], [2, 1], [1, 2], [0, 2], [-1, 2], [-2, 1], [-2, 0], [-2, -1], [-1, -2], [0, -2], [1, -2]];
      for (let yy = 0; yy < 14; yy++) { const [dx, dz] = ring[yy % ring.length]; b.stamp(x + dx, y + yy + 1, z + dz, B.PLANKS); }
      b.box(x - 2, y + 15, z - 2, x + 2, y + 15, z + 2, B.PLANKS);
      b.box(x - 1, y + 16, z - 1, x + 1, y + 17, z + 1, (xx, _y, zz) => (xx === x && zz === z ? B.LANTERN : B.GLASS));
      b.box(x - 1, y + 18, z - 1, x + 1, y + 18, z + 1, B.WOOL_RED);
      b.stamp(x + 2, y + 16, z, B.CHEST);
      b.stamp(x - 2, y + 16, z, B.MAP_SCROLL);
      for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) b.stamp(x + dx, y + 16, z + dz, B.TORCH);
      return y + 1;
    },
  },
  {
    id: 'oasis', icon: '🏕️', name: ['Perkemahan Oasis', 'Oasis Camp'], biomes: [Biome.DESERT], dist: [70, 300], r: 9,
    ok: c => c.h >= SEA && c.h < SEA + 14,
    hint: ['Di tengah gurun yang panas, ada tenda di dekat air dan pohon kurma.', 'In the hot desert, a tent waits by the water and the date palms.'],
    fact: ['Oasis adalah tempat di gurun yang punya air. Pohon kurma tumbuh di sana — dan memberi kita kurma yang manis!', 'An oasis is a place in the desert with water. Date palms grow there — and give us sweet dates!'],
    build(b, x, y, z) {
      foundation(b, x - 6, z - 6, x + 6, z + 6, y, B.SAND);
      b.box(x - 6, y + 1, z - 6, x + 6, y + 9, z + 6, B.AIR);
      // a small pool
      b.box(x - 5, y, z + 2, x - 2, y, z + 5, B.WATER); b.box(x - 5, y - 1, z + 2, x - 2, y - 1, z + 5, B.SAND);
      // striped tent
      for (let yy = 1; yy <= 4; yy++) { const w = 4 - yy; b.box(x - w, y + yy, z - 3, x + w, y + yy, z - 3 + 5, (xx, _y, zz) => (Math.abs(xx - x) === w || yy === 4 ? ((xx + zz) % 2 ? B.WOOL_RED : B.WOOL_WHITE) : null)); }
      b.box(x - 1, y + 1, z + 2, x + 1, y + 2, z + 2, B.AIR); // door
      b.stamp(x, y + 1, z - 2, B.CHEST); b.stamp(x - 2, y + 1, z - 1, B.BED);
      b.stamp(x + 1, y + 1, z - 1, B.MAP_SCROLL);
      b.stamp(x + 4, y + 1, z + 4, B.FURNACE); // the camp stove
      palm(b, x - 6, y, z + 1, 5); palm(b, x - 1, y, z + 6, 6); palm(b, x + 5, y, z - 5, 5);
      for (const [dx, dz] of [[3, 3], [-3, 3]]) b.stamp(x + dx, y + 1, z + dz, B.TORCH);
      return y + 1;
    },
  },
  {
    id: 'lookout', icon: '⛰️', name: ['Puncak Pengintai', 'Mountain Lookout'], biomes: [Biome.MOUNTAIN], dist: [80, 320], r: 8,
    ok: c => c.h > SEA + 30 && c.h < H - 14,
    hint: ['Paling tinggi dari semuanya — naiklah gunung sampai ke puncak!', 'Higher than everything else — climb a mountain to the very top!'],
    fact: ['Dari tempat tinggi kita bisa melihat jauh. Nabi ﷺ mengajarkan: ucapkan “Allahu Akbar” saat naik, dan “Subhanallah” saat turun.', 'From up high you can see so far. The Prophet ﷺ taught us to say “Allahu Akbar” when climbing up and “Subhanallah” when going down.'],
    build(b, x, y, z) {
      foundation(b, x - 2, z - 2, x + 2, z + 2, y, B.STONE);
      b.box(x - 3, y + 1, z - 3, x + 3, y + 8, z + 3, B.AIR);
      b.box(x - 2, y + 1, z - 2, x + 2, y + 1, z + 2, B.PLANKS);
      for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { b.stamp(x + dx, y + 2, z + dz, B.OAK_LOG); b.stamp(x + dx, y + 3, z + dz, B.LANTERN); }
      for (let i = 2; i <= 7; i++) b.stamp(x, y + i, z, B.OAK_LOG); // flag pole
      b.box(x + 1, y + 6, z, x + 3, y + 7, z, B.WOOL_GREEN); b.stamp(x + 2, y + 6, z, B.WOOL_WHITE); // flag
      b.stamp(x - 1, y + 2, z + 1, B.CHEST);
      return y + 1;
    },
  },
  {
    id: 'ruins', icon: '🏛️', name: ['Reruntuhan Perpustakaan', 'Library Ruins'], biomes: [Biome.FOREST, Biome.MEADOW], dist: [70, 280], r: 9,
    ok: c => c.h > SEA + 1 && c.h < SEA + 24,
    hint: ['Di dalam hutan, ada tiang-tiang tua dan buku-buku yang terlupa.', 'Deep in the forest are old pillars and forgotten books.'],
    fact: ['Dulu ada perpustakaan besar bernama Baitul Hikmah di Baghdad. Para ilmuwan Muslim sangat cinta buku dan ilmu!', 'Long ago there was a great library called the House of Wisdom in Baghdad. Muslim scholars loved books and learning!'],
    build(b, x, y, z) {
      foundation(b, x - 5, z - 5, x + 5, z + 5, y, B.COBBLE);
      b.box(x - 5, y + 1, z - 5, x + 5, y + 7, z + 5, B.AIR);
      b.box(x - 4, y, z - 4, x + 4, y, z + 4, (xx, _y, zz) => ((xx + zz) % 3 === 0 ? B.MOSAIC : B.MARBLE));
      // broken walls of different heights
      const hgt = [3, 1, 4, 2, 0, 3, 1, 2, 4];
      for (let i = -4; i <= 4; i++) {
        for (let yy = 1; yy <= hgt[(i + 4) % 9]; yy++) { b.stamp(x + i, y + yy, z - 4, B.COBBLE); if (i % 2) b.stamp(x - 4, y + yy, z + i, B.MARBLE); }
      }
      for (const [dx, dz] of [[-2, 2], [2, 2]]) for (let yy = 1; yy <= 4; yy++) b.stamp(x + dx, y + yy, z + dz, B.MARBLE); // pillars
      b.box(x + 1, y + 1, z - 3, x + 3, y + 2, z - 3, B.BOOKSHELF);
      b.stamp(x, y + 1, z, B.CHEST);
      b.stamp(x - 1, y + 1, z - 1, B.LANTERN);
      b.stamp(x + 2, y + 1, z - 2, B.MAP_SCROLL);
      return y + 1;
    },
  },
  {
    id: 'igloo', icon: '⛄', name: ['Rumah Salju', 'The Igloo'], biomes: [Biome.SNOWY], dist: [80, 320], r: 8,
    ok: c => c.h > SEA && c.h < SEA + 20,
    hint: ['Di negeri salju yang dingin, ada rumah bulat dari salju.', 'In the cold snowy land is a round house made of snow.'],
    fact: ['Igloo terbuat dari salju, tapi di dalamnya hangat! Salju yang padat menahan angin dingin di luar.', 'Igloos are made of snow, but it’s warm inside! Packed snow keeps the cold wind outside.'],
    build(b, x, y, z) {
      foundation(b, x - 4, z - 4, x + 4, z + 4, y, B.SNOW);
      b.box(x - 4, y + 1, z - 4, x + 4, y + 6, z + 4, B.AIR);
      for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) for (let dy = 1; dy <= 4; dy++) {
        const r = Math.hypot(dx, (dy - 0.5) * 1.15, dz);
        if (r <= 3.6 && r > 2.6) b.stamp(x + dx, y + dy, z + dz, B.SNOW);
      }
      b.box(x, y + 1, z + 3, x, y + 2, z + 4, B.AIR); b.box(x - 1, y + 1, z + 4, x + 1, y + 3, z + 5, (xx, yy) => (Math.abs(xx - x) === 1 || yy === y + 3 ? B.SNOW : B.AIR));
      b.stamp(x, y + 1, z - 2, B.CHEST); b.stamp(x - 2, y + 1, z, B.BED); b.stamp(x + 1, y + 3, z - 1, B.LANTERN);
      b.stamp(x + 1, y + 1, z, B.MAP_SCROLL);
      return y + 1;
    },
  },
  {
    id: 'secret_garden', icon: '🌷', name: ['Taman Rahasia', 'The Secret Garden'], biomes: [Biome.MEADOW, Biome.FOREST], dist: [60, 220], r: 6,
    ok: c => c.h > SEA + 4 && c.h < SEA + 20,
    hint: ['Cari lingkaran bunga di padang rumput. Ada tangga rahasia ke bawah tanah!', 'Look for a ring of flowers in a meadow. A secret stair leads underground!'],
    fact: ['Taman tersembunyi di bawah tanah! Kristal bisa berkilau dalam gelap. Allah menciptakan banyak harta tersembunyi di dalam bumi.', 'A garden hidden under the ground! Crystals can sparkle in the dark. Allah made many hidden treasures inside the earth.'],
    build(b, x, y, z) {
      // the ring of flowers around the stair hole on the surface
      const fl = [B.FLOWER_RED, B.FLOWER_YELLOW, B.FLOWER_BLUE, B.FLOWER_PURPLE];
      for (let a = 0; a < 12; a++) { const fx = x + Math.round(Math.cos(a / 12 * Math.PI * 2) * 3), fz = z + Math.round(Math.sin(a / 12 * Math.PI * 2) * 3); b.stamp(fx, b.column(fx, fz).h + 1, fz, fl[a % 4]); }
      // a stair going down 8 blocks to a glowing cave garden
      const depth = 8, gy = y - depth;
      // step i: you stand at y - i (one block lower each step), with headroom cut up to the surface
      for (let i = 0; i < depth; i++) { b.box(x, y - i, z + i - 3, x + 1, y + 3, z + i - 3, B.AIR); b.box(x, y - i - 1, z + i - 3, x + 1, y - i - 1, z + i - 3, B.COBBLE); }
      b.box(x - 4, gy - 1, z + 3, x + 5, gy + 4, z + 11, (xx, yy, zz) => {
        const edge = xx === x - 4 || xx === x + 5 || zz === z + 11 || yy === gy + 4 || yy === gy - 1;
        if (edge) return (xx + yy + zz) % 7 === 0 ? B.CRYSTAL_ORE : B.STONE;
        if (yy === gy) return B.GRASS;
        if (yy === gy + 1 && (xx + zz) % 2 === 0 && Math.abs(xx - x) > 1) return fl[(xx * 3 + zz) & 3];
        return B.AIR;
      });
      for (const [dx, dz] of [[-3, 4], [4, 4], [-3, 10], [4, 10]]) b.stamp(x + dx, gy + 3, z + dz, B.LANTERN);
      b.stamp(x + 1, gy + 1, z + 8, B.SAPLING);
      b.stamp(x, gy + 1, z + 10, B.CHEST);
      return y;
    },
  },
  {
    id: 'date_farm', icon: '🌴', name: ['Kebun Kurma', 'The Date Farm'], biomes: [Biome.MEADOW, Biome.DESERT, Biome.BEACH], dist: [60, 240], r: 9,
    ok: c => c.h > SEA && c.h < SEA + 12,
    hint: ['Barisan pohon kurma yang rapi, dengan pagar dan pondok kecil.', 'Neat rows of date palms with a fence and a little hut.'],
    fact: ['Pohon kurma bisa hidup sampai 100 tahun! Nabi ﷺ suka berbuka puasa dengan kurma.', 'Date palms can live for 100 years! The Prophet ﷺ liked to break his fast with dates.'],
    build(b, x, y, z) {
      foundation(b, x - 7, z - 7, x + 7, z + 7, y, B.DIRT);
      b.box(x - 7, y + 1, z - 7, x + 7, y + 10, z + 7, B.AIR);
      b.box(x - 7, y, z - 7, x + 7, y, z + 7, B.GRASS);
      for (let i = -7; i <= 7; i += 2) for (const [a, c] of [[i, -7], [i, 7], [-7, i], [7, i]]) b.stamp(x + a, y + 1, z + c, B.OAK_LOG); // fence posts
      for (const dx of [-4, 0, 4]) for (const dz of [-4, 1]) palm(b, x + dx, y, z + dz, 4 + ((dx + dz) & 1));
      // the farmer's hut
      b.box(x + 3, y + 1, z + 4, x + 6, y + 3, z + 6, (xx, yy, zz) => (xx === x + 3 || xx === x + 6 || zz === z + 4 || zz === z + 6 ? (yy === y + 3 ? B.PLANKS : B.PLANKS) : B.AIR));
      b.box(x + 3, y + 4, z + 4, x + 6, y + 4, z + 6, B.PALM_LOG);
      b.box(x + 3, y + 1, z + 5, x + 3, y + 2, z + 5, B.AIR); // door
      b.stamp(x + 5, y + 1, z + 5, B.CHEST);
      return y + 1;
    },
  },
  {
    id: 'sky_island', icon: '☁️', name: ['Pulau Awan', 'The Sky Island'], biomes: [Biome.MEADOW, Biome.FOREST], dist: [70, 260], r: 7,
    ok: c => c.h > SEA + 2 && c.h < SEA + 16,
    hint: ['Lihat ke atas! Ada pulau yang melayang. Naiki batu-batu loncatan untuk sampai ke sana.', 'Look up! An island floats in the sky. Hop up the stepping stones to get there.'],
    fact: ['Kamu sampai di atas awan! Dari atas, semuanya terlihat kecil. Subhanallah, betapa luas ciptaan Allah!', 'You made it above the clouds! From up here everything looks tiny. Subhanallah, how big Allah’s creation is!'],
    build(b, x, y, z) {
      const top = y + 20;
      // the floating island: grass on top, dirt then stone hanging below
      for (let dx = -5; dx <= 5; dx++) for (let dz = -5; dz <= 5; dz++) {
        const r = Math.hypot(dx, dz); if (r > 5.2) continue;
        const depth = Math.max(1, Math.round(4 - r * 0.7));
        b.stamp(x + dx, top, z + dz, B.GRASS);
        for (let k = 1; k <= depth; k++) b.stamp(x + dx, top - k, z + dz, k < 2 ? B.DIRT : B.STONE);
      }
      for (let i = 1; i <= 4; i++) b.stamp(x - 2, top + i, z - 2, B.OAK_LOG);
      b.box(x - 4, top + 4, z - 4, x, top + 6, z, (xx, yy, zz) => (Math.abs(xx - x + 2) + Math.abs(zz - z + 2) + (yy - top - 4) <= 3 && !(xx === x - 2 && zz === z - 2 && yy < top + 5) ? B.OAK_LEAVES : null));
      b.stamp(x + 2, top + 1, z + 1, B.CHEST);
      for (const [dx, dz] of [[3, -2], [-3, 3], [3, 3]]) b.stamp(x + dx, top + 1, z + dz, [B.FLOWER_RED, B.FLOWER_YELLOW, B.FLOWER_BLUE][(dx + dz + 6) % 3]);
      b.stamp(x + 4, top + 1, z - 3, B.LANTERN);
      // a spiral of floating stepping stones, one block up each step
      const steps = top - y;
      for (let i = 1; i < steps; i++) {
        const a = i * 0.55, r = 7.5;
        const sx = x + Math.round(Math.cos(a) * r), sz = z + Math.round(Math.sin(a) * r);
        b.box(sx, y + i, sz, sx, y + i + 2, sz, B.AIR);
        b.stamp(sx, y + i, sz, i % 4 === 0 ? B.GOLD_TILE : B.PLANKS);
        if (i % 5 === 0) b.stamp(sx, y + i + 1, sz, B.TORCH);
      }
      return top + 1;
    },
  },
  {
    id: 'waterfall', icon: '🏞️', name: ['Lembah Air Terjun', 'Waterfall Valley'], biomes: [Biome.MOUNTAIN, Biome.FOREST, Biome.MEADOW], dist: [70, 300], r: 11,
    ok: c => c.h > SEA + 3 && c.h < H - 34,
    hint: ['Dengarkan suara air yang jatuh dari tebing tinggi. Di sore yang cerah ada pelangi!', 'Listen for water falling from a tall cliff. On sunny afternoons there’s a rainbow!'],
    fact: ['Air terjun adalah sungai yang jatuh dari tebing. Allah menurunkan hujan dari langit, lalu mengalirkannya menjadi mata air di bumi (QS Az-Zumar: 21). Pelangi muncul saat cahaya matahari menembus butiran air.', 'A waterfall is a river dropping over a cliff. Allah sends rain down from the sky and makes it flow as springs in the earth (Az-Zumar 39:21). A rainbow appears when sunlight shines through tiny drops of water.'],
    loot: [[I.CRYSTAL, 3], [I.GOLD_INGOT, 2], [B.LANTERN, 2]],
    build(b, x, y, z) {
      const top = y + 12;
      // the valley floor in front of the cliff
      b.box(x - 8, y + 1, z - 3, x + 8, y + 16, z + 7, B.AIR);
      foundation(b, x - 8, z - 3, x + 8, z + 7, y, B.DIRT);
      b.box(x - 8, y, z - 3, x + 8, y, z + 7, B.GRASS);
      // the cliff, lower towards its sides, with a grassy top
      for (let dx = -8; dx <= 8; dx++) {
        const ht = top - Math.max(0, Math.abs(dx) - 3) * 2;
        for (let dz = -14; dz <= -4; dz++) {
          const X = x + dx, Z = z + dz, g0 = Math.min(b.column(X, Z).h, y) - 2;
          for (let yy = g0; yy <= ht; yy++) b.stamp(X, yy, Z, yy === ht ? B.GRASS : yy > ht - 2 ? B.DIRT : hash3(X, yy, Z, 7) < 0.2 ? B.COBBLE : B.STONE);
          b.box(X, ht + 1, Z, X, ht + 6, Z, B.AIR);
        }
      }
      // a little river on top runs to the edge and falls into a pool
      b.box(x, top, z - 13, x + 1, top, z - 4, B.WATER);
      b.box(x, y + 1, z - 3, x + 1, top, z - 3, B.WATER);
      b.box(x - 3, y - 1, z - 3, x + 4, y, z + 3, B.WATER);
      b.box(x - 3, y - 2, z - 3, x + 4, y - 2, z + 3, B.SAND);
      // the secret cave behind the falling water, its walls sparkling with crystals
      b.box(x - 3, y, z - 10, x + 4, y + 5, z - 4, (X, Y, Z) => (hash3(X, Y, Z, 11) < 0.16 ? B.CRYSTAL_ORE : B.STONE));
      b.box(x - 2, y + 1, z - 9, x + 3, y + 4, z - 5, B.AIR);
      b.box(x, y + 1, z - 4, x + 1, y + 2, z - 4, B.AIR);
      b.stamp(x, y + 1, z - 9, B.CHEST);
      b.stamp(x - 2, y + 1, z - 9, B.LANTERN); b.stamp(x + 3, y + 1, z - 9, B.LANTERN);
      b.stamp(x - 2, y + 1, z - 5, B.WOOL_BLUE); b.stamp(x + 3, y + 1, z - 5, B.WOOL_GREEN);
      // flowers and saplings around the pool
      const fl = [B.FLOWER_RED, B.FLOWER_YELLOW, B.FLOWER_BLUE, B.FLOWER_PURPLE];
      for (let i = 0; i < 14; i++) {
        const fx = x - 7 + Math.floor(hash3(i, 1, x, 3) * 15), fz = z + 4 + Math.floor(hash3(i, 2, z, 3) * 4);
        b.stamp(fx, y + 1, fz, i % 5 === 0 ? B.TALL_GRASS : fl[i % 4]);
      }
      b.stamp(x - 6, y + 1, z - 2, B.TORCH); b.stamp(x + 7, y + 1, z - 2, B.TORCH);
      return {
        y: y + 1,
        spots: [{ id: 'waterfall_cave', icon: '💎', name: ['Gua Rahasia di Balik Air Terjun', 'The Secret Cave Behind the Waterfall'], fact: ['Kamu menembus air terjun dan menemukan gua kristal! Ada peti harta di sini.', 'You went through the waterfall and found a crystal cave! There’s a treasure chest in here.'], x: x + 0.5, y: y + 1, z: z - 7, r: 3.2 }],
        at: { foot: [x + 1, y + 1, z - 2], rainbow: [x + 1, y + 9, z + 5] },
      };
    },
  },
  {
    id: 'reef', icon: '🪸', name: ['Taman Karang', 'The Coral Reef'], biomes: [Biome.OCEAN, Biome.BEACH], dist: [60, 300], r: 12,
    ok: c => c.h >= SEA - 12 && c.h <= SEA + 1,
    hint: ['Di laut dangkal yang jernih ada taman karang warna-warni. Menyelamlah ke bawah!', 'In the clear shallow sea is a colourful coral garden. Dive down!'],
    fact: ['Karang adalah hewan kecil yang hidup bersama dan membangun rumah dari batu kapur. Allah berfirman tentang lautan: “Dari keduanya keluar mutiara dan marjan” (QS Ar-Rahman: 22).', 'Corals are tiny animals that live together and build homes of limestone. Allah says of the seas: “From both of them come pearls and coral” (Ar-Rahman 55:22).'],
    loot: [[I.PEARL, 4], [I.GOLDEN_FISH, 1], [B.LANTERN, 2]],
    build(b, x, _y, z) {
      const f = SEA - 6, R = 9;
      const corals = [B.CORAL_PINK, B.CORAL_ORANGE, B.CORAL_PURPLE];
      const shaft = (X: number, Z: number) => X >= x + 3 && X <= x + 4 && Z >= z - 1 && Z <= z;
      for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
        const d = Math.hypot(dx, dz); if (d > R + 0.5) continue;
        const X = x + dx, Z = z + dz, h = b.column(X, Z).h;
        const fl = d > R - 1.5 ? Math.max(f, Math.min(h, SEA - 2)) : f;
        for (let yy = Math.min(h, fl) - 3; yy < fl; yy++) b.stamp(X, yy, Z, B.SAND);
        b.stamp(X, fl, Z, B.SAND);
        for (let yy = fl + 1; yy <= SEA; yy++) b.stamp(X, yy, Z, B.WATER);
        if (h > SEA) b.box(X, SEA + 1, Z, X, Math.min(h + 2, SEA + 10), Z, B.AIR);
        if (d > R - 1.5 || shaft(X, Z) || Math.hypot(dx - 3.5, dz + 0.5) < 2.2) continue;
        const r = hash3(X, 7, Z, 99);
        if (r < 0.16) { const n = 1 + Math.floor(r * 19) % 3, c = corals[Math.floor(hash3(X, 8, Z, 5) * 3)]; for (let k = 1; k <= n; k++) b.stamp(X, fl + k, Z, c); }
        else if (r < 0.3) b.stamp(X, fl + 1, Z, B.CORAL_FAN);
        else if (r < 0.5) b.stamp(X, fl + 1, Z, B.SEA_GRASS);
        else if (r < 0.55) b.stamp(X, fl, Z, B.CLAM);
      }
      // the pearl cave: swim down the hole, through a low tunnel, and come up into an air bubble
      const t0 = f - 6;
      b.box(x + 2, t0 - 1, z - 2, x + 5, f - 1, z + 1, B.STONE);
      b.box(x + 3, t0, z - 1, x + 4, f, z, B.WATER);
      b.box(x + 5, t0 - 1, z - 4, x + 12, t0 + 4, z + 3, (X, Y, Z) => (Y === t0 + 4 && hash3(X, Y, Z, 13) < 0.3 ? B.CRYSTAL_ORE : B.STONE));
      b.box(x + 6, t0, z - 3, x + 11, t0 + 1, z + 2, B.WATER);
      b.box(x + 6, t0 + 2, z - 3, x + 11, t0 + 3, z + 2, B.AIR);
      b.box(x + 5, t0, z - 1, x + 5, t0 + 1, z, B.WATER);
      b.box(x + 10, t0, z - 3, x + 11, t0 + 1, z + 2, B.STONE); // a dry ledge to stand on
      for (const [X, Z] of [[x + 7, z - 2], [x + 8, z + 1], [x + 6, z + 2]]) b.stamp(X, t0 - 1, Z, B.CLAM);
      b.stamp(x + 11, t0 + 2, z - 1, B.CHEST);
      b.stamp(x + 11, t0 + 2, z + 2, B.LANTERN); b.stamp(x + 10, t0 + 2, z - 3, B.LANTERN);
      return {
        y: SEA - 3,
        spots: [{ id: 'pearl_cave', icon: '🫧', name: ['Gua Mutiara', 'The Pearl Cave'], fact: ['Ada udara di dalam gua di bawah laut! Mutiara tumbuh di dalam kerang, sedikit demi sedikit, selama bertahun-tahun.', 'There’s air in this cave under the sea! Pearls grow inside clams, little by little, over many years.'], x: x + 9, y: t0 + 2, z: z - 0.5, r: 3.2 }],
        at: { reef: [x + 0.5, f + 2, z + 0.5] },
      };
    },
  },
  {
    id: 'stargaze', icon: '🔭', name: ['Bukit Bintang', 'Stargazing Hill'], biomes: [Biome.DESERT, Biome.MEADOW], dist: [70, 300], r: 9,
    ok: c => c.h > SEA + 2 && c.h < SEA + 18,
    hint: ['Sebuah bukit dengan teropong besar. Ketuk teropongnya untuk melihat bulan dan bintang!', 'A hill with a big telescope. Tap it to look at the moon and the stars!'],
    fact: ['Banyak bintang punya nama dari bahasa Arab, seperti Altair, Vega dan Aldebaran! Ilmuwan Muslim seperti Al-Battani dan As-Sufi mempelajari langit. Bulan sabit baru (hilal) menandai awal bulan Hijriah, seperti Ramadhan dan Syawal.', 'Many stars have Arabic names, like Altair, Vega and Aldebaran! Muslim scientists like Al-Battani and Al-Sufi studied the sky. The new crescent moon (hilal) marks the start of each Hijri month, like Ramadan and Shawwal.'],
    loot: [[I.CRYSTAL, 2], [B.GOLD_TILE, 6], [B.LANTERN, 3]],
    build(b, x, y, z) {
      const top = y + 5, desert = b.column(x, z).biome === Biome.DESERT;
      for (let dx = -8; dx <= 8; dx++) for (let dz = -8; dz <= 8; dz++) {
        const d = Math.hypot(dx, dz); if (d > 8.5) continue;
        const X = x + dx, Z = z + dz, h = b.column(X, Z).h;
        const ht = d <= 2.6 ? top : Math.round(top - (d - 2.6) * 0.9);
        if (ht < h) continue;
        for (let yy = h - 1; yy <= ht; yy++) b.stamp(X, yy, Z, yy === ht ? (dx === 0 && dz > 2 ? B.COBBLE : desert ? B.SAND : B.GRASS) : B.DIRT);
        b.box(X, ht + 1, Z, X, ht + 8, Z, B.AIR);
      }
      b.box(x - 2, top, z - 2, x + 2, top, z + 2, (X, _y, Z) => (Math.abs(X - x) + Math.abs(Z - z) <= 1 ? B.MOSAIC : B.MARBLE));
      b.stamp(x, top + 1, z, B.TELESCOPE);
      b.stamp(x - 2, top + 1, z + 1, B.WOOL_BLUE); b.stamp(x - 2, top + 1, z - 1, B.WOOL_BLUE);
      b.stamp(x + 2, top + 1, z - 2, B.CHEST);
      for (const [dx, dz] of [[-3, 3], [3, 3], [-3, -3], [3, -3]]) { const X = x + dx, Z = z + dz; b.stamp(X, top, Z, B.TORCH); }
      return { y: top + 1, at: { scope: [x, top + 1, z] } };
    },
  },
  {
    id: 'volcano', icon: '🌋', name: ['Pulau Gunung Api', 'Volcano Island'], biomes: [Biome.OCEAN], dist: [110, 330], r: 18, loose: true,
    ok: c => c.h < SEA - 4,
    hint: ['Jauh di laut ada pulau dengan gunung berasap. Buat perahu untuk berlayar ke sana!', 'Far out at sea is an island with a smoking mountain. Make a boat to sail there!'],
    fact: ['Gunung api ini sedang tidur, jadi aman! Indonesia punya lebih dari 120 gunung api. Abu gunung api membuat tanah sangat subur untuk sawah dan kebun. Al-Qur’an menyebut gunung sebagai “pasak” bumi (QS An-Naba’: 7).', 'This volcano is asleep, so it’s safe! Indonesia has more than 120 volcanoes. Volcanic ash makes the soil very rich for rice fields and gardens. The Qur’an calls the mountains “pegs” of the earth (An-Naba’ 78:7).'],
    loot: [[B.OBSIDIAN, 4], [I.CRYSTAL, 3], [I.GOLD_INGOT, 2]],
    build(b, x, _y, z) {
      const R = 17, cone = (d: number) => SEA + 2 + Math.round((12 - d) * 1.15);
      const CR = 3.6, floor = cone(CR) - 3;
      const springs: [number, number][] = [[x + 9, z + 5], [x - 8, z - 7]];
      for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
        const d = Math.hypot(dx, dz); if (d > R + 0.5) continue;
        const X = x + dx, Z = z + dz, h = b.column(X, Z).h;
        let top = d > 14.5 ? SEA : d > 12 ? SEA + 1 : cone(Math.max(d, CR));
        if (d < CR) top = floor;
        const path = dx === 0 && dz >= CR && d <= 12; // a stepped path up the south side
        if (path) top = SEA + 2 + Math.round(12 - d);
        for (let yy = Math.min(h, top) - 3; yy <= top; yy++) {
          let id: number;
          if (yy < top) id = d > 12 ? B.SAND : d > 8 ? B.DIRT : hash3(X, yy, Z, 21) < 0.25 ? B.STONE : B.BASALT;
          else if (path) id = B.COBBLE;
          else if (d < CR) id = d < 1.6 ? B.MAGMA : B.BASALT;
          else id = d > 12 ? B.SAND : d > 8 ? B.GRASS : hash3(X, yy, Z, 23) < 0.06 ? B.OBSIDIAN : B.BASALT;
          b.stamp(X, yy, Z, id);
        }
        b.box(X, top + 1, Z, X, Math.max(top + 4, SEA + 18), Z, B.AIR);
        if (d > 8 && d <= 12 && !path && hash3(X, 1, Z, 31) < 0.12) b.stamp(X, top + 1, Z, hash3(X, 2, Z, 31) < 0.5 ? B.TALL_GRASS : B.FLOWER_YELLOW);
        if (d > 12.5 && d < 14 && hash3(X, 3, Z, 41) < 0.03) palm(b, X, top, Z, 4);
      }
      // a step inside the crater so you can climb back out
      b.stamp(x, floor + 1, z + 3, B.BASALT);
      // two warm springs on the lower slopes
      for (const [sx, sz] of springs) {
        const t = cone(Math.hypot(sx - x, sz - z));
        b.box(sx - 1, t - 1, sz - 1, sx + 1, t, sz + 1, B.STONE);
        b.box(sx, t, sz, sx + 1, t, sz + 1, B.WATER);
      }
      // crystals and a chest on the rim
      for (const [cx, cz] of [[x - 2, z - 3], [x + 3, z - 1], [x - 3, z + 1]]) b.stamp(cx, cone(Math.hypot(cx - x, cz - z)) - 1, cz, B.CRYSTAL_ORE);
      b.stamp(x + 1, cone(4) + 1, z - 4, B.CHEST);
      return {
        y: SEA + 2,
        spots: [{ id: 'crater', icon: '🔥', name: ['Di Dalam Kawah', 'Inside the Crater'], fact: ['Kamu ada di kawah gunung api yang sedang tidur! Jauh di bawah sana, batu begitu panas sampai meleleh menjadi magma. Batu yang menyala ini hanya hangat.', 'You’re in the crater of a sleeping volcano! Deep below, rock is so hot that it melts into magma. This glowing rock is only warm.'], x: x + 0.5, y: floor + 1, z: z + 0.5, r: 3 }],
        at: { smoke: [x + 0.5, floor + 2, z + 0.5], spring1: [springs[0][0] + 1, cone(Math.hypot(springs[0][0] - x, springs[0][1] - z)) + 1, springs[0][1] + 1], spring2: [springs[1][0] + 1, cone(Math.hypot(springs[1][0] - x, springs[1][1] - z)) + 1, springs[1][1] + 1] },
      };
    },
  },
  {
    id: 'river', icon: '🛶', name: ['Sungai Rakit', 'Raft River'], biomes: [Biome.BEACH], relaxed: [Biome.MEADOW, Biome.FOREST, Biome.BEACH, Biome.SNOWY, Biome.DESERT, Biome.MOUNTAIN], dist: [60, 260], r: 10,
    ok: c => c.h >= SEA - 1 && c.h <= SEA,
    hint: ['Ada sungai yang mengalir dari padang rumput ke laut. Di hulunya ada dermaga dengan rakit!', 'A river flows from the meadows to the sea. At its start is a little dock with a raft!'],
    fact: ['Sungai membawa air hujan dari bukit ke laut. Allah berfirman: “Dia menurunkan air dari langit, lalu mengalirlah air di lembah-lembah menurut ukurannya” (QS Ar-Ra’d: 17). Ketuk rakit untuk berlayar sampai ke laut!', 'Rivers carry rainwater from the hills down to the sea. Allah says: “He sends down water from the sky, and valleys flow, each according to its measure” (Ar-Ra‘d 13:17). Tap the raft to float all the way to the sea!'],
    loot: [[I.BIG_FISH, 2], [I.FISHING_ROD, 1], [B.LANTERN, 3]],
    plan(b, x, z, taken) {
      // from the mouth on the beach, walk inland over low, gentle ground
      let ang = 0, best = -1;
      for (let k = 0; k < 16; k++) {
        const a = k / 16 * Math.PI * 2, c = b.column(Math.round(x + Math.cos(a) * 8), Math.round(z + Math.sin(a) * 8));
        if (c.biome !== Biome.OCEAN && c.h >= SEA + 1 && c.h <= SEA + 12 && c.h > best) { best = c.h; ang = a; }
      }
      if (best < 0) return null;
      const sea = ang + Math.PI;
      const pts: [number, number][] = [];
      let px = x, pz = z;
      for (let i = 0; i < 80; i++) {
        let pick: [number, number, number] | null = null, ps = Infinity;
        for (const da of [0, 0.3, -0.3, 0.6, -0.6]) {
          const a = ang + da + Math.sin(i * 0.33) * 0.12, nx = px + Math.cos(a) * 1.5, nz = pz + Math.sin(a) * 1.5;
          const c = b.column(Math.round(nx), Math.round(nz));
          if (c.biome === Biome.OCEAN || c.biome === Biome.VILLAGE || c.h < SEA - 1 || c.h > SEA + 12) continue;
          if (Math.hypot(nx, nz) < 50 || taken.some(t => Math.hypot(t.x - nx, t.z - nz) < t.r + 10)) continue;
          const score = c.h + Math.abs(da) * 2.5;
          if (score < ps) { ps = score; pick = [nx, nz, a]; }
        }
        if (!pick) break;
        [px, pz, ang] = pick; pts.push([px, pz]);
      }
      if (pts.length < 40) return null;
      pts.reverse(); // the source first, flowing down to the mouth
      // the dock sits just upstream of the source: it must keep clear of other places too
      const [s0x, s0z] = pts[0], [s3x, s3z] = pts[3], l0 = Math.hypot(s0x - s3x, s0z - s3z) || 1;
      const dkx = s0x + (s0x - s3x) / l0 * 4.2, dkz = s0z + (s0z - s3z) / l0 * 4.2;
      if (Math.hypot(dkx, dkz) < 55 || taken.some(t => Math.hypot(t.x - dkx, t.z - dkz) < t.r + 14)) return null;
      pts.push([x, z]);
      for (let k = 1; k <= 6; k++) pts.push([x + Math.cos(sea) * k * 1.5, z + Math.sin(sea) * k * 1.5]); // out into the sea
      return pts.map(([a, c]) => [Math.round(a * 10) / 10, Math.round(c * 10) / 10]);
    },
    build(b, _x, _y, _z, path: [number, number][]) {
      // distance from every nearby column to the river's centre line
      const near = new Map<string, number>();
      const mark = (px: number, pz: number, rr: number) => {
        for (let dx = -rr; dx <= rr; dx++) for (let dz = -rr; dz <= rr; dz++) {
          const X = Math.round(px) + dx, Z = Math.round(pz) + dz, d = Math.hypot(X + 0.5 - px, Z + 0.5 - pz), k = X + ',' + Z;
          if (d <= rr && d < (near.get(k) ?? 99)) near.set(k, d);
        }
      };
      for (let i = 0; i + 1 < path.length; i++) {
        const [ax, az] = path[i], [bx, bz] = path[i + 1];
        for (let t = 0; t < 1; t += 0.34) mark(ax + (bx - ax) * t, az + (bz - az) * t, 4);
      }
      const [sx, sz] = path[0];
      // a round pond at the source, and one where it ends (in the sea it just joins the water; inland it's a lake)
      for (const [cx, cz] of [path[0], path[path.length - 1]]) for (let dx = -6; dx <= 6; dx++) for (let dz = -6; dz <= 6; dz++) { const X = Math.round(cx) + dx, Z = Math.round(cz) + dz, d = Math.hypot(X + 0.5 - cx, Z + 0.5 - cz) - 1.8; if (d < 4 && d < (near.get(X + ',' + Z) ?? 99)) near.set(X + ',' + Z, Math.max(0, d)); }
      for (const [k, d] of near) {
        const [X, Z] = k.split(',').map(Number), h = b.column(X, Z).h;
        if (d <= 1.7) {
          for (let yy = Math.min(h, SEA - 2) - 2; yy < SEA - 2; yy++) b.stamp(X, yy, Z, B.DIRT);
          b.stamp(X, SEA - 2, Z, hash3(X, 0, Z, 51) < 0.2 ? B.GRAVEL : B.SAND);
          b.box(X, SEA - 1, Z, X, SEA, Z, B.WATER);
          b.box(X, SEA + 1, Z, X, Math.max(h, SEA) + 8, Z, B.AIR);
        } else {
          const top = SEA + Math.min(3, Math.floor(d - 0.7));
          for (let yy = Math.min(h, top) - 2; yy <= top; yy++) b.stamp(X, yy, Z, yy === top ? B.GRASS : B.DIRT);
          b.box(X, top + 1, Z, X, Math.max(h, top) + 8, Z, B.AIR);
          if (d > 2.5 && hash3(X, 5, Z, 53) < 0.08) b.stamp(X, top + 1, Z, hash3(X, 6, Z, 53) < 0.5 ? B.TALL_GRASS : B.FLOWER_BLUE);
        }
      }
      // lanterns along the banks
      for (let i = 6; i < path.length - 8; i += 12) {
        const [ax, az] = path[i], [bx, bz] = path[i + 1], len = Math.hypot(bx - ax, bz - az) || 1, side = i % 24 ? 1 : -1;
        const lx = Math.round(ax - (bz - az) / len * 3.2 * side), lz = Math.round(az + (bx - ax) / len * 3.2 * side);
        const top = SEA + 2; b.stamp(lx, top + 1, lz, B.OAK_LOG); b.stamp(lx, top + 2, lz, B.LANTERN);
      }
      // the dock behind the pond, with the raft and a chest
      const [nx, nz] = path[3], dl = Math.hypot(nx - sx, nz - sz) || 1, ux = (sx - nx) / dl, uz = (sz - nz) / dl;
      const dx0 = Math.round(sx + ux * 4.2), dz0 = Math.round(sz + uz * 4.2);
      b.box(dx0 - 1, SEA + 1, dz0 - 1, dx0 + 1, SEA + 1, dz0 + 1, B.PLANKS);
      b.box(dx0 - 1, SEA + 2, dz0 - 1, dx0 + 1, SEA + 9, dz0 + 1, B.AIR);
      const rx = Math.round(sx + ux * 2.6), rz = Math.round(sz + uz * 2.6);
      b.stamp(rx, SEA + 1, rz, B.PLANKS);
      b.stamp(rx, SEA + 2, rz, B.RAFT_DOCK);
      b.stamp(dx0 + 1, SEA + 2, dz0 + 1, B.CHEST);
      b.stamp(dx0 - 1, SEA + 2, dz0 + 1, B.LANTERN);
      return { y: SEA + 2, pos: [dx0, dz0], at: { dock: [rx, SEA + 2, rz] }, path };
    },
  },
  {
    id: 'sanctuary', icon: '🏡', name: ['Rumah Hewan', 'Animal Sanctuary'], biomes: [Biome.MEADOW, Biome.FOREST], dist: [55, 170], r: 11,
    ok: c => c.h > SEA + 2 && c.h < SEA + 16,
    hint: ['Kandang besar berpagar dengan jerami dan tempat minum. Hewan yang tersesat bisa tinggal di sini.', 'A big fenced home with hay and a water trough. Lost animals can live here.'],
    fact: ['Rasulullah ﷺ bersabda bahwa berbuat baik kepada setiap makhluk hidup ada pahalanya (HR. Bukhari & Muslim). Ada hewan kecil yang tersesat di dunia ini: ketuk mereka, lalu antar ke sini!', 'The Prophet ﷺ said there is a reward for kindness to every living thing (Bukhari & Muslim). Some little animals are lost in this world: tap them, then bring them here!'],
    loot: [[I.APPLE, 6], [I.DATES, 6], [B.WOOL_YELLOW, 6]],
    build(b, x, y, z) {
      foundation(b, x - 9, z - 9, x + 9, z + 9, y, B.DIRT);
      b.box(x - 9, y, z - 9, x + 9, y, z + 9, B.GRASS);
      b.box(x - 9, y + 1, z - 9, x + 9, y + 10, z + 9, B.AIR);
      // a fence two blocks high, with a gate on the south side
      for (let i = -6; i <= 6; i++) for (const [fx, fz] of [[x + i, z - 6], [x + i, z + 6], [x - 6, z + i], [x + 6, z + i]]) {
        if (fz === z + 6 && Math.abs(fx - x) <= 1) continue;
        const post = (fx - x) % 3 === 0 && (fz - z) % 3 === 0;
        b.box(fx, y + 1, fz, fx, y + 2, fz, post ? B.OAK_LOG : B.PLANKS);
      }
      for (const dx of [-2, 2]) b.box(x + dx, y + 1, z + 6, x + dx, y + 3, z + 6, B.OAK_LOG);
      b.box(x - 2, y + 4, z + 6, x + 2, y + 4, z + 6, B.PLANKS);
      // a shelter with hay at the back
      for (const [px, pz] of [[x - 5, z - 5], [x - 1, z - 5], [x - 5, z - 3], [x - 1, z - 3]]) b.box(px, y + 1, pz, px, y + 2, pz, B.OAK_LOG);
      b.box(x - 5, y + 3, z - 5, x - 1, y + 3, z - 3, B.PLANKS);
      b.stamp(x - 4, y + 1, z - 5, B.WOOL_YELLOW); b.stamp(x - 3, y + 1, z - 5, B.WOOL_YELLOW); b.stamp(x - 4, y + 2, z - 5, B.WOOL_YELLOW);
      // water trough and food trough
      b.box(x + 2, y, z - 5, x + 4, y, z - 5, B.WATER);
      b.box(x + 3, y + 1, z + 2, x + 5, y + 1, z + 2, B.PLANKS);
      b.stamp(x + 6, y + 3, z - 6, B.LANTERN); b.stamp(x - 6, y + 3, z - 6, B.LANTERN);
      b.stamp(x + 3, y + 1, z + 8, B.CHEST);
      const fl = [B.FLOWER_RED, B.FLOWER_YELLOW, B.FLOWER_BLUE, B.FLOWER_PURPLE];
      for (let i = 0; i < 10; i++) { const fx = x - 8 + Math.floor(hash3(i, 3, x, 9) * 17), fz = z + 7 + Math.floor(hash3(i, 4, z, 9) * 3); if (Math.abs(fx - x) > 2) b.stamp(fx, y + 1, fz, fl[i % 4]); }
      return { y: y + 1, at: { pen: [x + 0.5, y + 1, z + 0.5] } };
    },
  },
  {
    id: 'mangrove', icon: '🌿', name: ['Hutan Bakau', 'Mangrove Swamp'], biomes: [Biome.BEACH], relaxed: [Biome.MEADOW, Biome.FOREST, Biome.OCEAN, Biome.SNOWY, Biome.DESERT], dist: [70, 300], r: 13,
    ok: c => c.h >= SEA - 2 && c.h <= SEA + 1,
    hint: ['Di pinggir laut ada hutan pohon berakar tinggi yang berdiri di dalam air. Kepiting tinggal di sana!', 'At the edge of the sea is a forest of trees on tall roots, standing in the water. Crabs live there!'],
    fact: ['Indonesia punya hutan bakau (mangrove) terluas di dunia! Akarnya menahan ombak dan melindungi pantai, dan menjadi rumah bagi ikan dan kepiting. Allah menjadikan manusia sebagai khalifah untuk menjaga bumi (QS Al-Baqarah: 30). Tanam bibit bakau di air dangkal!', 'Indonesia has the biggest mangrove forests in the world! Their roots hold back the waves, protect the coast, and are a home for fish and crabs. Allah made people khalifah — caretakers of the earth (Al-Baqarah 2:30). Plant mangrove seedlings in shallow water!'],
    loot: [[B.MANGROVE_SEEDLING, 6], [I.BIG_FISH, 1], [B.LANTERN, 2]],
    plan(b, x, z, taken) {
      // keep the swamp's whole area clear of other places
      if (taken.some(t => Math.hypot(t.x - x, t.z - z) < t.r + 16)) return null;
      return true;
    },
    build(b, x, _y, z) {
      const R = 13, put = (X: number, Y: number, Z: number, id: number) => b.stamp(X, Y, Z, id);
      // shallow water over mud, with a few dry mud banks
      for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
        const d = Math.hypot(dx, dz); if (d > R + 0.5) continue;
        const X = x + dx, Z = z + dz, h = b.column(X, Z).h;
        const bank = hash3(X, 1, Z, 61) < 0.08 || d > R - 1.2;
        const top = bank ? SEA : SEA - 1;
        for (let yy = Math.min(h, top) - 2; yy <= top; yy++) b.stamp(X, yy, Z, B.MUD);
        if (!bank) b.stamp(X, SEA, Z, B.WATER);
        b.box(X, SEA + 1, Z, X, Math.max(h, SEA) + 9, Z, B.AIR);
      }
      // mangrove trees, spaced out
      const trees: [number, number][] = [];
      for (let k = 0; k < 40 && trees.length < 9; k++) {
        const a = hash3(k, 2, x, 63) * Math.PI * 2, r = 3 + hash3(k, 3, z, 63) * (R - 5);
        const tx = Math.round(x + Math.cos(a) * r), tz = Math.round(z + Math.sin(a) * r);
        if (Math.abs(tz - z) <= 1 || trees.some(([px, pz]) => Math.hypot(px - tx, pz - tz) < 4.5)) continue; // leave the boardwalk free
        trees.push([tx, tz]);
        mangroveTree(put, tx, SEA, tz, 3 + (k % 2));
      }
      // a boardwalk across the swamp to a little platform in the middle
      b.box(x - R, SEA + 1, z, x + 2, SEA + 1, z, B.PLANKS);
      b.box(x - 1, SEA + 1, z - 1, x + 2, SEA + 1, z + 1, B.PLANKS);
      b.box(x - R, SEA + 2, z, x + 2, SEA + 5, z, B.AIR); b.box(x - 1, SEA + 2, z - 1, x + 2, SEA + 5, z + 1, B.AIR);
      for (let i = -R + 1; i <= 0; i += 4) { b.stamp(x + i, SEA + 2, z + 1, B.OAK_LOG); b.stamp(x + i, SEA + 3, z + 1, B.LANTERN); }
      b.stamp(x + 2, SEA + 2, z - 1, B.CHEST);
      // a planting spot: open shallow water next to the platform, waiting for seedlings
      for (let dx = 3; dx <= 6; dx++) for (let dz = -2; dz <= 2; dz++) { b.stamp(x + dx, SEA - 1, z + dz, B.MUD); b.stamp(x + dx, SEA, z + dz, B.WATER); b.box(x + dx, SEA + 1, z + dz, x + dx, SEA + 7, z + dz, B.AIR); }
      b.stamp(x + 4, SEA, z, B.MANGROVE_SEEDLING);
      return { y: SEA + 2, at: { centre: [x + 0.5, SEA + 1, z + 0.5], plant: [x + 4.5, SEA, z + 0.5] } };
    },
  },
  {
    id: 'hill_masjid', icon: '🕌', name: ['Masjid di Bukit', 'The Hilltop Masjid'], biomes: [Biome.MEADOW, Biome.FOREST, Biome.MOUNTAIN], relaxed: [Biome.MEADOW, Biome.FOREST, Biome.SNOWY, Biome.DESERT, Biome.BEACH], dist: [70, 280], r: 12,
    ok: c => c.h > SEA + 12 && c.h < SEA + 36,
    hint: ['Di atas bukit tinggi ada masjid putih dengan kubah emas dan menara yang bisa dinaiki.', 'On a high hill stands a white masjid with a golden dome and a minaret you can climb.'],
    fact: ['Masjid adalah rumah Allah, tempat kita sholat berjamaah. Rasulullah ﷺ bersabda: siapa yang membangun masjid karena Allah, Allah bangunkan untuknya rumah di surga (HR. Bukhari & Muslim). Naiki tangga di dalam menara!', 'A masjid is a house of Allah where we pray together. The Prophet ﷺ said: whoever builds a masjid for Allah, Allah builds a house for them in Paradise (Bukhari & Muslim). Climb the stairs inside the minaret!'],
    loot: [[I.PRAYER_MAT, 2], [B.LANTERN, 3], [I.BOOK_STAND, 1]],
    plan(_b, x, z, taken) { return taken.some(t => Math.hypot(t.x - x, t.z - z) < t.r + 18) ? null : true; },
    build(b, x, y, z) {
      foundation(b, x - 7, z - 8, x + 12, z + 8, y, B.STONE);
      b.box(x - 7, y, z - 8, x + 12, y, z + 8, B.MARBLE);
      b.box(x - 7, y + 1, z - 8, x + 12, y + 22, z + 8, B.AIR);
      // the prayer hall
      b.box(x - 4, y + 1, z - 6, x + 4, y + 5, z + 1, (X, Y, Z) => {
        const wall = X === x - 4 || X === x + 4 || Z === z - 6 || Z === z + 1;
        if (!wall) return B.AIR;
        if (Z === z + 1 && Math.abs(X - x) <= 1 && Y <= y + 3) return B.AIR;                // door
        if (Z === z - 6 && X === x && Y <= y + 3) return B.MOSAIC;                          // mihrab
        if (Y === y + 3 && (X + Z) % 2 === 0 && !(Z === z - 6 && X === x)) return B.GLASS;   // windows
        if (Y === y + 5) return B.MOSAIC;
        return B.MARBLE;
      });
      b.box(x - 3, y, z - 5, x + 3, y, z, (_X, _Y, Z) => ((Z - z) % 2 === 0 ? B.WOOL_GREEN : B.WOOL_RED));
      b.box(x - 4, y + 6, z - 6, x + 4, y + 6, z + 1, B.MARBLE);
      // the dome
      const dcx = x, dcz = z - 2.5, dcy = y + 6;
      for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) for (let dy = 1; dy <= 4; dy++) {
        const r = Math.hypot(dx, dz + 0.5, dy * 1.05);
        if (r <= 3.8 && r > 2.8) b.stamp(dcx + dx, dcy + dy, Math.round(dcz + dz), (dx + dy + dz) % 4 === 0 ? B.MOSAIC : B.GOLD_TILE);
      }
      b.stamp(dcx, dcy + 5, Math.round(dcz), B.GOLD_TILE); b.stamp(dcx, dcy + 6, Math.round(dcz), B.LANTERN);
      for (const [lx, lz] of [[x - 3, z - 5], [x + 3, z - 5], [x - 3, z], [x + 3, z]]) b.stamp(lx, y + 4, lz, B.LANTERN);
      b.stamp(x + 3, y + 1, z - 5, B.CHEST); b.stamp(x - 3, y + 1, z - 5, B.BOOKSHELF);
      // the courtyard with a little wudu fountain and flowers
      b.box(x + 2, y, z + 3, x + 4, y, z + 5, (X, _Y, Z) => (X === x + 3 && Z === z + 4 ? B.WATER : B.MOSAIC));
      for (const [fx, fz] of [[x - 5, z + 3], [x - 5, z + 6], [x - 3, z + 7], [x + 1, z + 7]]) b.stamp(fx, y + 1, fz, [B.FLOWER_RED, B.FLOWER_YELLOW, B.FLOWER_BLUE, B.FLOWER_PURPLE][(fx + fz + 40) % 4]);
      for (const [lx, lz] of [[x - 6, z + 7], [x + 6, z + 7]]) { b.stamp(lx, y + 1, lz, B.OAK_LOG); b.stamp(lx, y + 2, lz, B.LANTERN); }
      // the minaret: a hollow tower with a staircase winding round a pillar, and a balcony on top
      const tx = x + 9, tz = z - 4, TOP = 13;
      b.box(tx - 2, y + 1, tz - 2, tx + 2, y + TOP, tz + 2, (X, Y, Z) => {
        const wall = Math.abs(X - tx) === 2 || Math.abs(Z - tz) === 2;
        if (!wall) return X === tx && Z === tz ? B.MARBLE : B.AIR;
        if (X === tx - 2 && Z === tz && Y <= y + 2) return B.AIR; // the door
        if ((Y - y) % 4 === 0 && (X === tx || Z === tz)) return B.GLASS;
        return (Y - y) % 5 === 0 ? B.MOSAIC : B.MARBLE;
      });
      const ring = [[-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0]];
      for (let i = 1; i <= TOP; i++) { const [dx, dz] = ring[(i - 1) % 8]; b.stamp(tx + dx, y + i, tz + dz, B.PLANKS); }
      // balcony: a floor round the top with an opening over the stairs, and a low rail
      b.box(tx - 3, y + TOP + 1, tz - 3, tx + 3, y + TOP + 1, tz + 3, (X, _Y, Z) => (Math.abs(X - tx) <= 1 && Math.abs(Z - tz) <= 1 && !(X === tx && Z === tz) ? B.AIR : B.MARBLE));
      b.box(tx - 3, y + TOP + 2, tz - 3, tx + 3, y + TOP + 2, tz + 3, (X, _Y, Z) => (Math.abs(X - tx) === 3 || Math.abs(Z - tz) === 3 ? B.MARBLE : null));
      for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { b.stamp(tx + dx, y + TOP + 3, tz + dz, B.MARBLE); b.stamp(tx + dx, y + TOP + 4, tz + dz, B.LANTERN); }
      b.box(tx - 1, y + TOP + 5, tz - 1, tx + 1, y + TOP + 5, tz + 1, B.GOLD_TILE);
      b.stamp(tx, y + TOP + 6, tz, B.GOLD_TILE); b.stamp(tx, y + TOP + 7, tz, B.LANTERN);
      return {
        y: y + 1,
        spots: [{ id: 'minaret_top', icon: '📢', name: ['Puncak Menara', 'Top of the Minaret'], fact: ['Dari menara, muadzin mengumandangkan adzan lima kali sehari. Muadzin pertama adalah Bilal bin Rabah, yang dipilih Rasulullah ﷺ karena suaranya indah.', 'From the minaret, the muadhin calls the adhan five times a day. The first muadhin was Bilal ibn Rabah, chosen by the Prophet ﷺ for his beautiful voice.'], x: tx + 2.5, y: y + TOP + 2, z: tz + 0.5, r: 3 }],
        at: { door: [x + 0.5, y + 1, z + 2.5], minaret: [tx + 0.5, y + 1, tz + 0.5] },
      };
    },
  },
  {
    // the big masjid near the village: a men's hall in front, the women's hall behind a curtain,
    // each with its own door and wudu place; at prayer time it fills with people (see game/congregation.ts)
    id: 'grand_masjid', icon: '🕌', name: ['Masjid Raya', 'The Grand Masjid'], biomes: [Biome.MEADOW, Biome.BEACH, Biome.FOREST], relaxed: [Biome.MEADOW, Biome.BEACH, Biome.FOREST, Biome.DESERT, Biome.SNOWY], dist: [58, 130], r: 20, loose: true,
    ok: c => c.h > SEA && c.h < SEA + 14,
    hint: ['Dekat desa ada masjid besar dengan kubah emas dan dua menara. Saat waktu sholat, banyak orang sholat berjamaah di sana.', 'Near the village stands a big masjid with a golden dome and two minarets. At prayer time, lots of people pray there together.'],
    fact: ['Masjid Raya punya ruang sholat laki-laki di depan dan ruang perempuan di belakang tirai, masing-masing dengan pintu dan tempat wudhu sendiri. Rasulullah ﷺ bersabda: luruskan shaf, karena shaf yang lurus termasuk kesempurnaan sholat (HR. Bukhari 723).', 'The Grand Masjid has a men’s hall in front and a women’s hall behind a curtain, each with its own door and wudu place. The Prophet ﷺ said: straighten your rows, for straight rows are part of a complete prayer (Bukhari 723).'],
    loot: [[I.PRAYER_MAT, 3], [I.BOOK_STAND, 1], [B.LANTERN, 4]],
    build(b, x, y, z) {
      y = Math.max(y, SEA + 1);
      foundation(b, x - 16, z - 15, x + 16, z + 18, y, B.STONE);
      b.box(x - 16, y, z - 15, x + 16, y, z + 18, B.MARBLE);
      b.box(x - 16, y + 1, z - 15, x + 16, y + 27, z + 18, B.AIR);
      // the hall: 21 × 17 inside, walls 7 high
      const X0 = x - 11, X1 = x + 11, Z0 = z - 12, Z1 = z + 6, TOP = y + 7;
      b.box(X0, y + 1, Z0, X1, TOP, Z1, (X, Y, Z) => {
        const wall = X === X0 || X === X1 || Z === Z0 || Z === Z1;
        if (!wall) return B.AIR;
        if ((X === X0 || X === X1) && Z >= z - 6 && Z <= z - 4 && Y <= y + 3) return B.AIR;   // the men's doors, east and west
        if (Z === Z1 && Math.abs(X - x) <= 1 && Y <= y + 3) return B.AIR;                    // the women's door, at the back
        if (Z === Z0 && Math.abs(X - x) <= 1 && Y <= y + 4) return X === x ? B.MOSAIC : B.GOLD_TILE; // the mihrab
        if (Y === TOP) return B.MOSAIC;
        if ((Y === y + 3 || Y === y + 4) && (X + Z) % 3 === 0) return B.GLASS;
        return B.MARBLE;
      });
      // carpets: green and red rows for the men, purple and blue for the women
      b.box(X0 + 1, y, Z0 + 1, X1 - 1, y, z - 2, (_X, _Y, Z) => ((Z - z) % 2 === 0 ? B.WOOL_GREEN : B.WOOL_RED));
      b.box(X0 + 1, y, z, X1 - 1, y, Z1 - 1, (_X, _Y, Z) => ((Z - z) % 2 === 0 ? B.WOOL_PURPLE : B.WOOL_BLUE));
      // the partition: a wooden screen with a white curtain on top, all across the hall
      b.box(X0 + 1, y + 1, z - 1, X1 - 1, y + 2, z - 1, B.PLANKS);
      b.box(X0 + 1, y + 3, z - 1, X1 - 1, y + 3, z - 1, B.WOOL_WHITE);
      for (let X = X0 + 2; X <= X1 - 2; X += 4) b.stamp(X, y + 4, z - 1, B.LANTERN);
      // the minbar beside the mihrab, and bookshelves of Qur'ans
      b.stamp(x + 2, y + 1, Z0 + 1, B.PLANKS); b.stamp(x + 3, y + 1, Z0 + 1, B.PLANKS); b.stamp(x + 3, y + 2, Z0 + 1, B.PLANKS);
      for (const bx of [X0 + 1, X1 - 1]) { b.stamp(bx, y + 1, Z0 + 1, B.BOOKSHELF); b.stamp(bx, y + 1, z + 4, B.BOOKSHELF); }
      b.stamp(x + 5, y + 1, Z0 + 1, B.CHEST);
      // the roof, open under the big dome so you can look up into it
      const dcx = x, dcz = z - 5, dcy = TOP;
      b.box(X0, TOP + 1, Z0, X1, TOP + 1, Z1, (X, _Y, Z) => (Math.hypot(X - dcx, Z - dcz) < 5.2 ? B.AIR : B.MARBLE));
      for (const [lx, lz] of [[x - 7, z - 9], [x + 7, z - 9], [x - 7, z - 4], [x + 7, z - 4], [x - 6, z + 3], [x + 6, z + 3], [x, z + 3]]) b.stamp(lx, TOP, lz, B.LANTERN);
      // the big golden dome over the men's hall
      for (let dx = -7; dx <= 7; dx++) for (let dz = -7; dz <= 7; dz++) for (let dy = 1; dy <= 7; dy++) {
        const r = Math.hypot(dx, dz, dy * 1.05);
        if (r <= 6.6 && r > 5.5) b.stamp(dcx + dx, dcy + dy, dcz + dz, (dx + dy + dz) % 5 === 0 ? B.MOSAIC : B.GOLD_TILE);
      }
      b.stamp(dcx, dcy + 8, dcz, B.GOLD_TILE); b.stamp(dcx, dcy + 9, dcz, B.GOLD_TILE); b.stamp(dcx, dcy + 10, dcz, B.LANTERN);
      // a small dome over the women's hall
      for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) for (let dy = 1; dy <= 3; dy++) {
        const r = Math.hypot(dx, dz, dy * 1.1);
        if (r <= 3.3 && r > 2.3) b.stamp(x + dx, TOP + 1 + dy, z + 3 + dz, B.GOLD_TILE);
      }
      // two minarets at the front corners, with a balcony and a lantern on top
      const MT = 20;
      for (const tx of [x - 14, x + 14]) {
        const tz = z - 11;
        b.box(tx - 1, y + 1, tz - 1, tx + 1, y + MT, tz + 1, (_X, Y) => ((Y - y) % 5 === 0 ? B.MOSAIC : B.MARBLE));
        b.box(tx - 2, y + MT - 2, tz - 2, tx + 2, y + MT - 2, tz + 2, B.MARBLE);
        for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) b.stamp(tx + dx, y + MT - 1, tz + dz, B.LANTERN);
        b.stamp(tx, y + MT + 1, tz, B.GOLD_TILE); b.stamp(tx, y + MT + 2, tz, B.GOLD_TILE); b.stamp(tx, y + MT + 3, tz, B.LANTERN);
      }
      // the men's wudu place by the west door: a long basin
      b.box(x - 15, y, z - 8, x - 13, y, z - 2, (X, _Y, Z) => (X === x - 14 && Z > z - 8 && Z < z - 2 ? B.WATER : B.MOSAIC));
      b.stamp(x - 15, y + 1, z - 8, B.OAK_LOG); b.stamp(x - 15, y + 2, z - 8, B.LANTERN);
      // the women's wudu place in the courtyard, behind a little screen
      b.box(x + 7, y, z + 9, x + 10, y, z + 12, (X, _Y, Z) => (X > x + 7 && X < x + 10 && Z > z + 9 && Z < z + 12 ? B.WATER : B.MOSAIC));
      b.box(x + 6, y + 1, z + 8, x + 11, y + 2, z + 13, (X, _Y, Z) => (X === x + 6 && Z <= z + 10 ? null : (X === x + 6 || X === x + 11 || Z === z + 8 || Z === z + 13) ? B.PLANKS : null));
      // the courtyard: a path from the women's door, a fountain, flowers and date palms
      b.box(x - 1, y, Z1 + 1, x + 1, y, z + 18, B.MOSAIC);
      b.box(x - 2, y, z + 13, x + 2, y, z + 15, (X, _Y, Z) => (Math.abs(X - x) <= 1 && Math.abs(Z - (z + 14)) <= 0 ? B.WATER : B.MOSAIC));
      for (const [fx, fz] of [[x - 6, z + 9], [x - 8, z + 12], [x - 4, z + 16], [x + 4, z + 16], [x - 10, z + 8]]) b.stamp(fx, y + 1, fz, [B.FLOWER_RED, B.FLOWER_YELLOW, B.FLOWER_BLUE, B.FLOWER_PURPLE][(fx + fz + 64) % 4]);
      for (const [px, pz] of [[x - 13, z + 15], [x + 13, z + 15], [x - 13, z + 8]]) palm(b, px, y, pz, 5);
      for (const [lx, lz] of [[x - 3, z + 18], [x + 3, z + 18], [x - 12, z - 7], [x + 12, z - 3]]) { b.stamp(lx, y + 1, lz, B.OAK_LOG); b.stamp(lx, y + 2, lz, B.LANTERN); }
      return {
        y: y + 1,
        spots: [
          { id: 'men_hall', icon: '🧔', name: ['Ruang Sholat Laki-laki', 'The Men’s Hall'], fact: ['Laki-laki sholat di shaf depan, rapat bahu ke bahu dan lurus. Anak laki-laki boleh ikut di shaf bersama ayahnya.', 'Men pray in the front rows, shoulder to shoulder in straight lines. Boys can stand in the rows with their dads.'], x: x + 0.5, y: y + 1, z: z - 7.5, r: 4 },
          { id: 'women_hall', icon: '🧕', name: ['Ruang Sholat Perempuan', 'The Women’s Hall'], fact: ['Perempuan punya ruang sendiri di belakang tirai, dengan pintu dan tempat wudhu sendiri, supaya semua bisa sholat dengan nyaman. Di masjid Nabi ﷺ, shaf perempuan ada di belakang shaf laki-laki.', 'Women have their own hall behind the curtain, with their own door and wudu place, so everyone can pray in comfort. In the Prophet’s ﷺ masjid, the women’s rows were behind the men’s.'], x: x + 0.5, y: y + 1, z: z + 2.5, r: 3 },
        ],
        at: {
          imam: [x + 0.5, y + 1, Z0 + 1.5], men: [x + 0.5, y + 1, z - 8.5], women: [x + 0.5, y + 1, z + 1.5],
          menDoor: [X0 - 1.5, y + 1, z - 4.5], womenDoor: [x + 0.5, y + 1, Z1 + 2.5], top: [dcx + 0.5, dcy + 11, dcz + 0.5],
          hall: [x + 0.5, y + 1, z - 3], size: [X1 - X0, 0, Z1 - Z0],
        },
      };
    },
  },
  {
    // a fishing pond close to the village and the masjid, where villagers sit fishing (see game/fishers.ts);
    // fish here bite sooner and give you more time to tap
    id: 'fish_pond', icon: '🎣', name: ['Kolam Pancing', 'The Fishing Pond'], biomes: [Biome.MEADOW, Biome.FOREST, Biome.BEACH], relaxed: [Biome.MEADOW, Biome.FOREST, Biome.BEACH, Biome.DESERT, Biome.SNOWY], dist: [42, 72], r: 10, loose: true, angle: -Math.PI / 2,
    ok: c => c.h > SEA && c.h < SEA + 12,
    hint: ['Dekat masjid ada kolam ikan dengan dermaga kayu. Warga sering memancing di sana — ikannya gampang menggigit!', 'Near the masjid there’s a fish pond with a wooden pier. Villagers often fish there — the fish bite easily!'],
    fact: ['Di kolam ini ikan lebih cepat menggigit. Berdiri di ujung dermaga, lempar pelampung, tunggu sampai tenggelam, lalu ketuk! Ingat: ambil ikan secukupnya dan bersyukur, Alhamdulillah.', 'Fish bite sooner in this pond. Stand at the end of the pier, throw the float, wait until it dips, then tap! Remember: only take what you need, and say Alhamdulillah.'],
    loot: [[I.FISHING_ROD, 1], [I.SMALL_FISH, 2], [B.LANTERN, 2]],
    build(b, x, y, z) {
      y = Math.max(y, SEA + 1);
      // level grass all around, and the open space above
      foundation(b, x - 10, z - 9, x + 10, z + 10, y, B.DIRT);
      b.box(x - 10, y, z - 9, x + 10, y, z + 10, B.GRASS);
      b.box(x - 10, y + 1, z - 9, x + 10, y + 12, z + 10, B.AIR);
      // the pond: an oval two blocks deep, sand at the bottom and a sandy rim
      for (let dx = -7; dx <= 7; dx++) for (let dz = -6; dz <= 6; dz++) {
        const r = Math.hypot(dx / 6.6, dz / 5.2);
        if (r < 1) { b.stamp(x + dx, y - 2, z + dz, B.SAND); b.stamp(x + dx, y - 1, z + dz, B.WATER); b.stamp(x + dx, y, z + dz, B.WATER); }
        else if (r < 1.18) b.stamp(x + dx, y, z + dz, B.SAND);
      }
      // a wooden pier from the south bank out into the middle, on posts
      b.box(x - 1, y, z + 1, x + 1, y, z + 7, B.PLANKS);
      for (const [px, pz] of [[x - 1, z + 1], [x + 1, z + 1], [x - 1, z + 4], [x + 1, z + 4]]) { b.stamp(px, y - 1, pz, B.OAK_LOG); b.stamp(px, y - 2, pz, B.OAK_LOG); }
      // lanterns where the pier meets the bank (not at the end, where you look out over the water)
      b.stamp(x - 2, y + 1, z + 7, B.OAK_LOG); b.stamp(x - 2, y + 2, z + 7, B.LANTERN);
      b.stamp(x + 2, y + 1, z + 7, B.OAK_LOG); b.stamp(x + 2, y + 2, z + 7, B.LANTERN);
      // a little shady hut on the bank with a rod chest, and benches
      b.box(x + 5, y + 1, z + 7, x + 8, y + 3, z + 9, (X, Y, Z) => ((X === x + 5 || X === x + 8) && (Z === z + 7 || Z === z + 9) ? B.OAK_LOG : null));
      b.box(x + 4, y + 4, z + 6, x + 9, y + 4, z + 10, B.PLANKS);
      b.stamp(x + 7, y + 1, z + 9, B.CHEST);
      b.box(x - 6, y + 1, z + 7, x - 3, y + 1, z + 7, B.PLANKS);
      // lantern posts around the pond for the evening
      for (const [lx, lz] of [[x - 9, z - 6], [x + 9, z - 6], [x - 9, z + 5], [x + 9, z + 3]]) { b.stamp(lx, y + 1, lz, B.OAK_LOG); b.stamp(lx, y + 2, lz, B.LANTERN); }
      // reeds and flowers
      for (const [fx, fz] of [[x - 8, z - 2], [x + 8, z - 1], [x - 5, z - 7], [x + 4, z - 7], [x - 8, z + 3]]) b.stamp(fx, y + 1, fz, [B.TALL_GRASS, B.FLOWER_YELLOW, B.FLOWER_BLUE][(fx + fz + 99) % 3]);
      return {
        y: y + 1,
        at: {
          pond: [x + 0.5, y, z + 0.5],
          // where you stand to fish: the end of the pier, looking north over the water
          spot: [x + 0.5, y + 1, z + 1.5],
          // the villagers who fish here: two on the pier, one on the west bank
          f1: [x - 0.5, y + 1, z + 2.5], f2: [x + 1.5, y + 1, z + 3.5], f3: [x - 7.5, y + 1, z + 0.5],
        },
      };
    },
  },
  {
    // where the first, smaller race track was. It moved to a bigger spot (see 'race_track' at the end);
    // this keeps its old spot reserved, so no other place moves in worlds that already exist.
    id: 'race_track_v1', ghost: true, icon: '🏎️', name: ['Sirkuit Balap', 'The Race Track'], biomes: [Biome.MEADOW, Biome.DESERT, Biome.BEACH], relaxed: [Biome.MEADOW, Biome.DESERT, Biome.BEACH, Biome.FOREST, Biome.SNOWY], dist: [80, 260], r: 24, loose: true, clear: 22,
    ok: c => c.h > SEA + 1 && c.h < SEA + 16,
    hint: ['', ''], fact: ['', ''],
    build: (_b, _x, y) => y,
  },
  {
    // a camp in front of the waterfall, by a little stream: tents to sleep in and a campfire to grill fish and meat on
    id: 'camp', icon: '🏕️', name: ['Perkemahan Air Terjun', 'The Waterfall Camp'], biomes: [Biome.MEADOW, Biome.FOREST], relaxed: [Biome.MEADOW, Biome.FOREST, Biome.BEACH, Biome.SNOWY, Biome.DESERT], dist: [70, 220], r: 11, loose: true,
    near: { id: 'waterfall', at: [[0, 17], [-11, 17], [11, 17], [0, 24], [-19, 6], [19, 6], [-19, 15], [19, 15], [-14, 26], [14, 26]] },
    ok: c => c.h > SEA && c.h < SEA + 20,
    hint: ['Di depan air terjun ada tenda dan api unggun di tepi sungai kecil. Bawa ikan atau daging untuk dibakar!', 'In front of the waterfall there are tents and a campfire by a little stream. Bring fish or meat to grill!'],
    fact: ['Ketuk api unggun untuk memanggang ikan atau daging, seperti di tungku. Malam hari kamu bisa tidur di tenda. Ingat adab makan: Bismillah sebelum makan, Alhamdulillah sesudahnya, dan berbagi dengan teman.', 'Tap the campfire to grill fish or meat, just like at a furnace. At night you can sleep in a tent. Remember the manners of eating: Bismillah before, Alhamdulillah after, and share with your friends.'],
    loot: [[I.MEAT, 2], [I.SMALL_FISH, 2], [I.DATES, 3]],
    build(b, x, y, z, plan?: { floor: number; wx: number; wz: number }) {
      y = plan ? plan.floor : Math.max(y, SEA + 1);
      foundation(b, x - 11, z - 7, x + 11, z + 9, y, B.DIRT);
      b.box(x - 11, y, z - 7, x + 11, y, z + 9, B.GRASS);
      b.box(x - 11, y + 1, z - 7, x + 11, y + 10, z + 9, B.AIR);
      // the stream: from the waterfall's pool, past the camp (or just through it, if it stands alone)
      const sx = x + 3, z0 = plan ? plan.wz + 4 : z - 7;
      for (let Z = z0; Z <= z + 9; Z++) for (const X of [sx, sx + 1]) { b.stamp(X, y - 1, Z, B.SAND); b.stamp(X, y, Z, B.WATER); b.box(X, y + 1, Z, X, y + 4, Z, B.AIR); }
      // a little footbridge over it
      b.box(sx, y, z + 5, sx + 1, y, z + 5, B.PLANKS); b.box(sx - 1, y, z + 5, sx + 2, y, z + 5, B.PLANKS);
      // the campfire in a ring of stones, with log benches round it
      const fx = x - 3, fz = z + 1;
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) b.stamp(fx + dx, y, fz + dz, B.COBBLE);
      b.stamp(fx, y + 1, fz, B.CAMPFIRE);
      for (const [bx, bz] of [[fx - 3, fz], [fx + 3, fz], [fx, fz - 3], [fx, fz + 3], [fx - 2, fz + 2]]) b.stamp(bx, y + 1, bz, B.OAK_LOG);
      // a pile of firewood
      b.box(fx - 5, y + 1, fz - 4, fx - 4, y + 1, fz - 4, B.OAK_LOG); b.stamp(fx - 5, y + 2, fz - 4, B.OAK_LOG);
      // tents: an A-frame of coloured cloth, open at the front, a bed inside
      const tent = (tx: number, tz: number, cloth: number) => {
        for (let dz = 0; dz <= 3; dz++) {
          const back = dz === 3;
          for (const [dx, dy] of [[-2, 1], [2, 1], [-1, 2], [1, 2], [0, 3]]) b.stamp(tx + dx, y + dy, tz - dz, cloth);
          if (back) for (const [dx, dy] of [[-1, 1], [0, 1], [1, 1], [0, 2]]) b.stamp(tx + dx, y + dy, tz - dz, cloth);
        }
        b.stamp(tx, y + 1, tz - 2, B.BED);
      };
      tent(x - 8, z - 2, B.WOOL_RED); tent(x - 8, z + 6, B.WOOL_BLUE); tent(x + 8, z - 2, B.WOOL_GREEN);
      b.stamp(x - 5, y + 1, z - 5, B.CHEST);
      for (const [lx, lz] of [[x - 11, z - 7], [x + 11, z - 7], [x - 11, z + 9], [x + 11, z + 9], [x, z - 6]]) { b.stamp(lx, y + 1, lz, B.OAK_LOG); b.stamp(lx, y + 2, lz, B.LANTERN); }
      return {
        y: y + 1,
        at: { fire: [fx + 0.5, y + 1, fz + 0.5], entry: [x - 0.5, y + 1, z + 4.5], stream: [sx + 1, y, z + 2] },
      };
    },
  },
  {
    // where the first, shorter tennis court was; the real-size court is at the end. This keeps its old
    // spot reserved so the places after it don't move in worlds that already exist.
    id: 'tennis_v1', ghost: true, icon: '🎾', name: ['Lapangan Tenis', 'The Tennis Court'], biomes: [Biome.MEADOW, Biome.BEACH, Biome.DESERT, Biome.FOREST], relaxed: [Biome.MEADOW, Biome.BEACH, Biome.DESERT, Biome.FOREST, Biome.SNOWY], dist: [45, 140], r: 12, loose: true, clear: 4,
    ok: c => c.h > SEA && c.h < SEA + 14,
    hint: ['', ''], fact: ['', ''],
    build: (_b, _x, y) => y,
  },
  {
    id: 'orchard', icon: '🍎', name: ['Kebun Buah', 'The Fruit Orchard'], biomes: [Biome.MEADOW, Biome.FOREST, Biome.BEACH], relaxed: [Biome.MEADOW, Biome.FOREST, Biome.BEACH, Biome.DESERT, Biome.SNOWY], dist: [60, 150], r: 14, loose: true, clear: 4,
    ok: c => c.h > SEA && c.h < SEA + 14,
    hint: ['Ada kebun penuh pohon buah: apel, mangga, pisang, kelapa… dan semangka di tanah!', 'There’s a garden full of fruit trees: apples, mangoes, bananas, coconuts… and watermelons on the ground!'],
    fact: ['Datangi tiap pohon untuk belajar nama buahnya dalam bahasa Inggris, lalu petik buahnya — buahnya tumbuh lagi! Allah menumbuhkan bermacam-macam buah dengan warna dan rasa yang berbeda (QS. Fathir 35:27).', 'Walk up to each tree to learn the name of its fruit in English, then pick the fruit — it grows back! Allah brings out fruits of many colours and tastes (Quran 35:27).'],
    loot: [[I.MANGO, 3], [I.BANANA, 3], [B.SAPLING, 2]],
    build(b, x, y, z) {
      y = Math.max(y, SEA + 1);
      foundation(b, x - 13, z - 9, x + 13, z + 9, y, B.DIRT);
      b.box(x - 13, y, z - 9, x + 13, y, z + 9, B.GRASS);
      b.box(x - 13, y + 1, z - 9, x + 13, y + 10, z + 9, B.AIR);
      // a gravel path down the middle and a low hedge round the edge, with a gap to walk in
      b.box(x - 13, y, z, x + 13, y, z, B.GRAVEL);
      b.box(x, y, z - 9, x, y, z + 9, B.GRAVEL);
      for (let X = x - 13; X <= x + 13; X++) for (const Z of [z - 9, z + 9]) if (Math.abs(X - x) > 1) b.stamp(X, y + 1, Z, B.OAK_LEAVES);
      for (let Z = z - 9; Z <= z + 9; Z++) for (const X of [x - 13, x + 13]) if (Math.abs(Z - z) > 1) b.stamp(X, y + 1, Z, B.OAK_LEAVES);
      b.stamp(x + 2, y + 1, z + 2, B.CHEST);
      const at: Record<string, [number, number, number]> = { entry: [x + 0.5, y + 1, z + 7.5] };
      // a leafy tree with fruit hanging under its leaves (apple, mango, orange, rambutan)
      const leafy = (tx: number, tz: number, f: number) => {
        for (let i = 1; i <= 3; i++) b.stamp(tx, y + i, tz, B.OAK_LOG);
        for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
          if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
          b.stamp(tx + dx, y + 4, tz + dz, B.OAK_LEAVES); b.stamp(tx + dx, y + 5, tz + dz, B.OAK_LEAVES);
          if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) b.stamp(tx + dx, y + 6, tz + dz, B.OAK_LEAVES);
        }
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 1], [-2, -1], [1, 2], [-1, -2]]) b.stamp(tx + dx, y + 3, tz + dz, f);
      };
      // a palm (banana, coconut) with its fruit just under the leaves
      const palmy = (tx: number, tz: number, th: number, f: number) => {
        palm(b, tx, y, tz, th);
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.stamp(tx + dx, y + th, tz + dz, f);
      };
      const rows: [string, number, number][] = [['apple', -9, -5], ['mango', -3, -5], ['orange', 3, -5], ['rambutan', 9, -5], ['banana', -9, 5], ['coconut', -3, 5], ['papaya', 3, 5], ['watermelon', 9, 5]];
      for (const [k, dx, dz] of rows) {
        const tx = x + dx, tz = z + dz;
        at['tree_' + k] = [tx + 0.5, y + 1, tz + 0.5];
        if (k === 'apple') leafy(tx, tz, B.FRUIT_APPLE);
        else if (k === 'mango') leafy(tx, tz, B.FRUIT_MANGO);
        else if (k === 'orange') leafy(tx, tz, B.FRUIT_ORANGE);
        else if (k === 'rambutan') leafy(tx, tz, B.FRUIT_RAMBUTAN);
        else if (k === 'banana') palmy(tx, tz, 3, B.FRUIT_BANANA);
        else if (k === 'coconut') palmy(tx, tz, 4, B.FRUIT_COCONUT);
        else if (k === 'papaya') {
          // a thin trunk, a small umbrella of leaves, and the papayas hanging round the top of the trunk
          for (let i = 1; i <= 3; i++) b.stamp(tx, y + i, tz, B.PALM_LOG);
          b.stamp(tx, y + 4, tz, B.OAK_LEAVES);
          for (const [ex, ez] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) b.stamp(tx + ex, y + 4, tz + ez, B.OAK_LEAVES);
          for (const [ex, ez] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.stamp(tx + ex, y + 3, tz + ez, B.FRUIT_PAPAYA);
        } else {
          // watermelons grow on the ground, on a patch of dark soil among their leaves
          for (let ex = -2; ex <= 2; ex++) for (let ez = -2; ez <= 2; ez++) b.stamp(tx + ex, y, tz + ez, B.DIRT);
          for (const [ex, ez] of [[-1, -1], [1, -1], [0, 1], [-2, 1], [2, 1], [1, 2]]) b.stamp(tx + ex, y + 1, tz + ez, B.WATERMELON);
          for (const [ex, ez] of [[0, -1], [-1, 0], [1, 0], [0, 2]]) b.stamp(tx + ex, y + 1, tz + ez, B.TALL_GRASS);
        }
      }
      return { y: y + 1, at };
    },
  },
  {
    // where the second race track was, before it grew into the Grand Circuit (see 'race_track' at the end);
    // this keeps its old spot reserved, so no other place moves in worlds that already exist.
    id: 'race_track_v2', ghost: true, icon: '🏎️', name: ['Sirkuit Balap', 'The Race Track'], biomes: [Biome.MEADOW, Biome.DESERT, Biome.BEACH], relaxed: [Biome.MEADOW, Biome.DESERT, Biome.BEACH, Biome.FOREST, Biome.SNOWY], dist: [90, 300], r: 30, loose: true, clear: 40,
    ok: c => c.h > SEA + 1 && c.h < SEA + 16,
    hint: ['', ''], fact: ['', ''],
    build: (_b, _x, y) => y,
  },
  {
    // a real-size tennis court with all its lines, a net, an umpire's chair and benches
    id: 'tennis', icon: '🎾', name: ['Lapangan Tenis', 'The Tennis Court'], biomes: [Biome.MEADOW, Biome.BEACH, Biome.DESERT, Biome.FOREST], relaxed: [Biome.MEADOW, Biome.BEACH, Biome.DESERT, Biome.FOREST, Biome.SNOWY], dist: [50, 170], r: 16, loose: true, clear: 14,
    ok: c => c.h > SEA && c.h < SEA + 14,
    hint: ['Ada lapangan tenis sungguhan dengan garis putih, net dan kursi wasit. Baby Mo sudah siap dengan raketnya!', 'There’s a real tennis court with white lines, a net and an umpire’s chair. Baby Mo is ready with his racket!'],
    fact: ['Ketuk 🎾 Main tenis: latihan forehand dan backhand, latihan servis, atau main satu game melawan Baby Mo. Skor tenis: love (0), 15, 30, 40, lalu game! Olahraga membuat badan sehat dan kuat — Rasulullah ﷺ bersabda: mukmin yang kuat lebih dicintai Allah (HR. Muslim 2664).', 'Tap 🎾 Play tennis: practise forehands and backhands, practise your serve, or play a game against Baby Mo. Tennis scores go love (0), 15, 30, 40, then game! Sport keeps your body healthy and strong — the Prophet ﷺ said: the strong believer is more beloved to Allah (Muslim 2664).'],
    loot: [[I.APPLE, 3], [B.LANTERN, 2], [I.GOLD_INGOT, 1]],
    build(b, x, y, z) {
      y = Math.max(y, SEA + 1);
      const { half, doubles } = COURT, X = doubles + 5, Z = half + 7;
      foundation(b, x - X, z - Z, x + X, z + Z, y, B.DIRT);
      b.box(x - X, y, z - Z, x + X, y, z + Z, B.WOOL_GREEN);
      b.box(x - X, y + 1, z - Z, x + X, y + 10, z + Z, B.AIR);
      // the court: blue inside, white lines (baselines, singles and doubles sidelines, service lines, centre line and marks)
      b.box(x - doubles, y, z - half, x + doubles, y, z + half, (BX, _Y, BZ) => (courtCell(BX - x, BZ - z) === 'line' ? B.WOOL_WHITE : B.WOOL_BLUE));
      // the net (see-through, so you can watch the ball) between two posts just outside the doubles lines
      const P = doubles + 1;
      b.box(x - P, y + 1, z, x + P, y + 1, z, (BX) => (Math.abs(BX - x) === P ? B.OAK_LOG : B.GLASS));
      b.stamp(x - P, y + 2, z, B.WOOL_WHITE); b.stamp(x + P, y + 2, z, B.WOOL_WHITE);
      // the umpire's tall chair at the side of the net, and benches for the players
      b.box(x - P - 2, y + 1, z, x - P - 2, y + 2, z, B.OAK_LOG); b.stamp(x - P - 2, y + 3, z, B.PLANKS); b.stamp(x - P - 2, y + 4, z, B.WOOL_WHITE);
      b.box(x + P + 2, y + 1, z - 3, x + P + 2, y + 1, z - 1, B.PLANKS); b.box(x + P + 2, y + 1, z + 1, x + P + 2, y + 1, z + 3, B.PLANKS);
      b.stamp(x - P - 2, y + 1, z + 4, B.CHEST);
      // lights at the four corners
      for (const [lx, lz] of [[x - X + 1, z - Z + 1], [x + X - 1, z - Z + 1], [x - X + 1, z + Z - 1], [x + X - 1, z + Z - 1]]) { b.box(lx, y + 1, lz, lx, y + 4, lz, B.OAK_LOG); b.stamp(lx, y + 5, lz, B.LANTERN); }
      return { y: y + 1, at: { centre: [x + 0.5, y + 1, z + 0.5], entry: [x + P + 3.5, y + 1, z + 5.5] } };
    },
  },
  {
    // an archery range: a shooting line, a long grass lane between fences, distance flags and a backstop
    id: 'archery', icon: '🏹', name: ['Lapangan Panahan', 'The Archery Range'], biomes: [Biome.MEADOW, Biome.FOREST, Biome.BEACH], relaxed: [Biome.MEADOW, Biome.FOREST, Biome.BEACH, Biome.DESERT, Biome.SNOWY], dist: [50, 200], r: 14, loose: true, clear: 12,
    ok: c => c.h > SEA && c.h < SEA + 14,
    hint: ['Ada lapangan panahan dengan sasaran berwarna-warni. Bisakah kamu mengenai tengahnya?', 'There’s an archery range with colourful targets. Can you hit the middle?'],
    fact: ['Ketuk 🏹 Memanah. Kuning 100, merah 50, biru 20, hitam/putih 10 — jumlahkan poinmu! Lulus tiap level untuk panah baru. Memanah adalah olahraga yang dianjurkan Rasulullah ﷺ.', 'Tap 🏹 Archery. Yellow 100, red 50, blue 20, black/white 10 — add up your points! Pass each level for a new arrow. Archery is a sport the Prophet ﷺ encouraged.'],
    loot: [[I.GOLD_INGOT, 1], [I.APPLE, 3], [B.LANTERN, 2]],
    build(b, x, y, z) {
      y = Math.max(y, SEA + 1);
      foundation(b, x - 8, z - 19, x + 8, z + 17, y, B.DIRT);
      b.box(x - 8, y, z - 19, x + 8, y, z + 17, B.GRASS);
      b.box(x - 8, y + 1, z - 19, x + 8, y + 9, z + 17, B.AIR);
      // the shooting platform and the white line
      b.box(x - 4, y, z + 12, x + 4, y, z + 16, B.GRAVEL);
      b.box(x - 4, y, z + 12, x + 4, y, z + 12, B.WOOL_WHITE);
      // fences down both sides, with lanterns
      for (let Z = z - 17; Z <= z + 11; Z++) for (const X of [x - 6, x + 6]) { b.stamp(X, y + 1, Z, (Z - z) % 4 === 0 ? B.OAK_LOG : B.PLANKS); if ((Z - z) % 8 === 0) b.stamp(X, y + 2, Z, B.LANTERN); }
      // coloured flags at the distances of the five levels
      const COL = [B.WOOL_WHITE, B.WOOL_GREEN, B.WOOL_BLUE, B.WOOL_PURPLE, B.WOOL_RED];
      [8, 12, 16, 20, 26].forEach((d, i) => { const Z = Math.round(z + 12.5 - d); for (const X of [x - 5, x + 5]) { b.box(X, y + 1, Z, X, y + 2, Z, B.OAK_LOG); b.stamp(X, y + 3, Z, COL[i]); } });
      // a backstop of straw-coloured blocks behind the targets
      b.box(x - 5, y + 1, z - 18, x + 5, y + 4, z - 18, B.SANDSTONE);
      b.stamp(x + 7, y + 1, z + 10, B.CHEST);
      return { y: y + 1, at: { line: [x + 0.5, y + 1, z + 12.5], shoot: [x + 0.5, y + 1, z + 13.6], entry: [x + 4.5, y + 1, z + 15.5] } };
    },
  },
  {
    // a sports park: a basketball court (wooden floor, painted key, a hoop on a glass backboard) and a
    // mini football pitch with a goal
    id: 'sports', icon: '🏀', name: ['Taman Olahraga', 'The Sports Park'], biomes: [Biome.MEADOW, Biome.BEACH, Biome.FOREST], relaxed: [Biome.MEADOW, Biome.BEACH, Biome.FOREST, Biome.DESERT, Biome.SNOWY], dist: [50, 200], r: 16, loose: true, clear: 14,
    ok: c => c.h > SEA && c.h < SEA + 14,
    hint: ['Ada lapangan basket dan lapangan sepak bola mini. Bisakah kamu memasukkan bola?', 'There’s a basketball court and a mini football pitch. Can you score?'],
    fact: ['Ketuk 🏀 Main basket: ketuk ✋ saat penanda ada di hijau untuk menembak. Ketuk ⚽ Adu penalti: tendang saat bidikanmu di tempat yang tidak dijaga Baby Mo. Olahraga bersama teman itu menyenangkan dan menyehatkan!', 'Tap 🏀 Basketball: tap ✋ when the marker is in the green to shoot. Tap ⚽ Penalties: kick when your aim is where Baby Mo isn’t. Sport with friends is fun and keeps you healthy!'],
    loot: [[I.APPLE, 3], [I.GOLD_INGOT, 1], [B.LANTERN, 2]],
    build(b, x, y, z) {
      y = Math.max(y, SEA + 1);
      foundation(b, x - 15, z - 14, x + 15, z + 13, y, B.DIRT);
      b.box(x - 15, y, z - 14, x + 15, y, z + 13, B.GRASS);
      b.box(x - 15, y + 1, z - 14, x + 15, y + 9, z + 13, B.AIR);
      // the basketball court: wooden floor, white lines, a red key, the three-point arc
      const bx = x - 8, rz = z - 9.55;
      b.box(x - 14, y, z - 12, x - 2, y, z + 4, (X, _Y, Z) => {
        const edge = X === x - 14 || X === x - 2 || Z === z - 12 || Z === z + 4;
        const key = Math.abs(X - bx) <= 2 && Z <= z - 6;
        const ft = Z === z - 6 && Math.abs(X - bx) <= 2;
        const arc = Math.abs(Math.hypot(X + 0.5 - (bx + 0.5), Z + 0.5 - rz) - 6.5) < 0.5 && Z > z - 12;
        if (edge || ft || arc || (key && Math.abs(X - bx) === 2)) return B.WOOL_WHITE;
        return key ? B.WOOL_RED : B.PLANKS;
      });
      // the hoop: a post (the backboard on its arm, the ring and the net are added by the game: hoopModel)
      b.box(bx, y + 1, z - 12, bx, y + 4, z - 12, B.COBBLE); // (its top hidden behind the backboard)
      // the football pitch: green with white lines, a penalty box, and a goal with a see-through net
      const sx = x + 8;
      b.box(x + 2, y, z - 12, x + 14, y, z + 12, (X, _Y, Z) => {
        const edge = X === x + 2 || X === x + 14 || Z === z - 12 || Z === z + 12 || Z === z;
        const box = (Math.abs(X - sx) === 4 && Z <= z - 7) || (Z === z - 7 && Math.abs(X - sx) <= 4);
        const spot = X === sx && Z === z - 5;
        return edge || box || spot ? B.WOOL_WHITE : B.WOOL_GREEN;
      });
      for (const px of [sx - 3, sx + 3]) b.box(px, y + 1, z - 11, px, y + 3, z - 11, B.WOOL_WHITE);
      b.box(sx - 3, y + 4, z - 11, sx + 3, y + 4, z - 11, B.WOOL_WHITE);
      b.box(sx - 2, y + 1, z - 13, sx + 2, y + 3, z - 13, B.GLASS);
      for (const px of [sx - 3, sx + 3]) b.box(px, y + 1, z - 13, px, y + 3, z - 12, B.GLASS);
      // benches and a chest between the two
      b.box(x, y + 1, z - 6, x, y + 1, z + 6, B.PLANKS);
      b.stamp(x, y + 1, z + 8, B.CHEST);
      for (const [lx, lz] of [[x - 15, z - 14], [x + 15, z - 14], [x - 15, z + 13], [x + 15, z + 13]]) { b.box(lx, y + 1, lz, lx, y + 4, lz, B.OAK_LOG); b.stamp(lx, y + 5, lz, B.LANTERN); }
      return { y: y + 1, at: { hoop: [bx + 0.5, y + 1 + 3.05, rz], court: [bx + 0.5, y + 1, z - 2.5], goal: [sx + 0.5, y + 1, z - 10.5], spot: [sx + 0.5, y + 1, z - 4.5], entry: [x + 0.5, y + 1, z + 10.5] } };
    },
  },
  {
    // a horse farm: a red barn, a fenced paddock where the horses graze, and a riding track round it with jumps
    id: 'horse_farm', icon: '🐴', name: ['Peternakan Kuda', 'The Horse Farm'], biomes: [Biome.MEADOW, Biome.FOREST], relaxed: [Biome.MEADOW, Biome.FOREST, Biome.BEACH, Biome.DESERT, Biome.SNOWY], dist: [60, 220], r: 18, loose: true, clear: 18,
    ok: c => c.h > SEA && c.h < SEA + 14,
    hint: ['Ada peternakan kuda dengan kandang merah. Kuda-kudanya merumput di padang. Bisakah kamu menunggang kuda?', 'There’s a horse farm with a red barn. The horses graze in the paddock. Can you ride one?'],
    fact: ['Dekati seekor kuda, lalu ketuk 🐴 Tunggang kuda. Kudamu berlari di lintasan — ketuk ✋ sebelum rintangan untuk melompat! Rasulullah ﷺ menganjurkan belajar menunggang kuda.', 'Go up to a horse, then tap 🐴 Ride. Your horse gallops round the track — tap ✋ before each jump to leap over! The Prophet ﷺ encouraged learning to ride.'],
    loot: [[I.APPLE, 4], [I.GOLD_INGOT, 1], [B.LANTERN, 2]],
    build(b, x, y, z) {
      y = Math.max(y, SEA + 1);
      foundation(b, x - 16, z - 18, x + 16, z + 13, y, B.DIRT);
      b.box(x - 16, y, z - 18, x + 16, y, z + 13, B.GRASS);
      b.box(x - 16, y + 1, z - 18, x + 16, y + 10, z + 13, B.AIR);
      // the riding track: a dirt ring round the paddock
      b.box(x - 14, y, z - 11, x + 14, y, z + 11, (X, _Y, Z) => (Math.abs(X - x) >= 10 || Math.abs(Z - z) >= 7 ? B.DIRT : null));
      // the paddock fence, with a gate on the south side
      for (let X = x - 9; X <= x + 9; X++) for (const Z of [z - 6, z + 6]) if (!(Z === z + 6 && Math.abs(X - x) <= 1)) b.stamp(X, y + 1, Z, (X - x) % 3 === 0 ? B.OAK_LOG : B.PLANKS);
      for (let Z = z - 6; Z <= z + 6; Z++) for (const X of [x - 9, x + 9]) b.stamp(X, y + 1, Z, (Z - z) % 3 === 0 ? B.OAK_LOG : B.PLANKS);
      // a water trough and hay in the paddock
      b.box(x + 4, y + 1, z - 3, x + 6, y + 1, z - 3, B.WATER); b.box(x + 3, y + 1, z - 4, x + 7, y + 1, z - 4, B.PLANKS); b.box(x + 3, y + 1, z - 2, x + 7, y + 1, z - 2, B.PLANKS);
      b.stamp(x + 3, y + 1, z - 3, B.PLANKS); b.stamp(x + 7, y + 1, z - 3, B.PLANKS);
      b.box(x - 6, y + 1, z - 4, x - 5, y + 2, z - 3, B.SANDSTONE);
      // the red barn to the north, door facing the track
      b.box(x - 6, y + 1, z - 17, x + 6, y + 5, z - 13, (X, Y, Z) => {
        const wall = X === x - 6 || X === x + 6 || Z === z - 17 || Z === z - 13;
        if (!wall) return B.AIR;
        if (Z === z - 13 && Math.abs(X - x) <= 1 && Y <= y + 3) return B.AIR;
        return Y === y + 5 ? B.WOOL_WHITE : B.WOOL_RED;
      });
      b.box(x - 7, y + 6, z - 18, x + 7, y + 6, z - 12, B.PLANKS);
      b.box(x - 5, y + 7, z - 17, x + 5, y + 7, z - 13, B.PLANKS);
      b.stamp(x - 7, y + 1, z + 3, B.CHEST);
      for (const [lx, lz] of [[x - 15, z + 12], [x + 15, z + 12], [x - 15, z - 12], [x + 15, z - 12]]) { b.box(lx, y + 1, lz, lx, y + 3, lz, B.OAK_LOG); b.stamp(lx, y + 4, lz, B.LANTERN); }
      return { y: y + 1, at: { paddock: [x + 0.5, y + 1, z + 0.5], track: [x + 0.5, y + 1, z + 0.5], gate: [x + 0.5, y + 1, z + 8.5], entry: [x + 0.5, y + 1, z + 9.5] } };
    },
  },
  {
    // an ice rink in the snow, with a ticket booth that rents and sells skates
    id: 'ice_rink', icon: '⛸️', name: ['Arena Seluncur Es', 'The Ice Rink'], biomes: [Biome.SNOWY], relaxed: [Biome.SNOWY, Biome.MOUNTAIN, Biome.FOREST, Biome.MEADOW], dist: [70, 320], r: 14, loose: true, clear: 12,
    ok: c => c.h > SEA && c.h < SEA + 18,
    hint: ['Di tempat bersalju ada arena seluncur es dengan loket tiket. Sewa sepatu es dan meluncurlah!', 'In the snow there’s an ice rink with a ticket booth. Rent some skates and glide!'],
    fact: ['Di loket 🎟️ kamu bisa menyewa sepatu es (10 koin) atau membelinya (60 koin). Meluncur di es itu licin — dorong pelan-pelan, lalu meluncur. Kumpulkan kepingan salju ❄️! Subhanallah, air bisa membeku jadi es yang keras.', 'At the 🎟️ booth you can rent skates (10 coins) or buy them (60 coins). Ice is slippery — push gently, then glide. Collect the snowflakes ❄️! Subhanallah, water can freeze into hard ice.'],
    loot: [[I.GOLD_INGOT, 1], [B.LANTERN, 3], [I.APPLE, 2]],
    build(b, x, y, z) {
      y = Math.max(y, SEA + 1);
      foundation(b, x - 12, z - 10, x + 12, z + 12, y, B.DIRT);
      b.box(x - 12, y, z - 10, x + 12, y, z + 12, B.SNOW_GRASS);
      b.box(x - 12, y + 1, z - 10, x + 12, y + 9, z + 12, B.AIR);
      // the ice, and low boards round it with a gap by the booth
      b.box(x - 9, y, z - 7, x + 9, y, z + 6, B.ICE);
      b.box(x - 10, y + 1, z - 8, x + 10, y + 1, z + 7, (X, _Y, Z) => {
        const edge = X === x - 10 || X === x + 10 || Z === z - 8 || Z === z + 7;
        if (!edge || (Z === z + 7 && Math.abs(X - x) <= 1)) return null;
        return (X + Z) % 2 === 0 ? B.WOOL_WHITE : B.WOOL_BLUE;
      });
      // the ticket booth: a little hut with a window
      b.box(x - 3, y + 1, z + 9, x + 3, y + 3, z + 11, (X, Y, Z) => {
        const wall = X === x - 3 || X === x + 3 || Z === z + 9 || Z === z + 11;
        if (!wall) return B.AIR;
        if (Z === z + 9 && Y === y + 2 && Math.abs(X - x) <= 1) return B.GLASS;
        return B.PLANKS;
      });
      b.box(x - 4, y + 4, z + 8, x + 4, y + 4, z + 12, B.WOOL_RED);
      b.box(x - 1, y + 1, z + 8, x + 1, y + 1, z + 8, B.PLANKS);
      b.stamp(x + 5, y + 1, z + 10, B.CHEST);
      for (const [lx, lz] of [[x - 11, z - 9], [x + 11, z - 9], [x - 11, z + 8], [x + 11, z + 8]]) { b.box(lx, y + 1, lz, lx, y + 4, lz, B.PINE_LOG); b.stamp(lx, y + 5, lz, B.LANTERN); }
      return { y: y + 1, at: { rink: [x + 0.5, y + 1, z - 0.5], booth: [x + 0.5, y + 1, z + 7.3], entry: [x + 0.5, y + 1, z + 7.5] } };
    },
  },
  {
    // the Snow track: a round circuit in the snow with icy bends, ice arches, pine trees and snowmen
    id: 'snow_track', icon: '❄️', name: ['Sirkuit Salju', 'The Snow Track'], biomes: [Biome.SNOWY], relaxed: [Biome.SNOWY, Biome.MOUNTAIN, Biome.FOREST, Biome.MEADOW], dist: [100, 340], r: 26, loose: true, clear: 34,
    ok: c => c.h > SEA + 1 && c.h < SEA + 18,
    hint: ['Di tempat bersalju ada sirkuit balap es! Tikungannya licin — siap meluncur?', 'In the snow there’s an icy race track! The bends are slippery — ready to slide?'],
    fact: ['Di Sirkuit Salju, es di tikungan membuat gokart meluncur: belok lebih awal ya! Ambil kotak ❓ untuk kejutan: roket 🚀, bintang ⭐, gelembung 🫧, magnet 🧲 atau kulit pisang 🍌. Subhanallah, salju adalah air yang membeku menjadi kristal yang indah.', 'On the Snow Track the ice on the bends makes your kart slide: turn a little early! Grab the ❓ boxes for a surprise: a rocket 🚀, a star ⭐, a bubble 🫧, a magnet 🧲 or a banana peel 🍌. Subhanallah, snow is water frozen into beautiful crystals.'],
    loot: [[I.GOLD_INGOT, 1], [B.LANTERN, 2], [I.APPLE, 3]],
    build(b, x, y, z) { return buildCircuit(b, x, y, z, TRACKS.snow); },
  },
  {
    // the Desert track: long straights through the dunes, soft sand on the bends, cacti, palms and a little pyramid
    id: 'desert_track', icon: '🌵', name: ['Sirkuit Gurun', 'The Desert Track'], biomes: [Biome.DESERT], relaxed: [Biome.DESERT, Biome.BEACH, Biome.MEADOW], dist: [100, 340], r: 30, loose: true, clear: 38,
    ok: c => c.h > SEA + 1 && c.h < SEA + 16,
    hint: ['Di gurun ada sirkuit balap dengan lintasan lurus yang panjang dan piramida kecil. Awas pasir di tikungan!', 'In the desert there’s a race track with long straights and a little pyramid. Watch out for the sand on the bends!'],
    fact: ['Di Sirkuit Gurun, pasir di tikungan membuat gokart melambat, dan bola rumput kering menggelinding melintasi jalan. Gelembung 🫧 dan bintang ⭐ melindungimu! Unta bisa berjalan berhari-hari di gurun tanpa minum — Allah menciptakannya dengan sangat hebat.', 'On the Desert Track the sand on the bends slows your kart, and tumbleweeds roll across the road. A bubble 🫧 or a star ⭐ keeps you safe! Camels can walk for days in the desert without drinking — Allah made them wonderfully.'],
    loot: [[I.GOLD_INGOT, 1], [B.LANTERN, 2], [I.APPLE, 3]],
    build(b, x, y, z) { return buildCircuit(b, x, y, z, TRACKS.desert); },
  },
  {
    // a mini football stadium: a striped pitch with all its lines, two goals, stands on both sides,
    // floodlights and a scoreboard (the nets, the ball and the score are drawn by the game)
    id: 'stadium', icon: '🏟️', name: ['Stadion Mini', 'The Mini Stadium'], biomes: [Biome.MEADOW, Biome.BEACH, Biome.FOREST], relaxed: [Biome.MEADOW, Biome.BEACH, Biome.FOREST, Biome.DESERT, Biome.SNOWY], dist: [70, 260], r: 24, loose: true, clear: 24,
    ok: c => c.h > SEA + 1 && c.h < SEA + 16,
    hint: ['Ada stadion sepak bola mini dengan tribun dan lampu sorot. Ayo adu penalti dengan Baby Mo — jadi penendang atau kiper!', 'There’s a mini football stadium with stands and floodlights. Let’s have a penalty shootout with Baby Mo — be the kicker or the goalkeeper!'],
    fact: ['Di Stadion Mini kamu bisa belajar penalti dari Baby Mo, menendang, menjadi kiper, adu penalti, dan menonton Baby Mo menggiring bola. Satu tim sepak bola punya 11 pemain di lapangan. Ucapkan Bismillah sebelum bermain dan Alhamdulillah sesudahnya!', 'At the Mini Stadium you can learn penalties from Baby Mo, take kicks, be the goalkeeper, play a shootout, and watch Baby Mo dribble. A football team has 11 players on the pitch. Say Bismillah before you play and Alhamdulillah after!'],
    loot: [[I.GOLD_INGOT, 1], [B.LANTERN, 2], [I.APPLE, 3]],
    build(b, x, y, z) {
      y = Math.max(y, SEA + 1);
      const HX = 12, HZ = 18; // half the pitch: 24 wide, 36 long (the goals at the north and south ends)
      foundation(b, x - HX - 7, z - HZ - 5, x + HX + 7, z + HZ + 5, y, B.DIRT);
      b.box(x - HX - 7, y, z - HZ - 5, x + HX + 7, y, z + HZ + 5, B.GRASS);
      b.box(x - HX - 7, y + 1, z - HZ - 5, x + HX + 7, y + 12, z + HZ + 5, B.AIR);
      // the pitch: mown stripes and white lines
      b.box(x - HX, y, z - HZ, x + HX, y, z + HZ, (X, _Y, Z) => {
        const dx = X - x, dz = Z - z, ax = Math.abs(dx), az = Math.abs(dz);
        const line =
          ax === HX || az === HZ || dz === 0 ||                                   // touchlines, goal lines, halfway line
          Math.abs(Math.hypot(dx, dz) - 4) < 0.5 ||                               // centre circle
          (az >= HZ - 9 && ax === 7) || (az === HZ - 9 && ax <= 7) ||             // penalty boxes
          (az >= HZ - 3 && ax === 4) || (az === HZ - 3 && ax <= 4) ||             // goal boxes
          (ax === 0 && (az === HZ - 7 || az === 0));                              // penalty spots and the centre spot
        if (line) return B.WOOL_WHITE;
        return Math.floor((dz + HZ) / 3) % 2 === 0 ? B.WOOL_GREEN : B.GRASS;
      });
      // the goals: white posts and crossbar on each goal line (5 wide, 3 high inside)
      for (const gz of [z - HZ, z + HZ]) {
        for (const px of [x - 3, x + 3]) b.box(px, y + 1, gz, px, y + 3, gz, B.WOOL_WHITE);
        b.box(x - 3, y + 4, gz, x + 3, y + 4, gz, B.WOOL_WHITE);
      }
      // stands on both long sides: four steps of red and blue seats (gaps in the middle to walk in)
      for (const side of [-1, 1]) for (let k = 0; k < 4; k++) {
        const X = x + side * (HX + 2 + k), seat = side < 0 ? B.WOOL_RED : B.WOOL_BLUE;
        b.box(X, y + 1, z - HZ + 2, X, y + 1 + k, z - 2, (_X, Y) => (Y === y + 1 + k ? seat : B.PLANKS));
        b.box(X, y + 1, z + 2, X, y + 1 + k, z + HZ - 2, (_X, Y) => (Y === y + 1 + k ? seat : B.PLANKS));
      }
      // floodlights at the four corners
      for (const [lx, lz] of [[x - HX - 4, z - HZ - 3], [x + HX + 4, z - HZ - 3], [x - HX - 4, z + HZ + 3], [x + HX + 4, z + HZ + 3]]) {
        b.box(lx, y + 1, lz, lx, y + 8, lz, B.BASALT);
        b.box(lx - 1, y + 9, lz, lx + 1, y + 9, lz, B.LANTERN);
      }
      // the scoreboard wall behind the south goal, corner flags, and a chest by the dugout
      b.box(x - 5, y + 2, z + HZ + 4, x + 5, y + 5, z + HZ + 4, B.BASALT);
      b.box(x - 5, y + 1, z + HZ + 4, x + 5, y + 1, z + HZ + 4, B.PLANKS);
      for (const [fx, fz] of [[x - HX, z - HZ], [x + HX, z - HZ], [x - HX, z + HZ], [x + HX, z + HZ]]) { b.stamp(fx, y + 1, fz, B.OAK_LOG); b.stamp(fx, y + 2, fz, B.WOOL_YELLOW); }
      b.stamp(x - HX - 1, y + 1, z, B.CHEST);
      b.box(x - HX - 1, y + 1, z + 3, x - HX - 1, y + 1, z + 6, B.PLANKS);
      return {
        y: y + 1,
        at: {
          centre: [x + 0.5, y + 1, z + 0.5],
          goal: [x + 0.5, y + 1, z - HZ + 0.5], spot: [x + 0.5, y + 1, z - HZ + 7.5],
          board: [x + 0.5, y + 3.5, z + HZ + 3.45],
          stands: [x + 0.5, y + 1, z + 0.5],
          entry: [x + 0.5, y + 1, z + 1.5],
        },
      };
    },
  },
  {
    // Kota Langit (Sky City): tall towers close together for the Spider Warrior's web — swing from roof to roof,
    // climb any tower, fly through the golden rings between them. Towers are hollow shells with a solid roof
    // (climbing and the web only need the outside), so the city stays light for the world to load.
    id: 'sky_city', icon: '🏙️', name: ['Kota Langit', 'Sky City'], biomes: [Biome.MEADOW, Biome.DESERT, Biome.BEACH], relaxed: [Biome.MEADOW, Biome.DESERT, Biome.BEACH, Biome.FOREST, Biome.SNOWY], dist: [90, 300], r: 34, loose: true, clear: 34,
    ok: c => c.h > SEA + 1 && c.h < SEA + 14,
    hint: ['Ada kota dengan gedung-gedung tinggi menjulang ke langit. Pakai baju Pendekar Laba-laba dan berayunlah dengan jaring dari gedung ke gedung!', 'There’s a city of tall towers reaching for the sky. Wear the Spider Warrior suit and swing with your web from tower to tower!'],
    fact: ['Di Kota Langit, gedung-gedungnya berdekatan: tembakkan jaring 🕸️ ke gedung berikutnya, berayun, lalu lepaskan di udara! Terbang melewati cincin emas untuk mendapat bintang. Gedung tertinggi di dunia ada di Dubai, lebih dari 800 meter. Ingat, di atas sana tetap ucapkan Bismillah!', 'In Sky City the towers stand close together: shoot your web 🕸️ at the next tower, swing, and let go in mid-air! Fly through the golden rings for stars. The world’s tallest building is in Dubai, more than 800 metres high. Up there too, remember to say Bismillah!'],
    loot: [[I.GOLD_INGOT, 2], [B.LANTERN, 4], [I.APPLE, 3]],
    build(b, x, y, z) {
      y = Math.max(y, SEA + 1);
      const R = 30, top = H - 3;
      foundation(b, x - R, z - R, x + R, z + R, y, B.DIRT);
      // streets every 14 blocks (between the towers), pavements elsewhere; a marble square in the middle
      b.box(x - R, y, z - R, x + R, y, z + R, (X, _Y, Z) => {
        const dx = X - x, dz = Z - z;
        if (Math.abs(dx) <= 6 && Math.abs(dz) <= 6) return (Math.abs(dx) + Math.abs(dz)) % 4 === 0 ? B.MOSAIC : B.MARBLE;
        const road = (v: number) => [0, 14, -14, 28, -28].some(l => Math.abs(v - l) <= 1);
        return road(dx) || road(dz) ? B.COBBLE : B.STONE;
      });
      b.box(x - R, y + 1, z - R, x + R, y + 6, z + R, B.AIR); // (bumps and trees out of the way at street level)
      // 12 towers on a 4×4 grid (the middle four are the square)
      const C = [-21, -7, 7, 21], HTS = [22, 30, 38, 26, 34, 44, 28, 40, 24, 36, 32, 46];
      const SKIN = [B.BRICK, B.MARBLE, B.SANDSTONE, B.STONE, B.WOOL_BLUE, B.WOOL_WHITE, B.BRICK, B.MARBLE, B.WOOL_YELLOW, B.STONE, B.SANDSTONE, B.WOOL_BLUE];
      const towers: { cx: number; cz: number; h: number }[] = [];
      let n = 0;
      for (const ox of C) for (const oz of C) {
        if (Math.abs(ox) === 7 && Math.abs(oz) === 7) continue;
        const cx = x + ox, cz = z + oz, h = Math.min(HTS[n], top - y - 2), skin = SKIN[n], hw = 4;
        const x0 = cx - hw, x1 = cx + hw - 1, z0 = cz - hw, z1 = cz + hw - 1, yt = y + h;
        // the walls: the tower's colour, windows (glass) in rows, a lit band (lanterns) every eighth floor
        for (let Y = y + 1; Y <= yt; Y++) for (let X = x0; X <= x1; X++) for (let Z = z0; Z <= z1; Z++) {
          const edge = X === x0 || X === x1 || Z === z0 || Z === z1; if (!edge) continue;
          const corner = (X === x0 || X === x1) && (Z === z0 || Z === z1), fl = Y - y;
          const along = X === x0 || X === x1 ? Z : X;
          let id = skin;
          if (!corner && fl % 8 === 0) id = B.LANTERN;
          else if (!corner && fl % 2 === 0 && (along - (X === x0 || X === x1 ? z0 : x0)) % 2 === 1) id = B.GLASS;
          b.stamp(X, Y, Z, id);
        }
        b.box(x0, yt + 1, z0, x1, yt + 1, z1, B.COBBLE); // the roof
        for (const [px, pz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) b.stamp(px, yt + 2, pz, B.LANTERN);
        // something on every roof: a little fruit garden, glowing mushrooms, or a water tower
        const kind = n % 3, ry = yt + 2;
        if (kind === 0) {
          b.box(cx - 2, yt + 1, cz - 2, cx + 1, yt + 1, cz + 1, B.GRASS);
          for (let k = 0; k < 3; k++) b.stamp(cx - 1, ry + k, cz - 1, B.OAK_LOG);
          b.box(cx - 3, ry + 3, cz - 3, cx + 1, ry + 3, cz + 1, (X, _Y, Z) => (Math.abs(X - cx + 1) + Math.abs(Z - cz + 1) <= 3 ? B.OAK_LEAVES : null));
          for (const [fx, fz] of [[cx - 3, cz - 1], [cx + 1, cz - 1], [cx - 1, cz - 3], [cx - 1, cz + 1]]) b.stamp(fx, ry + 2, fz, n % 2 ? B.FRUIT_MANGO : B.FRUIT_APPLE);
        } else if (kind === 1) {
          for (const [mx, mz] of [[cx - 2, cz - 2], [cx + 1, cz - 2], [cx - 2, cz + 1], [cx + 1, cz + 1], [cx, cz]]) b.stamp(mx, ry, mz, B.GLOW_MUSHROOM);
        } else {
          for (const [lx, lz] of [[cx - 1, cz - 1], [cx, cz - 1], [cx - 1, cz], [cx, cz]]) b.box(lx, ry, lz, lx, ry + 1, lz, B.PLANKS);
          b.box(cx - 2, ry + 2, cz - 2, cx + 1, ry + 4, cz + 1, (X, Y, Z) => (Y === ry + 4 || X === cx - 2 || X === cx + 1 || Z === cz - 2 || Z === cz + 1 ? B.PLANKS : null));
        }
        towers.push({ cx, cz, h });
        n++;
      }
      // street lamps at the crossings
      for (const lx of [-14, 0, 14]) for (const lz of [-14, 14, 28, -28]) {
        if (Math.abs(lx) <= 6 && Math.abs(lz) <= 6) continue;
        const X = x + lx + 2, Z = z + lz + 2; b.box(X, y + 1, Z, X, y + 3, Z, B.BASALT); b.stamp(X, y + 4, Z, B.LANTERN);
      }
      // the square: a small masjid with a dome and a tall minaret
      b.box(x - 3, y + 1, z - 5, x + 3, y + 4, z - 1, (X, Y, Z) => (X === x - 3 || X === x + 3 || Z === z - 5 || Z === z - 1 ? (Y === y + 3 && (X === x || Z === z - 3) ? B.GLASS : B.MARBLE) : B.AIR));
      b.box(x - 1, y + 1, z - 1, x + 1, y + 2, z - 1, B.AIR); // the door
      b.box(x - 3, y + 5, z - 5, x + 3, y + 5, z - 1, B.MARBLE);
      for (let dy = 0; dy <= 3; dy++) { const r = 3 - dy; b.box(x - r, y + 6 + dy, z - 3 - r, x + r, y + 6 + dy, z - 3 + r, dy === 3 ? B.GOLD_TILE : B.MOSAIC); }
      b.box(x + 5, y + 1, z - 5, x + 5, y + 16, z - 5, (_X, Y) => (Y % 5 === 0 ? B.GOLD_TILE : B.MARBLE));
      b.stamp(x + 5, y + 17, z - 5, B.LANTERN);
      // a bench, flowers and the treasure chest
      b.box(x - 4, y + 1, z + 4, x - 1, y + 1, z + 4, B.PLANKS);
      for (const [fx, fz] of [[x + 2, z + 3], [x + 3, z + 5], [x - 5, z + 2]]) b.stamp(fx, y + 1, fz, B.FLOWER_RED);
      b.stamp(x + 4, y + 1, z + 4, B.CHEST);
      // the golden rings: one between each pair of towers next to each other round the city, at a height
      // both can reach with the web (most of the lower tower), in order round the loop
      const loop = [[-21, -21], [-7, -21], [7, -21], [21, -21], [21, -7], [21, 7], [21, 21], [7, 21], [-7, 21], [-21, 21], [-21, 7], [-21, -7]];
      const at: Record<string, [number, number, number]> = { centre: [x + 0.5, y + 1, z + 0.5], entry: [x + 0.5, y + 1, z + R - 1.5], square: [x + 0.5, y + 1, z + 3.5] };
      // a spot on every roof (by the corner, clear of its garden or water tower) where someone stands and waves
      towers.forEach((t, k) => { at['roof' + k] = [t.cx + 2.5, y + t.h + 2, t.cz + 2.5]; });
      const hOf = (ox: number, oz: number) => towers.find(t => t.cx === x + ox && t.cz === z + oz)?.h ?? 20;
      loop.forEach(([ax, az], k) => {
        const [bx, bz] = loop[(k + 1) % loop.length];
        const h = Math.min(hOf(ax, az), hOf(bx, bz));
        at['ring' + k] = [x + (ax + bx) / 2 + 0.5, y + Math.round(h * 0.6) + 0.5, z + (az + bz) / 2 + 0.5];
      });
      return { y: y + 1, at };
    },
  },
  {
    // a shallow turquoise lagoon (snorkelling: seagrass, little corals, seahorses, clownfish, starfish, a turtle),
    // a deeper ring round it where the dolphins play, and the Dive Shop: a water hut on stilts at the end of a jetty
    id: 'lagoon', icon: '🤿', name: ['Laguna Snorkel', 'The Snorkel Lagoon'], biomes: [Biome.BEACH, Biome.OCEAN], dist: [50, 240], r: 16, loose: true, clear: 6,
    ok: c => c.h >= SEA - 6 && c.h <= SEA + 2,
    hint: ['Ada laguna biru jernih dengan pondok di atas air. Di sana kamu bisa membeli snorkel dan kaki katak, lalu berenang bersama lumba-lumba!', 'There’s a clear blue lagoon with a hut over the water. Get a snorkel and flippers there, then swim with the dolphins!'],
    fact: ['Laguna adalah laut dangkal yang tenang. Pakai snorkel supaya bisa bernapas sambil melihat ke bawah air! Allah menjadikan laut agar kita bisa “memakan daging yang segar dan mengeluarkan perhiasan” (QS An-Nahl: 14).', 'A lagoon is calm, shallow sea. With a snorkel you can breathe while you look under the water! Allah made the sea so we can “eat fresh meat from it and bring out ornaments to wear” (An-Nahl 16:14).'],
    loot: [[I.PEARL, 3], [B.CORAL_PINK, 6], [I.GOLDEN_FISH, 1]],
    build(b, x, _y, z) {
      const fl = SEA - 3, deep = SEA - 7, R = 11, RO = 18;
      const corals = [B.CORAL_PINK, B.CORAL_ORANGE, B.CORAL_PURPLE];
      const jetty = (X: number, Z: number) => Math.abs(X - x) <= 4 && Z <= z - R + 5;
      for (let dx = -RO; dx <= RO; dx++) for (let dz = -RO; dz <= RO; dz++) {
        const d = Math.hypot(dx, dz); if (d > RO + 0.5) continue;
        const X = x + dx, Z = z + dz, h = b.column(X, Z).h;
        // the lagoon, a gentle slope down into the deep ring, and its rim blending into the sea floor or the beach
        const floor = d <= R ? fl : d <= R + 2 ? Math.round(fl - (d - R) * 2) : d <= RO - 1.5 ? deep : Math.max(deep, Math.min(h, SEA - 2));
        for (let yy = Math.min(h, floor) - 3; yy < floor; yy++) b.stamp(X, yy, Z, B.SAND);
        b.stamp(X, floor, Z, B.SAND);
        for (let yy = floor + 1; yy <= SEA; yy++) b.stamp(X, yy, Z, B.WATER);
        if (h > SEA) b.box(X, SEA + 1, Z, X, Math.min(h + 2, SEA + 12), Z, B.AIR);
        if (jetty(X, Z) && d <= R + 1) continue;
        const r = hash3(X, 11, Z, 41);
        if (d <= R - 1) {
          // a meadow of seagrass (where the seahorses hold on), with little coral heads and clams
          if (r < 0.07) { const n = 1 + Math.floor(r * 30) % 2; for (let k = 1; k <= n; k++) b.stamp(X, floor + k, Z, corals[Math.floor(hash3(X, 12, Z, 3) * 3)]); }
          else if (r < 0.13) b.stamp(X, floor + 1, Z, B.CORAL_FAN);
          else if (r < 0.42) b.stamp(X, floor + 1, Z, B.SEA_GRASS);
          else if (r < 0.44) b.stamp(X, floor, Z, B.CLAM);
        } else if (d > R + 2 && d <= RO - 1.5) {
          if (r < 0.05) { const n = 1 + Math.floor(r * 60) % 3; for (let k = 1; k <= n; k++) b.stamp(X, floor + k, Z, corals[Math.floor(hash3(X, 13, Z, 3) * 3)]); }
          else if (r < 0.12) b.stamp(X, floor + 1, Z, B.SEA_GRASS);
        }
      }
      // the jetty from the beach to the hut (planks on posts), and the water hut: walls, windows, a leafy roof
      const top = SEA + 1, hz = z - R + 1;
      for (let Z = z - RO - 3; Z <= hz - 3; Z++) for (const X of [x, x + 1]) {
        b.stamp(X, top, Z, B.PLANKS);
        if ((Z - z) % 3 === 0) for (let yy = top - 1; yy > Math.max(deep - 1, b.column(X, Z).h); yy--) b.stamp(X, yy, Z, B.OAK_LOG);
      }
      b.box(x - 3, top, hz - 3, x + 4, top, hz + 3, B.PLANKS);
      for (const [X, Z] of [[x - 3, hz - 3], [x + 4, hz - 3], [x - 3, hz + 3], [x + 4, hz + 3]]) for (let yy = fl + 1; yy < top; yy++) b.stamp(X, yy, Z, B.PALM_LOG);
      // walls on three sides; the front (towards the lagoon) is open with a counter
      for (let yy = top + 1; yy <= top + 3; yy++) {
        // (with a doorway where the jetty comes in)
        for (let X = x - 3; X <= x + 4; X++) b.stamp(X, yy, hz - 3, yy < top + 3 && (X === x || X === x + 1) ? B.AIR : yy === top + 2 && X > x - 2 && X < x + 3 ? B.GLASS : B.PLANKS);
        for (let Z = hz - 2; Z <= hz + 1; Z++) { b.stamp(x - 3, yy, Z, yy === top + 2 && Z === hz - 1 ? B.GLASS : B.PLANKS); b.stamp(x + 4, yy, Z, yy === top + 2 && Z === hz - 1 ? B.GLASS : B.PLANKS); }
        b.stamp(x - 3, yy, hz + 3, B.PALM_LOG); b.stamp(x + 4, yy, hz + 3, B.PALM_LOG);
      }
      b.box(x - 4, top + 4, hz - 4, x + 5, top + 4, hz + 4, B.PALM_LEAVES);
      b.box(x - 2, top + 5, hz - 2, x + 3, top + 5, hz + 2, B.PALM_LEAVES);
      b.stamp(x - 2, top + 1, hz - 2, B.LANTERN); b.stamp(x + 3, top + 1, hz - 2, B.LANTERN);
      // the dive flag on the roof (red with a white stripe) and a striped awning over the counter
      for (let yy = top + 5; yy <= top + 7; yy++) b.stamp(x + 4, yy, hz + 3, B.OAK_LOG);
      b.stamp(x + 3, top + 7, hz + 3, B.WOOL_RED); b.stamp(x + 2, top + 7, hz + 3, B.WOOL_WHITE); b.stamp(x + 3, top + 6, hz + 3, B.WOOL_WHITE); b.stamp(x + 2, top + 6, hz + 3, B.WOOL_RED);
      for (let X = x - 3; X <= x + 4; X++) b.stamp(X, top + 3, hz + 3, X % 2 ? B.WOOL_BLUE : B.WOOL_WHITE);
      // steps down into the water from the platform
      b.stamp(x - 2, top - 1, hz + 4, B.PLANKS); b.stamp(x - 1, top - 1, hz + 4, B.PLANKS);
      // a treasure chest among the seagrass
      b.stamp(x + 5, fl + 1, z + 4, B.CHEST);
      return {
        y: SEA + 1,
        at: { entry: [x + 0.5, top + 1, hz - 1.5], shop: [x + 0.5, top + 1, hz + 1.5], centre: [x + 0.5, fl + 1, z + 0.5], ring: [x + 0.5, deep + 3, z + 0.5] },
      };
    },
  },
  {
    // the Deep Dive Site (Full BabyMo Craft): a reef on the open sea round a deep blue hole with a shipwreck at the
    // bottom; manta rays, a whale shark, an octopus, jellyfish, a turtle and a shining school of fish
    id: 'dive_site', icon: '🐙', name: ['Tempat Menyelam', 'The Deep Dive Site'], biomes: [Biome.OCEAN], relaxed: [Biome.OCEAN, Biome.BEACH], dist: [70, 320], far: 640, r: 18, clear: 6,
    ok: c => c.h <= SEA - 6,
    hint: ['Jauh di laut ada sebuah lubang biru yang dalam, dengan kapal karam di dasarnya. Bawa tabung udara dan menyelamlah!', 'Far out at sea is a deep blue hole with a shipwreck at the bottom. Take an air tank and dive!'],
    fact: ['Pari manta bisa selebar 7 meter, dan hiu paus adalah ikan terbesar di dunia, tapi ia hanya makan plankton kecil! “Dan Dialah yang menundukkan lautan” (QS An-Nahl: 14).', 'A manta ray can be 7 metres wide, and the whale shark is the biggest fish in the world, yet it only eats tiny plankton! “And it is He who made the sea of service to you” (An-Nahl 16:14).'],
    loot: [[I.GOLD_INGOT, 3], [I.PEARL, 4], [I.CRYSTAL, 2]],
    build(b, x, _y, z) {
      const fl = SEA - 9, bottom = SEA - 30, HR = 6.5, R = 17;
      const corals = [B.CORAL_PINK, B.CORAL_ORANGE, B.CORAL_PURPLE];
      for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
        const d = Math.hypot(dx, dz); if (d > R + 0.5) continue;
        const X = x + dx, Z = z + dz, h = b.column(X, Z).h;
        if (d < HR) {
          // the blue hole: straight down to a sandy bottom
          b.box(X, bottom - 3, Z, X, bottom - 1, Z, B.STONE);
          b.stamp(X, bottom, Z, B.SAND);
          for (let yy = bottom + 1; yy <= SEA; yy++) b.stamp(X, yy, Z, B.WATER);
          continue;
        }
        const floor = d <= R - 2 ? fl : Math.max(fl, Math.min(h, SEA - 4));
        if (d < HR + 2) {
          // its wall, bright with coral all the way down
          for (let yy = bottom - 3; yy <= floor; yy++) b.stamp(X, yy, Z, d < HR + 1 && hash3(X, yy, Z, 77) < 0.45 ? corals[Math.floor(hash3(X, yy, Z, 78) * 3)] : B.STONE);
        } else {
          for (let yy = Math.min(h, floor) - 3; yy < floor; yy++) b.stamp(X, yy, Z, B.SAND);
          b.stamp(X, floor, Z, B.SAND);
        }
        for (let yy = floor + 1; yy <= SEA; yy++) b.stamp(X, yy, Z, B.WATER);
        if (h > SEA) b.box(X, SEA + 1, Z, X, Math.min(h + 2, SEA + 12), Z, B.AIR);
        if (d < HR + 2 || d > R - 1) continue;
        // the reef round the hole: tall corals, fans, seagrass and clams
        const r = hash3(X, 21, Z, 61);
        if (r < 0.14) { const n = 1 + Math.floor(r * 40) % 4; for (let k = 1; k <= n; k++) b.stamp(X, floor + k, Z, corals[Math.floor(hash3(X, 22, Z, 3) * 3)]); }
        else if (r < 0.26) b.stamp(X, floor + 1, Z, B.CORAL_FAN);
        else if (r < 0.4) b.stamp(X, floor + 1, Z, B.SEA_GRASS);
        else if (r < 0.43) b.stamp(X, floor, Z, B.CLAM);
      }
      // the shipwreck on the bottom: a broken wooden hull, a fallen mast, lanterns still glowing, and a chest
      const w0 = bottom + 1;
      for (let i = -4; i <= 4; i++) {
        const half = Math.abs(i) === 4 ? 0 : 1;
        for (let k = -half; k <= half; k++) b.stamp(x + i, w0, z + k, B.PLANKS);
        if (hash3(x + i, 5, z, 9) > 0.25) { b.stamp(x + i, w0 + 1, z - half - 1, B.PLANKS); b.stamp(x + i, w0 + 1, z + half + 1, B.PLANKS); }
        if (i < 2 && hash3(x + i, 6, z, 9) > 0.4) b.stamp(x + i, w0 + 2, z - half - 1, B.PLANKS);
      }
      for (let k = 0; k <= 4; k++) b.stamp(x - 1 + k, w0 + 1 + Math.floor(k / 2), z, B.OAK_LOG);
      b.stamp(x + 2, w0 + 1, z + 1, B.CHEST);
      b.stamp(x - 3, w0 + 1, z, B.LANTERN); b.stamp(x + 3, w0 + 2, z - 2, B.LANTERN); b.stamp(x - 1, w0 + 1, z + 1, B.LANTERN);
      // the dive boat platform at the surface by the hole, with the red-and-white dive flag
      const px = x + Math.ceil(HR) + 3, top = SEA + 1;
      b.box(px - 2, top, z - 2, px + 1, top, z + 1, B.PLANKS);
      for (const [X, Z] of [[px - 2, z - 2], [px + 1, z - 2], [px - 2, z + 1], [px + 1, z + 1]]) for (let yy = fl + 1; yy < top; yy++) b.stamp(X, yy, Z, B.OAK_LOG);
      for (let yy = top + 1; yy <= top + 4; yy++) b.stamp(px + 1, yy, z + 1, B.OAK_LOG);
      b.stamp(px, top + 4, z + 1, B.WOOL_RED); b.stamp(px - 1, top + 4, z + 1, B.WOOL_WHITE); b.stamp(px, top + 3, z + 1, B.WOOL_WHITE); b.stamp(px - 1, top + 3, z + 1, B.WOOL_RED);
      b.stamp(px - 2, top + 1, z - 2, B.LANTERN);
      return {
        y: SEA + 1,
        at: { entry: [px - 0.5, top + 1, z - 0.5], centre: [x + 0.5, fl + 1, z + 0.5], bottom: [x + 0.5, bottom + 1, z + 0.5], wreck: [x + 2.5, w0 + 1, z + 1.5] },
      };
    },
  },
  {
    // the Grand Circuit: the big race track, grown up. A long start straight under the gantry, a wide sweeper,
    // a tunnel through a grassy hill, the back straight with a jump over a stream (a glass bridge underneath),
    // the rainbow chicane, a banked bend, a waterfall beside the east straight, flags, and a grandstand.
    // (It's new ground, so the old track's spot is kept as 'race_track_v2' and nothing else in a world moves.)
    id: 'race_track', icon: '🏎️', name: ['Sirkuit Balap', 'The Race Track'], biomes: [Biome.MEADOW, Biome.DESERT, Biome.BEACH], relaxed: [Biome.MEADOW, Biome.DESERT, Biome.BEACH, Biome.FOREST, Biome.SNOWY], dist: [110, 380], r: 40, loose: true, clear: 62,
    ok: c => c.h > SEA + 1 && c.h < SEA + 14,
    hint: ['Ada Sirkuit Balap Besar: terowongan di dalam bukit, lompatan di atas sungai, tikungan miring dan air terjun! Ayo balapan gokart bersama Baby Mo!', 'There’s a Grand Circuit: a tunnel through a hill, a jump over a stream, a banked bend and a waterfall! Let’s race go-karts with Baby Mo!'],
    fact: ['Di sirkuit ini kamu bisa balapan gokart bersama Baby Mo dan empat pembalap. Ambil koin di lintasan dan berhitung: 2 tambah 1 sama dengan 3! Lewati panah kuning untuk melesat, dan tahan belokan untuk drift. Pembalap yang baik selalu sportif: menang bersyukur, kalah tetap tersenyum.', 'Here you can race go-karts with Baby Mo and four racers. Collect the coins on the track and add them up: 2 plus 1 makes 3! Drive over the yellow arrows to zoom, and hold a turn to drift. A good racer is a good sport: say Alhamdulillah when you win, and smile when you don’t.'],
    loot: [[I.GOLD_INGOT, 1], [B.LANTERN, 2], [I.APPLE, 3]],
    build(b, x, y, z) {
      y = Math.max(y, SEA + 1);
      const tk = TRACK_MAIN, { half: HALF, R, W } = tk, OUT = Math.ceil(R + W / 2 + 2), W2 = W / 2;
      const X0 = x - HALF - OUT - 3, X1 = x + HALF + OUT + 3, Z0 = z - OUT - 8, Z1 = z + OUT + 3;
      foundation(b, X0, Z0, X1, Z1, y, B.DIRT);
      b.box(X0, y, Z0, X1, y, Z1, B.GRASS);
      b.box(X0, y + 1, Z0, X1, y + 18, Z1, B.AIR);
      const at = (X: number, Z: number) => { const dx = X + 0.5 - x, dz = Z + 0.5 - z; return { k: tk.cellKind(dx, dz), lane: tk.laneOf(dx, dz), s: tk.progressOf(dx, dz) }; };
      const gap = (a: number, c: number) => { const d = Math.abs(a - c) % tk.LAP; return Math.min(d, tk.LAP - d); };
      // the stream: a strip across the back straight, from the north edge to a pond in the infield
      const SP = tk.pointAt(tk.stream!), sfx = Math.sin(SP.yaw), sfz = Math.cos(SP.yaw);
      const streamAt = (X: number, Z: number) => {
        const ex = X + 0.5 - (x + SP.x), ez = Z + 0.5 - (z + SP.z), along = ex * sfx + ez * sfz, side = ex * Math.sin(SP.yaw - Math.PI / 2) + ez * Math.cos(SP.yaw - Math.PI / 2);
        // (side > 0 is towards the infield: the karts go round clockwise, so the inside is on their right)
        // from a little spring just outside the wall, under the glass bridge, to a pond in the infield
        if (Math.abs(along) <= 2 && side > -(W2 + 4) && side < W2 + 12) return 'water';
        return Math.hypot(along, side - (W2 + 13)) < 4.5 || Math.hypot(along, side + W2 + 4.5) < 2.5 ? 'pond' : null;
      };
      // the track, its kerbs, the chequered start line, the boost pads; glass over the stream
      b.box(X0, y, Z0, X1, y, Z1, (X, _Y, Z) => {
        const c = at(X, Z), st = streamAt(X, Z);
        if (st && (c.k === 'track' || c.k === 'kerb')) return B.GLASS;
        if (st) return B.WATER;
        if (c.k === 'track') {
          if (Math.abs(c.s) < 1 || Math.abs(c.s - tk.LAP) < 1) return (X + Z) % 2 === 0 ? B.WOOL_WHITE : B.BASALT;
          if (onBoost(c.s, c.lane)) return B.GOLD_TILE;
          // the banked bend: red and white chevrons on its outer edge
          if (tk.bankAt(c.s) > 0.5 && c.lane > W2 - 2) return Math.floor(c.s / 2) % 2 ? B.WOOL_RED : B.WOOL_WHITE;
          return B.BASALT;
        }
        if (c.k === 'kerb') return Math.floor((X + Z) / 2) % 2 === 0 ? B.WOOL_RED : B.WOOL_WHITE;
        return null;
      });
      // under the stream: water and a sandy bed (and under the glass bridge)
      b.box(X0, y - 2, Z0, X1, y - 1, Z1, (X, Y, Z) => (streamAt(X, Z) ? (Y === y - 2 ? B.SAND : B.WATER) : null));
      // the tyre wall round the outside (glass railings over the stream, a gap by the grandstand to walk in);
      // on the banked bend it's a tall striped wall with flags on top
      b.box(X0, y + 1, Z0, X1, y + 3, Z1, (X, Y, Z) => {
        const c = at(X, Z); if (c.k !== 'wall') return null;
        if (streamAt(X, Z)) return Y === y + 1 ? B.GLASS : null;
        if (Z < z && Math.abs(X - x) <= 2 && c.s > tk.LAP * 0.3 && c.s < tk.LAP * 0.6) return null;
        const banked = tk.bankAt(c.s) > 0.2;
        if (Y > y + 1 && !banked) return null;
        return banked ? (Y === y + 3 ? B.WOOL_YELLOW : (Math.floor(c.s / 2) % 2 ? B.WOOL_RED : B.WOOL_WHITE)) : (X + Z) % 2 === 0 ? B.WOOL_RED : B.WOOL_WHITE;
      });
      // the tunnel: a grassy hill over the track with a stone tube through it, lanterns along the roof
      const T = tk.tunnel!, inT = (s: number, m: number) => s > T.s - m && s < T.s + T.len + m;
      /** the hill's height over the ground here (0: no hill) */
      const hill = (X: number, Z: number) => {
        const c = at(X, Z), a = Math.abs(c.lane);
        if (!inT(c.s, 7) || a > W2 + 13) return 0;
        // highest over the tunnel, sloping down at its ends and sides
        const ends = Math.min(c.s - (T.s - 7), T.s + T.len + 7 - c.s);
        return Math.max(0, Math.floor(Math.min(10, ends * 1.4, 10 - Math.max(0, a - W2 - 3) * 0.9)));
      };
      b.box(X0, y + 1, Z0, X1, y + 11, Z1, (X, Y, Z) => {
        const top = hill(X, Z); if (!top || Y > y + top) return null;
        const c = at(X, Z), a = Math.abs(c.lane);
        const inside = inT(c.s, 0.01) && a <= W2 + 1 && Y <= y + 5;
        if (inside) return null;
        if (a <= W2 + 1 && !inT(c.s, 0.01)) return null; // (the road in and out stays open)
        if (inT(c.s, 0.01) && a <= W2 + 2.5 && Y <= y + 6) return B.STONE; // the tunnel's walls and roof
        // the portals: stone faces round the openings
        if (a <= W2 + 3 && Y <= y + 7 && (Math.abs(c.s - T.s) < 1.2 || Math.abs(c.s - T.s - T.len) < 1.2)) return Y === y + 7 ? B.GOLD_TILE : B.STONE;
        return Y === y + top ? B.GRASS : B.DIRT;
      });
      for (let d = 2; d < T.len - 1; d += 4) { const p = tk.pointAt(T.s + d); b.stamp(Math.floor(x + p.x), y + 5, Math.floor(z + p.z), B.LANTERN); }
      for (const e of [T.s - 0.5, T.s + T.len + 0.5]) for (const sd of [-1, 1]) { const p = tk.pointAt(e, sd * (W2 + 2.5)); b.stamp(Math.floor(x + p.x), y + 6, Math.floor(z + p.z), B.LANTERN); }
      // trees and flowers on the hill
      for (let d = 3; d < T.len; d += 7) for (const sd of [-1, 1]) {
        const p = tk.pointAt(T.s + d, sd * (W2 + 7)), px = Math.floor(x + p.x), pz = Math.floor(z + p.z);
        const top = y + hill(px, pz);
        if (top > y + 3) { b.box(px, top + 1, pz, px, top + 3, pz, B.OAK_LOG); b.box(px - 1, top + 3, pz - 1, px + 1, top + 4, pz + 1, (X, Y, Z) => (X === px && Z === pz && Y === top + 3 ? null : B.OAK_LEAVES)); }
        const f = tk.pointAt(T.s + d + 3, sd * (W2 + 5)), fx = Math.floor(x + f.x), fz = Math.floor(z + f.z);
        const ft = y + hill(fx, fz);
        if (ft > y + 1) b.stamp(fx, ft + 1, fz, [B.FLOWER_RED, B.FLOWER_YELLOW, B.FLOWER_BLUE][d % 3]);
      }
      // the waterfall beside the east straight: a stone cliff, the water falling down its face into a pool
      const F = tk.pointAt(tk.falls!), ffx = Math.sin(F.yaw), ffz = Math.cos(F.yaw), ox = Math.sin(F.yaw + Math.PI / 2), oz = Math.cos(F.yaw + Math.PI / 2); // (outwards: the karts' left)
      const fall = (along: number, out: number) => [Math.floor(x + F.x + ffx * along + ox * out), Math.floor(z + F.z + ffz * along + oz * out)] as const;
      const OUTER = W2 + 3;
      for (let al = -7; al <= 7; al++) for (let o = OUTER; o <= OUTER + 9; o++) {
        const [cx, cz] = fall(al, o), h = Math.round(12 - Math.abs(al) * 0.5 - Math.max(0, OUTER + 6 - o) * 0); // (the cliff behind the pool)
        if (o >= OUTER + 5) { b.box(cx, y + 1, cz, cx, y + h, cz, (_X, Y) => (Y === y + h ? B.GRASS : B.STONE)); continue; }
        // the pool in front of the cliff
        b.stamp(cx, y, cz, B.WATER); b.stamp(cx, y - 1, cz, B.WATER); b.stamp(cx, y - 2, cz, B.SAND);
      }
      for (let al = -1; al <= 1; al++) { const [cx, cz] = fall(al, OUTER + 4); b.box(cx, y + 1, cz, cx, y + 11, cz, B.WATER); const [tx, tz] = fall(al, OUTER + 5); b.stamp(tx, y + 11, tz, B.WATER); }
      for (const al of [-6, 6]) { const [cx, cz] = fall(al, OUTER + 2); b.stamp(cx, y + 1, cz, B.LANTERN); }
      // pine trees along the top of the cliff
      for (const al of [-5, 4]) { const [cx, cz] = fall(al, OUTER + 8), top = y + Math.round(12 - Math.abs(al) * 0.5); b.box(cx, top + 1, cz, cx, top + 4, cz, B.PINE_LOG); b.box(cx - 1, top + 3, cz - 1, cx + 1, top + 5, cz + 1, (X, Y, Z) => (X === cx && Z === cz && Y < top + 5 ? null : B.PINE_LEAVES)); }
      // rainbow arches through the chicane
      const RAINBOW = [B.WOOL_RED, B.WOOL_YELLOW, B.WOOL_GREEN, B.WOOL_BLUE, B.WOOL_PURPLE];
      tk.arches.forEach((s, i) => trackArch(b, x, y, z, tk, s, RAINBOW[i % RAINBOW.length], () => RAINBOW[i % RAINBOW.length]));
      // lanterns round the inside of the first sweeper
      for (const s of tk.lanterns) {
        const p = tk.pointAt(s, -(W2 + 1.5)), px = Math.floor(x + p.x), pz = Math.floor(z + p.z);
        b.box(px, y + 1, pz, px, y + 2, pz, B.OAK_LOG); b.stamp(px, y + 3, pz, B.LANTERN);
      }
      // flags along the start and home straights and the back straight, on the outside
      const FLAGS = [B.WOOL_RED, B.WOOL_YELLOW, B.WOOL_BLUE, B.WOOL_GREEN, B.WOOL_PURPLE];
      let fi = 0;
      for (const [s0, s1] of [[tk.LAP - 30, tk.LAP + 30], [tk.part('back').s + 2, tk.part('back').s + tk.part('back').len - 2]] as const) for (let s = s0; s < s1; s += 6) {
        const p = tk.pointAt(s, W2 + 3.5), px = Math.floor(x + p.x), pz = Math.floor(z + p.z);
        if (streamAt(px, pz) || hill(px, pz)) continue;
        b.box(px, y + 1, pz, px, y + 4, pz, B.OAK_LOG); b.box(px, y + 4, pz, px, y + 5, pz, FLAGS[fi++ % FLAGS.length]);
      }
      // the start gantry: two posts and a chequered beam with the start lights
      const g0 = tk.pointAt(0, -(W2 + 1.5)), g1 = tk.pointAt(0, W2 + 1.5), gx = Math.floor(x + g0.x);
      const zi = Math.floor(z + g0.z), zo = Math.ceil(z + g1.z);
      for (const pz of [Math.min(zi, zo), Math.max(zi, zo)]) b.box(gx, y + 1, pz, gx, y + 7, pz, B.OAK_LOG);
      b.box(gx, y + 8, Math.min(zi, zo), gx, y + 8, Math.max(zi, zo), (_X, _Y, Z) => ((Z % 2) === 0 ? B.WOOL_WHITE : B.BASALT));
      for (let pz = Math.min(zi, zo) + 2; pz <= Math.max(zi, zo) - 2; pz += 2) b.stamp(gx, y + 7, pz, B.LANTERN);
      // a grandstand along the north side, five steps of blue seats
      const gz = z - OUT - 2;
      for (let k = 0; k < 5; k++) b.box(x - 22, y + 1, gz - k, x + 22, y + 1 + k, gz - k, (_X, Y) => (Y === y + 1 + k ? B.WOOL_BLUE : B.PLANKS));
      b.box(x - 22, y + 1, gz - 5, x + 22, y + 7, gz - 5, B.PLANKS);
      for (let fx = x - 22; fx <= x + 22; fx += 4) b.stamp(fx, y + 8, gz - 5, FLAGS[(fx - x + 22) / 4 % FLAGS.length]);
      for (const lx of [x - 23, x + 23]) { b.stamp(lx, y + 1, gz, B.OAK_LOG); b.stamp(lx, y + 2, gz, B.LANTERN); }
      // the infield: a pit box with a chest, palm trees and flowers (only where the track leaves room)
      const clear = clearOf(tk, x, z);
      const ex = x + 2, ez = z + 5;
      b.box(x - 7, y, z - 2, x + 7, y, z + 2, (X, _Y, Z) => (clear(X, Z) ? B.COBBLE : null));
      b.stamp(x + 7, y + 1, z + 2, B.CHEST);
      for (const fx of [x - 7, x - 3, x + 1]) if (clear(fx, z - 2)) { b.stamp(fx, y + 1, z - 2, B.OAK_LOG); b.stamp(fx, y + 2, z - 2, B.WOOL_RED); }
      for (let px = X0 + 6; px <= X1 - 6; px += 9) for (let pz = Z0 + 6; pz <= Z1 - 6; pz += 9) {
        if (!clear(px, pz, 4) || streamAt(px, pz) || at(px, pz).k !== 'in' || hill(px, pz)) continue;
        if ((px + pz) % 2) palm(b, px, y, pz, 4); else b.stamp(px, y + 1, pz, [B.FLOWER_RED, B.FLOWER_YELLOW, B.FLOWER_BLUE, B.FLOWER_PURPLE][((px + pz) >> 1) & 3]);
      }
      return {
        y: y + 1,
        at: { centre: [x + 0.5, y + 1, z + 0.5], start: [x + 0.5, y + 1, z + R + 0.5], stand: [x + 0.5, y + 1, gz + 0.5], entry: [ex + 0.5, y + 1, ez + 0.5] },
      };
    },
  },
  {
    // the farm, not far from the village: a fenced pen with chickens, sheep, a cow and a goat, hay and a water
    // trough, and a feed shed by the gate (the animals and the feeding are game/farm.ts). (Last in the list, so
    // every other place stays where it was in worlds made before it.)
    id: 'farm', icon: '🐓', name: ['Peternakan', 'The Farm'], biomes: [Biome.MEADOW, Biome.FOREST], relaxed: [Biome.MEADOW, Biome.FOREST, Biome.BEACH, Biome.SNOWY, Biome.DESERT], dist: [40, 150], r: 13, loose: true, clear: 6,
    ok: c => c.h > SEA && c.h < SEA + 14,
    hint: ['Ada peternakan dengan ayam, domba, sapi dan kambing. Mereka menunggu diberi makan!', 'There’s a farm with chickens, sheep, a cow and a goat. They’re waiting to be fed!'],
    fact: ['Ambil pakan 🌾 di gudang pakan dekat pintu pagar, lalu ketuk hewan yang lapar. Mereka membalas dengan telur, susu atau wol, dan kamu dapat koin! Menyayangi hewan adalah amal baik.', 'Take feed 🌾 at the feed shed by the gate, then tap a hungry animal. They give back eggs, milk or wool, and you get coins! Being kind to animals is a good deed.'],
    loot: [[I.EGG, 3], [I.APPLE, 3], [B.LANTERN, 2]],
    build(b, x, y, z) {
      y = Math.max(y, SEA + 1);
      foundation(b, x - 12, z - 11, x + 12, z + 12, y, B.DIRT);
      b.box(x - 12, y, z - 11, x + 12, y, z + 12, B.GRASS);
      b.box(x - 12, y + 1, z - 11, x + 12, y + 22, z + 12, B.AIR); // (open sky: no tree crowns hanging over it)
      // the pen: a wooden fence, the gate on the south side
      for (let X = x - 9; X <= x + 9; X++) for (const Z of [z - 9, z + 4]) if (!(Z === z + 4 && Math.abs(X - x) <= 1)) b.stamp(X, y + 1, Z, (X - x) % 3 === 0 ? B.OAK_LOG : B.PLANKS);
      for (let Z = z - 9; Z <= z + 4; Z++) for (const X of [x - 9, x + 9]) b.stamp(X, y + 1, Z, (Z - z) % 3 === 0 ? B.OAK_LOG : B.PLANKS);
      // inside: a water trough, hay bales, and a little coop for the chickens
      b.box(x + 4, y + 1, z - 7, x + 6, y + 1, z - 7, B.WATER); b.box(x + 3, y + 1, z - 8, x + 7, y + 1, z - 8, B.PLANKS); b.box(x + 3, y + 1, z - 6, x + 7, y + 1, z - 6, B.PLANKS);
      b.stamp(x + 3, y + 1, z - 7, B.PLANKS); b.stamp(x + 7, y + 1, z - 7, B.PLANKS);
      b.box(x - 8, y + 1, z - 8, x - 7, y + 1, z - 7, B.WOOL_YELLOW); b.stamp(x - 8, y + 2, z - 8, B.WOOL_YELLOW);
      b.box(x - 8, y + 1, z + 1, x - 6, y + 2, z + 3, (X, Y, Z) => (Z === z + 3 && X === x - 7 && Y === y + 1 ? B.AIR : B.WOOL_RED));
      b.box(x - 8, y + 3, z + 1, x - 6, y + 3, z + 3, B.PLANKS);
      // the path from the gate, and the feed shed beside it: four posts, a roof, sacks of feed
      b.box(x - 1, y, z + 5, x + 1, y, z + 12, B.GRAVEL);
      for (const [px, pz] of [[x + 3, z + 6], [x + 7, z + 6], [x + 3, z + 9], [x + 7, z + 9]]) b.box(px, y + 1, pz, px, y + 3, pz, B.OAK_LOG);
      b.box(x + 2, y + 4, z + 5, x + 8, y + 4, z + 10, B.PLANKS);
      b.box(x + 6, y + 1, z + 8, x + 6, y + 1, z + 8, B.WOOL_YELLOW); b.stamp(x + 4, y + 1, z + 8, B.CHEST);
      for (const [lx, lz] of [[x - 11, z + 11], [x + 11, z + 11], [x - 11, z - 10], [x + 11, z - 10]]) { b.box(lx, y + 1, lz, lx, y + 3, lz, B.OAK_LOG); b.stamp(lx, y + 4, lz, B.LANTERN); }
      return { y: y + 1, at: { pen: [x + 0.5, y + 1, z - 2.5], shed: [x + 5.5, y + 1, z + 7.5], gate: [x + 0.5, y + 1, z + 5.5], entry: [x + 0.5, y + 1, z + 11.5] } };
    },
  },
];

/** is this column well away from the track (not on it, its kerb or its wall), with `m` blocks to spare? */
function clearOf(tk: Track, x: number, z: number) {
  return (X: number, Z: number, m = 0) => Math.abs(tk.laneOf(X + 0.5 - x, Z + 0.5 - z)) > tk.W / 2 + 2 + m;
}

/** an arch over the track `s` metres round the lap: a post on each side and a beam across (on a bend too) */
function trackArch(b: Builder, x: number, y: number, z: number, tk: Track, s: number, post: number, beam: () => number) {
  const side = tk.W / 2 + 1.5, a = tk.pointAt(s, -side), c = tk.pointAt(s, side);
  const ax = Math.floor(x + a.x), az = Math.floor(z + a.z), cx = Math.floor(x + c.x), cz = Math.floor(z + c.z);
  b.box(ax, y + 1, az, ax, y + 5, az, post); b.box(cx, y + 1, cz, cx, y + 5, cz, post);
  const n = Math.max(1, Math.abs(cx - ax), Math.abs(cz - az));
  for (let i = 0; i <= n; i++) b.stamp(Math.round(ax + ((cx - ax) * i) / n), y + 6, Math.round(az + ((cz - az) * i) / n), beam());
}

/**
 * A themed race circuit (the Snow or the Desert track): the track with its hazards (ice or sand)
 * and boost pads, kerbs and a tyre wall, a start gantry, arches over the back straight, a small
 * grandstand and a decorated infield with a chest.
 */
function buildCircuit(b: Builder, x: number, y: number, z: number, tk: Track) {
  y = Math.max(y, SEA + 1);
  const snow = tk.kind === 'snow', { half: HALF, R, W } = tk, OUT = Math.ceil(R + W / 2 + 2);
  const X0 = x - HALF - OUT - 3, X1 = x + HALF + OUT + 3, Z0 = z - OUT - 7, Z1 = z + OUT + 3;
  foundation(b, X0, Z0, X1, Z1, y, B.DIRT);
  b.box(X0, y, Z0, X1, y, Z1, snow ? B.SNOW_GRASS : B.SAND);
  b.box(X0, y + 1, Z0, X1, y + 14, Z1, B.AIR);
  const road = snow ? B.SNOW : B.BASALT, patchBlock = snow ? B.ICE : B.SAND;
  const [kA, kB] = snow ? [B.WOOL_BLUE, B.WOOL_WHITE] : [B.WOOL_RED, B.WOOL_YELLOW];
  b.box(X0, y, Z0, X1, y, Z1, (X, _Y, Z) => {
    const dx = X + 0.5 - x, dz = Z + 0.5 - z, k = tk.cellKind(dx, dz);
    if (k === 'track') {
      if ((X === x || X === x + 1) && Z > z) return (X + Z) % 2 === 0 ? B.WOOL_WHITE : B.BASALT; // the chequered start line
      const lane = tk.laneOf(dx, dz), s = tk.progressOf(dx, dz);
      if (tk.onBoost(s, lane)) return B.GOLD_TILE;
      if (tk.patchAt(s, lane)) return patchBlock;
      return road;
    }
    if (k === 'kerb') return Math.floor((X + Z) / 2) % 2 === 0 ? kA : kB;
    return null;
  });
  // the wall round the outside, with a gap by the grandstand to walk in
  b.box(X0, y + 1, Z0, X1, y + 1, Z1, (X, _Y, Z) => (tk.cellKind(X + 0.5 - x, Z + 0.5 - z) === 'wall' && !(Z < z && Math.abs(X - x) <= 2) ? ((X + Z) % 2 === 0 ? kA : (snow ? B.WOOL_WHITE : B.SANDSTONE)) : null));
  // the start gantry
  const post = snow ? B.PINE_LOG : B.SANDSTONE;
  const zi = z + R - W / 2 - 1.5, zo = z + R + W / 2 + 1.5;
  for (const pz of [Math.floor(zi), Math.ceil(zo)]) b.box(x, y + 1, pz, x, y + 6, pz, post);
  b.box(x, y + 7, Math.floor(zi), x, y + 7, Math.ceil(zo), (_X, _Y, Z) => ((Z % 2) === 0 ? B.WOOL_WHITE : B.BASALT));
  for (let pz = Math.floor(zi) + 2; pz <= Math.ceil(zo) - 2; pz += 2) b.stamp(x, y + 6, pz, B.LANTERN);
  // arches over the back straight: ice arches in the snow, sandstone arches in the desert
  tk.arches.forEach((s, i) => trackArch(b, x, y, z, tk, s, snow ? B.ICE : B.SANDSTONE, () => (snow ? B.ICE : [B.SANDSTONE, B.WOOL_RED, B.SANDSTONE, B.WOOL_YELLOW][i % 4])));
  // a small grandstand behind the north wall
  const gz = z - OUT - 2;
  for (let k = 0; k < 3; k++) b.box(x - 12, y + 1, gz - k, x + 12, y + 1 + k, gz - k, (_X, Y) => (Y === y + 1 + k ? (snow ? B.WOOL_BLUE : B.WOOL_RED) : B.PLANKS));
  for (const lx of [x - 13, x + 13]) { b.stamp(lx, y + 1, gz, post); b.stamp(lx, y + 2, gz, B.LANTERN); }
  // the infield: a pit box with a chest, and the track's own scenery (only where the track leaves room)
  const clear = clearOf(tk, x, z);
  b.box(x - 4, y, z - 2, x + 4, y, z + 2, (X, _Y, Z) => (clear(X, Z) ? B.COBBLE : null));
  b.stamp(x + 4, y + 1, z + 2, B.CHEST);
  const inner = R - W / 2 - 3; // room inside the bends
  const where = (X: number, Z: number) => { const dx = X + 0.5 - x, dz = Z + 0.5 - z, l = tk.laneOf(dx, dz); return { l, a: Math.abs(l), s: tk.progressOf(dx, dz) }; };
  // drifts (snow or sand) heaped beside the jump, highest by the ramp and falling away from it (`sides`: -1 inside, 1 outside)
  const drifts = (blk: number, sides: number[]) => {
    const rp = tk.ramps[0];
    if (!rp) return;
    const top = rp.s + rp.len;
    b.box(X0, y + 1, Z0, X1, y + 4, Z1, (X, Y, Z) => {
      const { l, a, s } = where(X, Z), ds = top - s;
      if (!sides.includes(Math.sign(l)) || a < W / 2 + 2.5 || a > W / 2 + 7 || ds < -1 || ds > 8) return null;
      return Y - y <= 3.6 - (a - W / 2 - 2.5) * 0.5 - Math.max(0, ds) * 0.35 ? blk : null;
    });
  };
  if (snow) {
    // pine trees and snowmen in the infield and round the outside
    const pine = (px: number, pz: number, h: number) => {
      for (let i = 1; i <= h; i++) b.stamp(px, y + i, pz, B.PINE_LOG);
      for (let l = 0; l < 3; l++) { const r = 2 - Math.floor(l * 0.7), yy = y + h - 1 + l; for (let ddx = -r; ddx <= r; ddx++) for (let ddz = -r; ddz <= r; ddz++) if (Math.abs(ddx) + Math.abs(ddz) <= r + 0 && !(ddx === 0 && ddz === 0 && l < 2)) b.stamp(px + ddx, yy, pz + ddz, B.PINE_LEAVES); }
      b.stamp(px, y + h + 2, pz, B.PINE_LEAVES);
    };
    const snowman = (px: number, pz: number) => { if (!clear(px, pz)) return; b.stamp(px, y + 1, pz, B.SNOW); b.stamp(px, y + 2, pz, B.SNOW); b.stamp(px, y + 3, pz, B.WOOL_RED); };
    for (const px of [x - HALF - inner / 2, x + HALF + inner / 2]) if (clear(Math.round(px), z, 3)) pine(Math.round(px), z, 4);
    for (let fx = x - HALF + 2; fx <= x + HALF - 2; fx += 6) snowman(fx, z + (fx % 12 === 0 ? -5 : 5));
    for (const [px, pz] of [[X0 + 2, Z1 - 2], [X1 - 2, Z1 - 2], [X0 + 2, Z0 + 3], [X1 - 2, Z0 + 3]]) if (clear(px, pz, 3)) pine(px, pz, 5);
    // the ice tunnel over the home straight: clear ice walls and roof with lanterns set in them, snow on top
    if (tk.tunnel) {
      const t = tk.tunnel, e = W / 2 + 2.5;
      b.box(X0, y + 1, Z0, X1, y + 7, Z1, (X, Y, Z) => {
        const { a, s } = where(X, Z), u = s - t.s;
        if (u < 0 || u > t.len || a > e) return null;
        if (Y === y + 7) return B.SNOW;
        if (Y === y + 6) return (u < 1 || u > t.len - 1) ? B.WOOL_BLUE : B.ICE;
        if (a > W / 2 + 1.5) return Y === y + 3 && Math.floor(u) % 4 === 1 ? B.LANTERN : B.ICE;
        return null;
      });
    }
    // snow drifts piled up on the inside before the jump (the ramp is the top of a snow bank)
    drifts(B.SNOW, [-1]);
  } else {
    // a little stepped pyramid in the infield: the first spot with room for it, as big as fits there (off the pit box)
    let pyr: [number, number, number] | null = null; // (its middle and half its width, kept free of cacti)
    pyramid: for (const steps of [4, 3]) for (const [px, pz] of [[-7, 0], [-14, 0], [12, 0], [-20, 0], [20, 1], [-7, 1], [12, 1]]) {
      const n = steps - 1, cx = x + px, cz = z + pz;
      if (Math.abs(px) - n <= 5 || ![[-n - 1, -n - 1], [n + 1, -n - 1], [-n - 1, n + 1], [n + 1, n + 1]].every(([ex, ez]) => clear(cx + ex, cz + ez))) continue;
      for (let k = 0; k < steps; k++) b.box(cx - n + k, y + 1 + k, cz - n + k, cx + n - k, y + 1 + k, cz + n - k, B.SANDSTONE);
      b.stamp(cx, y + steps + 1, cz, B.GOLD_TILE);
      pyr = [cx, cz, n + 1];
      break pyramid;
    }
    const cactus = (px: number, pz: number, h: number) => {
      if (!clear(px, pz) || (pyr && Math.abs(px - pyr[0]) <= pyr[2] && Math.abs(pz - pyr[1]) <= pyr[2])) return;
      for (let i = 1; i <= h; i++) b.stamp(px, y + i, pz, B.CACTUS);
    };
    for (let fx = x + 6; fx <= x + HALF - 2; fx += 5) { cactus(fx, z - 4, 2 + (fx & 1)); cactus(fx + 2, z + 4, 3 - (fx & 1)); }
    for (const px of [x - HALF - inner / 2, x + HALF + inner / 2]) if (clear(Math.round(px), z, 3)) palm(b, Math.round(px), y, z, 5);
    for (const [px, pz] of [[X0 + 2, Z1 - 2], [X1 - 2, Z1 - 2]]) if (clear(px, pz, 3)) palm(b, px, y, pz, 5);
    for (const [px, pz] of [[X0 + 2, Z0 + 3], [X1 - 2, Z0 + 3]]) cactus(px, pz, 3);
    // the canyon: red rock walls along the start straight, rising from its ends, with a rock arch across the middle
    if (tk.canyon) {
      const c = tk.canyon;
      b.box(X0, y + 1, Z0, X1, y + 9, Z1, (X, Y, Z) => {
        const { a, s } = where(X, Z), u = (s - c.s) / c.len;
        if (u < 0 || u > 1 || a <= W / 2 + 1.5 || a > W / 2 + 5) return null;
        if (pyr && Math.abs(X - pyr[0]) <= pyr[2] + 1 && Math.abs(Z - pyr[1]) <= pyr[2] + 1) return null;
        const top = y + 2 + Math.round(Math.min(1, Math.min(u, 1 - u) * 5) * (4 + (((X * 7 + Z * 3) % 3) + 3) % 3)) - (a > W / 2 + 4 ? 1 : 0);
        if (Y > top) return B.AIR;
        return (Y - y) % 4 === 3 ? B.SANDSTONE : B.RED_ROCK;
      });
      // the arch: a slab of rock across the track, high over the karts
      const mid = c.s + c.len / 2;
      b.box(X0, y + 7, Z0, X1, y + 8, Z1, (X, Y, Z) => {
        const { a, s } = where(X, Z);
        return Math.abs(s - mid) <= 1.5 - (Y - y - 7) * 0.5 && a <= W / 2 + 5 ? (Y === y + 8 ? B.SANDSTONE : B.RED_ROCK) : null;
      });
    }
    // sand dunes on both sides of the jump (the ramp is the top of a dune)
    drifts(B.SAND, [-1, 1]);
  }
  return {
    y: y + 1,
    at: { centre: [x + 0.5, y + 1, z + 0.5], start: [x + 0.5, y + 1, z + R + 0.5], stand: [x + 0.5, y + 1, gz + 0.5], entry: [x + 2.5, y + 1, z + 5.5] } as Record<string, [number, number, number]>,
  };
}

export const landmarkIds = () => SPECS().filter(s => !s.ghost).map(s => s.id);

/**
 * A mangrove tree standing in shallow water at (x, y, z): arching roots at
 * the water line, a short trunk, a wide low canopy. Used by the swamp and by
 * the seedlings you plant. `roots` cells may be water.
 */
export function mangroveTree(put: (x: number, y: number, z: number, id: number, roots?: boolean) => void, x: number, y: number, z: number, tall = 3) {
  put(x, y, z, B.MANGROVE_ROOTS, true);
  for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) put(x + dx, y, z + dz, B.MANGROVE_ROOTS, true);
  for (let i = 1; i <= tall; i++) put(x, y + i, z, B.MANGROVE_LOG);
  const t = y + tall;
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 0; dy <= 2; dy++) {
    const r = dy === 2 ? 1 : 2;
    if (Math.abs(dx) <= r && Math.abs(dz) <= r && !(Math.abs(dx) === 2 && Math.abs(dz) === 2) && !(dx === 0 && dz === 0 && dy === 0)) put(x + dx, t + dy, z + dz, B.MANGROVE_LEAVES);
  }
}
/** the four places that each keep a piece of the treasure map */
export const MAP_PIECE_PLACES = ['lighthouse', 'oasis', 'igloo', 'ruins'];

/**
 * The great treasure: buried under a red X far from the village, found with
 * the four map pieces. Placed after everything else so nothing else moves.
 */
export function placeTreasure(b: Builder, seed: number, avoid: { x: number; z: number; r?: number }[], paths: [number, number][][]): { x: number; y: number; z: number } {
  const rnd = mulberry32(seed ^ 0x7e45);
  let best: { x: number; z: number; h: number } | null = null;
  for (let k = 0; k < 400 && !best; k++) {
    const a = rnd() * Math.PI * 2, d = 120 + rnd() * 140;
    const x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d), c = b.column(x, z);
    if (c.biome === Biome.OCEAN || c.biome === Biome.VILLAGE || c.h <= SEA + 1 || c.h > SEA + 22) continue;
    if (avoid.some(t => Math.hypot(t.x - x, t.z - z) < (t.r ?? 12) + 12)) continue;
    if (paths.some(pt => pt.some(([px, pz]) => Math.hypot(px - x, pz - z) < 10))) continue;
    best = { x, z, h: c.h };
  }
  best ??= { x: 140, z: 140, h: b.column(140, 140).h };
  const { x, z, h } = best;
  // a ring of stones around a red X, flat on the ground, with the chest three blocks below
  for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
    const d = Math.hypot(dx, dz); if (d > 3.4) continue;
    b.stamp(x + dx, h, z + dz, d > 2.5 ? B.COBBLE : (Math.abs(dx) === Math.abs(dz) && d < 2.5) ? B.WOOL_RED : B.GRASS);
    b.box(x + dx, h + 1, z + dz, x + dx, h + 6, z + dz, B.AIR);
  }
  b.box(x, h - 3, z, x, h - 1, z, (_x, yy) => (yy === h - 3 ? B.CHEST : B.DIRT));
  b.stamp(x + 3, h + 1, z - 3, B.DEAD_BUSH);
  return { x, y: h - 3, z };
}

/**
 * Find a fitting spot for every landmark and stamp it. Uses its own random
 * stream, so the letter shrines and the rest of the world don't move.
 */
export function placeLandmarks(b: Builder, seed: number, avoid: { x: number; z: number }[], ghosts?: { x: number; z: number; id?: string }[]): Landmark[] {
  const rnd = mulberry32(seed ^ 0x1a2d3c);
  const out: Landmark[] = [];
  const taken = avoid.map(a => ({ ...a, r: 14 }));
  for (const s of SPECS()) {
    let spot: { x: number; z: number; h: number } | null = null;
    let fallback: { x: number; z: number; h: number } | null = null;
    let plan: unknown = undefined;
    const r0 = rnd(), a0 = s.angle ?? r0 * Math.PI * 2;
    // next to another place (the camp in front of the waterfall)
    const nl = s.near ? out.find(o => o.id === s.near!.id) : undefined;
    if (nl && s.near) for (const [ox, oz] of s.near.at) {
      const x = nl.x + ox, z = nl.z + oz;
      if (taken.some(t => !(t.x === nl.x && t.z === nl.z) && Math.hypot(t.x - x, t.z - z) < t.r + 18)) continue;
      spot = { x, z, h: b.column(x, z).h }; plan = { floor: nl.y - 1, wx: nl.x, wz: nl.z };
      break;
    }
    for (let k = 0; k < 220 && !spot; k++) {
      // (with a preferred direction: sweep gently around it before going further)
      // (big places with extra room look close first and then further out, so they're not needlessly far)
      const u = (k * 0.618 + rnd() * 0.3) % 1;
      const a = s.angle !== undefined ? a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.13 : a0 + k * 2.39996, d = s.dist[0] + (s.dist[1] - s.dist[0]) * (s.clear ? k / 220 : u);
      const x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d);
      if (taken.some(t => Math.hypot(t.x - x, t.z - z) < t.r + 18 + (s.clear ?? 0))) continue;
      const c = b.column(x, z);
      const fits = s.ok ? s.ok(c) : true;
      if (fits && s.biomes.includes(c.biome)) {
        if (s.plan) { const pl = s.plan(b, x, z, taken); if (!pl) continue; plan = pl; }
        spot = { x, z, h: c.h };
      }
      else if ((fits || (s.loose && c.h < SEA + 20)) && !fallback && c.biome !== Biome.OCEAN && c.biome !== Biome.VILLAGE) fallback = { x, z, h: c.h };
    }
    // a place that needs a rare spot (the deep sea): look further out, ring by ring, before settling for less
    if (!spot && s.far) {
      outer: for (let d = s.dist[1]; d <= s.far; d += 8) for (let k = 0; k < 48; k++) {
        const a = a0 + k * (Math.PI / 24), x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d);
        if (taken.some(t => Math.hypot(t.x - x, t.z - z) < t.r + 18 + (s.clear ?? 0))) continue;
        const c = b.column(x, z);
        if (!s.biomes.includes(c.biome) || (s.ok && !s.ok(c))) continue;
        spot = { x, z, h: c.h }; break outer;
      }
    }
    if (!spot && s.relaxed) {
      for (let k = 0; k < 220 && !spot; k++) {
        const a = a0 + k * 2.39996, d = s.dist[0] + (s.dist[1] - s.dist[0]) * ((k * 0.618 + rnd() * 0.3) % 1);
        const x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d);
        if (taken.some(t => Math.hypot(t.x - x, t.z - z) < t.r + 18 + (s.clear ?? 0))) continue;
        const c = b.column(x, z);
        if (!s.relaxed.includes(c.biome) || c.h > SEA + 8) continue;
        if (s.plan) { const pl = s.plan(b, x, z, taken); if (!pl) continue; plan = pl; }
        spot = { x, z, h: c.h };
      }
    }
    // no fitting biome nearby in this world: still build it on any dry spot so every world has all of them
    spot ??= fallback;
    // still nothing (a hilly world): any free dry land a little further out (only for places every world must have;
    // it runs only where the place would otherwise be missing, so no world's places move)
    if (!spot && s.loose && !s.plan) {
      outer: for (let d = s.dist[0]; d <= s.dist[1] * 2.5; d += 6) for (let k = 0; k < 24; k++) {
        const a = a0 + k * (Math.PI / 12), x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d);
        if (taken.some(t => Math.hypot(t.x - x, t.z - z) < t.r + 18 + (s.clear ?? 0))) continue;
        const c = b.column(x, z);
        if (c.biome === Biome.OCEAN || c.biome === Biome.VILLAGE || c.h <= SEA) continue;
        spot = { x, z, h: c.h }; break outer;
      }
    }
    if (!spot) continue;
    if (s.plan && plan === undefined) continue; // a river with nowhere to flow is left out rather than squeezed in
    // a place that moved away: its old spot stays reserved (nothing is built), so the others don't move
    if (s.ghost) { taken.push({ x: spot.x, z: spot.z, r: 12 + (s.clear ?? 0) }); ghosts?.push({ x: spot.x, z: spot.z, id: s.id }); continue; }
    const built = s.build(b, spot.x, spot.h, spot.z, plan);
    const y = typeof built === 'number' ? built : built.y;
    const l: Landmark = { id: s.id, icon: s.icon, name: s.name, hint: s.hint, fact: s.fact, x: spot.x, y, z: spot.z, r: s.r };
    if (typeof built !== 'number') {
      if (built.spots) l.spots = built.spots; if (built.at) l.at = built.at;
      if (built.pos) { l.x = built.pos[0]; l.z = built.pos[1]; }
      if (built.path) { l.path = built.path; for (let i = 0; i < built.path.length; i += 5) taken.push({ x: built.path[i][0], z: built.path[i][1], r: 4 }); }
    }
    if (s.loot) l.loot = s.loot;
    out.push(l);
    taken.push({ x: l.x, z: l.z, r: 12 + (s.clear ?? 0) });
  }
  return out;
}
