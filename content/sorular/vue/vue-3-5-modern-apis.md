---
id: vue-3-5-modern-apis
baslik: Vue 3.4 ve 3.5 bileşen yazma biçimini nasıl değiştirdi?
soru_en: What changed in Vue 3.4 and 3.5 that affects how you write components today? Show at least three APIs in code, and mention Vapor Mode.
konu: vue
zorluk: orta
onem: iyi
tur: kavram
dakika: 6
etiketler: ["vue","vue-3.5","definemodel","usetemplateref"]
kaynaklar: ["ios:vue-3-5-modern-apis"]
ilgili: ["vue-props-emits-slots","vue-reactivity-pitfalls","vue-performance","vue-ssr-hydration-debug"]
sahip: w1
---
## Soru

Vue 3.4 ve 3.5 ile gelen en az üç API’yi kodla göster. Hangisi hangi eski kalıbın yerini aldı? Vapor Mode’un durumu ne?

## İpuçları

1. `withDefaults` yerine bugün prop varsayılanını nasıl yazarsın?
2. `v-model` için prop ve emit çifti yazmak yerine tek bir makro var.
3. Template ref’inde değişken adının ref adıyla aynı olma zorunluluğu kalktı.
4. SSR için üç yenilik: kararlı id, beklenen farkı işaretleme, geç hydration.

## Kısa cevap

==Yenilikler çoğunlukla tekrar eden kodu kaldırdı: reaktif prop destructure, `defineModel`, `useTemplateRef` ve `useId`.== SSR tarafına lazy hydration ve `data-allow-mismatch` geldi. Vapor Mode 3.6’ya ait ve Ocak 2027’de hâlâ sürüm adayında.

## Cevap

### Prop destructure (3.5)

```ts
const { size = 'md', disabled = false } = defineProps<{ size?: 'sm' | 'md'; disabled?: boolean }>()

watch(() => size, (s) => console.log(s))
```

Derleyici `size` kullanımını `props.size` yapar, bu yüzden reaktiftir. ==Dışarı verirken getter kullan: `useX(() => size)`.== `watch(size, ...)` düz değer geçer.

### defineModel (3.4)

```vue
<script setup lang="ts">
const open = defineModel<boolean>('open', { default: false })
</script>

<template>
  <button :aria-expanded="open" @click="open = !open">Ayrıntılar</button>
</template>
```

Eski hali bir `open` prop’u, bir `update:open` event’i ve aradaki `computed` idi.

### useTemplateRef ve useId (3.5)

```vue
<script setup lang="ts">
const input = useTemplateRef<HTMLInputElement>('field')
const id = useId()
onMounted(() => input.value?.focus())
</script>

<template>
  <label :for="id">E-posta</label>
  <input :id="id" ref="field" type="email" />
</template>
```

`useId` sunucu ve tarayıcıda aynı değeri üretir.

### Watcher’lar

- `onWatcherCleanup()` (3.5): önceki async işi iptal eder, ilk `await`’ten önce çağrılır.
- `deep: 2` (3.5): yalnızca iki seviye izler.
- `once: true` (3.4).
- `watch` dönüşünde `pause()` ve `resume()` (3.5).

### SSR

```ts
const Comments = defineAsyncComponent({
  loader: () => import('./Comments.vue'),
  hydrate: hydrateOnVisible(),
})
```

Diğer stratejiler: `hydrateOnIdle`, `hydrateOnInteraction`, `hydrateOnMediaQuery`. Beklenen fark için `data-allow-mismatch`.

Ayrıca `<Teleport defer>` hedefin aynı güncellemede sonra render edilmesine izin verir. Reaktivite sistemi 3.5’te bellek kullanımını belirgin biçimde azalttı, API değişmedi.

### Vapor Mode

Bileşeni Virtual DOM yerine doğrudan DOM işlemlerine derler. `<script setup vapor>` ile bileşen başına açılır, sıradan bileşenlerle karışabilir. Options API’yi desteklemez. Performansın kritik olduğu parçalar içindir, bütün uygulamayı taşımak için acele etme.

## Aklında kalsın

- Varsayılanı destructure ile yaz, dışarı getter ver.
- `defineModel` prop ve event çiftini toplar.
- `useId` SSR’da güvenli id verir.
- Vapor henüz kararlı sürümde değil.

## Tuzaklar

- Destructure edilen prop’u composable’a çıplak geçmek.
- “Vapor, Virtual DOM’u kaldırdı” demek. İsteğe bağlıdır.

## Devamı sorulabilir

- Bir bileşen kütüphanesini kullanıcılarını bozmadan bu API’lere nasıl taşırsın? İpucu: `peerDependencies` en az 3.5 olmalı.
