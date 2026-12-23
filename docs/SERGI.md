# Sergi günü planı

## İnsanlar nasıl oynayacak?

**Okulun bilgisayarında:** `BASLAT.bat` açık durur. Robot kendi kendine çizerek insanları çağırır. Ziyaretçi sarı **KAPIŞMA** düğmesine basar, üç adımlık anlatımı görür ve oynar. 2 dakika dokunan olmazsa oyun sıradaki kişi için başa döner.

**Kendi telefonunda:** Açılış ekranındaki QR'ı okutur, oyun tarayıcıda açılır. Kurulum yok. Kapışma skorları bilgisayardaki insanlık - yapay zekâ çubuğuna eklenir.

**Arkadaşlarıyla:** Biri "Online oda" açar, diğerleri odanın QR'ını okutur.

**İkinci ekran ya da projeksiyon varsa:** `SERGI-EKRANI.bat` dev QR'ı, canlı skoru ve günün en iyilerini gösterir.

## Telefonlar için iki yol

| | A: İnternetteki adres | B: Aynı Wi-Fi |
| --- | --- | --- |
| Nasıl? | Bilgisayarda `https://cizbot.onrender.com` açılır | Oyun okul bilgisayarında, `BASLAT.bat` ile çalışır |
| Telefon ne ister? | İnternet: mobil veri ya da herhangi bir Wi-Fi | Bilgisayarla aynı Wi-Fi. O Wi-Fi'nin interneti olması gerekmez |
| Risk | İnternet giderse durur | Okul ağı cihazları birbirinden ayırıyor olabilir |

**Wi-Fi ile internet aynı şey değil.** Wi-Fi telefonu bilgisayara bağlar, internet ikisini dış dünyaya bağlar. Plan B'de oyun bilgisayarın içinde olduğu için yalnızca Wi-Fi yeter. Telefon kullanılmayacaksa Wi-Fi da gerekmez.

**Öneri:** Asıl plan A, yedek plan B olsun. İkisini de önceden dene.

Plan B'yi kolaylaştırmak için proje klasörüne `wifi.txt` adında bir dosya koy. İlk satıra ağın adını, ikinci satıra şifresini yaz. Sergi ekranında ve "Telefonunla oyna" penceresinde Wi-Fi'ya bağlayan bir QR daha çıkar. Şifre herkese görünür: okulun ağını değil, sergi için açtığın hotspot'u kullan. Bu dosya GitHub'a gitmez.

## Flash belleğe alma

1. Flash belleği evdeki bilgisayara tak, `FLASHA-KOPYALA.bat` dosyasını aç ve sürücü harfini yaz. Oyunla birlikte Node.js de kopyalanır, okulda kurulum ve internet gerekmez.
2. Okulda flash bellekteki `cizbot` klasörünü masaüstüne kopyala.
3. İçindeki `BASLAT.bat` dosyasını aç.

Windows, Node.js için ağ izni sorarsa ve izin veremezsen oyun o bilgisayarda yine çalışır, yalnızca telefonlar bu bilgisayara bağlanamaz. O durumda plan A'yı kullan.

## Yanında götür

- `FLASHA-KOPYALA.bat` ile hazırlanmış flash bellek
- Fare, uzatma kablosu, hoparlör
- Büyük basılmış QR: `magaza/qr-cizbot.png` (yalnızca plan A'da çalışır)
- Plan A'da açılıştan 5 dakika önce adresi bir kez aç, uyuyan sunucu uyansın

## Bir gün önce

- [ ] Okulun bilgisayarında `BASLAT.bat` açıldı, robot akıcı hareket ediyor
- [ ] Bir iPhone ve bir Android telefon QR ile girip oynadı
- [ ] Aynı anda en az 5 kişi oynadı
- [ ] Oyunu hiç görmemiş biri, sen anlatmadan oynayabildi
- [ ] İnternet kapalıyken bilgisayardaki oyun çalıştı

## 20 saniyelik tanıtım

> "Bu Çizbot. Çizim tanımayı yaklaşık 29 bin insan çiziminden öğrendi. Şimdi aynı çizime birlikte bakacaksınız: insan beyni mi önce bilecek, yapay zekâ mı?"
