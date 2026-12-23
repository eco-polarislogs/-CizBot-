// İnsanlık - Çizbot yarışının ortak skoru. Diske yazılır, sunucu yeniden başlasa da kaybolmaz.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { cleanName } from './names.js';

const TOP = 10, FEED = 8;
// Bir insanın yapabileceğinin üst sınırı; dışında kalan sonuçlar yok sayılır
export const LIMITS = { minRoundMs: 2_500, maxRounds: 120, maxPointsPerWin: 400, ticketMs: 40 * 60_000 };
const today = now => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Istanbul' }).format(now);

export class World {
  constructor(file = null) {
    this.file = file;
    this.data = { humans: 0, bots: 0, day: today(Date.now()), top: [] };
    this.feed = [];
    this.changed = false;
    this.saving = Promise.resolve();
  }

  async load() {
    if (!this.file) return this;
    try {
      const d = JSON.parse(await readFile(this.file, 'utf8'));
      const n = v => (Number.isSafeInteger(v) && v >= 0 ? v : 0);
      this.data = { humans: n(d.humans), bots: n(d.bots), day: String(d.day ?? ''), top: Array.isArray(d.top) ? d.top.slice(0, TOP) : [] };
    } catch (e) {
      if (e.code !== 'ENOENT') { // bozuk dosyayı silmeden kenara al
        console.warn('Skor dosyası okunamadı, yedeklenip sıfırdan başlanıyor.');
        await rename(this.file, `${this.file}.bozuk`).catch(() => {});
      }
    }
    return this;
  }

  /** Önce geçici dosyaya yazar: elektrik kesilse bile eski skor bozulmaz */
  save() {
    if (!this.file) return this.saving;
    const text = JSON.stringify(this.data);
    this.saving = this.saving.then(async () => {
      await mkdir(dirname(this.file), { recursive: true });
      await writeFile(`${this.file}.gecici`, text);
      await rename(`${this.file}.gecici`, this.file);
    }).catch(e => console.warn('Skor kaydedilemedi:', e.message));
    return this.saving;
  }

  add(humans, bots, line) {
    this.data.humans += humans;
    this.data.bots += bots;
    if (line) this.feed = [line, ...this.feed].slice(0, FEED);
    this.changed = true;
  }

  /** Tek kişilik oyun bileti: sonuç ancak biletle ve bir kez kabul edilir */
  ticket(now) { return { t0: now }; }

  finish(ticket, msg, now) {
    const humans = Number(msg?.humans), bots = Number(msg?.bots), score = Number(msg?.score), rounds = humans + bots;
    if (!ticket || ticket.used) return null;
    if (![humans, bots, score].every(v => Number.isSafeInteger(v) && v >= 0)) return null;
    if (!rounds || rounds > LIMITS.maxRounds || score > humans * LIMITS.maxPointsPerWin) return null;
    const spent = now - ticket.t0;
    if (spent < rounds * LIMITS.minRoundMs || spent > LIMITS.ticketMs) return null;
    ticket.used = true;
    const name = cleanName(msg.name), day = today(now);
    if (this.data.day !== day) { this.data.day = day; this.data.top = []; }
    if (score) this.data.top = [...this.data.top, { name, score }].sort((a, b) => b.score - a.score).slice(0, TOP);
    this.add(humans, bots, `${name} Kapışma'da ${score} puan yaptı`);
    return { rank: this.data.top.findIndex(t => t.name === name && t.score === score) + 1, name };
  }

  view(now = Date.now()) {
    return { humans: this.data.humans, bots: this.data.bots, top: this.data.day === today(now) ? this.data.top : [], feed: this.feed };
  }
}
