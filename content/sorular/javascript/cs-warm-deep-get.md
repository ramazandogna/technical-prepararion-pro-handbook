---
id: cs-warm-deep-get
baslik: get(obj, “a.b[0].c”) gibi güvenli bir okuma fonksiyonu nasıl yazılır?
soru_en: Implement get(obj, path, fallback) like lodash. Why would you write this instead of using optional chaining?
konu: javascript
zorluk: kolay
onem: iyi
tur: kod
dakika: 10
etiketler: ["object","path","optional-chaining","prototype-pollution"]
kaynaklar: ["ios:cs-warm-deep-get"]
ilgili: ["cs-warm-flatten-object-paths","js-nullish-falsy-defaults","js-prototype-chain"]
sahip: w2
---
## Soru

`get(obj, path, fallback)` yaz. İç içe değeri string yol ile okusun, bir adım eksikse `fallback` döndürsün.

```js
const data = { user: { addresses: [{ city: 'Tokyo' }], visits: 0 } }
get(data, 'user.addresses[0].city') // 'Tokyo'
get(data, 'user.phone.number', 'yok') // 'yok'
get(data, 'user.visits', 10) // 0
```

Neden `?.` yerine bunu yazarsın?

## İpuçları

1. Önce yolu anahtar listesine çevir. `a.b[0].c` nasıl `['a', 'b', '0', 'c']` olur?
2. `[n]` kısmını `.n` yap, noktadan böl, boş parçaları at.
3. Anahtarları sırayla yürü. Ara değer `null` ya da `undefined` olursa dur.
4. Yedek değeri yalnızca sonuç `undefined` ise döndür. 0, `''` ve `false` geçerli değerlerdir.

## Kısa cevap

Yolu anahtarlara böler, sırayla yürür ve ara değer boşsa yedeği döndürürüm. ==Yedek değer yalnızca `undefined` için döner, 0 ve boş string korunur.== Yol kod yazarken belliyse `?.` daha iyidir, bu fonksiyon çalışma anında gelen yollar içindir.

## Cevap

### Kod

```ts
function toKeys(path: string): string[] {
  return path.replace(/\[(\w+)\]/g, '.$1').split('.').filter(Boolean)
}

function get(obj: unknown, path: string | readonly string[], fallback?: unknown): unknown {
  const keys = typeof path === 'string' ? toKeys(path) : path
  let current: unknown = obj
  for (const key of keys) {
    if (current == null) return fallback
    current = (current as Record<string, unknown>)[key]
  }
  return current === undefined ? fallback : current
}
```

### Ayrıntılar

- `filter(Boolean)` baştaki köşeli parantezin bıraktığı boş parçayı atar: `[0].a`.
- `current == null` gevşek eşitliğin kabul gören tek kullanımıdır. `null` ve `undefined` değerini birlikte yakalar.
- Dizi biçimindeki yol, içinde nokta geçen anahtarları da destekler.

Karmaşıklık: yol uzunluğu k için O(k) zaman ve bellek.

### ?. mi, get mi?

```js
const city = data.user?.addresses?.[0]?.city ?? 'yok'
```

Yol sabitse bu satır tiplidir, kısadır ve hızlıdır. ==String yol ancak yol veriden geliyorsa mantıklıdır:== tablo sütun ayarı (`accessor: 'user.address.city'`), form kütüphaneleri, çeviri anahtarları.

### Yazma tarafında güvenlik

Aynı fikirle `set(obj, path, value)` yazarsan yolu kullanıcı belirlediğinde prototype pollution açığı oluşur:

```ts
const BLOCKED = new Set(['__proto__', 'constructor', 'prototype'])

function set(obj: Record<string, unknown>, path: string, value: unknown): void {
  const keys = toKeys(path)
  const last = keys.pop()
  if (last === undefined) return
  if (BLOCKED.has(last) || keys.some((k) => BLOCKED.has(k))) throw new Error('Geçersiz yol')

  let current = obj
  for (const key of keys) {
    const next = current[key]
    if (typeof next !== 'object' || next === null) current[key] = {}
    current = current[key] as Record<string, unknown>
  }
  current[last] = value
}
```

## Aklında kalsın

- Önce böl, sonra yürü.
- Ara değer boşsa dur.
- Yedek yalnızca `undefined` için.
- Sabit yolda `?.`, dinamik yolda `get`.

## Tuzaklar

- `return current || fallback` yazmak. 0 ve boş string kaybolur.
- `set` içinde `__proto__` anahtarına izin vermek.

## Devamı sorulabilir

- Dönüş tipini `'a.b'` yolundan çıkaracak bir tip yazar mısın?
- `set` diziler için `{}` yerine `[]` üretmeyi nasıl anlar?
