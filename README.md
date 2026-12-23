# Çizbot

Çizimini tahmin eden bir robotla oynanan, tarayıcıda çalışan çizim oyunu. Robotun yapay zekâ modeli bu proje için sıfırdan eğitildi ve oyunun içinde çalışır; hiçbir çizim internete gönderilmez.

## Oyun modları

| Mod | Nasıl oynanır? |
| --- | --- |
| **Aklındakini çiz** | Oyunun önerdiği kelimeyi çiz, beğenmezsen değiştir ya da kendi aklındakini çiz. Çizbot ipucu ister ve 4 hakta tahmin eder. |
| **Çizbot çiziyor** | Robot 61 resimden 8'ini çizer: ters, dönen, silinen ya da karanlıkta. Ne kadar erken bilirsen o kadar çok puan. |
| **Aynı bilgisayarda** | Biri mouse ile çizer, arkadaşı ve robot aynı 8 karttan tahmin eder. |
| **Ayrı cihazlarda** | 2-8 kişi aynı Wi-Fi'de oda koduyla buluşur. Sırayla çizilir, robot da yarışır. |

## Çalıştırma

[Node.js](https://nodejs.org) 20 veya üstü gerekir.

```bash
npm install
npm start
```

Windows'ta `BASLAT.bat` dosyasına çift tıklamak da yeterli. İlk kurulum internet ister, sonrasında oyun internetsiz çalışır.

### Ayrı cihazlarda oynamak

1. Oyunu tek bir bilgisayarda başlat. Windows Güvenlik Duvarı sorarsa **özel ağlarda** izin ver.
2. "Ayrı cihazlarda" moduna gir ve oda aç.
3. Diğerleri aynı Wi-Fi'ye bağlanıp ekrandaki adresi yazsın ya da QR kodu okutsun.

Bağlanamıyorsan ağ, cihazların birbirini görmesini engelliyor olabilir (okul ağlarında sık görülür). Bir telefonun hotspot'una bağlanıp tekrar dene.

## Proje yapısı

```
server/
  index.js        HTTP + Socket.IO sunucusu, oda kodları, mesaj sınırı
  room.js         Oda kuralları ve robot oyuncu (zamanlayıcısız, test edilebilir)
public/
  js/core/net.js  Sinir ağı ve çizimi resme çevirme; tarayıcı ve sunucu ortak kullanır
  js/modes/       Her oyun modu ayrı dosyada
  js/robot.js     3B robot (three.js)
  js/drawings.js  Robotun çizdiği resimler
  model/          Eğitilmiş model
training/         Veri hazırlama, eğitim ve dışa aktarma
test/             Oda kuralları ve gerçek bağlantı testleri
```

Online modda kuralların hepsi sunucudadır. Gizli kelime, tahmin eden oyuncuların cihazına hiç gönderilmez; robot da sunucuda düşünür.

```bash
npm test
```

## Yapay zekâ modeli

28x28 piksellik çizimlerde 332 nesneyi ayıran küçük bir evrişimli sinir ağı (6 evrişim, 2 yoğun katman). Eğitimde hiç görmediği çizimlerdeki doğruluğu:

- İlk tahminde: **%53**
- İlk 4 tahminde: **%75**

Yeniden eğitmek için (Python 3.10+):

```bash
cd training
pip install -r requirements.txt
python prepare.py        # kelime başına 100 çizim
python train.py
python export.py
```

`python prepare.py --google --count 2000` asıl veri setinden daha çok çizim indirir. Eğitim uzar ama model daha iyi olur.

## Teşekkür ve lisanslar

- Eğitim verisi: [Quick, Draw!](https://github.com/googlecreativelab/quickdraw-dataset), Google, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [quickdraw.js](https://github.com/wagenaartje/quickdraw.js) paketinden alındı, ortalanıp yeniden işlendi.
- [three.js](https://threejs.org) (MIT), [Socket.IO](https://socket.io) (MIT), [Express](https://expressjs.com) (MIT), [Baloo 2](https://fonts.google.com/specimen/Baloo+2) (SIL OFL 1.1)

Kod MIT lisanslıdır.
