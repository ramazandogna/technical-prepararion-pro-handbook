---
id: fe-js-collections
baslik: Hangi dizi metodunu, hangi koleksiyonu ne zaman seçersin?
soru_en: Which array methods do you use when, and when is a Map or Set better than an object or array?
konu: javascript
zorluk: kolay
onem: iyi
tur: karsilastirma
dakika: 7
etiketler: ["array","map","set","groupby"]
kaynaklar: ["sbe:fe-js-collections"]
ilgili: ["fe-coding-array-object","js-memory-gc-weak-collections","cs-warm-group-orders-by-customer"]
sahip: w2
---
## Soru

`map`, `filter`, `reduce`, `find`, `some`, `every` ve `flatMap` ne zaman kullanılır? `Map` ve `Set`, düz nesne ve diziye göre ne kazandırır? Aşağıdaki kodu hızlandır.

```js
const visible = products.filter((p) => selectedIds.includes(p.id))
```

## İpuçları

1. Önce dönüş değerini düşün: aynı uzunlukta dizi, daha kısa dizi, tek eleman, boolean ya da tek sonuç.
2. Örnekte `includes` her ürün için bütün `selectedIds` dizisini gezer. Toplam maliyet nedir?
3. Üyelik kontrolünü O(1) yapan koleksiyon hangisi?
4. Anahtar kullanıcıdan geliyorsa düz nesnede `__proto__` ya da `constructor` anahtarı ne yapar?

## Kısa cevap

Metodu dönüş değerine göre seçerim: dönüştürmek `map`, elemek `filter`, tek sonuç `reduce`. ==Büyük listede `includes` yerine `Set.has` kullanmak O(n·m) işi O(n + m) yapar.== Dinamik anahtarlarda düz nesne yerine `Map` seçerim.

## Cevap

### Metot seçimi

| İstediğin | Metot |
| --- | --- |
| Her elemanı dönüştür | `map` |
| Bazılarını tut | `filter` |
| İlk eşleşen eleman | `find`, sondan `findLast` |
| En az biri, hepsi | `some`, `every` |
| Dönüştür ve bir seviye düzleştir | `flatMap` |
| Toplam, özel bir birikim | `reduce` |
| Grupla | `Object.groupBy`, `Map.groupBy` (ES2024) |

`some`, `every` ve `find` cevabı bulunca durur, diğerleri bütün diziyi gezer. Yan etki için `forEach` ya da `for...of` kullan, `map` değil.

### Örneği hızlandır

```js
const selected = new Set(selectedIds)
const visible = products.filter((p) => selected.has(p.id))
```

### Yerinde değiştirenler

`push`, `splice`, `sort` ve `reverse` diziyi değiştirir. ES2023 kopya döndüren karşılıkları ekledi: `toSorted`, `toReversed`, `toSpliced`, `with`. React state’inde bunları seç.

### Hangi koleksiyon?

- **Array:** sıra ve index önemli, listeyi ekrana basacaksın.

![Array senaryosu: bildirim listesi](img/fe-array.png)

- **Map:** anahtarla hızlı erişim, sık ekleme ve silme. Anahtar her tipte olabilir, `size` hazırdır, ekleme sırası korunur.

![Map senaryosu: id ile kullanıcı cache’i](img/fe-map.png)

- **Set:** tekrarsız değerler ve O(1) üyelik kontrolü.

![Set senaryosu: seçili satırlar](img/fe-set.png)

- **WeakMap:** sahibi olmadığın nesneye bilgi iliştirmek. Anahtarı bellekte tutmaz.

![WeakMap senaryosu: DOM elementine ek veri](img/fe-weakmap.png)

- **Düz nesne:** alanları önceden belli kayıt ve JSON verisi.

==Anahtarlar çalışma anında belli oluyorsa `Map`, kod yazarken belliyse nesne kullan.== Düz nesnede `counts['constructor']` başta bile `undefined` değildir, çünkü prototype’tan gelir. Tam sayıya benzeyen anahtarlar da ekleme sırasını bozar:

```js
Object.keys({ b: 1, 2: 1, 1: 1 }) // ['1', '2', 'b']
;[...new Map([['b', 1], [2, 1], [1, 1]]).keys()] // ['b', 2, 1]
```

### Set işlemleri

ES2025 ile küme işlemleri hazır geldi:

```js
const mine = new Set(['read', 'write'])
const required = new Set(['read', 'admin'])
required.difference(mine) // Set { 'admin' }
required.isSubsetOf(mine) // false
```

## Aklında kalsın

- Dönüş değeri metodu seçer.
- Döngü içinde `includes` görürsen `Set` düşün.
- Dinamik anahtar: `Map`. Sabit alan: nesne.
- State’te `toSorted`, `sort` değil.

## Tuzaklar

- `reduce` içinde her turda `{ ...acc }` yaymak. O(n²) olur.
- `Map`’i `JSON.stringify` ile yazmak. Sonuç `{}` olur, önce `Object.fromEntries` ya da dizi kullan.

## Devamı sorulabilir

- Zincirlenmiş `filter` ve `map` yerine tek döngü ne zaman değer?
- `Map`’te nesne anahtarı neden içerikle eşleşmez?
