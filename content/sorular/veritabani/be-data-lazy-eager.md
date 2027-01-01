---
id: be-data-lazy-eager
baslik: JPA’da LAZY ile EAGER farkı ne? LazyInitializationException neden olur?
soru_en: What is the difference between lazy and eager fetching in JPA, what are the defaults, and why does LazyInitializationException happen?
konu: veritabani
zorluk: orta
onem: sart
tur: kavram
dakika: 7
etiketler: ["jpa","hibernate","lazy","eager","spring"]
kaynaklar: ["sbe:be-data-lazy-eager"]
ilgili: ["db-n-plus-one-prisma","be-data-entity-lifecycle","be-data-relationships"]
sahip: w5
---
## Soru

JPA’da `LAZY` ve `EAGER` ne yapar, ilişkilerin varsayılanları neler? `LazyInitializationException` neden olur ve doğru çözümü nedir?

## İpuçları

1. Biri ilişkiyi ilk dokunduğunda, diğeri ana kayıtla birlikte yükler.
2. Varsayılanları hatırla: sonu “One” olanlar ile sonu “Many” olanlar farklıdır.
3. Lazy alan yerinde bir proxy durur. Proxy veriyi almak için açık bir persistence context ister.
4. Hata genelde controller entity’yi JSON’a çevirirken çıkar. O noktaya entity’nin gelmesi gerekli mi?

## Kısa cevap

`LAZY` ilişkiyi ilk erişimde, `EAGER` ana kayıtla birlikte yükler. `@ManyToOne` ve `@OneToOne` varsayılan olarak `EAGER`, `@OneToMany` ve `@ManyToMany` `LAZY`’dir. ==Bütün ilişkileri `LAZY` yapar, her kullanım için gereken veriyi sorguda ya da DTO ile çekerim.==

## Cevap

### İkisi yan yana

![LAZY fetch örneği](img/34-be-lazy.gif)

![EAGER fetch örneği](img/35-be-eager.gif)

```java
@Entity
class Order {
  @ManyToOne(fetch = FetchType.LAZY)   // varsayılanı EAGER, elle LAZY yap
  private Customer customer;

  @OneToMany(mappedBy = "order")       // varsayılanı zaten LAZY
  private List<OrderItem> items = new ArrayList<>();
}
```

| İlişki | Varsayılan |
|---|---|
| `@ManyToOne`, `@OneToOne` | `EAGER` |
| `@OneToMany`, `@ManyToMany` | `LAZY` |

### Proxy ne işe yarar?

`order.getCustomer()` `null` dönseydi kodun ilk satırda patlardı. Hibernate yerine, gerçek nesne gibi davranan bir proxy koyar. `getName()` çağrılınca veritabanına gider.

`@OneToOne`’ın foreign key tutmayan tarafı pratikte çoğu zaman lazy çalışmaz. Hibernate karşı kaydın olup olmadığını bilmeden proxy koyamaz.

### Hata neden olur?

```java
@GetMapping("/orders/{id}")
public Order get(@PathVariable Long id) {
  return service.find(id);   // transaction bitti, entity artık detached
}                            // JSON yazılırken getItems() -> LazyInitializationException
```

Persistence context, yani Hibernate’in kayıtları izlediği alan kapandı. Proxy’nin gidecek yeri yok.

### Çözümler, iyiden kötüye

1. **Gereken veriyi sorguda çek:** `JOIN FETCH`, `@EntityGraph` ya da doğrudan DTO projection.
2. **Dönüşümü transaction içinde yap:** Servis `@Transactional` olsun ve entity değil DTO dönsün.
3. `Hibernate.initialize(order.getItems())` ile bilerek yükle.
4. **Kaçın:** `enable_lazy_load_no_trans` ve Open Session in View. Hata gider, yerine fark edilmeyen sorgular gelir.

```java
@Transactional(readOnly = true)
public OrderDto find(Long id) {
  Order o = repo.findWithItems(id).orElseThrow();  // fetch join
  return OrderDto.from(o);
}
```

==Asıl hata lazy yükleme değil, entity’yi controller’a taşımaktır.== DTO, JSON’da sonsuz döngüyü ve istemeden açılan alanları da önler.

Spring Boot’ta Open Session in View varsayılan olarak açıktır ve başlangıçta uyarı yazar. API’de kapat: `spring.jpa.open-in-view=false`. Gizli lazy erişimler o zaman hata olarak görünür ve düzeltebilirsin.

### EAGER neden çözüm değil?

`EAGER` N+1’i gidermez, yerini değiştirir. `findAll()` JPQL ile çalışır: önce siparişler gelir, sonra her birinin müşterisi için ayrı sorgu atılabilir. Üstelik müşteri gerekmese bile yüklenir ve bunu sorgu bazında kapatamazsın.

## Aklında kalsın

- “One” ile bitenler `EAGER`, “Many” ile bitenler `LAZY` başlar.
- Hepsini `LAZY` yap, ihtiyacı sorguda söyle.
- Controller’a entity değil DTO ver.
- Open Session in View sorunu gizler.

## Tuzaklar

- Hatayı görünce ilişkiyi `EAGER` yapmak.
- Entity üzerinde `toString` ya da `hashCode` üretip lazy alanları istemeden yüklemek.

## Devamı sorulabilir

- Bir ekranda ürünler, başka ekranda yalnızca sipariş başlığı gerekiyorsa repository’yi nasıl kurarsın?
- `getReferenceById` ile `findById` farkı nedir?
