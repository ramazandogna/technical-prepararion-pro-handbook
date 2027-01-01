---
id: be-async-error-handling
baslik: Yakalanmayan promise hatası Node’da ne yapar? Doğru üretim davranışı nedir?
soru_en: In Node.js, a promise rejects and nothing handles it. What happens by default, and what is the right production stance?
konu: backend
zorluk: kolay
onem: iyi
tur: kavram
dakika: 4
etiketler: ["node","promise","hata-yonetimi","express"]
kaynaklar: ["ios:be-async-error-handling"]
ilgili: ["be-graceful-shutdown","be-express-layered-architecture"]
sahip: w5
---
## Soru

Node’da bir promise hata verdi ve kimse yakalamadı. Doğru olanları seç, nedenini söyle.

- **a)** Dinleyici yoksa süreç sıfırdan farklı bir kodla kapanır.
- **b)** Hata sessizce yok sayılır.
- **c)** `uncaughtException` sonrası en güvenlisi loglayıp çıkmak ve süreci yeniden başlatmaktır.
- **d)** `app.listen()` etrafındaki try/catch, sonraki async callback’lerin hatalarını da yakalar.

## İpuçları

1. Node bu davranışı 15. sürümde değiştirdi.
2. try/catch, çalıştığı anda çağrı yığınında olan kodu kapsar. Callback ne zaman çalışıyor?
3. Beklenmeyen bir hatadan sonra bellekteki verinin sağlam olduğundan emin misin?

## Kısa cevap

Doğru olanlar **a** ve **c**. Node 15’ten beri yakalanmayan promise hatası, yakalanmayan exception gibi davranır ve süreci kapatır. ==Hatayı oluştuğu yerde ele al; global dinleyici yalnızca loglayıp çıkmak içindir.==

## Cevap

### Neden d yanlış?

```js
try {
  app.listen(3000)
  setTimeout(() => { throw new Error('geç hata') }, 100)
} catch (e) {
  // buraya gelmez: callback çalıştığında try bloğu çoktan bitmiştir
}
```

`await` edilen promise’in hatası ise aynı async fonksiyondaki try/catch ile yakalanır.

### Hatayı kaynağında yakala

```js
// await ile
try {
  await chargeCard(order)
} catch (err) {
  throw new PaymentError('ödeme alınamadı', { cause: err })
}

// Beklemediğin iş: yine de bir catch bağla
void sendMetric(order).catch((err) => logger.warn({ err }, 'metrik gönderilemedi'))

// EventEmitter ve stream: 'error' dinleyicisi yoksa süreç çöker
socket.on('error', (err) => logger.warn({ err }, 'soket hatası'))
```

Sık yapılan hata, unutulan `await`’tir. `try { return save() }` içinde hata dışarı kaçar, `return await save()` yakalar. ESLint’in `no-floating-promises` kuralı yakalanmayan promise’leri gösterir.

### Express

- **Express 4:** Async handler’daki hata kendiliğinden yakalanmaz, istek asılı kalır. `next(err)` çağır ya da sarmalayıcı kullan.
- **Express 5 ve NestJS:** Reddedilen promise hata işleyicisine gider.

Hata işleyicisi dört parametreli middleware’dir ve en sona eklenir:

```js
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err)
  req.log.error({ err })
  res.status(err.status ?? 500).json({ title: err.expose ? err.message : 'Beklenmeyen hata' })
})
```

### Son çare

```js
for (const event of ['uncaughtException', 'unhandledRejection']) {
  process.on(event, (err) => {
    logger.fatal({ err }, event)
    process.exitCode = 1
    shutdown()          // dinlemeyi kapat, kısa süre sonra çık
  })
}
```

Süreci Kubernetes, Docker ya da systemd yeniden başlatır. ==Bilinmeyen bir hatadan sonra çalışmaya devam etmek, bozuk bellek durumuyla hizmet vermektir.==

Dinleyici eklersen varsayılan kapanma kalkar. Yani yalnızca loglayıp çıkmazsan süreç bozuk halde yaşamaya devam eder.

## Aklında kalsın

- Yakalanmayan promise hatası süreci kapatır.
- Hatayı kaynağında ele al.
- Global dinleyici: logla, çık, yeniden başlasın.
- Express 4’te async hatayı `next`’e ver.

## Tuzaklar

- Global dinleyicide hatayı yutup devam etmek.
- Stream ve emitter’larda `error` dinleyicisini unutmak.

## Devamı sorulabilir

- Süreç kapanırken devam eden isteklere ne olur?
- Beklenen iş hatası ile programlama hatasını nasıl ayırırsın?
