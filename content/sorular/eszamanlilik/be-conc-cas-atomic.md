---
id: be-conc-cas-atomic
baslik: CAS nedir? Üst sınırı olan kilitsiz bir sayaç yaz
soru_en: What is compare-and-swap? Write a lock-free counter with an upper bound, and discuss the trade-offs of lock-free code.
konu: eszamanlilik
zorluk: zor
onem: iyi
tur: kod
dakika: 6
etiketler: ["java","cas","atomic","lock-free","longadder"]
kaynaklar: ["sbe:be-conc-cas-atomic"]
ilgili: ["be-conc-sync-volatile","be-conc-chm","os-shared-memory-atomics"]
sahip: w4
---
## Soru

Aynı anda en fazla `max` isteğe izin veren `tryAcquire()` metodunu kilit kullanmadan yaz. CAS’ın nasıl çalıştığını, ne zaman kötüleştiğini ve ABA problemini anlat.

## İpuçları

1. Önce `get()`, sonra `incrementAndGet()` yaparsan araya biri girebilir.
2. CAS şunu der: “hâlâ 5 ise 6 yap, değilse bana haber ver.”
3. Başarısız olursa ne yaparsın? Döngü kur.

## Kısa cevap

CAS, “değer hâlâ beklediğim gibiyse değiştir” işlemini CPU’nun tek atomik komutuyla yapar, başarısız olursa yeniden denersin. ==Kilit olmadığı için bekletmez ve deadlock oluşmaz, ama yüksek çekişmede sürekli yeniden deneme CPU yakar.==

## Cevap

### Sayaç

```java
class Limiter {
  private final AtomicInteger active = new AtomicInteger();
  private final int max;
  Limiter(int max) { this.max = max; }

  boolean tryAcquire() {
    while (true) {
      int current = active.get();
      if (current >= max) return false;
      if (active.compareAndSet(current, current + 1)) return true;
      // başka biri değiştirdi: yeniden oku ve dene
    }
  }
  void release() { active.decrementAndGet(); }
}
```

`if (active.get() < max) active.incrementAndGet();` yanlıştır: kontrol ile artırma arasında sınır aşılabilir. Gerçek projede bu iş için `Semaphore.tryAcquire()` hazırdır.

Basit güncellemelerde döngüyü kütüphane kurar:

```java
counter.incrementAndGet();
counter.updateAndGet(x -> Math.min(x + 1, max));   // fonksiyon yan etkisiz olmalı
```

### Artılar ve eksiler

| Artı | Eksi |
|---|---|
| Thread uyumaz, context switch yok | Çekişmede boşa dönen denemeler |
| Deadlock olmaz | Tek değişkeni korur, iki alanı birlikte değil |
| Düşük çekişmede hızlı | Doğru yazması ve test etmesi zor |

### LongAdder

Çok yazılan, seyrek okunan sayaçta (metrik gibi) `LongAdder` daha iyidir:

```java
LongAdder hits = new LongAdder();
hits.increment();
long total = hits.sum();
```

Thread’leri ayrı hücrelere yazdırır, okurken toplar. ==Yazma çekişmesi azalır, karşılığında `sum()` anlık kesin değer vermez.== Bu yüzden sınır kontrolü için kullanma.

### ABA problemi

Thread A değeri 5 okur. Başkası 5’i 7 yapar, sonra yine 5 yapar. A’nın CAS’ı başarılı olur, ama arada bir şeyler değişmiştir. Sayaçta zararsızdır, pointer taşıyan yapılarda değildir. `AtomicStampedReference` değere sürüm numarası ekler. Veritabanındaki `version` sütunu aynı fikirdir.

## Aklında kalsın

- CAS: beklenen değerle karşılaştır, aynıysa değiştir, değilse yeniden dene.
- Kontrol ve güncelleme aynı CAS’ta olmalı.
- Metrikte `LongAdder`, sınırda `AtomicInteger` ya da `Semaphore`.

## Tuzaklar

- İki atomik alanı art arda güncelleyip bütünün atomik olduğunu sanmak.

## Devamı sorulabilir

- Optimistic locking ile CAS nasıl benzer?
- `AtomicReference` ile immutable bir ayar nesnesini nasıl değiştirirsin?
