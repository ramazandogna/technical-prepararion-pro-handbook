# Kapı 06 — PostgreSQL internals

> Durum: ☐ açık · Kanıt: [`evidence/DB_PERF.md`](../evidence/DB_PERF.md) · Faz: Sistem neden böyle davranıyor

## Amaç

SQL yazmak değil, veritabanının neden yavaşladığını bulup düzeltebilmek.

## Neden bu kapı

Üretimdeki yavaşlıkların çoğunun kaynağı veritabanıdır ve çoğu, doğru index veya
yeniden yazılmış tek bir query ile çözülür. Bu kapı, "yavaş" şikâyetini ölçülebilir
bir plana çevirme becerisi kazandırır — ve bu beceri her backend mülakatında sorulur.

## Konu anlatımı

<!-- Sıra bu kapıya geldiğinde doldurulacak. -->

İşlenecek başlıklar:

- **Sayfa ve tuple** — verinin 8 KB'lık sayfalarda tutulması; neden satır sayısı değil
  sayfa sayısı önemli.
- **B-Tree index** — nasıl aranır, neden sıralı erişim ucuz, index'in yüksekliği.
- **Composite index ve kolon sırası** — soldan-öne (leftmost prefix) kuralı.
  `(a, b)` index'i `WHERE b = ?` için neden işe yaramaz.
- **Diğer index tipleri** — GIN (full text, jsonb), BRIN (zaman serisi), partial index,
  covering index (`INCLUDE`), expression index.
- **Query planner** — maliyet tabanlı seçim; istatistikler (`ANALYZE`), `n_distinct`,
  seçicilik tahmini. Planner'ın yanılması ve `EXPLAIN` çıktısında bunu görmek
  (tahmini satır ≠ gerçek satır).
- **`EXPLAIN` vs `EXPLAIN ANALYZE`** — ikincisi query'yi gerçekten çalıştırır.
  `BUFFERS` ekle: kaç sayfa okundu, kaçı cache'ten geldi.
- **Scan tipleri** — Seq Scan, Index Scan, Index Only Scan, Bitmap Heap Scan.
  Seq Scan her zaman kötü değildir; tablonun büyük kısmını okuyorsan en hızlısıdır.
- **Join stratejileri** — Nested Loop, Hash Join, Merge Join; hangisi ne zaman seçilir.
- **Transaction ve isolation** — Read Committed (Postgres varsayılanı), Repeatable Read,
  Serializable. Dirty read / non-repeatable read / phantom read / write skew.
- **MVCC** — her satırın birden çok sürümü; okuyucu yazarı bloke etmez.
  Bunun bedeli: ölü tuple'lar ve **bloat**.
- **VACUUM / autovacuum** — ölü tuple temizliği, transaction ID wraparound.
- **Kilitler** — satır kilidi vs tablo kilidi, `SELECT FOR UPDATE`, `pg_locks`,
  `ALTER TABLE`'ın sessizce tabloyu kilitlemesi.
- **WAL** — dayanıklılığın nasıl sağlandığı, checkpoint, replikasyonun temeli.
- **Connection pooling** — her bağlantı bir process; neden 500 bağlantı kötüdür,
  pgbouncer ne yapar.
- **Normalizasyon / denormalizasyon** — ne zaman bilinçli olarak veri tekrar edilir.
- **N+1** — ORM'in en pahalı sessiz hatası.

## Görevler

- [ ] En az 5 milyon satırlık gerçekçi bir veri seti üret.
- [ ] Bilerek kötü bir query yaz; `EXPLAIN ANALYZE` çıktısını satır satır oku ve yorumla.
- [ ] Sequential scan'i index scan'e çevir; öncesi/sonrası süreyi kaydet.
- [ ] Composite index'te kolon sırasının neden önemli olduğunu deneyle göster.
- [ ] Index'in yazma performansına maliyetini ölç — index bedava değil.
- [ ] Isolation level'ları değiştirerek eşzamanlı yazma testleri yap; phantom/non-repeatable read gör.
- [ ] MVCC, VACUUM ve tablo şişmesini (bloat) gözlemle.
- [ ] Connection pool boyutunu değiştirip throughput eğrisini çıkar.
- [ ] N+1 query'yi tespit et ve çöz.

## Deneyler

<!-- Doldurulacak. Çekirdek fikirler: -->

1. **Veri üretimi** —
   ```sql
   INSERT INTO events (user_id, type, payload, created_at)
   SELECT (random()*100000)::int,
          (ARRAY['view','click','buy'])[1+floor(random()*3)],
          jsonb_build_object('n', i),
          now() - (random() * interval '365 days')
   FROM generate_series(1, 5000000) i;
   ANALYZE events;
   ```
2. **Plan okuma** — `EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)` ile başla.
   Her satırda üç şeye bak: node tipi, `rows=` (tahmin) vs `actual rows=`, `loops=`.
   Tahmin ile gerçek arasında 10x+ fark varsa planner yanılıyor — sebebi genelde
   eksik `ANALYZE` veya korele kolonlar.
3. **Seq Scan → Index Scan** — filtreli bir query'yi index'siz ölç, index ekle, tekrar ölç.
   Sonra filtreyi tablonun %50'sini seçecek şekilde genişlet: planner index'i kullanmayı
   bıraktı mı? Neden haklı?
4. **Kolon sırası** — `(user_id, created_at)` index'i ile üç query dene:
   `WHERE user_id=?`, `WHERE user_id=? AND created_at>?`, `WHERE created_at>?`.
   Üçüncüsünde ne oldu? Bu, leftmost prefix kuralının ispatı.
5. **Index'in yazma maliyeti** — 0, 1, 3, 6 index'li aynı tabloya 100.000 satır
   `INSERT` süresini ölç. Eğriyi çıkar. "Her ihtimale karşı index ekleyelim"
   cümlesinin bedeli budur.
6. **Isolation** — iki `psql` oturumu aç, yan yana çalıştır:
   - Read Committed'da non-repeatable read'i gör.
   - Repeatable Read'e geç, aynı senaryoyu tekrarla — okuma sabit kaldı mı?
   - Serializable'da write skew senaryosu kur, `could not serialize access` hatasını al.
   Bu hatayı uygulamanın nasıl karşılaması gerektiğini yaz (retry).
7. **MVCC ve bloat** — 1 milyon satırı 5 kez `UPDATE` et. `pg_stat_user_tables`'ta
   `n_dead_tup` ve tablo boyutunu (`pg_total_relation_size`) izle.
   `VACUUM` sonrası ne değişti? `VACUUM FULL` sonrası? (İkincisi tabloyu kilitler — neden?)
8. **Connection pool eğrisi** — pool `max` değerini 1/5/10/25/50/100 yaparak aynı
   yükü ölç. Throughput bir yerden sonra **düşüyor**. O tepe noktası neden orada?
9. **N+1** — ORM ile listeleme yapan bir endpoint'i `log_statement = 'all'` açıkken
   çağır, kaç query gitti say. `JOIN` veya dataloader ile çöz, tekrar say.

## Kanıt dosyası

`evidence/DB_PERF.md` — her optimizasyon için sabit format:

```markdown
### Query: <kısa ad>
**Önce:** plan özeti + süre + okunan sayfa
**Değişiklik:** ne yaptım
**Sonra:** plan özeti + süre + okunan sayfa
**Neden işe yaradı:** tek paragraf
```

Ayrıca: index yazma maliyeti eğrisi, isolation deneylerinin adım adım çıktısı,
bloat öncesi/sonrası tablo boyutu, pool boyutu → throughput eğrisi.

## Kapıyı geçme ölçütü

Yavaş bir query verildiğinde planı okuyup nedenini ve çözümünü söyleyebiliyorsun.

## Kaynaklar

- [Use The Index, Luke!](https://use-the-index-luke.com/) — index konusunun en iyi ücretsiz kaynağı.
- [PostgreSQL — Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html)
- [explain.depesz.com](https://explain.depesz.com/) ve [explain.dalibo.com](https://explain.dalibo.com/) — plan görselleştirme.
- [PostgreSQL — Transaction Isolation](https://www.postgresql.org/docs/current/transaction-iso.html)
- [PostgreSQL — Routine Vacuuming](https://www.postgresql.org/docs/current/routine-vacuuming.html)
- [The Art of PostgreSQL](https://theartofpostgresql.com/) (Dimitri Fontaine) — ücretli ama sorgu tasarımı için değerli.
- [`pg_stat_statements`](https://www.postgresql.org/docs/current/pgstatstatements.html) — üretimde en yavaş query'leri bulmanın standart yolu.
- [Postgres Wiki — Number Of Database Connections](https://wiki.postgresql.org/wiki/Number_Of_Database_Connections) — pool boyutu tartışması.
