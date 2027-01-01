---
id: fe-integ-realtime
baslik: Polling, SSE ve WebSocket arasında nasıl seçersin?
soru_en: How do you choose between polling, long polling, Server-Sent Events and WebSockets for live data?
konu: frontend
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 6
etiketler: ["websocket","sse","polling","real-time"]
kaynaklar: ["sbe:fe-integ-realtime"]
ilgili: ["sd-realtime-chat","sd-realtime-activity-feed","fe-integ-data-fetching","react-useeffect-pitfalls"]
sahip: w3
---
## Soru

Üç özellik var: her dakika değişen bir rapor, anlık bildirimler ve iki kişinin aynı belgeyi düzenlemesi. Her biri için hangi yöntemi seçersin? Bağlantı kopunca kaçan mesajlara ne olur?

## İpuçları

1. Veri tek yöne mi akıyor, iki yöne mi?
2. Bir dakika gecikme kabulse açık bağlantı tutmaya değer mi?
3. Tarayıcı, SSE koptuğunda yeniden bağlanırken sunucuya son aldığı şeyi nasıl söyler?

## Kısa cevap

Rapora polling, bildirime SSE, ortak düzenlemeye WebSocket. ==Yön ve gecikme karar verir: sunucudan tek yönlü akış SSE, iki yönlü düşük gecikme WebSocket.== Hepsinde kopmayı normal sayar, yeniden bağlanınca kaçanı tamamlarım.

## Cevap

### Karşılaştırma

| | Yön | Gecikme | Yeniden bağlanma | Uygun |
|---|---|---|---|---|
| **Polling** | İstek, cevap | Aralık kadar | Gerekmez | Seyrek değişen veri |
| **Long polling** | İstek bekletilir | Düşük | Sen yazarsın | Eski altyapı |
| **SSE** | Sunucudan istemciye | Düşük | Kendiliğinden | Bildirim, log, LLM çıktısı |
| **WebSocket** | İki yönlü | Düşük | Sen yazarsın | Sohbet, ortak düzenleme, oyun |

### Polling

```ts
useQuery({ queryKey: ['report'], queryFn: getReport, refetchInterval: 60_000 })
```

Varsayılanda arka plandaki sekmede durur. Çoğu “gerçek zamanlı” istek için bu yeter.

### SSE

```tsx
function useNotifications() {
  const qc = useQueryClient()
  useEffect(() => {
    const es = new EventSource('/api/notifications/stream')
    es.onopen = () => qc.invalidateQueries({ queryKey: ['notifications'] }) // kaçanı tamamla
    es.onmessage = (e) => {
      const item: Notification = JSON.parse(e.data)
      qc.setQueryData<Notification[]>(['notifications'], (old = []) =>
        old.some((n) => n.id === item.id) ? old : [item, ...old])
    }
    return () => es.close()
  }, [qc])
}
```

Sunucunun gönderdiği metin:

```text
id: 42
data: {"id":"42","text":"Siparişin yola çıktı"}

```

Kopunca tarayıcı yeniden bağlanır ve `Last-Event-ID: 42` header’ını yollar, ==sunucu 42’den sonrasını gönderirse mesaj kaybolmaz.==

Sınırları:

- `EventSource` özel header ekleyemez. Cookie ile kimlik doğrula ya da akışı `fetch` ile oku.
- HTTP/1.1’de tarayıcı aynı adrese yaklaşık 6 bağlantı açar, altı sekme sınırı doldurur. HTTP/2 kullan.
- Aradaki proxy cevabı biriktirebilir. nginx’te buffering’i bu yol için kapat.

### WebSocket

Protokol yalnızca mesaj taşır. Şunları sen ya da Socket.IO gibi bir kütüphane ekler:

- Artan ve rastgele beklemeyle yeniden bağlanma.
- Ölü bağlantıyı fark etmek için ping.
- Mesaj kimliği, tekrarları atma, kaçanı isteme.
- El sıkışmada kimlik doğrulama ve `Origin` kontrolü. WebSocket’i CORS korumaz.

### Ölçek

Birden çok sunucu varsa kullanıcı A’nın bağlantısı başka makinededir. Mesajı Redis Pub/Sub gibi bir kanal üzerinden bütün sunuculara yay. Aynı şey SSE için de geçerli.

## Aklında kalsın

- Dakikalar: polling. Tek yön: SSE. İki yön: WebSocket.
- Kopma normaldir, kaçanı tamamla.
- Tekrar gelen mesajı kimliğiyle at.
- Çok sunucu = pub/sub.

## Tuzaklar

- Bildirim için hemen WebSocket kurmak.
- Effect temizliğinde bağlantıyı kapatmamak.
- Sunucu yeniden başlayınca binlerce istemcinin aynı anda bağlanması.

## Devamı sorulabilir

- Oturum açık bağlantı sürerken biterse?
- Serverless ortamda WebSocket neden zor?
