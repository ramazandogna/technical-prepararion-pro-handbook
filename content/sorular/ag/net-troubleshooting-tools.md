---
id: net-troubleshooting-tools
baslik: “API çöktü” deniyor ama sunucu sağlıklı. curl çıktısından sorunu bul
soru_en: Users report the API is down, but monitoring says the server is fine. Read this curl output: what is wrong, and how do you narrow it down layer by layer?
konu: ag
zorluk: zor
onem: iyi
tur: hata-bul
dakika: 8
etiketler: ["curl","dig","traceroute","openssl","tls"]
kaynaklar: ["ios:net-troubleshooting-tools"]
ilgili: ["net-tls13-handshake","net-dns-resolution","net-osi-tcpip"]
sahip: w5
---
## Soru

Kullanıcılar `https://api.example.com` için “çöktü” diyor. İzleme ekranı sunucunun sağlıklı olduğunu söylüyor. İlk komutunun çıktısı bu:

```text
$ curl -v https://api.example.com/health
*   Trying 203.0.113.10:443...
* Connected to api.example.com (203.0.113.10) port 443
* ALPN: curl offers h2,http/1.1
* TLSv1.3 (OUT), TLS handshake, Client hello (1):
* TLSv1.3 (IN), TLS handshake, Server hello (2):
* TLSv1.3 (IN), TLS handshake, Certificate (11):
* SSL certificate problem: unable to get local issuer certificate
* Closing connection
curl: (60) SSL certificate problem: unable to get local issuer certificate
```

Sorun ne? Katman katman nasıl daraltırsın?

## İpuçları

1. Yukarıdan oku: IP bulundu mu, bağlantı kuruldu mu, hangi satırda durdu?
2. “Local issuer” bulunamadı: sertifikayı imzalayan ara kuruluş eksik.
3. Tarayıcı eksik halkayı başka yerden bulabilir. `curl` ve mobil uygulama bulamaz.
4. Sunucunun gerçekte hangi zinciri gönderdiğine `openssl s_client -showcerts` ile bak.

## Kısa cevap

DNS ve TCP çalışıyor, hata sertifika doğrulamada. ==Sunucu büyük olasılıkla ara sertifikayı göndermiyor; tarayıcı bunu gizler, `curl` ve mobil istemciler hata verir.== Zinciri `openssl s_client` ile doğrular, sunucuyu tam zinciri gönderecek şekilde ayarlarım.

## Cevap

### Çıktıyı oku

| Satır | Anlamı |
|---|---|
| `Trying 203.0.113.10` | DNS çalıştı |
| `Connected` | TCP ve port tamam |
| `Server hello`, `Certificate` | TLS başladı |
| `unable to get local issuer certificate` | Zincir güvenilen köke ulaşmıyor |

Tarayıcılar ara sertifikaları saklar ya da kendileri indirir. Bu yüzden “bende açılıyor” denir.

### Doğrula ve düzelt

```bash
openssl s_client -connect api.example.com:443 \
  -servername api.example.com -showcerts </dev/null
# "Certificate chain" altında yalnızca 0 numara varsa ara sertifika eksik
```

```text
ssl_certificate     /etc/letsencrypt/live/api.example.com/fullchain.pem;  # cert.pem değil
ssl_certificate_key /etc/letsencrypt/live/api.example.com/privkey.pem;
```

Nginx’i yeniden yükle ve `curl` ile tekrar dene.

Zincir tamamsa diğer olasılık istemcidir: eski kök sertifika listesi ya da trafiği açan kurumsal proxy.

### Katman katman yöntem

```bash
# 1. DNS: doğru IP mi, her resolver aynı cevabı mı veriyor?
dig +short api.example.com
dig @8.8.8.8 +short api.example.com

# 2. Yol: paketler nerede duruyor?
mtr -rw api.example.com

# 3. Port: zaman aşımı mı, ret mi?
nc -vz api.example.com 443

# 4. TLS: zincir, süre, alan adı
openssl s_client -connect api.example.com:443 -servername api.example.com </dev/null

# 5. HTTP: kod, header, yönlendirme
curl -v https://api.example.com/health

# CDN'i atlayıp belirli sunucuya git
curl --resolve api.example.com:443:203.0.113.10 https://api.example.com/health
```

3. adımda ayrım önemlidir: ==“connection refused” makineye ulaştığını ama portu kimsenin dinlemediğini, zaman aşımı ise paketin bir yerde düşürüldüğünü gösterir.== Zaman aşımında önce güvenlik duvarına bak.

Bazı ağlar ICMP’yi kapatır. `ping` başarısız diye sunucuyu kapalı sayma.

### Yavaşlık için

```bash
curl -s -o /dev/null -w 'dns %{time_namelookup} tcp %{time_connect} tls %{time_appconnect} ttfb %{time_starttransfer}\n' https://api.example.com/health
```

### Kullanıcının yerinden bak

Sorunu onların ağından, bölgesinden ve istemcisinden yeniden üret. İzlemeye de tarayıcı dışı bir kontrol ekle: sertifikanın süresini ve tam zincirini her gün doğrulasın.

## Aklında kalsın

- Çıktıda son başarılı satır, sorunun katmanını söyler.
- Ara sertifika eksikse tarayıcı gizler, `curl` gizlemez.
- `fullchain.pem` kullan.
- Refused ile timeout farklı sebepleri gösterir.

## Tuzaklar

- `curl -k` ile doğrulamayı kapatıp sorunu çözülmüş saymak.
- Tarayıcıda açılıyor diye sunucuyu sağlam kabul etmek.

## Devamı sorulabilir

- Sertifika süresini ve zincirini nasıl izlersin?
- Yalnızca bir ülkedeki kullanıcılar ulaşamıyorsa nereden başlarsın?
