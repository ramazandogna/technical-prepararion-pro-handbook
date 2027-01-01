---
id: ts-runtime-vs-compile-time
baslik: Promise<User> dönen fonksiyon üretimde neden undefined hatasıyla çöker?
soru_en: A typed fetchUser(): Promise<User> crashes in production. Why did TypeScript not catch it, and how do you make the boundary safe?
konu: typescript
zorluk: orta
onem: sart
tur: kavram
dakika: 7
etiketler: ["type-erasure","zod","validation"]
kaynaklar: ["ios:ts-runtime-vs-compile-time"]
ilgili: ["fe-ts-type-safe-api","ts-any-unknown-never","fe-ts-enums","lang-type-erasure-mcq"]
sahip: w2
---
## Soru

Bu kod üretimde `Cannot read properties of undefined` hatası veriyor. TypeScript neden yakalamadı? Derlemeden sonra tiplerden geriye ne kalır? Sınırı nasıl güvenli yaparsın?

```ts
type User = { id: string; name: string }

async function fetchUser(id: string): Promise<User> {
  const res = await fetch(`/api/users/${id}`)
  return res.json()
}

const user = await fetchUser('1')
user.name.toUpperCase()
```

## İpuçları

1. Derlenmiş JavaScript’i gözünün önüne getir. `Promise<User>` nerede?
2. `res.json()` hangi tipi döndürür? Bu tip `User`’a neden itirazsız uyar?
3. Sunucu `{ "data": { "name": "Ada" } }` ya da 500 hata gövdesi dönmüş olabilir mi?
4. Önce `res.ok` kontrol et, sonra gövdeyi bir şemadan geçir. Tipi de o şemadan türet.

## Kısa cevap

==Tipler derlemede silinir, `Promise<User>` bir kontrol değil derleyiciye verilmiş bir sözdür.== API başka bir şekil döndürünce bunu durduran kod yoktur. Verinin girdiği yerde şemayla doğrularım ve tipi şemadan türetirim.

## Cevap

### Neden yakalanmadı?

`res.json()` tipi `Promise<any>`. `any` her tipe uyduğu için derleyici susar. Çalışan kodda ise tip yoktur:

```js
async function fetchUser(id) {
  const res = await fetch(`/api/users/${id}`)
  return res.json()
}
```

### Derlemeden sonra ne kalır?

| Silinir | Kod üretir |
| --- | --- |
| `interface`, `type`, generic | `enum` (düz `const enum` çoğunlukla yerine konur) |
| `as`, `satisfies`, `!` | değer içeren `namespace` |
| `import type` | `constructor(private x: number)` |
| parametre ve dönüş tipleri | decorator’lar |

Araçlar silinebilir sözdizimine yöneliyor. Node, 22.18 ve 23.6’dan beri `.ts` dosyasını tipleri silerek çalıştırır ama denetlemez. `enum` ve parametre property’si görünce hata verir. TypeScript 5.8 ile gelen `erasableSyntaxOnly` bu sözdizimini baştan yasaklar.

### Sınırı güvenli yap

```ts
import { z } from 'zod'

const UserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.email().optional(), // Zod 4
})
type User = z.infer<typeof UserSchema>

async function fetchUser(id: string): Promise<User> {
  const res = await fetch(`/api/users/${id}`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return UserSchema.parse(await res.json()) // şekil yanlışsa burada, açık mesajla durur
}
```

Tip şemadan türediği için ikisi zamanla ayrışmaz. Hatayı fırlatmak yerine elle ele almak istersen `safeParse` kullan.

### Sınırlar nereler?

HTTP yanıtı, istek gövdesi, `localStorage`, `postMessage`, ortam değişkenleri, kuyruk mesajı, dosya. ==Sınırda doğrula, içeride tipe güven.== Aynı veriyi her katmanda yeniden kontrol etmek gereksizdir.

OpenAPI’den tip üretmek ya da tipleri paylaşmak yardımcı olur ama gelen veriyi yine denetlemez.

## Aklında kalsın

- Tipler çalışma anında yoktur.
- `res.json()` `any` döndürür.
- Şema tek kaynak, tip ondan türer.
- Doğrulama sınırda yapılır.

## Tuzaklar

- “TypeScript kullanıyoruz, API’nin şekli garanti” demek.
- `if (x instanceof User)` ile bir `interface`’i kontrol etmeye çalışmak. Çalışma anında öyle bir şey yok.

## Devamı sorulabilir

- NestJS neden `interface` yerine class DTO ister?
- Tipleri NestJS backend ile Vue frontend arasında nasıl paylaşırsın?
