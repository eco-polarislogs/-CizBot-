import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Room, RULES } from '../server/room.js';

const words = Array.from({ length: 40 }, (_, i) => ({ ad: `kelime${i}`, tur: i % 2 ? 'h' : 'e' }));

/** İki kişilik oda; robotun aklındaki kelime `mind` ile ayarlanır */
function setup({ level = 0, chance = 0.99, onRound } = {}) {
  const out = {}, mind = { word: -1 };
  const net = { words, classify: () => words.map((_, i) => (i === mind.word ? 20 : 0)) };
  const room = new Room('1234', net, (id, event, data) => (out[id] ??= []).push([event, data]), 0, { onRound, random: () => chance });
  room.level = level;
  room.join('a', 'Ayşe');
  room.join('b', 'Bora');
  const state = id => out[id].filter(e => e[0] === 'state').at(-1)[1];
  const wait = ms => { for (const stop = room.now + ms; room.now < stop;) room.tick(room.now + 100); };
  return { room, mind, out, state, wait };
}
const line = Array.from({ length: 20 }, (_, i) => [i * 30, 100]);
function toDraw(g) {
  g.room.start('a');
  g.room.choose('a', 1);
  g.wait(RULES.readyMs);
  assert.equal(g.room.phase, 'draw');
}

test('kelimeyi yalnızca çizen kişi görür', () => {
  const g = setup();
  toDraw(g);
  assert.equal(g.state('a').word, words[g.room.word].ad);
  assert.equal(g.state('b').word, null);
  assert.equal(g.state('b').cards.length, RULES.cards);
  assert.ok(g.state('b').cards.includes(g.state('a').word));
  assert.deepEqual(g.state('b').choices, []);
});

test('robottan önce bilen ek puan alır, robota son şans kalır', () => {
  let bots = -1;
  const g = setup({ onRound: r => { bots = r.bots; } });
  toDraw(g);
  g.mind.word = g.room.word;
  g.room.draw('a', { p: line, new: true });
  g.room.guess('b', g.room.cards.indexOf(g.room.word));
  assert.equal(g.room.phase, 'draw');
  assert.equal(g.state('a').last, true);
  assert.equal(g.room.players.get('b').score, 100 + RULES.firstGain);
  assert.equal(g.room.players.get('a').score, 30);
  g.wait(RULES.lastMs);
  assert.equal(g.room.phase, 'reveal');
  assert.equal(g.room.robot.score, RULES.lateGain);
  assert.equal(bots, 0); // geç bilen robot, insanlık skorundan pay almaz
});

test('robot son şansında yanılırsa ne sandığı görünür', () => {
  const g = setup();
  toDraw(g);
  g.mind.word = g.room.cards.find(c => c !== g.room.word);
  g.room.draw('a', { p: line, new: true });
  g.room.guess('b', g.room.cards.indexOf(g.room.word));
  g.wait(RULES.lastMs);
  assert.equal(g.room.robot.done, false);
  assert.ok(g.room.why.includes(words[g.mind.word].ad));
});

test('robot, çizim başladıktan sonra makul sürede bilir', () => {
  for (const level of [0, 1, 2]) {
    const g = setup({ level });
    toDraw(g);
    g.mind.word = g.room.word;
    g.wait(4000); // çizen kişi biraz düşündü
    g.room.draw('a', { p: line, new: true });
    g.wait(RULES.robotTempo[level] * RULES.robotAim[level] * (1 + RULES.robotLuck) + 1500);
    assert.equal(g.room.robot.done, true);
  }
});

test('yanlış tahmin kısa süre kilitler', () => {
  const g = setup();
  toDraw(g);
  g.room.draw('a', { p: line, new: true });
  const right = g.room.cards.indexOf(g.room.word);
  g.room.guess('b', (right + 1) % RULES.cards);
  g.room.guess('b', right);
  assert.equal(g.room.phase, 'draw');
  g.wait(RULES.wrongLockMs + 100);
  g.room.guess('b', right);
  assert.equal(g.room.players.get('b').done, true);
});

test('çizen tahmin edemez, tahmin eden çizemez, bozuk veri yok sayılır', () => {
  const g = setup();
  toDraw(g);
  g.room.draw('b', { p: line, new: true });
  assert.equal(g.room.strokes.length, 0);
  g.room.draw('a', { p: [['x', 1], [1], null, [Infinity, 2]], new: true });
  assert.equal(g.room.strokes.length, 0);
  g.room.draw('a', { p: [[9999, -5]], new: true });
  assert.deepEqual(g.room.strokes, [[[800, 0]]]);
  g.room.guess('a', g.room.cards.indexOf(g.room.word));
  assert.equal(g.room.phase, 'draw');
});

test('robot gözü kapalıyken tahmin etmez, sonra bilir ama kelimeyi söylemez', () => {
  const g = setup();
  toDraw(g);
  g.mind.word = g.room.word;
  g.room.draw('a', { p: line, new: true });
  g.wait(g.room.robot.goal * 0.3 - 200);
  assert.equal(g.room.robot.done, false);
  g.wait(g.room.robot.goal + 2000);
  assert.equal(g.room.robot.done, true);
  assert.ok(g.room.robot.score > 0);
  assert.equal(g.room.phase, 'draw');
  assert.equal(g.state('b').word, null);
});

test('oyun herkes ikişer kez çizince biter, sıra değişir', () => {
  const g = setup(), drawers = [];
  g.room.start('a');
  while (g.room.phase !== 'end') {
    if (g.room.phase === 'choose' && drawers.length < g.room.round) drawers.push(g.room.drawer);
    g.room.tick(g.room.now + 500);
  }
  assert.deepEqual(drawers, ['a', 'b', 'a', 'b']);
});

test('oyuncu çıkınca oda lobiye döner, yeni oda sahibi seçilir', () => {
  const g = setup();
  toDraw(g);
  g.room.leave('a');
  assert.equal(g.room.phase, 'lobby');
  assert.equal(g.room.host, 'b');
  g.room.start('b');
  assert.equal(g.room.phase, 'lobby');
});

test('aynı adlar ayrılır, dolu odaya girilmez', () => {
  const { room } = setup();
  room.join('c', 'Bora');
  assert.equal(room.players.get('c').name, 'Bora 2');
  for (const id of 'defgh') room.join(id, id);
  assert.equal(room.join('i', 'Fazla'), 'Bu oda dolu.');
});

test('robot bildiği halde bazen yanlış kelime söyler', () => {
  const g = setup({ chance: 0.01 });
  toDraw(g);
  g.mind.word = g.room.word;
  g.room.draw('a', { p: line, new: true });
  g.wait(g.room.robot.goal + 1500);
  assert.ok(g.out.b.some(e => e[0] === 'news' && e[1].kind === 'robotWrong'));
});

test('sis bombası robotu durdurur, turda bir kez atılır', () => {
  const g = setup({ level: 2 });
  toDraw(g);
  g.mind.word = g.room.word;
  g.room.draw('a', { p: line, new: true });
  g.wait(g.room.robot.goal * 0.3);
  g.room.smoke('b');
  assert.equal(g.room.smoked, false);
  g.room.smoke('a');
  const until = g.room.robot.stun;
  g.wait(3000);
  g.room.smoke('a');
  assert.equal(g.room.robot.stun, until);
  assert.equal(g.room.robot.done, false);
});

test('robot kartları karıştırınca kapanan kartlar doğru kalır', () => {
  const g = setup({ level: 2 });
  toDraw(g);
  g.room.draw('a', { p: line, new: true });
  const wrong = g.room.cards.findIndex(c => c !== g.room.word), name = words[g.room.cards[wrong]].ad;
  g.room.guess('b', wrong);
  g.wait(29_000);
  assert.ok(g.out.b.some(e => e[0] === 'news' && e[1].kind === 'trick'));
  const s = g.state('b');
  assert.equal(s.cards[s.tried[0]], name);
});

test('yazı yazma bildirimi turu iptal eder ve puanları geri alır', () => {
  let counted = 0;
  const g = setup({ onRound: () => counted++ });
  g.room.join('c', 'Can');
  g.room.join('d', 'Derya');
  toDraw(g);
  g.room.draw('a', { p: line, new: true });
  g.room.guess('b', g.room.cards.indexOf(g.room.word));
  assert.ok(g.room.players.get('b').score > 0);
  g.room.flag('a');
  g.room.flag('c');
  assert.equal(g.room.phase, 'draw');
  g.room.flag('d');
  assert.equal(g.room.phase, 'reveal');
  assert.deepEqual([...g.room.players.values()].map(p => p.score), [0, 0, 0, 0]);
  assert.equal(counted, 0);
});

test('bağlantısı kopan oyuncu yerine döner, dönmezse çıkarılır', () => {
  const g = setup();
  toDraw(g);
  g.room.draw('a', { p: line, new: true, c: 2 });
  g.room.drop('b');
  g.wait(5000);
  assert.ok(g.room.back('b'));
  assert.deepEqual(g.out.b.at(-1), ['sheet', { strokes: [line], inks: [2] }]);
  g.room.drop('b');
  g.wait(RULES.awayMs + 200);
  assert.equal(g.room.players.has('b'), false);
  assert.equal(g.room.phase, 'lobby');
});

test('hiç çizmeyenin turu geçilir', () => {
  const g = setup();
  toDraw(g);
  g.wait(RULES.noInkMs + 200);
  assert.equal(g.room.phase, 'reveal');
});

test('robot temposunu insanın hızına göre ayarlar', () => {
  const g = setup({ chance: 0.5 });
  toDraw(g);
  const start = g.room.robot.tempo;
  g.room.draw('a', { p: line, new: true });
  g.wait(2000);
  g.room.guess('b', g.room.cards.indexOf(g.room.word)); // hızlı insan
  const fast = g.room.robot.tempo;
  assert.ok(fast < start / 2 + 1000);
  while (g.room.phase !== 'choose') g.wait(100);
  g.room.choose('b', 0);
  g.wait(RULES.readyMs);
  g.mind.word = g.room.word;
  g.room.draw('b', { p: line, new: true });
  g.wait(20_000); // yavaş insan: robot önce bilir ve sonraki tur için gevşer
  assert.equal(g.room.robot.done, true);
  assert.ok(g.room.robot.tempo > fast);
});
