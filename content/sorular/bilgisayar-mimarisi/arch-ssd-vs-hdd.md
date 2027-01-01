---
id: arch-ssd-vs-hdd
baslik: SSD ve HDD farkı veritabanını nasıl etkiler? Hangi ifadeler doğru?
soru_en: Which statements about SSDs, HDDs and fsync are true, and what do they mean for a database?
konu: bilgisayar-mimarisi
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 5
etiketler: ["ssd","hdd","fsync","postgresql","iops"]
kaynaklar: ["ios:arch-ssd-vs-hdd"]
ilgili: ["arch-ram-vs-storage-page-cache","arch-latency-numbers"]
sahip: w4
---
## Soru

Doğru olanları seç ve veritabanı açısından sonucunu söyle:

- a) HDD’de rastgele okuma, kafanın hareketi ve plakanın dönmesi yüzünden yavaştır
- b) SSD’de rastgele ve sıralı okuma tamamen aynı hızdadır
- c) `fsync` veriyi kalıcı depoya zorlar ve commit hızını sınırlar
- d) SSD dolu bir sayfanın üstüne doğrudan yazamaz, önce silinmiş bloğa yazar

## İpuçları

1. HDD mekaniktir, SSD’de hareketli parça yoktur.
2. Page cache’teki veri elektrik kesilince ne olur? Commit sözü nasıl tutulur?
3. “Tamamen aynı” gibi kesin ifadelere dikkat et.

## Kısa cevap

a, c ve d doğru. SSD rastgele erişimde HDD’den çok hızlıdır, ama büyük sıralı okuma SSD’de de daha verimlidir. ==Veritabanında commit hızını çoğu zaman diskin okuma hızı değil, `fsync` gecikmesi belirler.==

## Cevap

### Karşılaştırma

| | HDD | NVMe SSD |
|---|---|---|
| Rastgele okuma gecikmesi | ~5 ile 10 ms | ~20 ile 100 µs |
| Rastgele IOPS | ~100 ile 200 | Yüz binler |
| Sıralı okuma | ~150 ile 250 MB/s | GB/s düzeyi |
| Zayıf yanı | Mekanik hareket | Sınırlı yazma ömrü |

IOPS, saniyede yapılan okuma yazma işlemi sayısıdır.

### SSD neden üstüne yazamaz?

Flash hücre, yeniden yazılmadan önce blok halinde silinmelidir. Disk denetleyicisi yeni veriyi silinmiş bloğa yazar, eskisini geçersiz sayar ve arka planda temizler. Sonuçta diske, senin yazdığından fazlası yazılır: **write amplification**. Küçük ve dağınık yazmalar ömrü kısaltır.

### fsync

```text
COMMIT ─► WAL kaydı page cache’e ─► fsync ─► kalıcı depo ─► "commit tamam"
```

WAL (write-ahead log), değişikliğin önce sıralı bir günlüğe yazılmasıdır. `fsync` olmadan elektrik kesilirse onaylanmış işlem kaybolabilir.

- Her commit bir `fsync` bekler. Tek tek `INSERT` yerine bir transaction’da toplu yazmak bu yüzden hızlıdır.
- PostgreSQL aynı anda gelen commit’leri tek `fsync` ile yazabilir (group commit).
- `synchronous_commit = off` son anda onaylanan birkaç işlemi kaybetme riskiyle hız verir. Veri bozulmaz ama ödeme tablosunda kullanılmaz.

### Pratik

- Bulut diski ağ üzerinden gelir, gecikmesi yerel NVMe’den yüksektir ve IOPS sınırı vardır. Yük artınca önce sınıra dayanıp dayanmadığına bak.
- Veritabanını container’ın geçici dosya sisteminde çalıştırma, volume kullan.
- ==En hızlı disk okuması, hiç yapılmayandır:== sık kullanılan veriyi RAM’de tut.

## Aklında kalsın

- HDD’de rastgele erişim milisaniye, SSD’de mikrosaniye.
- `fsync` dayanıklılığın bedelidir.
- SSD’de de toplu ve sıralı yazmak iyidir.

## Tuzaklar

- “SSD varken index’e gerek yok” demek.

## Devamı sorulabilir

- LSM tree yazmayı neden hızlandırır?
- `EXPLAIN (ANALYZE, BUFFERS)` diske gidildiğini nasıl gösterir?
