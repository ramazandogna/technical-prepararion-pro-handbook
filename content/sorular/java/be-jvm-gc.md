---
id: be-jvm-gc
baslik: Garbage collection nasıl çalışır ve hangi GC’yi ne zaman seçersin?
soru_en: How does garbage collection work on the JVM? Which collectors exist and how do you choose one?
konu: java
zorluk: orta
onem: sart
tur: kavram
dakika: 7
etiketler: ["java","jvm","gc","g1","zgc"]
kaynaklar: ["sbe:be-jvm-gc"]
ilgili: ["be-jvm-memory","be-lang-references","lang-gc-generational"]
sahip: w4
---
## Soru

JVM bir nesnenin çöp olduğuna nasıl karar verir? Young ve old generation ayrımı neden var? Serial, Parallel, G1 ve ZGC arasında nasıl seçim yaparsın?

## İpuçları

1. “Kullanılmayan nesne” ile “erişilemeyen nesne” aynı şey değil. GC hangisini ölçer?
2. Aramaya bir yerden başlamak gerekir: GC root’lar. Neler root olabilir?
3. Nesnelerin çoğu çok kısa yaşar. Bu bilgiyle heap’i nasıl bölersin?
4. Seçimi tek soruya indir: latency mi önemli, throughput mu?

## Kısa cevap

GC, root’lardan erişilemeyen nesneleri bulur ve belleklerini geri alır. Nesnelerin çoğu genç öldüğü için young generation sık ve ucuz, old generation seyrek toplanır. ==Varsayılan G1 çoğu servise yeter; çok kısa duraklama gerekiyorsa ZGC, toplu işte en yüksek throughput gerekiyorsa Parallel GC seçilir.==

## Cevap

### Çöp nasıl bulunur?

GC root’lar stack’teki referanslar, static alanlar, aktif thread’ler ve JNI referanslarıdır. GC buralardan başlayıp referansları izler:

1. **Mark:** erişilebilen nesneleri işaretler.
2. **Sweep ya da copy:** kalanların yerini geri alır.
3. **Compact:** yaşayan nesneleri yan yana taşır, parçalanmayı giderir.

İki nesne yalnızca birbirini gösteriyorsa ikisi de toplanır, çünkü root’tan yol yoktur.

### Generation’lar

Yeni nesne Eden’de doğar. Minor GC’den sağ çıkan survivor alanına geçer, yeterince GC atlatan old generation’a taşınır. Minor GC’nin maliyeti çöpün miktarına değil **yaşayan** nesnelere bağlıdır, bu yüzden ucuzdur.

**Stop-the-world**, GC’nin uygulama thread’lerini durdurduğu andır. Kullanıcının gördüğü p99 gecikmesi buradan etkilenir.

### Hangi GC?

| GC | Ne zaman | Bayrak |
|---|---|---|
| Serial | Çok küçük heap, tek çekirdek | `-XX:+UseSerialGC` |
| Parallel | Batch iş, throughput öncelikli | `-XX:+UseParallelGC` |
| G1 | Genel amaçlı servis, varsayılan | `-XX:+UseG1GC` |
| ZGC | Büyük heap, 1 ms altı duraklama hedefi | `-XX:+UseZGC` |

- G1 heap’i bölgelere ayırır ve duraklama hedefine göre çalışır: `-XX:MaxGCPauseMillis=200`.
- ZGC işin çoğunu uygulama çalışırken yapar. Karşılığında biraz throughput kaybedersin.
- Shenandoah da düşük gecikme içindir, ama her JDK dağıtımında bulunmaz.
- CMS, Java 14’te kaldırıldı.
- Java 27’ye kadar JVM, az çekirdekli ya da az bellekli makinede varsayılan olarak **Serial** seçerdi. Küçük container’da G1 çalıştığını sanma, bayrakla belirt. Java 27 ile G1 her ortamda varsayılan oldu.

### Java’da memory leak olur mu?

Olur. ==GC erişilemeyeni toplar, unutulanı değil.== Sınırsız büyüyen static `Map`, kaldırılmayan listener ve temizlenmeyen `ThreadLocal` tipik nedenlerdir.

Serviste heap hiç geri inmiyor ve full GC sıklaşıyorsa:

```bash
java -Xlog:gc -jar app.jar                     # GC günlüğü
jcmd <pid> GC.class_histogram                  # en çok yer tutan sınıflar
jcmd <pid> GC.heap_dump /tmp/heap.hprof        # Eclipse MAT ile aç
```

Eclipse MAT’te dominator tree, belleği hangi nesnenin tuttuğunu gösterir.

### Kaynakları GC’ye bırakma

Metot bitince yalnızca stack frame silinir, GC o anda çalışmaz. Ne zaman çalışacağına JVM karar verir, `System.gc()` yalnızca öneridir. Bağlantı ve dosyayı `try-with-resources` ile kapat. `finalize()` Java 9’dan beri deprecated ve kaldırılmak üzere işaretli, yerine `AutoCloseable` ya da `Cleaner` kullan.

## Aklında kalsın

- Ölçüt erişilebilirliktir, kullanım değil.
- Minor GC ucuzdur çünkü çoğu nesne genç ölür.
- Varsayılan G1, düşük gecikme için ZGC, batch için Parallel.
- Leak, GC’nin değil unutulan referansın sorunudur.

## Tuzaklar

- “Metot bitince GC çalışır” demek.
- Sorunu anlamadan `-Xmx` artırmak. Leak varsa yalnızca çökmeyi geciktirir.

## Devamı sorulabilir

- GC log’unda neye bakarsın?
- Bir nesnenin old generation’a erken geçmesi neden sorun olur?
