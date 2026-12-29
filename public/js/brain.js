// Robotun beyni: modeli yükler, çizime bakıp tahmin üretir
import { createNet, focusRead, inkLength } from './core/net.js';
import { paper } from './paper.js';
import { save, store } from './store.js';

export { focusRead, inkLength };
export let words = [];
export let doodles = [];
let net = null, seen = -1, logits = null;

/** İndirirken ilerlemeyi bildirir */
async function load(path, progress) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  if (!res.body) return res.json();
  const reader = res.body.getReader(), chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    progress(size += value.length);
  }
  return JSON.parse(await new Blob(chunks).text());
}

export async function loadBrain(progress = () => {}) {
  const got = [0, 0], part = i => n => { got[i] = n; progress((got[0] + got[1]) / 1_450_000); };
  const [model, set] = await Promise.all([load('model/model.json', part(0)), load('model/doodles.json', part(1))]);
  net = createNet(model);
  words = net.words;
  // İnsanların çizdiği gerçek çizimler: her biri 28x28, nokta başına 2 bit
  const bytes = Uint8Array.from(atob(set.data), c => c.charCodeAt(0));
  doodles = set.words.map((w, k) => ({
    word: w,
    image: Float32Array.from({ length: 784 }, (_, i) => ((bytes[k * 196 + (i >> 2)] >> ((i & 3) * 2)) & 3) / 3),
  }));
}
export const ready = () => Boolean(net);
export const seeStrokes = strokes => net.classify(strokes);
/** Çizilen, Çizbot'un kendisi mi? (0-1) */
export const looksLikeMe = strokes => net.isMe(strokes);
export const seeImage = img => net.run(img);

/** ids arasından tahminler: [kelime sırası, olasılık]. Çizim değişmediyse ağ yeniden çalışmaz. */
export function guess(ids, focus, now) {
  if (seen !== paper.rev) { logits = net.classify(paper.strokes); seen = paper.rev; }
  return focusRead(logits, ids, focus, now);
}

// form: robotun son oyunlardaki üstünlüğü (-4..4). Öndeyken şaşkınlaşır, gerideyken toparlanır;
// böylece oyun ne hep kaybettirir ne de sıkar.
export function result(robotWon) {
  save.form = Math.max(-4, Math.min(4, save.form + (robotWon ? 1 : -1)));
  store();
}
/** Robot her zaman en iyi tahminini söylemez: emin değilse ağzından başkası kaçabilir */
export function blurt(list, wobble) {
  const heat = Math.max(0, wobble * (1 + save.form * 0.22));
  if (heat < 0.05) return list[0][0];
  const top = list.slice(0, 6).map(([i, p]) => [i, p ** (1 / heat)]);
  let r = Math.random() * top.reduce((a, x) => a + x[1], 0);
  for (const [i, w] of top) if ((r -= w) <= 0) return i;
  return top[0][0];
}
