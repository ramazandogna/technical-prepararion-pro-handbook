---
id: sd-url-shortener
baslik: Günde milyonlarca yönlendirme yapan bir URL kısaltıcı tasarla
soru_en: Design a URL shortening service like bit.ly. Assume 100M new links per month and a 100:1 read-to-write ratio.
konu: sistem-tasarimi
zorluk: orta
onem: sart
tur: tasarim
dakika: 35
etiketler: ["url-shortener","redis","caching","postgresql","base62"]
kaynaklar: ["ios:sd-url-shortener"]
ilgili: ["sd-interview-framework","sd-caching-strategies","sd-rate-limiting","kapasite-hesabi-alistirmasi"]
sahip: w6
---
## Soru

bit.ly benzeri bir servis tasarla. Kullanıcı kısa link oluşturur, linki açan herkes hedefe yönlenir, link sahibi tıklama sayısını görür. Ayda **100 milyon yeni link** ve **100:1 okuma/yazma oranı** varsay.

## İpuçları

1. Saniyedeki yönlendirmeyi ve 5 yıllık depolamayı hesapla. Base62 ile kaç karakter gerekir?
2. Kısa ve benzersiz kodu, çakışma ya da tahmin edilebilir sıra olmadan nasıl üretirsin?
3. Yönlendirme sıcak yoldur. Tıklama sayımı o yolun üstünde olmalı mı?
4. Yol: CDN, redirect servisi, Redis, veritabanı. Tıklama olayı kuyruğa gider, ayrı toplanır.

## Kısa cevap

Rastgele 7 karakterlik base62 kod ve benzersiz kısıt kullanır, yönlendirmeyi Redis’ten verir, tıklamayı kuyrukla asenkron sayarım. Analitik gerektiği için `302` dönerim. ==Yönlendirme yolu analitiği asla beklemez.==

## Cevap

### Gereksinim

- Fonksiyonel: link oluştur (isteğe bağlı özel ad ve bitiş tarihi), yönlendir, tıklama istatistiği göster.
- Fonksiyonel olmayan: yönlendirme p99 50 ms altı, yüksek erişilebilirlik, kolay tahmin edilemeyen kod. İstatistik dakikalarca gecikebilir.
- Kapsam dışı: link düzenleme, özel alan adı.

### Kaba hesap

```text
yazma     100M / ay                ≈ 40/sn       tepe ~200/sn
okuma     x100                     ≈ 4.000/sn    tepe ~20.000/sn
depolama  100M x 12 x 5 x 500 B    ≈ 3 TB
kod       62^7                     ≈ 3,5 trilyon, 6 milyar link için bol
```

Yazma küçük, okuma büyük. Tasarımın ağırlığı okuma yolunda.

### API

```text
POST /api/links { longUrl, customAlias?, expiresAt? }  -> 201 { code, shortUrl }
GET  /:code                                            -> 302 Location: longUrl
GET  /api/links/:code/stats                            -> { clicks, byDay[] }
```

**301 mi, 302 mi?** `301` kalıcıdır, tarayıcı cache’ler. Yük azalır ama sonraki tıklamaları göremez, hedefi değiştiremezsin. Analitik istendiği için `302`.

### Veri modeli

```sql
CREATE TABLE links (
  code       text PRIMARY KEY,
  long_url   text NOT NULL,
  owner_id   bigint,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz
);
CREATE TABLE link_daily_clicks (
  code  text   NOT NULL,
  day   date   NOT NULL,
  count bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (code, day)
);
```

Erişim deseni “kod ile tek satır”. PostgreSQL de DynamoDB gibi bir key-value deposu da uyar.

### Mimari

```text
okuma  client -> CDN -> LB -> redirect servisi -> Redis --miss--> DB
                                    |
                                    +--(asenkron)--> kuyruk -> toplayıcı -> link_daily_clicks

yazma  client -> LB -> link API -> URL kontrolü -> DB
```

Popüler linkler küçük bir kümedir, bu yüzden Redis hit oranı yüksek olur. Redirect servisi stateless’tır ve yatay çoğalır.

### Derinleşme: kod üretimi

| Yöntem | Artısı | Eksisi |
|---|---|---|
| URL’yi hash’le, 7 karakter al | Basit | Çakışma kontrolü gerekir, aynı URL iki kullanıcıda aynı kodu alır |
| Sayaç + base62 | Çakışmaz | Ardışık, herkes linkleri tarayabilir |
| Karıştırılmış sayaç | Çakışmaz, tahmini zor | Dağıtık id üretimi gerekir |
| Rastgele 7 karakter + `PRIMARY KEY` | En basit | Nadir çakışmada yeniden dene |

Seçimim rastgele kod. 6 milyar link, alanın yüzde 0,2’sinden azını doldurur, yani yeniden deneme çok nadirdir:

```ts
import { randomInt } from 'node:crypto'
const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
const newCode = () =>
  Array.from({ length: 7 }, () => ALPHABET[randomInt(62)]).join('')

async function createLink(longUrl: string) {
  for (let i = 0; i < 5; i++) {
    const code = newCode()
    const r = await db.query(
      'INSERT INTO links (code, long_url) VALUES ($1, $2) ON CONFLICT (code) DO NOTHING',
      [code, longUrl],
    )
    if (r.rowCount === 1) return code
  }
  throw new Error('kod üretilemedi')
}
```

Sayaç seçersen her sunucuya 10.000’lik id bloğu kirala (range lease), her istekte koordinasyon gerekmez.

### Hata senaryoları

| Düşerse | Ne olur? | Önlem |
|---|---|---|
| Redis | Yük DB’ye biner | Kısa timeout, uygulama içi küçük LRU, read replica |
| Kuyruk | Tıklama kaybolabilir | Yönlendirme sürer, kısa süre bellekte tut, kaybı ölç |
| Yazma DB’si | Yeni link açılmaz | Cache ve replica ile yönlendirme sürer |

### Diğer kararlar

- **Viral link**: uygulama içi cache ya da edge’de kısa TTL’li `302`. İkincisi birkaç tıklamanın sayılmamasını kabul eder.
- **Bitiş tarihi**: okurken kontrol et, satırı arka planda temizle. Redis TTL’i bitiş tarihini aşmasın.
- **Kötüye kullanım**: oluşturmayı kullanıcı ve IP bazında sınırla, yalnız `http` ve `https` kabul et, hedefi zararlı site listesine sor, şikâyet yolu ver.

### 10 kat büyürse

Linkleri kodun hash’ine göre shard’la, çok bölgeli okuma kopyaları koy, yönlendirmeyi edge’e taşı.

## Aklında kalsın

- 4.000 okuma/sn, 3 TB, 7 karakter.
- Rastgele kod ve benzersiz kısıt en sade çözüm.
- `302` analitik için, `301` yük için.
- Tıklama kuyruğa, yönlendirme cache’e.

## Tuzaklar

- Tıklama sayısını yönlendirme içinde senkron yazmak.
- Hash’i kısaltıp çakışmayı unutmak.
- Ardışık kodla bütün linkleri taranabilir bırakmak.

## Devamı sorulabilir

- Müşteriye özel alan adını nasıl eklersin?
- Edge’de cache’lenmiş zararlı bir linki nasıl hemen kapatırsın?
