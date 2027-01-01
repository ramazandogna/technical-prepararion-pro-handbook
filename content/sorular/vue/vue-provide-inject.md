---
id: vue-provide-inject
baslik: provide/inject’i ne zaman props ya da Pinia yerine kullanırsın?
soru_en: When would you use provide/inject instead of props or Pinia, and how do you type it and keep it reactive?
konu: vue
zorluk: orta
onem: ek
tur: kod
dakika: 6
etiketler: ["vue","provide","inject","typescript"]
kaynaklar: ["ios:vue-provide-inject"]
ilgili: ["vue-props-emits-slots","vue-pinia-architecture","react-context-performance"]
sahip: w1
---
## Soru

`<Tabs>` ve içindeki `<Tab>` bileşenleri aktif sekmeyi paylaşmalı. Kullanan kişi araya istediği markup’ı koyabiliyor. Props, `provide`/`inject` ve Pinia’dan hangisini seçersin? Tipini ve reaktivitesini nasıl sağlarsın?

## İpuçları

1. `<Tab>` araya giren bir `<div>` içindeyse `<Tabs>` ona prop geçebilir mi?
2. Sayfada iki ayrı `<Tabs>` varsa global store’da aktif sekme kime ait olur?
3. `provide(key, active.value)` bir string verir. Sonradan değişince ne olur?
4. Değeri yalnızca sahibi değiştirsin: `readonly` ref ve bir fonksiyon ver.

## Kısa cevap

Bir bileşen ailesi aynı alt ağaçta state paylaşıyorsa `provide`/`inject` seçerim. ==Değer değil ref veririm, dışarıya `readonly` açar ve değişikliği bir fonksiyonla yaptırırım.== Anahtarı `InjectionKey` ile tiplerim.

## Cevap

### Ortak dosya

```ts
// tabs-context.ts
import { inject, type InjectionKey, type Ref } from 'vue'

export interface TabsContext {
  active: Readonly<Ref<string>>
  select: (id: string) => void
}
export const TabsKey: InjectionKey<TabsContext> = Symbol('Tabs')

export function useTabs() {
  const tabs = inject(TabsKey)
  if (!tabs) throw new Error('<Tab>, <Tabs> içinde kullanılmalı')
  return tabs
}
```

### Sağlayan

```vue
<!-- Tabs.vue -->
<script setup lang="ts">
import { provide, readonly, ref } from 'vue'
import { TabsKey } from './tabs-context'

const { initial } = defineProps<{ initial: string }>()
const active = ref(initial)
provide(TabsKey, { active: readonly(active), select: (id) => { active.value = id } })
</script>

<template><div role="tablist"><slot /></div></template>
```

### Kullanan

```vue
<!-- Tab.vue -->
<script setup lang="ts">
import { computed } from 'vue'
import { useTabs } from './tabs-context'

const { id } = defineProps<{ id: string }>()
const { active, select } = useTabs()
const isActive = computed(() => active.value === id)
</script>

<template>
  <button role="tab" :aria-selected="isActive" @click="select(id)"><slot /></button>
</template>
```

Gerçek bir sekme bileşeninde ok tuşları ve panel bağlantısı da gerekir.

### Seçim

| İhtiyaç | Araç |
|---|---|
| Parent’tan doğrudan child’a | Props |
| Aynı alt ağaçta bir bileşen ailesi | `provide`/`inject` |
| Uygulama geneli paylaşılan state | Pinia |
| Eklenti ayarı, API client | `app.provide()` |

==Her `<Tabs>` kendi değerini sağlar, iki örnek birbirini etkilemez.== Pinia’da bunu elle yönetmen gerekirdi.

### React context ile fark

React’te context değeri değişince onu okuyan her bileşen render olur. Vue’da sağlanan nesne sabittir, yalnızca `active.value` okuyan bileşen güncellenir. Performans için context bölmen gerekmez.

## Aklında kalsın

- Alt ağaç kapsamlı paylaşım.
- Ref sağla, `readonly` aç, fonksiyonla değiştir.
- `InjectionKey` tip ve benzersizlik verir.
- Sağlayıcı yoksa anlaşılır hata fırlat.

## Tuzaklar

- `provide(key, count.value)` yazıp güncellenmesini beklemek.
- Kullanan bileşenin sağlanan state’i doğrudan değiştirmesi. Değişikliğin kaynağı bulunamaz.

## Devamı sorulabilir

- `<Tabs>` bileşenine `v-model` desteğini nasıl eklersin?
