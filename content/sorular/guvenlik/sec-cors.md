---
id: sec-cors
baslik: CORS neyi korur, neyi korumaz? Gelen origin’i aynen yansıtmak neden açık?
soru_en: Your API echoes any Origin into Access-Control-Allow-Origin and allows credentials. Which of these statements are correct, and how do you fix it?
konu: guvenlik
zorluk: orta
onem: sart
tur: kavram
dakika: 5
etiketler: ["cors","same-origin-policy","preflight","cookies"]
kaynaklar: ["ios:sec-cors","sbe:fe-browser-cors"]
ilgili: ["sec-csrf-samesite","be-sec-csrf-cors-xss","fe-integ-fetch-axios"]
sahip: w3
---
## Soru

`api.example.com`, gelen `Origin` değerini aynen `Access-Control-Allow-Origin` header’ına yazıyor ve `Access-Control-Allow-Credentials: true` dönüyor. Hangileri doğru?

- **A.** Herhangi bir site, kullanıcının cookie’siyle istek atıp cevabı okuyabilir.
- **B.** CORS sunucu tarafında bir güvenlik duvarıdır, header yoksa istek sunucuya ulaşmaz.
- **C.** Çözüm, güvenilen origin’lerin tam eşleşmeli listesi ve `Vary: Origin`.
- **D.** Her cross-origin istek önce preflight atar, bu yüzden CORS CSRF’i de önler.

Preflight’ın ne zaman gönderildiğini ve CORS hatasını nasıl çözeceğini de anlat.

## İpuçları

1. Kuralı kim uygular: tarayıcı mı, sunucu mu? İstek her durumda sunucuya gidiyor mu?
2. `*` ile credentials birlikte kullanılamaz. Origin’i yansıtmak bu yasağı nasıl dolanıyor?
3. Sıradan bir HTML formu cross-origin POST atabilir. Bunun için preflight var mı?

## Kısa cevap

A ve C doğru. ==CORS, tarayıcının cevabı JavaScript’e verip vermeyeceğini belirler; sunucuya gelen isteği engellemez.== Her origin’i credentials ile yansıtmak, giriş yapmış kullanıcının verisini bütün sitelere açar.

## Cevap

### Same-Origin Policy ve CORS

Origin = şema + host + port. Same-Origin Policy, bir origin’deki kodun başka origin’den gelen cevabı okumasını engeller. CORS, sunucunun “bu origin okuyabilir” diyerek bu kuralı gevşetmesidir.

- Kuralı tarayıcı uygular. curl, Postman ve başka sunucular CORS’a bakmaz.
- Bu yüzden CORS kimlik doğrulama ya da yetki kontrolü yerine geçmez. ==Sunucuyu değil, tarayıcıdaki kullanıcının verisini korur.==

### Preflight ne zaman gider?

Basit istek doğrudan gider: GET, HEAD ya da POST; content-type `text/plain`, `multipart/form-data` veya `application/x-www-form-urlencoded`; özel header yok.

Bunun dışında tarayıcı önce izin sorar:

```text
OPTIONS /orders HTTP/1.1
Origin: https://app.example.com
Access-Control-Request-Method: PUT
Access-Control-Request-Headers: authorization, content-type

HTTP/1.1 204 No Content
Access-Control-Allow-Origin: https://app.example.com
Access-Control-Allow-Methods: GET, POST, PUT, DELETE
Access-Control-Allow-Headers: authorization, content-type
Access-Control-Allow-Credentials: true
Access-Control-Max-Age: 600
Vary: Origin
```

PUT, PATCH, DELETE, `application/json` gövdesi ya da `Authorization` header’ı preflight tetikler.

### Yanlış seçenekler

- **B:** Basit istek sunucuya ulaşır ve çalışır. Yalnızca cevabın okunması engellenir.
- **D:** Form POST’u preflight atmaz. CSRF için ayrı savunma gerekir.

### Güvenli ayar

```ts
import cors from 'cors'

const allowed = new Set(['https://app.example.com', 'https://admin.example.com'])

app.use(cors({
  origin: (origin, cb) => cb(null, !origin || allowed.has(origin)),
  credentials: true,
}))
```

- Tam eşleşme kullan. `endsWith('example.com')` kontrolü `evilexample.com`’u da kabul eder.
- `null` origin’ine credentials ile izin verme. Sandbox’lı iframe `null` gönderir.
- `Vary: Origin` olmadan CDN, bir origin’e verilen cevabı başkasına sunabilir.
- İstemcide cookie gitmesi için `fetch(url, { credentials: 'include' })` gerekir.

### Konsolda CORS hatası gördün

Sunucuda doğru origin’i ekle. Geliştirmede dev proxy yeterlidir, tarayıcı tek origin görür:

```ts
// vite.config.ts
export default defineConfig({
  server: { proxy: { '/api': { target: 'http://localhost:8080', changeOrigin: true } } },
})
```

Sunucu 500 dönerken CORS header’ı eklemiyorsa konsolda yine CORS hatası görünür. Önce Network sekmesinde gerçek status koduna bak.

## Aklında kalsın

- CORS okumayı yönetir, göndermeyi değil.
- Credentials varsa origin listesi açık ve tam eşleşmeli olur.
- Basit istek preflight atmaz, CORS CSRF savunması değildir.
- Dinamik origin dönüyorsan `Vary: Origin` ekle.

## Tuzaklar

- Hatayı susturmak için `*` ya da yansıtma kullanmak.
- `mode: 'no-cors'` ile çözdüğünü sanmak. Cevap opaque olur, kod gövdeyi okuyamaz.

## Devamı sorulabilir

- `Content-Type: application/json` neden preflight tetikler?
- `Access-Control-Max-Age` ne işe yarar?
