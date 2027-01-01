---
id: be-authn-authz-sessions-jwt
baslik: Web uygulaması için session mı JWT mi seçersin? Çıkış ve iptali nasıl yaparsın?
soru_en: Explain authentication vs authorization. Would you use server-side sessions or JWTs, and how do you handle logout and revocation?
konu: backend
zorluk: orta
onem: sart
tur: karsilastirma
dakika: 7
etiketler: ["auth","jwt","session","cookie","guvenlik"]
kaynaklar: ["ios:be-authn-authz-sessions-jwt"]
ilgili: ["be-nest-request-lifecycle","be-api-redis"]
sahip: w5
---
## Soru

Authentication ile authorization arasındaki fark nedir? Bir web uygulaması ve onun API’si için sunucu taraflı session mı, JWT mi kullanırsın? Çıkış yapma ve token iptali nasıl çalışır?

## İpuçları

1. Biri “sen kimsin”, diğeri “bunu yapabilir misin” sorusunu cevaplar.
2. Oturum bilgisi nerede duruyor: sunucuda mı, token’ın içinde mi? Kullanıcıyı şu an atmak istersen ne yaparsın?
3. Token’ı `localStorage`’a koyarsan sayfadaki bir XSS açığı onu okuyabilir mi?
4. JWT’de iptal zordur. Kısa ömürlü access token ile sunucuda saklanan refresh token’ı birlikte düşün.

## Kısa cevap

Authentication kim olduğunu, authorization neye izinli olduğunu belirler. Kendi web uygulamam için `HttpOnly` cookie içinde session id kullanırım, çünkü iptal etmek tek kayıt silmektir. Mobil ve dış API istemcilerinde kısa ömürlü JWT ile her kullanımda yenilenen refresh token seçerim.

## Cevap

### İki ayrı soru

- **Authentication:** Şifre, OIDC ya da passkey ile kimliği kanıtlar. Oturum başında olur.
- **Authorization:** Rol, sahiplik ya da kurala göre izin verir. ==Her korumalı işlemde, veriye yakın yerde kontrol edilir.==

“Giriş yapmış” olmak `GET /orders/42` için yetmez. 42 numaralı sipariş bu kullanıcıya mı ait?

### Karşılaştırma

| | Sunucu session’ı | JWT |
|---|---|---|
| İstemcide ne var | Anlamsız bir id | İmzalı bilgiler: `sub`, `exp`, roller |
| Doğrulama | Redis ya da veritabanı okuması | İmza kontrolü, depo gerekmez |
| İptal | Kaydı sil, anında biter | `exp` gelene kadar geçerli |
| Rol değişikliği | Hemen etkili | Yeni token’a kadar eski |
| İyi olduğu yer | Kendi web uygulaman | Servisler arası, mobil, birden çok API |

JWT genelde yalnızca **imzalıdır**, şifreli değildir. İçini herkes okuyabilir, gizli bilgi koyma.

### Session kurulumu

```text
Set-Cookie: sid=Zk3...; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=1209600
```

`HttpOnly`, JavaScript’in cookie’yi okumasını engeller. XSS yine kullanıcı adına istek atabilir, ama oturumu çalıp götüremez. Cookie otomatik gittiği için CSRF önlemi gerekir: `SameSite`, `Origin` kontrolü, gerekirse CSRF token’ı.

Girişten sonra session id’yi yenile. Yoksa saldırgan önceden bildiği id’yi kurbana kullandırabilir (session fixation).

### JWT kurulumu

```ts
import { jwtVerify } from 'jose'

const { payload } = await jwtVerify(token, publicKey, {
  algorithms: ['ES256'],           // token'ın söylediği algoritmaya güvenme
  issuer: 'https://auth.example.com',
  audience: 'orders-api',
})
```

Access token 5-15 dakika yaşasın. Refresh token sunucuda saklansın ve her kullanımda yenisiyle değişsin. ==Eski refresh token tekrar gelirse çalınmış olabilir, o girişe ait bütün token’ları iptal et.==

### Çıkış

- **Session:** Sunucudaki kaydı sil, cookie’yi temizle.
- **JWT:** Refresh token’ı iptal et, istemcideki token’ı sil. Access token süresi dolana kadar çalışır.
- Hemen iptal şartsa `jti` listesini Redis’te tut. Bu durumda her istekte yine depo okursun, yani durumsuz olmanın kazancı gider.

Şifreleri argon2id ya da bcrypt ile hash’le.

## Aklında kalsın

- Authentication kimlik, authorization izindir.
- Kendi web uygulaman için varsayılan: `HttpOnly` cookie ve session.
- JWT’de iptal zordur, ömrü kısa tut.
- JWT doğrularken algoritma, `exp`, `iss` ve `aud` kontrol edilir.

## Tuzaklar

- JWT’nin şifreli olduğunu söylemek.
- İptal konusunu anmadan “JWT daha ölçeklenebilir” demek.
- Token’ı `localStorage`’da tutmak.

## Devamı sorulabilir

- OAuth 2.0 authorization code ve PKCE nasıl çalışır?
- NestJS’te rol tabanlı yetkiyi nasıl kurarsın?
