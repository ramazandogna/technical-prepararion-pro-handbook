---
id: next-metadata-seo
baslik: App Router’da bir sayfanın SEO’sunu nasıl kurarsın?
soru_en: How do you handle titles, descriptions, Open Graph images, sitemaps and canonical URLs for dynamic pages in the App Router?
konu: nextjs
zorluk: kolay
onem: iyi
tur: kavram
dakika: 5
etiketler: ["nextjs","seo","metadata","next-image","next-font"]
kaynaklar: ["ios:next-metadata-seo","sbe:fe-next-seo"]
ilgili: ["next-ssr-ssg-isr","next-performance-deploy"]
sahip: w1
---
## Soru

Blog yazıları için başlık, açıklama, paylaşım görseli, canonical adres ve sitemap gerekiyor. App Router’da nasıl kurarsın? `next/image` ve `next/font` bu resme ne katar?

## İpuçları

1. Başlığı `useEffect` içinde `document.title` ile yazarsan paylaşım botu onu görür mü?
2. Metadata’nın sabit ve fonksiyon olmak üzere iki biçimi var. Yazıya göre değişen hangisi?
3. `app/` altındaki hangi dosya adları sitemap ve robots üretir?
4. Aynı yazı `?ref=x` ile de açılıyorsa arama motoruna asıl adresi nasıl söylersin?

## Kısa cevap

Sabit sayfada `metadata`, dinamik sayfada `generateMetadata` export ederim; ikisi de sunucuda HTML’e yazılır. ==SEO’nun temeli etiketler değil, içeriğin sunucuda üretilmesi ve doğru status kodudur.== `sitemap.ts`, `robots.ts` ve canonical adresle tamamlarım.

## Cevap

### Kök ayarlar

```ts
// app/layout.tsx
import type { Metadata } from 'next'

export const metadata: Metadata = {
  metadataBase: new URL('https://ornek.com'),
  title: { default: 'Örnek Blog', template: '%s | Örnek Blog' },
  description: 'Yazılım üzerine notlar',
}
```

### Dinamik sayfa

```tsx
// app/blog/[slug]/page.tsx
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPost } from '@/lib/posts'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post) notFound()
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: { images: [post.cover] },
  }
}
```

Sayfa da `getPost` çağırır. `fetch` kullanıyorsa aynı istek tekrarlanmaz. ORM kullanıyorsa fonksiyonu `React.cache` ile sar.

Metadata kökten aşağı birleşir, alttaki üsttekini ezer. `openGraph` gibi iç içe alanlar derin birleşmez, tümüyle değişir.

### Dosya adları

- `sitemap.ts`, `robots.ts`
- `opengraph-image.tsx`: `ImageResponse` ile görsel üretir
- `icon`, `manifest`

### Görsel ve font

- **`next/image`** boyuta göre uygun dosya üretir, modern format sunar, ekran dışındakini geç yükler. `width` ve `height` yer ayırdığı için sayfa kaymaz (CLS).
- **`next/font`** fontu kendi sunucundan verir, dış istek yapmaz ve yedek fontu benzer ölçüye getirir.

Core Web Vitals kullanıcı deneyimini ölçer. Semantik HTML ve `alt` metni hem ekran okuyucuya hem arama motoruna yarar.

### Kontrol listesi

1. İçerik HTML’de var mı? Sayfa kaynağına bak.
2. Olmayan sayfa gerçekten 404 mü dönüyor? Streaming başladıysa status 200 kalır, Next.js `noindex` ekler.
3. Canonical doğru mu?
4. Çok dilliyse `alternates.languages` ile hreflang var mı?
5. Ürün ya da yazı için JSON-LD var mı?

## Aklında kalsın

- Sabit: `metadata`, değişken: `generateMetadata`.
- ==İçerik sunucuda üretilmezse etiketler tek başına yetmez.==
- Canonical, aynı içeriğin kopya adreslerini birleştirir.

## Tuzaklar

- `metadataBase` ayarını unutmak. Göreli Open Graph adresleri yanlış çözülür.
- JSON-LD içine kullanıcı metnini escape etmeden basmak. `<` karakterini `\u003c` yap.

## Devamı sorulabilir

- Filtreli liste sayfalarının sonsuz URL üretmesini nasıl önlersin?
