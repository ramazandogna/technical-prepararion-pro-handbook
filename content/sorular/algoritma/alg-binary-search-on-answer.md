---
id: alg-binary-search-on-answer
baslik: Sıralı dizi yokken binary search nasıl kullanılır?
soru_en: Find the minimum hourly speed that finishes all piles within h hours (binary search on the answer).
konu: algoritma
zorluk: orta
onem: iyi
tur: kod
dakika: 12
etiketler: ["binary-search","monotonic-predicate"]
kaynaklar: ["repo:software-engineering-roadmap/gates/08-algorithms.md"]
ilgili: ["be-dsa-search","cs-sorting-binary-search"]
sahip: w2
---
## Soru

İş yığınları var. Saatte `hız` kadar iş bitiyor, bir saatte yalnızca bir yığınla uğraşılıyor. Hepsini en fazla `h` saatte bitiren **en düşük tam sayı hız** nedir? `h` en az yığın sayısı kadardır.

`[3, 6, 7, 11]`, `h = 8` için 4.

## İpuçları

1. Bir hız verilse toplam saati hesaplamak kolay mı?
2. Hız 5 yetiyorsa 6 da yeter mi?
3. Cevaplar “yetmez, yetmez, yeter, yeter” diye dizilir. İlk “yeter” nerede?
4. En düşük ve en yüksek olası hız nedir?

## Kısa cevap

Olası hızlar üzerinde binary search yaparım: ortadaki hız yetiyorsa daha düşüğünü, yetmiyorsa daha yükseğini denerim. ==Binary search için sıralı dizi değil, bir kez yön değiştiren bir koşul gerekir.== Zaman O(n log m), m en büyük yığındır.

## Cevap

### Desen: cevap üzerinde arama

İki şart vardır:

1. Bir adayı denemek kolay.
2. Koşul tek yönlü: bir hız yetiyorsa daha yüksek her hız yeter.

```ts
function firstTrue(lo: number, hi: number, ok: (x: number) => boolean): number {
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2)
    if (ok(mid)) hi = mid // cevap mid olabilir
    else lo = mid + 1
  }
  return lo
}

function minSpeed(piles: readonly number[], h: number): number {
  const hoursAt = (speed: number): number =>
    piles.reduce((sum, pile) => sum + Math.ceil(pile / speed), 0)
  return firstTrue(1, Math.max(...piles), (speed) => hoursAt(speed) <= h)
}
```

```text
hız     1   2   3   4   5  ...
saat    27  15  10  8   8
yeter?  H   H   H   E   E
```

### Sınırlar

`firstTrue`, cevabın `[lo, hi]` içinde olduğunu varsayar. En büyük yığın kadar hız her yığını bir saatte bitirir, bu yüzden üst sınır güvenlidir. ==Üst sınırın gerçekten “yeter” olduğunu söylemek çözümün kanıtıdır.==

### Karmaşıklık

Her deneme O(n), deneme sayısı log m. Hızları tek tek denemek O(n · m) olurdu. Bellek O(1).

### Aynı kalıbı tanımak

Soruda “en küçük en büyük”, “en düşük kapasite” ya da “en az süre” geçiyorsa ve adayı kontrol etmek kolaysa dene:

- Paketleri D günde taşıyan en küçük gemi kapasitesi.
- Diziyi k parçaya bölerken en büyük parça toplamını küçültmek.
- Hatayı getiren ilk commit: `git bisect` aynı fikirdir.

## Aklında kalsın

- Tek yönlü koşul varsa binary search olur.
- İlk “yeter” için `hi = mid`.
- Sınırları gerekçelendir.
- Maliyet: kontrol × log aralık.

## Tuzaklar

- Koşulun tek yönlü olduğunu söylemeden aramaya başlamak.
- `Math.max(...piles)` çok büyük dizide argüman sınırına takılabilir. Döngü ya da `reduce` kullan.

## Devamı sorulabilir

- “Koşulu sağlayan en büyük değer” istenirse döngü nasıl değişir?
- Cevap kesirli olabilseydi ne zaman dururdun?
