---
id: sd-queues-async
baslik: Kayıt isteği 6 saniye sürüyor. Kuyrukla nasıl yeniden tasarlarsın?
soru_en: A sign-up request sends an email, generates a PDF and calls a CRM synchronously, and takes 6 seconds or fails. How would you redesign it with a queue, and when is a queue the wrong tool?
konu: sistem-tasarimi
zorluk: orta
onem: sart
tur: tasarim
dakika: 9
etiketler: ["queue","bullmq","kafka","outbox","idempotency","dlq"]
kaynaklar: ["ios:sd-queues-async"]
ilgili: ["be-arch-outbox","sd-retries-idempotency","job-queue-tasarimi","be-int-bullmq-duplicate-email"]
sahip: w6
---
## Soru

Kayıt isteği hoş geldin maili atıyor, PDF üretiyor ve CRM’i çağırıyor. Hepsi senkron. Çoğu zaman 6 saniye sürüyor ya da hata veriyor. Bunu kuyrukla yeniden tasarla. Teslim garantisini, hata durumlarını ve kuyruğun ne zaman yanlış araç olduğunu anlat.

## İpuçları

1. Kullanıcıya cevap vermeden önce ne bitmiş olmalı, ne birkaç saniye sonra olabilir?
2. Kuyrukların çoğu mesajı en az bir kez teslim eder. Bu, tüketiciden ne ister?
3. Kullanıcıyı kaydettin, job eklemeden süreç çöktü. İki yazmayı nasıl tutarlı yaparsın?
4. CRM iki gün kapalı kalırsa job’lar nereye gider?

## Kısa cevap

İstek içinde yalnız kullanıcı kaydı ve aynı transaction’da bir outbox satırı yazılır, hemen `201` dönülür. Bir relay olayları kuyruğa taşır, worker’lar mail, PDF ve CRM işini ayrı ayrı yapar. ==Teslim en az bir kez olduğu için her tüketici idempotent olmalıdır.==

## Cevap

### Önce: her şey istek içinde

```text
POST /signup -> DB (20 ms) -> mail (1 sn) -> PDF (2 sn) -> CRM (3 sn) -> 201
                                                            CRM düşerse kayıt da düşer
```

### Sonra: temel işi yap, gerisini ertele

```text
POST /signup -> [users + outbox] tek commit -> 201

relay -> kuyruk -> mail worker
                -> pdf worker
                -> crm worker     CRM kapalıysa yalnız bu bekler
```

Kazançlar:

- **Gecikme**: kullanıcı yavaş üçüncü parti servisi beklemez.
- **Dayanıklılık**: CRM kapalıysa job bekler, kayıt bozulmaz.
- **Yük düzleştirme**: ani yük kuyrukta birikir, worker sabit hızda işler ve API’den ayrı ölçeklenir.
- **Bağımsızlık**: yarın analitik de dinlemek isterse kayıt koduna dokunmazsın.

### Çift yazma sorunu ve outbox

“Kaydet, sonra kuyruğa ekle” iki ayrı sisteme yazar. Arada çökersen kullanıcı var, mail yok. Transaction içinden kuyruğa eklersen rollback olduğunda mail var, kullanıcı yok. Çözüm aynı veritabanına iki satır:

```sql
BEGIN;
INSERT INTO users (id, email) VALUES ($1, $2);
INSERT INTO outbox (id, type, payload)
VALUES ($3, 'user.created', jsonb_build_object('userId', $1));
COMMIT;
```

Relay gönderilmemiş satırları okuyup yayınlar. Çökme işi geciktirir, kaybettirmez.

### Teslim garantisi

- **En çok bir kez**: kayıp olabilir, nadiren kabul edilir.
- **En az bir kez**: BullMQ, SQS ve onaylı RabbitMQ’nun olağan hali. Aynı mesaj iki kez gelebilir.
- **Tam bir kez**: uçtan uca pratikte “en az bir kez + idempotent işleme”dir.

Tüketicide tekrarı yakalamak için benzersiz kısıt yeter:

```sql
INSERT INTO processed_events (consumer, event_id) VALUES ('crm', $1)
ON CONFLICT DO NOTHING;   -- 0 satır eklendiyse daha önce işlendi
```

Bu satırı, yapılan işle aynı transaction’da yaz. İş dış bir API çağrısıysa o API’ye de sabit bir idempotency key gönder.

### Hata yönetimi

- Exponential backoff ve jitter ile sınırlı deneme.
- Sürekli düşen job için **dead-letter queue (DLQ)**: alarm, inceleme, yeniden oynatma.
- Her dış çağrıya timeout. Job kilidi ya da visibility timeout, en uzun işten uzun olmalı. Kısaysa aynı job ikinci worker’a verilir.
- İzle: kuyruk derinliği, **en eski job’ın yaşı**, hata oranı, işleme süresi.

### Kuyruk mu, log mu?

| | Kuyruk (BullMQ, SQS) | Log (Kafka) |
|---|---|---|
| Mesaj | İşlenince gider | Saklama süresi boyunca durur |
| Tüketici | Worker’lar işi paylaşır | Her grup kendi offset’inden okur |
| Uygun olduğu yer | Arka plan işi | Çok tüketici, yeniden oynatma, yüksek hacim |

Kafka 4.2 ile share group özelliği üretime hazır hale geldi ve Kafka’ya kuyruk benzeri, mesaj bazında onaylı tüketim ekledi. Yine de yalnız arka plan işi için Kafka işletmek çoğu ekip için fazladır.

### Ne zaman kuyruk kullanma?

- Kullanıcı sonucu şimdi bilmek zorundaysa (ödeme onayı).
- İş zaten hızlı ve güvenilirse.
- Ek altyapının işletme yükü kazancından büyükse.

## Aklında kalsın

- Senkron: yalnız kullanıcının beklediği iş.
- Outbox, çift yazmayı tek commit’e indirir.
- At-least-once, idempotent tüketici ister.
- DLQ’suz kuyruk eksiktir.
- En iyi alarm: en eski job’ın yaşı.

## Tuzaklar

- Kuyruğun tam bir kez teslim ettiğini varsaymak.
- Sonsuz deneme: bozuk tek mesaj (poison message) worker’ları meşgul eder.

## Devamı sorulabilir

- Paralel işlerken aynı kullanıcının olaylarında sırayı nasıl korursun?
- Bir günlük başarısız job’ı güvenle nasıl yeniden oynatırsın?
