---
id: db-zero-downtime-migration
baslik: Kolon adını 40 milyon satırlık canlı tabloda kesintisiz nasıl değiştirirsin?
soru_en: The users table has 40M rows and the API uses rolling deploys. Rename a column, make email NOT NULL and add an index with no downtime. How?
konu: veritabani
zorluk: zor
onem: sart
tur: tasarim
dakika: 10
etiketler: ["migration","zero-downtime","expand-contract","postgresql","prisma","flyway"]
kaynaklar: ["ios:db-zero-downtime-migration","sbe:be-data-migration"]
ilgili: ["db-locks-deadlocks","db-btree-composite-index","be-pagination-versioning"]
sahip: w5
---
## Soru

`users` tablosunda 40 milyon satır var, API rolling update ile yayınlanıyor. Kesinti ve başarısız istek olmadan üç iş yapılacak:

1. `name` kolonu `full_name` olacak.
2. `email` `NOT NULL` olacak.
3. `email` için index eklenecek.

Nasıl planlarsın? Aracın ürettiği migration’ı olduğu gibi çalıştırırsan ne bozulur?

## İpuçları

1. Rolling deploy sırasında veritabanına hangi uygulama sürümleri bağlı? Yeni kolon adını hangisi bilir?
2. Yeniden adlandırma eski sürümü bozar. Onu her biri geriye uyumlu küçük adımlara böl.
3. `ALTER TABLE` uzun bir sorgunun arkasında beklerse, ondan sonra gelen sorgular da bekler. Bunu hangi ayar önler?
4. Kısıtı önce `NOT VALID` ekle, sonra doğrula. Index’i `CONCURRENTLY` kur.

## Kısa cevap

Expand and contract uygularım: yeni kolonu ekle, ikisine birden yaz, eski veriyi parça parça taşı, okumayı değiştir, en son eski kolonu sil. ==Yayın sırasında eski ve yeni kod aynı şemayı kullandığı için her adım ikisiyle de uyumlu olmalıdır.== Kısıtı `NOT VALID` ile, index’i `CONCURRENTLY` ile ekler, her DDL’e `lock_timeout` veririm.

## Cevap

### Hazır migration neyi bozar?

- Araç yeniden adlandırmayı `DROP COLUMN` ve `ADD COLUMN` olarak üretebilir. Veri silinir.
- `RENAME COLUMN` anında olur, ama hâlâ `name` okuyan eski sunucular hata verir.
- `SET NOT NULL` tabloyu güçlü kilit altında tarar.
- Düz `CREATE INDEX` bitene kadar yazmaları bloklar.

Prisma 7’de `prisma migrate dev --create-only` ile SQL’i üret, oku, elle düzelt. Hibernate’te üretimde `ddl-auto=update` kullanma. Flyway ya da Liquibase ile sıralı, kodla birlikte saklanan script’ler yaz.

### 1. Yeniden adlandırma

| Adım | Şema | Uygulama |
|---|---|---|
| Expand | `ADD COLUMN full_name text` | Eski kod çalışmaya devam eder |
| Çift yazma | | İkisine yazar, `name` okur |
| Backfill | Eski satırlar doldurulur | Aynı |
| Okumayı değiştir | | `full_name` okur, ikisine yazar |
| Eski yazmayı bırak | | Yalnızca `full_name` |
| Contract | `DROP COLUMN name` | Günler sonra |

Okuma değişene kadar her adım geri alınabilir, çünkü eski kolon güncel kalır.

Backfill’i tek `UPDATE` ile yapma. Uzun transaction, çok sayıda ölü satır ve replika gecikmesi üretir:

```sql
UPDATE users SET full_name = name
WHERE id IN (
  SELECT id FROM users
  WHERE full_name IS NULL AND name IS NOT NULL
  ORDER BY id
  LIMIT 5000
);
-- 0 satır kalana kadar, aralarda kısa bekleyerek tekrarla
```

### 2. NOT NULL

Önce uygulamanın her zaman `email` yazdığından emin ol ve boş satırları düzelt. Sonra:

```sql
-- PostgreSQL 18 ve sonrası
ALTER TABLE users ADD CONSTRAINT users_email_nn NOT NULL email NOT VALID;
ALTER TABLE users VALIDATE CONSTRAINT users_email_nn;
```

```sql
-- Daha eski sürümler (12 ve sonrası)
ALTER TABLE users ADD CONSTRAINT users_email_chk CHECK (email IS NOT NULL) NOT VALID;
ALTER TABLE users VALIDATE CONSTRAINT users_email_chk;
ALTER TABLE users ALTER COLUMN email SET NOT NULL;   -- geçerli CHECK'i görür, taramaz
ALTER TABLE users DROP CONSTRAINT users_email_chk;
```

`NOT VALID` yalnızca yeni yazmaları kontrol eder ve hemen biter. `VALIDATE` tabloyu tarar, ama okuma ve yazmaya izin verir.

### 3. Index

```sql
CREATE INDEX CONCURRENTLY users_email_idx ON users (email);
```

Transaction bloğu içinde çalışmaz. Flyway’de bu script’i transaction dışı çalışacak şekilde ayarla. Yarıda kalırsa `INVALID` bir index bırakır, sil ve yeniden dene.

### Her DDL’den önce

```sql
SET lock_timeout = '5s';
```

`ALTER TABLE` çoğu biçimiyle bütün tabloyu kilitlemek ister. Uzun bir sorgu varsa bekler. ==Beklerken arkasındaki bütün sorgular da sıraya girer, yani milisaniyelik bir DDL siteyi durdurabilir.== `lock_timeout` vazgeçmesini sağlar, sonra yeniden denersin.

Sabit bir varsayılanla kolon eklemek PostgreSQL 11’den beri tabloyu yeniden yazmaz. `random()` gibi her satırda değişen bir varsayılan yazdırır.

### Süreç

Migration’ı deploy’dan önce ayrı bir CI adımında çalıştır, her sunucunun açılışında değil. Geri dönüş genelde yeni bir düzeltme migration’ıdır, eskiyi geri sarmak değil.

## Aklında kalsın

- Eski ve yeni kod aynı anda çalışır.
- Ekle, ikisine yaz, taşı, okumayı değiştir, sil.
- Büyük veriyi parça parça güncelle.
- `NOT VALID`, `CONCURRENTLY`, `lock_timeout`.

## Tuzaklar

- Yeniden adlandırmayı kod değişikliğiyle aynı deploy’da yapmak.
- 40 milyon satırı tek `UPDATE` ile doldurmak.
- Üretilen SQL’i okumadan çalıştırmak.

## Devamı sorulabilir

- Yoğun bir tabloda `int` kolonu `bigint`’e nasıl çevirirsin?
- Migration yarıda kalırsa deploy ne yapmalı?
