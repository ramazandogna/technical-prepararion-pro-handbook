---
id: fe-react-what
baslik: React nedir, nasıl çalışır? SPA, MPA ve SSR farkı nedir?
soru_en: What is React and how does it work? How do SPA, MPA and SSR differ?
konu: react
zorluk: kolay
onem: sart
tur: kavram
dakika: 4
etiketler: ["react","spa","mpa","ssr"]
kaynaklar: ["sbe:fe-react-what"]
ilgili: ["fe-react-vdom-reconciliation","next-ssr-ssg-isr","fe-next-what"]
sahip: w1
---
## Soru

React’i bir cümleyle tanımla ve state değişince neler olduğunu anlat. Sonra SPA, MPA ve SSR’ı karşılaştır.

## İpuçları

1. `UI = f(state)` yazsan `f` ne olurdu?
2. State değişince sırayla üç adım var: hesapla, karşılaştır, uygula.
3. SPA, MPA ve SSR’ı tek soruyla ayır: HTML nerede ve ne zaman üretiliyor?
4. SSR’dan sonra sayfanın tıklanabilir olması için bir adım daha gerekir.

## Kısa cevap

React, arayüzü state’in bir fonksiyonu olarak tanımladığın bir UI kütüphanesidir. ==Sen sonucu tarif edersin, React DOM’u o sonuca getirir.== SPA’da sayfayı tarayıcı üretir, MPA’da her geçişte sunucudan yeni HTML gelir, SSR’da ilk HTML sunucuda üretilip tarayıcıda hydrate edilir.

## Cevap

### State değişince ne olur?

1. **Render:** React bileşen fonksiyonunu çağırır ve yeni element ağacını alır. Bu adım saf olmalı, yan etki içermemeli.
2. **Reconciliation:** Yeni ağaç öncekiyle karşılaştırılır.
3. **Commit:** Yalnızca değişen yerler DOM’a uygulanır. Ardından effect’ler çalışır.

```jsx
function Cart({ items }) {
  const total = items.reduce((sum, i) => sum + i.price, 0)
  return <p>{items.length} ürün, {total} TL</p>
}
```

DOM’da hangi metnin değişeceğini yazmadın. Yalnızca verilen `items` için ekranın nasıl görüneceğini söyledin. Buna bildirimsel (declarative) yaklaşım denir.

### Üç mimari

| | HTML nerede üretilir? | Sayfa geçişi | Uygun yer |
|---|---|---|---|
| **SPA** | Tarayıcıda, JS yüklenince | JS ile, sayfa yenilenmez | Giriş arkasındaki paneller |
| **MPA** | Sunucuda, her geçişte | Yeni HTML yüklenir | İçerik siteleri |
| **SSR** | İlk istekte sunucuda | Hydration’dan sonra SPA gibi | Hızlı ilk görüntü ve SEO isteyen uygulamalar |

Hydration, React’in hazır HTML’e olayları ve state’i bağlamasıdır. ==SSR sayfayı erken gösterir ama sayfa hydration bitince etkileşimli olur.==

### React neyi yapmaz?

React yalnızca görünüm katmanıdır. Routing, veri çekme ve büyük form yönetimi için ek araç gerekir: React Router, TanStack Query, React Hook Form gibi. Next.js bunların çoğunu React’in üstünde hazır sunan framework’tür.

### Sürümleri tek satırda bil

- **18:** kesilebilir (concurrent) render ve otomatik batching.
- **19:** Actions, `use`, Server Components.
- **React Compiler 1.0:** otomatik memoization, ayrı bir build aracı.

## Aklında kalsın

- React bir kütüphane, Next.js onun üstünde bir framework.
- Döngü: render, karşılaştır, commit.
- SPA, MPA ve SSR “HTML nerede üretiliyor?” sorusuyla ayrılır.

## Tuzaklar

- “React hızlıdır çünkü Virtual DOM kullanır” demek. Değeri bildirimsel modeldir.
- SSR’ı hydration’dan söz etmeden anlatmak.

## Devamı sorulabilir

- SPA’da SEO neden zorlaşır?
- Aynı uygulamada bu yaklaşımları karıştırabilir misin?
