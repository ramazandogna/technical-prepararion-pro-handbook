---
id: next-ssr-ssg-isr
baslik: SSG, ISR, SSR ve CSR arasında nasıl seçim yaparsın?
soru_en: Compare SSR, SSG, ISR and client-side rendering. For each, name a page you would build that way and explain how you choose in the App Router.
konu: nextjs
zorluk: kolay
onem: sart
tur: karsilastirma
dakika: 6
etiketler: ["nextjs","ssr","ssg","isr","csr"]
kaynaklar: ["ios:next-ssr-ssg-isr","sbe:fe-next-rendering"]
ilgili: ["next-caching-semantics","next-cache-components-ppr","fe-react-what","vue-ssr-nuxt-prerendering"]
sahip: w1
---
## Soru

Dört render stratejisini karşılaştır. Her birine uygun bir sayfa söyle. App Router’da seçimi nasıl yaparsın?

## İpuçları

1. Dördünü tek soru ayırır: HTML **ne zaman** üretiliyor?
2. ISR yeni bir motor değildir. Statik çıktıya bir yenileme kuralı ekler. İki tetikleyicisi ne?
3. Seçerken iki soru sor: Veri ne sıklıkla değişiyor? Kişiye özel mi?
4. App Router’da `getServerSideProps` yok. Bir route’u dinamik yapan şey hangi veriyi okuduğundur.

## Kısa cevap

Fark HTML’in üretildiği andadır: SSG build’de, ISR build’de ve sonra arka planda, SSR her istekte, CSR tarayıcıda. ==Herkese aynı ve seyrek değişen sayfa statik, kişiye özel sayfa dinamik olur.== App Router’da bunu sayfa türüyle değil, okuduğun veri ve cache ayarıyla belirlersin.

## Cevap

### Karşılaştırma

| | HTML ne zaman? | Uygun sayfa | Bedeli |
|---|---|---|---|
| **SSG** | Build | Landing, doküman | Yeni build’e kadar eski kalır |
| **ISR** | Build, sonra arka planda | Ürün, blog | Kısa süre eski veri |
| **SSR** | Her istek | Kişisel panel | Sunucu işi, yüksek TTFB |
| **CSR** | Tarayıcıda | Giriş arkasındaki editör | Zayıf SEO, geç ilk görüntü |

TTFB, ilk baytın tarayıcıya ulaşma süresidir.

### Örnek karar: e-ticaret

- Ana sayfa ve hakkımızda: **SSG**.
- Ürün sayfası: **ISR**, admin kaydedince etiketle yenile.
- Hesabım ve siparişler: **SSR**.
- Ürün görseli düzenleyici: **CSR**.

### App Router nasıl karar verir?

Route varsayılan olarak statik üretilir. İstek anında belli olan bir şey okursa dinamik olur: `cookies()`, `headers()`, `searchParams`, `connection()` ya da cache’lenmeyen bir `fetch`.

```ts
// Zamana bağlı ISR: en çok saatte bir yenile
export const revalidate = 3600
```

```ts
// app/api/cms-webhook/route.ts: içerik değişince yenile
import { revalidateTag } from 'next/cache'

export async function POST(req: Request) {
  if (req.headers.get('x-webhook-secret') !== process.env.CMS_SECRET) {
    return new Response(null, { status: 401 })
  }
  revalidateTag('posts', 'max')
  return Response.json({ ok: true })
}
```

Next.js 16’da `revalidateTag` ikinci bir argüman ister. Tek argümanlı biçim kullanımdan kalkma yolundadır.

### Tek sayfada karıştırmak

Cache Components açıkken (`cacheComponents: true`) bu karar **sayfa** yerine **bileşen** düzeyine iner. Statik kabuk hemen gelir, istek verisi okuyan parça `<Suspense>` içinde akar. Buna Partial Prerendering denir. Bu modelde `export const revalidate` yerine `'use cache'` ve `cacheLife` kullanılır. Belgeye göre özellik sonraki ana sürümde herkes için açık olacak.

## Aklında kalsın

- Soru hep aynı: HTML ne zaman üretiliyor?
- ISR, statik çıktı ve yenileme kuralıdır.
- Veri sıklığı ve kişisellik seçimi belirler.
- Cache Components kararı bileşene indirir.

## Tuzaklar

- App Router’ı `getServerSideProps` ile anlatmak. O, Pages Router API’sidir.
- “SEO için SSR şart” demek. SSG de tam HTML verir, üstelik daha hızlıdır.

## Devamı sorulabilir

- CMS’te yayınla düğmesine basılınca sayfa nasıl yenilenir?
- ISR sayfasında ilk ziyaretçi neden eski içeriği görebilir?
