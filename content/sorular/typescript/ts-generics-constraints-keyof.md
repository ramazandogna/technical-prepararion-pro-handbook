---
id: ts-generics-constraints-keyof
baslik: Alan adını denetleyen tip güvenli bir pluck ve groupBy nasıl yazılır?
soru_en: Write fully typed pluck(items, key) and groupBy(items, getKey), then derive a RouteName type from a runtime object.
konu: typescript
zorluk: orta
onem: sart
tur: kod
dakika: 12
etiketler: ["generics","keyof","typeof","constraints"]
kaynaklar: ["ios:ts-generics-constraints-keyof","sbe:fe-ts-generics"]
ilgili: ["fe-ts-keyof-typeof","ts-generic-repository","ts-utility-types","fe-coding-array-object"]
sahip: w2
---
## Soru

1. `pluck(items, key)` her elemanın `key` alanını döndürsün. Yanlış alan adı derlenmesin, dönüş tipi alanın tipi olsun.
2. `groupBy(items, getKey)` yaz.
3. `ROUTES` nesnesinden `RouteName` tipini türet.

## İpuçları

1. `pluck` iki tip parametresi ister: elemanın tipi ve anahtarın tipi. Anahtarı elemanın gerçek alanlarıyla nasıl sınırlarsın?
2. “T’nin K alanının tipi” nasıl yazılır?
3. Bir grup hiç oluşmayabilir. Dönüş tipi her anahtarın var olduğunu söylerse doğru mu olur?
4. İskelet: `function pluck<T, K extends keyof T>(items: readonly T[], key: K): T[K][]` ve `type RouteName = keyof typeof ROUTES`.

## Kısa cevap

Generic, girdinin tipini çıktıya taşır. ==`K extends keyof T` anahtarı gerçek alanlarla sınırlar, `T[K]` o alanın tipini verir.== Çalışma anındaki nesneden tip türetmek için `keyof typeof` kullanırım.

## Cevap

### pluck

```ts
function pluck<T, K extends keyof T>(items: readonly T[], key: K): T[K][] {
  return items.map((item) => item[key])
}

const users = [{ id: 1, name: 'Ana' }, { id: 2, name: 'Ken' }]
const names = pluck(users, 'name') // string[]
const ids = pluck(users, 'id') // number[]
// pluck(users, 'age')  hata: '"age"' is not assignable to '"id" | "name"'
```

`key: string` yazsaydın hem yanlış ad derlenir hem dönüş tipi kaybolurdu.

### groupBy

```ts
function groupBy<T, K extends PropertyKey>(
  items: readonly T[],
  getKey: (item: T) => K,
): Partial<Record<K, T[]>> {
  const out: Partial<Record<K, T[]>> = {}
  for (const item of items) (out[getKey(item)] ??= []).push(item)
  return out
}
```

==`Partial` burada dürüstlüktür:== `K` `'admin' | 'user'` ise ve hiç admin yoksa `out.admin` `undefined` olur. Düz `Record` bunu saklardı. ES2024’teki `Object.groupBy` da aynı nedenle `Partial` döndürür.

### Nesneden tip

```ts
const ROUTES = { home: '/', settings: '/settings', question: '/q/:id' } as const
type RouteName = keyof typeof ROUTES // 'home' | 'settings' | 'question'
type RoutePath = (typeof ROUTES)[RouteName] // '/' | '/settings' | '/q/:id'
```

### Kısıt ve varsayılan tip

```ts
type ApiResult<T, E extends Error = Error> = { ok: true; data: T } | { ok: false; error: E }

function longest<T extends { length: number }>(a: T, b: T): T {
  return a.length >= b.length ? a : b
}
```

`extends` yalnızca gövdenin ihtiyaç duyduğu kadar kısıtlar. `= Error` tip verilmezse kullanılır.

### Ne zaman generic yazma?

- Tip parametresi imzada yalnızca bir kez geçiyorsa çoğunlukla gereksizdir. Generic, iki yer arasındaki ilişkiyi anlatır.
- `async function api<T>(url: string): Promise<T>` bir ilişki kurmaz, gizli bir `as` ifadesidir. Çağıran istediği tipi yazar, kimse denetlemez. Bunun yerine şemayı parametre al.
- Tipi çağrıda elle yazma, çıkarıma bırak.

React’te aynı fikir generic bileşendir: `type ListProps<T> = { items: T[]; render: (item: T) => React.ReactNode }`. `render` içindeki `item` doğru tipi alır.

## Aklında kalsın

- `K extends keyof T` sınırlar, `T[K]` taşır.
- Eksik olabilecek anahtar: `Partial<Record>`.
- `keyof typeof` ve `as const` değerden tip üretir.
- Bir kez geçen tip parametresinden şüphelen.

## Tuzaklar

- `api<User>('/me')` çağrısını tip güvenli sanmak.
- Her fonksiyonu baştan generic yazmak.

## Devamı sorulabilir

- `get(obj, 'a.b.c')` yolunu nasıl tiplersin?
- `NoInfer<T>` hangi sorunu çözer?
