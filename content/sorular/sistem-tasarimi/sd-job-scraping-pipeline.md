---
id: sd-job-scraping-pipeline
baslik: İş ilanlarını toplayıp adaylarla eşleştiren bir sistem tasarla
soru_en: Design a system that scrapes job postings from about 200 sites daily, normalises and deduplicates them, and matches them to user profiles.
konu: sistem-tasarimi
zorluk: zor
onem: sart
tur: tasarim
dakika: 40
etiketler: ["scraping","bullmq","redis","puppeteer","deduplication","pgvector"]
kaynaklar: ["ios:sd-job-scraping-pipeline"]
ilgili: ["job-queue-tasarimi","sd-queues-async","sd-notification-service","beh-dd-scraping-system"]
sahip: w6
---
## Soru

Yaklaşık 200 ilan sitesi ve şirket kariyer sayfasını **her gün** tarayan, ilanları ortak biçime çeviren, tekrarları birleştiren ve kullanıcı profilleriyle **eşleştiren** bir sistem tasarla. Güçlü eşleşmede kullanıcıya haber ver. Bazı siteler headless browser istiyor, bazıları hızlı istek atanı engelliyor.

## İpuçları

1. İşi kuyrukla bağlanan aşamalara böl: keşfet, indir, ayrıştır, normalize et, tekilleştir, eşleştir, bildir.
2. Headless browser pahalı. Site başına ve toplamda eşzamanlılığı nasıl sınırlarsın?
3. Aynı ilan üç sitede biraz farklı metinle çıkıyor. Önce ucuz, sonra bulanık eşleşmeyi nasıl yaparsın?
4. Site HTML’ini değiştirdi, ayrıştırıcı boş dönüyor. Bunu kim, ne zaman fark eder?

## Kısa cevap

Hattı kuyruklarla aşamalara böler, ucuz HTTP indirici ile pahalı browser havuzunu ayırır, her aşamayı idempotent yaparım. Ham HTML’i saklarım, tekrarları önce kesin anahtar sonra metin parmak iziyle bulurum. ==Maliyeti istek sayısı değil, browser süresi belirler.==

## Cevap

### Gereksinim

- Fonksiyonel: kaynak başına zamanlanmış tarama, ortak şema, kaynaklar arası tekilleştirme, profil eşleştirme, bildirim, kalkan ilanı kapalı işaretleme.
- Fonksiyonel olmayan: siteye saygı (robots.txt, kullanım şartları, alan adı başına hız sınırı), site değişikliğine dayanıklılık, 24 saat tazelik, maliyet kontrolü.

### Kaba hesap

```text
200 kaynak x 500 ilan        = 100 bin ilan/gün, çoğu değişmemiş
sayfa indirme 100-300 bin/gün ≈ 1-4 istek/sn
browser'lı sayfa 2-5 sn. Günde 50 bin sayfa x 4 sn = 200 bin sn ≈ sürekli 2-3 sayfa
```

Trafik küçük. Asıl sorun güvenilirlik ve kaynak başına nezaket.

### Hat

```text
zamanlayıcı -> keşif -> indirme -> ayrıştırma -> tekilleştirme -> eşleştirme -> bildirim
                          |  \
               HTTP havuzu   browser havuzu (az sayıda)
                          |
                     ham HTML -> S3
```

1. **Zamanlayıcı** kaynak başına günde bir job açar. Sabit job id (`crawl-acme-2027-01-01`) aynı işin iki kez eklenmesini önler.
2. **Keşif** liste sayfalarını okur, yeni ya da değişmiş URL’ler için indirme job’ı açar.
3. **İndirme** iki havuzdur. Statik sayfa ve JSON API için ucuz HTTP, yalnız `needs_browser` kaynaklar için Puppeteer ya da Playwright. İkisi de alan adı başına hız sınırından geçer.
4. **Ayrıştırma** kaynak adaptörüyle yapılır. Sayfada JSON-LD `JobPosting` varsa önce onu kullan, CSS selector’dan daha kararlıdır.
5. **Tekilleştirme**, **eşleştirme** ve **bildirim** aşağıda.

==Ham HTML’i sakla: ayrıştırıcıyı düzeltince siteye yeniden gitmeden baştan işlersin.==

### Veri modeli

```sql
CREATE TABLE jobs (              -- birleştirilmiş ilan
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company text, title text, location text,
  fingerprint text NOT NULL,
  closed_at timestamptz
);
CREATE TABLE job_sources (       -- aynı ilanın her sitedeki hali
  source_id bigint NOT NULL,
  external_id text NOT NULL,
  job_id bigint REFERENCES jobs(id),
  url text NOT NULL,
  last_seen_at timestamptz NOT NULL,
  PRIMARY KEY (source_id, external_id)
);
CREATE TABLE matches (
  user_id bigint, job_id bigint REFERENCES jobs(id),
  score real, reasons jsonb,
  PRIMARY KEY (user_id, job_id)
);
```

Redis kuyruk ve hız sınırı için, S3 ham sayfalar için, pgvector embedding araması için kullanılır.

### İki aşamalı tekilleştirme

1. **Kesin**: temizlenmiş URL (utm parametreleri atılmış) ya da başvuru sisteminin (ATS) ilan id’si.
2. **Yakın**: normalize edilmiş şirket + başlık + konum aynı ve açıklamaların SimHash ya da MinHash benzerliği yüksek.

Yanlış birleştirme bir ilanı gizler, kaçırılan birleştirme tekrar gösterir. Birincisi daha zararlıdır, eşiği ona göre seç ve elle ayırma imkânı bırak.

### İki aşamalı eşleştirme

SQL ile ele: konum, kıdem, zorunlu beceri (GIN index). Kalan küçük kümeyi beceri örtüşmesi ve embedding benzerliğiyle puanla. Embedding ilan başına **bir kez** hesaplanır, kullanıcı başına değil. `reasons` alanı “neden eşleşti”yi gösterir.

### Güvenilirlik

| Sorun | Önlem |
|---|---|
| Job iki kez çalıştı | Her aşama upsert, yeniden çalıştırmak zararsız |
| Browser dondu | Sayfa başına timeout, N sayfada bir browser’ı yenile, zombie Chrome’u öldür |
| Worker çöktü | Kilidi yenilenmeyen job (stalled) yeniden kuyruğa girer |
| Tarama yarım kaldı | Recovery job, bugün tamamlanmamış kaynağı yeniden başlatır |
| Site HTML’i değişti | Kaynak başına başarı oranı düşünce alarm, boş sonucu “ilan kalmadı” sayma |
| `429` ya da `403` | Hızı düşür, o kaynağı beklet, resmi API ya da feed ara |

Son iki satır birbirine bağlı: bir kaynak sıfır ilan döndürdüyse ilanları kapatmadan önce taramanın gerçekten başarılı olduğunu doğrula.

### Ödünleşimler

- Tazelik ve maliyet: çok ilan çıkan kaynağı sık, diğerini seyrek tara.
- Bildirimde günlük özet varsayılan, yalnız çok güçlü eşleşmede anlık haber.

## Aklında kalsın

- Aşamaları kuyrukla ayır, her aşama idempotent olsun.
- Browser havuzu küçük ve yalnız gerektiğinde.
- Ham sayfayı sakla.
- Tekilleştirme: önce anahtar, sonra benzerlik.
- Kaynak başına sağlık metriği olmadan bozulma sessiz kalır.

## Tuzaklar

- Her sayfayı headless browser ile açmak.
- Alan adı başına sınır koymamak. Engellenir, hukuki sorun da yaşayabilirsin.
- Boş ayrıştırma sonucunu başarı saymak.

## Devamı sorulabilir

- Kullanıcı geri bildirimi eşleştirmeyi nasıl iyileştirir?
- Kullanıcı profilini güncelleyince eski ilanlarla eşleşmeyi nasıl yeniden hesaplarsın?
