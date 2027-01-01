---
id: js-mc-lru-cache
baslik: Map kullanarak O(1) bir LRU cache nasıl yazılır?
soru_en: Implement an LRU cache with a fixed capacity where get and set are O(1). Reading a key counts as using it.
konu: javascript
zorluk: orta
onem: iyi
tur: kod
dakika: 12
etiketler: ["lru","cache","map","linked-list"]
kaynaklar: ["ios:js-mc-lru-cache","sbe:fe-coding-lru"]
ilgili: ["js-mc-curry-memoize","be-dsa-tree-set","cs-linked-list-reverse-cycle"]
sahip: w2
---
## Soru

`LRUCache<K, V>` yaz. `get` ve `set` O(1) olsun. Kapasite dolunca en uzun süredir kullanılmayan kayıt silinsin. Okumak da kullanmak sayılsın. Örnek: kapasite 2 iken `a` ve `b` ekle, `a`’yı oku, `c` ekle. Hangisi silinir?

## İpuçları

1. İki şeye ihtiyacın var: anahtarla hızlı erişim ve kullanım sırası. JavaScript’te hangi yapı ikisini birden verir?
2. `Map` ekleme sırasıyla gezilir. Var olan bir anahtarı en sona nasıl taşırsın?
3. En eski anahtarı bütün `Map`’i gezmeden nasıl alırsın?
4. `get`: varsa sil ve yeniden ekle. `set`: varsa önce sil, yoksa ve doluysa `map.keys().next().value` anahtarını at, sonra ekle.

## Kısa cevap

`Map` ekleme sırasını koruduğu için ilk anahtar en eski, son anahtar en yeni kullanılan olur. ==Bir kaydı silip yeniden eklemek onu en yeni konuma taşır.== Örnekte `b` silinir.

## Cevap

### Kod

```ts
class LRUCache<K, V> {
  private map = new Map<K, V>()
  private capacity: number

  constructor(capacity: number) {
    if (!Number.isInteger(capacity) || capacity < 1) {
      throw new RangeError('kapasite pozitif tam sayı olmalı')
    }
    this.capacity = capacity
  }

  get(key: K): V | undefined {
    if (!this.map.has(key)) return undefined
    const value = this.map.get(key) as V
    this.map.delete(key)
    this.map.set(key, value) // en yeni konuma taşı
    return value
  }

  set(key: K, value: V): this {
    if (this.map.has(key)) {
      this.map.delete(key) // güncelleme de kullanımdır
    } else if (this.map.size >= this.capacity) {
      this.map.delete(this.map.keys().next().value as K) // en eskiyi at
    }
    this.map.set(key, value)
    return this
  }

  keys(): K[] {
    return [...this.map.keys()]
  }
}
```

```ts
const cache = new LRUCache<string, number>(2)
cache.set('a', 1).set('b', 2)
cache.get('a') // sıra: b, a
cache.set('c', 3) // b atılır
console.log(cache.keys().join()) // a,c
```

### Neden O(1)?

`Map` üzerinde okuma, ekleme ve silme ortalama O(1). `keys().next()` yalnızca ilk anahtarı okur. Bellek O(kapasite).

### Klasik çözüm

Mülakatçı `Map` sırasını kullanmanı istemezse: ==hash map anahtardan düğüme, çift yönlü bağlı liste ise kullanım sırasına bakar.== Erişilen düğüm listenin başına taşınır, taşmada kuyruktaki düğüm silinir. Çift yönlü liste gerekir, çünkü ortadaki düğümü O(1) çıkarmak için öncekini bilmek gerekir.

Java’da aynı iş `LinkedHashMap` ile yapılır: `accessOrder` parametresini `true` ver ve `removeEldestEntry` metodunu ez.

### Üretimde ne eklenir?

- Bayat veri için kayıt başına süre sınırı (TTL).
- Kayıt boyutları çok farklıysa sayı yerine bayt sınırı. Node’daki `lru-cache` paketi ikisini de yapar.
- Birden çok sunucu varsa bu cache paylaşılmaz. Ortak cache için Redis kullanılır.

## Aklında kalsın

- `Map` sırası kullanım sırasını verir.
- Dokunmak, silip yeniden eklemektir.
- Atılacak kayıt `keys().next().value`.
- Klasik hâli hash map ve çift yönlü liste.

## Tuzaklar

- Dolu cache’te var olan anahtarı güncellerken başka kaydı atmak.
- `if (map.get(key))` yazmak. 0 ve boş string yok sayılır.
- Sırayı dizi ve `indexOf` ile tutmak. Her erişim O(n) olur.

## Devamı sorulabilir

- TTL eklersen süresi geçeni okurken mi, zamanlayıcıyla mı silersin?
- LFU (en az sıklıkta kullanılan) için yapı nasıl değişir?
