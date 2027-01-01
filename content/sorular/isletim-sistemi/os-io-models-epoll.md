---
id: os-io-models-epoll
baslik: Node ve nginx 10.000 boş bağlantıyı nasıl ucuza taşır?
soru_en: Compare thread-per-connection blocking I/O with non-blocking I/O and epoll. Where does the event-loop model break down?
konu: isletim-sistemi
zorluk: zor
onem: iyi
tur: karsilastirma
dakika: 7
etiketler: ["epoll","non-blocking","event-loop","nginx","node"]
kaynaklar: ["ios:os-io-models-epoll"]
ilgili: ["os-concurrency-parallelism-scheduling","be-conc-virtual-threads","be-event-loop-phases"]
sahip: w4
---
## Soru

Bağlantı başına bir thread modeli ile event loop modelini karşılaştır. `epoll` neyi değiştirir? Event loop hangi işte çöker?

## İpuçları

1. Çoğu bağlantı boş bekliyor. Bekleyen thread ne tüketir?
2. Kernel’e “hangisi hazır?” diye sormanın iki yolu var: her seferinde listeyi vermek ya da bir kez kaydolmak.
3. Tek thread’de bir callback 500 ms hesap yaparsa diğer 9.999 bağlantıya ne olur?

## Kısa cevap

Thread başına bağlantıda her boş bağlantı bir stack ve scheduler yükü demektir, event loop ise kernel’e yalnız hangi socket’in hazır olduğunu sorar. ==`epoll` yalnız hazır olanları döndürür, boş bağlantı neredeyse bedavadır.== Model, CPU ağırlıklı ya da bloklayan callback’te bozulur.

## Cevap

### İki model

| | Thread başına bağlantı | Event loop |
|---|---|---|
| Kod | Düz, sıralı | Callback ya da `async/await` |
| Boş bağlantının maliyeti | Thread stack’i ve kernel kaydı | Birkaç KB |
| CPU işi | Çekirdeklere yayılır | Tüm bağlantıları durdurur |
| Örnek | Klasik Tomcat | Node, nginx, Redis |

### Bloklamayan I/O

Socket `O_NONBLOCK` yapılır: veri yoksa `read` beklemek yerine hemen döner. Hangi socket’in hazır olduğunu kernel’den öğrenirsin:

- **`select` ve `poll`:** her çağrıda tüm listeyi verirsin, kernel hepsini tarar. 10.000 bağlantıda O(n).
- **`epoll`** (Linux), **`kqueue`** (macOS, BSD): bir kez kaydolursun, `epoll_wait` yalnız hazır olanları döndürür.
- **`io_uring`:** istek ve cevaplar paylaşılan halka tamponlarla taşınır, system call sayısı azalır.

```text
while (true) {
  hazir = epoll_wait()
  for (olay of hazir) callback(olay)   // kısa sürmeli
}
```

Bu çözüm, tek sunucuda on bin bağlantı hedefinden doğan C10K probleminin cevabıydı.

### Nerede bozulur?

```js
app.get('/hash', (req, res) => {
  const h = crypto.pbkdf2Sync(req.query.p, 'salt', 600_000, 32, 'sha256')  // herkes bekler
  res.send(h.toString('hex'))
})
```

- **CPU işi:** büyük JSON, senkron şifreleme, resim. Worker thread’e taşı. Yukarıdaki örnekte asenkron `pbkdf2` thread pool’da çalışır.
- **Senkron I/O:** `readFileSync` istek sırasında kullanılmaz.
- **Normal dosyalar:** `epoll` ile izlenmez, dosya hep “hazır” sayılır. libuv bu yüzden thread pool kullanır.
- **Tek çekirdek:** bir döngü bir çekirdektir. Process sayısını artırarak ölçekle.

Döngünün takılıp takılmadığını `perf_hooks.monitorEventLoopDelay()` ile ölç.

### Üçüncü yol

Java virtual thread ve Go goroutine, düz bloklayan kod yazdırır, altta aynı bloklamayan I/O’yu kullanır. ==Kodun biçimi thread gibi, maliyeti event loop gibidir.==

## Aklında kalsın

- Pahalı olan iş değil, bekleyen thread’dir.
- `epoll` hazır olanı söyler.
- Callback kısa olmalı.

## Tuzaklar

- “Event loop her zaman daha hızlıdır” demek. Boşta bekleyen çok bağlantıda kazandırır.

## Devamı sorulabilir

- Redis tek thread’le komut işlerken nasıl bu kadar hızlı?
- WebSocket sunucusunda bağlantı sayısını ne sınırlar?
