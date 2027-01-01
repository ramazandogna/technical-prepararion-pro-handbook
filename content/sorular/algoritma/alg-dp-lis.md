---
id: alg-dp-lis
baslik: En uzun artan alt diziyi O(n log n)’de nasıl bulursun?
soru_en: Return the length of the longest strictly increasing subsequence. Start at O(n²), then improve it.
konu: algoritma
zorluk: zor
onem: ek
tur: kod
dakika: 15
etiketler: ["dynamic-programming","binary-search","subsequence"]
kaynaklar: ["repo:software-engineering-roadmap/gates/08-algorithms.md"]
ilgili: ["alg-dp-house-robber","be-dsa-search"]
sahip: w2
---
## Soru

Bir dizideki en uzun **kesin artan** subsequence’in uzunluğunu döndür. Elemanlar ardışık olmak zorunda değil ama sıraları korunmalı.

`[10, 9, 2, 5, 3, 7, 101, 18]` için 4, örneğin `[2, 3, 7, 18]`.

## İpuçları

1. `dp[i]` tam olarak i. elemanda **biten** en uzun dizi olsun. Hangi öncekiler ona eklenebilir?
2. Uzunluğu 3 olan iki dizi var: biri 5 ile, diğeri 9 ile bitiyor. Hangisi daha çok işe yarar?
3. Her uzunluk için en küçük son elemanı tut. Bu liste sıralı mıdır?

## Kısa cevap

O(n²) çözümde her eleman için kendisinden küçük öncekilerin en uzununa 1 eklerim. ==Hızlı çözümde her uzunluk için en küçük son elemanı tutarım, bu liste sıralı olduğu için yerini binary search ile bulurum.== Zaman O(n log n), bellek O(n).

## Cevap

### O(n²) DP

```ts
function lisQuadratic(nums: readonly number[]): number {
  const dp = new Array<number>(nums.length).fill(1)
  let best = 0
  for (let i = 0; i < nums.length; i++) {
    for (let j = 0; j < i; j++) {
      if (nums[j] < nums[i]) dp[i] = Math.max(dp[i], dp[j] + 1)
    }
    best = Math.max(best, dp[i])
  }
  return best
}
```

Cevap `dp`’nin son elemanı değil en büyüğüdür. En uzun dizi sonda bitmek zorunda değil.

### O(n log n)

`tails[k]`: uzunluğu `k + 1` olan artan dizilerin en küçük son elemanı. Küçük son eleman, sonradan uzatmayı kolaylaştırır.

```ts
function lis(nums: readonly number[]): number {
  const tails: number[] = []
  for (const n of nums) {
    let lo = 0
    let hi = tails.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (tails[mid] < n) lo = mid + 1
      else hi = mid
    }
    tails[lo] = n // sondaysa uzatır, değilse iyileştirir
  }
  return tails.length
}
```

```text
10   [10]
9    [9]
2    [2]
5    [2, 5]
3    [2, 3]
7    [2, 3, 7]
101  [2, 3, 7, 101]
18   [2, 3, 7, 18]
```

==`tails` gerçek bir alt dizi olmayabilir, yalnızca uzunluğu doğrudur.== `[2, 5, 1]` için `tails` `[1, 5]` olur ama 1, 5’ten sonra gelir.

### Kesin artan mı?

Eşit elemanlara da izin varsa ilk büyük elemanı ara: koşul `tails[mid] <= n` olur.

### Nerede çıkar?

İç içe zarflar sorusunda ve listeleri en az taşıma ile güncellemekte. Vue 3, anahtarlı listede yerinde kalabilecek en çok düğümü bulmak için LIS kullanır.

## Aklında kalsın

- `dp[i]`: i’de biten en uzun.
- `tails`: her uzunluk için en küçük son.
- `tails` uzunluğu doğru, içeriği cevap olmayabilir.
- Kesin artanda lower bound.

## Tuzaklar

- Subsequence ile subarray’i karıştırmak.
- `dp[n - 1]` döndürmek.

## Devamı sorulabilir

- Dizinin kendisini nasıl geri kurarsın?
- Kaç farklı en uzun dizi olduğunu nasıl sayarsın?
