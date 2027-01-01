---
id: be-event-loop-phases
baslik: Bu Node.js kodu ne yazar? Event loop fazlarıyla açıkla
soru_en: What does this Node.js script print, and why? Walk through the event loop phases involved.
konu: backend
zorluk: orta
onem: sart
tur: cikti
dakika: 6
etiketler: ["node","event-loop","libuv","microtask","nexttick"]
kaynaklar: ["ios:be-event-loop-phases","repo:software-engineering-roadmap/gates/02-node-internals.md"]
ilgili: ["be-libuv-threadpool-cpu-bound","be-rt-threadpool-saturation-output"]
sahip: w5
---
## Soru

Aşağıdaki dosya CommonJS olarak çalışıyor. Çıktının sırasını yaz ve her satırın hangi event loop fazında çalıştığını söyle.

```js
const fs = require('node:fs')

fs.readFile(__filename, () => {
  setTimeout(() => console.log('timeout'), 0)
  setImmediate(() => console.log('immediate'))
  process.nextTick(() => console.log('nextTick'))
  Promise.resolve().then(() => console.log('promise'))
})

console.log('sync')
```

## İpuçları

1. `readFile` callback’i dosya okunduktan sonra, I/O olaylarının işlendiği poll fazında çalışır.
2. Node her callback’ten sonra başka bir şeye geçmeden iki küçük kuyruğu boşaltır: `nextTick` ve promise.
3. CommonJS’te `nextTick` kuyruğu promise kuyruğundan önce gelir.
4. Poll fazından hemen sonra check fazı var. `setImmediate` orada çalışır, timer daha sonra gelir.

## Kısa cevap

Sıra `sync`, `nextTick`, `promise`, `immediate`, `timeout` olur. Callback bitince önce `nextTick`, sonra promise kuyruğu boşalır. ==I/O callback’i içinde `setImmediate` her zaman `setTimeout(0)`dan önce çalışır.==

## Cevap

### Adım adım ne oluyor?

```text
ana kod        sync
poll           readFile callback'i çalışır, dört iş planlanır
callback sonu  nextTick kuyruğu, sonra promise kuyruğu
check          immediate
timers         timeout
```

1. `sync` dosyanın ilk, senkron çalışmasında yazılır.
2. Dosya okununca callback poll fazında çalışır ve dört işi planlar. Kendisi hiçbir şey yazmaz.
3. Callback biter bitmez Node `nextTick` kuyruğunu, ardından promise microtask kuyruğunu tamamen boşaltır.
4. Loop check fazına geçer: `immediate`.
5. Timer’lar check’ten sonra işlenir: `timeout`.

### Fazlar

| Faz | Ne çalışır |
|---|---|
| timers | `setTimeout`, `setInterval` |
| pending callbacks | Ertelenmiş bazı sistem callback’leri |
| idle, prepare | Node’un iç işleri |
| poll | Yeni I/O olayları. İş yoksa loop burada bekler |
| check | `setImmediate` |
| close callbacks | `socket.on('close')` gibi olaylar |

`process.nextTick` ve promise’ler bir faz değildir. ==Her callback’ten sonra, loop ilerlemeden önce boşaltılan kuyruklardır.==

Node 20 ile gelen libuv 1.45’ten beri timer’lar her turda poll’dan **sonra** işlenir, loop başlarken de bir kez çalışır. Bu soruda sonuç değişmez, ama eski şemalarda timer’ı turun başında görürsün.

### Ana modülde sıra neden değişebilir?

Aynı `setTimeout(0)` ve `setImmediate` çifti dosyanın en üstünde yazılırsa sıra garanti değildir. `0` değeri 1 ms’ye yuvarlanır. Loop başladığında 1 ms dolmuşsa timeout önce, dolmamışsa immediate önce çalışır.

ES modüllerinde üst seviye kod zaten bir microtask içinde çalışır. Bu yüzden orada promise callback’i `nextTick`’ten önce yazabilir.

### Üretimde neden önemli?

Kendini tekrar tekrar `process.nextTick` ile çağıran kod, loop’un poll fazına ulaşmasını engeller. Dosya ve ağ işleri durur. Uzun işi parçalara böleceksen `setImmediate` kullan.

Loop’un ne kadar geciktiğini hazır araçla ölçebilirsin:

```js
const { monitorEventLoopDelay } = require('node:perf_hooks')
const h = monitorEventLoopDelay({ resolution: 10 })
h.enable()
setInterval(() => {
  console.log('p99 gecikme ms:', h.percentile(99) / 1e6)
  h.reset()
}, 5000).unref()
```

## Aklında kalsın

- Callback biter, `nextTick` boşalır, promise’ler boşalır, loop ilerler.
- I/O callback’i içinde önce immediate, sonra timeout.
- Ana modülde timeout ile immediate sırası belirsizdir.
- Özyinelemeli `nextTick` I/O’yu aç bırakır.

## Tuzaklar

- “`setTimeout(0)` her zaman `setImmediate`’ten önce çalışır” demek.
- `nextTick`’i event loop’un bir fazı saymak.

## Devamı sorulabilir

- Özyinelemeli `process.nextTick` I/O’yu nasıl durdurur?
- Üretimde event loop gecikmesini nasıl fark edersin?
