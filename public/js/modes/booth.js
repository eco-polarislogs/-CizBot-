// Sergi ekranı: büyük ekranda QR, canlı skor, günün en iyileri. Telefonlar buraya bağlanır.
import { $, tally, toast } from '../ui.js';
import { wipe } from '../paper.js';
import { address, link } from '../link.js';
import { attract, restart } from './home.js';

let lock = null;
const awake = async () => { try { lock = await navigator.wakeLock.request('screen'); } catch { /* yalnızca güvenli bağlantıda var */ } };
document.addEventListener('visibilitychange', () => { if (lock && !document.hidden) awake(); });

export function render() {
  tally();
  const w = link.world;
  if (!w) return;
  $('top').replaceChildren(...w.top.slice(0, 5).map(t => {
    const li = document.createElement('li'), n = document.createElement('span'), s = document.createElement('b');
    n.textContent = t.name;
    s.textContent = t.score;
    li.append(n, s);
    return li;
  }));
  $('feed').replaceChildren(...w.feed.slice(0, 2).map(text => Object.assign(document.createElement('li'), { textContent: text })));
}

export const booth = {
  name: 'booth',
  async enter() {
    restart();
    wipe();
    document.body.className = 'booth';
    $('booth').hidden = false;
    render();
    awake();
    const a = await address();
    if (!a) return toast('Sergi ekranı için sunucu gerekli');
    $('boothQr').src = a.qr;
    $('boothUrl').textContent = a.base.replace(/^https?:\/\//, '');
  },
  leave() { lock?.release?.(); lock = null; },
  onWorld: render,
  frame: attract,
};
