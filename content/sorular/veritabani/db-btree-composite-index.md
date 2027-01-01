---
id: db-btree-composite-index
baslik: Composite index’te kolon sırası neden önemli? Hangi sorgular index’i kullanır?
soru_en: Given an index on (customer_id, status, created_at), which of these queries can use it efficiently, and what do indexes cost?
konu: veritabani
zorluk: orta
onem: sart
tur: kavram
dakika: 8
etiketler: ["index","b-tree","composite-index","postgresql","performans"]
kaynaklar: ["ios:db-btree-composite-index","sbe:be-data-index"]
ilgili: ["db-explain-analyze","db-pg-index-types","be-int-cursor-pagination"]
sahip: w5
---
## Soru

`CREATE INDEX ON orders (customer_id, status, created_at)` var. Hangi sorgular bu index’i verimli kullanır? Index nasıl çalışır ve bedeli ne?

```sql
-- A
SELECT * FROM orders WHERE customer_id = 42 AND status = 'paid';
-- B
SELECT * FROM orders WHERE status = 'paid';
-- C
SELECT * FROM orders WHERE customer_id = 42 ORDER BY created_at DESC LIMIT 10;
-- D
SELECT * FROM orders WHERE customer_id = 42 AND status = 'paid'
  AND created_at > now() - interval '7 days';
-- E
SELECT * FROM orders WHERE lower(status) = 'paid' AND customer_id = 42;
```

## İpuçları

1. Soyada, sonra ada göre sıralı bir telefon rehberi düşün. Hangi arama hızlıdır?
2. Index en soldan başlayarak işe yarar: önce müşteri, sonra müşteri ve durum, sonra üçü.
3. C’de `status` verilmemiş. 42 numaralı müşterinin satırları tarihe göre mi dizili, yoksa önce duruma göre mi?
4. E’de index’te `status` var, `lower(status)` yok.

## Kısa cevap

Composite index kolonlara soldan sağa sıralıdır, bu yüzden en soldaki kolonlardan başlayan koşullarda verimlidir. A ve D iyi kullanır; B başlangıç noktası bulamaz, C bulur ama sıralama yapar, E yalnızca `customer_id`’yi kullanır. ==Eşitlik kolonlarını başa, aralık ya da sıralama kolonunu sona koy.==

## Cevap

### Nasıl çalışır?

B-tree, anahtarları sıralı tutan dengeli bir ağaçtır. Arama kökten yaprağa birkaç sayfada iner, sonra sıralı yapraklarda ilerler.

```text
(42, paid,     2027-01-03)
(42, paid,     2027-01-09)
(42, refunded, 2027-01-01)
(43, paid,     2027-01-02)
```

### Sorgular

| | Sonuç | Neden |
|---|---|---|
| A | Verimli | İlk iki kolonda eşitlik, dar bir bölüm |
| B | Verimsiz | `paid` satırları bütün müşterilere dağılmış |
| C | Kısmen | Müşteriyi bulur, ama satırlar önce duruma göre dizili. Sıralama yapar |
| D | En iyi | Eşitlik, eşitlik, son kolonda aralık |
| E | Kısmen | `lower(status)` index’teki değerle eşleşmez |

PostgreSQL 18 ve sonrası B gibi sorgularda skip scan yapabilir: ilk kolonun her değeri için ayrı arama. Bu yalnızca ilk kolonda az sayıda farklı değer varsa işe yarar. Binlerce müşteride güvenme.

C ve E için düzeltme:

```sql
CREATE INDEX CONCURRENTLY orders_customer_created ON orders (customer_id, created_at DESC);
CREATE INDEX CONCURRENTLY orders_customer_lower_status ON orders (customer_id, lower(status));
```

`CONCURRENTLY` index kurulurken yazmaları bloklamaz.

### Index’i devre dışı bırakan kalıplar

```sql
WHERE lower(email) = 'a@b.com'   -- expression index gerekir
WHERE name LIKE '%ali'           -- baştaki joker, trigram index gerekir
WHERE user_id::text = '42'       -- kolona tip dönüşümü
```

==Kolonu bir fonksiyona sokarsan sıradan index o kolonu bulamaz.==

### İşe yarayan türler

- **Covering index:** Gereken kolonlar index’teyse tabloya gidilmez (index-only scan). `INCLUDE (total)` ile eklersin.
- **Partial index:** `WHERE deleted_at IS NULL` gibi yalnızca kullanılan satırlar için. Daha küçüktür.
- **Foreign key kolonları:** PostgreSQL kendiliğinden index koymaz. Join ve üst kaydı silme yavaşlar.

MySQL InnoDB’de tablo primary key’e göre dizilir. PostgreSQL’de satırlar ayrı bir yığında durur, index’ler oraya işaret eder.

### Bedeli

Her `INSERT`, çoğu `UPDATE` ve index’teki kayıtlar için `DELETE` sonrası temizlik daha çok iş üretir. Index disk ve bellek kullanır. Kullanılmayanları bul:

```sql
SELECT relname, indexrelname, idx_scan
FROM pg_stat_user_indexes
WHERE idx_scan = 0;
```

Silmeden önce unique constraint için mi var, replikada mı kullanılıyor, kontrol et.

### Gerçek bir durum

“Son 20 ödenmiş sipariş” listesi yavaşsa plana bak. `(status, created_at DESC)` index’i eşitlik ve sıralamayı karşılar, veritabanı 20 satır okuyup durur. Tahminle index ekleme, önce ve sonra `EXPLAIN ANALYZE` çalıştır.

## Aklında kalsın

- Index soldan sağa sıralı bir listedir.
- Eşitlik önce, aralık ya da sıralama sonda.
- Kolona fonksiyon uygularsan expression index gerekir.
- Her index yazmayı yavaşlatır.

## Tuzaklar

- Kolon sırasının fark etmediğini söylemek.
- Her kolona ayrı index koymak.

## Devamı sorulabilir

- Planner uygun bir index’i ne zaman kullanmaz?
- `(a, b)` index’i varken `(a)` index’ine gerek var mı?
