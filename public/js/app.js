// Uygulamanın iskeleti: hangi mod açık, geçişler ve ekran sıfırlama.
export const app = { mode: null, visit: 0, idle: 0, home: null, reset: () => {} };

/** Bir moda geçer. Mod: { name, enter, leave?, frame?, canDraw?, onInk?, onClear?, choose? } */
export function go(mode, ...args) {
  app.mode?.leave?.();
  app.visit++;
  app.idle = performance.now();
  app.reset();
  document.body.dataset.mode = mode.name;
  app.mode = mode;
  mode.enter(...args);
}

/** Moddan çıkılırsa kendiliğinden iptal olan zamanlayıcı */
export function later(ms, fn) {
  const visit = app.visit;
  setTimeout(() => { if (visit === app.visit) fn(); }, ms);
}
