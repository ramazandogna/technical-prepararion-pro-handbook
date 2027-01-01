---
id: be-arch-layered
baslik: Controller, Service, Repository: her katman neyi bilir, neyi bilmez?
soru_en: What is layered architecture (Controller, Service, Repository)? What is each layer responsible for, and where do DTOs belong?
konu: sistem-tasarimi
zorluk: kolay
onem: sart
tur: kavram
dakika: 5
etiketler: ["architecture","spring","java","dto","repository"]
kaynaklar: ["sbe:be-arch-layered"]
ilgili: ["be-arch-clean-hexagonal","be-spring-dto","be-arch-ddd"]
sahip: w6
---
## Soru

Katmanlı mimaride controller, service ve repository’nin sorumluluğu ne? DTO nerede durur, entity neden API’den dışarı çıkmamalı?

## İpuçları

1. Aynı iş kuralını yarın bir kuyruk tüketicisi de kullanacak. Kural controller’daysa ne olur?
2. Transaction hangi katmanda başlayıp bitmeli?
3. Entity’ye yeni bir kolon eklendi. API cevabı da kendiliğinden değişmeli mi?

## Kısa cevap

Controller HTTP’yi, service iş kuralını ve transaction’ı, repository veri erişimini bilir. Bağımlılık yukarıdan aşağı akar. ==DTO API sınırında, entity içeride kalır.==

## Cevap

### Akış

```text
HTTP isteği -> Controller  --DTO-->  Service  --entity-->  Repository -> DB
               doğrula              iş kuralı             sorgu
               status kodu          transaction
```

| Katman | Yapar | Yapmaz |
|---|---|---|
| Controller | İsteği alır, biçimi doğrular, cevabı ve status kodunu seçer | İş kuralı, SQL |
| Service | Kuralı uygular, transaction sınırını çizer | `HttpServletRequest`, HTTP kodu |
| Repository | Veriyi okur ve yazar | İş kararı |

### Örnek

```java
public record CreateOrderRequest(@NotNull Long productId, @Positive int quantity) {}
public record OrderResponse(Long id, String status) {}

@RestController
@RequestMapping("/orders")
class OrderController {
  private final OrderService service;
  OrderController(OrderService service) { this.service = service; }

  @PostMapping
  ResponseEntity<OrderResponse> create(@Valid @RequestBody CreateOrderRequest req) {
    Order order = service.place(req.productId(), req.quantity());
    return ResponseEntity.status(201)
        .body(new OrderResponse(order.getId(), order.getStatus().name()));
  }
}

@Service
class OrderService {
  private final OrderRepository orders;
  private final ProductRepository products;
  OrderService(OrderRepository orders, ProductRepository products) {
    this.orders = orders;
    this.products = products;
  }

  @Transactional
  public Order place(Long productId, int quantity) {
    Product p = products.findById(productId).orElseThrow(ProductNotFound::new);
    p.decreaseStock(quantity);            // kural entity'nin içinde
    return orders.save(Order.of(p, quantity));
  }
}
```

Service HTTP’yi bilmediği için aynı metodu bir zamanlanmış iş ya da kuyruk tüketicisi de çağırabilir. Testte sahte repository vermek yeter.

### DTO neden ayrı?

Entity’yi doğrudan JSON’a çevirirsen:

- Yeni eklenen `passwordHash` alanı API’den sızar.
- Kolon adını değiştirmek API sözleşmesini bozar.
- Lazy ilişkiler serileştirme sırasında beklenmedik sorgu açar ya da hata verir.

İstek tarafında da entity kabul etme. Kullanıcı `role: "ADMIN"` gönderip alanı doldurabilir (mass assignment).

### Sık hatalar

- **Anemic domain**: entity yalnız getter ve setter taşır, tüm kural service’te birikir. Yukarıda `decreaseStock` kuralı verinin yanında tutar.
- **Dev service**: 3.000 satırlık `OrderService`. Kullanım bazında böl (`PlaceOrder`, `CancelOrder`).
- **Teknik klasörleme**: `controllers/`, `services/` yerine özellik bazlı paket (`order/`, `payment/`) büyüyen projede daha kolay yönetilir. İlgili dosyalar yan yana durur.

### Repository ve DAO

DAO tabloya göre düşünür: “`orders` tablosunda şu sorgu”. Repository domain’e göre düşünür: “siparişler koleksiyonu”. Spring Data arayüzleri adı repository olsa da çoğu projede ikisinin karışımı gibi kullanılır.

## Aklında kalsın

- Controller HTTP, service kural ve transaction, repository veri.
- DTO sınırda, entity içeride.
- Service web nesnesi tanımaz.
- Özellik bazlı paketle.

## Tuzaklar

- Controller’dan doğrudan repository çağırıp kuralı orada yazmak.
- Her katmanda birebir aynı alanlı üç sınıf üretmek. Dönüşüm bir sınırı koruyorsa değerlidir.

## Devamı sorulabilir

- Hexagonal mimari bu yapıdan nasıl ayrılır?
- İki service’i kapsayan bir işlemde transaction nerede başlar?
