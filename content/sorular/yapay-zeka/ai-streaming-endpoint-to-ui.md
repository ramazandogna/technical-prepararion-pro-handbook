---
id: ai-streaming-endpoint-to-ui
baslik: LLM token’larını Node endpoint’inden Vue/React arayüzüne nasıl stream edersin?
soru_en: Build an answer that streams tokens to the browser. Write the Node endpoint and the client code, support a Stop button, and do not keep paying for tokens after the user leaves.
konu: yapay-zeka
zorluk: zor
onem: sart
tur: kod
dakika: 25
etiketler: ["ai","streaming","sse","node","nestjs","vue","react","abortcontroller","backpressure"]
kaynaklar: ["ios:ai-streaming-endpoint-to-ui"]
ilgili: ["ai-debug-stream-leak-vue","ai-streaming-ui-states","ai-cost-latency-rate-limits"]
sahip: w7
---
## Soru

“Dokümanlarınla sohbet et” özelliği cevabı **üretildikçe** tarayıcıya akıtacak. **Node (ya da NestJS) endpoint’ini** ve **istemci kodunu** yaz.

Kullanıcı **Durdur**’a basabilir. Sayfadan ayrıldıktan sonra token’lara para ödemeye devam etmemelisin.

Elinde `llm.stream({ messages, signal })` var, metin parçalarını `AsyncIterable<string>` olarak döndürüyor.

## İpuçları

1. `EventSource` yalnız GET yapar, gövde ve özel header gönderemez. Tarayıcıda stream edilen bir POST cevabını ne okuyabilir?
2. Sunucu istemcinin gittiğini nasıl anlar ve modele “dur” bilgisini nasıl iletir?
3. `res.write()` boolean döndürür. `false` gelirse ne yapmalısın?
4. Ağ parçaları olay sınırlarına denk gelmez. Yarım kalan parçayı nerede tutarsın?

## Kısa cevap

`fetch` ile POST atar, cevabı SSE biçiminde okurum. ==İptal uçtan uca gider: tarayıcıdaki `abort()` bağlantıyı kapatır, sunucu bunu görüp model çağrısını da iptal eder.== Yavaş istemcide `drain` beklerim ve proxy tamponlamasını kapatırım.

## Cevap

### Neden SSE?

SSE (Server-Sent Events), düz HTTP üzerinden sunucudan istemciye akan, boş satırla ayrılmış olaylardır. Token akışı tek yönlüdür, WebSocket’in iki yönlü bağlantısına gerek yok. `EventSource` yerine `fetch` kullanınca gövde ve `Authorization` header’ı da gönderebilirsin.

### Sunucu

```ts
import { once } from 'node:events'

app.post('/api/answer', async (req, res) => {
  const ac = new AbortController()
  res.on('close', () => { if (!res.writableFinished) ac.abort() }) // istemci gitti

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'X-Accel-Buffering': 'no', // nginx biriktirmesin
  })

  try {
    for await (const delta of llm.stream({ messages: req.body.messages, signal: ac.signal })) {
      const ok = res.write(`data: ${JSON.stringify({ delta })}\n\n`)
      if (!ok) await once(res, 'drain', { signal: ac.signal }) // yavaş istemciyi bekle
    }
    res.write('event: done\ndata: {}\n\n')
  } catch {
    if (!ac.signal.aborted) res.write('event: error\ndata: {"message":"generation failed"}\n\n')
  } finally {
    res.end()
  }
})
```

NestJS’te aynı gövdeyi controller içinde `@Req()` ve `@Res()` ile yazarsın.

`once(...)` çağrısındaki `signal` önemli: istemci tam beklerken koparsa `drain` hiç gelmez. Signal olmazsa döngü sonsuza dek asılı kalır.

### İstemci

```ts
type Msg = { role: 'user' | 'assistant'; content: string }

export async function streamAnswer(messages: Msg[], onDelta: (t: string) => void, signal: AbortSignal) {
  const res = await fetch('/api/answer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
    signal,
  })
  if (!res.ok || !res.body) throw new Error('HTTP ' + res.status)

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
  let buf = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) throw new Error('stream ended early') // done olayı gelmeden koptu
    buf += value
    const events = buf.split('\n\n')
    buf = events.pop()! // yarım kalan olay sonraki parçayı bekler
    for (const ev of events) {
      const lines = ev.split('\n')
      const type = lines.find((l) => l.startsWith('event: '))?.slice(7)
      const data = JSON.parse(lines.find((l) => l.startsWith('data: '))?.slice(6) ?? '{}')
      if (type === 'error') throw new Error(data.message)
      if (type === 'done') return
      onDelta(data.delta)
    }
  }
}
```

Durdur butonu ve unmount aynı şeyi yapar: `controller.abort()`. Vue’da bunu `onUnmounted`, React’te effect temizliği içinde çağırırsın.

### Her parça neden var?

- **Tampon:** bir ağ parçası yarım olay da taşıyabilir, üç olay da. Boş satırı görene kadar biriktir.
- **Uçtan uca iptal:** yalnız tarayıcıyı durdurursan model üretmeye ve fatura yazmaya devam eder.
- **Backpressure:** hızlı üretenin yavaş okuyanı beklemesidir. `drain` beklenmezse yazılanlar sunucu belleğinde birikir.
- **`done` ve `error` olayları:** istemci bitişi, hatayı ve kopmayı birbirinden ayırır.
- **Proxy ayarı:** bu route’ta tamponlama ve sıkıştırma kapalı, boşta kalma süresi en uzun üretimden büyük olmalı.

## Aklında kalsın

- POST ve header için `EventSource` değil `fetch` stream’i.
- İptal tarayıcıdan modele kadar taşınmalı.
- `write()` `false` dönerse `drain` bekle, bekleyişi de iptal edilebilir yap.
- Ham parçaya `JSON.parse` uygulama, önce olaylara böl.

## Tuzaklar

- Kopmayı `req.on('close')` ile anlamaya çalışmak. Güncel Node’da bu olay istek gövdesi bitince de gelir, `res`’i dinle.
- `event: error` olayını atlamak: kullanıcı yarım cevabı tam sanır.
- İptali yalnızca istemcide yapmak.

## Devamı sorulabilir

- Ağ koparsa akışı kaldığı yerden nasıl sürdürürsün? (Parçaları Redis gibi bir yerde saklamak gerekir. Bu durumda bağlantının kopması artık iptal sayılmaz, ayrı bir durdurma endpoint’i yazarsın.)
- Akan Markdown’ı güvenli biçimde nasıl render edersin?

## Kaynaklar

- [MDN: Using server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events)
- [MDN: Streams API](https://developer.mozilla.org/en-US/docs/Web/API/Streams_API)
- [Node.js: events.once](https://nodejs.org/api/events.html#eventsonceemitter-name-options)
- [AI SDK: Chatbot resume streams](https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-resume-streams)
