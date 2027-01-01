---
id: db-explain-buffers
baslik: EXPLAIN çıktısında scan ve join türleri ile Buffers satırı ne anlatır?
soru_en: What do the scan types, join types and the Buffers line in EXPLAIN tell you?
konu: veritabani
zorluk: zor
onem: iyi
tur: kavram
dakika: 8
etiketler: ["postgresql","explain","buffers","join","scan"]
kaynaklar: ["repo:software-engineering-roadmap/gates/06-postgresql.md"]
ilgili: ["db-explain-analyze","db-btree-composite-index","db-mvcc-vacuum"]
sahip: w5
---
## Soru

Bir planı satır satır anlat. Scan ve join türleri ne demek? `Buffers` satırı süreden farklı olarak ne söyler?

```text
Nested Loop  (actual time=0.05..912.4 rows=48000 loops=1)
  Buffers: shared hit=191200 read=3100
  ->  Seq Scan on orders o  (actual time=0.02..41.0 rows=48000 loops=1)
  ->  Index Scan using users_pkey on users u  (actual time=0.016..0.017 rows=1 loops=48000)
```

## İpuçları

1. `users` düğümü 0,017 ms görünüyor. Kaç kez çalışmış?
2. Aynı sorguyu ikinci kez çalıştırınca süre düşer. Hangi sayı değişmez?
3. 48.000 satırı 48.000 ayrı aramayla mı, tek bir hash tablosuyla mı eşlemek ucuz?

## Kısa cevap

Scan türü verinin nasıl okunduğunu, join türü nasıl eşleştirildiğini gösterir. `Buffers` okunan 8 KB’lık sayfa sayısıdır. ==Süre önbelleğe göre değişir, dokunulan sayfa sayısı ise işin gerçek boyutunu verir.== Bu planda 48.000 tekrar eden index araması var, hash join muhtemelen daha ucuzdur.

## Cevap

### Önce loops

`actual time` ve `rows` tek turun ortalamasıdır:

```text
0,017 ms × 48.000 = 816 ms        sürenin neredeyse tamamı
```

Sayfa sayısı ise zaten bütün turların toplamıdır, çarpma.

### Scan türleri

| Tür | Nasıl | Ne zaman iyi |
|---|---|---|
| Seq Scan | Bütün tablo | Küçük tablo ya da satırların büyük kısmı |
| Index Scan | Index’ten tek tek satıra | Az satır |
| Index Only Scan | Yalnızca index | Bütün kolonlar index’te |
| Bitmap Heap Scan | Önce adresleri topla, sonra sayfa sırasıyla oku | Orta sayıda satır |

==Seq Scan kendi başına hata değildir.== Satırların yarısını okuyacaksan index’e gidip gelmek daha pahalıdır.

Index Only Scan’de `Heap Fetches` yüksekse visibility map eskidir, tabloyu `VACUUM` et.

### Join türleri

| Tür | Nasıl | Ne zaman iyi |
|---|---|---|
| Nested Loop | Dıştaki her satır için içeride ara | Dış taraf küçük, iç taraf index’li |
| Hash Join | Küçük tarafı hash tablosuna al, diğerini gez | Büyük tablolar, eşitlik |
| Merge Join | İki sıralı listeyi birlikte yürü | İkisi de zaten sıralı |

Planlayıcı Nested Loop’u genelde “dıştan az satır gelecek” diye düşünerek seçer. 10 bekleyip 48.000 gelirse plan kötüleşir. Bu yüzden tahmin ile gerçeği karşılaştır.

### Buffers

```text
shared hit=191200   PostgreSQL belleğinde bulundu
shared read=3100    dışarıdan istendi: işletim sistemi önbelleği ya da disk
dirtied, written    değiştirilen ve yazılan sayfalar
temp read/written   sıralama ya da hash belleğe sığmadı, diske taştı
```

`hit` bedava değildir: 191.200 sayfa 1,5 GB’lık bellek dolaşmasıdır. İyileştirme öncesi ve sonrası bu sayıyı karşılaştır. Önbellek sıcak diye süre aldatabilir.

PostgreSQL 18 ve sonrasında `EXPLAIN ANALYZE` bunu kendiliğinden gösterir. Eskilerde `EXPLAIN (ANALYZE, BUFFERS)` yaz.

### Belleğe sığmayan iş

```text
Sort Method: external merge  Disk: 84000kB
Hash  Batches: 8
```

İkisi de `work_mem` yetmedi demektir. Yalnızca o sorgu için artır:

```sql
BEGIN;
SET LOCAL work_mem = '128MB';
SELECT ...;
COMMIT;
```

Bütün sunucuda yükseltme. Sınır her sıralama ve hash düğümü içindir, yüz bağlantıyla bellek biter.

### Bir varsayımı denemek

`SET LOCAL enable_nestloop = off` ile planlayıcının diğer seçimini gör ve ölç. Bu bir teşhis aracıdır, üretim çözümü değil. Kalıcı çözüm istatistik, index ya da sorguyu değiştirmektir.

## Aklında kalsın

- Süreyi `loops` ile çarp, sayfaları çarpma.
- Seq Scan bazen doğru seçimdir.
- Nested Loop küçük dış taraf ister.
- `temp` ya da `Batches` > 1: bellek yetmedi.

## Tuzaklar

- `cost` değerini milisaniye sanmak. Birimsiz bir tahmindir.
- İlk ve ikinci çalıştırmanın süresini karşılaştırıp “hızlandı” demek.

## Devamı sorulabilir

- `LIMIT 10` eklemek planı neden tamamen değiştirebilir?
- Üretimdeki planı, sorgu yavaşladığı anda nasıl yakalarsın?
