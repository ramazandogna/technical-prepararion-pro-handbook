---
id: fe-ts-type-safe-api
baslik: Frontend ile backend arasında tip güvenliğini nasıl kurarsın?
soru_en: How do you keep types safe between frontend and backend? Should DTO types and domain types be separate?
konu: typescript
zorluk: orta
onem: iyi
tur: tasarim
dakika: 8
etiketler: ["api","dto","zod","openapi"]
kaynaklar: ["sbe:fe-ts-type-safe-api"]
ilgili: ["ts-runtime-vs-compile-time","ts-utility-types","ts-branded-types"]
sahip: w2
---
## Soru

Backend bir alanın adını değiştirdi, frontend derlendi ama üretimde bozuldu. Bunu önleyecek yapıyı anlat. API’den gelen tip ile uygulamanın kullandığı tip ayrı olmalı mı?

## İpuçları

1. Aynı tip iki projede elle yazılıyorsa birinin eskidiğini kim söyler?
2. Tipi tek kaynaktan üretmenin yolları: OpenAPI, paylaşılan paket, tRPC. Ekip yapına hangisi uyar?
3. Üretilmiş tip, gelen verinin gerçekten o şekilde olduğunu kanıtlar mı?
4. API tarihi string olarak verir, arayüz `Date` ister. Bu dönüşüm nerede yapılmalı?

## Kısa cevap

Tipleri tek kaynaktan üretirim, genelde OpenAPI şemasından, ve yanıtı API katmanında şemayla doğrularım. ==API’nin verdiği şekil (DTO) ile uygulamanın kullandığı şekli ayırır, dönüşümü tek yerde yaparım.== Böylece backend değişikliği bütün ekrana yayılmaz.

## Cevap

### 1. Tek kaynak

| Durum | Yol |
| --- | --- |
| Backend başka dilde, örneğin Spring | OpenAPI’den tip üret: `openapi-typescript`, `orval` |
| İki taraf TypeScript, tek repo | paylaşılan paket ya da tRPC |
| Dış servis | şemayı sen yaz, tipi ondan türet |

Üretimi CI’a koy. Alan adı değişince frontend derlenmez, sorun üretime gitmeden görünür.

### 2. Sınırda doğrulama

Üretilmiş tip bir beklentidir. Sunucu eski sürümde kalmış ya da bir proxy hata sayfası dönmüş olabilir.

### 3. DTO’dan domain’e dönüşüm

```ts
import { z } from 'zod'

const OrderDto = z.object({
  id: z.string(),
  total_cents: z.number().int(),
  created_at: z.iso.datetime(), // Zod 4
  note: z.string().nullable(),
})
type OrderDto = z.infer<typeof OrderDto>

type Order = { id: string; total: number; createdAt: Date; note?: string }

function toOrder(dto: OrderDto): Order {
  return {
    id: dto.id,
    total: dto.total_cents / 100,
    createdAt: new Date(dto.created_at),
    note: dto.note ?? undefined,
  }
}

async function getOrder(id: string): Promise<Order> {
  const res = await fetch(`/api/orders/${encodeURIComponent(id)}`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return toOrder(OrderDto.parse(await res.json()))
}
```

Bileşenler `total_cents` ya da `created_at` adını hiç görmez. ==Alan adı değişirse tek bir fonksiyon değişir.== Backend’deki entity ve DTO ayrımının aynısıdır.

### Her zaman gerekir mi?

Hayır. Arayüz API’nin şeklini olduğu gibi kullanıyorsa ikinci tip gereksiz koddur. Tarih, para, `null` ya da adlandırma farkı olduğunda ayır.

### Uyumluluk kuralı

Şema ayrıntılı ama kırılgan olmasın. Bilinmeyen alanı hata sayma: Zod’da `z.object` fazla alanı varsayılan olarak atar. Böylece backend yeni alan ekleyince eski frontend bozulmaz. Enum değerlerinde de bilinmeyen değere ne yapacağına karar ver.

## Aklında kalsın

- Elle kopyalanan tip eskir, üret.
- Üretilmiş tip doğrulama değildir.
- Dönüşüm API katmanında, tek yerde.
- Ayrımı ihtiyaç varsa yap.

## Tuzaklar

- `axios.get<Order>()` yazıp veriyi doğrulanmış saymak.
- `createdAt: Date` tipini yazıp JSON’dan gelen string’i dönüştürmemek.

## Devamı sorulabilir

- Mobil uygulama eski sürümdeyken API alanını nasıl kaldırırsın?
- Contract test burada ne ekler?
