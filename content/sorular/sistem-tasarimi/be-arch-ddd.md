---
id: be-arch-ddd
baslik: DDD: entity, value object, aggregate ve bounded context ne işe yarar?
soru_en: What are the core concepts of Domain-Driven Design? Explain entity, value object, aggregate and bounded context with an order example.
konu: sistem-tasarimi
zorluk: zor
onem: iyi
tur: kavram
dakika: 8
etiketler: ["ddd","aggregate","bounded-context","value-object","java"]
kaynaklar: ["sbe:be-arch-ddd"]
ilgili: ["be-arch-monolith-micro","be-arch-clean-hexagonal","be-lang-immutability","be-data-cascade"]
sahip: w6
---
## Soru

Domain-Driven Design’ın temel kavramlarını bir sipariş örneğiyle anlat: entity, value object, aggregate, bounded context. Hangi projede değer, hangi projede fazla olur?

## İpuçları

1. 42 numaralı sipariş güncellenince hâlâ aynı sipariş midir? 100 TL değişince hâlâ aynı 100 TL midir?
2. “Sipariş toplamı satırların toplamına eşit olmalı” kuralını kim korur?
3. Katalog ekibinin “ürün”ü ile depo ekibinin “ürün”ü aynı alanları mı taşır?

## Kısa cevap

Entity kimliğiyle, value object değeriyle tanımlanır. Aggregate, kuralları birlikte korunan nesne grubudur ve yalnız kökü üzerinden değişir; bounded context ise bir modelin ve terimlerinin geçerli olduğu sınırdır. ==Bir transaction genelde tek aggregate değiştirir.==

## Cevap

![DDD ve klasik katmanlı mimari karşılaştırması](img/39-be-ddd-layered.gif)

### Çıkış noktası: ortak dil

DDD, iş problemini uzmanlarla **aynı kelimelerle** (ubiquitous language) modellemektir. İş birimi “sipariş onaylandı” diyorsa kodda `order.confirm()` vardır, `setStatus(3)` değil.

### Entity ve value object

```java
public record Money(BigDecimal amount, Currency currency) {
  public Money {
    if (amount.signum() < 0) throw new IllegalArgumentException("negatif tutar");
  }
  public Money plus(Money other) {
    if (!currency.equals(other.currency)) throw new IllegalArgumentException("para birimi farklı");
    return new Money(amount.add(other.amount), currency);
  }
}
```

- **Entity**: `Order#42`. Alanları değişse de aynı sipariştir, eşitlik id ile.
- **Value object**: `Money`, `Address`. Kimliği yok, değişmez (immutable), eşitlik değerle. Kuralı içinde taşır: negatif para oluşturulamaz.

`BigDecimal` eşitliği ölçeğe de bakar: `1.0` ile `1.00` `equals`’ta farklıdır. Para tipinde ölçeği kurucuda sabitle.

### Aggregate

```java
public class Order {                     // aggregate root
  private final OrderId id;
  private final CustomerId customerId;   // nesne değil, id ile referans
  private final List<OrderLine> lines = new ArrayList<>();
  private OrderStatus status = OrderStatus.DRAFT;

  Order(OrderId id, CustomerId customerId) {
    this.id = id;
    this.customerId = customerId;
  }

  public void addLine(ProductId product, int qty, Money price) {
    if (status != OrderStatus.DRAFT) throw new IllegalStateException("onaylı sipariş değişmez");
    lines.add(new OrderLine(product, qty, price));
  }

  public void confirm() {
    if (lines.isEmpty()) throw new IllegalStateException("boş sipariş onaylanmaz");
    status = OrderStatus.CONFIRMED;
  }
}
```

- Dışarıdan `OrderLine` doğrudan değiştirilemez, kural atlanamaz.
- ==Aggregate’i küçük tut: birlikte doğru kalması gereken veri kadar.== Müşterinin bütün siparişlerini tek aggregate yaparsan her yazma aynı satırı kilitler.
- Aggregate’ler arası tutarlılık domain event ile sonradan sağlanır: `OrderConfirmed` → stok ayır.

### Bounded context

```text
katalog:   Product = ad, açıklama, görsel
depo:      Product = SKU, raf, ağırlık
fatura:    Product = ad, KDV oranı
```

Tek dev `Product` sınıfı üç ekibi birbirine bağlar. Her context kendi modelini tutar, aralarında id ve olay geçer. Microservice sınırı için iyi bir adaydır ama zorunlu değil: aynı uygulamada ayrı modül de olabilir.

Context’ler arası ilişkiler: Shared Kernel (ortak küçük model), Customer-Supplier (biri diğerinin ihtiyacını planlar), Conformist (karşı modeli olduğu gibi kabul eder) ve **Anti-Corruption Layer**: dış ya da eski sistemin modelini seninkine çeviren katman.

### Servisler

- **Domain service**: tek entity’ye ait olmayan kural (iki hesap arası transfer).
- **Application service**: kullanım akışını yürütür, transaction açar, domain’i çağırır. Kural içermez.

### Ne zaman?

Kuralları çok ve değişken olan ana iş alanında (fiyatlama, sigorta, lojistik) değerlidir. Basit CRUD’da yük olur. Taktik desenlerin hepsini almak zorunda değilsin: ortak dil ve value object tek başına çok şey kazandırır.

## Aklında kalsın

- Entity kimlik, value object değer.
- Aggregate tutarlılık sınırı, küçük tutulur.
- Aggregate’ler birbirini id ile bilir.
- Bounded context, kelimenin anlamının sınırı.

## Tuzaklar

- DDD’yi klasör adlarından ibaret sanmak.
- Davranışı service’lere taşıyıp entity’yi getter/setter torbasına çevirmek (anemic model).

## Devamı sorulabilir

- “Stok eksiye düşmesin” kuralı Order’da mı, Stock’ta mı durur?
- JPA entity’si ile domain entity’si aynı sınıf olmalı mı?
