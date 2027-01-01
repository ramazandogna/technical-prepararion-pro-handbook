---
id: db-window-functions-cte
baslik: Her müşterinin son 3 siparişini ve kümülatif toplamını tek sorguda getir
soru_en: Return each customer's three most recent orders plus a running total of their spend, and explain ROW_NUMBER vs RANK vs DENSE_RANK.
konu: veritabani
zorluk: orta
onem: sart
tur: kod
dakika: 15
etiketler: ["sql","window-function","cte","row-number","postgresql"]
kaynaklar: ["ios:db-window-functions-cte"]
ilgili: ["be-data-sql-basics","db-btree-composite-index"]
sahip: w5
---
## Soru

`orders(id, customer_id, total, created_at)` tablosu var. Her müşterinin **en son 3 siparişini** getir. Her satırda o müşterinin tarihe göre **kümülatif toplamı** da olsun.

`ROW_NUMBER`, `RANK` ve `DENSE_RANK` farkını da açıkla.

## İpuçları

1. Numaralandırma her müşteride baştan başlamalı. `OVER()` içinde bunu hangi ifade yapar?
2. Window function `WHERE`’den sonra hesaplanır. Aynı `SELECT` içinde sıra numarasına göre filtreleyemezsin.
3. Kümülatif toplam için ayrı bir sıralama gerekir: eskiden yeniye.
4. İskelet: CTE içinde `ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY created_at DESC, id DESC)`, dışarıda `WHERE rn <= 3`.

## Kısa cevap

Bir CTE içinde müşteriye göre bölünmüş `ROW_NUMBER` ve `SUM` hesaplar, dış sorguda ilk 3’ü seçerim. Filtre dışarıda olmak zorunda, çünkü window function `WHERE`’den sonra çalışır. ==`GROUP BY` satırları birleştirir, window function satırları korur.==

## Cevap

### Sorgu

```sql
WITH ranked AS (
  SELECT
    o.customer_id, o.id, o.total, o.created_at,
    ROW_NUMBER() OVER (
      PARTITION BY customer_id
      ORDER BY created_at DESC, id DESC
    ) AS rn,
    SUM(total) OVER (
      PARTITION BY customer_id
      ORDER BY created_at, id
      ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS running_total
  FROM orders o
)
SELECT customer_id, id, total, created_at, running_total
FROM ranked
WHERE rn <= 3
ORDER BY customer_id, created_at DESC, id DESC;
```

`PARTITION BY` hesabı her müşteride baştan başlatır. İki hesap farklı yönde sıralanır: numara yeniden eskiye, toplam eskiden yeniye.

Kümülatif toplam filtreden önce, müşterinin **bütün** siparişleri üzerinden hesaplanır. Yalnızca son 3’ün toplamını istiyorsan hesabı dış sorguya taşı.

### Örnek

| id | total | created_at | rn | running_total |
|---|---|---|---|---|
| 1 | 10 | 1 Oca | 4 | 10 |
| 2 | 20 | 2 Oca | 3 | 30 |
| 3 | 30 | 3 Oca | 2 | 60 |
| 4 | 40 | 4 Oca | 1 | 100 |

Sonuçta 4, 3 ve 2 numaralı siparişler kalır.

### Neden ROWS yazdık?

`ORDER BY` varken varsayılan çerçeve `RANGE`’dir ve **aynı sıralama değerine sahip satırları birlikte** sayar. Aynı anda oluşmuş iki sipariş aynı toplamı gösterir. ==`ROWS` ve benzersiz `id` ile her satır kendi toplamını alır.==

### Üç sıralama fonksiyonu

| Puan | `ROW_NUMBER` | `RANK` | `DENSE_RANK` |
|---|---|---|---|
| 100 | 1 | 1 | 1 |
| 90 | 2 | 2 | 2 |
| 90 | 3 | 2 | 2 |
| 80 | 4 | 4 | 3 |

- Tam N satır istiyorsan `ROW_NUMBER`.
- Eşitler aynı sırada, sonra boşluk: `RANK`. Yarışma sıralaması böyledir.
- Eşitler aynı sırada, boşluk yok: `DENSE_RANK`. “En yüksek 3 farklı fiyat” için uygundur.

### Performans

`(customer_id, created_at DESC, id DESC)` index’i numaralandırma için sıralamayı ortadan kaldırır. Sorgu yine bütün siparişleri okur. Yalnızca birkaç müşteri gerekiyorsa `LATERAL` her biri için index’ten 3 satır alır:

```sql
SELECT c.id, o.*
FROM customers c
CROSS JOIN LATERAL (
  SELECT id, total, created_at
  FROM orders
  WHERE customer_id = c.id
  ORDER BY created_at DESC, id DESC
  LIMIT 3
) o
WHERE c.id = ANY ($1);
```

## Aklında kalsın

- Window sonucu dış sorguda filtrelenir.
- `PARTITION BY` böler, satırları birleştirmez.
- Kümülatif toplamda `ROWS` ve benzersiz sıralama kullan.
- Az sayıda grup için `LATERAL` daha hızlı olabilir.

## Tuzaklar

- Aynı `SELECT` içinde `WHERE rn <= 3` yazmak.
- `id` eklemeden sıralayıp her çalıştırmada farklı sonuç almak.

## Devamı sorulabilir

- Her siparişin bir öncekiyle farkını nasıl bulursun? (`LAG`)
- Eşit puanlıların hepsini de göstermen gerekse hangi fonksiyonu seçersin?
