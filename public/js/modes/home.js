// Menü: robot kendi kendine çizer ve geçenleri çağırır
import { $, gaze, say, sinceSaid, tally } from '../ui.js';
import { paintArt, artColor, wipe } from '../paper.js';
import { DRAWINGS, trace } from '../drawings.js';
import { tension } from '../audio.js';
import { pick } from '../store.js';
import { offerInstall } from '../install.js';

const CALLS = ['Ben de çizerim! Bu ne sence?', 'Bil bakalım ne çiziyorum?', 'Benimle yarışır mısın?', 'Aklını okuyabilirim. İnanmıyor musun?', 'İnsanlar mı daha zeki, ben mi?', 'Bir insan daha! Kolay lokma.', 'KAPIŞMA düğmesine basmaya cesaretin var mı?'];
const BOOTH = ['Telefonunu çıkar, kodu okut, kapışalım!', 'İnsanlığın sana ihtiyacı var!', 'Hepiniz birden gelin, korkmuyorum!', 'Bil bakalım ne çiziyorum?'];
let show = null, shown = 0;

export function attract(now) {
  if (!show || now > show.t0 + show.ms + 3200) {
    const [name, level, , parts] = pick(DRAWINGS.filter(d => d[0] !== show?.name && (d[1] > 1 || Math.random() < 0.25)));
    show = { name, art: trace(parts), t0: now, ms: 2600 + level * 1300, color: artColor() };
    if (!shown++) show.t0 -= show.ms * 0.55; // açılışta kâğıt boş görünmesin
    say(pick(document.body.classList.contains('booth') ? BOOTH : CALLS), 'idle');
  }
  const part = Math.min(1, (now - show.t0) / show.ms);
  if (part === 1 && show.done) return;
  const tip = paintArt(show.art, { part, zoom: 0.76, dy: -52, color: show.color, finished: part === 1 });
  if (part < 1) { if (tip) gaze(...tip); }
  else { show.done = true; if (sinceSaid() > 900) say(`${show.name}! Sıra sende, insan.`, 'win'); }
}
export const restart = () => { show = null; };

export const home = {
  name: 'home',
  enter() {
    restart();
    wipe();
    tension(false);
    document.body.className = '';
    $('modes').hidden = false;
    $('quit').hidden = true;
    $('hint').hidden = false;
    offerInstall();
    tally();
  },
  leave() { $('hint').hidden = $('offer').hidden = true; },
  frame: attract,
};
