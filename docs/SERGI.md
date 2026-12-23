# Sergi günü planı

## İnsanlar nasıl oynayacak?

**Okulun bilgisayarında:** `BASLAT.bat` açık durur. Robot kendi kendine çizerek insanları çağırır. Ziyaretçi sarı **KAPIŞMA** düğmesine basar, üç adımlık anlatımı görür ve oynar. 2 dakika dokunan olmazsa oyun sıradaki kişi için başa döner.

**Kendi telefonunda:** Açılış ekranındaki QR'ı okutur, oyun tarayıcıda açılır. Kurulum yok. Kapışma skorları bilgisayardaki insanlık - yapay zekâ çubuğuna eklenir.

**Arkadaşlarıyla:** Biri "Online oda" açar, diğerleri odanın QR'ını okutur.

**İkinci ekran ya da projeksiyon varsa:** `SERGI-EKRANI.bat` dev QR'ı, canlı skoru ve günün en iyilerini gösterir.

## Telefonlar için iki yol

| | A: İnternetteki adres | B: Aynı Wi-Fi |
| --- | --- | --- |
| Nasıl? | Oyun canlıya alınır ([YAYIN.md](YAYIN.md)), bilgisayarda o adres açılır | Oyun okul bilgisayarında çalışır |
| Telefon ne ister? | Mobil veri ya da herhangi bir Wi-Fi | Bilgisayarla aynı ağ |
| Risk | İnternet giderse durur | Okul ağı cihazları birbirinden ayırıyor olabilir |

**Öneri:** Asıl plan A, yedek plan B olsun. İkisini de önceden dene.

Plan B'yi kolaylaştırmak için proje klasörüne `wifi.txt` adında bir dosya koy. İlk satıra ağın adını, ikinci satıra şifresini yaz. Sergi ekranında ve "Telefonunla oyna" penceresinde Wi-Fi'ya bağlayan bir QR daha çıkar. Şifre herkese görünür: okulun ağını değil, sergi için açtığın hotspot'u kullan. Bu dosya GitHub'a gitmez.

## Yanında götür

- Projenin `node_modules` dahil kopyası, USB bellekte
- Node.js kurulum dosyası (okul bilgisayarında kurulu olmayabilir, kurmak için yönetici izni gerekebilir)
- Fare, uzatma kablosu, hoparlör
- Büyük basılmış QR (yalnızca plan A'da: adres değişmez)

## Bir gün önce

- [ ] Okulun bilgisayarında `BASLAT.bat` açıldı, robot akıcı hareket ediyor
- [ ] Bir iPhone ve bir Android telefon QR ile girip oynadı
- [ ] Aynı anda en az 5 kişi oynadı
- [ ] Oyunu hiç görmemiş biri, sen anlatmadan oynayabildi
- [ ] İnternet kapalıyken bilgisayardaki oyun çalıştı

## 20 saniyelik tanıtım

> "Bu Çizbot. Çizim tanımayı yaklaşık 29 bin insan çiziminden öğrendi. Şimdi aynı çizime birlikte bakacaksınız: insan beyni mi önce bilecek, yapay zekâ mı?"
