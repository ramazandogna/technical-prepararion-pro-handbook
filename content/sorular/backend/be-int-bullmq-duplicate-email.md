---
id: be-int-bullmq-duplicate-email
baslik: BullMQ aynı e-postayı iki üç kez gönderiyor. Bütün sebepleri bulup düzelt
soru_en: Users sometimes receive the welcome email two or three times. Find every way this BullMQ code can send duplicates and fix it.
konu: backend
zorluk: zor
onem: sart
tur: hata-bul
dakika: 15
etiketler: ["bullmq","redis","kuyruk","idempotency","retry","dead-letter-queue"]
kaynaklar: ["ios:be-int-bullmq-duplicate-email"]
ilgili: ["be-api-idempotency","be-api-message-semantics","be-api-background-jobs"]
sahip: w5
---
## Soru

Kullanıcılara bazen iki üç “hoş geldin” e-postası gidiyor. Kuyrukta `attempts: 5` ve üstel bekleme ayarlı. Bu kodun çift gönderebileceği **bütün** yolları bul ve düzelt. Başarısız işler bir insanın göreceği yere nasıl ulaşır?

```ts
// signup.controller.ts (mobil istemci zaman aşımında isteği tekrarlıyor)
await emailQueue.add('welcome', { userId: user.id })

// email.worker.ts
new Worker(
  'email',
  async (job) => {
    const user = await db.user.findUniqueOrThrow({ where: { id: job.data.userId } })
    await mailer.send({ to: user.email, template: 'welcome' })
    await db.user.update({ where: { id: user.id }, data: { welcomeSentAt: new Date() } })
    await analytics.track('welcome_sent', { userId: user.id }) // ara sıra hata veren dış API
  },
  { connection, concurrency: 10 },
)
```

## İpuçları

1. Tekrar deneme fonksiyonun tamamını baştan çalıştırır. Hangi satır başarılı olduktan sonra bir sonraki hata verebilir?
2. Üretici tarafına da bak: istemci kayıt isteğini tekrarlarsa kuyruğa kaç iş girer?
3. BullMQ çalışan her iş için kilit tutar. Worker e-postayı gönderdikten sonra çökerse kilide ne olur?
4. Sabit bir `jobId`, benzersiz anahtarlı bir gönderim kaydı ve analitiği ayrı işe taşımak üç yolu da kapatır.

## Kısa cevap

Kuyruk bir işi **en az bir kez** çalıştırır, bu handler ise idempotent değil. Çiftler üç yerden gelir: e-postadan sonraki satırın hatası, istemcinin işi iki kez eklemesi ve kilidi düşen işin yeniden başlaması. Sabit `jobId`, gönderim kaydı ve ayrı analitik işiyle düzeltirim.

## Cevap

### Üç kaynak

1. **Yan etkiden sonra tekrar.** E-posta gitti, `analytics.track` hata verdi. BullMQ işin tamamını yeniden dener, e-posta yine gider.
2. **Çift ekleme.** İstemci kayıt isteğini tekrarlar, her istek farklı id ile yeni iş ekler.
3. **Takılan iş (stalled job).** Worker çöker ya da event loop’u `lockDuration` süresinden (varsayılan 30 sn) uzun bloklar. Kilit düşer, iş kuyruğa döner.

==Tekrar çalışabilen her iş, tekrar çalışacakmış gibi yazılmalıdır.==

### Üreticiyi düzelt

```ts
await emailQueue.add('welcome', { userId: user.id }, {
  jobId: `welcome-${user.id}`,              // aynı id varken ikinci ekleme yok sayılır
  attempts: 5,
  backoff: { type: 'exponential', delay: 2000 },
  removeOnComplete: { age: 7 * 24 * 3600 }, // silinen işin id'si yeniden kullanılabilir
  removeOnFail: false,
})
```

`jobId` içinde `:` kullanma, BullMQ onu Redis anahtarlarında ayraç olarak kullanır. `removeOnComplete: true` yazarsan iş hemen silinir ve tekrar koruması biter.

### Worker’ı düzelt

```ts
new Worker('email', async (job) => {
  const key = `welcome:${job.data.userId}`

  const log = await db.emailLog.findUnique({ where: { key } })
  if (log?.status === 'sent') return 'already-sent'

  const user = await db.user.findUnique({ where: { id: job.data.userId } })
  if (!user) throw new UnrecoverableError('user deleted') // kalıcı hata, tekrar deneme

  await db.emailLog.upsert({ where: { key }, create: { key, status: 'sending' }, update: {} })
  await mailer.send({ to: user.email, template: 'welcome', idempotencyKey: key })
  await db.emailLog.update({ where: { key }, data: { status: 'sent', sentAt: new Date() } })

  await analyticsQueue.add(
    'track',
    { event: 'welcome_sent', userId: user.id },
    { jobId: `welcome-sent-${user.id}` },
  )
}, { connection, concurrency: 10 })
```

`emailLog.key` kolonunda unique constraint olmalı. Analitik artık kendi işi: hatası e-postayı yeniden göndermez.

### Kalan küçük aralık

E-posta gitti, `sent` yazılmadan süreç öldü. Kendi kaydın bunu bilemez. ==Bu aralığı yalnızca e-posta sağlayıcısının idempotency anahtarı kapatır.== Sağlayıcı desteklemiyorsa nadir bir çift e-postayı kabul edersin. Dış sisteme tam bir kez teslimat garanti edilemez.

### Başarısız işleri görünür yap

BullMQ’da ayrı bir dead letter kuyruğu yoktur. Denemesi biten iş `failed` kümesinde kalır.

```ts
worker.on('failed', async (job, err) => {
  if (!job) return
  const finished = err instanceof UnrecoverableError || job.attemptsMade >= (job.opts.attempts ?? 1)
  if (!finished) return
  await deadLetterQueue.add('email', { jobId: job.id, data: job.data, error: err.message })
  await alerts.send(`E-posta işi başarısız: ${job.id}`)
})
```

Sebep düzelince işi panelden ya da `job.retry()` ile yeniden çalıştırırsın.

Deploy sırasında `SIGTERM` gelince `await worker.close()` çağır. Çalışan işler biter, takılan iş oluşmaz.

## Aklında kalsın

- Kuyruk en az bir kez çalıştırır.
- Bir iş, bir yan etki.
- Sabit `jobId` üreticiyi, gönderim kaydı worker’ı korur.
- Denemesi biten iş alarm üretmeli.

## Tuzaklar

- `attempts: 1` yapmak. Çiftleri azaltır, ama geçici hatada e-posta hiç gitmez.
- Yalnızca worker’a bakıp istemci tekrarını atlamak.
- BullMQ’nun tam bir kez çalıştırdığını söylemek.

## Devamı sorulabilir

- Kayıt transaction’ı geri alınırsa işin kuyruğa girmemesini nasıl sağlarsın? (transactional outbox)
- Worker’ı deploy sırasında nasıl düzgün kapatırsın?
