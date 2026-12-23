// Ayrı cihazlarda oyun. Kurallar sunucudadır (server/room.js); burada yalnızca gösterim ve girdi var.
import { app, go } from '../app.js';
import { $, TUNE, beep, cards, dialog, gaze, markCard, rule, say, seconds, tally, timeBar } from '../ui.js';
import { addPoints, paper, wipe } from '../paper.js';
import { FX } from '../effects.js';
import { BOT } from '../robot.js';
import { save, store } from '../store.js';

let socket = null, s = null, end = 0, batch = [], fresh = false, lastSent = 0, countdown = 0, awake = false;
const drawing = () => s?.phase === 'draw' && s.me === s.drawer;
const who = id => s.players.find(p => p.id === id)?.name ?? 'Biri';

// Socket.IO istemcisini oyunun sunucusu verir; sunucu yoksa mod kapalıdır
const client = () => window.io ? Promise.resolve() : new Promise((ok, fail) => {
  const el = document.createElement('script');
  el.src = '/socket.io/socket.io.js';
  el.onload = () => (window.io ? ok() : fail());
  el.onerror = fail;
  document.head.append(el);
});

async function connect(code) {
  const visit = app.visit;
  try {
    await client();
    if (visit !== app.visit) return;
    socket = io({ reconnection: false, timeout: 5000 });
    await new Promise((ok, fail) => { socket.once('connect', ok); socket.once('connect_error', fail); });
  } catch {
    if (visit === app.visit) dialog('Sunucu gerekli', 'Bu mod için oyunu Çizbot sunucusundan açman gerekiyor: bilgisayarda "npm start" çalıştır, sonra gösterdiği adrese gir.', 'Tamam', () => go(app.home));
    return;
  }
  if (visit !== app.visit) return socket.close();
  socket.on('state', render);
  socket.on('ink', m => { if (!drawing()) addPoints(m.p, m.new); follow(); });
  socket.on('wipe', wipe);
  socket.on('news', news);
  socket.on('robot', m => { if (m.sure > 55) BOT.mood('think'); });
  socket.on('disconnect', () => { if (app.mode === online) dialog('Bağlantı koptu', 'Sunucuyla bağlantı kesildi. Wi-Fi bağlantını kontrol et.', 'Tamam', () => go(app.home)); });
  $('enter').hidden = false;
  $('room').hidden = true;
  $('error').textContent = '';
  $('code').value = code;
  label();
  $('lobby').showModal();
  $('name').focus();
}

const label = () => { $('join').textContent = $('code').value.trim() ? 'Odaya katıl' : 'Oda aç'; };
$('code').oninput = label;
$('enter').onsubmit = e => {
  e.preventDefault();
  const name = $('name').value, code = $('code').value.trim();
  $('error').textContent = '';
  socket.emit(code ? 'join' : 'create', { name, code }, r => {
    if (r.error) { $('error').textContent = r.error; return; }
    if (!code) socket.emit('level', save.level);
    invite(r.code);
  });
};
$('back').onclick = $('leave').onclick = () => go(app.home);
$('lobby').oncancel = e => { e.preventDefault(); go(app.home); };
$('go').onclick = () => socket.emit('start');

async function invite(code) {
  try {
    const r = await (await fetch(`/api/adres?oda=${code}`)).json();
    $('address').textContent = r.base.replace('http://', '');
    $('qr').src = r.qr;
  } catch { $('address').textContent = location.host; }
}

function board() {
  const rows = [...s.players, { id: 'robot', name: 'Çizbot', ...s.robot }].sort((a, b) => b.score - a.score);
  $('board').hidden = false;
  $('board').replaceChildren(...rows.map(p => {
    const li = document.createElement('li'), name = document.createElement('span'), score = document.createElement('b'), note = document.createElement('small');
    li.className = p.id === 'robot' ? 'robot' : p.id === s.me ? 'me' : '';
    note.textContent = p.id === s.drawer ? ' çiziyor' : p.done ? ' bildi' : '';
    name.append(p.name, note);
    score.textContent = p.score;
    li.append(name, score);
    return li;
  }));
}

function lobby() {
  $('enter').hidden = true;
  $('room').hidden = false;
  $('roomCode').textContent = s.code;
  const top = [...s.players, { name: 'Çizbot', score: s.robot.score }].sort((a, b) => b.score - a.score);
  $('notice').textContent = s.phase === 'end' ? (top[0].score === top[1].score ? `Berabere! ${top[0].score} puan` : `Kazanan: ${top[0].name}, ${top[0].score} puan!`) : s.notice;
  $('people').replaceChildren(...s.players.map(p => {
    const li = document.createElement('li');
    li.textContent = p.name + (p.id === s.me ? ' (sen)' : '') + (s.phase === 'end' ? `, ${p.score}` : '');
    return li;
  }));
  const host = s.me === s.host;
  $('go').disabled = !host || s.players.length < 2;
  $('go').textContent = !host ? 'Oda sahibi başlatacak' : s.players.length < 2 ? 'Arkadaşını bekliyoruz' : s.phase === 'end' ? 'Tekrar oyna' : 'Başlat';
  if (!$('lobby').open) $('lobby').showModal();
}

function render(next) {
  const before = s;
  s = next;
  end = performance.now() + s.left;
  const changed = before?.phase !== s.phase || before?.round !== s.round, me = s.me === s.drawer;
  if (s.phase === 'lobby' || s.phase === 'end') {
    if (changed && s.phase === 'end') { FX.party(); beep(...TUNE.win); }
    $('board').hidden = true;
    $('count').hidden = true;
    return lobby();
  }
  $('lobby').close();
  board();
  $('clear').hidden = !drawing();
  if (changed) {
    awake = false;
    countdown = 0;
    $('count').hidden = s.phase !== 'ready';
    if (s.phase === 'choose') {
      wipe();
      cards(me ? s.choices : [], 'wide');
      say(me ? 'Sıra sende. Bir kelime seç, ben bakmıyorum!' : `${who(s.drawer)} kelime seçiyor.`, 'hide');
      if (me) beep(...TUNE.go);
    } else if (s.phase === 'ready') {
      cards(me ? [] : s.cards);
      $('cards').classList.add('deal');
      $('count').firstElementChild.textContent = me ? `Kelimen: ${s.word}` : 'Kartları oku!';
      say(me ? 'Harf ve rakam yazmak yasak!' : 'Birazdan başlıyor. Kartlara iyi bak!', 'hide');
    } else if (s.phase === 'draw') {
      $('cards').classList.remove('deal');
      say(me ? `${s.word} çiz! Herkes seni izliyor.` : 'Başladı! Bilince numarasına bas.', 'hide');
      beep(...TUNE.go);
    } else if (s.phase === 'reveal') {
      if (me) cards(s.cards);
      s.cards.forEach((c, i) => markCard(i, c === s.word ? 'right' : 'wrong'));
      say(`${s.why} Kelime: ${s.word}.`, s.robot.done ? 'win' : 'lose');
      beep(...(s.robot.done ? TUNE.lose : TUNE.win));
    }
  }
  if (s.phase === 'draw') for (const i of s.tried) markCard(i, 'wrong');
  if (s.phase === 'draw' && s.word && !me) s.cards.forEach((c, i) => { if (c === s.word) markCard(i, 'right'); });
}

function news(m) {
  if (m.kind === 'right') { say(`${m.name} bildi! +${m.gain} puan`, 'lose'); beep(...TUNE.win); }
  else if (m.kind === 'wrong') { say(`${m.name} yanlış bildi, 3 saniye bekliyor.`); beep(180); }
  else if (m.kind === 'robotRight') { say(`Ben buldum! +${m.gain} puan. Söylemem!`, 'win'); beep(...TUNE.lose); }
  else { say(`${m.word} dedim, yanlışmış!`, 'lose'); beep(...TUNE.bad); }
}

function follow() { // robot, çizilen yere bakar
  const p = paper.strokes.at(-1)?.at(-1), r = $('canvas').getBoundingClientRect();
  if (p) gaze(r.left + (p[0] / 800) * r.width, r.top + (p[1] / 600) * r.height);
}

function send() {
  while (batch.length) { socket.emit('ink', { p: batch.splice(0, 200), new: fresh }); fresh = false; }
}

export const online = {
  name: 'online',
  enter(code = '') {
    s = null;
    wipe();
    document.body.classList.add('online');
    say('Arkadaşların bağlansın, hepinizi yenerim!', 'win');
    connect(code);
  },
  leave() {
    $('lobby').close();
    socket?.off();
    socket?.close();
    socket = null;
    s = null;
    batch = [];
    tally();
  },
  canDraw: drawing,
  onInk(p, isNew) {
    if (isNew) { send(); fresh = true; }
    batch.push(p);
  },
  onClear() { if (drawing()) { batch = []; wipe(); socket.emit('wipe'); } },
  choose(i) {
    if (s?.phase === 'choose' && s.me === s.drawer) socket.emit('choose', i);
    else if (s?.phase === 'draw' && s.me !== s.drawer) socket.emit('guess', i);
  },
  frame(now) {
    if (batch.length && now - lastSent > 40) { lastSent = now; send(); }
    if (!s || ['lobby', 'end'].includes(s.phase)) return;
    const left = end - now;
    timeBar(left / s.span);
    const head = `Tur ${s.round}/${s.rounds}`;
    rule(s.phase === 'draw' ? `${head}, ${s.me === s.drawer ? `${s.word} çiz` : `${who(s.drawer)} çiziyor`}, ${seconds(left)}` : head);
    if (s.phase === 'ready') {
      const n = Math.max(1, Math.ceil(left / 1000));
      if (n !== countdown) { countdown = n; $('count').lastElementChild.textContent = n; beep(380); }
    }
    if (s.phase === 'draw' && !awake && s.span - left > 8000) { awake = true; say('Gözümü açtım! Şimdi ben de bakıyorum.', 'think'); }
  },
};
