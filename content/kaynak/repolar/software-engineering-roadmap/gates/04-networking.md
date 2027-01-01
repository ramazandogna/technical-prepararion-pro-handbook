# Kapı 04 — Networking

> Durum: ☐ açık · Kanıt: [`evidence/NETWORK.md`](../evidence/NETWORK.md) · Faz: Bildiklerinin içini aç

## Amaç

HTTP kullanmak değil, altındaki katmanların davranışını ve hata modlarını bilmek.

## Neden bu kapı

Dağıtık sistemlerdeki hataların çoğu ağda doğar: timeout, retry, yarım kapanmış
bağlantı, tükenmiş connection pool. Bu katmanları bilmeyen biri için bunlar
"rastgele hata"dır. Bilen için her birinin adı ve çaresi vardır.

Ayrıca "adres çubuğuna yazdığımdan response'a kadar ne oluyor?" sorusu en klasik
mülakat sorusudur ve derinliğin doğrudan ölçüldüğü yerdir.

## Konu anlatımı

<!-- Sıra bu kapıya geldiğinde doldurulacak. -->

Katman zinciri — her katmanın çözdüğü problemi tek cümleyle yazarak başla:

```
Ethernet  → aynı yerel ağdaki iki makine arasında çerçeve taşır
IP        → ağlar arası adresleme ve yönlendirme (güvenilmez, sırasız)
TCP       → güvenilir, sıralı, akış kontrollü bayt akışı
TLS       → kimlik doğrulama + şifreleme
HTTP/1.1  → istek/yanıt semantiği (bağlantı başına bir istek sırası)
HTTP/2    → tek TCP bağlantısında multiplexing (ama TCP head-of-line blocking var)
HTTP/3    → QUIC/UDP üzerinde; HOL blocking'i stream seviyesinde çözer
```

İşlenecek başlıklar:

- **TCP** — three-way handshake, sıra numaraları, akış kontrolü (pencere), tıkanıklık
  kontrolü, `TIME_WAIT` neden var, yarım açık bağlantılar, `keepalive`.
- **UDP** — neyi vermiyor ve bu neden bazen istenen şey.
- **DNS** — recursive/authoritative ayrımı, TTL, caching katmanları, `dns.lookup`
  (thread pool!) vs `dns.resolve`.
- **TLS** — handshake adımları, sertifika zinciri, SNI, session resumption,
  handshake'in latency maliyeti.
- **HTTP semantiği** — idempotency (hangi metot güvenle tekrar edilebilir), cache
  header'ları, `Connection: keep-alive`, chunked transfer.
- **Timeout türleri** — connect / TLS handshake / socket idle / toplam istek.
  Hepsini ayrı ayarlamak gerekir; tek "timeout" ayarı yanıltıcıdır.
- **Retry** — sadece idempotent işlemlerde; exponential backoff + **jitter**;
  retry budget. Jitter'sız retry = retry storm.
- **Connection pooling** — havuz boyutu, kuyruk, `keepAlive`, havuz tükendiğinde
  gerçekte ne olur (sessizce beklemek, en sinsi latency kaynağı).
- **Rate limiting** — token bucket vs sliding window; nerede uygulanır (edge mi app mi).
- **Reverse proxy / load balancer / CDN** — hangi problemi hangisi çözer.
- **Circuit breaker** — düşen upstream'e istek yağdırmayı kesmek.

## Görevler

- [ ] IP → TCP → TLS → HTTP/1.1 → HTTP/2 → HTTP/3 zincirini çıkar; her katmanın çözdüğü problemi tek cümleyle yaz.
- [ ] Nginx → Node API → PostgreSQL zincirini ayağa kaldır.
- [ ] `tcpdump` ile bir TCP handshake ve bir TLS handshake yakala, paketleri açıkla.
- [ ] DNS çözümlemesini `dig` ile adım adım izle.
- [ ] Timeout üret: upstream'i durdur, hangi katmanda ne kadar beklendiğini ölç.
- [ ] Retry + exponential backoff ekle; retry'ın sistemi nasıl daha da batırabileceğini (retry storm) göster.
- [ ] Rate limiter ekle, connection pooling ayarlarını değiştirip latency farkını ölç.
- [ ] Keep-alive açık/kapalı ölçümünü karşılaştır.

## Deneyler

<!-- Doldurulacak. Çekirdek fikirler: -->

1. **Handshake yakalama** — `tcpdump -i any -nn -S 'tcp port 443'`, sonra tek bir
   `curl https://...`. SYN / SYN-ACK / ACK'i işaretle. `curl -v` ile TLS adımlarını eşleştir.
   `curl -w "@curl-format.txt"` ile `time_namelookup` / `time_connect` /
   `time_appconnect` / `time_starttransfer` sürelerini ayrıştır — hangi katman ne kadar sürdü?
2. **Keep-alive ölçümü** — aynı endpoint'e `curl` ile 100 ayrı istek vs tek bağlantı
   üzerinden 100 istek. Fark, her seferinde ödenen TCP + TLS handshake maliyetidir.
   Node'da `http.Agent({ keepAlive: true })` açıp kapatarak ölç.
3. **Timeout katmanları** — upstream'i üç farklı şekilde boz:
   (a) port kapalı → anında `ECONNREFUSED`;
   (b) paketleri drop et (`iptables -A INPUT -p tcp --dport X -j DROP`) → connect timeout'a kadar asılı kalır;
   (c) bağlanır ama yanıt vermez → idle/read timeout devreye girer.
   Üçünde de client ne kadar bekledi? Timeout ayarı yoksa ne kadar bekler? Ölç.
4. **Retry storm** — upstream'i yavaşlat, retry'ı jitter'sız 3 deneme olarak aç.
   Upstream'e giden istek sayısı kaça katlandı? Sonra jitter + circuit breaker ekle, tekrar ölç.
5. **Connection pool tükenmesi** — PostgreSQL pool'unu `max: 2` yap, 50 eşzamanlı
   istek at. Latency nereye gitti? Hata mı aldın, bekledi mi? Bu, üretimdeki en sinsi
   latency kaynağının birebir simülasyonudur.
6. **Nginx önünde** — rate limit (`limit_req`) ekle, aşıldığında client ne görüyor?
   `proxy_read_timeout` değiştirip etkisini ölç.

## Kanıt dosyası

`evidence/NETWORK.md` — içinde:

- Katman tablosu: katman → çözdüğü problem → bu katmanda ne yanlış gidebilir.
- `curl -w` zaman ayrıştırması (DNS / connect / TLS / TTFB).
- Handshake `tcpdump` çıktısı, satır satır yorumlanmış.
- Üç timeout senaryosunun ölçülmüş süreleri.
- Retry storm öncesi/sonrası upstream istek sayısı.
- Connection pool boyutu → latency eğrisi.
- Sonda: **"Adres çubuğuna yazdığımdan response'a kadar"** anlatısı, her adımda
  ne kadar sürdüğü ve ne yanlış gidebileceğiyle birlikte.

## Kapıyı geçme ölçütü

Bir isteğin baştan sona yolunu, **her katmanda ne yanlış gidebileceğiyle birlikte**
anlatabiliyorsun.

## Kaynaklar

- [High Performance Browser Networking](https://hpbn.co/) (Ilya Grigorik) — ücretsiz, tam bu kapının kitabı.
- [What happens when...](https://github.com/alex/what-happens-when) — adres çubuğu sorusunun detaylı cevabı.
- [Julia Evans — networking posts](https://jvns.ca/categories/networking/) · [How DNS works](https://howdns.works/)
- [Cloudflare Learning Center](https://www.cloudflare.com/learning/) — TLS, HTTP/2, HTTP/3, CDN başlıkları.
- [Exponential Backoff and Jitter (AWS)](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/) — retry konusunun referans metni.
- [Nginx dokümantasyonu — `limit_req`, `proxy_*` direktifleri](https://nginx.org/en/docs/)
- [Node.js `http.Agent`](https://nodejs.org/api/http.html#class-httpagent) · [undici](https://undici.nodejs.org/) (timeout ve pool kontrolü daha net)
