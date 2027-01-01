# Kapı 02 — Node.js internals

> Durum: ☐ açık · Kanıt: [`evidence/NODE_RUNTIME.md`](../evidence/NODE_RUNTIME.md) · Faz: Bildiklerinin içini aç

## Amaç

Node kullanmak değil, tek thread'in binlerce isteği nasıl taşıdığını ve nerede
tıkandığını **ölçebilmek**.

## Neden bu kapı

"Node non-blocking'dir" cümlesini herkes söyler. Ama üretimde p99 latency
patladığında cevabı olan kişi, event loop'un fazlarını ve bir isteğin hangi
fazda beklediğini bilen kişidir.

Bu kapı aynı zamanda bir eşik: buradan sonra "kütüphane kullanan geliştirici"
ile "runtime'ın davranışını öngören mühendis" ayrışır. Mülakatta en sık sorulan
derinlik sorusu da burada — ve ezber cevap ile ölçmüş cevap arasındaki fark
bir cümlede anlaşılır.

## Konu anlatımı

### Katmanlar: V8, libuv, Node

```
     senin JS kodun
          ↓
      ┌───────┐        JS'i derler ve çalıştırır.
      │  V8   │        Call stack, heap, GC burada.
      └───────┘        Tek thread. Senkron.
          ↓  (Node API çağrısı: fs.readFile, net, crypto...)
      ┌───────┐        Event loop, thread pool, async I/O.
      │ libuv │        İşletim sistemine iş verir, bitince callback kuyruğa girer.
      └───────┘
          ↓
   epoll / kqueue / IOCP   (işletim sisteminin I/O bildirim mekanizması)
```

Kritik ayrım: **JS tek thread'te çalışır, ama Node tek thread'li bir program değildir.**
libuv'un arkasında bir **thread pool** vardır (varsayılan 4 thread, `UV_THREADPOOL_SIZE`).

Bu pool'u kim kullanır?
- **Kullanır:** dosya sistemi (`fs`), DNS (`dns.lookup`), `crypto.pbkdf2`/`scrypt`, `zlib`.
- **Kullanmaz:** ağ I/O'su (TCP, HTTP). Ağ işleri doğrudan çekirdeğin epoll'üne gider,
  thread harcamaz. Node'un binlerce bağlantıyı taşıyabilmesinin sebebi budur.

Bu yüzden "Node tek thread ise nasıl 10.000 bağlantı taşıyor?" sorusunun cevabı
thread değil: **çekirdek, hangi soketin hazır olduğunu tek bir sistem çağrısıyla
söyleyebiliyor** (epoll). Node de tek thread'te sırayla hazır olanları işliyor.
Her bağlantı için bir thread ayıran modelde 10.000 bağlantı 10.000 thread ve
devasa context switch maliyeti demektir.

### Event loop fazları

libuv her turda şu fazlardan sırayla geçer:

```
   ┌─────────────┐
┌─>│   timers    │  setTimeout / setInterval callback'leri
│  ├─────────────┤
│  │ pending cbs │  ertelenmiş sistem callback'leri (bazı TCP hataları)
│  ├─────────────┤
│  │ idle,prepare│  dahili
│  ├─────────────┤      ┌───────────────┐
│  │    poll     │<─────│  gelen I/O    │  ← burada BEKLER
│  ├─────────────┤      └───────────────┘
│  │    check    │  setImmediate callback'leri
│  ├─────────────┤
│  │ close cbs   │  socket.on('close') ...
└──┴─────────────┘
```

**poll** fazı loop'un kalbidir: yapacak iş yoksa burada bloke olup I/O bekler.
Yani "boşta duran" bir Node süreci aslında `epoll_wait` içinde uyuyordur.

### Microtask vs macrotask

Her **fazın her callback'inden sonra** microtask kuyruğu tamamen boşaltılır.
Microtask'lar faz sırasını beklemez.

Sıra:
1. `process.nextTick` kuyruğu (Node'a özel, en öncelikli)
2. Promise microtask kuyruğu (`.then`, `await` sonrası)
3. Sonra bir sonraki callback / faz

```js
console.log('1 senkron');

setTimeout(() => console.log('5 timer'), 0);
setImmediate(() => console.log('6 immediate'));

Promise.resolve().then(() => console.log('4 promise'));
process.nextTick(() => console.log('3 nextTick'));

console.log('2 senkron');
```

Çıktıyı **tahmin et, sonra çalıştır**. Tahminin tutmuyorsa asıl öğrenme orada.

Tehlike: `process.nextTick` recursive çağrılırsa event loop bir sonraki faza
**hiç geçemez** — I/O tamamen durur. Microtask kuyruğu boşalmadan loop ilerlemez.

### Bloke etmek ne demek

```js
app.get('/hash', (req, res) => {
  let h = 0;
  for (let i = 0; i < 5e8; i++) h = (h + i) % 1e9;  // ~1 saniye CPU
  res.json({ h });
});
```

Bu handler çalışırken event loop **hiçbir şey yapamaz**. O anda bekleyen 200
istek varsa hepsi sıraya girer. 200. istek 200 saniye bekler.

Kritik nokta: sorun isteğin yavaş olması değil, **diğer herkesin** yavaşlaması.
Throughput 1 RPS'e düşer ama CPU %100 görünür — sistem "çalışıyor" gibidir.

Ölçme yöntemi — event loop lag:

```js
let last = process.hrtime.bigint();
setInterval(() => {
  const now = process.hrtime.bigint();
  const lagMs = Number(now - last) / 1e6 - 100;  // 100ms bekledik, fazlası lag
  last = now;
  if (lagMs > 50) console.warn('event loop lag:', lagMs.toFixed(1), 'ms');
}, 100).unref();
```

Üretimde izlemen gereken tek sayı buysa, budur. Lag yükseliyorsa birisi loop'u
tutuyor demektir.

Node 20+ ile hazır metrik:

```js
const { monitorEventLoopDelay } = require('node:perf_hooks');
const h = monitorEventLoopDelay({ resolution: 10 });
h.enable();
setInterval(() => console.log('p99 lag:', h.percentile(99) / 1e6, 'ms'), 1000).unref();
```

### Çözüm seçenekleri: worker thread mi, child process mi, kuyruk mu

| | Worker Thread | Child Process | Kuyruk + ayrı worker servisi |
| --- | --- | --- | --- |
| Başlatma maliyeti | ~1-5 ms | ~30-50 ms | yok (zaten ayakta) |
| Bellek | paylaşılan heap yok ama süreç ortak | tam ayrı süreç | tam ayrı makine olabilir |
| Veri aktarımı | structured clone / `SharedArrayBuffer` (sıfır kopya) | serialize (IPC) | serialize (Redis/Kafka) |
| Çökerse | süreci genelde etkilemez | etkilemez | etkilemez |
| Ölçeklenme | makine çekirdeği kadar | makine çekirdeği kadar | yatay, sınırsız |
| Ne zaman | kısa-orta CPU işi, aynı süreçte | farklı runtime/dil, izolasyon | uzun iş, retry, dayanıklılık |

Basit kural:
- İş **milisaniyeler** sürüyorsa → olduğu gibi bırak.
- İş **yüz ms–birkaç saniye** ve istek yanıtı bunu bekliyorsa → worker thread.
- İş **saniyeler–dakikalar** veya başarısız olup tekrar denenmeli → kuyruk.
  (Bu, Kapı 07 ve Kapı 10'un konusu.)

Worker thread iskeleti:

```js
// worker.js
const { parentPort, workerData } = require('node:worker_threads');
parentPort.postMessage(heavyWork(workerData));

// main.js — havuz kullan, her istekte yeni worker açma
const { Worker } = require('node:worker_threads');
function run(data) {
  return new Promise((resolve, reject) => {
    const w = new Worker('./worker.js', { workerData: data });
    w.on('message', resolve);
    w.on('error', reject);
    w.on('exit', (c) => c !== 0 && reject(new Error(`exit ${c}`)));
  });
}
```

Üretimde `piscina` gibi bir havuz kullan — her istekte `new Worker` açmak
başlatma maliyetini geri getirir.

### Streams ve backpressure

Bir dosyayı belleğe almak ile stream'lemek arasındaki fark, 1 GB dosyada
1 GB RSS ile 64 KB RSS farkıdır.

```js
// ❌ dosya kadar bellek
const data = await fs.promises.readFile('big.csv');

// ✅ sabit bellek
await pipeline(
  fs.createReadStream('big.csv'),
  transformLines,
  fs.createWriteStream('out.csv')
);
```

**Backpressure**, üretenin tüketenden hızlı olduğunda devreye giren fren
mekanizmasıdır. `write()` `false` döndürdüğünde "tamponum doldu, `drain`
olayını bekle" demektir. `pipeline()` bunu senin için yönetir; elle
`readable.on('data', d => writable.write(d))` yazarsan **yönetmez** —
bellek şişer. Bu yüzden her zaman `pipeline` kullan.

Backpressure yalnızca stream konusu değil: kuyruk derinliği, TCP pencere
boyutu, connection pool kuyruğu — hepsi aynı fikrin farklı katmanlardaki hâli.
Kapı 05 ve 07'de tekrar karşına çıkacak.

### Bellek ve garbage collection

V8 heap'i nesil tabanlıdır:
- **New space (scavenge)** — yeni nesneler. Çoğu hemen ölür, toplaması ucuz ve sık.
- **Old space (mark-sweep-compact)** — hayatta kalanlar buraya terfi eder.
  Toplaması pahalı; büyük bir major GC event loop'u on-yüz ms durdurabilir.

Bu yüzden latency p99'undaki periyodik sıçramaların sebebi çoğu zaman GC'dir.

İzleme:

```js
console.log(process.memoryUsage());
// rss: süreç toplam, heapTotal/heapUsed: V8 heap, external: C++ nesneleri, arrayBuffers
```

**Leak'in tanımı**: erişilebilir kalmaya devam eden ama bir daha kullanılmayacak
nesne. Node'da en yaygın üç kaynağı:
1. Modül seviyesinde sürekli büyüyen `Map`/dizi (sınırsız cache).
2. Kaldırılmayan event listener (`emitter.on` var, `off` yok).
3. Kapanmayan timer / handle (`setInterval` temizlenmiyor).

Bulma yöntemi — heap snapshot karşılaştırması:

```js
// leak şüphesi olan endpoint'e N istek at, sonra:
require('node:v8').writeHeapSnapshot('./snap-1.heapsnapshot');
// N istek daha at, sonra:
require('node:v8').writeHeapSnapshot('./snap-2.heapsnapshot');
```

İki snapshot'ı Chrome DevTools → Memory → Load ile aç, **Comparison** görünümüne
geç. Delta'sı sürekli büyüyen constructor leak'in yeridir. Retainer ağacına
bakınca nesneyi kimin tuttuğunu görürsün.

### CPU-bound mu I/O-bound mu — teşhis

Basit ayrım: yük altında **CPU %100'e yaklaşıyorsa** CPU-bound, CPU düşük ama
latency yüksekse I/O-bound (veya event loop birisi tarafından tutuluyor).

CPU profil almak:

```bash
node --cpu-prof --cpu-prof-dir=./prof server.js
# yükü uygula, süreci kapat, .cpuprofile dosyasını DevTools'ta aç
```

Alev grafiğinde geniş taban = zamanın çoğunu orada geçiriyorsun. Bu, tahmini
ölçümle değiştiren en hızlı araçtır.

## Görevler

- [ ] V8, call stack, event loop fazları, microtask/macrotask sırasını çıkar; sonucu tahmin ettiğin 5 satırlık bir sıralama testi yaz ve doğrula.
- [ ] Event loop'u bloke eden CPU-heavy bir endpoint yaz. 1000 eşzamanlı istek at, p50/p95/p99 latency'i ölç.
- [ ] Aynı işi worker thread'e taşı, aynı testi tekrarla, iki ölçümü yan yana koy.
- [ ] Child process ile karşılaştır: hangi durumda hangisi? Farkı kendi cümlelerinle yaz.
- [ ] 1 GB'lık dosyayı önce belleğe alarak, sonra stream ile işle; memory kullanımını ölç.
- [ ] Backpressure'ı bilerek oluştur ve stream'de nasıl yönetildiğini gözlemle.
- [ ] Bir memory leak üret ve heap snapshot ile bul.

## Deneyler

### Deney 1 — Sıralama tahmini

Yukarıdaki 5 satırlık örneği yaz. **Çalıştırmadan önce** çıktı sırasını kağıda yaz.
Sonra çalıştır. Tutmayan her satır için sebebini araştır ve kanıt dosyasına yaz.

Zorlaştır: aynı testi bir `fs.readFile` callback'inin içine koy. `setTimeout` ve
`setImmediate` sırası değişti mi? Neden? (İpucu: poll fazının neresindesin.)

### Deney 2 — Blocking endpoint ölçümü

1. Yukarıdaki `/hash` endpoint'ini yaz.
2. Yanına bir de `/health` koy (anında dönen, tek satır).
3. `autocannon -c 100 -d 30 http://localhost:3000/hash` çalıştır.
4. **Aynı anda** başka terminalden: `autocannon -c 1 -d 30 http://localhost:3000/health`

Asıl ölçüm ikincisidir: hiçbir iş yapmayan `/health` endpoint'i, `/hash` yükü
altında kaç ms'de dönüyor? Bu sayı, bloke etmenin gerçek bedelidir.

Event loop lag monitörünü de aç ve aynı anda logla.

### Deney 3 — Worker thread ile aynı ölçüm

1. `/hash` işini worker thread'e taşı (havuz kullan, `piscina` ya da elle).
2. Deney 2'yi birebir tekrarla.
3. Tabloyu doldur:

| Senaryo | /hash RPS | /hash p99 | /health p99 (yük altında) | CPU | event loop lag p99 |
| --- | --- | --- | --- | --- | --- |
| Blocking |  |  |  |  |  |
| Worker thread |  |  |  |  |  |
| Child process |  |  |  |  |  |

Beklenen bulgu: worker thread `/hash` latency'sini dramatik düşürmez
(iş hâlâ o kadar CPU harcıyor) ama `/health` latency'sini kurtarır.
**Worker thread işi hızlandırmaz, event loop'u serbest bırakır.** Bu ayrımı yaz.

### Deney 4 — Child process karşılaştırması

Aynı işi `child_process.fork` ile yap. Ölç:
- Başlatma süresi farkı (worker vs child).
- Aynı veriyi göndermenin maliyeti (IPC serialize vs structured clone).
- Worker'ı bilerek çökert (`process.exit(1)` / sonsuz döngü + kill): ana süreç ne oluyor?

### Deney 5 — 1 GB dosya: bellek vs stream

```bash
# test dosyası üret
node -e "const fs=require('fs');const s=fs.createWriteStream('big.csv');for(let i=0;i<20e6;i++)s.write(\`\${i},value-\${i}\n\`);s.end()"
ls -lh big.csv
```

1. `readFile` ile oku, satır say, `process.memoryUsage().rss` bas.
2. `pipeline` + `readline` ile aynısını yap, RSS bas.
3. İkisini `/usr/bin/time -v node script.js` ile çalıştır, `Maximum resident set size` karşılaştır.

Bonus: `--max-old-space-size=256` ile ikisini de çalıştır. Hangisi çöküyor?

### Deney 6 — Backpressure'ı gör

Yavaş bir yazma hedefi kur (her chunk'ta 50 ms bekleyen `Writable`).
Hızlı bir okuyucudan besle.

1. Önce elle: `readable.on('data', d => writable.write(d))` — `write()`'ın dönüş
   değerini yoksay. RSS'i izle. Şişiyor mu?
2. Sonra `pipeline` ile. RSS sabit mi kaldı?

İkisinin bellek grafiğini yan yana koy. Bu, backpressure'ın tek cümlelik ispatıdır.

### Deney 7 — Leak üret ve bul

```js
const leak = [];
app.get('/leak', (req, res) => {
  leak.push({ at: Date.now(), body: Buffer.alloc(10_000) }); // hiç temizlenmiyor
  res.end('ok');
});
```

1. 10.000 istek at, `process.memoryUsage()` logla.
2. İki heap snapshot al (arada 10.000 istek daha).
3. DevTools Comparison görünümünde delta'sı büyüyeni bul.
4. Retainer ağacında `leak` dizisini gör.

Sonra gerçek versiyonunu ara: ana projende modül seviyesinde büyüyen bir
`Map` veya kaldırılmayan bir listener var mı? Varsa kanıt dosyasına yaz.

### Deney 8 — CPU profili

`--cpu-prof` ile ana projenin en yavaş endpoint'ini profille. Alev grafiğinde
en geniş tabanı bul. Beklediğin fonksiyon muydu? Çoğu zaman değildir —
o sürpriz, bu deneyin asıl çıktısıdır.

## Kanıt dosyası

`evidence/NODE_RUNTIME.md` — içinde:

- Sıralama testinin tahminin ve gerçek çıktısı; tutmayanların açıklaması.
- Blocking / worker thread / child process ölçüm tablosu (yük altında `/health` p99 dahil).
- Worker thread'in neyi çözdüğü, neyi çözmediği — tek cümle.
- Stream öncesi/sonrası bellek karşılaştırması (`Maximum resident set size`).
- Backpressure deneyinin iki bellek eğrisi.
- Leak'i nasıl bulduğun: hangi snapshot, hangi constructor, hangi retainer.
- CPU profilinde çıkan sürpriz.

## Kapıyı geçme ölçütü

"Node tek thread ise nasıl binlerce request işliyor?" ve "event loop ne zaman
bottleneck olur?" sorularını **kendi ölçtüğün sayılarla** cevaplıyorsun.

Somut kontrol: yük altında `/health` latency'sinin blocking ve worker senaryolarında
ne olduğunu ezberden söyleyebiliyorsun, çünkü ölçtün.

## Kaynaklar

- [Node.js — The Event Loop](https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick) — resmi ve doğru; fazların tek referansı.
- [Don't Block the Event Loop](https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop) — resmi rehber, tam bu kapının konusu.
- [Bert Belder — Everything You Need to Know About Node.js Event Loop](https://www.youtube.com/watch?v=PNa9OMajw9w) — libuv geliştiricisinden; yaygın yanlışları düzeltir.
- [libuv Design Overview](https://docs.libuv.org/en/v1.x/design.html) — thread pool ve poll fazının kaynağı.
- [Node.js Streams dokümantasyonu](https://nodejs.org/api/stream.html) — özellikle *Backpressure* bölümü.
- [Backpressuring in Streams](https://nodejs.org/en/learn/modules/backpressuring-in-streams)
- [worker_threads dokümantasyonu](https://nodejs.org/api/worker_threads.html) · [piscina](https://github.com/piscinajs/piscina)
- [V8 — Trash Talk (Orinoco GC)](https://v8.dev/blog/trash-talk) — nesil tabanlı GC'nin anlaşılır anlatımı.
- [clinic.js](https://clinicjs.org/) — `clinic doctor` tek komutla event loop / GC / I/O teşhisi koyar.
