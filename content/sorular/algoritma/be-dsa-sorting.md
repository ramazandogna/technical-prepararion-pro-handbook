---
id: be-dsa-sorting
baslik: Java int dizisini ve nesne listesini neden farklı algoritmayla sıralar?
soru_en: Compare the sorting algorithms. Which ones do Arrays.sort and List.sort use, and why are they different?
konu: algoritma
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 10
etiketler: ["java","sorting","timsort","quicksort"]
kaynaklar: ["sbe:be-dsa-sorting"]
ilgili: ["cs-sorting-binary-search","be-dsa-search","be-dsa-bigo"]
sahip: w2
---
## Soru

Bubble, selection, insertion, merge ve quick sort’u karşılaştır. `Arrays.sort(int[])` ile `List.sort` neden farklı algoritma kullanır? Quick sort’u yaz.

## İpuçları

1. Her algoritma için üç soru: en kötü zaman, ek bellek, stabil mi?
2. İki tane 5 sayısını birbirinden ayırabilir misin? Yaşı 5 olan iki kişiyi?
3. Quick sort’ta pivot hep en küçük ya da en büyük çıkarsa ne olur?

## Kısa cevap

Basit üç algoritma O(n²), merge sort her zaman O(n log n) ve stabil, quick sort ortalama O(n log n) ve az bellekli. ==Nesnelerde eşit elemanların sırası görünür olduğu için stabil TimSort, primitive’lerde görünmediği için Dual-Pivot Quicksort kullanılır.== TimSort, merge ve insertion sort’un karışımıdır.

## Cevap

### Karşılaştırma

| | Ortalama | En kötü | Ek bellek | Stabil |
| --- | --- | --- | --- | --- |
| Bubble | O(n²) | O(n²) | O(1) | evet |
| Selection | O(n²) | O(n²) | O(1) | hayır |
| Insertion | O(n²) | O(n²), sıralıda O(n) | O(1) | evet |
| Merge | O(n log n) | O(n log n) | O(n) | evet |
| Quick | O(n log n) | O(n²) | O(log n) | hayır |

### Basit üçlü

**Bubble:** komşuları karşılaştırıp değiştirir, en büyük sona kayar.

![Bubble sort adımları](img/02-be-bubble-sort.gif)

**Selection:** kalanların en küçüğünü bulup öne koyar.

![Selection sort adımları](img/03-be-selection-sort.gif)

**Insertion:** her elemanı soldaki sıralı bölümde yerine sokar. Küçük ya da neredeyse sıralı veride hızlıdır, bu yüzden gerçek kütüphaneler küçük parçalarda onu kullanır.

![Insertion sort adımları](img/04-be-insertion-sort.gif)

### Merge sort

Böl, parçaları sırala, birleştir.

![Merge sort: bölme ve birleştirme](img/05-be-merge-sort.gif)

Görseldeki birleştirme `arr[i] < arr[j]` koşulunu kullanıyor. Eşitlikte sağdaki önce alınır ve sıralama stabil olmaz. ==Stabil olması için eşitlikte soldaki seçilmeli.== Yani koşul `<=` olmalı.

### Quick sort

Bir pivot seç, küçükleri soluna al, iki yanı ayrı sırala.

![Quick sort: pivot etrafında bölme](img/06-be-quick-sort.gif)

```java
void quickSort(int[] a, int lo, int hi) {
    if (lo >= hi) return;
    swap(a, ThreadLocalRandom.current().nextInt(lo, hi + 1), hi); // rastgele pivot
    int pivot = a[hi], i = lo;
    for (int j = lo; j < hi; j++) {
        if (a[j] < pivot) swap(a, i++, j);
    }
    swap(a, i, hi);
    quickSort(a, lo, i - 1);
    quickSort(a, i + 1, hi);
}

void swap(int[] a, int x, int y) {
    int t = a[x];
    a[x] = a[y];
    a[y] = t;
}
```

Pivot hep son eleman seçilirse **sıralı** dizi en kötü durumu üretir: O(n²) ve derin recursion. Rastgele pivot bunu pratikte önler. Çok tekrar eden değerlerde üç yollu bölme gerekir.

### Java ne kullanır?

- `Arrays.sort(int[])`: Dual-Pivot Quicksort. Belgeye göre bütün veri kümelerinde O(n log n).
- `Arrays.sort(Object[])`, `List.sort`, `Collections.sort`: TimSort. Stabil, yarı sıralı veride n log n’den çok daha az karşılaştırma yapar.

Günlük kodda stabiliteye güvenmek yerine ölçütleri açıkça zincirle:

```java
users.sort(Comparator.comparing(User::city).thenComparing(User::name));
```

Değer aralığı küçük tam sayılarda counting sort O(n + k) ile karşılaştırma sınırını aşar.

## Aklında kalsın

- Merge: garantili ve stabil, O(n) bellek.
- Quick: pratikte hızlı, kötü pivotta O(n²).
- Nesne: TimSort. Primitive: Dual-Pivot Quicksort.
- Stabilite: eşitler eski sırasını korur.

## Tuzaklar

- “Java quick sort kullanır” deyip nesne listesini atlamak.
- Tutarsız `Comparator` yazmak. “Comparison method violates its general contract” hatası gelebilir.

## Devamı sorulabilir

- Karşılaştırmaya dayalı sıralama neden O(n log n)’den hızlı olamaz?
- 100 GB’lık dosyayı 4 GB bellekle nasıl sıralarsın?
