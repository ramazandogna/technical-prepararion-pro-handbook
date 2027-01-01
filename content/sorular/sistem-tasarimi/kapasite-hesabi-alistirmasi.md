---
id: kapasite-hesabi-alistirmasi
baslik: Kâğıt üstünde kapasite hesabı: kaç istek, kaç GB, hangi darboğaz?
soru_en: Do a back-of-the-envelope estimate for a photo-sharing app: requests per second, storage, bandwidth, and the first bottleneck.
konu: sistem-tasarimi
zorluk: kolay
onem: iyi
tur: kod
dakika: 8
etiketler: ["estimation","capacity","system-design","caching"]
kaynaklar: ["repo:software-engineering-roadmap/gates/09-system-design.md"]
ilgili: ["sd-interview-framework","sd-scaling-load-balancing","sd-caching-strategies"]
sahip: w6
---
## Soru

Bir fotoğraf paylaşım uygulaması için üç dakikada hesap yap:

- 2 milyon günlük aktif kullanıcı (DAU)
- Kişi başına günde 30 fotoğraf görüntüleme, 0,2 fotoğraf yükleme
- Fotoğraf ortalama 300 KB, metadata 1 KB

Saniyedeki okuma ve yazma, yıllık depolama ve tepe bant genişliği ne? İlk darboğaz nerede? Cache hit oranı yüzde 80 olursa veritabanı yükü ne olur?

## İpuçları

1. Bir günü 10⁵ saniye say. Hata payı yüzde 15, bu iş için yeterli.
2. Ortalamayı bul, tepe için 3-5 ile çarp.
3. Fotoğraf ile metadata’yı ayrı hesapla. Aynı yerde saklanmaları gerekmez.
4. Hit oranı yüzde 80 ise istekler kaç kat azalır?

## Kısa cevap

Yaklaşık 600 okuma/sn (tepe 3.000), 4 yazma/sn, yılda 44 TB fotoğraf ve 150 GB metadata çıkar. Darboğaz veritabanı değil bant genişliğidir, fotoğraflar object storage ve CDN’den verilmelidir. ==Hesabın amacı sayı değil, bu kararı görmektir.==

## Cevap

### Adım adım

```text
okuma     2M x 30   = 60M/gün  / 10^5 sn   ≈ 600/sn     tepe x5 ≈ 3.000/sn
yazma     2M x 0,2  = 400K/gün / 10^5 sn   ≈ 4/sn       tepe x5 ≈ 20/sn

fotoğraf  400K x 300 KB = 120 GB/gün  x 365 ≈ 44 TB/yıl
metadata  400K x 1 KB   = 0,4 GB/gün  x 365 ≈ 150 GB/yıl

çıkış     3.000/sn x 300 KB = 900 MB/sn ≈ 7 Gbit/sn
```

### Sayılar ne karar verdiriyor?

| Sayı | Karar |
|---|---|
| 4 yazma/sn | Tek PostgreSQL primary bol bol yeter, sharding yok |
| 150 GB/yıl metadata | Veritabanında kalır |
| 44 TB/yıl fotoğraf | Object storage, veritabanında tutulmaz |
| 7 Gbit/sn | Uygulama sunucusundan geçirme, CDN kullan |
| 150:1 okuma/yazma | Cache işe yarar |

### Cache’in etkisi

```text
DB'ye giden = istek x (1 - hit oranı)

3.000/sn, %80 hit  ->   600/sn
3.000/sn, %95 hit  ->   150/sn
```

Hit oranı yüzde 80’den 95’e çıkınca yük dörtte bire iner. ==Hit oranını değil kaçan oranı düşün: yüzde 20’den yüzde 5’e.== Tersi de doğru: cache kapanırsa veritabanı bir anda beş kat yük görür.

### Gecikme ile eşzamanlılık

Little yasası: `eşzamanlı istek = istek/sn x süre`.

```text
3.000/sn x 0,05 sn  = 150 istek aynı anda
3.000/sn x 0,5 sn   = 1.500 istek aynı anda
```

İstek sayısı değişmeden süre on kat uzarsa gereken thread ve bağlantı da on kat artar. Yavaş bir bağımlılığın havuzları neden tükettiğini bu açıklar.

### Ezberlenecek birkaç büyüklük

- 1 milyon DAU × 10 istek ≈ 115/sn.
- 1 KB × 100 milyon ≈ 100 GB.
- 1 Gbit/sn ≈ 125 MB/sn.
- Yüzde 99,9 erişilebilirlik ≈ ayda 43 dakika kesinti.

### Mülakatta

Yuvarla ve varsayımı söyle: “Tepeyi beş kat alıyorum, kampanya varsa daha fazla olur.” Mülakatçı sayını düzeltirse hesap sana zaman kazandırmış demektir. Kendi sisteminde ölçtüğün bir sayı, ezberlenmiş her sayıdan değerlidir.

## Aklında kalsın

- Gün ≈ 10⁵ saniye, tepe 3-5 kat.
- Büyük dosya ile metadata’yı ayır.
- Kaçan oran yükü belirler.
- Eşzamanlılık = hız × süre.
- Her sayıdan bir karar çıkar.

## Tuzaklar

- Bayt ile biti karıştırmak (8 kat hata).
- Yalnız ortalamaya göre plan yapmak.
- Replikasyon ve yedek kopyalarını depolamaya eklememek.

## Devamı sorulabilir

- Küçük resim (thumbnail) üç boyutta üretilirse depolama nasıl değişir?
- Trafik günün dört saatine sıkışırsa tepe ne olur?
