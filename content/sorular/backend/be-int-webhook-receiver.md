---
id: be-int-webhook-receiver
baslik: İmzalı ödeme webhook’unu güvenle alan endpoint’i nasıl yazarsın?
soru_en: Build a webhook receiver that verifies an HMAC signature, rejects replays, deduplicates events and responds quickly.
konu: backend
zorluk: zor
onem: sart
tur: kod
dakika: 30
etiketler: ["webhook","hmac","guvenlik","idempotency","nestjs","express"]
kaynaklar: ["ios:be-int-webhook-receiver"]
ilgili: ["be-api-idempotency","db-upsert-race-condition","be-api-background-jobs"]
sahip: w5
---
## Soru

Ödeme sağlayıcısı `POST /webhooks/payments` adresine olay gönderiyor. Header şöyle:

```text
X-Signature: t=1767225600,v1=<"t.hamGövde" metninin hex HMAC-SHA256 değeri>
```

Sağlayıcı 2xx alana kadar tekrar dener. Aynı olay iki kez ya da sırasız gelebilir. NestJS ya da Express ile alıcıyı yaz.

## İpuçları

1. İmza tam olarak neyin üzerinden hesaplanmış? JSON parser önce çalışırsa o baytlar elinde kalır mı?
2. İki imzayı normal eşitlikle karşılaştırmak, kaç baytın tuttuğunu süre üzerinden sızdırabilir.
3. Geçerli bir isteği kopyalayıp tekrar gönderen biri imzayı geçer. Hangi iki kontrol onu durdurur?
4. Plan: ham gövde, zaman penceresi, `timingSafeEqual`, olay id’sinde unique constraint, kuyruğa ekle, hemen 200 dön.

## Kısa cevap

İmzayı ham gövde üzerinden, sabit süreli karşılaştırmayla doğrular ve eski zaman damgalarını reddederim. Olay id’sini unique constraint ile kaydeder, işi kuyruğa atar ve hemen 200 dönerim. ==Asıl iş idempotent bir worker’da yapılır.==

## Cevap

### 1. İmzayı doğrula

```ts
import { createHmac, timingSafeEqual } from 'node:crypto'

export function verifySignature(
  rawBody: Buffer,
  header: string | undefined,
  secrets: string[],      // anahtar değişirken iki değer birden geçerli olur
  toleranceSec = 300,
  nowMs = Date.now(),
): boolean {
  if (!header) return false
  let timestamp = NaN
  const signatures: Buffer[] = []
  for (const part of header.split(',')) {
    const [k, v] = part.trim().split('=', 2)
    if (k === 't') timestamp = Number(v)
    else if (k === 'v1' && v) signatures.push(Buffer.from(v, 'hex'))
  }
  if (!Number.isFinite(timestamp)) return false
  if (Math.abs(nowMs / 1000 - timestamp) > toleranceSec) return false

  return secrets.some((secret) => {
    const expected = createHmac('sha256', secret).update(`${timestamp}.`).update(rawBody).digest()
    return signatures.some((s) => s.length === expected.length && timingSafeEqual(s, expected))
  })
}
```

==İmza ham baytlar üzerinden hesaplanır; `JSON.stringify(req.body)` aynı baytları vermez.== Boşluk ya da alan sırası değişince imza tutmaz.

`timingSafeEqual` farklı uzunlukta hata fırlatır, bu yüzden önce uzunluk kontrol edilir.

### 2. Controller

```ts
// main.ts: NestFactory.create(AppModule, { rawBody: true })
// Express: app.post('/webhooks/payments', express.raw({ type: 'application/json' }), handler)

@Controller('webhooks')
export class WebhooksController {
  constructor(private config: ConfigService, private inbox: WebhookInbox) {}

  @Post('payments')
  @HttpCode(200)
  async payments(@Req() req: RawBodyRequest<Request>, @Headers('x-signature') signature?: string) {
    const secrets = this.config.getOrThrow<string>('WEBHOOK_SECRETS').split(',')
    if (!req.rawBody || !verifySignature(req.rawBody, signature, secrets)) {
      throw new BadRequestException('invalid signature')
    }
    await this.inbox.accept(JSON.parse(req.rawBody.toString('utf8')))
    return { received: true }
  }
}
```

### 3. Olayı bir kez kaydet

```ts
async accept(event: { id: string; type: string }) {
  await this.db.$executeRaw`
    INSERT INTO webhook_events (id, type, payload, status)
    VALUES (${event.id}, ${event.type}, ${JSON.stringify(event)}::jsonb, 'received')
    ON CONFLICT (id) DO NOTHING`

  const row = await this.db.webhookEvent.findUniqueOrThrow({ where: { id: event.id } })
  if (row.status === 'processed') return

  await this.queue.add(event.type, { eventId: event.id }, { jobId: event.id })
}
```

Kayıt var ama henüz işlenmemişse yeniden kuyruğa eklenir. Böylece “kaydedildi ama kuyruğa giremedi” durumu sağlayıcının tekrarıyla düzelir.

### 4. Worker

İş değişikliğini ve `status = 'processed'` güncellemesini **aynı transaction’da** yap. Biri olup diğeri olmazsa olay ya kaybolur ya iki kez uygulanır.

Sırasız gelişe hazır ol. `payment.refunded`, `payment.succeeded`’dan önce gelebilir. İki yol var: olaydaki sürüm ya da zamanı kayıttakiyle karşılaştırıp eskisini atla, ya da sağlayıcının API’sinden güncel durumu okuyup onu yaz.

### 5. Çevresi

- Sağlayıcının zaman aşımı kısadır. Ağır işi yanıttan önce yapma.
- Bu route’u CSRF ve oturum guard’ından çıkar, hız sınırı koy.
- Anahtarı ve kart verisini loglama.
- Tekrarlanan olaya da 2xx dön. Hata dönersen sağlayıcı denemeyi sürdürür.

## Aklında kalsın

- Ham gövde, sabit süreli karşılaştırma.
- Zaman penceresi ve olay id’si tekrar saldırısını keser.
- Kaydet, kuyruğa at, hemen 200 dön.
- Olay sırasına güvenme.

## Tuzaklar

- İmzayı normal string eşitliğiyle karşılaştırmak.
- Yanıttan önce yavaş iş yapıp sağlayıcının tekrar denemesine yol açmak.
- Tekrarlanan olaya 500 dönmek.

## Devamı sorulabilir

- Webhook anahtarını kesinti olmadan nasıl değiştirirsin?
- Handler’daki bir hata düzelince eski olayları nasıl yeniden işlersin?
