---
id: cs-validate-bst
baslik: Bu BST doğrulama kodu hangi ağaçta yanılıyor?
soru_en: This validate-BST function passes simple tests but is wrong. Find a counter-example and fix it.
konu: algoritma
zorluk: orta
onem: sart
tur: hata-bul
dakika: 10
etiketler: ["binary-tree","bst","recursion"]
kaynaklar: ["ios:cs-validate-bst"]
ilgili: ["be-dsa-trees-graphs","be-dsa-tree-set","cs-backtracking-subsets"]
sahip: w2
---
## Soru

Fonksiyon bir ikili ağacın geçerli **binary search tree** olup olmadığını denetliyor ama yanlış. Yanıldığı bir ağaç çiz ve düzelt.

```ts
type TreeNode = { val: number; left: TreeNode | null; right: TreeNode | null }

function isValidBST(node: TreeNode | null): boolean {
  if (!node) return true
  if (node.left && node.left.val >= node.val) return false
  if (node.right && node.right.val <= node.val) return false
  return isValidBST(node.left) && isValidBST(node.right)
}
```

## İpuçları

1. BST kuralı yalnızca doğrudan çocuklar için mi, bütün alt ağaç için mi?
2. Kökü 5, sağ çocuğu 7 yap. 7’nin sol çocuğuna hangi değeri koyarsan kod yanılır?
3. Her düğüm, atalarından gelen bir aralığın içinde olmalı.
4. Sola inerken üst sınır, sağa inerken alt sınır daralır. `min` ve `max` değerlerini parametre olarak taşı.

## Kısa cevap

Kod her düğümü yalnızca çocuklarıyla karşılaştırıyor. ==BST kuralı bütün alt ağaç için geçerlidir: soldaki her değer küçük, sağdaki her değer büyük olmalı.== Çözüm, her düğüme izin verilen aralığı aşağı taşımaktır.

## Cevap

### Karşı örnek

```text
    5
     \
      7
     /
    3     3 < 7 doğru, ama 5'in sağında 3 olamaz
```

Her ebeveyn çocuk çifti doğru göründüğü için kod `true` döner.

### Düzeltme: aralığı taşı

```ts
type Node = { val: number; left: Node | null; right: Node | null }

function isBST(node: Node | null, min = -Infinity, max = Infinity): boolean {
  if (!node) return true
  if (node.val <= min || node.val >= max) return false
  return isBST(node.left, min, node.val) && isBST(node.right, node.val, max)
}
```

Örnekte 7’ye aralık `(5, ∞)`, 3’e `(5, 7)` gelir. 3 aralık dışında kalır.

Java’da `int` sınırlarıyla başlama: düğümün değeri `Integer.MIN_VALUE` olabilir. `long` ya da `null` kullan.

### İkinci yol: in-order gezinme

==BST’yi sol, düğüm, sağ sırasıyla gezersen değerler kesin artar.== Önceki değeri tutup karşılaştırmak yeter. Açık stack ile yazarsan derin ağaçta call stack taşmaz:

```ts
function isBSTInorder(root: Node | null): boolean {
  const stack: Node[] = []
  let node = root
  let prev = -Infinity
  while (node || stack.length > 0) {
    while (node) {
      stack.push(node)
      node = node.left
    }
    node = stack.pop()!
    if (node.val <= prev) return false
    prev = node.val
    node = node.right
  }
  return true
}
```

### Karmaşıklık

Her düğüme bir kez bakılır: O(n) zaman. Bellek ağacın yüksekliği h kadar: dengeli ağaçta O(log n), zincir hâlindeyse O(n).

### Bağlam

BST’de arama O(h) sürer. Dengesiz ağaçta bu O(n)’e düşer. Red-black ve AVL ağaçları yüksekliği log n civarında tutmak için vardır.

## Aklında kalsın

- Kural alt ağacın tamamı içindir.
- Aralığı aşağı taşı.
- In-order gezinme sıralı dizi verir.
- Bellek O(h).

## Tuzaklar

- Eşit değerleri gözden kaçırmak. Kopyalara izin var mı, sor.
- Her düğümde alt ağacın en küçük ve en büyüğünü yeniden hesaplamak. Zincir ağaçta O(n²) olur.

## Devamı sorulabilir

- BST’de k. en küçük elemanı nasıl bulursun?
- İki düğümün en yakın ortak atasını BST özelliğiyle nasıl bulursun?
