import { ic } from './icons';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import '@fontsource/scheherazade-new/400.css';
import '@fontsource/scheherazade-new/700.css';
import './style.css';
import './features.css';
import './ios.css';
import './mo.css';
import './kids.css';
import './install';
import * as THREE from 'three';
import { tr, t2, getLang, setLang } from './i18n';
import { playLine } from './game/playtime';
import { showFatal } from './fatal';
import { olderDevice, thisDevice, hadGfxTrouble, markGfxTrouble } from './gfxsafe';
import { buildTextureArray } from './world/atlas';
import { initMesherTables, WorldUniforms } from './world/mesher';
import { Generator, Biome, BIOME_INFO, SEA, VILLAGE_Y, H, CS } from './world/gen';
import { World } from './world/world';
import { B, I, BLOCKS, ITEMS, LETTERS, isBlockId, isLetter, isDeco, nameOf } from './world/blocks';
import { Player, PW } from './game/player';
import { Input, isTouch } from './game/input';
import { Inventory, Recipe, Station, craft as doCraft, RECIPES } from './game/inventory';
import { Sky, Schedule } from './game/sky';
import { Entities, Npc, Companion, Animal, ANIMAL_NAME } from './game/entities';
import { Rig, applyPrayerPose, clearPose, poseAt } from './game/models';
import { buildBlocky, ADAM_HERO, AISYAH, AYAH } from './game/blocky';
import { FX } from './game/fx';
import { Animator, applyPose, type AnimInput, type Stroke, STROKES } from './game/animator';
import { matOf } from './game/materials';
import { Ambient } from './game/ambient';
import { Decor, cleanDeco, faceToward } from './game/deco';
import { BugSwarm, type Bug } from './game/bugs';
import { SkyRings } from './game/skyrings';
import { SeaLife, DiveShop } from './game/sealife';
import { Nature } from './game/nature';
import { Fishing } from './game/fishing';
import { skillLevel, hitPower, catchFor, type Skill } from './game/skills';
import { heldModel } from './game/held';
import { SFX, Music, Speech, audioState, haptic, adhan, clipFor, soundState } from './game/audio';
import * as Save from './game/save';
import { SAVE_VERSION, chooseSave, cleanEdits, makeExport, parseExport, type SaveMeta, type Edits } from './game/persist';
import { loadTowns, townLoc } from './game/cities';
import { timesFor, hoursOf, placeHour, placeOffset, DayTimes, PRAYERS, Prayer, prayerName, PRAYER_NAME, fmtTime, loadLocation, saveLocation, Loc, ramadhanStatus, MethodId } from './game/prayer';
import { QUESTS, Stats, newStats, DUAS, CALENDAR, letterReward } from './content';
import { UI } from './ui';
import { Kid } from './game/kid';
import { Fun, Outfit, defaultOutfit, outfitItem, dressUp, HAT_GIFTS, wearsCape, wearsSpider } from './game/fun';
const shadeHex = (c: number, k: number) => (Math.round(((c >> 16) & 255) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k);
import { Festive, PICNIC } from './game/festive';
import { Places } from './game/places';
import { Eid, type EidMode } from './game/eid';
import { moonPhase } from './game/moon';
import { Sanctuary } from './game/sanctuary';
import { Kites, isKite } from './game/kites';
import { Treasure } from './game/treasure';
import { mangroveTree } from './world/landmarks';
import { Weather } from './game/weather';
import { Projects } from './game/projects';
import { Deeds } from './game/deeds';
import { Thirst, thirstSpeed } from './game/thirst';
import { Farm } from './game/farm';
import { FishCoach } from './game/fishcoach';
import { Fishers } from './game/fishers';
import { Race, TRACK_ID } from './game/race';
import { Stadium } from './game/stadium';
import { Tennis } from './game/tennis';
import { Archery } from './game/archery';
import { Basketball, Soccer } from './game/sports';
import { HorseFarm } from './game/horses';
import { IceRink } from './game/skating';
import { IqroQuest, learnedSurahs, stagesDone, examPool, EXAM_PASS } from './game/iqroquest';
import { applyStroke } from './game/tennispose';
import type { Activity } from './game/activity';
import { DZIKIR, MOMENTS, canSay, streakWord, type Moment } from './game/phrases';
import { English } from './game/english';
import { Bedtime } from './game/bedtime';
import { VILLAGE_SITE, grandSite, nearestSite, Congregation, Beacons, type MasjidSite } from './game/masjids';
import { Jamaah, rowPose } from './game/jamaah';
import { record as recordAmal, newLog as newAmalLog, deed as amalDeed } from './game/amal';
import { dailyFor, progress, GOALS, GOAL_COINS, ALL_BONUS } from './game/daily';
import { shareFile } from './native';
import { store } from './store';
import { allowed, FREE_LETTERS, LOCKED } from './game/unlock';
import { markDay } from './game/today';
import { startEmoji3D } from './emoji3d';
import { GuideArrow } from './game/guide';

export interface Settings {
  sfx: boolean; music: boolean; moVoice: boolean; english?: boolean; cam: 'first' | 'third'; dist: number; dayMinutes: number; sens: number;
  mode: 'adventure' | 'creative'; avatar: 'boy' | 'girl'; reminders: boolean; method: MethodId;
  /** at a real prayer time the game pauses until the child has prayed (a parent can turn it off) */
  prayPause?: boolean;
  protectVillage: boolean; outfit?: Outfit; playLimit: number; lowGfx: boolean; gfxV2?: boolean; adhan?: boolean; outfitV2?: boolean; outfitV3?: boolean; limitV2?: boolean; clockV2?: boolean; clockV3?: boolean; methodV2?: boolean;
  /** minutes of play between water breaks (0 = off) */
  water: number;
  /** naughty beetles at dusk (parents can turn them off) */
  beetles?: boolean;
  /** the glass arrow in front of you that points to the mission (on unless switched off) */
  /** the glass guide arrow to the mission: off unless turned on in Settings (the island looks nicer without it) */
  guide?: boolean;
  /** colours picked from a photo (the photo itself is never kept) */
  look?: { hair: number; skin: number; shirt: number; pants: number };
  /** the swimming stroke you chose */
  stroke?: Stroke;
  /** the Eid bazaar: by the calendar (auto), always open, or off */
  eid?: EidMode;
}
const SPAWN = new THREE.Vector3(0.5, VILLAGE_Y + 1, 3.5);
// the jama'ah row, facing the qibla wall (north): Ayah Ibrahim leads in front,
// the others stand in a straight row behind him with places for you and Baby Mo
const ROW = { imam: new THREE.Vector3(0.5, VILLAGE_Y + 1, -20.5), player: new THREE.Vector3(0.5, VILLAGE_Y + 1, -18.5), mo: new THREE.Vector3(2.0, VILLAGE_Y + 1, -18.5),
  others: [new THREE.Vector3(-1.0, VILLAGE_Y + 1, -18.5), new THREE.Vector3(-2.5, VILLAGE_Y + 1, -18.5), new THREE.Vector3(3.5, VILLAGE_Y + 1, -18.5)] };
/** where you can make wudu: the village well and the fountain (once built) */
const WUDU_SPOTS: [number, number][] = [[8.5, 8.5], [16.5, -2.5]];
const FOOD = new Set<number>([I.DATES, I.MILK, I.APPLE, I.TAKJIL, I.KOLAK, I.GRILLED_FISH, I.FRIED_EGG, I.STEAK, I.KETUPAT_OPOR, I.NASTAR, I.MANGO, I.BANANA, I.ORANGE, I.COCONUT, I.PAPAYA, I.RAMBUTAN, I.WATERMELON_SLICE]);

const LOG_LEAF: Record<number, number> = { [B.OAK_LOG]: B.OAK_LEAVES, [B.PINE_LOG]: B.PINE_LEAVES, [B.PALM_LOG]: B.PALM_LEAVES };

interface Sapling { x: number; y: number; z: number; id: number; t: number }

const RAMADAN_QUESTS = new Set(['takjil', 'iftar', 'sahur']);
/** quests that need more than the 7 free letters */
const FULL_QUESTS = new Set(['letters10', 'letters28']);

export class Game {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(70, 1, 0.08, 600);
  uniforms!: WorldUniforms;
  gen!: Generator; world!: World; sky!: Sky; ents!: Entities; fx: FX; player!: Player;
  input: Input; inv = new Inventory(); ui: UI;
  settings: Settings = {
    sfx: true, music: true, moVoice: true, cam: 'third', dist: isTouch ? 4 : 6, dayMinutes: 24, sens: 1,
    mode: 'adventure', avatar: 'boy', reminders: true, method: 'auto', protectVillage: true, playLimit: 60, water: 20,
    // older/low-memory phones and iPads start in light graphics mode
    lowGfx: olderDevice(thisDevice()),
  };
  kid!: Kid;
  fun!: Fun;
  festive!: Festive;
  places!: Places;
  sanctuary!: Sanctuary;
  kites!: Kites;
  treasure!: Treasure;
  weather!: Weather;
  projects!: Projects;
  deeds!: Deeds;
  thirst!: Thirst;
  bedtime!: Bedtime;
  /** the masjids you can pray in together (the village one, and the Grand Masjid) */
  sites: MasjidSite[] = [VILLAGE_SITE];
  /** where the prayer you're in (or about to join) takes place */
  jamaahSite: MasjidSite = VILLAGE_SITE;
  congregation: Congregation | null = null;
  beacons: Beacons | null = null;
  /** "show me the way": the golden arrow and a trail of light lead here */
  masjidGuide: MasjidSite | null = null;
  siteAt(p: THREE.Vector3) { return this.sites.find(s => s.inside(p)) ?? null; }
  /** wudu done and not yet used for a prayer: needed before praying together */
  wuduValid = false;
  private wuduAsked = false;
  /** the wudu pop-up was closed before the end: ask again in a moment if you're still in your place */
  wuduLater() { setTimeout(() => { this.wuduAsked = false; }, 6000); }
  /** the wudu pop-up was finished */
  wuduDone() { this.wuduValid = true; }
  /** places to make wudu: the village well and fountain, and the Grand Masjid's two wudu places */
  wuduSpots(): [number, number, number][] {
    const out: [number, number, number][] = WUDU_SPOTS.map(([x, z]) => [x, VILLAGE_Y, z]);
    const gl = this.gen.landmarks.find(l => l.id === 'grand_masjid');
    if (gl) out.push([gl.x - 13.5, gl.y - 1, gl.z - 4.5], [gl.x + 9, gl.y - 1, gl.z + 11]);
    return out;
  }
  /** no wudu yet: Baby Mo reminds you, and the wudu pop-up opens; the prayer starts when it's done */
  private askWudu(then?: () => void) {
    this.ui.say(tr('Eits, wudhu dulu sebelum sholat ya! 💧 Ikuti langkahnya satu per satu.', 'Wait — wudu first before we pray! 💧 Follow the steps one by one.'), 'idea', 6000);
    this.ui.wudu(true, then);
  }
  get girl() { return this.settings.avatar === 'girl'; }
  eid!: Eid;
  private eidT = 0;
  onLevelUp: ((lv: number) => void) | null = null;
  seed = 0;
  hour = 7.5; day = 1;
  stats: Stats = newStats();
  questsDone = new Set<string>();
  claimed = new Set<number>();
  saplings: Sapling[] = [];
  loc: Loc = loadLocation();
  realTimes!: DayTimes;
  schedule!: Schedule;
  ramadhan = ramadhanStatus();
  running = false; paused = false;
  avatar: Rig | null = null;
  private highlight: THREE.LineSegments;
  private raycaster = new THREE.Raycaster();
  private crack!: THREE.Mesh;
  private heldId = -1; private heldTP: THREE.Object3D | null = null; private heldFP: THREE.Object3D | null = null;
  private viewModel = new THREE.Group();
  private crackTex: THREE.CanvasTexture[] = [];
  mining: { key: string; t: number; need: number } | null = null;
  private mineAnim = 0;
  /** the player's avatar animator (third person) */
  readonly anim = new Animator(1.7);
  private animIn: AnimInput = { speed: 0, grounded: true, vy: 0 };
  private mineKind: 'mine' | 'chop' = 'mine';
  private crackPunch = 0;
  private moTapAt = 0;
  ambient: Ambient | null = null;
  deco!: Decor;
  bugs!: BugSwarm;
  fishing!: Fishing;
  fishCoach!: FishCoach;
  /** the villagers at the fishing pond (and where it is) */
  fishers: Fishers | null = null;
  /** go-kart races at the race track */
  /** the race tracks: the big circuit, and the Snow and Desert tracks */
  races: Race[] = [];
  /** the race you're in, else the track you're at, else the big circuit */
  get race(): Race | null {
    const p = this.player?.pos;
    return this.races.find(r => r.active) ?? (p ? this.races.find(r => r.near(p)) : undefined) ?? this.races[0] ?? null;
  }
  /** tennis with Baby Mo at the tennis court */
  tennis: Tennis | null = null;
  /** places to play at: archery, basketball & football, the horse course, the ice rink */
  activities: Activity[] = [];
  farm: Farm | null = null;
  /** after the 28 letters: the Iqro journey (syllables, words, surahs) */
  iqro!: IqroQuest;
  /** the activity going on now, if any */
  get playing() { return this.activities.find(a => a.active) ?? null; }
  /**
   * Stop whatever game you're in (a race, the stadium, tennis, archery…) and get off a ride, before
   * going somewhere else or starting another game. False if you can't get off (a boat out at sea).
   */
  leaveGames(): boolean {
    if (this.fun.riding) this.fun.dismount();
    if (this.fun.riding) return false;
    for (const r of this.races) if (r.active) r.quit();
    this.playing?.quit();
    if (this.tennis?.active) this.tennis.quit();
    return true;
  }
  /** Full BabyMo Craft (the one-time unlock in the app); `devFull` lets tests and screenshots see everything */
  devFull = false;
  get full() { return store.full || this.devFull; }
  setFull(v: boolean) { this.devFull = v; }
  /** may this be used now? If not, the unlock card shows (at most every few seconds for things you walk into) */
  private lockAt = -1e9;
  can(what: string, quiet = false) {
    if (allowed(this.full, what, this.stats.letters.length)) return true;
    const now = performance.now();
    if (!quiet || now - this.lockAt > 12000) { this.lockAt = now; this.ui.unlock(what); }
    return false;
  }
  private dzAt = -1e9; private dzLast: Record<string, number> = {};
  /**
   * A good word for the moment, the way a Muslim family says it: Alhamdulillah when something good
   * happens, Subhanallah at something beautiful, Masya Allah for something well done, Astaghfirullah
   * after a mistake, Bismillah to begin, Insya Allah for next time. Shown and said, not too often.
   */
  goodWord(what: string, force = false, silent = false) {
    const m = MOMENTS[what] ?? (what in DZIKIR ? what as Moment : undefined); if (!m) return false;
    const now = performance.now();
    if (!force && !canSay(now, this.dzAt, this.dzLast[m])) return false;
    this.dzAt = now; this.dzLast[m] = now;
    const d = DZIKIR[m];
    this.ui.dzikir(d.ar, d.say + '!', t2(d.mean));
    // Baby Mo says it in his recorded Arabic voice when there's a clip for it, else the device reads the Latin
    // (never over a letter, a du'a or a game's own read-out, like the archery sums: then the word is only shown)
    if (this.settings.moVoice && !silent && !Speech.busy(0)) { if (clipFor(d.ar, 'ar')) Speech.say(d.ar, d.say); else Speech.talk(d.say, 'id', false, 0); }
    return true;
  }
  /** a streak of right answers / good shots: praise that grows (Masya Allah → Subhanallah → Barakallahu fik → Allahu Akbar) */
  praiseStreak(n: number) {
    const m = streakWord(n); if (!m) return false;
    const key = Object.keys(MOMENTS).find(k => MOMENTS[k] === m)!;
    return this.goodWord(key, true);
  }
  /** English word cards: praise, animals, fruits */
  english!: English;
  private attackCd = 0;
  /** extra quarter turns for the next furniture / turned block you place (the rotate button) */
  placeRot = 0;
  private blockGhost!: THREE.Group;
  private aimDeco: ReturnType<Decor['raycast']> = null;
  gameEvent: { p: Prayer; /** when the villagers stop waiting (real ms) */ untilMs: number; attended: boolean; prayed?: boolean } | null = null;
  /** the prayer together in progress (everyone moves as one) */
  jamaah: Jamaah | null = null;
  private rowStill = 0;
  private stepAcc = 0; private stepPrev: THREE.Vector3 | null = null; private stepPrevD = 0;
  private rowMark: THREE.Mesh | null = null;
  private lastHour = 0;
  private timers = { hud: 0, slow: 0, save: 0, tip: 60, real: 0 };
  private lastJumpTap = 0;
  private iftarDay = -1;
  private dirtySave = false;
  private saveCount = 0;
  private saveFails = 0;
  /** why the saved world could not be opened (e.g. made by a newer version), or null */
  unreadable: string | null = null;
  private loadedFrom: 'main' | 'backup' | 'none' = 'none';
  private backupEdits: unknown;
  private prayingPose = false;
  /** the Ramadan iftar picnic: when everyone walks on to the masjid (real ms), -1 when not */
  private picnicToMasjid = -1;
  /** last thing placed, so a mis-tap can be undone for a few seconds */
  /** light graphics came on by itself after a graphics problem: tell the grown-ups once */
  private gfxNote = false;
  undo: { cells: [number, number, number, number][]; refund: [number, number][]; until: number } | null = null;

  constructor() {
    const canvas = document.getElementById('game') as HTMLCanvasElement;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !isTouch, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // iOS can take the 3D view away under memory pressure: save, then offer a fresh start
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); markGfxTrouble(); this.settings.lowGfx = true; if (this.running) void this.save(); showFatal('gl'); });
    this.input = new Input(canvas);
    this.fx = new FX(this.scene);
    this.ui = new UI(this);
    const hg = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004));
    this.highlight = new THREE.LineSegments(hg, new THREE.LineBasicMaterial({ color: 0x152230, transparent: true, opacity: 0.55 }));
    this.highlight.visible = false;
    this.scene.add(this.highlight);
    // crack overlay shown on the block being mined (5 stages)
    for (let st = 0; st < 5; st++) {
      const c = document.createElement('canvas'); c.width = c.height = 32;
      const x = c.getContext('2d')!; x.strokeStyle = 'rgba(20,20,20,0.75)'; x.lineWidth = 2; x.lineCap = 'square';
      let seed = 7; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
      for (let k = 0; k <= st * 2 + 1; k++) {
        let px = 16, py = 16; const ang = rnd() * Math.PI * 2;
        x.beginPath(); x.moveTo(px, py);
        for (let j = 0; j < 3 + st; j++) { px += Math.cos(ang + (rnd() - 0.5) * 1.4) * 4; py += Math.sin(ang + (rnd() - 0.5) * 1.4) * 4; x.lineTo(Math.round(px), Math.round(py)); }
        x.stroke();
      }
      const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; this.crackTex.push(t);
    }
    this.crack = new THREE.Mesh(new THREE.BoxGeometry(1.01, 1.01, 1.01), new THREE.MeshBasicMaterial({ map: this.crackTex[0], transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    this.crack.visible = false;
    this.scene.add(this.crack);
    this.scene.add(this.camera);
    this.camera.add(this.viewModel);
    addEventListener('resize', () => this.resize()); this.resize();
    this.inv.onChange = () => { this.ui.refreshHotbar(); this.dirtySave = true; };
    this.input.onKey = code => this.onKey(code);
    this.input.bindTouch(document.getElementById('stick')!, document.getElementById('knob')!, {
      jump: document.getElementById('bJump')!, mine: document.getElementById('bMine')!, use: document.getElementById('bUse')!, down: document.getElementById('bDown')!,
    });
    document.getElementById('bJump')!.addEventListener('touchstart', () => this.jumpTap());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(); else { void store.recheck(); if (this.running) this.checkNewDay(); } });
    addEventListener('pagehide', () => this.save());
    Speech.init();
    this.refreshTimes();
  }

  resize() {
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
  }

  // ---------- boot ----------
  async boot() {
    void store.init(); // ask the App Store early, so a purchase approved meanwhile is seen on the start screen
    const [rawMeta, rawBackup] = await Promise.all([Save.get('meta'), Save.get<any>('backup')]);
    const res = chooseSave(rawMeta, rawBackup);
    if (res.error) {
      console.warn('[save] main save unusable:', res.error, '→', res.source);
      // keep the unreadable save so nothing is ever thrown away silently
      // keep the built world too, and never overwrite an earlier rescued copy
      if (!(await Save.get('broken'))) await Save.put('broken', { meta: rawMeta, edits: await Save.get('edits'), backup: rawBackup, at: Date.now(), error: res.error });
      this.unreadable = res.source === 'none' ? res.error : null;
    }
    if (res.repaired.length) console.warn('[save] repaired fields:', res.repaired.join(', '));
    this.loadedFrom = res.source;
    this.backupEdits = res.source === 'backup' ? rawBackup.edits : undefined;
    const meta: any = res.meta;
    if (meta?.settings) Object.assign(this.settings, meta.settings);
    // the island now follows the real clock of the player's city by default (prayer times as in real life);
    // older saves move over once (a grown-up can still pick a fast 12/24/48-minute day in the settings)
    this.settings.clockV2 = true;
    // the island's day runs at its own speed again (lively days, weather, races); the PRAYER moments follow the
    // real prayer times of the player's town (realPrayerTick). Saves moved to the real clock by the version
    // before this go back once; a grown-up can still choose "Real clock of your town" in the settings.
    if (!this.settings.clockV3) { if (this.settings.dayMinutes === 0) this.settings.dayMinutes = 24; this.settings.clockV3 = true; }
    // the method now follows the place's country by default (as in the Baby Mo app): the old default (Kemenag) becomes
    // automatic, which is still Kemenag in Indonesia; a method a grown-up chose elsewhere is kept
    if (!this.settings.methodV2) { const m = this.settings.method as string; this.settings.method = m === 'kemenag' ? 'auto' : m === 'ummalqura' ? 'umm' : this.settings.method; this.settings.methodV2 = true; }
    // older iPads/phones Safari can't tell apart by memory move to light graphics once (a grown-up can turn it off);
    // after the 3D view was lost or the game failed to start, light graphics stays on until a grown-up turns it off
    if (!this.settings.gfxV2) { if (olderDevice(thisDevice())) this.settings.lowGfx = true; this.settings.gfxV2 = true; }
    if (hadGfxTrouble() && !this.settings.lowGfx) { this.settings.lowGfx = true; this.gfxNote = true; }
    setLang(meta?.lang ?? getLang());
    this.ui.labels();
    this.ui.showStart(meta ?? null, fresh => { this.start(fresh ? null : meta).catch(e => showFatal('start', e)); });
    this.loop();
  }

  private async start(meta: any) {
    SFX.warm();
    void store.init(); // the app: is Full BabyMo Craft unlocked? (the website stays the free part)
    this.ui.loading(0);
    await new Promise(r => setTimeout(r, 30));
    if (!meta) {
      // starting fresh: an older world on this device is kept as "previous" (even one this version can't
      // read, e.g. from a newer version), so a parent can bring it back from the parents' area later
      const [oldMeta, oldEdits] = await Promise.all([Save.get('meta'), Save.get('edits')]);
      if (oldMeta) await Save.put('previous', { meta: oldMeta, edits: oldEdits, at: Date.now() });
      await Save.del('meta'); await Save.del('edits');
    }
    if (this.gfxNote) setTimeout(() => this.ui.toast(tr('🍃 Grafik ringan dinyalakan supaya pulau tetap lancar (bisa diubah di Untuk orang tua).', '🍃 Light graphics is on to keep the island running smoothly (change it in For parents).'), 5000), 2500);
    if (Save.memoryOnly) setTimeout(() => this.ui.toast(tr('⚠️ Penyimpanan tidak tersedia: progres hilang saat aplikasi ditutup.', '⚠️ Storage isn’t available: progress will be lost when the app closes.'), 6000), 4000);
    this.seed = meta?.seed ?? Math.floor(Math.random() * 1e9);
    if (meta) {
      this.hour = meta.hour ?? 7.5; this.day = meta.day ?? 1;
      this.stats = Object.assign(newStats(), meta.stats);
      this.questsDone = new Set(meta.questsDone ?? []);
      this.claimed = new Set(meta.claimed ?? []);
      this.saplings = meta.saplings ?? [];
    }
    // letter blocks are drawn on canvases: make sure the Arabic font is ready first
    try {
      await Promise.race([
        Promise.all([document.fonts.load('700 40px "Scheherazade New"', LETTERS.map(l => l.g).join('')), document.fonts.load('800 12px Nunito', 'ALIF')]),
        new Promise(r => setTimeout(r, 2500)),
      ]);
    } catch { /* fall back to system fonts */ }
    const tex = buildTextureArray();
    initMesherTables();
    this.uniforms = {
      uMap: { value: tex }, uDay: { value: 1 }, uSkyTint: { value: new THREE.Color(1, 1, 1) }, uFogColor: { value: new THREE.Color(0xbfe6f5) },
      uFogNear: { value: 50 }, uFogFar: { value: 90 }, uTime: { value: 0 }, uUnderwater: { value: 0 }, uLamp: { value: 0 }, uWind: { value: 0.4 },
    };
    this.gen = new Generator(this.seed);
    this.world = new World(this.gen, this.uniforms);
    this.deco = new Decor(this.scene);
    this.bugs = new BugSwarm(this.scene, this.world);
    this.bugs.onBump = b => this.bugBump(b);
    this.fishing = new Fishing(this.scene);
    this.fishCoach = new FishCoach(this);
    this.english = new English(this);
    this.iqro = new IqroQuest(this);
    this.blockGhost = this.makeBlockGhost();
    if (meta) {
      this.deco.load(cleanDeco(meta.deco));
      this.world.facing = Save.deserializeEdits(cleanEdits(meta.facing, CS * CS * H).edits);
      const raw = this.loadedFrom === 'backup' ? this.backupEdits : await Save.get('edits');
      const { edits, dropped } = cleanEdits(raw, CS * CS * H);
      if (dropped) console.warn('[save] dropped', dropped, 'bad edit entries');
      this.world.edits = Save.deserializeEdits(edits);
      this.saveCount = meta.saves ?? 0;
      // a known-good copy from the start of this session, used if the main save breaks later
      if (this.loadedFrom === 'main') Save.put('backup', { meta, edits, at: Date.now() });
    }
    Save.requestPersist();
    this.scene.add(this.world.group);
    this.sky = new Sky(this.scene, this.uniforms);
    this.ents = new Entities(this.scene, this.world, this.seed);
    this.world.onChunkGenerated = c => this.ents.spawnForChunk(c);
    this.world.onChunkUnloaded = c => this.ents.despawnChunk(c);
    this.ents.onStartle = a => SFX.critter(a.kind);
    this.ents.onGreet = () => SFX.chime();
    this.ambient = new Ambient(this.scene, this.world);
    this.ambient.onSplash = (x, y, z, near) => { this.fx.sparkle(x, y, z, 6, 0xbfe9ff, 1.2); if (near) SFX.splash(); };
    this.player = new Player(this.world);
    this.player.onStep = () => { const q = this.player.pos; SFX.stepMat(matOf(this.world.get(Math.floor(q.x), Math.floor(q.y - 0.2), Math.floor(q.z)))); };
    this.player.onSplash = () => SFX.splash();
    this.player.onLand = () => SFX.hit(true);
    if (meta?.player) {
      const p = meta.player;
      this.player.pos.set(p.x, p.y, p.z); this.player.yaw = p.yaw; this.player.pitch = p.pitch; this.player.flying = !!p.flying;
    } else { this.player.pos.copy(SPAWN); this.player.yaw = 0; }
    this.player.visY = this.player.pos.y;
    if (meta?.inv) this.inv.load(meta.inv);
    else this.starterKit();
    this.applySettings();

    // villagers & Baby Mo
    const G = VILLAGE_Y + 1;
    this.ents.addNpc(new Npc('ustadz', tr('Ayah Ibrahim', 'Dad Ibrahim'), { ...AYAH }, new THREE.Vector3(-15.5, G, 17.5), this.world));
    this.ents.addNpc(new Npc('aminah', 'Bu Aminah', { skin: '#E8B892', shirt: 0xf2a33a, shirtDark: 0xc97f1f, hijab: 0x9b59b6, robe: true, lashes: true, adult: true, smile: 'soft', collar: 0xffffff, cuff: 0xffffff, backpack: null, emblem: null, shoes: 0x7a4a2a, shoeStripe: 0x7a4a2a }, new THREE.Vector3(-7.5, G, 10.5), this.world));
    this.ents.addNpc(new Npc('yusuf', 'Kakek Yusuf', { skin: '#D7A27F', shirt: 0x3fa34d, pants: 0x5b4636, pantsBand: 0x4a382a, peci: 0x222222, beard: '#e8e8e8', hair: 0xdddddd, adult: true, smile: 'soft', collar: 0xffffff, cuff: 0xffffff, backpack: null, emblem: null, shoes: 0x3b2a20, shoeStripe: 0x3b2a20 }, new THREE.Vector3(9.5, G, 12.5), this.world));
    this.ents.mo = new Companion(this.world, () => ({ pos: this.player.pos, yaw: this.player.yaw, fp: this.settings.cam === 'first' }));
    this.ents.mo.pos.set(this.player.pos.x + 1.5, this.player.pos.y, this.player.pos.z + 1);
    this.scene.add(this.ents.mo.rig.root);
    this.buildAvatar();
    this.kid = new Kid(this);
    this.fun = new Fun(this);
    this.fun.restorePet();
    this.festive = new Festive(this);
    this.places = new Places(this);
    this.sanctuary = new Sanctuary(this);
    this.kites = new Kites(this);
    this.treasure = new Treasure(this);
    this.weather = new Weather(this);
    this.projects = new Projects(this);
    this.projects.restore();
    this.deeds = new Deeds(this);
    this.sky.roofAt = (x, z) => this.world.heightAt(x, z);
    this.thirst = new Thirst(this);
    this.bedtime = new Bedtime(this);
    const gl = this.gen.landmarks.find(l => l.id === 'grand_masjid'), gs = gl ? grandSite(gl) : null;
    if (gl && gs) { this.sites.push(gs); this.congregation = new Congregation(this, gs, new THREE.Vector3(...gl.at!.imam)); }
    this.beacons = new Beacons(this.scene, this.sites);
    const fp = this.gen.landmarks.find(l => l.id === 'fish_pond');
    if (fp?.at?.spot) this.fishers = new Fishers(this, fp);
    for (const kind of ['main', 'snow', 'desert'] as const) {
      const rt = this.gen.landmarks.find(l => l.id === TRACK_ID[kind]);
      if (rt?.at?.centre) this.races.push(new Race(this, rt, kind));
    }
    const tc = this.gen.landmarks.find(l => l.id === 'tennis');
    if (tc?.at?.centre) this.tennis = new Tennis(this, tc);
    const ar = this.gen.landmarks.find(l => l.id === 'archery');
    if (ar?.at?.shoot) this.activities.push(new Archery(this, ar));
    const sp = this.gen.landmarks.find(l => l.id === 'sports');
    if (sp?.at?.hoop) this.activities.push(new Basketball(this, sp), new Soccer(this, sp));
    const hf = this.gen.landmarks.find(l => l.id === 'horse_farm');
    if (hf?.at?.track) this.activities.push(new HorseFarm(this, hf));
    const fm = this.gen.landmarks.find(l => l.id === 'farm');
    if (fm?.at?.pen) { this.farm = new Farm(this, fm); this.activities.push(this.farm); }
    const ir = this.gen.landmarks.find(l => l.id === 'ice_rink');
    if (ir?.at?.rink) this.activities.push(new IceRink(this, ir));
    const sd = this.gen.landmarks.find(l => l.id === 'stadium');
    if (sd?.at?.goal) this.activities.push(new Stadium(this, sd));
    const sc = this.gen.landmarks.find(l => l.id === 'sky_city');
    this.skyRings = sc?.at?.ring0 ? new SkyRings(this, sc) : null;
    this.sea = new SeaLife(this);
    this.nature = new Nature(this);
    const lg = this.gen.landmarks.find(l => l.id === 'lagoon');
    if (lg?.at?.shop) this.activities.push(new DiveShop(this.sea, lg));
    this.eid = new Eid(this);
    this.eid.refresh();
    this.sky.setMoonPhase(moonPhase(new Date()));

    // pre-generate the area around the player
    const total = 30;
    for (let i = 0; i < 400; i++) {
      const pending = this.world.update(this.player.pos.x, this.player.pos.z, 40);
      this.ui.loading(Math.min(1, (total - Math.min(total, pending)) / total * 0.6 + i / 400 * 0.4));
      await new Promise(r => setTimeout(r, 0));
      if (pending === 0 && i > 3) break;
    }
    // make sure we're not inside a block
    while (this.player.collides(this.player.pos.x, this.player.pos.y, this.player.pos.z) && this.player.pos.y < H) this.player.pos.y += 1;
    this.player.visY = this.player.pos.y;

    const today = new Date().toDateString();
    if (!this.stats.days.includes(today)) this.stats.days.push(today);
    this.ui.loading(null);
    this.ui.showHud(true);
    this.ui.refreshHotbar();
    this.ui.updateHud();
    this.running = true;
    // on the real clock, opening the game just after a prayer time (up to 20 minutes) still brings that prayer
    if (!this.settings.dayMinutes) {
      this.hour = placeHour(new Date(), this.loc.lng, this.loc.tz);
      // on the real clock a new day starts with each new date in the town, even between sessions
      const today = this.townDate(); if (this.stats.clockDate && this.stats.clockDate !== today) this.day++; this.stats.clockDate = today;
    }
    this.lastHour = this.hour;
    setTimeout(() => this.realPrayerTick(), 4000); // (a prayer time that began just before the game was opened)
    if (this.loc.guess === 'unknown') this.guessTownFromZone();
    Music.setEnabled(this.settings.music);
    this.kid.start(!meta);
    // players who found all 28 letters before the hero suits came: show them once
    if (this.stats.letters.length >= 28 && !this.stats.suitsShown) setTimeout(() => { if (this.running) this.suitsUnlocked(); }, 6000);
    if (meta && !this.kid.tutorialActive()) setTimeout(() => this.festive.dailyGift(), 2500);
    // the greeting also tells how long we can play today (the sun by the clock counts it down)
    const playLine = this.playLeftLine(true);
    if (!meta) {
      setTimeout(() => this.ui.say(tr('Assalamu’alaikum! Aku Baby Mo. Ayo main bersamaku! 🌙', 'Assalamu’alaikum! I’m Baby Mo. Come and play with me! 🌙'), 'pose-05'), 700);
      // (a new player: the tutorial talks first; the play time comes once it's done, see kid.ts)
    } else {
      setTimeout(() => this.ui.say(tr('Assalamu’alaikum, selamat datang kembali! 😊', 'Assalamu’alaikum, welcome back! 😊') + (playLine ? ' ' + playLine : ''), 'pose-05', playLine ? 9000 : undefined), 600);
    }
    this.checkQuests(true);
    this.save();
    if (this.loadedFrom === 'backup') setTimeout(() => this.ui.toast(tr('💾 Simpanan terakhir rusak, jadi kami pulihkan cadangannya.', '💾 The last save was damaged, so we restored the backup.'), 5000), 1500);
  }

  private starterKit() {
    this.inv.slots.fill(null);
    if (this.settings.mode === 'creative') {
      [B.GRASS, B.PLANKS, B.MARBLE, B.GOLD_TILE, B.MOSAIC, B.GLASS, B.LANTERN, B.BRICK, B.WOOL_RED].forEach((id, i) => (this.inv.slots[i] = { id, n: 64 }));
    } else {
      this.inv.add(I.DATES, 3); this.inv.add(B.LANTERN, 2); this.inv.add(B.PLANKS, 6); this.inv.add(I.APPLE, 2);
    }
    this.inv.sel = 0;
  }

  buildAvatar() {
    if (this.avatar) this.scene.remove(this.avatar.root);
    const girl = this.settings.avatar === 'girl';
    // older saves used the first outfit defaults; move them to the new blue look
    if (this.settings.outfit && !this.settings.outfitV2) {
      const o0 = this.settings.outfit;
      if ((o0.shirt === 's_teal' || o0.shirt === 's_red') && (o0.hat === 'peci' || girl)) { o0.shirt = 's_blue'; o0.hat = 'none'; }
    }
    // Baby Ais now wears pink by default
    if (girl && this.settings.outfit && !this.settings.outfitV3 && this.settings.outfit.shirt === 's_blue' && this.settings.outfit.hijab === 'h_teal') { this.settings.outfit.shirt = 's_pink'; this.settings.outfit.hijab = 'h_pink'; }
    this.settings.outfitV3 = true;
    // a daily play limit of one hour is now the default; older saves that never chose one get it too
    if (!this.settings.limitV2) { if (!this.settings.playLimit) this.settings.playLimit = 60; this.settings.limitV2 = true; }
    this.settings.outfitV2 = true;
    const o = this.settings.outfit ??= defaultOutfit(girl);
    const shirt = outfitItem(o.shirt)?.color ?? (girl ? 0xf28fa6 : 0x2f6fde);
    const hat = outfitItem(o.hat);
    const opts = girl ? AISYAH(shirt, outfitItem(o.hijab)?.color ?? 0xf48aa3) : ADAM_HERO(shirt);
    if (!girl && (hat?.id === 'peci' || hat?.id === 'peci_gold')) opts.peci = hat.color;
    // "my look" from a photo: only the colours are kept
    const lk = this.settings.look;
    if (lk) {
      opts.skin = '#' + lk.skin.toString(16).padStart(6, '0'); opts.hair = lk.hair; opts.shirt = lk.shirt; opts.pants = lk.pants;
      opts.shirtDark = undefined; opts.pantsBand = undefined;
    }
    // a hero suit colours the whole outfit (it wins over the photo colours too)
    const su = o.suit ? outfitItem(o.suit)?.suit : undefined;
    if (su) {
      const top = outfitItem(o.suit!)!.color!;
      Object.assign(opts, { shirt: top, shirtDark: shadeHex(top, 0.82), pants: su.pants, pantsBand: su.belt, shoes: su.boots, sole: su.boots, shoeStripe: su.belt, cuff: su.gloves, collar: su.belt, belt: su.belt, emblem: null, hoodie: false, backpack: null });
      if (girl) { opts.hijab = su.hijab; opts.pantsBand = su.belt; }
    }
    this.avatar = buildBlocky(opts);
    dressUp(this.avatar, o, girl, 0.66);
    this.scene.add(this.avatar.root);
    this.heldId = -1;
  }

  applySettings() {
    const s = this.settings;
    audioState.sfx = s.sfx; audioState.music = s.music;
    if (this.running) Music.setEnabled(s.music);
    this.input.sensitivity = s.sens;
    this.inv.creative = s.mode === 'creative';
    if (!this.inv.creative && this.player) this.player.flying = false;
    if (this.world) { const base = s.lowGfx ? Math.min(s.dist, 3) : s.dist; this.world.radius = Math.max(Math.min(2, base), base - this.fps.cuts); } // (minus any step the frame-rate watch took)
    this.renderer.setPixelRatio(s.lowGfx ? 1 : Math.min(devicePixelRatio, isTouch ? 1.5 : 2));
    this.fx.lite = s.lowGfx;
    this.camera.far = 600;
    this.ui.refreshHotbar();
    this.saveSoon();
  }

  /** the date the prayer times were last worked out on */
  private timesDay = '';
  refreshTimes() {
    const now = new Date(); this.timesDay = this.townDate(now);
    // (the town's own calendar day: a town ahead of or behind the device may already be on another date)
    const [Y, M, D] = this.timesDay.split('-').map(Number);
    this.realTimes = timesFor(this.loc.lat, this.loc.lng, new Date(Y, M - 1, D, 12), this.settings.method, this.loc.cc);
    // the in-game day uses the same shape. Keep it sane for far-north places.
    const hs = hoursOf(this.realTimes, this.loc.lng, this.loc.tz);
    // (far north in summer Isha can come after midnight: it is still right; the island's sky keeps it just before midnight)
    if (hs.isha < hs.maghrib) hs.isha = Math.min(23.9, hs.maghrib + 1.2);
    const ok = hs.fajr < hs.sunrise && hs.sunrise < hs.dhuhr && hs.dhuhr < hs.asr && hs.asr < hs.maghrib && hs.maghrib < hs.isha;
    this.schedule = ok ? hs : { fajr: 4.6, sunrise: 5.9, dhuhr: 12, asr: 15.2, maghrib: 18, isha: 19.2 };
    this.ramadhan = ramadhanStatus(now);
    this.sky?.setMoonPhase(moonPhase(now));
    this.eid?.refresh();
  }
  setLocation(l: Loc) { this.loc = l; saveLocation(l); this.refreshTimes(); this.saveSoon(); }

  // ---------- helpers for UI ----------
  pause(on: boolean) {
    this.paused = on;
    if (on) { this.input.reset(); document.exitPointerLock?.(); } // a pop-up opening mid-touch must not leave anything held down
  }
  toggleCamera() { this.settings.cam = this.settings.cam === 'third' ? 'first' : 'third'; this.saveSoon(); }
  /** the next REAL prayer in the town (after Isha: tomorrow's Fajr, about a day later) */
  nextRealPrayer(now = new Date()): { p: Prayer; at: Date } {
    for (const p of PRAYERS) if (this.realTimes[p] > now) return { p, at: this.realTimes[p] };
    return { p: 'fajr', at: new Date(+this.realTimes.fajr + 86_400_000) };
  }
  nextGamePrayer(): { p: Prayer; h: number } {
    for (const p of PRAYERS) if (this.schedule[p] > this.hour) return { p, h: this.schedule[p] };
    return { p: 'fajr', h: this.schedule.fajr };
  }
  /** a landmark the child chose to follow from the journal (the golden arrow points there instead) */
  exploreTarget: string | null = null;
  /** the masjid the golden arrow points to: the one you asked for, or the nearest one while a prayer waits */
  masjidTarget(): MasjidSite | null {
    const p = this.player?.pos, ev = this.gameEvent; if (!p) return null;
    if (this.masjidGuide) return this.masjidGuide;
    if (ev && !ev.prayed && !this.jamaah && !this.siteAt(p)) return nearestSite(this.sites, p);
    return null;
  }
  compass() {
    let best: { rot: number; dist: number; ta: number; landmark?: string; masjid?: boolean } | null = null, bd = Infinity;
    const p = this.player?.pos; if (!p) return null;
    const ms = this.masjidTarget();
    if (ms) {
      const ta = Math.atan2(ms.spot.x - p.x, ms.spot.z - p.z), la = Math.atan2(-Math.sin(this.player.yaw), -Math.cos(this.player.yaw));
      return { rot: -(ta - la), ta, dist: Math.hypot(ms.spot.x - p.x, ms.spot.z - p.z), landmark: '🕌', masjid: true };
    }
    const lm: { x: number; z: number; icon: string } | null | undefined = this.exploreTarget ? (this.sanctuary?.target(this.exploreTarget) ?? this.treasure?.target(this.exploreTarget) ?? this.gen.landmarks.find(l => l.id === this.exploreTarget)) : null;
    if (lm) {
      const ta = Math.atan2(lm.x + 0.5 - p.x, lm.z + 0.5 - p.z), la = Math.atan2(-Math.sin(this.player.yaw), -Math.cos(this.player.yaw));
      return { rot: -(ta - la), ta, dist: Math.hypot(lm.x + 0.5 - p.x, lm.z + 0.5 - p.z), landmark: lm.icon };
    }
    const have = new Set(this.stats.letters);
    // the free part: once its 7 letters are found, the other shrines need Full BabyMo Craft, so the compass
    // shows a free place not visited yet instead
    const freeDone = !this.full && have.size >= FREE_LETTERS;
    if (freeDone) {
      const seen = new Set(this.stats.discovered ?? []);
      let lmBest: { x: number; z: number; icon: string } | null = null, ld = Infinity;
      for (const l of this.gen.landmarks) { if (seen.has(l.id) || LOCKED.has(l.id)) continue; const d = Math.hypot(l.x - p.x, l.z - p.z); if (d < ld) { ld = d; lmBest = l; } }
      if (!lmBest) return null;
      const ta = Math.atan2(lmBest.x + 0.5 - p.x, lmBest.z + 0.5 - p.z), la = Math.atan2(-Math.sin(this.player.yaw), -Math.cos(this.player.yaw));
      return { rot: -(ta - la), ta, dist: ld, landmark: lmBest.icon };
    }
    for (const s of this.gen.shrines) {
      if (have.has(s.letter)) continue;
      const d = Math.hypot(s.x + 0.5 - p.x, s.z + 0.5 - p.z);
      if (d < bd) {
        bd = d;
        const ta = Math.atan2(s.x + 0.5 - p.x, s.z + 0.5 - p.z);
        const la = Math.atan2(-Math.sin(this.player.yaw), -Math.cos(this.player.yaw));
        best = { rot: -(ta - la), ta, dist: d };
      }
    }
    // all the letters found: the compass points to the next Iqro book
    const bk = this.iqro?.stone;
    if (!best && bk) {
      const ta = Math.atan2(bk[0] - p.x, bk[2] - p.z), la = Math.atan2(-Math.sin(this.player.yaw), -Math.cos(this.player.yaw));
      return { rot: -(ta - la), ta, dist: Math.hypot(bk[0] - p.x, bk[2] - p.z), landmark: '📖' };
    }
    return best;
  }
  /** (for the tests: whether the music and effects are playing) */
  soundState() { return soundState(); }
  /** the next 3 quests not done yet (the iftar, suhoor and takjil quests only in Ramadan) */
  activeQuests() {
    const ram = this.ramadhan?.inRamadhan, full = this.full;
    const open = QUESTS.filter(q => !this.questsDone.has(q.id) && (ram || !RAMADAN_QUESTS.has(q.id)) && (full || !FULL_QUESTS.has(q.id)) && this.questPossible(q.id));
    // a quest that can't be done right now waits behind the others, so the card always shows something to do
    return [...open.filter(q => !this.questWaits(q.id)), ...open.filter(q => this.questWaits(q.id))].slice(0, 3);
  }
  /** quests a grown-up switched off: no prayer moments without the reminders, no beetles when they're off */
  questPossible(id: string) {
    if (id === 'jamaah') return this.settings.reminders !== false;
    if (id === 'beetles') return this.settings.beetles !== false;
    return true;
  }
  /** praying together only works at a prayer time (the real times of the town): until then it waits */
  questWaits(id: string) { return id === 'jamaah' && !(this.gameEvent && !this.gameEvent.prayed); }
  /** a line under a waiting quest: when it can be done ("Next prayer: Asr 15:12") */
  questWhen(id: string): string {
    if (id !== 'jamaah' || !this.questWaits(id) || !this.realTimes) return '';
    const np = this.nextRealPrayer();
    return tr(`🕐 Sholat berikutnya: ${prayerName(np.p)} ${fmtTime(np.at, this.loc.lng, this.loc.tz)}`, `🕐 Next prayer: ${prayerName(np.p)} ${fmtTime(np.at, this.loc.lng, this.loc.tz)}`);
  }
  stations(): Set<Station> {
    const s = new Set<Station>(); const p = this.player.pos;
    for (let x = -4; x <= 4; x++) for (let y = -2; y <= 3; y++) for (let z = -4; z <= 4; z++) {
      const id = this.world.get(Math.floor(p.x) + x, Math.floor(p.y) + y, Math.floor(p.z) + z);
      if (id === B.WORKBENCH) s.add('workbench'); else if (id === B.FURNACE || id === B.CAMPFIRE) s.add('furnace'); // (a campfire grills like a furnace)
    }
    return s;
  }
  craft(r: Recipe) {
    // cooking at the furnace: a little timing game first (the food is always made)
    if (r.tag === 'cook' && !this.inv.creative) {
      if (!r.ins.every(([id, n]) => this.inv.count(id) >= n) || !this.stations().has('furnace')) { SFX.error(); return false; }
      this.ui.cookGame(r, q => this.finishCook(r, q));
      return true;
    }
    const ok = doCraft(this.inv, r, this.stations());
    if (ok) {
      SFX.craft(); haptic(10);
      this.ui.bumpSlot(r.out);
      this.anim.play('build');
      const q = this.player.pos;
      this.fx.sparkle(q.x - Math.sin(this.player.yaw) * 1.2, this.player.visY + 1.2, q.z - Math.cos(this.player.yaw) * 1.2, 10, 0xffd874, 1.5);
      this.stats.crafted[r.out] = (this.stats.crafted[r.out] || 0) + 1;
      this.kid.reward('craft');
      this.ui.toast(tr('✨ Berhasil membuat ', '✨ Made ') + t2(nameOf(r.out)) + (r.n > 1 ? ' ×' + r.n : ''));
      this.checkQuests();
    } else SFX.error();
    return ok;
  }
  /** the recipe that makes `out` (first match) — used by the tests and the guide */
  findRecipe(out: number) { return RECIPES.find(r => r.out === out)!; }
  /** after the cooking game: use the ingredients, give the dish (+1 when perfect), practice */
  private finishCook(r: Recipe, q: 'perfect' | 'good' | 'crispy') {
    if (!doCraft(this.inv, r, this.stations())) return;
    const extra = q === 'perfect' ? 1 : 0;
    if (extra) this.inv.add(r.out, extra);
    this.stats.cooked = (this.stats.cooked || 0) + 1;
    if (q === 'perfect') this.stats.perfectCooks = (this.stats.perfectCooks || 0) + 1;
    this.stats.crafted[r.out] = (this.stats.crafted[r.out] || 0) + 1;
    this.addXp('cooking', q === 'perfect' ? 4 : q === 'good' ? 3 : 2);
    this.ui.bumpSlot(r.out); this.anim.play('build');
    this.kid.reward('craft', q === 'perfect' ? 3 : 1);
    this.checkQuests(); this.saveSoon();
  }
  calendarUnlocked() { return this.ramadhan.inRamadhan ? this.ramadhan.day : Math.min(30, Math.max(1, this.stats.days.length)); }
  claimDay(n: number) {
    if (this.claimed.has(n)) return;
    const c = CALENDAR[n - 1];
    this.claimed.add(n);
    this.inv.add(c.reward[0], c.reward[1]);
    SFX.quest(); this.ents.mo.celebrate = 2; this.kid.reward('calendar'); this.goodWord('gift', true);
    this.saveSoon();
  }
  /** walking up to the iftar mat at Maghrib invites you to break the fast together */
  private picnicCheck() {
    if (!this.festive.nearPicnic() || this.stats.picnicDay === this.day || this.ui.isOpen()) return;
    this.stats.picnicDay = this.day;
    this.ui.dialog({
      face: '🧕', who: 'Bu Aminah',
      text: tr('Ayo berbuka bersama, Nak! Duduk di sini. Ini takjil untukmu 🍽️', 'Come and break the fast with us, dear! Sit here. This takjil is for you 🍽️'),
      buttons: [{ label: tr('Bismillah 🤲', 'Bismillah 🤲'), cls: 'gold', fn: () => {
        this.stats.iftar++; this.stats.gave++; this.kid.reward('iftar'); this.ui.confetti(30); this.amal('iftar');
        this.inv.add(I.TAKJIL, 1); this.ui.pickup(I.TAKJIL, 1);
        this.ui.duaCard(DUAS.iftar, tr('🌇 Doa berbuka puasa', '🌇 Du’a for breaking the fast'));
        this.checkQuests();
      } }],
    });
  }

  setUndo(cells: [number, number, number, number][], refund: [number, number][]) {
    this.undo = { cells, refund, until: performance.now() + 6000 };
    this.ui.showUndo(true);
  }
  doUndo() {
    const u = this.undo; if (!u) return;
    this.undo = null; this.ui.showUndo(false);
    let removed = 0;
    for (const [x, y, z, id] of u.cells) if (this.world.get(x, y, z) === id) { this.world.set(x, y, z, B.AIR); removed++; }
    for (const [id, n] of u.refund) this.inv.add(id, n);
    this.stats.placed = Math.max(0, this.stats.placed - removed);
    this.saplings = this.saplings.filter(s => !u.cells.some(([x, y, z]) => s.x === x && s.y === y && s.z === z));
    SFX.pickup();
    const [x, y, z] = u.cells[0]; this.fx.sparkle(x + 0.5, y + 0.5, z + 0.5, 10, 0xffffff, 1.5);
  }

  /** fast travel to a masjid's door (boys: the men's door, girls: the women's), with Baby Mo */
  goToMasjid(site: MasjidSite) {
    if (this.fun.riding) { this.fun.dismount(); if (this.fun.riding) { this.scene.remove(this.fun.riding.obj); if (this.fun.riding.kind === 'boat') this.inv.add(I.BOAT, 1); this.fun.riding = null; this.ents.mo.seat = null; } }
    this.ui.sleepFade(true);
    setTimeout(() => {
      const d = site.door(this.girl), p = this.player;
      p.pos.copy(d); p.vel.set(0, 0, 0); p.visY = d.y; p.flying = false;
      p.yaw = Math.atan2(-(site.spot.x - d.x), -(site.spot.z - d.z)); // facing the masjid
      this.ents.mo.pos.set(d.x + 1.2, d.y, d.z + 0.6);
      this.masjidGuide = null;
      this.ui.sleepFade(false);
      this.fx.sparkle(d.x, d.y + 1, d.z, 24, 0xffd874, 3); SFX.pickup();
      const ev = this.gameEvent;
      this.ui.say(ev && !ev.prayed
        ? tr(`Sampai di ${site.name[0]}! 🕌 Masuk, lalu berdiri di tanda yang bersinar ✨ di barisan.`, `Here at ${site.name[1]}! 🕌 Go in and stand on the glowing mark ✨ in the row.`)
        : tr(`Sampai di ${site.name[0]}! 🕌`, `Here at ${site.name[1]}! 🕌`), 'alright', 6000);
    }, 600);
  }
  private fireT = 0; private campFire: THREE.Vector3 | null | undefined;
  /** the camp's campfire flickers: flames and sparks rising, and a little smoke */
  private campfireTick(dt: number) {
    if (this.campFire === undefined) { const c = this.gen.landmarks.find(l => l.id === 'camp')?.at?.fire; this.campFire = c ? new THREE.Vector3(...c) : null; }
    const f = this.campFire; if (!f || this.settings.lowGfx || (this.fireT -= dt) > 0) return;
    this.fireT = 0.12;
    if (this.player.pos.distanceTo(f) > 36) return;
    this.fx.sparkle(f.x + (Math.random() - 0.5) * 0.4, f.y + 0.3, f.z + (Math.random() - 0.5) * 0.4, 2, Math.random() < 0.5 ? 0xff8a2b : 0xffc94d, 0.9);
    if (Math.random() < 0.15) this.fx.sparkle(f.x, f.y + 1.2, f.z, 1, 0x9a9a9a, 0.5);
  }
  /** the fun places you can go to straight away from the map (the ones that exist in this world) */
  funPlaces() { return ['fish_pond', 'race_track', 'snow_track', 'desert_track', 'camp', 'tennis', 'orchard', 'farm', 'archery', 'sports', 'horse_farm', 'ice_rink', 'stadium', 'sky_city', 'lagoon', 'dive_site'].map(id => this.gen.landmarks.find(l => l.id === id)).filter((l): l is NonNullable<typeof l> => !!l); }
  /** quick travel to a place's entry point, with Baby Mo */
  goPlace(id: string) {
    if (id === 'fish_pond') return this.goToPond();
    const l = this.gen.landmarks.find(x => x.id === id); if (!l) return false;
    const e = l.at?.entry ?? [l.x + 0.5, l.y, l.z + 0.5];
    if (!this.leaveGames()) return false;
    this.ui.sleepFade(true);
    setTimeout(() => {
      const p = this.player; p.pos.set(e[0], e[1], e[2]); p.vel.set(0, 0, 0); p.visY = e[1]; p.flying = false;
      this.ents.mo.pos.set(e[0] + 1.2, e[1], e[2] + 1);
      this.ui.sleepFade(false);
      this.ui.toast(`${l.icon} ${tr('Sampai di', 'Here at')} ${t2(l.name)}!`, 3500);
    }, 600);
    return true;
  }
  /** to the end of the pier at the fishing pond, looking out over the water, with Baby Mo */
  goToPond(then?: () => void) {
    const fp = this.fishers; if (!fp) return false;
    if (this.fun.riding) this.fun.dismount();
    this.ui.sleepFade(true);
    setTimeout(() => {
      const s = fp.spot, p = this.player;
      p.pos.copy(s); p.vel.set(0, 0, 0); p.visY = s.y; p.flying = false; p.yaw = 0; p.pitch = -0.4; // north, over the water
      this.ents.mo.pos.set(s.x + 1.2, s.y, s.z + 1.2);
      this.ui.sleepFade(false);
      // no rod yet? Pak Harun lends you one, for keeps
      if (!this.inv.count(I.FISHING_ROD)) { this.inv.add(I.FISHING_ROD, 1); this.ui.pickup(I.FISHING_ROD, 1); }
      const at = this.inv.slots.findIndex((x, i) => i < 9 && x?.id === I.FISHING_ROD);
      if (at >= 0 && !this.fishCoach.active) { this.inv.sel = at; this.ui.refreshHotbar(); }
      this.ui.say(tr('Kolam Pancing! 🎣 Ketuk ✋ untuk melempar, lalu tunggu pelampung tenggelam.', 'The Fishing Pond! 🎣 Tap ✋ to throw, then wait for the float to dip.'), 'alright', 7000);
      then?.();
    }, 600);
    return true;
  }
  /** "show me the way": the golden arrow points to the masjid and a trail of light leads there */
  guideTo(site: MasjidSite) {
    this.masjidGuide = site;
    this.ui.say(tr('Ikuti panah emas dan jejak cahaya ✨ ke masjid. Setiap langkah ke masjid ada pahalanya!', 'Follow the golden arrow and the trail of light ✨ to the masjid. Every step to the masjid is rewarded!'), 'idea', 6000);
  }
  private trailT = 0;
  private masjidTrail(dt: number) {
    const site = this.masjidTarget(), p = this.player.pos;
    if (this.masjidGuide && (this.masjidGuide.inside(p) || Math.hypot(p.x - this.masjidGuide.spot.x, p.z - this.masjidGuide.spot.z) < 8)) this.masjidGuide = null;
    const ev = this.gameEvent;
    this.ui.showMasjidBtn(!!ev && !ev.prayed && !this.jamaah && !this.siteAt(p) && !this.ui.isOpen() && !this.fun.riding && !this.race?.active);
    if (!site || (this.trailT -= dt) > 0) return;
    this.trailT = 0.45;
    // little golden lights on the ground, a few steps ahead towards the masjid
    const dx = site.spot.x - p.x, dz = site.spot.z - p.z, d = Math.hypot(dx, dz);
    if (d < 6) return;
    for (let i = 1; i <= 6; i++) {
      const k = Math.min(d - 2, i * 2.4), x = p.x + dx / d * k, z = p.z + dz / d * k;
      const top = this.world.heightAt(Math.floor(x), Math.floor(z));
      const y = Math.abs(top - p.y) < 6 ? top + 1.15 : p.y + 0.15;
      this.fx.sparkle(x, y, z, 1, 0xffd874, 0.25);
    }
  }
  goHome(fx = false) {
    this.fun.dismount(true); // even out at sea: the boat goes back in the bag
    this.leaveGames(); // a race or game would pull you straight back in
    this.player.pos.copy(SPAWN); this.player.vel.set(0, 0, 0); this.player.visY = SPAWN.y; this.player.yaw = 0; this.player.flying = false;
    this.ents.mo.pos.set(SPAWN.x + 1.5, SPAWN.y, SPAWN.z + 1);
    if (fx) { this.fx.sparkle(SPAWN.x, SPAWN.y + 1, SPAWN.z, 24, 0xffd874, 3); SFX.pickup(); this.ui.toast(tr('🏠 Sampai di desa!', '🏠 Home in the village!')); }
  }
  restBreak() { this.ui.toast(tr('🤲 Selamat sholat! Game dijeda.', '🤲 Enjoy your prayer! The game is paused.'), 4000); this.ui.openBook('prayer'); }
  async newWorld() {
    // keep the old world as "previous" so a parent can bring it back
    await this.save();
    const [meta, edits] = await Promise.all([Save.get('meta'), Save.get('edits')]);
    if (meta) await Save.put('previous', { meta, edits, at: Date.now() });
    this.running = false; // stops the pagehide/visibility save from writing the old world back
    await Save.del('meta'); await Save.del('edits'); await Save.del('backup');
    location.reload();
  }
  /** called when the child confirms they really drank: Baby Mo and you both drink in the world */
  drankWater() {
    this.stats.water = (this.stats.water || 0) + 1;
    this.waterSec = 0;
    this.thirst.refillAll();
    setTimeout(() => this.kid.reward('water'), 3400); // after the drink, so a level-up can't interrupt it
    const mo = this.ents.mo;
    mo.holdGlass(3.2); mo.anim?.play('drink', 3.2);
    this.anim.play('drink', 3.2);
    this.fx.sparkle(mo.pos.x, mo.pos.y + 1.6, mo.pos.z, 14, 0x8fd3ec, 1.6);
    SFX.gulp();
    setTimeout(() => this.ui.say(tr('Ahh, segar! Air putih bikin badan sehat dan kuat 💧💪', 'Ahh, so fresh! Water keeps your body healthy and strong 💧💪'), 'ok', 5000), 1500);
    this.saveSoon();
  }
  /** "remind me in 5 minutes" */
  snoozeWater() { this.waterSec = Math.max(0, (this.settings.water || 20) * 60 - 300); }
  /** places in the prayer row: Ayah Ibrahim leads as imam */
  private rowSpot(id: string, i: number) { return (id === 'ustadz' ? ROW.imam : ROW.others[i % ROW.others.length]).clone(); }
  private prayCamBefore: 'first' | 'third' | null = null;
  get prayingTogether() { return this.prayCamBefore !== null; }
  /** can the "Pray together" button be offered right now? */
  canPrayTogether() {
    const ev = this.gameEvent, s = nearestSite(this.sites, this.player.pos);
    return !!ev && !ev.prayed && !this.jamaah && (this.picnicToMasjid < 0 || s.id !== 'village') && this.player.pos.distanceTo(s.spot) < 22 && !this.fun?.riding;
  }
  /** step into the row next to Baby Mo, facing the qibla, with the camera behind you so you can follow along */
  prayTogether() {
    if (!this.canPrayTogether()) return;
    if (!this.wuduValid) { this.askWudu(() => this.prayTogether()); return; }
    const p = this.player;
    const site = nearestSite(this.sites, p.pos), row = site.row(this.girl);
    this.jamaahSite = site;
    p.pos.copy(row.player); p.vel.set(0, 0, 0); p.visY = p.pos.y; p.yaw = 0; p.pitch = -0.25; p.flying = false;
    if (this.prayCamBefore === null) this.prayCamBefore = this.settings.cam;
    this.settings.cam = 'third';
    this.ents.mo.prayAt = row.mo; this.ents.mo.pos.copy(row.mo);
    this.startJamaah();
  }
  /** walking off (or the prayer ending) gives you your own camera back */
  private endPrayTogether() {
    if (this.prayCamBefore !== null) { this.settings.cam = this.prayCamBefore; this.prayCamBefore = null; }
  }
  // ---------- skills: sword (beetles), fishing, cooking, climbing ----------
  skillXp(s: Skill) { return this.stats.skills?.[s] ?? 0; }
  skillLv(s: Skill) { return skillLevel(this.skillXp(s)); }
  /** add practice; says so when a level goes up */
  addXp(s: Skill, n: number) {
    const sk = (this.stats.skills ??= {});
    const before = skillLevel(sk[s] ?? 0);
    sk[s] = (sk[s] ?? 0) + n;
    const after = skillLevel(sk[s]);
    if (after > before) {
      const names: Record<Skill, [string, string]> = { sword: ['⚔️ Pedang', '⚔️ Sword'], fishing: ['🎣 Memancing', '🎣 Fishing'], cooking: ['🍳 Memasak', '🍳 Cooking'], climbing: ['🌳 Memanjat', '🌳 Climbing'] };
      const what: Record<Skill, [string, string]> = { sword: ['pukulanmu makin kuat', 'your taps are stronger'], fishing: ['ikan makin cepat menggigit', 'fish bite sooner'], cooking: ['zona hijau makin lebar', 'the green zone is wider'], climbing: ['kamu makin lincah', 'you’re nimbler'] };
      SFX.quest(); this.ui.confetti(30);
      this.ui.toast(tr(`${names[s][0]} naik ke level ${after}! Sekarang ${what[s][0]} ✨`, `${names[s][1]} reached level ${after}! Now ${what[s][1]} ✨`), 4000);
    }
  }
  /** what a held sword adds (tier 0 = bare hands) */
  private swordTier() { const it = ITEMS.get(this.inv.held()?.id ?? -1); return it?.tool?.kind === 'sword' ? it.tool.tier : 0; }
  /** tap a beetle: it loses some energy; when it gives up it flies home and leaves a gift */
  attackBug(b: Bug, power?: number) {
    if ((this.attackCd > 0 && power === undefined) || b.caught) return;
    this.attackCd = 0.32;
    const tier = this.swordTier(), lv = this.skillLv('sword');
    // (the web wraps it up at once; a tap or the sword takes a few)
    const caught = b.hit(power ?? hitPower(tier, lv), this.player.pos);
    this.anim.play('build'); this.mineAnim = 0.2;
    SFX.hitMat(tier ? 'metal' : 'wool'); haptic(6);
    this.fx.sparkle(b.pos.x, b.pos.y + 0.3, b.pos.z, 6, 0xffffff, 1.4);
    if (!caught) return;
    SFX.critter('chicken'); SFX.pop(3);
    this.fx.sparkle(b.pos.x, b.pos.y + 0.4, b.pos.z, 26, b.kind === 'king' ? 0xffd874 : 0x9cf5b0, 3);
    const ids: Record<string, number> = { crystal: I.CRYSTAL, gold: I.GOLD_INGOT, coal: I.COAL, dates: I.DATES, stick: I.STICK };
    const from = new THREE.Vector3(b.pos.x, b.pos.y + 0.4, b.pos.z);
    for (const [k, n] of BugSwarm.drops(b.kind, Math.random())) { this.inv.add(ids[k], n); this.collectFx(ids[k], n, from); }
    this.stats.bugs = (this.stats.bugs || 0) + 1;
    this.addXp('sword', b.kind === 'king' ? 10 : b.kind === 'big' ? 4 : 2);
    this.kid.reward('pet');
    if (this.stats.bugs === 1) this.ui.say(tr('Hore, kumbangnya pulang ke rumahnya! Kita usir dengan lembut, tidak menyakiti hewan ya 🐞💚', 'Yay, the beetle flew home! We shoo them gently — we never hurt animals 🐞💚'), 'ok', 6000);
    else if (b.kind === 'king') this.ui.say(tr('Masya Allah, Raja Kumbang! Hadiahnya banyak 👑', 'Masha Allah, the Beetle King! What a gift 👑'), 'alright', 5000);
    this.checkQuests(); this.saveSoon();
  }
  /** a beetle bumped into you: a little push and a buzz, never harm */
  private bugBump(b: Bug) {
    const p = this.player, dx = p.pos.x - b.pos.x, dz = p.pos.z - b.pos.z, d = Math.hypot(dx, dz) || 1;
    p.vel.x += dx / d * 3; p.vel.z += dz / d * 3;
    SFX.critter('goat'); haptic(15);
    if (!this.stats.bugs && !this.bugHintShown) { this.bugHintShown = true; this.ui.say(tr('Kumbang nakal! Ketuk dia supaya terbang pulang. Pedang mainan dari meja kerja membantu ⚔️', 'A naughty beetle! Tap it so it flies home. A toy sword from the workbench helps ⚔️'), 'idea', 6000); }
  }
  private bugHintShown = false;
  /** where the rod's tip is, for the fishing line */
  private rodTip() {
    const p = this.player, f = p.look();
    return new THREE.Vector3(p.pos.x + f.x * 0.7 - Math.cos(p.yaw) * -0.25, p.visY + 1.55 + Math.max(0, f.y) * 0.4, p.pos.z + f.z * 0.7 + Math.sin(p.yaw) * -0.25);
  }
  /** a point on the water surface along the look direction (within 9 blocks) */
  waterAhead(): THREE.Vector3 | null {
    // from the real head position (the camera's smoothed height can lag after stepping or teleporting)
    const d = this.player.look(), e = new THREE.Vector3(this.player.pos.x, this.player.pos.y + 1.6, this.player.pos.z);
    for (let s = 1; s < 10; s += 0.25) {
      const x = e.x + d.x * s, y = e.y + d.y * s, z = e.z + d.z * s;
      const id = this.world.get(Math.floor(x), Math.floor(y), Math.floor(z));
      if (id === B.WATER) { let yy = Math.floor(y); while (this.world.get(Math.floor(x), yy + 1, Math.floor(z)) === B.WATER) yy++; return new THREE.Vector3(x, yy + 0.92, z); }
      if (BLOCKS[id]?.solid) return null;
    }
    // looking flat across a lake: drop down to the water below a few steps ahead
    for (let s = 2; s < 9; s += 0.5) {
      const x = e.x + d.x * s, z = e.z + d.z * s;
      for (let y = Math.floor(e.y); y > Math.floor(e.y) - 5; y--) { const id = this.world.get(Math.floor(x), y, Math.floor(z)); if (id === B.WATER) return new THREE.Vector3(x, y + 0.92, z); if (BLOCKS[id]?.solid) break; }
    }
    return null;
  }
  /** Use with the rod: cast, or reel in */
  fishAction() {
    const f = this.fishing;
    if (f.busy) {
      const at = f.float.clone();
      const r = f.reel();
      this.ui.fishCue(false);
      if (r === 'caught') { this.landFish(at); this.fishCoach.on('caught'); }
      else if (r === 'early') { SFX.splash(); if (this.fishCoach.active) this.fishCoach.on('early'); else this.ui.toast(tr('Terlalu cepat! Tunggu pelampungnya tenggelam dulu 🎣', 'Too soon! Wait for the float to dip 🎣')); }
      return;
    }
    const w = this.waterAhead();
    if (!w) { this.ui.toast(tr('Arahkan pancingan ke air ya 🌊', 'Point the rod at some water 🌊')); return; }
    f.cast(this.rodTip(), w, this.skillLv('fishing'), this.hasHat('hat_fisher'), !!this.fishers?.near(this.player.pos));
    this.anim.play('build'); SFX.jump();
    this.fishCoach.on('cast');
  }
  /** busy play (walking, digging, swimming) makes you thirsty faster */
  private thirstTick(dt: number) {
    const p = this.player, busy = p.speed > 1 || !!this.mining || p.inWater || this.mineAnim > 0;
    this.thirst.update(dt, busy && !this.fun.riding && !this.race?.active && !this.tennis?.active && !this.playing);
    p.thirstMul = thirstSpeed(this.thirst.h.me);
    this.ui.thirstHud(this.thirst.h);
  }
  /** the sea, a river or a pond close by, or the village well: the bottle can be filled */
  nearDrinkingWater() {
    const p = this.player;
    if (p.inWater || this.fun.riding) return true;
    if (this.wuduSpots().some(([wx, wy, wz]) => Math.hypot(p.pos.x - wx, p.pos.z - wz) < 3.5 && Math.abs(p.pos.y - wy) < 4)) return true;
    const bx = Math.floor(p.pos.x), by = Math.floor(p.pos.y), bz = Math.floor(p.pos.z);
    for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) for (let dy = -3; dy <= 1; dy++) if (this.world.get(bx + dx, by + dy, bz + dz) === B.WATER) return true;
    return false;
  }
  /** standing on dry ground at the edge of open water (where you can fish or launch a boat) */
  nearFishingWater() {
    const p = this.player;
    if (p.inWater || this.fun.riding || !p.onGround) return false;
    const bx = Math.floor(p.pos.x), by = Math.floor(p.pos.y), bz = Math.floor(p.pos.z);
    for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) for (let dy = -4; dy <= 0; dy++) if (this.world.get(bx + dx, by + dy, bz + dz) === B.WATER && this.world.get(bx + dx, by + dy + 1, bz + dz) === B.AIR) return true;
    return false;
  }
  private fishHelpT = 0;
  /** the 🎣? button by the water; the guide opens by itself the first time you hold a rod */
  private fishHelpTick(dt: number) {
    if ((this.fishHelpT -= dt) > 0) return;
    this.fishHelpT = 0.5;
    const p = this.player, rod = this.inv.held()?.id === I.FISHING_ROD;
    const nearWater = this.nearFishingWater();
    this.ui.showFishHelp(rod || nearWater);
    this.ui.showBoat(nearWater && !this.fun.riding && !!this.fun.boatSpot()); // (only where a boat can really go in)
    this.ui.showRace(!!this.race?.near(p.pos) && !this.race.active && !this.fun.riding);
    for (const r of this.races) r.idle(p.pos);
    this.ui.showTennis(!!this.tennis?.near(p.pos) && !this.tennis.active && !this.fun.riding && !this.race?.active);
    // the button of the place you're at (archery, basketball, horses, ice rink)
    const free = !this.playing && !this.fun.riding && !this.race?.active && !this.tennis?.active;
    // while playing a game (the stadium, a race…) the crosshair and the name of the block under it are hidden
    const here = free ? this.activities.find(a => a.near(p.pos)) : undefined;
    if (here) { const [icon, label] = here.button(); this.ui.showPlay({ icon, label: (this.full || allowed(false, here.id) ? '' : '🔒 ') + label, fn: () => { if (this.can(here.id)) here.open(); } }); } else this.ui.showPlay(null);
    if (rod && !this.stats.fishGuide && !this.ui.isOpen()) this.ui.fishGuide();
  }
  private fishTick(dt: number, t: number) {
    const f = this.fishing;
    if (this.inv.held()?.id !== I.FISHING_ROD || f.float.distanceTo(this.player.pos) > 14) { f.stop(); this.ui.fishCue(false); return; }
    const ev = f.update(dt, t, this.rodTip());
    this.ui.fishCue(f.state === 'bite');
    if (ev) this.fishCoach.on(ev);
    if (ev === 'bite') { SFX.splash(); haptic([20, 30, 20]); this.ui.toast(tr('❗ Ada yang menggigit! Ketuk sekarang!', '❗ Something’s biting! Tap now!'), 1400); this.fx.sparkle(f.float.x, f.float.y + 0.2, f.float.z, 8, 0x8fd3ec, 1.5); }
    if (ev === 'escaped') this.ui.toast(tr('Yah, ikannya lepas. Tunggu lagi ya 🐟', 'Aw, it got away. Wait for the next one 🐟'), 1800);
  }
  private landFish(at: THREE.Vector3) {
    const kind = catchFor(this.skillLv('fishing'), this.hasHat('hat_fisher'), Math.random());
    const loot: [number, number] = kind === 'golden' ? [I.GOLDEN_FISH, 1] : kind === 'big' ? [I.BIG_FISH, 1] : kind === 'treasure' ? (Math.random() < 0.5 ? [I.CRYSTAL, 2] : [I.GOLD_INGOT, 1]) : [I.SMALL_FISH, 1];
    this.inv.add(loot[0], loot[1]); this.collectFx(loot[0], loot[1], at.clone().setY(at.y + 0.3));
    this.stats.fish = (this.stats.fish || 0) + 1;
    this.goodWord('caught_fish');
    this.addXp('fishing', kind === 'golden' ? 8 : kind === 'big' ? 3 : 2);
    this.anim.play('collect');
    SFX.splash(); SFX.pickup();
    this.fx.sparkle(at.x, at.y + 0.3, at.z, kind === 'golden' ? 40 : 14, kind === 'golden' ? 0xffd874 : 0x8fd3ec, 2.5);
    if (kind === 'golden') { SFX.fanfare(); this.ui.confetti(60); this.kid.reward('quest'); this.ui.say(tr('MasyaAllah, IKAN EMAS! Langka sekali! ✨🐟', 'Masha Allah, a GOLDEN FISH! So rare! ✨🐟'), 'alright', 6000); }
    else if (kind === 'treasure') this.ui.say(tr('Wah, ada harta karun nyangkut di kail! 💎', 'Wow, treasure got caught on the hook! 💎'), 'alright');
    this.checkQuests(); this.saveSoon();
  }
  /** the first time a hat with a power is worn, its matching item comes with it */
  wearHat(id: string) {
    const gifts = HAT_GIFTS[id]; if (!gifts) return;
    const got = (this.stats.hatGifts ??= []);
    const item = outfitItem(id);
    if (item?.perk) this.ui.toast(`${item.icon} ${t2(item.name)}: ${t2(item.perk)}`, 4000);
    if (got.includes(id)) return;
    got.push(id);
    const at = new THREE.Vector3(this.player.pos.x, this.player.visY + 2, this.player.pos.z);
    for (const [i, n] of gifts) { this.inv.add(i, n); this.collectFx(i, n, at); }
    SFX.quest(); this.ui.confetti(30);
    this.saveSoon();
  }
  /** wearing a hat with that id? */
  hasHat(id: string) { return this.settings.outfit?.hat === id; }
  /** on top of a tree for the first time: fruit, and sometimes a bird's nest to leave alone */
  private checkTreetop() {
    const p = this.player.pos, w = this.world;
    let below = w.get(Math.floor(p.x), Math.floor(p.y - 0.2), Math.floor(p.z));
    const leafTo: Record<number, [number, number][]> = { [B.OAK_LEAVES]: [[I.APPLE, 2]], [B.PALM_LEAVES]: [[I.DATES, 3]], [B.PINE_LEAVES]: [[I.STICK, 3], [B.PINE_SAPLING, 1]] };
    // standing on the very top of a trunk with leaves around counts too
    const LOG_TO_LEAF: Record<number, number> = { [B.OAK_LOG]: B.OAK_LEAVES, [B.PALM_LOG]: B.PALM_LEAVES, [B.PINE_LOG]: B.PINE_LEAVES };
    if (LOG_TO_LEAF[below]) {
      const leaf = LOG_TO_LEAF[below], y = Math.floor(p.y - 0.2);
      let leafy = false;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const dy of [0, 1]) if (w.get(Math.floor(p.x) + dx, y + dy, Math.floor(p.z) + dz) === leaf) leafy = true;
      if (leafy && w.get(Math.floor(p.x), y - 3, Math.floor(p.z)) === below) below = leaf;
    }
    const gifts = leafTo[below]; if (!gifts) return;
    const key = Math.floor(p.x / 4) + ',' + Math.floor(p.z / 4);
    const tops = (this.stats.treetops ??= []);
    if (tops.includes(key)) return;
    tops.push(key); if (tops.length > 300) tops.shift();
    this.give(gifts, new THREE.Vector3(p.x, p.y + 0.8, p.z));
    this.addXp('climbing', 3); this.kid.reward('plant');
    SFX.quest(); this.anim.play('celebrate', 1.2);
    if (Math.random() < 0.3) this.ui.say(tr('Ssst… ada sarang burung! Rasulullah ﷺ mengajarkan kita tidak mengambil anak burung dari induknya. Kita lihat saja ya 🐦', 'Shh… a bird’s nest! The Prophet ﷺ taught us not to take baby birds from their mother. We’ll just look 🐦'), 'idea', 7000);
    else this.ui.say(tr('Kamu sampai di puncak pohon! Ada buah segar 🍎', 'You reached the treetop! Fresh fruit 🍎'), 'ok');
    this.checkQuests(); this.saveSoon();
  }
  /** The whole save as a file a parent can keep. */
  async exportSave(): Promise<string> {
    await this.save();
    const [meta, edits] = await Promise.all([Save.get('meta'), Save.get('edits')]);
    return makeExport(meta, edits);
  }
  /** Load a save file; returns an error message, or reloads on success. */
  async importSave(text: string): Promise<string | null> {
    const r = parseExport(text, CS * CS * H);
    if ('error' in r) return r.error;
    this.running = false;
    const [meta, edits] = await Promise.all([Save.get('meta'), Save.get('edits')]);
    const ok = await Save.putMany([['meta', r.meta], ['edits', r.edits], ...(meta ? [['previous', { meta, edits, at: Date.now() }] as [string, unknown]] : []), ['backup', undefined]]);
    if (!ok) { this.running = true; return 'could not write'; }
    location.reload();
    return null;
  }
  async hasPrevious() { return !!(await Save.get<any>('previous'))?.meta; }
  /** Swap the current world with the one kept before the last "New world". */
  async restorePrevious(): Promise<boolean> {
    const prev = await Save.get<any>('previous');
    if (!prev?.meta) return false;
    this.running = false;
    const [meta, edits] = await Promise.all([Save.get('meta'), Save.get('edits')]);
    const ok = await Save.putMany([['meta', prev.meta], ['edits', prev.edits ?? {}], ['previous', meta ? { meta, edits, at: Date.now() } : undefined], ['backup', undefined]]);
    if (!ok) { this.running = true; return false; } // (couldn't write: keep playing, and keep the previous world)
    if (!meta) await Save.del('previous');
    await Save.del('backup');
    location.reload();
    return true;
  }
  photo() {
    this.render();
    const url = this.renderer.domElement.toDataURL('image/png');
    // the picture is taken now; sharing it (AirDrop, Messages…) needs a grown-up
    this.ui.parentGate(() => void shareFile('babymo-craft.png', url, 'image/png'), undefined, true);
  }

  // ---------- input ----------
  private onKey(code: string) {
    if (!this.running) return;
    if (code === 'Escape') { if (this.ui.isOpen()) { this.ui.closeModal(); this.ui.closeBook(); } return; }
    if (this.paused) { if (code === 'KeyE') this.ui.closeBook(); return; }
    if (code.startsWith('Digit')) { const n = +code.slice(5); if (n >= 1 && n <= 9) { this.inv.sel = n - 1; this.ui.refreshHotbar(); this.ui.flashHeld(); } }
    // in a race, Space or F uses the power-up from a mystery box
    if ((code === 'Space' || code === 'KeyF') && this.race?.active) { this.race.useItem(); return; }
    if (code === 'KeyE' || code === 'KeyI') this.ui.openBook('bag');
    if (code === 'KeyL' || code === 'KeyB') this.ui.openBook('letters');
    if (code === 'KeyQ') this.ui.openBook('quests');
    if (code === 'KeyM') this.ui.openBook('map');
    if (code === 'KeyR') this.ui.openBook('craft');
    if (code === 'KeyT') this.rotatePlacement();
    if (code === 'KeyV' || code === 'F5') this.toggleCamera();
    if (code === 'KeyZ' && this.undo) this.doUndo();
    if (code === 'KeyF' && this.canFly()) this.toggleFly();
    if (code === 'KeyG' && this.canWeb()) this.shootWeb();
    if (code === 'Space') this.jumpTap();
  }
  private jumpTap() {
    const now = performance.now();
    if (now - this.lastJumpTap < 350 && this.canFly()) { this.toggleFly(); this.lastJumpTap = 0; return; }
    this.lastJumpTap = now;
  }
  /** today's play time left, in seconds (null: no limit set) */
  playLeft(): number | null {
    if (!this.settings.playLimit) return null;
    const pl = this.stats.play;
    const sec = pl && pl.day === this.dayKey ? pl.sec : 0, extra = pl && pl.day === this.dayKey ? pl.extra || 0 : 0;
    if (pl?.day === this.dayKey && pl.slept) return 0;
    return Math.max(0, this.settings.playLimit * 60 + extra - sec);
  }
  /** what Baby Mo says about today's play time (at the start, and when the sun by the clock is tapped) */
  playLeftLine(start = false): string | null {
    const rem = this.playLeft(); if (rem === null) return null;
    const [id, en] = playLine(rem, start); // (the minutes in steps, so Baby Mo's voice has a clip for each)
    return tr(id, en);
  }
  sayPlayLeft() { const l = this.playLeftLine(); if (l) { SFX.click(); this.ui.say(l, 'idea', 6000, 2); } }

  /**
   * A mud trap: mud laid over a hole holds you for a moment, wobbles, then gives way and you drop in
   * (soft wet mud can't hold you up with nothing under it). The mud goes back in the bag.
   */
  private mudT = 0;
  private mudTrap(dt: number) {
    const p = this.player;
    if (!p.onGround || p.flying || this.fun?.riding) { this.mudT = 0; return; }
    const y = Math.floor(p.pos.y - 0.05), cells: [number, number][] = [];
    for (const dx of [-PW + 0.02, PW - 0.02]) for (const dz of [-PW + 0.02, PW - 0.02]) {
      const x = Math.floor(p.pos.x + dx), z = Math.floor(p.pos.z + dz);
      if (cells.some(([a, b]) => a === x && b === z)) continue;
      if (this.world.get(x, y, z) === B.MUD && !this.world.solidAt(x, y - 1, z)) cells.push([x, z]);
    }
    if (!cells.length) { this.mudT = 0; return; }
    if (this.mudT === 0) { SFX.hitMat(matOf(B.MUD)); this.fx.breakBurst(p.pos.x, y + 1, p.pos.z, B.MUD); }
    this.mudT += dt;
    if (this.mudT < 0.35) return;
    this.mudT = 0;
    // every mud block of the trap that you stand on, and the mud joined to it over the same hole, gives way
    const out: [number, number][] = [], seen = new Set<string>(), todo = [...cells];
    while (todo.length && out.length < 16) {
      const [x, z] = todo.pop()!, k = x + ',' + z; if (seen.has(k)) continue; seen.add(k);
      if (this.world.get(x, y, z) !== B.MUD || this.world.solidAt(x, y - 1, z)) continue;
      out.push([x, z]); todo.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]);
    }
    for (const [x, z] of out) {
      this.world.set(x, y, z, B.AIR);
      this.fx.breakBurst(x + 0.5, y + 0.5, z + 0.5, B.MUD);
      if (!this.inv.creative) this.give([[B.MUD, 1]], new THREE.Vector3(x + 0.5, y + 0.5, z + 0.5));
    }
    SFX.breakMat(matOf(B.MUD)); SFX.splash(); haptic([10, 30, 20]);
    p.onGround = false; p.vel.y = Math.min(p.vel.y, -1);
    this.dirtySave = true;
    const n = this.stats.mudTraps = (this.stats.mudTraps ?? 0) + 1;
    if (n === 1) this.ui.say(tr('Hihi, jebakan lumpurnya berhasil! 😄 Lumpur basah tidak kuat menahanmu kalau di bawahnya kosong. Lumpurnya kembali ke tasmu.', 'Hehe, your mud trap worked! 😄 Wet mud can’t hold you up with nothing underneath. The mud went back into your bag.'), 'alright', 6000);
    else this.ui.toast(tr('🕳️ Byur! Jebakan lumpur!', '🕳️ Splosh! Mud trap!'));
  }
  /** creative mode flies; so does anyone in a cape (a hero cape or a hero suit's), out on the island */
  canFly() {
    if (this.inv.creative) return true;
    return wearsCape(this.settings.outfit) && !this.fun?.riding && !this.race?.active && !this.tennis?.active && !this.playing;
  }
  /** the Spider Warrior's powers (not while riding, racing or in a game) */
  /** Sky City's golden rings (null in a world without the city) */
  skyRings: SkyRings | null = null;
  /** breath, bubbles, dive gear and the sea creatures (game/sealife.ts) */
  sea: SeaLife | null = null;
  /** footprints, ripples, puffs and the sounds of the day (game/nature.ts) */
  nature: Nature | null = null;
  canWeb() { return wearsSpider(this.settings.outfit) && !this.fun?.riding && !this.race?.active && !this.tennis?.active && !this.playing; }
  /** the web strand from your hand to where it stuck (or to a beetle, for a moment): a thin white bar, so it shows */
  private webLine: THREE.Mesh | null = null;
  private webTo: THREE.Vector3 | null = null;
  private webTtl = 0;
  private webShow(to: THREE.Vector3, ttl: number) {
    if (!this.webLine) {
      const geo = new THREE.BoxGeometry(0.06, 0.06, 1); geo.translate(0, 0, 0.5);
      this.webLine = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 }));
      this.webLine.frustumCulled = false; this.scene.add(this.webLine);
    }
    this.webTo = to.clone(); this.webTtl = ttl; this.webLine.visible = true; this.webLineTick(0);
  }
  private webEnd() { this.webTtl = 0; if (this.webLine) this.webLine.visible = false; }
  private webLineTick(dt: number) {
    if (!this.webLine?.visible || !this.webTo) return;
    if (!this.player.rope && (this.webTtl -= dt) <= 0) { this.webEnd(); return; }
    const p = this.player.pos, from = this.webFrom.set(p.x, p.y + 1.15, p.z), len = from.distanceTo(this.webTo);
    this.webLine.position.copy(from); this.webLine.scale.set(1, 1, Math.max(0.01, len)); this.webLine.lookAt(this.webTo);
  }
  private webFrom = new THREE.Vector3();
  /**
   * 🕸️ The Spider Warrior's web: aimed where you look (the middle of the screen). A naughty beetle on the way is
   * caught at once, wrapped up gently, and flies home; a block or a tree up to 24 steps away holds the rope and you
   * swing over to it (jump lets go early, with the swing's speed).
   */
  shootWeb() {
    if (!this.canWeb() || this.player.rope) return;
    const p = this.player, cp = this.camera.position;
    let eye = p.eye(), dir = p.look();
    if (this.settings.cam === 'third') { const d2 = eye.clone().addScaledVector(dir, 10).sub(cp).normalize(); eye = cp.clone().addScaledVector(d2, Math.max(0, eye.clone().sub(cp).dot(d2))); dir = d2; }
    const reach = 24, hit = this.world.raycast(eye, dir, reach);
    // (a little help aiming: the nearest beetle within a narrow cone of where you look, nearer than the block the
    //  aim meets, or sitting right by it, as a beetle on the ground is when you look down a little at it; and
    //  not behind a wall, checked along the line to the beetle itself)
    const hitAt = hit ? eye.clone().addScaledVector(dir, hit.dist) : null;
    const seen = (b: { pos: THREE.Vector3 }) => {
      const to = this.webFrom.set(b.pos.x, b.pos.y + 0.3, b.pos.z), near = !hitAt || to.distanceTo(hitAt) < 1.6;
      to.sub(eye); const d = to.length();
      if (hit && d >= hit.dist + 0.5 && !near) return false;
      return d < 0.9 || !this.world.raycast(eye, to.divideScalar(d), d - 0.6);
    };
    let bh = this.bugs.raycast(eye, dir, reach, 0.5);
    if (bh && !seen(bh.bug)) bh = null;
    if (!bh) {
      let best = 0.96;
      for (const b of this.bugs.bugs) {
        if (b.caught) continue;
        const to = this.webFrom.set(b.pos.x, b.pos.y + 0.3, b.pos.z).sub(eye), d = to.length();
        if (d > 18 || d < 0.5) continue;
        const cos = to.dot(dir) / d;
        if (cos > best && seen(b)) { best = cos; bh = { bug: b, dist: d }; }
      }
    }
    SFX.pop(2); haptic(8);
    this.stats.webs = (this.stats.webs || 0) + 1;
    if (bh) {
      const b = bh.bug, at = new THREE.Vector3(b.pos.x, b.pos.y + 0.3, b.pos.z);
      this.webShow(at, 0.45);
      this.fx.sparkle(at.x, at.y, at.z, 14, 0xffffff, 1.6);
      this.attackBug(b, 999);
      return;
    }
    // fruit on a tree or a mushroom near where you look (before any wall): the web snaps it off and pulls it to you
    const fr = this.webPickable(eye, dir, hit ? hit.dist + 0.6 : reach);
    if (fr) {
      const at = new THREE.Vector3(fr[0] + 0.5, fr[1] + 0.5, fr[2] + 0.5);
      // a full bag: the fruit stays on the tree (it would be lost otherwise)
      const def = BLOCKS[fr[3]], gets = (def?.drops ? def.drops(0.99) : [[fr[3], 1]]) as [number, number][];
      if (!gets.every(([d]) => this.inv.room(d))) { this.webShow(at, 0.25); this.bagFull(); return; }
      this.webShow(at, 0.4);
      this.fx.sparkle(at.x, at.y, at.z, 10, 0xffffff, 1.2);
      this.breakBlock(fr[0], fr[1], fr[2], fr[3]); // (its fruit flies to your bag, grows back on the tree, and its English word shows)
      return;
    }
    if (!hit) { this.webShow(eye.clone().addScaledVector(dir, 10), 0.25); return; } // (into the sky: nothing to hold it)
    const at = eye.clone().addScaledVector(dir, Math.max(0, hit.dist - 0.05));
    this.webShow(at, 1);
    this.fx.sparkle(at.x, at.y, at.z, 10, 0xffffff, 1.2);
    p.flying = false; p.rope = at; p.ropeT = 0;
    p.onRopeEnd = () => this.webEnd();
  }
  /** what the web pulls in: fruit on the orchard's trees, the watermelon, and the glowing mushrooms */
  private static WEB_PICK = new Set<number>([B.FRUIT_MANGO, B.FRUIT_BANANA, B.FRUIT_ORANGE, B.FRUIT_COCONUT, B.FRUIT_PAPAYA, B.FRUIT_RAMBUTAN, B.FRUIT_APPLE, B.WATERMELON, B.GLOW_MUSHROOM]);
  /** the first fruit or mushroom along the aim (within a block of it, so a child needn't aim exactly), up to `max` */
  private webPickable(eye: THREE.Vector3, dir: THREE.Vector3, max: number): [number, number, number, number] | null {
    const w = this.world;
    for (let t = 0.8; t <= max; t += 0.5) {
      const px = eye.x + dir.x * t, py = eye.y + dir.y * t, pz = eye.z + dir.z * t;
      let best: [number, number, number, number] | null = null, bd = 9;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
        const x = Math.floor(px) + a, y = Math.floor(py) + b, z = Math.floor(pz) + c, id = w.get(x, y, z);
        if (!Game.WEB_PICK.has(id)) continue;
        const d = (x + 0.5 - px) ** 2 + (y + 0.5 - py) ** 2 + (z + 0.5 - pz) ** 2;
        if (d < bd) { bd = d; best = [x, y, z, id]; }
      }
      if (best) return best;
    }
    return null;
  }
  private toggleFly() {
    const p = this.player;
    p.flying = !p.flying;
    if (p.flying) {
      if (p.vel.y < 4) p.vel.y = 4; // a little lift-off
      SFX.jump(); this.fx.sparkle(p.pos.x, p.pos.y + 0.3, p.pos.z, 14, 0xffffff, 1.6);
      const first = !this.inv.creative && !this.stats.flown;
      if (first) { this.stats.flown = true; this.saveSoon(); this.ui.say(tr('Kamu terbang seperti pahlawan! 🦸 Tahan ⬆️ naik, ⬇️ turun.', 'You’re flying like a hero! 🦸 Hold ⬆️ to go up, ⬇️ to go down.'), 'alright', 7000); }
      else this.ui.toast(tr('🦸 Terbang! Tahan ⬆️ naik, ⬇️ turun', '🦸 Flying! Hold ⬆️ up, ⬇️ down'));
    } else this.ui.toast(tr('🚶 Mendarat', '🚶 Landing'));
  }

  // ---------- main loop ----------
  private clock = new THREE.Clock();
  /** when the last frame was drawn (for the frame cap) */
  private lastFrame = 0;
  private loop = () => {
    requestAnimationFrame(this.loop);
    // battery and heat: at most ~60 frames a second (a 120 Hz iPad draws every other screen refresh), and only
    // ~12 a second while paused behind a pop-up (the world doesn't move then)
    const now = performance.now();
    if (now - this.lastFrame < (this.prayScene ? 33 : this.paused && this.running ? 80 : 15)) return;
    this.lastFrame = now;
    const dt = Math.min(0.05, this.clock.getDelta());
    if (!this.running) return;
    const t = performance.now() / 1000;
    this.uniforms.uTime.value = t;
    // the wind: the day's weather, stronger in the rain (grass, flowers and leaves move with it)
    if (this.uniforms.uWind) { const want = (this.weather?.info.wind ?? 0.4) + (this.sky?.rainAmount ?? 0) * 0.6; this.uniforms.uWind.value += (want - this.uniforms.uWind.value) * Math.min(1, dt * 0.5); }
    this.screenMode();
    // a new day (the app left open overnight, or asleep in the background): checked even while paused or locked
    if ((this.dayCheckT -= dt) <= 0) { this.dayCheckT = 20; this.checkNewDay(); }
    if (this.ui.locked && !this.paused) this.pause(true); // the play-time lock holds, whatever else opens or closes
    if (!this.paused) this.tick(dt, t);
    else if (this.prayScene) this.prayFrame(dt);
    this.watchFps(dt);
    this.ents.viewDist = (this.world.radius + 1) * 16; // (animals past the visible world rest and aren't drawn)
    this.ents.update(this.paused && !this.prayScene ? 0 : dt, t, this.player.pos, this.fun?.riding ? 0 : this.player.speed);
    this.fx.update(dt);
    this.updateAvatar(dt, t);
    const biome = this.gen.column(Math.floor(this.player.pos.x), Math.floor(this.player.pos.z));
    const under = this.player.headInWater;
    this.ui.underwater(under);
    const sc = this.schedule;
    Object.assign(this.ents.clock, { hour: this.hour, isha: sc.isha, fajr: sc.fajr, night: this.sky.night });
    this.attackCd -= dt;
    if (this.player && (this.player.onGround || this.player.climbing) && this.player.pos.y > 30) this.checkTreetop(); // every frame: kids keep walking and step off the top
    this.player.diver = this.sky.diver = this.hasHat('hat_diver');
    this.player.strokeSpeed = ({ free: 1.12, breast: 0.95, dog: 0.8, back: 1.0 } as Record<Stroke, number>)[this.settings.stroke ?? 'free'];
    this.ui.showStroke(this.player.inWater && !this.player.onGround && !this.fun?.riding);
    if (this.uniforms.uLamp) this.uniforms.uLamp.value += ((this.hasHat('hat_miner') ? 1 : 0) - this.uniforms.uLamp.value) * Math.min(1, dt * 4);
    if (this.bugs) {
      const q = this.player.pos, col = this.gen.column(Math.floor(q.x), Math.floor(q.z));
      const top = this.world.heightAt(Math.floor(q.x), Math.floor(q.z));
      this.bugs.update(this.paused ? 0 : dt, t, q, { night: this.sky.night || (this.hour > this.schedule.maghrib - 0.6 && this.hour < this.schedule.maghrib + 2), forest: col.biome === Biome.FOREST, active: this.settings.beetles !== false && !this.prayingTogether, underground: q.y < top - 4 });
    }
    if (this.fishing?.busy) this.fishTick(dt, t);
    this.fishCoach?.update(dt);
    this.fishers?.update(dt, t);
    this.english?.update(dt);
    for (const r of this.races) r.tick(dt, this.hour);
    for (const a of this.activities) a.idle?.(dt, t);
    this.iqro?.update(dt);
    this.campfireTick(dt);
    if (this.ambient) {
      this.ambient.enabled = !this.settings.lowGfx;
      const q = this.player.pos, top = this.world.chunkAt(q.x, q.z)?.hm?.[(((Math.floor(q.z) % 16) + 16) % 16) * 16 + (((Math.floor(q.x) % 16) + 16) % 16)] ?? 0;
      this.ambient.update(dt, t, q, this.sky.night, this.sky.raining, q.y < top - 4 || under);
    }
    this.sky.update(dt, this.hour, this.schedule, this.camera.position, biome.biome === Biome.DESERT, biome.biome === Biome.SNOWY || biome.biome === Biome.MOUNTAIN && this.player.pos.y > SEA + 30, under, (this.world.radius - 0.6) * 16);
    Music.setNight(this.sky.night);
    this.updateCamera();
    this.render();
  };
  private render() { this.renderer.render(this.scene, this.camera); }

  /**
   * If the device struggles, quietly see a little less far (at most two steps), and see as far again once it
   * runs smoothly for half a minute. Only for now: the saved setting stays as the parent chose it.
   */
  private fps = { acc: 0, n: 0, cuts: 0, good: 0 };
  private watchFps(dt: number) {
    if (this.paused) return;
    const f = this.fps; f.acc += dt; f.n++;
    if (f.acc < 5) return;
    const avg = f.acc / f.n; f.acc = 0; f.n = 0;
    if (avg > 1 / 22 && f.cuts < 2 && this.world.radius > 2) { f.cuts++; f.good = 0; this.applySettings(); }
    else if (f.cuts > 0 && avg < 1 / 45) { if (++f.good >= 6) { f.cuts--; f.good = 0; this.applySettings(); } }
    else f.good = 0;
  }

  /** daily play time & the gentle rest reminder */
  /** play seconds since the last water break */
  private waterSec = 0;
  /** in a game (a race, the stadium, tennis, archery…) only that game's own buttons show (see features.css) */
  private mode = '';
  private screenMode() {
    const racing = !!this.race?.active, m = racing ? 'racing' : this.playing || this.tennis?.active ? 'acting' : '';
    if (m === this.mode) return;
    this.mode = m;
    document.body.classList.toggle('acting', !!m);
    document.body.classList.toggle('racing', racing);
  }
  /** today's date, as the game last saw it */
  private dayKey = new Date().toDateString();
  private dayCheckT = 20;
  /**
   * The date changed while the app was open (or asleep in the background): a fresh day of play.
   * Yesterday's "see you tomorrow" screen goes, the play time starts again from zero, the prayer
   * times, Ramadhan day and moon are worked out for today, and the daily gift comes.
   */
  checkNewDay() {
    const today = new Date().toDateString();
    if (today === this.dayKey) return;
    this.dayKey = today;
    if (!this.stats.days.includes(today)) this.stats.days.push(today);
    this.stats.play = { day: today, sec: 0 };
    this.bedtime.reset();
    this.refreshTimes();
    if (this.ui.locked) this.ui.liftLock();
    setTimeout(() => { if (this.running && !this.kid.tutorialActive()) this.festive.dailyGift(); }, 2500);
    this.saveSoon();
  }
  private playTime(dt: number) {
    // water break: every N minutes of play Baby Mo brings a glass of water
    const every = (this.settings.water ?? 20) * 60;
    if (every > 0 && !this.paused) {
      this.waterSec += dt;
      if (this.waterSec >= every && !this.ui.isOpen() && !this.kid.tutorialActive() && !this.prayingTogether) { this.waterSec = 0; this.ui.waterBreak(); }
    }
    const today = this.dayKey;
    markDay(this.stats, today, this.questsDone.size); // (today's starting point, for the "Today I learned" card)
    const pl = this.stats.play && this.stats.play.day === today ? this.stats.play : (this.stats.play = { day: today, sec: 0 });
    pl.sec += dt; this.stats.playTotal = (this.stats.playTotal || 0) + dt;
    if (!this.settings.playLimit) { this.ui.playHud(null, 0); this.bedtime.tick(null, dt); return; }
    const lim = this.settings.playLimit * 60 + (pl.extra || 0);
    this.ui.playHud(pl.slept ? 0 : lim - pl.sec, lim);
    if (pl.sec > lim - 60 && pl.sec - dt <= lim - 60) this.ui.toast(tr('🌙 1 menit lagi waktunya tidur', '🌙 1 minute until bedtime'), 4000);
    // evening, a sleepy Baby Mo, then bedtime (see game/bedtime.ts)
    this.bedtime.tick(lim - pl.sec, dt);
  }

  private tick(dt: number, t: number) {
    const inp = this.input, p = this.player;
    inp.enabled = true;
    p.yaw += inp.lookDX; p.pitch = Math.max(-1.45, Math.min(1.45, p.pitch + inp.lookDY));
    inp.lookDX = inp.lookDY = 0;
    if (inp.wheel) { this.inv.sel = (this.inv.sel + Math.sign(inp.wheel) + 9) % 9; inp.wheel = 0; this.ui.refreshHotbar(); this.ui.flashHeld(); }
    const ax = inp.axis();
    // while riding only the ✋ Use button gets you off; a tap on the world (looking around) doesn't
    if (this.fun.riding) { inp.tapAt = null; if (inp.takeUse()) this.fun.dismount(); }
    if (this.race?.active) { const tap = !!inp.tapAt; inp.tapAt = null; const use = inp.takeUse(); if ((tap || use) && this.race.skip()) { /* (a tap skips the flyover or the finish) */ } else if (use) this.race.quit(); }
    // tennis: ✋ or a tap anywhere on the world swings the racket
    if (this.tennis?.active) { const tap = !!inp.tapAt; inp.tapAt = null; if (inp.takeUse() || tap) this.tennis.swing(); }
    const act = this.playing;
    if (act) { const tap = !!inp.tapAt; inp.tapAt = null; if (inp.takeUse() || tap) act.tap(); }
    if (!this.race?.step(dt) && !this.tennis?.step(dt) && !act?.step(dt, performance.now() / 1000) && !this.fun.rideStep(dt)) p.step(dt, { fx: ax.fx, fz: ax.fz, jump: inp.jump(), down: inp.down(), sprint: inp.sprinting() });
    if (p.flying && !this.canFly()) p.flying = false; // (the cape came off, or a game started: you glide down)
    // the Spider Warrior suit: climb any wall, and the 🕸️ web button
    const web = this.canWeb();
    p.wallClimb = web;
    if (!web && p.rope) { p.rope = null; this.webEnd(); }
    this.ui.setWeb(web);
    if (web && !this.stats.webTip && !this.ui.isOpen()) {
      this.stats.webTip = 1;
      this.ui.say(tr('Pendekar Laba-laba! 🕷️ Jalan ke dinding untuk memanjat, ketuk ⬆️ untuk melompat turun. Ketuk 🕸️ untuk menembak jaring: berayun ke sana, atau tangkap kumbang nakal!', 'Spider Warrior! 🕷️ Walk into a wall to climb it, tap ⬆️ to jump off. Tap 🕸️ to shoot a web: swing over there, or catch a naughty beetle!'), 'idea', 9000);
    }
    this.webLineTick(dt);
    this.skyRings?.update(dt, performance.now() / 1000);
    this.sea?.update(dt, performance.now() / 1000, { pitch: p.pitch, down: inp.down() });
    this.nature?.update(dt, performance.now() / 1000);
    this.mudTrap(dt);
    this.ui.setFlying(p.flying || (p.inWater && !p.onGround && !this.fun.riding)); // ⬇️ also dives while swimming
    if (inp.jump() && p.onGround && !p.flying && p.vel.y === 0) { /* handled in physics */ }

    // on a slow frame, load less world this frame so moving stays smooth
    this.world.update(p.pos.x, p.pos.z, dt > 1 / 30 ? 3 : 6);

    // aiming: crosshair, or the spot a finger is touching
    const aim = (sx?: number, sy?: number) => {
      let eye = p.eye(), dir = p.look();
      if (sx !== undefined && sy !== undefined) {
        const ndc = new THREE.Vector2(sx / innerWidth * 2 - 1, -(sy / innerHeight) * 2 + 1);
        this.raycaster.setFromCamera(ndc, this.camera);
        dir = this.raycaster.ray.direction.clone();
        const cp = this.camera.position;
        eye = cp.clone().addScaledVector(dir, Math.max(0, p.eye().sub(cp).dot(dir) - 0.6));
      } else if (this.settings.cam === 'third') {
        // aim along the camera's centre line, starting level with the player
        const cp = this.camera.position;
        const d2 = eye.clone().addScaledVector(dir, 10).sub(cp).normalize();
        eye = cp.clone().addScaledVector(d2, Math.max(0, eye.clone().sub(cp).dot(d2)));
        dir = d2;
      }
      const reach = sx !== undefined ? 6.5 : 5.5;
      const hit = this.world.raycast(eye, dir, reach);
      const ent = this.ents.raycast(eye, dir, reach - 1, sx !== undefined ? 0.45 : 0.15);
      const entCloser = !!ent && (!hit || eye.distanceTo(ent.pos) < hit.dist + 0.6);
      const bh = this.bugs.raycast(eye, dir, reach, sx !== undefined ? 0.4 : 0.2);
      const bugCloser = !!bh && (!hit || bh.dist < hit.dist + 0.3);
      const dh = this.deco.raycast(eye, dir, reach);
      const decoCloser = !!dh && (!hit || dh.dist < hit.dist + 0.05) && !(entCloser && ent && eye.distanceTo(ent.pos) < dh.dist);
      return { hit, ent, entCloser: entCloser && !decoCloser && !bugCloser, decoHit: decoCloser && !bugCloser ? dh : null, bugHit: bugCloser ? bh!.bug : null };
    };
    const ptr = inp.pointer;
    const A = ptr ? aim(ptr.x, ptr.y) : aim();
    const { hit, ent, entCloser, decoHit, bugHit } = A;
    this.aimDeco = decoHit;
    this.deco.select(decoHit?.d ?? null);
    this.updatePlacementPreview(hit, entCloser || !!decoHit);
    if (bugHit) {
      this.highlight.visible = false;
      this.ui.target(tr('Kumbang nakal 🐞 · ketuk supaya pulang', 'Naughty beetle 🐞 · tap to shoo it home'));
    } else if (decoHit) {
      this.highlight.visible = false;
      this.ui.target(t2(nameOf(decoHit.d.id)) + tr(' · ketuk = putar, tahan = ambil', ' · tap = turn, hold = pick up'));
    } else if (hit && !entCloser) {
      this.highlight.visible = true;
      this.highlight.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
      this.ui.target(t2(nameOf(hit.id)));
    } else {
      this.highlight.visible = false;
      this.ui.target(ent ? this.entityName(ent) : '');
    }

    // mining (hold the button / mouse, or hold a finger on a block)
    const mining = inp.mineHeld || inp.pointerMine;
    if (mining && bugHit) this.attackBug(bugHit);
    else if (mining && decoHit) { inp.mineHeld = false; inp.pointerMine = false; this.pickUpDeco(decoHit.d); }
    else if (mining && hit && !entCloser) this.mineStep(dt, hit);
    else { this.mining = null; this.ui.mineRing(0); this.crack.visible = false; }
    // a left click / tap-and-hold on a friend greets them (kids rarely find the right button)
    if (mining && entCloser && (ent instanceof Animal || ent instanceof Companion || ent instanceof Npc)) { inp.mineHeld = false; inp.pointerMine = false; this.useEntity(ent); }
    // use / place (button, right click, or a quick tap on the world)
    if (inp.takeUse()) {
      if (this.inv.held()?.id === I.FIREWORK) this.eid.launch(); // (holding a firework: no need to aim)
      else if (this.inv.held()?.id === I.FISHING_ROD) this.fishAction();
      else if (bugHit) this.attackBug(bugHit);
      else if (decoHit && !isDeco(this.inv.held()?.id ?? -1)) this.turnDeco(decoHit.d);
      else if (entCloser && ent) this.useEntity(ent);
      else this.useBlock(hit);
    }
    if (inp.tapAt) {
      const T = aim(inp.tapAt.x, inp.tapAt.y); inp.tapAt = null;
      if (this.inv.held()?.id === I.FIREWORK) this.eid.launch(); // (the sky too: that's where kids tap)
      else if (this.inv.held()?.id === I.FISHING_ROD) this.fishAction();
      else if (T.bugHit) this.attackBug(T.bugHit);
      else if (T.decoHit && !isDeco(this.inv.held()?.id ?? -1)) this.turnDeco(T.decoHit.d);
      else if (T.entCloser && T.ent) this.useEntity(T.ent);
      else if (T.hit || this.inv.held()?.id === I.BOTTLE) this.useBlock(T.hit);
    }

    // letters near the player
    for (const s of this.gen.shrines) {
      if (Math.abs(s.x + 0.5 - p.pos.x) < 1.6 && Math.abs(s.z + 0.5 - p.pos.z) < 1.6 && Math.abs(s.y + 0.5 - (p.pos.y + 0.8)) < 2.2) {
        if (!this.stats.letters.includes(s.letter) && this.world.get(s.x, s.y, s.z) === B.LETTER_0 + s.letter) this.collectLetter(s.letter, s.x, s.y, s.z);
      }
    }

    // time of day
    if (this.settings.dayMinutes > 0) { if (!this.jamaah?.joined && !(this.gameEvent && !this.gameEvent.prayed)) this.hour += dt * 24 / (this.settings.dayMinutes * 60); } // time waits while the villagers pray
    else { const n = new Date(), was = this.hour; this.hour = placeHour(n, this.loc.lng, this.loc.tz) + n.getUTCSeconds() / 3600; if (this.hour < was - 12) { this.day++; this.stats.clockDate = this.townDate(n); } } // (following the real clock of the chosen city, the same clock as its prayer times: midnight starts a new game day)
    if (this.hour >= 24) { this.hour -= 24; this.day++; }
    this.gameTimeEvents();

    // periodic
    this.timers.hud -= dt; this.timers.slow -= dt; this.timers.save -= dt; this.timers.tip -= dt; this.timers.real -= dt;
    if (this.timers.hud <= 0) { this.timers.hud = 0.25; this.ui.updateHud(); }
    if (this.timers.slow <= 0) { this.timers.slow = 1; this.slowChecks(); }
    if (this.timers.save <= 0) { this.timers.save = 20; this.save(); }
    if (this.timers.tip <= 0) { this.timers.tip = 80 + Math.random() * 60; this.moTip(); }
    if (this.timers.real <= 0) { this.timers.real = 5; this.realPrayerTick(); }
    this.mineAnim = Math.max(0, this.mineAnim - dt);
    this.kid.update(dt, t);
    this.ui.updateMoHi(); this.ui.updatePray();
    if (this.undo && performance.now() > this.undo.until) { this.undo = null; this.ui.showUndo(false); }
    this.playTime(dt);
    this.thirstTick(dt);
    this.fun.update(dt);
    this.festive.update(t);
    this.places.update(dt, t);
    this.fishHelpTick(dt);
    this.rowTick(dt, t);
    this.sanctuary.update(dt);
    this.kites.update(dt, t);
    this.weather.update(dt, t);
    this.projects.update();
    this.deeds.update(dt);
    this.eid.update(dt, t);
    if ((this.eidT -= dt) <= 0) { this.eidT = 20; this.eid.refresh(); }
    this.picnicCheck();
  }

  private entityName(e: unknown) {
    if (e instanceof Animal) return t2(ANIMAL_NAME[e.kind]);
    if (e instanceof Npc) return e.name;
    if (e instanceof Companion) return 'Baby Mo';
    return '';
  }

  private mineStep(dt: number, hit: { x: number; y: number; z: number; id: number; nx: number; ny: number; nz: number }) {
    const key = hit.x + ',' + hit.y + ',' + hit.z;
    const def = BLOCKS[hit.id];
    if (!def || def.hardness === Infinity) { this.ui.mineRing(0); return; }
    if (hit.id === B.CHEST) { this.fun.openChest(hit.x, hit.y, hit.z); this.input.mineHeld = false; this.input.pointerMine = false; return; }
    if (hit.id === B.BEDUG) { this.festive.bedug(); this.input.mineHeld = false; this.input.pointerMine = false; return; }
    if (hit.id === B.TELESCOPE) { this.input.mineHeld = false; this.input.pointerMine = false; this.ui.telescope(); return; }
    if (hit.id === B.RAFT_DOCK) { this.input.mineHeld = false; this.input.pointerMine = false; this.startRaft(); return; }
    if (hit.id === B.MAP_SCROLL) { this.input.mineHeld = false; this.input.pointerMine = false; this.treasure.collect(hit.x, hit.y, hit.z); return; }
    if (isLetter(hit.id)) {
      const sh = this.gen.shrines.find(s => s.x === hit.x && s.y === hit.y && s.z === hit.z);
      if (sh && !this.stats.letters.includes(sh.letter)) { this.collectLetter(sh.letter, hit.x, hit.y, hit.z); return; }
    }
    if (!this.mining || this.mining.key !== key) {
      if (this.kid.isProtected(hit.x, hit.y, hit.z)) {
        this.ui.say(tr('Ini bangunan desa, jangan dirusak ya. Yuk bangun rumah atau masjidmu sendiri! 🕌', 'This is a village building, let’s keep it nice. Build your own house or masjid instead! 🕌'), 'ok', 4500);
        SFX.error(); this.mining = { key, t: 0, need: Infinity }; return;
      }
      // a full bag: the block stays where it is (breaking it would throw what it drops away)
      const peek = def.drops ? def.drops(0.5) : [[hit.id, 1]] as [number, number][];
      if (!this.inv.creative && peek.length && !peek.every(([d]) => this.inv.room(d))) {
        this.bagFull(); SFX.error(); this.mining = { key, t: 0, need: Infinity }; return;
      }
      const tool = this.inv.toolSpeed(def.tool, 0);
      if (def.tier && !this.inv.creative && tool.tier < def.tier) {
        if (!this.mining || this.mining.key !== key) {
          const need = [tr('beliung kayu', 'a wooden pickaxe'), tr('beliung batu', 'a stone pickaxe'), tr('beliung besi', 'an iron pickaxe')][def.tier - 1];
          this.ui.toast(tr(`⛏️ Butuh ${need} untuk menggali ini`, `⛏️ You need ${need} to mine this`));
          SFX.error();
        }
        this.mining = { key, t: 0, need: Infinity };
        return;
      }
      const need = this.inv.creative ? 0.18 : Math.max(0.12, def.hardness * 0.55 / tool.speed / (this.hasHat('hat_miner') ? 1.35 : 1) / thirstSpeed(this.thirst.h.me));
      this.mining = { key, t: 0, need };
    }
    if (this.mining.need === Infinity) return;
    this.mining.t += dt;
    this.mineAnim = 0.25;
    this.mineKind = LOG_LEAF[hit.id] !== undefined ? 'chop' : 'mine';
    if (Math.floor(this.mining.t / 0.22) !== Math.floor((this.mining.t - dt) / 0.22)) {
      // each strike: a material knock, a few chips off the face, a tiny jolt of the crack box
      SFX.hitMat(matOf(hit.id));
      this.fx.chips(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5, hit.nx, hit.ny, hit.nz, hit.id);
      this.crackPunch = 1; haptic(3);
    }
    const prog = this.mining.t / this.mining.need;
    this.ui.mineRing(prog);
    this.crack.visible = true;
    this.crack.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
    (this.crack.material as THREE.MeshBasicMaterial).map = this.crackTex[Math.min(4, Math.floor(prog * 5))];
    this.crackPunch = Math.max(0, this.crackPunch - dt * 8);
    this.crack.scale.setScalar(1 + this.crackPunch * 0.06);
    if (this.mining.t >= this.mining.need) { this.breakBlock(hit.x, hit.y, hit.z, hit.id); this.mining = null; this.ui.mineRing(0); this.crack.visible = false; }
  }

  private breakBlock(x: number, y: number, z: number, id: number) {
    const def = BLOCKS[id]!;
    if (id === B.PATH_ROCK) this.deeds.clearedPath(x, y, z);
    const w = this.world;
    // water flows into the hole if it touches water
    const nearWater = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]].some(([a, b, c]) => w.get(x + a, y + b, z + c) === B.WATER);
    w.set(x, y, z, nearWater ? B.WATER : B.AIR);
    // plants / torches resting on top drop too
    const above = w.get(x, y + 1, z);
    const at = new THREE.Vector3(x + 0.5, y + 0.5, z + 0.5);
    if (BLOCKS[above]?.render === 'cross') { w.set(x, y + 1, z, B.AIR); this.give(BLOCKS[above]!.drops ? BLOCKS[above]!.drops!(Math.random()) : [[above, 1]], at.clone().setY(y + 1.5)); }
    const drops = this.inv.creative ? [] : def.drops ? def.drops(Math.random()) : [[id, 1]] as [number, number][];
    this.give(drops, at);
    this.fx.breakBurst(at.x, at.y, at.z, id);
    SFX.breakMat(matOf(id)); haptic(8);
    this.ents.startleNear(at);
    const onTop = this.deco.at(x, y + 1, z);
    if (onTop) this.pickUpDeco(onTop);
    this.dirtySave = true;
    this.saplings = this.saplings.filter(s => !(s.x === x && s.y === y && s.z === z));
    if (LOG_LEAF[id]) this.fellTree(x, y, z, id);
    this.english?.picked(x, y, z, id);
  }

  /** Chopping the trunk of a real tree brings the logs above down too, then its leaves drift away. */
  private fellTree(x: number, y: number, z: number, log: number) {
    const w = this.world, leaf = LOG_LEAF[log];
    const logs: [number, number, number][] = [];
    const seen = new Set<string>();
    const q: [number, number, number][] = [[x, y + 1, z]];
    while (q.length && logs.length < 16) {
      const [a, b, c] = q.shift()!;
      const k = a + ',' + b + ',' + c;
      if (seen.has(k) || b < y || Math.abs(a - x) > 2 || Math.abs(c - z) > 2) continue;
      seen.add(k);
      if (w.get(a, b, c) !== log) continue;
      logs.push([a, b, c]);
      q.push([a, b + 1, c], [a + 1, b, c], [a - 1, b, c], [a, b, c + 1], [a, b, c - 1]);
    }
    const top = logs.length ? Math.max(...logs.map(l => l[1])) : y;
    // only natural-looking trees (leaves around the top) fall; posts and houses stay put
    let leafy = false;
    for (let a = -2; a <= 2 && !leafy; a++) for (let c = -2; c <= 2 && !leafy; c++) for (let b = 0; b <= 2; b++) if (w.get(x + a, top + b, z + c) === leaf) { leafy = true; break; }
    if (!leafy) return;
    const creative = this.inv.creative;
    logs.forEach(([a, b, c], i) => setTimeout(() => {
      if (w.get(a, b, c) !== log) return;
      w.set(a, b, c, B.AIR);
      this.fx.breakBurst(a + 0.5, b + 0.5, c + 0.5, log);
      if (!creative) this.give([[log, 1]], new THREE.Vector3(a + 0.5, b + 0.5, c + 0.5));
      if (i % 2 === 0) SFX.breakMat('wood');
    }, 90 * (i + 1)));
    // leaves that no longer touch a trunk drift away and drop their gifts
    setTimeout(() => {
      const isLog = (id: number) => id === B.OAK_LOG || id === B.PINE_LOG || id === B.PALM_LOG;
      const gone: [number, number, number][] = [];
      for (let a = x - 4; a <= x + 4; a++) for (let c = z - 4; c <= z + 4; c++) for (let b = top - 6; b <= top + 3; b++) {
        if (w.get(a, b, c) !== leaf) continue;
        let near = false;
        for (let da = -2; da <= 2 && !near; da++) for (let dc = -2; dc <= 2 && !near; dc++) for (let db = -2; db <= 1; db++) if (isLog(w.get(a + da, b + db, c + dc))) { near = true; break; }
        if (!near) gone.push([a, b, c]);
      }
      gone.sort(() => Math.random() - 0.5).forEach(([a, b, c], i) => setTimeout(() => {
        if (w.get(a, b, c) !== leaf) return;
        w.set(a, b, c, B.AIR);
        if (i % 3 === 0) { this.fx.breakBurst(a + 0.5, b + 0.5, c + 0.5, leaf); SFX.breakMat('leaves'); }
        if (!creative) { const d = BLOCKS[leaf]!.drops!(Math.random()); if (d.length) this.give(d, new THREE.Vector3(a + 0.5, b + 0.5, c + 0.5)); }
      }, 40 * i));
    }, 90 * (logs.length + 2));
  }

  /**
   * Items go into the bag straight away (so nothing can be lost), and when we
   * know where they came from their icons fly there first; the bag counter and
   * the hotbar bump show on arrival.
   */
  private bagFullAt = -1e9;
  /** the bag is full: say so (not too often) */
  bagFull() {
    const now = performance.now(); if (now - this.bagFullAt < 8000) return; this.bagFullAt = now;
    this.ui.toast(tr('🎒 Tasnya penuh! Taruh atau pakai sesuatu dulu ya.', '🎒 Your bag is full! Put something down or use it first.'), 3500);
  }
  private give(drops: [number, number][], from?: THREE.Vector3) {
    for (const [d, n] of drops) {
      if (this.inv.add(d, n) > 0) this.bagFull();
      this.stats.mined[d] = (this.stats.mined[d] || 0) + n;
      this.collectFx(d, n, from);
    }
    if (drops.length && !from) SFX.pickup();
    if (drops.length && !this.mining && this.mineAnim <= 0) this.anim.play('collect');
    this.checkQuests();
  }

  // ---------- building helpers: preview, rotation, furniture ----------
  /** see-through block where the held block will go, with an arrow for blocks that face a way */
  private makeBlockGhost() {
    const g = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.004, 1.004, 1.004), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.38, depthWrite: false }));
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }));
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 4), new THREE.MeshBasicMaterial({ color: 0xffd874 }));
    arrow.rotation.x = Math.PI / 2; arrow.position.set(0, 0, 0.62); arrow.name = 'arrow';
    box.name = 'box'; edges.name = 'edges';
    g.add(box, edges, arrow); g.visible = false;
    this.scene.add(g);
    return g;
  }
  /** blocks whose front looks different from their sides can be turned */
  private turnable(id: number) { const b = BLOCKS[id]; return !!b && b.render === 'cube' && !!b.front && b.front !== b.side; }
  /** the rotate button / T key: turn the next placement a quarter */
  rotatePlacement() {
    const held = this.inv.held()?.id ?? -1;
    if (this.fun.plan) { this.fun.rotatePlan(); return; }
    if (!(isDeco(held) || this.turnable(held))) return;
    this.placeRot = (this.placeRot + 1) % 4; SFX.click(); haptic(4);
  }
  /** can a block / object go into cell (x,y,z)? */
  private cellFree(x: number, y: number, z: number, solid: boolean) {
    const cur = this.world.get(x, y, z);
    if (cur !== B.AIR && cur !== B.WATER && cur !== B.TALL_GRASS) return false;
    if (y <= 0 || y >= H - 1) return false;
    if (this.deco.at(x, y, z)) return false;
    if (this.kid.isProtected(x, y, z)) return false;
    if (solid && this.player.occupies(x, y, z)) return false;
    return true;
  }
  /** every frame: show what the held block or furniture would look like where you're aiming */
  private updatePlacementPreview(hit: ReturnType<World['raycast']>, blocked: boolean) {
    const held = this.inv.held()?.id ?? -1;
    const g = this.blockGhost;
    g.visible = false; this.deco.preview(null);
    this.ui.showRotate(!this.fun.plan && (isDeco(held) || this.turnable(held))); // blueprints have their own rotate button
    if (!hit || blocked || this.fun.plan || this.paused) return;
    const p = this.player.pos;
    if (isDeco(held)) {
      if (hit.ny !== 1) return;
      const x = hit.x, y = hit.y + 1, z = hit.z;
      const rot = (faceToward(x, z, p.x, p.z) + this.placeRot) % 4;
      this.deco.preview(held, x, y, z, rot, this.cellFree(x, y, z, false));
      return;
    }
    if (!isBlockId(held)) return;
    const x = hit.x + hit.nx, y = hit.y + hit.ny, z = hit.z + hit.nz;
    const def = BLOCKS[held]!;
    const ok = this.cellFree(x, y, z, def.solid);
    g.position.set(x + 0.5, y + 0.5, z + 0.5);
    const box = g.getObjectByName('box') as THREE.Mesh, edges = g.getObjectByName('edges') as THREE.LineSegments, arrow = g.getObjectByName('arrow')!;
    (box.material as THREE.MeshBasicMaterial).color.setHex(ok ? def.color : 0xff6b6b);
    (edges.material as THREE.LineBasicMaterial).color.setHex(ok ? 0xffffff : 0xff4040);
    box.scale.setScalar(def.render === 'cross' ? 0.6 : 1); box.position.y = def.render === 'cross' ? -0.2 : 0;
    arrow.visible = this.turnable(held) && ok;
    g.rotation.y = ((faceToward(x, z, p.x, p.z) + this.placeRot) % 4) * Math.PI / 2;
    g.visible = true;
  }
  /** furniture you aim at: Use turns it, holding Mine picks it up */
  private turnDeco(d: NonNullable<ReturnType<Decor['raycast']>>['d']) {
    this.deco.turn(d); SFX.placeMat('wood'); haptic(5);
    this.fx.puff(d.x + 0.5, d.y + 0.5, d.z + 0.5, B.PLANKS);
    this.anim.play('build'); this.saveSoon();
  }
  private pickUpDeco(d: NonNullable<ReturnType<Decor['raycast']>>['d']) {
    this.deco.remove(d);
    this.inv.add(d.id, 1);
    this.collectFx(d.id, 1, new THREE.Vector3(d.x + 0.5, d.y + 0.4, d.z + 0.5));
    SFX.breakMat('wood'); haptic(8); this.anim.play('collect'); this.saveSoon();
  }
  private placeDeco(hit: NonNullable<ReturnType<World['raycast']>>, id: number) {
    if (hit.ny !== 1) { this.ui.toast(tr('Taruh di atas lantai atau tanah ya 🪑', 'Put it on top of the floor or ground 🪑')); return; }
    const x = hit.x, y = hit.y + 1, z = hit.z;
    if (!this.cellFree(x, y, z, false)) { SFX.error(); this.ui.toast(tr('Tempatnya sudah terisi', 'That spot is taken')); return; }
    if (this.world.get(x, y, z) === B.TALL_GRASS) this.world.set(x, y, z, B.AIR);
    const rot = (faceToward(x, z, this.player.pos.x, this.player.pos.z) + this.placeRot) % 4;
    this.deco.place(id, x, y, z, rot);
    this.inv.useHeld();
    this.stats.placed++; this.bedtime.lastBuildAt = performance.now();
    this.stats.decorated = (this.stats.decorated || 0) + 1;
    SFX.placeMat('wood'); haptic(6);
    this.fx.puff(x + 0.5, y + 0.5, z + 0.5, B.PLANKS);
    this.anim.play('build');
    if (this.stats.decorated === 1) this.ui.say(tr('Cantik! Ketuk hiasan untuk memutarnya, tahan untuk mengambilnya lagi 🪑', 'Pretty! Tap a decoration to turn it, hold to pick it up again 🪑'), 'ok', 6000);
    this.checkQuests(); this.saveSoon();
  }

  private flyBurst = 0;
  private flyBurstAt = 0;
  /** show an item arriving: flies from `from` to the player when given, else just the bag notice */
  collectFx(id: number, n: number, from?: THREE.Vector3) {
    this.english?.gained(id);
    if (!from || this.settings.lowGfx) { this.ui.pickup(id, n); this.ui.bumpSlot(id); return; }
    const now = performance.now();
    if (now - this.flyBurstAt > 600) this.flyBurst = 0;
    this.flyBurstAt = now;
    const k = this.flyBurst++;
    const target = () => { const q = this.player.pos; return new THREE.Vector3(q.x, this.player.visY + 0.9, q.z); };
    this.fx.flyItem(id, from, target, Math.min(k, 8) * 0.08, () => { this.ui.pickup(id, n); this.ui.bumpSlot(id); SFX.pop(k); });
  }

  private useBlock(hit: ReturnType<World['raycast']>) {
    const held = this.inv.held();
    if (held?.id === I.BOTTLE && hit?.id !== B.BED && hit?.id !== B.CHARITY_BOX) { this.thirst.use(this.nearDrinkingWater()); return; }
    if (hit) {
      // interactive blocks
      if (hit.id === B.BED) { this.sleep(); return; }
      if (hit.id === B.CHARITY_BOX) { this.deeds.charityBox(); return; }
      // the village well and the fountain: make wudu
      if ((!held || !isBlockId(held.id)) && this.wuduSpots().some(([wx, wy, wz]) => Math.hypot(hit.x + 0.5 - wx, hit.z + 0.5 - wz) < 2.6 && Math.abs(hit.y - wy) < 4)) { this.ui.wudu(); return; }
      if (hit.id === B.CHEST) { this.fun.openChest(hit.x, hit.y, hit.z); return; }
      if (hit.id === B.BEDUG) { this.festive.bedug(); return; }
      if (hit.id === B.TELESCOPE) { this.ui.telescope(); return; }
      if (hit.id === B.RAFT_DOCK) { this.startRaft(); return; }
      if (hit.id === B.MAP_SCROLL) { this.treasure.collect(hit.x, hit.y, hit.z); return; }
      if (hit.id === B.WORKBENCH || hit.id === B.FURNACE) { this.ui.openBook('craft'); return; }
      if (hit.id === B.CAMPFIRE) { this.ui.toast(tr('🔥 Api unggun! Pilih ikan bakar atau steak untuk dipanggang', '🔥 Campfire! Choose grilled fish or steak to cook'), 3500); this.ui.openBook('craft'); return; }
      if (hit.id === B.BOOKSHELF) { const ks = Object.keys(DUAS).filter(k => k !== 'takbir'); const d = DUAS[ks[Math.floor(Math.random() * ks.length)]]; this.ui.duaCard(d, ic('book') + tr('Doa sehari-hari', 'Daily du’a')); return; }
      if (isLetter(hit.id) && !(held && isBlockId(held.id))) { this.ui.letterCard(hit.id - B.LETTER_0, false); return; }
    }
    if (held && held.id === I.BOAT) { this.fun.tryBoat(); return; }
    if (held && held.id === I.ANGPAO) { this.eid.openAngpao(); return; }
    if (held && isKite(held.id)) { this.kites.toggle(held.id); return; }
    if (held && held.id === I.FIREWORK) { this.eid.launch(); return; }
    if (held && isDeco(held.id)) { if (hit) this.placeDeco(hit, held.id); return; }
    if (held && FOOD.has(held.id)) { this.eat(); return; }
    if (!hit || !held || !isBlockId(held.id)) { if (!hit && !held) return; if (held && !isBlockId(held.id) && !FOOD.has(held.id)) this.ui.toast(tr('Pegang balok untuk dipasang 🧱', 'Hold a block to place it 🧱')); return; }
    const x = hit.x + hit.nx, y = hit.y + hit.ny, z = hit.z + hit.nz;
    const cur = this.world.get(x, y, z);
    if (cur !== B.AIR && cur !== B.WATER && cur !== B.TALL_GRASS) return;
    if (this.deco.at(x, y, z)) { SFX.error(); return; }
    const def = BLOCKS[held.id]!;
    if (def.solid && this.player.occupies(x, y, z)) return;
    if (y <= 0 || y >= H - 1) return;
    if (def.render === 'cross') {
      const below = this.world.get(x, y - 1, z);
      if (!BLOCKS[below]?.solid) { this.ui.toast(tr('Harus di atas balok padat', 'Needs a solid block below')); return; }
      if (held.id === B.MANGROVE_SEEDLING) {
        // mangroves grow in shallow water: the seedling goes in water one block deep, on mud or sand
        if (cur !== B.WATER || ![B.MUD, B.SAND, B.DIRT, B.GRASS, B.CLAY, B.GRAVEL].includes(below) || this.world.get(x, y + 1, z) === B.WATER) { this.ui.toast(tr('🌿 Tanam bibit bakau di air dangkal ya', '🌿 Plant mangrove seedlings in shallow water')); return; }
        this.saplings.push({ x, y, z, id: held.id, t: 0 });
        this.stats.planted++; this.stats.mangroves = (this.stats.mangroves || 0) + 1; this.kid.reward('plant'); this.amal('plant');
        this.ui.say(tr('Masya Allah! Bibit bakau ini akan tumbuh dan melindungi pantai dari ombak 🌿', 'Masha Allah! This mangrove will grow and protect the coast from the waves 🌿'), 'ok');
      } else if (cur === B.WATER && !def.aquatic) { this.ui.toast(tr('Tanaman ini tidak bisa tumbuh di air', 'This plant can’t grow in water')); return; }
      else if ((held.id === B.SAPLING || held.id === B.PALM_SAPLING || held.id === B.PINE_SAPLING)) {
        if (![B.GRASS, B.DIRT, B.SNOW_GRASS, B.SAND].includes(below)) { this.ui.toast(tr('Tanam bibit di tanah atau rumput ya 🌱', 'Plant saplings on dirt or grass 🌱')); return; }
        this.saplings.push({ x, y, z, id: held.id, t: 0 });
        this.stats.planted++; this.kid.reward('plant'); this.amal('plant');
        this.ui.say(tr('Masya Allah, pohonnya nanti tumbuh! Menanam pohon itu sedekah 🌱', 'Masha Allah, it will grow into a tree! Planting trees is a good deed 🌱'), 'ok');
      }
    }
    this.world.set(x, y, z, held.id);
    this.english?.placed(held.id);
    if (this.turnable(held.id)) this.world.setFacing(x, y, z, (faceToward(x, z, this.player.pos.x, this.player.pos.z) + this.placeRot) % 4);
    this.setUndo([[x, y, z, held.id]], this.inv.creative ? [] : [[held.id, 1]]);
    this.inv.useHeld();
    this.stats.placed++; this.bedtime.lastBuildAt = performance.now();
    if (this.stats.placed % 20 === 0) { this.kid.reward('quest', 0.2); }
    this.stats.placedIds[held.id] = (this.stats.placedIds[held.id] || 0) + 1;
    SFX.placeMat(matOf(held.id)); haptic(6);
    this.fx.puff(x + 0.5, y + 0.5, z + 0.5, held.id);
    this.mineAnim = 0.2;
    this.anim.play('build');
    this.checkQuests();
  }

  /** `hello`: the 👋 button over Baby Mo, which only ever says hi (it never hands over what you hold) */
  useEntity(e: unknown, hello = false) {
    const held = hello ? null : this.inv.held();
    if (e instanceof Companion && held?.id === I.BOTTLE) { this.thirst.giveMo(); return; }
    if (e instanceof Companion) {
      const now = performance.now();
      if (now - this.moTapAt < 900 && !(held && FOOD.has(held.id))) return; // one hello at a time
      this.moTapAt = now;
      if (this.stats.smileDay !== this.day) { this.stats.smileDay = this.day; this.amal('smile'); }
      this.stats.talked.mo = true;
      e.celebrate = 1.2; SFX.pet();
      this.fx.hearts(e.pos.x, e.pos.y + 1.8, e.pos.z, 2);
      if (held && FOOD.has(held.id)) { this.giveFood(e.pos); this.ui.say(tr('Terima kasih! Kamu baik sekali 💚 Berbagi itu indah.', 'Thank you! You are so kind 💚 Sharing is beautiful.'), 'ok', undefined, 2); }
      else this.moTalk(this.moLine());
      this.checkQuests();
      return;
    }
    if (e instanceof Npc) { this.talkNpc(e); return; }
    if (e instanceof Animal) {
      if (this.farm?.owns(e)) { this.farm.tapAnimal(e); return; }
      if (this.sanctuary.isLost(e)) { this.sanctuary.befriend(e); return; }
      if (this.sanctuary.isHome(e) && this.sanctuary.feed(e)) return;
      if (held && (held.id === I.DATES || held.id === I.APPLE) && e !== this.fun.pet) { this.fun.offerAdopt(e); return; }
      if (e.kind === 'camel' && !this.fun.riding) { this.fx.hearts(e.pos.x, e.pos.y + e.rig.height, e.pos.z, 2); this.fun.rideCamel(e); return; }
      if (e === this.fun.pet) { if (e.petCd > 0) { this.fx.hearts(e.pos.x, e.pos.y + e.rig.height, e.pos.z, 1); return; } e.petCd = 1.5; e.cheer(); e.spin = 0.7; this.fx.hearts(e.pos.x, e.pos.y + e.rig.height, e.pos.z, 4); SFX.pet(); SFX.critter(e.kind); this.ui.toast(tr(`💕 ${this.stats.pet!.name} senang sekali!`, `💕 ${this.stats.pet!.name} is so happy!`)); this.stats.petted++; this.checkQuests(); return; }
      // tapping again right away: a single heart, but no extra stars or counts
      if (e.petCd > 0) { this.fx.hearts(e.pos.x, e.pos.y + e.rig.height, e.pos.z, 1); return; }
      e.petCd = 1.5; e.cheer();
      this.fx.hearts(e.pos.x, e.pos.y + e.rig.height, e.pos.z, 3);
      SFX.pet(); SFX.critter(e.kind); haptic(10);
      this.stats.petted++; this.kid.reward('pet'); this.amal('animal');
      const from = new THREE.Vector3(e.pos.x, e.pos.y + e.rig.height * 0.6, e.pos.z);
      const share = (id: number, n: number) => { this.inv.add(id, n); this.collectFx(id, n, from); this.anim.play('collect'); };
      if (e.cooldown <= 0) {
        if (e.kind === 'cow' || e.kind === 'camel' || e.kind === 'goat') { share(I.MILK, 1); this.stats.milk++; e.cooldown = 60; this.ui.toast(tr(`🥛 ${t2(ANIMAL_NAME[e.kind])} memberi susu. Terima kasih!`, `🥛 The ${t2(ANIMAL_NAME[e.kind]).toLowerCase()} shared some milk. Thank you!`)); }
        else if (e.kind === 'chicken') { share(I.EGG, 1); this.stats.eggs++; e.cooldown = 45; this.ui.toast(tr('🥚 Ayam memberi telur!', '🥚 The chicken laid an egg!')); }
        else if (e.kind === 'sheep' && !e.sheared) { share(B.WOOL_WHITE, 2); this.stats.wool += 2; e.sheared = true; e.cooldown = 120; setTimeout(() => (e.sheared = false), 120000); this.ui.toast(tr('🐑 Domba berbagi wol lembut!', '🐑 The sheep shared soft wool!')); }
        else this.ui.toast(tr('💕 Meong~ Kucing senang dielus!', '💕 Meow~ The cat loves being petted!'));
      } else this.ui.toast(tr(`💕 ${t2(ANIMAL_NAME[e.kind])} senang disayang!`, `💕 The ${t2(ANIMAL_NAME[e.kind]).toLowerCase()} is happy!`));
      this.checkQuests();
    }
  }
  private giveFood(at: THREE.Vector3) {
    this.inv.useHeld(); this.stats.gave++; this.kid.reward('give'); this.ui.confetti(20); this.amal('share');
    this.fx.hearts(at.x, at.y + 2, at.z, 5); SFX.quest();
    this.checkQuests();
  }

  private talkNpc(n: Npc) {
    n.lookAt(this.player.pos); n.waving = true; setTimeout(() => (n.waving = false), 1500);
    this.stats.talked[n.id] = true;
    // the first hello to each villager each day counts as spreading salam
    const sd = (this.stats.salamDay ??= {}); if (sd[n.id] !== this.day) { sd[n.id] = this.day; this.amal('salam'); }
    const held = this.inv.held();
    const food = held && FOOD.has(held.id);
    const portrait = n.id === 'ustadz' ? 'img/ibrahim-face.webp' : '';
    const face = n.id === 'ustadz' ? portrait : n.id === 'aminah' ? '🧕' : '👴';
    if (food) {
      const gift = [B.MOSAIC, B.GOLD_TILE, B.LANTERN, B.WOOL_PURPLE][Math.floor(Math.random() * 4)];
      this.giveFood(n.pos);
      this.inv.add(gift, 2);
      this.ui.dialog({ face, img: !!portrait, who: n.name, text: tr(`Masya Allah, terima kasih ya! Semoga Allah membalas kebaikanmu. 🤲<br>Ini hadiah kecil untukmu: <b>${t2(nameOf(gift))} ×2</b>`, `Masha Allah, thank you! May Allah reward your kindness. 🤲<br>Here's a small gift: <b>${t2(nameOf(gift))} ×2</b>`) });
      return;
    }
    if (this.eid.greet(n.id, n.name, face, !!portrait, n.pos)) return;
    if (n.id === 'ustadz') {
      const k = this.stats.letters.length;
      // Dad's first hello comes with a wooden pickaxe; later he sometimes shares a building tip
      const first = !this.stats.talked.adamGift;
      if (first) { this.stats.talked.adamGift = true; this.inv.add(I.WOOD_PICK, 1); this.ui.pickup(I.WOOD_PICK, 1); SFX.quest(); }
      const tips: [string, string][] = [
        ['Mau bangun rumah cepat? Buka 🏗️ Rancang, pilih rancangan, lalu tekan Bangun.', 'Want to build a house fast? Open 🏗️ Blueprints, pick one and press Build.'],
        ['Tebang pohon dari batang paling bawah, nanti seluruh pohonnya tumbang.', 'Chop a tree from the bottom log and the whole tree comes down.'],
        ['Salah pasang balok? Ketuk tombol batal ↩️ ya.', 'Placed a block by mistake? Just tap undo ↩️.'],
        ['Kalau tersesat, ketuk tombol rumah 🏠 untuk pulang.', 'If you get lost, tap the home button 🏠 to come back.'],
      ];
      const tip = tips[Math.floor(Math.random() * tips.length)];
      const extra = first ? '<br><br>' + tr('Ini hadiah dari Ayah: <b>beliung kayu</b> buat menggali batu. Ayo bangun sesuatu yang keren! 💪', 'Here’s a present from Dad: a <b>wooden pickaxe</b> for digging stone. Let’s build something awesome! 💪')
        : Math.random() < 0.5 ? '<br><br>💡 ' + tr(tip[0], tip[1]) : '';
      this.ui.dialog({
        face, img: !!portrait, who: n.name,
        text: (k === 0 ? (this.full ? tr('Wa’alaikumussalam! Di dunia ini ada <b>28 huruf hijaiyah</b> yang bersinar di kuil-kuil kecil. Ikuti kompas emas, dan dengarkan bunyi setiap huruf ya.', 'Wa’alaikumussalam! There are <b>28 hijaiyah letters</b> glowing in little shrines around this world. Follow the golden compass and listen to each letter’s sound.')
            : tr(`Wa’alaikumussalam! Ada huruf hijaiyah yang bersinar di kuil-kuil kecil. Ikuti kompas emas untuk menemukan <b>${FREE_LETTERS} huruf pertama</b>!`, `Wa’alaikumussalam! Hijaiyah letters glow in little shrines. Follow the golden compass to find the <b>first ${FREE_LETTERS} letters</b>!`))
          : !this.full && k >= FREE_LETTERS && k < 28 ? tr(`Masya Allah, <b>${k} huruf</b> pertama sudah kamu temukan! Ayo latihan tebak huruf bersama Ayah.`, `Masha Allah, you found the first <b>${k} letters</b>! Let’s practise them in a letter quiz.`)
          : k < 28 ? tr(`Masya Allah, kamu sudah menemukan <b>${k} huruf</b>! Mau latihan tebak huruf bersama Ayah?`, `Masha Allah, you have found <b>${k} letters</b>! Want to practise a letter quiz with me?`)
            : tr('Subhanallah! Semua 28 huruf sudah kamu temukan. Teruslah belajar sampai bisa membaca Al-Qur’an ya!', 'Subhanallah! You found all 28 letters. Keep learning until you can read the Qur’an!')) + extra,
        buttons: [
          ...(k >= 1 ? [{ label: ic('sparkles') + tr('Tebak huruf', 'Letter quiz'), cls: 'gold', fn: () => this.ui.quiz() }] : []),
          { label: ic('book') + tr('Buku huruf', 'Letter book'), cls: 'ghost', fn: () => this.ui.openBook('letters') },
          { label: ic('blueprint') + tr('Lihat rancangan', 'See blueprints'), cls: 'ghost', fn: () => this.ui.openBook('build') },
          { label: '🇬🇧 ' + tr('Sapa dalam Bahasa Inggris', 'Say hello in English'), cls: 'ghost', fn: () => this.english.chat(n.name, face, !!portrait) },
          ...stagesDone(this.stats.iqro?.n ?? 0).filter(st => !(this.stats.iqro?.exams ?? []).includes(st)).slice(0, 1).map(st => ({ label: `📝 ${tr('Ujian Iqro', 'Iqro exam')} ${st}`, cls: 'gold', fn: () => this.iqroExam(st) })),
          { label: tr('Terima kasih, Ayah', 'Thank you, Dad') },
        ],
      });
    } else if (n.id === 'aminah') {
      this.ui.dialog({
        face, img: !!portrait, who: n.name,
        text: tr('Assalamu’alaikum, Nak! Ibu sedang menyiapkan takjil untuk tetangga. Rasulullah SAW suka berbuka dengan <b>kurma</b>. Resep takjil: <b>3 kurma + 1 susu</b>. Kurma ada di pohon kurma, susu dari sapi atau unta yang disayang. Kalau mau berbagi, bawa makanan ke sini ya! 🍽️',
          'Assalamu’alaikum, dear! I’m preparing iftar snacks for the neighbours. The Prophet (peace be upon him) liked to break his fast with <b>dates</b>. Recipe: <b>3 dates + 1 milk</b>. Dates grow on date palms, and cows or camels share milk when you’re kind. If you’d like to share, bring some food here! 🍽️'),
        buttons: [
          ...(this.inv.count(I.DATES) >= 3 ? [{ label: tr('🥩 Tukar 3 kurma dengan daging halal', '🥩 Trade 3 dates for halal meat'), cls: 'gold', fn: () => { this.inv.remove(I.DATES, 3); this.inv.add(I.MEAT, 1); this.collectFx(I.MEAT, 1, n.pos.clone().setY(n.pos.y + 1.2)); SFX.pickup(); this.ui.toast(tr('🥩 Daging halal untukmu. Masak di tungku ya!', '🥩 Halal meat for you. Cook it at a furnace!')); } }] : []),
          { label: '🛒 ' + tr('Toko desa', 'Village shop'), cls: 'ghost', fn: () => this.ui.shop() },
          { label: '🇬🇧 ' + tr('Sapa dalam Bahasa Inggris', 'Say hello in English'), cls: 'ghost', fn: () => this.english.chat(n.name, face, !!portrait) },
          { label: tr('Terima kasih, Bu', 'Thank you') },
        ],
      });
    } else {
      const np = this.nextGamePrayer();
      this.ui.dialog({
        face, img: !!portrait, who: n.name,
        text: tr(`Lihat matahari, Nak. <b>Subuh</b> saat fajar, <b>Dzuhur</b> saat matahari tinggi, <b>Ashar</b> sore hari, <b>Maghrib</b> saat matahari terbenam, dan <b>Isya</b> saat malam. Sekarang pukul ${this.fmtGame(this.hour)}, sholat berikutnya <b>${prayerName(np.p)}</b> pukul ${this.fmtGame(np.h)}.<br>Kakek juga suka menanam pohon — bibit yang kamu tanam akan tumbuh besar! 🌱`,
          `Look at the sun, child. <b>Fajr</b> is at dawn, <b>Dhuhr</b> when the sun is high, <b>Asr</b> in the afternoon, <b>Maghrib</b> at sunset and <b>Isha</b> at night. It’s ${this.fmtGame(this.hour)} now; next is <b>${prayerName(np.p)}</b> at ${this.fmtGame(np.h)}.<br>I love planting trees too — saplings you plant will grow tall! 🌱`),
        buttons: [{ label: '🇬🇧 ' + tr('Sapa dalam Bahasa Inggris', 'Say hello in English'), cls: 'ghost', fn: () => this.english.chat(n.name, face, !!portrait) }, { label: ic('mosque') + tr('Jadwal sholat asli', 'Real prayer times'), cls: 'ghost', fn: () => this.ui.openBook('prayer') }, { label: tr('Terima kasih, Kek', 'Thank you, Grandpa') }],
      });
    }
    this.checkQuests();
  }
  /** tapping the raft at the river's dock */
  startRaft() {
    const r = this.gen.landmarks.find(l => l.id === 'river');
    if (r?.path) this.fun.raftRide(r.path);
  }
  private fmtGame(h: number) { const hh = Math.floor(h) % 24, mm = Math.floor((h % 1) * 60); return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); }

  private eat() {
    const held = this.inv.held()!;
    const s = this.schedule, h = this.hour;
    this.inv.useHeld();
    this.stats.ate++; this.amal('bismillah');
    SFX.pickup(); this.fx.hearts(this.player.pos.x, this.player.pos.y + 1.8, this.player.pos.z, 2);
    const ram = this.ramadhan.inRamadhan; // (iftar and suhoor are for Ramadan)
    const isIftar = ram && h >= s.maghrib && h < s.maghrib + 1.5;
    const isSahur = ram && h >= s.fajr - 2 && h < s.fajr;
    if (isIftar) {
      this.stats.iftar++; this.kid.reward('iftar');
      if (this.iftarDay !== this.day) { this.iftarDay = this.day; this.ui.duaCard(DUAS.iftar, tr('🌇 Doa berbuka puasa', '🌇 Du’a for breaking the fast')); }
      this.ui.toast(tr('🌙 Selamat berbuka! Alhamdulillah', '🌙 Happy iftar! Alhamdulillah'));
    } else if (isSahur) {
      this.stats.sahur++; this.kid.reward('sahur');
      this.ui.toast(tr('🍚 Sahur yang berkah! Bismillah', '🍚 A blessed suhoor! Bismillah'));
    } else this.ui.toast(tr(`😋 Bismillah… ${t2(nameOf(held.id))} enak! Alhamdulillah`, `😋 Bismillah… yummy ${t2(nameOf(held.id))}! Alhamdulillah`));
    this.goodWord('ate');
    this.checkQuests();
  }

  private sleep() {
    const s = this.schedule, h = this.hour;
    const night = h >= s.isha - 0.5 || h < s.fajr - 0.5;
    if (!night) { this.ui.toast(tr('🛏️ Kasur dipakai saat malam (setelah Isya)', '🛏️ Beds are for night time (after Isha)')); return; }
    // the Prophet ﷺ recited Al-Ikhlas, Al-Falaq and An-Nas before sleeping: the ones you have learned
    const quls = this.iqroQuls();
    this.ui.dialog({
      face: 'img/baby-mo-ok.webp', img: true, who: 'Baby Mo', text: quls.length ? tr('Sebelum tidur, Rasulullah ﷺ membaca Al-Ikhlas, Al-Falaq dan An-Nas. Mau baca bersama? Atau dengar cerita? 📚', 'Before sleeping, the Prophet ﷺ recited Al-Ikhlas, Al-Falaq and An-Nas. Shall we recite them together? Or hear a story? 📚') : tr('Mau dengar cerita dulu sebelum tidur? 📚', 'Shall I tell you a story before bed? 📚'),
      buttons: [
        ...(quls.length ? [{ label: '📖 ' + tr(`Baca ${quls.length === 3 ? '3 Qul' : 'surat'} dulu`, `Recite ${quls.length === 3 ? 'the 3 Quls' : 'surahs'} first`), cls: 'gold', fn: () => this.ui.reciteSurahs(quls, tr('🌙 Sebelum tidur', '🌙 Before sleeping'), () => this.goToSleep()) }] : []),
        { label: ic('book') + tr('Ya, cerita!', 'Yes, a story!'), cls: quls.length ? '' : 'gold', fn: () => this.festive.story(() => this.goToSleep()) }, { label: tr('Langsung tidur 😴', 'Just sleep 😴'), fn: () => this.goToSleep() }],
    });
  }
  private goToSleep() {
    const s = this.schedule;
    this.amal('sleep');
    this.ui.duaCard(DUAS.sleep, tr('🌜 Doa sebelum tidur', '🌜 Du’a before sleeping'), () => {
      this.ui.sleepFade(true);
      setTimeout(() => {
        if (!this.settings.dayMinutes) {
          // on the real clock it's really night: going to bed in the game is real bedtime (the island and the
          // prayer times keep to the real clock, so there's no skipping to the morning)
          this.stats.slept++;
          this.ui.sleepFade(false);
          if (this.settings.playLimit && this.stats.play?.day === this.dayKey) { this.bedtime.sleepNow(); return; }
          this.ui.say(tr('Selamat tidur! 🌙 Di dunia nyata juga sudah malam, waktunya tidur sungguhan. Pulaumu tersimpan, besok kita main lagi ya!', 'Goodnight! 🌙 It’s night in real life too, so it’s time to really sleep. Your island is saved: let’s play again tomorrow!'), 'ok', 8000);
          return;
        }
        if (this.hour > s.fajr) this.day++;
        this.hour = s.fajr + 0.05; this.lastHour = this.hour;
        this.stats.slept++;
        this.ui.sleepFade(false);
        this.ui.duaCard(DUAS.wake, tr('🌅 Doa bangun tidur', '🌅 Du’a after waking up'));
        this.checkQuests();
      }, 1500);
    });
  }

  private collectLetter(i: number, x: number, y: number, z: number) {
    if (this.stats.letters.includes(i)) return;
    if (!this.can('letter', true)) return; // letters 8-28: Full BabyMo Craft
    this.stats.letters.push(i);
    this.anim.play('celebrate', 1.6);
    this.world.set(x, y, z, B.AIR);
    this.inv.add(B.LETTER_0 + i, 1);
    SFX.letter(); haptic([15, 40, 15]); this.kid.reward('letter'); this.ui.confetti(40);
    this.fx.sparkle(x + 0.5, y + 0.5, z + 0.5, 30, 0xffd874, 3);
    this.ents.mo.celebrate = 2.5;
    // every letter brings a gift; every 4th one a treasure chest (shown after the letter card)
    const rw = letterReward(this.stats.letters.length);
    const from = new THREE.Vector3(x + 0.5, y + 0.5, z + 0.5);
    this.inv.add(rw.gift[0], rw.gift[1]); this.collectFx(rw.gift[0], rw.gift[1], from);
    this.ui.letterCard(i, true, rw);
    this.amal('letter'); // after the letter card, so its hadith card comes next
    if (rw.treasure) {
      for (const [id, n] of rw.treasure.gifts) this.inv.add(id, n);
      this.kid.reward('letter', 3);
      this.ui.treasure(rw.treasure);
    }
    if (!this.full && this.stats.letters.length === FREE_LETTERS && !this.stats.freeLettersDone) {
      this.stats.freeLettersDone = true;
      this.freeLettersParty();
    }
    if (this.stats.letters.length === 28) {
      SFX.fanfare(); this.fx.fireworks(this.player.pos.x, this.player.pos.y + 3, this.player.pos.z);
      setTimeout(() => this.ui.say(tr('Subhanallah! Kamu menemukan SEMUA 28 huruf hijaiyah! 🏆 Sekarang perjalanan Iqro dimulai: ikuti kompas emas ke buku pelajaran pertama 📖', 'Subhanallah! You found ALL 28 hijaiyah letters! 🏆 Now the Iqro journey begins: follow the golden compass to the first lesson book 📖'), 'alright', 9000), 800);      this.suitsUnlocked();
    }
    this.checkQuests();
    this.save();
  }

  /**
   * The first 7 letters (all the free part has): a real party, not just a note. The letters he found as big gold
   * tiles to tap and hear, a gift, and what to do next. The word for grown-ups about Full BabyMo Craft is small,
   * at the bottom, and not read aloud.
   */
  freeLettersParty() {
    const tiles = this.stats.letters.slice(0, FREE_LETTERS).map(i => `<button class="fl" data-i="${i}" aria-label="${LETTERS[i].name}"><b>${LETTERS[i].g}</b><small>${LETTERS[i].name}</small></button>`).join('');
    this.inv.add(I.DATES, 7);
    this.ui.dialog({ face: 'img/baby-mo-ok.webp', img: true, who: 'Baby Mo', cls: 'freeParty',
      text: tr('Masya Allah, kamu menemukan 7 huruf pertama! 🎉', 'Masha Allah, you found your first 7 letters! 🎉')
        + `<span data-mute><span class="flRow">${tiles}</span></span>`
        + tr('Ketuk tiap huruf untuk mendengarnya. Hadiahmu: 7 kurma! 🌴', 'Tap each letter to hear it. Your gift: 7 dates! 🌴') + '<br>'
        + tr('Sekarang latihan di tebak huruf, balapan kart, dan jelajahi pulau!', 'Now practise in the letter quiz, race your kart and explore the island!')
        + tr('<span data-mute><small class="grownNote">Untuk orang tua: 21 huruf lainnya ada di BabyMo Craft Lengkap.</small></span>', '<span data-mute><small class="grownNote">For grown-ups: the other 21 letters are in Full BabyMo Craft.</small></span>')
        + `<span data-mute>${this.ui.appStoreBadge('inParty')}</span>`,
      onShow: el => {
        SFX.fanfare(); this.ui.confetti(120);
        const p = this.player.pos; this.fx.fireworks(p.x, p.y + 3, p.z);
        el.querySelectorAll<HTMLElement>('.fl').forEach(b => b.onclick = () => { const L = LETTERS[+b.dataset.i!]; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); Speech.say(L.ar, L.name); });
      },
      buttons: [{ label: ic('sparkles') + tr('Tebak huruf', 'Letter quiz'), cls: 'gold', fn: () => this.ui.quiz() }, { label: tr('Main lagi', 'Keep playing'), cls: 'ghost' }] });
  }

  /** all 28 letters: the 10 hero suits open (a card after the letter card, with a button to try one on) */
  suitsUnlocked() {
    if (this.stats.suitsShown) return;
    this.stats.suitsShown = 1;
    this.ui.dialog({
      face: '🦸', who: tr('Hadiah 28 huruf!', 'Your 28-letter reward!'),
      text: tr('Masya Allah! <b>10 kostum pahlawan</b> terbuka untukmu! ⭐🌙⚡🍃🌊 Pahlawan sejati suka menolong 🤝', 'Masha Allah! <b>10 hero suits</b> are yours! ⭐🌙⚡🍃🌊 A real hero loves to help 🤝'),
      buttons: [{ label: '🦸 ' + tr('Coba kostumnya!', 'Try them on!'), cls: 'gold', fn: () => this.ui.openBook('wardrobe') }, { label: tr('Nanti', 'Later'), cls: 'ghost' }],
    });
  }

  /**
   * In the first two rakaat, after Al-Fatihah the imam reads a short surah: one you have learned on the
   * Iqro journey (the first time each prayer, a note says so, so you can recite quietly along).
   */
  private readNote: unknown = null;
  private imamReads(): string | null {
    const j = this.jamaah; if (!j) return null;
    const st = j.step;
    if (st.pose !== 'qiyam' || st.name[1] !== 'Standing' || st.rakaat > 2) return null;
    const learned = learnedSurahs(this.stats.iqro?.stars).filter(s => s.id !== 'fatihah');
    if (!learned.length) return 'Al-Fatihah';
    const s = learned[(st.rakaat - 1 + this.day) % learned.length];
    if (this.readNote !== j) { this.readNote = j; this.ui.toast(tr(`📖 Imam membaca Al-Fatihah dan ${s.name} — surat yang sudah kamu pelajari! Ikuti dalam hati ya 🤲`, `📖 The imam reads Al-Fatihah and ${s.name} — a surah you learned! Recite along quietly 🤲`), 5000); }
    return `Al-Fatihah + ${s.name}`;
  }
  /** the three Quls you have learned (recited before sleeping) */
  iqroQuls() { return learnedSurahs(this.stats.iqro?.stars).filter(x => ['ikhlas', 'falaq', 'nas'].includes(x.id)); }
  /** Dad's Iqro exams: for each finished stage not passed yet, an exam and a certificate */
  iqroExam(stage: number) {
    if (!this.can('exam')) return;
    this.ui.iqroExam(stage, examPool(stage), (right, missed = []) => {
      if (right < 0) return;
      if (right >= EXAM_PASS) {
        const ex = ((this.stats.iqro ??= { n: 0 }).exams ??= []); if (!ex.includes(stage)) ex.push(stage);
        this.addCoins(100, from => this.ui.coinPop(100, from));
        this.goodWord('big_win', true); this.kid.reward('quest');
        this.ui.iqroCertificate(stage, this.stats.kidName || tr('Sahabat Baby Mo', 'Baby Mo’s friend'), n => { this.stats.kidName = n; this.saveSoon(); });
      } else {
        // which sounds were missed, so the child knows what to practise (and can hear them again)
        const miss = missed.slice(0, 3), list = miss.map(m => `<b lang="ar" dir="rtl" style="font-size:1.4em">${m.ar}</b> (${m.lat})`).join(' · ');
        let k = 0; const hear = () => { if (k < miss.length) { Speech.say(miss[k].ar, miss[k].lat); k++; setTimeout(hear, 1400); } };
        this.ui.dialog({ face: 'img/ibrahim-face.webp', img: true, who: tr('Ayah Ibrahim', 'Dad'),
          text: tr(`<b>${right} dari 5</b> benar. Hampir! 💪`, `<b>${right} of 5</b> right. Nearly! 💪`) + (list ? '<br>' + tr('Latih lagi yang ini: ', 'Practise these again: ') + list : '') + '<br>' + tr('Lalu coba ujian lagi ya. Insya Allah bisa!', 'Then try the exam again. Insha Allah you can!'),
          buttons: [...(miss.length ? [{ label: '🔊 ' + tr('Dengar lagi', 'Hear them'), cls: 'gold', fn: () => { k = 0; hear(); } }] : []), { label: tr('Oke, Ayah', 'Okay, Dad'), cls: miss.length ? 'ghost' : 'gold' }] });
      }
      this.saveSoon();
    });
  }
  /** a good deed for the Amal Book: a small sparkle, and the first time, what Rasulullah ﷺ said about it */
  amal(id: string, n = 1, quiet = false) {
    const log = (this.stats.amal ??= newAmalLog());
    const first = recordAmal(log, id, new Date().toDateString(), n);
    const d = amalDeed(id); if (!d) return;
    if (!quiet) this.ui.amalPop(d, first);
    // a kind deed (sharing, planting, helping an animal, clearing the path…): "Barakallahu fik"
    if (!quiet && d.kind === 'kind' && id !== 'salam' && id !== 'smile') this.goodWord('helped');
    this.projects?.check();
    this.saveSoon();
  }
  /** today's three small goals: coins for each, and a bonus for all three */
  private dailyCheck(silent: boolean) {
    const d = this.stats.daily = dailyFor(this.stats.daily, this.stats, new Date().toDateString(), this.seed, this.full);
    for (const id of d.goals) {
      if (d.done.includes(id) || progress(d, this.stats, id) < GOALS.find(g => g.id === id)!.need) continue;
      d.done.push(id);
      if (silent) continue;
      const g = GOALS.find(g => g.id === id)!;
      this.addCoins(GOAL_COINS, from => this.ui.coinPop(GOAL_COINS, from));
      SFX.quest();
      this.ui.toast(`${g.icon} ${tr('Target hari ini selesai', 'Today’s goal done')}: ${tr(g.name[0], g.name[1])}! (${d.done.length}/3)`, 3500);
    }
    if (d.done.length === d.goals.length && !d.bonus) {
      d.bonus = true;
      if (silent) return;
      setTimeout(() => {
        this.addCoins(ALL_BONUS, from => this.ui.coinPop(ALL_BONUS, from));
        SFX.fanfare(); this.ui.confetti(80); this.ents.mo.celebrate = 3;
        this.ui.say(tr('Masya Allah! Semua target hari ini selesai! Bonus 100 koin 🎉 Sampai jumpa besok untuk target baru!', 'Masha Allah! All of today’s goals are done! A 100-coin bonus 🎉 Come back tomorrow for new goals!'), 'alright', 7000);
      }, 1800);
    }
  }
  checkQuests(silent = false) {
    this.dailyCheck(silent);
    for (const q of QUESTS) {
      if (this.questsDone.has(q.id)) continue;
      const [a, b] = q.goal(this.stats);
      if (a >= b) {
        this.questsDone.add(q.id);
        if (silent) continue;
        for (const [id, n] of q.reward) this.inv.add(id, n);
        SFX.quest(); haptic([10, 30, 10]); this.kid.reward('quest'); this.ui.confetti(36);
        this.addCoins(50, from => this.ui.coinPop(50, from));
        this.ents.mo.celebrate = 2;
        this.fx.sparkle(this.player.pos.x, this.player.pos.y + 2, this.player.pos.z, 20, 0x9bf29a, 2.5);
        const rw = q.reward.map(([id, n]) => `${t2(nameOf(id))} ×${n}`).join(', ');
        this.ui.toast(`${q.sticker} ${tr('Misi selesai', 'Quest done')}: ${t2(q.title)}! 🎁 ${rw}`, 4200);
        this.dirtySave = true;
      }
    }
  }

  // ---------- time-of-day events in the game world ----------
  private crossed(h: number) {
    const a = this.lastHour, b = this.hour;
    return a <= b ? h > a && h <= b : h > a || h <= b;
  }
  /**
   * The prayer moments come at the REAL prayer times of the player's town (not the island's faster day): the
   * bedug, the villagers walking to the masjid, praying together. If the game was opened up to 20 minutes after
   * a prayer time, that prayer still comes. The island's sky moves to match the prayer (dawn for Fajr, sunset for
   * Maghrib…) and its clock waits while the villagers pray. Iftar and suhoor only in real Ramadan.
   */
  private prayerSeen = new Set<string>();
  realPrayerTick() {
    if (!this.running || !this.realTimes) return;
    const now = new Date();
    if (this.townDate() !== this.timesDay) this.refreshTimes();
    if (this.ramadhan.inRamadhan) {
      const toFajr = (+this.realTimes.fajr - +now) / 60000, key = this.timesDay + 'sahur';
      if (toFajr > 0 && toFajr < 60 && !this.prayerSeen.has(key)) { this.prayerSeen.add(key); this.ui.say(tr('Psst… sebentar lagi Subuh. Ayo makan sahur! 🍚', 'Psst… Fajr is coming soon. Time for suhoor! 🍚'), 'idea', 6000); }
    }
    if (this.gameEvent || this.jamaah || this.prayingTogether) return;
    if (this.kid.tutorialActive()) return; // a brand-new player finishes the tutorial first (it comes after, within the 20 minutes)
    if (this.race?.active || this.playing || this.ui.locked) return; // (a game or bedtime: it comes when that ends, if still within the 20 minutes)
    for (const p of PRAYERS) {
      const t = this.realTimes[p], key = this.timesDay + p, late = (+now - +t) / 60000;
      if (late < 0 || late > 20 || this.prayerSeen.has(key)) continue;
      this.prayerSeen.add(key);
      if (!this.settings.reminders) return;
      this.startPrayerTime(p);
      return;
    }
  }
  /** the island's own day jumps to the prayer's moment, so the sky looks right (on the real clock it already is) */
  private matchSky(p: Prayer) {
    if (!this.settings.dayMinutes) return;
    const h = (this.schedule[p] + 0.02) % 24;
    if (h < this.hour - 0.01) this.day++;
    this.hour = h; this.lastHour = h;
  }
  private startPrayerTime(p: Prayer) {
    this.matchSky(p);
    const ramadan = this.ramadhan.inRamadhan;
    const first = !this.stats.prayersSeen; // the very first prayer time: a gentle invitation, not a pause
    // the villagers wait in the row until you join (12 minutes; longer while you're on your way)
    this.gameEvent = { p, untilMs: Date.now() + 12 * 60_000, attended: false };
    this.stats.prayersSeen++;
    // the bedug calls to prayer (a soft chime if a parent turned it off)
    if (this.settings.adhan !== false && adhan() > 0) this.ui.toast(tr(`🥁 Dug… dug… dug! Waktunya sholat ${prayerName(p)}!`, `🥁 Dum… dum… dum! It’s time for ${prayerName(p)}!`), 6000);
    else { SFX.drum(3); setTimeout(() => SFX.chime(), 1400); }
    if (p === 'maghrib' && ramadan) {
      // Ramadan: iftar first, everyone sits down together on the plaza, then goes to pray
      this.festive.setPicnic(true);
      this.ents.npcs.forEach((n, i) => n.goPray(true, this.festive.seat(i), 'picnic', PICNIC));
      this.picnicToMasjid = Date.now() + 40_000;
    } else this.ents.npcs.forEach((n, i) => n.goPray(true, this.rowSpot(n.id, i)));
    const lines: Record<Prayer, [string, string]> = {
      fajr: ['Sudah Subuh! Langit mulai terang. Warga berangkat ke masjid 🕌', 'It’s Fajr! The sky is getting lighter. The villagers are heading to the masjid 🕌'],
      dhuhr: ['Waktunya Dzuhur ☀️ Yuk ikut ke masjid!', 'Dhuhr time ☀️ Let’s go to the masjid!'],
      asr: ['Sudah Ashar 🌤️ Ayo sholat berjamaah!', 'It’s Asr 🌤️ Let’s pray together!'],
      maghrib: ramadan ? ['Waktunya Maghrib & berbuka puasa! 🌇 Makan kurma yuk!', 'Maghrib: time for iftar! 🌇 Let’s eat some dates!'] : ['Matahari terbenam, waktunya Maghrib 🌇 Ayo ke masjid!', 'The sun has set: it’s Maghrib 🌇 Let’s go to the masjid!'],
      isha: ['Sudah Isya 🌙 Ayo sholat berjamaah!', 'It’s Isha 🌙 Let’s pray together!'],
    };
    this.ui.say(tr(lines[p][0], lines[p][1]), p === 'maghrib' ? 'alright' : 'idea', 7000, 2);
    // the game pauses for the real prayer: the play timer stops until the child has prayed
    if (this.settings.prayPause !== false && !first) this.holdForPrayer(p);
  }
  /** how long the "I have prayed" button waits (time to make wudu and pray) */
  static PRAY_WAIT_MS = 330_000;
  /**
   * Pause the game for a real prayer time (as the Baby Mo app's games do): a card with Baby Mo praying, and
   * "I have prayed" opens after a few minutes. While it's open the game and the play timer stop; afterwards play
   * goes on with the same time left. It is kept in the save, so reloading the page brings the same card back.
   */
  holdForPrayer(p: Prayer) {
    const key = this.timesDay + p, h = this.stats.prayHold;
    if (!h || h.key !== key) this.stats.prayHold = { key, p, openAt: Date.now() + Game.PRAY_WAIT_MS, at: Date.now() };
    this.saveSoon();
    this.showPrayHold();
  }
  private showPrayHold() {
    const h = this.stats.prayHold; if (!h || this.ui.prayHoldOpen()) return;
    // an old card (the game was left for hours): let it go
    if (Date.now() - h.at > 3 * 3_600_000) { this.stats.prayHold = undefined; return; }
    this.startPrayScene(h.p as Prayer);
    this.ui.prayHold(h.p as Prayer, h.openAt, this.ramadhan.inRamadhan, () => this.prayedNow(), () => this.endPrayScene());
  }
  /**
   * Behind the prayer card: the camera goes inside a masjid, where Baby Mo, the villagers and you pray in rows,
   * the real movements of the prayer. Sometimes the village masjid, sometimes the Grand Masjid (always the
   * Grand Masjid for Friday's Dhuhr, the Jumu'ah). When the card closes, you're back where you were.
   */
  prayScene: { site: MasjidSite; jam: Jamaah; t: number; save: { at: { x: number; y: number; z: number; yaw: number; pitch: number; flying?: boolean }; mo: THREE.Vector3 } } | null = null;
  private startPrayScene(p: Prayer) {
    if (this.prayScene) return;
    const grand = this.sites.find(s => s.id === 'grand');
    const jumuah = p === 'dhuhr' && new Date().getDay() === 5;
    const site = grand && (jumuah || (this.stats.prayedReal || 0) % 2 === 1) ? grand : VILLAGE_SITE;
    const pl = this.player, row = site.row(this.girl);
    this.prayScene = { site, jam: new Jamaah(p), t: 0, save: { at: { x: pl.pos.x, y: pl.pos.y, z: pl.pos.z, yaw: pl.yaw, pitch: pl.pitch, flying: pl.flying }, mo: this.ents.mo.pos.clone() } };
    // (standing in the row: not flying with the Hero Cape, and seen at the floor at once, not gliding down to it)
    pl.pos.copy(row.player); pl.vel.set(0, 0, 0); pl.yaw = 0; pl.flying = false; pl.visY = pl.pos.y;
    this.ents.mo.prayAt = row.mo.clone(); this.ents.mo.pos.copy(row.mo);
    // the villagers take their places in the village masjid (at the Grand Masjid, its own congregation prays)
    if (site.id === 'village') this.ents.npcs.forEach((n, i) => { const spot = this.rowSpot(n.id, i); n.goPray(true, spot); n.pos.copy(spot); n.target = null; });
    document.documentElement.classList.add('prayScene');
  }
  private prayFrame(dt: number) {
    const s = this.prayScene!; s.t += dt;
    if (s.jam.update(dt)) s.jam = new Jamaah(s.jam.prayer); // (the prayer again, while the card waits)
    const r = s.site.row(this.girl).player;
    this.world.update(r.x, r.z, 4); // (the masjid may be far from where you were playing)
    // standing a few steps behind the rows, drifting gently from side to side
    this.congregation?.update(s.site.id === 'grand', true, false);
  }
  /** the camera for the prayer scene (from updateCamera, every frame) */
  private prayCamera() {
    const s = this.prayScene!, r = s.site.row(this.girl).player;
    // looking down at the rows, so they sit in the top half of the screen, above the card (at the Grand Masjid
    // the curtain between the halls is close behind you)
    const grand = s.site.id === 'grand', sway = Math.sin(s.t * 0.22);
    if (this.camera.fov !== 78) { this.camera.fov = 78; this.camera.updateProjectionMatrix(); } // (a wider view of the hall)
    if (grand) {
      // (a tall phone looks down more, so the rows sit above the card; a wide screen looks across the hall)
      const down = this.camera.aspect < 1 ? 3.2 : 1.6;
      this.camera.position.set(r.x + sway * 1.2, r.y + 4.4, r.z + 3.0);
      this.camera.lookAt(r.x + sway * 0.36, r.y - down, r.z - 1.2);
    } else {
      // the village masjid is small: from a back corner, so the whole row and the imam fit on a phone
      if (this.camera.aspect < 1) {
        this.camera.position.set(r.x + 5.2 + sway * 0.4, r.y + 3.6, r.z + 4.4);
        this.camera.lookAt(r.x - 0.3, r.y - 2.4, r.z - 0.4);
      } else {
        // a wide screen: from behind the row, the card on the right, so the row sits left of the middle
        this.camera.position.set(r.x + 1.6 + sway * 0.5, r.y + 2.6, r.z + 4.4);
        this.camera.lookAt(r.x + 2.9, r.y + 0.2, r.z - 2);
      }
    }
  }
  private endPrayScene() {
    const s = this.prayScene; if (!s) return;
    this.prayScene = null; document.documentElement.classList.remove('prayScene');
    const pl = this.player, a = s.save.at;
    pl.pos.set(a.x, a.y, a.z); pl.yaw = a.yaw; pl.pitch = a.pitch; pl.vel.set(0, 0, 0); pl.visY = a.y;
    pl.flying = !!a.flying; // (flying before the prayer: still in the air afterwards, not dropped from the sky)
    this.ents.mo.pos.copy(s.save.mo); this.ents.mo.prayAt = null;
    rowPose.pose = 'qiyam'; rowPose.head = 0;
    if (s.site.id === 'grand') this.congregation?.update(false, false, false);
  }
  /** "I have prayed": play goes on, with the same time left */
  private prayedNow() {
    this.stats.prayHold = undefined;
    this.stats.prayedReal = (this.stats.prayedReal || 0) + 1;
    this.goodWord('prayed', true);
    this.ui.say(tr('Alhamdulillah, semoga Allah menerima sholatmu 🤲 Yuk lanjut main!', 'Alhamdulillah, may Allah accept your prayer 🤲 Let’s play on!'), 'ok', 5000);
    this.save();
  }
  /**
   * No town chosen and a time zone the quick list doesn't know (e.g. America/New_York): take the biggest town in
   * the device's time zone from the world list, so the prayer times are right (a grown-up can change it).
   */
  private guessTownFromZone() {
    const zone = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ''; } })();
    if (!zone) return;
    loadTowns().then(list => {
      if (this.loc.guess !== 'unknown') return; // (a town was chosen meanwhile)
      const t = list.find(c => c.tz === zone); // (the list is biggest first)
      if (t) { this.setLocation(townLoc(t)); this.ui.toast(`📍 ${tr('Waktu sholat untuk', 'Prayer times for')} ${townLoc(t).name}`, 4000); }
    }).catch(() => { /* offline: keep the first guess */ });
  }
  /** the calendar date in the player's town (prayer times are for that day) */
  townDate(d = new Date()) {
    const off = placeOffset(this.loc.lng, this.loc.tz, d), t = new Date(+d + off * 3_600_000);
    return `${t.getUTCFullYear()}-${t.getUTCMonth() + 1}-${t.getUTCDate()}`;
  }
  private gameTimeEvents() {
    const s = this.schedule;

    if (this.gameEvent) {
      const ev = this.gameEvent;
      const p = this.player.pos;
      const here = this.siteAt(p);
      if (!ev.attended && here && (this.picnicToMasjid < 0 || here.id !== 'village')) {
        ev.attended = true;
        SFX.chime();
        this.ui.say(tr(`Warga menunggumu! Wudhu dulu 💧, lalu berdiri di tanda yang bersinar ✨`, `The villagers are waiting! Make wudu 💧, then stand on the glowing mark ✨`), 'alright', 8000);
      }
      if (this.picnicToMasjid >= 0 && Date.now() >= this.picnicToMasjid) {
        this.picnicToMasjid = -1;
        this.ents.npcs.forEach((n, i) => n.goPray(true, this.rowSpot(n.id, i)));
      }
      // Baby Mo joins the row whenever you're in the masjid during prayer time (not during the iftar picnic)
      const prayingNow = this.picnicToMasjid < 0;
      this.ents.mo.prayAt = here && (prayingNow || here.id !== 'village') ? (this.jamaah ? this.jamaahSite : here).row(this.girl).mo : null;
      // still on your way to the masjid: they wait a little longer
      if (Date.now() >= ev.untilMs && !this.jamaah && this.sites.some(s => p.distanceTo(s.spot) < 30)) ev.untilMs = Date.now() + 90_000;
      else if (Date.now() >= ev.untilMs && !this.jamaah) this.endPrayerTime();
    }
    this.lastHour = this.hour;
  }

  /** the glowing place in the row, and starting the prayer when you stand on it */
  private rowTick(dt: number, t: number) {
    const site = this.jamaah ? this.jamaahSite : nearestSite(this.sites, this.player.pos), row = site.row(this.girl).player;
    const ev = this.gameEvent, waiting = !!ev && !ev.prayed && !this.jamaah && (this.picnicToMasjid < 0 || site.id !== 'village');
    if (waiting && !this.rowMark) {
      this.rowMark = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.48, 24), new THREE.MeshBasicMaterial({ color: 0xffd874, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
      this.rowMark.rotation.x = -Math.PI / 2;
      this.scene.add(this.rowMark);
    }
    if (this.rowMark) this.rowMark.position.set(row.x, row.y + 0.03, row.z);
    if (this.rowMark) { this.rowMark.visible = waiting; (this.rowMark.material as THREE.MeshBasicMaterial).opacity = 0.5 + Math.sin(t * 4) * 0.3; }
    // steps to the masjid at prayer time, counted when you arrive
    if (ev && !ev.prayed) {
      const q = this.player.pos, d = q.distanceTo(site.spot);
      if (this.stepPrev && d < 70) { const moved = Math.hypot(q.x - this.stepPrev.x, q.z - this.stepPrev.z); if (moved < 3 && d < this.stepPrevD) this.stepAcc += moved; }
      this.stepPrev = (this.stepPrev ?? new THREE.Vector3()).copy(q); this.stepPrevD = d;
      if (this.stepAcc > 2 && this.siteAt(q)) { const n = Math.max(1, Math.round(this.stepAcc / 0.7)); this.stepAcc = 0; this.amal('steps'); this.ui.toast(tr(`👣 ${n} langkah ke masjid — setiap langkah mengangkat derajat dan menghapus kesalahan`, `👣 ${n} steps to the masjid — each step raises you up and wipes away a mistake`), 4500); }
    } else { this.stepAcc = 0; this.stepPrev = null; }
    if (waiting) {
      const p = this.player;
      const inPlace = Math.hypot(p.pos.x - row.x, p.pos.z - row.z) < 0.7 && Math.abs(p.pos.y - row.y) < 1 && p.speed < 0.3;
      this.rowStill = inPlace ? this.rowStill + dt : 0;
      if (!inPlace) this.wuduAsked = false;
      if (this.rowStill > 0.6 && !this.wuduValid) { if (!this.wuduAsked && !this.ui.isOpen()) { this.wuduAsked = true; this.askWudu(); } }
      else if (this.rowStill > 0.6) { this.jamaahSite = site; this.startJamaah(); }
    }
    if (this.jamaah) this.jamaahTick(dt);
    this.ui.jamaahHud(this.jamaah, this.imamReads());
    // the Grand Masjid fills up at prayer time while you're nearby
    const gs = this.sites.find(s => s.id === 'grand'), pp = this.player.pos;
    if (this.congregation && gs) this.congregation.update(!!ev && Math.hypot(pp.x - gs.spot.x, pp.z - gs.spot.z) < 80, !!this.jamaah && this.jamaahSite === gs, !!ev?.prayed);
    this.beacons?.update(t, this.camera.position, !!ev && !ev.prayed && !this.jamaah && !this.siteAt(pp), !!this.sky.night);
    this.masjidTrail(dt);
    this.guideTick(dt);
  }
  /** the glass arrow ahead of you, pointing to the mission; hidden when close, busy or switched off */
  guide: GuideArrow | null = null;
  private guideTick(dt: number) {
    if (!this.player) return;
    this.guide ??= new GuideArrow(this.scene);
    // the tutorial comes first ("walk to Baby Mo", "chop a tree"…), then the compass mission
    const p = this.player.pos, tt = this.kid?.tutorialTarget();
    let dir: number | null = null, dist = 0;
    if (tt) { dir = Math.atan2(tt.x - p.x, tt.z - p.z); dist = Math.hypot(tt.x - p.x, tt.z - p.z) + 2.5; }
    else if (tt === undefined) { const c = this.compass(); if (c) { dir = c.ta; dist = c.dist; } }
    const busy = !!this.playing || !!this.race?.active || !!this.tennis?.active || !!this.fun?.riding || !!this.jamaah || this.ui.isOpen();
    const on = this.settings.guide === true && dir !== null && dist > 5 && !busy;
    const portrait = innerHeight > innerWidth;
    this.guide.update(dt, p, this.player.yaw, dir, on, portrait);
  }
  private endPrayerTime() {
    for (const n of this.ents.npcs) n.goPray(false, n.home);
    this.gameEvent = null; this.festive.setPicnic(false); this.ents.mo.prayAt = null; this.endPrayTogether();
    this.picnicToMasjid = -1; // (if you prayed somewhere else before the iftar picnic moved to the masjid, the village masjid opens again)
    rowPose.pose = 'qiyam'; rowPose.head = 0;
  }
  /** you're in your place in the row: the prayer starts, everyone together */
  startJamaah() {
    const ev = this.gameEvent;
    if (!ev || ev.prayed || this.jamaah || (this.picnicToMasjid >= 0 && this.jamaahSite.id === 'village')) return;
    this.jamaah = new Jamaah(ev.p);
    this.ents.mo.prayAt = this.jamaahSite.row(this.girl).mo;
    this.masjidGuide = null;
    SFX.chime();
    this.ui.say(tr(`Allahu Akbar. Sholat ${prayerName(ev.p)} ${this.jamaah.total} rakaat dimulai. Diam di tempat dan ikuti gerakannya ya 🤲`, `Allahu Akbar. ${prayerName(ev.p)} prayer, ${this.jamaah.total} rakaat, begins. Stay in your place and follow along 🤲`), 'alright', 5000);
  }
  private jamaahTick(dt: number) {
    const j = this.jamaah!, p = this.player.pos;
    const row = this.jamaahSite.row(this.girl).player;
    if (j.joined && Math.hypot(p.x - row.x, p.z - row.z) > 1.6) {
      j.joined = false;
      this.ui.toast(tr('Kamu meninggalkan barisan. Warga menyelesaikan sholatnya 🙂', 'You left the row. The villagers finish their prayer 🙂'), 4000);
    }
    if (!j.update(dt)) return;
    // salam: the prayer is done
    const joined = j.joined, ev = this.gameEvent;
    this.jamaah = null;
    if (joined) {
      this.wuduValid = false; // a fresh wudu for the next prayer
      this.stats.jamaah++; this.kid.reward('jamaah'); this.amal('jamaah');
      this.addCoins(100, from => this.ui.coinPop(100, from));
      SFX.fanfare(); this.ui.confetti(40);
      this.ents.mo.celebrate = 2;
      this.goodWord('prayed', true);
      this.ui.say(tr('تَقَبَّلَ اللَّهُ مِنَّا وَمِنْكُمْ 🤲 Semoga Allah menerima sholat kita. Kamu dapat 100 koin! 🪙', 'تَقَبَّلَ اللَّهُ مِنَّا وَمِنْكُمْ 🤲 May Allah accept our prayer. You earned 100 coins! 🪙'), 'alright', 7000);
      this.checkQuests(); this.saveSoon();
    }
    if (ev) { ev.prayed = true; ev.untilMs = Date.now() + 40_000; }
    rowPose.pose = 'qiyam'; rowPose.head = 0;
  }
  /** the stroke button: try the next swimming style */
  nextStroke() {
    const cur = this.settings.stroke ?? 'free', next = STROKES[(STROKES.indexOf(cur) + 1) % STROKES.length];
    this.settings.stroke = next; this.saveSoon();
    const sw = (this.stats.strokes ??= []); if (!sw.includes(next)) sw.push(next);
    SFX.splash(); this.ui.showStroke(true, true);
    this.checkQuests();
  }
  /** coins: big numbers to count, spent at the village shop */
  addCoins(n: number, pop?: (from: number) => void) {
    const before = this.stats.coins || 0;
    this.stats.coins = before + n;
    pop?.(before);
    this.ui.updateCoins();
  }
  spendCoins(n: number) {
    if ((this.stats.coins || 0) < n) return false;
    this.stats.coins! -= n; this.ui.updateCoins(); this.saveSoon();
    return true;
  }



  /** walking close to a landmark for the first time: a discovery card with a fun fact */
  private checkDiscoveries() {
    const p = this.player.pos, found = (this.stats.discovered ??= []);
    for (const l of this.gen.landmarks) {
      if (found.includes(l.id) || Math.hypot(l.x - p.x, l.z - p.z) > l.r || Math.abs(l.y - p.y) > 14) continue;
      found.push(l.id);
      setTimeout(() => this.goodWord(l.id === 'volcano' ? 'volcano' : 'landmark'), 1500);
      if (this.exploreTarget === l.id) this.exploreTarget = null;
      this.kid.reward('biome', 3);
      SFX.fanfare(); haptic([15, 40, 15]);
      this.fx.fireworks(p.x, p.y + 2, p.z);
      this.anim.play('celebrate', 1.8); this.ents.mo.celebrate = 2;
      this.ui.discovery(l, found.length, this.gen.landmarks.length);
      if (l.id === 'reef') setTimeout(() => this.ui.toast(tr('🤿 Masker Selam terbuka! Pakai di 👕 Baju untuk berenang cepat.', '🤿 Diving Mask unlocked! Wear it in 👕 Outfits to swim fast.')), 2500);
      this.checkQuests(); this.saveSoon();
    }
    this.places?.checkSpots();
    this.treasure?.update();
  }
  private slowChecks() {
    // a prayer card that was closed some other way comes back until the child has prayed
    if (this.stats.prayHold && this.settings.prayPause !== false && !this.ui.locked) this.showPrayHold();
    // the rain has really started: Baby Mo says the du'a for rain (once a shower)
    if (!this.sky.raining) this.rainDuaSaid = false;
    else if (!this.rainDuaSaid && this.sky.rainAmount > 0.6 && !this.paused && !this.ui.isOpen() && !this.prayScene && !this.playing && !this.race?.active && !this.tennis?.active) { this.rainDuaSaid = true; this.rainDua(); }
    const p = this.player.pos;
    // in the middle of a game, new places wait: they're found (and celebrated) once it's over
    const inGame = !!this.playing || !!this.race?.active || !!this.tennis?.active;
    if (!inGame) this.checkDiscoveries();
    this.deeds?.jumuah(!!this.siteAt(this.player.pos));
    const col = this.gen.column(Math.floor(p.x), Math.floor(p.z));
    const bn = Biome[col.biome];
    if (!inGame && !this.stats.biomes.includes(bn)) {
      this.stats.biomes.push(bn);
      if (this.stats.biomes.length > 1) this.kid.reward('biome');
      const info = BIOME_INFO[col.biome];
      if (this.stats.biomes.length > 1) {
        this.ui.toast(`${info.icon} ${tr('Tempat baru', 'New place')}: ${tr(info.id, info.en)}!`, 3500);
        const say: Partial<Record<Biome, [string, string]>> = {
          [Biome.DESERT]: ['Gurun kurma! Unta bisa berjalan jauh tanpa banyak minum lho 🐪', 'A date desert! Camels can walk far without drinking much 🐪'],
          [Biome.SNOWY]: ['Brrr, dingin! Salju itu putih bersih ya ❄️', 'Brrr, it’s cold! Snow is so clean and white ❄️'],
          [Biome.FOREST]: ['Hutan yang sejuk. Pohon memberi kita udara segar 🌳', 'A cool forest. Trees give us fresh air 🌳'],
          [Biome.MOUNTAIN]: ['Gunungnya tinggi sekali! Ayo daki pelan-pelan ⛰️', 'What a tall mountain! Let’s climb slowly ⛰️'],
          [Biome.OCEAN]: ['Laut yang luas! Ciptaan Allah sungguh indah 🌊', 'Such a wide sea! Allah’s creation is beautiful 🌊'],
          [Biome.BEACH]: ['Pantai! Dengar suara ombak? 🏖️', 'A beach! Can you hear the waves? 🏖️'],
        };
        const l = say[col.biome]; if (l) this.ui.say(tr(l[0], l[1]), 'ok');
      }
    }
    this.stats.maxY = Math.max(this.stats.maxY, Math.floor(p.y));
    this.stats.minY = Math.min(this.stats.minY, Math.floor(p.y));
    // saplings grow
    for (const s of [...this.saplings]) {
      s.t += this.hasHat('hat_straw') ? 2 : 1; // the straw hat helps saplings grow twice as fast
      if (s.t > 100 && this.world.isLoaded(s.x, s.z) && this.world.get(s.x, s.y, s.z) === s.id) { this.growTree(s); this.saplings.splice(this.saplings.indexOf(s), 1); }
    }
    this.checkQuests();
    if (this.dirtySave && this.timers.save > 5) this.timers.save = 5;
  }

  private growTree(s: Sapling) {
    const w = this.world, { x, y, z } = s;
    const put = (a: number, b: number, c: number, id: number) => { const cur = w.get(a, b, c); if (cur === B.AIR || cur === B.TALL_GRASS || (a === x && b === y && c === z)) w.set(a, b, c, id); };
    if (s.id === B.PALM_SAPLING) {
      for (let i = 0; i < 5; i++) put(x, y + i, z, B.PALM_LOG);
      const t = y + 5; put(x, t, z, B.PALM_LEAVES);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { put(x + dx, t, z + dz, B.PALM_LEAVES); put(x + dx * 2, t, z + dz * 2, B.PALM_LEAVES); put(x + dx * 3, t - 1, z + dz * 3, B.PALM_LEAVES); }
    } else if (s.id === B.MANGROVE_SEEDLING) {
      mangroveTree((a, b, c, id, roots) => { const cur = w.get(a, b, c); if (cur === B.AIR || cur === B.TALL_GRASS || (roots && cur === B.WATER) || (a === x && b === y && c === z)) w.set(a, b, c, id); }, x, y, z, 3);
    } else if (s.id === B.PINE_SAPLING) {
      for (let i = 0; i < 6; i++) put(x, y + i, z, B.PINE_LOG);
      for (let l = 0; l < 4; l++) { const r = l % 2 ? 1 : 2; for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) if (Math.abs(dx) + Math.abs(dz) <= r) put(x + dx, y + 2 + l, z + dz, B.PINE_LEAVES); }
      put(x, y + 6, z, B.PINE_LEAVES);
    } else {
      for (let i = 0; i < 4; i++) put(x, y + i, z, B.OAK_LOG);
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 2; dy <= 5; dy++) {
        const r = dy >= 4 ? 1 : 2;
        if (Math.abs(dx) <= r && Math.abs(dz) <= r && !(Math.abs(dx) === r && Math.abs(dz) === r && dy === 5)) put(x + dx, y + dy, z + dz, B.OAK_LEAVES);
      }
    }
    this.fx.sparkle(x + 0.5, y + 2, z + 0.5, 16, 0x9bf29a, 2);
    if (Math.hypot(x - this.player.pos.x, z - this.player.pos.z) < 30) this.ui.say(tr('Lihat! Pohon yang kamu tanam sudah tumbuh! 🌳', 'Look! The tree you planted has grown! 🌳'), 'alright');
  }

  /** Baby Mo answers a tap; the next-prayer line comes after three beats of the bedug, like the masjid's call */
  private moTalkT = 0;
  private rainDuaSaid = false;
  /**
   * The du'a when it rains, as the Baby Mo app teaches it: Allahumma shayyiban nafi'a, "O Allah, make it a
   * beneficial rain", in the app's own recording (doa-d-rain), shown in Arabic with its meaning.
   */
  rainDua() {
    const ar = 'اللَّهُمَّ صَيِّبًا نَافِعًا', say = 'Allahumma shayyiban nafi‘a';
    this.ui.say(tr('Hujan turun! Yuk baca doa turun hujan 🤲', 'It’s raining! Let’s say the du’a for rain 🤲'), 'idea', 6500, 2);
    window.setTimeout(() => {
      this.ui.dzikir(ar, say, tr('Ya Allah, jadikanlah hujan ini hujan yang bermanfaat', 'O Allah, make it a beneficial rain'), 6000);
      if (this.settings.moVoice) Speech.queue(() => Speech.say(ar, say), 2);
    }, 2400);
  }
  private moTalk(line: string) {
    clearTimeout(this.moTalkT);
    if (/^(Sholat berikutnya|Next prayer)/.test(line)) {
      SFX.drum(3); this.ents.mo.celebrate = 1.6;
      this.moTalkT = window.setTimeout(() => this.ui.say(line, 'pose-05', undefined, 2), 1500);
    } else this.ui.say(line, 'pose-05', undefined, 2);
  }
  private moLine(): string {
    const lines: [string, string][] = [];
    const c = this.compass();
    if (c) {
      const m = Math.round(c.dist);
      // say what the golden arrow really points at (it is not always a letter)
      const where: [string, string] = c.masjid ? ['Masjid', 'The masjid'] : c.landmark === '📖' ? ['Buku Iqro berikutnya', 'The next Iqro book']
        : c.landmark ? [`Tempat ${c.landmark} berikutnya`, `The next ${c.landmark} place`] : ['Huruf terdekat', 'The nearest letter'];
      lines.push([`${where[0]} ada ${m} meter lagi. Ikuti panah emas! ✨`, `${where[1]} is ${m} metres away. Follow the golden arrow! ✨`]);
    }
    const q = this.activeQuests()[0];
    if (q) lines.push([`Misi kita: ${q.title[0]}. ${q.desc[0]}`, `Our quest: ${q.title[1]}. ${q.desc[1]}`]);
    const np = this.nextGamePrayer();
    // (said in Baby Mo's voice from pieces: the start, "Dzuhur, pukul", then the hour and the minutes; the time
    //  written the Indonesian way, 11.33, in Indonesian; the bedug beats first, see moTalk)
    lines.push([`Sholat berikutnya di dunia kita: ${PRAYER_NAME[np.p][0]}, pukul ${this.fmtGame(np.h).replace(':', '.')} 🕌`, `Next prayer in our world: ${PRAYER_NAME[np.p][1]}, at ${this.fmtGame(np.h)} 🕌`]);
    lines.push(['Aku senang main bersamamu! 💚', 'I love playing with you! 💚']);
    const l = lines[Math.floor(Math.random() * lines.length)];
    return tr(l[0], l[1]);
  }
  /** tips Baby Mo already gave this time (each once per play) */
  private tipsSaid = new Set<string>();
  private moTip() {
    if (this.ui.isOpen() || this.kid.settling || this.playing || this.race?.active || this.tennis?.active) return;
    const tips: [string, string][] = [
      ['Jangan lupa ucapkan Bismillah sebelum mulai ya 🤲', 'Remember to say Bismillah before you start 🤲'],
      ['Tahukah kamu? Senyum itu sedekah 😊', 'Did you know? A smile is a charity 😊'],
      ['Coba bangun rumah atau masjid kecil, yuk! 🕌', 'Let’s try building a little house or masjid! 🕌'],
      ['Lentera Ramadhan bisa dibuat dari kaca, obor, dan tongkat 🏮', 'Ramadan lanterns are made from glass, a torch and sticks 🏮'],
      ['Hewan-hewan senang kalau kita sayangi 🐑', 'Animals are happy when we are kind to them 🐑'],
      ['Gua itu gelap. Bawa obor supaya terang! 🔦', 'Caves are dark. Bring torches to light the way! 🔦'],
      ['Main game boleh, tapi jangan lupa istirahat & minum ya 💧', 'Playing is fun, but remember to rest and drink water 💧'],
    ];
    if (this.sky.night) tips.push(['Lihat bulan sabit di langit! Bulan baru menandai awal bulan Hijriah 🌙', 'Look at the crescent moon! A new moon marks the start of a Hijri month 🌙']);
    if (this.sky.raining) tips.push(['Hujan turun! Saat hujan adalah waktu yang baik untuk berdoa 🌧️', 'It’s raining! Rain is a good time to make du’a 🌧️']);
    const fresh = tips.filter(t => !this.tipsSaid.has(t[1]));
    if (!fresh.length) return; // (all said: Baby Mo doesn't repeat himself)
    const t = fresh[Math.floor(Math.random() * fresh.length)];
    this.tipsSaid.add(t[1]);
    this.ui.say(tr(t[0], t[1]), 'idea');
  }

  // ---------- camera & avatar ----------
  private baseFov = 0;
  /** a place's own camera is on (the horse course, archery, the stadium…): it looks at you, so you're shown */
  private actCam = false;
  private updateCamera() {
    const p = this.player, eye = p.eye(), dir = p.look();
    // a place you're playing at can point the camera (and zoom); afterwards the zoom goes back
    if (!this.baseFov) this.baseFov = this.camera.fov;
    if (this.prayScene) { this.prayCamera(); return; }
    this.actCam = !!this.playing?.camera?.(this.camera);
    if (this.actCam) return;
    if (this.race?.active && this.race.camera(this.camera)) return; // (the race's own chase camera)
    if (this.camera.fov !== this.baseFov) { this.camera.fov = this.baseFov; this.camera.updateProjectionMatrix(); }
    document.body.classList.toggle('praying-together', this.prayingTogether);
    if (this.prayingTogether && this.prayingPose) {
      // praying together: look at you and Baby Mo from just behind the row, a little above
      // so every movement (stand, bow, prostrate, sit) is easy to see and copy
      const mid = new THREE.Vector3(p.pos.x + 0.75, p.visY, p.pos.z);
      this.camera.position.set(mid.x + 1.0, mid.y + 2.4, mid.z + 3.4);
      this.camera.lookAt(mid.x, mid.y + 1.25, mid.z - 1.0);
      return;
    }
    if (this.settings.cam === 'first') {
      this.camera.position.copy(eye);
    } else {
      // over-the-shoulder camera that slides in when something is behind you
      const right = new THREE.Vector3(Math.cos(p.yaw), 0, -Math.sin(p.yaw));
      const back = dir.clone().multiplyScalar(-1);
      const want = this.fun?.riding?.kind === 'boat' ? 7 : this.race?.active ? 5.6 : 4.6; // further back on a boat, to see the sail
      const at = (s: number) => eye.clone().addScaledVector(back, s).addScaledVector(right, 0.55 * s / want).add(new THREE.Vector3(0, 0.55 * s / want, 0));
      let d = want;
      for (let s = 0.3; s <= want; s += 0.15) {
        const q = at(s);
        if (this.world.solidAt(Math.floor(q.x), Math.floor(q.y), Math.floor(q.z))) { d = Math.max(0.3, s - 0.35); break; }
      }
      this.camera.position.copy(at(d));
    }
    this.camera.lookAt(eye.clone().addScaledVector(dir, 10));
  }
  private updateAvatar(dt: number, t: number) {
    const a = this.avatar; if (!a) return;
    // (a race, the horse course, archery and the stadium have their own camera behind you, so you're in it even in first person)
    a.root.visible = this.settings.cam === 'third' || !!this.race?.active || this.actCam;
    const p = this.player;
    a.root.position.set(p.pos.x, p.visY, p.pos.z);
    a.root.rotation.y = p.yaw + Math.PI;
    const riding = !!this.fun?.riding || !!this.race?.active;
    // the action layer: mine/chop while digging (held), build on place, collect, celebrate
    if (this.mining && this.mineAnim > 0) { this.anim.stop(this.mineKind === 'chop' ? 'mine' : 'chop'); this.anim.play(this.mineKind); }
    else { this.anim.stop('mine'); this.anim.stop('chop'); }
    const inp = this.animIn;
    inp.speed = p.speed; inp.grounded = p.onGround; inp.vy = p.vel.y;
    inp.swimming = p.inWater && !p.onGround; inp.flying = p.flying; inp.riding = riding; inp.climbing = p.climbing;
    inp.stroke = this.settings.stroke ?? 'free'; inp.underwater = p.headInWater && inp.swimming;
    // splashes from the kicks and strokes at the surface
    if (inp.swimming && !p.headInWater && p.speed > 1 && !this.settings.lowGfx && Math.random() < dt * 10) {
      const back = new THREE.Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw));
      this.fx.sparkle(p.pos.x + back.x * 0.6 + (Math.random() - 0.5) * 0.5, p.pos.y + 0.9, p.pos.z + back.z * 0.6 + (Math.random() - 0.5) * 0.5, 2, 0xe8f7ff, 1.1);
    }
    const pose = this.anim.update(dt, t, inp);
    // (in a race you look where you drive, like the other racers: the camera's up/down look doesn't bow your head)
    if (!this.race?.active) pose.headX += -p.pitch * 0.5;
    if (p.flying && p.speed > 2) { pose.armRx = -2.9; pose.armRz = 0.05; pose.bodyX = 0.35; } // flying forward: one fist out in front, like a hero
    applyPose(a, pose);
    if (riding) a.root.position.y -= this.race?.active ? 0.29 : 0.35; // (in a kart: your head at the same height as the other racers')
    const sw = this.anim.loco === 'walk' || this.anim.loco === 'run' ? pose.armRx : 0;
    const cape = a.body.getObjectByName('cape'); if (cape) cape.rotation.x = p.flying ? 0.5 + Math.min(0.8, p.speed * 0.1) + Math.sin(t * 14) * 0.12 : 0.15 + Math.min(0.9, p.speed * 0.12) + Math.sin(t * 6) * 0.05;
    if (a.blink) { const ph = t % 4.6; a.blink(ph < 0.13); }
    // standing still in the masjid at prayer time: pray along with the villagers
    const inMasjid = !!this.siteAt(p.pos);
    if (this.prayCamBefore !== null && (p.speed > 1 || !inMasjid)) this.endPrayTogether();
    if (this.prayScene) { a.root.visible = true; a.root.rotation.y = Math.PI; applyPrayerPose(a, rowPose.pose); a.head.rotation.y = rowPose.head; this.prayingPose = true; }
    else if (this.gameEvent && inMasjid && p.speed < 0.3 && !this.fun?.riding) { a.root.rotation.y = Math.PI; applyPrayerPose(a, this.jamaah?.joined ? rowPose.pose : 'qiyam'); a.head.rotation.y = this.jamaah?.joined ? rowPose.head : 0; this.prayingPose = true; }
    else if (this.prayingPose) { clearPose(a); this.prayingPose = false; }
    this.updateHeld(t, sw);
    // tennis: forehand, backhand, serve (and the ready stance between shots), for you and Baby Mo
    const tp = this.tennis?.pose; if (tp) applyStroke(a, tp.kind, tp.u);
    const mp = this.tennis?.moPose; if (mp) applyStroke(this.ents.mo.rig, mp.kind, mp.u);
    const act = this.playing; if (act) { act.pose?.(a, t); act.moPose?.(this.ents.mo.rig, t); }
  }

  /** item in hand: on the avatar's right hand, and in front of the camera in first person */
  private updateHeld(t: number, sw: number) {
    const id = this.inv.held()?.id ?? -1;
    if (id !== this.heldId) {
      this.heldId = id;
      if (this.heldTP) this.heldTP.removeFromParent();
      if (this.heldFP) this.heldFP.removeFromParent();
      this.heldTP = this.heldFP = null;
      if (id > 0) {
        this.heldTP = heldModel(id); this.avatar?.hand?.add(this.heldTP);
        this.heldTP.rotation.set(-0.6, 0.6, 0);
        this.heldFP = heldModel(id); this.viewModel.add(this.heldFP);
        this.heldFP.scale.multiplyScalar(0.9);
        this.heldFP.rotation.set(0.25, -0.55, 0.05);
      }
    }
    const fp = this.settings.cam === 'first' && !this.race?.active;
    this.viewModel.visible = fp && !this.paused;
    const swing = this.mineAnim > 0 ? Math.sin(t * 22) * 0.35 : 0;
    const bob = Math.sin(t * 9) * 0.02 * Math.min(1, this.player.speed / 4) + sw * 0;
    this.viewModel.position.set(0.5, -0.42 + bob, -0.95);
    this.viewModel.rotation.set(swing, swing * 0.4, 0);
  }

  // ---------- saving ----------
  saveSoon() { this.dirtySave = true; this.timers.save = Math.min(this.timers.save, 2); }
  async save() {
    if (!this.running) return;
    this.dirtySave = false;
    const p = this.player;
    const meta: SaveMeta = {
      v: SAVE_VERSION, seed: this.seed, hour: this.hour, day: this.day, lang: getLang(),
      player: this.prayScene ? { ...this.prayScene.save.at, flying: p.flying } : { x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw: p.yaw, pitch: p.pitch, flying: p.flying },
      inv: this.inv.toJSON(), stats: this.stats as unknown as Record<string, unknown>, questsDone: [...this.questsDone], claimed: [...this.claimed],
      saplings: this.saplings, settings: this.settings as unknown as Record<string, unknown>,
      savedAt: Date.now(), saves: ++this.saveCount,
      deco: this.deco.toJSON(), facing: Save.serializeEdits(this.world.facing),
    };
    const edits: Edits = Save.serializeEdits(this.world.edits);
    // meta and edits in one transaction, so they can never get out of step
    const ok = await Save.putMany([['meta', meta], ['edits', edits]]);
    if (!ok) {
      this.dirtySave = true; console.warn('[save] write failed, will retry');
      // tell a grown-up once if saving keeps failing (e.g. the device is out of space)
      if (++this.saveFails === 3) this.ui.toast(tr('⚠️ Permainan belum bisa disimpan. Cek ruang penyimpanan perangkat.', '⚠️ The game can’t save right now. Check the device has free space.'), 6000);
    } else this.saveFails = 0;
  }
}

startEmoji3D(); // emoji as modern 3D pictures
try {
  const game = new Game();
  (window as any).__game = game;
  (window as any).__speech = Speech; // (the automatic tests check Baby Mo's recorded voice)
  game.boot().catch(e => showFatal('start', e));
} catch (e) { showFatal('start', e); }
