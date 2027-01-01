---
id: vue-pinia-architecture
baslik: State’i Pinia’ya mı, composable’a mı, bileşene mi koyarsın?
soru_en: When do you put state in a Pinia store, a composable or a component? How do you structure a medium-sized Vue app, and what Pinia pitfalls should you know?
konu: vue
zorluk: orta
onem: iyi
tur: tasarim
dakika: 8
etiketler: ["vue","pinia","mimari","ssr"]
kaynaklar: ["ios:vue-pinia-architecture"]
ilgili: ["fe-vue-state-management","vue-reactivity-pitfalls","vue-composable-usefetch","vue-optimistic-create"]
sahip: w1
---
## Soru

Üç state var: modal açık mı, arama kutusundaki metin, oturumdaki kullanıcı. Her birini nereye koyarsın? Orta boy bir Vue uygulamasını nasıl düzenlersin? Aşağıdaki kodda ne yanlış?

```ts
const { dailyGoal, update } = useSettingsStore()
```

## İpuçları

1. Her state için sor: kaç bileşen kullanıyor, birbirlerine ne kadar uzaklar?
2. Modül düzeyinde `export const user = ref(null)` da global. SSR sunucusunda iki kullanıcı aynı anda gelirse ne olur?
3. Store reaktif bir nesnedir. Onu parçalayınca düz değer mi alırsın, ref mi?
4. API’den gelen liste gerçekten senin state’in mi, sunucunun kopyası mı?

## Kısa cevap

Varsayılanım bileşenin kendi state’idir. Her çağıranın kendi kopyası olacak mantık composable’a, uzak bileşenlerin paylaştığı istemci verisi Pinia’ya gider. ==Store’u parçalarken `storeToRefs` kullanmazsam reaktivite kaybolur.==

## Cevap

### Karar

| Soru | Yer |
|---|---|
| Tek bileşen mi kullanıyor? | Bileşende `ref` |
| Mantık ortak, state ayrı mı? | Composable |
| Uzak bileşenler aynı state’i mi paylaşıyor? | Pinia |
| Veri sunucunun mu? | Query cache (Pinia Colada, TanStack Query) |
| Link ile paylaşılmalı mı? | URL |

Modal bileşende, arama metni bileşende ya da URL’de, oturum Pinia’da durur.

### Setup store

```ts
export const useSettingsStore = defineStore('settings', () => {
  const dailyGoal = ref(10)
  const isAmbitious = computed(() => dailyGoal.value >= 20)

  async function update(goal: number) {
    await api.saveGoal(goal)
    dailyGoal.value = goal
  }

  return { dailyGoal, isAmbitious, update }
})
```

```ts
const settings = useSettingsStore()
const { dailyGoal, isAmbitious } = storeToRefs(settings)
const { update } = settings
```

State ve getter `storeToRefs` ile, action doğrudan alınır.

### Modül düzeyinde ref’ten farkı

- ==SSR’da her istek kendi Pinia örneğini alır, modül düzeyindeki ref ise kullanıcılar arasında paylaşılır.==
- Devtools, HMR ve eklenti (kalıcı saklama, log) desteği gelir.
- Testte `setActivePinia(createPinia())` ile temiz başlarsın.

### Tuzaklar

- Setup store’da her state’i döndür. Döndürmediğini Devtools ve SSR hydration görmez.
- `$reset()` yalnızca option store’da hazır gelir, setup store’da kendin yazarsın.
- Sunucu verisini store’a koyarsan tazeleme, tekrar deneme ve geçersiz kılmayı da sen yazarsın.
- Tek dev store yerine alanlara böl: `auth`, `cart`, `settings`.

### Klasörler

```text
src/
  app/                  router, layout, eklentiler
  features/
    review/             components, composables, store, api, types
    settings/
  shared/               ui, utils, composables
```

- Feature’lar `shared`’ı kullanır, birbirinin iç dosyasına erişmez.
- `fetch` tek bir API katmanında durur, gelen veri orada doğrulanır ve UI tipine çevrilir.
- Bileşenlerin çoğu prop alır, event yollar. Store’a yalnızca sayfa düzeyi bağlanır.

### Sürüm notu

Pinia 4 (Temmuz 2026) yalnızca ESM olarak gelir ve `@vue/devtools-api` paketini ayrıca kurmanı ister. Store yazımı değişmedi.

## Aklında kalsın

- Önce yerel, sonra composable, en son store.
- `storeToRefs` state için, doğrudan alma action için.
- Sunucu verisi cache’tir, store değil.

## Tuzaklar

- “İleride lazım olur” diye her şeyi store’a koymak.
- `useStore()` çağrısını modülün en üstünde yapmak. Pinia henüz kurulmamış olabilir.

## Devamı sorulabilir

- Bir store diğerini kullanırsa döngüsel bağımlılığı nasıl önlersin?
