---
id: sec-webhook-signature
baslik: Gelen webhook’un imzasını nasıl doğru doğrularsın?
soru_en: This webhook handler rejects genuine events and the provider keeps retrying. Rewrite it so verification is correct and the endpoint is reliable.
konu: guvenlik
zorluk: orta
onem: iyi
tur: hata-bul
dakika: 15
etiketler: ["webhooks","hmac","express","idempotency"]
kaynaklar: ["ios:sec-webhook-signature"]
ilgili: ["be-int-webhook-receiver","sd-webhook-delivery","sd-retries-idempotency"]
sahip: w3
---
## Soru

Ödeme sağlayıcısı şu header ile webhook gönderiyor: `x-signature: t=<unix saniye>,v1=<"t.hamGövde" için hex HMAC-SHA256>`. Handler bazı **gerçek** event’leri reddediyor, sağlayıcı da timeout alıp **yeniden deniyor**. Doğru, güvenli ve dayanıklı biçimde yeniden yaz.

```ts
app.use(express.json())

app.post('/webhooks/billing', async (req, res) => {
  const expected = crypto
    .createHmac('sha256', process.env.BILLING_WEBHOOK_SECRET!)
    .update(JSON.stringify(req.body))
    .digest('hex')
  if (req.headers['x-signature'] !== expected) return res.status(401).end()

  await applyBillingEvent(req.body) // abonelik günceller, e-posta atar (~20 sn)
  res.status(200).end()
})
```

## İpuçları

1. İmza, gönderilen baytların tamamını kapsar. `JSON.stringify(req.body)` aynı baytları üretir mi?
2. Header’da yalnızca hex yok, zaman da var. Karşılaştırmada `!==` güvenli mi?
3. Yakalanan geçerli bir istek yarın tekrar gönderilirse ne olur? Hangi alan bunu engeller?
4. Ham gövde, `t` ile `v1`’i ayır, 5 dakika tolerans, `timingSafeEqual`, event id ile tekilleştir, kuyruğa at, hemen 200 dön.

## Kısa cevap

İmza ham baytlar üzerinden hesaplanır, bu yüzden ==parse edilip yeniden yazılan JSON’u değil ham gövdeyi doğrularım.== Zaman damgasını denetler, sabit süreli karşılaştırma yaparım. Event’i id’siyle bir kez kaydeder, işi kuyruğa bırakıp hemen 200 dönerim.

## Cevap

### Beş sorun

1. **Yanlış bayt:** `JSON.stringify` boşlukları ve sayı ya da unicode yazımını değiştirebilir, gerçek event imzayı tutturamaz.
2. **Header ayrıştırılmıyor:** `t=...,v1=...` düz hex ile eşit olamaz.
3. **Karşılaştırma süre sızdırır:** `!==` ilk farklı karakterde durur. Sabit süreli karşılaştırma kullan.
4. **Tekrar (replay) koruması yok:** Yakalanan istek sonsuza kadar geçerli.
5. **Yavaş iş:** 20 saniye sağlayıcının sınırını aşar, yeniden dener, event birden çok kez işlenir.

### Düzeltilmiş kod

```ts
import crypto from 'node:crypto'
import express from 'express'

const TOLERANCE_S = 300
const secrets = [process.env.BILLING_SECRET, process.env.BILLING_SECRET_OLD]
  .filter((s): s is string => Boolean(s))

export function verify(raw: Buffer, header: string | undefined, now = Date.now()): boolean {
  if (!header) return false
  const parts = Object.fromEntries(header.split(',').map((kv) => kv.trim().split('=', 2)))
  const t = Number(parts.t)
  if (!Number.isInteger(t) || Math.abs(now / 1000 - t) > TOLERANCE_S) return false
  const received = Buffer.from(parts.v1 ?? '', 'hex')
  return secrets.some((secret) => {
    const expected = crypto.createHmac('sha256', secret).update(`${t}.`).update(raw).digest()
    return expected.length === received.length && crypto.timingSafeEqual(expected, received)
  })
}

// express.json()'dan ÖNCE kaydet, yoksa ham gövde kaybolur
app.post('/webhooks/billing', express.raw({ type: 'application/json', limit: '1mb' }), async (req, res) => {
  if (!verify(req.body, req.get('x-signature'))) return res.status(400).end()

  const event = JSON.parse(req.body.toString('utf8')) as { id: string; type: string }
  await db.webhookEvent.createMany({
    data: [{ id: event.id, type: event.type, payload: event, status: 'pending' }],
    skipDuplicates: true, // id benzersiz
  })
  await queue.add('billing-event', { eventId: event.id }, { jobId: event.id })

  res.status(200).end()
})
```

==Kayıt ve kuyruk adımları aynı event id’siyle tekrarlanabilir olmalı.== Yalnızca “yeni kayıtsa kuyruğa at” yazsaydın, kayıttan sonra süreç ölünce event kaybolurdu: sağlayıcı yeniden gönderir, sen “zaten var” deyip geçersin. Burada `jobId` aynı işi ikinci kez eklemez.

### Ayrıntılar

- `timingSafeEqual` farklı uzunlukta hata fırlatır, önce uzunluğa bak.
- İki secret kabul etmek anahtarı kesintisiz değiştirmeyi sağlar.
- Worker da idempotent olmalı. Event’ler sırayla gelmeyebilir, gerekirse güncel durumu sağlayıcının API’sinden oku.
- Resmi SDK varsa kullan, örneğin `stripe.webhooks.constructEvent` bu kontrolleri yapar.
- Endpoint’i CSRF ve session kontrolünden muaf tut, kimliği imza kanıtlar.

## Aklında kalsın

- Ham bayt, yeniden yazılmış JSON değil.
- Zaman damgası + event id = tekrar koruması.
- Sabit süreli karşılaştırma.
- Hızlı 200, iş kuyrukta.

## Tuzaklar

- `express.json()`’ı genel tanımlayıp ham gövdeyi kaybetmek.
- Teslimatın tam bir kez olduğunu varsaymak. En az bir kezdir.

## Devamı sorulabilir

- Kendi platformunda webhook gönderen tarafı nasıl tasarlarsın?
- Sağlayıcı olmadan bu handler’ı nasıl test edersin?
