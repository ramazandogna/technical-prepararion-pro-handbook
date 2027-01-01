---
id: be-conc-create-lifecycle
baslik: start() ile run() farkı nedir? Thread hangi durumlardan geçer?
soru_en: What is the difference between start() and run()? Name the thread states and explain how to stop a thread properly.
konu: eszamanlilik
zorluk: kolay
onem: iyi
tur: cikti
dakika: 5
etiketler: ["java","thread","lifecycle","interrupt"]
kaynaklar: ["sbe:be-conc-create-lifecycle"]
ilgili: ["be-conc-executor","be-conc-problems","be-conc-virtual-threads"]
sahip: w4
---
## Soru

İki çağrının çıktısı neden farklı? Sonra `Thread.State` durumlarını say ve çalışan bir thread’i nasıl durduracağını anlat.

```java
Runnable job = () -> System.out.println(Thread.currentThread().getName());

new Thread(job, "worker").run();
new Thread(job, "worker").start();
```

## İpuçları

1. `run()` sıradan bir metottur. Onu çağıran kim?
2. JVM’de altı durum var ve RUNNING bunlardan biri değil.
3. Bir thread’i dışarıdan zorla durdurmak, yarım kalmış bir güncelleme bırakabilir. Nazikçe nasıl istersin?

## Kısa cevap

İlki `main`, ikincisi `worker` yazar. ==`start()` yeni thread açar, `run()` ise o anki thread’de çalışan normal bir metot çağrısıdır.== Durumlar NEW, RUNNABLE, BLOCKED, WAITING, TIMED_WAITING ve TERMINATED’dır.

## Cevap

### Oluşturma yolları

```java
Thread t1 = new Thread(() -> work());            // Runnable
Thread t2 = Thread.ofPlatform().name("w-1").start(() -> work());  // Java 21+
Thread t3 = Thread.startVirtualThread(() -> work());              // Java 21+
Future<Integer> f = executor.submit(() -> compute());             // Callable
```

`Thread`’i extend etmek yerine `Runnable` ver, işi thread’den ayırırsın. Uygulama kodunda doğrudan thread açmak yerine `ExecutorService` kullan.

Bir thread ikinci kez `start()` edilirse `IllegalThreadStateException` fırlar.

### Durumlar

| Durum | Anlamı |
|---|---|
| NEW | Oluştu, başlamadı |
| RUNNABLE | Çalışıyor ya da CPU sırası bekliyor |
| BLOCKED | `synchronized` kilidi bekliyor |
| WAITING | `wait()`, `join()`, `park()` ile süresiz bekliyor |
| TIMED_WAITING | `sleep(ms)`, `wait(ms)` gibi süreli bekliyor |
| TERMINATED | Bitti |

Thread dump bu durumları gösterir. Onlarca thread aynı kilitte BLOCKED ise çekişme vardır. Hepsi socket okurken görünüyorsa yavaş olan dış servistir. Socket okuyan platform thread dump’ta RUNNABLE görünür.

### Durdurma

```java
Thread worker = new Thread(() -> {
  while (!Thread.currentThread().isInterrupted()) {
    try {
      process(queue.take());
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();   // bayrağı geri koy, döngü bitsin
    }
  }
});
worker.start();
// ...
worker.interrupt();   // rica et
worker.join();        // bitmesini bekle
```

==`interrupt()` öldürmez, yalnız işaret koyar; işi bırakmak koda kalır.== `InterruptedException` fırlarken bayrak silinir, bu yüzden geri konur.

`Thread.stop()` nesneleri yarım güncellenmiş bırakabildiği için yıllarca deprecated kaldı. Java 27’nin API belgesinde artık yer almıyor.

## Aklında kalsın

- `start()` yeni thread, `run()` aynı thread.
- RUNNING diye bir durum yok.
- Durdurma iş birliğiyle olur: `interrupt()`.

## Tuzaklar

- `catch (InterruptedException e) {}` ile sinyali yutmak. Thread hiç durmaz.

## Devamı sorulabilir

- Daemon thread nedir? Virtual thread’ler neden hep daemon’dur?
- `sleep()` kilidi bırakır mı, `wait()` bırakır mı?
