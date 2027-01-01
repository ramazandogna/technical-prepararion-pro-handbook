---
id: yuk-testi-kirilma-noktasi
baslik: Yük testi yap: sistem nerede ve neden kırılıyor?
soru_en: How would you load test an API and its workers to find the breaking point, and how do you explain why it breaks there?
konu: devops
zorluk: zor
onem: iyi
tur: proje
dakika: 8
etiketler: ["load-testing","k6","performance","latency","postgresql"]
kaynaklar: ["repo:software-engineering-roadmap/gates/10-main-project.md"]
ilgili: ["ops-logs-metrics-traces","hata-enjeksiyonu","kapasite-hesabi-alistirmasi","db-connection-pooling"]
sahip: w6
---
## Soru

API’n saniyede kaç isteği kaldırır? Bir yük testi tasarla, kırılma noktasını bul ve nedenini açıkla. Worker sayısını 1’den 5’e çıkardığında iş hızı neden beş kat artmayabilir?

## İpuçları

1. Her sanal kullanıcı cevabı bekleyip yeni istek atıyorsa, sunucu yavaşlayınca yük de düşmez mi?
2. Ortalama süre iyi görünürken hangi kullanıcılar acı çeker?
3. Yük artıyor ama işlenen istek sayısı artık artmıyorsa bir kaynak dolmuştur. Hangisi?

## Kısa cevap

Sabit istek hızıyla kademeli yük verir, p95, p99, hata oranı ve kaynak kullanımını birlikte izlerim. ==Kırılma noktası, yük arttığı halde işlenen isteğin artmadığı ve gecikmenin fırladığı yerdir.== Nedeni o anda ilk dolan kaynaktır, çoğunlukla veritabanı ya da bağlantı havuzu.

## Cevap

### Açık ve kapalı model

```text
kapalı: 50 kullanıcı, cevap gelince yeni istek  -> sunucu yavaşlarsa yük de azalır
açık:   saniyede 200 istek, cevap beklenmeden   -> gerçek trafiğe benzer
```

Kapalı model sorunu gizler. Gerçek kullanıcılar sunucun yavaşladı diye gelmeyi bırakmaz. Hız hedefleyen `arrival-rate` executor’ını kullan:

```js
import http from 'k6/http'
import { check } from 'k6'

export const options = {
  scenarios: {
    artan: {
      executor: 'ramping-arrival-rate',
      startRate: 50,
      timeUnit: '1s',
      preAllocatedVUs: 200,
      maxVUs: 2000,
      stages: [
        { target: 100, duration: '3m' },
        { target: 200, duration: '3m' },
        { target: 400, duration: '3m' },
        { target: 800, duration: '3m' },
      ],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<300'],
  },
}

export default function () {
  const id = Math.floor(Math.random() * 100000) + 1
  const res = http.get(`${__ENV.BASE_URL}/orders/${id}`)
  check(res, { 'status 200': (r) => r.status === 200 })
}
```

`dropped_iterations` artıyorsa yük üreten makine ya da `maxVUs` yetmiyordur. O zaman k6’yı ölçersin, API’yi değil.

### Gerçeğe benzet

- Üretim boyutuna yakın veri. 1.000 satırlık tabloda index eksikliği görünmez.
- Rastgele id. Hep aynı id istersen cache’i ölçersin.
- Okuma ve yazma oranı gerçek trafikten.
- Yük üreticiyi ayrı makinede çalıştır, önce birkaç dakika ısındır.

### Kırılmayı oku

```text
hedef/sn   gerçekleşen/sn   p95       hata    DB CPU   pool bekleme
100        100              40 ms     %0      %20      0
200        200              45 ms     %0      %38      0
400        390              310 ms    %0      %55      yüksek      <- diz noktası
800        395              4.900 ms  %22     %56      çok yüksek
```

Bu örnek tabloda veritabanı CPU’su yüzde 55’te boş duruyor ama bağlantı havuzunda bekleme var. Demek ki sınır havuz. Büyüt ve yeniden ölç. Ardından başka bir kaynak sınır olur: ==her düzeltme darboğazı kaldırmaz, sonrakine taşır.== Bir seferde tek şeyi değiştir.

### Worker ölçekleme

```text
worker   1     2     3     4     5
job/sn   20    39    55    62    63      (örnek)
```

Doğrusal gitmemesinin nedeni ortak kaynaktır: veritabanı kilidi, dış API’nin hız sınırı, Redis ya da makinenin CPU’su. Worker eklemek yalnız iş worker’da bekliyorsa işe yarar. İş dış API’nin saniyede 60 sınırına takılıyorsa altıncı worker hiçbir şey katmaz.

### Test türleri

| Tür | Soru |
|---|---|
| Load | Beklenen tepede hedefleri tutuyor mu? |
| Stress | Nerede kırılıyor, kırılınca toparlanıyor mu? |
| Spike | Ani 10 katta ne oluyor? |
| Soak | Saatlerce sonra bellek ya da bağlantı sızıyor mu? |

### Sonucu yaz

Ortam, veri boyutu, sürüm (SHA), hedefler, tablo, kırılma noktası, **neden** orası, sıradaki adım. Üç kez çalıştır, tek koşuya güvenme. Üretime ya da başkasının servisine izinsiz yük testi yapma.

## Aklında kalsın

- Sabit istek hızı, sabit kullanıcı değil.
- p95 ve p99, ortalama değil.
- Kırılma: hız sabit, gecikme fırlar.
- İlk dolan kaynak nedendir.
- Tek değişiklik, yeniden ölçüm.

## Tuzaklar

- Aynı makinede hem API hem k6 çalıştırmak.
- Hatalı cevaplar hızlı döndüğü için gecikmenin iyileştiğini sanmak.

## Devamı sorulabilir

- Kırılma noktasını geçen trafikte sistem nasıl davranmalı? (load shedding)
- Yük testini CI’a nasıl koyarsın, dalgalı sonuçla ne yaparsın?
