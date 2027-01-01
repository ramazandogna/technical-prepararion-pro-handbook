---
id: fe-cs-system-design-fe
baslik: Frontend system design: sonsuz kaydırmalı haber akışı tasarla
soru_en: Frontend system design: design a news feed with infinite scroll. Cover architecture, data model, API and optimisations.
konu: sistem-tasarimi
zorluk: orta
onem: sart
tur: tasarim
dakika: 30
etiketler: ["frontend","react","infinite-scroll","tanstack-query","virtualization","performance"]
kaynaklar: ["sbe:fe-cs-system-design-fe"]
ilgili: ["autocomplete-tasarimi","fe-integ-pagination","fe-integ-realtime","sd-realtime-activity-feed"]
sahip: w6
---
## Soru

Sonsuz kaydırmalı bir haber akışının frontend’ini tasarla. Kullanıcı gönderileri görür, beğenir, yeni gönderi gelince haberdar olur. Bileşenleri, client’taki veri modelini, API’yi ve performans kararlarını anlat.

## İpuçları

1. RADIO sırasını izle: Requirements, Architecture, Data model, Interface, Optimizations.
2. Liste sürekli değişirken `page=3` istemek hangi hatayı üretir?
3. 2.000 gönderi kaydırıldıktan sonra DOM’da kaç düğüm var?
4. Kullanıcı ortada okurken üste yeni gönderi eklenirse ekran ne yapar?

## Kısa cevap

İlk sayfayı sunucuda render eder, devamını cursor tabanlı sayfalarla ve `IntersectionObserver` ile yüklerim. Uzun listede yalnız görünen satırları DOM’da tutar, beğeniyi optimistic yaparım. ==Yeni gönderileri araya sokmak yerine “yeni gönderiler” düğmesiyle gösteririm.==

## Cevap

### R: Gereksinim

- Fonksiyonel: akışı gör, kaydır, beğen, yeni gönderiden haberdar ol.
- Fonksiyonel olmayan: hızlı ilk ekran, akıcı kaydırma, zayıf ağda çalışma, klavye ve ekran okuyucu desteği, çok dillilik.
- Sor: yalnız metin mi, video var mı? Canlılık saniyelik mi olmalı? Hangi cihazlar?

### A: Mimari

```text
FeedPage (sunucuda ilk sayfa)
 |- NewPostsButton      <- SSE ya da polling
 |- FeedList            <- useInfiniteQuery + sanallaştırma
 |   |- PostCard (memo)
 |       |- Media (lazy, sabit boyut)
 |       |- LikeButton (optimistic)
 |- Composer
```

Sunucu verisi TanStack Query’de, açık menü gibi UI state bileşende yaşar.

### D: Veri modeli

```ts
type Post = {
  id: string
  author: { id: string; name: string; avatarUrl: string }
  text: string
  media?: { url: string; width: number; height: number }[]
  likeCount: number
  likedByMe: boolean
  createdAt: string
}
type FeedPage = { items: Post[]; nextCursor: string | null }
```

`width` ve `height` görsel yüklenmeden yerini ayırmak içindir. Aynı gönderi birkaç ekranda görünüyorsa veriyi id’ye göre normalize et, beğeni her yerde birlikte değişsin.

### I: API

```text
GET    /feed?cursor=...&limit=20   -> FeedPage
PUT    /posts/:id/like             beğen (tekrarı zararsız)
DELETE /posts/:id/like
```

==Offset yerine cursor kullan.== Üste beş gönderi eklenince `offset=20` aynı gönderileri yeniden getirir. Cursor “şu gönderiden sonrası” der, kaymaz.

```tsx
const { data, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
  queryKey: ['feed'],
  queryFn: ({ pageParam }) => api.getFeed({ cursor: pageParam, limit: 20 }),
  initialPageParam: undefined as string | undefined,
  getNextPageParam: (last) => last.nextCursor ?? undefined,
})

const sentinelRef = useRef<HTMLDivElement>(null)
useEffect(() => {
  const el = sentinelRef.current
  if (!el) return
  const io = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting && hasNextPage && !isFetchingNextPage) fetchNextPage()
    },
    { rootMargin: '600px' }, // sona gelmeden yükle
  )
  io.observe(el)
  return () => io.disconnect()
}, [hasNextPage, isFetchingNextPage, fetchNextPage])
```

### O: İyileştirmeler

- **Sanallaştırma** (TanStack Virtual): DOM’da yalnız görünen ve yakınındaki satırlar durur. Karşılığında tarayıcının sayfa içi araması ve ekran okuyucu gezintisi zorlaşır. Birkaç yüz öğeye kadar `content-visibility: auto` yetebilir.
- **Görsel**: `loading="lazy"`, CDN’den uygun boyut, sabit en-boy (CLS olmaz). İlk ekrandaki görseli lazy yapma, LCP’yi geciktirir.
- **Beğeni**: önce arayüzü değiştir, istek düşerse geri al. Hızlı çift tıklamada son niyeti gönder.
- **Yeni gönderi**: SSE ya da 30 saniyelik polling yalnız **sayıyı** getirir. Kullanıcı “5 yeni gönderi”ye basınca liste yenilenir, okuduğu yer kaymaz.
- **Geri dönüş**: gönderi detayından dönünce kaydırma konumu ve yüklenmiş sayfalar korunur.

### Hata ve erişilebilirlik

- İlk yüklemede skeleton, sonraki sayfa hatasında listenin altında “Tekrar dene”. Yüklenmiş gönderileri silme.
- Sonsuz kaydırma footer’a ulaşmayı engeller ve klavye kullanıcısını yorar. “Daha fazla yükle” düğmesi seçeneğini sun.
- Kullanıcı içeriğini HTML olarak basma, gerekirse sanitize et (XSS).
- Web Vitals ve JavaScript hatalarını gerçek kullanıcıdan topla.

### Ödünleşimler

WebSocket anlık ama bağlantı yönetimi ister, polling basit ama gecikir. Haber akışında saniyelik canlılık çoğunlukla gerekmez, polling ya da SSE yeter.

## Aklında kalsın

- RADIO: gereksinim, mimari, veri, arayüz, iyileştirme.
- Cursor, offset’in kayma sorununu çözer.
- Görünmeyen satırı DOM’da tutma.
- Okuyanın ekranını kaydırma, düğme göster.

## Tuzaklar

- Gereksinim sormadan bileşen çizmek.
- Sanallaştırmanın erişilebilirlik bedelini söylememek.

## Devamı sorulabilir

- Offline’da beğeni yapılırsa ne olur?
- Aynı gönderi iki sayfada birden gelirse nasıl elersin?
