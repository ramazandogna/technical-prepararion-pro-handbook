---
id: fe-coding-array-object
baslik: map, filter, reduce ve groupBy’ı kendin yazar mısın?
soru_en: Write polyfills for map, filter and reduce, then groupBy and uniqueBy.
konu: javascript
zorluk: orta
onem: sart
tur: kod
dakika: 15
etiketler: ["polyfill","array","groupby","prototype"]
kaynaklar: ["sbe:fe-coding-array-object"]
ilgili: ["fe-js-collections","js-prototype-chain","cs-warm-group-orders-by-customer"]
sahip: w2
---
## Soru

`map`, `filter` ve `reduce` metotlarını yerleşik hâllerini kullanmadan yaz. Sonra `groupBy(items, getKey)` ve `uniqueBy(items, getKey)` yaz. Hangi kenar durumlarını ele aldığını söyle.

## İpuçları

1. Gerçek `map` callback’ine kaç argüman geçer?
2. `[1, , 3]` dizisinde ortadaki yuva boştur. Gerçek metotlar boş yuvada callback çağırır mı?
3. `reduce` için başlangıç değeri verilmediyse ilk eleman kullanılır. Dizi de boşsa ne olmalı?
4. Başlangıç değeri olarak `undefined` verilmiş olabilir. Argümanın değerine değil, verilip verilmediğine bak.

## Kısa cevap

Callback’e eleman, index ve dizi geçerim, boş yuvaları `i in arr` ile atlarım. ==`reduce` başlangıç değeri olmadan boş dizide `TypeError` fırlatmalıdır.== `groupBy` ve `uniqueBy` tek geçişte `Map` ya da `Set` ile O(n) çalışır.

## Cevap

### map ve filter

```ts
function myMap<T, U>(arr: readonly T[], cb: (v: T, i: number, a: readonly T[]) => U): U[] {
  const out = new Array<U>(arr.length)
  for (let i = 0; i < arr.length; i++) {
    if (i in arr) out[i] = cb(arr[i], i, arr) // boş yuva boş kalır
  }
  return out
}

function myFilter<T>(arr: readonly T[], cb: (v: T, i: number, a: readonly T[]) => unknown): T[] {
  const out: T[] = []
  for (let i = 0; i < arr.length; i++) {
    if (i in arr && cb(arr[i], i, arr)) out.push(arr[i])
  }
  return out
}
```

### reduce

```ts
function myReduce<T, U>(
  arr: readonly T[],
  cb: (acc: U, v: T, i: number) => U,
  ...init: [U?]
): U {
  let i = 0
  let acc: U
  if (init.length > 0) {
    acc = init[0] as U
  } else {
    while (i < arr.length && !(i in arr)) i++
    if (i >= arr.length) throw new TypeError('Reduce of empty array with no initial value')
    acc = arr[i++] as unknown as U
  }
  for (; i < arr.length; i++) if (i in arr) acc = cb(acc, arr[i], i)
  return acc
}
```

Rest parametre, `myReduce(arr, cb, undefined)` ile `myReduce(arr, cb)` çağrılarını ayırır. `init === undefined` kontrolü ayıramazdı.

### groupBy ve uniqueBy

```ts
function groupBy<T, K>(items: readonly T[], getKey: (item: T) => K): Map<K, T[]> {
  const groups = new Map<K, T[]>()
  for (const item of items) {
    const key = getKey(item)
    const group = groups.get(key)
    if (group) group.push(item)
    else groups.set(key, [item])
  }
  return groups
}

function uniqueBy<T>(items: readonly T[], getKey: (item: T) => unknown): T[] {
  const seen = new Set<unknown>()
  return items.filter((item) => {
    const key = getKey(item)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}
```

Gerçek projede ES2024’teki `Object.groupBy` ve `Map.groupBy` hazırdır. Anahtar kullanıcıdan geliyorsa `Map` seç: düz nesnede `__proto__` gibi anahtarlar sorun çıkarır.

### Prototype’a eklenmiş hâli

Mülakatçı gerçek polyfill isterse aynı gövde `this` üzerinde çalışır:

```js
if (!Array.prototype.myMap) {
  Object.defineProperty(Array.prototype, 'myMap', {
    configurable: true,
    writable: true,
    value(cb, thisArg) {
      const out = new Array(this.length)
      for (let i = 0; i < this.length; i++) {
        if (i in this) out[i] = cb.call(thisArg, this[i], i, this)
      }
      return out
    },
  })
}
```

==Uygulama kodunda yerleşik prototype’lara yeni metot ekleme.== Gelecekteki standart bir metotla ya da başka bir kütüphaneyle çakışabilir. `defineProperty` kullanılması, metodun `for...in` döngüsünde görünmesini engeller.

Bütün fonksiyonlar O(n) zaman kullanır. `reduce` dışındakiler O(n) bellek ister.

## Aklında kalsın

- Callback’e eleman, index ve dizi geçer.
- Boş yuvalar `i in arr` ile atlanır.
- `reduce`: başlangıç değeri yok ve dizi boşsa `TypeError`.
- Gruplama ve tekilleştirme tek geçişte yapılır.

## Tuzaklar

- Başlangıç değerini `if (init)` ile kontrol etmek. 0 ve boş string geçerli değerlerdir.
- `groupBy` içinde her turda yeni nesne ya da dizi yaymak. O(n²) olur.

## Devamı sorulabilir

- `flatMap`’i `reduce` ile yazar mısın?
- `uniqueBy` ilk kaydı tutuyor. Son kaydı nasıl tutardın?
