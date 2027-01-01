---
id: sd-accessibility-scanner-saas
baslik: Müşteri sitelerini tarayan bir erişilebilirlik SaaS’ı tasarla
soru_en: Design a B2B SaaS that crawls customers’ websites, runs automated accessibility checks on each page, and shows issues and trends.
konu: sistem-tasarimi
zorluk: zor
onem: ek
tur: tasarim
dakika: 40
etiketler: ["multi-tenant","saas","puppeteer","axe-core","queue","ssrf"]
kaynaklar: ["ios:sd-accessibility-scanner-saas"]
ilgili: ["job-queue-tasarimi","sd-job-scraping-pipeline","sec-ssrf","beh-dd-accessibility-platform"]
sahip: w6
---
## Soru

Müşterilerin sitelerini gezen, her sayfada otomatik erişilebilirlik kontrolü yapan, sorunları ve eğilimi panelde gösteren bir B2B SaaS tasarla. Siteler 50 sayfa ile **200 bin sayfa** arasında. Tarama zamanlanmış ya da elle başlatılıyor.

## İpuçları

1. Bu çok kiracılı (multi-tenant) bir job sistemi. 200 bin sayfalık tarama, 50 sayfalık müşteriyi nasıl bekletmez?
2. Her sayfa gerçek bir browser istiyor. Maliyeti ne belirler, bellek sızıntısını nasıl sınırlarsın?
3. Aynı bozuk header 50 bin sayfada var. Panelde kaç sorun görünmeli?
4. Browser’ın müşterinin yazdığı her adrese gidiyor. İç ağına da gidebilir mi?

## Kısa cevap

Orkestratör URL’leri kiracı başına kuyruklara böler, adil zamanlama ile izole browser worker’ları sayfaları tarar. Sonuçlar parmak iziyle gruplanır, böylece 50 bin tekrar tek sorun olur. ==En pahalı ve en riskli parça browser’dır: sayısını sınırla, iç ağdan ayır.==

## Cevap

### Gereksinim

- Fonksiyonel: site kaydı ve sahiplik doğrulama, kapsam ayarı, zamanlanmış ve elle tarama, sayfa bazında sonuç, eğilim, dışa aktarma, CI entegrasyonu.
- Fonksiyonel olmayan: kiracı izolasyonu ve adalet, küçük site dakikalar içinde, müşterinin sunucusunu yormamak, maliyet, güvenlik.

### Kaba hesap

```text
1.000 müşteri x 5.000 sayfa / hafta  = 5M sayfa ≈ 8/sn
sayfa başına 3-6 sn                  -> ortalama 25-50, tepeyle 100 eşzamanlı sayfa
200 bin sayfa, 20 eşzamanlı, 5 sn    ≈ 14 saat
```

Son satır ürün kararıdır: dev site “dakikalar içinde” bitmez, ilerleme göster.

### Veri modeli

```text
tenants, sites
scans(id, site_id, status, pages_total, pages_done, started_at, finished_at)
pages(scan_id, url, status, http_status, duration)                 PK (scan_id, url)
issues(scan_id, page_id, rule_id, impact, wcag, selector, snippet_hash)   aya göre bölünmüş
issue_groups(site_id, fingerprint, rule_id, first_seen, last_seen, status)
```

Her tabloda `tenant_id` vardır. PostgreSQL Row Level Security, unutulan bir `WHERE`’in veri sızdırmasını önler.

### Mimari

```text
panel / API / CI
     |
orkestratör: sitemap + gezinme, URL normalize, plan sınırı
     |
kiracı kuyrukları  A[......]  B[.]  C[..]   -> sırayla, ağırlıklı adil seçim
     |                                          + alan adı başına hız sınırı
browser worker: temiz context, sayfayı aç, axe-core çalıştır
     |
sonuç işleyici: toplu yaz, parmak izi, ilerleme (SSE)
     |
özet tablolar -> panel, PDF rapor job'ı, bildirim
```

### Derinleşme

**Adalet.** Tek FIFO kuyrukta büyük müşteri herkesi bekletir. Her kiracıdan sırayla bir job al, kiracı başına eşzamanlılık üst sınırı koy. Yüksek planın ağırlığı büyük olabilir.

**Gruplama.** ==Parmak izi = kural + sadeleştirilmiş selector + HTML parçasının hash’i.== Panelde “header’da etiketsiz düğme, 50.000 sayfa” tek satırdır. Taramalar arası karşılaştırma yeni, düzelmiş ve geri gelmiş sorunu gösterir. Selector’daki değişken id’leri (`#item-4821`) sadeleştir, yoksa her sayfa ayrı grup olur.

**Browser.** Sayfa başına temiz context, sayfa başına timeout, her N sayfada bir browser’ı yeniden başlat. Worker sayısını kuyruk derinliğine göre artır.

**Güvenlik.** Browser tanımadığın koda açılıyor:

- İç ağa ve metadata adreslerine çıkışı ağ düzeyinde kapat. URL kontrolü tek başına yetmez, sayfa yönlendirme ya da script ile iç adrese gidebilir.
- Chromium sandbox’ını kapatma, worker’ı root çalıştırma, kiracılar arasında cookie taşıma.
- Giriş gerektiren taramada kimlik bilgisini kasada tut, yalnız worker’da aç.

**Güvenilirlik.** Sayfa job’ı (tarama, URL) ile idempotent. Birkaç sayfa düşerse tarama `partial` biter, baştan başlamaz.

### Dürüst sonuç

Otomatik araçlar WCAG ölçütlerinin yalnız bir kısmını denetleyebilir. “Hatasız” yerine “otomatik kontrolde sorun bulunmadı” yaz, elle inceleme durumunu destekle.

### Ödünleşimler

- Artımlı tarama ucuzdur ama ortak bileşendeki değişikliği kaçırabilir. Arada tam tarama yap.
- Ortak worker havuzu ucuz, kurumsal müşteriye ayrı havuz daha izoledir.
- Ekran görüntüsü pahalı, isteğe bağlı bırak.

## Aklında kalsın

- Kiracı başına kuyruk ve sınır.
- Browser süresi = maliyet.
- Parmak izi, 50 bin tekrarı tek soruna indirir.
- İç ağa çıkış kapalı.
- Kısmi sonuç, başarısız taramadan iyidir.

## Tuzaklar

- Tek global kuyruk.
- 50 bin aynı satırı listelemek.
- SSRF’i yalnız URL metnine bakarak önlediğini sanmak.

## Devamı sorulabilir

- CI’da yeni kritik sorun çıkınca build’i nasıl durdurursun?
- Plan sınırı tarama sırasında dolarsa ne olur?
