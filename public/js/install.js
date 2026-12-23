// Oyunu telefona yükleme: Android'de tarayıcının kendi yükleme penceresi, iPhone'da adım adım anlatım
import { $ } from './ui.js';
import { link } from './link.js';
import { save, store } from './store.js';

const phone = matchMedia('(pointer:coarse)').matches, apple = /iPhone|iPad/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
const installed = () => Boolean(globalThis.Capacitor) || navigator.standalone === true || ['standalone', 'fullscreen'].some(m => matchMedia(`(display-mode:${m})`).matches && !document.fullscreenElement);
let ask = null;

addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; offerInstall(); });
addEventListener('appinstalled', () => { ask = null; save.noInstall = true; store(); offerInstall(); });

/** Menüdeki ince şerit: en az bir oyun oynayan ve henüz yüklemeyen telefonda görünür */
export function offerInstall() {
  const can = phone && !installed();
  $('installRow').hidden = !can;
  $('offer').hidden = !can || save.noInstall || !(save.xp > 0);
}

async function install() {
  if (ask) {
    const box = ask;
    ask = null;
    box.prompt();
    if ((await box.userChoice).outcome === 'accepted') return;
  }
  const steps = apple
    ? ['Safari\'de alttaki <b>Paylaş</b> düğmesine dokun', '<b>Ana Ekrana Ekle</b> seçeneğini bul', '<b>Ekle</b> de. Çizbot artık ana ekranında!']
    : ['Tarayıcının <b>⋮</b> menüsünü aç', '<b>Ana ekrana ekle</b> ya da <b>Uygulamayı yükle</b> seçeneğine dokun', '<b>Yükle</b> de. Çizbot artık ana ekranında!'];
  $('installSteps').innerHTML = steps.map((s, i) => `<li><b>${i + 1}</b><span>${s}</span></li>`).join('');
  $('apk').hidden = true;
  $('installer').showModal();
  if (apple) return;
  const url = await fetch(link.url('/api/apk')).then(r => r.json()).then(r => r.url, () => null);
  if (url) { $('apk').href = url; $('apk').hidden = false; }
}
$('offerOk').onclick = $('installBtn').onclick = install;
$('offerNo').onclick = () => { save.noInstall = true; store(); offerInstall(); };
