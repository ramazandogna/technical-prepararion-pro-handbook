---
id: fe-ts-keyof-typeof
baslik: as const, typeof ve keyof ile bir listeden nasıl tip üretilir?
soru_en: What type does each alias resolve to? Explain keyof, typeof, indexed access types and as const.
konu: typescript
zorluk: orta
onem: iyi
tur: cikti
dakika: 6
etiketler: ["keyof","typeof","as-const","indexed-access"]
kaynaklar: ["sbe:fe-ts-keyof-typeof"]
ilgili: ["ts-generics-constraints-keyof","fe-ts-enums","ts-template-literal-events"]
sahip: w2
---
## Soru

Her tip neye çözülür? `as const` silinirse hangileri değişir?

```ts
const ROLES = ['admin', 'editor', 'viewer'] as const
type Role = (typeof ROLES)[number]

const config = { apiUrl: '/api', retries: 3 }
type Config = typeof config
type ConfigKey = keyof Config
type Retries = Config['retries']
```

## İpuçları

1. `typeof`, tip yazılan yerde JavaScript’teki `typeof` ile aynı işi mi yapar?
2. `keyof` bir nesne tipinden ne üretir?
3. `T['alan']` bir alanın tipini verir. Dizide `[number]` ne demek olur?
4. `as const` olmadan dizinin tipi `string[]` olurdu. O zaman `Role` ne olur?

## Kısa cevap

`Role` `'admin' | 'editor' | 'viewer'`, `ConfigKey` `'apiUrl' | 'retries'`, `Retries` ise `number` olur. ==`as const` değeri literal ve salt okunur tipe sabitler, böylece çalışan listeden union türetebilirsin.== O olmazsa `Role` yalnızca `string` olur.

## Cevap

### Dört parça

| Yazım | Anlamı |
| --- | --- |
| `typeof value` | değişkenin tipi |
| `keyof T` | `T` alan adlarının union’ı |
| `T['x']` | `x` alanının tipi |
| `T[number]` | dizi elemanının tipi |

`typeof` iki ayrı şeydir. `if (typeof x === 'string')` çalışan koddur ve string döndürür. `type Config = typeof config` derleyiciye aittir ve silinir.

### Neden yararlı?

Çalışma anındaki liste ile tip aynı yerden gelir:

```ts
function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value)
}

const fromQuery = new URLSearchParams('role=editor').get('role') ?? ''
if (isRole(fromQuery)) {
  const role: Role = fromQuery // daraldı
}
```

==Yeni rol eklemek için tek satır değişir:== açılır menü, doğrulama ve tip birlikte güncellenir. `ROLES as readonly string[]` gerekir, çünkü `includes` yalnızca dizinin kendi eleman tipini kabul eder.

### Nesneden değer union’ı

```ts
const STATUS_LABEL = { paid: 'Ödendi', refunded: 'İade edildi' } as const
type Status = keyof typeof STATUS_LABEL // 'paid' | 'refunded'
type Label = (typeof STATUS_LABEL)[Status] // 'Ödendi' | 'İade edildi'
```

### as const sınırı

`as const` yalnızca derleme anında korur. Çalışan dizi dondurulmaz, `any` üzerinden hâlâ değiştirilebilir. Gerçek dondurma için `Object.freeze` gerekir.

Nesneyi hem denetlemek hem dar tutmak için `satisfies` ile birleştir: `{ ... } as const satisfies Record<string, string>`.

### Object.keys neden string[] döner?

`keyof` derleme anında bilinen alanları verir. Çalışan nesnede fazladan alan olabilir, bu yüzden TypeScript `Object.keys(config)` için `string[]` der.

## Aklında kalsın

- `typeof` değerden tipe, `keyof` tipten anahtarlara.
- `[number]` dizinin elemanı.
- `as const` literal ve readonly yapar.
- Liste ve tip tek kaynaktan.

## Tuzaklar

- `as const` yazmayı unutup `Role` tipinin sessizce `string` olması.
- Aynı union’ı bir de elle yazıp iki kaynağı ayrı ayrı güncellemek.

## Devamı sorulabilir

- Aynı işi `enum` ile yapmanın farkı ne?
- `keyof any` neye çözülür?
