---
id: be-sec-csrf-cors-xss
baslik: CSRF, CORS ve XSS farkı nedir, Spring tarafında hangisine ne yaparsın?
soru_en: Compare CSRF, CORS and XSS. Which ones are attacks, and what do you configure for each in a Spring backend?
konu: guvenlik
zorluk: orta
onem: sart
tur: karsilastirma
dakika: 5
etiketler: ["csrf","cors","xss","spring","sql-injection"]
kaynaklar: ["sbe:be-sec-csrf-cors-xss"]
ilgili: ["sec-xss-csp","sec-csrf-samesite","sec-cors","be-sec-filter-chain"]
sahip: w3
---
## Soru

CSRF, CORS ve XSS sık karıştırılır. Her birini tek cümleyle ayır: hangisi saldırı, hangisi mekanizma? Spring tabanlı bir API’de her biri için ne yaparsın, CSRF korumasını ne zaman kapatabilirsin?

## İpuçları

1. Üçünden biri saldırı değil, tarayıcının sunduğu bir izin mekanizması.
2. İki saldırıda “kimin kodu, nerede çalışıyor?” sorusunu sor. Birinde saldırganın kodu kendi sitesinde, öbüründe senin sitende.
3. CSRF’i kapatma kararını kimlik bilgisinin nasıl taşındığı belirler: cookie mi, header mı?

## Kısa cevap

XSS’te saldırganın kodu senin sayfanda çalışır, CSRF’te başka bir site kullanıcının cookie’siyle istek attırır. ==CORS saldırı değildir, tarayıcının same-origin kuralını gevşetme yoludur.== CSRF’i yalnızca kimlik bilgisi cookie ile taşınmıyorsa kapatırım.

## Cevap

### Yan yana

| | Nedir? | Nasıl olur? | Savunma |
|---|---|---|---|
| **XSS** | Saldırı | Güvenilmeyen veri sayfada kod olarak çalışır | Çıktıyı encode et, sanitizer, CSP, HttpOnly cookie |
| **CSRF** | Saldırı | Tarayıcı cookie’yi otomatik ekler | SameSite, CSRF token, GET’te yan etki yok |
| **CORS** | Mekanizma | Sunucu hangi origin’in okuyabileceğini söyler | Dar origin listesi |

==XSS varsa CSRF token’ı da korumaz==, çünkü kod senin origin’inde çalışır ve token’ı okuyabilir. Bu yüzden önce XSS kapatılır.

### Spring ayarı

```java
@Bean
SecurityFilterChain web(HttpSecurity http) throws Exception {
  return http
      .cors(Customizer.withDefaults())          // aşağıdaki bean'i kullanır
      .csrf(csrf -> csrf.spa())                 // Spring Security 7: cookie'li SPA
      .headers(h -> h.contentSecurityPolicy(
          csp -> csp.policyDirectives("default-src 'self'; object-src 'none'")))
      .authorizeHttpRequests(a -> a.anyRequest().authenticated())
      .build();
}

@Bean
CorsConfigurationSource corsConfigurationSource() {
  var c = new CorsConfiguration();
  c.setAllowedOrigins(List.of("https://app.example.com")); // credentials varken "*" olamaz
  c.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE"));
  c.setAllowedHeaders(List.of("Content-Type", "X-XSRF-TOKEN"));
  c.setAllowCredentials(true);
  var src = new UrlBasedCorsConfigurationSource();
  src.registerCorsConfiguration("/api/**", c);
  return src;
}
```

`.cors(...)` unutulursa preflight isteği güvenlik filtresine takılır: `OPTIONS` cookie taşımaz, 401 ya da 403 döner ve tarayıcı bunu CORS hatası olarak gösterir.

### CSRF ne zaman kapatılır?

- Token `Authorization` header’ında geliyorsa ve hiçbir endpoint cookie ile kimlik doğrulamıyorsa kapatılabilir.
- “API stateless” demek yetmez. JWT cookie’deyse API stateless olsa da CSRF’e açıktır.

### Sık eklenen dördüncü soru: SQL injection

Bu sunucu tarafı açığıdır, tarayıcıyla ilgisi yoktur. Parametreli sorgu ya da JPA parametresi kullan, string birleştirme.

```java
@Query("select u from User u where u.email = :email")
Optional<User> findByEmail(@Param("email") String email);
```

## Aklında kalsın

- XSS: kod içeride. CSRF: istek dışarıdan. CORS: okuma izni.
- CSRF kararını cookie belirler, “stateless” sözü değil.
- CORS API’yi korumaz, API’yi yetki kontrolü korur.

## Tuzaklar

- Her projede refleksle `csrf.disable()` yazmak.
- Sanitize ile encode’u aynı saymak. Sanitize zararlı HTML’i atar, encode karakteri metin olarak gösterir.

## Devamı sorulabilir

- Aynı uygulamada hem cookie’li web hem token’lı mobil istemci varsa ne yaparsın?
- CSP’yi mevcut bir siteye kırmadan nasıl eklersin?
