---
id: fe-integ-data-fetching
baslik: TanStack Query neyi çözer, staleTime ile gcTime farkı nedir?
soru_en: What problem does TanStack Query solve, and how do caching, stale time and invalidation work?
konu: frontend
zorluk: orta
onem: sart
tur: kavram
dakika: 6
etiketler: ["tanstack-query","react","cache","server-state"]
kaynaklar: ["sbe:fe-integ-data-fetching"]
ilgili: ["fe-integ-states","fe-state-management","fe-integ-pagination","react-useeffect-pitfalls"]
sahip: w3
---
## Soru

`useEffect` ve `useState` ile veri çekmek yerine neden TanStack Query kullanırsın? `queryKey`, `staleTime`, `gcTime` ve `invalidateQueries` ne yapar? Sayfada istekler birbirini bekliyorsa (waterfall) ne yaparsın?

## İpuçları

1. Elle yazdığın `useEffect` kodunda hangi işleri tekrar tekrar yazıyorsun?
2. Hızla iki filtre seçildi, ilk isteğin cevabı sonra geldi. Ekranda ne kalır?
3. “Veri taze mi?” ile “Veri bellekte mi?” iki ayrı soru.

## Kısa cevap

Sunucudaki verinin istemcideki kopyasını yönetir: cache, aynı isteği birleştirme, arka planda yenileme, retry. ==`staleTime` verinin ne kadar taze sayılacağını, `gcTime` kullanılmayan verinin bellekte ne kadar duracağını belirler.== Mutation’dan sonra `invalidateQueries` ilgili veriyi bayat işaretler ve ekrandakini yeniden çeker.

## Cevap

### Neyi ortadan kaldırır?

```tsx
// Sorunlu: id hızla değişirse eski cevap yenisinin üstüne yazabilir
useEffect(() => {
  fetch(`/api/orders/${id}`).then((r) => r.json()).then(setOrder)
}, [id])
```

Loading, error, yarış durumu, cache ve tekrar deneme hep elle yazılır. TanStack Query’de:

```tsx
const { data, isPending, isError, error } = useQuery({
  queryKey: ['orders', { page, status }],
  queryFn: ({ signal }) => api.getOrders({ page, status }, signal),
  staleTime: 30_000,
  placeholderData: keepPreviousData, // sayfa değişirken eski satırlar kalsın
})
```

==`queryKey` cache’in adresidir: `queryFn` içinde kullandığın her parametre anahtarda olmalı.== `signal` sayesinde gereksiz kalan istek iptal edilir.

### Bir verinin hayatı

```text
fetch -> taze --(staleTime doldu)--> bayat --(kullanan bileşen kalmadı, gcTime doldu)--> silindi
```

- `staleTime` varsayılanı 0’dır: veri geldiği an bayat sayılır. Bayat veri yine gösterilir, ama yeni bir bileşen açılınca ya da pencere odaklanınca arka planda yenilenir.
- `gcTime` varsayılanı 5 dakikadır. Son kullanan bileşen kapandıktan sonra saymaya başlar.

“Neden sürekli istek atıyor?” sorusunun cevabı çoğunlukla varsayılan `staleTime`’dır.

### Mutation ve invalidation

```tsx
const queryClient = useQueryClient()

const cancelOrder = useMutation({
  mutationFn: api.cancelOrder,
  onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orders'] }),
})
```

`['orders']` bir ön ektir, `['orders', { page: 2 }]` gibi bütün alt anahtarlar da eşleşir.

### Request waterfall

![Sıralı ve paralel istek karşılaştırması](img/fe-waterfall.png)

Birbirine bağlı olmayan istekleri `Promise.all` ya da yan yana `useQuery` ile paralel at. Parent verisini beklerken hiç render olmayan child da waterfall üretir. Bunu, veriyi route loader’da önceden çekerek çöz:

```ts
export const loader = (qc: QueryClient) => () =>
  Promise.all([qc.ensureQueryData(userQuery), qc.ensureQueryData(ordersQuery)])
```

### Ne zaman gerekmez?

Veriyi yalnızca sunucuda çekip HTML olarak gönderiyorsan (Server Component) istemci cache’ine ihtiyacın olmayabilir. Canlı yenileme, sonsuz kaydırma ya da optimistic update varsa değerlidir.

## Aklında kalsın

- Sunucu verisi = cache yönetimi.
- `staleTime` tazelik, `gcTime` bellek.
- Parametre değişiyorsa anahtar da değişmeli.
- Mutation sonrası invalidate et.

## Tuzaklar

- `data`’yı `useState`’e kopyalamak. Yenilenen veri ekrana yansımaz.
- `staleTime: Infinity` verip invalidation yazmamak.
- v4 adlarını kullanmak: `cacheTime` artık `gcTime`, ilk yüklemede `isLoading` yerine `isPending`.

## Devamı sorulabilir

- `isPending` ile `isFetching` farkı nedir?
- SSR’da query cache’i istemciye nasıl taşırsın?
