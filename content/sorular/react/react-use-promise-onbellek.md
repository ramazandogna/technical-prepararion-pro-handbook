---
id: react-use-promise-onbellek
baslik: use(fetch(...)) neden sonsuza kadar yükleniyor gösterir?
soru_en: This component stays stuck on the Suspense fallback and keeps firing requests. Why, and how should you use use(promise)?
konu: react
zorluk: orta
onem: iyi
tur: hata-bul
dakika: 6
etiketler: ["react","use","suspense","promise"]
kaynaklar: ["repo:fullstack-interview-prep/04-react-app/src/pages/React19Page.jsx"]
ilgili: ["react-error-boundaries-suspense","react-rules-of-hooks","react-19-yenilikleri"]
sahip: w1
---
## Soru

Bileşen fallback’te takılı kalıyor ve Network panelinde istekler birikiyor. Neden?

```jsx
'use client'
function Profile({ id }) {
  const user = use(fetch(`/api/users/${id}`).then((r) => r.json()))
  return <h1>{user.name}</h1>
}

<Suspense fallback={<p>Yükleniyor…</p>}>
  <Profile id={1} />
</Suspense>
```

## İpuçları

1. `use` bekleyen bir promise görünce bileşeni askıya alır. Promise bitince React ne yapar?
2. Bileşen yeniden render olunca `fetch(...)` satırı yine çalışır. Bu aynı promise mi?
3. Promise’i render’ın dışında kim oluşturup saklayabilir?

## Kısa cevap

Her render yeni bir `fetch` ve yeni bir promise üretir; biri bitince React yeniden render eder ve yeni promise’i beklemeye başlar. ==`use` fonksiyonuna verilen promise render’lar arasında aynı kalmalıdır.== Promise’i Server Component’ten prop olarak geçir ya da bir cache’ten al.

## Cevap

### Döngü

```text
render -> yeni promise -> askıya al -> promise bitti
   ^                                       |
   +------------- yeniden render <---------+
```

React geliştirmede, cache’lenmemiş promise kullandığını söyleyen bir uyarı verir.

### Çözüm 1: Server Component’ten geçir

```tsx
// app/users/[id]/page.tsx
import { Suspense } from 'react'
import { getUser } from '@/lib/users'
import { Profile } from './profile'

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const userPromise = getUser(id) // await yok
  return (
    <Suspense fallback={<p>Yükleniyor…</p>}>
      <Profile userPromise={userPromise} />
    </Suspense>
  )
}
```

```tsx
// app/users/[id]/profile.tsx
'use client'
import { use } from 'react'

export function Profile({ userPromise }: { userPromise: Promise<{ name: string }> }) {
  const user = use(userPromise)
  return <h1>{user.name}</h1>
}
```

İstek sunucuda başlar, sayfa onu beklemeden akar. Promise tek yerde oluştuğu için kararlıdır.

### Çözüm 2: cache

```js
const cache = new Map()

function getUser(id) {
  if (!cache.has(id)) {
    cache.set(id, fetch(`/api/users/${id}`).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return r.json()
    }))
  }
  return cache.get(id)
}
```

Bu küçük örnek ne zaman silineceğini bilmez, hatayı da saklar. Gerçek projede TanStack Query’nin `useSuspenseQuery` hook’u bu işi üstlenir.

### `use` hakkında

- Promise ya da context okur.
- Koşul ve döngü içinde çağrılabilir.
- ==`try/catch` içine yazılamaz, reddi en yakın error boundary yakalar.==
- Server Component’te `await` çoğu zaman daha sade seçimdir.

## Aklında kalsın

- Render içinde promise üretme.
- Promise’i sunucudan geçir ya da cache’le.
- Bekleme Suspense’e, hata error boundary’ye gider.

## Tuzaklar

- `useMemo` ile promise saklamak. İlk render askıya alınırsa React onun sonucunu atar, promise yeniden oluşur.

## Devamı sorulabilir

- `use(ThemeContext)` ile `useContext(ThemeContext)` arasındaki fark nedir?
