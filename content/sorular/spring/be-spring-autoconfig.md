---
id: be-spring-autoconfig
baslik: Spring Boot auto-configuration nasıl çalışır?
soru_en: How does Spring Boot auto-configuration decide which beans to create, and how do you override or disable it?
konu: spring
zorluk: orta
onem: iyi
tur: kavram
dakika: 5
etiketler: ["spring-boot","auto-configuration","starter"]
kaynaklar: ["sbe:be-spring-autoconfig"]
ilgili: ["be-spring-why","be-spring-config","be-spring-container"]
sahip: w4
---
## Soru

Projeye JPA starter’ını ekledin ve hiç bean yazmadan `DataSource` oluştu. Bu nasıl oldu? Kendi `DataSource`’unu tanımlarsan ne değişir, kapatmak istersen ne yaparsın?

## İpuçları

1. `@SpringBootApplication` üç annotation’ın birleşimidir. Biri bu işi başlatır.
2. Boot aday sınıfların listesini bir dosyadan okur.
3. Her adayın koşulu var: “şu sınıf varsa”, “şu bean yoksa”.

## Kısa cevap

Boot, jar’lardaki bir dosyadan aday yapılandırma sınıflarını okur ve her birini koşullarına göre uygular. ==Koşullar classpath’e, ayarlara ve senin bean’lerine bakar; `@ConditionalOnMissingBean` sayesinde kendi bean’in varsayılanın yerini alır.==

## Cevap

### Zincir

1. `@SpringBootApplication` = `@SpringBootConfiguration` + `@EnableAutoConfiguration` + `@ComponentScan`.
2. Boot şu dosyayı okur: `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports`.
3. Listedeki her sınıfın koşulları değerlendirilir.

```java
@AutoConfiguration
@ConditionalOnClass(SmsClient.class)                                   // kütüphane var mı?
@ConditionalOnProperty(prefix = "acme.sms", name = "api-key")          // ayar var mı?
public class SmsAutoConfiguration {
  @Bean
  @ConditionalOnMissingBean                                            // kullanıcı tanımlamadıysa
  SmsClient smsClient(@Value("${acme.sms.api-key}") String key) {
    return new SmsClient(key);
  }
}
```

Bu sınıfı imports dosyasına yazıp ayrı bir jar yaparsan şirket içi starter’ın olur. Adı `spring-boot` ile başlamamalı: `acme-sms-spring-boot-starter`.

Eski projelerde liste `spring.factories` dosyasındaydı. Boot 3 ile auto-configuration için bu yol kalktı.

### Starter nedir?

Kod içermeyen bir bağımlılık paketidir. `spring-boot-starter-data-jpa` eklemek Hibernate, Spring Data JPA ve HikariCP’yi uyumlu sürümlerle getirir. ==Starter kütüphaneyi getirir, auto-configuration onu görüp bean’leri kurar.==

### Görmek, değiştirmek, kapatmak

```bash
java -jar app.jar --debug          # koşul raporu: neyin neden açıldığı
curl localhost:8080/actuator/conditions
```

- **Ayarla:** `spring.datasource.hikari.maximum-pool-size=20`.
- **Değiştir:** kendi `@Bean`’ini yaz.
- **Kapat:** `spring.autoconfigure.exclude` ayarına sınıfın tam adını yaz ya da `@SpringBootApplication(exclude = ...)` kullan. Boot 4’te bu sınıfların paketleri değişti, geçişte import’ları kontrol et.

Actuator’ın `conditions` endpoint’i varsayılan olarak web’e açık değildir. Açarsan yetkiyle koru.

## Aklında kalsın

- Aday listesi + koşullar = auto-configuration.
- `@ConditionalOnMissingBean` seni öne koyar.
- `--debug` kararları gösterir.

## Tuzaklar

- Kullanmadığın starter’ı projede bırakmak. Açılışı uzatır, gereksiz bean kurar.

## Devamı sorulabilir

- Kendi starter’ını nasıl test edersin?
- `@ConditionalOnBean` neden normal `@Configuration` sınıfında güvenilmezdir?
