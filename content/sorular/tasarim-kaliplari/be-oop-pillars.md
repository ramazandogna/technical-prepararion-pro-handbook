---
id: be-oop-pillars
baslik: OOP’nin dört temel ilkesini tek bir backend örneğiyle açıkla
soru_en: Explain the four pillars of OOP using one realistic backend example.
konu: tasarim-kaliplari
zorluk: kolay
onem: sart
tur: kavram
dakika: 5
etiketler: ["oop","java","encapsulation","polymorphism"]
kaynaklar: ["sbe:be-oop-pillars"]
ilgili: ["be-oop-overload-override","be-oop-abstract-interface","be-oop-composition"]
sahip: w4
---
## Soru

Encapsulation, abstraction, inheritance ve polymorphism’i bir ödeme ve sipariş sistemi üzerinden anlat. Şu sınıfta encapsulation var mı?

```java
public class Order {
  private OrderStatus status;
  public OrderStatus getStatus() { return status; }
  public void setStatus(OrderStatus status) { this.status = status; }
}
```

## İpuçları

1. Dört tanımı ezberden sayma, tek örneğe dördünü yerleştir.
2. Ödeme sağlayıcısı değişince servis kodu değişmiyorsa hangi iki ilke çalışıyor?
3. Alan `private`, ama herkes `setStatus(PAID)` çağırabiliyor. Korunan bir şey kaldı mı?

## Kısa cevap

Abstraction ne yapıldığını gösterir, polymorphism aynı çağrıyı farklı sınıflara yaptırır, inheritance ortak kodu paylaştırır, encapsulation iç durumu korur. ==Getter ve setter yazmak encapsulation değildir; encapsulation nesnenin tutarsız duruma düşmesini engellemektir.== Sorudaki sınıfta bu yüzden yalnızca görüntüsü var.

## Cevap

### Dört ilke, bir örnek

```java
// Abstraction: servis yalnız "ödeme al" işini görür
interface PaymentProvider { void charge(Money amount); }

// Polymorphism: aynı çağrı, farklı davranış
class StripeProvider implements PaymentProvider {
  public void charge(Money amount) { /* Stripe API */ }
}
class IyzicoProvider implements PaymentProvider {
  public void charge(Money amount) { /* iyzico API */ }
}

// Inheritance: ortak alanlar tek yerde
abstract class AuditableEntity {
  protected Instant createdAt;
  protected Instant updatedAt;
}

// Encapsulation: kural sınıfın içinde
class Order extends AuditableEntity {
  private OrderStatus status = OrderStatus.CREATED;

  public void markPaid() {
    if (status != OrderStatus.CREATED) {
      throw new IllegalStateException("Order already processed");
    }
    status = OrderStatus.PAID;
  }
}
```

### Her biri ne kazandırır?

- **Abstraction:** ödeme servisi Stripe’ın API’sini bilmez.
- **Polymorphism:** yeni sağlayıcı eklerken servis değişmez.
- **Inheritance:** `createdAt` her entity’de tekrar yazılmaz. Bedeli üst sınıfa bağımlılıktır, yalnız gerçek “is-a” ilişkisinde kullan.
- **Encapsulation:** iptal edilmiş siparişi ödenmiş yapmak mümkün olmaz. Kural tek yerdedir, her çağıranın hatırlaması gerekmez.

`setStatus` yerine `markPaid`, `cancel`, `ship` gibi davranışlar aç. ==Dışarıya veri değil davranış ver.==

### Yan kavramlar

- `this` o anki nesne, `super` üst sınıf kısmıdır. Constructor zinciri `super(...)` ile üstten başlar.
- İç sınıf türleri: static nested (dış nesneye bağlı değil), inner (dış nesneye gizli referans tutar), local, anonymous. Dış nesneye ihtiyaç yoksa static nested seç, yoksa dış nesne bellekte tutulur.

## Aklında kalsın

- Encapsulation kuralı korur, alanı saklamak yetmez.
- Abstraction “ne”yi gösterir, polymorphism “nasıl”ı değiştirir.
- Inheritance yalnız gerçek “is-a” için.

## Tuzaklar

- Dört tanımı örneksiz saymak.
- Abstraction ile encapsulation’ı aynı şey sanmak. Biri arayüzü sadeleştirir, diğeri durumu korur.

## Devamı sorulabilir

- Java saf OOP dili midir? (Primitive tipler ve static metotlar nedeniyle hayır.)
- Anemic domain model nedir?
