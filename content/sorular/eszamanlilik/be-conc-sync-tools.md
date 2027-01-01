---
id: be-conc-sync-tools
baslik: Semaphore, CountDownLatch, CyclicBarrier ve Phaser ne işe yarar?
soru_en: What are Semaphore, CountDownLatch, CyclicBarrier and Phaser for? Pick one for each scenario.
konu: eszamanlilik
zorluk: orta
onem: ek
tur: karsilastirma
dakika: 5
etiketler: ["java","semaphore","countdownlatch","cyclicbarrier"]
kaynaklar: ["sbe:be-conc-sync-tools"]
ilgili: ["be-conc-locks","be-arch-resilience","os-mutex-semaphore-deadlock"]
sahip: w4
---
## Soru

Her durum için birini seç:

1. Dış API’ye aynı anda en fazla 5 istek
2. Üç bağımlılık hazır olana kadar servisi açma
3. Dört worker her turun sonunda birbirini beklesin, sonra sonraki tur başlasın
4. Turlar arasında worker sayısı değişebilsin

## İpuçları

1. Biri izin sayar, biri geriye sayar, ikisi buluşma noktasıdır.
2. Hangisi bir kez kullanılır, hangisi başa döner?
3. İzni alan kod hata verirse izin ne olur?

## Kısa cevap

1: `Semaphore`, 2: `CountDownLatch`, 3: `CyclicBarrier`, 4: `Phaser`. ==Semaphore erişimi sınırlar, latch bir kez bekletir, barrier herkesi her turda buluşturur.==

## Cevap

### Semaphore

```java
private final Semaphore permits = new Semaphore(5);

Response call(Request req) throws InterruptedException {
  if (!permits.tryAcquire(1, TimeUnit.SECONDS)) throw new IllegalStateException("partner busy");
  try {
    return partnerClient.call(req);
  } finally {
    permits.release();
  }
}
```

Bu bulkhead pattern’idir: yavaş bir dış servis tüm thread’leri tüketemez. Resilience4j’de `SemaphoreBulkhead` aynı işi yapar. Virtual thread’lerde concurrency’yi sınırlamanın önerilen yolu da budur.

### CountDownLatch

```java
CountDownLatch ready = new CountDownLatch(3);
for (Dependency d : dependencies) {
  executor.submit(() -> { d.warmUp(); ready.countDown(); });
}
if (!ready.await(10, TimeUnit.SECONDS)) throw new IllegalStateException("not ready");
```

Sıfıra inince açılır ve bir daha kapanmaz. `warmUp` hata verirse `countDown` çağrılmaz, bu yüzden `await`’e süre ver.

### CyclicBarrier

```java
CyclicBarrier barrier = new CyclicBarrier(4, () -> mergeRound());
// her worker, her turda:
computeMyPart();
barrier.await();   // dördü de gelince mergeRound çalışır, herkes devam eder
```

### Karşılaştırma

| | Yeniden kullanılır | Kim bekler |
|---|---|---|
| `Semaphore` | Evet | İzin bulamayan |
| `CountDownLatch` | Hayır | `await` çağıran |
| `CyclicBarrier` | Evet | Tüm katılımcılar |
| `Phaser` | Evet | Kayıtlı katılımcılar, sayı değişebilir |

Bunlar tek JVM içindir. Üç instance çalışıyorsa dış API 15 eşzamanlı istek görebilir, ortak sınır için Redis gibi dış bir sayaç gerekir.

## Aklında kalsın

- Sınırla: Semaphore.
- Bir kez bekle: Latch.
- Her turda buluş: Barrier.

## Tuzaklar

- `release()`’i `finally` dışında bırakmak. İzinler tek tek kaybolur ve sistem durur.

## Devamı sorulabilir

- Bir worker hata verirse barrier’da bekleyenlere ne olur?
- Testte iki thread’i aynı anda başlatmak için latch’i nasıl kullanırsın?
