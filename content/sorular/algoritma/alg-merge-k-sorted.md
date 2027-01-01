---
id: alg-merge-k-sorted
baslik: Sıralı k listeyi tek sıralı listede nasıl birleştirirsin?
soru_en: Merge k sorted lists into one sorted list. Compare the approaches.
konu: algoritma
zorluk: zor
onem: iyi
tur: kod
dakika: 15
etiketler: ["heap","divide-and-conquer","merge"]
kaynaklar: ["repo:software-engineering-roadmap/gates/08-algorithms.md"]
ilgili: ["cs-heap-top-k","be-dsa-sorting","alg-median-stream"]
sahip: w2
---
## Soru

Her biri sıralı `k` liste var, toplam `N` eleman. Tek bir sıralı liste üret. Yaklaşımları maliyetleriyle karşılaştır.

## İpuçları

1. Hepsini birleştirip sıralamak hangi bilgiyi boşa harcar?
2. Sıradaki en küçük eleman yalnızca nerelerde olabilir?
3. k adayın en küçüğünü hızlı bulmak için hangi yapı var?
4. Listeleri tek tek eklemek yerine ikişer ikişer birleştirirsen kaç tur olur?

## Kısa cevap

Her listenin sıradaki elemanını bir min-heap’te tutarım: en küçüğü çıkarır, aynı listenin sonraki elemanını eklerim. ==Sıradaki en küçük eleman yalnızca k listenin başlarından biri olabilir.== Zaman O(N log k), heap yoksa ikişerli birleştirme aynı maliyeti verir.

## Cevap

### Yaklaşımlar

| Yol | Zaman | Ek bellek (çıktı hariç) |
| --- | --- | --- |
| Hepsini sırala | O(N log N) | sıralamaya bağlı |
| Sırayla birleştir | O(N · k) | O(N) |
| Min-heap | O(N log k) | O(k) |
| İkişerli birleştir | O(N log k) | O(N) |

### Min-heap

```java
List<Integer> mergeK(List<List<Integer>> lists) {
    record Cursor(int value, int list, int index) {}
    PriorityQueue<Cursor> heap = new PriorityQueue<>(Comparator.comparingInt(Cursor::value));
    for (int i = 0; i < lists.size(); i++) {
        if (!lists.get(i).isEmpty()) heap.offer(new Cursor(lists.get(i).get(0), i, 0));
    }

    List<Integer> out = new ArrayList<>();
    while (!heap.isEmpty()) {
        Cursor c = heap.poll();
        out.add(c.value());
        List<Integer> source = lists.get(c.list());
        int next = c.index() + 1;
        if (next < source.size()) heap.offer(new Cursor(source.get(next), c.list(), next));
    }
    return out;
}
```

==Heap’te hiçbir zaman k’den çok eleman bulunmaz, bu yüzden log terimi N değil k’dir.==

### İkişerli birleştirme

JavaScript’te hazır heap olmadığı için bu sürümü yazmak daha kısadır:

```ts
function mergeTwo(a: readonly number[], b: readonly number[]): number[] {
  const out: number[] = []
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) out.push(a[i] <= b[j] ? a[i++] : b[j++])
  while (i < a.length) out.push(a[i++])
  while (j < b.length) out.push(b[j++])
  return out
}

function mergeK(lists: readonly (readonly number[])[]): number[] {
  if (lists.length === 0) return []
  let round = lists.map((l) => [...l])
  while (round.length > 1) {
    const next: number[][] = []
    for (let i = 0; i < round.length; i += 2) {
      next.push(i + 1 < round.length ? mergeTwo(round[i], round[i + 1]) : round[i])
    }
    round = next
  }
  return round[0]
}
```

Liste sayısı her turda yarıya iner: log k tur, her tur N eleman.

### Sırayla birleştirmek neden kötü?

İlk listenin elemanları her birleştirmede yeniden kopyalanır, toplam O(N · k) olur.

### Nerede kullanılır?

- Belleğe sığmayan dosyayı parça parça sıralayıp birleştirmek (external sort).
- Birden çok sunucunun log’larını zamana göre tek akışta göstermek.
- Sosyal akışta takip edilen kişilerin gönderilerini birleştirmek.

Bu durumlarda heap daha uygundur, çünkü listelerin tamamını bellekte istemez ve ilk sonuçları hemen verir.

## Aklında kalsın

- Aday yalnızca k tane baştadır.
- Heap ya da ikişerli: O(N log k).
- Akışta heap.
- Sırayla birleştirme O(N · k).

## Tuzaklar

- Boş listeleri heap’e koymaya çalışmak.
- Heap’e yalnızca değeri koymak. Hangi listeden geldiği de gerekir.

## Devamı sorulabilir

- Yalnızca ilk 20 eleman istenirse maliyet ne olur?
- Listelerden biri yavaş gelen bir ağ akışıysa ne yaparsın?
