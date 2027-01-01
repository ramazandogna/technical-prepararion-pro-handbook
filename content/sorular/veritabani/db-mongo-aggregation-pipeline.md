---
id: db-mongo-aggregation-pipeline
baslik: MongoDB aggregation pipeline ile son 30 günün en çok satan 5 ürününü nasıl bulursun?
soru_en: Write a MongoDB aggregation pipeline for the top 5 products by revenue in the last 30 days, and explain how you keep it fast.
konu: veritabani
zorluk: orta
onem: iyi
tur: kod
dakika: 8
etiketler: ["mongodb","aggregation","lookup","group","performans"]
kaynaklar: []
ilgili: ["db-mongo-compound-index-esr","db-window-functions-cte","db-mongo-embed-vs-reference"]
sahip: w5
---
## Soru

Siparişler şöyle:

```js
{ _id, status: 'PAID', createdAt, items: [ { productId, qty, unitPrice } ] }
```

Son 30 günde **en çok ciro yapan 5 ürünü** adlarıyla getir. Pipeline’ı hızlı tutmak için nelere dikkat edersin?

## İpuçları

1. Ürünler dizinin içinde. Her kalemi ayrı satıra çeviren aşama hangisi?
2. Ürün adlarını 5 kayıt için mi, yoksa bütün kalemler için mi getirmek istersin?
3. Hangi aşama index kullanabilir, pipeline’ın neresinde olmalı?

## Kısa cevap

`$match` ile filtreler, `$unwind` ile kalemleri açar, `$group` ile toplar, `$sort` ve `$limit` ile 5’e indirir, adları en son `$lookup` ile alırım. ==Pipeline veriyi aşama aşama işler, bu yüzden her aşamaya olabildiğince az kayıt girmeli.==

## Cevap

```js
const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)

db.orders.aggregate([
  { $match: { status: 'PAID', createdAt: { $gte: since } } },   // index burada
  { $unwind: '$items' },
  { $group: {
      _id: '$items.productId',
      revenue: { $sum: { $multiply: ['$items.qty', '$items.unitPrice'] } },
      units: { $sum: '$items.qty' }
  } },
  { $sort: { revenue: -1, _id: 1 } },
  { $limit: 5 },
  { $lookup: { from: 'products', localField: '_id', foreignField: '_id', as: 'product' } },
  { $set: { name: { $first: '$product.name' } } },
  { $unset: 'product' }
])
```

### SQL karşılığı

| Aşama | SQL |
|---|---|
| `$match` | `WHERE`, `$group`’tan sonra `HAVING` |
| `$group` | `GROUP BY` |
| `$project`, `$set` | `SELECT` içindeki ifadeler |
| `$sort`, `$limit` | `ORDER BY`, `LIMIT` |
| `$lookup` | `LEFT JOIN` |
| `$unwind` | Diziyi satırlara açmak |
| `$setWindowFields` | Window fonksiyonları |

### Hız

1. `$match` en başta olsun. Index’i yalnızca baştaki aşamalar kullanabilir. Burada `{ status: 1, createdAt: 1 }` uygun.
2. `$lookup`’u en sona bırak. Burada milyon değil 5 arama yapar. `foreignField` index’li olmalı.
3. `$sort` ve `$limit` yan yana olsun. MongoDB yalnızca ilk 5’i bellekte tutar.
4. Kolon azaltmak için başa `$project` koyma. Hangi alanların gerektiğini MongoDB kendisi bulur.

`$group` ve `$sort` gibi biriktiren aşamaların 100 MB bellek sınırı vardır. Aşınca diske geçici dosya yazılır ve yavaşlar.

### Sık tuzak

`$unwind`, dizisi boş ya da eksik dokümanı atar. Onları korumak için `preserveNullAndEmptyArrays: true` ver. ==`$unwind` sonrası sipariş sayarsan her siparişi kalemi kadar sayarsın.==

### Her açılışta çalışmasın

Panel her açıldığında 30 günü taramak pahalıdır. Gün sonunda özetle:

```js
{ $merge: { into: 'daily_product_sales', on: '_id', whenMatched: 'replace' } }
```

Panel bu küçük koleksiyonu okur. `_id` olarak `{ day, productId }` kullanırsan iş iki kez çalışsa da sonuç aynı kalır.

`explain('executionStats')` ile `COLLSCAN` olmadığını kontrol et.

## Aklında kalsın

- `$match` başta, `$lookup` sonda.
- `$unwind` satırları çoğaltır.
- `$sort` ve `$limit` yan yana.
- Sık okunan raporu `$merge` ile hazırla.

## Tuzaklar

- `$lookup`’ı filtrelemeden önce yapmak.
- Bütün veriyi uygulamaya çekip JavaScript’te toplamak.

## Devamı sorulabilir

- Aynı yanıtta hem sayfayı hem toplam sayıyı nasıl dönersin?
- Günlük özete geç gelen iade nasıl yansır?
