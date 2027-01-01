---
id: js-once
baslik: Bir fonksiyonu en fazla bir kez çalıştıran once(fn) nasıl yazılır?
soru_en: Write once(fn), which runs fn at most once and returns the cached result afterwards. What should happen on errors?
konu: javascript
zorluk: kolay
onem: ek
tur: kod
dakika: 6
etiketler: ["closure","async","cache"]
kaynaklar: ["repo:fullstack-interview-prep/02-javascript-core/README.md"]
ilgili: ["js-mc-curry-memoize","fe-js-closure","cs-warm-debounce"]
sahip: w2
---
## Soru

`once(fn)` yaz. İlk çağrıda `fn` çalışsın, sonraki çağrılar aynı sonucu döndürsün. `fn` hata fırlatırsa ya da async olup reject olursa ne olmalı?

## İpuçları

1. Çağrılar arasında neyi hatırlaman gerekiyor? Yalnızca sonucu saklamak yeter mi?
2. `fn` `undefined` döndürebilir. “Çalıştı mı” bilgisini ayrı tut.
3. Bayrağı `fn`’i çağırmadan önce mi, sonra mı işaretlersin? Hata durumunda fark ne olur?
4. Async fonksiyonda promise’i saklarsan eşzamanlı çağrılar ne yapar?

## Kısa cevap

Closure’da bir `called` bayrağı ve sonucu tutarım. ==Bayrağı `fn` başarıyla bittikten sonra işaretlersem hata alan çağrı yeniden denenebilir.== Async fonksiyonda promise saklanır, böylece aynı anda gelen çağrılar tek işi paylaşır.

## Cevap

### Kod

```ts
function once<A extends unknown[], R>(fn: (...args: A) => R) {
  let called = false
  let result: R

  return function (this: unknown, ...args: A): R {
    if (!called) {
      result = fn.apply(this, args) // hata fırlatırsa called false kalır
      called = true
      if (result instanceof Promise) {
        result.catch(() => { called = false }) // başarısız denemeyi tutma
      }
    }
    return result
  }
}
```

```ts
const connect = once(async () => {
  console.log('bağlanıyor')
  return { id: 1 }
})
const [a, b] = await Promise.all([connect(), connect()]) // "bağlanıyor" bir kez yazılır
console.log(a === b) // true
```

### Hata kararı

İki geçerli davranış var, hangisini seçtiğini söyle:

- **Tekrar denenebilir:** yukarıdaki kod. Bağlantı kurma, ayar yükleme gibi işler için uygun.
- **Gerçekten bir kez:** bayrağı çağrıdan önce işaretle. Ödeme alma ya da analytics olayı gönderme gibi tekrarı zararlı işler için uygun.

==Bu koruma yalnızca tek process içinde geçerlidir.== İki sekme ya da iki sunucu aynı işi yine iki kez yapabilir. Orada idempotency anahtarı ya da veritabanında unique kısıt gerekir.

### Nerede karşına çıkar?

- SDK ya da veritabanı bağlantısını ilk ihtiyaçta kurmak.
- `addEventListener(type, fn, { once: true })` aynı fikrin DOM’daki hâlidir.
- Parametresiz bir `memoize` gibi düşünebilirsin, ama argümanlara bakmaz: `once(f)(1)` sonrası `(2)` de ilk sonucu verir.

Zaman ve bellek O(1).

## Aklında kalsın

- Ayrı bir `called` bayrağı tut.
- Hata politikasını bilerek seç.
- Async’te promise’i sakla.
- Farklı argüman da aynı sonucu alır.

## Tuzaklar

- `if (!result)` ile kontrol etmek. `undefined` ve 0 dönen fonksiyon her seferinde çalışır.

## Devamı sorulabilir

- Recursive çağrıda, yani `fn` kendi `once` sarmalını çağırırsa ne olur?
- `reset()` metodunu nasıl eklersin?
