// The Farm: a fenced pen near the village with two chickens, two sheep, a cow
// and a goat. Take animal feed at the feed shed, then tap a hungry animal (🌾
// over its head) to feed it: it eats happily and gives back an egg, milk or wool,
// plus a few coins. A fed animal is full for a while, then hungry again, so
// there's a reason to come back. Kindness to animals is a good deed: the Prophet ﷺ
// told of a man forgiven for giving water to a thirsty dog.
import * as THREE from 'three';
import type { Game } from '../main';
import type { Landmark } from '../world/landmarks';
import type { Activity } from './activity';
import { tr, type T2 } from '../i18n';
import { Animal } from './entities';
import { nameTag, type AnimalKind } from './models';
import { B, I } from '../world/blocks';
import { SFX, haptic } from './audio';

export interface FarmAnimal { id: string; kind: AnimalKind; name: string; icon: string; eats: T2; gives: [number, number] }
export const FARM_ANIMALS: FarmAnimal[] = [
  { id: 'chick1', kind: 'chicken', name: 'Jago', icon: '🐔', eats: ['Ayam suka biji-bijian 🌾', 'Chickens love seeds and grain 🌾'], gives: [I.EGG, 1] },
  { id: 'chick2', kind: 'chicken', name: 'Kuning', icon: '🐔', eats: ['Ayam suka biji-bijian 🌾', 'Chickens love seeds and grain 🌾'], gives: [I.EGG, 1] },
  { id: 'sheep1', kind: 'sheep', name: 'Embul', icon: '🐑', eats: ['Domba suka rumput hijau 🌱', 'Sheep love green grass 🌱'], gives: [B.WOOL_WHITE, 2] },
  { id: 'sheep2', kind: 'sheep', name: 'Kapuk', icon: '🐑', eats: ['Domba suka rumput hijau 🌱', 'Sheep love green grass 🌱'], gives: [B.WOOL_WHITE, 2] },
  { id: 'cow', kind: 'cow', name: 'Moli', icon: '🐄', eats: ['Sapi suka rumput dan jerami 🌾', 'Cows love grass and hay 🌾'], gives: [I.MILK, 1] },
  { id: 'goat', kind: 'goat', name: 'Jenggot', icon: '🐐', eats: ['Kambing suka daun-daunan 🍃', 'Goats love leaves 🍃'], gives: [I.MILK, 1] },
];
/** a fed animal is full for this long (real time), then hungry again */
export const FULL_FOR = 20 * 60 * 1000;
/** coins for each meal, and for feeding every animal in the pen */
export const FEED_COINS = 3, ALL_FED_COINS = 10;
/** feed given at the shed (topped up to this) */
export const FEED_HANDFUL = 6;

export const isHungry = (fedAt: number | undefined, now: number) => !fedAt || now - fedAt >= FULL_FOR;

export class Farm implements Activity {
  readonly id = 'farm';
  active = false;
  private pen: THREE.Vector3; private shed: THREE.Vector3;
  private live = new Map<string, Animal>();
  private hungryShown = new Map<string, boolean>();
  private t = 0; private askT = 0;
  constructor(private g: Game, l: Landmark) {
    this.pen = new THREE.Vector3(...l.at!.pen); this.shed = new THREE.Vector3(...l.at!.shed);
  }
  private get st() { return (this.g.stats.farm ??= { fedAt: {} }); }
  /** an animal from the farm's pen */
  owns(a: Animal) { for (const [id, x] of this.live) if (x === a) return id; return null; }
  hungry(id: string) { return isHungry(this.st.fedAt[id], Date.now()); }

  // ---- the feed shed: its button gives a handful of feed ----
  near(p: THREE.Vector3) { return Math.hypot(p.x - this.shed.x, p.z - this.shed.z) < 2.8 && Math.abs(p.y - this.shed.y) < 3; }
  button(): [string, string] { return ['🌾', tr('Ambil pakan', 'Take feed')]; }
  open() {
    const g = this.g, inv = g.inv, have = inv.count(I.FEED);
    if (have < FEED_HANDFUL) inv.add(I.FEED, FEED_HANDFUL - have);
    // hold it straight away: from the hotbar, or swapped in from the bag (a full hotbar)
    const i = inv.slots.findIndex((s, k) => k < 9 && s?.id === I.FEED), j = inv.slots.findIndex(s => s?.id === I.FEED);
    if (i >= 0) inv.sel = i;
    else if (j >= 0) inv.swap(inv.sel, j);
    else { g.ui.toast(tr('🎒 Tasmu penuh! Kosongkan satu tempat dulu untuk pakan.', '🎒 Your bag is full! Make room for the feed first.'), 3500); return; }
    g.ui.refreshHotbar();
    SFX.pickup(); haptic(10);
    const first = !this.st.shown; this.st.shown = true;
    const n = FARM_ANIMALS.filter(f => this.hungry(f.id)).length;
    g.ui.say(first
      ? tr('Ini pakan ternak! 🌾 Hewan yang lapar ada tanda 🌾 kecil di atas kepalanya. Pegang pakannya, lalu ketuk hewannya. Baca bismillah ya! Rasulullah ﷺ mengajarkan kita menyayangi hewan.', 'Here’s some animal feed! 🌾 A hungry animal has a little 🌾 sign over its head. Hold the feed and tap the animal. Say bismillah! The Prophet ﷺ taught us to be kind to animals.')
      : n === 1 ? tr('Ada 1 hewan yang lapar. Ayo beri makan! 🌾', 'One animal is hungry. Let’s feed it! 🌾')
      : n ? tr(`Ada ${n} hewan yang lapar. Ayo beri makan! 🌾`, `${n} animals are hungry. Let’s feed them! 🌾`)
        : tr('Semua hewan masih kenyang! 😊 Nanti mereka lapar lagi.', 'Everyone is still full! 😊 They’ll be hungry again later.'), 'idea', 7000, 2);
    g.saveSoon();
  }
  tap() { /* never on */ }
  step() { return false; }
  quit() { /* never on */ }

  // ---- tapping an animal in the pen ----
  tapAnimal(a: Animal) {
    const g = this.g, id = this.owns(a)!, f = FARM_ANIMALS.find(x => x.id === id)!;
    const at = new THREE.Vector3(a.pos.x, a.pos.y + a.rig.height * 0.6, a.pos.z);
    if (a.petCd > 0) { g.fx.hearts(a.pos.x, a.pos.y + a.rig.height, a.pos.z, 1); return; }
    a.petCd = 1.2;
    if (!this.hungry(id)) {
      // full: a pat instead (it counts as petting an animal)
      a.cheer(); g.fx.hearts(a.pos.x, a.pos.y + a.rig.height, a.pos.z, 3); SFX.pet(); SFX.critter(a.kind); haptic(10);
      g.stats.petted++; g.kid.reward('pet'); g.amal('animal');
      g.ui.toast(tr(`💕 ${f.name} masih kenyang dan senang dielus. Nanti beri makan lagi ya!`, `💕 ${f.name} is still full and loves a pat. Feed again later!`), 2500);
      g.checkQuests(); return;
    }
    if (g.inv.held()?.id !== I.FEED) {
      SFX.critter(a.kind);
      if ((this.askT -= 1) <= 0 || !g.inv.count(I.FEED)) {
        this.askT = 3;
        g.ui.say(g.inv.count(I.FEED)
          ? tr(`${f.name} lapar! Pegang pakan 🌾 dulu, lalu ketuk dia.`, `${f.name} is hungry! Hold the feed 🌾 first, then tap.`)
          : tr(`${f.name} lapar! Ambil pakan 🌾 di gudang pakan dekat pintu pagar.`, `${f.name} is hungry! Get some feed 🌾 at the feed shed by the gate.`), 'idea', 5000, 2);
      }
      return;
    }
    // a meal: bismillah, munch, hearts, and a gift back
    g.inv.useHeld();
    this.st.fedAt[id] = Date.now();
    a.cheer(); a.spin = 0.7; haptic([10, 30, 10]);
    g.fx.hearts(a.pos.x, a.pos.y + a.rig.height, a.pos.z, 6); SFX.pet(); SFX.critter(a.kind);
    g.anim.play('collect');
    const [gid, gn] = f.gives;
    g.inv.add(gid, gn); g.collectFx(gid, gn, at);
    g.addCoins(FEED_COINS, from => g.ui.coinPop(FEED_COINS, from));
    g.stats.farmFed = (g.stats.farmFed || 0) + 1; g.stats.fed = (g.stats.fed || 0) + 1;
    g.amal('animal');
    this.retag(id);
    const gift = gid === I.EGG ? tr('telur 🥚', 'an egg 🥚') : gid === I.MILK ? tr('susu 🥛', 'milk 🥛') : tr('wol 🧶', 'wool 🧶');
    g.ui.toast(tr(`😋 Bismillah… ${f.name} makan! ${f.eats[0]}. Dia memberimu ${gift} +${FEED_COINS} koin`, `😋 Bismillah… ${f.name} is eating! ${f.eats[1]}. A gift for you: ${gift} +${FEED_COINS} coins`), 4500);
    // everyone fed: a little party
    if (FARM_ANIMALS.every(x => !this.hungry(x.id))) {
      g.addCoins(ALL_FED_COINS, from => g.ui.coinPop(ALL_FED_COINS, from));
      g.ents.mo.celebrate = 2; SFX.fanfare(); g.ui.confetti(40); g.kid.reward('give');
      g.ui.say(tr(`Masya Allah! Semua hewan sudah kenyang! 💚 Bonus ${ALL_FED_COINS} koin! Rasulullah ﷺ bercerita: ada orang yang diampuni Allah karena memberi minum seekor anjing yang kehausan.`, `Masha Allah! Every animal is full! 💚 A ${ALL_FED_COINS} coin bonus! The Prophet ﷺ told of a man Allah forgave for giving water to a thirsty dog.`), 'alright', 8000, 2);
    }
    g.checkQuests(); g.saveSoon();
  }

  private retag(id: string) {
    const a = this.live.get(id); if (!a) return;
    const f = FARM_ANIMALS.find(x => x.id === id)!, hungry = this.hungry(id);
    this.hungryShown.set(id, hungry);
    if (a.tagObj) a.rig.root.remove(a.tagObj);
    const tag = nameTag(hungry ? '🌾 ' + f.name : '💚 ' + f.name, hungry ? '#FFE08A' : '#B8F2B0');
    tag.position.y = a.rig.height + 0.35; a.rig.root.add(tag); a.tagObj = tag;
  }
  private spawn(f: FarmAnimal, i: number) {
    const g = this.g, p = this.pen;
    const ang = (i / FARM_ANIMALS.length) * Math.PI * 2, x = p.x + Math.cos(ang) * 3, z = p.z + Math.sin(ang) * 2.5;
    if (!g.world.chunkAt(x, z)) return;
    const a = new Animal(f.kind, g.world);
    a.pos.set(x, p.y, z); a.chunk = 'farm'; a.yaw = Math.random() * 6.28;
    a.pen = { x: p.x, z: p.z, r: 4.2 };
    g.ents.animals.push(a); g.scene.add(a.rig.root);
    this.live.set(f.id, a); this.retag(f.id);
  }
  idle(dt: number) {
    if ((this.t -= dt) > 0) return;
    this.t = 0.5;
    const p = this.g.player.pos, close = Math.hypot(this.pen.x - p.x, this.pen.z - p.z) < 70;
    FARM_ANIMALS.forEach((f, i) => {
      if (!this.live.has(f.id)) { if (close) this.spawn(f, i); return; }
      // hungry again after a while: the 🌾 comes back over its head
      if (this.hungryShown.get(f.id) !== this.hungry(f.id)) this.retag(f.id);
    });
  }
  /** how many are hungry now (for Baby Mo's tips and the tests) */
  hungryCount() { return FARM_ANIMALS.filter(f => this.hungry(f.id)).length; }
}
