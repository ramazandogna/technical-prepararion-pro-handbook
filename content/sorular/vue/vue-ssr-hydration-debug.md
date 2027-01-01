---
id: vue-ssr-hydration-debug
baslik: Nuxt’ta tema titriyor ve hydration uyuşmuyor: nedenleri bul
soru_en: A Nuxt header logs "Hydration completed but contains mismatches" and the theme flickers. Find the causes, fix them, and explain how you would debug it in production.
konu: vue
zorluk: zor
onem: sart
tur: hata-bul
dakika: 8
etiketler: ["vue","nuxt","ssr","hydration","useid"]
kaynaklar: ["ios:vue-ssr-hydration-debug"]
ilgili: ["react-ssr-hydration-mismatch","next-hydration-mismatch","vue-ssr-nuxt-prerendering","vue-3-5-modern-apis"]
sahip: w1
---
## Soru

Bu Nuxt bileşeni “Hydration completed but contains mismatches” yazıyor ve sayfa açılırken tema titriyor. Nedenleri bul, düzelt ve üretimde nasıl araştıracağını anlat.

```vue
<script setup lang="ts">
const theme = localStorage.getItem('theme') ?? 'light'
const menuId = `menu-${Math.random().toString(36).slice(2)}`
const greeting = new Date().getHours() < 12 ? 'Günaydın' : 'İyi günler'
</script>

<template>
  <header :class="theme">
    <p>
      {{ greeting }}
      <div class="badge">Beta</div>
    </p>
    <button :aria-controls="menuId">Menü</button>
    <nav :id="menuId">...</nav>
  </header>
</template>
```

## İpuçları

1. `setup` iki yerde çalışır. Her satır için sor: sunucu ve tarayıcı aynı değeri üretir mi?
2. Üç neden script’te, biri template’te.
3. Tarayıcı, `<p>` içinde `<div>` görünce paragrafı erken kapatır.
4. Araçlar: `useCookie`, `useId`, `onMounted` ve geçerli HTML.

## Kısa cevap

Dört neden var: `localStorage`, `Math.random()`, `new Date()` ve `<p>` içindeki `<div>`. ==`setup` hem sunucuda hem tarayıcıda çalışır, ilk istemci render’ı sunucu HTML’i ile aynı olmalıdır.== Temayı cookie’ye taşır, id için `useId`, selamlama için `onMounted` kullanır ve HTML’i düzeltirim.

## Cevap

### Dört neden

1. **`localStorage`:** kullanıcının tercihi sunucuda yoktur, erişim orada çoğunlukla hata verir. Sunucuda `'light'` varsayarak korusan bile tarayıcı `'dark'` okur, `class` farklı çıkar ve tema titrer.
2. **`Math.random()`:** `id` ve `aria-controls` iki tarafta farklıdır.
3. **`new Date()`:** sunucunun saat dilimi başkadır, arada zaman da geçer.
4. **Geçersiz HTML:** ayrıştırıcı `<p>` etiketini `<div>` öncesinde kapatır. Gerçek DOM, Vue’nun beklediği ağaca uymaz.

### Düzeltme

```vue
<script setup lang="ts">
const theme = useCookie<'light' | 'dark'>('theme', { default: () => 'light' })
const menuId = useId()
const greeting = ref('Merhaba')

onMounted(() => {
  greeting.value = new Date().getHours() < 12 ? 'Günaydın' : 'İyi günler'
})
</script>

<template>
  <header :class="theme">
    <p>
      {{ greeting }}
      <span class="badge">Beta</span>
    </p>
    <button :aria-controls="menuId">Menü</button>
    <nav :id="menuId">...</nav>
  </header>
</template>
```

Nuxt `ref`, `onMounted` ve `useId` fonksiyonlarını otomatik import eder.

### Hangi araç ne zaman?

| Durum | Araç |
|---|---|
| ==İlk görüntüyü etkileyen kullanıcı tercihi== | Cookie, `useCookie` |
| Benzersiz id | `useId()` (Vue 3.5) |
| Tarayıcıya özgü değer | `onMounted` |
| Sunucuda hiç çalışamayan widget | `<ClientOnly>` |
| Kaçınılmaz tek bir fark | `data-allow-mismatch="text"` (Vue 3.5) |

### Üretimde araştırmak

Üretim build’i fark ayrıntısını göstermez. Staging’de bir derleme bayrağıyla aç:

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  vite: {
    define: { __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'true' },
  },
})
```

Sonra sırayla:

1. Temiz bir tarayıcı profilinde dene. Eklentiler DOM’a özellik ekleyebilir.
2. “Sayfa kaynağını görüntüle” ile gelen HTML’i Elements panelindeki DOM’la karşılaştır.
3. Üçüncü taraf script’leri tek tek kapat.
4. Saat dilimini değiştirip yeniden dene.

## Aklında kalsın

- `setup` iki tarafta da çalışır.
- İlk görüntüyü etkileyen tercih cookie’de durur.
- Geçersiz HTML de mismatch’tir.
- Üretimde ayrıntı bir derleme bayrağıyla açılır.

## Tuzaklar

- Sayfada SSR’ı kapatıp hatayı “çözmek”.
- `typeof window` kontrolüyle iki farklı çıktı üretmeyi sürdürmek.
- Id için modül düzeyinde sayaç kullanmak. Sunucuda istekler arasında paylaşılır.

## Devamı sorulabilir

- Tamamen statik bir sitede koyu tema titremesini nasıl önlersin?
- Lazy hydration bu hataları ne zaman görünür kılar?
