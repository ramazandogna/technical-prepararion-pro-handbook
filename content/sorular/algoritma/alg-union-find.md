---
id: alg-union-find
baslik: Birbirine bağlı hesapları union-find ile nasıl gruplarsın?
soru_en: Group connected items as connections arrive. Implement union-find and explain its cost.
konu: algoritma
zorluk: orta
onem: iyi
tur: kod
dakika: 12
etiketler: ["union-find","graph","disjoint-set"]
kaynaklar: ["repo:software-engineering-roadmap/gates/08-algorithms.md"]
ilgili: ["cs-graph-bfs-dfs-grid","alg-topological-sort"]
sahip: w2
---
## Soru

`n` kullanıcı var ve “a ile b aynı kişi” bilgileri **tek tek** geliyor. Her an iki soruya hızlı cevap ver: bu ikisi aynı grupta mı, toplam kaç grup var?

## İpuçları

1. Her gelen bilgide BFS çalıştırmak ne kadar sürer?
2. Her gruba bir temsilci seç. Aynı grupta olmak, aynı temsilciye sahip olmaktır.
3. Birleştirmek, bir temsilciyi diğerine bağlamaktır.
4. Zincir uzarsa arama yavaşlar. Küçük ağacı büyüğe bağla ve ararken yolu kısalt.

## Kısa cevap

Her grubu bir ağaç olarak tutar, kökünü temsilci sayarım: `find` kökü bulur, `union` iki kökü bağlar. ==Küçüğü büyüğe bağlamak ve yolu kısaltmak işlemleri pratikte sabit zamana indirir.== Bağlantılar zamanla eklenirken BFS’i her seferinde yeniden çalıştırmaktan çok daha ucuzdur.

## Cevap

### Kod

```ts
class UnionFind {
  private readonly parent: number[]
  private readonly size: number[]
  groups: number

  constructor(n: number) {
    this.parent = Array.from({ length: n }, (_, i) => i)
    this.size = new Array<number>(n).fill(1)
    this.groups = n
  }

  find(x: number): number {
    while (this.parent[x] !== x) {
      this.parent[x] = this.parent[this.parent[x]] // yolu kısalt
      x = this.parent[x]
    }
    return x
  }

  union(a: number, b: number): boolean {
    let ra = this.find(a)
    let rb = this.find(b)
    if (ra === rb) return false // zaten aynı grup
    if (this.size[ra] < this.size[rb]) [ra, rb] = [rb, ra]
    this.parent[rb] = ra // küçük, büyüğe bağlanır
    this.size[ra] += this.size[rb]
    this.groups--
    return true
  }

  connected(a: number, b: number): boolean {
    return this.find(a) === this.find(b)
  }
}
```

### Maliyet

İki iyileştirmeyle işlem başına amortized O(α(n)). α ters Ackermann fonksiyonudur ve gerçekçi her n için 5’i geçmez. Bellek O(n).

### union’ın dönüş değeri işe yarar

==`false`, yeni kenarın zaten bağlı iki düğümü birleştirdiğini söyler, yani yönsüz grafta bir döngü kurar.== Kruskal’ın minimum spanning tree algoritması tam bunu kullanır: kenarları ucuzdan pahalıya sırala, `false` dönenleri atla.

### BFS mi, union-find mı?

| Durum | Seçim |
| --- | --- |
| Graf hazır, bir kez sorulacak | BFS ya da DFS |
| Kenarlar zamanla ekleniyor | union-find |
| Yolun kendisi gerekiyor | BFS |
| Kenar siliniyor | union-find uygun değil |
| Yönlü bağımlılık | topolojik sıralama |

Kimlikler sayı değilse, örneğin e-posta ise, önce `Map` ile sayıya çevir.

## Aklında kalsın

- Grup: ağaç. Temsilci: kök.
- Küçüğü büyüğe bağla, yolu kısalt.
- `union` `false` dönerse döngü var.
- Silmeyi desteklemez.

## Tuzaklar

- Kökler yerine elemanların kendisini bağlamak: `parent[b] = a`.
- Grup sayısını `parent` dizisindeki farklı değerlerle saymak. Yollar kısalmamış olabilir.

## Devamı sorulabilir

- Ortak e-postası olan hesapları nasıl birleştirirsin?
- Ada sayısını, kareler tek tek karaya dönüşürken nasıl güncel tutarsın?
