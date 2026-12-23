// Ekrandaki ortak parçalar: konuşma balonu, kartlar, pencere, skor çubuğu, damga
import { app, later } from './app.js';
import { BOT } from './robot.js';
import { beep, buzz, sfx } from './audio.js';
import { link } from './link.js';
import { save } from './store.js';

export const $ = id => document.getElementById(id);
// Robotun odaklanma süreleri (ms) ve şaşırma payı (0: hep en iyi tahminini söyler)
export const LEVELS = [
  { name: 'Kolay', note: 'Uykulu robot', mind: 6500, duel: 20000, wobble: 1.5 },
  { name: 'Orta', note: 'Başa baş', mind: 4500, duel: 13000, wobble: 0.9 },
  { name: 'Zor', note: 'Acımaz!', mind: 2500, duel: 6500, wobble: 0.35 },
];

/** Üç büyük zorluk düğmesi. locked: yalnızca gösterir (odayı başkası kurdu) */
export function levels(box, now, choose, locked = false) {
  box.replaceChildren(...LEVELS.map((l, i) => {
    const b = document.createElement('button'), name = document.createElement('strong'), note = document.createElement('small');
    name.textContent = l.name;
    note.textContent = l.note;
    b.append(name, note);
    b.setAttribute('aria-pressed', i === now);
    b.disabled = locked;
    b.onclick = () => choose(i);
    return b;
  }));
}

let spoke = 0;
export const sinceSaid = () => performance.now() - spoke;
export function say(text, mood) {
  $('say').textContent = text;
  if (mood) BOT.mood(mood);
  BOT.talk();
  spoke = performance.now();
}

/** Numaralı kartları dizer. look: '' | 'wide' */
export function cards(labels, look = '') {
  const box = $('cards');
  box.hidden = !labels.length;
  box.className = look || (labels.length > 6 ? 'eight' : labels.length > 4 ? 'six' : '');
  box.replaceChildren(...labels.map((text, i) => {
    const b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('span');
    n.textContent = i + 1;
    s.textContent = text;
    b.dataset.i = i;
    b.style.animationDelay = `${i * 0.08}s`;
    b.append(n, s);
    return b;
  }));
}
export const markCard = (i, look) => $('cards').children[i]?.classList.add(look);
export function dealCards() {
  $('cards').classList.add('deal');
  [...$('cards').children].forEach((_, i) => setTimeout(sfx.card, i * 80));
  setTimeout(() => $('cards').classList.remove('deal'), 1200);
}

/** Kartlar açılır, herkes okusun diye geri sayılır, sonra oyun başlar */
export function countdown(seconds, done, title = 'Kartları oku!') {
  // Tam ekrana yeni geçildiyse tarayıcının uyarısı birkaç saniye alttaki kartları örter
  if (performance.now() - (app.fullAt ?? -1e9) < 3000) seconds += 3;
  $('count').hidden = false;
  $('count').firstElementChild.textContent = title;
  dealCards();
  (function step(n) {
    if (!n) { $('count').hidden = true; return done?.(); }
    $('count').lastElementChild.textContent = n;
    beep(380);
    later(850, () => step(n - 1));
  })(seconds);
}

/** Kâğıdın üstüne vurulan büyük yazı: "İNSAN!", "ÇİZBOT!" */
export function stamp(text, side = '', ms = 1100) {
  const el = $('stamp');
  el.hidden = true;
  void el.offsetWidth; // canlandırmayı baştan başlat
  el.textContent = text;
  el.className = side;
  el.hidden = false;
  sfx.stamp();
  buzz(side === 'bot' ? 120 : 40);
  later(ms, () => { el.hidden = true; });
}

export const rule = text => { $('rule').textContent = text; };
export function timeBar(ratio) {
  $('time').style.width = `${Math.max(0, Math.min(1, ratio)) * 100}%`;
  $('time').classList.toggle('low', ratio > 0 && ratio < 0.25);
}
export const seconds = ms => `${Math.max(0, Math.ceil(ms / 1000))} sn`;

let onOk = null;
/** Oyun penceresi. home: "Ana menü" düğmesi, big: ortadaki dev sayı */
export function dialog(title, text, ok, fn, home = false, big = '') {
  $('dTitle').textContent = title;
  $('dText').textContent = text;
  $('dBig').textContent = big;
  $('dBig').hidden = big === '';
  $('dOk').textContent = ok;
  $('dHome').hidden = !home;
  onOk = fn;
  if (!$('dialog').open) $('dialog').showModal();
  $('dOk').focus();
}
$('dOk').onclick = () => { $('dialog').close(); onOk?.(); };

const queue = [];
/** Üstten inen kısa bildirim; art arda gelenler sıraya girer */
export function toast(text) {
  queue.push(text);
  if (queue.length > 1) return;
  (function next() {
    if (!queue.length) return;
    $('toast').textContent = queue[0];
    $('toast').classList.add('on');
    setTimeout(() => { $('toast').classList.remove('on'); setTimeout(() => { queue.shift(); next(); }, 450); }, 2100);
  })();
}

$('brain').innerHTML = '<div hidden><u></u><span></span><span></span></div>'.repeat(4);
/** Robotun aklındaki ilk dört tahmin: [ad, olasılık] */
export function brain(list = []) {
  [...$('brain').children].forEach((row, i) => {
    const x = list[i];
    row.hidden = !x;
    if (!x) return;
    row.children[0].style.width = `${x[1] * 100}%`;
    row.children[1].textContent = x[0];
    row.children[2].textContent = `%${Math.round(x[1] * 100)}`;
  });
}

/** İnsanlık - Çizbot çubuğu. Arka plandaki sınır da aynı orana kayar */
export function race(humans, bots) {
  const total = humans + bots, share = total ? 50 + ((humans - bots) / (total + 6)) * 42 : 50;
  $('humans').textContent = humans.toLocaleString('tr');
  $('bots').textContent = bots.toLocaleString('tr');
  $('race').setAttribute('aria-label', `İnsanlık ${humans}, Çizbot ${bots}`);
  document.documentElement.style.setProperty('--split', Math.max(16, Math.min(84, share)).toFixed(1));
}
/** Menüde herkesin ortak skoru; sunucu yoksa bu cihazın skoru */
export function tally() {
  if (link.up && link.world) race(link.world.humans, link.world.bots);
  else race(save.humans, save.bots);
}

/** Robotun bakacağı ekran noktası */
export function gaze(x, y) {
  const [bx, by] = BOT.spot(), clamp = v => Math.max(-1, Math.min(1, v));
  BOT.look(clamp(((x - bx) / innerWidth) * 1.8), clamp((-(y - by) / innerHeight) * 1.8));
}

app.wipe = () => {
  $('wipe').classList.remove('go');
  void $('wipe').offsetWidth;
  $('wipe').classList.add('go');
};
/** Yeni moda geçerken her şeyi temiz hale getirir */
app.reset = () => {
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  for (const id of ['done', 'clear', 'smoke', 'flag', 'points', 'count', 'board', 'hearts', 'emotes', 'stamp', 'booth', 'modes']) $(id).hidden = true;
  $('quit').hidden = false;
  document.body.className = 'busy';
  BOT.skin(0);
  cards([]);
  brain();
  rule('');
  timeBar(0);
};
