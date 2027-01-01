---
id: sd-retries-idempotency
baslik: Bu retry kodu müşteriden neden iki kez para çekti?
soru_en: Customers were charged twice and the provider was hammered in synchronized waves. Find the problems in this client code and fix them.
konu: sistem-tasarimi
zorluk: zor
onem: sart
tur: hata-bul
dakika: 9
etiketler: ["idempotency","retry","backoff","jitter","timeout","typescript"]
kaynaklar: ["ios:sd-retries-idempotency"]
ilgili: ["be-arch-resilience","be-api-idempotency","sd-queues-async","siparis-stok-odeme-tasarimi"]
sahip: w6
---
## Soru

Ödeme sağlayıcısında yaşanan bir kesintide bazı müşterilerden **iki kez para çekildi**. Sağlayıcının API’si de **eş zamanlı dalgalar** halinde istek yağmuruna tutuldu. Kod bu. Hataları bul ve düzelt.

```ts
async function chargeWithRetry(orderId: string, amount: number) {
  for (let attempt = 1; attempt <= 10; attempt++) {
    try {
      return await fetch('https://pay.example.com/charges', {
        method: 'POST',
        body: JSON.stringify({ orderId, amount }),
      }).then((r) => r.json())
    } catch (err) {
      await new Promise((r) => setTimeout(r, 1000))
    }
  }
  throw new Error('payment failed')
}
```

## İpuçları

1. İstek zaman aşımına uğradıysa para çekildi mi? Client bunu bilebilir mi?
2. Bütün client’lar tam bir saniye bekleyip yeniden denerse, toparlanmaya çalışan sağlayıcıya ne olur?
3. `fetch` hangi durumda reject eder? `503` gelince ne olur, `400`’ü yeniden denemek işe yarar mı?
4. Düzeltme: sabit `Idempotency-Key`, deneme başına timeout, yalnız geçici hatada retry, az deneme ve jitter.

## Kısa cevap

Zaman aşımı belirsizdir: işlem gerçekleşmiş, yalnız cevap kaybolmuş olabilir. Bu yüzden ==aynı işlemin bütün denemeleri aynı idempotency key’i taşımalıdır.== Ayrıca yalnız geçici hatalar, sınırlı sayıda ve jitter’lı artan beklemeyle denenmelidir.

## Cevap

### Çift çekim nasıl oldu?

```text
client                      sağlayıcı
  |---- POST charge -------->|  para çekildi
  |      X cevap yolda koptu |
  |---- POST charge -------->|  ikinci kez çekildi
```

### Dört hata

1. **Retry idempotent değil.** Key olmadan sağlayıcı ikinci isteği yeni bir ödeme sayar.
2. **Sabit bekleme.** Herkes 1, 2, 3. saniyede birlikte döner (thundering herd). Toparlanan servis yeniden çöker.
3. **Yanlış hata ayrımı.** `fetch` yalnız ağ hatasında reject eder. `503` başarı sayılır ve hata gövdesi ödeme sonucu gibi döner. Kalıcı `400` ise denense de düzelmez.
4. **Timeout yok, deneme çok.** Asılı istek uzun süre bekler, 10 deneme kesintide yükü katlar.

### Düzeltilmiş client

```ts
const RETRYABLE = new Set([408, 429, 500, 502, 503, 504])
const MAX_ATTEMPTS = 4
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

class PaymentRejected extends Error {}
class PaymentUnknown extends Error {}

async function chargeWithRetry(orderId: string, amount: number) {
  const key = `charge-${orderId}` // denemeler arasında değişmez

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    let retryAfterMs = 0
    try {
      const res = await fetch('https://pay.example.com/charges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
        body: JSON.stringify({ orderId, amount }),
        signal: AbortSignal.timeout(5000),
      })
      if (res.ok) return await res.json()
      if (!RETRYABLE.has(res.status)) throw new PaymentRejected(`HTTP ${res.status}`)
      retryAfterMs = (Number(res.headers.get('Retry-After')) || 0) * 1000
    } catch (err) {
      if (err instanceof PaymentRejected) throw err
      // ağ hatası ya da timeout: sonuç belirsiz, aynı key ile dene
    }
    if (attempt < MAX_ATTEMPTS - 1) {
      const cap = Math.min(10_000, 250 * 2 ** attempt)
      await sleep(Math.max(retryAfterMs, Math.random() * cap)) // full jitter
    }
  }
  throw new PaymentUnknown(orderId)
}
```

`Retry-After` tarih biçiminde de gelebilir, bu kısa örnek yalnız saniyeyi okur.

### Denemeler bitti, para çekildi mi?

==Denemelerin bitmesi “ödeme başarısız” değil, “sonuç bilinmiyor” demektir.== Siparişi `PAYMENT_PENDING` durumunda tut. Arka plan job’ı sağlayıcıya sorup ya da webhook bekleyip sonucu kesinleştirsin. Kullanıcıya “başarısız, tekrar dene” demek çift ödemenin başka bir yoludur.

### Sunucu tarafı

Key’i işle birlikte sakla. Benzersiz kısıt, aynı anda gelen iki isteği de ayırır:

```sql
INSERT INTO idempotency_keys (key, request_hash, status)
VALUES ($1, $2, 'in_progress')
ON CONFLICT (key) DO NOTHING
RETURNING key;
```

- Satır döndü: ilk istek. İşi yap, cevabı kaydet.
- Satır dönmedi ve durum `done`: kayıtlı cevabı aynen dön.
- Satır dönmedi ve durum `in_progress`: `409` dön ya da bekle.
- Aynı key farklı gövdeyle geldi: `request_hash` uyuşmaz, `422` dön.

### Retry’ı tek katmanda yap

Client, gateway ve servis üçer kez denerse en alttaki servis 3 × 3 × 3 = 27 istek görür. Retry’ı tek katmana koy. Ölçek büyüyünce circuit breaker ya da retry bütçesi (isteklerin en çok yüzde 10’u retry olabilir gibi) ekle.

## Aklında kalsın

- Timeout belirsizdir, başarısızlık değildir.
- Key işlem başına üretilir, deneme başına değil.
- Exponential backoff ve full jitter dalgayı dağıtır.
- Yalnız ağ hatası, 408, 429 ve 5xx denenir.
- `fetch` HTTP hatasında reject etmez.

## Tuzaklar

- Her denemede yeni key üretmek. Korumayı tamamen kapatır.
- Aynı siparişte bilinçli ikinci ödeme gerekiyorsa key’i yalnız `orderId`’den türetmek. O zaman ödeme denemesinin kendi id’sini kullan.

## Devamı sorulabilir

- PostgreSQL ile idempotency key tablosunda eski kayıtları ne zaman silersin?
- Circuit breaker’ın durumları neler?
