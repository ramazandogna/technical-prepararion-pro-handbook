---
id: be-arch-load-balancer
baslik: Load balancer isteği hangi sunucuya göndereceğine nasıl karar verir?
soru_en: How does a load balancer work? Compare L4 and L7, the common algorithms, health checks and TLS termination.
konu: sistem-tasarimi
zorluk: orta
onem: iyi
tur: kavram
dakika: 6
etiketler: ["load-balancing","nginx","l4","l7","tls","health-check"]
kaynaklar: ["sbe:be-arch-load-balancer"]
ilgili: ["sd-scaling-load-balancing","net-proxies-load-balancers","ops-nginx-reverse-proxy","ops-health-checks"]
sahip: w6
---
## Soru

Load balancer bir isteği hangi instance’a göndereceğine nasıl karar verir? L4 ve L7 farkını, algoritmaları, health check’i ve TLS’in nerede çözüleceğini anlat.

## İpuçları

1. Yalnız IP ve port gören bir aygıt `/api` isteğini ayırabilir mi?
2. Bazı istekler 10 ms, bazıları 10 saniye sürüyorsa sırayla dağıtmak adil mi?
3. Instance çalışıyor ama veritabanına ulaşamıyorsa trafik almalı mı?
4. Load balancer’ın kendisi düşerse ne olur?

## Kısa cevap

L4 bağlantıyı IP ve porta göre, L7 isteği path, header ve cookie’ye göre yönlendirir. Algoritma yükü dağıtır, health check bozuk instance’ı havuzdan çıkarır, TLS çoğunlukla load balancer’da çözülür. ==İstek süreleri çok farklıysa round robin yerine least connections seç.==

## Cevap

### L4 ve L7

| | L4 (TCP/UDP) | L7 (HTTP) |
|---|---|---|
| Gördüğü | IP, port | Path, header, cookie, metot |
| Birimi | Bağlantı | İstek |
| Yapabildiği | Hızlı iletme, her protokol | Path yönlendirme, retry, TLS, cache |
| Örnek | AWS NLB | AWS ALB, Nginx, Envoy |

Aradaki fark uzun bağlantıda görünür. gRPC tek HTTP/2 bağlantısından yüzlerce istek geçirir. L4, bağlantıyı bir instance’a verir ve bütün istekler oraya gider. L7 her isteği ayrı dağıtır.

### Algoritmalar

- **Round robin**: sırayla. İstekler birbirine benziyorsa yeter.
- **Weighted**: güçlü makineye daha çok pay.
- **Least connections**: en az açık bağlantısı olana. Süreler değişkense uygundur.
- **IP hash / consistent hashing**: aynı client ya da key hep aynı yere. Yerel cache ya da yapışkanlık için.
- **Rastgele iki adaydan az yüklü olan**: çok sayıda load balancer birlikte çalışırken hepsinin aynı “en boş” sunucuya yığılmasını önler.

```text
upstream api {
  least_conn;
  server 10.0.0.11:3000 max_fails=3 fail_timeout=10s;
  server 10.0.0.12:3000 max_fails=3 fail_timeout=10s;
  server 10.0.0.13:3000 backup;
}
server {
  listen 443 ssl;
  location /api/ { proxy_pass http://api; }
  location /     { root /srv/web; try_files $uri /index.html; }
}
```

### Health check

- **Pasif**: gerçek isteklerin hatasına bakar. Yukarıdaki `max_fails` budur.
- **Aktif**: düzenli olarak `/readyz` gibi bir ucu çağırır. Kullanıcı hata görmeden fark eder. Açık kaynak Nginx’te yerleşik değildir, bulut load balancer’larda ve HAProxy’de vardır.

Yeni açılan instance’a hemen tam pay vermek soğuk cache’le boğulmasına yol açabilir, destekleniyorsa slow start kullan. Kapanan instance için connection draining süresi ver.

==Yanlış kurulmuş health check, bütün instance’ları aynı anda “bozuk” sayıp siteyi kapatabilir.== Bu yüzden birçok load balancer hepsi bozuk görünüyorsa trafiği yine dağıtır.

### TLS nerede biter?

```text
termination   client ==TLS==> LB --HTTP--> app       tek yerde sertifika, içerisi şifresiz
re-encrypt    client ==TLS==> LB ==TLS==> app        LB içeriği görür, iç ağ da şifreli
passthrough   client ======TLS======> app            LB içeriği göremez, L4 kalır
```

Termination uygulamayı sadeleştirir. İç ağa güvenmiyorsan ya da mevzuat istiyorsa yeniden şifrele. Uygulamanın gerçek IP’yi ve `https` bilgisini görmesi için `X-Forwarded-For` ve `X-Forwarded-Proto` gerekir.

### Load balancer tek hata noktası olmasın

Yönetilen servis kullan ya da iki makineyi ortak sanal IP ile çalıştır (keepalived). Bölgeler arası dağıtım DNS ile yapılır, orada geçiş hızı TTL’ye bağlıdır.

## Aklında kalsın

- L4 bağlantı, L7 istek dağıtır.
- Süreler farklıysa least connections.
- Aktif health check, hatayı kullanıcıdan önce görür.
- TLS biten yerde içerik okunur.

## Tuzaklar

- gRPC ya da WebSocket’i L4 arkasında dengeli dağılıyor sanmak.
- Retry’ı load balancer’da açıp ödeme gibi `POST` isteklerini iki kez göndermek.

## Devamı sorulabilir

- Sticky session’ın bedeli ne?
- Uzun ömürlü WebSocket bağlantılarında yeni instance’a yük nasıl kayar?
