---
id: net-http-versions
baslik: HTTP/1.1, HTTP/2 ve HTTP/3 hangi sorunu çözer? Domain sharding hâlâ gerekli mi?
soru_en: What problems does HTTP/2 solve over HTTP/1.1, and what problem remains that HTTP/3 solves? Do domain sharding and bundling still make sense?
konu: ag
zorluk: orta
onem: sart
tur: karsilastirma
dakika: 7
etiketler: ["http","http2","http3","quic","https"]
kaynaklar: ["ios:net-http-versions","sbe:be-api-http"]
ilgili: ["net-tcp-vs-udp","net-what-happens-url","net-tls13-handshake"]
sahip: w5
---
## Soru

Bir HTTP isteğinin adımlarını kısaca anlat. HTTP/2, HTTP/1.1’in hangi sorununu çözer? Hangi sorun kalır ve HTTP/3 onu nasıl çözer? HTTPS bu resimde nerede? Domain sharding ve dosyaları tek pakette toplamak hâlâ mantıklı mı?

## İpuçları

1. HTTP/1.1’de bir bağlantıda aynı anda kaç istek cevap bekleyebilir?
2. HTTP/2 istekleri tek TCP bağlantısında karıştırır. TCP bir paket kaybedince ne yapar?
3. Kaybın yalnızca ilgili isteği bekletmesi için sıralamayı TCP’den kim almalı?
4. Domain sharding daha çok bağlantı açmak içindi. Tek bağlantı çok istek taşıyorsa ne kazandırır?

## Kısa cevap

HTTP/1.1 bağlantı başına tek istek taşır; HTTP/2 tek TCP bağlantısında çok isteği birlikte yürütür ve header’ları sıkıştırır. ==HTTP/2’de tek kayıp paket yine bütün istekleri bekletir, çünkü TCP sıralıdır.== HTTP/3, UDP üstündeki QUIC ile her isteğin akışını bağımsız yapar ve bunu çözer.

## Cevap

### Bir isteğin yolu

```text
DNS -> TCP el sıkışması -> TLS el sıkışması -> istek -> sunucu -> yanıt
                                               bağlantı açık kalır, yeniden kullanılır
```

HTTPS ayrı bir HTTP sürümü değildir. HTTP’nin TLS içinden geçmesidir: gizlilik, bütünlük ve sunucu kimliği ekler.

### Karşılaştırma

| | HTTP/1.1 | HTTP/2 | HTTP/3 |
|---|---|---|---|
| Taşıma | TCP | TCP | QUIC, UDP üstünde |
| Biçim | Metin | İkili frame | İkili frame |
| Aynı anda istek | Bağlantı başına 1 | Çok | Çok |
| Header sıkıştırma | Yok | HPACK | QPACK |
| Kayıp kimi bekletir | O bağlantıyı | Bütün stream’leri | Yalnız o stream’i |
| Yeni bağlantı | TCP + TLS: 2 RTT | 2 RTT | 1 RTT |

Süreler TLS 1.3 içindir.

### HTTP/1.1

Keep-alive ile bağlantı yeniden kullanılır, ama bir yanıt bitmeden sıradaki gelmez. Tarayıcı bunu aşmak için site başına yaklaşık 6 bağlantı açar. Her istekte aynı header’lar yeniden gider.

### HTTP/2

İstekler küçük frame’lere bölünür ve tek bağlantıda karışık gider. Uygulama düzeyindeki bekleme biter.

Server push özelliğini tarayıcılar kaldırdı. Erken ipucu için `103 Early Hints` ya da `preload` kullan.

Kaybın yüksek olduğu mobil ağda tek TCP bağlantısı, altı ayrı HTTP/1.1 bağlantısından kötü davranabilir.

### HTTP/3

- Her stream’in sırası ayrıdır.
- TLS 1.3 QUIC’in içindedir, bağlantı ve şifreleme birlikte kurulur.
- Bağlantı IP ile değil **connection ID** ile tanınır. Wi-Fi’dan mobil ağa geçince kopmaz.

Tarayıcı desteği `Alt-Svc` header’ından ya da DNS `HTTPS` kaydından öğrenir. Kurumsal ağlar UDP 443’ü kapatabilir, tarayıcı o zaman HTTP/2’ye döner.

### Eski hileler

- **Domain sharding:** Bırak. ==Her yeni alan adı ek DNS, TCP ve TLS demektir ve multiplexing’i böler.==
- **Bundling:** Yüzlerce küçük dosya yine pahalıdır: her biri keşfedilmeli, küçük dosya kötü sıkışır. Tek dev dosya yerine sayfaya göre bölünmüş parçalar kullan.

### Nasıl kontrol edersin?

```bash
curl -sI --http2 https://example.com | head -1
curl -s -o /dev/null -w '%{http_version}\n' https://example.com
```

Nginx’in önünde HTTP/2 olması arkadaki Node’un da HTTP/2 konuştuğu anlamına gelmez. Arkası genelde keep-alive HTTP/1.1’dir ve bu yeterlidir.

## Aklında kalsın

- HTTP/1.1: bağlantı başına bir istek.
- HTTP/2: tek bağlantıda çok istek, TCP beklemesi kalır.
- HTTP/3: QUIC, bağımsız stream’ler, 1 RTT.
- Domain sharding artık zararlı.

## Tuzaklar

- “HTTP/2 head-of-line blocking’i tamamen bitirdi” demek.
- Server push önermek.

## Devamı sorulabilir

- Kurumsal bir ağ HTTP/3’ü neden bozabilir?
- gRPC neden HTTP/2 kullanır?
