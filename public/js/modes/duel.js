// Aynı bilgisayarda düello: biri çizer, arkadaşı ve robot aynı kartlardan tahmin eder
import { go, later } from '../app.js';
import { $, LEVELS, brain, cards, countdown, dialog, markCard, race, rule, say, seconds, sinceSaid, stamp, timeBar } from '../ui.js';
import { TUNE, beep, sfx } from '../audio.js';
import { BOT } from '../robot.js';
import { beat, earn } from '../progress.js';
import { paper, toGallery, wipe } from '../paper.js';
import { FX } from '../effects.js';
import { guess, inkLength, result, words } from '../brain.js';
import { asQuestion, pick, save, shuffle, store } from '../store.js';
import { taunt } from '../taunts.js';

// shut: robotun gözünü kapattığı süre (sn)
const ROUNDS = [
  { name: 'Serbest çizim', text: 'İstediğin gibi çiz. 35 saniyen var.', t: 35, shut: 10 },
  { name: 'Tek çizgi', text: 'Kalemi kaldırınca çizim biter. 30 saniyen var.', t: 30, shut: 9, one: true },
  { name: 'Son 15 saniye', text: 'Sadece 15 saniyen var. Hızlı ol!', t: 15, shut: 5 },
];
const EASY = 48; // listenin başındaki, çizmesi kolay kelimeler
const SURE = 0.8, HOLD = 1200;
let g;

function round() {
  const r = ROUNDS[g.i], pool = shuffle(Array.from({ length: EASY }, (_, i) => i).filter(i => !g.used.includes(i)));
  Object.assign(g, { r, phase: 'word', word: pool[0], options: shuffle(pool.slice(0, 8)), humanNo: new Set(), botNo: new Set(), humanLock: 0, botLock: 0, lead: -1, since: 0, slip: Math.random() < LEVELS[save.level].wobble * 0.3 });
  g.used.push(g.word);
  $('clear').hidden = $('smoke').hidden = true;
  wipe(); cards([]); brain(); rule(''); timeBar(0);
  dialog(`Tur ${g.i + 1}: ${r.name}`, `${r.text} Tahmin edecek kişi arkasını dönsün, kelime çıkacak.`, 'Arkasını döndü, göster', () =>
    dialog(words[g.word].ad, 'Bunu çiz. Harf ve rakam yazmak yasak! Arkadaşın kartlara dokunarak ya da 1-8 tuşlarıyla tahmin edecek.', 'Ezberledim, başla', begin, true), true);
}

function begin() {
  cards(g.options.map(i => words[i].ad));
  say('Arkadaşın kartları okusun. Ben bakmıyorum!', 'hide');
  countdown(5, () => {
    const now = performance.now();
    g.end = now + g.r.t * 1000;
    g.open = now + g.r.shut * 1000;
    g.awake = false;
    g.phase = 'play';
    $('clear').hidden = Boolean(g.r.one);
    $('smoke').hidden = false;
    say(`Çiz! ${g.r.shut} saniye daha gözüm kapalı.`);
    beep(...TUNE.go);
  });
}

function finish(winner) {
  g.phase = 'over';
  paper.pen = null;
  $('clear').hidden = $('smoke').hidden = true;
  const name = words[g.word].ad;
  if (winner === 'human') {
    g.humans++; save.humans++; toGallery(name); FX.party(); beat(); earn(10); stamp('İNSANLIK!', 'human', 1700);
    BOT.crash(g.i === ROUNDS.length - 1 && g.humans > g.bots);
    say(taunt('broken'), 'lose'); beep(...TUNE.win);
  } else if (winner === 'bot') {
    g.bots++; save.bots++; stamp('ÇİZBOT!', 'bot', 1700);
    say(`${name}! ${taunt('ahead')}`, 'win'); beep(...TUNE.lose);
  } else { say(taunt('drawer'), 'idle'); beep(220); }
  g.options.forEach((o, k) => markCard(k, o === g.word ? 'right' : 'wrong'));
  if (winner) result(winner === 'bot');
  store();
  race(g.humans, g.bots);
  later(winner === 'human' ? 3400 : 2200, () => {
    const text = `İnsanlar ${g.humans}, Çizbot ${g.bots}. Kelime: ${name}.`;
    if (++g.i < ROUNDS.length) return dialog({ human: 'İnsanlar bildi!', bot: 'Çizbot bildi!' }[winner] ?? 'Süre bitti', text, 'Sonraki tur', round, true);
    dialog(g.humans > g.bots ? 'İnsanlık kazandı!' : g.humans < g.bots ? 'Çizbot kazandı!' : 'Berabere!', text, 'Tekrar oyna', () => go(duel), true);
  });
}

function look(now) {
  if (inkLength(paper.strokes) < 350) return;
  const focus = Math.min(1, (now - g.open) / ((LEVELS[save.level].duel * g.r.t) / 35));
  const list = guess(g.options.filter(i => !g.botNo.has(i)), focus, now), [top, p] = list[0];
  brain([['Eminlik', p]]); // kelimeyi göstermek kopya olurdu
  if (top !== g.lead) { g.lead = top; g.since = now; }
  if (now < g.botLock) return;
  // Çizen durduysa ve robot yeterince eminse söyler; hiç durmazsa daha uzun bekler
  if (p > SURE && now - g.since > (paper.pen ? 3500 : HOLD) && (paper.pen || now - paper.lift > 900)) {
    let said = top;
    if (g.slip && list.length > 1) { g.slip = false; said = list[1][0]; }
    if (said === g.word) return finish('bot');
    g.botNo.add(said);
    g.botLock = now + 3500;
    g.lead = -1;
    say(`${words[said].ad} dedim, yanlışmış! Kandırdın beni.`, 'lose');
    beep(...TUNE.bad);
  } else if (sinceSaid() > 2000) {
    say(p > 0.6 ? 'Buldum sayılır...' : pick([`Hmm... ${asQuestion(words[top].ad)}`, 'Bunu bilerek mi böyle çizdin?', 'Arkadaşın da anlamıyor bence.']), 'think');
  }
}

export const duel = {
  name: 'duel',
  enter() { g = { i: 0, humans: 0, bots: 0, used: [], phase: 'word' }; race(0, 0); round(); },
  canDraw: () => g.phase === 'play' && !(g.r.one && paper.strokes.length && !paper.pen),
  onSmoke() {
    if (g.phase !== 'play') return;
    const now = performance.now();
    $('smoke').hidden = true;
    g.botLock = Math.max(now, g.open) + 6000;
    g.lead = -1;
    FX.smoke(BOT.spot());
    sfx.smoke();
    say('Öhö öhö! Hiçbir şey göremiyorum!', 'lose');
  },
  onClear: () => { if (g.phase === 'play') wipe(); },
  choose(i) {
    const now = performance.now(), w = g.options?.[i];
    if (g.phase !== 'play' || w === undefined || now < g.humanLock || g.humanNo.has(w) || !paper.strokes.length) return;
    if (w === g.word) return finish('human');
    g.humanNo.add(w);
    g.humanLock = now + 2000;
    markCard(i, 'wrong');
    say(taunt('wrong'));
    beep(180);
  },
  frame(now) {
    if (g.phase !== 'play') return;
    const left = g.end - now;
    timeBar(left / (g.r.t * 1000));
    rule(`${g.r.name}, ${seconds(left)}`);
    if (left <= 0) return finish(null);
    if (now < g.open) return;
    if (!g.awake) { g.awake = true; say('Gözümü açtım! Bakalım ne çizmişsin.', 'think'); beep(520, 700); }
    if (paper.strokes.length && now - (g.last ?? 0) > 130) { g.last = now; look(now); }
  },
};
