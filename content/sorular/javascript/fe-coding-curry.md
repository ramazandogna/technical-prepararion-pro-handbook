---
id: fe-coding-curry
baslik: curry, pipe ve compose fonksiyonlarını nasıl yazarsın?
soru_en: Write curry so that curry(sum)(1)(2)(3) and curry(sum)(1, 2)(3) both work. Then write pipe and compose.
konu: javascript
zorluk: orta
onem: ek
tur: kod
dakika: 10
etiketler: ["curry","pipe","compose","closure"]
kaynaklar: ["sbe:fe-coding-curry"]
ilgili: ["js-mc-curry-memoize","fe-js-closure","js-this-binding"]
sahip: w2
---
## Soru

`curry(sum)(1)(2)(3)`, `curry(sum)(1, 2)(3)` ve `curry(sum)(1)(2, 3)` aynı sonucu versin. Sonra `pipe` ve `compose` yaz. Varsayılan parametreli fonksiyonda ne olur?

## İpuçları

1. Yeterli argüman toplandığını nereden anlarsın?
2. Yetmiyorsa, şimdiye kadar gelenleri hatırlayan yeni bir fonksiyon döndür.
3. `fn.length` beklenen parametre sayısını verir. `(a, b = 1) => a + b` için kaçtır?
4. İskelet: `args.length >= arity ? fn(...args) : (...more) => curried(...args, ...more)`.

## Kısa cevap

Gelen argümanları closure’da biriktiririm, sayı yeterli olunca fonksiyonu çağırırım. ==Beklenen sayı `fn.length` ile bulunur, ama bu değer varsayılan ve rest parametreleri saymaz.== `pipe` fonksiyonları soldan sağa, `compose` sağdan sola uygular.

## Cevap

### curry

```ts
function curry(fn: (...args: any[]) => any, arity = fn.length) {
  return function curried(this: unknown, ...args: any[]): any {
    if (args.length >= arity) return fn.apply(this, args)
    return (...more: any[]) => curried.apply(this, [...args, ...more])
  }
}

const sum = (a: number, b: number, c: number) => a + b + c
const add = curry(sum)
console.log(add(1)(2)(3), add(1, 2)(3), add(1)(2, 3)) // 6 6 6
```

Her ara çağrı yeni bir fonksiyon döndürür. `add(1)` sonucunu saklayıp birçok kez kullanabilirsin, çünkü biriken dizi değiştirilmez, kopyalanır.

### fn.length tuzağı

```ts
console.log(((a: number, b = 1) => a + b).length) // 1
console.log(((...xs: number[]) => xs.length).length) // 0
```

==`arity` parametresini bu yüzden dışarıdan da verilebilir yaptık:== `curry(Math.max, 3)`.

### pipe ve compose

```ts
const pipe = <T>(...fns: Array<(x: T) => T>) => (x: T): T => fns.reduce((v, f) => f(v), x)
const compose = <T>(...fns: Array<(x: T) => T>) => (x: T): T => fns.reduceRight((v, f) => f(v), x)

const slugify = pipe<string>(
  (s) => s.trim(),
  (s) => s.toLowerCase(),
  (s) => s.replaceAll(' ', '-'),
)
console.log(slugify('  Event Loop Nedir ')) // event-loop-nedir
```

### Nerede işe yarar?

Bir fonksiyonu önceden ayarlamak için: `const byRole = curry((role, user) => user.role === role)` ve `users.filter(byRole('admin'))`. Çoğu kodda düz bir arrow aynı işi daha okunur yapar: `users.filter((u) => u.role === 'admin')`. Redux middleware imzası da curry biçimindedir: `store => next => action`.

n parametreli fonksiyonun tam çağrısı en fazla n ara fonksiyon üretir.

## Aklında kalsın

- Argüman biriktir, yetince çağır.
- `fn.length` varsayılan ve rest parametreyi saymaz.
- `pipe` soldan sağa, `compose` sağdan sola.

## Tuzaklar

- Biriken argümanları ortak bir diziye `push` etmek. İkinci kullanım birincinin argümanlarını görür.
- Curry ile partial application’ı aynı sanmak. `bind` bir kez bağlar, curry yetene kadar ister.

## Devamı sorulabilir

- Farklı tipler arasında geçen bir `pipe` nasıl tiplenir?
- `curry(fn)(1)()` çağrısı ne yapmalı?
