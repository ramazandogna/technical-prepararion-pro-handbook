---
id: be-arch-tracing
baslik: Trace id ve span id, bir isteği servisler arasında nasıl izler?
soru_en: What is distributed tracing? How do trace ids and span ids work across services and message queues?
konu: devops
zorluk: orta
onem: ek
tur: kavram
dakika: 6
etiketler: ["tracing","opentelemetry","w3c-trace-context","kafka","observability"]
kaynaklar: ["sbe:be-arch-tracing"]
ilgili: ["ops-logs-metrics-traces","be-api-observability","be-ops-logging"]
sahip: w6
---
## Soru

Ödeme isteği dört servisten geçiyor ve 3 saniye sürüyor. Zamanın nerede geçtiğini distributed tracing ile nasıl bulursun? Trace id ile span id farkı ne, Kafka’dan geçen mesajda iz neden kopar?

## İpuçları

1. Dört servisin log’undaki satırların aynı isteğe ait olduğunu ne söyler?
2. Her adımın başlangıcını, süresini ve kimin çağırdığını kaydetsen nasıl bir şekil çıkar?
3. HTTP’de id header ile taşınır. Kuyruktaki mesajda nereye konur?

## Kısa cevap

İlk servis bir trace id üretir ve `traceparent` header’ıyla sonrakine geçirir; her adım kendi span id’sini açar ve ebeveynini kaydeder. Toplanan span’ler zaman çizelgesi olarak çizilir. ==Trace id isteğin, span id tek bir adımın kimliğidir.==

## Cevap

### Zaman çizelgesi

```text
trace 4bf92f35...                                0 ms                    3.000 ms
POST /checkout            [==============================================]
  sipariş: doğrula        [=]
  stok: GET /stock          [==]
  ödeme: POST /charge          [=====================================]   2.600 ms
    banka API çağrısı            [==================================]    2.550 ms
  sipariş: INSERT                                                     [=]
```

Tek bakışta sorun banka çağrısında. Log’la aynı sonuca ulaşmak dört serviste arama gerektirirdi.

### Taşıma

W3C Trace Context standardı:

```text
traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
             |  trace id (32 hex)                span id (16 hex)  örneklendi mi
             sürüm
```

Her servis gelen trace id’yi korur, kendi span id’sini üretir, gelen span id’yi `parent` yazar.

### Kurulum

OpenTelemetry otomatik enstrümantasyonu HTTP, veritabanı ve kuyruk çağrılarına kod yazmadan span ekler:

```bash
# Node.js
OTEL_SERVICE_NAME=checkout \
OTEL_EXPORTER_OTLP_ENDPOINT=http://otel-collector:4318 \
node --require @opentelemetry/auto-instrumentations-node/register dist/main.js

# Java
java -javaagent:opentelemetry-javaagent.jar -Dotel.service.name=checkout -jar app.jar
```

Veri OpenTelemetry Collector’a, oradan Jaeger, Tempo ya da bir SaaS’a gider. İş açısından anlamlı adımı elle ekle:

```ts
import { trace, SpanStatusCode } from '@opentelemetry/api'
const tracer = trace.getTracer('checkout')

await tracer.startActiveSpan('apply-discounts', async (span) => {
  try {
    span.setAttribute('cart.items', cart.items.length)
    await applyDiscounts(cart)
  } catch (err) {
    span.recordException(err as Error)
    span.setStatus({ code: SpanStatusCode.ERROR })
    throw err
  } finally {
    span.end()
  }
})
```

### İz nerede kopar?

- **Kuyruk ve Kafka**: bağlam HTTP header’ıyla gelmez. `traceparent` mesaj header’ına yazılmalı, tüketici oradan okumalı. Birçok kütüphane eklentisi bunu yapar, özel kuyrukta sen yaparsın.
- **Outbox**: olay tabloya yazıldığında bağlam da kolon olarak saklanmalı, yoksa relay yeni bir iz başlatır.
- **Java’da `@Async` ve thread pool**: bağlam thread’e bağlıdır, yeni thread’e taşınması gerekir.
- **Aradaki proxy** header’ı düşürüyorsa zincir orada biter.

### Log ile bağla

Log satırına `trace_id` ekle. Trace’te kırmızı span’i görür, aynı id ile o isteğin log’larını açarsın.

### Örnekleme

Her isteği saklamak pahalıdır. **Head sampling** kararı başta verir, ucuzdur ama hatalı isteği kaçırabilir. **Tail sampling** iz bitince karar verir: hatalı ve yavaş olanları tutar, Collector’da bellek ister.

## Aklında kalsın

- Trace = istek, span = adım.
- `traceparent` ile taşınır.
- Asenkron sınırda bağlamı elle kontrol et.
- Trace id’yi log’a yaz.

## Tuzaklar

- Span adına `/orders/42` yazmak. Binlerce farklı ad oluşur, `/orders/:id` kullan.
- Span özelliğine kart numarası ya da token koymak.

## Devamı sorulabilir

- İsteklerin yüzde 1’ini örneklerken nadir bir hatayı nasıl yakalarsın?
- İki servisin saati 200 ms farklıysa çizelge nasıl görünür?
