---
id: js-event-loop-order
baslik: Event loop bu sekiz log’u hangi sırayla yazar?
soru_en: What is the exact output order? Explain the call stack, the microtask queue and the task queue.
konu: javascript
zorluk: orta
onem: sart
tur: cikti
dakika: 6
etiketler: ["event-loop","microtask","promise","nodejs"]
kaynaklar: ["ios:js-event-loop-order","sbe:fe-js-event-loop"]
ilgili: ["js-promise-executor-output","js-promise-combinators","fe-js-runtime"]
sahip: w2
---
## Soru

Çıktının tam sırasını yaz. Sonra call stack, microtask ve macrotask kavramlarını bu örnek üzerinden anlat.

```js
console.log('1')
setTimeout(() => console.log('2'), 0)
Promise.resolve()
  .then(() => console.log('3'))
  .then(() => console.log('4'))
queueMicrotask(() => console.log('5'))
;(async () => {
  console.log('6')
  await null
  console.log('7')
})()
console.log('8')
```

## İpuçları

1. Önce yalnızca senkron log’ları yaz. `async` fonksiyon ilk `await` satırına kadar senkron çalışır.
2. Senkron kod sırasında microtask kuyruğuna hangi callback’ler, hangi sırayla girdi?
3. Zincirdeki ikinci `.then` baştan kuyruğa girmez. Birincisi bitince sona eklenir.
4. Senkron kısım `1 6 8`. Kuyruk `[3, 5, 7]`. 3 çalışınca sona ne eklenir, `2` ne zaman yazılır?

## Kısa cevap

Sıra `1 6 8 3 5 7 4 2`. Önce senkron kod, sonra bütün microtask’lar, en son zamanlayıcı çalışır. ==Event loop, microtask kuyruğunu tamamen boşaltmadan sıradaki macrotask’a geçmez.==

## Cevap

### Adım adım

1. **Senkron kod:** `1` yazılır. Zamanlayıcı kaydedilir. `3` ve `5` microtask kuyruğuna girer. Async fonksiyon `6` yazar, `await` kalan kısmı kuyruğa koyar. `8` yazılır.
2. **Microtask’lar:** kuyruk `[3, 5, 7]`. 3 çalışınca zincirdeki 4 kuyruğun sonuna eklenir. Sıra `3 5 7 4` olur.
3. **Macrotask:** kuyruk boşaldı, zamanlayıcı çalışır ve `2` yazar.

### Model

| Kavram | Ne girer? | Ne zaman çalışır? |
| --- | --- | --- |
| Call stack | senkron kod | hemen |
| Microtask | `then`, `catch`, `finally`, `await` devamı, `queueMicrotask`, `MutationObserver` | stack boşalınca, **hepsi** |
| Macrotask (task) | `setTimeout`, I/O, kullanıcı olayları, `MessageChannel` | döngü başına **bir** tane |

![Event loop sırası: senkron kod, microtask’lar, sonra macrotask](img/fe-event-loop.png)

### Ekran neden donar?

Tarayıcı ekranı task’lar arasında çizer. Microtask kuyruğu boşalırken araya giremez. İki durumda sayfa takılır:

- Uzun senkron iş, örneğin büyük bir `JSON.parse` ya da ağır bir döngü.
- Sürekli yeni microtask üreten bir zincir.

Çözüm, işi parçalara bölüp arada tarayıcıya sıra vermek ya da Web Worker kullanmaktır:

```js
const yieldToMain = () =>
  globalThis.scheduler?.yield ? scheduler.yield() : new Promise((r) => setTimeout(r))

async function processAll(items, handle) {
  let lastYield = performance.now()
  for (const item of items) {
    handle(item)
    if (performance.now() - lastYield > 16) {
      await yieldToMain()
      lastYield = performance.now()
    }
  }
}
```

`await null` bu işe yaramaz, çünkü devamı yine microtask’tır.

### Node.js farkı

Node’da döngüyü libuv fazlar hâlinde yürütür: timers, poll, check ve diğerleri. `setImmediate` check fazında çalışır. CommonJS’te `process.nextTick` callback’leri promise microtask’larından önce gelir.

## Aklında kalsın

- Sıra: senkron, bütün microtask’lar, tek macrotask.
- `async` fonksiyon ilk `await` satırına kadar senkrondur.
- Zincirdeki `.then`, önceki bitince kuyruğa girer.
- Microtask zinciri de ekranı dondurabilir.

## Tuzaklar

- `setTimeout(fn, 0)` hemen çalışır sanmak. Verdiğin süre en az bekleme süresidir.
- `4` log’unu `3`’ün hemen arkasına yazmak.

## Devamı sorulabilir

- `await` yerine `return` kullansan sıra değişir miydi?
- `requestAnimationFrame` bu resmin neresinde?
