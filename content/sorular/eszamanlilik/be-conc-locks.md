---
id: be-conc-locks
baslik: synchronized varken ReentrantLock neden var?
soru_en: What do ReentrantLock, ReadWriteLock and StampedLock give you over synchronized, and when do you choose each?
konu: eszamanlilik
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 5
etiketler: ["java","reentrantlock","readwritelock","stampedlock"]
kaynaklar: ["sbe:be-conc-locks"]
ilgili: ["be-conc-sync-volatile","be-conc-sync-tools","be-conc-problems"]
sahip: w4
---
## Soru

`synchronized` çoğu işi görüyorsa `ReentrantLock`, `ReentrantReadWriteLock` ve `StampedLock` ne katar? Kilidi 200 ms’de alamazsa vazgeçen bir metot yaz.

## İpuçları

1. `synchronized` bekleyen thread’i vazgeçirebilir mi?
2. Yüz okuyucu birbirine zarar verir mi? Hepsini sıraya dizmek gerekir mi?
3. `unlock()` unutulursa ne olur? Nereye yazılmalı?

## Kısa cevap

`ReentrantLock` timeout’lu deneme, kesilebilir bekleme, adil sıra ve birden çok `Condition` verir. Read-write lock okuyucuları aynı anda içeri alır. ==Basit dışlama için `synchronized` seçerim, çünkü kilidi bırakmayı unutamazsın; bu özelliklerden biri gerekince `ReentrantLock`’a geçerim.==

## Cevap

### tryLock

```java
private final ReentrantLock lock = new ReentrantLock();

void update() throws InterruptedException {
  if (!lock.tryLock(200, TimeUnit.MILLISECONDS)) {
    throw new IllegalStateException("busy, try again");
  }
  try {
    // kritik bölge
  } finally {
    lock.unlock();          // her durumda
  }
}
```

`unlock()` `finally` içinde olmazsa bir exception kilidi sonsuza kadar kapalı bırakır.

### Karşılaştırma

| | Ne katar | Dikkat |
|---|---|---|
| `synchronized` | Basit, kendiliğinden bırakılır | Timeout yok |
| `ReentrantLock` | `tryLock`, `lockInterruptibly`, fair mod, `Condition` | Elle bırakılır |
| `ReentrantReadWriteLock` | Çok okuyucu, tek yazıcı | Kısa işlemde kazanç az, yazıcı bekleyebilir |
| `StampedLock` | İyimser okuma | Reentrant değil, kullanımı zor |

Fair mod bekleyenleri sıraya koyar ve starvation’ı azaltır, throughput’u düşürür.

### Read-write

```java
private final ReadWriteLock rw = new ReentrantReadWriteLock();
private Map<String, String> config = new HashMap<>();

String get(String key) {
  rw.readLock().lock();
  try { return config.get(key); } finally { rw.readLock().unlock(); }
}
```

Okuma kilidini tutarken yazma kilidi istersen kendini kilitlersin, yükseltme desteklenmez. Bu örnekte `volatile Map` tutup her güncellemede yeni immutable map atamak daha basittir.

### StampedLock

```java
long stamp = sl.tryOptimisticRead();
double x = this.x, y = this.y;
if (!sl.validate(stamp)) {            // arada yazma olmuş
  stamp = sl.readLock();
  try { x = this.x; y = this.y; } finally { sl.unlockRead(stamp); }
}
```

İyimser okuma kilit almaz, sonradan doğrular.

### Virtual thread

Java 21 ile 23 arasında `synchronized` içinde bloklanmak carrier thread’i tuttuğu için `ReentrantLock` önerilirdi. Java 24’ten beri bu neden geçerli değil.

## Aklında kalsın

- Varsayılan `synchronized`.
- Timeout gerekiyorsa `tryLock`.
- `unlock` her zaman `finally` içinde.

## Tuzaklar

- `lock()` çağrısını `try` içine koymak. Kilit alınamadan hata çıkarsa `finally` sahip olmadığın kilidi bırakmaya çalışır.

## Devamı sorulabilir

- “Reentrant” ne demektir?
- Birden çok instance çalışırken bu kilitler ne işe yarar?
