---
id: next-auth-data-access-layer
baslik: Çok müşterili bir App Router projesinde yetkiyi nereye koyarsın?
soru_en: Design a data access layer for a multi-tenant App Router app that makes it hard to leak another tenant's data, and explain how it interacts with caching.
konu: nextjs
zorluk: zor
onem: sart
tur: tasarim
dakika: 12
etiketler: ["nextjs","yetkilendirme","multi-tenant","guvenlik"]
kaynaklar: ["ios:next-auth-data-access-layer"]
ilgili: ["next-server-actions","next-middleware-proxy","next-cache-components-ppr"]
sahip: w1
---
## Soru

Çok müşterili (multi-tenant) bir SaaS’ta sayfalar, Server Action’lar ve route handler’lar `invoice` verisini okuyup yazıyor. Yetki kontrolleri dağınık: kimi proxy’de, kimi sayfada, kimi yerde hiç yok.

Başka müşterinin verisini sızdırmayı zorlaştıran bir **veri erişim katmanı** tasarla ve yaz. Cache ile ilişkisini de anlat.

## İpuçları

1. Faturaya dokunan bütün giriş noktalarını say. Proxy ya da layout hangisini gerçekten korur?
2. Her okuma ve yazma aynı kontrolü yapacaksa kontrol nerede durmalı ki kimse unutmasın?
3. Müşteri filtresi bir `if` mi olmalı, sorgunun parçası mı?
4. Client Component’e DB satırı mı verirsin, yalnızca gereken alanları taşıyan bir nesne mi?
5. Cache anahtarında müşteri kimliği yoksa ikinci müşteri ne görür?

## Kısa cevap

Faturaya giden her yolu yalnızca sunucuda çalışan tek bir modülden geçiririm. ==Bu modül oturumu kendisi doğrular ve müşteri filtresini sorgunun içine yazar.== Sayfa, action ve route handler ORM’i doğrudan çağırmaz; proxy yalnızca erken yönlendirme yapar.

## Cevap

### Neden veriye en yakın yer?

- Server Action ve route handler’a doğrudan istek atılabilir, sayfadaki kontrol çalışmaz.
- Layout geçişlerde yeniden render olmaz, oturumu her seferinde denetlemez.
- Proxy’nin `matcher` ayarındaki bir değişiklik bir yolu sessizce korumasız bırakabilir.

### Katmanı yaz

```ts
// lib/dal.ts
import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { decryptAndValidate } from '@/lib/session'

export const verifySession = cache(async () => {
  const token = (await cookies()).get('session')?.value
  const session = token ? await decryptAndValidate(token) : null
  if (!session) redirect('/login')
  return { userId: session.userId, tenantId: session.tenantId, role: session.role }
})

export type InvoiceDTO = { id: string; number: string; total: number; status: string }

export async function listInvoices(): Promise<InvoiceDTO[]> {
  const { tenantId } = await verifySession()
  return db.invoice.findMany({
    where: { tenantId },
    select: { id: true, number: true, total: true, status: true },
    take: 100,
  })
}

export async function markPaid(invoiceId: string) {
  const { tenantId, role } = await verifySession()
  if (role !== 'admin') throw new Error('FORBIDDEN')

  const result = await db.invoice.updateMany({
    where: { id: invoiceId, tenantId },
    data: { status: 'paid' },
  })
  if (result.count === 0) throw new Error('NOT_FOUND')
}
```

```ts
// app/invoices/actions.ts
'use server'
import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { markPaid } from '@/lib/dal'

export async function markPaidAction(_prev: unknown, formData: FormData) {
  const id = z.uuid().safeParse(formData.get('id'))
  if (!id.success) return { error: 'Geçersiz fatura' }
  await markPaid(id.data)
  revalidatePath('/invoices')
  return { ok: true }
}
```

### Her kararın nedeni

- **`where: { id, tenantId }`**: ==başka müşterinin id’si gelirse hiçbir satır eşleşmez.== Ayrı bir `if` unutulabilir, sorgu koşulu unutulmaz.
- **Hep “bulunamadı”**: “yetkin yok” demek, kaydın başka müşteride var olduğunu ele verir.
- **`server-only`**: modül istemci koduna import edilirse build durur.
- **`React.cache`**: `verifySession` aynı istekte on kez çağrılsa da bir kez çalışır.
- **DTO ve `select`**: tarayıcıya yalnızca gereken alan gider. DTO, taşınacak alanları belirleyen sade nesnedir.

Route handler’da `redirect('/login')` yerine 401 dönmek gerekir. API için oturumu okuyan ama yönlendirmeyen ayrı bir fonksiyon yaz.

### Cache ile ilişkisi

Müşteriye özel veri ortak cache’e anahtarsız girerse ilk müşterinin faturası ikincisine gösterilir.

```ts
async function getUnpaidCount(tenantId: string) {
  'use cache'
  cacheTag(`invoices-${tenantId}`)
  return db.invoice.count({ where: { tenantId, status: 'unpaid' } })
}
```

`'use cache'` argümanları anahtara ekler, bu yüzden `tenantId` **argüman** olmalı. Bu fonksiyonu dışa açma, çağıran `tenantId` değerini her zaman `verifySession()` sonucundan alsın. `'use cache: private'` ise sunucuda istekler arası saklanmaz, yalnızca o tarayıcıda tutulur.

### İkinci savunma hattı

PostgreSQL’de row-level security, filtre unutulsa bile satırı gizler. Ayrıca A müşterisinin oturumuyla B’nin id’sini deneyen entegrasyon testleri yaz.

## Aklında kalsın

- Yetki verinin okunduğu yerde denetlenir.
- Müşteri filtresi sorgunun parçasıdır.
- Proxy ve layout kolaylık sağlar, güvenlik sınırı değildir.
- Cache anahtarı müşteriyi içermelidir.

## Tuzaklar

- Kontrolü yalnızca `layout.tsx` içine koymak.
- Farklı durumlar için 403 ve 404 dönüp kaydın varlığını sızdırmak.
- Şema doğrulamasını yetki kontrolü sanmak.

## Devamı sorulabilir

- Müşteri izolasyonunu otomatik testle nasıl kanıtlarsın?
- Arka plan işinde oturum yokken bu katmanı nasıl kullanırsın?
