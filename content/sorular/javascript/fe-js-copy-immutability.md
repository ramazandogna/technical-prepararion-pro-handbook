---
id: fe-js-copy-immutability
baslik: Spread operatörü neyi kopyalar ve React’te neden immutable güncellersin?
soru_en: What is the difference between a shallow and a deep copy? What does spread copy, and why does immutability matter in React?
konu: javascript
zorluk: kolay
onem: sart
tur: kavram
dakika: 6
etiketler: ["immutability","spread","structuredclone","react"]
kaynaklar: ["sbe:fe-js-copy-immutability"]
ilgili: ["js-mc-deep-clone","js-coercion-equality-references","react-state-snapshot-batching"]
sahip: w2
---
## Soru

Bu kodda `prev.address.city` ne olur? Sonra shallow copy, deep copy ve React’te immutability nedenini anlat.

```js
const prev = { email: 'a@b.com', address: { city: 'Tokyo' } }
const next = { ...prev }
next.email = 'x@y.com'
next.address.city = 'Osaka'
```

## İpuçları

1. `next` ile `prev` aynı nesne mi? Peki `next.address` ile `prev.address`?
2. Spread yalnızca en üst seviyedeki alanları kopyalar. `address` alanının değeri nedir: nesne mi, referans mı?
3. React yeni state ile eskisini `Object.is` ile karşılaştırır. Aynı nesneyi değiştirip geri verirsen ne görür?
4. İç içe alanı güncellerken değişen yoldaki her seviyeyi ayrıca kopyala.

## Kısa cevap

`prev.address.city` de `Osaka` olur. ==Spread yalnızca üst seviyeyi kopyalar, iç nesneler paylaşılır.== React değişikliği referansa bakarak anladığı için state’i yerinde değiştirmek yerine yeni nesne üretirsin.

## Cevap

### Shallow copy

`{ ...obj }`, `[...arr]`, `Object.assign({}, obj)` ve `arr.slice()` tek seviye kopyalar. `email` bir string olduğu için ayrılır. `address` bir nesne olduğu için referansı kopyalanır ve iki nesne aynı adresi gösterir.

JavaScript fonksiyona argümanı hep değerle geçirir. Nesnede bu değer, referansın kopyasıdır:

![Primitive ve nesne fonksiyona geçirilince ne olur](img/fe-pass-by-value.png)

### Deep copy

| Yöntem | Neyi bozar? |
| --- | --- |
| `structuredClone(x)` | fonksiyon ve DOM node’da hata verir, class prototipini düşürür |
| `JSON.parse(JSON.stringify(x))` | `undefined` ve fonksiyon düşer, `Date` string olur, `Map` boş nesne olur, döngüde hata verir |

### İç içe alanı immutable güncelle

Değişen yoldaki her seviyeyi kopyala, gerisini paylaş:

```js
const fixed = { ...prev, address: { ...prev.address, city: 'Osaka' } }
```

Bu yöntem deep copy’den ucuzdur. Değişmeyen dallar aynı referansta kalır, böylece `memo` ile sarılmış bileşenler gereksiz yere render olmaz.

### React neden önemser?

```jsx
// Yanlış: aynı dizi, React değişikliği görmez
items.push(item)
setItems(items)

// Doğru: yeni dizi
setItems((items) => [...items, item])
```

==Referans aynıysa React render’ı atlayabilir.== Yerinde değişiklik ayrıca eski state’i de bozar. Geri alma ve önceki değerle karşılaştırma çalışmaz.

Derin güncellemelerde spread zinciri okunmaz hâle gelir. Immer bu iş için kullanılır, Redux Toolkit içinde de vardır. Dizilerde ES2023 metotları kısa yoldur: `toSorted`, `toReversed`, `toSpliced`, `with`.

## Aklında kalsın

- Spread tek seviye kopyalar.
- İç alan değişecekse o seviyeyi de spread’le.
- React referansa bakar, içeriğe değil.
- State’te deep clone yerine yapısal paylaşım yeterlidir.

## Tuzaklar

- “Spread nesnenin tamamını kopyalar” demek.
- `arr.sort()` çağrısını state üstünde yapmak. `sort` ve `reverse` diziyi yerinde değiştirir.

## Devamı sorulabilir

- Vue aynı güncellemeyi neden yerinde değişiklikle yapabiliyor?
- `Object.freeze` derin çalışır mı?
