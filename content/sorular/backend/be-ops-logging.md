---
id: be-ops-logging
baslik: Üretimde iyi log nasıl yazılır? Correlation id neden gerekir?
soru_en: How do you log well in production? Why do log levels, structured logging and correlation ids matter?
konu: backend
zorluk: kolay
onem: iyi
tur: kavram
dakika: 5
etiketler: ["log","structured-logging","correlation-id","slf4j","spring"]
kaynaklar: ["sbe:be-ops-logging"]
ilgili: ["be-api-observability","be-rt-nest-lifecycle-scopes-mcq"]
sahip: w5
---
## Soru

Müşteri “dün 14:05’te ödemem başarısız oldu” diyor. Loglardan o isteği bulabilmek için logu nasıl yazarsın? Seviyeler, structured logging ve correlation id ne işe yarar?

## İpuçları

1. Düz metin içinde “orderId=42” aramak mı kolay, `orderId` adlı bir alanda aramak mı?
2. İstek üç servisten geçtiyse satırları birbirine ne bağlar?
3. Gece seni uyandırması gereken olay hangi seviyede olmalı?

## Kısa cevap

Logu JSON alanlarıyla yazarım, her satıra isteğin trace id’sini ve iş kimliklerini eklerim. INFO iş olaylarını, WARN tolere edilen sorunları, ERROR müdahale isteyenleri taşır. ==Trace id olmadan dağıtık sistemde bir isteği uçtan uca izleyemezsin.==

## Cevap

### Seviyeler

| Seviye | Ne zaman |
|---|---|
| `TRACE`, `DEBUG` | Geliştirme ve kısa süreli inceleme |
| `INFO` | Önemli iş olayı: sipariş alındı |
| `WARN` | Beklenmedik ama atlatıldı: ikinci denemede başarılı |
| `ERROR` | İş başarısız, birinin bakması gerekiyor |

Kullanıcının yanlış şifre girmesi `ERROR` değildir. Her şey `ERROR` olursa alarm anlamını yitirir.

### Yazım

```java
log.info("order placed orderId={} userId={} total={}", order.getId(), userId, total);

log.error("payment failed orderId={}", orderId, ex);   // exception en sonda: stack trace basılır
```

Parametreli yazım, seviye kapalıyken metni birleştirmez. `ex.getMessage()` yazarsan stack trace kaybolur.

Hatayı hem loglayıp hem yeniden fırlatma. Aynı hata üç katmanda üç kez görünür.

### Structured logging

Spring Boot 3.4 ve sonrasında tek ayar:

```text
logging.structured.format.console=ecs
```

Her satır JSON olur ve log sistemi (Elasticsearch, Loki, CloudWatch) alanlara göre arar:

```json
{
  "@timestamp": "2027-01-01T14:05:12Z",
  "log.level": "ERROR",
  "message": "payment failed",
  "orderId": "42",
  "traceId": "803b448a0489f84084905d3093480352"
}
```

Değeri ayrı alan yapmak için SLF4J’in akıcı API’sini kullan: `log.atError().addKeyValue("orderId", id).setCause(ex).log("payment failed")`.

### Correlation id

```text
istemci -> gateway -> sipariş -> ödeme
           traceparent header'ı her çağrıda taşınır
```

MDC, thread’e bağlı log bağlamıdır. Oraya konan değer o isteğin bütün satırlarına eklenir. Micrometer Tracing kullanıyorsan Spring Boot trace id’yi kendisi ekler.

Elle koyuyorsan istek sonunda temizle. Thread havuza döner ve sonraki isteğe yanlış id taşır. Yeni thread’e ve kuyruk mesajına id’yi ayrıca aktarman gerekir. Node’da aynı işi `AsyncLocalStorage` ve `pino` yapar.

İd’yi yanıt header’ında da dön. Destek ekibi kullanıcıdan onu ister.

### Neyi loglama?

==Şifre, token, kart numarası ve kişisel veri loga girmez.== İstek gövdesini olduğu gibi loglamak en sık sızıntı yoludur. Kullanıcı metnindeki satır sonlarını temizle, sahte log satırı yazılmasın. JSON biçimi bunu zaten kaçışlar.

Çalışan sistemde seviyeyi Actuator ile değiştirebilirsin: `POST /actuator/loggers/com.acme.payment`. Bu ucu dışarıya açma.

## Aklında kalsın

- Metin değil alan logla.
- Her satırda trace id.
- `ERROR` yalnızca müdahale isteyen için.
- Exception son parametre, gizli veri asla.

## Tuzaklar

- `System.out.println` ile loglamak.
- Aynı hatayı her katmanda loglamak.
- Yoğun döngüde INFO yazıp faturayı büyütmek.

## Devamı sorulabilir

- Log maliyeti çok arttı. Neyi kısarsın?
- Trace id’yi Kafka mesajıyla nasıl taşırsın?
