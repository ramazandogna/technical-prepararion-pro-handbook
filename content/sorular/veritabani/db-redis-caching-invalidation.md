---
id: db-redis-caching-invalidation
baslik: Ürün sayfası için Redis cache tasarla. Veriyi nasıl tazeler, yoğun anı nasıl yönetirsin?
soru_en: Product pages hit PostgreSQL hard. Design a Redis cache: which pattern, how do you invalidate, how do you pick TTLs, and what happens when a hot key expires?
konu: veritabani
zorluk: zor
onem: sart
tur: tasarim
dakika: 10
etiketler: ["redis","cache","cache-aside","ttl","stampede","spring"]
kaynaklar: ["ios:db-redis-caching-invalidation","sbe:be-api-cache-strategies"]
ilgili: ["be-api-redis","be-redis-distributed-lock","be-data-hibernate-cache"]
sahip: w5
---
## Soru

Ürün sayfaları PostgreSQL’i zorluyor. Redis ile bir cache tasarla. Hangi deseni kullanırsın, veri değişince ne yaparsın, TTL’yi (yaşam süresi) nasıl seçersin? Çok istenen bir anahtarın süresi dolunca ne olur?

## İpuçları

1. Okuma yolu: uygulama önce nereye bakar, bulamazsa ne yapar?
2. Yazma yolu: cache’teki değeri güncellemek mi, silmek mi? İki eşzamanlı yazmayı düşün.
3. Çok istenen anahtarın süresi doldu ve aynı anda bin istek “yok” gördü. Kaçı veritabanına gitmeli?
4. Redis tamamen kapanırsa bütün yük veritabanına düşer. Buna hazır mısın?

## Kısa cevap

Cache-aside kullanırım: önce Redis, yoksa veritabanı, sonra TTL ile Redis’e yaz. Veri değişince veritabanını günceller ve anahtarı silerim; TTL kaçan silmelerin emniyetidir. Yoğun anahtarda tek isteğin yenilemesine izin verir, diğerlerine eski değeri gösteririm.

## Cevap

### Önce sor

Okuma ile yazma oranı ne? Fiyat kaç saniye eski kalabilir, açıklama kaç dakika? ==TTL teknik bir ayar değil, ne kadar eski veriye razı olduğunun cevabıdır.==

### Desenler

| Desen | Nasıl | Artı, eksi |
|---|---|---|
| Cache-aside | Uygulama okur, yoksa doldurur | En yaygın. İlk istek yavaş |
| Write-through | Yazma cache’e ve veritabanına birlikte | Cache sıcak, okunmayan veri de yer kaplar |
| Write-behind | Önce cache, veritabanı sonra | Hızlı yazma, çökünce veri kaybı |

### Okuma ve yazma

```ts
const TTL = 300

async function getProduct(id: string) {
  const key = `product:v1:${id}`
  const hit = await redis.get(key).catch(() => null)   // Redis yoksa veritabanına düş
  if (hit) return JSON.parse(hit)

  const row = await db.product.findUnique({ where: { id } })
  const ttl = row ? TTL + Math.floor(Math.random() * 60) : 30 // olmayan kaydı kısa tut
  await redis.set(key, JSON.stringify(row), 'EX', ttl).catch(() => {})
  return row
}

async function updateProduct(id: string, data: ProductInput) {
  await db.product.update({ where: { id }, data })
  await redis.del(`product:v1:${id}`)
}
```

### Neden sil, neden yazma?

İki istek aynı ürünü günceller. Veritabanına A, sonra B yazar. Cache’e ise B, sonra A yazabilir ve eski değer kalır. ==Silersen bir sonraki okuma güncel satırı alır.==

Küçük bir yarış kalır: bir okuyucu eski satırı okur, araya güncelleme ve silme girer, okuyucu eski değeri yazar. TTL bu hatanın ömrünü sınırlar. Önce cache’i silip sonra veritabanını yazmak bu aralığı büyütür, yapma. Silme, transaction commit edildikten **sonra** olmalı.

### Çok istenen anahtar: stampede

Süre dolunca yüzlerce istek aynı satır için veritabanına gider. Çözümler:

- **Tek yenileyici:** `SET lock:product:42 1 NX PX 5000` alan istek yeniler, diğerleri kısa bekler.
- **Stale-while-revalidate:** Değerin yanında “yumuşak” bir bitiş zamanı sakla. Geçtiyse eskisini hemen dön, arkada yenile.
- **Jitter:** TTL’ye rastgele süre ekle, anahtarlar aynı anda bitmesin.

```ts
type Entry<T> = { value: T; freshUntil: number }

async function getWithSwr<T>(key: string, load: () => Promise<T>): Promise<T> {
  const raw = await redis.get(key)
  if (raw) {
    const entry = JSON.parse(raw) as Entry<T>
    if (Date.now() > entry.freshUntil && (await redis.set(`lock:${key}`, '1', 'PX', 5000, 'NX'))) {
      void refresh(key, load).catch((e) => logger.warn(e))   // kullanıcı beklemez
    }
    return entry.value
  }
  return refresh(key, load)
}

async function refresh<T>(key: string, load: () => Promise<T>) {
  const value = await load()
  await redis.set(key, JSON.stringify({ value, freshUntil: Date.now() + 60_000 }), 'EX', 600)
  return value
}
```

### Diğer üretim sorunları

- **Olmayan kayıtlar (penetration):** Var olmayan id’ler her seferinde veritabanına gider. “Yok” sonucunu da kısa TTL ile sakla.
- **Bellek:** `maxmemory` ver, politika olarak `allkeys-lru` ya da `allkeys-lfu` seç.
- **Yapı değişimi:** Anahtardaki `v1`’i `v2` yap, eski biçim okunmaz, kendi süresiyle silinir.
- **Liste önbelleği:** “X kategorisindeki ürünler” tek anahtar silmekle çözülmez. Kategoriye bir sürüm sayısı ver ve anahtara ekle: `cat:7:ver12:page1`. Kategori değişince sayıyı artır.
- **Redis kapalı:** Kısa timeout ve circuit breaker koy. Veritabanının bütün yükü taşıyıp taşıyamayacağını yük testiyle öğren.

### Spring’de

```java
@Cacheable(cacheNames = "product", key = "#id")
public ProductDto get(Long id) {
  return mapper.toDto(repo.findById(id).orElseThrow());
}

@CacheEvict(cacheNames = "product", key = "#cmd.id")
@Transactional
public void update(UpdateProductCmd cmd) { /* ... */ }
```

```text
spring.cache.type=redis
spring.cache.redis.time-to-live=10m
```

Bunlar proxy ile çalışır, aynı sınıf içinden çağırırsan cache devreye girmez. `@CachePut` metodu her zaman çalıştırır ve sonucu yazar. Birden çok sunucuda Caffeine gibi yerel cache’ler birbirinden farklı değer tutar. Paylaşılan Redis ya da silme mesajı gerekir.

## Aklında kalsın

- Cache hızlandırıcıdır, doğrunun kaynağı veritabanıdır.
- Önce veritabanını yaz, sonra anahtarı sil.
- TTL her zaman olsun, jitter ekle.
- Yoğun anahtarı tek istek yenilesin.
- Redis’siz de ayakta kal.

## Tuzaklar

- Commit’ten önce cache’i değiştirmek.
- TTL koymamak. Kaçan bir silme sonsuza kadar eski veri demektir.
- Temizlemek için üretimde `KEYS *` çalıştırmak.

## Devamı sorulabilir

- Kullanıcıya özel veriyi nasıl cache’lersin, hangi hata veri sızdırır?
- RDB ve AOF kalıcılığı salt cache için gerekli mi?
