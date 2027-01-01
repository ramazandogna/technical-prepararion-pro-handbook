---
id: be-ops-dns-tls
baslik: Alan adını yeni sunucuya taşı: DNS, TTL ve TLS sertifikası nasıl işler?
soru_en: You are moving a domain to a new server. How do DNS records and TTL work, and how is the TLS certificate validated and renewed?
konu: devops
zorluk: orta
onem: iyi
tur: kavram
dakika: 7
etiketler: ["dns","tls","https","lets-encrypt","certificates"]
kaynaklar: ["sbe:be-ops-dns-tls"]
ilgili: ["net-dns-resolution","net-tls13-handshake","ops-nginx-reverse-proxy"]
sahip: w6
---
## Soru

`app.example.com` adresini yeni bir sunucuya taşıyacaksın. DNS çözümlemesi, kayıt türleri ve TTL nasıl işler? Yeni sunucuda TLS handshake sırasında ne doğrulanır, sertifikayı nasıl yenilersin?

## İpuçları

1. Kayıt değişince kullanıcıların bir kısmı neden hâlâ eski sunucuya gider?
2. Taşımadan bir gün önce hangi değeri düşürmelisin?
3. Tarayıcı sertifikada en az üç şeyi kontrol eder. Hangileri?
4. Sertifika ömrü kısalıyorsa elle yenilemek sürdürülebilir mi?

## Kısa cevap

DNS adı IP’ye çevirir ve cevap TTL süresince cache’lenir; bu yüzden taşımadan önce TTL düşürülür, eski sunucu bir süre açık tutulur. TLS’te client sertifika zincirini, alan adını ve geçerlilik tarihini doğrular. ==Sertifika yenileme otomatik olmalı ve ayrıca izlenmelidir.==

## Cevap

### DNS çözümlemesi

```text
tarayıcı/OS cache -> recursive resolver -> root -> .com -> example.com yetkili sunucusu
                         | TTL boyunca cache'ler
```

| Kayıt | İşi |
|---|---|
| A / AAAA | Ad → IPv4 / IPv6 |
| CNAME | Ad → başka ad. Kök alan adında (`example.com`) kullanılamaz, sağlayıcılar ALIAS sunar |
| MX | Posta sunucusu |
| TXT | Doğrulama, SPF, DKIM |
| NS | Yetkili sunucular |
| CAA | Hangi sertifika otoritesi sertifika verebilir |

### Taşıma planı

```text
T-2 gün   TTL 3600 -> 60. Eski TTL'nin dolmasını bekle
T-1       yeni sunucuyu kur, sertifikayı DNS-01 ile al, hosts dosyasıyla sına
T         A kaydını değiştir
T+1 saat  eski sunucuda trafik bitti mi? Log'a bak
T+2 gün   TTL'yi yükselt, eski sunucuyu kapat
```

```bash
dig +short app.example.com            # kendi resolver'ın
dig @1.1.1.1 app.example.com          # başka resolver, kalan TTL ile
curl -sv --resolve app.example.com:443:203.0.113.9 https://app.example.com/   # DNS'i değiştirmeden sına
```

Bazı client’lar TTL’ye uymaz ya da bağlantıyı uzun süre açık tutar. Eski sunucuyu hemen kapatma.

### TLS 1.3 handshake

```text
client -> ClientHello: desteklenen şifreler, anahtar payı (ECDHE), SNI: app.example.com
server -> ServerHello: anahtar payı, sertifika, imza, Finished
client -> Finished + ilk HTTP isteği                     1 gidiş dönüş
```

Client üç şeyi doğrular:

1. **Zincir**: sertifika → ara sertifika → güvendiği kök.
2. **Ad**: `app.example.com` sertifikanın SAN alanında var mı?
3. **Tarih**: süresi geçmemiş mi?

Sunucu ayrıca handshake’i özel anahtarıyla imzalar, yani sertifikanın gerçekten sahibi olduğunu kanıtlar. ==Asimetrik kriptografi kimlik ve anahtar anlaşması içindir, veri simetrik anahtarla şifrelenir.== ECDHE’de her oturumun anahtarı geçicidir; özel anahtar yarın çalınsa da bugünkü kayıt çözülemez (forward secrecy).

Sık görülen hata: sunucunun yalnız kendi sertifikasını gönderip ara sertifikayı unutması. Tarayıcıda açılır, `curl` ya da mobil uygulamada düşer. Nginx’te `fullchain.pem` kullan.

### Yenileme

Let’s Encrypt sertifikaları uzun süre 90 gün geçerliydi. Süre kısalıyor: varsayılan profil 10 Şubat 2027’de 64 güne, 16 Şubat 2028’de 45 güne iniyor. “60 günde bir yenile” gibi sabit bir cron yetmez hale gelir. Certbot’un kendi zamanlayıcısını kullan, ömrün yaklaşık üçte ikisinde yeniler:

```bash
sudo certbot renew --dry-run
echo | openssl s_client -connect app.example.com:443 -servername app.example.com 2>/dev/null \
  | openssl x509 -noout -enddate
```

Yenilenen dosyayı Nginx’in okuması için `--deploy-hook "systemctl reload nginx"` ekle. Bitiş tarihini dışarıdan izle, 14 gün kala alarm ver.

### HSTS

`Strict-Transport-Security` tarayıcıya “bu alan adına hep HTTPS ile gel” der. Önce kısa `max-age` ile dene. Uzun süre verip HTTPS’i bozarsan kullanıcı siteye giremez.

## Aklında kalsın

- TTL’yi taşımadan **önce** düşür.
- Client zinciri, adı ve tarihi doğrular.
- `fullchain.pem` kullan.
- Yenile, reload et, bitiş tarihini izle.

## Tuzaklar

- Kaydı değiştirip eski sunucuyu aynı dakika kapatmak.
- Sertifika yenilendi ama Nginx reload edilmediği için eskisini sunmaya devam etmesi.

## Devamı sorulabilir

- Wildcard sertifika için hangi doğrulama yöntemi gerekir?
- Kök alan adını CDN’e nasıl yönlendirirsin?
