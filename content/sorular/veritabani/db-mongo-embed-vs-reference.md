---
id: db-mongo-embed-vs-reference
baslik: MongoDB’de ilişkili veriyi ne zaman gömersin, ne zaman ayrı tutarsın?
soru_en: In MongoDB, when do you embed related data and when do you reference it?
konu: veritabani
zorluk: orta
onem: iyi
tur: tasarim
dakika: 7
etiketler: ["mongodb","veri-modelleme","embed","reference"]
kaynaklar: []
ilgili: ["db-normalization-mongo-modelling","db-mongo-atomic-updates","db-mongo-compound-index-esr"]
sahip: w5
---
## Soru

Bir mağaza kuruyorsun: siparişler, sipariş kalemleri, ürünler, müşteri adresleri ve ürün yorumları var. Hangilerini aynı dokümana gömersin, hangilerini ayrı koleksiyonda tutarsın?

## İpuçları

1. Sipariş sayfası açılınca hangi veriler birlikte okunuyor?
2. Dizi bir yılda kaç elemana çıkar? Üst sınırı var mı?
3. Aynı veriyi başka dokümanlar da kullanıyor mu, değişince kaç yer güncellenir?
4. Tek doküman güncellemesi MongoDB’de atomiktir. Hangi veriler birlikte değişmeli?

## Kısa cevap

Birlikte okunan, ebeveyne ait ve sınırlı sayıdaki veriyi gömerim. Paylaşılan, tek başına sorgulanan ya da sınırsız büyüyen veriyi ayrı tutup id ile bağlarım. ==Karar verirken sorduğum üç soru: birlikte mi okunuyor, kime ait, sınırı var mı?==

## Cevap

### Mağazaya uygula

| Veri | Karar | Neden |
|---|---|---|
| Sipariş kalemleri | Göm | Siparişe ait, birlikte okunur, sayısı sınırlı |
| Siparişteki ürün adı ve fiyatı | Kopyala | O günün gerçeği, değişmemeli |
| Ürün | Ayrı | Binlerce sipariş paylaşır |
| Müşterinin adresleri | Göm | Birkaç tane, müşteriye ait |
| Ürün yorumları | Ayrı | Sınırsız büyür |

```js
// orders
{
  _id: ObjectId('...'),
  customerId: ObjectId('...'),
  items: [
    { productId: ObjectId('...'), name: 'Kablo', unitPrice: 24900, qty: 2 }   // kuruş
  ],
  shippingAddress: { city: 'Ankara', line: '...' },   // sipariş anındaki kopya
  total: 49800,
  createdAt: ISODate('2027-01-01')
}

// reviews, ayrı koleksiyon. index: { productId: 1, createdAt: -1 }
{ _id, productId, userId, stars: 5, text, createdAt }
```

### Gömmenin kazancı

Sipariş sayfası tek okumadır. Sipariş ve kalemleri tek yazmayla, yani atomik değişir. Transaction gerekmez.

### Gömmenin sınırı

Doküman en çok 16 MB olabilir. Sorun çok daha önce başlar: büyük dokümanın tamamı belleğe alınır, küçük bir alan için bile. ==Üst sınırını söyleyemediğin diziyi gömme.==

### Bağlı veriyi okumak

```js
db.reviews.aggregate([
  { $match: { productId } },
  { $sort: { createdAt: -1 } },
  { $limit: 20 },
  { $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'user' } },
  { $unwind: '$user' }
])
```

`$lookup` vardır ama her sayfada üç tane gerekiyorsa model okuma biçimine uymuyordur. MongoDB foreign key denetlemez, silinen kullanıcının yorumlarını sen yönetirsin.

### Orta yollar

- **Extended reference:** Yorumda `{ userId, userName }` tut. Ad biraz eski kalabilir.
- **Subset:** Üründe son 5 yorumu göm, tamamı ayrı koleksiyonda.
- **Bucket:** Sensör ölçümlerini saatlik dokümanda topla. Bunun için hazır time series koleksiyonu da var.

## Aklında kalsın

- Birlikte oku, ait, sınırlı: göm.
- Paylaşılan ya da sınırsız: ayır.
- Tek doküman yazması atomiktir.
- Kopyanın nasıl güncelleneceğini yaz.

## Tuzaklar

- İlişkisel tabloları bire bir koleksiyona çevirip her yerde `$lookup` kullanmak.
- Yorum, log ya da mesaj dizisini sınırsız gömmek.

## Devamı sorulabilir

- Çoka çok ilişkide id dizisini hangi tarafa koyarsın?
- Gömülü diziyi sonradan ayrı koleksiyona kesintisiz nasıl taşırsın?
