---
id: be-lang-enum
baslik: Enum neden String sabitten iyidir? Sipariş durumunu enum ile modelle
soru_en: Why use an enum instead of constants? Model an order status with behaviour, and say when EnumMap and EnumSet help.
konu: java
zorluk: kolay
onem: ek
tur: kod
dakika: 5
etiketler: ["java","enum","enummap","jpa"]
kaynaklar: ["sbe:be-lang-enum"]
ilgili: ["be-oop-patterns-behavioral","be-lang-modern"]
sahip: w4
---
## Soru

`"CREATED"`, `"PAID"`, `"SHIPPED"` metinleriyle dolaşan kodu enum’a çevir. Her durum iptal edilip edilemeyeceğini ve hangi duruma geçebileceğini bilsin. Veritabanına nasıl kaydedersin?

## İpuçları

1. `"PIAD"` yazım hatasını kim yakalar?
2. Enum sabiti alan ve metot taşıyabilir.
3. JPA sırayı mı, adı mı saklamalı? Araya yeni durum eklenince ne olur?

## Kısa cevap

Enum tip güvenlidir: yanlış değer derlenmez, davranış da sabitin yanında durur. ==JPA’da `EnumType.STRING` kullan; `ORDINAL`, araya yeni değer eklenince eski kayıtların anlamını değiştirir.== Anahtarı enum olan map için `EnumMap` daha az yer kaplar ve hızlıdır.

## Cevap

### Model

```java
public enum OrderStatus {
  CREATED(true), PAID(true), SHIPPED(false), CANCELLED(false);

  private final boolean cancellable;
  OrderStatus(boolean cancellable) { this.cancellable = cancellable; }

  private static final Map<OrderStatus, Set<OrderStatus>> NEXT = new EnumMap<>(Map.of(
      CREATED, EnumSet.of(PAID, CANCELLED),
      PAID, EnumSet.of(SHIPPED, CANCELLED)));

  public boolean canCancel() { return cancellable; }

  public boolean canMoveTo(OrderStatus next) {
    return NEXT.getOrDefault(this, Set.of()).contains(next);
  }
}
```

Sabitler farklı davranıyorsa her biri kendi metodunu yazabilir:

```java
enum Shipping {
  STANDARD { int fee(int kg) { return 500; } },
  EXPRESS  { int fee(int kg) { return 900 + 100 * kg; } };
  abstract int fee(int kg);
}
```

Bu, küçük ölçekte Strategy pattern’idir.

### switch ile

```java
String label = switch (status) {
  case CREATED   -> "Yeni";
  case PAID      -> "Ödendi";
  case SHIPPED   -> "Kargoda";
  case CANCELLED -> "İptal";
};   // yeni durum eklenince derlenmez, unutamazsın
```

### Veritabanı

```java
@Enumerated(EnumType.STRING)
private OrderStatus status;
```

`ORDINAL` 0, 1, 2 saklar. `CREATED` ile `PAID` arasına `RESERVED` eklersen eski 1 değerleri artık `RESERVED` demektir. `STRING` ile de sabitin adını değiştirmek migration ister.

### EnumMap ve EnumSet

Sabitlerin sayısı ve sırası belli olduğu için `EnumMap` bir dizi, `EnumSet` bir bit vektörü kullanır. Hash hesabı yoktur ve enum sırasıyla gezilir.

## Aklında kalsın

- Enum davranış taşıyabilir.
- JPA’da `STRING`.
- `switch` eksik durumu derlemede yakalar.

## Tuzaklar

- `valueOf("unknown")` çağrısının `null` döndüreceğini sanmak. `IllegalArgumentException` fırlatır.

## Devamı sorulabilir

- Enum ile singleton nasıl yazılır?
- TypeScript’te neden union tipi çoğu zaman enum’a tercih edilir?
