---
id: sec-csrf-samesite
baslik: CSRF neden çalışır, SameSite cookie tek başına yeter mi?
soru_en: What is CSRF, why does it work, and how do you prevent it today? Does SameSite replace CSRF tokens, and does a JWT in a header need CSRF protection?
konu: guvenlik
zorluk: orta
onem: sart
tur: kavram
dakika: 6
etiketler: ["csrf","cookies","samesite","sessions"]
kaynaklar: ["ios:sec-csrf-samesite","sbe:fe-browser-csrf"]
ilgili: ["sec-cors","sec-sessions-vs-jwt","be-sec-csrf-cors-xss"]
sahip: w3
---
## Soru

CSRF nedir, neden çalışır? `SameSite` cookie kullanıyorsan CSRF token’a hâlâ gerek var mı? `Authorization` header’ında taşınan JWT için CSRF koruması gerekir mi?

## İpuçları

1. Tarayıcı, isteği hangi site başlatırsa başlatsın hedef sitenin cookie’sini ekleyebilir.
2. `SameSite` üç değer alır. Linke tıklayıp gelen kullanıcıda `Strict` ile `Lax` nasıl ayrışır?
3. Site ile origin aynı şey değil. `blog.example.com` ile `app.example.com` hangisinde aynı?
4. Katmanları say: `SameSite`, token ya da `Origin` kontrolü, GET’te yan etki olmaması.

## Kısa cevap

Başka bir site, kullanıcının tarayıcısına senin sitene istek attırır ve ==tarayıcı cookie’yi kendisi eklediği için istek yetkili görünür.== `SameSite=Lax` güçlü bir taban sağlar ama alt domain’leri ve GET’i kapsamaz; token ya da `Origin` kontrolü de eklerim. Header’daki token’ı tarayıcı kendiliğinden eklemez, orada CSRF olmaz.

## Cevap

### Saldırı

Kurban `bank.com`’da oturum açmış. Kötü niyetli sayfada gizli bir form var:

```html
<form action="https://bank.com/transfer" method="post">
  <input type="hidden" name="to" value="saldirgan">
  <input type="hidden" name="amount" value="1000">
</form>
<script>document.forms[0].submit()</script>
```

Saldırgan cevabı okuyamaz ama transfer gerçekleşir. Üç koşul gerekir: cookie ile giriş, durum değiştiren bir endpoint ve saldırganın tahmin edemeyeceği bir parametrenin olmaması.

### SameSite değerleri

| Değer | Başka siteden gelince |
|---|---|
| `Strict` | Hiç gönderilmez. Linkle gelen kullanıcı çıkış yapmış görünür. |
| `Lax` | Yalnızca üst düzey GET gezinmesinde gönderilir. Form POST, iframe ve fetch’te gönderilmez. |
| `None; Secure` | Her zaman gönderilir. Gömülü widget için gerekir, token şarttır. |

==`SameSite`’ı her cookie’de açıkça yaz.== Belirtilmeyince `Lax` sayma davranışı Chromium tarayıcılarında var, Firefox ve Safari’de varsayılan değil. Chromium da bu örtük `Lax`’ta ilk iki dakika POST’a izin verir.

### Neden tek başına yetmez?

- **Same-site, same-origin değildir.** `blog.example.com` ele geçirilirse `app.example.com`’a attığı istek aynı site sayılır, cookie gider.
- `Lax` GET’e izin verir. `GET /hesap/sil` gibi bir endpoint açıkta kalır.

### Katmanlar

1. `SameSite=Lax` ya da `Strict`.
2. **CSRF token:** Oturuma bağlı rastgele değer, form alanında ya da header’da gelir, sunucu karşılaştırır. Durum tutmuyorsan oturuma HMAC ile bağlanmış double-submit cookie kullan. İmzasız double-submit, alt domain’den cookie yazabilen saldırgana karşı zayıftır.
3. **`Sec-Fetch-Site` ve `Origin` kontrolü:**

```ts
const SAFE = new Set(['GET', 'HEAD', 'OPTIONS'])

export function csrfGuard(req, res, next) {
  if (SAFE.has(req.method)) return next()
  const site = req.get('Sec-Fetch-Site')
  if (site) return site === 'same-origin' ? next() : res.status(403).end()
  // eski tarayıcı: Origin'e bak
  return req.get('Origin') === 'https://app.example.com' ? next() : res.status(403).end()
}
```

4. GET hiçbir zaman durum değiştirmesin.

Önce framework’ünün hazır korumasını kullan. Spring Security’de CSRF varsayılan olarak açıktır, 7. sürümde SPA için `csrf.spa()` ayarı vardır.

### JWT’de durum

- `Authorization: Bearer` header’ında: tarayıcı eklemez, CSRF olmaz. Token `localStorage`’daysa bu kez XSS ile çalınabilir.
- Cookie içinde: session cookie’sinden farkı kalmaz, CSRF koruması gerekir.

==HttpOnly cookie XSS ile token çalınmasına, SameSite ve token CSRF’e karşıdır; iki ayrı tehdit.==

## Aklında kalsın

- CSRF otomatik eklenen kimlik bilgisini kullanır.
- `SameSite`’ı açıkça yaz, tarayıcı varsayılanına güvenme.
- Alt domain aynı site sayılır.
- Header token’ı CSRF’e kapalı, JS’in okuyabildiği yerdeyse XSS’e açıktır.

## Tuzaklar

- “CORS, CSRF’i engeller” demek. Basit form POST’u preflight olmadan gider.
- Cookie’deki JWT’yi CSRF’e karşı güvenli saymak.

## Devamı sorulabilir

- Login formunu login CSRF’e karşı nasıl korursun?
- Başka domain’e gömülen bir widget’ta oturumu nasıl yönetirsin?
