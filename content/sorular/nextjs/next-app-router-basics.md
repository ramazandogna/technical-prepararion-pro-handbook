---
id: next-app-router-basics
baslik: App Router’da klasörler ve özel dosyalar nasıl sayfaya dönüşür?
soru_en: How does routing work in the App Router? What do page, layout, loading and error do, and how are dynamic segments handled?
konu: nextjs
zorluk: kolay
onem: sart
tur: kavram
dakika: 5
etiketler: ["nextjs","app-router","routing","layout"]
kaynaklar: ["ios:next-app-router-basics","sbe:fe-next-routing"]
ilgili: ["next-streaming-suspense","next-not-found-vs-error","fe-next-what"]
sahip: w1
---
## Soru

App Router’da bir URL hangi dosyalardan oluşur? `page.tsx`, `layout.tsx`, `loading.tsx` ve `error.tsx` ne yapar? Dinamik segment nasıl okunur?

## İpuçları

1. Klasör bir URL parçası açar. O parçayı gerçekten ziyaret edilebilir yapan dosya hangisi?
2. `/dashboard/a` adresinden `/dashboard/b` adresine geçince hangi dosyanın state’i korunur?
3. `loading.tsx` ve `error.tsx` iki React özelliğinin dosya halidir. Hangileri?
4. Next.js 15’ten beri `params` düz bir nesne değil, beklemen gereken bir değer.

## Kısa cevap

`app/` altındaki klasörler URL segmentidir, `page.tsx` segmenti erişilebilir yapar. ==`layout.tsx` ortak çerçevedir ve geçişlerde state’iyle birlikte korunur.== `loading.tsx` bir Suspense fallback’i, `error.tsx` bir error boundary’dir; dinamik değer `await params` ile okunur.

## Cevap

### Örnek ağaç

```text
app/
  layout.tsx                 kök layout, <html> ve <body> burada
  (marketing)/about/page.tsx /about
  blog/
    layout.tsx               /blog ve altındaki sayfaların çerçevesi
    loading.tsx              yüklenirken gösterilen iskelet
    error.tsx                bu bölümün hata ekranı
    [slug]/page.tsx          /blog/react-19
    _components/Card.tsx     route olmaz
```

### Dosyalar ne yapar?

| Dosya | İş |
|---|---|
| `page.tsx` | Segmenti erişilebilir yapar |
| `layout.tsx` | Alt sayfaları sarar, geçişte yeniden mount olmaz |
| `template.tsx` | Layout gibi sarar ama segmenti değişince yeniden mount olur |
| `loading.tsx` | Sayfanın etrafına Suspense sınırı koyar |
| `error.tsx` | Error boundary, Client Component olmak zorunda |
| `not-found.tsx` | `notFound()` çağrılınca görünür |
| `route.ts` | UI yerine HTTP endpoint’i |

Sidebar ve menüyü layout’a koymanın faydası buradan gelir: açık menü ve kaydırma konumu geçişte kaybolmaz.

### Dinamik segment

```tsx
// app/blog/[slug]/page.tsx
import { notFound } from 'next/navigation'
import { getPost, getSlugs } from '@/lib/posts'

export default async function Post({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post) notFound()
  return <article><h1>{post.title}</h1></article>
}

export async function generateStaticParams() {
  return (await getSlugs()).map((slug) => ({ slug }))
}
```

- ==`params` ve `searchParams` Next.js 15’ten beri Promise’tir.==
- `[...slug]` bir veya daha çok parçayı, `[[...slug]]` sıfır parçayı da yakalar.
- `generateStaticParams` bilinen yolları build sırasında üretir.

### Hata ekranı

```tsx
'use client'
export default function Error({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <div role="alert">
      <p>Bir şeyler ters gitti.</p>
      <button onClick={() => retry()}>Tekrar dene</button>
    </div>
  )
}
```

`retry` Next.js 16.3’te kararlı oldu ve veriyi yeniden çeker. Eski projelerde gördüğün `reset` hâlâ var, ama yalnızca hata durumunu temizleyip yeniden render eder.

### Düzenleme araçları

- `(marketing)` **route group**: URL’ye eklenmez, ortak layout verir.
- `_components` **özel klasör**: route olmaz.
- `@slot` **parallel route** ve `(.)photo` **intercepting route**: aynı ekranda iki bölüm ya da URL’si olan modal için.

## Aklında kalsın

- Klasör segment, `page.tsx` kapıdır.
- Layout kalır, template yeniden kurulur.
- `loading` Suspense, `error` error boundary’dir.
- `params` beklenir.

## Tuzaklar

- `error.tsx` dosyasına `'use client'` yazmamak.
- Aynı klasördeki `layout.tsx` hatasını `error.tsx` yakalar sanmak. Onu bir üst segmentin error boundary’si yakalar.

## Devamı sorulabilir

- Layout yerine ne zaman template seçersin?
- URL’si olan bir modalı nasıl kurarsın?
