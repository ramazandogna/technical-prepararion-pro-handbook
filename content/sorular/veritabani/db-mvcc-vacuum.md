---
id: db-mvcc-vacuum
baslik: PostgreSQL’de sildiğin satırlar neden yer kaplar? MVCC ve VACUUM’u anlat
soru_en: You deleted half the rows but the PostgreSQL table did not shrink. Explain MVCC, VACUUM, bloat and transaction id wraparound.
konu: veritabani
zorluk: zor
onem: iyi
tur: kavram
dakika: 9
etiketler: ["postgresql","mvcc","vacuum","bloat","wraparound"]
kaynaklar: ["repo:software-engineering-roadmap/gates/06-postgresql.md"]
ilgili: ["db-isolation-levels","db-explain-buffers","db-locks-deadlocks"]
sahip: w5
---
## Soru

Tablonun yarısını sildin ama diskte **boyutu değişmedi**, sorgular da hızlanmadı. Neden? MVCC ve VACUUM nasıl çalışır?

## İpuçları

1. Silme anında başka bir transaction o satırı hâlâ okuyor olabilir.
2. PostgreSQL’de `UPDATE` satırı yerinde değiştirmez. Ne yapar?
3. Ölü satırları toplayan iş var. Alanı işletim sistemine mi geri verir, tabloya mı?
4. Dün açılıp unutulan bir transaction bu temizliği nasıl etkiler?

## Kısa cevap

PostgreSQL satırı hemen silmez, eski sürüm olarak işaretler; çünkü başka transaction’lar onu hâlâ görebilir. Buna MVCC denir ve okuyanla yazanın birbirini beklememesini sağlar. ==VACUUM ölü sürümlerin yerini yeniden kullanıma açar, ama dosyayı çoğu zaman küçültmez.==

## Cevap

### Satır sürümleri

Her satır sürümünde iki gizli alan vardır: `xmin` onu oluşturan, `xmax` onu silen transaction.

```sql
UPDATE accounts SET balance = 90 WHERE id = 1;
```

```text
eski sürüm  balance=100  xmin=500  xmax=742     742'den önce başlayanlar bunu görür
yeni sürüm  balance=90   xmin=742  xmax=0       742 commit edince yeniler bunu görür
```

Yani `UPDATE`, ekleme ve silmenin toplamıdır. Okuyan kilit beklemez, kendine uygun sürümü seçer.

Bu sonuçları doğurur:

- Sık güncellenen tablo şişer (bloat).
- `COUNT(*)` görünürlüğü kontrol etmek için satırları ya da index’i gezmek zorundadır.
- Transaction geri alınınca da ölü satır kalır.

### VACUUM ne yapar?

1. Kimsenin göremeyeceği ölü sürümlerin yerini yeniden kullanıma açar.
2. Visibility map’i günceller. Index-only scan buna dayanır.
3. Eski transaction id’lerini dondurur (freeze).
4. `ANALYZE` ile birlikte istatistikleri tazeler.

Autovacuum bunu kendisi yapar. Varsayılan eşik yaklaşık 50 satır ve tablonun yüzde 20’sidir. 100 milyon satırlık tabloda 20 milyon ölü satır beklemek çoktur, tabloya özel düşür:

```sql
ALTER TABLE events SET (autovacuum_vacuum_scale_factor = 0.02);
```

### Alanı diske geri vermek

| Komut | Alan | Kilit |
|---|---|---|
| `VACUUM` | Tablo içinde yeniden kullanılır | Okuma ve yazma sürer |
| `VACUUM FULL` | Diske döner | `ACCESS EXCLUSIVE`, herkes bekler |
| `REPACK (CONCURRENTLY)`, PostgreSQL 19 | Diske döner | Yalnızca sondaki değişim anında |

Eski sürümlerde son satırın yerini `pg_repack` eklentisi tutar. Eski veriyi düzenli siliyorsan tabloyu tarihe göre böl. `DROP` ile bir bölümü atmak anında yer açar ve ölü satır bırakmaz.

### VACUUM neden yetişemez?

==Açık kalan eski bir transaction, ondan sonra ölen hiçbir satırın temizlenmesine izin vermez.== Sık nedenler: `idle in transaction` bağlantı, saatlerce süren rapor, unutulmuş replication slot.

```sql
SELECT pid, state, now() - xact_start AS sure, query
FROM pg_stat_activity
WHERE xact_start IS NOT NULL
ORDER BY xact_start LIMIT 5;

SELECT relname, n_live_tup, n_dead_tup, last_autovacuum
FROM pg_stat_user_tables ORDER BY n_dead_tup DESC LIMIT 10;
```

`idle_in_transaction_session_timeout` ver.

### Wraparound

Transaction id 32 bittir. Yaklaşık 2 milyar işlemden sonra eski satırlar “gelecekte” görünürdü. Freeze bunu önler. Autovacuum kapalı olsa bile tablo yaşı 200 milyonu geçince bu iş için zorla başlar. Temizlik hiç yapılamazsa PostgreSQL veriyi korumak için yeni yazma transaction’larını reddeder. Autovacuum’u kapatma.

### HOT update

Değişen kolon hiçbir index’te yoksa ve sayfada yer varsa yeni sürüm aynı sayfaya yazılır, index’e dokunulmaz. Sık güncellenen kolona gereksiz index eklememek için iyi bir neden.

## Aklında kalsın

- `UPDATE` yeni sürüm yazar.
- VACUUM yeri tabloya geri verir, diske değil.
- Uzun transaction temizliği durdurur.
- Autovacuum’u kapatma, ayarla.

## Tuzaklar

- Canlı tabloda `VACUUM FULL` çalıştırmak.
- Büyük tabloda tek seferde milyonlarca satır silmek. Parçala ya da bölümle.

## Devamı sorulabilir

- Index de şişer mi, nasıl düzeltirsin?
- MySQL InnoDB eski sürümleri nerede tutar?
