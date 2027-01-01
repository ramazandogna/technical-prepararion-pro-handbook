---
id: be-api-redis
baslik: Redis neden hızlıdır, cache dışında nerede kullanılır, çökerse ne kaybedersin?
soru_en: What is Redis, what do you use it for besides caching, why is it fast, and how do persistence and high availability work?
konu: backend
zorluk: orta
onem: sart
tur: kavram
dakika: 8
etiketler: ["redis","cache","kuyruk","kalicilik","yuksek-erisilebilirlik"]
kaynaklar: ["sbe:be-api-redis","repo:software-engineering-roadmap/gates/07-redis-queue-kafka.md"]
ilgili: ["db-redis-caching-invalidation","be-rate-limiting-realtime","be-redis-distributed-lock","be-api-background-jobs"]
sahip: w5
---
## Soru

Redis nedir ve backend’de hangi işlerde kullanılır? Neden bu kadar hızlıdır? Sunucu çökerse ne kaybedersin, kesintiyi nasıl azaltırsın?

## İpuçları

1. Veri nerede duruyor: diskte mi, bellekte mi?
2. Komutlar tek thread’de sırayla çalışır. Bu, `INCR` gibi bir komut için hangi garantiyi verir?
3. Yalnızca string değil; hash, set, sorted set ve stream de var. Liderlik tablosu hangisine uyar?
4. Kalıcılıkta iki yol var: aralıklı fotoğraf (RDB) ve her yazmanın günlüğü (AOF).

## Kısa cevap

Redis, veriyi bellekte tutan bir veri yapısı sunucusudur; cache, oturum, sayaç, kilit, liderlik tablosu ve iş kuyruğu için kullanılır. ==Komutlar tek thread’de sırayla çalıştığı için her komut atomiktir.== Kalıcılığı RDB ve AOF, otomatik devralmayı Sentinel ya da Cluster sağlar.

## Cevap

### Neden hızlı?

- Veri RAM’de durur.
- Komut yürütme tek thread’dedir, kilit ve thread değişimi maliyeti yoktur.
- Veri yapıları bu işe göre yazılmıştır.

Redis 6’dan beri ağ okuma ve yazması ek thread’lere dağıtılabilir. Komutların yürütülmesi yine tek thread’dedir.

Bunun bedeli var: ==yavaş tek bir komut herkesi bekletir.== Üretimde `KEYS *` çalıştırma, parça parça ilerleyen `SCAN` kullan.

### Hangi iş, hangi yapı?

| İş | Yapı ve komut |
|---|---|
| Cache | String: `SET urun:42 "..." EX 300` |
| Oturum | Hash ya da string, TTL ile |
| Hız sınırı, sayaç | `INCR`, `EXPIRE` |
| Liderlik tablosu | Sorted set: `ZINCRBY`, `ZREVRANGE` |
| “Bu URL bugün işlendi mi?” | `SET url:abc 1 NX EX 86400` |
| İş kuyruğu | List ve Stream, ya da BullMQ gibi bir kütüphane |
| Yaklaşık tekil sayı | HyperLogLog |
| Anlık yayın | Pub/Sub |

```bash
ZINCRBY skor 50 ada
ZREVRANGE skor 0 9 WITHSCORES    # ilk 10
ZREVRANK skor ada                # Ada kaçıncı?
```

Birden çok komut birlikte atomik olmalıysa `MULTI/EXEC` ya da Lua script kullan.

### Pub/Sub ile Stream

Pub/Sub mesajı saklamaz. O anda dinleyen yoksa mesaj kaybolur. Stream mesajı tutar, consumer group ile iş dağıtır ve onay bekler. Kaybı kabul edemiyorsan Pub/Sub kullanma.

### Bellek dolunca

`maxmemory` sınırına gelince `maxmemory-policy` devreye girer:

- `allkeys-lru`, `allkeys-lfu`: cache için. En az kullanılan anahtar atılır.
- `noeviction`: yazma hata verir. Kuyruk ve kalıcı veri için.

==Cache ile iş kuyruğunu aynı Redis’te tutma: cache için doğru olan atma politikası kuyruktaki işleri siler.==

### Kalıcılık

| | RDB | AOF |
|---|---|---|
| Ne yapar | Aralıklı anlık görüntü | Her yazmayı günlüğe ekler |
| Kayıp | Son görüntüden sonrası | Varsayılan ayarda yaklaşık 1 saniye |
| Yeniden başlama | Hızlı | Büyük veride daha yavaş |

İkisi birlikte açılabilir. Salt cache ise kalıcılığı kapatabilirsin.

### Yüksek erişilebilirlik

- **Replika ve Sentinel:** Ana sunucu düşerse Sentinel bir replikayı ana yapar. Veri tek sunucuya sığıyorsa yeter.
- **Cluster:** Veriyi 16384 slot’a bölüp birden çok ana sunucuya dağıtır. Çok anahtarlı komutlar yalnızca aynı slot’ta çalışır, bunun için `{user:7}:cart` gibi hash tag kullanılır.

Replikasyon asenkrondur. Devralma sırasında son yazmalar kaybolabilir.

## Aklında kalsın

- Bellekte, tek thread’de, atomik komut.
- `KEYS *` yerine `SCAN`.
- Cache ve kuyruk farklı atma politikası ister.
- RDB fotoğraf, AOF günlük.
- Devralmada son yazmalar kaybolabilir.

## Tuzaklar

- Redis’i yalnızca “cache” diye anlatmak.
- Kaybolmaması gereken mesajı Pub/Sub ile göndermek.

## Devamı sorulabilir

- Redis tamamen giderse uygulaman nasıl davranır?
- Redis kilidi neden para işlemini korumaya tek başına yetmez?
