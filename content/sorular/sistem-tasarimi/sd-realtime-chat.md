---
id: sd-realtime-chat
baslik: Çevrimiçi durumu gösteren gerçek zamanlı sohbet tasarla
soru_en: Design real-time chat for a B2B product: 1:1 and groups up to 500 members, history, unread counts and presence. Assume 2M concurrent connections at peak.
konu: sistem-tasarimi
zorluk: zor
onem: iyi
tur: tasarim
dakika: 40
etiketler: ["websocket","chat","presence","redis","pub-sub","ordering"]
kaynaklar: ["ios:sd-realtime-chat"]
ilgili: ["sd-realtime-activity-feed","net-websocket-upgrade","fe-integ-realtime","sd-notification-service"]
sahip: w6
---
## Soru

B2B bir ürüne sohbet ekle: **birebir ve 500 kişiye kadar grup**, canlı teslim, okunmamış sayısı, geçmiş ve **çevrimiçi/yazıyor** bilgisi. Günde 1 milyon aktif kullanıcı (çoğu birkaç cihaz ve sekmeyle bağlı) ve tepede **2 milyon eşzamanlı bağlantı** varsay.

## İpuçları

1. Gönderen ve alan farklı gateway sunucularına bağlı. Mesaj nasıl geçer?
2. Hangi veri kaybolamaz ve sıralı olmalı, hangisi kaybolabilir?
3. Client yeniden bağlandı. Mesaj kaçırdığını, saatlere güvenmeden nasıl anlar?
4. 500 kişilik grupta herkesin çevrimiçi değişimini herkese yollarsan kaç mesaj olur?

## Kısa cevap

Bağlantıları tutan WebSocket gateway’leri, stateless sohbet servisinden ayırırım. Servis mesaja konuşma içi sıra numarası verir, kaydeder, sonra onaylar ve pub/sub ile dağıtır. ==Önce kaydet, sonra onayla, en son dağıt; kaçanı client sıra numarasından anlar.==

## Cevap

### Gereksinim

- Fonksiyonel: gönder ve al, sayfalı geçmiş, okunmamış sayısı, çevrimiçi ve yazıyor bilgisi, çevrimdışına push.
- Fonksiyonel olmayan: p95 200 ms altı, **mesaj kaybı yok**, konuşma içinde sıra. Çevrimiçi bilgisi yaklaşık olabilir.

### Kaba hesap

```text
bağlantı   2M / 50.000                 = 40 gateway + yedek
mesaj      1M x 40                     = 40M/gün ≈ 500/sn, tepe birkaç bin
depolama   40M x 1 KB                  ≈ 40 GB/gün
heartbeat  2M / 30 sn                  ≈ 67.000/sn  -> mesajdan çok daha fazla
```

Son satır çevrimiçi bilgisinin neden ucuz tutulması gerektiğini gösterir.

### API

```text
WebSocket
  -> send   { clientMsgId, conversationId, body }
  <- ack    { clientMsgId, seq }
  <- message{ conversationId, seq, senderId, body }
  -> read   { conversationId, seq }
  <> typing, presence
REST
  GET /conversations/:id/messages?after=120&limit=50    boşluk doldurma
  GET /conversations/:id/messages?before=80&limit=50    geçmiş
```

### Veri

```sql
CREATE TABLE messages (
  conversation_id bigint NOT NULL,
  seq             bigint NOT NULL,
  sender_id       bigint NOT NULL,
  client_msg_id   uuid   NOT NULL,
  body            text   NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (conversation_id, seq),
  UNIQUE (conversation_id, client_msg_id)
);
-- conversation_members(conversation_id, user_id, last_read_seq)
-- okunmamış = konuşmanın son seq'i - last_read_seq
```

PostgreSQL bölümlenerek bu hacmi taşıyabilir. Yazma çok büyürse Cassandra ya da ScyllaDB gibi geniş kolonlu depo bu erişim desenine uyar.

### Bir mesajın yolu

```text
Aya -> gateway 3 -> sohbet servisi
                      1. üye mi?
                      2. seq ver (konuşma satırında atomik artış)
                      3. INSERT
                      4. ack -> Aya           "gönderildi"
                      5. publish -> gateway 7 -> Ken
                                 -> gateway 9 -> Mia
                                 -> çevrimdışı -> push bildirimi
```

Sıra numarasını veritabanında üretmek en güvenlisi:

```sql
UPDATE conversations SET last_seq = last_seq + 1 WHERE id = $1 RETURNING last_seq;
```

Aynı transaction’da `INSERT` yapılırsa numara ile mesaj birlikte commit olur, boşluk kalmaz. Redis `INCR` daha hızlıdır ama numara alınıp kayıt başarısız olursa boşluk doğar ve client gelmeyecek mesajı bekler.

### Sıra ve kayıp

- **Tekrar**: client ack alamazsa aynı `clientMsgId` ile yeniden gönderir, `UNIQUE` kısıt ikinci kaydı engeller.
- **Boşluk**: client 120’den sonra 122 görürse 121’i REST ile ister.
- **Yeniden bağlanma**: her konuşma için son `seq` sonrası çekilir.
- ==Pub/sub kayıplıdır, gerçek kaynak veritabanıdır.== Client saatine göre sıralama yapılmaz, saatler yanlış olabilir.

### Çevrimiçi ve yazıyor

- Gateway, heartbeat geldikçe `presence:{userId}` anahtarını 60 saniye TTL ile yeniler. Süre dolarsa çevrimdışı.
- Değişimi yalnız o kişiyi **şu an ekranında gören** kullanıcılara yolla, kısa kopmaları birkaç saniye geciktirip ele.
- “Yazıyor” hiç saklanmaz, yalnız pub/sub’dan geçer, 3 saniyede bire sınırlanır.

### Hata senaryoları

| Düşerse | Ne olur |
|---|---|
| Gateway | 50 bin client aynı anda dönmesin diye jitter’lı backoff, sonra `seq` ile yetişme |
| Pub/sub | Canlı teslim durur, mesajlar kayıtlı, client aralıklı yoklar |
| Veritabanı | Ack verilmez, client “gönderilemedi” gösterir |

### Ödünleşimler

- SSE + POST daha basit, ama sık çift yönlü trafikte WebSocket uygun.
- Redis pub/sub basit ve kayıplı, Kafka kalıcı ve ağır.
- Genel sıra gereksiz ve pahalı, konuşma içi sıra yeter.
- 500 kişide herkese dağıtmak sorun değil. Yüz binlik kanalda client kanala abone olur ve çeker.

Güvenlik: her gönderimde üyeliği kontrol et, hız sınırla, mesajı HTML olarak basma.

## Aklında kalsın

- Gateway stateful, servis stateless.
- Kaydet, onayla, dağıt.
- `clientMsgId` tekrarı, `seq` sırayı ve boşluğu çözer.
- Çevrimiçi bilgisi TTL’li ve yaklaşık.

## Tuzaklar

- Client zamanına göre sıralamak.
- Her çevrimiçi değişimini bütün kişilere yollamak.
- Kaydetmeden ack vermek.

## Devamı sorulabilir

- Uçtan uca şifreleme eklersen arama ve moderasyon nasıl etkilenir?
- Büyük grupta okundu bilgisini nasıl ucuz tutarsın?
