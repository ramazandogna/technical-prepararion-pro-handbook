---
id: be-spring-di
baslik: IoC ve dependency injection nedir? Neden constructor injection?
soru_en: What are IoC and dependency injection? Compare constructor, setter and field injection and justify your choice.
konu: spring
zorluk: kolay
onem: sart
tur: karsilastirma
dakika: 6
etiketler: ["spring","dependency-injection","ioc","test"]
kaynaklar: ["sbe:be-spring-di"]
ilgili: ["be-spring-container","be-oop-solid","be-spring-bean-lifecycle"]
sahip: w4
---
## Soru

IoC ile DI arasındaki ilişkiyi anlat. Aşağıdaki sınıfı constructor injection’a çevir ve ne kazandığını söyle.

```java
@Service
public class OrderService {
  @Autowired private OrderRepository orders;
  @Autowired private PaymentClient payments;
}
```

## İpuçları

1. Bu sınıfı Spring olmadan, düz bir unit test içinde nasıl kurarsın?
2. Alanlar `final` olabilir mi?
3. Bağımlılık sayısı ona çıkarsa hangi yöntemde bunu hemen fark edersin?
4. Aynı arayüzün iki bean’i varsa Spring hangisini vereceğini nasıl bilir?

## Kısa cevap

IoC, nesneleri kurma ve bağlama kontrolünü framework’e bırakmaktır. DI bunun tekniğidir: sınıf bağımlılığını kendisi kurmaz, dışarıdan alır. ==Constructor injection’ı seçerim: alanlar final olur, eksik bağımlılıkla nesne oluşmaz ve testte `new` ile kurulur.==

## Cevap

### Çevrilmiş hali

```java
@Service
public class OrderService {
  private final OrderRepository orders;
  private final PaymentClient payments;

  public OrderService(OrderRepository orders, PaymentClient payments) {
    this.orders = orders;
    this.payments = payments;
  }
}

// Test: Spring yok, milisaniyeler sürer
var service = new OrderService(new InMemoryOrderRepository(), mock(PaymentClient.class));
```

Tek constructor varsa `@Autowired` gerekmez. Lombok kullanıyorsan `@RequiredArgsConstructor` aynı kodu üretir.

### Üç yöntem

| | Artı | Eksi |
|---|---|---|
| Constructor | `final`, erken hata, kolay test | Çok bağımlılıkta uzar, ki bu iyi bir uyarıdır |
| Setter | Opsiyonel bağımlılığa uygun | Nesne yarım kalabilir |
| Field | Kısa | `final` olmaz, bağımlılık gizlenir, testte reflection ister |

Constructor’da sekiz parametre varsa sınıf muhtemelen birden çok iş yapıyordur.

### Aynı tipten birden çok bean

```java
OrderService(@Qualifier("stripe") PaymentProvider provider) { ... } // isimle seç
CheckoutService(List<PaymentProvider> all) { ... }                  // hepsini al
RouterService(Map<String, PaymentProvider> byBeanName) { ... }      // isim -> bean
```

`@Primary` varsayılanı belirler. Yeni ödeme sağlayıcısı eklemek, yeni bir bean yazmaktan ibaret kalır.

### Döngüsel bağımlılık

A, B’yi, B de A’yı constructor’da isterse uygulama açılmaz. Spring Boot 2.6’dan beri döngüler setter ve field injection’da da varsayılan olarak yasaktır. ==Çözüm ayarı açmak değil, ortak kısmı üçüncü bir sınıfa ayırmaktır.==

### Kavramları ayır

- **DIP** ilkedir: soyuta bağlan.
- **DI** tekniktir: bağımlılığı dışarıdan ver.
- **IoC** geneldir: “bizi arama, biz seni ararız”. Event listener’lar ve servlet container’ın senin kodunu çağırması da IoC’dir.

## Aklında kalsın

- IoC kavram, DI teknik, DIP ilke.
- Constructor injection final, test edilebilir ve fail-fast’tir.
- Aynı tipten çok bean: `@Qualifier`, `@Primary`, `List` ya da `Map`.

## Tuzaklar

- “Field injection daha kısa” gerekçesiyle savunmak.
- Bean’i `new` ile kurup `@Transactional` çalışmasını beklemek. Spring’in yönetmediği nesnede proxy yoktur.

## Devamı sorulabilir

- `@Lazy` döngüyü nasıl gizler ve neden kalıcı çözüm değildir?
- NestJS’in DI sistemi Spring’e nasıl benzer?
