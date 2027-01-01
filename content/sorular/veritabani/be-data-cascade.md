---
id: be-data-cascade
baslik: Siparişi silince müşteri de silindi. Cascade ve orphanRemoval nasıl çalışır?
soru_en: What are cascade types and orphanRemoval, and why can CascadeType.REMOVE be dangerous?
konu: veritabani
zorluk: orta
onem: iyi
tur: kavram
dakika: 5
etiketler: ["jpa","cascade","orphan-removal","hibernate"]
kaynaklar: ["sbe:be-data-cascade"]
ilgili: ["be-data-relationships","be-data-entity-lifecycle"]
sahip: w5
---
## Soru

Bir sipariş silindi, **müşteri kaydı da silinmeye çalışıldı**. Kodda ne yanlış? Cascade ve `orphanRemoval` ne yapar?

```java
@Entity
class Order {
  @ManyToOne(cascade = CascadeType.ALL)
  private Customer customer;
}
```

## İpuçları

1. `ALL` neleri kapsıyor?
2. Müşteri bu siparişe mi ait, yoksa başka siparişler de onu kullanıyor mu?
3. Listeden çıkarılan sipariş kalemi tek başına anlamlı mı?

## Kısa cevap

Cascade, üst entity’deki işlemi bağlı entity’lere de uygular; `ALL` silmeyi de içerir, bu yüzden sipariş silinince müşteri de silinmek istenir. ==Cascade yalnızca ebeveynden ona ait çocuğa doğru yazılmalı, `@ManyToOne` üzerinde silme cascade’i olmamalı.== `orphanRemoval` ise listeden çıkarılan çocuğu siler.

## Cevap

### Cascade türleri

| Tür | Bağlı entity’ye ne uygulanır? |
|---|---|
| `PERSIST` | Kaydetme |
| `MERGE` | Detached nesneyi birleştirme |
| `REMOVE` | Silme |
| `REFRESH` | Veritabanından yeniden okuma |
| `DETACH` | İzlemeyi bırakma |
| `ALL` | Hepsi |

Müşterinin başka siparişi varsa foreign key silmeyi engeller ve hata alırsın. Yoksa müşteri sessizce gider. İkincisi daha kötüdür.

### Doğru yer

```java
@Entity
class Order {
  @ManyToOne(fetch = FetchType.LAZY)          // paylaşılan: cascade yok
  private Customer customer;

  @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
  private List<OrderItem> items = new ArrayList<>();   // siparişe ait
}
```

Soru şu: “Ebeveyn yok olunca bu kaydın anlamı kalır mı?” Sipariş kalemi için hayır, müşteri için evet.

### REMOVE ile orphanRemoval farkı

```java
orderRepository.delete(order);   // REMOVE: kalemler de silinir
order.removeItem(item);          // orphanRemoval: yalnızca bu kalem silinir
```

`orphanRemoval` yoksa ikinci satır kalemi silmez, `order_id`’yi boşaltır. Kolon `NOT NULL` ise hata alırsın.

Listeyi `setItems(new ArrayList<>())` ile değiştirme. Hibernate kendi izlediği koleksiyonu kaybeder ve hata verir. `clear()` ve `addAll()` kullan.

### Performans

`REMOVE`, çocukları önce yükler, sonra tek tek siler. 10 bin çocukta 10 bin `DELETE` demektir. Çok çocuk varsa işi veritabanına ver:

```sql
ALTER TABLE order_items
  ADD CONSTRAINT fk_order FOREIGN KEY (order_id)
  REFERENCES orders (id) ON DELETE CASCADE;
```

Hibernate’te `@OnDelete(action = OnDeleteAction.CASCADE)` bunu haber verir. Bu yolda entity olayları çocuklar için çalışmaz.

==Cascade sınırı, aggregate sınırıyla aynı olmalı==: kök kendi parçalarını yönetir, başka kökleri yönetmez. `@ManyToMany`’de de `REMOVE` kullanma, paylaşılan kayıtları siler.

## Aklında kalsın

- Ebeveynden ait olduğu çocuğa doğru.
- `ALL` silmeyi de içerir.
- `orphanRemoval` listeden çıkanı siler.
- Çok çocuk varsa `ON DELETE CASCADE`.

## Tuzaklar

- Hata gitsin diye her ilişkiye `ALL` yazmak.
- `@ManyToMany` üzerinde `REMOVE` kullanmak.

## Devamı sorulabilir

- Silmek yerine işaretlemek (soft delete) cascade ile nasıl birlikte çalışır?
- `TransientObjectException` neden çıkar?
