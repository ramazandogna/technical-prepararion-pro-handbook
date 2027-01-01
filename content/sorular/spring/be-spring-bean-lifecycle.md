---
id: be-spring-bean-lifecycle
baslik: Spring bean’in yaşam döngüsü nedir? @PostConstruct’ta transaction neden yok?
soru_en: Walk me through the Spring bean lifecycle. Why doesn't @Transactional work when called from @PostConstruct?
konu: spring
zorluk: orta
onem: iyi
tur: kavram
dakika: 6
etiketler: ["spring","bean-lifecycle","beanpostprocessor","proxy"]
kaynaklar: ["sbe:be-spring-bean-lifecycle"]
ilgili: ["be-spring-container","be-spring-aop","be-spring-bean-scope"]
sahip: w4
---
## Soru

Bean’in oluşmasından kapanmasına kadar geçen adımları sırala. Aşağıdaki kodda `seed()` neden transaction açmaz ve açılışta iş yapmanın doğru yolu nedir?

```java
@Service
class CatalogService {
  @PostConstruct void init() { seed(); }
  @Transactional public void seed() { /* INSERT ... */ }
}
```

## İpuçları

1. Nesne kurulmadan bağımlılık, bağımlılık gelmeden init olmaz.
2. Proxy hangi adımda oluşur: init’ten önce mi, sonra mı?
3. Uygulamanın hazır olduğunu bildiren bir event var.

## Kısa cevap

Sıra: constructor, bağımlılık enjeksiyonu, aware metotları, init metotları, proxy’nin oluşması, kullanım ve kapanışta `@PreDestroy`. ==`@PostConstruct` ham nesne üzerinde, proxy’den önce çalışır, bu yüzden `@Transactional` devrede değildir.==

## Cevap

### Adımlar

```text
1. Constructor
2. Bağımlılıklar (setter ve alanlar)
3. Aware: BeanNameAware, ApplicationContextAware
4. BeanPostProcessor.postProcessBeforeInitialization
5. Init: @PostConstruct ► afterPropertiesSet ► initMethod
6. BeanPostProcessor.postProcessAfterInitialization   ◄ AOP proxy burada
7. Kullanım
8. Kapanış: @PreDestroy ► destroy() ► destroyMethod
```

### BeanPostProcessor

Her bean’e dokunabilen bir kancadır. Bean’i olduğu gibi ya da sarılmış döndürür. `@Autowired` işleme, `@PostConstruct` çağırma ve `@Transactional` proxy’si bu yolla çalışır.

```java
@Component
class SlowInitWarner implements BeanPostProcessor {
  @Override public Object postProcessAfterInitialization(Object bean, String name) {
    // burada bean yerine onu saran bir nesne döndürülebilir
    return bean;
  }
}
```

### Sorudaki hata

İki neden var: `init()` proxy oluşmadan çalışıyor ve `seed()` zaten `this` üzerinden çağrılıyor. Çözüm, işi context hazır olduktan sonra başka bir bean’den başlatmak:

```java
@Component
class CatalogSeeder implements ApplicationRunner {
  private final CatalogService catalog;
  CatalogSeeder(CatalogService catalog) { this.catalog = catalog; }

  @Override public void run(ApplicationArguments args) {
    catalog.seed();     // proxy üzerinden, transaction açılır
  }
}
```

`ApplicationRunner`, uygulama trafiğe hazır ilan edilmeden önce çalışır. Trafik başladıktan sonra yapılacak iş için `@EventListener(ApplicationReadyEvent.class)` kullanılabilir.

`@PostConstruct` içinde ağ çağrısı yapma. Spring belgeleri init metotlarını yalnız ayar denetimi ve veri hazırlığı için önerir.

### Kapanış

`SIGTERM` gelince context kapanır ve `@PreDestroy` çalışır. `SIGKILL` gelirse çalışmaz. Prototype bean’lerde destroy metodu hiç çağrılmaz.

## Aklında kalsın

- Init önce, proxy sonra.
- Açılış işi `ApplicationRunner`’da.
- `BeanPostProcessor`, AOP’nin bağlandığı kancadır.

## Tuzaklar

- Constructor’da enjekte edilen alanı kullanmak (field injection ile). O anda henüz `null`’dır.

## Devamı sorulabilir

- Üç instance aynı anda açılırsa `seed()` ne yapar?
- `@DependsOn` ne zaman gerekir?
