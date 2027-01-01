---
id: job-queue-tasarimi
baslik: Bir job queue sistemi tasarla: worker ortada ölürse ne olur?
soru_en: Design a job queue system with delays, priorities, retries and crash recovery. What happens when a worker dies mid-job?
konu: sistem-tasarimi
zorluk: zor
onem: iyi
tur: tasarim
dakika: 35
etiketler: ["queue","postgresql","bullmq","redis","worker","idempotency"]
kaynaklar: ["repo:software-engineering-roadmap/gates/09-system-design.md"]
ilgili: ["sd-queues-async","sd-job-scraping-pipeline","be-int-bullmq-duplicate-email","hata-enjeksiyonu"]
sahip: w6
---
## Soru

Uygulamaların iş bırakabildiği bir job queue tasarla. Gecikmeli iş, öncelik, retry ve takılan işin kurtarılması olsun. Günde 10 milyon job, işler 100 ms ile 10 dakika arasında. Worker işin ortasında ölürse ne olur?

## İpuçları

1. Worker job’ı alınca kuyruktan **silerse** ve ölürse job nerede?
2. Silmek yerine “şu saate kadar benim” dersen, 10 dakikalık iş için süreyi nasıl seçersin?
3. İki worker aynı anda boş job ararsa aynısını almalarını ne önler?
4. Süresi dolan worker aslında yaşıyor ve işi bitiriyorsa iki sonuç birden yazılır mı?

## Kısa cevap

Worker job’ı silmez, süreli kiralar (lease) ve çalıştıkça kirayı uzatır. Ölürse kira dolar, job yeniden dağıtılır. ==Bu yüzden her job birden çok kez çalışabilir ve handler idempotent olmalıdır.==

## Cevap

### Gereksinim ve hesap

```text
10M/gün ≈ 115 job/sn, tepe ~1.000/sn
ortalama iş 2 sn  ->  115 x 2 = 230 eşzamanlı, tepede 2.000 iş
```

En az bir kez çalıştırma, kayıp yok, öncelik, gecikme, görünürlük. Kapsam dışı: job’lar arası bağımlılık grafiği.

### Durumlar

```text
           enqueue
              v
 delayed -> waiting -> active -> completed
   ^                     |
   |-- retry (backoff) --|-- deneme bitti --> dead (DLQ)
                         |-- kira doldu ----> waiting
```

### API

```text
POST /jobs { queue, type, payload, runAt?, priority?, dedupeKey? }   -> 202 { id }
GET  /jobs/:id
POST /jobs/:id/retry          DLQ'dan elle geri alma
```

`dedupeKey` aynı işin iki kez eklenmesini önler.

### PostgreSQL ile çekirdek

```sql
CREATE TABLE jobs (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  queue        text  NOT NULL,
  type         text  NOT NULL,
  payload      jsonb NOT NULL,
  dedupe_key   text UNIQUE,
  priority     int   NOT NULL DEFAULT 0,
  run_at       timestamptz NOT NULL DEFAULT now(),
  status       text  NOT NULL DEFAULT 'waiting',
  attempts     int   NOT NULL DEFAULT 0,
  max_attempts int   NOT NULL DEFAULT 5,
  locked_until timestamptz,
  lock_token   uuid
);
CREATE INDEX jobs_ready ON jobs (queue, priority DESC, run_at) WHERE status = 'waiting';
```

İş alma:

```sql
UPDATE jobs SET status = 'active', attempts = attempts + 1,
       lock_token = gen_random_uuid(), locked_until = now() + interval '30 seconds'
WHERE id = (
  SELECT id FROM jobs
  WHERE queue = $1 AND status = 'waiting' AND run_at <= now()
  ORDER BY priority DESC, run_at
  LIMIT 1
  FOR UPDATE SKIP LOCKED
)
RETURNING *;
```

`SKIP LOCKED`, başka worker’ın o an tuttuğu satırı beklemeden geçer. Böylece worker’lar birbirini kilitlemez.

### Ölen worker

- Worker çalışırken 10 saniyede bir `locked_until`’i 30 saniye ileri alır (heartbeat). Böylece 10 dakikalık iş için uzun kira gerekmez.
- Bir temizlikçi, kirası dolmuş `active` işleri `waiting`’e çevirir. Deneme hakkı bittiyse `dead` yapar.
- ==Bitirirken `lock_token` kontrol edilir: kirasını kaybetmiş worker sonucu yazamaz.==

```sql
UPDATE jobs SET status = 'completed'
WHERE id = $1 AND status = 'active' AND lock_token = $2;   -- 0 satır: kira artık senin değil
```

Bu kontrol kuyruk durumunu korur. Dışarıya atılmış mail geri alınmaz, handler’ın kendisi de idempotent olmalı.

Node.js’te CPU’yu uzun süre tutan iş heartbeat’i de durdurur. İş bitmeden kira dolar ve job ikinci kez başlar. BullMQ’daki “stalled job” çoğu zaman budur. Ağır işi `worker_threads` ya da ayrı sürece al.

### Öncelik ve adalet

Katı öncelik, düşük öncelikli işi sonsuza dek bekletebilir (starvation). Her kuyruğa ayrı worker payı ver ya da bekleyen işin önceliğini zamanla artır. Çok kiracılı sistemde kiracı başına eşzamanlılık sınırı koy.

### PostgreSQL mi, Redis mi?

| | PostgreSQL | Redis (BullMQ) |
|---|---|---|
| Artısı | İş verisiyle aynı transaction, outbox gerekmez | Düşük gecikme, hazır özellik |
| Eksisi | Sık güncelleme vacuum yükü getirir | Ayrı sistem, kalıcılık ayarı önemli |
| Uygun | Saniyede yüzlerce, dikkatle binlerce job | Daha yüksek hız, gecikmeli ve tekrarlı iş |

Redis’te `maxmemory-policy` `noeviction` olmalı. Aksi halde bellek dolunca job’lar sessizce silinebilir.

### Hata senaryoları

| Bozulan | Davranış |
|---|---|
| Worker öldü | Kira dolar, yeniden dağıtılır |
| Job her worker’ı çökertiyor | Deneme sayısı alırken arttığı için DLQ’ya düşer |
| Kuyruk deposu kapalı | Üretici hata alır ya da outbox’ta biriktirir |
| Deploy | Yeni iş alma, eldekini bitir, süre dolarsa kirayı bırak |

### İzle

En eski bekleyen job’ın yaşı, kuyruk derinliği, tür başına süre ve hata oranı, DLQ boyu. Derinlik tek başına yanıltır: 10 bin kısa iş sorun değil, 10 dakikadır bekleyen tek ödeme işi sorundur.

## Aklında kalsın

- Silme, kirala ve uzat.
- `SKIP LOCKED` ile çakışmasız alma.
- Token, geç kalan worker’ı durdurur.
- Denemeyi başlarken say.
- En eski işin yaşına alarm.

## Tuzaklar

- Kirayı en uzun işe göre 1 saat vermek. Ölen worker’ın işi bir saat bekler.
- DLQ’yu kurup kimsenin bakmaması.

## Devamı sorulabilir

- Worker sayısını iki katına çıkardın, hız artmadı. Nereye bakarsın?
- Her gün 03:00’te tam bir kez çalışacak işi nasıl kurarsın?
