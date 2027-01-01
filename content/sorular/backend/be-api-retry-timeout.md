---
id: be-api-retry-timeout
baslik: Dış servis çağrısında timeout ve retry’ı nasıl ayarlarsın? Retry ne zaman zarar verir?
soru_en: How do you configure timeouts, retries and backoff for external calls, and when do retries make things worse?
konu: backend
zorluk: orta
onem: sart
tur: tasarim
dakika: 7
etiketler: ["timeout","retry","backoff","circuit-breaker","spring"]
kaynaklar: ["sbe:be-api-retry-timeout","repo:software-engineering-roadmap/gates/04-networking.md"]
ilgili: ["be-api-idempotency","be-api-status-codes","net-timeouts-keepalive"]
sahip: w5
---
## Soru

Ödeme, kargo ya da başka bir dış servisi çağırıyorsun. Timeout, retry ve backoff’u (denemeler arası bekleme) nasıl ayarlarsın? Yeniden denemek ne zaman işleri kötüleştirir?

## İpuçları

1. Timeout vermezsen ve karşı taraf susarsa, çağrıyı yapan thread ne kadar bekler?
2. 400 alan isteği tekrar göndermek bir şey değiştirir mi? 503 alanı?
3. Bin istemci aynı anda hata alıp tam bir saniye sonra hep birlikte tekrar denerse ne olur?
4. Üç katmanın her biri üçer kez denerse en alttaki servise kaç istek gider?

## Kısa cevap

Her çağrıya bağlantı ve okuma timeout’u veririm. Yalnızca geçici hatalarda ve idempotent işlemlerde, artan ve rastgeleleştirilmiş beklemeyle, az sayıda denerim. ==Retry zaten zorlanan servise daha çok yük bindirir ve idempotent olmayan işlemi tekrarlar.==

## Cevap

### Timeout

- **Connect timeout:** Bağlantı kurulana kadar. Kısa tut, örneğin 1 sn.
- **Read timeout:** Yanıt beklerken. Karşı servisin normal p99 süresine göre ver.
- **Toplam süre:** Bütün denemeleri kapsayan bütçe.

Kullanıcı 2 saniye bekliyorsa üç kez 3 saniye denemek anlamsızdır. ==Denemelerin ve beklemelerin toplamı, üst isteğin bütçesine sığmalı.==

Spring Boot 4’te bütün istemcilere birden verilir:

```yaml
spring:
  http:
    clients:
      connect-timeout: 1s
      read-timeout: 2s
```

### Neyi tekrar denersin?

| Durum | Dene |
|---|---|
| Bağlantı kurulamadı, 502, 503, 504 | Evet, işlem idempotent ise |
| 429 | Evet, `Retry-After` kadar bekleyip |
| Yanıt zaman aşımı | Dikkat: işlem yapılmış olabilir |
| 400, 401, 403, 404, 422 | Hayır, sonuç değişmez |

`POST` için önce idempotency key gerekir. Yoksa ikinci ödeme oluşabilir.

### Backoff ve jitter

Bekleme her denemede katlanır: 200 ms, 400 ms, 800 ms. Jitter bu süreye rastgelelik ekler. Yoksa aynı anda hata alan istemciler aynı anda geri gelir.

```ts
async function withRetry<T>(fn: () => Promise<T>, isTransient: (e: unknown) => boolean, max = 3) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn()
    } catch (e) {
      if (attempt >= max || !isTransient(e)) throw e
      const cap = Math.min(5000, 200 * 2 ** (attempt - 1))
      await new Promise((r) => setTimeout(r, Math.random() * cap)) // full jitter
    }
  }
}
```

Spring Framework 7’de retry çekirdeğe girdi, ek kütüphane gerekmez:

```java
@Configuration
@EnableResilientMethods
class ResilienceConfig {}

@Retryable(includes = ResourceAccessException.class,
           maxRetries = 2, delay = 200, multiplier = 2, jitter = 100)
public Quote quote(QuoteRequest req) {
  return client.post().uri("/quotes").body(req).retrieve().body(Quote.class);
}
```

`maxRetries = 2`, toplam 3 çağrı demektir. Daha eski sürümlerde ya da circuit breaker gerektiğinde Resilience4j kullanılır.

### Retry nasıl zarar verir?

- **Çarpan etkisi:** Üç katman üçer kez denerse alttaki servis 3 x 3 x 3 = 27 istek görür. Retry’ı tek katmanda yap.
- **Retry storm:** Yavaşlayan servise daha çok istek gider, toparlanamaz.
- **Çift işlem:** İlk istek yapılmış, yalnızca yanıt kaybolmuştur.

### Circuit breaker

Hata oranı eşiği geçince devre açılır ve çağrılar hemen hata verir. Bir süre sonra az sayıda deneme isteği geçer, başarılıysa devre kapanır. Karşı servis nefes alır, senin thread’lerin de boşa beklemez.

Devre açıkken ne göstereceğine karar ver: son bilinen değer, boş öneri listesi ya da açık bir hata.

## Aklında kalsın

- Timeout’suz dış çağrı yazma.
- Yalnızca geçici hata ve idempotent işlem.
- Üstel bekleme ve jitter birlikte.
- Retry tek katmanda, toplam bütçe içinde.

## Tuzaklar

- Bütün hataları aynı şekilde yeniden denemek.
- Timeout’u uzatarak yavaşlığı gizlemek.

## Devamı sorulabilir

- Circuit breaker eşiklerini neye göre seçersin?
- Zaman aşımına uğrayan ödemenin yapılıp yapılmadığını nasıl öğrenirsin?
