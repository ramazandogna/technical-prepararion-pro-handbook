---
id: next-server-vs-client-components
baslik: Server ve Client Component sınırını nereye koyarsın?
soru_en: What is the difference between a Server and a Client Component in Next.js, how do you choose, and what does 'use client' do?
konu: nextjs
zorluk: orta
onem: sart
tur: karsilastirma
dakika: 6
etiketler: ["nextjs","rsc","use-client"]
kaynaklar: ["ios:next-server-vs-client-components","sbe:fe-next-rsc"]
ilgili: ["react-server-components","next-hydration-mismatch","fe-next-data-fetching"]
sahip: w1
---
## Soru

Bir ürün sayfasında ürün bilgisi, açıklama ve “Sepete ekle” butonu var. Hangi parça Server, hangisi Client Component olmalı? `'use client'` tam olarak ne yapar?

## İpuçları

1. App Router’da hiçbir şey yazmazsan bileşen hangi türdür?
2. Yalnızca tarayıcıda olabilecek şeyleri say: state, effect, tıklama, `window`.
3. `'use client'` yazdığın dosyanın import ettiği kütüphaneler nereye gider?
4. Client Component bir Server Component’i import edemez. Peki onu `children` olarak alabilir mi?

## Kısa cevap

Varsayılan Server Component’tir: veriyi sunucuda okur ve kodu tarayıcıya gitmez. State, event ya da tarayıcı API’si gereken parça Client Component olur. ==Sınırı ağacın yaprağına koyarım: sayfa sunucuda kalır, yalnızca buton istemciye gider.==

## Cevap

### Karar tablosu

| Server Component | Client Component |
|---|---|
| DB, servis ya da gizli anahtar okumak | `useState`, `useEffect` |
| Büyük kütüphane (markdown, tarih) | `onClick`, `onChange` |
| Statik içerik, SEO metni | `window`, `localStorage` |
| | Context provider |

### Örnek

```tsx
// app/products/[id]/page.tsx
import { notFound } from 'next/navigation'
import { db } from '@/lib/db'
import { AddToCartButton } from './add-to-cart-button'

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const product = await db.product.findUnique({ where: { id } })
  if (!product) notFound()
  return (
    <main>
      <h1>{product.name}</h1>
      <p>{product.description}</p>
      <AddToCartButton productId={id} />
    </main>
  )
}
```

```tsx
// app/products/[id]/add-to-cart-button.tsx
'use client'
import { useTransition } from 'react'
import { addToCart } from './actions'

export function AddToCartButton({ productId }: { productId: string }) {
  const [pending, startTransition] = useTransition()
  return (
    <button
      disabled={pending}
      onClick={() => startTransition(async () => { await addToCart(productId) })}
    >
      Sepete ekle
    </button>
  )
}
```

DB sorgusu ve ürün metni tarayıcıya kod olarak gitmez. Yalnızca buton hydrate edilir.

### `'use client'` ne yapar?

==Bir modül sınırı çizer: o dosya ve import ettiği her şey istemci paketine girer.== Her etkileşimli dosyaya yazman gerekmez. İstemci tarafının giriş dosyasına yazman yeter.

Client Component de ilk HTML için sunucuda render edilir. “Yalnızca tarayıcıda çalışır” anlamına gelmez.

### Birleştirme kuralları

- Server, Client’ı import edebilir ve ona **serileştirilebilir** prop verir. Sıradan fonksiyon geçmez, Server Action geçer.
- Client, Server’ı import edemez. Onu `children` olarak alır:

```tsx
// app/layout.tsx (Server)
<ThemeProvider>{children}</ThemeProvider>
```

`ThemeProvider` istemci kodudur ama içine gelen sayfalar sunucuda kalır.

### Gizli veriyi koru

Gizli anahtar ya da DB okuyan modülün başına `import 'server-only'` yaz. Biri onu istemci koduna import ederse build hata verir. `NEXT_PUBLIC_` ile başlayan ortam değişkenleri tarayıcı paketine yazılır, oraya gizli değer koyma.

Ayrıca Client Component’e DB satırının tamamını verme. Prop olarak geçen her alan tarayıcıda okunabilir.

## Aklında kalsın

- Varsayılan Server, ihtiyaç varsa Client.
- Sınır modül düzeyindedir ve yaprağa yakın durur.
- Client, Server içeriğini `children` ile alır.
- Sınırdan geçen prop herkese açıktır.

## Tuzaklar

- Kök layout’a `'use client'` yazmak. İçine import edilen her şey istemci paketine girer.
- Server Component’ten Client Component’e `onSave={() => ...}` geçmek.

## Devamı sorulabilir

- App Router’da bir context provider’ı nereye koyarsın?
- RSC payload nedir?
