// Aklındakini çiz: oyun bir kelime önerir ya da oyuncu kendi aklındakini çizer; robot sorar ve tahmin eder.
import { go, later } from '../app.js';
import { $, LEVELS, brain, cards, dealCards, dialog, race, rule, say, sinceSaid, stamp } from '../ui.js';
import { TUNE, beep, buzz } from '../audio.js';
import { badge, beat, earn } from '../progress.js';
import { paper, toGallery, wipe } from '../paper.js';
import { FX } from '../effects.js';
import { BOT } from '../robot.js';
import { blurt, guess, inkLength, looksLikeMe, result, words } from '../brain.js';
import { DULL } from '../core/words.js';
import { asQuestion, pick, save, store } from '../store.js';
import { taunt } from '../taunts.js';

const TRIES = 4;
const CLUES = [['h', 'Bir hayvan mı?'], ['y', 'Yenir mi, içilir mi?'], ['t', 'Bir taşıt mı?']];
let g; // turun durumu

function offer() {
  g.phase = 'offer';
  $('done').hidden = $('clear').hidden = true;
  g.word = pick(words.map((_, i) => i).filter(i => i !== g.word && !DULL.has(words[i].ad)));
  rule('Ne çizeceksin?');
  say(pick(['Önerimi beğenmezsen değiştir ya da aklından bir şey tut.', 'Seçim senin. Ben bakmıyorum!', 'İstersen beni çiz. Şey... öylesine dedim.']), 'hide');
  cards([`${words[g.word].ad} çiz`, 'Başka kelime öner', 'Kendi aklımdakini çizeceğim'], 'wide');
  dealCards();
}

function drawing(own) {
  if (own) g.word = null;
  g.phase = 'draw';
  $('done').hidden = $('clear').hidden = false;
  rule(own ? 'Aklındakini çiz' : `Kelimen: ${words[g.word].ad}`);
  cards(own ? [] : ['Vazgeçtim, kelimeyi değiştir'], 'wide');
  say(own ? 'Aklından bir şey tut, söyleme! Sadece çiz.' : 'Çiz bakalım. Kelimeyi görmedim, söz!', 'idle');
}

/** Çizilen kendisiyse anlar: çizilirken utanır, kalem durunca heyecanla sorar */
function notice(now) {
  if (g.notMe || g.blushed || paper.pen || g.saw === paper.rev || now - paper.lift < 450) return;
  g.saw = paper.rev;
  if (inkLength(paper.strokes) < 700 || looksLikeMe(paper.strokes) < 0.97) return;
  g.blushed = true;
  shy();
}
function shy() {
  say(taunt('shy'), 'shy');
  FX.hearts(BOT.spot(), 5);
  beep(...TUNE.shy);
}
function isItMe() {
  g.phase = 'me';
  $('done').hidden = $('clear').hidden = true;
  shy();
  rule('Çizbot heyecanlandı');
  cards(['Evet, seni çizdim!', 'Hayır, bu sen değilsin'], 'wide');
}
function loved() {
  g.phase = 'over';
  cards([]);
  rule('');
  say(taunt('loved'), 'love');
  FX.hearts(BOT.spot(), 22);
  beep(...TUNE.love);
  buzz(40, 60, 40);
  toGallery('Çizbot');
  badge('portre');
  earn(15);
  later(4200, () => dialog('Çizbot sana bayıldı!', 'Kendi resmini tanıdı. Çizimin koleksiyonuna eklendi.', 'Bir daha çiz', () => go(mind), true));
}

function think() {
  g.phase = 'think';
  g.t0 = performance.now();
  $('done').hidden = $('clear').hidden = true;
  cards([]);
  rule(`Çizbot düşünüyor, ${g.tries + 1}. tahmin`);
  BOT.mood('think');
}

function propose(i) {
  g.guess = i;
  g.phase = 'answer';
  say(`${g.tries === TRIES - 1 ? 'Son hakkım! ' : ''}Bu ${asQuestion(words[i].ad)}`, 'idle');
  rule(`Tahmin ${g.tries + 1}/${TRIES}. Dürüst ol!`);
  cards(['Evet, bildin!', 'Hayır, bilemedin'], 'wide');
  beep(520, 660);
}

function wrong() {
  if (g.guess === g.word) { // önerilen kelimede hile yapılamaz
    say(`Hey! Kelimen ${words[g.word].ad} değil miydi? Dürüst ol!`, 'win');
    return later(1500, () => over(true));
  }
  g.no.add(g.guess);
  if (++g.tries >= TRIES) return over(false);
  if (g.only || g.clue >= CLUES.length) { say('Tüh! Tekrar bakayım.'); return think(); }
  g.phase = 'clue';
  say(`Tüh! O zaman bir ipucu: ${CLUES[g.clue][1]}`, 'think');
  rule('Çizbot ipucu istiyor');
  cards(['Evet', 'Hayır'], 'wide');
  beep(300);
}

function over(robotWon) {
  g.phase = 'over';
  cards([]);
  rule('');
  if (robotWon) {
    save.bots++;
    stamp('ÇİZBOT!', 'bot', 1700);
    earn(4);
    say(pick([`${words[g.guess].ad}! Aklını okudum.`, `${words[g.guess].ad}! Bu kadar mı zordu?`, `${words[g.guess].ad}! İnsan aklı çok basit.`]), 'win');
    beep(...TUNE.win);
  } else {
    save.humans++;
    stamp('İNSAN!', 'human', 1700);
    beat();
    badge('kapali');
    earn(15);
    toGallery(g.word === null ? 'Çizbot bilemedi' : words[g.word].ad);
    BOT.crash(true);
    say(taunt('broken'), 'lose');
    beep(...TUNE.lose);
    FX.party();
  }
  result(robotWon);
  store();
  race(save.humans, save.bots);
  later(robotWon ? 2200 : 3600, () => dialog(robotWon ? 'Çizbot bildi!' : 'Robotu yendin!',
    robotWon ? `${words[g.guess].ad}, ${g.tries + 1}. tahminde. Daha zor bir şey çizebilir misin?` : `${TRIES} tahminde bilemedi. Çizimin koleksiyonuna eklendi.`,
    'Bir daha çiz', () => go(mind), true));
}

export const mind = {
  name: 'mind',
  enter(own = false) {
    g = { word: null, no: new Set(), tries: 0, clue: 0, only: '', not: '' };
    wipe();
    race(save.humans, save.bots);
    own ? drawing(true) : offer();
  },
  canDraw: () => g.phase === 'draw',
  onClear() { wipe(); if (g.blushed) { g.blushed = false; BOT.mood('idle'); } },
  finish() {
    if (g.phase !== 'draw') return;
    paper.pen = null;
    if (inkLength(paper.strokes) < 200) return say('Bu kadarı çok az, biraz daha çiz.');
    !g.notMe && looksLikeMe(paper.strokes) > 0.9 ? isItMe() : think();
  },
  choose(i) {
    if (g.phase === 'offer') { if (i === 1) offer(); else drawing(i === 2); }
    else if (g.phase === 'draw' && g.word !== null) { wipe(); offer(); }
    else if (g.phase === 'me') {
      if (!i) return loved();
      g.notMe = true;
      say(taunt('notme'), 'lose');
      cards([]);
      g.phase = 'wait';
      later(1500, think);
    }
    else if (g.phase === 'answer') { i ? wrong() : over(true); }
    else if (g.phase === 'clue') {
      const kind = CLUES[g.clue++][0];
      i ? (g.not += kind) : (g.only = kind);
      think();
    }
  },
  frame(now) {
    if (g.phase === 'draw') notice(now);
    if (g.phase !== 'think' || now - (g.last ?? 0) < 130) return;
    g.last = now;
    const ids = words.map((_, i) => i).filter(i => !g.no.has(i) && !g.not.includes(words[i].tur) && (!g.only || words[i].tur === g.only));
    const focus = Math.min(1, (now - g.t0) / (LEVELS[save.level].mind * (g.tries ? 0.6 : 1)));
    const list = guess(ids, focus, now);
    brain(list.slice(0, 4).map(([i, p]) => [words[i].ad, p]));
    // Emin değilse ağzından ikinci, üçüncü tahmini kaçabilir; son hakkında dikkatlidir
    if (focus === 1) propose(blurt(list, g.tries === TRIES - 1 ? 0.3 : LEVELS[save.level].wobble));
    else if (sinceSaid() > 1700) say(pick(['Hmm...', 'Dur, söyleme!', 'Bir saniye...', 'Çok ilginç bir çizim.', 'Beynim ısınıyor...']));
  },
};
