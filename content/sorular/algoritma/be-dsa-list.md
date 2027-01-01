---
id: be-dsa-list
baslik: ArrayList varken LinkedList’i neden neredeyse hiç kullanmazsın?
soru_en: What is the difference between ArrayList and LinkedList, and why is ArrayList almost always the right choice?
konu: algoritma
zorluk: kolay
onem: sart
tur: karsilastirma
dakika: 5
etiketler: ["java","arraylist","linkedlist","collections"]
kaynaklar: ["sbe:be-dsa-list"]
ilgili: ["be-dsa-bigo","be-dsa-queue-deque","cs-linked-list-reverse-cycle"]
sahip: w2
---
## Soru

İki yapının iç yapısını ve maliyetlerini karşılaştır. “Araya çok ekleme yapıyorsan LinkedList” tavsiyesi neden çoğu zaman yanlış?

## İpuçları

1. Biri tek bir dizi, diğeri birbirine bağlı ayrı nesneler. Bellekte nasıl dururlar?
2. `LinkedList`’te ortadaki yere eklemek için önce oraya nasıl gidersin?
3. İşlemci belleği blok blok okur. Yan yana duran veriyle dağınık veriden hangisi hızlı gezilir?
4. Yalnızca uçlarda çalışacaksan iki sınıftan da iyi bir üçüncüsü var.

## Kısa cevap

`ArrayList` tek bir diziye, `LinkedList` çift yönlü bağlı düğümlere dayanır. ==Bağlı listede araya ekleme O(1) görünür ama o yeri bulmak O(n) sürer.== Dizi bellekte bitişik durduğu için pratikte çok daha hızlıdır, kuyruk ve stack için de `ArrayDeque` seçerim.

## Cevap

### Karşılaştırma

| | `ArrayList` | `LinkedList` |
| --- | --- | --- |
| Altında | `Object[]` | her eleman için ayrı düğüm |
| `get(i)` | O(1) | O(n) |
| Sona ekleme | amortized O(1) | O(1) |
| Başa ekleme | O(n) | O(1) |
| Ortaya ekleme | O(n), kaydırma | O(n), yürüme |
| Eleman başına ek yük | referans | düğüm nesnesi ve iki bağlantı |

Kaydırma hızlı bir toplu bellek kopyasıdır. Yürüme ise her adımda belleğin başka yerine gider. ==Karmaşıklık aynı olsa da sabit çarpan `ArrayList` lehinedir.== Daha az nesne, GC’ye de daha az iş demektir.

![ArrayList örneği: kullanıcı adı listesi](img/12-be-arraylist.gif)

![LinkedList örneği: son eklenen siparişler](img/13-be-linkedlist.gif)

İkinci görseldeki “son siparişler” senaryosunda da `Deque<String> recent = new ArrayDeque<>()` daha iyi seçimdir. Aynı `addFirst` ve `removeLast` metotlarını sunar.

### Bilmen gereken davranışlar

- `new ArrayList<>()` içi boş başlar, ilk `add` çağrısında 10 elemanlık yer açar. Boyutu biliyorsan `new ArrayList<>(n)` kopyaları önler.
- Gezerken listeden silmek `ConcurrentModificationException` verir. `removeIf` kullan:

```java
List<String> names = new ArrayList<>(List.of("ayse", "test1", "mehmet"));
names.removeIf(n -> n.startsWith("test")); // [ayse, mehmet]
```

- Üç benzer liste, üç farklı kural:

| | `set` | `add` | `null` |
| --- | --- | --- | --- |
| `new ArrayList<>()` | olur | olur | olur |
| `Arrays.asList(...)` | olur | hata | olur |
| `List.of(...)` | hata | hata | hata |

`Arrays.asList` verdiğin dizinin görünümüdür: diziyi değiştirirsen liste de değişir.

## Aklında kalsın

- Varsayılan liste `ArrayList`.
- Yeri bulmak da maliyettir.
- Uçlarda çalışacaksan `ArrayDeque`.
- Gezerken silmek için `removeIf`.

## Tuzaklar

- `LinkedList` üzerinde `for (int i...) list.get(i)` yazmak. Toplam O(n²) olur.
- `list.remove(1)` ile `list.remove(Integer.valueOf(1))` farkını unutmak. İlki index’e, ikincisi değere göre siler.

## Devamı sorulabilir

- `CopyOnWriteArrayList` ne zaman uygundur?
- `subList` dönen listenin özgün listeyle ilişkisi nedir?
