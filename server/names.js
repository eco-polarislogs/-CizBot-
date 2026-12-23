// Oyuncu adlarını temizler. Büyük ekranda görünecekleri için küfür içeren adlar takma adla değişir.
const FIRST = ['Hızlı', 'Çılgın', 'Usta', 'Gizemli', 'Neşeli', 'Cesur', 'Uykusuz', 'Efsane', 'Süper', 'Sessiz'];
const SECOND = ['Kalem', 'Fırça', 'Silgi', 'Boya', 'Ressam', 'Çizgi', 'Karalama', 'Tebeşir'];
const pick = a => a[Math.floor(Math.random() * a.length)];
export const randomName = () => `${pick(FIRST)} ${pick(SECOND)}`;

// Kelime kökleri; harf yerine rakam yazılsa ya da harfler uzatılsa da yakalanır
const BLOCK = ['amk', 'amina', 'aminak', 'orospu', 'orosbu', 'sikis', 'sikey', 'siktir', 'sikik', 'yarrak', 'yarak', 'gotver', 'gavat', 'kahpe', 'pezevenk', 'ibne', 'serefsiz', 'fuck', 'bitch', 'nigger', 'hitler', 'porn'];
const EXACT = new Set(['am', 'aq', 'mk', 'oc', 'got', 'sik', 'pic', 'sex', 'seks', 'yavsak']);
const DIGIT = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
const LETTER = { ı: 'i', ğ: 'g', ü: 'u', ş: 's', ö: 'o', ç: 'c' };

const flat = text => text.toLocaleLowerCase('tr').replace(/[013457@$!]/g, c => DIGIT[c]).replace(/[ığüşöç]/g, c => LETTER[c]).replace(/[^a-z]/g, '');
const squeeze = text => text.replace(/(.)\1+/g, '$1');

export function isRude(name) {
  const all = flat(name), tight = squeeze(all);
  return BLOCK.some(w => all.includes(w) || tight.includes(squeeze(w))) || String(name).split(/\s+/).some(w => EXACT.has(flat(w))) || EXACT.has(all);
}

export function cleanName(input) {
  const name = String(input ?? '').normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 18).trim();
  return !name || isRude(name) ? randomName() : name;
}
