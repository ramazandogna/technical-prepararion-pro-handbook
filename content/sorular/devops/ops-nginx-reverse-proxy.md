---
id: ops-nginx-reverse-proxy
baslik: Nginx’ten sonra IP hep 127.0.0.1 ve WebSocket bozuk. Neden?
soru_en: Why put Nginx in front of an app, and what does a minimal production config look like? After adding it, every client IP is 127.0.0.1 and WebSockets fail. Why?
konu: devops
zorluk: orta
onem: iyi
tur: hata-bul
dakika: 7
etiketler: ["nginx","reverse-proxy","tls","websocket","spring","express"]
kaynaklar: ["ios:ops-nginx-reverse-proxy","sbe:be-ops-nginx"]
ilgili: ["be-arch-load-balancer","be-ops-dns-tls","net-proxies-load-balancers","net-websocket-upgrade"]
sahip: w6
---
## Soru

Uygulamanın önüne reverse proxy olarak Nginx koydun. Artık log’da her client’ın IP’si `127.0.0.1` ve WebSocket bağlantıları açılmıyor. Nedenini açıkla. Nginx’in neden orada olduğunu ve asgari üretim ayarını da göster.

## İpuçları

1. TCP bağlantısını uygulamaya kim açıyor artık?
2. Nginx gerçek client IP’sini uygulamaya hangi yolla söyleyebilir? Uygulama buna ne zaman inanmalı?
3. WebSocket, yükseltme isteyen bir HTTP isteğiyle başlar. Hangi iki header gerekir?
4. Uzun süre sessiz kalan bağlantıyı hangi süre ayarı kapatır?

## Kısa cevap

Uygulamaya bağlanan artık Nginx’tir; gerçek IP `X-Forwarded-For` ile taşınır ve uygulama yalnız kendi proxy’sine güvenecek şekilde ayarlanır. WebSocket için `Upgrade` ve `Connection` header’ları elle geçirilir. ==Client’tan gelen `X-Forwarded-For` değerine körlemesine güvenilmez.==

## Cevap

### Reverse proxy ne iş yapar?

Forward proxy client’ı temsil eder (şirket çıkış proxy’si). Reverse proxy sunucuyu temsil eder:

- TLS’i sonlandırır, HTTP’yi HTTPS’e yönlendirir.
- Birden çok süreç ya da container arasında yük dağıtır.
- Statik dosya sunar, sıkıştırır, cache başlığı ekler.
- Yavaş client’ı tamponlar, uygulama thread’i boşuna beklemez.
- Gövde boyutu, hız sınırı ve timeout uygular. Uygulama internete doğrudan açılmaz.

### Asgari ayar

```text
map $http_upgrade $connection_upgrade {
  default upgrade;
  ''      '';
}

upstream api {
  server 127.0.0.1:3000;
  server 127.0.0.1:3001;
  keepalive 32;
}

server {
  listen 443 ssl;
  http2 on;
  server_name app.example.com;
  ssl_certificate     /etc/letsencrypt/live/app.example.com/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/app.example.com/privkey.pem;
  add_header Strict-Transport-Security "max-age=31536000" always;
  client_max_body_size 10m;

  location / {
    proxy_pass http://api;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection $connection_upgrade;
    proxy_read_timeout 60s;
  }
}

server {
  listen 80;
  server_name app.example.com;
  return 301 https://$host$request_uri;
}
```

Sürüm notları:

- `listen 443 ssl http2` yazımı 1.25.1’den beri eski sayılır, yerine `http2 on;` kullanılır.
- 1.29.7’den beri `proxy_http_version` varsayılanı 1.1’dir ve upstream keepalive açıktır. Dağıtım paketleri daha eski olabildiği için satırı açık yazmak güvenlidir.

### Belirti 1: IP hep 127.0.0.1

```text
client 203.0.113.7 --TCP--> Nginx --TCP (127.0.0.1)--> uygulama
                            X-Forwarded-For: 203.0.113.7
```

Uygulamaya proxy’ye güvenmesini söylemen gerekir:

```ts
app.set('trust proxy', 1) // Express: önümde tek proxy var
```

```yaml
server:
  forward-headers-strategy: framework   # Spring Boot
```

Express’te sayı, güvendiğin proxy adedidir. `true` yazarsan en soldaki, yani client’ın uydurabildiği değere inanırsın. Hız sınırı ve audit log bu IP’ye bağlıysa saldırgan her istekte yeni IP gösterir. En dıştaki Nginx’te `X-Forwarded-For` değerini `$remote_addr` ile **ezmek** de bunu kapatır. Spring’de `framework` seçeneği header’ı olduğu gibi kullanır, uygulama portunu dışarı açma.

### Belirti 2: WebSocket açılmıyor

`Upgrade` ve `Connection` yalnız iki komşu arasında geçerli (hop-by-hop) header’lardır, proxy bunları kendiliğinden iletmez. Yukarıdaki `map`, yalnız yükseltme isteyen istekte `Connection: upgrade` gönderir. Her isteğe sabit `upgrade` yazmak normal isteklerde upstream keepalive’ı bozar.

Bağlantı açılıp 60 saniye sonra kopuyorsa sebep `proxy_read_timeout`’tur. Süreyi uzat ya da 30 saniyede bir ping gönder.

### İşletme

```bash
sudo nginx -t && sudo systemctl reload nginx   # önce sözdizimi, sonra yumuşak yenileme
sudo tail -f /var/log/nginx/error.log
```

- **502**: upstream kapalı ya da bağlantıyı reddetti. Uygulama ayakta mı, port doğru mu?
- **504**: upstream süresinde cevap vermedi. Yavaş sorgu ya da asılı çağrı ara.
- **413**: gövde `client_max_body_size` sınırını aştı.

## Aklında kalsın

- TLS, yük dağıtımı, tampon ve sınırlar proxy’de.
- Gerçek IP header’la gelir, yalnız kendi proxy’ne güven.
- WebSocket: `Upgrade`, `Connection`, HTTP/1.1, uzun timeout.
- 502 ulaşamadı, 504 bekledi.

## Tuzaklar

- `trust proxy: true` yazıp sahte IP’ye kapı açmak.
- `nginx -t` çalıştırmadan reload etmek.

## Devamı sorulabilir

- İki instance’ın önünde Nginx ile kesintisiz dağıtımı nasıl yaparsın?
- Birden çok instance’ta WebSocket mesajı doğru kullanıcıya nasıl gider?
