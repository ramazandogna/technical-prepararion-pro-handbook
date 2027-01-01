---
id: be-api-message-semantics
baslik: At-least-once ve exactly-once ne demek? Tekrar gelen mesajı nasıl yönetirsin?
soru_en: What are at-most-once, at-least-once and exactly-once delivery, and how do retries, dead-letter queues and idempotent consumers work together?
konu: backend
zorluk: orta
onem: iyi
tur: kavram
dakika: 7
etiketler: ["mesajlasma","idempotency","kafka","dead-letter-queue","spring"]
kaynaklar: ["sbe:be-api-message-semantics"]
ilgili: ["be-int-bullmq-duplicate-email","be-api-idempotency","be-api-kafka-rabbit","be-api-message-broker"]
sahip: w5
---
## Soru

At-most-once, at-least-once ve exactly-once teslimat ne demek? Retry, dead-letter queue ve idempotent consumer birlikte nasıl çalışır?

## İpuçları

1. Tüketici onayı işten önce mi, sonra mı gönderiyor? İkisinde de tam arada çöktüğünü düşün.
2. İşten sonra onay verirken çökersen mesaj bir daha gelir. O zaman tüketici ne yapmalı?
3. Hiçbir zaman işlenemeyen bir mesaj kuyruğun başında kalırsa arkadakilere ne olur?

## Kısa cevap

Önce onaylarsan mesaj kaybolabilir (at-most-once), sonra onaylarsan tekrar gelebilir (at-least-once). Uçtan uca exactly-once pahalı ve sınırlıdır. ==Pratikte at-least-once teslimat ve idempotent tüketiciyle “bir kez olmuş” etkisi sağlanır==; işlenemeyen mesaj birkaç denemeden sonra dead-letter queue’ya gider.

## Cevap

### Onay anı her şeyi belirler

```text
at-most-once:    al -> ONAYLA -> işle        işlerken çökersen mesaj kayıp
at-least-once:   al -> işle -> ONAYLA        onaydan önce çökersen mesaj tekrar
```

| | Kayıp | Tekrar | Kullanım |
|---|---|---|---|
| At-most-once | Olabilir | Olmaz | Metrik, anlık konum |
| At-least-once | Olmaz | Olabilir | Neredeyse her iş |
| Exactly-once | Olmaz | Olmaz | Yalnız belirli sınırlar içinde |

Kafka transaction’ları “oku, işle, başka topic’e yaz” zincirinde exactly-once sağlar. ==Zincire veritabanı ya da e-posta girince bu garanti biter.==

### Idempotent tüketici

```java
@KafkaListener(topics = "payment-completed")
@Transactional
public void on(PaymentCompleted evt) {
  int inserted = jdbc.sql("""
      insert into processed_events (event_id) values (:id)
      on conflict do nothing""")
      .param("id", evt.eventId())
      .update();
  if (inserted == 0) return;            // daha önce işlendi

  orderService.markPaid(evt.orderId());  // aynı transaction
}
```

“Var mı diye bak, yoksa işle” yerine önce ekle. İki tüketici aynı anda gelirse ikisi de “yok” görebilir. Kayıt ve iş aynı transaction’da olduğu için biri olup diğeri olmaz.

Bazı işler zaten idempotent’tir: `SET status = 'PAID'` iki kez çalışsa da sonuç aynıdır. `balance = balance + 10` değildir.

### Retry ve dead-letter queue

1. Geçici hata: artan beklemeyle birkaç kez dene.
2. Kalıcı hata, örneğin bozuk veri: deneme, doğrudan DLQ’ya gönder.
3. Denemeler bitti: DLQ’ya taşı, alarm üret.
4. Sebebi düzelt, mesajları yeniden işle.

```java
@Bean
DefaultErrorHandler errorHandler(KafkaTemplate<Object, Object> template) {
  var handler = new DefaultErrorHandler(
      new DeadLetterPublishingRecoverer(template), new FixedBackOff(1000L, 3));
  handler.addNotRetryableExceptions(InvalidEventException.class);
  return handler;
}
```

DLQ olmadan tek bir bozuk mesaj (poison message) bütün partition’ı durdurabilir. Kimsenin bakmadığı DLQ ise sessiz veri kaybıdır.

### Sıra bozulursa

`SHIPPED`, `PAID`’den önce gelebilir. DLQ’ya giden mesaj da sırasını kaybeder. Olayda sürüm numarası taşı ve durum makinesi kur: daha eski sürümü yok say, erken geleni beklet.

### Üretici tarafı

Veritabanına yazıp sonra mesaj göndermek iki ayrı iştir, arada çökersen mesaj gitmez. Transactional outbox ile mesajı aynı transaction’da bir tabloya yaz, ayrı bir süreç oradan yayınlasın.

## Aklında kalsın

- Onayın işten önce ya da sonra olması garantiyi belirler.
- At-least-once ve idempotent tüketici.
- İşlenmiş id ile iş aynı transaction’da.
- DLQ alarm üretmeli ve geri işlenebilmeli.

## Tuzaklar

- Kafka’da exactly-once açınca e-postanın da bir kez gideceğini sanmak.
- Kalıcı hatayı sonsuza kadar denemek.

## Devamı sorulabilir

- `processed_events` tablosunu ne zaman temizlersin?
- DLQ’daki on bin mesajı nasıl güvenle yeniden işlersin?
