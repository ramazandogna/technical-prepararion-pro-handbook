---
id: be-libuv-threadpool-cpu-bound
baslik: Node tek thread ise dosya okuma neden bloklamaz, resim küçültme neden bloklar?
soru_en: Node is "single-threaded", yet fs.readFile does not block while an image-resizing endpoint slows the whole API. What is happening, and what are your options?
konu: backend
zorluk: orta
onem: sart
tur: karsilastirma
dakika: 6
etiketler: ["node","libuv","thread-pool","worker-threads","cpu-bound"]
kaynaklar: ["ios:be-libuv-threadpool-cpu-bound","repo:software-engineering-roadmap/gates/02-node-internals.md"]
ilgili: ["be-event-loop-phases","be-rt-threadpool-saturation-output","be-node-cluster-scaling"]
sahip: w5
---
## Soru

Node “tek thread” diye anlatılır, ama `fs.readFile` ve `crypto.pbkdf2` diğer istekleri durdurmaz. Nasıl?

Aynı API’de resim küçülten bir endpoint var. O çalışırken bütün route’lar yavaşlıyor. Ne oluyor, seçeneklerin neler?

## İpuçları

1. Tek thread olan şey Node’un tamamı mı, yoksa senin JavaScript kodun mu?
2. Ağ I/O’su ile dosya I/O’su libuv içinde farklı yollardan gider.
3. libuv’un varsayılanı 4 thread olan bir havuzu var. Kimler kullanır?
4. Ana thread’de geçen CPU süresi, bekleyen herkesin süresine eklenir. İşi oradan nasıl çıkarırsın?

## Kısa cevap

JavaScript tek ana thread’de çalışır, ama libuv ağ beklemesini işletim sistemine, dosya ve crypto işini thread havuzuna verir. Resim küçültme ana thread’de CPU harcıyorsa o sırada hiçbir istek ilerlemez. Kısa işi worker thread havuzuna, uzun ya da tekrar denenmesi gereken işi kuyruğa taşırım.

## Cevap

### I/O nereye gidiyor?

| İş | Nerede yapılır |
|---|---|
| TCP, HTTP | İşletim sisteminin hazır olma bildirimi (epoll, kqueue, IOCP). Thread harcamaz |
| `fs`, `dns.lookup`, async `crypto`, `zlib` | libuv thread havuzu, varsayılan 4 thread |
| Senin döngülerin, JSON işleme, `*Sync` çağrılar | Ana thread |

Node’un binlerce bağlantı taşıyabilmesinin nedeni havuz değildir. Çekirdek, hangi soketin hazır olduğunu tek seferde söyler, Node da hazır olanları sırayla işler.

Havuz boyutu `UV_THREADPOOL_SIZE` ile değişir, üst sınır 1024’tür. Süreç başlarken ortam değişkeni olarak ver.

### Endpoint neden herkesi yavaşlatıyor?

==Ana thread meşgulken başka istek, timer ya da I/O callback’i çalışamaz.== 300 ms süren bir hesap, o anda bekleyen her isteğe 300 ms ekler. Health check bile zaman aşımına düşebilir.

`async` yazmak bunu çözmez. `await` yalnızca beklenen bir işi arka plana alır, CPU işini başka thread’e taşımaz.

### Seçenekler

| Seçenek | Ne zaman |
|---|---|
| Worker thread havuzu | Yüz milisaniyeler süren, yanıtın beklediği iş |
| Kuyruk ve ayrı worker süreci | Saniyeler süren, tekrar denenmesi ya da ayrı ölçeklenmesi gereken iş |
| İşi kendi thread’lerinde yapan native kütüphane | Resim için `sharp` gibi hazır çözüm varsa |
| Daha çok süreç ya da container | Toplam kapasiteyi artırır, tek isteğin kendi sürecini bloklamasını önlemez |

Her istekte `new Worker` açmak pahalıdır. Üretimde Piscina gibi bir havuz kullan:

```js
// worker.js
const sharpen = (pixels) => pixels.map((p) => Math.min(255, p * 1.2))
module.exports = ({ pixels }) => sharpen(pixels)

// server.js
const Piscina = require('piscina')
const pool = new Piscina({ filename: require.resolve('./worker.js'), maxThreads: 4 })

app.post('/sharpen', async (req, res) => {
  res.json(await pool.run({ pixels: req.body.pixels }))
})
```

Her worker’ın kendi V8 örneği ve event loop’u vardır. Veri kopyalanarak gider. Büyük `ArrayBuffer`’ı kopyalamadan devredebilirsin.

==Worker thread işi hızlandırmaz, ana thread’i serbest bırakır.==

### Nasıl ölçersin?

CPU yüzde 100’e yakın ve event loop gecikmesi yüksekse iş CPU’ya bağlıdır. Hangi fonksiyonun süreyi yediğini `node --cpu-prof server.js` çıktısından görürsün.

## Aklında kalsın

- Tek thread olan JavaScript’tir, Node’un tamamı değil.
- Ağ I/O’su havuzu kullanmaz. `fs`, `dns.lookup`, crypto ve zlib kullanır.
- CPU işi bütün istekleri bekletir.
- Kısa iş worker’a, uzun iş kuyruğa.

## Tuzaklar

- “Bütün async işler thread havuzunda yapılır” demek.
- `async/await` kullanınca CPU işinin bloklamadığını sanmak.

## Devamı sorulabilir

- DNS çözümlemesi yoğun bir serviste `UV_THREADPOOL_SIZE`’ı büyütmek neden işe yarayabilir?
- Worker thread ile child process arasında nasıl seçim yaparsın?
