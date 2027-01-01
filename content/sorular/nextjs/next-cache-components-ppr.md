---
id: next-cache-components-ppr
baslik: 'use cache' ile ürün sayfasının çoğunu nasıl statik yaparsın?
soru_en: A page reads cookies() and is fully dynamic. Using Cache Components, make most of it a static shell with only the right parts dynamic, and explain invalidation.
konu: nextjs
zorluk: zor
onem: iyi
tur: kod
dakika: 12
etiketler: ["nextjs","cache-components","ppr","use-cache"]
kaynaklar: ["ios:next-cache-components-ppr"]
ilgili: ["next-caching-semantics","next-streaming-suspense","next-auth-data-access-layer"]
sahip: w1
---
## Soru

Ürün sayfasında üç parça var:

- **Ürün bilgisi:** günde birkaç kez değişir.
- **Yorumlar:** sık değişir, herkese aynıdır.
- **Sepet rozeti:** kişiye özeldir, cookie okur.

Bugün sayfa `cookies()` yüzünden tamamen dinamik. Next.js 16 Cache Components ile yeniden yapılandır ve verinin nasıl tazelendiğini anlat.

## İpuçları

1. Her parça için iki soru: Herkese aynı mı? Ne kadar eski olabilir?
2. Cache Components açıkken hiçbir şey kendiliğinden cache’lenmez. Hangi yönerge cache’ler, hangi iki fonksiyon süre ve etiket verir?
3. Cookie okuyan bileşen nerede durmalı ki geri kalanı önceden üretilebilsin?
4. Admin kendi değişikliğini hemen görmeli: `updateTag`. Yorumlarda kısa gecikme sorun değil: `revalidateTag(…, 'max')`.

## Kısa cevap

Cache kararını sayfa yerine bileşen düzeyinde veririm. ==Ortak veriyi `'use cache'`, `cacheLife` ve `cacheTag` ile saklar, cookie okuyan rozeti `<Suspense>` içine koyarım.== Sonuç, hemen gelen statik bir kabuk ve istek anında akan küçük bir boşluktur; buna Partial Prerendering (PPR) denir.

## Cevap

### Sınıflandır

| Parça | Ortak mı? | Ne kadar eski olabilir? | Yöntem |
|---|---|---|---|
| Ürün | Evet | Saatler | `'use cache'`, `cacheLife('hours')` |
| Yorumlar | Evet | Dakikalar | `'use cache'`, `cacheLife('minutes')` |
| Sepet | Hayır | Hiç | `<Suspense>` içinde |

### Ayar

```ts
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
}
export default nextConfig
```

Güncel `create-next-app` projelerinde ikisi de açık gelir.

### Sayfa

```tsx
// app/products/[id]/page.tsx
import { Suspense } from 'react'
import { cacheLife, cacheTag } from 'next/cache'
import { cookies } from 'next/headers'
import { db } from '@/lib/db'

async function getProduct(id: string) {
  'use cache'
  cacheLife('hours')
  cacheTag(`product-${id}`)
  return db.product.findUnique({ where: { id } })
}

async function getReviews(id: string) {
  'use cache'
  cacheLife('minutes')
  cacheTag(`reviews-${id}`)
  return db.review.findMany({ where: { productId: id }, take: 20 })
}

async function CartBadge() {
  const session = (await cookies()).get('session')?.value
  const count = session ? await getCartCount(session) : 0
  return <span aria-label={`Sepette ${count} ürün`}>{count}</span>
}

async function ProductContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [product, reviews] = await Promise.all([getProduct(id), getReviews(id)])
  return <><ProductDetails product={product} /><ReviewList reviews={reviews} /></>
}

export async function generateStaticParams() {
  return (await getTopProductIds()).map((id) => ({ id }))
}

export default function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <>
      <header><Suspense fallback={<span>…</span>}><CartBadge /></Suspense></header>
      <Suspense fallback={<ProductSkeleton />}><ProductContent params={params} /></Suspense>
    </>
  )
}
```

Listelenen ürünler build’de tam üretilir. Listede olmayan bir ürünün ilk ziyaretinde iskelet hemen gelir, içerik üretilip sonraki ziyaretler için saklanır.

### Tazeleme

```ts
'use server'
import { revalidateTag, updateTag } from 'next/cache'

export async function updateProduct(id: string, data: ProductInput) {
  await requireAdmin()
  await db.product.update({ where: { id }, data })
  updateTag(`product-${id}`)
}

export async function addReview(id: string, input: ReviewInput) {
  const user = await requireUser()
  await db.review.create({ data: { ...parseReview(input), productId: id, userId: user.id } })
  revalidateTag(`reviews-${id}`, 'max')
}
```

Yorumu yazan kişi kendi yorumunu hemen görmeli diyorsan orada da `updateTag` kullan.

### Kurallar

- ==Argümanlar cache anahtarının parçasıdır.== Serileştirilebilir olmalılar.
- `'use cache'` içinde `cookies()` ya da `headers()` okunmaz. Değeri dışarıda oku, argüman olarak geçir.
- `'use cache: private'` cookie okuyabilir. Sonucu sunucuda istekler arası saklamaz, yalnızca tarayıcı belleğinde tutar.
- Veriyi ne cache’ler ne de Suspense’e sararsan Next.js build’de hata verir. Kararı bilerek vermeni ister.
- Varsayılan saklama yeri sunucunun belleğidir. Birden çok kopya varsa `'use cache: remote'` ve ortak bir cache handler kullan.

## Aklında kalsın

- Her parçaya sor: ortak mı, ne kadar eski olabilir?
- Ortak olan `'use cache'`, kişisel olan `<Suspense>`.
- `updateTag` hemen, `revalidateTag(…, 'max')` arkada.
- Süreyi alışkanlıkla değil iş kuralıyla seç.

## Tuzaklar

- `cookies()` çağrısını sayfanın tepesine geri koymak.
- Kişisel veriyi ortak cache’e anahtarsız yazmak.

## Devamı sorulabilir

- Aynı uygulama üç sunucuda çalışınca ne değişir?
- `cacheLife('seconds')` neden statik kabuğa girmez? Süresi 5 dakikanın altında dolan cache önceden üretilmez.
