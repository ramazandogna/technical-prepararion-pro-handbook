---
id: js-mc-promise-all
baslik: Promise.all ve Promise.allSettled’ı kendin nasıl yazarsın?
soru_en: Write Promise.all from scratch, then allSettled and race. When would you pick each?
konu: javascript
zorluk: orta
onem: sart
tur: kod
dakika: 15
etiketler: ["promise","polyfill","async"]
kaynaklar: ["ios:js-mc-promise-all","sbe:fe-coding-promise-utils"]
ilgili: ["js-promise-combinators","js-promise-pool","js-mc-fetch-retry-timeout"]
sahip: w2
---
## Soru

`Promise.all` kullanmadan `promiseAll(values)` yaz:

- Sonuçlar girdi sırasında olsun.
- Promise olmayan değerleri de kabul etsin.
- İlk hatada reject olsun.
- Boş girdide hemen resolve olsun.

Sonra `promiseAllSettled` ve `promiseRace` yaz.

## İpuçları

1. İşler herhangi bir sırada biter, ama çıktı girdi sırasında olmalı. Sonucu nereye yazarsın?
2. Bittiğini `results.length` ile anlayamazsın: `results[3] = x` uzunluğu 4 yapar. Ayrı bir sayaç tut.
3. Her elemanı `Promise.resolve(item)` ile sar. Sıfır eleman gelirse sayaç hiç azalmaz, bu durumu ayrıca ele al.
4. `.then(basari, reject)` yaz. Dış promise bir kez sonuçlanır, sonraki çağrılar yok sayılır.

## Kısa cevap

Tek bir dış promise açarım, her sonucu kendi index’ine yazarım ve sayaç sıfırlanınca resolve ederim. ==Sonucu `push` ile değil index ile yerleştirmek girdi sırasını korur.== `reject` doğrudan geçirildiği için ilk hata kazanır.

## Cevap

### promiseAll

```ts
function promiseAll<T>(values: Iterable<T | PromiseLike<T>>): Promise<Awaited<T>[]> {
  return new Promise((resolve, reject) => {
    const items = Array.from(values) // her iterable kabul
    const results = new Array<Awaited<T>>(items.length)
    let remaining = items.length
    if (remaining === 0) return resolve(results)

    items.forEach((item, i) => {
      Promise.resolve(item).then((value) => {
        results[i] = value as Awaited<T>
        if (--remaining === 0) resolve(results)
      }, reject)
    })
  })
}
```

### promiseAllSettled

Her elemanı hiç reject olmayan bir promise’e çevir, gerisini `promiseAll` yapsın:

```ts
function promiseAllSettled<T>(values: Iterable<T | PromiseLike<T>>) {
  return promiseAll(
    Array.from(values, (item) =>
      Promise.resolve(item).then(
        (value) => ({ status: 'fulfilled' as const, value }),
        (reason: unknown) => ({ status: 'rejected' as const, reason }),
      ),
    ),
  )
}
```

### promiseRace

```ts
function promiseRace<T>(values: Iterable<T | PromiseLike<T>>): Promise<T> {
  return new Promise((resolve, reject) => {
    for (const item of values) Promise.resolve(item).then(resolve, reject)
  })
}
```

İlk sonuçlanan kazanır. Boş girdide gerçek `Promise.race` gibi sonsuza kadar beklemede kalır.

### Ayrıntılar neden önemli?

- **Index:** `push` sonuçları bitiş sırasına dizer.
- **Sayaç:** son eleman önce biterse `length` hemen tam görünür.
- **Tekrar çağırmak zararsız:** ==bir promise yalnızca bir kez sonuçlanır==, sonraki `resolve` ve `reject` etkisizdir.
- **İptal yok:** hata olunca diğer işler sürer. Durdurmak için altlarına `AbortSignal` geçir.

Karmaşıklık: n eleman için O(n) ek iş ve O(n) bellek. Bekleme süresi en yavaş işin süresidir.

### Hangisini seçersin?

Her sonuç şartsa `all`. Kısmi başarı yeterliyse `allSettled`. İlk sonuç, hata da olsa, yeterliyse `race`. İlk başarı yeterliyse `any`.

## Aklında kalsın

- Index’e yaz, ayrı sayaç tut.
- `Promise.resolve` düz değeri de sarar.
- Boş girdi ayrı ele alınır.
- İlk hata kazanır, diğer işler iptal olmaz.

## Tuzaklar

- `results.length === items.length` ile bitiş kontrolü yapmak.
- Boş dizi durumunu unutmak. Promise hiç sonuçlanmaz.

## Devamı sorulabilir

- `Promise.any`’yi `AggregateError` ile birlikte yazar mısın?
- Aynı anda en fazla üç iş çalışacak şekilde nasıl sınırlarsın?
