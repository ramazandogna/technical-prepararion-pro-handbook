---
id: cs-warm-chunk-paginate
baslik: Diziyi parçalara bölen chunk ve sayfalayan paginate’i nasıl yazarsın?
soru_en: Write a generic chunk and a 1-based paginate helper. Which inputs break them?
konu: algoritma
zorluk: kolay
onem: iyi
tur: kod
dakika: 8
etiketler: ["array","pagination","generics"]
kaynaklar: ["ios:cs-warm-chunk-paginate"]
ilgili: ["cs-warm-group-orders-by-customer","fe-coding-array-object"]
sahip: w2
---
## Soru

1. `chunk(items, size)`: `chunk([1,2,3,4,5], 2)` için `[[1,2],[3,4],[5]]`.
2. `paginate(items, page, pageSize)`: `{ data, page, pageSize, total, totalPages, hasNext }` döndürsün. Sayfalar **1’den** başlar.

## İpuçları

1. `slice(i, i + size)` dizinin sonunu geçerse ne döner?
2. `size` 0 gelirse döngüye ne olur?
3. 1’den başlayan p sayfasının ilk index’i `(p - 1) * pageSize`.
4. Sayfa 0, eksi ya da son sayfadan büyük gelirse ne yapacağına karar ver.

## Kısa cevap

`chunk` diziyi `size` adımlarıyla gezip `slice` alır, `paginate` başlangıç index’ini sayfa numarasından hesaplar. ==`slice` sınırı aşınca hata vermez, kalanı döndürür, bu yüzden son parça için özel durum gerekmez.== Asıl iş girdiyi doğrulamaktır: `size = 0` sonsuz döngü yapar.

## Cevap

### chunk

```ts
function chunk<T>(items: readonly T[], size: number): T[][] {
  if (!Number.isInteger(size) || size <= 0) {
    throw new RangeError('size pozitif tam sayı olmalı')
  }
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size))
  }
  return out
}
```

O(n) zaman, O(n) bellek. Toplu API isteklerini gruplara bölmek için sık kullanılır.

### paginate

```ts
type Page<T> = {
  data: T[]
  page: number
  pageSize: number
  total: number
  totalPages: number
  hasNext: boolean
}

function paginate<T>(items: readonly T[], page: number, pageSize: number): Page<T> {
  if (!Number.isInteger(pageSize) || pageSize <= 0) {
    throw new RangeError('pageSize pozitif tam sayı olmalı')
  }
  if (!Number.isInteger(page)) throw new RangeError('page tam sayı olmalı')

  const total = items.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const current = Math.min(Math.max(1, page), totalPages)
  const start = (current - 1) * pageSize
  return {
    data: items.slice(start, start + pageSize),
    page: current,
    pageSize,
    total,
    totalPages,
    hasNext: current < totalPages,
  }
}
```

### Verdiğin kararlar

- **Aralık dışı sayfa:** burada en yakın geçerli sayfaya çekiliyor, arayüz için rahattır. Katı bir API hata döndürebilir.
- **Boş liste:** `totalPages` 1 ve boş `data`. “1 / 1” yazan arayüz için 0’dan kolaydır.

### Gerçek API’de

Bu offset pagination’dır. İstenen sayfaya atlatır. ==Büyük tabloda `OFFSET` yavaşlar ve araya kayıt girince sayfalar kayar.== Cursor pagination, son görülen anahtardan devam eder:

```sql
SELECT id, title FROM posts WHERE id > :last_id ORDER BY id LIMIT 20;
```

Kararlı ve hızlıdır ama rastgele sayfaya atlayamaz.

## Aklında kalsın

- `slice` sınırı kendisi kırpar.
- `size > 0` kontrolü şart.
- Başlangıç: `(page - 1) * pageSize`.
- Büyük ve değişen veride cursor.

## Tuzaklar

- `hasNext` için `data.length === pageSize` bakmak. Son sayfa tam doluysa yanlış çıkar.
- Bütün tabloyu çekip bellekte sayfalamak.

## Devamı sorulabilir

- Toplam sayıyı hesaplamak pahalıysa `hasNext` değerini nasıl bulursun?
- `created_at` ile cursor yaparken eşit tarihleri nasıl ayırırsın?
