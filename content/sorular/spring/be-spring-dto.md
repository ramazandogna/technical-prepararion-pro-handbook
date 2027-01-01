---
id: be-spring-dto
baslik: API’den neden entity değil DTO döndürürsün?
soru_en: Why return a DTO instead of a JPA entity, and how do you map between them?
konu: spring
zorluk: orta
onem: iyi
tur: karsilastirma
dakika: 5
etiketler: ["spring","dto","mapstruct","jpa","projection"]
kaynaklar: ["sbe:be-spring-dto"]
ilgili: ["be-spring-mvc","be-data-n-plus-one","be-arch-layered"]
sahip: w4
---
## Soru

`return userRepository.findById(id).get()` yazan bir controller’ı incele. Hangi sorunlar çıkabilir? Dönüşümü elle mi, MapStruct ile mi, ModelMapper ile mi yaparsın?

## İpuçları

1. `passwordHash` alanı JSON’da görünür mü?
2. Kullanıcının siparişleri, siparişin kullanıcısı var. Jackson nerede durur?
3. Entity’de alan adını değiştirirsen mobil uygulamaya ne olur?

## Kısa cevap

Entity veritabanı modelidir, DTO API sözleşmesidir. ==Entity döndürmek hassas alan sızdırabilir, lazy ilişkide hata ya da sonsuz JSON üretebilir ve tablo değişikliğini istemciye yansıtır.== Küçük projede elle, büyük projede MapStruct ile dönüştürürüm.

## Cevap

### Entity döndürünce

- **Sızıntı:** `passwordHash`, `internalNote` cevapta görünür. `@JsonIgnore` eklemeyi unutmak yeterlidir.
- **Lazy ilişki:** transaction kapandıktan sonra ilişkiye dokunmak `LazyInitializationException` fırlatır. Open-in-view açıksa hata yerine fark etmediğin ek sorgular çalışır.
- **Sonsuz döngü:** `User` ► `orders` ► `user` ► ...
- **Kırılgan sözleşme:** sütun adı değişince API değişir.
- **Girişte daha kötü:** entity’yi `@RequestBody` ile almak, istemcinin `role: "ADMIN"` göndermesine izin verir. Buna mass assignment denir.

### Dönüştürme

```java
public record UserDto(Long id, String name, String email) {
  static UserDto from(User u) { return new UserDto(u.getId(), u.getName(), u.getEmail()); }
}
```

```java
@Mapper(componentModel = "spring")
public interface OrderMapper {
  @Mapping(target = "customerName", source = "customer.name")
  OrderDto toDto(Order order);
}
```

| | Nasıl çalışır | Hata ne zaman çıkar |
|---|---|---|
| Elle | Düz kod | Derlemede |
| MapStruct | Derlemede kod üretir | Derlemede |
| ModelMapper | Çalışırken reflection | Çalışırken |

Elle yazmak birkaç DTO için en açık yoldur. ModelMapper’ı seçmem: alan adı değişince sessizce `null` dönebilir.

### Okumada entity’yi hiç yükleme

```java
@Query("""
    select new com.app.OrderSummary(o.id, o.total, c.name)
    from Order o join o.customer c
    where c.id = :customerId
    """)
List<OrderSummary> findSummaries(Long customerId);
```

==Projection yalnız gereken sütunları tek sorguda getirir.== Hem N+1 riskini hem bellek kullanımını azaltır. Liste ekranları için ilk tercihimdir.

Dönüşümü transaction açıkken, serviste yap. Controller yalnız DTO görsün.

## Aklında kalsın

- Entity içeride, DTO dışarıda.
- Giriş için de ayrı DTO.
- Listelerde projection.

## Tuzaklar

- DTO’yu entity’nin birebir kopyası yapıp tüm alanları yine açmak.

## Devamı sorulabilir

- Mapper, lazy ilişkiye dokunup N+1 üretirse nasıl fark edersin?
- Spring Data interface projection nedir?
