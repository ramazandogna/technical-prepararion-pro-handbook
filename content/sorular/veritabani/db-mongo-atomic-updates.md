---
id: db-mongo-atomic-updates
baslik: Son ürün iki kişiye satıldı. MongoDB’de bu yarış durumunu nasıl önlersin?
soru_en: Two customers bought the last item. Find the race condition in this MongoDB code and fix it.
konu: veritabani
zorluk: orta
onem: iyi
tur: hata-bul
dakika: 6
etiketler: ["mongodb","atomic","race-condition","findOneAndUpdate"]
kaynaklar: []
ilgili: ["db-mongo-transactions","db-upsert-race-condition","be-data-locking"]
sahip: w5
---
## Soru

Stokta tek ürün vardı, **iki kişi satın aldı**. Hatayı bul, transaction kullanmadan düzelt.

```js
const product = await products.findOne({ _id: id })
if (product.stock > 0) {
  product.stock -= 1
  await products.replaceOne({ _id: id }, product)
}
```

## İpuçları

1. İki istek `findOne`’ı aynı anda çalıştırırsa ikisi de ne görür?
2. Koşulu okumanın değil, yazmanın içine koyabilir misin?
3. `replaceOne` bu arada değişen fiyatı da ezer mi?

## Kısa cevap

İki istek de stoğu 1 okuyor ve ikisi de 0 yazıyor. Koşulu güncellemenin filtresine koyarım: `{ _id, stock: { $gte: 1 } }` ile `$inc: -1`. ==MongoDB tek doküman güncellemesini atomik yapar; ikinci istek koşulu sağlamaz ve `modifiedCount` 0 döner.==

## Cevap

### Zaman çizgisi

```text
A: findOne -> stock 1
B: findOne -> stock 1
A: replaceOne stock 0     satıldı
B: replaceOne stock 0     yine satıldı
```

İkinci bir hata daha var: `replaceOne` bütün dokümanı yazar. Arada biri fiyatı değiştirdiyse eski fiyat geri gelir.

### Düzeltme

```js
const res = await products.updateOne(
  { _id: id, stock: { $gte: 1 } },
  { $inc: { stock: -1 } },
)
if (res.modifiedCount === 0) throw new OutOfStock()
```

İki güncelleme aynı dokümana gelirse MongoDB sıraya sokar. İkincisi filtreyi yeni değerle yeniden kontrol eder ve eşleşmez.

Güncel halini de istiyorsan:

```js
const updated = await products.findOneAndUpdate(
  { _id: id, stock: { $gte: 1 } },
  { $inc: { stock: -1 } },
  { returnDocument: 'after', projection: { stock: 1 } },
)
if (!updated) throw new OutOfStock()
```

### Yararlı operatörler

| Operatör | İş |
|---|---|
| `$inc` | Oku ve yaz yerine doğrudan artır |
| `$set` | Yalnızca değişen alan |
| `$addToSet` | Dizide yoksa ekle |
| `$push`, `$slice` | Ekle ve diziyi sınırla |
| `$setOnInsert` | Upsert’te yalnızca ilk kez |
| `arrayFilters` | Dizideki belirli elemanı değiştir |

### Karmaşık değişiklik: sürüm alanı

Yeni değeri uygulamada hesaplaman gerekiyorsa optimistic locking kullan:

```js
const doc = await carts.findOne({ _id })
const next = applyDiscounts(doc)
const res = await carts.updateOne(
  { _id, version: doc.version },
  { $set: { items: next.items, total: next.total }, $inc: { version: 1 } },
)
if (res.modifiedCount === 0) { /* başkası değiştirdi: yeniden oku ve dene */ }
```

### Upsert de yarışabilir

Aynı anahtarla iki `upsert` aynı anda gelirse iki kayıt oluşabilir. ==Bunu yalnızca unique index önler.== Index varken biri duplicate key (`11000`) hatası alabilir. Yeniden dene, bu kez güncelleme olur.

### Sipariş kaydı da gerekiyorsa

Stok düştü, sonra sipariş eklenirken süreç çöktü: stok kayıp. Ya ikisini transaction’a al, ya da rezervasyonu ürün dokümanında tut ve süresi dolanı bir iş geri versin.

## Aklında kalsın

- Oku, karar ver, yaz arasında boşluk vardır.
- Koşulu filtreye koy.
- `modifiedCount` sonucu söyler.
- Upsert için unique index.

## Tuzaklar

- `findOne` ve `save()` ile sayaç güncellemek.
- `modifiedCount`’u kontrol etmemek.

## Devamı sorulabilir

- Saniyede 5000 istek aynı ürünü alıyorsa ne olur?
- Aynı düzeltme PostgreSQL’de nasıl görünür?
