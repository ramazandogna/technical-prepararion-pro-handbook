---
id: be-test-junit-mockito
baslik: JUnit ve Mockito ile bir servisi nasıl unit test edersin?
soru_en: How do you unit test a service with JUnit and Mockito? What is the difference between a mock, a stub and a spy there?
konu: test
zorluk: orta
onem: sart
tur: kod
dakika: 8
etiketler: ["java","junit","mockito","spring"]
kaynaklar: ["sbe:be-test-junit-mockito"]
ilgili: ["test-doubles","be-test-spring-slices","be-test-testcontainers"]
sahip: w3
---
## Soru

`OrderService.pay(orderId)` siparişi bulur, ödemeyi çeker, başarılıysa siparişi `PAID` yapar. Spring context’i açmadan test et. Başarılı ve başarısız yolu yaz. Mockito’da stub, mock ve spy farkını da açıkla.

## İpuçları

1. Veritabanı ve ödeme istemcisi testte olmayacak. Yerlerine ne koyarsın, servise nasıl verirsin?
2. “Sipariş ödendi mi?” sorusunu çağrıdan mı, nesnenin durumundan mı anlarsın?
3. Ödeme reddedilirse ne **olmamalı**?

## Kısa cevap

`MockitoExtension` ile repository ve ödeme istemcisini mock’lar, servisi bunlarla kurarım; Spring context’i açılmadığı için test milisaniyeler sürer. ==Önce siparişin son durumunu denetler, `verify`’ı yalnızca ödeme çekmek gibi dış etkiler için kullanırım.==

## Cevap

### Servis

```java
class OrderService {
  private final OrderRepository orders;
  private final PaymentClient payments;

  OrderService(OrderRepository orders, PaymentClient payments) {
    this.orders = orders;
    this.payments = payments;
  }

  void pay(long id) {
    Order order = orders.findById(id).orElseThrow(() -> new OrderNotFoundException(id));
    PaymentResult result = payments.charge(order.total());
    if (!result.success()) throw new PaymentFailedException(result.reason());
    order.markPaid(result.transactionId());
  }
}
```

### Testler

```java
@ExtendWith(MockitoExtension.class)
class OrderServiceTest {
  @Mock OrderRepository orders;
  @Mock PaymentClient payments;
  @InjectMocks OrderService service;

  @Test
  @DisplayName("ödeme başarılıysa sipariş PAID olur")
  void marksOrderPaid() {
    var order = new Order(1L, Money.of(100));
    when(orders.findById(1L)).thenReturn(Optional.of(order));
    when(payments.charge(Money.of(100))).thenReturn(PaymentResult.ok("tx-1"));

    service.pay(1L);

    assertThat(order.status()).isEqualTo(OrderStatus.PAID);
  }

  @Test
  void keepsOrderUnpaid_whenPaymentIsDeclined() {
    var order = new Order(1L, Money.of(100));
    when(orders.findById(1L)).thenReturn(Optional.of(order));
    when(payments.charge(any())).thenReturn(PaymentResult.declined("limit"));

    assertThatThrownBy(() -> service.pay(1L)).isInstanceOf(PaymentFailedException.class);
    assertThat(order.status()).isEqualTo(OrderStatus.NEW);
  }

  @Test
  void neverCharges_whenOrderIsMissing() {
    when(orders.findById(9L)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.pay(9L)).isInstanceOf(OrderNotFoundException.class);
    verify(payments, never()).charge(any());
  }
}
```

İlk testte `charge(Money.of(100))` stub’ı zaten doğru tutarı şart koşuyor: başka tutarla çağrılırsa test düşer. Ayrı `verify` gerekmedi.

### Mockito’da terimler

- **Stub:** `when(...).thenReturn(...)`. Hazır cevap.
- **Mock:** `verify(...)` ile çağrısını doğruladığın nesne. Mockito’da `@Mock` nesnesi iki rolü de oynar.
- **Spy:** `@Spy` gerçek nesneyi sarar, bir iki metodunu değiştirirsin. Spy’da `doReturn(x).when(spy).foo()` yaz; `when(spy.foo())` gerçek metodu çalıştırır. Spy’a ihtiyaç duymak çoğu zaman sınıfın fazla iş yaptığını gösterir.

### JUnit araçları

`@BeforeEach` ve `@AfterEach` her testin çevresinde, `@BeforeAll` bir kez çalışır. `@Nested` senaryoları gruplar. `@ParameterizedTest` aynı testi farklı değerlerle koşar:

```java
@ParameterizedTest
@CsvSource({ "99, 0", "100, 10", "500, 75" })
void calculatesDiscount(int total, int expected) {
  assertThat(Discounts.forTotal(total)).isEqualTo(expected);
}
```

Spring Boot 4, JUnit 6 ile gelir. Jupiter annotation’ları aynı kaldığı için bu kod ikisinde de çalışır.

## Aklında kalsın

- Unit testte Spring context’i yok.
- Constructor injection testi kolaylaştırır.
- Durumu denetle, `verify`’ı dış etkiye sakla.
- Başarısız yolu da yaz: ne olmamalı?

## Tuzaklar

- Her çağrıya `verify` ve `verifyNoMoreInteractions` koymak. Refactor testi kırar.
- `Order` gibi kendi domain nesneni mock’lamak. Gerçeğini oluştur.
- Mock repository ile sorguyu test ettiğini sanmak.

## Devamı sorulabilir

- `ArgumentCaptor` ne zaman gerekir?
- Static metodu ya da `LocalDate.now()`’ı nasıl test edersin?
