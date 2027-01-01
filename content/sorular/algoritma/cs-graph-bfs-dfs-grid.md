---
id: cs-graph-bfs-dfs-grid
baslik: Izgarada adaları nasıl sayar, en kısa yolu nasıl bulursun?
soru_en: Count islands in a grid. Then: what changes if I ask for the shortest path from top-left to bottom-right?
konu: algoritma
zorluk: orta
onem: sart
tur: kod
dakika: 18
etiketler: ["graph","bfs","dfs","grid"]
kaynaklar: ["ios:cs-graph-bfs-dfs-grid"]
ilgili: ["be-dsa-trees-graphs","alg-topological-sort","alg-union-find","alg-dijkstra-network-delay"]
sahip: w2
---
## Soru

`'1'` kara, `'0'` su olan bir ızgara veriliyor. Yalnızca yukarı, aşağı, sağ ve sol komşu sayılır.

1. Ada sayısını bul.
2. Sol üstten sağ alta karadan giden en kısa yolun adım sayısını bul. Yol yoksa -1.

## İpuçları

1. Her hücre bir düğüm, dört komşu birer kenar. “Ada” graf dilinde ne demek?
2. Bütün hücreleri gez. Ziyaret edilmemiş kara bulunca sayacı artır ve oradan ulaşılan her karayı işaretle.
3. En kısa yol için derine dalmak yerine eşit uzaklıktakileri birlikte gezmelisin. Hangi yapı ilk gireni önce verir?
4. BFS’te hücreyi kuyruktan çıkarken değil, kuyruğa **eklerken** işaretle.

## Kısa cevap

Izgara bir graftır, ada sayısı bağlı bileşen sayısıdır. Her yeni karadan DFS ya da BFS ile bütün adayı işaretlerim. ==En kısa yol için BFS gerekir, çünkü düğümleri uzaklık sırasıyla gezer ve hedefe ilk varışı en kısadır.==

## Cevap

### 1. Ada sayısı: flood fill

```ts
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const

function numIslands(grid: readonly string[][]): number {
  const rows = grid.length
  const cols = grid[0]?.length ?? 0
  const seen = Array.from({ length: rows }, () => new Array<boolean>(cols).fill(false))
  let islands = 0

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== '1' || seen[r][c]) continue
      islands++
      seen[r][c] = true
      const stack: [number, number][] = [[r, c]]
      while (stack.length > 0) {
        const [cr, cc] = stack.pop()!
        for (const [dr, dc] of DIRS) {
          const nr = cr + dr
          const nc = cc + dc
          if (grid[nr]?.[nc] === '1' && !seen[nr][nc]) {
            seen[nr][nc] = true
            stack.push([nr, nc])
          }
        }
      }
    }
  }
  return islands
}
```

`grid[nr]?.[nc]` sınır dışında `undefined` verir, ayrı sınır kontrolü gerekmez. Açık stack kullanmak büyük adada recursion taşmasını önler.

### 2. En kısa yol: BFS

```ts
function shortestPath(grid: readonly string[][]): number {
  const rows = grid.length
  const cols = grid[0]?.length ?? 0
  if (grid[0]?.[0] !== '1' || grid[rows - 1][cols - 1] !== '1') return -1

  const dist = Array.from({ length: rows }, () => new Array<number>(cols).fill(-1))
  dist[0][0] = 0
  const queue: [number, number][] = [[0, 0]]

  for (let head = 0; head < queue.length; head++) {
    const [r, c] = queue[head]
    if (r === rows - 1 && c === cols - 1) return dist[r][c]
    for (const [dr, dc] of DIRS) {
      const nr = r + dr
      const nc = c + dc
      if (grid[nr]?.[nc] === '1' && dist[nr][nc] === -1) {
        dist[nr][nc] = dist[r][c] + 1 // eklerken işaretle
        queue.push([nr, nc])
      }
    }
  }
  return -1
}
```

`shift()` yerine `head` index’i kullanılır, çünkü baştan silmek büyük kuyrukta O(n) olabilir.

### DFS mi, BFS mi?

| İhtiyaç | Seçim |
| --- | --- |
| Bağlı parça, döngü tespiti, bütün yollar | DFS |
| En az adım, katman katman gezinme | BFS |
| Kenarların maliyeti farklı | Dijkstra |
| Bağımlılık sırası | topolojik sıralama |

==DFS hedefe bir yol bulur, en kısasını garanti etmez.==

### Karmaşıklık

Her hücre bir kez işlenir ve dört komşusuna bakılır: O(satır × sütun) zaman ve bellek. Genel grafta O(V + E).

## Aklında kalsın

- Izgara gizli bir graftır.
- Ada: bağlı bileşen.
- Ağırlıksız en kısa yol: BFS.
- Eklerken işaretle.

## Tuzaklar

- BFS’te çıkarırken işaretlemek. Aynı hücre kuyruğa birçok kez girer.
- Girdiyi izin almadan değiştirmek. `'1'` değerini `'0'` yapmak bellek kazandırır ama önce sor.

## Devamı sorulabilir

- Yolun kendisini nasıl döndürürsün?
- Bazı hücrelerden geçmek daha pahalıysa ne değişir?
