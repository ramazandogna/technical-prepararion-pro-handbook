---
id: be-sse-vs-websocket
baslik: Canlı ilerleme bilgisini göstermek için SSE mi WebSocket mi kullanırsın?
soru_en: You need to push live job-progress updates to a dashboard. WebSockets or Server-Sent Events, and how does it work with several server instances?
konu: backend
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 5
etiketler: ["sse","websocket","realtime","redis","pub-sub"]
kaynaklar: []
ilgili: ["net-websocket-upgrade","be-api-background-jobs","be-rate-limiting-realtime"]
sahip: w5
---
## Soru

Panelde arka plan işinin ilerlemesini canlı göstereceksin. WebSocket mi, Server-Sent Events (SSE) mi seçersin? Birden çok sunucu varken olay doğru kullanıcıya nasıl ulaşır?

## İpuçları

1. Veri hangi yönde akıyor? Tarayıcının sürekli mesaj göndermesi gerekiyor mu?
2. SSE düz bir HTTP yanıtıdır, tarayıcı kopunca kendisi yeniden bağlanır.
3. İşi worker yapıyor, kullanıcı başka bir sunucuya bağlı. Aradaki haberi kim taşır?

## Kısa cevap

Bilgi yalnızca sunucudan tarayıcıya aktığı için SSE seçerim; düz HTTP’dir ve yeniden bağlanma hazır gelir. Sohbet ya da birlikte düzenleme gibi iki yönlü işlerde WebSocket kullanırım. ==Birden çok sunucuda olayı Redis Pub/Sub gibi ortak bir kanaldan dağıtmak gerekir.==

## Cevap

### Karşılaştırma

| | SSE | WebSocket |
|---|---|---|
| Yön | Sunucudan istemciye | İki yönlü |
| Taşıma | Düz HTTP, `text/event-stream` | `Upgrade` ile ayrı protokol |
| Yeniden bağlanma | Tarayıcı yapar | Sen yazarsın |
| Kaçan mesaj | `Last-Event-ID` ile istenebilir | Sen tasarlarsın |
| Veri | Metin | Metin ve ikili |
| Örnek | İlerleme, bildirim, akan metin | Sohbet, oyun, ortak düzenleme |

Yalnızca birkaç saniyede bir durum gerekiyorsa düz polling de iyi bir cevaptır.

### Sunucu

```ts
app.get('/jobs/:id/events', requireJobOwner, async (req, res) => {
  const channel = `job:${req.params.id}`
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'X-Accel-Buffering': 'no',      // nginx yanıtı biriktirmesin
  })

  const onMessage = (ch: string, msg: string) => {
    if (ch === channel) res.write(`data: ${msg}\n\n`)
  }
  subscriber.on('message', onMessage)
  await subscriber.subscribe(channel)

  res.write(`data: ${JSON.stringify(await jobs.status(req.params.id))}\n\n`) // ilk durum
  const ping = setInterval(() => res.write(': ping\n\n'), 20_000)

  req.on('close', () => {
    clearInterval(ping)
    subscriber.off('message', onMessage)
  })
})
```

Önce abone ol, sonra mevcut durumu gönder. Ters sırada yaparsan aradaki güncelleme kaybolur. Gerçek kodda son dinleyici ayrılınca `unsubscribe` de çağır.

### Tarayıcı

```js
const source = new EventSource(`/jobs/${id}/events`)
source.onmessage = (e) => {
  const job = JSON.parse(e.data)
  render(job)
  if (job.done) source.close()   // kapatmazsan yeniden bağlanır
}
```

`EventSource` özel header gönderemez. Aynı sitede cookie ile kimlik doğrula. Token gerekiyorsa `fetch` ile akışı kendin oku.

### Birden çok sunucu

```text
worker  --PUBLISH job:42-->  Redis  -->  sunucu A (dinleyen yok)
                                    -->  sunucu B  -->  kullanıcının tarayıcısı
```

Pub/Sub mesajı saklamaz. Kopma anındaki mesaj kaybolur. Bu yüzden ilerlemeyi veritabanına da yaz ve her bağlantının başında son durumu gönder. Her mesaj değerliyse Redis Stream kullan.

### Sınırlar

HTTP/1.1’de tarayıcı aynı siteye yaklaşık 6 bağlantı açar. Altı sekmede açık SSE, diğer istekleri bekletir. HTTP/2’de bu sorun pratikte kalkar.

## Aklında kalsın

- Tek yön SSE, iki yön WebSocket.
- SSE yeniden bağlanır, sen ilk durumu gönder.
- Çok sunucuda ortak kanal gerekir.
- Proxy tamponlamasını ve boşta süreyi ayarla.

## Tuzaklar

- “Canlı” denince düşünmeden WebSocket seçmek.
- Bağlantı kapanınca dinleyiciyi kaldırmamak. Bellek sızar.

## Devamı sorulabilir

- On bin açık bağlantı varken deploy nasıl yapılır?
- Kopuk kaldığı sürede kaçan olayları nasıl tamamlarsın?
