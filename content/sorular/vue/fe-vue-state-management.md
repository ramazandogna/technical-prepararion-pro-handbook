---
id: fe-vue-state-management
baslik: Redux, Zustand ve Pinia’yı nasıl karşılaştırırsın?
soru_en: Compare Redux, Zustand and Pinia. Why do you separate server state from client state?
konu: vue
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 7
etiketler: ["pinia","redux","zustand","tanstack-query","state"]
kaynaklar: ["sbe:fe-vue-state-management"]
ilgili: ["vue-pinia-architecture","react-context-performance","fe-state-management"]
sahip: w1
---
## Soru

Redux Toolkit, Zustand ve Pinia’yı karşılaştır. Sepet ve ürün listesi olan bir uygulamada hangi veriyi store’a koyarsın, hangisini koymazsın?

## İpuçları

1. Üçünde de bileşen store’un bir parçasına abone olur. Bunu nasıl yaparlar?
2. Ürün listesinin gerçek sahibi kim: tarayıcı mı, sunucu mu?
3. Sunucudan gelen veriyi store’a koyarsan tazeleme, tekrar deneme ve aynı isteği birleştirmeyi kim yazar?

## Kısa cevap

Redux Toolkit kuralları net ve izlenebilir, Zustand en az kodla çalışır, Pinia Vue’nun resmi store’udur. ==API’den gelen veri sunucunun kopyasıdır; onu store’a değil TanStack Query gibi bir cache’e koyarım.== Store’da yalnızca gerçek istemci verisi kalır.

## Cevap

### Karşılaştırma

| | Redux Toolkit | Zustand | Pinia |
|---|---|---|---|
| Framework | React ağırlıklı | React | Vue |
| Model | Tek store, slice, action | Hook olan küçük store | Çok store, `ref` ve `computed` |
| Kod miktarı | Orta | Çok az | Az |
| Abonelik | `useSelector` | Selector | Otomatik reaktivite |
| Devtools | Zaman yolculuğu | Middleware ile | Vue Devtools |
| Async | RTK Query, thunk | Store içinde async fonksiyon | Action |
| Uygun yer | Büyük ekip, karmaşık akış | Çoğu React uygulaması | Vue 3 uygulamaları |

### Zustand

```ts
import { create } from 'zustand'

type Item = { id: string; name: string }
type CartState = { items: Item[]; add: (item: Item) => void }

export const useCart = create<CartState>()((set) => ({
  items: [],
  add: (item) => set((s) => ({ items: [...s.items, item] })),
}))

// Bileşende: yalnızca sayı değişince render olur
const count = useCart((s) => s.items.length)
```

Selector her çağrıda yeni nesne ya da dizi döndürmesin. Gerekiyorsa `useShallow` ile sar.

### Pinia

```ts
export const useCartStore = defineStore('cart', () => {
  const items = ref<Item[]>([])
  const count = computed(() => items.value.length)
  function add(item: Item) { items.value.push(item) }
  return { items, count, add }
})
```

Pinia’da diziyi yerinde değiştirmek geçerlidir, Proxy fark eder. Zustand’da yeni dizi vermelisin. Redux Toolkit’te `push` yazabilirsin, çünkü Immer arkada değişmez kopya üretir.

### Sunucu state’i neden ayrı?

| | Sunucu verisi | İstemci verisi |
|---|---|---|
| Sahibi | Sunucu | Tarayıcı |
| Eskir mi? | Evet, başkası değiştirebilir | Hayır |
| İhtiyaç | Cache, tazeleme, tekrar deneme, birleştirme | Okuma ve yazma |
| Örnek | Ürünler, siparişler | Tema, açık panel, sepet taslağı |

==Store’a kopyalanan API verisinde “ne zaman eskidi?” sorusunun cevabı kalmaz.== TanStack Query’de bu işi `queryKey`, `staleTime` ve `invalidateQueries` yapar. Vue için de sürümü var, Pinia Colada başka bir seçenektir.

Sepet nerede durur? Girişsiz kullanıcının taslağıysa store’da. Hesaba kaydediliyorsa sunucu verisidir.

### Redux ne zaman değer?

Çok sayıda ekip aynı state’e dokunuyorsa, olay geçmişini izlemek gerekiyorsa ya da mevcut kod Redux ise. Yeni kodda düz Redux değil Redux Toolkit kullanılır.

## Aklında kalsın

- Önce verinin sahibini sor.
- Sunucu verisi cache’e, istemci verisi store’a.
- Selector, render sayısını belirler.

## Tuzaklar

- `const store = useCart()` ile bütün store’a abone olmak. Her değişiklikte render olursun.
- Aynı veriyi hem query cache’te hem store’da tutmak.

## Devamı sorulabilir

- Filtre ve sayfa numarasını store yerine URL’ye koymanın faydası nedir?
