---
id: sd-scaling-load-balancing
baslik: Yatay ölçekleme için uygulamanın hangi koşulları sağlaması gerekir?
soru_en: Compare vertical and horizontal scaling. What has to be true about the app before you can put a load balancer in front of several instances?
konu: sistem-tasarimi
zorluk: kolay
onem: sart
tur: karsilastirma
dakika: 7
etiketler: ["scaling","stateless","load-balancing","redis","node"]
kaynaklar: ["ios:sd-scaling-load-balancing","sbe:be-arch-scaling"]
ilgili: ["be-arch-load-balancer","sd-replication-sharding","db-connection-pooling"]
sahip: w6
---
## Soru

API yük altında yavaşlıyor. Dikey ve yatay ölçeklemeyi karşılaştır. Birden çok instance’ın önüne load balancer koymadan önce uygulamada ne doğru olmalı? Sıradaki darboğaz ne olur?

## İpuçları

1. Biri daha büyük makine, diğeri daha çok makine. Her biri nerede durur?
2. Kullanıcıya ait durum bugün nerede yaşıyor: bellek, yerel disk, ortak depo? Sonraki istek başka instance’a düşerse ne bozulur?
3. Yalnız session’ı değil, zamanlanmış işleri ve WebSocket bağlantılarını da düşün.
4. 20 instance’ın her biri 20 veritabanı bağlantısı açarsa toplam ne olur?

## Kısa cevap

Dikey ölçekleme makineyi büyütür, kolaydır ama sınırı ve tek hata noktası vardır. Yatay ölçekleme makine ekler, dayanıklılık getirir ama uygulamanın stateless olmasını ister. ==Uygulamayı çoğaltmak kolaydır, zor olan state’i, yani veritabanını ölçeklemektir.==

## Cevap

### Karşılaştırma

| | Dikey (scale-up) | Yatay (scale-out) |
|---|---|---|
| Kod değişikliği | Yok | Uygulama stateless olmalı |
| Sınır | Donanım tavanı, fiyat hızla artar | Ortak darboğaza kadar, çoğunlukla veritabanı |
| Erişilebilirlik | Tek hata noktası | Bir instance düşse de ayakta |
| Dağıtım | Kesinti ya da failover gerekebilir | Rolling dağıtım yapılır |

### Önce elindeki makineyi kullan

Ucuzken dikey büyüt. Node.js süreci JavaScript’i tek thread’de çalıştırır, sekiz çekirdekli makinede tek süreç CPU’nun çoğunu boş bırakır. Yeni makine almadan önce çekirdek başına bir süreç çalıştır (cluster, PM2 ya da birkaç container). Java uygulaması tek süreçte çok çekirdeği kullanır.

### Stateless kontrol listesi

==Stateless, sonraki isteğin herhangi bir instance’ta aynı sonucu vermesidir.==

| Durum nerede? | Çoğaltınca ne olur? | Çözüm |
|---|---|---|
| Session bellekte | Kullanıcı rastgele çıkış yapmış olur | Redis session ya da imzalı token |
| Dosya yerel diskte | Diğer instance dosyayı bulamaz | Object storage (S3) |
| Cache bellekte | Instance’lar farklı değer gösterir | Ortak cache ya da kısa TTL |
| Cron her instance’ta | İş N kez çalışır | Kuyruk, lider seçimi ya da dağıtık kilit |
| WebSocket | Mesaj başka instance’taki kişiye gitmez | Pub/sub backplane |

İşlemlerin idempotent olması da gerekir: load balancer ya da client isteği yeniden deneyebilir.

Sticky session (kullanıcıyı hep aynı instance’a göndermek) stateful uygulamayı geçici olarak kurtarır. Instance düşünce oturum yine kaybolur, yük de dengesiz dağılır.

### Load balancer ne ekler?

İstekleri dağıtır, health check ile bozuk instance’ı havuzdan çıkarır, dağıtımda açık isteklerin bitmesini bekler. L4/L7 farkı ve algoritmalar `be-arch-load-balancer` sorusunda.

### Otomatik ölçekleme

Instance sayısı CPU, istek sayısı ya da kuyruk uzunluğuna göre değişir (Kubernetes HPA, AWS Auto Scaling). Worker’larda CPU yerine kuyruk uzunluğu daha doğru sinyaldir: iş dış servisi beklerken CPU düşük görünür.

### Sıradaki darboğaz

```text
20 instance x 20 bağlantı = 400 PostgreSQL bağlantısı
                            varsayılan max_connections = 100
```

Her bağlantı PostgreSQL’de ayrı bir süreçtir. Araya PgBouncer koy, pool boyutlarını küçült, sonra cache, read replica ve işi kuyruğa alma gelir. Sharding en sondadır.

## Aklında kalsın

- Dikey basit ama tavanlı, yatay dayanıklı ama stateless ister.
- Session, dosya, cron ve socket ortak altyapıya taşınır.
- Node’da önce çekirdekleri doldur.
- Instance çoğalınca veritabanı bağlantısı da çoğalır.

## Tuzaklar

- Session bellekteyken instance eklemek.
- Cron’u her instance’ta çalıştırıp aynı maili üç kez göndermek.
- Yavaşlığın veritabanından geldiğini ölçmeden uygulamayı çoğaltmak.

## Devamı sorulabilir

- WebSocket bağlantılarını yatay nasıl ölçeklersin?
- Zamanlanmış işin tek instance’ta çalışmasını nasıl garanti edersin?
