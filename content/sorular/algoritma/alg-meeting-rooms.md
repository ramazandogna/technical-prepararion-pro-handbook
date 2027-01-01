---
id: alg-meeting-rooms
baslik: Bütün toplantılar için en az kaç oda gerekir?
soru_en: What is the minimum number of meeting rooms needed for all meetings?
konu: algoritma
zorluk: orta
onem: iyi
tur: kod
dakika: 12
etiketler: ["intervals","heap","sorting","sweep-line"]
kaynaklar: ["repo:software-engineering-roadmap/gates/08-algorithms.md"]
ilgili: ["cs-warm-merge-meeting-slots","be-dsa-queue-deque"]
sahip: w2
---
## Soru

`[başlangıç, bitiş)` toplantı aralıkları veriliyor. Hiçbir toplantı beklemeyecekse en az kaç oda gerekir? Biri biterken başlayan diğeri aynı odayı kullanabilir.

`[[0, 30], [5, 10], [15, 20]]` için 2.

## İpuçları

1. Cevap, aynı anda süren toplantı sayısının en büyüğüdür.
2. Hangi toplantının hangisiyle çakıştığı önemli mi, yalnızca sayı mı?
3. Başlangıçları ve bitişleri ayrı ayrı sırala. Zamanda ilerle: başlayan artırır, biten azaltır.
4. Diğer yol: dolu odaların bitişlerini min-heap’te tut. Tepedeki, en erken boşalan odadır.

## Kısa cevap

Gereken oda sayısı, aynı anda süren toplantıların en yüksek sayısıdır. Başlangıç ve bitişleri ayrı sıralayıp zamanda ilerlerim: başlangıç sayacı artırır, bitiş azaltır. ==Sıralama yüzünden zaman O(n log n), bellek O(n).==

## Cevap

### Yol 1: olayları süpürmek

```ts
function minRooms(meetings: readonly (readonly [number, number])[]): number {
  const starts = meetings.map((m) => m[0]).sort((a, b) => a - b)
  const ends = meetings.map((m) => m[1]).sort((a, b) => a - b)
  let rooms = 0
  let freed = 0 // bitmiş toplantı sayısı
  for (const start of starts) {
    if (start >= ends[freed]) freed++ // boşalan odayı kullan
    else rooms++ // yeni oda aç
  }
  return rooms
}
```

Başlangıç ve bitişi ayırmak garip görünür ama doğrudur. ==Kaç toplantının sürdüğünü bilmek için hangi bitişin hangi toplantıya ait olduğu gerekmez.==

### Yol 2: min-heap

Hangi odanın verileceği de soruluyorsa heap daha doğaldır:

```java
int minRooms(int[][] meetings) {
    int[][] sorted = meetings.clone();
    Arrays.sort(sorted, Comparator.comparingInt(m -> m[0]));
    PriorityQueue<Integer> ends = new PriorityQueue<>();
    for (int[] m : sorted) {
        if (!ends.isEmpty() && ends.peek() <= m[0]) ends.poll(); // oda boşaldı
        ends.offer(m[1]);
    }
    return ends.size();
}
```

Bir turda en fazla bir oda boşaltıldığı için heap hiç küçülmez. Sondaki boyut, açılan oda sayısıdır.

### Elle yürüt

```text
başlangıç 0  5  15     bitiş 10 20 30
0  < 10   yeni oda      1
5  < 10   yeni oda      2
15 >= 10  oda boşaldı   2
```

### Aralık sorularını ayırt etmek

| Soru | Yaklaşım |
| --- | --- |
| Birleştir | başlangıca göre sırala |
| En çok kaç tanesine katılırım | **bitişe** göre sırala, greedy |
| Aynı anda en çok kaç tane | olayları süpür ya da heap |

## Aklında kalsın

- Cevap: en yüksek eşzamanlılık.
- Başlangıç ve bitiş ayrı sıralanabilir.
- Oda ataması gerekiyorsa min-heap.
- Uç noktaların dahil olup olmadığını sor.

## Tuzaklar

- `>` yazıp biten odayı hemen kullanamamak.
- Yalnızca ardışık toplantıları karşılaştırmak. Uzun süren ilk toplantı gözden kaçar.

## Devamı sorulabilir

- Her toplantının oda numarasını nasıl döndürürsün?
- Aynı soruyu “en yoğun saatte kaç bağlantı açıktı” için nasıl uyarlarsın?
