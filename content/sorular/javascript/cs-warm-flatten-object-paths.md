---
id: cs-warm-flatten-object-paths
baslik: İç içe nesneyi “a.b.0” anahtarlarına nasıl düzleştirirsin?
soru_en: Flatten a nested object into dot paths. Then flatten a nested array with a depth parameter, without using flat.
konu: javascript
zorluk: orta
onem: iyi
tur: kod
dakika: 15
etiketler: ["recursion","stack","object","array"]
kaynaklar: ["ios:cs-warm-flatten-object-paths","sbe:fe-coding-flatten"]
ilgili: ["cs-warm-deep-get","js-mc-deep-clone","fe-js-runtime"]
sahip: w2
---
## Soru

`flattenObject(obj)` iç içe nesneyi tek seviyeye indirsin:

```js
flattenObject({ user: { name: 'Aki', tags: ['a', 'b'] }, active: true })
// { 'user.name': 'Aki', 'user.tags.0': 'a', 'user.tags.1': 'b', active: true }
```

Sonra `flat` kullanmadan `flattenArray(arr, depth)` yaz.

## İpuçları

1. Her değer ya kapsayıcıdır (düz nesne, dizi) ya yapraktır. İkisine ne yapılır?
2. Yanında o ana kadarki yolu taşıyan bir `walk(value, path)` fonksiyonu yaz.
3. `typeof null` sonucu `'object'`. `Date` de bir nesnedir ama parçalanmasını istemezsin.
4. Boş nesne ve boş dizi için içeri girersen o alan sonuçtan kaybolur. Yaprak say.

## Kısa cevap

Yolu taşıyarak recursive gezerim: düz nesne ve dizilerin içine girerim, geri kalan her şeyi yaprak olarak yazarım. ==Kapsayıcı kontrolü `null` ve `Date` değerlerini elemelidir.== Her düğüme bir kez uğradığım için O(n) çalışır.

## Cevap

### Nesne

Desen, ağaç üzerinde DFS. Veri iç içe olduğu için recursion doğal uyar.

```ts
function isContainer(v: unknown): v is Record<string, unknown> | unknown[] {
  if (Array.isArray(v)) return true
  if (typeof v !== 'object' || v === null) return false
  const proto = Object.getPrototypeOf(v)
  return proto === Object.prototype || proto === null
}

function flattenObject(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}

  const walk = (value: unknown, path: string) => {
    if (isContainer(value) && Object.keys(value).length > 0) {
      for (const [key, child] of Object.entries(value)) {
        walk(child, path ? `${path}.${key}` : key)
      }
    } else if (path) {
      out[path] = value
    }
  }

  walk(obj, '')
  return out
}
```

### Vermen gereken kararlar

- **Boş kapsayıcı:** `{ a: {} }` sonucunda `a: {}` kalır. Böylece işlem geri alınabilir.
- **Noktalı anahtar:** `{ 'a.b': 1 }` ile `{ a: { b: 1 } }` aynı sonucu verir. Gerekiyorsa başka ayırıcı seç.
- **Döngü:** JSON verisinde olmaz. Genel nesnede ziyaret edilenleri `WeakSet` ile izle.

### Derinlik parametreli dizi

```ts
function flattenArray(arr: readonly unknown[], depth = Infinity): unknown[] {
  const out: unknown[] = []
  for (const v of arr) {
    if (Array.isArray(v) && depth > 0) {
      for (const inner of flattenArray(v, depth - 1)) out.push(inner)
    } else {
      out.push(v)
    }
  }
  return out
}
```

### Recursion olmadan

Çok derin veride recursion call stack’i taşırır. Açık stack bu sınırı kaldırır:

```ts
function flattenDeep(arr: readonly unknown[]): unknown[] {
  const stack: unknown[] = [...arr].reverse()
  const out: unknown[] = []
  while (stack.length > 0) {
    const v = stack.pop()
    if (Array.isArray(v)) {
      for (let i = v.length - 1; i >= 0; i--) stack.push(v[i])
    } else {
      out.push(v)
    }
  }
  return out
}
```

Elemanlar ters sırayla eklenir, böylece `pop` doğru sırayı verir.

Karmaşıklık: n düğüm için O(n) zaman. Nesnede yol metinlerinin üretimi de eklenir. ==Ek bellek derinlik kadardır, recursion’da bu call stack’tir.==

## Aklında kalsın

- Kapsayıcıya gir, yaprağı yaz.
- `null`, `Date` ve `Map` yapraktır.
- Boş kapsayıcı için karar ver ve söyle.
- Derin veride açık stack.

## Tuzaklar

- Üst seviye anahtarların başına nokta koymak: `.user`.
- `acc.concat(...)` ile biriktirmek. Her adım diziyi kopyalar, O(n²) olabilir.

## Devamı sorulabilir

- Tersini yapan `unflatten` fonksiyonunu yazar mısın?
- Bunu form alanı adları ya da çeviri anahtarları için nasıl kullanırsın?
