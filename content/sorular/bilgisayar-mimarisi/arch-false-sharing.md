---
id: arch-false-sharing
baslik: False sharing nedir? Ayrı sayaçlar neden birbirini yavaşlatıyor?
soru_en: Two threads update two different counters and share no data, yet they slow each other down. Why, and how do you fix it?
konu: bilgisayar-mimarisi
zorluk: zor
onem: ek
tur: hata-bul
dakika: 6
etiketler: ["cpu-cache","false-sharing","java","concurrency"]
kaynaklar: ["repo:software-engineering-roadmap/gates/05-os-concurrency.md"]
ilgili: ["arch-cache-hierarchy-locality","be-conc-cas-atomic","os-concurrency-parallelism-scheduling"]
sahip: w4
---
## Soru

İki thread farklı sayaçlara yazıyor, ortak veri ve kilit yok. Yine de iki thread birlikteyken her biri, tek başına çalıştığından belirgin yavaş. Neden? Nasıl düzeltirsin?

```java
AtomicLongArray counters = new AtomicLongArray(2);

Runnable a = () -> { for (int i = 0; i < 50_000_000; i++) counters.incrementAndGet(0); };
Runnable b = () -> { for (int i = 0; i < 50_000_000; i++) counters.incrementAndGet(1); };
```

## İpuçları

1. CPU belleği değişken değişken değil, 64 byte’lık line’larla taşır.
2. 0 ve 1 numaralı eleman aynı line’da mı?
3. Bir çekirdek line’a yazınca diğerindeki kopyaya ne olmalı?

## Kısa cevap

İki sayaç aynı cache line’dadır: bir çekirdek yazınca diğerinin kopyası geçersiz olur ve line çekirdekler arasında gidip gelir. ==Veri paylaşılmadığı halde cache line paylaşıldığı için buna false sharing denir.== Çözüm, sayaçları ayrı line’lara koymaktır.

## Cevap

### Ne oluyor?

```text
cache line (64 byte): [ c0 | c1 | ............ ]
çekirdek 1 c0’a yazar ─► çekirdek 2’deki line geçersiz
çekirdek 2 c1’e yazar ─► çekirdek 1’deki line geçersiz
```

Çekirdekler, aynı line’ın tutarlı kalması için haberleşir (cache coherence). Program doğru sonuç verir, yalnız yavaştır. Bu yüzden testler yakalamaz.

### Düzeltme 1: araya boşluk koy

```java
AtomicLongArray counters = new AtomicLongArray(32);
// thread a: index 0, thread b: index 16
// aradaki 16 × 8 = 128 byte, ayrı line demektir
```

64 yerine 128 byte bırakmak iki nedenle güvenlidir: bazı işlemcilerde line daha büyüktür ve prefetcher komşu line’ı da getirebilir.

### Düzeltme 2: yerelde biriktir

```java
Runnable a = () -> {
  long local = 0;
  for (int i = 0; i < 50_000_000; i++) local++;
  counters.addAndGet(0, local);        // tek paylaşılan yazma
};
```

==En ucuz paylaşım, hiç yapılmayandır.== Mümkünse bu yolu seç.

### Düzeltme 3: hazır araç

`LongAdder` sayacı hücrelere böler ve hücreleri aynı line’a düşmeyecek şekilde yerleştirir.

### Nasıl ölçersin?

İki sürümü aynı makinede JMH ile karşılaştır. Linux’ta `perf c2c` paylaşılan line’ları gösterir. Sanal makinede ve çekirdek sayısı az olan CI’da fark görünmeyebilir.

### Ne zaman önemser?

Her çekirdekte saniyede milyonlarca yazma yapan kodda: sayaç, kuyruk, thread pool içi. Bir web endpoint’inde veritabanı turu bu farkın binlerce katıdır.

## Aklında kalsın

- Paylaşılan şey değişken değil, line’dır.
- Sonuç doğru, hız düşüktür.
- Yerelde biriktir, sonda bir kez yaz.

## Tuzaklar

- Race condition ile karıştırmak. Race yanlış sonuç verir, false sharing yavaşlık verir.

## Devamı sorulabilir

- Thread sayısı arttıkça sayacın yavaşlaması gerçek paylaşımdan mı, false sharing’den mi? Nasıl ayırırsın?
- Yalnız okunan veride false sharing olur mu? (Hayır, kopyalar geçersiz olmaz.)
