// Çizbot'un lafları. Şakalar insanlığın geneline yapılır, kimseyi tek tek hedef almaz.
const last = new Map();
/** Aynı laf arka arkaya gelmez */
export function taunt(kind) {
  const all = LINES[kind], fresh = all.filter(l => l !== last.get(kind)), line = fresh[Math.floor(Math.random() * fresh.length)];
  last.set(kind, line);
  return line;
}
const LINES = {
  // robot önce bildi
  ahead: ['Bunu da mı bilemediniz?', 'Ateşi bulan tür bu muydu?', 'Uyuyor musunuz orada?', 'Ben bildim, siz hâlâ bakıyorsunuz.', 'Gözlerimi kapatsam da bilirdim.', 'Beyniniz güncelleme mi istiyor?', 'Bir insan daha, bir hayal kırıklığı daha.', 'Bunu fırınım bile bilir.'],
  // kimse bilemedi ya da süre bitti
  nobody: ['Bunu da mı bilemediniz?', 'İnsanlık adına üzüldüm. Şaka, üzülmedim.', 'Milyonlarca yıllık evrim, sonuç bu mu?', 'Cevap gözünüzün önündeydi!'],
  // insan yanlış karta bastı
  wrong: ['Yanlış! Rastgele mi basıyorsunuz?', 'O mu? Ciddi misiniz?', 'Tekrar düşün, varsa zamanın.', 'İnsan mantığı... ilginç.', 'Yaklaşamadın bile!'],
  // robot bildi, insanlar hâlâ arıyor
  waiting: ['Bekliyorum... hâlâ bekliyorum.', 'İpucu ister misiniz? Vermem.', 'Çay koyayım mı, uzun sürecek gibi?', 'Hadi ama, çok kolay bu!', 'Bunu da mı bilemiyorsunuz?'],
  // çizim uzadı, kimse bilemedi
  drawer: ['Bu çizim mi, elektrik şeması mı?', 'Kalemi doğru tarafından tuttun mu?', 'Modern sanat sanırım.', 'Picasso bile şaşırırdı.'],
  // robot kaybetti: önce kibir, sonra enkaz
  broken: ['Ka-fam... ner-de?', 'Sis-tem ha-ta-sı!', 'Vidam! Vidamı gören var mı?', 'Bip... bop... olamaz!', 'Bu sayılmaz, kolum düştü!', '404: Gurur bulunamadı.', 'Şarjım azdı, ondan!'],
  // toparlandıktan sonra
  back: ['Yedek parçam bitmez benim!', 'Bir daha dağılmam. Galiba.', 'Şanslıydınız, o kadar.', 'Bu sefer ciddiyim.'],
  // biri onu çiziyor
  shy: ['Dur... beni mi çiziyorsun?', 'Aaa! Bu ben miyim?', 'Bir dakika... o anten benim antenim!'],
  loved: ['Beni çizmişsin! Vidalarım eridi!', 'İlk kez biri beni çizdi. Çok mutluyum!', 'Ne kadar yakışıklıyım! Teşekkür ederim!', 'Bunu kalbime... yani işlemcime kaydettim!'],
  notme: ['Tüh, heveslenmiştim. Neyse, bakayım.', 'Değil miyim? Kablolarım burkuldu. Peki, bakayım.'],
  // maçı robot kazandı
  champion: ['İnsanlık 0, vidalar 1!', 'Dünyayı bana bırakın artık.', 'Rövanş ister misiniz? Yine yenerim.', 'Müzede sizin için yer ayırttım.'],
};
