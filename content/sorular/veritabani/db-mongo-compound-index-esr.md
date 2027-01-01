---
id: db-mongo-compound-index-esr
baslik: MongoDB’de bu sorgu için bileşik index’i hangi sırayla kurarsın? ESR kuralı nedir?
soru_en: Which compound index would you create for this MongoDB query, and what is the ESR guideline?
konu: veritabani
zorluk: orta
onem: iyi
tur: kod
dakika: 7
etiketler: ["mongodb","index","esr","explain","performans"]
kaynaklar: []
ilgili: ["db-btree-composite-index","db-mongo-aggregation-pipeline","db-mongo-embed-vs-reference"]
sahip: w5
---
## Soru

Bu sorgu 5 milyon siparişte yavaş. Hangi index’i, alanları hangi sırayla kurarsın?

```js
db.orders.find({
  status: 'PAID',
  total: { $gte: 100000 }
}).sort({ createdAt: -1 }).limit(20)
```

## İpuçları

1. Üç alanın üçü de farklı iş yapıyor: biri eşitlik, biri sıralama, biri aralık.
2. Index sıralıdır. Aralık alanı araya girerse sonrası hâlâ tarihe göre sıralı kalır mı?
3. `explain` çıktısında `SORT` aşaması görürsen ne olmuş demektir?

## Kısa cevap

`{ status: 1, createdAt: -1, total: 1 }` kurarım. ==ESR kuralı sırayı verir: önce Equality, sonra Sort, en sonda Range.== Böylece MongoDB kayıtları zaten sıralı okur ve 20 eşleşme bulunca durur.

## Cevap

### Neden bu sıra?

```js
db.orders.createIndex({ status: 1, createdAt: -1, total: 1 })
```

- **Equality (`status`):** Index’in tek bir bölümüne gider.
- **Sort (`createdAt`):** O bölümün içi zaten tarihe göre sıralıdır, bellekte sıralama gerekmez.
- **Range (`total`):** Sırayla gezerken index içinde elenir.

`total`’ı ortaya koysaydın kayıtlar önce tutara göre dizilirdi. Tarih sırası bozulur, eşleşenlerin hepsi okunup bellekte sıralanırdı.

### explain ile kanıtla

```js
db.orders.find({ ... }).sort({ createdAt: -1 }).limit(20).explain('executionStats')
```

| Bak | İyi | Kötü |
|---|---|---|
| Aşama | `IXSCAN` ve `FETCH` | `COLLSCAN` |
| `SORT` aşaması | Yok | Var, bellekte sıralıyor |
| `totalKeysExamined` / `nReturned` | 1’e yakın | Binlerce |
| `totalDocsExamined` | `nReturned` kadar | Çok daha fazla |

### Kural değil, kılavuz

==Aralık çok az kayıt bırakıyorsa Equality, Range, Sort daha hızlı olabilir.== 5 milyon siparişin yalnızca 30’u 1000 liranın üzerindeyse önce onları bulup 30 kaydı sıralamak ucuzdur. Gerçek veride ikisini de ölç.

Hangi operatör ne sayılır?

- `$ne`, `$nin`, `$regex`: aralık gibi davranır.
- `$in`: sıralamayla birlikte ve 201’den az elemanla eşitlik gibi kullanılabilir, daha büyük listede aralık gibi düşün.

### Diğer kurallar

- **Önek:** `{ status, createdAt, total }` index’i yalnız `status` ya da `status` ve `createdAt` sorgusuna da yarar. Yalnız `total` sorgusuna yaramaz. Ayrı `{ status: 1 }` index’i gereksizdir.
- **Yön:** `{ createdAt: -1 }` ters yönde de okunur. Yön, iki alanı farklı yönde sıralarken önemlidir.
- **Covered query:** İstenen bütün alanlar index’teyse doküman hiç okunmaz. `_id`’yi projeksiyonda kapatman gerekir.
- **Partial index:** Yalnızca `status: 'PAID'` kayıtlarını index’leyerek küçült.
- **Multikey:** Dizi alanı index’lenince her eleman için kayıt oluşur. Bir bileşik index’te en çok bir dizi alanı olabilir.

Her index yazmayı yavaşlatır ve bellek ister. Kullanılmayanı `$indexStats` ile bul, silmeden önce `hideIndex` ile gizleyip etkisini gör.

## Aklında kalsın

- Equality, Sort, Range.
- `SORT` aşaması görürsen sıra yanlıştır.
- İncelenen anahtar sayısını dönenle karşılaştır.
- Çok seçici aralıkta sırayı ölç.

## Tuzaklar

- Her alan için ayrı index açıp MongoDB’nin birleştirmesini beklemek.
- Küçük test verisinde `explain` okumak.

## Devamı sorulabilir

- Kullanıcı sıralama kolonunu kendisi seçiyorsa ne yaparsın?
- Aynı sorguya sayfalama eklersen index değişir mi?
