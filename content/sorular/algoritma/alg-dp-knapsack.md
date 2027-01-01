---
id: alg-dp-knapsack
baslik: Her eşyayı bir kez alabildiğin çantaya en çok değeri nasıl sığdırırsın?
soru_en: Maximise value within a weight limit when each item can be used once (0/1 knapsack).
konu: algoritma
zorluk: zor
onem: iyi
tur: kod
dakika: 15
etiketler: ["dynamic-programming","knapsack","subset-sum"]
kaynaklar: ["repo:software-engineering-roadmap/gates/08-algorithms.md"]
ilgili: ["cs-greedy-vs-dp-coins","cs-backtracking-subsets","alg-dp-house-robber"]
sahip: w2
---
## Soru

Her eşyanın ağırlığı ve değeri var. Çantanın kapasitesi belli, her eşya **en fazla bir kez** alınabilir. En yüksek toplam değer nedir?

Kapasite 4, eşyalar (ağırlık, değer): (3, 30), (2, 20), (2, 20). Cevap 40.

## İpuçları

1. Değer/ağırlık oranına göre almak her zaman doğru mu? Kapasiteyi tam dolduramazsa?
2. Her eşya için iki seçenek var: al ya da alma.
3. `dp[c]`: kapasite c iken en yüksek değer. Yeni eşya gelince nasıl güncellenir?
4. Kapasiteyi küçükten büyüğe gezersen aynı eşya iki kez alınabilir mi?

## Kısa cevap

`dp[c]`, kapasite c için en yüksek değerdir ve her eşyada “al ya da alma” ile güncellenir. ==Tek boyutlu tabloda kapasiteyi büyükten küçüğe gezerim, yoksa aynı eşya birden çok kez alınır.== Zaman O(eşya × kapasite), bellek O(kapasite).

## Cevap

### Kod

```ts
type Item = { weight: number; value: number } // weight pozitif tam sayı

function knapsack(items: readonly Item[], capacity: number): number {
  const dp = new Array<number>(capacity + 1).fill(0)
  for (const { weight, value } of items) {
    for (let c = capacity; c >= weight; c--) {
      dp[c] = Math.max(dp[c], dp[c - weight] + value)
    }
  }
  return dp[capacity]
}
```

`dp[c]` eski hâli “alma”, `dp[c - weight] + value` ise “al” seçeneğidir.

### Neden tersten?

`dp[c - weight]` bu eşyadan **önceki** değeri göstermeli. Büyükten küçüğe gidince küçük index’ler henüz güncellenmemiştir.

```text
kapasite 4, tek eşya (2, 20)
artan   dp[2]=20, dp[4]=dp[2]+20=40   eşya iki kez alındı
azalan  dp[4]=20, dp[2]=20            doğru
```

==Her eşyadan sınırsız alınabiliyorsa artan sıra tam istenen şeydir.== Bozuk para sorusu böyledir.

### Greedy neden olmaz?

Kapasite 10, eşyalar (6, 66), (5, 50), (5, 50). Oranı en yüksek olan ilki. Onu alınca geriye 4 kalır ve diğerleri sığmaz: 66. Doğru cevap 100. Eşyalar bölünebilseydi greedy doğru olurdu.

### Kılık değiştirmiş hâlleri

Diziyi toplamları eşit iki parçaya bölmek, “toplamın yarısını tam doldurabilir miyim?” sorusudur:

```ts
function canPartition(nums: readonly number[]): boolean {
  const total = nums.reduce((a, b) => a + b, 0)
  if (total % 2 !== 0) return false
  const half = total / 2
  const reachable = new Array<boolean>(half + 1).fill(false)
  reachable[0] = true
  for (const n of nums) {
    for (let s = half; s >= n; s--) reachable[s] ||= reachable[s - n]
  }
  return reachable[half]
}
```

Burada sayılar pozitif tam sayıdır. Bütçeye sığan en iyi iş listesi de aynı kalıptır.

### Karmaşıklık notu

O(n · kapasite) pseudo-polynomial’dır: süre kapasitenin basamak sayısına değil değerine bağlıdır. Kapasite milyarsa bu yol kullanılamaz.

## Aklında kalsın

- Her eşya: al ya da alma.
- Bir kez: kapasite azalan. Sınırsız: artan.
- Eşit bölme gizli bir knapsack’tir.
- Kapasite çok büyükse uygun değildir.

## Tuzaklar

- Döngü yönünü karıştırmak. Kod çalışır, sonuç yanlış çıkar.
- Oran sıralamasına güvenmek.

## Devamı sorulabilir

- Hangi eşyaların seçildiğini nasıl bulursun?
- Hedef toplama ulaşan alt küme **sayısını** nasıl hesaplarsın?
