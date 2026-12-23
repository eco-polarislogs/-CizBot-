import { focusRead, inkLength } from '../public/js/core/net.js';
import { DULL } from '../public/js/core/words.js';
import { cleanName } from './names.js';

export const RULES = {
  maxPlayers: 8, cards: 6, chooseMs: 12_000, readyMs: 5_000, drawMs: 50_000, revealMs: 6_000,
  awayMs: 25_000,               // bağlantısı kopan oyuncu bu süre içinde yerine dönebilir
  noInkMs: 15_000,              // çizen kişi bu kadar süre hiç çizmezse tur geçilir
  // Robotun hızı: karşısındakinin kaç saniyede bildiğini ölçer, turu ona göre oynar. [kolay, orta, zor]
  robotTempo: [10_000, 7_000, 4_500],    // ilk turdaki tahmini insan süresi (ilk çizgiden sonra)
  robotAim: [1.25, 1, 0.75],              // insan süresinin kaç katında bilmeyi hedefler
  robotEase: 1.4,                        // robot önce bildiyse sonraki turda ne kadar gevşer
  robotLuck: 0.3,                        // hedefin turdan tura oynama payı
  robotSure: [0.72, 0.62, 0.55],         // bu kadar emin olunca söyler
  robotSlip: [0.35, 0.18, 0.06],         // bildiği halde ağzından yanlış kelime kaçırma olasılığı
  lastMs: 5_000, lastThinkMs: 2_600, lateGain: 40, // herkes bilince robotun son şansı
  firstGain: 20,                         // robottan önce bilene ek puan
  robotTrick: [0, 0.5, 1],      // kartları karıştırma olasılığı
  robotHoldMs: 700, robotLookMs: 300, robotStunMs: 2_500, wrongLockMs: 3_000, smokeMs: 7_000, emoteMs: 1_200, maxPoints: 6_000,
};

const shuffle = a => {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

/**
 * Bir oyun odası. Zamanlayıcı kullanmaz: dışarıdan düzenli olarak tick(now) çağrılır,
 * bu yüzden testte zamanı istediğimiz gibi ilerletebiliriz.
 * send(oyuncuId, olay, veri) ve onRound({ humans, bots }) sunucu tarafından verilir.
 */
export class Room {
  constructor(code, net, send, now = Date.now(), { onRound = () => {}, random = Math.random } = {}) {
    Object.assign(this, { code, net, send, now, onRound, random });
    this.players = new Map();
    this.robot = { score: 0, tempo: 0 };
    this.phase = 'lobby';
    this.level = 1;
    this.strokes = [];
  }

  get here() { return [...this.players.values()].filter(p => !p.away); }
  get host() { return (this.here[0] ?? this.players.values().next().value)?.id; }
  get guessers() { return this.here.filter(p => p.id !== this.drawer); }
  get playing() { return !['lobby', 'end'].includes(this.phase); }
  all(event, data, except) { for (const p of this.here) if (p.id !== except) this.send(p.id, event, data); }

  join(id, name) {
    if (this.players.size >= RULES.maxPlayers) return 'Bu oda dolu.';
    if (this.playing) return 'Oyun başlamış. Bitince tekrar dene.';
    const base = cleanName(name), taken = new Set([...this.players.values()].map(p => p.name));
    let unique = base;
    for (let n = 2; taken.has(unique); n++) unique = `${base} ${n}`;
    this.players.set(id, { id, name: unique, score: 0, gain: 0, done: false, tried: [], lock: 0, away: 0 });
    this.sync();
    return null;
  }

  /** Bağlantı koptu: yeri bir süre saklanır */
  drop(id) {
    const p = this.players.get(id);
    if (!p) return;
    p.away = this.now + RULES.awayMs;
    this.finishIfAllDone();
    this.sync();
  }

  back(id) {
    const p = this.players.get(id);
    if (!p) return false;
    p.away = 0;
    this.sync();
    if (this.playing && this.strokes.length) this.send(id, 'sheet', { strokes: this.strokes, inks: this.inks });
    return true;
  }

  leave(id) {
    if (!this.players.delete(id) || !this.players.size) return;
    if (this.playing) {
      if (this.players.size < 2) { this.phase = 'lobby'; this.notice = 'Diğer oyuncular ayrıldı.'; }
      else if (id === this.drawer && this.phase !== 'reveal') this.reveal('Çizen kişi ayrıldı.');
      else this.finishIfAllDone();
    }
    this.sync();
  }

  setLevel(id, level) {
    if (id === this.host && !this.playing && [0, 1, 2].includes(level)) { this.level = level; this.sync(); }
  }

  start(id) {
    if (id !== this.host || this.playing) return;
    if (this.here.length < 2) { this.notice = 'Başlamak için en az 2 oyuncu gerekli.'; return this.sync(); }
    for (const p of this.players.values()) p.score = 0;
    this.robot.score = 0;
    this.round = 0;
    this.rounds = Math.min(8, this.players.size * 2);
    this.used = new Set();
    this.drawer = null;
    this.nextRound();
  }

  nextRound() {
    const ids = [...this.players.keys()], at = ids.indexOf(this.drawer);
    if (this.round >= this.rounds || !this.here.length) { this.phase = 'end'; this.drawer = null; return this.sync(); }
    this.round++;
    // Sıradaki bağlı oyuncu çizer; bağlantısı kopuk olan atlanır
    this.drawer = ids.map((_, k) => ids[(at + 1 + k) % ids.length]).find(id => !this.players.get(id).away);
    const free = shuffle(this.net.words.map((_, i) => i).filter(i => !this.used.has(i)));
    const choices = free.filter(i => !DULL.has(this.net.words[i].ad)).slice(0, 3);
    Object.assign(this, { choices, pool: free.filter(i => !choices.includes(i)), word: null, cards: [], strokes: [], inks: [], points: 0, rev: 0, flags: new Set(), smoked: false, why: '', last: false, inkAt: 0 });
    this.trickAt = this.random() < RULES.robotTrick[this.level] ? 8_000 + this.random() * 9_000 : Infinity;
    Object.assign(this.robot, { done: false, late: false, tried: [], stun: 0, lead: -1, since: 0, last: 0, seen: null, gain: 0, slip: this.random() < RULES.robotSlip[this.level] });
    this.robot.tempo ||= RULES.robotTempo[this.level];
    // Skor farkı açılırsa geride kalan toparlanır: robot gerideyse hırslanır, öndeyse gevşer
    const gap = this.robot.score - Math.max(...[...this.players.values()].map(p => p.score)), mood = gap > 0 ? Math.min(2.4, 1 + gap / 90) : Math.max(0.6, 1 + gap / 250);
    this.robot.goal = Math.max(1_600, this.robot.tempo * mood * RULES.robotAim[this.level] * (1 + (this.random() * 2 - 1) * RULES.robotLuck));
    for (const p of this.players.values()) Object.assign(p, { done: false, tried: [], lock: 0, gain: 0 });
    this.go('choose', RULES.chooseMs);
  }

  go(phase, ms) { this.phase = phase; this.span = ms; this.until = this.now + ms; this.sync(); }

  choose(id, i) {
    if (this.phase !== 'choose' || id !== this.drawer || !Number.isInteger(i) || !(i in this.choices)) return;
    this.word = this.choices[i];
    for (const c of this.choices) this.used.add(c);
    // Benzer türden kartlar seçilir ki tahmin zorlaşsın
    const kind = this.net.words[this.word].tur, near = this.pool.filter(w => this.net.words[w].tur === kind).slice(0, 2);
    const rest = this.pool.filter(w => !near.includes(w)).slice(0, RULES.cards - 1 - near.length);
    this.cards = shuffle([this.word, ...near, ...rest]);
    this.go('ready', RULES.readyMs);
  }

  draw(id, msg) {
    if (this.phase !== 'draw' || id !== this.drawer || !msg || !Array.isArray(msg.p)) return;
    const p = msg.p.slice(0, 200).filter(q => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite))
      .map(([x, y]) => [Math.round(Math.max(0, Math.min(800, x))), Math.round(Math.max(0, Math.min(600, y)))]);
    if (!p.length || this.points + p.length > RULES.maxPoints) return;
    this.points += p.length;
    this.inkAt ||= this.now;
    this.rev++;
    const fresh = Boolean(msg.new) || !this.strokes.length;
    const c = [-1, 0, 1, 2, 3].includes(msg.c) ? msg.c : -1;
    if (fresh) { this.strokes.push([]); this.inks.push(c); }
    this.strokes.at(-1).push(...p);
    this.all('ink', { p, new: fresh, c }, id);
  }

  clear(id) {
    if (this.phase !== 'draw' || id !== this.drawer) return;
    this.strokes = [];
    this.inks = [];
    this.rev++;
    this.all('wipe', null, id);
  }

  guess(id, i) {
    const p = this.players.get(id);
    if (this.phase !== 'draw' || !p || id === this.drawer || p.done || this.now < p.lock) return;
    if (!Number.isInteger(i) || !(i in this.cards) || p.tried.includes(this.cards[i]) || !this.strokes.length) return;
    if (this.cards[i] === this.word) {
      p.done = true;
      const first = !this.robot.done;
      if (first) this.pace('human');
      p.gain = this.worth() + (first ? RULES.firstGain : 0);
      p.score += p.gain;
      const d = this.players.get(this.drawer);
      if (d) { d.score += 30; d.gain += 30; }
      this.all('news', { kind: 'right', id: p.id, name: p.name, gain: p.gain, first });
      this.finishIfAllDone();
    } else {
      p.tried.push(this.cards[i]);
      p.lock = this.now + RULES.wrongLockMs;
      this.all('news', { kind: 'wrong', name: p.name });
    }
    this.sync();
  }

  /** Çizen kişinin kozu: robotun gözüne sis çöker (turda bir kez) */
  smoke(id) {
    if (this.phase !== 'draw' || id !== this.drawer || this.smoked || this.robot.done) return;
    this.smoked = true;
    this.robot.stun = this.now + RULES.smokeMs;
    this.robot.lead = -1;
    this.all('news', { kind: 'smoke' });
    this.sync();
  }

  /** "Yazı yazıyor!" bildirimi: tahmin edenlerin çoğunluğu isterse tur iptal olur, puanlar geri alınır */
  flag(id) {
    if (this.phase !== 'draw' || !this.guessers.some(p => p.id === id) || !this.strokes.length) return;
    this.flags.add(id);
    const votes = this.guessers.filter(p => this.flags.has(p.id)).length;
    if (votes * 2 <= this.guessers.length) return this.all('news', { kind: 'flag', votes, need: Math.floor(this.guessers.length / 2) + 1 });
    for (const p of this.players.values()) { p.score -= p.gain; p.gain = 0; p.done = false; }
    this.robot.score -= this.robot.gain;
    this.robot.done = this.robot.late = false;
    this.voided = true;
    this.reveal('Tur iptal edildi, bu turun puanları silindi.');
  }

  emote(id, n) {
    const p = this.players.get(id);
    if (!p || !this.playing || !Number.isInteger(n) || n < 0 || n > 5 || this.now < (p.emoteAt ?? 0)) return;
    p.emoteAt = this.now + RULES.emoteMs;
    this.all('emote', { name: p.name, n });
  }

  /** Turu önce bilenin süresinden robotun temposunu günceller: yarış her oyuncuyla başa baş kalır */
  pace(winner) {
    const r = this.robot, took = Math.max(1_500, this.now - this.inkAt);
    if (winner === 'human') r.tempo += (took - r.tempo) * 0.7;
    else if (this.guessers.every(p => !p.done)) r.tempo = Math.max(r.tempo, took) * RULES.robotEase;
    r.tempo = Math.min(20_000, r.tempo);
  }

  worth() { return 40 + Math.round(60 * Math.max(0, this.until - this.now) / RULES.drawMs); }

  finishIfAllDone() {
    if (this.phase !== 'draw' || this.last || !this.guessers.length || !this.guessers.every(p => p.done)) return;
    const r = this.robot;
    if (r.done) return this.reveal('Herkes bildi!');
    if (this.now < r.stun && this.smoked) return this.reveal('Sis işe yaradı, Çizbot göremedi!');
    // Tur hemen bitmez: robotun da çizimi bilip bilmediği görülsün
    this.last = true;
    this.until = this.now + RULES.lastMs;
    this.span = RULES.lastMs;
    this.all('news', { kind: 'last' });
  }

  reveal(why) {
    this.why = why;
    if (!this.voided) this.onRound({ humans: [...this.players.values()].filter(p => p.done).length, bots: this.robot.done && !this.robot.late ? 1 : 0 });
    this.voided = false;
    this.go('reveal', RULES.revealMs);
  }

  tick(now, mayThink = true) {
    this.now = now;
    for (const p of [...this.players.values()]) if (p.away && now > p.away) this.leave(p.id);
    if (!this.playing || !this.players.size) return;
    if (now >= this.until) {
      if (this.phase === 'choose') this.choose(this.drawer, 0);
      else if (this.phase === 'ready') this.go('draw', RULES.drawMs);
      else if (this.phase === 'draw') this.reveal(this.last ? 'İnsanlar bildi, Çizbot bilemedi!' : 'Süre bitti!');
      else if (this.phase === 'reveal') this.nextRound();
      return;
    }
    if (this.phase !== 'draw') return;
    if (this.last) return this.lastChance();
    const spent = RULES.drawMs - (this.until - now);
    if (!this.rev && spent > RULES.noInkMs) return this.reveal('Çizen kişi çizmedi.');
    if (spent > this.trickAt) { // robotun kozu: kartların yerini değiştirir
      this.trickAt = Infinity;
      shuffle(this.cards);
      this.all('news', { kind: 'trick' });
      this.sync();
    }
    if (mayThink) this.think();
  }

  /** Robotun çizimde gördükleri: [kart, eminlik], en olasıdan başlayarak */
  look(focus) {
    const r = this.robot;
    if (r.seen !== this.rev) { r.logits = this.net.classify(this.strokes); r.seen = this.rev; }
    return focusRead(r.logits, this.cards.filter(w => !r.tried.includes(w)), focus, this.now);
  }

  /** Herkes bildi, robot en iyi tahminini söylemek zorunda */
  lastChance() {
    if (this.until - this.now > RULES.lastMs - RULES.lastThinkMs) return;
    const r = this.robot, [top] = this.look(1)[0];
    if (top === this.word) {
      Object.assign(r, { done: true, late: true, gain: RULES.lateGain });
      r.score += r.gain;
      this.reveal('Çizbot da bildi ama geç kaldı!');
    } else {
      r.tried.push(top);
      this.reveal(`İnsanlar bildi! Çizbot "${this.net.words[top].ad}" sandı.`);
    }
  }

  // Robot da bir oyuncudur: aynı kartları görür, sunucuda düşünür
  think() {
    const r = this.robot, { now, level } = this, looked = now - this.inkAt - r.goal * 0.3;
    if (r.done || !this.inkAt || looked < 0 || now < r.stun || now - r.last < RULES.robotLookMs || inkLength(this.strokes) < 250) return;
    r.last = now;
    const list = this.look(Math.min(1, looked / (r.goal * 0.65))), [top, p] = list[0];
    if (top !== r.lead) { r.lead = top; r.since = now; }
    this.all('robot', { sure: Math.round(p * 100) });
    if (p < RULES.robotSure[level] || now - r.since < Math.min(RULES.robotHoldMs, r.goal * 0.12)) return;
    let said = top;
    if (r.slip && list.length > 1) { r.slip = false; said = list[1][0]; }
    if (said === this.word) {
      r.done = true;
      this.pace('robot');
      r.gain = this.worth();
      r.score += r.gain;
      this.all('news', { kind: 'robotRight', gain: r.gain });
    } else {
      r.tried.push(said);
      r.stun = now + RULES.robotStunMs;
      r.lead = -1;
      this.all('news', { kind: 'robotWrong', word: this.net.words[said].ad });
    }
    this.sync();
  }

  // Her oyuncuya kendi görebileceği bilgi gider: kelimeyi yalnızca çizen kişi bilir
  sync() {
    const name = w => this.net.words[w].ad, open = ['reveal', 'end'].includes(this.phase);
    for (const me of this.here) {
      const mine = me.id === this.drawer;
      this.send(me.id, 'state', {
        code: this.code, phase: this.phase, level: this.level, round: this.round ?? 0, rounds: this.rounds ?? 0,
        left: Math.max(0, (this.until ?? 0) - this.now), span: this.span ?? 1,
        me: me.id, host: this.host, drawer: this.drawer ?? null, notice: this.notice ?? '', why: this.why ?? '',
        players: [...this.players.values()].map(p => ({ id: p.id, name: p.name, score: p.score, done: p.done, away: Boolean(p.away) })),
        robot: { score: this.robot.score, done: Boolean(this.robot.done), late: Boolean(this.robot.late) }, last: Boolean(this.last),
        choices: mine && this.phase === 'choose' ? this.choices.map(name) : [],
        cards: ['ready', 'draw', 'reveal'].includes(this.phase) ? this.cards.map(name) : [],
        word: this.word != null && (mine || open || me.done) ? name(this.word) : null,
        tried: me.tried.map(w => this.cards?.indexOf(w) ?? -1), lock: Math.max(0, me.lock - this.now), smoked: Boolean(this.smoked),
      });
    }
    this.notice = '';
  }
}
