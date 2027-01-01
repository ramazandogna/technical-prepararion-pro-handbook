---
id: be-conc-wait-notify
baslik: wait ve notifyAll ile sınırlı bir kuyruk yaz. Koşul neden while içinde?
soru_en: Implement a bounded blocking queue with wait and notifyAll. Why must the condition be checked in a while loop inside synchronized?
konu: eszamanlilik
zorluk: zor
onem: iyi
tur: kod
dakika: 7
etiketler: ["java","wait-notify","producer-consumer","blockingqueue"]
kaynaklar: ["sbe:be-conc-wait-notify"]
ilgili: ["be-conc-concurrent-collections","be-conc-locks","be-conc-sync-volatile"]
sahip: w4
---
## Soru

Kapasitesi sınırlı, thread-safe bir kuyruk yaz. `put` dolu kuyrukta, `take` boş kuyrukta beklesin. Neden `if` değil `while`, neden `synchronized` içinde?

## İpuçları

1. Beklemek için koşulu okumak ve uykuya geçmek arasına kimse girmemeli.
2. `wait()` kilidi bırakır. Bırakmasaydı üretici nasıl eleman koyardı?
3. İki tüketici aynı anda uyanırsa ikincisi ne bulur?

## Kısa cevap

`wait()` kilidi bırakıp bekler, `notifyAll()` bekleyenleri uyandırır, uyanan kilidi yeniden almak için yarışır. ==Uyanmak koşulun sağlandığı anlamına gelmez, bu yüzden koşul `while` ile yeniden denetlenir.== Production’da bunun yerine `BlockingQueue` kullanırım.

## Cevap

![wait ve notify ile üretici tüketici](img/21-be-producer-consumer.gif)

### Kod

```java
class BoundedBuffer<T> {
  private final Queue<T> queue = new ArrayDeque<>();
  private final int capacity;
  BoundedBuffer(int capacity) { this.capacity = capacity; }

  public synchronized void put(T item) throws InterruptedException {
    while (queue.size() == capacity) wait();
    queue.add(item);
    notifyAll();
  }

  public synchronized T take() throws InterruptedException {
    while (queue.isEmpty()) wait();
    T item = queue.poll();
    notifyAll();
    return item;
  }
}
```

### Neden while?

- **Spurious wakeup:** thread, kimse çağırmadan da uyanabilir. Java belgeleri buna izin verir.
- **Yarış:** iki tüketici uyanır, ilki tek elemanı alır. İkincisi `if` ile devam etseydi boş kuyruktan `null` dönerdi.

### Neden synchronized içinde?

`wait` ve `notify` nesnenin monitor’ünü (kilidini) kullanır. Kilidi tutmadan çağırırsan `IllegalMonitorStateException` fırlar. Kilit olmasaydı şu kayıp mümkün olurdu: tüketici “boş” der, tam o anda üretici ekleyip haber verir, tüketici sonra uykuya dalar ve haberi kaçırır.

### notify mı, notifyAll mı?

`notify` rastgele **bir** thread uyandırır. Burada üreticiler ve tüketiciler aynı nesnede beklediği için yanlış türden birini uyandırabilir ve herkes uykuda kalabilir. ==Tüm bekleyenler aynı koşulu beklemiyorsa `notifyAll` kullan.==

### Gerçek projede

```java
BlockingQueue<Job> queue = new ArrayBlockingQueue<>(100);
queue.put(job);          // doluysa bekler
Job next = queue.take(); // boşsa bekler
```

Kendi koşulunu yazman gerekiyorsa `ReentrantLock` ve iki ayrı `Condition` (`notFull`, `notEmpty`) yalnız ilgili tarafı uyandırır.

## Aklında kalsın

- `wait` kilidi bırakır, `sleep` bırakmaz.
- Koşul her zaman `while` içinde.
- Karışık bekleyenlerde `notifyAll`.
- Gerçek kodda `BlockingQueue`.

## Tuzaklar

- `wait()` çağrısını bir nesnede, `synchronized`’ı başka nesnede yapmak.

## Devamı sorulabilir

- Aynı kuyruğu `Condition` ile yaz.
- Kuyruğu kapatıp tüketicileri nasıl sonlandırırsın?
