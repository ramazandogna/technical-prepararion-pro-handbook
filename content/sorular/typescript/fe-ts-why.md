---
id: fe-ts-why
baslik: TypeScript projeye ne kazandırır, neyi garanti etmez?
soru_en: Why use TypeScript? What do static typing and inference give you, and where are the limits?
konu: typescript
zorluk: kolay
onem: sart
tur: kavram
dakika: 4
etiketler: ["typescript","static-typing","inference"]
kaynaklar: ["sbe:fe-ts-why"]
ilgili: ["ts-runtime-vs-compile-time","ts-inference-structural-typing","ts-strict-mode-compiler"]
sahip: w2
---
## Soru

Ekip JavaScript’ten TypeScript’e geçmeyi tartışıyor. Ne kazanırsınız, bedeli nedir, neyi garanti etmez?

## İpuçları

1. JavaScript’te yanlış yazılmış bir alan adı ne zaman fark edilir?
2. Kırk yerde kullanılan bir alanın adını değiştirmek istediğini düşün. Sana kim yardım eder?
3. Her değişkene tip yazmak zorunda mısın?
4. Tipler çalışma anında var mı? API farklı bir şekil dönerse ne olur?

## Kısa cevap

TypeScript, yanlış alan, eksik argüman ve olası `undefined` hatalarını kod çalışmadan gösterir, refactor’ı güvenli yapar. ==Tipler derlemede silinir, bu yüzden dışarıdan gelen veriyi doğrulamaz.== Çıkarım sayesinde tiplerin çoğunu elle yazmazsın.

## Cevap

### Ne kazandırır?

```ts
type Order = { id: string; total: number; coupon?: { code: string } }

function label(order: Order): string {
  // return order.coupon.code   hata: 'order.coupon' is possibly 'undefined'
  return order.coupon?.code ?? 'kupon yok'
}
```

- **Erken hata:** yazım hatası, eksik argüman ve `undefined` erişimi editörde görünür.
- **Güvenli refactor:** alan adı değişince etkilenen bütün yerler derleme hatası verir.
- **Araç desteği:** otomatik tamamlama ve tanıma gitme güvenilir çalışır.
- **Canlı belge:** fonksiyonun ne istediği imzasında yazar ve kodla birlikte güncel kalır.

### Çıkarım

Yerel değişkenlerde tip yazmana gerek yoktur: `const totals = orders.map((o) => o.total)` ifadesinin `number[]` olduğunu derleyici bilir. Tipi sınırlarda yazarsın: dışa açılan fonksiyonlar ve dış veri.

### Neyi garanti etmez?

- API yanıtının şeklini. ==Sınırda Zod gibi bir şemayla doğrulama gerekir.==
- İş mantığının doğruluğunu. Yanlış hesap da tipli olabilir, test gerekir.
- `any`, `as` ve `!` kullandığın yerleri. Oralarda denetimi sen kapatmışsındır.

Java generic’lerindeki type erasure ile benzerlik kurabilirsin. Fark şu: Java’da sınıf bilgisi çalışma anında durur, TypeScript’te hiçbir tip kalmaz.

### Bedeli

Öğrenme süresi, derleme ve denetim adımı, tipi zayıf kütüphanelerle uğraşmak. Mevcut projeye kademeli girilir: `allowJs` aç, yeni dosyaları `.ts` yaz, sonra strict kuralları adım adım aç.

## Aklında kalsın

- Hata editörde, üretimde değil.
- En büyük kazanç refactor sırasında görünür.
- Çıkarım çoğu tipi senin yerine yazar.
- Dış veri için çalışma anı doğrulaması şart.

## Tuzaklar

- “TypeScript varsa teste gerek yok” demek.
- Her yerel değişkene tip yazıp kodu kalabalıklaştırmak.

## Devamı sorulabilir

- JSDoc ile tip denetimi TypeScript’e ne zaman yeterli alternatif olur?
- Büyük bir JavaScript projesini nasıl kademeli geçirirsin?
