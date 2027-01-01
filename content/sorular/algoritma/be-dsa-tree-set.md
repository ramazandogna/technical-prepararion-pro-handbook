---
id: be-dsa-tree-set
baslik: HashMap, LinkedHashMap ve TreeMap arasında nasıl seçersin?
soru_en: How do you choose between HashMap, LinkedHashMap and TreeMap, and their Set versions? Build an LRU cache.
konu: algoritma
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 7
etiketler: ["java","treemap","linkedhashmap","lru"]
kaynaklar: ["sbe:be-dsa-tree-set"]
ilgili: ["be-dsa-hashmap","be-dsa-bigo","js-mc-lru-cache"]
sahip: w2
---
## Soru

Üç yapıyı sıra ve maliyet açısından karşılaştır. Set sürümleri bunlarla nasıl ilişkili? `LinkedHashMap` ile bir LRU cache yaz.

## İpuçları

1. Gezerken hangi sırayı görmek istiyorsun: fark etmez, ekleme sırası, anahtar sırası?
2. “10’dan büyük ilk anahtar” sorusuna hash tablosu cevap verebilir mi?
3. LRU’da bir kayda erişmek onu en yeni yapmalı. `LinkedHashMap` kurucusunun üçüncü parametresine bak.

## Kısa cevap

Sıra önemsizse `HashMap`, ekleme sırası gerekiyorsa `LinkedHashMap`, sıralı anahtar ya da aralık sorgusu gerekiyorsa `TreeMap`. ==Hash tabanlılar ortalama O(1), `TreeMap` red-black tree olduğu için O(log n) çalışır.== Set sürümleri içeride aynı map’leri kullanır.

## Cevap

### Karşılaştırma

| | Sıra | Maliyet | `null` anahtar |
| --- | --- | --- | --- |
| `HashMap` | yok | ortalama O(1) | bir tane |
| `LinkedHashMap` | ekleme ya da erişim | ortalama O(1), biraz fazla bellek | bir tane |
| `TreeMap` | anahtara göre | O(log n) | doğal sıralamada yok |

`HashSet`, `HashMap`’in anahtarlarını kullanır. `TreeSet` de `TreeMap`’in.

![HashSet: tekrar eden e-postayı ayıklama](img/14-be-hashset.gif)

![TreeSet: puanları sıralı tutma](img/15-be-treeset.gif)

### TreeMap ne zaman değer?

Komşu ve aralık sorguları için:

```java
TreeMap<LocalDate, String> events = new TreeMap<>();
events.put(LocalDate.of(2026, 3, 1), "demo");
events.put(LocalDate.of(2026, 5, 9), "yayın");

LocalDate today = LocalDate.of(2026, 4, 1);
events.headMap(today);      // bugünden öncekiler, bugün hariç
events.ceilingEntry(today); // bugün ya da sonraki ilk etkinlik
events.floorKey(today);     // bugün ya da önceki son tarih
```

![TreeMap: etkinlikleri tarihe göre sıralama](img/17-be-treemap.gif)

Aynı tarihte iki etkinlik olursa ikincisi birincinin üzerine yazar. Gerçek takvimde değer `List<Event>` olmalı.

Veriyi yalnızca bir kez sıralı göstereceksen `HashMap` doldurup sonda sıralamak yeterlidir.

### Eşitlik farkı

==`TreeSet` ve `TreeMap` eşitliği `equals` ile değil `compareTo` ya da `Comparator` ile belirler.== Yalnızca yaşa göre karşılaştıran bir `TreeSet`, aynı yaştaki iki kişiden birini tutar. `BigDecimal("1.0")` ve `BigDecimal("1.00")` `HashSet`’te iki, `TreeSet`’te tek elemandır.

### LRU cache

```java
class Lru<K, V> extends LinkedHashMap<K, V> {
    private final int max;

    Lru(int max) {
        super(16, 0.75f, true); // accessOrder: erişilen sona gider
        this.max = max;
    }

    @Override protected boolean removeEldestEntry(Map.Entry<K, V> eldest) {
        return size() > max;
    }
}
```

`get` ve `put` O(1). Üçüncü parametre `false` olsaydı en eski **eklenen** silinirdi, bu FIFO olur. Thread güvenli değildir: `get` bile sırayı değiştirir. Üretimde Caffeine gibi bir kütüphane kullanılır.

## Aklında kalsın

- Sıra yok: Hash. Ekleme sırası: Linked. Anahtar sırası: Tree.
- Aralık sorgusu için `TreeMap`.
- `TreeSet` eşitliği karşılaştırıcıdan gelir.
- LRU: `accessOrder = true` ve `removeEldestEntry`.

## Tuzaklar

- `HashMap` sırasına güvenen test yazmak.
- `Comparable` olmayan anahtarı `TreeMap`’e koymak. `ClassCastException` verir.

## Devamı sorulabilir

- `ConcurrentSkipListMap` ne zaman gerekir?
- LRU’yu `LinkedHashMap` kullanmadan nasıl yazarsın?
