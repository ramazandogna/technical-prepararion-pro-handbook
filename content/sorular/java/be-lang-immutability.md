---
id: be-lang-immutability
baslik: Immutable bir sınıf nasıl yazılır? Bu Order neden immutable değil?
soru_en: How do you design an immutable class and why would you? This class looks immutable but isn't: find the two leaks.
konu: java
zorluk: orta
onem: iyi
tur: kod
dakika: 6
etiketler: ["java","immutability","record","value-object"]
kaynaklar: ["sbe:be-lang-immutability"]
ilgili: ["be-lang-string","be-lang-modern","be-arch-ddd"]
sahip: w4
---
## Soru

Sınıf `final`, alan `private final`, setter yok. Yine de dışarıdan değiştirilebiliyor. İki açığı bul ve kapat.

```java
public final class Order {
  private final List<Item> items;

  public Order(List<Item> items) { this.items = items; }
  public List<Item> getItems()   { return items; }
}
```

## İpuçları

1. `final` alanın gösterdiği liste değişebilir mi?
2. Constructor’a listeyi veren kod, sonra o listeye eleman eklerse?
3. `getItems().clear()` çağrılırsa?

## Kısa cevap

Sınıf, dışarıdan gelen listeyi olduğu gibi saklıyor ve aynı listeyi dışarı veriyor. ==Girişte ve çıkışta kopya almak (defensive copy) gerekir; `List.copyOf` ikisini birden çözer.== Immutable nesne kilitsiz paylaşılır ve `HashMap` anahtarı olarak güvenlidir.

## Cevap

### Düzeltme

```java
public final class Order {
  private final List<Item> items;

  public Order(List<Item> items) { this.items = List.copyOf(items); }
  public List<Item> getItems()   { return items; }   // zaten değiştirilemez
}

// Record ile aynısı
public record Order(List<Item> items) {
  public Order { items = List.copyOf(items); }
}
```

`List.copyOf` değiştirilemez bir kopya üretir, `null` eleman kabul etmez. `Collections.unmodifiableList(items)` yetmez: o bir görünümdür, asıl liste değişince o da değişir.

`Item` değişebilen bir sınıfsa sipariş hâlâ dolaylı olarak değişir. Immutability içe doğru devam etmelidir.

### Kurallar

1. Sınıf extend edilemesin: `final` ya da record.
2. Alanlar `private final`.
3. Setter yok. Değişiklik yeni nesne döndürür.
4. Değişebilen girdiyi kopyala, dışarı değiştirilemez ver.

### Değişiklik nasıl yapılır?

```java
public record Money(BigDecimal amount, Currency currency) {
  public Money {
    Objects.requireNonNull(amount);
    Objects.requireNonNull(currency);
  }
  public Money add(Money other) {
    if (!currency.equals(other.currency)) throw new IllegalArgumentException("currency mismatch");
    return new Money(amount.add(other.amount), currency);
  }
}
```

`Money` ve `Address` gibi kimliği olmayan, yalnız değeriyle tanınan tipler DDD’de Value Object’tir.

### Ne kazandırır?

- Thread’ler kilitsiz paylaşır.
- `hashCode` değişmez, map’te kaybolmaz.
- “Bunu kim değiştirdi?” sorusu ortadan kalkar.

Bedeli fazladan nesnedir. Kısa ömürlü nesneleri GC ucuza toplar, bu yüzden çoğu uygulamada sorun olmaz. JPA entity’leri bu kalıba uymaz, onları DTO ve value object’ten ayrı düşün.

## Aklında kalsın

- `final` alan tek başına yetmez.
- Girişte `List.copyOf`.
- Değişiklik yeni nesne demektir.

## Tuzaklar

- Dizi alanını getter’dan doğrudan döndürmek. Dizinin değiştirilemez hali yoktur, `clone()` ver.

## Devamı sorulabilir

- React state’inde immutability neden gerekir?
- Çok alanlı immutable nesnede tek alanı değiştirmek için ne yazarsın?
