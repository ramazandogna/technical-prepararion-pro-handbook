---
id: react-server-components
baslik: React Server Components ile SSR arasındaki fark nedir?
soru_en: What are React Server Components, and how are they different from SSR? What do 'use client' and 'use server' actually mean?
konu: react
zorluk: zor
onem: sart
tur: kavram
dakika: 6
etiketler: ["react","rsc","ssr","hydration"]
kaynaklar: ["ios:react-server-components","sbe:fe-react-rsc-hydration"]
ilgili: ["next-server-vs-client-components","react-ssr-hydration-mismatch","next-server-actions"]
sahip: w1
---
## Soru

React Server Components (RSC) nedir ve SSR’dan farkı ne? `'use client'` tam olarak neyi işaretler, `'use server'` bu resmin neresinde? Hydration’ın rolünü de anlat.

## İpuçları

1. SSR “ilk HTML nerede üretiliyor?” sorusunu cevaplar. RSC hangi soruyu cevaplar?
2. Yalnızca sunucuda çalışan bir bileşenin kodu tarayıcıya gider mi? Hydrate edilir mi?
3. `'use client'` bir bileşeni mi, bir modülü mü işaretler? O modülün import ettikleri ne olur?
4. `'use server'` fonksiyonunu tarayıcı çağırabiliyorsa onu başka kim çağırabilir?

## Kısa cevap

SSR bir **render tekniğidir**: ağacı sunucuda HTML’e çevirir, sonra tarayıcıda hydrate eder. RSC bir **bileşen türüdür**: yalnızca sunucuda çalışır, kodu tarayıcıya gitmez ve hydrate edilmez. ==İkisi rakip değildir, framework’ler birlikte kullanır.==

## Cevap

### İki kavramı ayır

| | SSR | Server Component |
|---|---|---|
| Ne? | HTML üretme tekniği | Bileşen türü |
| Kodu tarayıcıya gider mi? | Client Component’lerinki gider | Hayır |
| Hydrate edilir mi? | Evet | Hayır |
| `async` olabilir mi? | Bileşen türüne bağlı | Evet, DB’yi doğrudan okuyabilir |
| State ve event | Hydration’dan sonra | Yok |

Hydration, React’in hazır HTML’e olay dinleyicilerini ve state’i bağlamasıdır. Server Component’in tarayıcıda yapacak işi olmadığı için bu adıma girmez.

### Kodda görelim

```tsx
// app/orders/page.tsx: Server Component
import { db } from '@/lib/db'
import { OrderFilters } from './order-filters'
import { Summary } from './summary'

export default async function OrdersPage() {
  const orders = await db.order.findMany({ take: 50 })
  return (
    <OrderFilters initialOrders={orders}>
      <Summary />
    </OrderFilters>
  )
}
```

```tsx
// app/orders/order-filters.tsx
'use client'
import { useState, type ReactNode } from 'react'

type Order = { id: string; title: string }
type Props = { initialOrders: Order[]; children: ReactNode }

export function OrderFilters({ initialOrders, children }: Props) {
  const [text, setText] = useState('')
  const visible = initialOrders.filter((o) => o.title.includes(text))
  return (
    <section>
      <input value={text} onChange={(e) => setText(e.target.value)} />
      <ul>{visible.map((o) => <li key={o.id}>{o.title}</li>)}</ul>
      {children}
    </section>
  )
}
```

`Summary` bir Server Component olabilir. Client Component onu import etmez, hazır sonuç olarak `children` ile alır.

### `'use client'` neyi işaretler?

==`'use client'` modül grafiğinde bir sınırdır: o dosya ve import ettiği her şey istemci koduna katılır.== Bu bileşenler yine sunucuda HTML’e çevrilir, sonra hydrate edilir. Sınırı geçen prop’lar serileştirilebilir olmalı. Sıradan fonksiyon ve sınıf örneği geçemez.

### `'use server'` neyi işaretler?

Sunucuda çalışan ama istemciden çağrılabilen async fonksiyonları işaretler. Server Component’i işaretlemez, onun için bir yönerge yoktur. Çağrı ağ üzerinden gider, bu yüzden her fonksiyonun içinde kimlik, yetki ve girdi kontrolü yap.

### Ne kazanır, ne ödersin?

Daha az JavaScript ve veriye yakın kod kazanırsın. Karşılığında framework desteğine bağlanır, serileştirme sınırlarıyla ve iki ortamlı bir düşünme biçimiyle çalışırsın.

## Aklında kalsın

- SSR “HTML nerede üretiliyor”, RSC “bu bileşen nerede çalışıyor” sorusudur.
- Server Component tarayıcıya JavaScript göndermez.
- `'use client'` bir modül sınırıdır, yaprağa yakın dursun.
- `'use server'` fonksiyonu herkese açık bir endpoint gibi korunur.

## Tuzaklar

- “RSC, SSR’ın yeni adı” demek.
- “Client Component yalnızca tarayıcıda çalışır” demek. İlk HTML için sunucuda da çalışır.
- Her dosyanın başına `'use client'` yazmak.

## Devamı sorulabilir

- Sunucuda render edilen bir layout içine etkileşimli bir bileşeni nasıl koyarsın?
- Server Component’te context neden kullanılamaz?
