---
id: cs-big-o-analysis
baslik: Bu fonksiyonun karmaşıklığı nedir ve push neden amortized O(1)?
soru_en: Give the time and space complexity of this function and derive it. What does amortised O(1) mean for push?
konu: algoritma
zorluk: orta
onem: sart
tur: kavram
dakika: 7
etiketler: ["big-o","complexity","amortized"]
kaynaklar: ["ios:cs-big-o-analysis"]
ilgili: ["be-dsa-bigo","cs-sorting-binary-search","fe-cs-big-o"]
sahip: w2
---
## Soru

Zaman ve bellek karmaşıklığını adım adım çıkar. Sonra `Array.prototype.push` için “amortized O(1)” ne demek, açıkla.

```ts
function pairsWithSum(nums: number[], target: number): number {
  const sorted = [...nums].sort((a, b) => a - b)
  let count = 0
  for (const n of sorted) {
    let lo = 0, hi = sorted.length - 1
    while (lo <= hi) {
      const mid = (lo + hi) >> 1
      if (sorted[mid] === target - n) { count++; break }
      if (sorted[mid] < target - n) lo = mid + 1
      else hi = mid - 1
    }
  }
  return count
}
```

## İpuçları

1. Fonksiyonu üç parçaya böl: kopyalama, sıralama, döngü. Her birinin maliyetini ayrı yaz.
2. İçteki `while` her adımda aralığa ne yapıyor?
3. Art arda gelen parçalar toplanır, iç içe olanlar çarpılır. Sonra en büyük terimi tut.
4. `push` için: dizi dolunca daha büyük alan ayrılıp her şey kopyalanır. Kapasite katlanarak büyüyorsa n eklemede toplam kaç kopya olur?

## Kısa cevap

Zaman O(n log n), bellek O(n). Sıralama O(n log n), döngü de n kez binary search yaptığı için O(n log n). ==Amortized O(1), tek bir `push` bazen O(n) olsa da çok sayıda `push`’un ortalamasının sabit kalması demektir.==

## Cevap

### Parça parça

| Parça | Zaman | Bellek |
| --- | --- | --- |
| `[...nums]` | O(n) | O(n) |
| `sort` | O(n log n) | O(n)’e kadar |
| `for` içinde binary search | n × O(log n) | O(1) |

Toplam: O(n) + O(n log n) + O(n log n) = O(n log n). Sabitler ve küçük terimler atılır.

==İki iç içe döngü görmek O(n²) demek için yetmez.== İçteki döngünün kaç kez döndüğüne bak. Burada aralık her adımda yarıya iner.

### Kurallar

- Art arda: topla. İç içe: çarp.
- Her adımda yarıya inen iş: log n.
- İki farklı girdi varsa ikisini de yaz: O(n + m).
- Recursion: zaman yaklaşık çağrı sayısı × çağrı başına iş. Bellek en derin stack kadar. Saf Fibonacci O(2ⁿ) zamanla üstten sınırlanır ama yalnızca O(n) stack kullanır.

### Amortized O(1)

Dinamik dizi yedek yer tutar. Çoğu `push` boş yere yazar. Yer bitince daha büyük alan ayrılır ve elemanlar kopyalanır, o tek çağrı O(n)’dir.

Kapasite her seferinde iki katına çıkarsa kopyaların toplamı 1 + 2 + 4 + ... + n, yani 2n’den azdır. n `push` için toplam O(n), çağrı başına ortalama O(1).

Amortized, “ortalama girdi” varsayımı değildir. Ardışık işlemlerin toplamı üzerine bir garantidir. Gecikmeye duyarlı bir yerde o tek pahalı çağrı yine hissedilir.

### O(n) yapılabilir mi?

Evet, sıralama yerine hash set ile. Bu sürüm aynı sonucu verir:

```ts
function pairsWithSumFast(nums: number[], target: number): number {
  const values = new Set(nums)
  return nums.filter((n) => values.has(target - n)).length
}
```

İki sürüm de eşi bulunan eleman sayısını verir ve elemanı kendisiyle eşleştirebilir. Gerçek çift sayısı isteniyorsa bu davranışı düzeltmek gerekir. Bunu fark edip sormak iyi bir işarettir.

## Aklında kalsın

- Parçala, maliyetini yaz, en büyüğünü tut.
- Binary search O(log n)’dir.
- Kopya, sıralama ve stack de bellek kullanır.
- Amortized: işlem dizisinin ortalaması.

## Tuzaklar

- Döngü sayısına bakıp O(n²) demek.
- Bellek karmaşıklığını sorulana kadar söylememek.

## Devamı sorulabilir

- `shift` neden `push` kadar ucuz değildir?
- Ortalama durum ile amortized arasındaki fark nedir?
