// Giriş noktası: girdileri açık olan moda iletir ve ekran döngüsünü çalıştırır
import { app, go } from './app.js';
import { $, LEVELS, beep, cards, gaze, say, tally, toggleSound } from './ui.js';
import { listen } from './paper.js';
import { loadBrain, ready } from './brain.js';
import { save, store } from './store.js';
import { home } from './modes/home.js';
import { mind } from './modes/mind.js';
import { quiz } from './modes/quiz.js';
import { duel } from './modes/duel.js';
import { online } from './modes/online.js';

const IDLE_MS = 90_000; // sergide: bu kadar süre dokunan olmazsa başa dön
app.home = home;

// Çizimi tanıyan modlar model yüklenmeden açılmaz
const needsBrain = (mode, ...args) => (ready() ? go(mode, ...args) : say('Beynimi yüklüyorum, bir saniye...'));

listen({
  canDraw: () => app.mode.canDraw?.() ?? false,
  onStart: () => { if (app.mode === home) needsBrain(mind, true); },
  onInk: (p, fresh) => app.mode.onInk?.(p, fresh),
});
$('mind').onclick = () => needsBrain(mind);
$('quiz').onclick = () => go(quiz);
$('duel').onclick = () => needsBrain(duel);
$('online').onclick = () => go(online);
$('quit').onclick = $('dHome').onclick = () => go(home);
$('dialog').oncancel = e => { e.preventDefault(); go(home); };
$('done').onclick = () => app.mode.finish?.();
$('clear').onclick = () => app.mode.onClear?.();
$('level').onclick = () => { save.level = (save.level + 1) % LEVELS.length; store(); tally(); };
$('sound').onclick = e => {
  const on = toggleSound();
  e.target.textContent = on ? 'Ses açık' : 'Ses kapalı';
  e.target.setAttribute('aria-pressed', on);
};
$('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())
  ?.catch(() => say('Tam ekran için F11 tuşuna bas.'));

$('cards').onclick = e => { const b = e.target.closest('button'); if (b) app.mode.choose?.(Number(b.dataset.i)); };
addEventListener('keydown', e => {
  if (/^[1-8]$/.test(e.key) && !e.repeat && !document.querySelector('dialog[open]')) app.mode.choose?.(e.key - 1);
});
for (const type of ['pointerdown', 'pointermove', 'keydown']) addEventListener(type, () => { app.idle = performance.now(); });
addEventListener('pointermove', e => { if (app.mode === mind || app.mode === duel) gaze(e.clientX, e.clientY); });

(function loop(now) {
  requestAnimationFrame(loop);
  if (now - app.idle > IDLE_MS && app.mode !== home && app.mode !== online) go(home);
  app.mode?.frame?.(now);
})(performance.now());

go(home);
loadBrain().catch(() => say('Beynimi yükleyemedim. Sayfayı yenile.', 'lose'));
const code = new URLSearchParams(location.search).get('oda');
if (/^\d{4}$/.test(code ?? '')) go(online, code);
