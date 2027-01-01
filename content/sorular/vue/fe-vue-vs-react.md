---
id: fe-vue-vs-react
baslik: Vue 3 ile React’i nasıl karşılaştırırsın?
soru_en: What are the main differences between Vue 3 and React, and how do you compare them having used both?
konu: vue
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 6
etiketler: ["vue","react","reaktivite"]
kaynaklar: ["sbe:fe-vue-vs-react"]
ilgili: ["vue-reactivity-internals","react-hangi-bilesen-render-olur","vue-composition-vs-options"]
sahip: w1
---
## Soru

İki framework’ü de kullanmış biri olarak temel farkları anlat. Aynı sayacı ikisinde yazınca hangi kod kaç kez çalışır?

## İpuçları

1. Sayaç artınca React’te bileşen fonksiyonu yeniden çalışır. Vue’da `setup` da çalışır mı?
2. React’te `double` her render’da hesaplanır. Vue’da ne zaman hesaplanır?
3. Hook’ların sıra kuralı var, composable’ların yok. Nedeni ilk ipucunda.
4. Kazanan seçme. Ekip, ekosistem ve proje üzerinden bitir.

## Kısa cevap

==Asıl fark güncelleme modelindedir: React bileşeni yeniden çalıştırır, Vue okunan değeri izleyip yalnızca ona bağlı olanı günceller.== Vue’da `setup` bir kez çalışır, bu yüzden hook sıra kuralı ve elle memo derdi azdır. React’in ekosistemi daha geniş, Vue’nun resmi parçaları daha derli topludur.

## Cevap

### Aynı sayaç

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
const count = ref(0)
const double = computed(() => count.value * 2)
</script>

<template>
  <button @click="count++">{{ count }} / {{ double }}</button>
</template>
```

```jsx
function Counter() {
  const [count, setCount] = useState(0)
  const double = count * 2
  return <button onClick={() => setCount((c) => c + 1)}>{count} / {double}</button>
}
```

Beş tıklamadan sonra Vue’da `setup` 1 kez, şablonun render’ı 6 kez çalışmıştır. React’te bileşen fonksiyonunun tamamı 6 kez çalışmıştır (StrictMode kapalı).

### Karşılaştırma

| | Vue 3 | React |
|---|---|---|
| Güncelleme | Otomatik bağımlılık takibi | Yeniden render ve karşılaştırma |
| State | `ref`, değiştirilebilir | `useState`, yenisiyle değiştirilir |
| Türetilmiş | `computed`, cache’li | Render’da hesap, gerekirse `useMemo` |
| Yan etki | `watch`, `onMounted` | `useEffect`, dependency listesi |
| Görünüm | Derlenen template, istersen JSX | JSX |
| Mantık paylaşımı | Composable | Custom hook |
| İki yönlü bağ | `v-model` | `value` ve `onChange` |
| Stil | SFC içinde `scoped` | Seçim sana ait |
| Resmi parçalar | Router ve Pinia | Çok sayıda bağımsız seçenek |

### Her birinin kendi tuzağı

- **Vue:** destructure edince reaktivitenin kopması, `.value` unutmak.
- **React:** bayat closure, eksik dependency, gereksiz render. React Compiler sonuncusunu azaltır.

### Ortak olan

İkisinde de bileşen, tek yönlü veri akışı, `key`, SSR ve hydration var. ==Türetilebilen veriyi state yapmamak ve state’i kullanıldığı yere yakın tutmak ikisinde de aynıdır.==

### Hangisini seçersin?

Ekibin bildiği, işe alım, gereken kütüphaneler ve mevcut kod belirleyicidir. React Native ya da Server Components gerekiyorsa React öne çıkar. Resmi araçlarla hızlı ve tutarlı başlamak istiyorsan Vue rahattır.

## Aklında kalsın

- React yeniden çalıştırır, Vue izler.
- `setup` bir kez çalışır.
- State tasarımının ilkeleri ortaktır.

## Tuzaklar

- “Vue kolay, React güçlü” gibi genel bir cümleyle bitirmek.
- “Vue Virtual DOM kullanmaz” demek. Kararlı sürüm kullanır.

## Devamı sorulabilir

- React’ten gelen birine Vue’da ilk hangi alışkanlığı bıraktırırsın?
