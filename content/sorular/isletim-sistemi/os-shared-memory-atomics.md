---
id: os-shared-memory-atomics
baslik: İki worker aynı belleği artırıyor: sayaç neden eksik, Atomics ne yapar?
soru_en: Two Node worker threads each increment a shared counter one million times. Why is the result not two million, and what does Atomics change?
konu: isletim-sistemi
zorluk: zor
onem: ek
tur: cikti
dakika: 7
etiketler: ["sharedarraybuffer","atomics","worker-threads","node","race-condition"]
kaynaklar: ["repo:software-engineering-roadmap/gates/05-os-concurrency.md"]
ilgili: ["os-race-condition-js","be-conc-cas-atomic","os-mutex-semaphore-deadlock"]
sahip: w4
---
## Soru

Ekrana her zaman 2000000 mi yazılır? Nedenini açıkla ve düzelt. Atomik işlem ne zaman yetmez, mutex gerekir?

```js
import { Worker, isMainThread, workerData } from 'node:worker_threads'
import { once } from 'node:events'

if (isMainThread) {
  const shared = new SharedArrayBuffer(4)
  const workers = [1, 2].map(() => new Worker(new URL(import.meta.url), { workerData: shared }))
  await Promise.all(workers.map((w) => once(w, 'exit')))
  console.log(new Int32Array(shared)[0])
} else {
  const counter = new Int32Array(workerData)
  for (let i = 0; i < 1_000_000; i++) counter[0]++
}
```

## İpuçları

1. Worker’lar normalde bellek paylaşmaz. Burada paylaşan ne?
2. `counter[0]++` kaç adım?
3. “Oku, artır, yaz” adımlarını bölünmez yapan bir API var.

## Kısa cevap

Hayır, sonuç çoğu zaman 2.000.000’dan küçüktür ve her çalıştırmada değişir. `counter[0]++` oku, artır, yaz adımlarından oluşur ve iki worker birbirinin yazmasını ezer. ==`Atomics.add` bu üç adımı bölünmez yapar ve sonuç her zaman 2.000.000 olur.==

## Cevap

### Neden eksik?

`SharedArrayBuffer` iki thread’in aynı belleği görmesini sağlar. Buradaki race condition, `await` arasındaki değil, gerçek paralel thread’ler arasındaki türdür:

```text
W1: oku 41          W2: oku 41
W1: yaz 42          W2: yaz 42      bir artış kayboldu
```

### Düzeltme

```js
for (let i = 0; i < 1_000_000; i++) Atomics.add(counter, 0, 1)
```

Sonuç doğru, döngü ise daha yavaştır, çünkü çekirdekler her artışta aynı cache line için yarışır. Paylaşımı azaltmak ikisini birden çözer:

```js
let local = 0
for (let i = 0; i < 1_000_000; i++) local++
Atomics.add(counter, 0, local)     // worker başına tek atomik işlem
```

### Ne zaman mutex gerekir?

==Atomik işlem tek bir değeri korur.== Bakiye ve işlem sayısı birlikte değişecekse aradaki hali başka thread görebilir. O zaman kilit gerekir:

```js
// state: Int32Array, state[0] kilit: 0 boş, 1 dolu
function lock(state) {
  while (Atomics.compareExchange(state, 0, 0, 1) !== 0) {
    Atomics.wait(state, 0, 1)      // değer hâlâ 1 ise uyu
  }
}
function unlock(state) {
  Atomics.store(state, 0, 0)
  Atomics.notify(state, 0, 1)      // bir bekleyeni uyandır
}

lock(state)
try { state[1] -= 100; state[2] += 1 } finally { unlock(state) }
```

`Atomics.wait` thread’i durdurur. Tarayıcının ana thread’inde yasaktır, orada `Atomics.waitAsync` kullanılır.

### Gerçek hayatta

Çoğu uygulama buna ihtiyaç duymaz. Worker’lara işi mesajla ver, sonucu mesajla al:

```js
worker.postMessage(chunk)
worker.on('message', (partial) => { total += partial })   // tek thread’de toplanır
```

Paylaşılan bellek; büyük görüntü, ses ya da sayısal veride, kopyalamanın pahalı olduğu yerde değer. Tarayıcıda `SharedArrayBuffer` için sayfanın cross-origin isolated olması (COOP ve COEP header’ları) gerekir.

## Aklında kalsın

- `x++` paylaşılan bellekte atomik değildir.
- Tek değer: `Atomics`. Birden çok değer: kilit.
- Önce yerelde topla, sonda bir kez yaz.
- Mümkünse belleği değil mesajı paylaş.

## Tuzaklar

- Küçük döngüde doğru çıkınca kodun güvenli olduğunu sanmak. Biri bitmeden diğeri başlamamış olabilir.

## Devamı sorulabilir

- `Atomics.wait` neden `while` içinde?
- Race’i testte daha sık görünür kılmak için ne yaparsın?
