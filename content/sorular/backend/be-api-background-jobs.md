---
id: be-api-background-jobs
baslik: Dakikalar süren raporu API isteği içinde çalıştırmadan nasıl üretirsin?
soru_en: How do you run long tasks such as reports, bulk imports or scraping in the background instead of inside an API request?
konu: backend
zorluk: orta
onem: iyi
tur: tasarim
dakika: 8
etiketler: ["arka-plan-isi","kuyruk","bullmq","worker","spring"]
kaynaklar: ["sbe:be-api-background-jobs"]
ilgili: ["be-int-bullmq-duplicate-email","be-sse-vs-websocket","be-api-message-broker","be-data-locking"]
sahip: w5
---
## Soru

Rapor üretmek üç dakika sürüyor ve istek zaman aşımına uğruyor. Rapor, toplu import ya da scraping gibi uzun işleri nasıl tasarlarsın? Kullanıcı durumu nasıl görür, worker çökerse ne olur?

## İpuçları

1. İstek işi bitirmek zorunda mı, yoksa yalnızca kabul etmek mi? Hangi durum kodu bunu söyler?
2. İş, sunucu yeniden başlasa da kaybolmamalı. Nerede durmalı?
3. Worker yarıda ölürse iş ya kaybolur ya yeniden başlar. Yeniden başlarsa ne bozulur?

## Kısa cevap

İstek işi kaydeder, kuyruğa koyar ve hemen `202 Accepted` ile bir iş id’si döner. Ayrı worker’lar işi yapar, ilerlemeyi veritabanına yazar; istemci polling, SSE ya da webhook ile izler. ==Worker çökebileceği için iş yeniden çalıştırılabilir, yani idempotent olmalıdır.==

## Cevap

### API

```text
POST /reports          202 Accepted
                       Location: /jobs/8f2c
                       { "jobId": "8f2c", "status": "queued" }

GET /jobs/8f2c         { "status": "running", "progress": 40 }
GET /jobs/8f2c         { "status": "done", "resultUrl": "/files/91" }
```

Kullanıcı butona iki kez basarsa iki rapor başlamasın: aynı parametreler için idempotency anahtarı kullan.

### Kuyruk nerede?

| Seçenek | Ne zaman |
|---|---|
| Veritabanı tablosu, `FOR UPDATE SKIP LOCKED` | Az iş, yeni altyapı istemiyorsun |
| Redis ve BullMQ | Node, zamanlama, öncelik, retry |
| RabbitMQ | Birden çok dil ve servis |
| Kafka | Olay akışı zaten varsa |

`setTimeout` ya da `@Async` ile işi süreç belleğinde başlatmak dayanıklı değildir: deploy olunca iş kaybolur.

Veritabanı kuyruğunun artısı, işi asıl veriyle **aynı transaction’da** kaydedebilmektir.

### Worker

```ts
new Worker('reports', async (job) => {
  const { reportId } = job.data
  let cursor = await db.reports.lastCursor(reportId)      // kaldığı yerden

  while (true) {
    const rows = await loadPage(reportId, cursor, 1000)
    if (rows.length === 0) break
    await storage.writePart(reportId, cursor, rows)       // aynı parça iki kez yazılabilir
    cursor = rows.at(-1)!.id
    await db.reports.saveProgress(reportId, cursor)
    await job.updateProgress(await db.reports.percent(reportId))
  }
  await db.reports.markDone(reportId)
}, { connection, concurrency: 2 })
```

- ==İşi küçük parçalara böl ve her parçadan sonra yeri kaydet.== Çökünce baştan başlamazsın.
- Yazmaları sabit anahtarla upsert yap.
- Worker ölürse kilidi düşer ve iş başka worker’a geçer (stalled job).
- Eşzamanlılığı sınırla. 50 worker birden veritabanını boğabilir.
- Karşı siteyi ya da API’yi yoran işlerde kuyruk düzeyinde hız sınırı koy.

### Durumu göstermek

- **Polling:** En basit. Birkaç saniyede bir yeter.
- **SSE:** Canlı ilerleme çubuğu.
- **Webhook ya da e-posta:** İş uzun, kullanıcı beklemiyor.

### İzle

Kuyruktaki en eski işin yaşı, bekleyen iş sayısı, hata oranı ve süre. En eski işin yaşı artıyorsa kapasite yetmiyordur.

### Java karşılıkları

Toplu veri için Spring Batch, zamanlama için Quartz, birden çok sunucuda `@Scheduled` işinin tek yerde çalışması için ShedLock.

## Aklında kalsın

- 202 ve iş id’si dön.
- Kuyruk kalıcı olsun.
- İşi parçala, yeri kaydet, idempotent yaz.
- En eski işin yaşını izle.

## Tuzaklar

- Load balancer timeout’unu beş dakikaya çıkarmak.
- İşi aynı süreçte `@Async` ile başlatıp dayanıklı sanmak.

## Devamı sorulabilir

- Kullanıcı çalışan işi iptal etmek isterse ne yaparsın?
- Büyük müşterinin işi küçüklerinkini bekletmesin diye kuyruğu nasıl bölersin?
