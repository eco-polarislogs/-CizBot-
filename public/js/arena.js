// Arka plan: solda elle çizilmiş insan dünyası, sağda robotların şehri. İkisi arasındaki şimşek skora göre kayar.
const W = 1600, H = 900;
const n = v => Math.round(v * 10) / 10;
// Her açılışta aynı manzara çıksın diye sabit tohumlu rastgelelik
let seed = 7;
const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return a + ((seed - 1) / 2147483646) * (b - a); };
const many = (count, f) => Array.from({ length: count }, (_, i) => f(i)).join('');
const svg = (side, body) => `<svg class="${side}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="${side === 'human' ? 'xMinYMax' : 'xMaxYMax'} slice">${body}</svg>`;
const sky = (id, stops) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([at, c]) => `<stop offset="${at}" stop-color="${c}"/>`).join('')}</linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${id})"/>`;

// ---- İnsan dünyası ----
const hill = (y, bumps, color) => {
  let d = `M0 ${H}V${y}`;
  const step = W / bumps;
  for (let i = 0; i < bumps; i++) d += `Q${n(step * (i + 0.5))} ${n(y - rnd(50, 130))} ${n(step * (i + 1))} ${n(y + rnd(-18, 18))}`;
  return `<path d="${d}V${H}Z" fill="${color}"/>`;
};
const cloud = (x, y, s, o) => `<path transform="translate(${x} ${y}) scale(${s})" opacity="${o}" fill="#fff" d="M0 60a34 34 0 0 1 12-66 52 52 0 0 1 98-14 40 40 0 0 1 62 28 27 27 0 0 1 6 52z"/>`;
const pencilTree = (x, y, h, color) => `<g transform="translate(${x} ${y})"><path d="M-17 0V${-h}H17V0Z" fill="${color}"/><path d="M-6 0V${-h}H6V0Z" fill="#fff" opacity=".28"/><path d="M-17 ${-h}L0 ${-h - 46}L17 ${-h}Z" fill="#ffe3c2"/><path d="M-6.500 ${-h - 28}L0 ${-h - 46}L6.500 ${-h - 28}Z" fill="#3a1147"/></g>`;
const star = (x, y, r) => `<path d="M${Array.from({ length: 5 }, (_, i) => { const a = -Math.PI / 2 + (i * 4 * Math.PI) / 5; return `${n(x + r * Math.cos(a))} ${n(y + r * Math.sin(a))}`; }).join('L')}Z"/>`;
const plane = (x, y, s, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 0L120 -46L46 34Z" fill="#fff"/><path d="M46 34L120 -46L40 12L38 52Z" fill="#ffd0e2"/></g>`;

const humanWorld = () => svg('human', sky('g-h', [[0, '#43176f'], [0.36, '#a5268a'], [0.7, '#f94f86'], [1, '#ff9fc0']])
  + `<circle cx="250" cy="470" r="250" fill="#ffe17a" opacity=".16"/><circle cx="250" cy="470" r="178" fill="#ffe17a" opacity=".25"/><circle cx="250" cy="470" r="118" fill="#ffe27d"/>`
  + `<g fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" opacity=".55">${star(96, 150, 34)}${star(420, 96, 22)}${star(690, 170, 28)}${star(560, 330, 16)}<path d="M330 214c-22-28 12-48 24-20 12-28 46-8 24 20l-24 26z"/><path d="M880 90q20-22 40 0t40 0 40 0"/></g>`
  + cloud(30, 300, 0.9, 0.85) + cloud(470, 220, 1.1, 0.5) + cloud(800, 330, 0.9, 0.65) + plane(150, 235, 0.9, -8) + `<path d="M150 240Q60 260 20 330" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="3 15" stroke-linecap="round" opacity=".8"/>`
  + hill(640, 4, '#d12d7c') + pencilTree(70, 660, 130, '#ffcf33') + pencilTree(140, 672, 84, '#36e0a6') + pencilTree(560, 640, 110, '#56c7ff') + pencilTree(860, 650, 140, '#ffcf33') + pencilTree(930, 660, 90, '#c0a2ff')
  + hill(735, 5, '#97206f') + pencilTree(300, 760, 96, '#36e0a6') + pencilTree(360, 772, 60, '#ff85a8') + pencilTree(720, 760, 90, '#ffcf33')
  + hill(830, 6, '#571754'));

// ---- Robot şehri ----
function tower(x, base, w, h, color, light, top) {
  let lamps = '';
  for (let r = 0; r * 30 + 50 < h; r++) for (let c = 0; c * 22 + 26 < w; c++) if (rnd(0, 1) > 0.42) lamps += `M${n(x + 14 + c * 22)} ${n(base - h + 26 + r * 30)}h11v14h-11z`;
  const cap = top === 'dish' ? `<path d="M${x + w / 2} ${base - h}v-34" stroke="${color}" stroke-width="7"/><path d="M${x + w / 2 - 28} ${base - h - 52}a30 30 0 0 0 56 0z" fill="${color}"/>`
    : top === 'mast' ? `<path d="M${x + w / 2} ${base - h}v-70" stroke="${color}" stroke-width="7"/><circle cx="${x + w / 2}" cy="${base - h - 74}" r="8" fill="#ff5c8a"/>`
      : `<path d="M${x} ${base - h}q${w / 2} -${w * 0.55} ${w} 0z" fill="${color}"/>`;
  return `${cap}<rect x="${x}" y="${base - h}" width="${w}" height="${h}" rx="7" fill="${color}"/><path d="${lamps}" fill="${light}"/>`;
}
const cog = (x, y, r, color, o) => `<g transform="translate(${x} ${y})" opacity="${o}"><circle r="${r}" fill="none" stroke="${color}" stroke-width="${r * 0.42}"/>${many(10, i => `<rect x="${n(-r * 0.17)}" y="${n(-r * 1.52)}" width="${n(r * 0.34)}" height="${n(r * 0.42)}" rx="4" fill="${color}" transform="rotate(${i * 36})"/>`)}</g>`;
const wire = (d, x, y) => `<path d="${d}"/><circle cx="${x}" cy="${y}" r="8" fill="#8df6ff"/>`;

const botWorld = () => {
  const row = (base, from, count, wide, tall, color, light) => {
    let x = from, out = '';
    for (let i = 0; i < count; i++) { const w = Math.round(rnd(...wide) / 22) * 22 + 6; out += tower(x, base, w, rnd(...tall), color, light, ['dish', 'mast', 'dome'][i % 3]); x += w + rnd(8, 30); }
    return out;
  };
  return svg('bots', sky('g-b', [[0, '#050f33'], [0.4, '#0b3f86'], [0.74, '#1391cf'], [1, '#6be6ee']])
    + `<circle cx="1330" cy="400" r="260" fill="#8df6ff" opacity=".12"/>` + cog(1330, 400, 128, '#8df6ff', 0.34) + cog(1020, 190, 62, '#8df6ff', 0.24) + cog(1545, 150, 48, '#8df6ff', 0.3)
    + `<g fill="none" stroke="#8df6ff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" opacity=".5">${wire('M1600 250H1490L1450 290H1400', 1392, 290)}${wire('M1600 80H1400L1360 120V170', 1360, 178)}${wire('M760 60H900L940 100H1100', 1108, 100)}${wire('M1180 0V60L1220 100H1260', 1268, 100)}</g>`
    + row(690, 640, 11, [66, 110], [130, 320], '#0e62a4', '#7fe9f6') + row(790, 600, 9, [88, 154], [110, 250], '#093f7c', '#ffe17a') + row(900, 580, 8, [110, 198], [70, 190], '#06234f', '#38c9e8'));
};

export function buildArena(el) {
  el.innerHTML = `${humanWorld()}<div class="half">${botWorld()}</div><div class="bolt"><i></i></div><div class="shade"></div>`.replace(/(\d)\.500/g, '$1.5');
}
