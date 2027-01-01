---
id: net-ports-sockets
baslik: Container’daki uygulamaya neden ulaşamıyorsun? EADDRINUSE neden çıkar?
soru_en: What identifies a TCP connection? Why can't the host reach a Node app in Docker on port 3000, and why does a restart sometimes give EADDRINUSE?
konu: ag
zorluk: kolay
onem: iyi
tur: hata-bul
dakika: 5
etiketler: ["port","socket","tcp","docker","node"]
kaynaklar: ["ios:net-ports-sockets"]
ilgili: ["net-tcp-vs-udp","net-troubleshooting-tools","be-graceful-shutdown"]
sahip: w5
---
## Soru

Port nedir, bir TCP bağlantısını benzersiz yapan nedir?

Docker içindeki Node uygulaman 3000 portunu dinliyor, ama ana makinede `curl localhost:3000` başarısız. Ayrıca uygulamayı yeniden başlatınca bazen `EADDRINUSE` alıyorsun. İkisini açıkla.

## İpuçları

1. Tek bir 443 portu binlerce istemciye nasıl hizmet ediyor? Bağlantıda başka hangi bilgiler var?
2. Container’ın `127.0.0.1`’i ile ana makineninki aynı şey mi?
3. `EXPOSE 3000` portu gerçekten dışarı açar mı?
4. `EADDRINUSE` portu hâlâ birinin dinlediğini söyler. Kim olabilir?

## Kısa cevap

Port, verinin makinedeki hangi sürece gideceğini söyler; bağlantıyı kaynak IP, kaynak port, hedef IP ve hedef port birlikte tanımlar. ==Container’da uygulama `0.0.0.0` dinlemeli ve port `-p` ile yayınlanmalıdır.== `EADDRINUSE`, genelde eski sürecin portu bırakmadığını gösterir.

## Cevap

### Port ve bağlantı

Port 16 bitlik bir sayıdır. Sunucu sabit bir portu dinler: 443 HTTPS, 5432 PostgreSQL, 6379 Redis. İstemciye işletim sistemi geçici bir port verir, Linux’ta varsayılan aralık 32768-60999’dur.

```text
(10.0.0.5 : 51000) -> (203.0.113.10 : 443)
(10.0.0.5 : 51001) -> (203.0.113.10 : 443)    farklı bağlantı
(10.0.0.9 : 51000) -> (203.0.113.10 : 443)    farklı bağlantı
```

Dört değerden biri farklıysa bağlantı farklıdır. Tek sunucu portu bu yüzden çok sayıda istemciyi taşır.

Tersi sorun olur: bir proxy tek bir arka sunucuya sürekli yeni bağlantı açarsa yalnızca kaynak port değişir ve geçici portlar bitebilir. Keep-alive bunu önler.

Socket ise sürecin bu uçla konuştuğu işletim sistemi nesnesidir.

### Docker

**1. Uygulama yalnızca kendini dinliyor.** `127.0.0.1` container’ın kendi içidir, dışarıdan ulaşılmaz.

```js
server.listen(3000, '0.0.0.0')
```

**2. Port yayınlanmamış.** `EXPOSE` yalnızca belgedir.

```bash
docker run -p 127.0.0.1:3000:3000 api   # ana makinede yalnız yerelden erişilir
docker run -p 3000:3000 api             # ana makinenin bütün arayüzlerinden erişilir
```

Compose içinde bir servis diğerine **servis adıyla** ulaşır: `http://api:3000`, `redis://redis:6379`. Orada `localhost` container’ın kendisidir.

### EADDRINUSE

```bash
lsof -iTCP:3000 -sTCP:LISTEN     # macOS ve Linux
ss -tlnp | grep 3000             # Linux
```

Sık sebepler: kapanmamış geliştirme sunucusu, arka planda kalan süreç ya da eski sürüm kapanmadan yenisinin başlaması.

Kalıcı çözüm `SIGTERM` gelince dinlemeyi düzgün kapatmaktır:

```js
process.on('SIGTERM', () => {
  server.close(() => process.exit(0))
})
```

`TIME_WAIT`’teki eski bağlantılar çoğu zaman suçlu değildir. Node dinlerken `SO_REUSEADDR` kullanır ve porta yeniden bağlanabilir.

## Aklında kalsın

- Bağlantı dört değerle tanınır.
- Container’da `0.0.0.0` dinle.
- `EXPOSE` belgedir, `-p` yayınlar.
- Compose’da `localhost` değil servis adı.

## Tuzaklar

- Başka container’a `localhost` ile ulaşmaya çalışmak.
- Portu kimin tuttuğuna bakmadan rastgele süreç öldürmek.

## Devamı sorulabilir

- Proxy’de geçici portlar biterse hangi hatayı görürsün?
- İki Node süreci aynı portu nasıl paylaşır?
