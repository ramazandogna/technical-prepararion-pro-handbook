---
id: vue-performance
baslik: Yavaş bir Vue dashboard’unda önce neye bakarsın?
soru_en: A Vue dashboard with large tables and charts is slow. What do you check, which Vue tools do you use, and why does Vue need less memoization than React?
konu: vue
zorluk: zor
onem: iyi
tur: tasarim
dakika: 7
etiketler: ["vue","performans","shallowref","v-memo"]
kaynaklar: ["ios:vue-performance"]
ilgili: ["vue-reactivity-internals","react-performance-transitions","vue-3-5-modern-apis"]
sahip: w1
---
## Soru

Büyük tablo ve grafikler içeren bir Vue dashboard’u yavaş. Nereden başlarsın, hangi Vue araçlarını kullanırsın? Vue’da React’e göre neden daha az elle memo gerekir?

## İpuçları

1. Vue’da parent render olunca prop’u değişmeyen child da render olur mu?
2. 10.000 satırlık cevabı `ref()` içine koydun. Vue kaç nesneyi izliyor?
3. Üç aday say: çok reaktif veri, çok DOM, çok JavaScript.
4. `:active="item.id === activeId"` ile `:active-id="activeId"` arasındaki farkı düşün.

## Kısa cevap

Önce Vue Devtools ve Performance panelinde ölçerim. Sorun çoğunlukla fazla reaktif veri, fazla DOM ya da fazla JavaScript’tir: `shallowRef`, sanallaştırma ve lazy bileşenle çözerim. ==Vue bağımlılığı bileşen başına izlediği için prop’u değişmeyen child’ı zaten atlar.==

## Cevap

### Neden daha az memo?

React’te parent render’ı child’ı da render ettirir. Vue’da child yalnızca prop’u ya da okuduğu reaktif değer değişince güncellenir. Derleyici de değişmeyen şablon parçalarını ayırır ve neyin değişebileceğini işaretler, böylece karşılaştırma azalır.

İstisna: child’a slot içeriği veriyorsan parent’taki değişim onu da etkileyebilir.

### 1. Büyük veri

```ts
const rows = shallowRef<Row[]>([])
rows.value = await fetchRows()               // tetikler
rows.value = [...rows.value, newRow]         // tetikler
rows.value.push(newRow)                      // tetiklemez
```

==`shallowRef` yalnızca `.value` değişimini izler, binlerce nesne için Proxy oluşmaz.== Grafik ve harita örneklerini `markRaw` ile sar ya da hiç reaktif yapma.

### 2. Çok DOM

Uzun listeyi TanStack Virtual ya da `vue-virtual-scroller` ile sanallaştır, mümkünse sayfala. Kararlı `:key` ver.

### 3. Prop kararlılığı

```vue
<!-- activeId değişince bütün satırlar güncellenir -->
<ListItem v-for="item in list" :key="item.id" :id="item.id" :active-id="activeId" />

<!-- Yalnızca iki satır güncellenir -->
<ListItem v-for="item in list" :key="item.id" :id="item.id" :active="item.id === activeId" />
```

Template içinde `:config="{ dense, theme }"` yazarsan her render’da yeni nesne oluşur ve child güncellenir. Nesneyi `computed` ile üret.

### 4. Pahalı hesap

Template’te metot çağırma, her render’da çalışır. `computed` bağımlılık değişmedikçe saklar.

### 5. Hedefli yönergeler

- `v-memo="[item.id === activeId]"`: liste satırını, değer değişmedikçe atlar. Çok uzun listeler dışında gerekmez.
- `v-once`: bir kez render et.
- `<KeepAlive>`: pahalı sekmeyi yeniden kurma, sakla. Bellek tutar, `max` ver.

### 6. Daha az JavaScript

```ts
import { defineAsyncComponent, hydrateOnVisible } from 'vue'

const RevenueChart = defineAsyncComponent({
  loader: () => import('./RevenueChart.vue'),
  hydrate: hydrateOnVisible(),
})
```

`hydrate` yalnızca SSR’da anlamlıdır ve Vue 3.5 ile geldi.

### Vapor Mode

Vue 3.6’nın getirdiği, bileşeni Virtual DOM olmadan derleyen isteğe bağlı kip (`<script setup vapor>`). Ocak 2027’de 3.6 hâlâ sürüm adayı, kararlı sürüm 3.5. “Takip ediyorum, üretimde yaygın değil” demek dürüst cevaptır.

## Aklında kalsın

- Ölç: çok veri mi, çok DOM mu, çok JS mi?
- Büyük ve değişmeyen veri `shallowRef`’e.
- Prop’u kararlı tut, listeyi sanallaştır.
- `v-memo` son çaredir.

## Tuzaklar

- `shallowRef` içindeki diziye `push` yapıp ekranın güncellenmesini beklemek.
- Ölçmeden `v-memo` eklemek. Yanlış bağımlılık eski veri gösterir.

## Devamı sorulabilir

- Hangi bileşenin neden güncellendiğini nasıl bulursun? İpucu: geliştirmede `onRenderTriggered`.
