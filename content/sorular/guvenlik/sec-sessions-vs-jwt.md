---
id: sec-sessions-vs-jwt
baslik: SPA için session mı JWT mi, token’ı tarayıcıda nerede tutarsın?
soru_en: For a SPA plus API, compare server-side sessions with JWT access tokens. How do refresh tokens work, how do you log a user out everywhere, and where should the browser store the token?
konu: guvenlik
zorluk: orta
onem: sart
tur: karsilastirma
dakika: 8
etiketler: ["authentication","jwt","sessions","refresh-tokens","cookies"]
kaynaklar: ["ios:sec-sessions-vs-jwt","sbe:be-sec-session-oauth"]
ilgili: ["be-sec-jwt","sec-oauth-oidc","sec-jwt-verification-bugs","fe-integ-auth"]
sahip: w3
---
## Soru

Kendi API’n ve kendi SPA’n var. Sunucu tarafı session ile JWT access token’ı karşılaştır. Refresh token nasıl çalışır? “Her yerden çıkış yap” nasıl yapılır? Token tarayıcıda nerede durur? OAuth2 ve OpenID Connect bu resmin neresinde?

## İpuçları

1. Durum nerede duruyor: sunucuda mı, token’ın içinde mi? Erişimi şu an kesmek istesen ne yaparsın?
2. JWT, sunucuda ne değişirse değişsin `exp`’e kadar geçerlidir. Refresh token bu süreyi nasıl sınırlar?
3. `localStorage`, bellek ve HttpOnly cookie’yi iki tehditle sına: XSS ve CSRF.
4. Birinci taraf SPA’da HttpOnly session cookie ya da BFF, servisler arasında JWT.

## Kısa cevap

Session durumu sunucuda tutar, silersen oturum o an biter; JWT’yi sunucu aramadan doğrular ama süresi dolmadan iptal etmek zordur. ==Kendi SPA’m için HttpOnly session cookie ya da BFF seçerim.== JWT’yi servisler arasında, mobilde ve üçüncü taraf API’lerde kullanırım.

## Cevap

### İki yaklaşım

| | Session | JWT access token |
|---|---|---|
| Durum | Sunucuda (Redis, DB) | Token’ın içinde |
| Tarayıcı ne taşır? | Rastgele session id | İmzalı claim’ler |
| Doğrulama | Her istekte arama | İmza ve claim kontrolü |
| İptal | Kaydı sil, anında | `exp`’e kadar zor |
| Rol değişimi | Hemen görünür | Yeni token’da görünür |

Stateless endpoint her isteği kendi başına cevaplar, sunucuda önceki istekten iz yoktur:

![Stateless endpoint örneği](img/31-be-stateless.gif)

Stateful endpoint oturumda duran veriyi okur. Birden çok sunucu varsa bu veri ortak bir depoda (örneğin Spring Session + Redis) olmalıdır:

![HttpSession kullanan stateful endpoint](img/32-be-stateful.gif)

### Refresh token

1. Access token kısa yaşar (5-15 dakika).
2. Uzun ömürlü refresh token yalnızca `/auth/refresh`’e gider. Sunucuda hash’i saklanır.
3. Her kullanımda yenisi verilir (**rotation**). ==Eski refresh token yeniden gelirse biri çalmış demektir, o oturum ailesinin tamamını iptal et.==

**Her yerden çıkış:** Kullanıcının bütün refresh token’larını iptal et, access token’lar dakikalar içinde ölür. Anında etki gerekiyorsa token’a `tokenVersion` koy, API’de cache’teki değerle karşılaştır. Session kullanıyorsan kullanıcının kayıtlarını silmen yeter.

### Tarayıcıda saklama

- **localStorage / sessionStorage:** Sayfadaki her script okur. Tek XSS token’ı dışarı taşır, saldırgan başka yerden kullanır.
- **HttpOnly, Secure, SameSite cookie:** JavaScript okuyamaz. XSS o sayfada istek atabilir ama token’ı götüremez. CSRF koruması gerekir.
- **Bellek + refresh cookie:** Access token değişkende durur, yenilemede kaybolur, cookie ile geri alınır.
- **BFF (Backend for Frontend):** OAuth token’ları sunucuda kalır, tarayıcı yalnızca session cookie görür.

```text
Set-Cookie: __Host-sid=8f2c...; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=28800
```

### OAuth2 ve OpenID Connect nerede?

Bunlar session ya da JWT’nin rakibi değil. OAuth2 bir uygulamaya kullanıcının kaynağına **sınırlı erişim** verir. OpenID Connect üstüne **kimlik** ekler, “Google ile giriş” budur. Giriş bitince uygulaman yine kendi oturumunu açar. Tarayıcı akışı Authorization Code + PKCE, servisten servise akış Client Credentials’tır. Kimlik sunucusunu kendin yazmak yerine Keycloak, Auth0, Cognito ya da Spring Authorization Server kullanmak olağan karardır.

### Unutulmayanlar

Girişte session id’yi yenile (session fixation’ı önler). Boşta kalma ve mutlak süre sınırı koy. Parola değiştirme gibi hassas işlemde yeniden doğrulama iste.

## Aklında kalsın

- Session: anında iptal. JWT: aramasız doğrulama, zor iptal.
- Kısa access token + dönen, sunucuda izlenen refresh token.
- `localStorage` XSS’e, cookie CSRF’e karşı önlem ister.
- Tek domain’li web uygulamasında session çoğu zaman daha basittir.

## Tuzaklar

- “JWT daha güvenli” demek. Farklı ödünleşimdir, daha güvenli değildir.
- İptal planı olmadan 30 günlük JWT vermek.
- `aud`, `iss`, `exp` ve algoritma kontrolünü atlamak.

## Devamı sorulabilir

- API, SPA’dan farklı bir domain’deyse oturum nasıl çalışır?
- Mobil uygulamada refresh token’ı nerede saklarsın?
