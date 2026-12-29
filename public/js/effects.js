// Kıvılcım, konfeti ve sis: arayüzün üstündeki 2B katman
const c = document.getElementById('fx'), x = c.getContext('2d'), parts = [];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const COLORS = ['#2456f5', '#f0306e', '#ffd42e', '#c9b0ff', '#2fe3a1', '#4fc8ff'];
const rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];
let running = false;

/** Ortası (0, 0) olan kalp; boyu yaklaşık 2 x s */
export function heart(ctx, s) {
  ctx.beginPath();
  ctx.moveTo(0, s);
  ctx.bezierCurveTo(-s * 1.7, -s * 0.1, -s * 0.9, -s * 1.35, 0, -s * 0.45);
  ctx.bezierCurveTo(s * 0.9, -s * 1.35, s * 1.7, -s * 0.1, 0, s);
  ctx.fill();
}

function step() {
  x.clearRect(0, 0, c.width, c.height);
  for (let i = parts.length; i--;) {
    const p = parts[i];
    p.life -= p.fade;
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.g;
    p.vx *= 0.985;
    p.r += p.w;
    if (p.life <= 0 || p.y > c.height + 40) { parts.splice(i, 1); continue; }
    x.save();
    x.translate(p.x, p.y);
    x.globalAlpha = Math.min(1, p.life * 2) * (p.kind === 'smoke' ? 0.55 : 1);
    x.fillStyle = p.color;
    if (p.kind === 'paper') {
      x.rotate(p.r);
      x.scale(1, Math.cos(p.r * 2.3));
      x.fillRect(-p.s, -p.s * 0.6, p.s * 2, p.s * 1.2);
    } else if (p.kind === 'heart') {
      x.rotate(Math.sin(p.r) * 0.35);
      heart(x, p.s);
    } else {
      x.beginPath();
      x.arc(0, 0, p.kind === 'smoke' ? p.s * (2 - p.life) : p.s * p.life, 0, 7);
      x.fill();
    }
    x.restore();
  }
  if (parts.length) requestAnimationFrame(step); else { running = false; x.clearRect(0, 0, c.width, c.height); }
}
function run() {
  if (running) return;
  running = true;
  c.width = innerWidth;
  c.height = innerHeight;
  requestAnimationFrame(step);
}

export const FX = {
  spark(X, Y, colors = COLORS) {
    if (calm || parts.length > 400) return;
    for (let i = 0; i < 2; i++) parts.push({ x: X, y: Y, vx: rnd(-1.6, 1.6), vy: rnd(-2, 0.6), g: 0.07, life: 1, fade: 0.035, s: rnd(2, 5), color: any(colors), r: 0, w: 0 });
    run();
  },
  burst(X, Y, colors = COLORS) {
    if (calm) return;
    for (let i = 0; i < 46; i++) { const a = rnd(0, 6.3), v = rnd(3, 13); parts.push({ x: X, y: Y, vx: v * Math.cos(a), vy: v * Math.sin(a) - 3, g: 0.25, life: 1.3, fade: 0.025, s: rnd(4, 10), color: any(colors), r: 0, w: 0 }); }
    run();
  },
  party() {
    if (calm) return;
    for (const s of [0, 1]) for (let i = 0; i < 100; i++) parts.push({ kind: 'paper', x: s * innerWidth, y: innerHeight * 0.75, vx: (s ? -1 : 1) * rnd(3, 19), vy: rnd(-21, -7), g: 0.36, life: 2.4, fade: 0.013, s: rnd(5, 10), color: any(COLORS), r: rnd(0, 6), w: rnd(-0.2, 0.2) });
    run();
  },
  /** Robotun iki yanından süzülen kalpler (yüzünü örtmez) */
  hearts([X, Y, size], count = 6) {
    if (calm) return;
    for (let i = 0; i < count; i++) setTimeout(() => {
      parts.push({ kind: 'heart', x: X + (i % 2 ? 1 : -1) * rnd(0.4, 0.75) * size, y: Y + rnd(-0.1, 0.4) * size, vx: rnd(-0.5, 0.5), vy: rnd(-3, -1.6), g: 0, life: 1.5, fade: 0.013, s: Math.max(8, size * rnd(0.03, 0.065)), color: any(['#ff4f9a', '#ff86b8', '#ff2f6e', '#ffffff']), r: rnd(0, 6), w: 0.05 });
      run();
    }, i * 90);
  },
  /** Enkazdan tüten ince duman */
  fume([X, Y, size]) {
    if (calm) return;
    for (let i = 0; i < 12; i++) setTimeout(() => {
      parts.push({ kind: 'smoke', x: X + rnd(-0.22, 0.22) * size, y: Y + size * 0.25, vx: rnd(-0.35, 0.35), vy: rnd(-2.2, -1.2), g: 0, life: 0.8, fade: 0.017, s: size * rnd(0.03, 0.06), color: any(['#e8ebf5', '#c9cfe0', '#8d97b5']), r: 0, w: 0 });
      run();
    }, i * 130);
  },
  smoke([X, Y, size]) {
    for (let i = 0; i < (calm ? 14 : 60); i++) parts.push({ kind: 'smoke', x: X + rnd(-0.3, 0.3) * size, y: Y + rnd(-0.2, 0.2) * size, vx: rnd(-0.6, 0.6), vy: rnd(-0.6, 0.1), g: 0, life: rnd(1, 1.9), fade: 0.0045, s: size * rnd(0.07, 0.16), color: any(['#e8ebf5', '#c9cfe0', '#aab2c9']), r: 0, w: 0 });
    run();
  },
};
