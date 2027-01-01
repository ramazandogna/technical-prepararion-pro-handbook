---
id: js-coercion-equality-references
baslik: Bu beş karşılaştırmadan hangileri true döner ve neden?
soru_en: Which of these expressions evaluate to true? Explain the conversion rules behind each one.
konu: javascript
zorluk: kolay
onem: sart
tur: cikti
dakika: 5
etiketler: ["coercion","equality","primitive","reference"]
kaynaklar: ["ios:js-coercion-equality-references","sbe:fe-js-types-coercion"]
ilgili: ["fe-js-copy-immutability","js-nullish-falsy-defaults"]
sahip: w2
---
## Soru

Hangileri `true` döner? Her biri için kararı veren kuralı söyle. Sonra primitive ve reference tip farkını anlat.

```js
[] == false
null == 0
NaN === NaN
Object.is(NaN, NaN)
({ a: 1 }) === ({ a: 1 })
```

## İpuçları

1. Her satır için önce şunu sor: bu operatör tip dönüştürüyor mu?
2. Gevşek eşitlikte boolean sayıya çevrilir. Nesne ise önce primitive’e çevrilir: `[]` önce `''`, sonra 0 olur.
3. `null` için özel kural var: gevşek eşitlikte yalnızca `null` ve `undefined` ile eşittir.
4. İki ayrı nesne literal’i bellekte kaç nesne demektir?

## Kısa cevap

Yalnızca birinci ve dördüncü `true` döner. İki eşittir tip dönüştürür, üç eşittir dönüştürmez, `Object.is` ise `NaN` değerini kendine eşit sayar. ==Nesneler içerikleriyle değil, referanslarıyla karşılaştırılır.==

## Cevap

### Tek tek

1. `false` 0 olur. `[]` önce `''`, sonra 0 olur. İki taraf 0, sonuç `true`.
2. `null` gevşek eşitlikte sayıya çevrilmez. Yalnızca `undefined` ile eşittir, sonuç `false`.
3. `NaN` kendine eşit olmayan tek değerdir, sonuç `false`. Kontrol için `Number.isNaN(x)` kullan.
4. `Object.is` iki `NaN` değerini eşit sayar, sonuç `true`.
5. İki ayrı nesne, iki ayrı referans. Sonuç `false`.

Boş dizi truthy’dir: `if ([])` bloğu çalışır. ==Truthy olmak ile gevşek eşitlik farklı kurallardır.==

### Ezberden sorulan birkaç satır

```js
typeof null // 'object', dilin ilk sürümünden kalan hata
;[] + [] // ''
'1' == 1 // true, string sayıya çevrilir
0 == '' // true
+0 === -0 // true
Object.is(+0, -0) // false
0.1 + 0.2 === 0.3 // false, IEEE 754 yuvarlaması
```

### Primitive ve reference

Yedi primitive tip var: `string`, `number`, `bigint`, `boolean`, `undefined`, `null`, `symbol`. Değiştirilemezler ve değerleriyle karşılaştırılırlar.

Nesne, dizi ve fonksiyonlarda değişken bir referans tutar. Atama ya da fonksiyona geçirme, nesneyi değil referansı kopyalar:

```js
const a = { tags: ['x'] }
const b = a
b.tags.push('y')
console.log(a.tags) // ['x', 'y'], a ve b aynı nesne
```

### Günlük kural

- Her yerde üç eşittir kullan.
- Kabul gören tek istisna `x == null` kalıbıdır. Hem `null` hem `undefined` değerini yakalar.
- React state ve dependency karşılaştırmasını `Object.is` ile yapar. Bu yüzden nesneyi yerinde değiştirirsen React farkı görmez.

## Aklında kalsın

- İki eşittir dönüştürür, üç eşittir dönüştürmez.
- `null` gevşek eşitlikte yalnızca `undefined` ile eşittir.
- `NaN` için `Number.isNaN` ya da `Object.is`.
- Nesnede eşitlik, aynı nesne olmak demektir.

## Tuzaklar

- "Boş dizi truthy, o hâlde `false` ile eşit olamaz" demek.
- `isNaN('abc')` ile `Number.isNaN('abc')` aynı sanmak. İlki önce sayıya çevirir ve `true` döner, ikincisi `false` döner.

## Devamı sorulabilir

- `[1] == 1` ne döner?
- İki nesnenin içeriğini nasıl karşılaştırırsın?
