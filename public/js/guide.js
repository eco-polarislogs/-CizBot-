// İlk kez oynayana üç adımda anlatım. Sergi bilgisayarında her yeni ziyaretçi için yeniden gösterilir.
import { $, levels } from './ui.js';
import { save, store } from './store.js';

const keys = matchMedia('(pointer:coarse)').matches ? 'Karta dokun' : 'Karta tıkla ya da 1-4 tuşuna bas';
const icon = body => `<svg viewBox="0 0 120 80">${body}</svg>`;
const STEPS = {
  clash: ['Robottan önce bil!', [
    [icon('<rect x="8" y="16" width="46" height="21" rx="6" fill="#ffcf33"/><rect x="66" y="16" width="46" height="21" rx="6" fill="#ff85a8"/><rect x="8" y="45" width="46" height="21" rx="6" fill="#36e0a6"/><rect x="66" y="45" width="46" height="21" rx="6" fill="#56c7ff"/>'), 'Kartları oku', 'Cevap bunlardan biri'],
    [icon('<rect x="18" y="6" width="84" height="68" rx="9" fill="#fff" stroke="#c9d6ea" stroke-width="3"/><path d="M36 52L60 24L74 40" fill="none" stroke="#f0286a" stroke-width="6"/><path d="M78 45L84 52" stroke="#f0286a" stroke-width="6" stroke-dasharray="1 9"/>'), 'Çizimi izle', 'Yavaş yavaş ortaya çıkar'],
    [icon('<circle cx="60" cy="42" r="30" fill="#ffcf33"/><path d="M63 18L46 46h12l-3 20 19-28H62z" fill="#f0286a"/>'), 'Önce sen bas', keys],
  ], '3 canın var. Yanlış kart ya da geç kalmak bir can götürür.'],
  mind: ['Çizbot aklını okusun', [
    [icon('<circle cx="60" cy="34" r="25" fill="#fff" stroke="#c9d6ea" stroke-width="3"/><circle cx="34" cy="64" r="6" fill="#fff"/><path d="M60 22l3.600 8 8.600.8-6.500 5.700 2 8.500-7.700-4.500-7.700 4.500 2-8.500-6.500-5.700 8.600-.8z" fill="#ffcf33"/>'), 'Aklından tut', 'Ya da önerilen kelimeyi seç'],
    [icon('<rect x="18" y="6" width="84" height="68" rx="9" fill="#fff" stroke="#c9d6ea" stroke-width="3"/><path d="M36 56q12-34 24-14t24-14" fill="none" stroke="#1769d8" stroke-width="6"/>'), 'Çiz ve bitir', 'Harf ve rakam yazmak yok'],
    [icon('<rect x="8" y="24" width="46" height="32" rx="9" fill="#36e0a6"/><path d="M22 40l7 7 13-14" fill="none" stroke="#fff" stroke-width="6"/><rect x="66" y="24" width="46" height="32" rx="9" fill="#ff85a8"/><path d="M82 33l14 14M96 33l-14 14" fill="none" stroke="#fff" stroke-width="6"/>'), 'Dürüst cevapla', 'Bildi mi, bilemedi mi?'],
  ], 'Çizbot 4 tahminde bilemezse insanlık kazanır.'],
};
const shared = !matchMedia('(pointer:coarse)').matches; // sergi bilgisayarı: kalıcı hatırlama yok
const seen = new Set(shared ? [] : save.guides);
export const newVisitor = () => { if (shared) { seen.clear(); save.level = 1; save.form = 0; store(); } };

/** Zorluk seçtirir ve başlatır. İlk kez oynayana önce kuralları da gösterir */
export function explain(name, start) {
  if (name === 'quiz' || name === 'online') return start(); // burada robot tahmin etmez ya da zorluk odada seçilir
  const g = seen.has(name) ? null : STEPS[name], [title, steps, foot] = g ?? ['Zorluk seç', [], ''];
  $('gTitle').textContent = title;
  $('gSteps').innerHTML = steps.map(([art, head, text], i) => `<li>${art.replace(/(\d)\.(\d)00/g, '$1.$2')}<b>${i + 1}. ${head}</b><span>${text}</span></li>`).join('');
  $('gFoot').textContent = foot;
  $('gAsk').hidden = !g;
  levels($('gLevels'), save.level, i => {
    if (i !== save.level) { save.level = i; save.form = 0; }
    seen.add(name);
    if (!shared) save.guides = [...seen];
    store();
    $('guide').close();
    start();
  });
  $('guide').showModal();
  $('gLevels').children[save.level].focus();
}
$('guide').onclick = e => { if (e.target === $('guide')) $('guide').close(); }; // dışarı dokununca vazgeç
