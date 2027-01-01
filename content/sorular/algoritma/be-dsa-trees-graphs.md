---
id: be-dsa-trees-graphs
baslik: Ağaç neden dengeli olmalı, BFS ile DFS’i nasıl seçersin?
soru_en: Explain BSTs, balanced trees, BFS versus DFS, and the risks of recursion.
konu: algoritma
zorluk: orta
onem: iyi
tur: kavram
dakika: 8
etiketler: ["java","tree","graph","bfs","dfs","recursion"]
kaynaklar: ["sbe:be-dsa-trees-graphs"]
ilgili: ["cs-graph-bfs-dfs-grid","cs-validate-bst","alg-topological-sort","be-dsa-tree-set"]
sahip: w2
---
## Soru

Binary search tree’de arama neden bazen O(log n), bazen O(n)? BFS ile DFS arasında nasıl seçersin? Recursion ne zaman tehlikeli olur?

## İpuçları

1. BST’ye 1, 2, 3, 4, 5 değerlerini bu sırayla ekle. Ağacın şekli neye benzer?
2. BFS hangi veri yapısını, DFS hangisini kullanır?
3. Her recursive çağrı stack’te yer tutar. Yükseklik n olursa ne olur?

## Kısa cevap

BST’de arama ağacın yüksekliği kadar sürer: dengeliyse O(log n), zincire dönüşmüşse O(n). ==En az adım soruluyorsa BFS, bütün dalları ya da bağımlılıkları gezmek gerekiyorsa DFS seçerim.== Recursion derinliği girdiyle büyüyorsa açık stack kullanırım.

## Cevap

### Denge neden önemli?

```text
1              3
 \            / \
  2          2   4
   \        /     \
    3      1       5
     \
      4
       \
        5
O(n)        O(log n)
```

Aynı beş değer, farklı ekleme sırası. Kendini dengeleyen ağaçlar yüksekliği log n civarında tutar:

- **Red-black tree:** `TreeMap`, `TreeSet`.
- **AVL:** daha sıkı dengeli, yazmada daha çok döndürme.
- **B-tree:** ==her düğümde çok anahtar tutar, ağaç kısa kalır ve disk okuması azalır. Veritabanı index’leri bu yüzden onu kullanır.==

### Gezinme

Yükseklik, DFS’in en kısa örneğidir:

```java
int maxDepth(TreeNode n) {
    return n == null ? 0 : 1 + Math.max(maxDepth(n.left), maxDepth(n.right));
}
```

BFS kuyruk kullanır ve seviye seviye gezer:

```java
List<Integer> bfs(Map<Integer, List<Integer>> graph, int start) {
    List<Integer> order = new ArrayList<>();
    Deque<Integer> queue = new ArrayDeque<>(List.of(start));
    Set<Integer> seen = new HashSet<>(List.of(start));
    while (!queue.isEmpty()) {
        int v = queue.poll();
        order.add(v);
        for (int next : graph.getOrDefault(v, List.of())) {
            if (seen.add(next)) queue.offer(next);
        }
    }
    return order;
}
```

`seen` olmadan döngülü grafta sonsuza kadar döner. Ağaçta döngü olmadığı için gerekmez.

| | BFS | DFS |
| --- | --- | --- |
| Yapı | kuyruk | stack ya da recursion |
| Güçlü yanı | ağırlıksız en kısa yol, seviyeler | döngü tespiti, topolojik sıra, bütün yollar |
| Bellek | en geniş seviye | en derin yol |

İkisi de O(V + E) zaman kullanır.

### Recursion riski

Derinlik çok büyürse Java’da `StackOverflowError`, JavaScript’te `RangeError` oluşur. Java kuyruk çağrısını optimize etmez. Çözüm, açık bir `ArrayDeque` ile aynı geziyi yapmaktır:

```java
List<Integer> preorder(TreeNode root) {
    List<Integer> out = new ArrayList<>();
    Deque<TreeNode> stack = new ArrayDeque<>();
    if (root != null) stack.push(root);
    while (!stack.isEmpty()) {
        TreeNode n = stack.pop();
        out.add(n.val);
        if (n.right != null) stack.push(n.right);
        if (n.left != null) stack.push(n.left);
    }
    return out;
}
```

### Gerçek kullanım

Servis bağımlılıklarında döngü aramak DFS işidir. Zamanlanmış işlerin çalışma sırasını bulmak topolojik sıralamadır.

## Aklında kalsın

- Arama maliyeti yüksekliktir.
- En az adım: BFS. Bağımlılık ve döngü: DFS.
- Grafta `seen` şart.
- Derinlik girdiyle büyüyorsa açık stack.

## Tuzaklar

- “BST’de arama O(log n)” deyip dengeyi söylememek.
- Ağırlıklı grafta BFS ile en kısa yol aramak.

## Devamı sorulabilir

- Yönlü grafta döngüyü DFS ile nasıl bulursun?
- Veritabanı index’i neden hash değil B-tree’dir?
