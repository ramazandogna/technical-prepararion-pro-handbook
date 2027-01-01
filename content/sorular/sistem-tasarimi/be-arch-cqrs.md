---
id: be-arch-cqrs
baslik: CQRS nedir, okuma ve yazma modelini ne zaman ayırırsın?
soru_en: What is CQRS, and when does it make sense to separate the read and write models?
konu: sistem-tasarimi
zorluk: orta
onem: ek
tur: kavram
dakika: 6
etiketler: ["cqrs","postgresql","materialized-view","event-driven","spring"]
kaynaklar: ["sbe:be-arch-cqrs"]
ilgili: ["be-arch-eda","be-arch-consistency","be-data-normalization"]
sahip: w6
---
## Soru

Sipariş paneli sekiz tabloyu birleştiriyor ve yavaş. Yazma tarafında ise katı kurallar var. CQRS bu duruma ne sunar? Ne zaman gerekir, ne zaman fazla gelir?

## İpuçları

1. Yazarken kuralları koruyan model ile ekranda listelenen veri aynı şekle sahip olmak zorunda mı?
2. Ayırmak için mutlaka ikinci bir veritabanı mı gerekir?
3. Okuma modeli sonradan güncelleniyorsa kullanıcı az önce yazdığını görür mü?

## Kısa cevap

CQRS, yazma modeli (komut ve kurallar) ile okuma modelini (sorguya göre şekillenmiş veri) ayırır. Hafif hali aynı veritabanında entity ile yazıp DTO projection ile okumaktır. ==Ayrı depo kullanırsan okuma modeli geriden gelir.==

## Cevap

### Üç kademe

```text
1. aynı tablo, ayrı kod     yaz: Order entity      oku: SELECT ... -> OrderRow (DTO)
2. aynı DB, hazır görünüm   yaz: orders            oku: materialized view / özet tablo
3. ayrı depo                yaz: PostgreSQL --olay--> oku: Elasticsearch / Redis
```

Aşağı indikçe okuma hızlanır, tutarlılık ve işletme zorlaşır. Sorunu çözen ilk kademede dur.

### 1. kademe: Spring örneği

```java
// yazma: kuralları entity korur
@Transactional
public void cancel(Long id) {
  orders.findById(id).orElseThrow().cancel();
}

// okuma: entity yüklenmez, yalnız ekranın istediği alanlar
public record OrderRow(Long id, String customer, BigDecimal total, String status) {}

@Query("""
  select new com.acme.order.OrderRow(o.id, c.name, o.total, o.status)
  from Order o join o.customer c
  where o.status = :status
  order by o.createdAt desc
  """)
List<OrderRow> list(@Param("status") String status, Pageable page);
```

Burada tutarlılık kaybı yoktur ve N+1 sorunu da kalkar. ==CQRS dediğimiz şeyin çoğu projedeki yeterli hali budur.==

### 2. kademe: hazır görünüm

```sql
CREATE MATERIALIZED VIEW daily_sales AS
SELECT date_trunc('day', created_at) AS day, count(*) AS orders, sum(total) AS revenue
FROM orders WHERE status = 'PAID' GROUP BY 1;

CREATE UNIQUE INDEX ON daily_sales (day);
REFRESH MATERIALIZED VIEW CONCURRENTLY daily_sales;
```

`CONCURRENTLY` yenilerken okumayı kilitlemez ve benzersiz index ister. Görünüm yenilenene kadar eskidir.

### 3. kademe: ayrı depo

Olay (outbox ile) yayınlanır, bir projection worker’ı okuma deposunu günceller. Bedelleri:

- Kullanıcı yazdığını hemen göremeyebilir. Yazma cevabını arayüzde göster ya da “güncelleniyor” de.
- Olay tekrar gelebilir ya da sırasız olabilir. Projection sürüm numarasına bakıp eskiyi atlamalı.
- Projection bozulursa baştan kurulabilmeli. Bu yol ilk günden denenmeli.

### Event sourcing ile ilişkisi

İkisi ayrı fikirdir. Event sourcing kullanıyorsan sorgu için CQRS neredeyse şarttır. CQRS kullanmak için event sourcing gerekmez.

### Ne zaman?

Okuma ve yazma şekli çok farklı, okuma yükü kat kat fazla ya da karmaşık arama ekranı varsa. Basit CRUD’da iki model yalnız çift iş demektir.

## Aklında kalsın

- Yazma kuralı, okuma ekranı düşünür.
- Önce aynı veritabanında DTO projection.
- Ayrı depo = eventual consistency.
- Event sourcing şart değil.

## Tuzaklar

- Her CRUD ekranına command, handler ve bus eklemek.
- Yavaş sorguyu index ile düzeltmeden ikinci depo kurmak.

## Devamı sorulabilir

- Projection’ı canlı sistemde nasıl baştan kurarsın?
- Okuma modeli bir saat geride kalırsa bunu nasıl fark edersin?
