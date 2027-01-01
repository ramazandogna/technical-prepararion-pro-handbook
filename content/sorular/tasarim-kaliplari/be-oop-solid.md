---
id: be-oop-solid
baslik: SOLID ilkelerini birer gerçek örnekle açıkla
soru_en: Explain the SOLID principles with a concrete example for each. What does each one protect you from?
konu: tasarim-kaliplari
zorluk: orta
onem: sart
tur: kavram
dakika: 8
etiketler: ["oop","solid","spring","tasarim"]
kaynaklar: ["sbe:be-oop-solid"]
ilgili: ["be-spring-di","be-oop-patterns-behavioral","be-oop-cohesion-coupling"]
sahip: w4
---
## Soru

Beş ilkeyi sırayla anlat. Her birinde “bu ilke bozulursa bir değişiklik geldiğinde ne yaşarım?” sorusunu cevapla. DIP, DI ve IoC arasındaki farkı da söyle.

## İpuçları

1. Her ilkeyi bir değişiklik isteğiyle düşün: yeni ödeme yöntemi, yeni rapor biçimi, yeni veritabanı.
2. OCP için uzayan bir `if (type == STRIPE)` zincirini gözünün önüne getir.
3. LSP’de soru şudur: alt tipi üst tipin yerine koyunca çağıran şaşırır mı?
4. DIP bir ilkedir. Spring’in yaptığı hangisi?

## Kısa cevap

SRP tek değişim nedeni, OCP değiştirmeden genişletme, LSP alt tipin sözleşmeye uyması, ISP küçük arayüz, DIP soyutlamaya bağımlılık demektir. ==Hepsinin ortak amacı, bir değişikliğin dokunduğu kod miktarını azaltmaktır.== Aşırı soyutlamanın da maliyeti olduğu için değişen yerlere uygularım.

## Cevap

### S: Single Responsibility

`OrderService` hem siparişi kaydediyor, hem PDF fatura üretiyor, hem mail atıyorsa üç ayrı ekip onu değiştirmek ister. `InvoiceGenerator` ve `NotificationService` ayrılır.

### O: Open/Closed

Yeni ödeme yöntemi gelince var olan kodu açmazsın, yeni sınıf eklersin:

```java
interface PaymentProvider {
  String code();
  void charge(Money amount);
}

@Service
class PaymentService {
  private final Map<String, PaymentProvider> providers;

  PaymentService(List<PaymentProvider> list) {   // Spring tüm bean’leri verir
    this.providers = list.stream()
        .collect(Collectors.toMap(PaymentProvider::code, p -> p));
  }

  void pay(String method, Money amount) {
    var provider = providers.get(method);
    if (provider == null) throw new IllegalArgumentException("Unknown method: " + method);
    provider.charge(amount);
  }
}
```

### L: Liskov Substitution

Alt tip, üst tipin verdiği sözü tutmalı. `Square extends Rectangle` bunu bozar: `setWidth(5)` çağrısı yüksekliği de değiştirir, alan hesabı şaşar. “Kuş uçar” deyip `Penguin.fly()` içinde exception fırlatmak da aynı hatadır. Çözüm, yeteneği ayırmaktır: `Bird` ve `FlyingBird`.

JDK’dan tartışmalı bir örnek: `Collections.unmodifiableList` bir `List`’tir ama `add` exception fırlatır.

### I: Interface Segregation

Tek dev `UserOperations` yerine `UserReader` ve `UserWriter`. Yalnız okuyan rapor servisi silme metodunu görmez, testte de tek metot taklit edersin.

### D: Dependency Inversion

`OrderService`, `JpaOrderRepository` sınıfına değil `OrderRepository` arayüzüne bağlanır. Arayüz iş katmanına aittir, veritabanı kodu ona uyar.

### DIP, DI, IoC

- **DIP** ilke: somuta değil soyuta bağlan.
- **DI** teknik: bağımlılığı dışarıdan ver.
- **IoC** genel kavram: kontrolü framework’e bırak. DI bunun bir biçimidir.

### Nerede durmalı?

Tek implementasyonlu her sınıfa arayüz yazmak YAGNI’ye (ihtiyaç doğmadan yazma) aykırıdır. Üçüncü `if` dalı geldiğinde soyutlamak genelde yeterince erkendir.

## Aklında kalsın

- Her ilkeyi bir değişiklik senaryosuyla anlat.
- OCP’nin işareti büyüyen `if/else` zinciridir.
- LSP’nin işareti `UnsupportedOperationException` fırlatan alt sınıftır.
- DIP ilke, DI teknik, IoC genel kavramdır.

## Tuzaklar

- SRP’yi “sınıfta tek metot olmalı” diye anlamak. Ölçüt tek değişim nedenidir.

## Devamı sorulabilir

- Kendi kodunda SOLID’i bilerek bozduğun bir yer var mı, neden?
- OCP’yi sağlayan hangi pattern’leri biliyorsun?
