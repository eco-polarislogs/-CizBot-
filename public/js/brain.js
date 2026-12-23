// Robotun beyni: modeli yükler, çizime bakıp tahmin üretir
import { createNet, focusRead, inkLength } from './core/net.js';
import { paper } from './paper.js';

export { inkLength };
export let words = [];
let net = null, seen = -1, logits = null;

export async function loadBrain() {
  const res = await fetch('model/model.json');
  if (!res.ok) throw new Error(`Model yüklenemedi: ${res.status}`);
  net = createNet(await res.json());
  words = net.words;
}
export const ready = () => Boolean(net);

/** ids arasından tahminler: [kelime sırası, olasılık]. Çizim değişmediyse ağ yeniden çalışmaz. */
export function guess(ids, focus, now) {
  if (seen !== paper.rev) { logits = net.classify(paper.strokes); seen = paper.rev; }
  return focusRead(logits, ids, focus, now);
}
