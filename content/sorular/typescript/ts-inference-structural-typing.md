---
id: ts-inference-structural-typing
baslik: Aynı nesne değişkenden geçince derleniyor, doğrudan yazınca neden hata veriyor?
soru_en: TypeScript is structurally typed. What does that mean, and why does the first call compile while the second fails?
konu: typescript
zorluk: orta
onem: sart
tur: kavram
dakika: 6
etiketler: ["structural-typing","inference","satisfies"]
kaynaklar: ["ios:ts-inference-structural-typing"]
ilgili: ["ts-branded-types","fe-ts-keyof-typeof","ts-interface-vs-type"]
sahip: w2
---
## Soru

```ts
type Point = { x: number; y: number }
declare function draw(p: Point): void

const p3 = { x: 1, y: 2, z: 3 }
draw(p3) // derlenir
draw({ x: 1, y: 2, z: 3 }) // hata: 'z' does not exist in type 'Point'
```

“Structural typing” ne demek? İkinci çağrı neden hata verir? TypeScript tipleri nasıl çıkarır?

## İpuçları

1. `draw` argümanın tipinin adına mı bakar, içindeki alanlara mı?
2. İki çağrıda da şekil aynı. Farklı olan, argümanın nereden geldiği.
3. Doğrudan yazılan nesneye “taze” denir. Fazla alan büyük olasılıkla yazım hatasıdır, TypeScript orada ek bir kontrol yapar.
4. Aynı ekle çıkarım tarafını da düşün: `let a = 'hi'` ile `const b = 'hi'` aynı tipi mi alır?

## Kısa cevap

==TypeScript’te uyum tipin adına değil şekline bakar: gerekli alanlar varsa değer uyar.== İkinci çağrıda hata, taze nesne literal’lerine uygulanan ayrı bir fazla alan kontrolünden gelir. Bu kontrol yazım hatalarını yakalamak içindir.

## Cevap

### Structural typing

`p3` içinde `x` ve `y` var, yani bir `Point`’tir. Fazladan `z` sorun olmaz. Java ve C# böyle çalışmaz: onlarda aynı alanlara sahip iki sınıf birbirinin yerine geçmez.

### Fazla alan kontrolü

Nesneyi tipli bir yere **doğrudan** yazarsan TypeScript bilinmeyen alanı hata sayar. Amaç şunu yakalamak:

```ts
type Box = { width?: number }
// const box: Box = { widht: 10 }  hata: 'widht' yok, 'width' mi demek istedin?
```

Nesne önce bir değişkene girerse artık taze değildir ve yalnızca normal uyum kuralı uygulanır. ==Yani TypeScript “fazla alan yok” garantisi vermez.==

Bunun gerçek bir sonucu var: `Object.keys(point)` dönüş tipi `string[]` olur, `('x' | 'y')[]` değil. Çünkü çalışma anında başka anahtarlar da bulunabilir.

### Çıkarım nasıl çalışır?

```ts
let a = 'hi' // string, let değişebilir
const b = 'hi' // 'hi'
const cfg = { mode: 'dark' } // { mode: string }
const cfg2 = { mode: 'dark' } as const // { readonly mode: 'dark' }
const xs = [1, 'a'] // (string | number)[]
const lengths = ['a', 'bb'].map((s) => s.length) // s: string, bağlamdan gelir
```

Değişebilen yerde literal tip genişler. `as const` bunu durdurur.

### satisfies

Değeri bir tipe karşı denetler ama değişkenin kendi dar tipini korur:

```ts
const routes = { home: '/', about: '/about' } satisfies Record<string, string>
routes.home // tamam
// routes.contact  hata: böyle bir anahtar yok
```

`const routes: Record<string, string>` yazsaydın `routes.contact` derlenirdi.

### Nerede tip yazmalı?

Yerel değişkende çıkarıma güven. Dışa açılan fonksiyonun parametre ve dönüş tipini, dışarıdan gelen veriyi açıkça yaz. Böylece bir iç değişiklik, dış sözleşmeyi sessizce değiştirmez.

`UserId` ve `OrderId` ikisi de `string` ise birbirinin yerine geçer. Ayırmak gerekiyorsa branded type kullanılır.

## Aklında kalsın

- Uyum şekle bakar, ada değil.
- Fazla alan kontrolü yalnızca taze literal’de.
- `const` daraltır, `let` ve nesne alanı genişletir.
- `satisfies` denetler, genişletmez.

## Tuzaklar

- Fazla alan hatasını structural typing’in kendisi sanmak.
- Hatayı susturmak için nesneyi `as Point` ile işaretlemek.

## Devamı sorulabilir

- `UserId` ile `OrderId` karışmasını nasıl önlersin?
- `{}` tipi neden neredeyse her değeri kabul eder?
