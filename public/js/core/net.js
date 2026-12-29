// Çizim tanıma ağı. Hem tarayıcıda hem Node.js sunucusunda çalışır, kütüphane gerektirmez.
import { WASM } from './conv.js';
const SIZE = 28;

/** Çizgileri 28x28 gri resme çevirir: çizim ortalanır, uzun kenarı kutuya sığdırılır. */
export function rasterize(strokes, lineWidth = 1.35) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of strokes) for (const [x, y] of s) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const k = 24.5 / Math.max(x1 - x0, y1 - y0, 40);
  const ox = SIZE / 2 - ((x0 + x1) / 2) * k, oy = SIZE / 2 - ((y0 + y1) / 2) * k;
  const img = new Float32Array(SIZE * SIZE), half = lineWidth / 2;
  for (const s of strokes) {
    for (let i = 0; i < s.length; i++) {
      const [ax, ay] = s[Math.max(0, i - 1)], [bx, by] = s[i];
      segment(img, ax * k + ox, ay * k + oy, bx * k + ox, by * k + oy, half);
    }
  }
  return img;
}

// Tek bir çizgi parçasını kenarları yumuşatılmış olarak boyar
function segment(img, ax, ay, bx, by, half) {
  const pad = half + 1, dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
  const left = Math.max(0, Math.floor(Math.min(ax, bx) - pad)), right = Math.min(SIZE - 1, Math.ceil(Math.max(ax, bx) + pad));
  const top = Math.max(0, Math.floor(Math.min(ay, by) - pad)), bottom = Math.min(SIZE - 1, Math.ceil(Math.max(ay, by) + pad));
  for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) {
    const px = x + 0.5 - ax, py = y + 0.5 - ay;
    const t = len ? Math.max(0, Math.min(1, (px * dx + py * dy) / len)) : 0;
    const v = Math.max(0, Math.min(1, half + 0.5 - Math.hypot(px - t * dx, py - t * dy)));
    if (v > img[y * SIZE + x]) img[y * SIZE + x] = v;
  }
}

function conv(x, size, { i: I, o: O, w, b }) {
  const y = new Float32Array(size * size * O);
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
    const at = (r * size + c) * O;
    for (let o = 0; o < O; o++) y[at + o] = b[o];
    for (let a = 0; a < 3; a++) for (let d = 0; d < 3; d++) {
      const R = r + a - 1, C = c + d - 1;
      if (R < 0 || C < 0 || R >= size || C >= size) continue;
      for (let i = 0; i < I; i++) {
        const v = x[(R * size + C) * I + i];
        if (!v) continue;
        const k = ((a * 3 + d) * I + i) * O;
        for (let o = 0; o < O; o++) y[at + o] += v * w[k + o];
      }
    }
    for (let o = 0; o < O; o++) if (y[at + o] < 0) y[at + o] = 0;
  }
  return y;
}

function pool(x, size, ch) {
  const half = size >> 1, y = new Float32Array(half * half * ch);
  for (let r = 0; r < half; r++) for (let c = 0; c < half; c++) for (let k = 0; k < ch; k++) {
    const p = ((r * 2) * size + c * 2) * ch + k, q = p + size * ch;
    y[(r * half + c) * ch + k] = Math.max(x[p], x[p + ch], x[q], x[q + ch]);
  }
  return y;
}

function dense(x, { o: O, w, b, relu }) {
  const y = Float32Array.from(b);
  for (let i = 0; i < x.length; i++) {
    const v = x[i];
    if (v) for (let o = 0; o < O; o++) y[o] += v * w[i * O + o];
  }
  if (relu) for (let o = 0; o < O; o++) if (y[o] < 0) y[o] = 0;
  return y;
}

/** Evrişimleri WebAssembly ile 5-10 kat hızlı yapar. Desteklemeyen yerde null döner, JavaScript sürümü kullanılır. */
function fastConv(layers) {
  try {
    const { memory, conv: go, __heap_base: base } = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(WASM), c => c.charCodeAt(0)))).exports;
    let top = (base.value + 15) & ~15;
    const room = n => { const at = top; top += (n * 4 + 15) & ~15; return at; };
    const set = new Map(layers.filter(l => l.type === 'conv').map(l => [l, [l.w, l.b].map(a => [room(a.length), a])]));
    const most = SIZE * SIZE * Math.max(...layers.map(l => l.o ?? 0)), x = room(most), y = room(most);
    memory.grow(Math.max(0, Math.ceil((top - memory.buffer.byteLength) / 65536)));
    const view = (at, n) => new Float32Array(memory.buffer, at, n);
    for (const parts of set.values()) for (const [at, a] of parts) view(at, a.length).set(a);
    return (input, size, l) => {
      const [[w], [b]] = set.get(l);
      view(x, input.length).set(input);
      go(x, y, w, b, size, l.i, l.o);
      return view(y, size * size * l.o).slice();
    };
  } catch { return null; }
}

/** model.json içeriğinden ağı kurar. Dönen nesne: { words, run(resim), classify(çizgiler), isMe(çizgiler) } */
export function createNet(model) {
  const text = atob(model.weights), bytes = new Int8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  const unpack = ({ at, n, scale }) => Float32Array.from(bytes.subarray(at, at + n), v => v * scale);
  const open = list => list.map(l => (l.type === 'pool' ? l : { ...l, w: unpack(l.w), b: unpack(l.b) }));
  const layers = open(model.layers);
  const convolve = fastConv(layers) ?? conv;
  const run = (img, list = layers) => {
    let x = img, size = SIZE, ch = 1;
    for (const l of list) {
      if (l.type === 'conv') { x = convolve(x, size, l); ch = l.o; }
      else if (l.type === 'pool') { x = pool(x, size, ch); size >>= 1; }
      else x = dense(x, l);
    }
    return x;
  };
  // "Bu benim!" algılayıcısı (training/self.py): aynı gözle bakar, yalnızca Çizbot'u arar
  const mirror = model.self && [...layers.filter(l => l.type !== 'dense'), ...open(model.self)];
  const isMe = strokes => (mirror ? 1 / (1 + Math.exp(-run(rasterize(strokes), mirror)[0])) : 0);
  // words: her biri { ad, tur }. run: 28x28 resim, classify: çizgiler, isMe: çizimin Çizbot olma olasılığı
  return { words: model.words, run: img => run(img), classify: strokes => run(rasterize(strokes)), isMe };
}

/**
 * Robotun kademeli odaklanması. focus=0 iken tahminler karışıktır, focus=1 iken modelin gerçek cevabıdır.
 * Sonuç: [kelime sırası, olasılık] çiftleri, en olasıdan başlayarak.
 */
export function focusRead(logits, ids, focus, now) {
  const heat = 1 + 5 * (1 - focus), noise = 9 * (1 - focus) ** 1.5;
  const score = i => (logits[i] + noise * Math.sin(now / 900 + i * 7.3)) / heat;
  const max = Math.max(...ids.map(score)), e = ids.map(i => [i, Math.exp(score(i) - max)]);
  const sum = e.reduce((a, x) => a + x[1], 0);
  return e.map(([i, p]) => [i, p / sum]).sort((a, b) => b[1] - a[1]);
}

/** Çizimdeki toplam çizgi uzunluğu (800x600 kâğıtta piksel) */
export const inkLength = strokes => strokes.reduce((sum, s) =>
  sum + s.reduce((m, p, i) => (i ? m + Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) : m), 0), 0);
