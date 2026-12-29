// 3B sahne: Çizbot, podyumu ve iki tarafın uçan eşyaları. Tüm ekranı kaplar, arayüzün arkasında durur.
// Robot, #bot kutusunun olduğu yere yerleşir; kutu taşınınca robot da oraya kayar.
import '../vendor/three.min.js';
import { createCrash } from './crash.js';
import { FX, heart } from './effects.js';
const THREE = globalThis.THREE;

const slot = document.getElementById('bot');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const phone = matchMedia('(pointer:coarse)').matches;
const mix = (a, b, k) => a + (b - a) * k;

// ---- Yüz: 2B tuvale çizilir, kavisli cama yansır ----
// h, h2: göz boyları; arc: gülen göz; tilt: kaş eğimi; smile: ağız kavisi; open: ağız açıklığı
const MOODS = {
  idle: { h: 112, h2: 112, arc: 0, tilt: 0, smile: 26, open: 0, blush: 0, c: [110, 225, 255] },
  think: { h: 44, h2: 86, arc: 0, tilt: -0.1, smile: 0, open: 0, blush: 0, c: [255, 214, 60] },
  hide: { h: 12, h2: 12, arc: 0, tilt: 0, smile: 30, open: 0, blush: 0, c: [110, 225, 255] },
  win: { h: 100, h2: 100, arc: 1, tilt: 0, smile: 46, open: 1, blush: 0, c: [120, 255, 190] },
  lose: { h: 128, h2: 128, arc: 0, tilt: 0.3, smile: -34, open: 0, blush: 0, c: [255, 120, 165] },
  // biri onu çizince: önce utangaç ve umutlu, sonra kalp gözlü
  shy: { h: 138, h2: 138, arc: 0, tilt: 0.12, smile: 34, open: 0, blush: 1, c: [130, 230, 255] },
  love: { h: 110, h2: 110, arc: 0, tilt: 0, smile: 46, open: 1, blush: 1, c: [255, 150, 200] },
  broken: { h: 60, h2: 60, arc: 0, tilt: 0, smile: -20, open: 0, blush: 0, c: [255, 80, 110] },
  angry: { h: 70, h2: 70, arc: 0, tilt: -0.34, smile: -14, open: 0, blush: 0, c: [255, 90, 90] },
};
const HANDS = {
  idle: [[1.12, -0.85, 0.25, 0]], think: [[1.12, -0.85, 0.25, 0], [0.62, -0.36, 1.02, -0.5]],
  hide: [[0.45, 0.74, 1.3, -0.25]], win: [[1.55, 0.95, 0.2, 0.2]], lose: [[1.12, 1.28, 0.55, 0.9]], shy: [[0.62, -0.5, 1.05, -0.55]], love: [[1.45, 0.7, 0.45, 0.35]], broken: [[1.2, -1.05, 0.3, -0.4]], angry: [[1.3, -0.3, 0.7, 0.3]],
};
const SKINS = ['#0f3cff', '#0a9d8f', '#7a35ff', '#d81e6a', '#2a2540']; // sürüm yükseldikçe gövde rengi değişir

let mood = 'idle', since = 0, lx = 0, ly = 0, tx = 0, ty = 0, talking = 0;
const face = structuredClone(MOODS.idle), F = document.createElement('canvas');
F.width = 640;
F.height = 440;
const g = F.getContext('2d');

function drawFace(t) {
  const p = MOODS[mood];
  for (const k in p) face[k] = k === 'c' ? face.c.map((a, i) => mix(a, p.c[i], 0.14)) : mix(face[k], p[k], 0.18);
  const color = `rgb(${face.c.map(Math.round)})`, blink = t % 4.1 < 0.13 ? 0.08 : 1;
  g.shadowBlur = 0;
  g.fillStyle = '#070b26';
  g.fillRect(0, 0, 640, 440);
  if (mood === 'broken') return drawBroken(t);
  g.fillStyle = g.strokeStyle = g.shadowColor = color;
  g.shadowBlur = phone ? 0 : 34;
  g.lineCap = 'round';
  for (const s of [-1, 1]) {
    g.save();
    g.translate(320 + s * 116 + lx * 40, 170 - ly * 26);
    g.rotate(s * face.tilt);
    const h = (s < 0 ? face.h : face.h2) * blink;
    if (mood === 'love') {
      g.translate(0, -4);
      heart(g, 52 * blink * (1 + Math.sin(t * 9) * 0.07));
    } else if (face.arc > 0.5) {
      g.lineWidth = 28;
      g.beginPath();
      g.arc(0, 30, 46, Math.PI * 1.08, Math.PI * 1.92);
      g.stroke();
    } else {
      g.beginPath();
      g.roundRect(-40, -h / 2, 80, h, Math.min(38, h / 2));
      g.fill();
      if (h > 60) {
        g.shadowBlur = 0;
        g.fillStyle = '#ffffffd9';
        g.beginPath();
        g.ellipse(14, -h * 0.24, 12, 14, 0, 0, 7);
        g.fill();
        if (mood === 'shy') { // ışıldayan gözler
          g.beginPath();
          g.arc(-14, h * 0.22, 8, 0, 7);
          g.fill();
        }
      }
    }
    g.restore();
    if (face.blush > 0.05) { // al yanaklar
      g.save();
      g.globalAlpha = face.blush * 0.85;
      g.shadowBlur = 0;
      g.fillStyle = '#ff5c9d';
      g.beginPath();
      g.ellipse(320 + s * 212 + lx * 34, 268 - ly * 20, 46, 26, 0, 0, 7);
      g.fill();
      g.restore();
    }
    g.fillStyle = color;
  }
  g.save();
  g.translate(320 + lx * 30, 316 - ly * 18);
  const say = talking > t ? Math.abs(Math.sin(t * 17)) * 30 : 0;
  g.lineWidth = 17;
  g.beginPath();
  if (face.open > 0.4 || say > 6) {
    const w = face.open > 0.4 ? 78 : 44, d = face.open > 0.4 ? 62 + say * 0.5 : say + 8;
    g.moveTo(-w, -12);
    g.quadraticCurveTo(0, d * 1.7, w, -12);
    g.closePath();
    g.fill();
  } else {
    g.moveTo(-58, -face.smile / 2);
    g.quadraticCurveTo(0, face.smile * 1.3, 58, -face.smile / 2);
    g.stroke();
  }
  g.restore();
  g.shadowBlur = 0;
  if (mood === 'think') for (let i = 0; i < 3; i++) {
    g.globalAlpha = 0.3 + 0.7 * Math.max(0, Math.sin(t * 5 - i));
    g.beginPath();
    g.arc(286 + i * 34, 390, 8, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
}

/** Bozuk ekran: X gözler, karıncalanma, yatay kayma ve çatlak */
function drawBroken(t) {
  const n = Math.floor(t * 14), off = n % 9 === 0, jump = n % 5 === 0 ? Math.sin(n * 7) * 34 : 0;
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(${i % 3 ? '120,200,255' : '255,90,140'},${Math.random() * 0.35})`;
    g.fillRect(Math.random() * 640, Math.random() * 440, 8 + Math.random() * 60, 3 + Math.random() * 5);
  }
  if (!off) {
    g.strokeStyle = '#ff5c86';
    g.lineCap = 'round';
    g.lineWidth = 24;
    g.beginPath();
    for (const s of [-1, 1]) { const x = 320 + s * 120 + jump, y = 165; g.moveTo(x - 42, y - 42); g.lineTo(x + 42, y + 42); g.moveTo(x + 42, y - 42); g.lineTo(x - 42, y + 42); }
    g.stroke();
    g.lineWidth = 15;
    g.beginPath();
    for (let x = -80; x <= 80; x += 8) g.lineTo(320 + x - jump, 316 + Math.sin(x / 13 + t * 9) * 15);
    g.stroke();
  }
  g.strokeStyle = '#ffffffc0'; // camdaki çatlak
  g.lineWidth = 5;
  g.beginPath();
  for (const [a, b, c, d, e, f] of [[430, 0, 402, 90, 452, 150], [452, 150, 400, 220, 436, 300], [402, 90, 330, 70, 290, 100], [452, 150, 540, 170, 640, 140]]) { g.moveTo(a, b); g.lineTo(c, d); g.lineTo(e, f); }
  g.stroke();
}

let skin = 0, after = '', wreck = null;
export const BOT = {
  /** Kaybetti: big ise tamamen dağılır, değilse bir parçası kopar. lie: yerde kalma süresi (sn) */
  crash(big = false, lie = big ? 2.3 : 1.1) {
    if (calm) return BOT.mood('lose');
    after ||= 'lose';
    mood = 'broken';
    since = performance.now() / 1000;
    wreck?.start(since, big, lie);
    if (!wreck) setTimeout(() => { const m = after; after = ''; BOT.mood(m || 'idle'); }, lie * 1000);
    if (big) setTimeout(() => FX.fume(BOT.spot()), 700);
    const [x, y] = BOT.spot();
    setTimeout(() => FX.burst(x, y, ['#ffd42e', '#ffffff', '#7fd8ff']), big ? 420 : 160);
  },
  mood(m) {
    if (mood === 'broken') { after = m; if (m !== 'lose') wreck?.hurry(performance.now() / 1000); return; }
    if (m !== mood) { mood = m; since = performance.now() / 1000; }
  },
  mood2(m) { mood = m; since = performance.now() / 1000; },
  look(x, y) { tx = x; ty = y; },
  talk() { talking = performance.now() / 1000 + 0.9; },
  skin(i) { skin = i % SKINS.length; },
  /** Robotun yüzünün ekrandaki yeri (sis efekti için) */
  spot() { const r = slot.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.38, Math.min(r.width, r.height)]; },
};

let R = null;
try { R = new THREE.WebGLRenderer({ canvas: document.getElementById('scene'), antialias: true, alpha: true, powerPreference: 'low-power' }); } catch { /* WebGL yok */ }
if (R) scene();
else { // 3B desteklenmiyorsa yalnızca yüz gösterilir
  F.style.cssText = 'width:100%;height:100%;object-fit:contain';
  slot.append(F);
  (function flat(n) {
    requestAnimationFrame(flat);
    lx = mix(lx, tx, 0.1);
    ly = mix(ly, ty, 0.1);
    if (!document.hidden) drawFace(n / 1000);
  })(0);
}

function scene() {
  R.toneMapping = THREE.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.12;
  R.shadowMap.enabled = !phone;
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  const S = new THREE.Scene(), D = 12, FOV = 27, C = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  C.position.set(0, 0, D);

  // Stüdyo yansımaları: ışık panelleri olan küçük bir oda
  const room = new THREE.Scene();
  const panel = (color, power, x, y, z, w, h) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ color: '#8fb0ee', side: THREE.BackSide })));
  panel('#fff', 9, -6, 7, 6, 5, 4); panel('#fff', 6, 8, 3, 4, 1.6, 8); panel('#d8f0ff', 4, 0, 10, -2, 9, 5); panel('#ff5f9e', 3, -8, -3, 3, 5, 8);
  S.environment = new THREE.PMREMGenerator(R).fromScene(room, 0.03).texture;

  const all = new THREE.Group(), key = new THREE.DirectionalLight('#fff', 2.4), rim = new THREE.DirectionalLight('#ff6fb4', 2.4);
  S.add(all, key, rim, key.target, rim.target);
  if (!phone) {
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 7;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.03;
    Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3.4, bottom: -3 });
  }

  // Yumuşak köşeli kutu (süperelipsoid)
  function soft(x, y, z, n = 4) {
    const q = new THREE.SphereGeometry(1, phone ? 44 : 72, phone ? 30 : 48);
    q.rotateY(-Math.PI / 2);
    const pos = q.attributes.position, nor = q.attributes.normal, uv = q.attributes.uv, size = [x, y, z];
    for (let i = 0; i < pos.count; i++) {
      let p = [pos.getX(i), pos.getY(i), pos.getZ(i)];
      const r = p.reduce((s, k) => s + Math.abs(k) ** n, 0) ** (-1 / n);
      p = p.map(k => k * r);
      const d = p.map((k, j) => (Math.sign(k) * Math.abs(k) ** (n - 1)) / size[j]), l = Math.hypot(...d);
      pos.setXYZ(i, p[0] * x, p[1] * y, p[2] * z);
      nor.setXYZ(i, d[0] / l, d[1] / l, d[2] / l);
      uv.setXY(i, (p[0] + 1) / 2, (p[1] + 1) / 2);
    }
    return q;
  }
  const shiny = (color, o) => (phone ? new THREE.MeshStandardMaterial({ color, roughness: 0.28, ...o })
    : new THREE.MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.08, ...o }));
  const shell = shiny(SKINS[0]), white = shiny('#ffffff', { roughness: 0.42 }), gold = shiny('#ffc400');
  const metal = new THREE.MeshStandardMaterial({ color: '#e9e2d8', metalness: 1, roughness: 0.22 });
  const add = (parent, geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const tube = (r1, r2, h, n = 48) => new THREE.CylinderGeometry(r1, r2, h, n);

  const bot = new THREE.Group(), head = new THREE.Group(), body = new THREE.Group();
  all.add(bot);
  bot.add(head, body);
  head.position.y = 0.62;
  add(head, soft(1.28, 0.94, 0.86), shell);
  add(head, soft(1.1, 0.77, 0.3, 5), white, 0, 0, 0.68);
  const tex = new THREE.CanvasTexture(F);
  tex.colorSpace = THREE.SRGBColorSpace;
  add(head, soft(1, 0.67, 0.26, 5), shiny('#04061a', { roughness: 0.2, envMapIntensity: 0.55, emissive: '#fff', emissiveMap: tex, emissiveIntensity: 1.05 }), 0, 0, 0.8).castShadow = false;
  const ears = [-1, 1].map(s => {
    const side = (r, h) => tube(r, r, h).rotateZ(Math.PI / 2), ear = new THREE.Group();
    ear.position.x = s * 1.32;
    head.add(ear);
    add(ear, side(0.36, 0.2), white);
    add(ear, new THREE.TorusGeometry(0.33, 0.085, 20, 48), gold, s * 0.1).rotation.y = Math.PI / 2;
    add(ear, side(0.2, 0.1), metal, s * 0.1);
    return ear;
  });
  add(head, tube(0.16, 0.22, 0.12, 32), white, 0, 0.96);
  const antenna = new THREE.Group();
  antenna.position.y = 1;
  head.add(antenna);
  add(antenna, tube(0.03, 0.03, 0.36, 16), metal, 0, 0.18);
  const lamp = add(antenna, new THREE.SphereGeometry(0.12, 32, 24), new THREE.MeshStandardMaterial({ color: '#ff4f9a', emissive: '#ff2f8a', emissiveIntensity: 1.6, roughness: 0.3 }), 0, 0.42);
  body.position.y = -0.84;
  add(body, tube(0.2, 0.24, 0.3, 32), metal, 0, 0.48);
  add(body, soft(0.64, 0.46, 0.48, 2.8), shell);
  add(body, soft(0.4, 0.27, 0.12, 3), white, 0, 0.02, 0.42);
  add(body, new THREE.SphereGeometry(0.09, 24, 16), lamp.material, 0, 0.03, 0.54);
  const hands = [-1, 1].map(s => {
    const h = new THREE.Group();
    bot.add(h);
    add(h, soft(0.2, 0.23, 0.2, 2.6), white);
    add(h, soft(0.075, 0.13, 0.08, 2.2), white, -s * 0.19, 0.06, 0.04).rotation.z = s * 0.7;
    add(h, new THREE.TorusGeometry(0.13, 0.05, 16, 36), gold, 0, -0.22).rotation.x = Math.PI / 2;
    return h;
  });
  const podium = new THREE.Group();
  all.add(podium);
  podium.position.y = -1.62;
  podium.rotation.x = 0.1;
  add(podium, tube(1.35, 1.42, 0.2, 72), white);
  const ring = add(podium, new THREE.TorusGeometry(1.37, 0.04, 14, 90), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffb52e', emissiveIntensity: 2 }), 0, -0.02);
  ring.rotation.x = Math.PI / 2;

  // Dağılınca saçılan vida, somun ve yaylar
  class Coil extends THREE.Curve { getPoint(k, p = new THREE.Vector3()) { const q = k * Math.PI * 10; return p.set(Math.cos(q) * 0.11, (k - 0.5) * 0.6, Math.sin(q) * 0.11); } }
  const junk = Array.from({ length: phone ? 9 : 14 }, (_, i) => {
    const j = new THREE.Group();
    if (i % 3 === 0) add(j, new THREE.TubeGeometry(new Coil(), 60, 0.026, 6), metal);
    else if (i % 3 === 1) add(j, new THREE.TorusGeometry(0.11, 0.05, 8, 6), gold);
    else { add(j, tube(0.05, 0.05, 0.26, 12), metal); add(j, tube(0.11, 0.11, 0.08, 6), metal, 0, 0.15); }
    j.visible = false;
    bot.add(j);
    return j;
  });
  wreck = createCrash({ bot, junk, parts: {
    antenna: { obj: antenna, home: head, r: 0.12 }, earL: { obj: ears[0], home: head, r: 0.3 }, earR: { obj: ears[1], home: head, r: 0.3 },
    handL: { obj: hands[0], home: bot, r: 0.2 }, handR: { obj: hands[1], home: bot, r: 0.2 }, head: { obj: head, home: bot, r: 0.98 }, body: { obj: body, home: bot, r: 0.42 },
  } });

  // Uçan eşyalar: insan tarafında kalemler, robot tarafında çipler ve dişliler
  const floaters = [];
  const float = (group, u, v, z, s) => { S.add(group); floaters.push({ group, u, v, z, s, a: Math.random() * 6 }); };
  const pencil = color => {
    const p = new THREE.Group();
    add(p, tube(0.16, 0.16, 1.2, 6), shiny(color));
    add(p, tube(0.16, 0.02, 0.36, 6), shiny('#ffe2b8'), 0, -0.78);
    add(p, tube(0.05, 0.01, 0.1, 6), shiny('#17103a'), 0, -0.93);
    add(p, tube(0.17, 0.17, 0.14, 24), metal, 0, 0.66);
    add(p, tube(0.16, 0.16, 0.2, 24), shiny('#ff8ab4'), 0, 0.82);
    return p;
  };
  const chip = () => {
    const c = new THREE.Group();
    add(c, soft(0.42, 0.42, 0.1, 8), shiny('#17204f'));
    add(c, soft(0.2, 0.2, 0.12, 8), gold);
    for (let i = 0; i < 12; i++) {
      const a = Math.floor(i / 3), k = ((i % 3) - 1) * 0.22, far = 0.48;
      add(c, new THREE.BoxGeometry(a % 2 ? 0.14 : 0.07, a % 2 ? 0.07 : 0.14, 0.05), metal, a % 2 ? (a - 2) * far : k, a % 2 ? k : (a - 1) * far);
    }
    return c;
  };
  const gear = () => {
    const w = new THREE.Group(), m = shiny('#7fd8ff');
    add(w, new THREE.TorusGeometry(0.34, 0.12, 16, 40), m);
    for (let i = 0; i < 8; i++) add(w, new THREE.BoxGeometry(0.17, 0.17, 0.18), m, 0.5 * Math.cos((i * Math.PI) / 4), 0.5 * Math.sin((i * Math.PI) / 4)).rotation.z = (i * Math.PI) / 4;
    return w;
  };
  float(pencil('#ffd42e'), 0.05, 0.3, -2, 1); float(pencil('#2fe3a1'), 0.1, 0.86, -4, 1.1); float(pencil('#ff5c8a'), 0.42, 0.06, -5, 1);
  float(chip(), 0.95, 0.22, -2, 0.9); float(gear(), 0.93, 0.78, -3, 0.95); float(chip(), 0.64, 0.93, -5, 1); float(gear(), 0.7, 0.05, -6, 1);

  let W = 0, H = 0, ratio = Math.min(devicePixelRatio || 1, phone ? 1.5 : 2), slow = 0, last = 0, odd = false;
  const viewH = 2 * D * Math.tan((FOV / 2) * (Math.PI / 180)), place = new THREE.Vector3(2, 0, 1);
  function resize() {
    W = innerWidth;
    H = innerHeight;
    R.setPixelRatio(ratio);
    R.setSize(W, H, false);
    C.aspect = W / H;
    C.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();
  const hand = [-1, 1].map(s => new THREE.Vector4(s * 1.1, -0.8, 0.2, 0)), want = new THREE.Vector4(), tint = new THREE.Color();
  let first = true, lean = 0;

  function tick(n) {
    requestAnimationFrame(tick);
    odd = !odd;
    if (document.hidden || (phone && odd)) return; // telefonda saniyede 30 kare: pil ve ısınma
    const t = n / 1000, dt = t - last, a = calm ? 0 : 1;
    last = t;
    if (dt > 0.05 && dt < 0.5) { if (++slow > 45 && ratio > 0.6) { ratio *= 0.75; slow = 0; resize(); } } else slow = Math.max(0, slow - 1);

    const r = slot.getBoundingClientRect(), viewW = viewH * C.aspect, shown = r.height > 40;
    // Dikey ekranda robot kâğıdın arkasında durur: kutuya kafası sığar, gövdesi kâğıdın arkasına iner
    const tall = H > W, high = (r.height / H) * viewH, wide = (r.width / W) * viewW;
    const s = shown ? Math.min(high / (tall ? 2.85 : 4.3), wide / (tall ? 3.05 : 3.5)) : 0.001;
    const top = (0.5 - r.top / H) * viewH, y = tall && s * 4.3 > high ? top - 2.35 * s : top - high / 2 - 0.2 * s;
    want.set(((r.left + r.width / 2) / W - 0.5) * viewW, y, s, 0);
    const k = first ? 1 : 0.12;
    first = false;
    place.set(mix(place.x, want.x, k), mix(place.y, want.y, k), mix(place.z, want.z, k));
    all.position.set(place.x, place.y, 0);
    all.scale.setScalar(place.z);
    key.target.position.copy(all.position);
    rim.target.position.copy(all.position);
    key.position.set(place.x - 3.5, place.y + 6, 5);
    rim.position.set(place.x - 4, place.y + 1, -4);

    lx = mix(lx, tx, 0.09);
    ly = mix(ly, ty, 0.09);
    drawFace(t);
    tex.needsUpdate = true;
    shell.color.lerp(tint.set(SKINS[skin]), 0.05);
    const e = t - since, shake = Math.exp(-e * 1.6) * a, m = mood, glad = m === 'win' || m === 'love';
    // Parçalar robotun ekrandaki tabanına düşer: dikeyde kâğıdın üst kenarı, yatayda podyum
    const broken = wreck.step(t, dt, Math.max(-1.5, (tall && s * 4.3 > high ? 2.35 : 2.15) - high / Math.max(0.01, s)), Math.max(1.2, wide / Math.max(0.01, s) / 2 - 0.2));
    if (mood === 'broken' && !broken) { const next = after || 'idle'; after = ''; BOT.mood2(next); }
    lean = mix(lean, wreck.tilt, 0.2);
    if (!wreck.has('head')) head.rotation.set(-ly * 0.24 + (m === 'lose' ? 0.12 : 0), lx * 0.42 - place.x * 0.04 + (m === 'lose' ? Math.sin(t * 26) * 0.2 * shake : 0),
      -lx * 0.05 + (m === 'shy' ? 0.13 + Math.sin(t * 2.4) * 0.06 * a : m === 'think' ? 0.1 + Math.sin(t * 1.7) * 0.03 * a : glad ? Math.sin(t * 9) * 0.11 * a : 0) + lean);
    bot.position.y = Math.sin(t * 1.8) * 0.045 * a + (glad ? Math.abs(Math.sin(t * 6.5)) * 0.2 * a : 0);
    if (!broken) bot.position.x = bot.rotation.z = 0;
    bot.rotation.y = lx * 0.12 + (glad ? Math.max(0, 1 - e / 0.8) ** 2 * Math.PI * 2 * a : 0);
    if (!wreck.has('body')) body.rotation.z = Math.sin(t * 1.8) * 0.03 * a;
    if (!wreck.has('antenna')) antenna.rotation.z = Math.sin(t * 3.1) * 0.07 * a + (m === 'lose' ? Math.sin(t * 22) * 0.5 * shake : 0);
    lamp.material.emissiveIntensity = m === 'think' ? 1 + Math.sin(t * 9) * 0.9 : 1.5;
    ring.material.emissive.setRGB(...face.c.map(c => (c / 255) ** 2.2));
    hands.forEach((h, i) => {
      if (wreck.has(i ? 'handR' : 'handL')) return;
      const side = i ? 1 : -1, p = HANDS[m][Math.min(i, HANDS[m].length - 1)], wave = (glad ? Math.sin(t * 11 + i * 2) * 0.13 : Math.sin(t * 1.8 + i) * 0.05) * a;
      hand[i].lerp(want.set(side * p[0], p[1] + wave, p[2], side * p[3]), 0.13);
      h.position.set(hand[i].x, hand[i].y, hand[i].z);
      h.rotation.z = hand[i].w + (glad ? wave * 2 : 0);
    });
    for (const f of floaters) {
      const depth = (D - f.z) / D;
      f.group.position.set((f.u - 0.5) * viewW * depth, (0.5 - f.v) * viewH * depth + Math.sin(t * 0.8 + f.a) * 0.2 * a, f.z);
      f.group.rotation.set(Math.sin(t * 0.4 + f.a) * 0.5 * a, t * 0.35 * a + f.a, Math.sin(t * 0.3 + f.a) * 0.6);
      f.group.scale.setScalar(f.s * Math.min(1, viewW / 6));
    }
    R.render(S, C);
  }
  requestAnimationFrame(tick);
}
