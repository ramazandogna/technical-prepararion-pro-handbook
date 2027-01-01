---
id: sd-interview-framework
baslik: Sistem tasarımı görüşmesinde 45 dakikayı nasıl yönetirsin?
soru_en: You have 45 minutes to design a system. Walk me through how you would structure them, and show a quick capacity estimate.
konu: sistem-tasarimi
zorluk: kolay
onem: sart
tur: tasarim
dakika: 10
etiketler: ["system-design","requirements","estimation","interview"]
kaynaklar: ["ios:sd-interview-framework","sbe:be-arch-system-design"]
ilgili: ["kapasite-hesabi-alistirmasi","sd-url-shortener","ip-clarifying-requirements","ip-time-management"]
sahip: w6
---
## Soru

“Bir sistem tasarla, 45 dakikan var.” Bu süreyi nasıl bölersin? Kısa bir kapasite hesabı da yap ve hesabın hangi kararı değiştirdiğini söyle.

## İpuçları

1. İlk beş dakikada kutu çizme. Hangi bilgi olmadan hiçbir kutunun anlamı olmaz?
2. Gereksinimleri ikiye ayır: sistem ne yapar, ne kadar iyi yapmalı?
3. Yalnız karar değiştiren sayıları hesapla: saniyedeki istek, depolama, okuma/yazma oranı. Bir gün yaklaşık 10⁵ saniyedir.
4. Sıra: gereksinim, hesap, API, veri modeli, mimari, derinleşme, ödünleşimler.

## Kısa cevap

Önce gereksinimi netleştirir, kaba hesap yapar, sonra API ve veri modelinden mimariye geçerim. Son bölümde bir iki darboğaza iner, ödünleşimleri ve hata senaryolarını anlatırım. ==Her kutu bir gereksinime ya da bir sayıya cevap vermelidir.==

## Cevap

### Zaman planı

| Dakika | Adım | Çıktı |
|---|---|---|
| 0-7 | Gereksinim | 3-5 kullanım, kapsam dışı listesi, hedefler |
| 7-11 | Kaba hesap | istek/sn, depolama, okuma/yazma oranı |
| 11-15 | API | birkaç endpoint ve ana alanları |
| 15-20 | Veri modeli | tablolar, anahtar, index |
| 20-30 | Mimari | uçtan uca çalışan en basit akış |
| 30-42 | Derinleşme | bir iki zor nokta |
| 42-45 | Kapanış | ödünleşim, hata, 10 kat büyüme |

Planı sesli söyle: “Önce gereksinim ve sayıları netleştireyim, sonra API ve veri modeline geçeceğim.” Mülakatçı seni yönlendirebilir.

### 1. Gereksinim

- **Fonksiyonel**: sistem ne yapar? “Kullanıcı link kısaltır, herkes açabilir, sahibi tıklamayı görür.”
- **Fonksiyonel olmayan**: ölçek, gecikme hedefi, erişilebilirlik, tutarlılık, veri saklama süresi, güvenlik.
- “Özel alan adını kapsam dışı bırakıyorum” demek bir mühendislik kararıdır.

### 2. Kaba hesap

```text
10M günlük kullanıcı x 10 okuma  = 100M okuma/gün
100M / 86.400 sn                 ≈ 1.200 okuma/sn, tepe 3-5 kat ≈ 5.000/sn
1M yazma/gün x 500 B             = 0,5 GB/gün ≈ 180 GB/yıl
okuma : yazma                    = 100 : 1
```

Bu sayılar ne söylüyor? 180 GB tek PostgreSQL’e rahat sığar, yani sharding’e gerek yok. 100:1 oran cache ve read replica’nın işe yarayacağını gösterir. ==Karar değiştirmeyen hesabı yapma.==

### 3 ve 4. API ve veri modeli

`POST /links { longUrl } → 201 { code }` gibi birkaç satır yeter. Idempotency ve sayfalama burada belli olur. Sonra erişim desenini yaz: “kod ile tek satır okuma”. SQL mi NoSQL mi sorusunun cevabı bu desenden çıkar.

### 5. Mimari: basit başla

```text
client -> load balancer -> stateless app -> PostgreSQL
                                |
                                +-> cache / kuyruk / CDN: yalnız bir sayı ya da gereksinim isterse
```

### 6. Derinleşme

Zor noktayı seç: hot key, fan-out, tutarlılık, id üretimi. Ya da sor: “Depolamaya mı, akışa mı ineyim?” Her kutu için “bu düşerse ne olur?” sorusunu burada cevapla.

### 7. Kapanış

- Seçmediğin alternatifi ve nedenini söyle.
- En büyük tek hata noktası (SPOF) nerede?
- Ölçek 10 katına çıkarsa ilk ne kırılır?
- Sistem bozulursa hangi üç grafiğe bakarsın?

### Örnek: sipariş sistemi bir dakikada

Gereksinim sipariş verme ve stoğun eksiye düşmemesi. Yazma yolu tutarlılık ister, ürün listeleme cache’lenebilir. Ödeme dış servistir, yani zaman aşımı ve idempotency derinleşme konusudur. Ayrıntısı `siparis-stok-odeme-tasarimi` sorusunda.

### İşe yarar büyüklükler

- 1 gün ≈ 10⁵ saniye.
- 1 milyon kullanıcı × günde 10 istek ≈ 115 istek/sn.
- 1 KB × 100 milyon kayıt ≈ 100 GB.
- Aynı veri merkezinde ağ gidiş dönüşü yaklaşık 0,5 ms, kıtalar arası 100-150 ms.
- Tek PostgreSQL, iyi index’lenmiş basit sorgularda saniyede binlerce isteği taşır.

## Aklında kalsın

- Gereksinim ve sayı olmadan kutu çizme.
- API ve veri modeli mimariden önce gelir.
- Basit başla, darboğaz görününce büyüt.
- “En iyi teknoloji” değil, ödünleşim anlat.
- Birkaç dakikada bir mülakatçıya yön sor.

## Tuzaklar

- Gereksinim sormadan microservice, Kafka ve Kubernetes çizmek.
- On beş dakikayı hiçbir kararı değiştirmeyen hassas aritmetiğe harcamak.
- Mülakatçının neyle ilgilendiğini sormadan monolog yapmak.

## Devamı sorulabilir

- Yük 10 kat daha ani gelseydi hesabın nasıl değişirdi?
- B2B SaaS’ta hangi fonksiyonel olmayan gereksinim genelde ağır basar?
