---
id: be-conc-executor
baslik: ExecutorService neden kullanılır, hazır thread pool’lar neden tehlikeli?
soru_en: Why use an ExecutorService? Compare Runnable, Callable and Future, and explain what can go wrong with the Executors factory methods.
konu: eszamanlilik
zorluk: orta
onem: sart
tur: kavram
dakika: 7
etiketler: ["java","executorservice","thread-pool","future","callable"]
kaynaklar: ["sbe:be-conc-executor"]
ilgili: ["be-conc-completablefuture","be-conc-virtual-threads","be-spring-async","be-conc-concurrency-parallelism"]
sahip: w4
---
## Soru

Her iş için `new Thread()` açmak yerine neden pool kullanırsın? `Runnable`, `Callable` ve `Future` farkı nedir? Production’da `Executors.newFixedThreadPool(8)` hangi riski taşır?

## İpuçları

1. Thread açmanın maliyeti ve sayısının sınırı var. Pool hangisini çözer?
2. Sonuç dönmesi gerekiyorsa `Runnable` yeter mi?
3. Sekiz thread de doluyken gelen dokuzuncu iş nerede bekler? O yerin sınırı var mı?
4. `submit` ile gönderilen iş exception fırlatırsa kim görür?

## Kısa cevap

Pool thread’leri yeniden kullanır ve sayılarını sınırlar. `Callable` sonuç döndürür ve checked exception fırlatabilir, sonucu `Future` ile alırsın. ==`newFixedThreadPool` sınırsız kuyruk kullanır: yük artınca işler bellekte birikir ve servis OOM ile düşer.==

## Cevap

![Runnable ve Callable farkı](img/22-be-runnable-callable.gif)

### Üç tip

| | Döndürür | Checked exception |
|---|---|---|
| `Runnable.run()` | Hayır | Fırlatamaz |
| `Callable<V>.call()` | `V` | Fırlatabilir |
| `Future<V>` | Henüz bitmemiş sonucun tutamacı | `get()` hatayı `ExecutionException` içinde verir |

### Hazır pool’lar

| Metot | Risk |
|---|---|
| `newFixedThreadPool(n)` | Sınırsız kuyruk, OOM |
| `newSingleThreadExecutor()` | Aynı sınırsız kuyruk |
| `newCachedThreadPool()` | Sınırsız thread |
| `newScheduledThreadPool(n)` | Zamanlanmış işler, kuyruk sınırsız |
| `newWorkStealingPool()` | ForkJoin, CPU işleri için |
| `newVirtualThreadPerTaskExecutor()` | Pool değil, iş başına virtual thread (Java 21+) |

### Production kurulumu

```java
ExecutorService pool = new ThreadPoolExecutor(
    8, 16, 60, TimeUnit.SECONDS,
    new ArrayBlockingQueue<>(500),                       // sınırlı
    Thread.ofPlatform().name("report-", 0).factory(),    // Java 21+, isimli
    new ThreadPoolExecutor.CallerRunsPolicy());          // doluysa çağıran çalıştırır

Future<Report> f = pool.submit(() -> reportService.build(id));
Report r = f.get(5, TimeUnit.SECONDS);
```

Sıra şaşırtıcıdır: önce 8 core thread dolar, sonra **kuyruk** dolar, ancak ondan sonra thread sayısı 16’ya çıkar. Kuyruk sınırsızsa max değeri hiç kullanılmaz.

`CallerRunsPolicy` gönderen thread’i yavaşlatır, yani üreticiye geri basınç (back-pressure) uygular. Varsayılan `AbortPolicy` ise `RejectedExecutionException` fırlatır.

### Sessizce kaybolan hata

```java
pool.submit(() -> { throw new IllegalStateException("x"); }); // log yok
```

`submit` hatayı `Future` içinde saklar. `get()` çağrılmazsa kimse görmez. Sonucu beklemeyeceksen işin içinde `try/catch` ile logla.

### Kapanış

```java
pool.shutdown();                                   // yeni iş alma
if (!pool.awaitTermination(30, TimeUnit.SECONDS)) {
  pool.shutdownNow();                              // kalanlara interrupt
}
```

Spring’de bunu `ThreadPoolTaskExecutor` bean’i yaşam döngüsüyle yönetir.

### Senaryo

Toplu rapor servisi sabit pool ve sınırsız kuyrukla çalışıyor. Kampanya günü kuyruk milyonlarca işe çıkar ve bellek biter. Çözüm: sınırlı kuyruk, reddedilen işi kalıcı mesaj kuyruğuna yazmak ve kuyruk uzunluğuna alarm koymak.

## Aklında kalsın

- Kuyruğu her zaman sınırla.
- Core, kuyruk, max sırasıyla dolar.
- `submit` hatayı saklar.
- Thread’lere isim ver, thread dump okunur olsun.

## Tuzaklar

- Max pool’u artırınca thread sayısının artacağını sanmak.
- Pool içindeki işin aynı pool’a iş gönderip `get()` ile beklemesi. Tüm thread’ler beklerse deadlock olur.

## Devamı sorulabilir

- `execute` ile `submit` farkı nedir?
- Pool boyutunu nasıl seçersin?
