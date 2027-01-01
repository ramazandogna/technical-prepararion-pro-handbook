---
id: be-spring-filter-interceptor
baslik: Filter ile HandlerInterceptor farkı nedir? Correlation id’yi nereye yazarsın?
soru_en: What is the difference between a servlet Filter and a HandlerInterceptor? Where would you implement a correlation id?
konu: spring
zorluk: orta
onem: iyi
tur: kod
dakika: 5
etiketler: ["spring-mvc","filter","interceptor","mdc"]
kaynaklar: ["sbe:be-spring-filter-interceptor"]
ilgili: ["be-spring-request-flow","be-ops-logging","be-lang-references"]
sahip: w4
---
## Soru

Her isteğe bir `X-Request-Id` ata, log’lara ekle ve cevapta geri dön. Bunu filter’da mı, interceptor’da mı yaparsın? Diğerini ne için kullanırsın?

## İpuçları

1. Security’nin reddettiği istek de log’da id taşısın ister misin?
2. Hangisi çalışacak controller metodunu bilir?
3. Thread yeniden kullanılıyor. Log bağlamını ne zaman temizlersin?

## Kısa cevap

Filter Servlet düzeyindedir ve `DispatcherServlet`’ten önce çalışır. Interceptor Spring MVC’nin içindedir ve hangi controller metodunun çalışacağını bilir. ==Her isteği kapsaması gereken correlation id filter’a, metoda bağlı kontroller interceptor’a yazılır.==

## Cevap

### Filter

```java
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class CorrelationIdFilter extends OncePerRequestFilter {
  @Override
  protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res,
                                  FilterChain chain) throws ServletException, IOException {
    String incoming = req.getHeader("X-Request-Id");
    String id = incoming != null && incoming.matches("[A-Za-z0-9-]{1,64}")
        ? incoming
        : UUID.randomUUID().toString();
    MDC.put("requestId", id);
    res.setHeader("X-Request-Id", id);
    try {
      chain.doFilter(req, res);
    } finally {
      MDC.remove("requestId");
    }
  }
}
```

- `HIGHEST_PRECEDENCE`: security filter’larından da önce çalışır, 401 log’u da id taşır.
- Gelen değeri denetle. Doğrulanmamış header’ı log’a yazmak sahte log satırına yol açar.
- `MDC` thread’e bağlıdır. `finally` içinde temizlenmezse sonraki istek eski id’yi taşır.

### Interceptor

```java
@Component
class TimingInterceptor implements HandlerInterceptor {
  @Override public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) {
    req.setAttribute("t0", System.nanoTime());
    return true;                    // false: istek burada biter
  }
  @Override public void afterCompletion(HttpServletRequest req, HttpServletResponse res,
                                        Object handler, Exception ex) {
    long ms = (System.nanoTime() - (long) req.getAttribute("t0")) / 1_000_000;
    if (handler instanceof HandlerMethod m) {
      System.out.println(m.getShortLogMessage() + " " + ms + " ms");
    }
  }
}
```

`WebMvcConfigurer.addInterceptors` içinde `registry.addInterceptor(...)` ile kaydedilir.

### Fark

| | Filter | Interceptor |
|---|---|---|
| Düzey | Servlet | Spring MVC |
| Controller metodunu bilir | Hayır | Evet |
| Request ve response’u sarabilir | Evet | Hayır |
| Advice hatayı yakalar mı | Hayır | `preHandle` hatasını evet |
| Tipik iş | CORS, security, sıkıştırma, id | Metoda özel süre, locale |

`postHandle` controller hata fırlatırsa çalışmaz, `afterCompletion` çalışır. `@RestController`’da cevap gövdesi `postHandle`’dan önce yazılmış olur, orada gövdeyi değiştiremezsin.

Yetki kontrolünü interceptor’a yazma, Spring Security’nin kurallarını kullan.

Node tarafındaki karşılıkları: filter Express middleware’ine, interceptor NestJS’teki guard ve interceptor’a benzer.

## Aklında kalsın

- Filter önce, her istek.
- Interceptor metodu bilir.
- `MDC` her zaman `finally` ile temizlenir.

## Tuzaklar

- Filter’da request gövdesini okuyup controller’a boş gövde bırakmak. Gövde bir kez okunur, sarmalayıcı gerekir.

## Devamı sorulabilir

- Correlation id’yi başka servise nasıl taşırsın?
- `@Async` işte `MDC` neden boştur?
