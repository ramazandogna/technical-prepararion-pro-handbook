---
id: be-data-spring-data
baslik: Spring Data JPA’da isimden sorgu, @Query, @Modifying ve projection ne zaman?
soru_en: How do derived queries, @Query, @Modifying and projections work in Spring Data JPA?
konu: veritabani
zorluk: orta
onem: iyi
tur: kod
dakika: 7
etiketler: ["spring-data","jpa","repository","projection","jpql"]
kaynaklar: ["sbe:be-data-spring-data"]
ilgili: ["be-data-jdbc-orm","be-data-entity-lifecycle","be-int-cursor-pagination"]
sahip: w5
---
## Soru

Spring Data JPA’da metot isminden türeyen sorgu, `@Query`, `@Modifying` ve projection nasıl kullanılır? Her birinin gizli bedeli nedir?

## İpuçları

1. `findByEmailAndActiveTrue` güzel. Beş koşulda isim ne hale gelir?
2. Toplu `UPDATE` doğrudan veritabanına gider. Bellekteki entity’ler bunu bilir mi?
3. Listede iki kolon gösteriyorsun. Otuz kolonlu entity’yi neden yükleyesin?

## Kısa cevap

Kısa koşulda isimden türeyen sorguyu, uzunda `@Query`’yi, okuma ekranlarında projection’ı kullanırım. Toplu güncelleme `@Modifying` ve transaction ister. ==Toplu sorgu persistence context’i atlar: bellekteki entity eski kalır, `@Version` artmaz, entity olayları çalışmaz.==

## Cevap

```java
interface OrderRepository extends JpaRepository<Order, Long> {

  // isimden türer
  List<Order> findTop10ByStatusOrderByCreatedAtDesc(OrderStatus status);
  boolean existsByExternalId(String externalId);

  // JPQL ve record projection
  @Query("""
      select new com.acme.OrderRow(o.id, o.total)
      from Order o where o.customer.id = :customerId""")
  List<OrderRow> findRows(Long customerId);

  // toplu güncelleme
  @Modifying(flushAutomatically = true, clearAutomatically = true)
  @Query("update Order o set o.status = 'EXPIRED' where o.status = 'CREATED' and o.createdAt < :cutoff")
  int expireOld(Instant cutoff);
}

record OrderRow(Long id, BigDecimal total) {}
```

### İsimden türeyen sorgu

Uygulama açılırken isim ayrıştırılır, yanlış alan adı açılışta hata verir. İki üç koşuldan sonra okunmaz olur, `@Query` yaz. İsteğe bağlı filtreler için `Specification` ya da Querydsl kullan.

### @Modifying

`flushAutomatically` bekleyen değişiklikleri önce yazar, `clearAutomatically` sonra belleği boşaltır. Boşaltılan entity’ler detached olur, onları yeniden oku.

Sürümü artırmak istiyorsan HQL’de `update versioned Order ...` yazabilirsin.

### Projection

| Tür | Not |
|---|---|
| Record ya da sınıf | En açık, yalnızca seçilen kolonlar |
| Interface | Getter adları takma adlarla eşleşmeli: `o.total as total` |
| `@Value("#{...}")` içeren interface | Bütün entity’yi yükler |

==Projection yönetilmez, izlenmez ve N+1 üretmez==; yalnızca okunan ekranlar için en hızlı yol budur.

### Sayfalama

- `Page` toplam için ek bir `COUNT` atar. Büyük tabloda listeden pahalı olabilir.
- `Slice` bir fazla satır ister, “devamı var mı” bilgisini verir.
- Derin sayfada `OFFSET` yavaştır. Keyset için `Window` ve `ScrollPosition.keyset()` var.

### save ve delete

- `save()` yeni entity’de `persist`, diğerinde `merge` çağırır. Yeni olup olmadığına `@Version` ya da id boş mu diye bakar.
- UUID’yi kendin veriyorsan ve `@Version` yoksa Spring onu eski sanır, önce `SELECT` atar. `Persistable.isNew()` ile düzelt ya da `@Version` ekle.
- `deleteAll()` ve `deleteBy...` önce yükler, sonra tek tek siler. Toplu silme için `deleteAllInBatch()` ya da `@Modifying` sorgusu.

## Aklında kalsın

- Kısa koşul isimle, uzun koşul `@Query` ile.
- Toplu sorgu belleği atlar.
- Okuma ekranında projection.
- `Page` ek `COUNT` demektir.

## Tuzaklar

- `@Modifying` sonrası eski entity’yi okumaya devam etmek.
- Kullanıcı metnini `@Query` metnine eklemek. Parametre kullan.

## Devamı sorulabilir

- On isteğe bağlı filtreli arama ekranını nasıl yazarsın?
- Repository testini H2 ile mi, gerçek PostgreSQL ile mi yaparsın?
