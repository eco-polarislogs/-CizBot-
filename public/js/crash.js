// Çizbot kaybedince parçalarına ayrılır, sonra kendini toplar. Küçük hasar: bir parça kopar. Büyük hasar: tamamen dağılır.
import '../vendor/three.min.js';
import { sfx } from './audio.js';
const THREE = globalThis.THREE;
const rnd = (a, b) => a + Math.random() * (b - a);
const ease = k => (k < 0 ? 0 : k > 1 ? 1 : 1 - (1 - k) ** 3);

/** parts: { ad: { obj, home (asıl üst grup), r (yere oturma payı) } }, junk: kopunca saçılan vida, dişli ve yaylar */
export function createCrash({ bot, parts, junk }) {
  const home = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), m = new THREE.Matrix4(), spin = new THREE.Quaternion(), axis = new THREE.Vector3();
  let fall = null;

  /** Parçanın sağlam robottaki yeri, robotun kendi eksenlerinde */
  function rest(p) {
    p.home.updateWorldMatrix(true, false);
    bot.updateWorldMatrix(true, false);
    m.copy(bot.matrixWorld).invert().multiply(p.home.matrixWorld).multiply(p.local);
    m.decompose(home, turn, size);
  }
  function launch(p, power) {
    bot.attach(p.obj);
    p.v = new THREE.Vector3(rnd(-1, 1) * 1.6 * power + Math.sign(p.obj.position.x) * 1.2 * power, rnd(2.2, 4.4) * power, rnd(-0.2, 1.1) * power);
    p.w = new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(7 * power);
    if (p === parts.head) { // kafa yan yatar ama yüzü bize bakar
      const s = Math.random() < 0.5 ? -1 : 1;
      p.w.set(rnd(-1, 1), rnd(-1, 1), s * -6);
      p.v.set(s * 1.5 * power, 4.2 * power, 0.6);
      p.lie = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.08, s * -0.22, s * -(Math.PI / 2 - 0.42)));
    }
    p.hits = 0;
  }

  return {
    get on() { return Boolean(fall); },
    /** big: tamamen dağıl. lie: yerde kalma süresi (sn) */
    start(t, big, lie) {
      if (fall) { fall.big ||= big; return; }
      for (const p of Object.values(parts)) { p.obj.updateMatrix(); p.local = p.obj.matrix.clone(); }
      const small = [['antenna'], ['handL', 'earL'], ['handR', 'earR'], ['earL', 'antenna'], ['earR', 'handL']], names = big ? ['body', 'head', 'earL', 'earR', 'antenna', 'handL', 'handR'] : small[Math.floor(Math.random() * small.length)];
      fall = { t0: t, big, burst: false, lie, names, fixed: new Set(), tilt: rnd(0.28, 0.45) * (Math.random() < 0.5 ? -1 : 1) };
    },
    /** Erken toparlan: yeni tur başlıyor */
    hurry(t) { if (fall?.burst && t < fall.t0 + fall.lie) fall.lie = Math.max(0.7, t - fall.t0); },
    /** floor: parçaların düşeceği yükseklik, side: yanlara en çok ne kadar gidebilir */
    step(t, dt, floor, side) {
      if (!fall) return false;
      const age = t - fall.t0, shake = fall.big ? 0.42 : 0.16;
      dt = Math.min(dt, 0.05);
      if (age < shake) { bot.position.x = Math.sin(t * 90) * 0.07; bot.rotation.z = Math.sin(t * 71) * 0.05; return true; } // patlamadan önce titrer
      bot.position.x = bot.rotation.z = 0;
      if (!fall.burst) {
        fall.burst = true;
        sfx.crash(fall.big);
        for (const n of fall.names) launch(parts[n], fall.big ? 1 : 0.8);
        for (const j of fall.big ? junk : junk.slice(0, 4)) {
          j.visible = true;
          j.position.set(rnd(-0.6, 0.6), rnd(-0.2, 0.9), rnd(0.3, 0.8));
          j.scale.setScalar(1);
          j.userData.v = new THREE.Vector3(rnd(-3.4, 3.4), rnd(2, 6), rnd(0, 1.4));
          j.userData.w = new THREE.Vector3(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9));
        }
      }
      const move = (obj, v, w, r, wall = side) => {
        v.y -= 13 * dt;
        obj.position.addScaledVector(v, dt);
        const l = w.length();
        if (l > 0.01) obj.quaternion.premultiply(spin.setFromAxisAngle(axis.copy(w).divideScalar(l), l * dt));
        if (Math.abs(obj.position.x) > wall) { obj.position.x = Math.sign(obj.position.x) * wall; v.x *= -0.5; }
        if (obj.position.z > 1.4 || obj.position.z < -1) v.z *= -0.4;
        if (obj.position.y < floor + r && v.y < 0) {
          obj.position.y = floor + r;
          const hit = -v.y;
          v.y = hit > 1.2 ? hit * 0.38 : 0;
          v.x *= 0.7; v.z *= 0.6;
          w.multiplyScalar(hit > 1.2 ? 0.55 : 0.8);
          return hit;
        }
        return 0;
      };
      const mend = fall.t0 + shake + fall.lie;
      if (t < mend) {
        for (const n of fall.names) {
          const p = parts[n], hit = move(p.obj, p.v, p.w, p.r, n === 'head' ? Math.max(0.25, side - 0.75) : side);
          if (hit > 2 && p.hits++ < 2) sfx.clank();
          if (n === 'head' && p.hits) { p.w.multiplyScalar(0.8); p.obj.quaternion.slerp(p.lie, 0.16); }
          if (n === 'head' && hit > 1.5) p.obj.scale.set(0.8, 1.12, 1.04); // yere çarpan kafa yamulur
        }
        for (const j of junk) if (j.visible) move(j, j.userData.v, j.userData.w, 0.1);
        return true;
      }
      // Toparlanma: parçalar sırayla yerine uçar
      let done = true;
      fall.names.forEach((n, i) => {
        const p = parts[n], k = (t - mend - i * 0.09) / 0.45;
        if (fall.fixed.has(n)) return;
        if (k < 0) { done = false; return; }
        rest(p);
        const e = ease(k);
        p.obj.position.lerp(home, e);
        p.obj.quaternion.slerp(turn, e);
        p.obj.scale.lerp(size, e);
        if (k < 1) { done = false; return; }
        p.home.add(p.obj);
        p.local.decompose(p.obj.position, p.obj.quaternion, p.obj.scale);
        fall.fixed.add(n);
        sfx.snap();
      });
      for (const j of junk) if (j.visible) { j.scale.multiplyScalar(0.82); if (j.scale.x < 0.05) j.visible = false; }
      if (done) { for (const j of junk) j.visible = false; fall = null; }
      return true;
    },
    has: n => Boolean(fall?.burst && fall.names.includes(n) && !fall.fixed.has(n)),
    get tilt() { return fall?.burst && !fall.big ? fall.tilt : 0; },
  };
}
