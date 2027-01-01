---
id: be-spring-request-flow
baslik: Bir HTTP isteği Spring Boot’ta hangi katmanlardan geçer?
soru_en: Walk me through an HTTP request in a Spring Boot application, from Tomcat to your controller and back. Why doesn't an auth error reach your controller advice?
konu: spring
zorluk: orta
onem: sart
tur: kavram
dakika: 6
etiketler: ["spring","spring-mvc","dispatcherservlet","http","security"]
kaynaklar: ["sbe:be-spring-request-flow"]
ilgili: ["be-spring-filter-interceptor","be-spring-mvc","be-sec-filter-chain","be-spring-exception-handling"]
sahip: w4
---
## Soru

`POST /api/orders` isteğinin Tomcat’ten controller’a, oradan JSON cevabına yolunu anlat. Geçersiz token’lı istekte dönen 401 neden `@RestControllerAdvice` sınıfına uğramaz?

## İpuçları

1. Spring MVC’nin tek giriş kapısı var. Ondan önce neler çalışır?
2. Spring Security bir controller değil, bir servlet filter’dır.
3. JSON gövdesi Java nesnesine hangi aşamada çevrilir ve doğrulanır?
4. `@RestControllerAdvice`’ı çağıran kim? O, zincirin neresinde?

## Kısa cevap

Tomcat isteği bir thread’e verir, istek filter zincirinden geçip `DispatcherServlet`’e gelir. O da uygun controller metodunu bulur, argümanları hazırlar, metodu çağırır ve sonucu JSON’a çevirir. ==Spring Security `DispatcherServlet`’ten önce çalıştığı için hatası controller advice’a ulaşmaz.==

## Cevap

### Yol

```text
Tomcat (worker thread)
 └─ Filter zinciri: encoding, CORS, Spring Security
     └─ DispatcherServlet
         ├─ HandlerMapping          hangi controller metodu?
         ├─ Interceptor.preHandle
         ├─ HandlerAdapter          argümanları hazırlar, metodu çağırır
         │   └─ Controller ► Service ► Repository
         ├─ HttpMessageConverter    dönüş değeri ► JSON
         ├─ Interceptor.postHandle
         └─ Interceptor.afterCompletion
```

`DispatcherServlet` front controller’dır: tüm istekler ona gelir, o dağıtır.

### Argümanlar

`HandlerAdapter`, metodun parametrelerini argument resolver’larla doldurur:

- `@PathVariable` ve `@RequestParam` URL’den gelir.
- `@RequestBody` Jackson ile JSON’dan üretilir, bozuk JSON 400 döndürür.
- `@Valid` varsa nesne doğrulanır, geçmezse `MethodArgumentNotValidException` fırlar.

Bu hataların hepsi controller gövdesi çalışmadan oluşur.

### Hatalar nereye gider?

`DispatcherServlet` içinde çıkan exception’ı `HandlerExceptionResolver` yakalar ve `@RestControllerAdvice` metoduna verir. Filter’da çıkan exception bu mekanizmaya girmez.

Spring Security hatalarını ayrı ayarlarsın:

```java
http.exceptionHandling(e -> e
    .authenticationEntryPoint(problemEntryPoint)    // 401: kimlik yok
    .accessDeniedHandler(problemAccessDenied));     // 403: yetki yok
```

İstisna: `@PreAuthorize` controller ya da serviste çalışır. Onun exception’ı önce advice’a uğrar. ==`@ExceptionHandler(Exception.class)` yazdıysan bu 403’ü yanlışlıkla 500’e çevirebilirsin.==

### Thread modeli

Her istek baştan sona bir thread kullanır. Tomcat’te varsayılan üst sınır 200’dür (`server.tomcat.threads.max`). Hepsi yavaş bir dış servisi beklerse yeni istekler kuyruğa girer. Java 21+ ile `spring.threads.virtual.enabled=true` her isteğe bir virtual thread verir.

## Aklında kalsın

- Filter’lar `DispatcherServlet`’ten önce çalışır.
- JSON çevirisi ve `@Valid`, controller gövdesinden önce olur.
- 401’i entry point, iş hatasını controller advice biçimlendirir.
- İstek boyunca bir thread tutulur.

## Tuzaklar

- Filter’da fırlatılan exception’ın ProblemDetail olarak döneceğini varsaymak.
- Katmanları ezbere sayıp pratik sonucunu söylememek.

## Devamı sorulabilir

- `OncePerRequestFilter` neden var?
- WebFlux’ta bu akış nasıl değişir?
