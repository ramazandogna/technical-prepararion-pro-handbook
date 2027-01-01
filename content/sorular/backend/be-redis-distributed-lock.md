---
id: be-redis-distributed-lock
baslik: Redis ile dağıtık kilidi nasıl kurarsın? Kilit süresi iş bitmeden dolarsa ne olur?
soru_en: How do you implement a distributed lock with Redis, and what happens if the lock expires before the work is done?
konu: backend
zorluk: zor
onem: iyi
tur: tasarim
dakika: 8
etiketler: ["redis","distributed-lock","redlock","fencing-token"]
kaynaklar: ["repo:software-engineering-roadmap/gates/07-redis-queue-kafka.md"]
ilgili: ["be-api-redis","be-data-locking","be-int-bullmq-duplicate-email"]
sahip: w5
---
## Soru

Gece faturalama işi üç sunucuda da zamanlanmış. Yalnızca **biri** çalışmalı. Redis ile kilidi nasıl kurarsın? İş kilit süresinden uzun sürerse ne olur?

## İpuçları

1. “Anahtar yoksa yaz” ve “süre ver” ayrı iki komut olursa arada çökünce ne olur?
2. Kilidi silerken onun hâlâ sana ait olduğunu nasıl bilirsin?
3. İşlem uzun bir GC duraklamasına girdi, kilit düştü, başkası aldı. Sen uyandın. Kilit sende mi sanıyorsun?

## Kısa cevap

`SET key token NX PX süre` ile tek adımda alır, bırakırken değerin kendi token’ım olduğunu atomik olarak kontrol ederim. Süre dolarsa iki süreç aynı anda çalışabilir. ==Redis kilidi çift işi azaltır, doğruluğu garanti etmez; doğruluk için veritabanı kısıtı ya da fencing token gerekir.==

## Cevap

### Al ve bırak

```ts
const token = crypto.randomUUID()
const ok = await redis.set('lock:billing', token, 'PX', 60_000, 'NX')
if (!ok) return                       // başkası çalışıyor

try {
  await runBilling()
} finally {
  await redis.eval(
    `if redis.call('get', KEYS[1]) == ARGV[1] then
       return redis.call('del', KEYS[1])
     end
     return 0`,
    1, 'lock:billing', token,
  )
}
```

- `NX`: yalnızca yoksa yaz. `PX`: süre. İkisi tek komutta.
- Süre şart. Süreç ölürse kilit kendiliğinden açılır.
- Token şart. Süren dolduysa düz `DEL` başkasının kilidini siler.

Redis 8.4 ve sonrasında script yerine `DELEX lock:billing IFEQ <token>` yeter.

### Süre dolarsa

```text
A kilidi aldı (60 sn) ── uzun duraklama ─────────────── uyandı, YAZIYOR
                              kilit düştü
                              B kilidi aldı ── YAZIYOR
```

Kilidi düzenli uzatmak (watchdog) riski azaltır. Duraklayan süreç uzatamaz da, yani risk bitmez.

### Fencing token

Her kilitte artan bir numara ver, **yazılan yer** eski numarayı reddetsin:

```sql
UPDATE billing_runs
SET    status = 'done', fence = 34
WHERE  day = '2027-01-01' AND fence < 34;    -- 0 satır: benden yenisi var, dur
```

Numarayı `INCR lock:billing:fence` üretebilir. Ama Redis verisi kaybolursa sayaç geri gidebilir. Numarayı veritabanından almak daha sağlamdır.

### Redis çökerse

Kopyalama asenkrondur. Primary kilidi kopyalamadan çökerse yeni primary’de kilit yoktur ve ikinci kişi alır.

**Redlock**, birbirinden bağımsız 5 Redis’in çoğunluğundan kilit alarak bunu azaltır. Saatlerin ve duraklamaların makul kaldığını varsayar. Redis belgeleri de doğruluk önemliyse fencing token önerir.

### Gerçekten kilit gerekiyor mu?

| İhtiyaç | Çözüm |
|---|---|
| Aynı iş boşuna iki kez çalışmasın | Redis kilidi yeter |
| İki kez olursa para kaybı var | Unique kısıt: `(customer_id, billing_day)` |
| Zaten PostgreSQL var | `pg_try_advisory_lock` ya da `FOR UPDATE SKIP LOCKED` |
| Zamanlanmış iş | Kubernetes CronJob, ShedLock, BullMQ scheduler |

==Faturalamada asıl koruma unique kısıttır, kilit yalnızca boş işi önler.== CronJob bile nadiren aynı işi iki kez başlatabilir.

## Aklında kalsın

- `SET NX PX` ve rastgele token.
- Bırakırken sahipliği kontrol et.
- Süre dolunca iki sahip olabilir.
- Doğruluk kısıtla ya da fencing ile sağlanır.

## Tuzaklar

- `SETNX` ve `EXPIRE`’ı ayrı çağırmak.
- Kilidi alamayınca sıkı döngüyle yeniden denemek.

## Devamı sorulabilir

- Kilidi beklemek isteyen 100 süreç varsa nasıl davranırlar?
- Advisory lock bağlantı koparsa ne olur?
