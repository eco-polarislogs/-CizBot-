// Giriş noktası: yükleme ekranı, girdiler, ayarlar ve ekran döngüsü
import { app, go } from './app.js';
import { $, LEVELS, cards, gaze, say, tally, toast } from './ui.js';
import { gallery, listen, palette } from './paper.js';
import { loadBrain, ready } from './brain.js';
import { buzz, musicSwitch, sfx, unlock } from './audio.js';
import { levelOf, showCollection } from './progress.js';
import { address, connect, link } from './link.js';
import { save, store } from './store.js';
import { buildArena } from './arena.js';
import { explain, newVisitor } from './guide.js';
import { home } from './modes/home.js';
import { clash } from './modes/clash.js';
import { mind } from './modes/mind.js';
import { quiz } from './modes/quiz.js';
import { duel } from './modes/duel.js';
import { booth } from './modes/booth.js';
import { online, pending } from './modes/online.js';

const IDLE_MS = 120_000; // bu kadar süre dokunan olmazsa menüye dön (sergi için)
const query = new URLSearchParams(location.search);
app.home = home;
buildArena($('arena'));

listen({
  canDraw: () => app.mode?.canDraw?.() ?? false,
  onStart: () => { if (app.mode === home && ready()) go(mind, true); },
  onInk: (p, fresh) => app.mode.onInk?.(p, fresh),
});
for (const [id, mode] of Object.entries({ clash, mind, quiz, duel, online })) $(id).onclick = () => { if (ready()) { enterFull(); explain(id, () => go(mode)); } };
$('quit').onclick = $('dHome').onclick = () => go(home);
$('dialog').oncancel = e => { e.preventDefault(); go(home); };
$('done').onclick = () => app.mode.finish?.();
$('clear').onclick = () => app.mode.onClear?.();
$('smoke').onclick = () => app.mode.onSmoke?.();
$('flag').onclick = () => app.mode.onFlag?.();
$('cards').onclick = e => { const b = e.target.closest('button'); if (b) app.mode.choose?.(Number(b.dataset.i)); };

// ---- Ayarlar ----
const root = document.documentElement, touch = matchMedia('(pointer:coarse)').matches;
const isFull = () => Boolean(document.fullscreenElement);
/** Telefonda ilk oyunla birlikte tam ekrana geçer */
function enterFull() { if (touch && !isFull()) { app.fullAt = performance.now(); root.requestFullscreen?.().catch(() => { app.fullAt = -1e9; }); } }
function options() {
  $('level').replaceChildren(...LEVELS.map((l, i) => {
    const b = document.createElement('button');
    b.textContent = l.name;
    b.setAttribute('aria-pressed', i === save.level);
    b.onclick = () => { save.level = i; save.form = 0; store(); options(); };
    return b;
  }));
  for (const [id, on] of [['music', save.music], ['sound', save.sound], ['buzz', save.buzz], ['full', isFull()]]) {
    $(id).setAttribute('aria-checked', on);
    $(id).textContent = on ? 'Açık' : 'Kapalı';
  }
}
$('settings').onclick = () => { options(); $('options').showModal(); };
for (const id of ['music', 'sound', 'buzz']) $(id).onclick = () => { save[id] = !save[id]; store(); options(); if (id === 'music') musicSwitch(); if (id === 'buzz') buzz(60); };
$('full').onclick = () => (isFull() ? document.exitFullscreen() : root.requestFullscreen?.())?.then(options).catch(() => {});
document.addEventListener('fullscreenchange', options);
$('buzzRow').hidden = !touch || !navigator.vibrate;
$('fullRow').hidden = !document.fullscreenEnabled;
$('boothOpen').hidden = touch;
$('boothOpen').onclick = () => go(booth);
$('collection').onclick = () => { showCollection(); gallery(); $('trophies').showModal(); };
$('invite').onclick = () => $('phone').showModal();
/** QR kodları her yere yerleştirir: menü, büyük pencere ve sergi ekranı */
async function invitation() {
  const a = link.up && !touch ? await address() : null;
  $('invite').hidden = !a;
  if (!a) return;
  for (const id of ['inviteQr', 'phoneQr', 'boothQr']) $(id).src = a.qr;
  for (const id of ['phoneUrl', 'boothUrl']) $(id).textContent = a.base.replace(/^https?:\/\//, '');
  for (const el of document.querySelectorAll('.wifi')) el.hidden = !a.wifi;
  if (a.wifi) {
    for (const el of document.querySelectorAll('.wifiQr')) el.src = a.wifi.qr;
    for (const el of document.querySelectorAll('.wifiName')) el.textContent = a.wifi.ad;
  }
  $('phoneTitle').textContent = a.wifi ? '2. Oyunu aç' : 'Oyunu aç';
  $('boothTitle').textContent = a.wifi ? '2. Oyuna gir' : 'Telefonunla katıl';
  const how = !a.yerel ? 'Kameranı aç, kodu okut.' : a.wifi ? `Önce ${a.wifi.ad} ağına bağlan, sonra kodu okut.` : 'Bu bilgisayarla aynı Wi-Fi\'ye bağlan, kodu okut.';
  for (const el of document.querySelectorAll('.how')) el.textContent = how;
}
for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();

// ---- Girdiler ----
addEventListener('pointerdown', e => { unlock(); if (e.target.closest?.('button')) sfx.tap(); }, true);
addEventListener('keydown', e => {
  unlock();
  const open = document.querySelector('dialog[open]');
  if (/^[1-8]$/.test(e.key) && !e.repeat && !open) app.mode?.choose?.(e.key - 1);
  if (e.key === 'Escape' && !open && app.mode !== home) go(home);
});
for (const type of ['pointerdown', 'pointermove', 'keydown']) addEventListener(type, () => { app.idle = performance.now(); });
addEventListener('pointermove', e => { if (app.mode === mind || app.mode === duel) gaze(e.clientX, e.clientY); });
addEventListener('popstate', () => { if (app.mode !== home) go(home); });
// Gerçek oyun gibi: sağ tık menüsü, sürükleme ve yakınlaştırma yok
for (const type of ['contextmenu', 'dragstart', 'gesturestart']) addEventListener(type, e => { if (!e.target.closest?.('input')) e.preventDefault(); });

link.on('world', () => { app.mode?.onWorld?.(); if (app.mode === home) tally(); });
link.on('up', invitation);
link.on('down', () => { $('invite').hidden = true; if (app.mode === home) tally(); });

(function loop(now) {
  requestAnimationFrame(loop);
  if (now - app.idle > IDLE_MS) {
    app.idle = now;
    newVisitor();
    if (app.mode === home) for (const d of document.querySelectorAll('dialog[open]')) d.close();
    else if (![online, booth].includes(app.mode)) go(home);
  }
  app.mode?.frame?.(now);
  const draws = Boolean(app.mode?.canDraw?.());
  if ($('palette').hidden === draws) { if (draws) palette(); $('palette').hidden = !draws; }
})(performance.now());

// ---- Açılış ----
const fill = $('bar').firstElementChild;
async function start() {
  try {
    await Promise.all([loadBrain(p => { fill.style.width = `${Math.min(100, p * 100)}%`; }), Promise.race([connect(), new Promise(ok => setTimeout(ok, 2500))]), document.fonts.ready]);
  } catch {
    $('bootText').textContent = 'Çizbot uyanamadı. Bağlantını kontrol edip tekrar aç.';
    return;
  }
  fill.style.width = '100%';
  $('rank').textContent = `Seviye ${levelOf(save.xp)}`;
  // Sayfa yüklenirken bağlantı kurulmuş olsun diye kısa süre beklenir
  for (let i = 0; i < 20 && link.socket && !link.up; i++) await new Promise(ok => setTimeout(ok, 100));
  document.body.classList.remove('booting');
  const code = query.get('oda'), back = pending();
  try { if (code) history.replaceState(null, '', location.pathname); } catch { /* gömülü sayfa */ }
  go(home);
  if (query.has('ekran')) go(booth);
  else if (back && link.up) go(online, '', back);
  else if (/^\d{4}$/.test(code ?? '')) go(online, code);
}
start();

// Kurulu uygulama gibi çevrimdışı açılabilsin
if ('serviceWorker' in navigator && isSecureContext && !globalThis.Capacitor && self === top) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
