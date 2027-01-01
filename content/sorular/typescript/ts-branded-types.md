---
id: ts-branded-types
baslik: UserId beklenen yere ProductId geçmesini derleyiciye nasıl yakalatırsın?
soru_en: Both UserId and ProductId are strings. How do you make the compiler reject passing one where the other is expected?
konu: typescript
zorluk: orta
onem: iyi
tur: kod
dakika: 8
etiketler: ["branded-type","domain-modeling","structural-typing"]
kaynaklar: ["repo:software-engineering-roadmap/gates/01-typescript.md"]
ilgili: ["ts-inference-structural-typing","fe-ts-type-safe-api","ts-narrowing-type-guards"]
sahip: w2
---
## Soru

Bu kod derleniyor ama yanlış. Çalışma anına hiçbir şey eklemeden derleyicinin yakalamasını sağla. Aynı fikri “doğrulanmış e-posta” için de kullan.

```ts
type UserId = string
type ProductId = string

declare function getUser(id: UserId): void
const pid: ProductId = 'p_123'
getUser(pid) // derlenir
```

## İpuçları

1. `type UserId = string` yeni bir tip mi üretir, yoksa aynı tipe ikinci bir ad mı verir?
2. TypeScript şekle bakıyor. İki string’in şeklini tip seviyesinde nasıl farklı yaparsın?
3. `string & { readonly __brand: 'UserId' }` yaz. Düz bir string bu tipe atanabilir mi?
4. Etiketi yalnızca tek bir yerde, kontrolü yapan fonksiyonda ver.

## Kısa cevap

Tipe yalnızca derleyicinin gördüğü bir etiket eklerim: `string & { __brand: 'UserId' }`. ==Çalışma anında değer hâlâ düz bir string’dir, ama iki kimlik artık karışmaz.== Etiketi yalnızca doğrulayan fonksiyon verir.

## Cevap

### Neden derleniyordu?

`type` yeni tip üretmez, takma ad verir. Structural typing’de iki `string` aynı tiptir.

### Branded type

```ts
declare const brand: unique symbol
type Brand<T, B extends string> = T & { readonly [brand]: B }

type UserId = Brand<string, 'UserId'>
type ProductId = Brand<string, 'ProductId'>

function getUser(id: UserId): string {
  return `user:${id}` // string gibi kullanılır
}

const uid = 'u_1' as UserId
getUser(uid)
// getUser('u_1')  hata: düz string
// getUser('p_1' as ProductId)  hata: etiketler farklı
```

`unique symbol`, etiketin otomatik tamamlamada alan gibi görünmesini engeller. Nesnede gerçekten böyle bir alan yoktur, yalnızca tipte vardır.

### Doğrulanmış veriyi işaretle

Asıl kazanç, kontrol edilmiş değeri kontrol edilmemişten ayırmaktır:

```ts
type Email = Brand<string, 'Email'>

function parseEmail(input: string): Email | null {
  const value = input.trim().toLowerCase()
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? (value as Email) : null
}

function sendInvite(to: Email): string {
  return `gönderildi: ${to}`
}

const email = parseEmail(' Ada@Example.com ')
if (email) sendInvite(email)
// sendInvite('ada')  hata
```

==`sendInvite` içinde yeniden kontrol gerekmez, çünkü tip kontrolün yapıldığını kanıtlar.== Buna “parse, don’t validate” denir: doğrulayıp `true` döndürmek yerine, daha dar bir tip döndür.

Zod kullanıyorsan aynı iş şemada yapılır: `z.string().brand<'UserId'>()`.

### Ne zaman değer?

- Kimliklerin karışabildiği yerler: `transfer(from, to)` gibi aynı tipte ardışık parametreler.
- Birimler: kuruş ile lira, milisaniye ile saniye.
- Güvenlik sınırı: temizlenmiş HTML, doğrulanmış girdi.

Her string’i etiketlemek gürültüdür. Karışınca gerçek zarar veren değerlerle başla.

## Aklında kalsın

- `type` takma addır, yeni tip değildir.
- Etiket yalnızca derleme anında vardır.
- `as` yalnızca kontrol eden fonksiyonda olsun.
- Dar tip, yapılmış kontrolün kanıtıdır.

## Tuzaklar

- Her yerde `as UserId` yazmak. Koruma anlamını kaybeder.
- JSON’dan gelen değerin etiketli olduğunu varsaymak. Sınırda yine dönüştürmen gerekir.

## Devamı sorulabilir

- Java’da aynı işi `record UserId(String value)` ile yapmanın farkı ne?
- Etiketli tip, `Record<UserId, User>` anahtarı olabilir mi?
