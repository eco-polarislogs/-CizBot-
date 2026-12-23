// Ekrandaki ortak parçalar: konuşma balonu, kartlar, pencere, ses, skor, müze
import { app, later } from './app.js';
import { BOT } from './robot.js';
import { save } from './store.js';

export const $ = id => document.getElementById(id);
export const LEVELS = [
  { name: 'Kolay', mind: 7000, duel: 20000 },
  { name: 'Orta', mind: 4800, duel: 13000 },
  { name: 'Zor', mind: 2500, duel: 6500 },
]; // robotun odaklanma süreleri (ms)

let spoke = 0, soundOn = true, audio;
export const sinceSaid = () => performance.now() - spoke;
export function say(text, mood) {
  $('say').textContent = text;
  if (mood) BOT.mood(mood);
  BOT.talk();
  spoke = performance.now();
}

export function toggleSound() { return (soundOn = !soundOn); }
export function beep(...notes) {
  if (!soundOn) return;
  try {
    audio ??= new AudioContext();
    notes.forEach((hz, i) => {
      const osc = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime + i * 0.11;
      osc.type = 'triangle';
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  } catch { /* ses yoksa oyun sessiz devam eder */ }
}
export const TUNE = { win: [523, 659, 784], lose: [330, 262, 196], go: [440, 660], bad: [200, 140] };

/** Numaralı kartları dizer. look: '' | 'wide' */
export function cards(labels, look = '') {
  const box = $('cards');
  box.hidden = !labels.length;
  box.className = look || (labels.length > 4 ? 'eight' : '');
  box.replaceChildren(...labels.map((text, i) => {
    const b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('span');
    n.textContent = i + 1;
    s.textContent = text;
    b.dataset.i = i;
    b.style.animationDelay = `${i * 0.13}s`;
    b.append(n, s);
    return b;
  }));
}
export const markCard = (i, look) => $('cards').children[i]?.classList.add(look);

/** Kartlar tek tek açılır, herkes okusun diye geri sayılır, sonra oyun başlar */
export function countdown(seconds, done, title = 'Kartları oku!') {
  $('count').hidden = false;
  $('count').firstElementChild.textContent = title;
  $('cards').classList.add('deal');
  (function step(n) {
    if (!n) { $('count').hidden = true; $('cards').classList.remove('deal'); return done?.(); }
    $('count').lastElementChild.textContent = n;
    beep(380);
    later(850, () => step(n - 1));
  })(seconds);
}

export const rule = text => { $('rule').textContent = text; };
export const timeBar = ratio => { $('time').style.width = `${Math.max(0, Math.min(1, ratio)) * 100}%`; };
export const seconds = ms => `${Math.max(0, Math.ceil(ms / 1000))} sn`;

let onOk = null;
/** Oyun penceresi. home: "Ana sayfa" düğmesi görünsün mü */
export function dialog(title, text, ok, fn, home = false) {
  $('dTitle').textContent = title;
  $('dText').textContent = text;
  $('dOk').textContent = ok;
  $('dHome').hidden = !home;
  onOk = fn;
  if (!$('dialog').open) $('dialog').showModal();
  $('dOk').focus();
}
$('dOk').onclick = () => { $('dialog').close(); onOk?.(); };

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

export function tally() {
  $('humans').textContent = save.humans;
  $('bots').textContent = save.bots;
  $('level').textContent = `Çizbot: ${LEVELS[save.level].name}`;
}

/** Robotun bakacağı ekran noktası */
export function gaze(x, y) {
  const r = $('bot').getBoundingClientRect(), clamp = v => Math.max(-1, Math.min(1, v));
  BOT.look(clamp(((x - r.left - r.width / 2) / innerWidth) * 1.8), clamp((-(y - r.top - r.height * 0.4) / innerHeight) * 1.8));
}

/** Yeni moda geçerken her şeyi temiz hale getirir */
app.reset = () => {
  $('dialog').close();
  for (const id of ['done', 'clear', 'points', 'count', 'board']) $(id).hidden = true;
  $('quit').hidden = false;
  $('modes').hidden = true;
  document.body.className = 'busy';
  cards([]);
  brain();
  rule('');
  timeBar(0);
};
