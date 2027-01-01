---
id: be-api-observability
baslik: Metrik, log ve trace’i nasıl kurarsın? Hangi metrik alarm üretmeli?
soru_en: How do you set up metrics, logs and traces for a service, and which metrics should trigger alerts?
konu: backend
zorluk: orta
onem: iyi
tur: kavram
dakika: 7
etiketler: ["observability","prometheus","grafana","opentelemetry","micrometer","spring"]
kaynaklar: ["sbe:be-api-observability"]
ilgili: ["be-ops-logging","db-connection-pooling"]
sahip: w5
---
## Soru

Yeni bir Spring Boot servisi üretime çıkıyor. Metrik, log ve trace’i nasıl kurarsın? Hangi değerlere alarm koyarsın?

## İpuçları

1. Üç farklı soru var: bir sorun var mı, nerede, neden?
2. Ortalama yanıt süresi 120 ms ama her yüz kullanıcıdan biri 4 saniye bekliyor. Hangi ölçüm bunu gösterir?
3. CPU yüzde 90 ama kullanıcı etkilenmiyor. Gece uyanmak gerekir mi?

## Kısa cevap

Metrik sorun olduğunu, trace nerede olduğunu, log nedenini gösterir. Spring Boot’ta Actuator ve Micrometer metrikleri Prometheus’a, trace’leri OpenTelemetry ile bir toplayıcıya yollar. ==Alarmı kullanıcının hissettiği şeye koyarım: hata oranı ve p95, p99 gecikme.==

## Cevap

### Üç veri türü

| Tür | Cevapladığı soru | Örnek |
|---|---|---|
| Metrik | Sorun var mı, ne kadar? | 5xx oranı yüzde 3 |
| Trace | Süre nerede geçti? | 2 saniyenin 1,8’i kargo servisinde |
| Log | O anda ne oldu? | `connection pool exhausted` |

Akış şöyle işler: alarm gelir, metrikten zamanı bulursun, o aralıktan yavaş bir trace açarsın, trace id ile loglara gidersin.

### Kurulum

```text
uygulama: Actuator + Micrometer
  -> /actuator/prometheus  <- Prometheus çeker -> Grafana, alarm
  -> OTLP -> OpenTelemetry Collector -> Tempo, Jaeger...
  -> JSON log -> Loki, Elasticsearch
```

```yaml
# Spring Boot 4: spring-boot-starter-opentelemetry ve micrometer-registry-prometheus
management:
  endpoints:
    web:
      exposure:
        include: health, prometheus
  tracing:
    sampling:
      probability: 0.1     # varsayılan da yüzde 10
```

Spring Cloud Sleuth, Spring Boot 3 ile desteklenmez. Yerini Micrometer Tracing aldı. Observation API ile tek ölçüm noktasından hem metrik hem trace üretirsin:

```java
return Observation.createNotStarted("order.place", registry)
    .lowCardinalityKeyValue("channel", cmd.channel())
    .observe(() -> orderService.place(cmd));
```

Etiket değerleri az sayıda olmalı. ==`userId`’yi metrik etiketi yaparsan her kullanıcı ayrı bir zaman serisi olur ve Prometheus şişer.== Onu trace’e ya da loga koy.

### Ne izlenir?

- **RED**, servisler için: istek sayısı (Rate), hata (Errors), süre (Duration).
- **USE**, kaynaklar için: kullanım (Utilization), doygunluk (Saturation), hata (Errors). Bağlantı havuzunda bekleyen istek sayısı doygunluktur.
- JVM’de heap, GC duraklaması, thread sayısı.

Ortalama yerine yüzdelik kullan. p99 = 4 sn, yüz istekten birinin 4 saniyeden uzun sürdüğünü söyler. Farklı sunucuların p99 değerlerinin ortalamasını alma. Histogram topla, yüzdeliği ondan hesapla.

### Alarm

SLO, hedefindir: “isteklerin yüzde 99,9’u 300 ms altında”. Kalan yüzde 0,1 hata bütçendir. Bütçe hızlı tükeniyorsa alarm çalar.

CPU, bellek ya da kuyruk uzunluğu panelde dursun. Tek başlarına kimseyi uyandırmasın. Disk dolması gibi önceden bilinen sonlar istisnadır. Her alarmın yanında ne yapılacağı yazsın.

## Aklında kalsın

- Metrik var mı, trace nerede, log neden.
- p95 ve p99, ortalama değil.
- Alarm kullanıcı etkisine bağlı.
- Yüksek çeşitlilikte etiket kullanma.

## Tuzaklar

- Her metriğe alarm koyup hepsini görmezden gelmek.
- Actuator uçlarını internete açmak.

## Devamı sorulabilir

- Trace örnekleme yüzde 10’sa nadir bir hatayı nasıl yakalarsın?
- Kuyruk üzerinden geçen bir isteğin trace’i nasıl sürer?
