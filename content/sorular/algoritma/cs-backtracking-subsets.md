---
id: cs-backtracking-subsets
baslik: Bir dizinin bütün alt kümelerini backtracking ile nasıl üretirsin?
soru_en: Return all subsets. Then only those that sum to a target. What does pruning mean?
konu: algoritma
zorluk: orta
onem: iyi
tur: kod
dakika: 15
etiketler: ["recursion","backtracking","dfs"]
kaynaklar: ["ios:cs-backtracking-subsets"]
ilgili: ["cs-validate-bst","be-dsa-patterns","alg-dp-knapsack"]
sahip: w2
---
## Soru

Birbirinden farklı tam sayıların **bütün alt kümelerini** döndür. Sonra yalnızca toplamı hedefe eşit olanları döndürecek şekilde değiştir. “Budama” (pruning) ne demek?

## İpuçları

1. Her eleman ya içeride ya dışarıda. Kaç alt küme eder?
2. Tek bir `path` dizisi ve bir `start` index’i tut. Recursion’ın her düğümü bir alt kümedir.
3. Kalıp: seç, derine in, seçimi geri al.
4. Sayılar pozitif ve sıralıysa, sıradaki sayı kalan toplamı aşınca devam etmenin anlamı var mı?

## Kısa cevap

Bir yol tutarım: eleman ekler, kalanlarla devam eder, dönünce elemanı geri alırım. ==Budama, sonuç veremeyeceği belli olan dala hiç girmemektir.== 2ⁿ alt küme olduğundan zaman O(n · 2ⁿ), bu çıktının boyutudur ve altına inilemez.

## Cevap

### Desen: seç, ilerle, geri al

```ts
function subsets(nums: readonly number[]): number[][] {
  const result: number[][] = []
  const path: number[] = []
  const go = (start: number): void => {
    result.push([...path]) // kopya
    for (let i = start; i < nums.length; i++) {
      path.push(nums[i])
      go(i + 1)
      path.pop()
    }
  }
  go(0)
  return result
}
```

`[1, 2, 3]` için gezilen sıra: `[]`, `[1]`, `[1,2]`, `[1,2,3]`, `[1,3]`, `[2]`, `[2,3]`, `[3]`.

==`path` tek bir dizidir ve sürekli değişir, bu yüzden sonuca kopyası eklenir.== Kopyalamazsan sonuçtaki her eleman aynı boş diziyi gösterir.

### Hedef toplam ve budama

Sayıların pozitif olduğunu varsayıyoruz:

```ts
function subsetsWithSum(nums: readonly number[], target: number): number[][] {
  const sorted = [...nums].sort((a, b) => a - b)
  const result: number[][] = []
  const path: number[] = []
  const go = (start: number, remaining: number): void => {
    if (remaining === 0) {
      result.push([...path])
      return
    }
    for (let i = start; i < sorted.length; i++) {
      if (sorted[i] > remaining) break // sonrakiler daha da büyük
      path.push(sorted[i])
      go(i + 1, remaining - sorted[i])
      path.pop()
    }
  }
  go(0, target)
  return result
}
```

Budama en kötü durumu değiştirmez ama pratikte çok dalı keser. Negatif sayı varsa bu kural yanlıştır, çünkü toplam sonradan azalabilir.

### Şablonu taşımak

Dört şeyi belirle: durum (`path`, `start`), seçenekler, ne zaman kaydedeceğin, ne zaman keseceğin.

- **Permütasyon:** `start` yerine “kullanıldı” dizisi.
- **Girdide tekrar varsa:** sırala ve `if (i > start && sorted[i] === sorted[i - 1]) continue` ekle.
- **N-Queens, Sudoku:** seçimden önce geçerlilik kontrolü.

### Karmaşıklık

Zaman O(n · 2ⁿ), sonuç hariç bellek O(n) recursion derinliği. Çok derin recursion JavaScript’te `RangeError` verir. Burada derinlik n kadardır ve n zaten küçük olmak zorundadır.

Yalnızca **kaç tane** ya da **mümkün mü** soruluyorsa bütün alt kümeleri üretme, DP düşün.

## Aklında kalsın

- Seç, ilerle, geri al.
- Sonuca kopya ekle.
- Budama için sıralama yardım eder.
- Sayı soruluyorsa DP.

## Tuzaklar

- `result.push(path)` yazmak.
- `pop()` çağrısını unutmak.

## Devamı sorulabilir

- Alt kümeleri bit maskesiyle recursion olmadan nasıl üretirsin?
- Aynı sayıyı birden çok kez kullanabilseydin hangi satır değişirdi?
