---
id: js-closures-scope-hoisting
baslik: var ve let döngülerindeki zamanlayıcılar hangi sırayla ne yazar?
soru_en: What does this print, and in what order? Explain it using scope, closures and hoisting.
konu: javascript
zorluk: kolay
onem: sart
tur: cikti
dakika: 5
etiketler: ["closure","scope","hoisting","var","let"]
kaynaklar: ["ios:js-closures-scope-hoisting","sbe:fe-js-scope-hoisting"]
ilgili: ["fe-js-closure","js-event-loop-order","fe-js-runtime"]
sahip: w2
---
## Soru

Çıktıyı sırasıyla yaz. Sonra `var`, `let` ve `const` farkını bu örnek üzerinden anlat.

```js
for (var i = 0; i < 3; i++) setTimeout(() => console.log('var', i))
for (let j = 0; j < 3; j++) setTimeout(() => console.log('let', j))

console.log(typeof hoisted, typeof notYet)

function hoisted() {}
var notYet = () => {}
```

## İpuçları

1. Önce hangisi çalışır: düz `console.log` mu, zamanlayıcı callback’leri mi?
2. Bütün döngü boyunca kaç tane `i`, kaç tane `j` değişkeni var?
3. Function declaration gövdesiyle birlikte yukarı taşınır. `var` ise atama satırına kadar `undefined` kalır.
4. İlk satır `function undefined`. Callback’ler çalıştığında `i` döngüyü bitirmiş durumda. Değeri kaç?

## Kısa cevap

Önce `function undefined`, sonra üç kez `var 3`, sonra `let 0`, `let 1`, `let 2` yazılır. `var` döngüde tek değişken üretir, `let` her turda yenisini üretir. ==Closure değeri değil, değişkenin kendisini tutar.==

## Cevap

### Çıktı

```text
function undefined
var 3
var 3
var 3
let 0
let 1
let 2
```

### 1. Sıra: önce senkron kod

İki döngü de yalnızca zamanlayıcı kaydeder. `console.log(typeof ...)` senkron olduğu için ilk o yazar. Callback’ler call stack boşalınca, kayıt sırasıyla çalışır.

### 2. Hoisting: bildirimler önceden işlenir

Kod çalışmadan önce engine bildirimleri kaydeder:

- `function hoisted() {}` gövdesiyle hazırdır, `typeof` sonucu `function` olur.
- `var notYet` kaydedilir ama değeri `undefined` olur. Arrow function daha sonra, kendi satırında atanır.

### 3. Kaç değişken var?

`var` fonksiyon kapsamlıdır. Üç callback aynı `i` değişkenine bakar ve çalıştıklarında `i` artık 3’tür. ==`for` başlığındaki `let` her turda yeni bir değişken oluşturur.== Her callback kendi `j` değişkenini tutar.

### var, let ve const

| | `var` | `let` | `const` |
| --- | --- | --- | --- |
| Kapsam | fonksiyon | blok | blok |
| Tanımdan önce okuma | `undefined` | `ReferenceError` | `ReferenceError` |
| Aynı isimle yeniden tanım | olur | olmaz | olmaz |
| Yeniden atama | olur | olur | olmaz |

`let`, `const` ve `class` da hoist edilir ama tanım satırına kadar okunamaz. Bu aralığa temporal dead zone (TDZ) denir:

```js
console.log(a) // undefined
var a = 1
console.log(b) // ReferenceError: Cannot access 'b' before initialization
let b = 2
```

`const` yalnızca yeniden atamayı engeller. Nesnenin içi değişebilir: `const user = {}; user.name = 'Ada'` çalışır.

### var döngüsünü let kullanmadan düzeltmek

O anki değeri fonksiyona argüman olarak geçir:

```js
for (var i = 0; i < 3; i++) setTimeout((n) => console.log(n), 0, i) // 0 1 2

for (var k = 0; k < 3; k++) {
  ;(function (n) { setTimeout(() => console.log(n)) })(k) // 0 1 2
}
```

## Aklında kalsın

- `var` tek değişken, `let` tur başına yeni değişken.
- Closure değişkeni tutar, o anki değerin kopyasını değil.
- Function declaration gövdesiyle, `var` ise `undefined` olarak hoist edilir.
- `let` ve `const` tanım satırından önce okunursa `ReferenceError` verir.

## Tuzaklar

- "`let` hoist edilmez" demek. Edilir, ama TDZ içinde okunamaz.
- "`const` nesneyi dondurur" demek. Dondurmak için `Object.freeze` gerekir, o da yalnızca üst seviyeyi dondurur.

## Devamı sorulabilir

- `const fns = []` içine `var` döngüsüyle `() => i` eklersen `fns.map((f) => f())` ne döner?
- React’te stale closure nedir?
