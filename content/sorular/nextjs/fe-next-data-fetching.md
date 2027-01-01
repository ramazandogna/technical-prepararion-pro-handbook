---
id: fe-next-data-fetching
baslik: Bu sayfadaki waterfall’u bul ve veriyi paralel çek
soru_en: Find the request waterfall in this Server Component and fix it. How does request deduplication work?
konu: nextjs
zorluk: orta
onem: iyi
tur: hata-bul
dakika: 6
etiketler: ["nextjs","data-fetching","waterfall","react-cache"]
kaynaklar: ["sbe:fe-next-data-fetching"]
ilgili: ["next-streaming-suspense","next-caching-semantics","next-route-handlers-vs-actions"]
sahip: w1
---
## Soru

Bu sayfa 900 ms sürüyor. Her çağrı 300 ms. Süreyi nasıl kısaltırsın? `getUser` başka bir bileşende de çağrılıyorsa iki sorgu mu gider?

```tsx
export default async function Dashboard() {
  const user = await getUser()
  const orders = await getOrders(user.id)
  const news = await getNews()
  return <View user={user} orders={orders} news={news} />
}
```

## İpuçları

1. Hangi çağrı gerçekten bir öncekinin sonucuna muhtaç?
2. `await` beklemektir. İsteği başlatmakla beklemeyi ayırabilir misin?
3. `fetch` aynı istekte kendiliğinden birleştirilir. Prisma çağrısı da öyle mi?

## Kısa cevap

`getOrders` kullanıcıya bağlı ama `getNews` bağımsız, onu boşuna bekletiyoruz. ==Bağımsız istekleri aynı anda başlatırım: `Promise.all` ile süre 900 ms’den 600 ms’ye iner.== Aynı istek içindeki tekrarları `fetch` kendisi birleştirir, ORM çağrısını `React.cache` ile sararım.

## Cevap

### Düzeltme

```tsx
export default async function Dashboard() {
  const newsPromise = getNews()
  const user = await getUser()
  const [orders, news] = await Promise.all([getOrders(user.id), newsPromise])
  return <View user={user} orders={orders} news={news} />
}
```

```text
Önce:  user 300 | orders 300 | news 300        = 900 ms
Sonra: user 300 | orders 300                   = 600 ms
       news 300 |
```

`getUser` hata verirse `newsPromise` beklenmeden kalır ve reddi yakalanmamış olabilir. Bunu önlemenin temiz yolu bölmektir.

### Daha iyisi: bölümlere ayır

```tsx
export default function Dashboard() {
  return (
    <>
      <Suspense fallback={<OrdersSkeleton />}><Orders /></Suspense>
      <Suspense fallback={<NewsSkeleton />}><News /></Suspense>
    </>
  )
}
```

`Orders` ve `News` kendi verisini okuyan async bileşenlerdir, paralel başlar. Haber yavaşlasa bile siparişler görünür, birinin hatası kendi sınırında kalır.

### Tekrarı birleştirmek

```ts
import { cache } from 'react'

export const getUser = cache(async () => {
  const { userId } = await verifySession()
  return db.user.findUnique({ where: { id: userId } })
})
```

- Aynı adres ve ayarla yapılan GET `fetch` çağrıları render boyunca otomatik birleşir.
- ==`React.cache` yalnızca **tek istek** boyunca geçerlidir, istekler arası cache değildir.==
- Bu sayede veriyi prop’la taşımak yerine ihtiyaç duyan bileşende okuyabilirsin.

### Gizli waterfall

Waterfall bileşenler arasında da oluşur: parent `await` ettiği sürece child render olmaz, onun isteği de başlamaz. Parent’ın beklemesi child’ı ilgilendirmiyorsa child’ı yukarı al ya da Suspense ile ayır.

### İstemci tarafında

Sık yenilenen ya da etkileşimle değişen veri (sonsuz liste, canlı arama) için TanStack Query ya da SWR kullan. İlk veriyi sunucuda okuyup istemciye başlangıç değeri olarak geçirebilirsin.

## Aklında kalsın

- Bağımlı değilse sırayla bekleme.
- Başlatmak ve beklemek ayrı işlerdir.
- `fetch` ve `React.cache` tek istek içinde birleştirir.
- Suspense ile bölmek, hem paralellik hem hata yalıtımı sağlar.

## Tuzaklar

- Döngü içinde `await` yazmak. N kayıt için N tur sürer, önce tek sorguya çevirmeyi dene.
- Kendi route handler’ını Server Component’ten çağırmak.

## Devamı sorulabilir

- `Promise.all` yerine ne zaman `Promise.allSettled` seçersin?
