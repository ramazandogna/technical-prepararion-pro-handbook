# Kapı 07 — Redis, kuyruklar ve Kafka

> Durum: ☐ açık · Kanıt: [`evidence/MESSAGING.md`](../evidence/MESSAGING.md) · Faz: Sistem neden böyle davranıyor

## Amaç

Üç aracı ayrı ayrı ezberlemek değil, aynı sistemde hangisinin hangi problemi
çözdüğünü görmek.

## Neden bu kapı

Mimari diyagramlarda en çok "çünkü scalable" gerekçesiyle konan kutular bunlardır.
Bu kapının çıktısı tam olarak o cümlenin panzehiri: her araç için ölçüme dayalı
bir "neden bunu seçtim, alternatifi neydi" cevabı.

## Konu anlatımı

<!-- Sıra bu kapıya geldiğinde doldurulacak. -->

### Redis

- **Ne olduğu** — tek thread'li, bellekte çalışan veri yapısı sunucusu.
  Tek thread olması bir kısıt değil, atomikliğin kaynağı.
- **Veri yapıları** — string, hash, list, set, sorted set, stream, bitmap, HyperLogLog.
  Her birinin doğru kullanım yeri.
- **Cache** — TTL, eviction politikaları (`allkeys-lru`, `volatile-ttl`, `noeviction`),
  `maxmemory`. `noeviction` ile bellek dolunca ne olur?
- **Cache invalidation** — cache-aside, write-through, write-behind. Stale veri ile
  tutarlılık arasındaki takas; **cache stampede** ve çözümü (kilit, jitter'lı TTL).
- **Atomiklik** — `INCR`, `SETNX`, Lua script. Neden "önce oku sonra yaz" bozuk.
- **Distributed lock** — `SET key val NX PX ttl`, sahiplik token'ı, Lua ile güvenli
  bırakma. **Redlock tartışması**: kilit süresi dolduktan sonra iş hâlâ sürüyorsa
  ne olur — bu yüzden dağıtık kilide *doğruluk için* değil, *verimlilik için* güven.
- **Rate limiting** — sabit pencere, kayan pencere, token bucket; Lua ile atomik uygulama.
- **Pub/Sub vs Stream** — Pub/Sub ateşle-unut (abone yoksa mesaj kaybolur),
  Stream kalıcı + consumer group'lu.
- **Kalıcılık** — RDB vs AOF; "Redis düşerse ne kaybederim?"

### Kuyruk (BullMQ)

- **Temel akış** — producer → kuyruk → worker; job state'leri (waiting, active,
  completed, failed, delayed).
- **Retry ve backoff** — kaç deneme, hangi aralık, jitter.
- **Dead letter queue** — tekrar tekrar başarısız olan iş nereye gider,
  kim bakar, nasıl yeniden işlenir.
- **Idempotency** — aynı işin iki kez çalışması kaçınılmazdır (at-least-once).
  Idempotency key, `INSERT ... ON CONFLICT DO NOTHING`, doğal idempotent tasarım.
- **Visibility timeout / stalled job** — worker iş ortasında ölürse iş nasıl
  geri alınır; bu yüzden **her iş en az bir kez, bazen iki kez** çalışır.
- **Job priority ve concurrency** — worker başına eşzamanlılık, rate limiting.
- **Backpressure** — kuyruk derinliği büyüyorsa üretim tüketimden hızlıdır;
  ne zaman worker eklersin, ne zaman üretimi kısarsın.

### Kafka

- **Ne olduğu** — kuyruk değil, **dağıtık commit log**. Mesaj tüketilince silinmez;
  retention süresince durur, birden çok tüketici bağımsız okur.
- **Topic / partition** — paralelliğin birimi partition'dır.
  Sıralama garantisi **yalnızca partition içinde** vardır.
- **Key ve partitioning** — aynı key aynı partition'a gider; sıralama ihtiyacın
  varsa doğru key seçimi her şeydir.
- **Consumer group ve offset** — her partition grup içinde tek tüketiciye atanır.
  Consumer sayısı > partition sayısı ise fazlalar boşta durur.
- **Rebalance** — consumer eklenip çıkınca duraklama; neden acı verir.
- **Delivery semantics** — at-most-once / at-least-once / exactly-once.
  Pratikte: at-least-once + idempotent tüketici.
- **Replication ve `acks`** — `acks=0/1/all`, ISR; dayanıklılık ile latency takası.
- **Retention ve compaction** — zaman/boyut tabanlı silme vs key bazlı sıkıştırma.

### Karar çerçevesi

| Problem | Doğru araç |
| --- | --- |
| Pahalı hesaplamanın sonucunu tekrar kullanmak | Redis (cache) |
| İsteği bekletmeden arka planda iş yapmak | Kuyruk |
| Aynı olayı birden çok bağımsız tüketicinin işlemesi | Kafka |
| Olay geçmişini geri sarabilmek / yeniden işlemek | Kafka |
| Kalıcı olması gereken durum | Veritabanı |
| Sayaç, kilit, rate limit | Redis (atomik işlemler) |
| Anlık bildirim, kayıp tolere edilebilir | Redis Pub/Sub veya WebSocket |

Kritik nokta: **Kafka bir kuyruk değildir ve çoğu uygulamanın Kafka'ya ihtiyacı yoktur.**
Kuyruk yeterken Kafka koymak, çözdüğünden fazla operasyonel yük getirir.
Bu cümleyi savunabilmek bu kapının asıl hedefi.

## Görevler

- [ ] Redis: cache, TTL, eviction politikaları, pub/sub, distributed lock, atomik sayaçla rate limiting.
- [ ] Cache invalidation stratejisi seç ve neden onu seçtiğini yaz (stale veri ile tutarlılık arasındaki takas).
- [ ] Kuyruk: retry, backoff, dead letter queue, idempotency key, job priority, worker concurrency.
- [ ] Aynı job'ı iki kez gönder; idempotency olmadan ne olduğunu, olunca ne olduğunu göster.
- [ ] Kafka: topic, partition, consumer group, offset, ordering garantisi, retention.
- [ ] Partition sayısını değiştirip sıralama ve paralellik üzerindeki etkisini gözlemle.
- [ ] At-least-once / at-most-once / exactly-once semantiklerini kendi deneyinle ayırt et.
- [ ] Karar tablosu yaz: hangi problem → Redis mi, kuyruk mu, Kafka mı, doğrudan veritabanı mı?

## Deneyler

<!-- Doldurulacak. Çekirdek fikirler: -->

1. **Cache etkisi** — pahalı bir endpoint'i cache'siz ve cache'li ölç (RPS, p99, DB yükü).
   Sonra TTL'i çok kısalt: cache hit oranı ve DB yükü ne oldu?
2. **Cache stampede** — cache'i boşalt, aynı anda 200 istek at. Kaç tanesi DB'ye gitti?
   Tek uçuş (single-flight) kilidi ekle, tekrar ölç.
3. **Eviction** — `maxmemory 32mb` + `allkeys-lru` ile doldur. Hangi key'ler gitti?
   `noeviction` ile aynı testi yap: yazma hatası mı alıyorsun?
4. **Distributed lock** — iki worker aynı işi almaya çalışsın. Kilitsiz: iş iki kez
   çalıştı mı? Kilitli: çalıştı mı? Kilit TTL'ini işten kısa yap — ne oldu?
   Bu, "dağıtık kilit doğruluk garantisi vermez" cümlesinin deneyi.
5. **Rate limiter** — Lua ile atomik kayan pencere yaz. 100 RPS limiti koy,
   200 RPS yükle. Gerçekten 100'de mi kesti? Atomik olmayan (get-then-set)
   versiyonuyla karşılaştır: kaç istek sızdı?
6. **Idempotency** — aynı job'ı iki kez enqueue et.
   (a) Idempotency'siz: veritabanında çift kayıt var mı?
   (b) Idempotency key + `ON CONFLICT DO NOTHING` ile: tek kayıt.
   İkisinin veritabanı çıktısını yan yana koy.
7. **Worker crash** — bir job'ı işlerken worker'ı `kill -9` et. Job ne oldu?
   Ne kadar sonra başka worker aldı? Yarım kalan yan etki (yazılan dosya, gönderilen
   e-posta) ne durumda? Bu, "at-least-once ile yaşamak" dersidir.
8. **DLQ** — sürekli başarısız olan bir job yaz. Kaç denemeden sonra nereye düştü?
   DLQ'daki job'ı yeniden işleyen bir komut yaz.
9. **Kuyruk derinliği** — üretimi tüketimden hızlı yap, `waiting` sayısını zamanla grafikle.
   Worker sayısını artır, eğri ne zaman düzeliyor? (Kapı 10'un V5'iyle birleşecek.)
10. **Kafka partition** — 1 partition ile üret/tüket: sıralama korunuyor mu?
    3 partition ile: aynı key'li mesajlar sırada mı, farklı key'liler karıştı mı?
    Consumer sayısını partition sayısının üstüne çıkar: fazladan consumer ne yapıyor?
11. **Offset ve yeniden işleme** — consumer group offset'ini başa al, aynı mesajları
    yeniden işle. Bunu kuyrukla yapabilir miydin? (Hayır — Kafka'nın asıl farkı bu.)
12. **`acks` takası** — `acks=1` ve `acks=all` ile producer throughput'unu ölç.
    Dayanıklılığın latency bedeli ne?

## Kanıt dosyası

`evidence/MESSAGING.md` — içinde:

- **Karar tablosu** (yukarıdakinin senin sistemine uyarlanmış hâli) ve her satırın
  arkasındaki ölçüm.
- Cache: hit oranı, p99 ve DB yükü öncesi/sonrası; stampede deneyi.
- Distributed lock deneyinin sonucu, özellikle TTL < iş süresi senaryosu.
- Idempotency öncesi/sonrası veritabanı çıktısı.
- Worker crash senaryosunda job'ın yaşam döngüsü.
- Kafka partition/ordering deneyinin gözlemi.
- Sonda: **"Kendi projemde Kafka gerekli mi?"** sorusuna ölçüme dayalı cevap —
  hangi cevap çıkarsa çıksın, gerekçeli olsun.

## Kapıyı geçme ölçütü

Her aracı için "bunu neden kullanıyorum, alternatifi neydi" sorusuna tek cümlelik
net cevabın var.

## Kaynaklar

- [Redis — Data types](https://redis.io/docs/latest/develop/data-types/) · [Key eviction](https://redis.io/docs/latest/develop/reference/eviction/) · [Distributed locks](https://redis.io/docs/latest/develop/use-cases/distributed-locks/)
- [Martin Kleppmann — How to do distributed locking](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html) — Redlock eleştirisi; kilidin ne vaat edip etmediğini anlatır.
- [BullMQ dokümantasyonu](https://docs.bullmq.io/) — özellikle *Retrying failing jobs*, *Stalled jobs*, *Flows*.
- [Kafka — Design](https://kafka.apache.org/documentation/#design) · [Confluent — Kafka fundamentals](https://developer.confluent.io/courses/apache-kafka/events/)
- [Designing Data-Intensive Applications](https://dataintensive.net/) (Kleppmann) — Bölüm 11 (Stream Processing) tam bu kapı. Kapı 09 için de temel.
- [Jay Kreps — The Log](https://engineering.linkedin.com/distributed-systems/log-what-every-software-engineer-should-know-about-real-time-datas-unifying) — Kafka'nın neden log olduğunun manifestosu.
- [You probably don't need Kafka](https://www.confluent.io/blog/) tartışmalarını ara — karşı argümanı bilmek şart.
