// Çizbot çiziyor: robot çizer, oyuncu bilir
import { go, later } from '../app.js';
import { $, cards, countdown, dialog, gaze, markCard, race, rule, say, seconds, sinceSaid, stamp, timeBar } from '../ui.js';
import { TUNE, beep, sfx } from '../audio.js';
import { badge, beat, earn } from '../progress.js';
import { artColor, paintArt, wipe } from '../paper.js';
import { DRAWINGS, trace } from '../drawings.js';
import { FX } from '../effects.js';
import { pick, save, shuffle, store } from '../store.js';
import { BOT } from '../robot.js';
import { taunt } from '../taunts.js';

// level: çizimin zorluğu. up: ters, fade: silinen mürekkep, spin: dönen kâğıt, dark: fener
const ROUNDS = [
  { name: 'Isınma', level: 1, t: 12 },
  { name: 'Usta işi', level: 2, t: 13 },
  { name: 'Ters çizim', level: 2, t: 13, up: true },
  { name: 'Büyük resim', level: 3, t: 15 },
  { name: 'Silinen mürekkep', level: 2, t: 13, fade: true },
  { name: 'Dönen kâğıt', level: 3, t: 15, spin: true },
  { name: 'Fener', level: 3, t: 17, dark: true },
  { name: 'Dönüyor ve siliniyor', level: 3, t: 17, spin: true, fade: true },
];
let g;

// Son görülen çizimler yeniden gelmez; o seviyede yeni çizim kalmadıysa en eskiler döner
function deal(level) {
  const all = DRAWINGS.filter(d => d[1] === level), old = name => save.seen.indexOf(name);
  const fresh = all.filter(d => old(d[0]) < 0);
  const d = fresh.length ? pick(fresh) : pick(all.sort((a, b) => old(b[0]) - old(a[0])).slice(0, 4));
  save.seen = [d[0], ...save.seen.filter(n => n !== d[0])].slice(0, 45);
  return d;
}

const points = () => { $('points').textContent = `${g.score} puan${g.streak > 1 ? `, seri x${Math.min(g.streak, 4)}` : ''}`; };

function ask() {
  const r = ROUNDS[g.i], [name, , decoys, parts] = deal(r.level);
  Object.assign(g, { r, name, art: trace(parts), color: artColor(), t0: 0, over: false, options: shuffle([name, ...decoys.split(',')]) });
  store();
  wipe();
  timeBar(0);
  rule(`${g.i + 1}/${ROUNDS.length} ${r.name}`);
  points();
  document.body.classList.toggle('dark', Boolean(r.dark));
  cards(g.options);
  say(g.i ? `Sıradaki: ${r.name}. Önce kartları oku!` : 'Önce kartları oku. Birini çizeceğim!', 'idle');
  countdown(g.i ? 3 : 4, () => {
    g.t0 = performance.now();
    beep(...TUNE.go);
    say(r.dark ? 'Işıklar söndü! Fenerle ara.' : pick(['Bunu bilemezsin.', 'Başladım! Ne çiziyorum?', 'İyi bak!']));
  });
}

function answer(i) {
  if (!g.t0 || g.over) return;
  g.over = true;
  document.body.classList.remove('dark');
  const left = Math.max(0, 1 - (performance.now() - g.t0) / 1000 / g.r.t);
  g.options.forEach((o, k) => markCard(k, o === g.name ? 'right' : 'wrong'));
  if (g.options[i] === g.name) {
    g.good++;
    g.streak++;
    const gain = Math.round(20 + left * 80) * Math.min(g.streak, 4);
    g.score += gain;
    save.humans++;
    g.humans++;
    beat();
    earn(5);
    if (g.r.dark) badge('karanlik');
    stamp(g.streak > 2 ? `SERİ x${g.streak}` : 'BİLDİN!', 'human');
    BOT.crash(g.streak % 3 === 0);
    say(`${g.name}, doğru! ${taunt('broken')}`, 'lose');
    beep(...TUNE.win);
    if (g.streak > 2) FX.party();
  } else {
    g.streak = 0;
    save.bots++;
    g.bots++;
    stamp(i === null ? 'SÜRE BİTTİ' : 'OLMADI!', 'bot');
    say(`${taunt(i === null ? 'nobody' : 'wrong')} Cevap: ${g.name}.`, 'win');
    sfx.hurt();
  }
  points();
  store();
  race(g.humans, g.bots);
  paintArt(g.art, { finished: true, color: g.color });
  later(g.streak && g.streak % 3 === 0 ? 3500 : 2600, () => (++g.i < ROUNDS.length ? ask() : end()));
}

function end() {
  const record = g.score > save.best;
  if (record) { save.best = g.score; store(); FX.party(); }
  dialog(record ? 'Yeni rekor!' : g.good > 4 ? 'Robotu yendin!' : 'Çizbot kazandı!',
    `${ROUNDS.length} çizimden ${g.good} doğru. Rekor: ${save.best}.`, 'Tekrar oyna', () => go(quiz), true, g.score);
}

export const quiz = {
  name: 'quiz',
  enter() {
    g = { i: 0, score: 0, streak: 0, good: 0, humans: 0, bots: 0 };
    race(0, 0);
    wipe();
    dialog('Çizbot çiziyor', `${ROUNDS.length} çizim, her birinde yeni bir numara. Ne kadar erken bilirsen o kadar çok puan. Kartına dokun ya da 1-4 tuşlarına bas.`, 'Başla', () => {
      $('points').hidden = false;
      ask();
    }, true);
  },
  leave() { document.body.classList.remove('dark'); },
  choose: i => { if (i < g.options?.length) answer(i); },
  frame(now) {
    if (!g.t0 || g.over) return;
    const { r } = g, t = (now - g.t0) / 1000, part = Math.min(1, t / (r.t * 0.8));
    const angle = (r.up ? Math.PI : 0) + (r.spin ? t * 0.8 : 0);
    const tip = paintArt(g.art, { part, tail: r.fade ? 0.28 : 0, angle, zoom: r.spin ? 0.8 : 1, dark: r.dark, color: g.color });
    timeBar(1 - t / r.t);
    rule(`${g.i + 1}/${ROUNDS.length} ${r.name}, ${seconds((r.t - t) * 1000)}`);
    if (tip && part < 1) { gaze(...tip); if (!r.dark && Math.random() < 0.4) FX.spark(...tip); }
    if (sinceSaid() > 3400) say(pick(['Hâlâ bilemedin mi?', 'Az kaldı, puan eriyor!', 'Bunu da mı bilemiyorsun?', 'Sanatıma hayran kaldın, değil mi?', `Belki de ${pick(g.options).toLocaleLowerCase('tr')} çiziyorum...`]));
    if (t >= r.t) answer(null);
  },
};
