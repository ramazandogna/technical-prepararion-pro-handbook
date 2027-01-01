---
id: net-dns-resolution
baslik: Bir alan adı nasıl IP’ye çözülür? DNS değişikliği neden saatler sürer?
soru_en: Walk me through resolving api.example.com from a fresh laptop. Which record types matter, and why did your DNS change take hours?
konu: ag
zorluk: orta
onem: sart
tur: kavram
dakika: 6
etiketler: ["dns","ttl","resolver","cname","dig"]
kaynaklar: ["ios:net-dns-resolution"]
ilgili: ["net-what-happens-url","net-troubleshooting-tools","net-tls13-handshake"]
sahip: w5
---
## Soru

Yeni açılmış bir bilgisayar `api.example.com` adresini nasıl çözer? Bir web yayını için hangi kayıt türleri önemlidir? DNS kaydını değiştirdin, bazı kullanıcılar saatlerce eski sunucuya gitti. Neden?

## İpuçları

1. Bilgisayar sırayla kime sorar? Önce kendi önbelleklerini düşün.
2. Recursive resolver cevabı bilmiyorsa kökten başlar: root, `.com`, sonra `example.com`.
3. Root sunucuları IP’yi bilmez, yalnızca bir sonraki sunucunun adresini verir.
4. Her cevabın bir TTL’si vardır. Süre dolmadan kimse yeniden sormaz.

## Kısa cevap

Bilgisayar önce önbelleğe, sonra recursive resolver’a sorar; o da gerekirse root, TLD ve yetkili sunucuyu sırayla dolaşır. ==DNS değişikliği dağıtılmaz, eski cevapların TTL süresi dolunca yeniden sorulur.== Taşımadan bir gün önce TTL’yi düşürürüm.

## Cevap

### Çözümleme yolu

```text
tarayıcı önbelleği -> işletim sistemi, /etc/hosts
  -> recursive resolver (ISS, 1.1.1.1, 8.8.8.8)
       -> root        "com için şu sunuculara sor"
       -> .com TLD    "example.com için şu sunuculara sor"
       -> yetkili     "A 203.0.113.10, TTL 300"
```

Resolver her adımın cevabını TTL süresince saklar. Çoğu sorgu root’a hiç gitmez. Klasik DNS UDP 53 kullanır, tarayıcılar HTTPS üzerinden DNS (DoH) de yapabilir.

### Kayıt türleri

| Kayıt | Ne söyler |
|---|---|
| `A`, `AAAA` | IPv4, IPv6 adresi |
| `CNAME` | Bu ad şu adın takma adıdır |
| `NS` | Bu bölgeden hangi sunucular sorumlu |
| `MX` | E-posta nereye gider |
| `TXT` | SPF, DKIM, alan doğrulama |
| `CAA` | Hangi sertifika kuruluşu sertifika verebilir |
| `HTTPS` | HTTP/3 desteği gibi bağlantı bilgisi |

`CNAME` kök alanda (`example.com`) kullanılamaz, çünkü orada `NS` ve `SOA` kayıtları da bulunur. Sağlayıcılar bunun için ALIAS ya da CNAME flattening sunar.

### Neden saatler sürdü?

“Yayılma” denilen şey önbelleklerin tek tek eskimesidir. TTL 86400 ise bir resolver eski IP’yi bir gün tutabilir. Kaydı değiştirdikten sonra TTL’yi düşürmek geç kalmıştır: eski cevap eski süresiyle saklanmıştır.

İki ek sebep:

- **Olumsuz cevap da saklanır.** Kaydı oluşturmadan önce sorduysan “yok” cevabı `SOA`’daki süre kadar kalır.
- **NS değişikliği** daha yavaştır, TLD tarafındaki TTL’ler genelde uzundur.

Uzun yaşayan uygulamalar da IP’yi bellekte tutabilir. Keep-alive bağlantısı açık kaldığı sürece DNS’e hiç bakılmaz.

### Sorunsuz taşıma

1. Bir gün önce TTL’yi 60 saniyeye indir. Eski TTL süresi kadar bekle.
2. Kaydı değiştir.
3. Eski sunucuyu bir süre açık tut, trafiği bitene kadar izle.
4. TTL’yi yeniden yükselt.

```bash
dig +short api.example.com
dig +trace api.example.com          # root'tan başlayarak yürü
dig @1.1.1.1 api.example.com A      # belirli bir resolver'a sor
```

### Node’da küçük bir ayrıntı

`dns.lookup` işletim sisteminin çözümleyicisini kullanır ve libuv thread havuzunda çalışır. `fetch` ve `http` varsayılan olarak bunu kullanır. `dns.resolve4` ise doğrudan DNS sunucusuna sorar, havuzu kullanmaz ve `/etc/hosts` dosyasına bakmaz.

## Aklında kalsın

- Önbellek, resolver, root, TLD, yetkili sunucu.
- Root yönlendirir, IP’yi bilmez.
- Yayılma önbelleğin eskimesidir.
- Taşımadan önce TTL’yi düşür.

## Tuzaklar

- DNS değişikliğinin sunuculara gönderildiğini söylemek.
- TTL’yi değişiklikle aynı anda düşürmek.

## Devamı sorulabilir

- GeoDNS ile yük dağıtmanın sınırı nedir?
- DNS’te iki IP var, biri çöktü. İstemci ne yapar?
