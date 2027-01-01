---
id: react-usereducer-ne-zaman
baslik: useState yerine ne zaman useReducer seçersin?
soru_en: When would you choose useReducer over useState?
konu: react
zorluk: kolay
onem: iyi
tur: karsilastirma
dakika: 5
etiketler: ["react","usereducer","usestate","state"]
kaynaklar: ["repo:fullstack-interview-prep/04-react-app/src/pages/HooksTour.jsx"]
ilgili: ["fe-react-state-props","react-context-performance","fe-vue-flux"]
sahip: w1
---
## Soru

Aşağıdaki state’te hangi imkânsız durum oluşabilir? `useReducer` ile nasıl düzeltirsin, her yerde mi kullanırsın?

```jsx
const [loading, setLoading] = useState(false)
const [error, setError] = useState(null)
const [data, setData] = useState(null)
```

## İpuçları

1. `loading` true iken `error` da dolu olabilir mi? Kod buna izin veriyor mu?
2. Bir olay üç state’i birden değiştiriyorsa bunları kim birlikte tutuyor?
3. Reducer saf bir fonksiyondur: `(state, action) => yeniState`.

## Kısa cevap

Birbirine bağlı alanlar birlikte değişiyorsa ya da güncelleme kuralları çoğaldıysa `useReducer` seçerim. ==Bileşen “ne olduğunu” söyler, “state’in nasıl değişeceğini” reducer bilir.== Tek başına duran basit değer için `useState` yeter.

## Cevap

### Sorun

Üç ayrı state ile “yükleniyor ama hata da var” gibi anlamsız birleşimler mümkündür. Her handler üçünü de doğru sırayla güncellemeyi hatırlamak zorunda.

### Reducer ile

```tsx
type State =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: User[] }
  | { status: 'error'; message: string }

type Action =
  | { type: 'started' }
  | { type: 'loaded'; data: User[] }
  | { type: 'failed'; message: string }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'started': return { status: 'loading' }
    case 'loaded': return { status: 'success', data: action.data }
    case 'failed': return { status: 'error', message: action.message }
  }
}

function Users() {
  const [state, dispatch] = useReducer(reducer, { status: 'idle' })

  async function load() {
    dispatch({ type: 'started' })
    try {
      dispatch({ type: 'loaded', data: await fetchUsers() })
    } catch (e) {
      dispatch({ type: 'failed', message: (e as Error).message })
    }
  }

  return (
    <section>
      <button onClick={load} disabled={state.status === 'loading'}>Yükle</button>
      {state.status === 'error' && <p role="alert">{state.message}</p>}
      {state.status === 'success' && <p>{state.data.length} kullanıcı</p>}
    </section>
  )
}
```

==Union tip imkânsız durumları yazılamaz hale getirir.==

### Ne kazandık?

- Reducer saf bir fonksiyon, bileşen olmadan test edilir.
- `dispatch` referansı sabittir, memo’lu child’a güvenle geçer.
- Action adları (`started`, `failed`) ne olduğunu okutur.

### Karar

| `useState` | `useReducer` |
|---|---|
| Bağımsız, basit değer | Birlikte değişen alanlar |
| Bir iki güncelleme yeri | Çok sayıda güncelleme yeri |
| | Geçiş kuralları test edilmeli |

Tek bir nesneyi `useState` içinde tutmak da ara çözümdür. Redux aynı fikri uygulama düzeyine taşır, `useReducer` ise tek bileşene aittir.

## Aklında kalsın

- Birlikte değişen state’i birlikte tut.
- Reducer saftır: istek atmaz, state’i yerinde değiştirmez.
- Union tip, boolean yığınından iyidir.

## Tuzaklar

- Reducer içinde `fetch` yapmak ya da `state.items.push()` yazmak.
- Tek bir aç/kapa değeri için reducer yazmak.

## Devamı sorulabilir

- Reducer’ı context ile birleştirince ne elde edersin, sınırı ne olur?
