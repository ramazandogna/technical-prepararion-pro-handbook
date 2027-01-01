---
id: db-mongo-read-write-concern
baslik: MongoDB’de write concern ve read concern ne sağlar? Yazılan veri kaybolabilir mi?
soru_en: In a MongoDB replica set, what do write concern, read concern and read preference control, and can an acknowledged write be lost?
konu: veritabani
zorluk: zor
onem: iyi
tur: kavram
dakika: 7
etiketler: ["mongodb","replica-set","write-concern","read-concern","tutarlilik"]
kaynaklar: []
ilgili: ["db-mongo-transactions","be-data-sql-nosql"]
sahip: w5
---
## Soru

Üç üyeli bir replica set var. Uygulama “kaydedildi” yanıtı aldı, sonra primary çöktü ve **kayıt kayboldu**. Nasıl olabilir? Write concern, read concern ve read preference ne işe yarar?

## İpuçları

1. Yanıt geldiğinde veri kaç üyedeydi?
2. Yeni primary seçilince, yalnızca eskisinde olan yazmaya ne olur?
3. Secondary’den okursan az önce yazdığını görmen garanti mi?

## Kısa cevap

Yazma yalnızca primary onaylayınca (`w: 1`) yanıt dönmüş ve kopyalanmadan primary çökmüş olabilir; o yazma geri alınır. ==`w: 'majority'` onaylanan yazmanın seçimden sonra da kalmasını sağlar.== Read concern hangi kesinlikte veri okuyacağını, read preference ise hangi üyeden okuyacağını belirler.

## Cevap

### Kayıp nasıl oluyor?

```text
1. istemci --w:1--> primary yazdı, "tamam" dedi
2. primary çöktü, yazma secondary'lere gitmedi
3. secondary'lerden biri primary oldu
4. eski primary döndü, kimsede olmayan yazmasını geri aldı (rollback)
```

### Write concern: kaç üye onaylasın?

| Değer | Anlamı |
|---|---|
| `w: 0` | Onay bekleme |
| `w: 1` | Yalnızca primary |
| `w: 'majority'` | Çoğunluk. Varsayılan budur |

İki veri üyesi ve bir arbiter olan kümede varsayılan `w: 1`’e düşer. Arbiter veri tutmaz. Bu yüzden üç veri üyesi tercih edilir.

```js
await orders.insertOne(order, { writeConcern: { w: 'majority', wtimeoutMS: 5000 } })
```

==`wtimeout` hatası yazmanın geri alındığı anlamına gelmez==, yalnızca çoğunluk süresinde onaylamadı demektir. Aynı `_id` ile tekrar denemek güvenlidir: kayıt varsa duplicate key hatası alırsın.

### Read concern: okunan ne kadar kesin?

| Düzey | Ne görürsün? |
|---|---|
| `local` (varsayılan) | Üyedeki son hal, sonradan geri alınabilir |
| `majority` | Çoğunluğun onayladığı, geri alınmaz |
| `linearizable` | Okumadan önce biten bütün çoğunluk yazmaları, yavaş, tek doküman |
| `snapshot` | Tek bir ana ait tutarlı görüntü |

`majority` en yeni veriyi değil, kalıcı veriyi verir. Biraz eski olabilir.

### Read preference: kimden?

Varsayılan `primary`. `secondary` okumayı dağıtır ama kopya geride kalabilir. Kullanıcı profilini değiştirir, sayfa yenilenir, eski ad görünür.

Kendi yazdığını görmek için **causal consistency** kullan:

```js
await client.withSession({ causalConsistency: true }, async (session) => {
  const opts = { session, readConcern: { level: 'majority' }, writeConcern: { w: 'majority' } }
  await users.updateOne({ _id }, { $set: { name } }, opts)
  return users.findOne({ _id }, { ...opts, readPreference: 'secondaryPreferred' })
})
```

Secondary, o yazmaya yetişene kadar okumayı bekletir.

### Seçim

- Sipariş, ödeme: `majority` yaz, `primary`’den oku.
- Tıklama kaydı: `w: 1` kabul edilebilir, birkaç kayıp önemsiz.
- Rapor: secondary’den oku, biraz eski veri sorun değil.

Secondary’den okumak yazma kapasitesini artırmaz. Her üye bütün yazmaları uygular. Yazma ölçeği için sharding gerekir.

## Aklında kalsın

- `majority` seçimden sonra da kalır.
- Write concern onay, read concern kesinlik, read preference adres.
- `wtimeout` geri alma değildir.
- Secondary geride olabilir.

## Tuzaklar

- Hız için `w: 1` yapıp kayıp ihtimalini söylememek.
- Secondary okumayı, yazdığını hemen görmesi gereken ekranda kullanmak.

## Devamı sorulabilir

- Üyelerden ikisi çökerse yazma ve okuma ne olur?
- PostgreSQL’de buna karşılık gelen ayar nedir?
