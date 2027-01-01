---
id: next-dynamic-route-mcq
baslik: Hangi kod bir route’u istek anında render ettirir?
soru_en: Which of these cause a route to be rendered dynamically at request time?
konu: nextjs
zorluk: orta
onem: iyi
tur: kavram
dakika: 4
etiketler: ["nextjs","rendering","app-router"]
kaynaklar: ["ios:next-dynamic-route-mcq"]
ilgili: ["next-ssr-ssg-isr","next-cache-components-ppr","next-caching-semantics"]
sahip: w1
---
## Soru

App Router’da (Cache Components kapalı) hangileri route’un istek anında render edilmesine yol açar?

- **a)** Server Component içinde `cookies()` çağırmak
- **b)** Sayfada `searchParams` okumak
- **c)** Sayfadaki bir bileşene `'use client'` eklemek
- **d)** `[slug]` route’unda `generateStaticParams` kullanmak
- **e)** Layout içinde `headers()` çağırmak

## İpuçları

1. Her seçenek için sor: bu değer build sırasında bilinebilir mi?
2. Client Component build sırasında atlanır mı, yoksa HTML’e çevrilip sonra hydrate mi edilir?
3. `generateStaticParams` render’ı öne mi alır, geriye mi?

## Kısa cevap

**a, b ve e.** ==Cookie, başlık ve sorgu parametresi ancak gerçek bir istek gelince bilinir.== `'use client'` bunu etkilemez, `generateStaticParams` ise tam tersine sayfayı build’de üretir.

## Cevap

### Tek tek

- **a) Evet.** Cookie kişiye ve isteğe özeldir.
- **b) Evet.** `?q=` değeri istekle gelir.
- **c) Hayır.** Client Component de build’de HTML’e çevrilir, tarayıcıda hydrate edilir.
- **d) Hayır.** Yolları build’de üretmek içindir.
- **e) Evet.** Üstelik layout’un altındaki **bütün** sayfaları etkiler.

Aynı etkiyi yapan diğerleri: `connection()`, `cache: 'no-store'` ile `fetch`, `export const dynamic = 'force-dynamic'`.

### Gizli tuzak: kök layout

```tsx
// app/layout.tsx
import { cookies } from 'next/headers'

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = (await cookies()).get('theme')?.value ?? 'light'
  return <html lang="tr" className={theme}><body>{children}</body></html>
}
```

Yalnızca tema için yazılan bu satır sitedeki her sayfayı dinamik yapar. `next build` çıktısındaki tablo hangi route’un statik (`○`), hangisinin dinamik (`ƒ`) olduğunu gösterir. Böyle bir değişiklikten sonra tabloya bak.

### Cache Components açıksa

Soru “route dinamik mi?” olmaktan çıkar. ==Yalnızca istek verisini okuyan ve `<Suspense>` ile sarılan parça istek anında çalışır, geri kalanı statik kabukta kalır.== Sarmayı unutursan Next.js seni hata ile uyarır.

## Aklında kalsın

- Build’de bilinemeyen değer dinamik yapar.
- `'use client'` ile dinamik render ayrı konulardır.
- Kök layout’taki tek çağrı bütün siteyi etkiler.
- Build çıktısındaki tabloyu kontrol et.

## Tuzaklar

- “Client Component var, sayfa statik olamaz” demek.

## Devamı sorulabilir

- Kullanıcı adını header’da gösterip sayfayı statik tutmak için ne yaparsın?
