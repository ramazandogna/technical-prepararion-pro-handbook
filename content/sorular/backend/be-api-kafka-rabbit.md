---
id: be-api-kafka-rabbit
baslik: Kafka ile RabbitMQ arasında nasıl seçersin?
soru_en: What is the difference between Kafka and RabbitMQ, and which one do you choose in which scenario?
konu: backend
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 7
etiketler: ["kafka","rabbitmq","partition","consumer-group","mesajlasma"]
kaynaklar: ["sbe:be-api-kafka-rabbit","repo:software-engineering-roadmap/gates/07-redis-queue-kafka.md"]
ilgili: ["be-api-message-broker","be-api-message-semantics"]
sahip: w5
---
## Soru

Kafka ile RabbitMQ arasındaki temel fark nedir? Sipariş olayları, e-posta gönderme ve tıklama analitiği için hangisini seçersin?

## İpuçları

1. Mesaj okunduktan sonra ne oluyor: siliniyor mu, kalıyor mu?
2. Üç ay önceki olayları yeni bir servisle baştan işlemen gerekse hangisi izin verir?
3. Aynı siparişin olayları sırayla işlenmeli. Kafka’da sırayı ne belirler?
4. Günde birkaç bin e-posta için bir Kafka kümesi işletmeye değer mi?

## Kısa cevap

RabbitMQ mesajı yönlendirir ve onaylanınca siler; Kafka mesajı sıralı bir günlüğe yazar ve okunduktan sonra da saklar. İş dağıtımı için RabbitMQ, çok tüketicili ve geri sarılabilen olay akışı için Kafka seçerim. ==Kafka’da sıra yalnızca partition içinde korunur, bu yüzden anahtarı doğru seçmek gerekir.==

## Cevap

![Kafka vs RabbitMQ](img/40-be-kafka-rabbit.gif)

### Temel fark

| | RabbitMQ | Kafka |
|---|---|---|
| Model | Kuyruk ve yönlendirme | Sona eklenen günlük |
| Okunan mesaj | Onaylanınca silinir | Saklama süresi boyunca kalır |
| Geri sarma | Klasik kuyrukta yok | Offset’i geri al, yeniden oku |
| Yönlendirme | Zengin: direct, topic, fanout | Topic ve partition |
| Paralellik | Tüketici ekle | Partition sayısı kadar |
| Mesaj başına | Onay, TTL, öncelik | Offset ilerler |
| İyi olduğu iş | Görev kuyruğu | Olay akışı, analitik, veri hattı |

Kısa özet: RabbitMQ’da broker akıllı, tüketici basittir. Kafka’da tersi.

### Kafka’da sıra ve paralellik

```java
// aynı sipariş -> aynı anahtar -> aynı partition -> sıra korunur
kafkaTemplate.send("order-events", order.getId().toString(), event);
```

```text
partition 0:  A-created, A-paid, C-created
partition 1:  B-created, B-paid, B-shipped

consumer group "fatura":  worker 1 -> p0,  worker 2 -> p1,  worker 3 -> boşta
```

Bir partition’ı grup içinde tek tüketici okur. Partition’dan fazla tüketici boşta kalır. Partition sayısını sonradan artırırsan anahtarların yeri değişebilir, sıra geçiş anında bozulur.

Kafka 4.2’den beri **share group** üretimde kullanılabilir: birden çok tüketici aynı partition’dan mesaj alır ve tek tek onaylar. Kuyruk benzeri kullanım içindir, karşılığında sıra garantisi zayıflar.

### Örnekler

| İş | Seçim | Neden |
|---|---|---|
| E-posta, PDF üretme | RabbitMQ ya da BullMQ | Tek tek görev, retry, öncelik |
| Sipariş olaylarını 5 servis dinliyor | Kafka | Bağımsız tüketiciler, geri sarma |
| Tıklama analitiği | Kafka | Yüksek hacim, sıralı yazma |
| Küçük uygulamada arka plan işi | Veritabanı ya da Redis kuyruğu | Yeni altyapı gerekmez |

==Kuyruk yeterken Kafka kurmak, çözdüğünden fazla işletme yükü getirir.==

### Güncel bilgiler

- Kafka 4.0 ile ZooKeeper tamamen kaldırıldı. Küme bilgisini KRaft tutar.
- RabbitMQ’da çoğaltılmış kuyruk için quorum queue, günlük benzeri okuma için stream vardır. Yani sınır eskisi kadar keskin değil.
- Kafka üreticisinin varsayılanı `acks=all` ve idempotent üreticidir. Üreticinin tekrar denemesi günlükte çift oluşturmaz. Tüketicinin iki kez işlemesi ayrı konudur.

Olayların biçimi zamanla değişir. Avro ya da Protobuf ve Schema Registry, üreticinin eski tüketicileri bozmasını önler.

## Aklında kalsın

- RabbitMQ görev dağıtır, Kafka olay günlüğü tutar.
- Kafka’da sıra anahtara ve partition’a bağlı.
- Partition sayısı paralelliğin sınırıdır.
- İhtiyaç yoksa Kafka kurma.

## Tuzaklar

- Kafka’nın bütün topic’te sıra garantisi verdiğini söylemek.
- Kafka için hâlâ ZooKeeper gerektiğini anlatmak.

## Devamı sorulabilir

- Tek bir büyük müşteri bir partition’ı doldurursa ne yaparsın?
- Consumer lag nedir, artıyorsa neye bakarsın?
