---
id: be-data-sql-basics
baslik: Primary key, foreign key, unique ve JOIN türleri nedir? WHERE ile HAVING farkı ne?
soru_en: Explain primary keys, foreign keys, unique constraints and the JOIN types, then find users who never placed an order.
konu: veritabani
zorluk: kolay
onem: sart
tur: kavram
dakika: 6
etiketler: ["sql","join","primary-key","foreign-key","group-by"]
kaynaklar: ["sbe:be-data-sql-basics"]
ilgili: ["db-join-output","db-window-functions-cte","db-btree-composite-index"]
sahip: w5
---
## Soru

Primary key, foreign key ve unique constraint neyi garanti eder? `INNER`, `LEFT`, `RIGHT` ve `FULL` join farkları nedir?

Sonra iki sorgu yaz: hiç sipariş vermemiş kullanıcılar ve toplam ödemesi 1000’i geçen kullanıcılar.

## İpuçları

1. Kısıtlar, uygulamada hata olsa bile veritabanının koruduğu kurallardır.
2. Join türleri tek soruda ayrılır: eşleşmeyen satıra ne olur?
3. “Hiç sipariş vermemiş” demek, `LEFT JOIN` sonrası sağ tarafın `NULL` kalması demektir.
4. Toplam üzerinden filtre gruplamadan sonra yapılır, yani `WHERE` değil `HAVING`.

## Kısa cevap

Primary key satırı benzersiz tanımlar, foreign key olmayan bir kayda bağlanmayı engeller, unique aynı değerin tekrarını önler. `INNER JOIN` yalnızca eşleşenleri, `LEFT JOIN` soldakilerin tümünü, `FULL JOIN` iki tarafın tümünü verir. ==`WHERE` satırları gruplamadan önce, `HAVING` grupları gruplamadan sonra eler.==

## Cevap

### Kısıtlar

```sql
CREATE TABLE users (
  id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text NOT NULL UNIQUE
);

CREATE TABLE orders (
  id      bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  total   numeric(12, 2) NOT NULL CHECK (total >= 0),
  status  text NOT NULL
);

CREATE INDEX ON orders (user_id);
```

| Kısıt | Garanti |
|---|---|
| Primary key | Benzersiz ve `NOT NULL`. Tabloda bir tane |
| Unique | Tekrar yok. Birden çok kolonu birlikte kapsayabilir |
| Foreign key | Bağlanan kayıt var. Silinince ne olacağını `ON DELETE` söyler |

PostgreSQL primary key ve unique için index oluşturur, **foreign key için oluşturmaz**. Yukarıdaki son satır bu yüzden var. Index yoksa join ve kullanıcı silme bütün `orders` tablosunu tarar.

Unique constraint varsayılan olarak birden çok `NULL` kabul eder. İstemiyorsan `UNIQUE NULLS NOT DISTINCT` yaz.

### Join türleri

```text
users: 1, 2, 3     orders.user_id: 1, 1, 2

INNER   1, 1, 2          yalnızca eşleşenler
LEFT    1, 1, 2, 3       3 numara NULL ile gelir
RIGHT   sağdakilerin tümü
FULL    iki tarafın tümü
```

`RIGHT JOIN` nadiren kullanılır. Tabloların yerini değiştirip `LEFT JOIN` yazmak daha okunaklıdır.

### İki sorgu

```sql
-- Hiç sipariş vermemiş kullanıcılar
SELECT u.id, u.email
FROM users u
LEFT JOIN orders o ON o.user_id = u.id
WHERE o.id IS NULL;

-- Ödenmiş toplamı 1000'i geçenler
SELECT u.id, SUM(o.total) AS spent
FROM users u
JOIN orders o ON o.user_id = u.id
WHERE o.status = 'PAID'
GROUP BY u.id
HAVING SUM(o.total) > 1000
ORDER BY spent DESC;
```

### Mantıksal çalışma sırası

```text
FROM / JOIN -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY -> LIMIT
```

Bu sıra birçok hatayı açıklar. `SELECT`’te verdiğin takma adı `WHERE` içinde kullanamazsın, çünkü `SELECT` daha sonra gelir. `ORDER BY` ise kullanabilir.

==Satır bazlı koşulu `HAVING`’e koyma: önce bütün satırlar gruplanır, sonra elenir, yani boşuna iş yapılır.==

“Kullanıcı başına son sipariş” gibi sorularda `GROUP BY` yetmez, window function gerekir.

## Aklında kalsın

- PostgreSQL foreign key kolonuna index koymaz, sen koy.
- Join türü, eşleşmeyen satıra ne olacağını söyler.
- `WHERE` satırı, `HAVING` grubu eler.
- Anti-join: `LEFT JOIN ... IS NULL` ya da `NOT EXISTS`.

## Tuzaklar

- Bir kullanıcının iki siparişi olunca join’in kullanıcı satırını çoğalttığını unutmak.
- `COUNT(*)` ile `COUNT(o.id)`’yi aynı saymak. Siparişi olmayan kullanıcıda ilki 1, ikincisi 0 verir.

## Devamı sorulabilir

- Her kullanıcının son siparişini nasıl getirirsin?
- Foreign key’i yüksek yazma yükünde kaldırmak ne kazandırır, ne kaybettirir?
