---
id: lang-type-erasure-mcq
baslik: TypeScript derlendikten sonra çalışma anında geriye ne kalır?
soru_en: After TypeScript is compiled to JavaScript, which of these still exist at runtime, and why does it matter?
konu: derleyiciler
zorluk: kolay
onem: sart
tur: cikti
dakika: 4
etiketler: ["typescript","type-erasure","enum","node"]
kaynaklar: ["ios:lang-type-erasure-mcq"]
ilgili: ["ts-runtime-vs-compile-time","lang-static-vs-dynamic-typing","be-lang-generics"]
sahip: w4
---
## Soru

`tsc` ya da esbuild kodu JavaScript’e çevirdikten sonra hangileri çalışma anında hâlâ vardır?

- a) `interface User { id: string }`
- b) `enum Role { Admin, User }`
- c) `const u = data as User` satırındaki tip kontrolü
- d) TypeScript `private` alanı olan bir `class`
- e) `function id<T>(x: T)` içindeki `T`

## İpuçları

1. Her biri için sor: bu satır JavaScript üretir mi, yoksa yalnız kodu mu tarif eder?
2. `as` bir dönüşüm mü, derleyiciye verilen bir söz mü?
3. `Role.Admin` çalışma anında okunabiliyorsa bir yerde nesne olmalı.

## Kısa cevap

**b ve d** kalır. ==TypeScript tipleri silinir: interface, type, generic ve `as` çalışma anında yoktur.== Bu yüzden tip, dışarıdan gelen veriyi doğrulamaz.

## Cevap

### Seçenekler

- **a) Silinir.** Interface yalnızca şekil tarifidir.
- **b) Kalır.** Normal enum gerçek bir nesneye dönüşür:

```js
var Role;
(function (Role) {
  Role[Role["Admin"] = 0] = "Admin";
  Role[Role["User"] = 1] = "User";
})(Role || (Role = {}));
```

- **c) Silinir.** `as` kod üretmez, hiçbir şeyi denetlemez.
- **d) Sınıf ve alan kalır, gizlilik kalmaz.** TypeScript `private` yalnız derlemede denetlenir. `user['secret']` çalışma anında okunur. Gerçek gizlilik için `#secret` kullan, bunu motor uygular.
- **e) Silinir.** `T` çalışma anında yoktur, `typeof T` yazamazsın.

Kod üreten diğer yapılar: constructor’daki parameter property (`constructor(private db: Db)`), değer içeren `namespace` ve decorator’lar. NestJS’in DI sistemi `emitDecoratorMetadata` ile üretilen bilgiye dayanır.

### Ne sonucu var?

**1. Veriyi sınırda doğrula.**

```ts
const user = JSON.parse(body) as User      // söz verdin, kontrol yok

const UserSchema = z.object({ id: z.string() })
const safe = UserSchema.parse(JSON.parse(body))   // gerçekten kontrol eder
```

**2. Enum yerine union çoğu zaman yeter.**

```ts
const ROLES = ['admin', 'user'] as const
type Role = (typeof ROLES)[number]         // 'admin' | 'user'
```

**3. Node `.ts` dosyasını doğrudan çalıştırır.** Node 22.18 ve 23.6’dan beri varsayılan olarak tipleri siler, buna type stripping denir. Yalnız silinebilen söz dizimi çalışır. Enum ve parameter property hata verir; bunları çeviren `--experimental-transform-types` bayrağı Node 26’da kaldırıldı. TypeScript’in `erasableSyntaxOnly` ayarı bu yapıları derlemede yasaklar.

**4. Hızlı araçlar tip kontrolü yapmaz.** esbuild, SWC ve Vite dosya dosya tip siler. ==CI’da ayrıca `tsc --noEmit` ya da `vue-tsc` çalıştır,== yoksa tip hatalı kod yayına çıkar.

## Aklında kalsın

- Tip, interface, generic ve `as` silinir.
- Enum ve sınıf kod üretir.
- TS `private` derlemede, `#private` çalışma anında korur.
- Dış veriyi şemayla doğrula.

## Tuzaklar

- `as number` yazınca metnin sayıya döndüğünü sanmak. `Number(x)` gerekir.

## Devamı sorulabilir

- Java generics’teki type erasure ile farkı nedir?
- `const enum` neden tek dosya derleyen araçlarda sorun çıkarır?
