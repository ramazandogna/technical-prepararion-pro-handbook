---
id: ts-utility-types
baslik: User tipinden public DTO ve güncelleme payload’u nasıl türetilir?
soru_en: Using built-in utility types, derive a public user DTO, an update payload, and the type getUser resolves to.
konu: typescript
zorluk: orta
onem: iyi
tur: kod
dakika: 8
etiketler: ["utility-types","pick","omit","dto"]
kaynaklar: ["ios:ts-utility-types","sbe:fe-ts-utility-types"]
ilgili: ["ts-conditional-mapped-types","fe-ts-type-safe-api","ts-generic-repository"]
sahip: w2
---
## Soru

```ts
type User = {
  id: string
  name: string
  email: string
  passwordHash: string
  createdAt: Date
}
```

Yeni bir alan listesi yazmadan şunları türet: dışarı verilecek kullanıcı, oluşturma ve güncelleme payload’u, `getUser()` çağrısının çözüldüğü tip.

## İpuçları

1. Üç işlem gerekiyor: alan çıkarmak, alanları isteğe bağlı yapmak, fonksiyonun sonucunu almak.
2. `Omit`, `Pick`, `Partial`, `ReturnType` ve `Awaited` bunlardan hangisine karşılık gelir?
3. Gelecek ay `User`’a kimlik numarası eklenirse `Omit<User, 'passwordHash'>` ne sızdırır?

## Kısa cevap

Payload’ları `User` tipinden `Pick`, `Omit` ve `Partial` ile türetirim, böylece tek kaynak kalır. ==Dışarı açılan veride `Pick` daha güvenlidir, çünkü sonradan eklenen hassas alan kendiliğinden sızmaz.== Fonksiyon sonucu için `Awaited<ReturnType<typeof getUser>>` kullanırım.

## Cevap

### Türetme

```ts
type PublicUser = Pick<User, 'id' | 'name'> // izin listesi
type CreateUser = Omit<User, 'id' | 'createdAt' | 'passwordHash'> & { password: string }
type UpdateUser = Partial<Pick<User, 'name' | 'email'>> // PATCH
type UserById = Record<User['id'], PublicUser>

declare function getUser(id: string): Promise<PublicUser>
type GetUserResult = Awaited<ReturnType<typeof getUser>> // PublicUser
```

Bu, backend’deki entity ve DTO ayrımının tip tarafıdır. Tipi daraltmak alanı çalışma anında **silmez**: sunucuda da yalnızca izinli alanları döndürmen gerekir.

```ts
const toPublic = ({ id, name }: User): PublicUser => ({ id, name })
```

### Bilmeye değer olanlar

| Tip | Ne yapar? |
| --- | --- |
| `Partial`, `Required` | alanları isteğe bağlı ya da zorunlu yapar |
| `Readonly` | alanları salt okunur yapar |
| `Pick`, `Omit` | alan seçer, alan çıkarır |
| `Record<K, V>` | anahtar ve değer tipinden nesne |
| `Exclude`, `Extract` | union üyelerini eler, seçer |
| `NonNullable` | `null` ve `undefined` çıkarır |
| `ReturnType`, `Parameters` | fonksiyonun çıktısı, girdileri |
| `Awaited` | promise’in içini açar |
| `NoInfer` | o yerden çıkarım yapılmasını engeller (5.4) |

### İncelikler

- ==`Omit` anahtarın var olduğunu denetlemez.== `Omit<User, 'pasword'>` yazım hatasıyla derlenir ve hash sızar. Denetleyen hâli kısadır:

```ts
type StrictOmit<T, K extends keyof T> = Omit<T, K>
```

- `Omit` union üzerinde dağılmaz, yalnızca ortak alanlar kalır. Her üyeye ayrı uygulamak için conditional tip gerekir.
- `Partial` ve `Readonly` tek seviye çalışır.
- `Exclude` union üyeleri içindir, nesne alanları için `Omit` kullan.

## Aklında kalsın

- Tek kaynak tip, gerisi türev.
- Dışarı açılan veride izin listesi: `Pick`.
- `Omit` yazım hatasını yakalamaz.
- Tip daraltmak alanı silmez.

## Tuzaklar

- `PublicUser` döndürdüğünü sanıp bütün `User` nesnesini `res.json` ile göndermek.
- Update tipi için `Partial<User>` kullanmak. `id` ve `passwordHash` da güncellenebilir görünür.

## Devamı sorulabilir

- “En az bir alan dolu olsun” kuralını tipte nasıl ifade edersin?
- `DeepPartial` yazar mısın?
