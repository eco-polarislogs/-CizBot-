// Çizim kâğıdı: oyuncunun çizgileri ve robotun resimleri. Koordinatlar 800x600.
import { FX } from './effects.js';
import { $ } from './ui.js';
import { save } from './store.js';
import { pen } from './progress.js';

const ctx = $('canvas').getContext('2d');
ctx.scale(2, 2);
const INK = ['#1f5bff', '#8a35ff', '#f0287d', '#00916e'];
function gradient(c, colors = INK) {
  const g = c.createLinearGradient(100, 80, 700, 520);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

// Çizenin köşedeki dört ana rengi. -1: koleksiyondan seçtiği özel kalem
export const PALETTE = [['Kırmızı', '#e3173e'], ['Mavi', '#1f5bff'], ['Sarı', '#f2c200'], ['Yeşil', '#12a150']];

// inks: her çizginin rengi (strokes ile aynı sırada)
export const paper = { strokes: [], inks: [], color: 1, pen: null, lift: 0, rev: 0, mouse: [400, 300] };

export function drawStrokes(c, strokes) {
  c.lineCap = c.lineJoin = 'round';
  for (const s of strokes) {
    if (!s.length) continue;
    c.beginPath();
    c.moveTo(...s[0]);
    for (let i = 1; i < s.length - 1; i++) c.quadraticCurveTo(...s[i], (s[i][0] + s[i + 1][0]) / 2, (s[i][1] + s[i + 1][1]) / 2);
    c.lineTo(s.at(-1)[0] + 0.01, s.at(-1)[1]);
    c.stroke();
  }
}

export function paint() {
  ctx.clearRect(0, 0, 800, 600);
  const p = pen();
  paper.strokes.forEach((stroke, i) => {
    const own = PALETTE[paper.inks[i]];
    ctx.save();
    ctx.lineWidth = 13;
    ctx.strokeStyle = own ? own[1] : gradient(ctx, p.colors);
    if (!own && p.glow) { ctx.shadowColor = p.colors[0]; ctx.shadowBlur = 22; }
    drawStrokes(ctx, [stroke]);
    if (!own && p.dash) { // şeker kalemin beyaz çizgileri
      ctx.setLineDash([1, 26]);
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#fff';
      drawStrokes(ctx, [stroke]);
    }
    ctx.restore();
  });
}
export function wipe() { paper.strokes = []; paper.inks = []; paper.pen = null; paper.rev++; paint(); }
export function addPoints(points, fresh, color = paper.color) {
  if (fresh || !paper.strokes.length) { paper.strokes.push([]); paper.inks.push(color); }
  paper.strokes.at(-1).push(...points);
  paper.rev++;
  paint();
}

/** Fare/parmak girdisi. canDraw() izin verirse çizer ve her noktayı onInk ile bildirir */
export function listen({ canDraw, onStart, onInk }) {
  const el = $('canvas');
  const at = e => {
    const r = el.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * 800), Math.round(((e.clientY - r.top) / r.height) * 600)];
  };
  el.onpointerdown = e => {
    onStart();
    if (!canDraw()) return;
    try { el.setPointerCapture(e.pointerId); } catch { /* bazı kalemlerde yok */ }
    const p = at(e);
    paper.pen = true;
    el.parentElement.classList.add('inking');
    addPoints([p], true);
    onInk(p, true);
  };
  el.onpointermove = e => {
    const p = (paper.mouse = at(e));
    if (!paper.pen) return;
    if (!canDraw()) { paper.pen = null; return; }
    addPoints([p], false);
    onInk(p, false);
    FX.spark(e.clientX, e.clientY, PALETTE[paper.color] ? [PALETTE[paper.color][1]] : pen().colors);
  };
  el.onpointerup = el.onpointercancel = () => { el.parentElement.classList.remove('inking'); if (paper.pen) { paper.pen = null; paper.lift = performance.now(); } };
}

/**
 * Robotun resmini kısmen ya da tamamen çizer.
 * how: { part 0-1, tail (silinen mürekkep), angle, zoom, dy, dark, color, finished }. Kalem ucunun ekran yerini döndürür.
 */
export function paintArt(art, how) {
  const { part = 1, tail = 0, angle = 0, zoom = 1, dy = 0, dark = false, color = INK[0], finished = false } = how;
  const upTo = Math.ceil(art.length * part), from = tail ? upTo - Math.max(26, art.length * tail) : 0;
  const seen = [];
  let i = 0, tip = null;
  for (const s of art.strokes) {
    const a = s.slice(Math.max(0, from - i), Math.max(0, upTo - i));
    if (a.length) { seen.push(a); tip = a.at(-1); }
    i += s.length;
    if (i >= upTo) break;
  }
  ctx.clearRect(0, 0, 800, 600);
  ctx.save();
  if (dark) { // fener: yalnızca farenin çevresi görünür
    ctx.beginPath();
    ctx.arc(...paper.mouse, 115, 0, 7);
    ctx.fillStyle = '#fffbe0';
    ctx.fill();
    ctx.clip();
  }
  ctx.translate(400, 300 + dy);
  ctx.rotate(angle);
  ctx.scale(zoom, zoom);
  ctx.translate(-400, -300);
  if (finished) { // cevap açıldı: resim renklenir
    ctx.scale(4, 4);
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = art.fills.some(f => f[1]) ? '#17103a' : color;
    for (const [path, fill] of art.fills) {
      if (fill) { ctx.fillStyle = fill; ctx.fill(path); } else ctx.stroke(path);
    }
  } else {
    ctx.lineWidth = art.length > 900 ? 9 : 12;
    ctx.strokeStyle = color;
    drawStrokes(ctx, seen);
  }
  ctx.restore();
  if (!tip) return null;
  const r = $('canvas').getBoundingClientRect(), x = (tip[0] - 400) * zoom, y = (tip[1] - 300) * zoom;
  return [
    r.left + ((400 + x * Math.cos(angle) - y * Math.sin(angle)) / 800) * r.width,
    r.top + ((300 + dy + x * Math.sin(angle) + y * Math.cos(angle)) / 600) * r.height,
  ];
}
/** Robotun resminin o ana kadar görünen çizgileri (robot da yalnızca bunu görür) */
export function artSoFar(art, part) {
  let left = Math.ceil(art.length * part);
  const out = [];
  for (const s of art.strokes) {
    if (left <= 0) break;
    out.push(s.slice(0, left));
    left -= s.length;
  }
  return out;
}

/** İnsan çizimini ışıklı pano gibi gösterir. shown: noktanın açılıp açılmadığı */
export function paintDots(img, shown, all = false) {
  ctx.clearRect(0, 0, 800, 600);
  ctx.fillStyle = '#150e38';
  ctx.fillRect(0, 0, 800, 600);
  const step = 19.6, ox = 400 - step * 14, oy = 318 - step * 14;
  for (let i = 0; i < 784; i++) {
    const v = img[i], x = ox + (i % 28) * step + step / 2, y = oy + Math.floor(i / 28) * step + step / 2, on = all || shown[i];
    ctx.beginPath();
    ctx.arc(x, y, on && v ? 5 + v * 5 : 3.2, 0, 7);
    ctx.fillStyle = on ? (v ? (all ? '#2fe3a1' : '#ffd42e') : '#2c2160') : '#3d3179';
    ctx.fill();
  }
}

/** Köşedeki renkler. Koleksiyondan özel kalem seçildiyse beşinci sırada o da durur */
export function palette() {
  const own = pen(), list = own.id === 'klasik' ? PALETTE : [...PALETTE, [`${own.name} kalem`, `linear-gradient(135deg,${own.colors})`]];
  if (paper.color === -1 && own.id === 'klasik') paper.color = 1;
  $('palette').replaceChildren(...list.map(([name, color], i) => {
    const b = document.createElement('button'), at = PALETTE[i] ? i : -1;
    b.style.background = color;
    b.setAttribute('aria-label', name);
    b.setAttribute('aria-pressed', paper.color === at);
    b.onclick = () => { paper.color = at; palette(); };
    return b;
  }));
}

export const artColor = () => INK[Math.floor(Math.random() * INK.length)];

export function gallery() {
  $('empty').hidden = save.gallery.length > 0;
  $('gallery').replaceChildren(...save.gallery.map(({ label, strokes, inks = [] }) => {
    const f = document.createElement('figure'), c = document.createElement('canvas');
    c.width = 240;
    c.height = 180;
    const x = c.getContext('2d');
    x.scale(0.3, 0.3);
    x.lineWidth = 15;
    strokes.forEach((stroke, i) => { x.strokeStyle = PALETTE[inks[i]]?.[1] ?? gradient(x); drawStrokes(x, [stroke]); });
    f.append(c, label);
    return f;
  }));
}
export function toGallery(label) {
  save.gallery = [{ label, strokes: paper.strokes, inks: paper.inks }, ...save.gallery].slice(0, 12);
  gallery();
}
