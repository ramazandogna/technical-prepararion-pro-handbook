---
id: test-code-review
baslik: Code review’da neye bakarsın, nasıl geri bildirim verirsin?
soru_en: How do you approach code review, both as a reviewer and as an author?
konu: test
zorluk: kolay
onem: ek
tur: davranis
dakika: 4
etiketler: ["code-review","collaboration","pull-requests"]
kaynaklar: ["ios:test-code-review"]
ilgili: ["be-test-git","beh-feedback-seniors","beh-conflict-disagreement"]
sahip: w3
---
## Soru

Code review’a hem inceleyen hem yazan olarak nasıl yaklaşırsın? Önceliklerini ve yorum dilini örnekle anlat.

## İpuçları

1. Araçların yakalayamadığı neye insan bakmalı?
2. Aynı eleştiriyi emir olarak ve soru olarak yaz. Hangisi daha iyi sonuç verir?
3. Kendi PR’ını kolay incelenir yapan nedir?

## Kısa cevap

Önce doğruluk ve testler, sonra tasarım, güvenlik, en son okunabilirlik. Biçimi araçlara bırakırım. ==Yorumlarımı gerekçesiyle ve önem derecesiyle yazarım ki yazan kişi neyin engel, neyin öneri olduğunu bilsin.== Kendi PR’larımı küçük tutar, ilk incelemeyi kendim yaparım.

## Cevap

### İncelerken sıra

1. **Doğruluk:** İstenen işi yapıyor mu? Boş liste, hata yolu, eşzamanlı istek, veri migration’ı.
2. **Testler:** Kod yanlış olsaydı bu testler düşer miydi?
3. **Tasarım:** Doğru yerde mi? Gereksiz karmaşıklık var mı?
4. **Güvenlik ve performans:** Yetki kontrolü, girdi doğrulama, N+1 sorgu.
5. **Okunabilirlik:** Altı ay sonra gelen anlar mı?

Girinti ve import sırası Prettier ile ESLint’in işidir. İnsan yorumu harcama.

### Yorum dili

| Yerine | Şöyle |
|---|---|
| “Bu yanlış.” | "**engel:** Liste boşsa `items[0].id` hata veriyor. `items.at(0)?.id` ya da erken dönüş olabilir mi?" |
| “Böyle yazma.” | "**öneri:** Bu kontrol `OrderPolicy`’de de var. Oradan çağırırsak kural tek yerde kalır." |
| “İsim kötü.” | "**nit:** `data` yerine `unpaidOrders` daha çok şey söyler." |

- Kodu eleştir, kişiyi değil.
- İyi çözümü de yaz. Neyin tekrarlanacağını gösterir.
- Üç turdan uzun süren tartışmayı kısa bir görüşmeye taşı, kararı PR’a yaz.
- Hızlı dön. Bekleyen PR bir insanı bekletir.

### Yazarken

- Tek amaç, küçük değişiklik. Refactor ile davranış değişikliğini ayır.
- Açıklama: ne, neden, nasıl test edilir, risk. Arayüzde ekran görüntüsü.
- Göndermeden önce kendi diff’ini baştan sona oku.
- Her yoruma cevap ver. ==Katılmıyorsan gerekçeni yaz, sessizce geçme.==

## Aklında kalsın

- Doğruluk ve test önce, stil en son.
- Engel, öneri, nit: derecesini yaz.
- Küçük PR, iyi açıklama.
- Amaç haklı çıkmak değil, hatayı erken bulmak ve bilgi paylaşmak.

## Tuzaklar

- On stil yorumu yazıp mantık hatasını kaçırmak.
- 2000 satırlık PR’a okumadan onay vermek. Bölünmesini iste.

## Devamı sorulabilir

- Senden kıdemli birinin PR’ını nasıl incelersin?
- Yapay zekâ ile yazılmış bir PR’da neye daha çok bakarsın?
