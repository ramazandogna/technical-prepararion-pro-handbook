---
id: net-tcp-vs-udp
baslik: TCP el sıkışması nasıl çalışır? Ne zaman UDP seçersin?
soru_en: Explain the TCP three-way handshake, and the difference between flow control and congestion control. When would you choose UDP instead?
konu: ag
zorluk: orta
onem: sart
tur: karsilastirma
dakika: 7
etiketler: ["tcp","udp","quic","handshake","congestion-control"]
kaynaklar: ["ios:net-tcp-vs-udp"]
ilgili: ["net-http-versions","net-osi-tcpip","net-timeouts-keepalive"]
sahip: w5
---
## Soru

TCP’nin üçlü el sıkışmasını anlat. Flow control ile congestion control arasındaki fark nedir? Hangi işlerde TCP yerine UDP seçersin?

## İpuçları

1. SYN, SYN-ACK, ACK: iki taraf birbirine hangi sayıyı bildiriyor?
2. Flow control bir bilgisayarı, congestion control aradaki ağı korur.
3. Görüntülü aramada yarım saniye geciken bir ses paketi hâlâ işe yarar mı?
4. HTTP/3 UDP kullanıyor ama güvenilir. Güvenilirlik nerede sağlanıyor?

## Kısa cevap

TCP, SYN, SYN-ACK ve ACK ile iki yönün sıra numaralarını eşleştirir, sonra sıralı ve kayıpsız bir bayt akışı sunar. ==Flow control alıcıyı, congestion control ağı taşmaktan korur.== Geç gelen verinin değeri yoksa ya da uygulama kendi güvenilirliğini kuruyorsa UDP seçerim: canlı ses, oyun, DNS, QUIC.

## Cevap

### El sıkışma

```text
istemci                        sunucu
  | SYN, seq=100       ------>  |
  | <------ SYN-ACK, seq=300, ack=101
  | ACK, ack=301       ------>  |
  | veri gönderilebilir         |
```

İki taraf da kendi başlangıç sıra numarasını bildirir ve karşınınkini onaylar. Bu, veri gitmeden önce **bir gidiş dönüş** (RTT) demektir. TLS 1.3 bir RTT daha ekler. Bu yüzden bağlantıyı yeniden kullanmak önemlidir.

### Güvenilirlik

Her baytın sıra numarası vardır. Alıcı aldığını onaylar, onaylanmayan yeniden gönderilir.

Sıralı teslimin bedeli **head-of-line blocking**’dir: ==bir paket kaybolursa arkasından gelenler ulaşmış olsa bile bekler.==

### Flow control ve congestion control

| | Flow control | Congestion control |
|---|---|---|
| Kimi korur | Alıcıyı | Aradaki ağı |
| Sınır | Alıcının bildirdiği pencere (rwnd) | Gönderenin tahmini (cwnd) |
| Belirti | Alıcı uygulama yavaş okuyor | Paket kaybı, artan gecikme |

Gönderen ikisinin küçüğü kadar onaysız veri yollar. Hız yaklaşık `min(rwnd, cwnd) / RTT` olur.

Yeni bağlantı **slow start** ile az veriyle başlar ve her RTT’de artırır. Kayıpta yavaşlar. Linux’un varsayılan algoritması CUBIC’tir. BBR kayıp yerine bant genişliği ve RTT ölçer. ==Yeni bağlantının ilk saniyeleri bu yüzden yavaştır.==

### Kapanış ve TIME_WAIT

Bağlantı FIN ve ACK’lerle kapanır. İlk kapatan taraf bir süre `TIME_WAIT`’te kalır ki geciken paketler yeni bağlantıya karışmasın. Arkadaki servise sürekli kısa bağlantı açan bir proxy bu yüzden port tüketebilir. Çözüm keep-alive’dır.

### UDP

UDP yalnızca port ve sağlama toplamı ekler. El sıkışma, sıra ve yeniden gönderim yoktur.

| İş | Neden UDP |
|---|---|
| Canlı ses, görüntü, oyun | Geç gelen paket işe yaramaz, atlamak daha iyi |
| DNS | Tek küçük soru ve cevap |
| StatsD gibi metrikler | Birkaç kayıp önemsiz, uygulamayı bekletmesin |
| QUIC, HTTP/3 | Güvenilirliği kendi içinde, stream başına kurar |

QUIC; sıra, onay, tıkanıklık kontrolü ve TLS 1.3’ü UDP üstünde, uygulama tarafında yapar. Böylece bir stream’deki kayıp diğerlerini bekletmez.

Dosya indirme, ödeme ve veritabanı bağlantısı gibi eksiksiz gelmesi gereken veride TCP ya da QUIC kullan.

## Aklında kalsın

- Üçlü el sıkışma bir RTT eder.
- Flow control alıcı, congestion control ağ için.
- TCP’de tek kayıp bütün akışı bekletir.
- UDP, “geç kalan işe yaramaz” olan yerde iyidir.

## Tuzaklar

- İki kontrolü aynı şey gibi anlatmak.
- “UDP güvenilmez, kullanılmaz” demek.

## Devamı sorulabilir

- `TIME_WAIT` bir proxy’de portları nasıl bitirir?
- 1 Gbps hattın var ama uzak ülkeye tek bağlantı yavaş. Neden?
