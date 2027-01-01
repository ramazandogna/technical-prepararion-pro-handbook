---
id: ai-debug-generated-retry
baslik: AI’ın yazdığı bu fetch retry yardımcısındaki hataları bul ve düzelt
soru_en: This AI-generated retry helper passes its own unit test, but production calls still fail on the first 503 and one payment POST was sent twice. What is wrong and how would you fix it?
konu: yapay-zeka
zorluk: orta
onem: sart
tur: hata-bul
dakika: 10
etiketler: ["ai","code-review","fetch","retry","abortcontroller","idempotency","typescript"]
kaynaklar: ["ios:ai-debug-generated-retry"]
ilgili: ["ai-talk-about-ai-assisted-work","ai-review-dependency-hallucination","ai-cost-latency-rate-limits"]
sahip: w7
---
## Soru

Bu yardımcıyı bir AI asistanı yazdı, kendi testi de geçiyor. Test `fetch`’i iki kez hata fırlatıp sonra başarılı olacak şekilde mock’luyor.

Üretimde ise istekler ilk **503**’te düşüyor. Bir keresinde de ödeme `POST`’u **iki kez** gitti. Kodu incele: ne yanlış, nasıl düzeltirsin?

```ts
// "fetch with retry and exponential backoff" (AI-generated)
export async function fetchWithRetry(
  url: string,
  init: RequestInit = {},
  retries = 3,
): Promise<Response> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, init)
      return res
    } catch (err) {
      if (attempt === retries) throw err
      await new Promise((r) => setTimeout(r, 2 ** attempt * 100))
    }
  }
  throw new Error('unreachable')
}
```

## İpuçları

1. Test yalnızca `fetch`’in hata fırlattığı durumu deniyor. `fetch` gerçekte ne zaman hata fırlatır?
2. 503 ve 429’da `fetch` normal şekilde resolve eder. Hangi durum kodları tekrar denenmeye değer, hangi istekler tekrarlanabilir?
3. `init.signal` bekleme sırasında iptal edilirse ne olur?
4. Eksik olanlar: durum kodu kontrolü, metot kontrolü, iptal edilebilir bekleme, jitter ve `Retry-After`.

## Kısa cevap

`fetch` 503’te hata fırlatmaz, bu yüzden kod hiç tekrar denemez. Ağ hatasında ise `POST`’u da körlemesine tekrarlar ve iptali yok sayar. ==Test, kodla aynı yanlış varsayımı paylaştığı için geçiyor.==

## Cevap

### 1. hata: 5xx ve 429 hiç denenmiyor

`fetch` yalnızca ağ hatasında ya da iptalde reject eder. 503 cevabı `res.ok === false` ile **resolve** olur, kod da onu ilk turda döndürür.

### 2. hata: idempotent olmayan istek tekrarlanıyor

Idempotent istek, iki kez gidince sonucu değişmeyen istektir. Ağ hatası alan bir `POST` sunucuya ulaşmış ve işlenmiş olabilir. Çift ödeme buradan çıktı. ==Yalnız idempotent metotları ya da sunucunun tanıdığı bir `Idempotency-Key` taşıyan istekleri tekrarla.==

### 3. hata: iptal yok sayılıyor

Çağıran iptal ederse `fetch` reject eder ve bu kod isteği **yeniden dener**. Bekleme de iptal edilemiyor.

### Eksikler

- **Jitter yok.** Jitter, beklemeye eklenen rastgeleliktir. Olmazsa aynı anda düşen istemciler aynı anda geri gelir.
- **`Retry-After` okunmuyor.** Bu header saniye de olabilir, HTTP tarihi de.
- `ReadableStream` gövdesi bir kez okunur, tekrar gönderilemez.

### Düzeltilmiş hali

```ts
const RETRYABLE = new Set([408, 429, 500, 502, 503, 504])
const IDEMPOTENT = new Set(['GET', 'HEAD', 'PUT', 'DELETE', 'OPTIONS'])

export async function fetchWithRetry(url: string, init: RequestInit = {}, retries = 3) {
  const method = (init.method ?? 'GET').toUpperCase()
  const canRetry = IDEMPOTENT.has(method) || new Headers(init.headers).has('Idempotency-Key')

  for (let attempt = 0; ; attempt++) {
    const last = !canRetry || attempt >= retries
    let wait = backoff(attempt)
    try {
      const res = await fetch(url, init)
      if (last || !RETRYABLE.has(res.status)) return res
      wait = retryAfterMs(res) ?? wait
      await res.body?.cancel() // bağlantıyı serbest bırak
    } catch (err) {
      if (last || init.signal?.aborted) throw err
    }
    await sleep(wait, init.signal)
  }
}

// full jitter: 0 ile üst sınır arasında rastgele bekle
const backoff = (n: number) => Math.random() * Math.min(10_000, 100 * 2 ** n)

function retryAfterMs(res: Response) {
  const value = res.headers.get('Retry-After')
  if (!value) return undefined
  const ms = /^\d+$/.test(value) ? Number(value) * 1000 : Date.parse(value) - Date.now()
  return Number.isNaN(ms) ? undefined : Math.min(Math.max(ms, 0), 30_000)
}

function sleep(ms: number, signal?: AbortSignal | null) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason)
    const onAbort = () => { clearTimeout(timer); reject(signal!.reason) }
    const timer = setTimeout(() => { signal?.removeEventListener('abort', onAbort); resolve() }, ms)
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}
```

### Ekleyeceğin testler

1. Önce 503, sonra 200: iki çağrı, sonuç 200.
2. Anahtarsız `POST` 503 alınca tam **bir** çağrı.
3. Bekleme sırasında iptal: promise hemen reject olur, yeni çağrı yapılmaz.

## Aklında kalsın

- `fetch` HTTP hatasında resolve eder, `res.ok` kontrolü senindir.
- Yalnız idempotent ya da anahtarlı istek tekrarlanır.
- İptal edilen istek tekrarlanmaz, bekleme de iptal edilebilir olmalı.
- AI’ın yazdığı test, AI’ın hatasını paylaşabilir.

## Tuzaklar

- Yalnızca jitter eksikliğini fark etmek.
- 400 ve 401 dahil her hatayı tekrar denemek.
- Geçen testi kanıt saymak.

## Devamı sorulabilir

- Sunucu tarafında idempotency key’i nasıl uygularsın?
- Circuit breaker’ı nereye koyarsın?

## Kaynaklar

- [MDN: Using the Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch)
- [MDN: Retry-After](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After)
