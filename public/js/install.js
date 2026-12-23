// Oyunu telefona yükleme: Android'de tarayıcının kendi yükleme penceresi, iPhone'da adım adım anlatım
import { $ } from './ui.js';
import { save, store } from './store.js';

const APK = 'https://github.com/eco-polarislogs/-CizBot-/releases/latest/download/cizbot.apk';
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
  $('apk').hidden = apple;
  $('apk').href = APK;
  $('installer').showModal();
}
$('offerOk').onclick = $('installBtn').onclick = install;
$('offerNo').onclick = () => { save.noInstall = true; store(); offerInstall(); };
