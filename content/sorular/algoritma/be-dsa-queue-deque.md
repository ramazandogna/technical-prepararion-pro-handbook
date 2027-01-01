---
id: be-dsa-queue-deque
baslik: Java’da Stack yerine neden ArrayDeque, PriorityQueue ne zaman?
soru_en: When do you use Queue, Deque and PriorityQueue in Java, and why ArrayDeque instead of Stack?
konu: algoritma
zorluk: kolay
onem: iyi
tur: karsilastirma
dakika: 6
etiketler: ["java","queue","deque","heap"]
kaynaklar: ["sbe:be-dsa-queue-deque"]
ilgili: ["cs-heap-top-k","cs-warm-valid-parentheses","be-dsa-list"]
sahip: w2
---
## Soru

`Queue`, `Deque`, `Stack` ve `PriorityQueue` ne zaman kullanılır? `Stack` sınıfının sorunu ne? Bir dizideki en büyük k elemanı `PriorityQueue` ile bul.

## İpuçları

1. İlk giren mi, son giren mi, en öncelikli olan mı önce çıkmalı?
2. `Stack` hangi sınıftan türer ve bu ona hangi yükü getirir?
3. En büyük k için min-heap tut. Boyut k’yi aşınca tepedekini at.

## Kısa cevap

FIFO için `Queue`, iki uç ya da stack için `ArrayDeque`, öncelik için `PriorityQueue` kullanırım. ==`Stack` eski `Vector`’dan türer, her işlemi gereksiz yere kilitler ve ortadan ekleme gibi stack’e uymayan metotları da açar.== `PriorityQueue` bir binary heap’tir, yalnızca en öndeki elemanı garanti eder.

## Cevap

### Hangisi ne zaman?

| İhtiyaç | Tip | Sınıf |
| --- | --- | --- |
| İlk giren ilk çıkar | `Queue` | `ArrayDeque` |
| Son giren ilk çıkar | `Deque` | `ArrayDeque` |
| Önceliğe göre | `Queue` | `PriorityQueue` |
| Thread’ler arası, sınırlı | `BlockingQueue` | `ArrayBlockingQueue` |

`ArrayDeque` dairesel bir dizi kullanır. Düğüm nesnesi oluşturmaz, `LinkedList`’ten genelde hızlıdır. `null` kabul etmez, çünkü `poll()` boş kuyrukta `null` döner.

```java
Deque<Character> stack = new ArrayDeque<>();
stack.push('(');
stack.push('[');
stack.pop();   // '['

Queue<String> queue = new ArrayDeque<>();
queue.offer("a");
queue.offer("b");
queue.poll();  // "a"
```

### İki metot ailesi

| | Hata fırlatır | Özel değer döner |
| --- | --- | --- |
| Ekle | `add` | `offer` |
| Çıkar | `remove` | `poll` |
| Bak | `element` | `peek` |

### PriorityQueue ile top-k

```java
List<Integer> topK(int[] nums, int k) {
    PriorityQueue<Integer> heap = new PriorityQueue<>(); // en küçük tepede
    for (int x : nums) {
        heap.offer(x);
        if (heap.size() > k) heap.poll();
    }
    return new ArrayList<>(heap); // sırasız
}
```

Zaman O(n log k), bellek O(k). Bütün diziyi sıralamak O(n log n) olurdu.

![PriorityQueue: destek taleplerini önceliğe göre işleme](img/18-be-priorityqueue.gif)

### İki ince nokta

- ==`PriorityQueue`’yu `for` ile gezmek sıralı vermez, sıra yalnızca `poll` ile gelir.==
- Aynı öncelikte FIFO garantisi yoktur. Gerekirse artan bir sıra numarası ekle: `Comparator.comparingInt(Ticket::priority).thenComparingLong(Ticket::seq)`.

`offer` ve `poll` O(log n), `peek` O(1), `contains` ve `remove(nesne)` O(n).

## Aklında kalsın

- Stack ve kuyruk için `ArrayDeque`.
- En büyük k için min-heap.
- Gezinme sıralı değildir, `poll` sıralıdır.
- Eşit öncelikte sıra numarası ekle.

## Tuzaklar

- Kuyruktaki nesnenin önceliğini sonradan değiştirmek. Heap bunu fark etmez, çıkarıp yeniden ekle.
- Karşılaştırıcıyı `(a, b) -> a - b` yazmak. Taşabilir, `Integer.compare` kullan.

## Devamı sorulabilir

- Üretici tüketiciden hızlıysa sınırsız kuyruk ne yapar?
- Çok thread’li ortamda hangi kuyruk sınıfını seçersin?
