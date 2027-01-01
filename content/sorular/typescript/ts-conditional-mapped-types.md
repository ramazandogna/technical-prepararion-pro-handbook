---
id: ts-conditional-mapped-types
baslik: ElementType, DeepReadonly ve Getters tiplerini nasıl yazarsın?
soru_en: Implement ElementType, DeepReadonly and Getters, and explain why ToArray<string | number> gives string[] | number[].
konu: typescript
zorluk: zor
onem: iyi
tur: kod
dakika: 12
etiketler: ["conditional-types","mapped-types","infer","template-literal"]
kaynaklar: ["ios:ts-conditional-mapped-types","sbe:fe-ts-mapped-conditional"]
ilgili: ["ts-utility-types","ts-template-literal-events","ts-generics-constraints-keyof"]
sahip: w2
---
## Soru

1. `ElementType<T>`: dizinin eleman tipi, dizi değilse `T`.
2. `DeepReadonly<T>`: her derinlikte `readonly`.
3. `Getters<T>`: `{ name: string }` tipini `{ getName: () => string }` yapsın.

Sonra `type ToArray<T> = T extends unknown ? T[] : never` için `ToArray<string | number>` sonucunun neden `string[] | number[]` olduğunu açıkla.

## İpuçları

1. “T bir şeyin dizisi mi, öyleyse o şey ne?” sorusundaki parçayı yakalayan anahtar kelime hangisi?
2. `{ [K in keyof T]: ... }` bütün alanları gezer. Fonksiyon alanına ne yapmalısın?
3. Mapped type içinde `as` ile anahtarı yeniden adlandırabilirsin. Yeni ad için template literal tip ve `Capitalize` kullan.
4. `T` çıplak bir tip parametresiyse koşul union’ın her üyesine ayrı uygulanır. `[T] extends [unknown]` yazarsan ne değişir?

## Kısa cevap

Conditional tip tip seviyesinde bir `if`’tir, `infer` eşleşen parçayı yakalar. Mapped tip ise alanları tek tek dönüştürür. ==Koşul çıplak bir tip parametresine bakıyorsa union’ın her üyesine ayrı uygulanır, buna distribution denir.==

## Cevap

### Üç tip

```ts
type ElementType<T> = T extends readonly (infer U)[] ? U : T

type DeepReadonly<T> = T extends (...args: never[]) => unknown
  ? T // fonksiyona dokunma
  : T extends object
    ? { readonly [K in keyof T]: DeepReadonly<T[K]> }
    : T

type Getters<T> = {
  [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K]
}
```

```ts
type E1 = ElementType<string[]> // string
type E2 = ElementType<number> // number
type G = Getters<{ name: string; age: number }>
// { getName: () => string; getAge: () => number }
```

`string & K`, symbol ve number anahtarları eler, çünkü `Capitalize` yalnızca string kabul eder.

### Mapped tipin araçları

- **Ekle ve kaldır:** `readonly`, `?`, `-readonly`, `-?`. `Required<T>` tam olarak `{ [K in keyof T]-?: T[K] }` demektir.
- **Yeniden adlandır:** `as` ile.
- **Ele:** anahtarı `never` yaparsan alan düşer.

```ts
type OnlyStrings<T> = { [K in keyof T as T[K] extends string ? K : never]: T[K] }
type S = OnlyStrings<{ id: number; name: string }> // { name: string }
```

### infer ile yerleşik tipler

`ReturnType` ve `Awaited` sihir değildir, aynı desenle yazılır:

```ts
type MyReturn<F> = F extends (...args: any[]) => infer R ? R : never
type Unwrap<T> = T extends PromiseLike<infer U> ? Unwrap<U> : T
```

### Distribution

```ts
type ToArray<T> = T extends unknown ? T[] : never
type X = ToArray<string | number> // string[] | number[]

type ToArrayAll<T> = [T] extends [unknown] ? T[] : never
type Y = ToArrayAll<string | number> // (string | number)[]
```

`Exclude<T, U> = T extends U ? never : T` bu davranış sayesinde çalışır: her üye ayrı sınanır, `never` olanlar düşer. ==İstemediğinde iki tarafı da köşeli paranteze al.==

Bir sonucu şaşırtıcıdır: `ToArray<never>` yine `never` verir, çünkü dağıtılacak üye yoktur.

### Ne zaman kullanırsın?

Kütüphane tiplerinde ve ayardan tip türetirken. Uygulama kodunda okunur tip, zeki tipten iyidir. Derin recursive tipler editörü de yavaşlatır.

## Aklında kalsın

- `infer` eşleşen parçayı yakalar.
- Mapped tip gezer, `as` yeniden adlandırır, `never` eler.
- Çıplak tip parametresi dağılır, `[T]` durdurur.
- Uygulama kodunda ölçülü kullan.

## Tuzaklar

- Distribution’ı unutup beklenmedik union almak.
- `DeepReadonly` içinde fonksiyon ve `Date` gibi tipleri de parçalamak.

## Devamı sorulabilir

- `DeepReadonly` `Map` ve `Date` için ne yapmalı?
- Bir tipin testini nasıl yazarsın?
