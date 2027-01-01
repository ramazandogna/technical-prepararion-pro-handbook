---
id: be-sec-filter-chain
baslik: Spring Security bir isteği controller’dan önce nasıl denetler?
soru_en: How does Spring Security work? Explain SecurityFilterChain, AuthenticationManager, UserDetailsService and SecurityContextHolder.
konu: guvenlik
zorluk: orta
onem: iyi
tur: kavram
dakika: 7
etiketler: ["spring","spring-security","jwt","authentication"]
kaynaklar: ["sbe:be-sec-filter-chain"]
ilgili: ["be-sec-jwt","be-sec-authn-authz","sec-password-hashing","be-sec-csrf-cors-xss"]
sahip: w3
---
## Soru

Bir istek Spring uygulamasına geldi. Controller’a varmadan önce Spring Security’de hangi parçalardan geçer? `SecurityFilterChain`, `AuthenticationManager`, `UserDetailsService` ve `SecurityContextHolder` ne yapar?

## İpuçları

1. Güvenlik `DispatcherServlet`’ten önce mi, sonra mı çalışır? Servlet dünyasında bu işi hangi yapı yapar?
2. Kimlik bilgisini **alan** parça ile **doğrulayan** parça ayrıdır.
3. Doğrulanan kullanıcıyı `@PreAuthorize` sonradan nereden okur?
4. Zincir: filter, `AuthenticationManager`, provider, `UserDetailsService` + `PasswordEncoder`, `SecurityContextHolder`.

## Kısa cevap

Spring Security, `DispatcherServlet`’ten önce çalışan bir servlet filter zinciridir. Filter kimlik bilgisini alır, `AuthenticationManager` doğrulatır. ==Sonuç `SecurityContextHolder`’a konur, yetki kuralları ve `@PreAuthorize` oradan okur.==

## Cevap

### Yol

```text
İstek
 -> DelegatingFilterProxy          servlet container'ı Spring'e bağlar
 -> FilterChainProxy               hangi zincir bu URL'e uyuyor?
 -> SecurityFilterChain            CORS, CSRF, kimlik doğrulama, yetki filter'ları
 -> DispatcherServlet -> Controller
```

Kimlik doğrulama adımının içi:

```text
Filter: kullanıcı adı + parola al
 -> AuthenticationManager (ProviderManager)
 -> DaoAuthenticationProvider
      -> UserDetailsService.loadUserByUsername()
      -> PasswordEncoder.matches()
 -> Authentication nesnesi -> SecurityContextHolder (ThreadLocal)
```

- **UserDetailsService** kullanıcıyı yükler, parolayı doğrulamaz.
- **PasswordEncoder** hash’i karşılaştırır.
- **SecurityContextHolder** varsayılan olarak `ThreadLocal` kullanır. `@Async` ile başka thread’e geçince bağlam kendiliğinden taşınmaz.

### Yapılandırma

```java
@Configuration
@EnableMethodSecurity
class SecurityConfig {

  @Bean
  SecurityFilterChain api(HttpSecurity http) throws Exception {
    return http
        .csrf(csrf -> csrf.disable()) // yalnızca cookie ile kimlik doğrulamayan API'de
        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(a -> a
            .requestMatchers("/api/auth/**", "/actuator/health").permitAll()
            .requestMatchers(HttpMethod.DELETE, "/api/**").hasRole("ADMIN")
            .anyRequest().authenticated())
        .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()))
        .build();
  }

  @Bean
  PasswordEncoder passwordEncoder() {
    return PasswordEncoderFactories.createDelegatingPasswordEncoder(); // {bcrypt}...
  }
}
```

==Kurallar yukarıdan aşağı denenir, ilk eşleşen kazanır.== Özel kuralı genel kuralın üstüne yaz, sona `anyRequest().authenticated()` koy.

`WebSecurityConfigurerAdapter` Spring Security 6’da kaldırıldı. Yapılandırma bean ve lambda ile yazılır.

### Kendi JWT filter’ın

Eski projelerde `OncePerRequestFilter` ile yazılmış bir filter görürsün:

![OncePerRequestFilter ile JWT filtresi](img/37-be-jwt-filter.gif)

Mantığı: token’ı al, geçerliyse `Authentication` nesnesini bağlama koy, zinciri **her durumda** sürdür. Geçersiz token’da bağlam boş kalır ve yetki filter’ı isteği reddeder. Yeni projede bunun yerine resource server desteğini kullan.

### Hata nereye düşer?

Filter’lar controller’dan önce çalıştığı için `@RestControllerAdvice` buradaki hatayı yakalamaz.

- Kimlik yoksa `AuthenticationEntryPoint` (401).
- Yetki yoksa `AccessDeniedHandler` (403).

JSON hata gövdesi istiyorsan bu ikisini özelleştir.

### Başka giriş yolları

Bellek içi kullanıcı (demo), JDBC, özel `UserDetailsService`, form login, OAuth2/OIDC login, JWT resource server. Hepsi aynı zincire farklı filter ve provider takar.

## Aklında kalsın

- Güvenlik filter’da, controller’dan önce.
- Filter alır, provider doğrular, context taşır.
- İlk eşleşen kural kazanır.
- 401 `AuthenticationEntryPoint`, 403 `AccessDeniedHandler`.

## Tuzaklar

- BCrypt’e “şifreleme” demek. Tek yönlü, salt’lı ve yavaş bir hash’tir.
- `permitAll()` verilen yolda filter’ların hiç çalışmadığını sanmak. Zincir çalışır, yalnızca yetki şartı aranmaz.

## Devamı sorulabilir

- Aynı uygulamada admin paneli için session, API için JWT nasıl kurulur?
- `@Async` metotta kullanıcı bilgisini nasıl taşırsın?
