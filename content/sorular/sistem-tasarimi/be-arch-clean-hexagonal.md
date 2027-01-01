---
id: be-arch-clean-hexagonal
baslik: Hexagonal mimaride veritabanı neden “dışarıda” kalır?
soru_en: What idea do Clean, Hexagonal and Onion architectures share, and how do they differ from a classic layered architecture?
konu: sistem-tasarimi
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 7
etiketler: ["clean-architecture","hexagonal","ports-adapters","java","spring"]
kaynaklar: ["sbe:be-arch-clean-hexagonal"]
ilgili: ["be-arch-layered","be-arch-ddd","be-oop-solid"]
sahip: w6
---
## Soru

Clean, Hexagonal (Ports & Adapters) ve Onion mimarilerinin ortak fikri ne? Klasik katmanlı mimariden farkı ne, ne zaman gereksizdir?

## İpuçları

1. Ödeme sağlayıcısını değiştirince iş kuralı kodunda satır değişmeli mi?
2. Service, Stripe SDK’sını doğrudan import ederse bağımlılık oku hangi yönü gösterir?
3. Arayüz (interface) domain paketinde mi, altyapı paketinde mi durmalı?

## Kısa cevap

Ortak fikir, iş kuralının merkezde olması ve framework, veritabanı ya da HTTP’yi tanımamasıdır. Domain ihtiyacını bir port (interface) olarak yazar, dıştaki adapter onu uygular. ==Kaynak koddaki bütün bağımlılıklar dıştan içe bakar.==

## Cevap

### Okların yönü

```text
katmanlı:   controller -> service -> JPA repository -> DB
                                     (en altta DB, herkes ona dayanır)

hexagonal:  REST controller --> [ use case + domain ] <-- JPA adapter
            Kafka consumer  --> [  port'ları tanımlar ] <-- Stripe adapter
```

Port iki türlüdür. **Giriş portu** uygulamanın dışarıya sunduğu kullanım (`PlaceOrder`), **çıkış portu** uygulamanın dışarıdan istediği yetenektir (`PaymentGateway`).

### Kod

```java
// domain: framework import'u yok
public interface PaymentGateway {
  PaymentResult charge(Money amount, CardToken token);
}
public interface Orders {
  void save(Order order);
}

// application
public class PlaceOrderUseCase {
  private final Orders orders;
  private final PaymentGateway payments;

  public PlaceOrderUseCase(Orders orders, PaymentGateway payments) {
    this.orders = orders;
    this.payments = payments;
  }

  public OrderId place(Cart cart, CardToken token) {
    Order order = Order.from(cart);              // kurallar domain'de
    order.markPaid(payments.charge(order.total(), token));
    orders.save(order);
    return order.id();
  }
}

// infrastructure: dış dünya burada
@Component
class StripePaymentGateway implements PaymentGateway {
  public PaymentResult charge(Money amount, CardToken token) {
    // Stripe SDK çağrısı ve sonucun domain tipine çevrilmesi
  }
}
```

Interface’in **domain paketinde** durması püf noktasıdır. Çalışma anında çağrı dışarı gider, kaynak koddaki bağımlılık içeri bakar. Bu, Dependency Inversion’dır.

### Ne kazanırsın?

- Use case, veritabanı ve HTTP olmadan milisaniyede test edilir:

```java
var orders = new InMemoryOrders();
var useCase = new PlaceOrderUseCase(orders, (amount, token) -> PaymentResult.approved("t-1"));
```

- Sağlayıcı değişince yalnız adapter değişir.
- Aynı use case REST’ten, kuyruktan ya da komut satırından çağrılabilir.

### Üç isim, aynı fikir

Hexagonal port ve adapter’ı, Onion iç içe halkaları, Clean Architecture entity, use case ve adapter halkalarıyla Dependency Rule’u vurgular. Mülakatta farkları ezberlemek yerine ortak kuralı örnekle anlat.

### Bedeli

Domain nesnesi, JPA entity’si ve DTO ayrı olunca aynı alanları üç kez yazar ve çevirirsin. ==Kuralı az olan CRUD servisinde bu bedel karşılığını vermez.== Orta yol: katmanlı yapı kullan, yalnız dış servisleri (ödeme, mail, depolama) port arkasına al.

Sınır zamanla sızar. ArchUnit ile denetle:

```java
noClasses().that().resideInAPackage("..domain..")
    .should().dependOnClassesThat().resideInAnyPackage("org.springframework..", "jakarta.persistence..")
    .check(classes);
```

## Aklında kalsın

- Bağımlılık içe bakar.
- Port domain’in, adapter altyapının.
- Kazanç: test ve değiştirilebilirlik.
- Basit CRUD’da gereksiz.

## Tuzaklar

- Interface’i altyapı paketine koyup “hexagonal yaptık” demek.
- Port’a `StripeCharge` gibi dış tipleri sızdırmak.

## Devamı sorulabilir

- `@Transactional` bu yapıda nereye konur?
- Var olan katmanlı projeyi adım adım nasıl dönüştürürsün?
