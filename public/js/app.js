// Uygulamanın iskeleti: hangi mod açık, geçişler ve ekran sıfırlama
export const app = { mode: null, visit: 0, idle: 0, home: null, reset: () => {}, wipe: () => {} };

/** Bir moda geçer. Mod: { name, enter, leave?, frame?, canDraw?, onInk?, onClear?, onSmoke?, choose? } */
export function go(mode, ...args) {
  const from = app.mode;
  from?.leave?.();
  app.visit++;
  app.idle = performance.now();
  app.reset();
  if (from && from !== mode) app.wipe();
  document.body.dataset.mode = mode.name;
  // Telefonun geri tuşu oyundan çıkarmaz, menüye döndürür
  try { if (from === app.home && mode !== app.home) history.pushState({ game: true }, ''); } catch { /* gömülü sayfada kapalı olabilir */ }
  app.mode = mode;
  mode.enter(...args);
}

/** Moddan çıkılırsa kendiliğinden iptal olan zamanlayıcı */
export function later(ms, fn) {
  const visit = app.visit;
  setTimeout(() => { if (visit === app.visit) fn(); }, ms);
}
