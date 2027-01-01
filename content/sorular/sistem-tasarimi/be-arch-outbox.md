---
id: be-arch-outbox
baslik: Veritabanına yazıp Kafka’ya mesaj göndermek neden risklidir?
soru_en: What problem does the outbox pattern solve? Why is saving to the database and then sending to Kafka risky?
konu: sistem-tasarimi
zorluk: orta
onem: iyi
tur: hata-bul
dakika: 8
etiketler: ["outbox","kafka","debezium","spring","postgresql","idempotency"]
kaynaklar: ["sbe:be-arch-outbox"]
ilgili: ["sd-queues-async","be-arch-saga","be-api-message-semantics","be-api-idempotency"]
sahip: w6
---
## Soru

Aşağıdaki kod üretimde bazen sipariş var ama olay yok, bazen olay var ama sipariş yok durumuna yol açıyor. Neden? Outbox ile düzelt.

```java
@Transactional
public void place(Order order) {
  orderRepo.save(order);
  kafka.send("orders", order.getId().toString(), toJson(order));
}
```

## İpuçları

1. `kafka.send` çalıştıktan sonra commit başarısız olursa mesaj geri alınabilir mi?
2. Göndermeyi commit’ten sonraya alırsan, arada süreç çökünce ne olur?
3. İki sisteme atomik yazamıyorsan, ikisini de tek sisteme yazabilir misin?
4. Mesajı gönderdin, “gönderildi” diye işaretlemeden çöktün. Sonra ne olur?

## Kısa cevap

Veritabanı ve Kafka iki ayrı sistemdir, ikisine birden atomik yazılamaz (dual write). Outbox, olayı siparişle aynı transaction’da bir tabloya yazar, ayrı bir relay onu Kafka’ya taşır. ==Böylece olay kaybolmaz ama tekrar edebilir, tüketici idempotent olmalıdır.==

## Cevap

### İki yönlü hata

```text
önce gönder:   send OK -> commit HATA   => olay var, sipariş yok
önce commit:   commit OK -> çökme       => sipariş var, olay yok
```

Sıra değiştirmek hatayı yalnız yer değiştirir.

### Outbox

```sql
CREATE TABLE outbox (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_id     uuid  NOT NULL UNIQUE,
  aggregate_id text  NOT NULL,
  type         text  NOT NULL,
  payload      jsonb NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz
);
CREATE INDEX outbox_pending ON outbox (id) WHERE published_at IS NULL;
```

```java
@Transactional
public void place(Order order) {
  orderRepo.save(order);
  outboxRepo.save(OutboxEvent.of("OrderPlaced", order.getId(), toJson(order)));
} // ikisi aynı commit'te, ya ikisi ya hiçbiri
```

### Relay: polling

```java
@Scheduled(fixedDelay = 1000)
@Transactional
public void relay() {
  // SELECT ... WHERE published_at IS NULL ORDER BY id LIMIT 100 FOR UPDATE SKIP LOCKED
  for (OutboxEvent e : outboxRepo.lockNextBatch(100)) {
    kafka.send("orders", e.getAggregateId(), e.getPayload()).join(); // onayı bekle
    e.setPublishedAt(Instant.now());
  }
}
```

- `@Transactional` şart. Yoksa yüklenen entity’ler transaction dışında kalır, `setPublishedAt` veritabanına yazılmaz ve aynı olaylar sonsuza kadar yeniden gönderilir.
- `SKIP LOCKED` birden çok relay instance’ının aynı satırı almasını önler. Ama iki relay paralel çalışırsa aynı siparişin olayları sırasız çıkabilir. Sıra önemliyse tek relay çalıştır ya da `aggregate_id`’ye göre böl.
- Mesaj anahtarı `aggregate_id` olunca aynı siparişin olayları aynı partition’a gider.

### Relay: CDC

Debezium gibi bir araç PostgreSQL’in değişiklik günlüğünü okuyup outbox satırlarını yayınlar. Tabloyu sürekli sorgulamaz, gecikmesi düşüktür ve commit sırasını izler. Karşılığında işletilecek ayrı bir sistemdir. Connector durursa PostgreSQL okunmamış günlüğü saklar ve disk dolabilir, replication slot’u izle.

### Tüketici tarafı: inbox

Relay “gönderdi” ile “işaretledi” arasında çökerse olay ikinci kez gider. Tüketici işlediği olayı kendi işiyle aynı transaction’da kaydeder:

```java
@Transactional
public void handle(UUID eventId, StockCommand cmd) {
  if (inboxRepo.insertIfAbsent(eventId) == 0) return; // daha önce işlendi
  stock.decrease(cmd.sku(), cmd.qty());
}
```

Outbox ve inbox birlikte, etkisi bir kez görülen işleme verir.

### İşletme

- En eski yayınlanmamış satırın yaşına alarm kur.
- Yayınlanmış satırları düzenli sil ya da tabloyu günlere böl.

## Aklında kalsın

- İki sisteme atomik yazılamaz.
- Olay, iş verisiyle aynı commit’te.
- Relay en az bir kez gönderir.
- Inbox tekrarı eler.

## Tuzaklar

- `@TransactionalEventListener(AFTER_COMMIT)` ile göndermeyi yeterli sanmak. Commit ile gönderme arasında çökerse olay yine kaybolur.
- Outbox’ı hiç temizlememek.

## Devamı sorulabilir

- Kafka’nın kendi transaction’ları bu sorunu neden çözmez?
- Bir aylık olayı yeni bir tüketiciye nasıl yeniden gönderirsin?
