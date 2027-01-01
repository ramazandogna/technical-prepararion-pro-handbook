---
id: db-connection-pooling
baslik: Uygulama 20 sunucuya çıkınca PostgreSQL “too many clients” diyor. Neden, nasıl çözersin?
soru_en: After scaling from 2 to 20 app instances, PostgreSQL rejects connections with "too many clients already". Why, and how do you size the pool?
konu: veritabani
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 7
etiketler: ["connection-pool","pgbouncer","hikaricp","postgresql","serverless"]
kaynaklar: ["ios:db-connection-pooling","sbe:be-data-connection-pool"]
ilgili: ["be-rt-threadpool-saturation-output","be-int-multi-tenant-rls","net-timeouts-keepalive"]
sahip: w5
---
## Soru

Uygulamayı 2 sunucudan 20 sunucuya çıkardın. PostgreSQL **“sorry, too many clients already”** demeye başladı. Neden? Havuz boyutunu nasıl belirlersin?

## İpuçları

1. PostgreSQL’de her bağlantı ayrı bir işletim sistemi sürecidir.
2. Sunucu sayısını havuz boyutuyla çarp. Migration ve zamanlanmış işleri de ekle.
3. Havuzu büyütmek yavaş bir veritabanını hızlandırır mı?
4. Çok sayıda uygulama ile PostgreSQL arasına bağlantıları paylaştıran ne konur?

## Kısa cevap

Her sunucunun kendi havuzu var: 20 × 10 = 200 bağlantı, PostgreSQL’in varsayılan sınırı ise 100. ==Havuzu sunucu sayısıyla çarpıp `max_connections` altında kalacak biçimde küçültürüm.== Sunucu sayısı arttıkça araya transaction modunda PgBouncer koyarım.

## Cevap

### Hesap

```text
sunucu sayısı × havuz boyutu + migration + cron + yönetim araçları  <  max_connections
20            × 4             + 10                                   =  90   < 100
```

Rolling deploy’u unutma: eski ve yeni sunucular kısa süre birlikte çalışır, sayı ikiye katlanabilir.

| Kütüphane | Varsayılan havuz |
|---|---|
| `pg` (Node) | 10 |
| Prisma 7, `pg` adaptörü | 10 |
| Prisma 6 | çekirdek × 2 + 1 |
| HikariCP (Spring Boot) | 10 |

### Neden havuz var?

Yeni bağlantı TCP, TLS, kimlik doğrulama ve yeni bir süreç demektir. Havuz açık bağlantıları ödünç verir ve geri alır.

### Büyük havuz neden hızlandırmaz?

8 çekirdekli veritabanı aynı anda yaklaşık 8 iş yapar. 200 etkin sorgu çekirdek, disk ve kilit için yarışır, hepsi yavaşlar. Başlangıç için bilinen kural `çekirdek × 2 + disk sayısı`dır. ==Bu sayı veritabanının toplamı içindir, sunucu başına değil.== Sonra ölçerek ayarla.

### PgBouncer

```text
20 sunucu, 200 istemci bağlantısı -> PgBouncer -> 20 gerçek bağlantı -> PostgreSQL
```

Transaction modunda gerçek bağlantı yalnızca transaction süresince sana aittir. Bu yüzden oturuma bağlı şeyler çalışmaz:

- `SET` yerine `SET LOCAL` kullan.
- Oturum düzeyi advisory lock ve `LISTEN` için doğrudan bağlan.
- Protokol düzeyindeki prepared statement’lar PgBouncer 1.21’den beri destekleniyor, `max_prepared_statements` ayarına bak.
- Migration’ları doğrudan bağlantıyla çalıştır.

Serverless’ta her fonksiyon kendi bağlantısını açar. Ani trafikte yüzlercesi birden gelir, orada pooler şarttır.

### Ayarlar

```yaml
spring:
  datasource:
    hikari:
      maximum-pool-size: 5
      connection-timeout: 3000          # havuzdan bekleme, ms
      leak-detection-threshold: 20000   # 20 sn geri gelmeyen bağlantıyı logla
```

```ts
const pool = new Pool({ max: 5, connectionTimeoutMillis: 3000, statement_timeout: 10_000 })
```

Veritabanında `idle_in_transaction_session_timeout` da ver. Açık unutulan transaction bağlantıyı tutar ve VACUUM’u engeller.

### “Connection is not available” hatası

Havuz boşalmış. Büyütmeden önce şunlara bak:

1. Transaction içinde HTTP çağrısı var mı?
2. Bağlantı `finally` ile geri veriliyor mu?
3. Yavaş bir sorgu mu var?
4. Aynı istek iç içe iki bağlantı mı istiyor? Spring’de `REQUIRES_NEW` bunu yapar. Herkes ilkini tutup ikincisini beklerse havuz kilitlenir.

İşareti nettir: uygulama yavaş, veritabanı CPU’su düşük, `pg_stat_activity`’de çok sayıda `idle in transaction`.

## Aklında kalsın

- Toplam = sunucu × havuz.
- Küçük havuz çoğu zaman daha hızlıdır.
- Çok sunucuda PgBouncer, transaction modunda.
- Havuz bitiyorsa önce uzun transaction’ı ara.

## Tuzaklar

- `max_connections`’ı 2000 yapıp geçmek.
- PgBouncer arkasında oturum düzeyi `SET` kullanmak.

## Devamı sorulabilir

- Raporlama sorguları müşteri trafiğinin havuzunu bitirmesin diye ne yaparsın?
- Autoscaling üst sınırını veritabanına göre nasıl hesaplarsın?
