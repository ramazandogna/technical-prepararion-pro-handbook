---
id: js-promise-executor-output
baslik: new Promise içine yazılan kod ne zaman çalışır?
soru_en: When does the function passed to new Promise run? Predict the output.
konu: javascript
zorluk: kolay
onem: iyi
tur: cikti
dakika: 4
etiketler: ["promise","event-loop","settimeout"]
kaynaklar: ["repo:hands-on-build-drills/1-write-debounce-and-throttle/src/pages/PredictEventLoop.tsx"]
ilgili: ["js-event-loop-order","js-promise-combinators"]
sahip: w2
---
## Soru

Çıktının sırasını yaz. `new Promise(...)` içindeki fonksiyon senkron mu, asenkron mu çalışır?

```js
console.log('first')
setTimeout(() => console.log('timeout 10'), 10)
setTimeout(() => console.log('timeout 0'), 0)

const p = new Promise((resolve) => {
  console.log('executor')
  resolve('done')
  console.log('after resolve')
})
p.then((v) => console.log('then', v))
Promise.resolve().then(() => console.log('then 2'))

console.log('second')
```

## İpuçları

1. `new Promise(fn)` çağrısında `fn` hemen mi çağrılır?
2. `resolve()` fonksiyondan çıkarır mı? Sonraki satır çalışır mı?
3. `then` callback’leri microtask’tır ve kayıt sırasıyla çalışır.
4. Zamanlayıcıların sırası yazıldıkları sırayla değil, süreleriyle belirlenir.

## Kısa cevap

Sıra: `first`, `executor`, `after resolve`, `second`, `then done`, `then 2`, `timeout 0`, `timeout 10`. ==`new Promise` içine verilen fonksiyon hemen, senkron çalışır.== Asenkron olan yalnızca `then` callback’leridir.

## Cevap

### Adım adım

1. **Senkron:** `first` yazılır, iki zamanlayıcı kaydedilir. Executor hemen çalışır ve `executor`, `after resolve` yazar. Sonra `second`.
2. **Microtask:** `then done`, ardından `then 2`. Kuyruğa girdikleri sırayla.
3. **Macrotask:** önce süresi dolan `timeout 0`, sonra `timeout 10`.

### resolve bir return değildir

`resolve` promise’in sonucunu belirler, fonksiyonu bitirmez. Altındaki kod çalışmaya devam eder. Bu yüzden hata dallarında `return reject(err)` yazmak iyi alışkanlıktır:

```js
function load(id) {
  return new Promise((resolve, reject) => {
    if (!id) return reject(new Error('id gerekli'))
    resolve({ id }) // return olmasaydı geçersiz id'de bu satır da çalışırdı
  })
}
```

İkinci çağrı promise’i değiştirmez ama arada pahalı bir iş varsa boşuna yapılır.

### Promise yaratmak işi başlatır

==Promise tembel değildir.== `const p = fetch(url)` yazdığın an istek gider, `await p` yalnızca sonucu bekler. Bağımsız işleri paralel yapmanın yolu da budur: önce hepsini başlat, sonra bekle. Başlatmayı ertelemek istiyorsan promise değil, promise döndüren fonksiyon sakla: `const job = () => fetch(url)`.

Executor içinde fırlatılan hata otomatik olarak reject’e çevrilir. Executor’ın başlattığı bir `setTimeout` içindeki hata ise çevrilmez.

## Aklında kalsın

- Executor senkron çalışır.
- `resolve` fonksiyondan çıkarmaz.
- `then` her zaman microtask’tır, promise hazır olsa bile.
- Promise oluşturmak işi başlatır.

## Tuzaklar

- Ağır hesabı `new Promise` içine koyup ekranın donmayacağını sanmak.
- Zaten promise döndüren bir fonksiyonu yeniden `new Promise` ile sarmak.

## Devamı sorulabilir

- Executor `async` olursa fırlattığı hataya ne olur?
- `Promise.withResolvers()` hangi durumda işe yarar?
