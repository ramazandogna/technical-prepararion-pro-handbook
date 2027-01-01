---
id: js-iterators-generators
baslik: Sayfalı bir API’yi async generator ile tek akışa nasıl çevirirsin?
soru_en: Write an async generator that yields every item across all pages. What does the iterator protocol look like underneath?
konu: javascript
zorluk: zor
onem: ek
tur: kod
dakika: 12
etiketler: ["generator","iterator","pagination","async"]
kaynaklar: ["ios:js-iterators-generators"]
ilgili: ["cs-warm-chunk-paginate","js-promise-pool"]
sahip: w2
---
## Soru

API `{ items, nextCursor }` döndürüyor. Çağıran `for await (const item of allItems(fetchPage))` yazabilsin diye bütün sayfalardaki elemanları sırayla veren bir async generator yaz. Alttaki iterator protokolünü de anlat.

## İpuçları

1. `for await...of` ile gezilebilen bir şeyi doğrudan hangi fonksiyon türü üretir?
2. Döngü kur: sayfayı al, elemanlarını ver, `nextCursor` değerine geç, `null` olunca dur.
3. `yield* page.items` dizideki elemanları tek tek verir. İlk istekte cursor `null` olduğu için `do...while` uygundur.
4. Tüketici `break` yazarsa generator’da hangi blok yine de çalışır?

## Kısa cevap

`async function*` içinde sayfayı çeker, `yield*` ile elemanları verir ve cursor bitene kadar dönerim. ==Generator tembeldir: tüketici istemedikçe sonraki sayfa çekilmez.== Altta `next()` çağrısı `{ value, done }` döndürür.

## Cevap

### Kod

```ts
type Page<T> = { items: T[]; nextCursor: string | null }

async function* allItems<T>(
  fetchPage: (cursor: string | null) => Promise<Page<T>>,
): AsyncGenerator<T> {
  let cursor: string | null = null
  do {
    const page: Page<T> = await fetchPage(cursor)
    yield* page.items
    cursor = page.nextCursor
  } while (cursor !== null)
}
```

```ts
for await (const job of allItems(fetchJobsPage)) {
  if (job.matches) break // sonraki sayfalar hiç çekilmez
}
```

Bellekte aynı anda yalnızca bir sayfa durur. Bütün sayfaları önce diziye toplamak bu kazancı yok eder.

### Protokol

- **Iterable:** `[Symbol.iterator]()` metodu olan nesne. Async hâli `[Symbol.asyncIterator]()`.
- **Iterator:** `next()` çağrısında `{ value, done }` döndüren nesne. Async olanda bu bir promise’tir.
- `for...of`, spread, destructuring, `Array.from` ve `new Map(...)` hep bu protokolü kullanır.

Aynı şeyi elle ve generator ile yazalım:

```js
const manual = {
  [Symbol.iterator]() {
    let i = 0
    return { next: () => (i < 3 ? { value: i++, done: false } : { value: undefined, done: true }) }
  },
}

const short = {
  *[Symbol.iterator]() {
    for (let i = 0; i < 3; i++) yield i
  },
}

console.log([...manual], [...short]) // [0, 1, 2] [0, 1, 2]
```

### break ve temizlik

==Tüketici `break` yazınca iterator’ın `return()` metodu çağrılır ve generator’daki `finally` bloğu çalışır.== Bağlantı ya da dosya kapatmanın yeri burasıdır:

```js
function* lines() {
  try {
    yield 'a'
    yield 'b'
  } finally {
    console.log('kapatıldı')
  }
}
for (const line of lines()) break // kapatıldı
```

### Başka nerede görürsün?

- Node stream’leri async iterable’dır: `for await (const chunk of stream)`.
- ES2025 iterator helper’ları diziye çevirmeden zincir kurar: `users.values().filter(isActive).take(10).toArray()`.

## Aklında kalsın

- `async function*`, `yield*` ve `for await`.
- Sayfa ancak istenince çekilir.
- Protokolün özü `next()` ve `{ value, done }`.
- `break` sonrası `finally` çalışır.

## Tuzaklar

- Bütün sayfaları önce diziye toplamak.
- Aynı generator nesnesini iki kez gezmeye çalışmak. İlkinden sonra boştur.

## Devamı sorulabilir

- Tüketici işlerken sonraki sayfayı önceden nasıl çekersin?
- Sonsuz bir dizi üretirken bellek neden büyümez?
