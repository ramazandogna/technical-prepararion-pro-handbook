---
id: be-oop-dynamic-proxy
baslik: JDK dynamic proxy ile CGLIB farkı nedir? Süre ölçen bir proxy yaz
soru_en: Write a timing proxy with java.lang.reflect.Proxy. How does it differ from CGLIB, and which one does Spring use?
konu: tasarim-kaliplari
zorluk: zor
onem: iyi
tur: kod
dakika: 6
etiketler: ["java","proxy","cglib","spring","aop"]
kaynaklar: ["sbe:be-oop-dynamic-proxy"]
ilgili: ["be-spring-aop","be-data-transactional-selfinv","be-lang-reflection"]
sahip: w4
---
## Soru

`PaymentService` arayüzündeki her metodun süresini loglayan bir JDK dynamic proxy yaz. Sonra CGLIB ile farkını ve Spring’in seçimini anlat.

## İpuçları

1. `Proxy.newProxyInstance` üç şey ister: loader, arayüzler, handler.
2. Arayüzü olmayan sınıfta bu yöntem çalışır mı? Alternatifi kalıtım olabilir mi?
3. `final` metot override edilemezse CGLIB ona ne yapabilir?

## Kısa cevap

JDK proxy çalışma anında yalnız interface’leri uygulayan bir nesne üretir. CGLIB hedef sınıfın alt sınıfını üretir, bu yüzden interface istemez ama `final` sınıf ve metotlarda çalışmaz. ==Spring Boot varsayılan olarak CGLIB kullanır; düz Spring Framework interface varsa JDK proxy’yi seçer.==

## Cevap

![JDK dynamic proxy ile loglama](img/25-be-dynamic-proxy.gif)

### Proxy

```java
@SuppressWarnings("unchecked")
static <T> T timed(T target, Class<T> type) {
  return (T) Proxy.newProxyInstance(
      type.getClassLoader(),
      new Class<?>[]{type},
      (proxy, method, args) -> {
        long t0 = System.nanoTime();
        try {
          return method.invoke(target, args);
        } catch (InvocationTargetException e) {
          throw e.getCause();                       // asıl exception’ı koru
        } finally {
          System.out.printf("%s %d µs%n", method.getName(),
              (System.nanoTime() - t0) / 1000);
        }
      });
}

PaymentService service = timed(new StripePaymentService(), PaymentService.class);
```

`catch` bloğu olmazsa çağıran, kendi exception’ı yerine sarmalanmış bir hata görür.

### Karşılaştırma

| | JDK proxy | CGLIB |
|---|---|---|
| Yöntem | Interface’i uygular | Sınıftan türer |
| Interface gerekir | Evet | Hayır |
| `final` sınıf | Sorun değil | Proxy kurulamaz |
| `final` ve `private` metot | Interface’te olmaz | Advice uygulanmaz |
| Somut sınıf olarak enjekte | Olmaz | Olur |

Son satır pratikte önemlidir: JDK proxy bir `StripePaymentService` değildir, yalnız `PaymentService`’tir.

Spring Boot’ta değiştirmek için `spring.aop.proxy-target-class=false`. Spring Framework 7 ile tek bean için `@Proxyable` annotation’ı da var.

### Asıl soru: self-invocation

```java
@Service
class OrderService {
  public void importAll(List<Order> orders) {
    orders.forEach(this::save);     // this = hedef nesne, proxy değil
  }
  @Transactional public void save(Order o) { /* ... */ }
}
```

==Proxy yalnız dışarıdan gelen çağrıyı görür.== Buradaki `save`, transaction açmaz. `@Async` ve `@Cacheable` da aynı nedenle çalışmaz. Metodu başka bir bean’e taşımak en temiz çözümdür.

## Aklında kalsın

- JDK: interface. CGLIB: alt sınıf.
- Boot varsayılanı CGLIB.
- `final` ve `private` advice almaz.
- `this.method()` proxy’yi atlar.

## Tuzaklar

- Kotlin sınıflarının varsayılan olarak `final` olduğunu unutmak. Spring için `kotlin-spring` eklentisi gerekir.

## Devamı sorulabilir

- JavaScript’teki `Proxy` ile benzerliği nedir? Vue onu nerede kullanır?
- Hibernate’in lazy ilişkide döndürdüğü nesne nedir?
