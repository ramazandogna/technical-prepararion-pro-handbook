---
id: test-pyramid-vs-trophy
baslik: Neredeyse hiç testi olmayan bir projede test karışımını nasıl kurarsın?
soru_en: You join a full-stack team with almost no tests. How would you decide how many unit, integration and end-to-end tests to write? Mention the pyramid and the trophy.
konu: test
zorluk: kolay
onem: sart
tur: tasarim
dakika: 6
etiketler: ["test-strategy","unit-tests","integration-tests","e2e"]
kaynaklar: ["ios:test-pyramid-vs-trophy","sbe:be-test-pyramid","sbe:fe-test-pyramid"]
ilgili: ["test-levels-mc","test-doubles","test-e2e-strategy","test-coverage-limits"]
sahip: w3
---
## Soru

Full stack bir TypeScript ürününde neredeyse hiç test yok. Ne kadar unit, integration ve E2E test yazacağına nasıl karar verirsin? Test piramidi ile testing trophy’yi de anlat.

## İpuçları

1. Her seviye bir ödünleşimdir: hız ve kesinlik mi, gerçeğe yakınlık mı?
2. Trophy, unit testlerin altına bir katman daha koyar ve ağırlığı başka bir seviyeye verir. Hangileri?
3. Yüzde söyleme. Üründe hangi hata en çok zarar verir, oradan başla.
4. Strict tip ve lint, para akışları için birkaç E2E, yeni kod için integration, karmaşık mantık için unit, her bug için regresyon testi.

## Kısa cevap

Her riski, onu gerçekten yakalayan en ucuz seviyede test ederim. Piramit çok unit ve az E2E der; trophy en büyük payı integration’a verir, tabana statik analizi koyar. ==İkisi de aynı şeyi söyler: çok hızlı test, az yavaş test; biçim hedef değil sonuçtur.==

## Cevap

### Seviyeler

| | Ne test eder? | Artısı | Eksisi |
|---|---|---|---|
| **Unit** | Tek fonksiyon ya da sınıf, bağımlılık taklit | Hızlı, hatayı tam gösterir | Parçaların birlikte çalıştığını göstermez |
| **Integration** | Birkaç parça birlikte, gerçek DB ya da gerçek child bileşenler | Gerçeğe yakın | Kurulum ister, daha yavaş |
| **E2E** | Bütün sistem, tarayıcıdan | En çok güven | Yavaş, kırılgan, sebebi zor bulunur |

### Piramit ve trophy

- **Piramit** (Mike Cohn): geniş unit tabanı, orta integration, dar E2E tepesi.
- **Trophy** (Kent C. Dodds): altta statik analiz (TypeScript, ESLint), ince unit, **en geniş katman integration**, tepede birkaç E2E. Gerekçesi: arayüzde hataların çoğu parçaların birleştiği yerde çıkar.

Backend’de de durum benzer. JPA sorgusu, serileştirme ve güvenlik ayarı mock ile doğrulanamaz, integration testin değeri orada yüksektir.

### İlk haftalardaki plan

1. Strict TypeScript ve lint’i CI’da zorunlu yap. En ucuz katman.
2. **Para akışlarına** birkaç E2E: kayıt, ana iş, ödeme.
3. Dokunduğun her kod için integration testi: API’yi gerçek test veritabanıyla, bileşeni gerçek child’ları ve taklit edilmiş ağ ile.
4. Çok dallı saf mantığa unit test: fiyat, tarih, eşleştirme.
5. Her bug için, onu yakalayan en alt seviyede bir test.

Eski kodun tamamına geriye dönük test yazmaya kalkma. Değişen yere yaz.

```ts
// Saf mantık: sınır değerleri ucuza ve yoğun test et
it.each([
  [99.99, 0],
  [100, 10],
  [500, 75],
])('tutar %d ise indirim %d', (total, discount) => {
  expect(calculateDiscount(total)).toBe(discount)
})
```

### İyi test nasıl anlaşılır?

- Deterministik ve bağımsız: sırası değişince de geçer.
- Davranışı test eder. ==İç yapı değişince kırılıyorsa testin kendisi sorundur.==
- Given / When / Then diye okunur.
- Kırıldığında gerçek bir hatayı gösterir.

Gerekince görsel regresyon, axe ile erişilebilirlik ve servisler arası contract testleri eklenir.

## Aklında kalsın

- Her riski yakalayan en ucuz seviye.
- Piramit ile trophy çelişmez.
- Biçim sonuçtur, kota değil.
- Riskten başla: önce para akışları.

## Tuzaklar

- Yalnızca E2E yazmak: yavaş ve kararsız.
- Her şeyi mock’layan unit testlerle yetinmek: testler yeşil, production kırık.

## Devamı sorulabilir

- Integration testlerini nasıl hızlı tutarsın?
- Bir scraping hattında eşleştirme mantığını hangi seviyede test edersin?
