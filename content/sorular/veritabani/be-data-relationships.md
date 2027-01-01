---
id: be-data-relationships
baslik: JPA’da ilişkinin sahibi kimdir? mappedBy ne işe yarar?
soru_en: How do you model @OneToOne, @OneToMany, @ManyToOne and @ManyToMany in JPA, and what are mappedBy and the owning side?
konu: veritabani
zorluk: orta
onem: iyi
tur: kod
dakika: 7
etiketler: ["jpa","hibernate","iliskiler","owning-side","mappedby"]
kaynaklar: ["sbe:be-data-relationships"]
ilgili: ["be-data-cascade","be-data-lazy-eager","be-data-entity-lifecycle"]
sahip: w5
---
## Soru

`order.getItems().add(item)` dedin, kaydettin, ama veritabanında `order_id` **boş** kaldı. Neden? İlişkinin sahibi (owning side) ve `mappedBy` ne demek? Dört ilişki türünü nasıl modellersin?

## İpuçları

1. Foreign key hangi tabloda duruyor?
2. Java’da iki referans var, veritabanında tek kolon. Hibernate hangisine bakar?
3. Öğrenci ve ders çoka çok bir ilişki. Kayıt tarihi nereye yazılır?

## Kısa cevap

Foreign key’i tutan taraf ilişkinin sahibidir ve Hibernate yalnızca ona bakar; bu genelde `@ManyToOne` tarafıdır. `mappedBy` diğer tarafın yalnızca ayna olduğunu söyler. ==Listeye eklemek yetmez, `item.setOrder(order)` da gerekir; ikisini tek metotta toplarım.==

## Cevap

### Doğru model

```java
@Entity
class Order {
  @Id @GeneratedValue(strategy = GenerationType.SEQUENCE) Long id;

  @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
  private List<OrderItem> items = new ArrayList<>();

  public void addItem(OrderItem i)    { items.add(i);    i.setOrder(this); }
  public void removeItem(OrderItem i) { items.remove(i); i.setOrder(null); }
}

@Entity
class OrderItem {
  @Id @GeneratedValue(strategy = GenerationType.SEQUENCE) Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "order_id")
  private Order order;               // ilişkinin sahibi
}
```

Sorudaki hatada yalnızca ayna taraf güncellenmiş. Hibernate `order_id` için `item.order` alanına bakar ve boş bulur.

### Türler

| İlişki | Örnek | Foreign key | Not |
|---|---|---|---|
| `@ManyToOne` | Kalem → sipariş | Kendi tablosu | `LAZY` yaz, varsayılan `EAGER` |
| `@OneToMany` | Sipariş → kalemler | Karşı tablo | `mappedBy` ver |
| `@OneToOne` | Kullanıcı → profil | Birinde | `@MapsId` ile aynı id |
| `@ManyToMany` | Öğrenci ↔ ders | Ara tablo | `Set` kullan |

`mappedBy` ya da `@JoinColumn` olmayan tek yönlü `@OneToMany`, gereksiz bir ara tablo oluşturur.

`@OneToOne`’da ayna taraf, `LAZY` yazsan da çoğu zaman hemen yüklenir. Hibernate karşıda satır olup olmadığını bilmeden alanı null mı proxy mi yapacağına karar veremez.

### Ara tabloda bilgi varsa

Kayıt tarihi ya da not gerekiyorsa `@ManyToMany` yetmez. Ara tabloyu entity yap:

```java
@Entity
class Enrollment {
  @EmbeddedId EnrollmentId id;                        // (studentId, courseId)
  @ManyToOne(fetch = FetchType.LAZY) @MapsId("studentId") Student student;
  @ManyToOne(fetch = FetchType.LAZY) @MapsId("courseId")  Course course;
  Instant enrolledAt;
}
```

Gerçek projelerde ara tabloya er ya da geç bir kolon eklenir. Baştan böyle kurmak iyi bir alışkanlıktır.

### equals, toString, JSON

İki yönlü ilişkide `toString`, `hashCode` ve JSON çevirici birbirini sonsuza kadar çağırabilir. Lombok `@Data`’yı entity’de kullanma. API’den entity değil DTO dön.

==Her ilişkiyi iki yönlü yapma.== Müşterinin yüz bin siparişi varsa `customer.getOrders()` zaten kullanılamaz. Sorguyla sayfa sayfa oku.

## Aklında kalsın

- Foreign key kimdeyse sahibi odur.
- İki tarafı tek metotla güncelle.
- `@ManyToOne` için `LAZY` yaz.
- Ara tabloda alan varsa ayrı entity.

## Tuzaklar

- Yalnızca `mappedBy` tarafını değiştirmek.
- `@ManyToMany`’de `List` kullanmak. Bir eleman çıkarınca bütün ara satırlar silinip yeniden eklenebilir.

## Devamı sorulabilir

- Entity’de `equals` ve `hashCode`’u nasıl yazarsın?
- İki yönlü ilişkiyi ne zaman tek yönlü yaparsın?
