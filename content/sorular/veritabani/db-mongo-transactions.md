---
id: db-mongo-transactions
baslik: MongoDB’de transaction ne zaman gerekir, nasıl yazılır ve bedeli nedir?
soru_en: When do you need a multi-document transaction in MongoDB, how do you write one, and what does it cost?
konu: veritabani
zorluk: zor
onem: iyi
tur: kavram
dakika: 7
etiketler: ["mongodb","transaction","acid","write-conflict"]
kaynaklar: []
ilgili: ["db-mongo-read-write-concern","db-mongo-atomic-updates","be-data-acid","db-isolation-levels"]
sahip: w5
---
## Soru

Kullanıcının puanını düşürüp ödül kaydı oluşturacaksın. İkisi ayrı koleksiyonda ve ya ikisi de olmalı ya hiçbiri. MongoDB’de bunu nasıl yaparsın? Her çok adımlı işte transaction kullanır mısın?

## İpuçları

1. Tek dokümanı değiştiren bir güncelleme zaten atomik. Model buna çevrilebilir mi?
2. İki transaction aynı dokümanı değiştirirse MongoDB bekletir mi, hata mı verir?
3. Hatanın geçici olduğunu sürücü nasıl anlar?

## Kısa cevap

İki koleksiyon birlikte değişmek zorundaysa `session.withTransaction` kullanırım; replica set ya da sharded cluster gerekir. Çakışmada biri `WriteConflict` ile iptal olur ve yeniden denenir. ==Her işte transaction gerekiyorsa model okuma ve yazma biçimine uymuyordur; önce veriyi tek dokümanda toplamayı denerim.==

## Cevap

```js
await client.withSession(async (session) => {
  await session.withTransaction(async () => {
    const user = await users.updateOne(
      { _id: userId, points: { $gte: cost } },     // koşul yazmanın içinde
      { $inc: { points: -cost } },
      { session },
    )
    if (user.modifiedCount === 0) throw new NotEnoughPoints()

    await rewards.insertOne({ _id: requestId, userId, cost, at: new Date() }, { session })
  }, { writeConcern: { w: 'majority' }, readConcern: { level: 'snapshot' } })
})
```

`session`’ı **her** işleme ver. Unuttuğun işlem transaction dışında çalışır ve geri alınmaz. Bu en sık görülen hatadır.

### Yeniden deneme

`withTransaction` iki etiketi tanır ve kendisi dener:

- `TransientTransactionError`: bütün transaction baştan.
- `UnknownTransactionCommitResult`: yalnızca commit.

==Fonksiyon birden çok kez çalışabilir, içinde e-posta gönderme ya da ödeme çağırma.== Ödülün `_id`’sini istek id’si yapmak, kullanıcının tekrar göndermesine karşı da korur.

### Davranış

| Konu | MongoDB |
|---|---|
| Görünen veri | `snapshot` ile tek bir ana ait |
| Aynı dokümana iki yazma | İkincisi `WriteConflict` alır ve iptal olur |
| Süre sınırı | Varsayılan 60 saniye |
| Kilit bekleme | Varsayılan 5 ms |
| Ortam | Replica set ya da sharded cluster |

Snapshot isolation olduğu için write skew mümkündür: iki transaction aynı şeyi okuyup farklı dokümanları değiştirebilir. Önlemek için okuduğun dokümana da yaz, örneğin bir sürüm alanını artır.

### Bedeli

- Uzun transaction eski sürümlerin bellekte kalmasına neden olur.
- Yoğun tek bir dokümanda çakışma ve yeniden deneme artar.
- Shard’lar arasında commit daha yavaştır.

### Alternatifler

1. **Göm:** Puan hareketlerinin son birkaçı kullanıcı dokümanında dursun, tek `updateOne` yetsin.
2. **Koşullu güncelleme:** `{ stock: { $gte: 1 } }` ile tek adım.
3. **Olay:** İkinci adım gecikebiliyorsa change stream ya da outbox ile yap.

## Aklında kalsın

- Tek doküman zaten atomik.
- `session` her işleme verilir.
- `withTransaction` yeniden dener, yan etki koyma.
- Çok transaction, modeli gözden geçir demektir.

## Tuzaklar

- Tek bir işlemde `session`’ı unutmak.
- Yerelde tek düğümde çalıştırıp “transaction numbers are only allowed on a replica set” hatasına şaşırmak. Tek üyeli replica set yeter.

## Devamı sorulabilir

- Commit yanıtı gelmeden bağlantı koparsa ne bilirsin?
- PostgreSQL aynı çakışmada ne yapar?
