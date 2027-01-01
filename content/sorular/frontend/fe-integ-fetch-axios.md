---
id: fe-integ-fetch-axios
baslik: fetch 404’te hata fırlatır mı? axios’tan farkı nedir?
soru_en: Does fetch reject on a 404? Compare fetch and axios, and show how you handle cancellation, timeouts and interceptors.
konu: frontend
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 6
etiketler: ["fetch","axios","abortcontroller","http"]
kaynaklar: ["sbe:fe-integ-fetch-axios"]
ilgili: ["fe-integ-api-layer","sec-cors","js-promise-combinators","be-api-retry-timeout"]
sahip: w3
---
## Soru

Bu kod 404 gelince ne yapar? fetch ile axios farkını anlat. İptal, zaman aşımı ve token eklemeyi tek yerde toplayan küçük bir sarmalayıcı yaz.

```js
try {
  const res = await fetch('/api/orders/999')
  setOrder(await res.json())
} catch {
  setError('Sipariş bulunamadı')
}
```

## İpuçları

1. Sunucu 404 ile cevap verdi. Ağ açısından istek başarısız mı?
2. Kullanıcı hızlı yazarken eski arama cevabı sonra gelirse hangisi ekranda kalır?
3. İptal sinyali ile zaman aşımı sinyalini aynı isteğe nasıl verirsin?

## Kısa cevap

Hata fırlatmaz, 404 gövdesini sipariş sanıp state’e yazar. ==`fetch` yalnızca cevap alamazsa reject eder; `res.ok` kontrolü senin işindir.== axios 2xx dışında hata fırlatır, interceptor ve yükleme ilerlemesi hazır gelir; küçük bir sarmalayıcı çoğu projede yeter.

## Cevap

### Fark

| | `fetch` | axios |
|---|---|---|
| 4xx, 5xx | Çözülür, `ok: false` | Reject |
| JSON | `res.json()` elle | Kendiliğinden |
| Zaman aşımı | `AbortSignal.timeout()` | `timeout` |
| İptal | `AbortController` | `AbortController` |
| Interceptor | Sarmalayıcı yazarsın | Hazır |
| Yükleme ilerlemesi | Olay yok | `onUploadProgress` |
| Boyut | 0 | Ek bağımlılık |

`fetch` ağ kopunca, CORS engellenince ve iptalde reject eder.

### Sarmalayıcı

```ts
type Options = RequestInit & { json?: unknown; timeoutMs?: number }

export async function http<T>(path: string, options: Options = {}): Promise<T> {
  const { json, timeoutMs = 10_000, signal, ...init } = options
  const headers = new Headers(init.headers)
  if (json !== undefined) headers.set('Content-Type', 'application/json')

  const timeout = AbortSignal.timeout(timeoutMs)
  const res = await fetch(`/api${path}`, {
    ...init,
    headers,
    body: json === undefined ? init.body : JSON.stringify(json),
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  })

  if (!res.ok) throw await toApiError(res) // gövdeyi tek hata tipine çevirir
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T)
}
```

`Content-Type`’ı her isteğe sabit yazma. `FormData` gönderirken tarayıcının eklediği `boundary` bilgisini bozar, yükleme çalışmaz.

### İptal ve yarış

```tsx
useEffect(() => {
  const ctrl = new AbortController()
  http<City[]>(`/cities?q=${encodeURIComponent(query)}`, { signal: ctrl.signal })
    .then(setCities)
    .catch((e) => { if (!ctrl.signal.aborted) setError(e) })
  return () => ctrl.abort() // query değişince eskisini bırak
}, [query])
```

==İptal etmezsen “an” araması “ankara”dan sonra dönüp ekranı ezebilir.== TanStack Query `signal`’i `queryFn`’e kendisi verir.

Zaman aşımı `TimeoutError`, elle iptal `AbortError` adıyla gelir. Birinde kullanıcıya mesaj göster, öbüründe sus. İptal, sunucudaki işi geri almaz: POST tamamlanmış olabilir.

### Hangisi?

Yeni projede sarmalanmış `fetch` ile başlarım: bağımlılık yok, Next.js ve Service Worker ile aynı API. İlerleme çubuğu ya da hazır interceptor altyapısı varsa axios mantıklıdır.

## Aklında kalsın

- 404 reject değildir, `res.ok`’a bak.
- İptal yarış durumunu çözer.
- `AbortSignal.any` iptal ile zaman aşımını birleştirir.
- Hata biçimi tek yerde belirlenir.

## Tuzaklar

- `fetch`’e zaman aşımı koymamak. Kendi kısa bir sınırı yoktur.
- Sarmalayıcıda her hatayı otomatik tekrar denemek. POST iki kez işlenebilir.

## Devamı sorulabilir

- 401 gelince beş paralel istek varsa refresh’i nasıl bir kez yaparsın?
- Cookie’li istek başka origin’e neden gitmez?
