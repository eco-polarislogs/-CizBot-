// Modelin tanıdığı ama çizmesi zevksiz ya da anlaşılması zor kelimeler: oyuncuya çizdirilmez
export const DULL = new Set(['Tablo', 'Dikiş', 'Hokey diski', 'Yoga', 'Hız treni', 'Tavan vantilatörü', 'Çin Seddi', 'Priz', 'Dirsek', 'Diz', 'Jakuzi', 'Parmaklık',
  'Şişe kapağı', 'Kamyonet', 'Atlama tahtası', 'Bahçe hortumu', 'Yangın musluğu', 'Pasaport', 'Kartpostal', 'Lambader', 'Çalı', 'Çimen', 'Gölet', 'Kadeh', 'Şişe']);

// Robotun gözünün en zayıf olduğu kelimeler (training/train.py ölçümü): çizmeye önerilmez, kartlarda çeldirici olarak kalır
const HARD = ['Istakoz', 'Keçeli kalem', 'Biftek', 'Diş macunu', 'Ayak parmağı', 'Kibrit', 'Kurbağa', 'Fasulye', 'Papağan', 'Ayı', 'Su kaydırağı', 'Trombon', 'Uçak gemisi',
  'Ejderha', 'Rakun', 'Pense', 'Baykuş', 'Kurşun kalem', 'Uyku tulumu', 'Uçan daire', 'Sivrisinek', 'Pastel boya', 'Fener', 'Keman', 'Ağız', 'Kol', 'Sekizgen', 'Şömine', 'Havuz', 'Terlik', 'Avize', 'Bulaşık makinesi'];
for (const w of HARD) DULL.add(w);
