---
id: be-arch-consistency
baslik: “Kaydettim ama listede yok”: eventual consistency’yi nasıl yönetirsin?
soru_en: A user saves a record, returns to the list and does not see it. Explain strong vs eventual consistency and how you would fix the experience.
konu: sistem-tasarimi
zorluk: orta
onem: iyi
tur: hata-bul
dakika: 6
etiketler: ["consistency","replication","postgresql","ux","eventual-consistency"]
kaynaklar: ["sbe:be-arch-consistency"]
ilgili: ["sd-cap-pacelc","sd-replication-sharding","be-arch-saga"]
sahip: w6
---
## Soru

Kullanıcı yeni kayıt ekliyor, listeye dönüyor ve kaydı görmüyor. Sayfayı yenileyince geliyor. Sistem okumaları read replica’dan yapıyor. Nedenini açıkla, strong ve eventual consistency farkını söyle, sorunu çöz.

## İpuçları

1. Yazma hangi node’a, hemen ardından gelen okuma hangi node’a gitti?
2. Bütün okumaları primary’ye almak sorunu çözer. Bedeli ne?
3. Yalnız **kaydı yazan kullanıcı** için farklı davranabilir misin?
4. Arayüz zaten bildiği veriyi neden sunucudan beklesin?

## Kısa cevap

Yazma primary’ye gitti, okuma henüz güncellenmemiş replica’dan geldi. Strong consistency’de yazma bitince herkes yeni değeri görür, eventual’da kopyalar zamanla eşitlenir. ==Çözüm bütün sistemi güçlü tutarlı yapmak değil, kullanıcıya kendi yazdığını göstermektir.==

## Cevap

### Ne oldu?

```text
t=0 ms    POST /items  -> primary   yazıldı
t=30 ms   GET /items   -> replica   henüz gelmedi   -> kayıt yok
t=200 ms  replica yetişti
t=2 sn    yenile       -> replica   kayıt var
```

### İki model arasında kademeler

| Garanti | Anlamı |
|---|---|
| Strong (linearizable) | Yazma bitti, herkes görür |
| Read-your-writes | Yazan, kendi yazdığını görür |
| Monotonic reads | Gördüğün veri geriye gitmez |
| Eventual | Yazmalar durursa kopyalar eşitlenir |

Çoğu ekranda ikinci ve üçüncü yeterlidir. Ödeme ve stok kararı birinciyi ister.

### Sunucu tarafı çözümler

1. **Kısa süre primary’den oku.** Yazan kullanıcının sonraki 5 saniyelik okumasını primary’ye yönlendir:

```ts
app.post('/items', async (req, res) => {
  const item = await primary.insertItem(req.body)
  res.cookie('ryw', '1', { maxAge: 5000, httpOnly: true })
  res.status(201).json(item)
})

app.get('/items', async (req, res) => {
  const db = req.cookies.ryw ? primary : replica
  res.json(await db.listItems())
})
```

2. **Konum karşılaştır.** Yazmanın LSN’ini (PostgreSQL’in günlük konumu) sakla, replica o konuma geldiyse ondan oku. Daha kesin, daha karmaşık.
3. **Aynı replica’ya bağla.** Kullanıcı iki replica arasında gidip gelirse kayıt görünüp kaybolabilir.

### Arayüz tarafı çözümler

- `POST` cevabındaki kaydı listeye kendin ekle, sunucudan yeniden okumayı bekleme.
- Optimistic UI: sonucu hemen göster, hata gelirse geri al.
- Uzun süren işte açık durum göster: “İşleniyor”. Sipariş `PENDING` iken “Tamamlandı” yazma.

### Ne zaman güçlü tutarlılık?

==Bayat veriyle verilen karar geri alınamıyorsa okumayı primary’den ya da transaction içinde yap.== Son ürünü satmak, bakiye düşmek, kullanıcı adını ayırmak bu gruptadır. Stok sayısını listede eski göstermek sorun değildir, satın alırken eski sayıya güvenmek sorundur.

### İzle

Replica gecikmesini ölç ve alarm kur. Gecikme normalde milisaniyeyken uzun bir sorgu ya da toplu güncelleme onu dakikalara çıkarabilir. O durumda replica’yı okuma havuzundan çıkar.

## Aklında kalsın

- Replica gecikmesi bayat okuma üretir.
- Çoğu şikayeti read-your-writes çözer.
- Arayüz bildiği veriyi kendisi gösterebilir.
- Geri alınamayan karar primary’den okunur.

## Tuzaklar

- Araya `setTimeout` koyup beklemek. Gecikme arttığı gün yine bozulur.
- Bütün okumaları primary’ye taşıyıp replica’yı boşa çıkarmak.

## Devamı sorulabilir

- Mikroserviste başka servisin verisini kopyalıyorsan aynı sorun nasıl görünür?
- Kullanıcı kaydı telefondan yazıp bilgisayardan okursa cookie çözümü çalışır mı?
