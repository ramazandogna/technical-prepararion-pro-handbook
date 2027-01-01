---
id: alg-dp-house-robber
baslik: Komşu iki evi seçmeden en çok parayı nasıl toplarsın?
soru_en: Pick values so that no two are adjacent and the total is maximal. Go from recursion to O(1) space.
konu: algoritma
zorluk: orta
onem: sart
tur: kod
dakika: 12
etiketler: ["dynamic-programming","memoization"]
kaynaklar: ["repo:software-engineering-roadmap/gates/08-algorithms.md"]
ilgili: ["cs-greedy-vs-dp-coins","alg-dp-knapsack","alg-dp-lis"]
sahip: w2
---
## Soru

Bir sıradaki evlerde para var. Yan yana iki evden birden alamazsın. Alabileceğin en yüksek toplam nedir? Recursive çözümden başlayıp O(1) belleğe in.

`[2, 7, 9, 3, 1]` için 12.

## İpuçları

1. Son ev için iki seçeneğin var: al ya da alma. Her biri geride hangi soruyu bırakır?
2. Recursive çözümde aynı index kaç kez hesaplanıyor?
3. `best(i) = max(best(i - 1), best(i - 2) + nums[i])`.
4. Bu formül kaç önceki değere bakıyor? Bütün diziyi saklaman gerekir mi?

## Kısa cevap

Her evde iki seçenek var: atla ya da al ve iki önceki en iyiye ekle. ==`best(i)`, `best(i-1)` ile `best(i-2) + nums[i]` değerlerinin büyüğüdür.== Yalnızca son iki değer gerektiği için O(n) zaman ve O(1) bellek yeter.

## Cevap

### 1. Recursion

`best(n-1)` iki alt soruyu çağırır, onlar da ikişer tane. Aynı index’ler tekrar hesaplanır ve zaman üstel büyür.

### 2. Memo

```ts
function robMemo(nums: readonly number[]): number {
  const memo = new Map<number, number>()
  const best = (i: number): number => {
    if (i < 0) return 0
    const known = memo.get(i)
    if (known !== undefined) return known
    const result = Math.max(best(i - 1), best(i - 2) + nums[i])
    memo.set(i, result)
    return result
  }
  return best(nums.length - 1)
}
```

Her index bir kez hesaplanır: O(n) zaman, O(n) bellek.

### 3. İki değişken

```ts
function rob(nums: readonly number[]): number {
  let beforeLast = 0 // best(i - 2)
  let last = 0 // best(i - 1)
  for (const money of nums) {
    const current = Math.max(last, beforeLast + money)
    beforeLast = last
    last = current
  }
  return last
}
```

```text
ev        2   7   9   3   1
en iyi    2   7   11  11  12
```

### DP’yi kurmanın dört adımı

1. **Durum:** `best(i)`, ilk `i + 1` evden alınabilecek en yüksek para. Bunu bir cümleyle söyleyemiyorsan kod yazma.
2. **Geçiş:** son karar neydi?
3. **Başlangıç:** ev yoksa 0.
4. **Sıra ve bellek:** hangi önceki değerlere bakılıyor?

==Mülakatta bu sırayla ilerlemek, hazır tabloyu ezberden yazmaktan daha ikna edicidir.==

### Greedy neden olmaz?

“En değerli evi al” `[4, 5, 4]` için 5 verir, doğru cevap 8. “Tek ya da çift sıradakileri topla” da `[5, 1, 1, 5]` için 6 verir, doğru cevap 10.

Aynı geçiş `climbing stairs`, en düşük maliyetli merdiven ve şifre çözme sorularında da görünür.

## Aklında kalsın

- Son karar: al ya da atla.
- Recursion, memo, tablo, sabit bellek.
- Durumu bir cümleyle tanımla.
- Yalnızca bakılan değerleri sakla.

## Tuzaklar

- Boş dizi ve tek evi denememek.
- `beforeLast` değerini erken güncellemek.

## Devamı sorulabilir

- Evler daire şeklinde dizilirse ne değişir?
- Hangi evlerin seçildiğini nasıl döndürürsün?
