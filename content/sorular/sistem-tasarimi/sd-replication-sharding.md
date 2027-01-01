---
id: sd-replication-sharding
baslik: Replication ve sharding farkı ne, shard key nasıl seçilir?
soru_en: Explain the difference between replication and sharding. What does each solve, what new problems does it create, and how do you pick a shard key?
konu: sistem-tasarimi
zorluk: orta
onem: sart
tur: karsilastirma
dakika: 8
etiketler: ["replication","sharding","partitioning","postgresql","consistent-hashing"]
kaynaklar: ["ios:sd-replication-sharding","sbe:be-arch-replication-sharding"]
ilgili: ["be-arch-consistency","sd-cap-pacelc","sd-scaling-load-balancing"]
sahip: w6
---
## Soru

Replication ile sharding arasındaki farkı anlat. Her biri hangi sorunu çözer, hangi yeni sorunu getirir? Shard key’i nasıl seçersin?

## İpuçları

1. Biri aynı veriyi çoğaltır, diğeri farklı veriyi dağıtır. Hangisi yazma kapasitesini artırır?
2. Kullanıcı profilini kaydedip sayfayı yeniledi, eski halini gördü. Ne oldu?
3. İyi bir anahtar yükü eşit dağıtır ve çoğu sorguyu tek shard’da tutar. B2B SaaS’ta bu ne olabilir?
4. Sharding’den önce denenecek daha ucuz adımları sırala.

## Kısa cevap

Replication aynı verinin kopyalarını tutar, okuma ölçeği ve erişilebilirlik sağlar. Sharding veriyi böler, yazma ve depolama ölçeği sağlar. ==Replica eklemek yazma kapasitesini artırmaz.==

## Cevap

### İki fikir yan yana

```text
replication                      sharding
primary [A B C D]                shard 1 [A B]
  -> replica [A B C D]           shard 2 [C D]
  -> replica [A B C D]
yazma tek yerde, okuma çok       yazma da bölünür
```

Gerçek sistemde birlikte kullanılırlar: her shard’ın kendi replica’ları olur.

### Replication

Yazma primary’ye gider, değişiklik kaydı replica’lara akar (PostgreSQL’de streaming replication). Primary düşerse bir replica yükseltilir.

- **Senkron**: commit, replica’nın onayını bekler. Veri kaybı riski düşer, yazma yavaşlar. Tek senkron replica düşerse yazmalar bekler.
- **Asenkron**: beklemez, hızlıdır. Failover’da son yazmalar kaybolabilir ve replica geriden gelir (replication lag).

Lag’in görünen yüzü “kaydettim ama listede yok” şikayetidir. Çözümü **read-your-own-writes**: yazan kullanıcının okumasını birkaç saniye primary’ye yönlendir ya da replica’nın yazdığın noktaya (LSN) ulaştığını kontrol et.

Çok liderli ya da lidersiz sistemler birden çok yerde yazma kabul eder, karşılığında çakışma çözümü ister. Lidersiz sistemde `W + R > N` seçilirse okuma ve yazma kümeleri kesişir.

### Sharding

| Yöntem | Artısı | Eksisi |
|---|---|---|
| Range (tarih, id) | Aralık sorgusu hızlı | Bugünün yazmaları tek shard’a yığılır |
| Hash | Eşit dağılım | Aralık sorgusu bütün shard’lara gider |
| Directory (tenant → shard tablosu) | Büyük müşteriyi ayrı taşırsın | Eşleme tablosu da ayakta kalmalı |

Düz `hash(key) % N` kullanırsan N değişince verinin çoğu yer değiştirir. **Consistent hashing** ya da çok sayıda sanal bucket, yeni node eklenince yalnız bir payı taşır.

Yeni sorunlar: shard’lar arası JOIN ve transaction, yeniden dengeleme, global benzersiz id (UUIDv7, Snowflake) ve hot shard.

### Shard key seçimi

1. Çok farklı değer almalı ve yükü eşit dağıtmalı.
2. En sık sorguyla aynı olmalı. B2B’de `tenant_id`, kullanıcı verisinde `user_id`.
3. Sürekli artan bir değer olmamalı, olacaksa hash’lenmeli.

Dev bir tenant tek shard’ı doldurursa directory yöntemiyle onu kendi shard’ına taşırsın.

### Önce bunları dene

```text
index ve sorgu düzeltme -> dikey büyütme -> cache ve read replica
  -> tek veritabanı içinde partitioning -> sharding
```

Partitioning, tabloyu aynı PostgreSQL içinde parçalara böler. Eski ayın verisini silmek `DROP TABLE` kadar ucuz olur:

```sql
CREATE TABLE events (
  tenant_id bigint NOT NULL,
  created_at timestamptz NOT NULL,
  payload jsonb
) PARTITION BY RANGE (created_at);

CREATE TABLE events_2027_01 PARTITION OF events
  FOR VALUES FROM ('2027-01-01') TO ('2027-02-01');
```

==Sharding son çaredir, çünkü geri dönüşü çok pahalıdır.==

## Aklında kalsın

- Replication okuma ve erişilebilirlik, sharding yazma ve boyut içindir.
- Asenkron replica geriden gelir, kullanıcının kendi yazdığını primary’den oku.
- Shard key: eşit dağılım ve tek shard’da biten sorgu.
- Sıra: index, cache, replica, partition, en son shard.

## Tuzaklar

- Artan id ya da tarihle range sharding yapıp bütün yazmayı son shard’a yığmak.
- Replica’yı yedek saymak. Yanlışlıkla silinen satır replica’dan da saniyeler içinde silinir.

## Devamı sorulabilir

- Kesinti olmadan yeniden shard’lama nasıl yapılır?
- Tenant bazlı sistemde çok büyük tek müşteriyi nasıl ele alırsın?
