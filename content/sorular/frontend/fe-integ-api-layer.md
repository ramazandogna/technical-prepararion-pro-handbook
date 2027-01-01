---
id: fe-integ-api-layer
baslik: API katmanını nasıl kurar, tipleri backend’le nasıl eşit tutarsın?
soru_en: How do you design the API layer of a frontend, and how do you keep its types in sync with the backend?
konu: frontend
zorluk: orta
onem: iyi
tur: tasarim
dakika: 6
etiketler: ["openapi","codegen","type-safety","architecture"]
kaynaklar: ["sbe:fe-integ-api-layer"]
ilgili: ["fe-integ-fetch-axios","fe-arch-error-validation","fe-integ-rest-contract","be-int-rest-graphql-trpc"]
sahip: w3
---
## Soru

Backend `totalPrice` alanını `total` yaptı. TypeScript hata vermedi, ekranda `NaN` çıktı. API katmanını nasıl kurarsın ki bu değişiklik build’de yakalansın ve tek dosyayı etkilesin?

## İpuçları

1. Frontend’deki tipi kim yazdı? Backend değişince o tip nasıl haberdar olacak?
2. `fetch` çağrısı kaç bileşende geçiyor? Kaç yerde geçmeli?
3. Backend zaten makinece okunan bir sözleşme üretebiliyor. Bunu TypeScript’e çevirebilir misin?

## Kısa cevap

Bileşen hook’u, hook endpoint fonksiyonunu, o da ortak HTTP istemcisini çağırır. ==Tipleri elle yazmam, backend’in OpenAPI şemasından üretirim; sözleşme bozulursa frontend build’i kırılır.== Backend biçimini ekran biçimine çeviren adapter değişikliği tek dosyada tutar.

## Cevap

### Katmanlar

```text
OrderTable.tsx          ekran
  useOrderQuery()       cache, loading, hata
    getOrder()          endpoint + DTO -> ekran modeli
      api client        base URL, auth, hata biçimi
        OpenAPI tipleri üretilmiş dosya, elle değişmez
```

### Tip üretimi

```bash
npx openapi-typescript https://api.example.com/v3/api-docs -o src/shared/api/schema.d.ts
```

Spring’de springdoc, NestJS’te `@nestjs/swagger` bu şemayı verir.

```ts
// shared/api/client.ts
import createClient from 'openapi-fetch'
import type { components, paths } from './schema'

export const api = createClient<paths>({ baseUrl: '/api' })
export type OrderDto = components['schemas']['Order']
```

```ts
// features/orders/api.ts
import { queryOptions } from '@tanstack/react-query'
import { api, type OrderDto } from '@/shared/api/client'

const toOrder = (dto: OrderDto) => ({
  id: dto.id,
  total: dto.total / 100,               // alan adı değişirse burada derlenmez
  createdAt: new Date(dto.createdAt),
})

export const orderQuery = (id: string) => queryOptions({
  queryKey: ['orders', id],
  queryFn: async ({ signal }) => {
    const { data, response } = await api.GET('/orders/{id}', { params: { path: { id } }, signal })
    if (!data) throw new ApiError(response.status, 'Sipariş alınamadı')
    return toOrder(data)
  },
})
```

Bileşen yalnızca `useQuery(orderQuery(id))` yazar. Yol, parametre ve cevap tiplidir.

### CI zinciri

1. Backend PR’ı şemayı üretir, geriye uyumsuz değişikliği bir diff aracı (örneğin oasdiff) işaretler.
2. Frontend CI tipleri yeniden üretir ve `tsc --noEmit` çalıştırır.
3. Üretilen dosya commit’teki ile aynı değilse build düşer.

### Sınırı

==Üretilen tip bir sözdür, denetim değildir.== Sunucu şemaya uymazsa TypeScript fark etmez. Ödeme ve üçüncü taraf gibi kritik cevabı ayrıca Zod ile parse et.

### Seçenekler

| Durum | Seçim |
|---|---|
| Java, Go gibi ayrı dilde backend | OpenAPI |
| İki taraf da TypeScript, aynı repo | tRPC ya da ortak Zod şeması |
| Çok istemci, esnek alan seçimi | GraphQL + codegen |

Mobil uygulama eski sürümde kalabildiği için alan silmeden önce ikisini bir süre birlikte döndür.

## Aklında kalsın

- Bileşen `fetch` bilmez.
- Tip üretilir, yazılmaz.
- Adapter değişikliği kapıda durdurur.
- Tip söz, parse denetimdir.

## Tuzaklar

- Üretilen dosyayı elle düzeltmek.
- `as Order` ile uyuşmazlığı susturmak.

## Devamı sorulabilir

- Backend ekibi şemayı güncel tutmuyorsa ne yaparsın?
- Mock’ları da bu şemadan üretebilir misin?
