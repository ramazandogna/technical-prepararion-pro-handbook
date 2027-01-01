---
id: sec-oauth-oidc
baslik: “Google ile giriş” arkada nasıl çalışır: OAuth2, OIDC ve PKCE
soru_en: Explain the difference between OAuth 2.0 and OpenID Connect, and walk through the Authorization Code flow with PKCE. Why is the implicit flow discouraged?
konu: guvenlik
zorluk: zor
onem: iyi
tur: kavram
dakika: 7
etiketler: ["oauth2","oidc","pkce","sso"]
kaynaklar: ["ios:sec-oauth-oidc"]
ilgili: ["sec-sessions-vs-jwt","be-sec-jwt","sec-csrf-samesite"]
sahip: w3
---
## Soru

Uygulamana “Google ile giriş” ekliyorsun. OAuth 2.0 ile OpenID Connect farkı nedir? Authorization Code + PKCE akışını adım adım anlat. Implicit flow neden artık önerilmiyor?

## İpuçları

1. Biri “bu uygulama takvimimi okuyabilsin” der, öbürü “bu kişi kim” sorusunu cevaplar. Hangi token hangisinin?
2. Tarayıcıya token değil, kısa ömürlü bir kod döner. Kodu kim, neyle değiştirir?
3. `state`, `nonce` ve `code_verifier` ayrı saldırıları önler. Hangisi hangisini?
4. Kod dönünce ID token’da imza, `iss`, `aud`, `exp` ve `nonce` denetlenir. Sonra kendi oturumunu açarsın.

## Kısa cevap

OAuth 2.0 yetki devridir ve access token verir; OpenID Connect üstüne kimlik ekler ve ID token verir. ==Tarayıcıya yalnızca tek kullanımlık kod gelir, kodu token’a backend çevirir ve PKCE bu kodu akışı başlatan istemciye bağlar.== Implicit flow token’ı URL’de taşıdığı için bırakıldı.

## Cevap

### OAuth 2.0 ve OIDC

- **OAuth 2.0:** “Bu uygulama benim adıma şu API’yi çağırabilsin.” Çıktısı access token. Kullanıcının kim olduğunu tanımlamaz.
- **OIDC:** OAuth’un üstünde kimlik katmanı. `openid` scope’u ile imzalı bir **ID token** (`iss`, `sub`, `aud`, `exp`, `nonce`) gelir.

### Akış

```text
1 Tarayıcı -> Uygulama   : /login
2 Uygulama               : state, nonce, code_verifier üret, oturuma yaz
3 Uygulama -> Tarayıcı   : Google'a yönlendir (code_challenge = SHA256(verifier))
4 Kullanıcı Google'da giriş yapar, onay verir
5 Google   -> Tarayıcı   : /callback?code=...&state=...
6 Uygulama               : state eşleşiyor mu?
7 Uygulama -> Google     : code + code_verifier + client_secret
8 Google   -> Uygulama   : id_token, access_token
9 Uygulama               : id_token'ı doğrula, kendi session'ını aç
```

### Hangi değer neyi önler?

| Değer | Önlediği |
|---|---|
| `state` | Saldırganın kendi kodunu senin callback’ine sokması (login CSRF) |
| `code_verifier` (PKCE) | Ele geçirilen kodun başka yerde kullanılması |
| `nonce` | Eski bir ID token’ın yeniden sunulması |

PKCE yalnızca mobil ve SPA için değil, sunucusu olan istemciler için de önerilir.

### Kod

```ts
import * as client from 'openid-client'

const config = await client.discovery(
  new URL('https://accounts.google.com'), process.env.GOOGLE_ID!, process.env.GOOGLE_SECRET!,
)

app.get('/login', async (req, res) => {
  const verifier = client.randomPKCECodeVerifier()
  const state = client.randomState()
  const nonce = client.randomNonce()
  req.session.oidc = { verifier, state, nonce }

  res.redirect(client.buildAuthorizationUrl(config, {
    redirect_uri: 'https://app.example.com/callback',
    scope: 'openid email profile',
    code_challenge: await client.calculatePKCECodeChallenge(verifier),
    code_challenge_method: 'S256',
    state, nonce,
  }).href)
})

app.get('/callback', async (req, res) => {
  const { verifier, state, nonce } = req.session.oidc
  const tokens = await client.authorizationCodeGrant(config, new URL(req.originalUrl, 'https://app.example.com'), {
    pkceCodeVerifier: verifier, expectedState: state, expectedNonce: nonce,
  })
  const claims = tokens.claims()!
  const user = await users.findOrCreate({ issuer: claims.iss, subject: claims.sub })
  await startSession(req, user.id) // session id yenilenir
  res.redirect('/')
})
```

==Kullanıcıyı e-postayla değil `(iss, sub)` ikilisiyle eşle.== E-posta değişebilir, doğrulanmamış da olabilir. Mevcut hesaba bağlayacaksan `email_verified` alanını denetle.

### Implicit flow neden bırakıldı?

Token URL parçasında dönüyordu: tarayıcı geçmişine ve sayfadaki script’lere açıktı, kodu değiştirme adımı olmadığı için istemciye bağlanamıyordu. OAuth güvenlik rehberi RFC 9700 kullanılmamasını söyler. OAuth 2.1 taslağı akışı içermez ve PKCE’yi zorunlu kılar.

## Aklında kalsın

- OAuth yetki, OIDC kimlik.
- Kod tarayıcıdan, token backend’den geçer.
- `redirect_uri` tam eşleşmeli kayıtlı olmalı.
- Giriş bitince kendi session’ını aç.

## Tuzaklar

- Access token’ı kimlik kanıtı saymak.
- Doğrulanmamış e-postayla hesap birleştirmek. Hesap ele geçirilebilir.
- Akışı kütüphanesiz, elle yazmak.

## Devamı sorulabilir

- Kurumsal müşteri SAML ya da OIDC ile SSO isterse ne değişir?
- Sağlayıcıdan çıkış yapılınca senin oturumun ne olur?
