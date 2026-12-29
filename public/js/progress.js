// İlerleme: deneyim puanı, seviye, açılan kalemler ve rozetler
import { save, store } from './store.js';
import { $, toast } from './ui.js';
import { sfx } from './audio.js';

export const PENS = [
  { id: 'klasik', name: 'Klasik', at: 1, colors: ['#1f5bff', '#8a35ff', '#f0287d', '#00916e'] },
  { id: 'neon', name: 'Neon', at: 2, colors: ['#ff1f8f', '#c400ff', '#2a5bff'], glow: true },
  { id: 'deniz', name: 'Deniz', at: 3, colors: ['#003a8c', '#0087c9', '#00a88f'] },
  { id: 'orman', name: 'Orman', at: 4, colors: ['#0b6b3a', '#4b9c1d', '#0f7f6d'] },
  { id: 'seker', name: 'Şeker', at: 6, colors: ['#ff4f9a', '#ff86b8', '#a052ff'], dash: true },
  { id: 'gokkusagi', name: 'Gökkuşağı', at: 8, colors: ['#e3173e', '#d98a00', '#1c9c3c', '#1769e0', '#8a2be2'] },
  { id: 'altin', name: 'Altın', at: 10, colors: ['#8a5a00', '#d9a400', '#a86f00'], glow: true },
];
const BADGES = [
  ['ilk', 'İlk zafer', 'Çizbot\'u bir kez yen'],
  ['on', 'Baş belası', 'Çizbot\'u 10 kez yen'],
  ['elli', 'İnsanlığın umudu', 'Çizbot\'u 50 kez yen'],
  ['seri', 'Alev aldı', 'Kapışma\'da 5 çizimi üst üste bil'],
  ['surum', 'Sürüm avcısı', 'Kapışma\'da Çizbot v4.0\'ı gör'],
  ['kapali', 'Kapalı kutu', 'Aklındakini 4 tahminde bildirme'],
  ['karanlik', 'Gece görüşü', 'Fener turunda doğru bil'],
  ['portre', 'Çizbot\'un kalbi', 'Çizbot\'un resmini çiz'],
  ['takim', 'Takım oyuncusu', 'Online odada bir oyun bitir'],
];
const need = level => 60 * (level - 1) ** 2;
export const levelOf = xp => Math.floor(Math.sqrt(xp / 60)) + 1;
export const pen = () => PENS.find(p => p.id === save.pen && levelOf(save.xp) >= p.at) ?? PENS[0];

export function earn(xp) {
  const before = levelOf(save.xp);
  save.xp += xp;
  const now = levelOf(save.xp);
  store();
  $('rank').textContent = `Seviye ${now}`;
  if (now > before) {
    const opened = PENS.find(p => p.at > before && p.at <= now);
    toast(opened ? `Seviye ${now}! Yeni kalem: ${opened.name}` : `Seviye ${now}!`);
    sfx.level();
  }
}
export function badge(id) {
  if (save.badges.includes(id)) return;
  save.badges.push(id);
  store();
  toast(`Rozet: ${BADGES.find(b => b[0] === id)[1]}`);
  sfx.level();
}
/** Çizbot yenildi (herhangi bir modda) */
export function beat() {
  save.beaten++;
  badge('ilk');
  if (save.beaten >= 10) badge('on');
  if (save.beaten >= 50) badge('elli');
}

export function showCollection() {
  const level = levelOf(save.xp), from = need(level), to = need(level + 1), [name, bar, text] = $('xp').children;
  name.textContent = `Seviye ${level}`;
  bar.firstElementChild.style.width = `${((save.xp - from) / (to - from)) * 100}%`;
  text.textContent = `${save.xp - from}/${to - from}`;
  $('pens').replaceChildren(...PENS.map(p => {
    const b = document.createElement('button'), line = document.createElement('i');
    b.disabled = level < p.at;
    b.setAttribute('aria-pressed', pen().id === p.id);
    line.style.background = `linear-gradient(90deg,${p.colors})`;
    b.append(line, b.disabled ? `Seviye ${p.at}` : p.name);
    b.onclick = () => { save.pen = p.id; store(); showCollection(); };
    return b;
  }));
  $('badges').replaceChildren(...BADGES.map(([id, title, how]) => {
    const d = document.createElement('div'), s = document.createElement('strong');
    d.className = save.badges.includes(id) ? 'won' : '';
    s.textContent = title;
    d.append(s, how);
    return d;
  }));
}
