---
id: vue-lifecycle-nexttick
baslik: Yeni görünen input’a odaklanmak neden çalışmıyor?
soru_en: An input appears after a state change and you need to focus it and measure its width. Which approach is correct, and what is the lifecycle order?
konu: vue
zorluk: kolay
onem: iyi
tur: kod
dakika: 4
etiketler: ["vue","lifecycle","nexttick","template-ref"]
kaynaklar: ["ios:vue-lifecycle-nexttick"]
ilgili: ["vue-reactivity-internals","vue-3-5-modern-apis","react-uselayouteffect-tooltip"]
sahip: w1
---
## Soru

Arama kutusu açılınca odaklanması ve genişliğinin ölçülmesi gerekiyor. Bu kod çalışmıyor. Doğru yaklaşım hangisi?

```ts
function openSearch() {
  showSearch.value = true
  input.value?.focus() // hiçbir şey olmuyor
}
```

- **a)** State’i değiştirip elemanı aynı fonksiyonda hemen okumak
- **b)** State’i değiştirip `await nextTick()` sonrasında template ref’i kullanmak
- **c)** İşi `onBeforeMount` içinde yapmak
- **d)** İşi `setup`’ın en üstünde yapmak

## İpuçları

1. `showSearch.value = true` satırı DOM’u hemen değiştirir mi?
2. Vue güncellemeleri toplar ve bir microtask içinde uygular. O anı bekleyen bir promise var.
3. `setup` ve `onBeforeMount` sırasında DOM var mı?

## Kısa cevap

**b.** ==Vue DOM’u hemen değil, toplu olarak bir sonraki tick’te günceller.== `await nextTick()` bu güncellemenin bitmesini bekler, sonra input artık vardır.

## Cevap

### Doğru kod

```vue
<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'

const showSearch = ref(false)
const width = ref(0)
const input = useTemplateRef<HTMLInputElement>('search')

async function openSearch() {
  showSearch.value = true
  await nextTick()
  input.value?.focus()
  width.value = input.value?.offsetWidth ?? 0
}
</script>

<template>
  <button @click="openSearch">Ara</button>
  <input v-if="showSearch" ref="search" aria-label="Arama" />
</template>
```

`useTemplateRef` Vue 3.5 ile geldi. Öncesinde değişken adı ref adıyla aynı olmalıydı: `const search = ref(null)`.

### Diğerleri neden yanlış?

- **a:** `v-if` henüz işlenmedi, `input.value` hâlâ `null`.
- **c, d:** O anda DOM yok. Üstelik yalnızca bir kez çalışırlar, sonraki açılışta işe yaramazlar.

### Yaşam döngüsü

```text
setup            state kurulur, DOM yok
onBeforeMount
onMounted        DOM var: ölçüm, grafik, window
onBeforeUpdate   state değişti, DOM eski
onUpdated        DOM yeni
onBeforeUnmount
onUnmounted      dinleyici ve timer temizliği
```

`<KeepAlive>` içinde `onActivated` ve `onDeactivated` da çalışır. Alt bileşen hatası için `onErrorCaptured` var.

### İki kural

1. ==Hook’ları `setup` içinde senkron kaydet, `await` sonrasında değil.== Vue o an hangi bileşenin kurulduğunu bilmek zorunda. `<script setup>` içindeki üst düzey `await` bir istisnadır, derleyici bağlamı geri yükler.
2. **SSR’da** `onMounted` ve `onUpdated` çalışmaz, `setup` çalışır. `window` kullanan kod `onMounted` içine girer.

### onUpdated yerine

`onUpdated` her güncellemede çalışır ve içinde state değiştirmek döngü yaratabilir. Tek bir değişikliğe tepki için `watch` ve `flush: 'post'` daha nettir.

## Aklında kalsın

- State değişir, DOM sonraki tick’te gelir.
- `await nextTick()` sonra DOM’a dokun.
- DOM ve `window` işi `onMounted`’a aittir.

## Tuzaklar

- `setTimeout(…, 100)` ile beklemek. Süre tahmindir, `nextTick` kesindir.

## Devamı sorulabilir

- Aynı işi `watch` ve `flush: 'post'` ile nasıl yazarsın?
