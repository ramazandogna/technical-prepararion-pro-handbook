# Kapı 10 — Ana projeyi üretim seviyesine çıkarmak

> Durum: ☐ açık · Kanıt: ana projenin reposunda `README` + `ARCHITECTURE` + `DECISIONS` + `LOAD_TEST` + `FAILURE_MODES` · Faz: Sistem nasıl büyür

## Amaç

Yeni bir tutorial projesi değil. Mevcut projeni kanıt haline getirmek.
Seni senior gösterecek olan tek şey bu.

## Neden bu kapı

Diğer kapılar bilgi üretir; bu kapı **kanıt** üretir. Mülakatta "event loop'u
bilirim" cümlesi ile ekran paylaşıp "şu commit'te blocking endpoint'i worker'a
taşıdım, p99 şu kadardan şu kadara indi, ölçümü şurada" cümlesi arasındaki fark
işe alım kararını değiştirir.

Bu kapı diğerlerinden sonra gelmez — **onlarla birlikte yürür**. Her kapıda
öğrendiğini buraya uygularsın. Sonda sadece toparlarsın.

## Sürümler

Her sürüm bir önceki üzerine biner. Sıra atlanmaz.

### V1 — Temel mimari çalışır durumda
Next.js → NestJS → PostgreSQL → Redis → BullMQ → Workers zinciri stabil.
Docker Compose ile tek komutla ayağa kalkar, README'de anlatılır.

### V2 — Worker ayrıştırma
Worker'lar API sürecinden ayrılır, kendi container'ında çalışır.
Yatay ölçeklenebilir: `docker compose up --scale worker=5` çalışmalı.
Ölç: worker sayısı → throughput eğrisi. Doğrusal mı? Değilse darboğaz nerede?

### V3 — Kafka kararı
Kafka'ya geç **veya geçme** — ama kararı `DECISIONS.md`'de savun.
"Gerekli değil" cevabı da tam bir cevaptır ve savunulabiliyorsa daha değerlidir.
Geçersen: BullMQ'nun çözemediği hangi somut problem Kafka'yı gerektirdi?

### V4 — Hata enjeksiyonu
Şunları **bilerek** üret ve her birinde sistemin ne yaptığını belgele:
worker crash, PostgreSQL down, Redis down, Kafka consumer crash, network timeout,
tekrarlanan mesaj, kısmi başarısızlık (iş yarısında kaldı).

Her senaryo için: ne kaybettim, ne kurtardım, kullanıcı ne gördü, kendiliğinden
toparlandı mı, ne kadar sürede.

### V5 — Yük testi
100 / 1.000 / 10.000 / 100.000 job. Her seviyede ölç: throughput, latency (p50/p95/p99),
CPU, bellek, kuyruk derinliği, veritabanı yükü, hata oranı.
Kırılma noktasını bul ve **neden orası olduğunu** açıkla.

### V6 — Gözlemlenebilirlik
Yapılandırılmış log (correlation ID ile), metrikler (Prometheus formatı),
tracing (OpenTelemetry), hata takibi, kuyruk ve worker metrikleri, request latency.
Ölçüt: V4'teki hataları **grafiklere bakarak** teşhis edebiliyor musun?

### V7 — Dokümantasyon
`README.md` · `ARCHITECTURE.md` · `DECISIONS.md` · `LOAD_TEST.md` · `FAILURE_MODES.md`

Her önemli karar: **problem → alternatifler → karar → neden**.
(Şablon: [`evidence/_DECISION_TEMPLATE.md`](../evidence/_DECISION_TEMPLATE.md))

## Görevler

- [ ] V1 — Next.js / NestJS / PostgreSQL / Redis / BullMQ zinciri stabil çalışsın.
- [ ] V2 — Worker'ları API'den ayır, yatay ölçeklenebilir hale getir.
- [ ] V3 — Gerekliyse Kafka'ya geç ve neden gerekli olduğunu dokümanda savun; gerekli değilse gerekmediğini savun.
- [ ] V4 — Hata enjeksiyonu: worker crash, PostgreSQL down, Redis down, network timeout, tekrarlanan mesaj, kısmi başarısızlık. Her birinde sistemin ne yaptığını belgele.
- [ ] V5 — Yük testi: 100 / 1.000 / 10.000 / 100.000 job. throughput, latency, CPU, bellek, kuyruk derinliği, hata oranı ölç.
- [ ] V6 — Gözlemlenebilirlik: yapılandırılmış log, metrik, tracing, hata takibi, kuyruk ve worker metrikleri.
- [ ] V7 — Dokümantasyon: README, ARCHITECTURE, DECISIONS, LOAD_TEST, FAILURE_MODES.
- [ ] Her önemli kararı problem → alternatifler → karar → neden formatında yaz.

## Hata enjeksiyonu nasıl yapılır

<!-- Sıra geldiğinde genişletilecek. -->

| Senaryo | Nasıl üretilir |
| --- | --- |
| Worker crash | `docker kill -s KILL <worker>` iş ortasındayken |
| PostgreSQL down | `docker stop postgres`, 30 sn sonra `start` |
| Redis down | `docker stop redis` — kuyruk ne oldu, job'lar kayboldu mu? |
| Network timeout | `iptables -A INPUT -p tcp --dport 5432 -j DROP` veya [toxiproxy](https://github.com/Shopify/toxiproxy) |
| Yavaş ağ | toxiproxy latency toxic |
| Tekrarlanan mesaj | aynı job'ı iki kez enqueue et |
| Kısmi başarısızlık | iş akışının ortasında hata fırlat (yan etki sonrası, commit öncesi) |
| Disk dolu | küçük bir volume ile sınırla |

`FAILURE_MODES.md` formatı:

```markdown
### Senaryo: <ad>
**Nasıl ürettim:** komut
**Ne oldu:** gözlem (log/metrik alıntısı)
**Kullanıcı ne gördü:** hata mı, gecikme mi, hiçbir şey mi
**Veri kaybı:** var/yok — nasıl doğruladım
**Toparlanma:** otomatik/manuel, ne kadar sürede
**Düzeltme:** ne değiştirdim (veya neden kabul edilebilir buldum)
```

## Kanıt dosyası

Bu kapının kanıtı ana projenin **kendi reposunda** durur. Buradan sadece link ver:
`evidence/` içine kısa bir `MAIN_PROJECT.md` koy ve beş dosyaya link at.

Mülakatta ekran paylaşıp üzerinden konuşacağın şey o repo. CV'deki satır değil,
bu dosyalar seni senior yapar.

## Kapıyı geçme ölçütü

Projeni "ne yaptım" diye değil, "hangi kısıt altında hangi kararı verdim ve ne
ölçtüm" diye anlatıyorsun.

Somut kontrol: `LOAD_TEST.md` içinde kırılma noktası ve sebebi yazılı;
`FAILURE_MODES.md` içinde en az 6 senaryo ölçülmüş; `DECISIONS.md` içinde
en az 5 ADR var ve her birinde elenen alternatifler yazılı.

## Kaynaklar

- [The Twelve-Factor App](https://12factor.net/) — yapılandırma, log, süreç modeli için hâlâ geçerli çerçeve.
- [OpenTelemetry — JS](https://opentelemetry.io/docs/languages/js/) · [Prometheus — instrumentation best practices](https://prometheus.io/docs/practices/instrumentation/)
- [Google SRE Book](https://sre.google/sre-book/table-of-contents/) — özellikle *Monitoring Distributed Systems* (four golden signals).
- [toxiproxy](https://github.com/Shopify/toxiproxy) — ağ hatası enjeksiyonu.
- [k6](https://grafana.com/docs/k6/latest/) — yük testi senaryoları.
- [Architecture Decision Records](https://adr.github.io/)
- [Chaos Engineering principles](https://principlesofchaos.org/)
