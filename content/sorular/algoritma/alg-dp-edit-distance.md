---
id: alg-dp-edit-distance
baslik: İki kelime arasındaki düzenleme mesafesini nasıl hesaplarsın?
soru_en: Return the minimum number of inserts, deletes and replacements to turn one word into another.
konu: algoritma
zorluk: zor
onem: iyi
tur: kod
dakika: 18
etiketler: ["dynamic-programming","string","2d-dp"]
kaynaklar: ["repo:software-engineering-roadmap/gates/08-algorithms.md"]
ilgili: ["alg-dp-house-robber","alg-dp-knapsack"]
sahip: w2
---
## Soru

Bir kelimeyi diğerine çevirmek için en az kaç işlem gerekir? İşlemler: harf ekle, sil, değiştir.

`"horse"` ile `"ros"` için 3.

## İpuçları

1. İki kelimenin son harflerine bak. Aynıysa ne yaparsın?
2. Farklıysa üç seçeneğin var. Her biri hangi kısa kelime çiftini bırakır?
3. `dp[i][j]`: ilk kelimenin ilk i harfini, ikincinin ilk j harfine çevirmenin maliyeti.
4. Kelimelerden biri boşsa cevap ne?

## Kısa cevap

`dp[i][j]`, ilk i harfi ilk j harfe çevirmenin en düşük maliyetidir. ==Son harfler aynıysa maliyet çaprazdan gelir, değilse silme, ekleme ve değiştirmenin en ucuzuna 1 eklenir.== Zaman O(m · n), yalnızca önceki satıra bakıldığı için bellek O(n)’e iner.

## Cevap

### Desen: iki dizili DP

İki string’i karşılaştıran soruların çoğunda durum iki önekten oluşur.

| Son işlem | Nereden gelir? |
| --- | --- |
| Harfler aynı | `dp[i-1][j-1]` |
| Değiştir | `dp[i-1][j-1] + 1` |
| Sil | `dp[i-1][j] + 1` |
| Ekle | `dp[i][j-1] + 1` |

```ts
function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = 0; i <= a.length; i++) dp[i][0] = i // hepsini sil
  for (let j = 0; j <= b.length; j++) dp[0][j] = j // hepsini ekle

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1])
    }
  }
  return dp[a.length][b.length]
}
```

### Tablo

```text
      ""  r  o  s
""    0   1  2  3
h     1   1  2  3
o     2   2  1  2
r     3   2  2  2
s     4   3  3  2
e     5   4  4  3
```

Sağ alt köşe cevaptır: 3.

### Belleği azaltmak

```ts
function editDistanceRow(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      row[j] = a[i - 1] === b[j - 1] ? prev[j - 1] : 1 + Math.min(prev[j - 1], prev[j], row[j - 1])
    }
    prev = row
  }
  return prev[b.length]
}
```

==Yapılan işlemlerin kendisi isteniyorsa bütün tablo gerekir, çünkü sondan başa yürünür.==

### Akraba soru: LCS

En uzun ortak alt dizi (longest common subsequence) aynı tabloyu kullanır: harfler aynıysa `dp[i-1][j-1] + 1`, değilse üst ve solun büyüğü. Diff araçlarının temelinde bu fikir vardır. Düzenleme mesafesi ise yazım önerisi ve bulanık aramada kullanılır.

## Aklında kalsın

- İki string: durum iki önek.
- Aynıysa çapraz, değilse üçünün en küçüğü artı 1.
- İlk satır ve sütun boş kelimedir.
- Yalnızca sayı gerekiyorsa tek satır yeter.

## Tuzaklar

- Tablo index’i ile harf index’ini karıştırmak. `dp[i]`, `a[i - 1]` harfine bakar.
- `fill([])` ile iki boyutlu dizi kurmak. Bütün satırlar aynı diziyi paylaşır.

## Devamı sorulabilir

- Değiştirmenin maliyeti 2 olsaydı ne değişirdi?
- 100 bin kelimelik sözlükte en yakın kelimeyi nasıl hızlı bulursun?
