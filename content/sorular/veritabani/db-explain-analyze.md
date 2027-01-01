---
id: db-explain-analyze
baslik: Bu sorgu neden 2,4 saniye sürüyor? EXPLAIN ANALYZE çıktısını oku
soru_en: This query takes 2.4 seconds. Read the plan: what is wrong, and what would you change?
konu: veritabani
zorluk: zor
onem: iyi
tur: hata-bul
dakika: 8
etiketler: ["explain","postgresql","index","istatistik","performans"]
kaynaklar: ["ios:db-explain-analyze","sbe:be-data-query-optimization"]
ilgili: ["db-btree-composite-index","db-explain-buffers","db-mvcc-vacuum"]
sahip: w5
---
## Soru

Bu sorgu **2,4 saniye** sürüyor. Planı oku: sorun ne, neyi değiştirirsin? Genel olarak yavaş bir sorguyu nasıl bulup düzeltirsin?

```text
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM events WHERE account_id = 7 AND created_at > now() - interval '1 day';

Seq Scan on events  (cost=0.00..412000.00 rows=120 width=96)
                    (actual time=0.03..2398.1 rows=58210 loops=1)
  Filter: ((account_id = 7) AND (created_at > (now() - '1 day'::interval)))
  Rows Removed by Filter: 15941790
  Buffers: shared hit=1200 read=210800
Planning Time: 0.2 ms
Execution Time: 2405.3 ms
```

## İpuçları

1. 58 bin satır dönmek için kaç satır okunup atıldı?
2. Planlayıcı 120 satır bekledi, 58.210 geldi. Bu fark ne söyler?
3. Filtrede bir eşitlik, bir aralık var. Index’te hangisi önce gelir?
4. Canlı tabloda yazmaları durdurmadan index nasıl eklenir?

## Kısa cevap

Tablonun tamamı okunuyor ve satırların yüzde 99,6’sı atılıyor, çünkü filtreye uyan index yok. ==`(account_id, created_at)` index’ini `CONCURRENTLY` ile eklerim ve `ANALYZE` çalıştırırım.== Sonra planı yeniden okuyup index kullanıldığını ve tahminin gerçeğe yaklaştığını doğrularım.

## Cevap

### Planın söyledikleri

| Satır | Anlamı |
|---|---|
| `Seq Scan` | 16 milyon satırın hepsi okundu |
| `Rows Removed by Filter: 15941790` | Okunanın yüzde 99,6’sı boşa gitti |
| `rows=120` ve `rows=58210` | Tahmin 485 kat düşük |
| `read=210800` | Yaklaşık 1,6 GB, PostgreSQL belleği dışından geldi |

Bir sayfa 8 KB’tır: 210.800 × 8 KB ≈ 1,6 GB. Bu veri diskten ya da işletim sistemi önbelleğinden okunmuş olabilir, plan ikisini ayırmaz.

### Düzeltme

```sql
-- 1. eşitlik önce, aralık sonra
CREATE INDEX CONCURRENTLY events_account_created_idx
  ON events (account_id, created_at);

-- 2. istatistikleri tazele
ANALYZE events;
```

`CONCURRENTLY` yazmaları durdurmaz ama daha uzun sürer ve transaction içinde çalışmaz. Yarıda kalırsa geriye `INVALID` bir index bırakır, silip yeniden başla.

Beklediğin plan `Bitmap Heap Scan` ya da `Index Scan`, ve çok daha küçük `Buffers` değeridir.

### Tahmin neden bu kadar yanlış?

Hızlı büyüyen tabloda son günün satırları henüz istatistiğe girmemiş olabilir. `ANALYZE` çoğu zaman yeter. Yetmezse kolonun örneklemini büyüt:

```sql
ALTER TABLE events ALTER COLUMN account_id SET STATISTICS 1000;
ANALYZE events;
```

==`CREATE STATISTICS ... (dependencies)` burada yardım etmez==, çünkü yalnızca eşitlik koşullarında kullanılır. `created_at >` bir aralıktır. Şehir ve posta kodu gibi iki eşitlikte işe yarar.

Bu sorguda yanlış tahmin yavaşlığın asıl nedeni değil: uygun index olmadığı için planlayıcının başka yolu yoktu. Join içeren sorguda ise yanlış tahmin, yanlış join türü seçtirir.

### Sırayla teşhis

1. `pg_stat_statements` ile toplamda en çok zaman alan sorguyu bul. Tek seferde yavaş olan değil, çok çalışan da olabilir.
2. Üretime benzer veride planı al.
3. En içteki düğümden başla. Süreyi `loops` ile çarp: `actual time` tek tur içindir.
4. Tahmin ile gerçeğin ayrıldığı ilk düğümü bul.
5. Tek değişiklik yap, yeniden ölç.

### Diğer çareler

- `SELECT *` yerine gereken kolonlar. `INCLUDE` ile index-only scan mümkün olabilir.
- N+1’i kaldır. Sorgu hızlı ama 500 kez çalışıyor olabilir.
- Derin `OFFSET` yerine keyset pagination.
- Zamana göre büyüyen dev tabloda `created_at` ile bölümleme ya da BRIN index.

## Aklında kalsın

- Atılan satır sayısı eksik index’i gösterir.
- Tahmin ile gerçeği karşılaştır.
- Eşitlik önce, aralık sonra.
- `EXPLAIN ANALYZE` sorguyu gerçekten çalıştırır.

## Tuzaklar

- Üretimde `EXPLAIN ANALYZE DELETE` çalıştırmak. `BEGIN` ve `ROLLBACK` arasına al.
- Yalnızca `created_at` için index ekleyip bütün hesapların son gününü okumak.

## Devamı sorulabilir

- Seq scan ne zaman en iyi plandır?
- Aynı sorgu bir müşteride hızlı, diğerinde yavaşsa ne ararsın?
