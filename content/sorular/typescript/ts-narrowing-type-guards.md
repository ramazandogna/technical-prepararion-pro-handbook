---
id: ts-narrowing-type-guards
baslik: Bu type guard neden yalan söylüyor ve filter neden tipi daraltmıyor?
soru_en: This code has one compile error and one runtime bug. Find both, and explain narrowing and type predicates.
konu: typescript
zorluk: orta
onem: sart
tur: hata-bul
dakika: 8
etiketler: ["narrowing","type-guard","union","intersection"]
kaynaklar: ["ios:ts-narrowing-type-guards","sbe:fe-ts-union-intersection"]
ilgili: ["ts-any-unknown-never","ts-discriminated-unions-exhaustive","ts-runtime-vs-compile-time"]
sahip: w2
---
## Soru

Kodda bir derleme hatası, bir de çalışma anı hatası var. İkisini de bul ve düzelt.

```ts
type User = { id: string; name: string; email?: string }

function isUser(x: unknown): x is User {
  return typeof x === 'object' && x !== null && 'id' in x
}

function emailsFrom(payload: unknown[]): string[] {
  const users = payload.filter(isUser)
  console.log(users.map((u) => u.name.toUpperCase()))
  return users
    .filter((u) => u.email !== undefined)
    .map((u) => u.email.toLowerCase())
}
```

## İpuçları

1. İkinci `filter` çağrısından sonra dizinin tipi öncekinden farklı mı?
2. Callback içindeki daraltma callback içinde kalır. Dizinin eleman tipini değiştirmek için `filter` ne tür bir fonksiyon ister?
3. `isUser` “bu bir User” diyor. Hangi alanları gerçekten kontrol ediyor?
4. `(u: User): u is User & { email: string } => u.email !== undefined` yaz. `isUser` içine de `id` ve `name` için tip kontrolü ekle.

## Kısa cevap

Derleme hatası `u.email` satırındadır: callback’te alan kontrolü yapmak dizinin eleman tipini değiştirmez. Çalışma anı hatası ise `isUser` fonksiyonundadır, yalnızca `id`’ye bakıp `name` sözü verir. ==Derleyici bir type predicate’in gövdesini doğrulamaz, sana inanır.==

## Cevap

### Derleme hatası

`u.email !== undefined` yalnızca o callback’in içinde daraltır. Dizi `User[]` olarak kalır. TypeScript 5.5 bazı callback’lerden predicate’i kendisi çıkarır, örneğin `x => x !== undefined`. Ama bunu parametrenin kendisi daralınca yapar, bir alanı daralınca yapmaz.

```ts
type User = { id: string; name: string; email?: string }

const hasEmail = (u: User): u is User & { email: string } => u.email !== undefined
const emails = (users: User[]) => users.filter(hasEmail).map((u) => u.email.toLowerCase())

// ya da predicate olmadan
const emails2 = (users: User[]) => users.flatMap((u) => (u.email ? [u.email.toLowerCase()] : []))
```

### Çalışma anı hatası

`{ id: '1' }` kontrolü geçer, `u.name.toUpperCase()` çöker. Predicate, sözünü verdiği bütün alanları kontrol etmeli:

```ts
function isUser(x: unknown): x is User {
  return (
    typeof x === 'object' && x !== null &&
    'id' in x && typeof x.id === 'string' &&
    'name' in x && typeof x.name === 'string' &&
    (!('email' in x) || x.email === undefined || typeof x.email === 'string')
  )
}
```

Alan sayısı artınca bunu elle yazma, şema kullan.

### Union ve intersection

`A | B` değer ikisinden biri demektir, daraltmadan yalnızca ortak alanlara erişirsin. `A & B` ikisinin alanlarını birlikte taşır.

```ts
function format(v: string | number): string {
  if (typeof v === 'string') return v.toUpperCase() // string
  return v.toFixed(2) // number
}
```

==Narrowing, derleyicinin kod akışını izleyerek tipi küçültmesidir.==

### Daraltma araçları

| Araç | Örnek |
| --- | --- |
| `typeof` | `typeof v === 'string'` |
| `instanceof` | `err instanceof Error` |
| `in` | `'id' in x` |
| eşitlik, truthiness | `if (user)` |
| ayırt edici alan | `s.status === 'success'` |
| predicate | `x is User` |
| assertion fonksiyonu | `asserts x is User` |

Assertion fonksiyonu `boolean` döndürmez, uymuyorsa hata fırlatır. Sonraki satırlarda tip daralmış olur.

```ts
function assertUser(x: unknown): asserts x is User {
  if (!isUser(x)) throw new Error('Geçersiz kullanıcı')
}
```

### Daraltma ne zaman kaybolur?

- Değişkene yeniden değer atanınca.
- Daha sonra yeniden atanan bir `let` değişkenini callback içinde okuyunca. Değeri önce bir `const`’a al. TypeScript 5.4’ten beri son atamadan sonra yazılan callback’lerde daraltma korunur.

## Aklında kalsın

- Callback içindeki daraltma dışarı taşmaz.
- `filter` için predicate ya da `flatMap`.
- Predicate denetlenmeyen bir sözdür.
- Union’da önce daralt, sonra kullan.

## Tuzaklar

- `u.email!` yazıp geçmek. Hata gizlenir.
- `'status' in e` kontrolüyle `status: number` sözü vermek.

## Devamı sorulabilir

- Assertion fonksiyonunu predicate yerine ne zaman seçersin?
- `Array.isArray(x)` `unknown` değeri hangi tipe daraltır?
