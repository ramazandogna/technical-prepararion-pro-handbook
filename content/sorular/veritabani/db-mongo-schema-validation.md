---
id: db-mongo-schema-validation
baslik: MongoDB’de şemayı nasıl zorunlu kılarsın ve canlı veride nasıl değiştirirsin?
soru_en: MongoDB is "schemaless". How do you enforce a schema, and how do you evolve it on live data?
konu: veritabani
zorluk: orta
onem: ek
tur: kod
dakika: 6
etiketler: ["mongodb","json-schema","validation","migration"]
kaynaklar: []
ilgili: ["db-mongo-embed-vs-reference","db-zero-downtime-migration"]
sahip: w5
---
## Soru

Koleksiyonda `price` bazı kayıtlarda sayı, bazılarında metin. MongoDB’de şemayı nasıl zorunlu kılarsın? Eski kayıtlar kurala uymazken bunu canlıda nasıl açarsın?

## İpuçları

1. Uygulamadaki doğrulama, veritabanına elle ya da script ile yazanı durdurur mu?
2. Kuralı bugün açarsan eski ve hatalı bir kaydın başka alanını güncellemek mümkün olur mu?
3. Dokümanın hangi biçimde olduğunu kendisi söylese okumak kolaylaşır mı?

## Kısa cevap

Koleksiyona `$jsonSchema` doğrulaması eklerim; kurala uymayan yazma reddedilir. Canlıda önce `warn` ile loglar, eski kayıtları düzeltir, sonra `error` yaparım. ==MongoDB şemasız değildir, şemayı zorunlu kılmak isteğe bağlıdır.==

## Cevap

### Kuralı ekle

```js
db.runCommand({
  collMod: 'products',
  validator: { $jsonSchema: {
    bsonType: 'object',
    required: ['name', 'price', 'schemaVersion'],
    properties: {
      name:  { bsonType: 'string', minLength: 1 },
      price: { bsonType: ['int', 'long'], minimum: 0 },          // kuruş
      status: { enum: ['draft', 'active', 'archived'] },
      schemaVersion: { bsonType: 'int' }
    }
  } },
  validationLevel: 'moderate',
  validationAction: 'warn'
})
```

| Ayar | Değer | Anlamı |
|---|---|---|
| `validationAction` | `error` | Reddet, varsayılan |
| | `warn` | Kabul et, sunucu loguna yaz |
| `validationLevel` | `strict` | Bütün ekleme ve güncellemeler, varsayılan |
| | `moderate` | Zaten kurala uymayan eski kaydın güncellemesine karışma |

Kural yalnızca yazarken çalışır. ==Eski kayıtları kendiliğinden denetlemez ve düzeltmez.==

### Canlıda sırayla

1. Uymayanları bul:

```js
db.products.find({ $nor: [ { $jsonSchema: schema } ] }).limit(20)
```

2. Kuralı `warn` ile aç, hangi kodun hatalı yazdığını loglardan gör.
3. Kodu düzelt, eski veriyi küçük parçalarla çevir:

```js
db.products.updateMany(
  { price: { $type: 'string' } },
  [ { $set: {
      price: { $convert: { input: '$price', to: 'int', onError: '$price', onNull: null } },
      schemaVersion: 2
  } } ]
)
```

4. Uymayan kayıt kalmayınca `strict` ve `error` yap.

`onError` dönüştürülemeyeni olduğu gibi bırakır, böylece onları ayrıca inceleyebilirsin. Buradaki metinlerin kuruş değeri olduğunu varsaydık. `"12,50"` gibi metinler için ayrı bir dönüşüm gerekir.

### Yavaş geçiş: schemaVersion

Milyarlarca kaydı birden çevirmek istemeyebilirsin. Her dokümanda sürüm tut, kod iki biçimi de okusun, yazarken yenisine çevirsin:

```ts
function readProduct(doc: ProductV1 | ProductV2): Product {
  return doc.schemaVersion === 2 ? doc : { ...doc, price: Number(doc.price), schemaVersion: 2 }
}
```

Arka planda kalanları çevir, sonra eski biçimin kodunu sil.

### Uygulama doğrulaması yeterli mi?

Mongoose ya da zod kullanıcıya anlaşılır hata vermek için gerekir. Veritabanı kuralı ise script, başka servis ve elle yazmaya karşı son savunmadır. İkisini de kullan, veritabanındakini kısa tut.

## Aklında kalsın

- `$jsonSchema` yazmayı denetler.
- Önce `warn`, sonra `error`.
- Eski veriyi ayrıca düzelt.
- `schemaVersion` yavaş geçişi kolaylaştırır.

## Tuzaklar

- Kuralı bir anda `strict` ve `error` açıp eski kayıtların güncellemesini bozmak.
- `bsonType: 'number'` yerine `int` yazıp kesirli ya da `double` gelen değere şaşırmak. Node sürücüsü tam sayıyı `int`, kesirliyi `double` yazar.

## Devamı sorulabilir

- Unique kuralını şema doğrulamasıyla yapabilir misin?
- İki uygulama sürümü aynı anda çalışırken alan adını nasıl değiştirirsin?
