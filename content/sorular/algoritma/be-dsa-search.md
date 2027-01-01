---
id: be-dsa-search
baslik: Binary search’ü hatasız nasıl yazarsın?
soru_en: How does binary search work, when can you use it, and what are the classic bugs?
konu: algoritma
zorluk: kolay
onem: sart
tur: kod
dakika: 8
etiketler: ["binary-search","java","array"]
kaynaklar: ["sbe:be-dsa-search"]
ilgili: ["alg-binary-search-on-answer","cs-sorting-binary-search","cs-big-o-analysis"]
sahip: w2
---
## Soru

Sıralı bir dizide hedefin index’ini O(log n)’de bul, yoksa -1 döndür. Sonra tekrar eden elemanlarda **ilk** konumu bulan sürümü yaz. Sık yapılan üç hatayı söyle.

## İpuçları

1. Ortadaki elemana baktın ve hedef daha büyük. Hangi yarıyı atabilirsin, neden?
2. `(lo + hi) / 2` çok büyük index’lerde neden eksi çıkabilir?
3. `lo <= hi` ile dönüyorsan `hi = mid` yazmak ne zaman sonsuz döngü yapar?
4. İlk konum için hedefi bulunca durma. Cevabı aralıkta tutup sola daral.

## Kısa cevap

Ortaya bakar, hedefin olamayacağı yarıyı atarım, aralık her adımda yarıya indiği için O(log n) olur. ==Ön koşul, verinin aranan ölçüte göre sıralı olmasıdır.== Hatalar genelde taşma, sınır güncellemesi ve döngü koşulunun uyuşmamasıdır.

## Cevap

### Klasik sürüm

```java
int binarySearch(int[] a, int target) {
    int lo = 0, hi = a.length - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == target) return mid;
        if (a[mid] < target) lo = mid + 1;
        else hi = mid - 1;
    }
    return -1;
}
```

Aralık `[lo, hi]`, iki uç da dahil. Eleman kalmayınca `lo > hi` olur ve döngü biter.

Linear search her elemana bakar, O(n). Sıralı olmayan veride tek seçenek odur:

![Linear search: baştan sona tarama](img/07-be-linear-search.gif)

![Binary search: her adımda yarıya inme](img/08-be-binary-search.gif)

Görseldeki `(left + right) / 2` küçük dizilerde çalışır. Toplam `int` sınırını aşarsa eksiye düşer. Güvenli yazım `lo + (hi - lo) / 2`.

### İlk konum (lower bound)

```java
int lowerBound(int[] a, int target) {
    int lo = 0, hi = a.length; // hi dahil değil
    while (lo < hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] < target) lo = mid + 1;
        else hi = mid; // mid cevap olabilir, tut
    }
    return lo; // target'tan küçük olmayan ilk yer
}
```

`[1, 3, 3, 3, 5]` ve 3 için 1 döner. Hedef yoksa ekleneceği yeri verir. Son konum `lowerBound(a, target + 1) - 1` ile bulunur.

### Üç klasik hata

1. **Taşma:** `lo + hi`.
2. **Sonsuz döngü:** ==Döngü koşulu ile sınır güncellemesi aynı aralık tanımına uymalı.== `hi = mid` yazıyorsan koşul `lo < hi`, `hi = mid - 1` yazıyorsan `lo <= hi` olur.
3. **Sırasız veri:** hata vermez, sessizce yanlış sonuç döner.

Zaman O(log n), bellek O(1). Bir milyar elemanda yaklaşık 30 adım.

### Java’da hazır olanı

`Arrays.binarySearch` ve `Collections.binarySearch` var. Bulamazsa `-(eklenecekYer) - 1` döndürür. Tekrar eden elemanlarda hangisini vereceği belli değildir.

Aynı fikir veritabanı B-tree index’inde de çalışır: her seviyede arama alanı daralır.

## Aklında kalsın

- Sıralı veri şart.
- `lo + (hi - lo) / 2`.
- Döngü koşulu ve sınır güncellemesi uyumlu olmalı.
- İlk konum için bulunca durma, sola daral.

## Tuzaklar

- Tek arama için önce diziyi sıralamak. O(n log n), düz tarama O(n).
- Tek elemanlı ve boş diziyi denememek.

## Devamı sorulabilir

- Döndürülmüş sıralı dizide (`[4,5,1,2,3]`) nasıl ararsın?
- Dizi olmadan, bir koşul üzerinde binary search nasıl yapılır?
