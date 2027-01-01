---
id: js-this-binding
baslik: Aynı fonksiyon farklı çağrılınca this neden değişir?
soru_en: This runs as an ES module. What does each line log, and how is this determined?
konu: javascript
zorluk: orta
onem: sart
tur: cikti
dakika: 5
etiketler: ["this","bind","arrow-function"]
kaynaklar: ["ios:js-this-binding","sbe:fe-js-this"]
ilgili: ["js-prototype-chain","fe-js-closure"]
sahip: w2
---
## Soru

Kod bir ES module içinde, yani strict mode’da çalışıyor. Her satır ne yazar? Kuralını söyle. Sonra `call`, `apply` ve `bind` farkını anlat.

```js
const obj = {
  name: 'obj',
  regular() { return this?.name },
  arrow: () => this?.name,
  nested() { return [1].map(function () { return this?.name })[0] },
  nestedArrow() { return [1].map(() => this.name)[0] },
}
const { regular } = obj

console.log(obj.regular())
console.log(regular())
console.log(obj.arrow())
console.log(obj.nested())
console.log(obj.nestedArrow())
console.log(obj.regular.call({ name: 'other' }))
```

## İpuçları

1. Normal fonksiyonda tanıma değil çağrıya bak. Noktanın solunda ne var?
2. `regular()` çağrısında noktanın solu boş. Strict mode’da varsayılan `this` nedir?
3. Arrow function’ın kendi `this` değeri yok. ES module’ün en üst seviyesinde `this` nedir?
4. `map`, callback’ini `this` vermeden çağırır. Normal fonksiyon `undefined` görür, arrow ise `nestedArrow` çağrısının `this` değerini kullanır.

## Kısa cevap

Sırayla `obj`, `undefined`, `undefined`, `undefined`, `obj`, `other` yazılır. ==Normal fonksiyonda `this` çağrı anında belirlenir.== Arrow function ise tanımlandığı yerin `this` değerini kullanır.

## Cevap

### Dört kural, öncelik sırasıyla

1. **`new`:** `this` yeni oluşturulan nesnedir.
2. **Açık bağlama:** `call`, `apply` ve `bind` ile sen verirsin.
3. **Örtük bağlama:** `obj.method()` çağrısında `this`, noktanın solundaki nesnedir.
4. **Varsayılan:** düz `fn()` çağrısında strict mode’da `undefined`, sloppy mode’da global nesnedir.

==Arrow function bu kuralların hiçbirine uymaz.== `this` değerini dış kapsamdan alır ve sonradan değiştirilemez.

### Satır satır

| Çağrı | Kural | Sonuç |
| --- | --- | --- |
| `obj.regular()` | örtük | `obj` |
| `regular()` | varsayılan, nesne kayboldu | `undefined` |
| `obj.arrow()` | module seviyesindeki `this` | `undefined` |
| `obj.nested()` | `map` callback’i düz çağırır | `undefined` |
| `obj.nestedArrow()` | `nestedArrow` çağrısından miras | `obj` |
| `.call({ name: 'other' })` | açık | `other` |

Nesne literal’i bir kapsam oluşturmaz. Bu yüzden `arrow` nesnenin içinde yazılsa da `this` dışarıdan gelir.

### call, apply, bind

```js
function greet(greeting, mark) { return `${greeting} ${this.name}${mark}` }
const user = { name: 'Ali' }

greet.call(user, 'Merhaba', '!') // argümanlar tek tek, hemen çağırır
greet.apply(user, ['Merhaba', '!']) // argümanlar dizi, hemen çağırır
const bound = greet.bind(user, 'Merhaba') // çağırmaz, yeni fonksiyon döner
bound('!') // 'Merhaba Ali!'
```

### Gerçek kodda nerede başına gelir?

Metodu callback olarak verdiğinde nesne kaybolur:

```js
button.addEventListener('click', cart.checkout) // this artık button
button.addEventListener('click', () => cart.checkout()) // doğru
button.addEventListener('click', cart.checkout.bind(cart)) // doğru
```

- `function` ile yazılmış DOM listener’da `this`, `event.currentTarget` olur.
- Class içinde `handle = () => {}` yazarsan `this` instance’a bağlanır. Bedeli, her instance için ayrı bir fonksiyondur.
- React class component’lerinde constructor içinde `bind` yapılmasının sebebi buydu. Function component’te `this` kullanılmaz.

## Aklında kalsın

- Normal fonksiyonda çağrı yerine bak, arrow’da tanım yerine.
- Öncelik: `new`, açık, örtük, varsayılan.
- Metodu değişkene alırsan nesnesini kaybeder.
- `call` tek tek, `apply` dizi, `bind` yeni fonksiyon.

## Tuzaklar

- Nesne metodunu arrow yazıp `this.name` beklemek.
- Arrow function’a `bind` yapmak. Hata vermez, `this` de değişmez.
- İki kez `bind` yapınca ikincinin geçerli olacağını sanmak. İlk bağlama kalır.

## Devamı sorulabilir

- `new` ile çağrılan bağlı bir fonksiyonda `this` ne olur?
- Class’taki arrow alan ile prototype metodu arasında nasıl seçersin?
