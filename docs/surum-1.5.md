# v1.5: analiz, bulgular, yapılacaklar

Hedef: uygulamayı ilk kez açan biri her bölümün ne işe yaradığını hemen anlasın, okurken zorlanmasın, rahatça gezinsin.

Yöntem: 17 ekran, 4 cihaz boyutu (1440×900, 1112×834, 834×1112, 412×892). Taşma ve yazı boyutu betikle ölçüldü, gerisi ekran görüntülerinden ve koddan okundu.

## Kurallar

Kararlar bu ölçütlere dayanır. Yeni ekran eklerken de geçerlidir.

1. **Tek ana iş (Von Restorff):** her ekranda tek bir dolu renkli düğme olur. Gerisi sessiz kalır.
2. **Başlık basamakları:** bölüm başlığı en az gövdenin iki katıdır, altında bölümün ne işe yaradığını söyleyen bir cümle durur.
3. **Fayda önce, teknik sonra:** "26 dk. önce toplandı" gibi bilgi ekranda durmaz. Merak eden balonda görür.
4. **Açılışta sığar:** ekran açıldığında kaymaz. Ayrıntı açılınca kayabilir.
5. **Tıklanan belli olur:** tıklanan kartın ok işareti, kenarı ve üstüne gelince tepkisi vardır. Tıklanmayanın yoktur.
6. **Az seçenek (Hick), büyük hedef (Fitts):** dokunmatik ekranda düğme en az 38 px.
7. **Renk tek başına anlam taşımaz:** yanında sayı, simge ya da yazı olur. Yazı karşıtlığı en az 4,5.
8. **Hareket bir şey anlatır:** nereden geldi, ne değişti. Azaltılmış hareket ayarında durur.

## Bulgular

### A. Ana ekran
- A1 Soru başlığı 26 px ve ana renkte, karşılama ve Başla ile yarışıyor.
- A2 Uzun adda selam satırı beklenmedik yerden bölünüyor.
- A3 Seri yalnızca kartta. Karşılamada görünmüyor.
- A4 Haberler dar bir köşede üç satır. Hangi satırın yeni haber olduğu seçilmiyor, tıklayınca siteden çıkarıyor.
- A5 Tıklanan kartla bilgi kartı aynı görünüyor.

### B. Bölümler
- B1 Bölüm başlıklarının hepsi 22 px, ana ekranda selam 78 px. Basamak yok.
- B2 Ayarlar'ın yedi bölümünde, Notlar'da ve Haberler'de açıklama yok ya da teknik.
- B3 Gereksiz metin: toplanma zamanı, "yukarıdan bir araç seç", "bilgisayarındaki yedek dosyasını seç", "adresini yeni sekmede aç".

### C. Sığma (açılıştaki taşma, px)

| Ekran | Masaüstü | Yatay tablet | Dik tablet | Telefon |
|---|---|---|---|---|
| Kitaplık | 145 | 312 | 992 | 1212 |
| Yollar | 114 | 525 | 58 | 1131 |
| Haberler | 955 | 1050 | 760 | 1227 |
| Görünüm | 1331 | 1462 | 1040 | 1141 |
| Kimlik | 124 | 207 | 0 | 100 |
| Sürümler | 110 | 258 | 0 | 182 |

Soru listesi, yol haritası ve soru ekranı ayrıntıdır, kayabilir.

### D. Haberler
- D1 Sayfalama yok, kategori görünmüyor, başlıklar yalnızca İngilizce.
- D2 Yeni haber gelince haber verilmiyor.
- D3 Toplayıcı üç saatte bir çalışıyor. Altı saat yeter.

### E. Çentik
- E1 Kaçan bildirim geri açılamıyor.
- E2 Müzik çalarken çentikten parça değiştirilemiyor.

### F. Topluluk
- F1 Uygulamayı başkasının da kullandığı hissedilmiyor.

### G. Sürüm notları ve README
- G1 Not türü belirsiz: yenilik mi, düzeltme mi, iyileştirme mi.
- G2 Büyük ve küçük sürüm aynı görünüyor.
- G3 README kısa ve görselsiz. Katkı rehberi yok.

## Kararlar

- **Karşılama iki satır:** üstte "İyi akşamlar," altta ad ve alev. Ad hep satır başında durduğu için uzunluğu düzeni bozmaz, seri sayısı da adın yanına düşer.
- **Haberler ana ekranda bülten olur:** karşılamanın sağında dört başlık. Başlığa basınca ayrıntı balonu açılır, siteye yalnızca Haberler penceresi götürür.
- **Çeviri GitHub Actions içinde yapılır:** açık kaynak TranslateGemma 4B, llama.cpp ile. Yalnızca yeni başlıklar çevrilir. Herkese açık depoda ücretsizdir. Çeviri olmazsa özgün başlık görünür.
- **Hatıra defteri sunucusuzdur:** textdb.dev üzerinde tek kayıt, 20 satır. Yenisi gelince en eskisi düşer. Gelen her satır okunurken de denetlenir, çünkü adres herkese açıktır.
- **Etiketler yazının sonunda durur:** soru, bölüm ve sosyal hesap seçilerek eklenir. Yazının içine gömmek telefon klavyelerinde sorun çıkarır.

## Yapılacaklar

- [x] 1. Başlık basamakları, her bölüme açıklama, gereksiz metinlerin temizliği (B1, B2, B3)
- [x] 2. Ana ekran: iki satırlı karşılama, alevli seri, sessiz soru, belirgin kartlar (A1, A2, A3, A5)
- [x] 3. Toplayıcı: özet, Türkçe çeviri, altı saatlik aralık (D1, D3)
- [x] 4. Haberler: bülten, balon, rozet, sayfalama, yeni haber bildirimi (A4, D1, D2)
- [x] 5. Çentik: son bildirimi yeniden açma, müzik düğmeleri (E1, E2)
- [x] 6. Hatıra defteri (F1)
- [x] 7. Açılışta sığan ekranlar (C)
- [x] 8. Sürüm notlarında tür rozeti, süzgeç ve sürüm rengi (G1, G2)
- [x] 9. Geçişler, renkler ve SEO taraması
- [x] 10. README, katkı rehberi, görseller (G3)
