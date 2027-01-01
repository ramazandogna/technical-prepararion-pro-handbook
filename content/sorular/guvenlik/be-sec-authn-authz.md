---
id: be-sec-authn-authz
baslik: Authentication ile authorization farkı nedir, yetkiyi nasıl modellersin?
soru_en: What is the difference between authentication and authorization, and how would you model RBAC versus permission-based access?
konu: guvenlik
zorluk: kolay
onem: sart
tur: kavram
dakika: 5
etiketler: ["authentication","authorization","rbac","spring"]
kaynaklar: ["sbe:be-sec-authn-authz"]
ilgili: ["sec-broken-access-control","be-sec-filter-chain","sec-sessions-vs-jwt"]
sahip: w3
---
## Soru

Authentication ve authorization farkını anlat. Bir e-ticaret panelinde destek ekibi sipariş görebilsin, yalnızca finans iade yapabilsin, müşteri de sadece kendi siparişini görsün. Bunu nasıl modellersin? 401 ile 403 ne zaman döner?

## İpuçları

1. Biri “sen kimsin?”, öbürü “bunu yapabilir misin?” sorusuna cevap verir.
2. Kodda `role == FINANCE` kontrolü yaparsan, yeni bir rol eklendiğinde kaç yeri değiştirirsin?
3. “Yalnızca kendi siparişi” kuralını rol çözebilir mi? Hangi veriye bakmak gerekir?

## Kısa cevap

Authentication kimliği, authorization yetkiyi doğrular. Kullanıcıya rol, role permission veririm ve ==kodda rolü değil `order:refund` gibi permission’ı denetlerim.== “Kendi siparişi” kuralı için ayrıca nesne seviyesinde sahiplik kontrolü gerekir.

## Cevap

### İki soru, iki status kodu

| | Soru | Başarısız olursa |
|---|---|---|
| Authentication | Sen kimsin? | **401 Unauthorized**: kimlik yok ya da geçersiz |
| Authorization | Bunu yapabilir misin? | **403 Forbidden**: kimlik belli, yetki yok |

401’in adı yanıltıcıdır, anlamı “giriş yapmadın”dır. Başkasının kaydını istemede çoğu API 404 döner, böylece kaydın var olduğu da açığa çıkmaz.

### Rol, permission, sahiplik

```text
kullanıcı -> rol      -> permission
ayse      -> SUPPORT  -> order:read
mehmet    -> FINANCE  -> order:read, order:refund
musteri   -> CUSTOMER -> order:read:own + sahiplik kontrolü
```

Kontrolü permission üzerinden yaparsan yeni rol eklemek veri değişikliği olur, kod aynı kalır.

```java
@PreAuthorize("hasAuthority('order:refund')")
public void refund(Long orderId) { ... }

@PreAuthorize("hasAuthority('order:read') or @orderSecurity.isOwner(#orderId, authentication)")
public OrderDto get(Long orderId) { ... }
```

```java
@Component("orderSecurity")
class OrderSecurity {
  private final OrderRepository orders;
  OrderSecurity(OrderRepository orders) { this.orders = orders; }

  public boolean isOwner(Long orderId, Authentication auth) {
    return orders.existsByIdAndCustomerEmail(orderId, auth.getName());
  }
}
```

`@PreAuthorize` çalışsın diye yapılandırmaya `@EnableMethodSecurity` ekle. Eklenmezse annotation sessizce etkisiz kalır.

Spring’de `hasRole("ADMIN")` arkada `ROLE_ADMIN` arar, `hasAuthority` ön ek eklemez.

### En sık açık

==Rol doğru ama nesne kontrolü yok: `/orders/123` yerine `/orders/124` yazan müşteri başkasının siparişini görür.== Buna IDOR denir ve OWASP listesinin ilk sırasındaki Broken Access Control kategorisine girer. Frontend’de butonu gizlemek kontrol değildir.

### RBAC yetmezse

Kural “aynı bölge ve mesai içinde” gibi niteliklere bağlıysa attribute tabanlı (ABAC), “bu dokümanı paylaşan kişinin ekibi” gibi ilişkilere bağlıysa ilişki tabanlı (ReBAC) modele bakılır. İhtiyaç doğmadan ekleme.

## Aklında kalsın

- 401 kim olduğun, 403 ne yapabildiğin.
- Rol gruplar, permission kodda denetlenir.
- Nesne seviyesi kontrol rolden ayrı bir iştir.
- Varsayılan cevap “hayır” olsun, izni açıkça ver.

## Tuzaklar

- Kodun her yerine `if (role == ADMIN)` dağıtmak.
- Frontend route guard’ını yetki kontrolü saymak.

## Devamı sorulabilir

- Permission listesini token’a mı koyarsın, her istekte mi okursun?
- Rolü değişen kullanıcının açık oturumu ne olmalı?
