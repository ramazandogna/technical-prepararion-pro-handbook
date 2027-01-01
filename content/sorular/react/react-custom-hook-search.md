---
id: react-custom-hook-search
baslik: Debounce’lu arama yapan bir useSearch hook’u nasıl yazarsın?
soru_en: Write useSearch(query): debounce by 300 ms, fetch results, cancel stale requests and return a typed status. What makes a good custom hook?
konu: react
zorluk: orta
onem: iyi
tur: kod
dakika: 12
etiketler: ["react","custom-hook","debounce","typescript","abortcontroller"]
kaynaklar: ["ios:react-custom-hook-search","sbe:fe-react-custom-hooks"]
ilgili: ["react-useeffect-pitfalls","vue-composable-usefetch","react-performance-transitions","js-debounce-throttle-race"]
sahip: w1
---
## Soru

`useSearch(query)` yaz:

- Yazma bittikten 300 ms sonra `/api/search?q=` adresine istek atsın.
- Eski isteği iptal etsin.
- `{ status, results, error }` döndürsün, tipli ve yeniden kullanılabilir olsun.

Custom hook’u ne zaman yazarsın, iyi olanı ne belirler?

## İpuçları

1. İki ayrı iş var: “yazma bitsin diye beklemek” ve “eski cevabı göstermeden istek atmak”. Her biri ayrı hook olabilir mi?
2. Bekleme için effect içinde `setTimeout` kur. Her tuşta sayacı ne sıfırlar?
3. İstek için her çalışmada bir `AbortController` aç, cleanup’ta iptal et.
4. Durumu `idle`, `loading`, `success`, `error` olan bir union ile tiple.

## Kısa cevap

İki küçük hook birleştiririm: `useDebouncedValue` yazmanın durmasını bekler, `useSearch` sonuçtaki değerle istek atar. ==İptali effect’in cleanup’ına koyarım, böylece geç gelen eski cevap yenisini ezemez.== Custom hook state’i değil **mantığı** paylaşır, her çağıranın kendi state’i olur.

## Cevap

### 1. Bekleme hook’u

```tsx
import { useEffect, useState } from 'react'

export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])
  return debounced
}
```

Her tuşta önce eski cleanup çalışır ve önceki sayaç silinir. Yalnızca 300 ms duraklama olunca değer güncellenir.

### 2. Arama hook’u

```tsx
type SearchState<T> =
  | { status: 'idle' | 'loading' | 'success'; results: T[]; error: null }
  | { status: 'error'; results: T[]; error: Error }

export function useSearch<T>(query: string): SearchState<T> {
  const q = useDebouncedValue(query.trim())
  const [state, setState] = useState<SearchState<T>>({ status: 'idle', results: [], error: null })

  useEffect(() => {
    if (!q) {
      setState({ status: 'idle', results: [], error: null })
      return
    }
    const controller = new AbortController()
    setState((s) => ({ status: 'loading', results: s.results, error: null }))

    fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json() as Promise<T[]>
      })
      .then((results) => setState({ status: 'success', results, error: null }))
      .catch((error: Error) => {
        if (error.name === 'AbortError') return
        setState((s) => ({ status: 'error', results: s.results, error }))
      })

    return () => controller.abort()
  }, [q])

  return state
}
```

### Kullanımı

```tsx
const [text, setText] = useState('')
const { status, results } = useSearch<Product>(text)
```

### Kararların nedeni

- **`encodeURIComponent`:** `a&b` araması URL’yi bozmasın.
- **Yüklenirken eski sonuçları tutmak:** liste her aramada boşalıp titremez.
- **Union tip:** `status === 'error'` kontrolünden sonra TypeScript `error` değerinin dolu olduğunu bilir.
- **İptal:** yalnızca yarışı değil, unmount durumunu da çözer.

### İyi custom hook

- Adı `use` ile başlar ve içinde hook çağırır. Hook çağırmayan yardımcıya `use` deme.
- Tek iş yapar. `useDebouncedValue` arama dışında da işe yarar.
- ==Aynı state’li mantık ikinci bileşende de gerekince ya da effect bileşeni okunmaz yapınca yaz.==

### Üretimde

TanStack Query’de `queryKey: ['search', q]` cache, tekrar deneme ve istek birleştirme ekler. Debounce yine sende kalır. Test için `renderHook`, sahte zamanlayıcı ve MSW kullan.

## Aklında kalsın

- Küçük hook’ları birleştir.
- Debounce, cleanup’ı olan bir timer’dır.
- Eski isteği cleanup iptal eder.
- Custom hook mantık paylaşır, state paylaşmaz.

## Tuzaklar

- Debounce edilmiş fonksiyonu render içinde oluşturmak. Her render yeni bir sayaç demektir, gecikme çalışmaz.
- İki bileşende aynı hook’u çağırınca state’in ortak olacağını sanmak.

## Devamı sorulabilir

- Sonuçları sorgu başına nasıl cache’lersin?
- Debounce ile `useDeferredValue` arasındaki fark nedir?
