---
id: net-timeouts-keepalive
baslik: Hangi timeout türleri var? Keep-alive ve bağlantı havuzu gecikmeyi nasıl etkiler?
soru_en: What kinds of timeouts exist on an outgoing HTTP call, and how do keep-alive and connection pools affect latency?
konu: ag
zorluk: orta
onem: iyi
tur: kavram
dakika: 6
etiketler: ["timeout","keep-alive","connection-pool","node","undici"]
kaynaklar: ["repo:software-engineering-roadmap/gates/04-networking.md"]
ilgili: ["be-api-retry-timeout","net-tcp-vs-udp","db-connection-pooling"]
sahip: w5
---
## Soru

Node servisin başka bir servisi çağırıyor. Bazen istekler uzun süre asılı kalıyor, ama karşı servis “ben hızlıyım” diyor. Hangi süreleri ayrı ayrı ayarlarsın? Keep-alive ve havuz boyutu burada ne yapar?

## İpuçları

1. Çağrıyı parçala: havuzda sıra bekleme, bağlanma, TLS, ilk bayt, gövde.
2. Port kapalıysa hata hemen gelir. Güvenlik duvarı paketi sessizce atarsa ne olur?
3. Her istekte yeni bağlantı açarsan kaç gidiş dönüş fazladan ödersin?
4. Karşı servis hızlı ama sen yavaşsan, istek belki henüz yola çıkmadı.

## Kısa cevap

Bağlanma, yanıt bekleme ve toplam süre için ayrı sınır koyarım; tek timeout sorunun yerini gizler. Keep-alive, TCP ve TLS el sıkışmasını her istekte yeniden ödemekten kurtarır. ==Havuz doluysa istek hata vermeden sırada bekler ve karşı servisin ölçümünde hiç görünmez.==

## Cevap

### Süreler

| Süre | Neyi sınırlar | Aşılırsa olası sebep |
|---|---|---|
| Havuz bekleme | Boş bağlantı arama | Havuz küçük ya da bağlantılar sızıyor |
| Connect | TCP ve TLS kurulumu | Güvenlik duvarı, ölü sunucu |
| Header | İlk yanıt satırına kadar | Karşı taraf yavaş |
| Body | İki veri parçası arası | Akış yarıda kaldı |
| Toplam | Hepsi | Kullanıcının bütçesi doldu |

### Üç farklı arıza

```text
port kapalı            -> ECONNREFUSED, hemen
paket düşürülüyor      -> connect timeout dolana kadar sessizlik
bağlanıyor, cevap yok  -> header timeout dolana kadar sessizlik
```

Zaman aşımı koymazsan ikinci ve üçüncü durumda istek dakikalarca asılı kalabilir. Biriken istekler belleği ve bağlantıları tüketir, arıza sana da yayılır.

### Node’da ayar

```js
import { Agent, fetch } from 'undici'

const agent = new Agent({
  connections: 50,            // hedef başına en çok bağlantı
  keepAliveTimeout: 10_000,   // boşta bekleme süresi
  connect: { timeout: 1_000 },
  headersTimeout: 3_000,
  bodyTimeout: 5_000,
})

const res = await fetch('http://pricing:3000/quote', {
  dispatcher: agent,
  signal: AbortSignal.timeout(4_000),   // toplam, havuz beklemesi dahil
})
await res.json()   // gövdeyi oku ki bağlantı havuza dönsün
```

Gövdesi okunmayan ya da iptal edilmeyen yanıt bağlantıyı meşgul tutabilir.

### Keep-alive neden önemli?

TLS 1.3 ile yeni bağlantı 2 gidiş dönüş ister. RTT 50 ms ise her istek 100 ms geç başlar. Açık bağlantıda bu bedel yoktur, TCP de ısınmıştır.

Bir tuzak: ==sunucunun boşta kapatma süresi, istemcininkinden **uzun** olmalı.== Kısa olursa sunucu bağlantıyı kapatırken istemci tam o anda istek yollar ve ara sıra `ECONNRESET` görürsün. Load balancer arkasındaki Node’da `server.keepAliveTimeout` değerini load balancer’ın boşta kalma süresinden büyük yap.

### Gizli kuyruk

Havuzda 10 bağlantı var, her istek 100 ms sürüyor: saniyede en çok 100 istek geçer. 150 gelirse fark sırada birikir. Karşı servis her isteği 100 ms’de cevapladığını ölçer, senin kullanıcın saniyelerce bekler.

Bu yüzden havuz bekleme süresini ayrı metrik yap. Aynı durum veritabanı havuzunda da olur.

## Aklında kalsın

- Bağlanma, yanıt ve toplam süre ayrı ayarlanır.
- Keep-alive el sıkışma bedelini kaldırır.
- Dolu havuz sessizce bekletir, ölç.
- Sunucunun boşta süresi istemciden uzun olsun.

## Tuzaklar

- Her istekte yeni istemci ya da agent oluşturmak.
- Ara sıra gelen `ECONNRESET`’i yalnızca retry ile örtmek.

## Devamı sorulabilir

- Zaman aşımına uğrayan istek karşı tarafta çalışmaya devam eder mi?
- Havuz boyutunu hangi ölçümle seçersin?
