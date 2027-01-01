---
id: cs-sorting-binary-search
baslik: JavaScript’te sort nasıl davranır ve önce sıralamak ne zaman değer?
soru_en: Is Array.prototype.sort stable, what does [10, 9, 1].sort() return, and when is sorting first worth it?
konu: algoritma
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 8
etiketler: ["sorting","stability","binary-search"]
kaynaklar: ["ios:cs-sorting-binary-search"]
ilgili: ["be-dsa-sorting","be-dsa-search","alg-binary-search-on-answer"]
sahip: w2
---
## Soru

1. `Array.prototype.sort` stabil mi? `[10, 9, 1].sort()` ne döndürür?
2. Binary search yapabilmek için önce sıralamak ne zaman değer?
3. Merge, quick ve heap sort arasında neye göre seçersin?

## İpuçları

1. Karşılaştırıcı vermezsen `sort` elemanları hangi tipe çevirir?
2. Bir kez sıralayıp q kez aramak ile q kez düz taramayı yan yana yaz.
3. Stabil demek: eşit sayılan elemanlar eski sırasını korur.

## Kısa cevap

ES2019’dan beri `sort` stabildir, ama karşılaştırıcı verilmezse değerleri string olarak karşılaştırır, sonuç `[1, 10, 9]` olur. ==Sıralamak, aynı veride çok sayıda arama yapacaksan değer.== Tek arama için düz tarama, yalnızca “var mı” için `Set` daha iyidir.

## Cevap

### sort’un üç davranışı

```js
const asText = [10, 9, 1].sort() // [1, 10, 9], string karşılaştırması
const asNumber = [10, 9, 1].sort((a, b) => a - b) // [1, 9, 10]

const original = [3, 1, 2]
const copy = original.toSorted((a, b) => a - b) // ES2023, original değişmez
```

`sort` diziyi yerinde değiştirir. React state’i gibi paylaşılan veride `toSorted` ya da `[...arr].sort(...)` kullan.

==Stabil sıralama sayesinde önce isme, sonra şehre göre sıralarsan aynı şehirdekiler isim sırasında kalır.== Tek karşılaştırıcıyla da yazılır: önce şehir, eşitse isim.

### Ne zaman sıralamalı?

n eleman, q arama:

| Yol | Maliyet |
| --- | --- |
| Düz tarama | O(q · n) |
| Sırala, binary search | O(n log n + q log n) |
| `Set` ya da `Map` | O(n + q), yalnızca eşitlik |

Sıralama, q kabaca log n’i geçince düz taramayı yener. `Set` daha hızlıdır ama “20’den büyük ilk değer” sorusuna cevap veremez.

Sıralama başka kapılar da açar: two pointers, aralık birleştirme, eşitleri yan yana getirme.

### Algoritmalar

| | Zaman | Ek bellek | Stabil |
| --- | --- | --- | --- |
| Merge sort | O(n log n) | O(n) | evet |
| Quick sort | ortalama O(n log n), en kötü O(n²) | O(log n) | hayır |
| Heap sort | O(n log n) | O(1) | hayır |
| Counting sort | O(n + k) | O(n + k) | evet |
| TimSort (V8) | O(n log n), neredeyse sıralıda O(n) | O(n) | evet |

Counting sort’ta k değer aralığıdır. Yalnızca küçük tam sayı aralığında anlamlıdır.

### Binary search’ün sınırı

Binary search için asıl gereken sıralı dizi değil, bir kez yön değiştiren bir koşuldur. Bu fikir “cevap üzerinde arama” sorularını çözer.

## Aklında kalsın

- Sayılar için her zaman karşılaştırıcı ver.
- `sort` değiştirir, `toSorted` kopya döner.
- Stabilite ES2019’dan beri garantidir.
- Çok sorgu varsa bir kez sırala.

## Tuzaklar

- Karşılaştırıcıdan `a > b` döndürmek. Boolean değer “küçük” durumunu anlatamaz.
- Render sırasında prop dizisini `sort` ile değiştirmek.

## Devamı sorulabilir

- Türkçe isimleri doğru sırada nasıl sıralarsın?
- Belleğe sığmayan bir dosyayı nasıl sıralarsın?
