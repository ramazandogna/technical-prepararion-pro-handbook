---
id: sec-jwt-verification-bugs
baslik: Bu JWT middleware’i neden herkesi admin yapabilir?
soru_en: A pentest says any user can become admin. Find every security bug in this auth middleware and refresh endpoint, and fix the code.
konu: guvenlik
zorluk: orta
onem: sart
tur: hata-bul
dakika: 10
etiketler: ["jwt","express","refresh-tokens","authentication"]
kaynaklar: ["ios:sec-jwt-verification-bugs"]
ilgili: ["be-sec-jwt","sec-sessions-vs-jwt","sec-broken-access-control"]
sahip: w3
---
## Soru

Pentest raporu “herhangi bir kullanıcı admin olabiliyor” diyor. Auth middleware’ini ve refresh endpoint’ini incele. Bütün açıkları bul, en kötüsünün nasıl kullanılacağını açıkla, kodu düzelt.

```ts
import jwt from 'jsonwebtoken'
const SECRET = process.env.JWT_SECRET ?? 'dev-secret'

export function requireAuth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) return res.status(401).end()
  const payload = jwt.decode(token) as { sub: string; role: string }
  req.user = { id: payload.sub, role: payload.role }
  next()
}

app.post('/auth/refresh', (req, res) => {
  const payload = jwt.verify(req.body.refreshToken, SECRET) as { sub: string; role: string }
  const accessToken = jwt.sign({ sub: payload.sub, role: payload.role }, SECRET, { expiresIn: '30d' })
  res.json({ accessToken, refreshToken: req.body.refreshToken })
})
```

## İpuçları

1. `jwt.decode` ile `jwt.verify` aynı işi mi yapar?
2. Production’da `JWT_SECRET` tanımlı değilse ne olur? Refresh token’ı `Authorization` header’ında göndermeyi ne engelliyor?
3. Refresh token hiç değişiyor mu, sunucuda izleniyor mu? Yeni token’daki rol nereden geliyor?
4. `verify` + sabit algoritma + issuer + audience, ayrı token türleri, kısa ömür, saklanan ve dönen refresh token.

## Kısa cevap

Middleware `jwt.decode` kullanıyor. ==`decode` yalnızca base64 çözer, imzayı denetlemez; payload’a `role: admin` yazan herkes geçer.== `verify` ile algoritma, issuer ve audience’ı sabitler, refresh token’ı sunucuda saklayıp her kullanımda değiştiririm.

## Cevap

### En kötü açık

İmzanın hiç önemi yok. Saldırgan kendi yazdığı payload’ı gönderir:

```text
header    {"alg":"none"}
payload   {"sub":"1","role":"admin"}
signature (boş)
```

Sunucu bunu okur ve `req.user.role = 'admin'` yapar.

### Diğer hatalar

1. **Yedek secret:** Env değişkeni eksikse herkesin bildiği `dev-secret` ile imzalanır.
2. **Algoritma, issuer ve audience sabit değil:** Başka servis için üretilmiş token kabul edilebilir.
3. **Token karışıklığı:** Access ve refresh aynı secret ve aynı biçimde, biri öbürünün yerine geçer.
4. **Refresh token değişmiyor, izlenmiyor:** Çalınan token iptal edilemez. Üstelik `expiresIn` yoksa hiç ölmez.
5. **30 günlük access token:** Refresh mekanizmasını anlamsız kılar.
6. **Eski rol:** Yeni token rolü eskisinden kopyalıyor, yetkisi alınan admin admin kalıyor.
7. **Bozuk token çökertiyor:** `decode` `null` dönünce 401 yerine 500 çıkar.

### Middleware

```ts
const SECRET = process.env.JWT_SECRET
if (!SECRET || SECRET.length < 32) throw new Error('JWT_SECRET eksik ya da kısa') // açılışta dur

const ISSUER = 'https://api.example.com'
const VERIFY: jwt.VerifyOptions = { algorithms: ['HS256'], issuer: ISSUER, audience: 'api' }

export function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ')
  if (scheme !== 'Bearer' || !token) return res.status(401).end()
  try {
    const p = jwt.verify(token, SECRET, VERIFY) as jwt.JwtPayload
    if (p.typ !== 'access') return res.status(401).end()
    req.user = { id: p.sub, role: p.role }
  } catch {
    return res.status(401).end() // süresi geçmiş, imza ya da claim yanlış
  }
  next()
}
```

`next()` bilerek `try` dışında. İçeride olsaydı sonraki handler’ın hatası da 401’e dönüşebilirdi.

### Refresh

```ts
app.post('/auth/refresh', async (req, res) => {
  const stored = await refreshTokens.find(sha256(req.cookies.refresh ?? ''))
  if (!stored || stored.revoked || stored.expiresAt < new Date()) return res.status(401).end()

  // used_at IS NULL koşullu UPDATE: iki eşzamanlı istekten yalnızca biri true alır
  const firstUse = await refreshTokens.markUsedOnce(stored.id)
  if (!firstUse) {
    await refreshTokens.revokeFamily(stored.familyId) // yeniden kullanım = çalınmış olabilir
    return res.status(401).end()
  }

  const user = await users.findById(stored.userId) // güncel rol, kapatılmış hesap kontrolü
  if (!user || user.disabled) return res.status(401).end()

  const accessToken = jwt.sign({ typ: 'access', role: user.role }, SECRET, {
    algorithm: 'HS256', subject: user.id, issuer: ISSUER, audience: 'api', expiresIn: '10m',
  })
  const refresh = await refreshTokens.issue(user.id, stored.familyId) // rastgele, hash'i saklanır
  res.cookie('refresh', refresh, { httpOnly: true, secure: true, sameSite: 'strict', path: '/auth/refresh' })
  res.json({ accessToken })
})
```

==Refresh token’ın JWT olması gerekmez==, sunucu zaten kaydına bakıyor. Rastgele uzun bir değer yeterli.

## Aklında kalsın

- `decode` doğrulama değildir.
- Secret yoksa uygulama açılmasın.
- Algoritma, issuer, audience ve token türünü denetle.
- Refresh: rastgele, hash’li, tek kullanımlık, iptal edilebilir.

## Tuzaklar

- Yalnızca `exp`’e bakıp gerisine güvenmek.
- Rolü token’da tutup hiç yenilememek.
- Aynı anda iki sekmeden gelen refresh’i hırsızlık saymak. İstemcide tek uçuş ya da sunucuda kısa bir tolerans gerekir.

## Devamı sorulabilir

- HS256’dan asimetrik imzaya ne zaman geçersin?
- Tek bir access token’ı hemen iptal etmen gerekse ne yaparsın?
