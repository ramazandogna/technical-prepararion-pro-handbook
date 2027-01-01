---
id: ops-logs-metrics-traces
baslik: Log, metrik ve trace: hangisi neyi söyler, yeni API’de neyle başlarsın?
soru_en: Explain logs, metrics and traces. What is each one good for, and what would you instrument first in a new Node.js API?
konu: devops
zorluk: kolay
onem: iyi
tur: kavram
dakika: 7
etiketler: ["observability","opentelemetry","prometheus","logging","slo","node"]
kaynaklar: ["ios:ops-logs-metrics-traces"]
ilgili: ["be-arch-tracing","be-ops-logging","be-api-observability","yuk-testi-kirilma-noktasi"]
sahip: w6
---
## Soru

Gözlemlenebilirliğin (observability) üç sinyali olan log, metrik ve trace’i karşılaştır. Yeni bir Node.js API’de önce neyi eklersin? Alarmı neye kurarsın?

## İpuçları

1. Biri sorun **olduğunu**, biri **nerede** olduğunu, biri **neden** olduğunu söyler. Eşleştir.
2. Bir kullanıcının isteğine ait satırları 2 milyon satır içinde nasıl bulursun?
3. Uç nokta başına hangi üç sayı sağlığı özetler? (RED)
4. Gece çalan alarm CPU yüzde 85 için mi, kullanıcıların hata alması için mi çalmalı?

## Kısa cevap

Metrik sorunun varlığını, trace yerini, log nedenini gösterir. Önce request id’li yapılandırılmış log ve uç nokta başına istek, hata ve süre metriği eklerim. ==Alarm, makinenin durumuna değil kullanıcının yaşadığı belirtiye kurulur.==

## Cevap

### Üçü birlikte

```text
metrik   /checkout hata oranı %0,2'den %8'e çıktı          -> bir şey bozuk
trace    API 40 ms, stok 35 ms, ödeme çağrısı 5.000 ms     -> ödeme servisinde
log      "ETIMEDOUT pay.example.com traceId=4bf9..."       -> bağlantı kurulamıyor
```

| | Metrik | Trace | Log |
|---|---|---|---|
| Ne | Zaman içinde sayı | Bir isteğin adım adım yolu | Tek olay, bağlamıyla |
| Maliyet | Düşük | Orta, örneklenir | Hacimle artar |
| Güçlü yanı | Alarm, eğilim | Gecikmenin yeri | Kök neden |

Üçünü bağlayan şey ortak **trace id**’dir. Grafikten yavaş trace’e, oradan o isteğin log’una atlarsın.

### Yeni API’de sıra

1. **Yapılandırılmış log.** JSON, seviye, `requestId`, route, süre, status. Parola, token ve kişisel veri maskelenir.

```ts
import pino from 'pino'
import { randomUUID } from 'node:crypto'

const logger = pino({ redact: ['password', 'req.headers.authorization'] })

app.use((req, res, next) => {
  const started = performance.now()
  const log = logger.child({ requestId: req.get('x-request-id') ?? randomUUID() })
  res.on('finish', () => {
    log.info({
      method: req.method,
      route: req.route?.path, // /orders/:id, gerçek id değil
      status: res.statusCode,
      ms: Math.round(performance.now() - started),
    }, 'request')
  })
  next()
})
```

2. **RED metrikleri**: **R**ate (istek/sn), **E**rrors (hata oranı), **D**uration (p50, p95, p99). Yanına doygunluk ekle: event loop lag, bellek, DB pool kullanımı, kuyruk yaşı.
3. **Trace**: OpenTelemetry otomatik enstrümantasyonu HTTP, PostgreSQL ve Redis çağrılarını kod yazmadan yakalar.
4. **Hata takibi**: sürüm etiketiyle (Sentry gibi), hatanın hangi dağıtımla başladığı görünür.

### Neden ortalama değil yüzdelik?

99 istek 50 ms, bir istek 10 saniye sürerse ortalama yaklaşık 150 ms çıkar ve sorun görünmez. p99 yavaş kuyruğu gösterir.

### Alarm ve SLO

SLO, hedeflediğin hizmet düzeyidir: “30 günde isteklerin yüzde 99,9’u 300 ms altında ve başarılı.” Kalan yüzde 0,1 **error budget**’tır. Tam kesinti cinsinden 30 günde yaklaşık 43 dakika eder. Bütçe hızla tükeniyorsa alarm çalar, bütçe bittiyse yeni özellik yerine güvenilirliğe çalışılır.

Her alarm bir eylem istemeli ve runbook’a bağlanmalı. Eylem gerektirmeyen alarm, ekibe alarmı görmezden gelmeyi öğretir.

### Maliyet ve cardinality

Metrik etiketi olarak `userId` ya da tam URL kullanma. ==Her farklı etiket değeri yeni bir zaman serisi açar.== Bir milyon kullanıcı bir milyon seri demektir. Kullanıcı kimliği log’a ve trace’e yazılır. Trace’leri örnekle, hatalı ve yavaş olanları tut, log’a saklama süresi koy.

## Aklında kalsın

- Metrik var mı, trace nerede, log neden.
- Yapılandırılmış log ve request id ilk adım.
- RED ve doygunluk.
- SLO’ya göre alarm.
- Etikette kullanıcı id’si olmaz.

## Tuzaklar

- Her CPU dalgalanmasına alarm kurmak.
- `console.log` ile serbest metin yazıp sonra regex ile aramak.

## Devamı sorulabilir

- BullMQ job’ına geçen bir isteği nasıl izlersin?
- Error budget bittiğinde ekip ne yapar?
