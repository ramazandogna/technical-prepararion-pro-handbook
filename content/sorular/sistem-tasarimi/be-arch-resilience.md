---
id: be-arch-resilience
baslik: Bir servis yavaşlayınca bütün sistemin çökmesini nasıl önlersin?
soru_en: Explain timeout, retry, circuit breaker, bulkhead and fallback. How do they prevent a cascading failure?
konu: sistem-tasarimi
zorluk: orta
onem: sart
tur: kavram
dakika: 8
etiketler: ["circuit-breaker","retry","timeout","bulkhead","resilience4j","spring"]
kaynaklar: ["sbe:be-arch-resilience"]
ilgili: ["sd-retries-idempotency","be-api-retry-timeout","be-arch-fallacies","hata-enjeksiyonu"]
sahip: w6
---
## Soru

Öneri servisi yavaşladı ve ödeme sayfası da dahil bütün site cevap vermez oldu. Nasıl oldu? Timeout, retry, circuit breaker, bulkhead ve fallback desenlerinin her biri bu zincirin neresini keser?

## İpuçları

1. Ürün sayfası öneri servisini 30 saniye beklerse o sırada hangi kaynak tutulur?
2. Başarısız çağrıyı hemen yeniden denemek, zaten zorlanan servise ne yapar?
3. Son 20 çağrının 15’i hata verdiyse 21. çağrıyı yapmanın anlamı var mı?
4. Öneri gelmezse sayfada ne gösterebilirsin?

## Kısa cevap

Yavaş bağımlılık thread’leri ve bağlantıları tutar, havuz biter, ilgisiz istekler de bekler. Timeout beklemeyi, bulkhead kaynak payını, circuit breaker boşuna yapılan çağrıyı sınırlar; fallback azaltılmış ama çalışan cevap verir. ==Yavaş servis, kapalı servisten daha tehlikelidir.==

## Cevap

### Zincirleme çöküş

```text
öneri servisi 30 sn'de cevap veriyor
  -> 200 thread'in hepsi öneri bekliyor
     -> ödeme isteğine thread kalmıyor
        -> health check de cevapsız, instance yeniden başlatılıyor
           -> yük kalan instance'lara biniyor, onlar da doluyor
```

### Beş desen

- **Timeout**: beklemenin üst sınırı. Her dış çağrıda olmalı, çünkü birçok HTTP client’ın varsayılanı çok uzun ya da sınırsızdır. Değeri servisin normal p99’una bakarak seç.
- **Retry**: yalnız geçici hatada, sınırlı sayıda, backoff ve jitter ile. Yazma işleminde idempotency şart.
- **Circuit breaker**: hata oranı eşiği geçince çağrıyı hiç yapmaz.
- **Bulkhead**: bağımlılık başına ayrı eşzamanlılık sınırı. Öneri en çok 10 çağrı tutar, ödeme etkilenmez. Adı gemideki su geçirmez bölmelerden gelir.
- **Fallback**: cache’teki popüler ürünler, varsayılan değer ya da o bölümü gizlemek (graceful degradation).

### Circuit breaker durumları

```text
CLOSED --hata oranı > %50--> OPEN --30 sn sonra--> HALF_OPEN
   ^                          |                        |
   |                   çağrı yapılmaz,            birkaç deneme
   |                   hemen fallback                  |
   +---------------- denemeler başarılı ---------------+
                     başarısızsa yine OPEN
```

OPEN durumunun iki faydası var: senin thread’lerin beklemez, çöken servis toparlanacak nefesi bulur.

### Spring’de Resilience4j

```java
@CircuitBreaker(name = "recommendation", fallbackMethod = "popularItems")
@Bulkhead(name = "recommendation")
@TimeLimiter(name = "recommendation")
public CompletableFuture<List<Item>> recommend(Long userId) {
  return client.fetchRecommendations(userId);
}

private CompletableFuture<List<Item>> popularItems(Long userId, Throwable t) {
  return CompletableFuture.completedFuture(cache.popular());
}
```

```yaml
resilience4j:
  circuitbreaker.instances.recommendation:
    slidingWindowSize: 20
    failureRateThreshold: 50
    slowCallDurationThreshold: 1s
    slowCallRateThreshold: 50
    waitDurationInOpenState: 30s
  bulkhead.instances.recommendation.maxConcurrentCalls: 10
  timelimiter.instances.recommendation.timeoutDuration: 1s
```

`slowCallRateThreshold` önemlidir: servis hata vermeyip yalnız yavaşlasa da devre açılır.

Netflix Hystrix bakım moduna alındı, yeni projede Resilience4j kullanılır. Spring Framework 7 basit ihtiyaçlar için çekirdeğe `@Retryable` ve `@ConcurrencyLimit` ekledi. Circuit breaker için yine ayrı kütüphane gerekir.

### Birlikte nasıl katmanlanır?

Resilience4j anotasyonlarında varsayılan sıra dıştan içe şöyledir:

```text
Retry ( CircuitBreaker ( RateLimiter ( TimeLimiter ( Bulkhead ( çağrı ) ) ) ) )
```

==Timeout her denemeye ayrı uygulanır, toplam süreyi ayrıca hesapla.== Üç deneme ve 1 saniye timeout, kullanıcıyı 3 saniye artı bekleme kadar tutar.

### Fallback’in sınırı

Öneri için eski veri göstermek zararsızdır. Ödeme ya da stok için uydurma varsayılan dönme, açık hata ver. Fallback çalıştığında metrik üret, yoksa bozulma aylarca fark edilmez.

## Aklında kalsın

- Her dış çağrıya timeout.
- Bulkhead: bir bağımlılık bütün havuzu alamaz.
- Circuit breaker: çöken servise vurmayı bırak.
- Fallback yalnız zararsız olduğu yerde.
- Desenleri birlikte ve sıralı düşün.

## Tuzaklar

- Timeout’suz retry. Bekleyen çağrı sayısını artırır.
- Liveness probe’a bağımlılık koyup instance’ları topluca yeniden başlatmak.

## Devamı sorulabilir

- HALF_OPEN durumunda kaç deneme yaparsın, neden az?
- Bu ayarların çalıştığını üretime çıkmadan nasıl sınarsın?
