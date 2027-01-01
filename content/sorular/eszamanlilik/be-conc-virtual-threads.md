---
id: be-conc-virtual-threads
baslik: Virtual thread nedir, ne zaman işe yaramaz?
soru_en: What are Java virtual threads, how do they differ from platform threads, and when should you not use them?
konu: eszamanlilik
zorluk: orta
onem: iyi
tur: kavram
dakika: 7
etiketler: ["java","virtual-threads","spring-boot","semaphore"]
kaynaklar: ["sbe:be-conc-virtual-threads"]
ilgili: ["be-conc-executor","be-conc-concurrency-parallelism","os-io-models-epoll","be-lang-references"]
sahip: w4
---
## Soru

Java 21 ile gelen virtual thread hangi sorunu çözer? Bloklanınca ne olur? 10.000 isteği virtual thread’e verdin ama servis hızlanmadı, nedenleri neler olabilir?

## İpuçları

1. Platform thread, işletim sistemi thread’idir ve pahalıdır. Beklerken ne yapar?
2. Virtual thread beklerken altındaki thread’i bırakabilir.
3. 10.000 thread’in hepsi 20 veritabanı bağlantısı istiyorsa?
4. İş bekleme değil hesaplama ise çekirdek sayısı değişti mi?

## Kısa cevap

Virtual thread’i JVM yönetir ve az sayıda platform thread (carrier) üzerinde çalıştırır. Bloklayan I/O’da carrier’ı bırakır, böylece düz kodla çok sayıda eşzamanlı istek taşınır. ==Throughput’u artırır, tek isteği hızlandırmaz; CPU-bound işte fayda sağlamaz.==

## Cevap

### Nasıl çalışır?

```text
virtual: v1 ─çalışır─┐ HTTP bekler ......... └─ devam
carrier: P1 ─── v1 ──┴── v2 ──── v3 ──── v1 ───
```

`v1` beklerken carrier’dan iner (unmount), cevap gelince uygun bir carrier’a biner. Stack’i heap’te durur ve küçük başlar, bu yüzden milyonlarcası açılabilir.

```java
try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
  List<Future<Price>> prices = skus.stream()
      .map(sku -> executor.submit(() -> priceClient.fetch(sku)))
      .toList();
  for (var p : prices) save(p.get());
}   // tüm işler bitmeden çıkılmaz
```

Spring Boot 3.2 ve sonrasında, Java 21+ ile:

```yaml
spring:
  threads:
    virtual:
      enabled: true
```

Spring Boot belgeleri Java 24 ve sonrasını önerir. Bu ayar açıkken thread pool boyutu ayarlarının etkisi olmaz.

### Ne zaman işe yaramaz?

- **CPU-bound iş:** çekirdek sayısı aynıdır.
- **Dar kaynak:** 20 bağlantılık havuz varsa 10.000 thread sırada bekler.
- **Az eşzamanlılık:** 50 eşzamanlı istekte platform thread zaten yeter.

### Kurallar

- **Havuzlama.** Her işe yeni virtual thread aç. Sınır gerekiyorsa `Semaphore` kullan, veritabanı havuzu zaten bir sınırdır.
- **Pinning:** Java 21 ile 23 arasında `synchronized` içinde bloklanmak carrier’ı da tutuyordu. ==Java 24 bunu giderdi, native çağrılar hâlâ tutar.== JFR’deki `jdk.VirtualThreadPinned` olayı bunu gösterir.
- **ThreadLocal:** pahalı nesneyi thread başına saklama kalıbı burada zarar verir, çünkü her iş yeni thread’dir. Bağlam taşımak için `ScopedValue` (Java 25) düşün.
- **Daemon:** virtual thread’ler hep daemon’dur. Yalnız `@Scheduled` iş çalıştıran uygulama kapanmasın diye `spring.main.keep-alive=true` ekle.

### Reaktif kodla farkı

WebFlux az thread’le çok bağlantı taşır ama kodu operatör zincirine çevirir. Virtual thread benzer ölçeği sıradan `try/catch` ve okunur stack trace ile verir. Stream üzerinde ince back-pressure gerekiyorsa reaktif model hâlâ anlamlıdır.

## Aklında kalsın

- Beklemeyi ucuzlatır, hesabı değil.
- İş başına bir virtual thread, havuz yok.
- Sınır için `Semaphore`.
- Java 24’ten beri `synchronized` pinning yapmaz.

## Tuzaklar

- `newFixedThreadPool(200, Thread.ofVirtual().factory())` yazmak. Ucuz kaynağı havuzlamış olursun.

## Devamı sorulabilir

- Node event loop’u ile farkı nedir?
- Geçişten önce hangi metrikleri kaydedersin?
