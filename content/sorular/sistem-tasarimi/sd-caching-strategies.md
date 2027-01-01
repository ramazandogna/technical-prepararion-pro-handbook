---
id: sd-caching-strategies
baslik: Ürün sayfasını nerede cache’ler, bayat veriyi nasıl önlersin?
soru_en: A product page gets 50 times more reads than writes. Where would you add caching, which strategy would you use, and how do you keep it correct?
konu: sistem-tasarimi
zorluk: orta
onem: sart
tur: karsilastirma
dakika: 8
etiketler: ["caching","redis","cdn","invalidation","postgresql"]
kaynaklar: ["ios:sd-caching-strategies"]
ilgili: ["db-redis-caching-invalidation","fe-cs-cache-http","be-arch-consistency","be-arch-resilience"]
sahip: w6
---
## Soru

Ürün sayfası PostgreSQL’den okuyor ve yazmadan 50 kat fazla okunuyor. Cache’i hangi katmana koyarsın, hangi stratejiyi seçersin, bayat ya da yanlış veri göstermeyi nasıl önlersin?

## İpuçları

1. Cache tarayıcıdan veritabanına kadar birkaç katmanda olabilir. Giriş yapmamış kullanıcının sayfasını en ucuza hangisi verir?
2. Cache’i kim doldurur: okuma sırasında uygulama mı, yazma yolu mu? Aynı anda iki yazma olursa cache’i güncellemek ne riske yol açar?
3. Çok okunan bir key’in süresi dolunca aynı anda 1.000 istek ne yapar?
4. Redis kapanırsa veritabanı bütün yükü kaldırır mı?

## Kısa cevap

Anonim sayfayı CDN’de, ürün JSON’unu Redis’te cache-aside ile tutarım. Yazmada önce veritabanını günceller, commit’ten sonra key’i silerim. ==TTL, kaçan bir silmenin zararını süreyle sınırlayan emniyet kemeridir.==

## Cevap

### Katmanı seç

```text
tarayıcı -> CDN -> uygulama belleği -> Redis -> PostgreSQL buffer cache
ucuz, yakın, silmesi zor                         pahalı, uzak, doğru
```

Doğruluğun izin verdiği en yakın katmanı seç. Kişiye özel veriyi CDN’de ortak key altında tutma: bir kullanıcının verisi başkasına gider.

### Stratejiyi seç

| Strateji | Nasıl çalışır | Ne zaman |
|---|---|---|
| Cache-aside | Okurken bak, yoksa DB’den al ve yaz | Varsayılan |
| Read-through | Aynısını cache kütüphanesi yapar | Kütüphane destekliyorsa |
| Write-through | Yazma cache’e ve DB’ye birlikte gider | Okuma hep sıcak olsun isteniyorsa |
| Write-behind | Cache’e yaz, DB’ye sonra aktar | Kayıp göze alınabiliyorsa (sayaç) |

```ts
async function getProduct(id: string): Promise<Product | null> {
  const key = `product:${id}`
  const hit = await redis.get(key)
  if (hit !== null) return JSON.parse(hit)

  const product = await db.findProduct(id)        // yoksa null
  const ttl = product ? 300 + Math.floor(Math.random() * 60) : 30
  await redis.set(key, JSON.stringify(product), 'EX', ttl)
  return product
}

async function updateProduct(id: string, patch: Partial<Product>) {
  await db.updateProduct(id, patch)   // commit burada biter
  await redis.del(`product:${id}`)    // sonra sil
}
```

TTL’deki rastgele pay (jitter), çok sayıda key’in aynı anda düşmesini önler. Bulunamayan ürün de kısa süre cache’lenir.

### Neden güncellemek yerine silmek?

```text
yazma A: DB=10                          cache=10 (geç geldi)
yazma B:        DB=20     cache=20
sonuç:   DB=20, cache=10  -> TTL bitene kadar yanlış
```

Silme sıradan bağımsızdır, en kötü ihtimalle bir fazladan miss olur. Küçük bir yarış yine kalır: eski değeri okuyan istek, silmeden sonra cache’e yazabilir. TTL bunu sınırlar. Daha sıkı ihtiyaçta sürümlü key (`product:42:v7`) ya da commit sonrası olayla (outbox, CDC) silme kullan.

==Cache’i transaction içinde değil, commit’ten sonra değiştir.== Rollback olursa cache var olmayan bir değeri taşır.

### Arıza halleri

- **Stampede**: sıcak key düşer, herkes DB’ye koşar. Key başına kilit (single-flight), erken yenileme ya da stale-while-revalidate kullan.
- **Penetration**: olmayan id’ler sürekli sorulur. “Yok” cevabını kısa süre sakla ya da Bloom filter ekle.
- **Hot key**: tek key bir Redis node’unu doldurur. Önüne birkaç saniyelik uygulama içi cache koy.
- **Redis kapalı**: kısa timeout ile DB’ye düş. DB bu yükü kaldıramıyorsa circuit breaker ve azaltılmış cevap gerekir.

### Bu sayfa için karar

1. Anonim HTML: `Cache-Control: public, s-maxage=60, stale-while-revalidate=300`.
2. Ürün JSON’u: Redis, 5-10 dakika TTL, yazmada silme.
3. Fiyat ve stok satın alma anında DB’den okunur. Sayfa biraz eski olabilir, sipariş olamaz.
4. Hit ratio’yu ölç. Yüzde 90 hit, DB’ye giden okumayı onda bire indirir. Yüzde 20 ise cache yalnız karmaşıklık ekliyordur.

## Aklında kalsın

- Varsayılan: cache-aside, commit sonrası sil, TTL koy.
- Kişisel veri ortak cache’e girmez.
- Stampede, penetration, hot key ve kapalı cache’i planla.
- Hit ratio’yu ölçmeden cache’in işe yaradığını söyleme.

## Tuzaklar

- TTL koymamak. Kaçan tek silme sonsuza kadar yanlış veri demektir.
- Yavaş sorguyu düzeltmeden üstünü cache ile örtmek.

## Devamı sorulabilir

- Kişiye özel bir akışı nasıl cache’lersin?
- Bir cache’in değip değmediğini hangi sayılarla gösterirsin?
