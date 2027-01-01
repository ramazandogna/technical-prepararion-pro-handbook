---
id: be-conc-concurrent-collections
baslik: Hangi senaryoda hangi thread-safe koleksiyonu seçersin?
soru_en: Which thread-safe collection fits which scenario: CopyOnWriteArrayList, BlockingQueue, ConcurrentLinkedQueue, synchronizedList?
konu: eszamanlilik
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 5
etiketler: ["java","blockingqueue","copyonwrite","koleksiyon"]
kaynaklar: ["sbe:be-conc-concurrent-collections"]
ilgili: ["be-conc-chm","be-conc-wait-notify","be-api-message-broker"]
sahip: w4
---
## Soru

Her durum için bir koleksiyon seç ve gerekçesini söyle:

1. Nadiren değişen, her istekte gezilen listener listesi
2. Üreticinin tüketiciden hızlı olduğu iş kuyruğu
3. Bloklamadan ekle ve çek, kapasite sınırı gerekmiyor
4. Anahtara göre erişilen ortak cache

## İpuçları

1. Okuma ve yazma oranına bak.
2. Kuyruk dolunca üreticinin ne yapmasını istiyorsun: beklesin mi, devam mı etsin?
3. Yazarken tüm diziyi kopyalamak ne zaman kabul edilebilir?

## Kısa cevap

1: `CopyOnWriteArrayList`, 2: sınırlı `ArrayBlockingQueue`, 3: `ConcurrentLinkedQueue`, 4: `ConcurrentHashMap`. ==Seçimi üç soru belirler: okuma mı yazma mı ağır, beklemek gerekli mi, kapasite sınırı var mı?==

## Cevap

![Senaryoya göre thread-safe veri yapısı](img/19-be-concurrent-collections.gif)

### Seçenekler

| Koleksiyon | Nasıl çalışır | Ne zaman |
|---|---|---|
| `CopyOnWriteArrayList` | Her yazmada diziyi kopyalar, okuma kilitsiz | Çok okuma, çok az yazma |
| `ArrayBlockingQueue` | Sabit kapasite, `put` ve `take` bekler | Producer-consumer, back-pressure |
| `LinkedBlockingQueue` | Kapasite vermezsen pratikte sınırsız | Kapasite vererek kullan |
| `ConcurrentLinkedQueue` | CAS ile kilitsiz, beklemez | Boşsa `null` almak yeterliyse |
| `ConcurrentHashMap` | Bucket düzeyinde koruma | Ortak map, sayaç |
| `Collections.synchronizedList` | Her çağrı tek kilit | Eski kodu hızlıca korumak |

### Producer-consumer

```java
record Job(int id) { static final Job STOP = new Job(-1); }
BlockingQueue<Job> queue = new ArrayBlockingQueue<>(100);

Runnable producer = () -> {
  try {
    for (int i = 0; i < 1000; i++) queue.put(new Job(i));  // doluysa yavaşlar
    queue.put(Job.STOP);
  } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
};

Runnable consumer = () -> {
  try {
    for (Job j = queue.take(); j != Job.STOP; j = queue.take()) process(j);
  } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
};
```

Sınırlı kapasite, üreticiyi tüketicinin hızına indirir. Sınırsız kuyrukta fark bellekte birikir.

### Gezinme davranışı

- `CopyOnWriteArrayList`: gezinmeye başladığın andaki kopyayı görürsün.
- `ConcurrentHashMap`, `ConcurrentLinkedQueue`: hata vermez, yeni elemanı görebilir ya da görmeyebilirsin.
- `synchronizedList`: gezinirken kilidi kendin almalısın:

```java
synchronized (list) { for (var x : list) use(x); }
```

### JVM içi kuyruk ne zaman yetmez?

==`BlockingQueue` bellektedir: process ölürse işler kaybolur ve diğer instance’lar göremez.== Kaybolmaması gereken iş için RabbitMQ, Kafka ya da Redis tabanlı bir kuyruk seç.

## Aklında kalsın

- Çok okuma az yazma: copy-on-write.
- Hız farkı varsa: sınırlı `BlockingQueue`.
- Kalıcılık gerekiyorsa dış kuyruk.

## Tuzaklar

- Sık yazılan listede `CopyOnWriteArrayList`. Her ekleme O(n) kopyadır.

## Devamı sorulabilir

- `offer`, `put` ve `add` dolu kuyrukta nasıl ayrılır?
- Birden çok tüketici varsa durdurma işareti nasıl değişir?
