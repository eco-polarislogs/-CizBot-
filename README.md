<div align="center">

<img src="magaza/one-cikan-1024x500.png" alt="Çizbot: İnsan mı, yapay zekâ mı?">

# Çizbot

**İnsan beyni mi önce bilecek, yapay zekâ mı?**<br>
Robotla çizim kapışması. Telefonda, bilgisayarda ve sergide.

### [▶ Hemen oyna](https://cizbot.onrender.com) · [📲 Android APK](https://github.com/eco-polarislogs/-CizBot-/releases)

![Node.js](https://img.shields.io/badge/Node.js-20%2B-2f8f4e?logo=nodedotjs&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4-10142e?logo=socketdotio)
![three.js](https://img.shields.io/badge/three.js-3B-1f6fe0?logo=threedotjs)
![PyTorch](https://img.shields.io/badge/PyTorch-model-d6336c?logo=pytorch&logoColor=white)
![Lisans](https://img.shields.io/badge/lisans-MIT-7a4fe0)

</div>

> Sunucu bir süre kullanılmadıysa uyur. İlk açılış bir dakika kadar sürebilir.

## Oyun nedir?

Çizbot, çizimleri tanımayı insanların çizimlerinden öğrenen bir robot. Bir çizim yavaş yavaş ortaya çıkar. Sen de o da aynı şeyi görürsünüz ve önce bilen kazanır. Her sonuç ortak skora yazılır: ekranı bölen şimşek, önde olan tarafın yönünde karşıya doğru ilerler.

![Kapışma modu](magaza/ekran-kapisma.png)

Çizbot kibirlidir: önce bilince laf sokar. Kaybedince vidaları, kulakları ve sonunda kafası dökülür, sonra söylene söylene kendini toplar.

## Oyun modları

| | Mod | Nasıl oynanır? |
| :-: | --- | --- |
| ⚡ | **Kapışma** | Aynı çizimi robotla birlikte izle, ondan önce bil. 3 canın var, robot 5 çizimde bir güçlenir |
| ✏️ | **Aklındakini çiz** | Önerilen kelimeyi ya da aklındakini çiz. Çizbot 4 hakta bilemezse insanlık kazanır. Onu çizersen kendini tanır ve sevinir |
| 👁️ | **Çizbot çiziyor** | Robotun 61 resminden çıkanı erken bil. Resimler ters, dönen ya da karanlıkta olabilir |
| 🤝 | **Yan yana düello** | Tek cihazda iki kişi. Biri çizer, arkadaşı ve robot tahmin eder |
| 📶 | **Online oda** | 2-8 cihaz, 4 haneli kod. Biri çizer, herkes 6 karttan robottan önce bilmeye çalışır. Çizen, robota sis bombası atabilir |
| 🖥️ | **Sergi ekranı** | Büyük ekranda QR, canlı insan - yapay zekâ skoru ve günün en iyileri |

<div align="center">
<img src="magaza/ekran-telefon.png" width="760" alt="Telefonda açılış, Kapışma ve anlatım ekranları">
</div>

**Üç zorluk:** Kolay (uykulu robot), Orta (başa baş), Zor (acımaz). Çizenin **beş kalemi** var: renk geçişli kalemi ve dört ana renk. Seviye atladıkça yeni özel kalemler açılır.

## Nasıl oynanır, ne gerekir?

| Nerede? | İnternet | Wi-Fi |
| --- | :-: | :-: |
| [cizbot.onrender.com](https://cizbot.onrender.com), her cihazda | Gerekir | Gerekmez, mobil veri de olur |
| Tek bilgisayarda, `BASLAT.bat` ile | Gerekmez* | Gerekmez |
| Telefonlar `BASLAT.bat` açık bilgisayara bağlanırken | Gerekmez* | **Hepsi aynı Wi-Fi'de olmalı** |

\* İlk kurulum internet ister. `FLASHA-KOPYALA.bat` ile hazırlanan kopya onu da istemez.

Wi-Fi ile internet aynı şey değildir. Wi-Fi, cihazları birbirine bağlar. İnterneti olmayan bir modem ya da telefon hotspot'u da bu iş için yeterlidir.

## Telefonuna yükle

- **Android:** Oyunu aç, bir kez oyna. Menüde çıkan **Yükle** düğmesine dokun.
- **iPhone:** Safari'de **Paylaş > Ana Ekrana Ekle**.
- **APK:** [cizbot.apk](https://github.com/eco-polarislogs/-CizBot-/releases) dosyasını indir. Telefon, mağaza dışından yükleme için izin ister.

Yüklenen oyunun tek kişilik modları internetsiz de çalışır.

## Kendi bilgisayarında çalıştır

**Windows:** [Node.js](https://nodejs.org) kur, `BASLAT.bat` dosyasına çift tıkla. Oyun tam ekran açılır.

**Komut satırı:**

```bash
git clone https://github.com/eco-polarislogs/-CizBot-.git cizbot
cd cizbot
npm install
npm start
```

Sonra `http://localhost:3000` adresini aç.

| Dosya | Ne yapar? |
| --- | --- |
| `BASLAT.bat` | Oyunu tam ekran açar |
| `SERGI-EKRANI.bat` | Büyük ekran görünümünü açar |
| `FLASHA-KOPYALA.bat` | Kurulum istemeyen kopyayı flash belleğe hazırlar |

## Yapay zekâ nasıl çalışıyor?

Hazır bir yapay zekâ servisi kullanılmıyor. Model bu proje için sıfırdan eğitildi.

```mermaid
flowchart LR
  A["Quick, Draw!<br>insan çizimleri"] --> B["PyTorch ile<br>eğitim"]
  B --> C["1 MB'lık<br>model dosyası"]
  C --> D["Tarayıcıda çalışır<br>tek kişilik modlar"]
  C --> E["Sunucuda çalışır<br>online odalar"]
```

Çizim 28x28 piksele küçültülür. 6 evrişim ve 2 yoğun katmandan oluşan ağ, 332 nesneden hangisi olduğunu tahmin eder. Eğitimde hiç görmediği çizimlerdeki doğruluğu:

| İlk tahminde | İlk 4 tahminde |
| :-: | :-: |
| **%53** | **%76** |

Yani robot her zaman haklı değil. Oyunu eğlenceli yapan da bu.

<details>
<summary><b>Modeli yeniden eğit</b> (Python 3.10+)</summary>

```bash
cd training
pip install -r requirements.txt
python prepare.py         # kelime başına 100 çizim
python train.py
python train.py 34 devam  # üstüne eğitim
python export.py
python self.py            # Çizbot kendini tanısın (export.py'den sonra)
python doodles.py         # Kapışma'nın nokta çizimleri
```

`python prepare.py --google --count 2000` asıl veri setinden daha çok çizim indirir. Eğitim uzar, model daha iyi olur.

</details>

## Hileye karşı

- Online modda kuralların hepsi sunucudadır. Gizli kelime, tahmin eden oyuncuların cihazına hiç gönderilmez.
- Sahte skorlar süre ve puan kontrolünden geçemez.
- Hesap, reklam, konum ve takip yok. [Gizlilik politikası](https://cizbot.onrender.com/gizlilik.html)

Bütün riskler ve çözümleri: [docs/SORUN-COZUM.md](docs/SORUN-COZUM.md)

## Proje yapısı

```
server/       HTTP + Socket.IO, oda kuralları, ortak skor, takma ad filtresi
public/       Oyunun kendisi
  js/core/      Sinir ağı (tarayıcı ve sunucu ortak kullanır)
  js/modes/     Her oyun modu ayrı dosyada
  js/robot.js   3B robot
  js/arena.js   İnsan dünyası ve robot şehri
  js/audio.js   Çalışırken üretilen müzik ve efektler
training/     Veri hazırlama ve model eğitimi
mobil/        Android paketi (Capacitor)
test/         Kural, hile ve gerçek bağlantı testleri
```

Testler: `npm test`

## Belgeler

- [Sergi günü planı](docs/SERGI.md)
- [Canlıya alma ve Google Play](docs/YAYIN.md)
- [Sorun ve çözüm dosyası](docs/SORUN-COZUM.md)

## Geliştiren

**Ecren Solmazgül**, [solmazgulecren@gmail.com](mailto:solmazgulecren@gmail.com)

## Lisanslar

Kod [MIT](LICENSE) lisanslıdır.

- Eğitim verisi: [Quick, Draw!](https://github.com/googlecreativelab/quickdraw-dataset), Google, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [quickdraw.js](https://github.com/wagenaartje/quickdraw.js) paketinden alındı, ortalanıp yeniden işlendi.
- [three.js](https://threejs.org), [Socket.IO](https://socket.io), [Express](https://expressjs.com), [Capacitor](https://capacitorjs.com): MIT
- [Baloo 2](https://fonts.google.com/specimen/Baloo+2) ve [Titan One](https://fonts.google.com/specimen/Titan+One) türevi başlık yazı tipi: SIL OFL 1.1
