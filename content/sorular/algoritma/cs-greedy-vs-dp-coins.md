---
id: cs-greedy-vs-dp-coins
baslik: En az sayıda bozuk para sorusunda greedy neden yanılır?
soru_en: Return the minimum number of coins that make up the amount. Would always taking the largest coin work?
konu: algoritma
zorluk: zor
onem: sart
tur: kod
dakika: 15
etiketler: ["dynamic-programming","greedy"]
kaynaklar: ["ios:cs-greedy-vs-dp-coins"]
ilgili: ["alg-dp-house-robber","alg-dp-knapsack","be-dsa-patterns"]
sahip: w2
---
## Soru

Para birimleri ve bir tutar veriliyor. Tutarı oluşturan en az para sayısını döndür, mümkün değilse -1. Her paradan sınırsız var. “Hep en büyüğünü al” çalışır mı? Sonra doğru çözümü yaz.

## İpuçları

1. `[1, 3, 4]` ve 6 için en büyüğü alarak kaç para kullanırsın? Daha azı var mı?
2. `dp[a]`, `a` tutarı için en az para sayısı olsun. `dp[0]` kaçtır?
3. Son kullanılan para `c` ise geriye `a - c` kalır. `dp[a]` bundan nasıl yazılır?
4. Tutarları 1’den başlayarak doldur. Ulaşılamayanlar `Infinity` kalsın, sonda -1’e çevir.

## Kısa cevap

Greedy genelde yanlıştır: `[1, 3, 4]` ile 6 için 4+1+1 alır, oysa 3+3 iki paradır. ==Bir tutarın en iyi çözümü, son parayı çıkarınca kalan daha küçük tutarın en iyi çözümüne dayanır.== Bu yüzden tabloyu küçükten büyüğe doldururum, zaman O(tutar × para çeşidi).

## Cevap

### Desen: bottom-up DP

İki işaret birlikte görünür: en iyi çözüm küçük alt problemlerin en iyisinden kurulur (optimal substructure) ve aynı alt problemler tekrar tekrar çıkar (overlapping subproblems).

1. **Durum:** `dp[a]`, `a` için en az para.
2. **Geçiş:** `dp[a] = 1 + min(dp[a - c])`, her uygun `c` için.
3. **Başlangıç:** `dp[0] = 0`.
4. **Sıra:** küçük tutardan büyüğe.

```ts
function coinChange(coins: readonly number[], amount: number): number {
  const dp = new Array<number>(amount + 1).fill(Infinity)
  dp[0] = 0
  for (let a = 1; a <= amount; a++) {
    for (const c of coins) {
      if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1)
    }
  }
  return dp[amount] === Infinity ? -1 : dp[amount]
}
```

```text
coins [1,3,4]
a    0 1 2 3 4 5 6
dp   0 1 2 1 1 2 2     dp[6] = dp[3] + 1 = 2
```

Zaman O(tutar × çeşit), bellek O(tutar).

### Top-down mı, bottom-up mı?

Recursion ve memo çoğu zaman daha kolay yazılır ve yalnızca gereken durumları hesaplar. Büyük tutarda call stack taşabilir. Tablo bu riski taşımaz.

### Greedy ne zaman doğrudur?

Yerel en iyi seçimin hiçbir zaman zarar vermediğini gösterebiliyorsan. ==Gösterme yolu exchange argument’tır: en iyi çözümdeki seçimi seninkiyle değiştir ve sonucun kötüleşmediğini göster.==

- En çok toplantıya katılmak: en erken biteni seç. Onun yerine geç biten seçmek kalan zamanı artırmaz.
- Jump game: ulaşılabilen en uzak index’i tut.
- 1, 5, 10, 25, 50, 100 gibi yaygın para sistemlerinde greedy doğru çalışır. Rastgele birimlerde çalışmaz.

Mülakatta greedy önerirsen hemen küçük bir karşı örnek ara.

## Aklında kalsın

- Karşı örnek: `[1, 3, 4]`, 6.
- Durum, geçiş, başlangıç, sıra.
- Ulaşılamayan için `Infinity`, sonda -1.
- Greedy kanıt ister.

## Tuzaklar

- Kanıtsız greedy yazmak.
- `Infinity` döndürmek.
- Tabloyu 0 ile doldurmak. `min` hep 0 verir.

## Devamı sorulabilir

- En az sayı yerine kaç farklı yol olduğunu sorsam döngülerin sırası neden önemli olur?
- Hangi paraların kullanıldığını nasıl döndürürsün?
