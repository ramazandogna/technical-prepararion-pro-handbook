---
id: db-pg-index-types
baslik: PostgreSQL’de B-tree dışında hangi index’i ne zaman kullanırsın?
soru_en: Beyond B-tree, when would you use GIN, GiST, BRIN, hash, partial or expression indexes in PostgreSQL?
konu: veritabani
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 7
etiketler: ["postgresql","index","gin","brin","partial-index"]
kaynaklar: ["repo:software-engineering-roadmap/gates/06-postgresql.md"]
ilgili: ["db-btree-composite-index","db-explain-analyze","be-data-sql-nosql"]
sahip: w5
---
## Soru

Dört sorgun var ve düz bir B-tree index hiçbirine tam uymuyor. Hangisi için ne kurarsın?

1. `attrs @> '{"renk": "mavi"}'` (`jsonb`)
2. `name ILIKE '%kablo%'`
3. 2 milyar satırlık log tablosunda bir günün kayıtları
4. `status = 'pending'`, satırların binde biri

## İpuçları

1. B-tree sıralı bir listedir. Ortasında “kablo” geçen kelimeyi sıralı listede bulabilir misin?
2. Bir `jsonb` değerinde çok sayıda parça var. Parçadan satıra giden ters bir dizin düşün.
3. Loglar zaten zaman sırasıyla yazılıyor. Her satırı index’lemek şart mı?

## Kısa cevap

`jsonb`, dizi ve metin parçaları için GIN; zaman sırasıyla yazılan dev tablo için BRIN; azınlıktaki satırlar için partial index kullanırım. ==Varsayılan hâlâ B-tree’dir; diğerleri B-tree’nin cevaplayamadığı soru içindir.== Her index yazmayı yavaşlattığı için ölçmeden eklemem.

## Cevap

### Dört çözüm

```sql
-- 1. jsonb içinde arama
CREATE INDEX ON products USING gin (attrs jsonb_path_ops);

-- 2. metnin ortasında arama: üç harflik parçalar
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX ON products USING gin (name gin_trgm_ops);

-- 3. zaman sırasıyla eklenen dev tablo
CREATE INDEX ON logs USING brin (created_at);

-- 4. yalnızca bekleyenler
CREATE INDEX ON jobs (created_at) WHERE status = 'pending';
```

### Türler

| Tür | Yapısı | Kullanım |
|---|---|---|
| B-tree | Sıralı ağaç | `=`, `<`, `>`, `ORDER BY`, `LIKE 'abc%'` |
| GIN | Parçadan satıra ters dizin | `jsonb`, dizi, full text, `pg_trgm` |
| GiST | Kapsama ve yakınlık ağacı | Aralık çakışması, konum, exclusion kısıtı |
| BRIN | Blok grubu başına en küçük ve en büyük | Diskte sıralı dev tablo |
| Hash | 32 bit özet | Yalnız `=`, nadiren B-tree’den iyi |

`LIKE 'abc%'` için veritabanı `C` dışında bir dil sıralaması kullanıyorsa `text_pattern_ops` gerekir.

### BRIN neden küçük?

Her satırı değil, 128 sayfalık her grubun en küçük ve en büyük değerini tutar. Milyarlarca satır için birkaç MB olabilir. ==Karşılığında değerler diskte sıralı olmalıdır.== Satırlar karışık yazılıyorsa her grup her değeri içerir ve index işe yaramaz. Sıralılığı `pg_stats.correlation` gösterir, 1’e yakın olmalı.

### Partial index

Yalnızca koşula uyan satırları tutar: küçük, ucuz, hızlı. Sorgudaki koşul index’in koşulunu kapsamalıdır. Kural koymak için de kullanılır:

```sql
-- silinmemiş kullanıcılar arasında e-posta tek olsun
CREATE UNIQUE INDEX ON users (lower(email)) WHERE deleted_at IS NULL;
```

Aynı satırda **expression index** de var: `lower(email)`. Sorgu da aynı ifadeyi kullanmalı: `WHERE lower(email) = $1`.

### Bedeller

- GIN yazmada pahalıdır, bir satır onlarca dizin kaydı üretir. Sık güncellenen tabloda ölç.
- `pg_trgm` üç harften kısa aramalarda zayıftır.
- Kullanılmayan index’i bul ve sil:

```sql
SELECT relname, indexrelname, idx_scan, pg_size_pretty(pg_relation_size(indexrelid))
FROM pg_stat_user_indexes WHERE idx_scan = 0
ORDER BY pg_relation_size(indexrelid) DESC;
```

Silmeden önce okuma replikalarına da bak. Orada kullanılıyor olabilir. Unique index’ler taranmasa da kuralı korur.

## Aklında kalsın

- Varsayılan B-tree.
- İçinde parça arıyorsan GIN.
- Sıralı dev tablo: BRIN.
- Azınlık satırlar: partial index.

## Tuzaklar

- `ILIKE '%...%'` için B-tree ekleyip beklemek.
- Karışık sırayla yazılan kolona BRIN kurmak.

## Devamı sorulabilir

- Türkçe metin aramasında `I` ve `ı` nasıl bir sorun çıkarır?
- Arama ihtiyacı ne zaman ayrı bir arama motoru gerektirir?
