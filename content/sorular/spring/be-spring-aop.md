---
id: be-spring-aop
baslik: Spring AOP nasıl çalışır? Bu aspect neden hiç tetiklenmiyor?
soru_en: How does Spring AOP work? Define aspect, advice, pointcut and join point, and explain why this advice never runs.
konu: spring
zorluk: orta
onem: sart
tur: hata-bul
dakika: 6
etiketler: ["spring","aop","proxy","aspectj"]
kaynaklar: ["sbe:be-spring-aop"]
ilgili: ["be-oop-dynamic-proxy","be-data-transactional-selfinv","be-oop-cohesion-coupling","be-spring-bean-lifecycle"]
sahip: w4
---
## Soru

`placeOrder` çağrılıyor ama `@Timed` için yazılan aspect `reserveStock` süresini loglamıyor. Neden? Aspect, advice, pointcut ve join point kavramlarını bu örnekte göster.

```java
@Service
class OrderService {
  public void placeOrder(Order o) {
    reserveStock(o);
  }

  @Timed
  public void reserveStock(Order o) { /* ... */ }
}
```

## İpuçları

1. Controller’a enjekte edilen nesne gerçek `OrderService` mi, onu saran bir nesne mi?
2. `reserveStock(o)` aslında `this.reserveStock(o)` demektir. `this` hangisi?
3. Aynı nedenle çalışmayan başka hangi annotation’ları biliyorsun?

## Kısa cevap

Spring AOP bean’i bir proxy ile sarar, advice yalnızca proxy’den geçen çağrılarda çalışır. ==`this.reserveStock()` çağrısı proxy’yi atlar, bu yüzden aspect tetiklenmez.== `@Transactional`, `@Async` ve `@Cacheable` da aynı mekanizmayı kullanır ve aynı yerde kırılır.

## Cevap

### Kavramlar

- **Aspect:** ortak davranışı taşıyan modül. Burada süre ölçümü.
- **Join point:** araya girilebilecek nokta. Spring AOP’de yalnızca metot çalışması.
- **Pointcut:** hangi join point’lerin seçileceğini söyleyen ifade.
- **Advice:** ne zaman ne yapılacağı: `@Before`, `@AfterReturning`, `@AfterThrowing`, `@After`, `@Around`.

```java
@Aspect
@Component
public class TimingAspect {
  private static final Logger log = LoggerFactory.getLogger(TimingAspect.class);

  @Around("@annotation(com.app.Timed)")                     // pointcut
  public Object time(ProceedingJoinPoint pjp) throws Throwable {
    long t0 = System.nanoTime();
    try {
      return pjp.proceed();                                 // asıl metot
    } finally {
      log.info("{} {} ms", pjp.getSignature().toShortString(),
          (System.nanoTime() - t0) / 1_000_000);
    }
  }
}
```

Spring Boot 4’te `@Aspect` için `spring-boot-starter-aspectj` eklenir. Boot 3’te adı `spring-boot-starter-aop` idi.

### Neden tetiklenmedi?

```text
controller ──► proxy.placeOrder() ──► target.placeOrder()
                 advice çalışır           │
                                          └─► this.reserveStock()   proxy yok
```

Çözüm, tercih sırasıyla:

1. `reserveStock` metodunu ayrı bir bean’e taşı.
2. Kendi proxy’sini enjekte edip onun üzerinden çağır. Çalışır ama okuyanı şaşırtır.
3. AspectJ weaving kullan. Advice bytecode’a işlenir, proxy gerekmez, kurulumu ağırdır.

### Proxy’nin sınırları

- `private` ve `final` metotlara advice uygulanmaz.
- `new` ile kurduğun nesnede çalışmaz, yalnız Spring bean’inde çalışır.
- `@PostConstruct` içinde kendi metodunu çağırırken proxy henüz devrede değildir.

Birden çok aspect’in sırasını `@Order` belirler, küçük sayı dışta durur.

### Ne zaman kullanırım?

Logging, metrik, yetki, transaction gibi birçok sınıfa yayılan işlerde. İş kuralını aspect’e koymam, kodu okuyan onu göremez.

## Aklında kalsın

- Spring AOP = proxy + metot çağrısı.
- Self-invocation proxy’yi atlar.
- Pointcut nereyi, advice ne yapılacağını söyler.
- `private` ve `final` metotlar kapsam dışı.

## Tuzaklar

- `@Around` içinde `proceed()` çağırmayı ya da sonucunu döndürmeyi unutmak. Asıl metot çalışmaz ya da sonuç kaybolur.

## Devamı sorulabilir

- JDK dynamic proxy ile CGLIB arasındaki fark nedir?
- `@Transactional` ve `@Retryable` aynı metottaysa hangisi dışta olmalı?
