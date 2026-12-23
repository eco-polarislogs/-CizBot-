# Çizbot sorun ve çözüm dosyası

Riskler araştırıldı, her biri için çözüm yazıldı ve sırayla uygulandı. Durumlar:

- **Çözüldü:** kod yazıldı ve denendi
- **Hazır:** kod ya da belge tamam, son adımı sen yapacaksın
- **Sende:** yalnızca gerçek cihazda ya da senin hesabında yapılabilir

## 1. Hileler

| No | Sorun | Çözüm | Nerede | Durum |
| --- | --- | --- | --- | --- |
| H1 | Tarayıcı araçlarıyla gizli kelimeyi görmek | Kelime, tahmin edenlerin cihazına hiç gönderilmez. Kurallar sunucuda | `server/room.js` | Çözüldü |
| H2 | Çizmek yerine kelimeyi yazmak | "Yazı yazıyor!" düğmesi. Tahmin edenlerin çoğunluğu basarsa tur iptal, puanlar silinir | `flag()` | Çözüldü |
| H3 | Kartlara hızlıca basıp deneme yanılma | Yanlış karttan sonra 3 saniye kilit, o kart kapanır. Kapışma'da yanlış kart can götürür | `guess()`, `clash.js` | Çözüldü |
| H4 | Sahte skor göndermek | Sonuç ancak oyunun başında alınan tek kullanımlık biletle kabul edilir. Süreye ve tura göre imkânsız puanlar reddedilir | `server/world.js` | Çözüldü |
| H5 | "Bilemedin" diyerek robotu haksız yenmek | Önerilen kelimede oyun doğruyu bilir, itiraz eder. Kendi kelimende yapılan oyunlar ortak skora sayılmaz | `mind.js` | Çözüldü |
| H6 | Oda kodlarını tek tek denemek | Bağlantı başına deneme sınırı, sonra bekletme | `server/index.js` | Çözüldü |
| H7 | Bir koltuğa iki cihazla girmek | Koltuk gizli anahtarla korunur, yeni cihaz bağlanınca eskisi düşer | `resume` | Çözüldü |
| H9 | Robotun tahminini ekranda görüp kopya çekmek | Kapışma ve düelloda robotun kelimesi değil, yalnızca ne kadar emin olduğu görünür | `clash.js`, `duel.js` | Çözüldü |
| H8 | Cihazdaki kaydı değiştirip seviye atlamak | Yalnızca kendi kalemlerini etkiler, ortak skora etkisi yok. Bozuk kayıt oyunu çökertmez | `store.js` | Çözüldü |

Kalan risk: Kapışma tek kişilikte cihazda çalışır. Kod bilen biri, insanın yapabileceği sınırların içinde kalan sahte bir skor gönderebilir. Ödüllü bir yarışma yapılacaksa bu mod da sunucuya taşınmalı.

## 2. Oyuncu davranışı ve içerik

| No | Sorun | Çözüm | Nerede | Durum |
| --- | --- | --- | --- | --- |
| D1 | Küfürlü takma ad büyük ekranda çıkar | Filtre: harf yerine rakam, uzatılmış harf dahil. Yakalanan ad "Hızlı Fırça" gibi bir ada döner | `server/names.js` | Çözüldü |
| D2 | Uygunsuz çizim büyük ekranda çıkar | Sergi ekranı oyuncu çizimi göstermez, yalnızca robotun kendi resimlerini gösterir | `booth.js` | Çözüldü |
| D3 | Sohbette taciz | Sohbet yok, 6 hazır tepki var ve onlar da sınırlı | `emote()` | Çözüldü |
| D4 | Çizen kişi hiç çizmez | 15 saniye çizilmezse tur geçilir. Kelime seçmezse 12 saniyede otomatik seçilir | `tick()` | Çözüldü |
| D5 | Biri oyunu yarıda bırakır | Yeri 25 saniye saklanır, dönmezse sıra devam eder, oda sahibi kendiliğinden değişir | `drop()`, `leave()` | Çözüldü |

## 3. Bağlantı ve sergi

| No | Sorun | Çözüm | Nerede | Durum |
| --- | --- | --- | --- | --- |
| S1 | Telefon kilitlenince oyundan düşmek | Aynı koltuğa otomatik dönüş, o ana kadarki çizim geri gelir | `resume()` | Çözüldü |
| S2 | Okul Wi-Fi'ı cihazların birbirini görmesini engeller | Canlı sunucu: QR internet adresini gösterir, telefonlar mobil veriyle de girer | `render.yaml` | Hazır |
| S3 | İnternet hiç yok | Bilgisayar ve telefonlar bir hotspot'a bağlanır, oyun yerel ağda çalışır | `BASLAT.bat` | Sende: okulda dene |
| S4 | Bilgisayar yavaş, robot takılıyor | Görüntü kalitesi kendiliğinden düşer. Telefonda saniyede 30 kare | `robot.js` | Çözüldü |
| S5 | 3B desteklenmiyor | Robotun yüzü düz olarak gösterilir, oyun çalışır | `robot.js` | Çözüldü |
| S6 | Oyuncu standı bırakıp gider | 2 dakika dokunulmazsa menüye döner | `main.js` | Çözüldü |
| S7 | Elektrik gider, skor silinir | Skor önce geçici dosyaya yazılır, sonra yerine konur | `world.js` | Çözüldü |
| S13 | Gerçek telefon denemesinde (Galaxy S25, Chrome) bulunanlar: tam ekran uyarısı kartları örtüyor, klavye oda düğmesini kapatıyor, "Başlat" ile "Odadan çık" yer değiştiriyor | Tam ekrana geçişte geri sayım 3 saniye uzar, klavye kendiliğinden açılmaz, düğmelerin yeri sabit | `ui.js`, `index.html`, `style.css` | Çözüldü |
| S12 | Ücretsiz sunucunun işlemcisi zayıf, robot ağır düşünür | Hesaplama WebAssembly ile 6 kat hızlandı. Desteklemeyen cihazda JavaScript sürümü çalışır | `net.js`, `training/conv.c` | Çözüldü |
| S11 | Telefonda robot çok küçük, konuşma balonu görünmüyor | Dikey düzen baştan yazıldı: robot kâğıdın arkasından bakar, balonu yanındadır, kâğıt kalan yere göre büyür. 320x568'den 1366x768'e kadar denendi | `style.css` | Çözüldü |
| S9 | Ziyaretçi QR'ı göremez ya da Wi-Fi'ya bağlanamaz | QR açılış ekranında durur. `wifi.txt` dosyası varsa Wi-Fi'ya bağlayan ikinci bir QR da çıkar | `main.js`, `readWifi()` | Çözüldü |
| S10 | Kalabalıkta takılma | Robotun düşünmesi odalara paylaştırıldı. 80 sanal cihaz ve 19 odada en kötü gecikme 649 ms'den 13 ms'ye indi | `server/index.js` | Çözüldü |
| S8 | Güvenlik duvarı telefonları engeller | İlk açılışta "özel ağlar" için izin ver | | Sende |

## 4. Eğlence ve denge

| No | Sorun | Çözüm | Nerede | Durum |
| --- | --- | --- | --- | --- |
| E1 | Robot hep doğru biliyor | Emin değilken ağzından yanlış kelime kaçar. Son oyunlarda öndeyse şaşkınlaşır, gerideyse toparlanır | `brain.js`, `room.js` | Çözüldü |
| E2 | Robot çizim bitmeden biliyor | Gözünü kapatır, sonra yavaş yavaş odaklanır | `focusRead()` | Çözüldü |
| E3 | Oyuncunun robota karşı kozu yok | Sis bombası robotu kör eder. Robot da kartları karıştırır | `smoke()` | Çözüldü |
| E4 | Tek kişi sıkılır | Kapışma: 5 çizimde bir robot sürüm atlar, hızlanır, renk değiştirir | `clash.js` | Çözüldü |
| E5 | Tekrar oynamak için sebep yok | Seviye, 7 kalem, 8 rozet, rekor, günün en iyileri | `progress.js` | Çözüldü |
| E8 | Online odada robot hiç bilemiyor, oyun tatsızlaşıyor | Robot eskiden 8 saniye bakmıyor, 14 saniye bulanık görüyordu; arkadaş bilince tur da bitiyordu. Artık ilk çizgiden 3 saniye sonra bakıyor, eminliği canlı görünüyor ve herkes bilince bir "son şans" alıyor. Gerçek insan çizimleriyle yapılan 120 turluk denemede (Orta) robot %43 önce bildi, %47 son şansta bildi, %11 bilemedi | `server/room.js` | Çözüldü |
| E10 | Robot ya hep kazanıyor ya da hiç kazanamıyor | Robot, insanların kaç saniyede bildiğini ölçer ve o süreye göre oynar. Geride kalınca hırslanır, öne geçince gevşer. Simülasyonda hızlı oyunculara karşı turların %50'sini önce biliyor, maçların üçte birinden fazlasını alıyor | `server/room.js` | Çözüldü |
| E11 | Robotun kişiliği zayıf | Önce bilince laf sokar, kaybedince parçaları kopar, maçı kaybedince tamamen dağılıp kendini toplar. Laflar insanlığın geneline, kimseyi tek tek hedef almaz | `taunts.js`, `crash.js` | Çözüldü |
| E12 | Zorluk ayarı ayarlarda gizli kalıyor | Oyuna girerken üç büyük düğme çıkar, online odada zorluğu oda sahibi seçer. Sergide yeni ziyaretçi gelince Orta'ya döner | `guide.js`, `online.js` | Çözüldü |
| E9 | Robotun tanımakta zorlandığı kelimeler çıkıyor | Ölçümde en zayıf 32 kelime çizim önerilerinden çıkarıldı | `words.js` | Çözüldü |
| E7 | İlk kez gelen kuralı bilmez | Üç adımlık resimli anlatım ve robotun beklediği bir ısınma çizimi. Sergi bilgisayarında her yeni ziyaretçiye yeniden çıkar | `guide.js` | Çözüldü |
| E6 | Zorluk ayarı tahminle yapılmış | Bilgisayar ölçümüyle kuruldu, gerçek oyuncuyla son ayar gerekli | `clash.js` | Sende: 5-10 kişiyle dene |

## 5. Güvenlik

| No | Sorun | Çözüm | Nerede | Durum |
| --- | --- | --- | --- | --- |
| G1 | Sunucuyu mesaja boğmak | Saniyede 60 mesaj, ağ adresi başına bağlantı, mesaj boyutu ve oda sayısı sınırı | `server/index.js` | Çözüldü |
| G2 | Bozuk veriyle sunucuyu çökertmek | Her mesaj denetlenir, geçersiz olan yok sayılır | `room.js` | Çözüldü |
| G3 | Ada kod yazıp çalıştırmak (XSS) | Adlar yalnızca metin olarak basılır, sayfada dışarıdan kod çalışması yasak | `index.js` | Çözüldü |
| G4 | Başka siteden oyuncu adına bağlanmak | Yalnızca oyunun kendi adresi ve Android uygulaması kabul edilir | `allowRequest` | Çözüldü |
| G5 | Kişisel veri toplamak | Hesap, konum, reklam ve takip yok | `gizlilik.html` | Çözüldü |

## 6. Canlı yayın ve Google Play

| No | Sorun | Çözüm | Nerede | Durum |
| --- | --- | --- | --- | --- |
| P1 | "Web sitesi" gibi görünür, mağaza reddeder | Oyun uygulamanın içinde, çevrimdışı çalışır. Tam ekran, titreşim, ses, ilerleme var | `mobil/` | Hazır |
| P2 | Eski Android sürümü hedeflemek | Google en az Android 16 (API 36) istiyor, kurulan Capacitor 9 paketi API 37 hedefliyor | `mobil/package.json` | Hazır |
| P3 | Yeni kişisel hesapta 12 kişiyle 14 günlük kapalı test | Hesabın 13 Kasım 2023'ten sonra açıldıysa geçerli. 15-20 kişi topla, bırakan olur | `docs/YAYIN.md` | Sende |
| P4 | Gizlilik politikası zorunlu | Sayfa ve iletişim adresleri hazır | `gizlilik.html` | Çözüldü |
| P5 | 13 yaş altı seçilirse Aile politikası kuralları | Hedef kitleyi 13+ seçmek en kolayı. Reklam ve sohbet olmaması işini kolaylaştırır | Play Console | Sende |
| P6 | Ücretsiz sunucu uyur, skor sıfırlanır | Render'ın ücretsiz planı 15 dakika hareketsizlikte uyur ve dosyaları siler. Sergi günü sergi ekranını açık tut ya da ücretli plana geç | `docs/YAYIN.md` | Sende |
| P7 | İmza anahtarı GitHub'a gider | `.gitignore` anahtar dosyalarını dışarıda tutar | `.gitignore` | Çözüldü |

## Sergiden önce kontrol listesi

- [ ] `BASLAT.bat` okul bilgisayarında açılıyor
- [ ] Telefon QR ile giriyor (Wi-Fi ve hotspot ayrı ayrı denendi)
- [ ] İki telefonla online oda baştan sona oynandı
- [ ] Oyun sırasında telefon kilitlenip açıldı, oyuna dönüldü
- [ ] Ses düzeyi salonda duyuluyor ama rahatsız etmiyor
- [ ] 5-10 kişi Kapışma oynadı, robot ne çok kolay ne çok zor
- [ ] Yedek: klasörün `node_modules` dahil kopyası USB bellekte
