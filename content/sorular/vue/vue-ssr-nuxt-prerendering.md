---
id: vue-ssr-nuxt-prerendering
baslik: Nuxt’ta hangi sayfayı hangi modda render edersin?
soru_en: Compare SPA, SSR, prerendering and hybrid rendering for a Vue app. How would you choose for a course platform?
konu: vue
zorluk: zor
onem: iyi
tur: karsilastirma
dakika: 7
etiketler: ["vue","nuxt","ssr","ssg","prerender"]
kaynaklar: ["ios:vue-ssr-nuxt-prerendering"]
ilgili: ["vue-ssr-hydration-debug","next-ssr-ssg-isr","vue-performance"]
sahip: w1
---
## Soru

Bir kurs platformu düşün: tanıtım sayfası, herkese açık dersler ve kişiye özel ilerleme paneli var. SPA, SSR, prerender ve hibrit seçeneklerini karşılaştır. Nuxt’ta nasıl kurarsın?

## İpuçları

1. Her sayfaya iki soru: içerik ne sıklıkla değişiyor, her ziyaretçiye aynı mı?
2. Bütün uygulama tek mod kullanmak zorunda değil. Nuxt’ta bunu route bazında belirleyen ayarın adı ne?
3. `onMounted` içinde `fetch` yaparsan sunucunun ürettiği HTML’de veri olur mu?
4. Modül düzeyindeki `ref` sunucuda kaç kullanıcıya ait olur?

## Kısa cevap

Modu uygulama için değil, route için seçerim. ==Herkese aynı ve seyrek değişen sayfa prerender, sık değişen ortak sayfa cache’li SSR, kişisel panel SPA olur.== Nuxt’ta bunu `routeRules` ile yazar, veriyi `useFetch` ile çekerim.

## Cevap

### Karşılaştırma

| Mod | HTML ne zaman? | Uygun yer | Bedel |
|---|---|---|---|
| SPA | Tarayıcıda | Giriş arkası | Geç ilk içerik, zayıf SEO |
| SSR | Her istekte | Taze ya da kişisel sayfa | Sunucu maliyeti, TTFB |
| Prerender | Build’de | Doküman, ders, tanıtım | İçerik için yeni build |
| Hibrit | Route’a göre | Gerçek ürünlerin çoğu | Daha çok ayar |

### Kurs platformu

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  routeRules: {
    '/': { prerender: true },
    '/courses/**': { swr: 3600 },
    '/dashboard/**': { ssr: false },
  },
})
```

- **Ana sayfa:** build’de üretilir, CDN’den gelir.
- **Kurslar:** SSR sonucu bir saat saklanır. Süre dolunca eski sayfa verilir, yenisi arkada üretilir (stale-while-revalidate). Kurslar nadiren değişiyorsa onları da prerender et.
- **Panel:** yalnızca tarayıcıda çalışır, SEO gerekmez.

Platform destekliyorsa `swr` yerine `isr` sonucu CDN’de saklar.

### Veri çekmek

```vue
<script setup lang="ts">
const route = useRoute()
const { data: course, error } = await useFetch(() => `/api/courses/${route.params.slug}`)
</script>
```

`useFetch` veriyi sunucuda alır, sayfaya ekler ve ==hydration sırasında yeniden istemez==. Düz `fetch` ise `setup` içinde iki kez (sunucu ve tarayıcı), `onMounted` içinde yalnızca tarayıcıda çalışır. Nuxt 4’te `data` varsayılan olarak `shallowRef`’tir, içini değiştirirsen ekran güncellenmez.

### SSR’ın iki kuralı

1. **İstekler arasında state paylaşma.** `export const user = ref(null)` bir kullanıcının verisini diğerine gösterebilir. `useState` ya da Pinia kullan.
2. **İlk istemci render’ı sunucuyla aynı olsun.** `window`, saat ve rastgele değer `onMounted`’a gider. `useId()` kararlı id verir, `<ClientOnly>` sunucuda çalışamayan parçayı ayırır.

### Statik sayfada kişisel parça

Ders sayfası prerender edilir, “%40 tamamladın” çubuğu `<ClientOnly>` içinde tarayıcıda yüklenir. Yer tutucuya aynı yüksekliği ver, sayfa kaymasın.

## Aklında kalsın

- Soru: ne sıklıkla değişiyor, kişisel mi?
- `routeRules` modu route’a indirir.
- `useFetch` çift isteği önler.
- Sunucuda modül state’i paylaşılır.

## Tuzaklar

- “SSR her zaman daha hızlıdır” demek. Prerender’ın TTFB’si daha düşüktür.
- Oturuma bağlı HTML’i `swr` ile ortak cache’e koymak. Başkasının sayfası gösterilebilir.

## Devamı sorulabilir

- Cookie ile giriş yapılmış bir SSR sayfasında backend’e cookie’yi nasıl iletirsin?
