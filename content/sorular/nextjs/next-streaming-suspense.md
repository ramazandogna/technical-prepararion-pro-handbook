---
id: next-streaming-suspense
baslik: Yavaş bir istek bütün dashboard’u bekletiyor: nasıl bölersin?
soru_en: A dashboard awaits three API calls and stays blank for 3 seconds. How does streaming help, and how would you restructure the page?
konu: nextjs
zorluk: orta
onem: iyi
tur: tasarim
dakika: 6
etiketler: ["nextjs","streaming","suspense","performans"]
kaynaklar: ["ios:next-streaming-suspense","sbe:fe-next-streaming"]
ilgili: ["fe-next-data-fetching","next-cache-components-ppr","react-error-boundaries-suspense"]
sahip: w1
---
## Soru

Dashboard üç API çağrısını sırayla bekliyor, en yavaşı 3 saniye. O süre boyunca ekran boş. Streaming nasıl yardım eder, sayfayı nasıl bölersin?

```tsx
export default async function Dashboard() {
  const users = await getUsers()       // 200 ms
  const orders = await getOrders()     // 300 ms
  const revenue = await getRevenue()   // 3000 ms
  return <><Header /><Stats users={users} orders={orders} /><Chart data={revenue} /></>
}
```

## İpuçları

1. Sayfa bileşeni ilk JSX’i döndürebilmek için neyi bekliyor?
2. Üç istek birbirine bağlı mı? Değilse neden sıradalar?
3. Yavaş parça kendi async bileşeni olsa, React hangi sınırla geri kalanı önce gönderebilir?
4. Hızlı ikisi için `Promise.all`, yavaş için ayrı `<Suspense>`.

## Kısa cevap

Streaming’de sunucu HTML’i parça parça gönderir: hazır kabuk hemen gider, yavaş bölüm yerine iskelet görünür. ==Her yavaş veriyi kendi async bileşenine taşıyıp `<Suspense>` ile sararım, bağımsız istekleri paralel başlatırım.== Böylece 3 saniyelik sorgu yalnızca kendi alanını bekletir.

## Cevap

### Yeni yapı

```tsx
import { Suspense } from 'react'

export default function Dashboard() {
  return (
    <>
      <Header />
      <Suspense fallback={<StatsSkeleton />}><Stats /></Suspense>
      <Suspense fallback={<ChartSkeleton />}><RevenueChart /></Suspense>
    </>
  )
}

async function Stats() {
  const [users, orders] = await Promise.all([getUsers(), getOrders()])
  return <StatCards users={users} orders={orders} />
}

async function RevenueChart() {
  return <Chart data={await getRevenue()} />
}
```

```text
Önce:  |-------------- 3,5 sn boş --------------| hepsi
Sonra: | başlık + iskelet |  0,3 sn sayılar |  3 sn grafik
```

### Arkada ne oluyor?

İlk parçada `<Suspense>` içeriği yerine fallback gider. Veri gelince sunucu aynı yanıtın devamında gerçek HTML’i ve onu yerine koyan küçük bir script’i yollar. Tarayıcı CSS ve JS’i de erken indirmeye başlar.

React hazır olan parçaları ayrı ayrı hydrate eder ve kullanıcının dokunduğu parçaya öncelik verir.

### `loading.tsx` mi, `<Suspense>` mi?

- `loading.tsx` bütün sayfayı sarar. Kurması kolaydır ama kabaca çalışır.
- `<Suspense>` her bölümü ayrı ayrı bekletir.

`loading.tsx`, aynı segmentteki `layout.tsx` dosyasını **sarmaz**. Layout içinde yavaş bir veri beklersen iskelet görünmez.

### Status kodu tuzağı

==İlk parça gidince HTTP status de gitmiştir, sonradan 404’e çeviremezsin.==

- Cache Components kapalıysa `notFound()` çağrısını ilk fallback’ten önce yap.
- Açıksa kabuk baştan `200` ile gider. Next.js 404 içeriğini akıtır ve `noindex` etiketi ekler. Gerçek 404 gerekiyorsa hızlı kontrolü `proxy.ts` içinde yap.

### Altyapı

Aradaki nginx ya da load balancer yanıtı biriktiriyorsa (buffering) streaming’in faydası kaybolur. nginx için `X-Accel-Buffering: no` başlığını gönder.

## Aklında kalsın

- Her yavaş veri kendi bileşeninde, kendi sınırında.
- Bağımsız istekler paralel.
- Status kodu ilk parçayla kesinleşir.
- İskelet, gerçek içeriğin boyutunda olsun.

## Tuzaklar

- Her şeyi tek `<Suspense>` içine koymak. En yavaş parça yine hepsini bekletir.
- “Streaming SEO’yu bozar” demek. İçerik sunucuda üretilir.

## Devamı sorulabilir

- Çok fazla Suspense sınırı hangi sorunu doğurur?
