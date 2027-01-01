---
id: be-int-rest-graphql-trpc
baslik: Yeni bir B2B ürününde REST, GraphQL ve tRPC arasında nasıl seçersin?
soru_en: We are starting a B2B SaaS with a Vue dashboard, a React admin app, a NestJS backend and customers who integrate with our API. REST, GraphQL or tRPC?
konu: backend
zorluk: orta
onem: sart
tur: karsilastirma
dakika: 8
etiketler: ["rest","graphql","trpc","openapi","nestjs","api-tasarimi"]
kaynaklar: ["ios:be-int-rest-graphql-trpc"]
ilgili: ["be-api-rest","be-api-openapi","be-rt-monorepo-shared-types"]
sahip: w5
---
## Soru

Yeni bir B2B SaaS yapıyorsunuz: bugün Vue paneli, sonra React yönetim uygulaması, NestJS backend. Bazı müşteriler API’nize doğrudan bağlanmak istiyor.

REST, GraphQL ya da tRPC’den hangisini seçersin? Fikrini ne değiştirir?

## İpuçları

1. Önce API’yi kimin kullanacağını yaz. Hangilerini sen kontrol ediyorsun?
2. tRPC uçtan uca tip verir. Bunun için istemciden ne ister?
3. GraphQL’de alanları istemci seçer. Bu esneklik sunucuda hangi yeni sorunları açar?
4. Dış müşteri düz HTTP, belge ve kararlı sözleşme bekler. REST ile yine de tipli istemci üretebilir misin?

## Kısa cevap

Bu ürün için REST ve OpenAPI seçerim, çünkü dış müşteriler dilden bağımsız ve kararlı bir sözleşme ister. Vue ve React istemcilerinin tiplerini OpenAPI’den üretirim. Yalnızca iç kullanım ve tek TypeScript monorepo olsaydı tRPC, çok farklı istemciler bağlantılı veriyi farklı şekillerde isteseydi GraphQL düşünürdüm.

## Cevap

### Karar tüketiciden başlar

==API stilini teknoloji değil, onu kimin kullanacağı belirler.== Kendi panelini istediğin gün güncellersin. Müşterinin entegrasyonunu güncelleyemezsin.

### Karşılaştırma

| | REST + OpenAPI | GraphQL | tRPC |
|---|---|---|---|
| İstemci | Her dil | Her dil | TypeScript |
| Tip güvenliği | Üretilmiş istemci | Şema ve kod üretimi | Doğrudan, üretim yok |
| HTTP önbelleği | Doğal: `GET`, `ETag`, CDN | Zor, persisted query ister | Sınırlı |
| Asıl maliyeti | Fazla istek ya da fazla alan | N+1, sorgu maliyeti sınırı, alan bazında yetki | İstemci ile sunucu sıkı bağlı |
| Açık API | Uygun | Mümkün | Uygun değil |

### REST’te uçtan uca tip

```ts
// 1. NestJS DTO'larından OpenAPI belgesi üretilir (@nestjs/swagger)
// 2. npx openapi-typescript ./openapi.json -o ./src/api.d.ts
import createClient from 'openapi-fetch'
import type { paths } from './api'

const api = createClient<paths>({ baseUrl: '/api' })
const { data, error } = await api.GET('/orders/{id}', { params: { path: { id: '42' } } })
// data'nın tipi sunucudaki DTO'dan gelir
```

CI, belgeyi yeniden üretip farkı kontrol eder. Alan adı değişirse istemci derlenmez.

### GraphQL’in görünmeyen işi

Her alan ayrı bir resolver ile çözülebilir. 50 siparişin müşterisi 50 ayrı sorgu olur. Çözümü DataLoader’dır: aynı tick içindeki istekleri tek `IN (...)` sorgusunda toplar.

İç içe derin sorgular sunucuyu yorabilir. Derinlik ve maliyet sınırı koy, istemciler seninse yalnızca kayıtlı sorguları kabul et.

### Fikrimi ne değiştirir?

- Tek ekip, tek TypeScript monorepo, dış müşteri yok: tRPC hızlı ilerletir.
- Web, mobil ve ortaklar bağlantılı veriyi çok farklı şekillerde istiyor, ekip de işletmeye hazır: GraphQL.
- İkisi birlikte: dışa REST, panel için ekranlara göre veri toplayan ayrı bir katman (BFF).

## Aklında kalsın

- Kararı tüketici verir: iç mi, dış mı?
- REST ve OpenAPI ile de tipli istemci olur.
- GraphQL’in bedeli N+1, maliyet sınırı ve yetkidir.
- tRPC yalnızca istemci de TypeScript ve senin elindeyse uygundur.

## Tuzaklar

- “GraphQL daha hızlıdır” demek. Hız resolver’ların nasıl yazıldığına bağlıdır.
- Dış müşteriye tRPC açmak.
- REST’te uçtan uca tip olmaz sanmak.

## Devamı sorulabilir

- Mevcut müşterileri bozmadan REST API’yi nasıl versiyonlarsın?
- GraphQL resolver’ında N+1’i nasıl önlersin?
