---
id: be-dsa-bigo
baslik: Java koleksiyonlarında temel işlemlerin maliyeti nedir?
soru_en: What is Big-O? Give the cost of basic operations on the main Java collections, average and worst case.
konu: algoritma
zorluk: kolay
onem: sart
tur: kavram
dakika: 6
etiketler: ["big-o","java","collections"]
kaynaklar: ["sbe:be-dsa-bigo"]
ilgili: ["cs-big-o-analysis","be-dsa-list","be-dsa-hashmap","be-dsa-tree-set"]
sahip: w2
---
## Soru

Big-O ne söyler? `ArrayList`, `LinkedList`, `HashMap`, `TreeMap`, `ArrayDeque` ve `PriorityQueue` için ekleme, silme ve erişim maliyetini söyle. “LinkedList’te silme O(1)” cümlesi neden eksik?

## İpuçları

1. Big-O süre mi verir, girdi büyüdükçe artış hızı mı?
2. Her yapının altında ne var: dizi, bağlı düğüm, hash tablosu, dengeli ağaç, heap?
3. `LinkedList`’ten “Ali” değerini silmek için önce ne yapman gerekir?
4. Hash tabanlı yapıda ortalama ve en kötü durumu ayrı söyle.

## Kısa cevap

Big-O, girdi büyüdükçe zamanın ya da belleğin ne hızla arttığını üstten sınırlar. ==Dizi index’te, hash tablosu anahtarda O(1), dengeli ağaç ise her işlemde O(log n) verir.== `LinkedList`’te silme yalnızca uçlarda ya da düğüm elindeyse O(1)’dir, değeri bulmak O(n) sürer.

## Cevap

### Tablo

| Yapı | Ekleme | Silme | Erişim |
| --- | --- | --- | --- |
| `ArrayList` | sona amortized O(1), araya O(n) | O(n), sondan O(1) | index ile O(1) |
| `LinkedList` | uçlara O(1) | uçlardan O(1), değerle O(n) | O(n) |
| `HashMap`, `HashSet` | ortalama O(1) | ortalama O(1) | ortalama O(1) |
| `TreeMap`, `TreeSet` | O(log n) | O(log n) | O(log n) |
| `ArrayDeque` | uçlara amortized O(1) | uçlardan O(1) | uçlar O(1) |
| `PriorityQueue` | O(log n) | en küçük O(log n), değerle O(n) | en küçük O(1) |

`HashMap`’te bütün anahtarlar aynı bucket’a düşerse en kötü durum, bucket ağaca dönüştüğünde O(log n), liste hâlindeyken O(n) olur.

![Koleksiyonların Big-O özeti](img/09-be-collections-bigo.gif)

Görseldeki tabloyu iki notla oku: `LinkedList` için “Silme O(1)” yalnızca uçlar ya da elindeki `Iterator` konumu için doğrudur. Hash satırları ortalama durumu verir.

### Amortized O(1)

`ArrayList` dolunca yaklaşık 1,5 kat büyük yeni bir dizi açar ve kopyalar. O çağrı O(n)’dir ama seyrek olur. ==Art arda n eklemenin toplamı O(n) olduğundan ekleme başına ortalama sabittir.==

### Sayılarla düşünmek

Büyüme sırası: O(1), O(log n), O(n), O(n log n), O(n²), O(2ⁿ).

Bir milyon eleman için O(n log n) yaklaşık 20 milyon adımdır. O(n²) ise bir trilyon adımdır ve istek içinde çalıştırılamaz.

Çalışma kodunda en sık görülen örnek, döngü içinde liste araması:

```java
// O(n * m): her sipariş için bütün liste gezilir
orders.stream().filter(o -> vipIds.contains(o.customerId())).toList();

// O(n + m): önce sete çevir
Set<Long> vip = new HashSet<>(vipIds);
orders.stream().filter(o -> vip.contains(o.customerId())).toList();
```

Recursion da bellek kullanır: her çağrı stack’te yer tutar. Bellek karmaşıklığını sorulmadan söyle.

## Aklında kalsın

- Big-O süre değil, büyüme hızıdır.
- Ortalama ve en kötü durumu ayır.
- `LinkedList` silmesi, düğümü bulmayı içermez.
- Döngü içinde `List.contains` görürsen `Set` düşün.

## Tuzaklar

- "`HashMap` her zaman O(1)" demek.
- Küçük veri için karmaşıklıkla seçim yapmak. 20 elemanda düz liste çoğu zaman yeterlidir.

## Devamı sorulabilir

- `ArrayList.remove(0)` döngüde çağrılırsa toplam maliyet nedir?
- `PriorityQueue`’yu n elemandan kurmak neden O(n) olabilir?
