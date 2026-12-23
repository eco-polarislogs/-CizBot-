# Canlıya alma ve Google Play

## 1. Sunucuyu yayınla (sergide mobil veriyle katılmak için de gerekli)

1. Son kodu GitHub'a push et.
2. [render.com](https://render.com) hesabı aç, **New > Blueprint** ile repoyu seç. Ayarlar `render.yaml` dosyasından gelir.
3. Verdiği adresi aç, örneğin `https://cizbot.onrender.com`. Büyük ekran için sonuna `/ekran` ekle. QR artık bu adresi gösterir.

Ücretsiz planda 15 dakika kimse bağlanmazsa sunucu uyur, uyanması yaklaşık bir dakika sürer ve skor sıfırlanır. Sergi ekranı açık kaldığı sürece oyuncular mesaj gönderdikçe uyanık kalır; yine de açılıştan önce adresi bir kez aç. Kalıcı skor için ücretli plan ve disk ekleyip `DATA_DIR` değişkenine diskin yolunu yaz.

Başka bir yerde yayınlamak için `Dockerfile` da hazır. Ortam değişkenleri: `PORT`, `PUBLIC_URL` (QR'daki adres), `DATA_DIR`, `TRUST_PROXY=1` (önünde vekil sunucu varsa), `MAX_PER_IP`, `ALLOWED_ORIGINS`.

## 2. Android uygulaması

`main` dalına her push'ta GitHub testleri çalıştırır, APK'yı derler ve **Releases** sayfasına koyar (`.github/workflows/apk.yml`). Bilgisayarına bir şey kurman gerekmez. Durumu deponun **Actions** sekmesinden izle.

Bu APK deneme anahtarıyla imzalıdır: elden dağıtmak ve sergi için uygundur, Play Console'a yüklenmez.

**Play Console paketi (.aab) için** kendi yayın anahtarın gerekir. Android Studio ile bir `.jks` anahtarı oluştur, iki ayrı yerde yedekle, GitHub'a dosya olarak koyma. Sonra depoda **Settings > Secrets and variables > Actions** altına şunları ekle:

| Ad | Değer |
| --- | --- |
| `ANAHTAR_BASE64` | Anahtar dosyasının base64 hali: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("anahtar.jks"))` |
| `ANAHTAR_SIFRE` | Anahtar dosyasının şifresi |
| `ANAHTAR_ADI` | Anahtarın adı (alias) |
| `ANAHTAR_ADI_SIFRE` | O anahtarın şifresi |

Bir sonraki derlemede `play-console-paketi` dosyası Actions sayfasında çıkar.

Uygulama kimliği `com.ecren.cizbot`; mağazaya ilk yüklemeden sonra değiştirilemez. Bilgisayarında derlemek istersen: `cd mobil`, `npm install`, `$env:SUNUCU="https://cizbot.onrender.com"`, `npm run ekle`, `npx cap open android` (Node.js 24 ve Android Studio gerekir).

## 3. Play Console

- Hesabın kişisel ve 13 Kasım 2023'ten sonra açıldıysa: önce en az 12 kişilik kapalı test, 14 gün kesintisiz.
- **Gizlilik politikası:** `https://cizbot.onrender.com/gizlilik.html`.
- **Hedef kitle:** 13 yaş ve üstü. Daha küçükler seçilirse Aile politikası kuralları da uygulanır.
- **Veri güvenliği formu:** takma ad ve çizimler online odada oyun işlevi için iletilir, saklanmaz. Günün skor listesinde takma ad görünür. Reklam ve takip yok.
- **Görseller:** `magaza/` klasöründe simge ve öne çıkan görsel var. Ekran görüntülerini telefondan al.

Kurallar değişebilir, yüklemeden önce Play Console'daki güncel uyarıları oku.
