---
id: fe-integ-auth
baslik: Aynı anda on istek 401 alırsa refresh’i nasıl tek sefer yaparsın?
soru_en: How do you handle JWT authentication in the frontend: where does the token live, and how do you refresh it once when many requests get a 401 at the same time?
konu: frontend
zorluk: orta
onem: sart
tur: kod
dakika: 8
etiketler: ["jwt","authentication","axios","cookies","refresh-tokens"]
kaynaklar: ["sbe:fe-integ-auth"]
ilgili: ["sec-sessions-vs-jwt","be-sec-jwt","fe-web-storage","next-auth-data-access-layer"]
sahip: w3
---
## Soru

SPA’n kısa ömürlü access token kullanıyor. Token nerede durmalı? Süresi dolunca sayfadaki on istek aynı anda 401 alıyor. Refresh token her kullanımda değiştiği için on ayrı refresh isteği oturumu bozuyor. Bunu çözen kodu yaz.

## İpuçları

1. Token’ı okuyabilen her script onu çalabilir. Hangi saklama yerini JavaScript okuyamaz?
2. On istek aynı promise’i bekleyebilir mi?
3. Refresh’in kendisi 401 alırsa ne olmalı? Aynı istek sonsuza kadar denenmemeli.

## Kısa cevap

En güvenlisi token’ları HttpOnly cookie’de tutmak, JavaScript’in hiç görmemesidir. Access token’ı JS taşıyacaksa bellekte tutar, refresh token’ı HttpOnly cookie’de bırakırım. ==401’de tek bir refresh promise’i başlatır, bütün istekler onu bekler ve her istek yalnızca bir kez tekrarlanır.==

## Cevap

### Saklama

| Yer | XSS token’ı çalar mı? | CSRF önlemi gerekir mi? |
|---|---|---|
| `localStorage` | Evet | Hayır |
| Bellek (değişken) | Daha zor, sayfa açıkken mümkün | Hayır |
| HttpOnly cookie | Hayır | Evet |

JWT’nin payload’ı şifreli değildir, herkes okuyabilir. Frontend onu okuyup ad gösterebilir ama güvenlik kararını sunucu verir.

### Tek uçuşlu refresh

```ts
let accessToken: string | null = null // yalnızca bellekte
let refreshing: Promise<void> | null = null

async function refresh(): Promise<void> {
  const res = await fetch('/auth/refresh', { method: 'POST', credentials: 'include' })
  if (!res.ok) throw new SessionExpiredError()
  accessToken = (await res.json()).accessToken
}

const send = (path: string, init: RequestInit = {}) => {
  const headers = new Headers(init.headers)
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
  return fetch(path, { ...init, headers })
}

export async function api(path: string, init?: RequestInit): Promise<Response> {
  const usedToken = accessToken
  const res = await send(path, init)
  if (res.status !== 401) return res

  if (accessToken === usedToken) { // bu arada başkası yenilemediyse
    refreshing ??= refresh().finally(() => { refreshing = null })
    await refreshing
  }
  return send(path, init) // yalnızca bir kez daha
}
```

`??=` ilk 401’de promise’i başlatır, sonraki dokuz istek aynısını bekler. `usedToken` kontrolü geç gelen 401’in gereksiz ikinci bir refresh başlatmasını önler. Gövdesi stream olan istek ikinci kez gönderilemez, bu kod string ve `FormData` gövdeler içindir.

Axios’ta aynı fikir response interceptor’ına yazılır:

![Axios interceptor ile token ekleme ve refresh](img/fe-auth-interceptor.png)

Görseldeki `auth.refresh()` de tek promise paylaşmalı, `_retry` bayrağı ise döngüyü önler.

### Refresh başarısızsa

Kullanıcıyı giriş sayfasına gönder, geldiği adresi sakla, query cache’i temizle. Aynı tarayıcıdaki başka kullanıcı eski veriyi görmesin.

Birden çok sekme aynı cookie’yi paylaşır. Sekmeler arasında da tek refresh için Web Locks API kullanılabilir (`navigator.locks.request('refresh', refresh)`), ama kilidi alan sekme token’ın bu arada yenilenip yenilenmediğini denetlemeli.

### Route guard güvenlik değildir

==Guard yalnızca kullanıcıyı yanlış ekrana düşürmez, veriyi API korur.== Çıkışta da yalnızca istemciyi temizleme, sunucuda refresh token’ı iptal et.

## Aklında kalsın

- HttpOnly cookie token hırsızlığını, SameSite ve CSRF token sahte isteği önler.
- Tek refresh promise’i, istek başına tek tekrar.
- Refresh token sunucuda döner ve iptal edilebilir.
- Yetki kararı API’nindir.

## Tuzaklar

- Refresh isteğini de aynı interceptor’dan geçirmek. 401 alınca kendini çağırır.
- 403’te refresh denemek. Kimlik belli, yetki yok, yeni token değiştirmez.

## Devamı sorulabilir

- SSR’da ilk istekte token’ı nasıl taşırsın?
- Bir sekmede çıkış yapılınca öbür sekmeler bunu nasıl öğrenir?
