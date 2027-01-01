---
id: net-what-happens-url
baslik: Adres çubuğuna URL yazıp Enter’a basınca neler olur?
soru_en: You type https://shop.example/products and press Enter. Explain everything until the page is interactive, where latency comes from, and how a CDN helps.
konu: ag
zorluk: orta
onem: sart
tur: tasarim
dakika: 12
etiketler: ["dns","tcp","tls","http","cdn","rendering","gecikme"]
kaynaklar: ["ios:net-what-happens-url"]
ilgili: ["net-dns-resolution","net-tls13-handshake","net-http-versions","net-proxies-load-balancers"]
sahip: w5
---
## Soru

`https://shop.example/products` yazıp Enter’a bastın. Sayfa kullanılabilir olana kadar olan her şeyi anlat. Gecikme nerelerden gelir, CDN nasıl yardım eder?

## İpuçları

1. Katman katman git: tarayıcı, DNS, TCP, TLS, HTTP, sunucu, çizim.
2. İlk bayta kadar kaç gidiş dönüş var, say.
3. HTML geldikten sonra iş bitmedi. CSS, JavaScript ve hydration ne yapar?
4. Işık hızını değiştiremezsin. Mesafeyi kısaltabilir misin?

## Kısa cevap

Tarayıcı önbelleğe bakar, DNS ile IP’yi bulur, TCP ve TLS bağlantısı kurar, isteği yollar. Sunucu HTML döner; tarayıcı DOM ve CSSOM’u kurup çizer, JavaScript çalışınca sayfa etkileşimli olur. ==Gecikmenin büyük bölümü gidiş dönüş sayısı çarpı mesafedir, CDN mesafeyi kısaltır.==

## Cevap

### Zaman çizgisi

| Adım | Ne olur | Gidiş dönüş |
|---|---|---|
| 1. Tarayıcı | URL ayrıştırılır, HSTS varsa HTTPS’e çevrilir, önbellek ve service worker’a bakılır | 0 |
| 2. DNS | Önbellekte yoksa resolver’a sorulur | 0-1 ve üstü |
| 3. TCP | Üçlü el sıkışma | 1 |
| 4. TLS 1.3 | Anahtar ve sertifika, ALPN ile HTTP sürümü seçilir | 1 |
| 5. HTTP | İstek gider, ilk bayt döner (TTFB) | 1 + sunucu süresi |
| 6. Çizim | HTML, CSS, JS işlenir | Ek dosyalar kadar |

HTTP/3’te 3. ve 4. adım tek gidiş dönüştür. Açık bir bağlantı varsa 2, 3 ve 4 atlanır.

### Sunucu tarafı

```text
CDN -> load balancer -> reverse proxy -> uygulama -> cache, veritabanı
```

CDN’de kopya varsa istek arkaya hiç gitmez. Yoksa uygulama HTML’i üretir, brotli ya da gzip ile sıkıştırılmış döner.

### Çizim

1. HTML geldikçe **DOM** kurulur. Ön tarayıcı CSS, JS ve font adreslerini erkenden bulur.
2. CSS’ten **CSSOM** kurulur. CSS gelmeden çizim başlamaz.
3. `defer` ya da `async` olmayan script HTML ayrıştırmasını durdurur.
4. Stil, layout, paint, composite. Kullanıcı ilk içeriği görür (FCP), sonra en büyük öğeyi (LCP).
5. JavaScript çalışır. Framework sunucudan gelen HTML’e olayları bağlar, buna hydration denir.

==Sayfa görünür ama tıklama çalışmıyorsa genelde JavaScript hâlâ çalışıyordur.== Ana thread’deki uzun işler INP’yi kötüleştirir.

### Gecikme nereden gelir?

- **Mesafe:** Tokyo ile ABD’nin doğusu arası gidiş dönüş kabaca 150 ms. Üç gidiş dönüş, içerik gelmeden yarım saniye eder.
- **Yeni bağlantı:** TCP slow start ile az veriyle başlar.
- **Sunucu:** Yavaş sorgu, soğuk başlangıç.
- **Zincir istekler:** HTML, sonra CSS, sonra font. Ya da JS, sonra API, sonra resim.
- **JavaScript:** İndirme, ayrıştırma ve çalıştırma.

### CDN ne yapar?

- El sıkışmaları kullanıcıya yakın sunucuda tamamlar.
- Kaynağa önceden açık, ısınmış bağlantı tutar.
- Statik dosyayı saklar: `Cache-Control: public, max-age=31536000, immutable`, dosya adında hash varsa.
- HTML’i de kısa süre saklayabilir: `s-maxage=60, stale-while-revalidate=300`.
- Trafik patlamasını ve DDoS’u karşılar.

Kişiye özel HTML’i paylaşılan önbelleğe koyma. Yanlış `Cache-Control`, bir kullanıcının sayfasını başkasına gösterebilir.

### Ölç

```bash
curl -s -o /dev/null -w 'dns %{time_namelookup}\ntcp %{time_connect}\ntls %{time_appconnect}\nttfb %{time_starttransfer}\ntoplam %{time_total}\n' https://shop.example/products
```

Değerler baştan itibaren birikimlidir. `ttfb - tls` farkı, istek gidiş dönüşü ve sunucu süresidir.

### Mülakatta nasıl anlatırsın?

Önce iki dakikada baştan sona git. Sonra “hangi bölüme inelim?” diye sor.

## Aklında kalsın

- Önbellek, DNS, TCP, TLS, HTTP, çizim, etkileşim.
- Gidiş dönüşleri say.
- CSS çizimi, senkron script ayrıştırmayı durdurur.
- CDN mesafeyi kısaltır ve kaynağı korur.

## Tuzaklar

- Tek katmana dalıp sonunu getirememek.
- TLS’i ya da çizim bölümünü atlamak.

## Devamı sorulabilir

- ABD’deki bir uygulamanın Japonya’daki TTFB’sini nasıl düşürürsün?
- Sayfa ikinci açılışta hangi adımları atlar?
