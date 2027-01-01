---
id: alg-topological-sort
baslik: Ön koşullu dersleri hangi sırayla alabilirsin, döngü varsa ne olur?
soru_en: Given courses and prerequisites, return a valid order, or an empty list if there is a cycle.
konu: algoritma
zorluk: orta
onem: sart
tur: kod
dakika: 15
etiketler: ["graph","topological-sort","bfs"]
kaynaklar: ["repo:software-engineering-roadmap/gates/08-algorithms.md"]
ilgili: ["cs-graph-bfs-dfs-grid","alg-union-find","be-dsa-trees-graphs"]
sahip: w2
---
## Soru

`0..n-1` numaralı dersler ve `[ders, önKoşul]` çiftleri veriliyor. Bütün dersleri alabileceğin bir sıra döndür. Mümkün değilse boş dizi.

`n = 4`, `[[1,0],[2,0],[3,1],[3,2]]` için `[0,1,2,3]` geçerlidir.

## İpuçları

1. Ön koşulu olmayan dersleri hemen alabilirsin. Bunları nasıl bulursun?
2. Her düğüm için kalan ön koşul sayısını tut (in-degree).
3. Bir dersi alınca ona bağlı derslerin sayacını azalt. Sıfıra inen sıraya girer.
4. Döngüdeki derslerin sayacı hiç sıfıra iner mi?

## Kısa cevap

Her dersin kalan ön koşul sayısını tutar, sıfır olanları kuyruğa koyar, aldıkça komşularının sayacını azaltırım. ==Döngüdeki düğümlerin sayacı hiç sıfırlanmaz, bu yüzden sonuç n’den kısaysa döngü vardır.== Zaman O(V + E).

## Cevap

### Desen: topolojik sıralama (Kahn)

```ts
function courseOrder(n: number, prerequisites: readonly (readonly [number, number])[]): number[] {
  const next: number[][] = Array.from({ length: n }, () => [])
  const needed = new Array<number>(n).fill(0)
  for (const [course, before] of prerequisites) {
    next[before].push(course) // önce before, sonra course
    needed[course]++
  }

  const order: number[] = []
  for (let c = 0; c < n; c++) if (needed[c] === 0) order.push(c)

  for (let head = 0; head < order.length; head++) {
    for (const course of next[order[head]]) {
      if (--needed[course] === 0) order.push(course)
    }
  }
  return order.length === n ? order : []
}
```

`order` hem kuyruk hem sonuçtur. `head` okunan yeri gösterir.

### Kenar yönü

En sık hata budur. ==Ok, önce yapılması gerekenden sonrakine gider.== `[1, 0]` çifti `0 -> 1` demektir. Kodlamadan önce yönü yüksek sesle söyle.

### DFS ile aynı iş

DFS’te bir düğüm, bütün bağımlıları bittikten sonra listeye eklenir ve liste ters çevrilir. Döngü için üç durum tutulur: görülmedi, yolda, bitti. “Yolda” olan bir düğüme yeniden gelmek döngüdür. Kahn recursion kullanmaz, büyük grafta daha güvenlidir.

### Karmaşıklık

Her düğüm ve kenar bir kez işlenir: O(V + E) zaman ve bellek.

### Nerede karşına çıkar?

- Derleme araçlarında paketlerin sırası.
- Veritabanı migration’ları ve zamanlanmış iş zincirleri.
- Aynı turda kuyruğa giren düğümler birbirinden bağımsızdır, paralel çalıştırılabilir.

Birden çok geçerli sıra olabilir. En küçük numaralı önce isteniyorsa kuyruk yerine min-heap kullan.

## Aklında kalsın

- “Önce bu, sonra şu”: topolojik sıralama.
- Sayacı sıfır olan hazırdır.
- Sonuç kısaysa döngü var.
- Ok önceliden sonrakine gider.

## Tuzaklar

- Kenarı ters kurmak.
- Yönsüz graftaki `visited` mantığını yönlü grafta döngü için kullanmak. Aynı düğüme iki yoldan varmak döngü değildir.

## Devamı sorulabilir

- Bütün dersleri bitirmek için en az kaç dönem gerekir?
- Döngünün hangi derslerden oluştuğunu nasıl gösterirsin?
