---
id: be-api-openapi
baslik: OpenAPI ne işe yarar? Contract-first ile code-first arasında nasıl seçersin?
soru_en: How do you document an API with OpenAPI, and what is the difference between contract-first and code-first?
konu: backend
zorluk: kolay
onem: ek
tur: karsilastirma
dakika: 4
etiketler: ["openapi","swagger","springdoc","typescript","api-tasarimi"]
kaynaklar: ["sbe:be-api-openapi"]
ilgili: ["be-api-rest","be-int-rest-graphql-trpc","be-pagination-versioning"]
sahip: w5
---
## Soru

OpenAPI (eski adıyla Swagger) belgesi ne kazandırır? Contract-first ve code-first yaklaşımlarının farkı ne, hangisini ne zaman seçersin?

## İpuçları

1. Belgeyi yalnızca insanlar mı okur? Bir program okursa ne üretebilir?
2. Birinde önce belge, diğerinde önce kod yazılır. Frontend hangisinde daha erken başlayabilir?
3. Belge ile kod birbirinden ayrılırsa bunu kim fark eder?

## Kısa cevap

OpenAPI, REST API’nin makinenin okuyabildiği sözleşmesidir; ondan belge, tipli istemci, sahte sunucu ve sözleşme testi üretilir. Contract-first’te önce belge yazılır, code-first’te belge koddan çıkar. ==Hangisi olursa olsun belge ile kodun farkını CI yakalamalıdır.==

## Cevap

### Sözleşme

```yaml
openapi: 3.1.0
info: { title: Orders API, version: 1.4.0 }
paths:
  /orders/{id}:
    get:
      operationId: getOrder
      parameters:
        - { name: id, in: path, required: true, schema: { type: integer } }
      responses:
        '200':
          description: Sipariş
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Order' }
        '404': { description: Bulunamadı }
components:
  schemas:
    Order:
      type: object
      required: [id, status]
      properties:
        id: { type: integer }
        status: { type: string, enum: [OPEN, PAID] }
```

### İki yaklaşım

| | Contract-first | Code-first |
|---|---|---|
| Önce | YAML | Controller |
| Artısı | Ekipler erken anlaşır, sahte sunucuyla paralel çalışır | Hızlı başlar, koda yakın durur |
| Eksisi | Kod üretimi kurulumu ister | Tasarım tartışması geç olur |
| Uygun | Birden çok ekip, dış müşteri | Tek ekip, iç API |

### Code-first, Spring’de

```java
@Operation(summary = "Siparişi getir")
@ApiResponse(responseCode = "404", description = "Sipariş yok")
@GetMapping("/orders/{id}")
OrderDto get(@Parameter(description = "Sipariş no") @PathVariable long id) { ... }
```

`springdoc-openapi` belgeyi `/v3/api-docs`, arayüzü `/swagger-ui.html` adresinde sunar. NestJS’te karşılığı `@nestjs/swagger`’dır.

### Frontend köprüsü

```bash
npx openapi-typescript http://localhost:8080/v3/api-docs -o src/api.d.ts
```

Alan adı değişince frontend derlenmez. `orval` aynı belgeden istek fonksiyonlarını ve TanStack Query hook’larını da üretir.

### CI’da koru

- Code-first: belgeyi üret, repodakiyle karşılaştır, fark varsa dur.
- `oasdiff breaking` ile iki sürüm arasındaki kırıcı değişikliği yakala.
- Contract-first: sunucu arayüzlerini belgeden üret ki kod ayrılamasın.

İç API’nin belgesini herkese açık bırakma. Saldırgana hazır harita olur.

## Aklında kalsın

- Belge bir sözleşmedir, yalnızca sayfa değil.
- Çok ekip: contract-first. Tek ekip: code-first.
- İstemci tiplerini belgeden üret.
- Farkı CI yakalasın.

## Tuzaklar

- Elle yazılan ve kimsenin güncellemediği belge.
- Yalnızca başarılı yanıtı belgelemek, hataları atlamak.

## Devamı sorulabilir

- Kırıcı değişikliği belge üzerinden otomatik nasıl bulursun?
- Üretilen istemciyi ayrı paket olarak nasıl yayınlarsın?
