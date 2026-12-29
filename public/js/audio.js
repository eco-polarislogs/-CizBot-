// Ses: dosya yok, müzik ve efektler oyun sırasında üretilir
import { save } from './store.js';

let ctx = null, bus = null, musicBus = null, timer = 0, next = 0, beat = 0, tense = false;

/** Tarayıcılar sese ancak ilk dokunuştan sonra izin verir */
export function unlock() {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      const limit = ctx.createDynamicsCompressor();
      limit.connect(ctx.destination);
      bus = ctx.createGain();
      bus.connect(limit);
      musicBus = ctx.createGain();
      musicBus.gain.value = 0.34;
      musicBus.connect(limit);
    }
    if (ctx.state === 'suspended') ctx.resume();
    if (save.music && !timer) { next = ctx.currentTime + 0.1; timer = setInterval(compose, 60); }
  } catch { /* ses yoksa oyun sessiz sürer */ }
}
export function musicSwitch() {
  if (save.music) return unlock();
  clearInterval(timer);
  timer = 0;
}
/** Kapışmada müzik hızlanır */
export const tension = on => { tense = on; };
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });

function tone(out, hz, t, long, type, loud, slide = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(hz, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + long);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(loud, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0008, t + long);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + long + 0.02);
}
let hiss = null;
function noise(out, t, long, loud, from) {
  if (!hiss) {
    hiss = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = hiss;
  f.type = 'highpass';
  f.frequency.value = from;
  g.gain.setValueAtTime(loud, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + long);
  s.connect(f).connect(g).connect(out);
  s.start(t);
  s.stop(t + long);
}

const midi = n => 440 * 2 ** ((n - 69) / 12);
const ROOTS = [45, 41, 48, 43], HOOK = [0, 7, 12, 7, 15, 12, 7, 10, 0, 7, 12, 14, 15, 12, 10, 7]; // la minör dönüşü
function compose() {
  while (next < ctx.currentTime + 0.18) {
    const i = beat % 16, bar = Math.floor(beat / 16) % 4, root = ROOTS[bar], third = bar === 0 ? 0 : 1, t = next;
    if (i % 4 === 0) tone(musicBus, 120, t, 0.16, 'sine', 0.9, 42);
    if (i % 8 === 4) noise(musicBus, t, 0.12, 0.28, 1800);
    if (i % 2 === 0) noise(musicBus, t, 0.035, 0.13, 7000);
    if ([0, 3, 6, 8, 11, 14].includes(i)) tone(musicBus, midi(root), t, 0.2, 'triangle', 0.55);
    if (tense || i % 2 === 0 || Math.floor(beat / 64) % 2) {
      const n = HOOK[(i + bar * 3) % 16];
      tone(musicBus, midi(root + 24 + (n === 15 && third ? 16 : n)), t, 0.17, 'square', 0.085);
    }
    next += 60 / (tense ? 138 : 112) / 4;
    beat++;
  }
}

export function beep(...notes) {
  if (!save.sound || !ctx) return;
  notes.forEach((hz, i) => tone(bus, hz, ctx.currentTime + i * 0.09, 0.2, 'triangle', 0.26));
}
export const sfx = {
  tap: () => save.sound && ctx && tone(bus, 520, ctx.currentTime, 0.07, 'square', 0.08, 760),
  card: () => save.sound && ctx && noise(bus, ctx.currentTime, 0.06, 0.16, 2600),
  stamp: () => { if (save.sound && ctx) { tone(bus, 150, ctx.currentTime, 0.25, 'sine', 0.8, 45); noise(bus, ctx.currentTime, 0.1, 0.25, 900); } },
  smoke: () => save.sound && ctx && noise(bus, ctx.currentTime, 0.5, 0.4, 500),
  hurt: () => save.sound && ctx && tone(bus, 320, ctx.currentTime, 0.4, 'sawtooth', 0.2, 70),
  /** Parçalanma: gümbürtü, metal şangırtısı ve sönen motor */
  crash: big => {
    if (!save.sound || !ctx) return;
    const t = ctx.currentTime;
    noise(bus, t, big ? 0.6 : 0.25, big ? 0.6 : 0.35, 700);
    tone(bus, 110, t, 0.35, 'sine', 0.9, 38);
    for (let i = 0; i < (big ? 7 : 3); i++) tone(bus, 700 + Math.random() * 1500, t + 0.06 + i * 0.07, 0.16, 'square', 0.09);
    if (big) tone(bus, 420, t + 0.3, 1.3, 'sawtooth', 0.14, 40);
  },
  clank: () => save.sound && ctx && tone(bus, 500 + Math.random() * 900, ctx.currentTime, 0.12, 'square', 0.1, 260),
  snap: () => save.sound && ctx && tone(bus, 700, ctx.currentTime, 0.06, 'square', 0.1, 1200),
  level: () => beep(523, 659, 784, 1047, 1319),
};
export const TUNE = { win: [523, 659, 784], lose: [330, 262, 196], go: [440, 660], bad: [200, 140], shy: [587, 784, 740, 988], love: [523, 659, 784, 1047, 988, 1319] };

/** Telefonda titreşim */
export function buzz(...ms) {
  if (save.buzz) try { navigator.vibrate?.(ms); } catch { /* desteklenmiyor */ }
}
