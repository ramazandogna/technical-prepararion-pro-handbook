---
id: fe-cs-cache-http
baslik: Cache-Control, ETag ve CDN: deploy’dan sonra kullanıcı neden eski JS görür?
soru_en: How do browser and HTTP caching, CDNs, Cache-Control and ETag work? Users still see old JavaScript after a deploy. Why, and how do you fix it?
konu: sistem-tasarimi
zorluk: orta
onem: sart
tur: kavram
dakika: 7
etiketler: ["http","caching","cdn","etag","frontend"]
kaynaklar: ["sbe:fe-cs-cache-http"]
ilgili: ["sd-caching-strategies","fe-cs-ci-cd","fe-browser-http-networking"]
sahip: w6
---
## Soru

Yeni sürümü çıkardın ama bazı kullanıcılar eski arayüzü görüyor. Nedenini HTTP cache üzerinden anlat ve hangi dosyaya hangi `Cache-Control` değerini vereceğini yaz. `no-cache` ile `no-store` farkı ne? Frontend’de başka hangi katmanlarda cache var?

## İpuçları

1. Dosya adı aynı kalıp içeriği değişirse tarayıcı bunu nasıl anlar?
2. İki dosya türünü ayır: adı içeriğe göre değişen JS ve adı hep `index.html` olan sayfa.
3. `no-cache`, “cache’leme” demek değildir. Ne demek?
4. Dosya değişmediyse sunucu gövdeyi yeniden göndermeden nasıl “aynı” der?

## Kısa cevap

Adında içerik hash’i olan dosyalar bir yıl `immutable` cache’lenir, HTML ise `no-cache` ile her seferinde doğrulanır. Böylece yeni HTML yeni dosya adlarını gösterir. ==`no-cache` “kullanmadan önce sor”, `no-store` “hiç saklama” demektir.==

## Cevap

### Sorunun kaynağı

`index.html` uzun süre cache’lendiyse tarayıcı eski HTML’i açar, o da eski `app.3f9a.js` dosyasını ister. Yeni dosya sunucuda hazırdır ama kimse adını bilmez.

### Doğru başlıklar

```text
# /assets/app.3f9a.js   içerik değişirse ad da değişir
Cache-Control: public, max-age=31536000, immutable

# /index.html           ad sabit, içerik değişir
Cache-Control: no-cache

# kişiye özel API cevabı
Cache-Control: private, no-store

# herkese aynı sayfa, CDN'de 60 sn taze, sonra arkada yenile
Cache-Control: public, s-maxage=60, stale-while-revalidate=300
```

| Yönerge | Anlamı |
|---|---|
| `max-age` | Kaç saniye taze sayılır |
| `s-maxage` | Aynısı, yalnız paylaşılan cache (CDN) için |
| `private` | Yalnız tarayıcı saklar, CDN saklamaz |
| `no-cache` | Saklar ama her kullanımda sunucuya doğrulatır |
| `no-store` | Hiç saklamaz |
| `immutable` | Taze olduğu sürece yenilemede bile sorma |
| `stale-while-revalidate` | Eskiyi hemen ver, arkada yenile |

### Doğrulama: ETag ve 304

```text
1. istek   GET /index.html
   cevap   200, ETag: "abc123", gövde 12 KB
2. istek   GET /index.html, If-None-Match: "abc123"
   cevap   304 Not Modified, gövde yok
```

Ağ gidiş dönüşü yine olur, yalnız gövde inmez. `Last-Modified` ve `If-Modified-Since` aynı işi tarihle yapar, daha kabadır.

### CDN

İçeriği kullanıcıya yakın sunucuda tutar. Hem gecikmeyi hem origin yükünü düşürür. Dağıtımdan sonra HTML CDN’de de tutuluyorsa purge et ya da kısa `s-maxage` ver. ==Oturum bilgisine göre değişen cevabı ortak cache’e koyma.== Cevap bir header’a göre değişiyorsa (`Accept-Encoding`, dil) `Vary` ekle.

### Dağıtım sırası

1. Önce yeni hash’li dosyaları yükle.
2. Sonra HTML’i değiştir.
3. Eski dosyaları hemen silme. Açık sekmedeki eski sayfa, lazy route açarken eski chunk’ı ister ve `ChunkLoadError` alır.

### Frontend’deki bütün katmanlar

| Katman | Ne tutar | Ne zaman geçersiz olur |
|---|---|---|
| Memoization | Hesap sonucu | Girdi değişince |
| TanStack Query | Sunucu verisi | `staleTime` ya da `invalidateQueries` |
| localStorage, IndexedDB | Kalıcı kullanıcı verisi | Sen silince, sürüm anahtarı koy |
| Service Worker | Dosya ve cevap, offline | Yeni worker devreye girince |
| HTTP cache | Cevaplar | Başlıklara göre |
| CDN | Ortak cevaplar | TTL ya da purge |

Kural basit: her katman için “bu ne zaman geçersiz olur?” sorusuna cevabın yoksa o cache’i ekleme. Başlıklar doğruyken hâlâ eski sürüm geliyorsa service worker’a bak.

## Aklında kalsın

- Hash’li dosya: bir yıl ve `immutable`. HTML: `no-cache`.
- `no-cache` doğrula, `no-store` saklama.
- ETag ile `304`, gövdeyi indirmeyi önler.
- Zor olan saklamak değil, geçersiz kılmaktır.

## Tuzaklar

- HTML’e uzun `max-age` vermek. Kullanıcının tarayıcısındaki kopyayı geri çağıramazsın.
- Kişisel cevabı `public` işaretlemek.

## Devamı sorulabilir

- Yanlışlıkla bir yıl cache’lenen HTML’i nasıl kurtarırsın?
- Bir API cevabında `staleTime` ile `max-age` nasıl birlikte çalışır?
