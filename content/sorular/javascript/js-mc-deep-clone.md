---
id: js-mc-deep-clone
baslik: Döngüsel referansları da kopyalayan bir deepClone nasıl yazılır?
soru_en: Write deepClone with support for Date, Map, Set and circular references. Would you use structuredClone instead?
konu: javascript
zorluk: zor
onem: sart
tur: kod
dakika: 15
etiketler: ["recursion","weakmap","structuredclone"]
kaynaklar: ["ios:js-mc-deep-clone","sbe:fe-coding-deep-clone"]
ilgili: ["fe-js-copy-immutability","js-memory-gc-weak-collections","cs-warm-flatten-object-paths"]
sahip: w2
---
## Soru

`deepClone(value)` yaz. İç içe nesne ve dizileri, `Date`, `Map`, `Set` tiplerini ve **kendine referans veren** nesneleri desteklesin. Sonra `structuredClone` ve `JSON.parse(JSON.stringify(x))` ile karşılaştır.

## İpuçları

1. Hangi değerleri hiç kopyalamadan geri dönebilirsin?
2. Döngü `a.self === a` demektir. Daha önce kopyaladığın nesneyi nasıl hatırlarsın?
3. Kopyayı bu kayda çocukları kopyalamadan önce mi, sonra mı yazmalısın?
4. `WeakMap` tut. Her kapsayıcı için önce boş kopyayı oluştur, kaydet, sonra içini doldur.

## Kısa cevap

Tipe göre recursive kopyalarım ve asıl nesneden kopyasına giden bir `WeakMap` tutarım. ==Kopyayı, çocuklarını kopyalamadan önce kaydetmek döngüyü çözer.== Gerçek projede önce `structuredClone` kullanırım.

## Cevap

### Kod

```ts
function deepClone<T>(value: T, seen = new WeakMap<object, unknown>()): T {
  if (value === null || typeof value !== 'object') return value // primitive ve fonksiyon
  if (seen.has(value)) return seen.get(value) as T

  if (value instanceof Date) return new Date(value.getTime()) as T
  if (value instanceof RegExp) return new RegExp(value.source, value.flags) as T

  if (value instanceof Map) {
    const out = new Map()
    seen.set(value, out)
    value.forEach((v, k) => out.set(deepClone(k, seen), deepClone(v, seen)))
    return out as T
  }
  if (value instanceof Set) {
    const out = new Set()
    seen.set(value, out)
    value.forEach((v) => out.add(deepClone(v, seen)))
    return out as T
  }

  const out = Array.isArray(value) ? [] : Object.create(Object.getPrototypeOf(value))
  seen.set(value, out) // çocuklardan önce kaydet
  for (const key of Reflect.ownKeys(value)) {
    const desc = Object.getOwnPropertyDescriptor(value, key)!
    if ('value' in desc) desc.value = deepClone(desc.value, seen)
    Object.defineProperty(out, key, desc)
  }
  return out
}
```

### Döngü nasıl çözülüyor?

```ts
const a: any = { d: new Date(), m: new Map([[1, { x: 1 }]]) }
a.self = a

const b = deepClone(a)
console.log(b.self === b) // true
console.log(b.d !== a.d, b.m.get(1) !== a.m.get(1)) // true true
```

`a` için boş kopya oluşur ve `seen` içine yazılır. `a.self` alanına gelince kayıt bulunur ve aynı kopya döner. Kaydı döngüden sonra yazsaydın fonksiyon sonsuza kadar inerdi. Aynı kayıt, iki yerden paylaşılan bir nesnenin kopyada da paylaşılmasını sağlar.

`WeakMap` anahtar olarak nesne kabul eder ve iş bitince asıl nesneleri bellekte tutmaz.

`Reflect.ownKeys` symbol anahtarları da verir. Alanı düz atama yerine tanımlayıcısıyla (descriptor) taşımak getter’ları korur.

Karmaşıklık: toplam alan sayısı N için O(N) zaman ve bellek.

### Yerleşik seçeneklerle fark

| | `structuredClone` | JSON turu | Bu kod |
| --- | --- | --- | --- |
| Döngü | evet | hata | evet |
| `Date`, `Map`, `Set` | evet | bozar | evet |
| `undefined`, `NaN` | korur | düşer ya da `null` olur | korur |
| Fonksiyon | hata | düşer | paylaşır |
| Class prototipi | düşer | düşer | korur |

`structuredClone` bütün güncel tarayıcılarda ve Node 17’den beri vardır.

### Bu kodun sınırları

- Class’ın `#private` alanları dışarıdan okunamadığı için kopyalanamaz.
- Typed array ve `Error` gibi tipler için ayrı dal gerekir.
- Çok derin veri call stack’i taşırır. O durumda açık bir stack kullanılır.

==Kod yazmadan önce sor: gerçekten deep clone gerekiyor mu?== React state’inde değişen yolu spread ile kopyalamak yeterlidir.

## Aklında kalsın

- `WeakMap` ile asıldan kopyaya kayıt.
- Kaydı çocuklardan önce yaz.
- `Map` anahtarlarını da kopyala.
- Üretimde önce `structuredClone`.

## Tuzaklar

- Kayıt için düz nesne kullanmak. Bütün anahtarlar `[object Object]` olur.
- `structuredClone` class instance’ını sınıfıyla döndürür sanmak.

## Devamı sorulabilir

- Recursion olmadan nasıl yazarsın?
- Vue’nun reactive nesnesi `structuredClone` ile neden hata verir, `toRaw` ne zaman yeter?
