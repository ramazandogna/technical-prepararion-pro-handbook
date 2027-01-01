---
id: be-spring-mvc
baslik: Spring MVC ile sipariş API’si yaz: temel annotation’lar ve ResponseEntity
soru_en: Write a small REST controller for orders in Spring MVC. Which annotations do you use, and when do you need ResponseEntity?
konu: spring
zorluk: kolay
onem: sart
tur: kod
dakika: 7
etiketler: ["spring","spring-mvc","rest","responseentity"]
kaynaklar: ["sbe:be-spring-mvc"]
ilgili: ["be-spring-validation","be-spring-dto","be-api-rest","be-api-status-codes"]
sahip: w4
---
## Soru

Şu iki endpoint’i yaz ve kullandığın annotation’ları açıkla:

- `POST /api/v1/orders`: gövdeyi doğrular, sipariş oluşturur, `201` ve `Location` header’ı döner.
- `GET /api/v1/orders?status=PAID&page=0`: sayfalı liste döner.

`ResponseEntity`’ye hangisinde ihtiyaç var?

## İpuçları

1. Değer URL yolundan mı, query’den mi, gövdeden mi geliyor? Her birinin annotation’ı ayrı.
2. Durum kodu hep 200 ise nesneyi doğrudan döndürebilirsin.
3. `Location` header’ını elle birleştirmek yerine `UriComponentsBuilder` kullan.
4. Controller entity mi, DTO mu döndürmeli?

## Kısa cevap

`@RestController` sınıfı JSON döndüren controller yapar, `@PostMapping` ve `@GetMapping` yolu bağlar, `@RequestBody`, `@RequestParam` ve `@PathVariable` değerleri alır. ==`ResponseEntity`, durum kodunu ya da header’ı da yönetmen gerektiğinde kullanılır.== Controller ince kalır, iş kuralı serviste durur.

## Cevap

### Kod

```java
@RestController
@RequestMapping("/api/v1/orders")
class OrderController {
  private final OrderService service;
  OrderController(OrderService service) { this.service = service; }

  @PostMapping
  ResponseEntity<OrderDto> create(@Valid @RequestBody CreateOrderRequest req,
                                  UriComponentsBuilder uri) {
    OrderDto created = service.create(req);
    URI location = uri.path("/api/v1/orders/{id}").build(created.id());
    return ResponseEntity.created(location).body(created);      // 201 + Location
  }

  @GetMapping("/{id}")
  OrderDto get(@PathVariable Long id) {
    return service.get(id);                 // yoksa servis exception fırlatır, advice 404 yapar
  }

  @GetMapping
  Page<OrderDto> list(@RequestParam(defaultValue = "PAID") OrderStatus status,
                      Pageable pageable) {
    return service.list(status, pageable);
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)    // 204
  void cancel(@PathVariable Long id) { service.cancel(id); }
}
```

### Annotation’lar

| Annotation | Değeri nereden alır |
|---|---|
| `@PathVariable` | `/orders/42` içindeki 42 |
| `@RequestParam` | `?status=PAID` |
| `@RequestBody` | JSON gövde, Jackson ile DTO’ya |
| `@RequestHeader` | HTTP header |
| `@Valid` | DTO’daki kuralları çalıştırır |

`@RestController`, `@Controller` ile `@ResponseBody`’nin birleşimidir: dönüş değeri bir view adı değil, cevap gövdesi olur.

### ResponseEntity ne zaman?

- Gerekli: `201` ve `Location`, `ETag`, `Cache-Control`, duruma göre değişen kod.
- Gereksiz: her zaman `200` dönen okuma. Nesneyi doğrudan döndür.
- Sabit tek kod için `@ResponseStatus` yeter.

### Durum kodları

`200` başarılı okuma, `201` oluşturuldu, `204` gövdesiz başarı, `400` bozuk istek, `404` yok, `409` çakışma (örneğin ürün tükendi).

### MVC’nin neresindeyiz?

Model iş verisi, view sunum, controller yönlendirmedir. REST API’de view JSON’dur. Aynı ayrımın başka yorumları MVVM (Vue’nun yaklaşımına yakın), MVP ve tek yönlü veri akışıdır (Flux).

`Page` nesnesini olduğu gibi JSON’a çevirmek sözleşmeni Spring Data’nın iç yapısına bağlar. Dışa açık API’de `PagedModel` ya da kendi sayfa DTO’nu kullan.

## Aklında kalsın

- Yol `@PathVariable`, query `@RequestParam`, gövde `@RequestBody`.
- Kod ve header gerekiyorsa `ResponseEntity`.
- Oluşturma `201` ve `Location` döner.
- DTO döndür, entity döndürme.

## Tuzaklar

- Her hatada `200` ve `{ "success": false }` dönmek. İstemci ve monitoring hatayı göremez.
- `try/catch` bloklarını her controller’a kopyalamak. Hataları advice’ta topla.

## Devamı sorulabilir

- `PUT` ile `PATCH` farkı nedir?
- Aynı `POST` iki kez gelirse ne yaparsın?
