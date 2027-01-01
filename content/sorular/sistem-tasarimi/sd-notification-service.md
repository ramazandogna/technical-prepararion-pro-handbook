---
id: sd-notification-service
baslik: Mail, push ve uygulama içi bildirim gönderen servisi tasarla
soru_en: Design a notification service for email, push and in-app messages. It must respect preferences and quiet hours, avoid duplicates and survive provider outages. Assume 50M notifications per day.
konu: sistem-tasarimi
zorluk: orta
onem: iyi
tur: tasarim
dakika: 35
etiketler: ["notifications","queue","fan-out","redis","idempotency","push"]
kaynaklar: ["ios:sd-notification-service"]
ilgili: ["sd-queues-async","sd-webhook-delivery","be-arch-outbox"]
sahip: w6
---
## Soru

Diğer iç servislerin kullanacağı bir bildirim servisi tasarla: **mail, push ve uygulama içi**. Kullanıcı tercihine ve sessiz saatlere uysun, aynı bildirimi iki kez göstermesin, sağlayıcı kesintisinde kayıp vermesin. Günde yaklaşık **50 milyon bildirim**, kampanyalarda ani artış var.

## İpuçları

1. İsteği kabul etmek ile teslim etmek ayrı iş. API hangi status kodunu dönmeli?
2. Her kanalın sağlayıcısı, hız sınırı ve hata biçimi farklı. Biri diğerini nasıl bekletmez?
3. 5 milyon kişilik kampanya başladı. Şifre sıfırlama maili yine saniyeler içinde nasıl gider?
4. Worker maili gönderdi, “gönderildi” yazamadan çöktü. Ne olur?

## Kısa cevap

API isteği kaydedip `202` döner. Yönlendirici tercih ve sessiz saati uygular, her kanalın kendi kuyruğu ve hız sınırı olur, acil ve toplu trafik ayrı şeritte akar. ==Kampanya trafiği, şifre sıfırlamayla aynı kuyruğu paylaşmaz.==

## Cevap

### Gereksinim

- Fonksiyonel: şablonla gönder, kategori ve kanal bazında tercih, sessiz saat ve saat dilimi, okundu bilgili uygulama içi kutu, teslim durumu.
- Fonksiyonel olmayan: en az bir kez teslim ve görünür tekrarı en aza indirme, acil mesajda saniyeler, sağlayıcı düşünce kayıp yok.

### Kaba hesap

```text
50M/gün ≈ 600/sn, kampanyada 10.000+/sn
teslim kaydı 50M satır/gün -> 30-90 gün sakla, günlere böl
5M kişilik kampanya, sağlayıcı sınırı 1.000/sn -> en az 83 dakika
```

Son satır önemlidir: darboğaz senin worker’ın değil, sağlayıcının hız sınırıdır.

### API ve veri

```text
POST /notifications
{ idempotencyKey, userId, category: "security" | "marketing", templateId, data }   -> 202 { id }

GET   /me/inbox?cursor=...
PATCH /me/inbox/:id   { read: true }
```

```text
notifications(id, idempotency_key UNIQUE, user_id, category, template_id, data, created_at)
deliveries(notification_id, channel, provider, status, attempts, provider_message_id)   PK (notification_id, channel)
preferences(user_id, category, channel, enabled)     + quiet_from, quiet_to, timezone
device_tokens(user_id, platform, token, last_seen)
```

### Mimari

```text
servisler -> ingest API [notifications + outbox] -> 202
                  -> yönlendirici: tercih, sessiz saat, şablon
                        |-> mail   kuyruğu: acil | toplu -> adapter -> SES, yedek sağlayıcı
                        |-> push   kuyruğu: acil | toplu -> adapter -> APNs, FCM
                        |-> in-app -> inbox tablosu + SSE
sağlayıcı webhook'ları (ulaştı, geri döndü, şikayet) -> deliveries
```

1. **Ingest** doğrular, `idempotencyKey` ile tekrarı eler, outbox ile kuyruğa geçirir.
2. **Yönlendirici** tercihi okur (Redis’te cache), sessiz saatteyse job’ı kullanıcının sabahına erteler, kanal başına bir job açar.
3. **Kanal worker’ı** sağlayıcının kotasına göre hız sınırı uygular.
4. **Adapter** timeout, jitter’lı retry ve circuit breaker taşır. Mailde ikinci sağlayıcıya geçer.

Güvenlik kategorisi sessiz saati ve pazarlama tercihini dinlemez.

### Derinleşme: tekrar

```text
worker: mail gönder -> OK -> [çökme] -> durum yazılmadı -> job yeniden çalışır -> ikinci mail
```

Dış dünyaya etki eden bir işte uçtan uca tam bir kez mümkün değildir. Riski azalt:

- Göndermeden önce `deliveries` satırını `sending` yap. Yeniden çalışan job `sending` görürse sonucu sağlayıcıdan sorgula ya da küçük tekrar riskini kabul et.
- Sağlayıcı idempotency key kabul ediyorsa `notificationId:channel` gönder.
- Push’ta `collapse-id` kullan, aynı bildirim cihazda eskisinin yerine geçer.

### Derinleşme: kampanya

Kampanya job’ı alıcıları sayfa sayfa okur ve toplu kuyruğa **kademeli** ekler. 5 milyon job’ı bir anda eklemek Redis belleğini doldurur, iptali de zorlaştırır. Her sayfadan önce “kampanya durduruldu mu?” diye bak.

### Hata ve temizlik

| Durum | Davranış |
|---|---|
| Sağlayıcı 5xx veriyor | Retry, devre açılır, yedek sağlayıcı |
| Adres kalıcı geri döndü (hard bounce) | Adrese gönderimi kapat, gönderici itibarını koru |
| Push token geçersiz | Token’ı sil |
| Kullanıcı az önce vazgeçti | Tercih cache’ini hemen sil, göndermeden önce yeniden kontrol et |

### İzle

Kanal başına en eski job’ın yaşı, gönderim hızı, geri dönüş oranı, sağlayıcı hata oranı. Alarmı acil kuyruğun yaşına kur: 30 saniyeyi geçmesin.

### Ödünleşimler

- Tek tek göndermek hızlı, özet (digest) ucuz ve daha az rahatsız edicidir.
- SMS pahalıdır, yalnız güvenlik ya da açık izinle.
- Pazarlama mesajında abonelikten çıkma bağlantısı ve izin kaydı zorunludur.

## Aklında kalsın

- Kabul et, sonra teslim et: `202`.
- Kanal başına kuyruk, öncelik başına şerit.
- Darboğaz sağlayıcı kotasıdır.
- Tekrarı sıfırlayamazsın, azaltırsın.

## Tuzaklar

- Tek ortak kuyruk.
- Çağıranın isteği içinde senkron göndermek.
- Kullanıcının saat dilimini unutmak.

## Devamı sorulabilir

- On olayı tek mailde özetlemeyi nasıl eklersin?
- Şablon değişikliğini canlıya çıkmadan nasıl sınarsın?
