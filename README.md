# Çizbot: İnsan mı, yapay zekâ mı?

![Çizbot](magaza/one-cikan-1024x500.png)

İnsanlıkla yapay zekânın çizim kapışması. Çizbot'un beyni bu proje için sıfırdan eğitildi ve oyunun içinde, telefonda bile internetsiz çalışır. Ekranı bölen çizgi, hangi taraf öndeyse karşıya doğru kayar.

![Açılış ekranı](magaza/ekran-bilgisayar.png)

## Oyun modları

| Mod | Nasıl oynanır? |
| --- | --- |
| **Kapışma** | İnsan ve robot aynı çizimi aynı anda izler, önce bilen kazanır. 3 can, 5 çizimde bir güçlenen robot |
| **Aklındakini çiz** | Önerilen kelimeyi ya da aklındakini çiz. Çizbot ipucu ister, 4 hakta tahmin eder |
| **Çizbot çiziyor** | 61 resim: ters, dönen, silinen ya da karanlıkta. Erken bilen çok puan alır |
| **Yan yana düello** | Tek cihazda iki kişi. Biri çizer, arkadaşı ve robot aynı kartlardan tahmin eder |
| **Online oda** | 2-8 cihaz, 4 haneli kod. Robot da yarışır, kartları karıştırır; çizen ona sis bombası atabilir |
| **Sergi ekranı** | Büyük ekranda QR, canlı insan - yapay zekâ skoru, günün en iyileri |

## Kullanılan teknolojiler

- **Sunucu:** Node.js, Express, Socket.IO
- **Oyun:** JavaScript, three.js, Web Audio, HTML, CSS
- **Yapay zekâ:** Python, PyTorch; tahmin kodu saf JavaScript
- **Mobil:** PWA ve Capacitor (Android)

## Çalıştırma

[Node.js](https://nodejs.org) 20 veya üstü gerekir.

```bash
npm install
npm start
```

Windows'ta `BASLAT.bat` oyunu kendi penceresinde, tam ekran açar. `SERGI-EKRANI.bat` büyük ekran görünümünü açar. Telefonlar ekrandaki QR ile katılır; aynı Wi-Fi'de olmaları gerekir. Bağlanamıyorsan okul ağı cihazları birbirinden ayırıyor olabilir: hotspot kullan ya da oyunu [canlıya al](docs/YAYIN.md).

## Belgeler

- [Sorun ve çözüm dosyası](docs/SORUN-COZUM.md): hileler, riskler, alınan önlemler, sergi kontrol listesi
- [Sergi günü planı](docs/SERGI.md)
- [Canlıya alma ve Google Play](docs/YAYIN.md)

## Proje yapısı

```
server/
  index.js        HTTP + Socket.IO, bağlantı ve mesaj sınırları, yeniden bağlanma
  room.js         Oda kuralları ve robot oyuncu (zamanlayıcısız, test edilebilir)
  world.js        İnsanlık - Çizbot ortak skoru, sahte skor denetimi
  names.js        Takma ad filtresi
public/js/
  core/           Sinir ağı; tarayıcı ve sunucu ortak kullanır
  modes/          Her oyun modu ayrı dosyada
  robot.js        3B sahne
  audio.js        Çalışırken üretilen müzik ve efektler
  progress.js     Seviye, kalemler, rozetler
mobil/            Android paketi
training/         Veri hazırlama, eğitim, dışa aktarma
test/             Kural, hile ve gerçek bağlantı testleri
```

Online modda kuralların hepsi sunucudadır. Gizli kelime, tahmin eden oyuncuların cihazına hiç gönderilmez.

```bash
npm test
```

## Yapay zekâ modeli

28x28 piksellik çizimlerde 332 nesneyi ayıran küçük bir evrişimli sinir ağı (6 evrişim, 2 yoğun katman). Eğitimde hiç görmediği çizimlerdeki doğruluğu:

- İlk tahminde: **%53**
- İlk 4 tahminde: **%76**

Yeniden eğitmek için (Python 3.10+):

```bash
cd training
pip install -r requirements.txt
python prepare.py        # kelime başına 100 çizim
python train.py
python train.py 34 devam  # üstüne eğitim
python export.py
python doodles.py        # Kapışma'nın nokta çizimleri
```

`python prepare.py --google --count 2000` asıl veri setinden daha çok çizim indirir. Eğitim uzar ama model daha iyi olur.

## Teşekkür ve lisanslar

- Eğitim verisi: [Quick, Draw!](https://github.com/googlecreativelab/quickdraw-dataset), Google, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [quickdraw.js](https://github.com/wagenaartje/quickdraw.js) paketinden alındı, ortalanıp yeniden işlendi.
- [three.js](https://threejs.org) (MIT), [Socket.IO](https://socket.io) (MIT), [Express](https://expressjs.com) (MIT), [Capacitor](https://capacitorjs.com) (MIT), [Baloo 2](https://fonts.google.com/specimen/Baloo+2) ve [Titan One](https://fonts.google.com/specimen/Titan+One) türevi başlık yazı tipi (SIL OFL 1.1)

Kod MIT lisanslıdır.
