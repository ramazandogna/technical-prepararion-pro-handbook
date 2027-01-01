---
id: fe-integ-states
baslik: Loading, error, empty ve success durumlarını nasıl modellersin?
soru_en: How do you model the loading, error, empty and success states of an API call, and what is an optimistic update?
konu: frontend
zorluk: orta
onem: sart
tur: kod
dakika: 6
etiketler: ["react","typescript","tanstack-query","optimistic-update"]
kaynaklar: ["sbe:fe-integ-states"]
ilgili: ["fe-integ-data-fetching","ts-discriminated-unions-exhaustive","fe-arch-error-validation"]
sahip: w3
---
## Soru

Bu state tasarımının sorunu ne? Daha iyisini yaz, her durumda kullanıcıya ne göstereceğini söyle. Sonra bir todo’yu işaretlemeyi optimistic update ile yap.

```ts
const [isLoading, setIsLoading] = useState(false)
const [error, setError] = useState<Error | null>(null)
const [data, setData] = useState<Todo[] | null>(null)
```

## İpuçları

1. Üç bağımsız değişken kaç kombinasyon üretir? Hepsi anlamlı mı?
2. TypeScript’te “ya bu ya şu” demenin yolu nedir?
3. Liste boş gelince hata mı, başarı mı?
4. Optimistic update: bekleyen sorguyu durdur, eskisini sakla, ekranı güncelle, hata olursa geri koy.

## Kısa cevap

Üç ayrı değişken “hem loading hem error” gibi imkânsız durumlara izin verir. ==Durumu tek bir discriminated union yaparım, böylece imkânsız kombinasyon tip hatası olur.== Optimistic update, sunucuyu beklemeden ekranı günceller ve hata gelirse eski değere döner.

## Cevap

### Tek durum, tek kaynak

```tsx
type Remote<T> =
  | { status: 'loading' }
  | { status: 'error'; error: Error }
  | { status: 'success'; data: T }

function TodoList({ state, retry }: { state: Remote<Todo[]>; retry: () => void }) {
  switch (state.status) {
    case 'loading':
      return <ListSkeleton rows={5} />
    case 'error':
      return (
        <div role="alert">
          <p>Liste yüklenemedi.</p>
          <button type="button" onClick={retry}>Tekrar dene</button>
        </div>
      )
    case 'success':
      return state.data.length === 0
        ? <EmptyState title="Henüz görev yok" action="İlk görevini ekle" />
        : <ul>{state.data.map((t) => <TodoItem key={t.id} todo={t} />)}</ul>
  }
}
```

`state.data`’ya yalnızca `success` dalında erişebilirsin. `useQuery` sonucu da aynı biçimde `status` ile ayrışır.

### Her durumda ne gösterilir?

- **Loading:** Gerçek düzeni koruyan skeleton. Kısa beklemelerde titremesin diye 200 ms kadar geciktirebilirsin.
- **Error:** Ne olduğu ve ne yapılabileceği. Ham hata metni değil.
- **Empty:** Başarılı ama boş. Kullanıcıyı ilk adıma götür. “Filtreye uyan yok” ayrı bir mesajdır.
- **Success:** Veri. Arka planda yenilenirken eski veriyi silme.

### Optimistic update

```tsx
const toggle = useMutation({
  mutationFn: (id: string) => api.toggleTodo(id),
  onMutate: async (id) => {
    await queryClient.cancelQueries({ queryKey: ['todos'] }) // geç gelen cevap üstüne yazmasın
    const previous = queryClient.getQueryData<Todo[]>(['todos'])
    queryClient.setQueryData<Todo[]>(['todos'], (old) =>
      old?.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    )
    return { previous }
  },
  onError: (_err, _id, ctx) => {
    queryClient.setQueryData(['todos'], ctx?.previous) // geri al
    toast.error('Kaydedilemedi, geri alındı')
  },
  onSettled: () => queryClient.invalidateQueries({ queryKey: ['todos'] }),
})
```

==Geri alma yoksa optimistic update yalan söyleyen bir arayüzdür.== Yalnızca düşük riskli ve çoğunlukla başarılı işlerde kullan: beğeni, işaretleme, sıralama. Ödeme ve stokta sunucuyu bekle.

Veri yalnızca tek bileşende görünüyorsa cache’e dokunmadan React 19’un `useOptimistic` hook’u ya da mutation’ın `variables` değeri de yeter.

## Aklında kalsın

- Birbirini dışlayan durumlar tek union’da durur.
- Boş liste hata değildir, ayrı bir ekrandır.
- Optimistic: iptal et, sakla, güncelle, geri al, yenile.

## Tuzaklar

- `if (!data) return <Spinner />` yazmak. Hata olunca spinner sonsuza kadar döner.
- `cancelQueries`’i atlamak. Yoldaki eski cevap optimistic değeri ezer.

## Devamı sorulabilir

- İki hızlı tıklamada ilk istek hata verirse ne olur?
- `never` ile eksik `case`’i derleme anında nasıl yakalarsın?
