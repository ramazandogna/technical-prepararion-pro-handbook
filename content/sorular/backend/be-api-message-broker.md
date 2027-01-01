---
id: be-api-message-broker
baslik: Message broker hangi sorunu çözer? Queue ile topic farkı nedir?
soru_en: What problems does a message broker solve, and what is the difference between a queue and a topic?
konu: backend
zorluk: orta
onem: sart
tur: kavram
dakika: 6
etiketler: ["mesajlasma","rabbitmq","kafka","asenkron","pub-sub"]
kaynaklar: ["sbe:be-api-message-broker","repo:software-engineering-roadmap/gates/07-redis-queue-kafka.md"]
ilgili: ["be-api-kafka-rabbit","be-api-message-semantics","be-api-background-jobs"]
sahip: w5
---
## Soru

Servisler birbirini doğrudan HTTP ile çağırabiliyorken neden araya message broker koyarsın? Queue (point-to-point) ile topic (pub/sub) arasındaki fark nedir?

## İpuçları

1. Bildirim servisi kapalıyken sipariş alınabilmeli mi?
2. Trafik bir dakikalığına on katına çıkarsa fazla iş nerede bekler?
3. Bir işi beş worker’dan yalnızca biri mi yapmalı, yoksa üç ayrı servis de olayı duymalı mı?
4. Asenkronluk bedava değil: cevap hemen gelmez, mesaj tekrar gelebilir, sıra değişebilir.

## Kısa cevap

Broker mesajı üreticiden alır, saklar ve tüketici hazır olunca verir. Böylece servisler aynı anda ayakta olmak zorunda kalmaz ve ani yük kuyrukta bekler. ==Queue’da her mesajı bir tüketici işler, topic’te her abone kendi kopyasını alır.==

## Cevap

### Sorun

Sipariş servisi stok, fatura ve bildirim servislerini HTTP ile sırayla çağırıyor. Bildirim yavaşlarsa sipariş yavaşlar. Fatura kapalıysa sipariş başarısız olur.

```text
Senkron:   Sipariş -> Stok -> Fatura -> Bildirim     hepsi ayakta olmalı

Broker:    Sipariş -> [OrderPlaced] -> Stok
                                    -> Fatura
                                    -> Bildirim       kapalıysa mesaj bekler
```

Bildirim servisi kapansa da sipariş alınır. Servis açılınca birikmiş mesajları işler.

### Queue ve topic

| | Queue | Topic |
|---|---|---|
| Mesajı kim alır | Tüketicilerden biri | Her abone |
| Amaç | İş dağıtmak | Olay duyurmak |
| Mesaj adı | Emir: `SendInvoice` | Geçmiş zaman: `OrderPlaced` |
| Örnek | 5 worker rapor üretiyor | Stok, fatura ve analitik aynı olayı dinliyor |

İkisi birleşir: olay topic’e gider, her servis kendi kuyruğundan okur, o servisin worker’ları işi paylaşır. Kafka’da bunu consumer group yapar. RabbitMQ’da fanout ya da topic exchange’e bağlı ayrı kuyruklar yapar.

### RabbitMQ ve Kafka’da karşılığı

- **RabbitMQ:** Üretici exchange’e yollar. Exchange (direct, topic, fanout, headers) routing key’e göre kuyruklara dağıtır. Onaylanan mesaj silinir.
- **Kafka:** Mesaj topic’in bir partition’ına eklenir. Okunsa da saklama süresi boyunca kalır. Tüketici nerede kaldığını offset ile tutar, geriye dönüp yeniden okuyabilir.

### Ne zaman kullanma?

==Cevaba o anda ihtiyacın varsa senkron çağır.== “Kart geçerli mi?” sorusu kuyrukla sorulmaz. E-posta, rapor, arama index’i güncelleme ve başka servise haber verme asenkron olabilir.

Bedeli:

- **Eventual consistency:** Sipariş var, fatura birkaç saniye sonra oluşur. Ekran bunu göstermeli.
- **Tekrar teslimat:** Tüketici idempotent olmalı.
- **Sıra:** Genelde yalnızca bir partition ya da kuyruk içinde korunur.
- **İzleme:** Hata başka serviste, dakikalar sonra çıkar. Mesaja trace id koy, kuyruk derinliğini izle.

Kuyruk derinliği sürekli artıyorsa üretim tüketimden hızlıdır. Worker ekle ya da üretimi yavaşlat. Kuyruk kalıcı kapasite eksiğini çözmez, yalnızca geciktirir.

## Aklında kalsın

- Broker zamanı ayırır: iki taraf aynı anda ayakta olmak zorunda değil.
- Queue iş dağıtır, topic olay duyurur.
- Hemen cevap gerekiyorsa senkron çağır.
- Tüketici idempotent olmalı.

## Tuzaklar

- Asenkronluğun maliyetini söylemeden yalnızca yararlarını anlatmak.
- Küçük bir uygulamaya “ölçeklenir” diye Kafka eklemek.

## Devamı sorulabilir

- Sipariş veritabanına yazıldı ama mesaj gönderilemedi. Ne yaparsın?
- Kuyruk derinliği sürekli büyüyorsa ilk neye bakarsın?
