// KAPIŞMA: insan ve robot aynı çizimi aynı anda izler, önce bilen kazanır.
// Robot hile yapmaz: yalnızca o ana kadar açılan çizgileri ya da noktaları görür.
import { app, go, later } from '../app.js';
import { $, LEVELS, brain, cards, countdown, dealCards, dialog, gaze, markCard, race, rule, say, seconds, sinceSaid, stamp, timeBar, toast } from '../ui.js';
import { artColor, artSoFar, paintArt, paintDots, wipe } from '../paper.js';
import { DRAWINGS, trace } from '../drawings.js';
import { FX } from '../effects.js';
import { BOT } from '../robot.js';
import { TUNE, beep, buzz, sfx, tension } from '../audio.js';
import { doodles, focusRead, result, seeImage, seeStrokes, words } from '../brain.js';
import { badge, beat, earn } from '../progress.js';
import { link } from '../link.js';
import { pick, save, shuffle, store } from '../store.js';
import { taunt } from '../taunts.js';

const STAGE = 5; // kaç çizimde bir yeni sürüm
let g;

const hearts = () => {
  $('hearts').innerHTML = Array.from({ length: 3 }, (_, i) => `<svg viewBox="0 0 24 24" class="${i < g.lives ? '' : 'lost'}"><path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z"/></svg>`).join('');
  $('hearts').setAttribute('aria-label', `${g.lives} can`);
};
const points = () => { $('points').textContent = g.streak > 1 ? `${g.score} x${Math.min(g.streak, 5)}` : g.score; };
const version = () => Math.floor(g.i / STAGE) + 1;

function deck() {
  const known = new Map(words.map((w, i) => [w.ad, i]));
  // Yalnızca robotun da bildiği kelimeler sorulur ki yarış adil olsun
  g.arts = shuffle(DRAWINGS.filter(d => known.has(d[0])).map(d => ({ word: known.get(d[0]), parts: d[3], level: d[1] })));
  g.dots = shuffle([...doodles]);
}

function round() {
  const v = version(), dots = g.i % 2 === 1;
  if (!g.arts.length || !g.dots.length) deck();
  const q = dots ? g.dots.pop() : g.arts.splice(Math.max(0, g.arts.findIndex(a => (v < 2 ? a.level < 3 : true))), 1)[0];
  const kind = words[q.word].tur, others = shuffle(words.map((_, i) => i).filter(i => i !== q.word));
  const size = v >= 3 ? 6 : 4, near = others.filter(i => words[i].tur === kind).slice(0, Math.min(size - 1, v));
  const options = shuffle([q.word, ...near, ...others.filter(i => !near.includes(i)).slice(0, size - 1 - near.length)]);
  const level = LEVELS[save.level], push = v + save.level * 1.5;
  Object.assign(g, {
    q, dots, options, over: false, t0: 0, last: 0, logits: null, lead: -1, since: 0, stun: 0, no: new Set(), bar: 0,
    time: Math.max(6500, 11000 - v * 550),
    art: dots ? null : trace(q.parts), color: artColor(),
    // Açılma sırası baştan karıştırılır; robot da oyuncu da aynı noktaları görür
    order: dots ? shuffle(Array.from({ length: 784 }, (_, i) => i)) : null, shown: new Uint8Array(784), open: 0,
    sure: Math.max(0.55, 0.86 - push * 0.035), hold: Math.max(350, 1000 - push * 90),
    earliest: Math.max(0.2, 0.46 - push * 0.03 - Math.min(3, g.streak) * 0.02 + Math.max(0, save.form) * 0.02 + (g.lives === 1 ? 0.05 : 0)),
    slip: Math.random() < level.wobble * 0.32 - v * 0.02,
  });
  wipe();
  brain();
  timeBar(1);
  document.body.classList.toggle('dark', dots);
  rule(`${g.i + 1}. çizim, ${dots ? 'nokta nokta' : 'çizgi çizgi'}`);
  cards(options.map(i => words[i].ad));
  BOT.mood('idle');
  if (g.i === 0) { g.time = 14000; g.earliest = 0.62; g.slip = false; } // ilk çizim ısınma: robot bekler
  const start = () => { g.t0 = performance.now(); beep(...TUNE.go); };
  if (g.i === 0) { say('Bu ilk çizim ısınma. Sonra acımam!', 'angry'); countdown(3, start, 'Kartları oku!'); }
  else {
    $('count').hidden = false;
    $('count').firstElementChild.textContent = dots ? 'Nokta nokta!' : 'Çizgi çizgi!';
    $('count').lastElementChild.textContent = '';
    dealCards();
    later(size === 6 ? 2300 : 1700, () => { $('count').hidden = true; start(); });
  }
}

function end(winner, line) {
  g.over = true;
  const answer = words[g.q.word].ad;
  g.options.forEach((o, k) => markCard(k, o === g.q.word ? 'right' : 'wrong'));
  document.body.classList.remove('dark');
  if (g.dots) { document.body.classList.add('dark'); paintDots(g.q.image, g.shown, true); } else paintArt(g.art, { finished: true, color: g.color });
  if (winner === 'human') {
    const left = Math.max(0, 1 - (performance.now() - g.t0) / g.time), r = $('canvas').getBoundingClientRect();
    g.streak++;
    g.humans++;
    g.score += Math.round(20 + left * 60) * Math.min(g.streak, 5);
    save.humans++;
    beat();
    stamp(g.streak > 2 ? `SERİ x${g.streak}` : pick(['İNSAN!', 'HIZLISIN!', 'SÜPER!']), 'human');
    BOT.crash(g.streak % 3 === 0); // üst üste üçüncüde tamamen dağılır
    say(line ?? (g.streak % 3 === 0 || Math.random() < 0.6 ? taunt('broken') : `${answer}... tam söyleyecektim!`), 'lose');
    beep(...TUNE.win);
    FX.burst(r.left + r.width / 2, r.top + r.height / 2);
    if (g.streak === 5) { badge('seri'); FX.party(); }
    earn(6 + Math.min(g.streak, 5));
  } else {
    g.streak = 0;
    g.lives--;
    g.bots++;
    save.bots++;
    stamp(winner === 'time' ? 'SÜRE BİTTİ' : 'ÇİZBOT!', 'bot');
    say(line ?? `${answer}! ${taunt('ahead')}`, 'win');
    sfx.hurt();
  }
  store();
  hearts();
  points();
  race(g.humans, g.bots);
  later(winner === 'human' ? (g.streak % 3 === 0 ? 3400 : 2300) : 2300, () => {
    if (g.lives <= 0) return finish();
    g.i++;
    g.i % STAGE ? round() : upgrade();
  });
}

function upgrade() {
  const v = version();
  if (g.lives < 3) { g.lives++; toast('+1 can kazandın'); }
  hearts();
  BOT.skin(v - 1);
  document.body.classList.remove('dark');
  wipe();
  cards([]);
  stamp(`ÇİZBOT v${v}.0`, 'bot', 2200);
  say(v === 3 ? 'Güncellendim! Artık 6 kart var.' : `Güncellendim! ${taunt('back')}`, 'angry');
  sfx.level();
  buzz(60, 60, 60);
  if (v === 4) badge('surum');
  later(2400, round);
}

async function finish() {
  const record = g.score > save.clash;
  if (record) { save.clash = g.score; FX.party(); }
  result(g.bots > g.humans);
  store();
  tension(false);
  const visit = app.visit;
  const sent = link.up ? await link.ask('result', { humans: g.humans, bots: g.bots, score: g.score, name: save.name }) : null;
  if (visit !== app.visit) return;
  if (sent?.name && !save.name) { save.name = sent.name; store(); }
  dialog(record && g.score ? 'Yeni rekor!' : 'Çizbot kazandı!',
    `${g.humans} çizimde Çizbot'tan hızlıydın, v${version()}.0 sürümüne ulaştın.${sent?.rank ? ` Bugünün ${sent.rank}. sırasındasın, ${sent.name}!` : ` Rekorun: ${save.clash}.`}`,
    'Rövanş!', () => go(clash), true, g.score);
}

/** Robotun gözü: açılan kısma bakar, yeterince eminse söyler */
function robot(now, part) {
  if (now - g.last < 160 || now < g.stun) return;
  g.last = now;
  if (g.dots) g.logits = seeImage(g.q.image.map((v, i) => (g.shown[i] ? v : 0)));
  else { const so = artSoFar(g.art, part); if (so.length) g.logits = seeStrokes(so); }
  if (!g.logits) return;
  const list = focusRead(g.logits, g.options.filter(i => !g.no.has(i)), Math.min(1, 0.35 + part), now), [top, p] = list[0];
  brain([['Eminlik', p]]); // kelimeyi göstermek kopya olurdu
  if (top !== g.lead) { g.lead = top; g.since = now; }
  const forced = part >= 1 && now - g.t0 > g.time * 0.93;
  if (!forced && (now - g.t0 < g.time * g.earliest || p < g.sure || now - g.since < g.hold)) {
    if (sinceSaid() > 2600) say(p > 0.5 ? 'Buluyorum...' : pick(['Hmm...', 'Bu ne şimdi?', 'Devrelerim ısındı!']), 'think');
    return;
  }
  let said = top;
  if (g.slip && list.length > 1) { g.slip = false; said = list[1][0]; }
  if (said === g.q.word) { markCard(g.options.indexOf(said), 'robot'); return end('bot'); }
  g.no.add(said);
  g.stun = now + 2400;
  g.lead = -1;
  markCard(g.options.indexOf(said), 'wrong');
  say(`${words[said].ad}! ...Değil mi? Olamaz!`, 'lose');
  beep(...TUNE.bad);
}

export const clash = {
  name: 'clash',
  enter() {
    g = { i: 0, lives: 3, score: 0, streak: 0, humans: 0, bots: 0, arts: [], dots: [], over: true };
    $('hearts').hidden = $('points').hidden = false;
    hearts();
    points();
    race(0, 0);
    tension(true);
    link.send('run');
    round();
  },
  leave() { document.body.classList.remove('dark'); tension(false); },
  choose(i) {
    if (!g.t0 || g.over || !(i in g.options) || g.no.has(g.options[i])) return;
    if (g.options[i] === g.q.word) return end('human');
    markCard(i, 'wrong');
    end('bot', `${taunt('wrong')} Cevap: ${words[g.q.word].ad}.`);
  },
  frame(now) {
    if (!g.t0 || g.over) return;
    const t = now - g.t0, part = Math.min(1, t / (g.time * 0.78));
    if (g.dots) {
      const upTo = Math.floor(784 * part ** 1.25);
      if (upTo > g.open) { while (g.open < upTo) g.shown[g.order[g.open++]] = 1; paintDots(g.q.image, g.shown); }
    } else {
      const tip = paintArt(g.art, { part, color: g.color });
      if (tip && part < 1) { gaze(...tip); if (Math.random() < 0.35) FX.spark(...tip, [g.color]); }
    }
    timeBar(1 - t / g.time);
    rule(`${g.i + 1}. çizim, ${seconds(g.time - t)}`);
    robot(now, part);
    if (!g.over && t >= g.time) end('time', `${taunt('nobody')} Cevap: ${words[g.q.word].ad}.`);
  },
};
