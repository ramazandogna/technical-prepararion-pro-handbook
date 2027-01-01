---
id: alg-dijkstra-network-delay
baslik: Kenarlar farklı ağırlıktaysa en kısa yolu nasıl bulursun?
soru_en: A signal starts at node k. How long until every node receives it? Why does BFS fail here?
konu: algoritma
zorluk: zor
onem: iyi
tur: kod
dakika: 18
etiketler: ["graph","dijkstra","heap","shortest-path"]
kaynaklar: ["repo:software-engineering-roadmap/gates/08-algorithms.md"]
ilgili: ["cs-graph-bfs-dfs-grid","be-dsa-queue-deque"]
sahip: w2
---
## Soru

Yönlü bir ağda `[kaynak, hedef, süre]` kenarları var. `k` düğümünden çıkan sinyal bütün düğümlere ne zaman ulaşır? Ulaşamayan düğüm varsa -1. Düğümler 1’den n’e numaralı, süreler negatif değil.

## İpuçları

1. BFS kenar sayısını sayar. 2 kenarlı yol 1 kenarlı yoldan kısa sürebilir mi?
2. Her adımda, kesinleşmemiş düğümlerin **en yakınını** seçmen gerekir. Hangi yapı bunu hızlı verir?
3. Aynı düğüm heap’e birden çok kez girebilir. Eski kayıtları nasıl tanırsın?
4. Cevap, en geç ulaşılan düğümün süresidir.

## Kısa cevap

Dijkstra kullanırım: min-heap’ten hep en yakın düğümü çıkarır, komşularına daha kısa yol bulduysam güncellerim. ==Süreler negatif değilse heap’ten ilk çıkan uzaklık kesindir, çünkü kalan yollar daha kısa olamaz.== Zaman O(E log E), cevap uzaklıkların en büyüğüdür.

## Cevap

### BFS neden yetmez?

```text
1 --10--> 3
1 --2---> 2 --3--> 3
```

BFS 3’e tek kenarla, 10 sürede varır. Doğru cevap 2 üzerinden 5’tir.

### Kod

```java
int networkDelay(int[][] edges, int n, int k) {
    Map<Integer, List<int[]>> graph = new HashMap<>();
    for (int[] e : edges) {
        graph.computeIfAbsent(e[0], x -> new ArrayList<>()).add(new int[] {e[1], e[2]});
    }

    int[] dist = new int[n + 1];
    Arrays.fill(dist, Integer.MAX_VALUE);
    dist[k] = 0;

    PriorityQueue<int[]> heap = new PriorityQueue<>(Comparator.comparingInt(a -> a[1]));
    heap.offer(new int[] {k, 0});
    while (!heap.isEmpty()) {
        int[] top = heap.poll();
        int node = top[0], d = top[1];
        if (d > dist[node]) continue; // eskimiş kayıt
        for (int[] edge : graph.getOrDefault(node, List.of())) {
            int candidate = d + edge[1];
            if (candidate < dist[edge[0]]) {
                dist[edge[0]] = candidate;
                heap.offer(new int[] {edge[0], candidate});
            }
        }
    }

    int latest = 0;
    for (int i = 1; i <= n; i++) latest = Math.max(latest, dist[i]);
    return latest == Integer.MAX_VALUE ? -1 : latest;
}
```

`PriorityQueue` içindeki kaydın önceliği değiştirilemez. ==Güncellemek yerine yeni kayıt eklenir, çıkarken eskimiş olan atlanır.==

### Karmaşıklık

Heap’e en fazla E kayıt girer: O(E log E), basit grafta O(E log V) ile aynıdır. Bellek O(V + E).

### Hangi algoritma?

| Kenarlar | Algoritma |
| --- | --- |
| Ağırlıksız | BFS, O(V + E) |
| Negatif değil | Dijkstra |
| Negatif olabilir | Bellman-Ford, O(V · E) |
| Yalnızca 0 ve 1 | deque ile 0-1 BFS |

Negatif kenarda ilk çıkanın kesin olduğu varsayımı bozulur. Dijkstra’nın bu garantisi kalmaz.

## Aklında kalsın

- Ağırlık varsa BFS yetmez.
- Min-heap hep en yakını verir.
- Eskimiş kaydı atla.
- Negatif kenarda Bellman-Ford.

## Tuzaklar

- Düğümü kuyruğa eklerken “ziyaret edildi” saymak. Daha kısa yol kaçar.
- Uzaklık toplamının `int` sınırını aşabileceğini unutmak.

## Devamı sorulabilir

- Yolun kendisini nasıl geri kurarsın?
- En fazla k aktarmalı en ucuz uçuşu nasıl bulursun?
