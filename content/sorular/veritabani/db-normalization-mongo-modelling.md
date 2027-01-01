---
id: db-normalization-mongo-modelling
baslik: Blog yazısı, yorum ve yazarı PostgreSQL ve MongoDB’de nasıl modellersin?
soru_en: Model blog posts with comments and authors in PostgreSQL and MongoDB. What are normalization and denormalization, and when do you denormalize?
konu: veritabani
zorluk: orta
onem: iyi
tur: tasarim
dakika: 8
etiketler: ["normalizasyon","denormalizasyon","mongodb","veri-modelleme"]
kaynaklar: ["ios:db-normalization-mongo-modelling","sbe:be-data-normalization"]
ilgili: ["db-mongo-embed-vs-reference","be-data-sql-nosql","db-btree-composite-index"]
sahip: w5
---
## Soru

Blog yazıları, yorumlar ve yazarlar var. Bunları PostgreSQL’de ve MongoDB’de modelle. Normalizasyon nedir, ne zaman bilerek denormalize edersin?

## İpuçları

1. Yazarın adı değişince kaç yeri güncellemen gerekir?
2. Tekrar her zaman hata mı? Siparişteki ürün fiyatını düşün.
3. Yazı açılınca hangi veriler birlikte okunuyor?
4. Bir yazıya 200 bin yorum gelirse tek dokümana sığar mı?

## Kısa cevap

Normalizasyon her bilgiyi tek yerde tutar; güncelleme güvenli olur, okuma join ister. PostgreSQL’de varsayılanım 3NF’tir ve ancak ölçülmüş bir okuma sorunu için kopya eklerim. ==MongoDB’de modeli okuma biçimi belirler: birlikte okunan ve sınırlı veriyi göm, paylaşılan ya da sınırsız büyüyeni ayır.==

## Cevap

### PostgreSQL

```sql
CREATE TABLE users (
  id   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL
);
CREATE TABLE posts (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  author_id bigint NOT NULL REFERENCES users,
  title     text NOT NULL,
  body      text NOT NULL
);
CREATE TABLE comments (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  post_id    bigint NOT NULL REFERENCES posts ON DELETE CASCADE,
  author_id  bigint NOT NULL REFERENCES users,
  body       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON comments (post_id, created_at DESC);
CREATE INDEX ON posts (author_id);
```

PostgreSQL foreign key kolonuna kendiliğinden index eklemez, sen eklersin.

### Normal formlar, kısaca

| Form | Kural | Bozan örnek |
|---|---|---|
| 1NF | Hücrede tek değer | `tags = 'db,sql'` metni |
| 2NF | Bileşik anahtarın tamamına bağlı | `(order_id, product_id)` tablosunda `product_name` |
| 3NF | Anahtar olmayan başka kolona bağlı değil | `orders` içinde `customer_id` ve `customer_city` |

Kurallar üç sorunu önler: bir kopyayı güncelleyip diğerini unutmak, bağlı bilgi olmadan ekleyememek ve silerken başka bilgiyi kaybetmek.

### Ne zaman kopya tutarsın?

- **Sayaç:** `posts.comment_count`. Her listede `COUNT` yapmamak için.
- **Rapor:** Materialized view ya da özet tablo.
- **Arama:** Ayrı bir arama index’i.

Her kopyanın bir güncelleme yolu olmalı: aynı transaction, trigger ya da arka plan işi. Bir de farkı bulup düzelten kontrol yaz.

==Siparişteki `unit_price` denormalizasyon değil, o günün gerçeğidir.== Ürün fiyatı sonradan değişse de fatura değişmemeli.

### MongoDB

```js
// posts
{
  _id, title, body,
  author: { _id, name },             // sık gereken birkaç alanın kopyası
  tags: ['db'],                      // sınırlı, yazıya ait: göm
  commentCount: 132,
  recentComments: [ /* en çok 5 yorum */ ]
}

// comments: sınırsız büyür, ayrı koleksiyon
{ _id, postId, author: { _id, name }, body, createdAt }
// index: { postId: 1, createdAt: -1 }
```

Yazı sayfası tek okumayla açılır. “Daha fazla yorum” ayrı koleksiyondan gelir. Doküman sınırı 16 MB’tır, ama büyük dizi ondan çok önce yavaşlar.

Yorum eklenince iki yazma vardır. Ana kayıt `comments`’tir, yazıdaki kopya kısa süre geride kalabilir:

```js
await comments.insertOne(comment)
await posts.updateOne({ _id: comment.postId }, {
  $inc: { commentCount: 1 },
  $push: { recentComments: { $each: [comment], $sort: { createdAt: -1 }, $slice: 5 } },
})
```

Yazar adı değişince kopyaları arka planda güncelle. Birkaç dakika eski ad görünmesi genelde kabul edilir. Yetki ya da bakiye gibi alanları böyle kopyalama.

## Aklında kalsın

- Normalizasyon: her bilgi tek yerde.
- Ölç, sonra kopya ekle.
- Tarihsel değer kopya sayılmaz.
- MongoDB’de okuma biçimine göre modelle.

## Tuzaklar

- Sınırsız yorum dizisini yazının içine gömmek.
- “MongoDB’de şema tasarımı gerekmez” demek.
- Ölçmeden, join korkusuyla denormalize etmek.

## Devamı sorulabilir

- `comment_count` yoğun yazıda kilit çekişmesi yaratırsa ne yaparsın?
- Yazarın adı değişince kopyaları nasıl güncellersin?
