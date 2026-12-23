// Bu cihazdaki kalıcı kayıtlar: skor, rekor, ayarlar, koleksiyon
const KEY = 'cizbot2';
const START = {
  humans: 0, bots: 0, best: 0, clash: 0, level: 1, seen: [], gallery: [], name: '',
  xp: 0, pen: 'klasik', badges: [], guides: [], noInstall: false, beaten: 0, music: true, sound: true, buzz: true, form: 0,
};
export const save = { ...START };
try {
  const old = JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem('cizbot1') ?? '{}');
  // Yalnızca bildiğimiz ve türü doğru alanlar alınır: bozuk kayıt oyunu çökertemez
  for (const k in START) if (typeof old?.[k] === typeof START[k] && Array.isArray(old[k]) === Array.isArray(START[k])) save[k] = old[k];
  if (![0, 1, 2].includes(save.level)) save.level = 1;
} catch { /* gizli pencerede kayıt olmayabilir */ }
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* yer dolu ya da kapalı */ } }

export const pick = a => a[Math.floor(Math.random() * a.length)];
export const shuffle = a => {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const PARTICLE = { a: 'mı', ı: 'mı', e: 'mi', i: 'mi', o: 'mu', u: 'mu', ö: 'mü', ü: 'mü' };
/** "Kedi" -> "Kedi mi?" (soru ekini ses uyumuna göre seçer) */
export const asQuestion = word => `${word} ${PARTICLE[(word.toLocaleLowerCase('tr').match(/[aıeioöuü]/g) ?? ['i']).at(-1)]}?`;
