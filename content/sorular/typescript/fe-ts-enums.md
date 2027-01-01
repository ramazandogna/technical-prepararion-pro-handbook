---
id: fe-ts-enums
baslik: TypeScript enum yerine ne kullanırsın ve neden?
soru_en: Why are TypeScript enums controversial, and what would you use instead?
konu: typescript
zorluk: orta
onem: ek
tur: karsilastirma
dakika: 5
etiketler: ["enum","as-const","union"]
kaynaklar: ["sbe:fe-ts-enums"]
ilgili: ["fe-ts-keyof-typeof","ts-runtime-vs-compile-time","fe-ts-type-safe-api"]
sahip: w2
---
## Soru

Kod incelemesinde bir ekip arkadaşın `enum OrderStatus` yerine string union önerdi. Gerekçesi ne olabilir? Alternatifleri yaz ve enum’un hâlâ kabul edilebilir olduğu yeri söyle.

## İpuçları

1. TypeScript özelliklerinin çoğu derlemede silinir. `enum` siliniyor mu?
2. `enum Status { Created, Paid }` yazınca değerler neye dönüşür? Araya yeni bir üye eklersen?
3. API’den gelen `'PAID'` string’i, string enum tipine doğrudan atanabilir mi?
4. Hem çalışma anında nesne, hem union tip istiyorsan `as const` ve `keyof typeof` birleşir.

## Kısa cevap

`enum`, tip silinince kaybolmayan, kendi JavaScript kodunu üreten bir özelliktir. Node’un type stripping’i de bu yüzden onu çalıştırmaz. ==Çoğu yerde string literal union yeterlidir, çalışan bir listeye de ihtiyaç varsa `as const` nesne kullanırım.==

## Cevap

### Enum’un sorunları

- **Kod üretir:** derlemeden sonra gerçek bir nesne kalır. `erasableSyntaxOnly` açık projede ve Node’un yerleşik TypeScript desteğinde hata verir.
- **Sayısal enum gevşektir:** TypeScript 5.0’dan beri geçersiz bir sayıyı doğrudan yazmak hata, ama `number` tipli değişken hâlâ kabul edilir.

```ts
enum Level { Low, High }
// const a: Level = 5  hata (5.0'dan beri)
const fromApi: number = 5
const b: Level = fromApi // derlenir, değer geçersiz
```

- **Sıra değere dönüşür:** araya üye eklersen sonrakilerin sayısı kayar. Veritabanında saklanan değer bozulur.
- **String enum addan eşleşir:** `'PAID'` string’i doğrudan atanamaz, dönüştürmen gerekir.
- **`const enum`** yerine konarak çalışır. Dosyaları tek tek dönüştüren araçlarda paketler arası kullanımı sorunludur.

### Alternatif 1: union

```ts
type OrderStatus = 'CREATED' | 'PAID' | 'SHIPPED'
```

API’nin döndürdüğü değerle aynıdır, otomatik tamamlama çalışır, sıfır kod üretir.

### Alternatif 2: as const nesne

```ts
const OrderStatus2 = { Created: 'CREATED', Paid: 'PAID' } as const
type OrderStatus2 = (typeof OrderStatus2)[keyof typeof OrderStatus2] // 'CREATED' | 'PAID'

const isPaid = (s: OrderStatus2) => s === OrderStatus2.Paid
const options = Object.values(OrderStatus2) // menü için liste
```

Değer ve tip aynı adı taşıyabilir, çünkü ayrı isim alanlarında dururlar.

### Enum ne zaman kabul edilebilir?

Proje zaten tutarlı biçimde string enum kullanıyorsa ya da NestJS, Prisma gibi araçlar enum üretiyorsa değiştirmek için acele etme. ==Yeni kodda sayısal enum’dan kaçın.==

Backend Java enum’u kullanıyorsa JSON’a adı string olarak yazılır. Bunu OpenAPI’den union olarak üretmek iki tarafı eşitler.

## Aklında kalsın

- Enum çalışan kod üretir.
- Varsayılan seçim: string union.
- Liste de gerekiyorsa: `as const` nesne.
- Sayısal enum değeri sıraya bağlıdır.

## Tuzaklar

- Sayısal enum’da `Object.values` çağırmak. Ters eşleme yüzünden adlar da gelir.
- `as const` nesneyi yazıp tipi `keyof` ile almak. Değerleri değil, anahtarları verir.

## Devamı sorulabilir

- Java enum’u TypeScript enum’undan nesi daha güçlü?
- Bilinmeyen bir durum değeri API’den gelirse ne yaparsın?
