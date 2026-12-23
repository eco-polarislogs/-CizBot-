import { focusRead, inkLength } from '../public/js/core/net.js';

export const RULES = {
  maxPlayers: 8, chooseMs: 12_000, readyMs: 5_000, drawMs: 50_000, revealMs: 6_000,
  robotShutMs: 8_000,           // robot bu süre boyunca gözünü kapalı tutar
  robotFocusMs: [22_000, 14_000, 7_000], // kolay, orta, zor
  robotSure: 0.7, robotHoldMs: 1_200, wrongLockMs: 3_000, maxPoints: 6_000,
};

const shuffle = a => {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

/**
 * Bir oyun odası. Zamanlayıcı kullanmaz: dışarıdan düzenli olarak tick(now) çağrılır,
 * bu yüzden testte zamanı istediğimiz gibi ilerletebiliriz.
 * send(playerId, event, data) sunucu tarafından verilir.
 */
export class Room {
  constructor(code, net, send, now = Date.now()) {
    Object.assign(this, { code, net, send, now });
    this.players = new Map();
    this.robot = { score: 0 };
    this.phase = 'lobby';
    this.level = 1;
    this.touched = now;
    this.strokes = [];
  }

  get host() { return this.players.keys().next().value; }
  get guessers() { return [...this.players.values()].filter(p => p.id !== this.drawer); }
  all(event, data, except) { for (const id of this.players.keys()) if (id !== except) this.send(id, event, data); }

  join(id, name) {
    if (this.players.size >= RULES.maxPlayers) return 'Bu oda dolu.';
    if (this.phase !== 'lobby' && this.phase !== 'end') return 'Oyun başlamış. Bu tur bitince tekrar dene.';
    const base = String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Oyuncu';
    const taken = new Set([...this.players.values()].map(p => p.name));
    let unique = base;
    for (let n = 2; taken.has(unique); n++) unique = `${base} ${n}`;
    this.players.set(id, { id, name: unique, score: 0, done: false, tried: [], lock: 0 });
    this.sync();
    return null;
  }

  leave(id) {
    if (!this.players.delete(id)) return;
    if (!this.players.size) return;
    if (!['lobby', 'end'].includes(this.phase)) {
      if (this.players.size < 2) { this.phase = 'lobby'; this.notice = 'Diğer oyuncular ayrıldı.'; }
      else if (id === this.drawer && this.phase !== 'reveal') this.reveal('Çizen kişi ayrıldı.');
      else this.finishIfAllDone();
    }
    this.sync();
  }

  setLevel(id, level) {
    if (id === this.host && [0, 1, 2].includes(level)) { this.level = level; this.sync(); }
  }

  start(id) {
    if (id !== this.host || !['lobby', 'end'].includes(this.phase)) return;
    if (this.players.size < 2) { this.notice = 'Başlamak için en az 2 oyuncu gerekli.'; return this.sync(); }
    for (const p of this.players.values()) p.score = 0;
    this.robot.score = 0;
    this.round = 0;
    this.rounds = Math.min(8, this.players.size * 2);
    this.used = new Set();
    this.drawer = null;
    this.nextRound();
  }

  nextRound() {
    if (this.round >= this.rounds) { this.phase = 'end'; this.drawer = null; return this.sync(); }
    this.round++;
    const ids = [...this.players.keys()];
    this.drawer = ids[(ids.indexOf(this.drawer) + 1) % ids.length];
    const free = shuffle(this.net.words.map((_, i) => i).filter(i => !this.used.has(i)));
    this.choices = free.slice(0, 3);
    this.pool = free.slice(3);
    this.word = null;
    this.cards = [];
    this.strokes = [];
    this.points = 0;
    Object.assign(this.robot, { done: false, tried: [], stun: 0, lead: -1, since: 0, seen: null });
    for (const p of this.players.values()) Object.assign(p, { done: false, tried: [], lock: 0 });
    this.go('choose', RULES.chooseMs);
  }

  go(phase, ms) { this.phase = phase; this.span = ms; this.until = this.now + ms; this.sync(); }

  choose(id, i) {
    if (this.phase !== 'choose' || id !== this.drawer || !(i in this.choices)) return;
    this.word = this.choices[i];
    for (const c of this.choices) this.used.add(c);
    // Benzer türden kartlar seçilir ki tahmin zorlaşsın
    const kind = this.net.words[this.word].tur, near = this.pool.filter(w => this.net.words[w].tur === kind).slice(0, 3);
    const rest = this.pool.filter(w => !near.includes(w)).slice(0, 7 - near.length);
    this.cards = shuffle([this.word, ...near, ...rest]);
    this.go('ready', RULES.readyMs);
  }

  draw(id, msg) {
    if (this.phase !== 'draw' || id !== this.drawer || !msg || !Array.isArray(msg.p)) return;
    const p = msg.p.slice(0, 200).filter(q => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite))
      .map(([x, y]) => [Math.round(Math.max(0, Math.min(800, x))), Math.round(Math.max(0, Math.min(600, y)))]);
    if (!p.length || this.points + p.length > RULES.maxPoints) return;
    this.points += p.length;
    this.rev = (this.rev ?? 0) + 1;
    const fresh = Boolean(msg.new) || !this.strokes.length;
    if (fresh) this.strokes.push([]);
    this.strokes.at(-1).push(...p);
    this.all('ink', { p, new: fresh }, id);
  }

  clear(id) {
    if (this.phase !== 'draw' || id !== this.drawer) return;
    this.strokes = [];
    this.rev++;
    this.all('wipe', null, id);
  }

  guess(id, i) {
    const p = this.players.get(id);
    if (this.phase !== 'draw' || !p || id === this.drawer || p.done || this.now < p.lock) return;
    if (!(i in this.cards) || p.tried.includes(i) || !this.strokes.length) return;
    if (this.cards[i] === this.word) {
      p.done = true;
      p.gain = this.worth();
      p.score += p.gain;
      const d = this.players.get(this.drawer);
      if (d) d.score += 30;
      this.all('news', { kind: 'right', name: p.name, gain: p.gain });
      this.finishIfAllDone();
    } else {
      p.tried.push(i);
      p.lock = this.now + RULES.wrongLockMs;
      this.all('news', { kind: 'wrong', name: p.name });
    }
    this.sync();
  }

  worth() { return 40 + Math.round(60 * Math.max(0, this.until - this.now) / RULES.drawMs); }

  finishIfAllDone() {
    if (this.phase === 'draw' && this.guessers.every(p => p.done)) this.reveal('Herkes bildi!');
  }

  reveal(why) { this.why = why; this.go('reveal', RULES.revealMs); }

  tick(now) {
    this.now = now;
    if (['lobby', 'end'].includes(this.phase)) return;
    if (now >= this.until) {
      if (this.phase === 'choose') this.choose(this.drawer, 0);
      else if (this.phase === 'ready') this.go('draw', RULES.drawMs);
      else if (this.phase === 'draw') this.reveal('Süre bitti!');
      else if (this.phase === 'reveal') this.nextRound();
      return;
    }
    if (this.phase === 'draw') this.think();
  }

  // Robot da bir oyuncudur: aynı kartları görür, sunucuda düşünür
  think() {
    const r = this.robot, { now } = this, looked = now - (this.until - RULES.drawMs) - RULES.robotShutMs;
    if (r.done || looked < 0 || now < r.stun || inkLength(this.strokes) < 350) return;
    if (now - (r.last ?? 0) < 350) return;
    r.last = now;
    if (r.seen !== this.rev) { r.logits = this.net.classify(this.strokes); r.seen = this.rev; }
    const ids = this.cards.filter(w => !r.tried.includes(w));
    const [[top, p]] = focusRead(r.logits, ids, Math.min(1, looked / RULES.robotFocusMs[this.level]), now);
    if (top !== r.lead) { r.lead = top; r.since = now; }
    this.all('robot', { sure: Math.round(p * 100) });
    if (p < RULES.robotSure || now - r.since < RULES.robotHoldMs) return;
    if (top === this.word) {
      r.done = true;
      const gain = this.worth();
      r.score += gain;
      this.all('news', { kind: 'robotRight', gain });
    } else {
      r.tried.push(top);
      r.stun = now + 3_500;
      r.lead = -1;
      this.all('news', { kind: 'robotWrong', word: this.net.words[top].ad });
    }
    this.sync();
  }

  // Her oyuncuya kendi görebileceği bilgi gider: kelimeyi yalnızca çizen kişi bilir
  sync() {
    const name = w => this.net.words[w].ad, open = ['reveal', 'end'].includes(this.phase);
    for (const [id, me] of this.players) {
      const mine = id === this.drawer;
      this.send(id, 'state', {
        code: this.code, phase: this.phase, level: this.level, round: this.round ?? 0, rounds: this.rounds ?? 0,
        left: Math.max(0, (this.until ?? 0) - this.now), span: this.span ?? 1,
        me: id, host: this.host, drawer: this.drawer ?? null, notice: this.notice ?? '', why: this.why ?? '',
        players: [...this.players.values()].map(p => ({ id: p.id, name: p.name, score: p.score, done: p.done })),
        robot: { score: this.robot.score, done: Boolean(this.robot.done) },
        choices: mine && this.phase === 'choose' ? this.choices.map(name) : [],
        cards: ['ready', 'draw', 'reveal'].includes(this.phase) ? (this.cards ?? []).map(name) : [],
        word: this.word != null && (mine || open || me.done) ? name(this.word) : null,
        tried: me.tried, lock: Math.max(0, me.lock - this.now), gain: me.gain ?? 0,
      });
    }
    this.notice = '';
  }
}
