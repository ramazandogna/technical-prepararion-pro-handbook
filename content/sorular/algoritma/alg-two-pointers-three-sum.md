---
id: alg-two-pointers-three-sum
baslik: Toplamı sıfır olan üçlüleri tekrarsız nasıl bulursun?
soru_en: Return all unique triplets that sum to zero (3Sum).
konu: algoritma
zorluk: orta
onem: sart
tur: kod
dakika: 15
etiketler: ["two-pointers","sorting","array"]
kaynaklar: ["repo:software-engineering-roadmap/gates/08-algorithms.md"]
ilgili: ["cs-warm-two-sum-map","be-dsa-patterns","cs-sliding-window-longest-unique"]
sahip: w2
---
## Soru

Bir sayı dizisinde toplamı 0 olan bütün **farklı** üçlüleri döndür. Aynı üçlü iki kez çıkmasın.

`[-1, 0, 1, 2, -1, -4]` için `[[-1, -1, 2], [-1, 0, 1]]`.

## İpuçları

1. Bir elemanı sabitlersen geriye hangi bildiğin soru kalır?
2. Dizi sıralıysa iki uçtan başla. Toplam küçükse hangi ucu oynatırsın?
3. Sıralı dizide tekrarlar yan yanadır. Aynı değeri iki kez başlangıç yapma.

## Kısa cevap

Diziyi sıralar, her elemanı sabitleyip kalan ikiliyi iki uçtan two pointers ile ararım. ==Sıralı dizide toplam küçükse yalnızca sol uç, büyükse yalnızca sağ uç işe yarar, bu yüzden her adım bir elemanı eler.== Zaman O(n²), kaba kuvvet O(n³) olurdu.

## Cevap

### Desen: sırala ve iki uçtan yaklaş

```ts
function threeSum(nums: readonly number[]): number[][] {
  const a = [...nums].sort((x, y) => x - y)
  const out: number[][] = []
  for (let i = 0; i < a.length - 2; i++) {
    if (a[i] > 0) break // en küçük pozitifse toplam 0 olamaz
    if (i > 0 && a[i] === a[i - 1]) continue // aynı ilk eleman
    let lo = i + 1
    let hi = a.length - 1
    while (lo < hi) {
      const sum = a[i] + a[lo] + a[hi]
      if (sum < 0) lo++
      else if (sum > 0) hi--
      else {
        out.push([a[i], a[lo], a[hi]])
        lo++
        hi--
        while (lo < hi && a[lo] === a[lo - 1]) lo++ // aynı ikinci eleman
      }
    }
  }
  return out
}
```

### Neden hiçbir çift kaçmaz?

Toplam küçükse `a[lo]`, kalan en büyük elemanla bile yetmiyor demektir. Onu başka hiçbir eş kurtaramaz, güvenle atılır. Büyük durumda aynı mantık `a[hi]` için geçerlidir.

### Tekrarlar

==Tekrarı sonradan `Set` ile temizlemek yerine, aynı değeri aynı konumda ikinci kez denememek yeterlidir.== Üçüncü eleman için kontrol gerekmez, çünkü ilk ikisi onu belirler.

### Karmaşıklık

Zaman O(n²): sıralama O(n log n), sonra n kez O(n) tarama. Bellek, sıralı kopya için O(n).

### Two pointers’ın üç biçimi

- **İki uçtan:** sıralı ikili toplam, palindrom, en çok su tutan kap.
- **Aynı yönde, farklı hızda:** yerinde tekrar silme, bağlı listede döngü.
- **İki dizide:** sıralı iki diziyi birleştirme.

## Aklında kalsın

- Bir elemanı sabitle, kalanı iki uçtan ara.
- Önce sırala.
- Tekrarı başlangıçta atla.
- Her adım bir elemanı eler.

## Tuzaklar

- Index istenirken sıralamak. Two Sum’da hash map daha uygundur.
- Tekrar atlarken `a[i] === a[i + 1]` bakmak. `[-1, -1, 2]` kaybolur.

## Devamı sorulabilir

- Toplamı hedefe en yakın üçlüyü nasıl bulursun?
- 4Sum için ne değişir?
