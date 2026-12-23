// Online oda. Kurallar sunucudadır (server/room.js); burada yalnızca gösterim ve girdi var.
import { app, go, later } from '../app.js';
import { $, brain, cards, levels, dealCards, dialog, gaze, markCard, race, rule, say, seconds, sinceSaid, stamp, timeBar, toast } from '../ui.js';
import { addPoints, paint, paper, wipe } from '../paper.js';
import { TUNE, beep, buzz, sfx } from '../audio.js';
import { FX } from '../effects.js';
import { BOT } from '../robot.js';
import { address, link, waking } from '../link.js';
import { badge, beat, earn } from '../progress.js';
import { pick, save, store } from '../store.js';
import { taunt } from '../taunts.js';

const EMOTES = ['Vay!', 'Haha!', 'Bu ne ya?', 'Süper!', 'Hadi hadi!', 'Kolaydı'];
const SEAT = 'cizbot-koltuk';
let s = null, end = 0, batch = [], fresh = false, lastSent = 0, shownSecond = 0, muttered = -1, nagged = 0, key = '', lost = false;
const active = () => app.mode === online;
const drawing = () => link.up && s?.phase === 'draw' && s.me === s.drawer;
const who = id => s.players.find(p => p.id === id)?.name ?? 'Biri';
const seat = value => { key = value; try { value ? sessionStorage.setItem(SEAT, value) : sessionStorage.removeItem(SEAT); } catch { /* kapalı */ } };

const label = () => { $('join').textContent = $('code').value.trim() ? 'Odaya katıl' : 'Oda aç'; };
$('code').oninput = label;
$('enter').onsubmit = async e => {
  e.preventDefault();
  const name = $('name').value.trim(), code = $('code').value.trim();
  $('error').textContent = '';
  save.name = name;
  store();
  const r = await link.ask(code ? 'join' : 'create', { name, code });
  if (!active()) return;
  if (!r || r.error) { $('error').textContent = r?.error ?? 'Sunucu yanıt vermedi, tekrar dene.'; return; }
  seat(r.key);
  if (!code) link.send('level', save.level);
  const a = await address(r.code);
  $('address').textContent = a ? a.base.replace(/^https?:\/\//, '') : location.host;
  if (a) $('qr').src = a.qr;
};
$('back').onclick = $('leave').onclick = () => go(app.home);
$('lobby').oncancel = e => { e.preventDefault(); go(app.home); };
$('go').onclick = () => link.send('start');
$('emotes').replaceChildren(...EMOTES.map((text, n) => Object.assign(document.createElement('button'), { textContent: text, onclick: () => link.send('emote', n) })));

function board() {
  const rows = [...s.players, { id: 'robot', name: 'Çizbot', ...s.robot }].sort((a, b) => b.score - a.score);
  $('board').hidden = false;
  $('board').replaceChildren(...rows.map(p => {
    const li = document.createElement('li'), name = document.createElement('span'), score = document.createElement('b'), note = document.createElement('small');
    li.className = `${p.id === 'robot' ? 'robot' : p.id === s.me ? 'me' : ''} ${p.away ? 'away' : ''} ${p.id === s.drawer ? 'draws' : p.done ? 'knew' : ''}`;
    note.textContent = p.away ? ' koptu' : p.id === s.drawer ? ' çiziyor' : p.late ? ' geç bildi' : p.done ? ' bildi' : '';
    name.append(p.name, note);
    score.textContent = p.score;
    li.append(name, score);
    return li;
  }));
  race(Math.max(...s.players.map(p => p.score)), s.robot.score);
}

function lobby(changed) {
  $('enter').hidden = true;
  $('room').hidden = false;
  $('roomCode').textContent = s.code;
  const top = [...s.players, { name: 'Çizbot', score: s.robot.score }].sort((a, b) => b.score - a.score), over = s.phase === 'end';
  $('notice').textContent = over ? (top[0].score === top[1].score ? `Berabere! ${top[0].score} puan` : `Kazanan: ${top[0].name}, ${top[0].score} puan!`) : s.notice;
  $('people').replaceChildren(...s.players.map(p => Object.assign(document.createElement('li'), { textContent: p.name + (p.id === s.me ? ' (sen)' : '') + (over ? `, ${p.score}` : '') })));
  levels($('roomLevels'), s.level, i => { save.level = i; store(); link.send('level', i); }, s.me !== s.host);
  const host = s.me === s.host, few = s.players.filter(p => !p.away).length < 2;
  $('go').disabled = !host || few;
  $('go').textContent = !host ? 'Oda sahibi başlatacak' : few ? 'Arkadaşını bekliyoruz' : over ? 'Tekrar oyna' : 'Başlat';
  if (!$('lobby').open) $('lobby').showModal();
  if (over && changed) {
    FX.party();
    beep(...TUNE.win);
    badge('takim');
    const mine = s.players.find(p => p.id === s.me);
    earn(20);
    if (mine?.score > s.robot.score) beat();
  }
}

function render(next) {
  if (!active()) return;
  const before = s;
  s = next;
  document.body.dataset.phase = s.phase;
  end = performance.now() + s.left;
  const changed = before?.phase !== s.phase || before?.round !== s.round, me = s.me === s.drawer;
  if (s.phase === 'lobby' || s.phase === 'end') {
    for (const id of ['board', 'count', 'emotes', 'smoke', 'flag', 'clear']) $(id).hidden = true;
    if (s.phase === 'end' && changed && before) return finale();
    return lobby(changed);
  }
  $('lobby').close();
  board();
  $('emotes').hidden = false;
  $('clear').hidden = !drawing();
  $('smoke').hidden = !drawing() || s.smoked || s.robot.done;
  $('flag').hidden = s.phase !== 'draw' || me || s.last || s.players.some(p => p.id === s.me && p.done);
  // Robot kartları karıştırdıysa dizilim değişir
  const moved = s.phase === 'draw' && !me && before?.cards.join() !== s.cards.join();
  if (changed) {
    muttered = -1;
    nagged = performance.now();
    brain();
    shownSecond = 0;
    $('count').hidden = s.phase !== 'ready';
    if (s.phase === 'choose') {
      wipe();
      cards(me ? s.choices : [], 'wide');
      say(me ? 'Sıra sende. Bir kelime seç, ben bakmıyorum!' : `${who(s.drawer)} kelime seçiyor.`, 'hide');
      if (me) { beep(...TUNE.go); buzz(80); dealCards(); }
    } else if (s.phase === 'ready') {
      cards(me ? [] : s.cards);
      dealCards();
      $('count').firstElementChild.textContent = me ? `Kelimen: ${s.word}` : 'Kartları oku!';
      say(me ? 'Harf ve rakam yazmak yasak!' : 'Birazdan başlıyor. Kartlara iyi bak!', 'hide');
    } else if (s.phase === 'draw') {
      if (!before || moved) cards(me ? [] : s.cards);
      say(me ? `${s.word} çiz! Herkes seni izliyor.` : 'Başladı! Bilince kartına dokun.', 'hide');
      beep(...TUNE.go);
    } else if (s.phase === 'reveal') {
      cards(s.cards);
      s.cards.forEach((c, i) => markCard(i, c === s.word ? 'right' : 'wrong'));
      if (s.word) stamp(s.word, s.robot.done && !s.robot.late ? 'bot' : 'human', 3000);
      const human = s.players.some(p => p.done);
      // Robot hiç bilemediyse dağılır, geç kaldıysa bir parçası kopar, önce bildiyse hava atar
      if (human && !(s.robot.done && !s.robot.late)) BOT.crash(!s.robot.done);
      const first = s.robot.done && !s.robot.late;
      say(`${first || !human ? taunt(human ? 'ahead' : 'nobody') : s.robot.late ? 'Geç kaldım, sayılmaz!' : taunt('broken')} Kelime: ${s.word}.`, first || !human ? 'win' : 'lose');
      beep(...(human ? TUNE.win : TUNE.lose));
      if (human && !s.robot.done) FX.party();
    }
  } else if (moved) { cards(s.cards); dealCards(); }
  if (s.phase === 'draw' && !me) {
    for (const i of s.tried) markCard(i, 'wrong');
    if (s.word) markCard(s.cards.indexOf(s.word), 'right');
  }
}

/** Maç bitti: önce robotun hali görünür, sonra skor penceresi açılır */
function finale() {
  const best = Math.max(...s.players.map(p => p.score)), robotWon = s.robot.score >= best;
  cards([]);
  brain();
  timeBar(0);
  rule('');
  $('stamp').hidden = true;
  stamp(robotWon ? 'ÇİZBOT KAZANDI!' : 'İNSANLIK KAZANDI!', robotWon ? 'bot' : 'human', 3300);
  if (robotWon) say(taunt('champion'), 'win');
  else { BOT.crash(true, 2.8); say(taunt('broken'), 'lose'); FX.party(); beep(...TUNE.win); }
  later(3600, () => { if (s?.phase === 'end') lobby(true); });
}

function news(m) {
  if (!active()) return;
  if (m.kind === 'right') {
    say(m.first ? `Ne?! ${m.name} beni geçti! +${m.gain}` : `${m.name} de bildi! +${m.gain}`, 'lose');
    beep(...TUNE.win);
    if (m.id === s?.me) { stamp(m.first ? 'ROBOTU GEÇTİN!' : 'BİLDİN!', 'human', 1500); buzz(60, 40, 60); }
  } else if (m.kind === 'last') { say('Durun, bitirmeyin! Ben de biliyorum galiba...', 'think'); brain(); beep(300, 360, 430); }
  else if (m.kind === 'wrong') { say(m.name === s?.players.find(p => p.id === s.me)?.name ? taunt('wrong') : `${m.name} yanlış bildi. ${pick(['Hah!', 'Klasik insan.', 'Beklerim.'])}`); beep(180); }
  else if (m.kind === 'robotRight') { nagged = performance.now(); say(`Buldum! ${taunt('ahead')}`, 'win'); brain(); stamp('ÇİZBOT BİLDİ!', 'bot', 1300); buzz(120); beep(...TUNE.lose); }
  else if (m.kind === 'robotWrong') { muttered = -1; say(`${m.word} dedim, yanlışmış!`, 'lose'); beep(...TUNE.bad); }
  else if (m.kind === 'smoke') { say('Öhö öhö! Hiçbir şey göremiyorum!', 'lose'); FX.smoke(BOT.spot()); sfx.smoke(); }
  else if (m.kind === 'trick') { say('Hehe, kartlarınızı karıştırdım!', 'angry'); buzz(40, 40, 40); }
  else if (m.kind === 'flag') toast(`Yazı bildirimi: ${m.votes}/${m.need}`);
}

function follow() { // robot, çizilen yere bakar
  const p = paper.strokes.at(-1)?.at(-1), r = $('canvas').getBoundingClientRect();
  if (p) gaze(r.left + (p[0] / 800) * r.width, r.top + (p[1] / 600) * r.height);
}
function send() {
  while (batch.length) { link.send('ink', { p: batch.splice(0, 200), new: fresh, c: paper.color }); fresh = false; }
}

link.on('state', render);
link.on('news', news);
link.on('ink', m => { if (active() && !drawing()) { addPoints(m.p, m.new, m.c); follow(); } });
link.on('sheet', m => { if (active()) { paper.strokes = m.strokes; paper.inks = m.inks; paper.rev++; paint(); } });
link.on('wipe', () => { if (active()) wipe(); });
// Robot sesli düşünür: herkes ne kadar yaklaştığını görür ama ne düşündüğünü öğrenemez
const MUTTER = [['Gözümü açtım. Bu ne ki?', 'Çiz çiz, izliyorum...'], ['Bir şeye benziyor...', 'Hmm, ipucu yakaladım!'], ['Dilimin ucunda!', 'Çabuk olun, buluyorum!']];
link.on('robot', m => {
  if (!active() || s?.phase !== 'draw' || s.last || s.robot.done) return;
  brain([['Eminlik', m.sure / 100]]);
  const step = m.sure > 50 ? 2 : m.sure > 28 ? 1 : 0;
  if (step > muttered && sinceSaid() > 900) { muttered = step; say(pick(MUTTER[step]), 'think'); if (step === 2) beep(520, 620); }
});
link.on('emote', m => { if (active()) toast(`${m.name}: ${EMOTES[m.n]}`); });
// Bağlantı kopunca koltuk 25 saniye saklanır; geri gelince oyun kaldığı yerden sürer
link.on('down', () => { if (active() && key) { lost = true; $('count').hidden = false; $('count').firstElementChild.textContent = 'Bağlantı koptu, geri bağlanıyor'; $('count').lastElementChild.textContent = ''; } });
link.on('up', () => { if (active() && key) resume(); });

async function resume() {
  const r = await link.ask('resume', { key });
  if (!active()) return;
  if (!r || r.error) {
    seat('');
    return dialog('Oyundan düştün', r?.error ?? 'Sunucuya ulaşılamadı.', 'Tamam', () => go(app.home));
  }
  if (lost) { lost = false; $('count').hidden = s?.phase !== 'ready'; toast('Geri döndün!'); }
}
/** Sayfa yenilendiyse yarım kalan oyuna dönülebilir mi? */
export const pending = () => { try { return sessionStorage.getItem(SEAT) ?? ''; } catch { return ''; } };

export const online = {
  name: 'online',
  enter(code = '', back = '') {
    s = null;
    lost = false;
    wipe();
    document.body.classList.add('online');
    if (!link.up && waking()) return dialog('Sunucu uyanıyor', 'Bir süredir kimse oynamamış. Bir dakika sonra tekrar dene, o sırada Çizbot\'la kapışabilirsin.', 'Tekrar dene', () => go(online, code, back), true);
    if (!link.up) return dialog('Online oda kapalı', 'Bunun için Çizbot sunucusu gerekli. Sergi bilgisayarındaki QR kodu okutarak ya da oyunu BASLAT ile açarak bağlanabilirsin.', 'Tamam', () => go(app.home));
    say('Arkadaşların gelsin, hepinizi yenerim!', 'win');
    if (back) { seat(back); return resume(); }
    $('enter').hidden = false;
    $('room').hidden = true;
    $('error').textContent = '';
    $('code').value = code;
    $('name').value = save.name;
    label();
    $('lobby').showModal();
  },
  leave() {
    delete document.body.dataset.phase;
    if (key) { link.send('leave'); seat(''); }
    s = null;
    batch = [];
  },
  canDraw: drawing,
  onInk(p, isNew) {
    if (isNew) { send(); fresh = true; }
    batch.push(p);
  },
  onClear() { if (drawing()) { batch = []; wipe(); link.send('wipe'); } },
  onSmoke() { if (drawing()) link.send('smoke'); },
  onFlag() { link.send('flag'); $('flag').hidden = true; },
  choose(i) {
    if (s?.phase === 'choose' && s.me === s.drawer) link.send('choose', i);
    else if (s?.phase === 'draw' && s.me !== s.drawer) link.send('guess', i);
  },
  frame(now) {
    if (batch.length && now - lastSent > 40) { lastSent = now; send(); }
    if (!s || lost || ['lobby', 'end'].includes(s.phase)) return;
    const left = end - now, head = `Tur ${s.round}/${s.rounds}`;
    timeBar(left / s.span);
    rule(s.last && s.phase === 'draw' ? `Çizbot'un son şansı, ${seconds(left)}` : s.phase === 'draw' ? `${head}, ${s.me === s.drawer ? `${s.word} çiz` : `${who(s.drawer)} çiziyor`}, ${seconds(left)}` : head);
    // Uzayan turda robot laf atar
    if (s.phase === 'draw' && !s.last && now - nagged > 8500 && sinceSaid() > 2500) { nagged = now; say(taunt(s.robot.done ? 'waiting' : 'drawer'), s.robot.done ? 'win' : 'think'); }
    if (s.phase === 'ready') {
      const n = Math.max(1, Math.ceil(left / 1000));
      if (n !== shownSecond) { shownSecond = n; $('count').lastElementChild.textContent = n; beep(380); }
    }
  },
};
