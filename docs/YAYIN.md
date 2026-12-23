# Canlıya alma ve Google Play

## 1. Sunucuyu yayınla (sergide mobil veriyle katılmak için de gerekli)

1. Son kodu GitHub'a push et.
2. [render.com](https://render.com) hesabı aç, **New > Blueprint** ile repoyu seç. Ayarlar `render.yaml` dosyasından gelir.
3. Verdiği adresi aç, örneğin `https://cizbot.onrender.com`. Büyük ekran için sonuna `/ekran` ekle. QR artık bu adresi gösterir.

Ücretsiz planda 15 dakika kimse bağlanmazsa sunucu uyur, uyanması yaklaşık bir dakika sürer ve skor sıfırlanır. Sergi ekranı açık kaldığı sürece oyuncular mesaj gönderdikçe uyanık kalır; yine de açılıştan önce adresi bir kez aç. Kalıcı skor için ücretli plan ve disk ekleyip `DATA_DIR` değişkenine diskin yolunu yaz.

Başka bir yerde yayınlamak için `Dockerfile` da hazır. Ortam değişkenleri: `PORT`, `PUBLIC_URL` (QR'daki adres), `DATA_DIR`, `TRUST_PROXY=1` (önünde vekil sunucu varsa), `MAX_PER_IP`, `ALLOWED_ORIGINS`.

## 2. Android uygulaması

Gerekenler: Node.js 24 veya üstü, Android Studio. Uygulama kimliği `com.ecren.cizbot`; mağazaya ilk yüklemeden sonra değiştirilemez, istersen önce `mobil/capacitor.config.json` içinde değiştir.

PowerShell'de:

```
cd mobil
npm install
$env:SUNUCU="https://SENIN-ADRESIN.onrender.com"
npm run ekle
npm run ac
```

Oyunu sonra değiştirirsen `npm run guncelle` yeterli.

- **Simge:** Android Studio'da `app > New > Image Asset`, dosya `public/icons/icon-maskable-512.png`.
- **Paket:** `Build > Generate Signed App Bundle`. Anahtar dosyasını ve şifresini iki ayrı yerde yedekle, GitHub'a koyma.

Önce kendi telefonunda dene: çizim, ses, titreşim, geri tuşu, online oda, uçak modunda tek kişilik modlar.

## 3. Play Console

- Hesabın kişisel ve 13 Kasım 2023'ten sonra açıldıysa: önce en az 12 kişilik kapalı test, 14 gün kesintisiz.
- **Gizlilik politikası:** `https://SENIN-ADRESIN/gizlilik.html`. Önce dosyadaki iletişim adresini doldur.
- **Hedef kitle:** 13 yaş ve üstü. Daha küçükler seçilirse Aile politikası kuralları da uygulanır.
- **Veri güvenliği formu:** takma ad ve çizimler online odada oyun işlevi için iletilir, saklanmaz. Günün skor listesinde takma ad görünür. Reklam ve takip yok.
- **Görseller:** `magaza/` klasöründe simge ve öne çıkan görsel var. Ekran görüntülerini telefondan al.

Kurallar değişebilir, yüklemeden önce Play Console'daki güncel uyarıları oku.
