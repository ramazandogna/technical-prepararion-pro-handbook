---
id: alg-median-stream
baslik: Sürekli gelen sayıların medyanını nasıl anında verirsin?
soru_en: Support adding numbers from a stream and reading the median at any time.
konu: algoritma
zorluk: zor
onem: iyi
tur: kod
dakika: 15
etiketler: ["heap","two-heaps","stream","median"]
kaynaklar: ["repo:software-engineering-roadmap/gates/08-algorithms.md"]
ilgili: ["cs-heap-top-k","be-dsa-queue-deque"]
sahip: w2
---
## Soru

`add(x)` ile sayılar sürekli geliyor, `median()` herhangi bir anda çağrılabiliyor. İkisi de hızlı olmalı. Çift sayıda eleman varsa medyan ortadaki ikisinin ortalamasıdır.

## İpuçları

1. Her çağrıda sıralamak ne kadar sürer?
2. Medyan için bütün sıraya mı, yalnızca ortaya mı ihtiyacın var?
3. Sayıları ikiye böl: küçük yarı ve büyük yarı. Her yarıdan hangi elemana bakman gerekir?
4. Küçük yarıyı max-heap, büyük yarıyı min-heap yap ve boyutlarını dengede tut.

## Kısa cevap

Küçük yarıyı max-heap’te, büyük yarıyı min-heap’te tutarım. ==Ortadaki elemanlar her zaman iki heap’in tepesindedir.== `add` O(log n), `median` O(1) olur.

## Cevap

### Desen: iki heap

İki kural korunur:

1. `low` içindeki her eleman `high` içindekilerden büyük değildir.
2. Boyutlar eşittir ya da `low` bir fazladır.

```java
class MedianFinder {
    private final PriorityQueue<Integer> low = new PriorityQueue<>(Comparator.reverseOrder());
    private final PriorityQueue<Integer> high = new PriorityQueue<>();

    void add(int x) {
        low.offer(x);
        high.offer(low.poll());          // kural 1
        if (high.size() > low.size()) {  // kural 2
            low.offer(high.poll());
        }
    }

    double median() {
        if (low.isEmpty()) throw new NoSuchElementException("henüz sayı yok");
        if (low.size() > high.size()) return low.peek();
        return ((long) low.peek() + high.peek()) / 2.0;
    }
}
```

==Yeni sayıyı önce `low`’dan geçirip `high`’a vermek, hangi yarıya ait olduğunu ayrıca kontrol etme ihtiyacını kaldırır.==

### Elle yürüt: 5, 2, 8

```text
add 5   low [5]     high []      medyan 5
add 2   low [2]     high [5]     medyan 3.5
add 8   low [5, 2]  high [8]     medyan 5
```

`long` dönüşümü, iki büyük `int` toplanırken taşmayı önler.

### Seçenekler

| Yol | add | median |
| --- | --- | --- |
| Her seferinde sırala | O(1) | O(n log n) |
| Sıralı diziye yerleştir | O(n) | O(1) |
| İki heap | O(log n) | O(1) |

### Gerçek sistemde

Milyarlarca ölçümün hepsi bellekte tutulamaz. p50 ve p99 gecikmeleri genelde histogram ya da t-digest gibi yaklaşık yapılarla hesaplanır. Sayılar küçük bir aralıktaysa, örneğin 0-100, sayaç dizisi kesin sonuç verir.

## Aklında kalsın

- Küçük yarı max-heap, büyük yarı min-heap.
- Medyan tepelerdedir.
- Boyut farkı en fazla 1.
- Büyük ölçekte yaklaşık yapı.

## Tuzaklar

- Heap’leri dengelemeyi unutmak.
- İki `int`’i toplarken taşma ve tam sayı bölmesi.

## Devamı sorulabilir

- Yalnızca son k elemanın medyanı istenirse silmeyi nasıl yaparsın?
- p99’u aynı yapıyla nasıl tutarsın?
