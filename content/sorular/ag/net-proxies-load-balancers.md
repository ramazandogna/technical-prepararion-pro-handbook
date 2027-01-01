---
id: net-proxies-load-balancers
baslik: Forward ve reverse proxy farkı ne? L4 mü L7 mi, gerçek istemci IP’si nasıl bulunur?
soru_en: What is the difference between a forward and a reverse proxy, how do L4 and L7 load balancers compare, and how does your app get the client's real IP?
konu: ag
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 7
etiketler: ["reverse-proxy","load-balancer","nginx","l4","l7"]
kaynaklar: ["ios:net-proxies-load-balancers"]
ilgili: ["net-osi-tcpip","net-websocket-upgrade","be-rate-limiting-realtime"]
sahip: w5
---
## Soru

Forward proxy ile reverse proxy arasındaki fark nedir? L4 ve L7 load balancer’ı karşılaştır. Uygulaman bunların arkasındayken istemcinin gerçek IP’sini nasıl öğrenir?

## İpuçları

1. Proxy kimin adına çalışıyor: istemcinin mi, sunucunun mu?
2. L4 HTTP’yi okumaz. Tek bir HTTP/2 bağlantısından gelen yüz isteği dağıtabilir mi?
3. `X-Forwarded-For` header’ını istemci de yazabilir. Hangi değere güvenirsin?

## Kısa cevap

Forward proxy istemcinin, reverse proxy sunucunun önünde durur. L4 bağlantıyı IP ve porta göre, L7 isteği yol ve header’a göre dağıtır. ==`X-Forwarded-For`’da yalnızca kendi proxy’lerinin eklediği değere güvenilir, soldaki değeri istemci uydurabilir.==

## Cevap

### İki proxy

```text
Forward:   çalışan -> [şirket proxy'si] -> internet     siteler proxy'nin IP'sini görür
Reverse:   internet -> [nginx] -> uygulama sunucuları   istemci arkayı görmez
```

Reverse proxy TLS’i sonlandırır, yönlendirir, sıkıştırır, önbelleğe alır ve hız sınırı koyar. Nginx, Caddy, Traefik, Envoy ve CDN’ler bu işi yapar.

### L4 ve L7

| | L4 | L7 |
|---|---|---|
| Gördüğü | IP, port | HTTP yolu, header, cookie |
| Dağıttığı | Bağlantı | İstek |
| TLS | Açmadan geçirebilir | Açması gerekir |
| Yetenek | Hızlı, her protokol | Yola göre yönlendirme, retry, WAF |

==Uzun yaşayan HTTP/2 ya da gRPC bağlantısı L4 arkasında tek sunucuya yapışır ve yük dengesiz kalır.== L7 her isteği ayrı dağıtır.

### Dağıtım yöntemleri

- **Round robin:** Sırayla. İstekler benzer süredeyse iyi.
- **Least connections:** En az meşgul olana. Süreler farklıysa iyi.
- **Ağırlıklı:** Güçlü sunucuya daha çok.
- **Consistent hashing:** Aynı anahtar aynı sunucuya. Yerel cache için iyi.

Sağlık kontrolü ve bağlantı boşaltma (draining) ekle. Deploy’da sunucu önce listeden çıkar, eldeki istekleri bitirir, sonra kapanır.

Sticky session, kullanıcıyı hep aynı sunucuya yollar. Sunucu kapanınca bellekteki oturum kaybolur. Oturumu Redis’te tutmak daha sağlamdır.

### Gerçek IP

Her proxy, kendisine bağlananın IP’sini listenin **sonuna** ekler:

```text
istemci sahte yazdı     gerçek istemci    (CDN ekledi)
X-Forwarded-For: 1.2.3.4, 198.51.100.7
```

Sağdan başla, kendi proxy’lerini atla, ilk yabancı adres istemcidir. Express’te güvenilen adım sayısını ver:

```js
app.set('trust proxy', 1)   // önümde tek proxy var
app.get('/ip', (req, res) => res.send(req.ip))
```

`trust proxy` değerini `true` yapma: en soldaki, yani uydurulabilen değer alınır. Böyle bir IP ile hız sınırı koyarsan saldırgan her istekte yeni IP yazar.

Nginx’te karşılığı `set_real_ip_from` ve `real_ip_header`. L4 arkasında HTTP header eklenemez, bunun için PROXY protocol vardır. Uygulama portunu dışarı kapat ki kimse proxy’yi atlayıp doğrudan gelmesin.

## Aklında kalsın

- Forward istemci, reverse sunucu tarafı.
- L4 bağlantı, L7 istek dağıtır.
- `X-Forwarded-For` sağdan okunur.
- Deploy’da önce boşalt, sonra kapat.

## Tuzaklar

- En soldaki `X-Forwarded-For` değerine güvenmek.
- L4’ün HTTP/2 isteklerini eşit dağıtmasını beklemek.

## Devamı sorulabilir

- Sticky session ölçeklemeyi ve deploy’u nasıl etkiler?
- Load balancer’ın kendisi çökerse ne olur?
