---
id: js-mc-fetch-retry-timeout
baslik: Zaman aşımı, tekrar deneme ve iptal destekli bir fetch sarmalayıcısı yazar mısın?
soru_en: Write fetchWithRetry with a per-attempt timeout, exponential backoff with jitter, and caller cancellation.
konu: javascript
zorluk: zor
onem: sart
tur: kod
dakika: 20
etiketler: ["fetch","retry","abortsignal","backoff","idempotency"]
kaynaklar: ["ios:js-mc-fetch-retry-timeout"]
ilgili: ["js-promise-combinators","js-debounce-throttle-race","js-promise-pool","fe-js-errors"]
sahip: w2
---
## Soru

`fetchWithRetry(url, init, options)` yaz:

- Her denemenin **kendi** zaman aşımı olsun.
- Ağ hatası, zaman aşımı, 408, 429 ve geçici 5xx yanıtları tekrar denensin. Diğer 4xx yanıtları denenmesin.
- Bekleme süresi üstel artsın, rastgele dağılsın ve `Retry-After` başlığına uysun.
- Çağıran, denemeler arası bekleme dahil her an iptal edebilsin.

## İpuçları

1. Hataları ikiye ayır: tekrar denemeye değer olanlar ve kesin olanlar.
2. Zaman aşımı ile kullanıcının iptali iki ayrı sinyal. Tek `fetch` ikisini birden nasıl dinler?
3. Bekleme `base * 2 ** attempt` ile büyür, üst sınırı ve rastgele payı olur. Bekleme de iptal sinyalini dinlemeli.
4. Her turda `AbortSignal.any([signal, AbortSignal.timeout(ms)])` kur. `catch` içinde önce `signal.aborted` değerine bak, sonra deneme hakkına.

## Kısa cevap

Döngüde her deneme için çağıranın sinyalini yeni bir `AbortSignal.timeout` ile birleştiririm. Geçici hatalarda rastgele ve sınırlı bir süre bekleyip tekrar denerim. ==Çağıran iptal ettiyse hiçbir koşulda tekrar denemem.==

## Cevap

### Kod

```ts
type RetryOptions = {
  retries?: number // ilk denemeden sonraki ek denemeler
  timeoutMs?: number // deneme başına
  baseDelayMs?: number
  maxDelayMs?: number
  signal?: AbortSignal // çağıranın iptali
}

const RETRYABLE = new Set([408, 429, 500, 502, 503, 504])

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason)
    const onAbort = () => {
      clearTimeout(id)
      reject(signal!.reason)
    }
    const id = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

async function fetchWithRetry(
  url: string,
  init: RequestInit = {},
  { retries = 3, timeoutMs = 5000, baseDelayMs = 300, maxDelayMs = 5000, signal }: RetryOptions = {},
): Promise<Response> {
  const backoff = (attempt: number) =>
    Math.random() * Math.min(maxDelayMs, baseDelayMs * 2 ** attempt)

  for (let attempt = 0; ; attempt++) {
    const timeout = AbortSignal.timeout(timeoutMs)
    const combined = signal ? AbortSignal.any([signal, timeout]) : timeout
    let delay = backoff(attempt)

    try {
      const res = await fetch(url, { ...init, signal: combined })
      if (res.ok || !RETRYABLE.has(res.status) || attempt >= retries) return res

      const retryAfterMs = Number(res.headers.get('retry-after')) * 1000
      if (retryAfterMs > maxDelayMs) return res // sunucu uzun bekle diyor, kararı çağıran versin
      if (retryAfterMs > 0) delay = retryAfterMs
      await res.body?.cancel() // bağlantıyı boşa çıkar
    } catch (err) {
      if (signal?.aborted || attempt >= retries) throw err
    }
    await sleep(delay, signal)
  }
}
```

### Kullanım

```ts
const controller = new AbortController()

const res = await fetchWithRetry('/api/report', {}, { signal: controller.signal, retries: 2 })
if (!res.ok) throw new Error(`HTTP ${res.status}`)
// bileşen kapanırken: controller.abort()
```

`fetch` 500 yanıtında reject olmaz. Bu fonksiyon da son yanıtı döndürür, `res.ok` kontrolü çağırana kalır.

### Tasarım kararları

- **Jitter:** sunucu düzeldiğinde binlerce istemci aynı anda yüklenmesin diye süre 0 ile üst sınır arasında rastgele seçilir.
- **Zaman aşımı mı, iptal mi?** Zaman aşımı `TimeoutError` verir ve tekrar denenir. Kullanıcı iptali kesindir. Ayıran kontrol `signal.aborted` değeridir.
- **`Retry-After`:** bu başlık saniye ya da tarih olabilir. Kod saniyeyi okur, tarih gelirse `NaN` çıkar ve normal bekleme kullanılır.
- **Gövde:** zaman aşımı sinyali dönen yanıtın gövdesi okunurken de geçerlidir. Çok büyük indirmede süreyi buna göre seç.

### Idempotency

==Tekrar denenen `POST`, aynı siparişi iki kez oluşturabilir.== Sunucu işi bitirip yanıtı yetiştirememiş olabilir. `GET`, `PUT` ve `DELETE` tanım gereği tekrara uygundur. `POST` için sunucunun tanıdığı bir `Idempotency-Key` başlığı gönder. Ayrıca `ReadableStream` gövdesi ikinci kez gönderilemez.

## Aklında kalsın

- Deneme başına zaman aşımı, çağıran için ayrı sinyal.
- Yalnızca geçici hataları tekrar dene.
- Üstel bekleme, üst sınır ve jitter birlikte.
- Bekleme de iptal edilebilir olmalı.
- `POST` tekrarında `Idempotency-Key`.

## Tuzaklar

- Bütün işlem için tek zaman aşımı koymak. Yavaş ilk deneme bütün hakkı yer.
- 400, 401 ya da 404 yanıtını tekrar denemek.
- İptalden habersiz bir `sleep` yazmak.

## Devamı sorulabilir

- Circuit breaker buraya nerede girer?
- TanStack Query’nin `retry` ayarı bu kodun hangi kısmını karşılar?
