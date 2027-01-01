---
id: be-spring-container
baslik: @Component ile @Bean farkı nedir? ApplicationContext ne yapar?
soru_en: What are the Spring container, ApplicationContext and a bean? When do you use @Component and when @Bean?
konu: spring
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 5
etiketler: ["spring","bean","applicationcontext","configuration"]
kaynaklar: ["sbe:be-spring-container"]
ilgili: ["be-spring-di","be-spring-bean-lifecycle","be-spring-bean-scope"]
sahip: w4
---
## Soru

Kendi `PriceService` sınıfını ve üçüncü parti `RestClient`’ı bean yapacaksın. Hangisinde `@Component`, hangisinde `@Bean` kullanırsın? `@Configuration` içinde bir `@Bean` metodu diğerini çağırırsa kaç nesne oluşur?

## İpuçları

1. Kaynak kodunu değiştiremediğin sınıfa annotation koyabilir misin?
2. `@Service` ile `@Component` arasında davranış farkı var mı? Peki `@Repository`?
3. Spring `@Configuration` sınıfını da proxy’ler. Neden?

## Kısa cevap

Container bean’leri kurar, bağlar ve yaşam döngülerini yönetir, `ApplicationContext` onun tam donanımlı halidir. ==Kendi sınıfıma `@Component` türevi koyarım, üçüncü parti ya da koşullu kurulan nesneyi `@Bean` metoduyla tanımlarım.== `@Configuration` içinde metot kaç kez çağrılırsa çağrılsın tek singleton döner.

## Cevap

### İki yol

```java
@Service
class PriceService {
  private final RestClient pricing;
  PriceService(RestClient pricing) { this.pricing = pricing; }
}

@Configuration
class HttpConfig {
  @Bean
  RestClient pricing(RestClient.Builder builder,
                     @Value("${pricing.url}") String url) {
    return builder.baseUrl(url).build();
  }
}
```

| | `@Component` ve türevleri | `@Bean` |
|---|---|---|
| Nereye | Sınıfa | Metoda |
| Nasıl bulunur | Component scan | `@Configuration` sınıfı okunur |
| Ne zaman | Kendi sınıfın | Başkasının sınıfı, özel kurulum |

### Türevler

Hepsi `@Component` içerir:

- `@Service`: yalnız anlam taşır, davranış eklemez.
- `@Repository`: veritabanı exception’larını Spring’in `DataAccessException` hiyerarşisine çevirmeyi sağlar.
- `@Controller`: web isteği karşılar. `@RestController` buna `@ResponseBody` ekler.

### proxyBeanMethods

```java
@Configuration
class AppConfig {
  @Bean Clock clock() { return Clock.systemUTC(); }
  @Bean TokenService tokens()    { return new TokenService(clock()); }
  @Bean InvoiceService invoice() { return new InvoiceService(clock()); }
}
```

Spring `AppConfig`’i CGLIB ile sarar. `clock()` çağrısı yeni nesne üretmez, container’daki bean’i döndürür. ==`@Configuration(proxyBeanMethods = false)` ya da düz `@Component` içinde bu koruma yoktur ve her çağrı yeni nesne üretir.== Bağımlılığı metot parametresi olarak almak iki durumda da güvenlidir.

### ApplicationContext ve BeanFactory

`BeanFactory` en temel container’dır ve bean’i istenince kurar. `ApplicationContext` event, profil, i18n ve AOP desteği ekler. Singleton’ları açılışta kurar, böylece eksik bağımlılık ilk istekte değil başlangıçta ortaya çıkar.

## Aklında kalsın

- Kendi sınıfın: `@Component`. Başkasınınki: `@Bean`.
- `@Repository` exception çevirir.
- Singleton’lar açılışta kurulur, hata erken çıkar.

## Tuzaklar

- Sınıfı ana uygulama paketinin dışına koymak. Component scan görmez, `NoSuchBeanDefinitionException` alırsın.

## Devamı sorulabilir

- Aynı tipten iki bean varsa ne olur?
- Bean’i yalnız belirli bir profilde nasıl oluşturursun?
