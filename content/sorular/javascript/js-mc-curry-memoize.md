---
id: js-mc-curry-memoize
baslik: Cache anahtarı ve boyut sınırı olan bir memoize nasıl yazılır?
soru_en: Write memoize with a configurable cache key and a size limit. How does it behave with objects and async functions?
konu: javascript
zorluk: orta
onem: iyi
tur: kod
dakika: 12
etiketler: ["memoize","cache","closure","async"]
kaynaklar: ["ios:js-mc-curry-memoize","sbe:fe-coding-memoize"]
ilgili: ["js-mc-lru-cache","fe-coding-curry","fe-js-closure"]
sahip: w2
---
## Soru

`memoize(fn, { key, maxSize })` yaz. Aynı argümanlarla ikinci çağrı `fn`’i çalıştırmasın. Nesne argümanlarda, async fonksiyonlarda ve hata durumunda ne olacağını açıkla.

## İpuçları

1. “Aynı çağrı” ne demek? Argümanlardan bir anahtar üretmen gerekiyor.
2. `fn` sonucu `undefined` ya da 0 ise `if (cache.get(k))` kontrolü ne yapar?
3. Async fonksiyonda çözülen değeri mi, promise’in kendisini mi saklamalısın? Aynı anda iki çağrı gelirse?
4. `Map` ekleme sırasını korur. Sınır aşılınca `cache.keys().next().value` en eski anahtarı verir. Reject olan promise cache’te kalmamalı.

## Kısa cevap

Argümanlardan anahtar üretir, sonucu `Map` içinde saklar ve varlığını `has` ile kontrol ederim. ==Async fonksiyonda promise’i saklamak, aynı anda gelen istekleri tek isteğe indirir.== Reject olan kaydı silerim ve cache’e boyut sınırı koyarım.

## Cevap

### Kod

```ts
type MemoOptions<A extends unknown[]> = {
  key?: (...args: A) => unknown
  maxSize?: number
}

function memoize<A extends unknown[], R>(
  fn: (...args: A) => R,
  { key = (...args) => JSON.stringify(args), maxSize = 1000 }: MemoOptions<A> = {},
) {
  const cache = new Map<unknown, R>()

  const memo = (...args: A): R => {
    const k = key(...args)
    if (cache.has(k)) return cache.get(k) as R

    const result = fn(...args)
    cache.set(k, result)
    if (cache.size > maxSize) cache.delete(cache.keys().next().value) // en eski kayıt

    if (result instanceof Promise) {
      result.catch(() => {
        if (cache.get(k) === result) cache.delete(k) // hatalı sonucu tutma
      })
    }
    return result
  }

  memo.clear = () => cache.clear()
  return memo
}
```

```ts
const getUser = memoize((id: string) => fetch(`/api/users/${id}`).then((r) => r.json()), {
  key: (id) => id,
  maxSize: 200,
})
// üç bileşen aynı anda getUser('42') çağırırsa tek istek gider
```

### Anahtar seçimi

| Argüman | Anahtar |
| --- | --- |
| Tek primitive | değerin kendisi |
| Birkaç primitive | `JSON.stringify(args)` |
| Nesne, aynı referans yeterli | `WeakMap` |
| Nesne, içerik önemli | kimliği belirleyen alanları sen seç |

`JSON.stringify` tuzakları: `{a:1,b:2}` ile `{b:2,a:1}` farklı anahtar üretir, dizideki `undefined` değeri `null` olur, döngüde ve `BigInt` değerinde hata verir.

### Sınırlar

- ==Sınırsız cache, uzun çalışan process’te bellek sızıntısıdır.==
- Bu kod en eski ekleneni atar. En az kullanılanı atmak için her okumada kaydı silip yeniden ekle. Bu, LRU olur.
- Yalnızca saf fonksiyonu memoize et. Veri zamanla değişiyorsa süre sınırı (TTL) ekle.

Cache’te bulunan çağrı, anahtar üretimi dışında O(1). Bellek en fazla `maxSize` kayıt.

### useMemo ve computed ile farkı

`useMemo` bileşen örneği başına yalnızca son sonucu saklar. Vue `computed` da tek değer tutar ama bağımlılıklarını kendisi izler. Bu `memoize` bütün argüman kombinasyonlarını saklar ve bileşenler arasında paylaşılır.

## Aklında kalsın

- `cache.has` kullan, değere bakma.
- Promise’i sakla, reject olursa sil.
- Boyut sınırı ya da TTL koy.
- Anahtar tasarımı asıl karardır.

## Tuzaklar

- `if (cache.get(k))` yazmak. 0, boş string ve `undefined` her seferinde yeniden hesaplanır.
- Bir kez başarısız olan isteği sonsuza kadar hatalı döndürmek.

## Devamı sorulabilir

- Bunu gerçek bir LRU’ya çevirmek için ne değişir?
- Kullanıcıya özel veriyi sunucuda memoize etmenin güvenlik riski nedir?
