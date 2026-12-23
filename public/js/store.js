// Bu bilgisayardaki kalıcı kayıtlar: skor, rekor, zorluk, müze
const KEY = 'cizbot1';
export const save = { humans: 0, bots: 0, best: 0, level: 1, seen: [], gallery: [] };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY)) ?? {}); } catch { /* gizli pencerede kayıt olmayabilir */ }
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* önemli değil */ } }

export const pick = a => a[Math.floor(Math.random() * a.length)];
export const shuffle = a => {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const PARTICLE = { a: 'mı', ı: 'mı', e: 'mi', i: 'mi', o: 'mu', u: 'mu', ö: 'mü', ü: 'mü' };
/** "Kedi" -> "Kedi mi?" (soru ekini ses uyumuna göre seçer) */
export const asQuestion = word => `${word} ${PARTICLE[(word.toLocaleLowerCase('tr').match(/[aıeioöuü]/g) ?? ['i']).at(-1)]}?`;
