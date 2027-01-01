---
id: vue-reactivity-pitfalls
baslik: Reaktiviteyi koparan üç hatayı bulabilir misin?
soru_en: The count never updates, the watcher never fires, and the list stays empty after load(). Find all three bugs.
konu: vue
zorluk: orta
onem: sart
tur: hata-bul
dakika: 6
etiketler: ["vue","reaktivite","torefs","watch"]
kaynaklar: ["ios:vue-reactivity-pitfalls"]
ilgili: ["vue-reactivity-internals","vue-computed-watch-watcheffect","vue-pinia-architecture"]
sahip: w1
---
## Soru

Ekrandaki sayı hiç değişmiyor, watcher hiç çalışmıyor ve `load()` sonrasında liste boş kalıyor. Üç hatayı bul.

```vue
<script setup lang="ts">
import { reactive, watch } from 'vue'

let state = reactive({ count: 0, items: [] as string[] })
const { count } = state

function increment() {
  state.count++
}

watch(state.count, (n) => console.log('count:', n))

async function load() {
  const items = await fetchItems()
  state = reactive({ count: 0, items })
}
</script>

<template>
  <button @click="increment">{{ count }}</button>
  <button @click="load">Yükle</button>
  <li v-for="item in state.items" :key="item">{{ item }}</li>
</template>
```

## İpuçları

1. Reaktivite Proxy’de yaşar. Kod üç yerde Proxy’nin dışına çıkıyor.
2. `const { count } = state` kaç kez okuma yapar ve `count` ne olur?
3. `watch(state.count, ...)` çağrısında `watch` bir kaynak mı alır, `0` sayısını mı?
4. Yeni bir `reactive` oluşturup değişkene atadın. Ekran hangisini izliyor?

## Kısa cevap

Üç hata da Proxy’yi atlar: destructure düz sayı verir, `watch` düz sayı alır, `state` değişkenine yeni nesne atamak ekranı eski nesnede bırakır. ==Reaktif nesneyi parçalama, kaynağı getter ile ver, nesneyi değiştirmek yerine içini güncelle.== En sade çözüm baştan `ref` kullanmaktır.

## Cevap

### Hata 1: destructure

`const { count } = state` değeri bir kez okur ve `0` saklar. Ekran bu sabiti gösterir.

```ts
const { count } = toRefs(state) // state’e bağlı bir ref
```

Ya da template’te doğrudan `state.count` yaz.

### Hata 2: watch’a sayı vermek

`state.count` çağrıdan önce hesaplanır, `watch` yalnızca `0` alır. Geliştirme ortamında “Invalid watch source” uyarısı çıkar. Kaynak bir ref, reaktif nesne, getter ya da bunların dizisi olmalı:

```ts
watch(() => state.count, (n) => console.log('count:', n))
```

### Hata 3: nesneyi değiştirmek

Ekran ilk Proxy’nin alanlarına abone. `state` değişkenine yeni Proxy atamak kimseye haber vermez. İçini güncelle:

```ts
async function load() {
  state.items = await fetchItems()
}
```

`reactive` sonucunu `let` ile tanımlamak bu hatanın habercisidir.

### Temiz hali

```vue
<script setup lang="ts">
import { ref, watch } from 'vue'

const count = ref(0)
const items = ref<string[]>([])

watch(count, (n) => console.log('count:', n))

async function load() {
  items.value = await fetchItems()
}
</script>

<template>
  <button @click="count++">{{ count }}</button>
  <button @click="load">Yükle</button>
  <li v-for="item in items" :key="item">{{ item }}</li>
</template>
```

==`ref`’te `.value` değerini tümden değiştirmek de reaktiftir.== Üç hatanın üçü de ortaya çıkmaz.

### Aynı kural başka yerlerde

- **Composable’a değer geçmek:** `useX(state.count)` sayı gönderir. `useX(() => state.count)` gönder, içeride `toValue()` ile oku.
- **Prop destructure:** Vue 3.5’te `const { size = 'md' } = defineProps<...>()` reaktiftir, derleyici onu `props.size` yapar. Ama `watch(size, ...)` yine düz değer geçer, `watch(() => size, ...)` yaz.
- **Pinia:** store’u parçalarken `storeToRefs` kullan.

## Aklında kalsın

- Proxy’den geçmeyen okuma izlenmez.
- `toRefs` bağı koruyarak parçalar.
- `watch` kaynağı ref ya da getter’dır.
- `reactive` değişkenini değiştirme, içini güncelle.

## Tuzaklar

- Hata 2’yi `deep: true` ile çözmeye çalışmak. Sayının izlenecek iç alanı yok.
- Hata 3’ü ikinci bir `reactive()` çağrısıyla çözmeye çalışmak.

## Devamı sorulabilir

- `toValue()` ne yapar, composable’lar neden `MaybeRefOrGetter` kabul eder?
