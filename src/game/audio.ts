// Sound: light synthesized effects (no audio files), a calm generative
// background melody, and letter speech (recorded files if present, else TTS).
import { buzz } from '../native';

let ctx: AudioContext | null = null;
/** the ayah playing now (playAyah), so it can stop when the app goes away */
let ayahPlayer: HTMLAudioElement | null = null;
export const audioState = { sfx: true, music: true };

export function actx(): AudioContext | null {
  if (!ctx) { try { ctx = new (window.AudioContext || (window as any).webkitAudioContext)(); } catch { return null; } }
  wakeAudio();
  return ctx;
}
/**
 * Start the sound again if it stopped. On iPad and iPhone the music and effects stop after the app was away
 * (home screen, a notification, an alarm, a call), and can also stop when Baby Mo's voice (a clip or the
 * device's voice) plays: the state is then 'interrupted', not 'suspended', and the old check never restarted
 * it, so only the voice was still heard. Now each note of the music, each clip's end and each touch check it.
 */
function wakeAudio() {
  if (typeof document !== 'undefined' && document.hidden) return; // (never while the iPad is locked or the app is away)
  if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => { });
}
/** the sound's state now ('running', 'suspended'…, or 'none' before the first sound), for the tests */
export const soundState = () => ctx?.state ?? 'none';
/**
 * The app went away (iPad locked, home screen, another app): all sound stops, like other games do. The music and
 * effects pause, and Baby Mo's voice, a recited ayah or the device's voice stop. They come back with the game.
 */
function sleepAudio() {
  if (ctx && ctx.state === 'running') ctx.suspend().catch(() => { });
  try { stopClip(); } catch { /* ignore */ }
  try { ayahPlayer?.pause(); } catch { /* ignore */ }
  try { speechSynthesis.cancel(); } catch { /* ignore */ }
}
if (typeof window !== 'undefined') {
  // ask for "playback" sound (Safari 17+), so the game is heard even with Silent Mode on, like the voice clips
  try { const s = (navigator as any).audioSession; if (s) s.type = 'playback'; } catch { /* ignore */ }
  // try again when the app comes back, and on the next touch (iOS may only allow it after a tap)
  document.addEventListener('visibilitychange', () => { if (document.hidden) sleepAudio(); else wakeAudio(); });
  addEventListener('pagehide', sleepAudio);
  addEventListener('pageshow', wakeAudio);
  addEventListener('focus', wakeAudio);
  for (const ev of ['touchend', 'pointerdown', 'keydown']) addEventListener(ev, wakeAudio, { capture: true, passive: true });
}

function tone(freq: number, dur: number, type: OscillatorType = 'sine', peak = 0.16, delay = 0, dest?: AudioNode) {
  const c = actx(); if (!c) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(peak, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(dest ?? c.destination);
  o.start(t0); o.stop(t0 + dur + 0.05);
}
function noise(dur: number, peak: number, freq = 900, delay = 0, type: BiquadFilterType = 'lowpass', q = 0.7, dest?: AudioNode) {
  const c = actx(); if (!c) return;
  const n = Math.max(1, Math.round(c.sampleRate * dur));
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = c.createBufferSource(); s.buffer = buf;
  const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain(); g.gain.value = peak;
  s.connect(f); f.connect(g); g.connect(dest ?? c.destination);
  s.start(c.currentTime + delay);
}

const on = () => audioState.sfx;
// a little random pitch so repeated hits don't sound like a machine gun
const vary = (f: number, amt = 0.08) => f * (1 + (Math.random() * 2 - 1) * amt);

/** Per-material sounds: hit (each strike while mining), break, place and footsteps. */
type MatSound = { hit(): void; brk(): void; place(): void; step(): void };
const MAT_SOUND: Record<string, MatSound> = {
  wood: {
    hit() { tone(vary(190), 0.09, 'triangle', 0.13); noise(0.05, 0.08, vary(900), 0, 'bandpass', 2); },
    brk() { tone(vary(150), 0.16, 'triangle', 0.12); tone(vary(110), 0.2, 'triangle', 0.08, 0.05); noise(0.18, 0.14, 700, 0, 'bandpass', 1.2); },
    place() { tone(vary(240), 0.07, 'triangle', 0.12); noise(0.04, 0.06, 1200, 0, 'bandpass', 2); },
    step() { tone(vary(160), 0.05, 'triangle', 0.035); },
  },
  stone: {
    hit() { noise(0.05, 0.13, vary(2600), 0, 'bandpass', 3); tone(vary(520), 0.04, 'square', 0.03); },
    brk() { noise(0.2, 0.2, 1500, 0, 'bandpass', 0.9); noise(0.12, 0.1, 3200, 0.04, 'bandpass', 2); },
    place() { noise(0.06, 0.12, 1800, 0, 'bandpass', 2); tone(vary(330), 0.05, 'square', 0.04); },
    step() { noise(0.04, 0.05, vary(2200), 0, 'bandpass', 2.5); },
  },
  dirt: {
    hit() { noise(0.06, 0.12, vary(500)); },
    brk() { noise(0.2, 0.2, 600); noise(0.1, 0.08, 300, 0.05); },
    place() { noise(0.08, 0.13, 550); },
    step() { noise(0.045, 0.045, vary(450)); },
  },
  sand: {
    hit() { noise(0.07, 0.1, vary(1800), 0, 'highpass', 0.5); },
    brk() { noise(0.25, 0.14, 2200, 0, 'highpass', 0.4); },
    place() { noise(0.1, 0.1, 2000, 0, 'highpass', 0.4); },
    step() { noise(0.06, 0.04, vary(2500), 0, 'highpass', 0.4); },
  },
  snow: {
    hit() { noise(0.07, 0.1, vary(1200), 0, 'bandpass', 0.8); },
    brk() { noise(0.22, 0.13, 1400, 0, 'bandpass', 0.6); },
    place() { noise(0.09, 0.1, 1300, 0, 'bandpass', 0.7); },
    step() { noise(0.07, 0.05, vary(1500), 0, 'bandpass', 0.7); },
  },
  glass: {
    hit() { tone(vary(1900, 0.04), 0.06, 'sine', 0.06); },
    brk() { [2093, 2637, 3136, 2349].forEach((f, i) => tone(vary(f, 0.03), 0.18, 'sine', 0.06, i * 0.03)); noise(0.12, 0.08, 5000, 0, 'highpass', 0.7); },
    place() { tone(vary(1568, 0.03), 0.09, 'sine', 0.07); tone(vary(2093, 0.03), 0.07, 'sine', 0.05, 0.03); },
    step() { tone(vary(1200), 0.03, 'sine', 0.02); },
  },
  leaves: {
    hit() { noise(0.08, 0.08, vary(3500), 0, 'highpass', 0.5); },
    brk() { noise(0.28, 0.12, 3000, 0, 'highpass', 0.4); },
    place() { noise(0.1, 0.08, 3200, 0, 'highpass', 0.4); },
    step() { noise(0.06, 0.03, vary(3500), 0, 'highpass', 0.4); },
  },
  wool: {
    hit() { noise(0.05, 0.1, vary(350)); },
    brk() { noise(0.16, 0.14, 400); },
    place() { noise(0.07, 0.12, 380); },
    step() { noise(0.05, 0.035, vary(320)); },
  },
  metal: {
    hit() { tone(vary(880, 0.03), 0.12, 'triangle', 0.08); tone(vary(1320, 0.03), 0.1, 'sine', 0.04); },
    brk() { [880, 1175, 1568].forEach((f, i) => tone(f, 0.25, 'triangle', 0.08, i * 0.05)); },
    place() { tone(vary(1047, 0.02), 0.12, 'triangle', 0.08); },
    step() { tone(vary(700), 0.04, 'triangle', 0.025); },
  },
  magic: {
    hit() { tone(vary(1047, 0.05), 0.08, 'sine', 0.06); },
    brk() { [784, 988, 1175].forEach((f, i) => tone(f, 0.18, 'sine', 0.08, i * 0.06)); },
    place() { tone(1175, 0.12, 'sine', 0.07); },
    step() { },
  },
};
MAT_SOUND.ore = { ...MAT_SOUND.stone, brk() { MAT_SOUND.stone.brk(); tone(vary(1319, 0.03), 0.16, 'sine', 0.06, 0.05); } };
MAT_SOUND.grass = MAT_SOUND.dirt; MAT_SOUND.clay = MAT_SOUND.dirt; MAT_SOUND.gravel = MAT_SOUND.sand;
MAT_SOUND.ice = MAT_SOUND.glass; MAT_SOUND.plant = MAT_SOUND.leaves;
MAT_SOUND.water = { hit() { }, brk() { noise(0.25, 0.12, 1800); }, place() { noise(0.2, 0.1, 1600); }, step() { noise(0.08, 0.04, 1600); } };
const snd = (m: string) => MAT_SOUND[m] ?? MAT_SOUND.stone;
/** limit how often one sound can start (many drops at once shouldn't stack up) */
const lastAt = new Map<string, number>();
function throttle(key: string, ms: number) {
  const now = performance.now(), l = lastAt.get(key) ?? 0;
  if (now - l < ms) return false;
  lastAt.set(key, now); return true;
}
export const SFX = {
  warm() { actx(); },
  hit(soft = false) { if (on()) noise(0.06, soft ? 0.08 : 0.12, soft ? 1400 : 700); },
  breakBlock() { buzz('thud'); if (on()) { noise(0.14, 0.2, 800); tone(180, 0.08, 'triangle', 0.06); } },
  place() { buzz('tap'); if (on()) { tone(300, 0.07, 'square', 0.07); tone(450, 0.06, 'square', 0.05, 0.03); } },
  pickup() { if (on() && throttle('pickup', 70)) { tone(880, 0.06, 'sine', 0.08); tone(1320, 0.08, 'sine', 0.06, 0.04); } },
  /** the "pop into the bag" note rises a little with each item in a burst */
  pop(i = 0) { if (on() && throttle('pop', 45)) tone(988 * Math.pow(2, Math.min(i, 7) / 12), 0.07, 'sine', 0.07); },
  /** a short, friendly voice for each animal (synthesized glides, nothing scary) */
  critter(kind: string) {
    if (!on() || !throttle('critter', 250)) return;
    const c = actx(); if (!c) return;
    const glide = (f0: number, f1: number, dur: number, type: OscillatorType, peak: number, delay = 0, wob = 0) => {
      const t0 = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      if (wob) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = wob; lg.gain.value = f0 * 0.06; l.connect(lg); lg.connect(o.frequency); l.start(t0); l.stop(t0 + dur + 0.05); }
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(peak, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.05);
    };
    const v = vary(1, 0.06);
    if (kind === 'chicken') { glide(900 * v, 1300 * v, 0.07, 'triangle', 0.05); glide(950 * v, 1400 * v, 0.07, 'triangle', 0.05, 0.1); }
    else if (kind === 'sheep' || kind === 'goat') glide((kind === 'goat' ? 420 : 340) * v, 300 * v, 0.45, 'sawtooth', 0.025, 0, 11);
    else if (kind === 'cow') glide(150 * v, 110 * v, 0.6, 'sawtooth', 0.03, 0, 4);
    else if (kind === 'cat') glide(620 * v, 900 * v, 0.28, 'triangle', 0.04, 0, 6);
    else if (kind === 'camel') glide(200 * v, 160 * v, 0.4, 'sawtooth', 0.025, 0, 7);
  },
  /** three soft gulps, then a happy "ahh" */
  gulp() {
    if (!on()) return;
    const c = actx(); if (!c) return;
    for (let i = 0; i < 3; i++) {
      const t0 = c.currentTime + i * 0.42, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(vary(260, 0.05), t0); o.frequency.exponentialRampToValueAtTime(110, t0 + 0.16);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.22, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
      o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + 0.25);
      noise(0.08, 0.05, 700, i * 0.42 + 0.05, 'bandpass', 3);
    }
    [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'sine', 0.09, 1.35 + i * 0.07));
  },
  pour() { if (on()) { noise(0.7, 0.07, 1800, 0, 'bandpass', 1.5); [880, 988, 1175].forEach((f, i) => tone(f, 0.1, 'sine', 0.03, 0.15 + i * 0.18)); } },
  hitMat(m: string) { if (on() && throttle('hit', 60)) snd(m).hit(); },
  breakMat(m: string) { if (on()) snd(m).brk(); },
  placeMat(m: string) { if (on() && throttle('place', 50)) snd(m).place(); },
  stepMat(m: string) { if (on() && throttle('step', 120)) snd(m).step(); },
  jump() { if (on()) tone(420, 0.1, 'triangle', 0.06); },
  step() { if (on()) noise(0.04, 0.035, 500); },
  splash() { if (on()) noise(0.25, 0.12, 1800); },
  /** a little bubble going up (blub) */
  bubble() {
    if (!on() || !throttle('bubble', 90)) return;
    const c = actx(); if (!c) return;
    const t0 = c.currentTime, o = c.createOscillator(), g = c.createGain(), f0 = vary(420, 0.2);
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f0 * 2.6, t0 + 0.07);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.05, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
    o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + 0.12);
  },
  /** a big breath when your head comes out of the water ("haah!") */
  breath() { if (on() && throttle('breath', 600)) { noise(0.12, 0.09, 1400, 0, 'bandpass', 0.9); noise(0.42, 0.11, 900, 0.1, 'bandpass', 0.8); } },
  /** a dolphin's clicks and a happy whistle */
  dolphin() {
    if (!on() || !throttle('dolphin', 1500)) return;
    for (let i = 0; i < 5; i++) tone(vary(2600, 0.1), 0.025, 'square', 0.018, i * 0.05);
    const c = actx(); if (!c) return;
    const t0 = c.currentTime + 0.3, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(1700, t0); o.frequency.exponentialRampToValueAtTime(3200, t0 + 0.18); o.frequency.exponentialRampToValueAtTime(2100, t0 + 0.36);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.035, t0 + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
    o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + 0.45);
  },
  /** a little bird singing: a few quick chirps, each bird a little different */
  bird() {
    if (!on() || !throttle('bird', 900)) return;
    const c = actx(); if (!c) return;
    const base = vary(2600, 0.25), n = 2 + (Math.random() * 4 | 0), up = Math.random() < 0.5;
    for (let i = 0; i < n; i++) {
      const t0 = c.currentTime + i * vary(0.13, 0.2), o = c.createOscillator(), g = c.createGain(), f = base * (1 + (i % 2) * 0.12);
      o.type = 'sine'; o.frequency.setValueAtTime(up ? f * 0.8 : f * 1.2, t0); o.frequency.exponentialRampToValueAtTime(up ? f * 1.25 : f * 0.75, t0 + 0.08);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.022, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.1);
      o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + 0.12);
    }
  },
  /** a seagull's call over the beach */
  gull() {
    if (!on() || !throttle('gull', 4000)) return;
    const c = actx(); if (!c) return;
    for (let i = 0; i < 2 + (Math.random() * 2 | 0); i++) {
      const t0 = c.currentTime + i * 0.32, o = c.createOscillator(), g = c.createGain(), f = vary(1250, 0.1);
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t0); o.frequency.linearRampToValueAtTime(f * 1.35, t0 + 0.06); o.frequency.exponentialRampToValueAtTime(f * 0.7, t0 + 0.24);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.012, t0 + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.26);
      o.connect(lp); lp.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + 0.3);
    }
  },
  /** a soft swell: a wave washing on the beach (v = how close), or a gust of wind (high = true) */
  swell(v: number, high = false) {
    if (!on() || v < 0.05) return;
    const c = actx(); if (!c) return;
    const dur = high ? 2.6 : 3.2, n = Math.round(c.sampleRate * dur);
    const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(); s.buffer = buf;
    const f = c.createBiquadFilter(); f.type = high ? 'bandpass' : 'lowpass'; f.Q.value = high ? 0.9 : 0.6;
    const t0 = c.currentTime;
    f.frequency.setValueAtTime(high ? 500 : 400, t0); f.frequency.linearRampToValueAtTime(high ? 900 : 1100, t0 + dur * 0.4); f.frequency.linearRampToValueAtTime(high ? 450 : 500, t0 + dur);
    const g = c.createGain(), peak = (high ? 0.03 : 0.05) * Math.min(1, v);
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(peak, t0 + dur * 0.35); g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t0); s.stop(t0 + dur);
  },
  /** the octopus squirts its ink (pfft) */
  ink() { if (on()) noise(0.3, 0.1, 500, 0, 'lowpass', 1.2); },
  /** the soft rush of a waterfall (v = how close, 0..1) */
  rush(v: number) { if (on() && v > 0.05) noise(1.6, 0.035 * v, 1300, 0, 'bandpass', 0.6); },
  /** night sounds: a cricket's chirp, an owl's hoo-hoo */
  cricket() { if (on()) for (let i = 0; i < 3; i++) tone(4200 + Math.random() * 300, 0.03, 'sine', 0.012, i * 0.07); },
  owl() { if (on()) { tone(392, 0.28, 'sine', 0.035, 0); tone(330, 0.45, 'sine', 0.035, 0.38); } },
  twinkle() { if (on()) [1568, 2093, 2637].forEach((f, i) => tone(f, 0.18, 'sine', 0.05, i * 0.07)); },
  /** a firework: whoosh up, then a soft pop */
  boom() { if (on()) { noise(0.5, 0.04, 2400, 0, 'highpass'); noise(0.5, 0.11, 500, 0.45); tone(90, 0.3, 'sine', 0.08, 0.45); } },
  craft() { buzz('success'); if (on()) { tone(523, 0.1, 'triangle', 0.12); tone(659, 0.1, 'triangle', 0.12, 0.08); tone(784, 0.16, 'triangle', 0.12, 0.16); } },
  pet() { if (on()) { tone(660, 0.1, 'sine', 0.14); tone(990, 0.14, 'sine', 0.1, 0.07); } },
  letter() { buzz('success'); if (on()) { tone(784, 0.12, 'sine', 0.14); tone(988, 0.12, 'sine', 0.12, 0.09); tone(1175, 0.2, 'sine', 0.12, 0.18); } },
  quest() { buzz('success'); if (on()) { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.13, i * 0.11)); } },
  error() { buzz('oops'); if (on()) tone(220, 0.12, 'sine', 0.08); },
  click() { if (on()) tone(700, 0.04, 'sine', 0.06); },
  /** soft bell chime for prayer time (not an adhan recording) */
  chime() {
    if (!on()) return;
    [[587, 0], [784, 0.35], [880, 0.7], [784, 1.2]].forEach(([f, d]) => { tone(f, 1.6, 'sine', 0.1, d); tone(f * 2, 1.0, 'sine', 0.025, d); });
  },
  /** the bedug: a deep, warm drum beat */
  drum(times = 1) {
    if (!on()) return;
    const c = actx(); if (!c) return;
    for (let i = 0; i < times; i++) bedugStrike(c, c.currentTime + 0.02 + i * 0.55, i === times - 1 ? 1 : 0.85);
  },
  fanfare() { buzz('success'); if (on()) { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.15, i * 0.14)); } },
};

export function haptic(p: number | number[]) { try { navigator.vibrate?.(p); } catch { /* ignore */ } }

// ---- calm generative music (pentatonic, different mood at night) --------------
export const Music = (() => {
  let master: GainNode | null = null, timer = 0, night = false, running = false, quiet = false;
  const DAY = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33];
  const NIGHT = [220.0, 261.63, 293.66, 329.63, 392.0, 440.0];
  function ensure() {
    const c = actx(); if (!c) return false;
    if (!master) { master = c.createGain(); master.gain.value = 0; master.connect(c.destination); }
    return true;
  }
  function note() {
    if (!running || !master || !ctx) return;
    wakeAudio(); // (each note checks the sound is still on: iOS can stop it while Baby Mo talks, see wakeAudio)
    const scale = night ? NIGHT : DAY;
    const f = scale[Math.floor(Math.random() * scale.length)];
    tone(f, 2.4, 'sine', 0.07, 0, master);
    if (Math.random() < 0.35) tone(f / 2, 3.2, 'triangle', 0.04, 0.05, master);
    if (Math.random() < 0.25) tone(scale[Math.floor(Math.random() * scale.length)] * 2, 1.4, 'sine', 0.025, 0.4, master);
    timer = window.setTimeout(note, (night ? 1500 : 1100) + Math.random() * 1800);
  }
  return {
    setEnabled(v: boolean) {
      if (v) {
        if (!ensure()) return;
        master!.gain.setTargetAtTime(0.5, ctx!.currentTime, 1.5);
        if (!running) { running = true; note(); }
      } else if (master && ctx) {
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.6);
        running = false; clearTimeout(timer);
      }
    },
    setNight(v: boolean) { night = v; },
    /** silent while the race music plays (back when the race ends) */
    quiet(on: boolean) {
      quiet = on;
      if (!master || !ctx || !running) return;
      master.gain.setTargetAtTime(on ? 0 : 0.5, ctx.currentTime, on ? 0.3 : 1.2);
    },
    /** softer while Baby Mo speaks, so his voice is clear (back up when he's done) */
    hush(on: boolean) {
      if (!master || !ctx || !running || quiet) return;
      master.gain.setTargetAtTime(on ? 0.15 : 0.5, ctx.currentTime, on ? 0.15 : 0.8);
    },
    /** quieter for a while (the adhan) */
    duck(secs: number) {
      if (!master || !ctx || !running) return;
      master.gain.setTargetAtTime(0.04, ctx.currentTime, 0.3);
      setTimeout(() => { if (running && master && ctx && !quiet) master.gain.setTargetAtTime(0.5, ctx.currentTime, 1.5); }, secs * 1000);
    },
  };
})();

// ---- the bedug at prayer time ---------------------------------------------------
// Instead of a sung adhan: the bedug, the big drum of Indonesian masjids, beaten in
// the traditional "tabuh bedug" before the call to prayer. A few slow, heavy beats,
// a roll that speeds up, then strong beats to finish. Each strike is made in code
// like a real bedug: a deep buffalo-hide membrane (a booming low note that drops
// in pitch, with the overtones of a round drum head), the slap of the wooden
// stick, the hollow wooden shell, and the echo of the masjid's veranda.
let hall: { c: AudioContext; inp: GainNode } | null = null;
/** the masjid echo, built once */
function bedugHall(c: AudioContext): AudioNode {
  if (hall?.c === c) return hall.inp;
  const inp = c.createGain(), dry = c.createGain(), wet = c.createGain(), conv = c.createConvolver(), lp = c.createBiquadFilter();
  // a 2.2 s reverb tail from fading noise
  const len = Math.floor(c.sampleRate * 2.2), ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  conv.buffer = ir; lp.type = 'lowpass'; lp.frequency.value = 1400;
  dry.gain.value = 0.72; wet.gain.value = 0.28;
  // a soft saturation adds the harmonics that let the low boom be heard on a phone's small speaker
  const sat = c.createWaveShaper(), curve = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 2.6) / Math.tanh(2.6); }
  sat.curve = curve;
  inp.connect(sat); sat.connect(dry); dry.connect(c.destination);
  sat.connect(conv); conv.connect(lp); lp.connect(wet); wet.connect(c.destination);
  hall = { c, inp };
  return inp;
}
let noiseBuf: AudioBuffer | null = null;
function noiseOf(c: AudioContext) {
  if (noiseBuf && noiseBuf.sampleRate === c.sampleRate) return noiseBuf;
  const n = Math.floor(c.sampleRate * 0.5); noiseBuf = c.createBuffer(1, n, c.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}
/** one strike of the bedug at time t0, strength 0…1 */
export function bedugStrike(c: AudioContext, t0: number, v = 1) {
  const out = bedugHall(c);
  const f = 58 + (Math.random() - 0.5) * 3;   // the big drum's low note
  // the membrane: a fundamental that thumps in high and settles, plus the round head's overtones (1, 1.59, 2.14, 2.65, 3.16)
  for (const [ratio, gain, decay] of [[1, 0.5, 1.7], [1.59, 0.42, 0.85], [2.14, 0.3, 0.5], [2.65, 0.2, 0.32], [3.16, 0.12, 0.22]] as [number, number, number][]) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f * ratio * 1.55, t0);
    o.frequency.exponentialRampToValueAtTime(f * ratio, t0 + 0.06);
    o.frequency.exponentialRampToValueAtTime(f * ratio * 0.94, t0 + decay);
    const pk = gain * v;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(pk, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay * (0.75 + v * 0.35));
    o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + decay * 1.2 + 0.05);
  }
  // the slap of the wooden stick on the hide
  const slap = c.createBufferSource(); slap.buffer = noiseOf(c);
  const sl = c.createBiquadFilter(); sl.type = 'lowpass'; sl.frequency.value = 1500 + v * 700;
  const sg = c.createGain(); sg.gain.setValueAtTime(0.42 * v, t0); sg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05);
  slap.connect(sl); sl.connect(sg); sg.connect(out); slap.start(t0, Math.random() * 0.3); slap.stop(t0 + 0.07);
  // the hollow wooden shell ringing
  const shell = c.createBufferSource(); shell.buffer = noiseOf(c);
  for (const [fq, q, gn, dc] of [[150, 5, 1.3, 0.4], [310, 6, 0.55, 0.18]] as [number, number, number, number][]) {
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = fq; bp.Q.value = q;
    const hg = c.createGain(); hg.gain.setValueAtTime(gn * v, t0); hg.gain.exponentialRampToValueAtTime(0.0001, t0 + dc);
    shell.connect(bp); bp.connect(hg); hg.connect(out);
  }
  shell.start(t0, Math.random() * 0.1); shell.stop(t0 + 0.45);
}
/** the beat times of the tabuh bedug (seconds) with their strength */
export function bedugPattern(): [number, number][] {
  const out: [number, number][] = [];
  let t = 0;
  // three slow, heavy beats
  for (let i = 0; i < 3; i++) { out.push([t, 1]); t += 1.15; }
  // a roll that speeds up: from 0.7 s apart down to 0.13 s, getting softer
  let gap = 0.7;
  for (let i = 0; i < 22; i++) { out.push([t, Math.max(0.55, 0.95 - i * 0.018)]); t += gap; gap = Math.max(0.13, gap * 0.86); }
  t += 0.55;
  // and strong beats to finish: dug… dug… dug
  for (let i = 0; i < 3; i++) { out.push([t, 1]); t += i < 2 ? 0.8 : 0; }
  return out;
}
/** the bedug at prayer time; returns how long it lasts (0 if sound is off) */
export function adhan(): number {
  const c = actx(); if (!c || !audioState.sfx) return 0;
  const t0 = c.currentTime + 0.12, beats = bedugPattern();
  for (const [t, v] of beats) bedugStrike(c, t0 + t, v);
  const secs = beats[beats.length - 1][0] + 2.2;
  Music.duck(secs + 1);
  return secs;
}

// ---- the go-kart race: a soft engine hum that follows your speed, and bouncy race music --------
// (synthesized like everything else; the calm music rests while it plays, and the final lap is faster)
export const RaceAudio = (() => {
  let eng: { o1: OscillatorNode; o2: OscillatorNode; f: BiquadFilterNode; g: GainNode } | null = null;
  let bus: GainNode | null = null, timer = 0, beat = 0, fast = false, playing = false, idle = 0;
  const BASS = [130.81, 130.81, 196.0, 130.81, 174.61, 174.61, 196.0, 220.0]; // C C G C F F G A (one per bar)
  const TUNE = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 783.99];
  function tick() {
    if (!playing || !bus || !ctx) return;
    const b = beat++, bar = Math.floor(b / 8) % 8, s = b % 8;
    if (s === 0 || s === 4) tone(62, 0.16, 'sine', 0.22, 0, bus); // kick
    if (s === 2 || s === 6) noise(0.09, 0.08, 1800, 0, 'bandpass', 0.9, bus); // clap
    noise(0.03, s % 2 ? 0.035 : 0.02, 7000, 0, 'highpass', 0.7, bus); // hi-hat
    if (s % 2 === 0) tone(BASS[bar] / 2, 0.2, 'triangle', 0.09, 0, bus);
    if (s === 0 || s === 3 || s === 6 || (fast && s === 7)) tone(TUNE[(bar + s) % 8], 0.16, 'square', 0.022, 0, bus);
    timer = window.setTimeout(tick, (60 / (fast ? 156 : 132) / 2) * 1000);
  }
  return {
    start() {
      const c = actx(); if (!c) return;
      this.stop();
      if (audioState.sfx) {
        const o1 = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
        o1.type = 'sawtooth'; o2.type = 'square'; o1.frequency.value = 60; o2.frequency.value = 30.5;
        f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0;
        o1.connect(f); o2.connect(f); f.connect(g); g.connect(c.destination); o1.start(); o2.start();
        eng = { o1, o2, f, g };
      }
      if (audioState.music) {
        bus = c.createGain(); bus.gain.value = 0.55; bus.connect(c.destination);
        playing = true; beat = 0; fast = false; Music.quiet(true); tick();
      }
    },
    /** every frame: speed 0–1, whether a boost is on, and whether you're in the tunnel */
    engine(v: number, boost: boolean, tunnel = false) {
      if (!eng || !ctx) return;
      const t = ctx.currentTime, f = 55 + v * 85 + (boost ? 28 : 0);
      eng.o1.frequency.setTargetAtTime(f, t, 0.08); eng.o2.frequency.setTargetAtTime(f / 2 + 0.5, t, 0.08);
      eng.f.frequency.setTargetAtTime(380 + v * 520 + (boost ? 300 : 0) + (tunnel ? 500 : 0), t, 0.1);
      eng.f.Q.setTargetAtTime(tunnel ? 6 : 0.7, t, 0.1); // (a hollow ring in the tunnel)
      eng.g.gain.setTargetAtTime((0.018 + v * 0.02) * (tunnel ? 1.8 : 1), t, 0.1);
      // (no update for a moment, e.g. a card paused the race: the hum fades away)
      clearTimeout(idle); idle = window.setTimeout(() => { if (eng && ctx) eng.g.gain.setTargetAtTime(0, ctx.currentTime, 0.15); }, 300);
    },
    /** the final lap: faster music */
    hurry(on: boolean) { fast = on; },
    stop() {
      playing = false; clearTimeout(timer); clearTimeout(idle);
      if (eng && ctx) { const e = eng, t = ctx.currentTime; e.g.gain.setTargetAtTime(0, t, 0.1); setTimeout(() => { try { e.o1.stop(); e.o2.stop(); e.g.disconnect(); } catch { /* gone */ } }, 500); }
      eng = null;
      if (bus && ctx) { const b = bus; b.gain.setTargetAtTime(0, ctx.currentTime, 0.2); setTimeout(() => b.disconnect(), 800); }
      bus = null; Music.quiet(false);
    },
    /** a crowd cheering (a swell of noise, like many voices) */
    cheer() {
      if (!audioState.sfx) return;
      for (let i = 0; i < 3; i++) noise(1.4 - i * 0.3, 0.07, 900 + i * 600, i * 0.12, 'bandpass', 0.6);
    },
  };
})();

// ---- speech ------------------------------------------------------------------
// ---------- Baby Mo's recorded voice ----------
// The clips made for the Baby Mo app (one voice in Arabic, English and Indonesian: letters, harakat,
// syllables, words, du'a, and the lines the game shares with the app), found by their text the same
// way as the app does (voicekey.ts). A line with no clip is read by the device, as before.
// tools/voice/import.mjs brings them in: public/voice/*.mp3 and voice-manifest.json.
import CLIPS from './voice-manifest.json';
import GAME_CLIPS from './voice-manifest.game.json'; // (clips made for the game itself: tools/voice/cloudshell.sh)
import REC_CLIPS from './voice-manifest.rec.json'; // (real-voice recordings from the recording page, rekam/: they win)
import FIX_CLIPS from './voice-manifest.fix.json'; // (the app's letter clips with their silence cut; "" = a broken near-silent clip)
import { voiceKey, trKey, spellings, mergeClips, sentences, spoken, normText } from './voicekey';
import { LETTERS } from '../world/blocks';
const CLIP = mergeClips(GAME_CLIPS as Record<string, string>, CLIPS as Record<string, string>, FIX_CLIPS as Record<string, string>, REC_CLIPS as Record<string, string>);
/** the clip for a line said in `lang` (Arabic text finds the Arabic clip), or for an Arabic word's Latin name */
export function clipFor(text: string, lang: string, latin?: string): string | null {
  let f: string | undefined;
  for (const t of spellings(text)) if ((f = CLIP[voiceKey(t, lang)])) break;
  f ??= latin ? CLIP[trKey(latin)] : undefined;
  return f ? 'voice/' + f : null;
}
/** a letter's name, written the way the lines write it (Ra, Ḥa…), to its Arabic name (its clip says it properly) */
const LETTER_AR = new Map<string, string>();
for (const L of LETTERS) { const k = L.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); if (!LETTER_AR.has(L.name.toLowerCase())) LETTER_AR.set(L.name.toLowerCase(), L.ar); if (!LETTER_AR.has(k)) LETTER_AR.set(k, L.ar); }
/**
 * A sentence with no clip of its own, made of pieces that have one ("6 plus 1 makes 7!": "6", "plus", "1",
 * "makes", "7"; "Today's letters: Ra, Zai.": "Today's letters", then the letters' Arabic names): the clips in
 * order, the longest piece first, or null when a piece has none (then the device reads the sentence).
 */
export function pieceClips(text: string, lang: string): string[] | null {
  const words = text.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean), out: string[] = [];
  for (let i = 0; i < words.length;) {
    let n = Math.min(5, words.length - i), u: string | null = null;
    for (; n >= 1 && !u; n--) {
      const chunk = words.slice(i, i + n).join(' ');
      u = clipFor(chunk, lang);
      if (!u && n === 1) { const ar = LETTER_AR.get(chunk.replace(/[^\p{L}]/gu, '').toLowerCase()); if (ar) u = clipFor(ar, 'ar'); }
    }
    if (u) { out.push(u); i += n + 1; continue; }
    // a time of day, 11.33 or 11:33: the hour, then the minutes ("eleven thirty-three"; 11.05 "eleven oh five" /
    // "sebelas lewat lima"; 11.00 just "eleven")
    const tm = /^(\d{1,2})[.:](\d{2})[.,!?]?$/.exec(words[i]!);
    if (tm) {
      const hh = clipFor(String(+tm[1]!), lang), mm = +tm[2]!, mc = mm ? clipFor(String(mm), lang) : null, oh = mm && mm < 10 ? clipFor(lang === 'id' ? 'lewat' : 'oh', lang) : null;
      if (!hh || (mm && !mc) || (mm && mm < 10 && !oh)) return null;
      out.push(hh); if (oh) out.push(oh); if (mc) out.push(mc);
      i++; continue;
    }
    if (normText(words[i]!, lang).length) return null; // (a piece without a clip)
    i++; // (an emoji or a lone mark)
  }
  return out.length ? out : null;
}
let player: HTMLAudioElement | null = null, clipN = 0;
/**
 * Fetch clips ahead, so a line played piece by piece doesn't wait for each piece to download (on the web each
 * took about half a second: "six … plus … one"). The browser keeps them; a clip already asked for isn't again.
 */
const fetched = new Map<string, string>(); // (clip -> its bytes in memory, ready to play at once; '' while on its way)
export function prefetchClips(urls: (string | null | undefined)[]) {
  if (typeof fetch === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) return;
  for (const u of urls) if (u && !fetched.has(u)) {
    fetched.set(u, '');
    fetch(u).then(r => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status))))).then(b => { fetched.set(u, URL.createObjectURL(b)); }).catch(() => fetched.delete(u));
  }
}
/** the pieces of the sums a game can say (the numbers up to `max`, "plus", "makes"…), fetched ahead */
export function prefetchSums(lang: string, max = 80) {
  const words = lang === 'id' ? ['tambah', 'sama dengan', 'koin'] : ['plus', 'makes', 'coins'];
  prefetchClips([...words, ...Array.from({ length: max + 1 }, (_, n) => String(n))].map(t => clipFor(t, lang)));
}
/**
 * play a clip (one at a time); `fail` runs if it can't be played (then the device reads the line).
 * Only for the clip playing now: an older line cut off by a newer one is just dropped (its "aborted" error
 * must not make the device read the old line over the new clip).
 */
function playClip(url: string, fail: () => void, ended?: () => void) {
  if (typeof Audio === 'undefined') { fail(); return; }
  const a = player ??= new Audio(), n = ++clipN;
  let failed = false;
  const no = (e?: unknown) => {
    if (failed || n !== clipN || (e as { name?: string } | undefined)?.name === 'AbortError') return;
    failed = true; fail();
  };
  // (when a clip stops, the music and effects are switched back on too: on iOS a voice clip can stop them)
  a.onerror = () => { Music.hush(false); wakeAudio(); no(); };
  a.onended = () => { a.onended = null; Music.hush(false); wakeAudio(); if (ended && n === clipN) ended(); };
  a.onpause = () => { Music.hush(false); wakeAudio(); };
  a.onplaying = () => Music.hush(true);
  a.src = fetched.get(url) || url; // (a clip fetched ahead plays from memory, with no wait)
  a.play().catch(no);
}
function stopClip() { clipN++; if (player && !player.paused) { player.pause(); } } // (a stopped clip never falls back to the device voice)
const clipPlaying = () => !!player && !player.paused && !player.ended;

export const Speech = {
  voices: [] as SpeechSynthesisVoice[], ar: null as SpeechSynthesisVoice | null, id: null as SpeechSynthesisVoice | null,
  rate: 0.8, seq: 0,
  init() {
    if (!('speechSynthesis' in window)) return;
    const load = () => {
      this.voices = speechSynthesis.getVoices() || [];
      this.ar = this.voices.find(v => /^ar/i.test(v.lang)) || null;
      this.id = this.voices.find(v => /^id/i.test(v.lang)) || this.voices.find(v => /^ms/i.test(v.lang)) || null;
    };
    load(); speechSynthesis.onvoiceschanged = load; setTimeout(load, 800);
  },
  /** priority of what is speaking now: 0 Baby Mo chatter, 1 dialogs & 🔊 buttons, 2 letters / du'a */
  prio: -1, until: 0,
  busy(p: number) { return this.prio > p && performance.now() < this.until && (this.inSeq || clipPlaying() || (('speechSynthesis' in window) && speechSynthesis.speaking)); },
  /** a line made of clips one after another is playing (between two clips nothing is playing, but it isn't over) */
  inSeq: false,
  /**
   * The lines that came while another was being said (a remark during a sum, the next sum, a letter): they wait
   * their turn and are said when it ends, the most important first (a letter, then a sum, then a remark), unless
   * they've gone stale by then. A few at most: the least important one goes.
   */
  pending: [] as { fn: () => void; at: number; prio: number }[],
  wait(fn: () => void, prio: number) {
    this.pending.push({ fn, at: performance.now(), prio });
    if (this.pending.length > 3) { this.pending.sort((a, b) => b.prio - a.prio || a.at - b.at); this.pending.pop(); }
  },
  /** forget the lines waiting their turn (the game they belong to is over) */
  clearWaiting() { this.pending = []; },
  /** say it now, or when the line being said ends if it matters as much as `prio` (so a sum is never cut in half) */
  queue(fn: () => void, prio = 1) {
    if (this.speaking() && this.prio >= prio) this.wait(fn, 2);
    else fn();
  },
  /** something is being said right now (a clip, a line of clips, or the device's voice) */
  speaking() { return performance.now() < this.until && (this.inSeq || clipPlaying() || (('speechSynthesis' in window) && speechSynthesis.speaking)); },
  /** the line ended: the one waiting goes next */
  done(seq: number) {
    if (seq !== this.seq) return;
    this.inSeq = false; this.until = 0;
    const now = performance.now();
    this.pending = this.pending.filter(p => now - p.at < 5000);
    if (!this.pending.length) return;
    this.pending.sort((a, b) => b.prio - a.prio || a.at - b.at);
    const p = this.pending.shift()!;
    setTimeout(p.fn, 120); // (a breath between the two)
  },
  mark(p: number, text: string) { this.prio = p; this.until = performance.now() + 900 + text.length * 90; },
  /** stop speech; with a level, only stop what is at or below that level */
  stop(level = 9) { if (this.prio > level && performance.now() < this.until) return; this.seq++; this.prio = -1; this.inSeq = false; stopClip(); try { speechSynthesis.cancel(); } catch { /* ignore */ } },
  /** Speak Arabic text if an Arabic voice exists, otherwise the Latin reading. */
  say(ar: string, latin: string) {
    (window as unknown as { __said?: string }).__said = ar; // (what was last read out: the automatic tests listen too)
    this.stop();
    this.mark(2, latin);
    // Baby Mo's recorded Arabic (correct on every device); the device's voice only when there's no clip
    const url = clipFor(ar, 'ar', latin);
    if (url) { const seq = this.seq; this.until = performance.now() + 15000; (window as unknown as { __clip?: string }).__clip = url; playClip(url, () => this.sayTts(ar, latin), () => this.done(seq)); return; }
    this.sayTts(ar, latin);
  },
  sayTts(ar: string, latin: string) {
    if (!('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(this.ar ? ar : latin);
    const v = this.ar || this.id;
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'ar-SA';
    u.rate = this.rate; u.pitch = 1.05;
    try { speechSynthesis.speak(u); } catch { /* ignore */ }
  },
  /** Speech in the UI language (Baby Mo talking). Uses a matching device voice; `force` tries any voice. */
  talk(text: string, lang: 'id' | 'en', force = false, prio = 0, wait = false) {
    // (the automatic tests can list every sentence Baby Mo says that has no clip: window.__missLog = new Set())
    const ml = (window as unknown as { __missLog?: Set<string> }).__missLog;
    if (ml && !clipFor(text.replace(/<[^>]+>/g, ' '), lang)) for (const x of sentences(text, lang)) if (!clipFor(x, lang) && !pieceClips(x, lang)) ml.add(lang + '\t' + x);
    // never talk over a letter or du'a, or cut a line of the same weight in half: this one waits its turn
    // (`wait`: not even over a line of the same weight, like the race's sums one after another)
    if (this.busy(prio) || (wait && this.prio >= prio && this.speaking())) { this.wait(() => this.talk(text, lang, force, prio, wait), prio); return; }
    // a line with Baby Mo's recorded voice plays that (even on a device with no voice in this language)
    const url = clipFor(text.replace(/<[^>]+>/g, ' '), lang);
    if (url) { this.stop(); this.mark(prio, text); this.until = performance.now() + 15000; const seq = this.seq; (window as unknown as { __clip?: string }).__clip = url; playClip(url, () => this.talkTts(text, lang, force, prio), () => this.done(seq)); return; }
    // recorded sentence by sentence (the recording page's "Mo's guidance"): played one after another, when every
    // sentence has its recording; otherwise the device reads the line as before
    // a sentence without a clip (one with a name or a number that changes) is read by the device in its place, so the
    // rest is still Baby Mo's voice
    // (a sentence with a number or a letter in it plays piece by piece: "6 plus 1 makes 7!")
    const parts = sentences(text, lang), urls = parts.map(x => { const u = clipFor(x, lang); return u ? [u] : pieceClips(x, lang); });
    if (urls.some(Boolean)) {
      this.stop(); this.mark(prio, text);
      const seq = this.seq;
      this.inSeq = true; this.until = performance.now() + 30000; // (until its last clip ends)
      prefetchClips(urls.flat()); // (the next pieces download while the first plays)
      const next = (k: number, j = 0) => {
        if (seq !== this.seq) return;
        if (k >= urls.length) { this.done(seq); return; }
        const us = urls[k];
        if (!us) { this.ttsPart(parts[k]!, lang, force, () => { if (seq === this.seq) next(k + 1); }); return; }
        if (j >= us.length) { next(k + 1); return; }
        (window as unknown as { __clip?: string }).__clip = us[j];
        playClip(us[j]!, () => this.talkTts(parts.slice(k).join(' '), lang, force, prio), () => next(k, j + 1));
      };
      next(0); return;
    }
    this.talkTts(text, lang, force, prio);
  },
  /** one sentence in the device's voice, then `done` (also when there's no voice for it, or it fails) */
  ttsPart(text: string, lang: 'id' | 'en', force: boolean, done: () => void) {
    const v = 'speechSynthesis' in window ? (lang === 'id' ? this.id : this.voices.find(x => /^en/i.test(x.lang)) || null) : null;
    const clean = spoken(text, lang).replace(/<[^>]+>/g, ' ').replace(/[^\p{L}\p{N}\s,.!?'’‘-]/gu, '').replace(/\s+/g, ' ').trim();
    if ((!v && !force) || !clean || !('speechSynthesis' in window)) { done(); return; }
    let over = false; const end = () => { if (!over) { over = true; done(); } };
    const u = new SpeechSynthesisUtterance(clean);
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = lang === 'id' ? 'id-ID' : 'en-US';
    u.rate = 0.95; u.pitch = 1.25; u.onend = end; u.onerror = end;
    setTimeout(end, 1500 + clean.length * 120); // (some browsers never say it's over)
    try { speechSynthesis.speak(u); } catch { end(); }
  },
  talkTts(text: string, lang: 'id' | 'en', force = false, prio = 0) {
    if (!('speechSynthesis' in window)) return;
    const v = lang === 'id' ? this.id : this.voices.find(x => /^en/i.test(x.lang)) || null;
    if (!v && !force) return;
    this.stop();
    const clean = spoken(text, lang).replace(/<[^>]+>/g, ' ').replace(/[^\p{L}\p{N}\s,.!?'’‘-]/gu, '').replace(/\s+/g, ' ').trim();
    if (!clean) return;
    this.mark(prio, clean);
    const u = new SpeechSynthesisUtterance(clean);
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = lang === 'id' ? 'id-ID' : 'en-US';
    u.rate = 0.95; u.pitch = 1.25;
    const seq = this.seq; u.onend = () => this.done(seq);
    try { speechSynthesis.speak(u); } catch { /* ignore */ }
  },
};

const recorded = new Map<string, boolean>(); // (a reciter's recording of an ayah: is it there?)
/** Letter pronunciation: Baby Mo's recorded clip of the letter (found by its Arabic), or the device's voice. */
export function playLetter(_i: number, ar: string, latin: string, _variant = '') { Speech.say(ar, latin); }

/**
 * An ayah of a surah. If a recitation is added at public/audio/surah/<id>-<n>.mp3
 * (n from 1) it is played; otherwise the device reads it (Arabic voice if there is one).
 */
export function playAyah(id: string, n: number, ar: string, latin: string) {
  const file = `audio/surah/${id}-${n}.mp3`;
  if (recorded.get(file) === false) { Speech.say(ar, latin); return; }
  Speech.stop(); Speech.mark(2, latin);
  try { ayahPlayer?.pause(); } catch { /* ignore */ }
  const a = ayahPlayer = new Audio(file);
  a.onerror = () => { recorded.set(file, false); Speech.say(ar, latin); };
  a.play().then(() => recorded.set(file, true)).catch(() => { recorded.set(file, false); Speech.say(ar, latin); });
}
