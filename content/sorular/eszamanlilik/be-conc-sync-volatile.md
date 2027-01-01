---
id: be-conc-sync-volatile
baslik: synchronized ve volatile farkı nedir? volatile sayaç thread-safe midir?
soru_en: What is the difference between synchronized and volatile? Is a volatile counter thread-safe?
konu: eszamanlilik
zorluk: orta
onem: sart
tur: hata-bul
dakika: 6
etiketler: ["java","volatile","synchronized","atomic"]
kaynaklar: ["sbe:be-conc-sync-volatile"]
ilgili: ["be-conc-jmm","be-conc-cas-atomic","be-conc-locks"]
sahip: w4
---
## Soru

İki thread `inc()` metodunu 100.000’er kez çağırıyor. Sonuç neden çoğu zaman 200.000 çıkmaz? `volatile` burada neyi çözer, neyi çözmez?

```java
class Counter {
  private volatile int count = 0;
  void inc() { count++; }
  int get()  { return count; }
}
```

## İpuçları

1. `count++` tek satır ama tek işlem değil. Adımlarını yaz.
2. İki thread de 41 okursa ikisi de ne yazar?
3. `volatile` iki şeyden birini garanti eder: herkes son yazılanı görür ya da araya kimse giremez. Hangisi?

## Kısa cevap

`volatile` görünürlük sağlar: bir thread’in yazdığını diğeri görür. `synchronized` buna karşılıklı dışlamayı ekler. ==`count++` oku, artır, yaz adımlarından oluştuğu için `volatile` sayaç thread-safe değildir;== `AtomicInteger` ya da kilit gerekir.

## Cevap

![volatile ile görünürlük örneği](img/20-be-volatile.gif)

### Artış nasıl kaybolur?

```text
T1: oku 41        T2: oku 41
T1: 42 yaz        T2: 42 yaz      iki artış, tek sonuç
```

Her iki okuma da güncel değeri görür, yani görünürlük sorunsuzdur. Sorun adımların arasına girilmesidir.

### Karşılaştırma

| | `volatile` | `synchronized` |
|---|---|---|
| Görünürlük | Evet | Evet |
| Dışlama ve bileşik işlemde atomiklik | Hayır | Evet |
| Thread bekletir mi | Hayır | Evet |
| Uygun olduğu yer | Bayrak, hazır referans yayınlama | Birden çok adımlı işlem |

### Doğru kullanımlar

```java
class Worker {
  private volatile boolean running = true;
  void stop() { running = false; }
  void loop() { while (running) { /* iş */ } }
}

class Counter {
  private final AtomicInteger count = new AtomicInteger();
  void inc() { count.incrementAndGet(); }        // CAS, kilitsiz

  private int plain;
  synchronized void incSync() { plain++; }
  synchronized int getSync()  { return plain; }  // okuma da kilitli olmalı
}
```

`running` alanında `volatile` olmasaydı JIT değeri döngü dışına taşıyabilir ve döngü hiç bitmeyebilirdi. Tek yazar, çok okuyucu olan bayrakta `volatile` yeterlidir.

### synchronized neyi kilitler?

- Instance metot: `this`.
- Static metot: `Class` nesnesi.
- Blok: verdiğin nesne. `private final Object lock = new Object()` kullan, böylece dışarıdan kimse aynı kilidi alamaz.

Kilit reentrant’tır: kilidi tutan thread aynı kilidi yeniden alabilir.

### Double-checked locking

```java
class Registry {
  private static volatile Registry instance;
  static Registry get() {
    if (instance == null) {
      synchronized (Registry.class) {
        if (instance == null) instance = new Registry();
      }
    }
    return instance;
  }
}
```

`volatile` olmazsa başka bir thread referansı, nesne tam kurulmadan görebilir.

`volatile` için “hep ana bellekten okur” açıklaması basitleştirmedir. Asıl garanti, Java Memory Model’deki happens-before ilişkisidir.

### Virtual thread notu

Java 21’de `synchronized` içinde bloklanan virtual thread, üzerinde çalıştığı platform thread’i de tutuyordu (pinning). Java 24 ile bu sorun giderildi.

## Aklında kalsın

- `volatile` görünürlük, `synchronized` görünürlük ve dışlama.
- `count++` üç adımdır.
- Bayrak için `volatile`, sayaç için `AtomicInteger`.
- Aynı veriyi okuyan ve yazan, aynı kilidi kullanmalı.

## Tuzaklar

- Yalnız yazan metodu `synchronized` yapıp okuyanı unutmak.
- `synchronized (this)` ile dışarıya açık bir kilit kullanmak.

## Devamı sorulabilir

- `volatile int[]` dizinin elemanlarını da kapsar mı? (Hayır, yalnız referansı.)
- `LongAdder` ne zaman `AtomicLong`’dan iyidir?
