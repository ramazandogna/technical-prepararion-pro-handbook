---
id: net-websocket-upgrade
baslik: WebSocket bağlantısı nasıl kurulur? Nginx arkasında neden 60 saniyede kopar?
soru_en: How does a WebSocket connection get established from an HTTP request, and why does it disconnect after 60 seconds behind nginx?
konu: ag
zorluk: orta
onem: ek
tur: kavram
dakika: 5
etiketler: ["websocket","nginx","proxy","http-upgrade"]
kaynaklar: ["ios:net-websocket-upgrade"]
ilgili: ["be-sse-vs-websocket","net-proxies-load-balancers"]
sahip: w5
---
## Soru

WebSocket bağlantısı bir HTTP isteğinden nasıl doğar? Yerelde çalışan WebSocket, üretimde nginx arkasında 60 saniye sonra kopuyor. Neden?

## İpuçları

1. Her şey özel header’lı bir `GET` ile başlar. Sunucu 101 döner.
2. Proxy `Upgrade` header’ını kendiliğinden arkaya geçirmez.
3. Bağlantı kuruluyor, sonra kopuyor. Demek ki header’lar tamam. Hangi süre 60 saniye?
4. Veri akmıyorsa bağlantıyı canlı tutacak küçük bir mesaj gönderebilir misin?

## Kısa cevap

İstemci `Upgrade: websocket` header’lı bir `GET` yollar, sunucu `101 Switching Protocols` döner ve aynı TCP bağlantısı iki yönlü mesaj taşımaya başlar. Nginx’in `proxy_read_timeout` varsayılanı 60 saniyedir ve veri akmayan bağlantıyı kapatır. ==Düzenli ping gönderir, süreyi uzatır ve istemcide yeniden bağlanma yazarım.==

## Cevap

### El sıkışma

```text
GET /ws HTTP/1.1
Host: app.example
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==
Sec-WebSocket-Version: 13
Origin: https://app.example

HTTP/1.1 101 Switching Protocols
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=
```

`Sec-WebSocket-Accept`, anahtarın sabit bir GUID ile birleştirilmiş hash’idir. Sunucunun WebSocket bildiğini gösterir, kimlik doğrulama değildir.

Sonrasında metin, ikili, ping, pong ve close frame’leri gider. HTTP/2 üzerinden de kurulabilir (RFC 8441), ama yaygın kurulum HTTP/1.1’dir.

### Nginx ayarı

```text
map $http_upgrade $connection_upgrade {
  default upgrade;
  ''      close;
}

location /ws {
  proxy_pass http://app:3000;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection $connection_upgrade;
  proxy_read_timeout 3600s;
}
```

`Upgrade` ve `Connection` yalnızca iki komşu arasında geçerli header’lardır, nginx onları arkaya taşımaz. Elle eklemezsen bağlantı hiç kurulmaz. nginx 1.29.7’den beri arkaya varsayılan olarak HTTP/1.1 kullanır, eski sürümde `proxy_http_version` satırı şarttır.

==Bağlantı kuruluyor ve tam 60 saniyede kopuyorsa sebep header değil, boşta kalma süresidir.== Bulut load balancer’larının da benzer süreleri vardır.

### Canlı tut ve ölüyü bul

```js
const wss = new WebSocketServer({ server })

wss.on('connection', (ws) => {
  ws.isAlive = true
  ws.on('pong', () => { ws.isAlive = true })
})

setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.terminate(); continue }
    ws.isAlive = false
    ws.ping()
  }
}, 25_000)
```

Ping iki iş yapar: proxy’nin süresini sıfırlar ve sessizce kopmuş istemciyi bulur.

İstemci artan ve rastgele beklemeyle yeniden bağlansın. Yoksa sunucu yeniden başlayınca herkes aynı anda gelir. Kopukken kaçan mesajlar için son alınan mesajın id’sini gönderip kalanını iste.

### Güvenlik

CORS WebSocket’i korumaz. Başka bir site, kullanıcının cookie’siyle bağlantı açabilir. Sunucuda `Origin` değerini kontrol et.

## Aklında kalsın

- `GET` ve `Upgrade`, yanıt 101.
- Proxy’de iki header’ı elle geçir.
- 60 saniye: `proxy_read_timeout`.
- Ping, yeniden bağlanma ve `Origin` kontrolü.

## Tuzaklar

- CORS’un WebSocket’i koruduğunu sanmak.
- Yalnızca timeout’u uzatıp ölü bağlantıları toplamamak.

## Devamı sorulabilir

- İki sunucu varken A’daki olay B’ye bağlı kullanıcıya nasıl ulaşır?
- Tek yönlü bildirim için WebSocket gerekli mi?
