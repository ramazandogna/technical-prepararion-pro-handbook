---
id: sd-realtime-activity-feed
baslik: Proje yönetimi uygulamasına canlı aktivite akışı tasarla
soru_en: Design the real-time activity feed of a B2B project-management SaaS. Which transport would you choose, and how does an event get from the API to the right browsers?
konu: sistem-tasarimi
zorluk: orta
onem: sart
tur: tasarim
dakika: 35
etiketler: ["sse","websocket","redis","pub-sub","outbox","realtime"]
kaynaklar: ["ios:sd-realtime-activity-feed"]
ilgili: ["sd-realtime-chat","be-arch-outbox","sd-queues-async","fe-integ-realtime"]
sahip: w6
---
## Soru

Biri görev oluşturunca, yorum yazınca ya da durum değiştirince aynı çalışma alanındaki herkes bunu **canlı** görmeli (“Aya, *Checkout bug* görevini Bitti’ye taşıdı”) ve geçmişe kaydırabilmeli. Bazı projeler gizli.

Varsayım: 5 bin çalışma alanı, 500 bin günlük kullanıcı, tepede 100 bin açık sekme ve saniyede 2 bin olay. Hangi taşıma yöntemini seçersin? Olay API’den doğru tarayıcılara nasıl ulaşır?

## İpuçları

1. Canlı trafik iki yönlü mü, yalnız sunucudan tarayıcıya mı? Bu, WebSocket ile Server-Sent Events (SSE) arasında karar verir.
2. Görev PostgreSQL’e yazıldı ve süreç commit’ten hemen sonra çöktü. Olayın yayınlanmasını nasıl garanti edersin?
3. Aynı çalışma alanındaki kişiler farklı sunuculara bağlı. Olay hepsine nasıl gider?
4. 30 saniye bağlantısı kopan tarayıcı kaçırdıklarını nasıl alır? `Last-Event-ID` başlığını düşün.

## Kısa cevap

Trafik tek yönlü olduğu için SSE seçerim. Olay, görevle aynı transaction’da outbox’a yazılır, kuyruktan `feed_events` tablosuna geçer ve Redis pub/sub ile gateway’lere dağılır. ==Gerçek kaynak tablodur, pub/sub yalnız hızlı haberci.==

## Cevap

### Gereksinim

- Fonksiyonel: çalışma alanı akışı, sonsuz kaydırmalı geçmiş, gizli proje yalnız üyeye.
- Fonksiyonel olmayan: canlı gecikme p95 2 saniye altı, **geçmiş eksiksiz**. Canlı yayın olay kaçırabilir, yeter ki client arayı kapatabilsin.

### Kaba hesap

```text
bağlantı   100.000 / 20-50 bin        2-5 gateway + yedek
yazma      tepe 2.000 olay/sn         her olay bir kez yazılır
depolama   en çok 50M/gün x 300 B     ≈ 15 GB/gün, 90 gün sıcak tut
```

### Neden SSE?

| | SSE | WebSocket |
|---|---|---|
| Yön | Sunucudan tarayıcıya | İki yönlü |
| Protokol | Düz HTTP | HTTP’den yükseltme |
| Yeniden bağlanma | Tarayıcıda hazır, `Last-Event-ID` ile | Sen yazarsın |
| Uygun iş | Bildirim, akış, ilerleme | Sohbet, ortak düzenleme |

SSE’nin pratik sınırları:

- `EventSource` özel header gönderemez. Session cookie ya da kısa ömürlü token kullan.
- HTTP/1.1’de tarayıcı alan adı başına az sayıda (tipik 6) bağlantı açar. HTTP/2 ile sorun kalkar.
- Nginx gibi proxy’ler cevabı biriktirebilir. `X-Accel-Buffering: no` gönder.
- Yaklaşık 20 saniyede bir yorum satırı (`: ping`) yolla, boşta kalan bağlantı kapanmasın.

### API ve veri

```text
GET /workspaces/:id/feed?before=<cursor>&limit=50   geçmiş
GET /workspaces/:id/feed/stream                     text/event-stream
```

```sql
CREATE TABLE feed_events (
  workspace_id bigint NOT NULL,
  id           bigint GENERATED ALWAYS AS IDENTITY,
  event_id     uuid   NOT NULL UNIQUE,   -- outbox'tan gelir, tekrarı engeller
  project_id   bigint,
  actor_id     bigint NOT NULL,
  verb         text   NOT NULL,
  data         jsonb  NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, id)
);
```

Akış çalışma alanı başına **bir kez** saklanır, görünürlük okurken süzülür. Her kullanıcının kutusuna kopyalanmaz.

### Bir olayın yolu

```text
görev servisi: [UPDATE task + INSERT outbox] tek commit
      -> relay -> kuyruk -> feed worker
                              |-- INSERT feed_events (event_id ile idempotent)
                              |-- PUBLISH ws:{workspaceId}
                                        |
                     gateway 1, gateway 2, gateway 3  (yalnız ilgili kanala abone)
                                        |-- üyelik kontrolü -> tarayıcı
```

Tarayıcıya giden mesaj:

```text
id: 48211
event: activity
data: {"actor":"Aya","verb":"moved","object":"Checkout bug","to":"Done"}
```

### Kopma ve yetişme

==Tarayıcı yeniden bağlanırken son gördüğü id’yi `Last-Event-ID` ile gönderir.== Gateway önce Redis kanalına abone olur, sonra tablodan yeni satırları okur, tekrarları id ile eler ve canlıya geçer. Ters sırada yaparsan iki adım arasındaki olay kaybolur.

İnce bir nokta: sıra numarası commit sırası değildir. 101 numaralı satır 102’den sonra commit olursa “102’den sonrasını ver” diyen client 101’i kaçırır. Çalışma alanı başına tek yazıcı worker kullan ya da yetişirken küçük bir örtüşme ile oku ve tekrarları ele.

### Derinleşme

- **Gizli proje**: gateway her bağlantıda üyeliği kontrol eder. Liste cache’lenir, üyelik değişince silinir.
- **Yavaş client**: bağlantı başına sınırlı tampon. Dolarsa bağlantıyı kapat, client `Last-Event-ID` ile yetişsin.
- **Deploy**: gateway kapanırken 20 bin client aynı anda dönmesin. `retry:` alanı ve jitter kullan.
- **Gruplama** (“Aya ve 3 kişi daha”) okurken yapılır.
- **İzle**: node başına bağlantı, yayın ile teslim arası süre, yetişme sayısı, outbox gecikmesi.

### Ödünleşimler

- Redis pub/sub basit ama kayıplı, Redis Streams ya da Kafka tekrar oynatılabilir ama daha ağır.
- Okurken dağıtma tek kopya tutar. Yazarken dağıtma kişiye özel akışta gerekir.
- Küçük ölçekte 10 saniyelik polling geçerli bir ilk sürümdür. Ne zaman bırakacağını söyle.

## Aklında kalsın

- Tek yönlü canlı veri: SSE.
- Outbox olayı, tablo geçmişi, pub/sub hızı sağlar.
- Önce abone ol, sonra tablodan yetiş.
- Yetki, tampon, heartbeat ve jitter unutulmaz.

## Tuzaklar

- İstek içinden doğrudan pub/sub’a yazmak: kalıcı kayıt kalmaz.
- Sebep söylemeden WebSocket seçmek.
- Proxy tamponunu unutmak. Yerelde çalışır, üretimde sessizce takılır.

## Devamı sorulabilir

- Kişiye özel, sıralanmış bir “senin için” akışı nasıl eklersin?
- 100 bin SSE bağlantısını nasıl yük testine sokarsın?
