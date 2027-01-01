---
id: be-rt-monorepo-shared-types
baslik: Frontend ile NestJS arasında tip ve doğrulamayı paylaşan bir monorepo nasıl tasarlanır?
soru_en: The API renames a field and the UI breaks in production. Design a monorepo where both share types and validation, and explain the trade-offs.
konu: backend
zorluk: zor
onem: iyi
tur: tasarim
dakika: 20
etiketler: ["monorepo","typescript","nestjs","vue","react","zod","pnpm"]
kaynaklar: ["ios:be-rt-monorepo-shared-types"]
ilgili: ["be-int-rest-graphql-trpc","be-api-openapi","be-pagination-versioning"]
sahip: w5
---
## Soru

Vue ya da React arayüzün ve NestJS API’n var. API bir alanın adını değiştirdi, arayüz üretimde bozuldu. İkisinin tipleri ve doğrulamayı paylaştığı bir monorepo tasarla. Bedelini de anlat.

## İpuçları

1. Paylaşılan TypeScript tipi derlemede korur. Tarayıcıdaki eski arayüz yeni API ile konuşursa kim korur?
2. Ortak pakete ne girmemeli? ORM entity’sini düşün.
3. Tip ile doğrulamayı aynı kaynaktan üretebilir misin?
4. API ve arayüz aynı anda yayınlanmaz. Alan adını kaç adımda değiştirirsin?

## Kısa cevap

Framework’süz bir `contracts` paketi açar, zod şemalarını orada tutar ve tipleri onlardan üretirim. API istekleri bu şemayla doğrular, arayüz aynı tipleri kullanır, CI ikisini birlikte derler. ==Paylaşılan tip yayın sırası sorununu çözmez, bu yüzden değişiklikler geriye uyumlu kalmalıdır.==

## Cevap

### Yerleşim

```text
apps/web              Vue ya da React, Vite
apps/api              NestJS
packages/contracts    zod şemaları ve tipler, framework yok
pnpm-workspace.yaml
```

```ts
// packages/contracts/src/orders.ts
import { z } from 'zod'

export const OrderDto = z.object({
  id: z.uuid(),
  totalMinor: z.number().int(),          // kuruş, sent gibi en küçük birim
  status: z.enum(['open', 'cancelled']),
})
export type OrderDto = z.infer<typeof OrderDto>

export const CancelOrderBody = z.object({ reason: z.string().max(500).optional() })
export type CancelOrderBody = z.infer<typeof CancelOrderBody>
```

İki uygulama da `"@app/contracts": "workspace:*"` ile bağlanır.

### API tarafı

Nest 12’de şema doğrudan parametreye verilir:

```ts
app.useGlobalPipes(new StandardSchemaValidationPipe())

@Post(':id/cancel')
cancel(
  @Param('id') id: string,
  @Body({ schema: CancelOrderBody }) body: CancelOrderBody,
): Promise<OrderDto> {
  return this.orders.cancel(id, body.reason)
}
```

Eski sürümlerde `schema.parse` çağıran on satırlık bir pipe aynı işi yapar.

### Arayüz tarafı

```ts
export async function getOrder(id: string): Promise<OrderDto> {
  const res = await fetch(`/api/orders/${id}`)
  if (!res.ok) throw new ApiError(res.status)
  return OrderDto.parse(await res.json())   // uyumsuzluk burada açıkça patlar
}
```

`parse` tarayıcıya zod’u da taşır. İstersen yalnızca geliştirmede ya da kritik yanıtlarda çalıştır.

### Pakete ne girmez?

ORM entity’leri, Nest decorator’ları, dışarı açmadığın kolonlar, gizli değerler. ==Sözleşme ağdan geçen biçimi anlatır, veritabanı tablosunu değil.== Entity’yi paylaşırsan `passwordHash` bir gün tipte, sonra yanıtta görünür.

### Kaynaktan mı, derlenmiş mi?

- **Kaynaktan:** `exports` `src/index.ts`’e bakar. Anında güncellenir, küçük ekip için en kolayı.
- **Derlenmiş:** TypeScript project references ve `tsc -b`. Büyük repoda artımlı derleme ve net sınır sağlar.

### CI

Turborepo ya da Nx yalnızca etkilenen paketleri çalıştırır ve sonucu saklar. `contracts` değişince iki uygulama da tip kontrolünden geçer. Alan adı değiştiyse arayüz derlenmez.

### Yayın sırası

API yayınlandı, kullanıcının sekmesinde eski arayüz açık. Güvenli yol:

1. Yeni alanı ekle, eskisini de dön.
2. Arayüzü yeni alana geçir.
3. Eski arayüz trafiği bitince eski alanı sil.

### Alternatif

API’yi başka ekipler ya da diller kullanıyorsa OpenAPI belgesi üretip istemci üret. Tek ekip ve iki ucu TypeScript ise zod paketi daha basittir.

## Aklında kalsın

- Tek kaynak: şema, tipler ondan.
- Ağ biçimini paylaş, entity’yi değil.
- CI iki uygulamayı birlikte derler.
- Yayın atomik değil: ekle, geçir, sil.

## Tuzaklar

- Ortak tipin üretimdeki uyumsuzluğu önlediğini sanmak.
- `shared` paketini her şeyin atıldığı yere çevirmek.

## Devamı sorulabilir

- Mobil uygulama da kullansa paketi nasıl sürümlerdin?
- Paket sınırlarını lint ile nasıl korursun?
