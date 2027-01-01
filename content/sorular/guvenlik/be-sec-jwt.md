---
id: be-sec-jwt
baslik: JWT’nin içinde ne var, sunucu onu nasıl doğrular?
soru_en: What is inside a JWT, how does a server verify it, and what are its weaknesses? How would you set that up in Spring?
konu: guvenlik
zorluk: orta
onem: sart
tur: kavram
dakika: 6
etiketler: ["jwt","spring","jwks","authentication"]
kaynaklar: ["sbe:be-sec-jwt"]
ilgili: ["sec-sessions-vs-jwt","sec-jwt-verification-bugs","be-sec-filter-chain"]
sahip: w3
---
## Soru

Bir JWT’nin üç parçasını anlat. Sunucu token’ın gerçek olduğunu nasıl anlar, hangi claim’lere bakar? HS256 ile RS256 arasında nasıl seçersin? Spring’de bunun için kendi filter’ını yazman gerekir mi?

## İpuçları

1. Token’ın ilk iki parçasını base64url’den çözersen ne görürsün? Anahtar gerekir mi?
2. İmza “içerik değişmedi” der. “İçeriği kimse görmedi” der mi?
3. Token’ı üreten ile doğrulayan farklı servisler ise hangi anahtarı paylaşmak istersin?

## Kısa cevap

JWT, `header.payload.signature` biçiminde imzalı bir token’dır. ==İmzalıdır, şifreli değildir: herkes okuyabilir, kimse fark edilmeden değiştiremez.== Sunucu sabitlediği algoritmayla imzayı, sonra `exp`, `iss` ve `aud` claim’lerini doğrular.

## Cevap

### Üç parça

```text
eyJhbGciOiJSUzI1NiIsImtpZCI6ImsxIn0 . eyJzdWIiOiI0MiIsInJvbGUiOiJ1c2VyIn0 . imza
        header (alg, kid)                     payload (claim'ler)
```

```js
const token = 'eyJhbGciOiJSUzI1NiIsImtpZCI6ImsxIn0.eyJzdWIiOiI0MiIsInJvbGUiOiJ1c2VyIn0.x'
const payload = Buffer.from(token.split('.')[1], 'base64url').toString()
console.log(payload) // {"sub":"42","role":"user"}
```

Anahtar olmadan okundu. Bu yüzden payload’a parola, kimlik numarası gibi veri koyma. Şifreli biçim ayrı bir standarttır (JWE), günlük işte JWT denince imzalı olan (JWS) kastedilir.

### Doğrulama sırası

1. Algoritma beklediğin mi? Token’ın header’ındaki `alg`’a güvenme, sunucuda sabitle.
2. İmza doğru anahtarla tutuyor mu?
3. `exp` geçmemiş, varsa `nbf` gelmiş mi?
4. `iss` beklediğin sunucu mu, `aud` bu API mi?

### HS256 mı, RS256 / ES256 mı?

- **HS256:** Tek gizli anahtar hem imzalar hem doğrular. Tek uygulamada basittir. Anahtarı bilen her servis token **üretebilir**.
- **RS256 / ES256:** Private key imzalar, public key doğrular. ==Birden çok servis doğruluyorsa bunu seç.== Servisler public key’i JWKS adresinden alır, `kid` hangi anahtarın kullanıldığını söyler. Anahtar değişimi kesintisiz olur.

### Spring’de

Kendi JWT filter’ını yazman gerekmez, resource server desteği imzayı, süreyi ve issuer’ı denetler:

```yaml
spring:
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: https://auth.example.com/
          audiences: orders-api
```

```java
@Bean
SecurityFilterChain api(HttpSecurity http) throws Exception {
  return http
      .authorizeHttpRequests(a -> a.anyRequest().authenticated())
      .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()))
      .build();
}
```

`audiences` yazılmazsa `aud` denetlenmez, unutma.

### Zayıf yönler

- **İptal zor:** Süresi dolana kadar geçerli. Kısa ömür (5-15 dakika), denylist ya da token sürümü gerekir.
- **Claim eskir:** Kullanıcının rolü alınsa bile eldeki token eski rolü taşır.
- **Boyut:** Her istekte gider, claim’i az tut.

Tarayıcıda access token’ı `localStorage` yerine HttpOnly cookie’de ya da bellekte tut. Ayrıntısı session ve JWT karşılaştırmasında.

## Aklında kalsın

- İmza bütünlük sağlar, gizlilik sağlamaz.
- Algoritma, imza, `exp`, `iss`, `aud`: beşi de denetlenir.
- Çok servis varsa asimetrik imza ve JWKS.
- Spring’de resource server desteği dururken filter yazma.

## Tuzaklar

- “JWT şifrelidir” demek.
- “JWT session’dan iyidir” diye genellemek. Tek monolit ve tek domain’de Redis’te session daha basit ve iptal edilebilir.

## Devamı sorulabilir

- İmza anahtarını kesinti olmadan nasıl değiştirirsin?
- Auth sunucusu kapalıysa API token doğrulayabilir mi?
