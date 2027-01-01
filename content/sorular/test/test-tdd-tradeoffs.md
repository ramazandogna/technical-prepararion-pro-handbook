---
id: test-tdd-tradeoffs
baslik: TDD’yi ne zaman kullanırsın, ne zaman kullanmazsın?
soru_en: Do you practise TDD? When would you use it and when not?
konu: test
zorluk: orta
onem: ek
tur: karsilastirma
dakika: 4
etiketler: ["tdd","workflow","regression-tests"]
kaynaklar: ["ios:test-tdd-tradeoffs","sbe:fe-test-tdd"]
ilgili: ["test-pyramid-vs-trophy","test-doubles"]
sahip: w3
---
## Soru

“TDD uyguluyor musun?” diye soruldu. Dürüst bir cevap ver: nerede işe yarar, nerede yavaşlatır? Şirket adlarını karşılaştırma için sadeleştiren bir fonksiyonu test ederek geliştir.

## İpuçları

1. Döngü üç kelimedir. Adımlar neden küçük tutulur?
2. Davranışı baştan biliyorsan testi önce yazmak sana ne söyletir?
3. Ne yapacağını henüz bilmiyorsan ilk yazdığın testlere ne olur?

## Kısa cevap

Kuralı belli, köşe durumu çok mantıkta ve bug düzeltirken testi önce yazarım; keşif ve hızla değişen görsel işte yazmam. ==Değişmeyen kuralım: her bug için önce onu üreten, düşen bir test.== Özelliklerde testi kodla birlikte yazarım, testsiz yeni davranış birleştirmem.

## Cevap

### Döngü

1. **Red:** Düşen küçük bir test yaz. Düştüğünü gör.
2. **Green:** Geçecek en basit kodu yaz.
3. **Refactor:** Testler yeşilken yapıyı düzelt.

Düştüğünü görmek önemlidir. Hiç düşmeyen test bir şeyi sınamıyor olabilir.

### Örnek

```ts
it.each([
  ['Acme Inc.', 'acme'],
  ['  ACME, INC ', 'acme'],
  ['Acme Ltd. Şti.', 'acme'],
  ['İncir Gıda A.Ş.', 'incir gıda'],
  ['Limitless Tools', 'limitless tools'], // ek değil, adın parçası
])('%s -> %s', (input, expected) => {
  expect(normalizeCompany(input)).toBe(expected)
})
```

```ts
const SUFFIX = /[\s,]+(inc|llc|ltd\.?\s*şti|ltd|a\.ş)\.?$/u

export function normalizeCompany(name: string): string {
  return name.trim().toLocaleLowerCase('tr').replace(SUFFIX, '').trim()
}
```

Tabloyu önce yazmak iki karar aldırdı: ekler yalnızca **sonda** silinir, küçültme Türkçe kurala göre yapılır. Bu kurala göre `Inc` küçülünce `ınc` olur, yani ilk iki satır düşer. Red adımı tasarım hatasını kod yayılmadan gösterdi. Düzeltme:

```ts
const SUFFIX = /[\s,]+([iı]nc|llc|ltd\.?\s*şti|ltd|a\.ş)\.?$/u
```

### Nerede işe yarar?

- Parser, tarih, fiyat, eşleştirme, reducer, validation şeması.
- Bug düzeltme: test hem düzeltmeyi kanıtlar hem geri gelmesini önler.
- API tasarımı: önce çağıran kodu yazınca arayüzün rahat olup olmadığı görülür.

### Nerede yavaşlatır?

- **Keşif:** Ne yapacağını bilmiyorsan testler çöpe gider. Önce dene, kalan koda test yaz.
- **Görsel düzen:** Hızla değişir, gözle ya da görsel regresyonla denetlenir.
- **İnce yapıştırma kodu:** Sonradan yazılan bir integration testi daha değerlidir.

Bedelini de söyle: başta yavaştır, ==iç yapıya bağlı test yazarsan refactor’ı kolaylaştırmak yerine zorlaştırır.==

## Aklında kalsın

- Red, green, refactor; küçük adımlar.
- Mantık ve bug’da önce test.
- Keşifte önce deneme.
- Davranışı test et, iç yapıyı değil.

## Tuzaklar

- Uygulamadığın halde “her yerde katı TDD yapıyorum” demek.
- “TDD zaman kaybı” deyip tasarım faydasını bilmemek.

## Devamı sorulabilir

- Testi olmayan eski bir fonksiyonu değiştirmen gerekiyor. Nasıl başlarsın?
- React bileşeninde TDD nasıl görünür?
