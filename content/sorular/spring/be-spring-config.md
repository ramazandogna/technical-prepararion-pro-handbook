---
id: be-spring-config
baslik: Spring Boot’ta ayarları ve secret’ları nasıl yönetirsin?
soru_en: How do you manage configuration in Spring Boot: YAML, profiles, @Value, @ConfigurationProperties and secrets?
konu: spring
zorluk: orta
onem: iyi
tur: kod
dakika: 5
etiketler: ["spring-boot","configuration","profiles","secrets"]
kaynaklar: ["sbe:be-spring-config"]
ilgili: ["be-ops-env-config","be-spring-autoconfig","ops-config-secrets"]
sahip: w4
---
## Soru

Ödeme servisinin adresi, timeout’u ve yeniden deneme sayısı ortama göre değişiyor. Tip güvenli ve doğrulanmış bir ayar sınıfı yaz. Aynı ayar hem YAML’da hem ortam değişkeninde varsa hangisi kazanır? API anahtarını nereye koyarsın?

## İpuçları

1. Üç ayrı `@Value` yerine tek bir record düşün.
2. Yanlış ayarın ilk istekte değil açılışta hata vermesini istersin.
3. Ortam değişkeni adında nokta ve tire kullanılmaz. Ad nasıl dönüşür?

## Kısa cevap

İlgili ayarları `@ConfigurationProperties` record’unda toplar, `@Validated` ile açılışta doğrularım. ==Ortam değişkeni YAML’ı, komut satırı argümanı ikisini de ezer.== Secret’lar repoda durmaz, ortam değişkeninden ya da secret manager’dan gelir.

## Cevap

### Ayar sınıfı

```java
@ConfigurationProperties(prefix = "app.payment")
@Validated
public record PaymentProps(
    @NotBlank String baseUrl,
    @NotNull Duration timeout,
    @Min(0) @Max(10) int maxRetries) {}

@SpringBootApplication
@ConfigurationPropertiesScan
public class App { /* main */ }
```

```yaml
app:
  payment:
    base-url: https://api.example.com
    timeout: 2s
    max-retries: 3
```

`base-url` eksikse uygulama açılmaz ve hata mesajı hangi alanın eksik olduğunu söyler. Tek bir değer için `@Value("${app.name}")` yeterlidir.

### Öncelik

Yüksekten düşüğe, kısaltılmış:

1. Komut satırı: `--app.payment.timeout=5s`
2. Java system property: `-Dapp.payment.timeout=5s`
3. Ortam değişkeni
4. Profil dosyası: `application-prod.yml`
5. `application.yml`

Aynı imaj bu sayede her ortamda çalışır, yalnız dışarıdan verilen ayar değişir.

### Ortam değişkeni adı

Kural: noktayı `_` yap, **tireyi sil**, büyük harfe çevir.

```bash
APP_PAYMENT_BASEURL=https://api.prod.example.com
APP_PAYMENT_TIMEOUT=5s
APP_PAYMENT_MAXRETRIES=5
SPRING_PROFILES_ACTIVE=prod
```

### Secret’lar

- Repoya ve Docker imajına yazma.
- Kubernetes Secret, Vault ya da bulutun secret manager’ını kullan.
- Dosya olarak bağlanan secret’ı `spring.config.import=configtree:/run/secrets/` ile oku.
- Repoya sızan anahtarı silmek yetmez, geçmişte kalır. ==Anahtarı hemen yenile.==

### Profil

Profil, ortama göre **bean** değiştirmek için de kullanılır: `@Profile("local")`. Ortam farklarını çoğaltma, `if (prod)` mantığı testte görünmeyen kod demektir.

## Aklında kalsın

- Grup ayar: `@ConfigurationProperties` record.
- `@Validated` ile açılışta hata.
- Tire silinir: `base-url` ► `BASEURL`.
- Secret repoda durmaz.

## Tuzaklar

- `/actuator/env` ya da log üzerinden secret sızdırmak.

## Devamı sorulabilir

- Ayarı uygulamayı yeniden başlatmadan değiştirebilir misin?
- 12-factor app’in ayarlarla ilgili kuralı nedir?
