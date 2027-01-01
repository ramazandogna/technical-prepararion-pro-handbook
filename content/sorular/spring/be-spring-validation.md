---
id: be-spring-validation
baslik: Spring’de istek nasıl doğrulanır? @Valid ile @Validated farkı nedir?
soru_en: How do you validate requests in Spring? What is the difference between @Valid and @Validated, and why not validate on the entity?
konu: spring
zorluk: orta
onem: iyi
tur: kod
dakika: 6
etiketler: ["spring","bean-validation","dto","i18n"]
kaynaklar: ["sbe:be-spring-validation"]
ilgili: ["be-spring-exception-handling","be-spring-dto","be-spring-mvc"]
sahip: w4
---
## Soru

Kullanıcı kayıt isteğini doğrula: ad boş olamaz, email geçerli olmalı, içteki adres de kontrol edilmeli. `@RequestParam` doğrulaması nasıl olur? Kuralları neden entity’ye koymazsın?

## İpuçları

1. Kurallar DTO alanlarına yazılır, bir şey onları tetiklemelidir.
2. İçteki nesne kendiliğinden kontrol edilmez.
3. “Email zaten kayıtlı mı?” bir biçim kuralı mı, iş kuralı mı?
4. Tek parametrede hata olunca farklı bir exception fırlar.

## Kısa cevap

Kuralları request DTO’suna yazar, controller’da `@Valid` ile tetiklerim. ==`@Valid` standarttır ve iç nesnelere iner; Spring’in `@Validated`’ı doğrulama grupları ve servis katmanında metot doğrulaması ekler.== Entity’ye koymam, çünkü oluşturma ve güncelleme farklı kurallar ister.

## Cevap

### DTO

```java
public record CreateUserRequest(
    @NotBlank @Size(max = 50) String name,
    @NotBlank @Email String email,
    @NotNull @Valid AddressDto address) {}      // @Valid: içine in

@PostMapping("/users")
ResponseEntity<UserDto> create(@Valid @RequestBody CreateUserRequest req) { ... }
```

`@NotNull` yalnız null’ı, `@NotEmpty` boş metni, `@NotBlank` yalnız boşluktan oluşan metni de reddeder.

### Hangi exception?

| Durum | Exception |
|---|---|
| `@Valid @RequestBody` nesnesi | `MethodArgumentNotValidException` |
| `@RequestParam @Min(1) int page` gibi doğrudan kural | `HandlerMethodValidationException` |

İkisini de 400’e çevir. Aynı metotta doğrudan kural da varsa, `@RequestBody` hatası da ikinci exception ile gelir. Spring 6.1’den beri controller parametrelerindeki kurallar yerleşik olarak çalışır. ==Controller sınıfına `@Validated` koyma: eski AOP yolunu açar ve yerleşik doğrulama devre dışı kalır.== Servis sınıfında metot parametrelerini doğrulamak istiyorsan `@Validated` orada kullanılır.

### Kendi kuralın

```java
@Constraint(validatedBy = JapanesePhoneValidator.class)
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
public @interface JapanesePhone {
  String message() default "{phone.invalid}";
  Class<?>[] groups() default {};
  Class<? extends Payload>[] payload() default {};
}

class JapanesePhoneValidator implements ConstraintValidator<JapanesePhone, String> {
  private static final Pattern P = Pattern.compile("^0\\d{1,4}-?\\d{1,4}-?\\d{3,4}$");
  @Override public boolean isValid(String v, ConstraintValidatorContext ctx) {
    return v == null || P.matcher(v).matches();   // null kontrolü @NotNull’un işi
  }
}
```

`{phone.invalid}` metni `ValidationMessages.properties` dosyasından gelir, her dil için ayrı dosya olur.

### Üç katman

1. **DTO:** biçim. Boş mu, email mi, sınırda mı?
2. **Servis:** iş kuralı. Email kayıtlı mı, stok var mı?
3. **Veritabanı:** unique constraint. İki istek aynı anda servisi geçse bile son güvence budur.

Entity’ye API kuralı koymak, veritabanı modelini istek biçimine bağlar.

## Aklında kalsın

- İç nesneye `@Valid` yaz.
- `@Valid` standart, `@Validated` grup ve servis metodu için.
- Biçim DTO’da, kural serviste, güvence veritabanında.

## Tuzaklar

- `spring-boot-starter-validation` eklememek. Annotation’lar sessizce çalışmaz.
- Frontend doğrulamasına güvenmek.

## Devamı sorulabilir

- PATCH isteğinde “alan gelmedi” ile “alan null geldi” nasıl ayrılır?
- `List<@Valid ItemDto>` ne zaman doğrulanır?
