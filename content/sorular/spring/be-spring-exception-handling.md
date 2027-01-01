---
id: be-spring-exception-handling
baslik: Spring Boot’ta hataları tek yerde nasıl yönetirsin, hangi formatı dönersin?
soru_en: How do you implement global exception handling in Spring Boot, and what should an error response look like?
konu: spring
zorluk: orta
onem: sart
tur: kod
dakika: 6
etiketler: ["spring","exception","problemdetail","rest"]
kaynaklar: ["sbe:be-spring-exception-handling"]
ilgili: ["be-lang-exceptions","be-spring-validation","be-api-status-codes"]
sahip: w4
---
## Soru

Bulunamayan kayıt, geçersiz form ve beklenmeyen hata için tutarlı cevap dönen bir handler yaz. İstemciye neyi gösterir, neyi göstermezsin?

## İpuçları

1. Her controller’a `try/catch` yazmak yerine exception’ı tek sınıfta karşıla.
2. Hata gövdesi için bir standart var: RFC 9457. Spring’de karşılığı hangi sınıf?
3. Stack trace ve SQL mesajı istemciye giderse ne olur?
4. Beklenmeyen hatayı 400 yapmak alarm sistemini nasıl etkiler?

## Kısa cevap

`@RestControllerAdvice` sınıfında `@ExceptionHandler` metotları yazar, her exception tipini doğru duruma eşlerim. Gövdede RFC 9457 standardına uyan `ProblemDetail` kullanırım. ==İstemci hatası 4xx, sunucu hatası 5xx olur; iç ayrıntı yalnız log’a yazılır.==

## Cevap

### Handler

```java
@RestControllerAdvice
class ApiExceptionHandler {
  private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

  @ExceptionHandler(OrderNotFoundException.class)
  ProblemDetail notFound(OrderNotFoundException ex) {
    return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  ProblemDetail invalid(MethodArgumentNotValidException ex) {
    var pd = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Validation failed");
    pd.setProperty("errors", ex.getFieldErrors().stream()
        .map(e -> Map.of("field", e.getField(),
                         "message", String.valueOf(e.getDefaultMessage())))
        .toList());
    return pd;
  }

  @ExceptionHandler(Exception.class)
  ProblemDetail unexpected(Exception ex) {
    log.error("Unexpected error", ex);
    return ProblemDetail.forStatusAndDetail(
        HttpStatus.INTERNAL_SERVER_ERROR, "Unexpected error");
  }
}
```

### Dönen cevap

```json
{
  "type": "about:blank",
  "title": "Bad Request",
  "status": 400,
  "detail": "Validation failed",
  "instance": "/api/v1/orders",
  "errors": [{ "field": "email", "message": "must not be blank" }]
}
```

Content type `application/problem+json` olur. Frontend tek bir biçim okur ve `errors` dizisini form alanlarına dağıtır. Cevaba correlation id eklersen kullanıcının gönderdiği numarayla log satırını bulursun.

### Spring’in kendi exception’ları

Son metottaki `Exception.class` çok geniştir. Desteklenmeyen HTTP metodu gibi Spring MVC hatalarını da yakalayıp 500’e çevirir. Bunun önüne geçmek için sınıfı `ResponseEntityExceptionHandler`’dan türet: standart hatalar doğru kodla `ProblemDetail` olarak döner, sen yalnız farklılaştırmak istediğini override edersin. Bu durumda `MethodArgumentNotValidException` için ayrı handler yazma, `handleMethodArgumentNotValid` metodunu override et.

### Doğru kod neden önemli?

Monitoring 5xx’e alarm kurar, 4xx genelde istemcinin hatasıdır. ==Sunucu hatasını 400 döndürmek alarmı susturur.== Tersine, kullanıcı hatasını 500 yapmak ekibi gece uyandırır.

### Kapsamı

Advice yalnız `DispatcherServlet` içindeki hataları görür. Spring Security filter’ındaki 401, `AuthenticationEntryPoint` ile biçimlenir.

## Aklında kalsın

- Tek yer: `@RestControllerAdvice`.
- Tek biçim: `ProblemDetail` (RFC 9457).
- 4xx istemci, 5xx sunucu.
- Ayrıntı log’a, genel mesaj istemciye.

## Tuzaklar

- `ex.getMessage()` değerini beklenmeyen hatada istemciye dönmek. Tablo adı ya da SQL sızabilir.
- Exception’ı loglamadan 500 dönmek.

## Devamı sorulabilir

- Aynı hatayı hem serviste hem advice’ta loglamak neden kötüdür?
- Hata mesajlarını çok dilli yapmak istesen nereye koyarsın?
