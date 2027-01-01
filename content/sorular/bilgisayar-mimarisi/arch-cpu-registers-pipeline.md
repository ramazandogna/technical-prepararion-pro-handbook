---
id: arch-cpu-registers-pipeline
baslik: CPU kodu nasıl yürütür? Sıralı dizi bu döngüyü neden hızlandırır?
soru_en: How does a CPU execute code: registers, pipeline, branch prediction, cores? Why can sorting an array make this loop faster?
konu: bilgisayar-mimarisi
zorluk: orta
onem: iyi
tur: kavram
dakika: 5
etiketler: ["cpu","pipeline","branch-prediction","performans"]
kaynaklar: ["ios:arch-cpu-registers-pipeline"]
ilgili: ["arch-cache-hierarchy-locality","os-concurrency-parallelism-scheduling"]
sahip: w4
---
## Soru

Aynı veri sıralı olduğunda bu döngü bazı dillerde ve derleyicilerde birkaç kat hızlanır. Yapılan iş aynıyken nedeni ne? Register, pipeline ve çok çekirdek kavramlarını da açıkla.

```c
for (int i = 0; i < n; i++)
  if (data[i] > 128) sum += data[i];
```

## İpuçları

1. CPU bir komut bitmeden sıradakilere başlar.
2. `if`’in sonucu henüz belli değilken hangi yolu hazırlayacak?
3. Yazı tura atıp tahmin etmekle, “99 kez hayır, sonra hep evet” serisini tahmin etmek arasındaki fark ne?

## Kısa cevap

Çekirdek komutu getirir, çözer, yürütür ve sonucu yazar, bu aşamaları üst üste bindirir. `if` gelince sonucu tahmin edip devam eder. ==Yanlış tahmin yapılan işi çöpe atar; sıralı veride dal neredeyse hep doğru tahmin edilir.==

## Cevap

### Temel döngü

1. **Fetch:** komutu bellekten al.
2. **Decode:** ne yapacağını çöz.
3. **Execute:** hesapla.
4. **Write back:** sonucu yaz.

**Register**’lar çekirdeğin içindeki en hızlı ve en küçük depodur. İşlemler çoğunlukla register üzerinde yapılır, RAM’deki değer önce oraya yüklenir.

### Pipeline

Aşamalar fabrika bandı gibi üst üste biner: biri yürürken diğeri çözülür, üçüncüsü getirilir. Modern çekirdek bir cycle’da birden çok komut başlatabilir ve bağımsız komutların sırasını değiştirebilir.

### Branch prediction

`if` gelince CPU beklemek yerine tahmin eder ve o yolu yürütmeye başlar. Yanlış çıkarsa yapılan iş atılır, bedeli yaklaşık 15 ile 20 cycle’dır.

- **Rastgele veri:** tahminlerin yarıya yakını yanlış.
- **Sıralı veri:** önce hep “hayır”, sonra hep “evet”. Tek kırılma noktası var.

Derleyici dalı tamamen kaldırabilir. O zaman sıralama fark yaratmaz:

```c
sum += (data[i] > 128) ? data[i] : 0;   // koşullu taşıma, tahmin gerekmez
```

Bu yüzden sonucu dile ve derleyici ayarına göre ölç. Sıralamanın kendi maliyetini de hesaba kat, tek geçiş için veriyi sıralamak kazandırmaz.

### Çok çekirdek

- Her çekirdeğin kendi register’ları ve genelde kendi L1, L2 cache’i vardır.
- **SMT (Hyper-Threading)** bir çekirdekte iki donanım thread’i çalıştırır, boş birimleri doldurur. İki çekirdek değildir, hız iki katına çıkmaz.
- ==Saat hızı 2000’lerin ortasından beri eskisi gibi artmıyor.== Kazanç çekirdek sayısından, geniş SIMD komutlarından ve cache’ten geliyor, yani yazılımın paralel ve cache dostu olması gerekiyor.

## Aklında kalsın

- Pipeline üst üste bindirir, dal onu riske atar.
- Tahmin edilebilir dal neredeyse bedavadır.
- SMT thread’i tam çekirdek değildir.

## Tuzaklar

- Web uygulamasındaki her `if`’i bu yüzden kaldırmaya çalışmak. Orada süre ağda ve veritabanında geçer.

## Devamı sorulabilir

- SIMD nedir?
- Spectre açığı bu tahmin mekanizmasını nasıl kullandı?
