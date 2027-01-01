---
id: next-not-found-vs-error
baslik: Kullanıcı yoksa not-found mu, error mı göstermelisin?
soru_en: What is the difference between not-found and error boundaries in the App Router, and when do you use each?
konu: nextjs
zorluk: kolay
onem: iyi
tur: karsilastirma
dakika: 4
etiketler: ["nextjs","error-boundary","not-found"]
kaynaklar: ["repo:fullstack-interview-prep/05-nextjs-app/README.md"]
ilgili: ["next-app-router-basics","react-error-boundaries-suspense","next-streaming-suspense"]
sahip: w1
---
## Soru

`/users/42` açılıyor. İki ayrı durum düşün: kullanıcı silinmiş ya da API 500 dönüyor. Hangi dosya ne zaman görünmeli? Aşağıdaki `getUser` neden sorunlu?

```ts
export async function getUser(id: string) {
  try {
    const res = await fetch(`${process.env.API_URL}/users/${id}`)
    return await res.json()
  } catch {
    return null
  }
}
```

## İpuçları

1. Silinmiş kullanıcı beklenen bir durum mu, arıza mı?
2. `fetch` 404 ve 500’de hata fırlatır mı?
3. Arama motoru “bulunamadı” ile “şu an bozuk” cevabını aynı mı yorumlamalı?

## Kısa cevap

==Veri yoksa `notFound()`, bir şey bozulduysa hata fırlatırım.== `not-found.tsx` “böyle bir sayfa yok” der, `error.tsx` “şu an açılamadı, tekrar dene” der. Sorudaki kod iki durumu karıştırır ve 500 cevabını geçerli veri gibi döndürebilir.

## Cevap

### Veri fonksiyonu durumu ayırsın

```ts
import 'server-only'

export async function getUser(id: string): Promise<User | null> {
  const res = await fetch(`${process.env.API_URL}/users/${encodeURIComponent(id)}`)
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Kullanıcı servisi ${res.status} döndü`)
  return res.json()
}
```

### Sayfa karar versin

```tsx
// app/users/[id]/page.tsx
import { notFound } from 'next/navigation'

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await getUser(id)
  if (!user) notFound()
  return <h1>{user.name}</h1>
}
```

`notFound()` özel bir hata fırlatır, sonraki satırlar çalışmaz. Onu `try/catch` içine alma, yoksa kendi catch’in yakalar.

### İki ekran

```tsx
// app/users/[id]/not-found.tsx
import Link from 'next/link'

export default function NotFound() {
  return <p>Bu kullanıcı bulunamadı. <Link href="/users">Listeye dön</Link></p>
}
```

```tsx
// app/users/[id]/error.tsx
'use client'

export default function Error({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div role="alert">
      <p>Kullanıcı şu an yüklenemedi.</p>
      {error.digest && <small>Hata kodu: {error.digest}</small>}
      <button onClick={() => retry()}>Tekrar dene</button>
    </div>
  )
}
```

| | `not-found.tsx` | `error.tsx` |
|---|---|---|
| Durum | Beklenen yokluk | Beklenmeyen arıza |
| Tetikleyen | `notFound()` | Fırlatılan hata |
| Tür | Server Component olabilir | Client Component |
| Kullanıcıya | Başka yere git | Tekrar dene |

### Bilmen gerekenler

- Üretimde Server Component hatasının gerçek mesajı tarayıcıya gitmez. ==`digest` kodunu sunucu logunda arayarak asıl hatayı bulursun.==
- `retry` Next.js 16.3’ten beri kararlıdır ve veriyi yeniden çeker.
- Kök layout hatası için `global-error.tsx` gerekir, kendi `<html>` ve `<body>` etiketini yazar.
- Streaming başladıktan sonra `notFound()` çağrılırsa status 200 kalır, sayfaya `noindex` eklenir.

## Aklında kalsın

- Yokluk bir sonuçtur, arıza bir hatadır.
- `null` ve `throw` ayrımını veri fonksiyonu yapar.
- `digest` ile log’u eşleştir.

## Tuzaklar

- Her hatayı yakalayıp `null` dönmek. Servis çökünce bütün kullanıcılar “silinmiş” görünür.

## Devamı sorulabilir

- Başka birinin kaydına giren kullanıcıya 403 mü, 404 mü gösterirsin?
