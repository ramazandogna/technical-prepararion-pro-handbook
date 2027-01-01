---
id: sd-webhook-delivery
baslik: Müşterilere webhook gönderen bir sistem tasarla
soru_en: Design outgoing webhooks for a SaaS: about 20M events per day, with many slow or failing customer endpoints. How do customers trust that a request came from you?
konu: sistem-tasarimi
zorluk: zor
onem: iyi
tur: tasarim
dakika: 35
etiketler: ["webhook","queue","hmac","ssrf","retry","multi-tenant"]
kaynaklar: ["ios:sd-webhook-delivery"]
ilgili: ["be-int-webhook-receiver","sec-webhook-signature","sec-ssrf","sd-retries-idempotency"]
sahip: w6
---
## Soru

Müşteriler HTTPS adresi kaydedip olay türlerine abone oluyor (`invoice.paid`, `scan.completed`), platformun bu adreslere POST atıyor. Günde yaklaşık **20 milyon olay** var ve birçok müşteri adresi yavaş, kararsız ya da günlerce kapalı. Teslim sistemini tasarla. Müşteri isteğin gerçekten senden geldiğini nasıl anlar?

## İpuçları

1. “Olay oldu” ile “X adresine ulaştı” iki ayrı gerçek. Olayı kaybetmeden nasıl yakalarsın?
2. Bir adres her istekte zaman aşımına uğruyor. Diğer müşterileri nasıl korursun?
3. Retry yüzünden olay iki kez ve sırasız gidebilir. Müşteriye bununla baş etmesi için ne verirsin?
4. Müşteri adres olarak `http://169.254.169.254/` yazarsa ne olur?

## Kısa cevap

Olay outbox ile yakalanır, her (olay, adres) çifti için ayrı teslim job’ı açılır ve adres başına eşzamanlılık sınırı konur. İstek HMAC ile imzalanır, başarısız teslim jitter’lı artan aralıklarla günlerce denenir. ==Bir müşterinin yavaş adresi yalnız o müşteriyi yavaşlatmalıdır.==

## Cevap

### Gereksinim

- Fonksiyonel: adres kaydı, olay seçimi, imza, retry, teslim kaydı, yeniden gönderme, test düğmesi, secret değiştirme.
- Fonksiyonel olmayan: en az bir kez teslim, müşteriler arası adalet, sağlıklı adrese saniyeler içinde ulaşma, güvenlik.

### Kaba hesap

```text
20M olay/gün          ≈ 230/sn, tepe ~2.000/sn
x 1,5 abone adres     = 30M teslim/gün
kayıt 30M x ~500 B    ≈ 15 GB/gün  -> 30 gün sakla, günlere böl
```

### Müşteriyle sözleşme

```text
POST https://customer.example.com/hooks
webhook-id: evt_01J9ZK...               her denemede aynı, tekilleştirme anahtarı
webhook-timestamp: 1798761600
webhook-signature: v1,K5oZfzN95Z9UVu1EsfQmfVNQhnkZ2pj9o9NDN/H/pI4=

{ "type": "invoice.paid", "timestamp": "...", "data": { "id": "inv_42", "version": 7 } }
```

Bu header’lar Standard Webhooks belirtimindendir. İmza:

```ts
import { createHmac } from 'node:crypto'

function sign(secret: string, id: string, timestamp: number, body: string) {
  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64')
  const mac = createHmac('sha256', key).update(`${id}.${timestamp}.${body}`).digest('base64')
  return `v1,${mac}`
}
```

- Süresinde gelen her 2xx başarıdır, gerisi yeniden denenir. Müşteri hemen cevap verip işi sonra yapmalı.
- ==Zaman damgası da imzalanır; alıcı 5 dakikadan eski isteği reddederek replay saldırısını keser.==
- **Sıra garantisi yok.** Gövdeye `version` koy, müşteri eskiyi atlasın. Ya da yalnız “42 değişti” de, güncel halini API’den çeksin.

### Veri modeli

```sql
CREATE TABLE deliveries (
  event_id        uuid   NOT NULL,
  endpoint_id     bigint NOT NULL,
  status          text   NOT NULL DEFAULT 'pending',
  attempts        int    NOT NULL DEFAULT 0,
  next_attempt_at timestamptz,
  PRIMARY KEY (event_id, endpoint_id)
);
-- delivery_attempts(event_id, endpoint_id, status_code, duration_ms, error, at): müşterinin gördüğü kayıt
```

### Mimari

```text
servis [iş verisi + outbox] -> relay -> fan-out worker
                                          | her (olay, adres) için bir job
                                          v
                 adres kuyrukları: A [..]  B [........]  C [.]
                                          v
                 teslim worker: DNS çöz -> IP kontrol -> POST (timeout) -> kayıt
                       başarısız -> 1 dk, 5 dk, 30 dk, 2 sa ... ~3 gün, jitter ile
                       hâlâ başarısız -> adresi kapat, müşteriye mail
```

### Derinleşme

**İzolasyon.** Ortak kuyrukta asılı kalan birkaç adres bütün worker’ları tutar (head-of-line blocking). Adres başına en çok birkaç eşzamanlı istek ver, yavaş adresleri ayrı bir şeride al. Arka arkaya N hatadan sonra adresi beklet, arada bir yokla (circuit breaker).

**Timeout.** Standard Webhooks 15-30 saniye önerir. Kısa süre worker’ı korur ama yavaş müşteriyi gereksiz retry’a iter. İzolasyon varsa uzun süre zarar vermez.

**SSRF.** Müşterinin yazdığı adrese **senin sunucun** istek atar. Her denemede DNS’i çöz, özel ve metadata IP’lerini (`10.0.0.0/8`, `127.0.0.0/8`, `169.254.169.254`, IPv6 karşılıkları) engelle ve **kontrol ettiğin IP’ye** bağlan. Kontrolden sonra yeniden çözersen DNS rebinding ile atlatılır. Redirect izleme, cevap boyutunu sınırla, gönderenleri iç ağa erişimi olmayan bir bölümde çalıştır.

**Secret değişimi.** İki secret bir süre birlikte geçerlidir. Header’da iki imza boşlukla ayrılarak gider, müşteri hazır olduğunda yenisine geçer.

### Hata senaryoları

| Ne bozuldu | Ne olur |
|---|---|
| Worker, POST’tan sonra kayıttan önce çöktü | Olay ikinci kez gider, `webhook-id` aynı |
| Müşteri 3 gün kapalı | Adres kapanır, olaylar saklanır, panelden yeniden gönderilir |
| Toplu yeniden gönderme | Canlı trafikten ayrı, düşük öncelikli kuyruk |

### Ödünleşimler

- Dolu gövde kullanışlı, ince gövde güncel ve daha az veri sızdırır.
- Katı sıra isteyen müşteriye adresinde seri teslim ver. Bedeli: takılan tek olay arkasındakileri bekletir.

## Aklında kalsın

- Olay yakalama ile teslim ayrı.
- Adres başına sınır ve devre kesici.
- İmza: id + zaman + gövde.
- SSRF kontrolü her denemede, bağlanılan IP üzerinde.
- Teslim kaydı ve yeniden gönderme ürünün parçası.

## Tuzaklar

- Webhook’u API isteği içinde senkron göndermek.
- Sıra ya da tam bir kez teslim sözü vermek.

## Devamı sorulabilir

- Müşteri geçen salının bütün olaylarını yeniden isterse ne yaparsın?
- Tek müşteri için nesne bazında sırayı nasıl garanti edersin?
