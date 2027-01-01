---
id: os-race-condition-js
baslik: Tek thread’li Node’da race condition olur mu? Stoğu neden fazla satıyor?
soru_en: Someone says Node is single-threaded, so it cannot have race conditions. Prove this wrong with the code below and fix it.
konu: isletim-sistemi
zorluk: orta
onem: sart
tur: hata-bul
dakika: 7
etiketler: ["race-condition","node","prisma","async","postgresql"]
kaynaklar: ["ios:os-race-condition-js"]
ilgili: ["db-upsert-race-condition","be-conc-problems","os-shared-memory-atomics"]
sahip: w4
---
## Soru

“Node tek thread’lidir, race condition olmaz” iddiasını bu kodla çürüt. Endpoint bazen olmayan stoğu satıyor. Nedenini bul ve düzelt.

```ts
app.post('/buy/:id', async (req, res) => {
  const item = await db.item.findUnique({ where: { id: req.params.id } })
  if (item!.stock < 1) return res.status(409).send('Sold out')
  await chargeCustomer(req.user, item!.price)     // ~300 ms
  await db.item.update({
    where: { id: item!.id },
    data: { stock: item!.stock - 1 },
  })
  res.send('ok')
})
```

## İpuçları

1. Her `await` bir duraktır. O sırada başka istekler çalışabilir.
2. Stok 1 iken iki istek aynı anda gelsin. Her satırda ikisinin gördüğü değeri yaz.
3. Kontrol ile yazma arasında 300 ms var. İkisi tek adım olsa sorun kalır mı?
4. Uygulama üç instance çalışıyorsa bellekteki bir kilit yeter mi?

## Kısa cevap

Race condition, sonucun işlemlerin sırasına bağlı olmasıdır ve thread gerektirmez. İki istek `await` sırasında araya girip aynı stoğu okur, ikisi de satar. ==Çözüm, kontrol ve azaltmayı veritabanında tek atomik adım yapmaktır.==

## Cevap

### Ne oluyor?

```text
İstek A: stock = 1 okur, kontrolü geçer
İstek B: stock = 1 okur, kontrolü geçer
İstek A: ödeme alır, stock = 0 yazar
İstek B: ödeme alır, stock = 0 yazar     iki satış, tek ürün
```

İki kalıp bir arada: **check-then-act** (kontrol ile iş arasında durum değişti) ve **lost update** (bir yazma diğerini ezdi).

### Düzeltme

```ts
app.post('/buy/:id', async (req, res) => {
  const reserved = await db.item.updateMany({
    where: { id: req.params.id, stock: { gte: 1 } },
    data: { stock: { decrement: 1 } },
  })
  if (reserved.count === 0) return res.status(409).send('Sold out')

  try {
    await chargeCustomer(req.user, req.params.id)
  } catch (err) {
    await db.item.update({
      where: { id: req.params.id },
      data: { stock: { increment: 1 } },          // telafi
    })
    throw err
  }
  res.send('ok')
})
```

Üretilen SQL `UPDATE ... SET stock = stock - 1 WHERE id = $1 AND stock >= 1` biçimindedir. Veritabanı satırı kilitler, koşulu ve azaltmayı birlikte uygular. Son ürünü yalnız bir istek alır.

Sıra da değişti: önce stok ayrılır, sonra ödeme alınır, ödeme düşerse stok geri verilir. Process tam arada ölürse stok ayrılmış kalır. Bunu kapatmak için süreli bir rezervasyon kaydı tutulur.

### Diğer yollar

- **Pessimistic lock:** transaction içinde `SELECT ... FOR UPDATE`.
- **Optimistic lock:** `version` sütunu. `WHERE version = $v` ile güncelle, 0 satır dönerse yeniden dene.
- **Dağıtık kilit (Redis):** korunan kaynak veritabanında değilse.

==Dış servis çağrısı sürerken veritabanı kilidi tutma.== 300 ms boyunca aynı ürüne gelen herkes bekler.

### Kavramın adı

Okuma ve yazma arasındaki bölge **critical section**’dır ve mutual exclusion ister. Bunu mutex, CPU’nun compare-and-swap komutu ya da burada olduğu gibi veritabanının satır kilidi sağlar.

## Aklında kalsın

- Her `await` araya girme noktasıdır.
- Kontrol ile yazma tek atomik adım olmalı.
- Kilit, durumun sahibi olan yerde durur: veritabanında.
- Bellek içi kilit tek instance’ı korur.

## Tuzaklar

- `let isBusy = false` bayrağıyla çözmeye çalışmak.
- Transaction açmanın tek başına yettiğini sanmak. Read committed seviyesinde iki transaction yine aynı stoğu okur.

## Devamı sorulabilir

- Redis kilidinde TTL ve sahiplik token’ı neden gerekir?
- Aynı müşteri butona iki kez basarsa ne olur? (Idempotency key)
