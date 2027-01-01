---
id: fe-next-what
baslik: Next.js, React’e ne ekler? App Router ile Pages Router farkı ne?
soru_en: What does Next.js add on top of React, and how do the App Router and Pages Router differ?
konu: nextjs
zorluk: kolay
onem: iyi
tur: karsilastirma
dakika: 4
etiketler: ["nextjs","react","app-router","pages-router"]
kaynaklar: ["sbe:fe-next-what"]
ilgili: ["next-app-router-basics","next-ssr-ssg-isr","fe-react-what"]
sahip: w1
---
## Soru

Yeni bir projede yalnızca React ve Vite yerine neden Next.js seçersin? App Router ile Pages Router’ı karşılaştır.

## İpuçları

1. React yalnızca arayüzü çizer. Routing, sunucu render’ı ve veri katmanını kim getirir?
2. Pages Router’da veri `getServerSideProps` ile gelir. App Router’da veri nerede okunur?
3. Giriş arkasındaki, SEO istemeyen bir panel için sunucu gerekli mi?

## Kısa cevap

Next.js, React üzerine routing, sunucu render’ı, veri ve cache katmanı, API endpoint’leri ve görsel/font iyileştirmesi ekleyen full stack bir framework’tür. ==App Router’ın asıl farkı, bileşenlerin varsayılan olarak sunucuda çalışmasıdır.== Pages Router hâlâ destekleniyor ama yeni projede App Router seçilir.

## Cevap

### Next.js ne ekler?

- Dosya tabanlı routing ve iç içe layout
- SSG, ISR, SSR ve streaming
- Server Components ve Server Actions
- `route.ts` ile HTTP endpoint’leri
- `next/image`, `next/font`, otomatik code splitting
- Cache ve geçersiz kılma

### İki router

| | Pages Router | App Router |
|---|---|---|
| Klasör | `pages/` | `app/` |
| Varsayılan bileşen | Client (SSR ve hydration) | Server Component |
| Veri | `getServerSideProps`, `getStaticProps` | `async` bileşende doğrudan |
| Layout | `_app.tsx`, elle | İç içe `layout.tsx` |
| Yükleme ve hata | Elle | `loading.tsx`, `error.tsx` |
| API | `pages/api` | `route.ts` |

Aynı sayfa iki modelde:

```tsx
// pages/products.tsx
export async function getServerSideProps() {
  return { props: { products: await listProducts() } }
}
export default function Products({ products }) {
  return <ProductList items={products} />
}
```

```tsx
// app/products/page.tsx
export default async function Products() {
  return <ProductList items={await listProducts()} />
}
```

İki router aynı projede birlikte çalışır, geçiş sayfa sayfa yapılabilir.

### Ne zaman gerekmez?

Tamamı giriş arkasında olan, SEO istemeyen ve ayrı backend’i bulunan bir panelde Vite ve React Router daha sade olabilir. Next.js bir sunucu, cache kuralları ve iki ortamlı düşünme biçimi getirir. ==Framework’ü alışkanlıkla değil, sunucu render’ına ihtiyacın varsa seç.==

## Aklında kalsın

- React kütüphane, Next.js framework.
- App Router: Server Component, iç içe layout, Suspense.
- Pages Router: sayfa başına veri fonksiyonu.

## Tuzaklar

- `getServerSideProps`’u App Router’da aramak.
- “Next.js kullanıyoruz, o halde her sayfa SSR” demek.

## Devamı sorulabilir

- Ayrı bir NestJS ya da Spring backend’i varken Server Action’ın rolü ne olur?
