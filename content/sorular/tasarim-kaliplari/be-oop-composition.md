---
id: be-oop-composition
baslik: Neden “composition over inheritance”? Bu alt sınıf neden iki kat sayıyor?
soru_en: Why prefer composition over inheritance? This subclass counts every element twice: find out why and fix it.
konu: tasarim-kaliplari
zorluk: orta
onem: iyi
tur: hata-bul
dakika: 5
etiketler: ["oop","composition","inheritance","jpa"]
kaynaklar: ["sbe:be-oop-composition"]
ilgili: ["be-oop-cohesion-coupling","be-oop-solid","be-data-cascade"]
sahip: w4
---
## Soru

Üç eleman eklenince `added` neden 6 oluyor? Composition ile düzelt. Sonra association, aggregation, composition ve inheritance’ı ayır.

```java
class CountingList<E> extends ArrayList<E> {
  int added = 0;
  @Override public boolean add(E e) { added++; return super.add(e); }
  @Override public boolean addAll(Collection<? extends E> c) {
    added += c.size();
    for (E e : c) add(e);
    return !c.isEmpty();
  }
}
```

## İpuçları

1. `addAll` içinden hangi `add` çalışır?
2. Üst sınıfın metotları da birbirini çağırabilir. Bunu alt sınıf belgelerden bilebilir mi?
3. Listeyi extend etmek yerine içinde tutsan ne değişir?

## Kısa cevap

`addAll` sayacı 3 artırır, sonra her eleman için override edilmiş `add` çalışır ve 3 daha eklenir. ==Inheritance alt sınıfı, metotların birbirini nasıl çağırdığına bağımlı kılar; composition yalnız public davranışa bağlanır.==

## Cevap

### Fragile base class

Burada çağrıyı aynı sınıfta görüyorsun. Gerçekte bu çağrı çoğu zaman üst sınıfın içindedir. Örneğin `HashSet.addAll`, içeride `add` çağırır. Kütüphane bir sonraki sürümde iç akışını değiştirse senin alt sınıfın sessizce bozulur.

### Composition ile

```java
class CountingList<E> {
  private final List<E> items = new ArrayList<>();
  private int added = 0;

  void add(E e) { items.add(e); added++; }
  void addAll(Collection<? extends E> c) { items.addAll(c); added += c.size(); }
  int added() { return added; }
  List<E> view() { return Collections.unmodifiableList(items); }
}
```

Ek kazanç: `remove` ve `clear` gibi istemediğin metotları dışarı açmazsın.

### Dört ilişki

| İlişki | Anlamı | Örnek |
|---|---|---|
| Association | Birbirini tanır | Doktor ve hasta |
| Aggregation | Zayıf “has-a”, parça tek başına yaşar | Takım ve oyuncu |
| Composition | Güçlü “has-a”, parça bütünle ölür | Sipariş ve sipariş kalemi |
| Inheritance | “is-a” | `StripeProvider` bir `PaymentProvider` |

JPA’da composition şöyle görünür:

```java
@OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
private List<OrderItem> items = new ArrayList<>();
```

Kalem listeden çıkarılınca satırı da silinir, çünkü siparişsiz kalem anlamsızdır. Takım ile oyuncu ilişkisinde bunu yaparsan takım silinince oyuncular da gider.

### Inheritance ne zaman?

- Gerçek bir “is-a” varsa ve alt tip üst tipin sözünü tutuyorsa (LSP).
- Üst sınıf extend edilmek üzere tasarlanmışsa, örneğin `OncePerRequestFilter`.

==Yalnızca kod tekrarını azaltmak için extend etme, ortak kodu ayrı sınıfa al ve enjekte et.== Composition davranışı çalışma anında değiştirmeyi ve testte taklit etmeyi de kolaylaştırır.

## Aklında kalsın

- Inheritance iç akışa, composition public davranışa bağlar.
- Composition’da parça bütünle ölür, aggregation’da yaşar.
- `orphanRemoval` yalnız composition içindir.

## Tuzaklar

- “Inheritance hiç kullanılmamalı” demek.

## Devamı sorulabilir

- React neden bileşenlerde inheritance yerine composition kullanır?
- Decorator pattern composition’ı nasıl kullanır?
