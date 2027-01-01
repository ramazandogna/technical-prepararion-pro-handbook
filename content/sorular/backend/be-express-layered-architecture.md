---
id: be-express-layered-architecture
baslik: Her şeyi route içinde yapan Express kodunu katmanlara nasıl ayırırsın?
soru_en: This Express handler does validation, SQL, business rules and email. How would you split it into layers, and why?
konu: backend
zorluk: orta
onem: iyi
tur: kod
dakika: 7
etiketler: ["express","katmanli-mimari","service","repository","test"]
kaynaklar: ["repo:fullstack-interview-prep/06-nodejs-express-api/README.md"]
ilgili: ["be-nest-vs-express","be-async-error-handling","be-data-transactional"]
sahip: w5
---
## Soru

Bu handler’ı katmanlara ayır. Hangi sorumluluk nereye gider, ne kazanırsın?

```js
app.post('/orders', async (req, res) => {
  if (!req.body.items?.length) return res.status(400).send('items missing')
  const u = await db.query('SELECT * FROM users WHERE id = $1', [req.body.userId])
  if (u.rows[0].blocked) return res.status(403).send('blocked')
  const total = req.body.items.reduce((s, i) => s + i.price * i.qty, 0)
  const o = await db.query(
    'INSERT INTO orders (user_id, total) VALUES ($1, $2) RETURNING *', [req.body.userId, total])
  await sendEmail(u.rows[0].email, 'Siparişiniz alındı')
  res.json(o.rows[0])
})
```

## İpuçları

1. Aynı siparişi yarın bir kuyruk işi oluşturacak. Hangi satırlar HTTP’ye bağlı?
2. “Engelli kullanıcı sipariş veremez” kuralını veritabanı olmadan test edebilir misin?
3. `userId` ve `price` nereden geliyor? Burada düzen dışında iki güvenlik açığı var.

## Kısa cevap

Route doğrular, controller HTTP’yi çevirir, service iş kurallarını, repository SQL’i tutar. ==Service `req` ve `res` bilmez, bu yüzden hem kuyruktan çağrılır hem hızlı test edilir.== Ayırırken iki açığı da kapatırım: kullanıcı oturumdan, fiyat veritabanından gelmeli.

## Cevap

### Sorumluluklar

```text
route        yol, yetki, doğrulama
controller   istek -> service çağrısı -> durum kodu
service      iş kuralları, transaction sınırı
repository   yalnızca SQL
```

Bağımlılık aşağı doğrudur. Service, Express’i bilmez.

### Kod

```ts
// orders.route.ts
const CreateOrder = z.object({
  items: z.array(z.object({
    productId: z.number().int(),
    qty: z.number().int().positive(),
  })).min(1),
})

router.post('/orders', requireAuth, async (req, res) => {        // Express 5
  const body = CreateOrder.parse(req.body)
  const order = await orderService.place(req.user.id, body.items)
  res.status(201).location(`/orders/${order.id}`).json(toOrderDto(order))
})
```

```ts
// order.service.ts
export class OrderService {
  constructor(private readonly deps: { tx: Transactor }) {}

  place(userId: number, items: Item[]) {
    return this.deps.tx.run(async ({ users, products, orders, outbox }) => {
      const user = await users.byId(userId)
      if (user.blocked) throw new ForbiddenError('Kullanıcı engelli')

      const prices = await products.prices(items.map((i) => i.productId))
      const total = items.reduce((sum, i) => {
        const price = prices.get(i.productId)
        if (price === undefined) throw new UnknownProductError(i.productId)
        return sum + price * i.qty
      }, 0)

      const order = await orders.insert({ userId, items, total })
      await outbox.add('order-placed', { orderId: order.id })
      return order
    })
  }
}
```

### Ne değişti?

- ==Fiyatı istemciden almak, müşterinin 1 kuruşa sipariş vermesi demekti.==
- `userId` gövdeden gelirse başkası adına sipariş verilir. Artık oturumdan geliyor.
- E-posta isteğin içinden çıktı. Posta sunucusu yavaşsa sipariş yavaşlamaz. Outbox, kayıt ile mesajın birlikte yazılmasını sağlar.
- `SELECT *` sonucu doğrudan dönmüyor, DTO dönüyor.

Hatalar domain sınıflarıdır. Durum koduna tek bir hata işleyicisi çevirir: `ForbiddenError` → 403.

### Test

```ts
it('engelli kullanıcı sipariş veremez', async () => {
  const tx = fakeTx({ users: { byId: async () => ({ id: 1, blocked: true }) } })
  await expect(new OrderService({ tx }).place(1, [{ productId: 5, qty: 1 }]))
    .rejects.toThrow(ForbiddenError)
})
```

Kuralı HTTP ve veritabanı olmadan test edersin. SQL’i ise gerçek PostgreSQL’e karşı az sayıda testle doğrula.

### Abartma

İş kuralı olmayan basit bir okuma için dört dosya gerekmez. Yalnızca çağrıyı aktaran service, katman değil gürültüdür. Büyük projede katmana göre değil özelliğe göre klasörle: `orders/` içinde route, service, repository.

## Aklında kalsın

- Service HTTP bilmez.
- Transaction sınırı service’te.
- Hata türünü service, durum kodunu HTTP katmanı bilir.
- Fiyat ve kullanıcıyı istemciden alma.

## Tuzaklar

- `req` nesnesini service’e geçirmek.
- Repository içine iş kuralı koymak.

## Devamı sorulabilir

- Transaction birden çok repository’yi kapsıyorsa bağlantıyı nasıl paylaşırsın?
- Bu yapı hexagonal mimariden nasıl ayrılır?
